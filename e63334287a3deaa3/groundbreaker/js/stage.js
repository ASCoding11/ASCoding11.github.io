/*
 * What a chapter is told with (GB.Stage): people, scenes, rescues.
 *
 *   p = Stage.person('olu', { x, y, z, yaw, idle, pose })     p.go(x, z, speed) -> { done } · p.face(point | actor) · p.idle(name) · p.pose(name) · p.gone
 *   Stage.begin('c1a') ... Stage.end()                        a scene: he stands still and the story has the camera. One press of jump skips it and leaves its recap on a slide
 *                                                             (js/recaps.js). 'c1a' again further on: what comes next is a scene of its own. Stage.play(): he can move again
 *   yield* Stage.talk([ids], { rafa: P, olu: p }, { wide, id }) a conversation: the camera finds whoever is speaking. Fire goes on to the next line
 *   yield* Stage.shots([{ pos, at, fov, t, ease, roll }])     a list of camera moves
 *   yield* Stage.reach(point, r, { goal, label })             he has to get there
 *   Stage.carry(p) · Stage.drop()                             somebody in his arms                     Stage.faller(p, v)   somebody falling; catch them gently
 *   yield* Stage.hold({ t, label, each, need })               bear a weight: hold E, brace (jump) when it lurches
 *   Stage.fire(x, y, z, r)                                    burns until it is clapped out           Stage.walkers(n)     people on the pavements
 */
(function () {
  'use strict';
  var T = THREE, M = GB.M, G = GB.G, W = GB.W, F = GB.FX, Cam = GB.Cam, V3 = T.Vector3, UP = new V3(0, 1, 0), v0 = new V3(), v1 = new V3(), S = GB.Stage = { fires: [], fallers: [] };
  var offs = []; S.hear = function (ev, f) { offs.push(GB.on(ev, f)); };   // listens until the chapter ends
  function A() { return GB.Audio || { play: function () {}, at: function () {} }; }

  // ------------------------------------------------------------------ people
  S.person = function (kind, o) {
    o = o || {}; var a = GB.Chars.spawn(kind, {}), p = { kind: kind, who: o.who || kind, actor: a, pos: new V3(o.x || 0, o.y || 0, o.z || 0), yaw: o.yaw || 0, vel: new V3(), c: new V3(), path: null, sp: 0, y: o.y != null, light: true, live: true }, lay = {}, want = null, q = new T.Quaternion(), look = null; if (kind === 'marisol') GB.plait(a); p.c.copy(p.pos).y += .95; a.root.position.copy(p.pos); a.root.rotation.y = p.yaw; a._fresh = 3; GB.R.scene.add(a.root); if (o.kid) { a.root.scale.setScalar(.68); if (a.bones.Head) a.bones.Head.scale.setScalar(1.24); } if (o.scale) a.root.scale.setScalar(o.scale);
    p.idle = function (n, f) { p.idleN = n; a.setIdle(n, f); return p; }; p.pose = function (n, rate) { for (var k in lay) lay[k].to = 0; if (n) { lay[n] = lay[n] || a.layer(n, { pose: GB.Poses.P[n], rate: rate || 4 }); lay[n].to = 1; lay[n].rate = rate || 4; } p.poseN = n; return p; };
    p.face = function (t, snap) { look = t; if (snap && t) { var c = t.cpos || t.c || t.pos || t; p.yaw = Math.atan2(c.x - p.pos.x, c.z - p.pos.z); a.root.rotation.y = p.yaw; } return p; };
    p.go = function (x, z, sp, y) { p.path = { x: x, z: z, y: y, sp: sp || 1.5, done: false }; p.pose(null); return p.path; }; p.place = function (x, y, z, yaw) { p.pos.set(x, y, z); if (yaw != null) p.yaw = yaw; p.path = null; a._fresh = 3; };
    p.step = function (dt) {
      if (p.carried || p.fall) return; if (p.path) { var P = p.path, dx = P.x - p.pos.x, dz = P.z - p.pos.z, d = Math.hypot(dx, dz); if (d < P.sp * dt * 1.5 + .05) { P.done = true; p.path = null; } else { p.sp = M.damp(p.sp, P.sp, 7, dt); p.pos.x += dx / d * p.sp * dt; p.pos.z += dz / d * p.sp * dt; if (P.y != null) p.pos.y = M.lerp(p.pos.y, P.y, Math.min(1, p.sp * dt / d)); p.yaw = M.dampAngle(p.yaw, Math.atan2(dx, dz), 9, dt); } }
      if (!p.path) { p.sp = M.damp(p.sp, 0, 9, dt); if (look) { var c = look.cpos || look.c || look.pos || look; p.yaw = M.dampAngle(p.yaw, Math.atan2(c.x - p.pos.x, c.z - p.pos.z), 5, dt); } }
      if (!p.float) p.pos.y = W.floor(p.pos.x, p.pos.y + .5, p.pos.z).y; p.c.copy(p.pos).y += .95; if (p.fly) p.fly(dt);
    };
    p.draw = function (al, dt) {
      if (p.carried) { var P = G.player, r = P.actor.root; a.root.rotation.y = r.rotation.y + Math.PI / 2; q.setFromAxisAngle(v0.set(1, 0, 0), -1.25); a.tilt.slerp(q, .3); v0.set(0, .12, .42).applyQuaternion(P.actor.tilt).applyAxisAngle(UP, r.rotation.y); a.root.position.copy(P.cpos).add(v0); a.root.position.y -= .82; p.pos.copy(P.pos); p.c.copy(P.cpos); }
      else { a.root.position.copy(p.pos); a.root.rotation.y = p.yaw; if (p.fall) q.setFromAxisAngle(v0.set(1, 0, 0), -.5 + Math.sin(G.time * 2) * .5); else if (p.tilt) q.copy(p.tilt); else q.set(0, 0, 0, 1); a.tilt.slerp(q, 1 - Math.exp(-dt * 8)); }
      var sp = GB.talking && GB.speaker === p.who && !p.path && !p.carried && !p.poseN; if (sp !== p.spk) { p.spk = sp; a.setIdle(sp ? 'chat' : p.idleN || null); }
      a.drive({ speed: p.carried || p.fall ? 0 : p.sp }); var d = a.root.position.distanceToSquared(GB.R.camera.position); if (d < 900 || (p._n = (p._n || 0) + 1) % 3 === 0) { a.update(d < 900 ? dt : dt * 3); if (p.poseN && p.poseN !== 'sit' && !p.float && !p.carried) a.settle(1, dt); else if (!p.carried) a.settle(0, dt); } if (!p.carried && !p.fall && !p.float) F.blob(p.pos.x, p.pos.y, p.pos.z, .42);
    };
    p.show = function (on) { a.setVisible(on); return p; }; p.dispose = function () { a.dispose(); }; p.leave = function () { p.gone = true; }; p.actor.noHabits = o.still; if (o.idle) p.idle(o.idle, 0); if (o.pose) p.pose(o.pose, 99); G.actors.push(p); return p;
  };
  // ordinary people on the pavements round him. They run when something breaks
  S.walkers = function (n, kinds) {
    var l = [], fear = 0; kinds = kinds || ['townA', 'townB', 'townC', 'townD']; S.hear('smashed', function () { fear = 6; }); function put(p, first) { var P = G.player.pos, a = Math.random() * 6.28, d = first ? M.rnd(8, 45) : M.rnd(38, 55), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; x = GB.Map.street('x', Math.round((x + 408) / 80)) + (Math.random() < .5 ? -6.4 : 6.4); z = M.clamp(z, -345, 300); if (W.touch(v0.set(x, 1, z), .4, {}).n) return; p.place(x, 0, z, 0); p.dirZ = Math.random() < .5 ? 1 : -1; p.go(x, z + p.dirZ * 60, M.rnd(1.2, 1.6)); }
    for (var i = 0; i < n; i++) { var p = S.person(kinds[i % kinds.length], { x: 0, z: 0 }); put(p, true); l.push(p); }
    l.step = function (dt) { fear -= dt; if (l.off) return; for (var i = 0; i < l.length; i++) { var p = l[i], P = G.player.pos, d = Math.hypot(p.pos.x - P.x, p.pos.z - P.z); if (d > 62 || !p.path) put(p); else if (fear > 0 && p.path.sp < 4) { p.path.sp = M.rnd(4.4, 5.6); p.path.z = p.pos.z + (p.pos.z > P.z ? 90 : -90); } } }; S.wl = l; return l;
  };

  // ------------------------------------------------------------------ the camera talks too
  function eye(o) { var c = o.actor ? o.actor.root.position : o.pos || o, b = o.actor && o.actor.bones && o.actor.bones.Head; if (b) { b.getWorldPosition(v1); return new V3(v1.x, v1.y + .06, v1.z); } return new V3(c.x, c.y + 1.6, c.z); }
  function yawOf(o) { return o.actor ? o.actor.root.rotation.y : o.yaw || 0; }
  function free(p, at) { v0.subVectors(p, at); var L = v0.length(); v0.divideScalar(L); var h = W.ray(at.x, at.y, at.z, v0.x, v0.y, v0.z, L + .3); if (h) p.copy(at).addScaledVector(v0, Math.max(.7, h.t - .3)); return p; }
  // who is speaking, over the other one's shoulder or close
  S.on = function (o, other, n, far) {
    var e = eye(o), y = yawOf(o), k = n % 3, sd = other ? Math.sign(M.wrap(Math.atan2(eye(other).x - e.x, eye(other).z - e.z) - y)) || 1 : 1; if (other) y = Math.atan2(eye(other).x - e.x, eye(other).z - e.z); var a = y + (k === 0 ? .50 : k === 1 ? -.38 : .75) * (far ? 1.2 : 1), d = far || (k === 0 ? 1.75 : k === 1 ? 2.5 : 1.45), at = e.clone(); at.y -= d * .07; var p = new V3(e.x + Math.sin(a) * d, e.y + (k === 1 ? .16 : -.10), e.z + Math.cos(a) * d); free(p, at); Cam.cine = { pos: p, at: at, fov: far ? 40 : k === 1 ? 36 : 32, cut: 1, cutOut: 1 }; return Cam.cine;
  };
  S.two = function (a, b, side, d) { var x = eye(a), y = eye(b), m = x.clone().add(y).multiplyScalar(.5), v = y.clone().sub(x), L = v.length(); v.y = 0; v.normalize(); var n = new V3(v.z, 0, -v.x).multiplyScalar(side || 1), dd = d || Math.max(2.8, L * 1.15); m.y -= .25; var p = m.clone().addScaledVector(n, dd); p.y += .25; free(p, m); Cam.cine = { pos: p, at: m, fov: 40, cut: 1, cutOut: 1 }; };
  // A scene: S.begin(id) to S.end(). One press of jump (or use) skips it: its recap stands on a slide while the world waits, and the next press (or time:
  // nobody gets stuck on a slide) plays the rest behind it as fast as it will go (js/main.js). Everything the scene does still happens, only nobody waits for it
  var live = false, tag = null, seen = 0, was = true;   // a scene is on · its recap · how long it has been on · jump was already held
  function unskip() { if (G.skipping) { GB.hush(); Cam.trauma = 0; G.slowT = G.hit = 0; } G.skipping = false; if (G.slide) { G.slide = null; GB.Hud.slide(null); } }
  S.begin = function (id) { G.cine = true; G.player.frozen = true; GB.Hud.bars(true); if (!live || id && id !== tag) { unskip(); seen = 0; was = true; } live = true; tag = id || tag; };
  S.close = function () { unskip(); live = false; tag = null; }; S.play = function () { S.close(); G.cine = false; GB.Hud.bars(false); };
  S.end = function () { S.play(); G.player.frozen = false; Cam.cine = null; GB.hush(); };
  // not in the first moment (a jump that was under way when it began is not a wish to skip), and not while he has something to hold up
  S.canSkip = function () { return live && G.cine && !G.skipping && !G.slide && !GB.Hud.strain() && seen > .6; };
  S.skip = function () { var r = GB.RECAPS[tag], n = 0; GB.hush(); if (!r) { G.slide = { t: 0, hold: false }; G.skipping = true; GB.Hud.slide(['', '', ''], 1); GB.Hud.slideOff(); return; } for (var i = 1; i < r.length; i++) n += GB.t(r[i]).length; G.slide = { t: 0, hold: true, len: 3.5 + n * .06 }; GB.Hud.slide(r, G.slide.len); A().play('paper'); };
  GB.on('drawn', function (real) {
    if (G.paused || !G.running) { was = true; return; } var d = GB.In.down('jump') || GB.In.down('use'), hit = d && !was, s = G.slide; was = d; if (live) seen += real;
    if (s) { if (s.hold) { s.t += real; if (hit && s.t > .4 || s.t > s.len) { s.hold = false; G.skipping = true; GB.Hud.slideOff(); } } } else if (hit && S.canSkip()) S.skip(); else if (hit) GB.Hud.unpaper();
    GB.Hud.skipHint(S.canSkip() ? 'Skip' : GB.Hud.reading() ? 'Go on' : null);
  });
  function next() { return G.skipping || GB.In.pressed('fire'); }
  S.talk = function* (ids, cast, o) {
    o = o || {}; var own = !G.cine, n = o.n || 0, prev = null; if (own) S.begin(o.id); for (var i = 0; i < ids.length; i++) { if (G.skipping) break; var id = ids[i]; if (typeof id === 'number') { var w = id; yield function (dt) { w -= dt; return w <= 0 || next(); }; continue; } if (typeof id === 'function') { id(); continue; } var who = GB.LINES[id][0], o1 = cast[who], o2 = null; for (var k in cast) if (k !== who && cast[k] !== o1 && (!o2 || k === prev)) o2 = cast[k]; if (o1 && !o.hold) { if (i === 0 && o2 && !o.close) S.two(o1, o2, o.side); else if (who !== prev || n % 2) S.on(o1, o2, n); n++; } prev = who; var h = GB.say(id), t = 0; yield function (dt) { t += dt; if (h.done) return true; if (G.skipping || t > .25 && next()) { GB.hush(); return true; } return false; }; }
    if (own) S.end();
  };
  S.shots = function* (l) { for (var i = 0; i < l.length; i++) { var s = l[i], t = 0; Cam.cine = { pos: s.pos, at: s.at, fov: s.fov || 45, roll: s.roll, ease: s.ease, cut: s.ease ? 0 : 1, cutOut: 1 }; if (s.go) s.go(); if (s.say) GB.say(s.say); yield function (dt) { t = G.skipping ? s.t : t + dt; if (s.each) s.each(Math.min(1, t / s.t), dt); if (!s.raw) { var c = Cam.cine, a = typeof s.at === 'function' ? s.at() : s.at, p = (typeof s.pos === 'function' ? s.pos() : s.pos).clone(); c.pos = free(p, a); } return t >= s.t || t > .4 && next(); }; } };
  S.free = free; S.V = function (x, y, z) { return new V3(x, y, z); };

  // ------------------------------------------------------------------ getting somewhere
  // where he must be on his feet: hanging in the air just above it with nothing pressed, he comes down by himself (somebody could hover in front of the captain for ever, and nothing said why nothing happened)
  function settle(c, r, low, dt) { var P = G.player, on = function (a) { return GB.In.down(a) || P.auto && P.auto[a]; }, h = P.pos.y - GB.W.floor(P.pos.x, P.pos.y + .4, P.pos.z).y, near = h < 2.2; if (P.mode !== 'air' || P.S.stun > 0 || P.vel.length() > (near ? 15 : 7) || on('jump') || on('sprint') || Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > r || h > 4) return 0; low += dt; if (low > (near ? .12 : .4)) P.vel.y = -5; return low; }   // (at knee height he is put down even as he drifts past: it was possible to go round and round somebody and never be heard)
  S.reach = function* (p, r, o) { o = o || {}; if (o.goal) GB.Hud.goal(o.goal); var q = typeof p === 'function' ? p : function () { return p; }; GB.Hud.mark('goal', q, { label: o.label, r: r * .8, kind: o.kind, up: o.up }); var low = 0; yield function (dt) { var c = q(); if (o.land) low = settle(c, r, low, dt); return Math.hypot(c.x - G.player.cpos.x, (c.y - G.player.cpos.y + .5) * (o.flat ? 0 : .8), c.z - G.player.cpos.z) < r && (!o.land || G.player.grounded()) && (!o.when || o.when()); }; GB.Hud.unmark('goal'); };
  S.wait = function* (f) { yield f; };

  // ------------------------------------------------------------------ carrying, catching
  S.carry = function (p) { var P = G.player; if (P.carry) return false; p.carried = true; p.fall = false; p.pose('sit', 8); P.carry = p; P.capV = 62; A().play('lift', { vol: .4 }); GB.emit('carry', p); return true; };
  S.drop = function (run) { var P = G.player, p = P.carry; if (!p) return null; P.carry = null; P.capV = null; p.carried = false; p.pose(null); var r = P.actor.root.rotation.y; p.place(P.pos.x + Math.sin(r) * .9, W.floor(P.pos.x, P.pos.y + .5, P.pos.z).y, P.pos.z + Math.cos(r) * .9, r + Math.PI); if (run) p.go(run.x, run.z, 3.4); GB.emit('dropped', p); return p; };
  // somebody coming down. He has to be going about as fast as they are. o.v0, o.miss(), o.got(relative speed)
  S.faller = function (p, o) { o = o || {}; p.float = true; p.fall = true; p.vel.set(o.vx || 0, o.vy || 0, o.vz || 0); p.pose('flailA', 6); var f = { p: p, o: o, on: true }; S.fallers.push(f); return f; };
  function stepFallers(dt) {
    for (var i = S.fallers.length - 1; i >= 0; i--) { var f = S.fallers[i], p = f.p, P = G.player; p.vel.y = Math.max(-(f.o.max || 46), p.vel.y - (f.o.g || 15) * dt); p.pos.addScaledVector(p.vel, dt); p.c.copy(p.pos).y += .95; var g = W.floor(p.pos.x, p.pos.y + 1, p.pos.z);
      var pd = P.cpos.distanceTo(p.c); if (pd < 13 && !P.carry && v0.subVectors(P.v, p.vel).length() < 34) { v1.subVectors(p.c, P.cpos).multiplyScalar(2.6).add(p.vel); P.vel.lerp(v1, Math.min(1, dt * (GB.settings.difficulty === 'hard' ? 2 : 4.5))); P.spd = Math.min(P.spd, P.vel.length() + 4); } if (pd < 3.2 && !P.carry) { v0.subVectors(P.v, p.vel); var rel = v0.length(); if (rel < (f.o.soft || 26)) { S.fallers.splice(i, 1); p.fall = false; p.float = false; S.carry(p); P.vel.copy(p.vel).multiplyScalar(.6); GB.Cam.shake(.25); GB.slow(.5, .5); if (f.o.got) f.o.got(rel); continue; } else if (!f.warn) { f.warn = 1; if (f.o.hard) f.o.hard(rel); } } else f.warn = 0;
      if (p.pos.y <= g.y + .1) { S.fallers.splice(i, 1); p.pos.y = g.y; p.fall = false; if (f.o.miss) f.o.miss(); } }
  }

  // ------------------------------------------------------------------ holding something up. o.t seconds to do, o.need(): done early, o.each(k). He braces with a tap when it lurches
  S.hold = function* (o) {
    unskip(); seen = 0; tag = null; var P = G.player, k = 1, t = 0, lurch = o.first || 3.2, ring = -1, res = null, ok = 0, was = P.frozen; P.frozen = true; P.pose = o.pose || 'bear'; GB.Hud.strain({ k: 1, label: o.label || 'Hold on' }); var H = GB.Hud.strain();
    yield function (dt) {
      var AU = P.auto, dn = AU ? AU.use : GB.In.down('use') || GB.In.down('fire'), tap = AU ? AU._jump : GB.In.pressed('jump'); if (AU) AU._jump = false; t += dt; k = M.clamp(k + (dn ? .05 : -.30) * dt, 0, 1); if (!dn && Math.random() < dt * 14) Cam.shake(.12);
      if (ring < 0) { lurch -= dt; if (lurch <= 0 && !o.easy) { ring = 1; A().play('creak'); } } else { ring -= dt / .95; if (tap) { if (ring < .42) { ring = -1; lurch = M.rnd(2.2, 3.8); ok++; k = Math.min(1, k + .06); A().play('effort'); Cam.punch(-2); } else { ring = -1; lurch = 2.4; k -= .10; } } else if (ring <= 0) { ring = -1; lurch = M.rnd(2.4, 3.6); k -= .27 * GB.diff().hurt; A().play('groan', { vol: .8 }); Cam.shake(.45); GB.R.hurt = .4; } }
      H.k = k; H.ring = ring; H.dn = dn; if (Math.random() < dt * 5) F.puff(P.pos.x + M.rnd(-3, 3), P.pos.y + 3, P.pos.z + M.rnd(-3, 3), 1, { s0: .3, s1: 1.6, vy: -2, col: GB.City.DUST, a: .7 }); if (o.each) o.each(t / o.t, k, dt); if (k <= 0) { res = false; return true; } if (t >= o.t && (!o.need || o.need())) { res = true; return true; } return false;
    };
    GB.Hud.strain(null); P.pose = null; P.frozen = was; if (!res && o.fail) o.fail(); S.held = res; return res;
  };

  // ------------------------------------------------------------------ fire
  S.fire = function (x, y, z, r) { var f = { p: new V3(x, y, z), r: r || 2.4, k: 1, t: Math.random() * 9, on: true }; if (GB.Audio && GB.Audio.loopAt) f.snd = GB.Audio.loopAt('fire', f.p, .8); S.fires.push(f); return f; };
  function stepFires(dt) { var P = G.player; for (var i = 0; i < S.fires.length; i++) { var f = S.fires[i]; if (!f.on) { if (f.k > 0) { f.k -= dt * 2; if (Math.random() < dt * 14) F.puff(f.p.x, f.p.y + 1, f.p.z, 1, { s0: 1, s1: 5, vy: 3, col: [.35, .33, .38], a: .7, life: 2 }); } continue; } if (P && f.p.distanceTo(P.cpos) < f.r + .6 && P.hurtT > .7) P.hurt(5, { kind: 'fire', from: f.p.clone(), dir: v0.subVectors(P.cpos, f.p).setY(0).normalize().clone(), force: 3, at: P.cpos.clone() }); } }
  function drawFires(dt) { for (var i = 0; i < S.fires.length; i++) { var f = S.fires[i]; if (!f.on) continue; f.t += dt; var d = GB.R.camera.position.distanceTo(f.p); if (d > 170) continue; var n = dt * (d < 60 ? 26 : 12) * f.r / 2.4; while (n > 0) { if (Math.random() < n) { var a = Math.random() * 6.28, q = Math.random() * f.r * .8; F.puff(f.p.x + Math.cos(a) * q, f.p.y + .3, f.p.z + Math.sin(a) * q, 1, { s0: f.r * .5, s1: .1, vx: M.rnd(-.4, .4), vy: M.rnd(3, 6), vz: M.rnd(-.4, .4), col: Math.random() < .5 ? [1.7, .62, .10] : [1.9, 1.1, .25], a: 1, life: .55 }); if (Math.random() < .16) F.puff(f.p.x, f.p.y + 3, f.p.z, 1, { s0: 1, s1: 6, vy: 5, col: [.30, .28, .34], a: .7, life: 2.4 }); } n -= 1; } } }
  GB.on('clap', function () { S.fires.forEach(function (f) { if (f.on && f.p.distanceTo(G.player.cpos) < 25) { f.on = false; if (f.snd) f.snd.stop(); GB.emit('fireOut', f); } }); });

  S.step = function (dt) { stepFallers(dt); stepFires(dt); if (S.wl && !G.cine) S.wl.step(dt); }; S.draw = function (dt) { drawFires(dt); }; S.clear = function () { S.fires.length = 0; S.fallers.length = 0; S.wl = null; S.close(); offs.forEach(function (o) { o(); }); offs = []; if (GB.Hud.strain) GB.Hud.strain(null); };


  // ------------------------------------------------------------------ odds and ends every chapter needs
  S.count = function (n) { var h = { n: 0, of: n, done: false }; h.add = function () { h.n++; if (h.n >= n) h.done = true; }; return h; };
  S.foes = function (list) { var l = list.map(function (o) { return GB.Foe(o[0], { x: o[1], y: o[2], z: o[3], yaw: o[4], strength: o[5] }); }); return { l: l, clear: function () { return l.every(function (f) { return !f.alive; }); }, left: function () { return l.filter(function (f) { return f.alive; }).length; } }; };
  S.save = function (i) { var P = G.player; GB.Menu.checkpoint(i); P.risesLeft = GB.settings.difficulty === 'easy' ? 99 : GB.settings.difficulty === 'hard' ? 2 : 4; P.hp = P.hpMax; };
  S.cans = function (s) { var P = G.player, all = ['leap', 'fly', 'boost', 'punch', 'hay', 'chase', 'grab', 'clap', 'slam', 'dodge']; all.forEach(function (k) { P.can[k] = s === 'all' || (' ' + s + ' ').indexOf(' ' + k + ' ') >= 0; }); };
})();
