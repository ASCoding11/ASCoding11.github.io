/* Slickwater: the people on the sidewalks.
   SW.peds = { list, density, nearby(x, z, r, out), witnesses(x, z, r, out), eject(x, z), add(x, z, type) }.

   A person is { id, type, pos: Vector3 (y stays 0), vel: Vector3, yaw, radius, state, ... }. States:
     'walk'   round the block on the sidewalk line (C.sidewalk), keeping right     'wait'  at the kerb for a gap or a red light
     'cross'  over the road to the next block                                     'aside' stepped out of the player's way, looking at them
     'flee'   running from a threat                                               'tumble' 'down' 'getup'  hit by a car: thrown, lying, rising
     'report' standing still, phone up, calling a crime in
   Nobody dies and nothing stays on the ground: a person who is hit gets up and runs.

   Witnessing. On a 'crime' event the nearest one or two people who can see it (witnesses()) stop and call it in. After
   TUNING.peds.reportTime seconds the first to finish emits 'ped:report' (ped, crime) once for that crime; crime is this
   file's own copy { type, x, z, severity, time, reported, src } (src is the object the 'crime' event carried). Scare a
   reporter with a car, or hit them, and that call is never made. witnesses() counts calm people ('walk', 'wait',
   'cross', 'aside') and anyone already reporting that same crime.

   Spawning follows the same rule as traffic (far when the spot is in view, near and hidden when it is not; out of
   view for `grace` seconds before removal). 'peds:spawn' and 'peds:despawn' (ped, info) report each one for tests.
   Drawing is one InstancedMesh of boxes for every body part of everybody (and the phone a reporter holds up), plus
   one for the reporters' markers. */
(function () {
  'use strict';
  const SW = window.SW, C = SW.city, TP = SW.TUNING.peds, B = SW.TUNING.budget;
  const A = SW.TUNING.pedsAI = {
    radius: 0.3,                                 // m
    keepRight: 0.55,                             // m to the right of the sidewalk's middle line
    avoidR: 1.3, avoidPlayerR: 1.5,              // m: steer round other people, and the player
    asideR: 0.85, asideTime: 1.2, asideCool: 3,  // m, s, s: step out of the player's way and look
    pTurn: 0.5, pStraight: 0.32,                 // at a corner: chance to turn it, to cross straight on (the rest cross to the side)
    crossMul: 1.25, waitMax: 12, waitLights: 26, carNear: 24,    // times walk speed on a crossing; s at the kerb before giving up (and at traffic lights, a whole cycle); m: a moving car this close means wait
    brisk: 1.5, briskTime: 8,                    // times walk speed after calling it in, s
    viewMargin: 0.14, spawnBand: 14, spawnEvery: 0.08, spawnTries: 3, spawnGap: 2.5, fill: 300,   // radians, m, s, tries, m, tries at reset
    dodgeAhead: 5, dodgeTime: 0.7, dodgeFlee: 2.5, dodgeSpeed: 3,     // m in front of a car (more at speed), s sideways, s running, m/s the car must be doing
    crashR: 9, crashMin: 4, crashFlee: 3,        // m, m/s closing speed, s
    sirenR: 13, sirenHeat: 2,                    // m, heat level from which a siren scatters people
    reporters: 2, scareR: 4, scareSpeed: 3,      // people who call in one crime; m and m/s of the player's car that scares a reporter off
    hitSpeed: 1.5, throw: 0.55, throwMax: 9, hop: 2.2, hopPerSpeed: 0.1, hopMax: 4.5, gravity: 14,   // m/s to knock down; share of the car's speed kept; m/s; m/s up; per m/s; m/s; m/s2
    lie: 2, lieVar: 1, getUp: 0.7, afterHit: 5,  // s lying, s extra at random, s to rise, s running afterwards
    ejectFlee: 6,                                // s a thrown-out driver runs
    stuck: 4, stuckOff: 1.2, detour: 6           // s without progress before turning back; s, off the sidewalk, before going round; m
  };
  /* The kinds of people. speed is times TUNING.peds.walk; top and legs are clothing palette keys; sleeves is the
     chance the arms take the top's colour (else bare). District pedMix weights name these ids. */
  const TYPES = SW.PED_TYPES = {
    local:   { speed: 1.0,  run: false, top: ['clothA', 'clothB', 'clothC', 'clothD', 'clothE'], legs: ['clothF', 'clothD', 'clothB'], sleeves: 0.5 },
    suit:    { speed: 1.12, run: false, top: ['clothF', 'clothD', 'clothB'],                     legs: ['clothF', 'clothD'],           sleeves: 1 },
    tourist: { speed: 0.82, run: false, top: ['clothC', 'clothA', 'clothE'],                     legs: ['clothE', 'clothB', 'clothC'], sleeves: 0 },
    docker:  { speed: 0.95, run: false, top: ['clothC', 'clothA'],                               legs: ['clothD', 'clothF'],           sleeves: 1 },
    jogger:  { speed: 2.4,  run: true,  top: ['clothA', 'clothE', 'clothB'],                     legs: ['clothF', 'clothB'],           sleeves: 0 }
  };
  const SKIN = ['skinA', 'skinB', 'skinC'], HAIR = ['ink', 'brick', 'roof', 'clothF', 'sand'];
  const PD = SW.peds = { list: [], density: 1, TYPES: TYPES };
  const list = PD.list, pool = [], N = C.N, CH = C.CH, NN = N + 1;
  const rnd = SW.rng(0x9ed5);
  const rect = { x0: 0, z0: 0, x1: 0, z1: 0 }, rect2 = { x0: 0, z0: 0, x1: 0, z1: 0 }, snap = { x: 0, z: 0, side: 0, d: 0 }, tmp = { x: 0, z: 0 };
  const info = { dist: 0, seen: false, off: 0, why: '' };
  const wit = [], crimes = [];
  let crimeI = 0, spawnT = 0, filled = false, age = 0, idSeq = 1, sirenT = 0, colDirty = true, emitting = false;

  function ped() {
    return { id: 0, type: 'local', T: TYPES.local, pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, radius: A.radius, state: 'walk', t: 0,
      i: 0, j: 0, k: 0, dir: 1, off: A.keepRight, base: 1.3, brisk: 0, rejoin: false, ax: 0, az: 0, ni: 0, nj: 0, nk: 0, axis: 0, node: 0, cx: 0, cz: 0, chk: 0,
      tx: 0, tz: 0, threat: null, free: 0, fdx: 0, fdz: 0, dodge: 0, side: 1, y: 0, vy: 0, pitch: 0, spin: 0, arm: 0, crime: null, pending: null, ph: 0,
      hitT: -9, touch: 0, cool: 0, offT: 0, stuckT: 0, lx: 0, lz: 0,
      px: 0, pz: 0, pyaw: 0, pph: 0, py: 0, ppitch: 0, parm: 0, cTop: null, cLegs: null, cSkin: null, cHair: null, cArm: null };
  }
  const calm = (p) => p.state === 'walk' || p.state === 'wait' || p.state === 'cross' || p.state === 'aside';

  // ---- the camera's view (the same test traffic.js uses)
  const view = { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: -1, rx: 1, ry: 0, rz: 0, hx: 0, hz: 1, tan: 1, tanIn: 1, cos: 0, wide: false, px: 0, pz: 0, vx: 0, vz: 0, sp: 0, lx: 0, lz: 0, has: false, player: false };
  function updateView(dt) {
    const cam = SW.R.camera, q = cam.quaternion, half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect);
    view.x = cam.position.x; view.y = cam.position.y; view.z = cam.position.z;
    view.fx = -2 * (q.x * q.z + q.w * q.y); view.fy = -2 * (q.y * q.z - q.w * q.x); view.fz = -(1 - 2 * (q.x * q.x + q.y * q.y));     // the way the camera looks
    view.rx = 1 - 2 * (q.y * q.y + q.z * q.z); view.ry = 2 * (q.x * q.y + q.w * q.z); view.rz = 2 * (q.x * q.z - q.w * q.y);          // and its right
    view.tan = Math.tan(Math.min(1.5, half + A.viewMargin)); view.tanIn = Math.tan(Math.max(0.05, half - A.viewMargin * 0.5));
    const hl = Math.sqrt(view.fx * view.fx + view.fz * view.fz); view.wide = hl < 0.05;      // looking straight down: no telling what is ahead
    view.hx = view.wide ? 0 : view.fx / hl; view.hz = view.wide ? 1 : view.fz / hl;
    view.cos = Math.cos(Math.min(3.1, half + A.viewMargin));
    if (view.has && dt > 0) {
      const dx = view.x - view.lx, dz = view.z - view.lz;
      if (dx * dx + dz * dz < 9) { view.vx = SW.damp(view.vx, dx / dt, 5, dt); view.vz = SW.damp(view.vz, dz / dt, 5, dt); }
    }
    view.lx = view.x; view.lz = view.z; view.has = true;
    const P = SW.player;
    view.px = view.x; view.pz = view.z; view.player = false;
    if (P && P.pos) {
      view.px = P.pos.x; view.pz = P.pos.z; view.player = true;
      const vel = (P.mode === 'car' && P.vehicle && P.vehicle.vel) || P.vel;
      if (vel) { view.vx = vel.x; view.vz = vel.z; }
    }
    view.sp = Math.sqrt(view.vx * view.vx + view.vz * view.vz);
  }
  /* Is the point (at about waist height) between the left and right edges of the screen? The edges are widened by
     viewMargin; inside === true narrows them instead, for "certainly on screen". */
  function inView(x, z, inside) {
    const dx = x - view.x, dy = 0.8 - view.y, dz = z - view.z, depth = dx * view.fx + dy * view.fy + dz * view.fz;
    if (depth <= 0.01) return false;
    const side = dx * view.rx + dy * view.ry + dz * view.rz;
    return (side < 0 ? -side : side) <= depth * (inside ? view.tanIn : view.tan);
  }
  function spotOk(x, z) {                                // 0 no, 1 in view and far enough, 2 out of view, near and hidden
    const dx = x - view.x, dz = z - view.z, d = Math.sqrt(dx * dx + dz * dz);
    if (view.player && SW.dist2(x, z, view.px, view.pz) < TP.spawnUnseen * TP.spawnUnseen) return 0;
    if (inView(x, z)) return d >= TP.spawnSeen ? 1 : 0;
    if (d < TP.spawnUnseen) return 0;
    if (d >= TP.spawnSeen) return 2;
    if (dx * view.fx + dz * view.fz < 0) return 2;
    return C.sees(view.x, view.z, x, z) ? 0 : 2;
  }

  // ---- vehicles this step
  const VB = 64, vX = new Float32Array(VB), vZ = new Float32Array(VB), vFx = new Float32Array(VB), vFz = new Float32Array(VB), vHl = new Float32Array(VB), vHw = new Float32Array(VB), vSp = new Float32Array(VB);
  let vN = 0;
  function cacheVehicles() {
    vN = 0; const L = SW.vehicles && SW.vehicles.list; if (!L) return;
    for (let i = 0; i < L.length && vN < VB; i++) {
      const o = L[i], k = vN++;
      vX[k] = o.pos.x; vZ[k] = o.pos.z; vFx[k] = Math.sin(o.yaw); vFz[k] = Math.cos(o.yaw); vHl[k] = (o.length || 4.2) / 2; vHw[k] = (o.width || 1.8) / 2; vSp[k] = +o.speed || 0;
    }
  }

  // ---- the sidewalk line round a lot. Corners: 0 (x0, z0), 1 (x1, z0), 2 (x1, z1), 3 (x0, z1); dir +1 walks 0 to 1 to 2 to 3.
  const cornerX = (r, k) => (k === 1 || k === 2 ? r.x1 : r.x0), cornerZ = (r, k) => (k >= 2 ? r.z1 : r.z0);
  const lotOk = (i, j) => i >= 0 && j >= 0 && i < N && j < N;
  /* The nearest point of the line to (x, z): writes snap.x, snap.z, snap.side (0 the z0 side, 1 the x1 side, 2 the
     z1 side, 3 the x0 side) and snap.d (how far away). */
  function snapTo(r, x, z) {
    const cx = SW.clamp(x, r.x0, r.x1), cz = SW.clamp(z, r.z0, r.z1);
    const d0 = Math.abs(cz - r.z0), d1 = Math.abs(cx - r.x1), d2 = Math.abs(cz - r.z1), d3 = Math.abs(cx - r.x0), m = Math.min(d0, d1, d2, d3);
    if (m === d0) { snap.x = cx; snap.z = r.z0; snap.side = 0; } else if (m === d1) { snap.x = r.x1; snap.z = cz; snap.side = 1; }
    else if (m === d2) { snap.x = cx; snap.z = r.z1; snap.side = 2; } else { snap.x = r.x0; snap.z = cz; snap.side = 3; }
    snap.d = Math.sqrt((snap.x - x) * (snap.x - x) + (snap.z - z) * (snap.z - z)); return snap;
  }
  function aimCorner(p) {                                // the corner ahead, shifted to the walker's right
    C.sidewalk(p.i, p.j, rect);
    const k = p.k, q = (k - p.dir + 4) % 4, kx = cornerX(rect, k), kz = cornerZ(rect, k), dx = Math.sign(kx - cornerX(rect, q)), dz = Math.sign(kz - cornerZ(rect, q));
    p.ax = kx - dz * p.off; p.az = kz + dx * p.off;
  }
  function onSide(p, side, dir) { p.dir = dir; p.k = dir > 0 ? (side + 1) % 4 : side; p.rejoin = false; }
  function turnBack(p) { p.k = (p.k - p.dir + 4) % 4; p.dir = -p.dir; }
  /* Off the network (after running or being thrown): head for the nearest sidewalk line and carry on from there. */
  function rejoin(p) {
    const ci = Math.floor(p.pos.x / CH), cj = Math.floor(p.pos.z / CH); let best = 1e9;
    for (let a = 0; a < 4; a++) {
      const i = ci - (a & 1), j = cj - (a >> 1); if (!lotOk(i, j)) continue;
      snapTo(C.sidewalk(i, j, rect), p.pos.x, p.pos.z);
      if (snap.d < best) { best = snap.d; p.i = i; p.j = j; p.ax = snap.x; p.az = snap.z; p.nk = snap.side; }
    }
    if (best > 1e8) { p.i = SW.clamp(ci, 0, N - 1); p.j = SW.clamp(cj, 0, N - 1); snapTo(C.sidewalk(p.i, p.j, rect), p.pos.x, p.pos.z); p.ax = snap.x; p.az = snap.z; p.nk = snap.side; }
    onSide(p, p.nk, rnd() < 0.5 ? 1 : -1);
    p.rejoin = true; p.state = 'walk'; p.stuckT = 0; p.threat = null;
  }

  // ---- moving
  const surfOk = (x, z, s0, mode) => { const s = C.surface(x, z); return s === 'walk' || (mode === 2 && s === s0 && s !== 'out'); };
  /* Move by a velocity. mode 0: free (the building boxes still stop you); 1: stay on the sidewalk; 2: fleeing, stay
     on the sidewalk or on whatever you are already on, and run along it rather than stand at its edge. */
  function move(p, vx, vz, dt, mode, face) {
    const x0 = p.pos.x, z0 = p.pos.z; let nx = x0 + vx * dt, nz = z0 + vz * dt;
    if (mode) {
      const s0 = mode === 2 ? C.surface(x0, z0) : 'walk';
      if (!surfOk(nx, nz, s0, mode)) {
        if (mode === 2) {
          const sp = Math.sqrt(vx * vx + vz * vz), ux = (Math.abs(vx) > 0.2 * sp ? Math.sign(vx) : p.side) * sp * dt, uz = (Math.abs(vz) > 0.2 * sp ? Math.sign(vz) : p.side) * sp * dt;
          if (Math.abs(vx) >= Math.abs(vz) && surfOk(x0 + ux, z0, s0, 2)) { nx = x0 + ux; nz = z0; }
          else if (surfOk(x0, z0 + uz, s0, 2)) { nx = x0; nz = z0 + uz; }
          else if (surfOk(x0 + ux, z0, s0, 2)) { nx = x0 + ux; nz = z0; }
          else { nx = x0; nz = z0; }
        } else if (surfOk(nx, z0, s0, 1)) nz = z0; else if (surfOk(x0, nz, s0, 1)) nx = x0; else { nx = x0; nz = z0; }
      }
    }
    p.pos.x = nx; p.pos.z = nz;
    C.resolveCircle(p.pos, p.radius, true);
    if (mode === 1 && C.surface(p.pos.x, p.pos.z) !== 'walk') { p.pos.x = x0; p.pos.z = z0; }
    const dx = p.pos.x - x0, dz = p.pos.z - z0, d = Math.sqrt(dx * dx + dz * dz);
    p.vel.x = dx / dt; p.vel.z = dz / dt;
    if (d > 1e-5) {
      const run = SW.sat((d / dt - 2) / 2);
      p.ph += d * Math.PI * 2 / (1.4 + run);
      if (face) p.yaw = SW.dampAng(p.yaw, Math.atan2(dx, dz), 10, dt);
    }
    return d;
  }
  function stand(p) { p.vel.x = 0; p.vel.z = 0; }
  function faceTo(p, x, z, dt) { const dx = x - p.pos.x, dz = z - p.pos.z; if (dx * dx + dz * dz > 0.01) p.yaw = SW.dampAng(p.yaw, Math.atan2(dx, dz), 8, dt); }

  function walk(p, dt) {
    if (!p.rejoin) { if (C.surface(p.pos.x, p.pos.z) !== 'walk') { rejoin(p); return; } aimCorner(p); }
    let dx = p.ax - p.pos.x, dz = p.az - p.pos.z; const d = Math.sqrt(dx * dx + dz * dz);
    if (d < 0.45) {
      if (p.rejoin) { p.rejoin = false; return; }
      atCorner(p); return;
    }
    dx /= d; dz /= d;
    let sx = dx, sz = dz;
    for (let i = 0; i < list.length; i++) {              // steer round the people close by
      const q = list[i]; if (q === p || q.y > 0.3) continue;
      const ex = p.pos.x - q.pos.x, ez = p.pos.z - q.pos.z, e2 = ex * ex + ez * ez;
      if (e2 > A.avoidR * A.avoidR || e2 < 1e-6) continue;
      const e = Math.sqrt(e2), w = (1 - e / A.avoidR) * 1.6;
      sx += ex / e * w; sz += ez / e * w;
      if (-(ex * dx + ez * dz) > 0) { sx += -dz * w * 0.7; sz += dx * w * 0.7; }     // somebody in front: go round on the right
    }
    const P = SW.player;
    if (P && P.pos && P.mode !== 'car') {
      const ex = p.pos.x - P.pos.x, ez = p.pos.z - P.pos.z, e2 = ex * ex + ez * ez;
      if (e2 < A.avoidPlayerR * A.avoidPlayerR && e2 > 1e-6) { const e = Math.sqrt(e2), w = (1 - e / A.avoidPlayerR) * 1.8; sx += ex / e * w; sz += ez / e * w; }
    }
    const sl = Math.sqrt(sx * sx + sz * sz), v = p.base * (p.brisk > 0 ? A.brisk : 1);
    if (sl > 1) { sx /= sl; sz /= sl; }
    const moved = move(p, sx * v, sz * v, dt, p.rejoin ? 0 : 1, true);
    if (moved < v * dt * 0.25) {
      p.stuckT += dt;
      if (p.rejoin && p.stuckT > A.stuckOff) { const sd = rnd() < 0.5 ? 1 : -1; p.stuckT = 0; p.ax = p.pos.x - dz * sd * A.detour; p.az = p.pos.z + dx * sd * A.detour; }   // a wall in the way back to the sidewalk: go along it a little and look again
      else if (p.stuckT > A.stuck) { p.stuckT = 0; turnBack(p); }
    } else if (p.stuckT > 0) p.stuckT = Math.max(0, p.stuckT - dt * 0.5);
  }
  function atCorner(p) {
    const k = p.k, sx = (k === 1 || k === 2) ? 1 : -1, sz = k >= 2 ? 1 : -1, r = rnd();
    const q = (k - p.dir + 4) % 4, alongX = (cornerZ(rect, q) === cornerZ(rect, k));     // rect was set by aimCorner: did we come along an x side?
    let axis = -1;
    if (r > A.pTurn) axis = (r < A.pTurn + A.pStraight) === alongX ? 0 : 1;
    if (axis >= 0) {
      const ni = p.i + (axis === 0 ? sx : 0), nj = p.j + (axis === 1 ? sz : 0);
      if (lotOk(ni, nj)) {
        p.ni = ni; p.nj = nj; p.nk = axis === 0 ? (k ^ 1) : 3 - k; p.axis = axis;
        p.node = (p.i + (sx > 0 ? 1 : 0)) + (p.j + (sz > 0 ? 1 : 0)) * NN;
        C.sidewalk(ni, nj, rect2); p.cx = cornerX(rect2, p.nk); p.cz = cornerZ(rect2, p.nk);
        p.state = 'wait'; p.t = 0; p.chk = 0; return;
      }
    }
    p.k = (k + p.dir + 4) % 4;
  }
  function canCross(p) {
    const nd = C.nodes[p.node], need = 13 / (p.base * A.crossMul) + 0.5;
    if (nd.lights) {                                     // the light for the traffic on the road being crossed is red, with time to get over
      let ph = (SW.time + nd.phase) % 24; if (p.axis === 1) ph = (ph + 12) % 24;
      return ph >= 11 && ph + need <= 24.5;              // and never against the lights: the queue there is about to move
    }
    const mx = (p.pos.x + p.cx) / 2, mz = (p.pos.z + p.cz) / 2;
    for (let k = 0; k < vN; k++) { if (vSp[k] < 1 && vSp[k] > -1) continue; const dx = vX[k] - mx, dz = vZ[k] - mz; if (dx * dx + dz * dz < A.carNear * A.carNear) return false; }
    return true;
  }
  function wait(p, dt) {
    stand(p); faceTo(p, p.cx, p.cz, dt); p.t += dt; p.chk -= dt;
    if (p.chk <= 0) { p.chk = 0.25; if (canCross(p)) { p.state = 'cross'; return; } }
    if (p.t > (C.nodes[p.node].lights ? A.waitLights : A.waitMax)) { p.state = 'walk'; p.k = (p.k + p.dir + 4) % 4; }
  }
  function cross(p, dt) {
    let dx = p.cx - p.pos.x, dz = p.cz - p.pos.z; const d = Math.sqrt(dx * dx + dz * dz);
    if (d < 0.4) {
      p.i = p.ni; p.j = p.nj; p.dir = rnd() < 0.5 ? 1 : -1; p.k = (p.nk + p.dir + 4) % 4; p.state = 'walk'; p.stuckT = 0;
      if (p.pending) { const cr = p.pending; p.pending = null; if (!cr.reported) { p.crime = cr; p.state = 'report'; p.t = TP.reportTime; } }
      return;
    }
    const v = p.base * A.crossMul;
    move(p, dx / d * v, dz / d * v, dt, 0, true);
  }
  function aside(p, dt) {
    const P = SW.player; p.t -= dt;
    if (P && P.pos) {
      faceTo(p, P.pos.x, P.pos.z, dt);
      if (p.t > A.asideTime - 0.45) { const ex = p.pos.x - P.pos.x, ez = p.pos.z - P.pos.z, e = Math.sqrt(ex * ex + ez * ez) || 1; move(p, ex / e * 1.1, ez / e * 1.1, dt, p.rejoin ? 0 : 1, false); } else stand(p);
    } else stand(p);
    if (p.t <= 0) { p.state = 'walk'; p.cool = A.asideCool; }
  }
  function startFlee(p, x, z, secs, threat) {
    if (p.crime) { p.crime = null; } p.pending = null;
    p.state = 'flee'; p.t = secs; p.tx = x; p.tz = z; p.threat = threat || null; p.dodge = 0; p.free = 0; p.side = (p.id & 1) ? 1 : -1; p.brisk = 0;
  }
  function flee(p, dt) {
    p.t -= dt;
    if (p.threat && p.threat.pos) { p.tx = p.threat.pos.x; p.tz = p.threat.pos.z; }
    let dx, dz;
    if (p.dodge > 0) { p.dodge -= dt; dx = p.fdx; dz = p.fdz; }
    else { dx = p.pos.x - p.tx; dz = p.pos.z - p.tz; const d = Math.sqrt(dx * dx + dz * dz); if (d > 0.01) { dx /= d; dz /= d; } else { dx = Math.sin(p.yaw); dz = Math.cos(p.yaw); } }
    const free = p.free > 0; if (free) p.free -= dt;
    move(p, dx * TP.flee, dz * TP.flee, dt, free ? 0 : 2, true);
    if (p.t <= 0) rejoin(p);
  }
  function knock(p, fx, fz, speed, veh) {                // thrown the way the car was going, harder the faster it went
    if (p.state === 'tumble' || p.state === 'down' || p.state === 'getup' || SW.time - p.hitT < 1) return false;
    const s = Math.abs(speed), h = SW.clamp(s * A.throw, 1.5, A.throwMax), up = Math.min(A.hopMax, A.hop + s * A.hopPerSpeed), air = 2 * up / A.gravity;
    p.hitT = SW.time; p.crime = null; p.pending = null; p.brisk = 0;
    p.state = 'tumble'; p.vel.x = fx * h; p.vel.z = fz * h; p.vy = up; p.y = 0.01;
    p.spin = -(Math.PI / 2 + (s > 9 ? Math.PI * 2 : 0)) / air; p.pitch = 0; p.threat = veh || null;
    if (veh && veh.pos) { p.tx = veh.pos.x; p.tz = veh.pos.z; } else { p.tx = p.pos.x - fx; p.tz = p.pos.z - fz; }
    return true;
  }
  function tumble(p, dt) {
    p.vy -= A.gravity * dt; p.y += p.vy * dt; p.pitch += p.spin * dt;
    p.pos.x += p.vel.x * dt; p.pos.z += p.vel.z * dt; C.resolveCircle(p.pos, p.radius, true);
    if (p.y <= 0 && p.vy < 0) { p.y = 0; p.pitch = -Math.PI / 2; p.ppitch = p.pitch; p.state = 'down'; p.t = A.lie + rnd() * A.lieVar; }
  }
  function down(p, dt) {
    const k = Math.exp(-5 * dt); p.vel.x *= k; p.vel.z *= k;
    p.pos.x += p.vel.x * dt; p.pos.z += p.vel.z * dt; C.resolveCircle(p.pos, p.radius, true);
    p.t -= dt; if (p.t <= 0) { p.state = 'getup'; p.t = A.getUp; stand(p); }
  }
  function getup(p, dt) {
    p.t -= dt; p.pitch = -Math.PI / 2 * SW.sat(p.t / A.getUp);
    if (p.t <= 0) { p.pitch = 0; const th = p.threat; startFlee(p, p.tx, p.tz, A.afterHit, th); p.free = 2; }
  }
  function report(p, dt) {
    const cr = p.crime; stand(p);
    if (!cr || cr.reported) { p.crime = null; p.state = 'walk'; return; }      // somebody else got through first
    faceTo(p, cr.x, cr.z, dt); p.t -= dt;
    if (p.t <= 0) {
      p.crime = null; cr.reported = true; p.state = 'walk'; p.brisk = A.briskTime;
      if (!p.rejoin) {                                   // walk off the way that leads away from it
        C.sidewalk(p.i, p.j, rect); const q = (p.k - p.dir + 4) % 4;
        if (SW.dist2(cornerX(rect, q), cornerZ(rect, q), cr.x, cr.z) > SW.dist2(cornerX(rect, p.k), cornerZ(rect, p.k), cr.x, cr.z)) turnBack(p);
      }
      SW.emit('ped:report', p, cr);
    }
  }

  /* Cars: being hit, getting out of the way, not standing inside one. vehicle.js reports hits as 'veh:hitped'; if a
     fast car is over a person for two steps running and no such event came, this file reports it itself. */
  function cars(p, dt) {
    const up = p.state === 'tumble' || p.state === 'down' || p.state === 'getup';
    let touching = false;
    for (let k = 0; k < vN; k++) {
      const dx = p.pos.x - vX[k], dz = p.pos.z - vZ[k];
      if (dx > 30 || dx < -30 || dz > 30 || dz < -30) continue;
      const fx = vFx[k], fz = vFz[k], lf = dx * fx + dz * fz, ll = dz * fx - dx * fz, al = ll < 0 ? -ll : ll, sp = vSp[k], hl = vHl[k], hw = vHw[k];
      if (lf < hl + 0.15 && lf > -hl - 0.15 && al < hw + 0.15) {
        if (up) continue;
        if (sp > A.hitSpeed || sp < -A.hitSpeed) {
          touching = true;
          if (++p.touch >= 2) {
            const veh = SW.vehicles.list[k], s = sp < 0 ? -1 : 1;
            if (knock(p, fx * s, fz * s, sp, veh)) {
              emitting = true; SW.emit('veh:hitped', veh, p, Math.abs(sp)); emitting = false;
              if (veh.driver === 'player') { const cr = crimeOut; cr.type = 'hitped'; cr.x = p.pos.x; cr.z = p.pos.z; cr.severity = 2; SW.emit('crime', cr); }
            }
            return;
          }
        } else {                                         // a slow or parked car: slide out of it sideways
          const s = ll < 0 ? -1 : 1, push = hw + p.radius - al; p.pos.x += -fz * s * push; p.pos.z += fx * s * push;
          if (p.state === 'cross' || p.state === 'walk') { const e = lf > -hl * 0.4 ? 1 : -1, w = p.base * 1.3 * dt; p.pos.x += fx * e * w; p.pos.z += fz * e * w; }   // and walk round its nearer end rather than push at its side
          C.resolveCircle(p.pos, p.radius, true);
        }
      } else if (!up && sp > A.dodgeSpeed && lf > hl && lf < hl + Math.max(A.dodgeAhead, sp) && al < hw + 0.8 && p.state !== 'flee') {
        const s = ll < 0 ? -1 : (ll > 0 ? 1 : p.side);  // a car bearing down: jump clear to the side, then run
        startFlee(p, vX[k], vZ[k], A.dodgeFlee, SW.vehicles.list[k]); p.fdx = -fz * s; p.fdz = fx * s; p.dodge = A.dodgeTime; p.free = A.dodgeTime + 0.2;
      }
    }
    if (!touching) p.touch = 0;
  }
  const crimeOut = { type: 'hitped', x: 0, z: 0, severity: 2 };

  function update(p, dt) {
    p.px = p.pos.x; p.pz = p.pos.z; p.pyaw = p.yaw; p.pph = p.ph; p.py = p.y; p.ppitch = p.pitch; p.parm = p.arm;
    if (p.cool > 0) p.cool -= dt;
    if (p.brisk > 0) p.brisk -= dt;
    switch (p.state) {
      case 'walk': walk(p, dt); break;
      case 'wait': wait(p, dt); break;
      case 'cross': cross(p, dt); break;
      case 'aside': aside(p, dt); break;
      case 'flee': flee(p, dt); break;
      case 'tumble': tumble(p, dt); break;
      case 'down': down(p, dt); break;
      case 'getup': getup(p, dt); break;
      case 'report': report(p, dt); break;
    }
    p.arm = SW.damp(p.arm, p.state === 'report' ? 1 : 0, 9, dt);
    if (vN) cars(p, dt);
    const P = SW.player;
    if (P && P.pos) {
      const d2 = SW.dist2(p.pos.x, p.pos.z, P.pos.x, P.pos.z);
      if (P.mode !== 'car') { if (p.state === 'walk' && p.cool <= 0 && d2 < A.asideR * A.asideR) { p.state = 'aside'; p.t = A.asideTime; } }
      else if (p.state === 'report' && d2 < A.scareR * A.scareR && P.vehicle && Math.abs(+P.vehicle.speed || 0) > A.scareSpeed) startFlee(p, P.pos.x, P.pos.z, A.crashFlee + 1, P.vehicle);
    }
  }

  // ---- adding and removing
  function pickType(mix, r) {
    let sum = 0; for (const k in mix) if (TYPES[k]) sum += mix[k];
    if (sum <= 0) return 'local';
    r *= sum; for (const k in mix) if (TYPES[k]) { r -= mix[k]; if (r <= 0) return k; }
    return 'local';
  }
  const pick = (arr) => COL[arr[(rnd() * arr.length) | 0]];
  const COL = {};
  function create(x, z, type) {
    if (!pool.length) return null;
    const p = pool.pop(), T = TYPES[type] || TYPES.local;
    p.id = idSeq++; p.type = TYPES[type] ? type : 'local'; p.T = T; p.pos.set(x, 0, z); p.vel.set(0, 0, 0); p.yaw = rnd() * 6.28; p.state = 'walk'; p.t = 0;
    p.base = TP.walk * T.speed * (0.9 + rnd() * 0.2); p.brisk = 0; p.rejoin = false; p.off = A.keepRight * (0.7 + rnd() * 0.5); p.threat = null; p.free = 0; p.dodge = 0; p.side = (p.id & 1) ? 1 : -1;
    p.y = 0; p.vy = 0; p.pitch = 0; p.arm = 0; p.crime = null; p.pending = null; p.ph = rnd() * 6; p.hitT = -9; p.touch = 0; p.cool = 0; p.offT = 0; p.stuckT = 0;
    p.cTop = pick(T.top); p.cLegs = pick(T.legs); p.cSkin = pick(SKIN); p.cHair = pick(HAIR); p.cArm = rnd() < T.sleeves ? p.cTop : p.cSkin;
    p.px = x; p.pz = z; p.pyaw = p.yaw; p.pph = p.ph; p.py = 0; p.ppitch = 0; p.parm = 0;
    list.push(p); colDirty = true; return p;
  }
  function note(name, p, why) {
    const dx = p.pos.x - view.x, dz = p.pos.z - view.z;
    info.dist = Math.sqrt(dx * dx + dz * dz); info.seen = inView(p.pos.x, p.pos.z); info.off = p.offT; info.why = why; SW.emit(name, p, info);
  }
  function remove(p, why) {
    if (why) note('peds:despawn', p, why);
    const i = list.indexOf(p); if (i >= 0) { list[i] = list[list.length - 1]; list.pop(); }
    p.crime = null; p.pending = null; p.threat = null; pool.push(p); colDirty = true;
  }
  function cap() { return SW.low ? B.pedsLow : B.peds; }
  /* Room for one more who has to appear (a thrown-out driver, a mission extra) when the streets are full: the
     farthest person the camera cannot see makes way. False when everybody is on screen. */
  function room() {
    if (list.length < cap()) return true;
    let best = null, bd = -1;
    for (let i = 0; i < list.length; i++) {
      const p = list[i]; if (p.state === 'report' || p.pending || inView(p.pos.x, p.pos.z)) continue;
      const d = SW.dist2(p.pos.x, p.pos.z, view.x, view.z) + (p.offT >= TP.grace ? 1e6 : 0);        // first those out of view long enough
      if (d > bd) { bd = d; best = p; }
    }
    if (!best) return false;
    remove(best, 'room'); return true;
  }
  function target() {
    const D = SW.DISTRICTS[C.district(Math.floor((view.px - 8) / CH), Math.floor((view.pz - 8) / CH))];
    return Math.min(cap(), Math.round(cap() * (D ? D.peds : 1) * SW.sat(PD.density)));
  }
  function trySpawn() {
    const sp = view.sp; let ang;
    if (sp > 3 && rnd() < 0.85) ang = Math.atan2(view.vx, view.vz) + (rnd() + rnd() - 1) * 1.0; else ang = rnd() * Math.PI * 2;
    const ax = Math.sin(ang), az = Math.cos(ang), seen = view.wide || ax * view.hx + az * view.hz >= view.cos;
    const d = (seen ? TP.spawnSeen + Math.min(15, sp * 0.4) : TP.spawnUnseen) + 1 + rnd() * A.spawnBand;
    const x = view.x + ax * d, z = view.z + az * d;
    const i = Math.floor((x - 8) / CH), j = Math.floor((z - 8) / CH); if (!lotOk(i, j)) return false;
    snapTo(C.sidewalk(i, j, rect), x, z);
    const side = snap.side, dir = rnd() < 0.5 ? 1 : -1, sx = side === 0 ? 1 : side === 2 ? -1 : 0, sz = side === 1 ? 1 : side === 3 ? -1 : 0;     // the way dir +1 walks this side
    const off = A.keepRight * dir, qx = snap.x - sz * off, qz = snap.z + sx * off;
    const ok = spotOk(qx, qz); if (!ok) return false;
    if (C.surface(qx, qz) !== 'walk') return false;
    for (let k = 0; k < list.length; k++) if (SW.dist2(list[k].pos.x, list[k].pos.z, qx, qz) < A.spawnGap * A.spawnGap) return false;
    for (let k = 0; k < vN; k++) if (SW.dist2(vX[k], vZ[k], qx, qz) < 9) return false;
    const p = create(qx, qz, pickType(SW.DISTRICTS[C.district(i, j)].pedMix, rnd())); if (!p) return false;
    p.i = i; p.j = j; onSide(p, side, dir); p.yaw = Math.atan2(sx * dir, sz * dir); p.pyaw = p.yaw;
    note('peds:spawn', p, ok === 1 ? 'seen' : 'unseen');
    return true;
  }
  function cull(dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i], dx = p.pos.x - view.x, dz = p.pos.z - view.z, d2 = dx * dx + dz * dz, seen = inView(p.pos.x, p.pos.z);
      if (seen) p.offT = 0; else p.offT += dt;
      if (p.state === 'report' || p.pending) continue;   // a call in progress is never cut off by the camera
      if (seen) { if (d2 > TP.despawnSeen * TP.despawnSeen && inView(p.pos.x, p.pos.z, true)) remove(p, 'far'); }
      else if (p.offT >= TP.grace && d2 > TP.despawnUnseen * TP.despawnUnseen) remove(p, 'unseen');
    }
  }

  // ---- the API
  PD.nearby = (x, z, r, out) => { out = out || []; out.length = 0; const r2 = r * r; for (let i = 0; i < list.length; i++) if (SW.dist2(list[i].pos.x, list[i].pos.z, x, z) < r2) out.push(list[i]); return out; };
  PD.witnesses = (x, z, r, out) => {
    out = out || []; out.length = 0; const r2 = r * r;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!(calm(p) || (p.state === 'report' && p.crime && p.crime.x === x && p.crime.z === z))) continue;
      if (SW.dist2(p.pos.x, p.pos.z, x, z) < r2 && C.sees(p.pos.x, p.pos.z, x, z)) out.push(p);
    }
    return out;
  };
  /* Put a person at (x, z): a mission extra, or a test. They join the nearest sidewalk. Returns the person or null. */
  PD.add = (x, z, type) => { const p = room() ? create(x, z, type || 'local') : null; if (p) { rejoin(p); note('peds:spawn', p, 'add'); } return p; };
  /* A driver thrown out of a car at (x, z): runs from the player, then walks off. */
  PD.eject = (x, z) => {
    const ch = C.chunkAt(SW.clamp(x, 0, C.W - 1), SW.clamp(z, 0, C.W - 1)), D = ch && SW.DISTRICTS[ch.district];
    const p = room() ? create(x, z, D ? pickType(D.pedMix, rnd()) : 'local') : null; if (!p) return null;
    if (p.T.run) { p.type = 'local'; p.T = TYPES.local; p.base = TP.walk; }
    const P = SW.player; rejoin(p);
    startFlee(p, P && P.pos ? P.pos.x : x + 1, P && P.pos ? P.pos.z : z, A.ejectFlee, null); p.free = 2.5;
    note('peds:spawn', p, 'eject');
    return p;
  };

  SW.on('veh:hitped', (veh, p, speed) => {
    if (emitting || !p || list.indexOf(p) < 0) return;
    const yaw = veh ? veh.yaw : p.yaw, s = (veh && +veh.speed < 0) ? -1 : 1;
    knock(p, Math.sin(yaw) * s, Math.cos(yaw) * s, +speed || (veh && Math.abs(+veh.speed)) || 4, veh);
  });
  SW.on('veh:crash', (a, b, sp) => {
    if (!a || !a.pos || !(sp >= A.crashMin)) return;
    for (let i = 0; i < list.length; i++) { const p = list[i]; if (calm(p) && SW.dist2(p.pos.x, p.pos.z, a.pos.x, a.pos.z) < A.crashR * A.crashR) startFlee(p, a.pos.x, a.pos.z, A.crashFlee + rnd() * 2, null); }
  });
  SW.on('crime', (cr) => {
    if (!cr || typeof cr.x !== 'number') return;
    PD.witnesses(cr.x, cr.z, TP.witnessR, wit);
    let a = null, b = null, da = 1e9, db = 1e9;
    for (let i = 0; i < wit.length; i++) {
      const p = wit[i]; if (p.state === 'report' || p.crime || p.pending) continue;
      if (p.rejoin && C.surface(p.pos.x, p.pos.z) !== 'walk') continue;       // on the way back to the sidewalk: nobody stops in the road to make a call
      const d = SW.dist2(p.pos.x, p.pos.z, cr.x, cr.z);
      if (d < da) { b = a; db = da; a = p; da = d; } else if (d < db) { b = p; db = d; }
    }
    wit.length = 0;
    if (!a) return;
    const rc = crimes[crimeI++ % crimes.length];
    rc.type = cr.type; rc.x = cr.x; rc.z = cr.z; rc.severity = cr.severity; rc.time = SW.time; rc.reported = false; rc.src = cr;
    for (let n = 0; n < 2 && n < A.reporters; n++) {
      const p = n ? b : a; if (!p) break;
      if (p.state === 'cross') p.pending = rc; else { p.state = 'report'; p.crime = rc; p.t = TP.reportTime; }
    }
  });

  // ---- drawing: seven boxes a person and an eighth for the phone, all in one InstancedMesh
  const PARTS = 8, HIP = 0.88, PHONE = -2.6;
  let mesh = null, mark = null, maxN = 0;
  const mRoot = new THREE.Matrix4(), mPart = new THREE.Matrix4(), mOut = new THREE.Matrix4(), qRoot = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), vPos = new THREE.Vector3(), vOne = new THREE.Vector3(1, 1, 1), vScl = new THREE.Vector3();
  function part(idx, jx, jy, jz, a, cy, w, h, d) {       // a box hung from the joint (jx, jy, jz), swung by a about X, its centre cy along its own Y
    const e = mPart.elements, cs = Math.cos(a), sn = Math.sin(a);
    e[0] = w; e[1] = 0; e[2] = 0; e[3] = 0; e[4] = 0; e[5] = h * cs; e[6] = h * sn; e[7] = 0; e[8] = 0; e[9] = -d * sn; e[10] = d * cs; e[11] = 0;
    e[12] = jx; e[13] = jy + cy * cs; e[14] = jz + cy * sn; e[15] = 1;
    mOut.multiplyMatrices(mRoot, mPart); mesh.setMatrixAt(idx, mOut);
  }
  function frame(dt, alpha) {
    if (!mesh) return;
    const n = Math.min(list.length, maxN); let nm = 0;
    for (let i = 0; i < n; i++) {
      const p = list[i], x = SW.lerp(p.px, p.pos.x, alpha), z = SW.lerp(p.pz, p.pos.z, alpha), yaw = p.pyaw + SW.angDiff(p.pyaw, p.yaw) * alpha;
      const ph = SW.lerp(p.pph, p.ph, alpha), y = SW.lerp(p.py, p.y, alpha), arm = SW.lerp(p.parm, p.arm, alpha);
      const sp = Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z), run = SW.sat((sp - 2) / 2), amp = SW.sat(sp / 1.2) * 0.5 + run * 0.45;
      let pitch = SW.lerp(p.ppitch, p.pitch, alpha), sw = Math.sin(ph) * amp, aL = -sw * 0.85, aR = sw * 0.85, lL = sw, lR = -sw;
      const st = p.state, air = st === 'tumble';
      if (air) { const f = Math.sin(SW.time * 22 + p.id); lL = f * 0.8; lR = -f * 0.6; aL = -2 + f * 0.5; aR = -2.2 - f * 0.5; }
      else if (st === 'down') { lL = 0.25; lR = -0.2; aL = -1.9; aR = -1.2; }
      else if (st === 'getup') { const f = SW.sat(p.t / A.getUp); lL = 0.25 * f; lR = -0.9 * f; aL = -1.2 * f; aR = -1.2 * f; }
      else { pitch += run * 0.16; if (arm > 0.01) aR = SW.lerp(aR, PHONE, arm); }
      const sn = Math.sin(pitch), bob = (air || st === 'down') ? 0 : Math.abs(Math.cos(ph)) * 0.035 * amp * 2;
      vPos.set(x, y + HIP + bob - (HIP - 0.13) * sn * sn, z);
      eul.set(pitch, yaw, 0); qRoot.setFromEuler(eul); mRoot.compose(vPos, qRoot, vOne);
      const o = i * PARTS;
      part(o, 0, 0.29, 0, 0, 0, 0.4, 0.58, 0.22);                    // torso
      part(o + 1, 0, 0.72, 0.005, 0, 0, 0.23, 0.24, 0.23);           // head
      part(o + 2, 0, 0.865, -0.012, 0, 0, 0.25, 0.07, 0.25);         // hair
      part(o + 3, 0.26, 0.55, 0, aL, -0.29, 0.11, 0.58, 0.13);       // left arm (the +X side of a model facing +Z)
      part(o + 4, -0.26, 0.55, 0, aR, -0.29, 0.11, 0.58, 0.13);      // right arm: the phone arm
      part(o + 5, 0.1, 0, 0, lL, -0.44, 0.16, 0.88, 0.18);
      part(o + 6, -0.1, 0, 0, lR, -0.44, 0.16, 0.88, 0.18);
      if (arm > 0.3 && st === 'report') part(o + 7, -0.26, 0.55, 0, aR, -0.66, 0.09, 0.17, 0.03); else part(o + 7, 0, 0, 0, 0, 0, 0, 0, 0);     // the phone, held up at the crime
      if (colDirty) { mesh.setColorAt(o, p.cTop); mesh.setColorAt(o + 1, p.cSkin); mesh.setColorAt(o + 2, p.cHair); mesh.setColorAt(o + 3, p.cArm); mesh.setColorAt(o + 4, p.cArm); mesh.setColorAt(o + 5, p.cLegs); mesh.setColorAt(o + 6, p.cLegs); mesh.setColorAt(o + 7, COL.ink); }
      if (st === 'report' && nm < mark.instanceMatrix.count) {       // the marker over somebody calling it in
        const s = 0.3 + 0.05 * Math.sin(SW.time * 9 + p.id);
        vPos.set(x, 2.22 + 0.06 * Math.sin(SW.time * 5 + p.id), z); vScl.set(s, s, s); mOut.compose(vPos, SW.R.camera.quaternion, vScl); mark.setMatrixAt(nm++, mOut);
      }
    }
    mesh.count = n * PARTS; mesh.instanceMatrix.needsUpdate = true;
    if (colDirty && mesh.instanceColor) { mesh.instanceColor.needsUpdate = true; colDirty = false; }
    mark.count = nm; mark.visible = nm > 0; if (nm) mark.instanceMatrix.needsUpdate = true;
  }

  function init() {
    maxN = B.peds;
    for (let i = 0; i < maxN; i++) pool.push(ped());
    for (let i = 0; i < 8; i++) crimes.push({ type: '', x: 0, z: 0, severity: 0, time: 0, reported: false, src: null });
    const keys = SKIN.concat(HAIR); for (const t in TYPES) { TYPES[t].top.forEach((k) => keys.push(k)); TYPES[t].legs.forEach((k) => keys.push(k)); }
    keys.forEach((k) => { if (!COL[k]) COL[k] = SW.lin(SW.PAL[k]); });
    if (!SW.R || !SW.R.scene) return;
    mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ flatShading: true }), maxN * PARTS);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = !SW.low; mesh.receiveShadow = false;
    for (let i = 0; i < maxN * PARTS; i++) mesh.setColorAt(i, COL.skinA);
    SW.R.scene.add(mesh);
    const g = new THREE.PlaneGeometry(1, 1); g.rotateZ(Math.PI / 4);
    mark = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: SW.lin(SW.PAL.accent), side: THREE.DoubleSide }), 4);
    mark.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mark.count = 0; mark.visible = false; mark.frustumCulled = false; mark.castShadow = false;
    SW.R.scene.add(mark);
  }
  function reset() {
    for (let i = list.length - 1; i >= 0; i--) remove(list[i], null);
    spawnT = 0; filled = false; age = 0; view.has = false; view.vx = view.vz = 0; sirenT = 0;
  }
  function step(dt) {
    if (!SW.R || !SW.R.camera) return;
    updateView(dt); cacheVehicles();
    for (let i = list.length - 1; i >= 0; i--) update(list[i], dt);
    sirenT -= dt;
    if (sirenT <= 0) {                                   // sirens scatter people once the heat is up
      sirenT = 0.2;
      if (SW.heat && SW.heat.level >= A.sirenHeat && SW.vehicles) {
        const L = SW.vehicles.list;
        for (let k = 0; k < L.length; k++) { const o = L[k]; if (!o.siren || Math.abs(+o.speed || 0) < 4) continue;
          for (let i = 0; i < list.length; i++) { const p = list[i]; if (calm(p) && SW.dist2(p.pos.x, p.pos.z, o.pos.x, o.pos.z) < A.sirenR * A.sirenR) startFlee(p, o.pos.x, o.pos.z, A.crashFlee, o); } }
      }
    }
    cull(dt);
    if (++age < (SW.player ? 8 : 1)) return;             // the camera is not where it will be until the first frame is drawn
    const want = target();
    if (!filled) { filled = true; for (let k = 0; k < A.fill && list.length < want; k++) trySpawn(); }
    spawnT -= dt;
    if (spawnT <= 0 && list.length < want) { spawnT = A.spawnEvery; for (let k = 0; k < A.spawnTries; k++) if (trySpawn()) break; }
  }

  SW.system({ name: 'peds', order: 40, init: init, reset: reset, step: step, frame: frame });
})();
