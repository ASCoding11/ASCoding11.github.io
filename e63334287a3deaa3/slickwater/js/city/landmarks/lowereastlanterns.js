/*
 * Chinatown's street decorations: over Bayard Street strings of round paper lanterns in pink, yellow and orange with small bulbs between them, zigzag from wall to wall, and a red knot with its tassel on the lamp
 * posts of Bayard and Mott, as street photographs of 2021 to 2025 show them (credits/lowereast.md). Drawn only near; Mott's and Pell's own red lanterns are civic.js's.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI;
  S('lePaperP', { kind: 4, tex: 'stucco', wall: '#e0679a', sp: '#b5487a', glow: 0.55 }); S('lePaperY', { kind: 4, tex: 'stucco', wall: '#dccf74', sp: '#b3a04a', glow: 0.55 }); S('lePaperO', { kind: 4, tex: 'stucco', wall: '#e58a4e', sp: '#b96632', glow: 0.55 });
  S('leKnot', { kind: 0, tex: 'stucco', wall: '#b3211c', rough: 0.7, grit: 0.2 });
  // the middle of Bayard Street between its houses, west to east; half its width there
  var W = [[1190, 4642.5], [1230, 4640.2], [1262, 4638.4]], M = [[1330, 4634.6], [1380, 4631.4], [1432, 4628.4]], H = 7.4;
  function strings(k, C, seed) {
    var i, j, n = 0, P = ['lePaperP', 'lePaperY', 'lePaperO'], side = 1, pts = [];
    for (i = 0; i + 1 < C.length; i++) { var a = C[i], b = C[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.round(l / 9); for (j = 0; j < m; j++) pts.push([a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m]); } pts.push(C[C.length - 1]);
    k.at(0, 0, 0);
    for (i = 0; i + 1 < pts.length; i++) {
      var p = [pts[i][0], pts[i][1] + side * H], q = [pts[i + 1][0], pts[i + 1][1] - side * H], T = [], t, x, y, z; side = -side; function at(t) { return [p[0] + (q[0] - p[0]) * t, 7.6 - 5.2 * t * (1 - t), p[1] + (q[1] - p[1]) * t]; }
      for (j = 0; j <= 8; j++) T.push(at(j / 8)); k.tube(T, 0.014, 3, 'dRail');
      for (j = 0; j < 9; j++) { var c = at((j + 0.5) / 9); x = c[0]; y = c[1]; z = c[2]; if (j % 2) { var r = 0.24 + ((n + seed) % 3) * 0.05; k.lathe(x, z, [[0.05, y - 0.08 - 2 * r], [r * 0.72, y - 0.08 - 1.72 * r], [r, y - 0.08 - r], [r * 0.72, y - 0.08 - 0.28 * r], [0.05, y - 0.08]], 8, P[(n++ + seed) % 3]); } else k.box(x, z, 0.07, 0.07, y - 0.15, y - 0.02, 'neonWarm', { plain: true }); }
    }
  }
  // a knot beside its post: two loops each side, the square in the middle, the tassel; read from both ways along the street
  function knot(k, x, z, yaw) {
    k.at(x, z, yaw); [[0.62, 6.1, 0.34], [1.18, 6.1, 0.34], [0.72, 6.42, 0.26], [1.08, 6.42, 0.26], [0.9, 5.72, 0.24]].forEach(function (o) { var T = [], i; for (i = 0; i <= 6; i++) T.push([o[0] + Math.cos(i * PI / 3) * o[2], o[1] + Math.sin(i * PI / 3) * o[2] * 0.72, 0]); k.tube(T, 0.06, 3, 'leKnot'); });
    k.box(0.9, 0, 0.3, 0.13, 5.95, 6.25, 'gold', { plain: true }); k.box(0.9, 0, 0.16, 0.12, 4.0, 5.5, 'leKnot', { plain: true }); k.box(0.9, 0, 0.2, 0.15, 5.4, 5.55, 'gold', { plain: true }); k.box(0.5, 0, 1.0, 0.04, 6.68, 6.73, 'dRail', { plain: true });
  }
  L.add('leBayardLanterns', { local: true, x: 1381, z: 4632, near: 90, shell: function () {}, detail: [function (k) { strings(k, M, 0); }] });
  L.add('leBayardLanternsW', { local: true, x: 1226, z: 4640, near: 85, shell: function () {}, detail: [function (k) { strings(k, W, 1); }] });
  // the lamps' own heads (2.28 m out over the road from their posts), and which way the post lies: 1 down the page, -1 up; or 'e', 'w'
  var K = [[1378, 4632.8], [1340.1, 4635.7], [1365.7, 4629.1], [1418.4, 4629.7], [1406.1, 4626.4], [1267.1, 4641.2], [1227.8, 4644.6], [1189.9, 4647.6], [1215.4, 4640.3], [1307.9, 4467.4], [1305.6, 4429.5], [1315.4, 4580.8], [1312.9, 4542.9], [1319.2, 4568.6], [1316.9, 4530.7]];
  function mid(x) { var C = x < 1290 ? W : M, i = 0; while (i < C.length - 2 && x > C[i + 1][0]) i++; return C[i][1] + (C[i + 1][1] - C[i][1]) * (x - C[i][0]) / (C[i + 1][0] - C[i][0]); }
  [['leKnotsE', 1385, 4631, function (p) { return p[1] > 4600 && p[0] > 1290; }], ['leKnotsW', 1226, 4642, function (p) { return p[1] > 4600 && p[0] < 1290; }], ['leKnotsN', 1307, 4448, function (p) { return p[1] < 4480; }], ['leKnotsS', 1316, 4556, function (p) { return p[1] > 4480 && p[1] < 4600; }]].forEach(function (q) {
    L.add(q[0], { local: true, x: q[1], z: q[2], near: 80, shell: function () {}, detail: [function (k) {
      K.filter(q[3]).forEach(function (p) { if (p[1] > 4600) { var s = p[1] > mid(p[0]) ? 1 : -1; knot(k, p[0], p[1] + s * 2.28, s > 0 ? 0 : PI); } else { var e = p[0] > 1312 + (p[1] - 4500) * 0.062 ? 1 : -1; knot(k, p[0] + e * 2.28, p[1], e > 0 ? PI / 2 : -PI / 2); } });
    }] });
  });
})();
