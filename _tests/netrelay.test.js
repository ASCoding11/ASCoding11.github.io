// netrelay.js on a bad line, with a made-up relay server and a clock that the test turns. What it does with real browsers
// and a real line is in .claude/scripts/online/tests/shared.mjs.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '../e63334287a3deaa3/netrelay.js'), 'utf8');

// S.tree is what the server has. S.mode: 'up', 'refuse' (no new connection gets through), 'mute' (it takes the connection, but nothing more arrives),
// 'deaf' (it does what it is asked, and the answer gets lost), 'hang' (a new connection is neither made nor refused).
function start(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1e12 });
  const S = { tree: null, mode: 'up', rooms: [], got: [] }, split = p => String(p || '').split('/').filter(Boolean);
  const put = (segs, v) => { if (!segs.length) { S.tree = v; return; } let o = S.tree = S.tree || {}; segs.slice(0, -1).forEach(k => { o = o[k] = o[k] || {}; }); if (v === null) delete o[segs.at(-1)]; else o[segs.at(-1)] = v; };
  const at = p => split(p).reduce((o, x) => o && typeof o === 'object' ? o[x] : null, S.tree) ?? null, plus = (v, was) => v && typeof v === 'object' ? v['.sv'] && v['.sv'].increment ? (+was || 0) + v['.sv'].increment : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plus(x, was && was[k])])) : v;
  const run = o => { S.got.push(o); const op = JSON.stringify(o).includes('increment') ? { ...o, v: o.o === 'u' ? Object.fromEntries(Object.entries(o.v).map(([k, x]) => [k, plus(x, at(o.p + '/' + k))])) : plus(o.v, at(o.p)) } : o; const to = split(op.p); if (op.o === 'r') put(to, null); else if (op.o === 's') put(to, structuredClone(op.v)); else for (const k in op.v) put(to.concat(split(k)), structuredClone(op.v[k])); };
  class Room {
    constructor() { this.on = {}; this.connection = { isOpen: true, close: () => { this.connection.isOpen = false; } }; this.reconnection = {}; S.rooms.push(this); }
    onMessage(k, f) { this.on[k] = f; if (k === 'hello' && S.mode !== 'mute') Promise.resolve().then(() => f({ tree: structuredClone(S.tree), now: Date.now() })); }
    onDrop(f) { this.drop = f; } onReconnect(f) { this.back = f; } onLeave(f) { this.left = f; }
    request(k, m) {
      if (!this.connection.isOpen) return Promise.reject(new Error('connection closed'));
      const late = new Promise((_, rej) => { if (S.mode === 'mute' || S.mode === 'deaf') setTimeout(() => rej(new Error(`request "${k}" timed out after 10000ms.`)), 10000); });   // as colyseus.js does
      if (S.mode === 'mute') return late;
      if (k === 'op') run(m);
      if (k === 'cas') { const cur = at(m.p); if (JSON.stringify(cur) !== JSON.stringify(m.expect ?? null)) return S.mode === 'deaf' ? late : Promise.resolve({ err: 'conflict', cur }); run({ o: 's', p: m.p, v: m.v }); return S.mode === 'deaf' ? late : Promise.resolve({ ok: 1, v: m.v }); }
      return S.mode === 'deaf' ? late : Promise.resolve({ ok: 1 });
    }
    leave() { this.connection.isOpen = false; return Promise.resolve(); }
  }
  const was = globalThis.fetch; globalThis.fetch = u => S.mode === 'hang' || S.webHangs ? new Promise(() => {}) : S.mode !== 'up' && !S.web ? Promise.reject(new Error('no signal')) : Promise.resolve({ ok: true, json: () => Promise.resolve(/\/peek/.test(u) ? { v: structuredClone(at(new URL(u).searchParams.get('path'))) } : { now: Date.now() }) }); t.after(() => { globalThis.fetch = was; });
  S.page = {}; S.joinTakes = 0;
  const win = { addEventListener: (k, f) => { S.page[k] = f; }, removeEventListener: () => {}, Colyseus: { Client: class { async joinOrCreate() { if (S.joinTakes) await new Promise(r => setTimeout(r, S.joinTakes)); if (S.mode === 'hang') await new Promise(() => {}); if (S.mode === 'refuse') throw new Error('no signal'); return new Room(); } } } };
  S.win = win; new Function('window', 'performance', SRC)(win, { now: () => Date.now() }); S.keepUp = win.NetRelay.keepUp; win.NetRelay.config({ url: 'ws://relay.test', getToken: () => S.token ? S.token() : 'x' });
  S.db = win.NetRelay.database(null, () => true); S.conn = () => win.NetRelay._conns.r1;
  const settle = () => new Promise(r => setImmediate(r)); S.wait = async ms => { for (let i = 0; i <= ms; i += 50) { await settle(); t.mock.timers.tick(50); } await settle(); };
  // the server gives up on the seat, as it does after 15 seconds; whether it also takes the entry out is up to the test
  S.kick = () => { const r = S.rooms.at(-1); r.connection.isOpen = false; r.drop(); r.left(); };
  S.others = op => { run(op); S.rooms.at(-1).on.x(structuredClone(op)); };      // somebody else writes
  S.me = S.db.ref('rooms/r1/players/me');
  S.enter = async () => { S.me.set({ n: 'Ben', x: 1, f: '', ts: 1 }).catch(() => {}); S.me.onDisconnect().remove().catch(() => {}); await S.wait(500); assert.strictEqual(S.tree.players.me.n, 'Ben'); };
  return S;
}

// Firebase allows a limited number of connections for the whole site, and a game on the relay only needs its own now and then.
test('the Firebase connection of a game on the relay is closed again, unless the game itself needs it', async t => {
  let said = [], slow = 0; const S = start(t), did = () => said.splice(0).join(' '), ask = () => new Promise(r => setTimeout(r, slow));
  const fb = { ref: p => { said.push(p); return { p, onDisconnect: () => ({ cancel: ask }) }; }, goOffline: () => said.push('off'), goOnline: () => said.push('on') }, is = id => id === 'r1';
  const db = S.win.NetRelay.database(fb, is); db.ref('rooms/r1/players'); db.ref('.info/serverTimeOffset'); await S.wait(60000); assert.strictEqual(did(), '', 'the game has not used Firebase');
  assert.strictEqual(fb.ref('a').p, 'a'); await S.wait(15000); fb.ref('b'); await S.wait(15000); assert.strictEqual(did(), 'a b', 'closed while it was in use'); await S.wait(10000); assert.strictEqual(did(), 'rooms/none/players/none off');
  S.win.NetRelay.database(fb, is); fb.ref('c'); await S.wait(60000); assert.strictEqual(did(), 'on c rooms/none/players/none off', 'opened before anything is sent, and only once');
  slow = 12000; fb.ref('d'); await S.wait(25000); slow = 0; assert.strictEqual(did(), 'on d rooms/none/players/none'); await S.wait(10000); assert.strictEqual(did(), '', 'closed with a save maybe still on its way'); await S.wait(25000); assert.strictEqual(did(), 'rooms/none/players/none off');
  slow = 2000; fb.ref('e'); await S.wait(20500); fb.ref('f'); await S.wait(5000); assert.strictEqual(did(), 'on e rooms/none/players/none f', 'closed just after somebody used it'); await S.wait(30000); assert.strictEqual(did(), 'rooms/none/players/none off');
  db.ref('rooms/queue/players'); fb.ref('g'); await S.wait(60000); assert.strictEqual(did(), 'on rooms/queue/players g', 'the game may be listening');
});
test('the Firebase connection of a page with the party on it is never closed', async t => {
  const S = start(t), said = [], fb = { ref: p => { said.push(p); return { onDisconnect: () => ({ cancel: () => Promise.resolve() }) }; }, goOffline: () => said.push('off'), goOnline: () => said.push('on') };
  S.win.Party = {}; S.win.NetRelay.database(fb, () => false); fb.ref('rooms/pt-ABCD/players'); await S.wait(90000); assert.deepStrictEqual(said, ['rooms/pt-ABCD/players'], 'the party is listening there');
});

test('a finish written while there is no way in still arrives', async t => {
  const S = start(t); await S.enter(); S.mode = 'refuse'; S.kick(); await S.wait(3000);
  let said = ''; const upd = o => S.me.update(o).then(() => { said += 'sent '; }, () => { said += 'refused '; });
  upd({ x: 3 }); upd({ f: '3:41000' }); upd({ x: 4 }); await S.wait(200); assert.strictEqual(said, '', 'nobody has answered yet');
  S.mode = 'up'; await S.wait(8000); assert.strictEqual(said, 'sent sent sent '); assert.ok(!S.got.some(o => o.v && o.v.x === 3), 'the old step went out too');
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
test('a listener added while signing in fails for a moment starts too', async t => {
  const S = start(t); await S.enter(); S.mode = 'refuse'; S.kick(); await S.wait(3000); S.token = () => Promise.reject(new Error('internal-error')); await S.wait(6000);
  const seen = []; S.db.ref('rooms/r1/round').on('value', s => seen.push(s.val())); await S.wait(6000); S.tree.round = { id: 4 }; S.token = null; S.mode = 'up'; await S.wait(8000); assert.deepStrictEqual(seen.at(-1), { id: 4 });
});
test('a whole entry that never got out does not undo what was written after it', async t => {
  const S = start(t); await S.enter(); S.mode = 'refuse'; S.kick(); await S.wait(3000); S.me.set({ n: 'Ben', x: 1, f: '', hat: 'red', ts: 5 }).catch(() => {}); await S.wait(10000); S.me.update({ f: '3:41000' }).catch(() => {}); await S.wait(12000);
  S.mode = 'up'; await S.wait(8000); assert.deepStrictEqual({ ...S.tree.players.me, ts: 0 }, { n: 'Ben', x: 1, f: '3:41000', hat: 'red', ts: 0 });
});
test('a field taken out while away stays out', async t => {
  const S = start(t); await S.enter(); S.mode = 'refuse'; S.kick(); await S.wait(3000); S.me.set({ n: 'Ben', x: 1, ts: 5 }).catch(() => {}); await S.wait(26000); S.mode = 'up'; await S.wait(8000); assert.ok(!('f' in S.tree.players.me));
});
test('a map replaced long before there is a way in: nothing of the old one stays, also when it has grown too big for one message', async t => {
  const S = start(t); await S.enter(); S.me.update({ map: { old: 1, a: 1 } }).catch(() => {}); await S.wait(200); S.mode = 'refuse'; S.kick(); await S.wait(3000);
  S.me.update({ map: { a: 2 } }).catch(() => {}); await S.wait(28000); S.mode = 'up'; await S.wait(8000); assert.deepStrictEqual(S.tree.players.me.map, { a: 2 });
  const big = 'x'.repeat(1500), all = { p: 1, b0: big, b1: big, b2: big }; S.mode = 'refuse'; S.kick(); await S.wait(3000); S.me.update({ map: { p: 1 } }).catch(() => {}); for (let i = 0; i < 3; i++) S.me.child('map/b' + i).set(big).catch(() => {});
  await S.wait(28000); S.mode = 'up'; await S.wait(8000); for (const k in all) assert.ok(S.tree.players.me.map[k] === all[k], k + ' is gone');
});
test('a big entry sent late keeps every part of a map that one part of was changed since', async t => {
  const S = start(t); await S.enter(); S.mode = 'refuse'; S.kick(); await S.wait(3000);
  S.me.set({ n: 'Ben', x: 1, f: '', ts: 5, map: { a: 'a', b: 'b' }, big: 'x'.repeat(3400) }).catch(() => {}); S.me.child('map/a').set('y'.repeat(900)).catch(() => {}); S.mode = 'up'; await S.wait(8000);
  const v = S.tree.players.me; assert.strictEqual(v.map.b, 'b'); assert.strictEqual(v.map.a.length, 900); assert.strictEqual(v.big.length, 3400); S.got.forEach(o => assert.ok(JSON.stringify(o).length < 4096));
});
test('what waited goes out in the order it was written', async t => {
  const S = start(t); await S.enter(); S.mode = 'refuse'; S.kick(); await S.wait(2000); const ev = n => S.db.ref('rooms/r1/log/e' + n).set(n).catch(() => {});
  for (let i = 0; i < 60; i++) { if (i === 30) S.mode = 'up'; ev(i); await S.wait(50); } await S.wait(3000);
  const l = S.got.filter(o => /^log/.test(o.p)).map(o => o.v); assert.strictEqual(l.length, 60); assert.deepStrictEqual(l, l.slice().sort((a, b) => a - b));
});
test('leaving without a line: gone from the room once there is one, and the connection closed', async t => {
  const S = start(t); await S.enter(); const off = S.db.ref('rooms/r1/players'); off.on('value', () => {}); await S.wait(200); S.mode = 'refuse'; S.kick(); await S.wait(2000);
  off.off(); S.me.onDisconnect().cancel().catch(() => {}); S.me.remove().catch(() => {}); await S.wait(3000); S.mode = 'up'; await S.wait(20000);
  assert.ok(!S.tree.players || !S.tree.players.me, 'still standing there'); assert.ok(S.rooms.every(r => !r.connection.isOpen), 'still connected');
});
test('"I quit", with the server time, still goes out when the entry is taken out right after it', async t => {
  const S = start(t); await S.enter(); S.me.onDisconnect().cancel().catch(() => {}); S.me.update({ q: { '.sv': 'timestamp' } }).catch(() => {}); S.me.remove().catch(() => {}); await S.wait(500);
  assert.deepStrictEqual(S.got.slice(-2).map(o => o.o + (o.v && 'q' in o.v ? ' quit' : '')), ['u quit', 'r']);
});
test('taken out by several others at once, the entry comes back whole', async t => {
  const S = start(t); await S.enter(); S.me.update({ hat: 'red' }).catch(() => {}); await S.wait(300);
  for (let i = 0; i < 3; i++) { S.others({ o: 'r', p: 'players/me' }); await S.wait(50); if (i === 1) S.me.update({ x: 9 }).catch(() => {}); }
  await S.wait(3000); assert.deepStrictEqual({ ...S.tree.players.me, ts: 0 }, { n: 'Ben', x: 9, f: '', hat: 'red', ts: 0 });
});
test('a line that is back after ten seconds is kept', async t => {
  const S = start(t); await S.enter(); const r = S.rooms.at(-1), ask = r.request.bind(r); r.connection.isOpen = false; r.drop(); S.me.update({ x: 2 }).catch(() => {}); await S.wait(10000);
  r.request = (k, m) => new Promise(res => setTimeout(() => res(ask(k, m)), 2500)); r.connection.isOpen = true; r.back(); await S.wait(6000);
  assert.strictEqual(S.rooms.length, 1, 'it was given up on'); assert.strictEqual(S.tree.players.me.x, 2);
});
test('an update that goes out twice does not undo a change inside one of its parts', async t => {
  const S = start(t); await S.enter(); const r = S.rooms.at(-1), ask = r.request.bind(r), room = S.db.ref('rooms/r1'); let lost = null;
  r.request = (k, m) => k === 'op' && m.o === 'u' && !lost ? (ask(k, m), new Promise((_, rej) => { lost = rej; })) : ask(k, m);
  room.update({ state: { phase: 1, n: 0 } }).catch(() => {}); await S.wait(200); room.child('state/phase').set(2).catch(() => {}); await S.wait(200); lost(new Error('connection closed')); await S.wait(500);
  assert.strictEqual(S.got.filter(o => o.o === 'u').length, 2, 'it did not go out twice'); assert.deepStrictEqual(S.tree.state, { phase: 2, n: 0 });
});
test('a big new round written without a line replaces all of the old one, and so does taking it out', async t => {
  const S = start(t); await S.enter(); const round = S.db.ref('rooms/r1/round'); await Promise.all([round.set({ id: 1, winner: 'Ann', map: { a: 1 } }), S.wait(300)]); S.mode = 'refuse'; S.kick(); await S.wait(2000);
  const next = { id: 2, ...Object.fromEntries([0, 1, 2, 3].map(i => ['big' + i, 'x'.repeat(1500)])) }; round.set(next).catch(() => {}); S.mode = 'up'; await S.wait(8000); assert.deepStrictEqual(S.tree.round, next);
  S.mode = 'refuse'; S.kick(); await S.wait(2000); round.remove().catch(() => {}); round.update({ id: 3 }).catch(() => {}); S.mode = 'up'; await S.wait(8000); assert.deepStrictEqual(S.tree.round, { id: 3 });
  S.got.forEach(o => assert.ok(JSON.stringify(o).length < 4096));
});
test('a round started while the page is on its way back in waits for the line', async t => {
  const S = start(t); await S.enter(); S.mode = 'refuse'; S.kick(); await S.wait(9000); S.tree.round = { id: 4 }; S.mode = 'up';
  let said = null; S.db.ref('rooms/r1/round').transaction(r => ({ id: (r ? r.id : 0) + 1 })).then(r => { said = r.committed; }, e => { said = String(e.message); }); await S.wait(8000);
  assert.strictEqual(said, true); assert.deepStrictEqual(S.tree.round, { id: 5 });
});
test('the answer to an older write does not bring back its value', async t => {
  const S = start(t); await S.enter(); const r = S.rooms.at(-1), ask = r.request.bind(r);
  r.request = (k, m) => ask(k, m).then(async a => { if (!(k === 'op' && m.v && m.v.at)) return a; await new Promise(f => setTimeout(f, 200)); return { ok: 1, v: { ...m.v, at: 5 } }; });
  S.me.update({ at: { '.sv': 'timestamp' }, score: 4 }).catch(() => {}); await S.wait(50); S.me.update({ score: 5 }).catch(() => {}); await S.wait(400); let shown = null; S.me.on('value', v => { shown = v.val(); }); await S.wait(100);
  assert.deepStrictEqual([shown.at, shown.score], [5, 5]);
});
for (const first of [true, false]) test('put away and shown again in the middle of ' + (first ? 'the first join' : 'getting back in') + ': in the room once', async t => {
  const S = start(t); if (!first) { await S.enter(); S.kick(); } S.joinTakes = 2000; if (first) S.me.set({ n: 'Ben', x: 1 }).catch(() => {}); S.me.onDisconnect().remove().catch(() => {}); await S.wait(1000);
  S.page.pagehide(); await S.wait(200); S.page.pageshow(); await S.wait(9000); assert.strictEqual(S.rooms.filter(r => r.connection.isOpen).length, 1); assert.strictEqual(S.tree.players.me.n, 'Ben');
});
test('what others did to the entry while its player was away stays done', async t => {
  const S = start(t); await S.enter(); S.me.update({ hp: 10, buff: 1 }).catch(() => {}); await S.wait(300); S.kick(); S.tree.players.me.hp = 3; delete S.tree.players.me.buff; await S.wait(8000);
  assert.strictEqual(S.tree.players.me.hp, 3); assert.ok(!('buff' in S.tree.players.me));
  // taken out, and somebody wrote one thing into it since: the rest comes back
  S.kick(); S.tree.players.me = { hp: 2 }; await S.wait(8000); assert.deepStrictEqual({ ...S.tree.players.me, ts: 0 }, { n: 'Ben', x: 1, f: '', hp: 2, ts: 0 });
});
test('a map too big for one message comes back with its entry, and can be written with it', async t => {
  const S = start(t), big = c => c.repeat(1500), map = { b0: big('0'), b1: big('1'), b2: big('2') }; await S.enter(); for (const k in map) S.me.child('map/' + k).set(map[k]).catch(() => {}); await S.wait(300);
  S.kick(); delete S.tree.players.me; await S.wait(8000); assert.strictEqual(S.tree.players.me.n, 'Ben'); assert.ok(JSON.stringify(S.tree.players.me.map) === JSON.stringify(map), 'the map is gone');
  await Promise.all([S.me.set({ map: { a: big('a') + big('a'), b: big('b') + big('b') } }), S.wait(300)]); assert.deepStrictEqual(Object.keys(S.tree.players.me), ['map']); assert.deepStrictEqual(Object.keys(S.tree.players.me.map).sort(), ['a', 'b']);
  S.got.forEach(o => assert.ok(JSON.stringify(o).length < 4096));
});
test('a hit written as the line dies without a word still arrives', async t => {
  const S = start(t); await S.enter(); S.mode = 'mute'; S.db.ref('rooms/r1/events/e1').set({ hit: 3 }).catch(() => {}); await S.wait(3000); S.mode = 'up'; await S.wait(12000);
  assert.deepStrictEqual(S.tree.events, { e1: { hit: 3 } });
});
test('a sign-in check that hangs does not keep the page out', async t => {
  const S = start(t); await S.enter(); S.token = () => new Promise(() => {}); S.kick(); await S.wait(2000); S.token = null; S.me.update({ x: 5 }).catch(() => {}); await S.wait(15000); assert.strictEqual(S.tree.players.me.x, 5);
});
test('one entry taken out does not turn back another', async t => {
  const S = start(t); await S.enter(); const bag = S.db.ref('rooms/r1/bags/me'); bag.set({ hp: 10 }).catch(() => {}); bag.onDisconnect().remove().catch(() => {}); await S.wait(300);
  S.others({ o: 'r', p: 'players/me' }); await S.wait(100); S.others({ o: 'r', p: 'players/me' }); await S.wait(100); S.others({ o: 'u', p: 'bags/me', v: { hp: 3 } }); await S.wait(3000);
  assert.strictEqual(S.tree.bags.me.hp, 3); assert.strictEqual(S.tree.players.me.n, 'Ben');
});
test('writing the whole room wins over an old value that never got out', async t => {
  const S = start(t); await S.enter(); S.mode = 'refuse'; S.kick(); await S.wait(3000); S.me.update({ f: 'old' }).catch(() => {}); await S.wait(25000);
  S.db.ref('rooms/r1').set({ players: { me: { n: 'Ben', x: 1, f: 'new', ts: 1 } } }).catch(() => {}); S.mode = 'up'; await S.wait(8000); assert.strictEqual(S.tree.players.me.f, 'new');
});
test('a write is not lost because the server refuses the next one', async t => {
  const S = start(t); await S.enter(); const r = S.rooms.at(-1), ask = r.request.bind(r); r.request = (k, m) => m.v && m.v.score > 9 ? Promise.resolve({ err: 'permission_denied', cur: structuredClone(S.tree.players.me) }) : ask(k, m);
  S.me.update({ score: 5 }).catch(() => {}); S.me.update({ score: 99 }).catch(() => {}); await S.wait(300); assert.strictEqual(S.tree.players.me.score, 5);
});
test('a round too big to change in one message is refused here, not sent again and again', async t => {
  const S = start(t); await S.enter(); const round = S.db.ref('rooms/r1/round'); round.set({ id: 0, big: 'x'.repeat(2500) }).catch(() => {}); await S.wait(300); const r = S.rooms.at(-1), ask = r.request.bind(r); let asked = 0, said = '';
  r.request = (k, m) => { if (k === 'cas') asked++; return ask(k, m); }; round.transaction(v => ({ ...v, id: 1 })).catch(e => { said = e.message; }); await S.wait(500); assert.deepStrictEqual([asked, said], [0, 'Write too large']);
});
test('somebody who never got in can try again at once, and hears the real reason', async t => {
  const S = start(t); S.mode = 'refuse'; for (let i = 0; i < 6; i++) { S.me.set({ n: 'Ben' }).catch(() => {}); await S.wait(i < 5 ? 3000 : 300); }
  let said = ''; S.token = () => Promise.reject(new Error('Sign in before joining a room.')); await Promise.all([S.me.set({ n: 'Ben' }).catch(e => { said = e.message; }), S.wait(100)]); assert.match(said, /^Sign in/);
  S.token = null; S.mode = 'up'; S.me.set({ n: 'Ben' }).catch(() => {}); await S.wait(500); assert.strictEqual(S.tree.players.me.n, 'Ben');
});
test('a point added while the entry is on its way back is added to the score', async t => {
  const S = start(t); await S.enter(); S.me.update({ score: 5 }).catch(() => {}); await S.wait(300); for (let i = 0; i < 2; i++) { S.others({ o: 'r', p: 'players/me' }); await S.wait(100); }
  S.me.update({ score: { '.sv': { increment: 1 } } }).catch(() => {}); await S.wait(3000); assert.strictEqual(S.tree.players.me.score, 6);
});
test('reading once while the page is on its way back in waits for the line', async t => {
  const S = start(t); await S.enter(); S.joinTakes = 1000; S.mode = 'refuse'; S.kick(); await S.wait(500); let got = ''; S.db.ref('rooms/r1/players').once('value').then(v => { got = v.val(); }, e => { got = e.message; });
  await S.wait(1500); S.mode = 'up'; await S.wait(8000); assert.strictEqual(got && got.me && got.me.n, 'Ben');
});
test('keepUp: after a second outage it waits for the others again, and a clock that was put right does not switch it off', async t => {
  const S = start(t); const N = { now: () => Date.now() }; S.keepUp(N); const t0 = N.ok; await S.wait(10000); N.heard(Date.now()); assert.strictEqual(N.ok, t0); await S.wait(60000); N.heard(Date.now()); assert.strictEqual(N.ok, t0, 'it trusts itself at once');
  for (let i = 0; i < 20; i++) { await S.wait(100); N.heard(Date.now()); } assert.ok(Date.now() - N.ok < 200);
  let off = 60000; const M = { now: () => Date.now() + off }; S.keepUp(M); off = 0; for (let i = 0; i < 20; i++) { await S.wait(100); M.heard(M.now()); } const was = M.asOf(); await S.wait(20000); assert.ok(M.asOf() - was <= 2600, 'it runs on for ' + (M.asOf() - was));
});
// a short drop: the server keeps the seat, and the same connection comes back
const drop = S => { const r = S.rooms.at(-1); r.connection.isOpen = false; r.drop(); }, back = S => { const r = S.rooms.at(-1); r.connection.isOpen = true; r.back(); };
test('somebody on a very slow line gets in, and back in', async t => {
  const S = start(t); S.joinTakes = 12000; S.me.set({ n: 'Ben' }).catch(() => {}); S.me.onDisconnect().remove().catch(() => {}); await S.wait(14000); assert.strictEqual(S.tree.players.me.n, 'Ben');
  S.kick(); S.me.update({ f: 'end' }).catch(() => {}); await S.wait(60000); assert.strictEqual(S.tree.players.me.f, 'end');
});
test('adding to a value does not replace what it was set to', async t => {
  const S = start(t); await S.enter(); const k = S.db.ref('rooms/r1/k'), more = { '.sv': { increment: 1 } }; drop(S); k.set(5).catch(() => {}); k.set(more).catch(() => {}); await S.wait(2000); back(S); await S.wait(500); assert.strictEqual(S.tree.k, 6);
  // both answers get lost, and both go out again
  const r = S.rooms.at(-1), ask = r.request.bind(r), lost = []; r.request = (t, m) => lost.length < 2 ? (ask(t, m), new Promise((_, rej) => lost.push(() => rej(new Error('timed out'))))) : ask(t, m);
  k.set({ a: 5 }).catch(() => {}); await S.wait(100); k.child('a').set(more).catch(() => {}); await S.wait(1100); lost[0](); await S.wait(1300); lost[1](); await S.wait(500); assert.deepStrictEqual(S.tree.k, { a: 6 });
});
test('a list of a thousand small numbers and an accented text go out', async t => {
  const S = start(t); await S.enter(); const r = S.db.ref('rooms/r1'), grid = Array.from({ length: 1000 }, (_, i) => i % 4); let bad = 0; const no = () => bad++, n = S.got.length;
  r.child('round').set({ id: 1, grid }).catch(no); r.child('msg').set('é'.repeat(1500)).catch(no); r.child('m').set(Object.fromEntries(Array.from({ length: 400 }, (_, i) => ['k' + i, 1]))).catch(no); r.child('l').set(Array(450).fill(1)).catch(no); await S.wait(300);
  r.child('l').transaction(l => l.concat(2)).catch(no); await S.wait(300); assert.strictEqual(bad, 0); assert.strictEqual(S.got.length - n, 5, 'cut up for nothing'); assert.strictEqual(S.tree.l.length, 451); assert.strictEqual(S.tree.round.grid.length, 1000);
});
test('a round changed on a connection that dies before the answer is changed once', async t => {
  const S = start(t); await S.enter(); S.tree.round = { id: 1, by: 'Ann' }; S.others({ o: 's', p: 'round', v: S.tree.round }); S.mode = 'deaf'; let ran = 0, said = null;
  S.db.ref('rooms/r1/round').transaction(r => { ran++; return { id: r.id + 1, by: 'Ben' }; }).then(r => { said = r.committed; }).catch(() => {}); S.me.update({ x: 2 }).catch(() => {}); await S.wait(3000); S.mode = 'up'; await S.wait(15000);
  assert.deepStrictEqual(S.tree.round, { id: 2, by: 'Ben' }); assert.strictEqual(said, true); assert.strictEqual(ran, 1);
});
test('"I quit" during a short drop goes out before the entry is taken out, and nobody comes back as a ghost', async t => {
  const S = start(t); await S.enter(); drop(S); S.me.onDisconnect().cancel().catch(() => {}); S.me.update({ q: 7 }).catch(() => {}); S.me.remove().catch(() => {}); await S.wait(2000); back(S); await S.wait(500);
  assert.deepStrictEqual(S.got.slice(-2).map(o => o.o + (o.v && 'q' in o.v ? ' quit' : '')), ['u quit', 'r']); assert.ok(!S.tree.players.me);
  await S.enter(); for (let i = 0; i < 2; i++) { S.others({ o: 'r', p: 'players/me' }); await S.wait(100); } S.me.onDisconnect().cancel().catch(() => {}); await S.wait(4000); assert.ok(!S.tree.players.me, 'a ghost');
});
test('an entry that the host has reset for a new round stays reset', async t => {
  const S = start(t); await S.enter(); S.me.update({ score: 5, k: 2, fin: 1 }).catch(() => {}); await S.wait(300); S.kick(); S.tree.players.me = { n: 'Ben', ts: 1 }; S.me.update({ x: 2 }).catch(() => {}); await S.wait(8000);
  assert.deepStrictEqual({ ...S.tree.players.me, ts: 0 }, { n: 'Ben', x: 2, ts: 0 });
});
test('reading once works over the web while the game connection cannot be made', async t => {
  const S = start(t); await S.enter(); S.tree.round = { id: 4 }; S.web = true; S.mode = 'refuse'; S.kick(); await S.wait(1000); let got = null; S.db.ref('rooms/r1/round').once('value').then(v => { got = v.val(); }, () => {}); await S.wait(1000); assert.deepStrictEqual(got, { id: 4 });
});
test('a chat line written just before the server gives up on the seat arrives with the next one', async t => {
  const S = start(t); await S.enter(); drop(S); S.db.ref('rooms/r1/chat/c1').set('hi').catch(() => {}); await S.wait(12000); S.rooms.at(-1).left(); await S.wait(3000); assert.deepStrictEqual(S.tree.chat, { c1: 'hi' });
});
test('a write that a later one replaced, and an empty one, are no errors', async t => {
  const S = start(t); await S.enter(); S.joinTakes = 1000; S.kick(); let bad = 0, ok = 0; const r = S.db.ref('rooms/r1/round'), yes = () => ok++, no = () => bad++;
  r.set({ id: 1 }).then(yes, no); r.set({ id: 2 }).then(yes, no); S.me.update({}).then(yes, no); await S.wait(4000); assert.deepStrictEqual([ok, bad, S.tree.round], [3, 0, { id: 2 }]);
});
test('what a game writes as the tab closes still goes out', async t => {
  const S = start(t), all = []; S.win.addEventListener = (k, f) => { if (k === 'pagehide') all.push(f); }; S.win.removeEventListener = (k, f) => { if (all.includes(f)) all.splice(all.indexOf(f), 1); };
  if (S.page.pagehide) all.push(S.page.pagehide); all.push(() => { S.db.ref('rooms/r1/items/key').set({ x: 4 }).catch(() => {}); }); await S.enter();
  for (const f of all.slice()) { f(); await new Promise(r => setImmediate(r)); } await S.wait(100); assert.deepStrictEqual(S.tree.items, { key: { x: 4 } }); assert.ok(S.rooms.every(r => !r.connection.isOpen), 'still in the room');
});
test('somebody who is signed out is told so', async t => {
  const S = start(t); await S.enter(); S.token = () => Promise.reject(Object.assign(new Error('Sign in before joining a room.'), { signIn: true })); S.kick(); await S.wait(500); let said = [];
  S.db.ref('rooms/r1/round').on('value', () => {}, e => said.push(e.message)); S.db.ref('rooms/r1/round').set(1).catch(e => said.push(e.message)); await S.wait(10000); assert.strictEqual(said.filter(m => /^Sign in/.test(m)).length, 2);
});
test('two rooms: the line counts as lost while a room in use is, not for one that was let go', async t => {
  const S = start(t); await S.enter(); const x = S.db.ref('rooms/r2/x'); let line = null; S.db.ref('.info/connected').on('value', v => { line = v.val(); }); x.on('value', () => {}); await S.wait(500); assert.strictEqual(line, true);
  const r2 = S.rooms.at(-1); r2.connection.isOpen = false; r2.left(); assert.strictEqual(line, false); x.off(); await S.wait(200); assert.strictEqual(line, true);
});
test('a page that is only there to change the round does not leave in the middle of it', async t => {
  const S = start(t), round = S.db.ref('rooms/r1/round'); round.transaction(() => ({ id: 1 })).catch(() => {}); await S.wait(5000); const r = S.rooms.at(-1), ask = r.request.bind(r); let n = 0;
  r.request = (k, m) => { if (k === 'cas') n++; return ask(k, m).then(async a => { await new Promise(f => setTimeout(f, 6000)); return a; }); }; round.transaction(v => ({ id: v.id + 1 })).catch(() => {}); await S.wait(4000); assert.ok(r.connection.isOpen, 'it left'); await S.wait(20000); assert.strictEqual(n, 1); assert.deepStrictEqual(S.tree.round, { id: 2 });
});
test('leaving one room on a dead line and joining another: the page knows that it is connected', async t => {
  const S = start(t); await S.enter(); let line = null; S.db.ref('.info/connected').on('value', v => { line = v.val(); }); S.mode = 'hang'; S.kick(); await S.wait(33000); assert.strictEqual(line, false);
  S.me.onDisconnect().cancel().catch(() => {}); S.me.remove().catch(() => {}); S.mode = 'up'; const me2 = S.db.ref('rooms/r2/players/me'); me2.set({ n: 'Ben' }).catch(() => {}); me2.onDisconnect().remove().catch(() => {}); await S.wait(1000); assert.strictEqual(line, true);
  await S.wait(30000); assert.strictEqual(line, true);
});
test('a first join that hangs: the next tap gets in once the line is good', async t => {
  const S = start(t); S.mode = 'hang'; S.me.set({ n: 'Ben' }).catch(() => {}); await S.wait(11500); S.mode = 'up'; let ok = false; S.me.set({ n: 'Ben' }).then(() => { ok = true; }, () => {}); await S.wait(5000); assert.ok(ok);
});
test('a try to get back in that hangs does not hold up the next one, and a hit from then arrives', async t => {
  const S = start(t); await S.enter(); S.mode = 'hang'; S.kick(); await S.wait(12000); S.mode = 'up'; S.db.ref('rooms/r1/events/e1').set({ hit: 1 }).catch(() => {}); await S.wait(5500); assert.deepStrictEqual(S.tree.events, { e1: { hit: 1 } });
  await S.wait(20000); assert.strictEqual(S.rooms.filter(r => r.connection.isOpen).length, 1);
});
for (const kept of [false, true]) test('keepUp: back after an outage (' + (kept ? 'the same connection' : 'a new one') + ') it waits for the others, whatever comes in first', async t => {
  const S = start(t); await S.enter(); const N = { now: () => Date.now() }; S.keepUp(N); let on = true; const say = () => { const at = Date.now(); S.me.update({ x: at % 1000, ts: at }).then(() => N.heard(at), () => {}); };
  for (let i = 0; i < 20; i++) { say(); await S.wait(50); } assert.ok(Date.now() - N.ok < 400); if (kept) drop(S); else { S.mode = 'refuse'; S.kick(); } for (let i = 0; i < 100; i++) { say(); await S.wait(50); }
  S.mode = 'up'; if (kept) back(S); let t0 = 0, t1 = 0; for (let i = 0; i < 90 && !t1; i++) { say(); await S.wait(50); if (!t0 && S.rooms.at(-1).connection.isOpen) t0 = Date.now(); if (Date.now() - N.ok < 500) t1 = Date.now(); }
  assert.ok(t1 - t0 >= 1300 && t1 - t0 < 3000, `it trusts itself after ${t1 - t0} ms`);
});
test('keepUp: a page that writes only every five seconds still keeps up', async t => {
  const S = start(t); const N = { now: () => Date.now() }; S.keepUp(N); for (let i = 0; i < 12; i++) { await S.wait(5000); N.heard(Date.now()); assert.ok(Date.now() - N.ok < 11000); }
});
test('an event that was taken back while there was no line is not sent late', async t => {
  const S = start(t); await S.enter(); S.mode = 'refuse'; S.kick(); const e = S.db.ref('rooms/r1/events/e1'); e.set({ type: 'demo', t: { '.sv': 'timestamp' } }).catch(() => {}); await S.wait(6000); e.remove().catch(() => {}); await S.wait(3000); S.mode = 'up'; await S.wait(8000);
  assert.ok(!S.got.some(o => o.v && o.v.type === 'demo')); assert.strictEqual(S.tree.players.me.n, 'Ben');
});
test('reading once on a dead line ends after 20 seconds', async t => {
  const S = start(t); await S.enter(); S.webHangs = true; S.mode = 'refuse'; S.kick(); await S.wait(2000); let said = ''; S.db.ref('rooms/r1/players').once('value').catch(e => { said = e.message; }); await S.wait(21000); assert.match(said, /^Lost the connection/);
});
// Random writes on a line that keeps breaking in every way there is. Once it is up again, the server has exactly what the
// player's own page last wrote, whatever got lost, came twice or arrived late. SEEDS=2000 tries more of them.
test('whatever the line does, the server ends up with what the player last wrote', async t => {
  const S = start(t), N = +process.env.SEEDS || 60, first = +process.env.SEED || 1;
  for (let seed = first; seed < first + N; seed++) {
    let q = seed * 2654435761 >>> 0; const rnd = n => { q ^= q << 13; q >>>= 0; q ^= q >>> 17; q ^= q << 5; q >>>= 0; return q % n; }, room = 'q' + seed, me = S.db.ref('rooms/' + room + '/players/me'), log = [];
    S.tree = null; S.mode = 'up'; let is = { n: 'Ben', x: 0, ts: 1 }, n = 0; me.set(is).catch(() => {}); me.onDisconnect().remove().catch(() => {}); await S.wait(300);
    const val = () => rnd(12) ? ++n : 'x'.repeat(rnd(1500)) + ++n;
    for (let i = 0; i < 25; i++) {
      const what = rnd(10); let u;
      if (what < 5) { u = {}; for (let k = 0; k <= rnd(3); k++) u['abcx'[rnd(4)]] = rnd(5) ? val() : null; if (!rnd(6)) u.map = { p: val(), q: val() }; for (const k in u) if (u[k] === null) delete is[k]; else is[k] = structuredClone(u[k]); me.update(structuredClone(u)).catch(() => {}); log.push(['u', u]); }
      else if (what < 7) { const k = 'pq'[rnd(2)], v = val(); me.child('map/' + k).set(v).catch(() => {}); is.map = { ...is.map, [k]: v }; log.push(['map/' + k, v]); }
      else if (what < 8) { is = { n: 'Ben', x: val(), ts: 1, a: val(), map: { p: val(), r: val() } }; me.set(structuredClone(is)).catch(() => {}); log.push(['s', { ...is }]); }
      else if (what < 9) { S.mode = ['up', 'up', 'refuse', 'mute', 'deaf'][rnd(5)]; log.push(['line ' + S.mode]); }
      else { const r = S.rooms.at(-1); if (r.connection.isOpen) { S.kick(); if (rnd(2) && S.tree && S.tree.players) { delete S.tree.players.me; log.push(['taken out']); } log.push(['kick']); } }
      if (!rnd(9) && S.mode === 'up') for (let j = rnd(4); j--;) { const r = S.rooms.at(-1); if (r.connection.isOpen && r.on.x) { S.others({ o: 'r', p: 'players/me' }); log.push(['others take it out']); } await S.wait(50); }
      await S.wait([50, 50, 200, 1000, 4000, 12000, 26000][rnd(7)]); log.push(['+', Date.now() - 1e12]);
    }
    S.mode = 'up'; await S.wait(45000); const got = S.tree && S.tree.players && S.tree.players.me, cut = o => JSON.stringify(o, (k, v) => typeof v === 'string' && v.length > 20 ? '…' + v.slice(-4) : v);
    const sort = o => o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).filter(k => k !== 'ts').sort().map(k => [k, sort(o[k])])) : o;
    if (JSON.stringify(sort(got)) !== JSON.stringify(sort(is))) assert.fail(`SEED=${seed}: the server has ${cut(sort(got))}, and the player wrote ${cut(sort(is))}\n${process.env.SEED ? log.map(cut).join('\n') : ''}`);
    me.onDisconnect().cancel().catch(() => {}); me.remove().catch(() => {}); await S.wait(9000);
  }
});
