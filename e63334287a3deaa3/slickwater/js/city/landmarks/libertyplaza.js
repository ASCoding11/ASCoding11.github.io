/*
 * The plaza round 28 Liberty Street: speckled granite in slabs of a metre and a half, a white sculpture as high as a three-storey house, drawn round with
 * black lines, the round garden of dark stones behind its rail, and red parasols over the tables. Where it all stands: the State's aerial photo of 2024. How
 * high (10.4 m) and wide (11 m) the sculpture is and where its parts stand: the laser scan of 2017. What stone and white look like: an open street photo
 * (credits/downtown.md). Its shapes are our own, clouds on crooked legs: only that something of this size, white with black lines, stands there is true.
 * (Life's garden lies 4 m down in a well; our ground is flat, so it lies on it.)
 */
// made: liberty28plaza
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, Y = 0.15;
  function plain(n, wall, o) { S(n, Object.assign({ kind: 0, tex: 'stucco', wall: wall, jw: 0, jh: 0, grit: 0.45 }, o)); }
  plain('lpWhite', '#d6d2c8', { rough: 0.7, grit: 0.6 }); plain('lpInk', '#121314', { rough: 0.55, grit: 0.1 }); plain('lpRed', '#b3202a', { rough: 0.85, grit: 0.2 }); plain('lpRedD', '#8e1720', { rough: 0.85, grit: 0.2 });
  plain('lpSteel', '#b9bcbd', { rough: 0.35, metal: 0.4, grit: 0.1 }); plain('lpRim', '#bdbab2', { tex: 'stone', rough: 0.7, jw: 1.4, jh: 0.6 }); plain('lpFloor', '#6d6b66', { tex: 'setts', rough: 0.8 }); plain('lpWave', '#a5a198', { tex: 'stone', rough: 0.8 }); plain('lpRock', '#34363a', { tex: 'rock', rough: 0.8, grit: 1 });
  plain('lpGran', '#898987', { tex: 'asphalt', rough: 0.75, jw: 1.5, jh: 1.0, grit: 1.3 });
  var CX = 984.4, CZ = 5849.2, GX = 960.5, GZ = 5861.5, GR = 8.9;
  // the paving, from the City's plan of the plaza; inside it the glass of the lobby
  var PLAZA = [902.5, 5771, 895, 5833, 897, 5836, 941.5, 5845, 943, 5848.5, 939, 5880.5, 942.5, 5884, 1001, 5894, 1004, 5893, 1015, 5811, 1014.5, 5809], GLASS = [923.5, 5825.1, 1001.8, 5841, 1007.1, 5814.9, 928.8, 5799], TURN = -0.2007;

  // ---- soft shapes: rings of points, closed, joined to a skin with a smooth shine
  function skin(k, R, s) {
    var n = R[0].length, m = R.length, b = k.n, i, j, sg = 0, q = [0, 0, 0], N = [], mid = Math.floor(m / 2); R[mid].forEach(function (p) { q[0] += p[0] / n; q[1] += p[1] / n; q[2] += p[2] / n; });
    for (j = 0; j < m; j++) for (i = 0; i < n; i++) { var a = R[j][(i + 1) % n], c = R[j][(i + n - 1) % n], u = R[Math.min(m - 1, j + 1)][i], d = R[Math.max(0, j - 1)][i], e = L.norm(L.cross([a[0] - c[0], a[1] - c[1], a[2] - c[2]], [u[0] - d[0], u[1] - d[1], u[2] - d[2]])), p = R[j][i]; N.push(e); if (j === mid) sg += e[0] * (p[0] - q[0]) + e[1] * (p[1] - q[1]) + e[2] * (p[2] - q[2]); }
    sg = sg < 0 ? -1 : 1; for (j = 0; j < m; j++) for (i = 0; i < n; i++) { p = R[j][i]; e = N[j * n + i]; k.v(p[0], p[1], p[2], e[0] * sg, e[1] * sg, e[2] * sg, p[0] + p[2] * 0.7, p[1] + p[2] * 0.3, s, 1); }
    for (j = 0; j + 1 < m; j++) for (i = 0; i < n; i++) { var w = (i + 1) % n, A = b + j * n + i, B = b + j * n + w, C = A + n, D = B + n; if (sg > 0) { k.t(A, B, D); k.t(A, D, C); } else { k.t(A, D, B); k.t(A, C, D); } }
  }
  // a leg: a crooked post that swells and thins. P: [x, y, z, r] ...; at(t, h) is the point of its skin round at t, h of the way up
  function Leg(P, seed) {
    var M = RP.M.rng(seed), a = M() * 6, b = M() * 6, m = P.length - 1;
    this.at = function (t, h) {
      var f = Math.max(0, Math.min(0.9999, h)) * m, i = Math.floor(f), p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(m, i + 2)], q; f -= i;
      q = [0, 1, 2, 3].map(function (j) { return 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * f + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * f * f + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * f * f * f); });
      var r = q[3] * (1 + 0.15 * Math.sin(2 * t + q[1] * 0.8 + a) + 0.10 * Math.sin(3 * t - q[1] * 1.2 + b)); return [CX + q[0] + Math.sin(t) * r, Y + q[1], CZ + q[2] + Math.cos(t) * r];
    };
  }
  function leg(k, P, seed, fine) {
    var G = new Leg(P, seed), n = fine ? 10 : 6, m = fine ? 9 : 4, R = [], i, j, r, M = RP.M.rng(seed + 3); for (j = 0; j <= m; j++) { r = []; for (i = 0; i < n; i++) r.push(G.at(i / n * PI * 2, j / m)); R.push(r); } skin(k, R, 'lpWhite');
    // its lines: four that climb and sway, and rungs between them that close the fields
    var up = fine ? 4 : 2, sw = [], N = fine ? 9 : 4, line = function (f, c, w) { var q = []; for (var s = 0; s <= c; s++) q.push(f(s / c)); k.tube(q, w, 3, 'lpInk'); };
    for (i = 0; i < up; i++) sw.push([(i + 0.25 * M()) / up * PI * 2, 0.25 + 0.2 * M(), M() * 6]); var way = function (q, h) { return q[0] + q[1] * Math.sin(h * 7 + q[2]); };
    sw.forEach(function (q) { line(function (h) { return G.at(way(q, h), h); }, N, 0.075); }); line(function (h) { return G.at(h * PI * 2, 0.004); }, fine ? 12 : 6, 0.085); if (!fine) return;
    sw.forEach(function (q, i) { var o = sw[(i + 1) % up], add = i + 1 === up ? PI * 2 : 0; for (var j = 0; j < 2; j++) { var h0 = 0.12 + 0.42 * j + 0.2 * M(), h1 = h0 + (M() - 0.5) * 0.24, b = (M() - 0.5) * 0.16; line(function (f) { var h = h0 + (h1 - h0) * f + b * Math.sin(f * PI); return G.at(way(q, h) * (1 - f) + (way(o, h) + add) * f, h); }, 4, 0.065); } });
  }
  // a cloud: a slab with a wavy outline and a wavy face that leans; black round both its edges, a few lines that part its two faces into fields
  function cloud(k, x, y, z, rx, rz, turn, lean, th, seed, fine) {
    var M = RP.M.rng(seed), a = M() * 6, b = M() * 6, c = M() * 6, d = M() * 6, e = M() * 6, ct = Math.cos(turn), st = Math.sin(turn), cl = Math.cos(lean), sl = Math.sin(lean), hi = 0.12 * (rx + rz);
    var at = function (rho, t, o) { var f = rho * (1 + 0.16 * Math.sin(2 * t + a) + 0.13 * Math.sin(3 * t + b) + 0.06 * Math.sin(5 * t + c)), u = Math.sin(t) * rx * f, w = Math.cos(t) * rz * f, h = o * th + rho * rho * hi * (Math.sin(2 * t + d) * 0.75 + Math.sin(3 * t + e) * 0.45); return [CX + x + u * ct + w * st * cl - h * st * sl, Y + y + w * sl + h * cl, CZ + z - u * st + w * ct * cl - h * ct * sl]; };
    var n = fine ? 20 : 12, R = [], i, side, line = function (f, m, w) { var q = []; for (var s = 0; s <= m; s++) q.push(f(s / m)); k.tube(q, w, 3, 'lpInk'); };
    (fine ? [[0.03, -0.5], [0.6, -0.5], [0.93, -0.42], [1, 0], [0.93, 0.42], [0.6, 0.5], [0.03, 0.5]] : [[0.03, -0.5], [0.96, -0.45], [0.96, 0.45], [0.03, 0.5]]).forEach(function (p) { var r = []; for (i = 0; i < n; i++) r.push(at(p[0], i / n * PI * 2, p[1])); R.push(r); }); skin(k, R, 'lpWhite');
    [-0.43, 0.43].forEach(function (o) { line(function (f) { return at(0.945, f * PI * 2, o); }, fine ? 18 : 12, 0.075); }); if (!fine) return;
    for (side = -0.51; side < 1; side += 1.02) {   // two knots inside, joined, and each tied to the rim twice or three times
      var K = [[0.32, M() * 6.28], [0.36, 0]]; K[1][1] = K[0][1] + 2.4 + M() * 1.4; var flat = function (q) { return [Math.sin(q[1]) * q[0], Math.cos(q[1]) * q[0]]; }, tie = function (A, B, s, m) { var p = flat(A), q = flat(B), nx = p[1] - q[1], nz = q[0] - p[0]; line(function (f) { var w = Math.sin(f * PI) * s, u = p[0] + (q[0] - p[0]) * f + nx * w, v = p[1] + (q[1] - p[1]) * f + nz * w; return at(Math.min(0.94, Math.hypot(u, v)), Math.atan2(u, v), side); }, m, 0.06); };
      tie(K[0], K[1], 0.18, 4); K.forEach(function (q, i) { for (var j = 0; j < 2 + (i ? 0 : 1); j++) tie(q, [0.94, q[1] + (j - 0.6) * 1.15 + (M() - 0.5) * 0.4], (M() - 0.5) * 0.6, 4); });
    }
  }
  // (metres from the middle: legs and slabs under the places where the scan shows them)
  var LEGS = [[[[-2.9, 0, 2.6, 1.05], [-2.8, 1.5, 2.5, 0.86], [-3.1, 3.2, 2.2, 0.8], [-2.7, 5, 1.9, 0.74], [-2.3, 6.9, 1.5, 0.6]], 3], [[[2.6, 0, 3, 1], [2.9, 1.7, 2.7, 0.82], [2.5, 3.5, 2.8, 0.78], [2.7, 5.4, 2.4, 0.68], [2.5, 7.3, 2, 0.55]], 5],
      [[[3.1, 0, -2.4, 1.1], [2.7, 1.9, -2.6, 0.88], [3, 4, -2.2, 0.8], [2.6, 6.2, -2.4, 0.7], [2.4, 8.6, -2.1, 0.5]], 7], [[[-2, 0, -2.9, 1], [-2.3, 1.7, -2.6, 0.88], [-1.8, 3.6, -2.9, 0.78], [-2, 5.6, -2.5, 0.72], [-1.7, 7.9, -2.5, 0.52]], 9]],
    CLOUDS = [[-2.5, 4.1, 2.4, 2.3, 1.5, 0.5, 0.08, 0.5, 11], [2.7, 4.4, -2.5, 2.1, 1.6, 1.2, -0.1, 0.5, 12], [2.7, 4.8, 2.5, 1.8, 2.1, 0.3, 0.09, 0.5, 13], [-1.9, 6.9, 1, 2.9, 2, 0.9, 0.14, 0.55, 14], [2.5, 7.3, 1.9, 2.7, 2.2, 0.2, -0.12, 0.55, 15],
      [-1.5, 7.9, -2.5, 2.6, 1.9, 1.9, 0.16, 0.55, 16], [2.2, 8.6, -1.9, 2.8, 1.9, 2.6, -0.14, 0.5, 17], [0.2, 5.5, 0.2, 1.9, 1.6, 0.8, 1.35, 0.5, 18], [-0.3, 9, 0.3, 1.3, 2.1, 0.4, 0.55, 0.45, 19]];
  var RED = [[951, 5853], [954.7, 5850.3], [960.4, 5850], [964.3, 5850.8], [968.9, 5853], [971.5, 5857.7], [950.6, 5872.1], [950, 5876.3], [957.4, 5873.7], [956.3, 5878], [963, 5874.4], [962, 5879], [991, 5861], [989.8, 5866.5], [988.5, 5873], [1008.4, 5819.5], [1007.8, 5824], [1006.8, 5829.3], [1005.5, 5835.5]];
  function parasol(k, p, i) {   // a red one and a round table
    var x = p[0], z = p[1], t = i * 1.7; k.at(x, z, 0, Y); k.lathe(0, 0, [[1.42, 2.22], [0.75, 2.52], [0, 2.78]], 8, 'lpRed', { flat: true, turn: t }); k.lathe(0, 0, [[0, 2.74], [0.75, 2.48], [1.42, 2.2]], 8, 'lpRedD', { flat: true, turn: t }); k.lathe(0, 0, [[0.03, 0], [0.03, 2.75]], 5, 'lpSteel'); k.lathe(0, 0, [[0.02, 0.7], [0.42, 0.71], [0.42, 0.74], [0, 0.745]], 10, 'lpSteel', { flat: true });
    k.at();
  }
  function chairs(k, p, i) {   // two or three round each table
    var x = p[0], z = p[1], t = i * 1.7, j; for (j = 0; j < 2 + i % 2; j++) { var a = t + j * PI * 2 / (2 + i % 2), c = Math.sin(a) * 0.78, d = Math.cos(a) * 0.78; k.at(x + c, z + d, a, Y); k.box(0, 0, 0.4, 0.38, 0.42, 0.46, 'lpRedD', { plain: true, under: true }); k.box(0, 0.19, 0.4, 0.03, 0.55, 0.84, 'lpRedD', { plain: true }); [-1, 1].forEach(function (q) { k.box(q * 0.18, 0.18, 0.03, 0.03, 0, 0.84, 'lpSteel', { plain: true, top: null }); k.box(q * 0.18, -0.16, 0.03, 0.03, 0, 0.42, 'lpSteel', { plain: true, top: null }); }); } k.at();
  }
  if (RP.Flora && RP.Flora.NOT) RP.Flora.NOT['986,5846'] = 1;   // (the scan's trees: this one is the sculpture)
  L.add('liberty28plaza', {
    x: 984, z: 5852, near: 140, local: true, group: 'liberty28plaza', cut: [],
    shell: function (k) {
      k.far(true); LEGS.forEach(function (l) { leg(k, l[0], l[1]); }); CLOUDS.forEach(function (c) { cloud.apply(null, [k].concat(c)); }); k.far(false);
      LEGS.forEach(function (l) { l[0].forEach(function (f, i) { var g = l[0][i + 1]; if (g) k.solid(CX + (f[0] + g[0]) / 2, CZ + (f[2] + g[2]) / 2, (f[3] + g[3]) / 2, (f[3] + g[3]) / 2, f[1], g[1] + Y); }); }); CLOUDS.forEach(function (c) { if (c[6] < 1) k.solid(CX + c[0], CZ + c[2], c[3] * 0.75, c[4] * 0.75, c[1] - 0.1, c[1] + 0.45); });
      // the round garden: a stone rim, a rail on thin posts, dark rocks on a floor of rippled lines
      k.lathe(GX, GZ, [[GR + 0.32, Y], [GR + 0.32, Y + 0.3], [GR, Y + 0.3], [GR, Y + 0.02]], 40, 'lpRim'); k.lathe(GX, GZ, [[GR, Y + 0.04], [0, Y + 0.04]], 40, 'lpFloor'); [7.6, 6.1, 4.9, 3.4, 2.2].forEach(function (r, i) { k.lathe(GX + 0.4 * Math.sin(i * 2), GZ + 0.4 * Math.cos(i * 2), [[r, Y + 0.06], [r - 0.16, Y + 0.06]], 30, 'lpWave'); });
      for (var i = 0; i < 16; i++) { var a = i / 16 * PI * 2; k.solid(GX + Math.sin(a) * GR, GZ + Math.cos(a) * GR, 1.8, 0.16, 0, Y + 1.15, a); }
      RED.forEach(function (p, i) { parasol(k, p, i); k.solid(p[0], p[1], 0.3, 0.3, 0, Y + 0.75); });
    },
    detail: [function (k) {
      RED.forEach(function (p, i) { chairs(k, p, i); });
      // the paving lies along the tower
      var c = Math.cos(TURN), s = Math.sin(TURN), own = function (P) { var Q = [], i; for (i = 0; i < P.length; i += 2) { var x = P[i] - CX, z = P[i + 1] - CZ; Q.push(x * c - z * s, x * s + z * c); } return Q; }, ring = []; for (var i = 0; i < 40; i++) { var a = i / 40 * PI * 2; ring.push(GX + Math.sin(a) * (GR + 0.3), GZ + Math.cos(a) * (GR + 0.3)); }
      k.at(CX, CZ, TURN); k.flat(own(PLAZA), Y + 0.02, 'lpGran', { holes: [own(GLASS), own(ring)] }); k.at();
      var n = 48, P = []; for (i = 0; i <= n; i++) { a = i / n * PI * 2; P.push([GX + Math.sin(a) * (GR + 0.16), Y + 1.12, GZ + Math.cos(a) * (GR + 0.16)]); } k.tube(P, 0.028, 4, 'lpSteel'); k.tube(P.map(function (p) { return [p[0], Y + 0.7, p[2]]; }), 0.012, 3, 'lpSteel'); for (i = 0; i < n; i += 2) k.box(P[i][0], P[i][2], 0.04, 0.04, Y + 0.3, Y + 1.12, 'lpSteel', { plain: true, top: null, yaw: i / n * PI * 2 });
      var M = RP.M.rng(77); [[-4.6, 2.4, 1.25], [-1.2, -4.7, 1.0], [3.4, -2.2, 1.45], [4.9, 3.1, 0.8], [0.6, 4.6, 1.1], [-5.6, -2.4, 0.7], [0.5, 0.3, 0.9]].forEach(function (r) { var q = [], j, m = 7; [[0, 1], [0.45, 1.08], [0.95, 0.72], [1.25, 0.3]].forEach(function (h) { var g = []; for (j = 0; j < m; j++) { var a = j / m * PI * 2 + h[0], f = r[2] * h[1] * (0.8 + M() * 0.4); g.push([GX + r[0] + Math.sin(a) * f, Y + 0.04 + h[0] * r[2] * 0.8, GZ + r[1] + Math.cos(a) * f * 0.8]); } q.push(g); }); for (var y = 0; y < 3; y++) for (j = 0; j < m; j++) { var w = (j + 1) % m; k.poly([q[y][j], q[y][w], q[y + 1][w]], 'lpRock'); k.poly([q[y][j], q[y + 1][w], q[y + 1][j]], 'lpRock'); } for (j = 1; j + 1 < m; j++) k.poly([q[3][0], q[3][j], q[3][j + 1]], 'lpRock'); });
    }, function (k) { LEGS.forEach(function (l) { leg(k, l[0], l[1], true); }); }, function (k) { CLOUDS.forEach(function (c) { cloud.apply(null, [k].concat(c, [true])); }); }]
  });
})();
