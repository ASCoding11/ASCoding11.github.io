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
     side it came from (x, y in screen heights from the middle, its size, its strength; on a tall screen as big as its
     width allows). Since 22 December 2026 nothing shows until three tenths of your health is gone, it comes in later and never
     further than LENS.max (LENS.dead when you fall), and render.js keeps the middle clear: before, at 30 health it lay
     over more than half the picture and a fifth of the middle, and you could not see who was shooting at you. */
  const BODY = 0.75;      // m: how near a living enemy you can stand
  const LENS = { from: 0.3, pow: 1, max: 0.8, dead: 0.85 };
  const SPL = [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0.2, 0)); let blood = 0, wet = 0, spI = 0;
  function splash(n, fx, fz) {
    const rel = MO.angDiff(P.yaw + Math.PI, Math.atan2(fx - P.pos.x, fz - P.pos.z)), A = MO.R.camera.aspect || 1.78, s = SPL[spI++ % 4];
    const dx = Math.sin(-rel) + (Math.random() - 0.5) * 0.7, dy = Math.cos(-rel) + (Math.random() - 0.5) * 0.7, m = Math.max(Math.abs(dx) / (A / 2), Math.abs(dy) / 0.5, 1e-3);      // the same side as the hit marker's arc (in front: the top edge)
    s.set(dx / m, dy / m, (0.13 + Math.min(n, 80) / 80 * 0.24) * Math.min(1, A * 1.4), 1); wet = 1; }
  P.reset = (s) => { P.pos.set(s.x, s.y || 0, s.z); P.vel.set(0, 0, 0); P.yaw = s.yaw || 0; P.pitch = 0; P.hp = 100; P.alive = true; P.crouchK = 0; P.proneK = 0; P.slideT = 0; P.aimK = 0; P.fovT = P.fovK = 0; P.kickP = P.kickY = P.kickR = kp = ky = kr = 0; P.lungeT = 0; P.shots = P.hits = 0; lastHurt = -99; guardUntil = 0; saved = false; hurtK = 0; land = 0; lag = 0; MO.input.crouch = false; MO.input.prone = false;
    P.cap = P.hp = TP.hp; wound = healing = false; blood = wet = 0; SPL.forEach((q) => { q.w = 0; }); };
  P.mend = () => { if (!P.alive) return; P.cap = P.hp = TP.hp; wound = healing = saved = false; };      // a checkpoint: whole again, the worn-down cap too, as coming back in at it would be (mission.js)
  P.chest = () => MO.lerp(1, 0.42, P.proneK);      // how high above his feet a blast has to reach to find him: lying down, no higher than his eyes, so what hides him covers him
  /* which side a place is on, as he is facing now (for the line on both games' death screens: mission.js, mp.js) */
  P.sideOf = (x, z) => { const rel = MO.angDiff(P.yaw + Math.PI, Math.atan2(x - P.pos.x, z - P.pos.z)), a = Math.abs(rel); return a < 0.6 ? 'in front of you' : a > 2.4 ? 'behind you' : rel > 0 ? 'on your left' : 'on your right'; };
  P.damage = (n, fx, fz, how) => {      // (how: who or what it was, for the line on the death screen: mission.js BY)
    if (!P.alive || P.god) return; const heavy = n >= TP.heavy;
    if (!heavy && MO.time < guardUntil) return;      // just hit: for a moment (Difficulty) the next bullet does not count, so a burst from two men is not a death in a blink
    n *= MO.hurtK || 1; guardUntil = MO.time + (MO.guardT || 0);
    if (!heavy && MO.saveOnce && !saved && P.hp > TP.saveFrom && P.hp - n <= 0) { n = P.hp - TP.saveTo; saved = true; guardUntil = MO.time + TP.saveGuard; }      // one hit that would kill you from a healthy start leaves you hurt instead, with a moment to get to cover (once, until you heal)
    P.hp -= n; P.by = { how: how || '', x: fx, z: fz }; lastHurt = MO.time; hurtK = Math.min(1, hurtK + n / 30); wound = true; splash(n, fx, fz);      // (a wound stays open until you are back at the cap)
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
  const reset0 = P.reset; P.reset = (s) => { reset0(s); bounce.x = bounce.v = nod.x = nod.v = 0; bobA = winded = 0; P.landY = P.nodP = P.bobYaw = 0; man = null; rollT = 0; primed = false; mPitch = mRoll = mEye = 0; P.handsK = 0; P.mantling = P.rolling = false; };
  P.landY = 0; P.nodP = 0; P.bobYaw = 0; P.stepPh = 0;
  P.lunge = (x, z, t) => { P.lungeX = x; P.lungeZ = z; P.lungeT = t; };      // the melee carries you at the man you swing at (m/s, for t s)
  P.forward = (out) => out.set(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
  /* Climbing, vaulting and the landing roll (December 2026). A jump reaches 0.74 m, so most of a map's crates, walls,
     lorries and wagons could never be stood on. Now Jump in front of something from MAN.min to MAN.reach above your feet
     pulls you up onto it, if there is room on top to crouch and nothing over your head on the way (ledge(), from the same
     boxes that stop you). Pushing forward into such an edge in the air does it without a second press, so jump-then-
     forward at a wall climbs it. A low, thin obstacle (top no more than MAN.vaultH up, no more than MAN.vaultT through,
     clear ground beyond) is vaulted in one move when you are running or pushing forward at it. man is the move under
     way: from (x0, y0, z0) to (x1, y1, z1) in dur seconds, over a top at man.top. While it runs, nothing else moves
     you, the gun is lowered and can't fire (P.handsK, read by weapon.js), and the view dips and leans with the body.
     The roll: land hard (falling faster than ROLL.v, about a 1.7 m drop) while moving, or land at all with Crouch
     pressed in the air, and you go over your shoulder and come up running instead of stopping dead: ROLL.dur seconds
     low and fast along the way you were going. With Camera shake on Full the view goes over with you; on Half it dips,
     on Off it stays level. */
  const MAN = { min: 0.5, reach: 2.15, air: 1.75, vaultH: 1.3, vaultT: 0.95 }, ROLL = { v: 7.2, low: 3.6, dur: 0.62, speed: 6.2 };
  let man = null, rollT = 0, rdx = 0, rdz = 0, primed = false, mPitch = 0, mRoll = 0, mEye = 0;
  P.handsK = 0; P.mantling = false; P.rolling = false;
  function ledge(fx, fz, vaultOk, limit) {
    const Ph = MO.phys, y = P.pos.y, px = P.pos.x + fx * (RAD + 0.16), pz = P.pos.z + fz * (RAD + 0.16);
    const top = Ph.floor(px, y + limit - 0.45, pz, 0.14);
    if (top < y + MAN.min) return null;
    if (Ph.blocked(P.pos.x, top - 0.4, P.pos.z, RAD * 0.8, 1.1)) return null;      // something over your head on the way up
    let thick = 0;
    for (let d = 0.12; d <= MAN.vaultT + 0.01; d += 0.12) if (Ph.floor(px + fx * d, top + 0.02, pz + fz * d, 0.1) < top - 0.3) { thick = d; break; }
    if (vaultOk && thick && top - y <= MAN.vaultH) {      // over it: the far side must be lower, with room to land
      const lx = px + fx * (thick + RAD + 0.2), lz = pz + fz * (thick + RAD + 0.2), ly = Ph.floor(lx, top, lz, RAD * 0.6);
      if (ly < top - 0.3 && ly > y - 1.6 && !Ph.blocked(lx, ly, lz, RAD * 0.8, 1.15) && !Ph.blocked(px + fx * thick * 0.5, top, pz + fz * thick * 0.5, RAD * 0.8, 1.0))
        return { vault: true, top: top, x1: lx, y1: ly, z1: lz, dur: 0.46 + 0.1 * (top - y) };
    }
    const sx = P.pos.x + fx * (RAD + 0.42), sz = P.pos.z + fz * (RAD + 0.42);      // onto it
    if (Ph.floor(sx, top + 0.02, sz, RAD * 0.6) < top - 0.05 || Ph.blocked(sx, top, sz, RAD * 0.8, 1.15)) return null;
    return { vault: false, top: top, x1: sx, y1: top, z1: sz, dur: 0.34 + 0.22 * (top - y) };
  }
  function startMantle(m) {
    man = m; m.t = 0; m.x0 = P.pos.x; m.y0 = P.pos.y; m.z0 = P.pos.z; m.side = Math.random() < 0.5 ? -1 : 1;
    P.vel.set(0, 0, 0); P.slideT = 0; rollT = 0; MO.input.prone = false;
    MO.audio && MO.audio.play('cloth', { vol: 0.9 }); P.noise = Math.max(P.noise, 0.45);
  }
  function mantleStep(dt) {      // moves you along the climb or the vault; returns false when it is over
    const m = man; m.t += dt; const u = MO.sat(m.t / m.dur), E = MO.smoother;
    if (m.vault) { const e = u * u * (3 - 2 * u), base = MO.lerp(m.y0, m.y1, e), hump = Math.max(0.2, m.top + 0.1 - (m.y0 + m.y1) / 2);
      P.pos.set(MO.lerp(m.x0, m.x1, e), base + hump * Math.sin(Math.PI * u), MO.lerp(m.z0, m.z1, e)); }
    else { const up = 1 - Math.pow(1 - MO.sat(u / 0.62), 2.2), on = E((u - 0.42) / 0.58);      // up the face first, then over the edge
      P.pos.set(MO.lerp(m.x0, m.x1, on), MO.lerp(m.y0, m.y1, up), MO.lerp(m.z0, m.z1, on)); }
    if (u < 1) return true;
    const l = Math.hypot(m.x1 - m.x0, m.z1 - m.z0) || 1, k = m.vault ? 3.4 : 1.4;
    P.pos.set(m.x1, m.y1, m.z1); P.vel.set((m.x1 - m.x0) / l * k, 0, (m.z1 - m.z0) / l * k); P.grounded = true; man = null;
    MO.audio && MO.audio.play('land', { vol: 0.35 }); bounce.v -= 0.5; nod.v -= 0.25; P.noise = Math.max(P.noise, 0.4);
    return false;
  }
  /* Aim help, for a thumb or a controller's stick only (24 December 2026; Settings > Aim help; never in Warzone, where you fight people). A thumb on glass is far
     coarser than a mouse, so with a soldier in sight near the middle of the view: the look slows down as it passes over him (slow; not for a
     quick swipe past); the view goes part of the way with him as he or you move, only while a thumb is busy (follow); and pressing Aim with him
     nearly in the middle brings the sights to his edge, not to his head (snap; a quick swipe ends it). It never fires, never sees through a wall
     or a hedge and never looks for anyone further off than range. Returns how fast the look may turn (1: as ever). */
  const HELP = (MO.TUNE = MO.TUNE || {}).help = { cone: 0.065, slow: 0.5, follow: 0.5, snap: 0.1, snapT: 0.24, range: 45 };
  const hp = { s: null, next: 0, yaw: 0, pitch: 0, busy: 0, snap: 0, aim: false }, ha = { yaw: 0, pitch: 0, ex: 0, ey: 0, e: 0 };
  function offTo(s) {      // where he is from your eye, and how far the middle of the view is outside his outline: ex, ey (radians, 0: on him), e the two together
    const k = 1 - s.crouch * 0.3, dx = (s.cx === undefined ? s.x : (s.x + s.cx) / 2) - P.pos.x, dz = (s.cz === undefined ? s.z : (s.z + s.cz) / 2) - P.pos.z, d = Math.max(0.5, Math.hypot(dx, dz)), eye = P.pos.y + P.eye;
    const top = s.hy === undefined ? s.y + 1.66 * k : s.hy, hip = Math.min(s.y + 0.75 * k, top - 0.3);      // (his head and body where they are drawn, as EN.rayHit has them)
    ha.d = d; ha.yaw = Math.atan2(-dx, -dz); ha.pitch = Math.atan2((top + hip) / 2 - eye, d);
    const x = MO.angDiff(P.yaw, ha.yaw), w = Math.atan2(0.2, d), hi = Math.atan2(top + 0.06 - eye, d), lo = Math.atan2(hip - eye, d);
    ha.ex = Math.abs(x) > w ? x - Math.sign(x) * w : 0; ha.ey = P.pitch > hi ? hi - P.pitch : P.pitch < lo ? lo - P.pitch : 0; ha.e = Math.hypot(ha.ex, ha.ey); return ha;
  }
  function aimHelp(dt, zoom) {
    const I = MO.input, W = MO.weapon, press = I.aim && !hp.aim, v = Math.hypot(I.lx, I.ly) / 2.2 / Math.max(dt, 1e-3); hp.aim = I.aim;      // (v: the thumb's speed over the glass, pixels a second)
    if (MO.settings.help === false || P.sprintK > 0.5 || man) { hp.s = null; hp.snap = 0; return 1; }
    hp.busy = v > 1 || I.fire || Math.hypot(I.mx, I.my) > 0.1 ? 0.3 : hp.busy - dt;
    const cone = HELP.cone * Math.max(zoom, 0.2), was = hp.s;
    if ((hp.next -= dt) <= 0 || press || was && !was.alive) { hp.next = 0.1; hp.s = null; let best = press ? HELP.snap : cone, b2 = null, bs = null;      // who: the nearest to the middle of the view whom you can see
      for (const s of MO.enemies.list) { if (!s.alive) continue; const o = offTo(s); if (o.d < 1.2 || o.d > HELP.range || o.e >= best) continue; best = o.e; b2 = bs; bs = s; }
      const eye = P.pos.y + P.eye, seen = (s) => MO.phys.los(P.pos.x, eye, P.pos.z, s.hx === undefined ? s.x : s.hx, s.hy === undefined ? s.y + 1.5 * (1 - s.crouch * 0.3) : s.hy, s.hz === undefined ? s.z : s.hz); hp.s = bs && seen(bs) ? bs : b2 && seen(b2) ? b2 : null; }
    const s = hp.s; if (!s) { hp.snap = 0; return 1; }
    let o = offTo(s); const near = 1 - MO.sat(o.e / cone), cap = 1.4 * dt;
    if (s === was && hp.busy > 0) { const k = HELP.follow * near * (I.aim || I.fire ? 1 : 0.5);
      P.yaw += MO.clamp(MO.angDiff(hp.yaw, o.yaw) * k, -cap, cap); P.pitch += MO.clamp((o.pitch - hp.pitch) * k, -cap, cap); }
    hp.yaw = o.yaw; hp.pitch = o.pitch;
    if (press) hp.snap = o.e < HELP.snap && !W.reloading ? HELP.snapT : 0;
    if (hp.snap > 0) { hp.snap -= dt; if (v > 700) hp.snap = 0; o = offTo(s); const k = 1 - Math.exp(-16 * dt); P.yaw += o.ex * k; P.pitch += o.ey * k; }
    return 1 - HELP.slow * near * (1 - MO.sat((v - 500) / 900));
  }
  P.update = (dt) => {
    const I = MO.input, S = MO.settings, cam = MO.R.camera;
    if (P.alive) {
      // aiming narrows the view, so the same hand movement must turn you less: by the ratio of the two views (so a target
      // crosses the sights at the same rate), times 0.8 to steady it. This follows the Field of view setting.
      const W = MO.weapon, adsFov = aimFov(S.fov, W.zoom), adsK = 0.8 * Math.tan(adsFov * Math.PI / 360) / Math.tan(S.fov * Math.PI / 360);      // (a gun with its own zoom, the M1 rifle, narrows it more)
      // behind a scope the view is W.scope times narrower, so the same rule gives 0.8 / W.scope
      const zoomK = MO.lerp(1 - (1 - adsK) * P.aimK, W.scope ? 0.8 / W.scope : 1, W.scopeK || 0);
      // "Aiming speed" in the settings (aimSens, 1 as it comes) is on top of that, and only as far as the gun is up
      const sens = 0.0021 * S.sens * zoomK * (1 + (S.aimSens - 1) * P.aimK) * ((MO.touch || MO.input.padOn()) && !MO.mp ? aimHelp(dt, zoomK) : 1);
      P.yaw -= I.lx * sens; P.pitch = MO.clamp(P.pitch - I.ly * sens * (S.invertY ? -1 : 1), -1.45, 1.45);
      // climb or vault (above): Jump at something too high to step onto, or forward into an edge while in the air
      if (!man && P.proneK < 0.5 && rollT <= 0 && (I.jumpP || (!P.grounded && I.my > 0.5 && P.vel.y < 2.5))) {
        const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), m = ledge(fx, fz, I.my > 0.3 && (P.grounded || P.vel.y > -4), P.grounded ? MAN.reach : MAN.air);
        if (m) { startMantle(m); I.jumpP = false; I.slideP = false; }
      }
      if (man) { I.jumpP = false; I.slideP = false; }
      if (!P.grounded && (I.crouch || I.slideP) && !man) primed = true;      // Crouch in the air: roll out of the landing
      // want to stand up? only if there is room
      // slide: C while sprinting drops you low and carries you forward, then leaves you crouched
      if (I.slideP && P.sprintK > 0.5 && P.grounded && P.slideT <= 0) { P.slideT = 0.85; slx = -Math.sin(P.yaw); slz = -Math.cos(P.yaw); I.crouch = true; I.prone = false; MO.audio && MO.audio.play('cloth', { vol: 0.9 }); MO.audio && MO.audio.play('step_mud', { vol: 0.6 }); P.noise = Math.max(P.noise, 0.7); }
      P.slideT = Math.max(0, P.slideT - dt); const sliding = P.slideT > 0;
      if (MO.mp && I.prone) { I.prone = false; I.crouch = true; }      // (Warzone: the soldier the others see can't lie down, so nobody may)
      let wantProne = I.prone && !sliding; if (!wantProne && P.proneK > 0.5 && MO.phys.blocked(P.pos.x, P.pos.y, P.pos.z, RAD * 0.8, 1.2)) wantProne = true;
      if (I.jumpP && P.proneK > 0.5) { I.prone = false; I.crouch = true; I.jumpP = false; }
      P.proneK = MO.damp(P.proneK, wantProne ? 1 : 0, 6, dt);
      const rolling = rollT > 0; if (rolling) { rollT -= dt; if (rollT <= 0) { rollT = 0; if (!MO.phys.blocked(P.pos.x, P.pos.y, P.pos.z, RAD * 0.8, 1.75)) I.crouch = false; } }
      let wantCrouch = I.crouch || sliding || wantProne || rolling || !!man; if (!wantCrouch && P.crouchK > 0.5 && MO.phys.blocked(P.pos.x, P.pos.y, P.pos.z, RAD * 0.8, 1.75)) wantCrouch = true;
      P.crouchK = MO.damp(P.crouchK, wantCrouch ? 1 : 0, sliding ? 20 : 12, dt);
      const moving = Math.hypot(I.mx, I.my) > 0.1, sprint = I.sprint && I.my > 0.5 && !wantProne && !sliding && !I.aim && !W.shooting && P.grounded && !rolling && !man;
      if (sprint) { I.crouch = false; I.prone = false; }
      P.sprintK = MO.damp(P.sprintK, sprint && moving ? 1 : 0, 10, dt); P.aimK = MO.damp(P.aimK, I.aim && !sprint && !rolling && !man && !MO.weapon.reloading && !(MO.weapon.stowK > 0.02) ? (MO.weapon.busy ? 0.3 : 1) : 0, MO.weapon.adsRate || 14, dt);      // (working a bolt takes the gun half down)
      const max = P.proneK > 0.5 ? PRONE : wantCrouch ? CROUCH : I.aim ? AIM : sprint ? RUN : WALK;
      const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw); let wx = (I.mx * cy - I.my * sy) * max, wz = (-I.mx * sy - I.my * cy) * max;
      if (sliding) { const k = SLIDE * Math.pow(P.slideT / 0.85, 0.7); wx = slx * k; wz = slz * k; }
      if (rolling) { const k = MO.lerp(WALK, ROLL.speed, MO.sat(rollT / ROLL.dur * 1.6)); wx = rdx * k; wz = rdz * k; }
      const lunging = P.lungeT > 0; if (lunging) { P.lungeT -= dt; wx = P.lungeX; wz = P.lungeZ; }
      const acc = sliding || rolling ? 30 : lunging ? 26 : P.grounded ? 14 : 2.2; P.vel.x = MO.damp(P.vel.x, wx, acc, dt); P.vel.z = MO.damp(P.vel.z, wz, acc, dt);
      if (I.jumpP && P.grounded && P.crouchK < 0.5 && !sliding && !rolling) { P.vel.y = 4.7; P.grounded = false; MO.audio && MO.audio.play('jump', { vol: 0.5 }); bounce.v -= BOB.jump; nod.v += BOB.jump * 0.3; }      // (the legs push: a dip before you leave the ground)
      else if (I.jumpP && P.crouchK > 0.5 && !rolling) I.crouch = false;
    } else { P.vel.x = MO.damp(P.vel.x, 0, 6, dt); P.vel.z = MO.damp(P.vel.z, 0, 6, dt); man = null; rollT = 0; }
    if (man) { const px = P.pos.x, pz = P.pos.z; mantleStep(dt); P.speed = Math.hypot(P.pos.x - px, P.pos.z - pz) / Math.max(dt, 1e-4); }      // a climb or a vault moves you by itself
    else {
    P.vel.y -= 15 * dt;
    const h = MO.lerp(MO.lerp(1.78, 1.15, P.crouchK), 0.62, P.proneK);
    /* you can't walk through a man (one of theirs; your own squad lets you by, or one of them in a doorway would shut you in). Eased out over
       a moment if you do end up inside one, never thrown. Warzone's players are placed by their own pages, so not there. */
    let gx = P.pos.x + P.vel.x * dt, gz = P.pos.z + P.vel.z * dt;
    if (!MO.mp) for (const s of MO.enemies.list) { if (!s.alive || Math.abs(s.y - P.pos.y) > 1.4) continue; const ex = gx - s.x, ez = gz - s.z, ed = Math.hypot(ex, ez);
      if (ed < BODY && ed > 1e-3) { const k = Math.min(BODY - ed, Math.max(Math.hypot(P.vel.x, P.vel.z), 2.5) * 1.5 * dt) / ed; gx += ex * k; gz += ez * k; } }
    MO.phys.move(tmp, gx, P.pos.y, gz, RAD, h);
    const mvx = tmp.x - P.pos.x, mvz = tmp.z - P.pos.z; P.pos.x = tmp.x; P.pos.z = tmp.z;
    P.speed = Math.hypot(mvx, mvz) / Math.max(dt, 1e-4);
    const y0 = P.pos.y, g0 = P.grounded;
    P.pos.y += P.vel.y * dt;
    const fl = MO.phys.floor(P.pos.x, P.pos.y, P.pos.z, RAD * 0.6);
    if (P.pos.y <= fl) { if (!P.grounded && P.vel.y < -3) { const fall = -P.vel.y, hs = Math.hypot(P.vel.x, P.vel.z);
        if (P.alive && P.proneK < 0.5 && (fall > ROLL.v || primed && fall > ROLL.low) && (hs > 1.6 || MO.input.my > 0.3)) {      // the roll (above): over the shoulder and on, not a dead stop
          rollT = ROLL.dur; if (hs > 0.5) { rdx = P.vel.x / hs; rdz = P.vel.z / hs; } else { rdx = -Math.sin(P.yaw); rdz = -Math.cos(P.yaw); }
          MO.input.crouch = true; MO.input.prone = false; land = 0.35; MO.audio && MO.audio.play('land', { vol: 0.55 }); MO.audio && MO.audio.play('cloth', { vol: 1 }); P.noise = Math.max(P.noise, 0.7);
          bounce.v -= fall * BOB.land * 0.35; MO.buzz(40, 0.6); }
        else { land = Math.min(1, fall / 9); MO.audio && MO.audio.play('land', { vol: 0.4 + land * 0.5 }); P.noise = Math.max(P.noise, 0.6);
        bounce.v -= fall * BOB.land; nod.v -= 0.9 * land; MO.fx.jolt(0.12 + 0.3 * land * land); MO.buzz(30 + 50 * land, land); } }      // the knees give: the view drops and nods, harder the further you fell
      P.pos.y = fl; P.vel.y = 0; P.grounded = true; primed = false; }
    else if (g0 && P.vel.y <= 0 && y0 - fl < 0.46) { lag += y0 - fl; P.pos.y = fl; P.vel.y = 0; }      // walked off a step (stairs, a kerb): down onto it, not a fall; the view eases down
    else if (P.pos.y > fl + 0.05) P.grounded = false;
    if (g0 && P.grounded && P.pos.y > y0 + 0.02 && P.pos.y < y0 + 0.5) lag -= P.pos.y - y0;      // walked up a low step: the view catches up over a moment
    }
    lag = MO.damp(lag, 0, 13, dt);
    // footsteps by distance walked, on the step phase: one as it passes 0 and one as it passes 0.5, each on a dip of the view
    if (P.grounded && P.speed > 0.6 && P.slideT <= 0 && !man && rollT <= 0) { const stride = P.proneK > 0.5 ? 0.9 : P.sprintK > 0.5 ? 2.1 : P.crouchK > 0.5 ? 1.25 : 1.55, ph0 = stepPh;
      stepPh = (stepPh + P.speed * dt / (2 * stride)) % 1; bob = stepPh * Math.PI * 2;
      if (stepPh < ph0 || (ph0 < 0.5 && stepPh >= 0.5)) { const g = MO.ground.at(P.pos.x, P.pos.z), kind = P.pos.y > 0.1 ? 'wood' : g.kind;
        const loud = P.proneK > 0.5 ? 0.1 : P.crouchK > 0.5 ? 0.25 : P.sprintK > 0.5 ? 1 : 0.55; MO.audio && MO.audio.play('step_' + kind, { vol: 0.35 + loud * 0.5 }); P.noise = Math.max(P.noise, loud); MO.emit('step', kind, loud);
        nod.v -= BOB.nod * 16 * MO.lerp(0.6, 1.4, P.sprintK) * MO.lerp(1, 0.35, P.crouchK) * (1 - 0.75 * P.aimK); } }      // each footfall nods the view a little (more at a run)
    P.noise = Math.max(0, P.noise - dt * 1.5);
    if (P.alive && wound && MO.time - lastHurt > TP.regenWait) { if (!healing) { healing = true; P.cap = Math.max(TP.capMin, Math.min(P.cap, P.cap * TP.capK)); P.hp = Math.min(P.hp, P.cap); MO.emit('capped', P.cap); }      // a wound starts to heal: once per wound, the cap drops (worn down, above)
      P.hp = Math.min(P.cap, P.hp + TP.regen * dt); if (P.hp >= P.cap) { wound = healing = false; saved = false; } }
    hurtK = Math.max(0, hurtK - dt * 0.9); land = Math.max(0, land - dt * 4.5);
    // camera
    P.fovK = MO.chase(P.fovK, P.fovT, 45, 11, dt, 1.107); P.fovT = MO.damp(P.fovT, 0, 11, dt);      // a shot's punch of the field of view: out fast, back over a fifth of a second
    // (1.084 and 1.107: what the old steps came to at 60 frames a second, so that is how it feels at any speed: tests/kick.js)
    kp = MO.chase(kp, P.kickP, 30, 9, dt, 1.084); ky = MO.chase(ky, P.kickY, 30, 9, dt, 1.084); kr = MO.chase(kr, P.kickR, 30, 9, dt, 1.084); P.kickP = MO.damp(P.kickP, 0, 9, dt); P.kickY = MO.damp(P.kickY, 0, 9, dt); P.kickR = MO.damp(P.kickR, 0, 9, dt);
    // the head bob (BOB, above): the view drops sharply into each footfall (|sin|) and rises between, sways over the foot it
    // stands on and rolls with it; it grows and fades with speed, never cut off
    const sk = MO.shakeK === undefined ? 1 : MO.shakeK, gait = MO.sat(P.speed / WALK) * (1 + 0.45 * P.sprintK) * MO.lerp(1, 0.5, P.crouchK) * MO.lerp(1, 0.33, P.proneK);
    bobA = MO.damp(bobA, P.grounded && P.slideT <= 0 && P.alive && !man && rollT <= 0 ? gait : 0, 7, dt);
    const amp = bobA * (1 - 0.8 * P.aimK) * (0.5 + 0.5 * sk), ph = stepPh * Math.PI * 2;
    const by = BOB.y * amp * (Math.abs(Math.sin(ph)) - 0.637), bx = BOB.x * amp * Math.sin(ph);
    winded = P.sprintK > 0.5 ? Math.min(1, winded + dt * 0.2) : Math.max(0, winded - dt * 0.08);      // a sprint leaves you breathing hard for a while: the view rises and falls with it
    const breath = 0.0018 * (1 + 2.5 * winded) * (1 - 0.6 * P.aimK) * Math.sin(MO.time * (1.5 + 1.6 * winded));
    MO.springStep(bounce, 0, dt); MO.springStep(nod, 0, dt);
    roll = MO.damp(roll, -MO.input.mx * 0.026 * MO.sat(P.speed / 2) + (P.slideT > 0 ? 0.07 : 0), 8, dt);
    const dead = P.alive ? 0 : MO.sat((MO.time - lastHurt) * 1.4);
    /* the body in the view: a climb looks down at the edge and comes up over it, a vault leans over the hand it goes
       over on, a roll takes the view right over (Camera shake on Full) or just ducks it */
    { let tp = 0, tr = 0, te = 0;
      if (man) { const u = MO.sat(man.t / man.dur), b = Math.sin(Math.PI * u);
        if (man.vault) { tp = -0.16 * b; tr = 0.2 * b * man.side; te = -0.22 * b; } else { tp = -0.34 * Math.sin(Math.PI * Math.pow(u, 0.8)); tr = 0.07 * Math.sin(Math.PI * 2 * u) * man.side; te = -0.38 * Math.sin(Math.PI * MO.sat(u * 1.25)); } }
      const snap = man || rollT > 0 ? 26 : 9; mPitch = MO.damp(mPitch, tp * (0.45 + 0.55 * sk), snap, dt); mRoll = MO.damp(mRoll, tr * (0.3 + 0.7 * sk), snap, dt); mEye = MO.damp(mEye, te, snap, dt);
      P.mantling = !!man; P.man = man; P.rolling = rollT > 0; P.handsK = MO.damp(P.handsK, man || rollT > 0 ? 1 : 0, man || rollT > 0 ? 20 : 9, dt); }
    const ru = rollT > 0 ? 1 - rollT / ROLL.dur : 0, rb = rollT > 0 ? Math.sin(Math.PI * ru) : 0;
    const spin = rollT > 0 ? (sk >= 1 ? -Math.PI * 2 * MO.smoother(ru) : -0.5 * rb * sk) : 0;
    P.eye = MO.lerp(MO.lerp(1.66, 1.02, P.crouchK), 0.42, P.proneK) - dead * MO.lerp(1.1, 0.25, P.proneK) - (P.slideT > 0 ? 0.18 : 0) + mEye - 0.42 * rb;
    cam.position.set(P.pos.x + Math.cos(P.yaw) * bx, P.pos.y + Math.max(0.22, P.eye + by + lag + bounce.x + breath), P.pos.z - Math.sin(P.yaw) * bx);
    const W = MO.weapon, zk = W.scopeK || 0;
    cam.rotation.set(P.pitch + kp + W.swayP + mPitch + spin, P.yaw + ky + W.swayY, roll + kr + dead * (MO.mp ? 0 : 0.9) + BOB.r * amp * Math.sin(ph - 0.3) + mRoll + 0.12 * rb * (sk < 1 ? sk : 0), 'YXZ');      // (in Warzone you fall often, so the view goes down but stays level; the scope's drift is where you really aim; the roll follows the sway a moment behind)
    P.nodP = (nod.x + bounce.x * 0.35 + by * 0.16) * sk; P.bobYaw = BOB.yaw * amp * Math.sin(ph - 0.5) * sk;      // fx.js adds these after the shot: a nod down at each footfall and on landing, and a small turn with the sway
    let fov = S.fov + 5 * P.sprintK + (aimFov(S.fov, W.zoom) - S.fov) * P.aimK;
    if (zk > 0) fov = Math.atan(MO.lerp(Math.tan(fov * Math.PI / 360), Math.tan(S.fov * Math.PI / 360) / W.scope, zk)) * 360 / Math.PI;      // into the scope: W.scope times narrower than your normal view
    if (P.fovK > 0.005) fov *= 1 + P.fovK * 0.01 * (MO.shakeK === undefined ? 1 : MO.shakeK);      // (per cent, so it is the same inside the scope)
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    const u = MO.R.mFinal.uniforms; u.uHurt.value = MO.damp(u.uHurt.value, hurtK, 10, dt); u.uLow.value = MO.damp(u.uLow.value, P.alive ? MO.sat((45 - P.hp) / 45) : 1, 6, dt); u.uAim.value = P.aimK;
    const bt = P.alive ? LENS.max * Math.pow(MO.sat(((P.cap - P.hp) / P.cap - LENS.from) / (1 - LENS.from)), LENS.pow) : LENS.dead; blood = bt > blood ? MO.damp(blood, bt, 14, dt) : Math.max(bt, blood - dt * 0.17); wet = Math.max(0, wet - dt * 0.2);      // the lens (above): in at once, out slowly
    for (const q of SPL) q.w = Math.max(0, q.w - dt * 0.15); if (u.uBl) { u.uBl.value.set(MO.mp ? Math.min(blood, 0.35) : blood, wet, (MO.mp ? MO.mp.blood : MO.settings.blood) === false ? 0 : 1, cam.aspect);      // (Warzone: the middle of the view stays clear, and it is mud unless the player chose blood there himself)
      u.uSp.value = SPL; }
    P.bob = bob; P.bobAmp = amp; P.landK = land; P.stepPh = stepPh; P.landY = bounce.x; P.winded = winded;      // (weapon.js: the gun's bob and its push down on landing)
  };
})();
