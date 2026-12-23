/*
 * Central Park above 72nd Street, only what everybody knows it by: Belvedere Castle on its rock over Turtle Pond, and the obelisk behind the
 * Metropolitan Museum. The ground, the pond and the paths are the City's own. The front door of the castle (js/places.js) is on its west side.
 */
(function () {
  'use strict';
  var K = RP.Parks, TAU = Math.PI * 2, Y = 0.15, S = 'pkSchist', G = 'pkGranite', E = Math.PI / 2;
  if (RP.Park && RP.Park.OFF) RP.Park.OFF.push([42, -2796, 88, -2748], [308, -2947, 329, -2927]);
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
  function pavilion(k, x0, z0, x1, z1) {
    var x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, h = 3.1, t = 5.0, i, j, nx = Math.max(2, Math.round(w / 3)), nz = Math.max(2, Math.round(d / 3)), T = 'pkTeak';
    k.box(x, z, w + 0.6, d + 0.6, 0, Y + 0.14, G, { plain: true });
    for (i = 0; i <= nx; i++) for (j = 0; j <= nz; j++) { if (i && j && i < nx && j < nz) continue; var px = x0 + i * w / nx, pz = z0 + j * d / nz; k.box(px, pz, 0.24, 0.24, Y, h, T, { plain: true }); k.solid(px, pz, 0.14, 0.14, 0, h); }
    [z0, z1].forEach(function (q) { k.box(x, q, w + 0.3, 0.2, h - 0.35, h, T, { plain: true, under: true }); }); [x0, x1].forEach(function (q) { k.box(q, z, 0.2, d + 0.3, h - 0.35, h, T, { plain: true, under: true }); });
    var a = 0.8, A = [x0 - a, h, z0 - a], B = [x1 + a, h, z0 - a], C = [x1 + a, h, z1 + a], D = [x0 - a, h, z1 + a], long = w > d, s = Math.min(w, d) / 2 - 0.2, R0 = long ? [x0 + s, t, z] : [x, t, z0 + s], R1 = long ? [x1 - s, t, z] : [x, t, z1 - s];
    if (long) { K.face(k, [A, B, R1, R0], 'pkSlate', [0, 1, -1]); K.face(k, [C, D, R0, R1], 'pkSlate', [0, 1, 1]); K.face(k, [D, A, R0], 'pkSlate', [-1, 1, 0]); K.face(k, [B, C, R1], 'pkSlate', [1, 1, 0]); }
    else { K.face(k, [A, B, R0], 'pkSlate', [0, 1, -1]); K.face(k, [C, D, R1], 'pkSlate', [0, 1, 1]); K.face(k, [D, A, R0, R1], 'pkSlate', [-1, 1, 0]); K.face(k, [B, C, R1, R0], 'pkSlate', [1, 1, 0]); }
    K.face(k, [A, B, C, D], T, [0, -1, 0]);
  }
  put('belvedere', [40, -2800, 90, -2746], { near: 420, cut: [[64.5, -2766.5, 7]],
    ground: [['conc', 0.02, [58.8, -2769, 82.4, -2769, 82.4, -2751, 58.8, -2751], true], ['conc', 0.02, [44.4, -2773.4, 48.2, -2773.4, 48.2, -2766, 44.4, -2766], true]],
    build: [function (k) {   // the house: two storeys of the rock it stands on, and the tower at its corner
      var x0 = 48, x1 = 58.8, z0 = -2780, z1 = -2759.6, h = 9.2, i, W = -E, N = Math.PI, D = 'pkPane';
      k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, h, S, { plain: true }); k.solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, h); k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 + 0.3, z1 - z0 + 0.3, 4.6, 4.9, G, { plain: true, under: true });
      k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 + 0.3, z1 - z0 + 0.3, 0, 0.6, G, { plain: true }); teeth(k, x0, z0, x1, z1, h, S); k.cap([x0, z0, x1, z0, x1, z1, x0, z1], h + 0.02, 'pkSlate');
      arch(k, x0, -2769.5, Y, 1.7, 3.0, W, 'pkTeak'); [-2776.6, -2765.6, -2762.4].forEach(function (z) { arch(k, x0, z, 1.5, 1.1, 2.3, W, D); }); [-2776.6, -2773, -2769.5, -2766, -2762.4].forEach(function (z) { arch(k, x0, z, 5.6, 1.1, 2.4, W, D); arch(k, x1, z, 5.6, 1.1, 2.4, E, D); }); arch(k, x1, -2764.4, Y, 1.7, 3.0, E, 'pkTeak'); [50.6, 53.4, 56.2].forEach(function (x) { arch(k, x, z1, 1.5, 1.1, 2.3, 0, D); arch(k, x, z1, 5.6, 1.1, 2.4, 0, D); if (x > 52) { arch(k, x, z0, 5.6, 1.1, 2.4, N, D); arch(k, x, z0, 1.5, 1.1, 2.3, N, D); } });
      // the tower, its lookout, its pointed cap and the vane
      var tx = 49.4, tz = -2778.6; k.lathe(tx, tz, [[3.0, 0], [2.75, 0.8], [2.65, 16.2], [3.05, 16.9], [3.05, 18.0]], 20, S); k.lathe(tx, tz, [[3.05, 18.0], [2.6, 18.0], [2.6, 17.2], [0, 17.2]], 20, S); k.lathe(tx, tz, [[2.75, 9.2], [2.85, 9.3], [2.85, 9.6], [2.7, 9.7]], 20, G); k.solid(tx, tz, 2.1, 2.1, 0, 18); k.solid(tx, tz, 2.1, 2.1, 0, 18, 0.785);
      for (i = 0; i < 10; i++) { var a = i / 10 * TAU; k.box(tx + Math.sin(a) * 2.83, tz + Math.cos(a) * 2.83, 0.9, 0.45, 18.0, 18.65, S, { yaw: a, plain: true }); } for (i = 0; i < 6; i++) { a = i / 6 * TAU + 0.3; k.tube([[tx + Math.sin(a) * 1.5, 17.2, tz + Math.cos(a) * 1.5], [tx + Math.sin(a) * 1.5, 19.6, tz + Math.cos(a) * 1.5]], 0.13, 6, G); }
      k.lathe(tx, tz, [[0, 19.6], [2.0, 19.6], [2.0, 19.8], [1.0, 22.4], [0.12, 25.2], [0, 25.3]], 16, 'pkSlate', { flat: true }); k.tube([[tx, 25.1, tz], [tx, 28.6, tz]], 0.05, 6, 'pkIron'); k.tube([[tx - 0.7, 27.4, tz], [tx + 0.7, 27.4, tz]], 0.03, 4, 'pkIron'); K.face(k, [[tx + 0.1, 28.0, tz], [tx + 1.0, 27.9, tz], [tx + 1.0, 28.35, tz], [tx + 0.1, 28.45, tz]], 'pkGold', [0, 0, 1], true);
      [[W, 3], [N, 6], [W, 13.4], [N, 13.4], [E, 13.4], [0, 13.4]].forEach(function (q) { var r = 2.68; arch(k, tx + Math.sin(q[0]) * r, tz + Math.cos(q[0]) * r, q[1], 0.7, 1.9, q[0], D); });
    }, function (k) {   // the terrace over the pond: a wall with teeth on three sides, open to the south; two pavilions
      var x0 = 59.0, x1 = 82, z = -2768.4; k.box((x0 + x1) / 2, z, x1 - x0, 0.5, 0, 1.15, S, { plain: true }); k.solid((x0 + x1) / 2, z, (x1 - x0) / 2, 0.25, 0, 1.6); k.box(x1, -2764.4, 0.5, 8.5, 0, 1.15, S, { plain: true }); k.solid(x1, -2764.4, 0.25, 4.25, 0, 1.6);
      for (var i = 0; i < 13; i++) k.box(x0 + 0.9 + i * 1.78, z, 0.95, 0.5, 1.15, 1.7, S, { plain: true }); for (i = 0; i < 5; i++) k.box(x1, -2767.6 + i * 1.75, 0.5, 0.95, 1.15, 1.7, S, { plain: true });
      pavilion(k, 60, -2758.4, 67, -2752.4); pavilion(k, 75, -2766.6, 80.6, -2760.6);
    }], things: function (T, p) { [[63.5, -2767.2, 0], [70, -2767.2, 0]].forEach(function (q) { T.add('parkbench', q[0], Y, q[1], q[2]); p.seats.push([q[0], Y + 0.45, q[1], q[2]]); }); }
  }, [[60, -2769.4, 70, -2769.4, 83.5, -2769.6, 84.5, -2773, 82, -2779, 76, -2781, 69, -2780.6, 63, -2782.6, 59.6, -2781, 59.6, -2775], [45, -2781, 52, -2782, 59, -2781.6, 60, -2787, 57, -2792, 50, -2794, 45.4, -2790]]);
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
