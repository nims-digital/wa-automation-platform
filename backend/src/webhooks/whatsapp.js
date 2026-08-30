const express = require('express');
const crypto = require('crypto');
const router = express.Router();

const { WhatsAppConfiguration } = require('../models');
const { recordInboundMessage, applyStatusUpdate } = require('../services/messageService');
const { getOrCreateContact, getOrCreateConversation } = require('../services/conversationService');
const aiService = require('../services/ai');
const metaMessages = require('../services/meta/messages');
const metaMedia = require('../services/meta/media');
const { getIO } = require('../services/realtime');
const { logAction } = require('../utils/audit');

// In-memory idempotency cache for recently-seen Meta message IDs (prevents
// duplicate processing if Meta retries a webhook delivery). For multi-instance
// deployments, back this with a shared store (e.g. Redis) instead.
const seenEventIds = new Map();
const SEEN_TTL_MS = 10 * 60 * 1000;
function alreadyProcessed(id) {
  if (!id) return false;
  const now = Date.now();
  for (const [k, t] of seenEventIds) if (now - t > SEEN_TTL_MS) seenEventIds.delete(k);
  if (seenEventIds.has(id)) return true;
  seenEventIds.set(id, now);
  return false;
}

// ---- GET /webhook — Meta subscription verification ----
router.get('/', async (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const config = await WhatsAppConfiguration.getConfig();
  const expectedToken = config.getVerifyToken();

  if (mode === 'subscribe' && token && token === expectedToken) {
    config.webhookVerified = true;
    config.lastVerifiedAt = new Date();
    await config.save();
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// ---- POST /webhook — incoming messages & status updates ----
// NOTE: this route must receive the raw body for signature verification; see server.js
// where express.json({ verify }) captures rawBody onto req.rawBody.
router.post('/', async (req, res) => {
  // Acknowledge immediately so Meta doesn't retry due to slow processing;
  // we do the actual work after responding.
  res.sendStatus(200);

  try {
    const config = await WhatsAppConfiguration.getConfig();
    const appSecret = config.getAppSecret();
    if (appSecret && req.rawBody) {
      const signature = req.headers['x-hub-signature-256'];
      const expected = 'sha256=' + crypto.createHmac('sha256', appSecret).update(req.rawBody).digest('hex');
      if (!signature || signature !== expected) {
        console.warn('[Webhook] ⚠️ Invalid signature — REJECTING this event entirely. Check that App Secret in Settings → WhatsApp exactly matches Meta App Dashboard → Settings → Basic.');
        return;
      }
    } else if (!appSecret) {
      console.log('[Webhook] No App Secret configured — skipping signature verification (fine for testing, not recommended for production).');
    }

    const entries = req.body?.entry || [];
    console.log(`[Webhook] Received ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}.`);

    for (const entry of entries) {
      for (const change of entry.changes || []) {
        const value = change.value;
        const kinds = Object.keys(value || {}).filter((k) => ['messages', 'statuses', 'contacts'].includes(k));
        console.log(`[Webhook] change.field=${change.field} value keys=[${kinds.join(', ')}]`);

        if (value?.messages) {
          console.log(`[Webhook] ${value.messages.length} inbound message(s) — dispatching to handleIncomingMessages.`);
          await handleIncomingMessages(value);
        }
        if (value?.statuses) {
          console.log(`[Webhook] ${value.statuses.length} status update(s) — dispatching to handleStatusUpdates.`);
          await handleStatusUpdates(value);
        }
        if (!value?.messages && !value?.statuses) {
          console.log('[Webhook] Payload had neither messages nor statuses — nothing to do for this change.');
        }
      }
    }
  } catch (err) {
    console.error('[Webhook] Processing error:', err.stack || err.message);
  }
});

function extractMessagePayload(waMsg) {
  switch (waMsg.type) {
    case 'text':
      return { type: 'text', text: waMsg.text?.body };
    case 'image':
    case 'video':
    case 'audio':
    case 'document':
    case 'sticker':
      return {
        type: waMsg.type,
        media: {
          metaMediaId: waMsg[waMsg.type]?.id,
          mimeType: waMsg[waMsg.type]?.mime_type,
          caption: waMsg[waMsg.type]?.caption,
          filename: waMsg[waMsg.type]?.filename,
          sha256: waMsg[waMsg.type]?.sha256,
        },
      };
    case 'location':
      return { type: 'location', location: waMsg.location };
    case 'interactive': {
      const reply = waMsg.interactive?.button_reply || waMsg.interactive?.list_reply;
      return { type: 'interactive', interactive: waMsg.interactive, text: reply?.title };
    }
    default:
      return { type: 'text', text: `[Unsupported message type: ${waMsg.type}]` };
  }
}

async function handleIncomingMessages(value) {
  const profileMap = {};
  for (const c of value.contacts || []) profileMap[c.wa_id] = c.profile;

  for (const waMsg of value.messages || []) {
    if (alreadyProcessed(waMsg.id)) {
      console.log(`[Webhook] Skipping already-processed message id=${waMsg.id} (duplicate delivery from Meta).`);
      continue;
    }

    const contact = await getOrCreateContact(waMsg.from, profileMap[waMsg.from]?.name);
    const conversation = await getOrCreateConversation(contact, 'AI');
    const payload = extractMessagePayload(waMsg);

    if (payload.media?.metaMediaId) {
      try {
        const stored = await metaMedia.downloadAndStoreMedia(payload.media.metaMediaId);
        payload.media.url = stored.url;
        payload.media.sizeBytes = stored.sizeBytes;
      } catch (err) {
        console.error('[Webhook] Failed to download inbound media:', err.message);
      }
    }

    const message = await recordInboundMessage({
      contact,
      conversation,
      waMessageId: waMsg.id,
      ...payload,
    });

    metaMessages.markAsRead(waMsg.id).catch(() => {});

    console.log(`[Webhook] conversation=${conversation._id} mode=${conversation.mode} payload.type=${payload.type} hasText=${!!payload.text}`);

    if (conversation.mode === 'AI' && payload.type === 'text' && payload.text) {
      console.log('[Webhook] Mode is AI — calling runAiResponse.');
      await runAiResponse(conversation, contact, payload.text);
    } else if (conversation.mode === 'HUMAN') {
      getIO()?.emit('notification', {
        type: 'new_message',
        conversationId: conversation._id,
        contactName: contact.displayName || contact.phoneNumber,
      });
    }
  }
}

async function runAiResponse(conversation, contact, incomingText) {
  console.log(`[AI] runAiResponse ENTERED for conversation=${conversation._id} text="${incomingText.slice(0, 50)}"`);
  try {
    const { replyText, handoff, config } = await aiService.generateReply(conversation._id, incomingText);
    console.log(`[AI] generateReply returned: enabled=${config.enabled} provider=${config.provider} handoff=${handoff} replyLength=${replyText?.length || 0}`);
    if (!config.enabled) {
      console.log('[AI] AI Agent is disabled in Settings — not sending anything.');
      return;
    }

    console.log('[AI] Calling sendOutboundMessage with the AI reply...');
    await require('../services/messageService').sendOutboundMessage({
      conversationId: conversation._id,
      waId: contact.waId,
      type: 'text',
      text: replyText,
      origin: 'ai',
    });
    console.log('[AI] sendOutboundMessage completed without throwing.');

    if (handoff) {
      conversation.mode = 'HUMAN';
      conversation.humanRequired = true;
      await conversation.save();
      getIO()?.emit('conversation:updated', conversation);
      getIO()?.emit('notification', {
        type: 'handoff',
        conversationId: conversation._id,
        contactName: contact.displayName || contact.phoneNumber,
      });
      await logAction({ action: 'conversation.ai_handoff', targetType: 'Conversation', targetId: conversation._id });
    }
  } catch (err) {
    console.error('[AI] Failed to generate/send AI response:', err.stack || err.message);
  }
}

async function handleStatusUpdates(value) {
  for (const status of value.statuses || []) {
    if (alreadyProcessed(`status:${status.id}:${status.status}`)) continue;
    await applyStatusUpdate({
      waMessageId: status.id,
      status: status.status, // sent | delivered | read | failed
      errorDetail: status.errors?.[0]?.title,
    });
  }
}

module.exports = router;
