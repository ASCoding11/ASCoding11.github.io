/*
 * A hero to look at and to play (TL.Hero): the moving body (body.js) with a person on it, its lines, its blows (fight.js adds those), and
 * the hands on the controls when it is the player.
 *   H = TL.Hero('dez', { skin }) · H.place(x, y, z, yaw) · H.play(true|false) the player's or a companion's · H.step(dt) · H.draw(al, dt)
 */
(function () {
  'use strict';
  var T = THREE, M = TL.M, G = TL.G, W = TL.W, Cam = TL.Cam, V3 = T.Vector3, Q4 = T.Quaternion, UP = new V3(0, 1, 0), v0 = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), q0 = new Q4(), q1 = new Q4(), q2 = new Q4(), m4 = new T.Matrix4(), HPI = Math.PI / 2;
  var LAY = ['down', 'low', 'up', 'downM', 'upM', 'rise', 'fall', 'fall2', 'dive', 'tuck', 'layout', 'twist', 'zip', 'crawlA', 'crawlB', 'perch', 'crouch', 'kite', 'swingKick', 'pull', 'cast', 'hold', 'slam', 'slamUp', 'sat'];
  // how each of them carries it: which shapes, how they spin on a good kick, how hard they lean
  var WAY = { marlow: { down: 'downM', low: 'downM', up: 'upM', spins: ['none', 'none', 'half'], lean: .35, stiff: 5, fall: 'fall' }, dez: { down: 'down', low: 'low', up: 'up', spins: ['back', 'twist', 'front', 'layout'], lean: .62, stiff: 9, fall: 'fall2' }, pip: { down: 'down', low: 'low', up: 'up', spins: ['front', 'none', 'twist'], lean: .5, stiff: 7, fall: 'fall' } };
  function basis(out, fwd, up) { v3.crossVectors(up, fwd); if (v3.lengthSq() < 1e-6) v3.set(1, 0, 0); v3.normalize(); v2.crossVectors(fwd, v3).normalize(); return out.setFromRotationMatrix(m4.makeBasis(v3, v2, v2.clone().crossVectors(v3, v2).normalize())); }

  TL.Hero = function (who, o) {
    o = o || {}; var b = TL.Body(who), K = b.K, way = WAY[who], actor = TL.Chars.spawn(o.skin || who, {}); TL.R.scene.add(actor.root); actor.noHabits = false;
    var H = { hero: true, who: who, b: b, actor: actor, K: K, pos: b.p, c: b.c, cpos: new V3(), v: b.v, hp: 100, hpMax: 100, r: .5, alive: true, player: false, floorY: false, mid: .95, bank: 0, fast: 0, height: 0, yaw: 0, flow: 0, kind: who, side: 'hero', dead: false }, w = {}, tilt = new Q4(), hands = actor.handAt = { l: { p: new V3(), w: 0, q: null, pole: new V3(.7, -.5, -.3) }, r: { p: new V3(), w: 0, q: null, pole: new V3(-.7, -.5, -.3) } };
    var lineM = TL.Lines.make(who), lineZ = TL.Lines.make(who), old = { t: 9, p: new V3(), from: new V3(), fall: 0 }, spin = { t: 9, dur: 1, kind: null }, lastLand = 9, landV = 0, crawlPh = 0, gripT = 0, rootY = 0; H.hands = hands; H.lines = [lineM, lineZ];
    LAY.forEach(function (n) { w[n] = 0; actor.layer(n, { pose: TL.Poses.P[n], rate: 99, to: 0 }); });
    H.place = function (x, y, z, yaw) { b.place(x, y, z, yaw); H.cpos.copy(b.c); H.yaw = rootY = yaw || 0; actor.root.position.set(x, y, z); actor.root.rotation.y = rootY; actor._fresh = 3; tilt.identity(); old.t = 9; for (var n in w) w[n] = 0; if (H.player) Cam.snap(yaw, -.12); };
    H.play = function (on) { H.player = on; if (on) { G.player = H; Cam.snap(null, null); } };
    function snd(n, v, r) { if (TL.Audio) { if (H.player) TL.Audio.play(n, { vol: v, rate: r }); else TL.Audio.at(n, b.c, { vol: v * .6, rate: r }); } }
    H.snd = snd; b.ev = function (k, x, y) {
      if (k === 'throw') { gripT = 0; snd('throw_' + who, .5, M.rnd(.94, 1.07)); if (H.player) TL.haptic('tick'); }
      else if (k === 'release') { spinUp(x, y); if (x > .6 && H.player) { H.flow = Math.min(1, H.flow + .1); TL.emit('goodRelease', x); snd('whoosh', .35 + x * .3, 1.1); } }
      else if (k === 'let') { old.t = 0; old.p.copy(b.grip); actor.bones.hand_r.getWorldPosition(old.from); }
      else if (k === 'land') { lastLand = 0; landV = x; if (y) { actor.move('roll', { speed: 1.05 }); b.rollT = .5; } else if (x > 26) actor.move('hardLand', { speed: 1.2 }); if (H.player && x > 8) { Cam.kick(-.04 * Math.min(1.6, x / 18)); Cam.shake(M.sat((x - 14) / 40)); TL.haptic('land', x / 22); } snd(x > 14 ? 'landHard' : 'landSoft', M.sat(x / 24) * .6 + .1); if (x > 10) TL.FX.puff(b.c.x, b.floor + .1, b.c.z, 5, { s: .5, a: .3 }); }
      else if (k === 'zip') { snd('zip', .55, 1); if (H.player) { Cam.punch(5); } } else if (k === 'launch') { snd('whoosh', .6, .9); spinUp(1, true); if (H.player) Cam.punch(7); } else if (k === 'jump' || k === 'wallJump') { snd('jump', .3, M.rnd(.95, 1.05)); if (k === 'wallJump') spinUp(.8, true); }
      else if (k === 'miss' && H.player) TL.emit('noLine'); else if (k === 'bump') { snd('thud', .4); if (H.player) Cam.shake(.25); } else if (k === 'mode') H.modeT = 0;
      if (H.on) H.on(k, x, y); };
    function spinUp(good, kick) { if (!kick || good < .25) return; var l = way.spins, k = l[Math.floor(Math.random() * l.length)]; if (k === 'none') return; spin.kind = k; spin.t = 0; spin.dur = k === 'layout' ? .95 : k === 'twist' ? .8 : .68; H.trick = k; }
    H.trickNow = function () { if (b.mode !== 'air' || spin.t < spin.dur) return false; var l = ['front', 'back', 'twist', 'layout']; spin.kind = l[(H._tk = (H._tk || 0) + 1) % 4]; spin.t = 0; spin.dur = who === 'marlow' ? .95 : who === 'dez' ? .62 : .72; H.flow = Math.min(1, H.flow + (who === 'dez' ? .12 : .07)); snd('whoosh', .3, 1.2); TL.emit('trick', H, spin.kind); return true; };

    // ---------------------------------------------------------------- hands on the controls
    function controls() {
      var In = TL.In, c = b.ctl, ok = !H.frozen && !H.dead && !G.cine, mx = ok ? In.move.x : 0, my = ok ? In.move.y : 0, s = Math.sin(Cam.yaw), q = Math.cos(Cam.yaw); if (H.auto) { H.auto(c); return; } c.x = s * my - q * mx; c.z = q * my + s * mx; c.look.copy(Cam.fwd); c.line = ok && In.down('sprint'); c.dive = ok && In.down('crouch') && b.mode !== 'wall'; if (b.mode === 'wall') { if (ok && In.pressed('crouch')) { b.v.set(b.n.x * 3, 0, b.n.z * 3); b.mode = 'air'; b.wait = .25; } }
      if (!ok) H.jumpB = 0; else if (In.pressed('jump')) { c.jump = true; H.jumpB = H.strike ? .4 : .2; } if (ok && In.pressed('zip')) c.zip = true; if (ok && In.pressed('trick')) H.trickNow(); b.kite = who === 'pip' && ok && In.down('jump') && b.mode === 'air' && b.airT > .22 && (b.kite || b.v.y < 3) && !b.diving && !b.act; if (H.fight && ok) H.fight(In);
    }
    H.step = function (dt) { if (H.player) { if (!TL.In) return; controls(); } else if (H.brain) H.brain(dt); lastLand += dt; H.modeT = (H.modeT || 0) + dt; if (H.stepFight) H.stepFight(dt);
      // a jump pressed a moment too early (still falling, or in the middle of a blow) is kept until there is ground to jump from
      if (H.jumpB > 0 && b.mode === 'ground' && (!H.strike || H.strike.kind === 'strike' && H.strike.hit)) { if (H.strike) H.stopAct(); b.ctl.jump = true; }
      var up = b.ctl.jump; b.step(dt); H.jumpB = up && !b.ctl.jump ? 0 : Math.max(0, (H.jumpB || 0) - dt); b.ctl.jump = false; H.flow = Math.max(0, H.flow - dt * .025); if (H.player) { H.height = b.c.y - (W.hf ? W.terrainH(b.c.x, b.c.z) : 0); } };

    // ---------------------------------------------------------------- the picture of it
    function layers(want, rate, dt) { var k = 1 - Math.exp(-rate * dt), n, sum = 0; for (n in w) { w[n] += ((want[n] || 0) - w[n]) * k; if (w[n] < .002) w[n] = 0; sum += w[n]; } // layers are laid one over another: turn shares into the weights that come out as those shares
      var over = 0; for (var i = LAY.length - 1; i >= 0; i--) { n = LAY[i]; var l = actor.layers[n], rest = 1 - over; l.w = l.to = rest > .001 ? M.sat(w[n] / rest) : 0; over = Math.min(1, over + w[n]); } }
    var want = {}, bodyQ = new Q4(), fwdS = new V3(0, 0, 1);
    H.draw = function (al, dt) {
      var root = actor.root, c = H.cpos.lerpVectors(b.pc, b.c, al), md = b.mode, sp = b.v.length(), hs = Math.hypot(b.v.x, b.v.z), n, rate = way.stiff; for (n in want) want[n] = 0; if (dt > 0) old.t += dt; spin.t += dt; gripT += dt; H.fast = M.sat((sp - 9) / 34); H.floorY = md === 'ground';
      var yaw = b.yaw, air = md !== 'ground'; q0.setFromAxisAngle(UP, yaw); bodyQ.copy(q0); actor.airborne = air && !(md === 'wall' && b.run);
      if (md === 'swing') { // hang from the line: the body in line with it, facing down the arc; arch, hollow, kick
        v0.subVectors(b.grip, c).normalize(); v1.copy(b.v).addScaledVector(v0, -b.v.dot(v0)); if (v1.lengthSq() < .01) v1.set(Math.sin(yaw), 0, Math.cos(yaw)); v1.normalize(); var upv = v2.copy(v0).lerp(UP, 1 - way.lean).normalize().clone(); fwdS.lerp(v1, 1 - Math.exp(-10 * dt)).normalize(); basis(bodyQ, v1.copy(fwdS).addScaledVector(upv, -fwdS.dot(upv)).normalize().clone(), upv);
        var r = M.clamp(b.v.y / Math.max(8, sp), -1, 1); want[way.down] += M.sat(-r * 2.2); want[way.up] += M.sat(r * 2.2); want[way.low] += 1 - M.sat(Math.abs(r) * 2.2); }
      else if (md === 'air') { fwdS.set(Math.sin(yaw), 0, Math.cos(yaw)); if (b.kite) want.kite = 1; else if (b.diving) { var dv = M.sat((-b.v.y - 4) / 14); want.dive = .4 + .6 * dv; want.fall = .6 - .6 * dv; q1.setFromAxisAngle(v3.set(1, 0, 0), dv * 2.25); bodyQ.multiply(q1); rate = 7; } else { var up = M.sat((b.v.y + 2) / 6); want.rise = up; want[way.fall] = 1 - up; q1.setFromAxisAngle(v3.set(1, 0, 0), M.clamp(hs * .012, 0, .4)); bodyQ.multiply(q1); } }
      else if (md === 'zip') { v0.set(b.zipTo.x, b.zipTo.y + 1, b.zipTo.z).sub(c).normalize(); fwdS.set(v0.x, 0, v0.z); if (fwdS.lengthSq() < .001) fwdS.set(Math.sin(yaw), 0, Math.cos(yaw)); fwdS.normalize(); v1.copy(v0).lerp(UP, .25).normalize(); basis(bodyQ, fwdS.clone().addScaledVector(v1, -fwdS.dot(v1)).normalize(), v1.clone()); want.zip = 1; rate = 14; if (b.launchT < .22) { want.zip = .2; want.tuck = .8; } }
      else if (md === 'wall') { if (b.run) { v0.copy(b.v).normalize(); var ve = Math.abs(v0.y); v1.copy(b.n).lerp(UP, .52 * (1 - ve)).normalize(); basis(bodyQ, v0.addScaledVector(v1, -v0.dot(v1)).normalize().clone(), v1.clone()); } else { basis(bodyQ, v0.copy(b.n).negate().clone(), UP); crawlPh += b.v.length() * dt * 2.1; var cs = .5 + .5 * Math.sin(crawlPh); want.crawlA = cs; want.crawlB = 1 - cs; rate = 16; } }
      else { if (H.perched || b.perch) want.perch = 1; else if (lastLand < .34 && landV > 5 && !actor.moveOf('roll') && !actor.moveOf('hardLand')) want.crouch = M.sat(landV / 13) * M.bell(M.sat(lastLand / .34 * .8 + .2)); rate = 13; }
      if (H.strike) { for (n in want) want[n] = 0; rate = 20; } if (H.pose) { for (n in want) want[n] = 0; H.pose(want); rate = Math.max(rate, 14); } 
      // turning over in the air: the shape for it, and the turn itself
      if (spin.t < spin.dur && air) { var u = spin.t / spin.dur, e = M.smooth(u), k = spin.kind, sh = M.smooth(Math.min(u * 5, (1 - u) * 4)); for (n in want) want[n] *= 1 - sh; want[k === 'twist' ? 'twist' : k === 'layout' ? 'layout' : 'tuck'] = sh; rate = 16; q1.setFromAxisAngle(k === 'twist' ? v3.set(0, 1, 0) : v3.set(1, 0, 0), k === 'half' ? 0 : e * Math.PI * 2 * (k === 'back' || k === 'layout' ? -1 : 1)); if (md === 'air') bodyQ.multiply(q1); }
      else if (spin.t < spin.dur && !air) spin.t = 9;
      layers(want, rate, dt);
      // the root turns only about the upright; the rest of the turn is the tilt about the hips
      rootY = M.dampAngle(rootY, yaw, 24, dt); if (md === 'swing' || md === 'zip' || md === 'wall') { v0.set(0, 0, 1).applyQuaternion(bodyQ); if (Math.hypot(v0.x, v0.z) > .3 && md !== 'wall') rootY = M.dampAngle(rootY, Math.atan2(v0.x, v0.z), 18, dt); } H.yaw = rootY; q0.setFromAxisAngle(UP, rootY); q1.copy(q0).invert().multiply(bodyQ); if (air || Math.abs(tilt.w) < .9999) { if (spin.t < spin.dur || md === 'wall' && b.run) tilt.slerp(q1, 1 - Math.exp(-(spin.t < spin.dur ? 60 : 12) * dt)); else tilt.slerp(q1, 1 - Math.exp(-(air ? 9 : 16) * dt)); } if (!air && tilt.angleTo(q1) < .01) tilt.identity(); actor.tilt.copy(tilt);
      root.position.set(c.x, c.y - .95, c.z); if (md === 'wall') { root.position.addScaledVector(b.n, b.run ? .30 : -.06); } root.rotation.y = rootY;
      var gs = md === 'ground' ? hs : md === 'wall' && b.run ? sp : 0, dirA = md === 'ground' && hs > .3 ? M.wrap(Math.atan2(b.v.x, b.v.z) - rootY) : 0; actor.drive({ speed: Math.min(gs, 10.5), dir: dirA, strafe: H.guard ? 1 : 0, ready: H.guard ? 1 : 0, stealth: 0, sprint: gs > 6 ? 1 : 0, turnRate: 0, accel: 0 });
      if (H.player && md === 'ground' && !G.cine) { var rel = M.wrap(Cam.yaw - rootY); actor.setAim(M.clamp(Cam.pitch * .4, -.4, .4), Math.abs(rel) < 1.6 ? rel * .4 : 0); } else actor.setAim(H.lookP || 0, H.lookY || 0);
      // hands: on the line, or free
      var hr = hands.r, hl = hands.l, s = b.side, one = s > 0 ? hr : hl; if (md === 'swing' && !H.pose) { v0.subVectors(b.grip, c).normalize(); var hgt = .62 * actor.hs, k1 = M.smooth(gripT / .09); v1.copy(c).addScaledVector(v0, .95 * actor.hs * .62 + hgt * .35); if (K.hands === 2) { hl.p.copy(v1).addScaledVector(v0, .13); hr.p.copy(v1).addScaledVector(v0, -.06); hl.w = M.damp(hl.w, k1, 22, dt); hr.w = M.damp(hr.w, k1, 22, dt); } else { one.p.copy(v1).addScaledVector(v0, .10); one.w = M.damp(one.w, k1, 26, dt); var oth = one === hr ? hl : hr; oth.w = M.damp(oth.w, 0, 10, dt); } }
      else if (md === 'zip') { v0.set(b.zipTo.x, b.zipTo.y + .9, b.zipTo.z).sub(c).normalize(); v1.copy(c).addScaledVector(v0, .78); v2.set(Math.cos(rootY), 0, -Math.sin(rootY)); hl.p.copy(v1).addScaledVector(v2, .09); hr.p.copy(v1).addScaledVector(v2, -.09); hl.w = hr.w = M.damp(hr.w, b.launchT < .2 ? 0 : 1, 18, dt); } else if (!H.handsBusy) { hl.w = M.damp(hl.w, 0, 11, dt); hr.w = M.damp(hr.w, 0, 11, dt); }
      actor.noFootIK = air; if (H.drawFight) H.drawFight(dt, c); actor.update(dt);
      // the lines themselves, from the real hand
      if (md === 'swing') { (K.hands === 2 ? actor.bones.hand_l : one === hr ? actor.bones.hand_r : actor.bones.hand_l).getWorldPosition(v0); lineM.show(v0, b.grip, M.smooth(gripT / .13), M.sat(1 - gripT / .3) * .5, M.sat(sp / 34) * .5 * (gripT < .5 ? 2 - gripT * 2 : 1) + (H.danger || 0) * 2); } else if (old.t < .34) { v0.copy(old.from).lerp(old.p, M.smooth(old.t / .34) * .9); v0.y -= old.t * old.t * 30; lineM.show(old.p, v0, 1, .5 + old.t * 2, .4); } else if (lineM.on && !H.keepLine) lineM.hide();
      if (md === 'zip') { v1.set(b.zipTo.x, b.zipTo.y, b.zipTo.z); actor.bones.hand_r.getWorldPosition(v0); lineZ.show(v0, v1, M.smooth(b.t / .1), .02, .7); } else if (lineZ.on && !H.keepLine) lineZ.hide();
      if (md === 'ground') TL.FX.blob(c.x, b.floor, c.z, 1); else { var fy = W.floor(c.x, c.y, c.z).y; if (c.y - fy < 14) TL.FX.blob(c.x, fy, c.z, 1 + (c.y - fy) * .06); }
      if (H.player) { var turn = md === 'swing' || md === 'air' ? M.clamp(M.wrap(Math.atan2(b.v.x, b.v.z) - (H._yv == null ? yaw : H._yv)) / Math.max(dt, .001) * .06, -.12, .12) : 0; H._yv = Math.atan2(b.v.x, b.v.z); H.bank = md === 'wall' && b.run ? M.clamp((b.n.x * Cam.right.x + b.n.z * Cam.right.z) * -.14, -.14, .14) : turn; if (!H.camMode) Cam.mode = md === 'ground' ? H.inFight ? H.bigFight ? 'giant' : 'fight' : 'ground' : md === 'swing' ? 'swing' : md === 'zip' ? 'zip' : md === 'wall' ? b.run ? 'wall' : 'crawl' : b.diving ? 'dive' : H.inFight ? H.bigFight ? 'giant' : 'fight' : 'air'; else Cam.mode = H.camMode; TL.R.speed = M.damp(TL.R.speed, M.sat((sp - 22) / 26) * (TL.settings.shake ? 1 : .3), 4, dt); }
    };
    actor.onStep = function (s, at, sp) { if (b.mode !== 'ground' && b.mode !== 'wall' || G.cine && !H.player) return; snd('step', .08 + Math.min(.22, sp * .03), M.rnd(.9, 1.1)); };
    if (TL.Fight) TL.Fight(H); H.dispose = function () { if (H.endFight) H.endFight(); lineM.dispose(); lineZ.dispose(); actor.dispose(); }; return H;
  };
})();
