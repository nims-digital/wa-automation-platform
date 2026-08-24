const fs = require('fs');
const { Conversation, Message, Contact } = require('../models');
const { getIO } = require('../services/realtime');
const { logAction } = require('../utils/audit');
const { getOrCreateContact, getOrCreateConversation, normalizeWaId } = require('../services/conversationService');
const { sendOutboundTemplate } = require('../services/messageService');
const metaMedia = require('../services/meta/media');

// GET /api/conversations?filter=unread|ai|human|assigned_to_me|unassigned|archived&search=&page=&limit=
async function list(req, res) {
  const { filter = 'all', search = '', page = 1, limit = 30 } = req.query;
  const query = { state: { $ne: 'archived' } };

  if (filter === 'archived') query.state = 'archived';
  if (filter === 'unread') query.unreadCount = { $gt: 0 };
  if (filter === 'ai') query.mode = 'AI';
  if (filter === 'human') query.mode = 'HUMAN';
  if (filter === 'assigned_to_me') query.assignedAgent = req.user._id;
  if (filter === 'unassigned') query.assignedAgent = null;

  let contactIds;
  if (search) {
    const contacts = await Contact.find({
      $or: [
        { displayName: { $regex: search, $options: 'i' } },
        { phoneNumber: { $regex: search, $options: 'i' } },
      ],
    }).select('_id');
    contactIds = contacts.map((c) => c._id);
    query.contact = { $in: contactIds };
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [items, total] = await Promise.all([
    Conversation.find(query)
      .populate('contact')
      .populate('assignedAgent', 'name email role')
      .sort({ lastMessageAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Conversation.countDocuments(query),
  ]);

  res.json({ items, total, page: Number(page), limit: Number(limit) });
}

// GET /api/conversations/:id
async function detail(req, res) {
  const conversation = await Conversation.findById(req.params.id)
    .populate('contact')
    .populate('assignedAgent', 'name email role');
  if (!conversation) return res.status(404).json({ error: 'Conversation not found.' });
  res.json({ conversation });
}

// GET /api/conversations/:id/messages?before=&limit=
async function messages(req, res) {
  const { before, limit = 30 } = req.query;
  const query = { conversationId: req.params.id };
  if (before) query.createdAt = { $lt: new Date(before) };

  const items = await Message.find(query).sort({ createdAt: -1 }).limit(Number(limit));
  res.json({ items: items.reverse(), hasMore: items.length === Number(limit) });
}

// PATCH /api/conversations/:id — update mode, state, assignment, tags
async function update(req, res) {
  const { mode, state, assignedAgent, tags, humanRequired } = req.body;
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) return res.status(404).json({ error: 'Conversation not found.' });

  const changes = {};
  if (mode && mode !== conversation.mode) {
    changes.mode = { from: conversation.mode, to: mode };
    conversation.mode = mode;
    if (mode === 'HUMAN') conversation.humanRequired = false;
  }
  if (state) conversation.state = state;
  if (assignedAgent !== undefined) {
    changes.assignedAgent = { from: conversation.assignedAgent, to: assignedAgent };
    conversation.assignedAgent = assignedAgent || null;
  }
  if (tags) conversation.tags = tags;
  if (humanRequired !== undefined) conversation.humanRequired = humanRequired;

  await conversation.save();
  getIO()?.emit('conversation:updated', conversation);

  if (Object.keys(changes).length) {
    await logAction({
      actor: req.user,
      action: 'conversation.update',
      targetType: 'Conversation',
      targetId: conversation._id,
      details: changes,
      ip: req.ip,
    });
  }

  res.json({ conversation });
}

// POST /api/conversations/:id/read — clear unread count
async function markRead(req, res) {
  const conversation = await Conversation.findByIdAndUpdate(req.params.id, { unreadCount: 0 }, { new: true });
  getIO()?.emit('conversation:updated', conversation);
  res.json({ conversation });
}

// POST /api/conversations/start — begin a chat with a phone number that may not
// exist as a contact yet. Since WhatsApp only allows free-form messages within an
// open 24-hour customer window, the first message here MUST be an approved
// template — which is how "image + text + buttons" as a first message works:
// it's a template with an IMAGE header and BUTTONS components.
// multipart/form-data: phoneNumber, name?, templateName, languageCode, bodyParams? (JSON array string), headerImage? (file)
async function startChat(req, res) {
  const { phoneNumber, name, templateName, languageCode, bodyParams } = req.body;

  if (!phoneNumber || !templateName || !languageCode) {
    return res.status(400).json({ error: 'Phone number, template name, and language code are required.' });
  }

  const waId = normalizeWaId(phoneNumber);
  if (waId.length < 8) {
    return res.status(400).json({ error: 'That phone number looks invalid — include the country code, e.g. 923001234567.' });
  }

  const contact = await getOrCreateContact(waId, name);
  // Agent-initiated chats start in Human mode — the agent controls the outreach.
  const conversation = await getOrCreateConversation(contact, 'HUMAN');
  if (!conversation.assignedAgent) {
    conversation.assignedAgent = req.user._id;
    await conversation.save();
  }

  const components = [];
  let headerImageRef = null;

  if (req.file) {
    try {
      metaMedia.validateMedia('image', req.file.mimetype, req.file.size);
      const mediaId = await metaMedia.uploadMedia(req.file.path, req.file.mimetype);
      components.push({ type: 'header', parameters: [{ type: 'image', image: { id: mediaId } }] });
      headerImageRef = { metaMediaId: mediaId };
    } finally {
      fs.unlink(req.file.path, () => {});
    }
  }

  let parsedParams = [];
  if (bodyParams) {
    try {
      parsedParams = JSON.parse(bodyParams);
    } catch {
      parsedParams = [];
    }
  }
  if (parsedParams.length) {
    components.push({ type: 'body', parameters: parsedParams.map((p) => ({ type: 'text', text: String(p) })) });
  }

  const previewText = parsedParams.length ? parsedParams.join(' · ') : `Template "${templateName}" sent`;

  let message;
  try {
    message = await sendOutboundTemplate({
      conversationId: conversation._id,
      waId,
      templateName,
      languageCode,
      components,
      previewText,
      headerImageRef,
      senderUser: req.user._id,
    });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  await logAction({
    actor: req.user,
    action: 'conversation.start',
    targetType: 'Conversation',
    targetId: conversation._id,
    details: { phoneNumber: waId, templateName },
    ip: req.ip,
  });

  const populated = await Conversation.findById(conversation._id)
    .populate('contact')
    .populate('assignedAgent', 'name email role');

  getIO()?.emit('conversation:updated', populated);
  res.status(201).json({ conversation: populated, message });
}

module.exports = { list, detail, messages, update, markRead, startChat };
