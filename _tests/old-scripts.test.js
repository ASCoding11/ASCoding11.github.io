// No game is left on an old script after an update: every game's page has offline.js, which brings the worker (sw.js) or, where the
// worker isn't in charge, finds the old files in the browser's own store and opens the page again.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.join(__dirname, '..'), SRC = fs.readFileSync(path.join(ROOT, 'offline.js'), 'utf8'), SITE = 'https://ascoding11.com';
// Being changed elsewhere when the others were done. Take a name out once it has the line.
const STILL_TO_DO = ['stormrig', 'threeline', 'say-squish'];

test('every game has offline.js', async () => {
  const tool = await import('../.claude/scripts/offline_tag.mjs');
  const without = tool.games().filter(d => !tool.has(fs.readFileSync(tool.page(d), 'utf8'))).map(d => path.basename(d)).filter(g => !STILL_TO_DO.includes(g));
  assert.deepEqual(without, [], 'run: node .claude/scripts/offline_tag.mjs ' + without.join(' '));
});

// A game's page in a pretend browser. files: { address: [what the browser kept, what the server has] }; from: 'store' or 'network'.
function page(files, o = {}) {
  const on = {}, timers = [], w = { reloads: 0, asked: [], join: { set: {}, setAttribute(k, v) { this.set[k] = v; }, disabled: false } }, session = o.session || {};
  let see; const url = u => new URL(u, SITE).href, etag = s => (o.noTags ? null : 'W/"' + s + '"');
  const env = { URL, console, Date: class extends Date { static now() { return o.now || 1e12; } },
    document: { readyState: 'loading', currentScript: { hasAttribute: n => n === 'data-game' && !o.notGame, getAttribute: () => null }, querySelectorAll: q => (q === 'button' ? [w.join] : []) },
    navigator: o.worker ? { serviceWorker: { controller: {} } } : {}, isSecureContext: !o.worker,
    location: { href: SITE + '/g/', origin: SITE, pathname: '/g/', reload() { w.reloads++; w.offAtReload = w.join.disabled; } },
    sessionStorage: { getItem: k => session[k] || null, setItem: (k, v) => { session[k] = String(v); } },
    PerformanceObserver: class { constructor(f) { see = f; } observe() {} },
    addEventListener: (n, f) => { (on[n] = on[n] || []).push(f); }, setTimeout: (f, ms) => { timers.push([f, ms]); },
    fetch: async (u, how) => { const kept = how.cache === 'only-if-cached', body = files[new URL(u).pathname][kept ? 0 : 1]; w.asked.push(new URL(u).pathname + ' ' + how.cache);
      if (o.offline && !kept) throw new TypeError('offline');
      return { ok: body != null, headers: { get: () => etag(body) }, text: async () => body, body: { cancel: async () => {} } }; } };
  env.window = env; vm.runInNewContext(SRC, env);
  const rest = () => new Promise(ok => setTimeout(ok, 5)), fire = (n, e) => (on[n] || []).forEach(f => f(e || {}));
  return Object.assign(w, { fire, session,
    async loads(list, from = 'store') { if (see) see({ getEntries: () => list.map(u => ({ name: url(u), transferSize: from === 'store' ? 0 : 900, workerStart: 0 })) }); await rest(); },
    async loaded() { env.document.readyState = 'complete'; fire('load'); timers.filter(t => t[1] < 1000).forEach(t => t[0]()); await rest(); },
    async later() { timers.forEach(t => t[0]()); await rest(); } });
}
const OLD = { '/g/game.js': ['one', 'two'], '/g/look.css': ['a', 'a'] };

test('an old script: the page opens again, once, after everything is checked', async () => {
  const p = page(OLD); await p.loads(['/g/game.js', '/g/look.css']);
  assert.equal(p.reloads, 0, 'not before the page has loaded');
  await p.loaded(); assert.equal(p.reloads, 1);
  await p.loads(['/g/game.js']); assert.equal(p.reloads, 1);
});
test('an old file loaded late, by another script, counts too', async () => {
  const p = page(OLD); await p.loaded(); assert.equal(p.reloads, 0);
  await p.loads(['/g/game.js']); assert.equal(p.reloads, 1);
});
test('nothing old, nothing kept, another site, a picture: nothing happens', async () => {
  let p = page(OLD); await p.loads(['/g/look.css']); await p.loaded(); assert.equal(p.reloads, 0);
  p = page(OLD); await p.loads(['/g/game.js'], 'network'); await p.loads(['https://cdnjs.cloudflare.com/x.js', '/g/pic.png']); await p.loaded();
  assert.equal(p.reloads, 0); assert.deepEqual(p.asked, []);
  p = page({ '/g/look.css': ['a', 'a'] }, { noTags: true }); await p.loads(['/g/look.css']); await p.loaded(); assert.equal(p.reloads, 0);
});
test('somebody already playing is left alone, unless a script of the page failed', async () => {
  const p = page(OLD); await p.loaded(); p.fire('keydown'); await p.loads(['/g/game.js']); assert.equal(p.reloads, 0);
  p.fire('error', { filename: 'https://elsewhere.com/x.js' }); assert.equal(p.reloads, 0);
  p.fire('error', { filename: SITE + '/g/game.js' }); assert.equal(p.reloads, 1);
  const q = page(OLD); await q.loaded(); await q.later(); await q.loads(['/g/game.js']); assert.equal(q.reloads, 0, 'nor after the first 30 seconds');
});
test('a join pressed by the party, or a gamepad, counts as playing', async () => {
  for (const how of ['click', 'gamepadconnected']) { const p = page(OLD); await p.loaded(); p.fire(how); await p.loads(['/g/game.js']); assert.equal(p.reloads, 0, how); }
});
test('while the page is on its way out its buttons are off, so the party presses Join on the new one', async () => {
  const p = page(OLD); await p.loaded(); assert.equal(p.join.disabled, false, 'not before'); await p.loads(['/g/game.js']);
  assert.equal(p.reloads, 1); assert.equal(p.offAtReload, true); assert.equal(p.join.set.autocomplete, 'off', 'Firefox would keep them off');
  const q = page(OLD); await q.loaded(); q.fire('click'); await q.loads(['/g/game.js']); assert.equal(q.join.disabled, false, 'no reload, no change');
});
test('a slow connection: a game that failed to start still opens again after 30 seconds, but not under somebody who is playing', async () => {
  const bad = { filename: SITE + '/g/game.js' };
  let p = page(OLD); p.fire('error', bad); await p.loaded(); await p.later(); await p.loads(['/g/game.js']); assert.equal(p.reloads, 1);
  p = page(OLD); p.fire('error', bad); await p.loaded(); p.fire('keydown'); await p.later(); await p.loads(['/g/game.js']); assert.equal(p.reloads, 0, 'playing');
  p = page(OLD); await p.loaded(); await p.later(); p.fire('error', bad); await p.loads(['/g/game.js']); assert.equal(p.reloads, 0, 'a fault long after the start');
});
test('never round and round: twice a minute at most', async () => {
  const session = {}; let n = 0;
  for (let i = 0; i < 5; i++) { const p = page(OLD, { session, now: 1e12 + i * 1000 }); await p.loads(['/g/game.js']); await p.loaded(); n += p.reloads; }
  assert.equal(n, 2);
});
test('no connection, the worker in charge, or not a game: it stays out of the way', async () => {
  for (const o of [{ offline: true }, { worker: true }, { notGame: true }]) { const p = page(OLD, o); await p.loads(['/g/game.js']); await p.loaded(); assert.equal(p.reloads, 0, JSON.stringify(o)); }
});
test('the party presses Join on the new page only once that page has loaded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'e63334287a3deaa3/party.js'), 'utf8'), from = src.indexOf('  function autoJoin('), code = src.slice(from, src.indexOf('\n  }\n', from) + 4);
  const doc = (state, off) => { const d = { readyState: state, clicks: 0 }, el = { joinRoom: { disabled: off, click: () => { d.clicks++; } }, room: { dispatchEvent() {} } }; d.getElementById = id => el[id] || null; return d; };
  const timers = [], step = () => timers.splice(0).forEach(f => f()), first = doc('complete', true), next = doc('interactive', false); let load;
  const fr = { isConnected: true, contentDocument: first, addEventListener: (n, f) => { load = f; } };
  const go = vm.runInNewContext('(function (members, setTimeout, Event) {' + code + '; return autoJoin; })')([1, 2], f => timers.push(f), class {});
  go(fr, {}, 'pabc123'); load(); step(); assert.equal(first.clicks, 0, 'the page on its way out');
  fr.contentDocument = next; step(); step(); assert.equal(next.clicks, 0, 'the new page is still loading');
  next.readyState = 'complete'; step(); step(); assert.equal(next.clicks, 1); step(); assert.equal(next.clicks, 1, 'once');
  const usual = fr.contentDocument = doc('complete', false); go(fr, {}, 'pabc123'); load(); step(); assert.equal(usual.clicks, 1, 'no page opened again: at the first look, as before');
});
