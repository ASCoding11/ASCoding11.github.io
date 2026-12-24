/*
 * The river side of Kips Bay after open photographs (credits/eastside.md), as one sees it from the FDR Drive and its footbridge at 25th Street: Bellevue's tall block with its square windows, the open car decks
 * under Waterside Plaza, the public baths' brown brick and half-round windows, the round garage on the water at 23rd Street and the gas station in front of it.
 * Uses the pieces of eastsidephoto2.js; must load after chelsea-east.js, chelsea-more.js and eastsidephoto5.js.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, O = RP.East, M = O.more, Q = O.photo, at = Q.at, rect = Q.rect, tex = Q.tex, U = { under: true }, P0 = { plain: true }, PI = Math.PI;
  function skin(n, o) { if (L.S[n]) Object.assign(L.S[n], o); }
  function wrap(id, shell, detail) { var b = L.by[id]; if (!b) return; var s = b.shell, d = b.detail; if (shell) b.shell = function (k) { s.apply(this, arguments); k.at(); shell(k); k.at(); }; if (detail) b.detail = function (k) { if (d) d.apply(this, arguments); k.at(); detail(k); k.at(); }; }

  // ------------------------------------------------------------------ Bellevue's block of 1973: precast frames, a square window deep in each; in pairs between broad piers on the north and south, one by one on the east and west; two floors of louvres halfway up
  skin('bvH', { bay: 3.08, w: 2.15, h: 2.15, sill: 0.85, n: 2, mw: 0.08, dep: 0.5, px: 1, py: 1, wall: '#8d8372', mu: '#4a4f50', bl: 0.3, e: 0.6 }); skin('bvW', { wall: '#8d8372' });
  S('erMech', { kind: 1, bay: 3.08, fh: 3.73, w: 2.15, h: 3, sill: 0.35, n: 1, dep: 0.4, px: 1, py: 9, fr: 0.06, tex: 'concrete', wall: '#8d8372', mu: '#6f675a', gl: '#24282a', bl: 0, e: 0, lit: 0, f0: 0.02 }); tex('erPier', 'concrete', '#978d7c');
  wrap('bellevue', function (k) {
    var y0 = 9, T = 94.8, m0 = y0 + 3.73 * 13, m1 = m0 + 3.73 * 2, i, x;
    [['s', 1865.4, 1433.2, 37], ['n', 1865.4, 1353, 37], ['e', 1902.4, 1393.1, 40.1], ['w', 1828.4, 1393.1, 40.1]].forEach(function (f, j) {
      at(k, f[0], f[1], f[2]); var w = f[3], n = Math.round(2 * w / 3.08), b = 2 * w / n; k.quad([-w, m0, 0.05], [w, m0, 0.05], [w, m1, 0.05], [-w, m1, 0.05], 'erMech', { fl: 2 }); V.slab(k, -w, w, 8.4, 9.3, 0.55, 'erPier', U);
      for (i = 0; i <= n; i += 2) { x = -w + i * b; V.slab(k, Math.max(-w, x - (j < 2 ? 0.75 : 0.22)), Math.min(w, x + (j < 2 ? 0.75 : 0.22)), 9, T, 0.32, 'erPier', { top: false }); }
    });
  });

  // ------------------------------------------------------------------ Waterside Plaza: dark brown brick; along the service road three open decks for cars, a row of slots, a row of windows in pairs
  skin('wt', { wall: '#4a3a31', w: 1.5, span: 1, sp: '#2f2b29', bl: 0.35 }); skin('wtQ', { wall: '#4a3a31' });
  tex('erBrick', 'brickold', '#46372f'); tex('erDeck', 'concrete', '#39322d'); tex('erLine', 'stucco', '#b29a3c');
  M.esFdrdrive25c = { door: 1, body: function (k, d) {
    var zb = 1540.5, za = 1443.8, w = (zb - za) / 2, n = 13, b = 2 * w / n, i, x, j;
    k.prism(L.wound([1961.7, za, 1974.5, za, 1974.5, zb, 1961.7, zb]), 0, 14.5, 'erDeck', { top: false }); k.at(); k.prism(L.wound([1961.7, za + 0.05, 1974.55, za + 0.05, 1974.55, zb + 0.05, 1961.7, zb + 0.05]), 0, 14.5, 'erBrick', { sides: [0, 1, 2], top: false }); k.at(); k.prism(L.wound([1958.5, za, 1974.5, za, 1974.5, zb, 1958.5, zb]), 14.5, 19, 'erBrick', { top: 'gravel' }); k.at(); k.prism(L.wound([1959.6, 1430.4, 1974.5, 1430.4, 1974.5, za, 1959.6, za]), 0, 13.8, 'erBrick', { top: 'gravel' }); k.at(); E.solid(k, d.t, 185);
    at(k, 'w', 1958.5, (za + zb) / 2); [[4.7, 6.1], [7.7, 9], [11.9, 13.4]].forEach(function (y) { V.slab(k, -w, w, y[0], y[1], 0, 'erBrick', { z0: -3.2, under: true }); }); V.slab(k, -w, w, 14.4, 14.5, 0, 'erBrick', { z0: -3.2, under: true });
    for (i = 0; i <= n; i++) { x = Math.max(-w + 0.55, Math.min(w - 0.55, -w + i * b)); V.slab(k, x - 0.55, x + 0.55, 0, 14.5, 0.02, 'erBrick', { z0: i === 0 || i === n ? -3.2 : -1.1, top: false }); if (i === n) break; for (j = 1; j < 4; j++) V.slab(k, x + j * b / 4 - 0.2, x + j * b / 4 + 0.2, 13.4, 14.5, 0, 'erBrick', { z0: -1.1, top: false }); [-1, 1].forEach(function (s) { var c = -w + (i + 0.5) * b + s * 1.05; rect(k, c - 0.85, c + 0.85, 15.6, 17.6, 0.03, 'vSashK', true); }); }
    k.at();
  }, detail: function (k) {
    var w = 48.35, n = 13, b = 2 * w / n, i; at(k, 'w', 1958.5, 1492.15);
    for (i = 0; i < n; i++) { var c = -w + (i + 0.5) * b; V.slab(k, c - 2.05, c + 2.05, 15.4, 15.6, 0.12, 'erBrick', U); V.slab(k, c - 0.13, c + 0.13, 15.6, 17.6, 0.08, 'erBrick'); [4.62, 7.62 + 4.2, 14.32].forEach(function (y) { if (y > 14) return; V.slab(k, c - 1.1, c + 1.1, y - 0.06, y, -1.6, 'glowwhite', { z0: -1.85, under: true }); }); [-1.3, 1.3].forEach(function (s) { k.lathe(c + s, 0.7, [[0.09, 0], [0.09, 0.95], [0, 1]], 6, 'erLine'); }); if (i % 3 === 1) [0, 1].forEach(function (f) { car(k, c - 1.1, -2.1, f ? 9.05 : 6.15, ['esDark', 'chrome', 'egNavy', 'esAC'][(i + f) % 4]); }); }
    V.slab(k, w - 6.3, w - 5.1, 0.6, 4.4, 0.35, 'esDark'); 'PARK'.split('').forEach(function (t, j) { V.text(k, t, w - 5.7, 3.7 - j * 0.62, 0.45, 0.38, 'vWhite', { w: 1 }); }); V.text(k, 'WATERSIDE PLAZA', 0, 5.15, 0.55, 0.05, 'vWhite', { w: 1 }); k.at();
  } };
  function car(k, x, z, y, s) { k.box(x, z, 4.3, 1.7, y + 0.28, y + 0.85, s, P0); k.box(x - 0.15, z, 2.3, 1.5, y + 0.85, y + 1.4, 'esDark', P0); }
  S('erRib', { kind: 1, bay: 5, fh: 4.05, w: 4.3, h: 1.6, sill: 1.35, n: 4, mw: 0.07, dep: 0.25, px: 1, py: 1, tex: 'brickold', wall: '#46372f', mu: '#3a3633', bl: 0.3, e: 0 });
  M.esFdrdrive25b = { body: function (k, d) { d.t.forEach(function (t) { k.prism(L.wound(t[2]), t[0], t[1], 'erRib', { fl: Math.max(1, Math.round((t[1] - t[0]) / 4.05)), top: 'gravel' }); }); k.at(); E.solid(k, d.t, 185); } };
  O.towers({ esFdrdrive25c: 'b #5a443a #3a3633 | Grey 4 | noshops', esFdrdrive25b: 'b #5a443a #3a3633 | Grey 4 | noshops' });
  // the school next to it: long bands, and the white bubble over the tennis courts on its roof
  tex('erBub', 'stucco', '#c9cbc8', { rough: 0.6 });
  M.esFdrdrive24 = Object.assign({}, M.esFdrdrive24, { body: function (k, d, q) {
    d.t = d.t.filter(function (t) { return !(t[0] > 18 && t[2][0] < 2040); }).concat([[18.6, 22.1, [2070.7, 1607.4, 2091.8, 1607.4, 2091.8, 1566.4, 2070.7, 1566.4]], [18.6, 22.1, [2042.7, 1574.8, 2048.9, 1574.8, 2048.9, 1587.2, 2051.7, 1591.2, 2051.7, 1596.6, 2042.7, 1596.6]]]); O.shell(k, d, q);   // (the records take the bubble for two more floors)
  }, shell: function (k) { var i, j, a, b, x0 = 2034, x1 = 2071, zc = 1607.2, r = 9.4, y = 18.4, X = [x0, x0 + 3, x0 + 8, x1 - 8, x1 - 3, x1], F = [0.02, 0.72, 1, 1, 0.72, 0.02], p = function (j, t) { return [X[j], y + Math.sin(t) * 7.6 * F[j], zc + Math.cos(t) * r * (0.55 + 0.45 * F[j])]; }; k.at(); for (j = 0; j < 5; j++) for (i = 0; i < 8; i++) { a = PI * i / 8; b = PI * (i + 1) / 8; k.quad(p(j, a), p(j + 1, a), p(j + 1, b), p(j, b), 'erBub', P0); } } });

  // ------------------------------------------------------------------ the public baths: browner brick, half-round windows with cream sashes on the long walls, small square ones in the low wing, green doors, a brick stack
  skin('al', { wall: '#573730' }); skin('alW', { kind: 0, wall: '#573730' }); skin('alR', { wall: '#87918c' }); tex('erVerd', 'stucco', '#6f9a8b', { rough: 0.6 });
  function baths(k, near) {
    [['n', 1900.35, 1682, [-6.4, 0, 6.4]], ['s', 1900.35, 1732.2, [-6.4, 0, 6.4]], ['e', 1910.9, 1689.4, [0]], ['e', 1910.9, 1724.7, [0]]].forEach(function (f) {
      at(k, f[0], f[1], f[2]); f[3].forEach(function (x) { if (!near) { Q.half(k, x, 3.3, 4.2, 0.03, 'esDark'); V.slab(k, x - 2.5, x + 2.5, 3.02, 3.3, 0.22, 'alP', U); return; } V.ring(k, x, 3.3, 4.2, 0.42, 0.14, 'alP', { n: 10, inner: false, key: true }); [-1.3, -0.5, 0.5, 1.3].forEach(function (q) { V.stroke(k, x + q, 3.3, x + q, 3.3 + Math.sqrt(4.41 - q * q) - 0.05, 0.1, 0.07, 'alC'); }); V.stroke(k, x - 1.85, 4.25, x + 1.85, 4.25, 0.1, 0.07, 'alC'); });
      if (!near) V.slab(k, f[3].length > 1 ? -10.5 : -7.3, f[3].length > 1 ? 10.5 : 7.3, 7, 7.45, 0.12, 'alP', U);
    });
    [['n', 1920.2, 1696.9, 9.3], ['s', 1920.2, 1717.1, 9.3], ['e', 1929.5, 1707, 10.1]].forEach(function (f) { at(k, f[0], f[1], f[2]); for (var x = -f[3] + 2.2; x < f[3] - 1; x += 3.6) [2.1, 5.3].forEach(function (y) { Q.hole(k, near, x, y, 1.15, 1.5, { t: 'alP', g: 'vSash' }); }); });
    k.at(); if (!near) { k.box(1917, 1692, 2.4, 2.4, 0, 17, 'al', P0); k.box(1917, 1692, 2.9, 2.9, 16.2, 17.2, 'alP', { plain: true, under: true }); k.solid(1917, 1692, 1.2, 1.2, 0, 17); k.box(1902.5, 1707.1, 17, 2.4, 14.4, 15.5, 'alR', { plain: true }); }
    else { at(k, 'w', 1881.5, 1707.2); [-9, 9].forEach(function (u) { rect(k, u - 0.72, u + 0.72, 1.62, 3.8, 0.04, 'erVerd'); [-0.36, 0.36].forEach(function (q) { [1.9, 2.55, 3.2].forEach(function (y) { rect(k, u + q - 0.2, u + q + 0.2, y, y + 0.45, 0.06, 'esDark'); }); }); [-1, 1].forEach(function (q) { V.slab(k, u + q * 0.86 - 0.13, u + q * 0.86 + 0.13, 1.6, 4.4, 0.12, 'erVerd'); }); k.poly([[u - 1.35, 4.42, 0.14], [u + 1.35, 4.42, 0.14], [u, 5.2, 0.14]], 'erVerd', { n: [0, 0, 1] }); V.text(k, u > 0 ? 'WOMEN' : 'MEN', u, 3.95, 0.24, 0.14, 'esIvory', { w: 1 }); }); k.at(); }
  }
  wrap('asserLevy', function (k) { baths(k, false); }, function (k) { baths(k, true); });

  // ------------------------------------------------------------------ the City's garage on the water at 23rd Street (1949): a white drum with open ramps, a round lookout and a block on top, behind it decks clad in grey-blue tin with an orange stripe
  tex('erWhite', 'concrete', '#b3aa98'); tex('erTin', 'stucco', '#5d686b', { rough: 0.6, metal: 0.2 }); tex('erRibT', 'stucco', '#4a5457', { rough: 0.6 }); tex('erOrange', 'stucco', '#b8512f'); tex('erBlock', 'brickbuff', '#93826f'); tex('erGreenC', 'stucco', '#2f6b4c', { rough: 0.5 });
  S('erLook', { kind: 1, bay: 1.15, fh: 2.6, w: 1.03, h: 2.4, sill: 0.1, n: 1, dep: 0.04, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#c4c2ba', mu: '#c4c2ba', bl: 0, e: 0, lit: 1.4, f0: 0.12 });
  function drum(k, cx, cz, r, y0, y1, a0, a1, n, s, o) { for (var i = 0; i < n; i++) { var a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, p = function (t, q, y) { return [cx + Math.sin(t) * q, y, cz + Math.cos(t) * q]; }; k.quad(p(a, r, y0), p(b, r, y0), p(b, r, y1), p(a, r, y1), s, o && o.win ? { win: false } : P0); if (o && o.deep) { k.quad(p(a, r, y1), p(b, r, y1), p(b, r - o.deep, y1), p(a, r - o.deep, y1), s, P0); k.quad(p(a, r - o.deep, y0), p(b, r - o.deep, y0), p(b, r, y0), p(a, r, y0), s, P0); } } }
  M.esMarginal = { door: 1, body: function (k, d) {
    var x0 = 2038.5, x1 = 2124.4, z0 = 1697.4, z1 = 1736.6, P = L.wound([x0, z0, x1, z0, x1, z1, x0, z1]); k.prism(P, -1.2, 11.6, 'erTin', { top: 'gravel' }); k.at(); k.parapet(P, 11.6, 1.2, 'erWhite'); k.at(); k.cornice(P, 12, [[0.06, 0], [0.06, 0.36]], 'erOrange'); k.at(); E.solid(k, d.t, 185);
    [[2039.9, -PI, 0], [2123.3, 0, PI]].forEach(function (q) { var c = q[0], a = q[1], b = q[2], w = a < 0, i; drum(k, c, 1716.8, 11, 0, 11.4, a, b, 14, 'erDeck'); [[4, 6], [7.7, 9.4], [11, 13]].forEach(function (y) { drum(k, c, 1716.8, 14.2, y[0], y[1], a, b, 18, 'erWhite', { deep: 3.2 }); }); for (i = 0; i <= 6; i++) { var t = a + (b - a) * i / 6 + (i === 0 ? 0.06 : i === 6 ? -0.06 : 0); k.at(c + Math.sin(t) * 13.7, 1716.8 + Math.cos(t) * 13.7, t); k.box(0, 0, 0.8, 0.7, -0.5, 11, 'erWhite', P0); } k.at(); if (w) drum(k, c, 1716.8, 13.4, 0, 4, -PI / 2 - 0.3, -PI / 2 + 0.3, 5, 'erBlock'); });
    drum(k, 2039.9, 1716.8, 6.2, 11, 13.9, -PI, PI, 18, 'erWhite'); drum(k, 2039.9, 1716.8, 6, 13.9, 16.5, -PI, PI, 18, 'erLook', { win: 1 }); k.lathe(2039.9, 1716.8, [[6, 16.5], [7.4, 16.5], [7.4, 16.9], [0, 17]], 18, 'erWhite'); k.box(2042, 1716.8, 7, 6.6, 16.9, 20.4, 'erBlock', { plain: true, top: 'gravel' }); k.tube([[2039, 20.3, 1716.8], [2039, 28, 1716.8]].map(function (p) { return [p[0], p[1], p[2]]; }), 0.07, 5, 'esWhite');
  }, detail: function (k) {
    var ring = function (t, y, h, st, s, r) { t.split('').forEach(function (c, i) { if (c === ' ') return; var a = -PI / 2 + (i - (t.length - 1) / 2) * st; k.at(2039.9 + Math.sin(a) * r, 1716.8 + Math.cos(a) * r, a); V.text(k, c, 0, y, h, 0.05, s, { w: 1.2 }); }); k.at(); }, i, x;
    ring('DEPARTMENT OF MARINE & AVIATION  CITY OF NEW YORK', 11.5, 0.75, 0.053, 'esDark', 14.25); ring('GULL', 8.1, 0.85, 0.075, 'erOrange', 14.25); ring('GARAGE', 4.7, 0.6, 0.06, 'esDark', 14.25);
    k.at(2026.5, 1716.8, -PI / 2); rect(k, -1.5, 1.5, 0.15, 3, 0.05, 'esPane'); V.sign(k, 3.2, 6.6, 2.6, 3.8, -0.4, 'esDark', 'PARKING', 'vWhite', { h: 0.45 }); k.at();
    [['s', 2081.45, 1736.6], ['n', 2081.45, 1697.4]].forEach(function (f) { at(k, f[0], f[1], f[2]); for (x = -42.6; x < 42.9; x += 1.2) V.slab(k, x - 0.13, x + 0.13, -1, 11.9, 0.07, 'erRibT', { noEnds: true, top: false }); }); k.at();
    [[1699.9, 'MARINA'], [1733.8, 'PARKING']].forEach(function (p) { at(k, 'w', 2038.5, p[0]); for (x = -2; x <= 2.1; x += 1.0) V.slab(k, x - 0.1, x + 0.1, 0, 11.9, 0.07, 'erRibT', { noEnds: true, top: false }); p[1].split('').forEach(function (c, j) { V.text(k, c, 0.3, 10.2 - j * 1.05, 0.7, 0.12, 'vWhite', { w: 1.1 }); }); k.at(); });
    k.at(2039, 1716.8, -PI / 2); E.flag(k, 0, 26, 0, 3.4, 'us', { tilt: 0.05 }); k.at(); for (i = 0; i < 9; i++) { k.at(2050 + i * 7.6, i % 2 ? 1704 : 1727, PI / 2); car(k, 0, 0, 11.65, ['esDark', 'chrome', 'egNavy', 'esRustRed', 'esIvory'][i % 5]); } k.at();
  } };

  // ------------------------------------------------------------------ the gas station between the garage and the drive: a white roof on four posts, two rows of pumps, a hut with green awnings
  L.add('esGas', { x: 2042, z: 1752, near: 120, high: 5, local: true, shell: function (k) {
    k.at(2042.2, 1757, 0.69); k.box(0, 0, 13.6, 13, 4.7, 5.6, 'esWhite', { plain: true, under: true, top: 'gravel' }); k.box(0, 0, 13.7, 13.1, 4.85, 5.48, 'erGreenC', P0); [[-4, -3.6], [4, -3.6], [-4, 3.6], [4, 3.6]].forEach(function (p) { k.box(p[0], p[1], 0.4, 0.4, 0, 4.7, 'esWhite', P0); }); k.at();
    k.at(2037.3, 1741, 0.69); k.box(0, 0, 6.4, 4.4, 0, 3.1, 'esWhite', { plain: true, top: 'gravel' }); k.box(0, 0, 6.8, 4.8, 3.1, 3.5, 'erGreenC', { plain: true, under: true, top: 'gravel' }); k.at(); k.solid(2037.3, 1741, 3, 2.8, 0, 3.5);
  }, detail: function (k) {
    var i; k.at(2042.2, 1757, 0.69); [-3.6, 3.6].forEach(function (z) { k.box(0, z, 10, 1.1, 0.02, 0.2, 'egDeck', P0); [-2.1, 2.1].forEach(function (x) { k.box(x, z, 0.95, 0.6, 0.2, 2, 'esWhite', P0); k.box(x, z, 0.99, 0.64, 1.75, 2.05, 'erGreenC', P0); [-1, 1].forEach(function (s) { k.box(x - 0.1, z + s * 0.31, 0.4, 0.03, 1.25, 1.6, 'esDark', P0); k.tube([[x + 0.52, 1.5, z + s * 0.2], [x + 0.72, 0.7, z + s * 0.25], [x + 0.54, 0.55, z + s * 0.2]], 0.03, 4, 'esDark'); }); }); k.box(0, z, 8, 0.3, 4.62, 4.7, 'glowwhite', P0); });
    k.at(2042.2, 1757, 0.69 - PI / 2); V.text(k, 'LAST GASP', 0, 4.98, 0.38, 6.95, 'vWhite', { w: 1.2 }); k.at(2042.2, 1757, 0.69); V.text(k, 'GAS', 0, 4.98, 0.38, 6.62, 'vWhite', { w: 1.2 });
    [0, -PI / 2].forEach(function (a, j) { var w = j ? 2.2 : 3.2, d = j ? 3.2 : 2.2; k.at(2037.3, 1741, 0.69 + a); k.quad([-w, 2.3, d + 1.1], [w, 2.3, d + 1.1], [w, 3.05, d + 0.02], [-w, 3.05, d + 0.02], 'erGreenC', { plain: true, two: true }); rect(k, -w + 0.5, w - 1.5, 1, 2.3, d + 0.03, 'esPane'); rect(k, w - 1.2, w - 0.3, 0.1, 2.2, d + 0.03, 'esDark'); V.text(k, j ? 'COFFEE' : 'SNACKS', 0, 3.17, 0.24, d + 0.22, 'vWhite', { w: 1 }); });
    k.at(2030.5, 1748.5, 0.69 - PI / 2); k.box(0, 0, 1.6, 0.2, 0, 3.4, 'esDark', P0); V.text(k, 'GAS', 0, 2.8, 0.38, 0.12, 'vWhite', { w: 1 }); ['3.99', '4.49', '4.89'].forEach(function (t, i) { V.text(k, t, 0, 2.1 - i * 0.55, 0.34, 0.12, 'glowwhite', { w: 1 }); }); k.at(); k.solid(2030.5, 1748.5, 0.5, 0.6, 0, 3.4);
  } });
})();
