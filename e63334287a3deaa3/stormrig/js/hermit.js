/*
 * The Hermit (SR.Hermit): a crane that moved into a shipping container. Six legs, two claws, a furnace behind the doors on its back.
 *
 *   Its plate is too thick to hurt. The legs are not: every second leg that goes, it falls, and its doors burst open on the fire. Hit
 *   the fire. It gets up angrier. It can also be made to run into a wall, and what it throws can be rammed straight back. With no legs
 *   left it drags itself about by the claws, and the furnace boils over: every few seconds the doors rattle and then burst open by themselves.
 *
 *   var h = SR.Hermit(x, z, { yaw, hush }) · h.wake() · h.mode · h.hp h.hpMax · h.onDie(h) · events: hermitDown hermitUp hermitLeg
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, W = SR.W, F = SR.FX, C = SR.Combat, Cam = SR.Cam, V3 = T.Vector3, Mc = SR.Machine, MP = Mc.prototype;
  var a0 = new V3(), a1 = new V3(), a2 = new V3(), a3 = new V3(), b0 = new V3(), b1 = new V3(), q0 = new T.Quaternion(), eu = new T.Euler(), UP = new V3(0, 1, 0), snd = function (n, p, o) { if (SR.Audio) SR.Audio.at(n, p, o); };
  var LEG = ['0l', '1r', '2l', '0r', '1l', '2r'], HEART = new V3(0, 2.1, -3.2), LOSE = 1900, EXPO = 11.5, _bx = [];

  function Hermit(x, z, o) {
    o = o || {}; Mc.call(this, 'hermit', { scale: o.scale || 1.5, lod: 60, dirt: .75 }); var me = this, s = this.scale; this.kind = 'hermit'; this.o = o; this.hush = !!o.hush; this.hpMax = this.hp = LOSE * SR.diff().hp; this.r = 2.4 * s; this.bound = 5.2 * s; this.phase = 0; this.phases = 3; this.floorAt = function (px, pz) { return W.ground(px, pz, me.pos.y + 1.5, .5).y; };
    this.pos.set(x, W.ground(x, z, 1e3, 0).y, z); this.pp.copy(this.pos); this.yaw = this.pyaw = o.yaw || 0; this.mode = this.hush ? 'sleep' : 'stalk'; this.mt = 0; this.cool = 1.4; this.behind = 0; this.fwd = 0; this.rate = 0; this.open = 0; this.openTo = 0; this.expo = false; this.pit = this.rol = 0; this.liftTo = 0; this.tuck = 0; this.eye = 0; this.rage = 0; this.rings = []; this.nb = 0; this.nbAt = 0; this.front = 0; this.leans = 0; this.jit = 0; this.round = -9; this.side = 1;
    this.part('shell', { k: 0 }); this.part('body', { k: 0 }); this.heart = this.part('heart', { weak: 1.5, k: 1, ghost: true }); this.arms = {}; ['l', 'r'].forEach(function (d) { var k = d === 'l' ? 1 : -1; me.part('arm_' + d, { k: 0 }); me.part('fore_' + d, { k: 0 }); me.arms[d] = { side: k, rest: new V3(1.5 * k, 1.5, 3.35), p: new V3(1.5 * k, 1.5, 3.35), to: new V3(1.5 * k, 1.5, 3.35), rate: 5, go: 5, jaw: .3, jawTo: .3 }; });
    this.legs = LEG.map(function (n, i) { var k = n[1] === 'l' ? 1 : -1, tip = new V3().fromArray(me.by['tibia' + n].def.tip), piv = me.by['coxa' + n].def.pivot, L; tip.x *= 1.02; L = me.leg(i < 3 ? 0 : 1, function (out) { me.toWorld(out.copy(tip)); out.x += me.vel.x * .16; out.z += me.vel.z * .16; out.y = me.floorAt(out.x, out.z); }, function (px, pz) { return me.floorAt(px, pz); }); L.n = n; L.side = k; L.tip = tip; L.piv = piv; L.a0 = Math.atan2(tip.x - piv.x, tip.z - piv.z); L.hp = L.max = 182 * SR.diff().hp; L.alive = true; L.shown = L.foot.clone();
      L.lo = me.part('tibia' + n, { name: 'leg' + n, weak: 1, k: 1 }); L.lo.leg = L; L.lo.half.x += .12; L.lo.half.z += .2; L.hi = me.part('femur' + n, { name: 'thigh' + n, k: 1 }); L.hi.leg = L; return L; });
    this.live = this.legs.slice(); var U = this.mat.userData.u; U.uGlow.value[0].set(1, .42, .10, 2.2); this.U = U; this.halo = F.halo({ pos: new V3(), s: 2.2, far: .02, col: [5, 1.7, .35], k: 0, flick: .2 }); this.lampH = F.halo({ pos: new V3(), s: .8, far: .014, col: [4, 2.6, 1], k: 1 }); this.beam = F.cone({ pos: this.lampH.pos, dir: new V3(0, 0, 1), len: 17, spread: .26, col: [1.7, 1.15, .5], k: .5 }); this.t = 0; this.stepTo(0); this.legs.forEach(function (L) { me.soft(L, 'foot'); }); for (var q in this.arms) this.soft(this.arms[q], 'p jaw'); this.soft(this, 'tilt open eye'); this.soft(this, 'b', true); this.big = function (p) { return p.name === 'shell' || p.name === 'body'; };
  }
  Hermit.prototype = Object.create(MP); SR.Hermit = function (x, z, o) { return new Hermit(x, z, o); }; var HP = Hermit.prototype;
  HP.wake = function () { this.hush = false; this.go('stalk'); this.cool = .9; };
  HP.go = function (m) { this.mode = m; this.mt = 0; this.struck = false; };
  // every foot goes to where it belongs, in a step (now: at once)
  HP.stepTo = function (now) { this.legs.forEach(function (L) { if (now) { L.home(L.foot); L.u = 1; return; } L.from.copy(L.foot); L.home(L.to); L.u = 0; }); };
  function claw(a, x, y, z, rate, jaw) { a.to.set(x * a.side, y, z); a.rate = rate || 6; if (jaw != null) a.jawTo = jaw; }
  function rest(h, rate) { for (var k in h.arms) { var a = h.arms[k]; a.to.copy(a.rest); a.to.y += Math.sin(h.t * 1.9 + a.side) * .07; a.rate = rate || 5; a.jawTo = .25 + .2 * Math.max(0, Math.sin(h.t * 2.6 + a.side * 2)); } }

  // ------------------------------------------------------------------ what it does
  var MODE = {
    sleep: function (P, dt) { this.fwd = 0; this.liftTo = -.62; this.tuck = .7; rest(this); },
    dead: function () { this.fwd = 0; this.rate = 0; },
    // walk up to them, keep them in front, pick something to do
    stalk: function (P, dt) {
      this.liftTo = 0; this.tuck = 0; rest(this); if (!P || P.dead || G.cine) { this.fwd = 0; this.rate = 0; return; } if (!this.live.length && this.boils(dt)) return; var b = this.b, d = this.d, crawl = this.live.length < 3, g = (this.round -= dt) > 0 ? M.wrap(b + this.side * 1.3) : b; this.rate = M.clamp(g * 2.2, -1, 1) * (crawl ? .55 : .95 + .25 * this.phase); this.fwd = Math.abs(g) < 1.1 && d > 5.6 ? (crawl ? 1.6 : 2.7 + .8 * this.phase) * M.sat((d - 5) / 3) : d < 4 ? -1.2 : 0;
      this.behind = Math.abs(b) > 1.5 && d < 7.5 ? this.behind + dt : Math.max(0, this.behind - dt); this.front = Math.abs(b) < .9 && d < 5.2 ? this.front + dt : Math.max(0, this.front - dt * .5); this.cool -= dt * (1 + .35 * this.phase); if (this.behind > 1.5 && this.cool < .8) { this.behind = 0; this.go('sweep'); return; } if (this.cool > 0) return;
      var r = Math.random(); if (d < 7.6 && Math.abs(b) < .85) { if (this.front > 3) { this.front = 0; this.go('vent'); } else this.go(r < .62 ? 'claw' : 'slam'); } else if (d > 9.5 && Math.abs(b) < .5) { if (crawl) this.go('toss'); else this.go(r < (this.lastFar === 'roll' ? .3 : .62) ? 'roll' : 'toss'); this.lastFar = this.mode; } else this.cool = .15;
    },
    // one claw back, wide open, and down where they stand. If it misses it is stuck there for a moment
    claw: function (P, dt) {
      var t = this.mt, W0 = .72 / this.quick(), a; if (t < dt * 1.5) { this.hand = this.b > 0 ? 'l' : 'r'; this.tell(); snd('hermitJaw', this.c); this.at2 = P.pos.clone(); } a = this.arms[this.hand]; this.fwd = 0; this.rate = t < W0 * .8 ? M.clamp(this.b * 2, -1, 1) * 1.1 : 0; rest(this); if (t < W0 * .82) this.at2.lerp(P.pos, 1 - Math.exp(-9 * dt));
      if (t < W0) { claw(a, 2.15, 3.0, 1.9, 9, 1.1); this.pit = M.damp(this.pit, -.06, 6, dt); return; } this.toLocal(this.at2, a1); a1.y = Math.max(.35, a1.y + .3); var L = Math.hypot(a1.x, a1.z); if (L > 5.2) { a1.x *= 5.2 / L; a1.z *= 5.2 / L; } a1.z = Math.max(1.6, a1.z);
      if (t < W0 + .62 || !this.struck) { a.to.copy(a1); a.rate = 30; a.jawTo = t > W0 + .09 ? 0 : 1; if (t > W0 + .12 && !this.struck) { this.struck = true; a2.copy(a1); this.toWorld(a2); a3.subVectors(P.cpos, a2); var hit = Math.hypot(a3.x, a3.z) < 2.1 && P.height < 2.4; this.thump(a2, .55); if (hit) { this.whack(P, 27, a2, 9, 4); this.stuck = .25; } else this.stuck = 1.25; } return; }
      if (t < W0 + .62 + this.stuck) { a.to.copy(a1); a.rate = 20; a.to.y += Math.sin(t * 40) * .05; this.rol = Math.sin(t * 23) * .02; return; } this.end(1.0);
    },
    // both claws up, everything down. The shock runs along the floor: hop over it
    slam: function (P, dt) {
      var t = this.mt, W0 = .98 / this.quick(), me = this; if (t < dt * 1.5) { this.tell(); snd('hermitRoar', this.c, { rate: 1.15 }); } this.fwd = 0; this.rate = t < W0 * .7 ? M.clamp(this.b * 2, -1, 1) * .9 : 0;
      ['l', 'r'].forEach(function (k) { var a = me.arms[k]; if (t < W0) claw(a, 1.2, 3.6 + .15 * Math.sin(t * 30), 2.3, 8, .9); else claw(a, .95, .25, 4.0, 34, 0); }); this.pit = M.damp(this.pit, t < W0 ? -.20 : .10, t < W0 ? 5 : 22, dt); this.liftTo = t < W0 ? .28 : -.12; if (t > W0 + .13 && !this.struck) { this.struck = true; a2.set(0, .1, 3.9); this.toWorld(a2); this.thump(a2, 1.2); this.shock(a2, 11 + 2 * this.phase, 20); if (Math.hypot(P.pos.x - a2.x, P.pos.z - a2.z) < 2.6 && P.height < 1.6) this.whack(P, 30, a2, 8, 6); } if (t > W0 + 1.05) this.end(1.1);
    },
    // they are behind it: round it goes, claws out
    sweep: function (P, dt) {
      var t = this.mt, W0 = .5, me = this; if (t < dt * 1.5) { this.tell(); snd('hermitScreech', this.c); this.way = this.b > 0 ? 1 : -1; } this.fwd = 0; ['l', 'r'].forEach(function (k) { claw(me.arms[k], 3.1, .75, 1.7, 12, .7); }); this.liftTo = -.25; if (t < W0) { this.rate = -this.way * .35; return; } this.rate = this.way * 4.4; this.free = true; if (this.live.length > 2 && Math.random() < dt * 20) F.puff(this.pos.x + M.rnd(-4, 4), this.pos.y + .1, this.pos.z + M.rnd(-4, 4), 1, { s0: .5, s1: 2.4, speed: 3, a: .4 });
      if (!this.struck && this.d < 6.2 && P.height < 1.15 && Math.abs(this.b) < .9) { this.struck = true; this.whack(P, 20, this.pos, 12, 4); } if (t > W0 + .95) { this.free = false; this.stepTo(); this.end(1.2); }
    },
    // tucks itself in and comes across the floor like a runaway truck. A wall stops it, and hurts. (Straight after getting up it takes
    // its run-up first: away from them, and round)
    roll: function (P, dt) {
      var t = this.mt; if (t < dt * 1.5) { this.offT = this.off ? .6 : 0; this.turnT = this.offT + Math.max(0, Math.abs(this.b) - 1.1) / 3.6; } var ot = this.offT, tt = this.turnT, W0 = 1.05 / this.quick() + tt; rest(this, 9); this.free = t < tt; this.tuck = t < tt ? 0 : 1; if (t >= ot) this.off = 0; if (t < dt * 1.5) { this.tell(); snd('hermitRoar', this.c); snd('whistle', this.c, { rate: .7, vol: .6 }); this.run = 0; SR.emit('hermitRoll', this); } if (t < ot) { this.rate = 0; this.fwd = this.off * 12; this.liftTo = -.1; if (Math.random() < dt * 40) F.puff(this.pos.x + M.rnd(-3, 3), this.pos.y + .1, this.pos.z + M.rnd(-3, 3), 1, { s0: .5, s1: 2.4, speed: 3, a: .4 }); return; }
      if (t < W0) { this.rate = t < tt ? (this.b > 0 ? 3.6 : -3.6) : t < W0 - .19 ? M.clamp(this.b * 3, -1, 1) * 1.8 : 0; this.fwd = t < tt ? 0 : -.8; this.liftTo = t < tt ? -.1 : -.42; this.jit = .03; if (Math.random() < dt * 40) this.steam(M.rnd(-1, 1), 1.0, -3.2, 0, 1, -5, 1); return; }
      this.rate = M.clamp(this.b, -1, 1) * .28; this.fwd = 8 + 9 * M.sat((t - W0) / .45); this.slide = true; this.run += this.fwd * dt; this.liftTo = -.5; this.jit = .05; a2.set(0, 0, 1.4); this.toWorld(a2); crush(this, a2, 1.9, 'charge'); if (Math.random() < dt * 60) { F.sparks(a2.x + M.rnd(-1.5, 1.5), this.pos.y + .1, a2.z, -Math.sin(this.yaw), .6, -Math.cos(this.yaw), 5, { speed: 9 }); F.puff(a2.x, this.pos.y + .1, a2.z, 1, { s0: .7, s1: 3.4, speed: 2, a: .5 }); } Cam.quake(this.pos, 1.4 * dt * 30 / 30);
      if (!this.struck && this.d < 4.4 && P.height < 2.4) { this.struck = true; this.whack(P, 34, this.pos, 17, 7); } if (this.wall && t > W0 + .2) { this.crash(); return; } if (this.run > 34) { this.slide = false; this.jit = 0; this.stepTo(); this.end(.9); }
    },
    // digs up a boulder and throws it. It can be sent back
    toss: function (P, dt) {
      var t = this.mt, q = this.quick(), a; if (t < dt * 1.5) { this.hand = Math.random() < .5 ? 'l' : 'r'; this.stone = null; snd('hermitJaw', this.c); } a = this.arms[this.hand]; this.fwd = 0; this.rate = t < 1.25 / q ? M.clamp(this.b * 2, -1, 1) * 1.1 : 0; rest(this); if (t < .55 / q) { claw(a, 1.7, .25, 3.7, 9, 1.1); return; } if (!this.stone && !this.struck) { a2.set(1.7 * a.side, 0, 4.2); this.toWorld(a2); this.thump(a2, .4); this.stone = boulder(); SR.R.scene.add(this.stone); a.jawTo = .5; this.tell(); }
      if (t < 1.3 / q) { claw(a, 1.9, 3.7, 1.6, 7, .55); this.pit = M.damp(this.pit, -.10, 5, dt); } else { claw(a, .8, 2.7, 4.1, 26, 1.1); this.pit = M.damp(this.pit, .08, 14, dt); if (!this.struck && t > 1.3 / q + .09) { this.struck = true; this.fling(P); } } if (t > 1.3 / q + .55) this.end(1.3);
    },
    // they will not get out from under its chin: flame
    vent: function (P, dt) {
      var t = this.mt, me = this; if (t < dt * 1.5) { this.tell(); snd('hermitScreech', this.c, { rate: .8 }); } this.fwd = t < .6 ? -1 : 0; this.rate = M.clamp(this.b * 2, -1, 1) * .7; rest(this); ['l', 'r'].forEach(function (k) { claw(me.arms[k], 2.3, 1.6, 2.9, 7, .8); }); this.liftTo = .15; if (t < .62) { a2.set(0, 1.25, 1.9); this.toWorld(a2); F.glow(a2.x, a2.y, a2.z, 1.2 * t, [5, 1.8, .4], .05); return; }
      if (t < 1.9) { a2.set(0, 1.25, 1.8); this.toWorld(a2); a1.set(Math.sin(this.yaw), -.05, Math.cos(this.yaw)); for (var i = 0; i < 3; i++) F.p({ x: a2.x + M.rnd(-.5, .5), y: a2.y, z: a2.z + M.rnd(-.5, .5), vx: a1.x * 13 + M.rnd(-3, 3), vy: M.rnd(-1.5, 1), vz: a1.z * 13 + M.rnd(-3, 3), life: M.rnd(.35, .6), s0: .5, s1: M.rnd(1.8, 2.8), r: 5, g: 2, b: .5, drag: 1.6, grav: -3, tile: F.TILE.BILLOW, look: 2, cool: 1, spin: M.rnd(-3, 3) }); F.light(a2, 16, .1, [1, .5, .2], 15); if (!this.lit) { this.lit = 1; snd('lance', a2, { rate: .7 }); } this.burn = (this.burn || 0) - dt; if (this.d < 7.4 && Math.abs(this.b) < .55 && this.burn <= 0) { this.burn = .15; P.hurt(5, { kind: 'flame', from: a2.clone(), dir: a1.clone(), at: P.cpos.clone(), force: 1 }); } return; } this.lit = 0; this.end(1.2);
    },
    // down, doors open, the fire on show
    down: function (P, dt) {
      var t = this.mt, me = this; this.fwd = 0; this.rate = 0; this.slide = false; this.free = false; this.tuck = 0; this.liftTo = -.74; this.jit = t < .5 ? .05 : .008; this.pit = M.damp(this.pit, .09, 7, dt); this.rol = M.damp(this.rol, this.leans, 6, dt); ['l', 'r'].forEach(function (k) { claw(me.arms[k], 2.1 + .1 * Math.sin(me.t * 3), .3, 2.9, 4, .15); }); if (t > .35 && !this.expo) { this.expose(true); } if (this.expo && Math.random() < dt * 26) this.steam(M.rnd(-.6, .6), 2.1, -3.5, 0, 1.4, -4, 1); if (t > (this.stunT || EXPO)) this.rise();
    },
    // up again, in a temper
    rise: function (P, dt) {
      var t = this.mt; this.fwd = 0; this.rate = 0; this.jit = .03; rest(this, 7); this.liftTo = t < .5 ? -.74 : .1; this.pit = M.damp(this.pit, t < .5 ? .1 : -.12, 6, dt); this.rol = M.damp(this.rol, 0, 5, dt); if (t > .5 && !this.struck) { this.struck = true; this.stepTo(); this.gust(P); } if (t > 1.5) { this.jit = 0; if (P && !P.dead && !G.cine && this.live.length > 2 && (!this.mad || Math.random() < .4) && this.runUp()) { this.mad = 1; this.go('roll'); } else this.end(.7); }
    }
  };
  // nothing left to stand on. The pressure builds (a rattle, steam from the seams), and the doors go: true when they do
  HP.boils = function (dt) {
    this.heat = (this.heat || 0) + dt; var k = M.sat((this.heat - 1.5) / 3); this.openTo = k * (.09 + .07 * Math.sin(this.t * 33)); this.jit = .012 * k; if (Math.random() < dt * 30 * k) this.steam(M.rnd(-1, 1), M.rnd(1.2, 2.8), -3.3, M.rnd(-2, 2), 2, -4, 1);
    if (this.heat < 4.8) return false; this.heat = 0; this.leans = 0; this.fall(7); return true;
  };
  // is there room for a run-up, away from them? off: which way that is for it, 1 ahead, -1 back
  HP.runUp = function () { if (this.d > 13) return false; this.off = Math.abs(this.b) > 1.57 ? 1 : -1; if (this.d > 9) { this.off = 0; return true; } for (var i = 1; i < 3; i++) { a1.set(0, 0, this.off * i * 2.4); this.toWorld(a1); if (W.caveD(a1.x, a1.z) < 2.9 * this.scale) { this.off = 0; return false; } } return true; };
  HP.quick = function () { return (1 + .16 * this.phase) * (SR.settings.difficulty === 'easy' ? .82 : SR.settings.difficulty === 'hard' ? 1.15 : 1); };
  HP.end = function (c) { this.go('stalk'); this.cool = M.rnd(.7, 1.3) * c / SR.diff().acc; this.slide = false; this.free = false; this.jit = 0; };
  HP.tell = function () { this.eye = 1.6; };
  HP.steam = function (x, y, z, vx, vy, vz, n) { a0.set(x, y, z); this.toWorld(a0); var c = Math.cos(this.yaw), s = Math.sin(this.yaw); F.steam(a0.x, a0.y + this.lift, a0.z, a1.set(vx * c + vz * s, vy, -vx * s + vz * c), 1, n || 1); };
  HP.thump = function (p, k) { F.ring(p.x, p.y + .15, p.z, .3, 3.4 * k + 1, .35, [.6, .56, .5], { look: 1, a: .6 }); F.chips(p.x, p.y + .1, p.z, 0, 1, 0, Math.round(14 * k + 6), [.18, .16, .14], { speed: 8, size: 1.4 }); F.puff(p.x, p.y + .1, p.z, Math.round(8 * k + 3), { s0: .5, s1: 2.6, speed: 4, area: .5 }); F.mark(p.x, p.y, p.z, 0, 1, 0, 1.6 + 1.6 * k, -.4, 40); Cam.quake(p, 4 + 4 * k); snd('bwSlam', p, { vol: Math.min(1, .5 + .5 * k), rate: 1.35 - .3 * k }); };
  HP.whack = function (P, dmg, from, push, up) { a3.subVectors(P.cpos, from).setY(0); if (a3.lengthSq() < .01) a3.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); a3.normalize(); P.hurt(dmg, { kind: 'blow', from: from.clone(), dir: a3.clone(), at: P.cpos.clone(), force: 9 }); if (P.knock && !P.dead) P.knock(a3.clone().multiplyScalar(push).setY(up), .55); Cam.shake(.55); SR.hitstop(.07); snd('ramHit', P.cpos, { rate: .8 }); };
  HP.shock = function (p, r, dmg) { this.rings.push({ p: p.clone(), r: .8, max: r, dmg: dmg, hit: false }); F.sign(p.x, p.y + .14, p.z, .8, r, (r - .8) / 15, [1.5, 1.05, .5], { w: .16 }); };
  HP.gust = function (P) { var p = this.pos, d = P.cpos.distanceTo(this.c); F.ring(p.x, p.y + 1.5, p.z, 1, 13, .5, [.95, .97, 1], { look: 1, a: .7 }); for (var i = 0; i < 40; i++) { var a = Math.random() * 6.28; F.steam(p.x, p.y + M.rnd(.6, 3), p.z, a1.set(Math.cos(a) * 14, M.rnd(-1, 5), Math.sin(a) * 14), 1.8, 1); } snd('hermitRoar', p); snd('boilOver', p, { rate: .8 }); Cam.quake(p, 9); SR.emit('hermitUp', this); if (d < 8.5) this.whack(P, 8, p, 13, 5); };
  HP.crash = function () { this.slide = false; this.jit = 0; a2.set(0, 1.5, 3.2); this.toWorld(a2); F.chips(a2.x, a2.y, a2.z, -Math.sin(this.yaw), .4, -Math.cos(this.yaw), 40, [.2, .19, .17], { speed: 11, size: 2 }); F.puff(a2.x, a2.y, a2.z, 22, { s0: 1, s1: 5, speed: 6, area: 1.4 }); Cam.quake(this.pos, 11); snd('bwSlam', a2); snd('hermitStun', this.c); this.leans = 0; this.fall(4.6); };
  // it goes down for a while: sec, or the full time when legs went
  HP.fall = function (sec) { this.go('down'); this.stunT = sec || EXPO; if (this.stone) this.dropRock(); Cam.quake(this.pos, 8); snd('hermitStun', this.c); snd('boomS', this.c, { rate: .6 }); F.puff(this.pos.x, this.pos.y + .2, this.pos.z, 18, { s0: 1, s1: 4.5, speed: 7, area: 2 }); SR.emit('hermitDown', this); };
  HP.expose = function (on) { this.expo = on; this.openTo = on ? 1 : 0; this.heart.ghost = !on; if (on) { snd('hermitDoor', this.c); a2.set(0, 2.1, -3.6); this.toWorld(a2); F.puff(a2.x, a2.y, a2.z, 8, { s0: .5, s1: 2.6, speed: 5 }); F.sparks(a2.x, a2.y, a2.z, -Math.sin(this.yaw), .5, -Math.cos(this.yaw), 30, { speed: 12 }); Cam.shake(.2); } else snd('hermitDoor', this.c, { rate: 1.2 }); };
  HP.rise = function () { if (this.expo) this.expose(false); this.nbAt = this.nb; this.go('rise'); };

  // What stands about in the stope and does not give: the timbers along the walls, the containers, and the frame of the lift (its posts
  // count as one block: nothing this wide goes between them). It goes round them, and a charge into one ends like a charge into the wall
  function standing(x, z) {
    var l = [], thin = []; if (!W.cave) return l; W.near(x, z, 26, []).forEach(function (b) { if (b.nocol || b.crate || b.y1 - b.y0 < 2.4 || W.caveD(b.x, b.z) < 1) return; (b.hx < .15 && b.hz < .15 ? thin : l).push(b); });
    while (thin.length) { var b = thin.pop(), x0 = b.x, x1 = b.x, z0 = b.z, z1 = b.z; for (var i = thin.length; i--;) { var q = thin[i]; if (Math.abs(q.x - b.x) < 4 && Math.abs(q.z - b.z) < 4) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); thin.splice(i, 1); } } l.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2 + .1, hz: (z1 - z0) / 2 + .1, c: 1, s: 0 }); }
    return l;
  }
  var _ax = new Float64Array(8);
  HP.keepOut = function (dt, vx, vz) {
    var l = this.things || (this.things = standing(this.pos.x, this.pos.z)), p = this.pos, c = Math.cos(this.yaw), s = Math.sin(this.yaw), hx = 1.36 * this.scale, hz = 2.62 * this.scale, mz = -.81 * this.scale, A = _ax;
    for (var i = 0; i < l.length; i++) {
      var b = l[i], dx = p.x + s * mz - b.x, dz = p.z + c * mz - b.z, best = 1e9, nx = 0, nz = 0; if (dx * dx + dz * dz > 81) continue;
      A[0] = c; A[1] = -s; A[2] = s; A[3] = c; A[4] = b.c; A[5] = -b.s; A[6] = b.s; A[7] = b.c;
      for (var k = 0; k < 8; k += 2) { var ax = A[k], az = A[k + 1], q = dx * ax + dz * az, over = hx * Math.abs(c * ax - s * az) + hz * Math.abs(s * ax + c * az) + b.hx * Math.abs(b.c * ax - b.s * az) + b.hz * Math.abs(b.s * ax + b.c * az) - Math.abs(q); if (over < best) { best = over; nx = q < 0 ? -ax : ax; nz = q < 0 ? -az : az; } }
      if (best <= 0) continue; var pk = this.slide ? 1 : Math.min(1, dt * 14); p.x += nx * best * pk; p.z += nz * best * pk;
      if (nx * vx + nz * vz < -4) this.wall = true; else if (this.fwd > 0 && nx * s + nz * c < -.6) { if (this.round < -2) this.side = dx * c - dz * s < 0 ? -1 : 1; this.round = 1.4; p.x += c * 1.8 * this.side * dt; p.z -= s * 1.8 * this.side * dt; }   // (right in front of it: round it, on the side where it already is; see stalk)
    }
  };

  HP.step = function (dt) {
    this.base(dt); var P = G.player, i, L, me = this, p = this.pos; if (this.gone) return; this.mt += dt; this.eye = Math.max(this.mode === 'down' || this.mode === 'dead' ? 0 : .35, this.eye - dt * .9); this.open = M.damp(this.open, this.openTo, this.openTo ? 13 : 16, dt); if (P) { a0.subVectors(P.pos, p); this.d = Math.hypot(a0.x, a0.z); this.b = M.wrap(Math.atan2(a0.x, a0.z) - this.yaw); } else { this.d = 99; this.b = 0; }
    MODE[this.hush && this.mode !== 'dead' ? 'sleep' : this.mode].call(this, P, dt);
    // go there; the walls of the cave stop it
    this.yaw += this.rate * dt; this.spd = M.damp(this.spd || 0, this.fwd, this.slide ? 9 : 4, dt); var vx = Math.sin(this.yaw) * this.spd, vz = Math.cos(this.yaw) * this.spd, R = (this.slide || this.mode === 'down' ? 2.15 : 3.5) * this.scale; this.wall = false; p.x += vx * dt; p.z += vz * dt; for (i = 0; i < 2; i++) { a1.set(0, 0, i ? -1.4 : 1.1); this.toWorld(a1); var cd = W.caveD(a1.x, a1.z); if (cd < R) { var e = .4, pk = this.slide ? 1 : Math.min(1, dt * 4), gx = W.caveD(a1.x + e, a1.z) - W.caveD(a1.x - e, a1.z), gz = W.caveD(a1.x, a1.z + e) - W.caveD(a1.x, a1.z - e), gl = Math.hypot(gx, gz) || 1; p.x += gx / gl * (R - cd) * pk; p.z += gz / gl * (R - cd) * pk; if (!i && (gx * vx + gz * vz) / gl < -4) this.wall = true; } } if (this.mode !== 'dead') this.keepOut(dt, vx, vz);
    this.vel.set((p.x - this.pp.x) / dt, 0, (p.z - this.pp.z) / dt); p.y = M.damp(p.y, W.ground(p.x, p.z, p.y + 1, .5).y, 6, dt); this.lift = M.damp(this.lift, this.liftTo * this.scale + Math.sin(this.t * 1.7) * .03, this.mode === 'down' ? 12 : this.mode === 'slam' && this.mt > .9 ? 20 : 6, dt);
    if (this.mode !== 'down' && this.mode !== 'dead' && this.mode !== 'rise' && this.mode !== 'claw' && this.mode !== 'slam' && this.mode !== 'toss') this.pit = M.damp(this.pit, M.clamp(this.spd * .012, -.05, .12), 4, dt); if (this.mode !== 'down' && this.mode !== 'dead') this.rol = M.damp(this.rol, this.lean(), 5, dt); eu.set(this.pit + (this.jit ? M.rnd(-1, 1) * this.jit * .4 : 0), 0, this.rol + (this.jit ? M.rnd(-1, 1) * this.jit * .4 : 0)); this.tilt.setFromEuler(eu);
    // the feet
    var folded = this.tuck > .5 || this.free || this.mode === 'down' || this.mode === 'dead'; if (!folded && this.live.length) this.walk(this.live, dt, { stride: .9 * this.scale * (this.spd > 3.5 ? 1.15 : 1), dur: M.clamp(.40 - .035 * Math.abs(this.spd) - .03 * Math.abs(this.rate), .20, .42), lift: .55 * this.scale, down: function (l) { me.foot(l); } });
    for (i = 0; i < 6; i++) { L = this.legs[i]; if (!L.alive) continue; if (folded) { if (this.mode === 'down' || this.mode === 'dead') { a1.copy(L.tip); a1.x *= 1.16; a1.z *= 1.12; this.toWorld(a1); a1.y = this.floorAt(a1.x, a1.z); } else if (this.free) { a1.copy(L.tip); a1.y = .35 + .3 * Math.sin(this.t * 30 + i * 2); this.toWorld(a1); } else { a1.set(L.side * 1.75, .55, L.tip.z * .62); this.toWorld(a1); a1.y += this.lift; } L.foot.lerp(a1, 1 - Math.exp(-13 * dt)); L.u = 1; } }
    // (a.go: how fast an arm is going. Tonnes of iron get under way before they strike)
    for (var k in this.arms) { var a = this.arms[k]; a.go += (a.rate - a.go) * (1 - Math.exp(-17 * dt)); a.p.lerp(a.to, 1 - Math.exp(-a.go * dt)); a.jaw = M.damp(a.jaw, a.jawTo, 16, dt); }
    // the shock along the floor
    for (i = this.rings.length - 1; i >= 0; i--) { var r = this.rings[i]; r.r += 15 * dt; for (var q = 0, qn = 1 + r.r / 3; q < qn; q++) { var an = Math.random() * 6.283, ca = Math.cos(an), sa = Math.sin(an); a3.set(ca * 6, 1.4, sa * 6); F.puff(r.p.x + ca * r.r, r.p.y + .1, r.p.z + sa * r.r, 1, { s0: .35, s1: 1.3, speed: .8, dir: a3, a: .55, life: .55, col: [.42, .36, .29] }); }   // the dust it throws up runs with it
       if (P && !r.hit) { var pd = Math.hypot(P.pos.x - r.p.x, P.pos.z - r.p.z); if (Math.abs(pd - r.r) < .7) { r.hit = true; if (P.height < .4) this.whack(P, r.dmg * (1 - .5 * r.r / r.max), r.p, 7, 4); else { SR.emit('hopped'); } } } if (r.r > r.max) this.rings.splice(i, 1); }
    this.c.set(0, 1.75, 0); this.toWorld(this.c); this.c.y += this.lift; if (this.expo) { this.aim.copy(HEART); this.toWorld(this.aim); this.aim.y += this.lift; } else { var best = 1e9, n = null; if (P) this.live.forEach(function (l) { var e = l.lo.c.distanceTo(P.cpos); if (e < best) { best = e; n = l; } }); this.aim.copy(n ? n.lo.c : this.c); }
    if (P && !P.dead && this.mode !== 'dead' && !this.hush) { for (i = 0; i < 2; i++) { a1.set(0, 0, i ? -1.55 : .75); this.toWorld(a1); var ex = P.pos.x - a1.x, ez = P.pos.z - a1.z, el = Math.hypot(ex, ez) || .01, rr = (i ? 1.55 : 1.35) * this.scale + .5; if (el < rr && P.pos.y < p.y + 2.2 * this.scale) W.move(P.pos, ex / el * (rr - el) * .35, ez / el * (rr - el) * .35, .6, 1.8); } }
  };
  HP.lean = function () { var r = 0; this.legs.forEach(function (L) { if (!L.alive) r += L.side; }); return M.clamp(-r * .045, -.12, .12); };
  // crates in its way
  function crush(me, p, r, kind) { W.near(p.x, p.z, r, _bx).forEach(function (b) { if (!b.crate) return; var dx = p.x - b.x, dz = p.z - b.z; if (Math.max(0, Math.abs(b.c * dx - b.s * dz) - b.hx) < r && Math.max(0, Math.abs(b.s * dx + b.c * dz) - b.hz) < r) b.smash(me, kind, p); }); }
  HP.foot = function (L) { var f = L.foot; crush(this, f, .3, 'step'); F.puff(f.x, f.y + .05, f.z, 2, { s0: .25, s1: 1.2, speed: 1.6, a: .4 }); if (Math.random() < .4) F.chips(f.x, f.y + .05, f.z, 0, 1, 0, 3, [.17, .155, .14], { speed: 3 }); snd('hermitStep', f, { vol: .7, rate: M.rnd(.9, 1.1) }); var P = G.player; if (P) Cam.shake(.05 * M.sat(1.3 - P.cpos.distanceTo(f) / 14)); };

  // ------------------------------------------------------------------ being hit
  HP.hurt = function (dmg, h) {
    if (!this.alive || this.hush) return; var p = h.part, me = this, big = h.kind !== 'rivet', P0 = G.player;
    if (h.blast) { var got = false; this.live.slice().forEach(function (L) { var d = L.lo.c.distanceTo(h.from); if (d < 5.2) { me.leg1(L, dmg * (1 - .5 * d / 5.2), h); got = true; } }); if (this.expo) { a1.copy(HEART); this.toWorld(a1); if (a1.distanceTo(h.from) < 6) { this.core(dmg, h); got = true; } } if (!got) this.clank(h); return; }
    if (!p) { if (this.expo && Math.abs(this.b) > 1.6) p = this.heart; else { var bd = 3.4; this.live.forEach(function (L) { var d = L.lo.c.distanceTo(h.at || h.from); if (d < bd) { bd = d; p = L.lo; } }); } } if (!p) { this.clank(h); return; }
    if (p === this.heart && FISTS[h.kind] && P0 && !this.faced(P0.cpos)) { this.clank(h, big); return; } if (p === this.heart) { this.core(dmg * 1.35, h); return; } if (p.leg && p.leg.alive) { this.leg1(p.leg, dmg, h); return; } this.clank(h, big);
  };
  HP.clank = function (h) { h.blocked = true; var p = h.at || this.c; F.sparks(p.x, p.y, p.z, -h.dir.x, .3, -h.dir.z, h.kind === 'rivet' ? 4 : 14); snd(h.kind === 'rivet' ? 'ricochet' : 'clank', p); SR.emit('armour', this); };
  HP.leg1 = function (L, dmg, h) { L.hp -= dmg; var c = L.lo.c; this.bruise(h.at && h.at.distanceTo(c) < 3 ? h.at : c, Math.min(1, .3 + dmg * .012), .85); if (dmg > 20) { F.sparks(c.x, c.y, c.z, -h.dir.x, .4, -h.dir.z, 12, { speed: 9 }); L.kick = 1; } if (L.hp <= 0) this.snap(L, h); };
  HP.snap = function (L, h) {
    L.alive = false; L.lo.alive = L.hi.alive = false; this.live.splice(this.live.indexOf(L), 1); this.nb++; var c = L.lo.c; F.boom(c, 1.8, { noMark: true }); F.sparks(c.x, c.y, c.z, 0, 1, 0, 26, { speed: 13 }); snd('boomS', c); snd('hermitScreech', this.c); this.torn = this.shed('tibia' + L.n, a1.copy(h.dir).multiplyScalar(this.trip ? 13 : 6).add(a2.set(L.side * 3 * Math.cos(this.yaw), 7, -L.side * 3 * Math.sin(this.yaw))), 30, { ws: 4 }); SR.hitstop(.1); Cam.shake(.4); this.bruise(c, 1, 2.2); SR.emit('partBroken', this, L.lo); SR.emit('hermitLeg', this, this.nb); this.leans = -L.side * .16;
    if (this.mode === 'down' || this.mode === 'rise') { this.nbAt = Math.min(this.nbAt, this.nb); return; } if (this.nb - this.nbAt >= 2 || !this.live.length) this.fall(); else { this.tellHurt = 1; this.go('rise'); this.struck = true; this.mt = .4; this.slide = false; this.free = false; }
  };
  HP.core = function (dmg, h) {
    var cap = this.hpMax * (2 - this.phase) / 3; this.hp = Math.max(cap, this.hp - dmg); a1.copy(HEART); this.toWorld(a1); a1.y += this.lift; this.bruise(a1, Math.min(.42, .16 + dmg * .004), 1.1); F.sparks(a1.x, a1.y, a1.z, -Math.sin(this.yaw), .5, -Math.cos(this.yaw), dmg > 20 ? 22 : 4, { speed: 12 }); if (dmg > 20) { F.glow(a1.x, a1.y, a1.z, 2.6, [4, 1.4, .3], .1); F.light(a1, 9, .12, [1, .5, .2], 12); }
    if (this.hp <= cap + .5) { this.phase++; if (this.phase >= 3) { this.hp = 0; this.die(h); return; } F.boom(a1, 3.4, { noMark: true }); snd('boom', a1); Cam.shake(.6); SR.hitstop(.12); SR.slow(.3, .5); SR.emit('hermitPhase', this, this.phase); this.rise(); }
  };
  // the winch in its leg. While it winds up to charge or charges, the leg stays on the hook and the rest goes down on its face
  HP.hooked = function (p, part) {
    var L = part && part.leg, P = G.player; if (!L || !L.alive || this.mode !== 'roll' && this.mode !== 'claw' && this.mode !== 'stalk') return false; var d = P.cpos.clone().sub(L.lo.c).setY(0).normalize(); if (this.mode !== 'roll') { this.leg1(L, 40, { dir: d, kind: 'hook' }); return true; }
    this.trip = true; this.torn = null; this.leg1(L, 1e4, { dir: d, kind: 'hook' }); if (this.mode !== 'down') this.fall(5.5); this.trip = false; SR.emit('hermitTrip', this); return this.torn || true;
  };
  // which leg a hook thrown from o towards d is meant for
  HP.hookAt = function (o, d) { var bd = .7, out = null; this.live.forEach(function (L) { var a = a0.subVectors(L.lo.c, o).angleTo(d); if (a < bd) { bd = a; out = L.lo; } }); return out; };
  HP.die = function (h) { this.alive = false; this.go('dead'); this.expo = true; this.openTo = 1; this.heart.ghost = true; this.liftTo = -.74; this.jit = .05; this.leans = 0; this.rate = this.fwd = 0; this.slide = false; if (this.stone) this.dropRock(); SR.hitstop(.2); SR.slow(.2, 1.1); snd('hermitDie', this.c); SR.emit('ko', this, h); if (this.o.onDie) this.o.onDie(this); };
  // the last of it: the shell goes up. to: what it lived in goes that way
  var GONE = ['shell', 'door_l', 'door_r', 'heart', 'arm_l', 'fore_r', 'femur0l', 'femur1r', 'eyes'];
  HP.burst = function (to) { var p = this.c.clone(), me = this, box = null; F.boom(p, 9); F.boom(a1.copy(p).setY(p.y + 2), 6, { noMark: true }); F.light(p, 90, .7, [1, .6, .3], 60); snd('boomL', p); Cam.quake(p, 16); Cam.shake(1); SR.hitstop(.1); GONE.forEach(function (n) { if (!me.by[n].on) return; a0.set(M.rnd(-9, 9), M.rnd(8, 15), M.rnd(-9, 9)); if (n === 'shell' && to) a0.subVectors(to, p).setY(0).normalize().multiplyScalar(19).setY(8); var d = me.shed(n, a0.clone(), 40, { ws: M.rnd(1, 4) }); if (n === 'shell') box = d; }); this.jit = 0; return box; };
  // ...and how it lies there ever after
  // What is left of it is set down somewhere else between two shots, folded as it fell; from then on it is as solid as anything
  HP.layAt = function (x, z, yaw) {
    var me = this, s = this.scale, p = this.pos; p.set(x, W.ground(x, z, p.y + 1, .5).y, z); this.yaw = yaw; this.base(0); this.pp.copy(p); this.pyaw = yaw; this.laid = true;
    this.legs.forEach(function (L) { if (!L.alive) return; a1.copy(L.tip); a1.x *= 1.16; a1.z *= 1.12; me.toWorld(a1); a1.y = me.floorAt(a1.x, a1.z); L.foot.copy(a1); L.u = 1; });
    W.addBox({ x: x, z: z, hx: 1.5 * s, hz: 2.2 * s, y0: p.y - .5, y1: p.y + 1.9 * s, yaw: yaw, mat: 'metal' });
  };
  HP.strip = function () { var me = this; GONE.forEach(function (n) { me.by[n].on = false; }); this.jit = 0; this.lift = this.liftTo * this.scale; };

  // ------------------------------------------------------------------ the boulder
  // big: the lump of reef the Breakwater throws. Seen from a few metres, so it has a real surface: ledges, wet dark weed low down, barnacles
  var bg = null, bm = null; function reef() {
    if (!bg) { // a ball cut by planes, then worn
      bg = new T.IcosahedronGeometry(1, 16); var p = bg.attributes.position, c = new Float32Array(p.count * 3), i, k, n2 = M.noise2, rr = M.rng(11), cut = []; for (i = 0; i < 17; i++) { var h = 1 - 2 * (i + .5) / 17, a = i * 2.4 + rr() * .7, s = Math.sqrt(1 - h * h); cut.push([Math.cos(a) * s, h, Math.sin(a) * s, .70 + .26 * rr()]); }
      for (i = 0; i < p.count; i++) {
        a0.fromBufferAttribute(p, i).normalize(); var x = a0.x, y = a0.y, z = a0.z, r = 1.06, r2 = 9; for (k = 0; k < cut.length; k++) { var d = x * cut[k][0] + y * cut[k][1] + z * cut[k][2]; if (d > .05) { d = cut[k][3] / d; if (d < r) { r2 = r; r = d; } else if (d < r2) r2 = d; } }
        var edge = M.sat(1 - (r2 - r) * 9), led = n2(y * 6 + n2(x * 2.2, z * 2.2) * 2.4, 4.2 + x), f = n2(x * 11 + 5, z * 11 + y * 9), g = n2(x * 27 + y * 13, z * 27 - y * 19), q = r - edge * .035 + (led - .5) * .055 + (f - .5) * .05 + (g - .5) * .018; p.setXYZ(i, x * q * 1.12, y * q * .92, z * q);
        var v = .035 + .05 * led + .028 * (g - .5) + .035 * edge, weed = M.sat((-y - .15 + (f - .5) * .9) * 2.4), bar = M.sat((g + f - 1.28) * 5) * (1 - weed); c[i * 3] = v * 1.06 * (1 - weed * .72) + bar * .13; c[i * 3 + 1] = v * (1 - weed * .45) + bar * .125; c[i * 3 + 2] = v * .92 * (1 - weed * .8) + bar * .11;
      }
      bg.setAttribute('color', new T.BufferAttribute(c, 3)); bg.deleteAttribute('uv'); bg.deleteAttribute('normal'); if (T.BufferGeometryUtils && T.BufferGeometryUtils.mergeVertices) bg = T.BufferGeometryUtils.mergeVertices(bg, 1e-4); bg.computeVertexNormals(); bg.userData.keep = true;
    }
    if (!bm) { bm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0 }); if (SR.Build && SR.Build.lit) SR.Build.lit(bm); bm.userData.keep = true; } var m = new T.Mesh(bg, bm); m.castShadow = true; m.rotation.set(Math.random() * 6, Math.random() * 6, 0); return m;
  } SR.reef = reef;
  var rg = null, rm = null; function boulder() { if (!rg) { rg = new T.IcosahedronGeometry(1, 3); var p = rg.attributes.position, i; for (i = 0; i < p.count; i++) { a0.fromBufferAttribute(p, i); var n = .78 + .30 * M.noise2(a0.x * 1.7 + 9, a0.y * 1.7 + a0.z * 1.3) + .14 * M.noise2(a0.x * 5 + 3, a0.z * 5 + a0.y * 4); p.setXYZ(i, a0.x * n * 1.1, a0.y * n * .9, a0.z * n); } rg.computeVertexNormals(); rg.userData.keep = true; } if (!rm) { rm = new T.MeshStandardMaterial({ color: SR.col(0x57504a), roughness: .95, flatShading: true }); if (SR.Build && SR.Build.lit) SR.Build.lit(rm); rm.userData.keep = true; } var m = new T.Mesh(rg, rm); m.castShadow = true; m.rotation.set(Math.random() * 6, Math.random() * 6, 0); return m; } SR.boulder = boulder;
  // what they throw takes a moment to carve
  SR.R.makes.rock = function (add) { add(boulder()); }; SR.R.later.push(function (L, add) { var r = L.rigs || []; if (r.indexOf('hermit') >= 0) add(boulder()); if (r.indexOf('breakwater') >= 0) add(reef()); });
  HP.dropRock = function () { if (this.stone) { SR.Foes.toss(this.stone, a0.set(0, 1, 0), 5, { r: .8 }); this.stone = null; } };
  HP.fling = function (P) { var m = this.stone; if (!m) return; this.stone = null; new Rock(this, m, P); snd('whoosh', m.position, { rate: .6 }); };
  function Rock(h, m, P) { this.h = h; this.m = m; this.kind = 'rock'; this.c = this.pos = m.position.clone(); this.aim = this.pos; this.pp = this.pos.clone(); this.r = 1.05; this.bound = 1.1; this.alive = true; this.hp = 60; this.t = 0; this.back = false; var t = M.clamp(this.pos.distanceTo(P.cpos) / 19, .55, 1.6); this.v = this.vel = new V3().subVectors(a0.copy(P.cpos).addScaledVector(P.v, t * .7), this.pos).divideScalar(t); this.v.y += .5 * 14 * t; this.w = new V3(M.rnd(-1, 1), M.rnd(-1, 1), M.rnd(-1, 1)).normalize(); G.actors.push(this); G.foes.push(this); SR.emit('hermitRock', this); }
  var RP = Rock.prototype; RP.step = function (dt) {
    this.pp.copy(this.pos); this.t += dt; if (!this.back) this.v.y -= 14 * dt; else { a0.copy(this.h.c).sub(this.pos).normalize().multiplyScalar(34); this.v.lerp(a0, 1 - Math.exp(-6 * dt)); } this.pos.addScaledVector(this.v, dt); var P = G.player, p = this.pos; if (this.back) { if (this.h.near(p) < 1.6 || p.distanceTo(this.h.c) < 3.6) { this.smash(); this.h.struckBack(p); } } else if (P && p.distanceTo(P.cpos) < 1.75 && !P.dead) { this.h.whack(P, 24, a1.copy(p).addScaledVector(this.v, -.1), 9, 4); this.smash(); return; } if (!this.gone && (p.y < W.ground(p.x, p.z, p.y + 1, .5).y + .5 || W.caveD(p.x, p.z) < .6 || this.t > 4)) this.smash();
  };
  RP.draw = function (al, dt) { this.m.position.lerpVectors(this.pp, this.pos, al); this.m.rotateOnAxis(this.w, dt * 6); if (dt > 0) F.puff(this.m.position.x, this.m.position.y, this.m.position.z, 1, { s0: .3, s1: 1, a: .25, speed: .5 }); if (this.back) F.glow(this.m.position.x, this.m.position.y, this.m.position.z, 1.6, [2.4, 1.5, .8], .05); };
  RP.hurt = function (dmg, h) { if (this.back) return; if (h.kind === 'rivet' || h.kind === 'hook') { this.hp -= dmg; if (this.hp <= 0) this.smash(); return; } this.back = true; this.v.subVectors(this.h.c, this.pos).normalize().multiplyScalar(30); this.ghost = true; SR.slow(.25, .4); SR.hitstop(.12); Cam.shake(.6); Cam.punch(-5); snd('ramHit', this.pos, { rate: .7, vol: 1 }); SR.emit('rockBack', this); };
  RP.smash = function () { if (this.gone) return; var p = this.pos; this.alive = false; this.gone = true; F.chips(p.x, p.y, p.z, 0, 1, 0, 34, [.22, .2, .18], { speed: 10, size: 2.2 }); F.puff(p.x, p.y, p.z, 12, { s0: .6, s1: 3.2, speed: 5 }); Cam.quake(p, 5); snd('crate', p, { rate: .6 }); this.dispose(); };
  RP.dispose = function () { this.gone = true; this.alive = false; if (this.m.parent) this.m.parent.remove(this.m); };
  HP.struckBack = function (p) { if (!this.alive) return; F.boom(p, 3, { noMark: true }); this.bruise(p, 1, 2.6); if (this.live.length && this.mode !== 'down') { var b = null, bd = 1e9; this.live.forEach(function (L) { var d = L.lo.c.distanceTo(p); if (d < bd) { bd = d; b = L; } }); this.leg1(b, 150 * SR.diff().hp, { dir: a3.copy(this.c).sub(p).normalize().clone(), kind: 'debris' }); if (this.mode !== 'down') { this.leans = 0; this.fall(4.2); } } else if (this.mode !== 'down') { this.heat = 0; this.leans = 0; this.fall(6); } };

  // ------------------------------------------------------------------ drawn
  // Does somebody at v see the fire, or has he the wall of the box before him? (No fist goes through it)
  var FISTS = { punch: 1, ram: 1, slam: 1, charge: 1, reel: 1 };
  HP.faced = function (v) { this.toLocal(v, a2); return a2.z < -3.35 - .3 * Math.max(0, Math.abs(a2.x) - .9); };
  // It lies there with its doors open, and whoever comes round it gets them before their eyes: the view swings in by itself, first round the corner, then onto the fire. A hand on the view keeps its say
  HP.lead = function (P, dt) {
    var l = SR.In.look; this.gaze = Math.abs(l.x) + Math.abs(l.y) > .0008 ? .8 : Math.max(0, (this.gaze || 0) - dt); if (this.mode !== 'down' || !this.expo || !P || P.kind !== 'kettle' || P.dead || P.frozen || G.cine || this.gaze > 0 || SR.In.down('aim')) { this.led = 0; return; }
    this.toLocal(P.cpos, a2); var x = a2.x, z = a2.z, seen = this.faced(P.cpos) && Math.abs(x) < 1.1 - (z + 3.3) * .9; if (z > -.6 || Math.hypot(x, z + 3.3) > 6) { this.led = 0; return; }
    if (seen) a1.copy(HEART); else a1.set(x > 0 ? .3 : -.3, 1, -5.3); this.toWorld(a1); var y = Math.atan2(a1.x - P.cpos.x, a1.z - P.cpos.z), off; if (seen) y = this.yaw + M.clamp(M.wrap(y - this.yaw), -.7, .7); off = M.wrap(y - Cam.yaw);   // (from the corner of the box: past the hero and into it, not along its wall)
    if (Math.abs(off) > 2) { this.led = 0; return; }
    this.led = Math.min(1, (this.led || 0) + dt * 2.2); Cam.yaw = M.dampAngle(Cam.yaw, y, 2.6 * this.led, dt); Cam.pitch = M.damp(Cam.pitch, -.1, 1.6 * this.led, dt);
  };
  HP.draw = function (al, dt) { if (!this.gone) { this.lead(G.player, dt); this.render(al, dt); } };
  HP.pose = function (al, dt) {
    var by = this.by, i, L, e = 0, U = this.U, P = G.player; this.inv.copy(this.group.matrixWorld).invert();
    for (i = 0; i < 6; i++) {
      L = this.legs[i]; var cx = by['coxa' + L.n]; if (!L.alive) { var fm = by['femur' + L.n]; fm.rot.setFromAxisAngle(a0.set(0, 0, 1), -L.side * (.75 + .12 * Math.sin(this.t * 9 + i))); if (Math.random() < dt * 5 && this.alive) { this.pt('femur' + L.n, a1.fromArray(fm.def.tip), a2); F.sparks(a2.x, a2.y, a2.z, 0, -1, 0, 3, { speed: 4 }); } continue; }
      L.shown.lerp(L.foot, 1 - Math.exp(-40 * dt)); if (L.u >= 1 && !this.slide && (e = L.shown.distanceToSquared(L.foot)) < .004 || e > 40) L.shown.copy(L.foot); a1.copy(L.shown).applyMatrix4(this.inv); cx.turn = M.clamp(M.wrap(Math.atan2(a1.x - L.piv.x, a1.z - L.piv.z) - L.a0), -.75, .75); a2.set(L.side * .55, 1, 0).transformDirection(this.group.matrixWorld); this.reach('femur' + L.n, 'tibia' + L.n, L.shown, a2);
    }
    for (var k in this.arms) { var a = this.arms[k]; a1.copy(a.p).applyMatrix4(this.group.matrixWorld); a2.set(a.side * .9, 1, -.1).transformDirection(this.group.matrixWorld); this.reach('arm_' + k, 'fore_' + k, a1, a2); by['jawu_' + k].turn = -a.jaw * .55; by['jawd_' + k].turn = a.jaw * .42; }
    by.door_l.turn = 1.9 * this.open + (this.open > .5 ? Math.sin(this.t * 13) * .03 : 0); by.door_r.turn = 1.9 * this.open + (this.open > .5 ? Math.sin(this.t * 11 + 1) * .03 : 0); by.eyes.turn = M.damp(by.eyes.turn, P && this.alive ? M.clamp(this.b, -.7, .7) : 0, 5, dt);
    U.uGlow.value[0].w = 1.4 + 1.0 * Math.sin(this.t * 7) * .3 + 4.5 * this.open * (.8 + .2 * Math.sin(this.t * 23)); var e = this.eye; if (U.uGlow.value[2]) U.uGlow.value[2].set(1, .72 - .5 * M.sat(e - .4), .3 - .25 * M.sat(e - .4), this.hush ? .1 : this.mode === 'dead' ? .1 : 1 + 1.6 * e);
    this.pt('heart', HEART, this.halo.pos); var hot = by.heart.on ? this.open : 0; this.halo.k = hot * (.8 + .2 * Math.sin(this.t * 19)); if (hot > .2) F.light(this.halo.pos, 9 * hot, .05, [1, .45, .14], 11);
    this.pt('eyes', a0.set(0, 2.25, 1.62), this.lampH.pos); this.dir('eyes', a0.set(0, -.16, 1), this.beam.dir); var on = this.hush || this.mode === 'dead' ? 0 : 1; this.lampH.k = on * (.7 + .5 * e); this.lampH.col[1] = 2.6 - 1.8 * M.sat(e - .4); this.beam.k = on * .45;
    if (this.stone) { var ar = this.arms[this.hand]; this.pt('fore_' + this.hand, a0.set(1.18 * ar.side, 1.45, 4.55), this.stone.position); }
  };
  HP.bye = function () { F.drop(this.halo); F.drop(this.lampH); F.drop(this.beam); if (this.stone && this.stone.parent) this.stone.parent.remove(this.stone); };
})();
