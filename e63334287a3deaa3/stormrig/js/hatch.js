/*
 * The hatch man (SR.Hatch): a Wrecker who comes on behind a ship's watertight door. What is light rings on it (bolts, rivets, and they
 * hold him up a little); what is heavy takes it away from him, and he is an ordinary man with a spanner again. From the side, from
 * behind, and while he strikes, he has nothing in front of him.
 *
 *   SR.Foes.man('hand', x, y, z, { hatch: true })
 *   man.hatch                 the door, while he has it
 *   man.hatch.hurt(dmg, hit)  a blow at him: true when the door took it
 *   man.hatch.lose(v)         it leaves his hands and flies, and takes along whoever stands in the way
 *   man.hatch.yank(d)         the heavy suit's hook has it
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, W = SR.W, F = SR.FX, V3 = T.Vector3, E = SR.Foes, X = SR.Hatch = {}, snd = E.at;
  // how much each blow takes out of it, for every point it would have cost the man. What is not in the list (dive, slam, charge, Boil Over …) tears it away at once
  var HOLD = 78, TAKES = { heavy: 1, ram: .6, sprat: 3, beam: 1.2, blast: 3, flame: .5 }, SIDE = .3;
  var v0 = new V3(), v1 = new V3(), v2 = new V3(), tp = new V3(), mI = new T.Matrix4(), q0 = new T.Quaternion(), tq = new T.Quaternion(), e0 = new T.Euler(0, 0, 0, 'YXZ'), GRIP = null;

  function Hatch(m) {
    this.m = m; this.o = SR.Props.make('hatch'); this.hold = HOLD; this.open = 0; this.press = 0; this.rec = 0; this.heat = 0; this.rung = 0; this.took = 9; this.push = new V3(); this.p = new V3(.1, 1.15, .4); this.q = new T.Quaternion(); m.a.root.add(this.o); m.hatch = this;
    this.hand = { l: { p: new V3(), w: 1, q: new T.Quaternion(), qw: .9, pole: new V3(.8, -.6, -.1) }, r: { p: new V3(), w: 0, tool: new T.Quaternion(), pole: new V3(-.7, -.7, -.3) } };
  }
  X.give = function (m) { return new Hatch(m); };
  var HP = Hatch.prototype;

  // does it stand between him and somebody who hits out along d?
  HP.front = function (d) { var m = this.m, a = Math.cos(m.aimP); return !m.line && this.open < .5 && -(d.x * Math.sin(m.yaw) * a + d.y * Math.sin(m.aimP) + d.z * Math.cos(m.yaw) * a) > SIDE; };
  HP.hurt = function (dmg, h) {
    var m = this.m, k = TAKES[h.kind]; if (h.kind === 'arc' || !this.front(h.dir)) return false;
    m.alarm = 1; if (m.onHurt) m.onHurt(0, h);
    if (h.kind === 'bolt' || h.kind === 'rivet') { this.ring(h); return true; }
    this.hold -= dmg * (k == null || h.kind === 'ram' && h.force > 20 ? 9 : k);
    if (this.hold > 0) { if (h.tick) this.glow(h); else this.dent(h); return true; }
    this.lose(v0.copy(h.dir).multiplyScalar(h.tick ? 8 : h.kind === 'sprat' ? 10 : 15).add(v1.set(0, h.kind === 'slam' || h.kind === 'dive' || h.kind === 'boil' ? 9 : 5, 0)), h);
    if (h.kind === 'sprat' || h.tick) { m.stag = .8; m.a.struck(h.dir.x, h.dir.z, .8, true); return true; }      // these take the door and leave the man
    return false;
  };
  // a bolt on it: sparks off to the sides, and it leans on him
  HP.ring = function (h) {
    var p = h.at || this.m.aim, d = h.dir; h.blocked = h.glance = true; this.press = .35; this.rec = Math.min(1, this.rec + .4); this.push.addScaledVector(d, .3); X.sore(p, .4, .4);
    F.sparks(p.x, p.y, p.z, -d.x * .5 + M.rnd(-.7, .7), M.rnd(.1, .8), -d.z * .5 + M.rnd(-.7, .7), 4, { speed: 10 }); if (G.time > this.rung) { this.rung = G.time + .08; snd(Math.random() < .5 ? 'clank' : 'ricochet', p, { vol: .75, rate: M.rnd(.62, .8) }); }
  };
  // a heavy one that it holds: he goes back half a pace, and it hangs a little lower
  HP.dent = function (h) {
    var m = this.m, p = h.at || m.aim, d = h.dir; this.rec = 1; this.took = 0; this.push.x += d.x * (h.force > 11 ? 3.8 : 2); this.push.z += d.z * (h.force > 11 ? 3.8 : 2); m.stag = .35; m.hitT = 0; m.wait = Math.max(m.wait, .5); X.sore(p, .45, .7);
    F.sparks(p.x, p.y, p.z, -d.x, .5, -d.z, 14, { speed: 11 }); F.puff(p.x, p.y, p.z, 2, { s0: .2, s1: 1, a: .35 }); snd('heavyHit', p, { vol: .7, rate: 1.25 }); snd('clank', p, { rate: .5 }); m.a.flinch(d.x, d.z, .8);
  };
  // the Big Light: red, then gone
  HP.glow = function (h) { var m = this.m, p = h.at || m.aim, d = h.dir; this.heat = 1; this.press = .3; m.stag = .15; this.push.x = d.x * 1.2; this.push.z = d.z * 1.2; X.sore(p, .8, .8); if (Math.random() < .4) F.sparks(p.x, p.y, p.z, -d.x, .5, -d.z, 3, { speed: 12 }); };

  // ------------------------------------------------------------------ it goes
  function bowl(d, dt) {      // and whoever stands in its way goes with it
    var p = d.m.position; if (d.took > 2 || d.v.lengthSq() < 45) return; for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (f === d.owner || !f.throwBy || !f.alive || f.rag || f.ghost || f.line || f.hatch) continue; if (v0.subVectors(f.c, p).lengthSq() > .95) continue; d.took++; v1.copy(d.v).normalize(); SR.Combat.hit(f, 22, { kind: 'debris', from: p.clone(), dir: v1.clone(), at: p.clone(), force: 9 }); d.v.multiplyScalar(.7); snd('thud', p); snd('clank', p, { rate: .55 }); }
  }
  HP.lose = function (v, h) {
    var m = this.m, o = this.o; if (m.hatch !== this) return null; m.hatch = null; m.a.brace = 0; if (m.a.handAt === this.hand) m.a.handAt = null; m.a.fists = null; if (o.parent) SR.R.scene.attach(o); else SR.R.scene.add(o);
    v2.crossVectors(v1.set(0, 1, 0), v); if (v2.lengthSq() < .01) v2.set(1, 0, 0); E.toss(o, v, 14, { r: .05, flat: new V3(0, 0, 1), len: .57, w: v2.clone().normalize().add(v1.set(M.rnd(-.4, .4), M.rnd(-.4, .4), M.rnd(-.4, .4))).normalize(), ws: M.rnd(5, 9), each: h ? bowl : null, owner: m, took: 0 });
    m.hitT = 0; if (h) { var p = o.position; F.sparks(p.x, p.y, p.z, v.x, 4, v.z, 24, { speed: 14, size: 1.2 }); F.puff(p.x, p.y, p.z, 4, { s0: .3, s1: 1.7, speed: 2, a: .4 }); snd('heavyHit', p, { rate: .85 }); snd('cellBurst', p, { vol: .5, rate: 1.4 }); X.sore(p, .3, 1.2); SR.emit('hatch', m, h); } return o;
  };
  // the hook has bitten it: it comes flying, and he goes on his face
  HP.yank = function (d) {
    var m = this.m, o; if (!this.front(d)) return null; m.alarm = 1; o = this.lose(v0.copy(d).multiplyScalar(-14).setY(5.5), { kind: 'hook', dir: d }); m.throwBy(v1.copy(d).multiplyScalar(-5).setY(1.6)); return o;
  };

  // ------------------------------------------------------------------ how he goes about it (E.FIGHT asks, when he is not striking)
  X.walk = function (m, P, d) {
    var w = m.hatch, sp = (d > 16 ? 3.3 : 2.1) * (w.press > 0 ? .4 : 1), i, f, g = null, gd = 24, l; m.strafe = true; m.low = false; m.turnTo(P.pos.x, P.pos.z);
    if (d < 46 && P.height < 5) { m.moveS = sp; l = (1.75 + (P.hitR || .4)) * .8; if (m.wait <= 0 || !m.path && d > l + .4) { m.wait = Math.max(m.wait, .3); m.go(P.pos.x, P.pos.z, sp, l); } return; }
    // nobody to walk up to: he goes and stands in front of the nearest one with a gun
    if (m.wait > 0) return; m.wait = M.rnd(.4, .8); for (i = 0; i < G.foes.length; i++) { f = G.foes[i]; if (!f.ranged || !f.alive || f.rag || f.line || f.cover && f.cover !== m && f.cover.alive && f.cover.hatch) continue; l = Math.hypot(f.pos.x - m.pos.x, f.pos.z - m.pos.z); if (l < gd) { gd = l; g = f; } }
    if (g) { g.cover = m; v0.set(P.pos.x - g.pos.x, 0, P.pos.z - g.pos.z).normalize().multiplyScalar(1.15).add(g.pos); if (Math.hypot(v0.x - m.pos.x, v0.z - m.pos.z) > .5) m.go(v0.x, v0.z, 3.1 * (w.press > 0 ? .5 : 1), .3); }
  };
  HP.step = function (dt) { var m = this.m, p = this.push; this.press -= dt; this.heat = Math.max(0, this.heat - dt * 1.5); p.y = 0; if (p.lengthSq() > .02) { W.move(m.pos, p.x * dt, p.z * dt, .3, 1.7); p.multiplyScalar(Math.exp(-7 * dt)); } };

  // ------------------------------------------------------------------ drawn: it hangs on his chest, a little late, and swings out of the way when he strikes
  HP.draw = function (al, dt) {
    var m = this.m, a = m.a, o = this.o, r = a.root, back = !!m.line || m.letGo > 0, hit = m.hitT > 0 && m.hitT < m.hitAt + .32, k = 1 - Math.exp(-(back ? 60 : 15) * dt), e, w = 1 - this.hold / HOLD; var t = this.took += dt, b = a.brace = back || t > .8 ? 0 : M.smooth(M.sat(t / .09)) * (1 - M.smooth(M.sat((t - .32) / .45))); this.open = M.damp(this.open, hit ? 1 : 0, hit ? 13 : 7, dt); this.rec = M.damp(this.rec, 0, 9, dt); e = M.smooth(this.open);
    v0.setFromMatrixPosition(a.bones.spine_03.matrixWorld).applyMatrix4(mI.copy(r.matrixWorld).invert());     // his chest in his own frame, both as they were last drawn
    if (back) { tp.set(0, v0.y - .14, v0.z - .21); tq.setFromEuler(e0.set(.06, Math.PI, 0)); }
    else { tp.set(v0.x * .7 + .10 + .30 * e, v0.y - .20 - .05 * w - .03 * b, v0.z * .7 + .44 - .16 * e - .09 * this.rec - .06 * b); tq.setFromEuler(e0.set(-M.clamp(m.aimP, -.5, .9) * .9 + .16 * this.rec - .2 * b, 1.05 * e + .05, -.20 * w + .25 * e)); }
    this.p.lerp(tp, k); this.q.slerp(tq, k); o.position.copy(this.p); o.quaternion.copy(this.q); if (back) return;
    // his fist on the bar behind it, the arm across
    var h = this.hand.l; a.handAt = this.hand; a.fists = a.fists || { l: 1, r: 0 }; a.fists.l = 1; GRIP = GRIP || o.userData.gripL.position; r.updateWorldMatrix(false, false);
    v0.set(GRIP.x + .085, GRIP.y, GRIP.z + .028).applyQuaternion(this.q).add(this.p); h.p.copy(v0).applyMatrix4(r.matrixWorld); q0.copy(r.quaternion).multiply(this.q); SR.Chars.handQ(a.body, 'l', v1.set(-1, 0, 0).applyQuaternion(q0), v2.set(0, 0, -1).applyQuaternion(q0), h.q);
    // the spanner ready beside it, over his shoulder, or it would come through the iron
    h = this.hand.r; h.w = m.gun ? M.damp(h.w, hit || m.hitT > 0 ? 0 : 1, hit ? 22 : 8, dt) : 0; h.p.set(-.34, v0.y * 0 + this.p.y + .10, .10).applyMatrix4(r.matrixWorld); h.tool.copy(r.quaternion).multiply(tq.setFromEuler(e0.set(-1.25 + Math.sin(m.t * 2.1) * .05, -.35, 0)));
  };
  // ------------------------------------------------------------------ a word for whoever goes on shooting at something that only rings
  var told = -99, n = 0; SR.on('begin', function () { told = -99; n = 0; });
  SR.on('dull', function (f) {
    var P = G.player, s = null, ket = P && P.kind === 'kettle'; if (!P || P.dead || G.cine || G.time - told < 22) return;
    if (f.hatch) s = !ket ? 'Bolts only ring on a hatch. Hold {aim} for a heavy one, or come down on him: {melee}' : P.can.hook && n++ % 2 ? 'Rivets only ring on a hatch. Pull it off him with the hook: {sprat}' : 'Rivets only ring on a hatch. Three in a row, {fire}, and it is off him';
    else if (f.kind === 'gunboat') s = 'Her plates shrug off bolts. Hit the gun on her bow, or give her the Big Light: {beam}';
    if (!s) return; told = G.time; SR.Hud.tip(s, 7, function () { return !f.alive || (f.kind === 'gunboat' ? !f.parts.turret.alive : !f.hatch); });
  });

  // where the iron was struck it lights up (one place at a time, in the paint all the props share)
  var sp = new V3(), sk = 0, lit = false; X.sore = function (p, k, r) { if (!SR.Props.mat) return; sp.copy(p); if (k >= sk) { sk = k; SR.Props.mat.userData.u.uHitR.value = r; } };
  SR.on('ribbons', function (dt) { if (sk <= 0 && !lit) return; sk = Math.max(0, sk - dt * 9); lit = sk > 0; v0.copy(sp).applyMatrix4(SR.R.camera.matrixWorldInverse); SR.Props.mat.userData.u.uHit.value.set(v0.x, v0.y, v0.z, sk * 2.4); });
})();
