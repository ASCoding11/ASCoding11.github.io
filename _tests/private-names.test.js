// Anyone signed in can read the Leaderboards' nodes (rooms/lb-all), so a Google player's own name and email may only be in
// there sealed (stats.js, ge), never in the clear.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { Clock, DB, Device, Tab, G, ANON } = require('./devices.js');
const PLACE = 'rooms/lb-all/players/';

function game(dev, sealed) {
  const t = new Tab(dev, { path: '/e63334287a3deaa3/coil/' });
  t.w.parent = { Party: t.w.Party, JSON };   // the hub page the game is open in, which has the sign-in
  t.w.crypto.subtle = {};
  t.w.BackRoomSeal = o => { sealed.push(JSON.parse(JSON.stringify(o))); return Promise.resolve('1.' + 'A'.repeat(88) + '.' + 'B'.repeat(16) + '.' + 'C'.repeat(60) + 'D'.repeat(sealed.length)); };
  t.load('e63334287a3deaa3/stats.js', { 'data-game': 'coil' });
  return t;
}
async function publish(dev, c, sealed) { const t = game(dev, sealed); t.w.__lbs.publish(); await c.adv(10000); t.kill(); }

test('a Google player’s node has their game name in the clear, and their Google name and email only sealed', async () => {
  const c = new Clock(Date.UTC(2026, 11, 26, 12)), db = new DB(c), A = new Device(c, db), sealed = [];
  A.signIn(G('u1', 'Maria Example')); A.set('ol:name', 'Moth'); A.set('coil:best', '500');
  await publish(A, c, sealed);
  const v = db.get(PLACE + 'u1'), all = JSON.stringify(v);
  assert.equal(v.n, 'Moth'); assert.equal(v.ga, 1); assert.match(v.ge, /^1\./);
  assert.ok(!/Maria|Example|example\.test/.test(all), all);
  assert.deepEqual(sealed, [{ k: 'ge', e: 'u1@example.test', g: 'Maria Example', u: 'u1' }]);
});

test('a name an older version left in the clear goes with the next publish, and the play time stays', async () => {
  const c = new Clock(Date.UTC(2026, 11, 26, 12)), db = new DB(c), A = new Device(c, db), sealed = [];
  A.signIn(G('u1', 'Maria Example')); A.set('ol:name', 'Moth'); A.set('coil:best', '500'); A.set('lbs:ge', 'u1');     // sealed before, without the name
  await publish(A, c, sealed);
  const old = Object.assign(db.get(PLACE + 'u1'), { gn: 'Maria Example', g: { coil: { s: 5000, best: 900 } }, d: { 20261225: { coil: 5000 } } });
  A.db.ref(PLACE + 'u1').set(old); await c.adv(1000);
  await publish(A, c, sealed);
  const v = db.get(PLACE + 'u1');
  assert.equal(v.gn, undefined); assert.equal(v.g.coil.s, 5000); assert.equal(v.g.coil.best, 900); assert.equal(v.d['20261225'].coil, 5000);
});

test('sealed once for each browser, and again when the Google name changes', async () => {
  const c = new Clock(Date.UTC(2026, 11, 26, 12)), db = new DB(c), A = new Device(c, db), sealed = [];
  A.signIn(G('u1', 'Maria Example')); A.set('ol:name', 'Moth'); A.set('coil:best', '500');
  await publish(A, c, sealed); const first = db.get(PLACE + 'u1').ge;
  await publish(A, c, sealed);
  assert.equal(sealed.length, 1); assert.equal(db.get(PLACE + 'u1').ge, first);
  A.signIn(G('u1', 'Maria New'));
  await publish(A, c, sealed);
  assert.equal(sealed.length, 2); assert.equal(sealed[1].g, 'Maria New'); assert.notEqual(db.get(PLACE + 'u1').ge, first);
});

test('an anonymous player has neither', async () => {
  const c = new Clock(Date.UTC(2026, 11, 26, 12)), db = new DB(c), A = new Device(c, db), sealed = [];
  A.signIn(ANON('a1')); A.set('ol:name', 'Moth'); A.set('coil:best', '500');
  await publish(A, c, sealed);
  const v = db.get(PLACE + 'a1');
  assert.equal(v.n, 'Moth'); assert.equal(v.ga, undefined); assert.equal(v.ge, undefined); assert.equal(sealed.length, 0);
});

test('a Google player with no name on the account is never called by their email', async () => {
  const c = new Clock(Date.UTC(2026, 11, 26, 12)), db = new DB(c), A = new Device(c, db), sealed = [];
  A.signIn(Object.assign(G('u1'), { displayName: '', email: 'jane.doe99@example.test' })); A.set('coil:best', '500');
  await publish(A, c, sealed);
  const v = db.get(PLACE + 'u1');
  assert.equal(v.n, 'Player'); assert.ok(!/jane|doe99/.test(JSON.stringify(v)), JSON.stringify(v));
});
