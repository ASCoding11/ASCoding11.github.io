/*
 * Work, done with somebody (more of TW.Kit): the same small game every time, so that it is learnt once and means more each time.
 * A ring closes round a key; press as it closes. Rowing, hauling a net, a rope, the smithy, all of it is "not hard, together".
 *
 *   j = K.beat({ every: seconds, win: seconds, act: 'fire', text, n: how many good ones, tick(k), good(i, off), bad(why, i), lead(i) })
 *   yield j.until()          · j.good, j.miss, j.stop(), j.every can change while it goes
 *   K.castNet(from, dir, o)  a thrown net: it opens, comes down, and holds whoever is under it. o.over: metres it passes over things for
 *   K.carry({ mesh, y, slow, breath, down(), up() })   something heavy between people: walk, and set it down before the arms give out
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, G = TW.G, W = TW.W, F = TW.FX, V3 = T.Vector3, K = TW.Kit, v0 = new V3(), v1 = new V3(), A = function (n, p, o) { if (!TW.Audio) return; if (p) TW.Audio.at(n, p, o); else TW.Audio.play(n, o); };

  // ------------------------------------------------------------------ one beat after another
  K.beat = function (o) {
    o = Object.assign({ every: 1.6, win: .26, act: 'fire', n: 8, rest: 0 }, o); var j = { t: -(o.first || .8), i: 0, good: 0, miss: 0, row: 0, on: true, every: o.every, o: o }, hit = false, led = false;
    // easy and touch get a wider ring
    j.win = function () { return o.win * (TW.diff().acc < 1 ? 1.35 : 1) * (TW.In.dev === 'touch' || TW.touch ? 1.2 : 1); };
    j.stop = function () { j.on = false; TW.Hud.press(null); if (L === j) L = null; };
    j.step = function (dt) {
      if (!j.on || G.cine && !o.cine) return; j.t += dt; var e = j.every, w = j.win(); if (!led && j.t > e * .5 && o.lead) { led = true; o.lead(j.i); } if (o.tick) o.tick(M.clamp(j.t / e, 0, 1.3), dt, j);
      TW.Hud.press(o.act, o.text, M.clamp(j.t / e, 0, 1)); TW.Hud.pressWin = j.t > e - w;
      if (TW.In.pressed(o.act)) { var off = j.t - e; if (Math.abs(off) <= w && !hit) { j.good++; j.row++; if (o.good) o.good(j.good, off / w, j); TW.haptic('tick'); next(); } else if (j.t > e * .15) { j.miss++; j.row = 0; if (o.bad) o.bad(off < 0 ? 'early' : 'late', j.miss, j); next(-.25); } }
      else if (j.t > e + w) { j.miss++; j.row = 0; if (o.bad) o.bad('late', j.miss, j); next(-.1); }
      if (j.good >= o.n) j.stop();
    };
    function next(k) { j.t = -(o.rest || 0) + (k || 0) * j.every; j.i++; hit = led = false; }
    j.until = function () { return function () { return !j.on; }; }; L = j; return j;
  };
  var L = null; K.job = function () { return L; }; K.carrying = function () { return carry; };

  // ------------------------------------------------------------------ one thing or the other, and not all day to think about it
  // var n = yield* K.choose('Look down', 'Stare', { sec: 5, or: 1, subs: ['a line under each', '...'] })      left mouse the first, right mouse the second; on a phone, tap. or: what happens if nobody answers
  var box = null, pick = null; K.choice = null;
  function boxed() { if (box) return box; box = document.createElement('div'); box.id = 'choice'; box.setAttribute('data-no-ad-refresh', ''); for (var i = 0; i < 2; i++) (function (i) { var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<kbd></kbd><span></span>'; b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); pick = i; }); box.appendChild(b); })(i); box.appendChild(document.createElement('i')); (document.getElementById('hud') || document.body).appendChild(box); return box; }
  K.choose = function* (a, b, o) {
    o = Object.assign({ sec: 6, or: 1 }, o); var e = boxed(), t = 0, P = G.player, fz = P.frozen; pick = null; [a, b].forEach(function (s, i) { e.children[i].children[0].textContent = TW.Hud.key(i ? 'aim' : 'fire'); var w = e.children[i].children[1]; w.textContent = TW.T(s); if (o.subs) { var m = document.createElement('small'); m.textContent = TW.T(o.subs[i]); w.appendChild(m); } e.children[i].className = ''; }); e.classList.toggle('two', !!o.subs); e.classList.add('on'); P.frozen = true; K.choice = { a: a, b: b, pick: function (i) { pick = i; } }; if (TW.Audio) TW.Audio.play('uiTick');
    yield function (dt) { t += dt || 1 / 60; if (TW.In.pressed('fire')) pick = 0; else if (TW.In.pressed('aim')) pick = 1; if (t > o.sec || G.skipping) pick = pick == null ? o.or : pick; e.children[2].style.transform = 'scaleX(' + Math.max(0, 1 - t / o.sec) + ')'; return pick != null; };
    var n = pick; pick = null; K.choice = null; e.children[n].className = 'got'; TW.haptic('tick'); if (TW.Audio) TW.Audio.play('uiOk'); yield .32; e.classList.remove('on'); P.frozen = fz; return n;
  };
  TW.on('begin', function () { if (box) box.classList.remove('on'); K.choice = null; });

  // ------------------------------------------------------------------ the net
  var netG = null, netM = null, nets = [];
  function netMesh() {
    if (!netG) { var n = 24, r = 11, p = [], ix = []; for (var i = 0; i <= r; i++) for (var a = 0; a < n; a++) p.push(Math.cos(a / n * 6.2832) * i / r, 0, Math.sin(a / n * 6.2832) * i / r); for (i = 0; i < r; i++) for (a = 0; a < n; a++) { var q = i * n + a, s = i * n + (a + 1) % n; ix.push(q, q + n, q, s); } for (a = 0; a < n; a++) ix.push(r * n + a, r * n + (a + 1) % n); netG = new T.BufferGeometry(); netG.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); netG.setIndex(ix); netG.userData.keep = true; netM = new T.LineBasicMaterial({ color: TW.col('#c8b58c'), transparent: true, opacity: .72 }); netM.userData.keep = true; }
    var m = new T.LineSegments(netG.clone(), netM); m.frustumCulled = false; return m;
  }
  K.castNet = function (from, dir, o) {
    from = from.clone(); o = Object.assign({ R: 2.6, speed: 14, hold: 5.5 }, o); var m = netMesh(), b = m.geometry.attributes.position, rest = b.array.slice(), n = { m: m, t: 0, p: from.clone(), v: dir.clone().multiplyScalar(o.speed), down: false, got: [] }; n.v.y += 4.4; TW.R.scene.add(m); nets.push(n); A('whooshB', from, { rate: .8 });
    n.step = function (dt) {
      n.t += dt; if (!n.down) { n.v.y -= 15 * dt; n.p.addScaledVector(n.v, dt); var g = Math.hypot(n.p.x - from.x, n.p.z - from.z) < (o.over || 0) ? W.terrainH(n.p.x, n.p.z) : W.floor(n.p.x, n.p.y + .5, n.p.z, {}).y; if (n.p.y < g + .25) { n.p.y = g + .05; n.down = true; n.dt = 0; land(); } } else n.dt += dt;
      var k = M.smooth(M.sat(n.t / .5)) * o.R, i, x, z, r, y; for (i = 0; i < b.count; i++) { x = rest[i * 3]; z = rest[i * 3 + 2]; r = Math.hypot(x, z); x = n.p.x + x * k; z = n.p.z + z * k; var an = Math.atan2(rest[i * 3 + 2], rest[i * 3]); y = n.down ? 0 : n.p.y - r * r * (.45 + .22 * Math.sin(n.t * 9 + an * 3)) + .1 * Math.sin(an * 5 + n.t * 7) * r; if (n.down) { y = W.terrainH(x, z); y = Math.max(y, n.p.y - .4) + .06; for (var q = 0; q < n.got.length; q++) { var f = n.got[q], e = Math.hypot(f.pos.x - x, f.pos.z - z); if (e < 1.1) y = Math.max(y, f.pos.y + 1.5 * (1 - e * e / 1.21) * Math.max(.45, 1)); } } b.setXYZ(i, x, y, z); } b.needsUpdate = true;
      if (n.down && n.dt > (n.got.length ? o.hold : 1.4)) { n.dead = true; }
    };
    function land() { A('ropeNet', n.p); F.puff(n.p.x, n.p.y, n.p.z, 4, { s0: .3, s1: 1.4, a: .3 }); G.foes.forEach(function (f) { if (!f.alive || f.ghost || f.big > 1.3 || n.got.length > 2) return; if (Math.hypot(f.pos.x - n.p.x, f.pos.z - n.p.z) < o.R && Math.abs(f.pos.y - n.p.y) < 1.8) { n.got.push(f); f.stag = o.hold; f.netT = o.hold; f.att = null; f.stop(); K.pose(f, 'kneel', .8, 7); f.spd = 0; } }); if (o.on) o.on(n.got, n.p); TW.emit('netted', n.got.length, n.p); }
    return n;
  };
  TW.on('drawn', function () { for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (f.netT > 0 && f.stag <= 0) { f.netT = 0; K.poseOff(f, 5); } } });

  // ------------------------------------------------------------------ something heavy
  K.carry = function (o) {
    o = Object.assign({ y: 1.95, slow: 1.35, breath: 9 }, o); var c = { up: false, k: 0, b: 1, at: new V3(), yaw: 0, stops: 0, o: o, done: false }; carry = c;
    c.lift = function () { var P = G.player; c.up = true; P.slow = o.slow; P.pose = 'lift'; P.poseUpper = false; P.camMode = 'carry'; P.can.jump = P.can.dodge = P.can.run = false; TW.Cam.lid = function () { return P.pos.y + 1.55; }; A('haul', P.pos); if (o.onUp) o.onUp(); };
    c.set = function (drop) { var P = G.player; c.up = false; c.stops++; TW.Cam.lid = null; P.slow = drop ? 1 : 2.2; P.pose = null; A(drop ? 'woodCrash' : 'thud', c.at); if (drop) { TW.Cam.shake(.25); F.puff(c.at.x, W.terrainH(c.at.x, c.at.z), c.at.z, 8, { s1: 1.6 }); } if (o.onDown) o.onDown(drop); };
    c.end = function () { var P = G.player; c.up = false; c.done = true; carry = null; TW.Cam.lid = null; P.slow = 0; P.pose = null; P.camMode = null; P.can.jump = P.can.dodge = P.can.run = true; TW.Hud.gauge(null); };
    c.step = function (dt) {
      var P = G.player; if (c.up) { c.b -= dt / o.breath * (P.spd > .3 ? 1 : .55); if (c.b <= 0) { c.b = .12; c.set(true); } } else c.b = Math.min(1, c.b + dt / 2.6); TW.Hud.gauge({ label: 'Breath', k: c.b, warn: .3 }); c.k = M.approach(c.k, c.up ? 1 : 0, dt / (c.up ? .7 : .4), 1);
      if (c.up) { c.at.x = M.damp(c.at.x, P.pos.x - Math.sin(P.yaw) * o.back, 9, dt); c.at.z = M.damp(c.at.z, P.pos.z - Math.cos(P.yaw) * o.back, 9, dt); c.yaw = M.dampAngle(c.yaw, P.yaw, 5, dt); }
      var g = W.terrainH(c.at.x, c.at.z), m = o.mesh; m.position.set(c.at.x, M.lerp(g - .06, Math.max(g, P.pos.y) + o.y + .04 * Math.sin(G.time * 7) * M.sat(P.spd), M.smooth(c.k)), c.at.z); m.rotation.set(0, c.yaw, .03 * Math.sin(G.time * 5) * c.k);
      if (!c.up && !G.cine && !P.frozen && TW.In.pressed('use') && Math.hypot(P.pos.x - c.at.x, P.pos.z - c.at.z) < 4.2 && c.b > .25) { c.lift(); } else if (c.up && TW.In.pressed('use')) c.set(false);
      if (!c.up && !G.cine) TW.Hud.press('use', 'Lift', 0); else TW.Hud.press(null);
    };
    return c;
  }; var carry = null;

  var steps = []; K.onStep = function (f) { steps.push(f); };   // f(dt) every step until the level is left
  K.jobs = function (dt) { for (var q = 0; q < steps.length; q++) steps[q](dt); if (L) L.step(dt); if (carry) carry.step(dt); for (var i = nets.length - 1; i >= 0; i--) { nets[i].step(dt); if (nets[i].dead) { var m = nets[i].m; if (m.parent) m.parent.remove(m); m.geometry.dispose(); nets.splice(i, 1); } } };
  var r0 = K.reset; K.reset = function () { r0(); steps.length = 0; if (L) L.stop(); L = carry = null; nets.forEach(function (n) { if (n.m.parent) n.m.parent.remove(n.m); }); nets.length = 0; };

  // ------------------------------------------------------------------ a boat with people in it, on the real waves
  K.float = function (g, o) { // g: the group · o: { x, z, yaw, sink }. Call step(dt); seat(i) gives a place in it
    var b = { g: g, x: o.x, z: o.z, yaw: o.yaw || 0, sink: o.sink || .28, v: 0, turn: 0, roll: 0, lean: 0, n: new V3() }, e = new T.Euler(0, 0, 0, 'YXZ');
    b.step = function (dt) { b.x += Math.sin(b.yaw) * b.v * dt; b.z += Math.cos(b.yaw) * b.v * dt; b.yaw += b.turn * dt; var s = Math.sin(b.yaw), c = Math.cos(b.yaw), L_ = o.len || 2.2, B_ = .8, H = TW.Water.height, f = H(b.x + s * L_, b.z + c * L_), k = H(b.x - s * L_, b.z - c * L_), l = H(b.x + c * B_, b.z - s * B_), r = H(b.x - c * B_, b.z + s * B_); g.position.set(b.x, M.damp(g.position.y, (f + k + l + r) / 4 - b.sink, 6, dt), b.z); b.pitch = M.damp(b.pitch || 0, Math.atan2(k - f, L_ * 2) * .8, 5, dt); b.roll = M.damp(b.roll, Math.atan2(l - r, B_ * 2) * .5 + b.lean, 5, dt); g.rotation.copy(e.set(b.pitch, b.yaw, b.roll)); g.updateMatrixWorld(true); };
    b.at = function (x, y, z, out) { return (out || new V3()).set(x, y, z).applyMatrix4(g.matrixWorld); }; b.step(0); return b;
  };
})();
