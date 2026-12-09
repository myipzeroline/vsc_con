export const productionOrigin = 'https://www.vessuwanconstruction.com';
export function siteOrigin(value = process.env.SEO_SITE_URL || process.env.SITE_URL): string {
  const url = new URL(value || productionOrigin);
  if (!['http:', 'https:'].includes(url.protocol)) throw Error('SITE_URL must be an HTTP(S) URL');
  if (url.hostname === 'localhost' || url.hostname.endsWith('.localhost') || url.hostname === '[::1]' || url.hostname === '0.0.0.0' || url.hostname.startsWith('127.')) return productionOrigin;
  return url.origin;
}
export function absoluteUrl(path: string, origin = siteOrigin()): string {
  return new URL(path, origin + '/').href;
}
export function contentSeo(content: { title: string; description: string; seoTitle?: string }, legacy?: { title?: string; description?: string }) {
  return { title: content.seoTitle?.trim() || legacy?.title || content.title, description: content.description || legacy?.description || content.title };
}
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
