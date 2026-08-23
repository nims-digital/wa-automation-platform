const { WhatsAppConfiguration } = require('../models');
const metaMessages = require('../services/meta/messages');
const { logAction } = require('../utils/audit');

// GET /api/settings/whatsapp
async function get(req, res) {
  const config = await WhatsAppConfiguration.getConfig();
  res.json({ config: config.toSafeJSON() });
}

// PUT /api/settings/whatsapp
async function update(req, res) {
  const { accessToken, verifyToken, phoneNumberId, wabaId, appId, appSecret, apiVersion, webhookUrl } = req.body;
  const config = await WhatsAppConfiguration.getConfig();

  config.setSecrets({ accessToken, verifyToken, appSecret });
  if (phoneNumberId !== undefined) config.phoneNumberId = phoneNumberId;
  if (wabaId !== undefined) config.wabaId = wabaId;
  if (appId !== undefined) config.appId = appId;
  if (apiVersion !== undefined) config.apiVersion = apiVersion;
  if (webhookUrl !== undefined) config.webhookUrl = webhookUrl;
  // Any credential change invalidates prior verification status.
  if (accessToken !== undefined || appSecret !== undefined) config.webhookVerified = false;

  await config.save();
  await logAction({ actor: req.user, action: 'settings.whatsapp.update', ip: req.ip });
  res.json({ config: config.toSafeJSON() });
}

// POST /api/settings/whatsapp/test — verifies the access token/phone number by calling Meta
async function testConnection(req, res) {
  const config = await WhatsAppConfiguration.getConfig();
  try {
    // A lightweight call: fetch phone number details via Graph API using the messages service's client
    const { getClient } = require('../services/meta/client');
    const { instance, phoneNumberId } = await getClient();
    const { data } = await instance.get(`/${phoneNumberId}`, { params: { fields: 'display_phone_number,verified_name,quality_rating' } });

    config.lastTestResult = { success: true, message: `Connected as ${data.display_phone_number} (${data.verified_name})`, testedAt: new Date() };
    await config.save();
    res.json({ success: true, data });
  } catch (err) {
    config.lastTestResult = { success: false, message: err.message, testedAt: new Date() };
    await config.save();
    res.status(400).json({ success: false, error: err.message });
  }
}

module.exports = { get, update, testConnection };
