// netkeep.js writes only what changed in a player's entry. Whatever the game writes, and however it goes about it, the
// entry everybody else reads has to be the one it would have been if it had gone out whole.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const CODE = fs.readFileSync(path.join(__dirname, '..', 'e63334287a3deaa3', 'netkeep.js'), 'utf8');

const obj = v => v !== null && typeof v === 'object';
// As Firebase keeps it: no nulls, no empty lists or objects, and a list is an object with the keys 0, 1, 2.
function kept(v) {
  if (!obj(v)) return v === undefined ? null : v;
  if ('.sv' in v) return 1e12;
  const o = {};
  for (const k in v) { const x = kept(v[k]); if (x !== null) o[k] = x; }
  return Object.keys(o).length ? o : null;
}
// As the browser's library gives it back: a list again when at least half of it is there.
function read(v) {
  if (!obj(v)) return v;
  const ks = Object.keys(v), list = ks.every(k => /^(0|[1-9]\d*)$/.test(k)) && Math.max(...ks) < 2 * ks.length, o = list ? [] : {};
  for (const k of ks) o[k] = read(v[k]);
  return o;
}
// One entry of a Firebase room, as the browser's library shows it: a write is seen by the page at once.
function room(rules) {
  const r = { v: null, writes: [], up: true, seen: [], conn: [] };
  const tell = () => r.seen.slice().forEach(f => f({ val: () => read(r.v) }));
  const write = (kind, next, v) => {
    const old = r.v;                                 // what the server has: a refused write leaves it so
    r.writes.push({ kind, v: JSON.parse(JSON.stringify(v)) });
    r.v = kept(next); tell();
    if (!rules || rules(kind, v, r.v)) return Promise.resolve();
    r.v = old; tell();
    return Promise.reject(new Error('PERMISSION_DENIED'));
  };
  class Ref {
    set(v) { return write('set', JSON.parse(JSON.stringify(v)), v); }
    update(v) {
      const next = JSON.parse(JSON.stringify(r.v || {}));
      for (const k in v) {
        const at = k.split('/'), end = at.pop();
        let o = next; for (const a of at) o = obj(o[a]) ? o[a] : (o[a] = {});
        o[end] = JSON.parse(JSON.stringify(v[k] === undefined ? null : v[k]));
      }
      return write('update', next, v);
    }
    on(kind, f) { r.seen.push(f); if (r.v) tell(); return f; }
    off(kind, f) { r.seen = r.seen.filter(g => g !== f); }
    onDisconnect() { return { remove() {}, cancel() {} }; }
    get root() { return { child: () => ({ on: (k, f) => { r.conn.push(f); f({ val: () => r.up }); return f; }, off() {} }) }; }
  }
  r.me = new Ref();
  r.line = up => { r.up = up; r.conn.forEach(f => f({ val: () => up })); };
  r.gone = () => { r.v = null; tell(); };
  const G = { setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, Promise, JSON, Object, Array, Date, Math, String,
    firebase: { database: Object.assign(() => ({ goOffline() {}, goOnline() {} }), { ServerValue: { TIMESTAMP: { '.sv': 'timestamp' } } }) } };
  G.window = G; vm.runInNewContext(CODE, G);
  r.keep = () => G.NetKeep.hold(r.me);
  r.size = () => JSON.stringify(r.writes[r.writes.length - 1].v).length;
  return r;
}
const base = () => ({ n: 'Ann', c: '#ff0000', x: 0, z: 0, h: 0, j: 5, ts: 1 });

test('only what changed goes out', () => {
  const r = room(), v = Object.assign(base(), { m: [1, 2], g: { ph: 'play', sc: [0, 0], p: [1, 1, 3, 4], ev: [] } });
  r.me.set(v); r.keep();
  v.ts = 2; v.g.p = [2, 1, 3, 4];
  r.me.set(v);
  assert.deepStrictEqual(r.writes[1], { kind: 'update', v: { ts: 2, 'g/p/0': 2 } });
  assert.deepStrictEqual(r.v, kept(v));
  v.ts = 3; v.g.p = [5, 6, 7];                      // a list that is all new goes whole
  r.me.set(v);
  assert.deepStrictEqual(r.writes[2].v, { ts: 3, 'g/p': [5, 6, 7] });
  assert.deepStrictEqual(r.v, kept(v));
  delete v.g; v.ts = 4;
  r.me.set(v);
  assert.deepStrictEqual(r.writes[3].v, { ts: 4, g: null });
  assert.deepStrictEqual(r.v, kept(v));
});

test('a game that goes on changing the very list it gave still gets every change through', () => {
  const r = room(), hs = { sc: [0, 0], list: [{ id: 1 }] }, v = () => Object.assign(base(), { hs });
  r.me.set(v()); r.keep();
  hs.sc[0] = 1; hs.list.push({ id: 2 });
  r.me.set(v());
  hs.list[0].id = 9;
  r.me.set(v());
  assert.deepStrictEqual(r.v, kept(v()));
});

test('an entry that was taken away goes back whole', () => {
  const r = room(), v = base();
  r.me.set(v); r.keep();
  r.gone();
  v.ts = 2; r.me.set(v);
  assert.strictEqual(r.writes[1].kind, 'set');
  assert.deepStrictEqual(r.v, kept(v));
});

test('after a lost connection it goes back whole, with what happened meanwhile', () => {
  const r = room(), v = base();
  r.me.set(v); r.keep();
  r.line(false); r.v = null;
  v.x = 7; r.me.set(v); r.me.update({ vk: 'someone' });
  assert.strictEqual(r.writes.length, 1);
  r.line(true);
  assert.strictEqual(r.writes[1].kind, 'set');
  assert.strictEqual(r.v.x, 7); assert.strictEqual(r.v.vk, 'someone'); assert.strictEqual(r.v.n, 'Ann');
});

test('if the rules refuse the short form, the game\'s own goes out instead', async () => {
  const r = room((kind, v) => kind === 'set' || !Object.keys(v).some(k => k.includes('/')));
  const v = Object.assign(base(), { g: { a: 1, b: 2 } });
  r.me.set(v); r.keep();
  for (let i = 2; i < 9; i++) { v.g.a = i; v.ts = i; await r.me.set(v); assert.deepStrictEqual(r.v, kept(v)); }
  assert.ok(r.writes.slice(-3).every(w => w.kind === 'set'), 'it goes on trying what is refused');
});

test('refused because the entry had just gone: whole at once, and short again afterwards', async () => {
  const r = room((kind, v, after) => ['n', 'c', 'x', 'z', 'h', 'ts'].every(k => k in (after || {})));     // as the site's rules have it
  const v = base();
  r.me.set(v); r.keep();
  for (let i = 0; i < 8; i++) {
    r.v = null;                                    // gone, and we haven't heard yet
    v.ts = 10 * i + 2; await r.me.set(v);
    assert.deepStrictEqual(r.v, kept(v));
    v.ts++; await r.me.set(v);
    assert.deepStrictEqual(r.writes[r.writes.length - 1], { kind: 'update', v: { ts: v.ts } });
  }
});

test('a write that is really refused is still reported to the game', async () => {
  let shut = false;
  const r = room(() => !shut);
  r.me.set(base()); r.keep();
  shut = true;
  await assert.rejects(r.me.update({ x: 3 }), /PERMISSION_DENIED/);
});

test('ten thousand random writes leave the entry as if each had gone out whole', () => {
  let s = 7; const rnd = n => { s = (s * 48271) % 2147483647; return s % n; };
  const any = d => [() => rnd(4), () => 'w' + rnd(3), () => null, () => [], () => !!rnd(2), () => Array.from({ length: rnd(4) }, () => d ? any(d - 1) : rnd(3)),
    () => { const o = {}; for (let i = rnd(4); i > 0; i--) o['k' + rnd(4)] = d ? any(d - 1) : rnd(3); return o; }][rnd(d ? 7 : 5)]();
  const r = room();
  let want = base(); r.me.set(want); r.keep();
  let sent = 0, whole = 0;
  for (let i = 0; i < 10000; i++) {
    const o = {}; for (let n = 1 + rnd(3); n > 0; n--) o['f' + rnd(5)] = any(2);
    o.ts = i + 2;
    if (rnd(2)) { want = Object.assign({}, want, o); r.me.update(o); }
    else { want = Object.assign(base(), o, rnd(2) ? { f1: want.f1 } : {}); r.me.set(want); }
    want = Object.fromEntries(Object.entries(want).filter(([, v]) => v !== null));
    assert.deepStrictEqual(r.v, kept(want), 'after write ' + i);
    sent += r.size(); whole += JSON.stringify(want).length;
  }
  assert.ok(sent < whole, 'it sent more than the whole entries');
});
