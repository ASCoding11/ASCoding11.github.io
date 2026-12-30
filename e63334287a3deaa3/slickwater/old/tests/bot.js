/* Slickwater: a scripted player for tests. It uses only the named input actions (the ones the keys set) and the camera, and
   knows nothing a player could not find out, except that it plans its way past guards from their rounds.
     const { open } = require('./bot.js'); const { b, p } = await open({ save, w, h, q });    // then window.B in the page
     B.walkTo(x, z, r, maxS, run)          B.getIn(vehicle, maxS)           B.nearCar(maxD, filter)
     B.drive(x, z, { v, vc, stopR, stop, max, until, wild, soft, follow })  keeps its lane and brakes for others unless wild;
                                           follow() returns { x, z, v }: a point just ahead to steer at, no
                                           route, and the speed to go at (for driving along somebody else's trail)
     B.lose(maxS)                          drive away from the Harbor Patrol until the heat is gone
     B.sneak([{ x, z, r, hold }...], o)    on foot to each point in turn, standing still there for hold s, never where a guard
                                           will see: a search over place and time on the guards' own rounds
     B.log                                 every event so far: [time, name, detail] */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8816';
function bot() {
  const SW = window.SW, C = SW.city, B = window.B = {}, realDraw = SW.R.draw; let drawing = true;
  SW.R.draw = () => { if (drawing) realDraw(); };
  B.draw = (on) => { drawing = on; };
  B.log = []; const E = (n) => SW.on(n, (a, b, c) => B.log.push([+SW.time.toFixed(1), n, n === 'veh:crash' ? [a === SW.player.vehicle, b && b.type, +(c||0).toFixed(1)] : n === 'crime' ? a.type : n === 'ped:report' ? b.type : n === 'mission:say' ? [a, b] : n === 'heat:change' ? [a, b] : n === 'mission:done' || n === 'mission:fail' ? b : n==='mission:objective' ? (b && b.text) : n==='state'?[a,b]: null]));
  ['mission:start','mission:objective','mission:say','mission:done','mission:fail','heat:change','heat:spotted','heat:lost','crime','ped:report','state','veh:hitped','cash','respawn','player:enter','player:exit','player:down'].forEach(E);
  B.crashes = 0; B.cl = []; SW.on('veh:crash', (a, b, c) => { const m = SW.player.vehicle; if (m && (a === m || b === m)) { B.crashes++; const o = a === m ? b : a; if (o) { const dx = o.pos.x - m.pos.x, dz = o.pos.z - m.pos.z, f = dx * Math.sin(m.yaw) + dz * Math.cos(m.yaw), r = -dx * Math.cos(m.yaw) + dz * Math.sin(m.yaw); B.cl.push([+SW.time.toFixed(1), +c.toFixed(1), 'me', Math.round(m.speed), o.driver, Math.round(o.speed), Math.abs(f) > Math.abs(r) ? (f > 0 ? 'front' : 'rear') : 'side']); } else B.cl.push([+SW.time.toFixed(1), +c.toFixed(1), 'wall']); } });
  const press = __sw.press; B.keys = () => { ['moveX','moveZ','sprint','use','brake','horn'].forEach((k) => press(k, 0)); };
  const step = (n) => { drawing = false; __sw.step(n); drawing = true; }; B.step = step;
  const P = SW.player;
  B.tapUse = () => { press('use', 1); step(2); press('use', 0); step(2); };
  // walk to a point: turns the camera with addLook (mouse) and holds W; wall-slides by sidestepping when stuck
  B.walkTo = (x, z, r, maxS, run) => {
    let t = 0, stuck = 0, side = 1, lx = P.pos.x, lz = P.pos.z;
    while (t < maxS && SW.state === 'play') {
      const dx = x - P.pos.x, dz = z - P.pos.z, d = Math.hypot(dx, dz); if (d < r) { B.keys(); return { ok: true, t: t }; }
      const want = SW.yawTo(dx, dz) + (stuck > 0 ? side * 1.4 : 0), e = SW.angDiff(P.camYaw, want);
      SW.input.addLook(-e / 0.0024 * 0.3, 0); press('moveZ', 1); press('sprint', run ? 1 : 0); step(1); t += 1 / 60;
      if (stuck > 0) stuck -= 1 / 60; else if (Math.round(t * 60) % 60 === 0) { if (Math.hypot(P.pos.x - lx, P.pos.z - lz) < 0.6) { stuck = 1.6; side = -side; } lx = P.pos.x; lz = P.pos.z; }
      if (P.mode !== 'foot') break;
    }
    B.keys(); return { ok: false, t: t, d: Math.hypot(x - P.pos.x, z - P.pos.z) };
  };
  // road route by BFS over nodes with a turn cost; driven with digital keys
  const NN = C.N + 1;
  const shy = (n) => { if (SW.heat.level === 0) return 0; let c = 0; const U = SW.heat.units, mx = (n.ax + n.bx) / 2, mz = (n.az + n.bz) / 2; for (let k = 0; k < U.length; k++) { const u = U[k], ahead = Math.max(0, u.speed) * 2, d = Math.hypot(u.pos.x + Math.sin(u.yaw) * ahead - mx, u.pos.z + Math.cos(u.yaw) * ahead - mz); if (d < 110) c += (110 - d) * 4; } return c; };      // away from the red dots on the map
  B.route = (x, z, yaw, gx, gz, across) => {
    const fx = Math.sin(yaw), fz = Math.cos(yaw); const CM = C.N * C.CH - 0.01, nE = (a, c) => C.nearestEdge(a, a >= CM && c >= CM ? CM : c); const ne = nE(x, z); let e = ne.edge; if (fx * e.dx + fz * e.dz < -0.2) e = C.edge(e.b, e.a);
    const ge0 = nE(gx, gz).edge, other = across && C.edge(ge0.b, ge0.a), goals = other ? [ge0.id, other.id] : [ge0.id];
    // the goal is reached in the lane it is on; with across, from the other lane too, pulling over the street at the end
    const dist = {}, prev = {}, q = [[0, e.id]]; dist[e.id] = 0;
    while (q.length) { q.sort((a, b) => a[0] - b[0]); const [d, id] = q.shift(); if (d > dist[id]) continue; if (goals.includes(id) && (id !== e.id || (gx - x) * e.dx + (gz - z) * e.dz > 0)) { const r = [id]; let k = id; while (k !== e.id || r.length === 0) { k = prev[k]; if (k === undefined) break; r.unshift(k); if (k === e.id) break; } return r.map((i) => C.edges[i]); }
      const E0 = C.edges[id]; C.nextEdges(E0).forEach((n) => { const nd = d + 96 + (n.dx === E0.dx && n.dz === E0.dz ? 0 : 25) + shy(n); if (dist[n.id] === undefined || nd < dist[n.id] || (n.id === e.id && prev[n.id] === undefined)) { if (n.id === e.id) { if (goals.includes(n.id) && prev[n.id] === undefined) { prev[n.id] = id; } return; } dist[n.id] = nd; prev[n.id] = id; q.push([nd, n.id]); } }); }
    return null;
  };
  // drive to a point; opts { v: cruise m/s, vc: corner m/s, stopR, until(): stop early, max: s, polite }
  B.drive = (gx, gz, o) => {
    o = Object.assign({ v: 17, vc: 8, stopR: 5, max: 240, stop: true }, o); let t = 0, stuck = 0, rev = 0, revS = 1, re = -1, route = null, ri = 0, dodge = 0, pass = 0, tap = 0, swerve = 0, still = 0, patience = 2.5; const tr = [];
    const pv = { x: 0, z: 0 };
    while (t < o.max && SW.state === 'play' && P.mode === 'car') {
      if (o.until && o.until()) { B.keys(); return { ok: true, t: t, early: true, tr: tr }; }
      if (o.follow) { const q = o.follow(); gx = q.x; gz = q.z; o.v = q.v; }
      const v = P.vehicle, x = v.pos.x, z = v.pos.z, d = Math.hypot(gx - x, gz - z), sp = v.speed;
      if (Math.round(t * 60) % 60 === 0) tr.push([Math.round(x), Math.round(z), Math.round(sp)]);
      if (d < o.stopR && (!o.stop || Math.abs(sp) < 1.5)) { B.keys(); return { ok: true, t: t, tr: tr }; }
      if (!o.follow && (re <= 0 || !route)) { route = B.route(x, z, v.yaw, gx, gz, o.across); ri = 0; re = 3; } re -= 1 / 60;
      let vmax = o.v, tx = gx, tz = gz, pedR = 0; const L = o.soft ? SW.clamp(5 + sp * 0.35, 6, 14) : SW.clamp(6 + sp * 0.45, 7, 18);
      if (route && d > 12) {
        // progress along the route
        let e = route[ri], s = (x - e.ax) * e.dx + (z - e.az) * e.dz;
        while (ri < route.length - 1 && s > e.len - 9) { ri++; e = route[ri]; s = (x - e.ax) * e.dx + (z - e.az) * e.dz; }
        const last = ri === route.length - 1;
        const off = SW.TUNING.world.lane - dodge - pass;
        if (!last) { const n = route[ri + 1], turn = n.dx !== e.dx || n.dz !== e.dz, rem = e.len - 8 - s; if (turn) vmax = Math.min(vmax, Math.sqrt(o.vc * o.vc + 2 * (o.soft ? 3 : 6) * Math.max(0, rem - 4)));
          const right = turn && o.soft && n.dx * e.rx + n.dz * e.rz > 0;           // soft: round the outside of a right turn, not over the kerb
          if (right && s + L > e.len - off) { const over = s + L - (e.len - off); tx = n.ax + n.dx * (off + over) + n.rx * off; tz = n.az + n.dz * (off + over) + n.rz * off; }
          else if (s + L > e.len - 6 && turn && !right) { const over = s + L - (e.len - 6); tx = n.ax + n.dx * (6 + over) + n.rx * off; tz = n.az + n.dz * (6 + over) + n.rz * off; } else { tx = e.ax + e.dx * (s + L) + e.rx * off; tz = e.az + e.dz * (s + L) + e.rz * off; } }
        else { tx = e.ax + e.dx * (s + L) + e.rx * off; tz = e.az + e.dz * (s + L) + e.rz * off; }
      }
      if (o.stop) vmax = Math.min(vmax, Math.sqrt(2 * (o.soft ? 2.6 : 5) * Math.max(0, d - 2)));
      if (d < o.stopR && o.stop) vmax = 0;
      const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = -fz, rz = fx;
      // other cars in the way: slow, and pull round a stopped one
      let block = null; dodge = 0;
      SW.vehicles.list.forEach((c) => { if (c === v) return; const ox = c.pos.x - x, oz = c.pos.z - z, f = ox * fx + oz * fz, r = ox * rx + oz * rz; if (f > 0 && f < 7 + sp * 1.1 && Math.abs(r) < 1.9) { const cv = c.speed * (Math.sin(c.yaw) * fx + Math.cos(c.yaw) * fz); if (!o.wild) vmax = Math.min(vmax, Math.max(0, cv) + Math.max(0, f - 6) * 0.7); block = [f, cv]; } else if (f > -4 && f < 12 && r > -1 && r < 4 && Math.abs(c.speed) < 1 && o.pass) dodge = 0; });
      if (o.wild && Math.abs(sp) > 4) {                  // in a hurry: round whatever is slower if the other lane is clear, behind it if not
        let slow = null, left = true, beside = false;
        SW.vehicles.list.forEach((c) => { if (c === v || c.driver === 'patrol') return; const ox = c.pos.x - x, oz = c.pos.z - z, f = ox * fx + oz * fz, r = ox * rx + oz * rz, cv = c.speed * (Math.sin(c.yaw) * fx + Math.cos(c.yaw) * fz);
          if (f > 0 && f < 9 + sp * 1.3 && Math.abs(r) < 2.1 && cv < sp && (!slow || f < slow[0])) slow = [f, cv]; if (r > -6.5 && r < -2 && f > -5 && f < 14 + sp * 1.3 + Math.max(0, -cv) * 1.6) left = false; if (r > 1 && r < 6 && f > -5 && f < 7 && pass) beside = true; });
        if (slow && left && (pass || slow[0] > 11)) pass = 4.2; else if (slow) { vmax = Math.min(vmax, Math.max(0, slow[1]) + Math.max(0, slow[0] - 6) * 1.1); pass = 0; } else if (!beside) pass = 0;
      }
      if (!o.wild && patience > 0) SW.vehicles.list.forEach((c) => { if (c === v) return; const ox = c.pos.x - x, oz = c.pos.z - z; if (ox * ox + oz * oz > 1600 || ox * fx + oz * fz < 0 || Math.abs(c.speed) < 1) return; const cx = Math.sin(c.yaw) * c.speed, cz = Math.cos(c.yaw) * c.speed; for (let q = 0.3; q < 2; q += 0.25) { const ex = ox + cx * q - fx * sp * q, ez = oz + cz * q - fz * sp * q; if (ex * ex + ez * ez < 12) { vmax = Math.min(vmax, Math.max(0, sp * 0.5 - 1)); break; } } });
      if (SW.peds) SW.peds.list.forEach((c) => { const ox = c.pos.x - x, oz = c.pos.z - z, f = ox * fx + oz * fz, r = ox * rx + oz * rz; if (f < 0 || f > 8 + sp * 1.6) return; const T = f / Math.max(sp, 3), rr = r + ((c.vel ? c.vel.x : 0) * rx + (c.vel ? c.vel.z : 0) * rz) * T; if (Math.abs(r) < 2 || Math.abs(rr) < 2) { if (patience > 0 && !o.wild) vmax = Math.min(vmax, Math.sqrt(2 * 7 * Math.max(0, f - 5))); pedR += (rr >= 0 ? -1 : 1) * 1.6 * Math.max(0, 1 - f / 20); } }); if (sp < 1.5 && vmax < 3) { patience -= 1 / 60; if (patience < -2.5) patience = 2.5; } else if (patience > 0 && sp > 3) patience = 2.5; else if (patience <= 0) { patience -= 1 / 60; if (patience < -2.5) patience = 2.5; }
      if (block && Math.abs(block[1]) < 1.5) { stuck += 1 / 60; if (stuck > (o.wild ? 0 : 9)) dodge = 4.2; }
      if (dodge) { const k = 1; tx -= rx * dodge * -0 + rz * 0; const e = route && route[Math.min(ri, route.length - 1)]; if (e) { tx -= e.rx * dodge; tz -= e.rz * dodge; } vmax = Math.max(vmax, 5); }
      { // the way it is about to turn, not only the way it points: slow for anything standing on the line to the aim point
        const ax = tx - x, az = tz - z, al = Math.hypot(ax, az) || 1, ux = ax / al, uz = az / al, half = v.length / 2, push = o.wild || dodge > 0; swerve = 0;      // push: squeeze past, do not wait
        SW.vehicles.list.forEach((c) => { if (c === v || (o.wild && c.driver === 'patrol')) return; const ox = c.pos.x - x, oz = c.pos.z - z, f = ox * ux + oz * uz; const side = oz * ux - ox * uz, wide = 1 + v.width / 2 + (Math.abs(c.speed) < 1 ? 0 : 0.3); if (f < 0 || f > al + 5) return;
          if (push && Math.abs(side) < wide + 0.6) swerve += (side >= 0 ? -1 : 1) * (1 - f / (al + 5)) * 1.1; if (Math.abs(side) > wide - (push ? 0.9 : 0)) return; const cv = Math.max(0, c.speed * (Math.sin(c.yaw) * ux + Math.cos(c.yaw) * uz)); if (cv < sp) vmax = Math.min(vmax, cv + Math.sqrt(2 * (o.soft ? 3 : 6) * Math.max(0, f - half - 3.2))); if (cv < 0.5 && f < half + 5) block = block || [f, cv]; });
      }
      const lx = (tx - x) * rx + (tz - z) * rz, lf = (tx - x) * fx + (tz - z) * fz; let steer = Math.atan2(lx, lf) * 2.4 + (sp > 2 ? pedR * 0.5 : 0) + swerve; if (lf < 0) steer = Math.sign(lx) * 1;
      if (Math.abs(steer) > 0.9) vmax = Math.min(vmax, 7);
      if (rev > 0) { rev -= 1 / 60; press('moveZ', -1); press('moveX', revS); step(1); t += 1 / 60; if (rev <= 0) stuck = 0; continue; }
      if (o.wild) { still = Math.abs(sp) < 1.2 ? still + 1 / 60 : 0; if (still > 0.9) { still = 0; rev = 0.9; revS = steer > 0 ? -1 : 1; continue; } }
      press('moveX', Math.abs(steer) > (Math.round(t * 60) % 6) / 7 + 0.05 ? Math.sign(steer) : 0);
      const ev = vmax - sp; tap = (tap + 1) % 8; press('moveZ', ev > 0.3 ? 1 : ev < (o.soft ? -0.6 : -1.2) || vmax < 0.5 ? (o.soft && tap > 3 && ev > -6 ? 0 : -1) : 0);      // soft: the brake is tapped, not stood on
      if (vmax < 0.5 && Math.abs(sp) < 1) press('moveZ', 0);
      if (Math.abs(sp) < 0.6 && vmax > 1.5) { stuck += 1 / 60; if (stuck > 3) { rev = 1.3; revS = steer > 0 ? -1 : 1; } } else if (sp > 3) stuck = 0;
      step(1); t += 1 / 60;
    }
    B.keys(); return { ok: false, t: t, d: P.vehicle && Math.hypot(gx - P.vehicle.pos.x, gz - P.vehicle.pos.z), state: SW.state, mode: P.mode, tr: tr };
  };
  B.nearCar = (maxD, filt) => { let b = null, bd = maxD; SW.vehicles.list.forEach((v) => { if (v === P.vehicle || (filt && !filt(v))) return; const d = Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z); if (d < bd) { bd = d; b = v; } }); return b; };
  // walk to a car's door and press E
  B.getIn = (v, maxS) => { let t = 0; while (t < maxS && P.mode === 'foot' && SW.state === 'play') { const s = v.yaw, dx = Math.cos(s) * (v.width / 2 + 0.6), dz = -Math.sin(s) * (v.width / 2 + 0.6); const r = B.walkTo(v.pos.x + dx, v.pos.z + dz, 1.0, 3, true); t += r.t; const n = SW.vehicles.nearest(P.pos.x, P.pos.z, SW.TUNING.player.useRange); if (n) { B.tapUse(); t += 0.1; } if (v.removed) return { ok: false, gone: true, t: t }; } return { ok: P.mode === 'car', t: t, same: P.vehicle === v, type: P.vehicle && P.vehicle.type }; };
  B.snap = () => ({ st: SW.state, t: +SW.time.toFixed(1), pos: [Math.round(P.pos.x), Math.round(P.pos.z)], mode: P.mode, veh: P.vehicle && P.vehicle.type, hp: Math.round(P.health), cash: P.cash, heat: SW.heat.level, hs: SW.heat.state, ph: SW.mission.phase, obj: SW.mission.objective && SW.mission.objective.text, err: SW.errors.length });
  // ---- away from the Harbor Patrol: the far crossroads that is furthest from every unit, again and again
  const pick = SW.rng(20261222);
  B.lose = (maxS, until) => {
    const t0 = SW.time, hot = () => SW.heat.level > 0;
    while (hot() && SW.state === 'play' && SW.time - t0 < maxS && P.mode === 'car' && !(until && until())) {
      const U = SW.heat.units; let best = null, bs = -1e9;
      for (let q = 0; q < 40; q++) { const i = Math.floor(pick() * 11), j = Math.floor(pick() * 11), x = i * 96 + 5.5, z = Math.min(960, j * 96 + 40); const yw = P.vehicle.yaw, dd = Math.hypot(x - P.pos.x, z - P.pos.z) || 1; let s = Math.min(400, dd) + ((x - P.pos.x) * Math.sin(yw) + (z - P.pos.z) * Math.cos(yw)) / dd * 160; U.forEach((u) => { s += Math.min(300, Math.hypot(u.pos.x - x, u.pos.z - z)) * 0.6; }); if (s > bs) { bs = s; best = [x, z]; } }
      const t1 = SW.time; B.drive(best[0], best[1], { v: B.gentle ? 16 : 26, vc: B.gentle ? 6 : 10, wild: true, soft: B.gentle, stop: false, stopR: 14, max: 20, until: () => (SW.time - t1 > 3 && !hot()) || (until && until()) });
    }
    return !hot() && SW.state === 'play';
  };

  // ---- past the guards. Their rounds depend on nothing but time while nobody is seen, so a copy is walked ahead of time
  const SLOT = 0.4, CELL = 0.8, RN = 24;                    // s a cell takes at a walk (2 m/s), m, steps a slot
  B.rounds = (list, secs) => {                             // list: the guards' options; [slot][guard] = [x, z, look]
    const A = SW.actors, sys = SW.systems.find((s) => s.name === 'actors'), mode = P.mode, keep = A.list.splice(0), out = [];
    P.mode = 'none'; const g = list.map((o) => A.guard(o)), n = Math.ceil(secs / SLOT);
    for (let k = 0; k < n; k++) { out.push(g.map((a) => [a.x, a.z, a.look])); for (let i = 0; i < RN; i++) sys.step(1 / 60); }
    g.forEach((a) => A.remove(a)); keep.forEach((a) => A.list.push(a)); P.mode = mode; return out;
  };
  B.sneak = (points, o) => {
    const C = SW.city, G = SW.TUNING.guard, z = o.zone, mg = o.margin || 20, ox = z.x0 - mg, oz = z.z0 - mg, W = Math.ceil((z.x1 + mg - ox) / CELL), H = Math.ceil((z.z1 + mg - oz) / CELL), rounds = o.rounds, t0 = o.time();
    let slot = Math.ceil(t0 / SLOT) + 1; const free = new Int8Array(W * H), q = { x: 0, z: 0 }, path = [], hold = [];
    const cx = (i) => ox + (i % W + 0.5) * CELL, cz = (i) => oz + (((i / W) | 0) + 0.5) * CELL;
    const open = (i) => { if (!free[i]) { q.x = cx(i); q.z = cz(i); let ok = true; for (let a = 0; a < 2 && ok; a++) { q.x = cx(i); q.z = cz(i); if (C.resolveCircle(q, 0.5)) ok = false; } free[i] = ok ? 1 : 2; } return free[i] === 1; };
    const bad = (x, y, k) => { if (!(x > z.x0 - 0.6 && x < z.x1 + 0.6 && y > z.z0 - 0.6 && y < z.z1 + 0.6)) return false;
      for (let d = -1; d < 3; d++) { const R = rounds[Math.min(rounds.length - 1, Math.max(0, k + d))]; for (const g of R) { const dx = x - g[0], dz = y - g[1], d2 = dx * dx + dz * dz; if (d2 > (G.range + 0.8) * (G.range + 0.8)) continue; if (d2 < 2.4 * 2.4) return true; if (Math.abs(SW.angDiff(g[2], SW.yawTo(dx, dz))) < G.half + 0.14 && C.sees(g[0], g[1], x, y)) return true; } } return false; };
    let from = Math.floor((P.pos.x - ox) / CELL) + Math.floor((P.pos.z - oz) / CELL) * W;
    for (const pt of points) {
      const hs = Math.ceil((pt.hold || 0) / SLOT) + (pt.hold ? 2 : 0), par = []; let cur = [from], k = slot, goal = -1; const lim = rounds.length - hs - 4, seen = new Int32Array(W * H).fill(-1);
      while (cur.length && goal < 0 && k < lim) {
        for (const i of cur) if (Math.hypot(cx(i) - pt.x, cz(i) - pt.z) < pt.r) { let ok = true; for (let h = 0; h <= hs && ok; h++) ok = !bad(cx(i), cz(i), k + h); if (ok) { goal = i; break; } }
        if (goal >= 0) break;
        const nx = [], pr = new Map(); k++;
        for (const i of cur) for (const m of [0, 1, -1, W, -W]) { const j = i + m; if (j < 0 || j >= W * H || Math.abs((j % W) - (i % W)) > 1 || seen[j] === k || !open(j) || bad(cx(j), cz(j), k)) continue; seen[j] = k; pr.set(j, i); nx.push(j); }
        par.push(pr); cur = nx;
      }
      if (goal < 0) { B.keys(); return { ok: false, why: 'no way to ' + JSON.stringify(pt), k: k, left: cur.length }; }
      const leg = [goal]; for (let a = par.length - 1; a >= 0; a--) leg.push(par[a].get(leg[leg.length - 1])); leg.reverse(); let s = slot;
      // walk it, one cell a slot, standing where the plan stands
      for (let a = 0; a < leg.length + hs; a++, s++) {
        const c = leg[Math.min(a, leg.length - 1)];
        while (o.time() < s * SLOT && SW.state === 'play' && P.mode === 'foot') {
          const dx = cx(c) - P.pos.x, dz = cz(c) - P.pos.z, d = Math.hypot(dx, dz);
          if (d > 0.12) { P.camYaw = SW.yawTo(dx, dz); press('moveZ', d < 0.35 ? 0.5 : 1); } else press('moveZ', 0);
          step(1); if (o.over && o.over()) { B.keys(); return { ok: false, why: 'over', at: [P.pos.x, P.pos.z] }; }
        }
        if (SW.actors.notice > 0) B.worst = Math.max(B.worst || 0, SW.actors.notice);
      }
      B.keys(); from = goal; slot = s;
      if (pt.then) pt.then();
      if (o.time() > slot * SLOT) slot = Math.ceil(o.time() / SLOT);
    }
    return { ok: true, t: o.time() - t0, worst: B.worst || 0 };
  };
}
async function open(o) {
  o = Object.assign({ q: '', w: 480, h: 270, touch: false, save: undefined }, o);
  const b = o.browser || await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: o.w, height: o.h }, hasTouch: o.touch, isMobile: !!o.mobile }), p = await ctx.newPage(); p.errs = [];
  p.on('console', (m) => { if (m.type() === 'error' && !/fonts|ERR_|404/.test(m.text())) p.errs.push(m.text().slice(0, 200)); }); p.on('pageerror', (e) => p.errs.push('pageerror ' + e));
  await p.addInitScript((s) => { try { localStorage.setItem('slickwater:preview', '1'); if (s && !sessionStorage.getItem('__seed')) localStorage.setItem('slickwater:save', s); sessionStorage.setItem('__seed', '1'); } catch (e) {} }, o.save ? (typeof o.save === 'string' ? o.save : JSON.stringify(o.save)) : null);
  await p.goto(BASE + '/e63334287a3deaa3/slickwater/?test&manual&' + o.q, { timeout: 180000 }); await p.waitForFunction('window.__ready', null, { timeout: 180000 });
  p.setDefaultTimeout(900000); await p.evaluate(bot); return { b, ctx, p };
}
module.exports = { open };
