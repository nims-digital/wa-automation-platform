const { getClient } = require('./client');

function unwrapError(err) {
  const metaError = err.response?.data?.error;
  if (metaError) {
    const e = new Error(`Meta API error: ${metaError.message} (code ${metaError.code}${metaError.error_subcode ? `/${metaError.error_subcode}` : ''})`);
    e.statusCode = err.response.status >= 500 ? 502 : 400;
    e.metaError = metaError;
    return e;
  }
  return err;
}

async function sendText(waId, body, { previewUrl = false } = {}) {
  const { instance, phoneNumberId } = await getClient();
  try {
    const { data } = await instance.post(`/${phoneNumberId}/messages`, {
      messaging_product: 'whatsapp',
      to: waId,
      type: 'text',
      text: { body, preview_url: previewUrl },
    });
    return data; // { messages: [{ id: 'wamid...' }], ... }
  } catch (err) {
    throw unwrapError(err);
  }
}

async function sendMedia(waId, type, mediaId, caption) {
  // type: image | video | audio | document | sticker
  const { instance, phoneNumberId } = await getClient();
  const payload = {
    messaging_product: 'whatsapp',
    to: waId,
    type,
    [type]: { id: mediaId, ...(caption && type !== 'audio' && type !== 'sticker' ? { caption } : {}) },
  };
  try {
    const { data } = await instance.post(`/${phoneNumberId}/messages`, payload);
    return data;
  } catch (err) {
    throw unwrapError(err);
  }
}

async function sendLocation(waId, { latitude, longitude, name, address }) {
  const { instance, phoneNumberId } = await getClient();
  try {
    const { data } = await instance.post(`/${phoneNumberId}/messages`, {
      messaging_product: 'whatsapp',
      to: waId,
      type: 'location',
      location: { latitude, longitude, name, address },
    });
    return data;
  } catch (err) {
    throw unwrapError(err);
  }
}

// buttons: [{ id: 'admissions', title: 'Admissions' }, ...] (max 3, per Meta limits)
async function sendInteractiveButtons(waId, bodyText, buttons, headerImageMediaId) {
  if (!buttons?.length || buttons.length > 3) {
    const e = new Error('Interactive reply buttons require 1-3 buttons (Meta API limit).');
    e.statusCode = 400;
    throw e;
  }
  const { instance, phoneNumberId } = await getClient();
  try {
    const interactive = {
      type: 'button',
      body: { text: bodyText },
      action: {
        buttons: buttons.map((b) => ({ type: 'reply', reply: { id: b.id, title: b.title } })),
      },
    };
    if (headerImageMediaId) {
      interactive.header = { type: 'image', image: { id: headerImageMediaId } };
    }
    const { data } = await instance.post(`/${phoneNumberId}/messages`, {
      messaging_product: 'whatsapp',
      to: waId,
      type: 'interactive',
      interactive,
    });
    return data;
  } catch (err) {
    throw unwrapError(err);
  }
}

// sections: [{ title, rows: [{ id, title, description }] }] — Meta limits apply (max 10 rows total)
async function sendInteractiveList(waId, bodyText, buttonText, sections) {
  const { instance, phoneNumberId } = await getClient();
  try {
    const { data } = await instance.post(`/${phoneNumberId}/messages`, {
      messaging_product: 'whatsapp',
      to: waId,
      type: 'interactive',
      interactive: {
        type: 'list',
        body: { text: bodyText },
        action: { button: buttonText, sections },
      },
    });
    return data;
  } catch (err) {
    throw unwrapError(err);
  }
}

async function sendTemplate(waId, templateName, languageCode, components = []) {
  const { instance, phoneNumberId } = await getClient();
  try {
    const { data } = await instance.post(`/${phoneNumberId}/messages`, {
      messaging_product: 'whatsapp',
      to: waId,
      type: 'template',
      template: { name: templateName, language: { code: languageCode }, components },
    });
    return data;
  } catch (err) {
    throw unwrapError(err);
  }
}

async function markAsRead(waMessageId) {
  const { instance, phoneNumberId } = await getClient();
  try {
    await instance.post(`/${phoneNumberId}/messages`, {
      messaging_product: 'whatsapp',
      status: 'read',
      message_id: waMessageId,
    });
  } catch (err) {
    // Non-fatal; log and continue.
    console.warn('[Meta] markAsRead failed:', err.response?.data || err.message);
  }
}

async function fetchTemplates() {
  const { instance, config } = await getClient();
  const wabaId = config.wabaId || process.env.META_WABA_ID;
  if (!wabaId) {
    const e = new Error('WABA ID is not configured. Go to Settings → WhatsApp.');
    e.statusCode = 400;
    throw e;
  }
  try {
    const { data } = await instance.get(`/${wabaId}/message_templates`, {
      params: { limit: 100 },
    });
    return data.data || [];
  } catch (err) {
    throw unwrapError(err);
  }
}

module.exports = {
  sendText,
  sendMedia,
  sendLocation,
  sendInteractiveButtons,
  sendInteractiveList,
  sendTemplate,
  markAsRead,
  fetchTemplates,
};
