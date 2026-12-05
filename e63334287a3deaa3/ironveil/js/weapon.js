/* Midnight Ops: the weapons. Two guns, one in the hands and one slung: 1 and 2 pick, Q or the mouse wheel swaps (on
   a touch screen, tap the ammunition count).
   - M1A1 Thompson: 30 rounds, about 700 a minute, 26 damage a round (three quarters of that past 60 m), wide from
     the hip;
   - M1 rifle: 8 rounds, one shot a press, 70 damage at any range, tight when aimed, kicks hard; after the last
     round its empty clip springs out with a ping.
   A headshot always kills; hits are instant. A gun's motion is a handful of damped springs kicked by impulses
   (recoil, look sway, landing), plus a walk bob tied to the player's stride. Reloads are hand-written keyframes for
   the left hand and the magazine or clip; their sounds fire at set times in the same timeline. To add a gun: an
   entry in GUNS and a model from gunmodel.js with the same parts (root, gun, bolt, mag, trigger, lhand, rhand and
   the muzzle, eject, sight and magWell points). */
(function () {
  'use strict';
  const MO = window.MO, W = MO.weapon = { reloading: false, nades: 2, inspT: 0, spread: 0.03, flashOnGun: 0.3 };      // flashOnGun: fx.js F.forGun
  const GUNS = [
    { name: 'M1A1 THOMPSON', mag: 30, reserve: 150, cap: 210, rpm: 700, auto: true, dmg: 26, far: 0.75, hip: 0.028, ads: 0.0045, heatHip: 0.024, heatAds: 0.009, heat: 0.16, kick: 1, pitch: 1, rEmpty: 2.72, rFull: 2.1, pouch: 20,
      pose: { p: [0.1, -0.065, -0.30], r: [0, 0.1, -0.05] } },      // held higher and closer, a little turned in, so the gun and hands fill the lower right (until December 2026: p [0.105, -0.082, -0.37], r [0.05, 0.07, -0.10])
    { name: 'M1 RIFLE', mag: 8, reserve: 48, cap: 96, rpm: 300, auto: false, dmg: 85, far: 1, hip: 0.02, ads: 0.0012, heatHip: 0.03, heatAds: 0.004, heat: 0.3, kick: 2.2, pitch: 0.76, rEmpty: 2.45, rFull: 2.45, pouch: 8, clip: true,
      pose: { p: [0.1, -0.064, -0.25], r: [0, 0.1, -0.05] } }      // (until December 2026: p [0.108, -0.09, -0.3], r [0.05, 0.07, -0.10])
  ];
  const RANGE = 300, ST = GUNS.map(() => ({ ammo: 0, reserve: 0, M: null, lBase: null, magBase: null }));
  let cur = 0, G = GUNS[0], S = ST[0], M, root, swT = 0, swTo = 0, wasFire = false, sinceShot = 9;
  let meleeT = 0, meleeCool = 0, shotI = 0;
  /* sideways recoil follows the same path every burst, so it can be learned: straight up for a round, off to one side,
     back across, and round again (a new burst starts 0.35 s after the last round). Only a little of it is chance. */
  const PAT = [0, 0.15, 0.45, 0.7, 0.6, 0.25, -0.2, -0.6, -0.8, -0.55, -0.1, 0.4, 0.75, 0.6];
  (MO.TUNE = MO.TUNE || {}).guns = GUNS;
  let flash, flashMat, cool = 0, rT = 0, rDur = 0, rEmpty = false, rStage = 0, flashT = 0, boltZ = 0, trig = 0, heat = 0, dryT = 0;
  const sp = { kz: MO.spring(260, 22), kp: MO.spring(200, 18), ky: MO.spring(160, 16), kr: MO.spring(140, 14), sx: MO.spring(90, 14), sy: MO.spring(90, 14), dy: MO.spring(120, 14) };
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), hit = {};
  // what the rest of the game reads (ammunition, magazine size, name) belongs to the gun in the hands
  Object.defineProperties(W, { ammo: { get: () => S.ammo, set: (n) => { S.ammo = n; } }, reserve: { get: () => S.reserve, set: (n) => { S.reserve = n; } },
    mag: { get: () => G.mag }, name: { get: () => G.name }, slot: { get: () => cur }, other: { get: () => GUNS[1 - cur].name } });

  function fallback() {      // if a detailed model failed to build: a plain stand-in so the game still plays
    const root = new THREE.Group(), b = new MO.Builder();
    b.box('steel_blue', 0.045, 0.06, 0.34, 0, 0, -0.05, { ch: 0.006 }); b.cyl('steel_blue', 0.011, 0.011, 0.27, 0, 0.005, -0.35, { rx: Math.PI / 2, seg: 8 });
    b.box('walnut', 0.04, 0.045, 0.2, 0, -0.035, -0.3, { ch: 0.01 }); b.box('walnut', 0.04, 0.11, 0.05, 0, -0.08, 0.06, { ch: 0.01, rx: 0.3 }); b.box('walnut', 0.04, 0.1, 0.3, 0, -0.03, 0.3, { ch: 0.012, rx: -0.12 });
    const gun = new THREE.Group(); root.add(gun); b.build(gun, { layer: 1, cast: false, receive: false, ao: false });
    const mag = new THREE.Group(), mb = new MO.Builder(); mb.box('steel_dark', 0.028, 0.2, 0.04, 0, -0.1, 0, { ch: 0.004 }); mb.build(mag, { layer: 1, cast: false, receive: false, ao: false }); mag.position.set(0, -0.03, -0.1); gun.add(mag);
    const g = () => new THREE.Group(), bolt = g(), trigger = g(), rhand = g(), lhand = g(); gun.add(bolt); gun.add(trigger); root.add(rhand); root.add(lhand);
    return { root: root, gun: gun, bolt: bolt, mag: mag, trigger: trigger, rhand: rhand, lhand: lhand, muzzle: new THREE.Vector3(0, 0.005, -0.49), eject: new THREE.Vector3(0.03, 0.02, -0.02), sight: new THREE.Vector3(0, 0.05, 0.08), magWell: new THREE.Vector3(0, -0.03, -0.1) };
  }
  /* take gun i into the hands (the model, its numbers, the muzzle flash) */
  function use(i) {
    if (root) root.visible = false;
    cur = i; G = GUNS[i]; S = ST[i]; M = S.M; root = M.root; W.model = M;
    if (flash) { root.add(flash); flash.position.copy(M.muzzle); flash.position.z -= 0.03; }
  }
  W.init = () => {
    const make = [() => MO.gunModel.build(), () => MO.gunModel.buildRifle()];
    for (let i = 0; i < GUNS.length; i++) { let m; try { m = MO.gunModel ? make[i]() : fallback(); } catch (e) { MO.errors.push('gun ' + e.message); m = fallback(); }
      ST[i].M = m; m.root.visible = false; MO.R.camera.add(m.root); ST[i].lBase = m.lhand.position.clone(); ST[i].magBase = m.mag.position.clone(); }
    // a faint fill that only the gun's camera sees, so the hands and receiver keep their form in the dark
    const fill = new THREE.PointLight(new THREE.Color(0.78, 0.8, 0.88), 1.25, 3, 1.2); fill.position.set(-0.25, 0.3, 0.15); fill.layers.set(1); MO.R.camera.add(fill);
    // muzzle flash: crossed quads with a star drawn in the shader, a new seed every shot
    flashMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uSeed: { value: 0 }, uA: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `precision highp float; varying vec2 vUv; uniform float uSeed, uA;
        void main(){ vec2 q = vUv - 0.5; float d = length(q) * 2.0, an = atan(q.y, q.x);
          float star = pow(abs(sin(an * 2.5 + uSeed * 6.0)), 3.0) * 0.6 + pow(abs(sin(an * 3.5 + uSeed * 17.0)), 6.0) * 0.5;
          float a = pow(max(0.0, 1.0 - d), 1.4) * (0.35 + star) + pow(max(0.0, 1.0 - d * 2.4), 2.0) * 2.5;
          gl_FragColor = vec4(vec3(5.0, 2.9, 1.0) * a * uA, 1.0); }` });
    flash = new THREE.Group(); const fg = new THREE.PlaneGeometry(0.3, 0.3);
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(fg, flashMat); m.layers.set(1); m.renderOrder = 30; m.frustumCulled = false; if (i === 1) { m.rotation.y = Math.PI / 2; m.scale.set(1.5, 0.6, 1); m.position.z = -0.1; } if (i === 2) { m.rotation.x = Math.PI / 2; m.scale.set(0.6, 1.5, 1); m.position.z = -0.1; } flash.add(m); }
    flash.visible = false;
    use(0); W.reset();
  };
  W.reset = () => {
    W.nades = 2; W.inspT = 0; meleeT = 0; meleeCool = 0; W.reloading = false; cool = 0; rT = 0; heat = 0; swT = 0; wasFire = false;
    ST.forEach((s, i) => { s.ammo = GUNS[i].mag; s.reserve = GUNS[i].reserve; if (s.M) { s.M.mag.position.copy(s.magBase); s.M.mag.rotation.set(0, 0, 0); s.M.mag.visible = true; s.M.lhand.position.copy(s.lBase); s.M.root.visible = false; } });
    if (ST[0].M) use(0);
  };
  /* a pouch from the fallen: rounds for both guns */
  W.addAmmo = () => { ST.forEach((s, i) => { s.reserve = Math.min(GUNS[i].cap, s.reserve + GUNS[i].pouch); }); };
  W.needsAmmo = () => ST.some((s, i) => s.reserve < GUNS[i].cap);
  /* a supply point: both guns back to what you set out with, and two grenades; false if nothing was short */
  W.restock = () => { let did = false; ST.forEach((s, i) => { if (s.reserve < GUNS[i].reserve) { s.reserve = GUNS[i].reserve; did = true; } }); if (W.nades < 2) { W.nades = 2; did = true; } return did; };
  W.startReload = () => { if (W.reloading || swT > 0 || S.ammo >= G.mag || S.reserve <= 0) return; W.reloading = true; rEmpty = S.ammo === 0; rDur = rEmpty ? G.rEmpty : G.rFull; rT = 0; rStage = 0; };
  /* swap to gun i: the one in the hands goes down, the other comes up */
  W.swap = (i) => { if (i === cur || i < 0 || i >= GUNS.length || swT > 0 || !MO.player.alive) return; W.reloading = false; W.inspT = 0; swTo = i; swT = 0.56; MO.audio && MO.audio.play('cloth', { vol: 0.8 }); };

  function fire() {
    const P = MO.player, cam = MO.R.camera, A = MO.audio;
    if (sinceShot > 0.35) shotI = 0; const pat = shotI < PAT.length ? PAT[shotI] : PAT[4 + (shotI - 4) % (PAT.length - 4)]; shotI++;      // where in the burst this round is
    S.ammo--; P.shots++; cool += 60 / G.rpm; heat = Math.min(1, heat + G.heat); sinceShot = 0;
    // where the round goes: a cone that opens when moving and with sustained fire, and closes when aiming and crouched
    const spread = (MO.lerp(G.hip, G.ads, P.aimK) + MO.sat(P.speed / 6) * 0.02 * (1 - 0.6 * P.aimK) + heat * MO.lerp(G.heatHip, G.heatAds, P.aimK)) * (P.crouchK > 0.5 ? 0.75 : 1) * (P.grounded ? 1 : 2.2);
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * spread;
    cam.getWorldDirection(v1); v2.set(0, 1, 0).applyQuaternion(cam.quaternion); v3.crossVectors(v1, v2);
    v1.addScaledVector(v3, Math.cos(a) * r).addScaledVector(v2, Math.sin(a) * r).normalize();
    const ox = cam.position.x, oy = cam.position.y, oz = cam.position.z;
    let d = RANGE, tag = null; const wh = MO.phys.ray(ox, oy, oz, v1.x, v1.y, v1.z, RANGE, hit, true); if (wh) d = hit.t;
    const eh = MO.enemies.rayHit(ox, oy, oz, v1.x, v1.y, v1.z, d);
    root.updateWorldMatrix(true, false); v2.copy(M.muzzle).applyMatrix4(root.matrixWorld);       // the muzzle in the world, for the tracer and the light
    const ex = eh ? ox + v1.x * eh.t : ox + v1.x * d, ey = eh ? oy + v1.y * eh.t : oy + v1.y * d, ez = eh ? oz + v1.z * eh.t : oz + v1.z * d;
    MO.fx.tracer(v2.x, v2.y, v2.z, ex, ey, ez, true);
    if (eh) { P.hits++; const dmg = eh.head ? 999 : G.dmg * (eh.t > 60 ? G.far : 1);     // a headshot always kills
      MO.fx.impact(ex, ey, ez, -v1.x, 0.2, -v1.z, 'flesh'); A && A.play('hit_flesh', { x: ex, y: ey, z: ez, vol: 0.8 });
      const F = MO.TUNE.enemy.fall, killed = eh.e.hit(dmg, eh.head, v1.x, v1.z, false, { x: ex, y: ey, z: ez, dy: v1.y, f: F.base + G.dmg * F.perDmg }); MO.emit('hit', eh.head, killed); }      // (where it landed and how hard: the fall goes by it)
    else if (wh) { tag = hit.box ? hit.box.tag : MO.ground.at(hit.x, hit.z).kind;
      MO.fx.impact(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, tag);
      const sn = tag === 'puddle' ? 'hit_water' : tag === 'metal' ? 'hit_metal' : tag === 'wood' ? 'hit_wood' : (tag === 'stone' ? 'hit_stone' : 'hit_dirt');
      A && A.play(sn, { x: hit.x, y: hit.y, z: hit.z, vol: 0.7 }); if (tag === 'stone' || tag === 'metal') { if (Math.random() < 0.18) A && A.play('ricochet', { x: hit.x, y: hit.y, z: hit.z, vol: 0.5 }); } }
    // feel: sound, flash, light, brass, recoil
    A && A.play('shot', { vol: 1, pitch: G.pitch });
    flashT = 0.05; flashMat.uniforms.uSeed.value = Math.random(); flash.rotation.z = Math.random() * 6.28; flash.scale.setScalar((0.75 + Math.random() * 0.6) * (G.clip ? 1.25 : 1));
    MO.fx.light(v2.x, v2.y, v2.z, [1, 0.62, 0.28], 9, 16, 0.07, W.flashOnGun); MO.R.mFinal.uniforms.uFlash.value = 0.012;      // (the gun and hands get only W.flashOnGun of it)
    MO.fx.muzzleSmoke(v2.x, v2.y, v2.z, v1.x, v1.y, v1.z);
    v3.copy(M.eject).applyMatrix4(root.matrixWorld); const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    MO.fx.shell(v3.x, v3.y, v3.z, rx * (1.6 + Math.random()) + P.vel.x, 1.4 + Math.random() * 0.8, rz * (1.6 + Math.random()) + P.vel.z);
    if (G.clip && S.ammo === 0) { A && A.play('ping', { vol: 0.9 }); MO.fx.shell(v3.x, v3.y, v3.z, rx * 0.6 + P.vel.x, 2.6, rz * 0.6 + P.vel.z); }      // the empty clip goes with the last case
    const k = MO.lerp(1, 0.62, P.aimK) * (P.crouchK > 0.5 ? 0.85 : 1) * G.kick;
    sp.kz.v += 1.5 * k; sp.kp.v += 1.1 * k; sp.ky.v += (Math.random() - 0.5) * 1.3 * k; sp.kr.v += (Math.random() - 0.5) * 1.6 * k;
    P.kickP += 0.0085 * k * (1 + heat * 0.6); P.kickY += (pat * 0.0036 + (Math.random() - 0.5) * 0.0022) * k; P.pitch += 0.0026 * k; P.yaw += (pat * 0.0013 + (Math.random() - 0.5) * 0.0006) * k;
    boltZ = 0.045; P.noise = 1; MO.emit('shot', P.pos.x, P.pos.z);
  }

  /* melee (F): a jab with the gun. Silent; it kills outright from behind or on a soldier who hasn't seen you,
     and hurts (70) otherwise. */
  function melee() {
    const P = MO.player, A = MO.audio; meleeCool = 0.75; meleeT = 0.42; A && A.play('cloth', { vol: 0.9 }); sp.kp.v -= 1.2; sp.ky.v += 0.6;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); let best = null, bd = 2.2;
    for (const s of MO.enemies.list) { if (!s.alive) continue; const dx = s.x - P.pos.x, dz = s.z - P.pos.z, d = Math.hypot(dx, dz); if (d < bd && d > 0.01 && (dx * fx + dz * fz) / d > 0.5) { bd = d; best = s; } }
    if (!best) return;
    const tx = (P.pos.x - best.x) / bd, tz = (P.pos.z - best.z) / bd, behind = Math.sin(best.h) * tx + Math.cos(best.h) * tz < 0.15, unaware = best.state !== 'combat';
    const killed = best.hit(behind || unaware ? 999 : 90, false, fx, fz, true, { x: best.x - fx * 0.25, y: best.y + 1.3 - best.crouch * 0.4, z: best.z - fz * 0.25, f: MO.TUNE.enemy.fall.melee, kind: 'melee' });
    A && A.play('hit_flesh', { x: best.x, y: 1.2, z: best.z, vol: 1 }); MO.fx.impact(best.x - fx * 0.3, 1.25, best.z - fz * 0.3, -fx, 0.2, -fz, 'flesh'); MO.emit('hit', false, killed);
    if (killed && (behind || unaware)) MO.emit('msg', MO.T('Silent takedown'));
  }
  W.throwKick = () => { sp.dy.v -= 1.4; sp.kp.v -= 1.6; sp.kr.v += 1.2; };
  W.update = (dt) => {
    const P = MO.player, I = MO.input, A = MO.audio;
    cool -= dt; heat = Math.max(0, heat - dt * 1.6); dryT -= dt; meleeT = Math.max(0, meleeT - dt); meleeCool -= dt; W.inspT = Math.max(0, W.inspT - dt); sinceShot += dt;
    if (P.alive && !MO.R.hideWeapon) {
      if (I.slotP) W.swap(I.slotP - 1); else if (I.swapP) W.swap(1 - cur);
      if (I.reloadP) W.startReload();
      if (I.meleeP && meleeCool <= 0 && !W.reloading && swT <= 0) melee();
      if (I.inspectP && !W.reloading && P.aimK < 0.2 && W.inspT <= 0 && swT <= 0) W.inspT = 2.6;
      if (I.fire || I.aim || W.reloading || P.sprintK > 0.5 || meleeT > 0) W.inspT = 0;
      if (MO.settings.autoReload && S.ammo === 0 && S.reserve > 0 && !W.reloading && cool <= 0.05 && swT <= 0) W.startReload();     // automatic reload when the magazine runs dry
      const can = !W.reloading && P.sprintK < 0.35 && meleeT <= 0 && swT <= 0;
      // the Thompson fires while the trigger is held; the rifle once a press (held on a touch screen, it repeats slowly)
      const pull = G.auto ? I.fire : (I.fire && (!wasFire || (MO.touch && sinceShot > 0.34)));
      // The gun fires on a clock: each round is due one interval after the last, and what is left of a frame carries over
      // while the trigger is held, so the rate is the same at 30 frames a second as at 144. Nothing is banked while idle.
      if (pull && can && S.ammo > 0) { let n = 0; while (cool <= 0 && S.ammo > 0 && n++ < (G.auto ? 4 : 1)) fire(); if (cool < -0.05) cool = 0; }
      else { if (cool < 0) cool = 0; if (pull && can && dryT <= 0) { dryT = 0.35; A && A.play('dry', { vol: 0.7 }); if (S.reserve > 0) W.startReload(); } }
      trig = MO.damp(trig, I.fire && can ? 1 : 0, 30, dt);
    }
    wasFire = I.fire;
    // swapping: the gun in the hands drops out of view, the other comes up
    let swK = 0;
    if (swT > 0) { const t0 = swT; swT = Math.max(0, swT - dt); if (t0 > 0.28 && swT <= 0.28) { use(swTo); heat = 0; cool = 0.1; } swK = Math.sin(Math.PI * MO.sat(1 - swT / 0.56)); }
    const lBase = S.lBase, magBase = S.magBase;
    // reload timeline
    let lx = 0, ly = 0, lz = 0, my = 0, mrx = 0, tiltR = 0, tiltP = 0, drop = 0, tiltY = 0, rx = 0, magOn = true;
    if (W.reloading) {
      rT += dt; const t = rT, E = MO.smoother;
      const down = E((t - 0.05) / 0.3) * (1 - E((t - (rDur - 0.45)) / 0.4));
      if (G.clip) {       // the rifle: the gun rolls its open top toward you, the left hand brings a clip down into it, the bolt runs home
        tiltR = 0.3 * down; tiltP = 0.16 * down; tiltY = 0.1 * down; drop = -0.02 * down;
        const reach = E((t - 0.25) / 0.4) * (1 - E((t - 1.55) / 0.35)); v1.copy(M.magWell).sub(lBase); lx = (v1.x + 0.03) * reach; ly = (v1.y + 0.085 * (1 - E((t - 0.95) / 0.35))) * reach; lz = (v1.z + 0.03) * reach;
        magOn = t > 0.55; my = 0.085 * (1 - E((t - 0.95) / 0.35));
        if (rStage === 0 && t > 0.3) { rStage = 1; A && A.play('cloth', { vol: 0.6 }); }
        if (rStage === 1 && t > 1.26) { rStage = 2; A && A.play('mag_in', { vol: 0.9, pitch: 1.15 }); sp.kp.v -= 0.5; sp.dy.v += 0.4; }
        if (rStage === 2 && t > 1.85) { rStage = 3; A && A.play('bolt', { vol: 0.9 }); boltZ = 0.045; sp.kz.v += 0.6; }
      } else {            // the Thompson: the gun tips up and in, underside toward you; the magazine leaves with the hand and comes back fresh
        tiltR = -0.55 * down; tiltP = 0.42 * down; tiltY = 0.22 * down; drop = -0.045 * down; rx = -0.07 * down;
        const out = E((t - 0.45) / 0.22), back = E((t - 1.05) / 0.38);
        my = -0.2 * out * (1 - back); mrx = 0.35 * out * (1 - back); ly = my * 0.9; lz = 0.04 * out * (1 - back);
        const reach = E((t - 0.12) / 0.3) * (1 - E((t - 1.6) / 0.3)); v1.copy(M.magWell).sub(lBase); lx = v1.x * reach; ly += (v1.y - 0.07) * reach; lz += v1.z * reach;
        if (rStage === 0 && t > 0.5) { rStage = 1; A && A.play('mag_out', { vol: 0.8 }); }
        if (rStage === 1 && t > 1.42) { rStage = 2; A && A.play('mag_in', { vol: 0.9 }); sp.kp.v -= 0.5; sp.dy.v += 0.4; }
        if (rStage === 2 && rEmpty && t > 2.05) { rStage = 3; A && A.play('bolt', { vol: 0.9 }); boltZ = 0.045; sp.kz.v += 0.5; }
      }
      if (t >= rDur) { const n = Math.min(G.mag - S.ammo, S.reserve); S.ammo += n; S.reserve -= n; W.reloading = false; }
    } else if (G.clip) magOn = S.ammo > 0;       // an empty rifle shows an empty receiver
    M.mag.visible = magOn;
    if (G.clip) { M.mag.position.set(magBase.x, magBase.y + my, magBase.z); M.mag.rotation.x = 0; }
    else { M.mag.position.set(magBase.x, magBase.y + my, magBase.z + (my < -0.02 ? 0.03 : 0)); M.mag.rotation.x = mrx; }
    M.lhand.position.set(lBase.x + lx, lBase.y + ly, lBase.z + lz);
    boltZ = MO.damp(boltZ, S.ammo === 0 && !W.reloading ? 0.03 : 0, 40, dt); M.bolt.position.z = boltZ; M.trigger.rotation.x = -trig * 0.28;
    // springs
    const S2 = MO.springStep;
    sp.sx.v -= I.lx * 0.012; sp.sy.v -= I.ly * 0.012;
    const kz = S2(sp.kz, 0, dt), kp = S2(sp.kp, 0, dt), ky = S2(sp.ky, 0, dt), kr = S2(sp.kr, 0, dt), sx = S2(sp.sx, 0, dt), sy = S2(sp.sy, 0, dt), dy = S2(sp.dy, -P.landK * 0.6, dt);
    const aim = P.aimK, run = P.sprintK * (1 - aim), bobA = P.bobAmp * (1 - 0.85 * aim), bx = Math.cos(P.bob) * 0.006 * bobA * (1 + run), by = Math.abs(Math.sin(P.bob)) * -0.008 * bobA * (1 + run * 1.5), t = MO.time;
    const br = Math.sin(t * 1.3) * 0.0016 * (1 - 0.6 * aim), br2 = Math.sin(t * 0.9 + 1) * 0.0012, HIP = G.pose;
    // aimed: the gun drops low and forward so the view stays open; the reticle marks the aim
    const ax = -M.sight.x, ay = -M.sight.y - 0.078, az = -0.3 - M.sight.z;
    root.position.set(MO.lerp(HIP.p[0], ax, aim) + bx + sx * 0.0035 - run * 0.05 + rx,
      MO.lerp(HIP.p[1], ay, aim) + by + br + dy * 0.02 - drop - run * 0.035 - P.crouchK * 0.008 * (1 - aim) + sy * -0.003,
      MO.lerp(HIP.p[2], az, aim) + kz * 0.016 * (1 - 0.45 * aim) + run * 0.06);
    root.rotation.set(MO.lerp(HIP.r[0], 0, aim) + kp * 0.022 * (1 - 0.5 * aim) + sy * -0.004 - run * 0.38 + tiltP + br2,
      MO.lerp(HIP.r[1], 0, aim) + tiltY + ky * 0.012 + sx * 0.006 + run * 0.62,
      MO.lerp(HIP.r[2], 0, aim) + kr * 0.012 + sx * 0.01 * (1 - aim) + tiltR + run * 0.12 - I.mx * 0.02 * (1 - aim), 'YXZ');
    if (meleeT > 0) { const k = Math.sin(Math.PI * MO.sat(1 - meleeT / 0.42)); root.position.z -= 0.16 * k; root.position.y += 0.03 * k; root.rotation.x -= 0.22 * k; root.rotation.z += 0.35 * k; }
    if (W.inspT > 0) { const ti = 2.6 - W.inspT, k = MO.smoother(ti / 0.45) * MO.smoother(W.inspT / 0.45), sw = Math.sin(ti * 2.4);
      root.position.x -= 0.07 * k; root.position.y += 0.035 * k; root.position.z += 0.06 * k; root.rotation.y += (0.85 + 0.25 * sw) * k; root.rotation.z -= (0.45 + 0.35 * sw) * k; root.rotation.x += 0.12 * k; }
    if (swK > 0) { root.position.y -= 0.26 * swK; root.position.x += 0.04 * swK; root.rotation.x -= 0.55 * swK; root.rotation.z += 0.3 * swK; }
    root.visible = !MO.R.hideWeapon;
    flashT -= dt; flash.visible = flashT > 0; flashMat.uniforms.uA.value = MO.sat(flashT / 0.05) * (MO.flashK || 1);
    const u = MO.R.mFinal.uniforms; u.uFlash.value = MO.damp(u.uFlash.value, 0, 40, dt);
    W.spread = (MO.lerp(G.hip, G.ads, aim) + MO.sat(P.speed / 6) * 0.02 + heat * 0.02);
  };
})();
