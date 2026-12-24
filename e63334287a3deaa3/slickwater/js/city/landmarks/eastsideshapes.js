/*
 * Newer houses of the East Side whose shape the City's outline doesn't tell: round corners, and tops that step or lean back (built after the laser scan of 2017). Changes RP.EastData before
 * eastsidetowers.js reads it. THAT a corner is round or a top set back is from published descriptions; how far, and at which floor, is judged (credits/eastside.md).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, D = RP.EastData, O = RP.East, M = O.more, E = L.E, PI = Math.PI, V = RP.Villages;
  L.style('esArc', { kind: 1, bay: 1, fh: 3.2, w: 0.94, h: 2.6, sill: 0.35, n: 1, px: 1, py: 1, dep: 0.05, fr: 0.04, tex: 'stucco', wall: '#6d5138', mu: '#5a432f', gl: '#c4d2d8', bl: 0.15, e: 0.2, lit: 0.9, f0: 0.16, metal: 0.3, rough: 0.4, grit: 0.2 });
  L.style('esArcF', { fh: 3.5, h: 3.4, sill: 0.05, bl: 0, lit: 3, f0: 0.09, wall: '#3a3f42', mu: '#3a3f42' }, 'esArc');
  // the corner of an outline nearest to (x, z) becomes a quarter circle of radius r; the shop fronts beside it get shorter by as much
  function round(id, x, z, r) {
    var d = D[id], c = null; d.t.forEach(function (t) {
      var P = L.wound(t[2]), n = P.length / 2, b = -1, bd = 2.5, i, Q = []; for (i = 0; i < n; i++) { var q = Math.hypot(P[i * 2] - x, P[i * 2 + 1] - z); if (q < bd) { bd = q; b = i; } } if (b < 0) return;
      var p = [P[b * 2], P[b * 2 + 1]], to = function (j) { var u = P[(j * 2 + n * 2) % (n * 2)] - p[0], v = P[(j * 2 + 1 + n * 2) % (n * 2)] - p[1], l = Math.hypot(u, v); return [u / l, v / l]; }, u = to(b - 1), v = to(b + 1), m = [p[0] + (u[0] + v[0]) * r, p[1] + (u[1] + v[1]) * r]; c = c || { m: m, p: p };
      for (i = 0; i < n; i++) if (i !== b) Q.push(P[i * 2], P[i * 2 + 1]); else for (var a = 0; a <= 5; a++) { var g = a * PI / 10; Q.push(m[0] - v[0] * r * Math.cos(g) - u[0] * r * Math.sin(g), m[1] - v[1] * r * Math.cos(g) - u[1] * r * Math.sin(g)); } t[2] = Q;
    });
    d.bend = [c.m[0], c.m[1], r];
    M[id] = { shell: function (k, D0, q) { var P = L.wound(d.t[0][2]); O.eachWall(P, function (x0, z0, x1, z1) { var l = Math.hypot(x1 - x0, z1 - z0), mx = (x0 + x1) / 2 - c.m[0], mz = (z0 + z1) / 2 - c.m[1], g = 1 + 0.12 / r; if (l < 2.4 && Math.abs(Math.hypot(mx, mz) - r) < 0.25) k.wall(c.m[0] + (x0 - c.m[0]) * g, c.m[1] + (z0 - c.m[1]) * g, c.m[0] + (x1 - c.m[0]) * g, c.m[1] + (z1 - c.m[1]) * g, 0.45, q.gh - 0.7, 'esArcF', { fl: 1, n: 1 }); }); } };   // (the shop's glass goes round with it)
    d.s.forEach(function (s) { var h = s[0] === 'n' || s[0] === 's', w = h ? 1 : 2, o = h ? 2 : 1, away = Math.sign(s[w] - c.p[w - 1]); if (Math.abs(s[o] - c.p[o - 1]) > 1.5 || Math.abs(Math.abs(s[w] - c.p[w - 1]) - s[3] / 2) > 2) return;
      var left = { n: 1, s: -1, e: 1, w: -1 }[s[0]] * -away > 0; s[w] += away * r / 2; s[3] -= r; if (s[4] >= 0) s[4] = Math.max(1.5, Math.min(s[3] - 1.5, s[4] - (left ? r : 0))); });
  }
  round('es25e250', 1406.8, 1599, 4); round('es20e200', 1222, 1999.6, 6);
  // 350 East 18th: the City measured it half built (32 m); 13 floors make about 41, the last three set back from 18th Street
  D.es18e350.t = [[0, 31.8, D.es18e350.t[0][2]], [31.8, 41.2, [1613.4, 2151.2, 1613.4, 2175.4, 1635.8, 2175.4, 1635.8, 2151.2]]]; round('es18e350', 1635.8, 2147.4, 4.2);
  // 201 East 23rd: steps back near the top, not the same on both streets
  D.es23e201.t = [[0, 45, D.es23e201.t[0][2]], [45, 54.6, [1223.5, 1734.6, 1243, 1734.6, 1243, 1727.8, 1239.5, 1727.8, 1239.5, 1714.8, 1223.5, 1714.8]], [54.6, 64, [1226.4, 1732, 1239.5, 1732, 1239.5, 1714.8, 1226.4, 1714.8]]];
  // 150 East 23rd: from the 14th floor the walls lean back in big flat facets
  var A = D.es23e150, F = [[44, [1123.2, 1768.5, 1145.9, 1768.3, 1145.9, 1798.4, 1123.2, 1798.4]], [54, [1125.8, 1770.4, 1144.2, 1773.6, 1145.2, 1795.2, 1124, 1797]], [64, [1129.4, 1776.2, 1141.4, 1774.6, 1143, 1791.4, 1127, 1793]]]; A.t = [[0, 44, A.t[0][2]]]; A.f = 13;
  function ring(f) { return [0, 1, 2, 3].map(function (i) { return [f[1][i * 2], f[0], f[1][i * 2 + 1]]; }); }
  L.style('esFacet', { kind: 1, bay: 1.7, fh: 3.3, w: 1.62, h: 3.1, sill: 0.1, n: 1, px: 1, py: 1, dep: 0.03, fr: 0.03, tex: 'stucco', wall: '#a9b0b1', mu: '#b9bfc0', gl: '#c8d8df', bl: 0.12, e: 0, lit: 0.9, f0: 0.2, metal: 0.3, rough: 0.3, grit: 0.1 });
  M.es23e150 = { shell: function (k) {
    for (var j = 0; j < 2; j++) { var a = ring(F[j]), b = ring(F[j + 1]); for (var i = 0; i < 4; i++) { var n = (i + 1) % 4; (i + j) % 2 ? (tri(k, a[i], a[n], b[i]), tri(k, a[n], b[n], b[i])) : (tri(k, a[i], a[n], b[n]), tri(k, a[i], b[n], b[i])); } }
    k.poly(ring(F[2]), 'gravel', { n: [0, 1, 0] }); E.solid(k, [[44, 54, F[1][1]], [54, 64, F[2][1]]]);
  } };
  function tri(k, a, b, c) { var n = L.norm(L.cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])), o = (n[0] * (a[0] - 1134.5) + n[2] * (a[2] - 1783.5)) < 0 ? -1 : 1; k.poly([a, b, c], 'esFacet', { n: [n[0] * o, n[1] * o, n[2] * o], win: true }); }
  // 250 East 21st: the last two floors under a steep slate roof
  var B = D.es21e250; B.t = [[0, 37.4, B.t[0][2]]]; B.f = 11;
  M.es21e250 = { shell: function (k, d) { var P = L.wound(d.t[0][2]); k.loft([[37.4, -0.5], [42.6, -1.9], [44.2, -3.2]].map(function (c) { var g = L.grow(P, c[1]), R = []; for (var i = 0; i < g.length; i += 2) R.push([g[i], c[0], g[i + 1]]); return R; }), 'slate', { flat: true, close: true, flip: true }); k.cap(L.grow(P, -3.2), 44.2, 'gravel'); O.eachWall(P, function (x0, z0, x1, z1) { if (!O.faces(d, x0, z0, x1, z1)) return; var l = O.stand(k, x0, z0, x1, z1), n = Math.floor((l - 3) / 3.6), i, x; for (i = 0; i < n; i++) { x = (i - (n - 1) / 2) * (l - 3) / n; k.box(x, -1.6, 2, 2, 38.2, 41.3, 'slate', { plain: true }); k.quad([x - 0.75, 38.5, -0.56], [x + 0.75, 38.5, -0.56], [x + 0.75, 40.9, -0.56], [x - 0.75, 40.9, -0.56], 'esPane'); } }); k.at(); E.solid(k, [[37.4, 44.2, L.grow(P, -1.5)]]); } };

  // houses the City's outlines don't have. 38 Gramercy Park East, topped out in 2026: twelve floors on the park, twenty-one on Third Avenue (plot from the scan and the lots, heights reckoned from the floors);
  // 585 Third Avenue: one walk-up left standing beside a cleared corner (outline and height from the scan of 2017)
  D.esGramercy38 = { c: [1181, 1937], f: 21, y: 2026, a: '38 Gramercy Park East', t: [[0, 34.6, [1129, 1923.6, 1129, 1935.4, 1150.4, 1935.4, 1150.4, 1949.4, 1192.4, 1949.4, 1192.4, 1923.6]], [34.6, 39.6, [1133.5, 1923.6, 1133.5, 1935.4, 1150.4, 1935.4, 1150.4, 1949.4, 1192.4, 1949.4, 1192.4, 1923.6]], [39.6, 44.5, [1138, 1923.6, 1138, 1935.4, 1153, 1935.4, 1153, 1949.4, 1192.4, 1949.4, 1192.4, 1923.6]], [44.5, 66, [1165, 1923.6, 1165, 1949.4, 1192.4, 1949.4, 1192.4, 1923.6]], [66, 76, [1169, 1923.6, 1169, 1949.4, 1192.4, 1949.4, 1192.4, 1923.6]], [76, 80, [1174, 1928, 1174, 1945, 1188, 1945, 1188, 1928]]], s: [['n', 1160.7, 1923.6, 63.4, -1, 0, 0], ['e', 1192.4, 1936.5, 25.8, -1, 0, 0], ['w', 1129, 1929.5, 11.8, -1, 0, 0]] };
  D.esThird585 = { c: [1236.2, 529.4], f: 5, y: 1920, a: '585 Third Avenue', t: [[0, 17.2, [1220.2, 526.4, 1220.2, 532.4, 1241.5, 532.4, 1241.5, 526.4]]], s: [['w', 1220.2, 529.4, 6, -1, 0, 1]] };
  // feet lower, and one front further out, than the City's model has them: heights from the scan of 2017
  [['ew33e45', 8], ['ewMadison160', 8.5]].forEach(function (q) { var a = D[q[0]].t; a[0][1] = q[1]; a[1][0] = q[1]; });
  D.ew15e10.t = [[0, 6, D.ew15e10.t[0][2]], [6, 36.5, [646.2, 2380.4, 646.2, 2404.7, 698, 2404.7, 698, 2380.4]], [36.5, 38, D.ew15e10.t[2][2]]];

  // ------------------------------------------------------------------ the two towers at 34th Street and Third, measured in the aerial photo of 2024 (tools/photos/air.py; it leans 0.15 m west and 0.37 m uptown for every metre of height)
  // 511 Third Avenue: a foot of six floors over the whole plot; the tower behind a terrace, its downtown front askew; a lower wing to the east in two steps
  // 511 Third, from the aerial of 2024: the tower's downtown side comes forward in three steps, white piers run up between bands of window, the low part has piers 7.4 m apart with one white line across; the balconies in the second bay are judged
  var LOW = [1220.6, 839.5, 1220.6, 849.6, 1227.2, 849.6, 1227.2, 852.3, 1237.8, 852.3, 1237.8, 856];
  D.esThird511.t = [[0, 25, D.esThird511.t[0][2]], [25, 45, LOW.concat([1249.5, 856, 1252, 862.3, 1266.2, 862.3, 1266.2, 832.2, 1251.1, 832.2, 1251.1, 839.5])], [45, 75, LOW.concat([1250.5, 856, 1250.5, 859.4, 1262.4, 859.4, 1262.4, 834.5, 1251.1, 834.5, 1251.1, 839.5])],
    [75, 108, LOW.concat([1247, 856, 1247, 839.5])], [108, 121.9, [1222, 839.5, 1222, 848, 1227.2, 848, 1227.2, 850.5, 1244, 850.5, 1244, 839.5]]];
  L.style('es511W', { kind: 0, tex: 'stucco', wall: '#cfd1cd', rough: 0.6, grit: 0.4 });
  M.esThird511 = { shell: function (k) {
    var pier = function (x, z, a, b) { k.box(x, z + 0.17, 0.95, 0.4, a, b, 'es511W', { plain: true }); };
    [1221.1, 1225, 1232.2, 1239.7, 1247.1, 1254.5, 1261.6, 1265.7].forEach(function (x) { pier(x, 862.3, 4.5, x > 1252 ? 45 : 25.6); }); k.box(1243.4, 862.45, 45.6, 0.36, 13.6, 14.6, 'es511W', { plain: true });
    pier(1225.3, 849.6, 25, 108); pier(1234.6, 852.3, 25, 108); pier(1242.1, 856, 25, 108); pier(1246.4, 856, 25, 108); pier(1255.6, 859.4, 45, 75.6); pier(1261.8, 859.4, 45, 75.6);
  }, detail: function (k, d, q) { k.at(1230.9, 852.3, 0); for (var y = q.gh + Math.ceil((26 - q.gh) / q.f) * q.f; y < 104; y += q.f) O.balcony(k, 0, 5.4, y + 0.12, 1.3, 'esRailG'); k.at(); } };
  // 501 Third Avenue: white walls, closed to the east but for one strip of windows; downtown strips of narrow windows and one wide one; glass uptown and to the avenue, and living rooms of glass that hang out over the avenue
  L.style('es501W', { kind: 0, tex: 'stucco', wall: '#cbcdc9', rough: 0.6, jh: 3.2, jw: 0, grit: 0.4 });
  L.style('es501G', { kind: 1, bay: 1.6, fh: 3.2, w: 1.52, h: 2.55, sill: 0.35, n: 1, px: 1, py: 1, dep: 0.06, fr: 0.04, tex: 'stucco', wall: '#cbcdc9', mu: '#5d686d', gl: '#bfd0d8', bl: 0.3, e: 0.2, lit: 0.9, f0: 0.18, metal: 0.2, rough: 0.35, grit: 0.2 });
  L.style('es501N', { bay: 1.4, w: 0.9, h: 2.3, sill: 0.45, mu: '#3f474b', dep: 0.12 }, 'es501G');
  M.esThird501 = { body: function (k, d, q) {
    var P = L.wound(d.t[0][2]), y0 = q.gh, y1 = 103.5, X0 = 1220.1, X1 = 1245.4, N = 892.9, i; k.prism(L.grow(P, 0.06), 0, y0, q.foot, { v0: 0, fl: 1 }); k.prism(P, y0, y1, 'es501W'); k.cap(P, y1, 'gravel');
    var box = function (a, b, c, e, g, h, s, fl) { k.prism(L.wound([a, b, a, e, c, e, c, b]), g, h, s, { fl: fl || Math.round((h - g) / 3.2) }); };
    box(X0 + 0.7, N - 0.1, X1 - 1, N + 0.5, y0 + 0.4, y1 - 2.2, 'es501G'); box(X0 - 0.1, N + 0.7, X0 + 0.5, 906.6, y0 + 0.4, y1 - 2.2, 'es501G');
    [[4.5, 6], [16.7, 18.2]].forEach(function (u) { box(X0 + u[0], 917, X0 + u[1], 918.28, 27, y1 - 3, 'es501N'); }); box(X0 + 10.4, 913, X0 + 15.4, 914.34, 27, y1 - 3, 'es501G'); box(X1 - 0.5, 897.8, X1 + 0.08, 900.8, 27, 88, 'es501N');
    [[33.2, 46], [52.4, 62], [68.4, 87.6]].forEach(function (h) { box(X0 - 2.3, 906.8, X0 + 0.3, 914.1, h[0], h[1], 'es501G'); k.cap([X0 - 2.3, 906.8, X0, 906.8, X0, 914.1, X0 - 2.3, 914.1], h[0], 'es501W', { down: true }); k.cap([X0 - 2.3, 906.8, X0, 906.8, X0, 914.1, X0 - 2.3, 914.1], h[1], 'es501W'); });
    box(1223, 894, 1236, 903, y1, 106.7, 'es501W', 1); k.cap([1223, 894, 1236, 894, 1236, 903, 1223, 903], 106.7, 'gravel'); E.solid(k, d.t, 185);
  } };
  // 34 East 35th: 191 feet, says fieldcondition.com, not the 64 m reckoned before
  // its steps back from the street and the yard, 3 m above the twelfth floor and 3 more for the penthouses, are judged: only that some flats have terraces is published
  (function () { var P = D.es35e34.t[0][2]; D.es35e34.t = [[0, 40, P], [40, 51.5, [798.8, 805.5, 798.8, 828.8, 848.6, 828.8, 849.3, 814.7, 853.2, 814.7, 853.9, 805.5]], [51.5, 58.2, [802, 808.5, 802, 825.8, 846, 825.8, 846, 808.5]]]; })();
  // 201 East 23rd: loggias in the brick, at the avenue corner of the west front; 350 East 18th: iron balconies on the upper floors (which ones, and where, is judged)
  M.es23e201 = { detail: function (k, d, q) {
    E.front(k, 'w', 1223.5, 1735.2); for (var n = 3; n < 13; n++) { var y = q.gh + n * q.f; if (y > 42) break; k.quad([-1.9, y + 0.1, 0.05], [1.9, y + 0.1, 0.05], [1.9, y + 2.75, 0.05], [-1.9, y + 2.75, 0.05], 'esDark', { plain: true }); k.quad([-1.6, y + 0.15, 0.07], [1.6, y + 0.15, 0.07], [1.6, y + 2.4, 0.07], [-1.6, y + 2.4, 0.07], 'glassDoor', { plain: true }); V.slab(k, -2, 2, y - 0.08, y + 0.1, 0.24, q.trim, { under: true }); V.slab(k, -1.95, 1.95, y + 0.1, y + 1.1, 0.2, 'esRailB', { z0: 0.17, top: false, noEnds: true }); V.slab(k, -2.1, 2.1, y + 2.75, y + 3, 0.16, q.trim, { under: true }); }
  } };
  M.es18e350.detail = function (k, d, q) { E.front(k, 'e', 1635.8, 2163); for (var y = q.gh + 6 * q.f; y < 39; y += q.f) [-6.6, 0, 6.6].forEach(function (x) { O.balcony(k, x, 2.6, y + 0.1, 0.9, 'esRailB', 'esRailB'); }); };
  // steps of older houses that the City's model has too high, too low or not at all: from the scan of 2017
  D.es20e332.t.push([8, 17.8, [1545.9, 2023.4, 1545.9, 2030.7, 1555, 2030.7, 1555, 2023.4]]); D.es34e152.t[0][1] = 9.7;
  D.es25e242.t = [[0, 31, D.es25e242.t[0][2]], [31, 36.3, D.es25e242.t[1][2]], [36.3, 40, [1370.7, 1603.1, 1370.7, 1617.2, 1388.4, 1617.2, 1388.4, 1603.1]], [40, 47.6, [1380.6, 1606.6, 1380.6, 1612.6, 1388.4, 1612.6, 1388.4, 1606.6]]];
  D.esMadison299.t = [[0, 45.2, D.esMadison299.t[0][2]], [45.2, 53, [759.5, 305.1, 759.5, 312.7, 771, 312.7, 771, 310.1, 779.9, 310.1, 779.9, 305.1]], [53, 57.3, [759.5, 305.1, 759.5, 312.7, 771, 312.7, 771, 305.1]], [57.3, 63.2, [761, 305.1, 761, 311.6, 769.4, 311.6, 769.4, 305.1]]];
})();
