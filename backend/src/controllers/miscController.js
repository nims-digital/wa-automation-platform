const metaMessages = require('../services/meta/messages');
const { AuditLog } = require('../models');

// GET /api/templates — pulled live from Meta, never claims approval unless Meta reports it
async function listTemplates(req, res) {
  const templates = await metaMessages.fetchTemplates();
  res.json({ items: templates });
}

// GET /api/audit-logs?page=&limit=&action=
async function listAuditLogs(req, res) {
  const { page = 1, limit = 50, action = '' } = req.query;
  const query = {};
  if (action) query.action = { $regex: action, $options: 'i' };

  const skip = (Number(page) - 1) * Number(limit);
  const [items, total] = await Promise.all([
    AuditLog.find(query).populate('actor', 'name email role').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    AuditLog.countDocuments(query),
  ]);
  res.json({ items, total, page: Number(page), limit: Number(limit) });
}

module.exports = { listTemplates, listAuditLogs };
