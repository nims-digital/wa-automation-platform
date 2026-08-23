const { AuditLog } = require('../models');

async function logAction({ actor, action, targetType, targetId, details, ip }) {
  try {
    await AuditLog.create({
      actor: actor?._id || actor || null,
      actorEmail: actor?.email || undefined,
      action,
      targetType,
      targetId: targetId ? String(targetId) : undefined,
      details,
      ip,
    });
  } catch (err) {
    console.error('[Audit] Failed to write audit log:', err.message);
  }
}

module.exports = { logAction };
