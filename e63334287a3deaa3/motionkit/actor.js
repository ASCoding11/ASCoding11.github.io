/*
 * MotionKit.Actor: a character you can drive. Give it a speed and a direction and it stands, walks, runs, sprints, turns, leans,
 * jumps, falls, climbs steps, and throws punches on the move, using one recipe per job. Load after motionkit.js.
 *
 *   var kit = { all: { exaggerate: 60 }, walk: 'walk', run: 'run armSwing=70', jump: 'jumpHigh legPush=36 armSwing=25', light: ['jab', 'cross', 'hook'] };
 *   var a = new MotionKit.Actor(fig.body, kit);
 *   each frame:  a.go(vx, vz);  a.update(dt);  fig.apply(a.pose, dt);  fig.group.position.fromArray(a.pos);  fig.group.rotation.y = a.yaw;
 *   on a button:  a.jump();  a.act('light');  a.act('heavy');  a.act('roll')
 *   a.ground = function (x, z) { return height }       // slopes and steps: the feet find them
 *   a.reach('light')  ->  { dist, side, up, time }       // where that strike lands, to step in to the right distance
 *   a.on = function (e) { e.type: step, takeoff, land, whoosh, hit, release, end }
 *
 * What it takes care of: the walk and run stay in step with each other and with the ground covered; a planted foot is held where it
 * landed while the body turns and speeds up; jumps are thrown with real gravity, so they work onto and off ledges; a punch thrown
 * on the move only takes the upper body; a press just before a move ends is remembered and played when it can be.
 */
(function (f) { if (typeof module === 'object' && module.exports) module.exports = f; else f(window.MotionKit); })(function (MK) {
  'use strict';
  var m = MK.math, B = MK.B, NB = MK.BONES.length, NBODY = MK.NBODY, clamp = m.clamp, lerp = m.lerp, smooth = m.smooth, ramp = m.ramp, qm = m.qm, qc = m.qc, qn = m.qn, qrot = m.qrot, slerp = m.slerp, qaxis = m.qaxis, PI = Math.PI;
  function near(v, goal, half, dt) { return goal + (v - goal) * Math.pow(0.5, dt / half); }
  function turn(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  var KIT = MK.KIT = { all: {}, idle: 'idle', walk: 'walk', run: 'run', sprint: 'sprint', jump: 'jumpHigh', runJump: 'runJump', light: ['jab', 'cross', 'hook'], heavy: 'haymaker', kick: 'roundhouse', throw: 'throwGame', roll: 'roll', emote: 'cheer', hurt: 'hitChest', ko: 'ko', getUp: 'getUpBack' };
  MK.ROLES = [['idle', 'Standing'], ['walk', 'Walk'], ['run', 'Run'], ['sprint', 'Sprint'], ['jump', 'Jump'], ['runJump', 'Running jump'], ['light', 'Punches'], ['heavy', 'Big punch'], ['kick', 'Kick'], ['throw', 'Throw'], ['roll', 'Dodge'], ['emote', 'Celebrate'], ['hurt', 'Get hit']];
  // a recipe in any of its forms -> { move, sliders }, with the kit's own settings underneath
  function read(x, all) { var r = typeof x === 'string' ? MK.recipe.read(x) : { move: x.move, sliders: x.sliders || {} }, o = {}, k; for (k in all) o[k] = all[k]; for (k in r.sliders) o[k] = r.sliders[k]; return { move: r.move, sliders: o }; }

  function Actor(body, kit) {
    this.body = body || MK.refBody; this.pos = [0, 0, 0]; this.yaw = 0; this.vel = [0, 0]; this.want = [0, 0]; this.aim = null; this.on = null; this.ground = null; this.look = null; this.freezeT = 0;
    this.accel = 13; this.brake = 17; this.turnTime = 0.07; this.jumpDelay = 0.1;       // m/s², m/s², seconds to halve, seconds from the press to the feet leaving
    this.phase = 0; this.w = { idle: 1, walk: 0, run: 0, sprint: 0 }; this.air = false; this.vy = 0; this.leanF = 0; this.leanS = 0; this.head = [0, 0]; this.shot = null; this.sw = 0; this.queue = null; this.chain = 0; this.chainT = 0; this.feet = { L: { on: false, x: 0, z: 0, ox: 0, oz: 0, h: 0, step: -1, wait: 0 }, R: { on: false, x: 0, z: 0, ox: 0, oz: 0, h: 0, step: -1, wait: 0 } }; this.dropY = 0; this.back = 1; this.hipTurn = 0;
    var p = new MK.Player(this.body).pose; this.pose = p; this.P = {}; this.kit = {}; var self = this; ['idle', 'walk', 'run', 'sprint'].forEach(function (r) { self.P[r] = new MK.Player(self.body); }); this.S = new MK.Player(this.body); this.S.roots = true; this.S.looping = false; this.set(kit || {});
  }
  MK.Actor = Actor;
  Actor.prototype.set = function (kit) {
    var k, self = this; this.kit = {}; for (k in KIT) this.kit[k] = KIT[k]; for (k in kit) this.kit[k] = kit[k]; this.missing = [];
    ['idle', 'walk', 'run', 'sprint'].forEach(function (r) {
      var x = read(self.kit[r], self.kit.all), p = self.P[r], c = MK.moves[x.move]; if (!c || !c.ready || !c.loop) { self.missing.push(x.move); x.move = KIT[r]; } if (!p.play(x.move, x.sliders, { blend: 0 })) return; c = p.clip; p.seek(0);
      var L = c.contacts.L, wrap = L.length > 1 && L[0][0] <= 0.001 && L[L.length - 1][1] >= 0.999; p.ph0 = wrap ? L[L.length - 1][0] : L.length ? L[0][0] : 0; p.v = Math.hypot(p.pose.travel[0], p.pose.travel[2]); p.len = p.v * p.TL.T;
    });
    // each gait needs to be faster than the last
    var P = this.P; this.speeds = { walk: Math.max(0.2, P.walk.v), run: Math.max(P.run.v, P.walk.v * 1.15), sprint: Math.max(P.sprint.v, P.run.v * 1.1, P.walk.v * 1.3) }; return this;
  };
  Actor.prototype.go = function (vx, vz) { this.want[0] = vx; this.want[1] = vz; };
  Actor.prototype.recipe = function (role, n) { var x = this.kit[role] || role; if (Array.isArray(x)) x = x[(n || 0) % x.length]; x = read(x, this.kit.all); return MK.moves[x.move] && MK.moves[x.move].ready ? x : null; };
  Object.defineProperty(Actor.prototype, 'speed', { get: function () { return Math.hypot(this.vel[0], this.vel[1]); } });
  Actor.prototype.busy = function () { var s = this.shot; if (!s) return false; var M = this.S.TL.marks, t = this.S.t; if (s.role === 'jump') return this.air || t < (M.absorb || 0) * 0.6 + (M.land || 0) * 0.4; if (M.hit !== undefined) return t < M.hit + this.S.TL.hold + 0.09; return t < this.S.duration * 0.72; };
  // play one of the kit's jobs, or any move by name. Pressed too early, it waits up to a third of a second
  Actor.prototype.act = function (role, opts) {
    opts = opts || {}; if (role === 'jump') return this.jump(); if (this.air || this.busy() && !opts.now) { this.queue = { role: role, t: 0.33 }; return false; }
    if (Array.isArray(this.kit[role])) { this.chain = this.chainT > 0 && this.lastRole === role ? this.chain + 1 : 0; } var x = this.recipe(role, this.chain); if (!x) return false; this.lastRole = role;
    var c = MK.moves[x.move], cat = c.cat, moving = this.speed > this.speeds.walk * 0.7, upper = moving && (cat === 'punch' || cat === 'throw' || cat === 'swing' || cat === 'react' || cat === 'emote') && !(c.marks && c.marks.off !== undefined) && !c.lies, had = this.sw > 0.3;
    if (this.aim !== null && !upper) this.yaw = this.aim; this.S.play(x.move, x.sliders, { blend: had ? 0.1 : 0 }); this.S.pose.root[0] = this.S.pose.root[2] = 0; var wd = Math.hypot(this.want[0], this.want[1]); this.shot = { role: role, upper: upper && role !== 'roll', dir: wd > 0.1 ? Math.atan2(this.want[0], this.want[1]) : this.yaw, id: x.move, root: [0, 0], fadeIn: c.cat === 'react' ? 0.05 : 0.1, fadeOut: 0.22 }; if (!had) this.sw = 0; this.queue = null; return true;
  };
  Actor.prototype.jump = function () {
    if (this.air || this.busy()) { this.queue = { role: 'jump', t: 0.16 }; return false; } var x = this.recipe(this.speed > (this.speeds.walk + this.speeds.run) / 2 ? 'runJump' : 'jump'); if (!x || !MK.moves[x.move].marks || MK.moves[x.move].marks.off === undefined) x = read(KIT.jump, this.kit.all); var had = this.sw > 0.3;
    this.S.play(x.move, x.sliders, { blend: had ? 0.08 : 0 }); var M = this.S.TL.marks; this.S.t = Math.max(0, M.off - this.jumpDelay); this.S.lastSrc = null; this.shot = { role: 'jump', id: x.move, root: [0, 0], fadeIn: 0.07, fadeOut: 0.2 }; if (!had) this.sw = 0; this.queue = null; return true;
  };
  // where a strike lands, seen from the body: how far out, how far round (radians, + is to its left) and how high. Use it to stand at the right distance
  Actor.prototype.reach = function (role, n) {
    var x = this.recipe(role, n), c = x && MK.moves[x.move], key; if (!c || !c.limb) return null; this.reaches = this.reaches || {}; key = MK.recipe.write(x.move, x.sliders); if (this.reaches[key]) return this.reaches[key];
    var p = new MK.Player(this.body); p.looping = false; p.play(x.move, x.sliders, { blend: 0 }); if (p.TL.marks.hit === undefined) return null; p.seek(p.TL.marks.hit); var X = MK.fk(p.pose, this.body)[B[c.limb]], r = p.pose.root || [0, 0, 0]; return this.reaches[key] = { dist: Math.hypot(X[0], X[2]), side: Math.atan2(X[0], X[2]), up: X[1], time: p.TL.marks.hit };
  };
  Actor.prototype.freeze = function (sec) { this.freezeT = Math.max(this.freezeT, sec); };
  Actor.prototype.emit = function (e) { if (this.on) this.on(e); };
  Actor.prototype.height = function (x, z) { return this.ground ? this.ground(x, z) || 0 : 0; };
  // where a joint is in the world, right now
  Actor.prototype.at = function (bone) { var x = this.pose.X[B[bone]], s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.pos[0] + x[0] * c + x[2] * s, this.pos[1] + x[1], this.pos[2] - x[0] * s + x[2] * c]; };

  Actor.prototype.update = function (dt) {
    dt = Math.min(dt, 0.05); if (this.freezeT > 0) { this.freezeT -= dt; dt *= 0.02; } var self = this, sh = this.shot, S = this.S, k, v, i;
    if (this.queue) { this.queue.t -= dt; if (this.queue.t < 0) this.queue = null; else if (!this.air && !this.busy()) { var q = this.queue; this.queue = null; if (q.role === 'jump') this.jump(); else this.act(q.role); sh = this.shot; } } this.chainT -= dt;
    // ---- how fast, and which way
    var sp1 = this.speed, full = sh && !sh.upper && sh.role !== 'jump', wx = full && this.busy() ? 0 : this.want[0], wz = full && this.busy() ? 0 : this.want[1]; if (full && S.clip.lies) wx = wz = 0; if (sh && sh.role === 'roll' && S.t < S.duration * 0.7) { var dash = Math.max(3.6, sp1 * 1.05) * this.body.L; wx = Math.sin(sh.dir) * dash; wz = Math.cos(sh.dir) * dash; }
    var ws = Math.hypot(wx, wz), sp0 = this.speed, a = this.air ? this.accel * 0.35 : ws > sp0 ? this.accel : this.brake, dx = wx - this.vel[0], dz = wz - this.vel[1], d = Math.hypot(dx, dz), st = Math.min(1, a * dt / (d || 1)), ax = this.vel[0], az = this.vel[1]; this.vel[0] += dx * st; this.vel[1] += dz * st; ax = (this.vel[0] - ax) / Math.max(dt, 1e-4); az = (this.vel[1] - az) / Math.max(dt, 1e-4);
    v = this.speed; var y0 = this.yaw, head = v > 0.05 ? Math.atan2(this.vel[0], this.vel[1]) : this.yaw, goal = this.aim !== null ? this.aim : ws > 0.05 && !full ? Math.atan2(wx, wz) : this.yaw; this.yaw = turn(this.yaw + turn(goal - this.yaw) * (1 - Math.pow(0.5, dt / (this.air ? 0.3 : this.turnTime)))); var spin = turn(this.yaw - y0) / Math.max(dt, 1e-4);
    // facing one way and moving another: the hips turn towards the movement, the chest turns back, and past sideways the legs run backwards
    var off = v > 0.15 ? turn(head - this.yaw) : 0; if (Math.abs(off) > (this.back > 0 ? 1.92 : 1.57)) { off = turn(off + PI); this.back = -1; } else this.back = 1; if (this.aim === null) { off *= 0.35; if (this.back < 0) { this.back = 1; off = 0; } } this.hipTurn = near(this.hipTurn, clamp(off, -1.35, 1.35), 0.06, dt);
    // ---- which gait, and where in the step
    var V = this.speeds, W = this.w, T = { idle: 0, walk: 0, run: 0, sprint: 0 }; if (v < V.walk) { T.walk = smooth(v / (V.walk * 0.45)); T.idle = 1 - T.walk; } else if (v < V.run) { k = ramp(0.2, 0.8, (v - V.walk) / (V.run - V.walk)); T.walk = 1 - k; T.run = k; } else { k = ramp(0.1, 0.95, (v - V.run) / (V.sprint - V.run)); T.run = 1 - k; T.sprint = k; }
    var P = this.P, sum = 0, len = 0, lw = 0; for (k in W) { W[k] = near(W[k], T[k], 0.045, dt); sum += W[k]; } for (k in W) { W[k] /= sum; if (k !== 'idle') { len += W[k] * P[k].len; lw += W[k]; } } len = lw > 0.01 ? len / lw : P.walk.len; if (v < V.walk) len *= lerp(0.62, 1, v / V.walk); var f = v / Math.max(0.15, len) * this.back; this.phase += f * dt; this.phase -= Math.floor(this.phase);
    var top = 'idle'; for (k in W) if (W[k] > W[top]) top = k;
    for (k in P) { if (W[k] < 0.004) continue; var p = P[k]; if (k === 'idle') { p.rate = 1; p.update(dt); continue; } var u = (this.phase + p.ph0) % 1, T1 = p.TL.T; p.rate = Math.abs(f) * T1; p.t = u * T1 - dt * p.rate; if (this.back < 0) p.t = u * T1; if (p.lastSrc !== null && p.lastSrc > p.t + 0.5 * T1) p.lastSrc -= T1; if (this.back < 0) p.lastSrc = null; if (p.t < 0 && p.lastSrc !== null && p.lastSrc > 0) { p.lastSrc -= T1; } p.update(dt); }
    // ---- a move on top
    if (sh) {
      var land = false;
      if (this.air) {                                              // gravity decides where in the jump we are
        var hang = S.R.hang, g = S.TL.g || 9.81; g *= Math.abs(this.vy) < 1.3 ? 1 - 0.5 * hang : this.vy < 0 ? 1 + 0.8 * hang : 1; this.vy -= g * dt; this.pos[1] += this.vy * dt; var gy = this.height(this.pos[0], this.pos[2]), v0 = Math.max(0.6, S.TL.v || 2); if (this.vy < 0 && this.pos[1] <= gy) { land = true; this.pos[1] = gy; this.air = false; }
        var t0 = S.TL.t0, t1 = S.TL.t1; S.t = land ? S.TL.marks.land : lerp(t0, t1, clamp((v0 - this.vy) / (2 * v0), 0.02, 0.96)); S.lastSrc = null; S.rate = land ? 1 : 0.0001; S.update(dt); S.rate = 1; if (land) { this.emit({ type: 'land', force: -this.vy * Math.pow(S.R.impact, 0.8), v: -this.vy }); this.vy = 0; }
      } else {
        S.update(dt); for (i = 0; i < S.events.length; i++) { var e = S.events[i]; if (e.type === 'takeoff') { this.air = true; this.vy = S.TL.v; this.emit(e); } else if (e.type !== 'step' && e.type !== 'end' && e.type !== 'land') { if (e.type === 'hit' || e.type === 'release') this.chainT = 0.75; this.emit(e); } }
      }
      var done = S.t >= S.duration - (sh.role === 'jump' ? 0.25 : sh.fadeOut), quit = !this.busy() && !this.air && (sh.role === 'jump' ? S.t > (S.TL.marks.land || 0) + 0.02 : true) && (sh.upper ? false : ws > 0.3) && !(S.clip.lies && !done), out = done || quit || (sh.role === 'jump' && !this.air && S.t > S.TL.marks.land && ws > 0.3);
      if (S.clip.lies && done && sh.role !== 'ko') out = true; if (sh.role === 'ko') out = false;
      this.sw = clamp(this.sw + (out ? -dt / sh.fadeOut : dt / sh.fadeIn), 0, 1); if (out && this.sw <= 0) { this.shot = null; sh = null; this.emit({ type: 'end' }); }
    }
    // ---- put together
    var Q = this.pose, q = Q.q, j, b, sum2 = 0, sq = 0, fr = null; q.fill(0); Q.p[0] = Q.p[1] = Q.p[2] = 0; for (j = 0; j < NB; j++) Q.stretch[j] = 1; var ref = null, downL = 0, downR = 0;
    for (k in P) { if (W[k] < 0.004) continue; p = P[k].pose; if (!ref) ref = p.q; for (j = 0; j < NB; j++) { b = j * 4; var s = p.q[b] * ref[b] + p.q[b + 1] * ref[b + 1] + p.q[b + 2] * ref[b + 2] + p.q[b + 3] * ref[b + 3] < 0 ? -W[k] : W[k]; q[b] += p.q[b] * s; q[b + 1] += p.q[b + 1] * s; q[b + 2] += p.q[b + 2] * s; q[b + 3] += p.q[b + 3] * s; } for (i = 0; i < 3; i++) Q.p[i] += p.p[i] * W[k]; sq += (p.squash || 1) * W[k]; sum2 += W[k]; if (k !== 'idle' || W.idle > 0.55) { if (p.downL) downL += W[k]; if (p.downR) downR += W[k]; } if (k === top) fr = p.face; }
    for (j = 0; j < NB; j++) { b = j * 4; var l = Math.sqrt(q[b] * q[b] + q[b + 1] * q[b + 1] + q[b + 2] * q[b + 2] + q[b + 3] * q[b + 3]) || 1; q[b] /= l; q[b + 1] /= l; q[b + 2] /= l; q[b + 3] /= l; } for (i = 0; i < 3; i++) Q.p[i] /= sum2; Q.squash = sq / sum2; Q.pivot = 0;
    var get = function (A, j) { return [A[j * 4], A[j * 4 + 1], A[j * 4 + 2], A[j * 4 + 3]]; }, put = function (j, x) { q[j * 4] = x[0]; q[j * 4 + 1] = x[1]; q[j * 4 + 2] = x[2]; q[j * 4 + 3] = x[3]; };
    if (this.hipTurn && Math.abs(this.hipTurn) > 0.004) { var ht = this.hipTurn; put(0, qn(qm([], qaxis(0, 1, 0, ht), get(q, 0)))); var hx = Q.p[0], hz = Q.p[2]; for (j = 1; j < 4; j++) { var gi = get(q, j); put(j, qn(qm([], qaxis(0, 1, 0, -ht * 0.31), gi))); } }
    if (sh) {
      var w = smooth(this.sw), sp = S.pose; if (sh.upper) { var h = qm([], qc([], get(q, 0)), get(sp.q, 0)); for (j = 1; j < NB; j++) { if (j > 13 && j < 22) continue; var x = get(sp.q, j); if (j === 1) x = qn(qm([], h, x)); put(j, slerp([], get(q, j), x, w)); if (w > 0.5) Q.stretch[j] = sp.stretch[j]; } }
      else {
        for (j = 0; j < NB; j++) { put(j, slerp([], get(q, j), get(sp.q, j), w)); if (w > 0.5) Q.stretch[j] = sp.stretch[j]; } var root = sp.root, rx = root[0], rz = root[2]; if (sh.role !== 'jump') { var cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), ddx = rx - sh.root[0], ddz = rz - sh.root[1]; this.pos[0] += ddx * cy + ddz * sy; this.pos[2] += -ddx * sy + ddz * cy; } sh.root = [rx, rz]; Q.p[0] = lerp(Q.p[0], sp.p[0] - rx, w); Q.p[2] = lerp(Q.p[2], sp.p[2] - rz, w); Q.p[1] = lerp(Q.p[1], sp.p[1] - (sp.pivot || 0), w); Q.squash = lerp(Q.squash, sp.squash, w); downL = lerp(downL, this.air ? 0 : sp.downL ? 1 : 0, w); downR = lerp(downR, this.air ? 0 : sp.downR ? 1 : 0, w);
      }
      if (w > 0.4) fr = sp.face;
    }
    if (fr) for (k in fr) Q.face[k] = near(Q.face[k] || 0, fr[k], 0.03, dt || 1e-4);
    // ---- over the ground
    this.pos[0] += this.vel[0] * dt; this.pos[2] += this.vel[1] * dt; var G0 = this.height(this.pos[0], this.pos[2]);
    if (!this.air) { if (this.pos[1] - G0 > 0.45 && !(sh && !sh.upper && sh.role !== 'jump')) { this.jumpFall(); } else this.pos[1] = near(this.pos[1], G0, 0.045, dt); }
    var cf = Math.cos(this.yaw), sf = Math.sin(this.yaw), af = ax * sf + az * cf, as = ax * cf - az * sf, low = S.clip && sh && S.clip.lies ? 0 : 1; this.leanF = near(this.leanF, clamp(af * 0.011, -0.16, 0.2) * low, 0.08, dt); this.leanS = near(this.leanS, clamp((spin * v * 0.02 + as * 0.004), -0.3, 0.3) * low, 0.09, dt);
    if (Math.abs(this.leanF) + Math.abs(this.leanS) > 0.002) { var ql = qm([], qaxis(0, 0, 1, -this.leanS), qaxis(1, 0, 0, this.leanF)); put(0, qn(qm([], ql, get(q, 0)))); var o = qrot([], ql, [Q.p[0], Q.p[1], Q.p[2]]); Q.p[0] = o[0]; Q.p[1] = o[1]; Q.p[2] = o[2]; }
    if (this.look || this.head[0] || this.head[1]) { var hy = 0, hp = 0; if (this.look) { var lx = this.look[0] - this.pos[0], lz = this.look[2] - this.pos[2], ly = this.look[1] - this.pos[1] - this.body.hip * 1.75, lyaw = turn(Math.atan2(lx, lz) - this.yaw); if (Math.abs(lyaw) < 1.9) { hy = clamp(lyaw, -1.1, 1.1); hp = clamp(-Math.atan2(ly, Math.hypot(lx, lz)), -0.6, 0.6); } } if (sh && this.sw > 0.5 && !sh.upper) hy = hp = 0; this.head[0] = near(this.head[0], hy, 0.12, dt); this.head[1] = near(this.head[1], hp, 0.12, dt); put(4, qn(qm([], qaxis(0, 1, 0, this.head[0] * 0.4), qm([], get(q, 4), qaxis(1, 0, 0, this.head[1] * 0.4))))); put(5, qn(qm([], qaxis(0, 1, 0, this.head[0] * 0.55), qm([], get(q, 5), qaxis(1, 0, 0, this.head[1] * 0.6))))); }
    var need = sh && !sh.upper ? 0.5 : W.idle > 0.55 ? 0.5 : (1 - W.idle) * 0.5; this._feet(dt, downL > need, downR > need, sh && !sh.upper && this.sw < 1 ? 1 : 0, low); return Q;
  };
  Actor.prototype.jumpFall = function () { var x = read(this.kit.jump, this.kit.all), S = this.S, c = MK.moves[x.move]; if (!c || !c.marks || c.marks.off === undefined) x = read(KIT.jump, this.kit.all); S.play(x.move, x.sliders, { blend: 0 }); S.t = lerp(S.TL.t0, S.TL.t1, 0.55); this.shot = { role: 'jump', id: x.move, root: [0, 0], fadeIn: 0.16, fadeOut: 0.2 }; this.sw = 0; this.air = true; this.vy = 0; };

  // planted feet stay where they landed, find the height of the ground and tilt to it; the legs are bent again to match
  Actor.prototype._feet = function (dt, dL, dR, mixing, low) {
    var Q = this.pose, q = Q.q, body = this.body, X = MK.fk(Q, body), G = Q.G, self = this, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), L = body.L, T = {}, drop = 0, away = 0, hit = this.ground ? 1 : 0;
    var go = this.speed > 0.35 && !mixing, tall = body.ankle * 0.98;
    ['L', 'R'].forEach(function (S) {
      var F = self.feet[S], O = self.feet[S === 'L' ? 'R' : 'L'], t = X[B['toe' + S]], on = (S === 'L' ? dL : dR) && !self.air && low, wx = self.pos[0] + t[0] * cy + t[2] * sy, wz = self.pos[2] - t[0] * sy + t[2] * cy, lift = 0;
      if (on) {
        if (!F.on) { F.on = true; F.x = wx + F.ox; F.z = wz + F.oz; F.wait = 0; if (go) self.emit({ type: 'step', side: S, force: clamp(self.speed / 4, 0.15, 1.2) }); }
        var ox = F.x - wx, oz = F.z - wz, d = Math.hypot(ox, oz);
        if (F.step < 0) {       // held; once it is too far from where the body wants it, it takes a small step there, one foot at a time
          F.wait = d > (go ? 0.17 : 0.045) * L ? F.wait + dt : 0; if (F.wait > (go || mixing ? 0 : 0.07) && (O.step < 0 || d > 0.3 * L)) { F.step = 0; F.sx = ox; F.sz = oz; F.lift = clamp(d * 0.35, 0.02, 0.09) * L; F.dur = 0.13 + 0.2 * Math.min(0.6, d); }
        }
        if (F.step >= 0) { F.step += dt / F.dur; if (F.step >= 1) { F.step = -1; ox = oz = 0; F.wait = 0; if (F.lift > 0.045 * L) self.emit({ type: 'step', side: S, force: 0.18 }); } else { var k = 1 - smooth(F.step); ox = F.sx * k; oz = F.sz * k; lift = F.lift * Math.sin(PI * F.step); } F.x = wx + ox; F.z = wz + oz; }
        F.ox = ox; F.oz = oz;
      } else { F.on = false; F.step = -1; F.ox = near(F.ox, 0, 0.05, dt); F.oz = near(F.oz, 0, 0.05, dt); }
      var gh = 0; if (hit && !self.air) { gh = self.height(wx + F.ox, wz + F.oz); if (!on) gh = Math.max(gh, self.height(wx + F.ox + self.vel[0] * 0.07, wz + F.oz + self.vel[1] * 0.07)); gh = clamp(gh - self.pos[1], -0.45, 0.45); } F.h = near(F.h, gh, gh > F.h ? 0.012 : 0.035, dt); F.still = on && F.step < 0;
      T[S] = { o: [F.ox * cy - F.oz * sy, F.h + lift, F.ox * sy + F.oz * cy], h: F.h, w: [wx + F.ox, wz + F.oz] }; drop = Math.min(drop, F.h + (on ? 0 : 0.12)); away = Math.max(away, Math.abs(F.ox) + Math.abs(F.oz) + Math.abs(F.h) + lift);
      if (low) { var a = X[B['foot' + S]]; away = Math.max(away, body.toe - t[1], tall - a[1]); }
    });
    this.dropY = near(this.dropY, this.air ? 0 : drop, 0.05, dt); if (away < 1e-4 && Math.abs(this.dropY) < 1e-4) return; Q.p[1] += this.dropY;
    X = MK.fk(Q, body); ['L', 'R'].forEach(function (S) {
      var t = B['thigh' + S], s = B['shin' + S], f = B['foot' + S], H = X[t], K = X[s], A = X[f], o = T[S].o, gF = G[f].slice(), tgt = [A[0] + o[0], A[1] - self.dropY + o[1], A[2] + o[2]];
      if (hit && !self.air && low) { var e = 0.08, w = T[S].w, nx = (self.height(w[0] - e, w[1]) - self.height(w[0] + e, w[1])) / (2 * e), nz = (self.height(w[0], w[1] - e) - self.height(w[0], w[1] + e)) / (2 * e); if (Math.abs(nx) < 0.9 && Math.abs(nz) < 0.9 && (nx || nz)) { var bx = nx * cy - nz * sy, bz = nx * sy + nz * cy; gF = qn(qm([], qn(qm([], qaxis(1, 0, 0, Math.atan(bz)), qaxis(0, 0, 1, -Math.atan(bx)))), gF)); } }
      if (low && !self.air) { var tv = qrot([], gF, body.rest[B['toe' + S]]), under = Math.max(body.toe + T[S].h - tgt[1] - tv[1], tall + T[S].h - tgt[1]); if (under > 0) tgt[1] += under; }      // never under the floor
      var mid = [K[0] - (H[0] + A[0]) / 2, K[1] - (H[1] + A[1]) / 2, K[2] - (H[2] + A[2]) / 2], fw = qrot([], G[t], [0, 0, 1]), pole = [mid[0] + fw[0] * 0.03, mid[1] + fw[1] * 0.03, mid[2] + fw[2] * 0.03], hx = qrot([], G[t], [1, 0, 0]), hx2 = qrot([], G[s], [1, 0, 0]), k = MK.ik.reach2(H, tgt, body.thigh * Q.stretch[s], body.shin * Q.stretch[f], pole, 0.004), gT = MK.ik.aimLeg([k.K[0] - H[0], k.K[1] - H[1], k.K[2] - H[2]], hx), gS = MK.ik.aimLeg([k.A[0] - k.K[0], k.A[1] - k.K[1], k.A[2] - k.K[2]], hx2);
      var put = function (j, x) { q[j * 4] = x[0]; q[j * 4 + 1] = x[1]; q[j * 4 + 2] = x[2]; q[j * 4 + 3] = x[3]; }; put(t, qn(qm([], qc([], G[0]), gT))); put(s, qn(qm([], qc([], gT), gS))); put(f, qn(qm([], qc([], gS), gF)));
    }); MK.fk(Q, body);
  };
  return MK;
});
