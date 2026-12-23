/*
 * Everything loose (GB.Bits): rubble, craters, the furrow a low flight tears up, heaps where a building was, cars, trees and lamp posts.
 * Each sort is one instanced draw with a fixed number of pieces, the oldest used again.
 *
 *   Bits.chunk(x,y,z, vx,vy,vz, colour, size)     Bits.crater(x,y,z, r)     Bits.furrow(x,y,z, yaw, k)     Bits.mound(x,y,z, rx,rz, h, colour)
 *   Bits.car(x, z, yaw, colour, kind) -> car: { p, v, q, w, state: 'park' | 'fly' | 'held' | 'wreck', r }     Bits.toss(car, v, spin)     Bits.nearCar(p, r)
 *   Bits.wind(p, v): what a fast body does to the street it passes
 */
(function () {
  'use strict';
  var T = THREE, M = GB.M, W = GB.W, F = GB.FX, V3 = T.Vector3, Q4 = T.Quaternion, B = GB.Bits = { cars: [], posts: [] }, _m = new T.Matrix4(), _q = new Q4(), _q2 = new Q4(), _p = new V3(), _s = new V3(), _c = new T.Color(), UP = new V3(0, 1, 0), HIDE = new T.Matrix4().makeScale(0, 0, 0), kill = [];

  function geo(list) { // boxes and shapes merged, each with one colour. list: [geometry, matrix, [r,g,b]]
    var P = [], N = [], C = [], n = new V3(), v = new V3(), nm = new T.Matrix3(); list.forEach(function (e) { var g = e[0].index ? e[0].toNonIndexed() : e[0], p = g.attributes.position, q = g.attributes.normal; nm.getNormalMatrix(e[1]); for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(e[1]); n.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); C.push(e[2][0], e[2][1], e[2][2]); } });
    var o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return o;
  }
  B.geo = geo; var bx = function (w, h, d) { return new T.BoxGeometry(w, h, d); }, at = function (x, y, z, rx, ry, rz, s) { return new T.Matrix4().compose(new V3(x, y, z), new Q4().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new V3(s || 1, s || 1, s || 1)); }; B.at = at;
  // a lump of wall: a box with its corners knocked about
  function lump(seed) { var g = bx(1, .62, .8).toNonIndexed(), p = g.attributes.position, r = M.rng(seed), mv = {}; for (var i = 0; i < p.count; i++) { var k = [p.getX(i), p.getY(i), p.getZ(i)].map(function (v) { return v > 0 ? 1 : 0; }).join(''); mv[k] = mv[k] || [r() * .34 - .17, r() * .24 - .12, r() * .34 - .17]; p.setXYZ(i, p.getX(i) + mv[k][0], p.getY(i) + mv[k][1], p.getZ(i) + mv[k][2]); } g.computeVertexNormals(); return g; }
  function inst(g, n, opt) { opt = opt || {}; var m = new T.InstancedMesh(g, opt.mat || GB.Ink.wrap(new T.MeshLambertMaterial({ vertexColors: !!g.attributes.color }), { key: g.attributes.color ? 'v' : '' }), n); m.frustumCulled = false; m.castShadow = opt.shadow !== false; m.receiveShadow = true; for (var i = 0; i < n; i++) m.setMatrixAt(i, HIDE); if (opt.col) { m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); } m.count = 0; B.root.add(m); kill.push(m); return m; }

  // ------------------------------------------------------------------ rubble
  var CH = [], chN = 0, chI = 0, chM = [], KIND = 2;
  B.chunk = function (x, y, z, vx, vy, vz, col, s) {
    if (!chN) return; var c = CH[chI]; chI = (chI + 1) % chN; c.x = x; c.y = y; c.z = z; c.vx = vx; c.vy = vy; c.vz = vz; c.s = s; c.a = Math.random() * 6; c.w = M.rnd(-1, 1) * (4 + Math.abs(vx) + Math.abs(vz)) * .35; c.ax = Math.random() - .5; c.ay = Math.random() - .5; c.az = Math.random() - .5; var L = Math.hypot(c.ax, c.ay, c.az) || 1; c.ax /= L; c.ay /= L; c.az /= L; c.on = 1; c.t = 0; c.fl = null; var k = .86 + Math.random() * .28; c.r = col[0] * k; c.g = col[1] * k; c.b = col[2] * k; c.dirty = true;
  };
  function stepChunks(dt) {
    for (var i = 0; i < chN; i++) { var c = CH[i]; if (c.on !== 1) continue; c.t += dt; c.vy -= 21 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.w * dt; if (c.fl == null || (i + GB.R.frame & 7) === 0) c.fl = W.ground(c.x, c.z, c.y + .5, .3).y; var h = c.fl + c.s * .28; if (c.y < h) { c.y = h; if (c.vy < -7 && c.s > .7 && Math.random() < .4) F.puff(c.x, c.fl + .1, c.z, 1, { s0: .3, s1: 1.6, speed: 1.4, col: [.8, .7, .6], a: .7 }); c.vy = c.vy < -3 ? -c.vy * .24 : 0; c.vx *= .55; c.vz *= .55; c.w *= .5; if (Math.abs(c.vx) + Math.abs(c.vz) < .5 && c.vy === 0) { c.on = 2; c.dirty = true; } } }
  }
  function drawChunks() { var any = [0, 0], col = [0, 0]; for (var i = 0; i < chN; i++) { var c = CH[i], k = i % KIND, j = (i / KIND) | 0; if (!c.on || (c.on === 2 && !c.dirty)) continue; _m.compose(_p.set(c.x, c.y, c.z), _q.setFromAxisAngle(_s.set(c.ax, c.ay, c.az), c.a), _s.set(c.s, c.s, c.s)); chM[k].setMatrixAt(j, _m); any[k] = 1; if (c.dirty) { chM[k].setColorAt(j, _c.setRGB(c.r, c.g, c.b)); col[k] = 1; c.dirty = false; } } for (k = 0; k < KIND; k++) { if (any[k]) { chM[k].count = Math.ceil(chN / KIND); chM[k].instanceMatrix.needsUpdate = true; } if (col[k]) chM[k].instanceColor.needsUpdate = true; } }

  // ------------------------------------------------------------------ marks in the ground
  var ring = null, rI = 0, RN = 26, fur = null, fI = 0, FN = 220, md = null, mI = 0;
  function craterGeo() { var l = [], r = M.rng(11), UM = [.23, .11, .07], AS = [.33, .32, .40], i, a; var P = [], n = 22; for (i = 0; i < n; i++) { a = i / n * 6.2832; var b = (i + 1) / n * 6.2832, ra = .62 + (i % 2) * .1, rb = .62 + ((i + 1) % 2) * .1; P.push(0, .02, 0, Math.sin(b) * rb, .02, Math.cos(b) * rb, Math.sin(a) * ra, .02, Math.cos(a) * ra); if (i % 3 === 0) { var L = 1.1 + r() * .9, w = .05; P.push(Math.sin(a - w) * .6, .02, Math.cos(a - w) * .6, Math.sin(a + w) * .6, .02, Math.cos(a + w) * .6, Math.sin(a + (r() - .5) * .2) * L, .02, Math.cos(a) * L); } } var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); l.push([g, new T.Matrix4(), UM]);
    for (i = 0; i < 15; i++) { a = (i + r() * .5) / 15 * 6.2832; var d = .66 + r() * .18, s = .16 + r() * .14; l.push([bx(s * 1.6, .07, s * 1.3), new T.Matrix4().makeRotationY(a).multiply(at(0, .05 + r() * .05, d, -.35 - r() * .5, 0, (r() - .5) * .4)), i % 4 ? AS : UM]); } return geo(l); }
  B.crater = function (x, y, z, r) { if (!ring) return; _m.compose(_p.set(x, y + .02 + Math.random() * .02, z), _q.setFromAxisAngle(UP, Math.random() * 6.28), _s.set(r, r * .8, r)); ring.setMatrixAt(rI, _m); rI = (rI + 1) % RN; ring.count = RN; ring.instanceMatrix.needsUpdate = true; };
  B.furrow = function (x, y, z, yaw, k) { if (!fur) return; _m.compose(_p.set(x, y + .02, z), _q.setFromAxisAngle(UP, yaw), _s.set(k, k, 1 + Math.random() * .4)); fur.setMatrixAt(fI, _m); fI = (fI + 1) % FN; fur.count = FN; fur.instanceMatrix.needsUpdate = true; };
  function furrowGeo() { var UM = [.23, .11, .07], AS = [.33, .32, .40], l = [[bx(.75, .02, 1.9), at(0, 0, 0), UM]], r = M.rng(5); [-1, 1].forEach(function (s) { for (var i = 0; i < 3; i++) l.push([bx(.42 + r() * .3, .08, .5 + r() * .3), at(s * (.55 + r() * .12), .10 + r() * .08, (i - 1) * .62, (r() - .5) * .4, (r() - .5) * .8, -s * (.4 + r() * .45)), i === 1 ? UM : AS]); }); return geo(l); }
  function moundGeo() { var l = [], r = M.rng(77), i, C2 = [[.36, .17, .10], [.27, .12, .08], [.7, .62, .52], [.86, .74, .6]]; for (i = 0; i < 74; i++) { var a = r() * 6.2832, d = Math.sqrt(r()), h = Math.max(0, 1 - d * .95), s = .12 + r() * .2; l.push([lump(i + 3), at(Math.cos(a) * d * 1.1, h * r() * .75, Math.sin(a) * d * 1.1, r() * 3, r() * 3, r() * 3, s * (1.5 - d * .6)), C2[i % 4]]); } l.push([new T.ConeGeometry(1.02, .8, 11, 1, true), at(0, .32, 0), [.40, .24, .17]]); return geo(l); }
  B.mound = function (x, y, z, rx, rz, h, col) { if (!md) return; _m.compose(_p.set(x, y, z), _q.identity(), _s.set(rx, h, rz)); md.setMatrixAt(mI, _m); md.setColorAt(mI, _c.setRGB(.7 + col[0] * .3, .7 + col[1] * .3, .7 + col[2] * .3)); mI = (mI + 1) % 24; md.count = 24; md.instanceMatrix.needsUpdate = md.instanceColor.needsUpdate = true; W.addBox({ x: x, z: z, hx: rx * .55, hz: rz * .55, y0: y, y1: y + h * .45, mat: 'stone', kind: 'heap' }); };

  // ------------------------------------------------------------------ cars: 0 a small car, 1 a van, 2 a lorry, 3 a bus
  var KINDS = [[1.8, 1.45, 4.1], [2, 2.2, 5], [2.5, 3.1, 7.6], [2.6, 3.1, 11]], cm = []; B.KINDS = KINDS;
  function carGeo(k) {
    var s = KINDS[k], w = s[0], h = s[1], d = s[2], P = [1, 1, 1], G = [.12, .26, .34], D = [.10, .09, .14], C0 = [.93, .88, .76], l = [], y0 = .32;
    if (k === 0) { l.push([bx(w, .62, d), at(0, y0 + .31, 0), P]); var c = bx(w * .86, .58, d * .5), p = c.attributes.position; for (var i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * .84); p.setZ(i, p.getZ(i) * .72); } c.computeVertexNormals(); l.push([c, at(0, y0 + .9, -.12), G]); l.push([bx(w * .74, .05, d * .36), at(0, y0 + 1.2, -.12), P]); }
    else if (k === 1) { l.push([bx(w, 1.5, d * .74), at(0, y0 + .85, -d * .13), P], [bx(w, .8, d * .26), at(0, y0 + .5, d * .37), P], [bx(w * .92, .62, .9), at(0, y0 + 1.2, d * .27), G]); }
    else if (k === 2) { l.push([bx(w, 2.4, d * .7), at(0, y0 + 1.55, -d * .15), C0], [bx(w * .96, 1.9, d * .24), at(0, y0 + 1.05, d * .37), P], [bx(w * .86, .7, .1), at(0, y0 + 1.5, d * .495), G], [bx(w * 1.01, .4, d * .7), at(0, y0 + 1.55, -d * .15), P]); }
    else { l.push([bx(w, 2.5, d), at(0, y0 + 1.35, 0), P], [bx(w * 1.02, .85, d * .9), at(0, y0 + 1.75, 0), G], [bx(w * .9, 1.1, d * 1.01), at(0, y0 + 1.6, 0), G]); }
    [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { l.push([new T.CylinderGeometry(k > 1 ? .48 : .34, k > 1 ? .48 : .34, .24, 10), at(a * (w / 2 - .08), k > 1 ? .48 : .34, b * d * .31, 0, 0, Math.PI / 2), D]); }); l.push([bx(.36, .16, .06), at(a * w * .32, y0 + .42, d / 2 + .02), [1, .95, .75]], [bx(.3, .16, .06), at(a * w * .34, y0 + .42, -d / 2 - .02), [.75, .10, .08]]); });
    return geo(l);
  }
  B.car = function (x, z, yaw, col, k) { k = k || 0; var c = { kind: k, p: new V3(x, W.terrainH(x, z), z), pp: new V3(), v: new V3(), q: new Q4().setFromAxisAngle(UP, yaw), w: new V3(), state: 'park', r: KINDS[k][0] * .75, hh: KINDS[k][1] / 2, col: col, i: B.cars.filter(function (o) { return o.kind === k; }).length, dirty: true, t: 0 }; c.pp.copy(c.p); B.cars.push(c); return c; };
  B.nearCar = function (p, r, f) { var b = null, bd = r; for (var i = 0; i < B.cars.length; i++) { var c = B.cars[i]; if (c.gone || f && !f(c)) continue; var d = Math.hypot(c.p.x - p.x, c.p.y + c.hh - p.y, c.p.z - p.z) - KINDS[c.kind][2] * .3; if (d < bd) { bd = d; b = c; } } return b; };
  B.toss = function (c, v, spin) { c.state = 'fly'; c.v.copy(v); c.t = 0; var s = spin == null ? 5 : spin; c.w.set(M.rnd(-s, s), M.rnd(-s, s) * .5, M.rnd(-s, s)); c.dirty = true; };
  var th = { n: 0 };
  function stepCars(dt) {
    for (var i = 0; i < B.cars.length; i++) { var c = B.cars[i]; c.pp.copy(c.p); if (c.drive && c.state === 'park') { c.drive(c, dt); c.dirty = true; continue; } if (c.state !== 'fly') continue; c.t += dt; c.dirty = true; c.v.y -= 20 * dt; c.p.addScaledVector(c.v, dt); var wl = c.w.length(); if (wl > .01) c.q.premultiply(_q.setFromAxisAngle(_p.copy(c.w).divideScalar(wl), wl * dt));
      var sp = c.v.length(); _p.copy(c.p); _p.y += c.hh; if (c.thrown && sp > 16) { for (var j = 0, l = GB.G.foes; j < l.length; j++) { var f = l[j]; if (!f.alive || c.hitF === f) continue; if (f.c.distanceTo(_p) < f.r + c.r + 1) { c.hitF = f; GB.Combat.hit(f, 38 + c.kind * 14, { kind: 'car', dir: c.v.clone().normalize(), at: f.c.clone(), force: 30 + c.kind * 9, from: GB.G.player }); c.v.multiplyScalar(-.2); c.v.y = 5; boomCar(c); break; } } }
      if (sp > 17) { var n = GB.City.breach(_p, c.r + .5, c.v); if (n) { c.v.multiplyScalar(.62); boomCar(c); } }
      W.touch(_p, c.r, th); if (th.n) { c.p.copy(_p); c.p.y -= c.hh; var into = -(c.v.x * th.x + c.v.y * th.y + c.v.z * th.z); if (into > 0) { c.v.x += th.x * into * 1.25; c.v.y += th.y * into * 1.25; c.v.z += th.z * into * 1.25; c.v.multiplyScalar(.72); if (into > 5) { F.sparks(_p.x, _p.y - c.hh, _p.z, th.x, th.y, th.z, 9); F.chips(_p.x, _p.y, _p.z, th.x, th.y, th.z, 8, [.7, .9, 1], { speed: 7 }); if (GB.Audio) GB.Audio.at('carHit', c.p, { vol: Math.min(1, into / 18) }); if (into > 11) boomCar(c); } c.w.set(c.v.z * .5, c.w.y * .5, -c.v.x * .5); } if (c.v.length() < 1.6 && c.t > .4) { c.state = 'wreck'; c.v.set(0, 0, 0); c.thrown = false; c.hitF = null; } }
      if (c.p.y < -30) { c.state = 'wreck'; c.gone = true; }
    }
  }
  function boomCar(c) { if (c.done) return; c.done = 1; c.col = [c.col[0] * .45, c.col[1] * .42, c.col[2] * .45]; c.recol = true; F.puff(c.p.x, c.p.y + 1, c.p.z, 5, { s0: .8, s1: 4, speed: 4, col: [.32, .3, .34], a: .85, life: 1.5 }); }
  function drawCars(al) { var any = [0, 0, 0, 0]; for (var i = 0; i < B.cars.length; i++) { var c = B.cars[i]; if (!c.dirty) continue; if (c.state === 'park' && !c.drive || c.state === 'wreck') c.dirty = false; _m.compose(_p.lerpVectors(c.pp, c.p, c.state === 'held' ? 1 : al), c.q, _s.set(1, 1, 1)); if (c.state === 'fly' || c.state === 'held' || c.state === 'wreck') { _q2.copy(c.q); _s.set(0, -c.hh, 0).applyQuaternion(_q2); _p.y += c.hh; _p.add(_s); _m.setPosition(_p); } if (c.gone) _m.copy(HIDE); cm[c.kind].setMatrixAt(c.i, _m); any[c.kind] = 1; if (!c.colored || c.recol) { cm[c.kind].setColorAt(c.i, _c.setRGB(c.col[0], c.col[1], c.col[2])); cm[c.kind].instanceColor.needsUpdate = true; c.colored = true; c.recol = false; } } for (i = 0; i < 4; i++) if (any[i]) cm[i].instanceMatrix.needsUpdate = true; }

  // ------------------------------------------------------------------ trees and lamp posts: they snap
  var tr = null, lp = null, tn = 0, ln = 0;
  B.tree = function (x, z, s) { B.posts.push({ x: x, z: z, y: W.terrainH(x, z), s: s || 1, k: 0, i: tn++, up: 1, a: Math.random() * 6 }); }; B.lamp = function (x, z, a) { B.posts.push({ x: x, z: z, y: W.terrainH(x, z), s: 1, k: 1, i: ln++, up: 1, a: a || 0 }); };
  function postM(o) { _m.compose(_p.set(o.x, o.y, o.z), _q.setFromAxisAngle(UP, o.a), _s.set(o.s, o.s, o.s)); if (o.up < 1) { _q2.setFromAxisAngle(_s.set(o.fz, 0, -o.fx), (1 - o.up) * 1.5); _q.premultiply(_q2); _m.compose(_p, _q, _s.set(o.s, o.s, o.s)); } (o.k ? lp : tr).setMatrixAt(o.i, _m); (o.k ? lp : tr).instanceMatrix.needsUpdate = true; }
  function stepPosts(dt) { for (var i = 0; i < B.posts.length; i++) { var o = B.posts[i]; if (o.fall && o.up > 0) { o.up = Math.max(0, o.up - dt * (1.2 + (1 - o.up) * 4)); postM(o); } } }
  function treeGeo() { var l = [[new T.CylinderGeometry(.16, .24, 2.6, 6), at(0, 1.3, 0), [.32, .18, .12]]], G = [[.22, .50, .22], [.30, .60, .24], [.18, .42, .24]], r = M.rng(8); [[0, 3.9, 0, 1.7], [.9, 3.3, .4, 1.15], [-.8, 3.5, -.5, 1.2], [.1, 4.9, -.2, 1.15]].forEach(function (b, i) { var g = new T.IcosahedronGeometry(b[3], 1).toNonIndexed(), p = g.attributes.position, mv = {}; for (var j = 0; j < p.count; j++) { var k = [p.getX(j).toFixed(2), p.getY(j).toFixed(2), p.getZ(j).toFixed(2)].join(); var f = mv[k] = mv[k] || .86 + r() * .26; p.setXYZ(j, p.getX(j) * f, p.getY(j) * f * .9, p.getZ(j) * f); } g.computeVertexNormals(); l.push([g, at(b[0], b[1], b[2]), G[i % 3]]); }); return geo(l); }
  function lampGeo() { var D = [.13, .24, .27]; return geo([[new T.CylinderGeometry(.07, .12, 5.6, 6), at(0, 2.8, 0), D], [bx(.09, .09, 1.5), at(0, 5.5, .7), D], [bx(.34, .16, .62), at(0, 5.42, 1.4), D], [bx(.26, .08, .5), at(0, 5.32, 1.4), [1, .93, .7]]]); }

  // a body going past fast and low: cars rock or fly, trees go over, windows go
  B.sweep = function (p, v, r) {
    var sp = v.length(), i, o, d, k; if (sp < 14) return 0; for (i = 0; i < B.cars.length; i++) { var c = B.cars[i]; if (c.state === 'held' || c.gone || c.thrown) continue; d = Math.hypot(c.p.x - p.x, (c.p.y + c.hh - p.y) * 1.2, c.p.z - p.z); if (d > r + 2.5) continue; if (c.state === 'fly' && c.t < .5) continue; k = 1 - d / (r + 3); _s.set(c.p.x - p.x, 0, c.p.z - p.z).normalize(); B.toss(c, _p.copy(v).multiplyScalar(.28 + .3 * k).addScaledVector(_s, 5 + 8 * k).setY(4 + sp * .10 * k + 3), 3 + sp * .05); if (GB.Audio) GB.Audio.at('carHit', c.p, { vol: .7 }); }
    for (i = 0; i < B.posts.length; i++) { o = B.posts[i]; if (o.fall || Math.abs(o.x - p.x) > r + 2 || Math.abs(o.z - p.z) > r + 2 || p.y > o.y + 7) continue; d = Math.hypot(o.x - p.x, o.z - p.z); if (d > r + 1) continue; o.fall = 1; var L = sp; o.fx = v.x / L; o.fz = v.z / L; if (!o.k) F.chips(o.x, o.y + 4, o.z, o.fx, .3, o.fz, 16, [.28, .56, .24], { speed: 9, size: 1.8 }); else F.sparks(o.x, o.y + 5, o.z, o.fx, .3, o.fz, 8); } return 1;
  };
  // the same, outward from a blow on the ground
  B.shove = function (p, r, k) { var i, d; for (i = 0; i < B.cars.length; i++) { var c = B.cars[i]; if (c.state === 'held' || c.gone) continue; d = Math.hypot(c.p.x - p.x, c.p.y - p.y, c.p.z - p.z); if (d > r) continue; var u = 1 - d / r; _s.set(c.p.x - p.x, 0, c.p.z - p.z).normalize(); B.toss(c, _p.set(_s.x * (6 + 20 * u) * k, (4 + 12 * u) * k, _s.z * (6 + 20 * u) * k), 4); } for (i = 0; i < B.posts.length; i++) { var o = B.posts[i]; d = Math.hypot(o.x - p.x, o.z - p.z); if (o.fall || d > r * .7) continue; o.fall = 1; o.fx = (o.x - p.x) / (d || 1); o.fz = (o.z - p.z) / (d || 1); } };

  B.reset = function () { B.cars = []; B.posts = []; CH = []; chN = 0; ring = fur = md = tr = lp = null; tn = ln = rI = fI = mI = chI = 0; cm = []; chM = []; kill = []; };
  // after the level has placed its cars and trees
  B.build = function (root) {
    B.root = root; chN = GB.R.q.chunks; for (var i = 0; i < chN; i++) CH.push({ on: 0 }); for (i = 0; i < KIND; i++) chM.push(inst(lump(i + 40), Math.ceil(chN / KIND), { col: true }));
    ring = inst(craterGeo(), RN, { shadow: false }); fur = inst(furrowGeo(), FN, { shadow: false }); md = inst(moundGeo(), 24, { col: true }); for (i = 0; i < 4; i++) { var n = B.cars.filter(function (c) { return c.kind === i; }).length; cm.push(inst(carGeo(i), Math.max(1, n), { col: true })); cm[i].count = n; }
    tr = inst(treeGeo(), Math.max(1, tn)); tr.count = tn; lp = inst(lampGeo(), Math.max(1, ln)); lp.count = ln; B.posts.forEach(postM); drawCars(1);
  };
  B.step = function (dt) { stepChunks(dt); stepCars(dt); stepPosts(dt); }; B.draw = function (al) { drawChunks(); drawCars(al); };
})();
