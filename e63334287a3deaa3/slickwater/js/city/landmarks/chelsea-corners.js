/*
 * Corners of Chelsea and Gramercy that the City's survey (about 2014) knows wrongly or not at all, made by hand after photographs: three new apartment houses at 14th Street and Sixth
 * Avenue (stacked white cubes, round-cornered red brick, a stepped grey grid), the church of the Epiphany (1967) with its finned tower, the college's old building on 23rd Street; and the plants of two church gardens.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, D = L.D, PI = Math.PI, P0 = { plain: true }, PN = { plain: true, top: null }, U = { plain: true, under: true };
  // a rectangle with round corners r = [north-west, north-east, south-east, south-west]
  function round(x0, z0, x1, z1, r) {
    var P = []; [[x0, z0, 1, 1, PI], [x1, z0, -1, 1, 1.5 * PI], [x1, z1, -1, -1, 0], [x0, z1, 1, -1, 0.5 * PI]].forEach(function (c, i) { var q = r[i], a; if (!q) { P.push(c[0], c[1]); return; } for (a = 0; a <= 3; a++) P.push(c[0] + c[2] * q + Math.cos(c[4] + a * PI / 6) * q, c[1] + c[3] * q + Math.sin(c[4] + a * PI / 6) * q); }); return P;
  }

  // ------------------------------------------------------------------ north-west corner of 14th and Sixth (2022): two-storey cubes with white metal frames, stepping back to a peak
  S('cuF', { kind: 0, tex: 'stucco', wall: '#dfe2e2', rough: 0.4, metal: 0.15, grit: 0.25 }); S('cuG', { kind: 1, bay: 4.4, fh: 6.4, w: 4.3, h: 6.2, sill: 0.1, n: 1, dep: 0.05, px: 2, py: 2, fr: 0.05, tex: 'stucco', wall: '#c8cdce', mu: '#9ea5a8', gl: '#b4cadb', f0: 0.22, bl: 0.35, lit: 1.3, e: 0.15, rough: 0.4 }); S('cuW', { kind: 0, tex: 'stucco', wall: '#cdd0ce', jw: 2.6, jh: 3.2, grit: 0.4 });
  L.add('cubes14', {
    local: true, x: 245.7, z: 2424.7, near: 170, high: 44, cut: [[245.7, 2424.7, 3]],
    shell: function (k) {
      var x0 = 233.4, x1 = 257.9, z0 = 2409, z1 = 2440.4, H = 6.4, B = 4.2, w = (x1 - x0) / 5, d = (z1 - z0) / 6, top = [[0, 0, 5, 6], [0, 0, 5, 6], [0, 0, 5, 6], [0, 0, 5, 6], [0, 0, 4, 5], [0, 0, 3, 4]];
      k.prism([x0, z0, x1 - 0.8, z0, x1 - 0.8, z1 - 0.8, x0, z1 - 0.8], 0, B, 'cuG', { fl: 1 }); k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, B - 0.5, B + 0.1, 'cuF', U);
      top.forEach(function (t, i) { var y = B + i * H, X = x0 + t[2] * w - 1.1, Z = z0 + t[3] * d - 1.1; k.prism([x0, z0, X, z0, X, Z, x0, Z], y, y + H, 'cuW', { top: 'gravel', sides: [0, 3] }); k.prism([x0, z0, X, z0, X, Z, x0, Z], y, y + H, 'cuG', { sides: [1, 2], fl: 1 }); });
      // the cubes: [level, place along the front, how far it stands out]; the gaps between them are terraces
      function cube(x, y, wd, h, out) { var f = 0.32, b = wd / 2 - 0.1, z = out; k.box(x, z / 2 - 0.55, wd - 0.2, z + 1.1, y + h - f, y + h, 'cuF', U); k.box(x, z / 2 - 0.55, wd - 0.2, z + 1.1, y, y + f, 'cuF', U); [-1, 1].forEach(function (s) { k.box(x + s * (b - f / 2), z / 2 - 0.55, f, z + 1.1, y + f, y + h - f, 'cuF', PN); }); k.wall(x - b + f, z - 0.35, x + b - f, z - 0.35, y + f, y + h - f, 'cuG', { n: 1, fl: 1 }); }
      function face(x, z, yaw, n, u, C, set) { k.at(x, z, yaw); C.forEach(function (r, i) { r.split('').forEach(function (c, j) { if (c !== '.') cube((j + 0.5) * u - n * u / 2, B + i * H , u, H, c === '1' ? 0 : 0.9); }); }); k.at(); }
      face((x0 + x1) / 2, z1, 0, 5, w, ['11111', '1.112', '21.12', '.1211']); face(x1, (z0 + z1) / 2, PI / 2, 6, d, ['111111', '1.1121', '2.12.2', '11.12.']);
face(x0 + 2 * w, z1 - d, 0, 4, w, ['', '', '', '', '12.1']); face(x1 - w, z0 + 2.5 * d, PI / 2, 5, d, ['', '', '', '', '1.121']); face(x0 + 1.5 * w, z1 - 2 * d, 0, 3, w, ['', '', '', '', '', '.12']); face(x1 - 2 * w, z0 + 2 * d, PI / 2, 4, d, ['', '', '', '', '', '11.1']); k.box(x0 + 5, z0 + 9, 6, 11, B + 6 * H, B + 6 * H + 1.8, 'cuW', { top: 'gravel', plain: true });
    }
  });

  // ------------------------------------------------------------------ south-west corner (2025): dark orange brick and terracotta, every corner round, steps down from the avenue corner
  S('vr', { kind: 1, bay: 2.3, fh: 3.35, w: 1.35, h: 2.35, sill: 0.45, n: 1, dep: 0.32, px: 1, py: 1, tex: 'brick', wall: '#a4694c', mu: '#22302f', gl: '#9fb6bd', bl: 0.35, lit: 1.2, e: 0.5, sp: '#96472f' }); S('vrP', { kind: 0, tex: 'stucco', wall: '#8a4a34', rough: 0.6 }); S('vrG', { kind: 1, bay: 3.9, fh: 4.8, w: 3, h: 3.9, sill: 0.35, n: 2, dep: 0.5, px: 1, py: 2, tex: 'stucco', wall: '#8a4a34', mu: '#1f2826', bl: 0, lit: 3, e: 0.4 }, 'vr');
  L.add('redCorner14', {
    local: true, x: 239, z: 2486, near: 170, high: 41, cut: [[238.9, 2485.8, 3]],
    shell: function (k) {
      var x0 = 219.5, x1 = 258.3, z0 = 2470, z1 = 2501.6, G = 4.8, F = 3.35, st = function (P, a, b) { k.prism(P, G + a * F, G + b * F, 'vr', { fl: b - a }); D.band(k, P, G + b * F - 0.1, 'vrP', 0.3); k.cap(P, G + b * F, 'gravel'); k.parapet(P, G + b * F, 0.9, 'vrP'); };
      k.prism(k.rect(x0, z0, x1, z1), 0, G, 'vrG', { fl: 1 }); D.band(k, k.rect(x0, z0, x1, z1), G - 0.4, 'vrP', 0.45);
      st(round(x0 + 0.4, z0 + 0.6, x1 - 0.6, z1, [0, 0, 0, 0]), 0, 5); st(round(246.6, z0, x1, 2481.5, [1.5, 2.8, 1.5, 0]), 0, 11); st(round(231.4, z0, 244.8, 2486, [1.5, 1.5, 0, 0]), 0, 9); st(round(x0, z0, 229.8, 2484, [0, 1.5, 0, 0]), 0, 8); st(round(244, 2483.2, x1, 2493.4, [0, 1.5, 1.5, 0]), 0, 9); st(round(246, 2495, x1, z1, [0, 1.5, 0, 0]), 0, 6);
      st(round(224, z0 + 1.2, x1 - 1.2, 2492.6, [1.5, 0, 1.5, 0]), 5, 8); st(round(230, z0 + 1.4, x1 - 1.4, 2489, [1.5, 0, 1.5, 0]), 8, 10); k.prism(round(236, 2474, 253, 2486, [1.5, 1.5, 1.5, 1.5]), G + 10 * F, G + 11.7 * F, 'vrP', { top: 'gravel' });
    }
  });

  // ------------------------------------------------------------------ north-east corner (2022): grey brick, a strict grid of deep windows, terraces cut out of the corner from the seventh floor up
  S('fo', { kind: 1, bay: 2.9, fh: 3.3, w: 1.85, h: 2.45, sill: 0.4, n: 1, dep: 0.42, px: 1, py: 1, tex: 'brickold', wall: '#77746d', mu: '#3c4144', gl: '#a7bccb', bl: 0.35, lit: 1.2, e: 0.9, sp: '#6a6761' }); S('foP', { kind: 0, tex: 'brickold', wall: '#77746d' }); S('foG', { kind: 1, bay: 5.7, fh: 5.2, w: 4.5, h: 3.9, sill: 0.3, n: 3, dep: 0.4, px: 1, py: 2, mu: '#2b2f31', bl: 0, lit: 3 }, 'fo');
  L.add('greySteps14', {
    local: true, x: 299.6, z: 2424, near: 170, high: 42, cut: [[299.6, 2440.6, 3]],
    shell: function (k) {
      var x0 = 288, x1 = 311.1, z0 = 2406.5, z1 = 2440.6, G = 5.2, F = 3.3; k.prism(k.rect(x0, z0, x1, z1), 0, G, 'foG', { fl: 1 }); k.prism(k.rect(x0, z0, x1, z1), G, G + 6 * F, 'fo', { fl: 6, top: 'gravel' });
      [[2.9, 2.9], [5.8, 5.8], [5.8, 8.7], [8.7, 11.6], [11.6, 14.5]].forEach(function (s, i) { k.prism([x0, z0, x1, z0, x1, z1, x0 + s[0], z1, x0 + s[0], z1 - s[1], x0, z1 - s[1]], G + (6 + i) * F, G + (7 + i) * F, 'fo', { fl: 1, top: 'gravel' }); }); k.parapet([x0, z0, x1, z0, x1, z1, x0 + 11.6, z1, x0 + 11.6, z1 - 14.5, x0, z1 - 14.5], G + 11 * F, 1, 'foP'); k.prism(k.rect(299, 2409, 309, 2424), G + 11 * F, G + 12.2 * F, 'foP', { top: 'gravel' });
      k.box(x0 + 0.1, z1 - 0.1, 0.5, 0.5, G - 0.3, G, 'foP', P0);
    }
  });

  // ------------------------------------------------------------------ the church of the Epiphany, Second Avenue and 22nd Street: curved walls of dark brick without a window, tall glass in the folds, a cut-off drum, two fins and the cross
  S('ep', { kind: 0, tex: 'brickold', wall: '#6b5d4e', rough: 0.95, grit: 0.7 }); S('epG', { kind: 5, bay: 2.6, fh: 8.2, w: 1.7, h: 7.4, sill: 0.5, n: 1, px: 4, py: 8, dep: 0.3, tex: 'brickold', wall: '#6f665b', mu: '#23211f', gl: '#3d4a5a', bl: 0, lit: 2, e: 0.2 }); S('epC', { kind: 0, tex: 'concrete', wall: '#b5b0a5' }); S('epM', { kind: 0, tex: 'stucco', wall: '#3b3632', rough: 0.6 });
  var EP = [1359.8, 1875.1, 1362.7, 1876.2, 1362.7, 1884.7, 1373.7, 1884.8, 1373.6, 1886.3, 1369.7, 1886.2, 1369.7, 1891.9, 1382, 1891.9, 1382.1, 1886.3, 1388.4, 1886.4, 1389.5, 1890.1, 1405.3, 1885.1, 1405.4, 1877.6, 1406.7, 1877.5, 1406.7, 1872.5, 1400.2, 1872.4, 1400.2, 1867.4, 1401.7, 1866.9, 1401.4, 1861.9, 1396.9, 1861.8, 1396.1, 1863.2, 1391.5, 1863.2, 1391.4, 1860.7, 1387.2, 1860.6, 1387.2, 1853.7, 1386.1, 1853.4, 1386, 1851.1, 1384.7, 1851.1, 1384.7, 1849.8, 1379.1, 1849.8, 1379, 1853.5, 1376.3, 1853.5, 1376.2, 1864.7, 1361.2, 1864.6];
  L.add('epiphany', {
    x: 1390, z: 1864, local: true, near: 190, high: 30, cut: [[1387.5, 1867.6, 3]],
    shell: function (k) {
      var i, n = EP.length, a, X = 1393.6, Z = 1859.6, R = 3.3; for (i = 0; i < n; i += 2) { var x0 = EP[i], z0 = EP[i + 1], x1 = EP[(i + 2) % n], z1 = EP[(i + 3) % n], l = Math.hypot(x1 - x0, z1 - z0), fold = (i === 38 || i === 40 || i === 50 || i === 48 || i === 14 || i === 28); k.wall(x0, z0, x1, z1, 0, fold ? 10.5 : 12.1, fold ? 'epG' : 'ep', fold ? { fl: 1 } : null); if (fold) k.wall(x0, z0, x1, z1, 10.5, 12.1, 'epM'); } k.cap(EP, 12.1, 'gravel'); k.parapet(EP, 12.1, 0.5, 'ep');
      // the drum, its top cut on the slant and curling up; the fins stand behind it
      var N = 14, h = function (t) { return 17.6 + 2.8 * Math.pow(0.5 + 0.5 * Math.cos(t - 2.2), 1.5); }; for (i = 0; i < N; i++) { var t0 = i / N * 6.2832, t1 = (i + 1) / N * 6.2832, p = [X + Math.sin(t0) * R, Z + Math.cos(t0) * R], q = [X + Math.sin(t1) * R, Z + Math.cos(t1) * R]; k.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], h(t1), q[1]], [p[0], h(t0), p[1]], 'ep'); k.quad([p[0], h(t0), p[1]], [q[0], h(t1), q[1]], [X + (q[0] - X) * 0.8, h(t1) + 0.05, Z + (q[1] - Z) * 0.8], [X + (p[0] - X) * 0.8, h(t0) + 0.05, Z + (p[1] - Z) * 0.8], 'epC', P0); } k.cap([X - 2.3, Z - 2.3, X + 2.3, Z - 2.3, X + 2.3, Z + 2.3, X - 2.3, Z + 2.3], 17, 'epM');
      k.at(X - 1.2, Z + 1.6, -PI / 4 + PI); [[-1.9, 28.4, 1], [1.9, 29.6, -1]].forEach(function (f) { k.box(f[0], 0, 0.75, 4.2, 0, f[1] - 2.4, 'ep', P0); k.poly([[f[0] - 0.37, f[1] - 2.4, 2.1], [f[0] + 0.37, f[1] - 2.4, 2.1], [f[0] + 0.37, f[1], 2.1], [f[0] - 0.37, f[1] - 0.8, 2.1]], 'ep'); k.box(f[0], 1.2, 0.75, 1.8, f[1] - 2.4, f[1] - 0.9, 'ep', P0); }); k.box(0, 0.6, 0.34, 0.34, 12, 36.6, 'epM', P0); k.box(0, 0.6, 2.2, 0.32, 33.6, 33.95, 'epM', U); for (a = 14; a < 25; a += 2.6) k.box(0, 0.6, 3.1, 0.16, a, a + 0.18, 'epM', U); k.at(); k.solid(X, Z, 2.4, 2.4, 0, 18, 0.78);
      // a low wall round the corner garden
      [[1398.6, 1847.3, 16.6, 0.4], [1406.7, 1854.3, 0.4, 14.4]].forEach(function (b) { k.box(b[0], b[1], b[2], b[3], 0, 0.95, 'ep', P0); k.box(b[0], b[1], b[2] + 0.12, b[3] + 0.12, 0.95, 1.05, 'epC', U); k.solid(b[0], b[1], b[2] / 2, b[3] / 2, 0, 1.05); }); k.quad([1390.4, 0.55, 1861.5], [1406.5, 0.55, 1861.5], [1406.5, 0.55, 1847.5], [1390.4, 0.55, 1847.5], 'earth', P0);
    }
  });
  S('earth', { kind: 0, tex: 'stucco', wall: '#4a4030', rough: 1, grit: 1 }); S('turf', { kind: 0, tex: 'stucco', wall: '#46582f', rough: 1, grit: 1 });

  // ------------------------------------------------------------------ the college's old building, 23rd Street and Lexington (1929): grey-buff brick, an arched stone base, two wings with a court between, arcades at the top
  S('cb', { kind: 1, bay: 3.4, fh: 3.8, w: 2.3, h: 2.25, sill: 0.85, n: 2, dep: 0.3, px: 1, py: 2, tex: 'brickbuff', wall: '#a3937e', mu: '#2f3232', bl: 0.4, lit: 1.2, e: 0.9, sp: '#8f7f6b' }); S('cbP', { kind: 0, tex: 'stone', wall: '#b3a58f' }); S('cbQ', { kind: 0 }, 'cb');
  S('cbB', { kind: 5, bay: 5.4, fh: 8.6, w: 2.9, h: 6.4, sill: 1.1, n: 1, px: 3, py: 4, dep: 0.5, tex: 'stone', wall: '#b3a58f', mu: '#2f3232', bl: 0, lit: 2 }, 'cb'); S('cbS', { bay: 5.4, fh: 4.4, w: 1.5, h: 1.7, sill: 1.4, tex: 'stone', wall: '#b3a58f' }, 'cb'); S('cbA', { kind: 5, bay: 3.1, fh: 6.6, w: 1.9, h: 4.6, sill: 1, n: 1, px: 2, py: 4, dep: 0.45, bl: 0.2 }, 'cb');
  L.add('college23', {
    local: true, x: 1086.3, z: 1784, near: 180, high: 69, cut: [[1086.3, 1784, 3]],
    shell: function (k) {
      var A = [1061.8, 1767.2, 1116.6, 1767.2, 1116.6, 1797.4, 1079.8, 1797.8, 1079.8, 1803.2, 1061.8, 1803.2], W = [1061.8, 1767.4, 1079.6, 1767.4, 1079.6, 1775.4, 1098.9, 1775.4, 1098.9, 1767.4, 1116.6, 1767.4, 1116.6, 1797.4, 1099, 1797.4, 1099, 1795, 1079.8, 1795, 1079.8, 1803.2, 1061.8, 1803.2];
      k.prism(A, 0, 4.4, 'cbS', { fl: 1 }); k.prism(A, 4.4, 13.5, 'cbB', { fl: 1 }); k.cap(A, 13.5, 'gravel'); D.band(k, A, 4.3, 'cbP', 0.25); D.band(k, A, 13, 'cbP', 0.45); k.prism(W, 13.5, 47.8, 'cb', { fl: 9, top: 'gravel' }); D.band(k, W, 17.2, 'cbP', 0.2); D.crown(k, W, 47, 'cbP', 0.6);
      [k.rect(1063.8, 1770.3, 1077.1, 1800.9), k.rect(1101, 1770.3, 1114, 1797.4), k.rect(1077.1, 1775.4, 1101, 1795)].forEach(function (P) { k.prism(P, 47.8, 55.6, 'cb', { fl: 2, top: 'gravel' }); D.band(k, P, 55, 'cbP', 0.35); });
      var T = k.rect(1067, 1775.4, 1111, 1795.2); k.prism(T, 55.6, 61.4, 'cb', { fl: 1 }); k.prism(T, 61.4, 68, 'cbA', { fl: 1 }); D.crown(k, T, 67.6, 'cbP', 0.7); k.cap(T, 69.3, 'gravel'); k.prism(T, 68, 69.3, 'cbQ', { top: null }); [[1067, 1775.4], [1111, 1775.4], [1067, 1795.2], [1111, 1795.2]].forEach(function (c) { k.box(c[0], c[1], 1.6, 1.6, 55.6, 70.6, 'cbQ', P0); k.lathe(c[0], c[1], [[1.1, 70.6], [0, 72.6]], 4, 'cbP', { flat: true, turn: PI / 4 }); }); k.prism(k.rect(1082.1, 1780.5, 1096.5, 1789.2), 69.3, 79, 'cbQ', { top: 'gravel' }); k.prism(k.rect(1071.8, 1779.5, 1082.1, 1791.2), 69.3, 75, 'cbQ', { top: 'gravel' });
    }
  });

  // ------------------------------------------------------------------ the gardens: the Little Church's on 29th Street and the Epiphany's corner. [tile x, tile z, [plant, x, z, size] ...]
  L.add('littleGarden', { local: true, x: 651, z: 1258, near: 90, high: 3, shell: function (k) { [[629.8, 1251, 645.6, 1263.3], [648.5, 1251.6, 659.9, 1263.3], [667.6, 1256, 673.8, 1263.3], [659.9, 1260, 667.6, 1263.3]].forEach(function (r) { k.quad([r[0], 0.17, r[3]], [r[2], 0.17, r[3]], [r[2], 0.17, r[1]], [r[0], 0.17, r[1]], 'turf', P0); }); } });
  var G = [], i; for (i = 0; i < 16; i++) { if (i !== 5 && i !== 6) G.push(['bush', 630.8 + i * 2.75, 1262.6, 0.55 + (i * 7 % 4) * 0.08, 0.16]); G.push([['bedWhite', 'bedPink', 'ivybed', 'bedYellow'][i % 4], 631.4 + i * 2.7, 1261.4 + (i % 3) * 0.2, 1.1, 0.16]); if (i < 9) G.push(['ivybed', 630.5 + i * 1.7, 1251.6, 1.4, 0.16]); }
  G = G.filter(function (g) { return g[1] < 645 || g[1] > 649; }); [['cherry', 635.5, 1257.2, 7.5], ['cherry', 655.6, 1258.2, 6.5], ['cherry', 641.6, 1255.2, 5.5], ['cherry', 1397.5, 1853, 7], ['cherry', 1403.6, 1858.6, 6]].forEach(function (t) { G.push([t[0], t[1], t[2], t[3], t[1] > 1000 ? 0.55 : 0.16, 1]); });
  for (i = 0; i < 9; i++) { G.push([i % 3 ? 'bush' : 'box', 1392 + i * 1.65, 1849 + (i % 2) * 0.9, 0.8, 0.55]); if (i < 7) G.push([i % 3 ? 'bush' : 'ivybed', 1405 - (i % 2) * 1.1, 1851 + i * 1.5, 0.8, 0.55]); }
  (L.before = L.before || []).push(function () {
    RP.City.on('tile', function (t) { if (!RP.Pool || !RP.Flora || !RP.Flora.addTree) return; var M = G.filter(function (g) { return Math.floor(g[1] / 256) === t.tx && Math.floor(g[2] / 256) === t.tz; }); if (!M.length) return; var A = RP.Pool.set(); M.forEach(function (g) { var yaw = g[1] * 7.3 % 6.28; if (g[5]) RP.Flora.addTree(A, g[0], g[1], g[4], g[2], yaw, g[3]); else A.add(g[0], g[1], g[4], g[2], yaw, g[3], g[3]); }); RP.Pool.put('church garden ' + t.k, A); });
    RP.City.on('drop', function (t) { if (RP.Pool && RP.Pool.drop && G.some(function (g) { return Math.floor(g[1] / 256) === t.tx && Math.floor(g[2] / 256) === t.tz; })) RP.Pool.drop('church garden ' + t.k); });
  });

  // ------------------------------------------------------------------ Seventh Avenue, 32nd to 33rd: the great hotel opposite the station was pulled down in 2023; the lot stands empty behind its fence, the stumps of the columns boxed in plywood
  S('plFence', { kind: 0, tex: 'stucco', wall: '#2f4a3a', rough: 0.8 }); S('plPly', { kind: 0, tex: 'stucco', wall: '#a98a5c', rough: 0.9 }); S('plSlab', { kind: 0, tex: 'stucco', wall: '#85827b', rough: 0.95 });
  L.add('pennLot', {
    x: 69.6, z: 1002.5, near: 160, high: 5, cut: [[69.6, 1002.5, 3]],
    each: function (fn) { for (var i = 0; i < 13; i++) for (var j = 0; j < 6; j++) if ((i * 7 + j * 5) % 11 !== 3 && !(i < 3 && j > 1 && j < 4)) fn(25.6 + i * 8.5, 978 + j * 9.6, 1.1 + ((i * 5 + j * 3) % 4) * 0.35); },   // where the stumps are
    shell: function (k) {
      var x0 = 17.6, x1 = 135.3, z0 = 972, z1 = 1031.9, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
      k.cap([x0, z0, x1, z0, x1, z1, x0, z1], 0.12, 'plSlab');
      [[cx, z0, w, 0.16], [cx, z1, w, 0.16], [x1, cz, 0.16, d], [x0, z0 + d * 0.21, 0.16, d * 0.42], [x0, z1 - d * 0.21, 0.16, d * 0.42]].forEach(function (f) { k.box(f[0], f[1], f[2], f[3], 0, 2.5, 'plFence', { plain: true }); k.solid(f[0], f[1], f[2] / 2, f[3] / 2, 0, 2.5); });   // the gate on the avenue stands open
      this.each(function (x, z, h) { k.solid(x, z, 0.65, 0.65, 0, h); });
    },
    detail: function (k) {   // posts and rails behind the boards, a heap of rubble, two cabins for the watchmen
      this.each(function (x, z, h) { k.box(x, z, 1.3, 1.3, 0.1, h, 'plPly', { plain: true }); });
      var i, q; for (i = 0; i <= 24; i++) { q = 18 + i * 4.85; [972.2, 1031.7].forEach(function (z) { k.box(q, z, 0.1, 0.24, 0, 2.7, 'plPly', { plain: true }); }); }
      [[120, 985, 3.4, 2.2], [124, 989, 2.4, 1.5], [117, 990, 2, 1.1]].forEach(function (r) { k.lathe(r[0], r[1], [[r[2], 0.1], [r[2] * 0.6, r[3] * 0.7], [0, r[3]]], 7, 'plSlab', { flat: true }); });
    }
  });
})();
