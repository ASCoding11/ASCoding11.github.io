/*
 * What makes the piers along the Hudson themselves: bowls to skate in, a carousel under a round roof, mini golf, sails for shade, a tide pool of rocks, a
 * the frame of a shed, and the old ships that lie there for good (built here, without names; nobody sails them).
 */
(function () {
  'use strict';
  var K = RP.Parks, TAU = Math.PI * 2, Y = 0.17;
  function put(id, b, o) { K.add(id, Object.assign({ box: b, J: { b: b, g: [], l: [], t: [], e: [], p: {}, s: [], n: [], r: [] } }, o)); }
  function sm(a, b, t) { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }
  // from a frame's own measures (a along yaw's x, b along its z) to the world
  function fr(x, z, ux, uz) { return function (a, b) { return [x + a * ux - b * uz, z + a * uz + b * ux]; }; }
  function ell(x, z, r, s, n) { var q = []; for (var i = 0; i < n; i++) { var t = i / n * TAU; q.push(x + Math.cos(t) * r, z + Math.sin(t) * s); } return q; }

  // ------------------------------------------------------------------ Pier 62: a hill of concrete with three bowls in it, and things to grind along
  var SK = [-1273.0, 1882.6, -1262.8, 1882.6, -1253.3, 1880.9, -1245.6, 1877.9, -1241.3, 1874.4, -1238.4, 1870.8, -1237.8, 1867.0, -1238.7, 1863.5, -1242.0, 1859.7, -1250.6, 1854.7, -1261.4, 1852.2, -1272.5, 1851.6, -1284.2, 1853.5, -1292.0, 1856.9, -1296.9, 1860.8, -1299.1, 1865.5, -1298.9, 1869.0, -1295.7, 1874.5, -1288.3, 1879.1, -1281.2, 1881.5];
  var BOWLS = [[-1283, 1866, 7.2], [-1274.5, 1868.8, 6.4], [-1262.5, 1862.4, 5.2], [-1252.5, 1867.6, 6.6]];
  function skate(x, z) {
    var u = (x + 1268.5) / 30.6, v = (z - 1867.1) / 15.4, d = (1 - Math.hypot(u, v)) * 15.4, y = 1.35 * sm(0, 6.5, d), k = 1; BOWLS.forEach(function (b) { k = Math.min(k, sm(b[2] - 2.6, b[2], Math.hypot(x - b[0], z - b[1]))); }); return y * k + 0.03 * (1 - k);
  }
  function round(k) {   // a carousel under a wide low roof that grass grows on
    var x = -1231.2, z = 1866.5, R = 6.6, i, a, X, Z; k.lathe(x, z, [[R - 0.3, 0], [R - 0.3, Y + 0.05], [0, Y + 0.06]], 32, 'pkConc'); k.lathe(x, z, [[4.6, Y], [4.6, Y + 0.32], [0, Y + 0.33]], 32, 'pkTeak'); k.lathe(x, z, [[1.1, Y + 0.3], [1.1, 3.6]], 14, 'pkCream');
    for (i = 0; i < 9; i++) { a = (i + 0.5) / 9 * TAU; X = x + Math.sin(a) * (R - 0.7); Z = z + Math.cos(a) * (R - 0.7); k.tube([[X, 0, Z], [X, 4.1, Z]], 0.09, 8, 'pkSteel'); k.solid(X, Z, 0.12, 0.12, 0, 4); }
    k.lathe(x, z, [[R - 0.2, 3.9], [R + 0.3, 4.1], [R + 0.3, 4.35]], 32, 'pkSteel'); k.lathe(x, z, [[R + 0.3, 4.35], [R - 1, 4.75], [0, 5.15]], 32, 'pkIvy'); k.lathe(x, z, [[0, 3.92], [R - 0.2, 3.9]], 32, 'pkWood'); k.lathe(x, z, [[4.7, 3.3], [4.7, 3.75], [1.1, 3.8]], 32, 'pkGold');
    for (i = 0; i < 16; i++) { a = i / 16 * TAU; var r = i & 1 ? 3.8 : 2.4; X = x + Math.sin(a) * r; Z = z + Math.cos(a) * r; k.tube([[X, Y + 0.3, Z], [X, 3.7, Z]], 0.025, 5, 'pkGold'); K.horse(k, X, Y + 0.62 + (i % 3) * 0.17, Z, a + Math.PI / 2, 1.35, ['pkBronzeD', 'pkWhite', 'pkBlue', 'pkRed', 'pkTeak'][i % 5], { lift: 1 }); }
    k.solid(x, z, 4.3, 4.3, 0, 3.8); k.solid(x, z, 4.3, 4.3, 0, 3.8, Math.PI / 4);
  }
  put('pier62', [-1302, 1848, -1220, 1886], { near: 170, ground: [['conc', 0.02, ell(-1231.2, 1866.5, 6.8, 6.8, 28)]], forms: [{ q: SK, y: skate, e: 0.85, s: 'pkSkate', k: 6 }],
    build: [function (k) {
      BOWLS.forEach(function (b) { var n = 30, i, a, P = []; for (i = 0; i <= n; i++) { a = i / n * TAU; var r = b[2] + 0.05, x = b[0] + Math.sin(a) * r, z = b[1] + Math.cos(a) * r, y = skate(x, z), low = BOWLS.some(function (c) { return c !== b && Math.hypot(x - c[0], z - c[1]) < c[2]; }) || y < 0.5; if (low) { if (P.length > 1) k.tube(P, 0.045, 5, 'pkSteel'); P = []; } else P.push([x, y + Y + 0.02, z]); } if (P.length > 1) k.tube(P, 0.045, 5, 'pkSteel'); });   // the lip of pipe round each bowl
      [[-1290, 1857.6, 0.5], [-1266, 1877.8, 0.1], [-1244.5, 1861.4, -0.6]].forEach(function (q) { var y = skate(q[0], q[1]); k.box(q[0], q[1], 3.6, 0.5, y - 0.4, y + 0.55, 'pkGranite', { yaw: q[2], plain: true }); k.solid(q[0], q[1], 1.8, 0.25, y - 0.4, y + 0.55, q[2]); });
    }, round] });

  // ------------------------------------------------------------------ Pier 25: eighteen holes of mini golf
  var G = fr(-117.2, 4821.1, 0.94, -0.341), LANES = [], i; for (i = 0; i < 11; i++) LANES.push([3 + i * 5, i % 3 === 1 ? 4.6 : 2, 3 + i * 5, i % 2 ? 10.4 : 11.4]); LANES.push([2, 14.2, 9.5, 14.2], [12, 14.2, 20.5, 14.2], [2, 17.4, 11, 17.4], [13.5, 17.4, 21, 17.4], [2, 20.6, 8.5, 20.6], [11.5, 20.6, 20.5, 20.6], [49.5, 14, 57, 14]);
  var bend = function (n) { return n < 11 && n % 3 === 0 && n < 10; };
  put('minigolf', [-120, 4798, -50, 4846], { near: 130, ground: (function () { var g = [['slab', 0.012, [].concat(G(0.4, 0.4), G(59.6, 0.4), G(59.6, 12.6), G(48, 12.6), G(48, 13), G(22.6, 13), G(22.6, 22.6), G(0.4, 22.6))]];
      LANES.forEach(function (l, n) { var w = 0.75, q = l[0] === l[2] ? [G(l[0] - w, l[1]), G(l[0] + w, l[1]), G(l[0] + w, l[3]), G(l[0] - w, l[3])] : [G(l[0], l[1] - w), G(l[2], l[1] - w), G(l[2], l[1] + w), G(l[0], l[1] + w)]; g.push(['turf', 0.03, [].concat.apply([], q)]); if (bend(n)) g.push(['turf', 0.031, [].concat(G(l[0] + w, l[3] - 1.5), G(l[0] + w + 1.9, l[3] - 1.5), G(l[0] + w + 1.9, l[3]), G(l[0] + w, l[3]))]); }); return g; })(),
    build: [function (k) {
      var yaw = Math.atan2(0.341, 0.94), rail = function (a, b, c, d) { var p = G(a, b), q = G(c, d), l = Math.hypot(q[0] - p[0], q[1] - p[1]); k.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, l + 0.1, 0.1, 0, Y + 0.13, 'pkTeak', { yaw: Math.atan2(-(q[1] - p[1]), q[0] - p[0]), plain: true }); };
      LANES.forEach(function (l, n) {
        var w = 0.8, up = l[0] === l[2], e, h = up ? G(l[0], l[3] - 0.7) : G(l[2] - 0.7, l[1]);
        if (up) { rail(l[0] - w, l[1], l[0] + w, l[1]); rail(l[0] - w, l[1], l[0] - w, l[3]); if (bend(n)) { rail(l[0] + w, l[1], l[0] + w, l[3] - 1.55); rail(l[0] + w, l[3] - 1.55, l[0] + w + 1.95, l[3] - 1.55); rail(l[0] + w + 1.95, l[3] - 1.55, l[0] + w + 1.95, l[3]); rail(l[0] - w, l[3], l[0] + w + 1.95, l[3]); h = G(l[0] + w + 1.2, l[3] - 0.75); } else { rail(l[0] + w, l[1], l[0] + w, l[3]); rail(l[0] - w, l[3], l[0] + w, l[3]); } }
        else { rail(l[0], l[1] - w, l[2], l[1] - w); rail(l[0], l[1] + w, l[2], l[1] + w); rail(l[0], l[1] - w, l[0], l[1] + w); rail(l[2], l[1] - w, l[2], l[1] + w); }
        k.lathe(h[0], h[1], [[0.06, Y + 0.04], [0, Y + 0.041]], 10, 'pkIron'); k.tube([[h[0], Y, h[1]], [h[0], 1.15, h[1]]], 0.012, 4, 'pkWhite'); K.face(k, [[h[0], 1.13, h[1]], [h[0] + 0.3, 1.02, h[1] + 0.05], [h[0], 0.9, h[1]]], n % 2 ? 'pkRed' : 'pkGold', [0, 0, 1], true);
        var m = up ? G(l[0], (l[1] + l[3]) / 2) : G((l[0] + l[2]) / 2, l[1]), f = up ? yaw : yaw + Math.PI / 2;   // what is in the way: an arch, a little bridge, two stones
        e = n % 4; if (e === 0) { k.at(m[0], m[1], f, 0); [-0.5, 0.5].forEach(function (x) { k.box(x, 0, 0.5, 0.25, Y, 0.75, 'pkBrick', { plain: true }); }); k.box(0, 0, 1.6, 0.3, 0.75, 0.95, 'pkGraniteP', { plain: true }); k.at(); } else if (e === 2) { k.lathe(m[0], m[1], [[0.26, Y], [0.3, 0.32], [0.18, 0.5], [0, 0.55]], 7, 'pkRock', { flat: true }); }
      });
    }, function (k) {   // a hill of stones with a little fall between the holes
      var c = G(55, 17.8), j; for (j = 0; j < 9; j++) { var a = j * 2.4, r = 0.6 + (j % 3) * 0.55, s = 1.25 - j * 0.07; k.lathe(c[0] + Math.sin(a) * r, c[1] + Math.cos(a) * r, [[s, 0], [s * 1.05, 0.5 + j * 0.1], [s * 0.7, 0.9 + j * 0.13], [0, 1.0 + j * 0.14]], 7, 'pkRock', { flat: true }); } k.solid(c[0], c[1], 1.7, 1.7, 0, 1.6);
    }],
    things: function (S, p) { [[1.5, 12.4], [16, 12.5], [30, 12.2], [46, 12.2], [58.6, 11.5], [22, 22]].forEach(function (q, n) { var g = G(q[0], q[1]); S.add(n % 2 ? 'pkgrass' : 'bush', g[0], p.y(g[0], g[1]), g[1], n, 0.7); }); } });

  // ------------------------------------------------------------------ Pier 26: the river end is a shore of rocks the tide comes up to, and a deck goes round it
  var DECK = [-260.3, 4760.6, -269.6, 4760.5, -269.9, 4766.5, -266.7, 4766.5, -269.5, 4769.8, -291.0, 4793.8, -298.1, 4801.7, -290.7, 4811.3, -285.4, 4809.3, -249.1, 4796.2, -250.8, 4791.8, -260.4, 4794.4, -285.4, 4801.3, -287.0, 4799.1, -266.9, 4776.5, -259.5, 4768.3, -262.2, 4761.3];
  var WALK = [-252.7, 4786.6, -252.0, 4788.4, -259.0, 4792.4, -260.9, 4792.8, -279.4, 4796.3, -280.1, 4796.4, -280.4, 4795.9, -279.9, 4795.2, -265.9, 4779.4, -258.4, 4771.2, -257.7, 4773.1, -265.2, 4781.3, -275.7, 4792.9, -275.5, 4793.9, -261.6, 4791.1, -259.8, 4790.7];
  var OUT = [-250.8, 4791.8, -252.0, 4788.4, -259.0, 4792.4, -260.9, 4792.8, -279.4, 4796.3, -280.4, 4795.9, -279.9, 4795.2, -265.9, 4779.4, -258.4, 4771.2, -259.5, 4768.3, -266.9, 4776.5, -287.0, 4799.1, -285.4, 4801.3, -260.4, 4794.4], IN = [-252.7, 4786.6, -257.7, 4773.1, -265.2, 4781.3, -275.7, 4792.9, -275.5, 4793.9, -261.6, 4791.1, -259.8, 4790.7], hs = function (x, z) { return RP.Flora.hash(x, z, 77); };
  function n2(x, z) { var i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hs(i, j) * (1 - u) + hs(i + 1, j) * u) * (1 - v) + (hs(i, j + 1) * (1 - u) + hs(i + 1, j + 1) * u) * v; }
  function stones(x, z) { return Math.max(0, n2(x / 2.3, z / 2.3) * 1.15 - 0.42 + n2(x / 0.9, z / 0.9) * 0.18); }
  put('pier26', [-302, 4756, -246, 4814], { near: 150, ground: [['pit', 0.02, OUT], ['pit', 0.02, IN], ['wood', 0.05, DECK], ['dark', 0.05, WALK]], forms: [{ q: OUT, y: stones, e: 0.7, s: 'pkRock', k: 11 }, { q: IN, y: stones, e: 0.7, s: 'pkRock', k: 11 }],
    things: function (S, p) { K.scatter(p, S, ['pkgrass', 'tall', 'pkgrass'], -290, 4766, -250, 4802, 1.3, 0.5, ['pit'], null, { r: 0.3 }); } });

  // ------------------------------------------------------------------ Pier 45: white sails for shade over the promenade
  put('pier45', [-740, 3436, -580, 3540], { near: 210, build: [function (k) {
    [[-601, 3459.5], [-628, 3473.5], [-655, 3487.5], [-682, 3501.5]].forEach(function (c, n) {
      var f = fr(c[0], c[1], 0.885, -0.465), R = 4.1, P = [[-R, -R], [R, -R], [R, R], [-R, R]], H = n & 1 ? [4.9, 3.1, 4.9, 3.1] : [3.1, 4.9, 3.1, 4.9], m = 6, a, b, at = function (u, v) { var w = f(-R + 2 * R * u, -R + 2 * R * v), s = 0.86 + 0.14 * Math.pow(Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2, 2), d = f(0, 0); return [d[0] + (w[0] - d[0]) * s, (H[0] * (1 - u) + H[1] * u) * (1 - v) + (H[3] * (1 - u) + H[2] * u) * v, d[1] + (w[1] - d[1]) * s]; };
      for (a = 0; a < m; a++) for (b = 0; b < m; b++) { K.face(k, [at(a / m, b / m), at((a + 1) / m, b / m), at((a + 1) / m, (b + 1) / m)], 'pkWhite', [0, 1, 0], true); K.face(k, [at(a / m, b / m), at((a + 1) / m, (b + 1) / m), at(a / m, (b + 1) / m)], 'pkWhite', [0, 1, 0], true); }
      P.forEach(function (q, j) { var w = f(q[0] * 1.08, q[1] * 1.08), t = f(q[0], q[1]); k.tube([[w[0], 0.1, w[1]], [t[0], H[j] + 0.1, t[1]]], 0.07, 7, 'pkSteel'); k.solid(w[0], w[1], 0.12, 0.12, 0, 4); });
      var B = f(0, 0); k.box(B[0], B[1], 5, 0.55, Y + 0.32, Y + 0.45, 'pkTeak', { yaw: Math.atan2(0.465, 0.885), plain: true, under: true }); [-1.9, 1.9].forEach(function (u) { var w = f(u, 0); k.box(w[0], w[1], 0.2, 0.45, 0, Y + 0.32, 'pkConc', { yaw: Math.atan2(0.465, 0.885), plain: true }); }); k.solid(B[0], B[1], 2.5, 0.28, 0, Y + 0.45, Math.atan2(0.465, 0.885));
    });
  }] });

  // ------------------------------------------------------------------ the frame of a pier shed, standing in the water beside the beach on Gansevoort (a design of our own on the old shed's place)
  put('shedframe', [-924, 2828, -816, 2900], { near: 300, build: [function (k) {
    var f = fr(-870, 2864.2, 0.9, -0.436), n = 9, L = 98, W = 18, i, s = 'pkSteel', T = function (a) { k.tube(a.map(function (q) { var w = f(q[0], q[1]); return [w[0], q[2], w[1]]; }), 0.12, 6, s); };
    for (i = 0; i < n; i++) { var a = -L / 2 + L * i / (n - 1); T([[a, -W / 2, -4], [a, -W / 2, 6.6], [a, -W / 4, 9.4], [a, 0, 10.6], [a, W / 4, 9.4], [a, W / 2, 6.6], [a, W / 2, -4]]); }
    [[-W / 2, 6.6], [W / 2, 6.6]].forEach(function (q) { T([[-L / 2, q[0], q[1]], [L / 2, q[0], q[1]]]); });
  }] });

  // ------------------------------------------------------------------ ships that stay: o: L, B length and beam; F height of the rail over the water; hull, band, house styles; what: what stands on her
  function ship(k, x, z, yaw, o) {
    var W = -1.9, L = o.L / 2, B = o.B / 2, n = 14, i, s, R = [], half = function (t) { return B * (t > 0 ? Math.pow(Math.max(0, 1 - Math.pow(t, o.fine || 2.6)), 0.8) : 1 - Math.pow(-t, 5) * (o.stern || 0.45)); }, sheer = function (t) { return W + o.F + o.F * 0.42 * t * t * (t > 0 ? 1 : 0.45); };
    k.at(x, z, yaw, 0); for (i = 0; i <= n; i++) { var t = -1 + 2 * i / n; R.push([t, half(t), sheer(t)]); }
    [-1, 1].forEach(function (e) { for (i = 0; i < n; i++) { var a = R[i], b = R[i + 1], q = function (r, f, y) { return [e * r[1] * f, y, r[0] * L * (f < 0.95 ? 0.97 : 1)]; }; [[W - 1.4, 0.7, W + 0.25, 0.92, o.band || 'pkRed'], [W + 0.25, 0.92, null, 1, o.hull]].forEach(function (g) { var y1 = g[2] == null ? a[2] : g[2], y2 = g[2] == null ? b[2] : g[2]; K.face(k, [q(a, g[1], g[0]), q(b, g[1], g[0]), q(b, g[3], y2)], g[4], [e, 0.1, 0]); K.face(k, [q(a, g[1], g[0]), q(b, g[3], y2), q(a, g[3], y1)], g[4], [e, 0.1, 0]); });
      K.face(k, [[0, a[2] - 0.75, a[0] * L], [0, b[2] - 0.75, b[0] * L], [e * b[1] * 0.98, b[2] - 0.75, b[0] * L]], 'pkTeak', [0, 1, 0]); K.face(k, [[0, a[2] - 0.75, a[0] * L], [e * b[1] * 0.98, b[2] - 0.75, b[0] * L], [e * a[1] * 0.98, a[2] - 0.75, a[0] * L]], 'pkTeak', [0, 1, 0]);
      K.face(k, [[e * a[1] * 0.97, a[2] - 0.75, a[0] * L], [e * b[1] * 0.97, b[2] - 0.75, b[0] * L], [e * b[1] * 0.97, b[2], b[0] * L], [e * a[1] * 0.97, a[2], a[0] * L]], o.house, [-e, 0, 0]); k.tube([[e * a[1], a[2], a[0] * L], [e * b[1], b[2], b[0] * L]], 0.07, 5, o.trim || 'pkTeak'); } });
    s = R[0]; K.face(k, [[-s[1], s[2], -L], [s[1], s[2], -L], [s[1] * 0.92, W + 0.2, -L], [-s[1] * 0.92, W + 0.2, -L]], o.hull, [0, 0, -1], true);
    var D = W + o.F - 0.75; (o.what || []).forEach(function (h) {
      var y = D + (h[6] || 0); if (h[0] === 'house') { k.box(0, h[1], h[2], h[3], y, y + h[4], h[5] || o.house, { plain: true, top: null }); k.box(0, h[1], h[2] + 0.5, h[3] + 0.5, y + h[4], y + h[4] + 0.12, 'pkTeak', { plain: true, under: true }); k.box(0, h[1], h[2] + 0.03, h[3] + 0.03, y + h[4] * 0.5, y + h[4] * 0.76, 'pkPane', { top: null }); for (var c = -h[3] / 2; c <= h[3] / 2 + 0.01; c += h[3] / Math.max(2, Math.round(h[3] / 1.8))) k.box(0, h[1] + c, h[2] + 0.07, 0.6, y + h[4] * 0.45, y + h[4] * 0.8, h[5] || o.house, { plain: true, top: null }); }
      else if (h[0] === 'funnel') { k.lathe(0, h[1], [[h[2], y], [h[2], y + h[3] * 0.72]], 16, h[4]); k.lathe(0, h[1], [[h[2] * 1.02, y + h[3] * 0.72], [h[2] * 1.02, y + h[3]], [h[2] * 0.85, y + h[3]], [h[2] * 0.8, y + h[3] - 0.5]], 16, 'pkIron'); }
      else if (h[0] === 'mast') { k.tube([[0, y, h[1]], [0, y + h[2], h[1] - h[2] * 0.03]], [h[3] || 0.18, 0.07], 8, h[4] || 'pkTeak'); [[-1, 0.5], [1, 0.5]].forEach(function (e) { k.tube([[e[0] * B * 0.92, D + 0.8, h[1] - 1.2], [0, y + h[2] * 0.85, h[1] - h[2] * 0.025]], 0.018, 3, 'pkIron'); k.tube([[e[0] * B * 0.92, D + 0.8, h[1] + 0.8], [0, y + h[2] * 0.85, h[1] - h[2] * 0.025]], 0.018, 3, 'pkIron'); }); if (h[5]) { k.tube([[0, y + 1.7, h[1] - 0.2], [0, y + 2.3, h[1] - h[5]]], 0.12, 7, 'pkTeak'); k.tube([[0, y + 2.0, h[1] - 0.5], [0, y + 2.55, h[1] - h[5] + 0.5]], 0.22, 7, 'pkCream'); } }
      else if (h[0] === 'light') { k.lathe(0, h[1], [[0.95, y], [0.95, y + 0.15], [0.8, y + 0.2], [0.8, y + 1.5], [1.0, y + 1.6], [0, y + 2.2]], 12, 'pkIron'); k.lathe(0, h[1], [[0.82, y + 0.35], [0.82, y + 1.4]], 12, 'pkPane'); }
      else if (h[0] === 'boom') { k.tube([[0, y + 1, h[1]], [0, y + h[3], h[1] + h[2]]], 0.13, 7, 'pkCream'); }
      else if (h[0] === 'gun') { k.lathe(0, h[1], [[0.35, y], [0.3, y + 0.9], [0.2, y + 1.1]], 9, 'pkRed'); k.tube([[0, y + 1.1, h[1]], [0, y + 1.75, h[1] + 1.3]], [0.13, 0.07], 8, 'pkGold'); }
      else if (h[0] === 'spar') { k.tube([[0, y + 0.8, h[1]], [0, y + 2.2, h[1] + h[2]]], [0.16, 0.06], 7, 'pkTeak'); }
    });
    k.at(); k.solid(x, z, B * 0.9, L * 0.86, W - 1, W + o.F, yaw); (o.what || []).forEach(function (h) { if (h[0] === 'house') k.solid(x + Math.sin(yaw) * h[1], z + Math.cos(yaw) * h[1], h[2] / 2, h[3] / 2, D, D + (h[6] || 0) + h[4], yaw); });
  }
  function moor(id, x, z, dx, dz, o) { put(id, [Math.round(x) - 30, Math.round(z) - 30, Math.round(x) + 30, Math.round(z) + 30], { near: 260, build: [function (k) { ship(k, x, z, Math.atan2(dx, dz), o); }] }); }
  // a lighthouse tender: black, a buff funnel, a boom for the buoys
  moor('tender', -90.4, 4795.2, 48.7, -16.6, { L: 51, B: 9.8, F: 3.2, hull: 'pkIron', house: 'pkWhite', trim: 'pkTeak', what: [['house', -3, 6.6, 22, 2.5], ['house', 4.5, 5.6, 7, 2.3, null, 2.5], ['house', -6, 4, 9, 1.4, null, 2.5], ['funnel', -4, 0.95, 6.4, 'pkCream', 0, 2.5], ['mast', 10.5, 14, 0.2, 'pkCream'], ['mast', -13, 10, 0.16, 'pkCream'], ['boom', 11, 9.5, 5]] });
  // a fishing schooner with two masts
  moor('schooner', -226.8, 4902, -41.2, 14.8, { L: 43, B: 7.6, F: 2.3, hull: 'pkWhite', band: 'pkCopper', house: 'pkCream', what: [['house', -11, 3.4, 5, 1.7], ['house', 1, 3, 4, 1.1], ['mast', 6.5, 23, 0.24, 'pkTeak', 9], ['mast', -5, 25, 0.24, 'pkTeak', 13], ['spar', 19, 8]] });
  // a lightship: red all over, a lantern on each mast
  moor('lightship', -1439.4, 1534.1, 40.5, 3.4, { L: 41, B: 9.4, F: 3.4, hull: 'pkRed', house: 'pkCream', what: [['house', 1, 5.2, 9, 2.4], ['house', 3.2, 4.2, 3.4, 2.1, null, 2.4], ['house', -13, 4.4, 4.5, 2.2], ['funnel', -3, 0.7, 5.2, 'pkCream', 0, 0], ['mast', 9.5, 13.5, 0.3, 'pkCream'], ['mast', -9, 13.5, 0.3, 'pkCream'], ['light', 9.1, 0, 0, 0, 0, 12.6], ['light', -9.4, 0, 0, 0, 0, 12.6]] });
  // a fireboat, her water guns forward and on the wheelhouse
  moor('fireboat', -1490.6, 1533.4, 39.8, -1.8, { L: 40, B: 8.6, F: 2.6, hull: 'pkIron', house: 'pkRed', what: [['house', -1, 5.2, 18, 2.3], ['house', 5.4, 4, 4.4, 2.3, 'pkWhite', 2.3], ['funnel', -1, 0.75, 4.4, 'pkRed', 0, 2.3], ['funnel', -5, 0.75, 4.4, 'pkRed', 0, 2.3], ['gun', 11.5], ['gun', 13.6], ['gun', 5.4, 0, 0, 0, 0, 4.6], ['gun', -13], ['mast', 3, 9, 0.14, 'pkCream']] });
  // the railway barge they lie at: a deck of planks on a flat hull, tables and parasols
  put('barge', [-1534, 1505, -1370, 1531], { near: 200, bench: 'bench', ground: [['wood', 0.24, [-1430, 1513.2, -1486, 1514.8, -1486, 1512.6, -1504.8, 1513.2, -1520.8, 1513.7, -1528.6, 1517, -1528.2, 1527.8, -1489.6, 1526.8, -1430, 1524.5]], ['wood', 0.12, [-1430, 1513.2, -1376.5, 1509, -1373, 1525.8, -1396.4, 1527.9, -1430, 1524.5]]],
    build: [function (k) { k.prism(RP.Landmarks.wound([-1430, 1513.2, -1486, 1514.8, -1486, 1512.6, -1520.8, 1513.7, -1528.6, 1517, -1528.2, 1527.8, -1489.6, 1526.8, -1430, 1524.5]), -2.8, 0.38, 'pkRust'); for (var i = 0; i < 7; i++) [1511, 1525.5].forEach(function (z) { k.tube([[-1378 - i * 8, -4, z], [-1378 - i * 8, 0.2, z]], 0.22, 7, 'pkSleeper'); }); }],
    things: function (S, p) { var q = [-1377.5, 1509.6, -1430, 1513.6, -1486, 1515.2, -1486, 1513, -1520.8, 1514.1, -1528.2, 1517.2, -1527.8, 1527.4, -1489.6, 1526.4, -1430, 1524.1, -1431, 1524.1, -1396.4, 1527.4, -1377.5, 1526.6], i; for (i = 0; i + 3 < q.length; i += 2) if (q[i] - q[i + 2] !== 1) K.run(p, S, 'rail', q[i], q[i + 1], q[i + 2], q[i + 3], i > 1 && i < 16 ? 0.39 : 0.27, 1.1);
      K.scatter(p, S, ['pkset2', 'pkset1', 'pkset2'], -1522, 1516, -1436, 1524, 3.6, 0.6, ['wood']); K.umb(p, S, [[-1515, 1521], [-1505, 1519], [-1494, 1522], [-1482, 1519], [-1470, 1521], [-1458, 1518], [-1447, 1521]], [0.55, 0.2, 0.16]); } });
  // ------------------------------------------------------------------ Pier 34: two fingers of concrete on piles, the river between them
  K.water = [[-223.6, 4124.4, -471, 4223.4, -472.6, 4227, -462, 4256.6, -457, 4258.6, -450, 4255.8, -266, 4184.4, -250, 4178.6, -234, 4174.8, -215, 4172.6, -205.4, 4172]];
  K.add('pier34', { near: 320, touch: true, erase: [[-512, 4180, -440, 4280], [-440, 4164, -330, 4262], [-330, 4146, -270, 4214], [-270, 4128, -232, 4190], [-232, 4130, -223, 4172], [-223, 4138, -218, 4172], [-218, 4150, -213, 4172], [-213, 4160, -209, 4171]], build: [function (k, pk) {
    var b = pk.b; pk.J.g.forEach(function (g) { if (g[0] !== 'conc') return; for (var r = 2; r < g.length; r++) { var q = g[r], n = q.length, run = 0; for (var i = 0; i < n; i += 2) {
      var x0 = b[0] + q[i] / 100, z0 = b[1] + q[i + 1] / 100, x1 = b[0] + q[(i + 2) % n] / 100, z1 = b[1] + q[(i + 3) % n] / 100, L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.05) continue;
      K.face(k, [[x0, -1.0, z0], [x1, -1.0, z1], [x1, 0.15, z1], [x0, 0.15, z0]], 'pkConc', [-(z1 - z0) / L, 0, (x1 - x0) / L], true); for (run += L; run > 6; run -= 6) { var t = 1 - (run - 6) / L; if (t >= 0 && t <= 1) k.tube([[x0 + (x1 - x0) * t, -3.6, z0 + (z1 - z0) * t], [x0 + (x1 - x0) * t, -0.9, z0 + (z1 - z0) * t]], 0.24, 6, 'pkConc'); }
    } } });
  }] });
  // ------------------------------------------------------------------ Pier 34: the tower that breathes for the tunnel under the river: tan brick, piers
  // from the foot to the top, tall louvres between them, no windows to live behind (the City's plain box there goes)
  RP.City.cuts['pk-vent34'] = { k: '-2_16', b: 0 };
  put('vent34', [-506, 4224, -459, 4273], { near: 320, build: [function (k) {
    var a = 0.3575, X = -482.6, Z = 4248.7, W = 15.2, L = 32.8, i, y; k.at(X, Z, a, 0.15);
    k.box(0, 0, W + 0.5, L + 0.5, 0, 1.4, 'pkGranite', { plain: true }); k.box(0, 0, W, L, 1.4, 27, 'pkTile', { plain: true, top: 'pkSlate' }); k.box(0, 0, W - 2.6, L - 4, 27, 34, 'pkTile', { plain: true, top: 'pkSlate' }); k.box(0, 0, W - 5.6, L - 11, 34, 39.2, 'pkTile', { plain: true, top: 'pkSlate' });
    [[W, L, 27], [W - 2.6, L - 4, 34], [W - 5.6, L - 11, 39.2]].forEach(function (q) { k.box(0, 0, q[0] + 0.35, q[1] + 0.35, q[2] - 0.7, q[2] + 0.25, 'limeP', { plain: true, under: true, top: 'pkSlate' }); }); k.box(0, 0, W + 0.24, L + 0.24, 8.4, 9, 'limeP', { plain: true, under: true });
    // bays: louvres above, small slits below; the piers between them stand out and end in a cap of stone
    function side(n, len, half, turn) { [-1, 1].forEach(function (e) { var s = len / n, put = function (c, w, o, d, y0, y1, st) { if (turn) k.box(c, e * (half + o), w, d, y0, y1, st, { plain: true, under: true }); else k.box(e * (half + o), c, d, w, y0, y1, st, { plain: true, under: true }); };
      for (i = 0; i <= n; i++) { put(-len / 2 + i * s + (i ? i === n ? -0.5 : 0 : 0.5), 1.0, 0.12, 0.6, 1.4, 25.6, 'pkTile'); put(-len / 2 + i * s + (i ? i === n ? -0.5 : 0 : 0.5), 1.15, 0.14, 0.7, 25.6, 26.2, 'limeP'); }
      for (i = 0; i < n; i++) { var c = -len / 2 + (i + 0.5) * s; put(c, s - 1.5, 0.02, 0.1, 10.6, 24.4, 'pkSlate'); for (y = 11; y < 24.3; y += 0.75) put(c, s - 1.5, 0.08, 0.16, y, y + 0.16, 'pkIron'); if (i !== n >> 1 || !turn || e < 0) put(c, 0.7, 0.02, 0.08, 3.6, 6.8, 'pkSlate'); else { put(c, 2.6, 0.06, 0.2, 0, 3.4, 'limeP'); put(c, 1.9, 0.1, 0.24, 0, 2.8, 'pkIron'); } } }); }
    side(6, L, W / 2, false); side(3, W, L / 2, true); [-1, 1].forEach(function (e) { for (i = -2; i < 3; i++) { k.box(e * (W / 2 - 1.28), i * 5.2, 0.1, 3.6, 28.2, 32.4, 'pkSlate', { plain: true }); } });
    k.at(); k.solid(X, Z, W / 2 + 0.3, L / 2 + 0.3, 0, 27.2, a); k.solid(X, Z, W / 2 - 1.3, L / 2 - 2, 27, 39.3, a);
  }] });
})();
