/* Slickwater: every vehicle. The handling model, the handling table, the meshes, collisions, getting in and out,
   and the driving camera. DESIGN.md ("Vehicles", "The camera", "Events") is the contract.

   SW.vehicles = { TYPES, list, fullCount, spawn(typeId, x, z, yaw, opts), remove(veh), enter(veh), exit(),
                   nearest(x, z, maxDist) }

   HANDLING. A hand-written arcade model, not a simulation. Each 'full' car keeps a world velocity; every step it is
   split into forward and sideways parts in the car's own frame:
     forward   engine (strong at low speed, fading to topSpeed, where it balances the drag), brakes, reverse
     sideways  killed by grip, but never faster than the tyres allow (grip, m/s2). Ask for more than that (the
               handbrake, or full lock at speed) and the leftover is a slide that scrubs off as grip catches up
     heading   a bicycle model: yaw rate = speed * tan(steer angle) / wheelbase, with the steer angle shrinking as
               speed rises. Yaw rate follows forward speed, so a car that is sideways stops turning: it cannot spin.
   Body roll and pitch are drawn on the mesh only.

   SIM LEVELS. 'full': integrated here from veh.ctrl. 'rail': the owner (traffic.js) sets pos, yaw and speed each
   step; this file draws it and treats it as an obstacle that is not pushed. When a 'full' car touches it,
   veh.bumped is set to the closing speed in m/s (at least 0.1; the owner sets it back to 0 once it has reacted) and
   veh.bumpedAt to SW.time. If the budget is full when the player gets in, the furthest driven 'full' car is put back
   to 'rail' and 'veh:sim' (veh, 'rail') is emitted.
   'parked': a still obstacle; hit hard enough it becomes 'full' with no driver and rolls to a stop. A 'full' car
   with driver null turns 'parked' again once it has stopped. SW.vehicles.fullCount is the number of 'full' cars;
   never more than TUNING.budget.fullSim are integrated.

   COLLISION. Three circles along each car. City: SW.city.resolveCircle on each, velocity resolved along the
   deepest contact normal. Cars: deepest circle pair, positions split by mass, an impulse along the normal.

   DRAWING. The shapes come from js/shapes.js. Per type: one paint mesh (shared geometry, material SW.R.paint(colour))
   and one vertex-coloured detail mesh (glass, trim, lamps' housings), pooled, each with a full shape for close up and
   a plainer one beyond TUNING.vehicle.nearIn. All wheels of all cars are two InstancedMeshes (near and far, packed
   afresh every frame); all brake lamps and patrol roof lamps are another (unlit, coloured per instance, so a lamp
   lighting up is a colour write, never a new light). So a car costs 2 draw calls plus its share of 3.
   Low has one plain car (shapes.js plainCar) and one plain wheel for everybody but the player, at every distance: see
   plain() and rolling().

   TUNING ROUTINE: tests/vehicle-check.js (check 4, the bot lap). Numbers from the last run are in that file's
   header. Run it before and after any change to TYPES or TUNING.vehicle. */
(function () {
  'use strict';
  const SW = window.SW, MK = window.MK, T = SW.TUNING, TC = T.cam;

  const TV = T.vehicle = {
    contactShadow: 0.42,  // 0..1, darkness of the soft patch under every car
    nearIn: 20, nearOut: 24, // m from the camera, where a car changes to its full shape and back to the plainer one
    // ---- controls
    steerIn: 4.2,         // 1/s, how fast the front wheels follow the stick toward lock (full lock in 1 / steerIn s)
    steerBack: 7.5,       // 1/s, and back to centre
    yawResp: 9,           // 1/s, how fast the yaw rate follows what the steering asks for
    maxYaw: 3.2,          // rad/s, cap on yaw rate (after knocks too)
    // ---- engine and brakes
    engineFade: 0.55,     // fraction of accel the engine has lost at top speed; drag takes the rest
    roll: 0.25,           // m/s2, rolling resistance
    coast: 0.9,           // m/s2, engine braking with the throttle closed
    revTop: 0.3,          // x topSpeed, reverse top speed ...
    revMax: 9,            // m/s, ... but never more than this
    revAccel: 0.7,        // x accel in reverse
    idleBrake: 3.5,       // m/s2, a car with nobody in it slows like this
    stop: 0.12,           // m/s, below this with no throttle a car is at rest
    // ---- grip and sliding
    gripK: 14,            // 1/s, how fast sideways speed is killed while inside the grip limit
    hbGrip: 0.42,         // x grip with the handbrake on
    hbYaw: 1.0,           // extra yaw rate with the handbrake, x the type's drift
    hbSteerV: 1.5,        // x steerV with the handbrake (the steering stays sharp at speed)
    hbBrake: 5,           // m/s2, handbrake drag
    slideLoss: 0.55,      // x drift: share of grip lost when fully sideways (keeps a drift going)
    slide0: 0.18, slide1: 0.6,    // sideways / total speed where that loss starts and is complete
    align: 0.35,          // 1/s per rad of slip: the nose swings back toward the direction of travel
    carry: 0.6,           // share of the sideways speed that grip turns into forward speed (a slide keeps its pace; never adds speed)
    // ---- collisions
    wallBounce: 0.15,     // restitution off a wall ...
    wallBounceMax: 3,     // m/s, ... capped
    wallFriction: 0.4,    // share of along-the-wall speed lost in a hard hit
    wallScrape: 0.6,      // 1/s, speed lost while rubbing along a wall
    wallTurn: 0.5,        // how strongly a wall hit at one end turns the car along the wall
    crashMin: 2.5,        // m/s closing speed that counts as a crash (veh:crash)
    crashGap: 0.3,        // s between crash events for one car
    carBounce: 0.25,      // restitution between cars
    shove: 2,             // m/s closing speed that knocks a parked car loose
    spin: 0.5,            // x yaw kick from an off-centre hit
    dmg: 1.2,             // health points per m/s of closing speed
    crimeMin: 5,          // m/s the player's car must be closing at for 'hitcar' / 'hitpatrol'
    tapMin: 2,            // m/s: from here up to crimeMin it is only a tap: 'veh:tap' and a warning, no crime
    // ---- damage (the car the player is in; the Patrol and traffic keep their pace)
    smokeAt: 50,          // health below which a car smokes
    smokeRate: 16,        // puffs a second from a car at 0 health
    smokeLife: 1.3,       // s a puff lasts
    limpAt: 30,           // health below which the player's car loses power ...
    limpMin: 0.3,         // ... down to this share of its engine and top speed at 0
    crimeGap: 1,          // s between crimes from this file
    pedMin: 1.5,          // m/s a car must be doing to hit a person
    pedCrime: 3,          // m/s at which the player hitting a person is a crime
    pedGap: 1,            // s before the same car hits the same person again
    pedR: 0.35,           // m, a person's radius
    // ---- getting out
    exitSpeed: 2,         // m/s, the car must be slower than this to get out
    doorGap: 0.75,        // m from the car's side to where the player stands
    // ---- the body (visual only)
    bodyRoll: 0.0055,     // rad of roll per m/s2 sideways
    bodyPitch: 0.0035,    // rad of pitch per m/s2 forward
    bodyMax: 0.075,       // rad cap on both
    bodyK: 7,             // 1/s
    sirenHz: 2.6,         // flashes a second of the roof lamps
    // ---- the chase camera (the shared distances are TUNING.cam)
    camPivotY: 1.05,      // m, the height the camera orbits round
    camYawK: 4.2,         // 1/s, how fast the camera swings behind the car
    camSlip: 0.45,        // share of the slip angle the camera turns toward the direction of travel
    camAhead: 3.2,        // m the view leads the car at top speed
    camAheadK: 3,         // 1/s
    camSpeedDist: 1.3,    // m further back at top speed
    camHold: 1.4,         // s a mouse or touch look is held before the view eases back
    camReturn: 2.6,       // 1/s, that ease
    camPitchMin: 0.04, camPitchMax: 1.15,   // rad above the horizon
    camOutK: 4,           // 1/s, sliding back out after a wall pulled the camera in
    camWallGap: 0.5,      // m short of a wall
    camFovK: 3,           // 1/s
    camEnterK: 4.5        // 1/s, blending from the on-foot view when getting in
  };

  /* THE HANDLING TABLE.
       mass      kg (collisions only)
       topSpeed  m/s on the flat
       accel     m/s2 at a standstill (fades toward topSpeed)
       brake     m/s2
       grip      m/s2 of sideways acceleration the tyres hold
       steer     rad, front-wheel angle at full lock at a standstill
       steerV    m/s, the speed where the lock starts to shrink: tan(lock) = tan(steer) / sqrt(1 + (v / steerV)^4), so
                 well above steerV full lock asks for a steady sideways pull of steerV^2 * tan(steer) / wheelbase
                 (set near the type's grip: a little under and it never slides on steering alone, over and it does)
       drift     0..1, how readily it slides and how long the slide lasts
       length, width, height   m (height is the roof)
       colours   palette keys a car of this type may be painted */
  const TYPES = {
    hatch:   { name: 'Pip',      mass: 1050, topSpeed: 29, accel: 6.0, brake: 13, grip: 9.5,  steer: 0.62, steerV: 5.5, drift: 0.35, length: 3.7, width: 1.7,  height: 1.5,  colours: ['carA', 'carB', 'carC', 'carE', 'carF'] },
    sedan:   { name: 'Marlow',   mass: 1400, topSpeed: 32, accel: 6.2, brake: 13, grip: 9.0,  steer: 0.58, steerV: 6.1, drift: 0.3,  length: 4.5, width: 1.8,  height: 1.45, colours: ['carB', 'carC', 'carD', 'carF', 'carA'] },
    coupe:   { name: 'Skimmer',  mass: 1250, topSpeed: 38, accel: 9.0, brake: 15, grip: 10.5, steer: 0.6,  steerV: 6.7, drift: 0.6,  length: 4.3, width: 1.85, height: 1.25, colours: ['carA', 'carE', 'carD', 'carB'] },
    pickup:  { name: 'Drayman',  mass: 1900, topSpeed: 28, accel: 5.2, brake: 11, grip: 8.0,  steer: 0.55, steerV: 6.5, drift: 0.45, length: 5.2, width: 1.95, height: 1.8,  colours: ['carD', 'carF', 'carA', 'carC'] },
    van:     { name: 'Loadstar', mass: 2300, topSpeed: 25, accel: 4.2, brake: 10, grip: 7.5,  steer: 0.52, steerV: 6.1, drift: 0.2,  length: 5.0, width: 2.0,  height: 2.3,  colours: ['carC', 'carE', 'carB', 'carF'] },
    cruiser: { name: 'Harbor Patrol cruiser', mass: 1600, topSpeed: 36, accel: 8.2, brake: 15, grip: 11, steer: 0.6, steerV: 6.65, drift: 0.25, length: 4.7, width: 1.85, height: 1.5, colours: ['patrol'], band: 'patrolBand' }
  };

  const V = SW.vehicles = { TYPES: TYPES, list: [] };
  Object.defineProperty(V, 'fullCount', { get: function () { let n = 0; const L = V.list; for (let i = 0; i < L.length; i++) if (L[i].sim === 'full') n++; return n; } });

  const MAXV = 48;                    // wheel and lamp slots; far above budget.cars so mission cars always fit
  const list = V.list, pools = {}, freeSlots = [];
  let nextId = 1, stub = false, stepNo = 0, enterStamp = -1, lastCrime = -99, hornWas = false, lastAlpha = 0;
  let wheelNear = null, wheelFar = null, wheelPlain = null, view = null, viewM = null, ball = null, lampMesh = null, aoMesh = null, lampDirty = false, rnd = SW.rng(4471);
  let m4 = null, m4b = null, q1 = null, e1 = null, v3a = null, v3b = null, ZERO = null;
  const tp = { x: 0, z: 0 }, pedBuf = [];
  const WHITE = new THREE.Color(1, 1, 1), eye = { x: 0, z: 0 };
  const LAMP = {};                    // lamp colours (linear), made at init
  // the camera's own state
  const cam = { yaw: 0, orbY: 0, orbP: 0, hold: 0, dist: 0, extra: 0, ahead: 0, fov: TC.fov, blend: 0, on: false, fromX: 0, fromY: 0, fromZ: 0, lx: 0, lz: 0 };

  const num = (x) => (x === x && x !== Infinity && x !== -Infinity ? +x || 0 : 0);
  const moveTo = (a, b, d) => (a < b ? Math.min(b, a + d) : Math.max(b, a - d));
  const smooth = (a, b, x) => { const t = SW.sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* Contact shadows: a soft dark patch under every car (one InstancedMesh, one per slot), so a car sits on the road
     even where the sun's shadow is short or off (Low). No texture: an inner rectangle at full alpha and a ring that
     fades to nothing at its outer edge: a shade per vertex (dark inside, white outside) multiplied onto what is
     already drawn, so no alpha and no texture. */
  function contactShadows() {
    const ins = [0.32, 0.38], P = [], C = [], I = [], dark = 1 - TV.contactShadow;
    [ins, [0.5, 0.5]].forEach((r, k) => { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((c) => { P.push(c[0] * r[0], 0, c[1] * r[1]); const v = k ? 1 : dark; C.push(v); }); });
    I.push(0, 2, 1, 0, 3, 2);
    for (let a = 0; a < 4; a++) { const b = (a + 1) % 4; I.push(a, b, b + 4, a, b + 4, a + 4); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('shade', new THREE.Float32BufferAttribute(C, 1)); geo.setIndex(I);
    const mat = new THREE.ShaderMaterial({
      vertexShader: 'attribute float shade; varying float vS; void main() { vS = shade; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float vS; void main() { gl_FragColor = vec4(vec3(vS), 1.0); }',
      transparent: true, blending: THREE.MultiplyBlending, premultipliedAlpha: true, toneMapped: false, fog: false, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const m = new THREE.InstancedMesh(geo, mat, MAXV); m.frustumCulled = false; m.renderOrder = 1; m.castShadow = false; m.receiveShadow = false;
    for (let i = 0; i < MAXV; i++) m.setMatrixAt(i, ZERO);
    return m;
  }
  // =====================================================================================================
  // set-up
  // =====================================================================================================
  /* Smoke from a damaged car: one InstancedMesh of soft round puffs that face the camera (two triangles each), reused in turn;
     the instance colour's red channel carries how solid a puff still is. */
  const PUFFS = 36, puff = { mesh: null, next: 0, live: 0, x: new Float32Array(PUFFS), y: new Float32Array(PUFFS), z: new Float32Array(PUFFS), age: new Float32Array(PUFFS).fill(9), s: new Float32Array(PUFFS) };
  function smokeInit() {
    const N = 32, px = new Uint8Array(N * N * 4);                       // white, solid in the middle and gone at the rim, a little ragged so it does not read as a disc
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N * 2 - 1, v = (j + 0.5) / N * 2 - 1, a = Math.atan2(v, u), d = Math.sqrt(u * u + v * v) * (1.08 + 0.09 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5)), e = SW.sat(1 - d), o = (j * N + i) * 4;
      px[o] = px[o + 1] = px[o + 2] = 255; px[o + 3] = Math.round(255 * e * e * (3 - 2 * e));
    }
    const tex = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: SW.lin(SW.PAL.steel, 0.55), transparent: true, opacity: 0.85, depthWrite: false });
    mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.a *= vColor.r;'); };
    const m = puff.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), mat, PUFFS); m.setColorAt(0, WHITE);
    m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.renderOrder = 3; m.visible = false;
    for (let i = 0; i < PUFFS; i++) m.setMatrixAt(i, ZERO);
    SW.R.scene.add(m);
  }
  function smoke(dt) {
    const p = puff; let live = 0;
    for (let i = 0; i < list.length; i++) {
      const v = list[i]; if (v.health >= TV.smokeAt || !v.mesh) continue;
      v.smokeT = (v.smokeT || 0) + dt * TV.smokeRate * (0.35 + 0.65 * (1 - v.health / TV.smokeAt)); if (v.smokeT < 1) continue; v.smokeT = 0;
      const k = p.next; p.next = (k + 1) % PUFFS; const f = v.length * 0.36, w = (k % 5 - 2) * 0.12;
      p.x[k] = v.ix + Math.sin(v.iyaw) * f + Math.cos(v.iyaw) * w; p.z[k] = v.iz + Math.cos(v.iyaw) * f - Math.sin(v.iyaw) * w; p.y[k] = 1.05 + v.iup; p.age[k] = 0; p.s[k] = 0.22 + (k % 3) * 0.06;
    }
    q1.copy(SW.R.camera.quaternion); const c = p.mesh.instanceColor;
    for (let k = 0; k < PUFFS; k++) {
      if (p.age[k] >= TV.smokeLife) continue;
      p.age[k] += dt; const t = p.age[k] / TV.smokeLife; live++;
      if (t >= 1) { p.age[k] = 9; p.mesh.setMatrixAt(k, ZERO); continue; }
      p.y[k] += dt * 1.5; const s = p.s[k] * (1 + 3.2 * t); c.array[k * 3] = Math.min(1, t * 8) * (1 - t);
      v3a.set(p.x[k], p.y[k], p.z[k]); v3b.set(s, s, s); m4.compose(v3a, q1, v3b); p.mesh.setMatrixAt(k, m4);
    }
    if (live || p.live) p.mesh.instanceMatrix.needsUpdate = c.needsUpdate = true;
    p.live = live; p.mesh.visible = live > 0;
  }

  function init() {
    if (!SW.player) {                 // testing without player.js: the least that lets a car be driven
      stub = true;
      SW.player = { pos: new THREE.Vector3(SW.city.start.x, 0, SW.city.start.z), yaw: SW.city.start.yaw, vel: new THREE.Vector3(), mode: 'foot', vehicle: null, health: T.player.health, cash: 0, camYaw: SW.city.start.yaw, camPitch: 0.22 };
    }
    m4 = new THREE.Matrix4(); m4b = new THREE.Matrix4(); q1 = new THREE.Quaternion(); e1 = new THREE.Euler(0, 0, 0, 'YXZ'); v3a = new THREE.Vector3(); v3b = new THREE.Vector3();
    ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
    const lr = SW.lin(SW.PAL.lightRed), lb = SW.lin(SW.PAL.lightBlue);
    LAMP.brakeOff = lr.clone().multiplyScalar(0.22); LAMP.brakeOn = lr.clone().multiplyScalar(1.15);
    LAMP.redOff = lr.clone().multiplyScalar(0.3); LAMP.redOn = lr.clone().multiplyScalar(1.2);
    LAMP.blueOff = lb.clone().multiplyScalar(0.3); LAMP.blueOn = lb.clone().multiplyScalar(1.2);
    for (const id in TYPES) {
      const s = TYPES[id], m = s.model = SW.shapes.car(id);
      s.id = id;
      let f = 0, r = 0; m.wheels.forEach((w) => { if (w.front) f = w.z; else r = w.z; });
      s.wheelbase = f - r;                                   // m
      s.rad = s.width / 2;                                   // m, the collision circles' radius
      const o = s.length / 2 - s.rad; s.offs = [-o, 0, o];   // m along the car, the circles' centres
      s.radius = Math.sqrt(s.length * s.length + s.width * s.width) / 2;
      s.dragK = (s.accel * (1 - TV.engineFade) - TV.roll) / (s.topSpeed * s.topSpeed);     // 1/m: drag = dragK * v^2, balancing the engine at topSpeed
      s.revTop = Math.min(TV.revMax, s.topSpeed * TV.revTop);
      m.lampM = m.lamps.map((l) => new THREE.Matrix4().makeRotationY(l.ry).multiply(new THREE.Matrix4().makeScale(l.sx, l.sy, l.sz)).setPosition(l.x, l.y, l.z));
      pools[id] = [];
    }
    const wheels = (near, geo) => { const m = new THREE.InstancedMesh(geo || SW.shapes.wheel(near), SW.R.vc, MAXV * 4); m.castShadow = !near; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.userData.tint = []; m.setColorAt(0, WHITE); SW.R.scene.add(m); return m; };
    wheelFar = wheels(false); wheelNear = SW.low ? wheelFar : wheels(true);
    if (SW.low) { wheelPlain = wheels(false, SW.shapes.wheelPlain()); view = new THREE.Frustum(); viewM = new THREE.Matrix4(); ball = new THREE.Sphere(); }
    lampMesh = new THREE.InstancedMesh(SW.low ? new THREE.BoxGeometry(1, 1, 1) : MK.box(1, 1, 1, 0.2), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAXV * 4);
    lampMesh.frustumCulled = false;
    for (let i = 0; i < MAXV * 4; i++) { lampMesh.setMatrixAt(i, ZERO); lampMesh.setColorAt(i, LAMP.brakeOff); }
    SW.R.scene.add(lampMesh);
    aoMesh = contactShadows(); SW.R.scene.add(aoMesh); smokeInit();
    for (let i = MAXV - 1; i >= 0; i--) freeSlots.push(i);
    // warm the pools so the first spawns of a game do not build anything
    const warm = { hatch: 4, sedan: 5, coupe: 3, pickup: 3, van: 3, cruiser: T.budget.police };
    for (const id in warm) { const made = []; for (let k = 0; k < warm[id]; k++) made.push(takeMesh(id)); made.forEach((g) => { g.visible = false; pools[id].push(g); }); }
  }

  /* The bodywork's full and plain shapes share one geometry, one after the other: which part is drawn is set just before
     each car is, and its shadow is always the plain one's. */
  function paintRange() { const a = this.userData.at; if (this.userData.near) this.geometry.setDrawRange(0, a); else this.geometry.setDrawRange(a, Infinity); }
  function paintShadow() { this.geometry.setDrawRange(this.userData.at, Infinity); }
  function takeMesh(id) {
    const pool = pools[id]; if (pool.length) { const g = pool.pop(); g.visible = true; return g; }
    const m = TYPES[id].model, g = new THREE.Group();
    const paint = new THREE.Mesh(m.paintBoth, SW.R.paint(TYPES[id].colours[0])), det = new THREE.Mesh(m.detail, SW.R.vc);
    paint.onBeforeRender = paintRange; paint.onBeforeShadow = paintShadow; paint.userData.at = m.paintAt; paint.userData.near = false;
    paint.castShadow = true; paint.receiveShadow = true; det.receiveShadow = true;
    paint.matrixAutoUpdate = false; det.matrixAutoUpdate = false; g.matrixAutoUpdate = false;
    g.rotation.order = 'YXZ'; g.add(paint); g.add(det); g.userData.paint = paint;   /* returned visible: a body built past the warm pool must draw; the warm-up hides its own before pooling */
    SW.R.scene.add(g);
    return g;
  }

  // =====================================================================================================
  // the list
  // =====================================================================================================
  /* Another colour for a car's wheels (a palette key, or null for plain). The rims are the light part of the shared
     wheel, so the tint is the wanted colour over the rim's own; the tyre is near black and stays so. */
  const tints = {};
  V.tintWheels = function (v, key) {
    if (!v) return;
    if (key && !tints[key]) { const a = SW.lin(SW.PAL[key]), b = SW.lin(SW.shapes.RIM), f = (n) => SW.clamp(a[n] / b[n], 0.04, 4); tints[key] = new THREE.Color(f('r'), f('g'), f('b')); }
    v.rim = key ? tints[key] : WHITE;
  };
  V.spawn = function (typeId, x, z, yaw, opts) {
    const spec = TYPES[typeId] || TYPES.sedan; opts = opts || {};
    if (!wheelFar) return null;
    const driver = opts.driver === undefined ? null : opts.driver;
    let sim = opts.sim || (driver ? 'full' : 'parked');
    if (sim === 'full' && driver !== 'player' && V.fullCount >= T.budget.fullSim) sim = driver ? 'rail' : 'parked';
    let colour = opts.colour; if (!colour || !SW.PAL[colour]) colour = spec.colours[(rnd() * spec.colours.length) | 0];
    yaw = num(yaw);
    const v = {
      id: nextId++, type: spec.id, spec: spec, pos: new THREE.Vector3(num(x), 0, num(z)), yaw: yaw, vel: new THREE.Vector3(), speed: 0,
      ctrl: { throttle: 0, steer: 0, brake: 0, handbrake: false },
      driver: driver, sim: sim, mesh: takeMesh(spec.id), radius: spec.radius, length: spec.length, width: spec.width, height: spec.height, mass: spec.mass,
      health: 100, siren: false, near: null, rim: WHITE, parked: sim === 'parked', owner: opts.owner || null, colour: colour, removed: false, bumped: 0, bumpedAt: -99,
      // private
      up: 0, vy: 0, tilt: 0, air: null, on: null, off: null, pup: 0, cup: 0, iup: 0,      // height: only finds.js changes it (SW.jumps)
      yawRate: 0, steerSm: 0, steerAng: 0, braking: false, slip: 0, crashT: -99, pedT: -99, ped: null,
      slot: freeSlots.length ? freeSlots.pop() : -1, spin: 0, roll: 0, pitch: 0, ax: 0, ay: 0, lampState: -1,
      px: num(x), pz: num(z), pyaw: yaw, cx: num(x), cz: num(z), cyaw: yaw, lastSpeed: 0, lastYaw: yaw
    };
    v.mesh.userData.paint.material = SW.R.paint(colour);
    list.push(v); counts(); V.tintWheels(v, null);
    place(v, 1);
    return v;
  };

  const desc = (a, b) => b - a;
  /* Only the slots in use are drawn: the instance count is the highest live slot + 1. (Wheels are packed afresh every frame.) */
  function counts() { let hi = -1; for (let i = 0; i < list.length; i++) if (list[i].slot > hi) hi = list[i].slot; lampMesh.count = (hi + 1) * 4; if (aoMesh) aoMesh.count = hi + 1; }
  V.remove = function (v) {
    if (!v || v.removed) return;
    const P = SW.player;
    if (P && P.vehicle === v) { P.mode = 'foot'; P.vehicle = null; v.driver = null; cam.on = false; SW.emit('player:exit', v); }
    const i = list.indexOf(v); if (i >= 0) { list[i] = list[list.length - 1]; list.pop(); }
    v.removed = true;
    if (v.slot >= 0) { for (let k = 0; k < 4; k++) lampMesh.setMatrixAt(v.slot * 4 + k, ZERO); if (aoMesh) { aoMesh.setMatrixAt(v.slot, ZERO); aoMesh.instanceMatrix.needsUpdate = true; } lampMesh.instanceMatrix.needsUpdate = true; freeSlots.push(v.slot); freeSlots.sort(desc); v.slot = -1; counts(); }
    if (v.mesh) { v.mesh.visible = false; pools[v.type].push(v.mesh); v.mesh = null; }
  };

  /* The nearest vehicle whose body is within maxDist of the point (measured to the car's sides, not its centre), or
     null. */
  V.nearest = function (x, z, maxDist) {
    let best = null, bd = maxDist === undefined ? Infinity : maxDist;
    for (let i = 0; i < list.length; i++) { const v = list[i], d = boxDist(v, x, z); if (d <= bd) { bd = d; best = v; } }
    return best;
  };
  function boxDist(v, x, z) {
    const s = Math.sin(v.yaw), c = Math.cos(v.yaw), dx = x - v.pos.x, dz = z - v.pos.z;
    const f = Math.abs(dx * s + dz * c) - v.length / 2, r = Math.abs(-dx * c + dz * s) - v.width / 2;
    const a = f > 0 ? f : 0, b = r > 0 ? r : 0;
    return Math.sqrt(a * a + b * b);
  }

  // =====================================================================================================
  // getting in and out
  // =====================================================================================================
  V.enter = function (v) {
    const P = SW.player; if (!P || !v || v.removed || P.vehicle === v) return false;
    if (P.vehicle) return false;
    const was = v.driver;
    if (v.sim !== 'full') {
      if (V.fullCount >= T.budget.fullSim) demote(v);
      if (v.sim === 'rail') { v.vel.x = Math.sin(v.yaw) * num(v.speed); v.vel.z = Math.cos(v.yaw) * num(v.speed); } else v.vel.set(0, 0, 0);
      v.yawRate = 0;
    }
    v.sim = 'full'; v.driver = 'player'; v.parked = false;
    v.ctrl.throttle = 0; v.ctrl.steer = 0; v.ctrl.brake = 0; v.ctrl.handbrake = false;
    P.mode = 'car'; P.vehicle = v; P.pos.x = v.pos.x; P.pos.z = v.pos.z; P.yaw = v.yaw; if (P.vel) P.vel.set(0, 0, 0);
    enterStamp = stepNo;
    // the camera starts from wherever it is and eases into the chase view
    const c = SW.R.camera;
    cam.on = true; cam.blend = 1; cam.fromX = c.position.x; cam.fromY = c.position.y; cam.fromZ = c.position.z;
    cam.yaw = num(P.camYaw); cam.orbY = 0; cam.orbP = 0; cam.hold = 0; cam.dist = TC.carDist; cam.extra = 0; cam.ahead = 0; cam.fov = c.fov; cam.lx = 0; cam.lz = 0;
    SW.emit('player:enter', v, was);
    return true;
  };

  /* The budget is full and the player needs a place: an empty rolling car is parked, or else the driven car
     furthest from 'near' goes back on its rail ('veh:sim' (veh, 'rail') tells its owner). */
  function demote(near) {
    let pick = null, bd = -1;
    for (let i = 0; i < list.length; i++) { const o = list[i]; if (o.sim !== 'full' || o.driver === 'player' || o === near) continue; const d = o.driver === null ? 1e12 : SW.dist2(o.pos.x, o.pos.z, near.pos.x, near.pos.z); if (d > bd) { bd = d; pick = o; } }
    if (!pick) return;
    if (pick.driver === null) park(pick); else { pick.sim = 'rail'; pick.lastSpeed = pick.speed; pick.lastYaw = pick.yaw; SW.emit('veh:sim', pick, 'rail'); }
  }
  function park(v) { v.sim = 'parked'; v.parked = true; v.vel.set(0, 0, 0); v.speed = 0; v.yawRate = 0; v.ctrl.throttle = 0; v.ctrl.steer = 0; v.ctrl.brake = 0; v.ctrl.handbrake = false; }

  /* Is the spot free for a person: clear of walls, of every car and reachable from the car without a wall between. */
  function spotFree(v, x, z) {
    const r = T.player.radius;
    if (!SW.city.inWorld(x, z, r)) return false;
    tp.x = x; tp.z = z; if (SW.city.resolveCircle(tp, r + 0.05)) return false;
    if (SW.city.raycast(v.pos.x, v.pos.z, x, z) < 1) return false;
    for (let i = 0; i < list.length; i++) if (boxDist(list[i], x, z) < r + 0.08) return false;
    return true;
  }
  V.exit = function () {
    const P = SW.player, v = P && P.vehicle; if (!v || P.mode !== 'car') return false;
    if (Math.sqrt(v.vel.x * v.vel.x + v.vel.z * v.vel.z) > TV.exitSpeed) return false;
    const s = Math.sin(v.yaw), c = Math.cos(v.yaw), lx = c, lz = -s, side = v.width / 2 + TV.doorGap, door = v.spec.wheelbase * 0.12;
    let fx = 0, fz = 0, found = false;
    // the driver's door (left), the other side, then further along each side, then behind and in front
    for (let k = 0; k < 10 && !found; k++) {
      let a, b;
      if (k < 6) { a = (k % 2 ? -1 : 1) * side; b = k < 2 ? door : k < 4 ? door - 1.3 : door + 1.3; }
      else if (k < 8) { a = 0; b = (k === 6 ? -1 : 1) * (v.length / 2 + TV.doorGap); }
      else { a = (k === 8 ? 1 : -1) * (side + 0.8); b = 0; }
      fx = v.pos.x + lx * a + s * b; fz = v.pos.z + lz * a + c * b;
      found = spotFree(v, fx, fz);
    }
    if (!found) {                      // boxed in on every side: the nearest clear ground to the door
      tp.x = v.pos.x + lx * side; tp.z = v.pos.z + lz * side;
      for (let it = 0; it < 4; it++) {
        SW.city.resolveCircle(tp, T.player.radius + 0.05);
        for (let i = 0; i < list.length; i++) { const o = list[i], d = boxDist(o, tp.x, tp.z); if (d < T.player.radius + 0.08) { const dx = tp.x - o.pos.x, dz = tp.z - o.pos.z, l = Math.sqrt(dx * dx + dz * dz) || 1; tp.x += dx / l * 0.6; tp.z += dz / l * 0.6; } }
      }
      SW.city.resolveCircle(tp, T.player.radius + 0.05);
      fx = tp.x; fz = tp.z;
    }
    v.driver = null; v.ctrl.throttle = 0; v.ctrl.steer = 0; v.ctrl.brake = 0; v.ctrl.handbrake = true;
    if (v.speed * v.speed < TV.stop * TV.stop) park(v);
    P.mode = 'foot'; P.vehicle = null; P.pos.x = fx; P.pos.y = 0; P.pos.z = fz; P.yaw = v.yaw; if (P.vel) P.vel.set(0, 0, 0);
    cam.on = false;
    SW.emit('player:exit', v);
    return true;
  };

  // =====================================================================================================
  // the fixed step
  // =====================================================================================================
  function drive(v, dt) {
    const s = v.spec, c = v.ctrl, empty = v.driver === null;
    const pw = v.driver === 'player' && v.health < TV.limpAt ? TV.limpMin + (1 - TV.limpMin) * v.health / TV.limpAt : 1;      // a wrecked engine
    let thr = empty ? 0 : SW.clamp(num(c.throttle), -1, 1), st = empty ? 0 : SW.clamp(num(c.steer), -1, 1);
    const br = empty ? 0 : SW.sat(num(c.brake)), hb = !!c.handbrake;
    v.steerSm = moveTo(v.steerSm, st, (st * v.steerSm > 0 && Math.abs(st) >= Math.abs(v.steerSm) ? TV.steerIn : TV.steerBack) * dt);
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = -fz, rz = fx;
    let vf = v.vel.x * fx + v.vel.z * fz, vl = v.vel.x * rx + v.vel.z * rz;
    const vf0 = vf, sp = Math.sqrt(vf * vf + vl * vl), av = Math.abs(vf);

    // ---- forward: engine, brakes, drag
    let a = 0, braking = br > 0.05 || hb;
    if (thr > 0) {
      if (vf < -0.5) { a = thr * s.brake; braking = true; }
      else a = thr * s.accel * pw * Math.max(0, 1 - TV.engineFade * vf / s.topSpeed);
      if (pw < 1 && vf > s.topSpeed * pw) a = Math.min(a, -TV.coast);
    } else if (thr < 0) {
      if (vf > 0.5) { a = thr * s.brake; braking = true; }
      else a = thr * s.accel * TV.revAccel * SW.sat((vf + s.revTop) / 1.5);
    }
    let res = TV.roll + br * s.brake + (hb ? TV.hbBrake : 0) + (thr === 0 ? TV.coast : 0) + (empty ? TV.idleBrake : 0);
    vf += a * dt;
    vf -= s.dragK * vf * Math.abs(vf) * dt;
    res *= dt;
    if (Math.abs(vf) <= res) { if (thr === 0 || braking) vf = 0; } else vf -= (vf > 0 ? res : -res);

    // ---- sideways: grip kills it, up to the tyres' limit
    const slip = Math.abs(vl) / (sp + 0.5);
    const grip = s.grip * (hb ? TV.hbGrip : 1) * (1 - TV.slideLoss * s.drift * smooth(TV.slide0, TV.slide1, slip));
    let dv = -vl * (1 - Math.exp(-TV.gripK * dt)); const lim = grip * dt;
    if (dv > lim) dv = lim; else if (dv < -lim) dv = -lim;
    vl += dv;
    if (vf > 0.5 && !hb) {                                   // the slide's speed swings round to where the nose points
      const cap = Math.sqrt(Math.max(0, vf * vf + (vl - dv) * (vl - dv) - vl * vl));
      vf = Math.min(cap, vf + TV.carry * Math.abs(dv));
    }
    v.slip = slip;

    // ---- heading
    const sv = s.steerV * (hb ? TV.hbSteerV : 1), q = (av / sv) * (av / sv), tan = Math.tan(v.steerSm * s.steer) / Math.sqrt(1 + q * q), ang = Math.atan(tan);
    let want = -vf * tan / s.wheelbase;
    if (hb) want *= 1 + s.drift * TV.hbYaw;
    if (vf > 1 && sp > 3) want -= TV.align * Math.atan2(vl, vf) * (hb ? 0.25 : 1);
    v.yawRate = SW.clamp(SW.damp(v.yawRate, want, TV.yawResp, dt), -TV.maxYaw, TV.maxYaw);

    if (thr === 0 && vf * vf + vl * vl < TV.stop * TV.stop) { vf = 0; vl = 0; v.yawRate = 0; }
    v.vel.x = fx * vf + rx * vl; v.vel.z = fz * vf + rz * vl;
    v.pos.x += v.vel.x * dt; v.pos.z += v.vel.z * dt;
    v.yaw += v.yawRate * dt;
    if (v.yaw > Math.PI) v.yaw -= Math.PI * 2; else if (v.yaw < -Math.PI) v.yaw += Math.PI * 2;
    v.speed = vf; v.steerAng = ang; v.braking = braking && !empty;
    v.ax = (vf - vf0) / dt; v.ay = -vf * v.yawRate;
  }

  /* Push the car's three circles out of the city, then take the bounce along the deepest contact. */
  function walls(v, dt) {
    const s = v.spec, C = SW.city, J = SW.jumps; if (J) J.open(v); let deep = 0, nx = 0, nz = 0, off = 0, dyaw = 0;
    for (let pass = 0; pass < 4; pass++) {
      const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); let any = false;
      for (let k = 0; k < 3; k++) {
        const o = s.offs[k], x0 = v.pos.x + fx * o, z0 = v.pos.z + fz * o;
        tp.x = x0; tp.z = z0;
        const h = C.resolveCircle(tp, s.rad); if (!h) continue;
        const dx = tp.x - x0, dz = tp.z - z0; v.pos.x += dx; v.pos.z += dz; any = true;
        if (h.depth > deep) { deep = h.depth; nx = h.nx; nz = h.nz; off = o; }
        if (pass === 0) dyaw += (fz * o * dx - fx * o * dz) / (o * o + 1.5);
      }
      if (!any) break;
      if (pass === 0) v.yaw += SW.clamp(dyaw * TV.wallTurn, -0.05, 0.05);     // a hit at one end turns the car along the wall
    }
    if (J) J.open(null);
    if (deep <= 0) return;
    const vn = v.vel.x * nx + v.vel.z * nz;
    if (vn < 0) {
      const closing = -vn, back = Math.min(closing * TV.wallBounce, TV.wallBounceMax);
      v.vel.x -= vn * nx; v.vel.z -= vn * nz;                                  // what is left runs along the wall
      const keep = 1 - TV.wallFriction * SW.sat(closing / 6);
      v.vel.x = v.vel.x * keep + nx * back; v.vel.z = v.vel.z * keep + nz * back;
      const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), j = closing + back;
      v.yawRate = SW.clamp(v.yawRate + TV.spin * (fz * off * nx - fx * off * nz) * j / (v.length * v.length / 6), -TV.maxYaw, TV.maxYaw);
      if (closing > TV.crashMin) {
        v.health = Math.max(0, v.health - closing * TV.dmg);
        if (SW.time - v.crashT > TV.crashGap) { v.crashT = SW.time; SW.emit('veh:crash', v, null, closing); }
      }
    } else { const k = 1 - TV.wallScrape * dt; v.vel.x *= k; v.vel.z *= k; }
    v.speed = v.vel.x * Math.sin(v.yaw) + v.vel.z * Math.cos(v.yaw);
  }

  /* a is 'full'. b is anything. */
  function collide(a, b) {
    if (a.up - b.up > b.height || b.up - a.up > a.height) return;             // one is over the other's roof
    const sa = a.spec, sb = b.spec, afx = Math.sin(a.yaw), afz = Math.cos(a.yaw), bfx = Math.sin(b.yaw), bfz = Math.cos(b.yaw), rr = sa.rad + sb.rad;
    let best = 0, nx = 0, nz = 0, oa = 0, ob = 0;
    for (let i = 0; i < 3; i++) {
      const ax = a.pos.x + afx * sa.offs[i], az = a.pos.z + afz * sa.offs[i];
      for (let j = 0; j < 3; j++) {
        const dx = ax - (b.pos.x + bfx * sb.offs[j]), dz = az - (b.pos.z + bfz * sb.offs[j]), d2 = dx * dx + dz * dz;
        if (d2 >= rr * rr) continue;
        const d = Math.sqrt(d2), pen = rr - d;
        if (pen > best) { best = pen; oa = sa.offs[i]; ob = sb.offs[j]; if (d > 1e-4) { nx = dx / d; nz = dz / d; } else { nx = afx; nz = afz; } }
      }
    }
    if (best <= 0) return;
    const closing = -((a.vel.x - b.vel.x) * nx + (a.vel.z - b.vel.z) * nz);
    if (b.sim === 'parked' && closing > TV.shove && V.fullCount < T.budget.fullSim) { b.sim = 'full'; b.parked = false; b.yawRate = 0; }
    const ima = 1 / a.mass, imb = b.sim === 'full' ? 1 / b.mass : 0, tot = ima + imb;
    const ka = best * ima / tot, kb = best * imb / tot;
    a.pos.x += nx * ka; a.pos.z += nz * ka; b.pos.x -= nx * kb; b.pos.z -= nz * kb;
    if (b.sim === 'rail') { b.bumped = Math.max(b.bumped, closing, 0.1); b.bumpedAt = SW.time; }      // its owner reads this and sets it back to 0
    if (closing <= 0) return;
    // who drove into whom (before the impulse changes it): the player's own speed toward the other car
    const P = SW.player; let pc = 0, other = null;
    if (a.driver === 'player') { pc = -(a.vel.x * nx + a.vel.z * nz); other = b; } else if (b.driver === 'player') { pc = b.vel.x * nx + b.vel.z * nz; other = a; }
    const j = (1 + TV.carBounce) * closing / tot, ja = j * ima, jb = j * imb;
    a.vel.x += nx * ja; a.vel.z += nz * ja;
    a.yawRate = SW.clamp(a.yawRate + TV.spin * (afz * oa * nx - afx * oa * nz) * ja / (a.length * a.length / 6), -TV.maxYaw, TV.maxYaw);
    if (imb) {
      b.vel.x -= nx * jb; b.vel.z -= nz * jb;
      b.yawRate = SW.clamp(b.yawRate - TV.spin * (bfz * ob * nx - bfx * ob * nz) * jb / (b.length * b.length / 6), -TV.maxYaw, TV.maxYaw);
    }
    if (closing > TV.crashMin) {
      a.health = Math.max(0, a.health - closing * TV.dmg * (imb ? b.mass / (a.mass + b.mass) : 1));
      b.health = Math.max(0, b.health - closing * TV.dmg * (imb ? a.mass / (a.mass + b.mass) : 0.6));
      if (SW.time - a.crashT > TV.crashGap || SW.time - b.crashT > TV.crashGap) { a.crashT = b.crashT = SW.time; SW.emit('veh:crash', a, b, closing); }
    }
    if (other && pc > TV.tapMin && pc <= TV.crimeMin) SW.emit('veh:tap', P.vehicle || a, other, pc);
    if (other && pc > TV.crimeMin && SW.time - lastCrime >= TV.crimeGap) {
      lastCrime = SW.time; const pv = P.vehicle || a, patrol = other.driver === 'patrol';
      SW.emit('crime', { type: patrol ? 'hitpatrol' : 'hitcar', x: pv.pos.x, z: pv.pos.z, severity: patrol ? 2 : 1 });    // a fresh object: listeners keep it
    }
  }

  function people(v) {
    const sp = Math.sqrt(v.vel.x * v.vel.x + v.vel.z * v.vel.z); if (sp < TV.pedMin || v.up > 1.8) return;
    pedBuf.length = 0;
    const got = SW.peds.nearby(v.pos.x, v.pos.z, v.radius + TV.pedR, pedBuf);
    const arr = got && typeof got === 'object' && got.length !== undefined ? got : pedBuf, n = typeof got === 'number' ? got : arr.length;
    const s = Math.sin(v.yaw), c = Math.cos(v.yaw), hl = v.length / 2 + TV.pedR, hw = v.width / 2 + TV.pedR;
    for (let i = 0; i < n; i++) {
      const p = arr[i]; if (!p || p.state === 'tumble' || p.state === 'down' || p.state === 'getup') continue;      // already knocked over
      const px = p.pos ? p.pos.x : p.x, pz = p.pos ? p.pos.z : p.z, dx = px - v.pos.x, dz = pz - v.pos.z;
      if (Math.abs(dx * s + dz * c) > hl || Math.abs(-dx * c + dz * s) > hw) continue;
      if (v.ped === p && SW.time - v.pedT < TV.pedGap) continue;
      v.ped = p; v.pedT = SW.time;
      SW.emit('veh:hitped', v, p, sp);
      if (v.driver === 'player' && sp > TV.pedCrime) SW.emit('crime', { type: 'hitped', x: px, z: pz, severity: 2 });
    }
  }

  function step(dt) {
    const P = SW.player, I = SW.input;
    // ---- the player's hands and feet
    const pv = P && P.mode === 'car' ? P.vehicle : null;
    if (pv && !pv.removed) {
      pv.ctrl.throttle = I.axis('moveZ'); pv.ctrl.steer = I.axis('moveX'); pv.ctrl.brake = 0; pv.ctrl.handbrake = I.held('brake');
      const horn = I.held('horn'); if (horn && !hornWas) SW.emit('horn', pv); hornWas = horn;
      if (I.pressed('use') && stepNo !== enterStamp) V.exit();
    } else if (stub && P && P.mode === 'foot' && I.pressed('use')) { const n = V.nearest(P.pos.x, P.pos.z, T.player.useRange); if (n) V.enter(n); }

    // ---- move
    let full = pv && !pv.removed && pv.sim === 'full' ? 1 : 0; const cap = T.budget.fullSim;
    for (let i = 0; i < list.length; i++) {
      const v = list[i];
      if (v.sim === 'full') {
        if (v !== pv) { if (full >= cap) { if (v.driver === null) park(v); else { v.sim = 'rail'; v.lastSpeed = v.speed; v.lastYaw = v.yaw; SW.emit('veh:sim', v, 'rail'); } continue; } full++; }   // over budget: back on its rail
        const x0 = v.pos.x, z0 = v.pos.z, y0 = v.yaw;
        if (!(v.air && SW.jumps.fly(v, dt))) drive(v, dt);
        if (!(v.pos.x === v.pos.x && v.pos.z === v.pos.z && v.yaw === v.yaw && v.vel.x === v.vel.x && v.vel.z === v.vel.z)) { v.pos.x = x0; v.pos.z = z0; v.yaw = y0 === y0 ? y0 : 0; v.vel.set(0, 0, 0); v.yawRate = 0; v.steerSm = 0; v.speed = 0; }
      } else if (v.sim === 'rail') {
        const sp = num(v.speed); v.vel.x = Math.sin(v.yaw) * sp; v.vel.z = Math.cos(v.yaw) * sp;
        const yr = SW.angDiff(v.lastYaw, v.yaw) / dt; v.yawRate = yr;
        v.ax = SW.clamp((sp - v.lastSpeed) / dt, -20, 20); v.ay = SW.clamp(-sp * yr, -12, 12);
        v.braking = num(v.ctrl.brake) > 0.1 || (sp > 0.3 && v.ax < -1.5) || (sp <= 0.3 && v.driver !== null);
        const want = Math.abs(sp) > 1 ? SW.clamp(-Math.atan(yr * v.spec.wheelbase / sp), -0.5, 0.5) : 0;
        v.steerAng = SW.damp(v.steerAng, want, 10, dt);
        v.lastSpeed = sp; v.lastYaw = v.yaw;
      } else { v.vel.x = 0; v.vel.z = 0; v.speed = 0; v.ax = 0; v.ay = 0; v.braking = false; v.steerAng = SW.damp(v.steerAng, 0, 10, dt); v.parked = true; }
    }

    // ---- cars against cars, then against the city (last, so nothing ends a step inside a wall)
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j], af = a.sim === 'full', bf = b.sim === 'full'; if (!af && !bf) continue;
        const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, rr = a.radius + b.radius; if (dx * dx + dz * dz >= rr * rr) continue;
        if (af && !(bf && b.driver === 'player')) collide(a, b); else collide(b, a);
      }
    }
    for (let i = 0; i < list.length; i++) {
      const v = list[i]; if (v.sim !== 'full') continue;
      walls(v, dt); if (SW.jumps) SW.jumps.ground(v, dt);
      if (v.driver === null && v.vel.x * v.vel.x + v.vel.z * v.vel.z < TV.stop * TV.stop) park(v);
      v.parked = false;
    }

    // ---- people
    if (SW.peds && SW.peds.nearby) for (let i = 0; i < list.length; i++) { const v = list[i]; if (v.driver === 'player' || v.driver === 'patrol') people(v); }

    // ---- what the drawing interpolates between
    for (let i = 0; i < list.length; i++) { const v = list[i]; v.px = v.cx; v.pz = v.cz; v.pyaw = v.cyaw; v.cx = v.pos.x; v.cz = v.pos.z; v.cyaw = v.yaw; v.pup = v.cup; v.cup = v.up; }
    if (P && P.mode === 'car' && P.vehicle && !P.vehicle.removed) { const v = P.vehicle; P.pos.x = v.pos.x; P.pos.z = v.pos.z; P.pos.y = 0; P.yaw = v.yaw; if (P.vel) { P.vel.x = v.vel.x; P.vel.y = 0; P.vel.z = v.vel.z; } }
    stepNo++;
  }

  // =====================================================================================================
  // drawing
  // =====================================================================================================
  /* Put the mesh, wheels and lamps of v where it is, alpha of the way from the last step to this one. */
  function place(v, alpha) {
    const g = v.mesh; if (!g) return;
    const ix = v.px + (v.cx - v.px) * alpha, iz = v.pz + (v.cz - v.pz) * alpha, iy = v.pyaw + SW.angDiff(v.pyaw, v.cyaw) * alpha;
    v.ix = ix; v.iz = iz; v.iyaw = iy; v.iup = v.pup + (v.cup - v.pup) * alpha;
    g.position.set(ix, v.iup, iz); g.rotation.set(v.pitch - v.tilt, iy, v.roll); g.updateMatrix();
    if (v.slot < 0) return;
    const m = v.spec.model, base = v.slot * 4;
    for (let k = 0; k < m.lampM.length; k++) { m4.multiplyMatrices(g.matrix, m.lampM[k]); lampMesh.setMatrixAt(base + k, m4); }
    if (aoMesh) { e1.set(0, iy, 0); q1.setFromEuler(e1); v3a.set(ix, 0.07, iz); v3b.set(v.width * 1.45, 1, v.length * 1.22); m4.compose(v3a, q1, v3b); aoMesh.setMatrixAt(v.slot, m4); }
    // lamps: a state number so colours are only written when something changed
    const flash = v.siren ? 1 + (Math.floor(SW.time * TV.sirenHz * 2) & 1) : 0, st = (v.braking ? 1 : 0) + flash * 2;
    if (st !== v.lampState) {
      v.lampState = st;
      for (let k = 0; k < m.lamps.length; k++) {
        const kind = m.lamps[k].kind;
        lampMesh.setColorAt(base + k, kind === 0 ? (v.braking ? LAMP.brakeOn : LAMP.brakeOff) : kind === 1 ? (flash === 1 ? LAMP.redOn : LAMP.redOff) : (flash === 2 ? LAMP.blueOn : LAMP.blueOff));
      }
      lampDirty = true;
    }
  }

  /* The full shape close to the camera, a plainer one further off; the gap between the two distances stops a car that
     sits on the line from changing back and forth. */
  function lod(v) {
    if (SW.low) return plain(v);
    const dx = v.ix - eye.x, dz = v.iz - eye.z, d = dx * dx + dz * dz, m = v.spec.model, near = !SW.low && d < (v.near ? TV.nearOut * TV.nearOut : TV.nearIn * TV.nearIn);
    if (v.near === near) return; v.near = near;
    v.mesh.children[0].userData.near = near; v.mesh.children[1].geometry = near ? m.detail : m.detailFar;
  }
  /* On Low every car is the plain one, whatever its distance, but for the car the player is in, their own from the garage, and
     one they got out of until they are nearOut m away: those keep the fuller shape. */
  function plain(v) {
    const m = v.spec.model, c = v.mesh.children, near = v.driver === 'player' || v.owner === 'own' || (!!v.near && SW.dist2(v.ix, v.iz, eye.x, eye.z) < TV.nearOut * TV.nearOut);
    if (v.near === near) return; v.near = near;
    c[0].geometry = near ? m.paint : m.paintLow; c[1].geometry = near ? m.detail : m.detailLow;
  }
  /* Low has no shadows, so the wheels of a car the camera cannot see are left out. This runs after everything that moves the
     camera (see the 'wheels' system below), so it is this frame's view that decides. */
  function rolling() {
    if (!wheelPlain) return;
    const E = SW.R.camera; E.updateMatrixWorld(); view.setFromProjectionMatrix(viewM.multiplyMatrices(E.projectionMatrix, E.matrixWorldInverse));
    wheelFar.count = wheelPlain.count = 0;
    for (let i = 0; i < list.length; i++) { const v = list[i]; if (!v.mesh || v.slot < 0) continue; ball.center.set(v.ix, 0.5, v.iz); ball.radius = v.radius + 0.6; if (view.intersectsSphere(ball)) wheels(v); }
    wheelFar.instanceMatrix.needsUpdate = wheelPlain.instanceMatrix.needsUpdate = true;
  }
  /* A car's four wheels go at the end of the near, the far or (on Low) the plain wheel mesh. A near or plain wheel has a face on its +x side only, so
     on the car's right it is turned round and spun the other way. */
  function wheels(v) {
    const M = wheelPlain && !v.near ? wheelPlain : v.near ? wheelNear : wheelFar, half = M !== wheelFar, m = v.spec.model, s = Math.sin(v.iyaw), c = Math.cos(v.iyaw), T4 = M.userData.tint;
    for (let k = 0; k < 4; k++) {
      const w = m.wheels[k], back = half && w.x < 0, i = M.count++;
      e1.set(back ? -v.spin : v.spin, v.iyaw - (w.front ? v.steerAng : 0) + (back ? Math.PI : 0), 0); q1.setFromEuler(e1);
      v3a.set(v.ix + c * w.x + s * w.z, m.rw + v.iup + (v.tilt ? w.z * Math.sin(v.tilt) : 0), v.iz - s * w.x + c * w.z); v3b.set(m.ww, m.rw, m.rw);
      m4.compose(v3a, q1, v3b); M.setMatrixAt(i, m4);
      if (T4[i] !== v.rim) { T4[i] = v.rim; M.setColorAt(i, v.rim); M.instanceColor.needsUpdate = true; }
    }
  }

  function frame(dt, alpha) {
    if (!wheelFar) return;
    const play = SW.state === 'play';
    if (play) lastAlpha = alpha; else alpha = lastAlpha;        // a paused picture stays where it was
    const E = SW.R.camera.position; eye.x = E.x; eye.z = E.z; wheelNear.count = wheelFar.count = 0;
    for (let i = 0; i < list.length; i++) {
      const v = list[i];
      if (play) {
        v.spin += v.speed / v.spec.model.rw * dt; if (v.spin > 1e3 || v.spin < -1e3) v.spin %= Math.PI * 2;
        v.roll = SW.damp(v.roll, SW.clamp(-v.ay * TV.bodyRoll, -TV.bodyMax, TV.bodyMax), TV.bodyK, dt);
        v.pitch = SW.damp(v.pitch, SW.clamp(-v.ax * TV.bodyPitch, -TV.bodyMax, TV.bodyMax), TV.bodyK, dt);
      }
      place(v, alpha); if (v.mesh) { lod(v); if (v.slot >= 0 && !wheelPlain) wheels(v); }
    }
    wheelNear.instanceMatrix.needsUpdate = wheelFar.instanceMatrix.needsUpdate = true; lampMesh.instanceMatrix.needsUpdate = true; if (aoMesh) aoMesh.instanceMatrix.needsUpdate = true;
    if (play) smoke(dt);
    if (lampDirty && lampMesh.instanceColor) { lampMesh.instanceColor.needsUpdate = true; lampDirty = false; }
    const P = SW.player;
    if (P && P.mode === 'car' && P.vehicle && !P.vehicle.removed && SW.state !== 'title' && SW.state !== 'boot') chase(P, P.vehicle, dt, play);
  }

  /* The chase camera. P.camYaw and P.camPitch are kept in player.js's terms (the heading the camera looks along;
     how far it is raised above the pivot) so the on-foot camera carries on from here. */
  function chase(P, v, dt, play) {
    const c = SW.R.camera, s = v.spec, x = v.ix, z = v.iz, C = SW.city;
    if (!cam.on) { cam.on = true; cam.blend = 0; cam.yaw = v.iyaw; cam.dist = TC.carDist; }
    const l = SW.input.look();
    if (play) {
      const sens = TC.sens * (SW.settings.sens || 1);
      if (l.dx || l.dy) { cam.orbY -= l.dx * sens; cam.orbP += l.dy * sens * (SW.settings.invertY ? -1 : 1); cam.hold = TV.camHold; }
      cam.orbP = SW.clamp(cam.orbP, -0.3, 0.9);
      if (cam.orbY > Math.PI) cam.orbY -= Math.PI * 2; else if (cam.orbY < -Math.PI) cam.orbY += Math.PI * 2;
      if (cam.hold > 0) cam.hold -= dt; else { cam.orbY = SW.damp(cam.orbY, 0, TV.camReturn, dt); cam.orbP = SW.damp(cam.orbP, 0, TV.camReturn, dt); }
    }
    // behind the car, turned a little toward where it is really going when it slides
    const sp = Math.sqrt(v.vel.x * v.vel.x + v.vel.z * v.vel.z), fx0 = Math.sin(v.iyaw), fz0 = Math.cos(v.iyaw);
    const vf = v.vel.x * fx0 + v.vel.z * fz0, vl = -v.vel.x * fz0 + v.vel.z * fx0;
    let want = v.iyaw; if (vf > 2 && sp > 4) want -= SW.clamp(Math.atan2(vl, vf), -0.9, 0.9) * TV.camSlip;
    cam.yaw = SW.dampAng(cam.yaw, want, TV.camYawK, dt);
    const frac = SW.sat(sp / s.topSpeed), yaw = cam.yaw + cam.orbY, fk = SW.settings.farCam ? TC.far : 1, cd = TC.carDist * fk, chh = TC.carHeight * fk;
    cam.extra = SW.damp(cam.extra, frac * TV.camSpeedDist + Math.max(0, s.length - 4.3) * 0.7 + Math.max(0, s.height - 1.5) * 1.6, 3, dt);
    const el0 = Math.atan2(chh - TV.camPivotY + Math.max(0, s.height - 1.5) * 0.7, cd);
    const el = SW.clamp(el0 + cam.orbP, TV.camPitchMin, TV.camPitchMax), full = Math.sqrt(cd * cd + (chh - TV.camPivotY) * (chh - TV.camPivotY)) + cam.extra;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), ce = Math.cos(el);
    // never inside a building: cast from the car to where the camera wants to be and stop short
    let dist = full; if (SW.jumps) SW.jumps.open(v, true);
    { const hd = full * ce, t = C.raycast(x, z, x - fx * hd, z - fz * hd); if (t < 1) dist = Math.max(0.4, t * hd - TV.camWallGap) / Math.max(ce, 0.2); }
    cam.dist = dist < cam.dist ? dist : SW.damp(cam.dist, dist, TV.camOutK, dt);
    const hd = cam.dist * ce;
    let cx = x - fx * hd, cz = z - fz * hd, cy = TV.camPivotY + cam.dist * Math.sin(el);
    tp.x = cx; tp.z = cz; if (C.resolveCircle(tp, 0.3)) { cx = tp.x; cz = tp.z; }
    if (SW.jumps) SW.jumps.open(null); cy += v.iup;
    cy += SW.sat(1 - cam.dist / (full * 0.6)) * 1.6;                        // pulled in close: rise and look over the roof
    // look a little ahead, along the direction of travel
    cam.ahead = SW.damp(cam.ahead, frac * TV.camAhead, TV.camAheadK, dt);
    let ax = fx0, az = fz0; if (sp > 3) { ax = v.vel.x / sp; az = v.vel.z / sp; if (vf < 0) { ax = fx0; az = fz0; } }
    cam.lx = SW.damp(cam.lx, ax * cam.ahead, 5, dt); cam.lz = SW.damp(cam.lz, az * cam.ahead, 5, dt);
    // ease in from the on-foot view
    if (cam.blend > 0.002) { cam.blend = SW.damp(cam.blend, 0, TV.camEnterK, dt); cx += (cam.fromX - cx) * cam.blend; cy += (cam.fromY - cy) * cam.blend; cz += (cam.fromZ - cz) * cam.blend; } else cam.blend = 0;
    c.position.set(cx, cy, cz);
    v3a.set(x + cam.lx, TV.camPivotY + 0.25 + Math.max(0, s.height - 1.5) * 0.4 + v.iup, z + cam.lz); c.lookAt(v3a);
    const fov = TC.fov + TC.fovSpeed * frac * frac; cam.fov = SW.damp(cam.fov, fov, TV.camFovK, dt);
    if (Math.abs(c.fov - cam.fov) > 0.02) { c.fov = cam.fov; c.updateProjectionMatrix(); }
    // hand-over values for the on-foot camera
    const dx = x - cx, dz = z - cz, dh = Math.sqrt(dx * dx + dz * dz);
    if (dh > 0.2) P.camYaw = Math.atan2(dx, dz);
    P.camPitch = SW.clamp(Math.asin(SW.clamp((cy - TC.footHeight) / Math.max(1, Math.sqrt(dh * dh + (cy - TC.footHeight) * (cy - TC.footHeight))), -1, 1)), -0.35, 1.1);
    SW.R.follow(x, z);
  }

  function reset() {
    while (list.length) V.remove(list[list.length - 1]);
    rnd = SW.rng(4471); stepNo = 0; enterStamp = -1; lastCrime = -99; hornWas = false; cam.on = false; cam.blend = 0;
    if (stub) {
      const P = SW.player, s = SW.city.start; P.mode = 'foot'; P.vehicle = null; P.pos.set(s.x, 0, s.z); P.yaw = s.yaw; P.camYaw = s.yaw;
      if (!SW.params.has('manual')) {            // alone in a browser: something to drive
        const p = SW.city.places.pier, ids = ['hatch', 'sedan', 'pickup', 'van', 'cruiser'];
        ids.forEach((id, k) => V.spawn(id, p.x + 12 + k * 7, p.z, Math.PI / 2));
        V.enter(V.spawn('coupe', p.x, p.z, Math.PI / 2));
      }
    }
  }

  SW.system({ name: 'vehicles', order: 20, init: init, reset: reset, step: step, frame: frame });
  SW.system({ name: 'wheels', order: 65, frame: rolling });
})();
