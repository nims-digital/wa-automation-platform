const axios = require('axios');
const { AIConfiguration, Message } = require('../../models');

const HANDOFF_KEYWORDS = [
  'talk to a human', 'talk to someone', 'speak to a person', 'real person',
  'human agent', 'admission counselor', 'admissions counselor', 'complaint', 'complain',
  'not helpful', 'manager', 'escalate',
];

async function callProvider(config, messages) {
  const apiKey = config.getApiKey();
  if (!apiKey) {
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

  const e = new Error(`Unsupported AI provider: ${config.provider}`);
  e.statusCode = 400;
  throw e;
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

async function detectHumanHandoff(config, text, aiReplyText) {
  if (!config.enabled) return false;
  const triggers = config.handoffTriggers || {};
  if (triggers.onHumanRequest && detectHandoffKeywords(text)) return true;
  if (triggers.onUncertainty && /i'?m not (fully )?sure|i don'?t have that information|cannot confirm/i.test(aiReplyText || '')) {
    return true;
  }
  return false;
}

async function generateReply(conversationId, incomingText) {
  const config = await AIConfiguration.getConfig();
  const history = await loadHistory(conversationId);
  const messages = [...history, { role: 'user', content: [{ type: 'text', text: incomingText }] }];
  let replyText;
  try {
    replyText = await callProvider(config, messages);
  } catch (err) {
    console.error('[AI] generateReply failed:', err.message);
    replyText = config.fallbackMessage;
  }
  const handoff = await detectHumanHandoff(config, incomingText, replyText);
  return { replyText: replyText || config.fallbackMessage, handoff, config };
}

// Suggested reply for HUMAN mode - agent chooses Send/Edit/Dismiss, nothing is auto-sent.
async function generateSuggestion(conversationId, incomingText) {
  const { replyText } = await generateReply(conversationId, incomingText);
  return replyText;
}

module.exports = { generateReply, generateSuggestion, classifyMessage, detectHumanHandoff };
