/*
 * Kit on foot (SR.Foot): walking, creeping, running and rolling through the mine, throwing a bolt to draw a guard off, and
 * carrying a stolen part back in both arms. Light gives Kit away (P.lit, from the baked lamps and the guards' own), noise
 * does too: every sound Kit makes goes out as an SR.emit('noise', where, how far it carries).
 *
 *   P = SR.Foot({ body: 'kit' }) · P.place(x, y, z, yaw) · P.carry(suit part names | null) · P.sling(a thing for the back | null) · P.crouch · P.lit · P.bench(on)
 *   P.rush: how much of the running speed is left with both arms full (.70 if nothing is said)
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, W = SR.W, F = SR.FX, Cam = SR.Cam, V3 = T.Vector3, Q4 = T.Quaternion, TF = SR.TUNING.foot, NZ = SR.TUNING.noise;
  var v0 = new V3(), v1 = new V3(), v2 = new V3(), q0 = new Q4(), snd = function (n, o) { if (SR.Audio) SR.Audio.play(n, o); };

  // The soles of his own boots, as his skin has them: the lowest points of each foot and toe toward the heel, the toe and each
  // side, as bone-local places, so the legs can put the drawn sole on the floor and not a guess at it (chars.js, _above)
  function soles(actor) {
    var out = { l: [], r: [] }, best = {}, v = new V3(), dirs = [], pitch, roll;
    for (pitch = -1.2; pitch < 1.3; pitch += .3) for (roll = -.4; roll < .5; roll += .4) dirs.push(new V3(Math.sin(roll), -Math.cos(pitch) * Math.cos(roll), Math.sin(pitch)));
    actor.root.traverse(function (o) {
      if (!o.isSkinnedMesh) return; var sk = o.skeleton, g = o.geometry.attributes;
      for (var i = 0; i < g.position.count; i++) {
        var most = 0, at = -1;
        for (var k = 0; k < 4; k++) { var w = g.skinWeight.getComponent(i, k); if (w > most) { most = w; at = g.skinIndex.getComponent(i, k); } }
        var m = most > .5 && /^(foot|ball)_([lr])$/.exec(sk.bones[at].name); if (!m) continue;
        v.fromBufferAttribute(g.position, i).applyMatrix4(o.bindMatrix);
        var b = best[m[0]] || (best[m[0]] = { side: m[2], inv: sk.boneInverses[at], e: [] });
        for (var d = 0; d < dirs.length; d++) { var far = v.dot(dirs[d]); if (!b.e[d] || far > b.e[d].far) b.e[d] = { far: far, v: v.clone() }; }
      }
    });
    Object.keys(best).forEach(function (j) { var b = best[j], seen = {}; b.e.forEach(function (e) { var id = e.v.x + ' ' + e.v.y + ' ' + e.v.z; if (seen[id]) return; seen[id] = true; out[b.side].push({ bone: j, p: e.v.clone().applyMatrix4(b.inv) }); }); });
    return out.l.length && out.r.length ? out : null;
  }
  SR.Foot = function (o) {
    o = o || {}; var actor = SR.Chars.spawn(o.body || 'kit', {}); actor.isPlayer = true; actor.deep = .20; actor.boots = soles(actor); actor.plant = !!actor.boots; SR.R.scene.add(actor.root); actor.fists = { l: 0, r: 0 };
    var P = { kind: 'foot', actor: actor, pos: new V3(), pp: new V3(), vel: new V3(), cpos: new V3(), v: new V3(), dir: new V3(0, 0, 1), mode: 'ground', yaw: 0, hp: 100, hpMax: 100, hitR: .4, radius: .28, height: 0, fast: 0, bank: 0, lagK: .03, floorY: true, dead: false, frozen: false, crouch: false, lit: 0, noise: 0, carrying: null, canThrow: true, spd: 0, charge: 0, chargeMax: 1 }; P.c = P.cpos;
    var S = { rollT: 0, rollD: new V3(), aim: 0, throwT: 0, cool: 0, crK: 0, idleT: 0, stepN: 0, bench: 0, litS: 0, fall: 0 }, bodyYaw = 0, hands = actor.handAt = { l: { p: new V3(), w: 0, q: null, pole: new V3(.7, -.6, -.2) }, r: { p: new V3(), w: 0, q: null, pole: new V3(-.7, -.6, -.2) } }; P.S = S; P.hands = hands;
    var benchL = actor.layer('bench', { pose: SR.Poses.P.bench, rate: 4, mask: null }), slumpL = actor.layer('slump', { pose: SR.Poses.P.slump, rate: 1.6 });
    P.place = function (x, y, z, yaw) { P.pos.set(x, y == null ? W.ground(x, z, 1e3, 0).y : y, z); P.pp.copy(P.pos); P.vel.set(0, 0, 0); P.yaw = bodyYaw = yaw || 0; actor.root.position.copy(P.pos); actor.root.rotation.y = bodyYaw; actor._fresh = 3; P.cpos.copy(P.pos).setY(P.pos.y + .95); S.fall = 0; };

    // what Kit can be seen by: the lamps on the wall (baked) and any guard's lamp pointed this way
    P.light = function () {
      var l = SR.R.lightAt(P.pos.x, P.pos.y + (P.crouch ? .55 : 1.1), P.pos.z), i; l = M.smooth(M.inv(.10, .52, l));
      for (i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.cone || !f.alive) continue; v0.subVectors(P.cpos, f.cone.pos); var d = v0.length(); if (d > f.cone.len * 1.1) continue; var a = v0.divideScalar(d).dot(f.cone.dir); if (a > .93 && W.los(f.cone.pos.x, f.cone.pos.y, f.cone.pos.z, P.cpos.x, P.cpos.y, P.cpos.z)) l = Math.max(l, (1 - d / (f.cone.len * 1.1)) * M.inv(.93, .97, a) + .35); } if (P.moreLight) l = Math.max(l, P.moreLight(l)); return M.sat(l);
    };
    P.noiseAt = function (r, at) { P.noise = Math.max(P.noise, r); SR.emit('noise', at || P.pos, r, P); };

    P.step = function (dt) {
      var In = SR.In, ctl = !P.frozen && !P.dead && !G.cine, mx = ctl ? In.move.x : 0, my = ctl ? In.move.y : 0, on = function (a) { return ctl && In.down(a); }, hit = function (a) { return ctl && In.pressed(a); }; if (P.auto) { mx = P.auto.x || 0; my = P.auto.y || 0; }
      P.pp.copy(P.pos); S.cool -= dt; P.noise = Math.max(0, P.noise - dt * 9); S.litS -= dt; if (S.litS <= 0) { S.litS = .1; P.litTo = P.light(); } P.lit = M.damp(P.lit, P.litTo || 0, 7, dt); if (SR.Use && ctl) SR.Use.step(dt, P);
      if (hit('crouch')) { if (!P.crouch) P.crouch = true; else if (!W.blocked(P.pos.x, P.pos.y + .3, P.pos.z, .2, 1.3)) P.crouch = false; } var run = on('sprint') && (Math.abs(mx) + Math.abs(my) > .1); if (run && P.crouch && !P.carrying) P.crouch = false;
      var cy = Cam.yaw, sn = Math.sin(cy), cs = Math.cos(cy); v0.set(sn * my - cs * mx, 0, cs * my + sn * mx); var wl = Math.min(1, v0.length()); if (P.auto && P.auto.to) { v0.set(P.auto.to.x - P.pos.x, 0, P.auto.to.z - P.pos.z); wl = v0.length() < .25 ? 0 : 1; v0.normalize(); }
      if (S.throwT > 0 || S.bench > .5) wl = 0;
      // a roll: across a patch of light, or out of somebody's way
      if (hit('jump') && S.rollT <= 0 && !P.carrying && S.bench < .1 && wl > .1) { S.rollT = .58; S.rollD.copy(v0).normalize(); actor.move('roll', { speed: 1.05 }); P.noiseAt(4); snd('whooshS', { vol: .35 }); }
      if (S.rollT > 0) { S.rollT -= dt; var rk = 5.6 * M.smooth(S.rollT / .58 * 2.2); P.vel.x = S.rollD.x * rk; P.vel.z = S.rollD.z * rk; bodyYaw = P.yaw = M.dampAngle(P.yaw, Math.atan2(S.rollD.x, S.rollD.z), 16, dt); }
      else {
        var top = (P.crouch ? TF.sneak : run ? TF.run : TF.walk) * (P.carrying ? P.crouch ? .9 : run ? P.rush || .70 : .85 : 1) * (S.aim > .3 ? .55 : 1) * (P.auto && P.auto.speed || 1); v0.multiplyScalar(wl > 0 ? top * (P.auto ? 1 : 1) : 0); v1.set(v0.x - P.vel.x, 0, v0.z - P.vel.z); var ac = (wl > .05 ? TF.accel : TF.decel) * dt, dl = v1.length(); if (dl > ac) v1.multiplyScalar(ac / dl); P.vel.x += v1.x; P.vel.z += v1.z;
      }
      if (Math.abs(P.vel.x) + Math.abs(P.vel.z) > .001) { // nobody walks off an edge, or down a bank into deep water (W.deep, from the chapter): slide along it instead
        var x0 = P.pos.x, z0 = P.pos.z, drop = function () { var y = W.ground(P.pos.x, P.pos.z, P.pos.y, .5).y; return !S.fall && y < P.pos.y - .5 || !!W.deep && y < P.pos.y && W.deep(P.pos.x, P.pos.z, y); }; W.move(P.pos, P.vel.x * dt, P.vel.z * dt, .28, P.crouch ? 1.1 : 1.72);
        if (drop()) { var x1 = P.pos.x, z1 = P.pos.z; P.pos.z = z0; if (drop()) { P.pos.x = x0; P.pos.z = z1; if (drop()) { P.pos.z = z0; P.vel.multiplyScalar(.2); } } }
      }
      var g = W.ground(P.pos.x, P.pos.z, P.pos.y, .5); S.gy = g.y; if (P.pos.y > g.y + .5 || S.fall) { S.fall -= 22 * dt; P.pos.y += S.fall * dt; if (P.pos.y <= g.y) { P.pos.y = g.y; if (S.fall < -5) { actor.move(S.fall < -9 ? 'hardLand' : 'land'); P.noiseAt(8); snd('landS'); } S.fall = 0; } } else P.pos.y = P.pos.y < g.y ? M.damp(P.pos.y, g.y, 18, dt) : Math.max(g.y, P.pos.y - 5 * dt);
      P.v.copy(P.pos).sub(P.pp).divideScalar(dt); P.spd = Math.hypot(P.v.x, P.v.z);
      var sp = Math.hypot(P.vel.x, P.vel.z); if (S.rollT <= 0) { if (S.aim > .2 || P.face != null) P.yaw = M.dampAngle(P.yaw, P.face != null ? P.face : Cam.yaw, 11, dt); else if (sp > .25) P.yaw = M.approachAngle(P.yaw, M.dampAngle(P.yaw, Math.atan2(P.vel.x, P.vel.z), TF.turn, dt), 9, dt); }
      // a bolt out of the pocket: hold to see where it will land, let go to throw
      if (P.canThrow && !P.carrying && S.bench < .1 && S.cool <= 0) { if (on('fire')) { S.aim = Math.min(1, S.aim + dt * 5); } else if (S.aim > .25) { toss(); S.aim = 0; } else S.aim = Math.max(0, S.aim - dt * 6); } else if (!on('fire')) S.aim = Math.max(0, S.aim - dt * 6); if (S.throwT > 0) S.throwT -= dt;
    };
    // It goes where the eye points. point: that spot (as far as an arm can throw, about 14 m; past that, as far as it goes that way). lob: the throw
    // from one place to another, low enough for a tunnel
    var to = new V3(); function point(out) { var c = SR.R.camera.position, f = Cam.fwd, s = c.distanceTo(P.cpos) * .9, h = W.ray(c.x + f.x * s, c.y + f.y * s, c.z + f.z * s, f.x, f.y, f.z, 24); return out.copy(c).addScaledVector(f, s + (h ? h.t : 24)); }
    function lob(out, a, b) { out.subVectors(b, a); var L = Math.hypot(out.x, out.z), k = Math.min(1, 14 / (L || 1)), t = M.clamp(.10 + L * k / 28, .16, .62); return out.set(out.x * k / t, M.clamp(out.y * k, -4, 4) / t + 10 * t, out.z * k / t); }
    function toss() {
      S.cool = 1.0; S.throwT = .34; actor.playUpper('throw', { cocked: true }); snd('whooshS', { vol: .3 }); var goal = point(new V3()), c0 = P.cpos.clone(); SR.after(.15, function () {
        actor.bones.hand_l.getWorldPosition(v0); v0.y -= P.up || 0; if (v0.distanceTo(c0) > 2) v0.copy(P.cpos).setY(P.cpos.y + .6); var m = SR.Props.make('bolt'); m.position.copy(v0); SR.R.scene.add(m); var hitN = 0; SR.Foes.toss(m, lob(new V3(), v0, goal), 12, { r: .03, ws: 14, bounce: true, land: function (d, im) { SR.Foes.at('boltDrop', d.m.position, { vol: Math.min(1, im * .14), rate: M.rnd(.9, 1.15) }); if (!hitN++) P.noiseAt(13, d.m.position.clone()); F.sparks(d.m.position.x, d.m.position.y, d.m.position.z, 0, 1, 0, 3, { speed: 3 }); } });
      });
    }
    P.hurt = function (dmg, h) { if (P.dead || P.god) return; P.hp -= dmg; SR.R.hurt = Math.min(1, SR.R.hurt + dmg / 40); Cam.shake(.3); actor.flinch(h.dir.x, h.dir.z, .8); snd('hurt', { vol: .6 }); SR.emit('hurt', dmg, h); if (P.hp <= 0) { P.dead = true; SR.emit('playerDown'); } };
    P.revive = function () { P.dead = false; P.hp = P.hpMax; };
    // leaning over the work (build.js moves the hands), or sat against the wall
    P.bench = function (on) { S.benchTo = on ? 1 : 0; }; P.slump = function (on) { slumpL.to = on ? 1 : 0; if (on === 'now') { slumpL.w = 1; } };

    // ---------------------------------------------------------------- a part of the Kettle in both arms
    P.carry = function (part) { // { mesh, hold } an object to hold: its origin in its middle, +Z away from the chest; hold: see carryPose
      if (P.carrying && P.carrying.mesh.parent) P.carrying.mesh.parent.remove(P.carrying.mesh); P.carrying = part; if (part) { SR.R.scene.add(part.mesh); S.carryK = 0; S.aim = 0; }
    };
    // On the back, by its strap: the hands stay free. at: where its middle goes, in the body's own frame when it stands straight (x to the left, y up from the floor, z ahead); turn: about the way up
    var slung = null; P.sling = function (m, at, turn) { if (slung) slung.removeFromParent(); slung = m; if (!m) return; m.position.set(at[0], at[1] - 1.322, at[2] + .02); m.rotation.set(0, turn || 0, 0); actor.bones.spine_03.add(m); };
    // about to throw: the arm goes back past the ear with the bolt in it
    var inHand = null;
    function cock(dt) {
      var on = S.aim > .02 && S.bench < .02; if (!on) { if (inHand) inHand.visible = false; if (S.bench < .02) actor.fists.l = M.damp(actor.fists.l, 0, 12, dt); return; }   // (at the bench the job in hand says how far it closes)
      actor.bones.spine_03.getWorldPosition(chestP); var y = actor.root.rotation.y, k = M.smooth(S.aim); cz.set(Math.sin(y), 0, Math.cos(y)); cx.set(cz.z, 0, -cz.x); v1.copy(chestP).addScaledVector(cz, .10 - .26 * k).addScaledVector(cx, .30 + .06 * k); v1.y += -.05 + .30 * k; hands.l.p.copy(v1); hands.l.q = null; hands.l.w = M.damp(hands.l.w, k, 16, dt); actor.fists.l = k * .7;
      if (!inHand) { inHand = SR.Props.make('bolt'); SR.R.scene.add(inHand); } inHand.visible = true; actor.bones.hand_l.getWorldPosition(v2); actor.bones.middle_01_l.getWorldPosition(v0); inHand.position.lerpVectors(v2, v0, 1.15);
    }
    var cm = new T.Matrix4(), cx = new V3(), cyv = new V3(0, 1, 0), cz = new V3(), chestP = new V3(), carS = { y: { x: 0, v: 0 } }, gripQ = { l: new T.Quaternion(), r: new T.Quaternion() };
    function carryPose(dt) {
      var c = P.carrying; S.carryK = M.damp(S.carryK || 0, c ? 1 : 0, 6, dt); if (!c) { if (hands.l.q === gripQ.l && hands.l.w < .05) hands.l.q = null; if (hands.r.q === gripQ.r && hands.r.w < .05) hands.r.q = null; if (S.carryK > .02) actor.fists.r = M.damp(actor.fists.r, 0, 10, dt); cock(dt); if (S.bench < .02) { if (S.aim <= .02) hands.l.w = M.damp(hands.l.w, 0, S.throwT > 0 ? 20 : 9, dt); hands.r.w = M.damp(hands.r.w, 0, 9, dt); } return; }
      actor.bones.spine_03.getWorldPosition(chestP); var y = actor.root.rotation.y; cz.set(Math.sin(y), 0, Math.cos(y)); cx.set(cz.z, 0, -cz.x); if (Math.abs(carS.y.x - chestP.y) > .6) carS.y.x = chestP.y; M.spring(carS.y, chestP.y, 16, .5, Math.max(.001, dt)); var h = c.hold, k = S.carryK, at = h.at;
      // (hold: at = where its middle goes, from the breastbone; roll and pitch; l, r = each hand's wrist in the part's own frame, where its fingers point and where its palm looks)
      c.mesh.position.copy(chestP).addScaledVector(cx, at[0]).addScaledVector(cz, at[2] + .05 * S.crK).setY(carS.y.x + at[1] + (h.duck == null ? .10 : h.duck) * S.crK); q0.setFromAxisAngle(cyv, y); c.mesh.quaternion.copy(q0); if (h.roll) c.mesh.rotateZ(h.roll); if (h.pitch) c.mesh.rotateX(h.pitch);
      ['l', 'r'].forEach(function (s) { var g = h[s], H = hands[s]; H.p.set(g[0], g[1], g[2]).applyQuaternion(c.mesh.quaternion).add(c.mesh.position); H.w = k; H.q = SR.Chars.handQ(actor.body, s, v1.set(g[3], g[4], g[5]).applyQuaternion(c.mesh.quaternion), v2.set(g[6], g[7], g[8]).applyQuaternion(c.mesh.quaternion), gripQ[s]); H.qw = 1; actor.fists[s] = M.damp(actor.fists[s], h.fist || .3, 8, dt); });
    }

    // in deep shadow a breath of cold light falls on Kit from behind, so the player never loses them. No guard sees by it
    var dim = F.hold({ pos: new V3(), k: 0, col: [.42, .62, 1], r: 3.4, first: true });
    var gv = new V3(), gn = new V3(), dots = 16;
    // and a thin edge of light on the side the nearest lamp or fire is on (js/chars.js, a.edge): Kit in a black corner is an outline, not a flat blue shape
    var side = { d: new V3(0, 0, 1), c: new THREE.Color(), l: 0 }, edD = new V3(0, 0, 1), edC = new THREE.Color(1, .6, .3), edK = 0, edT = 0;
    function outline(dt) {
      var R = SR.R; if (!R.volData) { if (edK) actor.edge(null); edK = 0; return; } edT -= dt; if (edT <= 0) { edT = .1; R.sideOf(P.pos.x, P.pos.y + 1.2, P.pos.z, side); if (!edK) { edD.copy(side.d); edC.copy(side.c); } }
      var k = 1 - Math.exp(-5 * dt); edD.lerp(side.d, k); edC.lerp(side.c, k); edK = M.damp(edK, M.smooth(M.inv(.002, .03, side.l)) * M.lerp(.46, .10, M.smooth(M.inv(.05, .6, P.lit || 0))), 5, dt); actor.edge(edD, edC, Math.max(1e-4, edK));
    }
    P.draw = function (al, dt) {
      var pos = actor.root.position; pos.lerpVectors(P.pp, P.pos, al); S.crK = M.damp(S.crK, P.crouch ? 1 : 0, 9, dt); P.cpos.set(pos.x, pos.y + .95 - .3 * S.crK, pos.z); pos.y += actor.up = P.up = W.riseTo(P.up, pos.x, pos.y, pos.z, dt); P.mid = .95 - .3 * S.crK; var before = bodyYaw; bodyYaw = M.dampAngle(bodyYaw, P.yaw, 22, dt); actor.root.rotation.y = bodyYaw; var tr = dt > 0 ? M.wrap(bodyYaw - before) / dt : 0;
      var sp = P.spd, mv = sp > .2 ? Math.atan2(P.v.x, P.v.z) : bodyYaw, aiming = S.aim > .2; actor.drive({ speed: sp, dir: M.wrap(mv - bodyYaw), strafe: aiming ? 1 : 0, ready: 0, stealth: S.crK, sprint: sp > 4.2 ? 1 : 0, turnRate: tr, accel: 0 }); actor.noHabits = S.bench > .05 || slumpL.w > .05 || !!P.carrying || G.cine || P.still;
      S.bench = M.approach(S.bench, S.benchTo || 0, 2.4, dt); benchL.to = S.bench > .5 ? 1 : 0; var rel = M.wrap(Cam.yaw - bodyYaw); actor.attend = M.damp(actor.attend || 0, P.watch || P.look ? .8 : 0, 5, dt); if (P.watch || P.look) { var lk = P.watch ? actor.toward(P.watch) : P.look; actor.setAim(lk[0], lk[1]); } else actor.setAim(S.bench > .3 ? 0 : M.clamp(Cam.pitch * .5, -.6, .5), S.bench > .3 ? 0 : M.clamp(rel, -1.2, 1.2) * (Math.abs(rel) > 2.2 ? 0 : .7));
      // a throw is the whole of him: wound back onto the rear foot while he takes aim, through onto the front one as he lets go. Only the feet
      // of a man standing still step for it
      var thr = S.throwT > 0, wind = thr ? -1 : S.aim > .02 && S.bench < .02 ? M.smooth(S.aim) : 0; actor.coil = M.damp(actor.coil || 0, wind, thr ? 13 : S.aim > .02 ? 12 : 7, dt);
      actor.coilStep = M.approach(actor.coilStep || 0, wind && sp < .3 ? 1 : 0, wind && sp < .3 ? 4.5 : 3.2, dt);
      actor.update(dt); carryPose(dt); outline(dt); var ht = S.fall ? Math.max(0, P.pos.y - S.gy) : 0; F.blob(pos.x, P.pos.y - ht + (ht ? 0 : P.up), pos.z, 1 + ht * .12, 1.72 * (1 - .32 * S.crK) * Math.max(0, 1 - ht / .9), 1, actor); dim.k = M.damp(dim.k, G.cine || S.bench > .3 ? 0 : .32 * (1 - M.smooth(M.inv(.02, .42, P.lit || 0))), 4, dt); var cs = Math.sin(Cam.yaw), cc = Math.cos(Cam.yaw); dim.pos.set(pos.x - cs * .95 - cc, pos.y + 2.15 - .5 * S.crK, pos.z - cc * .95 + cs);
      // the throw's way through the air
      if (aiming) { actor.bones.hand_l.getWorldPosition(v1); v1.y -= P.up || 0; lob(gv, v1, point(to)); v2.copy(v1); var st = .055, done = false; for (var i = 0; i < 26 && !done; i++) { v0.copy(v2); gv.y -= 20 * st; v2.addScaledVector(gv, st); var d = v0.distanceTo(v2), h = W.ray(v0.x, v0.y, v0.z, (v2.x - v0.x) / d, (v2.y - v0.y) / d, (v2.z - v0.z) / d, d); if (h) { v2.set(h.x, h.y, h.z); done = true; gn.set(h.nx, h.ny, h.nz); F.sign(h.x + h.nx * .09, h.y + h.ny * .09, h.z + h.nz * .09, .26, .26, .04, [1.2, 1.0, .5], { a: .8 * S.aim, w: .02, n: gn }); } if (i & 1) continue; F.line(v0, v2, .012, [1.4, 1.15, .6], .5 * S.aim * (1 - i / 34), 0); } }
      if (!P.camMode) Cam.mode = S.bench > .5 ? 'bench' : aiming ? 'throw' : P.crouch ? 'sneak' : 'foot'; Cam.look = aiming ? .7 : 1; SR.R.speed = M.damp(SR.R.speed, 0, 6, dt);
    };
    actor.onStep = function (s, at, sp) { if (P.spd < .3) return; var r = P.crouch ? NZ.sneak : P.spd > 3.2 ? NZ.run : NZ.walk; if (P.carrying) r *= P.crouch ? 1.1 : 1.35; P.noiseAt(r, P.pos); if (SR.Audio) { var fl = W.floor(at.x, at.y + .4, at.z); SR.Audio.play('step' + (S.surface ? S.surface(at, fl) : 'Stone'), { vol: P.crouch ? .10 : P.spd > 3.2 ? .5 : .27, rate: M.rnd(.92, 1.08) }); } };
    P.dispose = function () { P.carry(null); P.sling(null); F.drop(dim); if (inHand) SR.R.scene.remove(inHand); actor.dispose(); };
    return P;
  };
})();
