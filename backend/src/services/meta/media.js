const FormData = require('form-data');
const fs = require('fs');
const { getClient } = require('./client');

const ALLOWED_MIME = {
  image: ['image/jpeg', 'image/png', 'image/webp'],
  video: ['video/mp4', 'video/3gpp'],
  audio: ['audio/aac', 'audio/mp4', 'audio/mpeg', 'audio/amr', 'audio/ogg'],
  document: [
    'text/plain',
    'application/pdf',
    'application/vnd.ms-powerpoint',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ],
  sticker: ['image/webp'],
};

const MAX_SIZE_BYTES = {
  image: 5 * 1024 * 1024,
  video: 16 * 1024 * 1024,
  audio: 16 * 1024 * 1024,
  document: 100 * 1024 * 1024,
  sticker: 500 * 1024,
};

function validateMedia(type, mimeType, sizeBytes) {
  if (!ALLOWED_MIME[type]) {
    const e = new Error(`Unsupported media type: ${type}`);
    e.statusCode = 400;
    throw e;
  }
  if (!ALLOWED_MIME[type].includes(mimeType)) {
    const e = new Error(`Unsupported MIME type "${mimeType}" for ${type} messages.`);
    e.statusCode = 400;
    throw e;
  }
  if (sizeBytes > MAX_SIZE_BYTES[type]) {
    const e = new Error(`File exceeds Meta's ${MAX_SIZE_BYTES[type] / (1024 * 1024)}MB limit for ${type}.`);
    e.statusCode = 400;
    throw e;
  }
}

// Uploads a local file to Meta, returns the media ID to reference in a send call.
async function uploadMedia(filePath, mimeType) {
  const { instance, phoneNumberId } = await getClient();
  const form = new FormData();
  form.append('messaging_product', 'whatsapp');
  form.append('file', fs.createReadStream(filePath), { contentType: mimeType });

  const { data } = await instance.post(`/${phoneNumberId}/media`, form, {
    headers: form.getHeaders(),
    maxContentLength: Infinity,
    maxBodyLength: Infinity,
  });
  return data.id; // Meta media ID
}

// Resolves a temporary download URL for a media ID (URLs expire quickly - fetch and store promptly).
async function getMediaUrl(mediaId) {
  const { instance } = await getClient();
  const { data } = await instance.get(`/${mediaId}`);
  return data; // { url, mime_type, sha256, file_size, id }
}

async function downloadMediaBuffer(url) {
  const { instance } = await getClient();
  const { data } = await instance.get(url, { responseType: 'arraybuffer' });
  return Buffer.from(data);
}

module.exports = { validateMedia, uploadMedia, getMediaUrl, downloadMediaBuffer, ALLOWED_MIME, MAX_SIZE_BYTES };
