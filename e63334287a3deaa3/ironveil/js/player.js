/* WWII: Frontline: the player. Walk 3.8 m/s, sprint 6.4, crouch 1.9, aiming 2.4. Health 100: after three seconds
   without a hit it comes back at 30 a second, to a cap that drops a tenth with each wound (worn down, below) (Difficulty adds a moment after each hit and one save from a killing hit). The camera adds a head bob tied to distance walked, a lean into
   strafes, a dip on landing and the gun's recoil kick. */
(function () {
  'use strict';
  const MO = window.MO, P = MO.player = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, hp: 100, alive: true, eye: 1.66, crouchK: 0, grounded: true,
    speed: 0, aimK: 0, sprintK: 0, proneK: 0, slideT: 0, kickP: 0, kickY: 0, kickR: 0, fovT: 0, fovK: 0, lungeT: 0, lungeX: 0, lungeZ: 0, shots: 0, hits: 0, noise: 0, god: false };
  const RAD = 0.34, WALK = 3.8, RUN = 6.4, CROUCH = 1.9, AIM = 2.4, PRONE = 0.85, SLIDE = 8.6, tmp = { x: 0, z: 0 };
  let slx = 0, slz = 0;
  const TP = (MO.TUNE = MO.TUNE || {}).player = { hp: 100, regenWait: 3, regen: 30, heavy: 60, saveTo: 8, saveFrom: 25, saveGuard: 1.2, capK: 0.9, capMin: 40 };      // health; seconds without a hit before it comes back; how much a second (4 and 25 until December 2026); a hit this big (before Difficulty) always counts; the save (Difficulty): left with saveTo, from above saveFrom, then saveGuard seconds untouchable; worn down: each wound heals to capK of the cap before it (100, 90, 81, 72.9 ...), never under capMin
  let guardUntil = 0, saved = false, bob = 0, stepD = 0, land = 0, lastHurt = -99, roll = 0, hurtK = 0, kp = 0, ky = 0, kr = 0, lag = 0;
  /* Worn down (December 2026): you can't heal all the way back. A wound is everything from a hit taken while whole (health
     at the cap) until health is back at the cap; hits taken while it is open are the same wound. When a wound starts to
     heal (regenWait without a hit), the cap it heals to drops to capK of what it was, never under capMin: so 100, then 90,
     81, 72.9 and so on, down to 40, where two rifle hits on Regular still leave you standing and the heartbeat and the
     greyed "dying" look (both start under 40) are not on for good. Coming back in at a checkpoint and restarting give it
     all back (P.reset): the cap is the cost of a fight you came through, not of a life. P.cap is your cap now. */
  let wound = false, healing = false;
  P.cap = TP.hp;
  /* The lens: blood on the screen that builds up as you are hurt (render.js draws it). blood is how far it has come in
     from the edges (0 to 1, from the share of your cap you have lost: at once on a hit, then drying and fading over about
     5 s as you heal); wet is 1 at a hit and dries to 0 over 5 s; SPL are the last four hits, each a fresh splash on the
     side it came from (x, y in screen heights from the middle, its size, its strength). */
  const SPL = [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0.2, 0)); let blood = 0, wet = 0, spI = 0;
  function splash(n, fx, fz) {
    const rel = MO.angDiff(P.yaw + Math.PI, Math.atan2(fx - P.pos.x, fz - P.pos.z)), A = MO.R.camera.aspect || 1.78, s = SPL[spI++ % 4];
    const dx = Math.sin(-rel) + (Math.random() - 0.5) * 0.7, dy = Math.cos(-rel) + (Math.random() - 0.5) * 0.7, m = Math.max(Math.abs(dx) / (A / 2), Math.abs(dy) / 0.5, 1e-3);      // the same side as the hit marker's arc (in front: the top edge)
    s.set(dx / m, dy / m, 0.17 + Math.min(n, 80) / 80 * 0.3, 1); wet = 1; }
  P.reset = (s) => { P.pos.set(s.x, s.y || 0, s.z); P.vel.set(0, 0, 0); P.yaw = s.yaw || 0; P.pitch = 0; P.hp = 100; P.alive = true; P.crouchK = 0; P.proneK = 0; P.slideT = 0; P.aimK = 0; P.fovT = P.fovK = 0; P.kickP = P.kickY = P.kickR = kp = ky = kr = 0; P.lungeT = 0; P.shots = P.hits = 0; lastHurt = -99; guardUntil = 0; saved = false; hurtK = 0; land = 0; lag = 0; MO.input.crouch = false; MO.input.prone = false;
    P.cap = P.hp = TP.hp; wound = healing = false; blood = wet = 0; SPL.forEach((q) => { q.w = 0; }); };
  P.damage = (n, fx, fz) => {
    if (!P.alive || P.god) return; const heavy = n >= TP.heavy;
    if (!heavy && MO.time < guardUntil) return;      // just hit: for a moment (Difficulty) the next bullet does not count, so a burst from two men is not a death in a blink
    n *= MO.hurtK || 1; guardUntil = MO.time + (MO.guardT || 0);
    if (!heavy && MO.saveOnce && !saved && P.hp > TP.saveFrom && P.hp - n <= 0) { n = P.hp - TP.saveTo; saved = true; guardUntil = MO.time + TP.saveGuard; }      // one hit that would kill you from a healthy start leaves you hurt instead, with a moment to get to cover (once, until you heal)
    P.hp -= n; lastHurt = MO.time; hurtK = Math.min(1, hurtK + n / 30); wound = true; splash(n, fx, fz);      // (a wound stays open until you are back at the cap)
    P.kickP += 0.006 + Math.min(n, 60) * 0.0004; P.kickY += (Math.random() - 0.5) * 0.016; P.kickR += (Math.random() - 0.5) * 0.03; MO.buzz(70 + Math.min(n, 80) * 2, 1);      // the view flinches and, on a phone, it buzzes
    MO.emit('hurt', n, fx, fz); MO.audio && MO.audio.play('hurt', { vol: 0.9 });
    if (P.hp <= 0) { P.hp = 0; P.alive = false; MO.emit('dead'); }
  };
  /* the view as you move (December 2026: much more of it, since a mouse and keyboard can't shake in your hands). One step
     phase, stepPh, runs 0 to 1 over two steps (left, right) at the gait's stride, and drives the head bob, the gun's bob
     (weapon.js) and the footsteps, so each footfall lands on a dip of the view. BOB: how far the view moves at a walk
     (metres up and down, from the top of a step to the bottom; metres side to side; radians of roll, of the turn sideways
     and of the nod each footfall gives); a sprint is 1.45 times that, crouched about half, lying down a third, aimed a
     fifth. On landing the view drops with a spring and comes back (bounce: metres; LAND, m/s of drop per m/s of fall); a
     jump lifts it. Settings > Camera shake scales the bob (Half: 3/4, Off: half) and the nods and turns (Off: none), which
     fx.js adds to the picture after the gun has fired, so none of them moves where rounds go. */
  const BOB = { y: 0.072, x: 0.024, r: 0.016, yaw: 0.006, nod: 0.012, land: 0.45, jump: 0.3 };
  const bounce = MO.spring(170, 16), nod = MO.spring(240, 20);
  let stepPh = 0, bobA = 0, winded = 0;
  const aimFov = (fov, zoom) => (zoom ? Math.atan(Math.tan(fov * Math.PI / 360) / zoom) * 360 / Math.PI : fov - (fov - 50) * 0.72);      // the field of view aimed: a gun's own zoom (times nearer), else the usual
  const reset0 = P.reset; P.reset = (s) => { reset0(s); bounce.x = bounce.v = nod.x = nod.v = 0; bobA = winded = 0; P.landY = P.nodP = P.bobYaw = 0; };
  P.landY = 0; P.nodP = 0; P.bobYaw = 0; P.stepPh = 0;
  P.lunge = (x, z, t) => { P.lungeX = x; P.lungeZ = z; P.lungeT = t; };      // the melee carries you at the man you swing at (m/s, for t s)
  P.forward = (out) => out.set(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
  P.update = (dt) => {
    const I = MO.input, S = MO.settings, cam = MO.R.camera;
    if (P.alive) {
      // aiming narrows the view, so the same hand movement must turn you less: by the ratio of the two views (so a target
      // crosses the sights at the same rate), times 0.8 to steady it. This follows the Field of view setting.
      const W = MO.weapon, adsFov = aimFov(S.fov, W.zoom), adsK = 0.8 * Math.tan(adsFov * Math.PI / 360) / Math.tan(S.fov * Math.PI / 360);      // (a gun with its own zoom, the M1 rifle, narrows it more)
      // behind a scope the view is W.scope times narrower, so the same rule gives 0.8 / W.scope
      const sens = 0.0021 * S.sens * MO.lerp(1 - (1 - adsK) * P.aimK, W.scope ? 0.8 / W.scope : 1, W.scopeK || 0);
      P.yaw -= I.lx * sens; P.pitch = MO.clamp(P.pitch - I.ly * sens * (S.invertY ? -1 : 1), -1.45, 1.45);
      // want to stand up? only if there is room
      // slide: C while sprinting drops you low and carries you forward, then leaves you crouched
      if (I.slideP && P.sprintK > 0.5 && P.grounded && P.slideT <= 0) { P.slideT = 0.85; slx = -Math.sin(P.yaw); slz = -Math.cos(P.yaw); I.crouch = true; I.prone = false; MO.audio && MO.audio.play('cloth', { vol: 0.9 }); MO.audio && MO.audio.play('step_mud', { vol: 0.6 }); P.noise = Math.max(P.noise, 0.7); }
      P.slideT = Math.max(0, P.slideT - dt); const sliding = P.slideT > 0;
      let wantProne = I.prone && !sliding; if (!wantProne && P.proneK > 0.5 && MO.phys.blocked(P.pos.x, P.pos.y, P.pos.z, RAD * 0.8, 1.2)) wantProne = true;
      if (I.jumpP && P.proneK > 0.5) { I.prone = false; I.crouch = true; I.jumpP = false; }
      P.proneK = MO.damp(P.proneK, wantProne ? 1 : 0, 6, dt);
      let wantCrouch = I.crouch || sliding || wantProne; if (!wantCrouch && P.crouchK > 0.5 && MO.phys.blocked(P.pos.x, P.pos.y, P.pos.z, RAD * 0.8, 1.75)) wantCrouch = true;
      P.crouchK = MO.damp(P.crouchK, wantCrouch ? 1 : 0, sliding ? 20 : 12, dt);
      const moving = Math.hypot(I.mx, I.my) > 0.1, sprint = I.sprint && I.my > 0.5 && !wantProne && !sliding && !I.aim && P.grounded;
      if (sprint) { I.crouch = false; I.prone = false; }
      P.sprintK = MO.damp(P.sprintK, sprint && moving ? 1 : 0, 10, dt); P.aimK = MO.damp(P.aimK, I.aim && !sprint && !MO.weapon.reloading && !(MO.weapon.stowK > 0.02) ? (MO.weapon.busy ? 0.3 : 1) : 0, MO.weapon.adsRate || 14, dt);      // (working a bolt takes the gun half down)
      const max = P.proneK > 0.5 ? PRONE : wantCrouch ? CROUCH : I.aim ? AIM : sprint ? RUN : WALK;
      const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw); let wx = (I.mx * cy - I.my * sy) * max, wz = (-I.mx * sy - I.my * cy) * max;
      if (sliding) { const k = SLIDE * Math.pow(P.slideT / 0.85, 0.7); wx = slx * k; wz = slz * k; }
      const lunging = P.lungeT > 0; if (lunging) { P.lungeT -= dt; wx = P.lungeX; wz = P.lungeZ; }
      const acc = sliding ? 30 : lunging ? 26 : P.grounded ? 14 : 2.2; P.vel.x = MO.damp(P.vel.x, wx, acc, dt); P.vel.z = MO.damp(P.vel.z, wz, acc, dt);
      if (I.jumpP && P.grounded && P.crouchK < 0.5 && !sliding) { P.vel.y = 4.7; P.grounded = false; MO.audio && MO.audio.play('jump', { vol: 0.5 }); bounce.v -= BOB.jump; nod.v += BOB.jump * 0.3; }      // (the legs push: a dip before you leave the ground)
      else if (I.jumpP && P.crouchK > 0.5) I.crouch = false;
    } else { P.vel.x = MO.damp(P.vel.x, 0, 6, dt); P.vel.z = MO.damp(P.vel.z, 0, 6, dt); }
    P.vel.y -= 15 * dt;
    const h = MO.lerp(MO.lerp(1.78, 1.15, P.crouchK), 0.62, P.proneK);
    MO.phys.move(tmp, P.pos.x + P.vel.x * dt, P.pos.y, P.pos.z + P.vel.z * dt, RAD, h);
    const mvx = tmp.x - P.pos.x, mvz = tmp.z - P.pos.z; P.pos.x = tmp.x; P.pos.z = tmp.z;
    P.speed = Math.hypot(mvx, mvz) / Math.max(dt, 1e-4);
    const y0 = P.pos.y, g0 = P.grounded;
    P.pos.y += P.vel.y * dt;
    const fl = MO.phys.floor(P.pos.x, P.pos.y, P.pos.z, RAD * 0.6);
    if (P.pos.y <= fl) { if (!P.grounded && P.vel.y < -3) { land = Math.min(1, -P.vel.y / 9); MO.audio && MO.audio.play('land', { vol: 0.4 + land * 0.5 }); P.noise = Math.max(P.noise, 0.6);
        bounce.v -= -P.vel.y * BOB.land; nod.v -= 0.9 * land; MO.fx.jolt(0.12 + 0.3 * land * land); MO.buzz(30 + 50 * land, land); }      // the knees give: the view drops and nods, harder the further you fell
      P.pos.y = fl; P.vel.y = 0; P.grounded = true; }
    else if (g0 && P.vel.y <= 0 && y0 - fl < 0.46) { lag += y0 - fl; P.pos.y = fl; P.vel.y = 0; }      // walked off a step (stairs, a kerb): down onto it, not a fall; the view eases down
    else if (P.pos.y > fl + 0.05) P.grounded = false;
    if (g0 && P.grounded && P.pos.y > y0 + 0.02 && P.pos.y < y0 + 0.5) lag -= P.pos.y - y0;      // walked up a low step: the view catches up over a moment
    lag = MO.damp(lag, 0, 13, dt);
    // footsteps by distance walked, on the step phase: one as it passes 0 and one as it passes 0.5, each on a dip of the view
    if (P.grounded && P.speed > 0.6 && P.slideT <= 0) { const stride = P.proneK > 0.5 ? 0.9 : P.sprintK > 0.5 ? 2.1 : P.crouchK > 0.5 ? 1.25 : 1.55, ph0 = stepPh;
      stepPh = (stepPh + P.speed * dt / (2 * stride)) % 1; bob = stepPh * Math.PI * 2;
      if (stepPh < ph0 || (ph0 < 0.5 && stepPh >= 0.5)) { const g = MO.ground.at(P.pos.x, P.pos.z), kind = P.pos.y > 0.1 ? 'wood' : g.kind;
        const loud = P.proneK > 0.5 ? 0.1 : P.crouchK > 0.5 ? 0.25 : P.sprintK > 0.5 ? 1 : 0.55; MO.audio && MO.audio.play('step_' + kind, { vol: 0.35 + loud * 0.5 }); P.noise = Math.max(P.noise, loud); MO.emit('step', kind, loud);
        nod.v -= BOB.nod * 16 * MO.lerp(0.6, 1.4, P.sprintK) * MO.lerp(1, 0.35, P.crouchK) * (1 - 0.75 * P.aimK); } }      // each footfall nods the view a little (more at a run)
    P.noise = Math.max(0, P.noise - dt * 1.5);
    if (P.alive && wound && MO.time - lastHurt > TP.regenWait) { if (!healing) { healing = true; P.cap = Math.max(TP.capMin, Math.min(P.cap, P.cap * TP.capK)); P.hp = Math.min(P.hp, P.cap); MO.emit('capped', P.cap); }      // a wound starts to heal: once per wound, the cap drops (worn down, above)
      P.hp = Math.min(P.cap, P.hp + TP.regen * dt); if (P.hp >= P.cap) { wound = healing = false; saved = false; } }
    hurtK = Math.max(0, hurtK - dt * 0.9); land = Math.max(0, land - dt * 4.5);
    // camera
    P.fovK = MO.damp(P.fovK, P.fovT, 45, dt); P.fovT = MO.damp(P.fovT, 0, 11, dt);      // a shot's punch of the field of view: out fast, back over a fifth of a second
    kp = MO.damp(kp, P.kickP, 30, dt); ky = MO.damp(ky, P.kickY, 30, dt); kr = MO.damp(kr, P.kickR, 30, dt); P.kickP = MO.damp(P.kickP, 0, 9, dt); P.kickY = MO.damp(P.kickY, 0, 9, dt); P.kickR = MO.damp(P.kickR, 0, 9, dt);
    // the head bob (BOB, above): the view drops sharply into each footfall (|sin|) and rises between, sways over the foot it
    // stands on and rolls with it; it grows and fades with speed, never cut off
    const sk = MO.shakeK === undefined ? 1 : MO.shakeK, gait = MO.sat(P.speed / WALK) * (1 + 0.45 * P.sprintK) * MO.lerp(1, 0.5, P.crouchK) * MO.lerp(1, 0.33, P.proneK);
    bobA = MO.damp(bobA, P.grounded && P.slideT <= 0 && P.alive ? gait : 0, 7, dt);
    const amp = bobA * (1 - 0.8 * P.aimK) * (0.5 + 0.5 * sk), ph = stepPh * Math.PI * 2;
    const by = BOB.y * amp * (Math.abs(Math.sin(ph)) - 0.637), bx = BOB.x * amp * Math.sin(ph);
    winded = P.sprintK > 0.5 ? Math.min(1, winded + dt * 0.2) : Math.max(0, winded - dt * 0.08);      // a sprint leaves you breathing hard for a while: the view rises and falls with it
    const breath = 0.0018 * (1 + 2.5 * winded) * (1 - 0.6 * P.aimK) * Math.sin(MO.time * (1.5 + 1.6 * winded));
    MO.springStep(bounce, 0, dt); MO.springStep(nod, 0, dt);
    roll = MO.damp(roll, -MO.input.mx * 0.026 * MO.sat(P.speed / 2) + (P.slideT > 0 ? 0.07 : 0), 8, dt);
    const dead = P.alive ? 0 : MO.sat((MO.time - lastHurt) * 1.4);
    P.eye = MO.lerp(MO.lerp(1.66, 1.02, P.crouchK), 0.42, P.proneK) - dead * MO.lerp(1.1, 0.25, P.proneK) - (P.slideT > 0 ? 0.18 : 0);
    cam.position.set(P.pos.x + Math.cos(P.yaw) * bx, P.pos.y + Math.max(0.22, P.eye + by + lag + bounce.x + breath), P.pos.z - Math.sin(P.yaw) * bx);
    const W = MO.weapon, zk = W.scopeK || 0;
    cam.rotation.set(P.pitch + kp + W.swayP, P.yaw + ky + W.swayY, roll + kr + dead * 0.9 + BOB.r * amp * Math.sin(ph - 0.3), 'YXZ');      // (the scope's drift is where you really aim; the roll follows the sway a moment behind)
    P.nodP = (nod.x + bounce.x * 0.35 + by * 0.16) * sk; P.bobYaw = BOB.yaw * amp * Math.sin(ph - 0.5) * sk;      // fx.js adds these after the shot: a nod down at each footfall and on landing, and a small turn with the sway
    let fov = S.fov + 5 * P.sprintK + (aimFov(S.fov, W.zoom) - S.fov) * P.aimK;
    if (zk > 0) fov = Math.atan(MO.lerp(Math.tan(fov * Math.PI / 360), Math.tan(S.fov * Math.PI / 360) / W.scope, zk)) * 360 / Math.PI;      // into the scope: W.scope times narrower than your normal view
    if (P.fovK > 0.005) fov *= 1 + P.fovK * 0.01 * (MO.shakeK === undefined ? 1 : MO.shakeK);      // (per cent, so it is the same inside the scope)
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    const u = MO.R.mFinal.uniforms; u.uHurt.value = MO.damp(u.uHurt.value, hurtK, 10, dt); u.uLow.value = MO.damp(u.uLow.value, P.alive ? MO.sat((45 - P.hp) / 45) : 1, 6, dt); u.uAim.value = P.aimK;
    const bt = P.alive ? Math.pow(MO.sat((P.cap - P.hp) / P.cap * 1.3), 0.8) : 1; blood = bt > blood ? MO.damp(blood, bt, 14, dt) : Math.max(bt, blood - dt * 0.17); wet = Math.max(0, wet - dt * 0.2);      // the lens (above): in at once, out slowly
    for (const q of SPL) q.w = Math.max(0, q.w - dt * 0.15); if (u.uBl) { u.uBl.value.set(blood, wet, MO.settings.blood === false ? 0 : 1, cam.aspect); u.uSp.value = SPL; }
    P.bob = bob; P.bobAmp = amp; P.landK = land; P.stepPh = stepPh; P.landY = bounce.x; P.winded = winded;      // (weapon.js: the gun's bob and its push down on landing)
  };
})();
