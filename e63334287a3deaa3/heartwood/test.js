// Idle Woodshop Tycoon economy tests: node e63334287a3deaa3/heartwood/test.js  (no browser, no packages)
// The pacing test walks a bot around the camp the way the arrow on the ground tells a player to, and checks how soon
// the first money, the first pad and the first helper come, and that later unlocks come more slowly.
'use strict';
const assert = require('assert');
const T = require('../tycoon.js');
const make = require('./js/core.js');
const D = require('./js/data.js');
require('../tycoon-jobs.js').now = () => new Date(2026, 11, 20, 12).getTime();   // today's jobs change with the date; a test must not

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

// the test player's hands for today's jobs: one step (where to walk) towards job j, on the same feet as the bot
function hands(c, j) {
  const P = c.S.p, d = c.jobs.def(j.i), cap = c.stackCap(), n = k => P.stack.filter(x => x[0] === k).length, h = c._h = c._h || {};
  const go = (x, z, stop) => { const w = steer(c, P.x, P.z, x, z), far = w[0] !== x || w[1] !== z, dx = w[0] - P.x, dz = w[1] - P.z, m = Math.hypot(dx, dz); if (!far && m <= (stop || 0.5)) return { mx: 0, mz: 0 }; const k = !far && m < 1 ? 1 : 1 / (m || 1); return { mx: dx * k, mz: dz * k }; };
  const at = p => go(p[0], p[1]), saw = D.STATIONS.saw, shop = D.STATIONS.shop, sell = D.MARKET.sell, need = k => !(j.s && j.s[k] >= (d.per || 1));
  if (h.job !== j.i) { h.job = j.i; h.to = ''; }
  if (j.i === 'race') {   // round the ring of areas, one tree in each
    const ring = ['meadow', 'hills', 'ember', 'redwoods', 'frost', 'forest'].filter(a => D.TREES.some((t, i) => t.a === a && c.treeOn(i) && Math.ceil(D.SPECIES[t.sp].hp / c.dmg()) * c.swingTime() <= 6)); if (h.k == null || !h.ring) { h.k = 0; h.ring = 1; }
    if (n('log') > cap - 7 || h.drop) { h.drop = n('log') > 0; h.k = 0; h.at = null; return at(saw.in); }
    if (h.at != null && c.S.trees[h.at].st !== 0) { if (h.mine === h.at) h.k = (h.k + 1) % ring.length; h.at = null; }
    if (h.at == null) { let bd = 1e9; D.TREES.forEach((t, i) => { if (t.a !== ring[h.k] || !c.treeOn(i) || c.S.trees[i].st !== 0) return; const m = Math.hypot(t.x - P.x, t.z - P.z) / c.moveSpeed() + Math.ceil(D.SPECIES[t.sp].hp / c.dmg()) * c.swingTime(); if (m < bd) { bd = m; h.at = i; } }); if (h.at == null) return { mx: 0, mz: 0 }; }
    const t = D.TREES[h.at], dx = P.x - t.x, dz = P.z - t.z, m = Math.hypot(dx, dz) || 1, r = D.SPECIES[t.sp].r + 0.7; return go(t.x + dx / m * r, t.z + dz / m * r, 0.3);
  }
  if (/plank|own|serve/.test(d.on)) {   // fetch, then carry; whatever else is in the arms goes where it belongs first
    const kind = j.i === 'furn' || (j.i !== 'planks' && c.stOpen('shop')) ? 'furn' : 'plank', from = kind === 'furn' ? shop : saw, to = d.on === 'plank' ? shop.in : sell;
    if (h.to === 'to' && !n(kind)) h.to = ''; if (n('log')) return at(saw.in); if (n('plank') && kind === 'furn') return at(shop.in); if (n('furn') && d.on === 'plank') return at(sell);
    if (n(kind) >= Math.min(cap, 24)) h.to = 'to'; else if (n(kind) && !c.S.sts[from === shop ? 'shop' : 'saw'].out.length) { h.w = (h.w || 0) + 0.1; if (h.w > 6) { h.w = 0; h.to = 'to'; } }
    return at(h.to ? to : from.out);
  }
  if (n('plank')) return c.stOpen('shop') ? at(shop.in) : at(sell); if (n('furn')) return at(sell);
  if (h.to && !n('log')) h.to = ''; if (P.stack.length >= cap || (/^logs/.test(j.i) && n('log') >= j.g - j.n)) h.to = 'saw'; if (h.to) return at(saw.in);
  let best = null, bd = 1e9; const free = sp => Math.ceil(D.SPECIES[sp].hp / c.dmg()) * c.swingTime();
  D.TREES.forEach((t, i) => { const tr = c.S.trees[i]; if (!c.treeOn(i) || free(t.sp) > 12) return; if (j.a && t.sp !== j.a) return; if (j.i === 'kinds' && !need(t.sp)) return; if (j.i === 'tour' && !need(t.a)) return;
    const logs = tr.st === 1 && tr.left > 0 && tr.t <= 0; if (tr.st !== 0 && !logs) return; const m = Math.hypot(t.x - P.x, t.z - P.z) / c.moveSpeed() + (d.g === 'haul' ? (logs ? 0 : free(t.sp)) : logs ? 3 : 0); if (m < bd) { bd = m; best = t; } });
  if (!best) return { mx: 0, mz: 0 };
  const dx = P.x - best.x, dz = P.z - best.z, m = Math.hypot(dx, dz) || 1, r = D.SPECIES[best.sp].r + 0.7; return go(best.x + dx / m * r, best.z + dz / m * r, 0.3);
}

function doJob(c, j, secs) { let t = 0; while (t < secs && !j.d) { c.step(0.1, hands(c, j)); c.ev.forEach(e => { if (e.e === 'fell' && e.by === -1) c._h.mine = e.tree; }); c.ev.length = 0; t += 0.1; } return t; }

// the test player's hands for the treehouse: one step (where to walk) towards the piece being built, out of logs from the woods in `only` (any)
function houseHands(c, only) {
  const P = c.S.p, h = c._b = c._b || {}, now = c.house.now(), n = k => P.stack.filter(x => x[0] === k).length, D2 = D.HOUSE;
  const go = (x, z, stop) => { const w = steer(c, P.x, P.z, x, z), far = w[0] !== x || w[1] !== z, dx = w[0] - P.x, dz = w[1] - P.z, m = Math.hypot(dx, dz); if (!far && m <= stop) return { mx: 0, mz: 0 }; const k = !far && m < 1 ? 1 : 1 / (m || 1); return { mx: dx * k, mz: dz * k }; };
  if (!now) return null; const q = c.house.spot(); if (q) return go(q[0], q[1], 0.5);
  if (n('plank')) return c.stOpen('shop') ? go(D.STATIONS.shop.in[0], D.STATIONS.shop.in[1], 0.5) : go(D.MARKET.sell[0], D.MARKET.sell[1], 0.5); if (n('furn')) return go(D.MARKET.sell[0], D.MARKET.sell[1], 0.5);
  if (h.to && !n('log')) h.to = 0; if (P.stack.length >= c.stackCap() || n('log') >= now.of - now.got) h.to = 1; if (h.to) return go(D2.drop[0], D2.drop[1], 0.5);
  let best = null, bd = 1e9; D.TREES.forEach((t, i) => { const tr = c.S.trees[i], hits = Math.ceil(D.SPECIES[t.sp].hp / c.dmg()) * c.swingTime(); if (!c.treeOn(i) || hits > 6 || (only && only.indexOf(t.sp) < 0)) return;
    const logs = tr.st === 1 && tr.left > 0 && tr.t <= 0; if (tr.st !== 0 && !logs) return; const m = Math.hypot(t.x - P.x, t.z - P.z) / c.moveSpeed() + (logs ? 0 : hits) + 0.5 * Math.hypot(t.x - D2.drop[0], t.z - D2.drop[1]) / c.moveSpeed(); if (m < bd) { bd = m; best = t; } });
  if (!best) return { mx: 0, mz: 0 };
  const dx = P.x - best.x, dz = P.z - best.z, m = Math.hypot(dx, dz) || 1, r = D.SPECIES[best.sp].r + 0.7; return go(best.x + dx / m * r, best.z + dz / m * r, 0.3);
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
  assert.ok(!c.walkable(0, -12.2) && c.walkable(0, -11), 'the redwoods are fenced off, the meadow reaches z -12');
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

test('logs into the sawmill come out as planks; customers at the counter buy them; the cash zone banks it', () => {
  const c = fresh(), sd = D.STATIONS.saw; c.S.tut = 1; // as if the first tree was just chopped
  for (let i = 0; i < 4; i++) c.S.p.stack.push(['log', 1]);
  put(c, sd.in[0], sd.in[1]); run(c, 1);
  assert.strictEqual(c.S.p.stack.length, 0); assert.strictEqual(c.S.sts.saw.inq.length + c.S.sts.saw.out.length, 4);
  run(c, 4 / c.stRate('saw') + 0.3);
  assert.strictEqual(c.S.sts.saw.out.length, 4);
  put(c, sd.out[0], sd.out[1]); run(c, 1);
  assert.deepStrictEqual(c.S.p.stack.map(i => i[0]), ['plank', 'plank', 'plank', 'plank']);
  // two customers are waiting from the start; serving takes a moment each
  assert.ok(c.C.length >= 2 && c.C[0].ok, 'customers in line');
  put(c, D.MARKET.sell[0], D.MARKET.sell[1]); run(c, c.serveTime(-1) * 0.6);
  assert.strictEqual(c.S.p.stack.length, 4, 'not instant'); assert.strictEqual(c.S.counter, 0);
  run(c, c.serveTime(-1) * 2 + 0.3);
  const sold = 4 - c.S.p.stack.length; assert.ok(sold >= 3, 'sold ' + sold);
  near(c.S.counter, sold * 1 * D.KINDS.plank.mult, 1e-9, 'counter'); assert.strictEqual(c.S.cash, 0);
  put(c, D.MARKET.cash[0], D.MARKET.cash[1]); run(c, 0.3);
  near(c.S.cash, sold * 3); assert.strictEqual(c.S.counter, 0); assert.strictEqual(c.S.tut, 5, 'the tutorial followed along');
  near(c.S.run, sold * 3); near(c.S.life, sold * 3);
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
  c.S.stats.sold = 1; assert.deepStrictEqual(c.visiblePads().map(p => p.id).sort(), ['pack', 'till', 'trees1']);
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
  assert.ok(c.S.mk.stock.length > 0, 'the carrier stocked the counter: ' + c.S.mk.stock.length);
  assert.strictEqual(c.S.counter, 0, 'nobody served yet'); assert.strictEqual(c.C.length, c.lineMax(), 'the line filled up');
  open(c, ['cashier']); run(c, 30);
  assert.ok(c.S.stats.served > 3, 'the cashier served the line: ' + c.S.stats.served); assert.ok(c.S.cash > 0, 'and banked it');
  assert.deepStrictEqual(c.H.map(h => h.role).sort(), ['carry', 'cashier', 'jack']);
});

test('with the workshop, carriers feed it planks and sell the furniture', () => {
  const c = fresh(); c.S.stats.sold = 1; open(c, ['trees1', 'jack1', 'carry', 'forest', 'workshop', 'cashier']);
  c.S.pads.jack1.lv = 2; c.S.pads.carry.lv = 2; c.load(c.save());
  put(c, 0, 11);
  let furn = 0; for (let i = 0; i < 1800; i++) { c.step(0.1, null); c.ev.forEach(e => { if (e.e === 'sell' && e.k === 'furn') furn++; }); c.ev.length = 0; }
  assert.ok(furn > 5, 'furniture sold: ' + furn);
});

// ---------------------------------------------------------------- the counter: a line of customers
test('customers arrive at a steady rate up to a longest line; Bigger sign and Advertising bring more, and bigger orders', () => {
  const c = fresh(); put(c, -2, 11);
  assert.strictEqual(c.C.length, D.SHOP.start);
  run(c, c.arriveEvery() * 1.5); assert.strictEqual(c.C.length, D.SHOP.start + 1, 'one more after one interval');
  run(c, 120); assert.strictEqual(c.C.length, D.SHOP.line, 'the line stops at its longest: ' + c.C.length);
  c.C.forEach((cu, i) => { near(cu.x, D.SHOP.slots[i][0]); near(cu.z, D.SHOP.slots[i][1]); assert.ok(cu.ok); assert.strictEqual(cu.k, 'plank'); assert.ok(cu.q >= D.SHOP.plank[0] && cu.q <= D.SHOP.plank[1]); });
  const e0 = c.arriveEvery(), l0 = c.lineMax();
  open(c, ['trees1', 'jack1', 'carry', 'sign']); assert.strictEqual(c.lineMax(), l0 + 1); assert.ok(c.arriveEvery() < e0);
  open(c, ['forest', 'workshop', 'ads']); assert.ok(c.lineMax() > l0 + 1, 'a bigger camp, a longer line'); assert.ok(c.lineMax() <= D.SHOP.lineMax);
  run(c, 400); assert.ok(c.C.some(cu => cu.k === 'furn'), 'furniture buyers once the workshop is open');
  assert.ok(Math.max(...c.C.filter(cu => cu.k === 'plank').map(cu => cu.q)) > D.SHOP.plank[1], 'bigger orders in a bigger camp');
});

test('serving: one customer at a time, only while you stand on the spot; they wait for what they want', () => {
  const c = fresh(); put(c, -2, 11); run(c, 60);
  const n0 = c.C.length, want = c.C[0].q;
  for (let i = 0; i < 20; i++) c.S.p.stack.push(['plank', 1]);
  put(c, D.MARKET.sell[0], D.MARKET.sell[1]);
  let served = []; for (let i = 0; i < Math.round(c.serveTime(-1) * 10 * 4.2); i++) { c.step(0.1, null); c.ev.forEach(e => { if (e.e === 'served') served.push([e, c.S.playTime]); }); c.ev.length = 0; }
  assert.strictEqual(served.length, 3, 'three served in 4.2 serving times (the next steps up in between): ' + served.length);
  assert.strictEqual(served[0][0].n, want, 'the first bought exactly their order');
  assert.ok(served[1][1] - served[0][1] >= c.serveTime(-1) - 0.11, 'one at a time');
  assert.strictEqual(c.S.stats.served, 3);
  // stepping off pauses
  const left = c.S.p.stack.length, sv = c.S.mk.sv; put(c, -2, 11); run(c, 5);
  assert.strictEqual(c.S.p.stack.length, left); near(c.S.mk.sv, sv);
  // nothing they want: they wait; sell the stack empty and the front one waits
  c.S.p.stack.length = 0; put(c, D.MARKET.sell[0], D.MARKET.sell[1]); run(c, 3);
  const st = c.shopNeed(); assert.ok(st && st.have === 0, 'nothing to give'); assert.ok(c.C.length > 0);
  const before = c.S.stats.served; run(c, 3); assert.strictEqual(c.S.stats.served, before, 'they wait');
  // the stock shelf counts too
  c.S.mk.stock.push(['plank', 2], ['plank', 2], ['plank', 2], ['plank', 2], ['plank', 2], ['plank', 2], ['plank', 2]); run(c, c.serveTime(-1) + 0.2);
  assert.strictEqual(c.S.stats.served, before + 1, 'served from the stock');
  // Serving speed makes it quicker
  const t0 = c.serveTime(-1); open(c, ['till']); assert.ok(c.serveTime(-1) < t0);
});

test('the cashier serves the line for you, slower than you, faster with upgrades; carriers stock the counter', () => {
  const c = fresh(); c.S.stats.sold = 1; open(c, ['trees1', 'jack1', 'carry', 'forest', 'cashier']); put(c, -2, 11);
  assert.ok(c.serveTime(c.H.findIndex(h => h.role === 'cashier')) > c.serveTime(-1), 'the cashier starts slower than you');
  const ci = c.H.findIndex(h => h.role === 'cashier'), t0 = c.serveTime(ci);
  for (let i = 0; i < 30; i++) c.S.mk.stock.push(['plank', 1]);
  run(c, 20);
  assert.ok(c.S.stats.served >= 3, 'served by the cashier: ' + c.S.stats.served);
  assert.ok(c.S.cash > 0 && c.S.counter < 1e-9 + c.S.counter, 'banked');
  open(c, ['till', 'crew']); assert.ok(c.serveTime(ci) < t0 * 0.85, 'Serving speed and Crew training speed them up');
  // a full stock shelf makes carriers wait
  c.S.mk.stock.length = 0; for (let i = 0; i < c.stockCap(); i++) c.S.mk.stock.push(['plank', 1]);
  c.H.forEach((h, i) => { if (h.role === 'cashier') { h.slack = 999; h.mode = 'nap'; } });
  run(c, 60); assert.strictEqual(c.S.mk.stock.length, c.stockCap(), 'no room on the shelf');
});

test('away: the crew sells before there is a cashier, then the cashier does, at the line\'s pace; capped at 3 h', () => {
  const now = 1e12, a = fresh(); a.S.stats.sold = 1; open(a, ['trees1', 'jack1', 'carry']); put(a, -2, 11); run(a, 30);
  a.S.p.stack = [['plank', 1], ['plank', 1]]; const early = a.save();
  a.touch(now); const ra = a.offline(now + 3600e3);
  assert.ok(ra.paid > 0, 'a lumberjack and a carrier earn while you are away'); near(ra.eff, 0.5);
  assert.strictEqual(a.S.p.stack.length, 2, 'the planks on your own back are not sold for you');
  const pro = fresh(); pro.load(early); pro.setPerks({ auto: true, offline: true }); pro.touch(now); const rp = pro.offline(now + 3600e3);
  near(rp.eff, 1); near(rp.paid / ra.paid, 2 * D.PERK.tip, 0.15, 'Idle Pro pays it at 100%, and Auto-Collect brings its tips');
  for (const one of [['trees1', 'jack1'], ['trees1', 'carry'], []]) { const n = fresh(); n.S.stats.sold = 1; open(n, one); n.touch(now); assert.strictEqual(n.offline(now + 3600e3).paid, 0, 'nobody to cut, or to carry: nothing sold (' + one + ')'); }
  const b = fresh(); b.S.stats.sold = 1; open(b, ['trees1', 'jack1', 'carry', 'forest', 'cashier']); put(b, -2, 11); run(b, 30);
  const base = b.save(); b.touch(now); const r1 = b.offline(now + 3600e3);
  assert.ok(r1.paid > 0, 'the cashier sold while away');
  const d = fresh(); d.load(base); d.touch(now); const r2 = d.offline(now + 2 * 3600e3);
  near(r2.paid / r1.paid, 2, 0.15, 'twice the time, about twice the pay');
  const e = fresh(); e.load(base); e.touch(now); const r3 = e.offline(now + 10 * 3600e3);
  assert.strictEqual(r3.away, 3 * 3600); near(r3.paid / r1.paid, 3, 0.15, 'capped at 3 h');
  // the line's pace caps it: no more than one order per arrival
  const most = 3600 / b.arriveEvery() * D.SHOP.plank[1] * b.orderMax() * 3 * b.priceMult() * 0.5;
  assert.ok(r1.paid <= most * 1.01, 'no more than the line can buy: ' + r1.paid + ' vs ' + most);
});

test('the line saves and loads as the same people wanting the same things', () => {
  const c = fresh(); put(c, -2, 11); run(c, 30);
  const s1 = JSON.stringify(c.save()), d = fresh(); d.load(JSON.parse(s1));
  assert.deepStrictEqual(d.C.map(x => [x.id, x.k, x.q]), c.C.map(x => [x.id, x.k, x.q]));
  assert.strictEqual(JSON.stringify(d.save()), s1);
});

// ---------------------------------------------------------------- woods
test('woods: each sells for about 4-6x the last, takes more hits and longer at the saw; an item\'s wood comes from its value', () => {
  for (let i = 1; i < D.WOODS.length; i++) {
    const a = D.SPECIES[D.WOODS[i - 1]], b = D.SPECIES[D.WOODS[i]];
    assert.ok(b.v / a.v >= 4 && b.v / a.v <= 6.7, D.WOODS[i] + ' value step ' + (b.v / a.v));
    assert.ok(b.hp > a.hp && b.saw > a.saw, D.WOODS[i] + ' is harder');
    assert.ok(a.plank !== b.plank && a.bark !== b.bark, 'its own colours');
  }
  const c = fresh();
  D.WOODS.forEach(w => { const v = D.SPECIES[w].v; assert.strictEqual(c.spOf(v), w); assert.strictEqual(c.spOf(v * 1.5), w); assert.strictEqual(c.spOf(v * 2.25), w, 'two operators still the same wood'); });
  // an oak plank takes 1.2x as long at the saw as a pine one
  const sd = D.STATIONS.saw; c.S.sts.saw.inq.push(1, 1, 1, 1, 1); run(c, 5 / c.stRate('saw') + 0.05); const pine = c.S.sts.saw.out.length;
  const d = fresh(); d.S.sts.saw.inq.push(5, 5, 5, 5, 5); run(d, 5 / d.stRate('saw') + 0.05); const oak = d.S.sts.saw.out.length;
  assert.strictEqual(pine, 5); assert.ok(oak < 5, 'oak is slower: ' + oak); void sd;
});

test('woods: cherry and golden trees are planted with their pads; the Axe matters more for hard wood', () => {
  const c = fresh(); c.S.stats.sold = 1;
  const cherry = D.TREES.map((t, i) => i).filter(i => D.TREES[i].sp === 'cherry'), gold = D.TREES.map((t, i) => i).filter(i => D.TREES[i].sp === 'golden');
  assert.ok(cherry.length >= 3 && gold.length >= 1);
  open(c, ['trees1', 'jack1', 'forest', 'workshop', 'hills']); assert.ok(!c.treeOn(cherry[0]));
  assert.ok(c.padVisible(c.PAD.cherry));
  open(c, ['cherry']); assert.ok(cherry.every(i => c.treeOn(i)));
  assert.ok(!c.padVisible(c.PAD.golden)); open(c, ['redwoods']); assert.ok(c.padVisible(c.PAD.golden)); open(c, ['golden']); assert.ok(gold.every(i => c.treeOn(i)));
  const hits = sp => Math.ceil(D.SPECIES[sp].hp / c.dmg());
  assert.ok(hits('cherry') >= 10 * hits('pine'), 'cherry needs many more hits');
  c.S.pads.axe = { lv: 8, paid: 0 }; assert.ok(hits('cherry') <= 3 * hits('pine') + 1, 'a good axe makes it quick');
});

test('woods: customers ask for a wood they can see growing, pay its price, and settle for another wood after a moment', () => {
  const c = fresh(); c.S.stats.sold = 1; open(c, ['trees1', 'jack1', 'forest']); put(c, -2, 11); run(c, 240);
  const woods = new Set(c.C.map(x => x.sp)); assert.ok([...woods].every(w => w === 'pine' || w === 'oak'), [...woods].join());
  let f = c.C[0]; const want = f.sp;
  for (let i = 0; i < 30; i++) c.S.p.stack.push(['plank', D.SPECIES[want].v]);
  put(c, D.MARKET.sell[0], D.MARKET.sell[1]); const r0 = c.S.counter; run(c, c.serveTime(-1) + 0.2);
  near(c.S.counter - r0, f.q * D.SPECIES[want].v * 3 * c.priceMult() * c.paidMult(), 1e-6, 'paid for ' + want);
  // now only the other wood on hand: the next one waits, then settles
  c.S.p.stack.length = 0; const other = want === 'oak' ? 'pine' : 'oak';
  run(c, 1); f = c.C[0];
  if (f.sp !== other) {
    for (let i = 0; i < 30; i++) c.S.p.stack.push(['plank', D.SPECIES[other].v]);
    const n0 = c.S.stats.served; run(c, 2); assert.strictEqual(c.S.stats.served, n0, 'waits for ' + f.sp);
    run(c, D.SHOP.woodWait + c.serveTime(-1) + 0.5); assert.ok(c.S.stats.served > n0, 'settles for ' + other);
  }
});

// ---------------------------------------------------------------- helpers and slacking
function slackSecs(c, secs) { let n = 0, sl = 0, brk = 0; for (let i = 0, k = Math.round(secs / 0.1); i < k; i++) { c.step(0.1, null); c.ev.forEach(e => { if (e.e === 'slack') { n++; if (e.mode === 'break') brk++; } }); c.ev.length = 0; c.H.forEach(h => { if (c.slacking(h) && h.mode !== 'break') sl += 0.1; }); } return { n, sl, brk }; }

test('helpers run the whole chain with nobody at the controls: chop, saw, carry, sell, bank', () => {
  const c = fresh(); c.S.stats.sold = 1; open(c, ['trees1', 'jack1', 'carry', 'cashier', 'sawyer']);
  put(c, -2, 11); const x0 = c.S.p.x, z0 = c.S.p.z;
  run(c, 600);
  assert.strictEqual(c.S.p.x, x0); assert.strictEqual(c.S.p.z, z0);
  assert.ok(c.S.cash > 200, 'the camp earned on its own: ' + c.S.cash);
  assert.deepStrictEqual(c.H.map(h => h.role).sort(), ['carry', 'cashier', 'jack', 'op']);
  // the sawyer stands at the saw, which then runs faster
  const op = c.H.find(h => h.role === 'op'); assert.ok(op.at || c.slacking(op), 'the sawyer is at the machine');
  if (c.opWorking('saw')) near(c.stRate('saw') / fresh().stRate('saw'), D.OP.speed, 1e-9);
});

test('slacking: work stops, walking next to them wakes them with a short ×2 burst, or it ends by itself', () => {
  const c = fresh(); c.S.stats.sold = 1; open(c, ['trees1', 'jack1', 'carry']);
  put(c, -2, 11); run(c, 5);
  const ci = c.H.findIndex(h => h.role === 'carry'), h = c.H[ci];
  assert.ok(c.slackNow(ci)); c.step(0.1, null); c.ev.length = 0;
  assert.ok(c.slacking(h), 'slacking'); assert.ok(/^(nap|phone)$/.test(c.helperStatus(h)), c.helperStatus(h));
  const x = h.x, z = h.z, carry = JSON.stringify(h.carry); run(c, 10);
  assert.strictEqual(h.x, x); assert.strictEqual(h.z, z); assert.strictEqual(JSON.stringify(h.carry), carry, 'no work while slacking');
  assert.deepStrictEqual(c.slackers(), [ci]);
  // the arrow points at them
  const g = c.goal(); assert.strictEqual(g.kind, 'wake'); assert.strictEqual(g.h, ci);
  put(c, h.x + 1, h.z); c.step(0.1, null);
  const w = c.ev.find(e => e.e === 'wake'); c.ev.length = 0;
  assert.ok(w && w.by === 'you' && w.h === ci, 'woken by you');
  assert.ok(!c.slacking(h) && h.burst > 0, 'back to work with a burst'); assert.strictEqual(c.S.stats.woken, 1);
  // the burst doubles their speed for a few seconds
  const sp = [], step = () => { const a = [h.x, h.z]; c.step(0.1, null); c.ev.length = 0; return Math.hypot(h.x - a[0], h.z - a[1]); };
  put(c, -2, 11); for (let i = 0; i < 20; i++) sp.push(step());
  run(c, D.SLACK.burst); assert.strictEqual(h.burst, 0, 'the burst runs out');
  assert.ok(Math.max(...sp) > c.helperSpeed() * 0.1 * 1.6, 'faster during the burst: ' + Math.max(...sp).toFixed(3));
  // left alone, a slack ends after D.SLACK.dur
  c.slackNow(ci); c.step(0.1, null); c.ev.length = 0; assert.ok(c.slacking(h));
  let ended = false; for (let i = 0; i < D.SLACK.dur * 10 + 5; i++) { c.step(0.1, null); if (c.ev.some(e => e.e === 'slackEnd')) ended = true; c.ev.length = 0; }
  assert.ok(ended && !c.slacking(h), 'the slack ran out by itself');
});

test('slacking comes every 1–2 minutes; the Coffee stand makes it rarer and some are bench breaks; Faster Crews halves it', () => {
  const base = fresh(); base.S.stats.sold = 1; open(base, ['trees1', 'jack1', 'carry', 'cashier']); put(base, -2, 11);
  const plain = fresh(); plain.load(base.save()); put(plain, -2, 11); const a = slackSecs(plain, 1800);
  // 3 helpers, each every 90–180 s (1–2 min × 3/2 for a crew of 3, plus 20 s of slacking): about 20–40 in half an hour
  assert.ok(a.n >= 18 && a.n <= 42, 'slacks in 30 min: ' + a.n); assert.strictEqual(a.brk, 0);
  const cof = fresh(); cof.load(base.save()); cof.S.pads.coffee = { lv: 1, paid: 0 }; cof.load(cof.save()); put(cof, -2, 11); const b = slackSecs(cof, 1800);
  assert.ok(b.n < a.n * 0.7, 'rarer with coffee: ' + b.n + ' vs ' + a.n); assert.ok(b.brk > 0, 'some proper breaks: ' + b.brk);
  assert.ok(b.sl < a.sl * 0.5, 'far less time lost: ' + b.sl.toFixed(0) + ' s vs ' + a.sl.toFixed(0) + ' s');
  const sp = fresh(); sp.load(base.save()); sp.setPerks({ speed: true }); put(sp, -2, 11); const d = slackSecs(sp, 1800);
  assert.ok(d.n < a.n * 0.75, 'Faster Crews: half as often: ' + d.n + ' vs ' + a.n);
  // a break sends them to the bench and ends on its own
  const br = fresh(); br.load(cof.save()); put(br, -2, 11); let ends = 0, sat = false;
  for (let i = 0; i < 6000 && !ends; i++) { br.step(0.1, null); br.H.forEach(h => { if (h.mode === 'break' && h.bench) sat = true; }); br.ev.forEach(e => { if (e.e === 'breakEnd') ends++; }); br.ev.length = 0; }
  assert.ok(sat && ends > 0, 'sat on the bench and got back to work');
});

test('the foreman walks over and wakes slackers', () => {
  const c = fresh(); c.S.stats.sold = 1; open(c, ['trees1', 'jack1', 'carry', 'cashier', 'forest', 'workshop', 'foreman']); put(c, -2, 11);
  const ci = c.H.findIndex(h => h.role === 'carry'); assert.ok(c.H.some(h => h.role === 'boss'));
  c.slackNow(ci); c.step(0.1, null); c.ev.length = 0; assert.ok(c.slacking(c.H[ci]));
  let by = null; for (let i = 0; i < 300 && !by; i++) { c.step(0.1, null); c.ev.forEach(e => { if (e.e === 'wake' && e.h === ci) by = e.by; }); c.ev.length = 0; }
  assert.strictEqual(by, 'boss', 'woken by the foreman');
  // the foreman never slacks, and with one the camp loses far less time
  const a = fresh(); a.S.stats.sold = 1; open(a, ['trees1', 'jack1', 'carry', 'cashier', 'forest', 'workshop']); put(a, -2, 11);
  const b = fresh(); b.load(c.save()); put(b, -2, 11);
  const ra = slackSecs(a, 1200), rb = slackSecs(b, 1200);
  assert.ok(rb.sl < ra.sl * 0.5, 'slacking time with a foreman: ' + rb.sl.toFixed(0) + ' s vs ' + ra.sl.toFixed(0) + ' s');
  assert.ok(!b.H.some(h => h.role === 'boss' && c.slacking(h)));
});

test('slacking never touches away pay or Skip time', () => {
  const now = 1e12, a = fresh(); a.S.stats.sold = 1; open(a, ['trees1', 'jack1', 'carry', 'cashier', 'sawyer']); put(a, -2, 11); run(a, 30);
  const base = a.save();
  const calm = fresh(); calm.load(base); calm.touch(now); const r0 = calm.offline(now + 2 * 3600e3);
  const lazy = fresh(); lazy.load(base); lazy.H.forEach((h, i) => lazy.slackNow(i)); lazy.step(0.1, null); lazy.ev.length = 0;
  assert.ok(lazy.slackers().length >= 3, 'everyone slacking');
  lazy.load(base); lazy.H.forEach((h, i) => { h.slack = 999; h.mode = 'nap'; }); lazy.touch(now); const r1 = lazy.offline(now + 2 * 3600e3);
  assert.strictEqual(r1.paid, r0.paid, 'the same pay with everyone asleep');
  const s0 = fresh(); s0.load(base); const k0 = s0.skipTime(3600);
  const s1 = fresh(); s1.load(base); s1.H.forEach(h => { h.slack = 999; h.mode = 'phone'; }); const k1 = s1.skipTime(3600);
  assert.strictEqual(k1.paid, k0.paid, 'Skip time pays the same'); near(k0.eff, 1);
});

test('every helper and helper upgrade is bought, with climbing prices; the Crew panel buys at the pad price', () => {
  const c = fresh();
  D.PADS.filter(p => c.HIRE[p.kind] || /^(crew|bags|coffee)$/.test(p.id)).forEach(p => {
    let last = 0;
    for (let lv = 0; lv < (p.max || 1); lv++) { c.S.pads[p.id] = { lv, paid: 0 }; const k = c.padCost(p.id); assert.ok(k > last && isFinite(k), p.id + ' lv ' + lv + ': ' + k); last = k; }
  });
  assert.strictEqual(fresh().H.length, 0, 'no free helpers in a new camp');
  const d = fresh(); d.S.stats.sold = 1; open(d, ['trees1']);
  assert.strictEqual(d.buyPad('jack1'), false, 'no money, no hire'); assert.strictEqual(d.H.length, 0);
  d.S.cash = 1000; const cost = d.padLeft('jack1');
  assert.ok(d.buyPad('jack1')); near(d.S.cash, 1000 - cost); assert.strictEqual(d.H.length, 1); assert.strictEqual(d.padLv('jack1'), 1);
  assert.strictEqual(d.buyPad('redwoods'), false, 'a hidden pad cannot be bought');
});

test('an older save (no tips, no stats.woken, old pad levels) loads with the new fields', () => {
  const c = fresh(); bot(c, 300); const o = JSON.parse(JSON.stringify(c.save()));
  delete o.tips; delete o.stats.woken; o.pads.jack1 = [9, 0];
  const d = fresh(); assert.ok(d.load(o));
  assert.strictEqual(d.S.tips, 0); assert.strictEqual(d.S.stats.woken, 0); assert.strictEqual(d.padLv('jack1'), 3 + D.EXTRA, 'clamped to the max with every Extra Hands pass');
  assert.ok(!d.padVisible(d.PAD.jack1), 'and nothing more to hire');
  const s1 = JSON.stringify(d.save()), e = fresh(); e.load(JSON.parse(s1)); assert.strictEqual(JSON.stringify(e.save()), s1);
});

// ---------------------------------------------------------------- pacing
test('pacing (100 min): money in seconds, a pad in under 40 s, a helper in under 150 s, then slower', () => {
  const c = fresh(), first = {}, hires = [], secs = [], woods = {};
  bot(c, 6000, (e, t) => {
    if (e.e === 'bank' && first.money == null) first.money = t;
    if (e.e === 'unlock') { if (first.pad == null) first.pad = t; if (first.helper == null && /^(jack|carry)/.test(e.pad)) first.helper = t; }
    if (e.e === 'unlock' && e.pad === 'forest') first.forest = t;
    if (e.e === 'unlock' && e.pad === 'workshop') first.workshop = t;
    if (e.e === 'unlock' && e.pad === 'hills') first.hills = t;
    if (e.e === 'hire') hires.push([t, e.role]);
    if (e.e === 'take' && e.tree != null && woods[D.TREES[e.tree].sp] == null) woods[D.TREES[e.tree].sp] = t;
    if (first.run50 == null && t >= 3000) first.run50 = c.S.run;
    if (e.e === 'unlock' && c.HIRE[c.PAD[e.pad].kind]) { const p = c.PAD[e.pad]; secs.push(Math.ceil(p.c * Math.pow(p.g || 1, c.padLv(p.id) - 1)) / Math.max(0.5, c.income())); }
  });
  // every helper is a purchase, and the gaps between them grow
  console.log('     helpers bought at ' + hires.map(h => (h[0] / 60).toFixed(1) + 'm ' + h[1]).join(', '));
  const gaps = hires.slice(1).map((h, i) => h[0] - hires[i][0]);
  console.log('     gaps (s) ' + gaps.map(g => g.toFixed(0)).join(' ') + '; each hire costs this many seconds of income: ' + secs.map(x => x.toFixed(0)).join(' '));
  assert.ok(hires.length >= 10, 'helpers hired in 100 min: ' + hires.length);
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  const h1 = hires.filter(h => h[0] < 3000).length, h2 = hires.length - h1;
  assert.ok(h2 < h1 * 0.75, 'later hires come more slowly: ' + h1 + ' in the first 50 min, ' + h2 + ' in the next 50');
  assert.ok(avg(gaps.slice(-5)) > avg(gaps.slice(0, 5)), 'the gaps between hires grow');

  console.log('     first money ' + first.money.toFixed(1) + ' s, first pad ' + first.pad.toFixed(1) + ' s, first helper ' + first.helper.toFixed(1) + ' s, forest ' + (first.forest / 60).toFixed(1) + ' min, workshop ' + (first.workshop / 60).toFixed(1) + ' min, hills ' + (first.hills / 60).toFixed(1) + ' min');
  console.log('     woods reached: ' + D.WOODS.filter(w => woods[w] != null).map(w => w + ' ' + (woods[w] / 60).toFixed(1) + 'm').join(', '));
  assert.ok(woods.oak != null && woods.maple != null, 'oak and maple within 100 minutes');
  assert.ok(woods.maple - woods.oak > woods.oak, 'each new wood takes longer to reach than the last');
  if (woods.cherry != null) assert.ok(woods.cherry - woods.maple > (woods.maple - woods.oak) * 0.8, 'cherry comes later still');
  assert.ok(first.money < 20, 'first money ' + first.money);
  assert.ok(first.pad < 40, 'first pad ' + first.pad);
  assert.ok(first.helper < 150, 'first helper ' + first.helper);
  assert.ok(first.forest < 9 * 60 && first.workshop < 16 * 60 && first.hills < 30 * 60, 'the big unlocks come within the first half hour');
  assert.ok(woods.cherry != null && woods.cherry < 90 * 60 && woods.golden == null, 'cherry in one sitting, but the far woods take new camps (Legacy): the whole valley is about two weeks of short visits');
  // the gaps between big unlocks grow: the start is quick and then it slows down
  const early = first.helper - first.pad, late = first.hills - first.workshop;
  assert.ok(late > early * 3, 'later unlocks take longer: ' + early.toFixed(0) + ' s vs ' + late.toFixed(0) + ' s');
  assert.ok(first.run50 > 2e5, 'a camp after 50 minutes earns: ' + first.run50);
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

test('away: capped at 3 h, or 100% for 6 h with Idle Pro', () => {
  const c = fresh(), now = 1e12; open(c, ['trees1', 'jack1', 'carry', 'cashier']); c.S.stats.sold = 1;
  const base = c.save();
  c.touch(now); const r1 = c.offline(now + 72 * 3600e3);
  assert.strictEqual(r1.away, 3 * 3600); assert.strictEqual(r1.cap, 3 * 3600);
  const d = fresh(); d.load(base); d.setPerks({ offline: true }); d.touch(now); const r2 = d.offline(now + 72 * 3600e3);
  assert.strictEqual(r2.away, 6 * 3600); near(r2.eff, 1); assert.strictEqual(r2.cap, 6 * 3600);
  assert.ok(r2.paid > r1.paid * 3, 'twice the time at twice the rate');
});

test('away: a timed boost counts only for the time it had left', () => {
  const now = 1e12, a = fresh(); open(a, ['trees1', 'jack1', 'carry', 'cashier']); a.S.stats.sold = 1; const base = a.save();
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

test('save and load: Bigger Yards keeps its double loads, and helpers keep what they carry', () => {
  const c = fresh(); c.setPerks({ storage: true }); open(c, ['trees1', 'jack1', 'carry', 'forest', 'workshop', 'hills', 'fork', 'cashier']); c.S.stats.sold = 1;
  const fill = (n, v) => Array.from({ length: n }, () => v);
  c.S.p.stack = fill(c.stackCap(), ['plank', 5]); for (const k in D.STATIONS) { c.S.sts[k].inq = fill(c.stCap(k), 5); c.S.sts[k].out = fill(c.stOutCap(k), 5); }
  c.H.forEach(h => { if (h.role === 'jack') h.carry = fill(c.helperCap(), ['log', 5]); if (h.role === 'carry') h.carry = fill(3, ['plank', 5]); if (h.role === 'fork') h.carry = fill(c.helperCap() * D.HELPER.forkCap, ['furn', 5]); });
  const o = JSON.parse(JSON.stringify(c.save())), count = x => [x.S.p.stack.length, x.H.map(h => h.carry.length)].concat(Object.keys(D.STATIONS).map(k => [x.S.sts[k].inq.length, x.S.sts[k].out.length]));
  for (const early of [true, false]) {   // the pass on before the save loads (game.js), and only after it (signed out, a new browser)
    const d = fresh(); if (early) d.setPerks({ storage: true }); d.load(o); if (!early) d.setPerks({ storage: true });
    assert.deepStrictEqual(count(d), count(c), 'nothing trimmed, pass on ' + (early ? 'before' : 'after') + ' loading');
    run(d, 60); assert.ok(d.H.every(h => Array.isArray(h.carry)) && isFinite(d.S.cash), 'and the camp runs on');
  }
  const old = JSON.parse(JSON.stringify(o)); delete old.hl; const e = fresh(); e.load(old); assert.ok(e.H.length === c.H.length && e.H.every(h => !h.carry.length), 'a save from before helper loads still loads');
  for (const hl of ['x', [null, 5, ['jack'], ['jack', 'meadow', 0, 'x'], ['boss', '', 0, [['log', 5]]], ['jack', 'meadow', 0, [['gold', 1], ['log', -1], ['log', 5]]]]]) { const j = fresh(); j.load(Object.assign({}, o, { hl })); assert.ok(j.H.every(h => h.carry.every(it => D.KINDS[it[0]] && it[1] > 0)), 'junk loads are dropped'); }
  const src = require('fs').readFileSync(__dirname + '/js/game.js', 'utf8'); assert.ok(src.indexOf('core.setPerks(') > 0 && src.indexOf('core.setPerks(') < src.indexOf('core.load(saved)'), 'game.js switches the passes on before it loads the save');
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

test('Mega Profits: another 2x on sales, 4x with 2x Profits; unknown perks are harmless', () => {
  const c = fresh(), it = ['plank', 2], v0 = c.saleValue(it);
  c.setPerks({ mega: true }); near(c.saleValue(it), v0 * 2);
  c.setPerks({ mega: true, x2: true, nope: true, crew9: 5 }); near(c.saleValue(it), v0 * 4);
  assert.strictEqual(c.perks.nope, undefined, 'no new keys from the shop');
});

test('Extra Hands: a free helper more of every kind you have hired, at once, at every stage; +20% on sales each', () => {
  const c = fresh(); c.S.stats.sold = 1; open(c, ['trees1', 'jack1', 'carry', 'forest', 'workshop', 'hills', 'fork']); c.load(c.save());
  const n = role => c.H.filter(h => h.role === role).length, was = { jack: n('jack'), carry: n('carry'), fork: n('fork'), boss: n('boss') }, v0 = c.saleValue(['plank', 1]), cost = c.padCost('carry');
  ['jack1', 'carry', 'fork', 'foreman'].forEach(id => { assert.strictEqual(c.padMax(id), c.PAD[id].max, id); assert.ok(c.canExtra(id), id); });
  ['cashier', 'sawyer', 'crafter', 'saw', 'pack'].forEach(id => assert.ok(!c.canExtra(id), id));
  c.setPerks({ crew1: true }); assert.strictEqual(c.crewExtra(), 1);
  assert.strictEqual(n('jack'), was.jack + 1); assert.strictEqual(n('carry'), was.carry + 1); assert.strictEqual(n('fork'), was.fork + 1);
  assert.strictEqual(n('boss'), was.boss, 'no foreman yet, so no extra one'); assert.strictEqual(c.padCost('carry'), cost, 'the next hire costs the same');
  near(c.saleValue(['plank', 1]), v0 * D.PERK.hands);
  c.setPerks({ crew1: true, crew2: true, crew3: true }); assert.strictEqual(n('carry'), was.carry + 3); near(c.saleValue(['plank', 1]), v0 * Math.pow(D.PERK.hands, 3));
  open(c, ['foreman']); c.load(c.save()); assert.strictEqual(n('boss'), 4, 'the first foreman brings the extra ones');
  c.setPerks({}); assert.strictEqual(n('carry'), was.carry); assert.strictEqual(c.padLv('carry'), 1, 'no pass: only the ones you hired');
  // a camp that hired past the max with the old passes keeps every one of them, and an extra hand never comes on top of those
  c.S.pads.carry = { lv: c.PAD.carry.max + 1, paid: 0 }; const d = fresh(); d.load(c.save());
  assert.strictEqual(d.padLv('carry'), c.PAD.carry.max + 1); assert.strictEqual(d.H.filter(h => h.role === 'carry').length, c.PAD.carry.max + 1);
  assert.strictEqual(d.extraOf('carry'), 0); d.setPerks({ crew1: true, crew2: true }); assert.strictEqual(d.extraOf('carry'), 1);
});

test('an Extra Hands lumberjack only cuts the best wood, so old wood never crowds the shelf', () => {
  const c = fresh(); open(c, ['trees1', 'jack1', 'carry', 'forest']); c.setPerks({ crew1: true });
  const jacks = c.H.filter(h => h.role === 'jack'), own = c.padLv('jack1'), extra = jacks.filter(h => h.n >= own), mine = jacks.filter(h => h.n < own);
  assert.ok(extra.length === 1 && mine.length >= 1);
  let cheap = 0, best = 0, spill = 0;
  for (let i = 0; i < 3000; i++) { run(c, 0.1); extra.forEach(h => { if (h.tgt >= 0) D.TREES[h.tgt].sp === 'oak' ? best++ : cheap++; }); mine.forEach(h => { if (h.tgt >= 0 && D.TREES[h.tgt].sp === 'pine') spill++; }); }
  assert.ok(best > 100, 'it works'); assert.strictEqual(cheap, 0, 'and never on pine once there is oak');
});

test('every pass pays at every stage: the flat part of each one', () => {
  for (const pads of [['trees1', 'jack1', 'carry'], ['trees1', 'jack1', 'carry', 'forest', 'workshop', 'cashier', 'hills', 'cherry', 'redwoods', 'golden']]) {
    const c = fresh(); open(c, pads); const v = c.saleValue(['plank', 1]);
    for (const [k, x] of [['x2', 2], ['mega', 2], ['auto', D.PERK.tip], ['storage', D.PERK.yards], ['crew1', D.PERK.hands], ['crew2', D.PERK.hands], ['crew3', D.PERK.hands]]) {
      assert.ok(x >= 1.15, k); c.setPerks({ [k]: true }); near(c.saleValue(['plank', 1]), v * x, 1e-9, k);
    }
    c.setPerks({ tool: true }); c.S.stats.felled = 0; let gold = 0;
    for (let i = 0; i < 40; i++) { c.ev.length = 0; const t = c.S.trees[0]; t.st = 0; t.hp = 0.01; put(c, D.TREES[0].x + 1, D.TREES[0].z); c.S.p.stack.length = 0; let n = 0; while (t.st === 0 && n++ < 100) run(c, 0.1); gold += c.S.trees[0].g ? 1 : 0; }
    assert.ok(gold >= 8 && gold <= 12, 'Golden Axe: about every 4th tree is golden (' + gold + ' of 40)');
  }
});

test('the later ladders: nursery, kiln and carving bench', () => {
  const c = fresh(), plank = c.saleValue(['plank', 1]), furn = c.saleValue(['furn', 1]);
  c.S.pads.kiln = { lv: 4, paid: 0 }; near(c.saleValue(['plank', 1]), plank * (1 + 4 * D.UPG.kiln)); near(c.saleValue(['furn', 1]), furn * (1 + 4 * D.UPG.kiln));
  c.S.pads.carve = { lv: 3, paid: 0 }; near(c.saleValue(['plank', 1]), plank * (1 + 4 * D.UPG.kiln)); near(c.saleValue(['furn', 1]), furn * (1 + 4 * D.UPG.kiln) * (1 + 3 * D.UPG.carve));
  assert.ok(c.PAD.nursery.req.includes('hills') && c.PAD.kiln.req.includes('redwoods') && c.PAD.lodge.req.includes('star'));
});

test('the Great Lodge: +10% on sales a floor, never full, and it stands in every new camp', () => {
  const c = fresh(), v = c.saleValue(['plank', 1]); open(c, ['hills', 'star']);
  assert.ok(c.PAD.lodge.max >= 999); const c0 = c.padCost('lodge');
  c.S.pads.lodge = { lv: 5, paid: 0 }; near(c.saleValue(['plank', 1]), v * 1.5); near(c.padCost('lodge') / c0, Math.pow(c.PAD.lodge.g, 5), 0.01);
  c.S.run = 1e9; assert.ok(c.doLegacy() > 0); assert.strictEqual(c.padLv('lodge'), 5); assert.strictEqual(c.padLv('hills'), 0);
  const d = fresh(); d.load(c.save()); assert.strictEqual(d.padLv('lodge'), 5, 'and in the save');
});

test('saves from before the new prices: nothing built is lost, and what you were saving for costs what it did', () => {
  const c = fresh(); open(c, ['trees1', 'jack1', 'carry', 'forest', 'workshop', 'cashier']); c.S.stats.sold = 1; c.S.cash = 21000; c.S.pads.hills = { lv: 0, paid: 500 };
  const old = c.save(); delete old.bal; delete old.lg0; delete old.inc; delete old.incT;
  const d = fresh(); d.load(old); assert.strictEqual(d.padLeft('hills'), D.OLDC.hills - 500, 'the hills still cost the old price, less what was paid');
  ['trees1', 'jack1', 'carry', 'forest', 'workshop', 'cashier'].forEach(id => assert.strictEqual(d.padLv(id), 1, id));
  const e = fresh(); e.load(d.save()); assert.strictEqual(e.padLeft('hills'), D.OLDC.hills - 500, 'once, not again at each load');
  // Legacy earned in the current camp under the old curve is still there to take
  const o2 = fresh().save(); o2.run = 1e10; delete o2.bal; const f = fresh(); f.load(o2);
  assert.strictEqual(f.legacyGain(), T.prestige(1e10, 1e6)); assert.ok(f.doLegacy() >= 1000); f.S.run = 1e10; assert.ok(f.legacyGain() < 1000, 'the next camp is on the new one');
});

test('hooks: addBoost, cashFor, grant, skipTime, redeem', () => {
  const c = fresh();
  assert.ok(c.addBoost('b', 2, 60)); assert.ok(c.addBoost('b', 2, 60)); near(c.S.boosts.b.t, 120, 1e-9, 'same id extends');
  assert.ok(!c.addBoost('x', -1, 5) && !c.addBoost('x', 2, NaN) && !c.addBoost('x', Infinity, 5));
  near(c.paidMult(), 2); near(c.saleValue(['plank', 1]), 3 * 2);
  run(c, 121); assert.ok(!c.S.boosts.b, 'ran out');
  near(c.cashFor(60), 60 * 0.5, 1e-9, 'a fresh camp still gets something');
  // a cash pack's worth: this camp's average over five minutes of play, so the figure usually barely moves while it is
  // read (a new wood or machine does move it: so look at 30 half minutes, not at one that may or may not have such a jump)
  const q = fresh(), moves = []; q.setPerks({}); bot(q, 600);
  for (let w = 0; w < 30; w++) { const a0 = q.cashFor(1800); let lo = a0, hi = a0; for (let i = 0; i < 30; i++) { bot(q, 1); const v = q.cashFor(1800); lo = Math.min(lo, v); hi = Math.max(hi, v); } moves.push(Math.max(hi / a0, a0 / lo)); }
  moves.sort((x, y) => x - y); assert.ok(moves[15] < 1.15 && moves[29] < 1.5, 'within 30 s: usually x' + moves[15].toFixed(2) + ', at most x' + moves[29].toFixed(2));
  q.S.run = 1e8; q.doLegacy(); near(q.cashFor(60), 30, 1e-9, 'a new camp starts from nothing, whatever the last one earned');
  assert.ok(!fresh().settled()); assert.ok(q.settled(), 'no offers in the first minutes of a first camp');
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
  c.S.run = 16e6; const want = Math.floor(10 * Math.pow(16, D.LEGACY.pow)); assert.strictEqual(c.legacyGain(), want); assert.ok(want > 20 && want < 40);
  const v0 = fresh().saleValue(['plank', 1]); c.addBoost('k', 2, 999);
  const g = c.doLegacy();
  assert.strictEqual(g, want); assert.strictEqual(c.S.legacy, want); assert.strictEqual(c.S.prestiges, 1);
  assert.strictEqual(c.S.cash, 0); assert.strictEqual(c.S.run, 0); assert.deepStrictEqual(c.S.pads, {}); assert.strictEqual(c.H.length, 0);
  assert.ok(c.S.boosts.k, 'boosts stay'); assert.ok(c.S.life > 0, 'lifetime earnings stay');
  near(c.saleValue(['plank', 1]) / c.paidMult(), v0 * (1 + want / 10), 1e-9, 'Legacy 22 = +220%');
  assert.strictEqual(c.doLegacy(), false, 'nothing to gain right after');
});

test('Legacy: every point is also a seed; seeds buy lasting upgrades and never lower Legacy', () => {
  const c = fresh(); c.S.run = 1e6 * Math.pow(10, 1 / D.LEGACY.pow) * 1.0001; const g = c.legacyGain(); assert.strictEqual(g, 100);
  near(c.legacyBoost(), 10, 1e-9, 'a first new camp at +100 Legacy is worth +1000%');
  assert.strictEqual(c.doLegacy(), 100); assert.strictEqual(c.S.seeds, 100); assert.strictEqual(c.S.legacy, 100);
  D.LUP.forEach(u => { assert.strictEqual(c.lupCost(u.id), u.c, u.id + ' starts at its base price'); assert.ok(u.max >= 3 && u.name && u.desc); });
  const base = fresh(), s0 = c.S.seeds;
  assert.ok(c.buyLup('arms')); assert.strictEqual(c.S.seeds, s0 - D.LUP.find(u => u.id === 'arms').c); assert.strictEqual(c.S.legacy, 100, 'Legacy stays');
  assert.strictEqual(c.lupCost('arms'), 8, 'each level costs twice the last');
  near(c.dmg(), base.dmg() * 1.5); assert.strictEqual(c.stackCap(), base.stackCap() + 4);
  assert.ok(c.buyLup('crew')); near(c.helperSpeed(), base.helperSpeed() * 1.2);
  assert.ok(c.buyLup('word')); near(c.arriveEvery(), base.arriveEvery() / 1.2);
  assert.ok(c.buyLup('fortune')); near(c.priceMult(), base.priceMult() * 11 * 1.25, 1e-9, 'Legacy 100 and one level of Good name');
  near(c.saleValue(['plank', 1]) / c.paidMult(), base.saleValue(['plank', 1]) / base.paidMult() * 11 * 1.25, 1e-9, 'Legacy and Good name multiply');
  // Deep roots: a felled tree is back sooner
  const felled = k => { k.S.trees[0].st = 2; k.S.trees[0].t = D.SPECIES.pine.regrow; };
  assert.ok(c.buyLup('roots'));
  const grow = k => { put(k, -2, 11); k.S.trees[0].hp = 0.01; put(k, D.TREES[0].x + 1, D.TREES[0].z); let n = 0; while (k.S.trees[0].st === 0 && n++ < 100) run(k, 0.1); k.S.p.stack.length = 0; n = 0; while (k.S.trees[0].st !== 0 && n++ < 2000) { run(k, 0.1); k.S.p.stack.length = 0; } return n; };
  void felled; const slow = grow(fresh()), quick = grow(c); assert.ok(quick < slow, 'regrows sooner: ' + quick + ' vs ' + slow);
  // nothing is bought without the seeds, or past the top level
  c.S.seeds = 2; assert.strictEqual(c.buyLup('fortune'), false); assert.strictEqual(c.S.seeds, 2);
  c.S.seeds = 1e9; let n = 0; while (c.buyLup('friends')) n++; assert.strictEqual(n, 3); assert.strictEqual(c.lupCost('friends'), Infinity);
  assert.strictEqual(c.buyLup('nope'), false);
});

test('Legacy: Head start and Old friends give the next camp cash and helpers from its first second', () => {
  const c = fresh(); c.S.seeds = 1e6;
  c.buyLup('start'); c.buyLup('start'); for (let i = 0; i < 3; i++) c.buyLup('friends');
  c.S.run = 1e6; assert.ok(c.doLegacy());
  assert.strictEqual(c.S.cash, D.LUP.find(u => u.id === 'start').cash[1]);
  assert.deepStrictEqual(c.H.map(h => h.role).sort(), ['carry', 'cashier', 'jack']);
  assert.strictEqual(c.padLv('trees1'), 1); assert.ok(c.padVisible(c.PAD.pack), 'the first pads are there without a first sale');
  put(c, -2, 11); run(c, 240); assert.ok(c.S.counter + c.S.cash > c.S.cash - 1 && c.S.stats.served > 0, 'the old friends run the camp alone');
  // the upgrades and the seeds left over are still there after one more camp
  const left = c.S.seeds; c.S.run = 4e6; const g2 = c.legacyGain(); c.doLegacy(); assert.ok(g2 >= 10); assert.strictEqual(c.S.seeds, left + g2); assert.strictEqual(c.lup('friends'), 3); assert.strictEqual(c.H.length, 3);
});

test('Legacy: a second camp with its points and upgrades is much quicker than the first', () => {
  const reach = (c, id, max) => { let at = null; bot(c, max, (e, t) => { if (at == null && e.e === 'unlock' && e.pad === id) at = t; }); return at; };
  const a = fresh(), t1 = reach(a, 'forest', 900); assert.ok(t1 != null && t1 < 9 * 60, 'first camp reaches the forest in ' + t1);
  a.S.run = 1.05e7; assert.strictEqual(a.doLegacy(), 20);
  ['start', 'friends', 'arms', 'crew'].forEach(id => assert.ok(a.buyLup(id), id));
  assert.strictEqual(a.S.runT, 0); assert.ok(a.S.lastT >= 300, 'the last camp\'s time is kept: ' + a.S.lastT);
  const t2 = reach(a, 'forest', 900);
  console.log('     forest: first camp ' + (t1 / 60).toFixed(1) + ' min, second camp (Legacy 20, four upgrades) ' + (t2 / 60).toFixed(1) + ' min');
  assert.ok(t2 != null && t2 < t1 * 0.6, 'second camp reaches the forest in ' + t2 + ' vs ' + t1);
});

test('saves from before seeds load with a seed for every Legacy point; odd upgrade levels are clamped', () => {
  const c = fresh(); bot(c, 120); c.S.legacy = 37; c.S.legacyEver = 37; c.S.prestiges = 2;
  const o = JSON.parse(JSON.stringify(c.save())); delete o.seeds; delete o.lup; delete o.runT; delete o.lastT;
  const d = fresh(); assert.ok(d.load(o));
  assert.strictEqual(d.S.seeds, 37); assert.strictEqual(d.S.legacy, 37); assert.deepStrictEqual(d.S.lup, {}); assert.strictEqual(d.S.runT, 0); assert.strictEqual(d.S.lastT, 0);
  near(d.S.cash, c.S.cash, 1e-6, 'and the camp is as it was'); assert.strictEqual(JSON.stringify(d.save().pads), JSON.stringify(c.save().pads));
  o.seeds = 5; o.lup = { fortune: 9999, arms: -3, crew: 'x', nope: 4, roots: 2.7 };
  const e = fresh(); assert.ok(e.load(o)); assert.strictEqual(e.S.seeds, 5, 'spent seeds stay spent');
  assert.strictEqual(e.lup('fortune'), D.LUP.find(u => u.id === 'fortune').max); assert.strictEqual(e.lup('arms'), 0); assert.strictEqual(e.lup('crew'), 0); assert.strictEqual(e.lup('nope'), 0); assert.strictEqual(e.lup('roots'), 2);
  const s1 = JSON.stringify(e.save()), f = fresh(); f.load(JSON.parse(s1)); assert.strictEqual(JSON.stringify(f.save()), s1);
  // unsorted piles from an older save are put in order, nothing lost
  const p = JSON.parse(JSON.stringify(c.save())); p.sts.saw.inq = [5, 1, 5, 1]; const q = fresh(); q.load(p); assert.deepStrictEqual(q.S.sts.saw.inq, [1, 1, 5, 5]);
});

test('the far lands: Frost Ridge, Ember Canyon and starwood open in order, each wood dwarfing the last', () => {
  const c = fresh(); c.S.stats.sold = 1;
  open(c, ['trees1', 'jack1', 'forest', 'workshop', 'hills', 'redwoods']);
  assert.ok(c.padVisible(c.PAD.frost) && !c.padVisible(c.PAD.ember) && !c.padVisible(c.PAD.star));
  assert.ok(!c.walkable(20, -20) && !c.walkable(-20, -20), 'fenced off until bought');
  open(c, ['frost']); assert.ok(c.walkable(20, -20) && c.walkable(16, -20) && c.walkable(15.9, -20), 'the seam into Frost Ridge');
  assert.ok(c.padVisible(c.PAD.ember) && c.padVisible(c.PAD.jack5));
  open(c, ['ember']); assert.ok(c.walkable(-20, -20) && c.walkable(-16, -20) && c.walkable(-15.9, -20), 'the seam into Ember Canyon');
  const star = D.TREES.map((t, i) => i).filter(i => D.TREES[i].sp === 'star'); assert.ok(star.length >= 2 && !c.treeOn(star[0]));
  open(c, ['star']); assert.ok(star.every(i => c.treeOn(i)));
  assert.deepStrictEqual(c.woodsOn().slice(-3), ['frost', 'ember', 'star']);
  // the areas cost what a while of the camp before them earns, and far more than the last
  assert.ok(c.PAD.frost.c > c.PAD.redwoods.c * 10 && c.PAD.ember.c > c.PAD.frost.c * 5 && c.PAD.star.c > c.PAD.ember.c * 5);
  // older saves keep their trees: the new trees come after every tree there was before
  const firstNew = D.TREES.findIndex(t => ['frost', 'ember', 'star'].indexOf(t.sp) >= 0);
  assert.ok(D.TREES.slice(firstNew).every(t => ['frost', 'ember', 'star'].indexOf(t.sp) >= 0), 'appended, never mixed in');
  D.TREES.forEach((t, i) => { const a = D.AREAS.find(x => t.x > x.rect[0] && t.x < x.rect[1] && t.z > x.rect[2] && t.z < x.rect[3]); assert.ok(a, 'tree ' + i + ' stands in an area'); });
  // areas never overlap
  D.AREAS.forEach(p => D.AREAS.forEach(o => { if (o === p) return; const a = p.rect, b = o.rect; assert.ok(a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2], p.id + ' overlaps ' + o.id); }));
  // and together they fill one rectangle, with no gaps for a stray fence corner
  const box = [Math.min(...D.AREAS.map(a => a.rect[0])), Math.max(...D.AREAS.map(a => a.rect[1])), Math.min(...D.AREAS.map(a => a.rect[2])), Math.max(...D.AREAS.map(a => a.rect[3]))];
  assert.equal(D.AREAS.reduce((n, a) => n + (a.rect[1] - a.rect[0]) * (a.rect[3] - a.rect[2]), 0), (box[1] - box[0]) * (box[3] - box[2]), 'areas tile the map');
});

test('best wood first: a full pile lets a dearer log push out the cheapest, and the saw cuts the dearest first', () => {
  const c = fresh(), cap = c.stCap('saw'), oak = D.SPECIES.oak.v;
  for (let i = 0; i < cap; i++) c.S.sts.saw.inq.push(1);
  c.S.p.stack.push(['log', 1]); put(c, D.STATIONS.saw.in[0], D.STATIONS.saw.in[1]); run(c, 0.6);
  assert.ok(c.S.p.stack.length === 1 || c.S.sts.saw.inq.length <= cap, 'pine waits at a pile full of pine');
  const d = fresh(); for (let i = 0; i < cap; i++) d.S.sts.saw.inq.push(1);
  d.S.p.stack.push(['log', oak]); put(d, D.STATIONS.saw.in[0], D.STATIONS.saw.in[1]); d.step(0.1, null); d.step(0.1, null); d.step(0.1, null);
  assert.strictEqual(d.S.p.stack.length, 0, 'the oak log goes in'); assert.ok(d.S.sts.saw.inq.length <= cap, 'and the pile is no bigger');
  assert.strictEqual(d.S.sts.saw.inq[d.S.sts.saw.inq.length - 1], oak, 'on top');
  put(d, -2, 11); let firstOut = null; for (let i = 0; i < 80 && firstOut == null; i++) { d.step(0.1, null); if (d.S.sts.saw.out.length) firstOut = d.S.sts.saw.out[d.S.sts.saw.out.length - 1]; }
  assert.strictEqual(firstOut, oak, 'the oak log is cut before the pine under it');
  // the shelf too: full of pine, a carrier's oak plank still goes on, and the pile is kept dearest on top
  const e = fresh(); e.S.stats.sold = 1; open(e, ['carry']); put(e, -11, 11);
  for (let i = 0; i < e.stockCap(); i++) e.S.mk.stock.push(['plank', 1]);
  e.S.sts.saw.out.push(oak, oak); run(e, 40);
  assert.ok(e.S.mk.stock.some(it => it[1] === oak), 'oak on the shelf'); assert.ok(e.S.mk.stock.length <= e.stockCap());
  assert.strictEqual(e.S.mk.stock[e.S.mk.stock.length - 1][1], oak, 'on top');
});

test('best wood first: lumberjacks move to the newest grove, and most customers ask for the newest wood', () => {
  const c = fresh(); c.S.stats.sold = 1; open(c, ['trees1', 'jack1', 'forest']); put(c, -2, 11);
  let oak = 0, pine = 0;
  for (let i = 0; i < 1800; i++) { c.step(0.1, null); c.ev.forEach(e => { if (e.e === 'take' && e.who !== -1 && e.tree != null) { if (D.TREES[e.tree].sp === 'oak') oak++; else pine++; } }); c.ev.length = 0; }
  assert.ok(oak > 0 && oak >= pine * 3, 'the lumberjack works the oaks: ' + oak + ' oak, ' + pine + ' pine');
  // who asks for what, over a long line of customers
  const d = fresh(); d.S.stats.sold = 1; open(d, ['trees1', 'jack1', 'forest', 'workshop', 'hills']); put(d, -2, 11);
  const seen = {}, ids = {}; let n = 0;
  for (let i = 0; i < 6000; i++) { d.step(0.1, null); d.ev.length = 0; d.C.forEach(x => { if (!ids[x.id]) { ids[x.id] = 1; seen[x.sp] = (seen[x.sp] || 0) + 1; n++; } }); if (d.C.length >= d.lineMax()) d.C.length = 0; }
  assert.ok(n > 60, 'customers seen: ' + n);
  assert.ok(seen.maple > seen.oak && seen.oak > (seen.pine || 0), 'newest wood most: ' + JSON.stringify(seen));
  assert.ok(seen.maple / n > 0.5 && (seen.pine || 0) / n < 0.25, 'shares ' + JSON.stringify(seen));
});

test('what is selling: the newest wood takes most of the sales soon after it opens; the goal names the cheapest pad', () => {
  const c = fresh(); let forestAt = null;
  bot(c, 900, (e, t) => { if (forestAt == null && e.e === 'unlock' && e.pad === 'forest') forestAt = t; });
  assert.ok(forestAt != null); bot(c, 300);
  const sh = c.woodShare(); assert.ok(sh.length >= 2 && sh[0].sp === 'oak', JSON.stringify(sh));
  assert.ok(sh[0].share > 0.6, 'oak share five minutes after the forest opens: ' + sh[0].share.toFixed(2));
  near(sh.reduce((a, x) => a + x.share, 0), 1, 0.01);
  const p = c.cheapPad(); assert.ok(p && c.padVisible(p)); c.visiblePads().forEach(q => assert.ok(c.padLeft(q.id) >= c.padLeft(p.id)));
});

test('the goal pill and the arrow say the same: following the arrow, money only ever goes to the pad the pill names', () => {
  // the pill (game.js updateGoal) must use the very pad the arrow leads to
  const src = require('fs').readFileSync(__dirname + '/js/game.js', 'utf8'), pill = src.slice(src.indexOf('function updateGoal()'), src.indexOf('// labels over the pads'));
  const named = c => /core\.aim\(\)/.test(pill) ? c.aim() : c.nextPad(false);
  const c = fresh(); let paid = 0, other = [], flips = 0, last = null, bought = true;
  for (let i = 0; i < 18000; i++) {
    const p = named(c), cash = c.S.cash; if (p && last && p.id !== last && !bought) flips++; if (!p || p.id !== last) bought = false; last = p && p.id;
    let banked = false; bot(c, 0.1, e => { if (e.e === 'unlock') bought = true; if (e.e === 'bank') banked = true; });
    if (c.S.cash < cash - 1e-9 && !banked) { paid++; const at = c.padAt(); if (p && at && at.id !== p.id) other.push((i / 600).toFixed(1) + ' min: pill ' + p.id + ', paid ' + at.id); }
  }
  assert.ok(paid > 100, 'paid ' + paid); assert.ok(other.length < paid * 0.02, other.length + ' of ' + paid + ' payments went elsewhere: ' + other.slice(0, 4).join('; '));
  assert.ok(/Start a new camp'\); sub = t\('Purple button under your cash/.test(pill), 'and a new camp says where to start it');
  assert.ok(flips <= 12, 'the pill changed its mind ' + flips + ' times in 30 minutes with nothing bought');
});

test('the first trip: the arrow and the words go one step at a time', () => {
  const c = fresh(), WANT = { 0: ['tree'], 1: ['tree', 'in'], 2: ['out', 'in'], 3: ['sell', 'out'], 4: ['cash', 'sell'] }, off = {}; let t = 0;
  while (c.S.tut < 5 && t < 120) { const g = c.goal(), k = c.S.tut; if (!WANT[k].includes(g.kind)) off[k + ' ' + g.kind] = (off[k + ' ' + g.kind] || 0) + 0.1; bot(c, 0.1); t += 0.1; }
  assert.ok(c.S.tut >= 5, 'the first trip is done in ' + t.toFixed(0) + ' s'); assert.deepStrictEqual(off, {}, 'seconds the arrow led somewhere the words did not say');
  // and while the arrow still leads to trees the pill does not say "bring the logs"; with too little cash it does not say "stand on a pad"
  const src = require('fs').readFileSync(__dirname + '/js/game.js', 'utf8'); assert.ok(/s\.tut === 1 && W\.goal && W\.goal\.kind === 'tree'/.test(src)); assert.ok(/s\.tut === 5\)[\s\S]{0,260}s\.cash >= nl/.test(src));
});

test('you are never lost behind something tall: every building and tree is drawn before your outline, and you always have one', () => {
  const src = require('fs').readFileSync(__dirname + '/js/world.js', 'utf8').replace(/\/\/.*$/gm, '');
  // made with tall(...) (or added to the scene with it), wherever they are made, looks included
  ['M.market(', 'M.counter(', 'M.tree(', 'M.lodge('].forEach(k => src.split(k).slice(0, -1).forEach((b, i) => assert.ok(/tall\($/.test(b), k + ' number ' + (i + 1) + ' is not marked tall')));
  assert.ok(/function stationG[^\n]*scene\.add\(tall\(g\)\)/.test(src), 'the sawmill and the workshop'); assert.ok(/M\.greenhouse[\s\S]{0,300}scene\.add\(tall\(g\)\)/.test(src), 'the small buildings');
  const you = src.match(/player = [^;]*M\.person\([^;]*;/g); assert.ok(you.length >= 2); you.forEach(l => assert.ok(/player = ghost\(M\.person/.test(l), l));
  assert.ok(/depthFunc: THREE\.GreaterDepth/.test(src));
});

test('the bouncing arrow never covers words: over Collect! and over a pad it is part of the label', () => {
  const src = require('fs').readFileSync(__dirname + '/js/game.js', 'utf8'), at = src.slice(src.indexOf("label('z-cash'"), src.indexOf("label('z-cash'") + 160), free = src.slice(src.lastIndexOf('if (', src.indexOf("label('beacon'")), src.indexOf("label('beacon'"));
  assert.ok(/class="beacon"/.test(at), 'Collect! carries the arrow itself'); assert.ok(/gl\.kind !== 'pad'/.test(free) && /gl\.kind === 'cash'/.test(free), 'and the loose arrow stays away');
});

test('every pad says what it does, with the real numbers, in English and Spanish', () => {
  const src = require('fs').readFileSync(__dirname + '/js/game.js', 'utf8'), es = require('fs').readFileSync(__dirname + '/es.js', 'utf8');
  const DOES = eval('(' + src.slice(src.indexOf('var DOES = ') + 11, src.indexOf('};', src.indexOf('var DOES = ')) + 1) + ')'), c = fresh();
  D.PADS.forEach(p => {
    if (p.kind === 'area' || p.kind === 'wood') return;   // these name the wood they bring (woodLine)
    const line = DOES[p.kind] || DOES[p.kind + ' ' + p.st]; assert.ok(line, p.id + ' has no line'); assert.ok(es.includes("'" + line + "'"), 'no Spanish for: ' + line);
    const a = c.adds(p.id); (line.match(/\{\w\}/g) || []).forEach(k => assert.ok(a[k[1]] > 0, p.id + ' ' + k + ': ' + a[k[1]]));
  });
  assert.ok((src.match(/padDesc\(p\)/g) || []).length >= 3, 'by the pad and in the Crew panel');
  assert.ok(/under = told && !low && s\.p\.z < p\.z \+ 1\.3/.test(src) && /\.plab\.under\{transform:translate\(-50%,0\)\}/.test(require('fs').readFileSync(__dirname + '/index.html', 'utf8')), 'the words go under the pad you stand on, not over you');
  // the numbers are what buying the level really does, and asking changes nothing
  open(c, ['jack1', 'carry']); c.S.pads.price = { lv: 9, paid: 3 }; c.S.pads.saw = { lv: 4, paid: 0 }; c.S.pads.pack = { lv: 2, paid: 0 };
  const was = JSON.stringify(c.S.pads), check = (id, f) => { const n = c.adds(id).n, a = f(), q = c.S.pads[id]; assert.strictEqual(JSON.stringify(c.S.pads), was); c.S.pads[id] = { lv: (q ? q.lv : 0) + 1, paid: 0 }; const b = f(); if (q) c.S.pads[id] = q; else delete c.S.pads[id]; return [n, a, b]; };
  let [n, a, b] = check('price', () => c.saleValue(['plank', 1])); near(n, (b / a - 1) * 100, 0.5); [n, a, b] = check('saw', () => c.stRate('saw')); near(n, (b / a - 1) * 100, 0.5);
  [n, a, b] = check('pack', () => c.stackCap()); near(n, b - a); [n, a, b] = check('boots', () => c.moveSpeed()); near(n, (b / a - 1) * 100, 0.5); [n, a, b] = check('till', () => 1 / c.serveTime(-1)); near(n, (b / a - 1) * 100, 0.5);
  assert.strictEqual(JSON.stringify(c.S.pads), was);
});

test('pads and spots can be told apart from across the camp: a picture on every pad, and Serve and Cash have different signs', () => {
  const src = require('fs').readFileSync(__dirname + '/js/world.js', 'utf8'), at = src.indexOf('var PICT = '); assert.ok(at > 0, 'the pads have pictures');
  const PICT = eval('(' + src.slice(at + 11, src.indexOf('};', at) + 1) + ')'); D.PADS.forEach(p => assert.ok(PICT[p.kind + ' ' + p.st] || PICT[p.kind] || PICT[p.area || p.id], p.id + ' has no picture'));
  const sign = v => src.match(new RegExp('var ' + v + " = M\\.zone\\('([^']+)'"))[1]; assert.notStrictEqual(sign('zSell'), sign('zCash'));
});

test('Spanish: the crew has one name everywhere (the word on the ground, the panel, the upgrades), and nothing is left in English', () => {
  const es = require('fs').readFileSync(__dirname + '/es.js', 'utf8'), src = require('fs').readFileSync(__dirname + '/js/game.js', 'utf8');
  assert.ok(/'CREW': 'EQUIPO'/.test(es) && !/cuadrilla/i.test(es)); const miss = [];
  for (const m of src.matchAll(/\bt\((?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g)) { const s = m[1] || m[2]; if (!es.includes("'" + s + "':") && !es.includes('"' + s + '":')) miss.push(s); }
  D.PADS.concat(D.AREAS, D.LUP).forEach(p => [p.name, p.desc].forEach(s => { if (s && !es.includes("'" + s + "'")) miss.push(s); }));
  assert.deepStrictEqual(miss, []);
});

test('a full crew does not stand inside itself: every lumberjack has a spot of their own at the sawmill', () => {
  const c = fresh(), n = D.PADS.filter(p => p.kind === 'jack').reduce((a, p) => a + p.max, 0), at = []; assert.strictEqual(n, 18);
  assert.ok(/arcSpot\(to, ji, 6, Math\.PI\)/.test(require('fs').readFileSync(__dirname + '/js/core.js', 'utf8')));
  for (let i = 0; i < n; i++) at.push(c.arcSpot(D.STATIONS.saw.in, i, 6, Math.PI));
  at.forEach((a, i) => at.slice(0, i).forEach((b, j) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.45, 'numbers ' + j + ' and ' + i + ' share a spot')));
});

test('once a new camp would double your sales the arrow stops buying dear upgrades that only put the next big thing off', () => {
  const c = fresh(); open(c, ['trees1', 'jack1', 'carry', 'forest', 'workshop', 'cashier', 'sawyer', 'crafter', 'foreman', 'hills', 'fork', 'nursery', 'coffee']); c.S.stats.sold = 1;
  D.PADS.forEach(p => { if ((p.max || 1) > 1 && c.padVisible(p)) c.S.pads[p.id] = { lv: p.max, paid: 0 }; }); c.S.pads.saw = { lv: 20, paid: 0 };   // left: saw speed ($2.4M) and the cherry trees ($4M)
  const up = c.padLeft('saw'), key = c.nextPad(false); assert.strictEqual(key.id, 'cherry'); assert.ok(up < c.padLeft('cherry') && up > c.padLeft('cherry') * 0.3); c.S.cash = 0;
  c.S.run = 0; assert.ok(c.legacyBoost() < 1); assert.strictEqual(c.aim().id, 'saw', 'something near to aim for'); c.S.run = 1e9; assert.ok(c.legacyBoost() >= 1); assert.strictEqual(c.aim().id, 'cherry');
});

test('income after a load: a camp that was earning comes back with its income, not $0/s; a new one starts at 0', () => {
  const a = fresh(); a.setPerks({}); bot(a, 700); const was = a.income(), avg = a.S.inc; assert.ok(was > 5 && avg > 5);
  const b = make(); assert.ok(b.load(JSON.parse(JSON.stringify(a.save()))));
  near(b.income(), avg, 1e-6, 'the saved average stands in until there is a minute of sales'); bot(b, 5); assert.ok(b.income() > avg * 0.5, 'five seconds in: ' + b.income().toFixed(1) + ' of ' + avg.toFixed(1));
  bot(b, 70); assert.ok(b.income() > 0); const c = fresh(); near(c.income(), 0); assert.ok(b.load(JSON.parse(JSON.stringify(c.save())))); near(b.income(), 0, 1e-9, 'loading a new camp over an old one leaves nothing of the old');
  a.S.run = 1e8; a.doLegacy(); near(a.income(), 0, 1e-9, 'a new camp starts from nothing');
});

test('big orders: one is always finished within a visit, however far off the next pad is; it pays a bonus, and is saved', () => {
  const c = fresh(); c.S.stats.sold = 1; run(c, 5); assert.strictEqual(c.S.ord, null, 'none before the workshop');
  open(c, ['trees1', 'jack1', 'carry', 'cashier', 'sawyer', 'forest', 'jack2', 'workshop']); c.S.pads.jack1.lv = 3; c.S.pads.jack2.lv = 3; c.S.pads.carry.lv = 4; c.load(c.save()); put(c, -2, 11);
  c.step(0.1, null); assert.ok(c.S.ord && c.S.ord.n === D.ORDER.first && c.S.ord.got === 0, 'the first one comes with the workshop');
  const visit = () => { const n0 = c.S.stats.orders; let gap = 0, max = 0, n = n0, paid = 0; for (let i = 0; i < 7200; i++) { c.S.cash = 0; c.step(0.1, null); c.ev.forEach(e => { if (e.e === 'order') { paid += e.pay; assert.ok(e.n >= D.ORDER.min && e.pay > 0); } }); c.ev.length = 0; if (c.S.stats.orders > n) { n = c.S.stats.orders; gap = 0; } else max = Math.max(max, gap += 0.1); } return { n: n - n0, max, paid }; };
  run(c, 300); const run0 = c.S.run, v = visit(), earned = c.S.run - run0;   // nothing bought at all, for twelve minutes
  assert.ok(v.n >= 2, 'finished in one visit: ' + v.n); assert.ok(v.max < 420, 'longest wait ' + Math.round(v.max) + ' s');
  assert.ok(v.paid > 0 && v.paid < earned * 0.4, 'a bonus, not the living: ' + (v.paid / earned).toFixed(2));
  // much faster now (all the machines): the orders grow with it instead of finishing every few seconds
  c.S.pads.crew = { lv: 15, paid: 0 }; c.S.pads.bags = { lv: 15, paid: 0 }; c.S.pads.saw = { lv: 25, paid: 0 }; c.S.pads.till = { lv: 15, paid: 0 }; c.S.pads.ads = { lv: 10, paid: 0 }; visit(); const w = visit();
  assert.ok(w.n >= 2 && w.n <= 5 && w.max < 420, w.n + ' in the next visit, longest wait ' + Math.round(w.max) + ' s');
  // it is saved half done, broken ones are thrown out, and time away sells for money but not for the order
  c.S.ord.got = 7; const o = JSON.parse(JSON.stringify(c.save())), d = make(); assert.ok(d.load(o)); assert.deepStrictEqual(d.S.ord, c.S.ord); assert.strictEqual(d.S.stats.orders, c.S.stats.orders);
  d.touch(1e12); d.offline(1e12 + 3600e3); assert.strictEqual(d.S.ord.got, 7);
  [{ n: 0 }, { n: 'x' }, 5, [], { n: -3 }, { n: NaN }].forEach(b => { o.ord = b; const e = make(); e.load(o); assert.strictEqual(e.S.ord, null); }); o.ord = { n: 50, w: 99.5, got: -4, t: 'a', pay: null }; const e = make(); e.load(o); assert.ok(D.ORDER.who[e.S.ord.w]); assert.strictEqual(e.S.ord.got, 0); assert.strictEqual(e.S.ord.pay, 0);
  delete o.ord; const old = make(); old.load(o); old.step(0.1, null); assert.strictEqual(old.S.ord.n, D.ORDER.first, 'an older save starts with its first');
  c.S.run = 1e12; c.doLegacy(); assert.strictEqual(c.S.ord, null, 'a new camp begins again');
});

test('the arrow keeps its word: it hardly ever turns a player round before they get there, and with a line at the counter they stay', () => {
  const c = fresh(); let last = '', prev = '', at = 0, there = false, turns = 0, t = 0;
  while (t < 1200) {
    bot(c, 0.1); t += 0.1; const g = c.goal(), k = g.kind + (g.id || g.tree || g.st || ''), P = c.S.p;
    if (k !== last) { if (k === prev && t - at < 12 && t > 300 && !there) turns++; prev = last; last = k; at = t; there = false; }
    if (g.here || Math.hypot(P.x - g.x, P.z - g.z) < 1.6) there = true;
  }
  assert.ok(turns <= 25, 'turned back ' + turns + ' times in 15 minutes');
  // a full machine that frees one place is no reason to turn round for one more item
  const d = fresh(); d.S.stats.sold = 1; open(d, ['trees1', 'jack1', 'carry', 'forest', 'workshop']); put(d, D.STATIONS.shop.in[0], D.STATIONS.shop.in[1]);
  for (let i = 0; i < d.stackCap(); i++) d.S.p.stack.push(['plank', 3]);
  while (d.S.sts.shop.inq.length < d.stCap('shop')) d.S.sts.shop.inq.push(3);
  assert.notStrictEqual(d.goal().kind, 'in'); d.S.sts.shop.inq.pop(); d.S.playTime += 20; assert.notStrictEqual(d.goal().kind, 'in', 'one place free: stay away');
  d.S.sts.shop.inq.length -= 8; d.S.playTime += 20; const g = d.goal(); assert.ok(g.kind === 'in' && g.st === 'shop', 'room for a few: drop them');
  // on the Sell spot, the front customer wants chairs and the shelf has planks: they settle for those if you stay
  const s = fresh(); s.S.stats.sold = 1; open(s, ['jack1']); put(s, D.MARKET.sell[0], D.MARKET.sell[1]); run(s, 20); assert.ok(s.C.length && s.C[0].ok);
  s.C[0].k = 'furn'; s.S.p.stack.length = 0; for (let i = 0; i < 10; i++) s.S.mk.stock.push(['plank', 3]); s.S.cash = 0; s.S.counter = 0;
  assert.strictEqual(s.goal().kind, 'sell');
});

test('helpers find their way round the buildings and never stand inside one', () => {
  const c = fresh(); c.S.stats.sold = 1; open(c, ['trees1', 'jack1', 'carry', 'cashier', 'forest', 'workshop', 'fork']); c.S.pads.jack1.lv = 3; c.S.pads.carry.lv = 3; c.load(c.save()); put(c, -2, 11);
  const boxes = c.solids().map(b => [b[0] + 0.05, b[1] - 0.05, b[2] + 0.05, b[3] - 0.05]); let inside = 0, steps = 0;
  for (let i = 0; i < 3000; i++) { c.step(0.1, null); c.ev.length = 0; c.H.forEach(h => { steps++; if (boxes.some(b => h.x > b[0] && h.x < b[1] && h.z > b[2] && h.z < b[3])) inside++; }); }
  assert.ok(inside / steps < 0.01, 'helper-steps spent inside a building: ' + inside + ' of ' + steps);
  assert.ok(c.S.stats.served > 10 && c.S.cash + c.S.counter > 0, 'and the camp still sells: ' + c.S.stats.served);
});

// ---------------------------------------------------------------- today's jobs (js/jobs.js, ../tycoon-jobs.js)
{
  const Daily = require('../tycoon-jobs.js'), ES = {}; new Function('window', 'BackRoomLang', require('fs').readFileSync(__dirname + '/es.js', 'utf8'))({ BackRoomLang: 1 }, { add: o => Object.assign(ES, o) });
  const ok = (c, name) => test(name, () => assert.ok(c, name)), copy = o => JSON.parse(JSON.stringify(o)), load = o => { const c = fresh(); if (o) { c.load(copy(o)); c.ev.length = 0; } return c; };
  const day = o => { o.jobs = { t: Daily.WAIT, d: 0, j: [], p: [], b: 0 }; return copy(o); }, NOON = new Date(2026, 11, 20, 12).getTime(), today = (o, ids) => { const c = load(o); c.jobs.now = () => NOON; c.jobs.only(ids); return c; };
  // twenty minutes into a first camp, played by the bot; and a camp with everything in it but the last areas' best axe
  const a = fresh(); bot(a, 1200); a.S.p.stack = []; put(a, 3, 1); const e0 = day(a.save());
  const b = fresh(); b.S.stats.sold = 1; D.PADS.forEach(p => { b.S.pads[p.id] = { lv: Math.min(p.max || 1, 10), paid: 0 }; }); b.S.pads.axe.lv = 14; b.S.tut = 6; b.S.run = b.S.life = 1e12; b.S.seeds = 40; b.S.legacy = 40; b.S.playTime = 9e4; b.load(b.save()); run(b, 60); const l0 = day(b.save());
  const took = require('../tycoon-jobs-test.js')({
    ok, make: load, early: () => e0, late: () => l0, es: ES, step: (c, s) => run(c, s),
    away: (c, s) => { c.touch(1.7e12); c.offline(1.7e12 + s * 1000); c.ev.length = 0; },
    hands: (c, id) => { const j = c.jobs.today().find(x => x.i === id); return doJob(c, j, 900); },
    coin: c => c.S.seeds, gain: c => c.legacyGain(), on: c => !!c.S.boosts.job && c.S.boosts.job.mult === 2 && c.S.boosts.job.t > c.jobs.mins * 50 });
  console.log('jobs done by hand, seconds: ' + Object.keys(took).map(i => i + ' ' + Math.round(took[i])).join(', '));

  test('jobs: the helpers fell, carry and serve while the same jobs are on, and none of it counts', () => {
    const c = today(l0, ['fell', 'logs', 'serve']), n = {}; put(c, 3, 1);
    for (let i = 0; i < 2400; i++) { c.step(0.1, null); c.ev.forEach(e => { const w = e.e === 'fell' ? e.by : e.e === 'drop' ? e.who : e.e === 'served' ? e.by : null; if (w !== null) n[e.e] = (n[e.e] || 0) + 1; }); c.ev.length = 0; }
    assert.ok(n.fell > 20 && n.drop > 50 && n.served > 5, JSON.stringify(n)); assert.ok(c.jobs.today().every(j => j.n === 0), JSON.stringify(c.S.jobs.j));
  });
  test('jobs: standing at the counter while the shelf sells is not a hands-on sale; the same customers out of your arms are', () => {
    const c = today(l0, ['serve', 'own', 'furn']); put(c, D.MARKET.sell[0], D.MARKET.sell[1]); c.S.p.stack = []; const n0 = c.S.stats.served; run(c, 60);
    assert.ok(c.S.stats.served > n0 + 1, 'customers were served'); assert.ok(c.jobs.today().every(j => j.n === 0), JSON.stringify(c.S.jobs.j));
    for (let i = 0; i < 1500; i++) { while (c.S.p.stack.length < 200) c.S.p.stack.push(['furn', 500]); put(c, D.MARKET.sell[0], D.MARKET.sell[1]); c.step(0.1, null); c.ev.length = 0; }
    assert.ok(c.S.jobs.j.every(j => j.d || j.n > 0), JSON.stringify(c.S.jobs.j));
  });
  test('jobs: a new camp keeps today, what is done and the boosts, and asks for no more than before', () => {
    const c = today(l0, ['planks', 'logsof', 'fell']), was = c.S.jobs.j.map(j => j.g); c.S.jobs.j[2].n = 1e9; c.jobs.look(); assert.ok(c.doLegacy()); run(c, 3);
    const now = c.jobs.today(); assert.strictEqual(c.jobs.kept(), 1); assert.ok(now.length === 3 && now.some(j => j.i === 'fell' && j.d) && !now.some(j => j.i === 'planks'), JSON.stringify(now)); assert.ok(now.every(j => { const k = ['planks', 'logsof', 'fell'].indexOf(j.i); return k < 0 || j.g <= was[k]; }));
  });
  test('jobs: the page loads them before core.js, and has the line, the card and a way in from Settings', () => {
    const h = require('fs').readFileSync(__dirname + '/index.html', 'utf8');
    assert.ok(/<script src="\.\.\/tycoon-jobs\.js"><\/script>\s*<script src="js\/jobs\.js"><\/script>\s*<script src="js\/core\.js">/.test(h)); ['jobLn', 'jobs', 'jbBody', 'jbClose', 'sJobs'].forEach(i => assert.ok(h.includes('id="' + i + '"'), i));
  });
}

// ---- the treehouse, the stall's standing places, the new-camp banner and the one box on the screen (December 2026)
{
  const fs = require('fs'), read = f => fs.readFileSync(__dirname + '/' + f, 'utf8'), DAY = 864e5, NOON = new Date(2026, 11, 20, 12).getTime(), HO = D.HOUSE, H4 = ['trees1', 'jack1', 'carry', 'forest', 'workshop', 'cashier', 'hills'];
  const ES = {}; new Function('window', 'BackRoomLang', read('es.js'))({ BackRoomLang: 1 }, { add: o => Object.assign(ES, o) });
  const day = (c, n) => { c.jobs.now = () => NOON + n * DAY; }, hills = (ids, camp) => { const c = fresh(); c.S.stats.sold = 1; c.S.tut = 6; c.S.prestiges = camp || 0; day(c, 0); open(c, ids || H4); day(c, 0); run(c, 2); return c; };
  // the player builds with their own hands until `n` pieces stand; gives back the seconds it took
  const build = (c, n, only) => { let t = 0; while (c.house.built() < n && t < 1500) { c.step(0.1, houseHands(c, only)); c.ev.length = 0; t += 0.1; } assert.strictEqual(c.house.built(), n, 'stuck at ' + JSON.stringify(c.S.th)); return t; };

  test('treehouse: it begins with the Autumn Hills, one piece that day and a few more every day, and what you leave waits for you', () => {
    const a = fresh(); a.S.stats.sold = 1; day(a, 0); open(a, ['trees1', 'jack1', 'carry', 'forest', 'workshop']); day(a, 0); run(a, 3); assert.ok(!a.S.th && !a.house.now() && a.house.mult() === 1, 'nothing before the hills');
    const c = hills(); assert.strictEqual(c.house.left(), 1); assert.strictEqual(c.house.now().id, 'floor'); assert.strictEqual(hills(H4, 2).house.left(), 3, 'someone who knows the camp gets three at once');
    day(c, 1); run(c, 2); assert.strictEqual(c.house.left(), 4); day(c, 4); run(c, 2); assert.strictEqual(c.house.left(), 13, 'three days away are nine pieces, not none');
    day(c, 0); run(c, 2); day(c, 4); run(c, 2); assert.strictEqual(c.house.left(), 13, 'a clock turned back and forth gives nothing'); day(c, 90); run(c, 2); assert.strictEqual(c.house.left(), HO.parts.length);
    assert.strictEqual(c.house.built(), 0); assert.strictEqual(new Set(HO.parts.map(p => p[0])).size, HO.parts.length);
  });
  test('treehouse: three new pieces a day at first, then two, then one, however the days are split up, and a save with more waiting keeps them', () => {
    const c = hills(), n = [c.house.left()]; for (let d = 1; d <= 12; d++) { day(c, d); run(c, 2); n.push(c.house.left()); }
    assert.deepStrictEqual(n, [1, 4, 7, 10, 13, 15, 17, 19, 20, 21, 22, 22, 22]);
    n.forEach((x, d) => { if (!d) return; const k = hills(); day(k, d); run(k, 2); assert.strictEqual(k.house.left(), x, d + ' days away'); });
    // the faster days of before: 19 pieces by day 6, two of them built; they all stay, and the next days bring one each
    const o = c.save(); o.th.d -= 6; o.th.o = 19; o.th.n = 2; o.th.w = ['pine', 'oak']; const k = fresh(); k.load(JSON.parse(JSON.stringify(o))); day(k, 6); run(k, 2);
    assert.strictEqual(k.house.built(), 2); assert.strictEqual(k.house.left(), 17); day(k, 7); run(k, 2); assert.strictEqual(k.house.left(), 18); day(k, 12); run(k, 2); assert.strictEqual(k.house.left(), 20);
  });
  test('treehouse: a piece is about two minutes of your own work at every stage, in the wood you bring, and pays +1% on every sale for good', () => {
    const far = {}; D.PADS.forEach(p => { far[p.id] = Math.min(p.max || 1, 10); });
    [['first day', () => hills()], ['every area open', () => { const c = hills(null, 3); Object.keys(far).forEach(k => { c.S.pads[k] = { lv: far[k], paid: 0 }; }); c.load(c.save()); day(c, 0); run(c, 5); return c; }]].forEach(([name, mk]) => {
      const c = mk(), t = build(c, 1); assert.ok(t > 60 && t < 210, name + ': ' + Math.round(t) + ' s'); assert.strictEqual(c.house.mult(), 1 + HO.per);
    });
    const c = hills(null, 1); build(c, 1, ['pine']); build(c, 2, ['oak']); assert.deepStrictEqual(c.S.th.w, ['pine', 'oak'], 'each in its own wood');
    // the raise is on real sales: the same customer, the same plank, with and without it
    const pay = n => { const k = hills(); k.S.th.n = n; k.S.th.o = Math.max(1, n); k.S.th.w = Array(n).fill('pine'); let v = 0; run(k, 5); k.C.forEach(q => { q.k = 'plank'; }); k.S.p.stack = Array.from({ length: 12 }, () => ['plank', 3]); put(k, D.MARKET.sell[0], D.MARKET.sell[1]); for (let i = 0; i < 300 && !v; i++) { k.step(0.1, null); k.ev.forEach(e => { if (e.e === 'sell' && !v) v = e.v; }); k.ev.length = 0; } return v; };
    const v0 = pay(0), v20 = pay(20); assert.ok(v0 > 0); near(v20 / v0, 1 + 20 * HO.per, 1e-6);
  });
  test('treehouse: only the player builds it: the helpers and time away add nothing, and only logs go in', () => {
    const c = hills(null, 1); put(c, 0, 11); run(c, 400); assert.ok(c.S.th.g === 0 && c.S.th.n === 0); c.touch(NOON); c.offline(NOON + 3 * 3600e3); assert.ok(c.S.th.g === 0 && c.S.th.n === 0);
    c.S.p.stack = [['plank', 3], ['furn', 9], ['log', 1]]; put(c, HO.drop[0], HO.drop[1]); run(c, 3); assert.deepStrictEqual(c.S.p.stack.map(x => x[0]), ['plank', 'furn']); assert.strictEqual(c.S.th.g, 1);
    // no more logs than it asks for, then the nails: one spot at a time, a second of standing there each, and walking past is not enough
    const of = c.S.th.of; c.S.p.stack = Array.from({ length: of + 5 }, () => ['log', 1]); run(c, 60); assert.strictEqual(c.S.p.stack.length, 6); assert.ok(!c.house.wants()); const q = c.house.spot(); assert.ok(q);
    run(c, 5); assert.strictEqual(c.S.th.h, 0); put(c, q[0], q[1]); run(c, 0.5); assert.strictEqual(c.S.th.h, 0); run(c, 1); assert.strictEqual(c.S.th.h, 1); assert.notDeepStrictEqual(c.house.spot(), q);
  });
  test('treehouse: it stands in every new camp, a piece already begun never gets bigger, and saves carry it', () => {
    const c = hills(null, 1); build(c, 2); c.S.p.stack = Array.from({ length: 9 }, () => ['log', 1]); put(c, HO.drop[0], HO.drop[1]); run(c, 4); const g = c.S.th.g, of = c.S.th.of; assert.ok(g > 3 && of > g);
    const o = JSON.parse(JSON.stringify(c.save())), d = fresh(); assert.ok(d.load(o)); assert.deepStrictEqual(d.S.th, c.S.th); c.S.run = 1e12; assert.ok(c.doLegacy()); assert.strictEqual(c.house.built(), 2); assert.strictEqual(c.house.mult(), 1 + 2 * HO.per); assert.ok(!c.house.now(), 'the hills are shut again');
    day(c, 0); open(c, H4); day(c, 0); run(c, 2); assert.strictEqual(c.S.th.g, g, 'the logs already there stay'); assert.ok(c.S.th.of <= of, c.S.th.of + ' of ' + of);
    delete o.th; const e = fresh(); e.load(o); assert.strictEqual(e.S.th, null, 'an older save has none');
    [5, 'x', [], {}, { d: -1 }, { d: NaN }].forEach(b => { o.th = b; const k = fresh(); k.load(o); assert.strictEqual(k.S.th, null); }); o.th = { d: 20000, o: 999, n: 999, w: ['pine', 'gold!', 7], g: 1e9, of: 1e9, m: { pine: 1e9, x: 5 }, h: 99, r: -4 }; const k = fresh(); k.load(o); assert.deepStrictEqual(k.S.th.w, ['pine', 'pine', 'pine']); assert.ok(k.S.th.n === 3 && k.S.th.o === HO.parts.length && k.S.th.of <= HO.max && k.S.th.g <= k.S.th.of && k.S.th.h < HO.nails); day(k, 0); run(k, 5);
  });
  test('treehouse: every spot can be walked to, none lies on another, on a pad, in a tree or in a wall; nobody saved where the maple grew is stuck', () => {
    const c = hills(null, 1); c.S.th.n = 10; c.S.th.o = 12; c.S.th.w = Array(10).fill('oak'); const solid = c.solids(), all = HO.spots.concat([HO.drop, HO.ride, [HO.land[0], HO.land[2]]]);
    all.forEach((q, i) => { solid.forEach(b => assert.ok(q[0] < b[0] - 0.5 || q[0] > b[1] + 0.5 || q[1] < b[2] - 0.5 || q[1] > b[3] + 0.5, 'in a wall: ' + q)); D.TREES.forEach(t => assert.ok(Math.hypot(t.x - q[0], t.z - q[1]) > 1, 'in a tree: ' + q)); D.PADS.forEach(p => assert.ok(Math.hypot(p.x - q[0], p.z - q[1]) > 2, 'on ' + p.id + ': ' + q));
      put(c, 0, 11); c.S.p.ride = 0; for (let k = 0; k < 400 && Math.hypot(c.S.p.x - q[0], c.S.p.z - q[1]) > 0.5; k++) { const w = steer(c, c.S.p.x, c.S.p.z, q[0], q[1]), dx = w[0] - c.S.p.x, dz = w[1] - c.S.p.z, m = Math.hypot(dx, dz) || 1; c.step(0.1, { mx: dx / m, mz: dz / m }); } assert.ok(Math.hypot(c.S.p.x - q[0], c.S.p.z - q[1]) <= 0.6, 'cannot reach ' + q); });
    HO.spots.concat([HO.ride]).forEach((q, i, a) => a.slice(0, i).forEach(b => assert.ok(Math.hypot(q[0] - b[0], q[1] - b[1]) > 1.6, q + ' and ' + b))); assert.ok(Math.hypot(HO.drop[0] - HO.ride[0], HO.drop[1] - HO.ride[1]) > 2.4);
    put(c, HO.at[0], HO.at[1] + 2.5); for (let i = 0; i < 40; i++) c.step(0.1, { mx: 0, mz: -1 }); assert.ok(c.S.p.z > HO.body[3] || c.S.p.x < HO.body[0] || c.S.p.x > HO.body[1], 'walked through the maple');
    put(c, HO.at[0], HO.at[1]); const o = c.save(), d = fresh(); d.load(o); for (let i = 0; i < 40; i++) d.step(0.1, { mx: 1, mz: 0.4 }); assert.ok(Math.hypot(d.S.p.x - HO.at[0], d.S.p.z - HO.at[1]) > 2, 'stuck in the maple');
  });
  test('treehouse: the zip line takes you from the foot of the ladder to the sawmill in under five seconds, with everything in your arms, and only once it is built', () => {
    const at = HO.parts.findIndex(p => p[0] === 'zip'), c = hills(null, 1); c.S.th.o = HO.parts.length; c.S.th.n = at; c.S.th.w = Array(at).fill('pine'); put(c, HO.ride[0], HO.ride[1]); run(c, 3); assert.ok(!(c.S.p.ride > 0) && c.S.p.x === HO.ride[0], 'no wire yet');
    c.S.th.n = at + 1; c.S.th.w.push('oak'); c.S.p.stack = [['plank', 3], ['log', 1]]; let t = 0, top = 0; while (t < 8 && !(t > 1.5 && !(c.S.p.ride > 0))) { c.step(0.1, { mx: 0, mz: 0 }); t += 0.1; top = Math.max(top, c.S.p.y || 0); }
    assert.ok(t < 5, t + ' s'); assert.ok(top > 3.5); assert.ok(Math.hypot(c.S.p.x - HO.land[0], c.S.p.z - HO.land[2]) < 0.1 && !c.S.p.y); assert.strictEqual(c.S.p.stack.length, 2); assert.ok(Math.hypot(HO.land[0] - D.STATIONS.saw.in[0], HO.land[2] - D.STATIONS.saw.in[1]) < 9, 'near the sawmill');
    put(c, HO.ride[0], HO.ride[1]); for (let i = 0; i < 4; i++) c.step(0.1, { mx: 1, mz: 0 }); assert.ok(!(c.S.p.ride > 0), 'walking past does not take you up');
  });
  test('treehouse: a drawing, a sound and Spanish for every piece, and the page loads it', () => {
    const y = read('js/treehouse.js'), h = read('index.html'), g = read('js/game.js'), w = read('js/world.js'); HO.parts.forEach(p => { assert.ok(new RegExp('\\n    ' + p[0] + ': function \\(b').test(y), 'no drawing: ' + p[0]); assert.ok(ES[p[1]], 'no Spanish: ' + p[1]); });
    assert.ok(h.indexOf('js/house.js') > h.indexOf('js/data.js') && h.indexOf('js/house.js') < h.indexOf('js/core.js') && h.indexOf('js/treehouse.js') > h.indexOf('js/yard.js') && h.indexOf('js/treehouse.js') < h.indexOf('js/world.js'));
    ['plank', 'nails', 'tap', 'nail', 'house', 'zip', 'zipEnd'].forEach(e => assert.ok(w.includes("case '" + e + "':"), 'world: ' + e)); ['houseNew', 'houseDay', 'nail', 'house'].forEach(e => assert.ok(g.includes("case '" + e + "':"), 'game: ' + e));
  });

  test('the stall late in the game: every helper has a place of their own, none of them in the line, on Serve, on Cash or on the road', () => {
    const line = [D.MARKET.sell, D.MARKET.cash].concat(D.SHOP.slots), S1 = D.SPOTS.shelf, S2 = D.SPOTS.dock, most = k => D.PADS.filter(p => p.kind === k).reduce((n, p) => n + p.max, 0) + D.EXTRA;
    assert.ok(S1.length >= most('carry') && S2.length >= most('fork'), S1.length + ' and ' + S2.length + ' places');
    S1.concat(S2).forEach((a, i, all) => { all.slice(0, i).forEach(b => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.7, a + ' and ' + b)); line.forEach(b => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.6, a + ' is in the way')); });
    assert.ok(D.SHOP.lanes[1] - D.SHOP.lanes[0] >= 0.8, 'those who come and those who go keep to their own side'); D.SHOP.slots.forEach((a, i, all) => { if (i) assert.ok(Math.hypot(a[0] - all[i - 1][0], a[1] - all[i - 1][1]) >= 0.9); });
    const c = fresh(); c.S.stats.sold = 1; c.S.tut = 6; D.PADS.forEach(p => { c.S.pads[p.id] = { lv: Math.min(p.max || 1, 10), paid: 0 }; }); c.setPerks({ crew1: true, crew2: true, crew3: true }); c.load(c.save()); run(c, 300);
    let bad = 0, close = 0, n = 0; for (let i = 0; i < 3000; i++) { put(c, 0, 11); c.step(0.1, null); c.ev.length = 0; if (i % 5) continue; n++; const h = c.H.filter(q => q.role === 'carry' || q.role === 'fork'); h.forEach((q, j) => { if (Math.hypot(q.x - D.MARKET.sell[0], q.z - D.MARKET.sell[1]) < 0.8 || Math.hypot(q.x - D.MARKET.cash[0], q.z - D.MARKET.cash[1]) < 1 || (Math.abs(q.z - 2.6) < 0.5 && q.x > -1 && q.x < 5.7)) bad++; if (!q.moving) h.slice(0, j).forEach(r => { if (!r.moving && r.role === q.role && Math.hypot(r.x - q.x, r.z - q.z) < 0.6 && Math.hypot(q.x - 11, q.z) < 5) close++; }); }); }
    assert.strictEqual(bad, 0, 'helpers in the way: ' + (bad / n).toFixed(2)); assert.ok(close / n < 0.05, 'on top of each other: ' + (close / n).toFixed(2));
  });
  test('the first new camp is announced once, at the lull; never again, and never to somebody who has already had one', () => {
    const c = fresh(); let at = 0, n = 0, first = 0; for (let t = 0; t < 3600 && !at; t++) { bot(c, 1); if (c.campTime()) { if (!first) first = t; assert.ok(c.legacyBoost() >= 1); } if (c.tellCamp()) { at = t; n++; } } console.log('     the banner: minute ' + (at / 60).toFixed(1)); assert.ok(at > 20 * 60 && at < 55 * 60, 'minute ' + (at / 60).toFixed(1));
    for (let t = 0; t < 120; t++) { bot(c, 1); if (c.tellCamp()) n++; } const d = fresh(); d.load(JSON.parse(JSON.stringify(c.save()))); d.S.run = Math.max(d.S.run, 1e9); if (d.tellCamp()) n++; assert.strictEqual(n, 1);
    const near1 = fresh(); near1.S.run = 1e9; near1.S.stats.sold = 1; near1.S.cash = near1.padLeft(near1.nextPad(false).id) - 5; assert.ok(near1.legacyBoost() >= 1 && !near1.campTime() && !near1.tellCamp(), 'the next big thing is a moment away: not now'); const e = fresh(); e.S.prestiges = 1; e.S.run = 1e12; assert.ok(!e.tellCamp()); const g = read('js/game.js'); assert.ok(/!overlayOpen\(\) && \$\('banner'\)\.hidden\) \{[^}]*core\.tellCamp\(\)/.test(g), 'it waits until nothing covers the camp'); assert.ok(/if \(!\$\('banner'\)\.hidden\) \{ if \(bannerQ\.length < 3\) bannerQ\.push\(/.test(g), 'and a banner waits for the one before it');
  });
  test('one box on the screen: the goal and one more line, whichever matters now', () => {
    const h = read('index.html'), g = read('js/game.js'), box = h.match(/<div class="chunk" id="goal"[\s\S]*?<\/button><\/div>/)[0]; assert.deepStrictEqual(box.match(/id="\w+"/g).map(x => x.slice(4, -1)), ['goal', 'gTop', 'gIco', 'gTxt', 'gBar', 'gSub', 'gTwo', 'jobLn']);
    assert.ok(/TycoonJobs\.line\(jobLn, core\.jobs, what !== 'job'\)/.test(g) && /what === 'house'\) \{ l =/.test(g), 'a job and another line are never up together'); assert.ok(h.includes('#toasts{position:absolute;left:50%;top:calc(var(--boxb,'), 'toasts hang under it');
    const src = g.match(/var second = '', gTwoK[\s\S]*?\n  function secondLine\(then, lead\) \{[\s\S]*?\n  \}\n/)[0]; let clock = 1e6; const st = { ord: { got: 5, n: 50 }, p: { x: 0, z: 6 } }, w = { h: { n: 0, got: 0, nail: -1 }, j: { i: 'wood', n: 0 } };
    const f = new Function('core', 'S', 'D', 'performance', src + 'return secondLine;')({ house: { now: () => w.h }, jobs: { line: () => w.j ? 'x' : '', today: () => w.j ? [w.j] : [] } }, () => st, D, { now: () => clock });
    assert.strictEqual(f('Then', false), 'job'); w.h.got = 3; assert.strictEqual(f('Then', false), 'house', 'a log for the treehouse'); clock += 30000; w.j.n = 4; assert.strictEqual(f('Then', false), 'job', 'the later of the two'); clock += 61000; assert.strictEqual(f('Then', false), 'job');
    st.ord.got = 45; assert.strictEqual(f('Then', false), 'order', 'nearly filled'); st.ord.got = 5; assert.strictEqual(f('Then', true), 'then', 'a new camp'); w.j = null; assert.strictEqual(f('Then', false), 'house'); w.h = null; assert.strictEqual(f('Then', false), 'then'); assert.strictEqual(f('', false), 'order'); st.ord = null; assert.strictEqual(f('', false), '');
    w.h = { n: 1, got: 0, nail: -1 }; w.j = { i: 'wood', n: 4 }; st.p = { x: HO.drop[0], z: HO.drop[1] }; assert.strictEqual(f('Then', false), 'house', 'standing by the tree');
  });
  test('the shop in Spanish says "tablones" like the game, and the heading over the helper passes does not call them free', () => {
    const s = fs.readFileSync(__dirname + '/../tycoon-shop.js', 'utf8'), en = s.match(/crewHead = \{ heartwood: '([^']+)'/)[1]; assert.ok(!/free/i.test(en), en); const es = s.match(new RegExp("'" + en + "': '([^']+)'")); assert.ok(es && !/gratis|regal/i.test(es[1]), 'Spanish: ' + (es && es[1])); assert.ok(!/\btablas\b/i.test(s) && /tablones/.test(s));
  });
}

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
