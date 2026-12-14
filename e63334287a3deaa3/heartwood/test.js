// Heartwood economy tests: node e63334287a3deaa3/heartwood/test.js  (no browser, no packages)
// The pacing test walks a bot around the camp the way the arrow on the ground tells a player to, and checks how soon
// the first money, the first pad and the first helper come, and that later unlocks come more slowly.
'use strict';
const assert = require('assert');
const T = require('../tycoon.js');
const make = require('./js/core.js');
const D = require('./js/data.js');

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('ok   ' + name); }
  catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + (e && e.stack || e).split('\n').slice(0, 3).join('\n     ')); }
}
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= (eps || 1e-6) * Math.max(1, Math.abs(b)), (msg || '') + ' ' + a + ' vs ' + b);
function fresh() { const c = make(); c.ev.length = 0; return c; }
function run(c, secs, inp) { for (let i = 0, n = Math.round(secs / 0.1); i < n; i++) { c.step(0.1, inp || null); c.ev.length = 0; } }
function put(c, x, z) { c.S.p.x = x; c.S.p.z = z; c.S.p.vx = c.S.p.vz = 0; }
function open(c, ids) { ids.forEach(id => { c.S.pads[id] = { lv: 1, paid: 0 }; }); c.load(c.save()); }

// ---- the test bot: walks where core.goal() points, around the buildings (shortest path over their corners)
function segBox(ax, az, bx, bz, r) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az, p = [-dx, dx, -dz, dz], q = [ax - r[0], r[1] - ax, az - r[2], r[3] - az];
  for (let i = 0; i < 4; i++) { if (p[i] === 0) { if (q[i] < 0) return false; } else { const t = q[i] / p[i]; if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } } }
  return t1 > t0 + 1e-9;
}
function steer(c, ax, az, bx, bz) {
  const boxes = c.solids().map(b => [b[0] - 0.55, b[1] + 0.55, b[2] - 0.55, b[3] + 0.55]);
  const clear = (x1, z1, x2, z2) => !boxes.some(r => segBox(x1, z1, x2, z2, r));
  if (clear(ax, az, bx, bz)) return [bx, bz];
  const nodes = [[ax, az], [bx, bz]];
  boxes.forEach(r => [[r[0] - 0.3, r[2] - 0.3], [r[1] + 0.3, r[2] - 0.3], [r[0] - 0.3, r[3] + 0.3], [r[1] + 0.3, r[3] + 0.3]].forEach(p => { if (c.walkable(p[0], p[1])) nodes.push(p); }));
  const n = nodes.length, dist = Array(n).fill(1e9), prev = Array(n).fill(-1), done = Array(n).fill(false); dist[0] = 0;
  for (let it = 0; it < n; it++) {
    let u = -1; for (let i = 0; i < n; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0 || dist[u] >= 1e9 || u === 1) break; done[u] = true;
    for (let v = 0; v < n; v++) { if (done[v] || !clear(nodes[u][0], nodes[u][1], nodes[v][0], nodes[v][1])) continue; const d = dist[u] + Math.hypot(nodes[u][0] - nodes[v][0], nodes[u][1] - nodes[v][1]); if (d < dist[v]) { dist[v] = d; prev[v] = u; } }
  }
  if (prev[1] < 0) return [bx, bz];
  let v = 1; while (prev[v] !== 0) v = prev[v];
  return nodes[v];
}
function bot(c, secs, onEv) {
  const P = () => c.S.p; let t = 0;
  for (let i = 0; i < Math.round(secs * 10); i++) {
    const g = c.goal(); let mx = 0, mz = 0;
    if (!g.here) {
      let tx = g.x, tz = g.z, stop = 0.4;
      if (g.kind === 'tree') { const dx = P().x - g.x, dz = P().z - g.z, d = Math.hypot(dx, dz) || 1; tx = g.x + dx / d * (g.r + 0.7); tz = g.z + dz / d * (g.r + 0.7); stop = 0.3; }
      const w = steer(c, P().x, P().z, tx, tz), far = w[0] !== tx || w[1] !== tz; if (far) { tx = w[0]; tz = w[1]; stop = 0; }
      const dx = tx - P().x, dz = tz - P().z, d = Math.hypot(dx, dz);
      if (d > stop) { mx = dx / d; mz = dz / d; if (d < 1 && !far) { mx *= d; mz *= d; } }
    }
    c.step(0.1, { mx, mz }); t += 0.1;
    if (onEv) c.ev.forEach(e => onEv(e, t));
    c.ev.length = 0;
  }
}

// ---------------------------------------------------------------- the map
test('the map: pads, zones and trees sit where they can be reached and do not overlap', () => {
  const c = fresh();
  const ids = {}; D.PADS.forEach(p => { assert.ok(!ids[p.id], 'duplicate pad ' + p.id); ids[p.id] = 1; });
  D.PADS.forEach(p => p.req.forEach(r => assert.ok(r === '@sold' || ids[r], p.id + ' needs unknown ' + r)));
  // open everything, then every pad and zone is walkable
  D.PADS.forEach(p => { c.S.pads[p.id] = { lv: 1, paid: 0 }; });
  D.PADS.forEach(p => { assert.ok(c.walkable(p.x, p.z), 'pad ' + p.id + ' walkable'); const r = D.AREAS.find(a => a.id === p.a).rect; assert.ok(p.x > r[0] && p.x < r[1] && p.z > r[2] && p.z < r[3], p.id + ' in its area'); });
  const zones = [];
  for (const k in D.STATIONS) zones.push(D.STATIONS[k].in, D.STATIONS[k].out);
  zones.push(D.MARKET.sell, D.MARKET.cash, D.LEGACY.zone);
  zones.forEach(z => assert.ok(c.walkable(z[0], z[1]), 'zone walkable ' + z));
  for (let i = 0; i < D.PADS.length; i++) {
    const a = D.PADS[i];
    for (let j = i + 1; j < D.PADS.length; j++) { const b = D.PADS[j]; assert.ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) > 2 * D.PADR + 0.2, a.id + ' overlaps ' + b.id); }
    zones.forEach(z => assert.ok(Math.hypot(a.x - z[0], a.z - z[1]) > D.PADR + D.ZONE, a.id + ' overlaps a zone'));
  }
  // the first trees can be chopped from somewhere walkable, and none sits on a zone
  D.TREES.forEach((t, i) => zones.forEach(z => assert.ok(Math.hypot(t.x - z[0], t.z - z[1]) > D.ZONE + 0.5, 'tree ' + i + ' on a zone')));
});

test('walking: only open areas; the seam to a newly opened area is walkable', () => {
  const c = fresh();
  assert.ok(c.walkable(0, 5) && c.walkable(11.4, 0));
  assert.ok(!c.walkable(12.2, 0), 'the forest is fenced off');
  assert.ok(!c.walkable(0, -11), 'the redwoods are fenced off');
  open(c, ['jack1', 'trees1', 'forest']);
  assert.ok(c.walkable(11.9, 0) && c.walkable(12.1, 0) && c.walkable(20, 0), 'into the forest');
  put(c, 11, 0); run(c, 1, { mx: 1, mz: 0 });
  assert.ok(c.S.p.x > 14, 'walked across into the forest: ' + c.S.p.x);
  put(c, 0, 5); run(c, 4, { mx: 0, mz: 1 });
  assert.ok(c.S.p.z <= 11.5 + 1e-9 && c.S.p.z > 11, 'stops at the fence: ' + c.S.p.z);
});

// ---------------------------------------------------------------- chopping, carrying, the sawmill, the market
test('standing by a tree chops it by itself; the logs jump onto your stack', () => {
  const c = fresh(), t = D.TREES[0], sp = D.SPECIES[t.sp];
  put(c, t.x + sp.r + 0.6, t.z);
  const hits = Math.ceil(sp.hp / c.dmg());
  let fell = -1, swings = 0;
  for (let i = 0; i < 60 && fell < 0; i++) { c.step(0.1, null); c.ev.forEach(e => { if (e.e === 'hit') swings++; if (e.e === 'fell') fell = i; }); c.ev.length = 0; }
  assert.ok(fell >= 0, 'it fell'); assert.strictEqual(swings, hits);
  run(c, 1.5);
  assert.strictEqual(c.S.p.stack.length, sp.logs); assert.ok(c.S.p.stack.every(it => it[0] === 'log' && it[1] === sp.v));
  assert.strictEqual(c.S.trees[0].st, 2, 'the stump is regrowing'); assert.ok(c.S.tut >= 1, 'the tutorial moved on');
  put(c, 0, 8); run(c, sp.regrow + 1); assert.strictEqual(c.S.trees[0].st, 0, 'grew back');
});

test('a full stack stops the axe and says so', () => {
  const c = fresh(), t = D.TREES[0], sp = D.SPECIES[t.sp];
  for (let i = 0; i < c.stackCap(); i++) c.S.p.stack.push(['log', 1]);
  put(c, t.x + sp.r + 0.6, t.z);
  let full = 0, hit = 0;
  for (let i = 0; i < 30; i++) { c.step(0.1, null); c.ev.forEach(e => { if (e.e === 'full') full++; if (e.e === 'hit') hit++; }); c.ev.length = 0; }
  assert.strictEqual(hit, 0); assert.ok(full >= 1);
});

test('logs into the sawmill come out as planks; the market sells them onto the counter; the cash zone banks it', () => {
  const c = fresh(), sd = D.STATIONS.saw; c.S.tut = 1; // as if the first tree was just chopped
  for (let i = 0; i < 4; i++) c.S.p.stack.push(['log', 1]);
  put(c, sd.in[0], sd.in[1]); run(c, 1);
  assert.strictEqual(c.S.p.stack.length, 0); assert.strictEqual(c.S.sts.saw.inq.length + c.S.sts.saw.out.length, 4);
  run(c, 4 / c.stRate('saw') + 0.3);
  assert.strictEqual(c.S.sts.saw.out.length, 4);
  put(c, sd.out[0], sd.out[1]); run(c, 1);
  assert.deepStrictEqual(c.S.p.stack.map(i => i[0]), ['plank', 'plank', 'plank', 'plank']);
  put(c, D.MARKET.sell[0], D.MARKET.sell[1]); run(c, 1);
  near(c.S.counter, 4 * 1 * D.KINDS.plank.mult, 1e-9, 'counter'); assert.strictEqual(c.S.cash, 0);
  put(c, D.MARKET.cash[0], D.MARKET.cash[1]); run(c, 0.3);
  near(c.S.cash, 12); assert.strictEqual(c.S.counter, 0); assert.strictEqual(c.S.tut, 5, 'the tutorial followed along');
  near(c.S.run, 12); near(c.S.life, 12);
});

test('the sawmill stops when its output pile is full, and logs wait at a full input', () => {
  const c = fresh(), cap = c.stCap('saw'), out = c.stOutCap('saw');
  for (let k = 0; k < 4; k++) { while (c.S.sts.saw.inq.length < cap) c.S.sts.saw.inq.push(1); run(c, cap / c.stRate('saw') + 1); }
  assert.strictEqual(c.S.sts.saw.out.length, out, 'the output pile stops at its cap'); assert.strictEqual(c.S.sts.saw.inq.length, cap, 'logs wait');
  for (let i = 0; i < 10; i++) c.S.p.stack.push(['log', 1]);
  c.S.sts.saw.inq = Array(cap).fill(1);
  put(c, D.STATIONS.saw.in[0], D.STATIONS.saw.in[1]); run(c, 1);
  assert.strictEqual(c.S.p.stack.length, 10, 'no room: you keep your logs');
});

test('the workshop turns planks into furniture worth 3x a plank', () => {
  const c = fresh(); open(c, ['trees1', 'jack1', 'forest', 'workshop']);
  assert.ok(c.stOpen('shop'));
  for (let i = 0; i < 3; i++) c.S.p.stack.push(['plank', 5]);
  const sd = D.STATIONS.shop; put(c, sd.in[0], sd.in[1]); run(c, 1);
  run(c, 3 / c.stRate('shop') + 0.5);
  put(c, sd.out[0], sd.out[1]); run(c, 1);
  assert.deepStrictEqual(c.S.p.stack.map(i => i[0]), ['furn', 'furn', 'furn']);
  near(c.saleValue(c.S.p.stack[0]), 5 * D.KINDS.furn.mult);
  near(D.KINDS.furn.mult / D.KINDS.plank.mult, 3);
});

// ---------------------------------------------------------------- pads
test('pads: stand still to pay; walking across costs nothing; part payments stay; full pays build it', () => {
  const c = fresh(); c.S.stats.sold = 1; const p = c.PAD.trees1;
  c.S.cash = 100;
  // run across at full speed
  put(c, p.x - 3, p.z); c.S.p.vx = c.moveSpeed(); run(c, 1, { mx: 1, mz: 0 });
  assert.ok(c.S.p.x > p.x + D.PADR, 'went past'); assert.strictEqual(c.S.cash, 100, 'walking over a pad is free');
  // stop on it with too little money: what you have goes in and stays
  c.S.cash = 5; put(c, p.x, p.z); run(c, 2);
  assert.strictEqual(c.S.cash, 0); near(c.S.pads.trees1.paid, 5); assert.ok(!c.padDone('trees1'));
  put(c, 0, 5); run(c, 0.5); c.S.cash = 100; put(c, p.x, p.z);
  let unlocked = null; for (let i = 0; i < 30; i++) { c.step(0.1, null); c.ev.forEach(e => { if (e.e === 'unlock') unlocked = e.pad; }); c.ev.length = 0; }
  assert.strictEqual(unlocked, 'trees1'); near(c.S.cash, 100 - (p.c - 5)); assert.ok(c.padDone('trees1'));
  run(c, 2); assert.ok(D.TREES.some((t, i) => t.req === 'trees1' && c.S.trees[i].st === 0), 'new trees grew');
});

test('upgrade pads level up once per visit and grow in price', () => {
  const c = fresh(); c.S.stats.sold = 1; const p = c.PAD.pack;
  c.S.cash = 1e6; put(c, p.x, p.z); run(c, 5);
  assert.strictEqual(c.padLv('pack'), 1, 'one level, then step off and on again');
  const cap1 = c.stackCap(); assert.strictEqual(cap1, D.PLAYER.cap + D.PLAYER.capPer);
  put(c, 0, 5); run(c, 0.3); put(c, p.x, p.z); run(c, 3);
  assert.strictEqual(c.padLv('pack'), 2);
  assert.strictEqual(c.padCost('pack'), Math.ceil(p.c * Math.pow(p.g, 2)));
  c.S.pads.pack.lv = p.max; assert.ok(!c.padVisible(p) && c.padCost('pack') === Infinity, 'maxed pads go away');
});

test('pads appear in order: @sold, then what they need', () => {
  const c = fresh();
  assert.deepStrictEqual(c.visiblePads().map(p => p.id), []);
  c.S.stats.sold = 1; assert.deepStrictEqual(c.visiblePads().map(p => p.id).sort(), ['pack', 'trees1']);
  open(c, ['trees1']); assert.ok(c.visiblePads().some(p => p.id === 'jack1'));
  assert.ok(!c.padVisible(c.PAD.workshop), 'the workshop pad is in the closed forest');
});

// ---------------------------------------------------------------- helpers
test('a lumberjack chops and fills the sawmill on their own; a carrier takes planks to market; a cashier banks', () => {
  const c = fresh(); c.S.stats.sold = 1; open(c, ['trees1', 'jack1']);
  assert.strictEqual(c.H.length, 1); assert.strictEqual(c.H[0].role, 'jack');
  put(c, 0, 11); run(c, 60);
  assert.ok(c.S.sts.saw.out.length + c.S.sts.saw.inq.length > 6, 'logs reached the sawmill: ' + c.S.sts.saw.out.length);
  open(c, ['carry']); run(c, 60);
  assert.ok(c.S.counter > 0, 'the carrier sold planks: ' + c.S.counter);
  open(c, ['cashier']); run(c, 3);
  assert.strictEqual(c.S.counter, 0); assert.ok(c.S.cash > 0, 'the cashier banked it');
  assert.deepStrictEqual(c.H.map(h => h.role).sort(), ['carry', 'cashier', 'jack']);
});

test('with the workshop, carriers feed it planks and sell the furniture', () => {
  const c = fresh(); c.S.stats.sold = 1; open(c, ['trees1', 'jack1', 'carry', 'forest', 'workshop', 'cashier']);
  c.S.pads.jack1.lv = 2; c.S.pads.carry.lv = 2; c.load(c.save());
  put(c, 0, 11);
  let furn = 0; for (let i = 0; i < 1800; i++) { c.step(0.1, null); c.ev.forEach(e => { if (e.e === 'sell' && e.k === 'furn') furn++; }); c.ev.length = 0; }
  assert.ok(furn > 5, 'furniture sold: ' + furn);
});

// ---------------------------------------------------------------- pacing
test('pacing: money in seconds, a pad in under 40 s, a helper in under 150 s, then slower', () => {
  const c = fresh(), first = {};
  bot(c, 3000, (e, t) => {
    if (e.e === 'bank' && first.money == null) first.money = t;
    if (e.e === 'unlock') { if (first.pad == null) first.pad = t; if (first.helper == null && /^(jack|carry)/.test(e.pad)) first.helper = t; }
    if (e.e === 'unlock' && e.pad === 'forest') first.forest = t;
    if (e.e === 'unlock' && e.pad === 'workshop') first.workshop = t;
    if (e.e === 'unlock' && e.pad === 'hills') first.hills = t;
  });
  console.log('     first money ' + first.money.toFixed(1) + ' s, first pad ' + first.pad.toFixed(1) + ' s, first helper ' + first.helper.toFixed(1) + ' s, forest ' + (first.forest / 60).toFixed(1) + ' min, workshop ' + (first.workshop / 60).toFixed(1) + ' min, hills ' + (first.hills / 60).toFixed(1) + ' min');
  assert.ok(first.money < 20, 'first money ' + first.money);
  assert.ok(first.pad < 40, 'first pad ' + first.pad);
  assert.ok(first.helper < 150, 'first helper ' + first.helper);
  assert.ok(first.forest < 12 * 60 && first.workshop < 18 * 60 && first.hills < 30 * 60, 'the big unlocks come within the first half hour');
  // the gaps between big unlocks grow: the start is quick and then it slows down
  const early = first.helper - first.pad, late = first.hills - first.workshop;
  assert.ok(late > early * 3, 'later unlocks take longer: ' + early.toFixed(0) + ' s vs ' + late.toFixed(0) + ' s');
  assert.ok(c.S.run > 2e5, 'a camp after 50 minutes earns: ' + c.S.run);
});

test('the same inputs give the same camp (no randomness in the economy)', () => {
  const a = fresh(), b = fresh(); bot(a, 300); bot(b, 300);
  assert.strictEqual(JSON.stringify(a.save()), JSON.stringify(b.save()));
});

// ---------------------------------------------------------------- away from the game
test('away: nothing without helpers; helpers earn at 50%, paid once; under a minute pays nothing', () => {
  const c = fresh(), now = 1e12;
  c.touch(now); assert.strictEqual(c.offline(now + 3600e3).paid, 0);
  c.touch(now); assert.strictEqual(c.offline(now + 30e3), null, 'under a minute');
  open(c, ['trees1', 'jack1', 'carry', 'cashier']); c.S.stats.sold = 1;
  c.touch(now); const r = c.offline(now + 3600e3);
  assert.ok(r.paid > 0, 'helpers earned'); near(r.eff, 0.5); near(r.paid, r.gross * 0.5, 1e-9);
  near(c.S.cash, r.paid, 1e-9); near(c.S.run, r.paid, 1e-9);
  const again = c.offline(now + 3600e3); assert.strictEqual(again, null, 'paid once: lastSeen moved');
});

test('away: capped at 24 h, or 100% for 48 h with Idle Pro', () => {
  const c = fresh(), now = 1e12; open(c, ['trees1', 'jack1', 'carry']); c.S.stats.sold = 1;
  const base = c.save();
  c.touch(now); const r1 = c.offline(now + 72 * 3600e3);
  assert.strictEqual(r1.away, 86400);
  const d = fresh(); d.load(base); d.setPerks({ offline: true }); d.touch(now); const r2 = d.offline(now + 72 * 3600e3);
  assert.strictEqual(r2.away, 172800); near(r2.eff, 1);
  assert.ok(r2.paid > r1.paid * 3, 'twice the time at twice the rate');
});

test('away: a timed boost counts only for the time it had left', () => {
  const now = 1e12, a = fresh(); open(a, ['trees1', 'jack1', 'carry']); a.S.stats.sold = 1; const base = a.save();
  a.touch(now); const r0 = a.offline(now + 7200e3);
  const b = fresh(); b.load(base); b.addBoost('b', 2, 3600); b.touch(now); const r1 = b.offline(now + 7200e3);
  assert.ok(r1.paid > r0.paid * 1.3 && r1.paid < r0.paid * 1.7, 'about half the time doubled: ' + (r1.paid / r0.paid).toFixed(2));
  assert.ok(!b.S.boosts.b, 'the boost ran out while away');
});

// ---------------------------------------------------------------- saving
test('save and load: a round trip keeps everything', () => {
  const c = fresh(); bot(c, 400);
  c.addBoost('x', 2, 100); c.redeem('r1');
  const s1 = JSON.stringify(c.save()), d = fresh(); d.load(JSON.parse(s1));
  assert.strictEqual(JSON.stringify(d.save()), s1);
  assert.strictEqual(d.H.length, c.H.length, 'helpers come back from the pads');
});

test('save and load: junk and edited saves cannot break it', () => {
  [null, 'x', 5, [], {}, { cash: -5, run: NaN, legacy: 'a', p: { x: 999, z: 'q', stack: [['gold', 5], ['log', -1], ['log', 2]] }, pads: { pack: [99, 5], nope: [1, 1], trees1: ['a', 'b'] }, trees: [[9, 9, 9, 9], 'x'], sts: { saw: { inq: [1, 'a', -2, 3], out: null } }, boosts: { a: { t: -1, mult: 2 }, b: { t: 5, mult: 2 } }, redeemed: [1, 'ok'] }].forEach(o => {
    const c = fresh(); c.load(o);
    const s = c.S;
    assert.ok(s.cash >= 0 && isFinite(s.run) && Number.isInteger(s.legacy));
    assert.ok(c.walkable(s.p.x, s.p.z));
    s.p.stack.forEach(it => assert.ok(D.KINDS[it[0]] && it[1] > 0));
    assert.ok(c.padLv('pack') <= c.PAD.pack.max);
    run(c, 5); c.goal();
    assert.ok(isFinite(s.cash));
  });
  const c = fresh(); c.load({ p: { x: 999, z: 'q', stack: [['gold', 5], ['log', 2]] }, sts: { saw: { inq: [1, 'a', -2, 3] } }, boosts: { a: { t: -1, mult: 2 }, b: { t: 5, mult: 2 } }, redeemed: [1, 'ok'] });
  assert.deepStrictEqual(c.S.p.stack, [['log', 2]]); assert.deepStrictEqual(c.S.sts.saw.inq, [1, 3]);
  assert.deepStrictEqual(Object.keys(c.S.boosts), ['b']); assert.deepStrictEqual(c.S.redeemed, ['ok']);
});

test('Tycoon.store: heartwood:v2 with a backup when the main save is broken', () => {
  const mem = {}; global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const st = T.store('heartwood:v2', 1, make.migrate);
  const c = fresh(); c.S.cash = 5; st.save(c.save()); c.S.cash = 7; st.save(c.save());
  mem['heartwood:v2'] = '{broken';
  const o = st.load(); assert.strictEqual(o.cash, 5, 'the backup');
  const txt = st.exportText(c.save()); assert.strictEqual(st.importText(txt).cash, 7);
  assert.strictEqual(mem['heartwood:v1'], undefined, 'the old game is not touched');
  delete global.localStorage;
});

// ---------------------------------------------------------------- the shop's hooks and passes
test('passes: 2x Profits, Bigger Yards, Faster Crews, Golden Axe, Auto-Collect', () => {
  const c = fresh(), it = ['plank', 2];
  const v0 = c.saleValue(it), cap0 = c.stackCap(), saw0 = c.stRate('saw'), dmg0 = c.dmg(), hs0 = c.helperSpeed(), hc0 = c.helperCap();
  c.setPerks({ x2: true }); near(c.saleValue(it), v0 * 2);
  c.setPerks({ storage: true }); assert.strictEqual(c.stackCap(), cap0 * 2); assert.strictEqual(c.stOutCap('saw'), D.STATIONS.saw.outCap * 2); assert.strictEqual(c.helperCap(), hc0 * 2);
  c.setPerks({ speed: true }); near(c.stRate('saw'), saw0 * 1.5); near(c.helperSpeed(), hs0 * 1.5);
  c.setPerks({ tool: true }); near(c.dmg(), dmg0 * 2);
  c.setPerks({ auto: true }); c.S.counter = 50; run(c, 1); assert.strictEqual(c.S.counter, 0); near(c.S.cash, 50);
  // Auto-Collect also pulls an output pile to you from a few steps away
  c.S.sts.saw.out = [1, 1, 1]; put(c, D.STATIONS.saw.out[0], D.STATIONS.saw.out[1] + 3.5); run(c, 1);
  assert.strictEqual(c.S.p.stack.length, 3);
  c.setPerks({}); assert.ok(!c.perks.x2 && !c.perks.auto);
});

test('hooks: addBoost, cashFor, grant, skipTime, redeem', () => {
  const c = fresh();
  assert.ok(c.addBoost('b', 2, 60)); assert.ok(c.addBoost('b', 2, 60)); near(c.S.boosts.b.t, 120, 1e-9, 'same id extends');
  assert.ok(!c.addBoost('x', -1, 5) && !c.addBoost('x', 2, NaN) && !c.addBoost('x', Infinity, 5));
  near(c.paidMult(), 2); near(c.saleValue(['plank', 1]), 3 * 2);
  run(c, 121); assert.ok(!c.S.boosts.b, 'ran out');
  near(c.cashFor(60), 60 * 0.5, 1e-9, 'a fresh camp still gets something');
  c.S.life = 3000; near(c.cashFor(60), 60 * 1.5, 1e-9);
  const run0 = c.S.run; near(c.grant(500, 'cash15'), 500); near(c.S.cash, 500); assert.strictEqual(c.S.run, run0, 'grants never count toward Legacy');
  assert.strictEqual(c.grant(-5), 0); assert.strictEqual(c.grant(NaN), 0);
  let n = 0; assert.ok(c.redeem('a', () => n++)); assert.ok(!c.redeem('a', () => n++)); assert.strictEqual(n, 1);
  for (let i = 0; i < 250; i++) c.redeem('r' + i); assert.strictEqual(c.S.redeemed.length, 200);
  open(c, ['trees1', 'jack1', 'carry', 'cashier']); c.S.stats.sold = 1;
  const before = c.S.cash, r = c.skipTime(1800); assert.ok(r.paid > 0); near(r.eff, 1); near(c.S.cash - before, r.paid, 1e-9);
});

// ---------------------------------------------------------------- Legacy
test('Legacy: 10 points at $1M earned in a run, a fresh camp, +10% sales each', () => {
  const c = fresh(); bot(c, 200);
  c.S.run = 999999; assert.strictEqual(c.legacyGain(), 0);
  c.S.run = 1e6; assert.strictEqual(c.legacyGain(), 10);
  c.S.run = 4e6; assert.strictEqual(c.legacyGain(), 20);
  const v0 = fresh().saleValue(['plank', 1]); c.addBoost('k', 2, 999);
  const g = c.doLegacy();
  assert.strictEqual(g, 20); assert.strictEqual(c.S.legacy, 20); assert.strictEqual(c.S.prestiges, 1);
  assert.strictEqual(c.S.cash, 0); assert.strictEqual(c.S.run, 0); assert.deepStrictEqual(c.S.pads, {}); assert.strictEqual(c.H.length, 0);
  assert.ok(c.S.boosts.k, 'boosts stay'); assert.ok(c.S.life > 0, 'lifetime earnings stay');
  near(c.saleValue(['plank', 1]) / c.paidMult(), v0 * 3, 1e-9, 'Legacy 20 = +200%');
  assert.strictEqual(c.doLegacy(), false, 'nothing to gain right after');
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
