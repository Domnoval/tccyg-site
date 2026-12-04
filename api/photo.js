// Stores a quote-form photo in the site's Vercel Blob store and returns its
// address, so the lead email can link to it. Formspree's plan does not take
// file uploads, so the photo travels as a link instead of an attachment.
//
// The browser shrinks the photo before sending it, so requests stay well under
// the 4.5 MB function limit. Only images from this site's own pages are taken.
import { put, list } from '@vercel/blob';

const MAX_BYTES = 4 * 1024 * 1024;
// A ceiling on photos stored per day, so a script that fakes the site's origin
// cannot run up storage. Kurt gets a handful of quote requests a day; past the
// ceiling, the form still sends the request, just without the photo.
const DAILY_LIMIT = 40;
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

// The first bytes of the file must match the image type it claims to be,
// so the store only ever holds real images.
export function looksLike(type, bytes) {
  const b = new Uint8Array(bytes.slice(0, 16));
  const ascii = (i, n) => String.fromCharCode(...b.slice(i, i + n));
  if (type === 'image/jpeg') return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === 'image/png') return b[0] === 0x89 && ascii(1, 3) === 'PNG';
  if (type === 'image/webp') return ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP';
  if (type === 'image/heic' || type === 'image/heif') return ascii(4, 4) === 'ftyp';
  return false;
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
    if (!looksLike(type, body)) return fail(415, 'not an image');
    const day = new Date().toISOString().slice(0, 10);
    const today = await list({ prefix: `quote-photos/${day}/`, limit: DAILY_LIMIT });
    if (today.blobs.length >= DAILY_LIMIT) return fail(429, 'daily limit');
    const blob = await put(`quote-photos/${day}/photo.${ext}`, body, {
      access: 'public', contentType: type, addRandomSuffix: true,
    });
    return new Response(JSON.stringify({ url: blob.url }), { status: 200, headers });
  },
};
