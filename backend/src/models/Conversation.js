const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    contact: { type: mongoose.Schema.Types.ObjectId, ref: 'Contact', required: true, index: true },
    mode: { type: String, enum: ['AI', 'HUMAN'], default: 'AI', index: true },
    state: { type: String, enum: ['open', 'pending', 'resolved', 'archived'], default: 'open', index: true },
    humanRequired: { type: Boolean, default: false },
    assignedAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    lastMessageAt: { type: Date, default: Date.now, index: true },
    lastMessagePreview: { type: String, default: '' },
    lastMessageDirection: { type: String, enum: ['inbound', 'outbound'], default: 'inbound' },
    unreadCount: { type: Number, default: 0 },
    tags: [{ type: String }],
  },
  { timestamps: true }
);

conversationSchema.index({ lastMessageAt: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);
