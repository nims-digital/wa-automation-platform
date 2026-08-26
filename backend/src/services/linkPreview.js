const axios = require('axios');

// Simple in-memory cache so repeated views of the same link (e.g. scrolling
// back through history) don't re-fetch the target site every time.
const cache = new Map();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function getMetaTag(html, patterns) {
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decodeHtmlEntities(match[1].trim());
  }
  return '';
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function resolveUrl(maybeRelative, base) {
  try {
    return new URL(maybeRelative, base).toString();
  } catch {
    return maybeRelative;
  }
}

async function fetchLinkPreview(url) {
  const cached = cache.get(url);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.data;

  let hostname = '';
  try {
    hostname = new URL(url).hostname;
  } catch {
    const e = new Error('That does not look like a valid URL.');
    e.statusCode = 400;
    throw e;
  }

  const { data: html } = await axios.get(url, {
    timeout: 6000,
    maxContentLength: 2 * 1024 * 1024, // don't download huge pages just for meta tags
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; NSKLinkPreview/1.0; +https://example.com)',
      Accept: 'text/html',
    },
    responseType: 'text',
  });

  const title =
    getMetaTag(html, [
      /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i,
    ]) || getMetaTag(html, [/<title[^>]*>([^<]+)<\/title>/i]);

  const description = getMetaTag(html, [
    /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i,
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i,
  ]);

  let image = getMetaTag(html, [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
  ]);
  if (image) image = resolveUrl(image, url);

  const siteName =
    getMetaTag(html, [/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)["']/i]) || hostname;

  const result = { url, title: title.slice(0, 200), description: description.slice(0, 300), image, siteName };
  cache.set(url, { at: Date.now(), data: result });
  return result;
}

module.exports = { fetchLinkPreview };
