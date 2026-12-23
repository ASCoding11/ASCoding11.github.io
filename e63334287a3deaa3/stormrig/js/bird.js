/*
 * Kittiwake: flying it (SR.Bird). One body with a velocity, in one of a few ways of moving:
 *
 *   ground  runs              air   hangs and slides on its jets, facing where you look
 *   fly     goes where you look, turning no faster than its speed allows: cruise, then flat out
 *   dash    a short hard burst sideways, untouchable      lunge  a punch that crosses the gap      dive  a fist-first drop
 *
 * The simulation (step, 60 Hz) only knows positions, speeds and timers. How it looks (draw, every frame) is worked out from
 * those: springs for the lean, the lag of the legs, the bank, and which authored pose is showing. Weapons are in here too,
 * because where the hands go and what comes out of them are one thing; what the shots then hit is SR.Combat's business.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, W = SR.W, F = SR.FX, Cam = SR.Cam, C = SR.Combat, V3 = T.Vector3, Q4 = T.Quaternion, TF = SR.TUNING.fly;
  var UP = new V3(0, 1, 0), AX = new V3(1, 0, 0), AZ = new V3(0, 0, 1), v0 = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), q0 = new Q4(), q1 = new Q4(), q2 = new Q4(), eu = new T.Euler(0, 0, 0, 'YXZ'), HIP = .95;
  var A = function () { return SR.Audio || NOA; }, NOA = { play: function () {}, at: function () {}, loop: function () { return { set: function () {}, stop: function () {} }; } };
  var BLUE = [1.1, 2.3, 5.5];

  SR.Bird = function (o) {
    o = o || {};
    var actor = SR.Chars.spawn('kitsuit', {}), suit = SR.Suit.wear(actor, 'kittiwake', { livery: SR.save.livery }); actor.isPlayer = true; actor.noHabits = true; SR.R.scene.add(actor.root); actor.fists = { l: 0, r: 0 };
    var P = { kind: 'bird', actor: actor, suit: suit, pos: new V3(), pp: new V3(), vel: new V3(), cpos: new V3(), c: null, v: new V3(), dir: new V3(0, 0, 1), spd: 0, mode: 'air', yaw: 0, hp: TF.hp, hpMax: TF.hp, hitR: .62, radius: TF.radius, bank: 0, fast: 0, charge: TF.charge, chargeMax: TF.charge,
      dead: false, frozen: false, safe: 0, locks: [], spratT: 0, stormT: 0, dashCool: 0, height: 0, can: { beam: true, sprat: true, storm: true, dash: true, fly: true, melee: true, fire: true }, lagK: .022, hurtT: 9, side: 0 }; P.c = P.cpos;
    var S = { fireT: 0, hand: 0, kick: { l: 9, r: 9 }, armW: 0, coil: -1, coilK: 0, dashT: 0, dashD: new V3(), dashS: 0, launchT: 0, hardT: 0, softT: 9, stun: 0, beam: 0, beamT: 0, beamP: new V3(), beamOn: false, storm: 0, stormT: 0, drink: 0, lunge: null, lungeT: 0, punchT: 9, punchS: 1, diveT: 0, diveTo: new V3(), painting: false, paintT: 0, volley: [], volleyT: 0, turn: 0, skim: 0, idle: 0, boomed: false, coyote: 0, wasFly: 0, bobT: Math.random() * 9 };
    P.S = S;
    // springs of the look: lean by acceleration, leg lag, bank
    var acc = new V3(), pv = new V3(), sx = { x: 0, v: 0 }, sz = { x: 0, v: 0 }, sb = { x: 0, v: 0 }, sp = { x: 0, v: 0 }, flyK = 0, boostK = 0, brakeK = 0, riseK = 0, airW = 1, bodyYaw = 0, rollA = 0, hoverPitch = 0, jetK = 0, tilt = new Q4();
    var PO = SR.Poses.P, AN = SR.Anim, hands = actor.handAt = { l: { p: new V3(), w: 0, q: new Q4(), qw: 1, pole: new V3() }, r: { p: new V3(), w: 0, q: new Q4(), qw: 1, pole: new V3() } }, palm = { l: SR.Chars.palmOf('kitsuit', 'l'), r: SR.Chars.palmOf('kitsuit', 'r') };

    // ---------------------------------------------------------------- the poses of the air, mixed by hand
    var airL = actor.layer('air', { rate: 5, smooth: false, pose: function (T1) {
      AN.copy(T1, PO.hover); AN.mix(T1, PO.hoverB, .5 + .5 * Math.sin(S.bobT * .9)); var fx = M.clamp(sz.x, -1, 1), sd = M.clamp(sx.x, -1, 1), n = 1 - flyK;
      if (fx > .01) AN.mix(T1, PO.lagF, fx * n); else if (fx < -.01) AN.mix(T1, PO.lagB, -fx * n); if (sd > .01) AN.mix(T1, PO.lagR, sd * .8 * n); else if (sd < -.01) AN.mix(T1, PO.lagL, -sd * .8 * n);
      if (riseK > .01) AN.mix(T1, PO.rise, riseK * n); if (flyK > .01) { AN.mix(T1, PO.cruise, flyK); if (boostK > .01) AN.mix(T1, PO.boost, boostK * flyK); } if (brakeK > .01) AN.mix(T1, PO.brake, brakeK); } });
    var act = {}; ['land3', 'crouchUp', 'wind', 'beam', 'storm', 'drink', 'paint', 'volley', 'dive', 'brace', 'stand'].forEach(function (n) { act[n] = actor.layer(n, { pose: PO[n], rate: 7 }); });
    function show(n, w, rate, up) { var l = act[n]; l.to = w; if (rate) l.rate = rate; l.mask = up ? SR.Chars.MASK.upper : null; l.space = null; }

    // ================================================================ the simulation
    P.place = function (x, y, z, yaw) { P.pos.set(x, y, z); P.pp.copy(P.pos); P.vel.set(0, 0, 0); P.cpos.set(x, y + HIP, z); P.yaw = bodyYaw = yaw || 0; P.dir.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); P.spd = 0; var g = W.floor(x, y + .5, z); P.mode = y - g.y < .3 && !g.water ? 'ground' : 'air'; if (P.mode === 'ground') P.pos.y = P.pp.y = g.y; S.hardT = S.stun = S.beam = S.storm = S.dashT = 0; S.lunge = null; pv.set(0, 0, 0); actor._fresh = 3; airW = airL.w = P.mode === 'ground' ? 0 : 1; actor.root.position.copy(P.pos); sx.x = sz.x = sb.x = 0; flyK = boostK = brakeK = 0; suit.stamp++; };
    var tc = { n: 0 }, fl = {}, wish = new V3(), mid = new V3(), flat = new V3();
    function grounded() { return P.mode === 'ground'; }
    function setMode(m) { if (P.mode === m) return; var was = P.mode; P.mode = m; if (m === 'fly') { v0.copy(P.vel); var vl = v0.length(); if (vl > 1) v0.divideScalar(vl); if (vl < 20 || v0.dot(Cam.fwd) < .5) { P.dir.copy(Cam.fwd); P.spd = Math.max(18, vl * M.sat(v0.dot(Cam.fwd))); } else { P.dir.copy(v0); P.spd = vl; } S.wasFly = 0; S.boomed = false; } if (was === 'fly') S.wasFly = P.spd; if (m === 'ground') S.coyote = .1; SR.emit('birdMode', m, was); }
    function solidMove(dt) { // the ball at the body's middle through the world, in steps shorter than itself
      var L = P.vel.length() * dt, n = Math.max(1, Math.ceil(L / .4)), hit = null, sh = dt / n; mid.copy(P.pos); mid.y += HIP;
      for (var i = 0; i < n; i++) { mid.addScaledVector(P.vel, sh); W.touch(mid, P.radius, tc); if (tc.n) { var into = -(P.vel.x * tc.x + P.vel.y * tc.y + P.vel.z * tc.z); if (into > 0) { P.vel.x += tc.x * into; P.vel.y += tc.y * into; P.vel.z += tc.z * into; if (!hit || into > hit.into) hit = { into: into, x: tc.x, y: tc.y, z: tc.z, box: tc.box, mat: tc.mat }; } } }
      if (SR.Water && SR.Water.on) { var s = SR.Water.height(mid.x, mid.z) + .75; if (mid.y < s) { var dn = -P.vel.y; if (dn > 0) { P.vel.y = Math.max(P.vel.y, 0); if (!hit) hit = { into: dn, x: 0, y: 1, z: 0, water: true }; } mid.y = M.damp(mid.y, s, 18, dt); if (mid.y < s - .5) mid.y = s - .5; } }
      P.pos.copy(mid); P.pos.y -= HIP; return hit;
    }
    function takeoff(k) { var p = P.pos; F.ring(p.x, p.y + .1, p.z, .5, 4.5 * k, .45, [.6, .57, .52], { look: 1, a: .5 }); F.puff(p.x, p.y + .1, p.z, 7 * k, { s0: .4, s1: 2.6, speed: 4 * k, col: [.42, .4, .37], area: .4 }); F.glow(p.x, p.y + .1, p.z, 3.4 * k, [1, 2, 4.4], .16); A().play('jetKick', { vol: .7 * k }); Cam.kick(-.03 * k); SR.haptic('fire', 1.4); }
    function touchdown(into, dive) {
      var p = P.pos, g = W.floor(p.x, p.y + .6, p.z, fl); setMode('ground'); p.y = g.water ? p.y : g.y; var hard = into > 15 || dive; P.vel.x *= hard ? .15 : .6; P.vel.z *= hard ? .15 : .6; P.vel.y = 0; S.softT = 0;
      if (!hard) { F.puff(p.x, p.y + .05, p.z, 4, { s0: .3, s1: 1.4, speed: 1.6, area: .3 }); A().play('landS'); Cam.kick(-.02); return; }
      S.hardT = dive ? .72 : .6; var r = dive ? TF.slamR : 5; F.ring(p.x, p.y + .12, p.z, .6, r * 1.15, .5, [.62, .58, .5], { look: 1, a: .65 }); F.ring(p.x, p.y + .2, p.z, .4, r * .9, .28, dive ? [1.6, 3, 6] : [1.4, 1.2, .9], { a: .6 }); F.chips(p.x, p.y + .1, p.z, 0, 1, 0, dive ? 26 : 12, [.17, .155, .14], { speed: 9, size: 1.4 }); F.puff(p.x, p.y + .1, p.z, dive ? 16 : 9, { s0: .6, s1: 3.6, speed: 5, col: [.42, .39, .35], area: .6 }); F.mark(p.x, p.y, p.z, 0, 1, 0, dive ? 5 : 3, dive ? .5 : -.4, 30); Cam.kick(-.10, 0, .02); Cam.shake(dive ? .75 : .45); Cam.punch(dive ? 10 : 5); SR.haptic('land'); A().play(dive ? 'slam' : 'landH'); SR.hitstop(dive ? .07 : .03);
      if (dive) { F.arcs(p.x, p.y + .5, p.z, 3, 6); F.light(P.cpos, 40, .4, [.5, .75, 1], 26); C.blast(v0.copy(p).setY(p.y + .4), TF.slamR, TF.slam, { kind: 'dive', force: 15, los: false }); P.charge = Math.min(P.chargeMax, P.charge + .12); } else C.blast(v0.copy(p).setY(p.y + .4), 4, 24, { kind: 'slam', force: 8 }); SR.emit('landed', into, dive);
    }

    P.step = function (dt) {
      var In = SR.In, ctl = !P.frozen && !P.dead && S.stun <= 0, mx = ctl ? In.move.x : 0, my = ctl ? In.move.y : 0, on = function (a) { return ctl && In.down(a); }, hit = function (a) { return ctl && In.pressed(a); }; if (P.auto) { mx = P.auto.x || 0; my = P.auto.y || 0; var AU = P.auto; on = function (a) { return !!AU[a]; }; hit = function () { return false; }; }
      P.pp.copy(P.pos); var cy = Cam.yaw, sn = Math.sin(cy), cs = Math.cos(cy), wl; wish.set(sn * my - cs * mx, 0, cs * my + sn * mx); wl = wish.length();
      P.dashCool -= dt; P.spratT -= dt; P.stormT -= dt; P.hurtT += dt; S.softT += dt; S.punchT += dt; S.stun -= dt; P.safe -= dt; S.bobT += dt; S.kick.l += dt; S.kick.r += dt; if (S.hardT > 0) S.hardT -= dt; P.charge = Math.min(P.chargeMax, P.charge + TF.chargeRegen * dt * (P.sky || 1)); if (P.hurtT > TF.regenDelay && !P.dead) P.hp = Math.min(P.hpMax, P.hp + TF.regen * dt);
      if (P.dead) { P.vel.y -= 16 * dt; P.vel.x *= 1 - dt; P.vel.z *= 1 - dt; var dh = solidMove(dt); if (dh && dh.into > 4 && !S.fell) { S.fell = true; F.sparks(P.pos.x, P.pos.y + .3, P.pos.z, 0, 1, 0, 24); F.puff(P.pos.x, P.pos.y, P.pos.z, 8, { s1: 3 }); Cam.shake(.6); A().play('landH'); } setAir(dt); return; }
      weapons(dt, on, hit);
      var firing = S.armW > .3 || S.beam > 0, busy = S.beam > 0 || S.storm > 0;
      // ---- a burst to the side: tap Shift with A, S or D
      if (hit('sprint') && P.can.dash && P.dashCool <= 0 && !busy && S.hardT < .3 && (Math.abs(mx) > .5 && my < .5 || my < -.4)) { S.dashT = TF.dashT; P.dashCool = TF.dashCool; S.dashD.copy(wish).normalize(); S.dashS = Math.abs(mx) > Math.abs(my) ? Math.sign(mx) : 0; S.dashB = my < -.4; P.safe = TF.dashT * .85; S.lunge = null; if (P.mode === 'fly') setMode('air'); if (grounded()) P.pos.y += .05; burst(S.dashD); if (C.shake(P)) SR.emit('shaken'); A().play('dash'); SR.haptic('fire', 1.4); Cam.punch(4); }
      if (S.dashT > 0) { S.dashT -= dt; var dk = .35 + .65 * M.smooth(S.dashT / TF.dashT * 1.6); v0.copy(S.dashD).multiplyScalar(TF.dash * dk); P.vel.x = v0.x; P.vel.z = v0.z; if (grounded()) { W.move(P.pos, P.vel.x * dt, P.vel.z * dt, .34, 1.75); stick(dt); } else { P.vel.y = M.damp(P.vel.y, 0, 6, dt); solidMove(dt); } setAir(dt); return; }
      // ---- the punch that closes the gap
      if (S.lunge) { stepLunge(dt); setAir(dt); return; }
      if (P.mode === 'dive') { stepDive(dt); setAir(dt); return; }
      // ---- ground
      if (grounded()) {
        var sp0 = firing ? 4.4 : on('sprint') ? TF.sprint : TF.run; if (S.hardT > 0 || busy || S.coil >= 0) sp0 = S.hardT > 0 ? 0 : 2.2; flat.copy(wish).multiplyScalar(sp0); var ac = (wl > .05 ? TF.accel : 30) * dt; v0.set(flat.x - P.vel.x, 0, flat.z - P.vel.z); var dl = v0.length(); if (dl > ac) v0.multiplyScalar(ac / dl); P.vel.x += v0.x; P.vel.z += v0.z; P.vel.y = 0;
        if (S.hardT < .3 && !busy) { if (hit('jump')) { setMode('air'); P.vel.y = 8.5; S.liftT = .25; takeoff(.8); P.pos.y += .06; } else if (on('sprint') && my > -.3 && P.can.fly && (wl < .3 || my > .45) && In.held('sprint') > .13 || (P.auto && P.auto.sprint)) { S.launchT += dt; if (S.launchT > .1) { P.vel.set(P.vel.x * 1.4, 13, P.vel.z * 1.4); setMode('fly'); P.spd = 26; P.dir.copy(Cam.fwd); if (P.dir.y < .22) { P.dir.y = .22 + (.0 - Math.min(0, P.dir.y)) * .1; P.dir.normalize(); } S.liftT = .5; P.pos.y += .12; takeoff(1.25); Cam.punch(7); A().play('launch'); S.launchT = 0; } } else S.launchT = 0; }
        if (grounded()) { if (Math.abs(P.vel.x) + Math.abs(P.vel.z) > .01) W.move(P.pos, P.vel.x * dt, P.vel.z * dt, .34, 1.75); stick(dt); } setAir(dt); return;
      }
      // ---- flying
      S.liftT = (S.liftT || 0) - dt;
      if (P.mode === 'air' && on('sprint') && P.can.fly && !busy && my > -.3 && !(Math.abs(mx) > .5 && my < .5) && S.stun <= 0) { setMode('fly'); if (P.spd < 30) { P.spd = Math.max(P.spd, 30); burst(P.dir); Cam.punch(5); A().play('jetKick', { vol: .9 }); } }
      if (P.mode === 'fly' && (!on('sprint') || busy)) setMode('air');
      if (P.mode === 'fly') {
        S.wasFly += 0; var look = Cam.fwd, sf = M.sat((P.spd - 20) / (TF.boost - 20)), rate = M.lerp(TF.turn, TF.turnFast, sf); v0.copy(look); edge(dt); if (over() > 0) { v0.y = Math.min(v0.y, M.lerp(.25, -.16, over())); v0.normalize(); } if (S.liftT > 0 && v0.y < .18) { v0.y = .18; v0.normalize(); } var ang = P.dir.angleTo(v0), stp = Math.min(ang, Math.min(rate, ang * 5.5) * dt); if (ang > 1e-4) { v1.crossVectors(P.dir, v0); if (v1.lengthSq() < 1e-8) v1.copy(UP); v1.normalize(); P.dir.applyAxisAngle(v1, stp).normalize(); S.turn = -v1.y * stp / dt * Math.sign(1); } else S.turn = 0;
        S.flyT = (S.flyT || 0) + dt; var dn = -P.dir.y, top = M.lerp(TF.cruise, TF.boost, M.smooth(Math.min(1, S.flyT / TF.ramp))); top += dn > 0 ? (TF.dive - TF.boost) * dn * M.sat(S.flyT) : top * dn * .28; if (firing) top *= .82; P.spd = M.damp(P.spd, top, P.spd < top ? 1.9 : .9, dt); if (P.spd < TF.cruise * .85) P.spd = Math.min(top, P.spd + 34 * dt);
        P.side = M.damp(P.side, mx * TF.strafe, 4, dt); var rise = (on('jump') ? 1 : 0) - (on('crouch') ? 1 : 0); S.vup = M.damp(S.vup || 0, rise * 14, 4, dt); P.vel.copy(P.dir).multiplyScalar(P.spd).addScaledVector(Cam.right, P.side); P.vel.y += S.vup;
        S.boomT = (S.boomT || 0) - dt; if (P.spd > TF.boost * .93 && !S.boomed && S.boomT <= 0) { S.boomed = true; S.boomT = 5; F.ring(P.cpos.x, P.cpos.y, P.cpos.z, .6, 8, .42, [1.2, 1.35, 1.6], { n: P.dir, a: .55 }); F.ring(P.cpos.x, P.cpos.y, P.cpos.z, .4, 5, .3, [.9, 1, 1.2], { n: P.dir, a: .5, delay: .06 }); Cam.punch(9); Cam.shake(.28); A().play('sonic'); SR.haptic('boom', .5); SR.emit('sonic'); } if (P.spd < TF.boost * .7) S.boomed = false;
        var h = solidMove(dt); if (h) crash(h, dt);
      } else {
        S.flyT = 0; P.side = 0; S.turn = 0; S.vup = 0; var hv = firing || S.coil >= 0 || S.painting ? TF.hoverAim : TF.hover; if (busy) hv = 1.5; if (S.hardT > 0) hv *= .3; var up = busy ? 0 : on('jump') ? TF.rise : on('crouch') ? -TF.sink : 0, spd = Math.hypot(P.vel.x, P.vel.z), g = W.floor(P.pos.x, P.pos.y + .3, P.pos.z, fl); P.height = P.pos.y - g.y; if (up < 0 && P.height < 5 && !g.water) up = -Math.max(2.6, P.height * 2.6); if (S.liftT > 0) up = Math.max(up, 5); if (over() > 0) up = Math.min(up, M.lerp(TF.rise, -4, over())); edge(dt);
        flat.copy(wish).multiplyScalar(hv); v0.set(flat.x - P.vel.x, 0, flat.z - P.vel.z); var k2 = spd > hv * 1.25 ? TF.brake : wl > .05 ? TF.hoverK * 1.5 : 2.3; v0.multiplyScalar(1 - Math.exp(-k2 * dt)); P.vel.x += v0.x; P.vel.z += v0.z; P.vel.y = M.damp(P.vel.y, up + (up ? 0 : Math.sin(S.bobT * 1.5) * .22), Math.abs(P.vel.y) > 14 ? 3 : 5, dt);
        if (g.water && P.height < 1.2 && up <= 0) P.vel.y = Math.max(P.vel.y, (1.2 - P.height) * 4);
        var vyb = P.vel.y, h2 = solidMove(dt); g = W.floor(P.pos.x, P.pos.y + .4, P.pos.z, fl); P.height = P.pos.y - g.y;
        if (h2 && h2.water) { if (h2.into > 9) F.splash(P.pos.x, P.pos.y, P.pos.z, 1.4); } else if (P.height < .22 && up <= 0 && !g.water && (S.liftT || 0) <= 0) touchdown(-vyb); else if (h2 && h2.into > 20) crash(h2, dt);
      }
      setAir(dt);
    };
    // how far into the cloud we are (0 .. 1): nobody flies through the ceiling. And at the edge of the chart the gale turns you round
    function over() { var c = G.level && G.level.top || (SR.R.atmos ? SR.R.atmos.ceil[0] * .68 : 400); return M.sat((P.pos.y - c) / 45); }
    function edge(dt) {
      S.edgeT = (S.edgeT || 0) - dt; var B = W.bounds; if (!B || B.x1 - B.x0 < 900) return; var q = 150, x = M.sat((P.pos.x - B.x1 + q) / 110) - M.sat((B.x0 + q - P.pos.x) / 110), z = M.sat((P.pos.z - B.z1 + q) / 110) - M.sat((B.z0 + q - P.pos.z) / 110), k = Math.min(1, Math.hypot(x, z)); if (k <= 0) return;
      var d = M.wrap(Cam.yaw - Math.atan2(x, z)); if (Math.abs(d) < 2.3) Cam.yaw += (d < 0 ? -1 : 1) * k * 2.4 * dt; if (k > .3) { v1.set(-x, 0, -z).normalize(); if (P.mode === 'air') P.vel.addScaledVector(v1, 60 * k * dt); if (S.edgeT <= 0) { S.edgeT = 12; SR.Hud.toast('The gale turns you back'); } }
    }
    function stick(dt) { var g = W.ground(P.pos.x, P.pos.z, P.pos.y, .5); if (P.pos.y - g.y > .55) { setMode('air'); P.vel.y = 0; } else P.pos.y = P.pos.y < g.y ? M.damp(P.pos.y, g.y, 22, dt) : Math.max(g.y, P.pos.y - 9 * dt); P.height = 0; if (SR.Water && SR.Water.on && P.pos.y < SR.Water.level - .2) { setMode('air'); P.vel.y = 6; } }
    function setAir(dt) { P.v.copy(P.pos).sub(P.pp).divideScalar(dt); if (P.mode !== 'air' && P.mode !== 'ground') P.height = P.pos.y - W.floor(P.pos.x, P.pos.y + .3, P.pos.z, fl).y; }
    function burst(d) { var j = suit.jet; ['l', 'r', 'bl', 'br'].forEach(function (k) { F.glow(j[k].x, j[k].y, j[k].z, .5, [1.1, 2.2, 4.6], .1, 1.9); }); F.ring(P.cpos.x, P.cpos.y, P.cpos.z, .3, 3.2, .28, [.9, 1.3, 2.2], { n: d, a: .6 }); }
    function crash(h, dt) {
      var k = h.into, p = mid; if (h.water) { S.skim = .12; if (k > 26) { F.splash(P.pos.x, SR.Water.height(P.pos.x, P.pos.z), P.pos.z, 3); Cam.shake(.4); A().play('splashL'); P.spd *= .55; } P.dir.y = Math.max(P.dir.y, .02); P.dir.normalize(); return; }
      var x = p.x - h.x * P.radius, y = p.y - h.y * P.radius, z = p.z - h.z * P.radius; if (h.box && h.box.smash && P.spd > 24) { h.box.smash(P); P.spd *= .92; return; }
      if (k > 34 && P.mode === 'fly' && k > P.spd * .62) { // flat into it: the suit takes it, the wall does not
        if (h.y > .75) { P.vel.set(P.dir.x * 6, -k, P.dir.z * 6); touchdown(k); return; } P.spd = 0; P.vel.set(h.x, h.y, h.z).multiplyScalar(9); P.vel.y += 3; setMode('air'); S.stun = .42; F.sparks(x, y, z, h.x, h.y, h.z, 30, { speed: 13 }); F.puff(x, y, z, 10, { s0: .6, s1: 3.4, speed: 4, col: [.4, .38, .35] }); F.chips(x, y, z, h.x, h.y, h.z, 16, [.18, .17, .15], { speed: 9 }); F.mark(x, y, z, h.x, h.y, h.z, 3.2, .1, 40); Cam.shake(.7); Cam.kick(.06, 0, .05); A().play('landH'); SR.haptic('boom', .8); return; }
      if (P.mode === 'fly') { v0.set(h.x, h.y, h.z); var into = -P.dir.dot(v0); if (into > 0) { P.dir.addScaledVector(v0, into + .04).normalize(); P.spd *= 1 - Math.min(.5, into) * .5; } }
      if (k > 3 && Math.random() < .7) { F.sparks(x, y, z, h.x, h.y, h.z, 4 + k * .3, { speed: 7 }); if (Math.random() < .3) A().play('scrape', { vol: .5 }); Cam.shake(Math.min(.12, k * .008)); }
    }

    // ---------------------------------------------------------------- fists
    // where one goes: on a giant the nearest place that can be hurt, on anybody else the middle of them. f.leap: come from further off
    var gr = new V3(); function grip(f) { var q = f.grip && f.grip(P.cpos, gr); if (q) return q; gr.copy(f.c); return f.r; }
    function melee() {
      var A0 = C.aim, best = null, bs = 1e9; if (P.mode !== 'ground' && (P.height > 5 && Cam.pitch < -.42 || P.height > 9 && !near())) { startDive(); return; }
      for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f.ghost) continue; var r = grip(f); v0.subVectors(gr, P.cpos); var d = v0.length() - r, a = v0.normalize().angleTo(Cam.fwd); if (d > TF.lunge + (f.leap || 0) || a > .9) continue; var s = d + a * 14; if (s < bs && W.los(P.cpos.x, P.cpos.y, P.cpos.z, gr.x, gr.y, gr.z)) { bs = s; best = f; } }
      S.punchT = 0; S.punchS = -S.punchS; if (best) { S.lunge = best; S.lungeT = 0; P.safe = Math.max(P.safe, .5); if (P.mode === 'fly') setMode('air'); grip(best); burst(v0.subVectors(gr, P.cpos).normalize()); A().play('dash', { vol: .7 }); } else { A().play('whoosh'); v0.copy(Cam.fwd).setY(0).normalize(); P.vel.addScaledVector(v0, 6); }
      function near() { for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive) continue; var r = grip(f); if (gr.distanceTo(P.cpos) - r < TF.lunge + (f.leap || 0)) return true; } return false; }
    }
    P.melee = melee;
    function stepLunge(dt) {
      var f = S.lunge, fr = grip(f); S.lungeT += dt; v0.copy(gr).sub(P.pos); v0.y -= HIP; var d = v0.length(), reach = fr + .95; P.yaw = Math.atan2(v0.x, v0.z);
      if (d <= reach || S.lungeT > .55) { S.lunge = null; if (d <= reach + .8 && f.alive) { v0.normalize(); if (v0.y < .1) v0.y = .1; var at = v1.copy(P.pos).setY(P.pos.y + 1.25).addScaledVector(v0, d - fr * .7).clone(); C.hit(f, TF.punch, { kind: 'punch', from: P.cpos.clone(), dir: v0.clone().setY(v0.y + .25).normalize(), at: at, force: 15 }); F.arcs(at.x, at.y, at.z, 1.6, 4); F.ring(at.x, at.y, at.z, .2, 2.6, .22, [1.6, 3, 6], { n: v0, a: .8 }); F.sparks(at.x, at.y, at.z, v0.x, v0.y, v0.z, 18, { speed: 12 }); F.light(at, 26, .2, [.6, .8, 1], 14); SR.hitstop(.085); Cam.shake(.38); Cam.kick(.03, S.punchS * .03, S.punchS * .03); Cam.punch(-3); A().play('punch'); SR.haptic('hit', 1.4); } P.vel.multiplyScalar(.12); return; }
      v0.normalize(); P.vel.copy(v0).multiplyScalar(Math.min(52, d / dt * .8)); if (grounded()) { P.vel.y = 0; if (Math.abs(v0.y) > .35) { setMode('air'); P.pos.y += .1; } else { W.move(P.pos, P.vel.x * dt, P.vel.z * dt, .34, 1.75); stick(dt); return; } } solidMove(dt);
    }
    function startDive() { var s = C.aim, g; v0.subVectors(s.p, P.cpos); if (v0.y > -4 || s.t > 160) { v0.copy(Cam.fwd).setY(0).normalize().multiplyScalar(6); g = W.floor(P.pos.x + v0.x, P.pos.y, P.pos.z + v0.z, fl); S.diveTo.set(P.pos.x + v0.x, g.y, P.pos.z + v0.z); } else S.diveTo.copy(s.p); setMode('dive'); S.diveT = 0; P.safe = 2; Cam.punch(6); A().play('diveCry'); }
    function stepDive(dt) {
      S.diveT += dt; v0.copy(S.diveTo).sub(P.pos); v0.y -= .4; var d = v0.length(); v0.normalize(); P.dir.copy(v0); if (S.diveT < .2) { P.vel.multiplyScalar(1 - 6 * dt); P.vel.y = M.damp(P.vel.y, 7, 9, dt); solidMove(dt); return; }      // a breath at the top
      P.spd = M.damp(P.vel.length(), 105, 5, dt); P.vel.copy(v0).multiplyScalar(P.spd); var h = solidMove(dt), g = W.floor(P.pos.x, P.pos.y + .8, P.pos.z, fl); if (h || d < P.spd * dt * 1.5 || P.pos.y - g.y < .4 || S.diveT > 3) { if (g.water || h && h.water) { setMode('air'); F.splash(P.pos.x, g.y, P.pos.z, 4); F.ring(P.pos.x, g.y + .2, P.pos.z, .5, 10, .5, [.7, .78, .8], { look: 1, a: .6 }); C.blast(P.pos, TF.slamR, TF.slam, { kind: 'dive', force: 12 }); P.vel.set(0, 12, 0); S.liftT = .4; Cam.shake(.6); A().play('splashL'); } else touchdown(P.spd, true); P.safe = .4; }
    }

    // ---------------------------------------------------------------- weapons
    var o1 = new V3(), d1 = new V3();
    function muzzle(s, out) { return out.copy(suit.fist[s]); }
    function weapons(dt, on, hit) {
      var aim = C.sight(P), can = P.can, busy = S.beam > 0 || S.storm > 0 || S.lunge || P.mode === 'dive' || S.dashT > 0 || S.hardT > .25;
      // sparkcasters: left, right, left, right
      var fire = on('fire') && can.fire && !busy && S.coil < 0; S.fireT -= dt; S.want = fire ? 1 : Math.max(0, (S.want || 0) - dt * 2.2); if (fire && S.armW > .55 && S.fireT <= 0) { S.fireT = 1 / TF.boltRate; S.hand ^= 1; bolt(S.hand ? 'r' : 'l', false); }
      // held in both hands, then let go
      if (on('aim') && can.fire && !busy) { if (S.coil < 0) { S.coil = 0; A().play('coil'); } S.coil = Math.min(TF.heavyT * 1.6, S.coil + dt); S.want = 1; } else if (S.coil >= 0) { if (S.coil > .22 && !busy) { bolt('l', true, M.sat(S.coil / TF.heavyT)); bolt('r', true, M.sat(S.coil / TF.heavyT)); v0.copy(Cam.fwd).multiplyScalar(-7 * S.coil / TF.heavyT); if (!grounded()) P.vel.add(v0); Cam.kick(.05, 0, 0); Cam.punch(6); Cam.shake(.24); SR.haptic('boom', .5); } S.coil = -1; S.want = .55; }
      S.armW = M.approach(S.armW, S.want > 0 ? 1 : 0, S.want > 0 ? 8 : 3.2, dt);
      // sprats: hold to paint, let go to send
      if (can.sprat && P.spratT <= 0 && !busy && on('sprat')) { if (!S.painting) { S.painting = true; S.paintT = 0; P.locks.length = 0; A().play('paintOn'); } S.paintT -= dt; if (S.paintT <= 0) paint(); } else if (S.painting) { S.painting = false; if (!busy) volley(); else P.locks.length = 0; }
      if (S.volley.length) { S.volleyT -= dt; if (S.volleyT <= 0) { S.volleyT = .055; var m = S.volley.shift(); sprat(m); } } P.locks = P.locks.filter(function (f) { return f.alive; });
      if (hit('melee') && can.melee && !busy) melee();
      if (hit('beam') && can.beam && !busy) { if (P.charge >= 1) { S.beam = .001; S.beamT = 0; S.beamOn = false; P.charge -= 1; A().play('beamWind'); SR.emit('beamStart'); } else { A().play('empty'); SR.emit('noCharge'); } }
      if (S.beam > 0) stepBeam(dt);
      if (S.storm > 0) stepStorm(dt, on); else if (hit('storm') && can.storm && P.stormT <= 0 && !busy && G.level && G.level.storm && !(SR.Use && SR.Use.near)) { S.storm = .001; S.stormT = 0; A().play('stormCall'); }
    }
    function bolt(s, heavy, k) {
      muzzle(s, o1); if (W.ray(P.cpos.x, P.cpos.y + .4, P.cpos.z, v0.subVectors(o1, P.cpos).normalize().x, v0.y, v0.z, o1.distanceTo(P.cpos), { noWater: true })) o1.copy(P.cpos).setY(P.cpos.y + .4); C.lead(o1, TF.boltSpeed, v1); d1.subVectors(v1, o1).normalize(); if (d1.dot(Cam.fwd) < .3) d1.copy(Cam.fwd); if (heavy) { d1.x += M.rnd(-.004, .004); d1.y += M.rnd(-.004, .004); d1.normalize(); }
      C.shoot({ p: o1, d: d1, speed: TF.boltSpeed, dmg: heavy ? TF.heavy * (.35 + .65 * k) : TF.bolt, kind: heavy ? 'heavy' : 'bolt', heavy: heavy, r: heavy ? .5 : .24, home: C.aim.foe || C.aim.lock, homeK: heavy ? 3 : 2, blast: heavy && k > .8 ? 3.4 : 0, force: heavy ? 12 : 4 }); S.kick[s] = 0; F.glow(o1.x, o1.y, o1.z, heavy ? 2.2 : .95, [1.8, 3.6, 8], .09); F.arcs(o1.x, o1.y, o1.z, heavy ? .9 : .4, 1); F.light(o1, heavy ? 22 : 9, .1, [.5, .75, 1], heavy ? 16 : 9);
      if (!heavy) { Cam.kick(.0035, s === 'l' ? .002 : -.002, 0); A().play('bolt', { rate: M.rnd(.95, 1.06) }); SR.haptic('fire', .8); } else A().play('heavy'); SR.emit('shot', o1, heavy);
    }
    function paint() {
      S.paintT = .085; if (P.locks.length >= TF.spratMax) return; var best = null, bs = 1e9; for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f.ghost || f.far === false) continue; v0.subVectors(f.aim || f.c, Cam.pos); var L = v0.length(); if (L > TF.spratRange) continue; var a = v0.divideScalar(L).angleTo(Cam.fwd); if (a > .3) continue; var n = 0; for (var j = 0; j < P.locks.length; j++) if (P.locks[j] === f) n++; var need = Math.min(f.lockMax || 6, Math.ceil(f.hp / (TF.sprat * .8))); if (n >= need) continue; var s = a * 3 + n * .6 + L * .001; if (s < bs && W.los(Cam.pos.x, Cam.pos.y, Cam.pos.z, (f.aim || f.c).x, (f.aim || f.c).y, (f.aim || f.c).z)) { bs = s; best = f; } } if (best) { P.locks.push(best); A().play('lock', { rate: 1 + P.locks.length * .035 }); }
    }
    function volley() { var n = P.locks.length; S.volley = n ? P.locks.slice() : [null, null, null, null]; S.volleyT = .06; S.volN = 0; S.volP = C.aim.p.clone(); P.locks.length = 0; P.spratT = TF.spratCool * (n > 5 ? 1 : .75); S.volShow = .7; A().play('hatch'); SR.emit('volley', n); }
    function sprat(f) { var s = S.volN++ % 2 ? 'r' : 'l', by = suit.rig.by['sprat_' + s]; suit.at('sprat_' + s, by.def.pivot, o1); v0.copy(UP).multiplyScalar(13).addScaledVector(Cam.fwd, 6).addScaledVector(Cam.right, (s === 'r' ? 1 : -1) * M.rnd(3, 9)).add(v1.copy(P.vel).multiplyScalar(.7)); v0.y += M.rnd(-2, 3); C.launch({ p: o1, v: v0, foe: f, to: f ? null : v1.copy(S.volP).add(v2.set(M.rnd(-2, 2), M.rnd(-1, 1), M.rnd(-2, 2))).clone(), dmg: TF.sprat, r: 3.6 }); F.puff(o1.x, o1.y, o1.z, 2, { s0: .2, s1: 1.1, a: .5, col: [.8, .78, .76] }); A().play('sprat', { rate: M.rnd(.92, 1.1), vol: .7 }); Cam.kick(.006); SR.haptic('fire'); }
    // the Big Light
    function stepBeam(dt) {
      S.beam += dt; var t = S.beam, big = P.big > 1 ? P.big : 1; if (!S.beamOn) { if (t > TF.beamWind * (big > 1 ? .55 : 1)) { S.beamOn = true; S.beamT = 0; A().play('beamFire'); Cam.shake(.6); Cam.punch(13); Cam.kick(.05); SR.hitstop(.05); if (SR.settings.flashes) SR.R.flash.set(.5, .42, .26); SR.haptic('boom'); F.ring(suit.lens.x, suit.lens.y, suit.lens.z, .3, 7 * big, .35, big > 1 ? [4, 5, 7] : [5, 3.4, 1.4], { n: Cam.fwd, a: .8 }); if (big > 1) { Cam.punch(9); F.light(suit.lens, 180, .7, [.7, .85, 1], 90); A().play('thunder'); } if (!grounded()) P.vel.addScaledVector(Cam.fwd, -9); } return; }
      S.beamT += dt; o1.copy(suit.lens); d1.subVectors(C.aim.p, o1); if (d1.length() < 3 || d1.normalize().dot(Cam.fwd) < .5) d1.copy(Cam.fwd); S.beamD = S.beamD || new V3(); if (S.beamT <= dt * 1.5) S.beamD.copy(d1); S.beamD.lerp(d1, 1 - Math.exp(-13 * dt)).normalize(); if (!grounded()) P.vel.addScaledVector(S.beamD, -5 * dt);
      var ex = C.pierce(o1, S.beamD, TF.beamLen, 1.15 * big, function (f, ft, part) { v2.copy(o1).addScaledVector(S.beamD, ft); C.hit(f, TF.beamDps * dt, { kind: 'beam', from: o1, dir: S.beamD.clone(), at: v2.clone(), force: 7, part: part, tick: true }); if (Math.random() < .5) F.sparks(v2.x, v2.y, v2.z, -S.beamD.x, -S.beamD.y, -S.beamD.z, 4, { speed: 12 }); });
      S.beamP.copy(o1).addScaledVector(S.beamD, ex.t); var e = S.beamP; Cam.shake(dt * 1.5); SR.haptic('beam'); S.beamFx = (S.beamFx || 0) - dt; if (S.beamFx <= 0) { S.beamFx = .045; if (ex.wall) { var w = ex.wall; F.sparks(e.x, e.y, e.z, w.nx, w.ny, w.nz, 10, { speed: 15, size: 1.4 }); F.puff(e.x, e.y, e.z, 2, { s0: .8, s1: 4, speed: 3, col: [.3, .28, .26] }); F.mark(e.x, e.y, e.z, w.nx, w.ny, w.nz, 2.6, 1, 18); F.chips(e.x, e.y, e.z, w.nx, w.ny, w.nz, 3, [.18, .16, .14], { speed: 11 }); if (w.box && w.box.hit) w.box.hit(TF.beamDps * .045, 'beam', e, S.beamD); } else if (ex.wet) { F.steam(e.x, e.y, e.z, v2.set(0, 9, 0), 5, 3); F.splash(e.x, e.y, e.z, 1.6); } F.light(e, 50, .12, [1, .74, .36], 30); C.blast(e, 3.2, 22, { kind: 'beam', force: 6 }); }
      SR.emit('beam', o1, S.beamD, ex.t, dt); if (S.beamT > TF.beamT * (big > 1 ? 1.25 : 1)) { S.beam = 0; S.beamOn = false; P.big = 1; A().play('beamEnd'); SR.emit('beamEnd'); }
    }
    // the storm catch: fist up, wait for it
    function stepStorm(dt, on) {
      S.storm += dt; S.stormT += dt; if (P.tether) { S.stormT = .5; P.vel.multiplyScalar(1 - 3 * dt); if (!P.auto && !on('storm') && !SR.touch) S.storm = 0; return; } if (S.drink > 0) { S.drink -= dt; if (S.drink <= 0) S.storm = 0; return; } P.vel.multiplyScalar(1 - 2.5 * dt); if (Math.random() < dt * 16) { var f = suit.fist.r; v0.set(f.x + M.rnd(-9, 9), f.y + M.rnd(4, 14), f.z + M.rnd(-9, 9)); F.bolt(v0, f, { w: .05, life: .1, k: .6 }); } if (S.stormT > .4 && !P.auto && !on('storm') && !SR.touch) { S.storm = 0; P.stormT = 1; return; }
      if (S.stormT > 1.05) { var fi = suit.fist.r; v0.set(fi.x + M.rnd(-40, 40), Math.min(SR.R.atmos.ceil[0] * .7, fi.y + 260), fi.z + M.rnd(-40, 40)); F.bolt(v0, fi, { w: .9, life: .34, fork: 5, k: 1.6, col: [1.6, 2.6, 5], flick: .05 }); F.bolt(v0, fi, { w: .4, life: .5, fork: 2 }); SR.R.strike(v1.subVectors(fi, Cam.pos).setY(Math.abs(v1.y) + 6), 1.5); if (SR.settings.flashes) SR.R.flash.set(.55, .62, .8); F.light(fi, 130, .6, [.65, .8, 1], 60); A().play('thunder'); A().play('charge'); Cam.shake(.85); Cam.punch(9); SR.hitstop(.09); SR.haptic('boom'); S.drink = .95; P.stormT = TF.stormT; P.charge = P.chargeMax; P.hp = Math.min(P.hpMax, P.hp + 70); P.safe = 1.2;
        for (var i = 0, n = 0; i < G.foes.length && n < 7; i++) { var e = G.foes[i]; if (e.alive && !e.ghost && e.c.distanceTo(P.cpos) < 26) { n++; F.bolt(P.cpos, e.c, { w: .14, life: .3 }); C.hit(e, 60, { kind: 'arc', from: P.cpos.clone(), dir: v1.subVectors(e.c, P.cpos).normalize().clone(), at: e.c.clone(), force: 8 }); } } F.ring(P.cpos.x, P.cpos.y, P.cpos.z, .5, 12, .5, [1.5, 2.6, 5.5], { face: true, a: .7 }); SR.emit('stormCatch'); }
    }
    P.catchStorm = function () { S.storm = .001; S.stormT = 0; };

    // ---------------------------------------------------------------- being hit
    P.hurt = function (dmg, h) {
      if (P.dead || P.safe > 0 || P.god) return; dmg *= SR.diff().hurt * (S.beam > 0 ? .5 : 1); P.hp -= dmg; P.hurtT = 0; SR.R.hurt = Math.min(1, SR.R.hurt + dmg / 45); Cam.shake(Math.min(.5, dmg / 40)); if (h && h.dir) { Cam.kick(-.01, 0, (h.dir.x * Cam.right.x + h.dir.z * Cam.right.z) * -.03); if (h.force && dmg > 12) P.vel.addScaledVector(h.dir, h.force * .8); if (h.at) F.sparks(P.cpos.x - h.dir.x * .4, P.cpos.y + M.rnd(-.3, .5), P.cpos.z - h.dir.z * .4, -h.dir.x, .3, -h.dir.z, 5); } A().play('hurt', { vol: Math.min(1, .3 + dmg / 30) }); SR.haptic('hurt', dmg / 20); SR.emit('hurt', dmg, h); suit.shake = 1;
      if (P.hp <= 0) { P.hp = 0; P.dead = true; S.fell = false; S.beam = S.storm = 0; S.lunge = null; setMode('air'); P.vel.y = Math.max(P.vel.y, 3); F.boom(P.cpos, 3, { noMark: true }); A().play('down'); SR.emit('playerDown'); }
    };
    // thrown: a fist the size of a van has things to say about where you were going
    P.knock = function (v, stun) { S.lunge = null; S.dashT = 0; S.coil = -1; S.painting = false; if (grounded()) P.pos.y += .1; if (P.mode !== 'air') setMode('air'); P.vel.copy(v); S.liftT = .2; S.stun = stun || .35; };
    // it flew into something that moves: n is the way out
    P.bump = function (n, into) { mid.copy(P.pos); mid.y += HIP; if (into > 5) crash({ into: into, x: n.x, y: n.y, z: n.z }, SR.STEP); };
    P.revive = function () { P.dead = false; P.hp = P.hpMax; P.charge = Math.max(P.charge, 1.5); P.safe = 2; S.fell = false; };

    // ================================================================ how it looks, every frame
    var fwdN = new V3(), trail = {}, streakT = 0, jetCol = [1.2, 2.5, 6], wind = null, jets = null, coilS = null, beamS = null;
    P.draw = function (al, dt, real) {
      var pos = actor.root.position; pos.lerpVectors(P.pp, P.pos, al); pos.y += grounded() ? suit.lift : 0; P.cpos.set(pos.x, pos.y + HIP, pos.z); var gnd = grounded(), fly = P.mode === 'fly', fast = M.sat((P.v.length() - 24) / (TF.boost - 24)); P.fast = M.damp(P.fast, fly ? fast : fast * .4, 5, dt); P.lagK = fly ? .016 : .024;
      // acceleration, felt in the body's own frame
      if (dt > 0) { v0.subVectors(P.v, pv).divideScalar(Math.max(dt, 1 / 120)); pv.copy(P.v); if (v0.lengthSq() < 4e4) acc.lerp(v0, 1 - Math.exp(-dt * 14)); }
      var sy = Math.sin(bodyYaw), cyy = Math.cos(bodyYaw), az = acc.x * sy + acc.z * cyy, ax = acc.x * -cyy + acc.z * sy, vz = P.v.x * sy + P.v.z * cyy, vx = P.v.x * -cyy + P.v.z * sy;
      M.spring(sz, M.clamp(az * .030 + vz * .034, -1, 1), 7, .55, dt); M.spring(sx, M.clamp(ax * .030 + vx * .034, -1, 1), 7, .55, dt);
      // which way the body faces: with the view in the air or with a weapon up, otherwise the way it runs
      var firing = S.armW > .05 || S.beam > 0 || S.painting, face = Cam.yaw; if (fly) face = Math.atan2(P.dir.x, P.dir.z); if (fly && Math.abs(P.dir.y) > .93) face = Cam.yaw; if (gnd && !firing) { var hs = Math.hypot(P.vel.x, P.vel.z); face = hs > .6 ? Math.atan2(P.vel.x, P.vel.z) : S.hardT > 0 ? bodyYaw : bodyYaw; } if (S.lunge || S.dashT > 0 && gnd) face = S.lunge ? P.yaw : bodyYaw; if (P.face != null) face = P.face;
      var before = bodyYaw; bodyYaw = M.dampAngle(bodyYaw, face, fly ? 12 : gnd ? 11 : 9, dt); actor.root.rotation.y = bodyYaw; P.yaw = bodyYaw; var tr = dt > 0 ? M.wrap(bodyYaw - before) / dt : 0;
      // the lean: a little with the speed in a hover, all the way over when flying, back on the heels to stop
      flyK = M.damp(flyK, fly || P.mode === 'dive' ? 1 : 0, fly ? 6.5 : 5, dt); var pull = !fly && !gnd ? M.sat(-az / 38) * M.sat(P.v.length() / 26) : 0; brakeK = M.damp(brakeK, pull, pull > brakeK ? 12 : 3.4, dt); boostK = M.damp(boostK, fly ? M.smooth(M.inv(TF.cruise * 1.02, TF.boost * .95, P.spd)) : 0, 4, dt); riseK = M.damp(riseK, gnd ? 0 : M.sat((P.v.y - 3) / 8) * (1 - flyK), 5, dt);
      var hp = M.clamp(sz.x * .36, -.5, .5) - brakeK * .5, hr = M.clamp(sx.x * .34, -.5, .5), pf; fwdN.copy(P.mode === 'dive' ? P.dir : P.v.lengthSq() > 9 ? v0.copy(P.v).normalize() : P.dir); pf = Math.PI / 2 - Math.asin(M.clamp(fwdN.y, -1, 1)) - (P.mode === 'dive' ? 0 : .13 * (1 - boostK));
      M.spring(sb, fly ? M.clamp(-S.turn * (.42 + .5 * fast) - P.side * .045, -1.25, 1.25) : 0, 6.5, .75, dt); if (S.dashT > 0 && S.dashS && !gnd) rollA = S.dashS * (1 - S.dashT / TF.dashT) * Math.PI * 2; else rollA = 0; P.bank = sb.x * flyK * -1;
      q0.setFromAxisAngle(AX, hp * (gnd ? .15 : 1)); q1.setFromAxisAngle(AZ, hr * (gnd ? .15 : 1)); q0.multiply(q1); q2.setFromAxisAngle(AX, pf); q1.setFromAxisAngle(UP, -sb.x); q2.multiply(q1); q0.slerp(q2, M.smooth(flyK)); if (S.dashB && S.dashT > 0 && !gnd) { q1.setFromAxisAngle(AX, -Math.PI * 2 * M.smooth(1 - S.dashT / TF.dashT)); q0.premultiply(q1); } if (rollA) { q1.setFromAxisAngle(AZ, rollA); q0.premultiply(q1); } if (P.dead) { S.tum = (S.tum || 0) + dt * (S.fell ? 0 : 4); q1.setFromAxisAngle(AX, Math.min(1.45, S.tum)); q0.premultiply(q1); } else S.tum = 0; actor.tilt.copy(q0);
      // poses
      airL.to = gnd ? 0 : 1; airL.rate = gnd ? 7 : 9; actor.airborne = !gnd; actor.noFootIK = S.hardT > 0 && gnd; var hard = gnd && S.hardT > .16;
      show('land3', hard ? 1 : 0, hard ? 16 : 3.4); show('crouchUp', gnd && (S.hardT > 0 && S.hardT < .3 || S.softT < .16 || S.launchT > 0) && !hard ? .9 : 0, 9); show('wind', S.beam > 0 && !S.beamOn ? 1 : 0, 6, gnd); show('beam', S.beamOn ? 1 : 0, 13, gnd); show('storm', S.storm > 0 && S.drink <= 0 ? 1 : 0, 6, gnd); show('drink', S.drink > .12 ? 1 : 0, 14, gnd); show('paint', S.painting ? 1 : 0, 7, gnd || fly); S.volShow = Math.max(0, (S.volShow || 0) - dt); show('volley', S.volShow > .1 && !fly ? 1 : 0, 9, gnd); show('dive', P.mode === 'dive' && S.diveT > .12 || S.lunge && S.lungeT > .03 ? 1 : 0, 11, gnd); show('brace', S.coil >= 0 && !fly && !gnd ? .85 : 0, 6); show('stand', P.pose === 'stand' ? 1 : 0, 3);
      var hs2 = gnd ? Math.hypot(P.v.x, P.v.z) : 0, mv = hs2 > .3 ? Math.atan2(P.v.x, P.v.z) : bodyYaw; actor.drive({ speed: hs2, dir: M.wrap(mv - bodyYaw), strafe: firing ? 1 : 0, ready: firing || S.fightT > 0 ? 1 : 0, stealth: 0, sprint: hs2 > 7 ? 1 : 0, turnRate: tr, accel: az * .3 });
      var ap = Cam.pitch, ay = M.wrap(Cam.yaw - bodyYaw); if (fly) { ap = .55; ay = M.clamp(ay, -.6, .6); } else if (gnd && !firing) { ap *= .4; ay = M.clamp(ay, -.9, .9) * .4; } actor.aimW = S.hardT > 0 || P.mode === 'dive' || S.beam > 0 ? .3 : 1; actor.setAim(M.clamp(ap, -.9, .9), M.clamp(ay, -1.1, 1.1));
      // the arms
      arm('l', dt); arm('r', dt); actor.fists.l = M.damp(actor.fists.l, S.armW > .3 || boostK > .5 || hard || S.beam > 0 ? .95 : 0, 12, dt); actor.fists.r = M.damp(actor.fists.r, S.armW > .3 || boostK > .5 || hard || S.beam > 0 || S.storm > 0 || P.mode === 'dive' || S.lunge ? .95 : 0, 12, dt);
      if (S.lunge === null && S.punchT < .3 && S.punchT > 0 && !actor.moveOf('cross') && !actor.moveOf('jab') && S.punchM !== S.punchS) { S.punchM = S.punchS; actor.move(S.punchS > 0 ? 'cross' : 'jab', { speed: 1.25 }); } if (S.punchT > .4) S.punchM = 0;
      // what opens
      var w = suit.want; w.vane = gnd ? 0 : fly ? .35 + .5 * M.sat(Math.abs(sb.x)) + (P.spd > 60 ? -.25 * boostK : .15) : .62 + brakeK * .5; if (S.dashT > 0) w.vane = 1.1; w.flap = gnd ? 0 : fly ? .25 : .7 + brakeK * .4; w.pod = gnd ? 0 : 1; suit.podA = M.damp(suit.podA || 0, fly ? 0 : -.55 - brakeK * .5 + sz.x * .3, 8, dt); w.fork = S.armW > .1 || S.coil >= 0 || S.storm > 0 ? 1 : 0; w.shade = S.beam > 0 ? 1 : S.painting ? .3 : 0; w.hatch = S.painting || S.volley.length || S.volShow > .25 ? 1 : 0; w.visor = P.visor || 0; suit.steer = sb.x; suit.shake = M.damp(suit.shake || 0, fast * .6 + (S.beam > 0 ? 1 : 0), 6, dt);
      actor.update(dt); glow(dt); effects(dt, gnd, fly, fast); mode(gnd, fly, dt); sounds(dt, gnd, fly, fast);
    };
    function arm(s, dt) { // the forearm along the aim, thrown back by every shot
      var h = hands[s], sg = s === 'l' ? 1 : -1, w = S.armW, coil = S.coil >= 0 ? M.sat(S.coil / TF.heavyT) : 0, k = S.kick[s], rec = k < .03 ? k / .03 : Math.exp(-(k - .03) * 13); if (P.mode === 'fly' && S.coil < 0 && s === 'l' && !(S.want > 0 && S.hand === 0)) w *= .25; if (S.beam > 0 || S.storm > 0 || S.lunge || S.painting && S.coil < 0) w = 0; h.w = M.damp(h.w, w, 14, dt); if (h.w < .004) { h.w = 0; return; }
      var b = actor.bones['upperarm_' + s]; b.getWorldPosition(v0); v1.subVectors(C.aim.p, v0); if (v1.length() < 2.5 || v1.normalize().dot(Cam.fwd) < .2) v1.copy(Cam.fwd); d1.copy(v1); var reach = .50 - rec * .13 - coil * .10; h.p.copy(v0).addScaledVector(v1, reach).addScaledVector(Cam.right, -sg * (-.03 + coil * .10)).addScaledVector(Cam.up, .02 - rec * -.03 - coil * .05); h.pole.set(sg * .75, -.62, -.25);
      var H = palm[s]; v2.copy(Cam.right).multiplyScalar(sg * (1 - coil * .7)).addScaledVector(Cam.up, -.55 + coil * 1.2).addScaledVector(v1, coil * .9); basisQ(q1, v1, v2); basisQ(q2, H.fd, H.palm); h.q.copy(q1).multiply(q2.invert()); h.qw = .9;
    }
    var bm = new T.Matrix4(), bx = new V3(), by = new V3(), bz = new V3(); function basisQ(out, a, h) { bz.copy(a).normalize(); bx.crossVectors(h, bz).normalize(); by.crossVectors(bx, bz); return out.setFromRotationMatrix(bm.makeBasis(bz, by, bx)); }

    function glow(dt) { // the lens, the forks, the bars up the spine, the visor
      var g = suit.mat.userData.u, u = g.uGlow.value, coil = S.coil >= 0 ? M.sat(S.coil / TF.heavyT) : 0, bw = S.beam > 0 ? S.beamOn ? 9 : 1 + 6 * M.sat(S.beam / TF.beamWind) : 0, fl2 = P.dead ? Math.random() * .4 : 1; u[0].w = M.damp(u[0].w, (2.1 + Math.sin(S.bobT * 2.1) * .25 + bw * 2.2) * fl2, 10, dt); u[1].w = M.damp(u[1].w, (S.armW * 1.1 + coil * 7 + (S.storm > 0 ? 3 : 0) + Math.max(Math.exp(-S.kick.l * 9), Math.exp(-S.kick.r * 9)) * 3) * fl2, 20, dt); u[2].w = (2.2 + (S.drink > 0 ? 5 * S.drink : 0)) * fl2; u[3].w = (1.5 + (S.painting ? 1 : 0)) * fl2; g.uCharge.value = P.charge / P.chargeMax; g.uFlash.value = M.damp(g.uFlash.value, S.drink > .5 ? .5 : 0, 12, dt); SR.R.charge = M.damp(SR.R.charge, S.beam > 0 && !S.beamOn ? .8 : S.drink > 0 ? .7 : 0, 6, dt);
    }
    var lensB = F.halo({ pos: new V3(), s: 2.6, col: [2.2, 1.4, .55], k: 0 }), lensH = F.halo({ pos: suit.lens, s: .9, col: [2.2, 1.4, .55], k: 0, far: .01 }), lensL = F.hold({ pos: suit.lens, k: 0, col: [1, .72, .36], r: 9 }), jl = { pos: P.cpos, k: 0, col: [.55, .75, 1], r: 9 }; F.hold(jl);
    function effects(dt, gnd, fly, fast) {
      var j = suit.jet, jd = suit.jetD, thrust = gnd ? 0 : .55 + fast * .7 + M.sat(acc.length() / 60) * .5 + (S.dashT > 0 ? 1 : 0) + riseK * .5; if (P.dead) thrust = Math.random() < .2 ? .5 : 0; jetK = M.damp(jetK, thrust, 14, dt); P.jetK = jetK; var fl = .85 + .3 * Math.random();
      var facing = M.smooth(.5 + 1.4 * v0.subVectors(SR.R.camera.position, suit.lens).normalize().dot(suit.chestF)); var bk = S.beam > 0 ? S.beamOn ? 6 : 4 * M.sat(S.beam / TF.beamWind) : 0; lensH.k = P.dead ? 0 : facing * (.55 + bk); lensH.s = .8 + (S.beam > 0 ? 1.6 : 0); lensB.k = bk * .3 * M.sat(-1.4 * v0.dot(suit.chestF) - .25); lensB.pos.copy(suit.lens).addScaledVector(suit.chestF, 1.5); lensL.k = S.beam > 0 ? 7 : 1.1; jl.k = jetK * 1.5 + (S.coil >= 0 ? 4 : 0);
      if (dt > 0) {
        if (S.beam > 0 && !S.beamOn) for (var i = 0; i < 3; i++) { v0.set(M.rnd(-1, 1), M.rnd(-1, 1), M.rnd(-1, 1)).normalize().multiplyScalar(M.rnd(1.4, 3)); F.p({ x: suit.lens.x + v0.x, y: suit.lens.y + v0.y, z: suit.lens.z + v0.z, vx: -v0.x * 3.4 + P.v.x, vy: -v0.y * 3.4 + P.v.y, vz: -v0.z * 3.4 + P.v.z, life: .27, s0: .05, s1: .015, r: 7, g: 4.4, b: 1.4, tile: F.TILE.STREAK, mode: 1, stretch: .035 }); }
        // close to the ground or the sea, the jets show on it
        var h = P.height; if (!gnd && h < 5 && !P.dead) { var fy = P.pos.y - h, wet = fl2water(); S.wash = (S.wash || 0) - dt * (1.4 - h * .2) * (fly ? 1.8 : 1); if (S.wash <= 0) { S.wash = .055; if (wet) { if (P.v.length() > 22) { F.spray(P.pos.x, fy + .1, P.pos.z, P.v.x * .35, 7, P.v.z * .35, 1.1, 3); F.foam(P.pos.x, fy, P.pos.z, 2.6); } else { F.ring(P.pos.x, fy + .08, P.pos.z, .4, 3.4, .8, [.6, .68, .7], { tile: F.TILE.RIPPLE, look: 1, a: .3 }); F.spray(P.pos.x, fy + .1, P.pos.z, M.rnd(-4, 4), 2.4, M.rnd(-4, 4), .7, 1); } } else F.puff(P.pos.x, fy + .1, P.pos.z, 1, { s0: .4, s1: 2.3, speed: 2.6, a: .32, col: [.45, .42, .38], area: .5 }); } }
        // air going past
        if (fast > .15) { streakT += dt * (10 + 46 * fast); while (streakT > 1) { streakT--; v1.copy(P.v).normalize(); v0.set(M.rnd(-1, 1), M.rnd(-1, 1), M.rnd(-1, 1)); v0.addScaledVector(v1, -v0.dot(v1)).normalize().multiplyScalar(M.rnd(3.2, 15)).addScaledVector(v1, M.rnd(34, 70)).add(SR.R.camera.position); F.p({ x: v0.x, y: v0.y, z: v0.z, vx: -v1.x * 30, vy: -v1.y * 30, vz: -v1.z * 30, life: .7, s0: .022, r: .5 * fast, g: .56 * fast, b: .64 * fast, tile: F.TILE.STREAK, mode: 1, stretch: .11 + .1 * fast, fade: .12 }); } }
        // streamers off the boots, vapour off the shoulders in a hard turn
        var on = !gnd && P.v.length() > 17 && !P.dead; if (on && !trail.l) { trail.l = F.trail({ col: [.55, 1.15, 2.8], w: .075, life: .42, n: 30, gap: .012 }); trail.r = F.trail({ col: [.55, 1.15, 2.8], w: .075, life: .42, n: 30, gap: .012 }); trail.vl = F.trail({ col: [.8, .85, .92], w: .07, life: .55, n: 26, look: 2, a: .28, gap: .02 }); trail.vr = F.trail({ col: [.8, .85, .92], w: .07, life: .55, n: 26, look: 2, a: .28, gap: .02 }); } if (on) { var vk = M.sat(fast * .6 + Math.abs(sb.x) * .9 - .25); trail.l.add(j.l.x, j.l.y, j.l.z, .35 + .65 * fast); trail.r.add(j.r.x, j.r.y, j.r.z, .35 + .65 * fast); trail.vl.add(j.bl.x, j.bl.y, j.bl.z, vk); trail.vr.add(j.br.x, j.br.y, j.br.z, vk); } else if (trail.l) { for (var n in trail) trail[n].end(); trail = {}; }
        if (P.hp < P.hpMax * .35 && Math.random() < dt * 9) { F.puff(P.cpos.x, P.cpos.y + .2, P.cpos.z, 1, { s0: .2, s1: 1.4, col: [.12, .12, .12], a: .5 }); if (Math.random() < .3) F.arcs(P.cpos.x + M.rnd(-.3, .3), P.cpos.y + M.rnd(-.3, .5), P.cpos.z, .5, 1); }
      }
      if (gnd || P.height < 14) F.blob(actor.root.position.x, P.pos.y - (gnd ? 0 : P.height), actor.root.position.z, 1.15 + (gnd ? 0 : P.height * .12));
      function fl2water() { return fl0.water; }
    }
    var fl0 = {}; // jets and the Big Light are drawn with the other ribbons
    P._off = SR.on('ribbons', function () {
      if (!actor.root.visible) return; W.floor(P.pos.x, P.pos.y + .3, P.pos.z, fl0); if (jetK > .02) { var j = suit.jet, jd = suit.jetD, i = 0; ['l', 'r', 'bl', 'br'].forEach(function (k) { var L = (k.length > 1 ? .55 : .78) * jetK * (.8 + .4 * Math.random()), w = k.length > 1 ? .065 : .085; v0.copy(j[k]).addScaledVector(jd[k], L); F.flame(j[k], v0, w * 1.9, [.5, 1.1, 3], Math.min(1, jetK * 1.6), 0); v0.copy(j[k]).addScaledVector(jd[k], L * .6); F.flame(j[k], v0, w * .85, [3.6, 4.8, 7.4], Math.min(1, jetK * 1.6), 0); }); }
      if (S.coil >= 0) { var ck = M.sat(S.coil / TF.heavyT); ['l', 'r'].forEach(function (s) { var f = suit.fist[s]; F.glow(f.x, f.y, f.z, .30 + ck * .42, [.6 * ck, 1.3 * ck, 3.2 * ck], .035, .8); }); if (ck > .4 && Math.random() < ck * .5) F.bolt(suit.fist.l, suit.fist.r, { w: .035, life: .06, jag: .22, k: .8 }); }
      if (S.beamOn) { var e = S.beamP, k = Math.min(1, S.beamT * 9) * Math.min(1, (TF.beamT * (P.big > 1 ? 1.25 : 1) - S.beamT) * 6), o = suit.lens, n = 14; if (!S.bv) S.bv = new Float32Array(n * 3); for (i = 0; i < n; i++) { var u = i / (n - 1); u = u * u; S.bv[i * 3] = o.x + (e.x - o.x) * u; S.bv[i * 3 + 1] = o.y + (e.y - o.y) * u; S.bv[i * 3 + 2] = o.z + (e.z - o.z) * u; } var big = P.big > 1 ? P.big : 1, ww = (.95 + .12 * Math.sin(S.bobT * 71)) * k * big; if (big > 1) { // the storm goes with it
          for (i = 0; i < 3; i++) { var u0 = Math.random() * .7, u1 = u0 + M.rnd(.08, .28), rr = ww * M.rnd(.8, 1.7); v0.lerpVectors(o, e, u0); v1.lerpVectors(o, e, Math.min(1, u1)); v0.x += M.rnd(-rr, rr); v0.y += M.rnd(-rr, rr); v0.z += M.rnd(-rr, rr); v1.x += M.rnd(-rr, rr); v1.y += M.rnd(-rr, rr); v1.z += M.rnd(-rr, rr); F.bolt(v0, v1, { w: .16, life: .09, fork: 1, k: 1.5, jag: .12, col: [1.8, 2.8, 5.4] }); }
          F.strip(S.bv, n, function (i) { return ww * 1.7 * (.12 + .88 * M.smooth(i / 8)); }, [.8, 1.7, 4.6], k * .8, 0); } var nr = function (i) { return k * (.3 + .7 * M.smooth(i / 6)); }; F.strip(S.bv, n, function (i) { return ww * (.14 + .86 * M.smooth(i / 7)); }, big > 1 ? [5.4, 4.4, 3] : [5.2, 3.3, 1.15], nr, 1); F.strip(S.bv, n, function (i) { return ww * 2.6 * (.1 + .9 * M.smooth(i / 8)); }, [.75, .45, .14], function (i) { return nr(i) * .7; }, 0); F.glow(e.x, e.y, e.z, 5.5 * k, [4, 2.6, 1], .035, 1); }
    });
    function mode(gnd, fly, dt) { var m = gnd ? 'ground' : 'hover'; if (fly) m = boostK > .35 ? 'boost' : 'fly'; if (S.coil >= .12) m = 'aim'; if (S.beam > 0) m = P.big > 1 ? 'bigbeam' : 'beam'; if (S.storm > 0) m = P.tether ? 'duel' : 'storm'; if (P.mode === 'dive') m = 'slam'; if (!P.camMode) Cam.mode = m; Cam.look = S.coil >= 0 ? .62 : S.beam > 0 ? .5 : 1; SR.R.speed = M.damp(SR.R.speed, fly ? fly && P.fast * .85 : S.dashT > 0 ? .5 : P.mode === 'dive' ? .8 : 0, 5, dt); Cam.zoom = 0; }
    function sounds(dt, gnd, fly, fast) { if (!SR.Audio) return; if (!wind) { wind = SR.Audio.loop('wind'); jets = SR.Audio.loop('jet'); coilS = SR.Audio.loop('coilHum'); beamS = SR.Audio.loop('beamLoop'); } wind.set(M.sat(P.v.length() / 75) * .85, .7 + fast * .75); jets.set(gnd ? 0 : Math.min(1, .16 + jetK * .3), .8 + fast * .55 + riseK * .1); coilS.set(S.coil >= 0 ? .5 * M.sat(S.coil / TF.heavyT) : S.beam > 0 && !S.beamOn ? .6 : 0, .7 + (S.coil >= 0 ? S.coil : S.beam)); beamS.set(S.beamOn ? .9 : 0, 1); }
    P.dispose = function () { P._off(); actor.dispose(); suit.dispose(); F.drop(lensH); F.drop(lensB); F.drop(lensL); F.drop(jl); for (var n in trail) trail[n].end(); [wind, jets, coilS, beamS].forEach(function (s) { if (s) s.stop(); }); SR.R.speed = SR.R.charge = 0; };
    return P;
  };
})();
