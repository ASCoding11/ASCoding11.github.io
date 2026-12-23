/*
 * Cars at the curb. Every street of the map that has parking gets its cars, always the same ones in the same places (from the street's number),
 * hundreds of them in a few draw calls:
 *   nearer than ~24 m   real vehicles (RP.Vehicles): they can be driven, dented and shot at, and stop you
 *   up to ~60 m         the car's own far shape, one instanced mesh a type
 *   up to R.far         one plain car shape for all of them, stretched to each type's size
 * A car that was driven, moved or shot leaves its place for good (until the game starts again). Never parked: near a crossing, at a mission's car.
 *
 * RP.Parked.keep(id, x, z, r)   nobody parks within r of (x, z); keep(id) gives it back.  RP.Parked.n(): how many are drawn, [real, mid, far]
 */
(function () {
  'use strict';
  var G = RP.G, X = RP.Parked = {}, FAR = { low: 110, medium: 210, high: 300 }, MID = { low: 34, medium: 58, high: 90 }, NEAR = 24, STEP = 6.3, CAP = 700;
  var T, group, far, mids = {}, spots = [], build = null, cx = 1e9, cz = 1e9, real = new Map(), gone = {}, keeps = {}, t = 0, dirty = false, _p = {}, _m, _q, _e, _v, _s, _c;
  function R() { return RP.Roads; }
  function rnd(n) { n = Math.sin(n * 12.9898) * 43758.5453; return n - Math.floor(n); }
  function q() { return RP.R && RP.R.qname || 'medium'; }
  // which kinds, how many of each, and how full the curb is, by district (RP.Traffic.district)
  var MIX = {
      midtown: { sedan: 6, suv: 7, black: 5, big: 3, van: 6, truck: 3, hatch: 2 }, uptown: { sedan: 7, suv: 9, black: 5, big: 4, van: 2, hatch: 3, minivan: 2, sport: 1 }, village: { sedan: 8, suv: 7, van: 3, truck: 1, hatch: 6, minivan: 2, pickup: 1, sport: 1 },
      finance: { sedan: 5, suv: 5, black: 7, big: 3, van: 5, truck: 2, hatch: 1 }, china: { sedan: 6, suv: 5, van: 7, truck: 4, hatch: 3, minivan: 3 }, brooklyn: { sedan: 9, suv: 8, van: 4, truck: 2, hatch: 5, minivan: 3, pickup: 2 } },
    FULL = { midtown: 0.62, uptown: 0.86, village: 0.84, finance: 0.55, china: 0.8, brooklyn: 0.82 };
  function kindAt(d, n) { var m = MIX[d] || MIX.village, s = 0, k, w = {}; for (k in m) { w[k] = RP.Traffic.kind(k) ? m[k] : 0; s += w[k]; } n *= s; for (k in m) if ((n -= w[k]) < 0) return k; return 'sedan'; }

  // the places along one side of a street
  function side(e, left, out) {
    var end = Math.max(e.sa || 0, e.da || 0) + 7, stop = e.L - Math.max(e.sb || 0, e.db || 0) - 7, n = 0; if (stop - end < 8) return; var way = left ? !e.f.length || e.r.length ? 1 : 0 : 0, seed = e.i * 2 + (left ? 1 : 0), hyd = rnd(seed + 0.31) * (stop - end);
    for (var s = end + 2.6; s < stop - 2.6; s += STEP, n++) {
      var id = seed * 1000 + n; if (gone[id] || Math.abs(s - end - hyd) < 4) continue;                       // (a hydrant on every block: nobody parks there)
      R().at(e, s, 0, _p); var d = RP.Traffic.district(_p.x, _p.z), r = rnd(id + 0.13); if (r > (FULL[d] || 0.8)) continue;
      var k = kindAt(d, rnd(id + 0.57)), ty = RP.Traffic.kind(k), Y = RP.Vehicles.TYPES[ty]; if (!Y || Y.len > 6.6) continue; var slack = Math.max(0, (STEP - 0.7 - Y.len) / 2);
      var w = Y.wid / 2 + 0.16 + rnd(id + 0.7) * 0.16; R().at(e, s + (rnd(id + 0.9) - 0.5) * 2 * slack, left ? -(e.wl - w) : e.wr - w, _p); var x = _p.x, z = _p.z, no = false; for (var a in keeps) { var o = keeps[a]; if (Math.hypot(o.x - x, o.z - z) < o.r) no = true; } if (no) continue;
      var hex = RP.Traffic.paint(k, Y, rnd(id + 0.23)), dir = left ? (e.r.length || !e.f.length ? Math.PI : 0) : (e.f.length ? 0 : Math.PI);     // (nose the way the lane beside them runs)
      out.push({ id: id, x: x, y: _p.y || 0, z: z, yaw: _p.yaw + dir + (rnd(id + 0.41) - 0.5) * 0.05, type: ty, ty: Y, hex: hex, d: 0 });
    }
  }
  // the streets round (x, z), some at a time; then the new list takes the place of the old
  function begin(x, z) { build = { x: x, z: z, L: R().near(x, z, (FAR[q()] || 210) + 15), out: [], i: 0, seen: {} }; }
  function more(ms) {
    var t0 = performance.now(); while (build.i < build.L.length) { var e = build.L[build.i++].e; if (build.seen[e.i] || !e.park || !e.ok || e.kind !== 'street' || e.L < 30) continue; build.seen[e.i] = 1; if (e.park & 1) side(e, true, build.out); if (e.park & 2) side(e, false, build.out); if (performance.now() - t0 > ms) return; }
    var f = FAR[q()] || 210; spots = build.out.filter(function (o) { return Math.hypot(o.x - build.x, o.z - build.z) < f + 10; }); clean(); cx = build.x; cz = build.z; build = null; dirty = true;
  }
  // where streets meet at odd angles two rows can cross: the second gives way
  function clean() {
    var g = {}, out = []; spots.forEach(function (o) { var a = Math.floor(o.x / 6), b = Math.floor(o.z / 6), no = false; for (var i = a - 1; i <= a + 1 && !no; i++) for (var j = b - 1; j <= b + 1 && !no; j++) { var l = g[i + ',' + j]; if (l) for (var k = 0; k < l.length; k++) { var n = l[k], dx = n.x - o.x, dz = n.z - o.z, s = Math.sin(o.yaw), c = Math.cos(o.yaw); if (Math.abs(dx * s + dz * c) < (o.ty.len + n.ty.len) / 2 + 0.2 && Math.abs(dx * c - dz * s) < 2.1) { no = true; break; } } } if (no) return; (g[a + ',' + b] = g[a + ',' + b] || []).push(o); out.push(o); });
    spots = out;
  }

  // ------------------------------------------------------------------ drawing
  // a car in some ninety triangles, one metre long, wide and high; what is painted has a red of -1 (see `material`)
  function shape() {
    var P = [], N = [], C = [], PA = [-1, 1, 1], GL = [0.02, 0.028, 0.032], DK = [0.012, 0.012, 0.013], RE = [0.35, 0.012, 0.012], WH = [0.75, 0.75, 0.72], CH = [0.3, 0.3, 0.31];
    function quad(a, b, c, d, col) { var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; [a, b, c, a, c, d].forEach(function (p) { P.push(p[0], p[1], p[2]); N.push(n[0] / l, n[1] / l, n[2] / l); C.push(col[0], col[1], col[2]); }); }
    // the body as rings from back to front: [z, half width, bottom, top]
    var B = [[-0.5, 0.44, 0.24, 0.6], [-0.46, 0.49, 0.17, 0.64], [-0.3, 0.5, 0.15, 0.665], [0.16, 0.5, 0.15, 0.655], [0.42, 0.485, 0.17, 0.58], [0.5, 0.42, 0.22, 0.5]], i, s;
    for (i = 0; i < B.length - 1; i++) { var a = B[i], b = B[i + 1]; quad([a[1] * 0.92, a[3], a[0]], [-a[1] * 0.92, a[3], a[0]], [-b[1] * 0.92, b[3], b[0]], [b[1] * 0.92, b[3], b[0]], PA); for (s = -1; s < 2; s += 2) { var am = (a[2] + a[3]) / 2 + 0.06, bm = (b[2] + b[3]) / 2 + 0.06, U = [[a[1] * s, am, a[0]], [b[1] * s, bm, b[0]], [b[1] * 0.92 * s, b[3], b[0]], [a[1] * 0.92 * s, a[3], a[0]]], D = [[a[1] * 0.95 * s, a[2], a[0]], [b[1] * 0.95 * s, b[2], b[0]], [b[1] * s, bm, b[0]], [a[1] * s, am, a[0]]]; if (s > 0) { U.reverse(); D.reverse(); } quad(U[0], U[1], U[2], U[3], PA); quad(D[0], D[1], D[2], D[3], PA); } }
    var k = B[0], f = B[5]; quad([-k[1], k[2], k[0]], [-k[1], k[3], k[0]], [k[1], k[3], k[0]], [k[1], k[2], k[0]], PA); quad([f[1], f[2], f[0]], [f[1], f[3], f[0]], [-f[1], f[3], f[0]], [-f[1], f[2], f[0]], CH);
    // glass house and roof
    var g0 = [[0.445, 0.655, -0.37], [0.445, 0.65, 0.23]], g1 = [[0.35, 0.985, -0.24], [0.35, 0.985, 0.04]];
    for (s = -1; s < 2; s += 2) { var W = [[g0[0][0] * s, g0[0][1], g0[0][2]], [g0[1][0] * s, g0[1][1], g0[1][2]], [g1[1][0] * s, g1[1][1], g1[1][2]], [g1[0][0] * s, g1[0][1], g1[0][2]]]; if (s > 0) W.reverse(); quad(W[0], W[1], W[2], W[3], GL); }
    quad([-0.445, 0.655, -0.37], [-0.35, 0.985, -0.24], [0.35, 0.985, -0.24], [0.445, 0.655, -0.37], GL); quad([0.445, 0.65, 0.23], [0.35, 0.985, 0.04], [-0.35, 0.985, 0.04], [-0.445, 0.65, 0.23], GL); quad([0.36, 1, -0.25], [-0.36, 1, -0.25], [-0.36, 1, 0.05], [0.36, 1, 0.05], PA);
    // lamps, wheels
    [-1, 1].forEach(function (s) { var x0 = s * 0.41, x1 = s * 0.27, l = Math.min(x0, x1), r = Math.max(x0, x1); quad([l, 0.42, -0.503], [l, 0.54, -0.503], [r, 0.54, -0.503], [r, 0.42, -0.503], RE); quad([r, 0.36, 0.503], [r, 0.46, 0.503], [l, 0.46, 0.503], [l, 0.36, 0.503], WH);
      [-0.31, 0.31].forEach(function (z) { var x = 0.505 * s, w = 0.072, H = 0.44, Q = [[x, 0, z - w * 0.6], [x, 0, z + w * 0.6], [x, H * 0.3, z + w], [x, H * 0.7, z + w], [x, H, z + w * 0.6], [x, H, z - w * 0.6], [x, H * 0.7, z - w], [x, H * 0.3, z - w]]; if (s > 0) Q.reverse(); quad(Q[0], Q[1], Q[2], Q[7], DK); quad(Q[7], Q[2], Q[3], Q[6], DK); quad(Q[6], Q[3], Q[4], Q[5], DK); if (s > 0) { quad(Q[0], Q[1], Q[2], Q[3], DK); quad(Q[4], Q[5], Q[6], Q[7], DK); quad(Q[3], Q[4], Q[7], Q[0], DK); } }); });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
  }
  function material() {
    var m = RP.farMat().clone(); m.name = 'curb'; m.side = T.FrontSide;
    m.onBeforeCompile = function (sh) { sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', 'vColor = vec4(color.r < 0.0 ? instanceColor : color, 1.0);'); }; m.customProgramCacheKey = function () { return 'curb1'; }; return m;
  }
  var mat;
  function inst(geo, n, name) { var im = new T.InstancedMesh(geo, mat, n); im.name = name; im.count = 0; im.frustumCulled = false; im.matrixAutoUpdate = false; im.receiveShadow = true; im.castShadow = true; im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.instanceColor.setUsage(T.DynamicDrawUsage); group.add(im); return im; }
  function mid(type) { var o = mids[type]; if (o) return o; var s = RP.Cars.shade && RP.Cars.shade(type); return (mids[type] = s ? inst(s.geometry, 90, 'curb ' + type) : null); }
  var tint = {}; function put(im, o, far) {
    var m = far ? o.mf : o.mm; if (!m) { if (far) _s.set(o.ty.wid, o.ty.h, o.ty.len); else _s.set(1, 1, 1); _m.compose(_v.set(o.x, o.y, o.z), _q.setFromEuler(_e.set(0, o.yaw, 0)), _s); m = _m.elements.slice(); if (far) o.mf = m; else o.mm = m; }
    im.instanceMatrix.array.set(m, im.count * 16); var c = tint[o.hex] || (tint[o.hex] = new T.Color().copy(RP.col(o.hex))), k = im.count * 3, A = im.instanceColor.array; A[k] = c.r; A[k + 1] = c.g; A[k + 2] = c.b; im.count++;
  }
  function flush(im) { if (!im) return; im.visible = im.count > 0; if (!im.count) return; var a = im.instanceMatrix, c = im.instanceColor; a.clearUpdateRanges(); a.addUpdateRange(0, im.count * 16); a.needsUpdate = true; c.clearUpdateRanges(); c.addUpdateRange(0, im.count * 3); c.needsUpdate = true; }
  // only what lies in front of the camera (with some to spare: `turned` draws again long before that shows), and what is near enough for its shadow
  function draw() {
    var k, md = MID[q()] || 58, cam = RP.R.camera, C = cam.position, e = cam.matrixWorld.elements, fx = -e[8], fz = -e[10], l = Math.hypot(fx, fz), cs = Math.cos(Math.min(1.5, Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + 0.3)); far.count = 0; for (k in mids) if (mids[k]) mids[k].count = 0;
    var all = l < 0.55; if (!all) { fx /= l; fz /= l; } dx0 = fx; dz0 = fz; x0 = C.x; z0 = C.z;
    for (var i = 0; i < spots.length; i++) {
      var o = spots[i]; if (gone[o.id] || real.has(o.id)) continue; var dx = o.x - C.x, dz = o.z - C.z, d = Math.sqrt(dx * dx + dz * dz), im; if (d > 30 && !all && dx * fx + dz * fz < d * cs) continue;
      if (d < md && (im = mid(o.type)) && im.count < 90) put(im, o, false); else if (far.count < CAP) put(far, o, true);
    }
    flush(far); for (k in mids) flush(mids[k]);
  }
  var x0 = 1e9, z0 = 0, dx0 = 0, dz0 = 1;
  function turned() { var cam = RP.R.camera, C = cam.position, e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; return Math.abs(C.x - x0) + Math.abs(C.z - z0) > 4 || -(e[8] * dx0 + e[10] * dz0) / l < 0.985; }

  // ------------------------------------------------------------------ the near ones are real
  function touched(v, o) { return v.driver || v.used || v.keep || v.mission || v.dead || v.hp < 99 || Math.abs(v.v) > 0.3 || Math.hypot(v.pos.x - o.x, v.pos.z - o.z) > 0.35; }
  function swap() {
    var f = G.focus, V = RP.Vehicles, ax = f.x + (f.vx || 0) * 0.7, az = f.z + (f.vz || 0) * 0.7, out = null; real.forEach(function (r, id) {
      if (V.list.indexOf(r.v) < 0) { real.delete(id); gone[id] = 1; return; } if (touched(r.v, r.o)) { gone[id] = 1; real.delete(id); r.v.was = 1; return; }
      if (Math.min(Math.hypot(r.o.x - f.x, r.o.z - f.z), Math.hypot(r.o.x - ax, r.o.z - az)) > NEAR + 8) out = r;
    });
    if (out) { real.delete(out.o.id); V.remove(out.v); dirty = true; } if (real.size >= 22) return; var b = null, bd = NEAR;
    for (var i = 0; i < spots.length; i++) { var o = spots[i]; if (gone[o.id] || real.has(o.id)) continue; var d = Math.min(Math.hypot(o.x - f.x, o.z - f.z), Math.hypot(o.x - ax, o.z - az)); if (d < bd) { bd = d; b = o; } }
    if (!b || !RP.Collide.ready(b.x, b.z)) return; for (i = 0; i < V.list.length; i++) { var w = V.list[i]; if (!w.traffic && Math.hypot(w.pos.x - b.x, w.pos.z - b.z) < 4.6) { gone[b.id] = 1; dirty = true; return; } }       // (somebody else's car stands there)
    var v = V.spawn(b.type, b.x, b.z, b.yaw, b.hex, b.y); if (!v) return; v.parked = b.id; real.set(b.id, { v: v, o: b }); dirty = true; return true;
  }
  X.keep = function (id, x, z, r) { if (x == null) delete keeps[id]; else keeps[id] = { x: x, z: z, r: r }; if (x != null) spots = spots.filter(function (o) { return Math.hypot(o.x - x, o.z - z) >= r; }); dirty = true; cx = 1e9; };
  X.n = function () { var m = 0; for (var k in mids) if (mids[k]) m += mids[k].count; return [real.size, m, far ? far.count : 0]; };
  X.spots = function () { return spots; };

  RP.sys.add('parked', {
    order: 39,
    init: function () { T = THREE; _m = new T.Matrix4(); _q = new T.Quaternion(); _e = new T.Euler(0, 0, 0, 'YXZ'); _v = new T.Vector3(); _s = new T.Vector3(); group = new T.Group(); group.name = 'curb cars'; RP.R.scene.add(group); mat = material(); far = inst(shape(), CAP, 'curb far'); far.castShadow = false; },
    start: function () { gone = {}; real.clear(); begin(G.focus.x, G.focus.z); more(1e9); for (var i = 0; i < 14; i++) if (!swap()) break; draw(); dirty = false; },
    clear: function () { real.clear(); spots = []; build = null; cx = 1e9; keeps = {}; gone = {}; if (far) { far.count = 0; far.visible = false; for (var k in mids) if (mids[k]) mids[k].count = 0; } },
    step: function (dt) {
      if (build) more(0.6); else if (Math.hypot(G.focus.x - cx, G.focus.z - cz) > 26) begin(G.focus.x, G.focus.z);
      if ((t -= dt) < 0) { t = 0.07; swap(); }
    },
    frame: function () { if (dirty || turned()) { dirty = false; draw(); } }
  });
})();
