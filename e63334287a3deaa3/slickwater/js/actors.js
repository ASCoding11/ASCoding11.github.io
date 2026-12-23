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
   Each figure is people.js's person, one mesh sharing SW.R.vc; the cones share two materials. */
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
  // who they are (people.js's spec). A torch is held along the forearm, so it points where the arm does.
  // Guards come several at a time and are seen from further off, so they have the cheaper shape everywhere.
  const badge = (S, x, y, col) => { const z = S.z(x, y, 1); S.add('chest', (g) => g.box(x, y - 0.022, z, 0.04, 0.012, y + 0.022, 0.008, col)); };
  const torch = (S) => S.add('haR', (g) => g.box(-0.18, 0.62, 0.01, 0.05, 0.05, 0.83, 0.015, 'steel').box(-0.18, 0.57, 0.01, 0.085, 0.085, 0.63, 0.025, 'steel', 0.055, 0.055).box(-0.18, 0.562, 0.01, 0.07, 0.07, 0.572, 0.02, ['sun', 'lamp']));
  const uniform = (S, dark, tie) => { S.band('top', 0.93, 0.985, dark); S.shape('top', 1, [[-0.014, 1.45], [0.014, 1.45], [0.024, 1.13], [-0.024, 1.13]], tie); badge(S, 0.09, 1.31, 'carE'); };
  const LOOKS = {
    odell:  { skin: 'skinC', hair: 'wallF', beard: 0.95, build: { waist: 1.5, chest: 1.26, hip: 1.2, shoulder: 1.12 }, c: { top: 'carB', legs: 'carB', collar: 'clothE', cuff: 'clothE' }, hat: { top: true, draw: (S) => S.cap('carE') },
      draw(S) { S.shape('top', 1, [[-0.008, 1.6], [0.008, 1.6], [0.008, 0.8], [-0.008, 0.8]], 'clothE'); S.shape('top', 1, [[0.06, 1.24], [0.13, 1.24], [0.13, 1.33], [0.06, 1.33]], '#287a80'); S.band('sleeve', 1.02, 1.06, 'clothE'); S.shape('top', -1, [[-0.11, 1.22], [0.11, 1.22], [0.11, 1.32], [-0.11, 1.32]], 'carE'); } },
    nell:   { skin: 'skinA', hair: 'brick', style: 'bun', build: { shoulder: 0.98, chest: 1.06, waist: 1.12, hip: 1.18 }, slen: 0.2, top: 'tee', tuck: true, c: { top: 'clothA', legs: 'clothF', collar: 'paper' },
      draw(S) { S.band('top legs', 1.0, 1.06, 'paper'); S.hide('top', 0.7, 1.001); S.shape('top', 1, [[-0.095, 1.05], [0.095, 1.05], [0.075, 1.36], [-0.075, 1.36]], 'paper'); S.band('sleeve', 1.18, 1.23, 'paper');
        S.add('skirt', (g) => { const N = 8, at = (i, t) => { const a = -1.1 + 2.2 * i / N; return [Math.sin(a) * (0.2 + 0.02 * t), 1.055 - 0.48 * t, Math.cos(a) * (0.146 + 0.06 * t)]; }; for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) { const a = at(i, j / 3), b = at(i + 1, j / 3), c = at(i + 1, (j + 1) / 3), d = at(i, (j + 1) / 3); g.tri(a, d, c, 'paper').tri(a, c, b, 'paper').tri(a, c, d, 'clothE').tri(a, b, c, 'clothE'); } }); } },
    guard:  { detail: 0, skin: 'skinB', hair: 'ink', build: { chest: 1.14, waist: 1.18 }, torch: true, c: { top: 'clothD', legs: 'ink', collar: 'clothE', sole: 'tyre' }, hat: { top: true, draw: (S) => S.cap('clothD', 'ink') }, draw(S) { uniform(S, 'ink', 'ink'); torch(S); } },
    patrol: { detail: 0, skin: 'skinA', hair: 'ink', build: { chest: 1.12, waist: 1.14 }, torch: true, c: { top: 'patrolBand', legs: 'ink', collar: 'patrol', sole: 'tyre' }, hat: { top: true, draw: (S) => S.cap('patrolBand', 'ink') }, draw(S) { uniform(S, 'ink', 'patrol'); S.band('sleeve', 1.2, 1.24, 'patrol'); S.shape('top', -1, [[-0.12, 1.24], [0.12, 1.24], [0.12, 1.3], [-0.12, 1.3]], 'patrol'); torch(S); } },
    officer: { detail: 0, skin: 'skinC', hair: 'ink', build: { chest: 1.1, waist: 1.08 }, c: { top: 'patrolBand', legs: 'ink', collar: 'patrol', sole: 'tyre' }, hat: { top: true, draw: (S) => S.cap('patrolBand', 'ink') }, draw(S) { uniform(S, 'ink', 'patrol'); S.band('sleeve', 1.2, 1.24, 'patrol'); S.shape('top', -1, [[-0.12, 1.24], [0.12, 1.24], [0.12, 1.3], [-0.12, 1.3]], 'patrol'); } },
    dov:    { skin: 'skinB', hair: 'tyre', style: 'side', build: { shoulder: 1.0, chest: 1.0, waist: 1.0 }, c: { top: 'clothC', legs: 'clothB', collar: 'clothE', cuff: 'clothE' },
      draw(S) { for (let s = -1; s <= 1; s += 2) S.shape('top collar', 1, [[s * 0.07, 1.6], [s * 0.11, 1.6], [s * 0.12, 1.1], [s * 0.08, 1.1]], 'brick'); const z = S.z(0, 1.2, -1); S.add('chest', (g) => g.box(0, 1.0, z - 0.06, 0.3, 0.14, 1.4, 0.05, 'brick', 0.26, 0.12).box(0, 1.03, z - 0.14, 0.2, 0.04, 1.2, 0.02, '#8f4c36')); } },
    fenn:   { skin: 'skinA', hair: 'roof', build: { shoulder: 1.0, chest: 1.0, waist: 1.0 }, c: { top: 'carF', legs: 'clothF', collar: 'clothE', cuff: 'clothE' }, hat: { top: true, draw: (S) => S.cap('roof') }, draw(S) { S.shape('top', 1, [[-0.007, 1.6], [0.007, 1.6], [0.007, 0.8], [-0.007, 0.8]], 'clothF'); S.band('top', 0.8, 0.9, '#4a6890'); } }
  };
  const A = SW.actors = { list: [], notice: 0, LOOKS: LOOKS, alarmed: false };
  const Geo = () => new SW.people.Geo();
  const P = () => SW.player;
  const cache = {}, HZ = SW.TUNING.world.road;
  let matCalm = null, matHot = null, pdist = { x: 0, z: 0 };

  // ---- the figure: one shape a look, kept; each person has their own joints
  function figure(look) {
    const m = cache[look] || (cache[look] = SW.people.model(LOOKS[look] || LOOKS.guard)), r = SW.people.rig(m); r.t = nextId * 1.7; r.P = {};
    r.g.name = 'actor-' + look; SW.R.scene.add(r.g); return r;
  }

  const STEPS = 4.3, CYCLE = Math.PI * 2 / STEPS;          // phase for each metre walked, and m in a whole cycle of two steps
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
    if (SW.R && SW.R.scene && SW.people) a.fig = figure(a.kind);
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
    if (a.fig) { SW.R.scene.remove(a.fig.g); a.fig.dispose(); } if (a.cone) { SW.R.scene.remove(a.cone); a.cone.geometry.dispose(); }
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
    if (!SW.people || !SW.R || !SW.R.scene) return { mesh: null, kind: kind };
    const g = Geo(); (THINGS[kind] || THINGS.case)(g); const m = g.mesh(); m.position.set(x || 0, y || 0, z || 0); m.name = 'thing-' + kind; SW.R.scene.add(m); return { mesh: m, kind: kind };
  };
  A.drop = (t) => { if (t && t.mesh && t.mesh.parent) t.mesh.parent.remove(t.mesh); if (t && t.mesh) t.mesh.geometry.dispose(); };

  // ---- the side gate of the impound yard: shut, it is a box in the city's solids (sites.js); open, it swings back
  let gateMesh = null, gateOpen = 0, gateShut = true;
  A.setGate = (shut) => { const g = SW.sites && SW.sites.depot.gate; if (!g || shut === gateShut) return; gateShut = shut; if (shut) C.addBox(g); else { C.removeBox(g); if (SW.audio && SW.audio.play) SW.audio.play('door', { x: g.x0, z: g.z0 }); } };
  function makeGate() {
    const b = SW.sites && SW.sites.depot.gate; if (!b || !SW.people) return; const w = b.z1 - b.z0, g = Geo();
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
      for (let i = 0; i < A.list.length; i++) { const a = A.list[i]; if (a.guard) { stepGuard(a, dt); if (a.notice > n) n = a.notice; } else if (!a.own) stepStander(a, dt); a.pos.x = a.x; a.pos.z = a.z; a.ph += a.v * dt * STEPS; }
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
        f.t += dt; const Q = SW.people.walk(f.P, a.ph, a.v, f.t);
        if (a.guard) { Q.ra = 0.25 + Q.ra * 0.15; Q.re = 1.0; Q.ro = 0.08; if (a.called) { Q.la = 2.5; Q.le = 0.5; Q.lo = 0.2; } else Q.ny += SW.clamp(SW.angDiff(a.yaw, a.look), -0.9, 0.9) * 0.9; }
        if (a.pose) a.pose(Q, dt);
        f.g.position.set(a.x, 0.04 + (a.dy || 0), a.z); f.g.rotation.y = a.yaw; SW.people.stride(f, Q, a.ph, a.v, CYCLE, 1 - Math.exp(-14 * dt), dt);
        if (a.cone && a.cone.visible && redo) drawCone(a);
      }
    }
  });
})();
