const { getDbStatus } = require('../config/db');
const { WhatsAppConfiguration, AIConfiguration } = require('../models');

// GET /api/system/status
async function status(req, res) {
  const db = getDbStatus();
  const waConfig = await WhatsAppConfiguration.getConfig();
  const aiConfig = await AIConfiguration.getConfig();

  res.json({
    mongodb: { connected: db.connected, name: db.name },
    whatsappApi: { configured: !!waConfig.getAccessToken(), phoneNumberId: waConfig.getPhoneNumberId() || null },
    webhook: { verified: waConfig.webhookVerified, lastVerifiedAt: waConfig.lastVerifiedAt },
    ai: { enabled: aiConfig.enabled, provider: aiConfig.provider, apiKeySet: !!aiConfig.getApiKey() },
    queue: { running: true }, // in-process retry queue is always active while the server runs
  });
}

module.exports = { status };
