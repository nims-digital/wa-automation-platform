const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getClient } = require('./client');

const MEDIA_DIR = path.join(__dirname, '..', '..', '..', 'uploads', 'media');
fs.mkdirSync(MEDIA_DIR, { recursive: true });

const EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'video/mp4': '.mp4',
  'video/3gpp': '.3gp',
  'audio/aac': '.aac',
  'audio/mp4': '.m4a',
  'audio/mpeg': '.mp3',
  'audio/amr': '.amr',
  'audio/ogg': '.ogg',
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.ms-excel': '.xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/vnd.ms-powerpoint': '.ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
  'text/plain': '.txt',
};

// Downloads a Meta media object (by its media ID, from an inbound webhook payload)
// and stores it permanently on disk, since Meta's own media URLs expire quickly.
// Returns a relative path servable via the app's static /media route.
async function downloadAndStoreMedia(metaMediaId) {
  const details = await getMediaUrl(metaMediaId); // { url, mime_type, sha256, file_size, id }
  const buffer = await downloadMediaBuffer(details.url);

  const ext = EXT_BY_MIME[details.mime_type] || '';
  const filename = `${crypto.randomUUID()}${ext}`;
  fs.writeFileSync(path.join(MEDIA_DIR, filename), buffer);

  return {
    url: `/media/${filename}`,
    mimeType: details.mime_type,
    sha256: details.sha256,
    sizeBytes: details.file_size,
  };
}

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

// Persists a locally-uploaded file (e.g. an agent's outbound attachment, already
// on disk via multer) into permanent media storage, mirroring downloadAndStoreMedia.
function storeLocalFile(tempFilePath, mimeType) {
  const ext = EXT_BY_MIME[mimeType] || path.extname(tempFilePath) || '';
  const filename = `${crypto.randomUUID()}${ext}`;
  const destPath = path.join(MEDIA_DIR, filename);
  fs.copyFileSync(tempFilePath, destPath);
  return `/media/${filename}`;
}

module.exports = { validateMedia, uploadMedia, getMediaUrl, downloadMediaBuffer, downloadAndStoreMedia, storeLocalFile, ALLOWED_MIME, MAX_SIZE_BYTES };
