const { Message, Conversation, Contact } = require('../models');
const metaMessages = require('./meta/messages');
const { getIO } = require('./realtime');

function preview(msg) {
  if (msg.type === 'text') return msg.text?.slice(0, 120) || '';
  return `[${msg.type}]`;
}

async function touchConversation(conversationId, { direction, text, type, incrementUnread }) {
  const update = {
    lastMessageAt: new Date(),
    lastMessagePreview: preview({ text, type }),
    lastMessageDirection: direction,
  };
  const conv = await Conversation.findByIdAndUpdate(
    conversationId,
    incrementUnread ? { ...update, $inc: { unreadCount: 1 } } : update,
    { new: true }
  );
  getIO()?.emit('conversation:updated', conv);
  return conv;
}

// Sends an outbound message. Retries on transient failure with backoff; permanent
// errors (validation, auth) are not retried.
async function sendOutboundMessage({ conversationId, waId, type, text, mediaId, mediaUrl, mimeType, filename, caption, senderUser, origin = 'human', retries = 2 }) {
  const message = await Message.create({
    conversationId,
    direction: 'outbound',
    sender: origin === 'ai' ? 'ai' : 'agent',
    senderUser: senderUser || null,
    recipient: waId,
    type,
    text,
    media: mediaId ? { metaMediaId: mediaId, url: mediaUrl, mimeType, filename, caption } : undefined,
    origin,
    status: 'sending',
  });
  getIO()?.emit('message:created', message);

  let attempt = 0;
  let lastErr;
  while (attempt <= retries) {
    try {
      let result;
      if (type === 'text') result = await metaMessages.sendText(waId, text);
      else result = await metaMessages.sendMedia(waId, type, mediaId, caption);

      const waMessageId = result.messages?.[0]?.id;
      message.waMessageId = waMessageId;
      message.status = 'sent';
      await message.save();
      getIO()?.emit('message:updated', message);
      await touchConversation(conversationId, { direction: 'outbound', text, type, incrementUnread: false });
      return message;
    } catch (err) {
      lastErr = err;
      const permanent = err.statusCode && err.statusCode < 500;
      if (permanent || attempt === retries) break;
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt)); // exponential backoff
      attempt += 1;
    }
  }

  message.status = 'failed';
  message.errorDetail = lastErr?.message || 'Unknown send failure';
  await message.save();
  getIO()?.emit('message:updated', message);
  getIO()?.emit('message:failed', { conversationId, messageId: message._id, error: message.errorDetail });
  throw lastErr;
}

// Persists an inbound message (from webhook) and updates contact/conversation.
async function recordInboundMessage({ contact, conversation, waMessageId, type, text, media, interactive, location }) {
  const message = await Message.create({
    conversationId: conversation._id,
    waMessageId,
    direction: 'inbound',
    sender: contact.waId,
    recipient: 'business',
    type,
    text,
    media,
    interactive,
    location,
    origin: 'human',
    status: 'delivered',
  });

  contact.totalMessages += 1;
  contact.lastInteractionAt = new Date();
  await contact.save();

  await touchConversation(conversation._id, { direction: 'inbound', text, type, incrementUnread: true });

  getIO()?.emit('message:created', message);
  return message;
}

async function applyStatusUpdate({ waMessageId, status, errorDetail }) {
  const message = await Message.findOne({ waMessageId });
  if (!message) return null;
  // Don't downgrade status (e.g. read arriving after delivered is fine, but ignore out-of-order regressions)
  const order = { sending: 0, sent: 1, delivered: 2, read: 3, failed: 4 };
  if (order[status] === undefined) return message;
  if (status !== 'failed' && order[status] < order[message.status]) return message;

  message.status = status;
  if (errorDetail) message.errorDetail = errorDetail;
  await message.save();
  getIO()?.emit('message:updated', message);
  return message;
}

// Sends a template message — used for starting a new chat or any send that must
// go out as an approved template (e.g. outside the 24-hour customer service window).
// Unlike sendOutboundMessage, this does not retry on failure: template errors
// (unapproved template, wrong parameter count, disallowed category) are almost
// always permanent, not transient.
async function sendOutboundTemplate({
  conversationId,
  waId,
  templateName,
  languageCode,
  components,
  previewText,
  headerImageRef,
  senderUser,
}) {
  const message = await Message.create({
    conversationId,
    direction: 'outbound',
    sender: 'agent',
    senderUser: senderUser || null,
    recipient: waId,
    type: 'template',
    text: previewText || `Template: ${templateName}`,
    media: headerImageRef ? { metaMediaId: headerImageRef.metaMediaId, caption: previewText } : undefined,
    metadata: { templateName, languageCode },
    origin: 'human',
    status: 'sending',
  });
  getIO()?.emit('message:created', message);

  try {
    const result = await metaMessages.sendTemplate(waId, templateName, languageCode, components);
    message.waMessageId = result.messages?.[0]?.id;
    message.status = 'sent';
    await message.save();
    getIO()?.emit('message:updated', message);
    await touchConversation(conversationId, { direction: 'outbound', text: message.text, type: 'template', incrementUnread: false });
    return message;
  } catch (err) {
    message.status = 'failed';
    message.errorDetail = err.message;
    await message.save();
    getIO()?.emit('message:updated', message);
    getIO()?.emit('message:failed', { conversationId, messageId: message._id, error: message.errorDetail });
    throw err;
  }
}

// Sends an interactive reply-buttons message (optionally with an image header)
// and records it in chat history — previously these sends weren't logged at all.
async function sendOutboundInteractive({ conversationId, waId, bodyText, buttons, headerImageRef, senderUser }) {
  const message = await Message.create({
    conversationId,
    direction: 'outbound',
    sender: 'agent',
    senderUser: senderUser || null,
    recipient: waId,
    type: 'interactive',
    text: bodyText,
    media: headerImageRef ? { metaMediaId: headerImageRef.metaMediaId, url: headerImageRef.url } : undefined,
    interactive: { body: bodyText, buttons },
    origin: 'human',
    status: 'sending',
  });
  getIO()?.emit('message:created', message);

  try {
    const result = await metaMessages.sendInteractiveButtons(waId, bodyText, buttons, headerImageRef?.metaMediaId);
    message.waMessageId = result.messages?.[0]?.id;
    message.status = 'sent';
    await message.save();
    getIO()?.emit('message:updated', message);
    await touchConversation(conversationId, { direction: 'outbound', text: bodyText, type: 'interactive', incrementUnread: false });
    return message;
  } catch (err) {
    message.status = 'failed';
    message.errorDetail = err.message;
    await message.save();
    getIO()?.emit('message:updated', message);
    getIO()?.emit('message:failed', { conversationId, messageId: message._id, error: message.errorDetail });
    throw err;
  }
}

module.exports = {
  sendOutboundMessage,
  sendOutboundTemplate,
  sendOutboundInteractive,
  recordInboundMessage,
  applyStatusUpdate,
  touchConversation,
};
