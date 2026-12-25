// The shared rating (elo.js): what it counts, and what it refuses to count.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { src } = require('./lib.js');
const ME = 'meUid0000000000000000000001', X = 'otherUid00000000000000000002';

// elo.js in a page with a pretend database. clock.t is in ms and only moves when a test moves it.
function page({ local, account = {}, uid = ME, anon = true, readMs = 0 } = {}) {
  const mem = {}, ses = {}, box = m => ({ getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } });
  if (local) mem['elo:g'] = JSON.stringify(local);
  const clock = { t: 1e6 }, wrote = [];
  const ref = p => ({ once: () => readMs === Infinity ? new Promise(() => {}) : new Promise(r => readMs ? setTimeout(r, readMs / 20) : r()).then(() => ({ val: () => account[p] || null })), set: v => { account[p] = v; wrote.push(v); return Promise.resolve(); }, update: v => { Object.assign(account[p] = account[p] || {}, v); return Promise.resolve(); } });
  const user = { uid, isAnonymous: anon }, database = () => ({ ref }); database.ServerValue = { TIMESTAMP: 0 };
  const app = { options: { databaseURL: 'https://x/rumblekarts' }, auth: () => ({ currentUser: user }), database };
  const window = { firebase: { apps: [1], app: () => app, database } };
  const document = { currentScript: { getAttribute: k => k === 'data-game' ? 'g' : null, src: '/elo.js' }, addEventListener() {}, dispatchEvent() {}, getElementById: () => null, querySelector: () => null };
  const D = class extends Date { static now() { return 1.8e12 + clock.t; } };
  const slow = (f, ms) => setTimeout(f, readMs && readMs !== Infinity ? (ms || 0) / 20 : Math.min(ms || 0, 5));   // a set time to read: everything 20 times as fast
  new Function('window', 'document', 'localStorage', 'sessionStorage', 'performance', 'Date', 'CustomEvent', 'setTimeout', 'location', src('elo.js'))(
    window, document, box(mem), box(ses), { now: () => clock.t }, D, class {}, slow, { pathname: '/e63334287a3deaa3/g/' });
  const E = window.BackRoomElo; E.quiet = true; E.noFlex = true;
  return { E, clock, account, wrote, mem };
}
const lose = (id, u = X) => ({ id: 'room:' + id, won: false, opp: [{ u, s: 0 }] });

test('a stream of made-up losses can not cost more than 300 points an hour', async () => {
  const start = { r: 1650, g: 80, wn: 40, pk: 1700 };
  const p = page({ local: { ...start, uid: ME }, account: { ['rooms/elo-g/players/' + ME]: start } });
  for (let i = 0; i < 120; i++) { p.clock.t += 33; await p.E.report(lose(i)); }
  assert.equal(p.E.get().r, 1350);
  p.clock.t += 3600000; const r = await p.E.report(lose('later')); assert.ok(r && r.delta < 0, 'counts again the next hour');
});
test('a real bad hour counts, wins are set against losses, and two results close together both count', async () => {
  const start = { r: 1500, g: 80, wn: 40, pk: 1700 }, seven = s => Array.from({ length: 7 }, (_, i) => ({ u: X.slice(0, -1) + i, s, r: 1500 }));
  const p = page({ local: { ...start, uid: ME }, account: { ['rooms/elo-g/players/' + ME]: start } }); let sum = 0;
  for (let i = 0; i < 24; i++) { p.clock.t += 5000; const r = await p.E.report({ id: 'r:' + i, won: i % 2 === 0, opp: seven(i % 2 ? 0 : 1) }); assert.ok(r, 'match ' + i + ' was rated'); assert.ok(i % 2 ? r.delta < 0 : r.delta > 0, i + ': ' + r.delta); sum += r.delta; }
  assert.equal(p.E.get().r, 1500 + sum);
});

test('ordinary matches are rated as before', async () => {
  const p = page({ local: { r: 1000, g: 20, wn: 5, pk: 1100, uid: ME }, account: { ['rooms/elo-g/players/' + ME]: { r: 1000, g: 20, wn: 5, pk: 1100 } } });
  const a = await p.E.report({ id: 'r:1', won: true, opp: [{ u: X, s: 1 }] }); assert.equal(a.delta, 12);
  assert.equal(await p.E.report({ id: 'r:1', won: true, opp: [{ u: X, s: 1 }] }), null);
  p.clock.t += 180000; const b = await p.E.report(lose(2)); assert.ok(b.delta < 0 && b.delta >= -13);
});
test('a rating that takes five seconds to read still counts, not 1000 instead', async () => {
  const mine = { r: 1000, g: 20, wn: 5, pk: 1100 }, acc = () => ({ ['rooms/elo-g/players/' + ME]: { ...mine }, ['rooms/elo-g/players/' + X]: { r: 1600, g: 50, wn: 40, pk: 1600 } });
  const won = { id: 'r:1', won: true, opp: [{ u: X, s: 1 }] };
  const quick = await page({ local: { ...mine, uid: ME }, account: acc() }).E.report(won), slow = await page({ local: { ...mine, uid: ME }, account: acc(), readMs: 5000 }).E.report(won);
  assert.ok(quick.delta > 20); assert.equal(slow.delta, quick.delta);
});
