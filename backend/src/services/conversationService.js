const { Contact, Conversation } = require('../models');

async function getOrCreateContact(waId, displayName) {
  let contact = await Contact.findOne({ waId });
  if (!contact) {
    contact = await Contact.create({ waId, phoneNumber: waId, displayName: displayName || '' });
  } else if (displayName && displayName !== contact.displayName) {
    contact.displayName = displayName;
    await contact.save();
  }
  return contact;
}

async function getOrCreateConversation(contact, defaultMode = 'AI') {
  let conversation = await Conversation.findOne({ contact: contact._id, state: { $ne: 'archived' } });
  if (!conversation) {
    conversation = await Conversation.create({ contact: contact._id, mode: defaultMode });
  }
  return conversation;
}

// Normalizes a user-entered phone number into WhatsApp's expected waId format:
// digits only — no +, spaces, dashes, or parentheses.
function normalizeWaId(input) {
  return String(input || '').replace(/[^\d]/g, '');
}

module.exports = { getOrCreateContact, getOrCreateConversation, normalizeWaId };
