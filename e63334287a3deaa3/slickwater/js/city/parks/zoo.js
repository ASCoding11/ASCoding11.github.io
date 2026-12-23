/*
 * The court of the Central Park Zoo: the eight-sided pool of the sea lions, and the colonnade of brick, timber and vines round three of its sides.
 * Both on their true outlines (the City had them as plain houses: 1_-6, numbers 0 and 1). The keepers' houses and the Arsenal stay the City's.
 */
(function () {
  'use strict';
  var K = RP.Parks, Y = 0.15, TAU = Math.PI * 2, W = 2.7, H = 3.15, STEP = 4.3;
  RP.City.cuts['pk-zoo0'] = { k: '1_-6', b: 0 }; RP.City.cuts['pk-zoo1'] = { k: '1_-6', b: 1 };
  // the middle of the colonnade, round the court and the short arm to the south
  var WAYS = [[[502.8, -1559.6], [502.8, -1575.4], [457.6, -1575.4], [441.9, -1559.4], [441.9, -1503.6], [459, -1485.2], [502.8, -1485.2], [502.8, -1503]], [[462.8, -1482], [462.8, -1464]]];
  var POOL = [[475.1, -1536.1], [474.8, -1523.1], [479.5, -1518.5], [486.7, -1518.1], [492, -1523.4], [492.3, -1535.5], [487.2, -1540.3], [479.6, -1540.4]], CX = 483.5, CZ = -1529.4;
  function big(m) { return POOL.map(function (p) { var a = p[0] - CX, b = p[1] - CZ, l = Math.hypot(a, b); return [CX + a * (l + m) / l, CZ + b * (l + m) / l]; }); }
  function flat(q) { return [].concat.apply([], q); }
  function strip(w, m) {   // a band along a way, its corners mitred
    var L = [], R = [], n = w.length; w.forEach(function (p, i) { var a = w[Math.max(0, i - 1)], b = w[Math.min(n - 1, i + 1)], u = i ? [p[0] - a[0], p[1] - a[1]] : null, v = i < n - 1 ? [b[0] - p[0], b[1] - p[1]] : null, l; [u, v].forEach(function (q) { if (q) { l = Math.hypot(q[0], q[1]); q[0] /= l; q[1] /= l; } }); u = u || v; v = v || u; var t = [u[0] + v[0], u[1] + v[1]]; l = Math.hypot(t[0], t[1]); t = [t[0] / l, t[1] / l]; var k = m / (t[0] * v[0] + t[1] * v[1]); L.push([p[0] + t[1] * k, p[1] - t[0] * k]); R.push([p[0] - t[1] * k, p[1] + t[0] * k]); });
    return [L, R];
  }
  var EDGE = WAYS.map(function (w) { return strip(w, W); }), G = [];
  WAYS.forEach(function (w, n) { var o = strip(w, W + 0.35); for (var i = 0; i + 1 < w.length; i++) G.push(['blue', 0.02, flat([o[0][i], o[0][i + 1], o[1][i + 1], o[1][i]]), true]); });
  G.push(['setts', 0.02, flat(big(4.6)), true]); G.push(['water', 1.02, flat(big(-0.2)), true]);
  function along(a, b, step, fn) { var l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / step)), i; for (i = 0; i <= n; i++) fn(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, i, n, Math.atan2(b[0] - a[0], b[1] - a[1])); }
  // (nothing that grows wild on the paving: the City sows its woods here)
  if (RP.Park) { WAYS.forEach(function (w) { for (var i = 0; i + 1 < w.length; i++) along(w[i], w[i + 1], 3, function (x, z) { RP.Park.OFF.push([x - W - 0.9, z - W - 0.9, x + W + 0.9, z + W + 0.9]); }); }); RP.Park.OFF.push([CX - 13, CZ - 15, CX + 13, CZ + 15]); }
  function colonnade(w, n) { return w.slice(1).map(function (_, i) { return function (k) {
    [0, 1].forEach(function (s) {
      var a = EDGE[n][s][i], b = EDGE[n][s][i + 1], yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      along(a, b, STEP, function (x, z, j, m) { if (j === m && i < w.length - 2) return; k.box(x, z, 0.62, 0.62, 0, Y + 0.78, 'pkBrick', { yaw: yaw, plain: true }); k.box(x, z, 0.74, 0.74, Y + 0.78, Y + 0.92, 'pkGraniteP', { yaw: yaw, plain: true, under: true }); k.lathe(x, z, [[0.17, Y + 0.92], [0.15, Y + H - 0.3], [0.24, Y + H - 0.12], [0.24, Y + H]], 8, 'pkWood', { flat: true }); k.solid(x, z, 0.33, 0.33, 0, Y + H, yaw); });
      k.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.2, l + 0.2, Y + H, Y + H + 0.3, 'pkWood', { yaw: yaw, plain: true, under: true });
    });
    var c = EDGE[n][0], d = EDGE[n][1], l = Math.hypot(w[i + 1][0] - w[i][0], w[i + 1][1] - w[i][1]), m = Math.round(l / 1.05), j;   // the trellis, from beam to beam
    for (j = 0; j < m; j++) { var t = (j + 0.5) / m, p = [c[i][0] + (c[i + 1][0] - c[i][0]) * t, c[i][1] + (c[i + 1][1] - c[i][1]) * t], q = [d[i][0] + (d[i + 1][0] - d[i][0]) * t, d[i][1] + (d[i + 1][1] - d[i][1]) * t], y = Math.atan2(q[0] - p[0], q[1] - p[1]); k.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.09, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.9, Y + H + 0.3, Y + H + 0.48, 'pkWood', { yaw: y, plain: true, under: true }); }
    [-0.62, 0, 0.62].forEach(function (u) { var P = function (e) { return [(c[e][0] + d[e][0]) / 2 + (d[e][0] - c[e][0]) / 2 * u, (c[e][1] + d[e][1]) / 2 + (d[e][1] - c[e][1]) / 2 * u]; }, p = P(i), q = P(i + 1); k.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.05, Math.hypot(q[0] - p[0], q[1] - p[1]), Y + H + 0.48, Y + H + 0.55, 'pkWood', { yaw: Math.atan2(q[0] - p[0], q[1] - p[1]), plain: true, under: true }); });
  }; }); }
  function lion(k, x, y, z, yaw, s, up) {   // a sea lion hauled out, its head up
    var S = Math.sin(yaw), C = Math.cos(yaw), P = function (f, h, r) { return [x + (S * f + C * r) * s, y + h * s, z + (C * f - S * r) * s]; }, st = 'pkSeal';
    k.tube([P(-1.0, 0.07, 0), P(-0.62, 0.17, 0), P(-0.1, 0.26, 0), P(0.34, 0.42, 0), P(0.52, 0.68 + up * 0.5, 0), P(0.6, 0.86 + up, 0), P(0.74, 0.92 + up, 0), P(0.94, 0.9 + up, 0)].map(function (p) { return p; }), [0.05, 0.16, 0.26, 0.24, 0.16, 0.12, 0.115, 0.04].map(function (r) { return r * s; }), 8, st);
    [-1, 1].forEach(function (e) { K.face(k, [P(0.4, 0.3, e * 0.16), P(0.16, 0.24, e * 0.2), P(0.02, 0.02, e * 0.56), P(0.3, 0.02, e * 0.6)], st, [0, 1, 0], true); K.face(k, [P(-0.9, 0.08, e * 0.03), P(-0.95, 0.05, e * 0.08), P(-1.28, 0.05, e * 0.3), P(-1.3, 0.05, e * 0.1)], st, [0, 1, 0], true); });
  }
  function pool(k) {
    [[2.1, 0, Y + 0.16], [1.35, 0, Y + 0.32]].forEach(function (r) { var q = big(r[0]); k.prism(flat(q), r[1], r[2], 'pkGraniteP'); k.cap(flat(q), r[2], 'pkGraniteP'); });
    var o = big(0.18), n = big(-0.2), i; for (i = 0; i < 8; i++) { var a = o[i], b = o[(i + 1) % 8], c = n[i], d = n[(i + 1) % 8], m = [(a[0] + b[0]) / 2 - CX, 0, (a[1] + b[1]) / 2 - CZ], T = Y + 0.95; K.face(k, [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], T, b[1]], [a[0], T, a[1]]], 'pkGranite', m); K.face(k, [[a[0], T, a[1]], [b[0], T, b[1]], [d[0], T, d[1]], [c[0], T, c[1]]], 'pkGraniteP', [0, 1, 0]); K.face(k, [[c[0], Y, c[1]], [d[0], Y, d[1]], [d[0], T, d[1]], [c[0], T, c[1]]], 'pkGranite', [-m[0], 0, -m[2]]);
      var yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.box(a[0], a[1], 0.1, 0.1, T, T + 1.02, 'pkSteel', { yaw: yaw, plain: true }); k.solid((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.2, l / 2, 0, T + 1, yaw); }
    [[2.1, 0.16], [1.35, 0.32]].forEach(function (r) { var q = big(r[0] - 0.4); for (var i = 0; i < 8; i++) { var a = q[i], b = q[(i + 1) % 8]; k.solid((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.42, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, 0, Y + r[1], Math.atan2(b[0] - a[0], b[1] - a[1])); } });
  }
  function rocks(k) {   // ledges in the middle, and who lies on them
    [[0, 0, 3.1, 1.35, 0.2], [1.5, 0.9, 2.1, 1.75, 1.1], [-1.4, -0.9, 1.9, 1.6, 2.2], [0.1, -0.1, 1.5, 2.5, 0.6], [-0.4, 3.4, 1.4, 1.3, 1.9], [0.5, -4.2, 1.5, 1.32, 0.4]].forEach(function (r) { var q = [], p = [], i; for (i = 0; i < 9; i++) { var a = -i / 9 * TAU + r[4], w = r[2] * (0.82 + 0.3 * Math.abs(Math.sin(i * 2.3 + r[4] * 5))); q.push([CX + r[0] + Math.sin(a) * w * 1.12, CZ + r[1] + Math.cos(a) * w * 1.12]); p.push([CX + r[0] + Math.sin(a) * w * 0.86, CZ + r[1] + Math.cos(a) * w * 0.86]); }
      for (i = 0; i < 9; i++) { var j = (i + 1) % 9, b = q[i], c = q[j], d = p[j], e = p[i], y = Y + r[3]; K.face(k, [[b[0], Y + 0.2, b[1]], [c[0], Y + 0.2, c[1]], [d[0], y, d[1]], [e[0], y, e[1]]], 'pkRock', [b[0] + c[0] - 2 * (CX + r[0]), 1, b[1] + c[1] - 2 * (CZ + r[1])]); } K.face(k, p.map(function (e) { return [e[0], Y + r[3], e[1]]; }), 'pkRock', [0, 1, 0]); });
    lion(k, CX + 0.1, Y + 2.5, CZ, 0.6, 1.15, 0.12); lion(k, CX + 2.2, Y + 1.75, CZ + 1.3, 2.2, 1, 0); lion(k, CX - 2.2, Y + 1.6, CZ - 1.3, -1.8, 0.95, -0.1); lion(k, CX - 0.4, Y + 1.3, CZ + 3.5, 0.3, 0.9, 0.02);
  }
  K.add('zoocourt', { box: [436, -1580, 508, -1462], J: { b: [436, -1580, 508, -1462], g: [], l: [], t: [], e: [], p: {}, s: [], n: [], r: [] }, near: 200, ground: G,
    things: function (S) {
      var o = big(0.0), i, h = function (a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
      for (i = 0; i < 8; i++) { var a = o[i], b = o[(i + 1) % 8], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.7); for (var j = 0; j < n; j++) S.add('pkpane', a[0] + (b[0] - a[0]) * (j + 0.5) / n, Y + 0.96, a[1] + (b[1] - a[1]) * (j + 0.5) / n, Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2, l / n - 0.04, 0.98); }
      WAYS.forEach(function (w, n) { for (var i = 0; i + 1 < w.length; i++) along(w[i], w[i + 1], 1.5, function (x, z, j, m, yaw) { [-1, 1].forEach(function (s) { var r = h(x + s, z); if (r < 0.3) return; S.add('ivybed', x + Math.cos(yaw) * s * (1.2 + r), Y + H + 0.5, z - Math.sin(yaw) * s * (1.2 + r), r * 20, 1.5 + r, 1 + r); if (r > 0.78) S.add('pkivy', x + Math.cos(yaw) * s * (W + 0.02), Y + H - 1.35, z - Math.sin(yaw) * s * (W + 0.02), yaw + Math.PI / 2, 1, 1.1); }); }); });
    },
    build: colonnade(WAYS[0], 0).concat(colonnade(WAYS[1], 1), [pool, rocks]) });
})();
