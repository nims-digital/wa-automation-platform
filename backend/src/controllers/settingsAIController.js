const { AIConfiguration } = require('../models');
const { logAction } = require('../utils/audit');

// GET /api/settings/ai
async function get(req, res) {
  const config = await AIConfiguration.getConfig();
  res.json({ config: config.toSafeJSON() });
}

// PUT /api/settings/ai
async function update(req, res) {
  const {
    enabled, provider, apiKey, model, temperature, maxResponseLength,
    systemPrompt, businessInformation, tone, language, greeting, fallbackMessage, handoffTriggers,
    customApiUrl, customApiKeyParam, customResponseField,
  } = req.body;

  const config = await AIConfiguration.getConfig();
  if (enabled !== undefined) config.enabled = enabled;
  if (provider !== undefined) config.provider = provider;
  if (apiKey) config.setApiKey(apiKey);
  if (model !== undefined) config.model = model;
  if (temperature !== undefined) config.temperature = temperature;
  if (maxResponseLength !== undefined) config.maxResponseLength = maxResponseLength;
  if (systemPrompt !== undefined) config.systemPrompt = systemPrompt;
  if (businessInformation !== undefined) config.businessInformation = businessInformation;
  if (tone !== undefined) config.tone = tone;
  if (language !== undefined) config.language = language;
  if (greeting !== undefined) config.greeting = greeting;
  if (fallbackMessage !== undefined) config.fallbackMessage = fallbackMessage;
  if (handoffTriggers !== undefined) config.handoffTriggers = { ...config.handoffTriggers.toObject(), ...handoffTriggers };
  if (customApiUrl !== undefined) config.customApiUrl = customApiUrl;
  if (customApiKeyParam !== undefined) config.customApiKeyParam = customApiKeyParam;
  if (customResponseField !== undefined) config.customResponseField = customResponseField;

  await config.save();
  await logAction({ actor: req.user, action: 'settings.ai.update', ip: req.ip });
  res.json({ config: config.toSafeJSON() });
}

module.exports = { get, update };
