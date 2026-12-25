// netrelay.js on a bad line, with a made-up relay server and a clock that the test turns. What it does with real browsers
// and a real line is in .claude/scripts/online/tests/shared.mjs.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '../e63334287a3deaa3/netrelay.js'), 'utf8');

// S.tree is what the server has. S.mode: 'up', 'refuse' (no new connection gets through), 'mute' (it takes the connection, but nothing more arrives),
// 'deaf' (it does what it is asked, and the answer gets lost).
function start(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1e12 });
  const S = { tree: null, mode: 'up', rooms: [], got: [] }, split = p => String(p || '').split('/').filter(Boolean);
  const put = (segs, v) => { let o = S.tree = S.tree || {}; segs.slice(0, -1).forEach(k => { o = o[k] = o[k] || {}; }); if (v === null) delete o[segs.at(-1)]; else o[segs.at(-1)] = v; };
  const run = op => { S.got.push(op); const at = split(op.p); if (op.o === 'r') put(at, null); else if (op.o === 's') put(at, structuredClone(op.v)); else for (const k in op.v) put(at.concat(split(k)), structuredClone(op.v[k])); };
  class Room {
    constructor() { this.on = {}; this.connection = { isOpen: true, close: () => { this.connection.isOpen = false; } }; this.reconnection = {}; S.rooms.push(this); }
    onMessage(k, f) { this.on[k] = f; if (k === 'hello' && S.mode !== 'mute') Promise.resolve().then(() => f({ tree: structuredClone(S.tree), now: Date.now() })); }
    onDrop(f) { this.drop = f; } onReconnect(f) { this.back = f; } onLeave(f) { this.left = f; }
    request(k, m) {
      if (!this.connection.isOpen) return Promise.reject(new Error('connection closed'));
      if (S.mode === 'mute') return new Promise(() => {});
      if (k === 'op') run(m);
      return S.mode === 'deaf' ? Promise.reject(new Error('connection closed')) : Promise.resolve({ ok: 1 });
    }
    leave() { this.connection.isOpen = false; return Promise.resolve(); }
  }
  const was = globalThis.fetch; globalThis.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ now: Date.now() }) }); t.after(() => { globalThis.fetch = was; });
  const win = { Colyseus: { Client: class { joinOrCreate() { return S.mode === 'refuse' ? Promise.reject(new Error('no signal')) : Promise.resolve(new Room()); } } } };
  new Function('window', SRC)(win); win.NetRelay.config({ url: 'ws://relay.test', getToken: () => 'x' });
  S.db = win.NetRelay.database(null, () => true); S.conn = () => win.NetRelay._conns.r1;
  const settle = () => new Promise(r => setImmediate(r)); S.wait = async ms => { for (let i = 0; i <= ms; i += 50) { await settle(); t.mock.timers.tick(50); } await settle(); };
  // the server gives up on the seat, as it does after 15 seconds; whether it also takes the entry out is up to the test
  S.kick = () => { const r = S.rooms.at(-1); r.connection.isOpen = false; r.drop(); r.left(); };
  S.me = S.db.ref('rooms/r1/players/me');
  S.enter = async () => { S.me.set({ n: 'Ben', x: 1, f: '', ts: 1 }).catch(() => {}); S.me.onDisconnect().remove().catch(() => {}); await S.wait(500); assert.strictEqual(S.tree.players.me.n, 'Ben'); };
  return S;
}

test('a finish written while there is no way in still arrives', async t => {
  const S = start(t); await S.enter(); S.mode = 'refuse'; S.kick(); await S.wait(3000);
  let said = ''; const upd = o => S.me.update(o).then(() => { said += 'sent '; }, () => { said += 'refused '; });
  upd({ x: 3 }); upd({ f: '3:41000' }); upd({ x: 4 }); await S.wait(200); assert.strictEqual(said, 'refused ', 'only the step that a later one replaced is given up');
  S.mode = 'up'; await S.wait(8000); assert.strictEqual(said, 'refused sent sent ');
  assert.deepStrictEqual({ ...S.tree.players.me, ts: 0 }, { n: 'Ben', x: 4, f: '3:41000', ts: 0 });
});
test('a finish written half a minute before there is a way in still arrives, a hit from then does not', async t => {
  const S = start(t); await S.enter(); S.mode = 'refuse'; S.kick(); await S.wait(3000);
  let said = ''; S.me.update({ f: '3:41000' }).catch(() => { said += 'finish '; }); S.db.ref('rooms/r1/events/e1').set({ hit: 3 }).catch(() => { said += 'hit '; }); await S.wait(30000);
  assert.strictEqual(said, 'hit finish '); S.mode = 'up'; await S.wait(8000); assert.strictEqual(S.tree.players.me.f, '3:41000'); assert.ok(!S.tree.events);
});
test('a newer value wins over one that never got out', async t => {
  const S = start(t); await S.enter(); S.mode = 'refuse'; S.kick(); await S.wait(3000); S.me.update({ f: 'old' }).catch(() => {}); await S.wait(28000);
  S.me.update({ f: 'new' }).catch(() => {}); S.mode = 'up'; await S.wait(8000); assert.strictEqual(S.tree.players.me.f, 'new'); assert.ok(!S.got.some(o => o.v && o.v.f === 'old'));
});
test('what the server refused is not sent again by itself', async t => {
  const S = start(t); await S.enter(); const r = S.rooms.at(-1), ask = r.request; r.request = () => Promise.resolve({ err: 'permission_denied', cur: null });
  await S.me.update({ gold: 999 }).catch(() => {}); r.request = ask; S.kick(); await S.wait(3000);
  assert.ok(!S.got.some(o => o.v && 'gold' in o.v));
});
test('a whole entry that goes out twice does not wipe what was written after it', async t => {
  const S = start(t); await S.enter();
  // the answer to the whole entry is lost, and it goes out again after a newer update got through
  const r = S.rooms.at(-1), ask = r.request.bind(r); let lost = null;
  r.request = (k, m) => k === 'op' && m.o === 's' && !lost ? (ask(k, m), new Promise((_, rej) => { lost = rej; })) : ask(k, m);
  S.me.set({ n: 'Ben', x: 2, f: '', ts: 2 }).catch(() => {}); await S.wait(100); S.me.update({ x: 7, hat: 'red' }).catch(() => {}); await S.wait(100);
  lost(new Error('connection closed')); await S.wait(500);
  assert.strictEqual(S.got.filter(o => o.o === 's' && o.v.x !== 1).length, 2, 'it did not go out twice');
  assert.deepStrictEqual({ ...S.tree.players.me, ts: 0 }, { n: 'Ben', x: 7, f: '', hat: 'red', ts: 0 });
});
test('a big whole entry that goes out twice does not wipe what was written after it', async t => {
  const S = start(t); await S.enter(); const r = S.rooms.at(-1), ask = r.request.bind(r); let lost = null;
  r.request = (k, m) => k === 'op' && m.o === 's' && !lost ? (ask(k, m), new Promise((_, rej) => { lost = rej; })) : ask(k, m);
  const big = Object.fromEntries([0, 1, 2, 3].map(i => ['big' + i, 'x'.repeat(1500)])); S.me.set({ n: 'Ben', x: 2, f: '', ts: 2, ...big }).catch(() => {}); await S.wait(300);
  lost(new Error('connection closed')); await S.wait(500); const v = S.tree.players.me; assert.strictEqual(v.n, 'Ben'); for (const k in big) assert.ok(v[k] === big[k], k + ' is gone');
  S.got.forEach(o => assert.ok(JSON.stringify(o).length < 4096));
});
for (const late of [false, true]) test('let in, but the line dies before hello: it gives up and tries again' + (late ? ' (after half a minute without a line)' : ''), async t => {
  const S = start(t); await S.enter(); if (late) { S.mode = 'refuse'; S.kick(); await S.wait(30000); S.mode = 'mute'; await S.wait(6000); } else { S.mode = 'mute'; S.kick(); await S.wait(2000); }
  const n = S.rooms.length; assert.ok(n > 1, 'it did not try');
  S.me.update({ x: 5 }).catch(() => {}); S.db.ref('rooms/r1/events/e1').set({ hit: 3 }).catch(() => {}); await S.wait(1000); S.mode = 'up'; await S.wait(14000);
  assert.ok(S.rooms.length > n, 'it still waits for the first one'); assert.strictEqual(S.tree.players.me.x, 5); assert.deepStrictEqual(S.tree.events, { e1: { hit: 3 } });
  S.me.update({ x: 6 }).catch(() => {}); await S.wait(300); assert.strictEqual(S.tree.players.me.x, 6, 'later writes are stuck');
});
test('a listener added while there is no way in starts when it is back', async t => {
  const S = start(t); await S.enter(); S.mode = 'refuse'; S.kick(); await S.wait(3000); const seen = [];
  S.db.ref('rooms/r1/round').on('value', s => seen.push(s.val())); await S.wait(100); S.tree.round = { id: 4 }; S.mode = 'up'; await S.wait(8000);
  assert.deepStrictEqual(seen.at(-1), { id: 4 });
});
test('a listener added in a room that was left while offline starts too', async t => {
  const S = start(t); await S.enter(); S.mode = 'refuse'; S.kick(); await S.wait(3000); S.me.onDisconnect().cancel().catch(() => {}); S.me.remove().catch(() => {}); await S.wait(100);
  const seen = []; let failed = 0; S.db.ref('rooms/r1/round').on('value', s => seen.push(s.val()), () => failed++); await S.wait(100); S.tree.round = { id: 4 }; S.mode = 'up'; await S.wait(8000);
  assert.ok(failed || seen.length && seen.at(-1).id === 4, 'silent for ever');
});
