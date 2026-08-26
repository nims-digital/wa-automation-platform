const path = require('path');
const fs = require('fs');
const { Conversation } = require('../models');
const { sendOutboundMessage, sendOutboundInteractive } = require('../services/messageService');
const metaMedia = require('../services/meta/media');
const metaMessages = require('../services/meta/messages');
const aiService = require('../services/ai');
const { logAction } = require('../utils/audit');

// POST /api/conversations/:id/messages  { type: 'text', text }
async function sendText(req, res) {
  const conversation = await Conversation.findById(req.params.id).populate('contact');
  if (!conversation) return res.status(404).json({ error: 'Conversation not found.' });
  if (!req.body.text?.trim()) return res.status(400).json({ error: 'Message text is required.' });

  const message = await sendOutboundMessage({
    conversationId: conversation._id,
    waId: conversation.contact.waId,
    type: 'text',
    text: req.body.text,
    senderUser: req.user._id,
    origin: 'human',
  });

  await logAction({ actor: req.user, action: 'message.send.text', targetType: 'Conversation', targetId: conversation._id, ip: req.ip });
  res.status(201).json({ message });
}

// POST /api/conversations/:id/messages/media (multipart: file, type, caption)
async function sendMedia(req, res) {
  const conversation = await Conversation.findById(req.params.id).populate('contact');
  if (!conversation) return res.status(404).json({ error: 'Conversation not found.' });
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

  const { type = 'document', caption = '' } = req.body;
  try {
    metaMedia.validateMedia(type, req.file.mimetype, req.file.size);
    const mediaId = await metaMedia.uploadMedia(req.file.path, req.file.mimetype);
    const mediaUrl = metaMedia.storeLocalFile(req.file.path, req.file.mimetype);

    const message = await sendOutboundMessage({
      conversationId: conversation._id,
      waId: conversation.contact.waId,
      type,
      mediaId,
      mediaUrl,
      mimeType: req.file.mimetype,
      filename: req.file.originalname,
      caption,
      senderUser: req.user._id,
      origin: 'human',
    });

    await logAction({ actor: req.user, action: 'message.send.media', targetType: 'Conversation', targetId: conversation._id, details: { type }, ip: req.ip });
    res.status(201).json({ message });
  } finally {
    fs.unlink(req.file.path, () => {}); // cleanup temp upload regardless of outcome
  }
}

// POST /api/conversations/:id/messages/interactive/buttons
// multipart/form-data: bodyText, buttons (JSON string array), headerImage? (file)
async function sendInteractiveButtons(req, res) {
  const conversation = await Conversation.findById(req.params.id).populate('contact');
  if (!conversation) return res.status(404).json({ error: 'Conversation not found.' });

  const { bodyText } = req.body;
  let buttons = [];
  try {
    buttons = JSON.parse(req.body.buttons || '[]');
  } catch {
    return res.status(400).json({ error: 'buttons must be a valid JSON array.' });
  }
  if (!bodyText?.trim() || !buttons.length) {
    return res.status(400).json({ error: 'Body text and at least one button are required.' });
  }

  let headerImageRef = null;
  try {
    if (req.file) {
      metaMedia.validateMedia('image', req.file.mimetype, req.file.size);
      const mediaId = await metaMedia.uploadMedia(req.file.path, req.file.mimetype);
      const url = metaMedia.storeLocalFile(req.file.path, req.file.mimetype);
      headerImageRef = { metaMediaId: mediaId, url };
    }

    const message = await sendOutboundInteractive({
      conversationId: conversation._id,
      waId: conversation.contact.waId,
      bodyText,
      buttons,
      headerImageRef,
      senderUser: req.user._id,
    });

    await logAction({ actor: req.user, action: 'message.send.interactive', targetType: 'Conversation', targetId: conversation._id, ip: req.ip });
    res.status(201).json({ message });
  } finally {
    if (req.file) fs.unlink(req.file.path, () => {});
  }
}

// POST /api/conversations/:id/messages/template { templateName, languageCode, components }
async function sendTemplate(req, res) {
  const conversation = await Conversation.findById(req.params.id).populate('contact');
  if (!conversation) return res.status(404).json({ error: 'Conversation not found.' });
  const { templateName, languageCode, components } = req.body;
  const result = await metaMessages.sendTemplate(conversation.contact.waId, templateName, languageCode, components);
  await logAction({ actor: req.user, action: 'message.send.template', targetType: 'Conversation', targetId: conversation._id, details: { templateName }, ip: req.ip });
  res.status(201).json({ result });
}

// GET /api/conversations/:id/ai-suggestion — used in HUMAN mode for agent-reviewed suggestions
async function aiSuggestion(req, res) {
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) return res.status(404).json({ error: 'Conversation not found.' });
  const { lastCustomerMessage } = req.body;
  if (!lastCustomerMessage) return res.status(400).json({ error: 'lastCustomerMessage is required.' });

  const suggestion = await aiService.generateSuggestion(conversation._id, lastCustomerMessage);
  res.json({ suggestion });
}

module.exports = { sendText, sendMedia, sendInteractiveButtons, sendTemplate, aiSuggestion };
