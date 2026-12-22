/* Slickwater: the people who are part of a job, and the things they are after. Not the crowd (peds.js).
   SW.actors = { list, notice, setGate(shut), add(opts), guard(opts), remove(a), thing(kind, x, y, z), drop(thing), LOOKS }

   add({ look, x, z, yaw })     somebody standing still: solid, and turns to face the player within TUNING.guard.faceR
   guard({ look, path, zone, from })   somebody walking a closed loop of [x, z, seconds to stop], looking for the player.
     zone { x0, z0, x1, z1 } is where the player has no business; outside it, or in a car, a guard does not mind them.
     What a guard can see is the cone drawn on the ground in front of them, cut off by walls: the cone and the test use the
     same range, angle and SW.city.sees / raycast, so the picture is the rule. While the player is in it their notice
     fills, faster when near; footsteps of a run within hearR turn them round. When notice is full they call it in and
     'actors:alarm' (guard) is emitted, once until clearAlarm(). They never touch or chase anybody.
   walkTo(a, x, z, speed)       send somebody there in a straight line; a.there is true on arrival
   notice                       the highest notice of any guard, 0..1 (the HUD's gauge during a burglary)
   thing(kind, x, y, z)         'gull', 'ledger', 'case': a small mesh to look at, or to hand to SW.player.hold()
   Each figure is five small meshes sharing SW.R.vc; the cones share two materials. */
(function () {
  'use strict';
  const SW = window.SW, C = SW.city;
  const T = SW.TUNING.guard = {
    range: 13, half: 0.5,         // m, rad: how far and how wide (each side) a guard sees
    near: 0.45, far: 1.9,         // s of being looked at until they are sure, at 0 m and at full range
    drain: 0.35, hold: 0.7,       // notice lost a second once the player is out of sight, after this many s
    bumpR: 1.7,                   // m: anybody this near is noticed whichever way they face
    hearR: 8, runV: 3.2,          // m, m/s: a run this near turns them round
    walk: 1.35, turn: 3.6,        // m/s, 1/s
    sweep: 0.75, sweepHz: 0.22,   // rad, cycles a second: looking about while standing
    rays: 14, coneY: 0.1,         // rays drawn in a cone, m above the ground
    faceR: 7                      // m within which somebody standing turns to the player
  };
  const LOOKS = {
    odell:  { top: 'carB', legs: 'carB', skin: 'skinC', hair: 'wallF', hat: 'carE', shirt: 'clothE', wide: 1.18 },
    nell:   { top: 'clothA', legs: 'clothF', skin: 'skinA', hair: 'brick', apron: 'paper', shirt: 'clothA', wide: 1.05 },
    guard:  { top: 'clothD', legs: 'ink', skin: 'skinB', hair: 'ink', hat: 'clothD', shirt: 'clothE', wide: 1.08, torch: true },
    patrol: { top: 'patrolBand', legs: 'ink', skin: 'skinA', hair: 'ink', hat: 'patrolBand', shirt: 'patrol', wide: 1.08, torch: true },
    dov:    { top: 'clothC', legs: 'clothB', skin: 'skinB', hair: 'tyre', shirt: 'clothE', wide: 0.96, bag: 'brick' },
    fenn:   { top: 'carF', legs: 'clothF', skin: 'skinA', hair: 'roof', hat: 'roof', shirt: 'clothE', wide: 0.96 }
  };
  const A = SW.actors = { list: [], notice: 0, LOOKS: LOOKS, alarmed: false };
  const Geo = () => new SW.FigureGeo();
  const P = () => SW.player;
  const cache = {}, HZ = SW.TUNING.world.road;
  let matCalm = null, matHot = null, pdist = { x: 0, z: 0 };

  // ---- the figure: body, two arms, two legs
  function parts(look) {
    if (cache[look]) return cache[look];
    const L = LOOKS[look] || LOOKS.guard, w = L.wide || 1, m = cache[look] = {};
    const b = Geo().box(0, 0.86, 0, 0.36 * w, 0.23, 1.0, 0.05, L.legs)
      .box(0, 0.98, 0, 0.38 * w, 0.24 * w, 1.44, 0.06, L.top, 0.47 * w, 0.25).box(0, 1.44, 0.005, 0.45 * w, 0.23, 1.5, 0.08, L.top, 0.34 * w, 0.2)
      .box(0, 1.44, 0.06, 0.16, 0.1, 1.51, 0.03, L.shirt).box(0, 1.48, 0, 0.1, 0.1, 1.55, 0.03, L.skin).box(0, 1.53, 0.005, 0.2, 0.23, 1.77, 0.05, L.skin, 0.21, 0.23)
      .box(0, 1.69, -0.01, 0.22, 0.25, 1.78, 0.06, L.hair).box(0, 1.57, -0.12, 0.2, 0.04, 1.75, 0.02, L.hair)
      .box(0.05, 1.65, 0.114, 0.035, 0.02, 1.675, 0.008, 'ink').box(-0.05, 1.65, 0.114, 0.035, 0.02, 1.675, 0.008, 'ink').box(0, 1.61, 0.12, 0.035, 0.03, 1.65, 0.008, L.skin);
    if (L.hat) b.box(0, 1.75, -0.005, 0.245, 0.27, 1.84, 0.06, L.hat, 0.21, 0.23).box(0, 1.75, 0.17, 0.2, 0.12, 1.77, 0.04, L.hat);
    if (L.apron) b.box(0, 0.72, 0.125 * w, 0.32 * w, 0.03, 1.36, 0.01, L.apron, 0.24 * w, 0.03);
    if (L.bag) b.box(-0.06, 0.92, -0.19, 0.34, 0.16, 1.34, 0.05, L.bag);
    m.body = b.mesh().geometry;
    m.arm = Geo().box(0, -0.3, 0, 0.12, 0.13, 0.02, 0.035, L.top, 0.14, 0.15).box(0, -0.52, 0.01, 0.1, 0.11, -0.28, 0.03, L.top).box(0, -0.62, 0.015, 0.08, 0.09, -0.52, 0.025, L.skin).mesh().geometry;
    m.leg = Geo().box(0, -0.86, 0, 0.13, 0.14, 0.03, 0.035, L.legs, 0.17 * w, 0.18).box(0, -0.9, 0.05, 0.12, 0.27, -0.82, 0.04, 'tyre').mesh().geometry;
    if (L.torch) m.torch = Geo().box(0, -0.63, 0.12, 0.06, 0.26, -0.55, 0.02, 'steel').box(0, -0.64, 0.26, 0.1, 0.04, -0.54, 0.03, 'sun').mesh().geometry;
    return m;
  }
  function figure(look) {
    const m = parts(look), w = (LOOKS[look] || {}).wide || 1, g = new THREE.Group(), j = { g: g };
    const mk = (geo, x, y) => { const o = new THREE.Mesh(geo, SW.R.vc); o.castShadow = true; o.position.set(x, y, 0); g.add(o); return o; };
    j.body = mk(m.body, 0, 0); j.aL = mk(m.arm, 0.28 * w, 1.42); j.aR = mk(m.arm, -0.28 * w, 1.42); j.lL = mk(m.leg, 0.1, 0.9); j.lR = mk(m.leg, -0.1, 0.9);
    if (m.torch) { const t = new THREE.Mesh(m.torch, SW.R.vc); j.aR.add(t); }
    g.name = 'actor-' + look; SW.R.scene.add(g); return j;
  }

  // ---- a cone on the ground: a fan from the guard's feet, each ray cut where it meets a wall
  function cone() {
    const n = T.rays + 1, g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * 3), nor = new Float32Array((n + 1) * 3), ix = [];
    for (let i = 0; i <= n; i++) nor[i * 3 + 1] = 1;
    for (let i = 1; i < n; i++) ix.push(0, i, i + 1);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, matCalm); m.frustumCulled = false; m.renderOrder = 2; SW.R.scene.add(m); return m;
  }
  function drawCone(a) {
    const p = a.cone.geometry.attributes.position, arr = p.array; arr[0] = a.x; arr[1] = T.coneY; arr[2] = a.z;
    for (let i = 0; i <= T.rays; i++) {
      const y = a.look + T.half * (i / T.rays * 2 - 1), ex = a.x + Math.sin(y) * T.range, ez = a.z + Math.cos(y) * T.range, t = C.raycast(a.x, a.z, ex, ez), k = (i + 1) * 3;
      arr[k] = a.x + (ex - a.x) * t; arr[k + 1] = T.coneY; arr[k + 2] = a.z + (ez - a.z) * t;
    }
    p.needsUpdate = true; const hot = a.notice > 0.02 || a.called; if (a.hot !== hot) { a.hot = hot; a.cone.material = hot ? matHot : matCalm; }
  }

  // ---- adding and removing
  let nextId = 1;
  function base(o) {
    const a = { id: nextId++, kind: o.look || 'guard', x: o.x, z: o.z, pos: { x: o.x, z: o.z }, yaw: o.yaw || 0, home: o.yaw || 0, look: o.yaw || 0, ph: 0, v: 0, fig: null, cone: null, ring: null, guard: false, hidden: false, to: null, there: true };
    if (SW.R && SW.R.scene && SW.FigureGeo) a.fig = figure(a.kind);
    A.list.push(a); return a;
  }
  A.add = (o) => {
    const a = base(o);
    if (!o.ghost) { a.ring = { x: a.x, z: a.z, r: 0.35 }; const ch = C.chunkAt(a.x, a.z); if (ch) ch.circles.push(a.ring); }
    return a;
  };
  A.guard = (o) => {
    const p = o.path, i = (o.from || 0) % p.length, a = base({ look: o.look || 'guard', x: p[i][0], z: p[i][1], yaw: 0 });
    a.guard = true; a.path = p; a.i = i; a.wait = p[i][2] || 0; a.zone = o.zone || null; a.notice = 0; a.lost = 9; a.called = false; a.hot = false; a.t = (o.from || 0) * 1.7;
    const q = p[(i + 1) % p.length]; a.yaw = a.look = a.home = SW.yawTo(q[0] - a.x, q[1] - a.z);
    if (a.fig) { a.cone = cone(); drawCone(a); }
    return a;
  };
  A.remove = (a) => {
    const i = A.list.indexOf(a); if (i < 0) return; A.list.splice(i, 1);
    if (a.ring) { const ch = C.chunkAt(a.ring.x, a.ring.z), k = ch ? ch.circles.indexOf(a.ring) : -1; if (k >= 0) ch.circles.splice(k, 1); }
    if (a.fig) SW.R.scene.remove(a.fig.g); if (a.cone) { SW.R.scene.remove(a.cone); a.cone.geometry.dispose(); }
  };
  A.walkTo = (a, x, z, speed) => { a.to = { x: x, z: z, v: speed || T.walk }; a.there = false; if (a.ring) { const ch = C.chunkAt(a.ring.x, a.ring.z), k = ch ? ch.circles.indexOf(a.ring) : -1; if (k >= 0) ch.circles.splice(k, 1); a.ring = null; } };
  A.clearAlarm = () => { A.alarmed = false; };

  // ---- things
  const THINGS = {
    gull: (g) => g.box(0, 0, 0, 0.26, 0.26, 0.08, 0.05, 'ink').box(0, 0.08, 0, 0.05, 0.05, 0.2, 0.01, 'carE').box(0, 0.2, 0, 0.2, 0.42, 0.42, 0.07, 'carE', 0.16, 0.3).box(0, 0.4, 0.17, 0.13, 0.14, 0.58, 0.04, 'sun').box(0, 0.47, 0.28, 0.05, 0.1, 0.51, 0.015, 'awning').box(0.17, 0.28, -0.04, 0.16, 0.34, 0.36, 0.03, 'sun', 0.06, 0.24).box(-0.17, 0.28, -0.04, 0.16, 0.34, 0.36, 0.03, 'sun', 0.06, 0.24).box(0, 0.26, -0.27, 0.14, 0.16, 0.33, 0.03, 'carE'),
    ledger: (g) => g.box(0, 0, 0, 0.42, 0.3, 0.03, 0.01, 'brick').box(0.01, 0.03, 0, 0.39, 0.28, 0.1, 0.01, 'paper').box(0, 0.1, 0, 0.42, 0.3, 0.13, 0.01, 'brick').box(0, 0.13, 0, 0.2, 0.1, 0.135, 0.01, 'carE'),
    case: (g) => g.box(0, 0, 0, 0.5, 0.16, 0.34, 0.03, 'brick').box(0, 0.34, 0, 0.14, 0.05, 0.4, 0.01, 'ink')
  };
  A.thing = (kind, x, y, z) => {
    if (!SW.FigureGeo || !SW.R || !SW.R.scene) return { mesh: null, kind: kind };
    const g = Geo(); (THINGS[kind] || THINGS.case)(g); const m = g.mesh(); m.position.set(x || 0, y || 0, z || 0); m.name = 'thing-' + kind; SW.R.scene.add(m); return { mesh: m, kind: kind };
  };
  A.drop = (t) => { if (t && t.mesh && t.mesh.parent) t.mesh.parent.remove(t.mesh); if (t && t.mesh) t.mesh.geometry.dispose(); };

  // ---- the side gate of the impound yard: shut, it is a box in the city's solids (sites.js); open, it swings back
  let gateMesh = null, gateOpen = 0, gateShut = true;
  A.setGate = (shut) => { const g = SW.sites && SW.sites.depot.gate; if (!g || shut === gateShut) return; gateShut = shut; if (shut) C.addBox(g); else { C.removeBox(g); if (SW.audio && SW.audio.play) SW.audio.play('door', { x: g.x0, z: g.z0 }); } };
  function makeGate() {
    const b = SW.sites && SW.sites.depot.gate; if (!b || !SW.FigureGeo) return; const w = b.z1 - b.z0, g = Geo();
    for (let k = 0; k <= 6; k++) g.box(0, 0.1, k * (w - 0.1) / 6 + 0.05, 0.07, 0.07, b.h, 0.02, 'patrolBand');
    for (const y of [0.25, 1.15, b.h - 0.2]) g.box(0, y, w / 2, 0.09, w, y + 0.1, 0.02, 'patrolBand');
    g.box(0, 1.0, w - 0.2, 0.2, 0.22, 1.3, 0.03, 'carE');
    gateMesh = g.mesh(); gateMesh.name = 'yard-gate'; gateMesh.castShadow = true; gateMesh.position.set((b.x0 + b.x1) / 2, 0, b.z0); SW.R.scene.add(gateMesh);
  }

  // ---- the two who hand out the work: Odell at Pier 4, then at his garage once Borrowed Time is done; Nell at the diner
  let odell = null, nell = null, hostT = 0;
  const far = (o, r) => { const p = P(); return !p || !p.pos || SW.dist2(p.pos.x, p.pos.z, o.x, o.z) > r * r; };
  function hosts(now) {                                   // now: at a new start; otherwise he only changes place when the player is near neither
    if (!SW.sites) return; const m = SW.save.missions['borrowed-time'], act = SW.mission && SW.mission.active, n = SW.sites.diner.giver;
    const o = (m && m.done) || (act && act.id === 'borrowed-time') ? SW.sites.garage.giver : SW.sites.pier.giver;
    if (odell && (odell.x !== o.x || odell.z !== o.z) && (now || (far(odell, 70) && far(o, 70)))) { A.remove(odell); odell = null; }
    if (!odell) odell = A.add({ look: 'odell', x: o.x, z: o.z, yaw: o.yaw });
    if (!nell) nell = A.add({ look: 'nell', x: n.x, z: n.z, yaw: n.yaw });
  }

  // ---- each step
  const inZone = (z, x, zz) => !z || (x > z.x0 && x < z.x1 && zz > z.z0 && zz < z.z1);
  /* Can guard a see the point? The same rule the cone is drawn from. */
  A.canSee = (a, x, z) => {
    const dx = x - a.x, dz = z - a.z, d2 = dx * dx + dz * dz; if (d2 > T.range * T.range) return false;
    if (d2 > 0.01 && Math.abs(SW.angDiff(a.look, SW.yawTo(dx, dz))) > T.half) return false;
    return C.sees(a.x, a.z, x, z);
  };
  function stepGuard(a, dt) {
    const p = P(), here = p && p.pos && p.mode === 'foot' && SW.state === 'play' && inZone(a.zone, p.pos.x, p.pos.z);
    let sees = false, d = 99;
    if (here) {
      const dx = p.pos.x - a.x, dz = p.pos.z - a.z; d = Math.sqrt(dx * dx + dz * dz);
      sees = A.canSee(a, p.pos.x, p.pos.z) || (d < T.bumpR && C.sees(a.x, a.z, p.pos.x, p.pos.z));
      const sp = p.vel ? Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z) : 0;
      if (!sees && d < T.hearR && sp > T.runV) { a.heardX = p.pos.x; a.heardZ = p.pos.z; a.heard = 1.4; }
    }
    if (sees) { a.lost = 0; a.notice = Math.min(1, a.notice + dt / SW.lerp(T.near, T.far, SW.sat(d / T.range))); a.heardX = p.pos.x; a.heardZ = p.pos.z; }
    else { a.lost += dt; if (a.lost > T.hold && !a.called) a.notice = Math.max(0, a.notice - T.drain * dt); }
    if (a.heard > 0) a.heard -= dt;
    if (a.notice >= 1 && !a.called) { a.called = true; if (!A.alarmed) { A.alarmed = true; SW.emit('actors:alarm', a); } }
    // stop and look at whatever it was, or walk on
    if (sees || a.heard > 0 || a.called || (a.notice > 0.25 && a.lost < 2.5)) {
      a.v = SW.damp(a.v, 0, 8, dt);
      const y = SW.yawTo(a.heardX - a.x, a.heardZ - a.z); a.yaw = SW.dampAng(a.yaw, y, T.turn * 1.6, dt); a.look = a.yaw; return;
    }
    const q = a.path[(a.i + 1) % a.path.length];
    if (a.wait > 0) { a.wait -= dt; a.v = SW.damp(a.v, 0, 10, dt); a.t += dt; a.look = SW.dampAng(a.look, a.yaw + Math.sin(a.t * T.sweepHz * Math.PI * 2) * T.sweep, 5, dt); return; }
    const dx = q[0] - a.x, dz = q[1] - a.z, l = Math.sqrt(dx * dx + dz * dz), y = SW.yawTo(dx, dz);
    a.yaw = SW.dampAng(a.yaw, y, T.turn, dt); a.look = SW.dampAng(a.look, a.yaw, 6, dt);
    a.v = SW.damp(a.v, T.walk * SW.sat(1.25 - Math.abs(SW.angDiff(a.yaw, y))), 6, dt);
    const m = Math.min(l, a.v * dt); if (l > 1e-4) { a.x += dx / l * m; a.z += dz / l * m; }
    if (l - m < 0.05) { a.i = (a.i + 1) % a.path.length; a.wait = q[2] || 0; }
  }
  function stepStander(a, dt) {
    if (a.to && !a.there) {
      const dx = a.to.x - a.x, dz = a.to.z - a.z, l = Math.sqrt(dx * dx + dz * dz); a.v = SW.damp(a.v, a.to.v, 8, dt);
      const m = Math.min(l, a.v * dt); if (l > 1e-4) { a.x += dx / l * m; a.z += dz / l * m; a.yaw = SW.dampAng(a.yaw, SW.yawTo(dx, dz), 9, dt); }
      if (l - m < 0.1) { a.there = true; a.v = 0; a.home = a.yaw; } return;
    }
    a.v = SW.damp(a.v, 0, 8, dt);
    const p = P(); let y = a.home;
    if (p && p.pos && SW.dist2(p.pos.x, p.pos.z, a.x, a.z) < T.faceR * T.faceR) y = SW.yawTo(p.pos.x - a.x, p.pos.z - a.z);
    a.yaw = SW.dampAng(a.yaw, y, 3.5, dt);
  }
  let coneT = 0;
  SW.system({
    name: 'actors', order: 45,
    init() {
      const mk = (key, op) => SW.R.mat(key, { emissive: SW.lin(SW.PAL[key], 0.7), transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      matCalm = mk('carE', 0.5); matHot = mk('danger', 0.62); makeGate(); hosts(true);
    },
    reset() { A.alarmed = false; A.notice = 0; A.setGate(true); hosts(true); },
    step(dt) {
      let n = 0;
      for (let i = 0; i < A.list.length; i++) { const a = A.list[i]; if (a.guard) { stepGuard(a, dt); if (a.notice > n) n = a.notice; } else stepStander(a, dt); a.pos.x = a.x; a.pos.z = a.z; a.ph += a.v * dt * 4.3; }
      A.notice = n; if ((hostT += dt) > 1) { hostT = 0; hosts(false); }
    },
    frame(dt) {
      if (gateMesh) { gateOpen = SW.damp(gateOpen, gateShut ? 0 : 1, 5, dt); gateMesh.rotation.y = -1.75 * gateOpen; }
      if (!A.list.length) return;
      const cam = SW.R.camera.position; coneT += dt; const redo = coneT > 0.05; if (redo) coneT = 0;
      for (let i = 0; i < A.list.length; i++) {
        const a = A.list[i], f = a.fig; if (!f) continue;
        const d2 = SW.dist2(cam.x, cam.z, a.x, a.z), vis = !a.hidden && d2 < 22500; f.g.visible = vis; if (a.cone) a.cone.visible = vis && d2 < 6400;
        if (!vis) continue;
        const wk = SW.sat(a.v / 1.2), s = Math.sin(a.ph), up = a.called ? 2.4 : 0;
        f.g.position.set(a.x, 0.04 + Math.abs(s) * 0.02 * wk, a.z); f.g.rotation.y = a.yaw;
        f.lL.rotation.x = -0.55 * s * wk; f.lR.rotation.x = 0.55 * s * wk; f.aL.rotation.set(0.5 * s * wk - up, 0, 0.07); f.aR.rotation.set(-0.5 * s * wk - (a.guard ? 0.5 : 0), 0, -0.07);
        if (a.cone && a.cone.visible && redo) drawCone(a);
      }
    }
  });
})();
