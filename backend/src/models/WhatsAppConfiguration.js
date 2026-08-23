const mongoose = require('mongoose');
const { encrypt, decrypt, mask } = require('../utils/crypto');

const waConfigSchema = new mongoose.Schema(
  {
    singleton: { type: String, default: 'default', unique: true },
    accessTokenEncrypted: { type: String, default: '' },
    verifyTokenEncrypted: { type: String, default: '' },
    phoneNumberId: { type: String, default: '' },
    wabaId: { type: String, default: '' },
    appId: { type: String, default: '' },
    appSecretEncrypted: { type: String, default: '' },
    apiVersion: { type: String, default: 'v20.0' },
    webhookUrl: { type: String, default: '' },
    webhookVerified: { type: Boolean, default: false },
    lastVerifiedAt: { type: Date },
    lastTestResult: {
      success: Boolean,
      message: String,
      testedAt: Date,
    },
  },
  { timestamps: true }
);

waConfigSchema.statics.getConfig = async function () {
  let config = await this.findOne({ singleton: 'default' });
  if (!config) config = await this.create({ singleton: 'default' });
  return config;
};

waConfigSchema.methods.setSecrets = function ({ accessToken, verifyToken, appSecret }) {
  if (accessToken !== undefined) this.accessTokenEncrypted = encrypt(accessToken);
  if (verifyToken !== undefined) this.verifyTokenEncrypted = encrypt(verifyToken);
  if (appSecret !== undefined) this.appSecretEncrypted = encrypt(appSecret);
};

waConfigSchema.methods.getAccessToken = function () {
  return decrypt(this.accessTokenEncrypted) || process.env.META_ACCESS_TOKEN || '';
};
waConfigSchema.methods.getVerifyToken = function () {
  return decrypt(this.verifyTokenEncrypted) || process.env.META_VERIFY_TOKEN || '';
};
waConfigSchema.methods.getAppSecret = function () {
  return decrypt(this.appSecretEncrypted) || process.env.META_APP_SECRET || '';
};
waConfigSchema.methods.getPhoneNumberId = function () {
  return this.phoneNumberId || process.env.META_PHONE_NUMBER_ID || '';
};
waConfigSchema.methods.getApiVersion = function () {
  return this.apiVersion || process.env.META_API_VERSION || 'v20.0';
};

waConfigSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  delete obj.accessTokenEncrypted;
  delete obj.verifyTokenEncrypted;
  delete obj.appSecretEncrypted;
  obj.accessTokenMasked = mask(decrypt(this.accessTokenEncrypted) || process.env.META_ACCESS_TOKEN || '');
  obj.verifyTokenSet = !!this.verifyTokenEncrypted || !!process.env.META_VERIFY_TOKEN;
  obj.appSecretSet = !!this.appSecretEncrypted || !!process.env.META_APP_SECRET;
  return obj;
};

module.exports = mongoose.model('WhatsAppConfiguration', waConfigSchema);
