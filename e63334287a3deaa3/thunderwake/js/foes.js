/*
 * Everybody who is not Magni (TW.Foes): giants, the drowned, and friends. A Man is a body that can walk a path, carry something, be hit,
 * fly through the air, lie there and get up again; what goes on in the head is a "brain", a function given to it (FIGHT is here).
 * Nobody bleeds. A beaten giant comes apart as snow and stones, one of the drowned goes back to being sea water.
 *
 *   TW.Foes.man('jotun', x, y, z, { yaw, weapon, brain, hp, tag }) -> the man, already in the level
 *   man.go(x, z, speed) · man.stop() · man.turnTo(x, z) · man.hurt(dmg, hit) · man.throwBy(v) · man.pin(hammer) · man.unpin()
 *   TW.Foes.friend('ragna', x, y, z, { say: 'ragna' }): on our side; its mouth and hands go with that voice's lines
 *
 * A blow from one of them is always announced: the weapon goes up and stays up (KINDS.tell seconds) before it comes down.
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, G = TW.G, W = TW.W, F = TW.FX, C = TW.Combat, V3 = T.Vector3, E = TW.Foes = { list: [] };
  // w: in the hand · turn: rad/s · tell: how long the weapon hangs in the air (s) · swing: how fast it falls · hurl: what it throws · mass: what it takes to move them
  var KINDS = E.KINDS = {
    draug:  { hp: 62,  w: 'club',      walk: .9,  run: 3.0, turn: 5, dmg: 9, mass: 1.1, tell: .40, swing: .95, quick: .82, moves: ['chop', 'swing'], wet: true },
    draugb: { hp: 48,  w: 'bonespear', walk: 1.0, run: 3.4, turn: 6, dmg: 9,  mass: 1.0, tell: .30, swing: 1,   quick: .9,  moves: ['swing'], hurl: { prop: 'bonespear', kind: 'spear', speed: 22, dmg: 9, range: 17 }, wet: true },
    jotun:  { hp: 330, w: 'maul',      walk: 1.6, run: 4.0, turn: 3.6, dmg: 18, mass: 3.0, tell: .62, swing: .78, quick: .8, moves: ['chop', 'bigSwing', 'chop'], quake: 3.4, stout: true },
    jotunb: { hp: 210, w: 'greataxe',  walk: 1.6, run: 4.6, turn: 4.4, dmg: 14, mass: 2.4, tell: .50, swing: .85, quick: .85, moves: ['bigSwing', 'swing'], hurl: { prop: 'ice0', kind: 'ice', speed: 19, dmg: 12, range: 24, size: 1.5, r: .3 }, stout: true },
    thrym:  { hp: 1500, w: null, walk: 1.7, run: 4.4, turn: 3.4, dmg: 22, mass: 5, tell: .6, swing: .75, quick: .78, moves: ['chop', 'bigSwing'], quake: 4.4, stout: true },
    busla:  { hp: 420, w: null, walk: 1.5, run: 4.0, turn: 5, dmg: 14, mass: 2.6, tell: .5, swing: .9, moves: ['swing'], hurl: { prop: 'ice1', kind: 'ice', speed: 24, dmg: 15, range: 26, size: 1.2, r: .28, n: 3 }, stout: true },
    // the odd ones. bull: puts its head down and runs; gets out of its own way only by hitting something. caller: stays back, calls up ice under you, and keeps
    // rime on a friend that takes most of every blow until the caller is hit. cask: a drowned one with the sea in a barrel, which is all right anywhere but near you
    bull:   { body: 'jotun', hp: 400, w: null, walk: 1.7, run: 4.2, turn: 3.4, dmg: 16, mass: 3.4, tell: .58, swing: .8, quick: .82, moves: ['bigSwing', 'chop'], quake: 3, stout: true, head: 'horns', charge: { speed: 12.5, dmg: 22, range: 19, tell: .95 }, worth: 1.6 },
    caller: { body: 'jotunb', hp: 170, w: 'staff', walk: 1.6, run: 4.4, turn: 5, dmg: 11, mass: 2.2, tell: .55, swing: .85, quick: .9, moves: ['bigSwing'], stout: true, head: 'antlers', keep: 14, spikes: { range: 27, dmg: 17, r: 1.35, n: 3, tell: .85 }, worth: 1.8 },
    cask:   { body: 'draug', hp: 46, w: null, walk: 1.4, run: 5.2, turn: 6, dmg: 0, mass: 1.1, tell: .4, moves: ['chop'], wet: true, load: 'seacask', boom: { r: 4.4, dmg: 26, fuse: .95 }, worth: 1.4 },
    modi:   { hp: 900, w: null, walk: 1.5, run: 5.6, turn: 9, dmg: 14, mass: 1.6, tell: .24, swing: 1.1, moves: ['swing', 'chop'] }
  };
  var v0 = new V3(), v1 = new V3(), v2 = new V3(), q0 = new T.Quaternion(), tokens = [], snd = function (n, p, o) { if (TW.Audio) TW.Audio.at(n, p, o); }, UPPER = TW.Chars.MASK.upper; E.at = snd;

  function Man(kind, x, y, z, o) {
    o = o || {}; var D = this.D = Object.assign({}, KINDS[kind], o.D); this.kind = kind; this.o = o; this.hpMax = this.hp = (o.hp || D.hp) * TW.diff().hp; this.alive = true; this.tag = o.tag;
    this.body = D.body || kind; var a = this.a = TW.Chars.spawn(this.body); this.big = a.big; this.r = .42 * this.big; this.half = .5 * this.big; this.bound = 1.05 * this.big;
    this.pos = new V3(x, y, z); this.pp = this.pos.clone(); this.c = new V3(x, y + .95 * this.big, z); this.aim = new V3(x, y + 1.28 * this.big, z); this.vel = new V3(); this.yaw = o.yaw || 0; this.want = this.yaw; this.spd = 0; this.t = Math.random() * 9; this.id = Math.random();
    TW.R.scene.add(a.root); a.root.position.copy(this.pos); a.root.rotation.y = this.yaw; a.quick = D.quick || 1; a.fists = { l: .3, r: .3 }; var me = this; this.wn = o.weapon === undefined ? D.w : o.weapon; if (this.wn) this.arm(this.wn); a.onLod = function (l) { if (me.gun) TW.Props.far(me.gun, l > 0); };
    if (this.big > 1.2) a.onStep = function (s, at) { if (me.speed > 1) { snd('stompG', at, { vol: Math.min(1, .3 + me.speed * .14), rate: M.rnd(.92, 1.08) }); TW.Cam.quake(at, 1.1); F.puff(at.x, at.y + .04, at.z, 1, { s0: .15, s1: .9, a: .25 }); } };
    this.path = null; this.pi = 0; this.moveS = 0; this.down = 0; this.stag = 0; this.wait = .3 + Math.random(); this.hurlT = M.rnd(1.5, 4.5); this.brain = o.brain || E.FIGHT; this.aimYaw = 0; this.aimP = 0; this.pinT = 0; this.hitAgo = 9; this.L = {}; ['throwWind', 'throwOut', 'pinned', 'heavy', 'stagger'].forEach(function (n) { me.L[n] = a.layer(n, { pose: TW.Poses.P[n], rate: 9 }); });
    ['kneel'].forEach(function (n) { me.L[n] = a.layer(n, { pose: TW.Poses.P[n], rate: 7 }); }); this.kneel = 0; this.spT = M.rnd(1.5, 3); this.chT = M.rnd(1.5, 4); if (D.head) this.wear(D.head); if (D.load) this.carry(D.load); if (o.shield) this.giveShield(); if (D.wet) a.setIdle('waitF', 0); G.actors.push(this); G.foes.push(this);
  }
  E.man = function (kind, x, y, z, o) { if (y == null) y = W.ground(x, z, 1e3, 0).y; return new Man(kind, x, y, z, o); };
  E.Man = Man; var MP = Man.prototype;
  MP.arm = function (n) { if (this.gun) { this.a.hold(null); if (this.gun.parent) this.gun.parent.remove(this.gun); } this.wn = n; this.gun = null; if (!n) return; this.gun = TW.Props.make(n); this.gun.scale.setScalar(this.big); if (!/maul|greataxe|oar|spear|bonespear/.test(n)) this.gun.userData.single = true; this.a.hold(this.gun); };
  // on the head: horns, antlers. Set straight while the body stands as it was made
  MP.wear = function (n) { var h = this.a.bones.Head, g = TW.Props.make(n), q = new T.Quaternion(), p = new V3(), r = this.a.root; r.updateMatrixWorld(true); h.getWorldQuaternion(q); g.quaternion.copy(q.invert()).multiply(r.getWorldQuaternion(new T.Quaternion())); h.getWorldPosition(p); var f = v2.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); p.addScaledVector(f, .01 * this.big); p.y += .125 * this.big; g.position.copy(h.worldToLocal(p)); g.scale.setScalar(this.big); h.add(g); this.gear = g; return this; };
  // held up in both arms
  MP.carry = function (n) { var g = this.load = TW.Props.make(n); g.position.set(0, 1.62 * this.big, .20 * this.big); g.rotation.z = 1.57; g.scale.setScalar(this.big); this.a.root.add(g); this.a.handAt = { l: { p: new V3(), q: null, w: 1, pole: new V3(.8, -.2, .1) }, r: { p: new V3(), q: null, w: 1, pole: new V3(-.8, -.2, .1) } }; return this; };
  // somebody on our side (or somebody who is only talking): the same body, out of the fight. o.say: whose lines move this mouth
  E.cast = {}; E.friend = function (name, x, y, z, o) {
    KINDS[name] = KINDS[name] || { hp: 1e6, w: null, walk: 1.35, run: 4.6, dmg: 0, mass: 1, moves: ['swing'] }; var m = E.man(name, x, y, z, Object.assign({ brain: E.IDLE, weapon: null }, o)); G.foes.splice(G.foes.indexOf(m), 1); G.allies.push(m); m.friend = true; E.cast[(o && o.say) || name] = m; if (o && o.idle) { m.idle = o.idle; m.a.setIdle(o.idle, 0); } return m;
  };
  E.turn = function (m, foe) { // a friend becomes somebody to fight, or the other way round
    var i = G.allies.indexOf(m), j = G.foes.indexOf(m); if (foe) { if (i >= 0) G.allies.splice(i, 1); if (j < 0) G.foes.push(m); m.friend = false; m.brain = m.o.brain2 || E.FIGHT; } else { if (j >= 0) G.foes.splice(j, 1); if (i < 0) G.allies.push(m); m.friend = true; m.brain = E.IDLE; }
  };
  E.IDLE = function (m, dt) { if (m.script && m.script(m, dt)) return; if (m.watch) { var p = typeof m.watch === 'function' ? m.watch() : m.watch; if (p) { if (!m.path && !m.fixed) m.turnTo(p.x, p.z); m.aimYaw = M.clamp(M.wrap(Math.atan2(p.x - m.pos.x, p.z - m.pos.z) - m.yaw), -.9, .9); } } else m.aimYaw = 0; };
  TW.on('line', function (id, who) { var folk = who === 'folk' && TW.Speech && TW.Speech.actor(who); for (var k in E.cast) { var m = E.cast[k]; if (m.gone || !m.alive || m.rag) continue; var on = folk ? m.a === folk : k === who; if (on !== !!m.talking) { m.talking = on; if (!m.noTalk) m.a.setIdle(on ? (TW.Chars.fem(m.kind) ? 'talkF' : Math.random() < .5 ? 'talk' : 'talk2') : m.idle || null, .3); } } });

  // ------------------------------------------------------------------ walking
  MP.go = function (x, z, speed, near) { // a new way there (or the same one again, cheaply)
    this.moveS = speed; this.nearD = near || .35; if (this.dest && Math.hypot(this.dest.x - x, this.dest.z - z) < .6 && this.path) return true; this.dest = { x: x, z: z }; this.path = W.nav ? W.path(this.pos.x, this.pos.z, x, z, 2600, this.pos.y) : [{ x: x, z: z }]; this.pi = 0; this.stuck = 0; if (!this.path) { this.path = null; this.dest = null; return false; } return true;
  };
  MP.stop = function () { this.path = null; this.dest = null; this.moveS = 0; };
  MP.arrived = function () { return !this.path; };
  MP.turnTo = function (x, z) { this.want = Math.atan2(x - this.pos.x, z - this.pos.z); };
  MP.steer = function (dt) {
    var sp = 0, dir = this.yaw; v0.set(0, 0, 0);
    if (this.path && this.stag <= 0) {
      var p = this.path[this.pi], dx = p.x - this.pos.x, dz = p.z - this.pos.z, d = Math.hypot(dx, dz); if (d < (this.pi < this.path.length - 1 ? .45 : this.nearD)) { this.pi++; if (this.pi >= this.path.length) { this.path = null; this.dest = null; } } else { v0.set(dx / d, 0, dz / d); sp = this.moveS; if (this.pi === this.path.length - 1) sp = Math.min(sp, .5 + d * 3); }
    }
    // keep out of each other's way
    var ox = 0, oz = 0; for (var i = 0; i < G.actors.length; i++) { var b = G.actors[i]; if (b === this || !b.pos || !b.a || b.rag || !b.alive) continue; var ex = this.pos.x - b.pos.x, ez = this.pos.z - b.pos.z, e = ex * ex + ez * ez; var gap = .9 * (this.big + (b.big || 1)) / 2; if (e < gap * gap && e > 1e-5 && Math.abs(this.pos.y - b.pos.y) < 1.2) { e = Math.sqrt(e); var pk = 2.4 * (b.big || 1) / this.big; ox += ex / e * (gap - e) * pk; oz += ez / e * (gap - e) * pk; } }
    this.spd = M.approach(this.spd, sp, sp > this.spd ? 9 : 13, dt); if (sp > 0) { this.mx = M.damp(this.mx || 0, v0.x, 9, dt); this.mz = M.damp(this.mz || 0, v0.z, 9, dt); } var L = Math.hypot(this.mx || 0, this.mz || 0) || 1, x = (this.mx || 0) / L * this.spd + ox, z = (this.mz || 0) / L * this.spd + oz, bx = this.pos.x, bz = this.pos.z;
    if (Math.abs(x) + Math.abs(z) > .01) { W.move(this.pos, x * dt, z * dt, .3 * this.big, 1.7 * this.big); if (this.path && Math.hypot(this.pos.x - bx, this.pos.z - bz) < this.spd * dt * .25) { this.stuck += dt; if (this.stuck > .8) { this.path = null; this.dest = null; } } else this.stuck = 0; }
    // the floor under the feet: step up and down, or fall
    var g = W.ground(this.pos.x, this.pos.z, this.pos.y, .5); if (this.pos.y > g.y + .55 || this.fall) { this.fall = (this.fall || 0) - 22 * dt; this.pos.y += this.fall * dt; if (this.pos.y <= g.y) { this.pos.y = g.y; if (this.fall < -11) this.throwBy(v1.set(0, 0, 0)); else if (this.big > 1.2 && this.fall < -4) { TW.Cam.quake(this.pos, 5); F.puff(this.pos.x, this.pos.y, this.pos.z, 8, { s1: 2.6, speed: 3 }); snd('stompG', this.pos); } this.fall = 0; } } else this.pos.y = this.pos.y < g.y ? M.damp(this.pos.y, g.y, 18, dt) : Math.max(g.y, this.pos.y - 5 * dt);
    this.vel.set((this.pos.x - this.pp.x) / dt, 0, (this.pos.z - this.pp.z) / dt); this.speed = Math.hypot(this.vel.x, this.vel.z);
    if (this.speed > .5 && !this.strafe) this.want = Math.atan2(this.vel.x, this.vel.z); this.yaw = M.approachAngle(this.yaw, M.dampAngle(this.yaw, this.want, this.D.turn || 9, dt), this.D.turn || 9, dt);
  };

  // ------------------------------------------------------------------ every step
  MP.step = function (dt) {
    this.t += dt; this.pp.copy(this.pos); this.wait -= dt; this.stag -= dt; this.hurlT -= dt; this.hitAgo = this.hitAgo + dt; this.kneelC = (this.kneelC || 0) - dt; this.spT -= dt; this.chT -= dt;
    if (this.rag) { this.stepRag(dt); return; } if (!this.alive) return;
    if (this.ride) { this.ride(this, dt); this.vel.set(0, 0, 0); this.speed = 0; } // (sitting in a boat, on a bench, in the chariot)
    else if (this.pinT > 0) { this.pinT -= dt; this.vel.set(0, 0, 0); this.speed = 0; this.stop(); if (this.pinT <= 0) this.unpin(); }
    else if (this.kneel > 0) { this.kneel -= dt; this.vel.set(0, 0, 0); this.speed = 0; this.stop(); if (this.kneel <= 0) { this.kneelC = 6; this.wait = Math.max(this.wait, .5); } this.steer(dt); }
    else if (this.upT > 0) { this.upT -= dt; this.vel.set(0, 0, 0); this.speed = 0; } else { this.brain(this, dt); if (this.rag || !this.alive) return; this.steer(dt); }
    this.c.set(this.pos.x, this.pos.y + .95 * this.big, this.pos.z); this.aim.set(this.pos.x, this.pos.y + 1.28 * this.big, this.pos.z);
    if (!this.ride && !this.D.wet && TW.Water && TW.Water.on && this.pos.y < TW.Water.level - 1.1 * this.big) this.throwBy(v1.set(0, 1, 0));
  };
  MP.stepRag = function (dt) {
    var r = this.a.rag; if (!r) { this.rag = false; return; } this.c.copy(r.p.pelvis); this.aim.copy(r.p.chest); this.pos.copy(r.p.pelvis); this.down += dt;
    var wet = TW.Water && TW.Water.on && r.p.pelvis.y < TW.Water.height(r.p.pelvis.x, r.p.pelvis.z) + .2; if (wet && !this.wet) { this.wet = true; F.splash(r.p.pelvis.x, r.p.pelvis.y, r.p.pelvis.z, 1.5 * this.big); snd('splashM', r.p.pelvis); if (this.alive && !this.D.wet && !this.friend) this.out({ kind: 'sea' }, true); }
    if (!this.hitG && this.down > .12 && r.p.pelvis.y - W.ground(r.p.pelvis.x, r.p.pelvis.z, r.p.pelvis.y + .3, .5).y < .32 * this.big) { this.hitG = true; F.puff(r.p.pelvis.x, r.p.pelvis.y, r.p.pelvis.z, 3 * this.big, { s0: .3, s1: 1.3 * this.big, speed: 1.4, a: .4 }); snd(this.big > 1.2 ? 'stompG' : 'bodyfall', r.p.pelvis); if (this.big > 1.2) TW.Cam.quake(r.p.pelvis, 5); }
    if (this.alive && TW.Rag.settled(this.a) && this.down > 1.5) { var u = TW.Rag.release(this.a); this.pos.set(u.x, W.ground(u.x, u.z, r.p.pelvis.y + .5, .5).y, u.z); this.pp.copy(this.pos); this.yaw = this.want = u.yaw; this.rag = false; var m = this.a.move('getUp'); this.upT = m ? m.dur * .95 : 1; this.stop(); this.fall = 0; this.wet = false; if (this.gun && this.gun.parent !== this.a.root) this.a.hold(this.gun); }
    if (!this.alive) { this.goT = (this.goT || 0) + dt; if (this.goT > (this.D.wet ? 1.5 : 2.1) && !this.melted) this.melt(); }
  };
  // a beaten one does not lie there: the drowned run back into the sea, giants fall in as snow and stone
  MP.melt = function () {
    if (this.friend) return; this.melted = true; this.gone = true; var r = this.a.rag, p = r ? r.p : { pelvis: this.c, chest: this.aim }, b = this.big, me = this, w = this.D.wet;
    ['pelvis', 'chest', 'head', 'knL', 'knR', 'haL', 'haR'].forEach(function (j) { var q = p[j]; if (!q) return; if (w) { F.puff(q.x, q.y, q.z, 2, { s0: .2, s1: .9, speed: .8, a: .5, col: [.26, .34, .30] }); F.chips(q.x, q.y, q.z, 0, 1, 0, 3, [.08, .11, .07], { speed: 2.5 }); } else { F.puff(q.x, q.y, q.z, 3, { s0: .4 * b, s1: 1.5 * b, speed: 1.6, a: .6, col: [.82, .88, .94] }); F.chips(q.x, q.y, q.z, 0, 1, 0, 6, [.6, .68, .74], { speed: 4, size: 1.8 }); } });
    if (w) { F.splash(p.pelvis.x, p.pelvis.y - .1, p.pelvis.z, .9); snd('melt', this.c); } else { snd('crumble', this.c); for (var i = 0; i < 3; i++) { var m = TW.Props.make('ice' + i); m.position.copy(i ? p.chest : p.pelvis); m.scale.setScalar(.8 * b); TW.R.scene.add(m); E.toss(m, v1.set(M.rnd(-2, 2), M.rnd(1, 3), M.rnd(-2, 2)), 6, { r: .18 }); } }
    if (this.onGone) this.onGone(); TW.emit('melted', me);
  };
  // thrown: v (m/s) added to how it was moving
  MP.throwBy = function (v, at) {
    if (this.ride) this.ride = null; this.kneel = 0; this.rush = this.cast = null; this.a._vel = this.vel.clone(); if (this.a.rag) { TW.Rag.push(this.a, v, at); return; } this.a.root.position.copy(this.pos); this.a.root.rotation.y = this.yaw; TW.Rag.start(this.a, v, at, { dead: !this.alive }); this.rag = true; this.down = 0; this.hitG = false; this.att = null; drop(tokens, this); if (this.a.rag) this.a.rag.alive = this.alive;
  };
  function drop(l, x) { var i = l.indexOf(x); if (i >= 0) l.splice(i, 1); }
  // how hard each kind of blow throws people (m/s), and how much of it goes up
  var THROW = E.THROW = { strike: [6.4, .16], heavy: [12.5, .34], lift: [9.6, 1.35], spike: [12, -.5], rush: [13, .3], finish: [15, .3], hammer: [9.5, .24], back: [8.5, .26], bolt: [10, .42], slam: [12.5, .58], whirl: [6.6, .18], punch: [3, .1], shove: [8.4, .22], oar: [8.8, .2], axe: [8, .2], blast: [11, .55], car: [17, .4], spear: [7, .2], ice: [8, .3], stone: [8, .3], rope: [0, 0] };
  MP.hurt = function (dmg, h) {
    var th = THROW[h.kind] || [5, .2], d = h.dir, k = th[0] / this.D.mass * M.clamp(Math.sqrt(dmg / 45), .8, 1.7) * (h.full ? 1.25 : 1); if (this.untouch) return; if (!this.alive) { if (this.a.rag) TW.Rag.push(this.a, v1.copy(d).multiplyScalar(k * .8).setY(k * th[1] * .9), h.at); return; }
    this.blocked = false; if (this.shield && !(this.pinT > 0) && this.stag <= 0 && /strike|heavy|punch|shove|oar|hammer|back|axe|rush|lift|spike/.test(h.kind) && d.x * Math.sin(this.yaw) + d.z * Math.cos(this.yaw) < -.25) { this.guardHit(h); return; } if (this.ward && this.warded(h)) { dmg *= .28; k *= .3; } if (this.pinT > 0 || this.kneel > 0) { dmg *= 1.3; k = 0; } if (h.kind === 'lift' && this.big < 1.2) k = Math.max(k, 8.2); this.hp -= dmg; this.hitAgo = 0; this.alarm = 1; if (this.onHurt && this.onHurt(dmg, h) === false) return; if (h.kind === 'bolt') this.shock = .5; if (this.D.boom) { this.boom(h); return; } if (this.D.spikes) this.wardC = 5;
    if (this.hp <= 0) { if (this.last) { this.hp = 1; this.last(h); return; } k = Math.max(k, 5.5); this.out(h); v1.copy(d).multiplyScalar(k * 1.15).setY(k * th[1] + 1.5); this.throwBy(v1, h.at); return; }
    if (k > 7) { v1.copy(d).multiplyScalar(k * .85).setY(k * th[1] + 1); this.throwBy(v1, h.at); return; }
    this.a.flinch(d.x, d.z, Math.min(1, .35 + dmg / 40 / this.D.mass)); if (this.big > 1.2) { if (this.kneel > 0) return; this.poise = (this.poise || 0) + dmg * (h.kind === 'lift' ? 2.4 : h.kind === 'spike' || h.kind === 'rush' ? 1.7 : h.kind === 'back' && TW.Runes && TW.Runes.has('home') ? 5 : 1); if (this.poise > this.hpMax * .22) { this.poise = 0; this.rush = null; if (this.canKneel() && !(this.kneelC > 0)) { this.kneel = 2.8; this.stag = 0; this.att = null; drop(tokens, this); this.a.endMove(); snd('gruntG', this.pos); F.puff(this.pos.x, this.pos.y + .1, this.pos.z, 6, { s0: .3, s1: 1.8, speed: 2, a: .4 }); TW.Cam.quake(this.pos, 3); TW.emit('kneel', this); return; } this.stag = .75; this.att = null; drop(tokens, this); this.a.endMove(); this.a.playFull('hit', { fade: .06, speed: .85 }); snd('gruntG', this.pos); } } else if (dmg > 9) { this.stag = .38; this.att = null; drop(tokens, this); this.a.endMove(); this.a.playFull('hit', { fade: .05, speed: 1.35 }); this.pos.x += d.x * .12; this.pos.z += d.z * .12; }
  };
  // nearly done for, and nobody the story still needs: it can be finished
  MP.canKneel = function () { return this.big > 1.2 && this.hp < this.hpMax * .5 && !this.last && !this.o.noFin && !this.friend && /^(jotun|jotunb)$/.test(this.body) && !this.rag && !this.ride; };
  // rime on it, sent by a caller: most of the blow stops there
  MP.warded = function (h) { var w = this.ward; if (!w.alive || w.rag || w.pinT > 0 || w.kneel > 0 || w.stag > 0 || w.wardC > 0) { this.ward = null; return false; } var at = h.at || this.aim; F.chips(at.x, at.y, at.z, -h.dir.x, .4, -h.dir.z, 9, [.55, .75, .9], { speed: 5 }); F.ring(at.x, at.y, at.z, .15, 1.8, .2, [.7, 1.5, 2.6], { n: h.dir, a: .7 }); snd('iceBreak', at, { vol: .6, rate: M.rnd(1.1, 1.3) }); TW.emit('warded', this); return true; };
  // the barrel goes up: everyone near is thrown, his own side most of all
  MP.boom = function (h) { if (this.boomed) return; this.boomed = true; var B = this.D.boom, x = this.pos.x, z = this.pos.z, y = this.pos.y, p = new V3(x, y + 1, z), me = this; if (this.load) { if (this.load.parent) this.load.parent.remove(this.load); this.load = null; this.a.handAt = null; } this.out({ kind: 'blast', dir: h && h.dir ? h.dir.clone() : new V3(0, 1, 0) }, true); this.throwBy(v1.set(M.rnd(-3, 3), 9, M.rnd(-3, 3)));
    F.splash(x, y, z, 3.4); F.ring(x, y + .15, z, .5, B.r * 1.3, .4, [.5, 1.6, 1.4], { look: 1, a: .7 }); F.ring(p.x, p.y, p.z, .3, B.r, .3, [.7, 2.2, 1.8], { face: true, a: .6 }); F.puff(x, y + .6, z, 14, { s0: .6, s1: 3.4, speed: 6, a: .5, col: [.42, .56, .52] }); F.light(p, 40, .22, [.4, 1, .8], 14); snd('woodBreak', p); snd('slamG', p); TW.Cam.quake(p, 7); TW.hitstop(.05); if (TW.Cover) TW.Cover.gust(x, z, 9, 1.3); C.blast(p, B.r, B.dmg, { mine: false }); C.blast(p, B.r * 1.15, B.dmg * 3.6, { kind: 'blast', force: 13 }); TW.emit('boom', me); };
  // the shield takes it. Three blows on it, or anything that shakes the ground, and it drops for a moment
  MP.giveShield = function () { if (!this.shield) { this.shield = TW.Props.make('shield' + (1 + Math.floor(Math.random() * 3))); this.shield.scale.setScalar(this.big * 1.55); this.a.root.add(this.shield); this.guard = 0; this.a.handAt = { l: { p: new V3(), q: null, w: 1, pole: new V3(.7, -.5, .1) }, r: { p: new V3(), w: 0 } }; } return this; };
  MP.guardHit = function (h) { this.blocked = true; this.hitAgo = 0; this.guard += h.kind === 'heavy' ? 2 : 1; var at = h.at || this.aim; F.sparks(at.x, at.y, at.z, -h.dir.x, .5, -h.dir.z, 16, { speed: 8 }); F.ring(at.x, at.y, at.z, .15, 1.6, .2, [1.8, 1.5, 1], { n: h.dir, a: .7 }); snd('clank', at, { rate: M.rnd(.85, 1.05) }); this.pos.x += h.dir.x * .16; this.pos.z += h.dir.z * .16; if (this.guard >= 4) { this.guard = 0; this.stag = 1.7; this.att = null; drop(tokens, this); this.a.endMove(); this.a.playFull('hit', { fade: .05, speed: .7 }); snd('gruntG', this.pos); TW.emit('guardOpen', this); } TW.emit('blocked', this, h); };
  MP.dropShield = function (v) { var s = this.shield; if (!s) return; this.shield = null; this.a.handAt = null; s.getWorldPosition(v2); s.getWorldQuaternion(q0); if (s.parent) s.parent.remove(s); TW.R.scene.add(s); s.position.copy(v2); s.quaternion.copy(q0); E.toss(s, v1.copy(v || v1.set(0, 0, 0)).multiplyScalar(6).setY(4), 8); };
  // nailed down by the hammer: only what is too big to be carried off by it
  MP.pin = function (h) { if (this.big < 1.2 || this.noPin || this.pinT > 0) return false; this.rush = null; this.cast = null; this.kneel = 0; this.pinT = TW.TUNING.hammer.pin; this.att = null; drop(tokens, this); this.a.endMove(); this.stop(); this.pinnedBy = h; snd('gruntG', this.pos); TW.emit('pinned', this); return true; };
  MP.unpin = function () { this.pinT = 0; this.pinnedBy = null; this.wait = Math.max(this.wait, .6); };
  MP.pinAt = function (out) { return out.set(this.pos.x + Math.sin(this.yaw) * .30 * this.big, this.pos.y + .92 * this.big, this.pos.z + Math.cos(this.yaw) * .30 * this.big); };
  MP.out = function (h, quiet) { if (!this.alive) return; this.alive = false; this.hp = 0; this.pinT = 0; this.kneel = 0; this.rush = this.cast = this.ward = null; if (this.load) { if (this.load.parent) this.load.parent.remove(this.load); this.load = null; this.a.handAt = null; } drop(tokens, this); this.dropShield(h.dir); if (this.gun) { this.gun.getWorldPosition(v2); this.gun.getWorldQuaternion(q0); this.a.hold(null); TW.R.scene.add(this.gun); this.gun.position.copy(v2); this.gun.quaternion.copy(q0); E.toss(this.gun, v1.copy(h.dir || v1.set(0, 1, 0)).multiplyScalar(5).setY(4).add(this.vel), 7); this.gun = null; } if (this.a.rag) this.a.rag.alive = false; if (!quiet) snd(this.big > 1.2 ? 'gruntG' : this.D.wet ? 'groan' : 'grunt', this.pos); TW.emit('ko', this, h); var P = G.player; if (P && !P.dead && !this.friend) P.hp = Math.min(P.hpMax, P.hp + (this.big > 1.2 ? 9 : 5) * (TW.Runes && TW.Runes.has('wind') ? 2 : 1)); }; // (each one down is a breath)

  // ------------------------------------------------------------------ drawn
  MP.draw = function (al, dt) {
    var a = this.a, L = this.L, at = this.att;
    if (!this.rag && this.alive) {
      if (!this.ride) { a.root.position.lerpVectors(this.pp, this.pos, al); a.root.rotation.y = this.upT > 0 ? this.yaw : M.dampAngle(a.root.rotation.y, this.yaw, 24, dt); } var mv = this.speed > .25 ? Math.atan2(this.vel.x, this.vel.z) : this.yaw;
      a.drive({ speed: this.speed || 0, dir: M.wrap(mv - this.yaw), strafe: this.strafe ? 1 : 0, ready: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 }); a.setAim(M.clamp(this.aimP, -.95, 1.0), M.clamp(this.aimYaw, -1.1, 1.1));
      // the arm that throws: back, and through
      L.throwWind.to = at && at.hurl && !at.done ? 1 : 0; L.throwOut.to = at && at.hurl && at.done && at.t < at.at + .22 ? 1 : 0; L.throwWind.rate = 8; L.throwOut.rate = L.throwOut.to ? 26 : 6; L.pinned.to = this.pinT > 0 ? 1 : 0; L.kneel.to = this.kneel > 0 ? 1 : 0; L.kneel.rate = this.kneel > 0 ? 9 : 5; L.pinned.rate = 11; L.stagger.to = this.weak ? .7 : 0; L.heavy.to = this.big > 1.2 && this.pinT <= 0 && !this.friend ? .35 : 0; L.heavy.mask = L.throwWind.mask = L.throwOut.mask = UPPER; if (this.pose) this.pose(a, dt);
    }
    if (this.shield) { var hl = a.handAt.l, open = this.stag > 0 || this.pinT > 0 || this.rag, by = a.root.rotation.y, bs = Math.sin(by), bc = Math.cos(by), rp = a.root.position; this.gd = M.damp(this.gd == null ? 1 : this.gd, open ? 0 : at && !at.done ? .45 : 1, 9, dt); hl.w = this.gd; hl.p.set(rp.x + (bs * .62 + bc * .12) * this.big, rp.y + 1.12 * this.big, rp.z + (bc * .62 - bs * .12) * this.big); }
    if (this.load) { var rp2 = a.root.position, yw = a.root.rotation.y, lx = Math.cos(yw) * .27 * this.big, lz = -Math.sin(yw) * .27 * this.big, fz2 = .20 * this.big, sh = this.fuse > 0 ? M.rnd(-.03, .03) : 0; this.load.position.x = sh; a.handAt.l.p.set(rp2.x + lx + Math.sin(yw) * fz2, rp2.y + 1.60 * this.big, rp2.z + lz + Math.cos(yw) * fz2); a.handAt.r.p.set(rp2.x - lx + Math.sin(yw) * fz2, rp2.y + 1.60 * this.big, rp2.z - lz + Math.cos(yw) * fz2); if (this.fuse > 0 || Math.random() < dt * 8) F.glow(this.c.x, this.pos.y + 1.7 * this.big, this.c.z, this.fuse > 0 ? 1.4 : .7, [.25, 1.1, .8], .06, 1); }
    a.update(dt); if (this.shield) { a.bones.hand_l.getWorldPosition(v0); a.root.worldToLocal(v0); this.shield.position.copy(v0); this.shield.position.z += .10 * this.big; this.shield.rotation.set(-.12 + (1 - this.gd) * .8, (1 - this.gd) * .9, 0); } if (this.gone) return; if (!this.noBlob) { if (!a.rag || !a.rag.frozen) F.blob(a.root.position.x, a.root.position.y, a.root.position.z, this.big); else F.blob(this.c.x, a.root.position.y, this.c.z, 1.4 * this.big); }
    if (this.shock > 0) { this.shock -= dt; if (Math.random() < dt * 22) F.arcs(this.c.x + M.rnd(-.4, .4), this.c.y + M.rnd(-.5, .6), this.c.z + M.rnd(-.4, .4), .8 * this.big, 1); } if (this.D.wet && Math.random() < dt * 5) F.p({ x: this.c.x + M.rnd(-.3, .3), y: this.c.y + M.rnd(-.4, .5), z: this.c.z + M.rnd(-.3, .3), vx: 0, vy: 0, vz: 0, life: .5, s0: .025, s1: .02, r: .4, g: .5, b: .48, a: .7, grav: 9, tile: F.TILE.CHIP, look: 0 });
  };
  var fr = new T.Frustum(), pm = new T.Matrix4(), sph = new T.Sphere(), frT = -1; function inView(p) { var c = TW.R.camera; if (frT !== G.time) { frT = G.time; fr.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix, pm.copy(c.matrixWorld).invert())); } sph.center.copy(p); sph.radius = 1.4; return fr.intersectsSphere(sph); } E.inView = inView;
  MP.dispose = function () { this.gone = true; drop(tokens, this); if (this.a.rag) { TW.Rag.list = TW.Rag.list.filter(function (r) { return r !== this.a.rag; }, this); this.a.rag = null; } if (this.gun && this.gun.parent) this.gun.parent.remove(this.gun); this.a.dispose(); };

  // ------------------------------------------------------------------ things that fly off and lie about: tossed weapons, plates, chunks
  var loose = [], ax = new V3(), qs = new T.Quaternion(), fl = {};
  E.toss = function (m, v, life, o) { var d = Object.assign({ m: m, v: v.clone(), w: new V3(M.rnd(-1, 1), M.rnd(-1, 1), M.rnd(-1, 1)).normalize(), ws: M.rnd(5, 14), t: 0, life: life || 10, r: .06, still: false }, o); loose.push(d); if (loose.length > 40) kill(loose.shift()); return d; };
  function kill(d) { if (d.end) d.end(d); if (d.m.parent) d.m.parent.remove(d.m); }
  E.stepLoose = function (dt) {
    for (var i = loose.length - 1; i >= 0; i--) { var d = loose[i], p = d.m.position; d.t += dt; if (d.t > d.life && (!inView(p) || d.t > d.life + 8)) { kill(d); loose.splice(i, 1); continue; } if (d.still) continue; d.v.y -= 20 * dt; p.addScaledVector(d.v, dt); d.m.quaternion.premultiply(qs.setFromAxisAngle(d.w, d.ws * dt)); if (d.each) d.each(d, dt); W.floor(p.x, p.y + .4, p.z, fl); if (p.y < fl.y + d.r) { if (fl.water) { F.splash(p.x, fl.y, p.z, Math.min(3, .5 + d.r * 1.2)); kill(d); loose.splice(i, 1); continue; } p.y = fl.y + d.r; var im = -d.v.y; d.v.y *= -.32; d.v.x *= .62; d.v.z *= .62; d.ws *= .55; if (im > 2.5) { if (d.land) d.land(d, im); else snd(d.m.name && /ice/.test(d.m.name) ? 'iceBreak' : 'clank', p, { vol: Math.min(.7, im * .06) }); if (d.r > .5) F.puff(p.x, p.y - d.r, p.z, 4, { s1: 2.5 * d.r }); } if (im < 1.2) { d.still = true; } } }
  };
  E.clearLoose = function () { spikes.forEach(function (s) { if (s.g) TW.R.scene.remove(s.g); }); spikes.length = 0; E.cast = {}; loose.forEach(kill); loose.length = 0; tokens.length = 0; };

  // ================================================================== the head: a fight
  // Only so many come at you at once (MAX); the rest walk round, a little way off, and wait for their turn.
  var _cv = [], MAX = { easy: 2, normal: 3, hard: 4 };
  function sees(m, P) { return W.los(m.pos.x, m.pos.y + 1.5 * m.big, m.pos.z, P.cpos.x, P.cpos.y + .3, P.cpos.z); } E.sees = sees;
  function spot(m, P) { // somewhere to shoot from: in range, in sight, near, behind something, not on top of a friend
    var best = null, bs = -1e9, R = m.D.range, cov = W.coverPts && W.coverPts.length ? W.coverNear(m.pos.x, m.pos.z, 16, _cv) : [], a0 = Math.atan2(m.pos.x - P.pos.x, m.pos.z - P.pos.z);
    for (var i = 0; i < 12; i++) {
      var x, z, cv = null; if (cov.length && i < 6) { cv = cov[Math.floor(Math.random() * cov.length)]; x = cv.x; z = cv.z; } else { var a = Math.random() * 6.283, r = M.rnd(3, 13); x = m.pos.x + Math.sin(a) * r; z = m.pos.z + Math.cos(a) * r; }
      if (W.nav && !W.navOk(x, z)) continue; var y = W.nav ? W.nav.h[W.navCell(x, z)] : W.terrainH(x, z); if (TW.Water && TW.Water.on && y < TW.Water.level + .3) continue; if (m.o.area && (x < m.o.area.x0 || x > m.o.area.x1 || z < m.o.area.z0 || z > m.o.area.z1)) continue;
      var dx = P.pos.x - x, dz = P.pos.z - z, d = Math.hypot(dx, dz), s = -Math.abs(d - R * .6) / 7 - Math.hypot(x - m.pos.x, z - m.pos.z) / 11; if (d < 6) s -= 2; if (W.los(x, y + 1.4, z, P.cpos.x, P.cpos.y + .3, P.cpos.z)) s += 3; if (cv) s += (cv.dx * dx + cv.dz * dz) / (d || 1) > .4 ? 1.7 : -.6;
      for (var j = 0; j < G.actors.length; j++) { var b = G.actors[j]; if (b !== m && b.spot && b.alive && Math.hypot(b.spot.x - x, b.spot.z - z) < 2.2) s -= 2.5; } s += Math.random() * .6; if (s > bs) { bs = s; best = { x: x, z: z, y: y, low: cv && cv.low, cv: cv }; }
    } return best;
  }
  // ---- the bull: head down, and off. Aside, and it runs on until something stops it
  function bull(m, P, d, dx, dz, up, dt) {
    var H = m.D.charge, a = m.rush; if (!a) { if (m.chT > 0 || m.wait > 0 || !m.sees || d < 5 || d > H.range || Math.abs(up) > 1.1 || !take(m)) return false; a = m.rush = { t: 0, tell: H.tell * TW.diff().react, L: 0, yaw: m.yaw, hit: false }; m.stop(); snd('roarG', m.pos, { rate: 1.12, vol: .8 }); TW.emit('ram', m); }
    a.t += dt; m.strafe = true; if (a.t < a.tell) { m.stop(); m.aimP = -.8; if (a.t < a.tell - .16) { m.turnTo(P.pos.x + P.v.x * .25, P.pos.z + P.v.z * .25); a.yaw = m.yaw; } if (Math.random() < dt * 16) { F.puff(m.pos.x - Math.sin(m.yaw) * .5, m.pos.y + .05, m.pos.z - Math.cos(m.yaw) * .5, 1, { s0: .2, s1: 1.2, speed: 1.5, a: .4 }); } F.glow(m.aim.x + Math.sin(m.yaw) * .3, m.aim.y + .45 * m.big, m.aim.z + Math.cos(m.yaw) * .3, .5 + a.t * .6, [2.6, 1.0, .4], .05, 1); return true; }
    var s = H.speed * M.sat((a.t - a.tell) / .22) * dt, fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), x = m.pos.x, z = m.pos.z; m.aimP = -.7; m.want = m.yaw = a.yaw; m.path = null; m.spd = 0; m.mx = m.mz = 0; W.near(x + fx * 1.4, z + fz * 1.4, 1.1 * m.big, []).forEach(function (b) { if (b.smash && b.frail && !b.off) b.smash(null, 'charge', new V3(b.x, b.y0 + .5, b.z), v1.set(fx, .3, fz).clone()); }); W.move(m.pos, fx * s, fz * s, .40 * m.big, 1.7 * m.big); var went = Math.hypot(m.pos.x - x, m.pos.z - z); a.L += s; if (Math.random() < dt * 30) F.puff(x, m.pos.y + .05, z, 1, { s0: .25, s1: 1.5, speed: 1, a: .35 }); a.st = (a.st || 0) - s; if (a.st < 0) { a.st = 2.4; TW.Cam.quake(m.pos, 1.8); snd('stompG', m.pos, { vol: .8 }); }
    if (!a.hit && d < 1.25 + .42 * m.big && Math.abs(up) < 1.9) { a.hit = true; var sf = P.safe > 0; v1.set(fx, .2, fz); P.hurt(H.dmg, { kind: 'ram', from: m.pos.clone(), dir: v1.clone(), at: P.cpos.clone(), by: m }); if (!sf && P.knock && !(P.beltT > 0)) P.knock(v1.set(fx * 11, 5, fz * 11), .55); if (!sf) { snd('slamG', P.cpos, { vol: .7 }); TW.Cam.shake(.4); TW.emit('struck', m); } }
    G.foes.forEach(function (f) { if (f === m || !f.alive || f.rag || !f.a || f.big > 1.2 || f._ram === a || Math.hypot(f.pos.x - m.pos.x, f.pos.z - m.pos.z) > 1.5) return; f._ram = a; f.hurt(40, { kind: 'rush', dir: new V3(fx, .3, fz), at: f.c.clone(), force: 10 }); });
    if (a.t > a.tell + .3 && went < s * .35) { m.rush = null; drop(tokens, m); m.chT = M.rnd(5, 8); var hx = m.pos.x + fx * .9, hz = m.pos.z + fz * .9; F.chips(hx, m.pos.y + 1.2, hz, -fx, .5, -fz, 22, [.3, .28, .25], { speed: 7, size: 1.4 }); F.puff(hx, m.pos.y + 1, hz, 9, { s0: .4, s1: 2.6, speed: 3, a: .5 }); snd('slamG', m.pos); TW.Cam.quake(m.pos, 7); m.poise = 0; m.hp = Math.max(1, m.hp - 60); m.hitAgo = 0; if (m.canKneel()) { m.kneel = 3.2; TW.emit('kneel', m); } else { m.stag = 2.4; m.a.endMove(); m.a.playFull('hit', { fade: .06, speed: .5 }); } TW.emit('crashed', m); return true; }
    if (a.L > H.range + 7 || a.hit && a.L > H.range * .6) { m.rush = null; drop(tokens, m); m.chT = M.rnd(4.5, 8) / TW.diff().acc; m.wait = 1.3; }
    return true;
  }
  // ---- the caller: ice, up through the floor where you are about to be; and rime on whoever is nearest to you
  var spikes = []; function caller(m, P, d, dt) {
    m.wardC = (m.wardC || 0) - dt; if (m.wardC <= 0) { var w = m.wards; if (w && (!w.alive || w.ward !== m || w.pos.distanceTo(m.pos) > 24)) w = m.wards = null; if (!w) { var bs = 20; G.foes.forEach(function (f) { if (f === m || !f.alive || !f.a || f.ward || f.D.spikes || f.D.boom || f.o.hush || f.last) return; var q = f.pos.distanceTo(m.pos) - f.big * 3; if (q < bs) { bs = q; w = f; } }); if (w) { w.ward = m; m.wards = w; snd('iceBreak', w.pos, { rate: .7 }); F.ring(w.c.x, w.c.y, w.c.z, .3, 2.4, .4, [.6, 1.6, 2.8], { face: true, a: .6 }); TW.emit('ward', m, w); } } } else if (m.wards) { if (m.wards.ward === m) m.wards.ward = null; m.wards = null; }
    var H = m.D.spikes, c = m.cast; if (!c) { if (m.spT > 0 || !m.sees || d > H.range || !take(m)) return false; c = m.cast = { t: 0, n: 0, m: m.a.move('_throw', { speed: .7 }) }; m.stop(); snd('gruntG', m.pos, { rate: 1.3 }); TW.emit('cast', m); }
    c.t += dt; m.stop(); m.turnTo(P.pos.x, P.pos.z); if (c.n < H.n && c.t > .35 + c.n * .42) { c.n++; var k = .55 * TW.diff().acc, x = P.pos.x + P.v.x * k, z = P.pos.z + P.v.z * k; spikes.push({ x: x, z: z, y: W.ground(x, z, P.pos.y + .6, .6).y, t: -H.tell * TW.diff().react, r: H.r, dmg: H.dmg, by: m, g: null }); snd('iceBreak', v0.set(x, P.pos.y, z), { vol: .4, rate: 1.5 }); }
    if (c.t > .35 + H.n * .42 + .5) { m.cast = null; drop(tokens, m); m.spT = M.rnd(3.4, 5.4) / TW.diff().acc; } return true;
  }
  E.stepSpikes = function (dt) {
    for (var i = spikes.length - 1; i >= 0; i--) { var s = spikes[i], b4 = s.t; s.t += dt; if (b4 < 0 && s.t >= 0) { s.g = new T.Group(); for (var j = 0; j < 6; j++) { var q = TW.Props.make('ice' + j % 3), a = j * 1.05 + s.x, r = j ? s.r * .55 : 0; q.position.set(Math.sin(a) * r, j ? .35 : .8, Math.cos(a) * r); q.scale.set(.42, j ? 1.7 : 2.9, .42); q.rotation.set(Math.cos(a) * (j ? .35 : 0), a, -Math.sin(a) * (j ? .35 : 0)); s.g.add(q); } s.g.position.set(s.x, s.y - 2.2, s.z); TW.R.scene.add(s.g); F.chips(s.x, s.y + .1, s.z, 0, 1, 0, 16, [.55, .74, .88], { speed: 7, size: 1.3 }); F.puff(s.x, s.y + .1, s.z, 6, { s0: .3, s1: 1.9, speed: 2.6, a: .5, col: [.8, .88, .95] }); snd('iceBreak', v0.set(s.x, s.y, s.z), { rate: .8 }); TW.Cam.quake(v0, 2.4); var P = G.player; if (P && !P.dead && Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < s.r + .3 && P.pos.y - s.y < 1.7 && P.pos.y > s.y - 1) { var sf = P.safe > 0; P.hurt(s.dmg, { kind: 'spike', from: v0.clone(), dir: v1.set(P.pos.x - s.x, .6, P.pos.z - s.z).normalize().clone(), at: P.cpos.clone(), by: s.by }); if (!sf && P.knock && !(P.beltT > 0)) P.knock(v1.set(v1.x * 3, 6, v1.z * 3), .35); } }
      if (s.g) { s.g.position.y = s.y - 2.2 * (1 - M.back(s.t / .13)) - 2.6 * M.inCubic((s.t - 1.1) / .5); if (s.t > 1.6) { TW.R.scene.remove(s.g); spikes.splice(i, 1); } } }
  };
  TW.on('ribbons', function (dt) {
    dt = dt || 0; for (var i = 0; i < spikes.length; i++) { var s = spikes[i]; if (s.t >= 0) continue; var u = 1 + s.t / (s.by.D.spikes.tell * TW.diff().react); F.ring(s.x, s.y + .09, s.z, s.r * 1.02, s.r * 1.08, .04, [.9, 2.0, 3.4], { look: 1, a: .75 }); F.ring(s.x, s.y + .08, s.z, s.r * u, s.r * u + .06, .04, [1.6, 2.6, 3.8], { look: 1, a: .8 }); if (Math.random() < dt * 40) F.chips(s.x + M.rnd(-1, 1), s.y + .05, s.z + M.rnd(-1, 1), 0, 1, 0, 1, [.6, .78, .9], { speed: 2 }); }
    for (i = 0; i < G.foes.length; i++) { var f = G.foes[i], w = f.ward; if (!w || !f.alive) continue; if (!w.alive || w.wards !== f) { f.ward = null; continue; } if (w.gun && w.gun.userData.tip) w.gun.userData.tip.getWorldPosition(v0); else v0.copy(w.aim); F.line(v0, f.aim, .035, [.5, 1.3, 2.4], .5 + .2 * Math.sin(G.time * 9), 2); F.glow(f.c.x, f.c.y + .1, f.c.z, 1.5 * f.big, [.05, .16, .30], .05, 1); if (Math.random() < dt * 14) F.p({ x: f.c.x + M.rnd(-.5, .5) * f.big, y: f.c.y + M.rnd(-.8, .8) * f.big, z: f.c.z + M.rnd(-.5, .5) * f.big, vx: 0, vy: .2, vz: 0, life: .6, s0: .05, s1: .02, r: .8, g: 1.6, b: 2.6, tile: F.TILE.CHIP, look: 0 }); }
  });
  // ---- the one with the barrel: straight at you, and then a breath to get away in
  function bomber(m, P, d, dx, dz, dt) { var B = m.D.boom; if (m.fuse > 0) { m.fuse -= dt; m.stop(); if (m.fuse <= 0) m.boom(); return true; } if (d < 2.5 && m.sees) { m.fuse = B.fuse * TW.diff().react; m.stop(); snd('groan', m.pos, { rate: 1.4 }); F.ring(m.pos.x, m.pos.y + .1, m.pos.z, B.r * .9, B.r, .5, [.4, 1.8, 1.4], { look: 1, a: .7 }); TW.emit('fuse', m); return true; } m.goT2 = (m.goT2 || 0) - dt; if (m.goT2 <= 0 || !m.path) { m.goT2 = .3; m.go(P.pos.x, P.pos.z, m.D.run, .8); } return true; }

  E.FIGHT = function (m, dt) {
    var P = G.player, D = m.D, df = TW.diff(); if (!P || P.dead || G.cine || m.o.hush || m.stag > 0) { if (m.stag > 0) m.stop(); m.rush = null; m.att = m.stag > 0 ? null : m.att; m.strafe = false; if (!m.att) drop(tokens, m); return; }
    var tx = P.pos, dx = tx.x - m.pos.x, dz = tx.z - m.pos.z, d = Math.hypot(dx, dz), up = P.pos.y - m.pos.y; m.seeT = (m.seeT || 0) - dt; if (m.seeT <= 0) { m.seeT = .18 + m.id * .1; m.sees = sees(m, P); } m.aimP = 0; m.aimYaw = 0;
    if (m.att) { attack(m, P, d, dx, dz, up, dt); return; }
    if (D.boom) { bomber(m, P, d, dx, dz, dt); return; } if (D.charge && bull(m, P, d, dx, dz, up, dt)) return; if (D.spikes && caller(m, P, d, dt)) return;
    var reach = (1.55 + .55 * m.big) + (m.wn === 'club' || !m.wn ? 0 : .35);
    // ---- something to throw, from a little way off
    var H = m.shield ? null : D.hurl; if (H && m.hurlT <= 0 && m.sees && d > (m.wn ? reach + 2.2 : 3) && d < H.range * 1.4 && take(m)) { m.att = { hurl: H, t: 0, at: D.tell + .28, done: false, n: H.n || 1 }; m.stop(); snd(m.big > 1.2 ? 'gruntG' : 'groan', m.pos, { vol: .7 }); return; }
    if (d < reach * .92 && Math.abs(up) < 1.6 * m.big && m.wait <= 0 && take(m)) { begin(m); return; }
    // ---- come on, or go round
    var mine = tokens.length < (MAX[TW.settings.difficulty] || 3) || tokens.indexOf(m) >= 0, keep = D.keep && m.o.far !== false ? D.keep : H && m.o.far !== false ? H.range * .55 : mine ? 0 : 5 + m.id * 3; m.goT2 = (m.goT2 || 0) - dt;
    if (d > keep + 1.5 || !m.sees) { m.strafe = d < 5; if (m.goT2 <= 0 || !m.path) { m.goT2 = .35 + m.id * .3; m.go(tx.x, tx.z, d > 6 ? D.run : D.run * .7, Math.max(reach * .75, keep)); } }
    else if (keep) { m.strafe = true; if (m.goT2 <= 0) { m.goT2 = M.rnd(1.2, 2.6); var a = Math.atan2(-dx, -dz) + (m.id > .5 ? 1 : -1) * M.rnd(.3, .8), r = keep + M.rnd(-.5, 1.5), x = tx.x + Math.sin(a) * r, z = tx.z + Math.cos(a) * r; if (!W.nav || W.navOk(x, z)) m.go(x, z, D.walk); } if (!m.path) m.goT2 = Math.min(m.goT2, .5); }
    if (d < 7) m.turnTo(tx.x, tx.z); bark(m, dt);
  };
  function begin(m, mv) { var D = m.D, a = m.a.move(mv || M.pick(D.moves), { speed: D.swing }); if (!a) return; m.att = { m: a, t: 0, at: a.def.hit[0] / D.swing + D.tell * TW.diff().react, hold: D.tell * TW.diff().react, dur: a.dur / D.swing + D.tell, over: /chop/.test(a.name) }; m.stop(); snd(m.big > 1.2 ? 'gruntG' : 'groan', m.pos, { vol: .6 }); } E.begin = begin;
  function attack(m, P, d, dx, dz, up, dt) {
    var A = m.att, D = m.D; A.t += dt; m.strafe = true; if (!A.done && A.t < A.at - .12) m.turnTo(P.pos.x, P.pos.z);
    if (A.hurl) { m.stop(); var H = A.hurl; if (!A.done && A.t >= A.at) { A.done = true; A.again = .16; hurl(m, P, H); } if (A.done && --A.n > 0) { var n = A.n, me = m; A.n = 0; for (var i = 1; i <= n; i++) TW.after(.13 * i, function () { if (me.alive && !me.rag) hurl(me, P, H, .10); }); } if (A.t > A.at + .5) { m.att = null; drop(tokens, m); m.hurlT = M.rnd(3.2, 6.2) / TW.diff().acc; m.wait = Math.max(m.wait, .4); if (m.gun) m.gun.visible = true; } return; }
    // up it goes, and hangs there: the clip waits at the top of the blow
    var top = A.m.def.hit[0] - .13; if (A.hold > 0 && A.m.t >= top) { A.hold -= dt; A.m.t = top; if (!A.said) { A.said = true; if (m.gun && m.gun.userData.tip) { m.gun.userData.tip.getWorldPosition(v0); F.glow(v0.x, v0.y, v0.z, .35 * m.big, [3.4, 1.6, .7], .22); } } }
    if (d > 2.0 * m.big && !A.done) { v1.set(dx / d, 0, dz / d); W.move(m.pos, v1.x * 2.2 * dt, v1.z * 2.2 * dt, .3 * m.big, 1.7 * m.big); }
    if (!A.done && A.hold <= 0 && A.m.t >= A.m.def.hit[0] + .02) {
      A.done = true; var R = 1.7 + .75 * m.big + (P.hitR || .4), fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), dot = (dx * fx + dz * fz) / (d || 1); snd(m.big > 1.2 ? 'whooshB' : 'whoosh', m.pos);
      if (d < R && dot > (A.over ? .72 : .25) && Math.abs(up) < 1.5 * m.big) { v1.set(dx / (d || 1), .12, dz / (d || 1)); P.hurt(D.dmg, { kind: 'blow', from: m.pos.clone(), dir: v1.clone(), at: P.cpos.clone(), force: 6, by: m }); snd('thud', P.cpos); F.puff(P.cpos.x, P.cpos.y, P.cpos.z, 3, { s1: 1 }); if (m.big > 1.2 && !(P.beltT > 0) && P.knock && P.safe > .4) P.knock(v1.set(v1.x * 7, 3.4, v1.z * 7), .4); TW.emit('struck', m); }
      else if (d < R + 1.9 && P.S && P.S.dodge > 0 && P.S.dodge < .34 && P.slip) P.slip(m);
      if (D.quake && A.over) { var x = m.pos.x + fx * 1.35 * m.big, z = m.pos.z + fz * 1.35 * m.big, y = W.ground(x, z, m.pos.y + .5, .6).y; F.ring(x, y + .1, z, .4, D.quake * 1.2, .4, [.62, .62, .6], { look: 1, a: .6 }); F.chips(x, y, z, 0, 1, 0, 16, [.24, .23, .21], { speed: 7, size: 1.3 }); F.puff(x, y, z, 8, { s0: .4, s1: 2.4, speed: 3.5, a: .5 }); F.mark(x, y, z, 0, 1, 0, 2, -.4, 30); snd('slamG', m.pos); TW.Cam.quake(v0.set(x, y, z), 6); if (d > R * .8 && P.height < .5) C.blast(v0.set(x, y + .4, z), D.quake, D.dmg * .55, { mine: false }); TW.emit('groundHit', x, y, z, m); }
    }
    if (A.t > A.dur && (A.done || A.t > A.dur + 1.5)) { m.att = null; drop(tokens, m); m.wait = M.rnd(.7, 1.5) * (m.big > 1.2 ? 1.2 : 1) / TW.diff().acc; }
  }
  function hurl(m, P, H, spread) {
    m.a.bones.hand_r.getWorldPosition(v0); v0.y += .1; var t = v0.distanceTo(P.cpos) / H.speed, g = 9, e = .035 / TW.diff().acc + (spread || 0); v1.copy(P.cpos).addScaledVector(P.v, t * .7); v1.y += .15 + .5 * g * t * t; v1.sub(v0).normalize(); v1.x += M.rnd(-e, e); v1.z += M.rnd(-e, e); v1.normalize();
    C.shoot({ p: v0, d: v1, speed: H.speed, dmg: H.dmg, kind: H.kind, prop: H.prop, size: H.size ? H.size * M.rnd(.85, 1.15) : 1, mine: false, r: H.r || .14, life: 4, grav: g, by: m }); snd('whoosh', v0); if (m.gun && H.prop === m.wn) { m.gun.visible = false; }
  } E.hurl = hurl;
  function take(m) { if (tokens.indexOf(m) >= 0) return true; if (tokens.length >= (MAX[TW.settings.difficulty] || 3)) return false; tokens.push(m); return true; } E.take = take; E.free = function (m) { drop(tokens, m); };
  var barkT = 0; function bark(m, dt) { if (G.time < barkT || Math.random() > dt * .25) return; barkT = G.time + M.rnd(6, 11); TW.emit('bark', m, 'fight'); } TW.on('begin', function () { barkT = 0; });
  E.alive = function (tag) { var n = 0; for (var i = 0; i < G.foes.length; i++) if (G.foes[i].alive && !G.foes[i].ghost && (!tag || G.foes[i].tag === tag)) n++; return n; };
})();
