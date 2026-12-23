/*
 * Midtown East, 4: Lexington Avenue (its west side at x = 1038, its east side at 1062), Third Avenue (1190 and 1220), and the tramway to the
 * island at Second Avenue and 60th Street. Shared pieces: RP.Landmarks.E in mideast.js.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, D = L.D, E = L.E, R = E.R;
  function shops(k, x0, x1, w, h, aw, s) { var n = Math.max(1, Math.round((x1 - x0) / w)), d = (x1 - x0) / n; for (var i = 0; i < n; i++) { var x = x0 + (i + 0.5) * d; E.pane(k, x - d / 2 + 0.4, x + d / 2 - 0.4, 0.5, h, 0.07, s || 'shop'); if (aw) E.awning(k, x, d - 1, h - 1.1, 1.2, aw); } }
  function oval(cx, cz, rx, rz, n) { var P = []; for (var i = 0; i < n; i++) { var a = 2 * PI * i / n; P.push(cx + Math.cos(a) * rx, cz + Math.sin(a) * rz); } return P; }

  // ------------------------------------------------------------------ 570 Lexington (1931): orange brick, a crown of stone lightning
  S('ge', { kind: 1, bay: 3.1, fh: 3.65, w: 1.5, h: 2, sill: 0.8, n: 1, span: 1, dep: 0.35, px: 1, py: 2, tex: 'brick', wall: '#9d6f55', sp: '#6d5247', mu: '#4a423b', bl: 0.4, e: 0.3 }); S('geM', { kind: 0, tex: 'stucco', wall: '#6b3a33', rough: 0.3, grit: 0.8 }); S('geP', { kind: 0 }, 'ge'); S('geC', { bay: 2.3, w: 1.45, e: 0.3 }, 'ge'); S('geS', { kind: 0, tex: 'stone', wall: '#a88f7b', rough: 0.7 }); S('geG', { kind: 0, tex: 'stucco', wall: '#a8874e', metal: 0.6, rough: 0.35 });
  // from the photographs in its landmark report: broad brick piers that run unbroken from the shop windows up, two windows over each shop
  // window, a rounded corner of three columns of windows down to the clock, and a tower that ends in great arches and an open lace of stone
  var GEA = (function () { var o = [], i; for (i = 0; i < 4; i++) { var a = i * PI / 6; o.push(+(1032.8 + 5.6 * Math.cos(a)).toFixed(2), +(-470.2 - 4.3 * Math.sin(a)).toFixed(2)); } return o; })();   // the rounded corner
  var GEM = [991.4, -449.3, 994.6, -446.8, 1012.7, -446.8, 1012.7, -440.6, 1038.4, -440.6].concat(GEA, [991.4, -474.5]);
  var GET = [1002.4, -450.5, 1006.1, -446.8, 1018, -446.8, 1021.7, -450.5, 1021.7, -461.8, 1018, -465.5, 1006.1, -465.5, 1002.4, -461.8];
  L.add('lex570', {
    x: 1012, z: -458, near: 400, high: 60, cut: [[1020.3, -460.8, 4]],
    shell: function (k) {
      var T = D.lex570, n = T.length, i, j, V = RP.Villages, main = function (i, x0, z0, x1, z1) { var l = Math.hypot(x1 - x0, z1 - z0); return l < 3 && Math.min(x0, x1) > 1032 ? { s: 'geC', n: 1 } : l > 41 ? { n: 14 } : l > 29 ? { n: 10 } : null; };
      E.stack(k, [[0, 47.2, GEM]].concat(T.slice(2, n - 1), [[90.9, 168, GET]]), function (a) { return a < 1 ? ['ge', { b: 5, each: main }] : 'ge'; }, { par: 'geS', ph: 0.7, thin: 1 });
      // the low wing on the west side
      var W = L.wound(T[0][2]); k.prism(W, 0, 11.7, 'ge', { b: 5, each: function (i, x0, z0, x1, z1) { return Math.max(x0, x1) > 1009 ? false : null; } }); k.cap(W, 11.7, 'gravel'); k.wall(991.4, -474.5, 984.8, -474.5, 0, 11.7, 'ge', { b: 5 }); k.prism(L.grow(L.wound(GEM), 0.06), 0, 5, 'geM');
      // spikes on the corners of every setback (the reeds of stone over the piers are in the detail)
      [[0, 47.2, GEM]].concat(T.slice(2, n - 1)).forEach(function (t, q) { var P = L.wound(t[2]); if (q) for (i = 0; i < P.length; i += 4) k.lathe(P[i], P[i + 1], [[0.5, t[1] - 1], [0.5, t[1] + 1.4], [0, t[1] + 3.4]], 4, 'geS', { flat: true, turn: PI / 4 }); });
      // two heads look down from the top of the rounded corner, rays flying back from them
      for (i = 1; i < 3; i++) { var x = GEA[i * 2], z = GEA[i * 2 + 1], f = i === 1 ? [0.88, -0.48] : [0.48, -0.88]; k.tube([[x, 40, z], [x + f[0] * 0.25, 45.5, z + f[1] * 0.25], [x + f[0] * 0.5, 47.6, z + f[1] * 0.5]], [0.2, 0.42, 0.6], 6, 'geS'); k.tube([[x + f[0] * 0.4, 47.5, z + f[1] * 0.4], [x - f[0] * 0.3, 50.5, z - f[1] * 0.3], [x - f[0] * 1.2, 53, z - f[1] * 1.2]], [0.62, 0.4, 0.12], 5, 'geS'); }
      // the head of the tower: a great arch over the windows of each long side, a gallery and a hedge of points on the shoulder
      k.flood = ['#ffc987', 1.3, 1.4, 158, 198]; [['e', 1021.7, -456.15, 5], ['w', 1002.4, -456.15, 5], ['n', 1012.05, -465.5, 5.3], ['s', 1012.05, -446.8, 5.3]].forEach(function (f) {
        E.front(k, f[0], f[1], f[2]); var r = f[3], x; V.ring(k, 0, 158, 2 * r - 0.7, 0.75, 0.5, 'geS', { n: 14, inner: false }); [-1, 1].forEach(function (q) { V.slab(k, q * r - 0.35, q * r + 0.35, 143, 158, 0.5, 'geS'); }); V.slab(k, -r - 0.6, r + 0.6, 164.2, 164.7, 0.4, 'geS', { under: true }); for (x = -4; x < 5; x++) { V.slab(k, x * 1.25 - 0.16, x * 1.25 + 0.16, 164.7, 168.6, 0.3, 'geS'); k.lathe(x * 1.25, 0.1, [[0.3, 168.4], [0, x % 2 ? 171.2 : 172.6]], 4, 'geS', { flat: true }); }
      }); k.at(); for (i = 0; i < 8; i++) { var gx = GET[i * 2], gz = GET[i * 2 + 1]; k.tube([[gx, 146, gz], [gx, 169, gz]], 0.5, 5, 'geS'); k.lathe(gx, gz, [[0.75, 168.6], [0.6, 170.5], [0, 175.5]], 5, 'geS'); }
      // the lace: eight clusters of piers that end in spires, and between them stems that part and meet again
      var A = L.grow(L.wound(GET), -2.1), m = A.length / 2; k.prism(L.grow(L.wound(GET), -2.5), 168, 178, 'geP'); k.cap(L.grow(L.wound(GET), -2.5), 178, 'gravel'); for (i = 0; i < m; i++) {
        var a = [A[i * 2], A[i * 2 + 1]], b = [A[(i + 1) % m * 2], A[(i + 1) % m * 2 + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = Math.max(1, Math.round(l / 3)), at = function (u, y) { return [a[0] + (b[0] - a[0]) * u, y, a[1] + (b[1] - a[1]) * u]; };
        k.tube([at(0, 168), at(0, 188)], 0.72, 5, 'geS'); k.lathe(a[0], a[1], [[0.9, 187.4], [0.66, 189.6], [0, 196.4]], 5, 'geS'); [-1, 1].forEach(function (s) { var e = s > 0 ? b : [A[(i + m - 1) % m * 2], A[(i + m - 1) % m * 2 + 1]], d = Math.hypot(e[0] - a[0], e[1] - a[1]), x = a[0] + (e[0] - a[0]) / d * 0.95, z = a[1] + (e[1] - a[1]) / d * 0.95; k.tube([[x, 170, z], [x, 184.5, z]], 0.36, 4, 'geS'); k.lathe(x, z, [[0.46, 184], [0, 190.4]], 4, 'geS'); });
        for (j = 0; j < c; j++) { var u0 = (j + 0.5) / c, h = 0.36 / c; [-1, 1].forEach(function (s) { var P = [], q; for (q = 0; q <= 6; q++) P.push(at(u0 + s * h * Math.cos(q * PI / 2), 174 + q * 2.325)); k.tube(P, 0.17, 3, q % 2 ? 'geS' : 'geG'); }); k.lathe(at(u0, 0)[0], at(u0, 0)[2], [[0.24, 187], [0, 191.4]], 4, 'geG'); if (j) { k.tube([at(j / c, 170), at(j / c, 187.6)], 0.3, 4, 'geS'); k.lathe(at(j / c, 0)[0], at(j / c, 0)[2], [[0.42, 187], [0, 192.6]], 4, 'geS'); } }
      } k.flood = null; E.solid(k, T, 160);
    },
    detail: [function (k) {
      var T = D.lex570, n = T.length;
      // reeds of stone over every pier where it meets a setback, and spikes on the corners
      [[0, 47.2, GEM]].concat(T.slice(2, n - 1)).forEach(function (t, q) { var P = L.wound(t[2]), m = P.length / 2, i, j; for (i = 0; i < m; i++) { var a = [P[i * 2], P[i * 2 + 1]], b = [P[(i + 1) % m * 2], P[(i + 1) % m * 2 + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = Math.round(l / 3.1); if (l < 5) continue; for (j = 1; j < c; j++) { var u = j / c, nx = (b[1] - a[1]) / l * 0.12, nz = -(b[0] - a[0]) / l * 0.12, along = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]); k.box(a[0] + (b[0] - a[0]) * u + nx, a[1] + (b[1] - a[1]) * u + nz, along ? 0.62 : 0.3, along ? 0.3 : 0.62, t[1] - 1.7, t[1] + 1.2, 'geS', { plain: true }); } } });
    }, function (k) {
      var V = RP.Villages, i;
      // a face, a flash and a low gable of many steps over each shop window, a slim carved stone that starts the pier over it; reeded marble jambs
      var show = function (x, w, i, door) {
        var h = w / 2, j, q; if (door) { E.doors(k, x, w - 0.6, 3.1, 'door', 0.12); E.pane(k, x - h + 0.3, x + h - 0.3, 3.1, 4.3, 0.12, 'walGr'); } else E.display(k, x, w, 0.6, 3.9, i, 'geM');
        [-1, 1].forEach(function (s) { for (q = 0; q < 3; q++) k.box(x + s * (h + 0.12 + q * 0.2), 0.3 - q * 0.07, 0.17, 0.6 - q * 0.14, 0, 4.3 + q * 0.45, 'geM', { plain: true }); });
        k.poly([[x - h, 4.1, 0.46], [x + h, 4.1, 0.46], [x, 4.75, 0.46]], 'geM', { n: [0, 0, 1] }); for (j = -4; j < 5; j++) k.poly([[x + j * h / 5 - 0.03, 4.12, 0.48], [x + j * h / 5 + 0.03, 4.12, 0.48], [x + 0.01, 4.72, 0.48], [x - 0.01, 4.72, 0.48]], 'geS', { n: [0, 0, 1] });
        for (q = 0; q < 7; q++) k.box(x, 0.2, Math.max(0.8, (w + 1) * Math.pow(1 - q / 7.5, 1.5)), 0.4 - q * 0.02, 4.72 + q * 0.27, 5 + q * 0.27, 'geS', { plain: true, under: !q });
        V.slab(k, x - 0.36, x + 0.36, 6.4, 9.4, 0.24, 'geS'); k.poly([[x - 0.36, 9.4, 0.24], [x + 0.36, 9.4, 0.24], [x, 10.3, 0.12]], 'geS', { n: [0, 0, 1] }); k.lathe(x, 0.3, [[0.08, 8.1], [0.2, 8.4], [0.18, 8.7], [0, 8.9]], 7, 'geS'); k.tube([[x, 6.6, 0.3], [x + 0.13, 7, 0.3], [x - 0.11, 7.4, 0.3], [x, 8, 0.3]], [0.03, 0.06, 0.06, 0.04], 4, 'geG');
      };
      // the chevrons under the windows of the lower floors
      var chev = function (w, n, F) { for (var i = 0; i < n; i++) { var x = -w / 2 + 0.3 + (i + 0.5) * (w - 0.6) / n; for (var f = 0; f < F; f++) { var y = 5 + 3.727 * f + 3.5; [[0.5, 0.72], [0.14, 0.36]].forEach(function (c) { k.poly([[x - 0.68, y + c[0] - 0.02, 0.03], [x - 0.68, y + c[0] - 0.24, 0.03], [x, y + c[1] + 0.1, 0.09], [x, y + c[1] + 0.34, 0.09]], 'geS', { n: [0, 0, 1] }); k.poly([[x, y + c[1] + 0.34, 0.09], [x, y + c[1] + 0.1, 0.09], [x + 0.68, y + c[0] - 0.24, 0.03], [x + 0.68, y + c[0] - 0.02, 0.03]], 'geS', { n: [0, 0, 1] }); }); } } };
      E.front(k, 'e', 1038.5, -455.4); [-11.6, -5.8, 5.8, 11.6].forEach(function (x, i) { show(x, 4.2, i); }); show(0, 3.8, 0, true); k.at(1038.4, -455.4, PI / 2); chev(29.6, 10, 5);
      E.front(k, 'n', 1012.1, -474.6); [[-17.5, 4.2], [-13.1, 1.7], [-8.74, 4.2], [-2.9, 4.2], [1.46, 1.7], [5.83, 4.2], [11.66, 4.2]].forEach(function (q, i) { show(q[0], q[1], i + 5); }); k.box(21, 0.1, 5.6, 0.2, 0, 4.6, 'geS', { plain: true }); E.pane(k, 18.7, 23.3, 0.05, 4, 0.22, 'chrome'); k.at(1012.1, -474.5, PI); chev(41.4, 14, 5);
      // the rounded corner: a door on each side of a buttress carved with round heads, the clock on it in a sunburst, two arms holding lightning
      for (i = 0; i < 3; i += 2) { var x0 = GEA[i * 2], z0 = GEA[i * 2 + 1], x1 = GEA[i * 2 + 2], z1 = GEA[i * 2 + 3]; k.at((x0 + x1) / 2, (z0 + z1) / 2, PI / 2 + Math.atan2(x0 - x1, z0 - z1)); E.pane(k, -0.85, 0.85, 0.05, 4.1, 0.1, 'walGr'); E.doors(k, 0, 1.5, 2.8, 'door', 0.14); k.box(0, 0.2, 2.2, 0.4, 4.1, 4.6, 'geS', { plain: true, under: true }); }
      k.at(1036.76, -473.24, 3 * PI / 4); k.box(0, 0.3, 1.9, 0.9, 0, 7.6, 'geS', { plain: true }); [-1, 1].forEach(function (s) { k.box(s * 1.15, 0.16, 0.36, 0.6, 0, 8.6, 'geS', { plain: true }); }); [2.4, 3.9, 5.4, 6.7].forEach(function (y) { V.ring(k, 0, y, 0.86, 0.14, 0.82, 'geS', { n: 9, inner: false, z0: 0.75 }); V.disc(k, 0, y + 0.1, 0.26, 0.8, 'geM', 9); }); k.box(0, 0.25, 2.9, 0.8, 7.6, 10.6, 'geS', { plain: true, under: true });
      E.disc(k, 0, 9.2, 0.7, 1.25, 'geG'); E.disc(k, 0, 9.2, 0.76, 0.98, 'clockface'); E.hands(k, 0, 9.2, 0.8, 0.94); for (i = 0; i < 12; i++) { var a = i * PI / 6; k.tube([[Math.cos(a) * 1.25, 9.2 + Math.sin(a) * 1.25, 0.7], [Math.cos(a) * 1.75, 9.2 + Math.sin(a) * 1.75, 0.68]], [0.1, 0.02], 4, 'geG'); } [-1, 1].forEach(function (s) { k.tube([[s * 1.5, 8.4, 0.4], [s * 1.75, 10.6, 0.6], [s * 0.7, 11.7, 0.8]], [0.18, 0.15, 0.1], 6, 'geS'); k.tube([[s * 0.7, 11.7, 0.8], [s * 0.35, 12.1, 0.85], [s * 0.6, 12.4, 0.85], [s * 0.1, 13.1, 0.85]], 0.06, 4, 'geG'); });
    }]
  });

  // ------------------------------------------------------------------ the tower on four legs (1977) with its roof cut at 45 degrees, and the church under its corner
  S('citi', { kind: 1, bay: 1.5, fh: 3.95, w: 1.5, h: 1.95, sill: 1, n: 1, mw: 0.05, dep: 0.05, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#c3c7c8', mu: '#8d9395', gl: '#a9b9c2', f0: 0.2, bl: 0.2, e: 0, metal: 0.55, rough: 0.35, grit: 0.15 }); S('citiP', { kind: 0, jw: 1.5, jh: 1.97 }, 'citi'); S('citiR', { kind: 2, wall: '#b3b9bb', tex: 'stucco', metal: 0.4 }); S('peter', { kind: 0, tex: 'stone', wall: '#8f8782', jw: 1.6, jh: 0.8, rough: 0.6 });
  E.shopRow('citigroup', [['e', 1189.2, -697.6, 30.9, 16, 4], ['e', 1189.2, -667.2, 29.9, 12, 4.5], ['s', 1145.1, -654.2, 31.3, 14.6, 4.5]], 'white');
  L.add('citigroup', {
    x: 1107, z: -678, near: 210, high: 90, cut: [[1109.5, -685.9, 4]],
    shell: function (k) {
      var x0 = 1083, x1 = 1130.4, z0 = -701.5, z1 = -654.2, xm = 1106.7, zm = -677.85, y0 = 35, y1 = 236.5, H = 283.8, P = R(x0, z0, x1, z1), i; k.prism(P, y0, y1, 'citi'); k.cap(P, y0, 'citiP', { down: true });
      // the wedge: high on the uptown side, its slope to the south
      k.flood = ['#eef4ff', 0.9, 1.1, y1 - 6, H]; k.wall(x0, z0, x1, z0, y1, H, 'citiP'); k.poly([[x0, y1, z0], [x0, y1, z1], [x0, H, z0]], 'citiP'); k.poly([[x1, y1, z1], [x1, y1, z0], [x1, H, z0]], 'citiP'); k.poly([[x0, y1, z1], [x1, y1, z1], [x1, H, z0], [x0, H, z0]], 'citiR', { win: true }); k.flood = null;
      // the four legs stand in the middle of the sides, not at the corners
      [[xm, z0 + 3.6], [xm, z1 - 3.6], [x0 + 3.6, zm], [x1 - 3.6, zm]].forEach(function (c) { k.box(c[0], c[1], 7.2, 7.2, 0, y0, 'citiP', { plain: true }); k.solid(c[0], c[1], 3.6, 3.6, 0, y0); }); k.prism(L.grow(R(xm - 11, zm - 11, xm + 11, zm + 11), 0), 0, y0, 'citi'); k.solid(xm, zm, 11, 11, 0, y0); k.solid(xm, zm, 23.7, 23.7, y0, 262);
      // the market building behind it, in steps
      var A = [[1118.5, -699, 1189.2, -654.2, 12.5], [1131.5, -711, 1189.2, -683, 25], [1138, -711, 1189.2, -692, 38.9]]; A.forEach(function (a, i) { var B = R(a[0], a[1], a[2], a[3]), y = i ? A[i - 1][4] : 0; if (i === 1) y = 0; k.prism(B, y, a[4], 'citi'); k.cap(B, a[4], 'gravel'); k.solid((a[0] + a[2]) / 2, (a[1] + a[3]) / 2, (a[2] - a[0]) / 2, (a[3] - a[1]) / 2, y, a[4]); });
      // the church: a block of granite split by light from the ground to the top
      var c = [1065.4, -712.6, 1083.5, -694.6], q = [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]], h = [18, 25.5, 18, 13]; for (i = 0; i < 4; i++) { var j = (i + 1) % 4; k.poly([[q[j][0], 0, q[j][1]], [q[i][0], 0, q[i][1]], [q[i][0], h[i], q[i][1]], [q[j][0], h[j], q[j][1]]], 'peter'); } k.poly([[q[3][0], h[3], q[3][1]], [q[2][0], h[2], q[2][1]], [q[1][0], h[1], q[1][1]]], 'peter'); k.poly([[q[3][0], h[3], q[3][1]], [q[1][0], h[1], q[1][1]], [q[0][0], h[0], q[0][1]]], 'peter'); k.solid(1074.5, -703.6, 9, 9, 0, 18);
      E.front(k, 'w', 1065.4, -703.6); k.quad([-1.1, 0.2, 0.07], [1.1, 0.2, 0.07], [1.1, 14.8, 0.07], [-1.1, 14.8, 0.07], 'walGr'); E.front(k, 'n', 1074.5, -712.6); k.quad([-1.1, 0.2, 0.07], [1.1, 0.2, 0.07], [1.1, 20.6, 0.07], [-1.1, 20.6, 0.07], 'walGr');
    },
    detail: function (k) {
      // the plaza at 53rd Street: steps, low walls, trees, tables; the way down to the trains
      var i; k.box(1086, -670, 41, 30, 0.1, 0.18, 'brickPlz', { plain: true }); for (i = 0; i < 4; i++) E.planter(k, 1069 + (i & 1) * 9, -684 + (i >> 1) * 20, 3.4, 3.4, 0.7, 'peter', 'hedge'); k.box(1073, -672, 0.4, 9, 0, 1.1, 'citiP', { plain: true }); k.box(1079, -672, 0.4, 9, 0, 1.1, 'citiP', { plain: true }); k.quad([1073.2, 0.2, -676.5], [1073.2, 0.2, -667.5], [1078.8, 0.2, -667.5], [1078.8, 0.2, -676.5], 'blackstone', { n: [0, 1, 0] });
      for (i = 0; i < 8; i++) { var x = 1088 + (i % 4) * 4, z = -664 + (i >> 2) * 5; k.lathe(x, z, [[0.4, 0.86], [0.4, 0.9], [0, 0.91]], 8, 'chrome'); k.tube([[x, 0.18, z], [x, 0.88, z]], 0.03, 4, 'chrome'); } E.front(k, 's', 1175, -654.2); shops(k, -13, 13, 6, 4.9, 'clothR'); E.shopDraw(k, 'citigroup', 'citiP', true); E.front(k, 'w', 1095.7, -677.85); E.doors(k, 0, 8, 4, 'glassDoor', 0.1); E.front(k, 's', 1106.7, -666.85); E.doors(k, 0, 8, 4, 'glassDoor', 0.1);
    }
  });

  // ------------------------------------------------------------------ Central Synagogue (1872): stripes, horseshoe arches, two onion domes
  S('syn', { kind: 0, tex: 'stone', wall: '#7d6452', rough: 0.8 }); S('synL', { wall: '#b9a88d' }, 'syn'); S('synW', { kind: 5, bay: 4.4, fh: 11, w: 1.8, h: 7.4, sill: 1.8, n: 1, dep: 0.4, px: 1, py: 4, tex: 'stone', wall: '#87705c', mu: '#c6a55c', jw: 0, jh: 1.1, bl: 0, e: 1.4, lit: 2, gl: '#b8a27c' }); S('synD', { kind: 0, tex: 'stucco', wall: '#5f8f80', rough: 0.5 }); S('synT', { kind: 0, tex: 'stucco', wall: '#8d4a35', rough: 0.4 }); S('synB', { wall: '#34507f' }, 'synT');
  function horseshoe(w, h, n) { var P = [[-w * 0.42, 0]], i; for (i = 0; i <= n; i++) { var a = -0.55 + (PI + 1.1) * (1 - i / n); P.push([Math.cos(a) * w / 2, h + Math.sin(a) * w / 2]); } P.push([w * 0.42, 0]); return P; }
  L.add('synagogue', {
    x: 1025, z: -777.5, near: 190, local: true, cut: [[1024.3, -776.8, 4]],
    shell: function (k) {
      var x0 = 996, x1 = 1034, z0 = -792.2, z1 = -763, zm = -777.6, i, s; k.prism(R(x0, z0, x1, z1), 0, 13, 'synW', { fl: 1, sides: [0, 2, 3] }); k.poly([[x0, 13, z0], [x1, 13, z0], [x1, 16, z0 + 5.4], [x0, 16, z0 + 5.4]].reverse(), 'slate'); k.poly([[x0, 13, z1], [x1, 13, z1], [x1, 16, z1 - 5.4], [x0, 16, z1 - 5.4]], 'slate'); k.wall(x0, z0 + 5.4, x1, z0 + 5.4, 16, 20, 'synL'); k.wall(x1, z1 - 5.4, x0, z1 - 5.4, 16, 20, 'synL'); k.at(0, zm, 0); k.gable(x0, x1, -9.2, 9.2, 20, 26.4, 'slate', 'syn', 0.3); k.at();
      // the front on Lexington: stripe on stripe
      E.front(k, 'e', 1034, zm); for (i = 0; i < 20; i++) { var y = i * 1.12, w = y < 17 ? 9.2 : 9.2; k.box(0, 0.15, w * 2, 0.5, y, y + 1.12, i & 1 ? 'synL' : 'syn', { plain: true }); } k.poly([[-9.2, 22.4, 0.4], [9.2, 22.4, 0.4], [0, 28, 0.4]], 'syn'); for (i = -9; i < 9; i += 1.2) k.box(i + 0.4, 0.3, 0.7, 0.8, 22 + (9.2 - Math.abs(i + 0.4)) * 0.6, 23.4 + (9.2 - Math.abs(i + 0.4)) * 0.6, 'synL', { plain: true });
      k.at(); [-1, 1].forEach(function (q) { var cz = zm + q * 11.9; for (i = 0; i < 21; i++) k.box(1034.2, cz, 5.4, 5.4, i * 1.12, i * 1.12 + 1.12, i & 1 ? 'synL' : 'syn', { plain: true }); k.solid(1034.2, cz, 2.7, 2.7, 0, 24); k.cornice(R(1031.5, cz - 2.7, 1036.9, cz + 2.7), 23.4, [[0, 0], [0.5, 0.4], [0.5, 1], [-0.3, 1.2]], 'synL'); k.lathe(1034.2, cz, [[2.5, 24.4], [2.5, 25], [2.2, 25], [2.2, 29.4], [2.7, 29.8], [2.7, 30.2]], 8, 'synL', { flat: true, turn: PI / 8 });
        for (i = 0; i < 8; i++) { var a = i * PI / 4; k.at(1034.2, cz, a); k.quad([-0.45, 25.6, 2.1], [0.45, 25.6, 2.1], [0.45, 28.6, 2.1], [-0.45, 28.6, 2.1], 'blackstone'); } k.at(); k.lathe(1034.2, cz, [[2, 30.2], [2.9, 31.4], [3.1, 32.6], [2.7, 34], [1.7, 35.4], [0.7, 36.7], [0.2, 38], [0.08, 39.4]], 16, 'synD'); k.lathe(1034.2, cz, [[0, 39.2], [0.3, 39.6], [0, 40]], 8, 'gold'); }); k.solid((x0 + x1) / 2, zm, (x1 - x0) / 2, 14.6, 0, 22);
    },
    detail: function (k) {
      E.front(k, 'e', 1034.4, -777.6); var i, H = function (x, y, w, h, s, z, o) { k.poly(horseshoe(w, h, 14).map(function (p) { return [x + p[0], y + p[1], z]; }), s, { n: [0, 0, 1] }); if (o) for (var j = 0; j <= 14; j++) { var a = -0.55 + (PI + 1.1) * j / 14; k.box(x + Math.cos(a) * w * 0.56, z, 0.42, 0.24, y + h + Math.sin(a) * w * 0.56 - 0.2, y + h + Math.sin(a) * w * 0.56 + 0.22, j & 1 ? 'synL' : 'synT', { plain: true }); } };
      [-5.6, 0, 5.6].forEach(function (x) { H(x, 1.2, 3.4, 3.6, 'door', 0.08, 1); }); k.steps(0, 0.3, 17.4, 1.2, 7, 'synL'); 
      // the great wheel window and the rows of small arches
      E.disc(k, 0, 15.2, 0.1, 4.1, 'synT'); E.disc(k, 0, 15.2, 0.14, 3.6, 'stained'); for (i = 0; i < 12; i++) { var a = i * PI / 6; k.tube([[Math.cos(a) * 0.8, 15.2 + Math.sin(a) * 0.8, 0.18], [Math.cos(a) * 3.6, 15.2 + Math.sin(a) * 3.6, 0.18]], 0.09, 4, 'synL'); E.disc(k, Math.cos(a + 0.26) * 3, 15.2 + Math.sin(a + 0.26) * 3, 0.2, 0.42, 'synB'); } E.disc(k, 0, 15.2, 0.22, 0.85, 'synL'); for (i = -4; i < 5; i++) H(i * 1.9, 8.6, 1.1, 1.3, 'stained', 0.08, 0); [-1, 1].forEach(function (q) { H(q * 11.9, 1.4, 1.7, 3, 'stained', 2.62, 1); H(q * 11.9, 9, 1.7, 3, 'stained', 2.62, 1); H(q * 11.9, 16.4, 1.7, 3, 'stained', 2.62, 1); [-0.45, 0.45].forEach(function (d) { k.poly([[-0.55, -0.32], [0.55, -0.32], [0, 0.64]].map(function (p) { return [q * 11.9 + p[0], 22 + p[1] * (d > 0 ? 1 : -1), 2.62 + (d > 0 ? 0.02 : 0)]; }), 'gold', { n: [0, 0, 1] }); }); }); for (i = -8; i < 9; i += 2) k.lathe(i, 0.4, [[0.3, 24], [0.3, 25 + (8 - Math.abs(i)) * 0.55], [0, 26 + (8 - Math.abs(i)) * 0.55]], 6, 'synL');
    }
  });

  // ------------------------------------------------------------------ the red oval tower (1986) in three steps
  S('lip', { kind: 1, bay: 1.47, fh: 3.85, w: 1.47, h: 1.8, sill: 1.05, n: 1, mw: 0.07, dep: 0.05, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#7c3a34', mu: '#8d8a86', gl: '#a59a98', f0: 0.16, bl: 0.25, e: 0, rough: 0.3, grit: 0.35 }); S('lipP', { kind: 0 }, 'lip'); S('lipS', { kind: 0, tex: 'stucco', wall: '#a9a7a3', metal: 0.7, rough: 0.3 });
  L.add('lipstick', {
    x: 1234.9, z: -684, near: 200, local: true, cut: [[1235.7, -683.4, 3]],
    shell: function (k) {
      var T = [[0, 74.1, oval(1234.9, -684, 15.1, 29, 40)], [74.1, 105.2, oval(1235.4, -684, 12.4, 27.3, 40)], [105.2, 136.4, oval(1236, -684, 10.3, 25.8, 40)], [136.4, 143.4, oval(1237.7, -684, 7.6, 19.8, 32)]];
      T.forEach(function (t, i) { k.prism(t[2], i ? t[0] : 9.4, t[1], i === 3 ? 'lipP' : 'lip'); k.cap(L.wound(t[2]), t[1], 'gravel'); k.cornice(L.wound(t[2]), t[1] - 0.6, [[0, 0], [0.15, 0], [0.15, 0.9], [-0.3, 0.9]], 'lipS'); }); k.cap(L.wound(T[0][2]), 9.4, 'lipP', { down: true }); k.prism(oval(1234.9, -684, 12, 25.6, 32), 0, 9.4, 'lobby', { fl: 1 }); for (var i = 0; i < 28; i++) { var a = 2 * PI * (i + 0.5) / 28, x = 1234.9 + Math.cos(a) * 14.1, z = -684 + Math.sin(a) * 28; k.lathe(x, z, [[0.55, 0], [0.55, 9.4]], 10, 'lipP'); k.solid(x, z, 0.5, 0.5, 0, 9.4); } E.solid(k, [[0, 9.4, oval(1234.9, -684, 12, 25.6, 32)]]); k.solid(1234.9, -684, 11, 21, 9.4, 136); k.solid(1234.9, -684, 5, 28, 9.4, 100);
    },
    detail: function (k) { E.front(k, 'w', 1222.9, -684); E.doors(k, 0, 5, 3.4, 'glassDoor', 0.14); }
  });

  // ------------------------------------------------------------------ the great store on 59th Street (1931): black below, pale deco piers above. "Holliday's"
  S('blo', { kind: 1, bay: 4.6, fh: 4.4, w: 2.4, h: 2.7, sill: 0.9, n: 2, span: 1, dep: 0.4, px: 1, py: 2, tex: 'stone', wall: '#b8ad99', sp: '#8f8675', mu: '#4b463e', bl: 0.35, e: 0.8 }); S('bloP', { kind: 0 }, 'blo'); S('storeB', { kind: 1, bay: 4.6, fh: 5.2, w: 4, h: 3.9, sill: 0.5, n: 1, dep: 0.25, px: 1, py: 1, fr: 0.09, tex: 'stucco', wall: '#1c1b1c', mu: '#a9a294', metal: 0.2, rough: 0.2, bl: 0, e: 0, lit: 2.6, f0: 0.06 });
  L.add('bloomingdale', {
    x: 1125, z: -1171, near: 200, local: true, cut: [[1125, -1172, 8]],
    shell: function (k) {
      var T = D.bloomingdale; E.stack(k, T, function (a) { return a < 1 ? ['blo', { b: 6 }] : 'blo'; }, { par: 'bloP' }); var P = L.wound(T[0][2]); k.prism(L.grow(P, 0.07), 0, 5.8, 'storeB', { fl: 1 }); k.cornice(P, 5.7, [[0, 0], [0.35, 0], [0.35, 0.9], [0, 0.9]], 'bandS'); E.solid(k, T); k.flood = ['#ffe6c2', 0.9, 0.5, 5, 40];
      E.front(k, 'w', 1061.4, -1171.9); [-24, -8, 8, 24].forEach(function (x) { k.box(x, 0.4, 2.6, 0.9, 6.6, 44, 'bloP', { plain: true }); k.box(x, 0.5, 1.2, 1.2, 6.6, 46, 'bloP', { plain: true }); }); k.flood = null;
    },
    detail: function (k) {
      E.front(k, 'w', 1061.4, -1171.9); [-28, -22.6, -9.6, -5.2, 5.2, 9.6, 22.6, 28].forEach(function (x, i) { E.display(k, x, 4, 0.7, 4.4, i + 40, 'blackstone'); }); [-16, 0, 16].forEach(function (x) { E.doors(k, x, 4.6, 3.3, 'glassDoor', 0.16); E.canopy(k, x, 7, 2.6, 4.2, 'blackstone', { t: 0.6 }); }); for (var i = -3; i < 4; i++) if (i) E.flag(k, i * 8.6 + (i < 0 ? -4 : 4), 8.6, 0.5, 6.4, i & 1 ? 'us' : ['clothK', 'clothW', 'clothK'], { tilt: 0.85 }); k.box(0, 0.3, 17, 0.2, 6.9, 9.1, 'blackstone', { plain: true }); k.at(1061.4, -1171.9, -PI / 2, 7.3); E.text(k, "HOLLIDAY'S", 0, 0, 0.46, 1.4, 'glowwhite', { t: 0.15 }); E.front(k, 'e', 1189.2, -1171.9); [-14, 14].forEach(function (x) { E.doors(k, x, 4.6, 3.3, 'glassDoor', 0.16); E.canopy(k, x, 7, 2.6, 4.2, 'blackstone', { t: 0.6 }); }); for (i = -2; i < 3; i++) E.flag(k, i * 9, 8.6, 0.5, 6, i & 1 ? 'us' : ['clothK', 'clothW', 'clothK'], { tilt: 0.85 });
    }
  });

  // ------------------------------------------------------------------ 731 Lexington (2005): a glass tower and the round court you can walk through
  S('bloo', { kind: 1, bay: 1.55, fh: 4.0, w: 1.5, h: 3.4, sill: 0.5, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#c4cdd1', mu: '#d5dadc', gl: '#a9c6d3', f0: 0.26, bl: 0.12, e: 0, metal: 0.3, rough: 0.35, grit: 0.1 }); S('blooP', { kind: 0 }, 'bloo'); S('blooC', { kind: 1, bay: 1.5, fh: 4.4, w: 1.46, h: 4.2, sill: 0.1, lit: 5 }, 'bloo');
  S('cream', { kind: 4, sp: '#cfc8ba', wall: '#ffe9c8', tex: 'stucco', glow: 0.7, grit: 0.3 });
  L.add('lex731', {
    x: 1100, z: -1092, near: 200, high: 60, cut: [[1125.7, -1093.6, 4]],
    shell: function (k) {
      // the ground floors have a covered way from the round court out to 59th Street
      var P = D.lex731[0][2], n = P.length / 2, at = function (x, z) { for (var i = 0; i < n; i++) if (Math.abs(P[i * 2] - x) < 0.05 && Math.abs(P[i * 2 + 1] - z) < 0.05) return i; }, A = P.slice(0, at(1126.7, -1099.5) * 2 + 2).concat([1128.6, -1100.2, 1128.6, -1116.9], P.slice(at(1126.7, -1116.9) * 2)), B = [1137.2, -1100.1].concat(P.slice(at(1138.8, -1099.5) * 2, at(1139.5, -1116.9) * 2 + 2), [1137.2, -1116.9]);
      var T = [[0, 6.4, A], [0, 6.4, B], [6.4, 26.2, P]].concat(D.lex731.slice(1)); k.cap([1128.6, -1117, 1137.2, -1117, 1137.2, -1100, 1128.6, -1100], 6.38, 'cream', { down: true }); E.stack(k, T, function (a) { return a < 1 ? ['bloo', { b: 6 }] : a > 247 ? 'blooP' : 'bloo'; }, { par: 'blooP', ph: 1 }); [A, B].forEach(function (Q) { k.prism(L.grow(L.wound(Q), 0.05), 0, 6, 'storeW', { fl: 1 }); }); E.solid(k, T, 200); k.flood = ['#ffffff', 1.6, 1.8, 236, 252]; k.cornice(R(1067.7, -1104.9, 1105.2, -1080), 246, [[0.02, 0], [0.12, 0], [0.12, 1.6], [0, 1.6]], 'blooP'); k.flood = null; },
    detail: function (k) { k.lathe(1132.9, -1088, [[8.6, 0.17], [0, 0.18]], 24, 'pave'); k.lathe(1132.9, -1088, [[2.6, 0.17], [2.6, 0.8], [2.3, 0.85], [2.2, 0.5], [0, 0.5]], 20, 'blooP'); k.lathe(1132.9, -1088, [[1.9, 0.6], [1.6, 1.3], [0, 1.6]], 10, 'hedge'); E.front(k, 'w', 1062, -1092.5); E.doors(k, 0, 6, 3.4, 'glassDoor', 0.12); E.canopy(k, 0, 9, 3, 4.6, 'chrome', { t: 0.3 }); }
  });

  // ------------------------------------------------------------------ the little brick saloon (1884) between the towers. "O'Dowd's"
  S('pjb', { kind: 0, tex: 'brick', wall: '#6f4538' }); S('pjg', { lit: 6 }, 'shop'); S('signG', { kind: 4, sp: '#b9923f', wall: '#ffcf7d', tex: 'stucco', glow: 1.6, grit: 0 }); S('pjw', { kind: 0, tex: 'stucco', wall: '#3b2219', rough: 0.5 });
  L.add('pj', {
    x: 1238, z: -817.5, near: 170, local: true, cut: [[1241.3, -817.7, 3]],
    shell: function (k) {
      var x0 = 1219.8, x1 = 1255.9, z0 = -819.2, z1 = -811.3, A = R(x0, z0, x1, z1); k.prism(A, 0, 8, 'pjb'); k.cap(A, 8, 'gravel'); k.prism(R(1230.2, -824.4, 1253.6, -819.2), 0, 6.4, 'pjb', { sides: [0, 1, 3] }); k.cap(R(1230.2, -824.4, 1253.6, -819.2), 6.4, 'gravel'); k.cornice(A, 7.6, [[0, 0], [0.2, 0.1], [0.5, 0.5], [0.55, 0.9], [-0.3, 1.1]], 'pjw'); k.cornice(A, 3.9, [[0, 0], [0.3, 0.1], [0.4, 0.5], [0, 0.7]], 'pjw'); k.solid(1237.8, -815.2, 18, 4, 0, 8.4); k.solid(1242, -821.8, 11.7, 2.6, 0, 6.4); k.box(1246, -816, 1.1, 0.9, 8, 10.6, 'pjb');
    },
    detail: function (k) {
      // tall windows under round brick hoods upstairs, the bar's dark wood and etched glass below
      [['s', 1237.9, -811.3, 17.4, 9], ['w', 1219.8, -815.2, 3.4, 2]].forEach(function (f, q) {
        E.front(k, f[0], f[1], f[2]); var n = f[4], w = f[3] * 2 / n, i; for (i = 0; i < n; i++) { var x = -f[3] + (i + 0.5) * w; E.pane(k, x - 0.55, x + 0.55, 4.9, 7, 0.07, 'sash'); k.box(x, 0.12, 1.6, 0.2, 7, 7.25, 'limeP', { plain: true }); k.box(x, 0.12, 1.4, 0.24, 4.68, 4.88, 'limeP', { plain: true }); }
        k.box(0, 0.12, f[3] * 2, 0.24, 0, 0.9, 'pjw', { plain: true }); for (i = 0; i <= n; i++) k.box(-f[3] + i * w, 0.12, 0.36, 0.28, 0, 3.9, 'pjw', { plain: true }); for (i = 0; i < n; i++) { x = -f[3] + (i + 0.5) * w; if (q ? i === 0 : i === 3) E.doors(k, x, 1.5, 3, 'door', 0.1); else E.pane(k, x - w / 2 + 0.25, x + w / 2 - 0.25, 0.95, 3.6, 0.09, 'pjg'); } });
      k.at(1219.8, -815.2, -PI / 2, 3.42); E.text(k, "O'DOWD'S", 0, 0, 0.34, 0.5, 'signG', { t: 0.16 }); k.at(1237.9, -811.3, 0, 3.42); E.text(k, "O'DOWD'S SALOON", 0, 0, 0.34, 0.5, 'signG', { t: 0.16 });
    }
  });

  // ------------------------------------------------------------------ the green and white steakhouse. "Dunn & Kessler"
  S('steG', { kind: 0, tex: 'stucco', wall: '#1f5a3c', rough: 0.6 }); S('steW', { kind: 0, tex: 'stucco', wall: '#d9d6cb', rough: 0.6 });
  L.add('third797', {
    x: 1237, z: -342, near: 150, local: true, cut: [[1237.6, -334.3, 2]],
    shell: function (k) { var A = R(1220.3, -349.7, 1255, -334.2); k.prism(A, 0, 4.2, 'steG'); k.prism(A, 4.2, 10.4, 'steW'); k.cap(A, 10.4, 'gravel'); k.cornice(A, 10, [[0, 0], [0.4, 0.3], [0.6, 0.8], [-0.3, 1.1]], 'steG'); k.cornice(A, 4, [[0, 0], [0.3, 0.1], [0.3, 0.6], [0, 0.7]], 'steW'); k.solid(1237.6, -342, 17.4, 7.7, 0, 10.6); },
    detail: function (k) { [['w', 1220.3, -342, 7.4, 4], ['s', 1237.6, -334.2, 17, 9]].forEach(function (f, q) { E.front(k, f[0], f[1], f[2]); var n = f[4], w = f[3] * 2 / n; for (var i = 0; i < n; i++) { var x = -f[3] + (i + 0.5) * w; for (var y = 5.2; y < 9; y += 2.6) { E.pane(k, x - 0.55, x + 0.55, y, y + 1.8, 0.07, 'sash'); [-1, 1].forEach(function (s) { k.box(x + s * 0.88, 0.08, 0.5, 0.1, y - 0.05, y + 1.85, 'steG', { plain: true }); }); } if (i === (q ? 2 : 1)) { E.doors(k, x, 1.6, 3, 'door', 0.09); E.awning(k, x, 2.6, 3.1, 1.8, 'clothG'); } else { k.box(x, 0.05, w - 0.7, 0.12, 0.8, 3.5, 'steW', { plain: true }); E.pane(k, x - w / 2 + 0.55, x + w / 2 - 0.55, 1, 3.3, 0.14, 'shop'); } } }); k.at(1220.3, -342, -PI / 2, 4.42); k.box(0, 0.36, 12.6, 0.16, -0.1, 0.72, 'steG', { plain: true }); E.text(k, 'DUNN & KESSLER', 0, 0, 0.48, 0.6, 'gold', { t: 0.16 }); E.front(k, 'w', 1220.3, -342); [-6, 6].forEach(function (x) { E.flag(k, x, 7.6, 0.3, 4, x < 0 ? 'us' : ['clothG', 'clothW', 'clothG']); }); }
  });

  // ------------------------------------------------------------------ the tramway (1976; its cabins 2010): the raised station, the red cabins, the first tower
  S('trC', { kind: 0, tex: 'concrete', wall: '#9c9890' }); S('trR', { kind: 0, tex: 'stucco', wall: '#b32a26', rough: 0.35, grit: 0.4 }); S('trB', { kind: 0, tex: 'stucco', wall: '#5f7f94', rough: 0.5 }); S('trG', { kind: 1, bay: 1.6, fh: 2.3, w: 1.54, h: 2.2, sill: 0.05, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#a52824', mu: '#7c2220', bl: 0, e: 0, lit: 8, f0: 0.12 });
  function cabin(k, x, y, z) { var A = R(x - 3.3, z - 2, x + 3.3, z + 2); k.prism(A, y - 0.9, y, 'trR'); k.prism(A, y, y + 2, 'trG', { fl: 1 }); k.prism(A, y + 2, y + 2.6, 'trR'); k.cap(A, y + 2.6, 'trR'); k.cap(A, y - 0.9, 'blackstone', { down: true }); k.tube([[x, y + 2.6, z], [x, y + 7, z]], 0.22, 6, 'trC'); k.box(x, z, 6, 1.2, y + 7, y + 7.5, 'darkmetal', { plain: true, under: true }); [-1, 1].forEach(function (s) { k.tube([[x + s * 2.8, y + 2.6, z], [x, y + 5.4, z]], 0.1, 4, 'trC'); }); }
  var Z = [-1201, -1192], TX = 1571;
  L.add('tram', {
    x: 1470, z: -1196, near: 260, cut: [[1397.7, -1195.8, 3]],
    shell: function (k) {
      // the platform on its legs over the little plaza, open toward the river
      var A = R(1378, -1206.3, 1407.5, -1185.4), i; [[1380, -1204], [1380, -1187.6], [1393, -1204], [1393, -1187.6], [1405.4, -1204], [1405.4, -1187.6]].forEach(function (c) { k.box(c[0], c[1], 1.5, 1.5, 0, 9, 'trC', { plain: true }); k.solid(c[0], c[1], 0.8, 0.8, 0, 9); }); k.prism(A, 9, 10.4, 'trC'); k.cap(A, 10.4, 'pave'); k.cap(A, 9, 'trC', { down: true }); k.solid(1392.7, -1196, 14.7, 10.4, 9, 10.4); k.prism(R(1378, -1206.3, 1391, -1185.4), 10.4, 17.2, 'trG', { fl: 2 }); k.prism(A, 17.2, 19.4, 'trR'); k.cap(A, 19.4, 'gravel'); k.cap(A, 17.2, 'glowwhite', { down: true }); [-1206, -1196.5, -1185.8].forEach(function (z) { k.box(1406.6, z, 0.9, 0.7, 10.4, 17.2, 'trB', { plain: true }); });
      k.at(1386, -1185.4, 0); k.at(); for (i = 0; i < 28; i++) { k.box(1405 - i * 0.44, -1183.6, 0.44, 3.4, 0, (i + 1) * 0.3714, 'trC', { plain: true }); k.solid(1405 - i * 0.44, -1183.6, 0.22, 1.75, 0, (i + 1) * 0.3714); }   // the stairs up to the platform
      // the tower: four legs that close to a waist and carry a wide yoke
      var H = 72, zm = -1196.5; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s) { k.tube([[TX + s[0] * 6.5, 0, zm + s[1] * 6], [TX + s[0] * 2.4, 40, zm + s[1] * 3], [TX + s[0] * 1.7, H, zm + s[1] * 4.6]], [0.85, 0.7, 0.6], 4, 'trB', { turn: PI / 4 }); k.solid(TX + s[0] * 6.3, zm + s[1] * 5.8, 0.9, 0.9, 0, 12); });
      for (i = 0; i < 7; i++) { var y = 6 + i * 10, f = y < 40 ? y / 40 : 1, wx = y < 40 ? 6.5 - 4.1 * f : 2.4 - 0.7 * (y - 40) / 32, wz = y < 40 ? 6 - 3 * f : 3 + 1.6 * (y - 40) / 32; [[-1, 1], [1, 1]].forEach(function (s, j) { k.tube([[TX - wx, y, zm + (j ? wz : -wz)], [TX + wx, y, zm + (j ? wz : -wz)]], 0.3, 4, 'trB'); k.tube([[TX + (j ? wx : -wx), y, zm - wz], [TX + (j ? wx : -wx), y, zm + wz]], 0.3, 4, 'trB'); }); }
      k.box(TX, zm, 4.4, 14, H - 1, H + 1.4, 'trR', { plain: true, under: true });
      // the cables: from the station's roof over Second Avenue up to the tower, and on over the river
      Z.forEach(function (z) { [-0.6, 0.6].forEach(function (d) { var P = [], Q = [], n = 14; for (i = 0; i <= n; i++) { var u = i / n; P.push([1404 + (TX - 1404) * u, 19 + (H + 1 - 19) * u - Math.sin(PI * u) * 5, z + d]); Q.push([TX + 430 * u, H + 1 + 2 * u - Math.sin(PI * u) * 16, z + d]); } k.tube(P, 0.07, 3, 'darkmetal'); k.tube(Q, 0.07, 3, 'darkmetal'); }); });
      cabin(k, 1402, 11.3, Z[0]); var u = 0.55; cabin(k, 1404 + (TX - 1404) * u, 19 + (H - 18) * u - Math.sin(PI * u) * 5 - 7.4, Z[1]);
    },
    detail: function (k) { k.at(1407.5, -1195.8, PI / 2, 17.65); E.text(k, 'ISLAND TRAMWAY', 0, 0, 0.1, 1.2, 'glowwhite', { t: 0.15 }); k.at(); for (var i = 0; i < 4; i++) E.planter(k, 1384 + i * 6, -1209, 3, 1.2, 0.6, 'trC', i & 1 ? 'blooms' : 'hedge'); }
  });
})();
