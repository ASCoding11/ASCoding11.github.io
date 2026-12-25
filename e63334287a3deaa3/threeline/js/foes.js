/*
 * People who are in the way (TL.Foes), and people who are only there to talk (E.friend). A Man walks, waits for a turn, winds up, strikes, is
 * hit, flies through the air as a ragdoll, lies there and gets up. Nobody dies: a beaten one is out cold, a Hem comes apart into cloth.
 *   E.man('hand' | 'thrower' | 'heavy', 'clip' | 'glow' | 'hem', x, y, z, { yaw, area, hp, tag }) · E.friend('benny', x, y, z, { yaw })
 *   m.go(x, z, speed) m.stop() m.turnTo(x, z) m.hurt(dmg, hit) m.throwBy(v) m.bind(seconds)
 *   hit = { kind: strike finish launch kick trip pull slam special back, dir, at, by }
 * THE TURN: only E.turns() of them may strike at once; the rest walk round. A wind-up is always seen and felt (E.danger) before the blow.
 */
(function () {
  'use strict';
  var T = THREE, M = TL.M, G = TL.G, W = TL.W, F = TL.FX, V3 = T.Vector3, E = TL.Foes = { list: [], cast: {} };
  var KINDS = { hand: { hp: 42, run: 4.9, walk: 1.5, reach: 1.9, wind: .62, dmg: 9, blow: ['swing', 'chop'], rest: [1.1, 2.4] }, thrower: { hp: 34, run: 4.4, walk: 1.5, reach: 1.7, wind: .85, dmg: 9, blow: ['cross'], rest: [1.6, 3.2], far: 11 }, heavy: { hp: 150, run: 3.2, walk: 1.2, reach: 2.6, wind: .88, dmg: 19, blow: ['bigSwing'], rest: [1.2, 2.2], heavy: true }, person: { hp: 1e6, run: 4.4, walk: 1.35, reach: 1, wind: 1, dmg: 0, blow: [], rest: [1, 1] } };
  var LOOK = { clip: { hand: ['clipper', 'cutters'], thrower: ['clipper2', 'spool'], heavy: ['brute', 'sledge'] }, glow: { hand: ['glow', 'tube'], thrower: ['glow2', 'bulb'], heavy: ['glow', 'pole', 1.14] }, hem: { hand: ['hem', 'needle'], thrower: ['hem', 'pins'], heavy: ['hembig', 'needle', 1.0] } };
  E.LOOK = LOOK; E.need = function (team) { var l = LOOK[team], o = []; for (var k in l) if (o.indexOf(l[k][0]) < 0) o.push(l[k][0]); return o; };
  var v0 = new V3(), v1 = new V3(), v2 = new V3(), turns = [], shots = [], loose = [], bodies = [], ax = new V3(), qs = new T.Quaternion(), fl = {};
  var snd = E.snd = function (n, p, o) { if (TL.Audio) TL.Audio.at(n, p, o); };
  E.turns = function () { return { easy: 1, normal: 2, hard: 3 }[TL.settings.difficulty] || 2; };
  function take(m) { turns = turns.filter(function (q) { return q.alive && !q.gone && !/^(round|idle|out|down)$/.test(q.st); }); if (turns.indexOf(m) >= 0) return true; if (turns.length >= E.turns()) return false; turns.push(m); return true; } function free(m) { var i = turns.indexOf(m); if (i >= 0) turns.splice(i, 1); } E.take = take; E.free = free;

  function Man(kind, team, x, y, z, o) {
    o = o || {}; var D = this.D = KINDS[kind], look = kind === 'person' ? [team, null] : LOOK[team][kind]; this.kind = kind; this.team = team; this.o = o; this.hpMax = this.hp = (o.hp || D.hp) * (kind === 'person' ? 1 : TL.diff().hp); this.r = D.heavy ? .55 : .42; this.half = .5; this.alive = true; this.heavy = !!D.heavy; this.tag = o.tag;
    this.pos = new V3(x, y, z); this.pp = this.pos.clone(); this.c = new V3(x, y + .95, z); this.aim = new V3(x, y + 1.3, z); this.vel = new V3(); this.yaw = this.want = o.yaw || 0; this.spd = 0; this.t = Math.random() * 9; this.id = Math.random(); this.st = 'idle'; this.wt = 0; this.wait = M.rnd(.2, 1.2); this.stag = 0; this.bound = 0; this.down = 0; this.guardK = 0; this.kx = this.kz = 0; this.side = Math.random() < .5 ? -1 : 1;
    var a = this.a = TL.Chars.spawn(look[0]); TL.R.scene.add(a.root); a.root.position.copy(this.pos); a.root.rotation.y = this.yaw; if (look[2]) a.root.scale.setScalar(look[2]); a.layer('bound', { pose: TL.Poses.P.bound, rate: 9, to: 0 }); a.layer('yank', { pose: TL.Poses.P.yank, rate: 16, to: 0 }); a.layer('yank2', { pose: TL.Poses.P.yank2, rate: 13, to: 0 }); if (look[1] && !o.bare) { this.gun = TL.Props.make(look[1]); a.hold(this.gun); }
    G.actors.push(this); if (kind !== 'person') G.foes.push(this);
  }
  E.Man = Man; var P = Man.prototype;
  E.man = function (kind, team, x, y, z, o) { if (y == null) y = W.ground(x, z, 1e3, 0).y; return new Man(kind, team, x, y, z, o); };
  E.friend = function (name, x, y, z, o) { o = o || {}; var m = E.man('person', name, x, y, z, o); m.friend = true; m.name = o.say || name; E.cast[m.name] = m; if (o.idle) { m.idle = o.idle; m.a.setIdle(o.idle, 0); } if (o.pose) m.a.layer('pose', { pose: TL.Poses.P[o.pose], rate: 99, to: 1, w: 1 }); return m; };
  // whoever is speaking moves as if they were
  TL.on('line', function (id, who) { for (var k in E.cast) { var m = E.cast[k]; if (m.gone || m.still) continue; var on = k === who; if (on !== !!m.talking) { m.talking = on; if (!m.o.pose) m.a.setIdle(on ? /^(jo|mags|mum|nell|ada)$/.test(m.name) ? M.pick(['talkF', 'talkF2']) : M.pick(['talk', 'talk2']) : m.idle || null, .35); } } });

  // ------------------------------------------------------------------ walking about
  P.go = function (x, z, sp, near) { this.dest = { x: x, z: z }; this.moveS = sp; this.nearD = near || .3; this.stuck = 0; }; P.stop = function () { this.dest = null; }; P.arrived = function () { return !this.dest; }; P.turnTo = function (x, z) { this.want = Math.atan2(x - this.pos.x, z - this.pos.z); };
  // the way round a building, a tank or a wall that stands between: its corners, the shorter way first (they walked into it and stood there, and the fight could not end)
  var CO = [[1, 1], [1, -1], [-1, -1], [-1, 1]], _w0 = { x: 0, z: 0 };
  function open(ax, az, y, bx, bz) { var x = bx - ax, z = bz - az, L = Math.hypot(x, z); if (L < .1) return null; var h = W.ray(ax, y, az, x / L, 0, z / L, L, { noWater: true }); return h && h.box && h.box.y1 > y + .3 ? h.box : null; }
  function wayRound(m) {
    var p = m.pos, y = p.y + .7, D = m.dest, B = open(p.x, p.z, y, D.x, D.z), best = null, bs = 1e9, ar = m.o && m.o.area; if (!B) return null;
    W.toLocal(B, D.x, D.z, _w0); var lx = _w0.x, lz = _w0.z, gx = B.hx + .45 - Math.abs(lx), gz = B.hz + .45 - Math.abs(lz); if (gx > 0 && gz > 0) { if (gx < gz) lx = (lx < 0 ? -1 : 1) * (B.hx + .45); else lz = (lz < 0 ? -1 : 1) * (B.hz + .45); W.toWorldDir(B, lx, lz, _w0); D = { x: B.x + _w0.x, z: B.z + _w0.z }; }   // (going for a place inside it: beside it, then)
    var c = CO.map(function (k) { W.toWorldDir(B, k[0] * (B.hx + .65), k[1] * (B.hz + .65), _w0); var q = { x: B.x + _w0.x, z: B.z + _w0.z }; q.ok = !ar || q.x > ar.x0 - .3 && q.x < ar.x1 + .3 && q.z > ar.z0 - .3 && q.z < ar.z1 + .3; if (ar) { q.x = M.clamp(q.x, ar.x0, ar.x1); q.z = M.clamp(q.z, ar.z0, ar.z1); } q.ok = q.ok && Math.abs(W.ground(q.x, q.z, p.y + .3, .2).y - p.y) < .6; q.d = Math.hypot(q.x - D.x, q.z - D.z) + (open(q.x, q.z, y, D.x, D.z) === B ? 40 : 0); return q; });
    c.forEach(function (q, i) { var h = Math.hypot(q.x - p.x, q.z - p.z); if (!q.ok || h < .45 || open(p.x, p.z, y, q.x, q.z) === B) return; var on = q.d; [1, 3].forEach(function (j) { var n = c[(i + j) % 4]; if (n.ok) on = Math.min(on, Math.hypot(n.x - q.x, n.z - q.z) + n.d); }); on += h; if (on < bs) { bs = on; best = q; } }); return best;
  };
  P.steer = function (dt) {
    if (this.dest && !this.friend) { this.viaT = (this.viaT || 0) - dt; if (this.viaT <= 0 || this.via && Math.hypot(this.via.x - this.pos.x, this.via.z - this.pos.z) < .4) { this.viaT = .35 + this.id * .1; this.via = wayRound(this); } } else this.via = null;
    var sp = 0, dx = 0, dz = 0, p = this.pos, i; if (this.dest && this.stag <= 0 && this.bound <= 0) { var to = this.via || this.dest; dx = to.x - p.x; dz = to.z - p.z; var d = Math.hypot(dx, dz); if (!this.via && d < this.nearD) this.dest = null; else { dx /= d; dz /= d; sp = this.via ? this.moveS : Math.min(this.moveS, .5 + d * 3); } }
    this.spd = M.approach(this.spd, sp, sp > this.spd ? 13 : 18, dt); if (sp > 0) { this.mx = M.damp(this.mx || 0, dx, 9, dt); this.mz = M.damp(this.mz || 0, dz, 9, dt); } var L = Math.hypot(this.mx || 0, this.mz || 0) || 1, ox = 0, oz = 0;
    for (i = 0; i < G.actors.length; i++) { var b = G.actors[i]; if (b === this || !b.a || b.rag || !b.alive || !b.pos) continue; var ex = p.x - b.pos.x, ez = p.z - b.pos.z, e = ex * ex + ez * ez; if (e < 1.4 && e > 1e-5 && Math.abs(p.y - b.pos.y) < 1.2) { e = Math.sqrt(e); ox += ex / e * (1.18 - e) * 2.6; oz += ez / e * (1.18 - e) * 2.6; } }
    var hr = G.player; if (hr && hr.b && this.gun !== undefined && !this.friend && hr.b.mode === 'ground' && Math.abs(p.y - hr.pos.y) < 1.2) { var hx = p.x - hr.pos.x, hz = p.z - hr.pos.z, he = Math.hypot(hx, hz) || .01, hw = this.r + .42; if (he < hw) { ox += hx / he * (hw - he) * 9; oz += hz / he * (hw - he) * 9; } }   // (never standing in the same place as the player)
    var x = (this.mx || 0) / L * this.spd + ox + this.kx, z = (this.mz || 0) / L * this.spd + oz + this.kz, bx = p.x, bz = p.z; this.kx *= Math.exp(-7 * dt); this.kz *= Math.exp(-7 * dt); if (Math.abs(x) + Math.abs(z) > .01) W.move(p, x * dt, z * dt, .32, 1.7); var ar = this.o.area; if (ar && !this.friend) { p.x = M.clamp(p.x, ar.x0, ar.x1); p.z = M.clamp(p.z, ar.z0, ar.z1); }
    if (this.dest) { if (Math.hypot(p.x - bx, p.z - bz) < this.spd * dt * .25) { this.stuck += dt; if (this.stuck > 1) { this.dest = null; this.side *= -1; } } else this.stuck = 0; }
    var g = W.ground(p.x, p.z, p.y, .5); if (p.y > g.y + .55 || this.fall) { this.fall = (this.fall || 0) - 22 * dt; p.y += this.fall * dt; if (p.y <= g.y) { p.y = g.y; this.fall = 0; } } else p.y = p.y < g.y ? M.damp(p.y, g.y, 18, dt) : Math.max(g.y, p.y - 5 * dt);
    this.vel.set((p.x - this.pp.x) / dt, 0, (p.z - this.pp.z) / dt); this.speed = Math.hypot(this.vel.x, this.vel.z); if (this.speed > .5 && !this.strafe && this.stag <= 0) this.want = Math.atan2(this.vel.x, this.vel.z); this.yaw = M.approachAngle(this.yaw, M.dampAngle(this.yaw, this.want, 9, dt), 9, dt);
  };
  P.step = function (dt) {
    this.t += dt; this.pp.copy(this.pos); this.wait -= dt; this.stag -= dt; if (this.bound > 0) { this.bound -= dt; if (this.bound <= 0) this.unbind(); }
    if (this.rag) return this.stepRag(dt); if (!this.alive) return; if (this.upT > 0) { this.upT -= dt; this.vel.set(0, 0, 0); this.speed = 0; } else { if (this.friend) { if (this.script) this.script(this, dt); else if (this.watch) { var w = this.watch === true ? G.player.pos : this.watch; this.turnTo(w.x, w.z); } } else this.brain(dt); if (this.rag || !this.alive) return; this.steer(dt); if (this.low()) { this.fell(); return; } }
    this.c.set(this.pos.x, this.pos.y + .95, this.pos.z); this.aim.set(this.pos.x, this.pos.y + 1.3, this.pos.z);
  };

  // ------------------------------------------------------------------ in a fight: come near, walk round, take a turn, wind up, strike, breathe
  P.brain = function (dt) {
    var H = G.player, D = this.D, df = TL.diff(); if (this.tgt && this.tgt.alive && !this.tgt.dead && this.tgtT > 0) { H = this.tgt; this.tgtT -= dt; } if (!H || H.dead || G.cine || this.o.hush) { if (this.st === 'wind') this.calm(); this.strafe = false; return; }
    var dx = H.pos.x - this.pos.x, dz = H.pos.z - this.pos.z, d = Math.hypot(dx, dz) || 1, up = H.cpos.y - this.pos.y - .95, near = Math.abs(up) < 2.2; if (this.stag > 0 || this.bound > 0) { this.stop(); if (this.st === 'wind') this.calm(); return; } this.strafe = d < 9; if (this.strafe) this.turnTo(H.pos.x, H.pos.z);
    if (this.st === 'wind') { // the blow is coming: turn with them until the last moment
      this.wt -= dt; this.stop(); if (this.wt < .12 && !D.far) this.want = this.yaw; if (this.wt > .15 && this.wt < .42 && !D.far && d > D.reach * .8) { this.kx += dx / d * 26 * dt; this.kz += dz / d * 26 * dt; } if (this.wt <= 0) { this.st = 'rec'; this.wt = .5; free(this); this.wait = M.rnd(D.rest[0], D.rest[1]) * df.react; if (D.far) this.loose(H); else if (d < D.reach + .55 && near && Math.abs(M.wrap(Math.atan2(dx, dz) - this.yaw)) < 1.1) H.hurt(D.dmg, { kind: D.heavy ? 'heavy' : 'blow', by: this, dir: new V3(dx / d, .1, dz / d), from: this.pos.clone() }); } return; }
    if (this.st === 'rec') { this.wt -= dt; this.stop(); if (this.wt <= 0) this.st = 'round'; return; }
    if (D.far && d > 4) { // keep back and throw
      if (this.wait <= 0 && d < 26 && this.sees(H) && take(this)) { if (!E.room(this, D.wind * df.react + .22 + Math.max(.5, d / 21))) { free(this); return; } this.st = 'wind'; this.wt = this.wind = D.wind * df.react; this.stop(); var hu = this.a.move('hurl'); if (hu) { hu.speed = (hu.def.hit[0] + .02) / (this.wt + .22); this.mv = hu; } TL.emit('windup', this); return; } if (!this.dest && this.wait < -.6 && !this.sees(H)) { this.go(H.pos.x + M.rnd(-4, 4), H.pos.z + M.rnd(-4, 4), D.run, 4); return; } if (!this.dest && this.wait < 1.2 && (d < 7 || d > 17)) { var k = (d < 7 ? 11 : 12) / d; this.go(H.pos.x - dx * k + M.rnd(-3, 3), H.pos.z - dz * k + M.rnd(-3, 3), D.run); } return; }
    if (d < D.reach + 1.6 && near && this.wait <= 0 && take(this) && (E.room(this, D.wind * df.react) || free(this))) { this.st = 'wind'; this.wt = this.wind = D.wind * df.react; this.stop(); var mv = this.a.move(M.pick(D.blow), { speed: 1 }); if (mv) { mv.speed = (mv.def.hit[0] + .03) / this.wt; this.mv = mv; } snd(this.team === 'hem' ? 'cloth' : 'oof_marlow', this.aim, { vol: .4, rate: M.rnd(.9, 1.1) }); TL.emit('windup', this); return; }
    if (this.mv && this.mv.speed < 1 && this.st !== 'wind') { this.mv.speed = 1.1; this.mv = null; }
    if (this.wait <= .3 && near && d < 16 && turns.length < E.turns() || d > 11) this.go(H.pos.x - dx / d * D.reach * .8, H.pos.z - dz / d * D.reach * .8, d > 5 ? D.run : D.walk * 1.8, .4); else { // round and round, a little out of reach
      this.rt = (this.rt || 0) - dt; if (this.rt <= 0 || !this.dest) { this.rt = M.rnd(.8, 1.7); if (Math.random() < .3) this.side *= -1; var a = Math.atan2(-dx, -dz) + this.side * M.rnd(.3, .7), R = 3.4 + this.id * 2.2; this.go(H.pos.x + Math.sin(a) * R, H.pos.z + Math.cos(a) * R, D.walk * 1.25); } }
  };
  P.calm = function () { free(this); if (this.st === 'wind') { this.due = 0; this.st = 'round'; this.wait = M.rnd(.5, 1.2); if (this.mv) this.a.endMove(); this.mv = null; } };
  P.sees = function (H) { return W.los(this.pos.x, this.pos.y + 1.5, this.pos.z, H.cpos.x, H.cpos.y + .2, H.cpos.z); };
  // how hard the line should tremble for this player now, and from where: 0..1
  // (E.fresh: a blow has just come close enough to feel. Each gives one tremble, about half a second before it lands however long the wind-up is; a throw gives its own when it is near)
  E.danger = function (H) { var k = 0; E.from = null; for (var i = 0; i < G.foes.length; i++) { var m = G.foes[i]; if (m.st !== 'wind') { m.cued = false; continue; } if (m.tgt && m.tgt !== H && m.tgtT > 0) continue; if (!m.D.far && m.c.distanceTo(H.cpos) > m.D.reach + 3) continue; var q = 1 - m.wt / Math.min(m.wind, .7); if (m.kind === 'thrower') q = Math.min(q, .2); if (q > .25 && !m.cued) m.cued = E.fresh = true; if (q > k) { k = q; E.from = m; } } for (i = 0; i < shots.length; i++) { var s = shots[i]; if (!s.mine && s.p.distanceTo(H.cpos) < 9) { if (!s.cued) s.cued = E.fresh = true; k = Math.max(k, .8); E.from = E.from || s; } } return k; };

  // ------------------------------------------------------------------ things thrown: they fly slowly enough to be dodged, or caught and sent back
  P.loose = function (H) { var me = this; TL.after(.22, function () { if (!me.alive || me.rag || me.gone) return; me.a.bones.hand_r.getWorldPosition(v0); if (me.mv) { me.mv.speed = 1.15; me.mv = null; } E.shot(LOOK[me.team] ? LOOK[me.team].thrower[1] : 'spool', v0, H, { by: me, dmg: me.D.dmg }); if (me.gun) { me.gun.visible = false; TL.after(.7, function () { if (me.gun) me.gun.visible = true; }); } }); };   // (it has left the hand; another is out of the pocket in a moment)
  E.shot = function (prop, from, H, o) { var m = TL.Props.make(prop), sp = o.speed || 21, t = Math.max(.5, from.distanceTo(H.cpos) / sp);   // (never sooner than somebody can see it and move)
     m.scale.setScalar(o.scale || 1.15); m.position.copy(from); TL.R.scene.add(m); v1.copy(H.cpos).addScaledVector(H.v, Math.min(t, .8) * .5).sub(from).divideScalar(t); v1.y += .5 * 9 * t; var s = { p: m.position, v: v1.clone(), m: m, t: 0, mine: !!o.mine, by: o.by, dmg: o.dmg || 8, tgt: H, spin: M.rnd(8, 16), r: o.r || .55 }; shots.push(s); snd('throwIt', from, { vol: .6 }); return s; };
  // may a blow by m land this many seconds from now? Not within half a second of another: there is always time to dodge each of them
  E.room = function (m, T0) { var at = G.time + T0; for (var i = 0; i < G.foes.length; i++) { var o = G.foes[i]; if (o !== m && o.alive && o.due > G.time && Math.abs(o.due - at) < .55) return false; } m.due = at; return true; };
  E.shots = shots; function stepShots(dt) {
    for (var i = shots.length - 1; i >= 0; i--) { var s = shots[i], len; s.t += dt; if (s.mine && s.foe && s.foe.alive) { v0.subVectors(s.foe.c, s.p).normalize().multiplyScalar(34); s.v.lerp(v0, 1 - Math.exp(-9 * dt)); } else s.v.y -= 9 * dt; len = s.v.length() * dt; v0.copy(s.v).normalize(); var h = W.ray(s.p.x, s.p.y, s.p.z, v0.x, v0.y, v0.z, len + .1), end = s.t > 5 || !!h; s.p.addScaledVector(s.v, dt); s.m.rotateX(s.spin * dt);
      if (s.mine) { for (var j = 0; j < G.foes.length; j++) { var f = G.foes[j]; if (f.alive && f.c.distanceTo(s.p) < 1.1) { f.hurt(26, { kind: 'finish', dir: v0.clone(), at: s.p.clone(), by: G.player }); TL.emit('landed', f, 26); end = true; break; } } } else { var H = s.tgt; if (H && !H.dead && H.cpos.distanceTo(s.p) < s.r + .45) { if (!H.safe) { H.hurt(s.dmg, { kind: 'blow', by: s.by, dir: v0.clone(), from: s.p.clone() }); end = true; } else if (!s.missed) { s.missed = true; if (H.nearMiss) H.nearMiss(s.by); } } }
      if (end) { F.sparks(s.p.x, s.p.y, s.p.z, 0, 1, 0, 6, { speed: 4 }); snd('clank', s.p, { vol: .5 }); TL.R.scene.remove(s.m); shots.splice(i, 1); } }
  }

  // ------------------------------------------------------------------ being hit
  var THROW = { finish: [9.5, .34], kick: [15, .36], launch: [1.2, 9.6], trip: [2.6, .9], slam: [2, -9], special: [9, .5], back: [8, .4], wall: [7, .3] };
  P.hurt = function (dmg, h) {
    if (!this.alive) return; var k = h.kind, soft = !this.heavy || this.bound > 0 || this.stag > 0 && k !== 'strike' || h.strong; if (this.bound > 0) dmg *= 1.8; if (!soft && k === 'strike') { dmg *= .45; } this.hp -= dmg; this.hitT = 0; if (this.st === 'wind' && (soft || k !== 'strike')) this.calm();
    var y = this.yaw, d = h.dir || v0.set(0, 0, 1); if (this.hp <= 0) return this.out(h);
    if (THROW[k] && soft && this.bound <= 0 || THROW[k] && k !== 'finish') { if (this.heavy && !(k === 'kick' || k === 'launch' && h.strong || k === 'special' || k === 'slam')) { this.a.flinch(-d.x, -d.z, 1); this.stag = .7; this.a.playFull('stagger', { fade: .06, speed: 1.0 }); this.kx += d.x * 5; this.kz += d.z * 5; } else { this.unbind(); v1.set(d.x * THROW[k][0], 0, d.z * THROW[k][0]); v1.y = k === 'launch' ? THROW[k][1] : k === 'slam' ? -9 : THROW[k][0] * THROW[k][1]; if (this.rag && k === 'launch') v1.y = 5; this.throwBy(v1, h.at); if (k === 'launch') this.jug = 1.5; } }
    else if (this.rag) { TL.Rag.push(this.a, v1.set(d.x * 1.5, 3.4, d.z * 1.5)); this.jug = Math.max(this.jug || 0, .75); }
    else if (soft) { this.a.flinch(-d.x, -d.z, .9); this.a.playFull(Math.random() < .5 ? 'hitChest' : 'hitHead', { fade: .04, speed: 1.05 }); this.stag = Math.max(this.stag, k === 'pull' ? .9 : .5); this.kx += d.x * 3.2; this.kz += d.z * 3.2; this.want = Math.atan2(-d.x, -d.z); }
    else { this.a.flinch(-d.x, -d.z, .4); snd('clank', this.aim, { vol: .4, rate: .7 }); }
  };
  P.throwBy = function (v, at) { this.calm(); this.a._vel = this.vel.clone(); if (this.a.rag) { TL.Rag.push(this.a, v, at); return; } this.a.root.position.copy(this.pos); this.a.root.rotation.y = this.yaw; TL.Rag.start(this.a, v, at, { dead: !this.alive, fold: true }); this.rag = true; this.down = 0; this.jug = 0; this.hitG = false; };
  P.out = function (h) {
    this.hp = 0; this.alive = false; free(this); this.st = 'out'; var d = h.dir || v0.set(0, 0, 1), k = THROW[h.kind] || [5, .3]; bodies.push(this); TL.emit('ko', this, h); this.wrapK(0);
    if (this.team === 'hem') { this.scraps(); this.gone = true; return; }
    v1.set(d.x * k[0] * 1.05, Math.min(7, Math.max(1.5, k[0] * Math.min(1, k[1]))), d.z * k[0] * 1.05); if (h.kind === 'launch') v1.y = 7; if (h.kind === 'slam') v1.set(d.x * 2, -9, d.z * 2); this.throwBy(v1, h.at); if (this.a.rag) this.a.rag.alive = false; if (this.gun) { var g = this.gun; this.gun = null; g.getWorldPosition(v2); g.getWorldQuaternion(qs); if (g.parent) g.parent.remove(g); this.a.held = null; g.position.copy(v2); g.quaternion.copy(qs); TL.R.scene.add(g); E.toss(g, v1.clone().multiplyScalar(.5).setY(4), 9); } while (bodies.length > 9) { var b = bodies.shift(); b.gone = true; }
  };
  // a Hem was only ever cloth: patches in the air, and a sigh
  P.scraps = function () { var c = this.c, cols = [[.62, .55, .72], [.70, .62, .50], [.42, .50, .60], [.75, .45, .48]]; for (var i = 0; i < 26; i++) { var q = M.pick(cols); F.p({ x: c.x + M.rnd(-.3, .3), y: c.y + M.rnd(-.8, .7), z: c.z + M.rnd(-.3, .3), vx: M.rnd(-3, 3), vy: M.rnd(1, 5), vz: M.rnd(-3, 3), life: M.rnd(.9, 1.9), s0: M.rnd(.12, .3), s1: .1, r: q[0], g: q[1], b: q[2], a: 1, grav: 3.5, drag: 1.6, spin: M.rnd(-7, 7), tile: F.TILE.CHIP, look: 3 }); } F.puff(c.x, c.y, c.z, 5, { s0: .3, s1: 1.6, a: .3 }); snd('cloth', c); };
  // over the edge and far down, where the fight cannot reach him: out, and counted, or the fight would never end
  P.low = function () { return this.o.floor != null && this.pos.y < this.o.floor; };
  P.fell = function () { this.rag = false; this.hp = 0; this.alive = false; free(this); TL.emit('ko', this, { kind: 'fell' }); this.gone = true; };
  P.stepRag = function (dt) {
    var r = this.a.rag; if (!r) { this.rag = false; return; } this.c.copy(r.p.pelvis); this.aim.copy(r.p.chest); this.pos.copy(r.p.pelvis); this.down += dt; if (this.jug > 0) { this.jug -= dt; TL.Rag.drag(this.a, v1.set(0, Math.max(-2.5, (r.p.pelvis.y - r.o.pelvis.y) * 60 + 11 * dt), 0).setX((r.p.pelvis.x - r.o.pelvis.x) * 57).setZ((r.p.pelvis.z - r.o.pelvis.z) * 57), .25); }
    if (!this.hitG && this.down > .12 && r.p.pelvis.y - W.ground(r.p.pelvis.x, r.p.pelvis.z, r.p.pelvis.y + .3, .5).y < .32) { this.hitG = true; F.puff(r.p.pelvis.x, r.p.pelvis.y, r.p.pelvis.z, 4, { s0: .3, s1: 1.3, speed: 1.4, a: .35 }); snd('bodyfall', r.p.pelvis); if (this.air) { this.air = false; } }
    if (this.alive && r.p.pelvis.y < (this.o.floor || -20)) { this.out({ kind: 'strike', dir: v1.set(0, 0, 1) }); return; }
    if (this.alive && this.jug <= 0 && TL.Rag.settled(this.a) && this.down > (this.heavy ? 1 : 1.5)) { var u = TL.Rag.release(this.a), ar = this.o.area; if (ar && (u.x < ar.x0 - 1 || u.x > ar.x1 + 1 || u.z < ar.z0 - 1 || u.z > ar.z1 + 1)) { this.pos.set(u.x, u.y, u.z); this.fell(); return; } if (ar) { u.x = M.clamp(u.x, ar.x0, ar.x1); u.z = M.clamp(u.z, ar.z0, ar.z1); }   // (on the edge itself the ground is the street: he gets up on the near side of it)
      this.pos.set(u.x, W.ground(u.x, u.z, r.p.pelvis.y + .5, .5).y, u.z); if (this.low()) { this.fell(); return; } this.pp.copy(this.pos); this.yaw = this.want = u.yaw; this.rag = false; var m = this.a.move('getUp'); this.upT = m ? m.dur * .95 : 1; this.stop(); this.fall = 0; this.wait = M.rnd(.4, 1); this.kx = this.kz = 0; }
  };
  // wound up in a line: arms to the sides, going nowhere
  var coil = null; P.bind = function (sec, col) { if (!this.alive || this.rag) return false; this.calm(); this.bound = sec * (this.heavy ? .7 : 1); this.a.layer('bound').to = 1; this.stop(); if (!coil) { coil = {}; } if (!coil[col]) { var g = TL.Geo(), pts = [], i; for (i = 0; i <= 44; i++) { var a = i / 44 * Math.PI * 2 * 4.5, u = i / 44; pts.push([Math.sin(a) * (.29 - .05 * u), .72 + u * .62, Math.cos(a) * (.21 - .03 * u)]); } g.use('sign', col, { glow: .5 }).tube(pts, .022, 4); coil[col] = g.geometry(); coil[col].userData.keep = true; } if (this.rope) this.a.root.remove(this.rope); this.rope = new T.Mesh(coil[col], TL.Geo.mat()); this.a.root.add(this.rope); snd('wrap', this.aim); return true; };
  P.unbind = function () { this.bound = 0; this.a.layer('bound').to = 0; this.wrapK(0); }; P.wrapK = function () { if (this.rope) { if (this.rope.parent) this.rope.parent.remove(this.rope); this.rope = null; } };

  P.draw = function (al, dt) {
    var a = this.a; if (this.friend && this.o.still) dt = dt; if (!this.rag) { a.root.position.lerpVectors(this.pp, this.pos, al); a.root.rotation.y = this.yaw; if (this.o.lift) a.root.position.y += this.o.lift; if (this.bound > 0 && !this.friend) a.root.rotation.z = Math.sin(this.t * 17) * .035; else a.root.rotation.z = 0;
      // shoved, his feet try to keep up with him; hauled in on a line, he comes chest first with his legs trailing
      var shove = this.speed > this.spd + .8 && this.stag > 0, yk = this.yank > 0 && this.speed > 3.5; this.yank = Math.max(0, (this.yank || 0) - dt); var kick = Math.floor(this.t * 7.5) & 1; a.layer('yank').to = yk ? 1 : 0; a.layer('yank2').to = yk && kick ? 1 : 0; var yw = a.layer('yank').w; a.airborne = a.noFootIK = yw > .3; a.tilt.setFromAxisAngle(ax.set(1, 0, 0), (.40 + .05 * TL.noise(this.t * 5, this.id)) * M.smooth(yw)); a.root.position.y += .12 * M.smooth(yw);
      a.drive({ speed: shove ? Math.min(this.speed, 6) : this.spd, dir: this.speed > .3 ? M.wrap(Math.atan2(this.vel.x, this.vel.z) - this.yaw) : 0, strafe: this.strafe || shove ? 1 : 0, ready: 0, stealth: 0, sprint: this.spd > 5.5 ? 1 : 0, turnRate: 0, accel: 0 }); F.blob(a.root.position.x, this.pos.y, a.root.position.z, 1); }
    a.update(dt); if (this.st === 'wind' && !G.cine) { var k = 1 - this.wt / this.wind; a.head ? a.bones.Head.getWorldPosition(v0) : v0.copy(this.aim); F.glow(v0.x, v0.y + .42, v0.z, .16 + .30 * k, k > .55 ? [5, .9, .3] : [3.4, 2.4, .8], .05, 1); }
  };
  P.dispose = function () { this.gone = true; free(this); if (this.a.rag) { var r = this.a.rag; TL.Rag.list = TL.Rag.list.filter(function (x) { return x !== r; }); this.a.rag = null; } this.a.dispose(); };

  // ------------------------------------------------------------------ things that fly off and lie about
  E.toss = function (m, v, life, o) { var d = Object.assign({ m: m, v: v.clone(), w: new V3(M.rnd(-1, 1), M.rnd(-1, 1), M.rnd(-1, 1)).normalize(), ws: M.rnd(5, 14), t: 0, life: life || 10, r: .06, still: false }, o); loose.push(d); if (loose.length > 40) kill(loose.shift()); return d; };
  function kill(d) { if (d.m.parent) d.m.parent.remove(d.m); if (d.own) d.m.geometry.dispose(); }
  E.stepLoose = function (dt) { stepShots(dt); for (var i = loose.length - 1; i >= 0; i--) { var d = loose[i], p = d.m.position; d.t += dt; if (d.t > d.life) { kill(d); loose.splice(i, 1); continue; } if (d.still) continue; d.v.y -= 20 * dt; p.addScaledVector(d.v, dt); d.m.quaternion.premultiply(qs.setFromAxisAngle(d.w, d.ws * dt)); W.floor(p.x, p.y + .4, p.z, fl); if (p.y < fl.y + d.r) { p.y = fl.y + d.r; var im = -d.v.y; d.v.y *= -.32; d.v.x *= .62; d.v.z *= .62; d.ws *= .55; if (im > 2.5) { snd(d.snd || 'clank', p, { vol: Math.min(.7, im * .06) }); if (d.r > .4) F.puff(p.x, p.y - d.r, p.z, 4, { s1: 2.5 * d.r }); } if (im < 1.2) d.still = true; } } };
  E.clearLoose = function () { E.cast = {}; loose.forEach(kill); loose.length = 0; bodies.length = 0; turns.length = 0; shots.forEach(function (s) { TL.R.scene.remove(s.m); }); shots.length = 0; };
  E.alive = function (tag) { var n = 0; for (var i = 0; i < G.foes.length; i++) if (G.foes[i].alive && (!tag || G.foes[i].tag === tag)) n++; return n; };
})();
