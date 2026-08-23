const axios = require('axios');
const { WhatsAppConfiguration } = require('../../models');

// Builds an authenticated axios instance pointed at the Graph API using
// current settings (DB config takes precedence over env vars).
async function getClient() {
  const config = await WhatsAppConfiguration.getConfig();
  const accessToken = config.getAccessToken();
  const apiVersion = config.getApiVersion();

  if (!accessToken) {
    const err = new Error('WhatsApp Access Token is not configured. Go to Settings → WhatsApp.');
    err.statusCode = 400;
    throw err;
  }

  const instance = axios.create({
    baseURL: `https://graph.facebook.com/${apiVersion}`,
    headers: { Authorization: `Bearer ${accessToken}` },
    timeout: 15000,
  });

  return { instance, config, phoneNumberId: config.getPhoneNumberId() };
}

module.exports = { getClient };
