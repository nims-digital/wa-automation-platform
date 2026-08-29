const mongoose = require('mongoose');
const { encrypt, decrypt } = require('../utils/crypto');

const aiConfigSchema = new mongoose.Schema(
  {
    singleton: { type: String, default: 'default', unique: true },
    enabled: { type: Boolean, default: false },
    provider: { type: String, default: 'anthropic' },
    apiKeyEncrypted: { type: String, default: '' },
    model: { type: String, default: 'claude-sonnet-4-6' },
    temperature: { type: Number, default: 0.4, min: 0, max: 1 },
    maxResponseLength: { type: Number, default: 500 },
    systemPrompt: {
      type: String,
      default:
        "You are the official AI assistant of The Winner's Academy, responding on WhatsApp. Be professional, concise, and accurate. Never invent fees, admission dates, or policies. If information is unavailable or the request is complex, hand off to a human agent.",
    },
    businessInformation: { type: String, default: '' },
    tone: { type: String, default: 'professional' },
    language: { type: String, default: 'English' },
    greeting: { type: String, default: "Hello! Welcome to The Winner's Academy. How can I help you today?" },
    fallbackMessage: {
      type: String,
      default: "I'm not fully sure about that — let me connect you with one of our team members.",
    },
    handoffTriggers: {
      onHumanRequest: { type: Boolean, default: true },
      onComplaint: { type: Boolean, default: true },
      onComplexQuestion: { type: Boolean, default: true },
      onAdmissionCounselorRequest: { type: Boolean, default: true },
      onUncertainty: { type: Boolean, default: true },
    },
    // Used only when provider === 'custom' — lets an admin plug in any simple
    // GET-based Q&A API (e.g. "https://api-rebix.zone.id/api/gemini?q=...").
    customApiUrl: { type: String, default: '' },
    customApiKeyParam: { type: String, default: 'apikey' }, // query param name the API expects for the key; leave blank if the API needs no key
    customResponseField: { type: String, default: 'message' }, // dot-path into the JSON response, e.g. "message" or "data.reply"
  },
  { timestamps: true }
);

aiConfigSchema.statics.getConfig = async function () {
  let config = await this.findOne({ singleton: 'default' });
  if (!config) config = await this.create({ singleton: 'default' });
  return config;
};

aiConfigSchema.methods.setApiKey = function (plainKey) {
  this.apiKeyEncrypted = encrypt(plainKey);
};

aiConfigSchema.methods.getApiKey = function () {
  return decrypt(this.apiKeyEncrypted) || process.env.AI_API_KEY || '';
};

aiConfigSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  delete obj.apiKeyEncrypted;
  obj.apiKeySet = !!this.apiKeyEncrypted || !!process.env.AI_API_KEY;
  return obj;
};

module.exports = mongoose.model('AIConfiguration', aiConfigSchema);
  
