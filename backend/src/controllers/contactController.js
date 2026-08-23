const { Contact, Conversation } = require('../models');
const { logAction } = require('../utils/audit');

// GET /api/contacts?search=&tag=&page=&limit=&sort=
async function list(req, res) {
  const { search = '', tag = '', page = 1, limit = 30, sort = '-lastInteractionAt' } = req.query;
  const query = {};
  if (search) {
    query.$or = [
      { displayName: { $regex: search, $options: 'i' } },
      { phoneNumber: { $regex: search, $options: 'i' } },
    ];
  }
  if (tag) query.tags = tag;

  const skip = (Number(page) - 1) * Number(limit);
  const [items, total] = await Promise.all([
    Contact.find(query).sort(sort).skip(skip).limit(Number(limit)),
    Contact.countDocuments(query),
  ]);
  res.json({ items, total, page: Number(page), limit: Number(limit) });
}

// GET /api/contacts/:id
async function detail(req, res) {
  const contact = await Contact.findById(req.params.id);
  if (!contact) return res.status(404).json({ error: 'Contact not found.' });
  const conversation = await Conversation.findOne({ contact: contact._id }).sort({ createdAt: -1 });
  res.json({ contact, conversation });
}

// PATCH /api/contacts/:id — edit tags
async function update(req, res) {
  const { tags } = req.body;
  const contact = await Contact.findById(req.params.id);
  if (!contact) return res.status(404).json({ error: 'Contact not found.' });
  if (tags) contact.tags = tags;
  await contact.save();
  await logAction({ actor: req.user, action: 'contact.update', targetType: 'Contact', targetId: contact._id, details: { tags }, ip: req.ip });
  res.json({ contact });
}

// POST /api/contacts/:id/notes — internal notes (never sent to WhatsApp)
async function addNote(req, res) {
  const { text } = req.body;
  if (!text?.trim()) return res.status(400).json({ error: 'Note text is required.' });
  const contact = await Contact.findById(req.params.id);
  if (!contact) return res.status(404).json({ error: 'Contact not found.' });

  contact.notes.push({ text, author: req.user._id });
  await contact.save();
  await logAction({ actor: req.user, action: 'contact.note.add', targetType: 'Contact', targetId: contact._id, ip: req.ip });
  res.status(201).json({ contact });
}

module.exports = { list, detail, update, addNote };
