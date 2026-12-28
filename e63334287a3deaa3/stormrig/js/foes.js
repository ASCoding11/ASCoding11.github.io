/*
 * The Wreckers (SR.Foes): people. A Man is a body that can walk a path, carry a weapon, be hit, fly through the air, lie there and
 * get up again; what goes on in the head is a "brain", a function given to it: FIGHT here, the watchful kind in guard.js.
 * Nobody dies in this game: a beaten Wrecker is out cold.
 *
 *   SR.Foes.man('lampman', x, y, z, { yaw, weapon, brain, hp }) -> the man, already in the level
 *   man.go(x, z, speed) · man.stop() · man.face(yaw) · man.hurt(dmg, hit) · man.throwBy(v)
 *   man.rope(top, wait): he comes in down a rope that hangs from `top`, out of the dark under a high roof
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, W = SR.W, F = SR.FX, C = SR.Combat, V3 = T.Vector3, E = SR.Foes = { list: [] };
  var KINDS = E.KINDS = {
    hand:    { hp: 34, w: 'wrench', walk: 1.35, run: 4.7, acc: .055, range: 24, dmg: 11, mass: 1 },
    lampman: { hp: 40, w: 'carbine', walk: 1.3, run: 4.2, acc: .040, range: 30, dmg: 8, mass: 1, lamp: true },
    stoker:  { hp: 130, w: 'lance', walk: 1.2, run: 2.7, acc: .05, range: 8, dmg: 5, mass: 1.7, stout: true },
    foreman: { hp: 90, w: 'flare', walk: 1.3, run: 4.4, acc: .03, range: 26, dmg: 16, mass: 1.15 }
  };
  var v0 = new V3(), v1 = new V3(), v2 = new V3(), q0 = new T.Quaternion(), tokens = [], snd = function (n, p, o) { if (SR.Audio) SR.Audio.at(n, p, o); }; E.at = snd;

  function Man(kind, x, y, z, o) {
    o = o || {}; var D = this.D = KINDS[kind]; this.kind = kind; this.o = o; this.hpMax = this.hp = (o.hp || D.hp) * SR.diff().hp; this.r = .42; this.half = .45; this.bound = .95; this.alive = true; this.team = 'wreckers';
    this.lift = o.lift || 0; this.post = this.lift ? [x, z] : null;
    this.pos = new V3(x, y, z); this.pp = this.pos.clone(); this.c = new V3(x, y + .95, z); this.aim = new V3(x, y + 1.25, z); this.vel = new V3(); this.yaw = this.face0 = o.yaw || 0; this.want = this.yaw; this.spd = 0; this.mood = 'idle'; this.t = Math.random() * 9; this.id = Math.random();
    var a = this.a = SR.Chars.spawn(kind); a.man = this; a.recoil = 2.8; SR.R.scene.add(a.root); a.root.position.copy(this.pos); a.root.rotation.y = this.yaw; a.quick = D.stout ? .85 : 1; this.wn = o.weapon === undefined ? D.w : o.weapon; if (this.wn) { this.gun = SR.Props.make(this.wn); a.hold(this.gun); } this.ranged = this.wn && this.wn !== 'wrench'; var me = this; a.onLod = function (l) { if (me.gun) SR.Props.far(me.gun, l > 0); if (me.hatch) SR.Props.far(me.hatch.o, l > 0); }; if (o.hatch) SR.Hatch.give(this);
    this.path = null; this.pi = 0; this.moveS = 0; this.down = 0; this.stag = 0; this.wait = Math.random(); this.fireT = M.rnd(.6, 2.2); this.aimT = 0; this.burst = 0; this.brain = o.brain || E.FIGHT; this.aimYaw = 0; this.aimP = 0; this.armed = 0; this.crouch = 0; this.floorT = 0;
    if (D.lamp || o.lamp) { this.cone = F.cone({ pos: new V3(), dir: new V3(0, 0, 1), len: o.lampLen || 13, spread: .30, col: [1.5, 1.15, .62], k: .5 }); this.halo = F.halo({ pos: this.cone.pos, s: .105, far: .10, max: .8, col: [2.8, 2.05, 1.05], k: 1 }); }
    G.actors.push(this); G.foes.push(this);
  }
  E.man = function (kind, x, y, z, o) { if (y == null) y = W.ground(x, z, 1e3, 0).y; return new Man(kind, x, y, z, o); };
  E.Man = Man; var MP = Man.prototype;
  // somebody on our side (or somebody who is only talking): the same body, no weapon, out of the fight. m.say: whose lines move this mouth
  E.cast = {}; E.friend = function (name, x, y, z, o) {
    KINDS[name] = KINDS[name] || { hp: 1e6, w: null, walk: 1.35, run: 4.3, acc: 0, range: 1, dmg: 0, mass: 1 }; var m = E.man(name, x, y, z, Object.assign({ brain: E.IDLE }, o)); G.foes.splice(G.foes.indexOf(m), 1); G.allies.push(m); m.team = 'ours'; m.friend = true; if (m.cone && !(o && o.lamp)) { F.drop(m.cone); F.drop(m.halo); m.cone = null; } E.cast[(o && o.say) || name] = m; return m;
  };
  E.IDLE = function (m, dt) { if (m.script && m.script(m, dt)) return; var p = typeof m.watch === 'function' ? m.watch() : m.watch; if (p) { var at = p.pos || p; if (!m.path) m.turnTo(at.x, at.z); var w = m.a.toward(p); m.aimYaw = M.clamp(w[1], -.95, .95); m.aimP = M.clamp(w[0], -.5, .5); } m.a.attend = M.damp(m.a.attend || 0, m.watch && !m.path ? .7 : 0, 4, dt); };
  SR.on('line', function (id, who) { for (var k in E.cast) { var m = E.cast[k]; if (m.gone || !m.alive || m.rag) continue; var on = k === who; if (on !== !!m.talking) { m.talking = on; m.a.setIdle(on ? (/^(morwenna|vane|tamsin)$/.test(m.kind) ? 'talkF' : Math.random() < .5 ? 'talk' : 'talk2') : m.idle || null, .3); } }
    // Kit's hands talk too, in a scene, when they have nothing else to do
    var P = G.player; if (P && P.actor && (P.gab || G.cine && who === 'kit' && !P.still && !P.carrying)) { P.gab = who === 'kit' && G.cine; P.actor.setIdle(P.gab ? id.charCodeAt(id.length - 1) & 1 ? 'talk' : 'talk2' : null, .35); }
  }); SR.on('begin', function () { }); 

  // ------------------------------------------------------------------ walking
  // a new way there (or the same one again, cheaply). It begins at the middle of the square he is standing on: he only goes there first when he is up
  // against a wall, or he would turn back for a step every time the one he is after has moved
  MP.go = function (x, z, speed, near) {
    this.moveS = speed; this.nearD = near || .35; if (this.dest && Math.hypot(this.dest.x - x, this.dest.z - z) < .6 && this.path) return true; this.dest = { x: x, z: z }; this.path = W.nav ? W.path(this.pos.x, this.pos.z, x, z, 2600, this.pos.y) : [{ x: x, z: z }]; this.pi = this.path && this.path.length > 1 && !this.path.snapped ? 1 : 0; this.stuck = 0; if (!this.path) { this.path = null; this.dest = null; return false; } return true;
  };
  MP.stop = function () { this.path = null; this.dest = null; this.moveS = 0; };
  MP.arrived = function () { return !this.path; };
  MP.turnTo = function (x, z) { this.want = Math.atan2(x - this.pos.x, z - this.pos.z); };
  MP.steer = function (dt) {
    var sp = 0, dir = this.yaw; v0.set(0, 0, 0);
    if (this.path && this.stag <= 0) {
      var p, dx, dz, d; while (this.path) { p = this.path[this.pi]; dx = p.x - this.pos.x; dz = p.z - this.pos.z; d = Math.hypot(dx, dz); if (d >= (this.pi < this.path.length - 1 ? .45 : this.nearD)) break; if (++this.pi >= this.path.length) { this.path = null; this.dest = null; } }
      if (this.path) { v0.set(dx / d, 0, dz / d); sp = this.moveS * (this.a.sc || 1); if (this.pi === this.path.length - 1) sp = Math.min(sp, .5 + d * 3); }
    }
    // keep out of each other's way
    var ox = 0, oz = 0; for (var i = 0; i < G.actors.length; i++) { var b = G.actors[i]; if (b === this || !b.pos || !b.a || b.rag || !b.alive) continue; var ex = this.pos.x - b.pos.x, ez = this.pos.z - b.pos.z, e = ex * ex + ez * ez; if (e < .8 && e > 1e-5 && Math.abs(this.pos.y - b.pos.y) < 1.2) { e = Math.sqrt(e); ox += ex / e * (.9 - e) * 2.4; oz += ez / e * (.9 - e) * 2.4; } }
    var was = this.spd; this.spd = M.approach(this.spd, sp, sp > this.spd ? 9 : 13, dt); this.gain = M.damp(this.gain || 0, (this.spd - was) / dt, 12, dt); if (sp > 0) { this.mx = M.damp(this.mx || 0, v0.x, 9, dt); this.mz = M.damp(this.mz || 0, v0.z, 9, dt); } var L = Math.hypot(this.mx || 0, this.mz || 0) || 1, x = (this.mx || 0) / L * this.spd + ox, z = (this.mz || 0) / L * this.spd + oz, bx = this.pos.x, bz = this.pos.z;
    if (Math.abs(x) + Math.abs(z) > .01) { W.move(this.pos, x * dt, z * dt, .3, 1.7); if (this.path && Math.hypot(this.pos.x - bx, this.pos.z - bz) < this.spd * dt * .25) { this.stuck += dt; if (this.stuck > .8) { this.path = null; this.dest = null; } } else this.stuck = 0; }
    // the floor under the feet: step up and down, or fall
    // (o.lift: how far the ground that is drawn stands above the ground that stops you, where he is posted. It is his only there:
    // gone by 2.5 m from the post, and for good once he has fallen or been thrown)
    var g = W.ground(this.pos.x, this.pos.z, this.pos.y, .5), lf = this.lift && this.lift * M.sat(2.5 - Math.hypot(this.pos.x - this.post[0], this.pos.z - this.post[1])), gy = g.y + lf; if (this.pos.y > gy + .55 || this.fall) { this.lift = 0; gy = g.y; this.fall = (this.fall || 0) - 22 * dt; this.pos.y += this.fall * dt; if (this.pos.y <= gy) { this.pos.y = gy; if (this.fall < -9) this.throwBy(v1.set(0, 0, 0)); this.fall = 0; } } else this.pos.y = this.pos.y < gy ? M.damp(this.pos.y, gy, 18, dt) : Math.max(gy, this.pos.y - 5 * dt);
    this.vel.set((this.pos.x - this.pp.x) / dt, 0, (this.pos.z - this.pp.z) / dt); this.speed = Math.hypot(this.vel.x, this.vel.z);
    if (this.speed > .5 && !this.strafe) this.want = Math.atan2(this.vel.x, this.vel.z); this.yaw = M.approachAngle(this.yaw, M.dampAngle(this.yaw, this.want, 9, dt), this.hatch ? 2.5 : 9, dt);     // (behind a door nobody turns fast: go round him)
  };

  // ------------------------------------------------------------------ every step
  MP.step = function (dt) {
    this.t += dt; this.pp.copy(this.pos); this.wait -= dt; this.stag -= dt; this.fireT -= dt; if (this.line) { this.stepRope(dt); return; }
    if (this.rag) { this.stepRag(dt); return; } if (!this.alive) return;
    if (this.upT > 0) { this.upT -= dt; this.vel.set(0, 0, 0); this.speed = 0; v0.copy(this.pos); W.move(v0, 0, 0, .32, 1.7); v0.y = this.pos.y; this.pos.lerp(v0, 1 - Math.exp(-6 * dt)); } else { this.brain(this, dt); if (this.rag || !this.alive) return; if (this.hatch) this.hatch.step(dt); this.steer(dt); }
    this.c.set(this.pos.x, this.pos.y + .95 - .28 * this.crouch, this.pos.z); this.aim.set(this.pos.x, this.pos.y + 1.28 - .42 * this.crouch, this.pos.z);
    if (SR.Water && SR.Water.on && this.pos.y < SR.Water.level - .7) this.throwBy(v1.set(0, 1, 0));
  };
  MP.stepRag = function (dt) {
    var r = this.a.rag; if (!r) { this.rag = false; return; } this.c.copy(r.p.pelvis); this.aim.copy(r.p.chest); this.pos.copy(r.p.pelvis); this.down += dt;
    var wet = SR.Water && SR.Water.on && r.p.pelvis.y < SR.Water.height(r.p.pelvis.x, r.p.pelvis.z) + .2; if (wet && !this.wet) { this.wet = true; F.splash(r.p.pelvis.x, r.p.pelvis.y, r.p.pelvis.z, 1.5); snd('splashM', r.p.pelvis); if (this.alive) this.out({ kind: 'sea' }, true); }
    if (r.wall > 6 && !this.hitW) { this.hitW = true; splat(this, r); } r.wall = 0;
    if (!this.hitG && this.down > .12 && r.p.pelvis.y - W.ground(r.p.pelvis.x, r.p.pelvis.z, r.p.pelvis.y + .3, .5).y < .32) { this.hitG = true; F.puff(r.p.pelvis.x, r.p.pelvis.y, r.p.pelvis.z, 3, { s0: .3, s1: 1.3, speed: 1.4, a: .4 }); snd('bodyfall', r.p.pelvis); if (this.fell > 2) landed(this, r.p.pelvis); this.skidT = 0; }
    // and skids on for a bit
    if (r.low && this.hitG && !wet) { var o = r.o.pelvis, q = r.p.pelvis, sp = Math.hypot(q.x - o.x, q.z - o.z) / dt; if (sp > 2) { if (!this.skidT) snd('scrape', q, { vol: .3 + .03 * sp, rate: 1.25 }); this.skidT += dt; if (this.skidT % .06 < dt) F.puff(q.x, q.y - .08, q.z, 1, { s0: .25, s1: .8 + .06 * sp, speed: .5, a: .22 }); } }
    if (this.alive && SR.Rag.settled(this.a) && this.down > (this.D.stout ? 1.2 : 1.7)) { var u = SR.Rag.release(this.a); this.pos.set(u.x, W.ground(u.x, u.z, r.p.pelvis.y + .5, .5).y, u.z); this.pp.copy(this.pos); this.a.up = SR.W.rise(this.pos.x, this.pos.y, this.pos.z, true); this.yaw = this.want = u.yaw; this.rag = false; var m = this.a.move('getUp'); this.upT = m ? m.dur * .95 : 1; this.stop(); this.fall = 0; if (this.gun && !this.gun.parent) this.a.hold(this.gun); }
  };
  // thrown against something solid: it shows, it is heard, and it counts
  function splat(m, r) {
    var k = M.sat((r.wall - 6) / 10), p = r.p.chest, x = p.x - r.wx * .15, z = p.z - r.wz * .15; F.puff(x, p.y, z, 4 + k * 6, { s0: .3, s1: 1.3 + k, speed: 1.5 + k * 2, a: .5 }); F.chips(x, p.y, z, r.wx, .25, r.wz, 3 + k * 8, [.40, .33, .26]); snd('thud', p, { vol: .8 + k * .5, rate: .9 - k * .15 }); snd('bodyfall', p, { vol: .5 + k * .5 }); if (k > .2) SR.Cam.quake(p, 1.6 + k * 1.8);
    if (!m.alive) return; m.hp -= 10 + 26 * k; if (m.hp <= 0) m.out({ kind: 'wall', dir: v1.set(r.wx, .3, r.wz).clone(), at: p.clone() });
  }
  // a long way down
  function landed(m, p) { var k = M.sat(m.fell / 9), h = m.fell; m.fell = 0; F.puff(p.x, p.y - .2, p.z, 6 + k * 8, { s0: .4, s1: 1.5 + k, speed: 2 + k * 2, a: .5 }); snd('thud', p, { vol: .9 + k * .5, rate: .85 }); SR.Cam.quake(p, 2 + k * 2); if (!m.alive) return; m.hp -= h * 9; if (m.hp <= 0) m.out({ kind: 'wall', dir: v1.set(0, .4, 0).clone(), at: p.clone() }); }

  // ------------------------------------------------------------------ in by rope
  // The rope drops, then he does, braking over the last couple of metres. Anything that would stagger a man on the ground
  // takes him off it, and he falls the rest of the way (stepRag, landed). Until he shows he is nobody's target (ghost).
  var ropes = [], RL = 14, RV = new Float32Array(RL * 3), RC = [0, 0, 0], GRIP = .27;
  function RA() { var c = SR.R.hemi.color, g = SR.R.hemi.groundColor, i = SR.R.hemi.intensity; return Math.max(.02, (c.g * .5 + g.g * .12) * i + .01); }   // (ribbons are lit by the sky alone, and there is none down here)
  MP.rope = function (top, wait) {
    var a = this.a, g = this.gun; this.line = { t: -(wait || 0), v: 1, y0: this.pos.y, top: top, r: null }; this.pos.y = this.pp.y = top; this.ghost = true; a.root.visible = false; a.airborne = true; if (this.cone) this.cone.k = this.halo.k = 0;
    // whatever he carries is slung on his back
    if (g) { a.hold(null); a.root.add(g); g.position.set(-.05, 1.36, -.19); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(v0.set(-.78, .62, 0), v1.set(0, 0, -1), v2.set(-.62, -.78, 0))); }
    a.fists = { l: 1, r: 1 }; a.handAt = { l: { p: new V3(), w: 1, q: null, pole: new V3(.75, -.1, .25) }, r: { p: new V3(), w: 1, q: null, pole: new V3(-.8, -.7, 0) } }; var l = a.layer('rope'); l.pose = SR.Poses.P.rope; l.w = l.to = 1; l.rate = 7; return this;
  };
  MP.stepRope = function (dt) {
    var l = this.line, a = this.a, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); l.t += dt; if (l.t < 0) return;
    if (!l.r) { l.r = { x: this.pos.x + fx * GRIP, z: this.pos.z + fz * GRIP, top: l.top, y0: l.y0, tip: l.top, v: 3, t: 0, m: this, k: .1, ph: Math.random() * 6, up: 0, li: .24 + 1.1 * SR.R.lightAt(this.pos.x, l.y0 + 3, this.pos.z) }; ropes.push(l.r); F.puff(l.r.x, l.top - .3, l.r.z, 3, { s0: .2, s1: 1.2, speed: .8, a: .35 }); snd('whooshS', v0.set(l.r.x, l.top - 4, l.r.z), { rate: .7 }); }
    if (l.t < .5) return; if (this.ghost) { this.ghost = false; a.root.visible = true; if (this.cone) { this.cone.k = .5; this.halo.k = 1; } snd('scrape', this.pos, { vol: .5, rate: 1.5 }); }
    var h = this.pos.y - l.y0; l.v = Math.min(l.v + 13 * dt, 7.6, 1.6 + Math.sqrt(2 * 11 * Math.max(0, h))); this.pos.y -= l.v * dt; this.vel.set(0, -l.v, 0); this.c.set(this.pos.x, this.pos.y + .95, this.pos.z); this.aim.set(this.pos.x, this.pos.y + 1.28, this.pos.z); this.speed = 0;
    if (this.pos.y <= l.y0) { this.pos.y = l.y0; this.offRope(); this.vel.set(0, 0, 0); a.move('land'); this.upT = .4; F.puff(this.pos.x, this.pos.y + .05, this.pos.z, 5, { s0: .2, s1: 1.1, speed: 1.6, a: .45 }); snd('landS', this.pos); if (this.gun) a.move('drawBack', { stack: true }); }
  };
  // his hands are off it, by choice or not
  MP.offRope = function () { var l = this.line, a = this.a; if (!l) return; this.line = null; this.ghost = false; a.root.visible = true; a.airborne = false; a.ease(.14); a.layer('rope', { to: 0 }); a.fists = null; this.letGo = .22; if (this.cone) { this.cone.k = .5; this.halo.k = 1; } if (this.gun) a.hold(this.gun); if (l.r) { l.r.m = null; l.r.k = .34; l.r.t = 0; } };
  // the ropes themselves: straight where they carry somebody, swinging where they do not, hauled up again afterwards
  SR.on('ribbons', function (dt) {
    for (var i = ropes.length - 1; i >= 0; i--) {
      var r = ropes[i], L, hy = r.m ? r.m.a.root.position.y + 1.5 : null; r.t += dt; if (r.m || r.t < 2.6) { if (r.tip > r.y0 + .04) { r.v += 16 * dt; r.tip = Math.max(r.y0 + .04, r.tip - r.v * dt); } } else { r.up = Math.min(12, r.up + 14 * dt); r.tip += r.up * dt; if (r.tip > r.top) { ropes.splice(i, 1); continue; } } if (!r.m) r.k *= Math.exp(-.7 * dt); L = r.top - r.tip; if (L < .2) continue;
      for (var j = 0; j < RL; j++) { var u = j / (RL - 1), y = r.top - L * u, f = hy == null ? Math.min(1, u * 1.4) : y < hy ? Math.min(1, (hy - y) / 2) : 0, w = r.k * f; RV[j * 3] = r.x + Math.sin(G.time * 4.1 + r.ph - y * .9) * w; RV[j * 3 + 1] = y; RV[j * 3 + 2] = r.z + Math.cos(G.time * 3.3 + r.ph * 2 - y * .7) * w; }
      var q = r.li / RA(); RC[0] = .30 * q; RC[1] = .22 * q; RC[2] = .13 * q; F.strip(RV, RL, .028, RC, 1, 2);
    }
  });
  // thrown: v (m/s) added to how it was moving
  MP.throwBy = function (v, at) {
    this.lift = 0; if (this.line) { this.fell = this.pos.y - this.line.y0; this.offRope(); this.letGo = 0; this.a.handAt = null; } if (this.hatch) this.hatch.lose(v2.copy(v).multiplyScalar(.6).setY(3)); this.hitW = false; this.a._vel = this.vel.clone(); if (this.a.rag) { SR.Rag.push(this.a, v, at); return; } this.a.root.position.copy(this.pos); this.a.root.rotation.y = this.yaw; this.a.weaponPitch = null; this.a.lhWant = null; SR.Rag.start(this.a, v, at, { dead: !this.alive }); this.rag = true; this.down = 0; this.hitG = false; this.aimT = 0; this.burst = 0; drop(tokens, this); if (this.a.rag) this.a.rag.alive = this.alive;
  };
  function drop(l, x) { var i = l.indexOf(x); if (i >= 0) l.splice(i, 1); }
  // how hard each kind of blow throws people (m/s), and how much of it goes up
  var THROW = { punch: [17, .30], ram: [19, .28], reel: [26, .24], slam: [11, .55], dive: [15, .7], sprat: [11, .55], blast: [11, .55], heavy: [11, .35], beam: [13, .2], boil: [12, .4], arc: [8, .4], charge: [15, .4], hook: [0, 0], bolt: [5, .22], rivet: [3.4, .1], rocket: [10, .5], debris: [9, .4] };
  MP.hurt = function (dmg, h) {
    if (this.hatch && this.alive && this.hatch.hurt(dmg, h)) return;
    var th = h.thrown || THROW[h.kind] || [5, .2], d = h.dir, k = th[0] / this.D.mass; if (!this.alive) { if (this.a.rag && !h.tick) SR.Rag.push(this.a, v1.copy(d).multiplyScalar(k * .7).setY(k * th[1] * .8), h.at); else if (h.tick && Math.random() < .2 && this.a.rag) SR.Rag.push(this.a, v1.copy(d).multiplyScalar(3), h.at); return; }
    this.hp -= dmg; this.alarm = 1; if (this.onHurt) this.onHurt(dmg, h); if (this.line && this.hp > 0 && dmg > 4) { v1.copy(d).multiplyScalar(k * .7).setY(1); this.throwBy(v1, h.at); return; } if (h.tick && this.hp > 0) { this.stag = .2; return; }
    if (this.hp <= 0) { this.out(h); v1.copy(d).multiplyScalar(k).setY(Math.max(d.y * k, 0) + k * th[1]); this.throwBy(v1, h.at); return; }
    if (k * (h.blast ? h.force / 9 : 1) > 7) { v1.copy(d).multiplyScalar(k * .8).setY(k * th[1]); this.throwBy(v1, h.at); return; }
    var j = Math.min(1, .45 + dmg / 30); if (dmg > 9 || Math.random() < .4) { this.stag = .3; this.aimT = 0; this.a.struck(d.x, d.z, j, k * (h.blast ? h.force / 9 : 1) > 5.5 || dmg > 16); } else this.a.flinch(d.x, d.z, j);
  };
  MP.out = function (h, quiet) { if (!this.alive) return; this.alive = false; this.hp = 0; drop(tokens, this); if (this.hatch) this.hatch.lose(v2.copy(h && h.dir || v2.set(0, 1, 0)).multiplyScalar(5).setY(3)); if (this.cone) { F.drop(this.cone); F.drop(this.halo); this.cone = null; } if (this.gun) { this.gun.getWorldPosition(v2); this.gun.getWorldQuaternion(q0); this.a.hold(null); SR.R.scene.add(this.gun); this.gun.position.copy(v2); this.gun.quaternion.copy(q0); E.toss(this.gun, v1.copy(h && h.dir || v1.set(0, 1, 0)).multiplyScalar(5).setY(4).add(this.vel), 14); this.gun = null; } if (this.a.rag) this.a.rag.alive = false; if (!quiet) snd('grunt', this.pos); SR.emit('ko', this, h); this.goneT = 26; bodies.push(this); if (bodies.length > (SR.R.q.small ? 8 : 14)) { var b = bodies.shift(); b.goneT = 0; } };
  var bodies = [];

  var _fl = {}, fidgeters = 0;
  // Between bursts a gunman who stays put is not a statue: he moves his weight from one leg to the other, looks to either side, and now and
  // then changes the magazine. Looks only, and on numbers of his own, so the fight's dice fall as they did: each man has his own times.
  function fidget(m, dt, on) {
    var a = m.a, f = m.fid; if (!f) { if (!on) return; f = m.fid = { n: ++fidgeters * 7.31, t: 0, sway: 0, glance: 0, ru: -1, fresh: true }; }
    var rnd = function () { var v = Math.sin(f.n += 1.618) * 43758.5453; return v - Math.floor(v); };
    if (!on) { f.sway = f.glance = 0; f.ru = -1; f.fresh = true; f.t = 0; }
    else {
      f.t -= dt; if (f.t <= 0) { f.t = .55 + rnd() * .9; f.side = f.side > 0 ? -1 : 1; f.sway = f.side * (.035 + rnd() * .045); f.glance = m.cone || rnd() < .3 ? 0 : (rnd() < .5 ? -1 : 1) * (.09 + rnd() * .09); }
      // (one reload at most in a wait, and only one that he has time to finish before he shoots again)
      if (f.fresh && f.ru < 0 && f.t < .5) { f.fresh = false; if (m.wn === 'carbine' && m.fireT > 1.7 && rnd() < .6) f.ru = 0; }
      if (f.ru >= 0) { f.ru += dt / 1.45; f.glance = 0; if (f.ru >= 1) f.ru = -1; }
    }
    a.reloadU = f.ru < 0 ? null : f.ru;
    // (gone quickly when he aims again: the gun has to be where it always was when it fires)
    a.sway = M.damp(a.sway || 0, f.sway, on ? 3.5 : 14, dt); a.glance = M.damp(a.glance || 0, f.glance, on ? 5 : 14, dt);
  }
  // ------------------------------------------------------------------ drawn
  MP.draw = function (al, dt) {
    var a = this.a, P = G.player; if (this.goneT != null) { this.goneT -= dt; if (this.goneT < -5 || this.goneT < 0 && (!inView(this.c) || this.c.distanceTo(SR.R.camera.position) > 90)) { this.dispose(); return; } }
    if (this.line && !a.root.visible) return; if (this.line || this.letGo > 0) this.holdOn(al, dt);
    if (this.o.hush && this.alive && !this.rag && !this.path && !this.friend && (this.seenN = (this.seenN || 0) + 1) > 4 && !inView(this.c)) return;   // standing about where nobody is looking: no need to work out how
    if (!this.rag && this.alive) {
      var y0 = a.root.rotation.y; a.root.position.lerpVectors(this.pp, this.pos, al);
      var pv = SR.W.rise(this.pos.x, this.pos.y, this.pos.z, true); a.up = a.up == null ? pv : M.damp(a.up, pv, 14, dt); a.root.position.y += a.up; a.root.rotation.y = M.dampAngle(a.root.rotation.y, this.yaw, 24, dt); if (this.upT > 0) a.root.rotation.y = this.yaw; var mv = this.speed > .25 ? Math.atan2(this.vel.x, this.vel.z) : this.yaw; this.crouch = M.damp(this.crouch, this.low ? 1 : this.hatch && this.armed > .3 ? .3 : 0, 7, dt);
      // (he leans into a turn, forward as he sets off and back on his heels as he pulls up)
      var way = M.wrap(mv - a.root.rotation.y); if (dt > 0) this.turn = M.damp(this.turn || 0, M.clamp(M.wrap(a.root.rotation.y - y0) / dt, -5, 5), 12, dt);
      // (a man who has fired his gun and stays where he is comes up out of the ready crouch and stands easy; the next time he aims he is
      // back in it at once. Not where the crouch is meant: low cover, a hatch, a rope)
      var ready = this.armed > .3 ? 1 : 0, aiming = this.aimT > 0 || this.burst > 0;
      if (this.aimT > 0) this.fired = false; var waits = this.fired && !this.low && !(this.spot && this.spot.low) && !this.hatch && !this.line && !(this.speed > .25);
      this.ease = aiming ? 0 : M.approach(this.ease || 0, waits ? 1 : 0, 1.4, dt); a.easy = M.smooth(this.ease); ready *= 1 - a.easy;
      a.drive({ speed: this.speed || 0, dir: way, strafe: this.strafe ? 1 : 0, ready: ready, stealth: this.crouch, sprint: this.speed > 4 ? 1 : 0, turnRate: this.turn, accel: (this.gain || 0) * Math.cos(way) });
      if (this.ranged) { a.setUpper(this.aimT > 0 || this.burst > 0 || this.level || this.fired && a._kickT < .45 ? 'aimRifle' : this.speed > 3.4 ? 'sprintRifle' : this.armed > .3 || this.wn === 'lance' ? 'holdRifle' : 'holdRifle', .22); } a.setAim(M.clamp(this.aimP, -.95, 1.0), M.clamp(this.aimYaw + M.wrap(this.yaw - a.root.rotation.y), -1.1, 1.1));   // (against the turn that is drawn, not the step's)
      if (this.hatch) this.hatch.draw(al, dt);
    } else if (this.a.rag && !this.a.rag.frozen) { /* the ragdoll poses it */ }
    if (this.ranged) fidget(this, dt, !this.rag && this.alive && this.ease > .6 && !(this.aimT > 0 || this.burst > 0) && !G.cine && !(this.stag > 0) && !(this.speed > .25));
    a.update(dt); if (this.gone) return;
    // the patch of shade under him; lying, one that comes as he comes to rest and goes as he gets up
    var rag = this.a.rag, near = SR.R.camera.position.distanceToSquared(this.c) < 2500;
    if (rag && near && (!rag.frozen || !this.lay || !this.lay.length)) this.lay = F.lie(a.bones, this.c.y, this.lay);
    this.shade = M.damp(this.shade || 0, rag ? rag.still > 0 || rag.frozen ? 1 : .8 : 0, rag ? 6 : 4, dt);
    if (near && this.lay && this.shade > .02) F.lying(this.lay, this.shade); else if (!rag) this.lay = null;
    if (this.line) F.blob(a.root.position.x, this.line.y0, a.root.position.z, 1); else if (!rag) F.blob(a.root.position.x, a.root.position.y, a.root.position.z, 1, 1.78 * (1 - .32 * this.crouch), 1, a);
    if (this.cone) { var h = a.bones.Head; h.getWorldPosition(this.cone.pos); h.getWorldQuaternion(q0); this.cone.dir.copy(a._headFwd).applyQuaternion(q0).normalize(); this.cone.pos.addScaledVector(this.cone.dir, .135); v2.set(0, 1, 0); this.cone.pos.addScaledVector(v2, .175); this.cone.dir.y -= .12; this.cone.dir.normalize(); }
  };
  // the hands stay on the rope: one over the other, slipping a little
  MP.holdOn = function (al, dt) {
    var h = this.a.handAt; if (!h) return; if (!this.line) { this.letGo -= dt; h.l.w = h.r.w = Math.max(0, this.letGo / .22); if (this.letGo <= 0) this.a.handAt = null; return; }
    var y = M.lerp(this.pp.y, this.pos.y, al), fx = Math.sin(this.yaw) * GRIP, fz = Math.cos(this.yaw) * GRIP, b = Math.sin(this.t * 9) * .015; h.l.p.set(this.pos.x + fx, y + 1.80 + b, this.pos.z + fz); h.r.p.set(this.pos.x + fx, y + 1.44 - b, this.pos.z + fz);
  };
  var fr = new T.Frustum(), pm = new T.Matrix4(), sph = new T.Sphere(), frT = -1; function inView(p) { var c = SR.R.camera; if (frT !== G.time) { frT = G.time; fr.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix, pm.copy(c.matrixWorld).invert())); } sph.center.copy(p); sph.radius = 1.4; return fr.intersectsSphere(sph); } E.inView = inView;
  MP.dispose = function () { this.gone = true; drop(tokens, this); drop(bodies, this); if (this.cone) { F.drop(this.cone); F.drop(this.halo); this.cone = null; } if (this.a.rag) { SR.Rag.list = SR.Rag.list.filter(function (r) { return r !== this.a.rag; }, this); this.a.rag = null; } if (this.gun && this.gun.parent) this.gun.parent.remove(this.gun); this.a.dispose(); };

  // ------------------------------------------------------------------ things that fly off and lie about: tossed weapons, plates, chunks
  var loose = [], ax = new V3(), a1 = new V3(), qs = new T.Quaternion(), qf = new T.Quaternion(), qi = new T.Quaternion(), fl = {};
  E.toss = function (m, v, life, o) { var d = Object.assign({ m: m, v: v.clone(), w: new V3(M.rnd(-1, 1), M.rnd(-1, 1), M.rnd(-1, 1)).normalize(), ws: M.rnd(5, 14), t: 0, life: life || 10, r: .06, up: .7, still: false }, o); loose.push(d); SR.glide(m, true); if (loose.length > 64) { for (var i = 0; i < loose.length - 1 && inView(loose[i].m.position); i++); kill(loose.splice(i < loose.length - 1 ? i : 0, 1)[0]); } return d; };
  // what they lay on is gone
  E.wake = function (x, z, r) { loose.forEach(function (d) { var p = d.m.position; if (d.still && Math.hypot(p.x - x, p.z - z) < r) { d.still = false; d.ws = M.rnd(.5, 2); d.v.set(M.rnd(-.8, .8), M.rnd(.2, 1), M.rnd(-.8, .8)); } }); };
  function kill(d) { if (d.end) d.end(d); if (d.m.parent) d.m.parent.remove(d.m); }
  // d.sink: a big piece (its radius) goes under slowly, with a last hiss, instead of being gone when it meets the water
  function drown(d, p, dt) { var k = Math.exp(-2.4 * dt); d.v.x *= k; d.v.z *= k; d.v.y += (-1.5 - .5 * d.wet - d.v.y) * (1 - Math.exp(-3 * dt)); d.ws *= Math.exp(-1.1 * dt); d.wet += dt; p.addScaledVector(d.v, dt); d.m.quaternion.premultiply(qs.setFromAxisAngle(d.w, d.ws * dt)); if (Math.random() < dt * 7) { var y = SR.Water.height(p.x, p.z); F.foam(p.x + M.rnd(-1, 1) * d.sink, y, p.z + M.rnd(-1, 1) * d.sink, 1.2 * d.sink); if (d.wet < 2) F.steam(p.x + M.rnd(-1, 1) * d.sink, y + .2, p.z + M.rnd(-1, 1) * d.sink, a1.set(0, 2.5, 0), 1, 1.6); } return p.y < SR.Water.level - 1.3 * d.sink - .6; }
  E.stepLoose = function (dt) {
    for (var i = loose.length - 1; i >= 0; i--) { var d = loose[i], p = d.m.position; d.t += dt; if (d.wet) { if (drown(d, p, dt)) { kill(d); loose.splice(i, 1); } continue; } if (d.t > d.life && (!inView(p) || d.t > d.life + 8)) { kill(d); loose.splice(i, 1); continue; } if (d.flat && d.down) lie(d, dt); if (d.still) continue; d.v.y -= 20 * dt; p.addScaledVector(d.v, dt); d.m.quaternion.premultiply(qs.setFromAxisAngle(d.w, d.ws * dt)); if (d.each) d.each(d, dt); if (W.cave && !d.free) rock(d, p); W.floor(p.x, p.y + .4, p.z, fl); var low = d.r + (d.flat ? d.len * .6 * d.up : 0); if (p.y < fl.y + low && (d.v.y <= 0 || fl.water && p.y < fl.y)) { if (fl.water && d.sink) { d.wet = .01; F.splash(p.x, fl.y, p.z, Math.min(3.4, .7 + d.sink * .75)); snd('splashL', p, { vol: Math.min(1, .4 + d.sink * .2) }); d.v.multiplyScalar(.3); continue; } if (fl.water) { F.splash(p.x, fl.y, p.z, Math.min(3, .5 + d.r * 1.2)); kill(d); loose.splice(i, 1); continue; } p.y = fl.y + low; d.down = true; d.fy = fl.y; var im = -d.v.y; d.v.y *= -.32; d.v.x *= .62; d.v.z *= .62; d.ws *= .55; if (im > 2.5) { if (d.land) d.land(d, im); else snd('clank', p, { vol: Math.min(.7, im * .06) }); if (d.r > .5) F.puff(p.x, p.y - d.r, p.z, 4, { s1: 2.5 * d.r }); } if (im < 1.2) { d.still = true; } } }
  };
  // a board does not stay standing on its end: from the first knock on it comes to lie on its broad side (flat: which way that faces; len: half its length)
  function lie(d, dt) { var q = d.m.quaternion, p = d.m.position; ax.copy(d.flat).applyQuaternion(q); d.up = Math.sqrt(Math.max(0, 1 - ax.y * ax.y)); if (d.up < .02) { if (d.still) { p.y = d.fy + d.r; d.flat = null; } return; } qf.setFromUnitVectors(ax, a1.set(0, ax.y < 0 ? -1 : 1, 0)); q.premultiply(qi.identity().slerp(qf, 1 - Math.exp(-(d.still ? 11 : 6) * dt))); if (d.still) p.y = d.fy + d.r + d.len * .6 * d.up; }
  // off the tunnel's wall
  function rock(d, p) { var R = d.r + .04, c = W.caveD(p.x, p.z); if (c >= R || c < -2) return; var gx = W.caveD(p.x + .2, p.z) - W.caveD(p.x - .2, p.z), gz = W.caveD(p.x, p.z + .2) - W.caveD(p.x, p.z - .2), l = Math.hypot(gx, gz) || 1e-6; gx /= l; gz /= l; p.x += gx * (R - c); p.z += gz * (R - c); var vn = d.v.x * gx + d.v.z * gz; if (vn < 0) { d.v.x -= gx * vn * 1.35; d.v.z -= gz * vn * 1.35; if (vn < -3) snd('clank', p, { vol: Math.min(.6, -vn * .05) }); } }
  E.clearLoose = function () { E.cast = {}; loose.forEach(kill); loose.length = 0; bodies.length = 0; tokens.length = 0; ropes.length = 0; };

  // ================================================================== the head: a fight
  var _cv = [], MAXSHOOT = { easy: 2, normal: 3, hard: 4 };
  function sees(m, P) { return W.los(m.pos.x, m.pos.y + 1.45 - .5 * m.crouch, m.pos.z, P.cpos.x, P.cpos.y + .3, P.cpos.z); } E.sees = sees;
  function spot(m, P) { // somewhere to shoot from: in range, in sight, near, behind something, not on top of a friend
    var best = null, bs = -1e9, R = m.D.range, cov = W.coverPts && W.coverPts.length ? W.coverNear(m.pos.x, m.pos.z, 16, _cv) : [], a0 = Math.atan2(m.pos.x - P.pos.x, m.pos.z - P.pos.z);
    for (var i = 0; i < 12; i++) {
      var x, z, cv = null, deck = m.o.area && m.o.area.deck; if (cov.length && i < 6) { cv = cov[Math.floor(Math.random() * cov.length)]; x = cv.x; z = cv.z; } else if (deck) { x = M.rnd(m.o.area.x0, m.o.area.x1); z = M.rnd(m.o.area.z0, m.o.area.z1); } else { var a = Math.random() * 6.283, r = M.rnd(3, 13); x = m.pos.x + Math.sin(a) * r; z = m.pos.z + Math.cos(a) * r; }
      if (W.nav && !W.navOk(x, z)) continue; var y = deck ? m.pos.y : W.nav ? W.nav.h[W.navCell(x, z)] : W.terrainH(x, z); /* (up a mast the ground map is the sea bed: he stands on the deck he is on) */ if (SR.Water && SR.Water.on && y < SR.Water.level + .3) continue; if (m.o.area && (x < m.o.area.x0 || x > m.o.area.x1 || z < m.o.area.z0 || z > m.o.area.z1)) continue;
      var dx = P.pos.x - x, dz = P.pos.z - z, d = Math.hypot(dx, dz), s = -Math.abs(d - R * .7) / 7 - Math.hypot(x - m.pos.x, z - m.pos.z) / 11; if (d < 6) s -= 2; if (W.los(x, y + 1.4, z, P.cpos.x, P.cpos.y + .3, P.cpos.z)) s += 3; if (cv) s += (cv.dx * dx + cv.dz * dz) / (d || 1) > .4 ? 1.7 : -.6;
      for (var j = 0; j < G.actors.length; j++) { var b = G.actors[j]; if (b !== m && b.spot && b.alive && Math.hypot(b.spot.x - x, b.spot.z - z) < 2.2) s -= 2.5; } s += Math.random() * .6; if (s > bs) { bs = s; best = { x: x, z: z, y: y, low: cv && cv.low, cv: cv }; }
    } return best;
  }
  E.FIGHT = function (m, dt) {
    var P = G.player, D = m.D, df = SR.diff(); if (!P || P.dead || G.cine || m.o.hush) { m.aimT = 0; m.burst = 0; m.strafe = false; drop(tokens, m); if (m.watch) E.IDLE(m, dt); return; }   // (told to look at something, he does, fight or no fight)
    if (m.a.attend > .01) m.a.attend = M.damp(m.a.attend, 0, 4, dt);
    m.armed = 1; var dx = P.pos.x - m.pos.x, dz = P.pos.z - m.pos.z, d = Math.hypot(dx, dz), up = P.cpos.y - (m.pos.y + 1.4), see; m.seeT = (m.seeT || 0) - dt; if (m.seeT <= 0) { m.seeT = .18 + m.id * .1; m.sees = d < 190 && sees(m, P); } see = m.sees;
    m.aimYaw = 0; m.aimP = M.damp(m.aimP, Math.atan2(up, Math.max(1, d)), 8, dt); var busy = P.mode === 'dive' || P.v.length() > 45 && d < 14 && Math.abs(up) < 12;
    // something that size coming straight at you: duck
    if (busy && d < 16 && !m.hatch && m.stag <= 0 && !(m.duckT > 0) && Math.random() < dt * 3) { m.duckT = 1.1; } if (m.duckT > 0) { m.duckT -= dt; m.low = true; m.aimT = 0; m.stop(); m.strafe = true; m.turnTo(P.pos.x, P.pos.z); return; }
    // ---- close up: anyone with a spanner, and anyone at all when it is that near
    var reach = 1.75 + (P.hitR || .4), grounded = up < 2.4 && up > -2.4;
    if (m.hitT > 0) { m.hitT -= dt; m.stop(); m.turnTo(P.pos.x, P.pos.z); m.strafe = true; if (m.hitT <= m.hitAt && !m.struck) { m.struck = true; if (d < reach + .35 && grounded) { v1.set(dx / (d || 1), .15, dz / (d || 1)); P.hurt(D.dmg, { kind: 'blow', from: m.pos.clone(), dir: v1.clone(), at: P.cpos.clone(), force: 6 }); snd(P.kind === 'foot' ? 'thud' : 'clank', P.cpos); if (P.kind !== 'foot') F.sparks(P.cpos.x - v1.x * .5, P.cpos.y + .3, P.cpos.z - v1.z * .5, -v1.x, .4, -v1.z, 8); } } return; }
    if (grounded && d < reach && m.stag <= 0 && m.wait <= 0 && m.wn !== 'lance' && (take(m) || !m.ranged)) { var mv = m.ranged ? 'gunButt' : M.pick(m.hatch ? ['chop', 'swing'] : ['bigSwing', 'chop', 'swing']), mm = m.a.move(mv, { speed: .82 }); m.hitT = mm ? mm.dur / .82 : .8; m.hitAt = m.hitT - (mm ? (mm.def.hit[0] + .02) / .82 : .3); m.struck = false; m.wait = M.rnd(.9, 1.8) / df.acc; snd('whooshS', m.pos); return; }
    if (m.hatch) { SR.Hatch.walk(m, P, d); return; }
    if (!m.ranged) { m.strafe = false; m.low = false; if (d < 46 && P.height < 5) { if (m.wait <= 0 || !m.path && d > reach * .85) { m.wait = Math.max(m.wait, .3); m.go(P.pos.x, P.pos.z, D.run * (d > 5 ? 1 : .8), reach * .8); } if (d < 3) { m.turnTo(P.pos.x, P.pos.z); m.strafe = true; } } else { if (m.wait <= 0) { m.wait = M.rnd(2, 4); var s0 = spot(m, P); if (s0) m.go(s0.x, s0.z, D.run); } if (!m.path) { m.turnTo(P.pos.x, P.pos.z); m.strafe = true; bark(m, dt); lob(m, P, d, see, dt); } } return; }
    // ---- the lance: walk up and play it over them
    if (m.wn === 'lance') { lance(m, P, d, up, see, dt); return; }
    // ---- a gun: find a place, shoulder it, wait a breath, fire
    if (m.aimT > 0 || m.burst > 0) {
      m.strafe = true; m.turnTo(P.pos.x, P.pos.z); if (!see) { m.aimT = 0; m.burst = 0; drop(tokens, m); return; }
      if (m.burst > 0) { m.gap -= dt; if (m.gap <= 0) { shoot(m, P, d); m.burst--; m.gap = m.wn === 'flare' ? .4 : .17; if (!m.burst) { drop(tokens, m); m.fireT = M.rnd(1.4, 3.1) / df.acc; m.low = !!(m.spot && m.spot.low); if (Math.random() < .35) m.spot = null; } } }
      else { m.aimT -= dt; if (m.aimT <= 0) { m.burst = m.wn === 'flare' ? 1 : M.pick([1, 2, 3]); m.gap = 0; } } return;
    }
    m.spotT = (m.spotT || 0) - dt; if (!m.spot || m.spotT <= 0 && (!see || d > D.range * 2.4 || d < 4)) { m.spotT = M.rnd(1.6, 3); m.spot = spot(m, P); if (m.spot) m.go(m.spot.x, m.spot.z, D.run); }
    if (m.path) { m.strafe = d < 14; m.low = false; if (m.strafe) m.turnTo(P.pos.x, P.pos.z); } else { m.strafe = true; m.turnTo(P.pos.x, P.pos.z); m.low = !!(m.spot && m.spot.low) && m.fireT > .5; bark(m, dt); }
    if (see && m.fireT <= 0 && m.stag <= 0 && d < D.range * 5 && take(m)) { m.stop(); m.low = false; m.aimT = M.rnd(.5, .85) * df.react; }
  };
  function take(m) { if (tokens.indexOf(m) >= 0) return true; if (tokens.length >= (MAXSHOOT[SR.settings.difficulty] || 3)) return false; tokens.push(m); return true; } E.take = take; E.free = function (m) { drop(tokens, m); };
  function shoot(m, P, d) {
    var g = m.gun; if (!g || !g.userData.muzzle) return; m.a.root.updateMatrixWorld(true); g.userData.muzzle.getWorldPosition(v0); var up = m.a.up || 0; v0.y -= up; var fl2 = m.wn === 'flare', sp = fl2 ? 46 : 150, t = v0.distanceTo(P.cpos) / sp; v1.copy(P.cpos).addScaledVector(P.v, t * (fl2 ? .8 : .62)); if (fl2) v1.y += .5 * 5 * t * t; v1.sub(v0).normalize(); var e = m.D.acc / SR.diff().acc * (1 + Math.min(2.4, P.v.length() / 16)); v1.x += M.rnd(-e, e); v1.y += M.rnd(-e, e) * .7; v1.z += M.rnd(-e, e); v1.normalize();
    C.shoot({ p: v0, d: v1, speed: sp, dmg: m.D.dmg, kind: fl2 ? 'flare' : 'bullet', mine: false, r: .1, life: 2.4, grav: fl2 ? 5 : 0, blast: fl2 ? 2.4 : 0 }); v0.y += up; m.a.playUpper('fire'); m.fired = true; F.glow(v0.x, v0.y, v0.z, .55, [5, 3, 1.1], .06); F.light(v0, 9, .07, [1, .7, .4], 8); F.puff(v0.x, v0.y, v0.z, 1, { s0: .1, s1: .7, a: .35, life: .6 }); snd(fl2 ? 'flare' : 'carbine', v0);
  } E.shoot = shoot;
  function lob(m, P, d, see, dt) { // a spanner is no use against something in the sky: throw a lit bottle
    if (!see || d > 34 || P.cpos.y - m.pos.y > 22 || m.fireT > 0 || !take(m)) return; m.fireT = M.rnd(3, 5.5) / SR.diff().acc; m.a.playUpper('throw', { speed: 1.2 }); SR.after(.42, function () { drop(tokens, m); if (!m.alive || m.rag) return; m.a.bones.hand_l.getWorldPosition(v0); v0.y -= m.a.up || 0; var t = Math.max(.6, v0.distanceTo(P.cpos) / 24); v1.copy(P.cpos).addScaledVector(P.v, t * .7).sub(v0).divideScalar(t); v1.y += .5 * 12 * t; var sp = v1.length(); C.shoot({ p: v0, d: v1.normalize(), speed: sp, dmg: 12, kind: 'flare', mine: false, r: .15, life: 4, grav: 12, blast: 2.6 }); snd('whooshS', v0); });
  }
  function lance(m, P, d, up, see, dt) {
    m.strafe = d < 14; if (d < 14) m.turnTo(P.pos.x, P.pos.z); m.level = d < 13; m.low = false;
    if (m.spray > 0) { m.spray -= dt; m.stop(); if (m.gun && m.gun.userData.muzzle) { m.gun.userData.muzzle.getWorldPosition(v0); v2.set(v0.x, v0.y - (m.a.up || 0), v0.z); v1.set(0, 0, 1).applyQuaternion(m.gun.getWorldQuaternion(q0)); for (var i = 0; i < 2; i++) F.p({ x: v0.x, y: v0.y, z: v0.z, vx: v1.x * 15 + M.rnd(-1.4, 1.4), vy: v1.y * 15 + M.rnd(-1, 1.6), vz: v1.z * 15 + M.rnd(-1.4, 1.4), life: M.rnd(.4, .65), s0: .2, s1: M.rnd(1.3, 2.1), r: 5, g: 2, b: .55, drag: 1.4, grav: -2, tile: F.TILE.BILLOW, look: 2, cool: 1, spin: M.rnd(-3, 3) }); if (Math.random() < .3) F.light(v0, 14, .12, [1, .55, .2], 12); m.burnT = (m.burnT || 0) - dt; v2.subVectors(P.cpos, v2); var L = v2.length(); if (L < 9.5 && m.burnT <= 0 && v2.divideScalar(L).dot(v1) > .90) { m.burnT = .14; P.hurt(m.D.dmg, { kind: 'flame', from: v0.clone(), dir: v2.clone(), at: P.cpos.clone(), force: 1 }); } } if (m.spray <= 0) { drop(tokens, m); m.fireT = M.rnd(1.2, 2.2); } return; }
    if (d < 9 && Math.abs(up) < 5 && see && m.fireT <= 0 && m.stag <= 0 && take(m)) { m.spray = M.rnd(1.3, 2.1); snd('lance', m.pos); return; }
    if (P.height < 7 && (d > 6 || !see)) { if (m.wait <= 0 || !m.path) { m.wait = .5; m.go(P.pos.x, P.pos.z, m.D.run, 4.5); } } else if (P.height >= 7 && m.wait <= 0) { m.wait = 3; var s = spot(m, P); if (s) m.go(s.x, s.z, m.D.walk * 1.4); } else if (d <= 6) m.stop();
  }
  // they shout to each other: one voice at a time
  var barkT = 0; function bark(m, dt) { if (G.time < barkT || Math.random() > dt * .25) return; barkT = G.time + M.rnd(5, 9); SR.emit('bark', m, 'fight'); }
  E.alive = function (tag) { var n = 0; for (var i = 0; i < G.foes.length; i++) if (G.foes[i].alive && !G.foes[i].ghost && (!tag || G.foes[i].tag === tag)) n++; return n; };
})();
