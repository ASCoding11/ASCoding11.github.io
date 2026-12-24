/*
 * Peter Minuit Plaza, before the ferry (2010): crushed stone under young locusts, dark granite with bands of sandstone toward the terminal, and in the middle a small white
 * pavilion with four wings that lean out like petals: one side of each is a white shell, the other glass. A tall flagpole on a granite block, a stone with a plan of the first
 * town in bronze, white tables and chairs. Ground, trees, benches: tools/parks/parks.py. Its plan and height are the laser scan's; the name over the counter is only what it sells.
 * And the park house of Tompkins Square (1930s), in place of the City's plain one, which had shops in it.
 */
(function () {
  'use strict';
  var K = RP.Parks, Y = 0.15, CX = 959.2, CZ = 6553.3;
  if (RP.City && RP.City.cuts) { RP.City.cuts['pk-minuit'] = { k: '3_25', b: 9 }; RP.City.cuts['pk-tompkins'] = { k: '7_11', b: 13 }; }
  var styles = K.styles; K.styles = function () { styles(); var S = RP.Landmarks.style; S('pkFlag', { kind: 0, tex: 'pavers', wall: '#a18a70', rough: 0.85 }); S('pkBrickT', { kind: 0, tex: 'brick', wall: '#80594a', rough: 0.9 }); S('pkPurple', { kind: 0, tex: 'stucco', wall: '#8a3a9a', rough: 0.5, grit: 0 }); S('pkGraniteR', { kind: 0, tex: 'stone', wall: '#a48b78', rough: 0.75 }); S('pkCanvas', { kind: 0, tex: 'stucco', wall: '#6f7472', rough: 0.85, grit: 0.4 }); S('pkMarbleP', { kind: 0, tex: 'stucco', wall: '#c9b0a4', rough: 0.55, grit: 0.7 }); S('pkShell', { kind: 0, tex: 'stucco', wall: '#e9e9e6', rough: 0.4, grit: 0.25 }); S('pkPaneG', { kind: 0, tex: 'stucco', wall: '#5d7672', rough: 0.06, metal: 0.7, grit: 0.05 }); };

  // a smooth sheet: rows of points, its front away from the middle
  function sheet(k, G, s, m) {
    var L = RP.Landmarks, n = G[0].length, b = [], i, j;
    G.forEach(function (R, i) { b.push(k.n); R.forEach(function (p, j) { var a = G[Math.max(0, i - 1)][j], c = G[Math.min(G.length - 1, i + 1)][j], d = R[Math.max(0, j - 1)], e = R[Math.min(n - 1, j + 1)], q = function (u, v) { return [v[0] - u[0], v[1] - u[1], v[2] - u[2]]; }, N = L.norm(L.cross(q(a, c), q(d, e))); if (m < 0) N = [-N[0], -N[1], -N[2]]; k.v(p[0], p[1], p[2], N[0], N[1], N[2], j * 0.8, p[1], s, 1); }); });
    for (i = 0; i + 1 < G.length; i++) for (j = 0; j + 1 < n; j++) { var A = b[i] + j, B = b[i + 1] + j; if (m > 0) { k.t(A, B, B + 1); k.t(A, B + 1, A + 1); } else { k.t(A, B + 1, B); k.t(A, A + 1, B + 1); } }
  }
  // the wings' ends and the corners between them, metres from the middle (east, south), in turn
  var TIP = [[4.4, -6.5], [6.8, 5.7], [-5.0, 6.9], [-6.5, -5.1]], IN = [[3.2, -0.3], [0.8, 2.7], [-2.6, 0.5], [-0.8, -2.7]], H = 3.35;
  function pavilion(k) {
    var R = [], i;
    TIP.forEach(function (t, i) {
      var l = Math.hypot(t[0], t[1]), e = [t[0] / l, t[1] / l], c = [-e[1], e[0]], a = IN[(i + 3) % 4], b = IN[i], w = 0.75;   // (a: the corner before this wing, b: the one after)
      // out: how far toward the wing's end at height t of the wall; it leaves the ground at two fifths
      var out = function (h) { return 0.42 + 0.58 * (1 - Math.pow(1 - h, 2.2)); }, in_ = function (h) { return 0.8 + 0.2 * h; };
      var end = function (h, s) { var o = out(h); return [t[0] * o + c[0] * w * s * (1.5 - 0.5 * h), t[1] * o + c[1] * w * s * (1.5 - 0.5 * h)]; };
      var row = function (p, s, h) { var q = end(h, s), g = in_(h), r = []; for (var j = 0; j <= 4; j++) { var u = j / 4; r.push([CX + p[0] * g + (q[0] - p[0] * g) * u, Y + 0.02 + h * H, CZ + p[1] * g + (q[1] - p[1] * g) * u]); } return r; };
      var N = [0, 0.14, 0.3, 0.46, 0.62, 0.78, 0.9, 1], A = N.map(function (h) { return row(a, -1, h); }), B = N.map(function (h) { return row(b, 1, h); });
      sheet(k, A, 'pkShell', 1); sheet(k, B.slice(1, 7), 'pkPaneG', -1); sheet(k, B.slice(6), 'pkShell', -1); sheet(k, B.slice(0, 2), 'pkShell', -1);
      sheet(k, N.map(function (h) { return [0, 1, 2, 3, 4].map(function (j) { var p = end(h, -1), q = end(h, 1), u = j / 4, o = Math.sin(u * Math.PI) * 0.45; return [CX + p[0] + (q[0] - p[0]) * u + e[0] * o, Y + 0.02 + h * H, CZ + p[1] + (q[1] - p[1]) * u + e[1] * o]; }); }), 'pkShell', 1);
      var top = function (p) { return [CX + p[0], Y + 0.02 + H, CZ + p[1]]; }; R.push([top(a), top(end(1, -1)), [CX + t[0] + e[0] * 0.45, Y + 0.02 + H, CZ + t[1] + e[1] * 0.45], top(end(1, 1)), top(b)]);
      // the glass is held by thin bars, and the edge of its opening is white
      for (var j = 1; j < 4; j++) k.tube(B.slice(1, 7).map(function (r) { return r[j]; }), 0.03, 4, 'pkSteel'); k.tube(B.slice(0, 8).map(function (r) { return r[4]; }), 0.09, 5, 'pkShell');
      k.solid(CX + t[0] * 0.36, CZ + t[1] * 0.36, l * 0.36, 1.35, 0, Y + 1.6, Math.atan2(-t[1], t[0])); k.solid(CX + t[0] * 0.52, CZ + t[1] * 0.52, l * 0.52, 1.0, Y + 1.6, Y + H, Math.atan2(-t[1], t[0]));
    });
    R.forEach(function (q) { k.poly(q.concat([[CX, Y + 0.02 + H, CZ]]).reverse(), 'pkShell', { n: [0, 1, 0] }); });
    k.lathe(CX, CZ, [[0.5, Y + H], [0.5, Y + H + 0.12], [0, Y + H + 0.2]], 8, 'pkPaneG');
    // granite slabs under it, and the counter in the wing toward the ferry
    [0, 1, 2, 3].forEach(function (i) { var t = TIP[i]; k.box(CX + t[0] * 0.4, CZ + t[1] * 0.4, 6.2, 2.9, Y - 0.05, Y + 0.05, 'pkGranite', { yaw: Math.atan2(-t[1], t[0]), plain: true }); });
  }
  function rest(k) {
    // the bands of sandstone between the squares of granite
    var y = Y + 0.034, W = 2.7; [[W, 972.6, 6528, 973.4, 6538, 973.9, 6543, 975.4, 6550.7, 977.5, 6557.6, 980.3, 6565, 983.8, 6571.3, 988.1, 6577.5, 993, 6586, 996, 6596], [W, 966.5, 6541.8, 973.7, 6539.4, 978.2, 6536.4], [W, 969.8, 6551.8, 975.4, 6549.6, 980, 6546.6], [W, 973, 6559.2, 978, 6557.4, 983.6, 6553.8], [W, 977, 6567.8, 981, 6566, 987.6, 6562], [W, 978, 6581.5, 988, 6577.4, 997, 6573]].forEach(function (a, n) {
      var w = a[0] / 2, P = [], i; for (i = 1; i < a.length; i += 2) P.push([a[i], a[i + 1]]);
      var side = P.map(function (p, i) { var q = P[Math.max(0, i - 1)], r = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [-(r[1] - q[1]) / l * w, (r[0] - q[0]) / l * w]; });
      for (i = 0; i + 1 < P.length; i++) k.poly([[P[i][0] + side[i][0], y + n * 0.002, P[i][1] + side[i][1]], [P[i][0] - side[i][0], y + n * 0.002, P[i][1] - side[i][1]], [P[i + 1][0] - side[i + 1][0], y + n * 0.002, P[i + 1][1] - side[i + 1][1]], [P[i + 1][0] + side[i + 1][0], y + n * 0.002, P[i + 1][1] + side[i + 1][1]]].reverse(), 'pkFlag', { n: [0, 1, 0] });
    });
    // the flagpole's block, with a plate of bronze on each side
    var x = 957.3, z = 6544.4; k.lathe(x, z, [[1.75, Y], [1.75, Y + 0.07], [0, Y + 0.07]], 28, 'pkGraniteP'); k.box(x, z, 1.15, 1.15, Y + 0.05, Y + 2.35, 'pkPink', { yaw: 0.5, plain: true }); k.box(x, z, 1.27, 1.27, Y + 0.05, Y + 0.35, 'pkPink', { yaw: 0.5, plain: true }); k.at(x, z, 0.5); [0, 1, 2, 3].forEach(function (i) { var a = i * Math.PI / 2; k.at(x + Math.sin(0.5 + a) * 0.585, z + Math.cos(0.5 + a) * 0.585, 0.5 + a); k.box(0, 0, 0.82, 0.04, Y + 0.75, Y + 1.95, 'pkBronzeD', { plain: true }); }); k.at(); k.lathe(x, z, [[0.3, Y + 2.35], [0.26, Y + 2.5], [0.17, Y + 2.62], [0.16, Y + 2.9], [0, Y + 2.9]], 12, 'pkIron'); k.solid(x, z, 0.6, 0.6, 0, Y + 2.4, 0.5);
    // the stone with the plan of the town of 1660
    x = 940.5; z = 6549.6; k.box(x, z, 2.5, 1.9, 0, Y + 0.78, 'pkPink', { yaw: 0.55, plain: true }); k.box(x, z, 2.2, 1.6, Y + 0.78, Y + 0.82, 'pkBronzeD', { yaw: 0.55, plain: true }); k.solid(x, z, 1.25, 0.95, 0, Y + 0.82, 0.55); k.at(x, z, 0.55); for (var i = 0; i < 34; i++) { var h = function (n) { var v = Math.sin((i + 1) * n) * 43758.5; return v - Math.floor(v); }, u = -0.85 + h(12.9) * 1.5, v = -0.55 + h(78.2) * 1.0; if (Math.abs(u - 0.75) < 0.08 || Math.abs(v) < 0.05) continue; k.box(u, v, 0.05 + h(3.3) * 0.05, 0.04, Y + 0.82, Y + 0.85 + h(5.1) * 0.02, 'pkBronzeD', { plain: true }); } k.box(0.8, 0, 0.03, 1.4, Y + 0.82, Y + 0.86, 'pkBronzeD', { plain: true }); k.at();
    // white tables, four chairs each, on the crushed stone
    [[949.6, 6549.2], [951.4, 6552.4], [947.4, 6552.6], [950.2, 6556], [964.6, 6561.6], [961.4, 6563.2], [957.4, 6562.6], [966.2, 6550.6], [965.4, 6554]].forEach(function (q, n) { var w = n * 0.9; k.at(q[0], q[1], w); k.box(0, 0, 0.8, 0.8, Y + 0.7, Y + 0.735, 'pkShell', { plain: true, under: true }); k.lathe(0, 0, [[0.28, Y], [0.28, Y + 0.03], [0.04, Y + 0.05], [0.04, Y + 0.7]], 8, 'pkShell'); k.solid(q[0], q[1], 0.4, 0.4, 0, Y + 0.74, w);
      for (var i = 0; i < 4; i++) { var a = w + i * Math.PI / 2 + 0.12; k.at(q[0] + Math.sin(a) * 0.78, q[1] + Math.cos(a) * 0.78, a); k.box(0, 0, 0.44, 0.42, Y + 0.43, Y + 0.46, 'pkShell', { plain: true, under: true }); k.box(0, 0.2, 0.44, 0.03, Y + 0.46, Y + 0.8, 'pkShell', { plain: true }); [-1, 1].forEach(function (e) { [-1, 1].forEach(function (f) { k.box(e * 0.19, f * 0.18, 0.03, 0.03, Y, Y + 0.43, 'pkShell', { plain: true }); }); }); } }); k.at();
  }
  K.add('minuit', { near: 260, bench: 'bench', build: [pavilion, rest] });
  if (RP.Flora && RP.Flora.no) { var no = RP.Flora.no; RP.Flora.no = function (x, z) { return x > 926 && x < 1001 && z > 6530 && z < 6600 && Math.hypot(x - CX, z - CZ) < 9 || no(x, z); }; }

  // ---- Hudson Yards, 34th and 35th Street: two eggs of glass and steel over the way down to the 7 (things.js, egg), in place of the plain ones the list of stations gives
  var EGG = [['pkegg0', -974.2, 917.3, 14, 9.1, [-976.4, 914.55]], ['pkegg1', -964.4, 810.2, 14.4, 7.4, [-968.75, 808.1]]], U = RP.Subway;
  if (U && U.tile) { var tile = U.tile; U.tile = function (t) { tile(t); var A = t.props[7], B = [], i; if (!A || !A.length) return; for (i = 0; i < A.length; i += 6) if (!EGG.some(function (e) { return Math.hypot(A[i] - e[5][0], A[i + 2] - e[5][1]) < 4; })) B.push.apply(B, A.slice(i, i + 6)); if (B.length < A.length) t.props[7] = new Float32Array(B); }; }
  function eggs(ns) { return function (S, p) { ns.forEach(function (n) { var e = EGG[n], x = e[1], z = e[2], d = e[3], q = function (a, u, l, w, h) { K.solid(p, { x: x - a, z: z + u, hx: l, hz: w, y0: 0, y1: Y + h, yaw: 0, mat: 'stone' }); };   // (a: how far in from its mouth, which looks east)
    S.add(e[0], x, Y + 0.016, z, -Math.PI / 2); q(5.3, 3.1, 3.6, 0.25, 2.2); q(5.3, -3.1, 3.6, 0.25, 2.2); q(8.9, 0, 0.25, 3.35, 2.2); q(5.8, 0, 3.1, 2.9, 1.0);
    [0.36, 0.56, 0.78].forEach(function (f) { [-1, 1].forEach(function (s) { q(d / 2 - d / 2 * Math.cos(f * Math.PI) + 0.2, s * e[4] * Math.sin(f * Math.PI) * 0.88, 0.14, 0.14, 2.4); }); });
for (var i = 0; i < 7; i++) q(-2.6 + Math.abs(i - 3) * 0.35, (i - 3) * 1.9, 0.13, 0.13, 1.1);
  }); }; }
  function inEgg(x, z) { return EGG.some(function (e) { var a = (e[1] - x - e[3] / 2) / (e[3] / 2 + 1), b = (z - e[2]) / (e[4] + 0.8); return a * a + b * b < 1 || x > e[1] - 4 && x < e[1] + 4 && Math.abs(z - e[2]) < 5; }); }
  // (the board over the way in: white on black, the line's purple disc)
  K.add('abzug', { near: 260, things: eggs([0, 1]), noTree: inEgg, build: [function (k) { EGG.forEach(function (e) { k.at(e[1] - 1.9, e[2], Math.PI / 2, Y); k.letters('34 STREET-HUDSON YARDS', 0.35, 2.86, 0.02, 0.2, 'pkGlow', { r: 0.4 }); k.poly([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { var a = i / 12 * Math.PI * 2; return [-2.72 + Math.cos(a) * 0.17, 2.96 + Math.sin(a) * 0.17, 0.02]; }), 'pkPurple', { n: [0, 0, 1] }); k.letters('7', -2.72, 2.87, 0.04, 0.2, 'pkShell', { r: 0.4 }); }); k.at(); }] });
  // the washroom of Chelsea Park, the coffee house on Hammarskjold Plaza
  function add(id, f) { var o = K.own[id] || (K.own[id] = {}), b = o.build; o.build = (typeof b === 'function' ? [b] : b || []).concat([f]); }

  // ---- the park house of Tompkins Square: two low wings of brick with stone copings, a hall open to both sides between them, yards behind walls
  function house(k) {
    var br = 'pkBrickT', st = 'pkGraniteP', box = function (x0, z0, x1, z1, y0, y1, s, o) { k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y0, y1, s, Object.assign({ plain: true }, o)); };
    function door(x, z, yaw, w, h, s) { k.at(x, z, yaw); k.box(0, 0.02, w + 0.3, 0.1, Y, Y + h + 0.18, st, { plain: true }); k.box(0, 0.06, w, 0.1, Y, Y + h, s || 'pkGreen', { plain: true }); k.at(); }
    function win(x, z, yaw, w, y0, y1) { k.at(x, z, yaw); k.box(0, 0.02, w + 0.2, 0.1, y0 - 0.12, y0, st, { plain: true, under: true }); k.box(0, 0.02, w, 0.06, y0, y1, 'pkPane', { plain: true }); for (var i = 0; i <= 3; i++) k.box(-w / 2 + i * w / 3, 0.05, 0.05, 0.06, y0, y1, 'pkGreen', { plain: true }); k.box(0, 0.05, w, 0.06, (y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03, 'pkGreen', { plain: true }); k.at(); }
    [[1958.6, 1966.6], [1992.7, 2000.7]].forEach(function (w, i) { box(w[0], 2842.6, w[1], 2851.4, 0, 4.5, br, { top: 'gravel' }); box(w[0] - 0.12, 2842.48, w[1] + 0.12, 2851.52, 4.5, 4.8, st, { top: 'gravel', under: true }); box(w[0] - 0.06, 2842.54, w[1] + 0.06, 2851.46, 0, 0.75, st); k.solid((w[0] + w[1]) / 2, 2847, 4, 4.4, 0, 4.8); var m = (w[0] + w[1]) / 2; door(m, 2851.42, 0, 1.1, 2.3); [-2.5, 2.5].forEach(function (d) { win(m + d, 2851.42, 0, 1.5, 2.1, 3.5); win(m + d, 2842.58, Math.PI, 1.5, 2.1, 3.5); }); });
    // rooms on both sides of the hall
    [[1966.6, 1972.2], [1986.6, 1992.7]].forEach(function (w) { box(w[0], 2844.4, w[1], 2852.2, 0, 3.7, br, { top: 'gravel' }); k.solid((w[0] + w[1]) / 2, 2848.3, (w[1] - w[0]) / 2, 3.9, 0, 4); win((w[0] + w[1]) / 2, 2852.22, 0, 2.2, 1.5, 3.0); win((w[0] + w[1]) / 2, 2844.38, Math.PI, 2.2, 1.5, 3.0); });
    // the hall: six piers each side, a flat roof, a bench along its ends
    box(1966.4, 2844.1, 1992.9, 2852.5, 3.7, 4.1, st, { top: 'gravel', under: true }); [2844.6, 2852.0].forEach(function (z) { for (var i = 0; i < 6; i++) { var x = 1972.6 + i * 2.72; box(x - 0.28, z - 0.28, x + 0.28, z + 0.28, 0, 3.7, br); box(x - 0.33, z - 0.33, x + 0.33, z + 0.33, 0, 0.6, st); k.solid(x, z, 0.3, 0.3, 0, 3.7); } });
    // the yards at both ends
    [[1952, 1958.6, 1], [2000.7, 2007.3, -1]].forEach(function (w) { var o = w[2] > 0 ? w[0] : w[1]; [[w[0], 2843, w[1], 2843.3], [w[0], 2850.7, w[1], 2851], [o - 0.15, 2843, o + 0.15, 2851]].forEach(function (q) { box(q[0], q[1], q[2], q[3], 0, 2.6, br); box(q[0] - 0.05, q[1] - 0.05, q[2] + 0.05, q[3] + 0.05, 2.6, 2.72, st); k.solid((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, (q[2] - q[0]) / 2, (q[3] - q[1]) / 2, 0, 2.7); }); door((w[0] + w[1]) / 2, 2851.02, 0, 1.6, 2.2, 'pkIron'); });
  }
  add('tompkins', house);
  add('chelsea', function (k) { k.box(-694.3, 1402.6, 6.6, 3.0, 0, 3.1, 'pkBrickD', { plain: true }); k.box(-694.3, 1402.6, 7.2, 3.6, 3.1, 3.3, 'pkConc', { plain: true, under: true }); k.box(-694.3, 1402.6, 6.75, 3.15, 0, 0.6, 'pkGraniteP', { plain: true }); [-1.9, 1.9].forEach(function (d) { k.box(-694.3 + d, 1404.12, 1.0, 0.08, Y, Y + 2.15, 'pkGreen', { plain: true }); }); k.box(-694.3, 1404.12, 1.6, 0.06, 2.0, 2.7, 'pkPane', { plain: true }); k.solid(-694.3, 1402.6, 3.4, 1.6, 0, 3.3); });
  add('dag', function (k) { K.shed(k, 1599.6, -145.6, 0, 6.6, 4.4, 3.2, Y, { wall: 'pkGreen', roof: 'hip', top: 'pkCopper', counter: true }); });
})();
