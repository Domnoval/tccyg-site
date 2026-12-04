// Stores a quote-form photo in the site's Vercel Blob store and returns its
// address, so the lead email can link to it. Formspree's plan does not take
// file uploads, so the photo travels as a link instead of an attachment.
//
// The browser shrinks the photo before sending it, so requests stay well under
// the 4.5 MB function limit. Only images from this site's own pages are taken.
import { put } from '@vercel/blob';

const MAX_BYTES = 4 * 1024 * 1024;
const SITE_HOSTS = new Set([
  'tccyg.com', 'www.tccyg.com',
  'twincityconcreteyardandgarden.com', 'www.twincityconcreteyardandgarden.com',
  'kurts-website-final.vercel.app',
]);
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif' };

export function allowedOrigin(origin) {
  try {
    const host = new URL(origin).hostname;
    // Preview deployments of this project only.
    return SITE_HOSTS.has(host) || /^kurts-website-final-[a-z0-9-]+-quantum-tonic\.vercel\.app$/.test(host);
  } catch { return false; }
}

export default {
  async fetch(request) {
    const headers = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' };
    const fail = (status, error) => new Response(JSON.stringify({ error }), { status, headers });
    if (request.method !== 'POST') return fail(405, 'method');
    if (!allowedOrigin(request.headers.get('origin') || '')) return fail(403, 'origin');
    const type = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const ext = TYPES[type];
    if (!ext) return fail(415, 'type');
    const declared = Number(request.headers.get('content-length') || 0);
    if (declared > MAX_BYTES) return fail(413, 'size');
    const body = await request.arrayBuffer();
    if (!body.byteLength) return fail(400, 'empty');
    if (body.byteLength > MAX_BYTES) return fail(413, 'size');
    const day = new Date().toISOString().slice(0, 10);
    const blob = await put(`quote-photos/${day}/photo.${ext}`, body, {
      access: 'public', contentType: type, addRandomSuffix: true,
    });
    return new Response(JSON.stringify({ url: blob.url }), { status: 200, headers });
  },
};
