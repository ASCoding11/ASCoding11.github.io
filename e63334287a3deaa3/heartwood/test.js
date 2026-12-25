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

// ---- the test bot: walks where core.goal() points, around the buildings (shortest path over their corners), and on a pad it can
// pay for it presses the button half a second after it stopped there
function segBox(ax, az, bx, bz, r) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az, p = [-dx, dx, -dz, dz], q = [ax - r[0], r[1] - ax, az - r[2], r[3] - az];
  for (let i = 0; i < 4; i++) { if (p[i] === 0) { if (q[i] < 0) return false; } else { const t = q[i] / p[i]; if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } } }
  return t1 > t0 + 1e-9;
}
// the river has one bridge you can cross (D.FAR.walk): the way to the other side goes over it
function overRiver(ax, az, bx, bz) {
  const W = D.FAR.walk, x = (W[0] + W[1]) / 2, side = (px, z) => z < W[2] + (px > W[0] && px < W[1] ? 0 : 0.3) ? 0 : z > W[3] ? 2 : 1, a = side(ax, az), b = side(bx, bz), mouth = s => [x, s ? W[3] + 0.6 : W[2] - 0.5];
  if (a === b) return null; if (a === 1) return mouth(b); return Math.hypot(ax - mouth(a)[0], az - mouth(a)[1]) > 0.6 ? mouth(a) : b === 1 ? [x, bz] : mouth(b);
}
function steer(c, ax, az, bx, bz) {
  const over = overRiver(ax, az, bx, bz); if (over) { bx = over[0]; bz = over[1]; if (Math.abs(ax - bx) < 1.1) return over; }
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
    if (g.kind === 'pad' && g.here && !c.pouring() && !c.small(g.id)) { c._pr = (c._pr || 0) + 0.1; if (c._pr >= 0.45) { c._pr = 0; c.putIn(); } } else c._pr = 0;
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

// the test player's hands for the treehouse: one step (where to walk) towards the piece being built, whatever its job is
// (logs of any wood come from the woods in `only`)
function houseHands(c, only) {
  const now = c.house.now(), h = c._b = c._b || {}; if (!now) return null; if (h.n !== now.n) { h.n = now.n; h.to = h.w = 0; }
  const q = c.house.spot(), pots = c.house.pots(), p = pots[now.n % pots.length]; return q ? walkTo(c, q, 0.5) : p ? walkTo(c, [p.x, p.z], 0.5) : fetchHands(c, h, now, D.HOUSE.drop, only);
}
// and for the river boat: over to it while it has a present on board, else what it asks for, one kind after the other
function boatHands(c) {
  if (c.boat.gift()) return walkTo(c, D.BOAT.drop, 0.5);
  const h = c._r = c._r || {}, i = c.boat.wish().findIndex(p => p.got < p.of), p = c.boat.wish()[i]; if (!p) return null; const id = c.boat.got() + '/' + i; if (h.n !== id) { h.n = id; h.to = h.w = 0; }
  return fetchHands(c, h, { k: p.k, job: p.sp ? 'wood' : p.k, sp: p.sp, got: p.got, of: p.of }, D.BOAT.drop);
}
// over the river: a log run when there is one, fell what has grown, plant again (which: 0 quick, 1 big, 2 sleepy); null when there is nothing to do
function farHands(c, which) {
  const V = c.river, F = D.FAR, P = c.S.p, r = V.running(), x = F.run.x; if (!V.open()) return null;
  if (r) {   // under the next thing to catch, out of the way of a duck, between two that come together
    const on = r.list.filter(q => q.st === 1 && q.x > P.x - 0.6).sort((a, b) => a.x - b.x), q = on.find(q => q.k !== 'duck'), to = q ? F.run.lanes[q.to] : 14.6, two = q && on.find(o => o !== q && o.k !== 'duck' && Math.abs(o.t - q.t) < 0.01), z = two ? (to + F.run.lanes[two.to]) / 2 : to;
    const d = z - P.z; if (Math.abs(P.x - x) > 0.5 || P.z > 17) return walkTo(c, [x, z], 0.1); return { mx: 0, mz: Math.abs(d) < 0.08 ? 0 : Math.max(-1, Math.min(1, d * 3)) };
  }
  if (V.canRun()) { if (V.atRun()) V.start(); return walkTo(c, F.run.at, 1); }
  for (let i = 0; i < F.plots.length; i++) { const q = V.plot(i); if (q && q.left > 0) continue; const w = walkTo(c, [F.plots[i][0] + 0.4, F.plots[i][1] - 1.5], 0.4); if (!q && V.at() === i) V.plant(i, typeof which === 'function' ? which(i) : which || 0); return w; }
  return null;
}
function walkTo(c, p, stop) { const P = c.S.p, w = steer(c, P.x, P.z, p[0], p[1]), far = w[0] !== p[0] || w[1] !== p[1], dx = w[0] - P.x, dz = w[1] - P.z, m = Math.hypot(dx, dz); if (!far && m <= stop) return { mx: 0, mz: 0 }; const k = !far && m < 1 ? 1 : 1 / (m || 1); return { mx: dx * k, mz: dz * k }; }
// fetch what `now` asks for and carry it to `drop`
function fetchHands(c, h, now, drop, only) {
  const P = c.S.p, n = k => P.stack.filter(x => x[0] === k).length, cap = c.stackCap(), saw = D.STATIONS.saw, shop = D.STATIONS.shop;
  const go = (x, z, stop) => walkTo(c, [x, z], stop), at = p => go(p[0], p[1], 0.5);
  let raw = false;   // logs that are only on their way to the sawmill
  if (now.k !== 'log') {
    const st = now.k === 'furn' ? 'shop' : 'saw', out = c.S.sts[st].out.length, much = Math.min(cap, now.of - now.got);
    if (n('log')) { if (n('log') >= cap / 2) h.raw = 1; if (h.raw) return at(saw.in); } else h.raw = 0;
    if (now.k === 'furn' && n('plank')) return at(shop.in); if (now.k === 'plank' && n('furn')) return at(D.MARKET.sell);
    if (h.to && !n(now.k)) h.to = 0; if (n(now.k) >= much || (n(now.k) && P.stack.length >= cap)) h.to = 1; else if (n(now.k) && !out) { h.w = (h.w || 0) + 0.1; if (h.w > 6) { h.w = 0; h.to = 1; } }
    if (h.to) return at(drop); if (out || n(now.k) || c.S.sts[st].inq.length) return at(D.STATIONS[st].out);
    if (now.k === 'furn' && c.S.sts.saw.out.length) return at(saw.out); raw = true;
  } else {
    if (n('plank')) return c.stOpen('shop') ? at(shop.in) : at(D.MARKET.sell); if (n('furn')) return at(D.MARKET.sell);
    const right = P.stack.filter(x => x[0] === 'log' && (now.job !== 'wood' || c.spOf(x[1]) === now.sp)).length;   // other wood goes to the sawmill
    if (h.to && !right) h.to = 0; if (n('log') - right > cap / 2) h.raw = 1; if (h.raw) { if (n('log')) return at(saw.in); h.raw = 0; }
    if (right && P.stack.length >= cap || right >= now.of - now.got) h.to = 1; if (h.to) return at(drop);
  }
  const to = raw ? saw.in : drop, want = raw ? null : now.job === 'wood' ? [now.sp] : only;
  let best = null, bd = 1e9; D.TREES.forEach((t, i) => { const tr = c.S.trees[i], hits = Math.ceil(D.SPECIES[t.sp].hp / c.dmg()) * c.swingTime(); if (!c.treeOn(i) || hits > 6 || (want && want.indexOf(t.sp) < 0)) return;
    const logs = tr.st === 1 && tr.left > 0 && tr.t <= 0; if (tr.st !== 0 && !logs) return; const m = Math.hypot(t.x - P.x, t.z - P.z) / c.moveSpeed() + (logs ? 0 : hits) + 0.5 * Math.hypot(t.x - to[0], t.z - to[1]) / c.moveSpeed(); if (m < bd) { bd = m; best = t; } });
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
  D.PADS.forEach(p => { assert.ok(c.walkable(p.x, p.z), 'pad ' + p.id + ' walkable'); const r = c.AREA[p.a].rect; assert.ok(p.x > r[0] && p.x < r[1] && p.z > r[2] && p.z < r[3], p.id + ' in its area'); });
  const zones = [];
  for (const k in D.STATIONS) zones.push(D.STATIONS[k].in, D.STATIONS[k].out);
  zones.push(D.MARKET.sell, D.MARKET.cash, D.LEGACY.zone, D.HALL.door);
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
test('pads never take money by themselves: standing or walking there is free; the button puts in what is missing, or all you have; what is in stays', () => {
  const c = fresh(); c.S.stats.sold = 1; const p = c.PAD.trees1;
  c.S.cash = 100;
  // run across at full speed
  put(c, p.x - 3, p.z); c.S.p.vx = c.moveSpeed(); run(c, 1, { mx: 1, mz: 0 });
  assert.ok(c.S.p.x > p.x + D.PADR, 'went past'); assert.strictEqual(c.S.cash, 100, 'walking over a pad is free');
  // stand on it, with too little money or with enough: nothing happens until the button is pressed
  c.S.cash = 5; put(c, p.x, p.z); run(c, 30); assert.strictEqual(c.S.cash, 5, 'too little: still yours'); c.S.cash = 100; run(c, 30); assert.strictEqual(c.S.cash, 100, 'enough: still yours'); assert.ok(!c.padDone('trees1'));
  c.S.cash = 5; near(c.putIn(), 5); assert.strictEqual(c.putIn(), 0, 'one press at a time'); run(c, 1);
  assert.strictEqual(c.S.cash, 0); near(c.S.pads.trees1.paid, 5); assert.ok(!c.padDone('trees1')); const k = fresh(); k.load(JSON.parse(JSON.stringify(c.save()))); near(k.S.pads.trees1.paid, 5, 1e-6, 'and a save keeps it');
  put(c, 0, 5); run(c, 0.5); c.S.cash = 100; assert.strictEqual(c.putIn(), 0, 'not from somewhere else'); put(c, p.x, p.z); run(c, 2); assert.strictEqual(c.S.cash, 100); near(c.putIn(), p.c - 5); c.step(0.1, null); put(c, 0, 5);   // pressed, and off you run: it is bought all the same
  let unlocked = null; for (let i = 0; i < 30; i++) { c.step(0.1, null); c.ev.forEach(e => { if (e.e === 'unlock') unlocked = e.pad; }); c.ev.length = 0; }
  assert.strictEqual(unlocked, 'trees1'); near(c.S.cash, 100 - (p.c - 5)); assert.ok(c.padDone('trees1'));
  run(c, 2); assert.ok(D.TREES.some((t, i) => t.req === 'trees1' && c.S.trees[i].st === 0), 'new trees grew');
});

test('upgrade pads grow in price; the button buys level after level, no stepping off', () => {
  const c = fresh(); c.S.stats.sold = 1; const p = c.PAD.pack;
  c.S.cash = 100; put(c, p.x, p.z); run(c, 5); assert.strictEqual(c.padLv('pack'), 0); assert.ok(c.putIn() > 0); run(c, 1);
  assert.strictEqual(c.padLv('pack'), 1);
  const cap1 = c.stackCap(); assert.strictEqual(cap1, D.PLAYER.cap + D.PLAYER.capPer);
  run(c, 5); assert.strictEqual(c.padLv('pack'), 1, 'one press, one level'); assert.ok(c.putIn() > 0); run(c, 1);
  assert.strictEqual(c.padLv('pack'), 2);
  assert.strictEqual(c.padCost('pack'), Math.ceil(p.c * Math.pow(p.g, 2)));
  c.S.pads.pack.lv = p.max; assert.ok(!c.padVisible(p) && c.padCost('pack') === Infinity, 'maxed pads go away');
});

test('pads: small change, a level under 5% of your cash, is bought by standing still: after a second, then about three a second, and it stops by itself', () => {
  const c = fresh(); c.S.stats.sold = 1; const p = c.PAD.pack; c.S.cash = 1e6; put(c, p.x, p.z);
  run(c, 0.8); assert.strictEqual(c.S.cash, 1e6, 'not yet'); assert.ok(c.padWait() > 0.5 && c.padWait() < 1, 'and the price shows how far the second is: ' + c.padWait());
  run(c, 0.7); assert.ok(c.S.cash < 1e6, 'now'); assert.strictEqual(c.padWait(), -1); const l0 = c.padLv('pack'); run(c, 2); assert.ok(c.padLv('pack') - l0 >= 4 && c.padLv('pack') - l0 <= 8, (c.padLv('pack') - l0) + ' levels in 2 s');
  // however long you rest there: no level ever cost more than a twentieth, and the last one is left to the button
  const q = fresh(); q.S.stats.sold = 1; q.S.pads.jack1 = { lv: 1, paid: 0 }; q.S.cash = 5e4; put(q, c.PAD.price.x, c.PAD.price.z); let was = q.S.cash, lv = 0; for (let i = 0; i < 6000; i++) { q.S.counter = 0; q.step(0.1, null); q.ev.length = 0; if (q.padLv('price') > lv) { assert.ok(was - q.S.cash <= was * D.PAY.share * 1.001, lv + ': ' + was + ' to ' + q.S.cash); lv = q.padLv('price'); was = q.S.cash; } }
  assert.ok(lv >= 3 && q.S.cash > 5e4 * 0.85 && q.padLeft('price') > q.S.cash * D.PAY.share && q.padLeft('price') < q.S.cash, lv + ' levels, ' + q.S.cash + ' left, next ' + q.padLeft('price'));
  const d = fresh(); d.S.stats.sold = 1; d.S.cash = 1e6; put(d, p.x, p.z);
  for (let i = 0; i < 100; i++) { const a = i * 0.7; d.step(0.1, { mx: Math.cos(a) * 0.5, mz: Math.sin(a) * 0.5 }); d.ev.length = 0; } assert.ok(Math.abs(d.S.p.x - p.x) < D.PADR && Math.abs(d.S.p.z - p.z) < D.PADR, 'still on it'); assert.strictEqual(d.S.cash, 1e6);
});

test('pads with more than one level lie off the lines you walk all day, between the machines, Serve and Cash', () => {
  const c = fresh(), W = D.STATIONS, M = D.MARKET; D.PADS.forEach(p => { if (!/^(carve|kiln|nursery|lodge|makers)$/.test(p.id)) c.S.pads[p.id] = { lv: 1, paid: 0 }; });
  [['Logs in to Planks', W.saw.in, W.saw.out], ['Planks to Serve', W.saw.out, M.sell], ['Serve to Cash', M.sell, M.cash], ['Cash to Logs in', M.cash, W.saw.in], ['Serve to Logs in', M.sell, W.saw.in], ['Planks to Planks in', W.saw.out, W.shop.in], ['Planks in to Furniture', W.shop.in, W.shop.out], ['Furniture to Serve', W.shop.out, M.sell]].forEach(([n, a, b]) => {
    let x = a[0], z = a[1]; for (let i = 0; i < 900 && Math.hypot(b[0] - x, b[1] - z) > 0.15; i++) {
      const w = steer(c, x, z, b[0], b[1]), dx = w[0] - x, dz = w[1] - z, m = Math.hypot(dx, dz) || 1; x += dx / m * 0.12; z += dz / m * 0.12;
      D.PADS.forEach(p => assert.ok((p.max || 1) === 1 || Math.max(Math.abs(x - p.x), Math.abs(z - p.z)) > D.PADR, n + ' crosses ' + p.id));
    }
  });
  const gear = D.PADS.filter(p => p.grp === 'gear'), crew = D.PADS.filter(p => p.grp === 'crew'); assert.ok(gear.length && crew.length); gear.forEach(a => crew.forEach(b => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 5, a.id + ' is next to ' + b.id)));
});

test('running past a pile of another kind picks nothing up; stopping there does; and with empty arms you can grab as you run', () => {
  const at = D.STATIONS.saw.out, go = (kind, stop) => { const c = fresh(); c.S.stats.sold = 1; for (let i = 0; i < 9; i++) c.S.sts.saw.out.push(3); c.S.p.stack = kind ? [[kind, 1]] : []; put(c, at[0] - 3, at[1]); c.S.p.vx = c.moveSpeed(); run(c, 1, { mx: 1, mz: 0 }); if (stop) { put(c, at[0], at[1]); run(c, 2); } return c.S.p.stack.filter(x => x[0] === 'plank').length; };
  assert.strictEqual(go('log', false), 0); assert.ok(go('log', true) > 0); assert.ok(go('', false) > 0);
});

test('hints: just out of reach of a tree it says to step closer; a line that nobody serves is said once', () => {
  const c = fresh(), t = D.TREES[0], r = D.SPECIES[t.sp].r + D.PLAYER.reach - 0.4, at = d => { put(c, t.x, t.z + r + d); run(c, 1.2); return c.closer(); };
  assert.strictEqual(at(0.6), 0, 'half a step short'); assert.strictEqual(at(-0.3), -1, 'in reach: it just chops'); assert.strictEqual(at(4), -1, 'nowhere near');
  put(c, t.x, t.z + r + 0.6); for (let i = 0; i < 12; i++) c.step(0.1, { mx: i % 2 ? 1 : -1, mz: 0 }); assert.strictEqual(c.closer(), -1, 'not while you walk'); c.ev.length = 0;
  const d = fresh(); d.S.stats.sold = 1; d.S.tut = 6; open(d, ['jack1']); put(d, -2, 11); for (let i = 0; i < 9; i++) d.S.mk.stock.push(['plank', 3]); run(d, 120); assert.ok(d.C.length >= 3); let n = 0; for (let i = 0; i < 50; i++) { if (d.tellServe()) n++; run(d, 1); } assert.strictEqual(n, 1);
  const e = fresh(); e.load(JSON.parse(JSON.stringify(d.save()))); run(e, 60); assert.ok(!e.tellServe(), 'and not again after a load');
});

test('the Legacy star and the door of the Makers\' House open their card when you stop there, once a visit, never as you walk over or as a save loads', () => {
  const see = (c, secs, inp) => { let n = 0; for (let i = 0; i < secs * 10; i++) { c.step(0.1, inp || null); n += c.ev.filter(e => e.e === 'star' || e.e === 'door').length; c.ev.length = 0; } return n; };
  [[D.LEGACY.zone, c => { c.S.run = 1e6; }], [D.HALL.door, c => { c.S.pads.makers = { lv: 1, paid: 0 }; }]].forEach(([z, on]) => {
    const c = fresh(); c.S.stats.sold = 1; open(c, ['trees1', 'forest', 'hills']); put(c, z[0], z[1]); assert.strictEqual(see(c, 3), 0, 'nothing to open yet'); on(c);
    put(c, z[0] - 3, z[1]); c.S.p.vx = c.moveSpeed(); assert.strictEqual(see(c, 1, { mx: 1, mz: 0 }), 0, 'walked over it'); put(c, z[0], z[1]); assert.strictEqual(see(c, 0.4), 0); assert.strictEqual(see(c, 1), 1, 'stopped on it'); assert.strictEqual(see(c, 10), 0, 'once');
    put(c, z[0], z[1] + 3); see(c, 0.3); put(c, z[0], z[1]); assert.strictEqual(see(c, 2), 1, 'and again the next time');
    const d = fresh(); d.load(JSON.parse(JSON.stringify(c.save()))); assert.strictEqual(see(d, 5), 0, 'a save left standing there');
  });
});

test('the Makers\' House: three floors between $20M and $100M, one maker each, your choice of five; it goes with the camp', () => {
  const m = D.PADS.find(p => p.id === 'makers'), hills = D.PADS.find(p => p.id === 'hills'), red = D.PADS.find(p => p.id === 'redwoods'), camp = () => { const c = fresh(); c.S.stats.sold = 1; c.S.tut = 6; open(c, ['trees1', 'jack1', 'carry', 'cashier', 'forest', 'workshop', 'hills']); return c; };
  const c = camp(), cost = [0, 1, 2].map(i => { c.S.pads.makers = { lv: i, paid: 0 }; return c.padCost('makers'); }); assert.ok(cost[0] === 2e7 && cost[1] > 4e7 && cost[1] < 5e7 && cost[2] >= 0.99e8 && cost[2] <= 1.01e8 && cost[0] > hills.c && cost[2] <= red.c * 1.01, cost.join()); assert.strictEqual(c.padMax('makers'), 3);
  const d = camp(); assert.ok(!d.hall.wants() && !d.hall.choose('carver'), 'no floor, no maker'); d.S.cash = 2e7; assert.ok(d.buyPad('makers')); assert.ok(d.hall.wants()); assert.ok(!d.hall.choose('nobody')); assert.ok(d.hall.choose('carver')); assert.ok(!d.hall.wants() && !d.hall.choose('clerk'), 'one a floor'); d.S.cash = 5e7; assert.ok(d.buyPad('makers')); assert.ok(!d.hall.choose('carver'), 'nobody twice'); assert.ok(d.hall.choose('guard'));
  assert.strictEqual(D.MAKERS.length, 5); assert.ok(D.MAKERS.length > m.max, 'some have to stay out: that is the choice');
  // each does what its line says, and nothing else does
  const per = id => D.MAKERS.find(x => x.id === id).per, on = id => { const k = camp(); k.S.pads.makers = { lv: 1, paid: 0 }; if (id) assert.ok(k.hall.choose(id)); k.ev.length = 0; return k; };
  const sale = (id, kind) => on(id).saleValue([kind, 9]); near(sale('carver', 'furn') / sale('', 'furn'), 1 + per('carver')); near(sale('carver', 'plank'), sale('', 'plank')); ['fiddler', 'guard', 'garden', 'clerk'].forEach(id => near(sale(id, 'furn'), sale('', 'furn')));
  const own = id => { const k = on(id); k.S.pads.cashier.lv = 0; put(k, D.MARKET.sell[0], D.MARKET.sell[1]); let v = 0; for (let i = 0; i < 600 && !v; i++) { while (k.S.p.stack.length < 20) k.S.p.stack.push(['plank', 3]); k.step(0.1, null); k.ev.forEach(e => { if (e.e === 'sell' && !v) v = e.v; }); k.ev.length = 0; } return v; }; near(own('fiddler') / own(''), 1 + per('fiddler'), 1e-6, 'served by you');
  const crew = id => { const k = on(id); put(k, -2, 11); run(k, 200); let n = 0, v = 0; for (let i = 0; i < 900 && !n; i++) { k.step(0.1, null); k.ev.forEach(e => { if (e.e === 'sell' && !n) { n = 1; v = e.v; } }); k.ev.length = 0; } return v; }; near(crew('fiddler'), crew(''), 1e-6, 'not what the cashier sells');
  const away = id => { const k = on(id); put(k, -2, 11); run(k, 200); k.touch(1.7e12); return k.offline(1.7e12 + 3600e3).paid; }; near(away('guard') / away(''), 1 + per('guard'), 1e-3); near(away('fiddler'), away(''), 1e-3);
  const back = id => { const k = on(id); k.S.pads.jack1.lv = 0; k.load(k.save()); if (id) assert.deepStrictEqual(k.S.hall, [id]); const t = D.TREES[0]; k.S.trees[0].hp = 0.01; put(k, t.x + 1, t.z); let n = 0; while (k.S.trees[0].st === 0 && n++ < 100) run(k, 0.1); n = 0; while (k.S.trees[0].st !== 0 && n++ < 3000) { k.S.p.stack.length = 0; run(k, 0.1); } return n; }; const g0 = back(''), g1 = back('garden'); assert.ok(g1 < g0 * 0.65, 'trees back in ' + g1 / 10 + ' s, not ' + g0 / 10);
  const box = on(''), pay = on('clerk'); [box, pay].forEach(k => run(k, 300)); if (box.S.ord && pay.S.ord) { pay.S.ord.pay = box.S.ord.pay = 1000; assert.strictEqual(box.orderPay(), 1000); assert.strictEqual(pay.orderPay(), 2000); pay.S.ord.got = pay.S.ord.n - 1; } else assert.fail('no order');
  { let got = 0; const k0 = pay.S.ord.n; for (let i = 0; i < 3000 && !got; i++) { put(pay, 0, 11); pay.step(0.1, null); pay.ev.forEach(e => { if (e.e === 'order') got = e.pay; }); pay.ev.length = 0; } assert.ok(k0 && got === 2000, 'the order paid ' + got); }
  // kept in the save, gone with the camp; an edited save can't put more in than it has floors
  const s = JSON.parse(JSON.stringify(d.save())), e = fresh(); e.load(s); assert.deepStrictEqual(e.S.hall, ['carver', 'guard']); assert.ok(!e.hall.wants());
  [['carver', 'carver', 'nobody', 'garden', 'clerk'], 'x', 7, null, {}].forEach(h => { s.hall = h; const k = fresh(); k.load(s); assert.ok(Array.isArray(k.S.hall) && k.S.hall.length <= 2 && new Set(k.S.hall).size === k.S.hall.length && k.S.hall.every(x => D.MAKERS.some(q => q.id === x)), JSON.stringify(k.S.hall)); });
  delete s.hall; const old = fresh(); old.load(s); assert.deepStrictEqual(old.S.hall, []); d.S.run = 1e8; assert.ok(d.doLegacy()); assert.ok(!d.S.hall.length && !d.padLv('makers'), 'the next camp chooses again');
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
test('Auto-Collect: a new game gets past "Collect your money" though the counter is emptied before you can', () => {
  const c = fresh(); c.setPerks({ auto: true }); const seen = [];
  for (let i = 0; i < 30 * 90; i++) { const s = c.S, g = c.goal(); let mx = 0, mz = 0; if (g && !g.here) { const dx = g.x - s.p.x, dz = g.z - s.p.z, d = Math.hypot(dx, dz), r = g.kind === 'tree' ? g.r + 0.9 : 0.4; if (d > r) { mx = dx / d; mz = dz / d; } }
    if (c.padAt() && s.cash >= c.padLeft(c.padAt().id)) c.putIn(); c.step(1 / 30, { mx, mz }); c.ev.length = 0; if (!seen.includes(s.tut)) seen.push(s.tut); }
  assert.strictEqual(c.S.tut, 6, 'steps seen: ' + seen); assert.ok(c.S.stats.pads > 0);
});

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

// three.js and the camp's shapes, without a page
function shapes() {
  const vm = require('vm'), fs = require('fs'), ctx2 = new Proxy({}, { get: (o, k) => k in o ? o[k] : () => ({ addColorStop() {}, data: [] }), set: (o, k, v) => (o[k] = v, true) });
  const w = vm.createContext({ console, document: { createElement: () => ({ getContext: () => ctx2, style: {} }), addEventListener() {} } }); w.window = w; w.self = w;
  [__dirname + '/../../lib/three/r187/three.min.js'].concat(['data', 'craft', 'models', 'trees', 'folk', 'yard'].map(f => __dirname + '/js/' + f + '.js')).forEach(f => vm.runInContext(fs.readFileSync(f, 'utf8'), w)); return w;
}
test('people are drawn in one go each, share what they can, and every part of them still moves', () => {
  const w = shapes(), M = w.HW.Models, T3 = w.THREE, seen = g => { const l = []; (function go(o) { if (!o.visible) return; if (o.isMesh) l.push(o); o.children.forEach(go); })(g); return l; };
  const cust = (shirt, o) => Object.assign({ shirt, plaid: false, hatKind: 'none', noPack: true, axe: false, beard: '' }, o);
  const looks = [{}, { apron: '#6b3e1f', hatKind: 'hard', axe: false }, { clip: true }, cust('#ff0000'), cust('#00ff00', { style: 1, bun: true }), { plaid: false, cape: '#d8322f', glow: '#5a3c00', hatKind: 'crown', badge: '#ffffff' }];
  looks.forEach((l, i) => {
    const g = M.person(l), m = seen(g), u = g.userData; assert.strictEqual(m.length, 1, 'look ' + i + ' takes ' + m.length); assert.strictEqual(m[0], u.whole);
    const a = m[0].geometry.attributes, B = m[0].skeleton.bones; for (let j = 0; j < a.skinIndex.count; j++) assert.ok(a.skinIndex.getX(j) < B.length); [u.body, u.legL, u.legR, u.head, u.armL, u.armR].forEach(b => assert.ok(B.includes(b)));
    // each part's corners go where the part goes: turn the head and only the head's corners move
    const at = () => { g.updateMatrixWorld(true); m[0].skeleton.update(); const out = [], v = new T3.Vector3(); for (let j = 0; j < a.position.count; j += 7) { v.fromBufferAttribute(a.position, j).applyMatrix4(B[a.skinIndex.getX(j)].matrixWorld); out.push([a.skinIndex.getX(j), v.x, v.y, v.z]); } return out; };
    const p0 = at(); u.head.rotation.y = 1; const p1 = at(), hd = B.indexOf(u.head); let moved = 0; p0.forEach((q, j) => { const d = Math.hypot(q[1] - p1[j][1], q[2] - p1[j][2], q[3] - p1[j][3]); if (q[0] === hd) moved += d > 1e-3; else assert.ok(d < 1e-6); }); assert.ok(moved > 20);
    assert.ok(p0.every(q => q[2] > -0.1 && q[2] < 2.6 && Math.abs(q[1]) < 1.2 && Math.abs(q[3]) < 1.6), 'nothing left lying about');
  });
  const a = M.person(cust('#ff0000')), b = M.person(cust('#00ff00')); assert.strictEqual(a.userData.whole.geometry.attributes.position, b.userData.whole.geometry.attributes.position); assert.strictEqual(a.userData.whole.material, b.userData.whole.material);
  assert.ok(a.userData.whole.geometry.attributes.color.array.some((x, i) => x !== b.userData.whole.geometry.attributes.color.array[i]), 'in their own colours');
  const old = a.userData.whole.geometry; M.refold(a); assert.strictEqual(M.person(cust('#0000ff')).userData.whole.geometry, old, 'handed on to the next one');
  const you = M.person({}, true), y = seen(you); assert.strictEqual(y.length, 2); assert.ok(y.includes(you.userData.blade), 'your axe head is a shape of its own, so it can turn to gold');
});
test('the Great Lodge is drawn: every part of a floor adds something you can see, and past the last storey the rows turn gold', () => {
  const w = shapes(), look = n => { let v = 0, c = 0; w.HW.Models.lodge(6, 5, n).traverse(o => { if (!o.geometry) return; v += o.geometry.attributes.position.count; const q = o.geometry.attributes.color; if (q) for (let i = 0; i < q.array.length; i += 3) c += q.array[i] - q.array[i + 2]; }); return [v, c]; };
  for (let n = 1; n < 24; n++) assert.ok(look(n + 1)[0] > look(n)[0], 'part ' + (n + 1));
  for (let n = 24; n < 30; n++) assert.ok(look(n + 1)[1] !== look(n)[1] && look(n + 1)[0] === look(n)[0], 'gold ' + (n + 1));
});

test('the Great Lodge: +10% on sales a floor (three parts), never full, and it stands in every new camp', () => {
  const c = fresh(), v = c.saleValue(['plank', 1]); open(c, ['hills', 'star']);
  assert.ok(c.PAD.lodge.max >= 999); const c0 = c.padCost('lodge');
  c.S.pads.lodge = { lv: 15, paid: 0 }; near(c.saleValue(['plank', 1]), v * 1.5); near(c.padCost('lodge') / c0, Math.pow(2.2, 5), 0.02);
  c.S.run = 1e9; assert.ok(c.doLegacy() > 0); assert.strictEqual(c.padLv('lodge'), 15); assert.strictEqual(c.padLv('hills'), 0);
  const d = fresh(); d.load(c.save()); assert.strictEqual(d.padLv('lodge'), 15, 'and in the save');
  // a save from before the parts: its floors pay what they paid, and money put in for the next one is not lost
  const s2 = c.save(); s2.bal = 2; [[0, 0], [0, 2.9e17], [4, 0], [4, 5e18], [6, 1.2e18]].forEach(q => { const o = JSON.parse(JSON.stringify(s2)); o.pads.lodge = q; const e = fresh(); e.load(o);
    assert.ok(e.lodgeMult() >= 1 + 0.1 * q[0] - 1e-9 && e.padLv('lodge') >= q[0] * 3); let spent = e.S.pads.lodge ? e.S.pads.lodge.paid : 0; for (let l = q[0] * 3; l < e.padLv('lodge'); l++) spent += Math.ceil(c.PAD.lodge.c * Math.pow(c.PAD.lodge.g, l)); near(spent, q[1], 0.001);
    const f = fresh(); f.load(e.save()); assert.strictEqual(f.padLv('lodge'), e.padLv('lodge'), 'and only once'); });
  const old = i => 3e17 * Math.pow(2.2, i); for (let i = 0; i < 12; i++) { let sum = 0; for (let l = i * 3; l < i * 3 + 3; l++) sum += c.PAD.lodge.c * Math.pow(c.PAD.lodge.g, l); assert.ok(sum <= old(i) * 1.001, 'no floor is dearer than it was: ' + i); }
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
  // read. A new wood or machine does move it, for the few minutes until the average has caught up: those half minutes are
  // looked at on their own, so that it does not matter which minute the bot happens to open the Autumn Hills in
  // (which window a burst of sales falls in is luck too: started 15 s later the figure moved x1.60 in one of them long before the arrow took
  // turns, so one window may be wild and the next worst may not)
  const q = fresh(), moves = [], jumps = []; q.setPerks({}); let since = 1e9; bot(q, 600);
  for (let w = 0; w < 44; w++) { const a0 = q.cashFor(1800); let lo = a0, hi = a0, big = since < 240; for (let i = 0; i < 30; i++) { since++; bot(q, 1, e => { if (e.e === 'unlock' && /^(area|wood|build)$/.test(q.PAD[e.pad].kind)) { since = 0; big = true; } }); const v = q.cashFor(1800); lo = Math.min(lo, v); hi = Math.max(hi, v); } (big ? jumps : moves).push(Math.max(hi / a0, a0 / lo)); }
  const top = l => Math.max.apply(null, l); moves.sort((x, y) => x - y); assert.ok(moves.length > 20 && jumps.length > 3, moves.length + ' and ' + jumps.length); assert.ok(moves[moves.length >> 1] < 1.15 && moves[moves.length - 2] < 1.5 && top(moves) < 1.8 && top(jumps) < 2, 'within 30 s: usually x' + moves[moves.length >> 1].toFixed(2) + ', at most x' + top(moves).toFixed(2) + ', after a new wood x' + top(jumps).toFixed(2));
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
  // (and this one: whoever buys them at the start of a camp gets them there and then)
  assert.ok(c.buyLup('start')); assert.strictEqual(c.S.cash, D.LUP.find(u => u.id === 'start').cash[0], 'Head start pays at once'); assert.ok(c.buyLup('friends')); assert.deepStrictEqual(c.H.map(h => h.role), ['jack'], 'and Old friends come at once'); assert.strictEqual(c.S.run, 0, 'a gift is not earned: it counts for no Legacy');
  c.buyLup('start'); for (let i = 0; i < 2; i++) c.buyLup('friends'); assert.strictEqual(c.H.length, 3);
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
  for (let t = 0; t < 600 && forestAt == null; t++) bot(c, 1, e => { if (e.e === 'unlock' && e.pad === 'forest') forestAt = t; });
  assert.ok(forestAt != null); bot(c, 300);
  const sh = c.woodShare(); assert.ok(sh.length && sh[0].sp === 'oak', JSON.stringify(sh));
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
    const p = named(c), cash = c.S.cash, on = c.padAt(), small = on && c.small(on.id); if (p && last && p.id !== last && !bought) flips++; if (!p || p.id !== last) bought = false; last = p && p.id;
    let banked = false; bot(c, 0.1, e => { if (e.e === 'unlock') bought = true; if (e.e === 'bank') banked = true; });
    if (c.S.cash < cash - 1e-9 && !banked) { paid++; const at = c.padAt(); if (p && at && at.id !== p.id && !small) other.push(   // (small change, under 5% of your cash, is bought by standing still, level after level, whatever the pill says)
      (i / 600).toFixed(1) + ' min: pill ' + p.id + ', paid ' + at.id); }
  }
  assert.ok(paid > 100, 'paid ' + paid); assert.ok(other.length < paid * 0.02, other.length + ' of ' + paid + ' payments went elsewhere: ' + other.slice(0, 4).join('; '));
  assert.ok(/t\('A new camp earns ×\{x\}'[^\n]*Stand on the star/.test(pill), 'and a new camp says where to start it');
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

test('late in a camp the arrow gives you something to do: turns between the trees and the counter, and it pays', () => {
  // with a cashier and carriers the shelf is always full, and the arrow kept you at the counter for ten minutes out of ten
  const ids = D.PADS.filter(p => D.PADS.indexOf(p) <= D.PADS.findIndex(q => q.id === 'redwoods')).map(p => p.id), camp = () => { const c = fresh(); c.S.stats.sold = 1; c.S.tut = 6; open(c, ids); D.PADS.forEach(p => { if (c.S.pads[p.id] && p.max > 1) c.S.pads[p.id].lv = Math.min(p.max, 15); }); c.load(c.save()); run(c, 400); c.S.cash = 0; return c; };
  const c = camp(), was = {}, st = c.step; let still = 0, row = 0, long = 0, turns = 0, last = '';
  c.step = (dt, i) => { const x = c.S.p.x, z = c.S.p.z; st(dt, i); c.S.cash = 0; const g = c.goal(), k = g.kind + (g.st || ''); was[k] = (was[k] || 0) + dt; if (k !== last && /tree|sell/.test(k)) { turns++; last = k; } if (Math.hypot(c.S.p.x - x, c.S.p.z - z) < 0.01 && c.S.p.chop < 0) { row += dt; long = Math.max(long, row); } else row = 0; };
  const l0 = c.S.life; bot(c, 600); const got = c.S.life - l0;
  assert.ok(was.tree > 120 && was.sell > 60 && turns >= 12, JSON.stringify(was) + ' ' + turns); assert.ok(long < 60, 'never a minute on one spot: ' + long.toFixed(0) + ' s');
  const d = camp(), l1 = d.S.life; put(d, -30, 5); for (let i = 0; i < 6000; i++) { d.step(0.1, null); d.S.cash = 0; d.ev.length = 0; } assert.ok(got > 1.25 * (d.S.life - l1), 'x' + (got / (d.S.life - l1)).toFixed(2) + ' of what doing nothing brings');
  console.log('     a late ten minutes by the arrow: x' + (got / (d.S.life - l1)).toFixed(2) + ' of doing nothing, trees ' + was.tree.toFixed(0) + ' s, counter ' + was.sell.toFixed(0) + ' s, ' + turns + ' turns');
  // before there is a cashier somebody has to serve: it stays
  const e = fresh(); e.S.stats.sold = 1; e.S.tut = 6; open(e, ['trees1', 'jack1', 'carry', 'forest']); run(e, 200); e.S.cash = 0; put(e, D.MARKET.sell[0], D.MARKET.sell[1]); run(e, 0.3); if (e.C.length && e.S.mk.stock.length >= 5) assert.strictEqual(e.goal().kind, 'sell');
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
  const has = s => es.includes("'" + s + "':") || es.includes('"' + s + '":');
  // and the ones picked inside the brackets: t(one ? 'this' : 'that')
  for (const m of src.matchAll(/\bt\(([^'"(),]*(?:'\w+' )?\? ?[^()]*)\)/g)) for (const q of m[1].matchAll(/[?:] ('((?:[^'\\]|\\.)*)'|"([^"]*)")/g)) { const s = q[2] || q[3]; if (!has(s)) miss.push(s); }
  D.PADS.concat(D.AREAS, D.LUP, D.MAKERS).forEach(p => [p.name, p.desc].forEach(s => { if (s && !has(s)) miss.push(s); }));
  assert.ok(!/impulso/i.test(es), 'a boost is a potenciador, as in the shop'); assert.ok(!/\bpases\b/i.test(es) && !/passes/i.test(src.match(/function renderLegacy[\s\S]*?function openLegacy/)[0]), 'no word of passes: there are none to buy yet');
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

// a camp with everything as far as the bridge and the log run
function farCamp() { const c = fresh(); c.S.stats.sold = 1; c.S.tut = 6; open(c, ['trees1', 'jack1', 'carry', 'cashier', 'sawyer', 'forest', 'jack2', 'workshop', 'hills', 'cherry', 'bridge', 'logrun']); c.S.inc = 1000; c.S.incT = D.INC; return c; }

test('big orders: once the hills are open two shops ask, and the one that was next anyway is what doing nothing gets you', () => {
  const plain = fresh(); open(plain, ['trees1', 'forest', 'workshop']); plain.step(0.1, null); plain.S.ord.got = plain.S.ord.n; plain.S.ord.t = 200; plain.step(0.1, null); assert.strictEqual(plain.orderPick(), null, 'one shop before the hills');
  const next = (c, a, f) => { c.S.ord.a = a; c.S.ord.f = f; c.S.ord.got = c.S.ord.n; c.S.ord.t = 239.9; c.ev.length = 0; c.step(0.1, null); return c.orderPick(); }, seen = {}, c = farCamp(); c.step(0.1, null);
  for (let i = 0; i < 12; i++) {
    const w = c.S.ord.r == null ? c.S.ord.w : c.S.ord.r, p = next(c, 200, 100); assert.ok(p && p.a === c.S.ord && p.b.w !== p.a.w && D.ORDER.who[p.b.w], 'two different shops');
    assert.ok(c.ev.some(e => e.e === 'orderPick' && e.a === p.a.w && e.b === p.b.w)); assert.strictEqual(p.a.w, (w + 1) % D.ORDER.who.length, 'the shops still take turns'); near(p.a.pay, c.cashFor(D.ORDER.pay), p.a.pay * 0.02);
    seen[(p.b.k || 'any') + (p.b.secs ? ' fast' : p.b.n > p.a.n * 2 ? ' big' : '')] = 1; assert.ok(p.b.pay > p.a.pay, 'the harder one pays more');
    if (i % 2) assert.ok(c.orderChoose(true)); }
  assert.deepStrictEqual(Object.keys(seen).sort(), ['any big', 'any fast', 'furn', 'plank'], 'four sorts take turns');
  // time runs out: the first one stands, nothing is lost
  next(c, 200, 100); const a = JSON.stringify([c.S.ord.w, c.S.ord.n, c.S.ord.pay]); c.S.ord.got = 0; for (let t = 0; t < D.ORDER.pick + 1; t++) for (let k = 0; k < 10; k++) c.step(0.1, null); assert.strictEqual(c.orderPick(), null); assert.strictEqual(JSON.stringify([c.S.ord.w, c.S.ord.n, c.S.ord.pay]), a); assert.ok(!c.orderChoose(true));
  // a camp that sells hardly any furniture is never asked for a hundred chairs
  const few = farCamp(); few.step(0.1, null); for (let i = 0; i < 9; i++) { const p = next(few, 100, 2); assert.notStrictEqual(p.b.k, 'furn'); }
});

test('big orders: only what was asked for counts, a rush pays less when late, friends pay more and put up a sign; all of it is saved', () => {
  const c = farCamp(); c.step(0.1, null); const set = o => { c.S.ord = Object.assign({ w: 2, n: 50, got: 0, t: 0, pay: 1000, a: 0, f: 0 }, o); }, sold = () => [c.S.ord.a, c.S.ord.f || 0, c.S.ord.got];
  c.S.shops = []; put(c, -2, 11); set({ k: 'furn' }); run(c, 120); let [a, f, got] = sold(); assert.ok(a > 0); assert.strictEqual(got, f, 'chairs only'); set({ k: 'plank' }); run(c, 60); [a, f, got] = sold(); assert.strictEqual(got, a - f, 'planks only');
  // what is sold before you choose counts for either
  set({ a: 9, f: 4, got: 9, alt: { w: 5, n: 60, pay: 2000, k: 'plank' } }); assert.ok(c.orderChoose(true)); assert.deepStrictEqual([c.S.ord.w, c.S.ord.n, c.S.ord.got, c.S.ord.pay], [5, 60, 5, 2000]);
  set({ secs: 200, late: 400, t: 199 }); assert.strictEqual(c.orderPay(), 1000); c.S.ord.t = 201; assert.strictEqual(c.orderPay(), 400, 'late');
  set({}); c.S.shops = [0, 0, 4]; assert.strictEqual(c.orderPay(), 1200); c.S.shops[2] = 99; assert.strictEqual(c.orderPay(), 1000 * (1 + D.ORDER.loyal * D.ORDER.most), 'never more than that');
  const signs = []; c.S.shops = []; for (let i = 0; i < 18; i++) { set({ got: 50 }); c.ev.length = 0; c.step(0.01, null); const e = c.ev.find(q => q.e === 'order'); assert.strictEqual(e.w, 2); if (e.sign) signs.push([c.S.shops[2], e.sign]); } assert.deepStrictEqual(signs, D.ORDER.signs.map((n, i) => [n, i + 1])); assert.strictEqual(c.shopSign(2), 3); assert.strictEqual(c.shopSign(0), 0);
  set({ k: 'furn', secs: 200, late: 300, r: 1, alt: { w: 5, n: 60, pay: 2000, k: 'plank' } }); const o = JSON.parse(JSON.stringify(c.save())), d = make(); d.load(o); assert.deepStrictEqual([d.S.ord.k, d.S.ord.secs, d.S.ord.late, d.S.ord.r, d.S.ord.alt], ['furn', 200, 300, 1, { w: 5, n: 60, pay: 2000, k: 'plank' }]); assert.deepStrictEqual(d.S.shops, c.S.shops.map(n => n || 0));
  o.ord = { w: 1, n: 30, got: 2, t: 5, pay: 10, k: 'gold', secs: 'x', alt: { w: 77, n: 5 } }; o.shops = ['x', -4, 2.7, null]; const e = make(); e.load(o); assert.ok(!e.S.ord.k && !e.S.ord.secs && !e.S.ord.alt); assert.deepStrictEqual(e.S.shops.slice(0, 4), [0, 0, 2, 0]);
  const shops = c.S.shops.slice(); c.S.run = 1e12; c.doLegacy(); assert.deepStrictEqual(c.S.shops, shops, 'your friends stay in a new camp');
});

test('over the river: the bridge leads there and nowhere else, and only you use it', () => {
  const c = farCamp(), F = D.FAR, W = F.walk; assert.ok(c.walkable(F.run.x, 14.5) && c.walkable(27, 18.5)); [[30, 14.5], [36, 14.5], [27, 15.5], [17, 20], [42, 20], [27, 24.5]].forEach(p => assert.ok(!c.walkable(p[0], p[1]), 'the river and the fence: ' + p));
  let t = 0; put(c, 10, 9); while (Math.hypot(c.S.p.x - 21.8, c.S.p.z - 18.6) > 0.8 && t < 60) { c.step(0.1, walkTo(c, [21.8, 18.6], 0.3)); t += 0.1; } assert.ok(t < 25, 'across the bridge in ' + t.toFixed(0) + ' s'); while (Math.hypot(c.S.p.x - 10, c.S.p.z - 9) > 0.8 && t < 90) { c.step(0.1, walkTo(c, [10, 9], 0.3)); t += 0.1; } assert.ok(t < 50, 'and back');
  const no = fresh(); open(no, ['trees1', 'forest', 'workshop', 'hills', 'cherry']); assert.ok(!no.walkable(F.run.x, 14.5) && !no.walkable(27, 18.5)); assert.ok(no.padVisible(no.PAD.bridge) && !no.padVisible(no.PAD.logrun), 'one after the other');
  assert.ok(F.plots.every(p => p[0] - 1.8 > F.rect[0] && p[0] + 1.8 < F.rect[1] && p[1] + 1.8 < F.rect[3] + 0.1), 'plots inside the fence'); assert.ok(F.plots.every(p => Math.hypot(p[0] - F.run.at[0], p[1] - F.run.at[1]) > F.near * 1.3), 'never at a plot and at the bell'); assert.ok(W[0] < F.run.x && W[1] > F.run.x);
  // everything built stays in a new camp, once its Oak Forest is open
  c.river.plant(0, 1); c.S.far.lv = 7; c.S.run = 1e12; c.doLegacy(); assert.ok(c.padDone('bridge') && c.padDone('logrun') && !c.river.open()); assert.strictEqual(c.S.far.lv, 7); assert.ok(c.S.far.p[0]); open(c, ['trees1', 'forest']); assert.ok(c.river.open() && c.river.runs());
});

test('giant trees: pick a seed, it grows (away too), a dozen swings bring it down; 24 kinds, a new one at once and then less and less often', () => {
  const c = farCamp(), F = D.FAR, V = c.river; assert.strictEqual(V.all, 24); assert.strictEqual(F.trees.length, V.all); assert.ok(new Set(F.trees).size === 24 && !V.ripe() && V.empty() === 3);
  put(c, F.plots[0][0], F.plots[0][1] - 1.7); c.step(0.1, null); assert.strictEqual(V.at(), 0); const cash = c.S.cash; assert.ok(V.plant(0, 0) && !V.plant(0, 1) && !V.plant(1, 9) && !V.plant(7, 0)); assert.strictEqual(c.S.cash, cash, 'seeds are free'); assert.strictEqual(V.at(), -1);
  run(c, 10); assert.ok(V.plot(0).left < 231 && V.plot(0).left > 228); c.touch(1e12); c.offline(1e12 + 100e3); assert.ok(V.plot(0).left < 131, 'it grows while you are away'); const s = JSON.parse(JSON.stringify(c.save())), d = make(); d.load(s); assert.deepStrictEqual(d.S.far, c.S.far);
  c.S.far.p[0][2] = 0; const before = c.S.cash, evs = []; let t = 0; while (c.S.far.p[0] && t < 30) { c.step(0.05, null); c.ev.forEach(e => { if (/ghit|giant/.test(e.e)) evs.push(e); }); c.ev.length = 0; t += 0.05; }
  assert.strictEqual(evs.filter(e => e.e === 'ghit').length, F.hits); const g = evs[evs.length - 1]; assert.ok(g.e === 'giant' && g.fresh && g.look === 0 && g.seen === 1); assert.ok(t < 8, 'felled in ' + t.toFixed(1) + ' s'); near(g.pay, c.cashFor(F.seeds[0].sec), g.pay * 0.2); assert.ok(c.S.cash >= before + g.pay * 0.99);
  // the axe you have changes how fast, never how many; and it does not matter how full your arms are
  c.S.pads.axe = { lv: 15, paid: 0 }; c.S.p.stack = []; while (c.S.p.stack.length < c.stackCap()) c.S.p.stack.push(['log', 1]); V.plant(0, 0); c.S.far.p[0][2] = 0; let h = 0; for (let i = 0; i < 300 && c.S.far.p[0]; i++) { c.step(0.05, null); h += c.ev.filter(e => e.e === 'ghit').length; c.ev.length = 0; } assert.strictEqual(h, F.hits);
  // every seed: which plantings bring a new kind
  const e = farCamp(), at = [[], [], []]; for (let n = 1; n <= 120; n++) for (let k = 0; k < 3; k++) { const nx = e.river.next(k), was = e.S.far.seen; e.S.far.p = [0, 0, 0]; assert.ok(e.river.plant(k, k)); const look = e.river.plot(k).look; assert.strictEqual(Math.floor(look / 8), k); if (!(was & (1 << look))) { at[k].push(n); assert.strictEqual(nx, 1, 'it said so'); } e.S.far.seen |= 1 << look; }
  at.forEach((a, k) => assert.deepStrictEqual(a, F.seeds[k].at)); assert.ok(F.seeds.every(q => q.at.length === F.kinds)); assert.strictEqual(e.river.seen(), 24); assert.strictEqual(e.river.next(0), 0);
  [null, 5, 'x', [], { p: 'x', n: 4, seen: -1, lv: NaN, w: 1e99 }, { p: [[9, 0, 5], [0, 99, 5], [1, 2, 'x']], n: [1, 'a'], seen: 1e30, w: -5 }].forEach(b => { s.far = b; const q = make(); q.load(s); q.step(0.1, null); q.river.plant(0, 0); run(q, 2); assert.ok(isFinite(q.S.cash) && q.river.seen() >= 0 && q.river.wait() <= F.run.every); });
});

test('the log run: catch by standing in the way, it pays for what you caught, something new after so many good ones, and nothing to lose', () => {
  const c = farCamp(), F = D.FAR.run, V = c.river; assert.ok(V.canRun()); put(c, F.at[0], F.at[1]); assert.ok(V.atRun());
  const go = hands => { c.S.far.w = 0; put(c, F.x, 14.6); assert.ok(V.start() && !V.start()); let t = 0, end = null; while (V.running() && t < 90) { c.step(0.05, hands ? farHands(c, 0) : (put(c, 0, 9), null)); c.ev.forEach(e => { if (e.e === 'runEnd') end = e; }); c.ev.length = 0; t += 0.05; } assert.ok(t < 60 && end, 'over in ' + t.toFixed(0) + ' s'); return end; };
  const r = go(true); assert.ok(r.got >= r.of * 0.9 && r.good, r.got + ' of ' + r.of); near(r.pay, c.cashFor(F.sec) * Math.min(1, r.got / r.of), r.pay * 0.1); assert.strictEqual(c.S.far.lv, 1); assert.ok(!V.canRun() && V.wait() > F.every - 2);
  const none = go(false); assert.ok(!none.good && none.got === 0 && none.pay === 0); assert.strictEqual(c.S.far.lv, 1, 'a bad one costs nothing');
  // every level can be done well by a test player who knows the rule of that level
  F.levels.forEach((L, i) => { c.S.far.lv = L.from; const e = go(true); assert.ok(e.got / e.of >= F.good, L.name + ': ' + e.got + ' of ' + e.of); assert.strictEqual(V.twist(L.from), L); if (i) { c.S.far.lv = L.from - 1; assert.strictEqual(V.toNew(), 1); assert.ok(go(true).fresh, 'something new next time'); } });
  c.S.far.w = 0; V.start(); const s = c.save(); c.load(JSON.parse(JSON.stringify(s))); assert.ok(!V.running(), 'a run does not survive a load, and costs nothing'); assert.ok(V.canRun()); c.river.start(); c.touch(1e12); c.offline(1e12 + 60e3); assert.ok(!V.running());
});

test('over the river on the page: the same button and keys, every name in Spanish, a picture on every pad', () => {
  const fs = require('fs'), rd = f => fs.readFileSync(__dirname + '/' + f, 'utf8'), g = rd('js/game.js'), h = rd('index.html'), w = rd('js/world.js'), es = rd('es.js'), has = s => es.includes("'" + s + "':") || es.includes('"' + s + '":');
  [].concat(D.FAR.trees, D.FAR.seeds.map(q => q.name), D.FAR.run.levels.map(q => q.name), D.ORDER.who).forEach(s => assert.ok(has(s), 'no Spanish for ' + s)); assert.strictEqual(D.ORDER.ico.length, D.ORDER.who.length);
  const PICT = eval('(' + w.match(/PICT = (\{[\s\S]*?\});/)[1] + ')'); D.PADS.forEach(p => assert.ok(PICT[p.id] || PICT[p.kind] || PICT[p.st] || PICT[p.kind + ' ' + p.st], 'no picture for ' + p.id));
  assert.ok(h.indexOf('js/river.js') < h.indexOf('js/core.js') && h.indexOf('js/bank.js') < h.indexOf('js/world.js') && h.indexOf('js/bank.js') > 0); ['pk0', 'pk1', 'pk2', 'padBtn'].forEach(id => assert.ok(h.includes('id="' + id + '" type="button" ' + (id === 'padBtn' ? 'hidden ' : '') + 'data-no-ad-refresh'), id));
  assert.ok(+h.match(/\.pk\{[^}]*min-height:(\d+)px/)[1] >= 44, 'thumbs'); assert.ok(/if \(padOn === 'run'\) \{ if \(core\.river\.start\(\)\)/.test(g), 'E rings the bell'); assert.ok(/\(Digit\|Numpad\)\[123\]/.test(g));
  // a camp from before the button is told once what changed, a new one never
  assert.ok(/!firstVisit && S\(\)\.stats\.pads > 0 && !\(S\(\)\.tips & 16\)\) news\.push\(function \(\) \{ S\(\)\.tips \|= 16;/.test(g)); const o = JSON.parse(JSON.stringify(farCamp().save())); o.tips = 16; const c = make(); c.load(o); assert.strictEqual(c.S.tips & 16, 16, 'and it is remembered');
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
  // twelve minutes into a first camp, played by the bot (from a quarter of an hour on the Autumn Hills are open and every job can be done);
  // and a camp with everything in it but the last areas' best axe
  const a = fresh(); bot(a, 720); a.S.p.stack = []; put(a, 3, 1); const e0 = day(a.save());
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
    day(c, 0); run(c, 2); day(c, 4); run(c, 2); assert.strictEqual(c.house.left(), 13, 'a clock turned back and forth gives nothing'); day(c, 90); run(c, 2); assert.strictEqual(c.house.left(), HO.parts.length * 2, 'the whole house, and all of it to make over');
    assert.strictEqual(c.house.built(), 0); assert.strictEqual(new Set(HO.parts.map(p => p[0])).size, HO.parts.length);
  });
  test('treehouse: three new pieces a day at first, then two, then one, however the days are split up, and a save with more waiting keeps them', () => {
    const c = hills(), n = [c.house.left()]; for (let d = 1; d <= 12; d++) { day(c, d); run(c, 2); n.push(c.house.left()); }
    assert.deepStrictEqual(n, [1, 4, 7, 10, 13, 15, 17, 19, 20, 21, 22, 23, 24]); { const z = hills(); [31, 32, 60].forEach((d, i) => { day(z, d); run(z, 2); assert.strictEqual(z.house.left(), [43, 44, 44][i], 'the last one on day 32'); }); }
    n.forEach((x, d) => { if (!d) return; const k = hills(); day(k, d); run(k, 2); assert.strictEqual(k.house.left(), x, d + ' days away'); });
    // the faster days of before: 19 pieces by day 6, two of them built; they all stay, and the next days bring one each
    const o = c.save(); o.th.d -= 6; o.th.o = 19; o.th.n = 2; o.th.w = ['pine', 'oak']; const k = fresh(); k.load(JSON.parse(JSON.stringify(o))); day(k, 6); run(k, 2);
    assert.strictEqual(k.house.built(), 2); assert.strictEqual(k.house.left(), 17); day(k, 7); run(k, 2); assert.strictEqual(k.house.left(), 18); day(k, 12); run(k, 2); assert.strictEqual(k.house.left(), 23);
  });
  // (until December 2026 every piece was two hundred logs and five nails: 80 to 180 s each, 39 to 43 minutes in all)
  test('treehouse: short jobs of six kinds, no two in a row alike, and at least a third less work in all than before; +1% on every sale for good', () => {
    const J = HO.parts.map(p => p[2]); J.forEach((j, i) => { assert.ok(/^(log|wood|plank|furn|nail|paint)$/.test(j), j); assert.ok(!i || j !== J[i - 1], HO.parts[i][0] + ' is the same job as the one before'); }); assert.strictEqual(new Set(J).size, 6); assert.ok(new Set(J.slice(0, 7)).size === 6, 'all six in the first few days');
    const far = {}; D.PADS.forEach(p => { far[p.id] = Math.min(p.max || 1, 10); });
    [['when the hills open', () => hills()], ['every area open', () => { const c = hills(null, 3); Object.keys(far).forEach(k => { c.S.pads[k] = { lv: far[k], paid: 0 }; }); c.load(c.save()); day(c, 0); run(c, 5); return c; }]].forEach(([name, mk]) => {
      const c = mk(); c.S.th.o = HO.parts.length; const t = HO.parts.map((p, i) => build(c, i + 1)), all = t.reduce((a, b) => a + b, 0); console.log('     treehouse, ' + name + ': ' + (all / 60).toFixed(1) + ' min, pieces ' + Math.round(Math.min.apply(null, t)) + ' to ' + Math.round(Math.max.apply(null, t)) + ' s');
      t.forEach((x, i) => assert.ok(x > 8 && x < 100, name + ', ' + HO.parts[i][0] + ': ' + Math.round(x) + ' s')); assert.ok(all < 39 * 60 * 2 / 3, name + ': ' + (all / 60).toFixed(1) + ' min'); near(c.house.mult(), 1 + HO.parts.length * HO.per);
    });
    // made of what was brought; a piece that was only nailed matches the one before it
    const c = hills(null, 1); build(c, 1, ['oak']); build(c, 2); assert.deepStrictEqual(c.S.th.w, ['oak', 'oak'], 'the floor in oak, and the ladder to match');
    // the raise is on real sales: the same customer, the same plank, with and without it
    const pay = n => { const k = hills(); k.S.th.n = n; k.S.th.o = Math.max(1, n); k.S.th.w = Array(n).fill('pine'); let v = 0; run(k, 5); k.C.forEach(q => { q.k = 'plank'; }); k.S.p.stack = Array.from({ length: 12 }, () => ['plank', 3]); put(k, D.MARKET.sell[0], D.MARKET.sell[1]); for (let i = 0; i < 300 && !v; i++) { k.step(0.1, null); k.ev.forEach(e => { if (e.e === 'sell' && !v) v = e.v / k.badges.mult(); }); k.ev.length = 0; } return v; };
    const v0 = pay(0), v20 = pay(20); assert.ok(v0 > 0); near(v20 / v0, 1 + 20 * HO.per, 1e-6);
  });
  // a camp with pieces to build, at the first piece with this job
  const at = (job, camp) => { const c = hills(null, camp == null ? 1 : camp), n = HO.parts.findIndex(p => p[2] === job); c.S.th.n = n; c.S.th.o = HO.parts.length; c.S.th.w = Array(n).fill('oak'); run(c, 2); assert.strictEqual(c.house.now().job, job); return c; };
  test('treehouse: only the player builds it: the helpers and time away add nothing, and each piece takes only what it asks for', () => {
    const c = hills(null, 1); put(c, 0, 11); run(c, 400); assert.ok(c.S.th.g === 0 && c.S.th.n === 0); c.touch(NOON); c.offline(NOON + 3 * 3600e3); assert.ok(c.S.th.g === 0 && c.S.th.n === 0);
    c.S.p.stack = [['plank', 3], ['furn', 9], ['log', 1]]; put(c, HO.drop[0], HO.drop[1]); run(c, 3); assert.deepStrictEqual(c.S.p.stack.map(x => x[0]), ['plank', 'furn']); assert.strictEqual(c.S.th.g, 1);
    // no more logs than it asks for: with the last one it stands
    const of = c.S.th.of; c.S.p.stack = Array.from({ length: of + 5 }, () => ['log', 1]); run(c, 60); assert.strictEqual(c.S.p.stack.length, 6); assert.strictEqual(c.house.built(), 1);
    // the ladder is nails and nothing to carry: one spot at a time, a second of standing there each, and walking past is not enough
    assert.ok(!c.house.wants()); const q = c.house.spot(); assert.ok(q); run(c, 5); assert.strictEqual(c.S.th.h, 0); put(c, q[0], q[1]); run(c, 0.5); assert.strictEqual(c.S.th.h, 0); run(c, 1); assert.strictEqual(c.S.th.h, 1); assert.notDeepStrictEqual(c.house.spot(), q);
    // the other jobs take their own kind out of a mixed armful, and leave the rest
    [['plank', x => x[0] === 'plank'], ['furn', x => x[0] === 'furn'], ['wood', (x, k) => x[0] === 'log' && k.spOf(x[1]) === k.house.now().sp]].forEach(([job, right]) => {
      const k = at(job), arms = [['plank', 3], ['plank', 15], ['furn', 9], ['furn', 45], ['log', 1], ['log', D.SPECIES.oak.v], ['log', D.SPECIES.maple.v]], left = arms.filter(x => !right(x, k)); assert.ok(left.length < arms.length, job); k.S.p.stack = arms.slice(); put(k, HO.drop[0], HO.drop[1]); run(k, 4); assert.deepStrictEqual(k.S.p.stack, left, job); assert.strictEqual(k.S.th.g, arms.length - left.length);
    });
  });
  test('treehouse: goods it has no use for stay in your arms and it says so once a visit; a wood asked for is one you can cut and never the wood of the piece before', () => {
    const c = at('plank'), said = secs => { let l = []; for (let i = 0; i < secs * 10; i++) { c.step(0.1, null); l = l.concat(c.ev.filter(e => e.e === 'houseNo')); c.ev.length = 0; } return l; };
    c.S.p.stack = [['log', 1], ['furn', 9]]; put(c, HO.drop[0], HO.drop[1]); const l = said(8); assert.strictEqual(l.length, 1); assert.strictEqual(l[0].job, 'plank'); assert.strictEqual(c.S.p.stack.length, 2); put(c, HO.drop[0], HO.drop[1] + 4); said(1); put(c, HO.drop[0], HO.drop[1]); assert.strictEqual(said(3).length, 1, 'the next visit'); c.S.p.stack = []; put(c, HO.drop[0], HO.drop[1] + 4); said(1); put(c, HO.drop[0], HO.drop[1]); assert.strictEqual(said(3).length, 0, 'with empty arms there is nothing to say');
    HO.parts.forEach((p, n) => { if (p[2] !== 'wood') return; ['pine', 'oak', 'maple'].forEach(w => { const k = hills(null, 1); k.S.th.n = n; k.S.th.o = n + 1; k.S.th.w = Array(n).fill(w); run(k, 2); const sp = k.house.now().sp; assert.ok(sp !== w && k.woodsOn().includes(sp), p[0] + ' after ' + w + ': ' + sp); run(k, 30); assert.strictEqual(k.house.now().sp, sp, 'and it does not change its mind'); }); });
  });
  test('treehouse: paint: four pots, the one you stop at is the color, then a dab at each spot; walking past a pot chooses nothing', () => {
    const c = at('paint'), n = c.house.now().n, pots = c.house.pots(); assert.strictEqual(new Set(pots.map(p => p.sp)).size, 4); assert.ok(!c.house.spot() && !c.house.wants());
    const p = pots[2]; put(c, p.x - 3, p.z); c.S.p.vx = c.moveSpeed(); run(c, 0.9, { mx: 1, mz: 0 }); assert.strictEqual(c.house.pots().length, 4); put(c, p.x, p.z); run(c, 1); assert.strictEqual(c.S.th.c, p.sp); assert.strictEqual(c.house.pots().length, 0);
    const d = fresh(); d.load(JSON.parse(JSON.stringify(c.save()))); day(d, 0); run(d, 2); assert.strictEqual(d.house.now().sp, p.sp, 'the choice is saved'); let k = 0; while (c.house.built() === n && k++ < 20) { const q = c.house.spot(); put(c, q[0], q[1]); run(c, 1.2); } assert.strictEqual(k, HO.dabs); assert.strictEqual(c.S.th.w[n], p.sp);
    HO.paints.forEach(x => assert.ok(D.SPECIES[x[0]].plank && ES[x[1]], x.join()));
  });
  test('treehouse: a piece begun as two hundred logs and five nails ends in logs, as many as one takes now; whoever had brought that many finds it done', () => {
    const old = (g, h) => { const c = hills(null, 1), o = JSON.parse(JSON.stringify(c.save())); o.th = { d: c.S.th.d, o: 6, n: 3, w: ['pine', 'oak', 'pine'], g: g, of: 200, m: { oak: g }, h: h, r: 1 }; const d = fresh(); assert.ok(d.load(o)); day(d, 0); run(d, 2); return d; };
    const few = old(8, 0); assert.strictEqual(few.house.built(), 3); assert.ok(few.house.now().job === 'log' && few.house.now().got === 8 && few.S.th.of <= HO.max && few.S.th.of > 8, JSON.stringify(few.house.now())); few.S.p.stack = [['log', 1]]; put(few, HO.drop[0], HO.drop[1]); run(few, 2); assert.strictEqual(few.S.th.g, 9, 'any wood, as it said then');
    [[190, 0], [200, 0], [200, 3]].forEach(([g, h]) => { const d = old(g, h); assert.strictEqual(d.house.built(), 4, g + ' logs, ' + h + ' nails'); assert.strictEqual(d.S.th.w[3], 'oak'); });
  });
  test('treehouse: it stands in every new camp, a piece already begun never gets bigger, and saves carry it', () => {
    const c = hills(null, 1); build(c, 2); assert.strictEqual(c.house.now().job, 'plank'); c.S.p.stack = Array.from({ length: 9 }, () => ['plank', 3]); put(c, HO.drop[0], HO.drop[1]); run(c, 4); const g = c.S.th.g, of = c.S.th.of; assert.ok(g > 3 && of > g);
    const o = JSON.parse(JSON.stringify(c.save())), d = fresh(); assert.ok(d.load(o)); assert.deepStrictEqual(d.S.th, c.S.th); c.S.run = 1e12; assert.ok(c.doLegacy()); assert.strictEqual(c.house.built(), 2); assert.strictEqual(c.house.mult(), 1 + 2 * HO.per); assert.ok(!c.house.now(), 'the hills are shut again');
    day(c, 0); open(c, H4); day(c, 0); run(c, 2); assert.strictEqual(c.S.th.g, g, 'the planks already there stay'); assert.ok(c.S.th.of <= of, c.S.th.of + ' of ' + of);
    delete o.th; const e = fresh(); e.load(o); assert.strictEqual(e.S.th, null, 'an older save has none');
    [5, 'x', [], {}, { d: -1 }, { d: NaN }].forEach(b => { o.th = b; const k = fresh(); k.load(o); assert.strictEqual(k.S.th, null); }); o.th = { d: 20000, o: 999, n: 999, w: ['pine', 'gold!', 7], g: 1e9, of: 1e9, m: { pine: 1e9, x: 5 }, h: 99, r: -4, j: 'bomb', sp: 'x', c: 7 }; const k = fresh(); k.load(o); assert.deepStrictEqual(k.S.th.w, ['pine', 'pine', 'pine']); assert.ok(k.S.th.n === 3 && k.S.th.o === HO.parts.length * 2 && k.S.th.of <= HO.max && k.S.th.g <= k.S.th.of && k.S.th.h < HO.nails && !k.S.th.j && !k.S.th.sp && !k.S.th.c); day(k, 0); run(k, 5);
    ['nail', 'paint', 'wood', 'plank', 'furn'].forEach(j => { o.th = { d: 20000, o: 9, n: 4, w: ['pine', 'oak', 'oak', 'pine'], g: 5, of: 9, m: { oak: 5 }, h: 99, r: 0, j: j, sp: 'gold!', c: 'gold!' }; const k = fresh(); k.load(o); day(k, 0); run(k, 5); assert.ok(k.house.now() && k.house.now().got < k.house.now().of, j + ' ' + JSON.stringify(k.S.th)); });
  });
  test('treehouse: every spot can be walked to, none lies on another, on a pad, in a tree or in a wall; nobody saved where the maple grew is stuck', () => {
    const c = hills(null, 1); c.S.th.n = 10; c.S.th.o = 12; c.S.th.w = Array(10).fill('oak'); const solid = c.solids(), all = HO.spots.concat(HO.pots, [HO.drop, HO.ride, [HO.land[0], HO.land[2]]]);
    all.forEach((q, i) => { solid.forEach(b => assert.ok(q[0] < b[0] - 0.5 || q[0] > b[1] + 0.5 || q[1] < b[2] - 0.5 || q[1] > b[3] + 0.5, 'in a wall: ' + q)); D.TREES.forEach(t => assert.ok(Math.hypot(t.x - q[0], t.z - q[1]) > 1, 'in a tree: ' + q)); D.PADS.forEach(p => assert.ok(Math.hypot(p.x - q[0], p.z - q[1]) > 2, 'on ' + p.id + ': ' + q));
      put(c, 0, 11); c.S.p.ride = 0; for (let k = 0; k < 400 && Math.hypot(c.S.p.x - q[0], c.S.p.z - q[1]) > 0.5; k++) { const w = steer(c, c.S.p.x, c.S.p.z, q[0], q[1]), dx = w[0] - c.S.p.x, dz = w[1] - c.S.p.z, m = Math.hypot(dx, dz) || 1; c.step(0.1, { mx: dx / m, mz: dz / m }); } assert.ok(Math.hypot(c.S.p.x - q[0], c.S.p.z - q[1]) <= 0.6, 'cannot reach ' + q); });
    HO.spots.concat([HO.ride], HO.pots).forEach((q, i, a) => a.slice(0, i).forEach(b => assert.ok(Math.hypot(q[0] - b[0], q[1] - b[1]) > 1.6, q + ' and ' + b))); assert.ok(Math.hypot(HO.drop[0] - HO.ride[0], HO.drop[1] - HO.ride[1]) > 2.4);
    put(c, HO.at[0], HO.at[1] + 2.5); for (let i = 0; i < 40; i++) c.step(0.1, { mx: 0, mz: -1 }); assert.ok(c.S.p.z > HO.body[3] || c.S.p.x < HO.body[0] || c.S.p.x > HO.body[1], 'walked through the maple');
    put(c, HO.at[0], HO.at[1]); const o = c.save(), d = fresh(); d.load(o); for (let i = 0; i < 40; i++) d.step(0.1, { mx: 1, mz: 0.4 }); assert.ok(Math.hypot(d.S.p.x - HO.at[0], d.S.p.z - HO.at[1]) > 2, 'stuck in the maple');
  });
  test('treehouse: the zip line takes you from the foot of the ladder to the sawmill in under five seconds, with everything in your arms, and only once it is built', () => {
    const at = HO.parts.findIndex(p => p[0] === 'zip'), c = hills(null, 1); c.S.th.o = HO.parts.length; c.S.th.n = at; c.S.th.w = Array(at).fill('pine'); put(c, HO.ride[0], HO.ride[1]); run(c, 3); assert.ok(!(c.S.p.ride > 0) && c.S.p.x === HO.ride[0], 'no wire yet');
    c.S.th.n = at + 1; c.S.th.w.push('oak'); c.S.p.stack = [['plank', 3], ['log', 1]]; let t = 0, top = 0; while (t < 8 && !(t > 1.5 && !(c.S.p.ride > 0))) { c.step(0.1, { mx: 0, mz: 0 }); t += 0.1; top = Math.max(top, c.S.p.y || 0); }
    assert.ok(t < 5, t + ' s'); assert.ok(top > 3.5); assert.ok(Math.hypot(c.S.p.x - HO.land[0], c.S.p.z - HO.land[2]) < 0.1 && !c.S.p.y); assert.strictEqual(c.S.p.stack.length, 2); assert.ok(Math.hypot(HO.land[0] - D.STATIONS.saw.in[0], HO.land[2] - D.STATIONS.saw.in[1]) < 9, 'near the sawmill');
    put(c, HO.ride[0], HO.ride[1]); for (let i = 0; i < 4; i++) c.step(0.1, { mx: 1, mz: 0 }); assert.ok(!(c.S.p.ride > 0), 'walking past does not take you up');
  });
  test('treehouse: once it is finished it is made over, a piece a day: the same pieces by other jobs, +2% each, some income at once, in the wood they are given now', () => {
    const R = HO.parts.length, c = hills(null, 1); c.S.th.o = R; c.S.th.n = R; c.S.th.w = Array(R).fill('oak'); run(c, 2); assert.ok(!c.house.now() && c.house.built() === R && c.house.over() === 0); near(c.house.mult(), 1 + R * HO.per);
    let said = []; const step = (secs) => { for (let i = 0; i < secs * 10; i++) { c.step(0.1, null); said = said.concat(c.ev.filter(e => e.e === 'houseDay')); c.ev.length = 0; } };
    day(c, 1); step(2); assert.ok(said.length === 1 && said[0].over && said[0].first && said[0].n === 1, 'a save that was done long ago hears of it the next day'); day(c, 3); step(2); assert.ok(said.length === 2 && !said[1].first && said[1].n === 3); assert.strictEqual(c.house.now().id, 'floor'); assert.ok(c.house.now().over);
    const jobs = HO.parts.map((p, i) => { const k = hills(null, 1); k.S.th.n = R + i; k.S.th.o = R * 2; k.S.th.w = Array(R + i).fill('oak'); run(k, 2); const n = k.house.now(); assert.strictEqual(n.id, p[0]); return n.job; });
    jobs.forEach((j, i) => { assert.ok(j !== HO.parts[i][2], HO.parts[i][0] + ': the job it was the first time'); assert.ok(j !== (i ? jobs[i - 1] : HO.parts[R - 1][2]), HO.parts[i][0] + ': the job of the one before'); });
    // one of them, by hand: what it pays, what it is worth, and what the house is made of then
    const before = c.house.mult(), sec = c.cashFor(1); let ev = null, paid = 0, t = 0; while (c.house.over() < 1 && t < 200) { c.step(0.1, houseHands(c, ['pine'])); c.ev.forEach(e => { if (e.e === 'house') ev = e; if (e.e === 'grant' && e.why === 'house') paid += e.cash; }); c.ev.length = 0; t += 0.1; }
    assert.ok(ev && ev.over && !ev.all && ev.cash === paid && paid >= sec * HO.over.sec * 0.5 && t < 100, JSON.stringify(ev) + ' ' + Math.round(t) + ' s'); near(c.house.mult(), before + HO.over.per); assert.ok(c.house.has('zip') && c.house.has('star'), 'nothing of it is missing meanwhile');
    assert.strictEqual(c.house.look().length, R); assert.strictEqual(c.house.look()[0], c.S.th.w[R]); assert.strictEqual(c.house.look()[1], 'oak');
    const d = fresh(); assert.ok(d.load(JSON.parse(JSON.stringify(c.save())))); assert.deepStrictEqual(d.S.th.w, c.S.th.w); near(d.house.mult(), c.house.mult()); c.S.run = 1e12; assert.ok(c.doLegacy()); assert.strictEqual(c.house.over(), 1, 'and it stays in a new camp');
    const z = hills(null, 1); z.S.th.w = Array(R * 2 - 1).fill('oak'); z.S.th.n = R * 2 - 1; z.S.th.o = R * 2; run(z, 2); build(z, R * 2); assert.ok(!z.house.now() && z.house.left() === 0); near(z.house.mult(), 1 + R * (HO.per + HO.over.per));
    const g = read('js/game.js'), w = read('js/world.js'), y = read('js/treehouse.js'); assert.ok(/M\.lanterns\(/.test(w) && /M\.oldMaple\(bloom\)/.test(w)); const L = y.match(/var LINES = \[(.*)\];/)[1].match(/, (\d+)\](?=, \[\[|$)/g).map(s => +s.match(/\d+/)[0]); assert.strictEqual(L.reduce((a, b) => a + b, 0), R, 'a place in the tree for every lantern');
    ['Make over: {p}', 'Made over {a}/{b}: another piece tomorrow', 'Make your treehouse over!', 'Treehouse pieces to make over: {n}', '{n}: made over!', 'The old maple is in bloom!'].forEach(s => { assert.ok(g.includes("'" + s + "'"), s); assert.ok(ES[s], 'no Spanish: ' + s); });
  });
  test('treehouse: a drawing, a sound and Spanish for every piece, and the page loads it', () => {
    const y = read('js/treehouse.js'), h = read('index.html'), g = read('js/game.js'), w = read('js/world.js'); HO.parts.forEach(p => { assert.ok(new RegExp('\\n    ' + p[0] + ': function \\(b').test(y), 'no drawing: ' + p[0]); assert.ok(ES[p[1]], 'no Spanish: ' + p[1]); });
    assert.ok(h.indexOf('js/house.js') > h.indexOf('js/data.js') && h.indexOf('js/house.js') < h.indexOf('js/core.js') && h.indexOf('js/treehouse.js') > h.indexOf('js/yard.js') && h.indexOf('js/treehouse.js') < h.indexOf('js/world.js'));
    ['plank', 'dip', 'tap', 'nail', 'house', 'zip', 'zipEnd', 'hall'].forEach(e => assert.ok(w.includes("case '" + e + "':"), 'world: ' + e)); ['houseNew', 'houseDay', 'nail', 'house', 'dip', 'houseNo', 'star', 'door', 'hall'].forEach(e => assert.ok(g.includes("case '" + e + "':"), 'game: ' + e));
  });

  // ---- the camp badges (js/badges.js)
  test('badges: what you do yourself counts and what helpers do does not; the levels come once the hills are open, pay once, and stay in every new camp', () => {
    const c = hills(H4, 1); run(c, 2); assert.ok(c.badges.open() && !fresh().badges.open()); const lv0 = c.badges.total(), id = n => c.badges.count(n), n0 = D.BADGES.map(b => id(b.id));
    [{ e: 'fell', tree: 0, by: 2 }, { e: 'drop', st: 'saw', k: 'log', sp: 'pine', who: 1 }, { e: 'served', by: -2, c: 1, n: 1 }, { e: 'wake', h: 0, by: 'boss' }, { e: 'catch', k: 'duck' }].forEach(e => c.badges.hear(e)); assert.deepStrictEqual(D.BADGES.map(b => id(b.id)), n0, 'not the helpers, the foreman or a duck');
    [{ e: 'fell', tree: 0, by: -1 }, { e: 'drop', st: 'saw', k: 'log', sp: 'pine', who: -1 }, { e: 'served', by: -1, c: 1, n: 1 }, { e: 'wake', h: 0, by: 'you' }, { e: 'catch', k: 'gold' }, { e: 'job', done: 'x' }].forEach(e => c.badges.hear(e)); ['chop', 'log', 'serve', 'wake', 'job'].forEach(k => assert.strictEqual(id(k), n0[D.BADGES.findIndex(b => b.id === k)] + 1, k)); assert.strictEqual(id('catch'), n0[9] + 3);
    const b = D.BADGES[0]; c.S.bdg.c.chop = b.at[1]; let ev = [], paid = 0, sec = c.cashFor(1); const m = c.badges.mult(); for (let i = 0; i < 20; i++) { c.step(0.1, null); c.ev.forEach(e => { if (e.e === 'badge') ev.push(e); if (e.e === 'grant' && e.why === 'badge') paid += e.cash; }); c.ev.length = 0; }
    assert.ok(ev.length === 1 && ev[0].id === 'chop' && ev[0].n === 2 && ev[0].lv === 2 && ev[0].cash === paid && paid >= sec * D.BADGE.sec * 1.8, JSON.stringify(ev)); near(c.badges.mult(), m + 2 * D.BADGE.per); assert.ok(c.badges.total() === lv0 + 2);
    const d = fresh(); assert.ok(d.load(JSON.parse(JSON.stringify(c.save())))); assert.deepStrictEqual(d.S.bdg, c.S.bdg); let again = 0; for (let i = 0; i < 20; i++) { d.step(0.1, null); again += d.ev.filter(e => e.e === 'badge').length; d.ev.length = 0; } assert.strictEqual(again, 0, 'never twice'); const l = c.badges.level('chop'); c.S.run = 1e12; assert.ok(c.doLegacy()); assert.strictEqual(c.badges.level('chop'), l);
    // the goal box speaks of the one you are at work on, not of a fuller one
    const w = hills(H4, 1); w.S.bdg = { c: { wake: 29, chop: 280 }, l: { wake: 2, chop: 2 } }; run(w, 3); assert.strictEqual(w.badges.near().b.id, 'wake'); w.badges.hear({ e: 'fell', tree: 0, by: -1 }); run(w, 2); assert.ok(w.badges.near().b.id === 'chop' && w.badges.near().hot); run(w, 72); assert.ok(w.badges.near().b.id === 'wake' && !w.badges.near().hot);
  });
  test('badges: the ones that are due when the hills open pay for one, not twelve minutes of income in one go; a late save still gets the pay of a few', () => {
    const earned = { c: { wake: 9, chop: 160, serve: 60, log: 400 }, l: {} }, get = c => { let got = null; for (let i = 0; i < 60 && !got; i++) { c.step(0.1, null); got = c.ev.filter(e => e.e === 'badge')[0]; c.ev.length = 0; } return got; };
    const late = hills(H4, 1); late.S.bdg = JSON.parse(JSON.stringify(earned)); const b = get(late), one = late.cashFor(D.BADGE.sec); assert.ok(b.n >= 4 && b.cash > one * 3, JSON.stringify(b));
    const now = hills(H4, 1), th = now.S.th; now.S.prestiges = 0; now.S.bdg = JSON.parse(JSON.stringify(earned)); for (let i = 0; i < 15; i++) { now.S.th = null; now.step(0.1, null); } now.ev.length = 0; now.S.th = th; assert.ok(now.badges.open() && !now.badges.total());
    const a = get(now); assert.ok(a.n >= 4 && a.cash < now.cashFor(D.BADGE.sec) * 1.3, JSON.stringify(a)); now.S.bdg.c.chop = 1100; const next = get(now); assert.ok(next.n > 1 && next.cash > now.cashFor(D.BADGE.sec) * 1.7, 'later on they all pay: ' + JSON.stringify(next));
  });
  test('badges: every one has rising counts and levels without end, a picture and Spanish; a late save gets them in one go for the pay of a few, a broken one is harmless', () => {
    assert.strictEqual(new Set(D.BADGES.map(b => b.id)).size, D.BADGES.length); D.BADGES.forEach(b => { for (let l = 1; l < 40; l++) assert.ok(fresh().badges.need(b, l) > fresh().badges.need(b, l - 1), b.id + ' ' + l); assert.ok(b.ico && ES[b.name] && ES[b.text], b.id); }); assert.strictEqual(D.BADGES.find(b => b.id === 'house').at.slice(-1)[0], HO.parts.length * 2, 'the last one is the last piece');
    const o = JSON.parse(JSON.stringify(hills(H4, 1).save())); delete o.bdg; o.shops = [20, 20, 20, 20]; o.far = { cut: 200, p: [0, 0, 0] }; const k = fresh(); k.load(o); day(k, 0); const sec = k.cashFor(1); let ev = []; for (let i = 0; i < 20; i++) { k.step(0.1, null); ev = ev.concat(k.ev.filter(e => e.e === 'badge')); k.ev.length = 0; }
    assert.ok(ev.length === 1 && ev[0].n >= 10 && ev[0].cash <= Math.max(1, sec) * D.BADGE.sec * D.BADGE.most * 1.5, JSON.stringify(ev)); assert.ok(k.badges.near() === null || !k.badges.near().b.late);
    [5, 'x', [], { c: 7, l: 'q' }, { c: { chop: -4, log: NaN, x: 3 }, l: { chop: 1e99, serve: '3' } }].forEach(b => { o.bdg = b; const j = fresh(); j.load(JSON.parse(JSON.stringify(o))); run(j, 3); assert.ok(isFinite(j.badges.mult()) && j.badges.mult() < 2e4 && j.badges.list().every(x => x.k >= 0 && x.k <= 1), JSON.stringify(j.S.bdg)); });
    const g = read('js/game.js'), h = read('index.html'); assert.ok(g.includes("case 'badge':") && h.indexOf('js/badges.js') > h.indexOf('js/data.js') && h.indexOf('js/badges.js') < h.indexOf('js/core.js')); ['bgBody', 'bgClose', 'crBadges', 'sBadges', 'bgLn'].forEach(i => assert.ok(h.includes('id="' + i + '"') && g.includes("$('" + i + "')"), i));
    assert.ok(!/[^.\w]big\(/.test(g) && !/\b(?:var|let|const)[^;\n]*\bshortN\b/.test(g), 'a local variable of the same name hid the helper, and every frame failed while a badge had the line');
    ['{n} badge levels!', 'Your first camp badge!', '{b}: every sale pays 1% more. All badges are in the crew panel', 'Badge {b}, level {n}: +{m} and 1% more on every sale', 'Every new level pays cash and 1% more on every sale, for good. All your badges: +{p}% now', 'Your camp badges: +{p}% on every sale'].forEach(s => { assert.ok(g.includes("'" + s + "'"), s); assert.ok(ES[s], 'no Spanish: ' + s); }); ['Camp badges', 'Badges', 'Camp badges (B)'].forEach(s => assert.ok(ES[s], s));
  });

  // ---- the river boat (js/boat.js, js/gifts.js)
  const BO = D.BOAT, dock = (n, camp) => { const c = hills(null, camp); day(c, n || 1); run(c, 2); return c; };
  // everything it asks for, straight onto the boat; then the trip
  const fill = c => { c.boat.wish().forEach(w => { for (let i = w.got; i < w.of; i++) c.boat.take([w.k, w.sp ? D.SPECIES[w.sp].v : 1]); }); }, sail = c => { fill(c); c.boat.pass(BO.trip); run(c, 2); }, collect = c => { put(c, BO.drop[0], BO.drop[1]); run(c, 1); put(c, 0, 6); };
  test('boat: it comes the day after the hills open, waits for as long as it takes, and is never there before the hills and the workshop', () => {
    const a = fresh(); a.S.stats.sold = 1; day(a, 5); open(a, ['trees1', 'jack1', 'carry', 'forest', 'workshop']); day(a, 5); run(a, 3); assert.ok(!a.S.boat && !a.boat.here());
    const c = hills(); assert.ok(c.S.boat && !c.boat.here(), 'not on the first day'); run(c, 60); assert.ok(!c.boat.here()); const evs = []; day(c, 1); for (let i = 0; i < 30; i++) { c.step(0.1, null); evs.push(...c.ev.map(e => e.e)); c.ev.length = 0; } assert.ok(c.boat.here() && evs.filter(e => e === 'boatNew').length === 1);
    const w = JSON.stringify(c.boat.wish()); day(c, 60); run(c, 5); assert.strictEqual(JSON.stringify(c.boat.wish()), w, 'two months later it is the same wish'); assert.strictEqual(c.boat.got(), 0);
    // somebody who already knows the hills has it at once; whoever has only the first piece of the treehouse waits a day
    const o = JSON.parse(JSON.stringify(hills().save())); delete o.boat; o.th.o = 7; const k = fresh(); k.load(o); day(k, 0); run(k, 3); assert.ok(k.boat.here()); const s = fs.readFileSync(__dirname + '/js/boat.js', 'utf8'); assert.ok(!/streak:|expire/.test(s));
  });
  test('boat: it takes what it asks for from your arms and nothing else, says so once a visit, and goes when it is full; no helper and no time away loads it', () => {
    const c = dock(); let w = c.boat.wish(); assert.deepStrictEqual(w.map(p => p.k), ['plank', 'furn']); put(c, BO.drop[0], BO.drop[1]); c.S.p.stack = [['log', 1], ['plank', 3], ['log', 1]]; let said = 0; for (let i = 0; i < 80; i++) { c.step(0.1, null); said += c.ev.filter(e => e.e === 'boatNo').length; c.ev.length = 0; }
    assert.ok(c.S.p.stack.length === 2 && c.S.p.stack.every(x => x[0] === 'log') && c.boat.wish()[0].got === 1 && !said, 'it took the plank, and had no need to speak'); put(c, 0, 6); run(c, 1); put(c, BO.drop[0], BO.drop[1]); for (let i = 0; i < 80; i++) { c.step(0.1, null); said += c.ev.filter(e => e.e === 'boatNo').length; c.ev.length = 0; } assert.strictEqual(said, 1);
    const b = JSON.stringify(c.S.boat.w); put(c, 0, 6); run(c, 300); c.skipTime(36000); assert.strictEqual(JSON.stringify(c.S.boat.w), b, 'nobody else loads it');
    fill(c); assert.ok(!c.boat.here() && c.boat.away() > BO.trip - 5 && !c.boat.gift()); run(c, 60); assert.ok(c.boat.away() < BO.trip - 55 && !c.boat.here());
    const o = JSON.parse(JSON.stringify(c.save())), d = fresh(); d.load(o); day(d, 1); d.S.lastSeen = 1e12; d.offline(1e12 + BO.trip * 1000); run(d, 2); assert.ok(d.boat.gift(), 'the trip goes on while the page is shut'); assert.strictEqual(d.boat.got(), 0, 'and the present waits for you'); const m = d.saleValue(['plank', 1]); collect(d); assert.strictEqual(d.boat.got(), 1); near(d.saleValue(['plank', 1]) / m, 1 + BO.per); assert.ok(d.boat.wish().length > 0, 'the next wish is there at once');
  });
  test('boat: twenty-four presents, one from each shop in turn, no two wishes in a row alike, and then no more that day', () => {
    const c = dock(1, 1); let was = ''; assert.strictEqual(BO.gifts.length % D.ORDER.who.length, 0); assert.strictEqual(BO.wish.length, D.ORDER.who.length);
    for (let i = 0; i < BO.gifts.length; i++) { assert.strictEqual(c.boat.who(), D.ORDER.who[i % 8]); const w = c.boat.wish(), key = w.map(p => p.k + p.sp).join(); assert.notStrictEqual(key, was, 'number ' + i); was = key; w.forEach(p => { assert.ok(p.of >= 4 && p.of <= BO.max && p.got === 0); if (p.k === 'log') assert.ok(c.woodsOn().includes(p.sp), p.sp); }); if (w.length > 1 && w.every(p => p.k === 'log')) assert.notStrictEqual(w[0].sp, w[1].sp); sail(c); assert.strictEqual(c.boat.gift()[0], BO.gifts[i][0]); collect(c); }
    assert.ok(c.boat.done() && !c.boat.here() && !c.boat.wish().length && c.boat.away() === 0); near(c.boat.mult(), 1 + 24 * BO.per); run(c, 60); assert.strictEqual(c.boat.got(), 24); const d = fresh(); d.load(JSON.parse(JSON.stringify(c.save()))); assert.strictEqual(d.boat.got(), 24);
  });
  test('boat: from the day after the last present it trades: a chest of cash a load, a flag from each shop, and all eight flags are a little more on every sale for good', () => {
    const c = dock(1, 1), G = BO.gifts.length, M = BO.more; c.S.boat.n = G; c.S.boat.w = []; c.S.boat.m = 0; c.S.boat.d = c.S.boat.d + 1; day(c, 2); run(c, 5); if (!c.boat.done()) assert.fail('all presents are there');
    const o = JSON.parse(JSON.stringify(c.save())); o.boat = { n: 24, d: 20000, w: [], t: 0, g: 0, r: 0, on: 1 }; const k = fresh(); assert.ok(k.load(o)); assert.strictEqual(k.S.boat.n, 24); day(k, 30); let said = 0; for (let i = 0; i < 30; i++) { k.step(0.1, null); said += k.ev.filter(e => e.e === 'boatMore').length; k.ev.length = 0; }
    assert.ok(said === 1 && k.boat.more() && k.boat.here() && !k.boat.gift() && k.boat.wish().length, 'a save with all its presents: the boat is back, with a wish and not with a chest for nothing'); near(k.boat.mult(), 1 + G * BO.per);
    let was = ''; for (let i = 0; i < 9; i++) {
      assert.strictEqual(k.boat.who(), D.ORDER.who[i % 8]); const key = k.boat.wish().map(p => p.k + p.sp).join(); assert.notStrictEqual(key, was); was = key; sail(k); assert.strictEqual(k.boat.gift()[0], 'chest'); const sec = k.cashFor(1); put(k, BO.drop[0], BO.drop[1]); let ev = null, paid = 0;
      for (let j = 0; j < 10; j++) { k.step(0.1, null); k.ev.forEach(e => { if (e.e === 'chest') ev = e; if (e.e === 'grant' && e.why === 'chest') paid += e.cash; assert.notStrictEqual(e.e, 'gift'); }); k.ev.length = 0; } put(k, 0, 6);
      assert.ok(ev && ev.cash === paid && paid > sec * M.sec * 0.9 && ev.flags === i % 8 + 1 && ev.all === (i === 7) && ev.who === D.ORDER.who[i % 8], i + ' ' + JSON.stringify(ev)); near(k.boat.mult(), 1 + G * BO.per + (i >= 7 ? M.per : 0));
    }
    assert.ok(k.boat.loads() === 9 && k.boat.rounds() === 1 && k.boat.flags() === 1); const e = fresh(); e.load(JSON.parse(JSON.stringify(k.save()))); assert.deepStrictEqual(e.S.boat, k.S.boat); k.S.run = 1e12; assert.ok(k.doLegacy()); near(k.boat.mult(), 1 + G * BO.per + M.per);
    assert.strictEqual(M.flags.length, D.ORDER.who.length); const m = M.mast, near2 = [D.MARKET.sell, BO.drop].concat(BO.gifts.map(g => g[2])); near2.forEach(q => assert.ok(Math.hypot(q[0] - m[0], q[1] - m[1]) > 1.5, 'the mast stands in the way of ' + q)); assert.ok(m[1] > 12, 'on the bank, where nobody walks');
    const g = read('js/game.js'), w = read('js/world.js'); ['boatMore', 'chest'].forEach(e => { assert.ok(g.includes("case '" + e + "':"), e); assert.ok(w.includes("case '" + e + "':"), e); }); (g.match(/'[^'\n]*(?:chest|flags|trades)[^'\n]*'/gi) || []).map(s => s.slice(1, -1)).filter(s => / /.test(s)).forEach(s => assert.ok(ES[s], 'no Spanish: ' + s));
  });
  test('boat: a new camp keeps the presents, a wish gets no bigger, and what is on board never fills it by itself', () => {
    const c = hills(null, 0); D.PADS.forEach(p => { c.S.pads[p.id] = { lv: Math.min(p.max || 1, 12), paid: 0 }; }); c.load(c.save()); day(c, 1); run(c, 3); sail(c); collect(c); const w = c.boat.wish(); w.forEach(p => { for (let i = 0; i < p.of - 1; i++) c.boat.take(['log', D.SPECIES[p.sp].v]); }); assert.ok(c.boat.wish().every(p => p.got === p.of - 1));
    c.S.run = 1e12; assert.ok(c.doLegacy()); assert.strictEqual(c.boat.got(), 1); near(c.boat.mult(), 1 + BO.per); assert.ok(!c.boat.here(), 'the hills are shut again'); day(c, 1); open(c, H4); day(c, 1); run(c, 2);
    const n = c.boat.wish(); assert.ok(n.length === w.length && n.every((p, i) => p.of <= w[i].of && p.got < p.of && p.got > 0), JSON.stringify([w, n])); assert.ok(n.some((p, i) => p.of < w[i].of), 'a smaller axe, a smaller wish'); n.forEach(p => assert.ok(c.woodsOn().includes(p.sp)));
  });
  test('boat: an older save has none, a broken one reads as none or as something that works', () => {
    const c = dock(1, 1), o = JSON.parse(JSON.stringify(c.save())), d = fresh(); d.load(o); assert.deepStrictEqual(d.S.boat, c.S.boat); delete o.boat; const e = fresh(); e.load(JSON.parse(JSON.stringify(o))); assert.strictEqual(e.S.boat, null);
    [5, 'x', [], {}, { d: -1 }, { d: NaN }, { n: 5 }].forEach(b => { o.boat = b; const k = fresh(); k.load(JSON.parse(JSON.stringify(o))); assert.strictEqual(k.S.boat, null, JSON.stringify(b)); });
    [{ d: 20000, n: 999 }, { d: 20000, n: 3, w: [['log', 'gold!', 1e9, 1e9], ['x', 1, 2, 3], 7], t: 1e9, g: 1 }, { d: 20000, n: -4, w: 'x', t: 'y', g: 'z', on: 1 }, { d: 20000, n: 2, w: [], t: 1e12, g: 1, r: 'q' }].forEach(b => { o.boat = b; const k = fresh(); k.load(JSON.parse(JSON.stringify(o))); day(k, 2); run(k, 5); const s = k.S.boat; assert.ok(s.n >= 0 && s.n <= 24 && s.t <= BO.trip, JSON.stringify(s)); if (!k.boat.done()) { for (let i = 0; i < 2; i++) { if (!k.boat.gift()) sail(k); collect(k); } assert.ok(k.boat.got() > s.n - 1, JSON.stringify(k.S.boat)); } });
  });
  test('boat: for the test player a load is one to four minutes of felling, sawing and carrying, never a day\'s work', () => {
    const c = dock(1, 1), t = []; for (let i = 0; i < 8; i++) { let s = 0; const n = c.boat.got(); while (c.boat.wish().length && s < 900) { c.step(0.1, boatHands(c)); c.ev.length = 0; s += 0.1; } assert.ok(!c.boat.wish().length, 'stuck at ' + JSON.stringify(c.S.boat)); t.push(Math.round(s)); c.boat.pass(BO.trip); run(c, 2); while (c.boat.got() === n) { c.step(0.1, boatHands(c)); c.ev.length = 0; } }
    console.log('     loading the boat, seconds: ' + t.join(' ')); t.forEach(x => assert.ok(x > 5 && x < 300, t.join())); assert.ok(t.reduce((a, b) => a + b) / 8 < 180);
  });
  test('boat: every present has a place of its own, off the pads, trees, walls and spots you stand on, a drawing and a name in Spanish; nothing at the landing is blocked', () => {
    const c = hills(null, 1), y = read('js/gifts.js'), solid = c.solids(), land = BO.gifts.filter(g => g[2][1] < 12.5), spots = [D.MARKET.sell, D.MARKET.cash, D.LEGACY.zone, D.HOUSE.drop, BO.drop, D.HOUSE.ride, D.HALL.door].concat(D.HOUSE.spots, D.HOUSE.pots, D.SHOP.slots, D.SPOTS.shelf, D.SPOTS.dock, ...Object.values(D.STATIONS).map(s => [s.in, s.out]));
    assert.strictEqual(new Set(BO.gifts.map(g => g[0])).size, BO.gifts.length); BO.gifts.forEach(g => { assert.ok(new RegExp('\\n    ' + g[0] + ': function \\(b').test(y), 'no drawing: ' + g[0]); assert.ok(ES[g[1]], 'no Spanish: ' + g[1]); });
    land.forEach((g, i) => { const q = g[2]; solid.forEach(b => assert.ok(q[0] < b[0] - 0.7 || q[0] > b[1] + 0.7 || q[1] < b[2] - 0.7 || q[1] > b[3] + 0.7, g[0] + ' in a wall')); D.TREES.forEach(t => assert.ok(Math.hypot(t.x - q[0], t.z - q[1]) > 1.9, g[0] + ' in a tree')); D.PADS.forEach(p => assert.ok(Math.hypot(p.x - q[0], p.z - q[1]) > 2, g[0] + ' on ' + p.id)); spots.forEach(s => assert.ok(Math.hypot(s[0] - q[0], s[1] - q[1]) > 1.7, g[0] + ' at ' + s)); land.slice(0, i).forEach(o => assert.ok(Math.hypot(o[2][0] - q[0], o[2][1] - q[1]) > 2.4, g[0] + ' and ' + o[0]));
      D.AREAS.forEach(a => [0, 1].forEach(e => { const r = a.rect; if (q[1] > r[2] && q[1] < r[3]) assert.ok(Math.abs(q[0] - r[e]) > 0.9, g[0] + ' in a fence'); })); });
    BO.gifts.filter(g => g[2][1] >= 12.5).forEach(g => assert.ok(Math.abs(g[2][0] - D.SHOP.road[0]) > 3, g[0] + ' on the bridge')); put(c, 0, 11); for (let k = 0; k < 400 && Math.hypot(c.S.p.x - BO.drop[0], c.S.p.z - BO.drop[1]) > 0.5; k++) c.step(0.1, walkTo(c, BO.drop, 0.4)); assert.ok(Math.hypot(c.S.p.x - BO.drop[0], c.S.p.z - BO.drop[1]) < 0.6, 'the landing can be walked to');
    const h = read('index.html'), g = read('js/game.js'), w = read('js/world.js'); assert.ok(h.indexOf('js/boat.js') > h.indexOf('js/house.js') && h.indexOf('js/boat.js') < h.indexOf('js/core.js') && h.indexOf('js/gifts.js') > h.indexOf('js/yard.js') && h.indexOf('js/gifts.js') < h.indexOf('js/world.js')); ['load', 'boatOff', 'gift'].forEach(e => assert.ok(w.includes("case '" + e + "':"), e)); ['boatNew', 'boatNo', 'boatOff', 'boatIn', 'gift'].forEach(e => assert.ok(g.includes("case '" + e + "':"), e)); assert.ok(/Your presents from the boat/.test(g.match(/function askCamp[\s\S]*?\n  \}\n/)[0]), 'the question before a new camp says you keep them');
  });

  test('a new camp as the goal: only when it doubles sales, the next big thing is over eight minutes off and nothing can be paid for; after "Not yet" once a visit, for a minute', () => {
    const camp = () => { const c = fresh(); c.S.stats.sold = 1; open(c, H4); c.S.run = 1e9; return c; }, c = camp(), key = c.padLeft(c.nextPad(false).id); c.S.cash = 0; assert.ok(c.legacyBoost() >= 1); c.income = () => key / 400; assert.ok(c.farOff(key) && !c.campTime(), 'under seven minutes: not yet'); c.income = () => key / 500; assert.ok(c.campTime()); assert.ok(!c.affords() && c.tellCamp()); const d = camp(); d.income = () => 0; d.S.cash = d.padLeft(d.cheapPad().id); assert.ok(d.affords() && !d.tellCamp(), 'something can be paid for');
    assert.ok(!c.stays()); c.stays(true); const e = fresh(); e.load(JSON.parse(JSON.stringify(c.save()))); assert.ok(e.stays(), 'the answer is saved'); assert.ok(e.doLegacy() && !e.stays(), 'and forgotten in the next camp');
    const g = read('js/game.js'), src = g.match(/var campT = 0[\s\S]*?\n  function campLine\(\) \{[\s\S]*?\n  \}\n/)[0]; const st = { up: false, time: true, no: false }; let clock = 5000; const mk = () => new Function('core', 'performance', 'started', src + 'return function () { starred = false; var r = campLine(); return r === starred && r; };')({ affords: () => st.up, campTime: () => st.time, stays: () => st.no }, { now: () => clock }, true);
    let f = mk(); assert.ok(f()); clock += 170000; assert.ok(f(), 'nobody has answered yet: three minutes'); clock += 20000; assert.ok(!f(), 'then the next pad is back'); f = mk(); assert.ok(f(), 'and it says so again on the next visit'); st.up = true; assert.ok(!f()); st.up = false; st.no = true; f = mk(); assert.ok(f(), 'the next visit'); clock += 59000; assert.ok(f()); clock += 2000; assert.ok(!f()); clock += 1e6; assert.ok(!f(), 'once a visit'); st.time = false; assert.ok(!mk()());
    assert.ok(/\$\('lgNo'\)\.addEventListener\('click', function \(\) \{[^\n]*core\.stays\(true\); campHush = true;/.test(g), '"Not yet" is the answer'); assert.ok(/if \(starred\) edge\(D\.LEGACY\.zone\[0\], D\.LEGACY\.zone\[1\], '⭐'\)/.test(g), 'an arrow to the star');
  });
  test('no job is a chore: at most 40 trees, 200 logs and 100 planks, however strong the axe', () => {
    const c = fresh(), L = require('./js/jobs.js').LIST, n = id => { const j = L.find(x => x.id === id); return typeof j.n === 'function' ? j.n(c, 'pine') : j.n; }; c.S.stats.sold = 1; ['axe', 'pack', 'boots'].forEach(id => { c.S.pads[id] = { lv: c.padMax(id) || 1, paid: 0 }; });
    assert.ok(n('fell') <= 40 && n('wood') <= 40 && n('logs') <= 200 && n('planks') <= 100, [n('fell'), n('wood'), n('logs'), n('planks')].join());
  });
  test('on an upright phone the button for the small upgrades stands above the goal box, like the other buttons', () => {
    const g = require('fs').readFileSync(__dirname + '/js/game.js', 'utf8'); assert.ok(/function placeBuy\(\) \{\s+var b = [^;]*\$\('smallBtn'\)\.hidden/.test(g));
  });
  test('all the small upgrades at once: says what it buys, buys just that, only small change, never a build or a helper', () => {
    const c = fresh(); c.S.stats.sold = 1; open(c, ['jack1', 'saw2'].filter(id => c.PAD[id])); c.S.cash = 1e6; const said = c.smallUps(), had = JSON.stringify(c.S.pads), cash = c.S.cash; assert.ok(said.n >= 5, said.n + ' levels'); assert.strictEqual(JSON.stringify(c.S.pads), had, 'asking buys nothing');
    const key = c.visiblePads().filter(c.isKey).map(p => p.id); const did = c.smallUps(true); assert.strictEqual(did.n, said.n); near(cash - c.S.cash, said.c, 1e-9); assert.ok(key.every(id => !c.padLv(id) || JSON.parse(had)[id]), 'a new thing is yours to go and build');
    assert.ok(c.visiblePads().filter(p => !c.isKey(p)).every(p => c.padLeft(p.id) > c.S.cash * D.PAY.share), 'what is left is not small'); assert.ok(c.ev.filter(e => e.e === 'unlock').length < did.n, 'one event a pad'); assert.strictEqual(fresh().smallUps(true).n, 0);
  });
  test('a new camp: how long the way back takes, and one way to write what it adds', () => {
    const c = fresh(), g = read('js/game.js'); c.S.run = 1e6; const a = c.backMins(); c.S.run = 1e12; const b = c.backMins(); assert.ok(a[0] < a[1] && b[0] > a[0] && b[1] > a[1]);
    assert.ok(/'New camp: ×\{x\}'/.test(g) && !/New camp: \+/.test(g) && /askCamp[\s\S]*core\.backMins\(\)/.test(g));
  });
  test('money out of the register: with the register off the screen the coins come in from its side, not out of you', () => {
    const g = read('js/game.js'), src = g.match(/  function coinShower\(v, bank\) \{[\s\S]*?\n  \}\n/)[0], from = (px, pz, bank, see) => { const at = []; const el = () => ({ style: {}, className: '', classList: { remove() {}, add() {} } }); new Function('W', 'D', '$', 'S', 'innerWidth', 'innerHeight', 'setTimeout', 'document', 'requestAnimationFrame', 'A', 'Math', src + 'coinShower(1000, ' + !!bank + ');')({ toScreen: () => see || { x: 0, y: 0, on: false } }, D, () => ({ getBoundingClientRect: () => ({ left: 0, top: 0, height: 40 }), appendChild: c => at.push([parseFloat(c.style.left), parseFloat(c.style.top)]) }), () => ({ p: { x: px, z: pz } }), 1000, 600, (f, t) => { if (t < 500) f(); }, { createElement: el }, () => {}, {}, Object.assign(Object.create(Math), { random: () => 0.5, max: Math.max, min: Math.min, abs: Math.abs, floor: Math.floor, log10: Math.log10 })); return at[0]; };
    const l = from(-30, 7, true); assert.ok(l[0] > 900 && Math.abs(l[1] - 300) < 60, 'the register is to the east: ' + l); const n = from(8.6, -30, true); assert.ok(n[1] > 540 && Math.abs(n[0] - 500) < 60, 'to the south: ' + n); assert.deepStrictEqual(from(8, 6, true, { x: 420, y: 200, on: true }), [420, 200]); assert.deepStrictEqual(from(-30, 7, false), [500, 300], 'a prize still starts in the middle'); assert.ok(/coinShower\(e\.v, true\);/.test(g));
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
  test('a new camp as the goal: already from half as much again when the next big thing is over an hour away, so nobody waits for days just short of double', () => {
    const c = fresh(); c.S.stats.sold = 1; open(c, H4); c.S.prestiges = 1; c.S.cash = 0; c.S.run = 1e9; const key = c.padLeft(c.nextPad(false).id), g = c.legacyGain(), at = x => { c.S.legacy = Math.round(g / x - 10); assert.ok(Math.abs(c.legacyBoost() - x) < 0.02, c.legacyBoost()); }, mins = m => { c.income = () => key / m / 60; };
    at(0.7); mins(70); assert.ok(c.campTime()); mins(50); assert.ok(!c.campTime(), 'under an hour: carry on'); at(0.4); mins(5000); assert.ok(!c.campTime(), 'too little to start again for');
    at(1.2); mins(9); assert.ok(c.campTime(), 'at double, eight minutes are enough'); mins(7); assert.ok(!c.campTime());
    const h = read('js/game.js'); assert.ok(/now = lb >= 1 \|\| core\.campTime\(\)/.test(h) && h.includes("toggle('ready', now)"), 'and the button under the cash pulses with it');
  });
  test('the first new camp is announced once, at the lull; never again, and never to somebody who has already had one', () => {
    const c = fresh(); let at = 0, n = 0, first = 0; for (let t = 0; t < 3600 && !at; t++) { bot(c, 1); if (c.campTime()) { if (!first) first = t; assert.ok(c.legacyBoost() >= 1); } if (c.tellCamp()) { at = t; n++; } } console.log('     the banner: minute ' + (at / 60).toFixed(1)); assert.ok(at > 18 * 60 && at < 55 * 60, 'minute ' + (at / 60).toFixed(1));
    for (let t = 0; t < 120; t++) { bot(c, 1); if (c.tellCamp()) n++; } const d = fresh(); d.load(JSON.parse(JSON.stringify(c.save()))); d.S.run = Math.max(d.S.run, 1e9); if (d.tellCamp()) n++; assert.strictEqual(n, 1);
    const near1 = fresh(); near1.S.run = 1e9; near1.S.stats.sold = 1; near1.S.cash = near1.padLeft(near1.nextPad(false).id) - 5; assert.ok(near1.legacyBoost() >= 1 && !near1.campTime() && !near1.tellCamp(), 'the next big thing is a moment away: not now'); const e = fresh(); e.S.prestiges = 1; e.S.run = 1e12; assert.ok(!e.tellCamp()); const g = read('js/game.js'); assert.ok(/!overlayOpen\(\) && \$\('banner'\)\.hidden\) \{[^}]*core\.tellCamp\(\)/.test(g), 'it waits until nothing covers the camp'); assert.ok(/if \(!\$\('banner'\)\.hidden\) \{ if \(bannerQ\.length < 3\) bannerQ\.push\(/.test(g), 'and a banner waits for the one before it');
  });
  test('the page: a new camp is asked about first, with what stays and what goes; Collect comes before the ad and is the bigger button; no "Free cash"; thumbs fit', () => {
    const h = read('index.html'), g = read('js/game.js'), go = g.match(/\$\('lgGo'\)\.addEventListener\('click', function \(\) \{([^\n]*)\}\);\n/)[1], yes = g.slice(g.indexOf("$('lgYes').addEventListener"));
    assert.ok(/askCamp\(true\)/.test(go) && !/doLegacy/.test(go), 'the button only asks'); assert.strictEqual(g.match(/doLegacy/g).length, 1); assert.ok(/core\.doLegacy\(\)/.test(yes), 'and the answer does it'); const ask = g.match(/function askCamp[\s\S]*?\n  \}\n/)[0]; ['You keep', 'You start over', "Makers\\' House", 'Your cash: {m}', 'Your treehouse', 'Every helper'].forEach(s => assert.ok(ask.includes(s.replace("\\'", "'")), s)); assert.ok(/\$\('lgNo'\)\.focus\(\)/.test(ask), 'the key under your thumb is "Not yet"'); assert.ok(/\$\('lgGoRow'\)\.hidden = g < 1 \|\| !\$\('lgAsk'\)\.hidden;/.test(g), 'the card counting on behind the question does not bring its button back');
    const w = h.slice(h.indexOf('id="welcome"'), h.indexOf('id="crew"')), px = id => +h.match(new RegExp('#' + id + '\\{font-size:(\\d+)px'))[1]; assert.ok(w.indexOf('id="wOk"') < w.indexOf('id="wAd"')); assert.ok(px('wOk') > px('wAd') * 1.5, px('wOk') + ' and ' + px('wAd')); assert.ok(!/data-tycoon-ad="cash"|Free cash/.test(h));
    assert.ok(/@media \(max-width:720px\),\(max-height:520px\),\(pointer:coarse\)\{\.cBuy[^}]*min-height:44px/.test(h), 'Hire and Upgrade in the Crew panel'); assert.ok(/data-board-in="#boardHost"/.test(h) && h.indexOf('id="boardHost"') > h.indexOf('id="settings"'), 'the ranking is in Settings, not over the start card'); assert.ok(/if \(!firstVisit && S\(\)\.tut > 0\) startGame\(true\);/.test(g), 'the start card is for the first visit');
  });
  test('one box on the screen: the goal and one more line, whichever matters now', () => {
    const h = read('index.html'), g = read('js/game.js'), box = h.match(/<div class="chunk" id="goal"[\s\S]*?(?:<\/button>)<\/div>/)[0]; assert.deepStrictEqual(box.match(/id="\w+"/g).map(x => x.slice(4, -1)), ['goal', 'gTop', 'gIco', 'gTxt', 'gBar', 'gSub', 'gTwo', 'jobLn', 'bgLn']);
    assert.ok(/TycoonJobs\.line\(jobLn, core\.jobs, what !== 'job'\)/.test(g) && /what === 'house'\) \{ l =/.test(g), 'a job and another line are never up together'); assert.ok(h.includes('#toasts{position:absolute;left:50%;top:calc(var(--boxb,'), 'toasts hang under it');
    const src = g.match(/var second = '', gTwoK[\s\S]*?\n  function secondLine\(then\) \{[\s\S]*?\n  \}\n/)[0]; let clock = 1e6; const st = { ord: { got: 5, n: 50 }, p: { x: 0, z: 6 } }, w = { h: { n: 0, got: 0, nail: -1 }, j: { i: 'wood', n: 0 } };
    const f = new Function('core', 'S', 'D', 'performance', 't', 'pickedAt', src + 'return secondLine;')({ house: { now: () => w.h }, river: { ripe: () => w.ripe || 0, canRun: () => false, empty: () => 0 }, jobs: { line: () => w.j ? 'x' : '', today: () => w.j ? [w.j] : [] }, boat: { here: () => !!w.b, got: () => 0, wish: () => w.b ? [w.b] : [] }, badges: { near: () => w.g || null } }, () => st, D, { now: () => clock }, x => x, -1e9);
    assert.strictEqual(f('Then'), 'job'); w.h.got = 3; assert.strictEqual(f('Then'), 'house', 'a log for the treehouse'); clock += 30000; w.j.n = 4; assert.strictEqual(f('Then'), 'job', 'the later of the two'); clock += 61000; assert.strictEqual(f('Then'), 'job');
    st.ord.got = 45; assert.strictEqual(f('Then'), 'order', 'nearly filled'); st.ord.got = 5; w.b = { got: 0 }; assert.strictEqual(f('Then'), 'job', 'the boat waits its turn'); clock += 5000; w.b.got = 1; assert.strictEqual(f('Then'), 'boat', 'you are loading it'); clock += 61000; assert.strictEqual(f('Then'), 'job'); w.j = w.b = null; assert.strictEqual(f('Then'), 'house'); w.h = null; w.b = { got: 1 }; assert.strictEqual(f('Then'), 'boat', 'nothing else to do by hand'); w.b = null; assert.strictEqual(f('Then'), 'then'); assert.strictEqual(f(''), 'order'); st.ord = null; assert.strictEqual(f(''), '');
    w.h = { n: 1, got: 0, nail: -1 }; w.j = { i: 'wood', n: 4 }; st.p = { x: HO.drop[0], z: HO.drop[1] }; assert.strictEqual(f('Then'), 'house', 'standing by the tree'); w.b = { got: 1 }; st.p = { x: D.BOAT.drop[0], z: D.BOAT.drop[1] }; assert.strictEqual(f('Then'), 'boat', 'standing at the landing');
    st.p = { x: 0, z: 6 }; w.b = null; clock += 61000; assert.strictEqual(f('Then'), 'job'); w.ripe = 1; assert.strictEqual(f('Then'), 'far', 'a giant tree has just grown up'); clock += 21000; assert.strictEqual(f('Then'), 'job', 'said once, then it waits its turn'); st.p = { x: 27, z: 20 }; assert.strictEqual(f('Then'), 'far', 'over the river'); st.p = { x: 0, z: 6 };
    st.ord = { got: 5, n: 50, t: 20, secs: 200 }; assert.strictEqual(f('Then'), 'order', 'an order against the clock'); st.ord.t = 201; assert.strictEqual(f('Then'), 'job', 'too late: no hurry any more');
    w.ripe = 0; w.j = w.h = null; w.g = { b: { id: 'chop' }, n: 9 }; assert.strictEqual(f('Then'), 'badge', 'nearly there, and nothing else to do'); w.j = { i: 'wood', n: 4 }; clock += 61000; f('Then'); clock += 61000; assert.strictEqual(f('Then'), 'job'); w.g.hot = true; assert.strictEqual(f('Then'), 'badge', 'working on it');
  });
  test('the shop in Spanish says "tablones" like the game, and the heading over the helper passes does not call them free', () => {
    const s = fs.readFileSync(__dirname + '/../tycoon-shop.js', 'utf8'), en = s.match(/crewHead = \{ heartwood: '([^']+)'/)[1]; assert.ok(!/free/i.test(en), en); const es = s.match(new RegExp("'" + en + "': '([^']+)'")); assert.ok(es && !/gratis|regal/i.test(es[1]), 'Spanish: ' + (es && es[1])); assert.ok(!/\btablas\b/i.test(s) && /tablones/.test(s));
  });
}

test('your own work: walking and felling brings a share of what the camp earns on top, standing about brings none, and it stays out of the average', () => {
  const c = fresh(); c.S.inc = 1e6; c.S.incT = 300; const S = c.S, i = D.TREES.findIndex((t, i) => c.treeOn(i)), tr = D.TREES[i], sp = D.SPECIES[tr.sp]; S.tut = 5;
  S.p.x = tr.x; S.p.z = tr.z + sp.r + 0.7; let v = 0, felled = 0; for (let t = 0; t < 30 && !felled; t += 0.1) { c.step(0.1, { mx: 0, mz: 0 }); c.ev.forEach(e => { if (e.e === 'hand') v += e.v; if (e.e === 'fell' && e.by === -1) felled = t; }); c.ev.length = 0; }
  assert.ok(felled > 0 && v > S.inc * D.HAND.share * Math.min(felled, D.HAND.max) * 0.8 && v < 1e6 * D.HAND.share * (felled + 1), felled + ' s, ' + v);
  assert.ok(S.inc < 1e6, 'not part of the average it is taken from'); const l = S.life; S.p.x = 0; S.p.z = 6; for (let k = 0; k < 600; k++) { c.step(0.1, { mx: 0, mz: 0 }); assert.ok(!c.ev.some(e => e.e === 'hand')); c.ev.length = 0; }
});

test('the first minutes: with a player who stops to think, something new (not one more level) every three minutes and a half at the most, and the Oak Forest in five and a half', () => {
  const r0 = Math.random; let seed = 7919; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  try {
    const c = fresh(), P = () => c.S.p, news = [0]; let t = 0, think = 2.5, was = '', pr = 0, wood = 0;
    while (t < 900) {   // (it was ten minutes, and the second lumberjack came at eleven and three quarters, nearly five after the thing before)
      const g = c.goal(), k = g.kind + (g.id || '') + (g.i == null ? '' : g.i); if (k !== was) { was = k; think = 2.5 * (0.5 + Math.random()); } let mx = 0, mz = 0;
      if (think > 0) think -= 0.1; else {
        if (!g.here) { let tx = g.x, tz = g.z, stop = 0.4; if (g.kind === 'tree') { const dx = P().x - g.x, dz = P().z - g.z, d = Math.hypot(dx, dz) || 1; tx = g.x + dx / d * (g.r + 0.7); tz = g.z + dz / d * (g.r + 0.7); stop = 0.3; }
          const w = steer(c, P().x, P().z, tx, tz), far = w[0] !== tx || w[1] !== tz; if (far) { tx = w[0]; tz = w[1]; stop = 0; } const dx = tx - P().x, dz = tz - P().z, d = Math.hypot(dx, dz); if (d > stop) { mx = dx / d; mz = dz / d; if (d < 1 && !far) { mx *= d; mz *= d; } } }
        if (g.kind === 'pad' && g.here && !c.pouring()) { pr += 0.1; if (pr >= 0.8) { pr = 0; c.putIn(); } } else pr = 0; }
      c.step(0.1, { mx, mz }); t += 0.1; c.ev.forEach(e => { if (e.e === 'unlock' && /trees1|jack1|carry|forest|sawyer|jack2|workshop|cashier|coffee|crafter/.test(e.pad) && c.S.pads[e.pad].lv === 1) { news.push(t); if (e.pad === 'forest') wood = t; } }); c.ev.length = 0;
    }
    const gap = Math.max(...news.slice(1).map((x, i) => x - news[i])); assert.ok(wood && wood < 330 && gap < 210, 'forest ' + (wood / 60).toFixed(1) + ' min, longest ' + (gap / 60).toFixed(1));
  } finally { Math.random = r0; }
});
test('the ground: the pad groups\' slabs are drawn before their pads and names, and every path between two places joins another or a zone', () => {
  const w = require('fs').readFileSync(__dirname + '/js/world.js', 'utf8'); assert.ok(/plaza\.renderOrder = -1/.test(w), 'or the slab lies over them like a haze');
  const ways = [], from = w.indexOf('// the loop: trees -> sawmill'), src = w.slice(from, w.indexOf('laid(RIM', from)); new Function('path', 'D', src)((...q) => ways.push(q), D); assert.ok(ways.length > 8);
  const off = (x, z, q) => { const dx = q[2] - q[0], dz = q[3] - q[1], t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - q[0] - dx * t, z - q[1] - dz * t) - q[4] / 2; };
  const road = ways.find(q => q[0] === D.SHOP.spawn[0]); assert.ok(ways.some(q => q !== road && off(road[2], road[3], q) < 0), 'the customers\' road runs into the line');
  const north = ways.find(q => q[0] === -1.5 && q[2] === -1.5); assert.ok(ways.some(q => q !== north && off(north[0], north[1], q) < 0), 'the road north starts at the sawmill');
});
test('the minute after the workshop opens: a few pieces are made already, and a line that came for planks takes them from your hands', () => {
  const c = fresh(); c.S.stats.sold = 1; open(c, ['trees1', 'jack1', 'carry', 'forest']); c.S.pads.workshop = { lv: 0, paid: 0 }; const p = c.PAD.workshop; put(c, p.x, p.z); run(c, 1);
  c.S.cash = c.padLeft('workshop'); assert.ok(c.putIn() > 0); let got = 0; for (let i = 0; i < 30 && !got; i++) { c.step(0.1, null); if (c.ev.some(e => e.e === 'unlock' && e.pad === 'workshop')) got = c.S.sts.shop.out.length; c.ev.length = 0; }
  assert.strictEqual(got, D.SHOP.opening);
  const s = fresh(); s.S.stats.sold = 1; open(s, ['trees1', 'jack1', 'forest', 'workshop']); put(s, D.MARKET.sell[0], D.MARKET.sell[1]); run(s, 20); s.S.mk.stock.length = 0; s.C.forEach(q => { q.k = 'plank'; }); const n = Math.min(4, s.C.length), was = s.S.stats.served;
  let t = 0; while (s.S.stats.served < was + n && t < 60) { while (s.S.p.stack.length < 8) s.S.p.stack.push(['furn', 15]); s.step(0.1, null); s.ev.length = 0; s.S.mk.stock.length = 0; t += 0.1; }
  assert.ok(t < n * 6.5, n + ' of them served in ' + t.toFixed(0) + ' s (it took 12 s for each to make up their mind)');
});
test('the counter: the people in line make up their mind while they stand there, so a full shelf sells at the till\'s pace', () => {
  const sold = (till, ads) => { const c = fresh(); c.S.stats.sold = 1; open(c, ['trees1', 'jack1', 'carry', 'forest', 'workshop', 'cashier']); if (till) c.S.pads.till = { lv: till, paid: 0 }; c.S.pads.sign = { lv: 4, paid: 0 }; if (ads) c.S.pads.ads = { lv: ads, paid: 0 }; c.load(c.save()); put(c, -2, 11); run(c, 30); const n = c.S.stats.served;
    for (let i = 0; i < 1800; i++) { while (c.S.mk.stock.length < 50) c.S.mk.stock.push(['furn', 15]); c.H.forEach(h => { h.slackT = 99; }); c.step(0.1, null); c.ev.length = 0; } return c.S.stats.served - n; };
  const few = sold(0, 0), many = sold(0, 8), fast = sold(8, 8); console.log('     served in three minutes from a shelf with furniture only: ' + few + '; with Advertising 8: ' + many + ', and Serving speed 8 as well: ' + fast);
  assert.ok(few > 60, 'one every three seconds at least (it was 23, whatever you bought): ' + few); assert.ok(fast > many * 1.08, 'and a quicker till is worth buying');
});
test('the pad\'s button: after buying, a next level you can\'t pay for is not offered until you step off; one you can pay for is', () => {
  const g = require('fs').readFileSync(__dirname + '/js/game.js', 'utf8'), src = g.match(/  function rests\(p\) \{[\s\S]*?\n  \}\n/)[0], c = fresh(); c.S.stats.sold = 1; open(c, ['trees1']);
  const rests = new Function('core', 'S', "var stoodOn = '', stoodLv = 0;\n" + src + 'return rests;')(c, () => c.S), p = c.PAD.jack1;
  put(c, p.x, p.z); run(c, 1); assert.strictEqual(c.padAt().id, 'jack1'); c.S.cash = 5; assert.ok(!rests(c.padAt()), 'short of the first one: "Put in" is there');
  c.S.cash = c.padLeft('jack1') + 3; assert.ok(!rests(c.padAt())); c.putIn(); for (let i = 0; i < 30; i++) { c.step(0.1, null); c.ev.length = 0; rests(c.padAt()); }
  assert.strictEqual(c.S.pads.jack1.lv, 1); assert.ok(c.S.cash < c.padLeft('jack1') && rests(c.padAt()), 'bought: it rests');
  const had = c.S.cash; c.S.cash = c.padLeft('jack1'); assert.ok(!rests(c.padAt()), 'enough for the next one: "Buy" is there'); c.S.cash = had;
  assert.ok(!rests(null)); assert.ok(!rests(p), 'stepped off and back on: "Put in" is there again');
  assert.ok(/if \(rests\(core\.padAt\(\)\)\) \{ A\.deny\(\); return; \}\n    var v = core\.putIn\(\)/.test(g) && /s\.cash >= 1 && !rests\(p\)/.test(g), 'the key and the button both ask');
});
test('a pad that has become cheaper gives back what was put in too much', () => {
  const o = JSON.parse(JSON.stringify(fresh().save())); o.cash = 10; o.pads = Object.assign({}, o.pads, { trees1: [1, 0], jack1: [1, 0], forest: [0, 200] });
  const b = fresh(); b.load(o); assert.strictEqual(b.padLeft('forest'), 0); assert.strictEqual(b.S.cash, 10 + 200 - b.padCost('forest'));
});
test('a low screen: the order choice is up on its own, without the goal box, and one message at a time', () => {
  const fs = require('fs'), h = fs.readFileSync(__dirname + '/index.html', 'utf8'), g = fs.readFileSync(__dirname + '/js/game.js', 'utf8'), b = h.split('@media (orientation:landscape) and (max-height:520px)')[1] || '';
  assert.ok(/body\.pks #goal\{[^}]*(visibility:hidden|display:none)/.test(b.slice(0, 1800)) && /classList\.toggle\('pks', !!pickFor\)/.test(g));
});

test('sideways means wider than high, and the notch, the banner and the lowest screens are thought of', () => {
  const fs = require('fs'), h = fs.readFileSync(__dirname + '/index.html', 'utf8'), g = fs.readFileSync(__dirname + '/js/game.js', 'utf8');
  // a small phone held upright leaves a page 460 px high: it must not get the goal in the corner
  h.split('@media ').forEach(b => { if (/^\(max-height:520px\)\{/.test(b)) assert.ok(!/#goal\{|#banner\{|#act\{/.test(b), b.slice(0, 200)); });
  assert.ok(/@media \(max-height:520px\) and \(orientation:landscape\)\{\s*#goal\{left:auto/.test(h));
  assert.ok(/@media \(orientation:landscape\) and \(max-height:300px\)\{[\s\S]*?#wOk\{/.test(h), 'Collect is on the screen of the smallest iPhone sideways');
  assert.ok(/NOTCH = T\.notch\(\)/.test(g) && /half = cw \/ 2 - m - \(dx < 0 \? NOTCH\.l : NOTCH\.r\)/.test(g) && /x0 = 4 \+ NOTCH\.l/.test(g), 'edge arrows and bubbles keep clear of the notch');
  assert.ok(/pointer:coarse\)\{textarea[^}]*font-size:16px/.test(h), 'an iPhone does not zoom in on the save text');
});

test('every little picture in the texts and on the pads is one of the drawn set, and the drawings are sound', () => {
  const fs = require('fs'), T = require('../tycoon-icons.js'), src = ['index.html', 'js/game.js', 'js/data.js', 'js/world.js', 'js/bank.js'].map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n');
  const used = new Set((src.match(/\p{Extended_Pictographic}/gu) || []).filter(e => !/[\u2190-\u21FF\u2714\u2716\u00A9\u00AE\u2122\u25B6]/.test(e)));
  assert.ok(used.size > 35, used.size + ' found'); assert.deepStrictEqual([...used].filter(e => !T.has(e)), []);
  T.names.forEach(e => { const s = T.svg(e); assert.ok(/^<svg /.test(s) && !/undefined|NaN/.test(s) && s === T.html(e), e); });
  assert.ok(!T.html('👷 3 · 🖌️ ⭐').match(/[👷🖌⭐\uFE0F]/u)); assert.strictEqual(T.html('<b>No picture &amp; $5</b>'), '<b>No picture &amp; $5</b>');
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
