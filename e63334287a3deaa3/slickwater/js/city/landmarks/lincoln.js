/*
 * Lincoln Center between its three halls (those are in uptown.js): the plaza four feet above Columbus Avenue behind its long shallow stair, the rings of paving
 * round the fountain, the theatre on its pool, the grove, the lawn that is a roof, twisted like a sheet held by its corners, the park with the bandshell.
 * A "park" (parks.js), like Rockefeller Plaza (plaza.js): that lays floors at other heights and keeps the City's own grass and trees out.
 * Every height and edge: the laser scan of 2017 and the State's photo of 2024 (credits/landmarks.md). In the pool stands nothing: what stands there is an artist's.
 */
(function () {
  'use strict';
  var K = RP.Parks, L = RP.Landmarks, S = L.style, PI = Math.PI, B = [-812, -1596, -556, -1380], U = 0.75, Y = 0.15 + U; if (!K) return;
  function cm(q) { return q.map(function (v, i) { return Math.round((v - B[i & 1]) * 100); }); }
  function rect(x0, z0, x1, z1) { return [x0, z0, x1, z0, x1, z1, x0, z1]; }
  function ring(x, z, r, n, a0, a1) { var q = [], i, m = a1 == null ? n : n + 1; a0 = a0 || 0; for (i = 0; i < m; i++) { var a = a0 + (a1 == null ? PI * 2 : a1 - a0) * i / n; q.push(x + Math.sin(a) * r, z + Math.cos(a) * r); } return q; }
  // ------------------------------------------------------------------ the ground
  var FX = -618, FZ = -1488, MID = [-645, -1511.6, -589.6, -1465], G = [], i, POOL = [-717.4, -1571, -675, -1554.4], GROVE = [-711, -1545.4, -665.6, -1524.6], ROOF = [-711, -1597, -666, -1574.8];
  function lay(m, y, o) { G.push([m, y].concat(Array.prototype.slice.call(arguments, 2).map(cm))); }
  lay('pale', U * 100, [-810, -1593.4, -668, -1593.4, -668, -1590.6, -648, -1590.6, -648, -1593.4, -587, -1593.4, -587, -1513.4, -578.4, -1513.4, -578.4, -1464.6, -587, -1464.6, -587, -1382.6, -648, -1382.6, -648, -1385.4, -668, -1385.4, -668, -1382.6, -810, -1382.6],
    rect.apply(null, MID), rect.apply(null, POOL), rect.apply(null, GROVE), rect(-718.4, -1435.6, -696.6, -1396), rect(-782, -1393, -720.6, -1385), rect(-782, -1446, -722.6, -1437.4));
  lay('basin', U * 100 - 4, rect.apply(null, POOL)); lay('gravel', U * 100, rect.apply(null, GROVE)); lay('bed', U * 100, rect(-718.4, -1435.6, -696.6, -1396)); lay('bed', U * 100, rect(-782, -1393, -720.6, -1385)); lay('bed', U * 100, rect(-782, -1446, -722.6, -1437.4));
  // the plaza's rings: light granite in dark, and spokes
  lay('dark', U * 100, rect.apply(null, MID), ring(FX, FZ, 22.4, 48)); lay('pale', U * 100, ring(FX, FZ, 22.4, 48), ring(FX, FZ, 21, 48)); for (i = 0; i < 16; i++) { var a = (i + 0.5) * PI / 8, d = 0.03, D = 0.045; lay(i % 2 ? 'dark' : 'blue', U * 100, ring(FX, FZ, 21, 4, a - PI / 16 + d, a + PI / 16 - d).concat(ring(FX, FZ, 13.4, 4, a + PI / 16 - D, a - PI / 16 + D))); lay('pale', U * 100, ring(FX, FZ, 21, 1, a + PI / 16 - d, a + PI / 16 + d).concat(ring(FX, FZ, 13.4, 1, a + PI / 16 + D, a + PI / 16 - D))); }
  lay('pale', U * 100, ring(FX, FZ, 13.4, 48), ring(FX, FZ, 12, 48)); lay('dark', U * 100, ring(FX, FZ, 12, 48), ring(FX, FZ, 9, 48)); lay('pale', U * 100, ring(FX, FZ, 9, 48));
  // beside the stair, along the two halls: walks and planted strips on the level of the avenue
  lay('pale', 0, [-587, -1592, -582, -1592, -558.4, -1549, -558.4, -1464.6, -566.6, -1464.6, -566.6, -1513.4, -587, -1513.4], rect(-583.6, -1556, -568.4, -1519.4)); lay('bed', 0, rect(-583.6, -1556, -568.4, -1519.4));
  lay('pale', 0, rect(-587, -1464.6, -558.4, -1383), rect(-583.6, -1458.6, -568.4, -1390)); lay('bed', 0, rect(-583.6, -1458.6, -568.4, -1390));
  var P = [], t = function (k, x, z, h) { P.push([k, Math.round((x - B[0]) * 100), Math.round((z - B[1]) * 100), h * 10]); };
  for (i = 0; i < 30; i++) t('plane', -708.4 + (i % 10) * 4.5, -1542.4 + Math.floor(i / 10) * 7.4, 9.6 + (i * 7 % 5) * 0.25);   // the grove: thirty, clipped to one height
  for (i = 0; i < 24; i++) { var c = i % 6, r = Math.floor(i / 6); if (r < 2 || c > 2) t('locust', -717 + c * 9.6, -1452.6 + r * 10, 7.5 + (i * 5 % 4) * 0.4); }
  for (i = 0; i < 9; i++) { t('plane', -779 + i * 7, -1441.6, 9 + i % 3); t('plane', -778 + i * 7, -1389, 12 + (i * 5 % 4) * 1.2); } for (i = 0; i < 12; i++) t('oak', -715 + (i % 3) * 7.6, -1432 + Math.floor(i / 3) * 10.6, 11.5 + (i * 3 % 4) * 0.6);
  for (i = 0; i < 6; i++) t('plane', -574 - (i % 2) * 3, -1552 + i * 5.8, 9 + i % 3); for (i = 0; i < 9; i++) t('plane', -573.6 - (i % 2) * 4, -1455 + i * 7.4, 8.5 + i % 3);
  function twist(x, z) { var u = Math.max(0, Math.min(1, (x - ROOF[0]) / (ROOF[2] - ROOF[0]))), v = Math.max(0, Math.min(1, (z - ROOF[1]) / (ROOF[3] - ROOF[1]))); return (7.3 * (1 - u) + 5.5 * u) * (1 - v) + (1.7 * (1 - u) + 7.3 * u) * v; }
  var LAMPS = []; [[-672, -1548], [-654, -1580], [-654, -1530], [-654, -1500], [-654, -1476], [-654, -1440], [-654, -1405], [-700, -1518], [-740, -1518], [-726, -1420], [-752, -1432.5], [-752, -1396], [-690, -1412]].forEach(function (p) { LAMPS = LAMPS.concat(cm(p), [0]); });
  var SEATS = []; for (i = 0; i < 8; i++) SEATS.push(cm([-706 + i * 5.2, -1522.8]).concat([0]), cm([-706 + i * 5.2, -1547.2]).concat([180]));
  K.add('lincolnSq', {
    box: B, near: 230, noTree: function (x, z) { return x < -664 && z < -1574 || x > -567 || x > -587 && z > -1513 && z < -1465; }, lamp: 'pkbollard', cut: [[-797, -1413.5, 5]],
    J: { b: B, l: [], t: P, e: SEATS, p: { lamp: LAMPS }, n: [], r: [], g: G, s: [
      cm([-578.4, -1464.6, -578.4, -1513.4]).concat([1300, 0, U * 100, 5]), cm([-668, -1385.4, -648, -1385.4]).concat([260, 0, U * 100, 5]), cm([-648, -1590.6, -668, -1590.6]).concat([260, 0, U * 100, 5])] },
    // the lawn on the roof, and the ramp that leads up to its low corner
    forms: [{ q: rect.apply(null, ROOF), y: twist, e: 2.2, s: 'lcTurf', k: 4 }, { q: rect(-716.4, -1597, -711, -1574.8), y: function (x, z) { return U + 1.0 * Math.max(0, Math.min(1, (z + 1594) / 17)); }, e: 2.4, s: 'lcStone', k: 6 }]
  });

  // ------------------------------------------------------------------ what is built
  S('lcStone', { kind: 0, tex: 'stucco', wall: '#cfc6b2', jw: 2.4, jh: 1.2, rough: 0.6, grit: 0.7 }); S('lcTurf', { kind: 0, tex: 'stucco', wall: '#565f40', rough: 0.95, grit: 0.7 }); S('lcGlass', { kind: 1, bay: 3.2, fh: 5.2, w: 3.08, h: 5.1, sill: 0.03, n: 1, px: 1, py: 1, fr: 0.05, dep: 0.05, wall: '#3a3c3c', mu: '#3a3c3c', lit: 4, bl: 0, e: 0, tex: 'stucco', grit: 0.3 });
  S('lcDark', { kind: 0, tex: 'stucco', wall: '#4a4c4e', rough: 0.6, grit: 0.4 }); S('lcShell', { kind: 0, tex: 'stucco', wall: '#dcd8cc', rough: 0.7, grit: 0.4 }); S('lcPane', { kind: 0, tex: 'stucco', wall: '#9fb0b2', rough: 0.15, metal: 0.2, grit: 0.1 });
  L.add('lincolnTheatre', {   // the theatre on the pool (1965): a storey of travertine held out over glass by two piers
    x: -763, z: -1563, near: 220, local: true, high: 28, cut: [[-764, -1552, 26]],
    shell: function (k) {
      k.flood = ['#ffe6bd', 0.35, 0.3, 0, 17]; k.box(-763, -1563, 91, 61, 10.4, 16.6, 'lcStone', { plain: true, under: true, top: 'lcDark' });
      k.prism([-802, -1589.4, -727, -1589.4, -727, -1537, -802, -1537], 0, 10.4, 'lcStone', { plain: true, each: function (i, x0, z0, x1, z1) { return Math.min(x0, x1) > -728 ? { s: 'lcGlass', plain: false } : Math.min(z0, z1) > -1538 ? { s: 'lcGlass', plain: false } : null; } });
      [-1579, -1547].forEach(function (z) { k.box(-720, z, 2.2, 2.2, 0, 10.4, 'lcStone', { plain: true }); k.solid(-720, z, 1.1, 1.1, 0, 10.4); }); [-1579, -1547].forEach(function (z) { k.box(-806.4, z, 2.2, 2.2, 0, 10.4, 'lcStone', { plain: true }); }); k.flood = null;
      k.box(-775, -1563, 30, 42, 16.6, 27.4, 'lcDark', { plain: true, top: 'gravel' }); k.box(-747.4, -1563, 25, 53, 16.6, 26, 'lcStone', { plain: true, top: 'gravel' }); k.box(-749, -1563, 14, 21, 26, 28, 'lcDark', { plain: true }); k.cap(rect(-733.6, -1591, -720, -1535), 16.75, 'lcTurf'); k.box(-727.5, -1554.5, 11, 18, 16.6, 18.4, 'lcDark', { plain: true });
      // the low houses between it, the opera house and the park
      k.box(-775, -1523, 50, 18.8, 0, 9.8, 'lcStone', { plain: true, top: 'gravel' }); k.box(-774, -1456.6, 52, 9.4, 0, 9.8, 'lcStone', { plain: true, top: 'gravel' }); k.solid(-775, -1523, 25, 9.4, 0, 9.8); k.solid(-774, -1456.6, 26, 4.7, 0, 9.8); k.solid(-764.5, -1563.2, 37.5, 26.2, 0, 27);
    }
  });
  L.add('lincolnLawn', {   // the restaurant under the twisted lawn (2010): glass from the pavement to the turf
    x: -688.5, z: -1586, near: 200, local: true, cut: [[-685.5, -1583.5, 9]],
    shell: function (k) {
      var q = ROOF, C = [[q[0], q[3]], [q[2], q[3]], [q[2], q[1]], [q[0], q[1]]]; C.forEach(function (a, i) {
        var b = C[(i + 1) % 4], ya = twist(a[0], a[1]) + 0.15, yb = twist(b[0], b[1]) + 0.15, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [Math.sign(Math.round(m[0] + 688.5)), Math.sign(Math.round(m[1] + 1586))], o = [n[0] * 0.05, n[1] * 0.05];
        k.quad([a[0] + o[0], ya - 0.7, a[1] + o[1]], [b[0] + o[0], yb - 0.7, b[1] + o[1]], [b[0] + o[0], yb + 0.08, b[1] + o[1]], [a[0] + o[0], ya + 0.08, a[1] + o[1]], 'lcStone', { n: [n[0], 0, n[1]], plain: true });
        var A = [a[0] - (n[0] || Math.sign(a[0] + 688.5)) * 0.9, a[1] - (n[1] || Math.sign(a[1] + 1586)) * 0.9], D = [b[0] - (n[0] || Math.sign(b[0] + 688.5)) * 0.9, b[1] - (n[1] || Math.sign(b[1] + 1586)) * 0.9]; if (Math.max(ya, yb) > 2.5) k.poly([[A[0], Y, A[1]], [D[0], Y, D[1]], [D[0], Math.max(Y + 0.02, yb - 0.4), D[1]], [A[0], Math.max(Y + 0.02, ya - 0.4), A[1]]], 'lcPane', { n: [n[0], 0, n[1]] });
        var l = Math.hypot(D[0] - A[0], D[1] - A[1]), N = Math.round(l / 3), j; for (j = 0; j <= N; j++) { var x = A[0] + (D[0] - A[0]) * j / N, z = A[1] + (D[1] - A[1]) * j / N, y = twist(x, z) - 0.3; if (y > Y + 0.5) k.box(x, z, 0.14, 0.14, Y, y, 'lcDark', { plain: true, top: null }); }
      });
      k.solid(-684, -1588, 17, 7.6, 0, 3.4);
    }
  });
  L.add('lincolnShell', {   // the bandshell (1969) in its half ring of dressing rooms; the glass roofs over the ways in; the pavilion on 62nd Street
    x: -700, z: -1440, near: 260, local: true, high: 17,
    shell: function (k) {
      var i, j, o = ring(-791, -1413.4, 20, 14, PI * 1.02, PI * 1.98), q = ring(-791, -1413.4, 11.6, 14, PI * 1.98, PI * 1.02); k.prism(o.concat(q), 0, 5.4, 'lcStone', { plain: true, top: 'gravel' }); for (i = 0; i < 7; i++) { var a = PI * (1.1 + i * 0.133); k.solid(-791 + Math.sin(a) * 15.8, -1413.4 + Math.cos(a) * 15.8, 3.6, 4.2, 0, 5.4, a); }
      k.prism(rect(-803, -1422.6, -781.6, -1404.2), 0, Y + 1.1, 'lcStone', { plain: true, top: 'granite' }); k.solid(-792.3, -1413.4, 10.7, 9.2, 0, Y + 1.1);
      var rib = function (t) { var R = [], w = 3.4 + 5.4 * Math.pow(t, 0.7), h = 10.6 + 7.2 * t, x = -801.6 + 16.2 * t + (t > 0.99 ? 0.4 : 0), n = 12; for (var j = 0; j <= n; j++) { var b = PI * j / n; R.push([x + Math.sin(b) * 1.2 * t, Y + 1.1 + (h - Y - 1.1) * Math.pow(Math.sin(b), 0.8), -1413.4 + Math.cos(b) * w]); } return R; }, A = rib(0), C;
      k.flood = ['#fff0d2', 0.8, 0.5, 0, 18]; k.poly(A.slice(), 'lcShell', { n: [1, 0, 0] }); for (i = 1; i < 7; i++) { C = rib(i / 6); for (j = 0; j < 12; j++) { k.quad(A[j], C[j], C[j + 1], A[j + 1], 'lcShell', { plain: true }); k.quad(C[j], A[j], A[j + 1], C[j + 1], 'lcShell', { plain: true }); } A = C; } k.flood = null; k.solid(-802, -1413.4, 0.6, 3.6, 0, 11);
      [[-575.6, -1515.2, 25], [-575.6, -1462.8, 25], [-665, -1515.4, 13], [-665, -1462.6, 13]].forEach(function (c) { k.box(c[0], c[1], c[2], 3, 4.3, 4.44, 'lcPane', { plain: true, under: true }); k.box(c[0], c[1], c[2], 0.12, 4.0, 4.3, 'lcDark', { plain: true, under: true }); for (i = -1; i < 2; i += 2) { k.box(c[0] + i * (c[2] / 2 - 2.4), c[1], 0.22, 0.22, 0, 4.1, 'lcDark', { plain: true, top: null }); k.solid(c[0] + i * (c[2] / 2 - 2.4), c[1], 0.15, 0.15, 0, 4.1); } });
      k.box(-671, -1403, 20, 24, Y + 2.0, Y + 2.35, 'lcStone', { plain: true, under: true }); k.box(-671, -1403, 17, 21, 0, Y + 2.0, 'lcGlass', { fl: 1, top: null }); k.solid(-671, -1403, 9, 11, 0, Y + 2.35);
    }
  });
})();
