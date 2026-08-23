const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    waMessageId: { type: String }, // Meta message ID (wamid...)
    direction: { type: String, enum: ['inbound', 'outbound'], required: true, index: true },
    sender: { type: String }, // waId or 'agent'/'ai'
    senderUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // if sent by an agent
    recipient: { type: String },
    type: {
      type: String,
      enum: ['text', 'image', 'video', 'audio', 'document', 'sticker', 'location', 'contacts', 'interactive', 'template', 'system'],
      required: true,
    },
    text: { type: String },
    media: {
      metaMediaId: String,
      mimeType: String,
      filename: String,
      caption: String,
      url: String, // our storage reference, not Meta's ephemeral URL
      sha256: String,
    },
    interactive: { type: mongoose.Schema.Types.Mixed }, // buttons/list payload or reply
    location: {
      latitude: Number,
      longitude: Number,
      name: String,
      address: String,
    },
    origin: { type: String, enum: ['human', 'ai', 'system'], default: 'human' },
    status: {
      type: String,
      enum: ['sending', 'sent', 'delivered', 'read', 'failed'],
      default: 'sending',
      index: true,
    },
    errorDetail: { type: String },
    metadata: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ waMessageId: 1 }, { unique: false, sparse: true });

module.exports = mongoose.model('Message', messageSchema);
