/*
 * What stands in the squares (RP.Parks.models), as pool models (pool.js): fences and balustrades by the metre, the green folding chairs
 * and tables, parasols, market tents and stalls, chess tables, fountains to drink from, flags, rowing boats, and the plants of the beds.
 * Metres and linear colours; the front is +z. Railings run along x, from -half to +half (their length is in SEG, parks.js).
 */
(function () {
  'use strict';
  var K = RP.Parks, P = RP.Pool, S = RP.Shape, M = RP.M, F = RP.Flora, Geo = P.Geo, TAU = Math.PI * 2, X = RP.Furniture.geo, box = X.box, lv = X.lv, flat = X.flat, L = P.LAYER;
  var IRON = [0.022, 0.024, 0.024], GREEN = [0.022, 0.075, 0.045], CHAIR = [0.045, 0.15, 0.085], STEEL = [0.55, 0.56, 0.57], STONE = [0.38, 0.365, 0.335], WOOD = [0.2, 0.13, 0.075];
  function tube(g, a, r, n, c, m) { S.tube(g, a, r, n, c || IRON, m || 'paint'); }
  // ---- railings
  function pickets(w, h, step, top, r, spear) {   // upright bars between two rails, a post at the left end
    return lv(3, function (g, l) {
      var n = Math.round(w / step), i, y0 = 0.1, y1 = h - top; tube(g, [[-w / 2, y0, 0], [w / 2, y0, 0]], 0.014, l ? 3 : 4); tube(g, [[-w / 2, y1, 0], [w / 2, y1, 0]], 0.016, l ? 3 : 4); if (top > 0.2) tube(g, [[-w / 2, y1 - 0.18, 0], [w / 2, y1 - 0.18, 0]], 0.012, 3);
      box(g, -w / 2, 0, 0, 0.05, h, 0.05, IRON, 'paint', { skip: 'b' }); if (!l) S.ball(g, -w / 2, h + 0.03, 0, 0.042, 6, 4, IRON, 'paint'); if (l > 1) { for (i = 1; i < n; i += 3) box(g, -w / 2 + w * i / n, y0, 0, r * 4, y1 - y0, 0.004, IRON, 'paint', { skip: 'tblr' }); return; }
      for (i = 1; i < n; i++) { var x = -w / 2 + w * i / n; if (l) { tube(g, [[x, y0, 0], [x, h - 0.02, 0]], r * 1.1, 3); continue; } tube(g, [[x, y0, 0], [x, spear ? h - 0.09 : h, 0]], r, 4); if (spear) S.lathe(g, x, 0, [[r, h - 0.1], [r * 2.6, h - 0.05], [0.001, h + 0.03]], 4, IRON, 'paint'); }
    });
  }
  function lowrail(w, h) {   // knee-high: two rails and hoops, round every lawn in the city
    return lv(3, function (g, l) {
      var i, n = 6; tube(g, [[-w / 2, h, 0], [w / 2, h, 0]], 0.016, l ? 3 : 5); if (l > 1) { tube(g, [[-w / 2, 0.12, 0], [w / 2, 0.12, 0]], 0.012, 3); return; } tube(g, [[-w / 2, 0.1, 0], [w / 2, 0.1, 0]], 0.011, 3); tube(g, [[-w / 2, -0.1, 0], [-w / 2, h + 0.03, 0]], 0.02, l ? 3 : 6);
      for (i = 0; i < n; i++) { var x = -w / 2 + (i + 0.5) * w / n; tube(g, l ? [[x, 0.1, 0], [x, h, 0]] : [[x - 0.09, 0.1, 0], [x - 0.09, h * 0.62, 0], [x - 0.055, h * 0.82, 0], [x, h * 0.9, 0], [x + 0.055, h * 0.82, 0], [x + 0.09, h * 0.62, 0], [x + 0.09, 0.1, 0]], 0.0075, 3); }
    });
  }
  function hoops(w) { return lv(2, function (g, l) { var n = 3, i; for (i = 0; i < n; i++) { var x = -w / 2 + (i + 0.5) * w / n, a = 0.24; tube(g, l ? [[x - a, 0, 0], [x, 0.33, 0], [x + a, 0, 0]] : [[x - a, 0, 0], [x - a * 0.85, 0.2, 0], [x - a * 0.5, 0.31, 0], [x, 0.35, 0], [x + a * 0.5, 0.31, 0], [x + a * 0.85, 0.2, 0], [x + a, 0, 0]], 0.009, 3); } }); }
  function link(w, h) {
    return lv(3, function (g, l) { var c = [0.05, 0.056, 0.054], i, st = [0.2, 0.42, 1][l], n = Math.ceil((w + h) / st); tube(g, [[-w / 2, 0, 0], [-w / 2, h, 0]], 0.036, l ? 4 : 7, c); tube(g, [[-w / 2, h, 0], [w / 2, h, 0]], 0.025, l ? 3 : 5, c); tube(g, [[-w / 2, 0.05, 0], [w / 2, 0.05, 0]], 0.018, 3, c);
      for (i = 1; i < n; i++) { var a = i * st, x0 = Math.max(0, a - h), x1 = Math.min(w, a), q = [[x0 - w / 2, a - x0, 0], [x1 - w / 2, a - x1, 0]]; tube(g, q, l ? 0.0035 : 0.002, 3, c); tube(g, [[-q[0][0], q[0][1], 0.004], [-q[1][0], q[1][1], 0.004]], l ? 0.0035 : 0.002, 3, c); } });
  }
  function chain(w, sag) { return lv(2, function (g, l) { var p = [], i, n = l ? 4 : 10; S.lathe(g, -w / 2, 0, [[0.075, 0], [0.075, 0.05], [0.045, 0.1], [0.036, 0.72], [0.055, 0.76], [0.05, 0.82], [0.001, 0.88]], l ? 5 : 10, IRON, 'paint'); for (i = 0; i <= n; i++) { var t = i / n * 2 - 1; p.push([t * w / 2, 0.66 - sag * (1 - t * t), 0]); } tube(g, p, 0.014, l ? 3 : 5); }); }
  function rail(w) {   // the water's edge: five bars and a wide handrail
    return lv(3, function (g, l) { var i, c = [0.055, 0.06, 0.06]; box(g, -w / 2, 0, 0, 0.07, 1.06, 0.09, c, 'paint', { skip: 'b' }); box(g, 0, 1.04, 0, w, 0.045, 0.13, l > 1 ? c : WOOD, l > 1 ? 'paint' : 'wood', {}, L.boards, 0.6); for (i = 0; i < (l > 1 ? 2 : 6); i++) { var y = 0.13 + i * (l > 1 ? 0.45 : 0.15); tube(g, [[-w / 2, y, 0], [w / 2, y, 0]], 0.012, l ? 3 : 4, c); } });
  }
  function balustrade(w, h) {   // stone: a plinth, five turned balusters, a rail
    return lv(3, function (g, l) { var sc = P.SCAN + RP.Scans.id.stone, i, n = 5; box(g, 0, 0, 0, w, 0.16, 0.34, STONE, 'stone', { skip: l ? 'blr' : 'b' }, sc, 0.8); box(g, 0, h - 0.15, 0, w, 0.15, 0.36, STONE, 'stone', { skip: 'lr' }, sc, 0.8); if (l > 1) { for (i = 0; i < n; i++) box(g, -w / 2 + (i + 0.5) * w / n, 0.16, 0, 0.13, h - 0.31, 0.13, STONE, 'stone', { skip: 'tb' }); return; }
      var a = 0.16, b = h - 0.31; for (i = 0; i < n; i++) S.lathe(g, -w / 2 + (i + 0.5) * w / n, 0, [[0.085, a], [0.085, a + b * 0.08], [0.05, a + b * 0.13], [0.088, a + b * 0.32], [0.075, a + b * 0.45], [0.042, a + b * 0.7], [0.045, a + b * 0.82], [0.08, a + b * 0.9], [0.08, a + b]], l ? 5 : 9, STONE, 'stone', sc, 0.8, { smooth: true }); });
  }
  // ---- tables and chairs
  function chair(g, l, x, z, yaw, c, tip) {   // a folding chair of steel and slats, its back away from where it looks
    var ca = Math.cos(yaw), sa = Math.sin(yaw), q = function (a, y, b) { return [x + a * ca + b * sa, y, z + b * ca - a * sa]; }, i;
    if (l > 1) { S.box(g, x, 0.44, z, 0.19, 0.015, 0.19, c, 'paint', null, 1, { yaw: yaw }); var b0 = q(0, 0.68, -0.21); S.box(g, b0[0], 0.68, b0[2], 0.19, 0.12, 0.012, c, 'paint', null, 1, { yaw: yaw }); [-0.17, 0.17].forEach(function (a) { tube(g, [q(a, 0, 0.2), q(a, 0.7, -0.21)], 0.014, 3, c); tube(g, [q(a, 0, -0.22), q(a, 0.44, 0.16)], 0.014, 3, c); }); return; }
    [-0.19, 0.19].forEach(function (a) { tube(g, [q(a, 0.0, 0.2), q(a, 0.45, -0.13), q(a, 0.82, -0.235)], 0.011, l ? 3 : 4, c); tube(g, [q(a * 0.9, 0, -0.24), q(a * 0.9, 0.44, 0.17)], 0.011, l ? 3 : 4, c); });
    for (i = 0; i < (l ? 1 : 6); i++) { var p = q(0, 0.45, l ? 0.01 : -0.15 + i * 0.066); S.box(g, p[0], p[1], p[2], 0.195, 0.007, l ? 0.17 : 0.025, c, 'paint', null, 1, { yaw: yaw }); }
    for (i = 0; i < (l ? 1 : 2); i++) { p = q(0, l ? 0.72 : 0.64 + i * 0.13, l ? -0.21 : -0.19 - i * 0.035); S.box(g, p[0], p[1], p[2], 0.19, l ? 0.1 : 0.036, 0.007, c, 'paint', null, 1, { yaw: yaw }); }
  }
  function table(g, l, x, z, c, r) { S.lathe(g, x, z, [[0.0001, 0.70], [r, 0.70], [r, 0.72], [0.0001, 0.72]], [16, 9, 6][l], c, 'paint', null, 1, { flat: true }); for (var i = 0; i < (l > 1 ? 2 : 4); i++) { var a = i * TAU / (l > 1 ? 2 : 4) + 0.4; tube(g, [[x + Math.sin(a) * r * 0.85, 0, z + Math.cos(a) * r * 0.85], [x - Math.sin(a) * r * 0.5, 0.7, z - Math.cos(a) * r * 0.5]], 0.011, 3, c); } }
  K.CHAIRS = { pkchess: [0, 1, 2, 3].map(function (i) { var a = i * TAU / 4; return [Math.sin(a) * 0.78, Math.cos(a) * 0.78, a + Math.PI]; }) };
  function seats(seed, n, t) { var R = M.rng(seed), l = [], i; for (i = 0; i < n; i++) { var a = (i + (R() - 0.5) * 0.5) / Math.max(n, 2) * TAU + seed, d = (t ? 0.62 : 0.5) + R() * 0.25; l.push([Math.sin(a) * d, Math.cos(a) * d, a + Math.PI + (R() - 0.5) * 1.1]); } return l; }   // (as set)
  [['pkset0', 1, 2, 1], ['pkset1', 2, 3, 1], ['pkset2', 3, 4, 1], ['pkchair1', 4, 1], ['pkchair2', 5, 2], ['pkwire1', 6, 2, 1], ['pkwire2', 7, 3, 1]].forEach(function (q) { K.CHAIRS[q[0]] = seats(q[1], q[2], q[3]); });
  function set(seed, n, t, col) { return lv(3, function (g, l) { var R = M.rng(seed), i, c = col || CHAIR; if (t) table(g, l, 0, 0, c, 0.3); for (i = 0; i < n; i++) { var a = (i + (R() - 0.5) * 0.5) / Math.max(n, 2) * TAU + seed, d = (t ? 0.62 : 0.5) + R() * 0.25; chair(g, l, Math.sin(a) * d, Math.cos(a) * d, a + Math.PI + (R() - 0.5) * 1.1, c); } }); }
  function chess(g, l) {   // a concrete table with its board, and stools
    var c = [0.4, 0.39, 0.37], sc = P.SCAN + RP.Scans.id.concrete, i, j; S.lathe(g, 0, 0, [[0.2, 0], [0.13, 0.1], [0.12, 0.62], [0.22, 0.68]], l ? 6 : 12, c, 'stone', sc, 0.8); box(g, 0, 0.68, 0, 0.8, 0.07, 0.8, c, 'stone', {}, sc, 0.8); if (l < 2) for (i = 0; i < 8; i++) for (j = 0; j < 8; j++) { if (l && (i > 0 || j > 0)) break; if (l) { box(g, 0, 0.75, 0, 0.44, 0.003, 0.44, [0.2, 0.2, 0.19], 'gloss', { skip: 'blrfk' }); continue; } var k = (i + j) & 1 ? [0.55, 0.53, 0.48] : [0.035, 0.035, 0.037]; box(g, (i - 3.5) * 0.055, 0.75, (j - 3.5) * 0.055, 0.055, 0.003, 0.055, k, 'gloss', { skip: 'blrfk' }); }
    for (i = 0; i < 4; i++) { var a = i * TAU / 4; S.lathe(g, Math.sin(a) * 0.78, Math.cos(a) * 0.78, [[0.17, 0], [0.13, 0.08], [0.14, 0.4], [0.18, 0.42], [0.18, 0.47], [0.0001, 0.47]], l ? 6 : 12, c, 'stone', sc, 0.8); }
  }
  function parasol(w) { return lv(3, function (g, l) { var n = 8, i, R = w / 2; tube(g, [[0, 0, 0], [0, 2.75, 0]], 0.025, l ? 4 : 8, WOOD, 'wood'); S.lathe(g, 0, 0, [[0.3, 0], [0.3, 0.06], [0.06, 0.09]], l ? 6 : 12, IRON, 'dull');
    for (i = 0; i < n; i++) { var a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, q = [[0, 2.85, 0], [Math.sin(a) * R, 2.25, Math.cos(a) * R], [Math.sin(b) * R, 2.25, Math.cos(b) * R]], e = function (p, s, y) { return g.v(p[0], p[1] - (y || 0), p[2], Math.sin(m) * 0.35 * (y ? 3 : s), 0.93 * s, Math.cos(m) * 0.35 * (y ? 3 : s), [0.9, 0.9, 0.9], s > 0 ? 1 : 0.42, 0, 0, L.film, 'dull'); }; g.t(e(q[0], 1), e(q[1], 1), e(q[2], 1)); g.t(e(q[0], -1), e(q[2], -1), e(q[1], -1)); if (l < 2) { g.q(e(q[1], 1, 0.16), e(q[2], 1, 0.16), e(q[2], 1, 0.001), e(q[1], 1, 0.001)); if (!l) tube(g, [[0, 2.74, 0], [q[1][0] * 0.98, 2.23, q[1][2] * 0.98]], 0.007, 3, WOOD, 'wood'); } } }); }
  // ---- the market: a white tent, tables of crates
  function tent(g, l) { var c = [0.86, 0.86, 0.84], w = 3, i, e = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; e.forEach(function (q) { box(g, q[0] * 1.45, 0, q[1] * 1.45, 0.045, 2.2, 0.045, STEEL, 'steel', { skip: 'tb' }); });
    for (i = 0; i < 4; i++) { var a = e[i], b = e[(i + 1) % 4], p = [a[0] * 1.52, 2.42, a[1] * 1.52], q = [b[0] * 1.52, 2.42, b[1] * 1.52], n = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v = function (r, s, y, up) { return g.v(r[0], y, r[2], n[0] * (up ? 0.55 : 1) * s, up ? 0.83 * s : 0, n[1] * (up ? 0.55 : 1) * s, c, s > 0 ? 1 : 0.55, r[0] + r[2], y, L.film, 'dull'); }, t = [0, 3.15, 0]; g.t(v(p, 1, 2.42, 1), v(t, 1, 3.15, 1), v(q, 1, 2.42, 1)); g.t(v(p, -1, 2.42, 1), v(q, -1, 2.42, 1), v(t, -1, 3.15, 1)); g.q(v(q, 1, 2.16), v(p, 1, 2.16), v(p, 1, 2.42), v(q, 1, 2.42)); g.q(v(p, -1, 2.16), v(q, -1, 2.16), v(q, -1, 2.42), v(p, -1, 2.42)); } }
  var FRUIT = [[0.55, 0.05, 0.03], [0.62, 0.28, 0.03], [0.16, 0.3, 0.05], [0.6, 0.45, 0.06], [0.3, 0.02, 0.07], [0.08, 0.2, 0.04], [0.65, 0.55, 0.4], [0.28, 0.08, 0.12]];
  function stall(seed) { return lv(3, function (g, l) { var R = M.rng(seed), i, j, k; box(g, 0, 0.0, 0, 2.6, 0.74, 0.75, [0.12, 0.2, 0.14], 'dull', { skip: 'b' }); for (i = 0; i < 5; i++) for (j = 0; j < 2; j++) { var x = -1.04 + i * 0.52, z = 0.18 - j * 0.38, y = 0.76 + j * 0.13, c = FRUIT[Math.floor(R() * 8)]; box(g, x, y - (j ? 0.12 : 0), z, 0.48, 0.13 + (j ? 0.12 : 0), 0.35, WOOD, 'wood', { skip: 'bt' }, L.boards, 2); if (l > 1) { box(g, x, y + 0.13, z, 0.46, 0.05, 0.33, c, 'dull', { skip: 'b' }); continue; }
      box(g, x, y + 0.08, z, 0.46, 0.03, 0.33, [c[0] * 0.4, c[1] * 0.4, c[2] * 0.4], 'dull', { skip: 'blrfk' }); for (k = 0; k < (l ? 6 : 15); k++) S.ball(g, x + ((k % 5) - 2) * 0.09 + R() * 0.02, y + 0.13 + R() * 0.03, z + (Math.floor(k / 5) - 1) * 0.105 + R() * 0.02, l ? 0.07 : 0.05, l ? 4 : 6, l ? 2 : 4, [c[0] * (0.8 + R() * 0.4), c[1] * (0.8 + R() * 0.4), c[2]], 'gloss'); } }); }
  function drink(g, l) { var sc = P.SCAN + RP.Scans.id.concrete; S.lathe(g, 0, 0, [[0.2, 0], [0.17, 0.08], [0.14, 0.2], [0.14, 0.76], [0.21, 0.84], [0.22, 0.92], [0.18, 0.92], [0.05, 0.85], [0.0001, 0.85]], [14, 8, 5][l] || 5, STONE, 'stone', sc, 0.8); if (l) return; S.lathe(g, 0, 0, [[0.17, 0.915], [0.05, 0.86], [0.0001, 0.86]], 14, STEEL, 'steel'); tube(g, [[0, 0.86, -0.1], [0, 0.97, -0.1], [0, 0.985, -0.06]], 0.012, 6, STEEL, 'chrome'); }
  function flag(g, l) { var i, j, n = l > 1 ? 3 : 8, H = 12, W = 2.9, D = 1.75, id = []; S.lathe(g, 0, 0, [[0.2, 0], [0.18, 0.25], [0.085, 0.35], [0.045, H]], l ? 5 : 10, [0.62, 0.62, 0.6], 'paint'); S.ball(g, 0, H + 0.07, 0, 0.09, 8, 5, [0.75, 0.5, 0.12], 'steel');
    var st = l > 1 ? 1 : 13; for (j = 0; j < st; j++) for (i = 0; i < n; i++) { var y0 = H - 0.25 - D * (j + 1) / st, y1 = H - 0.25 - D * j / st, a = i / n, b = (i + 1) / n, can = b <= 0.42 && j < 7, c = l > 1 ? [0.45, 0.12, 0.14] : can ? [0.02, 0.03, 0.12] : j % 2 ? [0.8, 0.79, 0.76] : [0.5, 0.02, 0.03], w = function (t) { return Math.sin(t * 7 + 0.4) * 0.16 * t; }, dp = function (t) { return -0.55 * t * t; }, v = function (t, y, s) { return g.v(t * W * 0.93, y + dp(t), w(t), -Math.cos(t * 7) * 0.5 * s, 0.1, s, c, 1, t, y, L.film, 'dull'); }; g.q(v(a, y0, 1), v(b, y0, 1), v(b, y1, 1), v(a, y1, 1)); g.q(v(b, y0, -1), v(a, y0, -1), v(a, y1, -1), v(b, y1, -1)); } }
  function bollard(g, l) { S.lathe(g, 0, 0, [[0.13, 0], [0.13, 0.08], [0.095, 0.14], [0.085, 0.74], [0.11, 0.78], [0.11, 0.84], [0.085, 0.9], [0.001, 0.95]], [14, 8, 5][l], IRON, 'paint'); }
  function boat(g, l) {   // a rowing boat of aluminium, 4.3 m, its bow at +z
    var n = [12, 8, 5][l], i, j, c = [0.42, 0.44, 0.45], ring = [], R = [[0, -0.12], [0.5, -0.1], [0.92, 0.12], [1, 0.42]]; for (i = 0; i <= n; i++) { var t = i / n, z = -2.05 + 4.3 * t, w = 0.68 * Math.pow(Math.max(0.0, 1 - Math.pow(Math.max(0, t - 0.35) / 0.65, 2.2)), 0.75) * (0.82 + 0.18 * Math.min(1, t * 3)), up = 0.16 * t * t * t; ring.push(R.map(function (q) { return [q[0] * w, q[1] + up * (q[1] + 0.12) * 2 + (t > 0.85 ? (t - 0.85) * 1.2 * (0.42 - q[1]) : 0), z]; })); }
    [1, -1].forEach(function (s) { for (i = 0; i < n; i++) for (j = 0; j < 3; j++) { var a = ring[i][j], b = ring[i + 1][j], d = ring[i + 1][j + 1], e = ring[i][j + 1], nn = [0.6 * s + j * 0.15 * s, j ? -0.2 : -1, i > n * 0.6 ? 0.5 : 0], v = function (p, k) { return g.v(p[0] * s, p[1], p[2], nn[0] * k, nn[1] * k, nn[2] * k, k > 0 ? c : [0.3, 0.32, 0.31], k > 0 ? 1 : 0.8, p[2], p[1], L.film, 'galv'); }; if (s > 0) { g.q(v(a, 1), v(e, 1), v(d, 1), v(b, 1)); g.q(v(a, -1), v(b, -1), v(d, -1), v(e, -1)); } else { g.q(v(a, 1), v(b, 1), v(d, 1), v(e, 1)); g.q(v(a, -1), v(e, -1), v(d, -1), v(b, -1)); } } });
    box(g, 0, -0.12, -2.05, 1.05, 0.54, 0.03, c, 'galv'); [-1.5, -0.2, 1.0].forEach(function (z) { box(g, 0, 0.2, z, 1.2 - (z > 0.5 ? 0.2 : 0), 0.035, 0.28, WOOD, 'wood', {}, L.boards, 1); }); if (l < 2) [1, -1].forEach(function (s) { tube(g, [[s * 0.1, 0.32, -0.9], [s * 0.25, 0.3, 1.4]], 0.02, 4, WOOD, 'wood'); }); }
  function block(g, l) { box(g, 0, 0.04, 0, 2.0, 0.42, 0.6, [0.42, 0.41, 0.4], 'stone', {}, P.SCAN + RP.Scans.id.stone, 0.8); void l; }
  function newel(g, l) { var sc = P.SCAN + RP.Scans.id.stone; box(g, 0, 0, 0, 0.46, 0.94, 0.46, STONE, 'stone', { skip: 'b' }, sc, 0.8); box(g, 0, 0.94, 0, 0.56, 0.1, 0.56, STONE, 'stone', {}, sc, 0.8); if (!l) S.ball(g, 0, 1.18, 0, 0.17, 10, 7, STONE, 'stone'); }
  function globe(g, l) {   // a low lamp of five globes, bronze, as on the terraces
    var n = [14, 8, 5][l] || 5, c = [0.05, 0.055, 0.045], i; S.lathe(g, 0, 0, [[0.26, 0], [0.26, 0.14], [0.13, 0.24], [0.09, 0.9], [0.06, 2.4], [0.1, 2.5], [0.05, 2.62]], n, c, 'paint'); for (i = 0; i < 4; i++) { var a = i * TAU / 4, s = Math.sin(a), k = Math.cos(a); if (l < 2) tube(g, [[0, 2.35, 0], [s * 0.3, 2.3, k * 0.3], [s * 0.42, 2.5, k * 0.42]], 0.02, l ? 3 : 5, c); S.ball(g, s * 0.42, 2.63, k * 0.42, 0.13, n, l ? 4 : 7, [1, 0.88, 0.68], 'lamp'); } S.ball(g, 0, 2.8, 0, 0.17, n, l ? 4 : 7, [1, 0.88, 0.68], 'lamp'); }
  function bucket(g, l) { var c = [0.42, 0.3, 0.14]; S.lathe(g, 0, 0, [[0.3, 0], [0.42, 0.5], [0.44, 0.55], [0.38, 0.55], [0.36, 0.48], [0.0001, 0.48]], [14, 8, 6][l], [0.3, 0.29, 0.27], 'stone', P.SCAN + RP.Scans.id.concrete, 0.8); void c; }

  // painted on a bicycle path, seen by who rides towards +z: an arrow, somebody on skates, somebody on a bicycle. Our own drawing; r: to the right, f: ahead
  K.sign = function () {   // (outlines, each a ring of [r, f]; parks.js lays them on the ground's own mesh)
    var O = []; function poly(q) { O.push(q); }
    function line(p, w) { for (var i = 0; i + 1 < p.length; i++) { var a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], m = Math.hypot(dx, dz), u = -dz / m * w / 2, v = dx / m * w / 2, ex = dx / m * w * 0.25, ez = dz / m * w * 0.25; poly([[a[0] + u - ex, a[1] + v - ez], [b[0] + u + ex, b[1] + v + ez], [b[0] - u + ex, b[1] - v + ez], [a[0] - u - ex, a[1] - v - ez]]); } }
    function disc(r, f, R) { var q = [], n = 9; for (var i = 0; i < n; i++) q.push([r + Math.sin(i / n * TAU) * R, f + Math.cos(i / n * TAU) * R]); poly(q); }
    function ring(r, f, R, w) { var q = [], n = 14; for (var i = 0; i <= n; i++) q.push([r + Math.sin(i / n * TAU) * R, f + Math.cos(i / n * TAU) * R]); line(q, w); }
    poly([[-0.09, 2.25], [0.09, 2.25], [0.09, 2.85], [-0.09, 2.85]]); poly([[-0.27, 2.82], [0.27, 2.82], [0, 3.35]]);
    disc(0.2, 1.78, 0.12); poly([[0.12, 1.66], [-0.16, 1.32], [0.04, 1.2], [0.27, 1.55]]); line([[0.2, 1.56], [0.36, 1.34], [0.52, 1.42]], 0.08); line([[0.1, 1.58], [-0.22, 1.6], [-0.42, 1.46]], 0.08); line([[-0.06, 1.26], [0.22, 1.08], [0.12, 0.8], [0.3, 0.8]], 0.1); line([[-0.1, 1.24], [-0.32, 1.0], [-0.6, 0.92], [-0.62, 1.06]], 0.1); [[0.1, 0.7], [0.3, 0.7], [-0.7, 0.86], [-0.72, 1.04]].forEach(function (q) { disc(q[0], q[1], 0.05); });
    [-0.46, 0.46].forEach(function (r) { ring(r, -0.7, 0.27, 0.07); }); line([[-0.46, -0.7], [-0.14, -0.3], [0.3, -0.3], [0.46, -0.7]], 0.06); line([[-0.14, -0.3], [0, -0.72], [0.3, -0.3]], 0.06); line([[0.3, -0.3], [0.3, -0.14], [0.42, -0.14]], 0.06);
    disc(0.26, 0.42, 0.12); poly([[-0.2, -0.16], [-0.02, -0.18], [0.24, 0.2], [0.08, 0.3]]); line([[0.14, 0.2], [0.24, 0], [0.4, -0.08]], 0.08); line([[-0.1, -0.16], [0.14, -0.32], [0.04, -0.66]], 0.1);
    return O;
  };

  // ---- plants for the beds
  var G = { lo: [0.42, 0.46, 0.42], hi: [1.3, 1.28, 1.1] };
  function fan(seed, o, a, b) { return [a, b].map(function (n) { var g = new Geo(); F.fan(g, M.rng(seed), Object.assign({}, o, { n: n })); return [[P.leaf, g]]; }); }
  function mound(seed, lumps, o, ls) { return ls.map(function (l) { var g = new Geo(); F.bush(g, l, M.rng(seed), lumps, Object.assign({ lo: G.lo, hi: G.hi, c: [0, 0, 0], floor: 0.01 }, o)); return [[P.leaf, g]]; }); }
  K.models = function () {
    var q = RP.R.qname, k = q === 'high' ? 1.4 : q === 'low' ? 0.6 : 1, D = function () { return [].map.call(arguments, function (v) { return v * k; }); }, c = q === 'low' ? -1 : 1, m = function (n, l, d, rad, cy, cast) { P.model(n, { levels: l, lines: d, rad: rad, cy: cy, cast: cast == null ? c : cast }); };
    return [function () { m('pkfence', pickets(2.2, 1.2, 0.13, 0, 0.0075, false), D(11, 30, 130), 1.4, 0.6); m('pkiron', pickets(2.4, 2.2, 0.15, 0.22, 0.01, true), D(12, 34, 170), 1.8, 1.1); m('pklowrail', lowrail(2, 0.45), D(8, 22, 75), 1.1, 0.25, -1); },
      function () { m('pkhoop', hoops(1.2), D(9, 40), 0.8, 0.2, -1); m('pklink', link(3, 3), D(9, 28, 140), 2.3, 1.5, -1); m('pkchain', chain(2, 0.2), D(9, 60), 1.2, 0.4); m('pkpost', chain(2, 0.03), D(9, 60), 1.2, 0.4); },
      function () { m('pkrail', rail(2), D(11, 34, 190), 1.3, 0.6); m('pkbal', balustrade(1.5, 0.9), D(9, 22, 220), 1, 0.45); m('pknewel', lv(2, newel), D(20, 220), 0.8, 0.6); m('pkglobe', lv(3, globe), D(14, 45, 220), 1.6, 1.5); },
      function () { m('pkset0', set(1, 2, true), D(7, 17, 85), 1, 0.4); m('pkset1', set(2, 3, true), D(7, 17, 85), 1.1, 0.4); m('pkset2', set(3, 4, true), D(7, 17, 85), 1.1, 0.4); m('pkchair1', set(4, 1, false), D(7, 17, 75), 0.9, 0.4); m('pkchair2', set(5, 2, false), D(7, 17, 75), 0.9, 0.4); },
      function () { m('pkwire1', set(6, 2, true, [0.72, 0.72, 0.7]), D(8, 24, 95), 1, 0.4); m('pkwire2', set(7, 3, true, [0.72, 0.72, 0.7]), D(8, 24, 95), 1.1, 0.4); m('pkchess', lv(3, chess), D(8, 28, 110), 1, 0.4); m('pkumb', parasol(2.7), D(12, 40, 200), 1.9, 1.5); m('pktent', lv(1, tent), D(320), 2.6, 1.5, c < 0 ? -1 : 0); m('pkstall0', stall(5), D(8, 24, 130), 1.5, 0.5); m('pkstall1', stall(9), D(8, 24, 130), 1.5, 0.5); },
      function () { m('pkblock', lv(2, block), D(30, 130), 1, 0.3); m('pkdrink', lv(3, drink), D(9, 28, 80), 0.6, 0.5); m('pkflag', lv(3, flag), D(30, 90, 500), 6.6, 6); m('pkbollard', lv(3, bollard), D(9, 28, 110), 0.55, 0.45); m('pkboat', lv(3, boat), D(16, 50, 240), 2.3, 0.2); m('pkpot', lv(3, bucket), D(12, 34, 110), 0.6, 0.3); },
      function () {
        m('pkhosta', fan(201, { cell: 'herb', w: 0.24, h: 0.42, out: 1.1, r: 0.08, lo: G.lo, hi: [1.35, 1.35, 1.2] }, 11, 5), D(11, 36), 0.6, 0.2, -1); m('pkgrass', fan(202, { cell: 'straw', w: 0.2, h: 0.95, out: 0.55, r: 0.14, lo: [0.5, 0.5, 0.38], hi: [1.1, 1.05, 0.78] }, 10, 4), D(14, 50), 0.8, 0.45, -1);
        m('pklow', mound(203, [[0, 0.2, 0, 0.36, 0.8], [0.3, 0.15, 0.2, 0.28, 0.8]], { cell: 'box', s: 0.15, dens: 0.8 }, [0, 1, 2]), D(9, 24, 60), 0.7, 0.25, -1);
        m('pkhydrangea', mound(204, [[0, 0.42, 0, 0.5, 0.85], [0.35, 0.3, 0.25, 0.38, 0.85]], { cell: 'cherry', s: 0.2, dens: 0.7, fleck: [[0.82, 0.86, 0.8], 0.22, 0.17] }, [0, 1, 2]), D(7, 18, 70), 0.9, 0.4, -1);
      }, function () {
        m('pkcone', [8, 4].map(function (n) { var g = new Geo(), R = M.rng(205), i; F.fan(g, M.rng(206), { cell: 'herb', n: n, w: 0.16, h: 0.5, out: 0.5, r: 0.15, lo: G.lo, hi: G.hi }); void i; void R; return [[P.leaf, g]]; }), D(12, 38), 0.6, 0.3, -1);
        m('pkyew', mound(207, [[0, 0.9, 0, 0.75, 1.15], [0.2, 0.5, 0.3, 0.6, 0.9]], { cell: 'yew', s: 0.26, dens: 1 }, [0, 1, 2]), D(12, 36, 120), 1.4, 0.8);
        m('pkivy', mound(208, [[-0.5, 0.3, 0.02, 0.36, 1], [0.05, 0.35, 0, 0.36, 1], [0.5, 0.3, 0.03, 0.36, 1], [-0.45, 0.85, 0, 0.38, 1], [0.1, 0.9, 0.04, 0.38, 1], [0.55, 0.8, 0, 0.34, 1], [-0.2, 1.3, 0, 0.32, 1], [0.4, 1.3, 0.02, 0.3, 1]], { cell: 'ivy', s: 0.2, dens: 0.5 }, [0, 1, 2]), D(10, 26, 130), 1.2, 0.8, -1);
      }];
  };
})();
