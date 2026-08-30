const axios = require('axios');
const { AIConfiguration, Message } = require('../../models');

const HANDOFF_KEYWORDS = [
  'talk to a human', 'talk to someone', 'speak to a person', 'real person',
  'human agent', 'admission counselor', 'admissions counselor', 'complaint', 'complain',
  'not helpful', 'manager', 'escalate',
];

async function callProvider(config, messages) {
  const apiKey = config.getApiKey();
  if (!apiKey && config.provider !== 'custom') {
    const e = new Error('AI API key is not configured. Go to Settings → AI Agent.');
    e.statusCode = 400;
    throw e;
  }

  if (config.provider === 'anthropic') {
    const { data } = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: config.model,
        max_tokens: config.maxResponseLength || 500,
        temperature: config.temperature,
        system: buildSystemPrompt(config),
        messages,
      },
      {
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        timeout: 30000,
      }
    );
    const textBlock = data.content?.find((b) => b.type === 'text');
    return textBlock?.text?.trim() || '';
  }

  if (config.provider === 'openai') {
    const { data } = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: config.model,
        temperature: config.temperature,
        max_tokens: config.maxResponseLength || 500,
        messages: [{ role: 'system', content: buildSystemPrompt(config) }, ...messages.map(mapToOpenAi)],
      },
      { headers: { Authorization: `Bearer ${apiKey}` }, timeout: 30000 }
    );
    return data.choices?.[0]?.message?.content?.trim() || '';
  }

  if (config.provider === 'groq') {
    // Groq's Chat Completions API is OpenAI-compatible, just a different host and model set
    // (fast Llama/Mixtral/Gemma inference). https://console.groq.com/docs/quickstart
    const { data } = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: config.model,
        temperature: config.temperature,
        max_tokens: config.maxResponseLength || 500,
        messages: [{ role: 'system', content: buildSystemPrompt(config) }, ...messages.map(mapToOpenAi)],
      },
      { headers: { Authorization: `Bearer ${apiKey}` }, timeout: 30000 }
    );
    return data.choices?.[0]?.message?.content?.trim() || '';
  }

  if (config.provider === 'gemini') {
    // Google's Generative Language API has its own shape: 'contents' with role
    // 'user'/'model' (not 'assistant'), a separate systemInstruction field, and
    // the API key passed as a query param rather than an Authorization header.
    const model = config.model || 'gemini-2.0-flash';
    const { data } = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        systemInstruction: { parts: [{ text: buildSystemPrompt(config) }] },
        contents: messages.map(mapToGemini),
        generationConfig: {
          temperature: config.temperature,
          maxOutputTokens: config.maxResponseLength || 500,
        },
      },
      { headers: { 'content-type': 'application/json' }, timeout: 30000 }
    );
    const parts = data.candidates?.[0]?.content?.parts || [];
    return parts.map((p) => p.text || '').join('').trim();
  }

  if (config.provider === 'custom') {
    // Generic adapter for simple GET-based Q&A APIs (e.g. free/community Gemini
    // wrapper APIs). Stateless: no conversation history or system prompt support
    // — each call only sends the latest user message as the `q` query param.
    if (!config.customApiUrl) {
      const e = new Error('Custom API URL is not configured. Go to Settings → AI Agent.');
      e.statusCode = 400;
      throw e;
    }
    const lastUserText = [...messages].reverse().find((m) => m.role !== 'assistant')?.content?.[0]?.text || '';

    const url = new URL(config.customApiUrl);
    url.searchParams.set('q', lastUserText);
    if (apiKey && config.customApiKeyParam) {
      url.searchParams.set(config.customApiKeyParam, apiKey);
    }

    const { data } = await axios.get(url.toString(), { timeout: 30000 });
    const fieldPath = config.customResponseField || 'message';
    const reply = getByPath(data, fieldPath);
    if (reply === undefined) {
      const e = new Error(`Custom API response has no "${fieldPath}" field. Got: ${JSON.stringify(data).slice(0, 200)}`);
      e.statusCode = 502;
      throw e;
    }
    if (typeof reply !== 'string' || !reply.trim()) {
      const e = new Error(
        `Custom API's "${fieldPath}" field came back empty for this message — likely the third-party API itself failed or rate-limited this request, not a config issue.`
      );
      e.statusCode = 502;
      throw e;
    }
    return reply.trim();
  }

  const e = new Error(`Unsupported AI provider: ${config.provider}`);
  e.statusCode = 400;
  throw e;
}

function getByPath(obj, path) {
  return path.split('.').reduce((acc, key) => (acc && typeof acc === 'object' ? acc[key] : undefined), obj);
}

function mapToOpenAi(m) {
  return { role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content?.[0]?.text ?? m.content };
}

function mapToGemini(m) {
  const text = m.content?.[0]?.text ?? m.content;
  return { role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text }] };
}

function buildSystemPrompt(config) {
  return [
    config.systemPrompt,
    config.businessInformation ? `Business information:\n${config.businessInformation}` : '',
    `Tone: ${config.tone}. Respond in: ${config.language}.`,
    `If you cannot help or the request needs a human, say so plainly rather than guessing.`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

// Loads the last N messages of a conversation as provider-format chat history.
async function loadHistory(conversationId, limit = 12) {
  const msgs = await Message.find({ conversationId, type: { $in: ['text'] } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  return msgs
    .reverse()
    .filter((m) => m.text)
    .map((m) => ({
      role: m.direction === 'inbound' ? 'user' : 'assistant',
      content: [{ type: 'text', text: m.text }],
    }));
}

function detectHandoffKeywords(text = '') {
  const lower = text.toLowerCase();
  return HANDOFF_KEYWORDS.some((k) => lower.includes(k));
}

async function classifyMessage(text) {
  // Lightweight heuristic classifier; can be swapped for a model call if desired.
  const needsHandoff = detectHandoffKeywords(text);
  return { needsHandoff, category: needsHandoff ? 'handoff_request' : 'general' };
}

async function detectHumanHandoff(config, text, aiReplyText, { skipUncertaintyCheck = false } = {}) {
  if (!config.enabled) return false;
  const triggers = config.handoffTriggers || {};
  if (triggers.onHumanRequest && detectHandoffKeywords(text)) return true;
  if (
    !skipUncertaintyCheck &&
    triggers.onUncertainty &&
    /i'?m not (fully )?sure|i don'?t have that information|cannot confirm/i.test(aiReplyText || '')
  ) {
    return true;
  }
  return false;
}

async function generateReply(conversationId, incomingText) {
  const config = await AIConfiguration.getConfig();
  if (!config.enabled) {
    return { replyText: config.fallbackMessage, handoff: false, config };
  }

  const history = await loadHistory(conversationId);
  const messages = [...history, { role: 'user', content: [{ type: 'text', text: incomingText }] }];
  let replyText;
  let technicalFailure = false;
  try {
    replyText = await callProvider(config, messages);
  } catch (err) {
    console.error('[AI] generateReply failed:', err.message);
    replyText = config.fallbackMessage;
    technicalFailure = true;
  }
  // On a technical failure we still want to honor an explicit "let me talk to a
  // human" request from the customer's own message — just not the coincidental
  // uncertainty-phrase match against our own fallback wording (see skipUncertaintyCheck).
  const handoff = await detectHumanHandoff(config, incomingText, replyText, { skipUncertaintyCheck: technicalFailure });
  return { replyText: replyText || config.fallbackMessage, handoff, config };
}

// Suggested reply for HUMAN mode - agent chooses Send/Edit/Dismiss, nothing is auto-sent.
async function generateSuggestion(conversationId, incomingText) {
  const { replyText } = await generateReply(conversationId, incomingText);
  return replyText;
}

module.exports = { generateReply, generateSuggestion, classifyMessage, detectHumanHandoff };
