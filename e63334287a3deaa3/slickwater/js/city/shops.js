/*
 * What stands out from the shop fronts (RP.Shops): awnings with their names, signs that hang over the sidewalk, signs on the floors above,
 * and what a shop puts out in front of itself while it is open: fruit, flowers, racks, tables, boards. Which shop is where: shopfront.js (S.of).
 *
 * Two kinds of thing:
 *   signs    boxes and awnings of any size with one of our signs on them, all in one draw (the letters: the sheets of shopfront.js). Twenty numbers each:
 *            place, yaw · width, height, depth, shape · the sign's cell on the sheets, layer + style and way up · size of the cell in metres, opens, closes · three colours, dice
 *   things   models in the streets' pool (pool.js), in a set for each tile. What only stands there while the shop is open comes and goes with the hour
 *
 * A tile is worked through a little at a time (O.MS milliseconds a frame), front by front, the nearest tile first. Every choice comes from the front's own
 * number, so a street is the same each time. Nothing goes where a building is scaffolded, except the shops' names on the scaffold itself, as they do.
 */
(function () {
  'use strict';
  var T = THREE, P = RP.Pool, G = RP.Shape, F = RP.Furniture, S = RP.Shopfront, O = RP.Shops = { MS: 0.35 }, J = {}, W = [1, 1, 1], N = 20, PI = Math.PI, TAU = PI * 2, WALK = 0.15;
  var box = F.geo.box, flat = F.geo.flat, lv = F.geo.lv, IRON = F.geo.IRON, STEEL = F.geo.STEEL, WOOD = [0.30, 0.19, 0.10], INK = [0.02, 0.02, 0.022];
  function rng(n) { return RP.M.rng(n); }

  // ------------------------------------------------------------------ the things, front to +z, the wall at z = 0
  // a heap of something round in a crate, tilted to the street: n by m of them near by, one lump further off
  var FRUIT = [[0.80, 0.27, 0.015], [0.42, 0.025, 0.02], [0.24, 0.40, 0.05], [0.78, 0.55, 0.05], [0.62, 0.09, 0.02], [0.10, 0.22, 0.03], [0.80, 0.68, 0.10], [0.13, 0.03, 0.09], [0.62, 0.30, 0.10], [0.50, 0.06, 0.10], [0.16, 0.30, 0.06], [0.55, 0.42, 0.22]];
  function heap(g, l, x, y, z, w, d, c, r, big) {
    var i, j, t = 0.24, n = big ? 4 : 6, m = big ? 3 : 4, q = w / n;
    G.box(g, x, y + 0.05, z, w / 2 + 0.015, 0.07, d / 2 + 0.015, WOOD, 'wood', P.LAYER.boards, 1, { skip: 'b', top: c.map(function (v) { return v * 0.55; }) });
    if (l) { G.panel(g, [x - w / 2, y + 0.13, z + d / 2], [x + w / 2, y + 0.13, z + d / 2], [x + w / 2 - 0.03, y + 0.2, z - d / 2], [x - w / 2 + 0.03, y + 0.2, z - d / 2], c, 'dull'); return; }
    for (j = 0; j < m; j++) for (i = 0; i < n; i++) { var k = 0.8 + 0.35 * r(); G.ball(g, x - w / 2 + (i + 0.5 + (j % 2 ? 0.2 : -0.2)) * q * 0.94, y + 0.13 + t * 0.3 * (1 - j / m) + r() * 0.03, z - d / 2 + (j + 0.5) * d / m, q * 0.56, 6, 4, [c[0] * k, c[1] * k, c[2] * k], 'gloss'); }
  }
  J.fruit = function (k) {
    return lv(3, function (g, l) {
      var r = rng(71 + k), i, w = 1.6, x; box(g, 0, 0, 0.42, w, 0.36, 0.72, [0.03, 0.11, 0.05], 'dull', { skip: 'b' }); box(g, 0, 0.36, 0.24, w, 0.34, 0.36, [0.03, 0.11, 0.05], 'dull', { skip: 'b' });
      for (i = 0; i < 3; i++) { x = (i - 1) * 0.53; heap(g, l, x, 0.38, 0.62, 0.48, 0.36, FRUIT[(i * 5 + k * 3) % 12], r, (i + k) % 3 === 0); heap(g, l, x, 0.72, 0.24, 0.48, 0.34, FRUIT[(i * 5 + k * 3 + 7) % 12], r, (i + k) % 3 === 1); if (l) continue; [[0.56, 0.81], [0.90, 0.42]].forEach(function (q) { G.tube(g, [[x, q[0] - 0.1, q[1]], [x, q[0], q[1]]], 0.006, 3, STEEL, 'steel'); flat(g, x, q[0], q[1] + 0.008, 0.17, 0.12, 0, U(392, 392, 56, 40), LP, 'sign'); }); }
    });
  };
  J.fish = function () {
    return lv(3, function (g, l) {
      var r = rng(5), w = 1.7, i, j, ice = [0.72, 0.78, 0.82]; box(g, 0, 0, 0.45, w, 0.62, 0.8, [0.5, 0.52, 0.54], 'steel', { skip: 'b' }); G.panel(g, [-w / 2, 0.64, 0.86], [w / 2, 0.64, 0.86], [w / 2, 0.9, 0.06], [-w / 2, 0.9, 0.06], ice, 'gloss'); box(g, 0, 0.6, 0.87, w, 0.1, 0.03, [0.6, 0.62, 0.64], 'steel');
      if (l > 1) return; for (j = 0; j < 3; j++) for (i = 0; i < 9; i++) { var x = -w / 2 + 0.13 + i * 0.18 + r() * 0.03, z = 0.72 - j * 0.24, y = 0.93 - z * 0.32 + 0.02, red = (Math.floor(i / 3) + j) % 3, c = red === 0 ? [0.55, 0.16, 0.10] : red === 1 ? [0.42, 0.46, 0.50] : [0.20, 0.23, 0.22], a = 0.3; G.box(g, x, y, z, 0.035, 0.022, 0.09, c, 'gloss', null, 1, { skip: 'b', yaw: a }); if (!l) { G.ball(g, x + Math.sin(a) * 0.02, y, z + 0.03, 0.045, 6, 3, c, 'gloss'); G.box(g, x - Math.sin(a) * 0.12, y, z - Math.cos(a) * 0.12, 0.04, 0.006, 0.03, c, 'gloss', null, 1, { yaw: a }); } }
    });
  };
  var PETAL = [[0.75, 0.05, 0.08], [0.85, 0.75, 0.72], [0.85, 0.50, 0.03], [0.70, 0.12, 0.38], [0.35, 0.10, 0.50], [0.88, 0.70, 0.12], [0.80, 0.32, 0.36]];
  J.flowers = function (k) {
    return lv(3, function (g, l) {
      var r = rng(31 + k), i, j; box(g, 0, 0, 0.2, 1.5, 0.34, 0.34, [0.05, 0.05, 0.055], 'dull', { skip: 'b' });
      for (j = 0; j < 2; j++) for (i = 0; i < 5; i++) {
        var x = (i - 2) * 0.3 + (j ? 0.05 : -0.05), z = j ? 0.2 : 0.52, y = j ? 0.34 : 0, c = PETAL[Math.floor(r() * 7)], h = 0.26, q; if (l > 1) { box(g, x, y, z, 0.24, h, 0.24, [0.10, 0.11, 0.11], 'plastic', { skip: 'b' }); box(g, x, y + h, z, 0.3, 0.26, 0.28, c, 'dull', { skip: 'b' }); continue; }
        G.lathe(g, x, z, [[0.095, y], [0.13, y + h]], l ? 5 : 9, k ? [0.16, 0.17, 0.17] : [0.03, 0.03, 0.035], 'plastic'); G.lathe(g, x, z, [[0.07, y + h - 0.03], [0.17, y + h + 0.17], [0.05, y + h + 0.2]], l ? 5 : 8, [0.05, 0.16, 0.03], 'dull');
        for (q = 0; q < (l ? 3 : 11); q++) { var a = q * 2.4, e = l ? 0.07 : 0.035 + 0.012 * Math.sqrt(q) * 2.4, m = 0.75 + r() * 0.5; G.ball(g, x + Math.cos(a) * e, y + h + 0.24 - e * 0.35 + r() * 0.04, z + Math.sin(a) * e, l ? 0.09 : 0.042, l ? 4 : 5, l ? 2 : 3, [c[0] * m, c[1] * m, c[2] * m], 'dull'); }
      }
    });
  };
  var CLOTHS = [[0.02, 0.025, 0.05], [0.42, 0.03, 0.03], [0.62, 0.60, 0.55], [0.03, 0.03, 0.03], [0.06, 0.13, 0.32], [0.55, 0.30, 0.05], [0.10, 0.20, 0.10], [0.50, 0.16, 0.26], [0.25, 0.25, 0.27], [0.36, 0.25, 0.15]];
  J.clothes = function (k) {   // k: 0 clothes, 1 leather, 2 T-shirts of every colour
    return lv(3, function (g, l) {
      var r = rng(11 + k), i, n = l > 1 ? 5 : l ? 10 : 19, w = 1.5; [-w / 2, w / 2].forEach(function (x) { G.tube(g, [[x, 0.08, 0.45], [x, 1.52, 0.45]], 0.014, l ? 3 : 6, STEEL, 'chrome'); if (l < 2) box(g, x, 0.06, 0.45, 0.03, 0.03, 0.5, STEEL, 'chrome'); }); G.tube(g, [[-w / 2, 1.52, 0.45], [w / 2, 1.52, 0.45]], 0.014, l ? 3 : 6, STEEL, 'chrome');
      for (i = 0; i < n; i++) { var x = -w / 2 + 0.07 + i * (w - 0.14) / (n - 1), c = k === 1 ? [[0.06, 0.03, 0.018], [0.02, 0.018, 0.017], [0.14, 0.06, 0.025]][Math.floor(r() * 3)] : CLOTHS[Math.floor(r() * 10)], h = 0.68 + r() * 0.3, t = w / n * (l ? 0.8 : 0.62), m = 0.8 + r() * 0.4; c = c.map(function (v) { return v * m; }); box(g, x, 1.40 - h, 0.45, t, h, 0.4 + r() * 0.08, c, k === 1 ? 'gloss' : 'dull'); if (!l) { box(g, x, 1.40, 0.45, 0.012, 0.05, 0.28, WOOD, 'wood'); G.box(g, x, 1.28, 0.45, t * 0.55, 0.11, 0.25, c, k === 1 ? 'gloss' : 'dull', null, 1, { skip: 'b' }); } }
      if (k === 2 && l < 2) flat(g, 0, 1.56, 0.45, 0.5, 0.3, 0, U(256, 384, 128, 76), LP, 'sign');
    });
  };
  // the board on the sidewalk, chalk on black: k says which menu
  J.easel = function (k) { return lv(2, function (g, l) { var uv = U(k * 128 + 4, 4, 120, 184), h = 0.96, w = 0.58; [1, -1].forEach(function (s) { var a = [-w / 2 * s, 0.05, s * 0.27], b = [w / 2 * s, 0.05, s * 0.27], c = [w / 2 * s, h, s * 0.04], d = [-w / 2 * s, h, s * 0.04]; G.panel(g, a, b, c, d, k === 2 ? [0.5, 0.46, 0.4] : WOOD, 'wood'); var f = function (p, x, y) { return [p[0] * x, 0.05 + (p[1] - 0.05) * y + 0.045, p[2] + s * 0.006 - (y < 1 ? 0 : 0)]; }; G.panel(g, [a[0] * 0.88, 0.10, s * 0.264], [b[0] * 0.88, 0.10, s * 0.264], [c[0] * 0.88, h - 0.05, s * 0.058], [d[0] * 0.88, h - 0.05, s * 0.058], W, 'sign', LP, uv); }); if (!l) G.tube(g, [[-w / 2, 0.45, 0.17], [-w / 2, 0.45, -0.17]], 0.006, 3, STEEL, 'steel'); }); };
  J.cards = function () { return lv(2, function (g, l) { G.lathe(g, 0, 0.4, [[0.26, 0], [0.25, 0.03], [0.02, 0.05], [0.02, 1.75]], l ? 5 : 10, STEEL, 'steel'); for (var i = 0; i < 4; i++) { var a = i * PI / 2 + 0.4; flat(g, Math.sin(a) * 0.19, 0.42, 0.4 + Math.cos(a) * 0.19, 0.36, 1.25, a, U(256, 192, 128, 192), LP, 'gloss'); } }); };
  J.cases = function () { return lv(2, function (g, l) { [[-0.55, 0.72, [0.42, 0.03, 0.05]], [-0.12, 0.62, [0.02, 0.05, 0.16]], [0.3, 0.78, [0.03, 0.03, 0.03]], [0.72, 0.55, [0.32, 0.33, 0.35]]].forEach(function (q) { box(g, q[0], 0.06, 0.4, 0.38, q[1], 0.26, q[2], 'gloss'); if (l) return; for (var i = -2; i < 3; i++) box(g, q[0] + i * 0.07, 0.12, 0.533, 0.018, q[1] - 0.12, 0.01, q[2].map(function (v) { return v * 0.6; }), 'gloss'); [-0.1, 0.1].forEach(function (x) { G.tube(g, [[q[0] + x, q[1], 0.3], [q[0] + x, q[1] + 0.35, 0.3]], 0.008, 3, STEEL, 'steel'); }); box(g, q[0], q[1] + 0.34, 0.3, 0.24, 0.03, 0.03, INK, 'plastic'); }); }); };
  J.boxes = function (k) { return lv(2, function (g, l) { var r = rng(3 + k), i, C = [0.38, 0.25, 0.13], y = [0, 0, 0]; for (i = 0; i < (k ? 7 : 5); i++) { var c = i % 3, h = 0.24 + r() * 0.16, m = 0.85 + r() * 0.3; G.box(g, (c - 1) * 0.48, y[c] + h / 2, 0.32 + r() * 0.06, 0.21 + r() * 0.03, h / 2, 0.19, k === 1 ? [[0.02, 0.10, 0.30], [0.35, 0.03, 0.02], [0.05, 0.05, 0.05]][Math.floor(r() * 3)] : [C[0] * m, C[1] * m, C[2] * m], k === 1 ? 'plastic' : 'dull', null, 1, { yaw: (r() - 0.5) * 0.25 }); y[c] += h; } }); };
  J.bolts = function () { return lv(2, function (g, l) { var r = rng(8), i; box(g, 0, 0, 0.35, 1.5, 0.5, 0.5, [0.35, 0.23, 0.12], 'dull', { skip: 'b' }); for (i = 0; i < 14; i++) { var x = -0.66 + (i % 7) * 0.22, z = i < 7 ? 0.24 : 0.46, h = 1.1 + r() * 0.45, c = i % 4 === 1 ? PETAL[i % 7] : CLOTHS[Math.floor(r() * 10)]; G.lathe(g, x, z, [[0.085, 0.4], [0.085, h], [0.02, h]], l ? 5 : 9, c, i % 3 ? 'dull' : 'gloss'); if (!l) G.lathe(g, x, z, [[0.022, h], [0.022, h + 0.06], [0.0001, h + 0.06]], 5, [0.4, 0.3, 0.2], 'dull'); } }); };
  J.brooms = function () { return lv(2, function (g, l) { var r = rng(4), i; G.lathe(g, -0.4, 0.35, [[0.2, 0], [0.24, 0.6]], l ? 6 : 12, [0.25, 0.26, 0.27], 'galv'); for (i = 0; i < 7; i++) { var a = i * 0.9, x = -0.4 + Math.cos(a) * 0.12, z = 0.35 + Math.sin(a) * 0.1; G.tube(g, [[x, 0.1, z], [x + Math.cos(a) * 0.1, 1.4 + r() * 0.2, z + Math.sin(a) * 0.06]], 0.012, 3, WOOD, 'wood'); if (i % 2) box(g, x + Math.cos(a) * 0.1, 1.42, z, 0.24, 0.2, 0.05, [[0.55, 0.42, 0.10], [0.35, 0.03, 0.03], [0.02, 0.10, 0.3]][i % 3], 'dull'); } for (i = 0; i < 4; i++) G.lathe(g, 0.15 + (i % 2) * 0.36, 0.32, [[0.12, i > 1 ? 0.33 : 0], [0.15, i > 1 ? 0.62 : 0.3], [0.13, i > 1 ? 0.62 : 0.3]], l ? 6 : 12, [[0.5, 0.03, 0.02], [0.6, 0.6, 0.58], [0.02, 0.14, 0.4], [0.7, 0.45, 0.02]][i], 'plastic'); }); };
  J.books = function () { return lv(3, function (g, l) { var r = rng(9), j, i; [-0.72, 0.72].forEach(function (x) { box(g, x, 0.08, 0.36, 0.03, 1.05, 0.4, WOOD, 'wood'); }); for (j = 0; j < 3; j++) { var y = 0.14 + j * 0.34, z = 0.42 - j * 0.03; box(g, 0, y, 0.36, 1.42, 0.025, 0.38, WOOD, 'wood'); if (l > 1) { box(g, 0, y + 0.02, z, 1.4, 0.22, 0.2, [0.25, 0.2, 0.16], 'dull'); continue; } var x = -0.69; while (x < 0.64) { var t = l ? 0.1 : 0.018 + r() * 0.035, c = CLOTHS[Math.floor(r() * 10)], m = 0.8 + r(); box(g, x + t / 2, y + 0.025, z, t * 0.94, 0.19 + r() * 0.07, 0.16, c.map(function (v) { return Math.min(0.8, v * m + 0.02); }), 'dull', { skip: 'b' }); x += t; } } box(g, 0, 1.12, 0.36, 1.48, 0.03, 0.42, WOOD, 'wood'); if (l < 2) flat(g, 0, 1.15, 0.5, 0.42, 0.2, 0, U(392, 440, 112, 54), LP, 'sign'); }); };
  J.pole = function () {   // the barber's
    return lv(2, function (g, l) { var n = l ? 8 : 16, i, r = 0.075, z = 0.2, y0 = 1.5, h = 0.62, p = []; for (i = 0; i <= n; i++) { var a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); p.push([0, h].map(function (y) { return g.v(c * r, y0 + y, z + s * r, c, 0, s, W, 1, (384 + (i / n) * 64) / 512, 1 - (192 + (1 - y / h) * 192) / 512, LP, 'glow'); })); if (i) g.q(p[i][0], p[i - 1][0], p[i - 1][1], p[i][1]); } [[y0 - 0.13, 0.13], [y0 + h, 0.13]].forEach(function (e) { G.lathe(g, 0, z, [[0.05, e[0]], [0.095, e[0] + 0.03], [0.095, e[0] + e[1] - 0.03], [0.05, e[0] + e[1]], [0.0001, e[0] + e[1]]], l ? 6 : 14, [0.75, 0.75, 0.76], 'chrome'); }); G.ball(g, 0, y0 + h + 0.19, z, 0.07, l ? 5 : 10, l ? 3 : 6, [0.9, 0.88, 0.8], 'glow'); box(g, 0, y0 - 0.08, z / 2, 0.05, 0.04, z, STEEL, 'chrome'); box(g, 0, y0 + h + 0.04, z / 2, 0.05, 0.04, z, STEEL, 'chrome'); });
  };
  J.lantern = function () { return lv(2, function (g, l) { var y = -0.62, z = 0.55; G.lathe(g, 0, z, [[0.06, y], [0.17, y + 0.06], [0.23, y + 0.17], [0.23, y + 0.25], [0.17, y + 0.36], [0.06, y + 0.42]], l ? 7 : 14, [0.72, 0.025, 0.015], 'glow'); [[y - 0.03, 0.07], [y + 0.41, 0.07]].forEach(function (q) { G.lathe(g, 0, z, [[q[1], q[0]], [q[1], q[0] + 0.04], [0.0001, q[0] + 0.04]], l ? 5 : 10, [0.7, 0.45, 0.06], 'gloss'); }); G.tube(g, [[0, y + 0.44, z], [0, 0, z], [0, 0, 0]], 0.008, 3, IRON, 'paint'); if (!l) G.tube(g, [[0, y - 0.03, z], [0, y - 0.24, z]], 0.016, 4, [0.6, 0.35, 0.03], 'dull'); }); };
  J.table = function (k) {   // a round marble table with two bentwood chairs, or a square one with a cloth
    return lv(3, function (g, l) {
      var c = k ? [0.16, 0.06, 0.025] : [0.025, 0.024, 0.023], z = 0.62, n = [16, 9, 6][l], H = 0.74; if (k) { box(g, 0, 0.52, z, 0.64, 0.23, 0.64, [0.62, 0.60, 0.56], 'dull', { skip: 'b' }); if (l < 2) box(g, 0, 0.75, z, 0.4, 0.004, 0.4, [0.72, 0.7, 0.66], 'dull', { skip: 'b' }); } else G.lathe(g, 0, z, [[0.30, H - 0.03], [0.31, H], [0.0001, H]], n, [0.62, 0.60, 0.57], 'gloss', null, 1);
      G.lathe(g, 0, z, [[0.2, 0], [0.19, 0.02], [0.03, 0.06], [0.026, 0.7]], n, c, 'paint'); if (!l) { G.lathe(g, 0.12, z + 0.05, [[0.03, H + 0.01], [0.04, H + 0.08]], 8, [0.8, 0.8, 0.78], 'gloss'); G.lathe(g, -0.1, z - 0.06, [[0.03, H + 0.01], [0.03, H + 0.12], [0.0001, H + 0.12]], 7, [0.05, 0.16, 0.05], 'gloss'); }
      [-1, 1].forEach(function (s) { var x = s * 0.62; G.lathe(g, x, z, [[0.19, 0.43], [0.2, 0.455], [0.0001, 0.46]], n, k ? c : [0.30, 0.18, 0.08], 'gloss', null, 1); if (l > 1) { box(g, x + s * 0.18, 0.46, z, 0.03, 0.42, 0.34, c, 'paint'); return; } [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { G.tube(g, [[x + q[0] * 0.13, 0.44, z + q[1] * 0.13], [x + q[0] * 0.18, 0, z + q[1] * 0.18]], 0.013, l ? 3 : 5, c, 'gloss'); }); G.tube(g, [[x + s * 0.16, 0.44, z - 0.15], [x + s * 0.21, 0.78, z - 0.16], [x + s * 0.23, 0.88, z], [x + s * 0.21, 0.78, z + 0.16], [x + s * 0.16, 0.44, z + 0.15]], 0.014, l ? 3 : 6, c, 'gloss'); if (!l) G.tube(g, [[x + s * 0.17, 0.5, z - 0.07], [x + s * 0.215, 0.76, z - 0.08], [x + s * 0.215, 0.76, z + 0.08], [x + s * 0.17, 0.5, z + 0.07]], 0.009, 5, c, 'gloss'); });
    });
  };
  J.hedge = function () { return lv(3, function (g, l) { var r = rng(6), i, n = l > 1 ? 4 : l ? 12 : 46; box(g, 0, 0, 0, 1.1, 0.46, 0.36, W, 'paint', { skip: 'b' }); if (l < 2) box(g, 0, 0.42, 0, 1.14, 0.05, 0.4, W, 'paint'); G.box(g, 0, 0.6, 0, 0.5, 0.15, 0.13, [0.035, 0.085, 0.022], 'dull', null, 1, { skip: 'b' }); for (i = 0; i < n; i++) { var m = 0.75 + r() * 0.8, b = l > 1 ? 0.19 : l ? 0.13 : 0.055 + r() * 0.035; G.ball(g, (r() - 0.5) * 1.0, 0.55 + r() * 0.24, (r() - 0.5) * 0.28, b, l ? 5 : 5, 3, [0.085 * m, 0.20 * m, 0.045 * m], 'dull'); } }); };
  // a stall on Canal Street: k 0 bags on a grid, 1 hats and sunglasses on a table, 2 scarves and T-shirts under an umbrella
  J.stall = function (k) {
    return lv(3, function (g, l) {
      var r = rng(41 + k), i, j, w = 1.25, BAG = [[0.10, 0.05, 0.025], [0.02, 0.02, 0.022], [0.35, 0.03, 0.04], [0.42, 0.26, 0.12], [0.55, 0.50, 0.42], [0.05, 0.10, 0.22], [0.45, 0.10, 0.22]], cl = [[0.02, 0.05, 0.2], [0.03, 0.03, 0.03], [0.4, 0.03, 0.03]][k];
      box(g, 0, 0, 0.55, w, k ? 0.74 : 0.42, 0.62, cl, 'dull', { skip: 'b' }); var y = k ? 0.75 : 0.43;
      if (k !== 1) { [-0.61, 0.61].forEach(function (x) { G.tube(g, [[x, 0, 0.2], [x, 2.05, 0.2]], 0.016, l ? 3 : 5, STEEL, 'steel'); }); if (l < 2) [0.95, 1.3, 1.65, 2.0].forEach(function (h) { G.tube(g, [[-0.61, h, 0.2], [0.61, h, 0.2]], 0.008, 3, STEEL, 'steel'); }); }
      if (k === 0) { for (j = 0; j < 3; j++) for (i = 0; i < 5; i++) { var c = BAG[Math.floor(r() * 7)], x = (i - 2) * 0.25, h = 0.18 + r() * 0.07, y1 = 1.72 - j * 0.42; box(g, x, y1 - h, 0.29, 0.22, h, 0.1, c, 'gloss', l ? { skip: 'b' } : null); if (!l) G.tube(g, [[x - 0.07, y1, 0.29], [x - 0.05, y1 + 0.13, 0.26], [x + 0.05, y1 + 0.13, 0.26], [x + 0.07, y1, 0.29]], 0.008, 3, c, 'gloss'); }
        for (i = 0; i < (l > 1 ? 0 : 5); i++) box(g, (i - 2) * 0.24, y, 0.6 + (i % 2) * 0.06, 0.2, 0.17 + r() * 0.05, 0.13, BAG[(i * 3) % 7], 'gloss'); }
      if (k === 1) { box(g, 0, y, 0.34, w, 0.5, 0.03, [0.6, 0.6, 0.58], 'plastic'); for (j = 0; j < 3; j++) for (i = 0; i < (l > 1 ? 4 : 7); i++) box(g, (i - (l > 1 ? 1.5 : 3)) * (l > 1 ? 0.3 : 0.17), y + 0.08 + j * 0.15, 0.37, l > 1 ? 0.3 : 0.13, 0.045, 0.02, i % 3 ? INK : BAG[(i + j) % 7], 'gloss'); if (l < 2) for (i = 0; i < 10; i++) { var c2 = CLOTHS[Math.floor(r() * 10)], hx = -0.48 + (i % 5) * 0.24, hz = 0.52 + (i > 4 ? 0.22 : 0); G.lathe(g, hx, hz, [[0.095, y], [0.09, y + 0.07], [0.05, y + 0.12], [0.0001, y + 0.125]], l ? 5 : 9, c2, 'dull'); if (!l) box(g, hx, y + 0.005, hz + 0.11, 0.14, 0.012, 0.09, c2, 'dull'); } }
      if (k === 2) { for (i = 0; i < (l > 1 ? 5 : 13); i++) { var c3 = [PETAL, CLOTHS][i % 2][Math.floor(r() * 7)], n = l > 1 ? 5 : 13; box(g, (i - (n - 1) / 2) * 1.2 / n, 1.0 + r() * 0.12, 0.24, 1.0 / n, 0.95, 0.05, c3, 'dull'); } if (l < 2) for (i = 0; i < 5; i++) for (j = 0; j < 3; j++) box(g, (i - 2) * 0.24, y + j * 0.05, 0.62, 0.22, 0.046, 0.3, CLOTHS[Math.floor(r() * 10)], 'dull'); flat(g, 0, 0.5, 0.863, 0.6, 0.34, 0, U(256, 384, 128, 76), LP, 'sign'); }
      if (k) { var U2 = k === 1 ? [[0.03, 0.12, 0.42], [0.62, 0.60, 0.56]] : [[0.5, 0.03, 0.03], [0.62, 0.48, 0.05]], q = l > 1 ? 6 : 8, ty = 2.5, R1 = 0.9, z = 0.75; G.tube(g, [[0, y, z], [0, ty, z]], 0.018, l ? 3 : 6, STEEL, 'steel'); for (i = 0; i < q; i++) { var a = i / q * TAU, b = (i + 1) / q * TAU, A = [Math.cos(a) * R1, ty - 0.34, z + Math.sin(a) * R1], B = [Math.cos(b) * R1, ty - 0.34, z + Math.sin(b) * R1], M = [0, ty, z]; G.panel(g, B, A, M, M, U2[i % 2], 'dull'); G.panel(g, A, B, M, M, U2[i % 2].map(function (v) { return v * 0.5; }), 'dull'); G.panel(g, B, A, [A[0], A[1] - 0.12, A[2]], [B[0], B[1] - 0.12, B[2]], U2[i % 2], 'dull'); } }
    });
  };
  J.ropes = function () { return lv(2, function (g, l) { var B = [0.75, 0.52, 0.2], i; G.box(g, 0, 0.012, 1.5, 0.75, 0.012, 1.5, [0.22, 0.012, 0.018], 'dull', null, 1, { skip: 'b' }); [-1, 1].forEach(function (s) { [0.5, 1.6, 2.7].forEach(function (z, k) { G.lathe(g, s * 0.95, z, [[0.16, 0.0], [0.15, 0.03], [0.025, 0.06], [0.025, 0.92], [0.05, 0.96], [0.0001, 1.02]], l ? 6 : 12, B, 'chrome'); if (k) { var p = []; for (i = 0; i <= 6; i++) p.push([s * 0.95, 0.9 - 0.8 * (i / 6) * (1 - i / 6), z - 1.1 + 1.1 * i / 6]); G.tube(g, p, 0.022, l ? 3 : 6, [0.28, 0.012, 0.03], 'dull'); } }); }); }); };
  // stairs down to a cellar, along the wall: a low stone rim, iron rails on three sides, the first steps and then the dark. (There is no hole: the sidewalk is one piece, so it is solid and nobody can stand in it)
  J.stairs = function () { return lv(2, function (g, l) {
    var i, w = 2.5, d = 1.0, S = [0.30, 0.29, 0.27]; flat3(g, -w / 2, w / 2, 0.02, d, 0.012, [0.004, 0.004, 0.005]);
    for (i = 0; i < 5; i++) { var m = Math.pow(0.52, i), x = w / 2 - 0.02 - i * (0.27 - i * 0.02); flat3(g, x - 0.2 + i * 0.022, x, 0.06, d - 0.05, 0.016, [0.24 * m, 0.23 * m, 0.21 * m]); flat3(g, x - 0.215 + i * 0.022, x - 0.18 + i * 0.022, 0.06, d - 0.05, 0.02, [0.42 * m, 0.33 * m, 0.05 * m]); }
    box(g, 0, 0, d, w, 0.2, 0.1, S, 'dull', { skip: 'b' }); box(g, -w / 2, 0, d / 2, 0.1, 0.2, d, S, 'dull', { skip: 'b' });
    [0.55, 0.98].forEach(function (y) { G.tube(g, [[w / 2, y, d], [-w / 2, y, d], [-w / 2, y, 0.02]], 0.02, l ? 3 : 6, IRON, 'paint'); }); for (i = 0; i < (l ? 5 : 11); i++) { var u = w / 2 - i * w / (l ? 4 : 10); G.tube(g, [[u, 0.15, d], [u, 0.98, d]], i % 5 ? 0.009 : 0.022, l ? 3 : 5, IRON, 'paint'); } if (!l) [0.25, 0.5, 0.75].forEach(function (z) { G.tube(g, [[-w / 2, 0.15, z], [-w / 2, 0.98, z]], 0.009, 5, IRON, 'paint'); });
  }); };
  function flat3(g, x0, x1, z0, z1, y, c) { G.panel(g, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c, 'dull'); }
  J.steel = function () { return lv(3, function (g, l) { var K = [0.16, 0.15, 0.14], i, d = 2.6; box(g, 0, 0, d / 2, 3, 0.06, d, K, 'galv', {}); [[0, d, 3, 0.05], [0, 0.03, 3, 0.05]].forEach(function (q) { box(g, q[0], -0.16, q[1], q[2], 0.24, q[3], K, 'dull'); }); if (l > 1) return; for (i = 0; i < 4; i++) box(g, -1.5 + (i + 0.5) * 0.75, -0.1, d / 2, 0.06, 0.1, d, K, 'dull', { skip: 't' }); G.tube(g, [[0, 0.05, d - 0.15], [0, 1.5, 0]], 0.018, l ? 3 : 5, INK, 'steel'); }); };   // the meat market's canopy, 3 m of it
  J.ice = function () { return lv(2, function (g, l) { box(g, 0, 0.06, 0.38, 1.15, 1.6, 0.66, [0.72, 0.75, 0.77], 'paint', { skip: 'b' }); box(g, 0, 0, 0.38, 1.0, 0.06, 0.5, INK, 'dull', { skip: 'b' }); flat(g, 0, 1.2, 0.716, 1.05, 0.42, 0, U(256, 460, 128, 50), LP, 'sign'); if (l) return; box(g, 0, 0.2, 0.716, 0.98, 0.92, 0.02, [0.6, 0.64, 0.67], 'paint'); box(g, 0.4, 0.55, 0.74, 0.03, 0.22, 0.04, STEEL, 'steel'); }); };
  J.bag = function () { return lv(2, function (g) { box(g, -0.42, 0.72, 0, 0.44, 0.42, 0.42, W, 'dull'); box(g, -0.42, 1.14, 0, 0.45, 0.02, 0.43, [0.6, 0.6, 0.6], 'dull'); }); };
  // five pots: palms with long arching leaves, and broad-leaved ones
  J.plants = function () {
    return lv(3, function (g, l) {
      var r = rng(17), i, q, j; function leaf(x, y, z, a, len, up, wd, c) {   // a leaf of three pieces, bent down at the tip, seen from both sides
        var n = l ? 2 : 3, L = null, sx = Math.cos(a), sz = Math.sin(a); for (j = 0; j <= n; j++) { var t = j / n, d = len * t, h = y + up * Math.sin(t * 2.3), w = wd * Math.sin(0.35 + t * 2.7) + 0.003, A = [x + sx * d - sz * w, h, z + sz * d + sx * w], B = [x + sx * d + sz * w, h, z + sz * d - sx * w], k = c.map(function (v) { return v * (0.8 + 0.35 * t); }); if (L) { G.panel(g, L[0], A, B, L[1], k, 'dull'); G.panel(g, L[1], B, A, L[0], k, 'dull'); } L = [A, B]; }
      }
      for (i = 0; i < 5; i++) {
        var x = (i - 2) * 0.36, z = 0.3 + (i % 2) * 0.22, tall = 0.45 + r() * 0.75, palm = i % 2 === 0, m = 0.8 + r() * 0.5, c = palm ? [0.075 * m, 0.19 * m, 0.04 * m] : [0.045 * m, 0.15 * m, 0.045 * m];
        G.lathe(g, x, z, [[0.09, 0], [0.13, 0.22], [0.11, 0.22]], l ? 5 : 9, i % 2 ? [0.42, 0.14, 0.06] : [0.55, 0.54, 0.5], 'dull'); if (l > 1) { G.ball(g, x, 0.25 + tall * 0.6, z, 0.24, 5, 3, c, 'dull'); continue; }
        if (palm) for (q = 0; q < (l ? 7 : 15); q++) leaf(x, 0.2, z, q * 2.4, 0.22 + 0.16 * r(), tall * (0.75 + 0.5 * r()), l ? 0.045 : 0.026, c);
        else { G.tube(g, [[x, 0.2, z], [x, 0.2 + tall * 0.75, z]], 0.012, 3, [0.10, 0.07, 0.03], 'dull'); for (q = 0; q < (l ? 8 : 20); q++) leaf(x, 0.28 + tall * 0.75 * (q / (l ? 8 : 20)), z, q * 2.4, 0.15 + 0.1 * r(), 0.05 + 0.08 * r(), l ? 0.075 : 0.05, c); }
      }
    });
  };
  // the prints: three menus in chalk, a rack of cards, a barber's stripes, price tags
  function U(x, y, w, h) { return F.geo.U(x, y, w, h); }
  var LP = P.LAYER.print2;
  function prints(c, n) {
    c.scale(n / 512, n / 512); var i, j, r = rng(77), t = function (s, x, y, px, col, f, al) { c.font = (f || 'bold ') + px + 'px "Comic Sans MS", "Segoe Print", "Chalkboard SE", cursive, sans-serif'; c.fillStyle = col; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, 116); }, R = function (x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); };
    [['#15171a', ['TODAY', 'Soup of the Day:', 'Yesterday’s', 'COFFEE $3', 'ALSO COFFEE', '$7']], ['#14110f', ['HAPPY', 'HOUR', '4 to 7', '(it’s a long', 'hour)', 'COME IN']], ['#f1ead8', ['LUNCH', 'Special', '$12.95', 'Soup + Main', '+ an opinion', 'No Swaps']], ['#f2c21c', ['WE BUY', 'GOLD', 'DIAMONDS', 'Cash today,', 'tears tomorrow', 'UPSTAIRS']]].forEach(function (m, k) { var x = k * 128, L = k > 1; R(x, 0, 128, 192, m[0]); m[1].forEach(function (s, q) { t(s, x + 64, 24 + q * 27, q < 2 && k !== 0 ? 27 : q ? 17 : 29, L ? (q % 3 === 2 ? '#a3201c' : '#23211f') : ['#f3efe4', '#f7d560', '#f3efe4', '#ff9d8a', '#9fdcf0', '#f3efe4'][q]); }); c.strokeStyle = L ? '#a3201c' : '#f3efe4'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 24, 180); c.quadraticCurveTo(x + 64, 172, x + 104, 180); c.stroke(); });
    R(256, 192, 128, 192, '#d8d5cc'); for (j = 0; j < 7; j++) for (i = 0; i < 3; i++) { var x = 260 + i * 41, y = 196 + j * 27, h = r() * 360; R(x, y, 38, 24, 'hsl(' + h + ',55%,62%)'); R(x, y + 14, 38, 10, 'hsl(' + (h + 180) + ',30%,28%)'); for (var b = 0; b < 6; b++) { var bh = 4 + r() * 11; R(x + 3 + b * 6, y + 18 - bh, 5, bh, 'hsl(' + (h + 200) + ',25%,20%)'); } }
    c.save(); c.beginPath(); c.rect(384, 192, 64, 192); c.clip(); R(384, 192, 64, 192, '#f4f2ee'); for (i = -2; i < 8; i++) { ['#c4121e', '#14347e'].forEach(function (k, q) { c.fillStyle = k; var y = 192 + i * 64 + q * 32; c.beginPath(); c.moveTo(384, y); c.lineTo(448, y - 64); c.lineTo(448, y - 48); c.lineTo(384, y + 16); c.fill(); }); } c.restore();
    R(256, 384, 128, 76, '#ffe04a'); t('T-SHIRTS', 320, 404, 24, '#c4121e'); t('5 for $20', 320, 436, 24, '#111'); R(384, 384, 128, 56, '#fffdf2'); t('$1.99', 420, 412, 21, '#c4121e'); R(384, 440, 128, 60, '#f3ead2'); t('ANY BOOK', 448, 457, 19, '#333'); t('$2', 448, 482, 24, '#a3201c'); R(256, 460, 128, 52, '#1565b0'); t('ICE', 320, 486, 42, '#fff');
  }
  O.jobs = function () {
    var q = RP.R.qname, k = q === 'high' ? 1.4 : q === 'low' ? 0.55 : 1, near = [11, 28, 80], two = [12, 70];
    return [function () { P.print('print2', prints); }].concat([['sfruit0', 'fruit', 0, near], ['sfruit1', 'fruit', 1, near], ['sfruit2', 'fruit', 2, near], ['sfish', 'fish', 0, near], ['sflow0', 'flowers', 0, near], ['sflow1', 'flowers', 1, near], ['srack0', 'clothes', 0, near], ['srack1', 'clothes', 1, near], ['srack2', 'clothes', 2, near],
      ['seasel0', 'easel', 0, two], ['seasel1', 'easel', 1, two], ['seasel2', 'easel', 2, two], ['seasel3', 'easel', 3, two], ['scards', 'cards', 0, two], ['scases', 'cases', 0, two], ['sboxes0', 'boxes', 0, two], ['sboxes1', 'boxes', 1, two], ['sbolts', 'bolts', 0, two], ['sbrooms', 'brooms', 0, two], ['sbooks', 'books', 0, near], ['spole', 'pole', 0, [14, 70]], ['slantern', 'lantern', 0, [16, 90]],
      ['stable0', 'table', 0, near], ['stable1', 'table', 1, near], ['shedge', 'hedge', 0, [12, 30, 90]], ['sstall0', 'stall', 0, near], ['sstall1', 'stall', 1, near], ['sstall2', 'stall', 2, near], ['sropes', 'ropes', 0, two], ['ssteel', 'steel', 0, [16, 60, 220]], ['sice', 'ice', 0, two], ['sbag', 'bag', 0, [20, 90]], ['sstairs', 'stairs', 0, [16, 90]], ['splants', 'plants', 0, near]
    ].map(function (d) { return function () { P.model(d[0], { levels: J[d[1]](d[2]), lines: d[3].map(function (v) { return v * k; }), rad: 1.6, cy: 0.8, cast: q === 'low' ? -1 : 1 }); }; }));
  };

  // ------------------------------------------------------------------ the signs' own picture
  var VERT = [
    'attribute vec4 aP; attribute vec4 aD; attribute vec4 aU; attribute vec4 aC; attribute vec4 aK; attribute float aF; uniform vec3 uOrg;',
    'varying vec2 vP; varying vec2 vF; flat varying vec4 vU; flat varying vec4 vC; flat varying vec4 vK; flat varying vec4 vH; vec3 gP; vec3 gNo;',
    'void board(){ float ty = aD.w, W2 = aD.x * 0.5; vec3 q = vec3(position.x * aD.x, position.y * aD.y, position.z * aD.z), n = normal; vec2 f = vec2(position.x * aD.x, (position.y - 0.5) * aD.y); float on = aF < 0.5 ? 1.0 : 0.0; vec2 half2 = vec2(W2, aD.y * 0.5);',
    '  if (aF > 1.5 && aF < 3.5) { half2.x = aD.z * 0.5; f.x = (position.z - 0.5) * aD.z; } if (aF > 3.5) { half2.y = aD.z * 0.5; f.y = (0.5 - position.z) * aD.z; }',
    '  if (ty > 0.5 && ty < 1.5) { if (aF > 0.5 && aF < 1.5) { on = 1.0; f.x = -f.x; } }',   // hangs over the sidewalk: both sides
    // an awning: the slope from the wall down to the front, the strip that hangs from its edge, the sides closed
    '  if (ty > 1.5) { float v = floor(ty - 1.0) * 0.01, sl = length(vec2(aD.y - v, aD.z)); bool txt = fract(ty) < 0.4; on = 0.0; if (aF < 0.5) { q.y = position.y * v; f = vec2(q.x, (position.y - 0.5) * v); half2 = vec2(W2, v * 0.5); on = txt ? 0.0 : 1.0; } else if (aF < 1.5) q *= 0.0; else if (aF < 3.5) q.y = position.y * mix(aD.y, v, position.z); else { q.y = mix(aD.y, v, position.z) - (aF > 4.5 ? 0.015 : 0.0); n = normalize(vec3(0.0, aD.z, aD.y - v)) * (aF > 4.5 ? -1.0 : 1.0); f = vec2(q.x, (0.5 - position.z) * sl); half2 = vec2(W2, sl * 0.5); on = txt && aF < 4.5 ? 1.0 : 0.0; } }',
    '  float s = sin(aP.w), c = cos(aP.w); gP = vec3(q.x * c + q.z * s, q.y, q.z * c - q.x * s) + (aP.xyz - uOrg); gNo = vec3(n.x * c + n.z * s, n.y, n.z * c - n.x * s);',
    '  vP = f; vF = half2; vU = aU; vC = aC; vK = aK; vH = vec4(on, ty, aF, aD.z); }'].join('\n');
  var FRAG = function () {   // (after the light's own lines, which bring uHr)
    return [S.HOURS, 'uniform mediump sampler2DArray tSigns; varying vec2 vP; varying vec2 vF; flat varying vec4 vU; flat varying vec4 vC; flat varying vec4 vK; flat varying vec4 vH; vec3 gEm; float gRo; float gMe;',
      'vec3 col(float c){ vec3 v = vec3(mod(c, 256.0), mod(floor(c / 256.0), 256.0), floor(c / 65536.0)) / 255.0; return v * v; }',
      'float inkAt(vec2 p, vec2 dx, vec2 dy, vec2 dd, float lay){ p = clamp(p, vec2(0.004, 0.02), vec2(0.996, 0.98)); return (textureGrad(tSigns, vec3(vU.x + p.x * dd.x, vU.y + (1.0 - p.y) * dd.y, lay), dx * vec2(dd.x, -dd.y), dy * vec2(dd.x, -dd.y)).r - 0.5) * 18.0; }',
      // vU.w: style + 8 x (0 a line, 1 a line hung upright, 2 a square, 3 a picture) + 32 with a small line
      'void face(inout vec3 dif){ float ly = vU.z, st = mod(vU.w, 8.0), kd = mod(floor(vU.w / 8.0), 4.0), pt; bool small = vU.w > 31.5, awn = vH.y > 1.5; vec3 cG = col(vK.x), cI = col(vK.y), c2 = col(vK.z); float open = shopHours(uHr.x, vC.z, vC.w), lamp = uHr.y * mix(0.07, 1.0, open), w = max(length(fwidth(vP)) * 0.7, 1e-4);',
      '  vec2 dd = kd < 1.5 ? vec2(0.25, 0.03125) : kd < 2.5 ? vec2(0.125, 0.0625) : vec2(0.0625), p = kd > 0.5 && kd < 1.5 ? vec2(-vP.y / vC.x, vP.x / vC.y) + 0.5 : vP / vC.xy + 0.5; pt = vC.y / (kd > 1.5 ? 128.0 : 64.0); vec2 dx = dFdx(p), dy = dFdy(p); bool in1 = vH.x > 0.5 && p.x > 0.0 && p.x < 1.0 && p.y > 0.0 && p.y < 1.0;',
      '  float d = inkAt(p, dx, dy, dd, ly) * pt; if (!in1) d = -1.0; float ink = clamp(d / w + 0.5, 0.0, 1.0), far1 = smoothstep(0.035, 0.10, w); ink = mix(ink, in1 && ly > -0.5 ? 0.28 * step(abs(p.y - 0.55), 0.32) : 0.0, far1); if (ly < -0.5) { ink = 0.0; d = -1.0; }',
      '  vec3 ci = small && p.y < 0.29 ? c2 : cI, gr = cG; vec2 e = vF - abs(vP); float edge = min(e.x, e.y), rim = clamp((0.035 - edge) / w + 0.5, 0.0, 1.0) * (1.0 - far1); gEm = vec3(0.0); gRo = 0.55; gMe = 0.0;',
      '  if (awn) { if (vH.z < 0.5 && vH.x < 0.5) gr = mix(gr, c2, clamp((0.03 - abs(vP.y + vF.y - 0.05)) / w + 0.5, 0.0, 1.0) * 0.9); if (vK.w > 0.5) { float s = step(0.5, fract(vP.x / 0.6)); gr = vH.z > 1.5 && vH.z < 3.5 ? gr : mix(gr, vec3(0.62, 0.60, 0.55), s * (1.0 - smoothstep(0.1, 0.4, w))); } float rib = vH.z > 3.5 || vH.z < 0.5 ? smoothstep(0.02, 0.0, abs(fract(vP.x / 1.2 + 0.5) - 0.5) * 1.2) : 0.0; dif = mix(gr * (0.94 - 0.10 * rib), ci, ink); gRo = 0.75; float lit = st == 1.0 ? 1.0 : 0.16; gEm = dif * lit * 0.75 * lamp; if (vH.z > 4.5) { dif *= 0.55; gEm += vec3(1.0, 0.85, 0.6) * 0.07 * lamp; } return; }',
      '  if (vH.x < 0.5) { dif = st == 1.0 ? vec3(0.42) : cG * 0.6 + 0.01; gRo = 0.5; return; }',
      '  if (st == 1.0) { dif = mix(gr, ci, ink); gEm = dif * (0.10 + 1.6 * lamp) * (1.0 - rim); dif = mix(dif, vec3(0.40), rim); gRo = 0.28; }',
      '  else if (st == 4.0) { float tb = exp(-pow((d - 0.010) / max(0.0085, w * 0.5), 2.0)), gl = in1 ? exp(min(d, 0.0) / 0.07) : 0.0, on = mix(0.2, 1.0, open) * (0.30 + 0.70 * uHr.y), ed = exp(-pow((edge - 0.05) / max(0.0085, w * 0.5), 2.0)) * (1.0 - far1); dif = mix(cG * 0.4 + 0.004, ci * 0.5, ink * 0.6); gEm = ((ci * 2.6 + 0.25) * mix(tb, ink * 1.6, far1) + ci * gl * 0.3 + (c2 * 2.0 + 0.1) * ed) * on; gRo = 0.35; }',
      '  else if (st == 2.0) { dif = mix(gr, ci, ink); gEm = ci * ink * (0.06 + 1.8 * lamp) + ci * (in1 ? exp(min(d, 0.0) / 0.1) : 0.0) * 0.2 * lamp; }',
      '  else if (st == 5.0) { dif = mix(gr * 0.8, vec3(0.80, 0.56, 0.20), max(ink, rim * 0.8)); gMe = max(ink, rim * 0.8) * 0.8; gRo = 0.28; gEm = dif * 0.32 * lamp; }',
      '  else { dif = mix(gr, ci, max(ink, clamp((0.012 - abs(edge - 0.045)) / w + 0.5, 0.0, 1.0) * (1.0 - far1) * 0.9)); gEm = dif * 0.5 * lamp; } }'].join('\n');
  };
  var mesh = null, org = { value: new T.Vector3() }, ibuf = null, attrs = [], cap = 0, shown = 0, last = new T.Vector3(1e9, 0, 0), stale = true;
  function build(n) {
    var g = new T.InstancedBufferGeometry(), v = [], no = [], fa = [], ix = [], q = [['z', 1, 0], ['z', -1, 1], ['x', -1, 2], ['x', 1, 3], ['y', 1, 4], ['y', -1, 5]];
    q.forEach(function (f) { var s = f[1], b = v.length / 3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { var a = c[0] * s; if (f[0] === 'z') v.push(a / 2, c[1] / 2 + 0.5, s / 2 + 0.5); else if (f[0] === 'x') v.push(s / 2, c[1] / 2 + 0.5, -a / 2 + 0.5); else v.push(c[0] / 2, s / 2 + 0.5, -c[1] * s / 2 + 0.5); no.push(f[0] === 'x' ? s : 0, f[0] === 'y' ? s : 0, f[0] === 'z' ? s : 0); fa.push(f[2]); }); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); });
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(no, 3)); g.setAttribute('aF', new T.Float32BufferAttribute(fa, 1)); g.setIndex(ix); cap = n; ibuf = new T.InstancedInterleavedBuffer(new Float32Array(n * N), N); ibuf.setUsage(T.DynamicDrawUsage); ['aP', 'aD', 'aU', 'aC', 'aK'].forEach(function (k, i) { g.setAttribute(k, new T.InterleavedBufferAttribute(ibuf, 4, i * 4)); }); g.instanceCount = 0; return g;
  }
  function vtx(s) { return VERT + '\n' + s.replace('#include <beginnormal_vertex>', 'board(); vec3 objectNormal = gNo;').replace('#include <begin_vertex>', s.indexOf('beginnormal_vertex') < 0 ? 'board(); vec3 transformed = gP;' : 'vec3 transformed = gP;'); }
  function start() {
    var m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.name = 'shop-signs'; m.customProgramCacheKey = function () { return 'gb-shop-signs'; };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uOrg = org; sh.uniforms.uHr = RP.Night.U.uHr; sh.uniforms.tSigns = S.U.tSigns; sh.vertexShader = vtx(sh.vertexShader);
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', FRAG() + '\nvoid main() {').replace('#include <map_fragment>', 'face(diffuseColor.rgb);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMe;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gEm;');
    };
    mesh = O.mesh = new T.Mesh(build(2600), m); mesh.frustumCulled = false; mesh.receiveShadow = RP.R.q.shadow > 0; mesh.name = 'shop signs';
    if (RP.R.q.shadow > 0) { var d = new T.MeshDepthMaterial(); d.name = 'shop-signs-depth'; d.customProgramCacheKey = function () { return 'gb-shop-signs-depth'; }; d.onBeforeCompile = function (sh) { sh.uniforms.uOrg = org; sh.vertexShader = vtx(sh.vertexShader); }; mesh.castShadow = true; mesh.customDepthMaterial = d; }
    RP.R.scene.add(mesh);
  }
  function gather(e) {   // the signs of the tiles round about, into the one list
    var R = { low: 90, medium: 170, high: 260 }[RP.R.qname] || 170, k, A = ibuf.array, n = 0, C = RP.City.tiles || {}; org.value.set(Math.round(e.x), 0, Math.round(e.z)); mesh.position.copy(org.value); mesh.updateMatrixWorld();
    for (k in sets) { var t = sets[k], a = t.signs, i; if (!a || Math.abs(t.x - e.x) > 128 + R || Math.abs(t.z - e.z) > 128 + R) continue; for (i = 0; i < a.length; i += N) { var dx = a[i] - e.x, dz = a[i + 2] - e.z, r = a[i + 5] * a[i + 4] < 0.7 ? R * 0.55 : R; if (dx * dx + dz * dz > r * r || n >= cap) continue; A.set(a.subarray(i, i + N), n * N); n++; } }
    if (!gmesh && RP.Landmarks && RP.Landmarks.mat) glazing();   // (its material is made after this file has started)
    if (gmesh) { var G = gbuf.array, gn = 0, some = function (a2) { for (var i = 0; i < a2.length && gn < PANES; i += GN) if (Math.hypot(a2[i] - e.x, a2[i + 2] - e.z) < R * 1.2) { for (var j = 0; j < GN; j++) G[gn * GN + j] = a2[i + j]; gn++; } }; for (k in sets) if (sets[k].signs && sets[k].g) some(sets[k].g); for (k in behind) some(behind[k]); gmesh.position.copy(org.value); gmesh.updateMatrixWorld(); gmesh.geometry.instanceCount = gn; gmesh.visible = gn > 0; gbuf.needsUpdate = true; gbuf.clearUpdateRanges && gbuf.clearUpdateRanges(); gbuf.addUpdateRange && gbuf.addUpdateRange(0, gn * GN); O.panes = gn; }
    shown = O.shown = n; mesh.geometry.instanceCount = n; ibuf.needsUpdate = true; ibuf.clearUpdateRanges && ibuf.clearUpdateRanges(); ibuf.addUpdateRange && ibuf.addUpdateRange(0, n * N); mesh.visible = n > 0;
  }

  // ------------------------------------------------------------------ what each shop gets
  // how likely: awning, a sign over the sidewalk, and the things: [model, how likely, width, depth, 1: fills the front]
  var WANT = {
    deli: [0.55, 0.15, [['sflow', 0.5, 1.6, 0.75], ['sfruit', 0.3, 1.6, 0.9], ['sice', 0.25, 1.2, 0.8], ['bike', 0.25, 1.9, 0.6]]], pizza: [0.35, 0.4, [['seasel2', 0.35, 0.8, 0.5], ['bike', 0.5, 1.9, 0.6], ['stable0', 0.2, 1.7, 1.1]]], cafe: [0.35, 0.4, [['stable0', 0.55, 1.7, 1.1, 1], ['seasel0', 0.5, 0.8, 0.5]]], diner: [0.2, 0.4, [['seasel2', 0.3, 0.8, 0.5]]], bakery: [0.45, 0.35, [['seasel0', 0.35, 0.8, 0.5], ['stable0', 0.25, 1.7, 1.1]]],
    bar: [0.15, 0.7, [['seasel1', 0.5, 0.8, 0.5]]], rest: [0.42, 0.35, [['stable1', 0.4, 1.7, 1.1, 1], ['shedge', 0.4, 1.3, 0.5], ['seasel2', 0.3, 0.8, 0.5]]], chinese: [0.1, 0.25, [['seasel2', 0.15, 0.8, 0.5], ['bike', 0.4, 1.9, 0.6]]], korean: [0.08, 0.4, [['seasel2', 0.25, 0.8, 0.5]]], sushi: [0.3, 0.45, [['shedge', 0.35, 1.3, 0.5], ['seasel2', 0.3, 0.8, 0.5]]], fast: [0.2, 0.25, [['bike', 0.4, 1.9, 0.6], ['seasel2', 0.2, 0.8, 0.5]]], roast: [0.1, 0.2, [['bike', 0.2, 1.9, 0.6]]],
    produce: [0.85, 0, [['sfruit', 1, 1.65, 0.95, 1]]], fish: [0.6, 0, [['sfish', 1, 1.75, 0.95, 1]]], butcher: [0.35, 0.3, []], sweets: [0.35, 0.4, [['seasel0', 0.3, 0.8, 0.5]]], juice: [0.2, 0.35, [['seasel0', 0.5, 0.8, 0.5]]], super: [0.15, 0, [['sflow', 0.6, 1.6, 0.75], ['sfruit', 0.45, 1.65, 0.95], ['sboxes1', 0.2, 1.5, 0.6]]], gourmet: [0.5, 0.3, [['sflow', 0.4, 1.6, 0.75], ['sfruit', 0.3, 1.65, 0.95]]], pharmacy: [0.05, 0.3, []],
    nails: [0.15, 0.4, []], hair: [0.15, 0.35, [['spole', 0.2, 0.4, 0.3]]], barber: [0.25, 0.35, [['spole', 0.95, 0.4, 0.3], ['seasel0', 0.15, 0.8, 0.5]]], laundry: [0.35, 0.2, []], cleaner: [0.4, 0.2, []], tailor: [0.4, 0.4, []], florist: [0.45, 0.3, [['sflow', 1, 1.6, 0.75, 1], ['splants', 1, 1.9, 0.7]]], hardware: [0.35, 0.3, [['sbrooms', 0.7, 1.4, 0.7]]], liquor: [0.15, 0.4, []], phone: [0.1, 0.25, []],
    clothes: [0.12, 0.2, [['srack0', 0.25, 1.7, 0.8]]], shoes: [0.12, 0.3, []], jewelry: [0.12, 0.3, []], optician: [0.2, 0.55, []], books: [0.35, 0.35, [['sbooks', 0.75, 1.6, 0.65, 1]]], toys: [0.3, 0.3, []], souvenir: [0.4, 0.25, [['srack2', 0.85, 1.7, 0.8], ['scards', 0.8, 0.8, 0.8], ['scases', 0.35, 1.8, 0.6]]], electronics: [0.1, 0.2, []], furniture: [0.1, 0.15, []], fabric: [0.15, 0.3, [['sbolts', 0.75, 1.6, 0.7, 1]]], wholesale: [0.25, 0.15, [['sboxes0', 0.45, 1.5, 0.6], ['srack0', 0.25, 1.7, 0.8]]],
    supply: [0.15, 0.2, [['sboxes1', 0.4, 1.5, 0.6]]], tattoo: [0.1, 0.6, [['seasel1', 0.15, 0.8, 0.5]]], smoke: [0.3, 0.3, []], pets: [0.3, 0.35, []], leather: [0.4, 0.3, [['srack1', 0.85, 1.7, 0.8, 1], ['scases', 0.3, 1.8, 0.6]]], music: [0.1, 0.4, []], antiques: [0.25, 0.3, []], dollar: [0.35, 0.1, [['sboxes1', 0.5, 1.5, 0.6], ['sbrooms', 0.4, 1.4, 0.7], ['scases', 0.4, 1.8, 0.6]]], herbs: [0.25, 0.2, [['sboxes0', 0.7, 1.5, 0.6]]], vintage: [0.2, 0.35, [['srack0', 0.7, 1.7, 0.8]]], theatre: [0, 0.2, [['sropes', 0.8, 2.2, 3.1]]], hotel: [0, 0.3, [['shedge', 0.6, 1.3, 0.5]]], cosmetics: [0, 0.2, []], lighting: [0.1, 0.3, []], garage: [0, 0.75, []], sports: [0.1, 0.3, []], gym: [0, 0.3, []], clinic: [0.1, 0.2, []], school: [0.1, 0, []]
  };
  var CANVAS = [[20, 60, 38], [110, 22, 26], [24, 34, 70], [28, 28, 30], [96, 74, 44], [70, 20, 34], [44, 66, 62], [150, 140, 120]], CHINA = { ct: 1 }, CHEAP = { can: 1, ct: 1, les: 1, har: 1, bow: 1, garment: 1, '34': 1, whole: 1 };
  // what Canal Street sells on the sidewalk, in front of nearly anything
  var CANAL = [['sstall0', 0.5, 1.3, 0.95], ['sstall2', 0.5, 1.3, 0.95], ['sstall1', 0.6, 1.3, 0.95], ['scases', 0.3, 1.8, 0.6], ['srack2', 0.3, 1.7, 0.8]], STALLS = { souvenir: 1, electronics: 1, phone: 1, jewelry: 1, leather: 1, clothes: 1, shoes: 1, wholesale: 1, dollar: 1, cosmetics: 1, supply: 1, smoke: 1, sweets: 1, books: 1, toys: 1, optician: 1, hardware: 1, lighting: 1, furniture: 1 }, NIGHT = { tsq: 1, hk: 1 }, LIT = { bar: 1, diner: 1, pizza: 1, rest: 1, smoke: 1, theatre: 1, hotel: 1, deli: 1, fast: 1, garage: 1 };
  var hand = null;   // signs by kind, taken from the shops that have them: hand[kind][area] = [[sign, colours ...]]
  function pool() {
    var h = S.head(), n = {}; hand = {}; S.every(function (f, s) { if (!s.k || s.s < 0 || s.K.name === 'empty') return; var a = f.a.map(function (i) { return i ? h.areas[i - 1] : ''; }), k = s.K.name; [a[0], '*'].forEach(function (z) { var id = k + z + s.s; if (n[id]) return; n[id] = 1; hand[k] = hand[k] || {}; (hand[k][z] = hand[k][z] || []).push(s); }); });
    TALL = h.tall.map(function (t, i) { return { i: i, kinds: String(t[0]).split(','), areas: String(t[1]).split(','), style: S.STYLE[t[2]], c: t[3].map(S.hex), w: t[4] }; });
  }
  function upstairs(kind, area, d) {   // a sign for a trade one flight up
    var h = S.head(), l = h.own && h.own[area] && h.own[area][kind] || h.ups[kind]; if (!l || !l.length) {   // (names in Hangul only in Koreatown)
      l = hand[kind] && (hand[kind][area] || hand[kind]['*']); return l ? l[Math.floor(d * l.length)] : null; }
    var id = l[Math.floor(d * l.length)], g = h.signs[id], c = g[2].map(S.hex); return { s: id, style: S.STYLE[g[1]], small: g[4], ground: c[0], ink: c[1], second: c[2] || c[1], hours: kind === 'karaoke' ? [14, 28] : [9, 20] };
  }
  var WORDS = { tsq: 0.5, hk: 0.3, j47: 0.55, '34': 0.35, garment: 0.15, whole: 0.3, stm: 0 };
  var TALL = null, ALIAS = { cafe: 'coffee', deli: 'bodega', shoes: 'shoes', super: 'supermarket', roast: 'roastmeat', rest: 'italian', gourmet: 'steak' };
  function pk(c) { return c[0] + c[1] * 256 + c[2] * 65536; }

  var EAT = /^(rest|cafe|bar|pizza|diner|chinese|korean|sushi|fast|indian|bakery|roast|juice|deli)$/;
  // which shops of a front have tables on the sidewalk by the City's licences (RP.Dining.walk): the points are some metres off, so each goes to the nearest place to eat
  function seats(t, f, X0, Z0) {
    var o = {}, i, j; if (!t.walk) { t.walk = []; for (i = -1; i < 2; i++) for (j = -1; j < 2; j++) RP.Dining.walk({ x0: t.x0 + i * 256, z0: t.z0 + j * 256 }).forEach(function (p) { if (p.x > t.x0 - 12 && p.x < t.x0 + 268 && p.z > t.z0 - 12 && p.z < t.z0 + 268) t.walk.push(p); }); }
    t.walk.forEach(function (p) {
      var a = p.x - X0, b = p.z - Z0, u = a * f.dx + b * f.dz, n = a * f.nx + b * f.nz, best = 9, k = -1; if (n > 4 || n < -4 || u < -3 || u > f.L + 3) return;
      f.shops.forEach(function (s, m) { if (!s.k || !EAT.test(s.K.name)) return; var d = Math.max(0, s.at * f.cw - u, u - (s.at + s.c) * f.cw); if (d < best) { best = d; k = m; } }); if (k >= 0) o[k] = 1;
    }); return o;
  }
  var CORN = null, FLOWERS = [[59.5, 135.1, 0], [151.1, 166.2, 0], [177.3, 207.6, 0], [45.3, 89, 1], [112.9, 127.6, 1], [143.5, 182.6, 1], [184.8, 190.5, 1]];   // W 28th Street's florists have boards of their own (chelsea-street.js): [from x, to x, south side]; tools/shops/build.py has the same list
  function work(t, f, out) {   // one front: its signs into out.s, its things into out.th
    var n = f.shops.length, r = function (i) { return S.rnd(f.id * 53 + 977, i); }, X0 = t.x0 + 128 + f.x, Z0 = t.z0 + 128 + f.z, yaw = Math.atan2(f.nx, f.nz), area = f.areas[0], B = new Uint8Array(t.wallBuf), wf = f.wall * 32, iron = f.iron, sd = iron ? 0 : B[wf + 18], fh = iron ? 4 : B[wf + 20] * 0.02 + 2, C = RP.City, shed = !iron && f.H > 16 && f.L > 7 && !(B[wf + 19] & 128) && RP.Fronts.shed(t, f.b, sd), i, esc = false;
    for (i = f.wall; i < f.wall + f.n; i++) if (B[i * 32 + 23] & 32) esc = true;
    var walk = RP.Dining && RP.Dining.walk ? seats(t, f, X0, Z0) : null, up = f.gh + 0.5, china = CHINA[area] || f.areas[1] === 'ct', kt = area === 'kt', used = [], held = [], mk = area === 'stm' && X0 > 1243 && X0 < 1377, fifth = f.areas.indexOf('fifth') >= 0, mad = f.areas.indexOf('mad') >= 0;   // mk: St Mark's from Third to Second, where villagesmore.js hangs its own upright signs and puts out its own racks
      // held: where something stands along the front
    var gaps = iron && iron.gap || []; gaps.forEach(function (g) { held.push([(g[0] + g[1]) / 2, g[1] - g[0]]); });   // (the building's own entrance)
    if (iron) glass(f, X0, Z0, yaw, out, held); if (f.cellar) held.push([1.25, 1.7]);   // (V.cellar, villagehouse.js: steel doors in the sidewalk)
    function at(u, o) { return [X0 + f.dx * u + f.nx * o, Z0 + f.dz * u + f.nz * o]; }
    function sign(u, o, y, w, h, d, ty, cell, cols, hrs, turn, dice) { var p = at(u, o); out.s.push(p[0], y, p[1], yaw + (turn || 0), w, h, d, ty, cell[0], cell[1], cell[2], cell[3], cell[4], cell[5], hrs[0], hrs[1], pk(cols[0]), pk(cols[1]), pk(cols[2]), dice || 0); }
    function clear(u, d, w) { for (var a = -1; a <= 1; a++) for (var k = 0.7; k <= d + 0.01; k += 0.6) { var p = at(u + a * w, k), v = C.kind(p[0], p[1]); if (k < 1 && RP.Rooms && RP.Rooms.front(p[0], p[1]) || v !== 1 && v !== 6 && v !== 3 && !(v === 255 && k < 1) || k > 1.1 && C.height(p[0], p[1]) > 1) return false; } return true; }
    if (!CORN && RP.CORNERS) { CORN = []; for (var ck in RP.CORNERS) CORN = CORN.concat(RP.CORNERS[ck]); }
    var doors = (CORN || []).filter(function (c) { return Math.abs(c[0] - X0) + Math.abs(c[1] - Z0) < f.L + 60; }).map(function (c) { var x = c[0] - X0, z = c[1] - Z0; return Math.abs(x * f.nx + z * f.nz) < 1.5 ? x * f.dx + z * f.dz : 1e9; });
    function inside(u, w) { return doors.some(function (a) { return Math.abs(a - u) < w / 2 + 2; }); }
    var flower = Math.abs(Z0 - 1354) < 16 && Math.abs(f.nz) > 0.9 && FLOWERS.some(function (o) { var x = X0 + f.dx * f.L / 2; return x > o[0] && x < o[1] && Z0 > 1354 === !!o[2]; });
    function line(s, h) { return [(s.s % 4) * 0.25, (Math.floor(s.s / 4) % 32) / 32, Math.floor(s.s / 128), s.style + (s.small ? 32 : 0), h * 8, h]; }   // a shop's own name, h metres to a line
    function upright(id, sty, h, sheet, small) { return [(id % 4) * 0.25, (Math.floor(id / 4) % 32) / 32, sheet, sty + 8, h * 8, h]; }
    if (iron && iron.loft) board(f, sign, line);
    f.shops.forEach(function (s, k) {
      var K = s.K.name, w = WANT[K], u0 = s.at * f.cw, sw = s.c * f.cw, F0 = s.F.p, q = function (i) { return S.rnd(f.id * 53 + k * 19 + 5, i); }, cols = [s.ground, s.ink, s.second]; if (!s.k || K === 'door' || K === 'empty' || K === 'lobby') return;
      if (RP.Rooms && RP.Rooms.front && [0.25, 0.5, 0.75].some(function (m) { var c = at(u0 + sw * m, 0.4); return RP.Rooms.front(c[0], c[1]); })) return;   // (a room of the game's own stands here, with its own sign: js/rooms.js)
      var lost = gaps.reduce(function (m, g) { return Math.max(m, Math.min(u0 + sw, g[1]) - Math.max(u0, g[0])); }, 0); if (lost > sw * 0.5) return;
      if (inside(u0 + sw / 2, sw)) return;   // a shop you can walk into (js/rooms/corners.js) has a front, an awning and a sign of its own
      var pier = Math.min(F0[0], sw * 0.16), sy1 = f.gh - 0.18, sH = S.signH(f, s), sy0 = sy1 - sH, mid = u0 + sw / 2, sg = s.s >= 0 ? S.head().signs[s.s] : null, wide = sg ? sg[3] / 512 : 0;
      if (flower) { sg = null; w = [0, 0, (w || [0, 0, []])[2]]; }
      if (shed) {   // the name again on the scaffold's front
        if (sg && sw > 3 && q(1) < 0.8) { var hh = Math.min(0.72, sw * 0.8 / (8 * wide + 0.6)); sign(mid, 2.75, 3.27, hh * 8 * wide + 0.35, hh * 1.05, 0.03, 0, line(s, hh * 0.92), cols, s.hours); } return;
      }
      if (K === 'hotel' && sw > 3.4 && !iron && f.H > 14 && q(34) < 0.7) { var hd = Math.max(u0 + 1.6, Math.min(u0 + sw - 1.6, u0 + pier + 0.55 + s.door * Math.max(0, sw - 2 * pier - 1.1))); if (clear(hd, 2.8, 1.5)) { var hp = at(hd, 0); out.th.push({ m: 'ssteel', x: hp[0], y: f.tall ? 3.5 : Math.max(2.85, sy0 - 0.04), z: hp[1], s: 1 }); } }   // a hotel's steel marquee over its doors
      if (!w) { if (!iron) return; w = [0, 0, []]; }   // (nothing to put out; but between iron columns the name hangs here)
      var pa = w[0], awn = false; if (sg && sg[1] === 'a') pa = 0.95; if (fifth) pa = Math.max(pa, 0.3); if (mad) pa = Math.max(pa, 0.8); if (area === 'li' && EAT.test(K)) pa = Math.max(pa, 0.85); if (K === 'deli' && (area === 'les' || area === 'eastv' || area === 'har')) pa = 0.85; if (china) pa *= 0.5; if (f.tall || f.house && f.H > 130) pa = 0;   // (Times Square's great stores, and the foot of a glass tower: letters on the glass's own band, no canvas
     
      var office = iron && !iron.loft && !iron.meat && (iron.gap || f.H > 32 || area === 'can') && !/^(soho|nolita|trib|vil|les|li)$/.test(area);   // the foot of an office block, or Canal Street, where nobody spares the old iron: every shop has a lit board in its own colours, as wide as it is
      if (office && sg && s.k > 2) { var oh = Math.min(0.66, (sw - 0.9) / (8 * wide + 0.6)), own = s.style === 7 ? 0 : 1; if (oh > 0.14) sign(mid, 0.03, f.gh - 0.98, own && !s.posh ? sw - 0.5 : oh * 8 * wide + 0.6, 0.84, 0.32, 0, line(s, oh), cols, s.hours); }
      if (iron) { pa *= iron.meat ? 0 : 0.3; if (!iron.loft && !office && sg && s.k > 2) { var ih = Math.min(0.36, (sw - 0.7) / (8 * wide + 0.4)); if (ih > 0.12) sign(mid, 0.03, f.gh - 0.70, ih * 8 * wide + 0.4, 0.40, 0.30, 0, line(s, ih), ironCols(iron.c), s.hours); } }   // its name on a plate before the iron beam (which stands out up to 0.25 m)
      // SoHo's banners, and those of Fifth and Madison: cloth between two poles, over the sidewalk, the name running down it
      if ((iron || fifth || mad && q(16) < 0.6) && !(f.house && f.H > 130) && !esc && sg && wide < 0.9 && f.H > 12 && /clothes|boutique|shoes|gallery|furniture|cosmetics|leather|optician/.test(K) && q(14) < (iron ? 0.85 : 0.5)) {
        var fu = u0 + (q(15) < 0.5 ? 0.35 : sw - 0.35), fh2 = Math.min(0.5, 3.2 / (8 * wide + 0.5)), fl = fh2 * (8 * wide + 0.5), fy = f.gh + 0.45, pole = [[46, 47, 47], [46, 47, 47], [46, 47, 47]], bare = [0, 0, -1, 0, 1, 1];
        if (fh2 > 0.2 && Math.abs(fu - f.L / 2) > 2.3 && used.every(function (e) { return Math.abs(e - fu) > 3; }) && clear(fu, 1.3, 0.2)) { used.push(fu); sign(fu, 0.62, fy, 0.72, fl, 0.03, 1, upright(s.s, s.style === 7 ? 0 : s.style & 7, fh2, Math.floor(s.s / 128)), plainInk(cols), s.hours, PI / 2); [fy - 0.03, fy + fl].forEach(function (y) { sign(fu, 0.52, y, 1.04, 0.035, 0.035, 1, bare, pole, s.hours, PI / 2); }); }
      }
      // ---- an awning. With its name on the slope it hangs where the board was; a dear shop has plain canvas over the glass and keeps its letters
      if (q(2) < pa && sw > 2 && lost < 0.3 && f.gh > 3 && clear(mid, 1.3, sw * 0.4)) {
        var plain = (s.posh || s.mode === 2 && q(3) < 0.6) && !(mad && sg && sy0 < 2.85) || !sg, top = plain ? sy0 + 0.04 : sy1 + 0.04, drop = plain ? 0.85 : Math.max(sH + 0.28, 1.0), v = 0.22, dep = plain ? 0.75 + q(4) * 0.45 : 0.85 + q(4) * q(4) * 0.95; if (top - drop < 2.25) drop = top - 2.25;
        if (drop > 0.6) {
          awn = true; var cv = plain ? s.front && q(5) < 0.6 ? s.front : CANVAS[Math.floor(q(6) * 8)] : s.ground, sl = Math.sqrt((drop - v) * (drop - v) + dep * dep), aw = sw - (plain ? 2 * pier : 0.12), lh = plain || !sg ? 0.2 : Math.min(sl * 0.78, aw * 0.92 / (8 * wide)), inkV = plain && sg, light = (cv[0] + cv[1] + cv[2]) / 3 > 120;
          var cell = sg ? line(s, inkV ? Math.min(0.17, aw * 0.8 / (8 * wide)) : lh) : [0, 0, -1, 0, 1, 1]; cell[3] = cell[3] - s.style + (plain ? 0 : sg[1] === 'a' || s.style === 1 ? 1 : 0); if (plain) cell[3] &= 31;
          sign(mid, 0.02, top - drop, aw, drop, dep, 1 + v * 100 + 0.02 + (plain ? 0.5 : 0), cell, plain ? [cv, light ? [30, 30, 30] : [235, 228, 210], cv] : cols, s.hours, 0, plain && !s.posh && q(7) < 0.35 ? 1 : 0);
        }
      }
      // ---- a sign over the sidewalk, at the shop's edge: its square sign, its trade's picture, or its name from the top down
      var pb = f.house && f.H > 130 ? 0 : area === 'j47' && K === 'jewelry' ? 0.9 : w[1] * (s.posh ? 0.5 : 1) * (NIGHT[area] && LIT[K] ? 1.7 : area === 'mid' ? 1.1 : 1), edge = q(8) < 0.5 ? u0 + 0.25 : u0 + sw - 0.25;
      if (sg && q(9) < pb && !(awn && !plain) && sw > 2.6 && used.every(function (e) { return Math.abs(e - edge) > 2.4; }) && clear(edge, 1.3, 0.2)) {
        var y0 = Math.max(2.65, sy0 - 0.1), vert = (K === 'bar' || K === 'hotel' || K === 'garage' || K === 'theatre' || K === 'diner' || NIGHT[area] && LIT[K] && q(10) < 0.6 || q(10) < 0.25) && wide < 0.62 && !esc && !mk && f.H > 9, sq = sg[5]; used.push(edge);
        if (vert) { var bh = Math.min(0.62, (f.H - up - 1) / (8 * wide + 0.4)); sign(edge, 0.12 + bh * 0.55, up, bh * 1.05, bh * (8 * wide + 0.5), 0.2, 1, upright(s.s, s.style === 7 ? 0 : s.style, bh, Math.floor(s.s / 128)), cols, s.hours, PI / 2); }
        else if (sq >= 0) sign(edge, 0.2 + 0.55, y0, 1.06, 0.6, 0.09, 1, [(sq % 8) * 0.125, 0.375 + Math.floor(sq / 8) * 0.0625, 5, (s.style === 7 ? 0 : s.style) + 16, 1.0, 0.5], cols, s.hours, PI / 2);
        else if (s.K.icon < 28) sign(edge, 0.2 + 0.36, y0, 0.68, 0.68, 0.09, 1, [(s.K.icon % 16) * 0.0625, 0.875 + Math.floor(s.K.icon / 16) * 0.0625, 5, (q(11) < 0.35 ? 4 : s.style === 1 ? 1 : 0) + 24, 0.52, 0.52], cols, s.hours, PI / 2);
      }
      if (K === 'chinese' && china && q(12) < 0.45 && !awn) [0.18, 0.82].forEach(function (e) { var p = at(u0 + sw * e, 0); out.th.push({ m: 'slantern', x: p[0], y: sy0 + 0.1, z: p[1] }); });
      if (area === 'meat' && !awn && f.H < 26 && q(13) < 0.75) { var c0 = Math.max(1, Math.floor(sw / 3)); for (i = 0; i < c0; i++) { var e = mid + (i - (c0 - 1) / 2) * 3; if (clear(e, 2.6, 1.3)) { var pp = at(e, 0); out.th.push({ m: 'ssteel', x: pp[0], y: Math.max(2.75, sy0 - 0.04), z: pp[1], s: 1 }); } } }
      // ---- what is put out in front, between the door and the shop's ends
      var cafe = walk && walk[k];
      var door = u0 + pier + 0.55 + s.door * Math.max(0, sw - 2 * pier - 1.1), zones = [[u0 + pier + 0.05, door - 0.65], [door + 0.65, u0 + sw - pier - 0.05]].sort(function (a, b) { return (b[1] - b[0]) - (a[1] - a[0]); });
      (cafe ? [[/cafe|bakery|pizza|juice|deli/.test(K) ? 'stable0' : 'stable1', 1, 1.7, 1.1, 1]].concat(w[2].filter(function (g) { return !/stable/.test(g[0]); })) : area === 'garment' && /^(fabric|wholesale|tailor)$/.test(K) ? [['srack' + Math.floor(q(18) * 3), 0.55, 1.7, 0.8]].concat(w[2]) : area === 'j47' && K === 'jewelry' ? [['seasel3', 0.4, 0.8, 0.5]] : area === 'can' && STALLS[K] ? w[2].concat(CANAL) : (mad || fifth) && s.posh && !w[2].length && q(17) < 0.4 ? [['shedge', 1, 1.3, 0.5]] : w[2]).forEach(function (g, gi) {
        var pr = g[1]; if (walk && /stable/.test(g[0]) && !cafe) pr = 0; if (K === 'clothes' && !CHEAP[area] && (s.posh || iron || q(33) > 0.3)) return; if (!s.posh && /rack|box|ice|fruit|flow|plants/.test(g[0])) pr *= 1.45; if (s.posh && /rack|box|ice|fruit/.test(g[0])) pr *= 0.2; if (g[0] === 'shedge' && (mad || fifth)) pr = 0.7; if (g[0] === 'stable1' && (area === 'li' || area === 'vil') && !walk) pr = 0.85; if (mk && g[0] !== 'bike' && !/easel/.test(g[0])) return; if (q(20 + gi) > pr) return;
        var got = false, ov = /stall/.test(g[0]) ? pier : cafe && /stable/.test(g[0]) ? pier + 0.35 : 0; zones.forEach(function (z, zi) {   // (a stall or a licensed table may stand in front of the piers too)
          while (z[1] - z[0] + ov >= g[2] && (g[4] || !got)) {
            var over = Math.max(0, g[2] - (z[1] - z[0])), u = z[0] + g[2] / 2 - (zi === 0 && z[0] < mid && z[1] < door ? over : 0); z[0] += g[2] + 0.06; if (held.some(function (e) { return Math.abs(e[0] - u) < (e[1] + g[2]) / 2; })) continue; if (!clear(u, g[3] + 1.0, g[2] / 2)) break; var p = at(u, 0.03), m = g[0], id = Math.floor(z[0] * 7) + zi * 3;
            if (m === 'sfruit') m += (id % 3); else if (m === 'sflow') m += (id % 2);
            if (m === 'bike') { var b = at(u, 0.42), c = [[0.02, 0.02, 0.02], [0.3, 0.02, 0.02], [0.02, 0.06, 0.2]][id % 3], bag = [[0.02, 0.02, 0.025], [0.03, 0.30, 0.28], [0.45, 0.10, 0.02], [0.02, 0.18, 0.05]][Math.floor(q(30) * 4)]; out.th.push({ m: 'bike', x: b[0], y: WALK, z: b[1], c: c, h: s.hours, b: [0.8, 0.2, 1] }, { m: 'sbag', x: b[0], y: WALK, z: b[1], c: bag, h: s.hours }); }
            else if (m === 'spole') out.th.push({ m: m, x: p[0], y: WALK + 0.1, z: p[1] });
            else if (m === 'shedge') { [z[0] - g[2] + 0.6].forEach(function (a) { var b2 = at(a, 0.28); out.th.push({ m: m, x: b2[0], y: WALK, z: b2[1], c: [[0.03, 0.03, 0.03], [0.05, 0.07, 0.05], [0.16, 0.09, 0.05]][Math.floor(q(31) * 3)], b: [0.55, 0.2, 0.8] }); }); }
            else if (/easel/.test(m)) { var b3 = at(u, 0.75); out.th.push({ m: m, x: b3[0], y: WALK, z: b3[1], h: s.hours, a: PI / 2 - 0.25 + 0.5 * q(32), b: [0.3, 0.25, 0.95] }); }
            else out.th.push({ m: m, x: p[0], y: WALK, z: p[1], h: s.hours, b: [g[2] / 2 - 0.1, g[3] / 2, 1, g[3] / 2] });
            got = true; held.push([u, g[2]]);
          }
        });
      });
    });
    // ---- the flower block: plants for sale along the fronts and again along the curb, with a path between, till five
    if (area === 'flo' && f.shops.some(function (s) { return s.k > 2; })) for (i = 0; i < Math.floor(f.L / 2.1); i++) {
      var fu = (i + 0.5) * f.L / Math.floor(f.L / 2.1), cd = 1, cp; for (; cd < 7; cd += 0.25) { cp = at(fu, cd); if (C.kind(cp[0], cp[1]) !== 1 && C.kind(cp[0], cp[1]) !== 3) break; }
      if (cd > 3.6 && cd < 7 && r(100 + i) < 0.7 && clear(fu, cd - 0.5, 0.9)) { cp = at(fu, cd - 0.45); out.th.push({ m: r(130 + i) < 0.7 ? 'splants' : 'sflow' + (i % 2), x: cp[0], y: WALK, z: cp[1], h: [5, 17], a: PI, b: [0.85, 0.32, 1, -0.38] }); }
      var on = f.shops.filter(function (s) { return fu >= s.at * f.cw && fu < (s.at + s.c) * f.cw; })[0], dr = on ? on.at * f.cw + 0.55 + on.door * Math.max(0, on.c * f.cw - 1.1) : fu;
      if (on && !/^(door|lobby|hotel|garage)$/.test(on.K.name) && Math.abs(dr - fu) > 1.5 && r(160 + i) < 0.75 && !held.some(function (e) { return Math.abs(e[0] - fu) < (e[1] + 1.9) / 2; }) && clear(fu, 1.6, 0.9)) { cp = at(fu, 0.05); held.push([fu, 1.9]); out.th.push({ m: r(190 + i) < 0.6 ? 'splants' : 'sflow' + (i % 2), x: cp[0], y: WALK, z: cp[1], h: [5, 17], b: [0.85, 0.32, 1, 0.38] }); }
    }
    if (shed) return;
    // ---- Koreatown: a flight down to a cellar restaurant, its board (the karaoke rooms' names say which floor they are on) on the rail; and beside each way up a little board for every floor
    if (kt && !iron) {
      var cw2 = 0, KU = ['karaoke', 'korean', 'spa', 'hair', 'clinic']; if (f.L > 6 && r(300) < 0.75) for (i = 0; i < 9 && !cw2; i++) {
        var su = 1.5 + (f.L - 3) * r(301 + i); if (held.some(function (e) { return Math.abs(e[0] - su) < (e[1] + 2.6) / 2; }) || !clear(su, 2.4, 1.2) || doors.some(function (a) { return Math.abs(a - su) < 4; }) || f.shops.some(function (s) { var dr = s.at * f.cw + 0.55 + s.door * Math.max(0, s.c * f.cw - 1.1); return /^(door|lobby|hotel|garage)$/.test(s.K.name) ? Math.abs((s.at + s.c / 2) * f.cw - su) < s.c * f.cw / 2 + 1.3 : s.K.name !== 'none' && Math.abs(dr - su) < 2.35; })) continue;
        cw2 = 1; held.push([su, 2.6]); var sp = at(su, 0.03), k3 = upstairs('korean', area, r(311)); out.th.push({ m: 'sstairs', x: sp[0], y: WALK, z: sp[1], b: [1.25, 0.55, 1.1, 0.5] });
        if (k3) { var w5 = S.head().signs[k3.s][3] / 512, h5 = Math.min(0.32, 1.9 / (8 * w5 + 0.5)); sign(su, 1.07, WALK + 0.45, h5 * 8 * w5 + 0.2, h5 * 1.25, 0.05, 0, line(k3, h5), [k3.ground, k3.ink, k3.second], [11, 28]); }
      }
      f.shops.forEach(function (s, k) {
        if (!/^(door|lobby)$/.test(s.K.name) || f.H - f.gh < 7) return; var fk = Math.floor((f.H - f.gh - 0.6) / 3.5), uu = s.at * f.cw + s.c * f.cw - 0.32; for (var j = 0; j < Math.min(fk, 4); j++) { var k4 = upstairs(KU[Math.floor(r(320 + k * 7 + j) * 5)], area, r(350 + k * 7 + j)); if (!k4) continue; var w6 = S.head().signs[k4.s][3] / 512, h6 = Math.min(0.13, 0.56 / (8 * w6 + 0.3)); sign(uu, 0.02, 1.45 + j * 0.23, 0.6, 0.21, 0.03, 0, line(k4, h6), [k4.ground, k4.ink, k4.second], [9, 28]); }
      });
    }
    // ---- the floors above: trades one flight up, and in Koreatown and Chinatown signs up the whole front
    var fl = Math.max(0, Math.floor((f.H - f.gh - 0.6) / fh)), kc = kt ? Math.max(1, Math.round(f.L / 7)) : 1, list = f.ups.map(function (k) { return S.head().kinds[k]; }), m; if (kt) for (i = list.length; i < Math.min(fl, 4); i++) if (r(40 + i) < 0.85) list.push(['korean', 'hair', 'karaoke', 'spa', 'korean', 'clinic'][Math.floor(r(50 + i) * 6)]);
    for (i = 0; i < list.length && i < fl; i++) {
      var s2 = upstairs(list[i], area, r(60 + i)); if (!s2) continue; var w2 = S.head().signs[s2.s][3] / 512, mw = Math.min(f.L * (esc ? 0.34 : 0.62), 7), h2 = Math.min(kt ? 0.72 : 0.56, mw / (8 * w2 + 0.6)), ww = h2 * 8 * w2 + 0.4; if (h2 < 0.2) continue;
      sign(esc ? (r(70 + i) < 0.5 ? ww / 2 + 0.3 : f.L - ww / 2 - 0.3) : f.L / 2, 0.02, f.gh + i * fh + 0.02, ww, h2 * 1.12, 0.34, 0, line(s2, h2), [s2.ground, s2.ink, s2.second], s2.hours);
    }
    // (Koreatown's wide houses: a trade behind every few windows, floor over floor, each with its board)
    if (kc > 1) for (var kf = 0; kf < Math.min(fl, 4); kf++) for (i = 0; i < kc; i++) {
      var kq = 200 + kf * 20 + i, kw = f.L / kc, ku = (i + 0.5) * kw, s3; if (Math.abs(ku - f.L / 2) < 4 && kf < list.length && !esc || r(kq) > 0.86 - kf * 0.13 || esc && Math.abs(ku - f.L / 2) < 2.5) continue;
      s3 = upstairs(['korean', 'hair', 'karaoke', 'spa', 'korean', 'clinic', 'nails', 'korean'][Math.floor(r(kq + 100) * 8)], area, r(kq + 200)); if (!s3) continue;
      var w3 = S.head().signs[s3.s][3] / 512, h4 = Math.min(0.66, (kw - 0.7) / (8 * w3 + 0.6)); if (h4 > 0.2) sign(ku, 0.02, f.gh + kf * fh + 0.02, h4 * 8 * w3 + 0.4, h4 * 1.12, 0.3, 0, line(s3, h4), [s3.ground, s3.ink, s3.second], s3.hours);
    }
    var word = !china && !f.tall && !(f.house && f.H > 130) && WORDS[area];   // elsewhere in the loud streets one word, a trade that is really there: BAR, PIZZA, DIAMONDS (not over Times Square's great stores: there the screens begin right above them)
    if ((china || kt || area === 'can' || area === 'bow' || word) && f.L > 4 && fl > 1) {
      var tl = TALL.filter(function (t) { return t.areas.indexOf(china ? 'ct' : word ? '*' : area) >= 0; }); [0.32, f.L - 0.32].concat(kc > 2 ? Array.apply(null, { length: kc - 1 }).map(function (z, j) { return (j + 1) * f.L / kc; }) : []).forEach(function (u, side) {
        if (!tl.length || r(80 + side) > (word ? word : kt ? 0.6 : china ? 0.5 : 0.3) || used.some(function (e) { return Math.abs(e - u) < 1.6; }) || !clear(Math.max(0.4, Math.min(f.L - 0.4, u)), 1.3, 0.2)) return;
        var kn = f.shops.map(function (s) { return ALIAS[s.K.name] || s.K.name; }), own = tl.filter(function (t) { return t.kinds.some(function (k) { return kn.indexOf(k) >= 0; }); }), a = own.length ? own : tl; if (word && (!own.length || esc)) return; var t2 = a[Math.floor(r(82 + side) * a.length)], h3 = 0.62 + r(84 + side) * 0.3, len = t2.w / 512 * 8 + 0.35; h3 = Math.min(h3, (f.H - up - 0.8) / len); if (h3 < 0.35) return; m = Math.floor(r(86 + side) * 2) * fh * 0.5; if (up + m + len * h3 > f.H - 0.6) m = 0;
        sign(u, 0.14 + h3 * 0.56, up + m, h3 * 1.12, len * h3, 0.2, 1, upright(t2.i, t2.style, h3, 5), [t2.c[0], t2.c[1], t2.c[2] || t2.c[1]], [8, 26], PI / 2);
      });
    }
  }

  // ------------------------------------------------------------------ the glass between SoHo's iron columns: one pane a bay, with the shop's room and its goods behind it
  var PAINT = { cream: 'c9bfa9', white: 'cbc9c1', grey: '9c9d9b', blue: 'a3a9ac', tan: 'a89a80', dark: '4a4d4e', black: '2c2d2e', olive: '63675a', red: '5f3329', sand: 'b9ac92' }, GN = 16, PANES = 2600, gmesh = null, gbuf = null;
  // lettering thin and high up: ink too near the cloth's own shade gives way to near black or near white
  function plainInk(c) { var l = function (v) { return (v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) / 255; }, g = l(c[0]); return Math.abs(g - l(c[1])) > 0.45 ? c : [c[0], g > 0.5 ? [30, 29, 28] : [240, 234, 220], g > 0.5 ? [30, 29, 28] : [240, 234, 220]]; }
  function ironCols(c) { var v = parseInt(PAINT[c] || PAINT.cream, 16), k = /dark|black|olive|red/.test(c) ? [239, 233, 218] : [28, 29, 30]; return [[v >> 16, v >> 8 & 255, v & 255], k, k]; }   // the iron's own paint, dark letters on it, or light ones on dark
  var LOFT = { black: '1c1c1d', green: '1f3a2c', red: '6b231d', navy: '1b2740', wood: '5a3a22', cream: 'c9bfa9', teal: '1d4a4a', grey: '6f7374', white: 'cbc9c1' };
  // The old lofts' shops (chelsea-lofts.js, `loft`): each stands between two piers, with a board of its own over the glass. A shop of several bays has its name on each
  function board(f, sign, line) {
    var I = f.iron, bw = (f.L - 2 * I.e) / I.n; I.loft.forEach(function (v, i) {
      var u = I.e + (i + 0.5) * bw, s = shopAt(f, u), sg = s.s >= 0 ? S.head().signs[s.s] : null; if (v.k !== 'shop' || !sg || s.k < 3 || /^(door|lobby|garage)$/.test(s.K.name)) return;
      var wide = sg[3] / 512, h = Math.min(0.5, (bw - 1.4) / (8 * wide + 0.4)); if (h > 0.12) sign(u, 0.03, I.top - 0.84, Math.min(bw - 1.1, h * 8 * wide + 0.5), 0.56, 0.16, 0, line(s, h), boards(v.c), s.hours);
    });
  }
  function boards(c) { var v = parseInt(LOFT[c], 16), k = /cream|white/.test(c) ? [28, 29, 30] : [236, 230, 214]; return [[v >> 16, v >> 8 & 255, v & 255], k, k]; }
  function shopAt(f, u) { return f.shops.filter(function (q) { return u >= q.at * f.cw && u < (q.at + q.c) * f.cw; })[0] || f.shops[f.shops.length - 1]; }
  function glass(f, X0, Z0, yaw, out, held) {
    var I = f.iron, bw = (f.L - 2 * I.e) / I.n, w = bw * 0.84, i, c = parseInt(PAINT[I.c] || PAINT.cream, 16), y0 = 0.1 * f.gh, gh = 0.74 * f.gh, v; if (I.loft) { w = bw - 1.4; y0 = 0.5; gh = I.top - 1.4; }
    for (i = 0; i < I.n; i++) {
      var u = I.e + (i + 0.5) * bw, s = shopAt(f, u), k = s.K.name, plain = !s.k || k === 'door' || k === 'lobby' || k === 'garage', o = I.out || 0.015;   // (out: Midtown East's rows, mideast.js E.shopRow: their walls' outlines are rounded to 10 cm, and stood up to 2 cm before these panes)
      if (I.gap && I.gap.some(function (g) { return u > g[0] && u < g[1]; })) continue;
      if (I.loft) { v = I.loft[i]; if (v.k === 'gate') continue; held.push([v.k === 'door' ? u : u - (bw - 1) / 2 + 0.1 + (v.d + 0.5) * (bw - 1.2) / Math.max(2, Math.round((bw - 1) / 1.75)), 1.8]); if (v.k === 'door') continue; c = parseInt(LOFT[v.c], 16); o = 0.05; }
      else if ((i + I.d) % 3 === 1 || I.n < 3 && i === I.n - 1) held.push([u, 2.0]);   // (villagekit.js puts a door and an iron step there)
      out.g.push(X0 + f.dx * u + f.nx * o, y0, Z0 + f.dz * u + f.nz * o, yaw, w, gh, plain ? 0.5 : u - w / 2 - s.at * f.cw, Math.max(bw, plain ? 4 : s.c * f.cw), plain ? 32 + Math.floor(S.rnd(f.id, 71) * 4) : s.room, plain ? 0 : s.posh && s.K.disp === 23 ? 24 : s.K.disp, s.r, k === 'empty' ? 1 : 0, plain ? 7 : s.hours[0], plain ? 23 : s.hours[1], c, S.rnd(f.id * 7 + i, 72));
    }
  }
  // Goods in the windows of buildings that keep their own street floor (stone arches, great bays): nothing is built, a pane with a lit room and its display hangs just before
  // the glass that is there. One line a wall: [left end x, z, right end x, z (seen from the street), windows, blank at each end, share of a bay that is glass, foot, height,
  // how far before the wall, round head (its rise, 0 none), windows left out, trades from left to right,
  // and for a wall whose shops get a door and a board with their name: how high its street floor is (less than 0: only the board, it has doors of its own)]. The sizes are those of the building's own file.
  var OWN = [
    // the store on Fifth from 57th to 58th Street (midwest3.js, bergdorf): arches 5.4 m apart, doors in the middle and at both ends
    [568, -982.95, 568, -1042.35, 11, 0, 0.6, 0.45, 5.15, 0.17, 1.9, [0, 5, 10], 'boutique boutique shoes cosmetics boutique'],
    [527.7, -982.1, 566.9, -982.1, 7, 0, 0.58, 0.45, 5.25, 0.17, 1.9, [3], 'boutique shoes boutique'], [566.9, -1043.2, 527.7, -1043.2, 7, 0, 0.58, 0.45, 5.25, 0.17, 1.9, [3], 'boutique leather boutique'],
    // Rockefeller Center's two low houses on Fifth, with the gardens between them (midtown.js, rockShop)
    [566.6, -334.4, 566.6, -355, 4, 1, 0.773, 0.43, 4.5, 0.03, 0, [], 'leather clothes'], [566.6, -374.4, 566.6, -395, 4, 1, 0.773, 0.43, 4.5, 0.03, 0, [], 'toys sweets'],
    [507.2, -374.4, 566.6, -374.4, 13, 1, 0.773, 0.43, 4.5, 0.03, 0, [], 'books shoes clothes sweets toys'], [566.6, -355, 507.2, -355, 13, 1, 0.773, 0.43, 4.5, 0.03, 0, [], 'cosmetics boutique optician cafe books'],
    // the building with the bronze globe before it, across from the cathedral (midtown.js): its two wings on Fifth, their doors left alone, and its side to 50th Street
    [567.03, -413.91, 567, -434.83, 4, 1, 0.773, 0.43, 4.5, 0.05, 0, [1, 2], 'clothes jewelry'], [567.03, -453.3, 567, -474.2, 4, 1, 0.773, 0.43, 4.5, 0.05, 0, [1, 2], 'bank clothes'],
    [506.72, -413.81, 567.03, -413.91, 13, 1, 0.773, 0.43, 4.5, 0.05, 0, [], 'cafe jewelry leather clothes'],
    // the great stores across 14th Street from Union Square, under their own names (chelsea-more.js, chelsea-union.js)
    [837.4, 2472.4, 788.3, 2471.8, 7, 0, 0.94, 0.15, 4.5, 0.08, 0, [], 'shoes gourmet gourmet'], [941.3, 2471.8, 878.7, 2471.8, 18, 0, 0.96, 0.15, 4.4, 0.08, 0, [], 'clothes pharmacy electronics'],
    // the green and white house at 49th, the two old stores at 37th (midwest4.js, mideast-5th.js)
    [567.41, -294.72, 567.36, -315.98, 5, 0, 0.84, 0.4, 4, 0.05, 0, [], 'boutique jewelry cafe', 5.1],
    [567.97, 664.55, 567.77, 644.8, 3, 0, 0.76, 0.4, 3.9, 0.12, 0, [], 'cosmetics clothes shoes', 4.95],
    [596.98, 643.83, 597.02, 680.72, 6, 0.3, 0.64, 0.4, 3.9, 0.06, 0, [2], 'furniture bank cafe', -4.95],
    // the old department store at 38th Street, to both sides of its arch (midwest3.js, fifth424)
    [570.2, 544.9, 570.2, 528.7, 3, 0, 0.77, 0.64, 4.12, 0.14, 0, [], 'boutique'], [570.2, 518.3, 570.2, 502.1, 3, 0, 0.77, 0.64, 4.12, 0.14, 0, [], 'leather clothes'],
    // the one at 34th, a university and a library now: books and pictures between its columns (mideast-5th.js, fifth365)
    [598.8, 802.45, 598.8, 822.25, 3, 0, 0.636, 0.52, 4.36, 0.1, 0, [], 'gallery books'], [598.8, 842.05, 598.8, 861.85, 3, 0, 0.636, 0.52, 4.36, 0.1, 0, [], 'books'],
    // the hotel at 59th and Fifth, under its green awnings (mideast-5th.js)
    [598.2, -1154.9, 598.2, -1142.4, 2, 0, 0.84, 0.52, 4.3, 0.1, 0, [], 'boutique leather'],
    // One Vanderbilt: the corner of its set-back lobby at Madison and 42nd (mideast-42.js, C)
    [753.4, 213.95, 764.5, 212.45, 4, 0.2, 0.92, 0.3, 3.7, 0.1, 0, [], 'bank', 5], [753, 197, 753, 213.6, 6, 0.2, 0.92, 0.3, 3.7, 0.1, 0, [], 'bank cafe', 5],
    // the Empire State Building, to both sides of its doors on Fifth (towers.js, esbShop)
    [567.25, 952.1, 567.25, 893.9, 11, 1.6, 0.82, 0.46, 5.05, 0.03, 0, [3, 4, 5, 6, 7], 'cafe souvenir'],
    // Broadway below Canal Street and round City Hall (downtownbway.js: 401, One Walker, 100 Church, 39, 45, 55, 52, 50, 42, 32, and 88 Greenwich); the bays by the doors stay as they are
    [849.4, 4500.4, 849.9, 4484.9, 3, 0, 0.826, 0.5, 3.9, 0.04, 0, [1], 'deli furniture', -4.5],
    [803.2, 4498.8, 849.4, 4500.4, 10, 0, 0.826, 0.5, 3.9, 0.04, 0, [6, 7], 'deli tailor gallery', -4.5],
    [626.2, 4512.7, 652.2, 4556.7, 10, 0, 0.82, 0.41, 3.92, 0.04, 0, [4, 5], 'cafe bar cafe diner bar', -4.5],
    [664.2, 4555.3, 665.8, 4513, 8, 0, 0.82, 0.41, 3.92, 0.04, 0, [3, 4], 'hair cafe', -4.5],
    [637.6, 5363.3, 639.2, 5315.7, 10, 0, 0.804, 0.44, 4.6, 0.04, 0, [4, 5], 'electronics cafe', -5.2],
    [745, 6160.8, 746.8, 6134.2, 6, 0, 0.804, 0.4, 4.5, 0.04, 0, [2, 3], 'cafe diner', -5.0],
    [746.8, 6134.2, 748.4, 6109.7, 5, 0, 0.804, 0.43, 4.6, 0.04, 0, [2], 'barber deli', -5.1],
    [749.5, 6089.6, 750.5, 6076.4, 3, 0, 0.804, 0.47, 4.6, 0.04, 0, [1], 'cafe', -5.2],
    [774.6, 6066.9, 772.1, 6104.6, 8, 0, 0.935, 0.47, 4.6, 0.04, 0, [3, 4], 'cafe bank', -5.2],
    [772, 6104.6, 771.2, 6128.9, 5, 0, 0.804, 0.4, 5.1, 0.04, 0, [2], 'cafe deli', -5.6],
    [771.2, 6128.9, 770.4, 6164.4, 8, 0, 0.804, 0.4, 4.5, 0.04, 0, [3, 4], 'deli cafe clothes phone', -5.0],
    [770.4, 6164.4, 769.2, 6180.7, 4, 0, 0.804, 0.4, 4.5, 0.04, 0, [1, 2], 'bakery pizza', -5.0],
    [554.9, 6009.6, 563.5, 6048.2, 9, 0, 0.804, 0.35, 3.97, 0.04, 0, [4], 'bar cleaner pets diner gallery', -4.4],
    // Broadway at Bond Street and at East 4th (villagesbway.js: 670, a clothing store since 1874, and 700): one shop to a side, not one to a bay
    [949.9, 3342.7, 948, 3369.2, 7, 0.3, 0.71, 0.35, 4.3, 0.05, 0, [], 'clothes', 5.4], [948, 3369.2, 988, 3372, 10, 0.3, 0.71, 0.35, 4.3, 0.05, 0, [], 'clothes bar cafe', 5.4],
    // the great store on Herald Square (chelsea-herald.js, bigStore): its famous show windows under the red awnings, all one shop's; the doors stay free
    [231, 852, 212.5, 803.2, 9, 1.6, 0.839, 0.5, 4.5, 0.06, 0, [4], 'cosmetics clothes leather toys'], [110, 862.6, 231, 862.6, 21, 1.6, 0.839, 0.5, 4.5, 0.06, 0, [9, 10, 11], 'furniture clothes toys shoes clothes cosmetics'], [206.9, 802.4, 110, 802.4, 17, 1.6, 0.839, 0.5, 4.5, 0.06, 0, [8], 'shoes clothes furniture'],
    [14, 809, 14, 862.5, 9, 1.6, 0.839, 0.5, 4.5, 0.06, 0, [4], 'clothes cosmetics'], [14, 862.5, 110, 862.5, 17, 1.6, 0.839, 0.5, 4.5, 0.06, 0, [8], 'leather clothes supply furniture'],
    // 42nd Street: 500 Fifth's side (midwest2.js), and the lit halls of three office towers where the lists know no shop: 300 Madison, Third's and Second's corner (mideast-towers.js)
    [505.6, 222.2, 519.4, 222.2, 3, 0.2, 0.84, 0.4, 4.3, 0.06, 0, [], 'cafe', 5.1], [524.8, 222.2, 563.2, 222.2, 6, 0, 0.844, 0.4, 4.4, 0.13, 0, [], 'jewelry clothes clothes', 5.1],
    [723.4, 253.4, 662.7, 253.4, 20, 0, 0.96, 0.25, 4.2, 0.08, 0, [], 'lobby'], [723.4, 253.4, 662.7, 253.4, 20, 0, 0.96, 4.7, 4, 0.08, 0, [], 'lobby'],
    [1159.5, 222, 1189.9, 222, 5, 0.5, 0.88, 0.35, 5.2, 0.16, 0, [], 'lobby'], [1436.9, 221.9, 1461, 221.9, 4, 0.5, 0.88, 0.35, 4.75, 0.16, 0, [], 'lobby'],
    // Broadway: 1333 at 35th (a great clothing store, garmenttall.js), the old hotel at 32nd (chelsea-herald.js), 1240 at 31st (chelseatall.js), 381 at White Street, 270 at Chambers (downtownlofts.js, downtownoffice.js)
    [203.9, 780.2, 182.4, 723.8, 11, 0.6, 0.806, 0.55, 4.1, 0.3, 0, [], 'fast clothes clothes clothes', 5.4], [142.8, 783.4, 201.8, 783.4, 11, 0.6, 0.806, 0.55, 4.1, 0.3, 0, [1], 'pizza clothes clothes', 5.4],
    [323.2, 1005.5, 332.8, 1029.2, 5, 1, 0.79, 0.4, 4.9, 0.06, 0, [], 'diner', 6], [335.4, 1031.6, 371.1, 1031.6, 7, 1, 0.79, 0.4, 4.9, 0.06, 0, [3], 'bank korean', 6],
    [353.4, 1073.6, 365.2, 1105, 7, 0.6, 0.727, 0.75, 3.1, 0.3, 0, [3], 'sushi korean', 4.8],
    // the cinema at 13th Street (chelsea-union.js) and what stands beside it
    [878.7, 2471.8, 901, 2534.2, 19, 0, 0.97, 0.15, 4.7, 0.08, 0, [], 'cafe pharmacy bank theatre theatre', 5.4], [901, 2534.2, 976.9, 2534.2, 22, 0, 0.97, 0.15, 4.7, 0.08, 0, [], 'cafe theatre gym cafe clothes', 5.4],
    [844.5, 4580.1, 845.4, 4565.4, 7, 0.3, 0.7, 0.5, 3.3, 0.1, 0, [5], 'shoes cafe', -4.9], [819.9, 4579.3, 844.5, 4580.1, 12, 0.3, 0.7, 0.5, 3.3, 0.1, 0, [3], 'gallery pizza shoes', 4.9],
    [807.2, 5119.8, 807.8, 5104.7, 3, 0.3, 0.83, 0.1, 4.8, 0.06, 0, [], 'rest', 5.9], [807.8, 5104.7, 735.7, 5102, 16, 0.3, 0.83, 0.1, 4.8, 0.06, 0, [7, 8], 'rest bank cafe pharmacy', 5.9],
    // 750 Broadway at Astor Place (villagesbway.js), two sides and a bend
    [974.7, 2956.9, 974.1, 2980, 5, 0.3, 0.81, 0.3, 4.6, 0.05, 0, [], 'clothes cafe', 5.5], [976.9, 2982.2, 992, 2979.6, 3, 0.3, 0.81, 0.3, 4.6, 0.05, 0, [], 'cafe', 5.5], [992, 2979.6, 1005.7, 2974.7, 3, 0.3, 0.81, 0.3, 4.6, 0.05, 0, [], 'bank', 5.5],
    [960.4, 3188.8, 958.9, 3210.6, 4, 0.3, 0.66, 0.3, 4.4, 0.05, 0, [], 'clothes', 5.6], [958.9, 3210.6, 1000.6, 3213.3, 8, 0.3, 0.66, 0.3, 4.4, 0.05, 0, [], 'clothes cafe bar', 5.6]
  ];
  // The corners of the Ladies' Mile and Park Avenue South (chelsea-fifth.js, chelsea-gramercy.js): what is sold behind each name over the glass, bay after bay from the left;
  // the lines for them are worked out from the building's own list of fronts and tiers (V.tierFloors). A name of several bays, or none: the shop before goes on
  var TIERS = { telegraph186: 'books shoes', dome141: 'bakery boutique sweets', druggist874: 'pharmacy phone cosmetics', bookMethod: 'books books furniture clothes', shellGable: 'jewelry', humour110: 'toys toys shoes shoes',
    carpets880: 'furniture furniture furniture', cabinet876: 'furniture furniture', warren903: 'boutique toys', wool160: 'clothes clothes fabric', fifth111: 'vintage shoes herbs', ladies91: 'boutique leather', fork935: 'cosmetics boutique clothes',
    masons71: 'juice supply gourmet leather', crest27: 'cosmetics books supply', through149: 'boutique optician', corner79: 'florist fabric', goelet894: 'furniture jewelry boutique', boards156: 'clothes boutique leather', park257: 'boutique bakery supply', park225: 'fabric fabric', park215: 'clothes gourmet',
    collegeHotel: 'supply cafe', steppedHotel: 'books' };
  var OWNDOOR = { dome1414: [0], steppedHotel1: [3] };   // the house's own entrance (its name and which of its walls: the bay from the left)
  function tiers() {
    if (S.head() && !O.bays0) { O.bays0 = OWN.length; (S.head().bays || []).forEach(function (o) { OWN.push(o); }); }   // (tools/shops/bays.py)
    var V = RP.Villages, B = V && V.tierFloors, k; if (!B) return; tiers = function () {};
    for (k in TIERS) if (B[k]) (function (o, K) {
      var t = o.T[0], c = (t[1] - t[0]) / 5, g = /G$/.test(t[2]) ? [0.8, 0.57 * c, 3.46 * c] : /[LB]$/.test(t[2]) ? [0.74, 0.42, 3.85] : null; if (!g) return;   // (these shop windows: 4.4 m of glass in a bay of 5.4, 3.5 m high on a sill of 0.55, in a floor of 5; under a great arch the lowest 4 m)
      o.F.forEach(function (f) { if (!f[1]) return; var s = V.side(o.P, f[0]); OWN.push([s[0][0], s[0][1], s[1][0], s[1][1], f[1], 0.4, g[0], g[1], g[2], 0.03, 0, OWNDOOR[k + f[0]] || [], K, t[1]]); });
    })(B[k], TIERS[k]);
  }
  O.TIERS = TIERS; O.OWN = OWN;   // (the windows stay lit until midnight, whatever hours the shop keeps)
  // the board with a shop's name over those windows: one of the names of its trade (head.trade, build.py), no two alike in a house
  function board2(o, m, j, k, dx, dz, nx, nz, u, wide, yaw, out) {
    var H = S.head(), l = H.trade && H.trade[k.name]; if (!l || !l.length) return; var i = l[(Math.floor(S.rnd(m + 700, 5) * l.length) + j * 5) % l.length], g = H.signs[i], w = g[3] / 512, h = Math.min(0.44, wide / (8 * w + 0.7)), c = g[2].map(S.hex);
    out.s.push(o[0] + dx * u + nx * 0.06, Math.abs(o[13]) - 0.98, o[1] + dz * u + nz * 0.06, yaw, h * 8 * w + 0.6, h * 1.3, 0.14, 0, (i % 4) * 0.25, (Math.floor(i / 4) % 32) / 32, Math.floor(i / 128), S.STYLE[g[1]] + (g[4] ? 32 : 0), h * 8, h, k.hours[0][0], 24, pk(c[0]), pk(c[1]), pk(c[2] || c[1]), 0);
  }
  function own(t, out) {
    tiers();
    OWN.forEach(function (o, m) {
      var mx = (o[0] + o[2]) / 2, mz = (o[1] + o[3]) / 2; if (mx < t.x0 || mx >= t.x0 + 256 || mz < t.z0 || mz >= t.z0 + 256) return;
      var L = Math.hypot(o[2] - o[0], o[3] - o[1]), dx = (o[2] - o[0]) / L, dz = (o[3] - o[1]) / L, nx = -dz, nz = dx, bw = (L - 2 * o[5]) / o[4], w = bw * o[6], K = o[12].split(' '), i, yaw = Math.atan2(nx, nz);
      for (i = 0; i < o[4]; i++) {
        if (o[11].indexOf(i) >= 0) continue; var ru = o[5] + (i + 0.5) * bw; if (RP.Rooms && RP.Rooms.front && RP.Rooms.front(o[0] + dx * ru + nx * 0.4, o[1] + dz * ru + nz * 0.4)) continue; var way = 0, j = Math.floor(i * K.length / o[4]), k = S.KINDS.filter(function (q) { return q.name === K[j]; })[0], id = 700000 + m * 50 + j, u = o[5] + (i + 0.5) * bw, h = k.hours[0], from = o[5] + Math.ceil(j * o[4] / K.length) * bw, a = Math.ceil(j * o[4] / K.length), b = Math.ceil((j + 1) * o[4] / K.length), first = i === a || o[11].indexOf(i - 1) >= 0 && i === a + 1;
        if (o[13]) { way = o[13] > 0 && i === a + Math.floor((b - a) / 2) ? 0.5 : 0; if (first) board2(o, m, j, k, dx, dz, nx, nz, o[5] + (a + Math.floor((b - a) / 2) + 0.5) * bw, bw * 0.94, yaw, out); }
        out.g.push(o[0] + dx * u + nx * o[9], way ? 0.02 : o[7], o[1] + dz * u + nz * o[9], yaw, w, way ? o[8] + o[7] - 0.02 : o[8], u - w / 2 - from, Math.max(4, o[4] / K.length * bw), k.name === 'boutique' ? 35 : k.name === 'lobby' ? 32 + (Math.floor(S.rnd(id, 71) * 4) + (o[7] > 3 ? 1 : 0)) % 4 : k.rooms[Math.floor(S.rnd(id, 5) * k.rooms.length)], (k.name === 'boutique' ? 24 : k.disp) + way, S.rnd(id, 3), o[10] ? 1 + o[10] : 0, h[0], Math.max(24, h[1]), 0x4a4338, S.rnd(id * 7 + i, 72));
      }
    });
  }
  // Shop fronts that a hand-made house draws itself, with a name of its own on the board (V.shop in villagehouse.js, the raised shops of villagesmarks.js): the room behind the
  // glass and what lies in the window come from here, by what the name says is sold. k: its frame, P: the panes [[left, right, a door]…], y0 and y1: foot and top of the glass
  var SAYS = [[/FLORIST|PLANT|FERN GULLY|POTTED|TULIP|PETAL|DAISY|ROSES|THORN$/, 'florist'], [/OPTICS|COLORED GLASSES/, 'optician'], [/PILLOW|MATTRESS|BEDDING|RUG OF|ANGLES/, 'furniture'], [/SOUVENIR/, 'souvenir'], [/WIG WAM/, 'hair'], [/PHONE HOME/, 'phone'], [/KEYS (CUT|TO)/, 'hardware'], [/LUGGAGE|UMBRELLA/, 'leather'],
    [/SOCK|DRESS REH/, 'clothes'], [/BANK OF|ACTUARY/, 'bank'], [/JACK & BOX|YO-YO|WIND-UP|TIN SOLDIER|BUTTON EYES|MARBLES/, 'toys'], [/GELATO/, 'sweets'], [/ DELI$/, 'deli'], [/FINE PRINT|CAPITAL LETTERS/, 'books'], [/THREAD COUNT/, 'fabric'], [/KETTLE|SAUCER|TABLEWARE|GLUE STICK|COPIES/, 'supply'], [/^NAILS$/, 'nails'],
    [/FIFTH WHEEL/, 'sports'], [/PARK & BARK/, 'pets'], [/HALF PRICE|FLEA CIRCUS/, 'vintage'], [/SHARD OF|WAX & WICK/, 'antiques'], [/LAST STRAW|TRACK NINETEEN/, 'bar'], [/BY THE POUND|HELPING/, 'diner'],
    [/TATTOO|PIERC/, 'tattoo'], [/BARBER/, 'barber'], [/LAUNDR/, 'laundry'], [/LAMP|LIGHT|CHANDEL|BULB|CRYSTAL/, 'lighting'], [/SUPPLY|SINKS|STEEL|POTS|OVENS|SLICERS|COOLER|CHINA|KNIVES|STOOLS|PIZZA PAN|HARDWARE|PAPER/, 'supply'], [/BOOK|POETS|COMIC|CHESS|GAMES/, 'books'],
    [/RECORD|GUITAR|TAPES|MUSIC$/, 'music'], [/TAROT|PALMS|CURIO|CANDLE|FRAMES/, 'antiques'], [/HAT|VINTAGE|SHADES/, 'vintage'], [/LEATHER|STUDS|BOOTS/, 'leather'], [/SHOE/, 'shoes'], [/TAILOR|SUITS|ROBES|SHIRT|LINEN|TOWEL/, 'clothes'], [/FABRIC/, 'fabric'], [/JEWEL/, 'jewelry'], [/FLOWER/, 'florist'], [/YOGA/, 'gym'],
    [/PIZZA|SLICE/, 'pizza'], [/WINE & SPIRITS|SPIRITS|LIQUOR/, 'liquor'], [/BAGEL|BREAD|PASTIC|CUPCAKE|BIALY|OVEN|CAKES/, 'bakery'], [/CANDY|SWEETS|EGG CREAM|BUBBLE|ICE/, 'sweets'], [/CHEESE|PICKLES|SMOKED|HERRING|KNISH/, 'gourmet'], [/FALAFEL|FRIES|HOT DOG/, 'fast'], [/CAFE|CAFF|COFFEE|ESPRESSO|TEA/, 'cafe'], [/DINER|24 HOURS/, 'diner'],
    [/RAMEN|SOBA|SUSHI|YAKITORI/, 'sushi'], [/NOODLE|DUMPLING/, 'chinese'], [/\bBAR\b|TAP|JAZZ|BLUES|KARAOKE|MIKE|HORN|DARTS|POOL|CELLAR|BEER|TAVERN|HALL/, 'bar']], behind = {};
  O.behind = function (k, P, y0, y1, name) {
    var m = k.m; if (!m || !P.length || y1 - y0 < 0.6) return false; var w = SAYS.filter(function (q) { return q[0].test(name || ''); })[0], n = w ? w[1] : 'rest', K = S.KINDS.filter(function (q) { return q.name === n; })[0], x0 = P[0][0], x1 = P[P.length - 1][1], id = Math.abs(Math.round(m[0] * 7 + m[1] * 13 + x0 * 31 + (m[4] + y0) * 17)), r = S.rnd(id, 3), g = [];
    P.forEach(function (p, i) { var u = (p[0] + p[1]) / 2; g.push(m[0] + u * m[2] + 0.04 * m[3], m[4] + y0, m[1] - u * m[3] + 0.04 * m[2], Math.atan2(m[3], m[2]), p[1] - p[0], y1 - y0, p[0] - x0, Math.max(4, x1 - x0), K.rooms[Math.floor(S.rnd(id, 5) * K.rooms.length)], p[2] ? 0 : K.disp, r, 0, Math.min(K.hours[0][0], 11), Math.max(24, K.hours[0][1]), 0x2a2724, S.rnd(id * 7 + i, 72)); });
    behind[[m[0].toFixed(1), m[1].toFixed(1), x0.toFixed(1), (m[4] + y0).toFixed(1)]] = g; stale = true; return true;
  };
  function glazing() {
    var g = new T.InstancedBufferGeometry(), m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 }), base = RP.Landmarks.mat; g.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    gbuf = new T.InstancedInterleavedBuffer(new Float32Array(PANES * GN), GN); gbuf.setUsage(T.DynamicDrawUsage); ['aP', 'aD', 'aE', 'aC'].forEach(function (k, i) { g.setAttribute(k, new T.InterleavedBufferAttribute(gbuf, 4, i * 4)); }); g.instanceCount = 0;
    m.name = 'iron-glass'; m.defines = Object.assign({}, base.defines, { SUN_PART: '1.0', CITY_N: 'gN' }); m.customProgramCacheKey = function () { return 'gb-iron-glass'; };
    m.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, RP.Facade.U, RP.Sky.U, { uOrg: org, uHr: RP.Night.U.uHr, tWin: S.U.tWin });
      sh.vertexShader = 'attribute vec4 aP; attribute vec4 aD; attribute vec4 aE; attribute vec4 aC; uniform vec3 uOrg; flat varying vec4 gD; flat varying vec4 gE; flat varying vec4 gC; flat varying vec3 gN; varying vec3 gW;\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(sin(aP.w), 0.0, cos(aP.w)); gN = objectNormal;')
        .replace('#include <begin_vertex>', 'vec3 transformed = aP.xyz - uOrg + vec3(cos(aP.w) * position.x * aD.x, position.y * aD.y, -sin(aP.w) * position.x * aD.x); gD = aD; gE = aE; gC = aC; gW = vec3(position.x * aD.x, position.y * aD.y, 0.0);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + RP.Scans.glsl() + RP.Sky.GLSL + '\n' + RP.CityLight.MIRROR + '\n' + GLASS[0] + '\n' + RP.Facade.ROOM).replace('#include <map_fragment>', GLASS[1])
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = 0.6;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gEm;');
    };
    gmesh = O.glass = new T.Mesh(g, m); gmesh.name = 'iron glass'; gmesh.frustumCulled = false; gmesh.receiveShadow = true; RP.R.scene.add(gmesh);
  }
  var GLASS = [[S.HOURS, S.DYE, S.GONE, 'uniform mediump sampler2DArray tWin; flat varying vec4 gD; flat varying vec4 gE; flat varying vec4 gC; flat varying vec3 gN; varying vec3 gW; vec3 gEm;',
    'float h11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }',
    'float cov(float x, float a, float b, float w){ return clamp((min(x + w * 0.5, b) - max(x - w * 0.5, a)) / w, 0.0, 1.0); }'].join('\n'),
    ['{ vec3 N = gN, Tn = vec3(N.z, 0.0, -N.x), P = cameraPosition + vFogDir, V = -vFogDir; V /= length(V); vec3 v = vec3(dot(V, Tn), V.y, max(dot(V, N), 0.02));',
      '  float hw = gD.x * 0.5, dsp = floor(gE.y), way = step(0.25, fract(gE.y)); if (gE.w > 1.5) { vec2 a = vec2(gW.x / hw, (gW.y - gD.y + gE.w - 1.0) / (gE.w - 1.0)); if (a.y > 0.0 && dot(a, a) > 1.0) discard; } vec2 e = gW.xy, w = max(fwidth(e), vec2(1e-4)), q = e - v.xy / v.z * 0.16; vec3 ci = vec3(floor(gC.z / 65536.0), mod(floor(gC.z / 256.0), 256.0), mod(gC.z, 256.0)) / 255.0; ci *= ci;',
      '  float pane = cov(q.x, -hw, hw, w.x) * cov(q.y, 0.0, gD.y, w.y), gl = cov(q.x, -hw + 0.055, hw - 0.055, w.x) * cov(q.y, 0.055, gD.y - 0.055, w.y) * (1.0 - cov(q.y, gD.y - 0.85, gD.y - 0.79, w.y)), open = shopHours(uHr.x, gC.x, gC.y);',
      // a door in the middle, two leaves under a light, and paint below the glass to both sides
      '  float leaf = min(0.92, hw * 0.55), ax = abs(e.x), post = way * max(cov(ax, leaf, leaf + 0.09, w.x), cov(e.y, 2.42, 2.52, w.y) * step(ax, leaf)), low = way * step(leaf + 0.05, ax) * cov(e.y, -1.0, 0.42, w.y), knob = way * cov(ax, 0.10, 0.13, w.x) * cov(e.y, 0.85, 1.45, w.y); pane *= 1.0 - low; if (way > 0.5) gl *= (1.0 - post) * (1.0 - step(ax, leaf) * step(e.y, 2.45) * max(cov(ax, -0.04, 0.04, w.x), cov(e.y, -1.0, 0.24, w.y))) * (1.0 - knob);',
      '  vec3 lc = mix(vec3(1.0, 0.82, 0.58), vec3(0.96, 0.97, 1.0), step(0.45, gE.z)), lit = lc * (0.20 * open + uHr.y * mix(0.08, 1.25, open)), sz = vec3(gD.w, 4.9, 8.0);',
      '  vec3 c = photo(vec2(clamp(q.x + hw + gD.z, 0.02, sz.x - 0.02), clamp(q.y + 0.5, 0.02, 4.8)), vec3(-v.x, -v.y, v.z), sz, gE.x, gE.z < 0.5 ? 1.0 : -1.0, lit);',
      '  float gone = uGoneN > 0 ? goneAt(P - V / v.z * 0.16) : 0.0; if (gE.w > 0.5 && gE.w < 1.5) c = gone > 0.5 ? vec3(0.02) * uSkyC : mix(vec3(0.40, 0.27, 0.15), vec3(0.62, 0.62, 0.58), step(0.5, gE.z)) * (uSkyC * 0.30 + 0.02);',
      '  else if (dsp > 0.5 && way * step(ax, leaf + 0.09) < 0.5) { vec2 g2 = q - v.xy / v.z * 0.42; g2.y -= way * 0.4; float s = (g2.x + hw + gD.z) / 3.0 + floor(gC.w * 7.0) * 0.37, fl = gC.w < 0.5 || dsp < 22.5 || dsp > 25.5 ? 1.0 : -1.0, y = (g2.y - 0.14) / 1.5; vec2 k = vec2(0.33333, -0.66667), dx = dFdx(gW.xy) * k, dy = dFdy(gW.xy) * k; vec3 l2 = uSkyC * 0.42 + 0.02 + lc * mix(0.05, mix(0.30, 1.05, uHr.y), open);',
      '    if (y < 0.0) c = vec3(0.60, 0.58, 0.54) * l2 * 0.8; else if (y < 1.0 && h11(floor(s) * 3.7 + gE.z * 91.0) > 0.25 && !(dsp == 26.0 && open < 0.5)) { float wd = altOf(dsp, gE.z, floor(s)); vec4 t = textureGrad(tWin, vec3(clamp(fract(s * fl), 0.002, 0.998), 1.0 - y, wd - 1.0), dx * vec2(fl, 1.0), dy * vec2(fl, 1.0)); c = mix(c, dye(t.rgb, vec2(clamp(fract(s * fl), 0.0, 1.0), y), wd, gE.z + 0.31 * floor(s)) * l2, t.a); } }',
      '  float Fr = 0.05 + 0.95 * pow(1.0 - clamp(v.z, 0.0, 1.0), 5.0); vec3 m = cityMirror(P, reflect(-V, N), 0.0); gEm = pane * gl * mix(c, m, Fr * (1.0 - gone)); diffuseColor.rgb = mix(mix(ci * 0.5, vec3(0.035), pane), vec3(0.42, 0.33, 0.16), knob) * (1.0 - pane * gl); }'].join('\n')];

  // ------------------------------------------------------------------ tile by tile, and by the hour
  var sets = O.sets = {}, jobs = [], slot = -1;
  function tile(t) { if (!t.fronts || !t.fronts.length) return; var o = sets[t.k] = { t: t, x: t.x0 + 128, z: t.z0 + 128, i: 0, s: [], g: [], th: [], signs: null }; jobs.push(o); }
  function drop(t) { var o = sets[t.k]; if (!o) return; far(t); delete sets[t.k]; jobs = jobs.filter(function (j) { return j !== o; }); P.drop('shops ' + t.k); stale = true; }
  function isOpen(h) { return !h || S.open({ hours: h }); }
  function put(o) {   // the things that stand there at this hour
    var Q = P.set(), t = o.t, solid = [];
    o.th.forEach(function (h) { if (!isOpen(h.h)) return; var c = h.c ? P.tint(h.c[0], h.c[1], h.c[2]) : null, y = o.yaw = h.yaw + (h.a || 0) + (h.m === 'bike' || h.m === 'sbag' ? 0 : 0); Q.add(h.m, h.x, h.y, h.z, y, 1, 1, c); if (h.b) { var d = h.b[3] || 0; solid.push({ x: h.x + Math.sin(h.yaw) * d, z: h.z + Math.cos(h.yaw) * d, hx: h.b[0], hz: h.b[1], y0: WALK, y1: WALK + h.b[2], yaw: y, mat: 'wood', kind: 'street', see: true }); } });
    P.drop('shops ' + t.k); if (Q.n) P.put('shops ' + t.k, Q); far(t); o.solid = solid; if (t.near) near(t);
  }
  function near(t) { var o = sets[t.k]; if (!o || o.boxes || !o.solid) return; o.boxes = o.solid.map(function (b) { return RP.W.addBox(Object.assign({}, b)); }); }
  function far(t) { var o = sets[t.k]; if (o && o.boxes) { RP.W.drop(o.boxes); o.boxes = null; } }
  O.busy = function () { return jobs.length; };
  O.frame = function () {
    if (!mesh || !S.head()) return; if (!hand) { pool(); return; } var e = P.eyeU.value, now = RP.CityLight && RP.CityLight.now, end = performance.now() + (now ? 1000 : O.MS), h = Math.floor((RP.Clock ? RP.Clock.h : 15) * 2), k, i;
    if (h !== slot) { slot = h; for (k in sets) sets[k].old = true; }
    if (jobs.length) {
      var best = 0, bd = 1e18; for (i = 0; i < jobs.length; i++) { var d = Math.pow(jobs[i].x - e.x, 2) + Math.pow(jobs[i].z - e.z, 2) - (jobs[i].i ? 3e4 : 0); if (d < bd) { bd = d; best = i; } }
      var o = jobs[best], l = o.t.fronts; while (o.i < l.length) { var f = l[o.i++], n = o.th.length, y = Math.atan2(f.nx, f.nz); work(o.t, f, o); for (; n < o.th.length; n++) o.th[n].yaw = y; if (performance.now() > end) break; }
      if (o.i >= l.length) { jobs.splice(best, 1); own(o.t, o); o.signs = new Float32Array(o.s); o.s = null; o.old = true; stale = true; }
    } else for (k in sets) if (sets[k].old && !sets[k].s) { sets[k].old = false; put(sets[k]); if (!now) break; }
    if (stale || Math.abs(e.x - last.x) + Math.abs(e.z - last.z) > 16) { stale = false; last.copy(e); gather(e); }
  };
  O.init = function () { var C = RP.City; start(); C.on('tile', tile); C.on('drop', drop); C.on('near', near); C.on('far', far); };
})();
