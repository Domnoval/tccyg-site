import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { conversionJs, ADS_QUOTE } from '../lib/ads.js';

// Runs the thank-you page's conversion script against a fake page.
function run(search, store = new Map()) {
  const calls = [];
  const ctx = {
    URLSearchParams,
    location: { search },
    sessionStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    gtag: (...args) => calls.push(args),
  };
  vm.runInNewContext(conversionJs, ctx);
  return calls;
}

test('a submitted quote fires one conversion with its id', () => {
  const calls = run('?q=q-mf3k2a1b-x7y8z9');
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [['event', 'conversion', { send_to: ADS_QUOTE, transaction_id: 'q-mf3k2a1b-x7y8z9' }]]);
});

test('the photo notice parameter does not get in the way', () => {
  assert.equal(run('?photo=missing&q=q-mf3k2a1b-x7y8z9').length, 1);
});

test('a reload of the thank-you page does not fire again', () => {
  const store = new Map();
  assert.equal(run('?q=q-mf3k2a1b-x7y8z9', store).length, 1);
  assert.equal(run('?q=q-mf3k2a1b-x7y8z9', store).length, 0);
});

test('opening the thank-you page without a submit fires nothing', () => {
  assert.equal(run('').length, 0);
  assert.equal(run('?photo=missing').length, 0);
  assert.equal(run('?q=<script>').length, 0);
});

test('the id the form makes is one the thank-you page accepts', async () => {
  const js = await readFile(new URL('../src/site.js', import.meta.url), 'utf8');
  const make = js.match(/var txid = ([^;]+);/)[1];
  for (let i = 0; i < 200; i++) {
    const id = vm.runInNewContext(make, { Date, Math });
    assert.equal(run('?q=' + id).length, 1, id);
  }
});
