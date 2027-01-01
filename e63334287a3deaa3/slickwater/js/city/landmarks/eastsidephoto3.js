/*
 * More East Side buildings after open photographs (credits/eastside.md): the red and cream corner house at 14th Street and Second Avenue, the Hebrew Technical School for Girls at 15th,
 * the Bank for Savings and 300 Park Avenue South at 22nd, East Midtown Plaza, 19 Gramercy Park South, Gramercy House with its turquoise tiles, the picture house on 23rd, the Murray Hill post office on 36th. Uses the pieces of eastsidephoto2.js; must load after it.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, E = L.E, V = RP.Villages, O = RP.East, M = O.more, Q = O.photo, at = Q.at, rect = Q.rect, half = Q.half, hole = Q.hole, tex = Q.tex, U = { under: true };
  tex('egRed', 'brick', '#6b3532'); tex('egCream', 'stone', '#b9a98c', { jw: 1.2, jh: 0.6 }); tex('egDark', 'stucco', '#2b2523', { rough: 0.6 }); tex('egEsc', 'stucco', '#70302c', { rough: 0.6 }); tex('egYellow', 'stucco', '#c9a227', { rough: 0.6 }); tex('egBlue', 'stucco', '#2b4c8c', { rough: 0.6 });
  tex('egScarlet', 'brick', '#6e4039'); tex('egLime', 'stone', '#b5b3ab', { jw: 1.5, jh: 0.6 }); tex('egMetal', 'stucco', '#3d4643', { metal: 0.3, rough: 0.5 });
  tex('egTile', 'stucco', '#a88a5c', { rough: 0.35, jw: 0.6, jh: 0.35 }); tex('egTurq', 'stucco', '#4b8278', { rough: 0.3 }); tex('egNavy', 'stucco', '#2a4560', { rough: 0.35 });
  tex('egBrown', 'brick', '#6a5247'); tex('egStripe', 'stucco', '#b3a48c', { rough: 0.75 }); tex('egPost', 'brick', '#64403a'); tex('egPanel', 'stucco', '#7a483a', { rough: 0.7 }); tex('egTeal', 'stucco', '#4a7480', { rough: 0.5 });
  function quoins(k, x, w, y0, y1, s) { for (var y = y0, i = 0; y < y1 - 0.3; y += 0.62, i++) V.slab(k, x - (i % 2 ? w : w * 0.65), x + (i % 2 ? w : w * 0.65), y, Math.min(y1, y + 0.56), 0.1, s, U); }
  function canopy(k, w, d, y, s, name) { var i, a, b, P = []; for (i = 0; i < 8; i++) { a = Math.PI * i / 8; b = Math.PI * (i + 1) / 8; k.quad([Math.cos(a) * w, y + Math.sin(a) * 1.1, d], [Math.cos(a) * w, y + Math.sin(a) * 1.1, 0.1], [Math.cos(b) * w, y + Math.sin(b) * 1.1, 0.1], [Math.cos(b) * w, y + Math.sin(b) * 1.1, d], s); } for (i = 0; i <= 8; i++) P.push([Math.cos(Math.PI * i / 8) * w, y + Math.sin(Math.PI * i / 8) * 1.1, d]); k.poly(P, s, { n: [0, 0, 1] }); V.text(k, name, 0, y + 0.3, 0.3, d + 0.03, 'vWhite', {}); [-w + 0.05, w - 0.05].forEach(function (x) { V.slab(k, x - 0.04, x + 0.04, 0, y, d, 'steel', { z0: d - 0.08 }); }); }
  function dentils(k, a, b, y0, y1, d, s, gap) { for (var x = a; x < b; x += gap) V.slab(k, x, x + gap * 0.5, y0, y1, d, s, { under: true, top: false }); }

  // ------------------------------------------------------------------ 231 to 235 Second Avenue, corner of 14th: one house of about 1900, bands of red brick, cream bays from the first floor to the cornice, red fire escapes
  var C231 = [['e', 1405.35, 2440.9, 31.5, [3, 14, 28.4], [7.1, 9.9, 18, 20.8, 24], [8.5, 19.4], 1], ['s', 1405.35, 2441, 20, [3, 14.2], [6.6, 9.4, 17.8], [8, 17.6], 0]];
  function corner231(k, near) {
    var top = 22.4, g = 4.3, fh = 3.62;
    if (!near) { k.prism(L.wound([1385.4, 2441, 1385.4, 2425.8, 1387.3, 2425.8, 1387.3, 2409.4, 1405.35, 2409.4, 1405.35, 2441]), 0, top, 'egRed', { top: 'gravel' }); V.solid(k, 1385.4, 1405.35, 2409.4, 2441, 0, top); }
    C231.forEach(function (f, side) {
      if (side) at(k, 's', 1385.35, 2441); else at(k, 'e', 1405.35, 2440.95); var len = f[3], X = function (d) { return side ? len - d : d; }, i, y;
      if (!near) { V.slab(k, 0, len, 0, g, 0.12, 'egCream', U); V.slab(k, 0, len, g - 0.35, g, 0.4, 'egCream', U); V.slab(k, 0, len, top - 0.9, top - 0.4, 0.35, 'egDark', U); V.slab(k, side ? 0 : -0.8, side ? len + 0.8 : len, top - 0.4, top + 0.5, 0.95, 'egDark', U); f[4].forEach(function (d) { V.slab(k, X(d) - 1.5, X(d) + 1.5, g, top - 0.9, 0.18, 'egCream', U); }); }
      for (i = 0; i < 5; i++) {
        y = g + i * fh + 0.85; f[4].forEach(function (d) { hole(k, near, X(d), y, 1.95, i === 3 ? 1.75 : 2.15, { z: 0.18, t: 'egCream', round: i === 3 ? 1 : 0, bars: near ? [2, 1] : 0 }); if (near && i !== 3) V.slab(k, X(d) - 1.1, X(d) + 1.1, y + 2.45, y + 2.7, 0.42, 'egCream', U); }); f[5].forEach(function (d) { hole(k, near, X(d), y, 1.05, 2.1, { t: 'egCream' }); });
      }
      if (near) { quoins(k, X(0.75), 0.7, g, top - 0.9, 'ehBase'); quoins(k, X(len - 0.5), 0.5, g, top - 0.9, 'ehBase'); f[6].forEach(function (d) { V.escape(k, X(d), side ? 3.4 : 4.4, [1, 2, 3, 4].map(function (n) { return g + n * fh + 0.35; }), { s: 'egEsc' }); }); dentils(k, 0.1, len, top - 0.4, top - 0.1, 0.8, 'egDark', 0.9); }
      var shop = function (a, b, wall, aw, name, ink) { var x0 = Math.min(X(a), X(b)), x1 = Math.max(X(a), X(b)); if (!near) { V.slab(k, x0, x1, 0, 3.7, 0.2, wall); rect(k, x0 + 0.35, x1 - 0.35, 0.75, 2.75, 0.23, 'vPane'); } else { V.slab(k, x0 + 0.2, x1 - 0.2, 0.62, 0.75, 0.3, 'esDark', U); V.awning(k, x0 + 0.05, x1 - 0.05, 3.65, 1.15, aw, { h: 0.55, fall: 0.5 }); V.text(k, name, (x0 + x1) / 2, 2.67, 0.34, 1.19, ink || 'vWhite', { w: 1 }); [0.33, 0.66].forEach(function (t) { V.slab(k, x0 + (x1 - x0) * t - 0.05, x0 + (x1 - x0) * t + 0.05, 0.1, 2.75, 0.28, 'esDark'); }); } };
      if (side) { shop(0.1, 6.6, 'egYellow', 'egYellow', 'SECOND AV SECOND CUP', 'egBlue'); shop(6.9, 13.2, 'esDark', 'egBlue', 'LONG STORY SHORT RIBS'); shop(13.5, 19.8, 'esDark', 'egDark', 'NAIL IT  NAILS'); } else {
        shop(0.1, 7.6, 'egYellow', 'egBlue', 'FOURTEEN KARAT DELI'); [10, 13, 23.6, 26.6, 29.4].forEach(function (d) { hole(k, near, d, 1.3, 1.2, 1.9, { t: 'egCream' }); });
        [16.2, 20.6].forEach(function (d) { hole(k, near, d, 0.7, 1.25, 2.5, { d: 'esOak', t: 'egCream' }); if (!near) { V.slab(k, d - 1.25, d + 1.25, 3.45, 3.95, 1.3, 'egCream', U); V.slab(k, d - 1.2, d + 1.2, 0, 0.7, 1.5, 'egCream'); } else { [-0.95, 0.95].forEach(function (e) { k.column(d + e, 1.05, 0.17, 0.7, 3.45, 'egCream', { order: 1, n: 8 }); }); [0, 1, 2].forEach(function (s) { V.slab(k, d - 0.8, d + 0.8, 0, 0.55 - s * 0.18, 1.8 + s * 0.3, 'egCream', { z0: 1.5 }); }); } }); if (near) { V.rails(k, 8.2, 14.7, 1.7, 0.1, 1.1, {}); V.rails(k, 22, 31, 1.7, 0.1, 1.1, {}); }
      } k.at();
    });
  }
  L.add('es231second', { x: 1396, z: 2425, near: 110, high: 10, local: true, cut: [[1394.7, 2431.6, 1], [1393.7, 2417.8, 1]], shell: function (k) { corner231(k, false); }, detail: function (k) { corner231(k, true); } });

  // ------------------------------------------------------------------ the Hebrew Technical School for Girls (1905), Second Avenue and 15th Street: grey limestone foot with wide flat arches, red brick with white quoins, a white top floor with red panels
  function techschool(k, d, near) {
    if (!near) { var P = L.wound(d.t[0][2]); k.prism(P, 0, 5.6, 'egLime', { top: false }); k.prism(P, 5.6, 17.9, 'egScarlet', { top: false }); k.prism(P, 17.9, 24.1, 'egLime', { top: 'gravel' }); d.t.slice(1).forEach(function (t) { k.prism(L.wound(t[2]), t[0], Math.min(t[1], 30), 'egMetal', { top: 'gravel' }); }); k.at(); E.solid(k, d.t, 185); }
    [['w', 1440.3, 2397.6, 16.9, [-13.2, -6.6, 0, 6.6, 13.2]], ['n', 1450.3, 2380.8, 10, [-6.2, 0, 6.2]]].forEach(function (f, side) {
      at(k, f[0], f[1], f[2]); var w = f[3], X = f[4];
      if (!near) { V.slab(k, -w, w, 0, 1.1, 0.25, 'egLime'); V.slab(k, -w, w, 5.3, 5.8, 0.35, 'egLime', U); V.slab(k, -w, w, 17.7, 18.1, 0.35, 'egLime', U); V.slab(k, -w, w, 21.3, 21.9, 0.6, 'egLime', U); V.slab(k, -w, w, 23.7, 24.3, 0.3, 'egLime', U); for (var i = 0; i < X.length - 1; i++) { var m = (X[i] + X[i + 1]) / 2; rect(k, m - 0.75, m + 0.75, 18.9, 20.7, 0.04, 'egScarlet'); } }
      else { [-w + 0.7, w - 0.7].forEach(function (x) { quoins(k, x, 0.7, 5.8, 17.7, 'egLime'); }); for (var y = 1.3; y < 5.2; y += 0.68) V.slab(k, -w, -w + 1.6, y, y + 0.6, 0.07, 'egLime', U); dentils(k, -w, w, 21, 21.3, 0.4, 'egLime', 0.7); }
      X.forEach(function (x) {
        [6.7, 10.5, 14.2].forEach(function (y, i) { hole(k, near, x, y, 2.9, 2.3, { t: 'egLime', bars: near ? [3, 2] : 0 }); if (near) { V.slab(k, x - 0.25, x + 0.25, y + 2.2, y + 2.75, 0.28, 'egLime', U); V.slab(k, x - 1.95, x - 1.45, y + 1.7, y + 2.6, 0.14, 'egLime', U); V.slab(k, x + 1.45, x + 1.95, y + 1.7, y + 2.6, 0.14, 'egLime', U); } }); hole(k, near, x, 18.7, 2.6, 2.1, { t: 'egLime', bars: near ? [3, 2] : 0 });
        if (!side && !x) return; hole(k, near, x, 1.7, 3, 1.9, { t: 'egLime', bars: near ? [3, 2] : 0 }); rect(k, x - 1.15, x + 1.15, 3.6, 4.1, 0.03, 'esDark');
      });
      if (!side) { hole(k, near, 0, 0.8, 2.4, 2.4, { round: 1, d: 'esOak', t: 'egLime' }); if (!near) { V.slab(k, -2.2, 2.2, 4.75, 5.3, 0.8, 'egLime', U); V.slab(k, -2, 2, 0, 0.8, 1.2, 'egLime'); } else { [-1.8, 1.8].forEach(function (x) { V.slab(k, x - 0.28, x + 0.28, 0.8, 4.75, 0.3, 'egLime'); V.lantern(k, x, 3, 0.4, 0.6); }); [0, 1, 2].forEach(function (i) { V.slab(k, -1.7, 1.7, 0, 0.6 - i * 0.2, 1.5 + i * 0.32, 'egLime', { z0: 1.2 }); }); V.text(k, 'HEBREW TECHNICAL SCHOOL FOR GIRLS', 0, 22.35, 0.6, 0.06, 'esDark', { w: 1.05, sp: 2 }); E.flag(k, 3.4, 7, 0.2, 3, 'us'); V.fence(k, -w, 2, -2.4, 2, 0.12, 1.2, { gap: 0.2 }); V.fence(k, 2.4, 2, w, 2, 0.12, 1.2, { gap: 0.2 }); } }
      k.at();
    });
    at(k, 's', 1450.3, 2414.5); [6.7, 10.5, 14.2, 18.7].forEach(function (y) { [-4, 4].forEach(function (x) { hole(k, false, x, y, 1.9, 2.2, {}); }); }); k.at();
  }
  M.es15e304 = { door: 1, body: function (k, d) { techschool(k, d, false); }, detail: function (k, d) { techschool(k, d, true); } };

  // ------------------------------------------------------------------ the Bank for Savings (1894), 280 Park Avenue South: three great arches on each street, a cut corner with one square window, a balustrade; the tower behind it is chelsea-big.js's
  tex('egBank', 'stone', '#a19a90', { jw: 1.3, jh: 0.65 }); tex('egBankT', 'stone', '#aca59a'); tex('egAwn', 'stucco', '#1d3a30', { rough: 0.8 });
  function bank(k, near) {
    [[864.1, 1846.8, Math.PI, 9.8, 1], [876.8, 1849.9, Math.PI * 0.75, 4.1, 0], [879.65, 1864.9, Math.PI / 2, 12.1, 1]].forEach(function (f) {
      k.at(f[0], f[1], f[2]); var w = f[3], z = 0.3, X = [-0.62 * w, 0, 0.62 * w];
      if (!near) { V.slab(k, -w, w, 0, 15.8, z, 'egBank', U); V.slab(k, -w, w, 0, 1.2, z + 0.2, 'egBankT'); V.slab(k, -w, w, 6.2, 6.6, z + 0.35, 'egBankT', U); V.slab(k, -w, w, 7, 7.2, z + 0.25, 'egBankT', U); V.slab(k, -w, w, 14.7, 15.1, z + 0.5, 'egBankT', U); V.slab(k, -w - 0.3, w + 0.3, 15.1, 15.8, z + 1, 'egBankT', U); V.slab(k, -w, w, 16.75, 17, z + 0.3, 'egBankT', { z0: -0.1, under: true }); V.slab(k, -w, w, 15.8, 16, z + 0.3, 'egBankT', { z0: -0.1 }); }
      else { for (var x = -w + 0.2; x < w; x += 0.45) V.slab(k, x, x + 0.16, 16, 16.75, z + 0.15, 'egBankT', { z0: 0.1, top: false }); dentils(k, -w, w, 14.75, 15.1, z + 0.75, 'egBankT', 0.75); }
      if (f[4]) { X.forEach(function (x) { hole(k, near, x, 7.9, 2.7, 3.5, { z: z, round: 1, t: 'egBankT', bars: near ? [2, 2] : 0 }); if (!near) V.slab(k, x - 0.11, x + 0.11, 7.9, 12.5, z + 0.12, 'egBankT'); hole(k, near, x, 1.9, 1.7, 2.9, { z: z, t: 'egBankT' }); if (near) { V.ring(k, x, 11.4, 3.3, 0.35, z + 0.2, 'egBankT', { n: 10, full: true }); V.awning(k, x - 1, x + 1, 5, 0.95 + z, 'egAwn', { h: 0.75, fall: 0.2 }); [-1.75, 1.75].forEach(function (e) { k.column(x + e, z + 0.12, 0.17, 7.9, 11.4, 'egBankT', { order: 1, n: 7 }); }); } }); if (near) V.text(k, 'THE BANK FOR SAVINGS', 0, 6.63, 0.33, z + 0.05, 'esDark', { w: 1.1, sp: 2 }); }
      else { hole(k, near, 0, 7.9, 4.2, 5, { z: z, t: 'egBankT', bars: near ? [3, 3] : 0 }); if (!near) { V.slab(k, -2.3, 2.3, 0, 5.6, z + 0.15, 'egBankT'); rect(k, -1.8, 1.8, 0.1, 5, z + 0.18, 'esDark'); } else { V.text(k, 'SAVE MORE', 0, 4.35, 0.42, z + 0.24, 'esRustRed', { w: 1 }); V.text(k, 'SUPERMARKET', 0, 3.75, 0.36, z + 0.24, 'esRustRed', { w: 1 }); V.awning(k, -2.2, 2.2, 3.5, 1.7, 'egAwn', { h: 0.6, fall: 0.35 }); [-0.9, 0, 0.9].forEach(function (x) { V.slab(k, x - 0.04, x + 0.04, 0.1, 2.9, z + 0.25, 'steel'); }); } }
    }); k.at();
  }
  (function () { var b = L.by.parkSouth280; if (!b) return; var s = b.shell, d = b.detail; b.shell = function (k) { s.apply(this, arguments); k.at(); bank(k, false); }; b.detail = function (k) { if (d) d.apply(this, arguments); k.at(); bank(k, true); }; })();

  // ------------------------------------------------------------------ 300 Park Avenue South (1910), corner of 22nd: a pale stone foot with arches two floors high, brown brick with windows in pairs, arches in threes under a green copper cornice
  tex('egLimeB', 'stone', '#b8a898', { jw: 1.8, jh: 0.75 }); tex('egCu', 'stucco', '#3f5a4e', { rough: 0.7, grit: 0.7 });
  L.style('egPair', { kind: 1, bay: 5.8, fh: 4.5, w: 3.3, h: 2.5, sill: 1, n: 2, mw: 0.62, dep: 0.2, px: 1, py: 2, fr: 0.05, tex: 'brick', wall: '#6d584c', mu: '#6d584c', bl: 0.45, e: 0.3, rough: 0.88 }); tex('egBrownP', 'brick', '#6d584c');
  function pas300(k, near) {
    var P = L.wound([849.3, 1799.5, 849.4, 1827.8, 880, 1827.8, 880, 1793.6, 862.1, 1793.7, 862, 1799.4]);
    if (!near) { k.prism(P, 0, 15.2, 'egLimeB', { top: false }); k.prism(P, 15.2, 19.5, 'egBrownP', { top: false }); k.prism(P, 19.5, 55.5, 'egPair', { top: false }); k.prism(P, 55.5, 63.8, 'egBrownP', { top: 'gravel' }); k.at(); k.prism(L.wound([862.1, 1793.7, 861.5, 1800.4, 877, 1800.4, 877, 1793.7]), 63.8, 72, 'egBrownP', { top: 'gravel' }); k.at(); V.solid(k, 849.4, 880, 1799.5, 1827.8, 0, 63.8); V.solid(k, 862, 880, 1793.7, 1799.5, 0, 63.8); }
    [['s', 864.7, 1827.8, 15.3, 5], ['e', 880, 1810.7, 17.1, 6]].forEach(function (f, side) {
      at(k, f[0], f[1], f[2]); var w = f[3], n = f[4], b = w * 2 / n, i, x;
      if (!near) { V.slab(k, -w, w, 0, 0.9, 0.2, 'ehStoneT'); [[10.4, 0.25], [14.9, 0.4], [19.3, 0.35], [55.3, 0.35]].forEach(function (q) { V.slab(k, -w, w, q[0], q[0] + 0.4, q[1], 'egLimeB', U); }); V.slab(k, side ? -w - 1.4 : -w, side ? w : w + 1.4, 62.6, 63.9, 1.5, 'egCu', U); V.slab(k, -w, w, 61.8, 62.6, 0.6, 'egCu', U); }
      else dentils(k, -w, w, 62.1, 62.6, 1.2, 'egCu', 1.1);
      for (i = 0; i < n; i++) { x = -w + (i + 0.5) * b; hole(k, near, x, 0.2, 3.7, 7.3, { round: 1, t: 'egLimeB', g: 'vPane', bars: near ? [3, 0] : 0 }); if (!near) V.slab(k, x - 1.85, x + 1.85, 4.6, 5.5, 0.12, 'egDark', U); [-0.95, 0.95].forEach(function (e) { hole(k, near, x + e, 11.7, 1.3, 2.4, {}); hole(k, near, x + e, 16.1, 1.25, 1.75, { round: 1, t: 'egLimeB' }); }); [-1.35, 0, 1.35].forEach(function (e) { hole(k, false, x + e, 56.9, 1.05, 3.2, { round: 1 }); }); if (near) V.ring(k, x, 60.2, 4.3, 0.3, 0.12, 'egLimeB', { n: 10, full: false }); }
      if (near) { var N = side ? ['PILL OF GOODS', 'PILL OF GOODS', '', 'THE LONG LUNCH', '', 'CHANGE OF HEART BANK'] : ['THE LONG LUNCH', '', '300', '', 'PILL OF GOODS']; for (i = 0; i < n; i++) if (N[i]) V.text(k, N[i], -w + (i + 0.5) * b, 4.88, 0.32, 0.16, N[i] === '300' ? 'vGold' : 'glowwhite', { w: 0.9 }); }
      k.at();
    });
  }
  L.add('es300park', { x: 864.4, z: 1810, near: 120, high: 10, local: true, cut: [[864.4, 1805.3, 1]], shell: function (k) { pas300(k, false); }, detail: function (k) { pas300(k, true); } });

  // ------------------------------------------------------------------ East Midtown Plaza, 23rd to 25th Street at First Avenue (1970): dark brown brick, a pale line at every floor, on the low houses deep terraces with brick parapets, no two floors alike
  tex('egPlaza', 'brick', '#5f4e45'); tex('egLine', 'concrete', '#a39a8d');
  function plaza(k, d, from, terr) {
    var t = d.t[0], T = d.t.filter(function (q) { return q[1] - q[0] > 15; })[0] || t, P = L.wound(T[2]), top = T[1], f = 2.72, y, i = 0; k.at();
    for (y = 5 + f; y < top - 1; y += f) k.cornice(P, y, [[0, 0], [0.09, 0], [0.09, 0.26], [0, 0.26]], 'egLine', { quick: true });
    if (!terr) return; terr.forEach(function (r) { at(k, 's', r[0], r[1]); var w = r[2] / 2; for (y = 5 + f, i = r[3]; y < top - 1; y += f, i++) { var a = i % 3 === 0 ? -w : i % 3 === 1 ? -w * 0.4 : -w * 0.75, b = a + w * 1.35; V.slab(k, a, b, y - 0.1, y + 0.16, 1.7, 'egLine', U); V.slab(k, a, b, y + 0.16, y + 1.15, 1.7, 'egPlaza', { z0: 1.5 }); V.slab(k, a, a + 0.18, y + 0.16, y + 1.15, 1.5, 'egPlaza'); V.slab(k, b - 0.18, b, y + 0.16, y + 1.15, 1.5, 'egPlaza'); } }); k.at();
  }
  [['esFirst401'], ['esFirst401b'], ['esFirst401c', [[1473.7, 1733.2, 8.4, 0], [1482.5, 1734.5, 9.2, 1], [1491, 1733.2, 7.9, 2], [1499.6, 1734.5, 9.3, 0], [1509.5, 1733.2, 10.6, 1], [1519.3, 1734.5, 8.9, 2], [1528, 1732.3, 8.5, 0], [1540.5, 1729.9, 8.4, 1]]], ['esFirst401d', [[1562.7, 1729.4, 8.5, 1]]], ['esFirst401e', [[1571, 1731.6, 8.1, 0], [1583.5, 1732.2, 9.1, 1], [1592, 1732, 8, 2], [1600.4, 1732.2, 8.9, 0]]]].forEach(function (q) { M[q[0]] = { detail: function (k, d) { plaza(k, d, 0, q[1]); } }; });

  // ------------------------------------------------------------------ 19 Gramercy Park South, corner of Irving Place (1845, mansard of about 1860): salmon brick, dark shutters at every window, a heavy dark cornice, a slate roof with dormers
  tex('egFish', 'brick', '#85594a'); tex('egTrim', 'stucco', '#3a2a28', { rough: 0.6 }); tex('egSlateB', 'stone', '#5b626b', { jw: 0.5, jh: 0.3, rough: 0.6 }); tex('egFish2', 'brick', '#8d6257');
  function fish(k, near) {
    var x0 = 1062.9, x1 = 1071.45, z0 = 2001.4, z1 = 2017.8, z2 = 2031.2, c = 17.2, q;
    if (!near) {
      k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, c, 'egFish', { plain: true }); k.box((x0 + 1070.2) / 2, (z1 + z2) / 2, 1070.2 - x0, z2 - z1, 0, 21.6, 'egFish2', { plain: true, top: 'gravel' }); k.at();
      q = 0.9; k.quad([x0, c, z0 + q], [x0, c, z1], [x0 + 1, 21.3, z1], [x0 + 1, 21.3, z0 + 1], 'egSlateB', { flip: true, plain: true }); k.quad([x0, c, z1], [x0, c, z0], [x0 + 1, 21.3, z0 + 1], [x0 + 1, 21.3, z1], 'egSlateB', { plain: true }); k.quad([x0, c, z0], [x1, c, z0], [x1, 21.3, z0 + 1], [x0 + 1, 21.3, z0 + 1], 'egSlateB', { plain: true }); k.quad([x1, c, z0], [x0, c, z0], [x0 + 1, 21.3, z0 + 1], [x1, 21.3, z0 + 1], 'egSlateB', { plain: true });
      k.quad([x1, c, z1], [x1, c, z0], [x1, 21.3, z0 + 1], [x1, 21.3, z1], 'egFish2', { plain: true }); k.quad([x0 + 1, 21.3, z1], [x1, 21.3, z1], [x1, 21.3, z0 + 1], [x0 + 1, 21.3, z0 + 1], 'gravel', { plain: true }); V.solid(k, x0, x1, z0, z1, 0, 21.3); V.solid(k, x0, 1070.2, z1, z2, 0, 21.6);
      [[x0 + 0.9, z0 + 5.6], [x0 + 0.9, z0 + 11.6], [x1 - 0.6, z0 + 3], [x1 - 0.6, z0 + 12]].forEach(function (p) { k.box(p[0], p[1], 0.9, 1.9, 19, 23.4, 'egFish', { plain: true, top: 'egTrim' }); });
    }
    [['n', 1067.2, z0, 4.28, [-2.75, 0, 2.75], 3], ['w', x0, 2009.6, 8.2, [-6.1, -2.1, 2.1, 6.1], 2]].forEach(function (f) {
      at(k, f[0], f[1], f[2]); var w = f[3]; if (!near) { V.slab(k, -w, w, 16, 16.7, 0.25, 'egTrim', U); V.slab(k, -w - (f[0] === 'w' ? 0.75 : 0), w + (f[0] === 'n' ? 0.75 : 0), 16.7, 17.25, 0.8, 'egTrim', U); V.slab(k, -w, w, 4.35, 4.6, 0.12, 'egTrim', U); } else { dentils(k, -w, w, 16.2, 16.7, 0.6, 'egTrim', 0.9); V.fence(k, -w, 1.6, w, 1.6, 0.12, 1.1, { gap: 0.2 }); }
      f[4].forEach(function (x, i) {
        var d = f[0] === 'w' && i === 2; if (!d) hole(k, near, x, 1.3, 1.25, 2.2, { t: 'egTrim', shut: 1 }); hole(k, near, x, d ? 6.2 : 5.3, 1.3, d ? 1.8 : 2.9, { t: 'egTrim', shut: 1 }); hole(k, near, x, 9.6, 1.25, 2.1, { t: 'egTrim', shut: 1 }); hole(k, near, x, 13.2, 1.2, 1.9, { t: 'egTrim', shut: 1 });
        if (!near) { V.slab(k, x - 0.75, x + 0.75, 17.3, 19.7, 0, 'egTrim', { z0: -1 }); rect(k, x - 0.48, x + 0.48, 17.7, 19.4, 0.03, 'vSash', true); half(k, x, 19.7, 1.5, 0.02, 'egTrim'); }
        if (d) { if (!near) { V.slab(k, x - 1.5, x + 1.5, 4, 4.7, 1.5, 'egTrim', U); rect(k, x - 0.7, x + 0.7, 0.6, 3.3, 0.05, 'esDark'); } else { [-1.25, 1.25].forEach(function (e) { V.slab(k, x + e - 0.2, x + e + 0.2, 0, 4, 1.4, 'egTrim', { z0: 1 }); }); V.rails(k, x - 1.5, x + 1.5, 1.4, 4.7, 0.7, { s: 'egTrim', gap: 0.25 }); V.slab(k, x - 1, x + 1, 0, 0.5, 1.7, 'egTrim'); V.slab(k, x - 1, x + 1, 0, 0.25, 2.05, 'egTrim', { z0: 1.7 }); } }
      }); k.at();
    });
    at(k, 'w', x0, 2024.5); [-4.3, 0, 4.3].forEach(function (x) { [1.2, 5.2, 9.2, 13, 16.8].forEach(function (y) { hole(k, near, x, y, 1.3, 2, { t: 'egTrim' }); }); }); k.at();
  }
  L.add('es19gramercy', { x: 1066.5, z: 2012, near: 110, high: 10, local: true, cut: [[1067.9, 2011.7, 1], [1068.5, 2023.3, 1]], shell: function (k) { fish(k, false); }, detail: function (k) { fish(k, true); } });
  ['puW', 'puP', 'puS'].forEach(function (n) { if (L.S[n]) L.S[n].wall = '#a08d72'; });   // (the tower over the bank is tan, not white)

  // ------------------------------------------------------------------ Gramercy House, 235 East 22nd Street (1931): the two lowest floors in yellow and turquoise tiles, fluted posts with golden arrows, a band of zigzags, a blue canopy
  function tiles(k, near) {
    [[1337.3, 1828.2, 11, 0], [1367.9, 1828.2, 6.7, 1], [1393.8, 1828.2, 13.1, 0]].forEach(function (f) {
      at(k, 's', f[0], f[1]); var w = f[2], n = Math.max(2, Math.round(w * 2 / 3.35)), b = w * 2 / n, i, x, z = 0.12;
      if (!near) { V.slab(k, -w, w, 0, 0.7, 0.2, 'esRustRed'); V.slab(k, -w, w, 0.7, 7.4, z, 'egTile', U); for (i = 0; i <= n; i++) { x = -w + i * b; if (f[3] && i === n / 2) continue; V.slab(k, Math.max(-w, x - 0.42), Math.min(w, x + 0.42), 0.7, 6.4, z + 0.1, 'egTurq'); } }
      for (i = 0; i < n; i++) { x = -w + (i + 0.5) * b; [1.15, 4.35].forEach(function (y) { hole(k, false, x, y, 1.75, 1.75, { z: z }); if (near) { [-0.92, 0, 0.92].forEach(function (e) { V.slab(k, x + e - 0.05, x + e + 0.05, y - 0.05, y + 1.8, z + 0.1, 'esRose2'); }); [0, 0.88, 1.75].forEach(function (e) { V.slab(k, x - 0.92, x + 0.92, y + e - 0.05, y + e + 0.05, z + 0.1, 'esRose2'); }); } });
        if (near) { V.slab(k, x - 1.1, x + 1.1, 6.5, 7.3, z + 0.05, 'egTurq'); for (var j = 0; j < 4; j++) { var a = x - 1.1 + j * 0.55; V.stroke(k, a, 6.6, a + 0.275, 7.15, 0.13, z + 0.09, 'egTile'); V.stroke(k, a + 0.275, 7.15, a + 0.55, 6.6, 0.13, z + 0.09, 'egNavy'); } } }
      if (near) for (i = 0; i <= n; i++) { x = -w + i * b; if (Math.abs(x) > w - 0.3) continue; if (f[3] && i === n / 2) continue; V.slab(k, x - 0.13, x + 0.13, 0.7, 6.4, z + 0.16, 'egNavy'); for (j = 0; j < 14; j++) { var y = 0.9 + j * 0.38; V.stroke(k, x - 0.12, y, x, y + 0.14, 0.07, z + 0.18, 'egTile'); V.stroke(k, x, y + 0.14, x + 0.12, y, 0.07, z + 0.18, 'egTile'); } [[0.6, 6.4], [0.4, 6.75], [0.2, 7.1]].forEach(function (q) { V.slab(k, x - q[0], x + q[0], q[1], q[1] + 0.33, z + 0.14, 'egNavy'); }); }
      if (f[3]) { if (!near) { V.slab(k, -1.35, 1.35, 0, 3.3, z + 0.12, 'egTurq'); rect(k, -0.95, 0.95, 0.05, 2.75, z + 0.15, 'esDark'); V.slab(k, -0.45, 0.45, 3.3, 8.2, z + 0.12, 'egTurq'); } else { canopy(k, 1.5, 4.2, 2.75, 'egNavy', '235'); [-1.7, 1.7].forEach(function (q) { k.lathe(q, 0.9, [[0.35, 0], [0.38, 0.6]], 8, 'esDark'); k.lathe(q, 0.9, [[0.36, 0.6], [0.02, 2.3]], 8, 'vIvy1'); }); for (j = 0; j < 11; j++) { y = 3.7 + j * 0.38; V.stroke(k, -0.16, y, 0, y + 0.16, 0.09, z + 0.14, 'egTile'); V.stroke(k, 0, y + 0.16, 0.16, y, 0.09, z + 0.14, 'egTile'); } V.slab(k, -1, 1, 7.8, 8.05, z + 0.16, 'egNavy'); } }
      k.at();
    });
  }
  M.esSecond381 = { door: 1, shell: function (k) { tiles(k, false); }, detail: function (k) { tiles(k, true); } };
  tex('esRose2', 'stucco', '#97606a', { rough: 0.6 });

  // ------------------------------------------------------------------ the picture house on 23rd Street (1937): brown brick between two stepped shoulders, seven pale stripes, a row of small squares, a marquee off to the right
  function cinema(k, near) {
    at(k, 's', 1017, 1737.4); var i, x; if (!near) {
      for (i = 0; i < 6; i++) { V.slab(k, -7.9, -4.3 - i * 0.6, 13.4 + i * 0.75, 14.15 + i * 0.75, 0, 'egBrown', { z0: -1, under: false }); V.slab(k, 4.8 + i * 0.5, 7.8, 13.4 + i * 0.75, 14.15 + i * 0.75, 0, 'egBrown', { z0: -1 }); } V.slab(k, -4.3, 4.8, 13.4, 13.65, 0.1, 'ehConc', { z0: -0.4, under: true });
      for (i = 0; i < 7; i++) { x = -3.4 + i * 1.22; V.slab(k, x - 0.16, x + 0.16, 7.5, 13.2, 0.07, 'egStripe'); } [-5.6, 6].forEach(function (q) { rect(k, q - 0.32, q + 0.32, 8.3, 9.9, 0.03, 'vPane'); });
      V.slab(k, -7.85, 7.85, 0, 4.3, 0.1, 'egDark', U); rect(k, -0.4, 5.9, 0.05, 3.1, 0.13, 'vPane'); [[-7.6, -4.3], [-4, -0.9], [6.2, 7.7]].forEach(function (q) { rect(k, q[0], q[1], 0.5, 2.7, 0.13, 'vPane'); });
      V.slab(k, -0.6, 6.2, 3.7, 5.5, 2.5, 'egDark', U); V.slab(k, -0.7, 6.3, 5.4, 5.55, 2.6, 'egStripe', U); V.slab(k, -0.7, 6.3, 3.65, 3.8, 2.6, 'egStripe', U);
    } else {
      for (i = 0; i < 13; i++) { x = -7 + i * 1.17; V.slab(k, x - 0.3, x + 0.3, 6.1, 6.7, 0.05, 'egStripe'); V.slab(k, x - 0.22, x + 0.22, 6.18, 6.62, 0.07, 'egBrown'); V.slab(k, x - 0.1, x + 0.1, 6.3, 6.5, 0.09, 'egStripe'); }
      V.text(k, 'GRAMERCY PARK THEATRE', 2.8, 4.85, 0.45, 2.53, 'glowwhite', { w: 0.95 }); V.slab(k, -0.4, 6, 3.9, 4.7, 2.52, 'esDark'); V.text(k, 'DOORS AT 7  BRING EARPLUGS', 2.8, 4.15, 0.3, 2.55, 'glowwhite', { w: 0.95 }); [0.7, 1.75, 2.8, 3.85, 4.9].forEach(function (q) { V.slab(k, q - 0.05, q + 0.05, 0.05, 3.1, 0.2, 'steel'); });
      V.awning(k, -7.7, -4.2, 3.7, 1.1, 'esRustRed', { h: 0.6, fall: 0.4 }); V.text(k, 'SLICE OF LIFE', -5.95, 2.8, 0.32, 1.14, 'vWhite', { w: 1 }); V.sign(k, -4, -0.8, 3, 3.6, 0.3, 'egStripe', 'THE HOLE STORY', 'esRustRed', { h: 0.3 }); V.slab(k, -7.75, -7.6, 4.4, 7, 0.9, 'esRustRed', U);
    } k.at();
  }
  M.ep23e127 = { door: 1, body: function (k, d) { Q.walls(k, d, 'egBrown'); cinema(k, false); }, detail: function (k) { cinema(k, true); } };

  // ------------------------------------------------------------------ the Murray Hill post office, 205 East 36th Street: a warehouse of red brick, arches at the foot, three wide bays, a deep stone cornice, ivy on the side towards the tunnel
  function post(k, near) {
    at(k, 's', 1266.1, 705.3); var w = 15, i, B = [-6.9, 0, 6.9], N = [-12.4, 12.4];
    if (!near) { V.slab(k, -w, w, 0, 1, 0.2, 'ehStoneT'); V.slab(k, -w, w, 5.3, 5.8, 0.28, 'ehStoneT', U); V.slab(k, -w, w, 17.3, 17.65, 0.25, 'ehStoneT', U); V.slab(k, -w, w, 20.4, 21.4, 0.45, 'ehStoneT', U); V.slab(k, -w, w, 21.4, 22, 1.1, 'ehStoneT', U); V.slab(k, -w, w, 22, 23, 0.1, 'egPost', { z0: -0.4 }); [-14.6, -10, 10, 14.6].forEach(function (x) { V.slab(k, x - 0.4, x + 0.4, 5.8, 17.3, 0.12, 'egPost'); }); }
    [6.5, 10.2, 13.9].forEach(function (y) { B.forEach(function (x) { hole(k, near, x, y, 3.3, 2.6, { t: 'ehStoneT', bars: near ? [3, 1] : 0 }); }); N.forEach(function (x) { hole(k, near, x, y + 0.2, 1.05, 2.2, { t: 'ehStoneT' }); }); }); B.forEach(function (x) { [-1.15, 0, 1.15].forEach(function (e) { hole(k, near, x + e, 18.2, 0.75, 1.5, {}); }); }); N.forEach(function (x) { hole(k, near, x, 18.2, 0.9, 1.5, {}); });
    hole(k, near, -12.4, 0.2, 2, 2.4, { round: 1, d: 'esOak', t: 'ehStoneT' }); hole(k, near, 0, 0.05, 3.6, 2.7, { round: 1, d: 'esDark', t: 'ehStoneT' }); hole(k, near, 12.4, 0.1, 2.2, 2.4, { round: 1, d: 'egTeal', t: 'ehStoneT' }); if (!near) { rect(k, -8.6, -5.2, 1.1, 4.2, 0.03, 'egPanel'); [6, 7.8].forEach(function (x) { rect(k, x - 0.65, x + 0.65, 1.3, 4.1, 0.03, 'esDark'); }); }
    else { dentils(k, -w, w, 20.95, 21.4, 0.85, 'ehStoneT', 0.8); V.slab(k, -10.7, -10.55, 2.9, 4.6, 1.5, 'egNavy', { z0: 0.1, under: true }); V.sign(k, -10.6, -8.9, 3.2, 4.2, 0.15, 'egNavy', 'POST OFFICE', 'vWhite', { h: 0.22 }); E.flag(k, 2.6, 6.6, 0.2, 3.2, 'us'); for (i = 0; i < 14; i++) V.slab(k, i < 7 ? 5.35 : 7.15, i < 7 ? 6.65 : 8.45, 1.4 + i % 7 * 0.38, 1.55 + i % 7 * 0.38, 0.09, 'egMetal', { under: true }); [-8.2, -7.1].forEach(function (x) { k.box(x, 1.2, 0.6, 0.6, 0.1, 1.4, 'egNavy'); }); }
    at(k, 'e', 1281.2, 692.4); [6.7, 10.4, 14.1, 17.8].forEach(function (y) { [-8.5, -3.5, 1.5, 6.5].forEach(function (x) { hole(k, false, x, y, 2.2, 2.2, {}); }); }); if (near) for (i = 0; i < 16; i++) V.half(k, -12 + (i * 5 % 16) * 0.75, 0, 1.1, 5 + (i * 7 % 9) * 1.2, 'vIvy1', { z: 0, n: 5 }); k.at();
  }
  M.es36e207 = { door: 1, body: function (k, d) { Q.walls(k, d, 'egPost'); post(k, false); }, detail: function (k) { post(k, true); } };
})();
