/*
 * The shapes of everything on wheels and keels (RP.Cars), all invented. The three cars are made here, the launch, the
 * boats, the scooter, the van and the coach in craft.js; vehicles.js says how the ones you can drive behave.
 *
 *   RP.Cars.model(type, hex)   one to drive: a THREE.Group, nose toward +z, standing on y = 0, driver on the +x side. One
 *                              child per kind of surface (paint, glass, seat, trim: everything else, coloured by corner;
 *                              tail: the brake lamps), then the steering wheel (userData.wheel) and the wheels (.wheels)
 *   RP.Cars.park(type, hex, x, y, z, yaw, {roll, s (scale), bob (afloat)})   one that stands there: in full near the camera,
 *                              one light shape far off (stream moves them between the two, finish builds them after the map)
 *   RP.Cars.Bag                a heap of triangles that ends up as smooth shapes, for anything else worth making
 *
 * How a body is made. Its outline seen from above is a smooth line round the car from the middle of the tail to the middle
 * of the nose (the other half is its mirror image). At every place along it the side is two quarter curves, from the sill
 * out to the widest line and from there up and over to the shoulder, so sides, corners, nose and tail are one skin. The
 * lid (bonnet, boot) closes the top from shoulder to shoulder, and the cabin stands in a hole in it with its windows cut
 * out as cells. Wheel arches are cut as true circles. Gaps between panels are not modelled: each corner of the skin knows
 * how far it is from the nearest gap, and the paint draws them exactly, however near or far the car is.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, PI = Math.PI, C = RP.Cars = {};
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function mid(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function unit(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }

  // ------------------------------------------------------------------ what the small parts are made of
  // colour, roughness, metalness, glow (1: a lamp that comes on with the street lamps)
  var ST = C.STYLES = {
    chrome: ['#e2e6e9', 0.13, 1, 0], steel: ['#a9afb5', 0.34, 0.9, 0], silver: ['#b9bdc1', 0.42, 0.6, 0], iron: ['#3a3d40', 0.55, 0.7, 0],
    rubber: ['#17181a', 0.72, 0, 0], tyre: ['#1c1c1d', 0.92, 0, 0], tread: ['#111112', 0.96, 0, 0], black: ['#0a0a0b', 0.95, 0, 0], shade: ['#050506', 1, 0, 0],
    plastic: ['#222326', 0.55, 0, 0], carpet: ['#241d1a', 0.98, 0, 0], canvas: ['#23211f', 0.94, 0, 0], roofing: ['#cfc6b2', 0.9, 0, 0],
    lens: ['#aeb8bc', 0.17, 1, 1], bulb: ['#f1ead6', 0.12, 0, 1.6], bowl: ['#79838a', 0.1, 1, 0.5], amber: ['#d2731a', 0.16, 0, 0.25], ruby: ['#8d1210', 0.14, 0, 0.35], white: ['#efeee6', 0.35, 0, 0],
    plate: ['#efeee6', 0.45, 0, 0], ink: ['#101113', 0.5, 0, 0], wood: ['#6d3d1c', 0.28, 0, 0], plank: ['#8b6a48', 0.78, 0, 0], oak: ['#a68355', 0.6, 0, 0], tar: ['#2a211b', 0.8, 0, 0], rope: ['#b5a27c', 0.95, 0, 0], leather: ['#ece3cf', 0.5, 0, 0], saddle: ['#2c211b', 0.48, 0, 0], case1: ['#6b4327', 0.55, 0, 0], case2: ['#3f4a3a', 0.6, 0, 0],
    blue: ['#2b5f96', 0.42, 0, 0], green: ['#2f7a63', 0.42, 0, 0], red: ['#a93a2a', 0.42, 0, 0], cream: ['#e8dfc8', 0.38, 0, 0], keel: ['#6e2f26', 0.85, 0, 0], steelgrey: ['#5f6a70', 0.5, 0, 0], net: ['#40604f', 0.96, 0, 0], cork: ['#e07a2e', 0.7, 0, 0],
    deck: ['#7c3f1c', 0.4, 0, 0], margin: ['#4c200d', 0.4, 0, 0], side: ['#5e2a12', 0.4, 0, 0], lemon: ['#e6c32e', 0.5, 0, 0], tomato: ['#c23a22', 0.42, 0, 0], orange: ['#dd8420', 0.5, 0, 0], leaf: ['#4d6b2c', 0.7, 0, 0], dial: ['#0d0e10', 0.25, 0, 0], needle: ['#e9e4d4', 0.5, 0, 0.1]
  };
  var stCol = {};
  function styleCol(s) { return stCol[s] || (stCol[s] = RP.col(ST[s][0])); }

  // ------------------------------------------------------------------ a heap of triangles
  // tri(a, b, c, kind, style): anticlockwise from outside. group() starts a new smooth surface: corners at the same place in
  // one group share a normal where the surfaces meet at less than the crease angle
  function Bag() { this.t = []; this.g = 0; }
  C.Bag = Bag;
  var GROUP = 1;
  Bag.prototype.group = function () { this.g = GROUP++; return this; };
  Bag.prototype.tri = function (a, b, c, k, s, n) { this.t.push({ p: [a, b, c], k: k, s: s, g: this.g, n: n }); };
  Bag.prototype.quad = function (a, b, c, d, k, s, n) {   // cut along its shorter diagonal
    if (dist(a, c) <= dist(b, d)) { this.tri(a, b, c, k, s, n && [n[0], n[1], n[2]]); this.tri(a, c, d, k, s, n && [n[0], n[2], n[3]]); }
    else { this.tri(a, b, d, k, s, n && [n[0], n[1], n[3]]); this.tri(b, c, d, k, s, n && [n[1], n[2], n[3]]); }
  };
  // rows of points: a surface. at(i, j) gives the kind and style of a cell ([kind, style], or null for a hole)
  Bag.prototype.sheet = function (R, at, flip) {
    for (var i = 0; i < R.length - 1; i++) for (var j = 0; j < R[i].length - 1; j++) {
      var w = typeof at === 'function' ? at(i, j) : at; if (!w) continue;
      if (flip) this.quad(R[i][j], R[i + 1][j], R[i + 1][j + 1], R[i][j + 1], w[0], w[1]); else this.quad(R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j], w[0], w[1]);
    }
    return this;
  };
  Bag.prototype.mirror = function () {   // the other half of the car
    var m = function (p) { return [-p[0], p[1], p[2]]; };
    for (var i = 0, n = this.t.length; i < n; i++) { var q = this.t[i]; this.t.push({ p: [m(q.p[0]), m(q.p[2]), m(q.p[1])], k: q.k, s: q.s, g: q.g, n: q.n && [m(q.n[0]), m(q.n[2]), m(q.n[1])], m: 1 }); }
    return this;
  };
  Bag.prototype.move = function (from, f) { for (var i = from; i < this.t.length; i++) this.t[i].p = this.t[i].p.map(f); return this; };
  // place(x, y, z, yaw, pitch, roll): a function that puts a point there (roll first, then pitch, then yaw)
  function place(x, y, z, yaw, pitch, roll) {
    var m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(pitch || 0, yaw || 0, roll || 0, 'YXZ')), new T.Vector3(1, 1, 1)), e = m.elements;
    return function (p) { return [e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]]; };
  }
  C.place = place;
  // the far shapes on Low are plainer still: square boxes, rounder things with fewer sides
  var LITE = false;
  // a box with its edges taken off, middle at 0
  Bag.prototype.rbox = function (w, h, d, r, k, s, at) {
    this.group(); var n0 = this.t.length, X = w / 2, Y = h / 2, Z = d / 2, B = this; r = LITE ? 0 : Math.min(r, X * 0.98, Y * 0.98, Z * 0.98);
    function V(ax, x, y, z) { return ax === 0 ? [x * X, y * (Y - r), z * (Z - r)] : ax === 1 ? [x * (X - r), y * Y, z * (Z - r)] : [x * (X - r), y * (Y - r), z * Z]; }
    function q(a, b, c, e) { var m = add(add(add(a, b, 1), c, 1), e, 1), nn = cross(sub(b, a), sub(c, a)); if (dot(nn, m) < 0) B.quad(a, e, c, b, k, s); else B.quad(a, b, c, e, k, s); }
    [-1, 1].forEach(function (t) {
      q(V(0, t, -1, -1), V(0, t, 1, -1), V(0, t, 1, 1), V(0, t, -1, 1)); q(V(1, -1, t, -1), V(1, 1, t, -1), V(1, 1, t, 1), V(1, -1, t, 1)); q(V(2, -1, -1, t), V(2, 1, -1, t), V(2, 1, 1, t), V(2, -1, 1, t)); if (LITE) return;
      [-1, 1].forEach(function (u) {
        q(V(0, t, u, -1), V(1, t, u, -1), V(1, t, u, 1), V(0, t, u, 1)); q(V(0, t, -1, u), V(2, t, -1, u), V(2, t, 1, u), V(0, t, 1, u)); q(V(1, -1, t, u), V(2, -1, t, u), V(2, 1, t, u), V(1, 1, t, u));
        [-1, 1].forEach(function (v) { var a = V(0, t, u, v), b = V(1, t, u, v), c = V(2, t, u, v), nn = cross(sub(b, a), sub(c, a)); if (dot(nn, a) < 0) B.tri(a, c, b, k, s); else B.tri(a, b, c, k, s); });
      });
    });
    return at ? this.move(n0, at) : this;
  };
  // turned on the x axis: prof [[radius, x], ...]; styles per piece, or one. A line going outward faces +x, one going back faces
  // outward: so a knob runs from its middle out and back, a dish from its middle out and forward
  Bag.prototype.turn = function (prof, n, k, st, at, a0, a1) {
    if (LITE) n = Math.ceil(n * 0.75); this.group(); var n0 = this.t.length, i, j, R = [], full = a0 == null; if (full) { a0 = 0; a1 = 2 * PI; }
    for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * (i === n && full ? 0 : i / n), c = Math.cos(a), s = Math.sin(a); R.push(prof.map(function (p) { return [p[1], p[0] * c, p[0] * s]; })); }
    for (i = 0; i < n; i++) for (j = 0; j < prof.length - 1; j++) {
      var S = typeof st === 'string' ? st : st[j]; if (!S) continue; var A = R[i][j], Bq = R[i][j + 1], Cq = R[i + 1][j + 1], D = R[i + 1][j];
      if (prof[j][0] < 1e-5) this.tri(A, Bq, Cq, k, S); else if (prof[j + 1][0] < 1e-5) this.tri(A, Bq, D, k, S); else this.quad(A, Bq, Cq, D, k, S);
    }
    return at ? this.move(n0, at) : this;
  };
  // a shape swept along points: sec [[across, out], ...], N the outward direction at each point. Across is to the left as the
  // line runs, seen from outside; sec goes from right to left
  Bag.prototype.sweep = function (P, N, sec, k, s, o) {
    o = o || {}; this.group(); var n = P.length, R = [], i;
    for (i = 0; i < n; i++) {
      var a = P[o.closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = P[o.closed ? (i + 1) % n : Math.min(n - 1, i + 1)], t = unit(sub(b, a)), nn = N[i], u = unit(cross(t, nn)), v = unit(cross(u, t));
      R.push(sec.map(function (q) { return add(add(P[i], u, q[0]), v, q[1]); }));
    }
    if (o.closed) R.push(R[0]);
    this.sheet(R, [k, s]);
    if (o.caps && !o.closed) [[R[0], 0], [R[n - 1], 1]].forEach(function (e) { for (var j = 1; j < sec.length - 1; j++) { if (e[1]) this.tri(e[0][0], e[0][j + 1], e[0][j], k, s); else this.tri(e[0][0], e[0][j], e[0][j + 1], k, s); } }, this);
    return this;
  };
  Bag.prototype.tube = function (P, r, n, k, s, closed) {
    if (LITE) n = 3;
    var N = P.map(function (p, i) { var a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], t = unit(sub(b, a)); return Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; }), sec = [];
    for (var i = 0; i <= n; i++) sec.push([-Math.cos(i / n * 2 * PI) * r, Math.sin(i / n * 2 * PI) * r]); return this.sweep(P, N, sec, k, s, { closed: closed });
  };

  function styleUv(q) { var st = q.s && ST[q.s]; return st ? [st[1] + (st[2] > 0.5 ? 2 : 0), st[3]] : [0, 1]; }
  // the finished shapes, one per kind: position, normal, uv and (where a style is given) colour.
  // o: crease (degrees), uv(p, tri, corner) -> [u, v], hex: a colour for a kind that has none of its own
  var HALF = 65536;
  function key(p) { return ((Math.round(p[0] * 4000) + HALF) * 131072 + (Math.round(p[1] * 4000) + HALF)) * 131072 % 9007199254740881 + Math.round(p[2] * 4000) + HALF; }
  Bag.prototype.finish = function (o) {
    o = o || {}; var cosC = Math.cos((o.crease || 38) * PI / 180), L = this.t, at = new Map(), out = {}, i, c, q;
    for (i = 0; i < L.length; i++) {
      q = L[i]; q.f = cross(sub(q.p[1], q.p[0]), sub(q.p[2], q.p[0])); var l = Math.hypot(q.f[0], q.f[1], q.f[2]); if (l < 1e-9) { q.f = null; continue; } q.u = [q.f[0] / l, q.f[1] / l, q.f[2] / l];
      for (c = 0; c < 3; c++) { var k = key(q.p[c]) + q.g * 0.37, e = at.get(k); if (!e) at.set(k, e = []); e.push(q); }
    }
    for (i = 0; i < L.length; i++) {
      q = L[i]; if (!q.f) continue; var K = o.one ? 'one' : q.k, O = out[K] || (out[K] = { p: [], n: [], u: [], c: [], ix: [], m: new Map() });
      for (c = 0; c < 3; c++) {
        var P = q.p[c], kk = key(P), E = at.get(kk + q.g * 0.37), n = [0, 0, 0]; if (q.n) n = q.n[c]; else for (var j = 0; j < E.length; j++) if (dot(E[j].u, q.u) > cosC) n = add(n, E[j].f, 1);
        n = unit(n); var st = q.s ? ST[q.s] : null, uv = o.uv ? o.uv(P, q, c) : styleUv(q), col = q.s ? styleCol(q.s) : o.hex && o.hex[q.k], lit = o.open && q.k === 'paint' ? o.open(P) : 1;
        var id = kk + '|' + Math.round(n[0] * 60) + ',' + Math.round(n[1] * 60) + ',' + Math.round(n[2] * 60) + (q.s || q.k), at2 = O.m.get(id);
        if (at2 == null) { at2 = O.p.length / 3; O.m.set(id, at2); O.p.push(P[0], P[1], P[2]); O.n.push(n[0], n[1], n[2]); O.u.push(uv[0], uv[1]); if (col) O.c.push(col.r, col.g, col.b); else O.c.push(lit, lit, lit); }
        O.ix.push(at2);
      }
    }
    var res = {}; Object.keys(out).forEach(function (K2) {
      var O2 = out[K2], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(O2.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(O2.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(O2.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(O2.c, 3));
      g.setIndex(O2.ix); g.computeBoundingSphere(); res[K2] = g;
    });
    return res;
  };

  // ------------------------------------------------------------------ smooth lines
  // a cubic B-spline held by its control points P[i] = [a, b, ...], as a function of 0 .. n - 1. neg: which numbers change
  // sign when the line carries on as its own mirror image; without it the ends carry straight on, and the line touches them
  function spline(P, neg) {
    var n = P.length, K = P[0].length;
    function g(i, k) {
      if (i >= 0 && i < n) return P[i][k]; var j = i < 0 ? -i : 2 * (n - 1) - i, e = i < 0 ? 0 : n - 1;
      return neg ? (neg.indexOf(k) >= 0 ? -P[j][k] : P[j][k]) : 2 * P[e][k] - P[j][k];
    }
    return function (u) {
      u = clamp(u, 0, n - 1); var i = Math.min(n - 2, Math.floor(u)), f = u - i, a = (1 - f) * (1 - f) * (1 - f) / 6, b = (3 * f * f * f - 6 * f * f + 4) / 6, c = (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6, d = f * f * f / 6, o = [];
      for (var k = 0; k < K; k++) o.push(a * g(i - 1, k) + b * g(i, k) + c * g(i + 1, k) + d * g(i + 2, k)); return o;
    };
  }
  C.spline = spline;
  // the line as a function of its first number, which must keep growing: byX([[z, y], ...])(z) = y
  function byX(P) { var f = spline(P), n = P.length - 1; return function (x) { return f(find(function (u) { return f(u)[0]; }, x, 0, n))[1]; }; }
  function find(f, x, a, b) { var up = f(b) > f(a); for (var i = 0; i < 19; i++) { var m = (a + b) / 2; if ((f(m) < x) === up) a = m; else b = m; } return (a + b) / 2; }

  // ------------------------------------------------------------------ the shape of a car
  // out: the outline from the middle of the tail to the middle of the nose. Each line: x, z, the height of the widest line;
  // then how far the shoulder stands in from it (x, z), its height, and how square the curve up to it is (2 round, 4 boxy);
  // then the same for the sill. lid: the height along the middle. cab: the cabin's outline at its foot (x, z) and where its
  // sides would meet the roof (x, z, height)
  var SPEC = C.SPEC = {
    spider: {
      L: 4.15, W: 1.74, R: 0.32, wb: 2.45, wide: 0.19, arch: 0.375, flare: 0.012,
      out: [
        [0, -2.075, 0.52, 0, -0.17, 0.705, 2.6, 0, -0.13, 0.30, 2.4], [0.36, -2.07, 0.52, 0, -0.17, 0.705, 2.6, 0, -0.13, 0.30, 2.4], [0.62, -2.02, 0.52, 0.05, -0.16, 0.71, 2.6, 0.02, -0.12, 0.29, 2.4],
        [0.78, -1.88, 0.52, 0.12, -0.10, 0.73, 2.6, 0.05, -0.06, 0.27, 2.4], [0.84, -1.60, 0.52, 0.17, -0.03, 0.765, 2.5, 0.07, 0, 0.235, 2.6], [0.87, -1.20, 0.52, 0.19, 0, 0.80, 2.5, 0.08, 0, 0.20, 2.8],
        [0.872, -0.75, 0.51, 0.17, 0, 0.785, 2.6, 0.085, 0, 0.185, 3], [0.868, -0.25, 0.50, 0.14, 0, 0.752, 2.8, 0.085, 0, 0.18, 3], [0.868, 0.30, 0.50, 0.14, 0, 0.752, 2.8, 0.085, 0, 0.18, 3], [0.87, 0.80, 0.51, 0.17, 0, 0.775, 2.6, 0.085, 0, 0.185, 3],
        [0.87, 1.22, 0.52, 0.20, 0, 0.79, 2.5, 0.08, 0, 0.20, 2.8], [0.85, 1.58, 0.51, 0.20, 0.04, 0.765, 2.4, 0.07, 0.02, 0.23, 2.6], [0.79, 1.86, 0.49, 0.18, 0.12, 0.72, 2.3, 0.05, 0.07, 0.265, 2.4], [0.62, 2.01, 0.47, 0.10, 0.22, 0.665, 2.2, 0.02, 0.12, 0.285, 2.4],
        [0.34, 2.07, 0.455, 0.03, 0.30, 0.62, 2.2, 0, 0.14, 0.29, 2.4], [0, 2.085, 0.45, 0, 0.32, 0.605, 2.2, 0, 0.14, 0.29, 2.4]],
      lid: [[-1.92, 0.705], [-1.6, 0.765], [-1.3, 0.792], [-1.0, 0.795], [0.36, 0.802], [0.62, 0.80], [1.0, 0.768], [1.4, 0.705], [1.78, 0.60]],
      hole: { z0: -0.99, z1: 0.37, x: 0.615, p: 7 }, bonnet: { z0: 0.56, z1: 1.70, x0: 0.56, x1: 0.44 }, boot: { z0: -1.86, z1: -1.27, x0: 0.50, x1: 0.56 },
      doors: [[-0.70, 0.40]], doorLow: 0.235, floor: 0.20
    },
    city: {
      L: 3.45, W: 1.56, R: 0.28, wb: 2.25, wide: 0.165, arch: 0.325, flare: 0.016,
      out: [
        [0, -1.72, 0.55, 0, -0.05, 0.90, 4, 0, -0.08, 0.28, 3], [0.42, -1.72, 0.55, 0, -0.05, 0.90, 4, 0, -0.08, 0.28, 3], [0.64, -1.70, 0.55, 0.03, -0.05, 0.90, 4, 0.02, -0.07, 0.27, 3], [0.735, -1.62, 0.55, 0.05, -0.03, 0.905, 4, 0.04, -0.04, 0.25, 3],
        [0.77, -1.42, 0.55, 0.06, 0, 0.91, 4, 0.06, 0, 0.22, 3], [0.78, -1.0, 0.55, 0.065, 0, 0.91, 4, 0.07, 0, 0.19, 3.2], [0.78, -0.4, 0.55, 0.065, 0, 0.905, 4, 0.07, 0, 0.18, 3.2], [0.78, 0.3, 0.55, 0.065, 0, 0.90, 4, 0.07, 0, 0.18, 3.2],
        [0.78, 0.85, 0.54, 0.07, 0, 0.89, 3.6, 0.07, 0, 0.185, 3.2], [0.775, 1.2, 0.53, 0.075, 0, 0.868, 3.4, 0.06, 0, 0.20, 3], [0.76, 1.46, 0.52, 0.075, 0.03, 0.845, 3.2, 0.05, 0.02, 0.23, 3], [0.71, 1.62, 0.51, 0.06, 0.06, 0.825, 3, 0.03, 0.06, 0.25, 3],
        [0.52, 1.70, 0.50, 0.02, 0.09, 0.815, 3, 0, 0.09, 0.27, 3], [0.26, 1.72, 0.50, 0, 0.10, 0.815, 3, 0, 0.10, 0.27, 3], [0, 1.725, 0.50, 0, 0.10, 0.815, 3, 0, 0.10, 0.27, 3]],
      lid: [[-1.67, 0.90], [-1.4, 0.92], [0.5, 0.945], [0.8, 0.94], [1.1, 0.918], [1.4, 0.875], [1.63, 0.812]],
      cab: [[0, -1.645, 0, -1.30, 1.385], [0.38, -1.64, 0.34, -1.295, 1.385], [0.585, -1.60, 0.49, -1.265, 1.38], [0.67, -1.47, 0.565, -1.17, 1.375], [0.69, -1.15, 0.585, -0.95, 1.38], [0.69, -0.6, 0.59, -0.55, 1.393], [0.69, -0.1, 0.59, -0.12, 1.398],
        [0.688, 0.32, 0.585, 0.05, 1.392], [0.675, 0.62, 0.57, 0.17, 1.38], [0.60, 0.78, 0.49, 0.26, 1.375], [0.38, 0.845, 0.31, 0.295, 1.375], [0, 0.87, 0, 0.31, 1.375]],
      crown: 0.045, fillet: 0.075, bonnet: { z0: 0.90, z1: 1.56, x0: 0.60, x1: 0.56 }, doors: [[-0.36, 0.72]], doorLow: 0.245, floor: 0.23,
      glass: [{ x0: 0.575, x1: 0 }, { z0: -0.31, z1: 0.52 }, { z0: -1.30, z1: -0.40 }, { x0: 0.545, x1: 0, back: true }]
    },
    berlina: {
      L: 4.4, W: 1.76, R: 0.31, wb: 2.7, wide: 0.19, arch: 0.36, flare: 0.012,
      out: [
        [0, -2.2, 0.60, 0, -0.07, 0.905, 3.6, 0, -0.10, 0.31, 3], [0.50, -2.195, 0.60, 0, -0.07, 0.905, 3.6, 0, -0.10, 0.31, 3], [0.73, -2.17, 0.60, 0.04, -0.06, 0.91, 3.6, 0.02, -0.08, 0.30, 3], [0.83, -2.05, 0.60, 0.07, -0.03, 0.925, 3.8, 0.05, -0.04, 0.27, 3],
        [0.865, -1.75, 0.59, 0.08, 0, 0.945, 4, 0.07, 0, 0.235, 3], [0.88, -1.30, 0.58, 0.085, 0, 0.955, 4, 0.08, 0, 0.20, 3.2], [0.88, -0.6, 0.57, 0.08, 0, 0.95, 4, 0.08, 0, 0.19, 3.2], [0.88, 0.2, 0.57, 0.08, 0, 0.945, 4, 0.08, 0, 0.19, 3.2],
        [0.88, 0.95, 0.57, 0.085, 0, 0.935, 4, 0.08, 0, 0.195, 3.2], [0.878, 1.45, 0.565, 0.09, 0, 0.915, 3.8, 0.075, 0, 0.21, 3], [0.865, 1.85, 0.56, 0.09, 0.02, 0.89, 3.6, 0.06, 0.02, 0.24, 3], [0.82, 2.09, 0.55, 0.07, 0.05, 0.872, 3.4, 0.04, 0.05, 0.27, 3],
        [0.66, 2.18, 0.545, 0.02, 0.08, 0.862, 3.4, 0.01, 0.08, 0.29, 3], [0.36, 2.198, 0.54, 0, 0.09, 0.862, 3.4, 0, 0.09, 0.30, 3], [0, 2.2, 0.54, 0, 0.09, 0.862, 3.4, 0, 0.09, 0.30, 3]],
      lid: [[-2.14, 0.905], [-1.85, 0.945], [-1.45, 0.962], [-1.2, 0.965], [0.9, 0.972], [1.2, 0.965], [1.6, 0.94], [1.95, 0.895], [2.12, 0.86]],
      cab: [[0, -1.40, 0, -0.86, 1.415], [0.42, -1.395, 0.35, -0.855, 1.415], [0.66, -1.36, 0.51, -0.835, 1.41], [0.75, -1.24, 0.585, -0.76, 1.405], [0.768, -1.0, 0.605, -0.65, 1.408], [0.77, -0.6, 0.61, -0.45, 1.415], [0.77, -0.12, 0.61, -0.12, 1.42],
        [0.768, 0.40, 0.607, 0.12, 1.415], [0.755, 0.80, 0.595, 0.32, 1.405], [0.67, 1.00, 0.51, 0.42, 1.40], [0.42, 1.07, 0.33, 0.465, 1.40], [0, 1.10, 0, 0.48, 1.40]],
      crown: 0.045, fillet: 0.08, bonnet: { z0: 1.14, z1: 2.06, x0: 0.68, x1: 0.64 }, boot: { z0: -2.08, z1: -1.46, x0: 0.62, x1: 0.62 }, doors: [[-1.06, -0.12], [-0.12, 0.84]], doorLow: 0.25, floor: 0.23,
      glass: [{ x0: 0.655, x1: 0 }, { z0: -0.075, z1: 0.70 }, { z0: -0.93, z1: -0.165 }, { x0: 0.63, x1: 0, back: true }]
    }
  };

  // ------------------------------------------------------------------ the skin
  function Shape(sp) {
    var S = this, n = sp.out.length - 1, raw = spline(sp.out, [0, 3, 7]), mx = 0, z0 = 0, z1 = 0, u, q;
    for (u = 0; u <= n; u += 0.02) { q = raw(u); mx = Math.max(mx, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
    var kx = sp.W / 2 / mx, kz = sp.L / (z1 - z0), oz = -(z0 + z1) / 2; S.n = n; S.sp = sp; S.wz = sp.wb ? [sp.wb / 2, -sp.wb / 2] : [];
    function col(t) { var c = raw(t); c[0] *= kx; c[1] = (c[1] + oz) * kz; c[3] *= kx; c[7] *= kx; return c; }
    var N8 = 64, tab = []; for (var i = 0; i <= n * N8; i++) tab.push(col(i / N8)[1]);
    S.tz = function (z) { var a = 0, b = n * N8; while (b - a > 1) { var m = (a + b) >> 1; if (tab[m] < z) a = m; else b = m; } return (a + clamp((z - tab[a]) / (tab[b] - tab[a] || 1), 0, 1)) / N8; };   // where along the outline it is this far forward
    // a point on the side: v 0 the sill, 0.5 the widest line, 1 the shoulder
    S.wall = function (t, v) {
      var c = col(t), up = v >= 0.5, f = Math.abs(v * 2 - 1) * PI / 2, e = up ? c[6] : c[10], cs = Math.cos(f), sn = Math.sin(f), r = Math.pow(Math.pow(cs, e) + Math.pow(sn, e), -1 / e), X = r * cs, Y = r * sn;
      var ix = up ? c[3] : c[7], iz = up ? c[4] : c[8], sh = up ? S.tip(iz) : 0, y = c[2] + sh + ((up ? c[5] : c[9]) - c[2] - sh) * Y - sh * X, x = c[0] - ix * (1 - X), z = c[1] - iz * (1 - X);
      if (sp.flare) for (var w = 0; w < S.wz.length; w++) { var d = Math.hypot(z - S.wz[w], y - sp.R) - sp.arch; x += sp.flare * Math.exp(-Math.pow(Math.max(0, d) / 0.055, 2)) * clamp(c[0] / 0.6, 0, 1); }   // the lip round each arch stands out a little
      return [x, y, z];
    };
    var slope = [0, 0]; S.tip = function (iz) { return iz > 0 ? slope[1] * iz : -slope[0] * iz; };   // (the lid goes down toward the nose and the tail: the curve over the edge starts off just as steep)
    S.vAt = function (t, y) {
      var c = col(t), up = y >= c[2], sh = up ? S.tip(c[4]) : 0, H = (up ? c[5] : c[9]) - c[2], e = up ? c[6] : c[10], Y = Math.min(1, Math.abs((y - c[2]) / H)), X = function (q) { return Math.pow(Math.max(0, 1 - Math.pow(q, e)), 1 / e); };
      if (sh > 1e-4) { var a = 0, b = 1; for (var k = 0; k < 16; k++) { var m = (a + b) / 2; if (sh + (H - sh) * m - sh * X(m) < y - c[2]) a = m; else b = m; } Y = (a + b) / 2; }
      var f = Math.atan2(Y, X(Y)) / PI; return up ? 0.5 + f : 0.5 - f;
    };
    S.normal = function (t, v) { var e = 0.004, a = S.wall(Math.max(0, t - e * 6), v), b = S.wall(Math.min(n, t + e * 6), v), c = S.wall(t, Math.max(0, v - e)), d = S.wall(t, Math.min(1, v + e)); return unit(cross(sub(d, c), sub(b, a))); };
    // the height of the cut-out over a wheel at z (0: none there)
    S.archY = function (z) { for (var w = 0; w < S.wz.length; w++) { var d = Math.abs(z - S.wz[w]); if (d < sp.arch) return sp.R + Math.sqrt(sp.arch * sp.arch - d * d); } return 0; };
    // on the nose or the tail, at x and height y: { p, n, t, v }
    var tn = S.tz(sp.L / 2 - 0.34), tt = S.tz(-sp.L / 2 + 0.34);
    S.end = function (x, y, back) {
      var sg = x < 0 ? -1 : 1, t = find(function (t2) { return S.wall(t2, S.vAt(t2, y))[0]; }, Math.abs(x), back ? tt : tn, back ? 0 : n), v = S.vAt(t, y), p = S.wall(t, v), m = S.normal(t, v);
      if (Math.abs(x) < 1e-4) { p[0] = 0; m = unit([0, m[1], m[2]]); } return { p: [p[0] * sg, p[1], p[2]], n: [m[0] * sg, m[1], m[2]], t: t, v: v };
    };
    // the same for any height: over the shoulder it is on the lid
    S.face = function (x, y, back) {
      var sg = x < 0 ? -1 : 1, ax = Math.abs(x), t = find(function (t2) { return S.wall(t2, 1)[0]; }, ax, back ? tt : tn, back ? 0 : n), w = S.wall(t, 1); if (y <= w[1]) return S.end(x, y, back);
      var h = function (z) { return S.lidAt(ax, z); }, z = find(h, y, w[2], w[2] + (back ? 0.7 : -0.7)), e = 0.01, m = unit([-(S.lidAt(ax + e, z) - S.lidAt(ax - e, z)) / (2 * e) * sg, 1, -(h(z + e) - h(z - e)) / (2 * e)]); return { p: [x, y, z], n: m };
    };
    // the top, from shoulder to shoulder: the height at x, z between two shoulders at (xs, ys)
    var Y = byX(sp.lid), ze = S.wall(n, 1), zs = S.wall(0, 1), dF = ze[1] - Y(ze[2]), dR = zs[1] - Y(zs[2]); slope = [Math.max(0, (Y(zs[2] + 0.05) - Y(zs[2])) / 0.05), Math.max(0, (Y(ze[2] - 0.05) - Y(ze[2])) / 0.05)];
    S.lidY = function (x, z, xs, ys) {
      var c = Y(z) + dF * sstep(ze[2] - 0.4, ze[2], z) + dR * sstep(zs[2] + 0.4, zs[2], z), q2 = xs > 1e-5 ? clamp(Math.abs(x) / xs, 0, 1) : 1;
      return ys + (c - ys) * (1 - Math.pow(q2, 2.6));
    };
    S.lidAt = function (x, z) { var w = S.wall(S.tz(z), 1); return S.lidY(x, z, w[0], w[1]); };   // (near enough where the shoulder runs straight on)
    if (sp.cab) S.cab = new Cabin(S, sp);
  }
  // the cabin: v 0 at its foot, 1 where the roof starts
  function Cabin(S, sp) {
    var G = this, n = sp.cab.length - 1, raw = spline(sp.cab, [0, 2]), fl = sp.fillet; G.n = n;
    var inn = function (t) { var a = raw(Math.max(0, t - 0.02)), b = raw(Math.min(n, t + 0.02)), dx = b[2] - a[2], dz = b[3] - a[3], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };   // toward the inside, seen from above
    G.foot = function (t) { var c = raw(t); return [c[0], S.lidAt(c[0], c[1]) - 0.012, c[1]]; };
    G.at = function (t, v) {
      var c = raw(t), F = G.foot(t), E = [c[2], c[4], c[3]], d = unit(sub(E, F)), len = dist(E, F), i2 = inn(t), k = v / 0.84, p;
      if (k <= 1) { p = add(F, d, (len - fl) * k); var o = 0.016 * 4 * k * (1 - k) * 0.9; return [p[0] - i2[0] * o, p[1], p[2] - i2[1] * o]; }
      k = (v - 0.84) / 0.16; var A = add(E, d, -fl), Bq = [E[0] + i2[0] * fl, E[1], E[2] + i2[1] * fl]; return add(add(add([0, 0, 0], A, (1 - k) * (1 - k)), E, 2 * k * (1 - k)), Bq, k * k);
    };
    G.normal = function (t, v) { var a = G.at(Math.max(0, t - 0.03), v), b = G.at(Math.min(n, t + 0.03), v), c = G.at(t, Math.max(0, v - 0.02)), d = G.at(t, Math.min(1, v + 0.02)); return unit(cross(sub(d, c), sub(b, a))); };
    G.tz = function (z) { return find(function (t) { return raw(t)[1]; }, z, 0, n); };
    G.tx = function (x, back) { var m = n / 2, a = back ? 0 : n; for (var i = 0; i < 200; i++) { var t = back ? i / 200 * m : n - i / 200 * m; if (raw(t)[0] >= x) { a = t; break; } } return a; };
    G.xAt = function (z) { return raw(G.tz(z))[0]; }; G.z0 = raw(0)[1]; G.z1 = raw(n)[1];
  }

  function uniq(L, gap) { L.sort(function (a, b) { return a - b; }); return L.filter(function (x, i) { return !i || x - L[i - 1] > gap; }); }

  // the painted skin, its glass, and what shows through it. D: 2 close up, 1 close up on Low (phones), 0 far away
  function by(D, a, b, c) { return D > 1 ? a : D ? b : c; }
  function lo(a, b) { return LITE ? b : a; }
  C.lo = lo;   // (for craft.js)
  function skin(B, S, D, seams) {
    var sp = S.sp, n = S.n, i, j, k, w, t, L = sp.L, ts = [], must = [], hole = sp.hole;
    // ---- where to cut the side into columns: evenly, closer round the corners, exactly round the arches, at the doors
    var ns = by(D, 3, 2, 1); for (i = 0; i <= n * ns; i++) ts.push(i / ns);
    var na = by(D, 16, 10, lo(6, 4)); S.wz.forEach(function (z) { for (i = 0; i <= na; i++) must.push(S.tz(z + Math.cos(PI * i / na) * sp.arch * 0.99995)); must.push(S.tz(z - sp.arch - 0.04), S.tz(z + sp.arch + 0.04)); });
    if (D) sp.doors.forEach(function (d) { must.push(S.tz(d[0]), S.tz(d[1])); });
    // (the lid is cut at the same places: where the bonnet and boot start and end, and the hole for the cabin)
    var h0 = hole ? hole.z0 : S.cab.z0 + 0.03, h1 = hole ? hole.z1 : S.cab.z1 - 0.03;
    function lidT(z) { return find(function (t2) { return S.wall(t2, 1)[2]; }, z, 0, n); }
    [h0, h1].forEach(function (z, e) { var sg = e ? -1 : 1; (D ? [0, 0.006, 0.02, 0.05, 0.1] : [0, 0.03, 0.1]).forEach(function (d) { must.push(lidT(z + sg * d)); }); });
    if (D && sp.bonnet) must.push(lidT(sp.bonnet.z0), lidT(sp.bonnet.z1)); if (D && sp.boot) must.push(lidT(sp.boot.z0), lidT(sp.boot.z1));
    ts = ts.filter(function (a) { return !must.some(function (b) { return Math.abs(a - b) < by(D, 0.09, 0.16, 0.3); }); }); ts = uniq(ts.concat(must, [0, n]), 0.0015);
    var vs = by(D, [0, 0.1, 0.22, 0.36, 0.5, 0.6, 0.68, 0.735, 0.78, 0.825, 0.88, 0.94, 1], [0, 0.1, 0.3, 0.5, 0.64, 0.73, 0.8, 0.88, 1], lo([0, 0.25, 0.5, 0.7, 0.8, 1], [0, 0.45, 0.76, 1]));
    // how far from the middle the hole for the cabin reaches
    var half = hole ? function (z) { var q = Math.abs((z - (h0 + h1) / 2) / ((h1 - h0) / 2)); return q >= 1 ? 0 : hole.x * Math.pow(1 - Math.pow(q, hole.p), 1 / hole.p); } : function (z) { return z <= h0 || z >= h1 ? 0 : S.cab.xAt(clamp(z, S.cab.z0, S.cab.z1)) - 0.015; };
    var cols = ts.map(function (t2) {
      var y = S.archY(S.wall(t2, 0.3)[2]), v0 = 0, side = S.wall(t2, 0)[0] > 0.45; if (y && side && y > S.wall(t2, 0)[1] + 0.002) v0 = S.vAt(t2, y);
      var vd = S.vAt(t2, sp.doorLow), r1 = vd > v0 + 0.015 ? vd : lerp(v0, 1, 0.05); return vs.map(function (v, k3) { return S.wall(t2, !D ? lerp(v0, 1, v) : k3 < 2 ? (k3 ? r1 : v0) : Math.max(lerp(v0, 1, v), r1 + 0.02 * (k3 - 1))); });
    });
    B.group(); var g = B.g; if (D) gaps();
    B.sheet(cols, ['paint']);
    // ---- the lid: strips across the car at each column, as far in as the hole
    var nl = by(D, 7, 5, lo(3, 1)), lidR = cols.map(function (c, ci) {
      var e = c[c.length - 1], xs = e[0], z = e[2], xh = Math.min(half(z), xs * 0.97), row = [], xl = null, b = z >= 0 ? sp.bonnet : sp.boot;
      if (b && D) xl = lerp(b.x0, b.x1, clamp((z - b.z0) / (b.z1 - b.z0), 0, 1));
      for (k = 0; k <= nl; k++) { var x; if (xl != null && xh === 0 && xs > xl + 0.03) x = k <= 2 ? lerp(xs, xl, k / 2) : lerp(xl, 0, (k - 2) / (nl - 2)); else x = lerp(xs, xh, k / nl); row.push([x, S.lidY(x, z, xs, e[1]), z]); }
      return row;
    });
    B.g = g; B.sheet(lidR, ['paint']);
    // ---- under the car, inside the arches
    B.group(); if (!LITE) B.sheet(cols.map(function (c) { var x = c[0][0], y = c[0][1], z = c[0][2], u = sp.floor - 0.03, a = S.archY(z); return a && y > a - 0.01 && x > 0.4 ? [[0, u, z], [x - sp.wide - 0.09, u, z]] : [[0, Math.max(u, y - 0.02), z], [Math.max(0, x - 0.10), Math.max(u, y - 0.02), z], [Math.max(0, x - 0.012), y, z]]; }).map(function (r) { return r.length === 3 ? r : [r[0], r[1], r[1]]; }), ['trim', 'shade']);
    S.wz.forEach(function (z0) {
      var A = [], In = [], P = [], N = [], m = by(D, 14, 9, lo(5, 4)), x1 = 0; for (i = 0; i <= m; i++) { var a = PI * i / m, z = z0 + Math.cos(a) * sp.arch * 0.9999, y = sp.R + Math.sin(a) * sp.arch, tt = S.tz(z), yb = S.wall(tt, 0)[1]; y = Math.max(y, yb); var p = S.wall(tt, S.vAt(tt, y)); A.push(p); In.push([p[0] - sp.wide - 0.1, p[1], p[2]]); P.push(p); N.push(S.normal(tt, S.vAt(tt, y))); x1 = p[0] - sp.wide - 0.1; }
      B.group(); B.sheet([A, In], ['trim', 'black'], true);
      var fan = [x1, sp.R * 0.7, z0]; for (i = 0; i < m; i++) B.tri(In[i + 1], In[i], fan, 'trim', 'shade');
      if (D > 1) B.sweep(P, N, [[-0.008, -0.012], [-0.008, 0.004], [0.004, 0.005], [0.012, -0.004]], 'paint');   // the rolled edge
    });
    // ---- the gaps between panels
    function edge(f, a, b, m) { var o = []; for (var q = 0; q <= m; q++) o.push(f(lerp(a, b, q / m))); return o; }
    function along(L2) { L2.along = true; seams.push(L2); }
    function shoulderIn(z) { var e = S.wall(lidT(z), 1), xh = half(z), o = []; for (var q = 0; q <= 6; q++) { var x = lerp(e[0], Math.min(xh, e[0]), q / 6); o.push([x, S.lidY(x, z, e[0], e[1]), z]); } return o; }
    function gaps() {
      sp.doors.forEach(function (d) {
        d.forEach(function (z) { t = S.tz(z); var v0 = S.vAt(t, sp.doorLow), ay = S.archY(z); if (ay > sp.doorLow) v0 = S.vAt(t, ay); seams.push(edge(function (v) { return S.wall(t, v); }, v0, 1, 14)); seams.push(shoulderIn(S.wall(t, 1)[2])); });
        along(edge(function (z) { var q = S.tz(z); return S.wall(q, S.vAt(q, sp.doorLow)); }, d[0], d[1], 16));
      });
      [sp.bonnet, sp.boot].forEach(function (b, e) {
        if (!b) return; var f = function (z) { var x = lerp(b.x0, b.x1, clamp((z - b.z0) / (b.z1 - b.z0), 0, 1)), h = S.wall(lidT(z), 1); return [x, S.lidY(x, z, h[0], h[1]), z]; };
        along(edge(f, b.z0, b.z1, 20)); (e ? [b.z0, b.z1] : [b.z1, b.z0]).forEach(function (z) { var x = f(z)[0], h = S.wall(lidT(z), 1); seams.push(edge(function (x2) { return [x2, S.lidY(x2, z, h[0], h[1]), z]; }, 0, x, 10)); });
      });
    }
    // ---- the hole's edge, for the insides
    var rim = []; cols.forEach(function (c, ci) { var z = c[c.length - 1][2]; if (z >= h0 - 1e-4 && z <= h1 + 1e-4) rim.push(lidR[ci][nl]); });
    return { rim: rim, half: half, h0: h0, h1: h1, lidT: lidT };
  }

  // the cabin's skin with its windows, and a frame round each
  function cabin(B, S, D, seams) {
    var K1 = S.sp.top ? 'trim' : 'paint', K2 = S.sp.top || undefined, G = S.cab, sp = S.sp, n = G.n, i, j, W = sp.glass.map(function (w) {
      var a = w.z0 != null ? G.tz(w.z0) : w.back ? 0 : G.tx(w.x0), b = w.z0 != null ? G.tz(w.z1) : w.back ? G.tx(w.x0, true) : n; return { a: a, b: b, ca: !(w.back), cb: !(w.x0 != null && !w.back) };
    });
    // each window: its two corners' roundings are two steps wide
    function step(t, d) { var p = G.at(t, 0.4), u = 0.05; while (dist(p, G.at(t + Math.sign(d) * u, 0.4)) < Math.abs(d) && u < 1.5) u += 0.02; return t + Math.sign(d) * u; }
    var ts = [], v0 = 0.10, v1 = 0.80, dv = 0.052; if (!D) dv = 0; W.forEach(function (w) { ts.push(w.a, w.b); if (D) { w.a1 = step(w.a, 0.016); w.a2 = step(w.a, 0.05); w.b1 = step(w.b, -0.016); w.b2 = step(w.b, -0.05); if (w.ca) ts.push(w.a1, w.a2); if (w.cb) ts.push(w.b1, w.b2); } });
    var base = [], ns = by(D, 3, 2, 1); for (i = 0; i <= n * ns; i++) base.push(i / ns); ts = uniq(base.filter(function (a) { return !ts.some(function (b) { return Math.abs(a - b) < (D ? 0.1 : 0.45); }); }).concat(ts, [0, n]), 1e-5);
    var vs = by(D, [0, v0, v0 + dv * 0.32, v0 + dv, 0.34, 0.55, v1 - dv, v1 - dv * 0.32, v1, 0.84, 0.88, 0.92, 0.96, 1], [0, v0, v0 + dv * 0.32, v0 + dv, 0.45, v1 - dv, v1 - dv * 0.32, v1, 0.84, 0.9, 1], [0, v0, v1, 0.9, 1]);
    var R = ts.map(function (t) { return vs.map(function (v) { return G.at(t, v); }); });
    B.group(); var g = B.g, r0 = 1, r1 = vs.indexOf(v1) - 1;
    for (i = 0; i < ts.length - 1; i++) for (j = 0; j < vs.length - 1; j++) {
      var a = R[i][j], b = R[i][j + 1], c = R[i + 1][j + 1], d = R[i + 1][j], tm = (ts[i] + ts[i + 1]) / 2, w = null; W.forEach(function (q) { if (tm > q.a && tm < q.b) w = q; });
      if (!w || j < r0 || j > r1) { B.quad(a, b, c, d, K1, K2); continue; }
      if (!D) { B.quad(a, b, c, d, 'glass'); continue; }
      // a rounded corner: the outermost cell is paint, its two neighbours are cut across
      var ea = !w.ca ? 9 : tm < w.a1 ? 0 : tm < w.a2 ? 1 : 9, eb = !w.cb ? 9 : tm > w.b1 ? 0 : tm > w.b2 ? 1 : 9, ej = j === r0 ? 0 : j === r0 + 1 ? 1 : j === r1 ? 0 : j === r1 - 1 ? 1 : 9, low = j < r0 + 2, e = Math.min(ea, eb), left = ea < eb;
      if (e + ej === 0) B.quad(a, b, c, d, K1, K2);
      else if (e + ej === 1) {   // which corner of this cell lies outside
        var out = left ? (low ? 0 : 1) : (low ? 3 : 2), q4 = [a, b, c, d], o0 = q4[out], o1 = q4[(out + 1) % 4], o2 = q4[(out + 2) % 4], o3 = q4[(out + 3) % 4]; B.tri(o0, o1, o3, K1, K2); B.tri(o1, o2, o3, 'glass');
      } else B.quad(a, b, c, d, 'glass');
    }
    // the roof
    var nl = by(D, 6, 4, lo(2, 1)), roof = R.map(function (c) { var e = c[c.length - 1], row = []; for (var k = 0; k <= nl; k++) { var x = e[0] * (1 - k / nl), q = e[0] > 1e-5 ? x / e[0] : 1; row.push([x, e[1] + sp.crown * (1 - Math.pow(q, 2.4)) * roofEase(e[2]), e[2]]); } return row; });
    function roofEase(z) { var za = G.at(0, 1)[2], zb = G.at(n, 1)[2], q = clamp((z - za) / (zb - za), 0, 1); return Math.pow(4 * q * (1 - q), 0.45); }
    B.g = g; B.sheet(roof, [K1, K2]);
    // the frames: a dark seal with a bright strip on it
    if (D) W.forEach(function (w) {
      var P = [], N = [], C2 = { closed: w.ca && w.cb }; function go(t, v) { P.push(G.at(t, v)); N.push(G.normal(t, v)); }
      function along(t0, t1, v) { var m = Math.max(2, Math.round(Math.abs(t1 - t0) * 3)); for (var q = 0; q <= m; q++) go(lerp(t0, t1, q / m), v); } function up(t, va, vb) { for (var q = 1; q < 4; q++) go(t, lerp(va, vb, q / 4)); }
      if (C2.closed) { along(w.a2, w.b2, v0); go(w.b1, v0 + dv * 0.32); go(w.b, v0 + dv); up(w.b, v0 + dv, v1 - dv); go(w.b, v1 - dv); go(w.b1, v1 - dv * 0.32); along(w.b2, w.a2, v1); go(w.a1, v1 - dv * 0.32); go(w.a, v1 - dv); up(w.a, v1 - dv, v0 + dv); go(w.a, v0 + dv); go(w.a1, v0 + dv * 0.32); }
      else if (w.ca) { along(n, w.a2, v1); go(w.a1, v1 - dv * 0.32); go(w.a, v1 - dv); up(w.a, v1 - dv, v0 + dv); go(w.a, v0 + dv); go(w.a1, v0 + dv * 0.32); along(w.a2, n, v0); }
      else { along(0, w.b2, v0); go(w.b1, v0 + dv * 0.32); go(w.b, v0 + dv); up(w.b, v0 + dv, v1 - dv); go(w.b, v1 - dv); go(w.b1, v1 - dv * 0.32); along(w.b2, 0, v1); }
      if (D > 1) B.sweep(P, N, [[-0.016, -0.032], [-0.015, 0.005], [0.013, 0.005], [0.014, -0.032]], 'trim', 'rubber', C2);
      B.sweep(P, N, [[-0.007, 0.002], [-0.004, 0.0095], [0.006, 0.0095], [0.009, 0.002]], 'trim', 'chrome', C2);
    });
    // the gutter over the doors
    if (D) { var P2 = [], N2 = []; for (i = 0; i <= 26; i++) { var tt = lerp(G.tz(G.z0 + 0.34), G.tz(G.z1 - 0.30), i / 26); P2.push(G.at(tt, 0.835)); N2.push(G.normal(tt, 0.835)); } B.sweep(P2, N2, [[-0.006, -0.004], [-0.007, 0.014], [0.004, 0.014], [0.006, -0.004]], 'trim', 'chrome'); }
    return W;
  }

  // what the cabin looks like from inside: the same skin, coarser, turned round and a little smaller
  function lining(H, S) {
    var L = new Bag(), g = H.group().g, f = function (p) { return [p[0] - 0.022 * clamp(p[0] / 0.3, -1, 1), p[1] - 0.014, p[2] - 0.022 * clamp(p[2] / 0.8, -1, 1)]; }; cabin(L, S, 0, []);
    L.t.forEach(function (q) { if (q.k !== 'glass') H.t.push({ p: [f(q.p[0]), f(q.p[2]), f(q.p[1])], k: 'trim', s: 'roofing', g: g }); });
  }

  // a rounded panel laid on the nose or tail: x0..x1, y0..y1, corners of radius r, standing off by `off`
  function panel(B, S, back, x0, x1, y0, y1, r, off, k, s, o) {
    o = o || {}; var nx = o.nx || 12, ny = o.ny || 6, R = [], hh = (y1 - y0) / 2, hw = (x1 - x0) / 2, cy = (y0 + y1) / 2, cx = (x0 + x1) / 2, i, j;
    for (j = 0; j <= ny; j++) {
      var b = -Math.cos(PI * j / ny) * hh, e = Math.abs(b) - (hh - r), w = e > 0 ? hw - r + Math.sqrt(Math.max(0, r * r - e * e)) : hw, row = [];
      for (i = 0; i <= nx; i++) { var q = S.end(cx + (i / nx * 2 - 1) * w, cy + b, back); row.push(add(q.p, q.n, off)); } R.push(row);
    }
    B.group(); B.sheet(R, [k, s], back);
    if (o.ring) {   // a bright rim round it
      var P = [], N = [], pt = function (px, py) { var q2 = S.end(px, py, back); P.push(add(q2.p, q2.n, off)); N.push(q2.n); }, W2 = hw - r, H2 = hh - r, e, f, k2;
      [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(function (c, qi) {   // a corner, then the straight to the next
        for (e = 0; e <= 5; e++) { var a = (qi + e / 5) * PI / 2; pt(cx + c[0] * W2 + Math.cos(a) * r, cy + c[1] * H2 + Math.sin(a) * r); }
        var l = qi % 2 ? H2 : W2, m = Math.floor(2 * l / 0.09); for (k2 = 1; k2 <= m; k2++) { f = 1 - 2 * k2 / (m + 1); if (qi % 2) pt(cx + c[0] * hw, cy + c[1] * H2 * f); else pt(cx + c[0] * W2 * f, cy + c[1] * hh); }
      });
      B.sweep(P, N, o.sec || [[-0.009, -0.004], [-0.005, 0.009], [0.005, 0.009], [0.009, -0.004]], 'trim', o.ring, { closed: true });
    }
  }
  function sgn(x) { return Math.abs(x) < 1e-6 ? 0 : x < 0 ? -1 : 1; }
  // a rail that follows the nose or tail (a bumper): height y, out to x on each side then back along the side to z
  function rail(B, S, back, y, zEnd, off, sec, s, D) {
    var P = [], N = [], n = S.n, tE = S.tz(zEnd), m = by(D, 18, 12, lo(6, 4)), i; for (i = 0; i <= m; i++) { var t = back ? lerp(0, tE, i / m) : lerp(tE, n, i / m), v = S.vAt(t, y), p = S.wall(t, v), q = S.normal(t, v); q = unit([q[0], 0, q[2]]); P.push([p[0] + q[0] * off, y, p[2] + q[2] * off]); N.push(q); }
    B.sweep(P, N, sec, 'trim', s, { caps: false }); return { P: P, N: N };
  }
  // a round lamp facing out of the nose
  function lamp(B, S, x, y, r, D, o) {
    o = o || {}; var yaw = o.back ? PI : 0, z = o.z != null ? o.z : S.end(x, y, o.back).p[2] + (o.back ? -1 : 1) * (o.out == null ? 0.01 : o.out), at = place(x, y, z, yaw - PI / 2, 0, 0), n = by(D, 20, 14, 8);
    if (o.st) { B.turn([[0.001, r * 0.42], [r * 0.6, r * 0.34], [r * 0.95, r * 0.12], [r, 0], [r * 1.02, -0.06]], n, o.kind || 'trim', o.st, at); return; }
    B.turn([[0.001, r * 0.30], [r * 0.17, r * 0.295], [r * 0.60, r * 0.225], [r * 0.93, r * 0.09]], n, 'trim', ['bulb', 'lens', 'bowl'], at);                    // the glass, brighter in the middle
    B.turn([[r * 0.9, r * 0.02], [r * 0.95, r * 0.14], [r * 1.05, r * 0.16], [r * 1.14, r * 0.05], [r * 1.16, -r * 0.35], [r * 1.12, -r * 1.3]], n, 'trim', 'chrome', at);   // its rim
  }
  // the body drawn out to meet a lamp: from the skin r1 away to a rim of radius r0 at z
  function pod(B, S, x, y, z, r0, r1, D, back) {
    var n = by(D, 24, 14, 8), m = by(D, 6, 4, 2), sg = back ? -1 : 1, R = [], N = [], i, j; for (i = 0; i <= n; i++) {
      var a = i / n * 2 * PI, c = Math.cos(a), s = Math.sin(a), q = S.face(x + c * r1, y + s * r1, back), A = add(q.p, q.n, -0.002), E = [x + c * r0, y + s * r0, z], out = [c, s, 0], len = dist(A, E), d = sub([x, y, z], A), k = dot(d, q.n), T1 = unit(add(d, q.n, -k)), T0 = unit([c * 0.35, s * 0.35, -sg]), row = [], nr = [];
      for (j = 0; j <= m; j++) { var u = j / m, h1 = 2 * u * u * u - 3 * u * u + 1, h2 = u * u * u - 2 * u * u + u, h3 = 1 - h1, h4 = u * u * u - u * u, pt = [0, 1, 2].map(function (o) { return A[o] * h1 + T1[o] * len * 0.9 * h2 + E[o] * h3 - T0[o] * len * 0.9 * h4; }); row.push(pt); nr.push(q.n); } R.push(row); N.push(nr);
    }
    for (i = 0; i <= n; i++) for (j = 1; j <= m; j++) { var i0 = (i + n - 1) % n, i1 = (i + 1) % n, j0 = j - 1, j1 = Math.min(m, j + 1), nn = unit(cross(sub(R[i1 % n][j], R[i0][j]), sub(R[i][j1], R[i][j0]))); N[i][j] = back ? [-nn[0], -nn[1], -nn[2]] : nn; if (j === 1) N[i][j] = unit(add(N[i][j], N[i][0], 0.6)); }
    B.group(); for (i = 0; i < n; i++) for (j = 0; j < m; j++) { var P = [R[i][j], R[i + 1][j], R[i + 1][j + 1], R[i][j + 1]], Q = [N[i][j], N[i + 1][j], N[i + 1][j + 1], N[i][j + 1]]; if (back) { P.reverse(); Q.reverse(); } B.quad(P[0], P[1], P[2], P[3], 'paint', null, Q); }
  }
  // letters and figures as brush strokes in a square from 0 to 1 (number plates, names on boats)
  var O0 = [[0.5, 1], [0.16, 0.9], [0, 0.62], [0, 0.38], [0.16, 0.1], [0.5, 0], [0.84, 0.1], [1, 0.38], [1, 0.62], [0.84, 0.9], [0.5, 1]], S6 = [[0.86, 0.93], [0.5, 1], [0.16, 0.8], [0.02, 0.4], [0.14, 0.09], [0.5, 0], [0.86, 0.1], [0.98, 0.32], [0.84, 0.54], [0.5, 0.6], [0.16, 0.5], [0.03, 0.34]], C0 = [[0.96, 0.82], [0.78, 0.96], [0.5, 1], [0.16, 0.9], [0, 0.62], [0, 0.38], [0.16, 0.1], [0.5, 0], [0.78, 0.04], [0.96, 0.18]], P0 = [[0, 0], [0, 1], [0.68, 1], [0.94, 0.88], [0.94, 0.62], [0.68, 0.48], [0, 0.48]];
  var GLYPH = {
    0: [O0], 1: [[[0.2, 0.76], [0.56, 1], [0.56, 0]]], 2: [[[0.05, 0.74], [0.2, 0.94], [0.5, 1], [0.82, 0.92], [0.93, 0.72], [0.8, 0.5], [0.02, 0], [1, 0]]],
    3: [[[0.05, 0.88], [0.35, 1], [0.75, 0.96], [0.9, 0.76], [0.75, 0.57], [0.4, 0.53], [0.8, 0.47], [0.97, 0.26], [0.8, 0.05], [0.4, 0], [0.02, 0.12]]], 4: [[[0.74, 0], [0.74, 1], [0, 0.28], [1, 0.28]]],
    5: [[[0.9, 1], [0.18, 1], [0.1, 0.55], [0.5, 0.64], [0.86, 0.54], [0.97, 0.3], [0.82, 0.06], [0.45, 0], [0.03, 0.1]]], 6: [S6], 7: [[[0, 1], [1, 1], [0.36, 0]]],
    8: [[[0.5, 1], [0.17, 0.92], [0.1, 0.75], [0.24, 0.58], [0.5, 0.53], [0.76, 0.58], [0.9, 0.75], [0.83, 0.92], [0.5, 1]], [[0.5, 0.53], [0.12, 0.44], [0, 0.25], [0.14, 0.05], [0.5, 0], [0.86, 0.05], [1, 0.25], [0.88, 0.44], [0.5, 0.53]]], 9: [S6.map(function (p) { return [1 - p[0], 1 - p[1]]; })],
    A: [[[0, 0], [0.5, 1], [1, 0]], [[0.17, 0.32], [0.83, 0.32]]], B: [[[0, 0], [0, 1], [0.55, 1], [0.86, 0.92], [0.92, 0.76], [0.82, 0.59], [0.5, 0.53], [0, 0.53]], [[0.5, 0.53], [0.88, 0.46], [1, 0.26], [0.9, 0.07], [0.55, 0], [0, 0]]], C: [C0], D: [[[0, 0], [0, 1], [0.55, 1], [0.88, 0.86], [1, 0.6], [1, 0.4], [0.88, 0.14], [0.55, 0], [0, 0]]], E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.52], [0.8, 0.52]]], F: [[[1, 1], [0, 1], [0, 0]], [[0, 0.52], [0.8, 0.52]]],
    G: [C0.concat([[0.96, 0.46], [0.58, 0.46]])], I: [[[0.5, 1], [0.5, 0]]], L: [[[0, 1], [0, 0], [1, 0]]], M: [[[0, 0], [0, 1], [0.5, 0.3], [1, 1], [1, 0]]], N: [[[0, 0], [0, 1], [1, 0], [1, 1]]], O: [O0], P: [P0], R: [P0, [[0.52, 0.48], [1, 0]]],
    S: [[[0.94, 0.84], [0.72, 0.98], [0.4, 1], [0.12, 0.9], [0.06, 0.72], [0.2, 0.57], [0.8, 0.43], [0.95, 0.26], [0.86, 0.08], [0.55, 0], [0.22, 0.03], [0.03, 0.17]]], T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]], U: [[[0, 1], [0, 0.32], [0.14, 0.08], [0.5, 0], [0.86, 0.08], [1, 0.32], [1, 1]]], V: [[[0, 1], [0.5, 0], [1, 1]]], ' ': []
  };
  // text in the middle of at(x, y): each letter cw wide and ch high with a stroke b wide
  Bag.prototype.text = function (text, at, cw, ch, b, k, st) {
    var n = text.length, B = this, nn = unit(cross(sub(at([1, 0, 0]), at([0, 0, 0])), sub(at([0, 1, 0]), at([0, 0, 0]))));
    for (var i = 0; i < n; i++) (GLYPH[text[i]] || []).forEach(function (L) {
      var P = L.map(function (p) { return at([(i - n / 2 + 0.5) * cw + (p[0] - 0.5) * cw * 0.62, (p[1] - 0.5) * (ch - b), 0]); }), m = P.length - 1; P[0] = add(P[0], unit(sub(P[0], P[1])), b / 2); P[m] = add(P[m], unit(sub(P[m], P[m - 1])), b / 2);
      B.sweep(P, P.map(function () { return nn; }), [[-b / 2, 0], [b / 2, 0]], k, st);
    });
    return this;
  };
  function plate(B, at, w, h, text) { B.rbox(w, h, 0.012, 0.004, 'trim', 'plate', at); B.text(text, function (p) { return at([p[0], p[1], 0.0078]); }, w * 0.9 / text.length, h * 0.68, h * 0.105, 'trim', 'ink'); }

  // ------------------------------------------------------------------ wheels, seats, dashboards
  // a wheel on the x axis with its outside toward +x
  function wheel(kind, R, w, D) {
    var B = new Bag(), n = by(D, 26, 16, 11), h = w / 2, i, a, k;
    if (!D) {   // from afar: a tyre and a bright disc in it
      B.turn([[0.64 * R, h * 0.95], [0.93 * R, h * 0.96], [R, h * 0.55], [R, -h * 0.7], [0.0, -h * 0.7]], lo(9, 12), 'trim', ['tyre', 'tyre', 'tread', 'black']);
      B.turn([[0.0, h * 0.86], [0.34 * R, h * 0.62], [0.66 * R, h * 0.95]], lo(9, 12), 'trim', kind === 'city' ? ['chrome', 'silver'] : 'silver'); return B;
    }
    B.turn([[0.60 * R, h * 0.80], [0.655 * R, h * 0.97], [0.72 * R, h * 1.0], [0.84 * R, h * 1.03], [0.93 * R, h * 0.96], [0.985 * R, h * 0.76], [R, h * 0.55], [R, -h * 0.55], [0.985 * R, -h * 0.76], [0.93 * R, -h * 0.96], [0.84 * R, -h * 1.03], [0.66 * R, -h * 0.97], [0.55 * R, -h * 0.7], [0.0, -h * 0.55]],
      n, 'trim', ['tyre', 'tyre', 'tyre', 'tyre', 'tread', 'tread', 'tread', 'tread', 'tread', 'tyre', 'tyre', 'black', 'black']);
    if (D > 1) for (k = -1; k <= 1; k++) B.turn([[R * 1.0008, k * h * 0.32 + 0.004], [R * 1.0008, k * h * 0.32 - 0.004]], n, 'trim', 'shade');   // the grooves
    if (kind === 'spider') {   // cast alloy: a polished lip, eight windows, a small bright cap
      B.turn([[0.565 * R, h * 0.50], [0.585 * R, h * 0.66], [0.605 * R, h * 0.98], [0.64 * R, h * 1.02], [0.655 * R, h * 0.95]], n, 'trim', 'chrome');
      B.turn([[0.0, h * 0.74], [0.17 * R, h * 0.74], [0.20 * R, h * 0.84], [0.30 * R, h * 0.80], [0.50 * R, h * 0.60], [0.565 * R, h * 0.50]], n, 'trim', 'silver'); B.turn([[0, h * 0.99], [0.07 * R, h * 0.97], [0.105 * R, h * 0.88], [0.115 * R, h * 0.70]], D ? 16 : 7, 'trim', 'chrome');
      if (D) for (i = 0; i < 8; i++) {   // each window: a dark hole with a bevelled edge
        a = i / 8 * 2 * PI; var W0 = [], W1 = [], q8 = by(D, 14, 8, 0); for (k = 0; k <= q8; k++) { var b8 = k / q8 * 2 * PI, cb = Math.cos(b8), sb = Math.sin(b8), pw = Math.pow(Math.pow(Math.abs(cb), 3.4) + Math.pow(Math.abs(sb), 3.4), -1 / 3.4), f8 = function (gr) { var rr = (0.41 + cb * pw * (0.105 + gr)) * R, hw8 = (0.066 + gr) * R * (0.62 + 0.80 * (rr / R - 0.30) / 0.22), aa = a + sb * pw * hw8 / rr, xx = rr / R < 0.50 ? lerp(0.80, 0.60, (rr / R - 0.30) / 0.20) : lerp(0.60, 0.50, (rr / R - 0.50) / 0.065); return [h * xx, Math.cos(aa) * rr, Math.sin(aa) * rr]; }; W0.push(add(f8(0.012), [1, 0, 0], 0.0012)); W1.push(add(f8(0), [1, 0, 0], 0.0006)); }
        if (D > 1) { B.group(); B.sheet([W1, W0], ['trim', 'steel']); } B.group(); var m8 = [h * 0.69, Math.cos(a) * 0.41 * R, Math.sin(a) * 0.41 * R]; for (k = 0; k < q8; k++) B.tri(m8, W1[k], W1[k + 1], 'trim', 'shade');
      }
    } else if (kind === 'city') {   // a painted steel wheel, a row of slots, a bright cap
      B.turn([[0.31 * R, h * 0.52], [0.33 * R, h * 0.60], [0.40 * R, h * 0.50], [0.52 * R, h * 0.40], [0.57 * R, h * 0.52], [0.60 * R, h * 0.9], [0.63 * R, h * 0.99], [0.655 * R, h * 0.95]], n, 'trim', 'silver');
      B.turn([[0, h * 0.90], [0.10 * R, h * 0.88], [0.20 * R, h * 0.80], [0.28 * R, h * 0.68], [0.32 * R, h * 0.55]], D ? 20 : 8, 'trim', 'chrome');
      if (D) { B.group(); for (i = 0; i < 12; i++) { a = i / 12 * 2 * PI; var P = [], q = 7; for (k = 0; k < q; k++) { var b = k / q * 2 * PI, rr = 0.465 * R + Math.cos(b) * 0.028 * R, aa = a + Math.sin(b) * 0.085; P.push([h * lerp(0.47, 0.40, (rr / R - 0.40) / 0.12) + 0.0015, Math.cos(aa) * rr, Math.sin(aa) * rr]); } for (k = 1; k < q - 1; k++) B.tri(P[0], P[k], P[k + 1], 'trim', 'shade'); } }
    } else {   // a full cover with fins like a turbine
      B.turn([[0, h * 1.03], [0.10 * R, h * 1.02], [0.20 * R, h * 0.96], [0.24 * R, h * 0.80], [0.56 * R, h * 0.70], [0.59 * R, h * 0.92], [0.63 * R, h * 1.0], [0.655 * R, h * 0.95]], n, 'trim', ['chrome', 'chrome', 'chrome', 'iron', 'silver', 'chrome', 'chrome']);
      if (D) { B.group(); for (i = 0; i < 24; i++) { a = i / 24 * 2 * PI; var a3 = a + 0.10, a4 = a + 0.2; var e0 = 0.25 * R, e1 = 0.555 * R, p = function (r, an, x) { return [x, Math.cos(an) * r, Math.sin(an) * r]; }; B.quad(p(e1, a3 + 0.02, h * 0.86), p(e1, a4 + 0.1, h * 0.73), p(e0, a4, h * 0.82), p(e0, a, h * 0.90), 'trim', 'silver'); } }
    }
    return B;
  }
  // a seat: hips at [x, y, z] (as the driver sits), leather with pleats, on a dark base that stands on the floor
  function seat(B, x, y, z, bh, wd, D, floor) {
    var top = y - 0.085, n = by(D, 5, 3, 1), i, w = wd / n, r = D ? 0.018 : 0.04, th = Math.min(0.15, top - floor + 0.02), lean = -0.19, bk = function (dx, up, off) { return place(x + dx, top - 0.03 + up * Math.cos(lean), z - 0.16 + off + up * Math.sin(lean), 0, lean, 0); };
    if (top - th - floor > 0.02) B.rbox(wd - 0.02, top - th - floor + 0.02, 0.44, 0.02, 'trim', 'plastic', place(x, (top - th + floor) / 2, z + 0.10, 0, 0, 0));
    for (i = 0; i < n; i++) { var dx = (i - (n - 1) / 2) * w; B.rbox(w * 0.995, th, 0.50, r, 'seat', null, place(x + dx, top - th / 2 + 0.012, z + 0.11, 0, -0.09, 0)); B.rbox(w * 0.995, bh, 0.11, r, 'seat', null, bk(dx, bh / 2, -0.055)); }
    if (D) [-1, 1].forEach(function (s) { B.rbox(0.055, th + 0.035, 0.50, 0.026, 'seat', null, place(x + s * (wd / 2 + 0.018), top - th / 2 + 0.028, z + 0.11, 0, -0.09, 0)); B.rbox(0.055, bh * 0.96, 0.15, 0.026, 'seat', null, bk(s * (wd / 2 + 0.018), bh * 0.48, -0.035)); });
  }
  function steering() {   // in its own space, as the hands expect it: a ring of radius 0.17 across x and y
    var B = new Bag(), P = [], i; for (i = 0; i < 24; i++) P.push([Math.cos(i / 24 * 2 * PI) * 0.17, Math.sin(i / 24 * 2 * PI) * 0.17, 0]);
    B.sweep(P, P.map(function (p) { return [0, 0, 1]; }), [[-0.012, 0], [-0.0085, 0.0085], [0, 0.012], [0.0085, 0.0085], [0.012, 0], [0.0085, -0.0085], [0, -0.012], [-0.0085, -0.0085], [-0.012, 0]], 'trim', 'wood', { closed: true });
    [PI * 0.5 + PI, 0.12, PI - 0.12].forEach(function (a) { B.rbox(0.15, 0.022, 0.006, 0.002, 'trim', 'chrome', place(Math.cos(a) * 0.085, Math.sin(a) * 0.085, -0.004, 0, 0, a)); });
    B.turn([[0, 0.022], [0.026, 0.018], [0.036, 0.004], [0.036, -0.03]], 14, 'trim', 'black', place(0, 0, 0, -PI / 2, 0, 0)); return B;
  }

  // ------------------------------------------------------------------ the three cars
  // everything fixed to the body. H: the half that is mirrored; B: what is on one side only
  var CAR = {
    spider: function (S, H, B, D, sk) {
      var sp = S.sp, i, k, rim = sk.rim;
      // the cockpit: a padded edge, trimmed walls, floor, dashboard with two dials, seats, a folded hood
      var up = rim.map(function () { return [0, 1, 0]; }); if (D) H.sweep(rim, up, [[-0.016, -0.012], [-0.017, 0.010], [-0.004, 0.020], [0.012, 0.012], [0.014, -0.012]], 'seat', null);
      H.group(); H.sheet([rim.map(function (p) { return [p[0] + 0.006, p[1] - 0.004, p[2]]; }), rim.map(function (p) { return [p[0] * 0.99, p[1] - 0.24, p[2] + (p[2] > 0.2 ? 0.05 : 0)]; }), rim.map(function (p) { return [p[0] * 0.97, sp.floor, p[2] + (p[2] > 0.2 ? 0.36 : 0)]; })], function (a, b) { return ['trim', a ? 'carpet' : 'plastic']; }, true);
      B.group(); B.quad([-0.62, sp.floor, -1.0], [-0.62, sp.floor, 0.75], [0.62, sp.floor, 0.75], [0.62, sp.floor, -1.0], 'trim', 'carpet');
      [-1, 1].forEach(function (s) { seat(B, s * 0.38, 0.40, -0.62, 0.50, 0.38, D, sp.floor); });
      B.rbox(0.19, 0.20, 0.95, 0.05, 'trim', 'carpet', place(0, sp.floor + 0.08, -0.12, 0, 0, 0));
      if (D) {
        B.rbox(1.16, 0.17, 0.10, 0.035, 'trim', 'plastic', place(0, 0.70, 0.345, 0, -0.25, 0)); B.rbox(1.08, 0.115, 0.02, 0.006, 'trim', 'wood', place(0, 0.695, 0.292, 0, -0.25, 0));
        [[0.44, 0.045], [0.32, 0.045], [0.06, 0.03], [-0.02, 0.03]].forEach(function (d) { var at = place(d[0], 0.70, 0.281, PI / 2, 0, -0.25); B.turn([[0, 0.002], [d[1], 0.003]], 16, 'trim', 'dial', at); B.turn([[d[1], 0.002], [d[1] + 0.003, 0.007], [d[1] + 0.007, 0.004], [d[1] + 0.007, -0.01]], 16, 'trim', 'chrome', at); });
        B.rbox(0.012, 0.13, 0.012, 0.003, 'trim', 'chrome', place(0, 0.49, 0.10, 0, 0.12, 0)); B.turn([[0, 0.02], [0.016, 0.012], [0.02, 0], [0.014, -0.014], [0, -0.018]], 10, 'trim', 'black', place(0, 0.565, 0.11, 0, 0, PI / 2));
        B.rbox(0.20, 0.055, 0.02, 0.008, 'trim', 'plastic', place(0, 1.115, 0.05, 0, 0.1, 0));   // the driver's mirror
      }
      // the hood, folded down behind the seats under its cover
      var HR = [], hn = D ? 10 : 4; for (i = 0; i <= hn; i++) { var a = i / hn, x = 0.60 * a, e = Math.sqrt(Math.max(0, 1 - Math.pow(a, 5))), row = []; for (k = 0; k <= 8; k++) { var b = PI * k / 8; row.push([x, 0.775 + Math.sin(b) * 0.085 * e + (D ? 0.006 * Math.sin(b * 6) * e : 0), -1.02 - Math.cos(b) * 0.17 * e]); } HR.push(row); }
      H.group(); H.sheet(HR, ['trim', 'canvas'], false);
      // the windscreen: curved glass in a bright frame, wipers
      var gn = D ? 8 : 3, foot = [], top = [], G = []; for (i = 0; i <= gn; i++) { var u = i / gn, xa = 0.635 * u, za = 0.475 - 0.16 * u * u, xb = 0.565 * u, zb = 0.115 - 0.10 * u * u; foot.push([xa, S.lidAt(xa, za) - 0.004, za]); top.push([xb, 1.135 - 0.03 * u * u * u, zb]); }
      for (i = 0; i <= gn; i++) { var g0 = foot[i], g1 = top[i]; G.push([0, 0.33, 0.66, 1].map(function (q) { var p = mid(g0, g1, q); return [p[0], p[1], p[2] + 0.02 * 4 * q * (1 - q)]; })); }
      H.group(); H.sheet(G, ['glass'], true); if (D) { var fr = [], fn = []; for (i = 0; i <= gn; i++) { fr.push(top[i]); fn.push([0, 0.9, 0.3]); } for (i = 1; i <= 4; i++) { fr.push(mid(top[gn], foot[gn], i / 4)); fn.push(unit([0.8, 0.3, 0.4])); }
        H.tube(fr, 0.0125, 6, 'trim', 'chrome'); H.sweep(foot, foot.map(function () { return [0, 1, 0]; }), [[-0.018, -0.006], [-0.012, 0.014], [0.012, 0.014], [0.018, -0.006]], 'trim', 'rubber');
        [[0.12, 0.50], [-0.40, 0.50]].forEach(function (w) { var p0 = [w[0], S.lidAt(w[0], 0.52) + 0.012, 0.52 - 0.05 * Math.abs(w[0])], p1 = [w[0] + 0.36, 0.0, 0], u2 = clamp(Math.abs(p1[0]) / 0.635, 0, 1); p1 = [p1[0], 0.835, 0.475 - 0.16 * u2 * u2 + 0.005]; B.tube([p0, mid(p0, p1, 0.5), p1], 0.005, 5, 'trim', 'steel'); }); }
      else H.tube([top[0], top[gn], foot[gn]], 0.014, 4, 'trim', 'chrome');
      // nose: a wide oval mouth with bars, lamps at the tips of the wings, a slim bumper with two uprights
      panel(B, S, false, -0.46, 0.46, 0.345, 0.505, 0.08, 0.003, 'trim', 'shade', { ring: D ? 'chrome' : null, nx: D ? 16 : 6, ny: D ? 8 : 4, sec: [[-0.013, -0.004], [-0.008, 0.012], [0.006, 0.012], [0.012, -0.004]] });
      if (D) { [0.385, 0.425, 0.465].forEach(function (y) { var w = 0.40 + (y === 0.425 ? 0.045 : 0), P = [], N = []; for (i = 0; i <= 12; i++) { var q = S.end(lerp(w, -w, i / 12), y); P.push(add(q.p, q.n, 0.008)); N.push(q.n); } B.sweep(P, N, [[-0.005, -0.004], [-0.003, 0.004], [0.003, 0.004], [0.005, -0.004]], 'trim', 'chrome'); });
        B.turn([[0, 0.012], [0.03, 0.010], [0.038, 0.002], [0.038, -0.02]], 18, 'trim', 'chrome', (function () { var q = S.end(0, 0.425); return place(0, 0.425, q.p[2] + 0.012, -PI / 2, 0, 0); })()); }
      pod(H, S, 0.640, 0.590, 1.955, 0.098, 0.150, D); lamp(H, S, 0.640, 0.590, 0.086, D, { z: 1.955 }); if (D) lamp(H, S, 0.60, 0.415, 0.034, D, { st: 'amber', out: 0.012 });
      var bs = D ? [[-0.026, -0.03], [-0.031, 0.002], [-0.020, 0.014], [0, 0.018], [0.020, 0.014], [0.031, 0.002], [0.026, -0.03]] : [[-0.031, 0], [0, 0.016], [0.031, 0]];
      rail(H, S, false, 0.315, 1.62, 0.055, bs, 'chrome', D); rail(H, S, true, 0.36, -1.60, 0.05, bs, 'chrome', D);
      if (D) { var q1 = S.end(0.34, 0.315); H.rbox(0.036, 0.15, 0.045, 0.014, 'trim', 'chrome', place(0.34, 0.335, q1.p[2] + 0.075, 0.08, 0, 0)); var q2 = S.end(0.36, 0.36, true); H.rbox(0.036, 0.15, 0.045, 0.014, 'trim', 'chrome', place(0.36, 0.38, q2.p[2] - 0.07, 0, 0, 0)); }
      // tail: upright oval lamps, a plate under the boot, twin pipes
      [0.625, 0.515].forEach(function (y, i2) { var z = S.end(0.62, y, true).p[2] - 0.012, st = i2 ? 'amber' : 'ruby', at = place(0.62, y, z, PI / 2, 0, 0), m = D ? 18 : 8; if (i2 && !D) return; H.turn([[0, 0.026], [0.018, 0.023], [0.031, 0.013], [0.037, 0]], m, i2 ? 'trim' : 'tail', st, at); H.turn([[0.034, 0.004], [0.038, 0.011], [0.044, 0.011], [0.047, 0.002], [0.047, -0.09]], m, 'trim', 'chrome', at); });
      if (D) {
        q1 = S.end(0, 0.50, true); plate(B, place(0, 0.50, q1.p[2] - 0.012, PI, 0, 0), 0.32, 0.11, 'SA 58204'); q1 = S.end(0, 0.315); plate(B, place(0, 0.318, q1.p[2] + 0.086, 0, 0, 0), 0.27, 0.072, 'SA 58204');
        [0.30, 0.38].forEach(function (x) { B.turn([[0, -0.02], [0.021, -0.02], [0.022, 0.10], [0.027, 0.10], [0.026, -0.10]], 12, 'trim', ['shade', 'black', 'chrome', 'chrome'], place(-x, 0.225, -2.00, PI / 2, 0, 0)); });
        B.turn([[0, 0.016], [0.034, 0.014], [0.04, 0.004], [0.04, -0.02]], 16, 'trim', 'chrome', (function () { var y = S.lidAt(0.60, -1.42); return place(-0.63, y - 0.005, -1.42, 0, 0, PI / 2); })());   // the filler cap
      }
      sideTrim(S, H, D, { y: 0.275, z0: -0.80, z1: 0.80, st: 'chrome', w: 0.011, handle: [-0.55, 0.665], mirror: [0.36, 0.80, true] });
    },
    city: function (S, H, B, D, sk) {
      var i; insides(S, B, H, D, sk, { seat: [0.36, 0.47, -0.25], bench: -1.02, dash: 0.60, wheel: 0.88 });
      // nose: a black band with two round lamps and slats, amber lamps, a bright bumper with a rubber strip
      panel(B, S, false, -0.655, 0.655, 0.555, 0.735, 0.085, 0.003, 'trim', 'black', { ring: D ? 'chrome' : null, nx: D ? 18 : 6, ny: D ? 8 : 4 });
      if (D) [0.60, 0.645, 0.69].forEach(function (y) { var P = [], N = []; for (i = 0; i <= 8; i++) { var q = S.end(lerp(0.40, -0.40, i / 8), y); P.push(add(q.p, q.n, 0.007)); N.push(q.n); } B.sweep(P, N, [[-0.006, -0.005], [-0.004, 0.005], [0.004, 0.005], [0.006, -0.005]], 'trim', 'steel'); });
      lamp(H, S, 0.535, 0.645, 0.078, D, { out: 0.018 }); if (D) { var qa = S.end(0.56, 0.505); H.rbox(0.13, 0.045, 0.03, 0.012, 'trim', 'amber', place(qa.p[0], 0.505, qa.p[2] + 0.004, Math.atan2(qa.n[0], qa.n[2]), 0, 0)); }
      bumpers(S, H, B, D, 0.40, 0.42, 1.30, -1.30, 0.045);
      // tail: upright lamps at the corners, a plate, the hatch and its handle
      var q = S.end(0.665, 0.69, true), yaw = Math.atan2(q.n[0], q.n[2]); H.rbox(0.10, 0.22, 0.05, 0.016, 'tail', 'ruby', place(q.p[0], 0.70, q.p[2] - 0.0, yaw, 0, 0)); if (D) { H.rbox(0.118, 0.32, 0.03, 0.012, 'trim', 'chrome', place(q.p[0], 0.665, q.p[2] + 0.006, yaw, 0, 0)); H.rbox(0.10, 0.072, 0.05, 0.014, 'trim', 'amber', place(q.p[0], 0.547, q.p[2], yaw, 0, 0)); }
      if (D) {
        var qb = S.end(0, 0.66, true); plate(B, place(0, 0.66, qb.p[2] - 0.012, PI, 0, 0), 0.32, 0.12, 'SA 41907'); B.rbox(0.42, 0.030, 0.035, 0.010, 'trim', 'chrome', place(0, 0.765, qb.p[2] - 0.012, 0, 0, 0)); qb = S.end(0, 0.40); plate(B, place(0, 0.305, qb.p[2] + 0.015, 0, 0, 0), 0.28, 0.075, 'SA 41907');
        B.turn([[0, 0], [0.018, 0], [0.018, 0.08], [0.023, 0.08], [0.022, -0.10]], 10, 'trim', ['shade', 'black', 'steel', 'steel'], place(-0.42, 0.235, -1.70, PI / 2, 0, 0));
      }
      sideTrim(S, H, D, { y: 0.545, z0: -1.60, z1: 1.52, st: 'rubber', w: 0.018, handle: [-0.24, 0.80], mirror: [0.60, 0.985] }); wipers(S, B, D, [0.14, -0.42], 0.40);
    },
    berlina: function (S, H, B, D, sk) {
      var i; insides(S, B, H, D, sk, { seat: [0.38, 0.46, -0.2], bench: -1.0, dash: 0.86, wheel: 0.90 });
      panel(B, S, false, -0.79, 0.79, 0.585, 0.785, 0.03, 0.003, 'trim', 'black', { ring: D ? 'chrome' : null, nx: D ? 20 : 6, ny: D ? 8 : 4 });
      if (D) { for (i = 0; i < 15; i++) { var x = (i - 7) * 0.049, q = S.end(x, 0.685); B.rbox(0.008, 0.165, 0.02, 0.003, 'trim', 'chrome', place(x, 0.685, q.p[2] + 0.004, 0, 0, 0)); } B.rbox(0.10, 0.20, 0.03, 0.01, 'trim', 'chrome', place(0, 0.690, S.end(0, 0.69).p[2] + 0.008, 0, 0, 0)); }
      lamp(H, S, 0.475, 0.685, 0.070, D, { out: 0.012 }); lamp(H, S, 0.665, 0.685, 0.070, D, { out: 0.020 });
      bumpers(S, H, B, D, 0.42, 0.45, 1.72, -1.80, 0.055); if (D) { var qa = S.end(0.62, 0.545); H.rbox(0.18, 0.035, 0.03, 0.010, 'trim', 'amber', place(qa.p[0], 0.545, qa.p[2] + 0.002, Math.atan2(qa.n[0], qa.n[2]), 0, 0)); [[0.42, 0.42, 0], [0.42, 0.45, 1]].forEach(function (o) { var q = S.end(o[0], o[1], !!o[2]); H.rbox(0.05, 0.16, 0.05, 0.016, 'trim', 'rubber', place(o[0], o[1] + 0.01, q.p[2] + (o[2] ? -0.085 : 0.085), 0, 0, 0)); }); }
      // tail: wide lamps, a bright line between, two pipes
      panel(H, S, true, 0.44, 0.80, 0.655, 0.765, 0.02, 0.012, 'tail', 'ruby', { nx: D ? 8 : 3, ny: D ? 6 : 2 }); if (D) { panel(H, S, true, 0.425, 0.815, 0.64, 0.78, 0.025, 0.004, 'trim', 'chrome', { nx: 8, ny: 6 }); panel(H, S, true, 0.30, 0.42, 0.655, 0.765, 0.02, 0.008, 'trim', 'white', { nx: 3, ny: 4 }); }
      if (D) {
        var qb = S.end(0, 0.70, true); plate(B, place(0, 0.70, qb.p[2] - 0.012, PI, 0, 0), 0.36, 0.12, 'SA 70036'); qb = S.end(0, 0.42); plate(B, place(0, 0.33, qb.p[2] + 0.02, 0, 0, 0), 0.30, 0.08, 'SA 70036');
        [0.42, 0.50].forEach(function (x2) { B.turn([[0, 0], [0.02, 0], [0.020, 0.09], [0.025, 0.09], [0.024, -0.10]], 10, 'trim', ['shade', 'black', 'chrome', 'chrome'], place(-x2, 0.245, -2.16, PI / 2, 0, 0)); });
      }
      sideTrim(S, H, D, { y: 0.60, z0: -2.02, z1: 2.02, st: 'chrome', w: 0.013, handle: [-0.02, 0.845], handle2: [-0.98, 0.845], mirror: [0.72, 1.03] }); wipers(S, B, D, [0.16, -0.46], 0.46);
    }
  };
  // a closed car's inside: door linings, floor, dashboard, two seats and a bench, a shelf under the rear window
  function insides(S, B, H, D, sk, o) {
    var rim = sk.rim, sp = S.sp, w = S.cab.xAt(0) - 0.05, z0 = sk.h0 + 0.06, z1 = sk.h1 - 0.03, yb = S.lidAt(0, 0) - 0.02;
    H.group(); H.sheet([rim.map(function (p) { return [p[0] - 0.004, p[1] - 0.006, p[2]]; }), rim.map(function (p) { return [Math.max(0, p[0] - 0.03), p[1] - 0.10, p[2]]; }), rim.map(function (p) { return [Math.max(0, p[0] - 0.05), sp.floor, p[2]]; })], function (a) { return ['trim', a ? 'carpet' : 'plastic']; }, true);
    B.group(); B.quad([-w, sp.floor, z0], [-w, sp.floor, z1], [w, sp.floor, z1], [w, sp.floor, z0], 'trim', 'carpet');
    [-1, 1].forEach(function (s) { seat(B, s * o.seat[0], o.seat[1], o.seat[2], 0.52, 0.42, D, sp.floor); });
    B.rbox(w * 1.72, 0.14, 0.48, 0.05, 'seat', null, place(0, 0.45, o.bench + 0.18, 0, -0.08, 0)); B.rbox(w * 1.72, 0.42, 0.13, 0.05, 'seat', null, place(0, 0.70, o.bench - 0.12, 0, -0.22, 0));
    B.group(); var zs = Math.min(o.bench - 0.22, -0.9); B.quad([-w, yb - 0.02, z0], [-w, yb - 0.02, zs], [w, yb - 0.02, zs], [w, yb - 0.02, z0], 'trim', 'plastic');
    B.rbox(w * 1.98, 0.17, 0.36, 0.05, 'trim', 'plastic', place(0, yb - 0.075, o.dash, 0, 0.05, 0));
    if (D) { B.rbox(0.36, 0.10, 0.16, 0.035, 'trim', 'plastic', place(o.seat[0], yb + 0.01, o.dash - 0.12, 0, 0, 0)); [0.075, -0.075].forEach(function (x) { B.turn([[0, 0.002], [0.045, 0.004], [0.050, 0.008], [0.054, 0]], 14, 'trim', ['dial', 'chrome', 'chrome'], place(o.seat[0] + x, yb + 0.012, o.dash - 0.205, PI / 2, 0, 0)); }); B.rbox(0.20, 0.055, 0.02, 0.008, 'trim', 'plastic', place(0, S.cab.at(S.cab.n, 0.86)[1] - 0.05, S.cab.at(S.cab.n, 0.84)[2] - 0.06, 0, 0.2, 0)); }
  }
  // two bumpers, each a bright blade with a rubber strip
  function bumpers(S, H, B, D, yf, yr, zf, zr, off) {
    var sec = D ? [[-0.052, -0.035], [-0.056, 0.004], [-0.045, 0.016], [0.045, 0.016], [0.056, 0.004], [0.052, -0.035]] : [[-0.055, -0.03], [-0.05, 0.016], [0.05, 0.016], [0.055, -0.03]];
    [[false, yf, zf], [true, yr, zr]].forEach(function (b) { rail(H, S, b[0], b[1], b[2], off, sec, 'chrome', D); if (D) rail(H, S, b[0], b[1], b[2] + (b[0] ? 0.01 : -0.01), off + 0.014, [[-0.018, -0.004], [-0.016, 0.010], [0.016, 0.010], [0.018, -0.004]], 'rubber', D); });
  }
  // along the side: a strip, door handles, a mirror
  function sideTrim(S, H, D, o) {
    if (!D) return; var P = [], N = [], i, n = by(D, 44, 24, 0); function flush() { if (P.length > 2) H.sweep(P, N, [[-o.w, -0.004], [-o.w * 0.7, 0.008], [o.w * 0.7, 0.008], [o.w, -0.004]], 'trim', o.st, { caps: true }); P = []; N = []; }
    for (i = 0; i <= n; i++) { var z = lerp(o.z0, o.z1, i / n), t = S.tz(z), a = S.archY(z); if (a > o.y - 0.03) { flush(); continue; } var v = S.vAt(t, o.y); P.push(S.wall(t, v)); N.push(S.normal(t, v)); } flush();
    [o.handle, o.handle2].forEach(function (h) { if (!h) return; var t2 = S.tz(h[0]), v2 = S.vAt(t2, h[1]), p = S.wall(t2, v2), m = S.normal(t2, v2), at = place(p[0] + m[0] * 0.018, p[1] + m[1] * 0.018, p[2], 0, 0, Math.atan2(m[1], m[0])); H.rbox(0.016, 0.020, 0.13, 0.006, 'trim', 'chrome', at); H.rbox(0.03, 0.028, 0.026, 0.008, 'trim', 'chrome', place(p[0] + m[0] * 0.006, p[1], p[2] + 0.055, 0, 0, 0)); H.rbox(0.03, 0.024, 0.02, 0.006, 'trim', 'chrome', place(p[0] + m[0] * 0.006, p[1], p[2] - 0.055, 0, 0, 0)); });
    if (o.mirror) { var x = S.wall(S.tz(o.mirror[0]), 1)[0]; if (o.mirror[2]) { H.tube([[x - 0.01, o.mirror[1] - 0.035, o.mirror[0]], [x + 0.015, o.mirror[1] + 0.03, o.mirror[0]], [x + 0.045, o.mirror[1] + 0.07, o.mirror[0]]], 0.007, 6, 'trim', 'chrome'); H.turn([[0, 0.030], [0.030, 0.024], [0.052, 0.008], [0.056, 0], [0.050, -0.002], [0, -0.002]], 16, 'trim', ['chrome', 'chrome', 'chrome', 'chrome', 'steel'], place(x + 0.05, o.mirror[1] + 0.075, o.mirror[0], -PI / 2 + 0.2, 0, 0)); }
      else { H.rbox(0.10, 0.03, 0.03, 0.008, 'trim', 'plastic', place(x, o.mirror[1] - 0.03, o.mirror[0], 0, 0, 0.3)); H.rbox(0.15, 0.095, 0.06, 0.022, 'trim', 'chrome', place(x + 0.105, o.mirror[1] + 0.015, o.mirror[0], -0.15, 0, 0)); H.rbox(0.128, 0.075, 0.01, 0.003, 'trim', 'steel', place(x + 0.100, o.mirror[1] + 0.015, o.mirror[0] - 0.029, -0.15, 0, 0)); } }
  }
  function wipers(S, B, D, xs, len) {
    if (!D) return; var G = S.cab; xs.forEach(function (x) { var pt = function (px, v, off) { var t = G.tx(Math.abs(px)), p = G.at(t, v), m = G.normal(t, v); return [Math.sign(px || 1) * (p[0] + m[0] * off), p[1] + m[1] * off, p[2] + m[2] * off]; };
      var a = pt(x, 0.03, 0.012), b = pt(x + len * 0.55, 0.16, 0.016); B.tube([a, mid(a, b, 0.5), b], 0.005, 5, 'trim', 'iron'); var P = []; for (var i = 0; i <= 5; i++) P.push(pt(x + len * (0.12 + 0.86 * i / 5), 0.135 + 0.045 * i / 5, 0.010)); B.tube(P, 0.0055, 4, 'trim', 'black'); });
  }

  // ------------------------------------------------------------------ materials
  var MAT = null;
  // the gaps, shade and dust on painted metal (js/locker.js uses it for its own paints; the material needs vertexColors).
  // uv: how far to the nearest gap along the car and to the nearest one across it, in metres. color: how open to the light
  C.paintwork = function (sh) {
    // (color: r how open to the sky; as far as blue stands above it, the paint is scratched off: marks.js)
    sh.vertexShader = 'varying vec4 vCar, vHurt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCar = vec4(uv, position.y, color.r); vHurt = vec4(position, color.b - color.r); vColor.rgb = vec3(color.r);');
    sh.fragmentShader = 'varying vec4 vCar, vHurt; float carGap, carDust, carHurt;\nfloat carH(vec2 p) { return fract(sin(dot(p, vec2(12.71, 31.17))) * 4375.85); }\nfloat carN(vec2 p) { vec2 i = floor(p), f = p - i; f *= f * (3.0 - 2.0 * f); return mix(mix(carH(i), carH(i + vec2(1.0, 0.0)), f.x), mix(carH(i + vec2(0.0, 1.0)), carH(i + 1.0), f.x), f.y); }\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n { vec2 d = abs(vCar.xy), w = max(fwidth(vCar.xy), vec2(0.0002)), g = clamp((0.0021 - d) / w + 0.5, 0.0, 1.0) * min(vec2(1.0), 0.0042 / w); carGap = max(g.x, g.y); float soft = 1.0 - smoothstep(0.002, 0.016, min(d.x, d.y)); carDust = 0.13 * smoothstep(0.46, 0.18, vCar.z);\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.074, 0.060), carDust); diffuseColor.rgb *= (1.0 - 0.22 * soft) * (1.0 - 0.93 * carGap); }\n carHurt = 0.0; { vec2 q = vec2((vHurt.z + vHurt.x) * 1.5, vHurt.y * 105.0); float fine = 1.0 - smoothstep(0.45, 1.1, fwidth(q.y)); if (vHurt.w > 0.004) {\n  float a = carN(q) * 0.55 + carN(q * vec2(2.6, 2.3) + 9.0) * 0.45, b = carN(vec2(vHurt.z * 5.0 + vHurt.x * 5.0, vHurt.y * 14.0)), e = 0.76 - 0.23 * vHurt.w; carHurt = mix(0.4 * vHurt.w * vHurt.w, smoothstep(e, e + 0.1, a * 0.62 + b * 0.38), fine);\n  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.10, 0.095, 0.09), vec3(0.36, 0.36, 0.355), smoothstep(0.35, 0.8, a)), carHurt); } }')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(roughnessFactor, 0.9, max(carGap, carDust * 3.0)), 0.5, carHurt);')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n { float up = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix).y; clearcoatRadiance *= 0.2 + 0.8 * smoothstep(0.02, 0.30, up); }')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat *= (1.0 - carGap) * (1.0 - carHurt) * (1.0 - 4.0 * carDust) * smoothstep(0.35, 0.9, vCar.w);');
  };
  C.mats = function () {
    if (MAT) return MAT; var glow = (RP.MapTex && RP.MapTex.glowU) || { value: 0.3 };   // (by day hardly anything, 1 at dusk)
    var trimMat = function (u) {
      var m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }); m.name = 'car-trim'; m.onBeforeCompile = function (sh) {   // uv: roughness (+ 2 for bright metal), glow
        sh.uniforms.uGlow = u; sh.vertexShader = 'varying vec2 vTr;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTr = uv;');
        sh.fragmentShader = 'uniform float uGlow; varying vec2 vTr;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fract(vTr.x * 0.5) * 2.0;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = step(1.5, vTr.x);')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vTr.y * uGlow * 2.4;');
      };
      m.customProgramCacheKey = function () { return 'car-trim2'; }; return m;
    };
    var trim = trimMat({ value: 0.04 }), trimOn = trimMat({ get value() { return 0.06 + glow.value; } }), tail = new T.MeshStandardMaterial({ color: RP.col('#8d1210'), roughness: 0.14, metalness: 0, emissive: RP.col('#d81a10'), emissiveIntensity: 0.05 });
    var tailOn = tail.clone(), lit = tail.clone(); tailOn.emissiveIntensity = 0.5; lit.emissiveIntensity = 2.6; tail.name = 'car-tail'; tailOn.name = 'car-tail-on'; lit.name = 'car-tail-lit';
    var glass = new T.MeshPhysicalMaterial({ color: RP.col('#1b2624'), roughness: 0.03, metalness: 0, transparent: true, opacity: 0.24, side: T.DoubleSide, depthWrite: false }); glass.name = 'car-glass'; glass.userData.farCol = RP.col('#1d2829');
    glass.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a = clamp(max(diffuseColor.a, 0.9 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0)) + 0.55 * dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(0.33)), 0.0, 1.0);\n#include <opaque_fragment>'); };
    glass.customProgramCacheKey = function () { return 'car-glass1'; };
    // varnished mahogany. uv.x counts planks (over 100: a deck, with pale caulking between them), uv.y runs along them in metres
    var wood = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, specularIntensity: 0.2 }); wood.name = 'varnish';
    wood.onBeforeCompile = function (sh) {
      sh.vertexShader = 'varying vec2 vPl;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPl = uv;');
      sh.fragmentShader = 'varying vec2 vPl;\nfloat wH(vec2 p) { p = fract(p * vec2(0.3183, 0.3678)); p += dot(p, p.yx + 19.19); return fract(p.x * p.y * 95.43); }\nfloat wN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wH(i), wH(i + vec2(1.0, 0.0)), f.x), mix(wH(i + vec2(0.0, 1.0)), wH(i + vec2(1.0, 1.0)), f.x), f.y); }\n' + sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n { float n = floor(vPl.x), f = fract(vPl.x), e = min(f, 1.0 - f), w = max(fwidth(vPl.x), 1e-4), dk = step(100.0, vPl.x), h = wH(vec2(n, 3.7)), g = wN(vec2(vPl.x * 11.0, vPl.y * 2.1 + h * 40.0)) * 0.6 + wN(vec2(vPl.x * 31.0, vPl.y * 5.0 + h * 17.0)) * 0.4;\n float half_ = mix(0.02, 0.055, dk), line = clamp((half_ - e) / w + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half_ / w);\n diffuseColor.rgb *= mix(1.0, 0.62 + 0.62 * g + 0.22 * h, 1.0 - smoothstep(0.3, 1.2, w * 4.0)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 0.35, vec3(0.62, 0.54, 0.38), dk), line); }')
        .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n { float up = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix).y; clearcoatRadiance *= 0.25 + 0.75 * smoothstep(0.0, 0.30, up); }');
    };
    wood.customProgramCacheKey = function () { return 'varnish1'; };
    // netting in a heap: strands of two layers over the dark between them. uv in metres along the net
    var net = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }); net.name = 'net';
    net.onBeforeCompile = function (sh) {
      sh.vertexShader = 'varying vec2 vNt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vNt = uv;');
      sh.fragmentShader = 'varying vec2 vNt;\nfloat mesh_(vec2 p, float s, float r) { vec2 q = vec2(p.x + p.y, p.x - p.y) / s, w = max(fwidth(q), vec2(1e-4)), d = abs(fract(q) - 0.5), l = clamp((r - d) / w + 0.5, 0.0, 1.0) * min(vec2(1.0), 2.0 * r / w); return max(l.x, l.y); }\n' + sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n { float a = mesh_(vNt + 0.006 * sin(vNt.yx * 60.0), 0.034, 0.10), b = mesh_(vNt * mat2(0.82, 0.57, -0.57, 0.82) + 0.01 * sin(vNt.yx * 23.0), 0.041, 0.10); diffuseColor.rgb *= 0.26 + 1.3 * a + 0.65 * b * (1.0 - a); }');
    };
    net.customProgramCacheKey = function () { return 'net1'; };
    var blur = []; for (var bi = 1; bi <= BLURS; bi++) { var bm = trimMat({ value: 0.04 }); bm.name = 'car-blur'; bm.transparent = true; bm.opacity = bi / BLURS; bm.depthWrite = false; bm.polygonOffset = true; bm.polygonOffsetFactor = bm.polygonOffsetUnits = -1; blur.push(bm); }
    return (MAT = { varnish: wood, blur: blur, net: net, trim: trim, trimOn: trimOn, tail: tail, tailOn: tailOn, lit: lit, glass: glass, seat: new T.MeshStandardMaterial({ color: RP.col('#6b3a20'), roughness: 0.5 }) });
  };
  var PAINT = {};
  C.paint = function (hex) {
    if (PAINT[hex]) return PAINT[hex]; var m = new T.MeshPhysicalMaterial({ color: RP.col(hex), roughness: 0.75, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, specularIntensity: 0.12, vertexColors: true });
    m.name = 'car-paint'; m.onBeforeCompile = C.paintwork; m.customProgramCacheKey = function () { return 'car-paint2'; }; return (PAINT[hex] = m);
  };

  // plain satin paint, a little worn and dirty low down (boats, scooters)
  var COAT = {};
  C.coat = function (hex) { return COAT[hex] || (COAT[hex] = Object.assign(new T.MeshStandardMaterial({ color: RP.col(hex), roughness: 0.36, metalness: 0, vertexColors: true }), { name: 'coat' })); };

  // ------------------------------------------------------------------ putting one together
  var GEO = {};
  // distance from a point to the nearest gap that runs along the car, or across it (both sides have the same ones)
  function seamDist(p, seams, along) {
    var x = Math.abs(p[0]), y = p[1], z = p[2], best = 0.25; for (var s = 0; s < seams.length; s++) {
      var L = seams[s], b4 = L.box; if (!L.along === along) continue; if (!b4) { b4 = L.box = [9, 9, 9, -9, -9, -9]; L.forEach(function (q) { for (var k = 0; k < 3; k++) { b4[k] = Math.min(b4[k], q[k]); b4[k + 3] = Math.max(b4[k + 3], q[k]); } }); }
      if (Math.hypot(Math.max(b4[0] - x, 0, x - b4[3]), Math.max(b4[1] - y, 0, y - b4[4]), Math.max(b4[2] - z, 0, z - b4[5])) >= best) continue;
      for (var i = 0; i < L.length - 1; i++) { var a = L[i], b = L[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = dx * dx + dy * dy + dz * dz || 1e-9, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l, 0, 1), d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t); if (d < best) best = d; } } return best;
  }
  function shapes(type, D) {
    var k = type + D; if (GEO[k]) return GEO[k]; var sp = SPEC[type], S = new Shape(sp), H = new Bag(), B = new Bag(), seams = [];
    var sk = skin(H, S, D, seams); if (sp.cab) { cabin(H, S, D, seams); if (D) lining(H, S); } CAR[type](S, H, B, D, sk); H.mirror(); B.t = H.t.concat(B.t);
    var uv = function (p, q) { return q.k === 'paint' ? [seamDist(p, seams, true), seamDist(p, seams, false)] : styleUv(q); };
    var open = function (p) { var y = S.archY(p[2]), o = 0.62 + 0.38 * sstep(0.17, 0.36, p[1]); return y && Math.abs(p[0]) > 0.5 ? o * (0.72 + 0.28 * sstep(0, 0.05, Math.hypot(p[2] - (p[2] > 0 ? sp.wb / 2 : -sp.wb / 2), p[1] - sp.R) - sp.arch)) : o; };
    return (GEO[k] = { S: S, geo: D ? B.finish({ uv: uv, open: open }) : null, bag: B, sp: sp });
  }
  function wheelGeo(type, side, D) {
    var k = 'w' + type + side + D; if (GEO[k]) return GEO[k]; var B = wheel(type, SPEC[type].R, SPEC[type].wide, D); if (side < 0) { B.mirror(); B.t = B.t.filter(function (q) { return q.m; }); } return (GEO[k] = D ? B.finish({ crease: 34 }).trim : B);
  }
  // At speed the eye (and a film camera) sees no windows, slots or fins in a wheel, only a smooth ring of what they come to on
  // average. BLUR: how many of them go round, the ring's shape [radius, out] in R and half widths, the metal they are cut in
  // and how much of the way round is dark at a radius. C.blurOf(type, v): 0 sharp to BLURS all smooth, by how far a window
  // gets towards the place of the next one in a sixtieth of a second.
  var BLURS = 6, BLUR = {
    spider: { n: 8, at: [[0.20, 0.84], [0.24, 0.826], [0.29, 0.804], [0.30, 0.80], [0.34, 0.76], [0.38, 0.72], [0.42, 0.68], [0.46, 0.64], [0.50, 0.60], [0.53, 0.553], [0.565, 0.50]], st: 'silver', dark: function (r) { var u = Math.abs(r - 0.41) / 0.111; return u >= 1 ? 0 : 8 / PI * 0.07 * (0.62 + 0.80 * (r - 0.30) / 0.22) / r * Math.pow(1 - Math.pow(u, 3.4), 1 / 3.4); } },
    city: { n: 12, at: [[0.40, 0.50], [0.43, 0.476], [0.445, 0.465], [0.465, 0.446], [0.485, 0.43], [0.50, 0.417], [0.52, 0.40]], st: 'silver', dark: function (r) { var u = Math.abs(r - 0.465) / 0.03; return u >= 1 ? 0 : 12 / PI * 0.085 * Math.sqrt(1 - u * u); } },
    berlina: { n: 24, at: [[0.24, 0.905], [0.30, 0.90], [0.38, 0.89], [0.48, 0.875], [0.565, 0.86]], st: 'silver', dark: function (r) { return 0.38; } }
  };
  C.blurOf = function (type, v) { var b = BLUR[type]; return b ? Math.round(BLURS * sstep(0.12, 0.5, Math.abs(v) / SPEC[type].R / 60 * b.n / (2 * PI))) : 0; };
  function blurGeo(type, side, D) {
    var k = 'b' + type + side + D; if (GEO[k]) return GEO[k]; var b = BLUR[type], R = SPEC[type].R, h = SPEC[type].wide / 2, B = new Bag();
    B.turn(b.at.map(function (p) { return [p[0] * R, p[1] * h + 0.002]; }), D > 1 ? 26 : 16, 'trim', b.st); if (side < 0) { B.mirror(); B.t = B.t.filter(function (q) { return q.m; }); }
    var g = B.finish({ crease: 60 }).trim, P = g.attributes.position, K = g.attributes.color, i; for (i = 0; i < P.count; i++) { var m = 1 - 0.97 * b.dark(Math.hypot(P.getY(i), P.getZ(i)) / R); K.setXYZ(i, K.getX(i) * m, K.getY(i) * m, K.getZ(i) * m); }
    return (GEO[k] = g);
  }
  // the ring over each wheel, as strong as its speed asks for (nothing is drawn below a walking pace)
  C.spinBlur = function (g, type, v) {
    var k = C.blurOf(type, v), W = g.userData.wheels; if (g.userData.blur === k) return; g.userData.blur = k;
    for (var i = 0; i < W.length; i++) if (W[i].blur) { W[i].blur.visible = k > 0; if (k) W[i].blur.material = C.mats().blur[k - 1]; }
  };
  // what craft.js adds: MAKE[type](D) gives { bag, uv } for each level of detail
  var MAKE = C.MAKE = {};
  function geos(type, D) { var k = 'm' + type + D; if (!MAKE[type]) return shapes(type, D).geo; if (!GEO[k]) { var m = MAKE[type](D); GEO[k] = m.bag.finish({ uv: m.uv, crease: m.crease }); } return GEO[k]; }
  function matOf(k, hex) { return k === 'paint' ? C.paint(hex) : k === 'coat' ? C.coat(hex) : C.mats()[k]; }
  function near() { return RP.R.qname === 'low' ? 1 : 2; }
  function mesh(g, m) { var o = new T.Mesh(g, m); o.receiveShadow = true; return o; }
  function wheelsAt(type) { var sp = SPEC[type], x = sp.W / 2 - sp.wide / 2 - 0.028, z = sp.wb / 2; return [[1, x, z], [-1, -x, z], [1, x, -z], [-1, -x, -z]].map(function (k) { return { side: k[0], x: k[1], y: sp.R, z: k[2] }; }); }
  C.model = function (type, hex) {
    var D = near(), g = new T.Group(), G = geos(type, D), ty = RP.Vehicles.TYPES[type], Q = C.mats();
    Object.keys(G).forEach(function (k) { if (G[k]) g.add(g.userData[k] = mesh(G[k], matOf(k, hex))); });
    if (!GEO.steer) GEO.steer = steering().finish().trim; var sw = mesh(GEO.steer, Q.trim), se = ty.seat, yb = ty.open ? 0.70 : 0.78; if (ty.water) { sw.position.set(se[0], 0.72, se[2] + 0.5); sw.rotation.x = -0.5; } else { sw.position.set(se[0], yb, se[2] + 0.44); sw.rotation.x = -0.45; } g.add(sw); g.userData.wheel = sw;
    g.userData.wheels = []; if (SPEC[type] && !MAKE[type]) wheelsAt(type).forEach(function (k) { var w = mesh(wheelGeo(type, k.side, D), Q.trim), spin = new T.Group(), piv = new T.Group(); spin.add(w); piv.position.set(k.x, k.y, k.z); piv.add(spin); g.add(piv); var bl = mesh(blurGeo(type, k.side, D), Q.blur[0]); bl.visible = false; piv.add(bl); g.userData.wheels.push({ piv: piv, spin: spin, blur: bl, front: k.z > 0 }); });
    return g;
  };
  // a car in use has its lamps on (they shine as much as the street lamps do); braking lights the tail
  C.lamps = function (g, on, brake) { var Q = C.mats(), u = g.userData, k = brake ? 2 : on ? 1 : 0; if (u.lamps === k || !u.tail) return; u.lamps = k; u.trim.material = k ? Q.trimOn : Q.trim; u.tail.material = k > 1 ? Q.lit : k ? Q.tailOn : Q.tail; };
  // the same thing in one piece, for the distance and for its shadow. Painted corners are marked with a red of -1
  function plain(type) {
    var k = 'f' + type; if (GEO[k]) return GEO[k]; var B = new Bag(), mark = new T.Color(-1, 1, 1); LITE = RP.R.qname === 'low';
    if (MAKE[type]) B.t = MAKE[type](0).bag.t; else { B.t = shapes(type, 0).bag.t.slice(); wheelsAt(type).forEach(function (w, i) { wheelGeo(type, w.side, 0).t.forEach(function (q) { B.t.push({ p: q.p.map(function (p) { return [p[0] + w.x, p[1] + w.y, p[2] + w.z]; }), k: 'trim', s: q.s, g: q.g + (i + 1) * 0.1 }); }); }); }
    LITE = false; return (GEO[k] = B.finish({ one: true, hex: { paint: mark, coat: mark, glass: RP.col('#1d2829'), seat: RP.col('#6b3a20') } }).one);
  }
  function farGeo(type, hex) {
    var k = 'f' + type + hex, G = plain(type), H = GEO[k]; if (H) return H; H = GEO[k] = new T.BufferGeometry(); H.setIndex(G.index); H.setAttribute('position', G.attributes.position); H.setAttribute('normal', G.attributes.normal); H.boundingSphere = G.boundingSphere;
    var c = RP.col(hex), q = new Float32Array(G.attributes.color.array); for (var i = 0; i < q.length; i += 3) if (q[i] < 0) { q[i] = c.r; q[i + 1] = c.g; q[i + 2] = c.b; } H.setAttribute('color', new T.BufferAttribute(q, 3)); return H;
  }
  C.far = function (type, hex) { var m = new T.Mesh(farGeo(type, hex), RP.farMat()); m.name = 'far'; m.castShadow = false; m.visible = false; return m; };
  C.shade = function (type) { var m = new T.Mesh(plain(type), RP.farMat()); m.name = 'shade'; m.castShadow = true; m.layers.set(2); return m; };
  // The same shape for what is only a few pixels wide: corners within a third of a metre of each other move to where the furthest out of them is,
  // and what falls flat is left out. Each keeps its own colour and roughly its own way of facing
  var SMALL = new WeakMap(), FINE = new WeakMap(), TINY = { low: 75, medium: 160, high: 240 };   // (from how far, in metres)
  function small(G) {
    var H = SMALL.get(G); if (H) return H; var P = G.attributes.position.array, N = G.attributes.normal.array, Q = G.attributes.color.array, I = G.index, S = 0.34, at = [], out = {}, id = {}, had = {}, p = [], n = [], c = [], ix = [], i, k, t;
    if (I.count < 1500) { SMALL.set(G, G); return G; }   // (small as it is)
    for (i = 0; i < P.length; i += 3) { var x = P[i], y = P[i + 1], z = P[i + 2], d = x * x + (y - 0.6) * (y - 0.6) + z * z; k = at[i / 3] = Math.round(x / S) + ' ' + Math.round(y / S) + ' ' + Math.round(z / S); if (!out[k] || d > out[k][3]) out[k] = [x, y, z, d]; }
    function corner(v) {
      var o = v * 3, w = [0, 1, 2].map(function (e) { return Math.round(N[o + e] * 1.2); }), key = at[v] + '|' + w + '|' + Math.round(Q[o] * 99) + ',' + Math.round(Q[o + 1] * 99) + ',' + Math.round(Q[o + 2] * 99), e = id[key], q = out[at[v]];
      if (e == null) { e = id[key] = p.length / 3; p.push(q[0], q[1], q[2]); n.push(0, 0, 0); c.push(Q[o], Q[o + 1], Q[o + 2]); } n[e * 3] += N[o]; n[e * 3 + 1] += N[o + 1]; n[e * 3 + 2] += N[o + 2]; return e;
    }
    for (i = 0; i < I.count; i += 3) {
      t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; k = t.map(function (v) { return at[v]; }); if (k[0] === k[1] || k[1] === k[2] || k[0] === k[2]) continue;
      while (k[0] > k[1] || k[0] > k[2]) { k.push(k.shift()); t.push(t.shift()); } k = k.join('|'); if (!had[k]) { had[k] = 1; ix.push(corner(t[0]), corner(t[1]), corner(t[2])); }
    }
    for (i = 0; i < n.length; i += 3) { k = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= k; n[i + 1] /= k; n[i + 2] /= k; }
    H = new T.BufferGeometry(); [['position', p], ['normal', n], ['color', c]].forEach(function (e) { H.setAttribute(e[0], new T.Float32BufferAttribute(e[1], 3)); }); H.setIndex(ix); H.boundingSphere = G.boundingSphere;
    SMALL.set(G, H); FINE.set(H, G); return H;
  }
  // m: a far shape; d: how far off it is
  C.size = function (m, d) { var F = FINE.get(m.geometry), on = d > (TINY[RP.R.qname] || 140); if (on && !F) m.geometry = small(m.geometry); else if (!on && F) m.geometry = F; };

  // ------------------------------------------------------------------ parked
  var PARK = [], LOTS = {}, last = new T.Vector3(1e9, 0, 0), _fw = new T.Vector3(), _vp = new T.Matrix4(), _fr = new T.Frustum(); last.f = new T.Vector3();   // (where the lists were last made; f, fov, aspect: looking which way, how wide)
  // how near a thing has to be to be drawn in full, and how far off it is still drawn, in metres (n, at the quality's own scale)
  var NEAR = { low: 0.42, medium: 1, high: 1.6 }, REACH = C.REACH = { city: [50, 1], berlina: [50, 1], spider: [50, 1] };
  C.parked = function () { return PARK; };
  C.clear = function () { PARK.forEach(function (o) { if (o.g && o.g.parent) o.g.parent.remove(o.g); }); Object.keys(LOTS).forEach(function (k) { [LOTS[k], LOTS[k].userData.sun].forEach(function (m) { if (m && m.parent) m.parent.remove(m); }); }); PARK = []; LOTS = {}; last.set(1e9, 0, 0); };
  C.park = function (type, hex, x, y, z, yaw, o) {
    o = o || {}; var r = { type: type, hex: hex, m: new T.Matrix4(), x: x, y: y, z: z, yaw: yaw || 0, pitch: o.pitch || 0, roll: o.roll || 0, s: o.s || 1, bob: o.bob ? 1 + PARK.length : 0, lvl: 9 }; put(r, 0, 0, 0); PARK.push(r);
  };
  var _p = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3();
  function put(r, dy, dp, dr) { r.m.compose(_p.set(r.x, r.y + dy, r.z), _q.setFromEuler(_e.set(r.pitch + dp, r.yaw, r.roll + dr, 'YXZ')), _s.setScalar(r.s)); }
  // everything a parked one is made of, as one still picture: kind of surface -> geometry
  function parts(type) {
    var D = near(), k = 's' + type + D; if (GEO[k]) return GEO[k]; var G = geos(type, D), out = {}; Object.keys(G).forEach(function (n) { out[n] = G[n]; }); if (MAKE[type]) return (GEO[k] = out);
    out.trim = join([[G.trim, 0, 0, 0]].concat(wheelsAt(type).map(function (w) { return [wheelGeo(type, w.side, D), w.x, w.y, w.z]; }))); return (GEO[k] = out);
  }
  function join(L) {
    var n = 0, m = 0, g = new T.BufferGeometry(); L.forEach(function (e) { n += e[0].attributes.position.count; m += e[0].index.count; });
    var A = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), uv: new Float32Array(n * 2), color: new Float32Array(n * 3) }, I = new Uint32Array(m), v = 0, i0 = 0;
    L.forEach(function (e) {
      var q = e[0], c = q.attributes.position.count, i; ['normal', 'uv', 'color', 'position'].forEach(function (k) { A[k].set(q.attributes[k].array, v * (k === 'uv' ? 2 : 3)); }); for (i = 0; i < c; i++) { A.position[(v + i) * 3] += e[1]; A.position[(v + i) * 3 + 1] += e[2]; A.position[(v + i) * 3 + 2] += e[3]; }
      for (i = 0; i < q.index.count; i++) I[i0 + i] = q.index.array[i] + v; v += c; i0 += q.index.count;
    });
    Object.keys(A).forEach(function (k) { g.setAttribute(k, new T.BufferAttribute(A[k], k === 'uv' ? 2 : 3)); }); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
  }
  // over the bottom boards of an open boat afloat, a sheet nobody sees: it keeps the sea from being drawn inside the hull
  var _ride = {}, LID;
  function lid(type) {
    var k = 'lid' + type, L; if (GEO[k] === undefined) { L = MAKE[type](0).lid; GEO[k] = L ? C.fan(L) : null; } if (!GEO[k]) return null;
    LID = LID || new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }); var m = new T.Mesh(GEO[k], LID); m.name = 'lid'; m.renderOrder = 1; m.matrixAutoUpdate = false; return m;
  }
  C.fan = function (P) { var g = new T.BufferGeometry(), v = [], ix = []; P.forEach(function (p, i) { v.push(p[0], p[1], p[2]); if (i > 1) ix.push(0, i - 1, i); }); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  C.still = function (type, hex) { var g = new T.Group(), G = parts(type); Object.keys(G).forEach(function (k) { g.add(mesh(G[k], matOf(k, hex))); }); g.add(C.shade(type)); g.children.forEach(function (m) { m.matrixAutoUpdate = false; }); g.matrixAutoUpdate = false; return g; };
  function lotMat() {
    if (lotMat.m) return lotMat.m; var m = lotMat.m = RP.farMat().clone(); m.name = 'parked-far';
    m.onBeforeCompile = function (sh) { sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', 'vColor = vec4(color.r < 0.0 ? instanceColor : color, 1.0);'); }; m.customProgramCacheKey = function () { return 'parked1'; }; return m;
  }
  // after the map is built: one full copy of each parked thing (they share their shapes), and one set of far shapes per type
  // stood on the ground: tilted the way the ground runs under it and let down until it touches. REST[type] = the points it
  // can stand on (wheels, a hull's bottom), sunk in by `sink`; o.roll given by the map stays as a list to one side
  var REST = C.REST = {};
  function rest(o) {
    var R = REST[o.type], W = RP.W; if (!R && SPEC[o.type] && !MAKE[o.type]) R = REST[o.type] = { at: [].concat.apply([], wheelsAt(o.type).map(function (w) { return [[w.x, 0, w.z]]; })), sink: 0.004 };
    if (o.bob || !R) return; var c = Math.cos(o.yaw), s = Math.sin(o.yaw), y0 = o.y, hx = 0, hz = 0, up = function (x, z) { return W.ground(o.x + (x * c + z * s) * o.s, o.z + (z * c - x * s) * o.s, y0 + 0.4, 0.5).y; };
    R.at.forEach(function (p) { hx = Math.max(hx, Math.abs(p[0])); hz = Math.max(hz, Math.abs(p[2])); }); hx = Math.max(hx, 0.2);
    o.pitch += Math.atan2(up(0, -hz) - up(0, hz), 2 * hz * o.s); o.roll += Math.atan2(up(hx, 0) - up(-hx, 0), 2 * hx * o.s); o.y = 0; put(o, 0, 0, 0);
    var y = -1e9; R.at.forEach(function (p) { _p.set(p[0], p[1], p[2]).applyMatrix4(o.m); y = Math.max(y, W.ground(_p.x, _p.z, y0 + 0.4, 0.5).y - _p.y); }); o.y = y - (R.sink || 0); put(o, 0, 0, 0);
  }
  // the far shapes once more, for the kept map of the sun's shadows (sunmap.js): `cast` lays out those whose shadows reach the square it is about to draw (as Flora.cast does)
  C.casters = function (scene, mat) { Object.keys(LOTS).forEach(function (t) { var L = LOTS[t], m = L.userData.sun = new T.InstancedMesh(plain(t), mat, L.userData.list.length); m.name = 'parked ' + t; m.frustumCulled = m.matrixAutoUpdate = false; m.visible = false; scene.add(m); }); };
  C.cast = function (x0, z0, x1, z1, kx, kz, m) {
    var ex = Math.sqrt(1 + kx * kx), ez = Math.sqrt(1 + kz * kz), all = 0;
    Object.keys(LOTS).forEach(function (t) {
      var im = LOTS[t].userData.sun, r, n = 0; if (!im) return; r = im.geometry.boundingSphere || (im.geometry.computeBoundingSphere(), im.geometry.boundingSphere);
      LOTS[t].userData.list.forEach(function (o) { var e = r.radius * o.s, c = _p.copy(r.center).applyMatrix4(o.m), x = c.x - kx * c.y, z = c.z - kz * c.y; if (e > Math.max(0.8, m * 1.3) && x - e * ex < x1 && x + e * ex > x0 && z - e * ez < z1 && z + e * ez > z0) im.setMatrixAt(n++, o.m); });
      im.count = n; im.visible = n > 0; all += n; if (n) im.instanceMatrix.needsUpdate = true;
    }); return all;
  };
  C.finish = function () {
    PARK.forEach(rest);
    var by = {}; PARK.forEach(function (o) { (by[o.type] = by[o.type] || []).push(o); });
    Object.keys(by).forEach(function (t) {
      var im = LOTS[t] = new T.InstancedMesh(plain(t), lotMat(), by[t].length); im.name = 'parked ' + t; im.frustumCulled = false; im.count = 0; im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(by[t].length * 3), 3); im.matrixAutoUpdate = false; im.userData.list = by[t]; RP.R.scene.add(im);
      by[t].forEach(function (o) { var g = o.g = C.still(t, o.hex); if (o.bob && MAKE[t] && lid(t)) g.add(lid(t)); g.matrix.copy(o.m); g.visible = false; g.updateMatrixWorld(true); RP.R.scene.add(g); });
    });
  };
  C.stream = function (cam, t) {
    // boats afloat near the camera ride the swell
    for (var i = 0; i < PARK.length; i++) {
      var b = PARK[i]; if (!b.bob || b.lvl > 1 || (b.x - cam.x) * (b.x - cam.x) + (b.z - cam.z) * (b.z - cam.z) > 44100) continue;
      RP.Sea.ride(b.x, b.z, b.yaw, 2.1 * b.s, 0.7 * b.s, _ride); put(b, _ride.y + Math.sin(t * 0.9 + b.bob * 1.7) * 0.012, _ride.pitch, _ride.roll + Math.sin(t * 1.1 + b.bob) * 0.03);
      if (b.lvl) { if (b.i >= 0) { LOTS[b.type].setMatrixAt(b.i, b.m); LOTS[b.type].instanceMatrix.needsUpdate = true; } } else { b.g.matrix.copy(b.m); b.g.updateMatrixWorld(true); }
    }
    // which are near enough, and of the far ones which are in the picture (a few degrees more: the list stays good while the view turns that far)
    var view = RP.R.camera, fw = view.getWorldDirection(_fw), rad; if (!PARK.length || (last.distanceToSquared(cam) < 1 && fw.dot(last.f) > 0.9986 && Math.abs(view.fov - last.fov) < 2 && view.aspect === last.aspect)) return;
    last.copy(cam); last.f.copy(fw); last.fov = view.fov; last.aspect = view.aspect; _fr.setFromProjectionMatrix(_vp.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse)); var q = NEAR[RP.R.qname] || 1, far = (RP.B && RP.B.range && RP.B.range.far) || 480, col = new T.Color();
    Object.keys(LOTS).forEach(function (t) {
      var im = LOTS[t], L = im.userData.list, r = REACH[t] || [30, 0.5], ch = false, n = 0, first = 1e9; if (!im.geometry.boundingSphere) im.geometry.computeBoundingSphere(); rad = im.geometry.boundingSphere.radius + im.geometry.boundingSphere.center.length();
      L.forEach(function (o) {
        var d = Math.hypot(o.x - cam.x, o.y - cam.y, o.z - cam.z), l = d < r[0] * q * (o.lvl === 0 ? 1.06 : 1) ? 0 : d < far * r[1] ? 1 : 2, i, on = l === 1;
        for (i = 0; on && i < 6; i++) on = _fr.planes[i].distanceToPoint(_p.set(o.x, o.y, o.z)) > -(rad * o.s + d * 0.07 + 1);
        if (on) first = Math.min(first, d); if (l !== o.lvl) { o.lvl = l; o.g.visible = l === 0; ch = true; } if (on !== o.on) { o.on = on; ch = true; }
      });
      if (first < 1e9) C.size(im, first); if (!ch) return; L.forEach(function (o) { o.i = -1; if (!o.on) return; o.i = n; im.setMatrixAt(n, o.m); im.instanceColor.setXYZ(n, col.copy(RP.col(o.hex)).r, col.g, col.b); n++; }); im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
    });
  };
  C.U = { lerp: lerp, clamp: clamp, sstep: sstep, sub: sub, add: add, mid: mid, cross: cross, dot: dot, unit: unit, dist: dist, by: by, plate: plate, seat: seat, sideWheel: wheel };
  C.body = function (sp, D, more) { var S = new Shape(sp), H = new Bag(), B = new Bag(), seams = [], sk = skin(H, S, D, seams); if (sp.cab) { cabin(H, S, D, seams); if (D) lining(H, S); } more(S, H, B, sk, { panel: panel, lamp: lamp, bumpers: bumpers, sideTrim: sideTrim, wipers: wipers }); H.mirror(); B.t = H.t.concat(B.t); return { S: S, bag: B, uv: function (p, q) { return q.k === 'paint' ? [seamDist(p, seams, true), seamDist(p, seams, false)] : styleUv(q); } }; };
})();
