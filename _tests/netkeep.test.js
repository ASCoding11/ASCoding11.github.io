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
// An update may name a part by its path. A set may not: Firebase throws.
function plainKeys(v) { if (obj(v)) for (const k in v) { if (/[.#$/[\]]/.test(k) && k !== '.sv') throw new Error('set failed: invalid key ' + k); plainKeys(v[k]); } }
// One entry of a Firebase room, as the browser's library shows it: a write is seen by the page at once, and stays on top of
// what the server has until the server answers. The server answers at once too, unless r.slow is set: then r.answer() does.
function room(rules, off) {
  const r = { v: null, writes: [], up: true, slow: false, sending: [], seen: [], conn: [], clock: 1e6, timers: [], hide: [], order: [], end: false };       // v: what the server has; end: takes it away itself when this page goes
  const copy = v => JSON.parse(JSON.stringify(v === undefined ? null : v));
  const tell = () => { const v = r.sending.reduce((v, w) => kept(w.turn(v)), r.v); r.seen.slice().forEach(f => f({ val: () => read(copy(v)) })); };
  const write = (kind, v, turn) => new Promise((ok, no) => {
    r.writes.push({ kind, v }); r.order.push(kind);
    r.sending.push({ kind, v, turn, ok, no }); tell();
    if (!r.slow) r.answer();
  });
  r.answer = () => {
    const w = r.sending.shift(), next = kept(w.turn(r.v));
    if (!rules || rules(w.kind, w.v, next)) { r.v = next; w.ok(); }
    else { tell(); w.no(new Error('PERMISSION_DENIED')); }
  };
  class Ref {
    set(v) { plainKeys(v); v = copy(v); return write('set', v, () => v); }
    remove() { return write('remove', null, () => null); }
    update(v) {
      v = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)]));
      return write('update', v, was => {
        const next = copy(was || {});
        for (const k in v) {
          const at = k.split('/'), end = at.pop();
          let o = next; for (const a of at) o = obj(o[a]) ? o[a] : (o[a] = {});
          o[end] = v[k];
        }
        return next;
      });
    }
    on(kind, f) { r.seen.push(f); if (r.v) tell(); return f; }
    off(kind, f) { r.seen = r.seen.filter(g => g !== f); }
    onDisconnect() { const say = (kind, on) => () => { r.end = on; r.order.push(kind); return Promise.resolve(); }; return { remove: say('ask', true), cancel: say('cancel', false) }; }
    get key() { return 'me'; } get parent() { return { key: 'players', parent: { key: r.room } }; }
    get root() { return { child: () => ({ on: (k, f) => { r.conn.push(f); f({ val: () => r.up }); return f; }, off() {} }) }; }
  }
  r.me = new Ref();
  r.db = { goOffline() {}, goOnline() {} };
  r.line = up => { r.up = up; r.conn.forEach(f => f({ val: () => up })); if (up) tell(); };
  r.gone = () => { r.v = null; tell(); };
  r.wait = ms => { r.clock += ms; const due = r.timers.filter(t => t.at <= r.clock); r.timers = r.timers.filter(t => t.at > r.clock); due.forEach(t => t.f()); };
  const G = { setTimeout: (f, ms) => { r.timers.push({ f, at: r.clock + (ms || 0) }); return f; }, clearTimeout: f => { r.timers = r.timers.filter(t => t.f !== f); },
    setInterval: () => 0, clearInterval() {}, Promise, JSON, Object, Array, Date: { now: () => r.clock }, Math, String,
    firebase: { database: Object.assign(() => r.db, { ServerValue: { TIMESTAMP: { '.sv': 'timestamp' } } }) } };
  G.addEventListener = (k, f) => { if (k === 'pagehide') r.hide.push(f); }; G.removeEventListener = (k, f) => { r.hide = r.hide.filter(g => g !== f); };
  r.room = 'tw-test'; G.firebase.database.Reference = Ref; if (off) G.NetRelay = { database: db => db };
  G.window = G; vm.runInNewContext(CODE, G); if (off) G.NetRelay.database(r.db);
  r.leave = bye => G.NetKeep.leave(r.me, null, bye);
  r.keep = () => G.NetKeep.hold(r.me); r.brief = v => G.NetKeep.brief(r.me, v);
  r.size = () => JSON.stringify(r.writes[r.writes.length - 1].v).length;
  return r;
}
const answers = () => new Promise(setImmediate);      // until everything waiting for an answer has heard it
const site = (kind, v, after) => ['n', 'c', 'x', 'z', 'h', 'ts'].every(k => k in (after || {}));     // as the site's rules have it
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

test('a game that writes its events by path: after a lost connection they go back in their place', async () => {
  const r = room(), hit = n => ({ i: n, k: 'hit' });
  r.me.set({ ...base(), ev: { e0: hit(0), e1: hit(1) } }); r.keep();
  r.me.update({ 'ev/e2': hit(2), x: 1 });
  r.line(false); r.v = null;
  r.me.update({ 'ev/e3': hit(3), 'ev/e0': null, x: 2 });
  r.line(true); await answers();
  assert.strictEqual(r.writes[r.writes.length - 1].kind, 'set');
  assert.deepStrictEqual(r.v.ev, { e1: hit(1), e2: hit(2), e3: hit(3) }); assert.strictEqual(r.v.x, 2);
});
test('a game that writes its events by path: taken away with one on its way, and refused with the entry still there', async () => {
  const r = room(site), hit = n => ({ i: n, k: 'hit' });
  r.me.set(base()); r.keep(); r.slow = true;
  r.me.update({ 'ev/e1': hit(1), ts: 2 }); r.gone(); r.me.update({ 'ev/e2': hit(2), ts: 3 }); r.wait(2000);
  while (r.sending.length) { r.answer(); await answers(); }
  assert.deepStrictEqual(r.v.ev, { e1: hit(1), e2: hit(2) }); assert.strictEqual(r.v.n, 'Ann');

  let no = 1;
  const q = room(() => no !== 0 || !++no); q.me.set(base()); q.keep(); no = 0;
  q.me.update({ 'ev/e4': hit(4), ts: 2 }); await answers();
  assert.deepStrictEqual(q.v.ev, { e4: hit(4) });
});
test('if the rules refuse the short form, the game\'s own goes out instead', async () => {
  const r = room((kind, v) => kind === 'set' || !Object.keys(v).some(k => k.includes('/')));
  const v = Object.assign(base(), { g: { a: 1, b: 2 } });
  r.me.set(v); r.keep();
  for (let i = 2; i < 9; i++) { v.g.a = i; v.ts = i; await r.me.set(v); assert.deepStrictEqual(r.v, kept(v)); }
  assert.ok(r.writes.slice(-3).every(w => w.kind === 'set'), 'it goes on trying what is refused');
});

test('refused because the entry had just gone: whole at once, and short again afterwards', async () => {
  const r = room(site);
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

test('letting go of a room gives the entry back the writes it came with', async () => {
  const r = room(), own = [];
  r.me.set = v => { own.push(['set', v]); return Promise.resolve(); };          // a game, or the game relay, may have put its own there
  r.me.update = v => { own.push(['update', v]); return Promise.resolve(); };
  const mine = [r.me.set, r.me.update], stop = r.keep();
  assert.notEqual(r.me.set, mine[0]);
  stop();
  assert.deepEqual([r.me.set === mine[0], r.me.update === mine[1]], [true, true]);
  await r.me.set({ gone: 1 });
  assert.deepEqual(own.pop(), ['set', { gone: 1 }]);
  assert.equal(r.writes.length, 0);                                            // nothing went round it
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

test('a refused write never brings back what is older than the entry that went back', async () => {
  const r = room(site); r.me.set(Object.assign(base(), { hp: 100 })); r.keep();
  r.slow = true;
  const late = r.me.update({ hp: 60, ts: 2 });       // on its way when the line goes, and only then answered
  r.line(false); r.v = null;
  r.me.update({ hp: 20, ts: 3 });
  r.line(true);
  assert.strictEqual(r.writes[r.writes.length - 1].v.hp, 20);
  while (r.sending.length) { r.answer(); await answers(); }
  await late;
  assert.strictEqual(r.v.hp, 20);
  assert.strictEqual(r.writes.length, 3);
});

test('taken away with many writes on their way: no burst of whole entries, and short again afterwards', async () => {
  for (const kind of ['set', 'update']) {
    const r = room(site), v = Object.assign(base(), { m: [1, 2, 3, 4, 5, 6] }); r.me.set(v); r.keep();
    const part = o => { Object.assign(v, o); return r.me[kind](kind === 'set' ? v : o); };
    r.wait(5000);
    r.slow = true;
    for (let i = 0; i < 6; i++) part({ x: i + 1, ts: i + 2 });
    r.v = null;                                    // the server takes it away before it gets to them
    r.answer(); await answers(); r.wait(0);
    while (r.sending.length) { r.answer(); await answers(); r.wait(0); }
    r.wait(2000); while (r.sending.length) { r.answer(); await answers(); }
    assert.strictEqual(r.v.x, 6, kind);
    assert.ok(r.writes.slice(1).filter(w => w.kind === 'set').length <= 2, kind + ': a burst of whole entries');
    part({ x: 9, ts: 99 });
    assert.deepStrictEqual(r.writes[r.writes.length - 1], { kind: 'update', v: { x: 9, ts: 99 } });
  }
});

test('taken away with one item of a list on its way: the whole list goes back', async () => {
  const r = room(site); r.me.set(Object.assign(base(), { in: [0, 1, 0, 0.5, 9] })); r.keep();
  r.slow = true;
  r.me.update({ in: [1, 1, 0, 0.5, 9], ts: 2 });
  assert.deepStrictEqual(r.writes[1].v, { 'in/0': 1, ts: 2 });
  r.gone(); r.wait(2000);
  assert.strictEqual(r.writes[2].kind, 'set');
  assert.deepStrictEqual(r.writes[2].v.in, [1, 1, 0, 0.5, 9]);
  while (r.sending.length) { r.answer(); await answers(); }
  assert.deepStrictEqual(read(r.v).in, [1, 1, 0, 0.5, 9]);
});

test('rules that refuse only the short form: found out by a game that sends parts too, and only by proof', async () => {
  const r = room((kind, v) => !Object.keys(v).some(k => k.includes('/')));
  r.me.set(Object.assign(base(), { g: { a: 1, b: 2, c: 'a long enough word' } })); r.keep();
  for (let i = 2; i < 9; i++) { await r.me.update({ g: { a: i, b: 2, c: 'a long enough word' }, ts: i }); assert.strictEqual(r.v.g.a, i); }
  assert.ok(!r.writes.slice(-3).some(w => 'g/a' in w.v), 'it goes on trying what is refused');
});

test('three hundred matches on a bad line: nothing older comes back, and all of it arrives', async () => {
  for (let seed = 1; seed <= 300; seed++) {
    let s = seed; const rnd = n => { s = (s * 48271) % 2147483647; return (s >> 4) % n; };
    let top = 0;
    const r = room((kind, v, after) => {
      if (!site(kind, v, after)) return false;
      assert.ok(after.no >= top, `seed ${seed}: went back from ${top} to ${after.no}`); top = after.no;
      return true;
    });
    const kind = seed % 3;                         // a game that sends all of it, one that sends parts, one that does both
    let want = Object.assign(base(), { no: 0, m: [0, 0, 0, 0] }); r.me.set(want); r.keep(); r.slow = true;
    const send = no => {
      const o = { no, ts: no + 2 };
      if (rnd(2)) o.m = want.m.map(x => rnd(3) ? x : rnd(9));
      if (rnd(3) === 0) o['f' + rnd(3)] = [null, rnd(5), { a: rnd(3), b: [rnd(3), rnd(3)] }][rnd(3)];
      want = Object.fromEntries(Object.entries(Object.assign({}, want, o)).filter(([, v]) => v !== null));
      (kind === 0 || kind === 2 && rnd(2) ? r.me.set(want) : r.me.update(o)).catch(() => {});
    };
    for (let i = 1; i <= 60; i++) {
      send(i);
      const c = rnd(20);
      if (c === 0) { r.line(!r.up); if (!r.up && rnd(2)) r.v = null; }
      else if (c === 1 && r.up) r.gone();           // our own old connection, noticed late
      else if (c < 12 && r.up) for (let n = rnd(4); n > 0 && r.sending.length; n--) { r.answer(); if (rnd(2)) await answers(); }
      r.wait(rnd(300));
    }
    if (!r.up) r.line(true);
    for (let i = 0; i < 4; i++) { while (r.sending.length) { r.answer(); await answers(); } r.wait(1500); await answers(); }
    const flat = v => { const o = kept(v); delete o.ts; return o; };
    assert.deepStrictEqual(flat(r.v), flat(want), 'seed ' + seed);
  }
});

test('"Nobody else is here" is only for a code typed by hand', () => {
  let every = null, hear = null;
  const box = () => ({ style: {}, setAttribute() {}, parentNode: null }), body = Object.assign(box(), { appendChild(e) { e.parentNode = body; }, removeChild(e) { e.parentNode = null; } });
  const said = [], el = Object.defineProperty(box(), 'textContent', { set(w) { said.push(w); } });
  const G = { setTimeout: () => 0, clearTimeout() {}, setInterval: f => { every = f; return 1; }, clearInterval() { every = null; }, String, Object, JSON, Math, Date,
    document: { body, createElement: () => el, addEventListener: (kind, f) => { if (kind === 'input') hear = f; } } };
  G.window = G; vm.runInNewContext(CODE, G);
  const type = (target, value, type) => { target.value = value; target.type = type; hear({ target }); };
  const alone = (code, others) => { said.length = 0; G.NetKeep.alone(code, () => others || 0); for (let i = 0; i < 20 && every; i++) every(); return said.length > 0; };
  const name = {}, code = {};
  assert.ok(!alone('k3f9q'), 'a code nobody typed');
  type(name, 'Ann', 'text');
  assert.ok(!alone('k3f9q'), 'only a name was typed');
  type(code, 'wrong-room', 'text');
  assert.ok(alone('WRONGROOM')); assert.ok(alone('wrong'), 'cut short by the game');
  assert.ok(!alone('wrongroom', 1), 'somebody is there');
  type(code, 'br-damp-482', 'text');
  assert.ok(alone('damp-482'), 'the game leaves its prefix out');
  assert.ok(!alone('k3f9q'), 'Create, after typing something else');
  type(code, '', 'text');
  assert.ok(!alone('wrongroom'), 'wiped out again');
  type(code, 'k3f9q', 'password');
  assert.ok(!alone('k3f9q'), 'a password is not kept');
  type(code, 'pabcdef', 'text');
  assert.ok(!alone('pabcdef'), 'a party\'s room');
});

test('a match taken along over a reload: the same tab, room and player, for a minute', () => {
  const kept = {}, page = (store, at) => {
    const w = { sessionStorage: store, console, setTimeout, clearTimeout, setInterval, clearInterval, Date: { now: () => at } }; w.window = w;
    vm.runInNewContext(CODE, w); return w.NetKeep;
  };
  const store = { getItem: k => k in kept ? kept[k] : null, setItem: (k, v) => { kept[k] = String(v); }, removeItem: k => { delete kept[k]; } };
  const back = (at, room = 'td-ABCD', uid = 'ann', s = store) => { const m = page(s, at).carried(room, uid); return m && JSON.parse(JSON.stringify(m)); };
  assert.equal(back(1e6), null, 'there was nothing to take along');
  page(store, 1e6).carry('td-ABCD', 'ann', { sc: [2, 1] });
  assert.deepEqual(back(1e6 + 3000), { sc: [2, 1] });
  assert.equal(back(1e6 + 3000, 'td-WXYZ'), null, 'another room'); assert.equal(back(1e6 + 3000, 'td-ABCD', 'ben'), null, 'another player');
  assert.equal(back(1e6 + 61000), null, 'over a minute old'); assert.equal(back(1e6 - 61000), null, 'the clock was put back');
  page(store, 1e6 + 3000).carry(); assert.equal(back(1e6 + 3000), null, 'it was taken away');
  for (const bad of ['', '{', 'null', '7', '[]', '{"room":"td-ABCD","uid":"ann","at":1000000}', '{"room":"td-ABCD","uid":"ann","at":1000000,"match":5}']) { kept['netkeep-match'] = bad; assert.equal(back(1e6), null, bad); }
  // A browser that lets no page keep anything: the match ends with the reload, as before, and nothing breaks.
  const shut = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() { throw new Error('no'); } };
  page(shut, 1e6).carry('td-ABCD', 'ann', { sc: [1, 0] }); page(shut, 1e6).carry(); assert.equal(back(1e6, 'td-ABCD', 'ann', shut), null);
});

test('a match taken along over a reload: who has to be in the room for it', () => {
  const kept = {}, store = { getItem: k => k in kept ? kept[k] : null, setItem: (k, v) => { kept[k] = String(v); }, removeItem: k => { delete kept[k]; } };
  const w = { sessionStorage: store, console, setTimeout, clearTimeout, setInterval, clearInterval, Date: { now: () => 1e6 } }; w.window = w; vm.runInNewContext(CODE, w);
  const now = 5e6, ben = ago => ({ n: 'Ben', ts: now - ago }), eve = ago => ({ n: 'Eve', ts: now - ago });
  w.NetKeep.carry('td-ABCD', 'ann', { opp: 'ben', them: { n: 'Ben', ts: now - 4000 }, sc: [2, 1] });
  const who = found => { const m = w.NetKeep.carried('td-ABCD', 'ann', found, now); return m && [m.v.n, m.v.ts, String(m.sc)]; };
  assert.deepEqual(who({ ben: ben(500) }), ['Ben', now - 500, '2,1'], 'the other player is there');
  assert.deepEqual(who({ ben: ben(500), eve: eve(500) }), ['Ben', now - 500, '2,1'], 'and somebody else too');
  assert.deepEqual(who({}), ['Ben', 0, '2,1'], 'they are gone for now: the match waits, with what was last known of them');
  assert.deepEqual(who({ ann: { n: 'Ann', ts: now } }), ['Ben', 0, '2,1'], 'our own old entry is nobody else');
  assert.deepEqual(who({ ben: ben(20000) }), ['Ben', now - 20000, '2,1'], 'their entry is there and old: they lost their signal');
  assert.deepEqual(who({ eve: eve(20000) }), ['Ben', 0, '2,1'], 'what is left of somebody who went long ago');
  assert.equal(who({ eve: eve(500) }), null, 'they are gone and somebody else is waiting to play');
  assert.equal(who({ ben: ben(20000), eve: eve(500) }), null);
  w.NetKeep.carry('td-ABCD', 'ann', { opp: 'ben', sc: [2, 1] }); assert.equal(who({}), null, 'nothing known of them at all');
});

test('leaving on purpose: the goodbye arrives first, and the entry goes a moment later', async () => {
  const r = room(); await r.me.set(base()); r.leave(true);
  assert.equal(r.v.bye, 1); await answers(); assert.equal(r.v.bye, 1, 'both went out together'); assert.equal(r.v.n, 'Ann');
  r.wait(1000); await answers(); assert.equal(r.v, null); assert.equal(r.hide.length, 0); assert.equal(r.seen.length, 0);
});

test('leaving on purpose: a game can put more in its goodbye', async () => {
  const r = room(); await r.me.set(base()); r.leave({ bye: 1, rd: -1 }); assert.equal(r.v.bye, 1); assert.equal(r.v.rd, -1);
});

test('leaving, and back in the same room straight away: the new entry stays', async () => {
  const r = room(); await r.me.set(base()); r.leave(true); await answers(); await r.me.set({ ...base(), j: 9 });
  r.wait(1000); await answers(); assert.equal(r.v && r.v.j, 9); assert.equal(r.seen.length, 0);
});

test('leaving, and the page closes at once: the entry goes with it', async () => {
  const r = room(); await r.me.set(base()); r.leave(true); r.hide.slice().forEach(f => f()); await answers(); assert.equal(r.v, null);
  const n = r.writes.length; r.wait(1000); await answers(); assert.equal(r.writes.length, n, 'taken away twice');
});

test('leaving: the entry goes before the server is told to stop watching over it', async () => {
  for (const bye of [true, false]) { const r = room(); await r.me.set(base()); r.leave(bye); r.hide.slice().forEach(f => f()); await answers(); assert.ok(r.order.indexOf('remove') >= 0 && r.order.indexOf('remove') < r.order.indexOf('cancel'), r.order.join(' ')); }
});

test('an event for a few seconds: the server is asked to clean it up before it is there, and let off once it is gone', async () => {
  const r = room(); r.brief({ type: 'h' }); await answers(); assert.equal(r.order.join(' '), 'ask set'); assert.equal(r.v.type, 'h'); assert.equal(r.end, true);
  r.wait(4000); await answers(); assert.equal(r.v.type, 'h', 'gone before everybody could read it');
  r.wait(2000); await answers(); assert.equal(r.v, null); assert.equal(r.end, false); assert.equal(r.order.join(' '), 'ask set remove cancel');
});

// A game on the game relay, with the relay switched off: it knows nothing of hold(), and only asks Firebase for the clean-up as it asks the relay.
const joins = async r => { await r.me.set(base()); r.me.onDisconnect().remove(); await answers(); }, clears = r => { r.me.onDisconnect().cancel(); r.me.remove(); };
test('a relay game with the relay off: back whole after a cut, and the server cleans up again', async () => {
  const r = room(null, true); await joins(r); r.line(false); r.gone(); r.end = false; r.me.update({ x: 7 }); r.line(true); r.wait(2000); await answers();
  assert.equal(r.v.n, base().n); assert.equal(r.v.x, 7); assert.equal(r.end, true, 'nobody asked for the clean-up again');
});
test('a relay game with the relay off: leaving takes the entry out before the clean-up is called off, so a closing page leaves nothing', async () => {
  const r = room(null, true); await joins(r); r.order.length = 0; clears(r); await answers();
  assert.equal(r.v, null); assert.equal(r.end, true, 'called off too early'); r.wait(1); await answers(); assert.equal(r.order.join(' '), 'remove cancel');
  r.line(false); r.line(true); r.wait(5000); await answers(); assert.equal(r.v, null, 'came back after leaving');
});
test('a relay game with the relay off: leaving and joining again at once keeps the new clean-up', async () => {
  const r = room(null, true); await joins(r); clears(r); await joins(r); r.wait(1); await answers(); assert.equal(r.v.n, base().n); assert.equal(r.end, true);
});
test('a relay game with the relay off: ratings and queues are not held', async () => {
  const r = room(null, true); r.room = 'br-queue'; await joins(r); r.line(false); r.gone(); r.line(true); r.wait(5000); await answers(); assert.equal(r.v, null);
});

test('leaving because of something else, such as a full room: gone at once, without a goodbye', async () => {
  const r = room(); await r.me.set(base()); r.leave(false); await answers(); assert.equal(r.v, null); assert.ok(!r.writes.some(w => w.v && w.v.bye));
});

test('leaving when the goodbye is refused: the entry goes all the same', async () => {
  const r = room((kind, v) => !(v && v.bye)); await r.me.set(base()); r.leave(true); await answers(); await answers(); assert.equal(r.v, null);
});

// A room several pages join at once. Whatever a page sends or asks waits in its own line until the test lets it through, so
// the test decides who is first. The server stamps '.sv' with its own time, one later for every write (w.tick = 0: the same).
// w.soon: what a page does again a moment later.
function seats(all = {}) {
  const T = 1e6, w = { all, time: T, tick: 1, timers: [], soon: [], pages: [] }, copy = v => JSON.parse(JSON.stringify(v));
  const G = { setTimeout: (f, ms) => { (ms < 1000 ? w.soon : w.timers).push(f); return f; }, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, addEventListener() {}, removeEventListener() {},
    Promise, JSON, Object, Array, Math, String, Date: { now: () => T } };
  G.window = G; vm.runInNewContext(CODE, G);
  w.page = (uid, max, refuse) => {
    const p = { uid, line: [], full: undefined, bye: false }, turn = f => new Promise((ok, no) => p.line.push(() => { try { ok(f()); } catch (e) { no(e); } }));
    const put = (v, was) => {
      if (refuse) throw new Error('PERMISSION_DENIED');
      w.time += w.tick; const o = { ...was };
      for (const k in v) o[k] = v[k] && v[k]['.sv'] ? w.time : v[k];
      if (o.bye) p.bye = true;
      all[uid] = o;
    };
    p.me = { set: v => { v = copy(v); return turn(() => put(v, {})); }, update: v => { v = copy(v); return turn(() => put(v, all[uid])); },
      remove: () => turn(() => { delete all[uid]; }), on() {}, off() {}, onDisconnect: () => ({ cancel() { p.swept = false; }, remove() { p.swept = true; } }) };
    p.join = live => { p.done = G.NetKeep.enter({ me: p.me, players: { once: () => turn(() => { const v = copy(all); return { val: () => v }; }) } }, uid, { ...base(), n: uid, ts: T }, max, T, live)
      .then(() => { p.full = false; }, e => { p.full = e.full || e; }); return p; };
    p.go = async () => { const f = p.line.shift(); if (f) f(); await answers(); };
    w.pages.push(p); return p;
  };
  w.later = async () => { const f = w.soon.shift(); if (f) f(); await answers(); };
  w.settle = async () => {
    do { while (w.pages.some(p => p.line.length)) for (const p of w.pages) await p.go(); await w.later(); } while (w.soon.length || w.pages.some(p => p.line.length));
  };
  return w;
}
const here = (n, more) => Object.fromEntries(Array.from({ length: n }, (_, i) => ['s' + i, { ...base(), ts: 1e6, ...more }]));

test('joining: two people take the last seat at the same moment, and the one who came last steps out', async () => {
  const w = seats(here(3)), a = w.page('a', 4), b = w.page('b', 4);
  a.join(); b.join(); await b.go(); await a.go(); await w.settle();
  assert.equal(a.full, true); assert.equal(b.full, false); assert.ok(a.bye, 'left without a goodbye');
});

test('joining: two entries in the very same millisecond, and the page that was first can\'t have seen the other one', async () => {
  const w = seats(here(3)), a = w.page('a', 4), z = w.page('z', 4); w.tick = 0;
  z.join(); await z.go(); await z.go(); assert.equal(z.full, undefined, 'in before the other entry could be there');
  a.join(); await w.settle(); assert.equal(a.full, false); assert.equal(z.full, true, 'both got the last seat');
});

test('joining: however the messages cross, the seats are all taken and never one too many', async () => {
  let n = 7; const rnd = k => (n = (n * 48271) % 2147483647) % k;
  for (let i = 0; i < 400; i++) {
    const max = 2 + rnd(4), was = rnd(max), k = 2 + rnd(4), w = seats(here(was)), ps = Array.from({ length: k }, (_, j) => w.page('p' + j, max));
    const late = ps.slice();
    while (late.length || w.soon.length || ps.some(p => p.line.length)) {
      if (rnd(3) === 0) await w.later();
      const p = ps[rnd(k)];
      if (late.includes(p)) { late.splice(late.indexOf(p), 1); p.join(); p.me.set({ ...base(), n: p.uid, ts: 1e6 }); }     // the game writes over its entry as soon as it may
      else await p.go();
    }
    const got = ps.filter(p => p.full === false).length;
    assert.equal(got, Math.min(k, max - was), `round ${i}: ${was} of ${max} there, ${k} came, ${got} got in`);
  }
});

test('joining: whoever is gone doesn\'t take a seat, and an entry without the time was here before', async () => {
  // The same moment to the millisecond (1000001 is what the first write gets): the ids decide, so never both.
  for (const [id, full] of [['z', true], ['a', false]]) { const w = seats(here(4, { sa: 1000001 })), a = w.page(id, 4).join(); await w.settle(); assert.equal(a.full, full); }
  for (const [more, full] of [[{ bye: 1 }, false], [{ ts: 1e6 - 60000 }, false], [{}, true], [{ sa: 5 }, true], [{ sa: 2e6 }, false]]) {
    const w = seats(here(4, more)), a = w.page('a', 4).join(); await w.settle(); assert.equal(a.full, full, JSON.stringify(more));
  }
});

test('joining: a seat is free as soon as the game itself says so', async () => {
  const old = () => ({ ...here(2), gone: { ...base(), ts: 1e6 - 8000 } });
  let w = seats(old()), p = w.page('p', 3).join(7000); await w.settle(); await p.done; assert.equal(p.full, false, 'refused a free seat');
  w = seats(old()); p = w.page('p', 3).join(9000); await w.settle(); await p.done; assert.equal(p.full, true, 'took a seat somebody has');
});

test('joining: a page that closes while it is still looking leaves nobody behind', async () => {
  const w = seats(here(1)), p = w.page('p', 4).join(); await p.go();
  assert.ok(p.line.length && p.full === undefined, 'done looking already'); assert.equal(p.swept, true, 'its entry would stay in the room');
});

test('joining: what the game writes in the meantime goes out afterwards, in order', async () => {
  const w = seats(), a = w.page('a', 4).join(); let heard = 0;
  a.me.set({ ...base(), x: 1 }).then(() => heard++); a.me.update({ x: 2 }).then(() => heard++);
  await a.go(); assert.equal(w.all.a.x, 0); assert.ok(w.all.a.sa); assert.equal(a.line.length, 1, 'something went out before the page had looked');
  await w.settle(); assert.equal(a.full, false); assert.equal(w.all.a.x, 2); assert.equal(heard, 2);
});

test('joining: a refused entry is an error, as before, and no answer about the room means in', async () => {
  const w = seats(), a = w.page('a', 4, true), set = a.me.set; a.join(); await w.settle();
  assert.match(String(a.full), /PERMISSION_DENIED/); assert.equal(a.me.set, set);
  const v = seats(here(4)), b = v.page('b', 4).join(); await b.go(); assert.equal(b.full, undefined);
  v.timers.forEach(f => f()); await answers(); assert.equal(b.full, false);
});

// The page's own connection to Firebase. asked: the answers it is still waiting for.
function wired() {
  const r = room(), log = [], asked = []; let open = true;
  r.me.set(base());
  r.db = { goOffline() { open = false; log.push('closed'); }, goOnline() { open = true; log.push('open'); },
    ref(p) { if (p !== 'rooms/none/players/none') log.push(p + (open ? '' : ' while closed'));
      return { onDisconnect: () => ({ cancel: () => new Promise(ok => asked.push(ok)) }) }; } };
  return Object.assign(r, { log, answer1: async () => { asked.splice(0).forEach(f => f()); await answers(); }, asked });
}
test('the connection: closed a while after the last room was left, open again before the next question', async () => {
  const r = wired(), stop = r.keep();
  r.wait(60000); await r.answer1(); assert.deepStrictEqual(r.log, []);                        // in a room: never
  stop(); r.wait(19000); await r.answer1(); assert.deepStrictEqual(r.log, []);
  r.wait(1500); assert.deepStrictEqual(r.log, []); await r.answer1(); assert.deepStrictEqual(r.log, ['closed']);
  r.db.ref('a'); assert.deepStrictEqual(r.log, ['closed', 'open', 'a']);
  r.wait(15000); r.db.ref('b'); r.wait(15000); await r.answer1(); assert.deepStrictEqual(r.log.slice(3), ['b']);      // each question starts the wait again
  r.wait(6000); await r.answer1(); assert.deepStrictEqual(r.log.slice(4), ['closed']);
  r.db.ref('c'); const again = r.keep(); r.wait(60000); await r.answer1(); assert.deepStrictEqual(r.log.slice(5), ['open', 'c']);     // back in a room
  again();
});
test('the connection: closes too when the first room was full, so there never was a room', async () => {
  const r = wired(); r.leave(); r.wait(19000); await r.answer1(); assert.deepStrictEqual(r.log, []);
  r.wait(1500); await r.answer1(); assert.deepStrictEqual(r.log, ['closed']);
});
test('the connection: stays open while a save has no answer yet, and when somebody joins at that moment', async () => {
  const r = wired(); r.keep()();
  r.wait(20000); assert.strictEqual(r.asked.length, 1); r.wait(9000); await r.answer1(); assert.deepStrictEqual(r.log, []);     // a slow answer
  r.wait(20000); r.db.ref('join'); await r.answer1(); assert.deepStrictEqual(r.log, ['join']);                                  // asked for something meanwhile
  r.wait(20000); const stop = r.keep(); await r.answer1(); assert.deepStrictEqual(r.log, ['join']);                            // in a room meanwhile
  stop(); r.wait(20000); await r.answer1(); assert.deepStrictEqual(r.log, ['join', 'closed']);
});
