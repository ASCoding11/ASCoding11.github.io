/*
 * Chapters 1 and 2, both in the mine Wheal Sorrow (assets/world/mine.*, made by tools/world/mine.py).
 *   1  Kit on foot: talk down the pipe, steal four parts past the guards, build the Kettle by hand, light the boiler.
 *   2  The Kettle: out through the gate, free the others, hold the lift, the Hermit, then up the shaft on one boiler of steam.
 * Each chapter is one script (SR.run) with save points; `cp` says which to begin from.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, W = SR.W, F = SR.FX, Cam = SR.Cam, V3 = T.Vector3, Lv = SR.Levels = SR.Levels || {}, PI = Math.PI, HPI = PI / 2, R = SR.R;
  var say = function (id, o) { return SR.say(id, o); }, snd = function (n, o) { if (SR.Audio) SR.Audio.play(n, o); }, at = function (n, p, o) { if (SR.Audio) SR.Audio.at(n, p, o); }, vec = function (x, y, z) { return new V3(x, y, z); };

  // ---------------------------------------------------------------- what both chapters share
  function ember(x, y, z, out, far) { F.p({ x: x, y: y, z: z, vx: M.rnd(-.5, .5), vy: M.rnd(.4, 2), vz: M.rnd(out, far), life: M.rnd(.5, 1.3), s0: .016, s1: .006, r: 6, g: 1.9, b: .35, a: 1, tile: F.TILE.EMBER, mode: 1, stretch: .035, wind: 0 }); }   // a spark with a short tail
  function mine(o) {
    // A fire of the mine: the smith's hearth burns in the open, a boiler's shows red behind its two doors. Each has a light that breathes, and spits a spark now and then
    function fire(p) {
      var q = p.z < 0, f = { p: q ? vec(p.x + .02, .90, p.z - .04) : vec(p.x, 1.35, p.z - .62), hearth: q, k: 1, s: SR.Audio && SR.Audio.loopAt('fire', p, .8), l: F.hold({ pos: q ? vec(p.x, 1.30, p.z + .30) : vec(p.x, 1.4, p.z + .1), k: 0, col: [1, .40, .09], r: q ? 6.5 : 8 }) };
      f.h = (q ? [0] : [-.55, .55]).map(function (x) { return F.halo({ pos: vec(f.p.x + x, f.p.y + .04, f.p.z), s: q ? .72 : .40, col: [3.4, 1.0, .16], k: q ? .13 : .26, far: .01, max: 1.6, flick: .35 }); }); L.fires.push(f);
    }
    function burn(c, dt) {
      L.fires.forEach(function (f, i) {
        if (f.p.distanceTo(c) > 26) { f.l.k = 0; return; } f.l.k = f.k * (f.hearth ? 1.1 : .8) * (.55 + .75 * M.noise2(G.time * 5.5 + i * 9, i)); if (f.hearth) L.flame.set(0, f.k);
        if (Math.random() < dt * (f.hearth ? 7 * f.k * f.k : 2)) ember(f.p.x + (f.hearth ? M.rnd(-.18, .18) : M.pick([-.55, .55]) + M.rnd(-.1, .1)), f.p.y, f.p.z + M.rnd(-.12, .12), f.hearth ? -.2 : .2, f.hearth ? .3 : .9);
      });
    }
    // A lamp on a cord just inside the workshop's gate, so whoever comes in has it behind them. It swings: when the gate is struck, when the whistle goes, when somebody is thrown past it, when the Kettle brushes by
    function cord(x, z) {
      var top = W.ceiling(x, z), len = Math.max(.35, top - 2.40), g = new T.Group(), lit = SR.Build.lit, iron = lit(new T.MeshStandardMaterial({ color: SR.col(0x24372f), roughness: .5, metalness: .3 })), hot = lit(new T.MeshStandardMaterial({ color: SR.col(0xcabfa4), roughness: .7, emissive: new T.Color(1, .60, .26) })), glass = lit(new T.MeshStandardMaterial({ color: SR.col(0xfff0d0), emissive: new T.Color(1, .74, .38) }));
      var out = [[.018, .13], [.034, .12], [.05, .085], [.135, .02], [.17, -.02]].map(function (q) { return new T.Vector2(q[0], q[1]); }), add = function (geo, m, y) { var e = new T.Mesh(geo, m); e.position.y = y - len; g.add(e); return e; };
      add(new T.LatheGeometry(out.slice().reverse(), 16), iron, 0); add(new T.LatheGeometry(out.map(function (v) { return new T.Vector2(v.x * .96, v.y - .004); }), 16), hot, 0); add(new T.SphereGeometry(.034, 8, 6), glass, .015); add(new T.CylinderGeometry(.007, .007, len - .1, 5), iron, len / 2 + .07);
      g.position.set(x, top, z); L.root.add(g); var s = { g: g, len: len, ax: 0, az: 0, vx: 0, vz: 0, k: .45, hot: hot, glass: glass, p: vec(x, 2.4, z) }; s.l = F.hold({ pos: s.p, k: 0, col: [1, .66, .32], r: 7.5 }); s.h = F.halo({ pos: s.p, s: .36, col: [2.5, 1.7, .8], k: .6, far: .01, max: 1.4, flick: .04 });
      s.kick = function (dx, dz) { s.vx += dx; s.vz += dz; }; return s;
    }
    function swing(s, c, dt) {
      s.g.visible = s.p.distanceTo(c) < 28; if (!s.g.visible) { s.l.k = s.h.k = 0; return; } var w = 9.8 / (s.len + .1), P = G.player, n = Math.min(3, Math.ceil(dt * 60)) || 0, h = n ? dt / n : 0, x, z, d;
      for (; n > 0; n--) {
        s.vx += (-w * Math.sin(s.ax) - .34 * s.vx) * h; s.vz += (-w * Math.sin(s.az) - .34 * s.vz) * h; s.ax = M.clamp(s.ax + s.vx * h, -1.1, 1.1); s.az = M.clamp(s.az + s.vz * h, -1.1, 1.1);
        if (P && P.kind === 'kettle' && !P.dead) { x = s.g.position.x + Math.sin(s.ax) * s.len - P.pos.x; z = s.g.position.z + Math.sin(s.az) * s.len - P.pos.z; d = Math.hypot(x, z) || 1; if (d < .42) { s.vx += x / d * (.42 - d) * 60 * h * 4; s.vz += z / d * (.42 - d) * 60 * h * 4; } }
      }
      s.g.rotation.set(-s.az, 0, s.ax); s.p.set(s.g.position.x + Math.sin(s.ax) * s.len, s.g.position.y - s.len * Math.cos(s.ax) * Math.cos(s.az) - .03, s.g.position.z + Math.sin(s.az) * s.len);
      var k = s.k * SR.R.vol.uVolK.value * (.96 + .08 * M.noise2(G.time * 9, 3)); s.l.k = 1.5 * k; s.h.k = .6 * Math.min(1, k + .15); s.hot.emissiveIntensity = 1.1 * k; s.glass.emissiveIntensity = 9 * k;
    }
    // The storm engine's coil has burnt out, but it still holds a charge, and every few seconds a little of it jumps from cap to cap
    function crack(c, dt) {
      var s = L.spots.coil; if (!s || !(dt > 0)) return; L.spark = (L.spark == null ? 3 : L.spark) - dt; if (L.spark > 0) return; L.spark = Math.random() < .3 ? .16 : M.rnd(4.5, 9); if (Math.hypot(s[0] - c.x, s[2] - c.z) > 15) return;
      var i = Math.random() < .5 ? -1 : 0, at = function (j) { return vec(s[0] + Math.sin(s[3]) * j * .42, 2.09, s[2] + Math.cos(s[3]) * j * .42); }, a = at(i), b = at(i + 1); F.bolt(a, b, { w: .016, life: M.rnd(.10, .22), jag: .26, flick: .03, lev: 3, k: .9, bend: .5 });
      if (SR.settings.flashes) F.light(a.lerp(b, .5), 2.4, .20, [.42, .62, 1], 7); else a.lerp(b, .5); F.sparks(a.x, a.y, a.z, 0, 1, 0, 3, { col: [1.2, 1.9, 3.2], speed: 1.6, size: .02, life: .5 }); if (SR.Audio) SR.Audio.at('zapWall', a, { vol: .16, rate: M.rnd(1.4, 1.8) });
    }
    var L = Object.assign({ place: 'mine', atmos: 'mine', water: null, storm: false, bounds: { x0: -30, z0: -36, x1: 48, z1: 82 }, solid: {}, fires: [], drips: 0,
      assets: function (p) { return SR.Mat.level('mine', p).then(function (l) { L.lv = l; L.spots = l.data.spots; L.dyn = l.dyn; }); },
      build: function () { SR.Mat.use(L.lv); if (SR.Audio) SR.Audio.space('cave');
        // things that move or break have boxes of their own
        L.solid.gate = W.addBox({ x: 1.75, z: 2, y0: 0, y1: 2.75, hx: .12, hz: 1.8, mat: 'metal', see: true }); L.solid.cell = W.addBox({ x: 27.77, z: -22.5, y0: 0, y1: 2.85, hx: .12, hz: 1.9, mat: 'metal', see: true }); L.solid.iron = W.addBox({ x: 10, z: 37, y0: 0, y1: 3.3, hx: 1.68, hz: .14, mat: 'metal' }); L.solid.boards = W.addBox({ x: -7.9, z: -4, y0: 0, y1: 2, hx: 1.1, hz: .08, mat: 'wood' }); L.solid.boardsN = W.addBox({ x: -14.3, z: 9.7, y0: 0, y1: 2, hx: 1.1, hz: .08, mat: 'wood' }); L.solid.boardsE = W.addBox({ x: -.3, z: -4.1, y0: 0, y1: 2, hx: 1.1, hz: .08, mat: 'wood' });
        L.open = o.open || []; ['gate', 'cell', 'iron'].forEach(function (k) { if (L.open.indexOf(k) >= 0) L.solid[k].off = true; }); var was = ['gate', 'cell', 'iron'].map(function (k) { var b = L.solid[k], w = b.off; b.off = true; return w; }); W.buildNav(.5); dry(L); W.navWarm(1e4); ['gate', 'cell', 'iron'].forEach(function (k, i) { L.solid[k].off = was[i]; });
        L.lv.data.lamps.forEach(function (l) { var p = vec(l.p[0], l.p[1], l.p[2]); if (l.show) F.halo({ pos: p, s: .5, col: l.col.map(function (c) { return c * 2.4; }), k: .7, far: .01, max: 2, flick: .04 }); if (l.fire) fire(p); });
        var hs = L.fires.filter(function (f) { return f.hearth; }); if (hs.length) { L.flame = SR.Flame(hs.map(function (f) { return { p: f.p, r: .20, h: .36, n: 10 }; })); L.root.add(L.flame.mesh); }
        L.cord = cord(-.35, 2.1); L.pool(); if (SR.Audio) { L.amb = SR.Audio.loop('mineAir', { bus: 'amb' }); L.amb.set(.75); SR.Audio.loopAt('pump', vec(36, 1, -3), .9); } if (o.make) o.make(L); },
      // the black water under the dive store
      pool: function () {
        var e = L.lv.data.extra, j, ps = []; if (!e || !e.pool) return; for (j = 0; j < 10; j++) ps.push([30.6 + 1.7 * (j >> 1), .4 + (j & 1 ? .89 : -.89)]);
        L.pond = SR.Pool({ pts: e.pool.pts, y: e.pool.y, lamps: [L.lv.data.lamps[21], L.lv.data.lamps[20]], box: [vec(30, -.03, -.45), vec(37.6, .165, 1.25)], posts: ps, top: .5, balls: [new T.Vector4(36.9, .53, -.95, .2), new T.Vector4(36.9, .53, -.05, .2), new T.Vector4(36.88, 1.77, -.5, .2)] }); L.water1 = L.pond.mesh; L.root.add(L.water1); W.deep = function (x, z, y) { return y < L.water1.position.y - .24 && x > 28.6 && Math.abs(z) < 7.6; };
      },
      begin: function () { L.on('ko', function (m) { var s = L.cord, d = m && m.pos ? Math.hypot(m.pos.x - s.p.x, m.pos.z - s.p.z) : 99; if (d < 4) s.kick(M.rnd(-.9, .9), M.rnd(-.9, .9)); }); L.on('landed', function () { var s = L.cord, P = G.player; if (P && P.pos.distanceTo(s.p) < 9) s.kick(M.rnd(-1.6, 1.6), M.rnd(-1.6, 1.6)); }); L.on('drawn', function () { var sl = F.spot; SR.Mat.see(L.lv, SR.R.camera.position, sl && sl.castShadow && sl.intensity > 0 ? sl.position : null, SR.Cam.cine ? null : SR.Cam.out); }); o.begin(L); }, step: function (dt) { if (o.step) o.step(L, dt); }, end: function () { (L.off || []).forEach(function (f) { f(); }); SR.Guard.calm = false; if (SR.Build.cur) SR.Build.stop(); SR.Hud.over = SR.Hud.extra = null; R1(1); if (o.end) o.end(L); },
      draw: function (dt, real) {
        var c = SR.R.camera.position; burn(c, dt); crack(c, dt); swing(L.cord, c, dt);
        // water finds its way down through any mine
        L.drips -= dt; if (L.drips <= 0 && G.player) { L.drips = M.rnd(.15, .6); var x = G.player.pos.x + M.rnd(-7, 7), z = G.player.pos.z + M.rnd(-7, 7); if (W.caveD(x, z) > .3) { var y = W.ceiling(x, z); L.dl = L.dl || []; if (L.dl.length < 8 && y < 12) { var gy = W.ground(x, z, 9, 0).y, w1 = L.pond && L.pond.holds(x, z) && gy < L.water1.position.y; L.dl.push({ x: x, y: y, z: z, v: 0, g: w1 ? L.water1.position.y : gy, w: w1 }); } } }
        (L.dl || []).forEach(function (d) { d.v += 9.8 * dt; d.y -= d.v * dt; F.line(P0.set(d.x, d.y, d.z), P1.set(d.x, d.y + Math.min(.3, d.v * .03), d.z), .006, [.5, .55, .6], .5, 0); if (d.y < d.g) { d.dead = 1; if (d.w) L.pond.drop(d.x, d.z, .8); else F.p({ x: d.x, y: d.g + .02, z: d.z, vx: 0, vy: 0, vz: 0, life: .3, s0: .02, s1: .16, r: .5, g: .55, b: .6, a: .5, tile: F.TILE.RIPPLE, look: 1 }); if (Math.random() < .35) at('drip', P0.set(d.x, d.g, d.z), { vol: .5, rate: M.rnd(.85, 1.2) }); } }); if (L.dl) L.dl = L.dl.filter(function (d) { return !d.dead; }); if (o.draw) o.draw(L, dt, real);
      } }, o.level); L.on = function (n, f) { (L.off = L.off || []).push(SR.on(n, f)); }; return L;
  }
  var P0 = new V3(), P1 = new V3(), P2 = new V3();
  // nobody walks through the pool: it is taken off the walkers' map (the plank over it stays)
  function dry(L) { var e = L.lv.data.extra, q = e && e.pool, N = W.nav; if (!q) return; for (var i = 0; i < N.ok.length; i++) { if (!N.ok[i] || N.h[i] > q.y - .1) continue; var x = N.x0 + (i % N.nx + .5) * N.cell, z = N.z0 + (Math.floor(i / N.nx) + .5) * N.cell, a = false; for (var j = 0, k = q.pts.length - 1; j < q.pts.length; k = j++) { var A = q.pts[j], B = q.pts[k]; if (A[1] > z !== B[1] > z && x < (B[0] - A[0]) * (z - A[1]) / (B[1] - A[1]) + A[0]) a = !a; } if (a) N.ok[i] = 0; } }
  function away(m) { if (m && !m.gone) { m.dispose(); m.gone = true; } }
  function R1(k) { if (SR.R.vol) SR.R.vol.uVolK.value = k; }                                      // how bright the mine's lamps are, all of them
  function spot(L, n, up) { var s = L.spots[n]; return vec(s[0], s[1] + (up || 0), s[2]); }
  // a thing slides, turns or falls to where it is going over some seconds
  function tween(sec, f, ease) { var t = 0, e = ease || M.smooth, h = { done: false }, s = SR.run(function* () { while (t < sec) { var dt = yield function (d) { t += d; f(e(Math.min(1, t / sec))); return t >= sec; }; } h.done = true; }, 'tween'); h.end = function () { if (h.done) return; s.stop(); h.done = true; f(e(1)); }; if (SR.scene) SR.scene.tw.push(h); return h; }
  // cinematic help: cut or glide to a view, black bars, nobody in control
  function cine(on) { if (on && G.player && G.player.dead && G.player.kind === 'bird') { G.player.revive(); SR.fade(0, .2); } G.cine = !!on; SR.Hud.bars(!!on); G.noPause = false; if (!on) Cam.cine = null; }
  function shot(p, a, fov, o) { Cam.cine = Object.assign({ pos: p, at: a, fov: fov || 40, cut: true, cutOut: true }, o); }
  function drift(p0, p1, a0, a1, sec, fov) { var t0 = G.time, p = new V3(), a = new V3(), k = function () { return M.smooth((G.time - t0) / sec); }; shot(function () { return p.lerpVectors(p0, p1, k()); }, function () { return a.lerpVectors(a0, a1, k()); }, fov); }
  // an arm stretched out at something (a place, or a function that gives one) for so many seconds: up, held, down again
  function point(m, to, sec, side) {
    side = side || 'l'; var a = m.a || m.actor, H = a.handAt, own = !H, t = 0, d = new V3(), s = new V3(), q = new T.Quaternion(), down = new V3(); if (own) H = a.handAt = { l: { p: new V3(), w: 0, pole: null, q: null }, r: { p: new V3(), w: 0, pole: null, q: null } };
    var h = H[side]; return SR.run(function* () { yield function (dt) { t += dt; if (a.handAt !== H) return true; a.bones['upperarm_' + side].getWorldPosition(s); d.copy(typeof to === 'function' ? to() : to).sub(s).normalize(); h.p.copy(s).addScaledVector(d, .54 * (a.sc || 1)); h.p.y += Math.sin(t * 2.3) * .006; down.set(0, -1, 0).addScaledVector(d, d.y); h.q = SR.Chars.handQ(m.kind, side, d, down, q); h.w = M.smooth(t / .32) * M.smooth((sec - t) / .4); a.points = { side: side, w: h.w }; return t >= sec; }; h.w = 0; h.q = null; a.points = null; if (own && a.handAt === H) a.handAt = null; }, 'tween');
  }
  function head(m, up) { return function () { var h = (m.a || m.actor).bones.head || (m.a || m.actor).bones.Head; return h.getWorldPosition(P2).setY(P2.y + (up == null ? .06 : up)); }; }
  // Somebody's face while they speak, from in front, a little to one side of whoever they are looking at, the eye coming slowly nearer. m: a man, or the player.
  // o.ride: on a deck, or in the air: how much of the way they go up and down the camera goes with them (.8: a fifth of it is seen); o.to: whom they look at (a man, a point; without it: the way they stand); side: how far round from there, in radians (+: they look to the left of the picture);
  // d: how far off; fov; h: the eye above theirs; up: where the face sits; push: how much of the way it comes nearer in sec. With a wall in the way it films from the other side, or from closer
  function face(m, o) {
    o = o || {}; var b = (m.a || m.actor), c = SR.Chars.headOf(m, new V3()), t = o.to ? SR.Chars.headOf(o.to, new V3()) : null, y = t ? Math.atan2(t.x - c.x, t.z - c.z) : b.root.rotation.y, sd = o.side == null ? .45 : o.side, d = o.d || 1.75, fov = o.fov || 30, t0 = G.time, a = y + sd, at = new V3(), q = new V3(), e = new V3(), w = new V3(), last = t0, rt = b.root.position, r0 = rt.clone(), ride = o.ride || 0;
    var free = function (a) { var h = W.ray(c.x, c.y, c.z, Math.sin(a), 0, Math.cos(a), d + .15); return h ? h.t - .15 : d; }, f = free(a); if (f < d) { var g = free(y - sd); if (g > f + .2) { sd = -sd; a = y + sd; f = g; } if (f < d) { f = Math.max(.7, f); fov = Math.min(56, 2 * Math.atan(Math.tan(fov * PI / 360) * d / f) * 180 / PI); d = f; } }
    var off = (o.off == null ? .10 : o.off) * d * (sd < 0 ? -1 : 1), rx = Math.cos(a) * off, rz = -Math.sin(a) * off, up = o.up == null ? -.05 : o.up, aim = function (v) { var k = Math.min(1, R.camera.aspect); SR.Chars.headOf(m, v); return v.set(v.x - rx * k, v.y + up, v.z - rz * k).sub(rt).add(r0); }; aim(at);
    shot(function () { var k = d * (1 - (o.push == null ? .09 : o.push) * M.smooth(Math.min(1, (G.time - t0) / (o.sec || 4.5)))); return q.set(c.x + Math.sin(a) * k, c.y + (o.h == null ? .02 : o.h), c.z + Math.cos(a) * k).addScaledVector(rt, ride).addScaledVector(r0, -ride); }, function () { var n = G.time; at.lerp(aim(e), 1 - Math.exp(-5 * Math.max(0, n - last))); last = n; return w.copy(at).add(rt).sub(r0); }, fov);
  }
  // over a's shoulder at b, who has the word (side 1: past the right shoulder); far: how far behind a
  function over(a, b, o) {
    o = o || {}; var p = SR.Chars.headOf(a, new V3()), c = SR.Chars.headOf(b, new V3()), y = Math.atan2(c.x - p.x, c.z - p.z), s = o.side || 1, k = o.far || .95, w = (o.wide || .42) * s, fx = Math.sin(y), fz = Math.cos(y), p0 = vec(p.x - fx * k - fz * w, p.y + (o.h == null ? .10 : o.h), p.z - fz * k + fx * w), p1 = p0.clone().add(vec(fx * .22, 0, fz * .22)), at = c.clone().add(vec(fz * .10 * s, -.10 + (o.up || 0), -fx * .10 * s)); drift(p0, p1, at, at, o.sec || 5, o.fov || 36);
  }
  // both of them, from the side, o.d off (side 1 or -1: which)
  function pair(a, b, o) {
    o = o || {}; var p = SR.Chars.headOf(a, new V3()), c = SR.Chars.headOf(b, new V3()), dx = c.x - p.x, dz = c.z - p.z, L = Math.hypot(dx, dz) || 1, s = o.side || 1, d = o.d || Math.max(1.9, L * 1.15 + .9), mx = (p.x + c.x) / 2, my = Math.min(p.y, c.y) - (o.low == null ? .16 : o.low), mz = (p.z + c.z) / 2, nx = -dz / L * s, nz = dx / L * s, sl = (o.slide == null ? .22 : o.slide), at = vec(mx, my, mz);
    drift(vec(mx + nx * d - dx / L * sl, my + (o.h == null ? .12 : o.h), mz + nz * d - dz / L * sl), vec(mx + nx * d * .94 + dx / L * sl, my + (o.h == null ? .12 : o.h), mz + nz * d * .94 + dz / L * sl), at, at, o.sec || 6, o.fov || 36);
  }
  Lv.tools = { tween: tween, cine: cine, shot: shot, drift: drift, head: head, spot: spot, face: face, over: over, pair: pair, point: point };
  // A scene can be skipped by one press of jump or Enter (or the Skip button): a new press, and half a second into it at the earliest (a second on a phone,
  // where the button comes up under a thumb that may still be fighting): open says that it can be. What it was about is then said on a slide, if it was about anything (gist: its name in SR.GIST, js/lines.js; the slide is SR.slide in js/story.js).
  // SR.scene tells the display that there is one. What was already seen from this save point is not played again after a failure, and has no slide either
  function* scene(gen, gist) { var N = SR.Menu, L_ = G.level, seen = N.seen = N.seen || {}; if (L_.scCp !== N.cp) { L_.scCp = N.cp; L_.scN = 0; } var key = N.id + '.' + N.cp + '.' + L_.scN++; cine(true); var it = gen(), old = !!(N.tried && seen[key]), skip = old, me = SR.scene = { at: SR.In.clock, open: false, tw: [] }; SR.Hud.tip(null); var n = it.next(), w = n.value, ask = function () { if (me.open && (SR.In.pressed('ok') || SR.In.pressed('jump'))) skip = true; me.open = SR.In.clock - me.at > (SR.touch ? 1 : .5); }; while (!n.done) { if (typeof w === 'number') { var c = w; yield function (dt) { c -= dt; ask(); return c <= 0 || skip; }; } else yield function (dt) { ask(); return skip || (typeof w === 'function' ? w(dt) : !w || w.done !== false); }; if (skip) { me.tw.forEach(function (h) { h.end(); }); SR.hush(); SR.Hud.uncard(); if (gen.skip) gen.skip(); break; } n = it.next(); w = n.value; } if (skip && it.return) it.return(); if (skip) SR.fade(0, .25); if (SR.scene === me) SR.scene = null; seen[key] = 1; if (skip && !old && gist) yield SR.slide(gist); cine(false); var pl = G.player; if (pl && pl.actor) { pl.watch = null; pl.gab = false; if (pl.pose === 'ease') pl.pose = null; pl.actor.setIdle(null); if (pl.actor.face) { pl.actor.face.mood = pl.actor.face.look = null; pl.actor.face.k = 1; } } return skip; }
  Lv.scene = scene;

  // ================================================================== 1  WHEAL SORROW
  // at: where Kit stands for it; hold: how it sits in both arms (foot.js, carryPose); back: it goes on Kit's back instead, and the hands stay free
  var PARTS = {
    plate:  { dyn: 'plateA', spot: 'plate', goal: 'Take a boiler plate from the boiler house', label: 'Take the boiler plate', hold: { at: [0, -.33, .27], l: [.50, .06, -.06, -.45, 0, .9, -1, 0, -.35], r: [-.50, -.02, -.06, .45, 0, .9, 1, 0, -.35], fist: .5 }, got: 'c1_22' },
    winch:  { dyn: 'winchA', spot: 'winch', goal: 'Take the winch from the winding room', label: 'Take the winch', hold: { at: [0, -.16, .38], l: [.22, -.25, -.17, -.25, .1, .95, 0, 1, 0], r: [-.22, -.25, -.17, .25, .1, .95, 0, 1, 0], fist: .25 }, got: 'c1_42' },
    helmet: { dyn: 'helmetA', spot: 'helmet', goal: 'Take the diving helmet from the dive store', label: 'Take the diving helmet', back: [0, 1.235, -.29], got: 'c1_51' },
    bottle: { dyn: 'bottleA', at: [27, 1, -8.0], goal: 'Take a pressure bottle from the south wall', label: 'Take the pressure bottle', hold: { at: [0, -.30, .27], roll: -.34, l: [.165, -.20, -.03, -.35, 0, .93, -.93, 0, -.35], r: [-.165, .10, -.03, .35, 0, .93, .93, 0, -.35], fist: .3, duck: .16 }, got: null } };
  // the two holes in the workshop's walls (a step inside, a step outside), and how a part lies where Kit let go of it (height, turned flat)
  var CRAWL = { plate: [[-14.3, 8.9], [-14.4, 10.7]], helmet: [[-.35, -3.1], [-.2, -5.1]] }, LIES = { plate: [.13, -HPI], winch: [.24, 0], helmet: [.03, 0], bottle: [.01, 0] }; CRAWL.winch = CRAWL.plate; CRAWL.bottle = CRAWL.helmet;
  Lv[1] = function () {
    var P, st, foreman, tender, digger, men = [], hunters = [], theft = null, busy = false, hidden = null, caughtN = 0, took = 0, slung = false, slow = 0, roar = 0, slate = null, helm = null, straps = null, plan = { k: 0, got: 0, up: false }, lamp, L = mine({ begin: begin, step: step, draw: draw, make: make, end: end, level: { people: ['kit', 'hand', 'lampman', 'stoker', 'foreman'], rigs: ['kettle', 'props'], makes: ['sheet', 'lit', 'weld'], assets: null } });
    delete L.level; L.assets = function (p) { return SR.Mat.level('mine', p).then(function (l) { L.lv = l; L.spots = l.data.spots; L.dyn = l.dyn; }); };
    function mind(m, b) { m.brain = m.o.brain = b; }   // (what goes on in his head; the label in o is what the watch goes by)
    function guard(kind, x, z, yaw, o) { var m = SR.Foes.man(kind, x, null, z, Object.assign({ yaw: yaw, brain: SR.Guard.brain }, o)); m.home = [x, z, yaw]; men.push(m); return m; }
    function put(m, x, z, yaw) { m.pos.set(x, W.ground(x, z, 9, 0).y, z); m.pp.copy(m.pos); m.yaw = m.want = yaw; m.a.root.rotation.y = yaw; m.a.root.position.copy(m.pos); m.a._fresh = 3; m.stop(); }
    function reset() { men.forEach(function (m) { if (!m.alive || m.gone) return; put(m, m.home[0], m.home[1], m.home[2]); m.ri = 0; m.armed = 0; mind(m, m.o.nap ? nap : SR.Guard.brain); SR.Guard.reset(m); if (m.o.nap) m.asleep = true; }); hunters = []; }

    // the man at the dive store door: asleep on a crate until something wakes him
    function nap(m, dt) { if (m.asleep == null) m.asleep = true; if (!m.asleep) return SR.Guard.brain(m, dt); m.gm = 'nap'; m.see = Math.max(0, m.see || 0); m.stop(); m.a.setIdle('sit'); m.aimP = -.55; m.aimYaw = .15 * Math.sin(m.t * .6); if (SR.Guard.calm) return; var d = m.pos.distanceTo(P.pos), n = P.noise; if (!P.unseen && n > 0 && d < n * .85 + .4) m.see += dt * (d < 2 ? 3 : 1.5) + (n > 7 ? .5 : 0); else m.see = Math.max(0, m.see - dt * .18); if (m.see > .02 && Math.random() < dt * 2) m.a.flinch(0, .1, .1); if (Math.random() < dt * .32) at('snore', m.pos, { vol: .7 }); if (m.see >= .9) { up(m); m.o.brain = SR.Guard.brain; m.gm = 'round'; m.see = .4; m.sx = P.pos.x; m.sz = P.pos.z; bark(m, 'hm'); } }
    function up(m) { m.asleep = false; m.a.setIdle(null); }

    // What is in this chapter and not in the world file: a row of pressure bottles by the dive store's south wall, and the slate by the speaking pipe
    function make() {
      var b = L.dyn.bottleA, o = b.children[0], y = W.ground(27, -8.2, 9, 0).y, i, back = new T.Mesh(L.dyn.boardsE.children[0].geometry, L.dyn.boardsE.children[0].material); b.position.set(27, y, -8.25); b.rotation.set(0, .7, 0);
      [26.15, 26.58, 27.45].forEach(function (x, i) { var g = new T.Group(), m = new T.Mesh(o.geometry, o.material); m.scale.copy(o.scale); m.position.copy(o.position); g.add(m); g.position.set(x, y, -8.27 - .03 * (i & 1)); g.rotation.y = i * 2.1 + .4; L.root.add(g); });
      back.scale.set(.86, .52, 1); back.position.set(27.05, y + .03, -8.52); L.root.add(back); W.addBox({ x: 26.8, z: -8.35, y0: y, y1: y + 1.4, hx: .95, hz: .26, mat: 'metal' });
      // the helmet is the suit's own from the start: on the jetty, on Kit's back and on the bench it is the same piece of copper
      helm = SR.Build.piece('kettle', ['helm', 'port', 'lamp']); straps = lashing(); stand(); SR.Rig.cut(SR.Rig.protos.kettle, ['helm', 'port', 'lamp', 'corselet']);   // (and what the bench will want)
      var cv = document.createElement('canvas'), w = SR.R.q.small ? .5 : 1; cv.width = 768 * w; cv.height = 432 * w; slate = { cv: cv, g: cv.getContext('2d'), got: -1, tex: new T.CanvasTexture(cv), root: new T.Group() }; slate.tex.colorSpace = T.SRGBColorSpace; slate.tex.anisotropy = SR.R.q.aniso || 1;
      var face = new T.Mesh(new T.PlaneGeometry(.90, .506), SR.Build.lit(new T.MeshStandardMaterial({ map: slate.tex, roughness: .82, metalness: 0 }))), wood = SR.Build.lit(new T.MeshStandardMaterial({ color: SR.col(0x6b4d30), roughness: .85 })); slate.root.add(face); [[0, .273, .98, .05], [0, -.273, .98, .05], [-.468, 0, .05, .5], [.468, 0, .05, .5]].forEach(function (f) { var m = new T.Mesh(new T.BoxGeometry(f[2], f[3], .035), wood); m.position.set(f[0], f[1], 0); slate.root.add(m); });
      slate.root.position.set(-12.50, 1.50, 4.30); slate.root.rotation.set(-.07, HPI, 0, 'YXZ'); L.root.add(slate.root); write();
    }
    function end() { if (digger && digger.dig) digger.dig.free(); if (slate) slate.tex.dispose(); if (helm) helm.dispose(); if (straps) { straps.children[0].geometry.dispose(); straps.children[0].material.map.dispose(); straps.children[0].material.dispose(); } }
    function stand() { var o = L.dyn.helmetA; o.children[0].visible = false; helm.position.set(-.037, .157, .082); helm.rotation.set(0, 0, 0); o.add(helm); }   // on the floor
    // the rope that holds it on Kit's back: from the pipe at its crown over both shoulders, down the chest, under the arms and round it below the windows (in the body's own measure, lying on the jacket)
    function lashing() {
      var S = [[0, 1.405, -.265], [.045, 1.425, -.20], [.09, 1.475, -.125], [.118, 1.522, -.04], [.122, 1.518, .04], [.122, 1.455, .097], [.122, 1.37, .142], [.124, 1.28, .147], [.132, 1.20, .137], [.158, 1.13, .10], [.187, 1.09, .03], [.187, 1.075, -.05], [.17, 1.09, -.14], [.15, 1.12, -.22], [.122, 1.135, -.32], [.075, 1.135, -.42], [0, 1.135, -.455]], pts = S.map(function (q) { return vec(q[0], q[1], q[2]); }).concat(S.slice(1, -1).reverse().map(function (q) { return vec(-q[0], q[1], q[2]); }));
      var c = document.createElement('canvas'), g = c.getContext('2d'), i; c.width = c.height = 32; g.fillStyle = '#a98d5c'; g.fillRect(0, 0, 32, 32); g.lineWidth = 5; for (i = -1; i < 3; i++) { g.strokeStyle = i & 1 ? '#5b4526' : '#6b5330'; g.beginPath(); g.moveTo(i * 16 - 4, 36); g.lineTo(i * 16 + 36, -4); g.stroke(); }
      var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(70, 1); t.anisotropy = 4; var m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true, 'centripetal'), 96, .0115, 6, true), SR.Build.lit(new T.MeshStandardMaterial({ map: t, roughness: .95, metalness: 0 }))), r = new T.Group(); r.add(m); return r;
    }
    // the slate shows what has been chalked on it: nothing, then the plan, and in gold what is already made
    function write() { var s = slate, g = s.g, w = s.cv.width, h = s.cv.height, k = plan.up ? plan.got : -1; if (s.got === k + 1) return; s.got = k + 1; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1b2224'; g.fillRect(0, 0, w, h); for (var i = 0; i < 26; i++) { g.strokeStyle = 'rgba(200,205,200,' + (.012 + .02 * M.hash2(i, 3)) + ')'; g.lineWidth = w * .03; g.beginPath(); g.moveTo(M.hash2(i, 1) * w, M.hash2(i, 2) * h); g.lineTo(M.hash2(i, 4) * w, M.hash2(i, 5) * h); g.stroke(); } if (plan.up) { chalk(g, w / 2, h * .51, w / 880, 99); names(g, w / 2, h * .51, w / 880, 99, 1); } s.tex.needsUpdate = true; }

    function begin() {
      lamp = SR.Guard.lamp(L); P = G.player = SR.Foot({ body: 'kit' }); P.moreLight = doorLight; st = SR.Build.statue('kettle', -14.2, .10, 7.2, HPI); SR.R.casts(st.actor.root, false); SR.Guard.on = true; SR.Guard.calm = false; var cp = L.opts.cp || 0; P.place(-10.6, null, 3.4, 2.2); Cam.snap(-HPI, -.1);
      // the haulage way: one up and down the line across the way to the winding room, who has eyes for the line only (behind his back there is time to cross); one by the mouth of the drain, who goes down the line and comes back
      guard('lampman', 10.2, 30.4, 0, { route: [[10.2, 30.4, 4.5, 0], [9.6, 13.6, 4, Math.PI]], sway: .4 }); guard('lampman', 9.7, -4.4, 0, { route: [[9.7, -4.4, 5, .5], [10, -16, 2.2, Math.PI]], sway: .5 });
      // The boiler house, the first one Kit steals from: the man at the fires sees badly after all that glare and takes his time to believe it; the other one digs coal, with his back to everything
      tender = guard('stoker', -20.6, 26.4, Math.PI, { route: [[-20.6, 26.4, 4.5, Math.PI], [-15.2, 26.4, 4.5, Math.PI], [-11.6, 29.4, 5, .9]], sight: .62, sure: 2, sway: .22 }); digger = guard('stoker', -20.45, 29.2, -1.15, { route: [[-20.45, 29.2, 60, -1.15]], sight: .3, sure: 2.5, sway: .04 }); digger.dig = SR.Dig(digger); doors = [spot(L, 'fire0'), spot(L, 'fire1')].map(function (p, i) { return { p: p, k: 0, x: [-20.6, -15.2][i], man: tender }; });
      // the winding room: along the lit side of the engine and back, never round behind it, where it is dark. At the far end he puts his lamp on the winch: as long as it is there, wait. And one who has eyes for his gauges only
      guard('lampman', 26.6, 23.2, -1.9, { route: [[26.6, 23.2, 3.2, -1.9], [33.0, 24.3, 4.2, .22]], lampLen: 11, sway: .2 }); guard('stoker', 34, 20.6, Math.PI, { route: [[34.4, 20.8, 6, 3.0], [28.6, 20.4, 3, 3.1]], sight: .8, sway: .25 });
      // the dive store: from the shelves, where he also lets his lamp go out over the water, to the bottles, which he counts. His back is to the jetty nearly all the time; the way in crosses his line
      guard('lampman', 24.7, 5.0, .4, { route: [[24.7, 5.0, 5.4, .4], [24.7, 5.0, 2.6, 2.0], [26.7, -6.0, 4.4, Math.PI]], lampLen: 11, sway: .3 }); men.push(L.nap = SR.Foes.man('hand', 21.6, null, -2.6, { yaw: -1.2, brain: nap, weapon: null, nap: 1 })); L.nap.home = [21.6, -2.6, -1.2];
      foreman = guard('foreman', -5.6, -22.4, -HPI, { route: [[-6.2, -22.6, 3.4, -HPI], [-.6, -27.6, 2.6, 2.4], [-1.2, -20.8, 2.4, .8]] });
      L.on('caught', caught); L.on('spotted', function (m) { bark(m, 'see'); snd('stingSeen', { vol: .8 }); if (SR.Audio) SR.Audio.heat(1); }); L.on('hm', function (m) { bark(m, 'hm'); snd('stingHm', { vol: .5 }); }); L.on('lost', function (m) { bark(m, 'lost'); if (SR.Audio && !men.some(function (x) { return x.gm === 'chase'; })) SR.Audio.heat(0); });
      lockers(); if (SR.Audio) SR.Audio.music('mine'); if (cp >= 1) { st.show(SR.Build.GROUPS.legs.concat(SR.Build.GROUPS.body), 1); plan.got = 1; } if (cp >= 2) { st.show(SR.Build.GROUPS.arms, 1); plan.got = 2; } if (cp >= 3) plan.got = 4; plan.up = cp > 0; write(); SR.run(story(cp), 'story');
    }
    // the fire doors: while the stoker feeds a fire its door is open, and the whole boiler house lights up
    var doors = []; function fireDoors(dt) { doors.forEach(function (d) { var m = d.man, on = m.alive && !m.gone && m.gm === 'round' && m.lookT > .7 && m.lookT < 4 && Math.abs(m.pos.x - d.x) < .9 && m.pos.z < 27.4; if (on && !d.on) at('hatch', d.p, { vol: .8 }); if (!on && d.on) at('clank', d.p, { vol: .6, rate: .8 }); d.on = on; d.k = M.approach(d.k, on ? 1 : 0, on ? 3.2 : 5, dt); }); }
    function doorLight() { var l = 0; doors.forEach(function (d) { if (d.k < .05) return; var x = P.pos.x - d.p.x, z = P.pos.z - d.p.z, r = Math.hypot(x, z); if (r < 13 && z > -.3 && W.los(d.p.x, 1.6, d.p.z + .5, P.pos.x, P.pos.y + (P.crouch ? .7 : 1.3), P.pos.z)) l = Math.max(l, d.k * (1.15 - r / 13)); }); return l; }
    var barkT = {}; function bark(m, k) { if (L.alarm) return; var n = { hm: 4, see: 3, lost: 3 }[k], t = G.time; if (barkT[k] && t - barkT[k] < 4) return; barkT[k] = t; if (m.pos.distanceTo(P.pos) < 22) say('x_b' + k + (1 + Math.floor(Math.random() * n)), { soft: 1, by: m }); }

    // ---- hiding in the lockers
    function lockers() { L.lv.data.boxes.forEach(function (b) { if (!b.hide) return; var fx = b.x + (b.x < 0 || b.x > 22.7 ? (b.x < -5 ? 0 : 0) : 0), n = null; for (var i = 0; i < 4 && !n; i++) { var a = i * HPI, x = b.x + Math.sin(a) * .95, z = b.z + Math.cos(a) * .95; if (W.caveD(x, z) > .3 && !W.blocked(x, .2, z, .25, 1.6)) n = { x: x, z: z, a: a }; } if (!n) return; SR.Use.add({ pos: vec(b.x + Math.sin(n.a) * .4, 1.1, b.z + Math.cos(n.a) * .4), r: 1.5, label: 'Hide', once: false, when: function () { return !P.carrying && !hidden; }, act: function () { hide(b, n); } }); }); }
    function hide(b, n) { hidden = { b: b, n: n, t: 0 }; P.unseen = true; P.frozen = true; P.actor.root.visible = false; snd('lockerIn', { vol: .7 }); P.noiseAt(3); var ex = b.x + Math.sin(n.a) * .56, ez = b.z + Math.cos(n.a) * .56; Cam.cine = { pos: vec(ex, 1.55, ez), at: function () { var y = n.a + M.clamp(M.wrap(Cam.yaw - n.a), -.9, .9), p = M.clamp(Cam.pitch, -.5, .4); return P1.set(ex + Math.sin(y) * 2, 1.55 + Math.tan(p) * 2, ez + Math.cos(y) * 2); }, fov: 58, cut: true, cutOut: true }; SR.Hud.over = slats; Cam.snap(n.a, 0); SR.Hud.tip('Hidden. {use} to step out', 99); men.forEach(function (m) { if (m.gm === 'chase' && G.time - (m.lastSee || 0) < .5 && m.pos.distanceTo(P.pos) < 9) hidden.seen = m; }); }
    // looking out between the slats of the door
    function slats(g, Wd, H) { var n = 5, h = H / n, i, gr; for (i = 0; i <= n; i++) { var y = (i - .5) * h + h * .26, k = h * .60; gr = g.createLinearGradient(0, y, 0, y + k); gr.addColorStop(0, '#0d1311'); gr.addColorStop(.12, '#1d2925'); gr.addColorStop(.75, '#0b100e'); gr.addColorStop(1, '#050706'); g.fillStyle = gr; g.fillRect(0, y, Wd, k); } g.fillStyle = '#060908'; g.fillRect(0, 0, Wd * .13, H); g.fillRect(Wd * .87, 0, Wd * .13, H); }
    function unhide() { var n = hidden.n; hidden = null; if (SR.Hud.over === slats) SR.Hud.over = null; P.unseen = false; P.frozen = false; P.actor.root.visible = true; P.place(n.x, null, n.z, n.a); Cam.cine = null; SR.Hud.tip(null); snd('lockerOut', { vol: .5 }); P.noiseAt(3); }

    // ---- caught: marched back to the bench, or, on the run with the last part, once more from where it lay. Nothing already built is lost
    function caught(m) {
      if (busy || P.unseen && !hidden) return; busy = true; if (hidden) unhide(); P.frozen = true; P.face = Math.atan2(m.pos.x - P.pos.x, m.pos.z - P.pos.z); G.cine = true; var n = caughtN++, ran = L.alarm; say('x_bgot' + (1 + n % 2), { now: 1 }); snd('grab'); Cam.shake(.4); P.actor.flinch(m.pos.x - P.pos.x, m.pos.z - P.pos.z, .6);
      SR.run(function* () {
        yield .35; yield SR.fade(1, .55); if (SR.Audio) SR.Audio.heat(0); L.alarm = false; P.rush = 0; P.crouch = false; P.face = null; reset();
        if (ran) { theft.back(null); P.place(26.4, null, -6.6, 2.6); Cam.snap(2.6, -.1); SR.Guard.calm = true; } else { if (theft) theft.back(P.pos); if (slung) letDown(P.pos); P.place(-11.0, null, 2.6, -HPI); Cam.snap(-HPI + .4, -.1); SR.Way.face(); }
        yield .5; G.cine = false; P.frozen = false; busy = false; SR.fade(0, .7); if (ran) { SR.Hud.tip('Do not stop for anyone. {sprint}, all the way back to the drain', 8); yield 1.5; SR.Guard.calm = L.alarm; return; }
        if (n < 4 || n & 1) say(!n ? 'c1_70' : n & 1 ? 'c1_71' : 'c1_72'); SR.Hud.tip('Guards see you by light. Crouch, keep to the dark, and wait for backs to turn', 8);
      }, 'caught');
    }

    // ---- stealing a part. lies: it is on the floor already, where they took it off Kit
    var HOME = {}; function steal(key, lies) {
      var D = PARTS[key], o = L.dyn[D.dyn], th = theft = { key: key, taken: false, done: false }, u = null, drop = null, fell = !!lies, home = (HOME[key] = HOME[key] || { p: o.position.clone(), r: o.rotation.clone() }).p, turn = HOME[key].r; if (!lies) { o.position.copy(home); o.rotation.copy(turn); }   // (the same place the second time)
      function put() { o.visible = true; th.taken = false; P.carry(null); u = SR.Use.add({ pos: fell ? o.position.clone().setY(o.position.y + .7) : (D.at ? vec(D.at[0], D.at[1], D.at[2]) : spot(L, D.spot, 1)).lerp(o.position.clone().setY(1), .5), r: 2.3, label: D.label, hold: .9, act: take }); SR.Hud.mark('goal', o.position.clone().setY(o.position.y + .4)); SR.Hud.goal(fell ? 'Pick up the part you dropped' : D.goal); }
      // the thing itself, its middle in the middle
      function mesh() { if (D.back) { var s = new T.Group(); helm.position.set(.037, .047, -.082); helm.rotation.set(0, Math.PI, 0); s.add(helm); straps.position.set(-D.back[0], -D.back[1], -D.back[2]); s.add(straps); return s; } var m = o.children[0].clone(), g = new T.Group(); g.add(m); m.position.set(0, 0, 0); m.matrixAutoUpdate = true; m.position.sub(new T.Box3().setFromObject(g, true).getCenter(P0)); return g; }
      function take() {
        var low = P.crouch, g = mesh(); u = null; th.taken = true; o.visible = false; P.crouch = false; snd('partLift'); P.noiseAt(4); P.actor.move('pickup'); if (low) SR.after(.75, function () { if (!L.alarm && !G.cine) P.crouch = true; }); SR.Hud.unmark('goal'); if (D.got) say(D.got, { after: 1 });
        if (D.back) { th.done = true; SR.after(.45, function () { P.sling(g, D.back); slung = true; }); return; }
        SR.after(.35, function () { if (th.taken) P.carry({ mesh: g, hold: D.hold }); }); SR.Hud.mark('goal', spot(L, 'standAt', .9), { label: null }); SR.Hud.goal(slung ? 'Carry them back behind the canvas' : 'Carry it back behind the canvas');
        drop = SR.Use.add({ pos: spot(L, 'standAt', .9), r: 1.8, label: slung ? 'Put them down behind the canvas' : 'Put it down behind the canvas', act: function () { snd('partDrop'); P.carry(null); P.sling(null); slung = false; th.done = true; o.visible = false; SR.Hud.unmark('goal'); } }); if (th.onTake) th.onTake();
      }
      th.stop = function () { if (drop) SR.Use.remove(drop); if (u) SR.Use.remove(u); u = drop = null; SR.Hud.unmark('goal'); };
      // caught with it: it lies where it fell, and so does the way already done (p: there; without: back where it came from)
      th.back = function (p) { if (th.done) return; if (p && th.taken) { fell = true; lay(key, p); } else if (!p) { fell = false; o.position.copy(home); o.rotation.copy(turn); } th.stop(); put(); }; put(); return th;
    }
    function lay(key, p) { var o = L.dyn[PARTS[key].dyn]; o.position.set(p.x, W.ground(p.x, p.z, p.y + .5, .5).y + LIES[key][0], p.z); o.rotation.set(LIES[key][1], M.rnd(0, 6), 0); o.visible = true; snd('partDrop'); }
    function letDown(p) { P.sling(null); slung = false; stand(); lay('helmet', p); }
    // the way there (Tab), which goes through whichever hole this part goes by
    function inside(p) { return p.x > -17.5 && p.x < 1.6 && p.z > -4 && p.z < 9.7; }
    // (and in the winding room behind the engine, in the dark)
    var BEHIND = [[23.4, 27.4], [27.4, 29.9], [31.6, 30.5]]; function wind(p) { return p.x > 21.6 && p.z > 17.5; }
    L.way = function (a, b) {
      var i = inside(a), c = theft && CRAWL[theft.key], l = []; if (!c) return null; if (i && !inside(b)) l.push({ x: c[0][0], z: c[0][1] }, { x: c[1][0], z: c[1][1], line: 1 });
      if (theft.key === 'winch' && wind(b)) BEHIND.forEach(function (q) { if (!wind(a) || q[0] > a.x + 1) l.push({ x: q[0], z: q[1] }); }); if (theft.key === 'winch' && wind(a) && !wind(b)) BEHIND.slice().reverse().forEach(function (q) { if (q[0] < a.x - 1) l.push({ x: q[0], z: q[1] }); });
      if (!i && inside(b)) l.push({ x: c[1][0], z: c[1][1] }, { x: c[0][0], z: c[0][1], line: 1 }); return l.length ? l : null;
    };
    // loose boards over a crawl
    var SLIDE = { boardsN: 1.6, boardsE: -1.6 };
    function boards(name) { var b = L.dyn[name], s = L.solid[name], x0 = b.position.x, dx = SLIDE[name]; if (s.off) return { done: true }; var h = { done: false }; SR.Use.add({ pos: vec(b.position.x, 1, b.position.z + (name === 'boardsN' ? -.3 : .3)), r: 1.6, label: 'Shift the loose boards', hold: .7, each: function (k) { b.position.x = x0 + dx * M.smooth(k) * .8; if (Math.random() < .08) snd('woodCreak', { vol: .4 }); }, act: function () { s.off = true; tween(.3, function (k) { b.position.x = x0 + dx * (.8 + .2 * k); }); snd('woodCreak'); h.done = true; } }); return h; }
    function shutBoards(name) { var b = L.dyn[name]; if (!L.solid[name].off) return; L.solid[name].off = false; var x1 = b.position.x, x0 = x1 - SLIDE[name]; tween(.3, function (k) { b.position.x = M.lerp(x1, x0, k); }); snd('woodCreak', { rate: 1.3 }); }
    function openBoards(name) { if (L.solid[name].off) return; L.solid[name].off = true; L.dyn[name].position.x += SLIDE[name]; }
    function near(n, r) { return function () { var s = L.spots[n]; return Math.hypot(P.pos.x - s[0], P.pos.z - s[2]) < r; }; }
    function gateMove(up, sec) { var g = L.dyn.gate, y0 = g.position.y, y1 = up ? 2.45 : 0; at('gateRun', g.position); L.solid.gate.off = !!up; return tween(sec || 1.1, function (k) { g.position.y = M.lerp(y0, y1, k); if (k >= 1 && !up) { at('gateShut', g.position); Cam.shake(.12); } }); }
    function atBench(label, r) { var h = { done: false }; SR.Hud.mark('goal', spot(L, 'bench', .5)); SR.Use.add({ pos: vec(-11.9, 1.05, 1.6), box: [.3, 1.5], r: r || 1.6, label: label, act: function () { h.done = true; SR.Hud.unmark('goal'); P.crouch = false; P.place(-11.41, null, 1.6, -HPI); } }); return h; }
    // one thing to go to and use, and the wait until it is done
    function go(goal, mark, use) { var h = { done: false }; SR.Hud.goal(goal); SR.Hud.mark('goal', mark); SR.Use.add(Object.assign(use, { act: function () { h.done = true; SR.Hud.unmark('goal'); } })); return h; }

    // ---- "There's one short!": the foreman comes in to count as Kit lifts the bottle, and from there on they are behind Kit all the way home.
    // Whoever keeps running keeps them two or three steps off, however good they are at it. Whoever stops is caught
    function alarm() {
      L.alarm = true; SR.Guard.calm = true; slow = -9; P.rush = .88; hunters = []; put(foreman, 32.4, -11.4, 0); after(foreman, 0, 1.5); foreman.go(31.6, -7.9, 2.4, .3); men.forEach(function (m) { if (m === foreman || m === L.nap || m.gone) return; var d = m.pos.distanceTo(P.pos); if (d < 16 && m.pos.x > 21) after(m, 1, 2.1); });
      say('c1_61', { now: 1 }); say('c1_62'); if (SR.Audio) SR.Audio.heat(.6); SR.after(1.1, function () {
        if (!L.alarm) return; slow = -2; snd('bell'); snd('stingSeen'); if (SR.Audio) SR.Audio.heat(1); SR.Hud.goal('Run!'); SR.Way.show(11); SR.Hud.tip('{sprint} to run. If you stop, they have you', 6); say('c1_63', { after: 1 });
        // the marker goes from corner to corner, not through the rock
        SR.Hud.mark('goal', function () { var p = P.pos; return inside(p) ? P2.set(-12.9, .9, 7.1) : p.x > 20.6 ? P2.set(20.2, 1.2, -1.6) : p.x > 8.4 ? P2.set(7.2, 1, -5.9) : p.x > .6 || p.z < -5.6 ? P2.set(-.1, 1, -5.2) : P2.set(-.35, 1, -3.6); }, { label: null });
        // the lampman of the tunnel hears it and comes up from the south, wherever he was, unless Kit can see him
        var c = men[1]; if (!c.gone && !W.los(P.pos.x, P.pos.y + 1.4, P.pos.z, c.pos.x, c.pos.y + 1.2, c.pos.z)) put(c, 10, -17, 0);
      });
    }
    function after(m, rank, wait) { if (hunters.indexOf(m) >= 0) return; hunters.push(m); m.rank = rank; m.hd = wait; m.hg = 0; m.gm = 'chase'; m.see = 1; m.armed = 1; mind(m, hunt); if (wait > 1.6 || rank === 0) m.stop(); }
    function hunt(m, dt) {
      m.strafe = false; m.lookA = 0; m.aimYaw = 0; m.aimP = -.08; if (G.cine) { m.stop(); return; } var dx = P.pos.x - m.pos.x, dz = P.pos.z - m.pos.z, d = Math.hypot(dx, dz), want = 2.2 + m.rank * .95, still = slow > .75 * SR.diff().react, near = still && d < 4.5 && W.los(m.pos.x, m.pos.y + 1.1, m.pos.z, P.pos.x, P.pos.y + .8, P.pos.z); if (m.hd > 0) { m.hd -= dt; if (!m.path) m.turnTo(P.pos.x, P.pos.z); return; }
      m.hg -= dt; var sp = still ? m.D.run * 1.25 : M.clamp(P.spd + (d - want) * 1.7, 1.2, m.D.run * 1.35); if (near && d > 1.1) { m.nearD = .5; m.dest = { x: P.pos.x, z: P.pos.z }; m.path = [m.dest]; m.pi = 0; } else if (m.hg <= 0) { m.hg = .14; if (d > (still ? 1.1 : want * .8)) m.go(P.pos.x, P.pos.z, sp, still ? .5 : 1.2); else { m.stop(); m.turnTo(P.pos.x, P.pos.z); } } if (m.path) m.moveS = sp;
      if (near && d < 1.55 && !P.unseen && Math.abs(P.pos.y - m.pos.y) < 1.4) SR.emit('caught', m);
    }
    function running(dt) {
      if (P.frozen || G.cine) return; slow = P.spd > 2.6 ? Math.min(0, slow + dt) : slow + dt; var n = L.nap, c = men[1];
      if (n.asleep && !n.gone && n.pos.distanceTo(P.pos) < 3.2) { up(n); n.a.move('stumble'); at('bodyfall', n.pos, { vol: .6 }); after(n, 2, 1.1); } if (P.pos.x < 15 && P.pos.x > 8 && !c.gone) after(c, 1.4, 0);
    }
    // the boards are shut behind Kit: they hammer on them, and then somebody thinks of the gate
    function shutOut() {
      L.alarm = false; SR.Guard.calm = true; P.rush = 0; shutBoards('boardsE'); if (SR.Audio) SR.Audio.heat(.6); var by = hunters.slice(); hunters = []; men.forEach(function (m) { if (m.gone) return; m.o.route = null; mind(m, SR.Foes.IDLE); m.script = null; m.armed = 1; m.gm = 'post'; m.see = 0; if (by.indexOf(m) < 0 || m.pos.distanceTo(P.pos) > 9) m.stop(); else m.go(-.3 + (by.indexOf(m) - 1) * .5, -5.0 - by.indexOf(m) * .7, 3.6, .4); });
      SR.run(function* () { var b = L.dyn.boardsE; yield .5; for (var i = 0; i < 5; i++) { if (L.siege) return; at('thud', b.position, { vol: .8, rate: M.rnd(.85, 1.1) }); at('woodCreak', b.position, { vol: .5 }); var x = b.position.x; tween(.22, function (k) { b.rotation.x = Math.sin(k * 9) * .03 * (1 - k); }); F.puff(x, 1.1, -3.95, 2, { s0: .15, s1: .7, a: .3 }); yield M.rnd(.5, .9); } }, 'caught');
    }

    // the plates go on, one after another, with the camera walking round
    function* fit(groups, id) { yield* scene(function* () { P.place(-13.35, .12, 5.75, -.55); P.look = [.12, 0]; P.actor.face.mood = 'focus'; var l = []; groups.forEach(function (g) { l = l.concat(SR.Build.GROUPS[g]); }); drift(vec(-11.95, 1.75, 8.9), vec(-11.85, 1.25, 8.15), vec(-14.15, 1.12, 7.1), vec(-14.15, 1.18, 7.05), 4.2, 52); yield .4; st.show(l, false, 2.2 / l.length); yield 2.9;
      if (id) for (var i = 0; i < id.length; i++) { var kit = SR.LINES[id[i]][0] === 'kit'; if (kit) { P.watch = vec(-14.1, 1.62, 7.2); face(P, { to: P.watch, side: .6, d: 1.25, fov: 32, push: .12 }); yield .3; } else if (i > 1) drift(vec(-13.15, 1.0, 8.6), vec(-13.3, 1.15, 8.35), vec(-14.15, 1.55, 7.1), vec(-14.15, 1.62, 7.05), 3, 40); yield say(id[i]); yield kit ? .5 : .15; } P.look = null; }); P.look = null; st.show(groups.reduce(function (a, g) { return a.concat(SR.Build.GROUPS[g]); }, []), 1); }

    // ---- the bell, and the foreman's round of the workshop. Two things have to be right by then: the crawl shut, and Kit at the bench. true: they were
    function* inspection() {
      SR.hush(); snd('bell'); at('bell', vec(6, 2, 2)); yield say('c1_24'); var t = took ? 45 : 30, h = null, b = L.dyn.boardsN.position, hole = vec(b.x - 1.6, 1, b.z - .3), shut = null; SR.Hud.goal('Shut the crawl before the foreman comes'); SR.Hud.mark('goal', hole); shut = SR.Use.add({ pos: hole, r: 1.9, label: 'Shut the crawl', hold: .5, act: function () { shut = null; shutBoards('boardsN'); h = atBench('Look busy'); SR.Hud.goal('Get back to the bench before the foreman comes'); } });
      yield function (dt) { if (busy) return false; t -= dt; SR.Hud.count = t; if (Math.floor(t) !== Math.floor(t + dt) && t < 11) snd('uiTick', { vol: .7 }); return h && h.done || t <= 0; }; if (hidden) unhide();   // (it stands still while a guard marches Kit back)
      SR.Hud.count = null; SR.Hud.unmark('goal'); if (shut) SR.Use.remove(shut);
      if (!(h && h.done)) { // he has found it. The plate goes back where it came from
        took++; if (h) SR.Use.list.slice().forEach(function (u) { if (u.label === 'Look busy') SR.Use.remove(u); }); SR.Hud.goal(null); yield* scene(function* () {
          P.frozen = true; P.actor.root.visible = false; var q = SR.Foes.friend('foreman', 3.4, null, 2, { yaw: -HPI, weapon: null, say: 'fore' }); L.f2 = q; gateMove(true, .7); q.watch = vec(-13, 1.4, 7.4); q.go(-5.2, 2.6, 1.7, .4); shot(vec(-7.4, 1.42, -.9), head(q, -.05), 32); yield 1.1; yield say('c1_27', { now: 1 }); SR.Hud.lost(true); SR.Hud.card('', 'The foreman took the plate back', 2.4); yield .6; yield SR.fade(1, .5);
        }); away(L.f2); P.actor.root.visible = true; L.dyn.gate.position.y = 0; L.solid.gate.off = false; SR.fade(1, .02); P.frozen = true; openBoards('boardsN'); reset(); P.crouch = false; P.place(-11.0, null, 2.6, -HPI); Cam.snap(-HPI + .4, -.1); yield 1.2; SR.Hud.lost(false); P.frozen = false; SR.fade(0, .7); say(caughtN ? 'c1_72' : 'c1_70'); SR.after(.05, function () { SR.Way.face(); }); return false;
      }
      // he talks while he walks: in, one look round, and out again
      SR.Hud.goal(null); yield* scene(function* () {
        P.bench(true); P.face = -HPI; P.actor.hold(SR.Props.make('wrench')); gateMove(true, .7); shot(vec(-12.3, 1.75, 4.5), head(P, -.02), 34); yield .8; var f = SR.Foes.friend('foreman', -3.6, null, 2.2, { yaw: -HPI, weapon: null, say: 'fore' }); L.f2 = f; f.go(-9.0, 2.0, 1.7, .4); f.watch = P.pos; drift(vec(-12.45, 1.62, 3.5), vec(-12.4, 1.58, 3.1), vec(-6, 1.45, 1.9), vec(-9.0, 1.50, 2.0), 3.0, 34); SR.Hud.tip(null); yield .9; yield say('c1_25');
        P.look = [0, .25]; drift(vec(-12.5, 1.5, 2.7), vec(-12.42, 1.5, 2.62), head(P)().clone(), head(P)().clone(), 4, 26); yield say('c1_26'); f.stop(); f.watch = vec(-14, 1.4, 7); yield .15; face(f, { to: vec(-13.2, 1.5, 6.6), side: -.55, d: 1.6, fov: 30 }); yield .25; yield say('c1_27'); P.look = [0, .95]; drift(vec(-12.5, 1.5, 2.7), vec(-12.3, 1.5, 2.5), head(P)().clone(), head(P)().clone(), 4, 24); yield .55; P.look = [-.05, .3]; yield .25; yield say('c1_28'); yield .45; f.watch = P.pos; face(f, { to: P, side: .5, d: 1.7, fov: 30 }); yield .35; say('c1_29'); yield 1.2; f.watch = null; f.go(4.6, 2, 1.9, .4); yield .35; put(f, -5.6, 2, HPI); f.go(4.6, 2, 2.1, .4); shot(vec(-12.4, 1.75, 4.2), function () { return P1.copy(f.pos).setY(1.4); }, 36); yield 1.4;
      }); P.look = null; P.bench(false); P.face = null; P.actor.hold(null); var f = L.f2; L.f2 = null; if (f) { f.watch = null; if (f.pos.x < -4) put(f, -3, 2, HPI); f.go(4.6, 2, 2.3, .4); }
      yield function () { if (P.pos.x > -.1) P.pos.x = -.1; return !f || f.gone || f.pos.x > 2.8 || !f.path; }; gateMove(false); SR.after(1.2, function () { away(f); }); return true;
    }

    // ================================================================ the siege
    // The power is out, so the gate has to be prised up by hand. It comes up in heaves and slips back a little every time; when a man fits under it, it is over.
    // The clock runs while the player has something to do, at the bench and at the boiler too, and stands still in the scenes
    var UP = .62; function besiege() {
      var d = SR.settings.difficulty, T = (d === 'easy' ? 68 : d === 'hard' ? 42 : 50) / SR.ease(), four; men.forEach(function (m) { mind(m, SR.Foes.IDLE); m.gm = 'post'; m.see = 0; m.script = null; m.o.route = null; m.stop(); }); L.nap.asleep = false; L.nap.a.setIdle(null);
      digger.dig.free(); digger.dig = null; four = [L.nap, digger, men[0], foreman]; men.slice().forEach(function (m) { if (four.indexOf(m) < 0) away(m); }); [[2.32, 1.1], [2.32, 2.9], [3.7, 1.75], [3.2, 3.2]].forEach(function (q, i) { var m = four[i]; put(m, 6.2 + i * .8, 1.5 + (i & 1), -HPI); m.armed = 0; m.a.hold(i === 2 ? m.gun : null); m.go(q[0], q[1], 4.4, .15); }); SR.Foes.cast.fore = foreman;
      four[2].watch = function () { return P1.set(-8 + 4 * Math.sin(G.time * .5), .9, 3.4 + 3.6 * Math.sin(G.time * .83)); }; four[3].watch = vec(-10, 1.3, 4); L.siege = { t: T, T: T, u: 0, per: 2.1, from: 0, to: 0, y: 0, n: 0, men: four, on: true }; hang(0, 0);
    }
    function hang(y, k) {
      var s = L.siege; L.dyn.gate.position.y = y; s.y = y; s.men.slice(0, 2).forEach(function (m) {
        if (m.path) return; if (!m.a.handAt) { m.a.handAt = { l: { p: new V3(), w: 1, q: null, pole: new V3(.7, -.5, -.3) }, r: { p: new V3(), w: 1, q: null, pole: new V3(-.7, -.5, -.3) } }; m.a.fists = { l: .8, r: .8 }; m.script = lifts; }
        var h = m.a.handAt, z = m.pos.z; m.low = y < UP * .7; h.l.p.set(1.83, .98 + y, z - .24); h.r.p.set(1.83, .98 + y, z + .24); m.pull = k;
      });
    }
    function lifts(m) { m.want = -HPI; m.aimP = -.1 - .25 * (m.pull || 0); m.aimYaw = 0; return true; }
    function heave(to) { var s = L.siege, g = L.dyn.gate.position; s.u = 0; s.per = M.rnd(2.0, 2.8); s.from = s.y; s.to = Math.max(to, s.y); s.n++; at('gateBang', g, { k: 3, vol: .55 }); at('grunt', s.men[s.n & 1].pos, { vol: .7, rate: M.rnd(.8, 1) }); Cam.quake(g, 1.6); L.cord.kick(s.n & 1 ? 1.1 : -1.1, M.rnd(-.5, .5)); for (var i = 0; i < 3; i++) F.puff(1.7, .1, 2 + M.rnd(-1.5, 1.5), 1, { s0: .2, s1: .9, a: .3 }); }
    function prise(dt) {
      var s = L.siege; if (!s || !s.on) return; s.u += dt; if (!SR.scene) { s.t -= dt; SR.Hud.count = s.t; if (s.t < 11 && Math.floor(s.t) !== Math.floor(s.t + dt)) snd('uiTick', { vol: .7 }); }
      if (s.u > s.per) heave(UP * Math.pow(M.sat(1 - (s.t - 1) / s.T), .85));
      var k = M.smooth(M.sat(s.u / .5)) - .0, slip = M.smooth(M.sat((s.u - .8) / .22)), y = s.n ? M.lerp(s.from, s.to + .09, k) - .09 * slip * k : 0; if (s.n && s.u - dt < .8 && s.u >= .8) at('gateShut', L.dyn.gate.position, { vol: .5, rate: 1.3 }); hang(y, k * (1 - slip)); if (s.t <= 0) broken();
    }
    // they are through
    function broken() { var s = L.siege; s.on = false; SR.again(); SR.Hud.count = null; if (SR.Build.cur) SR.Build.stop(); SR.Hud.goal(null); SR.Hud.unmark('goal'); P.frozen = true; P.actor.root.visible = true; tween(.5, function (k) { L.dyn.gate.position.y = M.lerp(s.y, 1.5, k); }); at('gateRun', L.dyn.gate.position); s.men.forEach(function (m, i) { m.a.handAt = null; m.script = null; m.watch = null; m.go(-6 - i, 2.6 + (i & 1), 4.2, .4); }); shot(vec(-5.2, 1.5, .3), vec(1.6, .95, 2), 46); SR.Hud.bars(true); SR.Menu.fail('They got the gate up', 2.4); }
    function* siege(cp) {
      if (cp >= 3) { P.place(-11.6, null, 5.4, 2.6); Cam.snap(2.6, -.1); R1(.28); } besiege(); if (SR.Audio) { SR.Audio.heat(.7); SR.Audio.music('mineHot', 1.2); } SR.Guard.calm = true; if (cp < 3) yield 1.6; yield* scene(function* () { drift(vec(-4.6, .75, .4), vec(-3.9, .7, .7), vec(1.75, .75, 2), vec(1.75, .8, 2), 3, 40); say('c1_67', { now: 1 }); yield .5; heave(.17); yield 2.0; }); SR.Hud.goal('Bolt the helmet on before they get the gate up'); yield atBench('Bolt the helmet');
      say('c1_52', { after: 1 }); yield SR.Build.play('bolts', { at: vec(-12.02, .95, 1.6) }); if (!L.siege.on) return; st.show(SR.Build.GROUPS.helm.concat(SR.Build.GROUPS.boiler), false, .22); plan.got = 4; say('c1_53'); say('c1_54'); yield go('Get in', vec(-13.9, 1.2, 7.2), { pos: vec(-13.6, 1.1, 7.2), r: 1.9, label: 'Climb in', hold: .4, once: true }); SR.Hud.goal(null);
      // inside it: shut the helmet, light the fire
      st.show(SR.Build.GROUPS.helm.concat(SR.Build.GROUPS.boiler), 1); yield* scene(function* () { P.actor.root.visible = false; P.unseen = true; P.place(-12.9, null, 7.1, -HPI); st.body(true); var h1 = st.by.helm, h2 = st.by.port, h3 = st.by.lamp; [h1, h2, h3].forEach(function (p) { p.pos.set(0, .5, 0); }); st.suit.want.port = 1; shot(vec(-12.75, 1.86, 7.75), vec(-14.1, 1.82, 7.2), 30); yield .4; snd('helmDown'); tween(.5, function (k) { [h1, h2, h3].forEach(function (p) { p.pos.set(0, .5 * (1 - k), 0); }); }, M.inCubic); yield .55; Cam.shake(.25); snd('clank', { rate: .7 }); yield .3; st.suit.want.port = 0; snd('portShut'); yield .55; }); ['helm', 'port', 'lamp'].forEach(function (n) { st.by[n].pos.set(0, 0, 0); }); st.body(true); P.actor.root.visible = false; P.frozen = true; st.suit.want.port = 0;
      say('c1_68'); SR.Hud.goal('Get the steam up'); var bt = 1.6; yield SR.Build.play('boil', { at: vec(-13.6, 1.4, 7.2), noKit: true, suit: st.suit, eye: vec(-12.75, 1.66, 7.62), see: vec(-14.1, 1.50, 7.24), fov: 44, time: 11, cut: 1, each: function (g, dt) { bt -= dt; if (bt <= 0) { bt = M.rnd(1.7, 2.9); g.bump = M.pick([-1, 1]) * M.rnd(.10, .24); bang(1); } st.suit.at('belly', P0.set(0, 1.12, .55), P1); F.light(P1, (.8 + 5 * g.fill * g.fill) * (.85 + .15 * Math.sin(G.time * 17)), .05, [1, .45, .12], 4.5); if (Math.random() < dt * (4 + 14 * g.fill)) { st.suit.at('chimney_' + (Math.random() < .5 ? 'l' : 'r'), P0.set(.13 * (Math.random() < .5 ? 1 : -1), 2.0, -.35), P1); F.steam(P1.x, P1.y, P1.z, P2.set(0, 2.2, 0), .22 + .3 * g.fill, 1); } } }); if (!L.siege.on) return;
      L.siege.on = false; SR.Hud.count = null; SR.Hud.goal(null); yield* whistle();
    }
    // The whistle: the first anybody hears of the Kettle. Seen from inside, then the way they see it: a glow behind the bars, and steam
    function* whistle() {
      yield* scene(function* () {
        var s = st.suit, gate = L.siege.men, e = 0, lit = 0; s.want.chug = 1; s.heat = 1; s.want.needle = .95; s.want.door = 1; s.mat.userData.u.uGlow.value[0].w = 7; snd('whistle', { rate: .8, vol: 1 }); snd('whistle', { rate: .9, vol: 1 }); Cam.shake(.5); drift(vec(-12.5, .5, 5.9), vec(-12.2, .55, 5.7), vec(-14.1, 1.5, 7.2), vec(-14.1, 1.6, 7.2), 3, 46);
        yield function (dt) { e += dt; s.at('belly', P0.set(0, 1.12, .6), P1); F.light(P1, 3.4 + 1.1 * Math.sin(e * 23), .05, [1, .45, .12], 5); for (var k = 0; k < 2; k++) if (Math.random() < .6) { s.at(k ? 'chimney_l' : 'chimney_r', P0.set(k ? .13 : -.13, 2.0, -.35), P1); F.steam(P1.x, P1.y, P1.z, P2.set(0, 5, 0), .5, 2); } return e > 1.7; };
        st.actor.root.position.set(-7.4, 0, 3.0); st.pos.set(-7.4, 0, 3.0); st.actor._fresh = 3; gate.forEach(function (m) { m.a.handAt = null; m.low = false; m.script = null; m.watch = vec(-7.4, 1.5, 3.0); }); put(gate[0], 2.5, 1.0, -HPI); put(gate[1], 2.5, 3.1, -HPI); put(gate[3], 3.0, 1.95, -HPI);
        SR.run(function* () { var u = 0; yield function (dt) { u += dt; s.at('belly', P0.set(0, 1.12, .6), P1); F.light(P1, 6 + 2 * Math.sin(u * 21), .05, [1, .42, .1], 5); for (var k = 0; k < 2; k++) if (Math.random() < .35) { s.at(k ? 'chimney_l' : 'chimney_r', P0.set(k ? .13 : -.13, 2.0, -.35), P1); F.steam(P1.x, P1.y, P1.z, P2.set(.3, 2.6, 0), .5, 1); } if (lit) F.light(P1.set(-5.9, 2.0, 2.4), 13, .05, [1, .82, .55], 9); return false; }; }, 'caught');
        drift(vec(6.3, 1.62, 2.05), vec(4.9, 1.58, 2.05), vec(-7.4, 1.25, 2.9), vec(-7.4, 1.32, 3.0), 4.4, 24); yield .7; var l = say('c1_69'); yield .5; lit = 1; snd('lampOn'); yield l; snd('whistle', { rate: 1, vol: 1 }); Cam.shake(.6); at('gateRun', L.dyn.gate.position); tween(.7, function (k) { L.dyn.gate.position.y = M.lerp(L.siege.y, 2.2, k); }); yield .55; SR.fade(1, .1); yield .2;
      }); SR.fade(1, .02); snd('gateLast', { vol: .8 }); yield .35; SR.Menu.next([['Times marched back', caughtN]]);
    }

    L.scenes = { steal: function (key) { return function* () { openBoards('boardsN'); yield steal(key); }; }, inspection: inspection, whistle: function* () { if (!L.siege) besiege(); yield* whistle(); } };   // for tests
    // ================================================================ the chapter
    function story(cp) { return function* () { SR.Hud.show(true); if (cp < 1) yield* wake(); else openBoards('boardsN'); if (cp < 2) yield* winding(); if (cp < 3) yield* store(); yield* siege(cp); }; }
    // the foreman, the voice in the pipe, the plan, and the first thing on its list
    function* wake() {
      yield* scene(function* () {
        SR.Hud.bars(true); P.slump('now'); P.place(-9.9, null, 3.9, 1.9); P.look = [-.35, 0]; P.still = true; var f = SR.Foes.friend('foreman', -7.4, null, 3.2, { yaw: -1.4, weapon: null, say: 'fore' }); L.f1 = f; f.watch = P.pos; SR.G.noPause = false;
        drift(vec(-6.2, .55, 6.4), vec(-7.6, .6, 5.6), vec(-5.2, 1.15, 4.9), vec(-9.7, .55, 3.9), 5, 42); SR.Hud.card('Chapter 1', 'Wheal Sorrow', 3.2); yield 2.5; shot(vec(-10.6, .75, 4.7), head(f, -.05), 40); P.watch = f; yield say('c1_01'); drift(vec(-7.0, 1.7, 3.9), vec(-7.05, 1.6, 3.8), vec(-9.8, .75, 3.9), vec(-9.8, .75, 3.9), 5, 36); f.watch = vec(-5.2, 1.5, 4.9); say('c1_02'); yield 1.4; face(f, { to: vec(-5.2, 1.2, 4.9), side: .6, d: 1.9, fov: 32, h: -.25 }); yield 1.75; f.watch = P.pos; face(f, { to: P, side: -.5, d: 2.0, fov: 32, h: -.34, push: .1 }); if (SR.talking) yield function () { return !SR.talking; }; face(P, { to: f, side: -.5, d: 1.35, fov: 30, h: .06 }); yield 1.1;
      }, 'wake');
      // he goes, and Kit gets up: from here on the player has the say
      var f = L.f1; L.f1 = null; P.look = P.watch = null; P.still = false; P.slump(false); P.place(-9.9, null, 3.5, 1.7); Cam.snap(1.75, -.05); f.watch = null; f.go(4.6, 2, 1.8, .4); gateMove(true, .9); SR.Hud.tip('{move} to walk, {look} to look', 7, SR.In.tried('move'));
      yield function () { if (P.pos.x > -.1) P.pos.x = -.1; return f.pos.x > 2.9; }; gateMove(false); SR.after(1.2, function () { away(f); }); yield .7; say('c1_06');
      yield go('Talk into the pipe by the bench', spot(L, 'horn', .1), { pos: spot(L, 'horn'), r: 1.9, h: 2, label: 'Talk into the pipe' }); SR.hush(); var talk = ['c1_07', 'c1_08', 'c1_09'].map(function (id) { return say(id); });
      yield go('Stoke the forge, to cover the talk', vec(-3.4, 1.15, -2.6), { pos: vec(-3.4, 1, -2.0), r: 2.1, label: 'Stoke the forge', hold: .9, each: function (k) { roar = Math.max(roar, k * .6); if (Math.random() < .12) at('whooshS', vec(-3.4, 1, -2.7), { vol: .5, rate: .55 }); } }); roar = 1; at('forge', vec(-3.4, 1, -2.7));
      if (!SR.save.done[1]) { SR.Hud.goal('Back to the pipe'); SR.Hud.mark('goal', spot(L, 'horn', .1)); yield function () { return talk[1].done && Math.hypot(P.pos.x + 11.9, P.pos.z - 3.9) < 2.6; }; }
      yield go('Chalk up the plan by the pipe', vec(-12.4, 1.5, 4.3), { pos: vec(-12.2, 1.3, 4.3), r: 1.9, label: 'Chalk up the plan' }); SR.hush();
      slate.root.visible = false; yield* scene(function* () { P.place(-11.55, null, 4.3, -HPI); P.look = [.1, 0]; P.still = true; face(P, { side: .6, d: 1.2, fov: 30, push: .14 }); yield .2; yield say('c1_12'); plan.show = 1; yield say('c1_13'); yield .5; plan.show = 0; }, 'plan'); slate.root.visible = true; plan.show = 0; plan.up = true; write(); P.look = null; P.still = false; say('c1_20'); yield .4;
      SR.Hud.goal('Find the crawl behind the canvas'); SR.Hud.mark('goal', vec(-14.3, 1, 9.6)); yield boards('boardsN'); SR.Hud.tip('{crouch} to crouch. Quieter, and much harder to see', 7, SR.In.tried('crouch')); snd('goal'); var th = steal('plate'); yield function () { return P.pos.z > 17; }; say('c1_21'); SR.Hud.tip('The small lamp at the bottom shows how much light is on you', 7); th.onTake = function () { SR.after(1, function () { say('c1_23'); }); }; yield th; theft = null; while (!(yield* inspection())) { th = steal('plate'); yield th; theft = null; }
      say('c1_30'); SR.Hud.goal('Shape the plate at the bench'); yield atBench('Hammer the plate'); say('c1_31', { now: 1 }); yield SR.Build.play('hammer', { at: vec(-12.02, .95, 1.6) }); SR.Hud.goal(null); yield* fit(['legs', 'body'], ['c1_32', 'c1_33']); openBoards('boardsN'); plan.got = 1; write(); SR.Menu.checkpoint(1);
    }
    function* winding() {
      var t = steal('winch'); say('c1_40'); SR.Hud.tip('{objective} shows the way', 7, SR.In.tried('objective')); yield function () { return t.taken || near('fire1', 9)(); }; if (!t.taken) say('c1_41'); SR.Hud.tip('Hold {fire} and let go to throw a bolt. Guards go and look at the noise', 9, SR.In.tried('fire'), 'once'); yield t; theft = null;
      SR.Hud.goal('Weld the winch to its arm'); yield atBench('Weld the winch arm'); say('c1_43', { now: 1 }); yield SR.Build.play('weld', { at: vec(-12.02, .95, 1.6) }); SR.Hud.goal(null); yield* fit(['arms'], ['c1_44', 'c1_45', 'c1_46']); SR.Hud.card('', 'The Kettle', 3); plan.got = 2; write(); SR.Menu.checkpoint(2); yield 1;
    }
    // the last two are in one room: the helmet goes on Kit's back, the bottle into both arms, and then they count the bottles
    function* store() {
      var b, told = false, lies = false; boards('boardsE'); say('c1_50'); say('c1_55');
      while (true) {
        if (!slung) { steal('helmet', lies); yield function () { return slung; }; lies = true; } b = steal('bottle'); b.onTake = alarm; if (!told) { told = true; say('c1_60'); }
        while (slung) { yield function () { return b.taken || !slung; }; if (!slung) break; yield function () { return !b.taken || inside(P.pos) && P.pos.z > -3.3; }; if (b.taken) break; } if (slung) break; b.stop();
      }
      shutOut(); say('c1_64'); say('c1_65'); say('c1_66'); tween(2.6, function (k) { R1(1 - .72 * k); }); snd('lampsOut'); SR.Hud.goal('Carry them back behind the canvas'); SR.Hud.mark('goal', spot(L, 'standAt', .9), { label: null }); yield b; theft = null; plan.got = 4; write(); SR.Menu.checkpoint(3);
    }
    function bang(k) { var g = L.dyn.gate; at('gateBang', g.position, { k: 3 }); Cam.shake(k ? .3 : .16); tween(.35, function (u) { g.rotation.x = Math.sin(u * 22) * .02 * (1 - u); }); for (var i = 0; i < 3; i++) F.puff(1.75, 2.7, 2 + M.rnd(-1.5, 1.5), 1, { s0: .2, s1: 1, a: .35 }); }

    // into the pool: a splash that carries, and out again where Kit last stood dry
    var last = new V3(), wet = false; function pool() {
      var w = L.water1; if (!w || wet || !P || P.frozen) return; if (P.pos.y > w.position.y - .1) { if (P.pos.y > -.06) last.copy(P.pos); return; } if (P.pos.y > w.position.y - .75) return;
      wet = true; P.frozen = true; F.splash(P.pos.x, w.position.y, P.pos.z, .32); for (var i = 0; i < 3; i++) SR.after(i * .28, function () { L.pond.drop(P.pos.x, P.pos.z, 1.7); }); at('splashL', P.pos, { vol: .55, rate: 1.25 }); P.noiseAt(12); Cam.shake(.3); SR.run(function* () { yield .5; yield SR.fade(1, .35); P.crouch = false; P.place(last.x, null, last.z, P.yaw); yield .15; SR.fade(0, .4); P.frozen = wet = false; }, 'caught');
    }
    function step(L_, dt) {
      fireDoors(dt); pool(); if (L.alarm) running(dt); if (L.siege) prise(dt); else if (digger.dig) digger.dig.on = digger.gm === 'round' && !digger.path && !digger.gone;
      if (hidden) { hidden.t += dt; if (hidden.seen && hidden.t > .9) { var m = hidden.seen; caught(m); return; } if (hidden.t > .35 && SR.In.pressed('use')) unhide(); }
      if (SR.In.pressed('objective') && plan.up) { plan.peek = 4.5; SR.Hud.extra = corner; }
    }
    function draw(L_, dt, real) {
      lamp(dt); doors.forEach(function (d) { if (d.k < .02) return; F.light(P1.set(d.p.x, 1.5, d.p.z + 1.3), 5.5 * d.k * (.85 + .15 * Math.sin(G.time * 19) * Math.sin(G.time * 7.3)), .05, [1, .42, .10], 14); if (Math.random() < dt * 20 * d.k) ember(d.p.x + M.rnd(-.5, .5), d.p.y, d.p.z + .1, .5, 2.4); });
      L.fires.forEach(function (f) { if (f.hearth) f.k = 1 + 1.1 * roar; });
      if (roar > 0) { roar = Math.max(0, roar - dt / 14); F.light(P1.set(-3.4, 1.5, -2.2), 4.5 * Math.min(1, roar * 1.6) * (.85 + .15 * Math.sin(G.time * 17) * Math.sin(G.time * 6.1)), .05, [1, .42, .10], 11); if (Math.random() < dt * 34 * roar) ember(-3.4 + M.rnd(-.4, .4), 1.0, -2.7 + M.rnd(-.3, .3), .2, .6); }
      if (plan.peek > 0) plan.peek -= real; plan.k = M.approach(plan.k, plan.show ? 1 : 0, 3, real); if (plan.show) plan.t = (plan.t || 0) + real; else if (plan.k <= 0) plan.t = 0; if (plan.k > .01) SR.Hud.over = sketch; else if (SR.Hud.over === sketch) SR.Hud.over = null;
    }
    // the plan, drawn in chalk: what the Kettle is going to be. As it is being drawn (sketch), in the corner with the way (Tab), and on the slate; in gold what is made already
    function chalk(g, cx, cy, s, t) { g.lineCap = 'round'; g.lineJoin = 'round'; SKETCH.forEach(function (c, i) { var k = M.sat((t - c[0]) / c[1]); if (k <= 0) return; g.strokeStyle = c[2] < plan.got ? '#ffc65c' : '#e9e4d8'; g.lineWidth = 3.4 * s; g.beginPath(); var p = c[3], n = Math.max(1, (p.length / 2 - 1) * k), j; for (j = 0; j <= n; j++) { var a = Math.floor(j) * 2, wx = (M.hash2(i, j) - .5) * 2.4, wy = (M.hash2(j, i) - .5) * 2.4; g[j ? 'lineTo' : 'moveTo'](cx + (p[a] + wx) * s, cy + (p[a + 1] + wy) * s); } g.stroke(); }); }
    function names(g, cx, cy, s, t, al) { [[1.4, 'Boiler plate', 178, 30, 62, 20, 0], [2.6, 'A winch', -196, -30, -118, -4, 1], [3.7, 'A diving helmet', 182, -168, 46, -150, 2], [4.9, 'A bottle, for the pressure', -196, -150, -66, -92, 3]].forEach(function (l) { var k = M.sat((t - l[0]) / .5); if (k <= 0) return; g.globalAlpha = al * k; g.fillStyle = g.strokeStyle = l[6] < plan.got ? '#ffc65c' : '#e9e4d8'; g.font = '700 ' + 25 * s + 'px "Barlow Condensed",sans-serif'; g.textAlign = l[2] > 0 ? 'left' : 'right'; g.textBaseline = 'middle'; g.fillText((l[6] < plan.got ? '✓ ' : '') + SR.t(l[1]), cx + l[2] * s, cy + l[3] * s); g.lineWidth = 2 * s; g.beginPath(); g.moveTo(cx + (l[2] + (l[2] > 0 ? -8 : 8)) * s, cy + l[3] * s); g.lineTo(cx + l[4] * s, cy + l[5] * s); g.stroke(); }); g.globalAlpha = 1; g.lineCap = 'butt'; }
    function corner(g, Wd, H, U) { var k = Math.min(1, plan.peek / .5, (4.5 - plan.peek) / .25), s = Math.min(.42 * U, H * .3 / 460), x = 30 * U + 150 * s + (SR.Hud.notch || 0), y = H * .56; if (k <= 0) return; g.globalAlpha = k * .8; g.fillStyle = '#141b1d'; g.fillRect(x - 150 * s, y - 262 * s, 300 * s, 474 * s); g.globalAlpha = k; chalk(g, x, y, s, 99); g.lineCap = 'butt'; }
    function sketch(g, Wd, H, U) {
      var s = Math.min(Wd / 1010, H * (G.cine ? .74 : .82) / 512), cx = Wd / 2, cy = H * (G.cine ? .475 : .46) + 12 * s, t = plan.t; g.globalAlpha = plan.k * .93; g.fillStyle = '#1b2224'; g.fillRect(cx - 440 * s, cy - 262 * s, 880 * s, 486 * s); g.strokeStyle = '#6b4d30'; g.lineWidth = 11 * s; g.strokeRect(cx - 440 * s, cy - 262 * s, 880 * s, 486 * s); g.globalAlpha = plan.k; chalk(g, cx, cy, s, t); names(g, cx, cy, s, t, plan.k);
    }
    return L;
  };
  function circ(x, y, r, a, b, n) { var o = []; for (var i = 0; i <= (n || 22); i++) { var t = (a || 0) + ((b == null ? 6.3 : b) - (a || 0)) * i / (n || 22); o.push(x + Math.cos(t) * r, y + Math.sin(t) * r); } return o; }
  // [when it is drawn, how long that takes, which part it belongs to, points]
  var SKETCH = [
    [.2, .8, 0, [-58, -100, -72, -40, -70, 10, -52, 48, 52, 48, 70, 10, 72, -40, 58, -100, -58, -100]], [.8, .4, 0, [-68, -30, 68, -30]], [1.0, .5, 0, [-30, -6, 30, -6, 30, 30, -30, 30, -30, -6]], [1.2, .5, 0, [-50, 50, -60, 120, -52, 196, -14, 196, -10, 120, -6, 52]], [1.4, .5, 0, [50, 50, 60, 120, 52, 196, 14, 196, 10, 120, 6, 52]],
    [2.3, .7, 1, [-60, -96, -100, -88, -120, -40, -128, 26, -96, 34, -84, -20, -72, -52]], [2.7, .4, 1, circ(-112, 4, 24)], [2.8, .4, 1, [60, -96, 100, -88, 120, -40, 134, 40, 88, 44, 84, -20, 72, -52]], [3.0, .4, 1, [92, 42, 90, 84, 136, 82, 134, 42]],
    [3.4, .7, 2, circ(0, -146, 44)], [3.8, .4, 2, circ(0, -146, 20)], [4.0, .3, 2, [-20, -146, 20, -146]], [4.1, .3, 2, [0, -166, 0, -126]], [4.2, .3, 2, [-50, -104, 50, -104]],
    [4.6, .5, 3, [-58, -96, -84, -102, -84, -196, -62, -206, -44, -196]], [4.9, .4, 3, [58, -96, 84, -102, 84, -196, 62, -206, 44, -196]], [5.1, .5, 3, [-72, -212, -80, -226, -68, -238, -78, -248]], [5.3, .5, 3, [72, -212, 80, -226, 68, -238, 78, -248]]
  ];
  Lv._mine = mine; Lv._R1 = R1;
})();
