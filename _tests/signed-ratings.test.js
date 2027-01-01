// Ratings the game server signs once the players' pages agree on a result: elo.js keeps them, stats.js publishes them and
// leaderboard.js reads them. The rating players see today (r, g, wn, pk) has to stay exactly as it was.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), crypto = require('crypto');
const { src, fn, line } = require('./lib.js');
const ME = 'meUid0000000000000000000001', X = 'otherUid00000000000000000002', GAME = 'sky-duel';
const pair = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }), other = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
function token(o, key = pair.privateKey) {
  const head = 'v1.' + Buffer.from(JSON.stringify({ k: GAME, u: ME, r: 1018, g: 1, wn: 1, pk: 1018, t: 1000, ...o })).toString('base64url');
  return head + '.' + crypto.sign('sha256', Buffer.from(head), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
}

// elo.js with a pretend database, and a pretend game server that answers with `reply`.
function page({ local, node, uid = ME, relay = true, reply } = {}) {
  const mem = {}, path = 'rooms/elo-' + GAME + '/players/' + uid, db = { [path]: node || null }, asked = [], clock = { t: 1e6 };
  if (local) mem['elo:' + GAME] = JSON.stringify(local);
  const box = m => ({ getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } });
  const ref = p => ({ once: () => Promise.resolve({ val: () => db[p] || null }), set: v => { db[p] = v; return Promise.resolve(); }, update: () => Promise.resolve(), transaction: () => Promise.resolve({}) });
  const user = { uid, isAnonymous: true }, database = () => ({ ref }); database.ServerValue = { TIMESTAMP: 0 };
  const app = { options: { databaseURL: 'https://x/rumblekarts' }, auth: () => ({ currentUser: user }), database };
  const window = { firebase: { apps: [1], app: () => app, database } };
  if (relay) window.NetRelay = { result(g, o, cb) { asked.push({ g, ...o }); if (reply) reply(o, cb); } };
  const document = { currentScript: { getAttribute: k => k === 'data-game' ? GAME : null, src: '/elo.js' }, addEventListener() {}, dispatchEvent() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], body: null, head: null, createElement: () => ({ style: {}, appendChild() {}, setAttribute() {} }) };
  const D = class extends Date { static now() { return 1.8e12 + clock.t; } };
  new Function('window', 'document', 'localStorage', 'sessionStorage', 'performance', 'Date', 'CustomEvent', 'setTimeout', 'location', 'NetRelay', src('elo.js'))(
    window, document, box(mem), box({}), { now: () => clock.t }, D, class {}, (f, ms) => setTimeout(f, Math.min(ms || 0, 5)), { pathname: '/e63334287a3deaa3/' + GAME + '/' }, window.NetRelay);
  window.BackRoomElo.quiet = true; window.BackRoomElo.noFlex = true;
  return { E: window.BackRoomElo, asked, clock, node: () => db[path], local: () => JSON.parse(mem['elo:' + GAME] || 'null'), user };
}
const win = id => ({ id: 'AB12:' + id, won: true, opp: [{ u: X, s: 1 }] });
const settle = () => new Promise(r => setTimeout(r, 30));

test('the page sends the result of a rated match, and keeps the rating the server signs for it', async () => {
  const sg = token(), p = page({ reply: (o, cb) => cb({ sg, r: 1018, d: 18 }) }), a = await p.E.report(win(1)); await settle();
  assert.deepEqual({ ...p.asked[0], newer: 0 }, { g: GAME, id: 'AB12:1', won: true, sg: undefined, newer: 0, o: [[X, 1]] });
  assert.equal(p.local().sg, sg); assert.equal(p.node().sg, sg);
  const q = page({ relay: false }), b = await q.E.report(win(1)); await settle();
  assert.equal(a.delta, b.delta);                                                     // the rating players see doesn't change
  for (const k of ['r', 'g', 'wn', 'pk']) assert.equal(p.node()[k], q.node()[k], k);
  assert.ok(!('sg' in q.node()));
});
test('no answer, or an answer that is not about this account and game, leaves everything as it was', async () => {
  for (const sg of [null, 'x', token({ u: X }), token({ k: 'coil' }), 'v1.e30.x', { a: 1 }]) {
    const p = page({ reply: (o, cb) => cb(sg && { sg }) }); assert.ok(await p.E.report(win(1))); await settle();
    assert.ok(!('sg' in p.node()), String(sg)); assert.equal(p.node().g, 1);
  }
});
test('a match without an id is rated as before and is not sent', async () => {
  const p = page(); assert.ok(await p.E.report({ won: true, opp: [{ u: X, s: 1 }] })); await settle();
  assert.equal(p.asked.length, 0);
});
test('of two signed ratings the newer one stays, from this browser or from the account', async () => {
  const a = token({ g: 4, t: 5 }), b = token({ g: 5, t: 9 }), stats = { r: 1100, g: 20, wn: 9, pk: 1200 };
  for (const [l, n] of [[a, b], [b, a], [b, undefined], [undefined, b]]) {
    const p = page({ local: { ...stats, uid: ME, sg: l }, node: { ...stats, ...(n ? { sg: n } : {}) } });
    await p.E.report(win(1)); await settle(); assert.equal(p.node().sg, b); assert.equal(p.asked[0].sg, b);
  }
  const p = page({ local: { ...stats, uid: ME, sg: b }, node: { ...stats, sg: b }, reply: (o, cb) => { o.newer(a); cb({ sg: a }); } });
  await p.E.report(win(1)); await settle(); assert.equal(p.node().sg, b);
});
test('another account on the same computer starts without the first one’s signed rating', async () => {
  const p = page({ local: { r: 1100, g: 3, wn: 2, pk: 1100, uid: X, sg: token({ u: X }) } });
  await p.E.report(win(1)); await settle(); assert.ok(!('sg' in p.node())); assert.equal(p.node().g, 1);
});

test('stats.js: each game’s newer signed rating goes in the board node, and only this account’s', () => {
  const lib = new Function('sj', 'obj', line('stats.js', 'var RATED = [') + fn('stats.js', 'function readSg(') + fn('stats.js', 'function newerSg(') + fn('stats.js', 'function localSg(') + ';return { localSg, newerSg }');
  const mine = token({ g: 3 }), saved = { ['elo:' + GAME]: { sg: mine }, 'elo:boostball': { sg: token({ k: 'boostball', u: X }) }, 'elo:deepword': { sg: 7 } };
  const { localSg, newerSg } = lib(k => saved[k], o => !!o && typeof o === 'object');
  assert.deepEqual(localSg(ME), { [GAME]: mine });
  const old = token({ g: 2 }); assert.equal(newerSg(mine, old, ME, GAME), mine); assert.equal(newerSg(old, mine, ME, GAME), mine);
  assert.equal(newerSg(undefined, old, ME, GAME), old); assert.equal(newerSg(undefined, 'junk', ME, GAME), '');
});

// leaderboard.js's own check, with `signed` games switched on.
function board(signed, key = pair.publicKey.export({ format: 'jwk' })) {
  const head = line('leaderboard.js', 'var SIGNED = {}').replace('SIGNED = {}', 'SIGNED = ' + JSON.stringify(signed)).replace('SIGN_KEY = null', 'SIGN_KEY = ' + JSON.stringify(key));
  return new Function('crypto', head + fn('leaderboard.js', 'function sealOf(') + fn('leaderboard.js', 'async function vouch(') + fn('leaderboard.js', 'function signedElo(') + ';return { vouch, signedElo, size: () => SEALS.size }')(crypto.webcrypto);
}
test('leaderboard.js: a signed rating is read, and one that was changed, borrowed or signed by someone else is not', async () => {
  const B = board({ [GAME]: 1 }), good = token({ r: 1234.4 }), p = good.split('.'), at = sg => ({ sg: { [GAME]: sg } });
  const forged = 'v1.' + Buffer.from(JSON.stringify({ k: GAME, u: ME, r: 2999, g: 9, t: 1 })).toString('base64url') + '.' + p[2];
  const all = { [ME]: at(good), a: at(good), b: at(forged), c: at(token({ u: 'c' }, other.privateKey)), d: at(token({ u: 'd', k: 'coil' })), e: at('v1.x'), f: {}, g: at(token({ u: 'g', r: 9999 })), h: null, i: { sg: 'x' } };
  await B.vouch(all); assert.equal(B.signedElo(all[ME], ME, GAME), 1234);
  for (const u of 'abcdefghi') assert.equal(B.signedElo(all[u], u, GAME), 0, u);
});
test('leaderboard.js: nothing is checked while no game asks for signed ratings, and a missing key shows none', async () => {
  const off = board({}); await off.vouch({ [ME]: { sg: { [GAME]: token() } } }); assert.equal(off.size(), 0);
  const v = { sg: { [GAME]: token() } }, none = board({ [GAME]: 1 }, null); await none.vouch({ [ME]: v }); assert.equal(none.signedElo(v, ME, GAME), 0);
  assert.match(line('leaderboard.js', 'var SIGNED = {}'), /SIGNED = \{\}, SIGN_KEY = null/);
});
