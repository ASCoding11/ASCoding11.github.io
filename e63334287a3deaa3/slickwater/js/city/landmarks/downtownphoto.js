/*
 * Downtown houses that no list can describe, built after open photographs of the same address (only looked at; heights and outlines are the City's):
 *   6 Harrison Street, the old Mercantile Exchange (1884): red brick and pale stone, tall arches, a middle bay under a gable, the tower on Harrison Street. The street floor stands behind a
 *     shed on every photograph: its granite arches are a guess · 408 Greenwich Street (new): terracotta-coloured arches two storeys high, a grey attic, trees on the roof (north and west sides are a
 *     guess) · 2 White Street (1809): pale painted brick under a gambrel roof with two dormers, a shop at the corner · 115 Chambers Street (1926): a small bank in grey stone, two Ionic columns in a deep opening (what
 *     its frieze says is ours) · 8 Thomas Street (1875): red brick and yellow stone, two
 *     rows of three pointed-headed round arches on polished columns, a row of seven small ones, a gable with a round window · 287 Broadway (1872): an iron front painted sand under a
 *     mansard roof (the street floor is behind a shed: a guess) · 108 Chambers Street (new, 2022): brown stone frames, slightly out of line from
 *     floor to floor, filled with dark glass, plants on the top terrace · the Corbin Building (1889, John Street at Broadway): brown stone below, orange terracotta above, tall arches filled with red iron, a
 *     taller end house at either end (the one towards Nassau Street is taken to be like Broadway's) · 90 Maiden Lane (1872): a white iron front with
 *     arches at either end and a white mansard roof (back and street floor are a guess) · 1 Hanover Square
 *     (1853): three rows of eight windows in brownstone, gables over the middle row, a porch on columns · 7 State Street (1793–1806) with the church of 1964 beside it: the porch that bends with
 *     the street, the gable and the white belfry (inside and backs not built; the statue over the church door is a plain figure of our own).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, D = L.D, P0 = { plain: true }, PU = { plain: true, under: true };
  function F(n, c, o) { S(n, Object.assign({ kind: 0, tex: 'stucco', wall: c, jw: 0, jh: 0, rough: 0.8 }, o)); }
  function wall(k, x0, x1, y0, y1, s, n, fl) { k.wall(x1, 0, x0, 0, y0, y1, s, n ? { n: n, fl: fl || 1, e: 0 } : { plain: true }); }   // part of a front, from the left x0 to x1
  function world(id, i) { return L.wound(D[id].l[i][2]); }

  // ------------------------------------------------------------------ 6 Harrison Street
  S('hxA', { kind: 5, tex: 'brick', wall: '#7d3e38', bay: 3.4, fh: 7.6, w: 2, h: 6.5, sill: 0.55, n: 1, px: 2, py: 5, fr: 0.07, mu: '#2a2c2e', dep: 0.5, bl: 0.45, e: 0.3 }); S('hxB', { kind: 1, fh: 3.7, w: 1.75, h: 2.75, sill: 0.6, px: 1, py: 2, dep: 0.4 }, 'hxA'); S('hxB2', { kind: 5, fh: 3.7, w: 1.75, h: 3.1, sill: 0.1, px: 1, py: 2, dep: 0.4 }, 'hxA');
  S('hxC', { kind: 1, bay: 1.6, fh: 3.4, w: 0.95, h: 2.3, sill: 0.6, px: 1, py: 2, dep: 0.35 }, 'hxA'); S('hxM', { bay: 7, fh: 7.4, w: 4.95, h: 6.9, sill: 0.25, n: 1, px: 3, py: 4 }, 'hxA'); S('hxP', { kind: 0 }, 'hxA'); S('hxG', { kind: 5, tex: 'stone', wall: '#9a9184', bay: 3.6, fh: 6.8, w: 2.5, h: 5.8, sill: 0.1, n: 1, px: 2, py: 3, mu: '#26302c', dep: 0.6, lit: 2, e: 0.3 });
  F('hxS', '#b0a697', { tex: 'stone' }); F('hxCu', '#6f8378'); F('hxSl', '#4d5257', { tex: 'tar', jw: 0.5, jh: 0.28 });
  function harrison(k, a, b, near) {   // one of its two fronts: [two windows] [the middle] [two windows]
    var l = V.front(k, a, b), m0 = l / 2 - 3.9, m1 = l / 2 + 3.9, Z = [[0.9, m0 - 0.9], [m1 + 0.9, l - 0.9]], ns = Math.round((m0 - 1.8) / 3.1), i, x;
    if (!near) {
      wall(k, 0, l, 0, 6.8, 'hxG', Math.round(l / 3.7));
      Z.forEach(function (z) { wall(k, z[0], z[1], 6.8, 14.4, 'hxA', ns); wall(k, z[0], z[1], 15.6, 19.3, 'hxB', ns); wall(k, z[0], z[1], 19.3, 23, 'hxB2', ns); wall(k, z[0], z[1], 24.2, 27.6, 'hxC', ns * 2); }); wall(k, m0 + 0.9, m1 - 0.9, 6.8, 14.4, 'hxM', 1); wall(k, m0 + 0.9, m1 - 0.9, 15.6, 23, 'hxM', 1); wall(k, m0 + 0.9, m1 - 0.9, 24.2, 27.6, 'hxC', 4);
      [[0, 0.9], [m0 - 0.9, m0 + 0.9], [m1 - 0.9, m1 + 0.9], [l - 0.9, l]].forEach(function (q) { wall(k, q[0], q[1], 6.8, 27.6, 'hxP'); V.slab(k, q[0], q[1], 6.8, 27.6, 0.3, 'hxP', { top: false }); }); wall(k, 0, l, 14.4, 15.6, 'hxS'); wall(k, 0, l, 23, 24.2, 'hxS'); wall(k, 0, l, 27.6, 30, 'hxS');
      V.run(k, 0, l, 6.4, [[0, 0], [0.4, 0.2], [0.4, 0.7], [0, 0.8]], 'hxS'); V.run(k, 0, l, 14.4, [[0.34, 0], [0.4, 0.6], [0.75, 0.8], [0.75, 1.15], [0, 1.25]], 'hxS'); V.run(k, 0, l, 23, [[0.34, 0], [0.4, 0.6], [0.7, 0.8], [0.7, 1.1], [0, 1.2]], 'hxS'); V.run(k, 0, l, 27.6, [[0.34, 0], [0.4, 0.9], [1.1, 1.4], [1.2, 2.2], [0, 2.4]], 'hxS');
      x = l / 2; k.poly([[m0 - 1.2, 30, 0.7], [m1 + 1.2, 30, 0.7], [x, 34, 0.7]], 'hxCu'); [[m0 - 1.6, 30, x, 34.5], [x, 34.5, m1 + 1.6, 30]].forEach(function (q) { k.quad([q[0], q[1], 1.1], [q[2], q[3], 1.1], [q[2], q[3], -5], [q[0], q[1], -5], 'hxSl', PU); V.stroke(k, q[0], q[1] - 0.05, q[2], q[3] - 0.25, 0.5, 1.12, 'hxS'); }); k.box(x, 0.6, 0.6, 0.6, 34.2, 35.8, 'hxS', P0);
      return;
    }
    [[0.45, 1], [m0, 1], [m1, 1], [l - 0.45, 1]].forEach(function (q) { [[13, 14.4], [21.6, 23]].forEach(function (y) { V.slab(k, q[0] - 0.75, q[0] + 0.75, y[0], y[1], 0.5, 'hxS', { under: true }); }); });   // capitals
    Z.forEach(function (z) { var w = (z[1] - z[0]) / ns; for (i = 0; i < ns; i++) { x = z[0] + (i + 0.5) * w; var ww = 2 * w / 3.4; V.ring(k, x, 6.8 + 0.55 + 6.5 - ww / 2, ww, 0.42, 0.14, 'hxS', { n: 8, inner: false, key: true }); V.slab(k, x - ww * 0.62, x + ww * 0.62, 7, 7.35, 0.25, 'hxS', { under: true }); V.slab(k, x - ww * 0.46, x + ww * 0.46, 18.98, 19.36, 0.12, 'hxS', { under: true }); V.slab(k, x - ww * 0.6, x + ww * 0.6, 15.9, 16.2, 0.2, 'hxS', { under: true }); V.ring(k, x, 19.4 + 3.1 - ww * 0.44, ww * 0.88, 0.36, 0.14, 'hxS', { n: 6, inner: false, key: true }); } });
    V.ring(k, l / 2, 6.8 + 7.15 - 2.45, 4.95, 0.5, 0.2, 'hxS', { n: 12, inner: false, key: true }); V.ring(k, l / 2, 15.6 + 7.1 - 2.45, 4.95, 0.45, 0.2, 'hxS', { n: 12, inner: false, key: true }); [-1, 1].forEach(function (e) { k.poly(e > 0 ? [[l / 2 + 3, 15.7, 0.5], [l / 2 + 0.7, 17.2, 0.5], [l / 2 + 0.7, 15.7, 0.5]] : [[l / 2 - 3, 15.7, 0.5], [l / 2 - 0.7, 15.7, 0.5], [l / 2 - 0.7, 17.2, 0.5]], 'hxS'); });   // a broken gable over the arch below
    for (i = 0, x = Math.round(l / 0.9); i < x; i++) V.slab(k, (i + 0.28) * l / x, (i + 0.72) * l / x, 28.7, 29.2, 0.95, 'hxS', { under: true }); V.disc(k, l / 2, 31.4, 0.75, 0.74, 'hxS', 14);
  }
  L.town('harrison2', { near: 130, shell: function (k) {
    var P = world('harrison2', 0), T = world('harrison2', 1), i; k.hull(P, 0, 30); k.flood = ['#ffe3b8', 0.5, 0.5, 0, 48]; harrison(k, [352.9, 4772.7], [381.2, 4762], false); harrison(k, [381.2, 4762], [372.3, 4739.8], false); k.at(); k.wall(372.3, 4739.8, 344.2, 4751, 0, 30, 'hxP', P0); k.wall(344.2, 4751, 352.9, 4772.7, 0, 30, 'hxB', { fl: 7, b: 3 }); k.cap(P, 30, 'gravel'); k.parapet(P, 30, 0.5, 'hxS', 0.4);
    k.prism(T, 30, 38, 'hxA', { fl: 1, e: 0.8 }); var b = k.on(T, 0.35, 0.94), B = [-b.w / 2, -b.d / 2, b.w / 2, -b.d / 2, b.w / 2, b.d / 2, -b.w / 2, b.d / 2]; k.cornice(B, 29.6, [[0, 0], [0.4, 0.3], [0.4, 0.9], [0, 1]], 'hxS'); k.cornice(B, 37.2, [[0, 0], [0.4, 0.4], [0.9, 1], [1, 1.7], [0, 1.9]], 'hxS'); k.hip([[b.w / 2 + 0.2, b.d / 2 + 0.2, 39], [b.w / 2 - 1.7, b.d / 2 - 1.7, 44.6], [0.5, 0.5, 47]], 'hxSl');
    for (i = 0; i < 4; i++) { var y = i * Math.PI / 2, q = i % 2 ? b.w / 2 : b.d / 2; k.at(b.x + Math.sin(b.yaw + y) * q, b.z + Math.cos(b.yaw + y) * q, b.yaw + y); k.poly([[-1.7, 38.8, 0.3], [1.7, 38.8, 0.3], [1.7, 41, 0.3], [0, 42.8, 0.3], [-1.7, 41, 0.3]], 'hxS'); [-1, 1].forEach(function (e) { k.quad(e < 0 ? [-1.8, 41, 0.35] : [0, 42.9, 0.35], e < 0 ? [0, 42.9, 0.35] : [1.8, 41, 0.35], e < 0 ? [0, 42.9, -2.6] : [1.8, 41, -2.6], e < 0 ? [-1.8, 41, -2.6] : [0, 42.9, -2.6], 'hxSl', P0); }); V.disc(k, 0, 40.6, 0.9, 0.34, 'hxSl', 14); } k.at(); k.flood = null;
  }, detail: function (k) { harrison(k, [352.9, 4772.7], [381.2, 4762], true); harrison(k, [381.2, 4762], [372.3, 4739.8], true); k.at(); } });

  // ------------------------------------------------------------------ 408 Greenwich Street
  D.greenwich408 = { c: [136.1, 4523.8], l: [[0, 37, [-90, -15, -49, 140, 175, 50, 116, -97]]] }; D.greenwich408.l[0][2] = [127.1, 4522.3, 131.2, 4537.8, 153.6, 4528.8, 147.7, 4514.1];
  S('g4A', { kind: 5, tex: 'stucco', wall: '#94614a', bay: 4.9, fh: 8.4, w: 4, h: 7.75, sill: 0.3, n: 1, px: 3, py: 6, fr: 0.06, mu: '#30363a', dep: 0.6, gl: '#b4c3cb', bl: 0.3, e: 0.2, rough: 0.75 }); S('g4P', { kind: 0 }, 'g4A'); S('g4G', { fh: 7.6, h: 7, sill: 0.05, py: 3, lit: 2.5, bl: 0 }, 'g4A'); F('g4D', '#454b50', { rough: 0.55 });
  S('g4T', { kind: 1, tex: 'stucco', wall: '#454b50', bay: 1.65, fh: 3.2, w: 1.35, h: 2.3, sill: 0.5, n: 1, px: 1, py: 1, mu: '#33383c', dep: 0.2, rough: 0.55, e: 0.2 }); S('g4B', { kind: 1, tex: 'brick', wall: '#7b5a4c', bay: 3.2, fh: 3.9, w: 1.7, h: 2.2, sill: 0.8, n: 2, mu: '#30363a', e: 0.8 });
  function g408(k, a, b, n, near) {
    var l = V.front(k, a, b), w = (l - 1.2) / n, y = [0, 7.6, 16, 24.4, 32.8], i, j;
    if (!near) { for (j = 0; j < 4; j++) { wall(k, 0.6, l - 0.6, y[j], y[j + 1], j ? 'g4A' : 'g4G', n); V.run(k, 0.4, l - 0.4, y[j + 1] - 0.25, [[0, 0], [0.4, 0.1], [0.4, 0.42], [0, 0.5]], 'g4P'); } wall(k, 0, 0.6, 0, 32.8, 'g4P'); wall(k, l - 0.6, l, 0, 32.8, 'g4P'); wall(k, 0, l, 32.8, 36, 'g4T', Math.round(l / 1.65)); wall(k, 0, l, 36, 37, 'g4D'); V.run(k, 0, l, 35.9, [[0, 0], [0.3, 0.3], [0.7, 0.8], [0.7, 1.1], [0, 1.2]], 'g4D'); V.slab(k, 1.2, l - 1.2, 4.2, 4.75, 2.1, 'g4D', { under: true }); return; }
    for (i = 0; i <= n; i++) for (j = 0; j < 4; j++) V.half(k, Math.max(0.7, Math.min(l - 0.7, 0.6 + i * w)), 0.34, y[j] + 0.25, y[j + 1] - 0.3, 'g4P', { cap: 0.5, foot: 0.3 });
    for (i = 0; i < n; i++) for (j = 1; j < 4; j++) { var x = 0.6 + (i + 0.5) * w; V.slab(k, x - w * 0.4, x + w * 0.4, y[j] + 3.3, y[j] + 4.3, 0.02, 'g4D', { top: false }); V.ring(k, x, y[j] + 8.05 - w * 0.408, w * 0.816, 0.25, 0.22, 'g4P', { n: 8, inner: false }); }
  }
  L.town('greenwich408', { near: 150, shell: function (k) {
    var P = L.wound(D.greenwich408.l[0][2]), i, r = RP.M.rng(408); k.hull(P, 0, 37); g408(k, [131.2, 4537.8], [153.6, 4528.8], 5, false); g408(k, [153.6, 4528.8], [147.7, 4514.1], 3, false); k.at(); k.wall(147.7, 4514.1, 127.1, 4522.3, 0, 37, 'g4B', { b: 14 }); k.wall(127.1, 4522.3, 131.2, 4537.8, 0, 37, 'g4B', { b: 5 }); k.cap(P, 37, 'gravel');
    [[153.6, 4528.8], [131.2, 4537.8], [147.7, 4514.1]].forEach(function (c) { k.lathe(c[0], c[1], [[0.85, 0], [0.85, 0.5], [0.72, 0.6], [0.72, 32.6]], 8, 'g4P'); });
    [[151, 4527.2], [149.6, 4523.2], [147.9, 4518.6], [144.5, 4531], [138.6, 4533.3], [134, 4535], [148.4, 4529.4]].forEach(function (c) { var h = 2.4 + r() * 2.2; k.lathe(c[0], c[1], [[0.3, 37], [1, 37.7], [0.7, 37 + h * 0.6], [0, 37 + h]], 6, r() < 0.5 ? 'vIvy' : 'vIvy1'); });
  }, detail: function (k) { g408(k, [131.2, 4537.8], [153.6, 4528.8], 5, true); g408(k, [153.6, 4528.8], [147.7, 4514.1], 3, true); k.at(); } });

  // ------------------------------------------------------------------ 2 White Street
  V.wallset('gt', 'brickbuff', '#c6c0b3', '#c9c6bd'); F('gtRoof', '#34383c', { tex: 'tar', jw: 0.5, jh: 0.28 }); F('gtTrim', '#74837c');
  D.white2 = { c: [567.2, 4564.7], l: [[0, 9.9, [565.8, 4559.5, 565.4, 4569.8, 571.7, 4570, 572.2, 4559.8]]] };
  L.town('white2', { near: 100, shell: function (k) {
    var P = L.wound(D.white2.l[0][2]), G = [[0, 6.3], [-1.9, 8.8], [-5.15, 9.9], [-8.4, 8.8], [-10.3, 6.3]], i, l; k.hull(P, 0, 6.3); k.hull(L.wound([566.2, 4561.5, 566, 4568, 571.4, 4568.2, 571.6, 4561.7]), 6, 9.2); k.hull(L.wound([572.4, 4554.5, 566, 4554.2, 565.8, 4559.5, 572.2, 4559.8]), 0, 3.2);
    l = V.front(k, [565.4, 4569.8], [571.7, 4570]); wall(k, 0.3, l - 0.3, 3.2, 6.3, 'hgtG', 3); wall(k, 0, 0.3, 3.2, 6.3, 'hgtP'); wall(k, l - 0.3, l, 3.2, 6.3, 'hgtP'); V.shop(k, 0, l, 3.2, { c: 'grey', d: 0 }, false); V.run(k, -0.1, l, 5.95, [[0, 0], [0.12, 0.05], [0.22, 0.3], [0.22, 0.42], [0, 0.45]], 'hgtP');
    for (i = 0; i < 4; i++) k.quad([-0.1, G[i][1], G[i][0]], [l + 0.05, G[i][1], G[i][0]], [l + 0.05, G[i + 1][1], G[i + 1][0]], [-0.1, G[i + 1][1], G[i + 1][0]], 'gtRoof', PU);
    [[0, -1], [l, 1]].forEach(function (e) { k.poly(G.map(function (p) { return [e[0], p[1], p[0]]; }), 'hgtP', { n: [e[1], 0, 0] }); }); [0.29, 0.72].forEach(function (u) { V.dormer(k, l * u, 6.75, 1.25, 1.75, -1.0, 'tblack', { d: 2.6, ped: 0.55 }); }); k.box(l - 0.5, -5.2, 0.8, 1.2, 9, 11, 'hgtP', PU);
    l = V.front(k, [565.8, 4559.5], [565.4, 4569.8]); wall(k, 0, l, 3.2, 6.3, 'hgtP'); V.shop(k, 0, l, 3.2, { c: 'grey', d: 5 }, false);
    [[2.2, 3.8], [5.2, 3.8], [8.2, 3.8], [3.6, 6.7], [6.7, 6.7]].forEach(function (q) { k.quad([q[0] - 0.42, q[1], 0.03], [q[0] + 0.42, q[1], 0.03], [q[0] + 0.42, q[1] + 1.65, 0.03], [q[0] - 0.42, q[1] + 1.65, 0.03], 'vSash', { u: 0 }); V.slab(k, q[0] - 0.55, q[0] + 0.55, q[1] - 0.14, q[1], 0.12, 'hgtP'); });
    k.at(); k.wall(571.7, 4570, 572.2, 4559.8, 0, 6.3, 'hgtP', P0); k.wall(572.2, 4559.8, 565.8, 4559.5, 0, 6.3, 'hgtP', P0); l = V.front(k, [566, 4554.2], [565.8, 4559.5]); V.shop(k, 0, l, 3.2, { c: 'red', name: 'WINE' }, false); k.at(); k.wall(572.4, 4554.5, 566, 4554.2, 0, 3.2, 'hgtP', P0); k.wall(572.2, 4559.8, 572.4, 4554.5, 0, 3.2, 'hgtP', P0); k.cap(L.wound([572.4, 4554.5, 566, 4554.2, 565.8, 4559.5, 572.2, 4559.8]), 3.2, 'vTar');
  }, detail: function (k) {
    var l = V.front(k, [565.4, 4569.8], [571.7, 4570]), i; V.shop(k, 0, l, 3.2, { c: 'grey', d: 0 }, true); for (i = 0; i < 3; i++) { var x = 0.3 + (i + 0.5) * (l - 0.6) / 3; V.slab(k, x - 0.7, x + 0.7, 3.72, 3.86, 0.12, 'hgtP', { under: true }); } l = V.front(k, [565.8, 4559.5], [565.4, 4569.8]); V.shop(k, 0, l, 3.2, { c: 'grey', d: 5 }, true);
    l = V.front(k, [566, 4554.2], [565.8, 4559.5]); V.shop(k, 0, l, 3.2, { c: 'red', name: 'WINE' }, true); V.sign(k, 1.2, 4.2, 3.35, 4.3, 0.2, 'vBlack', RP.t('WINE & SPIRITS'), 'neonRed', { h: 0.42 }); k.at();
  } });

  // ------------------------------------------------------------------ 115 Chambers Street
  F('bkS', '#a5a69f', { jw: 1.6, jh: 0.8 }); F('bkD', '#24272a', { rough: 0.35 }); F('bkBr', '#5f4630', { rough: 0.45, metal: 0.4 });
  D.chambers115 = { c: [610.3, 5060.2], l: [[0, 15, [601.7, 5078.6, 602.6, 5055.3, 618.1, 5055.9, 617.2, 5079.2]]] };
  L.town('chambers115', { near: 110, shell: function (k) {
    var P = L.wound(D.chambers115.l[0][2]), l, m, i; k.hull(P, 0, 13); k.wall(602.6, 5055.3, 601.7, 5078.6, 0, 13, 'vParty', P0); k.wall(617.2, 5079.2, 618.1, 5055.9, 0, 13, 'vParty', P0); k.wall(618.1, 5055.9, 602.6, 5055.3, 0, 13, 'vRear', { b: 3 }); k.cap(P, 13, 'vTar');
    l = V.front(k, [601.7, 5078.6], [617.2, 5079.2]); m = l / 2; wall(k, 0, m - 3.5, 0, 11, 'bkS'); wall(k, m + 3.5, l, 0, 11, 'bkS'); wall(k, m - 3.5, m + 3.5, 10.2, 11, 'bkS'); wall(k, 0, l, 11, 15, 'bkS'); k.wall(0, -0.6, l, -0.6, 12.8, 15, 'bkS', P0); k.quad([0, 15, 0], [l, 15, 0], [l, 15, -0.6], [0, 15, -0.6], 'bkS', P0);
    k.quad([m - 3.5, 0, -1.4], [m + 3.5, 0, -1.4], [m + 3.5, 10.2, -1.4], [m - 3.5, 10.2, -1.4], 'bkD', P0); [[-3.5, 1], [3.5, -1]].forEach(function (q) { var x = m + q[0]; k.quad(q[1] > 0 ? [x, 0, 0] : [x, 0, -1.4], q[1] > 0 ? [x, 0, -1.4] : [x, 0, 0], q[1] > 0 ? [x, 10.2, -1.4] : [x, 10.2, 0], q[1] > 0 ? [x, 10.2, 0] : [x, 10.2, -1.4], 'bkS', P0); });
    [-2.6, 2.6].forEach(function (u) { k.lathe(m + u, -0.45, [[0.72, 0.15], [0.72, 0.6], [0.58, 0.85], [0.48, 9.2]], 14, 'bkS'); k.box(m + u, -0.45, 1.5, 1.1, 9.2, 10.2, 'bkS', PU); }); V.slab(k, 0, l, 0, 0.8, 0.2, 'bkS'); V.run(k, 0, l, 10.9, [[0, 0], [0.15, 0.1], [0.15, 0.5], [0, 0.55]], 'bkS'); V.run(k, 0, l, 12.9, [[0, 0], [0.2, 0.3], [0.75, 0.6], [0.8, 1], [0, 1.1]], 'bkS');
  }, detail: function (k) {
    var l = V.front(k, [601.7, 5078.6], [617.2, 5079.2]), m = l / 2, i, z = -1.38; for (i = 0; i < 40; i++) V.slab(k, (i + 0.25) * l / 40, (i + 0.75) * l / 40, 13.1, 13.4, 0.4, 'bkS', { under: true }); for (i = 0; i < 9; i++) k.box(m - 3.4 + i * 0.85, z, 0.07, 0.08, 0.2, 10.2, 'vIron', P0); for (i = 1; i < 9; i++) k.box(m, z, 7, 0.08, i * 1.15, i * 1.15 + 0.07, 'vIron', P0);
    [-1, 1].forEach(function (e) { k.box(m + e * 1.35, z + 0.1, 0.35, 0.3, 0, 4.3, 'bkS', P0); V.disc(k, m + e * 5.6, 8.3, 0.75, 0.05, 'bkS', 16); k.tube(Array.apply(null, Array(13)).map(function (v, j) { return [m + e * 5.6 + Math.cos(j * Math.PI / 6) * 0.75, 8.3 + Math.sin(j * Math.PI / 6) * 0.75, 0.07]; }), 0.07, 4, 'bkS'); k.quad([m + e * 5.6 - 0.6, 0.15, 0.03], [m + e * 5.6 + 0.6, 0.15, 0.03], [m + e * 5.6 + 0.6, 2.5, 0.03], [m + e * 5.6 - 0.6, 2.5, 0.03], 'bkBr', P0); [-1, 1].forEach(function (d) { k.lathe(m + e * 2.6 + d * 0.55, 0.1, [[0.02, 9.25], [0.26, 9.3], [0.26, 9.75], [0.02, 9.8]], 8, 'bkS'); }); });
    k.box(m, z + 0.15, 3.3, 0.5, 4.3, 5, 'bkS', PU); k.quad([m - 1.1, 0.15, z + 0.06], [m + 1.1, 0.15, z + 0.06], [m + 1.1, 4.1, z + 0.06], [m - 1.1, 4.1, z + 0.06], 'bkBr', P0); V.text(k, RP.t('HEALTH CENTER'), m, 11.75, 0.75, 0.04, 'vIron', { w: 1.2 }); k.at();
  } });

  // ------------------------------------------------------------------ 8 Thomas Street
  F('t8B', '#7d4038', { tex: 'brick' }); F('t8Y', '#94784c'); F('t8D', '#5c4c36'); F('t8C', '#6b5f5c', { rough: 0.4 }); F('t8S', '#3d4146'); S('t8W', { kind: 5, tex: 'brick', wall: '#7d4038', bay: 1.85, fh: 5.2, w: 1.28, h: 4.05, sill: 0.3, n: 1, px: 1, py: 2, fr: 0.09, mu: '#cfc7b0', dep: 0.4, bl: 0.3, e: 0 }); S('t8w', { bay: 0.78, fh: 2.3, w: 0.52, h: 1.55, sill: 0.3, px: 1, py: 1, dep: 0.3 }, 't8W');
  D.thomas8 = { c: [786.5, 4904.1], l: [[0, 19.4, [782.7, 4915.8, 783.4, 4892.2, 790.4, 4892.4, 789.7, 4916]]] };
  function t8(k) { return V.front(k, [790.4, 4892.4], [783.4, 4892.2]); }
  L.town('thomas8', { near: 100, shell: function (k) {
    var P = L.wound(D.thomas8.l[0][2]), l, m, a = 0.72; k.hull(P, 0, 19); k.wall(783.4, 4892.2, 782.7, 4915.8, 0, 19.2, 'vParty', P0); k.wall(789.7, 4916, 790.4, 4892.4, 0, 19.2, 'vParty', P0); k.wall(782.7, 4915.8, 789.7, 4916, 0, 19.2, 'vRear', { fl: 5, b: 3 }); k.cap(P, 19, 'vTar');
    l = t8(k); m = l / 2; k.wall(l, 0, 0, 0, 0, 4.4, 'icreamG', { n: 3, fl: 1, e: 0.4, t: 0.6 }); wall(k, 0, a, 4.4, 19.4, 't8B'); wall(k, l - a, l, 4.4, 19.4, 't8B'); wall(k, a, l - a, 4.4, 9.9, 't8W', 3); wall(k, a, l - a, 9.9, 15.2, 't8W', 3); wall(k, a, l - a, 15.2, 17.7, 't8w', 7); wall(k, a, l - a, 17.7, 19.4, 't8D');
    V.run(k, 0, l, 4.1, [[0, 0], [0.35, 0.15], [0.35, 0.6], [0, 0.75]], 't8Y'); V.run(k, 0, l, 9.8, [[0, 0], [0.2, 0.1], [0.2, 0.4], [0, 0.5]], 't8Y'); V.run(k, 0, l, 18.9, [[0, 0], [0.5, 0.35], [0.55, 0.8], [0, 0.9]], 't8D');
    k.poly([[0.3, 19.6, 0], [l - 0.3, 19.6, 0], [m, 22.7, 0]], 't8B'); k.poly([[l - 0.3, 19.6, -0.4], [0.3, 19.6, -0.4], [m, 22.7, -0.4]], 't8B'); [[0, 19.6, m, 23], [m, 23, l, 19.6]].forEach(function (q) { k.quad([q[0], q[1], 0.35], [q[2], q[3], 0.35], [q[2], q[3], -3.5], [q[0], q[1], -3.5], 't8S', PU); V.stroke(k, q[0], q[1] - 0.05, q[2], q[3] - 0.15, 0.3, 0.36, 't8D'); });
    [0.35, l - 0.35].forEach(function (x) { k.box(x, 0.15, 0.7, 0.7, 19.2, 20.6, 't8Y', PU); k.lathe(x, 0.15, [[0.4, 20.6], [0.3, 21], [0, 21.5]], 8, 't8D'); });
  }, detail: function (k) {
    var l = t8(k), m = l / 2, a = 0.72, w = (l - 2 * a) / 3, i, x; [[4.4, 9.9, 5.5 / 5.2], [9.9, 15.2, 5.3 / 5.2]].forEach(function (f, r) { var ww = 1.28 * w / 1.85, y = f[0] + 4.35 * f[2] - ww / 2; for (i = 0; i < 3; i++) { x = a + (i + 0.5) * w; V.ring(k, x, y, ww, 0.42, 0.16, 't8Y', { n: 8, inner: false }); k.poly([[x - 0.42, y + ww / 2 + 0.3, 0.17], [x + 0.42, y + ww / 2 + 0.3, 0.17], [x, y + ww / 2 + 0.85, 0.17]], 't8Y'); }
      for (i = 0; i <= 3; i++) { x = a + i * w; k.lathe(x, 0.14, [[0.2, f[0] + 0.35], [0.2, f[0] + 0.6], [0.13, f[0] + 0.7], [0.13, y - 0.4], [0.24, y - 0.05], [0.24, y + 0.1]], 8, 't8C'); k.box(x, 0.12, 0.52, 0.4, y - 0.12, y + 0.12, 't8Y', PU); k.box(x, 0.12, 0.5, 0.4, f[0] + 0.1, f[0] + 0.42, 't8Y', PU); } });
    for (i = 0; i <= 7; i++) k.lathe(a + i * (l - 2 * a) / 7, 0.1, [[0.09, 15.5], [0.09, 16.7], [0.16, 16.95]], 6, 't8C'); V.slab(k, 0, l, 15.1, 15.4, 0.22, 't8Y', { under: true }); V.slab(k, 0, l, 17.5, 17.8, 0.22, 't8Y', { under: true }); for (i = 0; i < 9; i++) V.slab(k, a + (i + 0.2) * (l - 2 * a) / 9, a + (i + 0.8) * (l - 2 * a) / 9, 18, 18.6, 0.12, 't8Y', { under: true });
    [0, l - a].forEach(function (x) { for (i = 0; i < 6; i++) V.slab(k, x, x + a, 5.4 + i * 1.9, 5.75 + i * 1.9, 0.07, 't8Y', { under: true }); }); V.disc(k, m, 20.8, 0.55, 0.03, 't8S', 14); V.ring(k, m, 20.8, 1.1, 0.24, 0.1, 't8Y', { n: 8, inner: false }); k.tube(Array.apply(null, Array(9)).map(function (v, j) { return [m + Math.cos(Math.PI + j * Math.PI / 8) * 0.67, 20.8 + Math.sin(Math.PI + j * Math.PI / 8) * 0.67, 0.08]; }), 0.12, 4, 't8Y'); k.at();
  } });

  // ------------------------------------------------------------------ 287 Broadway
  F('b7R', '#3b3f4b', { tex: 'tar', jw: 0.4, jh: 0.25 }); D.bway287 = { c: [798.1, 5039.6], l: [[0, 26.9, [782.7, 5046.1, 783, 5039, 813.2, 5040.2, 812.9, 5047.3]]] };
  var B7 = [[[812.9, 5047.3], [813.2, 5040.2], 3], [[813.2, 5040.2], [783, 5039], 13]];
  function b7(e, i) { return { a: e[0], b: e[1], H: 23.2, st: 5, g: 4.8, n: e[2], t: 'v', c: 'sand', d: 287 + i, k: i ? 3 : 0, esc: false }; }
  L.town('bway287', { near: 110, shell: function (k) {
    var P = L.wound(D.bway287.l[0][2]), Q = [782.7, 5046.1, 782.95, 5040.3, 811.9, 5041.4, 811.65, 5047.3]; k.hull(P, 0, 23.2); k.wall(782.7, 5046.1, 812.9, 5047.3, 0, 26.8, 'vParty', P0); k.wall(783, 5039, 782.7, 5046.1, 0, 26.8, 'vRear', { fl: 6, b: 2 }); B7.forEach(function (e, i) { V.iron(k, b7(e, i), false); }); k.at(); k.cap(L.wound(Q), 26.8, 'vTar');
    B7.forEach(function (e) { var l = V.front(k, e[0], e[1]), w = l / e[2], i; k.quad([0, 23.2, -0.2], [l, 23.2, -0.2], [l, 26.8, -1.3], [0, 26.8, -1.3], 'b7R', P0); V.slab(k, 0, l, 26.7, 27, 0.1, 'isandP', { z: -1.3, under: true }); for (i = 0; i < e[2]; i++) if (e[2] < 5 || i % 2 === 0) V.dormer(k, (i + 0.5) * w, 23.4, 1.25, 2.1, -0.15, 'isandP', { d: 1.3, ped: 0.5 }); });
  }, detail: function (k) { B7.forEach(function (e, i) { V.iron(k, b7(e, i), true); }); k.at(); } });

  // ------------------------------------------------------------------ 108 Chambers Street
  S('c8G', { kind: 1, tex: 'stucco', wall: '#4c3f38', bay: 2.7, fh: 3.62, w: 2.35, h: 3.2, sill: 0.2, n: 3, px: 1, py: 1, mw: 0.07, mu: '#1f2224', dep: 0.35, gl: '#b9cdd6', f0: 0.3, bl: 0.4, e: 0.15, rough: 0.7 }); S('c8P', { kind: 0 }, 'c8G');
  D.chambers108 = { c: [642.1, 5109.8], l: [[0, 26.6, [638.6, 5121.9, 639.3, 5099, 646.7, 5099.2, 645.9, 5122.1]], [26.6, 31.4, [639.2, 5120, 639.8, 5101.5, 645, 5101.7, 644.4, 5120.2]]] };
  L.town('chambers108', { near: 110, shell: function (k) {
    var P = L.wound(D.chambers108.l[0][2]), Q = L.wound(D.chambers108.l[1][2]), r = RP.M.rng(108); k.hull(P, 0, 26.6); k.hull(Q, 26.6, 31.4); k.wall(639.3, 5099, 638.6, 5121.9, 0, 26.6, 'c8P', P0); k.wall(638.6, 5121.9, 645.9, 5122.1, 0, 26.6, 'c8G', { fl: 7 });
    [[[646.7, 5099.2], [639.3, 5099], 3], [[645.9, 5122.1], [646.7, 5099.2], 8]].forEach(function (e, m) { var l = V.front(k, e[0], e[1]), i, w = l / e[2], y, d; wall(k, 0, l, 0, 4.88, 'c8G', e[2]); for (i = 0; i < 6; i++) { y = 4.88 + i * 3.62; d = i % 2 ? w * 0.18 : 0; if (d) wall(k, 0, d, y, y + 3.62, 'c8P'); wall(k, d, l, y, y + 3.62, 'c8G', i % 2 ? e[2] - (m ? 0 : 0) : e[2]); V.slab(k, 0, l, y - 0.18, y + 0.18, 0.22, 'c8P', { under: true }); } V.slab(k, 0, l, 26.4, 27.5, 0.1, 'c8P', { under: true }); });
    k.at(); k.cap(P, 26.6, 'gravel'); k.prism(Q, 26.6, 31, 'c8G', { fl: 1 }); k.cap(Q, 31, 'gravel'); [[640, 5099.9], [642.3, 5100], [644.8, 5100.1], [646, 5104], [645.7, 5111], [645.4, 5117]].forEach(function (c) { var h = 1 + r() * 0.9; k.lathe(c[0], c[1], [[0.4, 26.7], [0.85, 27.5], [0.6, 27 + h], [0, 27.5 + h]], 6, r() < 0.5 ? 'vIvy' : 'vIvy1'); });
  } });

  // ------------------------------------------------------------------ the Corbin Building, 13 John Street
  (function () {
    S('cbA', { kind: 5, tex: 'stucco', wall: '#98693f', bay: 5, fh: 13.6, w: 3.7, h: 12.9, sill: 0.35, n: 1, px: 3, py: 8, fr: 0.24, mu: '#7d2f28', dep: 0.6, gl: '#a9b6bb', bl: 0.3, e: 0, rough: 0.8 }); S('cbT', { bay: 4.5, fh: 11.4, w: 2.7, h: 10.7, py: 7 }, 'cbA'); S('cbG', { bay: 5, fh: 7, w: 3.9, h: 6.1, sill: 0.05, py: 3, wall: '#6f4d3d', mu: '#2b2c2b', bl: 0, lit: 2 }, 'cbA'); S('cbD', { bay: 1.5, fh: 3.5, w: 0.95, h: 2.6, sill: 0.5, px: 1, py: 2, fr: 0.07, dep: 0.4 }, 'cbA');
    S('cbS', { kind: 1, tex: 'stone', wall: '#6f4d3d', bay: 4.5, fh: 3.5, w: 3.1, h: 2.3, sill: 0.65, n: 3, mw: 0.28, px: 1, py: 2, fr: 0.07, mu: '#6d2c26', dep: 0.35, gl: '#a9b6bb', bl: 0.35, e: 0, rough: 0.88 }); S('cbB', { tex: 'stucco', wall: '#98693f', bay: 2.2, w: 1.35, h: 2.2, n: 1, px: 2 }, 'cbS'); S('cbH', { kind: 1, tex: 'stucco', wall: '#2c302e', bay: 4.5, fh: 7, w: 3.95, h: 6.1, sill: 0.3, n: 1, px: 3, py: 3, mu: '#232625', dep: 0.4, bl: 0, lit: 2.4, e: 0, rough: 0.6 }, 'cbS');
    F('cbO', '#98693f'); F('cbN', '#6f4d3d', { tex: 'stone', jw: 1.1, jh: 0.5 }); F('cbR', '#6b3a2c', { tex: 'tar', jw: 0.4, jh: 0.3 });
    var A = [802.7, 5592.6], B = [802.2, 5599.1], C = [850.3, 5610.6], E = [851.2, 5599.3], W = 6.6, HP = 37.4, HM = 34.5;
    function pav(k, x0, x1, near) {   // an end house: one great arch, then pairs and threes of small windows
      var w = x1 - x0, m = (x0 + x1) / 2, i, y;
      if (!near) { wall(k, x0, x1, 0, 7, 'cbG', 1); wall(k, x0, x1, 7, 20.6, 'cbA', 1); wall(k, x0, x1, 20.6, 24.1, 'cbB', 2); wall(k, x0, x1, 24.1, 27.8, 'cbD', 2); wall(k, x0, x1, 27.8, 31.4, 'cbD', 3); wall(k, x0, x1, 31.4, 34.6, 'cbB', 3); wall(k, x0, x1, 34.6, HP, 'cbO'); return; }
      V.ring(k, m, 6.15 - 0.39 * w, 0.78 * w, 0.55, 0.12, 'cbN', { n: 10, inner: false }); V.ring(k, m, 20.25 - 0.37 * w, 0.74 * w, 0.75, 0.2, 'cbO', { n: 12, inner: false, key: true });
      [7.35, 11.6].forEach(function (Y) { [x0, x1 - w * 0.13].forEach(function (x) { V.slab(k, x, x + w * 0.13, Y, Y + 3.9, 0.14, 'cbN', { top: false }); }); });
      [x0 + 0.35, x1 - 0.35].forEach(function (x) { V.slab(k, x - 0.35, x + 0.35, 20.9, 34.4, 0.16, 'cbO', { top: false }); }); for (i = 0; i < 2; i++) V.ring(k, x0 + (i + 0.5) * w / 2, 24.1 + 3.27 - w * 0.158, w * 0.317, 0.3, 0.12, 'cbO', { n: 6, inner: false }); for (i = 0; i < 3; i++) V.ring(k, x0 + (i + 0.5) * w / 3, 27.8 + 3.18 - w * 0.105, w * 0.21, 0.24, 0.12, 'cbO', { n: 6, inner: false });
      for (i = 0; i <= 3; i++) k.lathe(Math.max(x0 + 0.5, Math.min(x1 - 0.5, x0 + i * w / 3)), 0.12, [[0.16, 28.2], [0.12, 28.4], [0.12, 29.9], [0.2, 30.2]], 6, 'cbN'); void y;
    }
    function john(k, near) {
      var l = V.front(k, B, C), a = W, b = l - W, n = 8, w = (b - a) / n, i, x, y;
      pav(k, 0, a, near); pav(k, b, l, near);
      if (!near) { wall(k, a, b, 0, 7, 'cbH', n); wall(k, a, b, 7, 14, 'cbS', n, 2); wall(k, a, b, 14, 17.6, 'cbD', n * 3); wall(k, a, b, 17.6, 29, 'cbT', n); wall(k, a, b, 29, 32.4, 'cbD', n * 3); wall(k, a, b, 32.4, HM, 'cbO'); V.slab(k, a, b, 3.6, 4.1, 1.7, 'vIron', { under: true }); return l; }
      for (i = 0; i < n; i++) { x = a + (i + 0.5) * w; V.ring(k, x, 17.6 + 11.05 - w * 0.3, w * 0.6, 0.55, 0.2, 'cbO', { n: 10, inner: false, key: true }); [7.35, 10.85].forEach(function (Y) { V.slab(k, x - w * 0.38, x + w * 0.38, Y + 0.02, Y + 0.24, 0.14, 'cbN', { under: true }); }); }
      for (i = 0; i <= n; i++) { x = a + i * w; V.slab(k, x - 0.42, x + 0.42, 7.3, 13.8, 0.14, 'cbN', { top: false }); V.half(k, Math.max(a + 0.3, Math.min(b - 0.3, x)), 0.26, 17.9, 26.6, 'cbO', { cap: 0.5, foot: 0.4 }); } for (i = 0; i <= n * 3; i++) k.lathe(a + i * w / 3, 0.1, [[0.13, 14.4], [0.09, 14.6], [0.09, 16], [0.17, 16.25]], 5, 'cbN');
      return l;
    }
    var BAND = [[6.7, 0.35, 'cbN'], [13.8, 0.25, 'cbO'], [17.3, 0.3, 'cbO'], [20.4, 0.25, 'cbO'], [28.8, 0.3, 'cbO']];
    L.town('corbin', { local: false, near: 130, high: 38, shell: function (k) {
      var P = L.wound(D.corbin.l[0][2]), ends = [], i; k.flood = ['#ffd9a8', 0.6, 0.5, 0, 38]; k.hull(P, 0, HM);
      var l = V.front(k, A, B); pav(k, 0, l, false); l = V.front(k, C, E); pav(k, 0, l, false); l = john(k, false);
      [[A, B], [B, C], [C, E]].forEach(function (e, j) { var n = V.front(k, e[0], e[1]); BAND.forEach(function (q) { if (q[0] === 13.8 && j !== 1) return; if (q[0] === 13.8) V.run(k, W, n - W, q[0], [[0, 0], [q[1], 0.15], [q[1], 0.45], [0, 0.55]], q[2]); else V.run(k, 0, n, q[0], [[0, 0], [q[1], 0.15], [q[1], 0.45], [0, 0.55]], q[2]); }); if (j === 1) { V.run(k, W, n - W, 32.6, [[0, 0], [0.25, 0.3], [0.9, 0.8], [1, 1.5], [0, 1.7]], 'cbO'); [[0, W], [n - W, n]].forEach(function (q) { V.run(k, q[0], q[1], 34.8, [[0, 0], [0.25, 0.4], [0.95, 1.1], [1.05, 2], [0, 2.4]], 'cbO'); }); } else V.run(k, 0, n, 34.8, [[0, 0], [0.25, 0.4], [0.95, 1.1], [1.05, 2], [0, 2.4]], 'cbO'); });
      // the flat roof; the end houses stand three metres higher
      k.at(); k.cap(P, HM, 'gravel'); k.wall(847.1, 5598.9, 802.7, 5592.6, 0, HM, 'vRear', { fl: 9, b: 9 }); k.wall(851.2, 5599.3, 847.2, 5598.9, 0, HP, 'vRear', { fl: 9, b: 1 });
      var u = [(C[0] - B[0]) / l, (C[1] - B[1]) / l]; [[A, B, 1], [E, C, -1]].forEach(function (e) { var p = e[0], q = e[1], r = [q[0] + u[0] * W * e[2], q[1] + u[1] * W * e[2]], s = [p[0] + u[0] * W * e[2], p[1] + u[1] * W * e[2] * (e[2] > 0 ? 0.6 : 1)], Q = L.wound([p[0], p[1], q[0], q[1], r[0], r[1], s[0], s[1]]); k.prism(Q, HM, HP, 'cbO', { plain: true }); k.cap(Q, HP, 'cbR'); });
      for (i = 0; i < 1; i++) void ends; k.flood = null;
    }, detail: function (k) {
      var l = V.front(k, A, B), i, n; pav(k, 0, l, true); l = V.front(k, C, E); pav(k, 0, l, true); l = john(k, true); n = Math.round((l - 2 * W) / 0.9); for (i = 0; i < n; i++) V.slab(k, W + (i + 0.25) * 0.9, W + (i + 0.72) * 0.9, 33.1, 33.7, 0.8, 'cbO', { under: true }); [[0, W], [l - W, l]].forEach(function (q) { for (i = 0; i < 7; i++) V.slab(k, q[0] + (i + 0.25) * W / 7, q[0] + (i + 0.72) * W / 7, 35.4, 36.1, 0.85, 'cbO', { under: true }); }); k.at();
    } });
  })();

  // ------------------------------------------------------------------ 90 Maiden Lane
  D.maiden90 = { c: [1127.9, 5853.4], l: [[0, 16.2, [1115.2, 5869, 1119.1, 5829.7, 1137.1, 5832.9, 1134.1, 5860.2, 1131.9, 5859.7, 1128.8, 5871.3]]] }; F('m9W', '#c4c3bd', { jw: 0.6, jh: 3.4 });
  (function () {
    var a = [1137.1, 5832.9], b = [1119.1, 5829.7], q = [0, 0.2, 0.8, 1].map(function (t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }), H = 12.7;
    function part(i) { return { a: q[i], b: q[i + 1], H: H, st: 3, g: 4.5, n: i === 1 ? 5 : 3, t: i === 1 ? 'c' : 'v', c: 'white', d: 90 + i, k: 0, esc: false }; }
    L.town('maiden90', { near: 100, shell: function (k) {
      var P = L.wound(D.maiden90.l[0][2]), l, i, w; k.hull(P, 0, 16); k.prism(P, 0, 16.2, 'vRear', { each: function (i, x0, z0, x1, z1) { return Math.max(z0, z1) < 5834 ? false : null; } }); for (i = 0; i < 3; i++) V.iron(k, part(i), false); k.at(); k.cap(P, 16, 'vTar');
      l = V.front(k, a, b); k.quad([0, H - 0.1, -0.1], [l, H - 0.1, -0.1], [l, 16.2, -0.9], [0, 16.2, -0.9], 'm9W', P0); V.slab(k, 0, l, 16.1, 16.4, 0.15, 'iwhiteP', { z: -0.9, under: true }); [0.1, 0.9].forEach(function (t) { V.dormer(k, l * t, H, 2.5, 2.3, 0.05, 'iwhiteP', { n: 3, d: 1, ped: 0.6 }); }); w = l * 0.6 / 5; for (i = 0; i < 5; i++) V.dormer(k, l * 0.2 + (i + 0.5) * w, H, 1.2, 2.1, -0.05, 'iwhiteP', { d: 1, ped: 0.45 });
    }, detail: function (k) { for (var i = 0; i < 3; i++) V.iron(k, part(i), true); k.at(); } });
  })();

  // ------------------------------------------------------------------ 1 Hanover Square
  S('hnW', { kind: 1, tex: 'stucco', wall: '#7f6b60', bay: 4.6, fh: 5, w: 1.55, h: 3, sill: 0.8, n: 1, px: 2, py: 3, fr: 0.07, mu: '#3b322d', dep: 0.3, bl: 0.4, e: 0.7, rough: 0.85 }); F('hnP', '#7f6b60', { rough: 0.85 }); F('hnT', '#6f5d53', { rough: 0.85 });
  (function () {
    var c = D.hanover1.c, Q = [[-0.7, -21], [-10.7, 15.1], [9.8, 21.1], [19, -12]].map(function (p) { return [c[0] + p[0], c[1] + p[1]]; }), N = [8, 5, 7, 5];
    function side(k, i, near) {
      var l = V.front(k, Q[i], Q[(i + 1) % 4]), n = N[i], w = l / n, j, x;
      if (!near) { wall(k, 0, l, 0, 1.6, 'hnT'); wall(k, 0, l, 1.6, 6.6, 'hnW', n); wall(k, 0, l, 6.6, 11.2, 'hnW', n); wall(k, 0, l, 11.2, 14.9, 'hnX', n); wall(k, 0, l, 14.9, 16.5, 'hnP'); V.run(k, 0, l, 1.4, [[0, 0], [0.18, 0.05], [0.18, 0.3], [0, 0.4]], 'hnT'); V.run(k, 0, l, 6.7, [[0, 0], [0.22, 0.1], [0.22, 0.35], [0, 0.45]], 'hnT'); V.run(k, 0, l, 15, [[0, 0], [0.2, 0.3], [0.9, 0.7], [1, 1.3], [0, 1.6]], 'hnT'); return; }
      for (j = 0; j < n; j++) {
        x = (j + 0.5) * w; if (i === 0 && (j === 3 || j === 4)) { if (j === 4) continue; } else { V.slab(k, x - 1.25, x + 1.25, 5.65, 5.95, 0.42, 'hnT', { under: true }); V.stroke(k, x - 1.25, 5.95, x, 6.35, 0.2, 0.36, 'hnT'); V.stroke(k, x, 6.35, x + 1.25, 5.95, 0.2, 0.36, 'hnT'); }
        [j, j].forEach(function (q, z) { if (z && !(i === 0 && j === 3)) return; var X = (q + z + 0.5) * w; V.slab(k, X - 1.2, X + 1.2, 10.55, 10.8, 0.45, 'hnT', { under: true }); k.poly([[X - 1.3, 10.8, 0.4], [X + 1.3, 10.8, 0.4], [X, 11.4, 0.4]], 'hnT'); V.slab(k, X - 1.1, X + 1.1, 7.15, 7.4, 0.2, 'hnT', { under: true }); V.slab(k, X - 1, X + 1, 11.75, 11.95, 0.2, 'hnT', { under: true }); V.slab(k, X - 1, X + 1, 14.0, 14.2, 0.18, 'hnT', { under: true }); });
      }
      for (j = 0; j < l / 0.8; j++) V.slab(k, j * 0.8 + 0.2, j * 0.8 + 0.5, 15.2, 15.65, 0.6, 'hnT', { under: true });
      if (i === 0) { x = l / 2; k.quad([x - 1.1, 0.7, 0.05], [x + 1.1, 0.7, 0.05], [x + 1.1, 4.4, 0.05], [x - 1.1, 4.4, 0.05], 'door'); [-2.7, -1.6, 1.6, 2.7].forEach(function (e) { k.lathe(x + e, 1.5, [[0.36, 0.7], [0.28, 1], [0.24, 5], [0.4, 5.5]], 9, 'hnT'); }); }
    }
    S('hnX', { fh: 3.7, h: 2.1, sill: 0.8, py: 2 }, 'hnW');
    L.town('hanover1', { near: 130, shell: function (k) {
      var P = L.wound(D.hanover1.l[0][2].map(function (v, i) { return Math.abs(v) > 500 ? v : D.hanover1.c[i & 1] + v / 10; })), i, l; k.hull(P, 0, 16.5); k.flood = ['#ffe3b8', 0.6, 0.4, 0, 18]; for (i = 0; i < 4; i++) side(k, i, false); k.at(); k.cap(P, 16.4, 'gravel');
      l = V.front(k, Q[0], Q[1]); k.box(l / 2, 1, 7, 2, 0, 0.7, 'hnT', P0); k.box(l / 2, 1, 6.6, 2, 5.5, 6.6, 'hnT', PU); k.balustrade(l / 2 - 3.2, l / 2 + 3.2, 1.9, 6.6, 0.9, 'hnT'); [-2.15, 2.15].forEach(function (x) { k.solid2(l / 2 + x, 1.4, 1.5, 0.8, 0, 6.6); }); k.flood = null;
    }, detail: function (k) { for (var i = 0; i < 4; i++) side(k, i, true); k.at(); } });
  })();

  // ------------------------------------------------------------------ 7 State Street and the church beside it
  S('snW', { kind: 1, tex: 'brick', wall: '#7d4437', bay: 2.6, fh: 4.9, w: 1.15, h: 2.5, sill: 0.9, n: 1, px: 3, py: 6, fr: 0.05, mu: '#e6e1d4', dep: 0.12, bl: 0.3, e: 0.6 }); F('snB', '#7d4437', { tex: 'brick' }); F('snC', '#ddd8ca'); F('snS', '#aaa598', { tex: 'stone' });
  L.town('seton', { near: 130, shell: function (k) {
    var c = D.seton.c, q = function (a) { return a.map(function (v, i) { return c[i & 1] + v / 10; }); }, i, l, x;
    var CH = q([-103, -69, -82, 115, 28, 106, 22, -75]), HO = q([22, -75, 28, 106, 95, 108, 160, 74, 81, -68]), BK = q([-14, -102, -94, -247, 13, -179, 81, -68, 22, -75]), R = q([28, 106, 35, 142, 99, 144, 186, 102, 160, 74, 95, 108]);
    k.hull(CH, 0, 11); k.hull(HO, 0, 16); k.hull(BK, 0, 6); k.flood = ['#ffe9c4', 0.6, 0.5, 0, 19];
    k.prism(CH, 0, 11, 'snB'); k.cap(CH, 10.6, 'gravel'); k.cornice(CH, 10.2, [[0, 0], [0.35, 0.3], [0.35, 0.6], [0, 0.8]], 'snC'); k.prism(HO, 0, 1.2, 'snS'); k.prism(HO, 1.2, 15.9, 'snW', { fl: 3 }); k.cap(HO, 15.9, 'gravel'); k.cornice(HO, 15, [[0, 0], [0.4, 0.4], [0.4, 0.8], [0, 0.9]], 'snC'); k.prism(BK, 0, 6.6, 'snB'); k.cap(BK, 6.4, 'gravel');
    k.prism(R, 0, 1.2, 'snS', { top: 'snS' }); k.hull(R, 0, 1.2); k.cap(R, 5.5, 'snC', { down: true }); k.prism(R, 5.5, 6, 'snC', { top: 'snC' }); k.cap(R, 14.7, 'snC', { down: true }); k.prism(R, 14.7, 15.9, 'snC', { top: 'gravel' }); k.cornice(R, 15.2, [[0, 0], [0.35, 0.4], [0.35, 0.7], [0, 0.8]], 'snC');
    q([38, 138, 66, 140, 97, 140, 126, 126, 154, 112, 181, 99]).forEach(function (v, n, W) { if (n & 1) { x = W[n - 1]; k.lathe(x, v, [[0.3, 1.2], [0.26, 5.1], [0.36, 5.5]], 9, 'snC'); k.lathe(x, v, [[0.3, 6], [0.22, 14], [0.38, 14.7]], 9, 'snC'); k.solid(x, v, 0.3, 0.3, 1.2, 5.5); } });
    // the church's front: a gable that stands a little forward, a stepped foot of brick and the belfry on it
    l = V.front(k, [CH[2], CH[3]], [CH[4], CH[5]]); x = l * 0.5; wall(k, 0, l, 0, 0.01, 'snS');
    V.slab(k, 0, l, 0, 1.2, 0.12, 'snS'); V.slab(k, x - 2.9, x + 2.9, 0, 10.2, 0.35, 'snB'); V.slab(k, x - 3.1, x + 3.1, 10.1, 10.7, 0.6, 'snC', { under: true }); k.poly([[x - 3.1, 10.7, 0.4], [x + 3.1, 10.7, 0.4], [x, 12.5, 0.4]], 'snB'); [[-1, 0], [0, 1]].forEach(function (e) { V.stroke(k, x + e[0] * 3.3, e[0] ? 10.7 : 12.6, x + e[1] * 3.3, e[1] ? 10.7 : 12.6, 0.35, 0.62, 'snC'); k.quad([x + e[0] * 3.3, e[0] ? 10.8 : 12.7, 0.6], [x + e[1] * 3.3, e[1] ? 10.8 : 12.7, 0.6], [x + e[1] * 3.3, e[1] ? 10.8 : 12.7, -4], [x + e[0] * 3.3, e[0] ? 10.8 : 12.7, -4], 'snS', PU); });
    k.box(x, -1.7, 3.6, 3.4, 10.6, 13.2, 'snB', { top: 'snC' }); k.box(x, -1.7, 3, 3, 13.2, 14, 'snC', { top: 'snC' }); k.box(x, -1.7, 2.4, 2.4, 14, 17.2, 'snC', P0); k.box(x, -1.7, 3, 3, 17.2, 17.7, 'snC', { under: true, top: 'snC' }); k.box(x, -1.7, 2, 2, 17.7, 18.3, 'snC', { top: 'snC' }); k.lathe(x, -1.7, [[1.3, 18.3], [0.7, 18.9], [0, 19.2]], 8, 'snC'); k.box(x, -1.7, 0.14, 0.14, 19.1, 21, 'snG', P0); k.box(x, -1.7, 1, 0.14, 20.1, 20.25, 'snG', PU);
    k.flood = null;
  }, detail: function (k) {
    var c = D.seton.c, l = V.front(k, [c[0] - 8.2, c[1] + 11.5], [c[0] + 2.8, c[1] + 10.6]), x = l * 0.5, i;
    k.quad([x - 0.9, 1.2, 0.42], [x + 0.9, 1.2, 0.42], [x + 0.9, 4, 0.42], [x - 0.9, 4, 0.42], 'door'); [-1.25, 1.25].forEach(function (e) { V.slab(k, x + e - 0.35, x + e + 0.35, 1.2, 4.3, 0.6, 'snS'); }); V.slab(k, x - 1.9, x + 1.9, 4.3, 4.8, 0.75, 'snS', { under: true }); V.ring(k, x, 7.3, 1.5, 0.3, 0.55, 'snC', { n: 10, key: true }); [-0.9, 0.9].forEach(function (e) { V.slab(k, x + e - 0.15, x + e + 0.15, 5.1, 7.3, 0.55, 'snC'); }); k.poly([[x - 0.75, 5.1, 0.37], [x + 0.75, 5.1, 0.37], [x + 0.75, 7.4, 0.37], [x, 8.05, 0.37], [x - 0.75, 7.4, 0.37]], 'snS'); k.lathe(x, 0.6, [[0.35, 4.8], [0.3, 5.3], [0.22, 6.5], [0.12, 6.75], [0.16, 6.95], [0, 7.15]], 8, 'snC');
    for (i = 0; i < 3; i++) k.box(x, 0.6 + i * 0.4, 3.4 + i * 0.7, 1.2 + i * 0.8, 0, 1.2 - i * 0.4, 'snS', P0);
    [1.35, l - 1.35].forEach(function (e) { k.quad([e - 0.45, 5.6, 0.04], [e + 0.45, 5.6, 0.04], [e + 0.45, 7.8, 0.04], [e - 0.45, 7.8, 0.04], 'snL'); V.slab(k, e - 0.6, e + 0.6, 7.8, 8.05, 0.12, 'snC', { under: true }); V.slab(k, e - 0.6, e + 0.6, 5.4, 5.6, 0.15, 'snC', { under: true }); V.slab(k, e - 0.5, e + 0.5, 3, 4.2, 0.08, 'snC'); });
    V.front(k, [c[0] - 8.2, c[1] + 11.5], [c[0] + 2.8, c[1] + 10.6]); k.quad([x - 0.6, 14.4, -0.46], [x + 0.6, 14.4, -0.46], [x + 0.6, 16.6, -0.46], [x - 0.6, 16.6, -0.46], 'snV'); k.balustrade(0, l, 0.1, 11, 0.8, 'snC'); k.at();
    [[4.3, 14, 9.9, 14.1], [9.9, 14.1, 18.2, 10]].forEach(function (e) { var L2 = V.front(k, [c[0] + e[0], c[1] + e[1]], [c[0] + e[2], c[1] + e[3]]); k.balustrade(0, L2, 0, 15.9, 0.9, 'snC'); k.balustrade(0, L2, 0, 6, 0.9, 'snI'); if (e[0] > 5) for (i = 0; i < 3; i++) k.box(L2 / 2, 0.8 + i * 0.35, 2.6, 1 + i * 0.7, 0, 1.2 - i * 0.4, 'snS', P0); }); k.at();
  } });
  F('snL', '#c9c6b4', { rough: 0.4 }); F('snV', '#8a8a84'); F('snI', '#23262a', { rough: 0.5 }); F('snG', '#b8923f', { rough: 0.35, metal: 0.7 });
})();
