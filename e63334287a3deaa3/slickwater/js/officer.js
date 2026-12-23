/* Slickwater: one Harbor Patrol officer on foot. (DESIGN.md, "The officer on foot".) A trial, at heat 1 only.
   SW.officer = { state, chasing, holding, x, z, stop(unit), reset() }

   When the player is on foot and a patrol car has a clear view of them close by, the car stops and one officer gets out
   and runs after them. No weapon, no tackle, nobody is pulled out of a car: standing within reach (`holding`) only fills
   the CAUGHT bar heat.js already has. The empty car catches nobody and sees nothing meanwhile: the officer is its eyes.

   HOW TO SHAKE THEM, all of it to be seen on the screen:
     run          they start a little slower than the player's run and tire: after tireT s they slow down more and more
     get out of sight   round a corner or behind a wall. They go on more slowly to where they last saw the player, look
                  about for lookT s, and give up if they see nobody: two corners do it, one if there was a lead
     drive off    they give up the moment the player is in a car, and run back to their own
   Giving up otherwise they stop, hands on knees, then walk back to the car and get in; the car drives on. Once neither they nor
   the car is in the camera's view they are put away at once. They only ever appear and go away through a car door, or
   out of view. None come out while SW.heat.easy is set (Borrowed Time the first time), nor above heat 1.

   THE WAY ROUND THINGS is read from the city's own solids (chunk.boxes and .circles) and the cars standing about, not
   from a list of places: a grid of GN x GN cells is filled a few times a second and searched outward from the goal, and
   the officer walks to the furthest point of the way down it that they can reach in a straight line. */
(function () {
  'use strict';
  const SW = window.SW, C = SW.city;
  const T = SW.TUNING.officer = {
    levels: [1], range: 12, stopR: 16,   // heat levels they get out at; m from the player at which the car stops for it, and beyond which it drives on instead
    footT: 0.7,                    // s the player has to have been on foot
    doorT: 0.6, run: 5, accel: 9,  // s to get out or in, m/s, m/s2
    tireT: 5, tireFor: 7, tired: 3.4,    // s of running before they tire, s until they are worn out, m/s then
    max: 18, far: 30,              // s of chase, and m from the player, at which they give up
    see: 40, near: 12,             // m they can see while chasing, and once they have given up
    look: 3, lookT: 1.5, lostT: 3.2,   // m/s to where they last saw the player, once out of sight; s they look about there; s they keep that up at most
    puffT: 1.8, walk: 1.9, jog: 4.4,     // s with hands on knees, m/s back to the car, and when the player has driven off and there is still a chase to join
    reach: 1.7, stand: 1,          // m: near enough to be catching somebody; where they stop
    moving: 0.35,                  // share of the CAUGHT bar's speed while the player is still moving: it is stopping that gets somebody caught
    rest: 9,                       // s before the next one gets out
    pathT: 0.4, r: 0.35            // s between looks for a way, m
  };
  const O = SW.officer = { state: 'in', chasing: false, holding: false, x: 0, z: 0, u: null, a: null, T: T };
  let t = 0, runT = 0, lost = 0, rest = 0, footT = 0, pathT = 0, seeT = 0, sees = false, kx = 0, kz = 0, side = 1, tx = 0, tz = 0, vx = 0, vz = 0, slow = 0, hidT = 0, hurry = false;
  const p = { x: 0, z: 0 }, door = { x: 0, z: 0 };
  const P = () => SW.player, H = () => SW.heat;

  // ---- the ground about them: 1 is solid
  const GN = 100, G = 0.5, grid = new Uint8Array(GN * GN), far = new Uint16Array(GN * GN), que = new Int16Array(GN * GN); let gx = 0, gz = 0;
  const cell = (v, o) => Math.floor((v - o) / G);
  function fillRect(x0, z0, x1, z1) {
    const i0 = Math.max(0, Math.ceil((x0 - gx) / G - 0.5)), i1 = Math.min(GN - 1, Math.floor((x1 - gx) / G - 0.5)), j0 = Math.max(0, Math.ceil((z0 - gz) / G - 0.5)), j1 = Math.min(GN - 1, Math.floor((z1 - gz) / G - 0.5));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) grid[j * GN + i] = 1;
  }
  function read(cx, cz) {
    gx = cx - GN * G / 2; gz = cz - GN * G / 2; grid.fill(0);
    const S = GN * G, r = T.r + 0.05, K = C.CH, W = C.W;
    if (gx < 1 || gz < 1 || gx + S > W - 1 || gz + S > W - 1) { fillRect(gx, gz, 1, gz + S); fillRect(gx, gz, gx + S, 1); fillRect(W - 1, gz, gx + S, gz + S); fillRect(gx, W - 1, gx + S, gz + S); }
    for (let j = Math.floor(gz / K); j <= Math.floor((gz + S) / K); j++) for (let i = Math.floor(gx / K); i <= Math.floor((gx + S) / K); i++) {
      const ch = C.chunk(i, j); if (!ch) continue;
      for (let k = 0; k < ch.boxes.length; k++) { const b = ch.boxes[k]; if (!b.open) fillRect(b.x0 - r, b.z0 - r, b.x1 + r, b.z1 + r); }
      for (let k = 0; k < ch.circles.length; k++) { const c = ch.circles[k], q = c.r + r * 0.8; fillRect(c.x - q, c.z - q, c.x + q, c.z + q); }
    }
    const L = SW.vehicles && SW.vehicles.list; if (!L) return;
    for (let k = 0; k < L.length; k++) {                    // cars that are standing: cell by cell, they are not square to the grid
      const v = L[k]; if (Math.abs(v.speed || 0) > 2 || v.up > 1.8 || SW.dist2(v.pos.x, v.pos.z, cx, cz) > S * S * 0.5) continue;
      const s = Math.sin(v.yaw), c = Math.cos(v.yaw), hl = v.length / 2 + r, hw = v.width / 2 + r, m = hl + hw;
      for (let j = Math.max(0, cell(v.pos.z - m, gz)); j <= Math.min(GN - 1, cell(v.pos.z + m, gz)); j++) for (let i = Math.max(0, cell(v.pos.x - m, gx)); i <= Math.min(GN - 1, cell(v.pos.x + m, gx)); i++) {
        const dx = gx + (i + 0.5) * G - v.pos.x, dz = gz + (j + 0.5) * G - v.pos.z; if (Math.abs(dx * s + dz * c) < hl && Math.abs(-dx * c + dz * s) < hw) grid[j * GN + i] = 1;
      }
    }
  }
  function clear(x0, z0, x1, z1) {                          // may somebody walk straight from one to the other?
    const d = Math.sqrt(SW.dist2(x0, z0, x1, z1)), n = Math.ceil(d / 0.25);
    for (let k = 1; k < n; k++) { const u = k / n; if (d * u < 0.5 || d * (1 - u) < 0.5) continue; const i = cell(x0 + (x1 - x0) * u, gx), j = cell(z0 + (z1 - z0) * u, gz); if (i < 0 || j < 0 || i >= GN || j >= GN || grid[j * GN + i]) return false; }
    return true;
  }
  /* Where to walk now to end up at (x, z): into tx, tz. False when there is no way within the grid. */
  function way(x, z) {
    read((O.x + x) / 2, (O.z + z) / 2); tx = x; tz = z;
    if (clear(O.x, O.z, x, z)) return true;
    const cl = (v) => SW.clamp(v, 1, GN - 2), g0 = cl(cell(z, gz)) * GN + cl(cell(x, gx)), s0 = cl(cell(O.z, gz)) * GN + cl(cell(O.x, gx));
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) grid[s0 + j * GN + i] = 0;      // they are standing there, so there is room
    far.fill(0); let a = 0, n = 0; que[n++] = g0; far[g0] = 1;
    while (a < n && !far[s0]) {
      const q = que[a++], f = far[q] + 1, i = q % GN;
      if (i > 0 && !far[q - 1] && !grid[q - 1]) { far[q - 1] = f; que[n++] = q - 1; }
      if (i < GN - 1 && !far[q + 1] && !grid[q + 1]) { far[q + 1] = f; que[n++] = q + 1; }
      if (q >= GN && !far[q - GN] && !grid[q - GN]) { far[q - GN] = f; que[n++] = q - GN; }
      if (q < GN * GN - GN && !far[q + GN] && !grid[q + GN]) { far[q + GN] = f; que[n++] = q + GN; }
    }
    if (!far[s0]) return false;
    let q = s0, dir = 1;
    for (let k = 0; k < 60 && far[q] > 1; k++) {            // down the numbers, going straight on where it can, as far as can be walked to directly
      const f = far[q] - 1; let m = q + dir;
      if (far[m] !== f) { m = far[q + 1] === f ? q + 1 : far[q - 1] === f ? q - 1 : far[q + GN] === f ? q + GN : q - GN; dir = m - q; }
      q = m; const x1 = gx + (q % GN + 0.5) * G, z1 = gz + (Math.floor(q / GN) + 0.5) * G;
      if (k > 2 && !clear(O.x, O.z, x1, z1)) break; tx = x1; tz = z1;
    }
    return true;
  }

  // ---- moving: speed v towards (tx, tz), out of the way of cars coming, never into anything solid
  function move(v, dt) {
    let dx = tx - O.x, dz = tz - O.z, l = Math.sqrt(dx * dx + dz * dz); const L = SW.vehicles && SW.vehicles.list, x0 = O.x, z0 = O.z;
    if (l > 1e-3) { dx /= l; dz /= l; } else dx = dz = 0;
    v = Math.min(v, l * 5); let wx = dx * v, wz = dz * v;
    if (L) for (let k = 0; k < L.length; k++) {
      const c = L[k], as = Math.abs(c.speed || 0); if (as < 3) continue;
      const g = c.speed < 0 ? -1 : 1, s = Math.sin(c.yaw) * g, q = Math.cos(c.yaw) * g, ex = O.x - c.pos.x, ez = O.z - c.pos.z, f = ex * s + ez * q, r = -ex * q + ez * s;
      if (f < 0 || f > c.length / 2 + as * 1.1 || Math.abs(r) > c.width / 2 + 0.9) continue;
      const w = r >= 0 ? 1 : -1; wx = -q * w * 5; wz = s * w * 5; break;
    }
    const ax = wx - vx, az = wz - vz, al = Math.sqrt(ax * ax + az * az), m = T.accel * (wx * wx + wz * wz < vx * vx + vz * vz ? 2 : 1) * dt;
    if (al <= m) { vx = wx; vz = wz; } else { vx += ax / al * m; vz += az / al * m; }
    p.x = O.x + vx * dt; p.z = O.z + vz * dt;
    if (L) for (let k = 0; k < L.length; k++) {             // out of any car
      const c = L[k]; if (c.up > 1.8) continue; const hl = c.length / 2 + T.r, hw = c.width / 2 + T.r, ex = p.x - c.pos.x, ez = p.z - c.pos.z; if (ex * ex + ez * ez > (hl + hw) * (hl + hw)) continue;
      const s = Math.sin(c.yaw), q = Math.cos(c.yaw), f = ex * s + ez * q, r = -ex * q + ez * s, df = hl - Math.abs(f), dr = hw - Math.abs(r); if (df <= 0 || dr <= 0) continue;
      if (dr <= df) { const w = r >= 0 ? dr : -dr; p.x -= q * w; p.z += s * w; } else { const w = f >= 0 ? df : -df; p.x += s * w; p.z += q * w; }
    }
    for (let k = 0; k < 2; k++) if (!C.resolveCircle(p, T.r)) break;
    const a = O.a; O.x = a.x = p.x; O.z = a.z = p.z; const go = Math.sqrt(SW.dist2(x0, z0, O.x, O.z)) / dt;
    a.v = SW.damp(a.v, Math.min(go, 6), 12, dt);
    if (v > 1 && go < 0.4) slow += dt; else slow = Math.max(0, slow - dt * 2);
    if (go > 0.3) a.yaw = SW.dampAng(a.yaw, SW.yawTo(O.x - x0, O.z - z0), 9, dt);
    return l;
  }

  // ---- the car door
  function doorAt(v, w, inside) { const s = Math.sin(v.yaw), c = Math.cos(v.yaw), a = w * (v.width / 2 + (inside ? -0.35 : T.r + 0.12)); door.x = v.pos.x + c * a + s * 0.25; door.z = v.pos.z - s * a + c * 0.25; }
  function free(x, z) { p.x = x; p.z = z; if (C.resolveCircle(p, T.r)) return false; const L = SW.vehicles.list; for (let k = 0; k < L.length; k++) { const c = L[k], s = Math.sin(c.yaw), q = Math.cos(c.yaw), ex = x - c.pos.x, ez = z - c.pos.z; if (Math.abs(ex * s + ez * q) < c.length / 2 + T.r && Math.abs(-ex * q + ez * s) < c.width / 2 + T.r) return false; } return true; }
  function put(x, z) { const a = O.a; O.x = a.x = a.pos.x = x; O.z = a.z = a.pos.z = z; }
  function set(s) { O.state = s; t = 0; pathT = 0; slow = 0; O.chasing = s === 'out' || s === 'run' || s === 'look'; O.holding = false; }
  function away() { if (O.u) O.u.out = false; if (O.a) { O.a.hidden = true; O.a.v = 0; O.a.dy = 0; } O.u = null; rest = T.rest; vx = vz = 0; set('in'); }
  const quit = () => { if (O.chasing) { hurry = P().mode === 'car'; set(hurry ? 'back' : 'puff'); SW.emit('officer:quit'); } };
  O.reset = () => { away(); rest = footT = 0; };

  /* heat.js asks this of a unit with the player close by in clear view: should it stop here for the officer to get out? */
  O.stop = (u) => {
    const h = H(); if (O.state !== 'in' || rest > 0 || footT < T.footT || !O.a || h.easy || T.levels.indexOf(h.level) < 0 || u.dist > (u.braking ? T.stopR : T.range)) { u.braking = false; return false; }
    for (let i = 0; i < h._units.length; i++) { const o = h._units[i]; if (o !== u && o.veh && o.braking) return false; }
    u.braking = true; if (Math.abs(u.veh.speed) > 0.4) return true;
    const v = u.veh, q = P().pos; doorAt(v, 1, false); const la = SW.dist2(door.x, door.z, q.x, q.z), lf = free(door.x, door.z); doorAt(v, -1, false); const ra = SW.dist2(door.x, door.z, q.x, q.z), rf = free(door.x, door.z);
    if (!lf && !rf) { u.braking = false; rest = 2; return false; }                          // no room to open a door
    side = lf && (!rf || la <= ra + 4) ? 1 : -1; u.braking = false; u.out = true; O.u = u; runT = lost = 0; sees = true; seeT = 0; kx = q.x; kz = q.z; vx = vz = 0;
    doorAt(v, side, true); put(door.x, door.z); O.a.yaw = v.yaw + side * 0.9; O.a.hidden = false; set('out'); SW.emit('officer:out', O.a); return true;
  };

  function step(dt) {
    const pl = P(), h = H(); if (!pl || !pl.pos || !h || !O.a) return;
    footT = pl.mode === 'foot' ? footT + dt : 0; if (rest > 0) rest -= dt;
    if (O.state === 'in') return;
    const a = O.a, u = O.u, v = u && u.veh, d = Math.sqrt(SW.dist2(O.x, O.z, pl.pos.x, pl.pos.z)); t += dt;
    if (!v) { if (O.chasing) quit(); }                                                       // their car is gone
    seeT -= dt; if (seeT <= 0) { seeT = 0.12; sees = d < T.see && C.sees(O.x, O.z, pl.pos.x, pl.pos.z); }
    if (O.chasing && (pl.mode !== 'foot' || h.level === 0 || h.easy || T.levels.indexOf(h.level) < 0)) quit();
    O.holding = false;
    if (O.state === 'out') {
      if (!v) return away(); const k = SW.sat(t / T.doorT), e = k * k * (3 - 2 * k); doorAt(v, side, true); const x = door.x, z = door.z; doorAt(v, side, false);
      put(SW.lerp(x, door.x, e), SW.lerp(z, door.z, e)); a.v = 0.8; a.dy = -0.45 * (1 - e); if (k >= 1) { a.dy = 0; set('run'); } return;
    }
    if (O.state === 'run') {
      runT += dt; if (sees) { kx = pl.pos.x; kz = pl.pos.z; lost = 0; } else lost += dt;
      O.holding = sees && d < T.reach;
      if (runT > T.max || d > T.far) return quit();
      const goal = Math.sqrt(SW.dist2(O.x, O.z, kx, kz)); if (!sees && (goal < 0.8 || lost > T.lostT)) return set('look');
      pathT -= dt; if (pathT <= 0) { pathT = T.pathT; if (!way(kx, kz)) { lost += 0.8; if (sees && d > T.reach && lost > 2.4) return quit(); } } else if (sees && clear(O.x, O.z, kx, kz)) { tx = kx; tz = kz; }
      if (sees && d < 1.3) { tx = O.x; tz = O.z; a.yaw = SW.dampAng(a.yaw, SW.yawTo(kx - O.x, kz - O.z), 8, dt); }     // near enough: they stand there, and touch nobody
      const v1 = SW.lerp(T.run, T.tired, SW.sat((runT - T.tireT) / T.tireFor)); move(lost > 0.3 ? Math.min(v1, T.look) : sees ? Math.min(v1, Math.max(0, d - T.stand) * 5) : v1, dt); return;
    }
    if (O.state === 'look') { tx = O.x; tz = O.z; move(0, dt); runT += dt; if (sees) { lost = 0; return set('run'); } a.yaw += Math.cos(t * 4.2) * 2.4 * dt; if (t > T.lookT) quit(); return; }
    // giving up: out of view, they and the car need not be watched all the way back
    hidT = h._inView(O.x, O.z) || (v && h._inView(v.pos.x, v.pos.z)) ? 0 : hidT + dt; if (hidT > 0.4 && d > 8) return away();
    if (O.state === 'puff') { tx = O.x; tz = O.z; move(0, dt); if (t > T.puffT) set('back'); return; }
    if (O.state === 'back') {
      if (!v) { tx = O.x + (O.x - pl.pos.x); tz = O.z + (O.z - pl.pos.z); move(T.walk, dt); return; }
      doorAt(v, side, false); const x = door.x, z = door.z; pathT -= dt; if (pathT <= 0) { pathT = T.pathT; if (!way(x, z)) slow += 1; }
      if (SW.dist2(O.x, O.z, x, z) < 0.12) return set('get'); if (slow > 3) { slow = 0; side = -side; }
      move(hurry && H().level ? T.jog : T.walk, dt); return;
    }
    if (O.state === 'get') {
      if (!v) return set('back'); const k = SW.sat(t / T.doorT), e = k * k * (3 - 2 * k); doorAt(v, side, false); const x = door.x, z = door.z; doorAt(v, side, true);
      put(SW.lerp(x, door.x, e), SW.lerp(z, door.z, e)); a.v = 0.6; a.dy = -0.45 * e; a.yaw = SW.dampAng(a.yaw, v.yaw, 6, dt); if (k >= 1) away();
    }
  }
  /* Can the unit whose officer is out see the player? heat.js asks in place of the car. */
  O.eyes = (R) => { const q = P().pos, r = O.chasing ? Math.min(R, T.see) : T.near; return SW.dist2(O.x, O.z, q.x, q.z) < r * r && C.sees(O.x, O.z, q.x, q.z); };

  let bend = 0, crouch = 0;
  function pose(Q, dt) {
    bend = SW.damp(bend, O.state === 'puff' ? 1 : 0, 7, dt); crouch = O.state === 'out' || O.state === 'get' ? 1 : 0;
    if (bend > 0.01) { const b = bend * (1 + 0.06 * Math.sin(SW.time * 9)); Q.sx = SW.lerp(Q.sx || 0, 0.62, b); Q.cx = SW.lerp(Q.cx || 0, 0.32, b); Q.nx = SW.lerp(Q.nx || 0, -0.25, b); Q.la = Q.ra = SW.lerp(Q.la || 0, 0.98, b); Q.le = Q.re = SW.lerp(Q.le || 0, 0.35, b); Q.up = (Q.up || 0) - 0.07 * b; }
    if (crouch) { Q.sx = 0.4 * (O.a.dy / -0.45); Q.cx = 0.2 * (O.a.dy / -0.45); }
    if (O.state === 'look') Q.ny = (Q.ny || 0) + Math.sin(t * 4.2) * 0.7;
  }
  SW.on('respawn', O.reset);
  SW.system({
    name: 'officer', order: 52,
    init() { if (!SW.actors || !H()) return; const a = O.a = SW.actors.add({ look: 'officer', x: 8, z: 8, ghost: true }); a.own = true; a.hidden = true; a.dy = 0; a.pose = pose; },
    reset: O.reset, step: step
  });
})();
