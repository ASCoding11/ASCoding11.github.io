/*
 * Traffic by itself, without a page or a picture: ten simulated minutes round five places, counting what must not happen.
 *   node tests/traffic-check.js [times|village|brooklyn|wall|fdr] [minutes] [seed]      no name: all five, side by side
 * Counts: cars that ran a red light, that overlapped, that left their lane or the street, that stood still too long for no reason, and
 * cars that appeared or went in plain view. Prints what a step costs. Exit code 1 when a count is over its limit.
 */
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..'), PLACES = { times: [0, -12], village: [-100, 3070], brooklyn: [1037, 5238], wall: [880, 5900], fdr: [1900, 1200] };
const who = process.argv[2], MIN = +(process.argv[3] || 10);
if (/^-?\d+,-?\d+$/.test(who || '')) PLACES[who] = who.split(',').map(Number);   // (or any x,z)
if (!PLACES[who]) {
  const { spawn } = require('child_process'); let bad = 0, left = 0, q = Object.keys(PLACES); const next = () => { const k = q.shift(); if (!k) return; left++; let o = ''; const c = spawn(process.execPath, [__filename, k, MIN, process.argv[4] || 1]); c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', r => { console.log(o.trim()); if (r) bad++; if (!--left && !q.length) process.exit(bad ? 1 : 0); next(); }); }; for (let i = 0; i < 4; i++) next(); return;
}
global.window = global; global.document = { addEventListener() {} }; global.location = { search: '' }; global.localStorage = { getItem() { return null; }, setItem() {} }; global.THREE = {}; global.performance = require('perf_hooks').performance;
global.fetch = f => Promise.resolve({ json: () => JSON.parse(fs.readFileSync(path.join(dir, f.split('?')[0]))) });
const load = f => (0, eval)(fs.readFileSync(path.join(dir, 'js', f + '.js'), 'utf8')); ['core', 'sys', 'places', 'city/roads', 'city/paint'].forEach(load);
let sd = +(process.argv[4] || 1) * 7919; Math.random = RP.M.rng(sd);
const ty = (len, wid, n) => ({ len, wid, h: 1.5, wb: len * 0.6, cols: ['#fff'], name: n, doorZ: 0 });
const V = RP.Vehicles = { list: [], TYPES: { cab: ty(4.9, 1.85, 'cab'), sedan: ty(4.8, 1.85), hatch: ty(4, 1.75), suv: ty(4.8, 1.95), black: ty(5.1, 1.9), van: ty(5.9, 2.05), truck: ty(7.6, 2.3), bus: ty(12.2, 2.55) }, spawn(t, x, z, yaw, h, y) { const v = { type: t, ty: V.TYPES[t], pos: { x, y: y || 0, z }, yaw, v: 0 }; V.list.push(v); return v; }, remove(v) { V.list.splice(V.list.indexOf(v), 1); } };
load('traffic'); RP.R = { qname: 'medium' }; RP.G.time = 0;
const T = RP.Traffic, f = PLACES[who]; T.sees = (x, y, z) => Math.hypot(x - f[0], z - f[1]) < 90 || (Math.floor(x / 90) + Math.floor(z / 90)) % 2 === 0;   // (half the blocks count as seen, so both rules are tried)
(async () => {
  await RP.Roads.load(); const R = RP.Roads; if (!process.env.PLAIN) { RP.Paint.data = JSON.parse(fs.readFileSync(path.join(dir, 'assets/streets/paint.json'))); RP.Paint.init(); }   // (the lanes as they are painted, which is where the game's cars drive; PLAIN=1: as roads.json has them)
  RP.G.focus = { x: f[0], y: 0, z: f[1], vx: 0, vz: 0 }; let t0 = performance.now(); T.start(); const boot = performance.now() - t0;
  let bus = [0, 0], red = 0, over = new Set(), off = 0, n = 0, sp = 0, worst = 0, cost = 0, top = 0, why = {}, near = 0, hard = 0, sum = 0, eg = []; const cs = new Map(), DT = 1 / 60, N = MIN * 3600;
  T.onSpawn = (c, d) => { near = near || d < 38; if (d < 95 && T.sees(c.x, 1, c.z)) bad.push('appeared at ' + d.toFixed(0)); }; const bad = [], log = process.env.LOG; let slow = 0;
  const box = c => { const s = c.fx, k = c.fz; return [[c.hl, c.hw], [c.hl, -c.hw], [-c.hl, -c.hw], [-c.hl, c.hw]].map(([l, w]) => [c.x + s * l + k * w, c.z + k * l - s * w]); };
  const sep = (A, B) => { for (const P of [A, B]) for (let i = 0; i < 2; i++) { const ax = P[i + 1][0] - P[i][0], az = P[i + 1][1] - P[i][1]; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; A.forEach(p => { const d = p[0] * ax + p[1] * az; a0 = Math.min(a0, d); a1 = Math.max(a1, d); }); B.forEach(p => { const d = p[0] * ax + p[1] * az; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }); const L = Math.hypot(ax, az); if (a1 < b0 + 0.15 * L || b1 < a0 + 0.15 * L) return true; } return false; };
  // somebody on foot who wanders into the road, and a car left standing in a lane for the first minute: must be stopped for or driven round, and never hang the game
  const man = { pos: { x: f[0], y: 0, z: f[1] }, yaw: 0, speed: 1.4, alive: true }; RP.G.ents.push(man); let wreck = null;
  for (let i = 0; i < N; i++) {
    RP.G.time += DT;
    if (i % 1200 === 0) { const c = T.cars[(i / 1200) % T.cars.length | 0]; if (c) { man.pos.x = c.x + c.fx * 14; man.pos.z = c.z + c.fz * 14; man.yaw = Math.atan2(c.fx, c.fz) + 1.57; } } if (i % 1200 < 400) { man.pos.x += Math.sin(man.yaw) * 1.4 * DT; man.pos.z += Math.cos(man.yaw) * 1.4 * DT; } else { man.pos.x = 9e4; }
    if (i === 1200) { const c = T.cars.find(c => c.p.kind === 0 && c.p.stop - c.s > 25); if (c) wreck = V.spawn('sedan', c.x + c.fx * 18, c.z + c.fz * 18, c.v.yaw); } if (i === 4800 && wreck) V.remove(wreck); T.cars.forEach(c => { c._p = c.p; c._s = c.s; }); const a = performance.now(); T.run(DT, false); const ms = performance.now() - a; cost += ms; top = Math.max(top, ms); if (ms > 4) slow++;
    for (const c of T.cars) {
      let k = cs.get(c); if (!k) cs.set(c, k = { t: 0, w: '' }); if (c.sp < 0.3) { k.t += DT; if (k.t > worst && c.why !== 'light') worst = k.t; if (k.t > 100 && !k.said) { k.said = 1; hard++; why[c.why || c.at] = (why[c.why || c.at] || 0) + 1; eg.push(`#${c.id} vs #${c.vs && c.vs.id} [${c.vs && c.vs.why + ' ' + c.vs.p.kind + ' ' + c.vs.x.toFixed(0) + ',' + c.vs.z.toFixed(0) + ' vs #' + (c.vs.vs && c.vs.vs.id)}] holds ${c.holds.length} kind ${c.p.kind} L ${c.p.L.toFixed(1)} s ${c.s.toFixed(1)} stop ${c.p.stop && c.p.stop.toFixed(1)} hl ${c.hl} gap ${c.gap.toFixed(1)} before #${c.before && c.before.car && c.before.car.id} `+`${c.why || c.at} ${R.corner(c.x, c.z)} (${c.x.toFixed(0)}, ${c.z.toFixed(0)}) t ${(i / 60).toFixed(0)}`); } } else k.t = 0;
      if (c._p && c._p.kind === 0 && !c._p.tight && c._p.ctl === 'lights') { const line = c._p.stop + 1; const now = c.p === c._p ? c.s : c.p.kind === 1 || c.last === c._p ? 1e9 : -1e9; if (c._s + c.hl <= line && now + c.hl > line && R.signal(c._p.node, c._p.e, RP.G.time) === 'stop') { red++; if (log) { let b = 0; while (R.signal(c._p.node, c._p.e, RP.G.time - b) === 'stop') b += 0.05; console.log('red', c.x.toFixed(0), c.z.toFixed(0), c.sp.toFixed(1), 'red for', b.toFixed(1), 'L', c._p.L.toFixed(0), 'stop', c._p.stop.toFixed(0), 'q', c.at, c.wait.toFixed(0), c.kind, 'went', c.went.toFixed(0), 'giv', c.give.toFixed(1)); }; } }
      if (c.p.kind === 0) { const e = c.p.e, o = (c.p.off - c.lat * -1) * c.p.dir; if (Math.abs(c.lat) > 0.3 && o + c.hw > e.wr + 0.5 || Math.abs(c.lat) > 0.3 && -o + c.hw > e.wl + 0.5) { if (!k.off) { k.off = 1; off++; if (log) console.log('off', c.x.toFixed(0), c.z.toFixed(0), c.p.off, c.lat.toFixed(2), e.wl, e.wr, e.name); } } }
    }
    if (i % 30 === 0) for (const c of T.cars) if (c.kind === 'bus' && c.p.kind === 0 && RP.Paint.of(c.p.e)) { const b = RP.Paint.of(c.p.e).B.find(b => (b[0] === 20 || b[0] === 25) && b[3] === c.p.dir); if (b) { bus[0]++; if (Math.abs((c.p.off + c.lat) * c.p.dir - b[1]) < 0.7) bus[1]++; } }
    if (i % 6 === 0) { sum++; const L = T.cars; n += L.length; for (const c of L) sp += c.sp; for (let x = 0; x < L.length; x++) for (let y = x + 1; y < L.length; y++) { const a = L[x], b = L[y]; if (Math.abs(a.x - b.x) + Math.abs(a.z - b.z) < 14 && Math.abs(a.y - b.y) < 2 && !sep(box(a), box(b))) { const id = Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id); if (!over.has(id) && log) console.log('over', id, (i / 60).toFixed(1), a.x.toFixed(0), a.z.toFixed(0), a.p.kind, b.p.kind, a.p === b.p, a.lat.toFixed(1), b.lat.toFixed(1), a.sp.toFixed(1), b.sp.toFixed(1), a.holds.length, b.holds.length, a.kind, b.kind); over.add(id); } } }
  }
  const lim = Math.ceil(MIN * 0.4), fail = red > lim || over.size > lim * 2 || off > lim || hard > 0 || bad.length > 0;
  console.log(`${fail ? 'FAIL' : 'ok  '} ${who}: ${(n / sum).toFixed(0)} cars, mean ${(sp / n * 3.6).toFixed(0)} km/h, ${T.spawned} came, ${T.removed} went, ${T.knots} knots | red ${red}, overlaps ${over.size}, off the street ${off}, stood > 100 s ${hard} ${JSON.stringify(why)}, longest wait but for a light ${worst.toFixed(0)} s, seen to appear ${bad.length} | ${(cost / N).toFixed(3)} ms a step, worst ${top.toFixed(1)}, over 4 ms ${slow}, start ${boot.toFixed(0)} ms${bus[0] ? `, buses in their lane ${(bus[1] / bus[0] * 100).toFixed(0)} %` : ''}`); eg.slice(0, 6).forEach(s => console.log('       ' + s)); if (RP.sys.errors.length) console.log(RP.sys.errors);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
