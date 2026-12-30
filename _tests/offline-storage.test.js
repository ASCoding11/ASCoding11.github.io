// Offline mode (sw.js) keeps one copy of each file, and past its limit drops the games nobody opened for the longest.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const SW = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
const SITE = 'https://ascoding11.com', BR = '/e63334287a3deaa3/', HOUR = 36e5, DAY = 24 * HOUR, MB = 1e6;

class Cache {
  constructor() { this.m = new Map(); }
  _k(q) { return new URL(typeof q === 'string' ? q : q.url, SITE).href; }
  _all(q, o) { const k = this._k(q), bare = u => u.split('?')[0]; return [...this.m.keys()].filter(u => (o && o.ignoreSearch ? bare(u) === bare(k) : u === k)); }
  async match(q, o) { const k = this._all(q, o)[0]; return k && this.m.get(k); }
  async put(q, r) { this.m.set(this._k(q), r); }
  async delete(q, o) { const ks = this._all(q, o); ks.forEach(k => this.m.delete(k)); return ks.length > 0; }
  async keys(q, o) { return (q ? this._all(q, o) : [...this.m.keys()]).map(url => ({ url })); }
}
// A file of a given size, without really filling the memory.
const file = (size, tag) => ({ status: 200, redirected: false, type: 'basic', size, headers: new Map([['etag', tag || 't']]), clone() { return this; }, blob: async () => ({ size }) });

function browser() {
  const on = {}, stores = {}, w = { now: 1e12, online: true, sizes: {}, fetched: [], how: {} };
  const caches = { open: async n => stores[n] || (stores[n] = new Cache()), keys: async () => Object.keys(stores), delete: async n => delete stores[n] };
  const usage = () => Object.values(stores).reduce((s, c) => s + [...c.m.values()].reduce((a, r) => a + (r.size || 0), 0), 0);
  const D = class extends Date { static now() { return w.now; } };
  const env = { caches, URL, Response, Date: D, navigator: { storage: { estimate: async () => ({ usage: usage() }) } }, location: { origin: SITE },
    addEventListener: (n, f) => { on[n] = f; }, skipWaiting() {}, clients: { claim() {} },
    fetch: async (q, o) => { const u = new URL(typeof q === 'string' ? q : q.url, SITE); w.fetched.push(u.href); w.how[u.pathname] = (o && o.cache) || q.cache; if (!w.online) throw new TypeError('offline'); return file(w.sizes[u.pathname] || 1000, w.tag); } };
  env.self = env;
  vm.runInNewContext(SW, env);
  const settle = async ps => { for (let i = 0; i < ps.length; i++) await ps[i]; };
  return Object.assign(w, {
    stores, usage, files: () => [...(stores['site-v2'] ? stores['site-v2'].m.keys() : [])].map(u => u.replace(SITE, '')),
    async open(u, mode, cache) { const ps = []; let res; on.fetch({ request: { method: 'GET', url: SITE + u, mode: mode || 'no-cors', cache: cache || 'default', headers: new Map() }, respondWith(p) { res = p; }, waitUntil(p) { ps.push(p); } }); let r = null; try { r = await res; } catch (e) {} await settle(ps); return r; },
    async visit(urls) { const ps = []; on.message({ data: { cache: urls.map(u => SITE + u) }, waitUntil(p) { ps.push(p); } }); await settle(ps); }
  });
}

test('scripts, styles and JSON are checked with the server before use, so a new page never meets an old script', async () => {
  const b = browser();
  for (const f of ['spire/game.js', 'spire/scene.mjs', 'spire/look.css', 'play/games.json', 'stats.js?v=1']) await b.open(BR + f);
  for (const f of ['spire/game.js', 'spire/scene.mjs', 'spire/look.css', 'play/games.json', 'stats.js']) assert.equal(b.how[BR + f], 'no-cache', f);
  await b.open(BR + 'spire/', 'navigate'); await b.open(BR + 'spire/cover.webp'); await b.open(BR + 'spire/reload.js', 'cors', 'no-store');
  assert.equal(b.how[BR + 'spire/'], 'default'); assert.equal(b.how[BR + 'spire/cover.webp'], 'default'); assert.equal(b.how[BR + 'spire/reload.js'], 'no-store');
  b.online = false;
  assert.ok(await b.open(BR + 'spire/game.js'), 'the saved script still opens offline');
});

test('a script asked for with a new ?v= replaces the old copy', async () => {
  const b = browser();
  await b.open(BR + 'stats.js?v=1'); b.tag = 'new'; await b.open(BR + 'stats.js?v=2');
  assert.deepEqual(b.files(), [BR + 'stats.js']);
  b.online = false;
  assert.equal((await b.open(BR + 'stats.js?v=2')).headers.get('etag'), 'new');
});

test('copies an older version saved with their ? still open offline, and go once there is a new one', async () => {
  const b = browser(); await b.open('/');
  const c = b.stores['site-v2'];
  await c.put(SITE + BR + 'stats.js?v=1', file(10, 'one')); await c.put(SITE + BR + 'stats.js?v=2', file(10, 'two'));
  b.online = false; assert.equal((await b.open(BR + 'stats.js?v=2')).headers.get('etag'), 'two');
  b.online = true; await b.open(BR + 'stats.js?v=3');
  assert.deepEqual(b.files(), ['/', BR + 'stats.js']);
});

test('past the limit, the games unopened for the longest go whole, and the shared files stay', async () => {
  const b = browser();
  for (const [i, g] of ['a', 'b', 'c', 'd'].entries()) {
    b.sizes[BR + g + '/big.bin'] = 90 * MB;
    await b.open(BR + g + '/', 'navigate'); await b.open(BR + g + '/big.bin'); await b.open(BR + 'stats.js');
    b.now += 2 * DAY;
    if (i === 2) { await b.open(BR + 'a/', 'navigate'); b.now += 2 * DAY; }   // a is opened again, so b is the oldest
  }
  assert.ok(b.usage() > 300 * MB);
  await b.visit(['/']);
  assert.deepEqual(b.files().sort(), ['/', BR + 'stats.js', BR + 'a/', BR + 'a/big.bin', BR + 'd/', BR + 'd/big.bin'].sort());
  b.online = false; assert.equal((await b.open(BR + 'a/', 'navigate')).status, 200);
});

test('under the limit nothing goes, and what was opened today stays even past it', async () => {
  const b = browser();
  for (const g of ['a', 'b']) { b.sizes[BR + g + '/big.bin'] = 140 * MB; await b.open(BR + g + '/big.bin'); }
  b.now += 9 * DAY; await b.visit(['/']);
  assert.equal(b.files().length, 3);
  b.now += DAY; await b.open(BR + 'a/x.js'); await b.open(BR + 'b/x.js');
  b.sizes[BR + 'c/big.bin'] = 140 * MB; await b.open(BR + 'c/big.bin'); await b.visit(['/']);
  assert.equal(b.files().filter(f => /big/.test(f)).length, 3);
  b.now += 2 * DAY; await b.open(BR + 'c/x.js'); await b.visit(['/']);                  // a later day: the oldest goes, and only once a day
  assert.deepEqual(b.files().filter(f => /big/.test(f)), [BR + 'c/big.bin']);
  b.now += HOUR; for (const g of ['d', 'e']) { b.sizes[BR + g + '/big.bin'] = 140 * MB; await b.open(BR + g + '/big.bin'); } b.now += HOUR; await b.visit(['/']);
  assert.equal(b.files().filter(f => /big/.test(f)).length, 3);
});

test('a game’s saved files from before dates were kept go first', async () => {
  const b = browser(); await b.open('/');
  await b.stores['site-v2'].put(SITE + BR + 'old/index.html', file(200 * MB)); b.sizes[BR + 'new/big.bin'] = 150 * MB; await b.open(BR + 'new/big.bin');
  b.now += 3 * DAY; await b.visit(['/']);
  assert.deepEqual(b.files(), ['/', BR + 'new/big.bin']);
});
