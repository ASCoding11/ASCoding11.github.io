/* Slickwater: how often a fair scripted player gets away. A tool to tune by, not part of the suite: it checks nothing.
     node tests/esc.js [modes] [from] [to]        BASE as in bot.js; the default is every mode, goes 0 to 20
   modes, comma separated:  foot:1 foot:2     starts on foot in a street, free to take a car
                            coupe:1 coupe:2   starts in a moving car (any type in TYPES)
                            first             Borrowed Time from a clean save, the first go
                            lunch             Lunch Rush the first time, in the free Pip, waiting in every queue
                            rush              the same, passing queues and running lights, as a player in a hurry would
   A go is a seed: the same goes give the same result, so tune on some (say 100 to 120) and score once on others. A chase
   that is still on after 240 s counts as TIME, and so does a job after 600 s. TRACE=1 prints the last seconds of every go that ended in a catch.
   TUNE="SW.TUNING.heat.bustTime = 3" tries a number. The last line of a mode gives who won, how long the chases took, and
   the other cars on the road within 70 m ahead (and how many of them stood in the player's own line).
   It drives with bot.js, but knows of the Patrol, other cars and the heat only what the camera or the minimap showed
   0.25 s ago (EY below), and forgets a patrol car 6 s after it was last shown. */
const fs = require('fs'), os = require('os'), path = require('path');
const V = 22, VC = 8;                                       // m/s it cruises and corners at when chased
// bot.js, looking through those eyes
let src = fs.readFileSync(path.join(__dirname, 'bot.js'), 'utf8');
const swap = (a, b) => { if (!src.includes(a)) throw new Error('bot.js changed: ' + a); src = src.split(a).join(b); };
swap('const step = (n) => { drawing = false; __sw.step(n); drawing = true; };', 'const step = (n) => { drawing = false; for (let q = 0; q < n; q++) { __sw.step(1); if (window.EY) EY.see(); } drawing = true; };');
swap('const U = SW.heat.units', 'const U = EY.units()'); swap('SW.vehicles.list.forEach((c)', 'EY.cars().forEach((c)'); swap('SW.peds.list.forEach((c)', 'EY.now().peds.forEach((c)');
swap('if (SW.heat.level === 0) return 0;', 'if (EY.now().lv === 0) return 0;'); swap('hot = () => SW.heat.level > 0', 'hot = () => EY.now().lv > 0'); swap('v: B.gentle ? 16 : 26, vc: B.gentle ? 6 : 10', 'v: ' + V + ', vc: ' + VC);
const file = path.join(os.tmpdir(), 'slickwater-esc-' + process.pid + '.js'); fs.writeFileSync(file, src); const { open } = require(file); fs.unlinkSync(file);

function eyes() {
  const SW = window.SW, C = SW.city, P = SW.player, H = SW.heat, B = window.B, EY = window.EY = {}, press = __sw.press, f = new THREE.Vector3(), LAG = 15, seen = new Map(), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let Q = [], R = 95;
  const sum = { n: 0, ahead: 0, line: 0 };
  const inCam = (x, z, max) => { const c = SW.R.camera; c.getWorldDirection(f); const dx = x - c.position.x, dz = z - c.position.z, h = Math.hypot(f.x, f.z) || 1, fw = (dx * f.x + dz * f.z) / h, rt = (-dx * f.z + dz * f.x) / h; return Math.hypot(dx, dz) <= max && fw > 0 && Math.abs(rt) < fw * Math.tan(c.fov * Math.PI / 360) * (1366 / 768) + 1.5 && C.sees(c.position.x, c.position.z, x, z); };
  const mini = (p) => { const y = P.camYaw, dx = p.x - P.pos.x, dz = p.z - P.pos.z, fw = dx * Math.sin(y) + dz * Math.cos(y), rt = dx * Math.cos(y) - dz * Math.sin(y); return Math.abs(rt) < R && fw < 1.16 * R && fw > -0.84 * R; };
  EY.see = () => {
    R = SW.damp(R, 85 + Math.min(110, (P.vehicle ? Math.abs(P.vehicle.speed) : 0) * 3.2), 3, 1 / 60);
    const s = { t: SW.time, lv: H.level, zone: [H.zone.x, H.zone.z, H.zone.r], bust: H.bust, cars: [], peds: [] };
    for (const v of SW.vehicles.list) {
      if (v === P.vehicle) continue; const cop = v.driver === 'patrol', vis = dist(v.pos, P.pos) < 9 || inCam(v.pos.x, v.pos.z, cop ? 150 : 110);
      if (vis || (cop && H.state === 'pursuit' && mini(v.pos))) s.cars.push({ ref: v, vis: vis, pos: { x: v.pos.x, z: v.pos.z }, yaw: v.yaw, speed: v.speed, driver: v.driver, length: v.length, width: v.width, vel: { x: v.vel.x, z: v.vel.z } });
    }
    if (H.level) {                                           // only counted, the bot never sees this
      const y = P.vehicle ? P.vehicle.yaw : P.camYaw, sy = Math.sin(y), cy = Math.cos(y); sum.n++;
      for (const v of SW.vehicles.list) { if (v === P.vehicle || !v.driver || v.driver === 'patrol') continue; const dx = v.pos.x - P.pos.x, dz = v.pos.z - P.pos.z, fw = dx * sy + dz * cy, rt = Math.abs(dx * cy - dz * sy); if (fw > 0 && fw < 70 && rt < 12) { sum.ahead++; if (rt < 1.8) sum.line++; } }
    }
    for (const q of SW.peds.list) if (dist(q.pos, P.pos) < 45) s.peds.push({ pos: { x: q.pos.x, z: q.pos.z }, vel: q.vel ? { x: q.vel.x, z: q.vel.z } : null });
    Q.push(s); if (Q.length > LAG + 1) Q.shift(); const o = Q[0];
    for (const c of o.cars) if (c.driver === 'patrol') seen.set(c.ref, { t: o.t, c: c });
    for (const [k, m] of seen) if (SW.time - m.t > 6 || o.lv === 0) seen.delete(k);
    if (window.TR) { TR.push([SW.time.toFixed(1), P.mode, P.pos.x.toFixed(0), P.pos.z.toFixed(0), 'v' + (P.vehicle ? P.vehicle.speed : P.vel.length()).toFixed(1), 'keys', SW.input.axis('moveZ').toFixed(1), SW.input.axis('moveX').toFixed(1), H.state, 'bust ' + H.bust.toFixed(2)].concat(SW.vehicles.list.filter((v) => v !== P.vehicle && dist(v.pos, P.pos) < 14).map((v) => { const y = P.vehicle ? P.vehicle.yaw : P.yaw, dx = v.pos.x - P.pos.x, dz = v.pos.z - P.pos.z; return (v.driver || 'empty') + ' f' + (dx * Math.sin(y) + dz * Math.cos(y)).toFixed(0) + ' r' + (-dx * Math.cos(y) + dz * Math.sin(y)).toFixed(0) + ' v' + v.speed.toFixed(0); })).join(' ')); if (TR.length > 900) TR.shift(); }
  };
  EY.sum = () => { const r = { ahead: +(sum.ahead / (sum.n || 1)).toFixed(2), line: +(sum.line / (sum.n || 1)).toFixed(2) }; sum.n = sum.ahead = sum.line = 0; return r; };
  EY.now = () => Q[0] || { lv: 0, zone: [0, 0, 0], bust: 0, cars: [], peds: [] }; EY.reset = () => { Q = []; seen.clear(); };
  EY.cars = () => EY.now().cars.filter((c) => c.ref !== P.vehicle);
  EY.units = () => [...seen.values()].map((m) => { const dt = Math.min(2.5, SW.time - m.t), c = m.c; return { pos: { x: c.pos.x + c.vel.x * dt, z: c.pos.z + c.vel.z * dt }, yaw: c.yaw, speed: c.speed }; });

  // ---- on foot: the cheapest walk on a 2 m grid to somewhere, dear near patrol cars, in their sight, on the road and through standing cars
  const G = 2, W = 488, free = new Uint8Array(W * W), q = { x: 0, z: 0 }, X = (i) => (i % W + 0.5) * G, Z = (i) => (((i / W) | 0) + 0.5) * G, cost = new Float64Array(W * W), from = new Int32Array(W * W);
  const ok = (i) => { if (!free[i]) { q.x = X(i); q.z = Z(i); free[i] = C.resolveCircle(q, 0.5) ? 2 : C.surface(X(i), Z(i)) === 'road' ? 3 : 1; } return free[i] !== 2; };
  function plan(goal, Us, want) {
    cost.fill(Infinity); const cl = (v) => SW.clamp(Math.floor(v / G), 0, W - 1), h = [], extra = new Map();
    const push = (c, i) => { let k = h.length; h.push([c, i]); while (k) { const p = (k - 1) >> 1; if (h[p][0] <= h[k][0]) break; [h[p], h[k]] = [h[k], h[p]]; k = p; } };
    const pop = () => { const r = h[0], l = h.pop(); if (h.length) { h[0] = l; let k = 0; for (;;) { let a = 2 * k + 1; if (a >= h.length) break; if (a + 1 < h.length && h[a + 1][0] < h[a][0]) a++; if (h[k][0] <= h[a][0]) break; [h[a], h[k]] = [h[k], h[a]]; k = a; } } return r; };
    for (const c of EY.now().cars) {
      if (dist(c.pos, P.pos) > 30 || Math.abs(c.speed) > 4 || c.ref === want) continue; const s = Math.sin(c.yaw), k = Math.cos(c.yaw);
      for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const x = (Math.floor(c.pos.x / G) + a + 0.5) * G, z = (Math.floor(c.pos.z / G) + b + 0.5) * G, dx = x - c.pos.x, dz = z - c.pos.z; if (Math.abs(dx * s + dz * k) < c.length / 2 + 1 && Math.abs(-dx * k + dz * s) < c.width / 2 + 1) extra.set(Math.floor(z / G) * W + Math.floor(x / G), 40); }
    }
    const s0 = cl(P.pos.z) * W + cl(P.pos.x); cost[s0] = 0; from[s0] = -1; push(0, s0); let best = -1, bc = Infinity, n = 0;
    while (h.length && n++ < 60000) {
      const [c, i] = pop(); if (c > cost[i]) continue; if (c >= bc) break; const g = goal(i); if (c + g < bc) { bc = c + g; best = i; }
      for (const m of [1, -1, W, -W]) {
        const j = i + m; if (j < 0 || j >= W * W || Math.abs(j % W - i % W) > 1 || !ok(j)) continue; const x = X(j), z = Z(j); let e = 1 + (free[j] === 3 ? 1.2 : 0) + (extra.get(j) || 0);
        for (const u of Us) { const d = Math.hypot(u.pos.x - x, u.pos.z - z); if (d < 12) e += (12 - d) * 2; if (d < 55 && C.sees(u.pos.x, u.pos.z, x, z)) e += 2.5; }
        if (c + e < cost[j]) { cost[j] = c + e; from[j] = i; push(c + e, j); }
      }
    }
    if (best < 0) return null; const r = []; for (let k = best; k >= 0; k = from[k]) r.push(k); return r.reverse();
  }
  const go = (x, z) => { const e = SW.angDiff(P.camYaw, SW.yawTo(x - P.pos.x, z - P.pos.z)); SW.input.addLook(-e / 0.0024 * 0.25, 0); press('moveZ', Math.cos(e)); press('moveX', -Math.sin(e)); press('sprint', 1); };
  function foot(t1, avoid) {
    let way = null, k = 0, re = 0, still = 0, ask = 0; const at = SW.time, no = (v) => v === avoid && SW.time - at < 6;
    while (P.mode === 'foot' && SW.state === 'play' && H.level && SW.time < t1) {
      const n = EY.now(), Us = EY.units();
      if (!P.tumbling) { const v = SW.vehicles.nearest(P.pos.x, P.pos.z, SW.TUNING.player.useRange), can = v && v.driver !== 'patrol' && !no(v) && v.health > 35; ask = can ? ask + 1 : 0; if (can && ask > LAG) { B.keys(); B.tapUse(); ask = 0; continue; } }      // "Press E to drive" has been up for 0.25 s
      re -= 1 / 60;
      if (re <= 0 || !way) {
        re = Us.some((u) => dist(u.pos, P.pos) < 10) ? 0.25 : 0.7; let car = null, cs = 45; const z = n.zone;
        for (const c of n.cars) { if (!c.vis || c.driver === 'patrol' || c.driver === 'player' || Math.abs(c.speed) > (c.driver ? 3 : 0.5) || no(c.ref) || c.ref.health < 36) continue; let d = dist(c.pos, P.pos); for (const u of Us) if (dist(u.pos, c.pos) < 14) d += 60; if (d < cs) { cs = d; car = c; } }
        way = car && plan((i) => (Math.hypot(X(i) - car.pos.x, Z(i) - car.pos.z) < 2.9 ? 0 : Infinity), Us, car.ref);
        if (!way) way = plan((i) => { const x = X(i), y = Z(i); if (Math.hypot(x - z[0], y - z[1]) < z[2] + 12) return Infinity; return (free[i] === 3 ? 40 : 0) + (Us.some((u) => Math.hypot(u.pos.x - x, u.pos.z - y) < 60 && C.sees(u.pos.x, u.pos.z, x, y)) ? 60 : 0); }, Us);
        k = 1;
      }
      let side = null; for (const u of Us) { const dx = P.pos.x - u.pos.x, dz = P.pos.z - u.pos.z, fx = Math.sin(u.yaw), fz = Math.cos(u.yaw), fw = dx * fx + dz * fz, rt = -dx * fz + dz * fx; if (u.speed > 4 && fw > 0 && fw < u.speed * 1.1 + 3 && Math.abs(rt) < 2.2) { const s = rt >= 0 ? 4 : -4; side = [P.pos.x - fz * s, P.pos.z + fx * s]; } }      // out of the way of one coming at us
      const gap = (i) => Math.hypot(X(way[i]) - P.pos.x, Z(way[i]) - P.pos.z);
      if (side) go(side[0], side[1]);
      else if (way && way.length > k) { while (k < way.length - 1 && gap(k) < 1.5) k++; let m = k; while (m < way.length - 1 && m < k + 3 && C.sees(P.pos.x, P.pos.z, X(way[m + 1]), Z(way[m + 1]))) m++; go(X(way[m]), Z(way[m])); if (k === way.length - 1 && gap(k) < 1.2) B.keys(); }
      else { const u = Us.sort((a, b) => dist(a.pos, P.pos) - dist(b.pos, P.pos))[0]; if (u) go(2 * P.pos.x - u.pos.x, 2 * P.pos.z - u.pos.z); else B.keys(); }
      still = P.vel.length() < 0.4 && way && way.length > k + 1 && !P.tumbling ? still + 1 : 0;
      if (still > 40) { B.keys(); const a = SW.rng(still + Math.round(SW.time * 10))() * 6.28; for (let i = 0; i < 30; i++) { go(P.pos.x + Math.sin(a) * 5, P.pos.z + Math.cos(a) * 5); B.step(1); } still = re = 0; continue; }
      B.step(1);
    }
    B.keys();
  }
  EY.run = (secs, leave) => {                                // until the heat is gone, the player is caught, or secs have passed; leave: get out of a car that is pinned or wrecked
    const t1 = SW.time + secs, t0 = SW.time; let avoid = null, rides = 0;
    while (SW.state === 'play' && H.level && SW.time < t1) {
      if (P.mode === 'foot') { foot(t1, avoid); if (P.mode === 'car') rides++; continue; }
      const v = P.vehicle; B.lose(t1 - SW.time, () => leave && (EY.now().bust > 0.3 || v.health < 12) && Math.abs(v.speed) < 1.9);
      if (P.mode !== 'car' || !H.level || SW.state !== 'play') continue;
      if (!leave) { B.step(1); continue; }
      avoid = v; B.keys(); for (let i = 0; i < 40 && P.mode === 'car'; i++) { press('use', i % 4 < 2 ? 1 : 0); B.step(1); } press('use', 0);
      if (P.mode === 'car') B.drive(v.pos.x + 30, v.pos.z, { v: 20, vc: 9, wild: true, stop: false, stopR: 5, max: 2 });
    }
    return { r: SW.state === 'caught' ? 'CAUGHT' : SW.state === 'down' ? 'DOWN' : H.level ? 'TIME' : 'LOST', t: Math.round(SW.time - t0), in: P.mode, rides: rides, hp: P.vehicle ? Math.round(P.vehicle.health) : null };
  };
  const SPOTS = [[200, 293], [440, 490], [680, 395], [297, 685], [870, 587], [104, 200], [584, 776], [392, 104], [776, 296], [488, 872]];
  EY.chase = (kind, lv, k) => {
    if (SW.state !== 'play') SW.game.respawn(); H.clear(); EY.reset(); const s = SPOTS[k % 10], yaw = k % 20 < 10 ? 1.57 : -1.57;
    P.place(434, 104, yaw); SW.vehicles.list.filter((v) => v.driver === 'patrol').forEach((v) => SW.vehicles.remove(v)); H.suppress(true); B.step(120 + k * 37); H.suppress(false); H.clear(); EY.reset();      // nobody rings in what the last go did
    if (kind === 'foot') { P.place(s[0], s[1] - 7, yaw); B.step(150); }
    else { P.place(s[0], s[1], yaw); SW.traffic.clearNear(s[0], s[1], 12); B.step(5); SW.vehicles.enter(SW.vehicles.spawn(kind, s[0], s[1], yaw, { driver: null, sim: 'parked', owner: 't' })); press('moveZ', 1); B.step(120); B.keys(); }
    H.add(lv); EY.sum(); return Object.assign(EY.run(240, kind === 'foot'), EY.sum());
  };
  // ---- the first two jobs, once each
  const stand = (n) => { const p = C.places[n]; for (let i = 0; i < 4 && !SW.mission.active && SW.state === 'play'; i++) { if (P.mode === 'car') B.tapUse(); B.walkTo(p.x, p.z, 1, 20); B.step(60); } };
  EY.job = (id, k, wild) => {
    const M = SW.mission, on = () => M.active && M.active.id === id && SW.state === 'play'; let why = '', heat = 0; SW.on('mission:fail', (m, w) => { why = w; });
    B.step(10 + k * 61);
    if (id === 'lunch-rush') { for (let i = 0; i < 5 && P.mode !== 'car'; i++) B.getIn(SW.garage.own, 30); const d = C.places.diner; for (let i = 0; i < 4 && !M.active; i++) { if (H.level) EY.run(200, false); else B.drive(d.x, d.z, { v: 15, vc: 6, stopR: 7, max: 200, until: () => H.level > 0 }); if (Math.hypot(d.x - P.pos.x, d.z - P.pos.z) < 14) break; } stand('diner'); } else stand('pier');
    if (!on()) return { r: 'NOT STARTED', state: SW.state, at: [P.pos.x, P.pos.z].map(Math.round) };
    const legs = [], clocks = []; let at = SW.time; SW.on('mission:phase', () => { if (legs.length < 3 && on() && s.timer && s.n > legs.length) { legs.push(Math.round(SW.time - at)); at = SW.time; clocks.push(Math.round(s.timer.total)); } }); SW.on('mission:done', () => { if (s.timer) legs.push(Math.round(SW.time - at)); });      // lunches: how long each took
    const t0 = SW.time, s = M.ctx.state, car = s.coupe || SW.garage.own, g = C.places.garage;
    while (on() && SW.time - t0 < 600) {
      if (P.vehicle !== car && !(id === 'lunch-rush' && P.mode === 'car')) { if (P.mode === 'car') { B.keys(); B.step(60); B.tapUse(); } else B.getIn(car, 60); continue; }
      if (H.level) { const h = SW.time; B.lose(150, () => !on()); B.step(1); heat += SW.time - h; continue; }
      if (id === 'lunch-rush') { const q = s.n, d = s.drops[q]; B.drive(d.x, d.z, { v: 20, vc: 8, stopR: 6, max: 120, wild: wild, until: () => !on() || s.n !== q || H.level > 0 }); B.step(20); continue; }
      if (M.phase !== 'deliver') { press('moveZ', 1); B.step(120); B.keys(); continue; }
      B.drive(g.x, g.z, { v: 17, stopR: 5, max: 120, until: () => !on() || H.level > 0 });
    }
    return { r: SW.save.missions[id] ? 'DONE' : on() ? 'TIME' : 'FAILED', t: Math.round(SW.time - t0), why: why, legs: legs, clocks: clocks, cold: s.cold, chased: Math.round(heat), ...EY.sum() };
  };
}
(async () => {
  const modes = (process.argv[2] || 'foot:1,foot:2,coupe:1,coupe:2,first,lunch').split(','), a = +(process.argv[3] || 0), z = +(process.argv[4] || 20); let br;
  const page = async (save) => { const o = await open({ browser: br, save: save }); br = o.b; await o.p.evaluate(eyes); await o.p.evaluate(([t, u]) => { if (t) window.TR = []; (0, eval)(u); B.draw(false); __sw.start(); B.step(20); }, [!!process.env.TRACE, process.env.TUNE || '']); return o; };
  for (const m of modes) {
    const [kind, lv] = m.split(':'), out = []; let o = lv ? await page({ v: 1, cash: 0, missions: {}, hints: {} }) : null;
    for (let k = a; k < z; k++) {
      if (!lv) o = await page(kind === 'first' ? undefined : { v: 1, cash: 400, missions: { 'borrowed-time': { done: true, best: 90 } }, garage: { owned: { car: [1] }, worn: { car: 1 } }, hints: {} });
      const r = lv ? await o.p.evaluate(([k, l, n]) => EY.chase(k, l, n), [kind, +lv, k]) : await o.p.evaluate(([id, n, w]) => EY.job(id, n, w), [kind === 'first' ? 'borrowed-time' : 'lunch-rush', k, kind === 'rush']);
      out.push(r); console.log(m, k, JSON.stringify(r)); if (process.env.TRACE && /CAUGHT|FAILED|TIME/.test(r.r)) console.log((await o.p.evaluate(() => TR.filter((s, i) => (TR.length - i) % 20 === 1))).join('\n'));
      const e = o.p.errs.concat(await o.p.evaluate(() => SW.errors)); if (e.length) console.log('ERRORS', e.join(' | ')); if (!lv) await o.ctx.close();
    }
    if (lv) await o.ctx.close(); const n = {}; const num = (a) => a.filter((x) => x != null).sort((x, y) => x - y), mid = (a) => (a.length ? a[a.length >> 1] : '-'), T = num(out.map((r) => (lv ? r.t : r.chased))), L = num(out.filter((r) => r.r === 'LOST' || r.r === 'DONE').map((r) => (lv ? r.t : r.chased))), avg = (k) => (out.reduce((t, r) => t + (r[k] || 0), 0) / out.length).toFixed(2);
    out.forEach((r) => { n[r.r] = (n[r.r] || 0) + 1; }); console.log('== ' + m + ', goes ' + a + ' to ' + (z - 1) + ': ' + JSON.stringify(n) + '; seconds: median ' + mid(T) + ', longest ' + T[T.length - 1] + ', median of those lost ' + mid(L) + '; cars ahead ' + avg('ahead') + ', in line ' + avg('line'));
  }
  await br.close();
})().catch((e) => { console.error(e); process.exit(1); });
