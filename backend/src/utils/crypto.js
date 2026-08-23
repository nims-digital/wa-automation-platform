const CryptoJS = require('crypto-js');

function getKey() {
  const key = process.env.SETTINGS_ENCRYPTION_KEY;
  if (!key || key.length < 16) {
    throw new Error('SETTINGS_ENCRYPTION_KEY must be set in .env (16+ chars) to store sensitive settings.');
  }
  return key;
}

function encrypt(plainText) {
  if (plainText === undefined || plainText === null || plainText === '') return '';
  return CryptoJS.AES.encrypt(String(plainText), getKey()).toString();
}

function decrypt(cipherText) {
  if (!cipherText) return '';
  try {
    const bytes = CryptoJS.AES.decrypt(cipherText, getKey());
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch {
    return '';
  }
}

// Masks a secret for display, e.g. "EAAxxxxx...9f3a"
function mask(value) {
  if (!value) return '';
  if (value.length <= 8) return '••••••••';
  return `${value.slice(0, 4)}${'•'.repeat(Math.max(4, value.length - 8))}${value.slice(-4)}`;
}

module.exports = { encrypt, decrypt, mask };
