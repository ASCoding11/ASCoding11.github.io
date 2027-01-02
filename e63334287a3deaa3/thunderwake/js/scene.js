/*
 * What a chapter is told with (more of TW.Kit): pictures, poses, people who come along, chains, a wall of sea, save points.
 *
 *   K.scene(true, id) .. K.scene(false)  the story has the picture: bars, no HUD, foes hold still. {jump} skips it: a slide says what matters
 *                                        (js/recaps.js, by id), the world waits while it is read, and the rest of the scene runs behind it
 *   K.shot([x,y,z], [x,y,z], fov, { to: [x,y,z], at: [x,y,z], t: seconds, ease, cutOut })   a camera, which may travel. Points may be functions
 *   K.pose(man, 'sit', w)  K.poseOff(man)        a held pose for anybody who is not the hero (js/poses.js)
 *   K.along(man, { near, fight })                they keep up with the hero, watch what the hero watches, and hit what comes too close
 *   K.chain(a, b, { sag, n, r })                 iron links hung between two points (or functions). K.unchain(c)
 *   K.tide({ z, x, w, h, dir })                  a wall of water: .move(dist) .h .mesh
 *   K.keep({ x0, x1, z0, z1, deep })             where the hero may go just now (deep: how far out into the water)
 *   K.save(i)                                    a save point
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, G = TW.G, W = TW.W, F = TW.FX, V3 = T.Vector3, K = TW.Kit, v0 = new V3(), v1 = new V3(), v2 = new V3(), q0 = new T.Quaternion(), UP = new V3(0, 1, 0), Z = new V3(0, 0, 1), chains = [], tides = [];
  function pt(p) { return typeof p === 'function' ? p() : Array.isArray(p) ? new V3(p[0], p[1], p[2]) : p; }

  // ------------------------------------------------------------------ the story has the picture
  var live = false, tag = null, seen = 0, was = true;   // a scene is on · its recap · how long it has been on · {jump} was already held
  K.scene = function (on, id) {
    var P = G.player; if (P && on) { P.stopAll(); P.vel.set(0, 0, 0); } G.cine = !!on; if (on) { if (!live) { seen = 0; was = true; } tag = id || null; } live = !!on;
    if (!on) { if (G.skipping) { TW.hush(); TW.Cam.trauma = 0; G.slowT = 0; } unslide(); TW.Cam.cine = null; } TW.Hud.bars(!!on);
  };
  function unslide() { G.skipping = false; if (G.slide) { G.slide = null; TW.Hud.slide(null); } }
  // a scene can be skipped once it has been on for a moment (a jump that was under way when it began is not a wish to skip), and not while it asks something
  K.canSkip = function () { return live && G.cine && !G.noSkip && !G.skipping && !G.slide && !K.choice && seen > .6; };
  K.skip = function () {
    var r = (TW.RECAPS || {})[tag]; TW.hush(); if (!r) { G.skipping = true; return; }
    var n = 0; for (var i = 1; i < r.length; i++) n += TW.T(r[i]).length; G.slide = { t: 0, hold: true, len: 3.5 + n * .06 }; TW.Hud.slide(r, G.slide.len); if (TW.Audio) TW.Audio.play('uiTick');
  };
  K.shot = function (pos, at, fov, o) {
    o = o || {}; if (!o.ease && TW.Veil) TW.Veil.cut(); var t0 = G.time, a = pt(pos), b = o.to ? pt(o.to) : null, c = o.at ? pt(o.at) : null, p = new V3(), q = new V3(), D = o.t || 6, k = function () { var u = M.sat((G.time - t0) / D); return o.line ? u : M.smooth(u); };
    return TW.Cam.cine = { cut: o.ease ? 0 : 1, ease: o.ease, cutOut: o.cutOut, fov: fov || 45, roll: o.roll || 0, pos: function () { if (typeof pos === 'function') p.copy(pos()); else p.copy(a); if (b) p.lerp(b, k()); return p; }, at: function () { q.copy(typeof at === 'function' ? at() : pt(at)); if (c) q.lerp(c, k()); return q; } };
  };
  // where somebody's face really is (they sit, stand and slump at different heights): K.head(m) to look at, K.near(m, side, metres) to look from,
  // side being how far round from dead ahead. The look follows a moving head gently; the place it looks from stays put
  function skull(m, q) { return (m.a || m.actor).bones.Head.getWorldPosition(q); }
  K.head = function (m, dy) { var p = null, t = 0, q = new V3(); return function () { skull(m, q).y += dy == null ? .03 : dy; if (!p || p.distanceToSquared(q) > .6) p = q.clone(); else p.lerp(q, 1 - Math.exp(-2.5 * M.clamp(G.time - t, 0, .1))); t = G.time; return p; }; };
  K.near = function (m, side, d, dy) { var p = null, h = new V3(), q = new V3(); return function () { skull(m, q); if (!p || h.distanceToSquared(q) > .6) { h.copy(q); var y = m.yaw + side; p = new V3(q.x + Math.sin(y) * d, q.y + (dy == null ? .06 : dy), q.z + Math.cos(y) * d); } return p; }; };
  // one press skips, the next one goes on (or time does: nobody gets stuck on a slide). G.slide.hold is the world standing still (js/main.js)
  TW.on('drawn', function (real) {
    if (G.paused || !G.running) { was = true; return; } var d = TW.In.down('jump') || TW.In.down('use'), hit = d && !was, s = G.slide; was = d; if (live) seen += real;
    if (s) { if (s.hold) { s.t += real; if (hit && s.t > .4 || s.t > s.len) { s.hold = false; G.skipping = true; TW.Hud.slideOff(); } } }
    else if (hit && K.canSkip()) K.skip();
    TW.Hud.skipHint(K.canSkip());
  });
  K.save = function (i) { TW.Menu.checkpoint(i); };

  // ------------------------------------------------------------------ poses for everybody else
  K.pose = function (m, name, w, rate) { m._ps = m._ps || {}; for (var n in m._ps) m._ps[n].to = 0; var l = m.a.layer(name, { pose: TW.Poses.P[name], rate: rate || 5 }); l.to = w == null ? 1 : w; m._ps[name] = l; return l; };
  K.poseOff = function (m, rate) { for (var n in m._ps || {}) { m._ps[n].to = 0; if (rate) m._ps[n].rate = rate; } };
  K.now = function (m) { for (var n in m._ps || {}) m._ps[n].w = m._ps[n].to; };
  // sat on something: they stay exactly there
  K.seat = function (m, x, y, z, yaw) { m.ride = function (me) { me.pos.set(x, y, z); me.pp.copy(me.pos); me.yaw = me.want = yaw; me.a.root.position.copy(me.pos); me.a.root.rotation.y = yaw; }; m.noBlob = true; };
  K.unseat = function (m) { m.ride = null; m.noBlob = false; K.poseOff(m); };

  // ------------------------------------------------------------------ somebody who comes along
  K.along = function (m, o) {
    o = Object.assign({ near: 4.5, far: 9, fight: true, dmg: 16 }, o); m.along = o; var cool = 1, blow = null;
    m.brain = function (m, dt) {
      var P = G.player; if (!P || G.cine) { if (!m.script) m.stop(); m.strafe = false; if (m.script) m.script(m, dt); return; } cool -= dt; var d = Math.hypot(P.pos.x - m.pos.x, P.pos.z - m.pos.z), foe = null, fd = 14; G.foes.forEach(function (f) { if (!f.alive || f.ghost || f.big > 2) return; var e = Math.hypot(f.pos.x - m.pos.x, f.pos.z - m.pos.z); if (e < fd) { fd = e; foe = f; } });
      if (blow) { m.stop(); m.strafe = true; blow.t += dt; if (blow.foe.alive) m.turnTo(blow.foe.pos.x, blow.foe.pos.z); if (!blow.done && blow.t > blow.at) { blow.done = true; if (blow.foe.alive && fd < 3) { v0.subVectors(blow.foe.c, m.c).normalize(); TW.Combat.hit(blow.foe, o.dmg, { kind: 'strike', from: m.c.clone(), dir: v0.clone(), at: blow.foe.c.clone(), force: 5, mine: false }); F.puff(blow.foe.c.x, blow.foe.c.y, blow.foe.c.z, 2, { s1: .9, a: .3 }); TW.Foes.at('thud', blow.foe.c, { vol: .5 }); } } if (blow.t > blow.dur) blow = null; return; }
      if (o.fight && foe && fd < 2.3 && cool <= 0) { var a = m.a.move(M.pick(['swing', 'chop']), { speed: 1.05 }); if (a) { blow = { foe: foe, t: 0, at: a.def.hit[0] / 1.05, dur: a.dur / 1.05 }; cool = M.rnd(1.6, 2.8); return; } }
      m.strafe = !!foe && fd < 7; var spot = o.at && o.at(); if (spot) { if (Math.hypot(spot.x - m.pos.x, spot.z - m.pos.z) > .8) m.go(spot.x, spot.z, 4.6); else { m.stop(); if (spot.yaw != null) m.want = spot.yaw; } } else if (d > o.far || d > o.near && !foe) { var b = Math.atan2(m.pos.x - P.pos.x, m.pos.z - P.pos.z); m.goT2 = (m.goT2 || 0) - dt; if (m.goT2 <= 0 || !m.path) { m.goT2 = .5; m.go(P.pos.x + Math.sin(b) * o.near * .7, P.pos.z + Math.cos(b) * o.near * .7, d > o.far * 1.5 ? 6.6 : d > o.near * 1.5 ? 4.8 : 2.4); } if (d > 45 && !TW.Foes.inView(m.pos)) { m.pos.set(P.pos.x + Math.sin(TW.Cam.yaw + Math.PI) * 6, P.pos.y, P.pos.z + Math.cos(TW.Cam.yaw + Math.PI) * 6); var g = W.ground(m.pos.x, m.pos.z, P.pos.y + 1, 1); m.pos.y = g.y; m.pp.copy(m.pos); } }
      else if (foe && fd < 2.6 && !o.fight) { m.go(m.pos.x * 2 - foe.pos.x, m.pos.z * 2 - foe.pos.z, 4); } else { m.stop(); if (foe) m.turnTo(foe.pos.x, foe.pos.z); else if (d > 1) { m.aimYaw = M.clamp(M.wrap(Math.atan2(P.pos.x - m.pos.x, P.pos.z - m.pos.z) - m.yaw), -.9, .9); if (Math.abs(M.wrap(Math.atan2(P.pos.x - m.pos.x, P.pos.z - m.pos.z) - m.yaw)) > 1.5) m.turnTo(P.pos.x, P.pos.z); } }
    }; return m;
  };
  // walk a friend somewhere during a scene: yield K.walk(m, x, z, speed)
  K.walk = function (m, x, z, sp) { m.go(x, z, sp || 1.4); m.script = function () { return true; }; var t = 0; return function (dt) { t += dt || 1 / 60; if (!m.path || t > 12) { m.script = null; return true; } return false; }; };

  // ------------------------------------------------------------------ where he may go
  K.keep = function (o) {
    var P = G.player; o = Object.assign({ x0: -1e4, x1: 1e4, z0: -1e4, z1: 1e4, deep: .95 }, o); var said = -9; K.kept = o;
    P.fence = function (P) {
      var x = P.pos.x, z = P.pos.z, bx = P.pp.x, bz = P.pp.z, hit = x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1; if (hit) { P.pos.x = M.clamp(x, o.x0, o.x1); P.pos.z = M.clamp(z, o.z0, o.z1); if (o.say && G.time - said > 7) { said = G.time; TW.Hud.toast(o.say, 1); } }
      function deep(x, z) { return TW.Water.on && W.ground(x, z, P.pos.y, .5).y < TW.Water.level - o.deep; } if (P.pos.y < 3.2 + TW.Water.level && deep(P.pos.x, P.pos.z)) { if (!deep(P.pos.x, bz)) P.pos.z = bz; else if (!deep(bx, P.pos.z)) P.pos.x = bx; else if (!deep(bx, bz)) { P.pos.x = bx; P.pos.z = bz; } }
      if (P.pos.y < TW.Water.level - 2.4 && !P.dead) { F.splash(P.pos.x, 0, P.pos.z, 3); P.hurt(18, { kind: 'sea' }); var s = K.safe || K.kept.home; if (s) { P.place(s.x, null, s.z, P.yaw); P.safe = 1.5; } }
      else if (!P.S.air && P.pos.y > TW.Water.level + .4 && (P._sf = (P._sf || 0) + 1) % 40 === 0) { K.safe = K.safe2 || P.pos.clone(); K.safe2 = P.pos.clone(); }
    };
  };

  // ------------------------------------------------------------------ iron links, hanging
  var linkG = null, linkM = null, m4 = new T.Matrix4(), one = new V3(1, 1, 1), qa = new T.Quaternion(), qb = new T.Quaternion().setFromAxisAngle(Z, Math.PI / 2);
  K.chain = function (a, b, o) {
    o = Object.assign({ sag: .5, n: 22, r: .10 }, o); if (!linkG) { linkG = new T.TorusGeometry(1, .26, 5, 9); linkG.scale(.62, 1, 1); linkG.rotateX(Math.PI / 2); linkG.userData.keep = true; linkM = new T.MeshStandardMaterial({ color: TW.col('#4a4c50'), roughness: .55, metalness: .5 }); linkM.userData.keep = true; }
    var me = new T.InstancedMesh(linkG, linkM, o.n); me.frustumCulled = false; me.castShadow = !!o.shadow; TW.R.scene.add(me); var c = { a: a, b: b, o: o, mesh: me, on: true, k: 1 }; chains.push(c); return c;
  };
  K.unchain = function (c) { var i = chains.indexOf(c); if (i >= 0) chains.splice(i, 1); if (c.mesh.parent) c.mesh.parent.remove(c.mesh); c.mesh.dispose(); };
  TW.on('ribbons', function () {
    for (var i = 0; i < chains.length; i++) { var c = chains[i], n = c.o.n, A = pt(c.a), B = pt(c.b); c.mesh.visible = c.on && !!A && !!B; if (!c.mesh.visible) continue; var L = A.distanceTo(B), sg = Math.max(0, c.o.len ? Math.sqrt(Math.max(0, c.o.len * c.o.len - L * L)) * .5 : c.o.sag); for (var j = 0; j < n; j++) { var u = (j + .5) / n; v0.lerpVectors(A, B, u); v0.y -= sg * 4 * u * (1 - u); v1.subVectors(B, A); v1.y -= sg * 4 * (1 - 2 * u); v1.normalize(); qa.setFromUnitVectors(Z, v1); if (j % 2) qa.multiply(qb); if (c.o.floor) { var g = W.terrainH(v0.x, v0.z) + .06; if (v0.y < g) v0.y = g; } m4.compose(v0, qa, one.setScalar(c.o.r)); c.mesh.setMatrixAt(j, m4); } c.mesh.instanceMatrix.needsUpdate = true; }
  });

  // ------------------------------------------------------------------ the sea standing up
  K.tide = function (o) {
    o = Object.assign({ x: 0, z: 200, w: 500, h: 30, yaw: Math.PI, lean: .5 }, o); var NU = 110, NV = 18, n = (NU + 1) * (NV + 1), g = new T.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3), idx = []; for (var i = 0; i < NU; i++) for (var j = 0; j < NV; j++) { var a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setIndex(idx); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); var mt = new T.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: 0, side: T.DoubleSide }), m = new T.Mesh(g, mt); m.frustumCulled = false; m.position.set(o.x, 0, o.z); m.rotation.y = o.yaw; TW.R.scene.add(m);
    var t = { mesh: m, o: o, h: o.h, k: 1, foam: 1, dispose: function () { var i = tides.indexOf(t); if (i >= 0) tides.splice(i, 1); if (m.parent) m.parent.remove(m); g.dispose(); mt.dispose(); } }, dp = o.deep || [.012, .045, .055], md = o.mid || [.05, .17, .17], fo = o.foamCol || [.62, .7, .72];
    t.draw = function (dt) { // local: x along the crest, z the way it goes, y up
      var T0 = G.time, h = t.h * t.k, k = 0; for (var i = 0; i <= NU; i++) { var u = i / NU * 2 - 1, x = u * o.w / 2, H = h * (1 - .30 * u * u) * (1 + .13 * Math.sin(x * .035 + T0 * .35) + .07 * Math.sin(x * .11 - T0 * .9)); for (var j = 0; j <= NV; j++) { var v = j / NV, y, z; if (v < .3) { var e = v / .3; y = -2 + (H * .12 + 2) * e * e; z = H * (1.5 - 1.1 * e); } else { e = (v - .3) / .7; y = H * (.12 + .88 * Math.sin(e * Math.PI / 2)); z = H * (.4 - .62 * Math.sin(Math.min(1, e * 1.25) * Math.PI) * o.lean + (e > .8 ? (e - .8) * 1.6 * o.lean : 0)) ; } var rip = Math.sin(x * .5 + y * .9 - T0 * 3) * .10 + Math.sin(x * .23 - y * .5 - T0 * 2.1) * .2; z += rip * Math.min(1, h / 12) * 1.2 + (u * u) * h * 1.2; p[k] = x; p[k + 1] = y; p[k + 2] = z; var f = M.sat((v - .80) / .2 + .5 * (M.noise2(x * .16 + T0 * .4, v * 5) - .5)) * t.foam, st = Math.pow(M.noise2(x * .55, y * .06 + T0 * .8), 5) * 1.6 * v * t.foam, lt = Math.pow(M.sat((v - .35) / .6), 1.5); f = Math.min(1, f + st); for (var q = 0; q < 3; q++) c[k + q] = M.lerp(M.lerp(dp[q], md[q], lt), fo[q], f); k += 3; } }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals(); if (dt > 0 && t.spray !== 0) for (i = 0; i < 7; i++) { u = M.rnd(-.7, .7); v0.set(u * o.w / 2, h * (1 - .3 * u * u) * 1.02, h * .4).applyMatrix4(m.matrixWorld); F.puff(v0.x, v0.y, v0.z, 1, { s0: h * .06, s1: h * .22, speed: h * .12, a: .5, col: [.7, .76, .78], life: 1.2 }); }
    }; tides.push(t); return t;
  };
  TW.on('ribbons', function (dt) { for (var i = 0; i < tides.length; i++) if (tides[i].mesh.visible) tides[i].draw(G.paused ? 0 : dt); });

  // ------------------------------------------------------------------ small things
  // where can be walked, again, after something has opened or shut. wade: how deep they will go into the water
  K.nav = function (wade) { var w = W.water; W.water = TW.Water.level - (wade == null ? .9 : wade); W.buildNav(1); W.water = w; if (K.doors) noNav(K.doors); };
  // houses that are shut. A doorway is narrower than the squares foes walk by, so whoever stood in one could not be reached: in the long night, which has no
  // clock, for ever, and in the fights of chapters 1 and 2 he could throw from in there and nobody could come. h: a house (as in tools/world: middle, turn, length,
  // width), and d: its door (middle, turn), or, with one door in the middle of its left side, only out: from the line of the wall to the middle of its thickness
  var HOUSES = [{ x: -17, z: -3, yaw: .3, l: 11, w: 5, d: [-14.57, -3.75, .30] }, { x: 18, z: -16, yaw: -1.2, l: 9, w: 4.6, d: [16.23, -17.81, -1.15] }];
  K.shut = function (houses, root) {
    var p = TW.Props.make('plank'), src = null, ms = [], d6 = new T.Object3D(), g = new T.Object3D(); p.traverse(function (m) { if (m.isMesh && !src) src = m; }); p.updateMatrixWorld(true);
    houses.forEach(function (h) {
      var out = h.w / 2 + h.out, d = h.d || [h.x - Math.cos(h.yaw) * out, h.z + Math.sin(h.yaw) * out, h.yaw], y = W.terrainH(d[0], d[1]), i; W.addBox({ x: d[0], z: d[1], y0: y - 1, y1: y + 2.2, hx: .12, hz: .62, yaw: d[2], mat: 'wood', kind: 'wall' });
      g.position.set(d[0], y, d[1]); g.rotation.y = d[2]; g.updateMatrix();
      function board(x, y, z, wide, long, across) { d6.scale.set(wide / .18, 1.6, long / .9); if (across) d6.rotation.set(0, 0, Math.PI / 2); else d6.rotation.set(-Math.PI / 2, 0, Math.PI / 2); d6.position.set(x, y, z); d6.updateMatrix(); ms.push(new T.Matrix4().multiplyMatrices(g.matrix, d6.matrix).multiply(src.matrixWorld)); }
      for (i = 0; i < 6; i++) board(0, .97, (i - 2.5) * .205, .2, 1.94 - (i % 3) * .015);
      [-.045, .045].forEach(function (x) { board(x, .42, 0, .15, 1.2, true); board(x, 1.5, 0, .15, 1.2, true); });
    });
    var im = new T.InstancedMesh(src.geometry, src.material, ms.length); ms.forEach(function (m, i) { im.setMatrixAt(i, m); }); im.castShadow = im.receiveShadow = true; im.name = 'doors'; im.computeBoundingSphere(); root.add(im); K.doors = houses;
  };
  // nobody is put, or walks, under the roof of a house that is shut (after K.nav or W.buildNav)
  function noNav(houses) { var N = W.nav; houses.forEach(function (h) { var c = Math.cos(h.yaw), s = Math.sin(h.yaw); for (var k = 0; k < N.ok.length; k++) { var x = N.x0 + k % N.nx + .5 - h.x, z = N.z0 + (k / N.nx | 0) + .5 - h.z; if (Math.abs(c * x - s * z) < h.w / 2 + .3 && Math.abs(s * x + c * z) < h.l / 2 + .2) N.ok[k] = 0; } }); }
  K.yardNav = function (root) { K.shut(HOUSES, root); W.buildNav(1); noNav(HOUSES); };
  // a boat on land that is no part of the map is as solid as those that are (the view went inside it, and so did he). at: where it lies now; again after it has been moved
  K.hull = function (m, half, wide) { if (m._hull) m._hull.off = true; var y = W.terrainH(m.position.x, m.position.z); m._hull = W.addBox({ x: m.position.x, z: m.position.z, y0: y - .3, y1: y + .75, hx: wide || .7, hz: half || 2.4, yaw: m.rotation.y, mat: 'wood', kind: 'ship' }); };
  K.bank = function (n) { if (TW.Audio && TW.Audio.bank) TW.Audio.bank(n); };
  K.music = function (n, f) { if (TW.Audio && TW.Audio.music) TW.Audio.music(n, f); };
  // sounds of a place, all the time: K.amb({ amSea: .5, amWind: .3 })
  var amb = {}; K.amb = function (o) { for (var n in amb) if (!o[n]) { amb[n].stop(); delete amb[n]; } for (n in o) { if (!amb[n]) amb[n] = TW.Audio.loop(n); if (amb[n]) amb[n].set(o[n], 1); } };
  // the hint is up until it has been done, and not longer than a while
  K.learn = function (text, ev, sec) { var got = false, off = TW.on(ev, function () { got = true; }); TW.Hud.tip(text, sec || 14, function () { if (got) off(); return got; }); var end = G.time + (sec || 14); return function () { return got || G.time > end; }; };   /* (a lesson never holds the story up: it is let go when its tip is) */
  K.fallow = function (dist) { return function () { return !G.foes.some(function (f) { return f.alive && f.c.distanceTo(G.player.cpos) < dist; }); }; };
  var r0 = K.reset; K.reset = function () { r0(); chains.slice().forEach(K.unchain); tides.slice().forEach(function (t) { t.dispose(); }); for (var n in amb) amb[n].stop(); amb = {}; K.safe = K.safe2 = K.kept = null; live = false; unslide(); };
})();
