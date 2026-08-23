const { Conversation, Message, Contact } = require('../models');

function rangeFromQuery(req) {
  const { start, end, preset } = req.query;
  const now = new Date();
  if (preset === 'today') {
    const s = new Date(now); s.setHours(0, 0, 0, 0);
    return { start: s, end: now };
  }
  if (preset === 'yesterday') {
    const s = new Date(now); s.setDate(s.getDate() - 1); s.setHours(0, 0, 0, 0);
    const e = new Date(s); e.setHours(23, 59, 59, 999);
    return { start: s, end: e };
  }
  if (preset === 'last7') {
    const s = new Date(now); s.setDate(s.getDate() - 7);
    return { start: s, end: now };
  }
  if (preset === 'last30') {
    const s = new Date(now); s.setDate(s.getDate() - 30);
    return { start: s, end: now };
  }
  if (start && end) return { start: new Date(start), end: new Date(end) };
  const s = new Date(now); s.setDate(s.getDate() - 30);
  return { start: s, end: now };
}

// GET /api/analytics/dashboard
async function dashboard(req, res) {
  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  const startOfWeek = new Date(); startOfWeek.setDate(startOfWeek.getDate() - 7);

  const [
    totalConversations,
    activeConversations,
    unreadMessages,
    aiConversations,
    humanConversations,
    messagesToday,
    messagesThisWeek,
    deliveredOrRead,
    outboundThisWeek,
  ] = await Promise.all([
    Conversation.countDocuments({}),
    Conversation.countDocuments({ state: { $in: ['open', 'pending'] } }),
    Conversation.aggregate([{ $group: { _id: null, sum: { $sum: '$unreadCount' } } }]).then((r) => r[0]?.sum || 0),
    Conversation.countDocuments({ mode: 'AI' }),
    Conversation.countDocuments({ mode: 'HUMAN' }),
    Message.countDocuments({ createdAt: { $gte: startOfToday } }),
    Message.countDocuments({ createdAt: { $gte: startOfWeek } }),
    Message.countDocuments({ direction: 'outbound', status: { $in: ['delivered', 'read'] }, createdAt: { $gte: startOfWeek } }),
    Message.countDocuments({ direction: 'outbound', createdAt: { $gte: startOfWeek } }),
  ]);

  const responseRate = outboundThisWeek > 0 ? Math.round((deliveredOrRead / outboundThisWeek) * 100) : 0;

  // Average response time: pair each inbound message with the next outbound message in the same conversation (last 7 days)
  const avgResponseMs = await computeAvgResponseTime(startOfWeek);

  res.json({
    totalConversations,
    activeConversations,
    unreadMessages,
    aiConversations,
    humanConversations,
    messagesToday,
    messagesThisWeek,
    responseRate,
    avgResponseTimeSeconds: avgResponseMs ? Math.round(avgResponseMs / 1000) : null,
  });
}

async function computeAvgResponseTime(since) {
  const conversations = await Conversation.find({ lastMessageAt: { $gte: since } }).select('_id').limit(500);
  let totalMs = 0;
  let count = 0;
  for (const conv of conversations) {
    const msgs = await Message.find({ conversationId: conv._id, createdAt: { $gte: since } })
      .sort({ createdAt: 1 })
      .select('direction createdAt')
      .lean();
    for (let i = 0; i < msgs.length - 1; i++) {
      if (msgs[i].direction === 'inbound' && msgs[i + 1].direction === 'outbound') {
        totalMs += new Date(msgs[i + 1].createdAt) - new Date(msgs[i].createdAt);
        count += 1;
      }
    }
  }
  return count ? totalMs / count : null;
}

// GET /api/analytics/charts?preset=last7
async function charts(req, res) {
  const { start, end } = rangeFromQuery(req);

  const [perDay, byDirection, byMode, byType, byStatus] = await Promise.all([
    Message.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Message.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: '$direction', count: { $sum: 1 } } },
    ]),
    Message.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: '$origin', count: { $sum: 1 } } },
    ]),
    Message.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]),
    Message.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end }, direction: 'outbound' } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const mostContacted = await Message.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end } } },
    { $group: { _id: '$conversationId', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
  ]);

  res.json({ range: { start, end }, perDay, byDirection, byMode, byType, byStatus, mostContacted });
}

module.exports = { dashboard, charts };
