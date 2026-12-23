/*
 * Rockefeller Plaza: the gardens that lead in from Fifth Avenue, and the sunken rink with its flags and its gold figure (which is our own; the real one is an
 * artist's). It is a "park" (parks.js): that is what can cut the City's ground open and lay floors at other heights. The buildings round it are midtown.js.
 * The rink lies 1.9 m down and not the real five: everything below RP.City.SEA counts as river, and people there would swim.
 */
(function () {
  'use strict';
  var K = RP.Parks, L = RP.Landmarks, PI = Math.PI, Y = 0.15, D = 1.93, B = [444, -400, 570, -330], AZ = -364.7, PIT = [470.5, -391, 501, -339], ST = [-369.2, -360.2], RK = [476, -384, 493, -345.4], F = Y - D; if (!K) return;
  var FC = ['#8a1f27', '#1d3c78', '#c39a34', '#1c5a3c', '#cbc7bc', '#a8521f', '#4d86b8']; FC.forEach(function (c, i) { L.style('rkFlag' + i, { kind: 0, tex: 'stucco', wall: c, rough: 0.8, grit: 0.2 }); });
  L.style('rkRed', { kind: 0, tex: 'stone', wall: '#7a4a40', rough: 0.4, jw: 1.6, jh: 0.9 });
  function rect(a) { return [a[0], a[1], a[2], a[1], a[2], a[3], a[0], a[3]]; }
  function cm(q) { return q.map(function (v, i) { return Math.round((v - B[i & 1]) * 100); }); }
  function cut(a, c) { return [a[0] + c, a[1], a[2] - c, a[1], a[2], a[1] + c, a[2], a[3] - c, a[2] - c, a[3], a[0] + c, a[3], a[0], a[3] - c, a[0], a[1] + c]; }
  // the six pairs of pool and bed down the middle of the gardens
  var BED = [], i; for (i = 0; i < 6; i++) BED.push(515 + i * 9);
  function pool(x) { return [x - 3.6, AZ - 2, x - 0.7, AZ + 2]; } function bed(x) { return [x - 0.4, AZ - 2, x + 3.6, AZ + 2]; }
  var G = [], ice = cut(RK, 3.4); G.push(['ice', F - Y + 0.035, ice]); BED.forEach(function (x) { G.push(['water', 0.36, rect(pool(x))], ['bed', 0.4, rect(bed(x))]); }); G.push(['water', F - Y + 0.5, rect([471.4, AZ - 5.6, 474.6, AZ + 5.6])]);
  // (what the City's ground loses to the pit: four triangles with these corners)
  var LOST = [449.9, -380.9, 472, -392, 501.1, -392.7, 506.7, -373.5, 506.9, -334.5, 469.9, -333.3];
  function flag(k, x, z, yaw, n) {   // three stripes or a plain field with a band, in colours of nobody's country in particular
    k.at(x, z, yaw); k.flagpole(0, Y, 0, 8.4); var c = 'rkFlag' + n * 5 % 7, d = 'rkFlag' + (n * 3 + 2) % 7, up = n % 2; if (c === d) d = 'rkFlag' + (n * 3 + 3) % 7;
    [[0.06, 0.95, 0, 0.16], [0.95, 2.0, 0.16, -0.08]].forEach(function (s, i) { (up ? [[0, 1.3, i ? d : c]] : [[0, 0.44, c], [0.44, 0.88, d], [0.88, 1.3, c]]).forEach(function (b) { var y = 6.9 - i * 0.12, a = [s[0], y + b[0], s[2]], e = [s[1], y + b[0] - 0.08, s[3]], f = [s[1], y + b[1] - 0.08, s[3]], g = [s[0], y + b[1], s[2]]; k.quad(a, e, f, g, b[2]); k.quad(e, a, g, f, b[2]); }); }); k.at();
  }
  // where the flags stand: all round, open to the gardens
  function flags(f) { var n = 0, z, x; for (z = -389.8; z < -339.5; z += 2.65) { f(468.7, z, -PI / 2, n++); if (z < ST[0] - 1 || z > ST[1] + 1) f(502.8, z, PI / 2, n++); } for (x = 471.8; x < 500.5; x += 2.8) { f(x, -392.6, PI, n++); f(x, -337.4, 0, n++); } }
  // the planters round the edge: [x0, z0, x1, z1]
  var EDGE = [[469.2, -392.2, 470.5, -337.8], [470.5, -392.2, 501, -391], [470.5, -339, 501, -337.8], [501, -392.2, 502.2, ST[0]], [501, ST[1], 502.2, -337.8]];
  K.add('rockPlaza', {
    box: B, near: 200, erase: [PIT], touch: true, cut: [[485.7, -340.4, 1.5], [485.3, -390.7, 1.5]], ground: G,
    J: { b: B, l: [], t: [], e: [], p: {}, n: [], r: [], s: [[5700, Math.round((ST[0] - B[1]) * 100), 5700, Math.round((ST[1] - B[1]) * 100), 380, -D * 100, 0, 12]],
      g: [['slab', 0, cm(LOST), cm(rect(PIT))], ['dark', -D * 100, cm(rect(PIT))], ['setts', 0.4, cm([454, -397, 462.6, -397, 462.6, -331.5, 454, -331.5])]] },
    things: function (S, p) {
      EDGE.forEach(function (e) { var w = e[2] - e[0], d = e[3] - e[1], n = Math.round(Math.max(w, d) / 0.62), i; for (i = 0; i < n; i++) S.add('box', w > d ? e[0] + (i + 0.5) * w / n : (e[0] + e[2]) / 2, Y + 0.72, w > d ? (e[1] + e[3]) / 2 : e[1] + (i + 0.5) * d / n, i * 2.1, 0.95, 0.85); });
      var C = [['bedRed', 'bedWhite'], ['bedYellow', 'bedRed'], ['bedPink', 'bedWhite']]; BED.forEach(function (x, j) { var q = bed(x), a, b; for (a = q[0] + 0.35; a < q[2]; a += 0.55) for (b = q[1] + 0.35; b < q[3]; b += 0.55) { var e = Math.min(a - q[0], q[2] - a, b - q[1], q[3] - b); S.add(e < 0.5 ? 'box' : C[j % 3][e < 1.15 ? 0 : 1], a, Y + 0.38, b, a * 7 + b, e < 0.5 ? 0.62 : 1.15, e < 0.5 ? 0.5 : 1.25); } S.add('pkhydrangea', x + 1.6, Y + 0.4, AZ, x, 1.5, 1.5); });
      [-1, 1].forEach(function (s) { for (var i = 0; i < 5; i++) { var x = 519.5 + i * 9, z = AZ + s * 3.1, w = s > 0 ? 0 : PI; S.add('parkbench', x, Y, z, w, 0.9); p.seats.push([x, Y, z, w]); K.solid(p, { x: x, z: z, hx: 1.02, hz: 0.27, y0: Y, y1: Y + 0.6, yaw: w, mat: 'wood' }); } });
    },
    build: [function (k) {   // the pit: walls of pale granite with the cafes' glass in the two ends, the boards round the ice
      var P = PIT, h = Y + 0.72; [[[P[0], P[1]], [P[2], P[1]], [0, 0, 1]], [[P[0], P[3]], [P[2], P[3]], [0, 0, -1]], [[P[0], P[1]], [P[0], P[3]], [1, 0, 0]], [[P[2], P[1]], [P[2], ST[0]], [-1, 0, 0]], [[P[2], ST[1]], [P[2], P[3]], [-1, 0, 0]]].forEach(function (w, i) { K.face(k, [[w[0][0], F - 0.1, w[0][1]], [w[1][0], F - 0.1, w[1][1]], [w[1][0], h, w[1][1]], [w[0][0], h, w[0][1]]], 'pkGranite', w[2]); if (i < 2) for (var x = P[0] + 1.5, z = w[0][1] + w[2][2] * 0.05; x + 3.6 < P[2]; x += 4) { K.face(k, [[x, F + 0.05, z], [x + 3.6, F + 0.05, z], [x + 3.6, F + 1.75, z], [x, F + 1.75, z]], 'pkGlass', w[2]); k.box(x - 0.2, z, 0.3, 0.2, F, F + 1.85, 'pkGold', { plain: true }); } });
      EDGE.forEach(function (e) { var x = (e[0] + e[2]) / 2, z = (e[1] + e[3]) / 2, w = e[2] - e[0], d = e[3] - e[1]; k.box(x, z, w, d, 0, h, 'pkGranite', { plain: true }); k.solid(x, z, w / 2, d / 2, F - 0.5, Y + 1.25); });
      // the flight down from the gardens has a wall on each side
      ST.forEach(function (z, i) { var s = i ? 1 : -1; k.box(499.1, z + s * 0.2, 3.8, 0.4, F - 0.1, Y + 0.72, 'pkGranite', { plain: true }); k.solid(499.1, z + s * 0.2, 1.9, 0.2, F - 0.5, Y + 0.9); k.lathe(497.6, z + s * 0.2, [[0.3, Y + 0.72], [0.34, Y + 0.95], [0.1, Y + 1.0], [0.1, Y + 2.6], [0.24, Y + 2.7], [0.24, Y + 3.2], [0, Y + 3.4]], 8, 'pkBronzeD'); });
      var q = ice, n = q.length / 2, i; for (i = 0; i < n; i++) {
        var j = (i + 1) % n, a = [q[i * 2], q[i * 2 + 1]], b = [q[j * 2], q[j * 2 + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), parts = i === 2 ? [[0, l * 0.42], [l * 0.52, l]] : [[0, l]];   // (one way in, by the steps)
        parts.forEach(function (t) { var m = (t[0] + t[1]) / 2 / l, u = t[1] - t[0], x = a[0] + (b[0] - a[0]) * m, z = a[1] + (b[1] - a[1]) * m; k.box(x, z, u + 0.1, 0.14, F, F + 1.0, 'pkWhite', { yaw: w, plain: true }); k.box(x, z, u + 0.14, 0.2, F + 1.0, F + 1.1, 'pkBronzeD', { yaw: w, plain: true }); k.solid(x, z, u / 2, 0.1, F - 0.2, F + 1.1, w); });
      }
    }, function (k) { flags(function (x, z, w, n) { if (n < 34) flag(k, x, z, w, n); }); }, function (k) { flags(function (x, z, w, n) { if (n >= 34) flag(k, x, z, w, n); }); },
    function (k, p) {   // the gold figure over its fountain, in front of a wall of red granite: a lamplighter of our own, striding, his light held up to the gardens
      k.box(471, AZ, 0.7, 15, F, Y + 2.3, 'rkRed', { plain: true }); k.solid(471, AZ, 0.4, 7.5, F - 0.4, Y + 2.3); k.box(473.1, AZ - 5.8, 3.6, 0.4, F, F + 0.62, 'rkRed', { plain: true }); k.box(473.1, AZ + 5.8, 3.6, 0.4, F, F + 0.62, 'rkRed', { plain: true }); k.box(474.8, AZ, 0.4, 12, F, F + 0.62, 'rkRed', { plain: true }); k.solid(473.1, AZ, 1.9, 6, F - 0.4, F + 0.7);
      k.flood = ['#ffe2a8', 1, 1, F, 9]; k.lathe(473, AZ, [[1.9, F + 0.3], [1.5, F + 0.9], [1.35, F + 1.5], [0.85, F + 2.2], [0.8, F + 2.5], [0, F + 2.55]], 9, 'rkRed', { flat: true });
      var y = F + 2.5, h = 4.3; K.man(k, 473, y, AZ, PI / 2, h, 'pkGold', { arm: [3, 2], cape: true }); [0, 1, 2].forEach(function (i) { var t = i * 0.5; k.tube([[472.5 - t, y + h * 0.72, AZ - 0.5], [471.6 - t * 0.3, y + h * 0.62, AZ - 1.4 - t], [471.5, y + h * 0.4 + t * 0.4, AZ - 2.4 - t]], [0.16, 0.2, 0.03], 6, 'pkGold'); });
      k.lathe(473.4, AZ + 0.95, [[0, y + h * 1.12], [0.28, y + h * 1.14], [0.4, y + h * 1.2], [0.3, y + h * 1.27], [0, y + h * 1.34]], 9, 'pkGlow'); k.flood = null;
      // kerbs round the pools and the beds, a bronze fish in each pool
      BED.forEach(function (x) { K.wall(k, [x - 3.6, AZ - 2, x + 3.6, AZ - 2, x + 3.6, AZ + 2, x - 3.6, AZ + 2], 0, Y + 0.5, 0.16, 'pkGranite', true, 0.04); k.box(x - 0.55, AZ, 0.3, 4, 0, Y + 0.5, 'pkGranite', { plain: true }); k.solid(x, AZ, 3.8, 2.2, 0, Y + 0.55); k.tube([[x - 1.2, Y + 0.4, AZ], [x - 1.7, Y + 1.0, AZ], [x - 2.3, Y + 1.15, AZ], [x - 2.8, Y + 0.95, AZ]], [0.05, 0.2, 0.27, 0.1], 8, 'pkBronze'); k.tube([[x - 1.2, Y + 0.45, AZ - 0.35], [x - 1.25, Y + 0.55, AZ], [x - 1.2, Y + 0.45, AZ + 0.35]], [0.02, 0.09, 0.02], 5, 'pkBronze'); });
      void p;
    }],
    here: function (p) {
      var J = []; BED.forEach(function (x) { J.push([x - 2.85, 1.12, AZ, 0.25, 0.7, -PI / 2, 0.02, 40, 0.6]); [-1, 1].forEach(function (s) { J.push([x - 2.2, 0.5, AZ + s * 1.6, 0.7, 1.1, s > 0 ? PI : 0, 0.02, 26, 0]); }); });
      for (var i = 0; i < 26; i++) J.push([471.5, Y + 2.0, AZ - 7 + i * 0.56, 0.03, 0.4, PI / 2, 0.04, 24, 3.2]); for (i = 0; i < 9; i++) J.push([474.3, F + 0.5, AZ - 4.8 + i * 1.2, 1.2, 1.4, -PI / 2, 0.03, 34, 0]); K.jets(p, J);
    }, gone: K.jetsOff
  });
})();
