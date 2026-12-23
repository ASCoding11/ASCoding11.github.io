/*
 * Central Park above 72nd Street, only what everybody knows it by: Belvedere Castle on its rock over Turtle Pond, and the obelisk behind the
 * Metropolitan Museum. The ground, the pond and the paths are the City's own. The front door of the castle (js/places.js) is on its west side.
 */
(function () {
  'use strict';
  var K = RP.Parks, TAU = Math.PI * 2, Y = 0.15, S = 'pkSchist', G = 'pkGranite', E = Math.PI / 2, N0 = Math.PI;
  if (RP.Park && RP.Park.OFF) RP.Park.OFF.push([42, -2804, 89, -2745.5], [308, -2947, 329, -2927]);
  function put(id, b, o, rocks) { K.add(id, Object.assign({ box: b, J: { b: b, g: [], l: [], t: [], e: [], p: {}, s: [], n: [], r: (rocks || []).map(function (q) { return q.map(function (v, i) { return Math.round((v - b[i & 1]) * 100); }); }) } }, o)); }
  // a parapet with its teeth round a box
  function teeth(k, x0, z0, x1, z1, y, s) {
    [[(x0 + x1) / 2, z0, x1 - x0, 0], [(x0 + x1) / 2, z1, x1 - x0, 0], [x0, (z0 + z1) / 2, z1 - z0, 1], [x1, (z0 + z1) / 2, z1 - z0, 1]].forEach(function (w) {
      var n = Math.max(2, Math.round(w[2] / 1.7)), p = w[2] / n, i; k.box(w[0], w[1], w[3] ? 0.45 : w[2] + 0.45, w[3] ? w[2] + 0.45 : 0.45, y - 0.25, y + 0.55, s, { plain: true, under: true });
      for (i = 0; i < n; i++) { var a = -w[2] / 2 + (i + 0.5) * p; k.box(w[0] + (w[3] ? 0 : a), w[1] + (w[3] ? a : 0), w[3] ? 0.45 : p * 0.55, w[3] ? p * 0.55 : 0.45, y + 0.55, y + 1.15, s, { plain: true }); }
    });
  }
  // a round-headed opening on a wall: its middle, its foot, how wide and high, which way it looks
  function arch(k, x, z, y, w, h, yaw, s, frame) {
    var sn = Math.sin(yaw), c = Math.cos(yaw), P = [], F = [], i, m = 10, r = w / 2, f = function (a, b, d) { return [x + a * c + d * sn, y + b, z - a * sn + d * c]; };
    P.push(f(-r, 0, 0.07), f(r, 0, 0.07)); for (i = 0; i <= m; i++) { var t = Math.PI * i / m; P.push(f(Math.cos(t) * r, h - r + Math.sin(t) * r, 0.07)); } K.face(k, P, s, [sn, 0, c]);
    F.push([r, 0]); for (i = 0; i <= m; i++) { t = Math.PI * i / m; F.push([Math.cos(t) * r, h - r + Math.sin(t) * r]); } F.push([-r, 0]); var q = 0.24, o = function (p) { var b = p[1] - (h - r); if (b <= 0) return [p[0] > 0 ? r + q : -r - q, p[1]]; return [p[0] * (r + q) / r, h - r + b * (r + q) / r]; };
    for (i = 0; i < F.length - 1; i++) { var a = F[i], b = F[i + 1], u = o(a), v = o(b); K.face(k, [f(a[0], a[1], 0.12), f(b[0], b[1], 0.12), f(v[0], v[1], 0.12), f(u[0], u[1], 0.12)], frame || G, [sn, 0, c]); }
  }
  // an open pavilion of timber under a slate roof
  function pavilion(k, x0, z0, x1, z1, up) {   // (up: the height of the floor it stands on)
    var x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, h = 3.1, t = 5.0, i, j, nx = Math.max(2, Math.round(w / 3)), nz = Math.max(2, Math.round(d / 3)), T = 'pkTeak';
    k.box(x, z, w + 0.6, d + 0.6, 0, Y + 0.14, G, { plain: true });
    for (i = 0; i <= nx; i++) for (j = 0; j <= nz; j++) { if (i && j && i < nx && j < nz) continue; var px = x0 + i * w / nx, pz = z0 + j * d / nz; k.box(px, pz, 0.24, 0.24, Y, h, T, { plain: true }); k.solid(px, pz, 0.14, 0.14, up || 0, h + (up || 0)); }
    [z0, z1].forEach(function (q) { k.box(x, q, w + 0.3, 0.2, h - 0.35, h, T, { plain: true, under: true }); }); [x0, x1].forEach(function (q) { k.box(q, z, 0.2, d + 0.3, h - 0.35, h, T, { plain: true, under: true }); });
    var a = 0.8, A = [x0 - a, h, z0 - a], B = [x1 + a, h, z0 - a], C = [x1 + a, h, z1 + a], D = [x0 - a, h, z1 + a], long = w > d, s = Math.min(w, d) / 2 - 0.2, R0 = long ? [x0 + s, t, z] : [x, t, z0 + s], R1 = long ? [x1 - s, t, z] : [x, t, z1 - s];
    if (long) { K.face(k, [A, B, R1, R0], 'pkSlate', [0, 1, -1]); K.face(k, [C, D, R0, R1], 'pkSlate', [0, 1, 1]); K.face(k, [D, A, R0], 'pkSlate', [-1, 1, 0]); K.face(k, [B, C, R1], 'pkSlate', [1, 1, 0]); }
    else { K.face(k, [A, B, R0], 'pkSlate', [0, 1, -1]); K.face(k, [C, D, R1], 'pkSlate', [0, 1, 1]); K.face(k, [D, A, R0, R1], 'pkSlate', [-1, 1, 0]); K.face(k, [B, C, R1, R0], 'pkSlate', [1, 1, 0]); }
    K.face(k, [A, B, C, D], T, [0, -1, 0]);
  }
  // Where everything stands and how high it is comes from the public laser scan of 2017 (tools/photos/scan.py): a terrace on the rock with a pavilion at
  // its west end, a low hall, a taller block and a slim round tower at the corner. The park is flat here, so the terrace is 5.4 m up instead of 6
  var T0 = 5.4;
  put('belvedere', [40, -2806, 92, -2743], { near: 420, cut: [[64.5, -2766.5, 7], [52, -2766, 4], [80, -2763, 3], [62, -2755, 2]], rockTop: 5,
    ground: [['conc', 0.02, [56.5, -2748.4, 64.5, -2748.4, 64.5, -2744, 56.5, -2744], true]],
    build: [function (k) {   // the terrace: walls of the rock it stands on, a parapet, one broad flight up from the south
      var B = [[46.5, -2781, 60.8, -2757.4], [60.8, -2770.6, 68, -2757.4], [68, -2763.2, 77.6, -2757.4]], i;
      B.forEach(function (b) { k.box((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[2] - b[0], b[3] - b[1], 0, T0, S, { plain: true, top: 'pkConc' }); k.solid((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2, (b[3] - b[1]) / 2, 0, T0); });
      [[46.5, -2781, 60.8, -2781], [60.8, -2781, 60.8, -2770.6], [60.8, -2770.6, 68, -2770.6], [63.7, -2757.4, 77.6, -2757.4], [46.5, -2757.4, 57.3, -2757.4], [46.5, -2781, 46.5, -2757.4]].forEach(function (w) {
        var x = (w[0] + w[2]) / 2, z = (w[1] + w[3]) / 2, dx = Math.abs(w[2] - w[0]), dz = Math.abs(w[3] - w[1]); k.box(x, z, dx + 0.5, dz + 0.5, T0, T0 + 1.05, S, { plain: true, top: null }); k.box(x, z, dx + 0.7, dz + 0.7, T0 + 1.05, T0 + 1.25, G, { plain: true, under: true }); k.solid(x, z, dx / 2 + 0.25, dz / 2 + 0.25, T0 - 0.2, T0 + 1.25);
        for (i = 0; i <= Math.floor((dx + dz) / 5); i++) { var t = i / Math.max(1, Math.floor((dx + dz) / 5)); k.box(w[0] + (w[2] - w[0]) * t, w[1] + (w[3] - w[1]) * t, 0.85, 0.85, T0 - 0.4, T0 + 1.5, S, { plain: true, top: G }); } });
      var n = 32, z0 = -2757.4, r = 0.3, g = (T0 - Y) / n, x0 = 57.5, x1 = 63.5; for (i = 0; i < n; i++) { var z = z0 + (n - i) * r, h = Y + g * i; K.face(k, [[x0, h - 0.02, z], [x1, h - 0.02, z], [x1, h + g, z], [x0, h + g, z]], G, [0, 0, 1]); K.face(k, [[x0, h + g, z], [x1, h + g, z], [x1, h + g, z - r], [x0, h + g, z - r]], 'pkConc', [0, 1, 0]); }
      var e = z0 + n * r, m = (z0 + e) / 2, l = (e - z0) / 2; k.solids.push({ x: 60.5, z: m, hx: 3, hz: l, y0: 0, y1: T0, ramp: [T0, Y + 0.05], yaw: 0, mat: 'stone' });
      [x0 - 0.3, x1 + 0.3].forEach(function (x) { [-0.35, 0.35].forEach(function (o) { K.face(k, [[x + o, 0, z0], [x + o, 0, e + 0.4], [x + o, 1.15, e + 0.4], [x + o, T0 + 1.05, z0]], S, [o, 0, 0]); }); K.face(k, [[x - 0.45, T0 + 1.05, z0], [x + 0.45, T0 + 1.05, z0], [x + 0.45, 1.15, e + 0.4], [x - 0.45, 1.15, e + 0.4]], G, [0, 1, 0.5]); K.face(k, [[x - 0.35, 0, e + 0.4], [x + 0.35, 0, e + 0.4], [x + 0.35, 1.15, e + 0.4], [x - 0.35, 1.15, e + 0.4]], S, [0, 0, 1]); k.solids.push({ x: x, z: m, hx: 0.35, hz: l + 0.3, y0: 0, y1: T0 + 1.1, ramp: [T0 + 1.1, 1.15], yaw: 0, mat: 'stone' }); });
      k.at(0, 0, 0, T0 - Y); pavilion(k, 48.8, -2779.2, 59, -2774.6, T0); k.at();
    }, function (k) {   // the castle: a hall that drops down the rock on its north side, the block, the round tower, a little turret
      var W = -E, N = Math.PI, D = 'pkPane', i, a, h1 = T0 + 3.9, h2 = T0 + 8;
      function house(x0, z0, x1, z1, h) { var x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; k.box(x, z, w, d, 0, h, S, { plain: true, top: 'pkSlate' }); k.box(x, z, w + 0.5, d + 0.5, 0, 0.9, S, { plain: true }); k.box(x, z, w + 0.24, d + 0.24, h - 0.75, h - 0.5, G, { plain: true, under: true }); teeth(k, x0, z0, x1, z1, h - 0.1, S); k.solid(x, z, w / 2, d / 2, 0, h + 0.9); }
      house(68, -2775, 78, -2763.2, h1); house(77.6, -2766, 83.4, -2757.6, h2);
      [70, 73, 76].forEach(function (x) { arch(k, x, -2775, T0 + 0.9, 1.15, 2.1, N, D); arch(k, x, -2775, 1.9, 0.6, 1.5, N, D); }); [-2772.2, -2766.6].forEach(function (z) { arch(k, 68, z, T0 + 0.8, 1.1, 2.1, W, D); }); arch(k, 78, -2770.5, T0 + 0.9, 1.1, 2.1, E, D);
      arch(k, 73, -2763.2, T0, 1.7, 2.9, 0, 'pkTeak'); [70.4, 75.6].forEach(function (x) { arch(k, x, -2763.2, T0 + 0.8, 1.1, 2.1, 0, D); });
      [T0 + 1, T0 + 4.6].forEach(function (y, n) { [79.2, 81].forEach(function (x) { arch(k, x, -2757.6, y, 0.85, 1.9, 0, D); if (n || x > 80) arch(k, x, -2766, y, 0.85, 1.9, N, D); }); [-2764.4, -2762.2].forEach(function (z) { arch(k, 83.4, z, y, 0.85, 1.9, E, D); }); arch(k, 77.6, n ? -2760.4 : -2759.9, n ? y : T0, n ? 0.85 : 1.2, n ? 1.9 : 2.4, W, n ? D : 'pkTeak'); }); [79.8, 82].forEach(function (x) { arch(k, x, -2757.6, 1.6, 0.6, 1.5, 0, D); });
      function round(tx, tz, r, y0, y1, cone) { k.lathe(tx, tz, y0 ? [[0.3, y0 - 1.6], [r, y0], [r, y1 - 0.9], [r + 0.3, y1 - 0.3], [r + 0.3, y1]] : [[r + 0.5, 0], [r + 0.15, 1.6], [r, 2.2], [r, y1 - 0.9], [r + 0.35, y1 - 0.2], [r + 0.35, y1]], 18, S); k.lathe(tx, tz, [[r + 0.35, y1], [0, y1]], 18, G); k.lathe(tx, tz, [[0, y1 + 0.1], [r + 0.15, y1 + 0.1], [r + 0.15, y1 + 0.25], [r * 0.5, y1 + cone * 0.55], [0.08, y1 + cone], [0, y1 + cone]], 16, 'pkSlate', { flat: true }); }
      round(77.7, -2764.6, 1.3, T0 + 6.6, T0 + 10, 1.5); [W, N, 0].forEach(function (q) { arch(k, 77.7 + Math.sin(q) * 1.27, -2764.6 + Math.cos(q) * 1.27, T0 + 8.3, 0.4, 1.0, q, D); });
      var tx = 82.7, tz = -2759.3, R = 1.75, Q = T0 + 13.2; round(tx, tz, R, 0, Q, 0.01); for (i = 0; i < 8; i++) { a = i / 8 * TAU; k.box(tx + Math.sin(a) * 1.95, tz + Math.cos(a) * 1.95, 0.85, 0.35, Q, Q + 0.75, S, { yaw: a, plain: true }); } for (i = 0; i < 6; i++) { a = i / 6 * TAU + 0.3; k.box(tx + Math.sin(a) * 1.35, tz + Math.cos(a) * 1.35, 0.26, 0.26, Q, Q + 1.5, G, { yaw: a, plain: true }); }
      k.lathe(tx, tz, [[0, Q + 1.5], [1.8, Q + 1.5], [1.8, Q + 1.7], [0.95, Q + 3], [0.1, Q + 4.9], [0, Q + 4.9]], 16, 'pkSlate', { flat: true }); k.tube([[tx, Q + 4.8, tz], [tx, Q + 8.2, tz]], 0.05, 6, 'pkIron'); k.tube([[tx - 0.6, Q + 7.1, tz], [tx + 0.6, Q + 7.1, tz]], 0.03, 4, 'pkIron'); K.face(k, [[tx + 0.1, Q + 7.7, tz], [tx + 0.95, Q + 7.6, tz], [tx + 0.95, Q + 8.05, tz], [tx + 0.1, Q + 8.15, tz]], 'pkGold', [0, 0, 1], true);
      [[E, 3], [0, 4.5], [E, T0 + 4], [0, T0 + 9.4], [E, T0 + 9.4], [N, T0 + 9.4], [W, T0 + 9.4]].forEach(function (q) { arch(k, tx + Math.sin(q[0]) * 1.72, tz + Math.cos(q[0]) * 1.72, q[1], 0.55, 1.6, q[0], D); }); k.solid(tx, tz, 1.35, 1.35, 0, Q + 3); k.solid(tx, tz, 1.35, 1.35, 0, Q + 3, 0.785);
    }], things: function (T, p) { [[52, -2758.4, N0], [48, -2764, E], [48, -2769, E], [66, -2758.4, N0]].forEach(function (q) { T.add('parkbench', q[0], T0, q[1], q[2]); p.seats.push([q[0], T0 + 0.45, q[1], q[2]]); }); }
  }, [[45.4, -2780.6, 60.4, -2780.6, 61.4, -2787, 57, -2795, 52.5, -2802, 46, -2801, 42.4, -2791], [61, -2770.8, 68.6, -2773, 83, -2766, 86, -2773, 82, -2779, 76, -2781, 69, -2780.6, 62, -2782], [83, -2766, 88, -2763, 88, -2757, 84, -2752.5, 76, -2750, 66, -2750.6, 64.6, -2757.8, 77, -2757.8, 83, -2757.8], [47, -2757.8, 56.6, -2757.8, 56, -2750.5, 48, -2751, 43, -2757, 41.6, -2768, 43, -2779, 47, -2780.6]]);
  // ------------------------------------------------------------------ the obelisk: red granite, some 3,400 years old, 21 metres
  put('obelisk', [300, -2955, 336, -2920], { near: 420, ground: [['conc', 0.02, K.disc(318, -2937.5, 7.4, 32), true]],
    build: [function (k) {
      var x = 318, z = -2937.5, a0 = 1.18, a1 = 0.8, y0 = 3.55, y1 = 22.6, P = 'pkNeedle', i, j, f; k.at(x, z, -0.507, 0);
      [[7.6, 0.45], [6.4, 0.75], [5.2, 1.05]].forEach(function (q) { k.box(0, 0, q[0], q[0], 0, q[1], G, { plain: true }); }); k.box(0, 0, 2.9, 2.9, 1.05, 3.2, P, { plain: true });
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { k.box(c[0] * 1.02, c[1] * 1.02, 0.55, 0.55, 3.2, 3.62, 'pkBronzeD', { plain: true }); });   // (the bronze crabs that hold its worn corners)
      var ring = function (r, y) { return [[-r, y, -r], [r, y, -r], [r, y, r], [-r, y, r]]; }, A = ring(a0, y0), B = ring(a1, y1); for (i = 0; i < 4; i++) { j = (i + 1) % 4; var n = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]][i]; K.face(k, [A[i], A[j], B[j], B[i]], P, n); K.face(k, [B[i], B[j], [0, 24.3, 0]], P, [n[0], 0.4, n[2]]); } K.face(k, A, P, [0, -1, 0]);
      // three columns of worn signs on each side (marks of ours, not the writing)
      for (f = 0; f < 4; f++) for (i = 0; i < 3; i++) for (j = 0; j < 34; j++) { var h = Math.abs(Math.sin(f * 31.7 + i * 12.3 + j * 7.1) * 437.5) % 1, y = y0 + 1.6 + (j + 0.5 * (h * 3 % 1)) * 0.5; if (h > 0.86 || j < 7 && h * 5 % 1 < 0.6 - j * 0.07) continue; var r = a0 + (a1 - a0) * (y - y0) / (y1 - y0) + 0.006, m = (i - 1) * r * 0.58, w = 0.1 + 0.12 * h, t = 0.08 + 0.13 * (h * 7 % 1), c = [[1, 0], [0, 1], [-1, 0], [0, -1]][f], q = function (u, v) { return [c[0] * (m + u) + c[1] * r, y + v, -c[1] * (m + u) + c[0] * r]; }; K.face(k, h < 0.3 ? [q(-w, -t), q(w, -t), q(0, t)] : h < 0.6 ? [q(-w, -0.04), q(w, -0.04), q(w, 0.04), q(-w, 0.04)] : [q(-w * 0.5, -t), q(w * 0.5, -t), q(w * 0.5, t), q(-w * 0.5, t)], 'pkNeedleD', [c[1], 0, c[0]]); }
      k.at(); k.solid(x, z, 3.8, 3.8, 0, 0.45, -0.507); k.solid(x, z, 3.2, 3.2, 0, 0.75, -0.507); k.solid(x, z, 2.6, 2.6, 0, 1.05, -0.507); k.solid(x, z, 1.45, 1.45, 0, 22, -0.507);
    }], things: function (T, p) { for (var i = 0; i < 8; i++) { var a = (i + 0.5) / 8 * TAU, x = 318 + Math.sin(a) * 9.6, z = -2937.5 + Math.cos(a) * 9.6; T.add('parkbench', x, Y, z, a + Math.PI); p.seats.push([x, Y + 0.45, z, a + Math.PI]); } }
  });
})();
