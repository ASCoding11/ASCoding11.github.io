/*
 * The court of the Central Park Zoo: the eight-sided pool of the sea lions, and the colonnade of brick, timber and vines round three of its sides.
 * Both on their true outlines (the City had them as plain houses: 1_-6, numbers 0 and 1). The houses are at the end of this file.
 * And the Arsenal on Fifth Avenue (1851): a little castle of red brick with eight towers; its plan and heights are the laser scan's (tools/photos/scan.py).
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

  // ------------------------------------------------------------------ the Arsenal
  RP.City.cuts['pk-arsenal'] = { k: '2_-6', b: 0 }; var N0 = Math.PI, E = Math.PI / 2, BR = 'pkArsB', GR = 'pkGraniteP';
  var styles = K.styles; K.styles = function () { styles(); RP.Landmarks.style('pkArsB', { kind: 0, tex: 'brick', wall: '#7c5748', rough: 0.95 }); };
  // a window: a dark sash with a glazing cross in a frame of stone, looking along yaw
  function win(k, x, z, y, w, h, yaw) {
    k.at(x, z, yaw, y); k.box(0, 0.02, w + 0.3, 0.12, -0.18, 0, GR, { plain: true, under: true }); k.box(0, 0.02, w + 0.36, 0.14, h, h + 0.24, GR, { plain: true, under: true }); k.box(0, 0, w, 0.08, 0, h, 'pkPane', { plain: true }); k.box(0, 0.02, 0.06, 0.1, 0, h, 'pkCream', { plain: true }); [0.02, 0.5, 0.97].forEach(function (t) { k.box(0, 0.02, w, 0.1, h * t - 0.03, h * t + 0.03, 'pkCream', { plain: true }); }); [-1, 1].forEach(function (e) { k.box(e * w / 2, 0.02, 0.07, 0.1, 0, h, 'pkCream', { plain: true }); }); k.at();
  }
  function crenels(k, x0, z0, x1, z1, y) {   // a parapet with teeth along a line
    var l = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(2, Math.round(l / 1.5)), i; k.box((x0 + x1) / 2, (z0 + z1) / 2, l, 0.5, y - 0.35, y + 0.35, BR, { yaw: yaw, plain: true, under: true }); for (i = 0; i < n; i++) { var t = (i + 0.5) / n; k.box(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, l / n * 0.56, 0.46, y + 0.35, y + 0.9, BR, { yaw: yaw, plain: true, top: GR }); }
  }
  function tower(k, x, z, h) {
    var r = 2.95, i, j, t = Math.PI / 8; k.lathe(x, z, [[r + 0.18, 0], [r + 0.18, 2.5], [r, 2.7]], 8, GR, { flat: true, turn: t }); k.lathe(x, z, [[r, 2.7], [r, h - 1.9], [r + 0.14, h - 1.75], [r + 0.14, h - 1.5], [r + 0.3, h - 1.2], [r + 0.3, h - 0.5], [r - 0.15, h - 0.5], [r - 0.15, h - 1], [0, h - 1]], 8, BR, { flat: true, turn: t });
    [6.4, 10.2, 13.9].forEach(function (y) { if (y < h - 2.5) k.lathe(x, z, [[r - 0.02, y - 0.14], [r + 0.1, y - 0.12], [r + 0.1, y + 0.1], [r - 0.02, y + 0.12]], 8, GR, { flat: true, turn: t }); });
    var ap = (r + 0.12) * Math.cos(Math.PI / 8); for (i = 0; i < 8; i++) { var a = i / 8 * TAU, sx = Math.sin(a), sz = Math.cos(a); k.box(x + sx * ap, z + sz * ap, 1.25, 0.42, h - 0.5, h + 0.1, BR, { yaw: a, plain: true, top: GR }); if (x + sx * 2 > 521.5 && x + sx * 2 < 534.8 && z + sz * 2 > -1557.9 && z + sz * 2 < -1500.8) continue; for (j = 0; j < 5; j++) { var y = 3.6 + j * 3.6; if (y < h - 3.6) { k.box(x + sx * (ap - 0.08), z + sz * (ap - 0.08), 0.42, 0.1, y, y + 1.7, 'pkPane', { yaw: a, plain: true }); k.box(x + sx * (ap - 0.05), z + sz * (ap - 0.05), 0.7, 0.14, y + 1.7, y + 1.88, GR, { yaw: a, plain: true, under: true }); } } }
    k.solid(x, z, r * 0.92, r * 0.92, 0, h); k.solid(x, z, r * 0.76, r * 0.76, 0, h, Math.PI / 4);
  }
  K.add('arsenal', { box: [516, -1562, 545, -1497], J: { b: [516, -1562, 545, -1497], g: [], l: [], t: [], e: [], p: {}, s: [], n: [], r: [] }, near: 420, ground: [['setts', 0.02, [535, -1535, 545, -1535, 545, -1523.5, 535, -1523.5], true]],
    build: [function (k) {   // wings, ends and the higher middle, on a foot of granite
      var X0 = 520.6, X1 = 535.6; [[-1558.4, -1552.5, 16.4], [-1552.5, -1538.4, 15], [-1538.4, -1520.2, 18], [-1520.2, -1505.2, 15], [-1505.2, -1500, 16.4]].forEach(function (b, n) {
        var z = (b[0] + b[1]) / 2, d = b[1] - b[0], x = (X0 + X1) / 2, w = X1 - X0; k.box(x, z, w, d, 2.5, b[2], BR, { plain: true, top: 'gravel' }); k.box(x, z, w + 0.3, d + (n % 4 ? 0 : 0.3), 0, 2.5, GR, { plain: true }); k.solid(x, z, w / 2, d / 2, 0, b[2]); [6.4, 10.2, 13.9].forEach(function (y) { k.box(x, z, w + 0.16, d + 0.16, y - 0.12, y + 0.12, GR, { plain: true, under: true }); });
        crenels(k, X0, b[1], X0, b[0], b[2]); crenels(k, X1, b[0], X1, b[1], b[2]); if (!n) crenels(k, X0, b[0], X1, b[0], b[2]); if (n === 4) crenels(k, X1, b[1], X0, b[1], b[2]); if (n === 2) { crenels(k, X0, b[0], X1, b[0], b[2]); crenels(k, X1, b[1], X0, b[1], b[2]); } });
      k.box(526.2, -1529.5, 5.6, 6.6, 18, 22.4, BR, { plain: true, top: 'pkSlate' });
    }, function (k) {   // its windows: four floors over a low one
      [[-1549.6, -1541.4, 4], [-1517.2, -1508, 4]].forEach(function (w) { for (var i = 0; i < w[2]; i++) { var z = w[0] + (w[1] - w[0]) * i / (w[2] - 1); [[0.7, 1.2], [3.4, 2.1], [7.1, 2.1], [10.9, 2.0]].forEach(function (f) { win(k, 535.68 + (f[0] < 2 ? 0.15 : 0), z, f[0], 1.15, f[1], E); win(k, 520.52 - (f[0] < 2 ? 0.15 : 0), z, f[0], 1.15, f[1], -E); }); } });
      [-1532.6, -1529.35, -1526.1].forEach(function (z, i) { [3.6, 7.3, 11, 14.7].forEach(function (y, n) { if (!(i === 1 && !n)) win(k, 535.68, z, y, 1.25, 2.1, E); win(k, 520.52, z, y, 1.25, 2.1, -E); }); });
      [525.4, 528.2, 531].forEach(function (x) { [[0.7, 1.2], [3.4, 2.1], [7.1, 2.1], [10.9, 2.0]].forEach(function (f) { win(k, x, -1558.48 - (f[0] < 2 ? 0.15 : 0), f[0], 1.15, f[1], N0); win(k, x, -1499.92 + (f[0] < 2 ? 0.15 : 0), f[0], 1.15, f[1], 0); }); });
    }, function (k) { [[522, -1557.4], [534.4, -1557.4], [522, -1501.3], [534.4, -1501.3]].forEach(function (t) { tower(k, t[0], t[1], 17.2); }); [[521.7, -1535.5], [534.3, -1535.5], [521.7, -1523.2], [534.3, -1523.2]].forEach(function (t) { tower(k, t[0], t[1], 20.8); });
    }, function (k) {   // the front door on the avenue's side: a flight of granite, its rails held by cast-iron muskets, an eagle over the door
      var n = 12, i, g = (2.7 - Y) / n, r = 0.4, x1 = 535.8 + 1.5, z = -1529.35; k.box(536.5, z, 1.6, 5.6, 0, 2.7, GR, { plain: true }); k.solid(536.5, z, 0.8, 2.8, 0, 2.7); for (i = 0; i < n; i++) k.box(x1 + (i + 0.5) * r, z, r, 5.6, 0, 2.7 - g * i, GR, { plain: true }); k.solids.push({ x: x1 + n * r / 2, z: z, hx: 2.8, hz: n * r / 2, y0: 0, y1: 2.7, ramp: [2.7, Y + 0.05], yaw: E, mat: 'stone' });
      [-2.7, 0, 2.7].forEach(function (o) { var A = [x1, 3.75, z + o], B = [x1 + n * r, Y + 1.15, z + o]; if (o) k.tube([[535.8, 3.75, z + o], A], 0.05, 6, 'pkIron'); k.tube([A, B], 0.05, 6, 'pkIron'); for (i = 0; i < 12; i++) { var t = (i + 0.5) / 12, x = x1 + n * r * t, y = 2.7 - (2.7 - Y) * t; k.box(x, z + o, 0.09, 0.05, y - 0.05, y + 0.3, 'pkIron', { plain: true }); k.tube([[x, y + 0.25, z + o], [x, y + 1.04, z + o]], 0.022, 5, 'pkIron'); k.box(x, z + o, 0.06, 0.06, y + 0.42, y + 0.5, 'pkIron', { plain: true }); } if (o) k.solid(x1 + n * r / 2 - 0.7, z + o, n * r / 2 + 0.8, 0.06, 0, 2.2); });
      k.at(535.72, z, E, 2.7); k.box(0, 0.05, 2.9, 0.3, 0, 3.3, GR, { plain: true, under: true }); k.box(0, 0.14, 1.9, 0.2, 0, 2.7, 'pkTeak', { plain: true }); k.box(0, 0.16, 0.06, 0.2, 0, 2.7, 'pkIron', { plain: true }); k.box(0, 0.2, 3.3, 0.6, 3.3, 3.55, GR, { plain: true, under: true }); k.at();
      K.eagle ? K.eagle(k, 536, 6.3, z, E, 1.1, 'pkBronzeD') : [-1, 1].forEach(function (e) { K.face(k, [[536.05, 6.5, z], [536.05, 7.15, z + e * 0.5], [536.05, 7.0, z + e * 1.15], [536.05, 6.55, z + e * 0.5]], 'pkBronzeD', [1, 0, 0], true); }); k.lathe(536.05, z, [[0, 6.25], [0.2, 6.35], [0.24, 6.8], [0.1, 7.1], [0.12, 7.25], [0, 7.36]], 10, 'pkBronzeD');
      var fx = 526.2; k.tube([[fx, 22.4, z], [fx, 30, z]], 0.07, 6, 'pkWhite'); K.face(k, [[fx, 29.8, z], [fx + 0.4, 29.7, z + 2.8], [fx + 0.4, 28.2, z + 2.8], [fx, 28.3, z]], 'pkGreen', [1, 0, 0], true);
    }] });

  // ------------------------------------------------------------------ the houses on the zoo's south side: brick with bands of stone; the big one under a hipped roof with a
  // lantern of glass (a rain forest grows in it), low wings with gables behind. Plans and heights: the laser scan
  RP.City.cuts['pk-zoo3'] = { k: '1_-6', b: 3 }; RP.City.cuts['pk-zoo8'] = { k: '1_-6', b: 8 };
  function walls(k, x0, z0, x1, z1, h, gap) {   // brick on a foot of granite, a band and a cornice of limestone, windows gap metres apart (0: none)
    var x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, i, n; k.box(x, z, w + 0.2, d + 0.2, 0, 0.7, GR, { plain: true }); k.box(x, z, w, d, 0.7, h, BR, { plain: true, top: null }); k.box(x, z, w + 0.36, d + 0.36, h - 0.4, h, 'limeP', { plain: true, under: true }); k.box(x, z, w + 0.1, d + 0.1, h - 1.25, h - 1.05, 'limeP', { plain: true, under: true }); k.solid(x, z, w / 2, d / 2, 0, h); if (!gap) return;
    n = Math.max(1, Math.round((w - 1) / gap)); for (i = 0; i < n; i++) { var u = x0 + (i + 0.5) * w / n; win(k, u, z1 + 0.05, 1.3, 1.2, h - 2.8, 0); win(k, u, z0 - 0.05, 1.3, 1.2, h - 2.8, N0); } n = Math.max(1, Math.round((d - 1) / gap)); for (i = 0; i < n; i++) { u = z0 + (i + 0.5) * d / n; win(k, x1 + 0.05, u, 1.3, 1.2, h - 2.8, E); win(k, x0 - 0.05, u, 1.3, 1.2, h - 2.8, -E); }
  }
  function hipped(k, a, ya, b, yb, s) {   // four slopes from the rectangle a up to the rectangle b
    var A = [[a[0], ya, a[1]], [a[2], ya, a[1]], [a[2], ya, a[3]], [a[0], ya, a[3]]], B = [[b[0], yb, b[1]], [b[2], yb, b[1]], [b[2], yb, b[3]], [b[0], yb, b[3]]], n = [[0, 1, -1], [1, 1, 0], [0, 1, 1], [-1, 1, 0]], i; for (i = 0; i < 4; i++) { var j = (i + 1) % 4; K.face(k, Math.hypot(B[i][0] - B[j][0], B[i][2] - B[j][2]) < 0.05 ? [A[i], A[j], B[j]] : [A[i], A[j], B[j], B[i]], s, n[i]); }
  }
  function gable(k, x0, z0, x1, z1, h, top, s) {   // a pitched roof along the longer side, brick in its ends
    var long = x1 - x0 > z1 - z0, e = 0.4, m = long ? (z0 + z1) / 2 : (x0 + x1) / 2, P = function (l, a, y) { return long ? [l, y, a] : [a, y, l]; }, l0 = long ? x0 : z0, l1 = long ? x1 : z1, a0 = long ? z0 : x0, a1 = long ? z1 : x1;
    K.face(k, [P(l0 - e, a0 - e, h), P(l1 + e, a0 - e, h), P(l1 + e, m, top), P(l0 - e, m, top)], s, long ? [0, 1, -1] : [-1, 1, 0]); K.face(k, [P(l0 - e, a1 + e, h), P(l1 + e, a1 + e, h), P(l1 + e, m, top), P(l0 - e, m, top)], s, long ? [0, 1, 1] : [1, 1, 0]); [[l0, -1], [l1, 1]].forEach(function (q) { K.face(k, [P(q[0], a0, h), P(q[0], a1, h), P(q[0], m, top - 0.1)], BR, long ? [q[1], 0, 0] : [0, 0, q[1]]); });
  }
  K.add('zoohouse', { box: [416, -1500, 504, -1436], J: { b: [416, -1500, 504, -1436], g: [], l: [], t: [], e: [], p: {}, s: [], n: [], r: [] }, near: 300,
    build: [function (k) {
      var a = [421, -1497, 452.6, -1463.4], b = [427.4, -1490.2, 448.6, -1469.4], c = [430.6, -1486.6, 445.4, -1473], i, j; walls(k, a[0], a[1], a[2], a[3], 5.4, 4.1); hipped(k, [a[0] - 0.5, a[1] - 0.5, a[2] + 0.5, a[3] + 0.5], 5.35, [b[0], b[1], b[2], b[3]], 7.3, 'pkCopper');
      k.box((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[2] - b[0], b[3] - b[1], 7.0, 8.3, 'pkPane', { plain: true, top: null }); hipped(k, [b[0] - 0.25, b[1] - 0.25, b[2] + 0.25, b[3] + 0.25], 8.3, c, 9.4, 'pkPane'); K.face(k, [[c[0], 9.4, c[1]], [c[2], 9.4, c[1]], [c[2], 9.4, c[3]], [c[0], 9.4, c[3]]], 'pkPane', [0, 1, 0]);
      // the lantern's white bars
      function bars(n, f) { for (var i = 0; i <= n; i++) { var p = f(i / n); k.tube(p, 0.05, 4, 'pkWhite'); } } function L(u, v, t) { return u + (v - u) * t; }
      [[1, 3], [3, 1]].forEach(function (q, s) { var zb = b[s ? 3 : 1], zc = c[s ? 3 : 1], xb = b[s ? 2 : 0], xc = c[s ? 2 : 0]; bars(13, function (t) { var x = L(b[0], b[2], t), y = L(c[0], c[2], t); return [[x, 7.1, zb], [x, 8.32, zb], [y, 9.42, zc]]; }); bars(13, function (t) { var x = L(b[1], b[3], t), y = L(c[1], c[3], t); return [[xb, 7.1, x], [xb, 8.32, x], [xc, 9.42, y]]; }); });
      [[b, 8.32], [c, 9.42]].forEach(function (r) { var q = r[0]; [[0, 1, 2, 1], [2, 1, 2, 3], [2, 3, 0, 3], [0, 3, 0, 1]].forEach(function (e) { k.tube([[q[e[0]], r[1], q[e[1]]], [q[e[2]], r[1], q[e[3]]]], 0.08, 4, 'pkWhite'); }); });
      k.box(435.6, -1479.6, 2.4, 2.4, 9.3, 10.6, 'pkCopper', { plain: true }); hipped(k, [434.1, -1481.1, 437.1, -1478.1], 10.6, [435.6, -1479.6, 435.6, -1479.6], 11.7, 'pkCopper');
      // its door, where the colonnade arrives
      k.at(452.65, -1484.8, E, 0); k.box(0, 0.1, 4.2, 0.5, 0, 4.3, 'limeP', { plain: true, under: true }); k.box(0, 0.24, 2.6, 0.3, Y, 3.1, 'pkTeak', { plain: true }); k.box(0, 0.26, 0.06, 0.3, Y, 3.1, 'pkIron', { plain: true }); [-0.65, 0.65].forEach(function (e) { k.box(e, 0.26, 0.8, 0.3, 1.3, 2.7, 'pkPane', { plain: true }); }); k.at();
    }, function (k) {
      walls(k, 430.6, -1463.4, 446.4, -1441, 3.4, 4); gable(k, 430.6, -1463.4, 446.4, -1441, 3.4, 5.6, 'pkSlate'); walls(k, 450.4, -1449.2, 495, -1440, 3.4, 3.9); gable(k, 450.4, -1449.2, 495, -1440, 3.4, 5.4, 'pkSlate'); [[446.2, 450.6], [495, 500.4]].forEach(function (x) { walls(k, x[0], -1461.5, x[1], -1438.4, 4.1, 5); gable(k, x[0], -1461.5, x[1], -1438.4, 4.1, 6.1, 'pkSlate'); });
    }] });

  // ------------------------------------------------------------------ the houses on its north side: one with a low hipped roof behind the colonnade, its wing toward the clock,
  // and the curved wall round the bears' rocks. Plans and heights: the laser scan
  RP.City.cuts['pk-zoo1n'] = { k: '1_-7', b: 1 }; RP.City.cuts['pk-zoo5n'] = { k: '1_-7', b: 5 };
  K.add('zoonorth', { box: [426, -1606, 522, -1562], J: { b: [426, -1606, 522, -1562], g: [], l: [], t: [], e: [], p: {}, s: [], n: [], r: [] }, near: 300,
    build: [function (k) {
      walls(k, 471.4, -1596.4, 499.8, -1580.2, 5.2, 4.1); hipped(k, [470.9, -1596.9, 500.3, -1579.7], 5.15, [475, -1592.8, 496.6, -1583.4], 6.9, 'pkCopper'); hipped(k, [475, -1592.8, 496.6, -1583.4], 6.9, [478, -1588.6, 493.6, -1587.6], 8, 'pkCopper'); K.face(k, [[478, 8, -1588.6], [493.6, 8, -1588.6], [493.6, 8, -1587.6], [478, 8, -1587.6]], 'pkCopper', [0, 1, 0]);
      k.at(483.2, -1580.15, 0, 0); k.box(0, 0.1, 4.2, 0.5, 0, 4.3, 'limeP', { plain: true, under: true }); k.box(0, 0.24, 2.6, 0.3, Y, 3.1, 'pkTeak', { plain: true }); k.box(0, 0.26, 0.06, 0.3, Y, 3.1, 'pkIron', { plain: true }); [-0.65, 0.65].forEach(function (e) { k.box(e, 0.26, 0.8, 0.3, 1.3, 2.7, 'pkPane', { plain: true }); }); k.at();
    }, function (k) {
      walls(k, 499.8, -1586.4, 505, -1580.2, 4.6, 3.6); gable(k, 499.8, -1586.4, 505, -1580.2, 4.6, 6, 'pkSlate'); walls(k, 466.6, -1603, 480, -1596.4, 4.4, 4); k.box(473.3, -1599.7, 13.2, 6.4, 4.3, 4.42, 'pkSlate', { plain: true });
    }, function (k) {   // the bears' wall: brick on granite, a coping, dark glass between piers to look in
      var W = [[429, -1575.6], [436.6, -1575.6], [440, -1573.2], [441.6, -1569.4], [445.6, -1569.4], [448, -1573], [451, -1575.4], [453.6, -1575.4]], i, t = 0.5; for (i = 0; i + 1 < W.length; i++) { var a = W[i], b = W[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, o = { yaw: yaw, plain: true }, u = { yaw: yaw, plain: true, under: true };
        k.box(x, z, l + 0.1, t + 0.16, 0, 0.9, GR, o); k.box(x, z, l - 0.7, 0.12, 0.9, 3.1, 'pkPane', o); k.box(x, z, l + 0.1, t, 3.1, 4.2, BR, u); k.box(x, z, l + 0.2, t + 0.3, 4.2, 4.45, 'limeP', u); k.solid(x, z, l / 2, t / 2, 0, 4.4, yaw); }
      W.forEach(function (p) { k.box(p[0], p[1], 0.8, 0.8, 0, 4.5, BR, { plain: true }); k.box(p[0], p[1], 1, 1, 4.5, 4.7, 'limeP', { plain: true, under: true }); k.solid(p[0], p[1], 0.4, 0.4, 0, 4.6); });
    }] });
  // the house east of the clock (the City had a shop with flats over it here, in the middle of the park)
  RP.City.cuts['pk-zoo56'] = { k: '2_-7', b: 56 };
  K.add('zoogate', { box: [519, -1590, 551, -1573], J: { b: [519, -1590, 551, -1573], g: [], l: [], t: [], e: [], p: {}, s: [], n: [], r: [] }, near: 260,
    build: [function (k) { walls(k, 522.4, -1586.6, 547.4, -1576.6, 5.2, 3.6); gable(k, 522.4, -1586.6, 547.4, -1576.6, 5.2, 7.9, 'pkSlate'); k.at(535, -1576.55, 0, 0); k.box(0, 0.1, 3.2, 0.5, 0, 3.6, 'limeP', { plain: true, under: true }); k.box(0, 0.24, 1.9, 0.3, Y, 2.7, 'pkTeak', { plain: true }); k.box(0, 0.26, 0.06, 0.3, Y, 2.7, 'pkIron', { plain: true }); k.at(); }] });
})();
