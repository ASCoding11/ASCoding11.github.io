/* Slickwater: the player on foot and the third-person camera on foot.
   SW.player is made at load so every file can hold on to it. On foot this file moves the player (camera-relative,
   fixed step, collides with the city and with cars), draws the figure (a blocky low-poly person with walk, run, idle
   and tumble), moves SW.R.camera and gets into cars through SW.vehicles.enter. In a car (mode 'car') vehicle.js owns
   pos, yaw and the camera, and this file only hides the figure.

   Camera angles (shared with vehicle.js so the view does not jump at the handover): camYaw is the heading the camera
   looks along (the camera sits behind the pivot at -fwd(camYaw)); camPitch is how far the camera is raised above the
   pivot, in radians (positive looks down at the player).
   Events out: 'crime' { type: 'carjack' } when a car is taken from an 'ai' driver; 'step' (x, z, running) on each
   footfall; 'player:down' (x, z) when knocked down. SW.player.hurt(amount, fromX, fromZ) for other systems. */
(function () {
  'use strict';
  const SW = window.SW, TP = SW.TUNING.player, TC = SW.TUNING.cam;
  /* This file's own feel numbers (the shared ones are SW.TUNING.player and SW.TUNING.cam in core.js). */
  const TF = SW.TUNING.foot = {
    stop: 1.8,            // x accel when slowing or stopping (quick stops)
    turn: 12,             // 1/s, how fast the body turns toward the direction of travel
    pitchMin: -0.35, pitchMax: 1.1, pitch0: 0.22,   // rad, camera pitch range and the start pitch
    pivotY: 1.55,         // m, the height the camera orbits round (shoulders)
    lookAhead: 1.2,       // m, the camera aims this far ahead of the player
    pivotK: 16,           // 1/s, how fast the camera pivot follows the player
    distK: 5,             // 1/s, how fast the camera slides back out after a wall pulled it in
    wallGap: 0.45,        // m, the camera stays this far short of a wall
    camMinY: 0.35,        // m, lowest the camera goes
    useBlock: 0.4,        // s, 'use' is ignored after any mode change
    hitSpeed: 4,          // m/s the car itself is moving at the player when it knocks them down (running into a still car is only a bump)
    hitDmg: 5.5,          // health points per m/s above hitSpeed - 1
    hitCool: 1.0,         // s between knock-downs
    throwK: 0.55,         // fraction of the closing speed the player is thrown at
    tumbleAir: 0.55, tumbleLie: 1.0, tumbleUp: 0.6,  // s: thrown, lying, getting up
    slideDrag: 3.2,       // 1/s, how fast a thrown player slows on the ground
    regenDelay: 6,        // s without damage before health comes back
    regen: 6,             // health points a second
    strideWalk: 0.72, strideRun: 1.25,   // m travelled per footfall
    autoCam: 1.2          // 1/s, on touch screens the view swings slowly behind a moving player
  };

  const P = SW.player = {
    pos: new THREE.Vector3(SW.city.start.x, 0, SW.city.start.z), yaw: SW.city.start.yaw, vel: new THREE.Vector3(),
    mode: 'foot', vehicle: null, health: TP.health, cash: SW.save.cash | 0,
    camYaw: SW.city.start.yaw, camPitch: TF.pitch0, alive: true, tumbling: false
  };

  // ---- private state
  const prev = new THREE.Vector3(); let prevYaw = P.yaw;
  let lastMode = 'foot', useBlock = 0, lastHurt = -99, hitCool = 0, prompt = null;
  let phase = 0, prevPhase = 0, turnRate = 0, idleT = 0;
  const tum = { on: false, t: 0, total: 0, lift: 0 };
  // camera
  const piv = new THREE.Vector3(), look = new THREE.Vector3(), camP = { x: 0, z: 0 };
  let camDist = TC.footDist, snapCam = true, wasCar = false, lastLook = 0;
  let fig = null; const J = {};     // the figure and its joints

  // ---- the figure: chamfered prisms merged into a few vertex-coloured meshes
  function Geo() { this.p = []; this.c = []; }
  /* An eight-sided prism (a box with its four upright edges cut by ch), centred on cx, cz, from y0 to y1. The top
     may be a different size (tw, td) to taper it. Colour is a palette key. */
  Geo.prototype.box = function (cx, y0, cz, w, d, y1, ch, key, tw, td) {
    const col = SW.lin(SW.PAL[key]), p = this.p, c = this.c;
    tw = tw || w; td = td || d;
    const ring = (W, D, C) => [[-W / 2 + C, -D / 2], [W / 2 - C, -D / 2], [W / 2, -D / 2 + C], [W / 2, D / 2 - C], [W / 2 - C, D / 2], [-W / 2 + C, D / 2], [-W / 2, D / 2 - C], [-W / 2, -D / 2 + C]];
    const chT = ch * Math.min(tw / w, td / d);
    const a = ring(w, d, ch), b = ring(tw, td, chT);
    const v = (r, y) => { p.push(cx + r[0], y, cz + r[1]); c.push(col.r, col.g, col.b); };
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      v(a[i], y0); v(b[j], y1); v(a[j], y0);
      v(a[i], y0); v(b[i], y1); v(b[j], y1);
    }
    for (let i = 1; i < 7; i++) { v(b[0], y1); v(b[i + 1], y1); v(b[i], y1); v(a[0], y0); v(a[i], y0); v(a[i + 1], y0); }
    return this;
  };
  Geo.prototype.mesh = function () {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('surf', new THREE.BufferAttribute(new Uint8Array(this.p.length / 3), 1));    // surface kind 0: no detail (render.js)
    g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, SW.R.vc); m.castShadow = true; m.receiveShadow = false;
    return m;
  };
  SW.FigureGeo = Geo;                                   // actors.js builds its people and things with the same prisms
  const grp = (parent, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); parent.add(o); return o; };

  /* About 1.76 m tall, built facing +Z with the feet on y = 0. Joints: hips (bob), torso (lean), shoulders and
     elbows, hips and knees. Nine meshes, one shared material. */
  function buildFigure() {
    const JK = 'accent', TR = 'clothF', SK = 'skinB', SH = 'tyre', HR = 'ink', SHIRT = 'clothE';
    const root = new THREE.Group(); root.name = 'player';
    const tilt = grp(root, 0, 0, 0);                    // tumble rotation
    const hips = J.hips = grp(tilt, 0, 0.93, 0);        // bobs
    const torso = J.torso = grp(hips, 0, 0, 0);         // leans
    torso.add(new Geo()
      .box(0, -0.08, 0, 0.34, 0.21, 0.06, 0.05, TR)                          // pelvis
      .box(0, 0.04, 0, 0.36, 0.22, 0.5, 0.06, JK, 0.46, 0.24)                // jacket body, wider at the shoulders
      .box(0, 0.5, 0.005, 0.44, 0.22, 0.56, 0.08, JK, 0.34, 0.2)            // shoulder line
      .box(0, 0.5, 0.06, 0.16, 0.1, 0.57, 0.03, SHIRT)                       // collar
      .box(0, 0.55, 0, 0.1, 0.1, 0.62, 0.03, SK)                             // neck
      .box(0, 0.6, 0.005, 0.2, 0.23, 0.84, 0.05, SK, 0.21, 0.23)             // head
      .box(0, 0.76, -0.01, 0.22, 0.25, 0.85, 0.06, HR)                       // hair
      .box(0, 0.64, -0.12, 0.2, 0.04, 0.82, 0.02, HR)                        // back of the hair
      .box(0.05, 0.72, 0.114, 0.035, 0.02, 0.745, 0.008, HR).box(-0.05, 0.72, 0.114, 0.035, 0.02, 0.745, 0.008, HR)   // eyes
      .box(0, 0.68, 0.12, 0.035, 0.03, 0.72, 0.008, SK)                      // nose
      .mesh());
    for (let s = -1; s <= 1; s += 2) {
      const k = s < 0 ? 'R' : 'L';                      // +X is the figure's left (right-hand side of +Z is -X)
      const sh = J['sh' + k] = grp(torso, s * 0.27, 0.47, 0);
      sh.add(new Geo().box(0, -0.29, 0, 0.12, 0.13, 0.02, 0.035, JK, 0.14, 0.15).mesh());
      const el = J['el' + k] = grp(sh, 0, -0.28, 0);
      el.add(new Geo().box(0, -0.22, 0, 0.1, 0.11, 0.0, 0.03, JK).box(0, -0.235, 0, 0.11, 0.12, -0.2, 0.03, SHIRT)
        .box(0, -0.33, 0.005, 0.08, 0.09, -0.235, 0.025, SK).mesh());
      const hp = J['hp' + k] = grp(hips, s * 0.1, -0.04, 0);
      hp.add(new Geo().box(0, -0.45, 0, 0.14, 0.16, 0.04, 0.04, TR, 0.16, 0.18).mesh());
      const kn = J['kn' + k] = grp(hp, 0, -0.44, 0);
      kn.add(new Geo().box(0, -0.37, 0, 0.12, 0.13, 0.02, 0.035, TR, 0.14, 0.15)
        .box(0, -0.45, 0.05, 0.12, 0.27, -0.37, 0.04, SH).box(0, -0.45, 0.05, 0.125, 0.275, -0.435, 0.04, SHIRT).mesh());
    }
    J.tilt = tilt;
    SW.R.scene.add(root);
    return root;
  }

  // ---- helpers
  const speedH = () => Math.sqrt(P.vel.x * P.vel.x + P.vel.z * P.vel.z);
  const canTake = (v) => v && v.driver !== 'player' && !(v.driver === 'patrol');
  const setPrompt = (t) => { if (t === prompt) return; prompt = t; if (SW.hud && SW.hud.prompt) SW.hud.prompt(t); };
  let promptDrive = null;     // the words, translated once at init (no string building in step)

  function knockDown(dirX, dirZ, sp) {
    const l = Math.sqrt(dirX * dirX + dirZ * dirZ) || 1; dirX /= l; dirZ /= l;
    tum.on = true; tum.t = 0; tum.lift = SW.clamp(sp * 0.06, 0.2, 0.9); P.tumbling = true;
    P.vel.x = dirX * sp * TF.throwK; P.vel.z = dirZ * sp * TF.throwK;
    P.yaw = SW.yawTo(-dirX, -dirZ);                     // face the hit, fall backward away from it
    prevYaw = P.yaw;
    SW.emit('player:down', P.pos.x, P.pos.z);
  }
  /* Put the player somewhere at once, on foot (jobs played again, being caught). The camera and the city go along. */
  P.place = (x, z, yaw) => {
    if (P.mode === 'car') { const v = P.vehicle; if (v) { v.vel.set(0, 0, 0); if (SW.vehicles && SW.vehicles.exit) { try { SW.vehicles.exit(); } catch (e) {} } if (v.driver === 'player') v.driver = null; } P.mode = 'foot'; P.vehicle = null; }
    lastMode = 'foot'; clearTumble(); placeAt(x, z, yaw || 0); useBlock = TF.useBlock;
    if (SW.stream && SW.stream.prime) SW.stream.prime(x, z);
  };
  /* Carry a mesh in both hands (null to stop). It is only looks: the job that asked keeps track of the thing itself. */
  let held = null;
  P.hold = (mesh) => {
    if (held && held.parent) held.parent.remove(held);
    held = mesh || null; P.holding = !!held;
    if (held && J.torso) { held.position.set(0, 0.12, 0.36); held.rotation.set(0, 0, 0); J.torso.add(held); }
  };
  /* Other systems hurt the player through this. A hard hit (20+) from a known point knocks the player down. */
  P.hurt = (amount, fromX, fromZ) => {
    if (!P.alive || !(amount > 0)) return;
    P.health = Math.max(0, P.health - amount); lastHurt = SW.time;
    if (P.mode === 'foot' && fromX !== undefined && fromZ !== undefined && amount >= 20 && !tum.on)
      knockDown(P.pos.x - fromX, P.pos.z - fromZ, SW.clamp(amount * 0.3, 4, 14));
    if (P.health <= 0) { P.alive = false; if (SW.game && SW.game.end) SW.game.end('down'); }
  };

  /* Push the player out of every vehicle (an oriented box from pos, yaw, length, width) and test for being hit. */
  function vehicles(dt) {
    const L = SW.vehicles && SW.vehicles.list; if (!L) return;
    const r = TP.radius;
    for (let i = 0; i < L.length; i++) {
      const v = L[i]; if (!v || !v.pos || v === P.vehicle) continue;
      const hl = (v.length || (v.radius || 2) * 2) / 2, hw = (v.width || (v.radius || 1) * 2) / 2;
      const dx = P.pos.x - v.pos.x, dz = P.pos.z - v.pos.z, reach = hl + hw + r;
      if (dx * dx + dz * dz > reach * reach) continue;
      const s = Math.sin(v.yaw || 0), c = Math.cos(v.yaw || 0);
      const f = dx * s + dz * c, rt = -dx * c + dz * s;          // local forward and right
      const cf = SW.clamp(f, -hl, hl), cr = SW.clamp(rt, -hw, hw);
      let nf = f - cf, nr = rt - cr, d2 = nf * nf + nr * nr, dep;
      if (d2 > 1e-8) { if (d2 >= r * r) continue; const d = Math.sqrt(d2); nf /= d; nr /= d; dep = r - d; }
      else { const ef = hl - Math.abs(f), er = hw - Math.abs(rt);
        if (ef < er) { nf = Math.sign(f) || 1; nr = 0; dep = ef + r; } else { nr = Math.sign(rt) || 1; nf = 0; dep = er + r; } }
      const nx = nf * s - nr * c, nz = nf * c + nr * s;          // back to world
      P.pos.x += nx * dep; P.pos.z += nz * dep;
      // the car's own velocity toward the player
      let vx = v.vel ? v.vel.x : 0, vz = v.vel ? v.vel.z : 0;
      if (!v.vel || (vx === 0 && vz === 0 && v.speed)) { vx = s * (v.speed || 0); vz = c * (v.speed || 0); }
      const rel = vx * nx + vz * nz;
      if (rel > TF.hitSpeed && hitCool <= 0 && !tum.on && P.alive) {
        hitCool = TF.hitCool;
        const dmg = (rel - TF.hitSpeed + 1) * TF.hitDmg;
        const tx = nx * 0.7 + (vx / (Math.abs(rel) + 1e-6)) * 0.3, tz = nz * 0.7 + (vz / (Math.abs(rel) + 1e-6)) * 0.3;
        knockDown(tx, tz, rel);
        P.health = Math.max(0, P.health - dmg); lastHurt = SW.time;
        if (P.health <= 0) { P.alive = false; if (SW.game && SW.game.end) SW.game.end('down'); }
      } else {
        const vn = P.vel.x * nx + P.vel.z * nz; if (vn < 0) { P.vel.x -= vn * nx; P.vel.z -= vn * nz; }   // stop walking into it
      }
    }
  }

  function placeAt(x, z, yaw) {
    P.pos.set(x, 0, z); P.yaw = yaw; P.vel.set(0, 0, 0); prev.copy(P.pos); prevYaw = yaw;
    P.camYaw = yaw; P.camPitch = TF.pitch0; snapCam = true;
  }
  function clearTumble() { tum.on = false; tum.t = 0; P.tumbling = false; hitCool = 0; }

  function init() {
    fig = buildFigure(); P.rig = J;      // the joints, for locker.js
    promptDrive = SW.touch ? SW.T('Tap DRIVE') : SW.T('Press E to drive');
    SW.on('player:enter', () => { useBlock = TF.useBlock; });
    SW.on('player:exit', () => { useBlock = TF.useBlock; });
    SW.on('cash', (amount, total) => { if (typeof total === 'number') P.cash = total; });
    SW.on('respawn', (why) => {
      P.health = TP.health; P.alive = true; clearTumble(); lastHurt = -99;
      if (why === 'down') {
        if (P.mode === 'car' && SW.vehicles && SW.vehicles.exit) { try { SW.vehicles.exit(); } catch (e) {} }
        P.mode = 'foot'; P.vehicle = null; lastMode = 'foot';
        const s = SW.city.start; placeAt(s.x, s.z, s.yaw);
        if (SW.stream && SW.stream.prime) SW.stream.prime(s.x, s.z);
      }
      useBlock = TF.useBlock;
    });
  }
  function reset() {
    const s = SW.city.start;
    P.mode = 'foot'; P.vehicle = null; lastMode = 'foot'; P.health = TP.health; P.alive = true; P.cash = SW.save.cash | 0;
    clearTumble(); lastHurt = -99; useBlock = 0; phase = prevPhase = 0; camDist = TC.footDist; wasCar = false;
    placeAt(s.x, s.z, s.yaw); setPrompt(null);
    if (SW.stream && SW.stream.prime) SW.stream.prime(s.x, s.z);
  }

  function step(dt) {
    const startMode = P.mode;
    if (SW.input.pressed('camera')) { SW.settings.farCam = !SW.settings.farCam; SW.store(); SW.emit('settings', 'farCam', SW.settings.farCam); }      // C: the near or the far camera, on foot and in cars
    if (startMode !== lastMode) { lastMode = startMode; useBlock = TF.useBlock; }
    if (useBlock > 0) useBlock -= dt;
    if (hitCool > 0) hitCool -= dt;
    // health comes back slowly
    if (P.alive && P.health < TP.health && SW.time - lastHurt > TF.regenDelay) P.health = Math.min(TP.health, P.health + TF.regen * dt);
    if (startMode !== 'foot') { prev.copy(P.pos); prevYaw = P.yaw; prevPhase = phase; setPrompt(null); return; }

    prev.copy(P.pos); prevYaw = P.yaw; prevPhase = phase;
    const I = SW.input;
    let tx = 0, tz = 0, running = false;
    if (tum.on) {
      tum.t += dt;
      const k = Math.exp(-(tum.t < TF.tumbleAir ? 0.6 : TF.slideDrag * 2) * dt);
      P.vel.x *= k; P.vel.z *= k;
      if (tum.t >= TF.tumbleAir + TF.tumbleLie + TF.tumbleUp) clearTumble();
    } else {
      // camera-relative wish direction
      let ax = I.axis('moveX'), az = I.axis('moveZ');
      const m = Math.sqrt(ax * ax + az * az); if (m > 1) { ax /= m; az /= m; }
      running = I.held('sprint');
      const sp = running ? TP.run : TP.walk, fx = Math.sin(P.camYaw), fz = Math.cos(P.camYaw);
      tx = (fx * az - fz * ax) * sp; tz = (fz * az + fx * ax) * sp;
      // accelerate toward it; slowing down is quicker
      const dx = tx - P.vel.x, dz = tz - P.vel.z, dl = Math.sqrt(dx * dx + dz * dz);
      const slowing = tx * tx + tz * tz < P.vel.x * P.vel.x + P.vel.z * P.vel.z || (tx * P.vel.x + tz * P.vel.z) < 0;
      const mx = TP.accel * (slowing ? TF.stop : 1) * dt;
      if (dl <= mx) { P.vel.x = tx; P.vel.z = tz; } else { P.vel.x += dx / dl * mx; P.vel.z += dz / dl * mx; }
    }
    P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt;
    vehicles(dt);
    // the city and the world edge (twice, for corners)
    for (let k = 0; k < 2; k++) { const h = SW.city.resolveCircle(P.pos, TP.radius); if (!h) break;
      const vn = P.vel.x * h.nx + P.vel.z * h.nz; if (vn < 0) { P.vel.x -= vn * h.nx; P.vel.z -= vn * h.nz; } }
    if (!(P.pos.x === P.pos.x) || !(P.pos.z === P.pos.z)) { P.pos.copy(prev); P.vel.set(0, 0, 0); }   // never NaN
    // the body turns toward travel; turn rate for leaning
    const sp = speedH();
    const y0 = P.yaw;
    if (!tum.on && sp > 0.3) P.yaw = SW.dampAng(P.yaw, SW.yawTo(P.vel.x, P.vel.z), TF.turn, dt);
    turnRate = SW.damp(turnRate, SW.angDiff(y0, P.yaw) / dt, 10, dt);
    // stride and footfalls
    if (!tum.on && sp > 0.15) {
      const rk = SW.sat((sp - TP.walk) / (TP.run - TP.walk)), stride = SW.lerp(TF.strideWalk, TF.strideRun, rk);
      const before = Math.floor(phase / Math.PI);
      phase += sp * dt / stride * Math.PI;
      if (Math.floor(phase / Math.PI) !== before) SW.emit('step', P.pos.x, P.pos.z, rk > 0.5);
      if (phase > 1e4) { phase -= 2 * Math.PI * 1000; prevPhase -= 2 * Math.PI * 1000; }
    }
    // getting into a car
    let near = null;
    if (SW.vehicles && SW.vehicles.nearest && !tum.on && P.alive) {
      near = SW.vehicles.nearest(P.pos.x, P.pos.z, TP.useRange);
      if (!canTake(near)) near = null;
    }
    setPrompt(near ? promptDrive : null);
    if (near && useBlock <= 0 && I.pressed('use') && SW.vehicles.enter) {
      const hadAI = near.driver === 'ai', x = P.pos.x, z = P.pos.z;
      SW.vehicles.enter(near);
      useBlock = TF.useBlock;
      if (hadAI) SW.emit('crime', { type: 'carjack', x: x, z: z, severity: 1 });
      if (P.mode !== 'foot') setPrompt(null);
    }
  }

  // ---- drawing: pose the figure and move the camera
  function pose(dt, alpha) {
    const ph = SW.lerp(prevPhase, phase, alpha), sp = speedH();
    const wk = SW.sat(sp / TP.walk), rk = SW.sat((sp - TP.walk) / (TP.run - TP.walk));
    idleT += dt;
    const s = Math.sin(ph), c = Math.cos(ph);
    const legA = wk * SW.lerp(0.45, 0.85, rk), armA = wk * SW.lerp(0.4, 0.95, rk);
    J.hpL.rotation.set(-legA * s, 0, 0); J.hpR.rotation.set(legA * s, 0, 0);
    const kA = wk * SW.lerp(0.55, 1.1, rk);
    J.knL.rotation.x = 0.04 + kA * Math.max(0, -c) * 1 + rk * 0.2;
    J.knR.rotation.x = 0.04 + kA * Math.max(0, c) * 1 + rk * 0.2;
    const breathe = Math.sin(idleT * 1.9) * 0.012 * (1 - wk);
    J.shL.rotation.set(armA * s, 0, 0.06 + breathe * 2); J.shR.rotation.set(-armA * s, 0, -0.06 - breathe * 2);
    const elb = -(0.18 + wk * 0.15 + rk * 1.0);
    J.elL.rotation.set(elb, 0, 0); J.elR.rotation.set(elb, 0, 0);
    J.hips.position.y = 0.93 - wk * SW.lerp(0.035, 0.07, rk) * (1 - Math.abs(c)) + rk * -0.03 + breathe;
    J.torso.rotation.set(wk * SW.lerp(0.05, 0.2, rk) + breathe, wk * 0.12 * s * SW.lerp(0.5, 1, rk), 0);
    J.tilt.rotation.set(0, 0, SW.clamp(-turnRate * 0.04 * wk, -0.22, 0.22)); J.tilt.position.y = 0;
    if (held) { J.shL.rotation.set(-0.75, 0, -0.12); J.shR.rotation.set(-0.75, 0, 0.12); J.elL.rotation.x = J.elR.rotation.x = -0.75; }
    if (tum.on) poseTumble();
  }
  function poseTumble() {
    const t = tum.t, A = TF.tumbleAir, Lt = TF.tumbleLie, U = TF.tumbleUp;
    let ang, lift, spread;
    if (t < A) { const u = t / A; ang = Math.PI / 2 * Math.min(1, u * 1.25); lift = 4 * u * (1 - u) * tum.lift + 0.14 * u; spread = u; }
    else if (t < A + Lt) { ang = Math.PI / 2; lift = 0.14; spread = 1; }
    else { const u = SW.sat((t - A - Lt) / U), e = u * u * (3 - 2 * u); ang = Math.PI / 2 * (1 - e); lift = 0.14 * (1 - e); spread = 1 - e; }
    J.tilt.rotation.set(-ang, 0, 0); J.tilt.position.y = lift;
    J.tilt.position.z = 0;
    J.shL.rotation.set(0.15 * spread, 0, 0.06 + 1.1 * spread); J.shR.rotation.set(0.15 * spread, 0, -0.06 - 1.1 * spread);
    J.elL.rotation.x = J.elR.rotation.x = -0.2 - 0.25 * spread;
    J.hpL.rotation.set(-0.25 * spread, 0, 0.18 * spread); J.hpR.rotation.set(0.1 * spread, 0, -0.18 * spread);
    J.knL.rotation.x = 0.5 * spread; J.knR.rotation.x = 0.15 * spread;
    J.torso.rotation.set(0, 0, 0); J.hips.position.y = 0.93;
  }

  /* The fraction 0..1 along the ground segment where it first enters a car (box grown by a small margin) that is
     taller than the camera end of the segment (y1), or 1. Keeps the on-foot camera out of car bodies the way raycast keeps it out of
     buildings. */
  function rayCars(x0, z0, x1, z1, y0, y1) {
    const L = SW.vehicles && SW.vehicles.list; if (!L) return 1;
    let best = 1; const m = 0.3;
    for (let i = 0; i < L.length; i++) {
      const v = L[i]; if (!v || !v.pos || v === P.vehicle) continue;
      const hl = (v.length || 4.4) / 2 + m, hw = (v.width || 1.8) / 2 + m, ht = (v.spec && v.spec.height || 1.6) + m;
      const ox = x0 - v.pos.x, oz = z0 - v.pos.z; if (ox * ox + oz * oz > 400) continue;
      const s = Math.sin(v.yaw || 0), c = Math.cos(v.yaw || 0), dx = x1 - x0, dz = z1 - z0;
      const of = ox * s + oz * c, or = -ox * c + oz * s, df = dx * s + dz * c, dr = -dx * c + dz * s;
      let t0 = 0, t1 = best;
      if (Math.abs(df) < 1e-9) { if (of < -hl || of > hl) continue; } else { let a = (-hl - of) / df, b = (hl - of) / df; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) continue; }
      if (Math.abs(dr) < 1e-9) { if (or < -hw || or > hw) continue; } else { let a = (-hw - or) / dr, b = (hw - or) / dr; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) continue; }
      // a camera above the roof may look over the car (the car only hides part of the view)
      if (y1 > ht) continue;
      if (t0 < best) best = t0;
    }
    return best;
  }

  function frame(dt, alpha) {
    if (!fig) return;
    const foot = P.mode === 'foot';
    fig.visible = foot;
    if (!foot) { wasCar = true; return; }
    // knocked out: finish falling, then lie still
    if (SW.state === 'down') {
      if (!tum.on) { tum.on = true; tum.t = 0; tum.lift = 0.2; }
      tum.t = Math.min(tum.t + dt, TF.tumbleAir + TF.tumbleLie * 0.5); P.vel.set(0, 0, 0); prev.copy(P.pos);
    }
    const ix = SW.lerp(prev.x, P.pos.x, alpha), iz = SW.lerp(prev.z, P.pos.z, alpha);
    fig.position.set(ix, 0, iz);
    fig.rotation.y = prevYaw + SW.angDiff(prevYaw, P.yaw) * alpha;
    pose(dt, alpha);
    if (SW.state === 'title' || SW.state === 'boot') return;

    // look (mouse or touch drag)
    const l = SW.input.look();
    if (SW.state === 'play') {
      const sens = TC.sens * (SW.settings.sens || 1);
      if (l.dx || l.dy) lastLook = SW.time;
      P.camYaw -= l.dx * sens;
      P.camPitch = SW.clamp(P.camPitch + l.dy * sens * (SW.settings.invertY ? -1 : 1), TF.pitchMin, TF.pitchMax);
      if (SW.touch && SW.time - lastLook > 1.5 && speedH() > 1 && !tum.on) P.camYaw = SW.dampAng(P.camYaw, P.yaw, TF.autoCam, dt);
      if (P.camYaw > Math.PI * 4 || P.camYaw < -Math.PI * 4) P.camYaw = Math.atan2(Math.sin(P.camYaw), Math.cos(P.camYaw));
    }
    const cam = SW.R.camera;
    // pivot follows; after a car or a respawn start where the camera is so nothing jumps
    if (snapCam) { piv.set(ix, TF.pivotY, iz); camDist = TC.footDist; snapCam = false; }
    else if (wasCar) { piv.set(ix, TF.pivotY, iz); camDist = SW.clamp(cam.position.distanceTo(piv), 1, TC.carDist); }
    else { piv.x = SW.damp(piv.x, ix, TF.pivotK, dt); piv.z = SW.damp(piv.z, iz, TF.pivotK, dt); piv.y = TF.pivotY; }
    wasCar = false;
    const cp = Math.cos(P.camPitch), spch = Math.sin(P.camPitch), fx = Math.sin(P.camYaw), fz = Math.cos(P.camYaw);
    // where the full distance would put the camera, and how much of that is clear of buildings (seen from the player)
    let want = TC.footDist * (SW.settings.farCam ? TC.far : 1);
    {
      const hd = want * cp, cx = piv.x - fx * hd, cz = piv.z - fz * hd, len = Math.sqrt((cx - ix) * (cx - ix) + (cz - iz) * (cz - iz));
      if (len > 1e-4) { const t = Math.min(SW.city.raycast(ix, iz, cx, cz), rayCars(ix, iz, cx, cz, TF.pivotY, TC.footHeight + want * spch));
        if (t < 1) want = Math.max(0.05, (t * len - TF.wallGap)) / Math.max(cp, 0.2); }
    }
    camDist = want < camDist ? want : SW.damp(camDist, want, TF.distK, dt);
    const hd = camDist * cp;
    let cx = piv.x - fx * hd, cz = piv.z - fz * hd, cy = TF.pivotY + (TC.footHeight - TF.pivotY) + camDist * spch;
    // final guard: never inside a building, whatever the pivot lag did
    {
      const len = Math.sqrt((cx - ix) * (cx - ix) + (cz - iz) * (cz - iz));
      if (len > 1e-4) { const t = Math.min(SW.city.raycast(ix, iz, cx, cz), rayCars(ix, iz, cx, cz, TF.pivotY, cy)); if (t < 1) { const k = Math.max(0, t * len - TF.wallGap) / len; cx = ix + (cx - ix) * k; cz = iz + (cz - iz) * k; } }
      camP.x = cx; camP.z = cz; SW.city.resolveCircle(camP, 0.2); cx = camP.x; cz = camP.z;
    }
    // pulled right in against a wall: rise a little so the head does not fill the view
    const close = SW.sat(1 - Math.sqrt((cx - ix) * (cx - ix) + (cz - iz) * (cz - iz)) / 1.2);
    cy = Math.max(TF.camMinY, cy + close * 0.5);
    cam.position.set(cx, cy, cz);
    look.set(piv.x + fx * TF.lookAhead, TF.pivotY - 0.1 + close * 0.2, piv.z + fz * TF.lookAhead);
    cam.lookAt(look);
    if (cam.fov !== TC.fov) { cam.fov = TC.fov; cam.updateProjectionMatrix(); }
    SW.R.follow(ix, iz);
  }

  SW.system({ name: 'player', order: 10, init: init, reset: reset, step: step, frame: frame });
})();
