import { test } from 'node:test';
import assert from 'node:assert/strict';
import handler, { allowedOrigin, looksLike } from '../api/photo.js';

test('photo uploads only from the site and its previews', () => {
  assert.equal(allowedOrigin('https://tccyg.com'), true);
  assert.equal(allowedOrigin('https://www.twincityconcreteyardandgarden.com'), true);
  assert.equal(allowedOrigin('https://kurts-website-final-abc123xyz-quantum-tonic.vercel.app'), true);
  assert.equal(allowedOrigin('https://evil.example'), false);
  assert.equal(allowedOrigin('https://kurts-website-final-x-quantum-tonic.vercel.app.evil.example'), false);
  assert.equal(allowedOrigin(''), false);
});

test('photo endpoint refuses other origins, types and sizes before storing anything', async () => {
  const req = (headers, method = 'POST') => new Request('https://tccyg.com/api/photo', { method, headers, body: method === 'POST' ? new Uint8Array([1, 2, 3]) : undefined });
  assert.equal((await handler.fetch(req({ origin: 'https://tccyg.com' }, 'GET'))).status, 405);
  assert.equal((await handler.fetch(req({ origin: 'https://evil.example', 'content-type': 'image/jpeg' }))).status, 403);
  assert.equal((await handler.fetch(req({ origin: 'https://tccyg.com', 'content-type': 'text/html' }))).status, 415);
  assert.equal((await handler.fetch(req({ origin: 'https://tccyg.com', 'content-type': 'image/jpeg', 'content-length': String(5 * 1024 * 1024) }))).status, 413);
});

test('only real images pass the byte check', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]).buffer;
  const html = new TextEncoder().encode('<html><body>hi</body></html>').buffer;
  assert.equal(looksLike('image/jpeg', jpeg), true);
  assert.equal(looksLike('image/jpeg', html), false);
  assert.equal(looksLike('image/png', jpeg), false);
});

test('photo endpoint refuses a non-image body labeled as an image', async () => {
  const req = new Request('https://tccyg.com/api/photo', { method: 'POST', headers: { origin: 'https://tccyg.com', 'content-type': 'image/jpeg' }, body: new TextEncoder().encode('<script>x</script>') });
  assert.equal((await handler.fetch(req)).status, 415);
});
