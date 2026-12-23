/*
 * Places Downtown that open photos of 2024 and 2025 showed to be bare in the game (who took them: credits/downtown.md; looked at only): the square
 * in front of the school at Chambers and West Street, with its fields of light and dark slabs, planters and a long row of the bicycle share, and the
 * painted wall round the ball court across the street. All paintings here are our own. V.mural also paints the sheds on the Trade Center's empty
 * lot (fidi.js, wtc2low).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, K = RP.Parks, PI = Math.PI, TAU = PI * 2;
  // the painters' tin: smooth (on a wall) and ribbed (on steel boxes)
  var TIN = ['#2f6f9f', '#c9502f', '#d9a93a', '#2f8a80', '#c96f86', '#3b2f5a', '#d9d2bf', '#23262b'], N = TIN.length;
  TIN.forEach(function (c, i) { S('muS' + i, { kind: 0, tex: 'stucco', wall: c, rough: 0.7, grit: 0.4 }); S('muR' + i, { wall: c }, 'dPaintA'); });

  // a painting on the front of the frame k is at: from x0 to x1, y0 to y1, z metres out. set 'muS' or 'muR'
  V.mural = function (k, x0, x1, y0, y1, z, set, r) {
    var n = Math.max(1, Math.round((x1 - x0) / (3.2 + r() * 1.6) / Math.max(1, (y1 - y0) / 4.5))), w = (x1 - x0) / n, last = -1, i;
    function p(P, c, d) { k.poly(P.map(function (q) { return [q[0], q[1], z + d * 0.015]; }), set + c, { n: [0, 0, 1] }); }
    function round(cx, cy, rx, ry, a0, a1, m, c, d) { var P = [[cx, cy]], j; for (j = 0; j <= m; j++) { var a = a0 + (a1 - a0) * j / m; P.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } if (a1 - a0 > 6.2) P.shift(), P.pop(); p(P, c, d); }
    for (i = 0; i < n; i++) (function () {
      var a = x0 + i * w, b = a + w, h = y1 - y0, m = (a + b) / 2, c = Math.floor(r() * N); if (c === last) c = (c + 3) % N; last = c;
      var d = (c + 1 + Math.floor(r() * 3)) % N, e = (c + 4 + Math.floor(r() * 3)) % N, what = Math.floor(r() * 7), j, q, R = Math.min(w, h) / 2; p([[a, y0], [b, y0], [b, y1], [a, y1]], c, 0);
      if (what === 0) for (j = 0; j < 4; j++) { q = w / 4; p([[a + j * q, y0], [a + (j + 0.5) * q, y0], [Math.min(b, a + (j + 1) * q), y1], [Math.min(b, a + (j + 0.5) * q), y1]], j % 2 ? d : e, 1); }                    // slanting bars
      else if (what === 1) [1, 0.72, 0.46, 0.22].forEach(function (f, j) { round(m, y0, w / 2 * f, Math.min(h, w * 0.62) * f, 0, PI, 12, j % 2 ? c : j ? e : d, j + 1); });                                                // a sun coming up
      else if (what === 2) for (j = 0; j < 3; j++) { q = [y0 + h * j / 3, y0 + h * (j + 1) / 3]; p([[a, q[0]], [m, q[0]], [a, q[1]]], d, 1); p([[m, q[0]], [b, q[0]], [m, q[1]]], e, 1); }                                 // triangles
      else if (what === 3) { for (j = 0; j < 8; j++) { q = j * TAU / 8; round(m + Math.cos(q) * R * 0.62, y0 + h / 2 + Math.sin(q) * R * 0.62, R * 0.3, R * 0.3, 0, TAU, 8, j % 2 ? d : e, 1); } round(m, y0 + h / 2, R * 0.36, R * 0.36, 0, TAU, 10, 2, 2); }   // a flower
      else if (what === 4) for (j = 0; j < 3; j++) for (q = 0; q < 6; q++) { var f = function (u) { return y0 + h * (0.72 - j * 0.24) + Math.sin(u * TAU / 6 * 1.0 + j * 1.3) * h * 0.09; }; p([[a + w * q / 6, y0], [a + w * (q + 1) / 6, y0], [a + w * (q + 1) / 6, f(q + 1)], [a + w * q / 6, f(q)]], [d, e, (d + 2) % N][j], j + 1); }   // the harbor
      else if (what === 5) for (j = 0; j < 9; j++) round(a + w * (j % 3 + 0.5) / 3, y0 + h * (Math.floor(j / 3) + 0.5) / 3, R * 0.23, R * 0.23, 0, TAU, 8, j % 2 ? d : e, 1);                                              // dots
      else { p([[a, y0 + h * 0.5], [m, y0 + h * 0.12], [b, y0 + h * 0.5], [m, y0 + h * 0.88]], d, 1); round(m, y0 + h / 2, R * 0.42, R * 0.42, 0, TAU, 12, 6, 2); round(m, y0 + h / 2, R * 0.2, R * 0.2, 0, TAU, 10, 7, 3); }   // an eye
    })();
  };

  // ------------------------------------------------------------------ the school's square: u metres uptown from Chambers Street, v to the east, 0 at its edge towards West Street
  var A = [136.5, 5057], U = [-0.33, -0.944]; function at(u, v) { return [A[0] + U[0] * u - U[1] * v, A[1] + U[1] * u + U[0] * v]; }
  var G = [];
  // fields of slabs: rows across, their seams swinging from side to side, light and dark by turns
  (function () {
    var i, j, D = 4.4, M = [-19, -14.2, -9.6, -5, -0.2]; function v(j, u) { return M[j] + (j && j < 4 ? Math.sin(u * 0.075 + j * 0.9) * 1.7 : 0); }
    for (i = 0; i < 15; i++) for (j = 0; j < 4; j++) { var a = 4 + i * D, b = a + D, q = []; [[a, j], [a, j + 1], [b, j + 1], [b, j]].forEach(function (c) { q.push.apply(q, at(c[0], v(c[1], c[0]))); }); G.push([(i + j) % 2 ? 'pale' : 'blue', 0.012, q, true]); }
    [[0.2, 'brick'], [2.1, 'pale']].forEach(function (s) { G.push([s[1], 0.012, [].concat(at(s[0], -19), at(s[0], -0.2), at(s[0] + 1.9, -0.2), at(s[0] + 1.9, -19)), true]); });
  })();
  if (K) K.add('hud14', {
    ground: G,
    things: function (S, p) {
      var i, q, y, e = Math.atan2(-U[1], U[0]), hue = [0.0, 0.16, 0.30];   // e: looking east, away from the square
      function put(m, q, w, sol) { y = p.y(q[0], q[1]); S.add(m, q[0], y, q[1], w, 1); if (sol) K.solid(p, { x: q[0], z: q[1], hx: sol[0], hz: sol[1], y0: y, y1: y + sol[2], yaw: w, mat: sol[3] }); }
      // the bicycle share: forty docks in one row, most of them full
      put('dockpost', at(8, -1.5), e, [0.4, 0.25, 2, 'metal']);
      for (i = 0; i < 40; i++) { q = at(9.2 + i * 0.8, -1.5); put('dock', q, e); if (i % 7 !== 4 && i % 11 !== 9) { y = p.y(q[0], q[1]); S.add('bike', q[0] - Math.sin(e) * 0.72, y, q[1] - Math.cos(e) * 0.72, e, 1, 1, RP.Pool.tint(hue[0], hue[1], hue[2]), 2000, e); } }
      q = at(9.2 + 19.5 * 0.8, -1.9); K.solid(p, { x: q[0], z: q[1], hx: 16, hz: 0.75, y0: 0, y1: 1.1, yaw: e, mat: 'metal' });
      // low planters with small trees along the school
      for (i = 0; i < 6; i++) { q = at(14 + i * 8.5, -17.2); RP.Flora.addTree(S, 'cherry', q[0], 0.6, q[1], i * 1.7, 4.6 + (i % 3) * 0.6, 1, ''); K.solid(p, { x: q[0], z: q[1], hx: 0.09, hz: 0.09, y0: 0, y1: 3, mat: 'wood' }); for (var j = -1; j < 2; j++) { var o = at(14 + i * 8.5 + j * 1.1, -17.2); S.add('tuft', o[0], 0.68, o[1], i + j, 0.9); } }
    },
    build: [function (k) { for (var i = 0; i < 6; i++) { var q = at(14 + i * 8.5, -17.2); k.at(q[0], q[1], Math.atan2(-U[1], U[0])); k.box(0, 0, 4.6, 1.9, 0, 0.62, 'pkPink', { plain: true }); k.box(0, 0, 4.1, 1.4, 0.62, 0.66, 'muSoil', { plain: true }); k.solid2(0, 0, 2.3, 0.95, 0, 0.62); } k.at(); }]
  });
  S('pkGranDk', { kind: 0, tex: 'stone', wall: '#5f5a53', rough: 0.55, jw: 1.5, jh: 0 }); S('muSoil', { kind: 0, tex: 'dirt', wall: '#4a4233', rough: 0.95 });

  // ------------------------------------------------------------------ Wall Street at Broad Street, and Broad Street down to Exchange Place: Belgian block from curb to curb (it runs under the sidewalk's edge)
  if (K) K.add('broadWall', { box: [844, 5942, 904, 6058], near: 60, J: { b: [844, 5942, 904, 6058], l: [], t: [], e: [], p: {}, n: [], r: [], s: [], g: [] }, build: [],
    ground: [[846, 5948.5, 874.5, 5952.5, 874.5, 5964, 846, 5956], [874.5, 5952.5, 901, 5959, 901, 5968.5, 889.5, 5969.5, 873.5, 5966.5], [873.5, 5966.5, 889.5, 5969.5, 896.2, 6054, 880, 6054]].map(function (q) { return ['setts', -0.137, q, true]; }) });

  // ------------------------------------------------------------------ the ball court on the other side of West Street: a painted wall under its fence
  L.add('courtMural', { x: 233, z: 5064, near: 110, local: true, shell: function (k) {
    [[[207.4, 5063.2], [225.6, 5063.8]], [[229.2, 5063.95], [237.2, 5064.25]], [[237.2, 5064.25], [257.6, 5065.25]]].forEach(function (s) { var l = V.front(k, s[0], s[1]); k.box(l / 2, -0.25, l, 0.5, 0, 0.98, 'muS0', { plain: true }); k.solid2(l / 2, -0.25, l / 2, 0.25, 0, 0.98); }); k.at();
  }, detail: function (k) {
    [[[207.4, 5063.2], [225.6, 5063.8], 3], [[229.2, 5063.95], [237.2, 5064.25], 8], [[237.2, 5064.25], [257.6, 5065.25], 5]].forEach(function (s) { var l = V.front(k, s[0], s[1]); V.mural(k, 0, l, 0.03, 0.94, 0.02, 'muS', RP.M.rng(s[2])); V.slab(k, 0, l, 0.94, 1.02, 0.05, 'muS6'); }); k.at();
  } });
  // ------------------------------------------------------------------ Stone Street: painted pub fronts with their names, signs that hang out over the tables, lamps, boxes of flowers, strings of lights from house to house
  (function () {
    var S = L.style, D = L.D, V = RP.Villages, PU = { plain: true, under: true }, A = [1037, 6250.1], B = [1062.2, 6184.7], HO = 'stone4 stone2 stone1 stone3 stone8 stone6 stone5 stone7 stone10 stone9'.split(' '), COL = ['#1f3b2c', '#5c1f1f', '#1d2c45', '#2b2926', '#6a4a22'], NAME = ['THE SLOOP', 'HANOVER TAP', 'OYSTER CELLAR', 'THE LONG TABLE', 'MILL LANE PIZZA', 'COOPERS HALL', 'DUTCH OVEN', 'THE BREWERS KNOT', 'STONE AND OAK', 'THE LAMPLIGHTER'];
    if (!D || !D.stone1) return; COL.forEach(function (c, i) { S('ssP' + i, { kind: 0, tex: 'stucco', wall: c, rough: 0.45 }); }); S('ssAu', { kind: 0, tex: 'stucco', wall: '#c9a14e', rough: 0.35, metal: 0.4 }); S('ssFe', { kind: 0, tex: 'stucco', wall: '#1f2020', rough: 0.5 }); S('ssLt', { kind: 4, tex: 'stucco', wall: '#f3e2bc', sp: '#ffd48a', glow: 1 }); S('ssGr', { kind: 0, tex: 'meadow', wall: '#4c6a35' }); S('ssRd', { kind: 0, tex: 'stucco', wall: '#b23a35', rough: 0.8 });
    var F = HO.map(function (id) { var P = L.wound(D[id].l[0][2]), c = D[id].c, ux = B[0] - A[0], uz = B[1] - A[1], t = ((c[0] - A[0]) * ux + (c[1] - A[1]) * uz) / (ux * ux + uz * uz), n = P.length / 2, best = null, i; t = Math.max(0, Math.min(1, t)); var lx = A[0] + ux * t, lz = A[1] + uz * t;
      for (i = 0; i < n; i++) { var j = (i + 1) % n, l = Math.hypot(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]), d = Math.hypot((P[i * 2] + P[j * 2]) / 2 - lx, (P[i * 2 + 1] + P[j * 2 + 1]) / 2 - lz); if (l > 4 && (!best || d < best.d)) best = { d: d, i: i }; } return V.side(P, best.i); });
    L.add('stoneSigns', { x: 1050, z: 6217, near: 110, local: true, cut: [], shell: function () {}, detail: [function (k) {
      F.forEach(function (e, i) {
        var n = V.front(k, e[0], e[1]), st = 'ssP' + i % 5, m = n / 2, x = i % 2 ? n - 0.9 : 0.9, j; V.slab(k, 0.25, n - 0.25, 3.45, 4.1, 0.24, st, { under: true }); V.slab(k, 0.15, n - 0.15, 4.1, 4.2, 0.34, 'ssAu', { under: true }); k.letters(NAME[i], m, 3.57, 0.26, Math.min(0.4, (n - 0.9) / NAME[i].length * 1.25), 'ssAu');
        V.slab(k, 0.25, n - 0.25, 0, 0.7, 0.1, st); k.box(x, 0.75, 0.05, 1.3, 5.45, 5.5, 'ssFe', PU); k.box(x, 0.8, 0.07, 0.85, 4.5, 5.35, st, PU); k.lathe(x, 0.8, [[0, 4.72], [0.2, 4.78], [0.2, 5.08], [0, 5.14]], 8, 'ssAu', { sq: 1 });
        [0.28, 0.72].forEach(function (u) { var q = n * u; k.box(q, 0.3, 0.05, 0.4, 3.28, 3.33, 'ssFe', PU); k.box(q, 0.48, 0.2, 0.2, 2.85, 3.22, 'ssLt', PU); k.box(q, 0.48, 0.26, 0.26, 3.22, 3.28, 'ssFe', PU); k.box(q, 0.26, 1.5, 0.34, 4.2, 4.42, 'ssFe', PU); k.box(q, 0.28, 1.4, 0.36, 4.42, 4.6, 'ssGr', PU); for (j = 0; j < 5; j++) k.box(q - 0.56 + j * 0.28, 0.4 + (j % 2) * 0.06, 0.11, 0.11, 4.56, 4.68, 'ssRd', PU); });
      }); k.at();
    }, function (k) {   // the lights: from a house on one side to the two across from it
      function mid(i) { var e = F[i]; return [(e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2]; } var W = [0, 1, 2, 3].map(mid), E = [4, 5, 6, 7, 8, 9].map(mid);
      W.forEach(function (a) { E.slice().sort(function (p, q) { return Math.hypot(p[0] - a[0], p[1] - a[1]) - Math.hypot(q[0] - a[0], q[1] - a[1]); }).slice(0, 2).forEach(function (b) {
        var l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.9), P = [], i; for (i = 0; i <= 8; i++) { var u = i / 8; P.push([a[0] + (b[0] - a[0]) * u, 5.9 - 2.4 * u * (1 - u), a[1] + (b[1] - a[1]) * u]); } k.tube(P, 0.015, 3, 'ssFe');
        for (i = 1; i < n; i++) { var v = i / n; k.box(a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, 0.09, 0.09, 5.74 - 2.4 * v * (1 - v), 5.87 - 2.4 * v * (1 - v), 'ssLt', PU); } }); });
    }] });
  })();
})();
