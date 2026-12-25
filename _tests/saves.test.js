// The account save (account-nudge.js), ratings (elo.js) and play time (stats.js): nobody loses progress, whatever the
// other device, tab or full phone does. Several pretend devices share one pretend account (devices.js).
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { Clock, DB, Device, Tab, G, ANON, SAVE, acct } = require('./devices.js');
const DAY = 864e5, MIN = 6e4;
const world = () => { const c = new Clock(Date.UTC(2026, 11, 20, 12)), db = new DB(c); return { c, db, dev: o => new Device(c, db, o) }; };
// open the Back Room page on a device for a while, then close it
async function visit(d, c, ms = 20000) { const h = d.hub(); await c.adv(ms); h.close(); await c.adv(MIN); }
const hunt = n => ({ v: 1, cash: n, stars: { h1: [1, 1, 1].slice(0, n) }, took: {} });

test('a new, empty device gets the account copy', async () => {
  const { c, db, dev } = world(), A = dev(), B = dev(), u = G('u1');
  A.signIn(u); A.set('coil:best', '500'); await visit(A, c);
  assert.equal(acct(db, 'u1', 'coil:best'), '500');
  B.signIn(u); await visit(B, c); assert.equal(B.get('coil:best'), '500');
});

for (const [name, opt] of [['full', d => { d.set('other', 'z'.repeat(5000)); d.ls.opt.quota = d.ls.used() + 60; }], ['read-only', d => { d.ls.opt.quota = 0; }], ['blocked', d => { d.ls.opt.accessThrows = true; }]])
  test('a device whose storage is ' + name + ' never deletes the account or the other devices, and does not write in a loop', async () => {
    const { c, db, dev } = world(), A = dev(), B = dev(), u = G('u1');
    A.signIn(u); A.set('coil:best', '900'); A.set('longhunt:v1', { ...hunt(3), x: 'x'.repeat(300) }); await visit(A, c);
    B.signIn(u); opt(B); const n = db.sets.length; await visit(B, c, 10 * MIN);
    assert.ok(db.sets.length - n < 5, (db.sets.length - n) + ' writes');
    assert.equal(acct(db, 'u1', 'coil:best'), '900'); assert.ok(acct(db, 'u1', 'longhunt:v1'));
    await visit(A, c); assert.equal(A.get('coil:best'), '900'); assert.ok(A.get('longhunt:v1'));
  });

test('a guest who is further on keeps it when signing in to an older account', async () => {
  const { c, db, dev } = world(), A = dev(), B = dev(), u = G('u1');
  A.signIn(u); A.set('coil:best', '20'); A.set('longhunt:v1', hunt(1)); A.set('turf:look', 'red'); await visit(A, c); await c.adv(20 * DAY);
  B.set('coil:best', '900'); B.set('longhunt:v1', hunt(3)); B.set('turf:look', 'blue'); B.signIn(u); await visit(B, c);
  assert.equal(B.get('coil:best'), '900'); assert.equal(acct(db, 'u1', 'coil:best'), '900');
  assert.deepEqual(JSON.parse(acct(db, 'u1', 'longhunt:v1')), hunt(3));
  assert.equal(B.get('turf:look'), 'red'); assert.match(B.get('sv:old'), /blue/);   // no way to tell which is better: the account's, and ours is kept aside
});

test('worse play later on another device does not replace a better save', async () => {
  const { c, db, dev } = world(), A = dev(), B = dev(), u = G('u1');
  A.signIn(u); B.signIn(u); A.set('coil:best', '10'); await visit(A, c); await visit(B, c);
  A.set('coil:best', '900'); await visit(A, c); await c.adv(7 * DAY); B.set('coil:best', '12'); await visit(B, c); await visit(A, c);
  for (const v of [A.get('coil:best'), B.get('coil:best'), acct(db, 'u1', 'coil:best')]) assert.equal(v, '900');
});

test('a faster Tumble Trials time beats a slower, newer one', async () => {
  const { c, db, dev } = world(), A = dev(), B = dev(), u = G('u1');
  A.signIn(u); A.set('tumble-best-x', '41.2'); await visit(A, c); await c.adv(DAY); B.set('tumble-best-x', '55'); B.signIn(u); await visit(B, c);
  assert.equal(acct(db, 'u1', 'tumble-best-x'), '41.2'); assert.equal(B.get('tumble-best-x'), '41.2');
});

test('a tab left open on a computer does not undo what a phone saved', async () => {
  const { c, db, dev } = world(), A = dev(), B = dev(), u = G('u1');
  A.signIn(u); B.signIn(u); A.set('coil:best', '10'); A.hub(); await c.adv(20000);
  const h = B.hub(); await c.adv(20000); B.set('coil:best', '777'); B.set('turf:look', 'green'); await c.adv(20000); h.close();
  A.set('coil:muted', 'true'); await c.adv(MIN);
  assert.equal(acct(db, 'u1', 'coil:best'), '777'); assert.equal(acct(db, 'u1', 'turf:look'), 'green'); assert.equal(acct(db, 'u1', 'coil:muted'), 'true');
  assert.equal(A.get('coil:best'), '777');
});

test('a damaged copy never replaces a good one, in either direction', async () => {
  const { c, db, dev } = world(), A = dev(), B = dev(), u = G('u1');
  A.signIn(u); A.set('longhunt:v1', hunt(3)); await visit(A, c); A.set('longhunt:v1', '{"v":1,"cash":70'); await visit(A, c);
  assert.deepEqual(JSON.parse(acct(db, 'u1', 'longhunt:v1')), hunt(3));
  db.put(SAVE('u2'), { ts: 1, v: 1, d: { 'coil:best': 'null', 'longhunt:v1': '{"v":' }, t: { 'coil:best': c.t, 'longhunt:v1': c.t } });
  B.set('coil:best', '900'); B.set('longhunt:v1', hunt(2)); B.signIn(G('u2')); await visit(B, c);
  assert.equal(B.get('coil:best'), '900'); assert.deepEqual(JSON.parse(B.get('longhunt:v1')), hunt(2));
});

test('two players on one computer: nothing is lost and nothing crosses over', async () => {
  const { c, db, dev } = world(), O = dev(), X = dev();
  O.signIn(G('uB')); O.set('coil:best', '50'); O.set('g48:best', '2048'); await visit(O, c);
  X.signIn(G('uA')); X.set('coil:best', '900'); X.set('skate:prog', { g: { plaza: [1, 2] } }); X.hub(); await c.adv(20000);
  X.set('coil:best', '950'); await c.adv(1000); X.signOut(); await c.adv(5000); X.signIn(G('uB')); await c.adv(20000);
  assert.equal(X.get('coil:best'), '50'); assert.equal(acct(db, 'uB', 'skate:prog'), null);
  X.signOut(); await c.adv(3000); X.signIn(G('uA')); await c.adv(20000);
  assert.equal(X.get('coil:best'), '950'); assert.equal(acct(db, 'uA', 'coil:best'), '950'); assert.equal(acct(db, 'uA', 'g48:best'), null);
});

test('a key really removed on one device still goes away on the others', async () => {
  const { c, db, dev } = world(), A = dev(), B = dev(), u = G('u1');
  A.signIn(u); B.signIn(u); A.set('keybinds:coil', '{"a":1}'); A.set('coil:best', '5'); await visit(A, c); await visit(B, c); assert.ok(B.get('keybinds:coil'));
  A.api.removeItem('keybinds:coil'); await visit(A, c); await visit(B, c);
  assert.equal(B.get('keybinds:coil'), null); assert.equal(acct(db, 'u1', 'keybinds:coil'), null); assert.equal(B.get('coil:best'), '5');
});

const GU = 'G'.repeat(24), AU = 'A'.repeat(24), OU = 'O'.repeat(24), ELO = u => 'rooms/elo-coil/players/' + u;
const game = d => { const t = new Tab(d, { firebase: true, path: '/e63334287a3deaa3/coil/' }); t.load('e63334287a3deaa3/elo.js', { 'data-game': 'coil' }); return t; };
test('a guest\'s rating comes along when they sign in with Google, and another account\'s does not', async () => {
  const { c, db, dev } = world(), A = dev();
  A.signIn(ANON(AU)); A.set('elo:coil', { r: 1700, g: 149, wn: 99, pk: 1750 }); const t = game(A); await c.adv(5000);
  t.w.BackRoomElo.quiet = t.w.BackRoomElo.noFlex = true; t.w.BackRoomElo.report({ id: 'r:1', won: true, opp: [{ u: OU, s: 1 }] }); await c.adv(5000); t.close();
  const r = JSON.parse(A.get('elo:coil')).r; assert.ok(r > 1690);
  A.signIn(G(GU)); game(A); await c.adv(10000); assert.equal(db.get(ELO(GU)).r, r);
  A.signIn(G('H'.repeat(24))); const v = game(A); await c.adv(10000); assert.equal(v.w.BackRoomElo.get().r, 1000);
});

test('a rating that could not be read is never overwritten', async () => {
  const { c, db, dev } = world(), A = dev({ net: { lat: 50, failReads: true } });
  db.put(ELO(GU), { r: 1700, g: 150, wn: 100, pk: 1750, ts: 1 });
  A.signIn(G(GU)); const t = game(A); await c.adv(3000); t.w.BackRoomElo.quiet = t.w.BackRoomElo.noFlex = true;
  t.w.BackRoomElo.report({ id: 'r:1', won: true, opp: [{ u: OU, s: 1 }] }); await c.adv(20000);
  assert.equal(db.get(ELO(GU)).r, 1700); assert.equal(db.get(ELO(GU)).g, 150);
});
test('ratings: a match played before the account could be read never brings another player\'s rating with it', async () => {
  const { c, db, dev } = world(), A = dev({ net: { lat: 50, failReads: true } });
  db.put(ELO(GU), { r: 1010, g: 2, wn: 1, pk: 1020, ts: 1 }); A.set('elo:coil', { r: 1700, g: 150, wn: 99, pk: 1750, uid: 'H'.repeat(24), an: 0 });
  A.signIn(G(GU)); const t = game(A); await c.adv(3000); t.w.BackRoomElo.quiet = t.w.BackRoomElo.noFlex = true;
  t.w.BackRoomElo.report({ id: 'r:1', won: true, opp: [{ u: OU, s: 1 }] }); await c.adv(8000); A.net.failReads = false; await c.adv(60000);
  const v = db.get(ELO(GU)); assert.equal(v.g, 3); assert.ok(v.r > 1010 && v.r < 1060, v.r);
});

test('what a guest does after someone signs out goes to whoever signs in next, not to the one who left', async () => {
  const { c, db, dev } = world(), X = dev();
  X.signIn(G('uA')); X.set('coil:best', '500'); X.set('g48:best', '64'); X.hub(); await c.adv(20000); X.signOut(); await c.adv(3000);
  X.set('coil:best', '900'); X.set('longhunt:v1', hunt(2)); await c.adv(3000); X.signIn(G('uB')); await c.adv(20000);
  assert.equal(X.get('coil:best'), '900'); assert.equal(acct(db, 'uB', 'coil:best'), '900'); assert.ok(acct(db, 'uB', 'longhunt:v1')); assert.equal(acct(db, 'uB', 'g48:best'), null);
  X.signOut(); await c.adv(3000); X.signIn(G('uA')); await c.adv(20000);
  assert.equal(X.get('coil:best'), '500'); assert.equal(X.get('g48:best'), '64'); assert.equal(acct(db, 'uA', 'coil:best'), '500'); assert.equal(acct(db, 'uA', 'longhunt:v1'), null);
});
test('saves put aside come back even when the next player never got online', async () => {
  const { c, db, dev } = world(), X = dev();
  X.signIn(G('uA')); X.set('turf:look', 'red'); X.hub(); await c.adv(20000); X.set('turf:look', 'gold'); X.signOut(); await c.adv(1000);
  X.net.down = true; X.signIn(G('uB')); await c.adv(5000); X.set('turf:look', 'blue'); await c.adv(5000); X.signOut(); await c.adv(1000);
  X.signIn(G('uA')); await c.adv(5000); X.net.down = false; await c.adv(60000);
  assert.equal(X.get('turf:look'), 'gold'); assert.equal(acct(db, 'uA', 'turf:look'), 'gold');
});
test('with no room to put the last player\'s saves aside, nothing crosses over and nothing is lost', async () => {
  const { c, db, dev } = world(), O = dev(), X = dev();
  O.signIn(G('uB')); O.set('coil:best', '50'); await visit(O, c);
  X.signIn(G('uA')); X.set('coil:best', '900'); X.set('longhunt:v1', { ...hunt(3), x: '"'.repeat(400) }); X.hub(); await c.adv(20000);
  X.ls.opt.quota = X.ls.used() + 5; X.signOut(); await c.adv(1000); X.signIn(G('uB')); await c.adv(20000);
  assert.equal(acct(db, 'uB', 'coil:best'), '50'); assert.equal(acct(db, 'uB', 'longhunt:v1'), null); assert.equal(X.get('coil:best'), '900'); assert.ok(X.get('longhunt:v1'));
  X.ls.opt.quota = null; X.hub(); await c.adv(20000); assert.equal(X.get('coil:best'), '50'); X.signOut(); await c.adv(1000); X.signIn(G('uA')); await c.adv(20000); assert.equal(X.get('coil:best'), '900');
});
test('a record set just before the page closes still reaches the account', async () => {
  const { c, db, dev } = world(), A = dev(); A.signIn(G('u1')); A.set('coil:best', '5'); await visit(A, c);
  const h = A.hub(); await c.adv(20000); A.set('coil:best', '77'); A.net.gone = true; h.close(); await c.adv(MIN); assert.equal(acct(db, 'u1', 'coil:best'), '77');
});
test('a save too big for the account is left alone, not fetched in a loop', async () => {
  const { c, db, dev } = world(), A = dev(); A.signIn(G('u1')); A.set('longhunt:v1', { ...hunt(1), x: 'x'.repeat(60000) }); await visit(A, c);
  A.set('longhunt:v1', { ...hunt(3), x: 'x'.repeat(65000) }); const n = db.sets.length; await visit(A, c, 10 * MIN);
  assert.ok(db.sets.length - n < 6, (db.sets.length - n) + ' writes'); assert.equal(JSON.parse(A.get('longhunt:v1')).cash, 3); assert.equal(JSON.parse(acct(db, 'u1', 'longhunt:v1')).cash, 1);
});
test('a name that starts with a bracket is a name, not a damaged save', async () => {
  const { c, db, dev } = world(), A = dev(); A.signIn(G('u1')); A.set('ol:name', 'Ari'); await visit(A, c); A.set('ol:name', '[YT] Ari'); await visit(A, c); await visit(A, c);
  assert.equal(A.get('ol:name'), '[YT] Ari'); assert.equal(acct(db, 'u1', 'ol:name'), '[YT] Ari');
});
test('Curb Club and Long Hunt: first goals and better parts count as progress', async () => {
  const { c, db, dev } = world(), A = dev(), B = dev(), u = G('u1'); A.signIn(u); B.signIn(u);
  B.set('skate:prog', { g: { school: [1] }, b: { school: 10, plaza: 5 } }); B.set('longhunt:v1', { ...hunt(1), kit: { barrel: 1, scope: 1 } }); await visit(B, c);
  A.set('skate:prog', { g: { school: [0, 1] }, b: { school: 20 } }); A.set('longhunt:v1', { ...hunt(1), kit: { barrel: 3, scope: 0 } }); await visit(A, c); await visit(B, c);
  for (const d of [A, B]) { assert.deepEqual(JSON.parse(d.get('skate:prog')).g.school, [0, 1]); assert.equal(JSON.parse(d.get('longhunt:v1')).kit.barrel, 3); }
});
test('the boards read as many games as play time keeps', () => {
  const fs = require('fs'), rd = f => fs.readFileSync(require('./devices.js').ROOT + 'e63334287a3deaa3/' + f, 'utf8'), max = /MAX_GAMES = (\d+)/.exec(rd('stats.js'))[1], lb = rd('leaderboard.js');
  assert.ok(lb.includes('keys.length > ' + max + ')')); assert.ok(lb.includes('Object.keys(v.lg).slice(0, ' + max + ')'));
});
