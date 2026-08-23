const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    actorEmail: { type: String },
    action: { type: String, required: true, index: true }, // e.g. 'login', 'user.create', 'settings.whatsapp.update'
    targetType: { type: String },
    targetId: { type: String },
    details: { type: mongoose.Schema.Types.Mixed }, // never store secrets here
    ip: { type: String },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

module.exports = mongoose.model('AuditLog', auditLogSchema);
