/* Slickwater: checks for js/vehicle.js. Run with the repo root served:
     python3 -m http.server 8812 &      node e63334287a3deaa3/slickwater/tests/vehicle-check.js [extra query, e.g. only=vehicle,stream]
   BASE=http://host:port overrides the address. Exits 1 if any check fails. Everything is advanced with __sw.step
   (drawing is switched off while stepping, because headless Chromium draws about a frame a second).

   Check 4 is the TUNING ROUTINE: a bot drives a 9-node loop round Midtown (left and right turns), steering at lane
   points from SW.city.lanePos, for every type. Run it before and after each handling change and keep the numbers here.

   LAST RUN (lap = s for the 864 m loop, walls = veh:crash against walls, spins =
   times the slip angle passed 0.7 rad at speed):
   History (same bot except where noted):
     v1, steer lock = steer / (1 + (v / steerV)^2), align 1.1, no carry, bot cornering at 6.5 + 0.35 x grip m/s:
        hatch 50.8 s / 0 walls / 0 spins, sedan 51.6 / 1 / 0, coupe 45.0 / 1 / 0, pickup 56.5 / 2 / 1, van 61.7 / 2 / 1, cruiser 46.8 / 2 / 0
     v2, align 0.35 and carry 0.6 (slides keep their pace):
        hatch 50.2 / 0 / 0, sedan 50.9 / 1 / 0, coupe 44.4 / 0 / 0, pickup 55.7 / 2 / 0, van 60.4 / 2 / 1, cruiser 46.1 / 1 / 0
     v3 (current), lock held to a steady sideways pull above steerV, and the bot's corner speed set from the lane radius
        (slower through corners, so laps are longer but clean):
   hatch: lap 55.1 s, walls 0, spins 0, max slip 5 deg
   sedan: lap 55.0 s, walls 0, spins 0, max slip 4 deg
   coupe: lap 48.3 s, walls 0, spins 0, max slip 7 deg
   pickup: lap 60.0 s, walls 0, spins 0, max slip 4 deg
   van: lap 64.9 s, walls 0, spins 0, max slip 4 deg
   cruiser: lap 49.3 s, walls 0, spins 0, max slip 5 deg
 */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8812';
const Q = process.argv[2] || 'only=vehicle';

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 600 } }); const errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('slickwater:preview', '1'); } catch (e) {} });
  await p.goto(BASE + '/e63334287a3deaa3/slickwater/?test&manual&' + Q);
  await p.waitForFunction('window.__ready', null, { timeout: 30000 });
  let failed = 0;
  const report = (name, ok, detail) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? '  ' + detail : '')); };

  // ---- helpers that live in the page
  await p.evaluate(() => {
    const SW = __sw.SW, V = SW.vehicles, C = SW.city;
    const H = window.H = {};
    const draw = SW.R.draw;
    H.fast = (n) => { SW.R.draw = () => {}; try { __sw.step(n); } finally { SW.R.draw = draw; } };
    H.keys = () => { ['moveX', 'moveZ', 'brake', 'use', 'horn'].forEach((k) => __sw.press(k, 0)); };
    H.fresh = () => { H.keys(); __sw.start(); H.fast(1); H.keys(); };
    H.finite = (v) => [v.pos.x, v.pos.z, v.yaw, v.vel.x, v.vel.z, v.speed, v.yawRate].every((x) => typeof x === 'number' && isFinite(x));
    /* How far any of the car's three circles is inside a city box or outside the world (0 = clear). */
    H.inside = (v) => {
      let worst = 0; const s = v.spec, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
      for (let k = 0; k < 3; k++) {
        const x = v.pos.x + fx * s.offs[k], z = v.pos.z + fz * s.offs[k];
        worst = Math.max(worst, s.rad - x, s.rad - z, x + s.rad - C.W, z + s.rad - C.W);
        for (let j = Math.floor((z - 3) / C.CH); j <= Math.floor((z + 3) / C.CH); j++) for (let i = Math.floor((x - 3) / C.CH); i <= Math.floor((x + 3) / C.CH); i++) {
          const ch = C.chunk(i, j); if (!ch) continue;
          ch.boxes.forEach((bx) => { const cx = Math.max(bx.x0, Math.min(bx.x1, x)), cz = Math.max(bx.z0, Math.min(bx.z1, z)), d = Math.hypot(x - cx, z - cz);
            const inside = x > bx.x0 && x < bx.x1 && z > bx.z0 && z < bx.z1;
            worst = Math.max(worst, inside ? s.rad + Math.min(x - bx.x0, bx.x1 - x, z - bx.z0, bx.z1 - z) : s.rad - d); });
        }
      }
      return worst;
    };
    H.slipAng = (v) => { const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), vf = v.vel.x * fx + v.vel.z * fz, vl = -v.vel.x * fz + v.vel.z * fx; return Math.atan2(vl, Math.abs(vf)); };
    H.crashes = []; SW.on('veh:crash', (a, o, sp) => H.crashes.push({ a: a.id, o: o ? o.id : null, sp: sp }));
    H.crimes = []; SW.on('crime', (c) => H.crimes.push(c));
    H.events = []; ['player:enter', 'player:exit', 'veh:hitped', 'horn'].forEach((n) => SW.on(n, () => H.events.push(n)));
    H.row = 2 * C.CH + 8 + SW.TUNING.world.lane;          // z of the eastbound lane of the road south of Midtown
  });

  // ---- 1. top speed and stopping, every type, as the player
  const r1 = await p.evaluate(() => {
    const SW = __sw.SW, V = SW.vehicles, out = [];
    for (const id in V.TYPES) {
      H.fresh(); const s = V.TYPES[id], v = V.spawn(id, 20, H.row, Math.PI / 2); V.enter(v);
      __sw.press('moveZ', 1); let t = 0, t95 = -1, x95 = 0;
      while (v.pos.x < 700 && t < 60) { H.fast(1); t += 1 / 60; if (t95 < 0 && v.speed >= 0.95 * s.topSpeed) { t95 = t; x95 = v.pos.x - 20; } }
      const top = v.speed, x0 = v.pos.x; __sw.press('moveZ', -1); let n = 0;
      while (v.speed > 0.05 && n < 1200) { H.fast(1); n++; }
      const stop = v.pos.x - x0; H.fast(120); const rev = v.speed; __sw.press('moveZ', 0);
      out.push({ id: id, top: top, want: s.topSpeed, t95: t95, x95: x95, stop: stop, stopT: n / 60, ideal: s.topSpeed * s.topSpeed / (2 * s.brake), rev: rev, z: v.pos.z - H.row, ok: H.finite(v) });
    }
    return out;
  });
  r1.forEach((r) => report('1 top speed + stop: ' + r.id, r.ok && r.top >= 0.95 * r.want && r.top <= 1.03 * r.want && r.stop > 0.5 * r.ideal && r.stop < 1.4 * r.ideal + 3 && r.rev < -1 && Math.abs(r.z) < 0.5,
    `top ${r.top.toFixed(1)}/${r.want} m/s, 95% after ${r.t95.toFixed(1)} s and ${r.x95.toFixed(0)} m, stops in ${r.stop.toFixed(1)} m (${r.stopT.toFixed(1)} s), then reverses at ${r.rev.toFixed(1)} m/s`));

  // ---- 2a. full lock at 10 m/s: a sane circle, no spin
  const r2 = await p.evaluate(() => {
    const SW = __sw.SW, V = SW.vehicles, C = SW.city, out = { turn: [], hb: [] };
    // an open patch: the biggest clear disc on a coarse grid
    let best = null; const pt = { x: 0, z: 0 };
    for (const R of [34, 28, 24, 20, 17]) { for (let z = 40; z < C.W - 40 && !best; z += 4) for (let x = 40; x < C.W - 40 && !best; x += 4) { pt.x = x; pt.z = z; if (!C.resolveCircle(pt, R)) best = { x: x, z: z, R: R }; } if (best) break; }
    out.patch = best;
    for (const id in V.TYPES) {
      H.fresh(); const v = V.spawn(id, best.x, best.z + best.R - 3, Math.PI / 2); V.enter(v);
      v.vel.set(10, 0, 0); H.crashes.length = 0;
      let maxSlip = 0, yawSum = 0, last = v.yaw, n = 0, rs = 0, minX = 1e9, maxX = -1e9;
      for (let k = 0; k < 600; k++) {
        __sw.press('moveX', -1); __sw.press('moveZ', Math.max(0, Math.min(1, (10 - Math.hypot(v.vel.x, v.vel.z)) * 0.6))); H.fast(1);
        yawSum += SW.angDiff(last, v.yaw); last = v.yaw;
        if (k > 120) { maxSlip = Math.max(maxSlip, Math.abs(H.slipAng(v))); if (Math.abs(v.yawRate) > 1e-3) { rs += Math.hypot(v.vel.x, v.vel.z) / Math.abs(v.yawRate); n++; } minX = Math.min(minX, v.pos.x); maxX = Math.max(maxX, v.pos.x); }
      }
      H.keys();
      out.turn.push({ id: id, radius: rs / n, across: (maxX - minX) / 2, slip: maxSlip, turns: yawSum / (2 * Math.PI), speed: Math.hypot(v.vel.x, v.vel.z), walls: H.crashes.length, ok: H.finite(v) });
    }
    // ---- 2b. handbrake turn at 25 m/s into a side street: slides, then recovers
    for (const id in V.TYPES) {
      H.fresh(); const s = V.TYPES[id], sp = Math.min(25, s.topSpeed * 0.9);
      const v = V.spawn(id, 3 * C.CH + 40, H.row, Math.PI / 2); V.enter(v); v.vel.set(sp, 0, 0); H.crashes.length = 0;
      let peak = 0, k = 0, nan = false, yaw0 = v.yaw, minSp = 99;
      __sw.press('moveZ', 1); while (v.pos.x < 4 * C.CH - 14 && k < 300) { H.fast(1); k++; }
      __sw.press('moveZ', 0); __sw.press('brake', 1); __sw.press('moveX', -1);                 // left, up the cross street
      for (k = 0; k < 55; k++) { H.fast(1); peak = Math.max(peak, Math.abs(H.slipAng(v))); nan = nan || !H.finite(v); }
      __sw.press('brake', 0); __sw.press('moveX', 0); __sw.press('moveZ', 1);
      let rec = -1, back = false;
      for (k = 0; k < 240; k++) { H.fast(1); const a = Math.abs(H.slipAng(v)), spd = Math.hypot(v.vel.x, v.vel.z); peak = Math.max(peak, a); minSp = Math.min(minSp, spd); nan = nan || !H.finite(v); if (v.speed < -1) back = true; if (rec < 0 && a < 0.08 && v.speed > 3) rec = k / 60; }
      H.keys();
      out.hb.push({ id: id, from: sp, peak: peak, rec: rec, turned: Math.abs(SW.angDiff(yaw0, v.yaw)), minSp: minSp, end: v.speed, walls: H.crashes.length, nan: nan, back: back, inside: H.inside(v) });
    }
    return out;
  });
  r2.turn.forEach((r) => report('2a full lock at 10 m/s: ' + r.id, r.ok && r.radius > 6 && r.radius < 30 && r.slip < 0.35 && r.turns > 0.8 && r.walls === 0,
    `radius ${r.radius.toFixed(1)} m (path half-width ${r.across.toFixed(1)} m), max slip ${(r.slip * 57.3).toFixed(1)} deg, ${r.turns.toFixed(1)} turns in 10 s at ${r.speed.toFixed(1)} m/s`));
  r2.hb.forEach((r) => report('2b handbrake turn: ' + r.id, !r.nan && r.peak > 0.3 && r.peak < 1.75 && r.rec >= 0 && r.end > 3 && r.inside < 0.02,
    `from ${r.from.toFixed(0)} m/s, peak slip ${(r.peak * 57.3).toFixed(0)} deg, turned ${(r.turned * 57.3).toFixed(0)} deg, slowest ${r.minSp.toFixed(1)} m/s, straight again ${r.rec.toFixed(2)} s after release, ${r.end.toFixed(1)} m/s 4 s later, wall hits ${r.walls}`));

  // ---- 3. flat out into walls: never inside, and veh:crash fires
  const r3 = await p.evaluate(() => {
    const SW = __sw.SW, V = SW.vehicles, C = SW.city, out = [];
    // a tall building whose south face looks onto the road south of Midtown
    let bx = null; for (let i = 3; i <= 6 && !bx; i++) { const ch = C.chunk(i, 2); ch.boxes.forEach((b) => { if (!bx && b.z0 < ch.z + 16 + 6 && b.x1 - b.x0 > 14) bx = b; }); }
    const cases = [];
    for (const id in V.TYPES) for (const ang of [0, 0.5, 1.1, -1.35]) cases.push({ id: id, ang: ang, edge: false });
    cases.push({ id: 'coupe', ang: 0, edge: true }, { id: 'van', ang: 0.7, edge: true });
    cases.forEach((cs) => {
      H.fresh(); const s = V.TYPES[cs.id];
      const tx = cs.edge ? 300 : (bx.x0 + bx.x1) / 2, tz = cs.edge ? 0 : bx.z0, dir = cs.edge ? Math.PI + cs.ang : cs.ang;    // yaw 0 faces +Z: straight at the wall
      const D = cs.edge ? 30 : 11, x = tx - Math.sin(dir) * D, z = tz - Math.cos(dir) * D;
      const v = V.spawn(cs.id, x, z, dir); V.enter(v); v.vel.set(Math.sin(dir) * s.topSpeed, 0, Math.cos(dir) * s.topSpeed);
      H.crashes.length = 0; __sw.press('moveZ', 1); let worst = 0, ok = true, maxSp = 0;
      for (let k = 0; k < 180; k++) { H.fast(1); worst = Math.max(worst, H.inside(v)); ok = ok && H.finite(v); if (k > 30) maxSp = Math.max(maxSp, Math.hypot(v.vel.x, v.vel.z)); }
      H.keys();
      out.push({ id: cs.id, ang: cs.ang, edge: cs.edge, worst: worst, ok: ok, crash: H.crashes.filter((c) => c.o === null).length, first: H.crashes[0] ? H.crashes[0].sp : 0, health: v.health });
    });
    return out;
  });
  { const bad = r3.filter((r) => !(r.ok && r.worst < 0.02 && r.crash >= 1)); const worst = Math.max.apply(null, r3.map((r) => r.worst));
    report('3 walls at top speed (' + r3.length + ' hits: 6 types x 4 angles into a building, 2 into the world edge)', bad.length === 0,
      `deepest any circle was inside a wall after a step: ${worst.toFixed(4)} m; first crash speeds ${r3.slice(0, 4).map((r) => r.first.toFixed(0)).join(', ')} m/s` + (bad.length ? ' BAD: ' + JSON.stringify(bad) : '')); }

  // ---- 4. the bot lap (the tuning routine)
  const r4 = await p.evaluate(() => {
    const SW = __sw.SW, V = SW.vehicles, C = SW.city, NN = C.N + 1, out = [];
    const nid = (i, j) => i + j * NN;
    const route = [[3, 2], [4, 2], [5, 2], [5, 3], [4, 3], [4, 4], [3, 4], [3, 3]].map((a) => nid(a[0], a[1]));       // then back to the first
    const edges = route.map((a, k) => C.edge(a, route[(k + 1) % route.length]));
    const pt = { x: 0, z: 0 };
    const along = (k, s) => { while (s > edges[k % edges.length].len) { s -= edges[k % edges.length].len; k++; } return C.lanePos(edges[k % edges.length], s, pt); };
    for (const id in V.TYPES) {
      H.fresh(); const s = V.TYPES[id], e0 = edges[0];
      C.lanePos(e0, 10, pt); const v = V.spawn(id, pt.x, pt.z, e0.yaw, { driver: 'ai', sim: 'full' });
      H.crashes.length = 0; let k = 0, laps = 0, t = 0, spins = 0, spinning = false, maxSlip = 0, vmax = 0, off = 0, offMax = 0, nan = false, inside = 0;
      while (laps < 1 && t < 240) {
        const e = edges[k % edges.length], sOn = (v.pos.x - e.ax) * e.dx + (v.pos.z - e.az) * e.dz;
        if (sOn > e.len - 3) { k++; if (k % edges.length === 0 && k > 0) laps++; continue; }
        const next = edges[(k + 1) % edges.length], turn = next.dx !== e.dx || next.dz !== e.dz, sp = Math.hypot(v.vel.x, v.vel.z);
        const right = e.rx * next.dx + e.rz * next.dz > 0, vc = Math.sqrt(0.7 * s.grip * (right ? 6 : 10.5));     // m/s through the corner: the lane-to-lane radius is about 5.5 m turning right, 10.5 m turning left
        const tgt = along(k, Math.max(0, sOn) + 5 + sp * 0.45);
        const want = Math.atan2(tgt.x - v.pos.x, tgt.z - v.pos.z), err = SW.angDiff(v.yaw, want);
        v.ctrl.steer = Math.max(-1, Math.min(1, -err * 2.2));
        const toCorner = e.len - 14 - sOn, vWant = turn ? Math.sqrt(vc * vc + 2 * s.brake * 0.6 * Math.max(0, toCorner)) : s.topSpeed;
        const lim = Math.min(vWant, s.topSpeed) * (1 - 0.5 * Math.min(1, Math.abs(err)));
        if (v.speed > lim + 1) { v.ctrl.throttle = 0; v.ctrl.brake = Math.min(1, (v.speed - lim) * 0.4); } else { v.ctrl.brake = 0; v.ctrl.throttle = Math.max(0, Math.min(1, (lim - v.speed) * 0.5)); }
        H.fast(1); t += 1 / 60;
        const a = Math.abs(H.slipAng(v)); maxSlip = Math.max(maxSlip, a); vmax = Math.max(vmax, v.speed);
        if (a > 0.7 && sp > 5) { if (!spinning) spins++; spinning = true; } else if (a < 0.3) spinning = false;
        const sf = C.surface(v.pos.x, v.pos.z); if (sf !== 'road') off++;
        nan = nan || !H.finite(v); inside = Math.max(inside, H.inside(v));
      }
      out.push({ id: id, lap: laps ? t : -1, walls: H.crashes.length, spins: spins, maxSlip: maxSlip, vmax: vmax, offRoad: off / 60, nan: nan, inside: inside, nodes: route.length });
    }
    return out;
  });
  r4.forEach((r) => report('4 bot lap, ' + (r.nodes + 1) + ' nodes: ' + r.id, r.lap > 0 && !r.nan && r.walls === 0 && r.spins === 0 && r.inside < 0.02,
    `lap ${r.lap.toFixed(1)} s (avg ${(864 / r.lap).toFixed(1)} m/s, max ${r.vmax.toFixed(1)}), walls ${r.walls}, spins ${r.spins}, max slip ${(r.maxSlip * 57.3).toFixed(0)} deg, off the carriageway ${r.offRoad.toFixed(1)} s`));
  const numbers = r4.map((r) => `${r.id}: lap ${r.lap.toFixed(1)} s, walls ${r.walls}, spins ${r.spins}, max slip ${(r.maxSlip * 57.3).toFixed(0)} deg`).join('\n   ');

  // ---- 5. two cars head-on
  const r5 = await p.evaluate(() => {
    const SW = __sw.SW, V = SW.vehicles, out = [];
    [['sedan', 'sedan', 12, 12], ['hatch', 'van', 14, 10], ['coupe', 'pickup', 20, 0]].forEach((cs) => {
      H.fresh();
      const a = V.spawn(cs[0], 200, H.row, Math.PI / 2, { driver: 'ai', sim: 'full' }), c = V.spawn(cs[1], 230, H.row, -Math.PI / 2, { driver: cs[3] ? 'ai' : null, sim: cs[3] ? 'full' : 'parked' });
      a.vel.set(cs[2], 0, 0); c.vel.set(-cs[3], 0, 0); H.crashes.length = 0;
      const p0 = a.mass * cs[2] - c.mass * cs[3]; let pHit = null, va = 0, vc = 0, k = 0;
      for (k = 0; k < 240; k++) { const pa = a.vel.x, pc = c.vel.x; H.fast(1); if (pHit === null && H.crashes.length) { pHit = { before: a.mass * pa + c.mass * pc, after: a.mass * a.vel.x + c.mass * c.vel.x }; va = a.vel.x; vc = c.vel.x; } }
      const gap = Math.abs(c.pos.x - a.pos.x) - (a.length + c.length) / 2;
      out.push({ pair: cs[0] + ' ' + cs[2] + ' m/s vs ' + cs[1] + ' ' + cs[3] + ' m/s', p0: p0, hit: pHit, va: va, vc: vc, gap: gap, crash: H.crashes.length, sims: a.sim + '/' + c.sim, ok: H.finite(a) && H.finite(c), event: H.crashes[0] });
    });
    return out;
  });
  r5.forEach((r) => report('5 head-on: ' + r.pair, r.ok && r.hit && Math.abs(r.hit.after - r.hit.before) <= 0.03 * (Math.abs(r.hit.before) + 2000) && r.gap > -0.02 && r.crash >= 1 && r.vc > r.va,
    r.hit ? `momentum ${r.hit.before.toFixed(0)} -> ${r.hit.after.toFixed(0)} kg m/s across the hit, speeds after ${r.va.toFixed(1)} and ${r.vc.toFixed(1)} m/s, gap at rest ${r.gap.toFixed(2)} m, closing ${r.event.sp.toFixed(1)} m/s, ended ${r.sims}` : 'no crash event'));

  // ---- 5b. rail and parked cars as obstacles, crimes once a second, the full-sim budget
  const r5b = await p.evaluate(() => {
    const SW = __sw.SW, V = SW.vehicles, o = {};
    H.fresh(); H.crimes.length = 0; H.crashes.length = 0;
    const me = V.spawn('sedan', 200, H.row, Math.PI / 2), rail = V.spawn('hatch', 215, H.row, Math.PI / 2, { driver: 'ai', sim: 'rail' });
    V.enter(me); me.vel.set(12, 0, 0); const rx = rail.pos.x;
    for (let k = 0; k < 90; k++) { rail.speed = 0; H.fast(1); }
    o.railMoved = Math.abs(rail.pos.x - rx); o.bumped = rail.bumped > 0 && rail.bumpedAt > 0; o.railCrash = H.crashes.length; o.crime = H.crimes.map((c) => c.type + ':' + c.severity).join(','); o.gap = rail.pos.x - me.pos.x - (rail.length + me.length) / 2;
    // ramming again and again inside one second gives one crime
    H.crimes.length = 0; SW.time = Math.floor(SW.time) + 10;
    for (let n = 0; n < 3; n++) { me.pos.x = rail.pos.x - 6; me.vel.set(12, 0, 0); for (let k = 0; k < 15; k++) H.fast(1); }
    o.crimesIn45Steps = H.crimes.length;
    // a patrol car
    H.fresh(); H.crimes.length = 0; const me2 = V.spawn('coupe', 200, H.row, Math.PI / 2), pat = V.spawn('cruiser', 209, H.row, -Math.PI / 2, { driver: 'patrol', sim: 'full' });
    V.enter(me2); me2.vel.set(10, 0, 0); H.fast(60); o.patrolCrime = H.crimes.map((c) => c.type + ':' + c.severity).join(',');
    // being rammed while standing still is not the player's crime
    H.fresh(); H.crimes.length = 0; const me3 = V.spawn('coupe', 200, H.row, Math.PI / 2), pat3 = V.spawn('cruiser', 209, H.row, -Math.PI / 2, { driver: 'patrol', sim: 'full' });
    V.enter(me3); pat3.vel.set(-10, 0, 0); H.fast(60); o.rammedCrimes = H.crimes.length;
    // budget
    H.fresh(); const cap = SW.TUNING.budget.fullSim; for (let k = 0; k < cap + 4; k++) V.spawn('hatch', 100 + k * 8, H.row, Math.PI / 2, { driver: 'ai', sim: 'full' });
    o.full = V.fullCount; o.cap = cap; const pk = V.spawn('van', 60, H.row, Math.PI / 2); V.enter(pk); H.fast(2); o.fullWithPlayer = V.fullCount; o.playerSim = pk.sim;
    // people (a stand-in for peds.js if it is not loaded)
    if (!SW.peds) {
      H.fresh(); H.crimes.length = 0; H.events.length = 0; const ped = { pos: { x: 230, z: H.row } };
      SW.peds = { list: [ped], nearby: (x, z, r, out) => { out.length = 0; if (Math.hypot(ped.pos.x - x, ped.pos.z - z) < r) out.push(ped); return out; } };
      const me4 = V.spawn('sedan', 200, H.row, Math.PI / 2); V.enter(me4); me4.vel.set(9, 0, 0); __sw.press('moveZ', 0.5); H.fast(300); H.keys();
      o.hitped = H.events.filter((e) => e === 'veh:hitped').length; o.pedCrime = H.crimes.map((c) => c.type + ':' + c.severity).join(',');
      delete SW.peds;
    }
    return o;
  });
  report('5b rail car is an obstacle that is not moved', r5b.railMoved === 0 && r5b.bumped && r5b.railCrash >= 1 && r5b.crime === 'hitcar:1' && r5b.gap > -0.3, JSON.stringify({ railMoved: r5b.railMoved, bumped: r5b.bumped, crashEvents: r5b.railCrash, crime: r5b.crime, gap: +r5b.gap.toFixed(2) }));
  report('5b crimes at most once a second; patrol; rammed', r5b.crimesIn45Steps === 1 && r5b.patrolCrime === 'hitpatrol:2' && r5b.rammedCrimes === 0, `3 rams in 0.75 s -> ${r5b.crimesIn45Steps} crime; patrol hit -> ${r5b.patrolCrime}; rammed while still -> ${r5b.rammedCrimes} crimes`);
  report('5b full-sim budget', r5b.full <= r5b.cap && r5b.fullWithPlayer <= r5b.cap && r5b.playerSim === 'full', `asked for ${r5b.cap + 4} full cars, got ${r5b.full} (cap ${r5b.cap}); with the player in another: ${r5b.fullWithPlayer}`);
  if (r5b.hitped !== undefined) report('5b people (stand-in peds)', r5b.hitped === 1 && r5b.pedCrime === 'hitped:2', `veh:hitped x${r5b.hitped}, crime ${r5b.pedCrime}`);

  // ---- 6. in and out
  const r6 = await p.evaluate(() => {
    const SW = __sw.SW, V = SW.vehicles, C = SW.city, P = SW.player, out = [], pt = { x: 0, z: 0 };
    // a wall to park against: the west face of a building
    let bx = null; for (let i = 3; i <= 6 && !bx; i++) C.chunk(i, 3).boxes.forEach((b) => { if (!bx && b.z1 - b.z0 > 12) bx = b; });
    const where = [['in the lane', 300, H.row, Math.PI / 2], ['left side on a wall', bx.x1 + 0.95, (bx.z0 + bx.z1) / 2, 0], ['right side on a wall', bx.x0 - 0.95, (bx.z0 + bx.z1) / 2, 0]];
    for (const id of ['sedan', 'van']) where.forEach((w) => {
      H.fresh(); H.events.length = 0; const v = V.spawn(id, w[1], w[2], w[3]);
      const sideCar = w[0] === 'in the lane' ? null : null;
      P.pos.x = v.pos.x + Math.cos(v.yaw) * 2; P.pos.z = v.pos.z - Math.sin(v.yaw) * 2; P.mode = 'foot';
      const okIn = V.enter(v), modeIn = P.mode; H.fast(5);
      __sw.press('moveZ', 1); H.fast(40); __sw.press('moveZ', 0); const fastExit = (v.speed > 2.5) ? V.exit() : 'n/a';
      __sw.press('moveZ', -1); let n = 0; while (v.speed > 0.3 && n++ < 300) H.fast(1); __sw.press('moveZ', 0); H.fast(20);
      __sw.press('use', 1); H.fast(1); __sw.press('use', 0); H.fast(30);
      const s = Math.sin(v.yaw), c = Math.cos(v.yaw), dx = P.pos.x - v.pos.x, dz = P.pos.z - v.pos.z, f = Math.abs(dx * s + dz * c) - v.length / 2, r = Math.abs(-dx * c + dz * s) - v.width / 2;
      const dCar = Math.hypot(Math.max(f, 0), Math.max(r, 0)); pt.x = P.pos.x; pt.z = P.pos.z;
      out.push({ id: id, where: w[0], okIn: okIn, modeIn: modeIn, fastExit: fastExit, mode: P.mode, veh: P.vehicle === null, driver: v.driver, sim: v.sim, dCar: dCar, left: dx * c - dz * s, wall: !!C.resolveCircle(pt, SW.TUNING.player.radius), clear: C.raycast(v.pos.x, v.pos.z, P.pos.x, P.pos.z) >= 1, ev: H.events.join(',') });
    });
    return out;
  });
  r6.forEach((r) => report('6 in and out: ' + r.id + ' ' + r.where, r.okIn && r.modeIn === 'car' && r.fastExit !== true && r.mode === 'foot' && r.veh && r.driver === null && r.sim === 'parked' && r.dCar >= 0.35 && r.dCar < 2.6 && !r.wall && r.clear && r.ev === 'player:enter,player:exit' && (r.where !== 'in the lane' || r.left > 0),
    `exit at speed refused: ${r.fastExit === false}; stands ${r.dCar.toFixed(2)} m from the body on the ${r.left > 0 ? 'left' : 'right'}, in a wall: ${r.wall}, car ${r.sim}, events ${r.ev}`));

  // ---- 7. sixty seconds of random inputs
  const r7 = await p.evaluate(() => {
    const SW = __sw.SW, V = SW.vehicles, C = SW.city; H.fresh();
    const rnd = SW.rng(77), cx = 4 * C.CH + 8, cz = 3 * C.CH + 8, cars = [];
    const me = V.spawn('coupe', cx, cz + 20, 0); V.enter(me);
    ['hatch', 'sedan', 'pickup', 'van', 'cruiser'].forEach((id, k) => cars.push(V.spawn(id, cx + 2.5, cz - 30 - k * 9, 0, { driver: k === 4 ? 'patrol' : 'ai', sim: 'full' })));
    for (let k = 0; k < 5; k++) V.spawn(['hatch', 'sedan', 'van'][k % 3], cx - 20 - k * 8, cz + 2.5, Math.PI / 2);
    const rail = V.spawn('sedan', cx + 30, cz - 2.5, -Math.PI / 2, { driver: 'ai', sim: 'rail' });
    let bad = 0, worst = 0, maxSp = 0, firstBad = null; const keys = ['moveX', 'moveZ'];
    for (let k = 0; k < 3600; k++) {
      if (k % 20 === 0) { __sw.press('moveX', Math.round(rnd() * 2 - 1)); __sw.press('moveZ', rnd() < 0.75 ? 1 : Math.round(rnd() * 2 - 1)); __sw.press('brake', rnd() < 0.2 ? 1 : 0);
        cars.forEach((c) => { c.ctrl.steer = rnd() * 2 - 1; c.ctrl.throttle = rnd() < 0.8 ? 1 : -1; c.ctrl.brake = rnd() < 0.1 ? 1 : 0; c.ctrl.handbrake = rnd() < 0.15; }); }
      if (k === 1800) cars[0].ctrl.steer = NaN;                    // junk from an owner must not poison anything
      if (k === 1900) cars[1].ctrl.throttle = Infinity;
      rail.pos.x -= 8 / 60; rail.speed = 8; if (rail.pos.x < cx - 150) rail.pos.x = cx + 150;
      H.fast(1);
      V.list.forEach((v) => { if (!H.finite(v) || !C.inWorld(v.pos.x, v.pos.z)) { bad++; firstBad = firstBad || { k: k, id: v.type }; } if (v.sim === 'full') { worst = Math.max(worst, H.inside(v)); maxSp = Math.max(maxSp, Math.hypot(v.vel.x, v.vel.z)); } });
    }
    H.keys(); const cam = SW.R.camera.position;
    return { bad: bad, firstBad: firstBad, worst: worst, maxSp: maxSp, crashes: H.crashes.length, cars: V.list.length, full: V.fullCount, cam: [cam.x, cam.y, cam.z].every(isFinite), errors: SW.errors.slice(0, 3) };
  });
  report('7 random inputs for 60 s, 12 cars', r7.bad === 0 && r7.worst < 0.02 && r7.cam && r7.errors.length === 0 && r7.maxSp < 45, `non-finite or out-of-world states ${r7.bad}, deepest in a wall ${r7.worst.toFixed(4)} m, top speed seen ${r7.maxSp.toFixed(1)} m/s, ${r7.crashes} crash events, full-sim cars at the end ${r7.full}` + (r7.errors.length ? ' ' + r7.errors.join('|') : ''));

  // ---- 8. spawn and remove 200 times
  const r8 = await p.evaluate(() => {
    const SW = __sw.SW, V = SW.vehicles, ids = Object.keys(V.TYPES), info = SW.R.renderer.info; H.fresh();
    const cam = SW.R.camera; cam.position.set(300, 30, H.row - 40); cam.lookAt(300, 0, H.row);
    const all = ids.map((id, k) => V.spawn(id, 280 + k * 8, H.row, 1)); __sw.step(2); all.forEach((v) => V.remove(v)); __sw.step(1);
    const g0 = info.memory.geometries, t0 = info.memory.textures, kids0 = SW.R.scene.children.length, pr0 = info.programs ? info.programs.length : 0;
    const rnd = SW.rng(5); let live = [];
    for (let k = 0; k < 200; k++) { live.push(V.spawn(ids[(rnd() * ids.length) | 0], 200 + rnd() * 200, H.row + rnd() * 4, rnd() * 6)); if (live.length > 12) { V.remove(live.shift()); } if (k % 20 === 0) __sw.step(1); }
    live.forEach((v) => V.remove(v)); __sw.step(1);
    return { g0: g0, g1: info.memory.geometries, t0: t0, t1: info.memory.textures, kids0: kids0, kids1: SW.R.scene.children.length, pr0: pr0, pr1: info.programs ? info.programs.length : 0, left: V.list.length, calls: SW.R.calls };
  });
  report('8 spawn / remove x200', r8.g0 === r8.g1 && r8.t0 === r8.t1 && r8.left === 0, `geometries ${r8.g0} -> ${r8.g1}, textures ${r8.t0} -> ${r8.t1}, scene children ${r8.kids0} -> ${r8.kids1} (pools grow to the busiest moment, then hold), draw calls with no cars ${r8.calls}`);

  // ---- 9. cost: 18 cars in view
  const r9 = await p.evaluate(() => {
    const SW = __sw.SW, V = SW.vehicles, ids = Object.keys(V.TYPES); H.fresh(); __sw.step(1); const base = SW.R.calls, baseT = SW.R.tris;
    for (let k = 0; k < 18; k++) V.spawn(ids[k % 6], 260 + (k % 9) * 7, H.row + (k < 9 ? 0 : 6), Math.PI / 2);
    const cam = SW.R.camera; cam.position.set(290, 25, H.row - 45); cam.lookAt(290, 0, H.row); __sw.step(2);
    const t0 = performance.now(); H.fast(600); const ms = (performance.now() - t0) / 600;
    return { calls: SW.R.calls - base, tris: SW.R.tris - baseT, ms: ms };
  });
  report('9 cost of 18 cars', r9.calls <= 18 * 3 + 6, `${r9.calls} draw calls and ${r9.tris} triangles more than an empty scene (shadow pass included); step + frame without drawing ${r9.ms.toFixed(3)} ms in this headless browser`);

  const e = errs.filter((x) => !/fonts|ERR_|404/.test(x));
  report('no console errors', e.length === 0, e.slice(0, 3).join(' | '));
  console.log('\nTUNING NUMBERS\n   ' + numbers);
  await b.close();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
