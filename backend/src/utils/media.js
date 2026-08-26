// Media (images, documents, etc.) is served by the backend at relative paths
// like "/media/abc123.jpg". In dev, Vite's proxy makes relative paths work as-is.
// In production, when the frontend and backend live on different domains
// (e.g. Vercel + Render), we need to prefix with the real backend origin.
export function mediaUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path; // already absolute
  const base = import.meta.env.VITE_API_URL || '';
  return `${base}${path}`;
}
