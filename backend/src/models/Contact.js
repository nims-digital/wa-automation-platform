const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema(
  {
    waId: { type: String, required: true, unique: true, index: true }, // WhatsApp ID (usually phone, no +)
    phoneNumber: { type: String, required: true, index: true },
    displayName: { type: String, default: '' }, // as reported by WhatsApp
    profileImageUrl: { type: String },
    firstInteractionAt: { type: Date, default: Date.now },
    lastInteractionAt: { type: Date, default: Date.now, index: true },
    totalMessages: { type: Number, default: 0 },
    tags: [{ type: String }],
    notes: [
      {
        text: String,
        author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

contactSchema.index({ displayName: 'text', phoneNumber: 'text' });

module.exports = mongoose.model('Contact', contactSchema);
