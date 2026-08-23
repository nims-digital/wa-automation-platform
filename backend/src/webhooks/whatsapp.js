const express = require('express');
const crypto = require('crypto');
const router = express.Router();

const { Contact, Conversation, WhatsAppConfiguration } = require('../models');
const { recordInboundMessage, applyStatusUpdate } = require('../services/messageService');
const aiService = require('../services/ai');
const metaMessages = require('../services/meta/messages');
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
        console.warn('[Webhook] Invalid signature — rejecting event.');
        return;
      }
    }

    const entries = req.body?.entry || [];
    for (const entry of entries) {
      for (const change of entry.changes || []) {
        const value = change.value;
        if (value?.messages) await handleIncomingMessages(value);
        if (value?.statuses) await handleStatusUpdates(value);
      }
    }
  } catch (err) {
    console.error('[Webhook] Processing error:', err.message);
  }
});

async function getOrCreateContact(waId, profile) {
  let contact = await Contact.findOne({ waId });
  if (!contact) {
    contact = await Contact.create({
      waId,
      phoneNumber: waId,
      displayName: profile?.name || '',
    });
  } else if (profile?.name && profile.name !== contact.displayName) {
    contact.displayName = profile.name;
    await contact.save();
  }
  return contact;
}

async function getOrCreateConversation(contact) {
  let conversation = await Conversation.findOne({ contact: contact._id, state: { $ne: 'archived' } });
  if (!conversation) {
    conversation = await Conversation.create({ contact: contact._id, mode: 'AI' });
  }
  return conversation;
}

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
    if (alreadyProcessed(waMsg.id)) continue;

    const contact = await getOrCreateContact(waMsg.from, profileMap[waMsg.from]);
    const conversation = await getOrCreateConversation(contact);
    const payload = extractMessagePayload(waMsg);

    const message = await recordInboundMessage({
      contact,
      conversation,
      waMessageId: waMsg.id,
      ...payload,
    });

    metaMessages.markAsRead(waMsg.id).catch(() => {});

    if (conversation.mode === 'AI' && payload.type === 'text' && payload.text) {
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
  try {
    const { replyText, handoff, config } = await aiService.generateReply(conversation._id, incomingText);
    if (!config.enabled) return;

    await require('../services/messageService').sendOutboundMessage({
      conversationId: conversation._id,
      waId: contact.waId,
      type: 'text',
      text: replyText,
      origin: 'ai',
    });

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
    console.error('[AI] Failed to generate/send AI response:', err.message);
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
