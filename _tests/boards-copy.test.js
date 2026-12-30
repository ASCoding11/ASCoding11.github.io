// The Leaderboards download everyone's nodes at most once in five minutes for each device, whichever page asks, and the
// player's own scores are always fresh.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { fn } = require('./lib.js');

function device() {
  const w = { now: 1e12, reads: [], db: { a: { n: 'Ann', ge: 'box', ac: 'box' }, me: { n: 'Me', s: 1 } } }, stores = {};
  const caches = { open: async n => stores[n] || (stores[n] = { m: {}, async match(k) { return this.m[k] && new Response(this.m[k]); }, async put(k, r) { this.m[k] = await r.text(); } }) };
  const D = { now: () => w.now };
  const db = { ref: p => ({ once: async () => { w.reads.push(p); const u = p.split('/')[1]; const v = u ? w.db[u] : w.db; return { val: () => (v === undefined ? null : JSON.parse(JSON.stringify(v))) }; } }) };
  w.stores = stores;
  // a page: its own copy of the code, on the same device
  w.page = (over) => { const f = new Function('caches', 'Date', 'Response', 'PATH', 'FRESH', 'COPY', 'COPY_KEY', fn('leaderboard.js', 'async function nodes(') + fn('leaderboard.js', 'async function keep(') + ';return nodes')(over === undefined ? caches : over, D, Response, 'P', 3e5, 'lb-nodes', '/k'); return async (uids, force) => { w.reads = []; const r = await f(db, uids, force); await new Promise(z => setTimeout(z, 5)); return r; }; };
  return w;
}

test('a second page within five minutes reads only the player’s own node', async () => {
  const d = device();
  const first = await d.page()(['me']); assert.deepEqual(d.reads, ['P']); assert.equal(first.v.a.n, 'Ann');
  d.db.me.s = 2; d.db.a.n = 'Changed'; d.now += 4 * 6e4;
  const again = await d.page()(['me']);
  assert.deepEqual(d.reads, ['P/me']); assert.equal(again.v.me.s, 2); assert.equal(again.v.a.n, 'Ann'); assert.equal(again.t, first.t);
});

test('after five minutes, or with Refresh, everything is downloaded again', async () => {
  const d = device(), p = d.page();
  await p(['me']); d.db.a.n = 'New'; d.now += 10;
  assert.equal((await p(['me'], true)).v.a.n, 'New'); assert.deepEqual(d.reads, ['P']);
  d.now += 6 * 6e4; d.db.a.n = 'Newer';
  assert.equal((await p(['me'])).v.a.n, 'Newer'); assert.deepEqual(d.reads, ['P']);
  d.now -= 864e5; await p(['me']); assert.deepEqual(d.reads, ['P']);   // a clock that was put back
});

test('the sealed boxes are not kept, and a player with no node yet is no problem', async () => {
  const d = device(); await d.page()(['new']);
  assert.ok(!/box/.test(d.stores['lb-nodes'].m['/k']));
  assert.equal((await d.page()(['new'])).v.new, undefined);
});

test('a browser with no storage, or a damaged copy, downloads as before', async () => {
  const d = device();
  assert.equal((await d.page(null)(['me'])).v.a.n, 'Ann'); assert.deepEqual(d.reads, ['P']);
  await d.page()(['me']); d.stores['lb-nodes'].m['/k'] = '{oops';
  assert.equal((await d.page()(['me'])).v.a.n, 'Ann'); assert.deepEqual(d.reads, ['P']);
});
