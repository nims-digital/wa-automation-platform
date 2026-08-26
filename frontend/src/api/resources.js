import api from './client';

export const authApi = {
  setupStatus: () => api.get('/auth/setup-status').then((r) => r.data),
  setup: (payload) => api.post('/auth/setup', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  updateMe: (payload) => api.patch('/auth/me', payload).then((r) => r.data),
};

export const conversationsApi = {
  list: (params) => api.get('/conversations', { params }).then((r) => r.data),
  startChat: (formData) =>
    api.post('/conversations/start', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data),
  detail: (id) => api.get(`/conversations/${id}`).then((r) => r.data),
  messages: (id, params) => api.get(`/conversations/${id}/messages`, { params }).then((r) => r.data),
  update: (id, payload) => api.patch(`/conversations/${id}`, payload).then((r) => r.data),
  markRead: (id) => api.post(`/conversations/${id}/read`).then((r) => r.data),
  sendText: (id, text) => api.post(`/conversations/${id}/messages`, { text }).then((r) => r.data),
  sendMedia: (id, formData) =>
    api.post(`/conversations/${id}/messages/media`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data),
  sendTemplate: (id, payload) => api.post(`/conversations/${id}/messages/template`, payload).then((r) => r.data),
  sendInteractiveButtons: (id, bodyText, buttons, imageFile) => {
    const formData = new FormData();
    formData.append('bodyText', bodyText);
    formData.append('buttons', JSON.stringify(buttons));
    if (imageFile) formData.append('headerImage', imageFile);
    return api
      .post(`/conversations/${id}/messages/interactive/buttons`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
  aiSuggestion: (id, lastCustomerMessage) =>
    api.post(`/conversations/${id}/ai-suggestion`, { lastCustomerMessage }).then((r) => r.data),
};

export const contactsApi = {
  list: (params) => api.get('/contacts', { params }).then((r) => r.data),
  detail: (id) => api.get(`/contacts/${id}`).then((r) => r.data),
  update: (id, payload) => api.patch(`/contacts/${id}`, payload).then((r) => r.data),
  addNote: (id, text) => api.post(`/contacts/${id}/notes`, { text }).then((r) => r.data),
};

export const analyticsApi = {
  dashboard: () => api.get('/analytics/dashboard').then((r) => r.data),
  charts: (params) => api.get('/analytics/charts', { params }).then((r) => r.data),
};

export const settingsApi = {
  getWhatsApp: () => api.get('/settings/whatsapp').then((r) => r.data),
  updateWhatsApp: (payload) => api.put('/settings/whatsapp', payload).then((r) => r.data),
  testWhatsApp: () => api.post('/settings/whatsapp/test').then((r) => r.data),
  getAI: () => api.get('/settings/ai').then((r) => r.data),
  updateAI: (payload) => api.put('/settings/ai', payload).then((r) => r.data),
  getDatabase: () => api.get('/settings/database').then((r) => r.data),
  testDatabase: () => api.post('/settings/database/test').then((r) => r.data),
};

export const usersApi = {
  list: () => api.get('/users').then((r) => r.data),
  create: (payload) => api.post('/users', payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/users/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/users/${id}`).then((r) => r.data),
};

export const templatesApi = {
  list: () => api.get('/templates').then((r) => r.data),
};

export const auditLogsApi = {
  list: (params) => api.get('/audit-logs', { params }).then((r) => r.data),
};

export const linkPreviewApi = {
  get: (url) => api.get('/link-preview', { params: { url } }).then((r) => r.data),
};

export const systemApi = {
  status: () => api.get('/system/status').then((r) => r.data),
};
