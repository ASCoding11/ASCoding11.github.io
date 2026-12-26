// The shared rating (elo.js): what it counts, and what it refuses to count.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { src } = require('./lib.js');
const ME = 'meUid0000000000000000000001', X = 'otherUid00000000000000000002';

// elo.js in a page with a pretend database. clock.t is in ms and only moves when a test moves it.
function page({ local, account = {}, uid = ME, anon = true, readMs = 0, mem = {}, ses = {}, at = 1e6 } = {}) {
  const box = m => ({ getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } });
  if (local) mem['elo:g'] = JSON.stringify(local);
  const clock = { t: at }, wrote = [];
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
  return { E, clock, account, wrote, mem, ses };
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

// A page that is closed or reloaded: what it leaves behind is the browser's storage and the database as they stand right then.
// The next page is 11 seconds older, unless it says otherwise: a match written down is left alone for the first ten.
const next = (p, more) => page({ mem: { ...p.mem }, ses: { ...p.ses }, account: { ...p.account }, at: p.clock.t + 11000, ...more });
const rest = () => new Promise(r => setTimeout(r, 60));
const MINE = 'rooms/elo-g/players/' + ME, THEIRS = 'rooms/elo-g/players/' + X, WON = { id: 'r:1', won: true, opp: [{ u: X, s: 1 }] };
const seasoned = more => ({ local: { r: 1000, g: 20, wn: 5, pk: 1100, uid: ME }, account: { [MINE]: { r: 1000, g: 20, wn: 5, pk: 1100 }, ...more } });

test('a match still counts, once, when the page is closed or reloaded before it was rated', async () => {
  const a = page(seasoned()); await rest(); a.E.report(WON);
  const b = next(a); await rest(); assert.deepEqual([b.E.get().r, b.E.get().g], [1012, 21]); assert.equal(b.account[MINE].g, 21);
  assert.equal(await b.E.report(WON), null, 'the reloaded page finds the same result on the screen');
  const c = next(b); await rest(); assert.deepEqual([c.E.get().r, c.E.get().g], [1012, 21]);
});
test('a match that was rated in time is not counted again on the next page', async () => {
  const a = page(seasoned()); await rest(); assert.equal((await a.E.report(WON)).delta, 12);
  const b = next(a); await rest(); assert.equal(b.E.get().g, 21);
});
test('a match written down is left for its own account', async () => {
  const YOU = 'youUid000000000000000000003', a = page({ ...seasoned({ ['rooms/elo-g/players/' + YOU]: { r: 1300, g: 9, wn: 9, pk: 1300 } }), anon: false }); await rest(); a.E.report(WON);
  const b = next(a, { uid: YOU, anon: false }); await rest(); assert.deepEqual([b.E.get().r, b.E.get().g], [1300, 9]);
  const c = next(b, { anon: false }); await rest(); assert.equal(c.E.get().g, 21);
});
test('a match written down keeps the choice of Ranked or Unranked it was played with', async () => {
  const off = JSON.stringify({ g: 0 });
  const a = page(seasoned()); await rest(); a.E.report(WON); a.mem['ranked:v1'] = off;
  const b = next(a); await rest(); assert.equal(b.E.get().g, 21, 'played ranked');
  const c = page({ ...seasoned({ [THEIRS]: { r: 1000, g: 5, u: 1 } }), mem: { 'ranked:v1': off } }); await rest(); c.E.report(WON); delete c.mem['ranked:v1'];
  const d = next(c); await rest(); assert.equal(d.E.get().g, 20, 'played unranked');
  const e = page({ ...seasoned({ [THEIRS]: { r: 1000, g: 5, u: 0 } }), mem: { 'ranked:v1': off } }); await rest(); e.E.report(WON);
  const f = next(e); await rest(); assert.equal(f.E.get().g, 21, 'the other player chose Ranked');
});
test('a match written down counts once, also in a new tab that still finds its results on the screen', async () => {
  const a = page(seasoned()); await rest(); a.E.report(WON);
  const b = next(a, { ses: {}, at: a.clock.t + 1000 }), c = next(a, { ses: {} }); await rest(); assert.equal(b.E.get().g, 20, 'left alone for ten seconds'); await b.E.report(WON); b.clock.t += 20000; await rest(); assert.equal(b.E.get().g, 21, 'reported first');
  assert.equal(c.E.get().g, 21); await c.E.report(WON); assert.equal(c.E.get().g, 21, 'rated first');
});
test('a second tab leaves a match alone while the first is rating it', async () => {
  const mem = {}, set = seasoned(), a = page({ ...set, mem, readMs: 1000 }); await rest(); const first = a.E.report(WON);
  const b = page({ account: set.account, mem }); await rest(); assert.equal((await first).delta, 12); await rest();
  assert.equal(set.account[MINE].g, 21); assert.equal(b.E.get().g, 20); assert.equal('elo:due:g' in mem, false);
});
test('a match that ends while one from an earlier page is being rated counts too', async () => {
  const a = page(seasoned()); await rest(); a.E.report(WON);
  const b = next(a, { readMs: 2000 }); await rest(); await rest();             // the earlier match is waiting for the others' ratings
  assert.equal(b.E.get().g, 20); assert.equal('elo:due:g' in b.mem, true);
  assert.equal((await b.E.report(lose(2))).delta < 0, true);
  await new Promise(r => setTimeout(r, 400)); assert.equal(b.E.get().g, 22); assert.equal(b.account[MINE].g, 22); assert.equal('elo:due:g' in b.mem, false);
});
