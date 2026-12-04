import { test } from 'node:test';
import assert from 'node:assert/strict';
import handler, { allowedOrigin } from '../api/photo.js';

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
