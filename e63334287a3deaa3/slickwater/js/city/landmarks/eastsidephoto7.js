/*
 * East Side houses put right beside the photograph of their address (tools/photos/byaddress.py, credits/eastside.md). Uses the walls of eastsidephoto6.js; must load after it.
 *   house(id, { side, P the outline, front [a, b] left and right end of the street front as the viewer sees it, H, y0 y1 bands of the front: [from, to, style, openings], roof, more: function (k, l) })
 */
(function () {
  'use strict';
  var L = RP.Landmarks, E = L.E, V = RP.Villages, O = RP.East, M = O.more, Q = O.photo, tex = Q.tex, U = { under: true }, P0 = { plain: true };
  function row(X, y, w, h, look, r) { return X.map(function (x) { return [x, y, w, h, look, r]; }); }
  function house(id, o) {
    M[id] = { door: 1, body: function (k, d) {
      var a = o.front[0], b = o.front[1], W = L.wound(o.P), i, n = W.length / 2;
      for (i = 0; i < n; i++) { var p = [W[i * 2], W[i * 2 + 1]], q = [W[(i + 1) % n * 2], W[(i + 1) % n * 2 + 1]]; if (Math.hypot(p[0] - a[0], p[1] - a[1]) + Math.hypot(q[0] - b[0], q[1] - b[1]) < 0.6 || Math.hypot(p[0] - b[0], p[1] - b[1]) + Math.hypot(q[0] - a[0], q[1] - a[1]) < 0.6) continue; k.at(); k.face(p[0], p[1], q[0], q[1], 0, [0, 0, Math.hypot(q[0] - p[0], q[1] - p[1]), 0, Math.hypot(q[0] - p[0], q[1] - p[1]), o.H, 0, o.H], [], o.side || 'hredP', { noFoot: true }); }
      k.at(); o.bands.forEach(function (t) { Q.wall(k, a, b, t[0], t[1], t[2], t[3] || []); k.at(); }); k.cap(W, o.H - 0.6, 'gravel'); if (o.far) { var l = V.front(k, a, b); o.far(k, l); k.at(); } E.solid(k, d.t, 185);
    }, detail: function (k) { var l = V.front(k, o.front[0], o.front[1]); o.more(k, l); k.at(); } };
  }

  // ------------------------------------------------------------------ 144 East 39th Street: rough brownstone round a wide arch, red brick above with three windows, then four with round heads, a frieze of little arches; two flags on slanting poles
  tex('gsRed', 'brick', '#673730', { rough: 0.9 }); tex('gsBrown', 'ashlar', '#5e3a31', { rough: 0.92, jw: 0.7, jh: 0.32 }); tex('gsBrownP', 'stucco', '#66433a', { rough: 0.85 }); tex('gsBlue', 'stucco', '#2c3644', { rough: 0.6 });
  var top = [1.15, 3.1, 4.9, 6.85];
  house('es39e144', { P: [1121.2, 516.3, 1129.2, 516.3, 1129.2, 488, 1121.2, 488], front: [[1129.2, 488], [1121.2, 488]], H: 11.7,
    bands: [[0, 4.3, 'gsBrown', [[1, 0.1, 1, 2.3, 'd', 0.5], [4, 0.1, 2.5, 2.7, 'v', 1.15], [7, 0.1, 1, 2.3, 'd', 0.5]]], [4.3, 11.7, 'gsRed', [[1.1, 5, 1.1, 1.95], [4, 5, 2.1, 1.95], [6.9, 5, 1.1, 1.95]].concat(row(top, 8.1, 0.95, 1.35, '', 0.47))]],
    far: function (k, l) { V.slab(k, 0, l, 4.3, 4.85, 0.2, 'gsBrownP', U); V.run(k, 0, l, 11.35, V.crown(0.5, 0.5), 'gsBlue'); },
    more: function (k, l) {
      V.slab(k, 2.85, 5.15, 0.1, 2.75, -0.08, 'vWhite', { z0: -0.25 }); rect(k, 3.42, 4.58, 0.15, 2.5, -0.06, 'vBlack'); [3.1, 4.9].forEach(function (x) { rect(k, x - 0.13, x + 0.13, 0.4, 2.5, -0.06, 'vPane'); }); [2.78, 5.22].forEach(function (x) { V.slab(k, x - 0.14, x + 0.14, 0.1, 2.75, 0.06, 'vWhite', { z0: -0.2 }); }); V.slab(k, 2.62, 5.38, 2.75, 2.98, 0.12, 'vWhite', { z0: -0.2, under: true });
      k.quad([2.85, 2.98, -0.22], [5.15, 2.98, -0.22], [4.8, 3.72, -0.22], [3.2, 3.72, -0.22], 'esGlow', P0); for (var i = 1; i < 6; i++) { var a = Math.PI * i / 6; V.stroke(k, 4 + Math.cos(a) * 0.4, 2.98 + Math.sin(a) * 0.35, 4 + Math.cos(a) * 1.2, 2.98 + Math.sin(a) * 0.85, 0.04, -0.16, 'vBlack'); }
      V.ring(k, 4, 2.8, 2.5, 0.42, 0.1, 'gsBrownP', { n: 11, key: true, rise: 1.15 }); [1, 7].forEach(function (x) { V.ring(k, x, 2.4, 1, 0.26, 0.08, 'gsBrownP', { n: 7 }); V.slab(k, x - 0.62, x + 0.62, 2.28, 2.42, 0.07, 'gsBrownP', U); }); [2.05, 5.95].forEach(function (x) { V.lantern(k, x, 2.45, 0.2, 0.55, 'vIron'); });
      [[0, 0.45], [1.75, 2.8], [5.2, 6.25], [7.55, 8]].forEach(function (x) { V.slab(k, x[0], x[1], 0, 0.55, 0.12, 'gsBrownP'); });
      V.slab(k, 0, l, 4.85, 5, 0.1, 'gsBrownP', U); V.ring(k, 4, 6.97, 2.1, 0.26, 0.1, 'gsBrownP', { n: 12, inner: false, rise: 0.66 }); [[0, 0.5], [1.7, 2.9], [5.1, 6.3], [7.5, 8]].forEach(function (x) { V.slab(k, x[0], x[1], 6.95, 7.15, 0.08, 'gsBrownP', U); }); V.slab(k, 0, l, 7.95, 8.1, 0.12, 'gsBrownP', U);
      top.forEach(function (x) { V.ring(k, x, 9.45, 0.95, 0.2, 0.07, 'gsRed', { n: 8, key: true }); }); [0.05, 2.12, 4, 5.88, 7.95].forEach(function (x) { V.slab(k, Math.max(0, x - 0.17), Math.min(l, x + 0.17), 8.1, 10.35, 0.12, 'gsRed'); }); V.slab(k, 0, l, 10.3, 10.45, 0.14, 'gsBrownP', U);
      for (i = 0; i < 16; i++) V.ring(k, (i + 0.5) * l / 16, 10.75, 0.3, 0.1, 0.13, 'gsRed', { n: 4 }); V.slab(k, 0, l, 11.05, 11.35, 0.13, 'gsRed', U);
      E.flag(k, 2.35, 5.15, 0.15, 3, 'us', { tilt: 0.9 }); E.flag(k, 5.65, 5.15, 0.15, 3, ['clothB', 'clothW', 'clothR'], { tilt: 0.9 });
    } });
  function rect(k, x0, x1, y0, y1, z, s) { Q.rect(k, x0, x1, y0, y1, z, s); }

  // ------------------------------------------------------------------ 36 East 38th Street: its rough stone is grey-brown, not cream
  var b = L.by.e38_36; if (b) { tex('gsDrab', 'stone', '#85796b', { jw: 0.8, jh: 0.4, rough: 0.88 }); tex('gsDrabP', 'stucco', '#8b7f71', { rough: 0.85 }); ['shell', 'detail'].forEach(function (n) { var f = b[n]; if (!f) return; b[n] = function (k) { recolor(k, f, this, arguments, { lime: 'gsDrab', limeP: 'gsDrabP', limeF: 'gsDrabP' }); }; }); }
  // ------------------------------------------------------------------ 23 Park Avenue, the Robb house (1892): dark red brick and brownstone, not tawny; its long side with all the windows looks to 35th Street, where a blank wall stood
  tex('gsRobb', 'brick', '#5d342c', { rough: 0.9 }); tex('gsRobbP', 'stucco', '#5c4338', { rough: 0.85 });
  var r = L.by.park23; if (r) {
    ['shell', 'detail'].forEach(function (n) { var f = r[n]; r[n] = function (k) { recolor(k, f, this, arguments, { smTawn: 'gsRobb', vParty: 'gsRobb', limeP: 'gsRobbP', limeF: 'gsRobbP' }); k.at(); south(k, n === 'detail'); k.at(); }; });
    var RX = [-14.2, -10.6, -7.6, -3.4, -0.4, 2.6, 6.8, 10, 13.6], RY = [[1.6, 1.15, 2.1], [6.3, 1.3, 3], [11.2, 1.25, 2.4], [15.6, 1.2, 1.9], [19.2, 1.1, 1.6]];
    var south = function (k, near) {
      Q.at(k, 's', 931.7, 784.2); if (!near) { V.slab(k, -16, 16, 0, 4.9, 0.14, 'gsRobbP'); [4.9, 10.4, 14.8, 18.4].forEach(function (y) { V.slab(k, -16.1, 16.1, y, y + 0.35, 0.26, 'gsRobbP', U); }); V.run(k, -16.1, 16.1, 22.3, V.crown(0.9, 0.9), 'gsRobbP'); }
      RY.forEach(function (y, j) { RX.forEach(function (x, i) { Q.hole(k, near, x, y[0], y[1], y[2], { z: j ? 0.03 : 0.15, t: 'gsRobbP', hood: j === 1 }); }); });
      if (near) { k.balustrade(-16, 16, 0.1, 23.2, 0.9, 'gsRobbP'); [-9.1, 1.1, 8.4].forEach(function (x) { V.disc(k, x, 13.8, 0.5, 0.12, 'gsRobbP', 12); V.slab(k, x - 0.75, x + 0.75, 5.9, 6.1, 0.8, 'gsRobbP', U); }); V.rails(k, -15.6, 15.6, 1.5, 0.1, 1, {}); V.rails(k, -11.6, -2.4, 0.75, 6.05, 0.95, {}); }
    };
  }

  // ------------------------------------------------------------------ the old Tiffany store, Fifth Avenue at 37th Street: three tiers of two floors each, the upper windows of the second and third tier with round heads between twin columns
  if (L.S.ven) L.S.ven.wall = '#a39a88'; tex('gsVen', 'stucco', '#a49b89', { rough: 0.6, grit: 0.7 });
  var t = L.by.fifth401; if (t) {
    var TP = L.wound([597, 643.8, 597, 680.7, 624.5, 680.7, 624.5, 672.9, 644.7, 672.9, 644.7, 643.8]), TIER = [[0, 12], [13.4, 23.4], [24.8, 35]], td = t.detail;
    t.shell = function (k) {
      TIER.forEach(function (y, i) { k.prism(TP, y[0], y[1], 'ven', { fl: 2, t: 0.01 }); k.at(); k.prism(TP, y[1], i < 2 ? TIER[i + 1][0] : 36.7, 'gsVen', {}); k.at(); k.cornice(TP, y[1], i < 2 ? [[0, 0], [0.7, 0.1], [1, 0.6], [1.2, 1.1], [0, 1.4]] : [[0, 0], [0.8, 0.2], [1.2, 0.9], [2, 1.2], [2.1, 1.8], [0, 2.2]], 'gsVen'); });
      k.cap(TP, 36.7, 'gravel'); var up = [606.9, 675.4, 606.9, 680.7, 624.5, 680.7, 624.5, 672.9, 644.7, 672.9, 644.7, 654.5, 607.9, 654.5, 607.9, 675.4]; k.prism(L.wound(up), 36.7, 40, 'gsVen', { top: 'gravel' }); k.at(); k.solid(596.8, 662.2, 0.8, 18.4, 0, 36); E.solid(k, [[0, 36.7, TP], [36.7, 40, up]], 60);
      [['w', 597, 662.2, 36.9], ['n', 620.85, 643.8, 47.7]].forEach(function (f) { Q.at(k, f[0], f[1], f[2]); bays(f[3], function (x, w) { TIER.forEach(function (y, j) { if (j) spandrel(k, x, y[1] - 0.42, Math.min(w - 1.3, 4) + 0.1, 0.03); }); }, function (x) { TIER.forEach(function (y, j) { V.slab(k, x - 0.8, x + 0.8, y[0], y[1], 0.4, 'gsVen'); }); }); });
    };
    t.detail = function (k) { [['w', 597, 662.2, 36.9], ['n', 620.85, 643.8, 47.7]].forEach(function (f, q) { Q.at(k, f[0], f[1], f[2]); bays(f[3], function (x, w) { TIER.forEach(function (y, j) { if (j) V.ring(k, x, y[1] - 0.42 - 2, Math.min(w - 1.3, 4), 0.25, 0.14, 'gsVen', { n: 10, inner: false }); }); }, function (x) { TIER.forEach(function (y) { [-0.45, 0.45].forEach(function (d) { k.lathe(x + d, 0.72, [[0.44, y[0]], [0.44, y[0] + 0.4], [0.33, y[0] + 0.42], [0.28, y[1] - 0.75], [0.46, y[1] - 0.1], [0.46, y[1]]], 7, 'gsVen'); }); }); }); if (!q) E.doors(k, 0, 3.6, 3.4, 'door', 0.1); }); };
  }
  function bays(len, win, pier) { var n = Math.round(len / 5.6), w = len / n, i; for (i = 0; i < n; i++) win(-len / 2 + (i + 0.5) * w, w); for (i = 0; i <= n; i++) pier(Math.max(-len / 2 + 0.8, Math.min(len / 2 - 0.8, -len / 2 + i * w))); }
  // the wall round the head of an arch w wide whose top is at y
  function spandrel(k, x, y, w, z) { var r = w / 2, i, s, a, b; for (s = -1; s < 2; s += 2) for (i = 0; i < 5; i++) { a = Math.PI / 2 * i / 5; b = Math.PI / 2 * (i + 1) / 5; var P = [[x + s * Math.cos(a) * r, y - r + Math.sin(a) * r, z], [x + s * Math.cos(b) * r, y - r + Math.sin(b) * r, z], [x + s * Math.cos(b) * r, y, z], [x + s * Math.cos(a) * r, y, z]]; k.poly(P, 'gsVen', { n: [0, 0, 1] }); } }

  // ------------------------------------------------------------------ 123 East 35th Street, the Lanier house (1903): three round arches in white stone, red brick between tall fluted pilasters, an iron railing on the cornice, a copper mansard with three dormers
  tex('gsLan', 'stone', '#b3aea2', { jw: 1.5, jh: 0.42, rough: 0.75 }); tex('gsLanP', 'stucco', '#b8b3a7', { rough: 0.7 }); tex('gsLanR', 'brick', '#843c33', { rough: 0.9 }); tex('gsCop', 'stucco', '#4f8f86', { rough: 0.7 });
  (function () {
    var LP = L.wound([993.4, 759.3, 1003.6, 759.3, 1003.6, 782.6, 993.4, 782.6]), a = [993.4, 782.6], b = [1003.6, 782.6], X = [1.9, 5.1, 8.3];
    L.add('esLanier', { x: 998.5, z: 771, near: 110, high: 22, local: true, cut: [[998.4, 767.1, 1]], shell: function (k) {
      for (var i = 0; i < 4; i++) { var p = [LP[i * 2], LP[i * 2 + 1]], q = [LP[(i + 1) % 4 * 2], LP[(i + 1) % 4 * 2 + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (p[1] > 782 && q[1] > 782) continue; k.at(); k.face(p[0], p[1], q[0], q[1], 0, [0, 0, l, 0, l, 15.6, 0, 15.6], [], 'gsLanR', { noFoot: true }); }
      k.at(); Q.wall(k, a, b, 0, 5.2, 'gsLan', [[1.9, 0.9, 1.7, 2.1, 'v', 0.85], [5.1, 0.9, 1.7, 2.1, 'v', 0.85], [8.3, 0.35, 1.7, 2.65, 'd', 0.85]]); k.at(); Q.wall(k, a, b, 5.2, 15.6, 'gsLanR', row(X, 6.3, 1.35, 2.9).concat(row(X, 11, 1.3, 2.2))); k.at(); k.cap(LP, 15.6, 'gravel');
      var l = V.front(k, a, b); V.slab(k, 0, l, 5.2, 5.7, 0.3, 'gsLanP', U); [0.55, 3.5, 6.7, 9.65].forEach(function (x) { V.slab(k, x - 0.36, x + 0.36, 5.7, 14.1, 0.2, 'gsLanP'); }); V.slab(k, 0, l, 14.1, 14.8, 0.26, 'gsLanP', U); V.run(k, 0, l, 14.8, V.crown(0.9, 1), 'gsLanP');
      k.quad([0, 15.6, -0.5], [l, 15.6, -0.5], [l, 19.6, -2], [0, 19.6, -2], 'gsCop', P0); k.quad([0, 19.6, -2], [l, 19.6, -2], [l, 19.6, -17], [0, 19.6, -17], 'gravel', P0); [[0, 0], [1, l]].forEach(function (e) { var P = [[e[1], 15.6, -0.5], [e[1], 19.6, -2], [e[1], 19.6, -17], [e[1], 15.6, -17]]; k.poly(P, 'gsLanR', { n: [e[0] ? 1 : -1, 0, 0] }); }); k.quad([l, 15.6, -17], [0, 15.6, -17], [0, 19.6, -17], [l, 19.6, -17], 'gsLanR', P0);
      k.at(); E.solid(k, [[0, 19.6, LP]], 185);
    }, detail: function (k) {
      var l = V.front(k, a, b); X.forEach(function (x, i) { V.ring(k, x, i < 2 ? 3 : 3, 1.7, 0.3, 0.1, 'gsLanP', { n: 9, key: true }); V.disc(k, x, 4.45, 0.3, 0.28, 'gsLanP', 10); V.dormer(k, x, 16.2, 1.25, 1.7, -0.6, 'gsCop'); [[6.3, 2.9], [11, 2.2]].forEach(function (y, j) { [-1, 1].forEach(function (e) { V.slab(k, x + e * 0.8 - 0.12, x + e * 0.8 + 0.12, y[0], y[0] + y[1], 0.12, 'gsLanP'); }); V.slab(k, x - 1, x + 1, y[0] + y[1], y[0] + y[1] + 0.35, 0.16, 'gsLanP', U); V.slab(k, x - 1.05, x + 1.05, y[0] - 0.25, y[0], 0.3, 'gsLanP', U); if (!j) k.pediment(x, y[0] + y[1] + 0.35, 0, 2.2, 0.5, 0.35, 'gsLanP'); V.slab(k, x - 0.05, x + 0.05, y[0], y[0] + y[1], -0.12, 'vWhite', { z0: -0.25 }); }); });
      [0.55, 3.5, 6.7, 9.65].forEach(function (x) { for (var j = -2; j < 3; j++) V.slab(k, x + j * 0.13 - 0.025, x + j * 0.13 + 0.025, 6.2, 13.4, 0.215, 'esGrane', { noEnds: true, top: false }); V.slab(k, x - 0.44, x + 0.44, 13.5, 14.1, 0.3, 'gsLanP', U); });
      k.balustrade(0.3, l - 0.3, 0.3, 5.7, 0.55, 'gsLanP'); V.rails(k, 0.1, l - 0.1, 0.85, 15.7, 0.95, { gap: 0.16 }); V.rails(k, 0.1, 6.9, 1.7, 0.1, 1.1, { gap: 0.16 }); for (var i = 0; i < 2; i++) V.slab(k, 7.2, 9.6, 0, 0.35 - i * 0.17, 0.9 + i * 0.35, 'gsLanP'); [7, 9.8].forEach(function (x) { k.box(x, 1.4, 0.55, 0.55, 0, 1.3, 'gsLanP', P0); k.lathe(x, 1.4, [[0.1, 1.3], [0.32, 1.65], [0.36, 1.95], [0, 1.95]], 8, 'gsLanP'); });
      k.at();
    } });
  })();
  // ------------------------------------------------------------------ 29 East 32nd Street, the first Grolier Club: mauve-brown Roman brick over brownstone, nothing about it is cream
  tex('gsRoman', 'brickbuff', '#7c5a4e', { rough: 0.88 }); tex('gsRomanP', 'stucco', '#6a4b40', { rough: 0.85 });
  var g = L.by.grolier; if (g) ['shell', 'detail'].forEach(function (n) { var f = g[n]; g[n] = function (k) { recolor(k, f, this, arguments, { smRoman: 'gsRoman', smBrown: 'gsRomanP', limeP: 'gsRomanP', vParty: 'gsRoman' }); }; });

  // ------------------------------------------------------------------ 125 East 24th Street, the residence: bright red brick over rough brownstone, a porch on square piers, windows in pairs at both ends with carved panels between, round heads on top
  (function () {
    var A = [1001.7, 1658.85], B = [1014.8, 1658.85], P = [1001.6, 1633, 1014.7, 1633, 1014.8, 1658.85, 1001.7, 1658.85], X = [1.2, 2.55, 5, 8.1, 10.55, 11.9], Y = [[5.3, 2.1], [8.9, 1.95], [12, 1.95], [15.1, 1.95]], lo = [[1.2, 1.2, 1, 1.6, 'v', 0.5], [2.75, 1.2, 1, 1.6, 'v', 0.5], [5.6, 0.7, 1.7, 2.5, 'd'], [10.35, 1.2, 1, 1.6, 'v', 0.5], [11.9, 1.2, 1, 1.6, 'v', 0.5]], up = [];
    tex('gsFran', 'brick', '#673026', { rough: 0.9 }); Y.forEach(function (y) { up = up.concat(row(X, y[0], 0.95, y[1])); });
    L.add('es24e125', { x: 1008, z: 1646, near: 110, high: 10, local: true, cut: [[1008.6, 1648.7, 1]], shell: function (k) {
      for (var i = 0; i < 3; i++) { var j = [0, 1, 3][i], p = [P[j * 2], P[j * 2 + 1]], q = [P[(j + 1) % 4 * 2], P[(j + 1) % 4 * 2 + 1]], n = Math.hypot(q[0] - p[0], q[1] - p[1]); k.at(); k.face(p[0], p[1], q[0], q[1], 0, [0, 0, n, 0, n, 22.8, 0, 22.8], [], 'hredP', { noFoot: true }); }
      k.at(); Q.wall(k, A, B, 0, 4.4, 'gsBrown', lo); k.at(); Q.wall(k, A, B, 4.4, 22.8, 'gsFran', up.concat(row(X, 19.1, 0.95, 1.4, '', 0.47))); k.at(); k.cap(P, 22.3, 'gravel');
      var l = V.front(k, A, B); V.slab(k, 0, l, 4.4, 4.75, 0.2, 'gsBrownP', U); V.slab(k, 0, l, 7.95, 8.5, 0.16, 'gsBrownP', U); V.run(k, 0, l, 17.8, V.crown(0.45, 0.6), 'esDark'); V.run(k, 0, l, 21.7, V.crown(0.8, 1), 'esDark'); V.slab(k, 3.6, 7.7, 3.7, 4.7, 2.1, 'gsBrownP', U); k.at(); E.solid(k, [[0, 22.8, P]], 185);
    }, detail: function (k) {
      var l = V.front(k, A, B), i; [3.9, 7.4].forEach(function (x) { V.slab(k, x - 0.27, x + 0.27, 0, 3.7, 2, 'gsBrownP', { z0: 1.46 }); V.slab(k, x - 0.36, x + 0.36, 3.45, 3.7, 2.08, 'gsBrownP', { z0: 1.38, under: true }); V.slab(k, x - 0.36, x + 0.36, 0, 0.6, 2.08, 'gsBrownP', { z0: 1.38 }); }); V.slab(k, 3.4, 7.9, 4.55, 4.75, 2.3, 'gsBrownP', U); for (i = 0; i < 4; i++) V.slab(k, 4.2, 7.1, 0, 0.64 - i * 0.16, 1.4 + i * 0.3, 'gsBrownP');
      lo.forEach(function (q) { if (q[4] !== 'v') return; V.ring(k, q[0], 2.8, 1, 0.24, 0.12, 'gsBrownP', { n: 8 }); V.slab(k, q[0] - 0.62, q[0] + 0.62, 1.05, 1.2, 0.14, 'gsBrownP', U); }); Q.sills(k, up, 'gsBrownP'); X.forEach(function (x) { V.ring(k, x, 20.5, 0.95, 0.2, 0.1, 'gsBrownP', { n: 8, key: true }); });
      [1.88, 11.22].forEach(function (x) { [[11.05, 11.75], [14.15, 14.85], [17.2, 17.7]].forEach(function (y) { V.slab(k, x - 1.3, x + 1.3, y[0], y[1], 0.13, 'gsBrownP', U); for (var j = -4; j <= 4; j++) V.disc(k, x + j * 0.27, (y[0] + y[1]) / 2, 0.15, 0.11, 'gsBrown', 6); }); }); for (i = 0; i < 22; i++) V.disc(k, (i + 0.5) * l / 22, 8.22, 0.18, 0.17, 'gsBrown', 6);
      V.rails(k, 0.1, 3.5, 1.7, 0.05, 1.05, { gap: 0.16 }); V.rails(k, 7.8, l - 0.1, 1.7, 0.05, 1.05, { gap: 0.16 }); k.at();
    } });
  })();
  // ------------------------------------------------------------------ 155 East 23rd Street: a store of the 1890s in grey stone, three great arches over three floors of windows, a row of little arches on top, round iron balconies in front of the middle windows
  (function () {
    var C = [4.25, 11.9, 19.55], big = C.map(function (x) { return [x, 10.2, 6.3, 5.9, 'v', 2.5]; }), low = C.map(function (x) { return [x, 6, 6, 1.6, 'v']; }).concat(C.map(function (x) { return [x, 8.1, 6, 0.75, 'v']; })), lit = []; C.forEach(function (x) { lit = lit.concat(row([-2.55, -1.53, -0.51, 0.51, 1.53, 2.55].map(function (d) { return x + d; }), 20.3, 0.74, 1.35, '', 0.37)); });
    tex('gsGrey', 'stone', '#827b72', { rough: 0.85, jw: 1.2, jh: 0.5 }); tex('gsGreyP', 'stucco', '#8a837a', { rough: 0.8 }); tex('gsMauve', 'stucco', '#54424a', { rough: 0.7 });
    house('es23e155', { P: [1141, 1710.2, 1164.8, 1710.2, 1164.8, 1737.1, 1141, 1737.1], front: [[1141, 1737.1], [1164.8, 1737.1]], H: 24.2, bands: [[0, 5, 'gsGrey'], [5, 9.8, 'gsGrey', low], [9.8, 19.6, 'gsGreyP', big], [19.6, 24.2, 'gsGreyP', lit]],
      far: function (k, l) { [0.5, 8.07, 15.73, 23.3].forEach(function (x) { V.slab(k, Math.max(0, x - 0.52), Math.min(l, x + 0.52), 5, 23.1, 0.24, 'gsGrey'); }); V.slab(k, 0, l, 9.5, 9.9, 0.32, 'gsGreyP', U); V.slab(k, 0, l, 19.5, 19.85, 0.34, 'gsGreyP', U); V.run(k, 0, l, 23.1, V.crown(0.8, 1.1), 'gsMauve'); },
      more: function (k, l) {
        C.forEach(function (x) { V.ring(k, x, 16.1, 6.3, 0.34, 0.16, 'gsMauve', { n: 18, key: true, rise: 0.79 }); [12.75, 15.85].forEach(function (y) { V.slab(k, x - 3.15, x + 3.15, y, y + 0.45, -0.08, 'gsMauve', { z0: -0.26, under: true }); });
          [-2.1, -1.05, 1.05, 2.1].forEach(function (d) { V.slab(k, x + d - 0.09, x + d + 0.09, 10.2, 16.1 + 2.5 * Math.sqrt(1 - d * d / 9.95), -0.1, 'gsGreyP', { z0: -0.25 }); V.slab(k, x + d - 0.07, x + d + 0.07, 6, 7.6, -0.1, 'gsGreyP', { z0: -0.25 }); }); [11.8, 14.9, 17.3].forEach(function (y) { V.slab(k, x - 2.6, x + 2.6, y, y + 0.06, -0.12, 'gsGreyP', { z0: -0.24 }); });
          [6, 10.2, 13.2, 16.3].forEach(function (y) { var p = [], q = [], i; for (i = 0; i <= 8; i++) { var a = Math.PI * i / 8, u = x + Math.cos(a) * 0.95, z = Math.sin(a) * 0.75 + 0.05; p.push([u, y + 0.95, z]); q.push([u, y + 0.02, z]); k.tube([[u, y, z], [u, y + 0.95, z]], 0.018, 4, 'esRailG'); } k.tube(p, 0.03, 4, 'esRailG'); k.poly(q, 'esRailG', { plain: true, two: true }); });
          [-3.06, -2.04, -1.02, 0, 1.02, 2.04, 3.06].forEach(function (d) { k.column(x + d, 0.08, 0.09, 20.2, 21.7, 'gsGreyP'); }); });
        lit.forEach(function (q) { V.ring(k, q[0], 21.65, 0.74, 0.14, 0.08, 'gsGreyP', { n: 6 }); }); for (var i = 0; i < 40; i++) V.disc(k, (i + 0.5) * l / 40, 22.7, 0.16, 0.12, 'gsMauve', 6);
      } });
  })();

  // ------------------------------------------------------------------ three small houses on the south side of their streets: lot(id, the cut, left end, right end, back, height, bands, side, far, more)
  function lot(id, cut, A, B, z, H, bands, side, far, more) {
    var P = [A[0], A[1], A[0], z, B[0], z, B[0], B[1]], top = H;
    L.add(id, { x: (A[0] + B[0]) / 2, z: (A[1] + z) / 2, near: 90, high: 8, local: true, cut: [cut.concat(1)], shell: function (k) {
      [[A[0], A[1], A[0], z], [A[0], z, B[0], z], [B[0], z, B[0], B[1]]].forEach(function (e) { var n = Math.hypot(e[2] - e[0], e[3] - e[1]); k.at(); k.face(e[0], e[1], e[2], e[3], 0, [0, 0, n, 0, n, H, 0, H], [], side, { noFoot: true }); k.face(e[2], e[3], e[0], e[1], 0, [0, 0, n, 0, n, H, 0, H], [], side, { noFoot: true }); });
      k.at(); bands.forEach(function (t) { Q.wall(k, A, B, t[0], t[1], t[2], t[3]); k.at(); }); k.cap(L.wound(P), H - 0.35, 'gravel'); var l = V.front(k, A, B); far(k, l); k.at(); E.solid(k, [[0, top, L.wound(P)]], 185);
    }, detail: function (k) { more(k, V.front(k, A, B)); k.at(); } });
  }
  function steps(k, list, s, cap) { list.forEach(function (q, i) { V.slab(k, q[0], q[1], q[2], q[3], 0, s, { z0: -0.35 }); var n = list[i + 1]; (n ? [[q[0], n[0]], [n[1], q[1]]] : [[q[0], q[1]]]).forEach(function (x) { V.slab(k, x[0] - 0.05, x[1] + 0.05, q[3], q[3] + 0.09, 0.08, cap, { z0: -0.43, under: true }); }); }); }
  // 124 East 19th Street: a stable of black brick with a stepped gable, a red door, a white window of small panes over a red flower box
  tex('gsBlack', 'brick', '#2a2b30', { rough: 0.8 }); tex('gsStable', 'brickbuff', '#8b7053', { rough: 0.9 }); tex('gsPlum', 'stucco', '#473c42', { rough: 0.85 });
  lot('es19e124', [1092.5, 2077.8], [1095.2, 2073.55], [1089.7, 2073.55], 2082.1, 4.5, [[0, 4.5, 'gsBlack', [[1.2, 0.3, 0.82, 2.5, 'g'], [3.65, 1, 2.45, 2.1, 'v']]]], 'hredP', function (k, l) {
    steps(k, [[0, l, 4.5, 4.95], [0.6, l - 0.6, 4.95, 5.45], [1.2, l - 1.2, 5.45, 5.95], [1.85, l - 1.85, 5.95, 6.4]], 'gsBlack', 'esGrane'); V.slab(k, 0.1, l - 0.1, 3.95, 4.3, 0.14, 'vWhite', U); V.slab(k, 0.79, 1.61, 0.3, 2.8, -0.08, 'esRedDoor', { z0: -0.2 });
  }, function (k, l) {
    var i; V.slab(k, 0.79, 1.61, 2.22, 2.8, -0.04, 'vPane', { z0: -0.1 }); [0.74, 1.66].forEach(function (x) { V.slab(k, x - 0.07, x + 0.07, 0.3, 2.92, 0.06, 'vWhite'); }); [2.2, 2.85].forEach(function (y) { V.slab(k, 0.7, 1.7, y - 0.05, y + 0.07, 0.07, 'vWhite', U); }); for (i = 1; i < 4; i++) V.slab(k, 0.79 + i * 0.205 - 0.012, 0.79 + i * 0.205 + 0.012, 2.25, 2.8, -0.02, 'vWhite'); [[0.88, 1.13], [1.27, 1.52]].forEach(function (x) { [[0.5, 0.95], [1.1, 1.95]].forEach(function (y) { V.slab(k, x[0], x[1], y[0], y[1], -0.05, 'esRedDoor'); }); });
    [2.38, 4.92].forEach(function (x) { V.slab(k, x - 0.07, x + 0.07, 0.95, 3.2, 0.06, 'vWhite'); }); [1, 2.42, 3.15].forEach(function (y) { V.slab(k, 2.32, 4.98, y - 0.06, y + 0.06, 0.07, 'vWhite', U); }); for (i = 1; i < 9; i++) V.slab(k, 2.42 + i * 0.273 - 0.014, 2.42 + i * 0.273 + 0.014, 2.45, 3.1, -0.14, 'vWhite', { z0: -0.24 }); [3.24, 4.06].forEach(function (x) { V.slab(k, x - 0.035, x + 0.035, 1.02, 3.1, -0.1, 'vWhite', { z0: -0.25 }); });
    V.slab(k, 2.3, 5, 0.5, 0.85, 0.42, 'esRedDoor', U); V.slab(k, 2.34, 4.96, 0.85, 1.08, 0.38, 'vIvy1'); for (i = 0; i < 30; i++) V.slab(k, 0.16 + i * 0.174, 0.25 + i * 0.174, 3.82, 3.95, 0.09, 'vWhite', U); V.disc(k, l / 2, 5.35, 0.3, 0.05, 'esGrane', 12); V.disc(k, l / 2, 5.35, 0.21, 0.07, 'esDark', 12);
    [1.75, 3.75].forEach(function (x) { V.slab(k, x - 0.025, x + 0.025, 4.6, 5.45, 0.05, 'vWhite'); [4.75, 5.1].forEach(function (y) { [-1, 1].forEach(function (e) { V.stroke(k, x, y, x + e * 0.13, y + 0.12, 0.03, 0.05, 'vWhite'); V.stroke(k, x + e * 0.13, y + 0.12, x + e * 0.05, y + 0.24, 0.03, 0.05, 'vWhite'); }); }); });
    [-1, 1].forEach(function (e) { V.stroke(k, 1.2 + e * 0.5, 2.98, 1.2 + e * 0.2, 3.12, 0.035, 0.06, 'vWhite'); V.stroke(k, 1.2 + e * 0.2, 3.12, 1.2, 3.38, 0.035, 0.06, 'vWhite'); V.lantern(k, 1.2 + e * 0.62, 2.05, 0.15, 0.36, 'vIron'); k.shrub(1.2 + e * 0.72, 0.4, 0.4, 0.2, 0.75, 'vIvy1', 6); k.lathe(1.2 + e * 0.72, 0.4, [[0.14, 0], [0.2, 0.4], [0, 0.4]], 8, 'gsBrownP'); }); V.slab(k, 0.6, 1.8, 0, 0.22, 0.5, 'gsBrownP');
  });
  // 150 East 22nd Street: a stable of yellow-brown brick, stepped gable, a grey door for cars under a fan of stones; a glass house of our day rises behind it
  lot('es22e150', [1142.8, 1862.1], [1144.95, 1846.4], [1138.7, 1846.4], 1851, 6.7, [[0, 6.7, 'gsStable', [[0.8, 0.3, 0.8, 2.1, 'd'], [3.15, 0, 2.3, 2.8, 'g'], [5.45, 0.9, 0.85, 1.5, 'v'], [3.12, 4.5, 2.5, 1.25, 'v']]]], 'hredP', function (k, l) {
    steps(k, [[0.5, l - 0.5, 6.7, 7.2], [1.4, l - 1.4, 7.2, 7.75], [2.3, l - 2.3, 7.75, 8.25]], 'gsStable', 'esGrane'); V.slab(k, 2, 4.3, 0, 2.8, -0.12, 'esGate', { z0: -0.2 }); k.at(); k.prism(L.wound([1138.7, 1851, 1144.95, 1851, 1144.95, 1874.5, 1138.7, 1874.5]), 0, 22.1, 'esAdd', { fl: 6, top: 'gravel' }); E.solid(k, [[0, 22.1, L.wound([1138.7, 1851, 1144.95, 1851, 1144.95, 1874.5, 1138.7, 1874.5])]], 185);
  }, function (k, l) {
    var i, x, j; for (i = 0; i < 7; i++) V.slab(k, 2, 4.3, 0.35 + i * 0.36, 0.38 + i * 0.36, -0.1, 'esDark'); for (i = -4; i <= 4; i++) { x = 3.15 + i * 0.3; V.slab(k, x - 0.13, x + 0.13, 2.8, 3.42 - Math.abs(i) * 0.04 + (i % 2 ? 0 : 0.12), 0.1, 'esIvory', U); } [1.86, 4.44].forEach(function (e) { for (j = 0; j < 5; j++) V.slab(k, e - (j % 2 ? 0.14 : 0.2), e + (j % 2 ? 0.14 : 0.2), j * 0.57, j * 0.57 + 0.53, 0.08, 'esIvory'); }); V.slab(k, 0, l, 3.75, 3.95, 0.14, 'gsBrownP', U);
    [0.95, 5.35].forEach(function (e) { V.disc(k, e, 3.1, 0.33, 0.06, 'gsBrownP', 12); V.disc(k, e, 3.1, 0.23, 0.08, 'esDark', 12); }); V.ring(k, 3.12, 5.8, 2.5, 0.2, 0.1, 'esIvory', { n: 12, key: true }); [2.28, 3.12, 3.96].forEach(function (e) { V.slab(k, e - 0.035, e + 0.035, 4.5, 5.75, -0.08, 'esIvory', { z0: -0.25 }); }); [1.8, 4.44].forEach(function (e) { V.slab(k, e - 0.08, e + 0.08, 4.4, 5.8, 0.07, 'esIvory'); }); V.slab(k, 1.7, 4.55, 5.75, 5.9, 0.1, 'esIvory', U); V.slab(k, 1.75, 4.5, 4.2, 4.42, 0.32, 'esDark', U); V.slab(k, 1.8, 4.45, 4.42, 4.62, 0.28, 'vIvy1'); for (i = 0; i < 5; i++) V.slab(k, 5.09 + i * 0.18 - 0.012, 5.09 + i * 0.18 + 0.012, 0.9, 2.4, 0.04, 'vIron');
  });
  // 206 East 20th Street: a studio painted plum, two tall windows with round heads over an iron balcony, a deep white cornice and a skylight along the roof
  lot('es20e206', [1251.2, 2007.7], [1254.4, 1999.4], [1248.9, 1999.4], 2014.2, 12.4, [[0, 12.4, 'gsPlum', [[0.95, 0.35, 0.85, 3.4, 'd'], [2.1, 0.35, 0.85, 3.4, 'd'], [4.1, 1, 1.5, 3, 'v'], [1.5, 6, 1.7, 2.7, 'v', 0.85], [4, 6, 1.7, 2.7, 'v', 0.85]]]], 'hredP', function (k, l) {
    V.run(k, 0, l, 11.2, V.crown(0.8, 1.2), 'vWhite'); V.slab(k, 0, l, 4.9, 5.15, 0.24, 'gsPlum', U); k.quad([0, 12.4, -0.6], [l, 12.4, -0.6], [l, 14.3, -3.2], [0, 14.3, -3.2], 'vPane', P0); k.quad([l, 12.1, -5], [0, 12.1, -5], [0, 14.3, -3.2], [l, 14.3, -3.2], 'esGrane', P0); k.poly([[0, 12.1, -0.6], [0, 14.3, -3.2], [0, 12.1, -5]], 'esGrane', { n: [-1, 0, 0] }); k.poly([[l, 12.1, -0.6], [l, 14.3, -3.2], [l, 12.1, -5]], 'esGrane', { n: [1, 0, 0] });
  }, function (k, l) {
    [1.5, 4].forEach(function (x) { V.ring(k, x, 8.7, 1.7, 0.24, 0.12, 'gsPlum', { n: 11, key: true }); [-0.28, 0.28].forEach(function (d) { V.slab(k, x + d - 0.03, x + d + 0.03, 6, 9.45, -0.1, 'vWhite', { z0: -0.25 }); }); [6.9, 7.8, 8.7].forEach(function (y) { V.slab(k, x - 0.85, x + 0.85, y - 0.03, y + 0.03, -0.1, 'vWhite', { z0: -0.25 }); }); }); [3.6, 4.1, 4.6].forEach(function (x) { V.slab(k, x - 0.025, x + 0.025, 1, 4, -0.1, 'vWhite', { z0: -0.25 }); }); [2, 3].forEach(function (y) { V.slab(k, 3.35, 4.85, y - 0.025, y + 0.025, -0.1, 'vWhite', { z0: -0.25 }); });
    V.slab(k, 0.2, l - 0.2, 5.45, 5.6, 0.75, 'esDark', U); V.rails(k, 0.2, l - 0.2, 0.7, 5.6, 0.9, { gap: 0.13 }); for (var i = 0; i < 9; i++) V.slab(k, 0.25 + i * 0.6, 0.45 + i * 0.6, 11, 11.45, 0.5, 'vWhite', U); [0.42, 1.52, 2.62].forEach(function (x) { V.slab(k, x - 0.09, x + 0.09, 0, 4.2, 0.1, 'gsPlum'); }); V.slab(k, 0.3, 2.75, 4.2, 4.5, 0.2, 'gsPlum', U); V.slab(k, 0.4, 2.65, 0, 0.33, 0.6, 'esGrane'); V.rails(k, 2.9, l, 1.3, 0.05, 1, { gap: 0.15 });
  });

  // ------------------------------------------------------------------ 29 Union Square West, corner of 16th: the glass front of 1960 with sea-green panels under its windows
  RP.EastData.esUnion29 = { c: [738.1, 2310.2], f: 5, y: 1960, a: '29 Union Square', t: [[0, 18.3, [713.5, 2297.3, 757.1, 2297.1, 757.2, 2317.1, 713.6, 2317.4]]], s: [['e', 757.1, 2307.1, 20, -1, 0, 1], ['n', 735.3, 2297.2, 43.6, 11, 3, 1]] };
  O.towers({ esUnion29: 'b #7fa09b #3f6f6a | Black 4.6 | fresh office' });

  // ------------------------------------------------------------------ 857 Broadway, corner of 17th at the head of Union Square: a red side wall with a fire escape, round the corner a front of yellow iron and glass
  (function () {
    var W = [[721.3, 2204.8], [748.4, 2204.8]], Y = [[[748.4, 2204.8], [752.8, 2204.8]], [[752.8, 2204.8], [754.5, 2202.8]], [[754.5, 2202.8], [752.8, 2196.9]]], P = [721.2, 2196.8, 752.8, 2196.9, 754.5, 2202.8, 752.8, 2204.8, 721.3, 2204.8], X = [[[2.2, 2.7]], [[1.3, 1.5]], [[1.25, 1.45], [3.07, 1.45], [4.9, 1.45]]], F = [[7.4, 3.2], [12.2, 2.7], [16.1, 2.7]], red = [];
    tex('gsYel', 'stucco', '#b08d50', { rough: 0.6 }); tex('gsUnRed', 'brick', '#6d2a2d', { rough: 0.85 });
    [1.6, 4.6, 8, 14.6, 18.4, 21.2].forEach(function (x, i) { [8.2, 12.4, 16.2].forEach(function (y, j) { if (!(j === 0 && (i === 1 || i === 2))) red.push([x, y, 1.05, 2]); }); });
    var low = [], x; for (x = 1.6; x < 20; x += 2.6) low.push([x, 0.9, 2.1, 2.5, 'v'], [x, 4, 2.1, 1, 'v']);
    V.GRAND = (V.GRAND || []).filter(function (o) { return !o.r || o.r[0] !== '857 Broadway' && !(o.r[0] === '78 Irving Place' && o.r[4] < 6); });
    L.add('esUnion857', { x: 740, z: 2201, near: 120, high: 10, local: true, cut: [[745.3, 2200.3, 1]], shell: function (k) {
      Q.wall(k, W[0], W[1], 0, 20, 'gsUnRed', low.concat(red)); k.at(); [[P[0], P[1], P[2], P[3]], [P[8], P[9], P[0], P[1]]].forEach(function (e) { var n = Math.hypot(e[2] - e[0], e[3] - e[1]); k.face(e[0], e[1], e[2], e[3], 0, [0, 0, n, 0, n, 20, 0, 20], [], 'gsUnRed', { noFoot: true }); k.face(e[2], e[3], e[0], e[1], 0, [0, 0, n, 0, n, 20, 0, 20], [], 'gsUnRed', { noFoot: true }); });
      Y.forEach(function (e, i) { var o = []; X[i].forEach(function (q) { F.forEach(function (f) { o.push([q[0], f[0], q[1], f[1], 'v']); }); o.push([q[0], i === 1 ? 0.1 : 0.7, q[1], i === 1 ? 3 : 2.5, 'v'], [q[0], 4.1, q[1], 1.1, 'v']); }); k.at(); Q.wall(k, e[0], e[1], 0, 20, 'gsYel', o); }); k.at(); k.cap(L.wound(P), 19.9, 'gravel');
      [W].concat(Y).forEach(function (e, i) { var l = V.front(k, e[0], e[1]); V.run(k, 0, l, 19.4, V.crown(0.75, 1.25), 'gsYel'); if (i) [[5.7, 6.8, 0.3], [11, 11.7, 0.22], [15.2, 15.7, 0.18]].forEach(function (b) { V.slab(k, -0.05, l + 0.05, b[0], b[1], b[2], 'gsYel', U); }); else { V.slab(k, 0, 20.4, 5.4, 6.3, 0.3, 'gsYel', U); for (var j = 0; j < 9; j++) V.slab(k, Math.max(0, 0.3 + j * 2.6 - 0.24), 0.3 + j * 2.6 + 0.24, 0, 5.4, 0.16, 'gsYel'); V.slab(k, 0, 20.4, 3.5, 3.95, 0.12, 'gsYel', U); } });
      k.at(); E.solid(k, [[0, 20.5, L.wound(P)]], 185);
    }, detail: function (k) {
      var l = V.front(k, W[0], W[1]), i; Q.sills(k, red, 'gsUnRed'); V.escape(k, 16.5, 5.6, [7.6, 11.8, 15.7]); [4.6, 8].forEach(function (x) { V.oriel(k, x - 1.35, x + 1.35, 7.2, 11.4, 'gsYel'); }); for (i = 0; i < 40; i++) V.slab(k, i * 0.68 + 0.1, i * 0.68 + 0.32, 19.3, 19.75, 0.5, 'gsYel', U); V.text(k, 'THE DAILY GRIND', 9.4, 3.58, 0.26, 0.14, 'vBlack');
      Y.forEach(function (e, n) { var l = V.front(k, e[0], e[1]), y; X[n].forEach(function (q) { F.forEach(function (f) { y = f[0] + f[1] * 0.45; [[q[0] - q[1] / 2, q[0] - q[1] / 2 + 0.09], [q[0] + q[1] / 2 - 0.09, q[0] + q[1] / 2]].forEach(function (x) { V.slab(k, x[0], x[1], f[0], f[0] + f[1], -0.08, 'vBlack', { z0: -0.25 }); }); V.slab(k, q[0] - q[1] / 2, q[0] + q[1] / 2, y, y + 0.09, -0.08, 'vBlack', { z0: -0.25, under: true }); V.slab(k, q[0] - q[1] / 2 - 0.1, q[0] + q[1] / 2 + 0.1, f[0] - 0.16, f[0], 0.2, 'gsYel', U); }); });
        [0.18, l - 0.18].forEach(function (x) { F.forEach(function (f) { V.slab(k, x - 0.15, x + 0.15, f[0] - 0.3, f[0] + f[1] + 0.3, 0.14, 'gsYel'); }); V.slab(k, x - 0.17, x + 0.17, 0, 5.7, 0.18, 'gsYel'); }); for (var x = 0.2; x < l; x += 0.55) V.slab(k, x, x + 0.18, 19.3, 19.75, 0.5, 'gsYel', U); if (n === 2) V.text(k, 'DAILY GRIND', l / 2, 3.5, 0.24, 0.05, 'vBlack'); });
      k.at();
    } });
  })();
  // ------------------------------------------------------------------ 105 East 15th Street: ten floors of brown stone, two round bays side by side up the whole front, a porch of tall columns with a balustrade
  (function () {
    var A = [956.2, 2360], B = [971.5, 2360], C = [5.55, 9.75], y0 = 7.4, f = 3.1, out = [], i; for (i = 0; i < 8; i++) out.push([1.6, y0 + 0.55 + i * f, 1.25, 1.95], [13.7, y0 + 0.55 + i * f, 1.25, 1.95]);
    tex('gsUmb', 'stone', '#6a5b50', { rough: 0.85, jw: 1, jh: 0.5 }); tex('gsUmbP', 'stucco', '#6f6054', { rough: 0.8 }); L.style('gsUmbW', { kind: 1, bay: 1.4, fh: 3.1, w: 0.86, h: 1.95, sill: 0.55, n: 1, dep: 0.16, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#6f6054', mu: '#2b2826', mw: 0.1, e: 0, bl: 0.45, lit: 0.9, rough: 0.8 });
    function arc(x, r) { var p = [], j; for (j = 0; j <= 4; j++) p.push([x + Math.cos(Math.PI * j / 4) * r, Math.sin(Math.PI * j / 4) * r * 0.62]); return p; }
    function band(k, x, r, a, b) { var p = arc(x, r), j; for (j = 0; j < 4; j++) k.wall(p[j][0], p[j][1], p[j + 1][0], p[j + 1][1], a, b, 'gsUmbP', P0); [[b, 1], [a, -1]].forEach(function (q) { k.poly(p.map(function (v) { return [v[0], q[0], v[1]]; }), 'gsUmbP', { n: [0, q[1], 0] }); }); }
    house('ew15e105', { P: [956.2, 2331.8, 971.5, 2331.8, 971.5, 2360, 956.2, 2360], front: [A, B], H: 33.8, bands: [[0, 7.4, 'gsUmb', [[1.6, 0.9, 1.2, 1.9], [1.6, 4.2, 1.2, 1.9], [13.7, 0.9, 1.2, 1.9], [13.7, 4.2, 1.2, 1.9], [7.65, 0.4, 2.2, 3, 'd'], [5, 0.9, 1.2, 2.2], [10.3, 0.9, 1.2, 2.2], [5, 4.2, 1.2, 1.9], [7.65, 4.2, 1.2, 1.9], [10.3, 4.2, 1.2, 1.9]]], [7.4, 33.8, 'gsUmb', out]],
      far: function (k, l) { C.forEach(function (x) { var p = arc(x, 2.05), j; for (j = 0; j < 4; j++) k.wall(p[j][0], p[j][1], p[j + 1][0], p[j + 1][1], y0, y0 + 8 * f, 'gsUmbW', { n: 1, fl: 8 }); band(k, x, 2.2, y0 + 8 * f, 32.7); }); V.run(k, 0, l, 32.6, V.crown(0.9, 1.2), 'gsUmbP'); V.slab(k, 3.3, 12, 6.4, 7.05, 1.9, 'gsUmbP', U); },
      more: function (k, l) {
        C.forEach(function (x) { for (var i = 0; i < 8; i++) band(k, x, 2.16, y0 + i * f - 0.12, y0 + i * f + 0.42); }); Q.sills(k, out, 'gsUmbP'); [3.8, 6.3, 9, 11.5].forEach(function (x) { k.column(x, 1.6, 0.24, 0.5, 6.4, 'gsUmbP'); V.slab(k, x - 0.32, x + 0.32, 0, 0.5, 1.92, 'gsUmbP', { z0: 1.28 }); V.slab(k, x - 0.32, x + 0.32, 6.1, 6.4, 1.92, 'gsUmbP', { z0: 1.28, under: true }); });
        k.balustrade(3.4, 11.9, 1.7, 7.05, 0.75, 'gsUmbP'); V.slab(k, 6.4, 8.9, 0, 0.4, 1.2, 'gsUmbP'); for (var i = 0; i < 40; i++) { V.slab(k, 0, i % 2 ? 0.42 : 0.62, 7.5 + i * 0.62, 8.06 + i * 0.62, 0.05, 'gsUmbP'); V.slab(k, l - (i % 2 ? 0.42 : 0.62), l, 7.5 + i * 0.62, 8.06 + i * 0.62, 0.05, 'gsUmbP'); } V.slab(k, 0, l, 7, 7.35, 0.15, 'gsUmbP', U); V.rails(k, 0.1, 3.3, 1.7, 0.05, 1.05, { gap: 0.16 }); V.rails(k, 12, l - 0.1, 1.7, 0.05, 1.05, { gap: 0.16 });
      } });
  })();

  // draws with other styles in the place of some: every call of the kit gets the new name
  function recolor(k, f, self, args, map) {
    var names = Object.keys(k).filter(function (n) { return typeof k[n] === 'function'; }), proto = Object.getPrototypeOf(k), old = {}; for (var n in proto) if (typeof proto[n] === 'function' && names.indexOf(n) < 0) names.push(n);
    names.forEach(function (n) { var had = Object.prototype.hasOwnProperty.call(k, n), g = k[n]; old[n] = had ? g : null; k[n] = function () { for (var i = 0; i < arguments.length; i++) if (typeof arguments[i] === 'string' && map[arguments[i]]) arguments[i] = map[arguments[i]]; else if (arguments[i] && arguments[i].top && map[arguments[i].top]) arguments[i] = Object.assign({}, arguments[i], { top: map[arguments[i].top] }); return g.apply(this, arguments); }; });
    try { f.apply(self, args); } finally { names.forEach(function (n) { if (old[n]) k[n] = old[n]; else delete k[n]; }); }
  }
})();
