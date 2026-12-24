/*
 * The cruise terminal's side of the Hudson greenway, West 46th to 54th Street (RP.Sets 'terminal'): the long blue wall with a wave in relief and a gray grid on top, the raised roadway to the
 * piers' upper doors behind it (you can drive up one end and down the other) with cars parked under it, and along the bicycle path the strip of granite blocks, a black pipe railing, hedges
 * in stone-faced beds and steel bollards where cars cross. By eye from photos of May 2024 (credits/yards.md). The park's own low fence gives way to it (noLine, js/city/parks.js).
 * All of it is written in the city's own metres: X(x), Z(z) turn them into the set's.
 */
(function () {
  'use strict';
  var Y = RP.Yard, S = RP.Shape, mk = Y.make, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, OX = -1335, OZ = -390, X = function (x) { return x - OX; }, Z = function (z) { return z - OZ; };
  var BLUE = Y.rgb('#93a2af'), PALE = Y.rgb('#b0c2d0'), GRAY = Y.rgb('#a4abb3'), IRON = Y.rgb('#191c22'), STEEL = [0.36, 0.35, 0.33], YEL = Y.rgb('#e0a21c'), TAN = Y.rgb('#a89c86'), GRAN = Y.rgb('#a39790'), H = 1.12, UP = 6.8, MX = -1338.75, HW = 2.75, PATH = -1329.75;
  // ---- the wall: 4 m along z, its face to +x; one whole wave, ribbed below the line
  function wave(z) { return 0.5 + 0.27 * Math.sin((z / 4) * 2 * PI); }
  function wall(d) { return function (g) {
    S.box(g, 0, H / 2, 0, 0.14, H / 2, 2, BLUE, 'stone', mk.scan('concrete'), 0.4, { skip: 'btfk' }); box(g, 0, H + 0.04, 0, 0.36, 0.09, 4, sc(BLUE, 1.12), 'stone'); var n = d === 2 ? 8 : 25, i, a, b, w = 4 / n;
    for (i = 0; i < n; i++) { a = -2 + i * w; if (d) S.panel(g, [0.146, 0.04, a + w], [0.146, 0.04, a], [0.146, wave(a), a], [0.146, wave(a + w), a + w], sc(PALE, 0.92), 'stone'); else { b = a + w / 2; S.panel(g, [0.146, 0.04, a + w], [0.185, 0.04, b], [0.185, wave(b), b], [0.146, wave(a + w), a + w], PALE, 'stone'); S.panel(g, [0.185, 0.04, b], [0.146, 0.04, a], [0.146, wave(a), a], [0.185, wave(b), b], PALE, 'stone'); } }
    [-1, 1].forEach(function (s) { box(g, -0.02, H + 0.9, s, 0.07, 1.72, 0.11, GRAY, 'paint'); }); if (d < 2) { box(g, -0.02, H + 1.74, 0, 0.06, 0.05, 4, GRAY, 'paint'); box(g, -0.02, H + 0.14, 0, 0.06, 0.05, 4, GRAY, 'paint'); }
    if (!d) box(g, 0.01, H / 2, 1.99, 0.31, H, 0.02, sc(BLUE, 0.35), 'dull');   // (the joint)
  }; }
  mk.def('wavewall', [wall(0), wall(1), wall(2)], [26, 80, 420], { rad: 2.5, cy: 1.4, cast: 1 });
  // a gate of the same grid, slid open: 6 m along z
  mk.def('gridgate', [function (g) { [0.12, 1.45, 2.78].forEach(function (y) { box(g, 0, y, 0, 0.07, 0.08, 6, GRAY, 'paint'); }); [-2.96, -1, 1, 2.96].forEach(function (z) { box(g, 0, 1.45, z, 0.07, 2.74, 0.09, GRAY, 'paint'); }); [-2.4, 2.4].forEach(function (z) { bar(g, [-0.05, 0.07, z], [0.05, 0.07, z], 0.07, 8, IRON, 'dull'); }); }], [220], { rad: 3.2, cy: 1.4, cast: 0 });
  // ---- the pipe railing: 2.2 m along z, three bars
  mk.def('piperail', [6, 3].map(function (n) { return function (g) { bar(g, [0, 0, -1.1], [0, 1.09, -1.1], 0.037, n, IRON, 'paint'); [0.4, 0.76, 1.1].forEach(function (y, i) { bar(g, [0, y, -1.1], [0, y, 1.1], i === 2 ? 0.037 : 0.024, n, IRON, 'paint'); }); }; }), [35, 170], { rad: 1.3, cy: 0.6, cast: 1 });
  // ---- a low wall of reddish granite round the beds: 4 m along z
  mk.def('bedwall', [function (g) { S.box(g, 0, 0.2, 0, 0.13, 0.2, 2, GRAN, 'stone', mk.scan('ashlar'), 0.5, { skip: 'btfk' }); S.box(g, 0, 0.44, 0, 0.18, 0.045, 1.99, sc(GRAN, 1.14), 'stone', mk.scan('concrete'), 0.4, { skip: 'b' }); }], [260], { rad: 2.1, cy: 0.25, cast: 0 });
  mk.def('steelpost', [12, 7].map(function (n) { return function (g) { S.lathe(g, 0, 0, [[0.15, 0], [0.15, 0.86], [0.152, 0.861], [0.152, 0.93], [0.15, 0.931], [0.15, 1.0], [0.13, 1.03], [0, 1.035]], n, STEEL, 'galv', null, 1, { c: [STEEL, STEEL, YEL, YEL, STEEL, STEEL, STEEL] }); }; }), [30, 150], { rad: 0.6, cy: 0.5 }, { hx: 0.15, hz: 0.15, h: 1.03 });
  mk.def('ironpost', [12, 7].map(function (n) { return function (g) { S.lathe(g, 0, 0, [[0.24, 0], [0.24, 0.07], [0.19, 0.13], [0.15, 0.17], [0.135, 0.62], [0.17, 0.66], [0.17, 0.71], [0.12, 0.76], [0.16, 0.83], [0.15, 0.92], [0.06, 0.99], [0, 1.0]], n, IRON, 'paint'); }; }), [30, 150], { rad: 0.6, cy: 0.5 }, { hx: 0.17, hz: 0.17, h: 0.98 });
  mk.def('decklamp', [7, 4].map(function (n) { return function (g) { bar(g, [0, 0, 0], [0, 7.4, 0], [0.09, 0.055], n, GRAY, 'galv'); bar(g, [0, 7.3, 0], [1.9, 7.75, 0], 0.035, n, GRAY, 'galv'); box(g, 2.05, 7.74, 0, 0.62, 0.11, 0.26, sc(GRAY, 0.8), 'galv'); box(g, 2.05, 7.675, 0, 0.46, 0.02, 0.2, [1, 0.93, 0.78], 'glow'); }; }), [60, 420], { rad: 4, cy: 4, cast: 1 });
  // ---- the raised roadway. P: [x, height, z, half width] from one end to the other
  // (heights and places from the laser scan of 2017 and the State's flight of 2024. The upper of the two roads, 13.5 m up and further west, is Landmarks': js/city/landmarks/terminaldeck.js)
  var NORTH = [[-1340, 0, -697, 4.5], [-1340, 0.3, -690, 4.5], [-1340, 1.4, -680, 4.5], [-1340, 2.8, -665, 4.5], [-1339.6, 4.3, -650, 3.8], [MX, UP, -632, HW]],
    SOUTH = [[MX, UP, -200, HW], [MX, 1, -150, HW], [MX, 0, -120, HW]], N0 = -632, NB = 22, BAY = 432 / NB;
  function edges(P) { return P.map(function (p, i) { var a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l; return { p: p, e: function (o, y) { return [p[0] + nx * o, p[1] + y, p[2] + nz * o]; } }; }); }   // (o: + is to the right going downtown's left hand: east)
  // the raised road's cross-section, drawn along P, about the point c
  function road(g, P, c, far) {
    var E = edges(P), run = 0, con = mk.scan('concrete'), tar = mk.scan('asphalt'); function at(k, o, y) { var q = E[k].e(o, y); return [q[0] - c[0], q[1], q[2] - c[1]]; }
    for (var i = 0; i < P.length - 1; i++) {
      var a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]), u = [run * 0.4, 0, (run + l) * 0.4, 0.4], w = a[3] - 0.3, w2 = b[3] - 0.3; run += l;
      S.panel(g, at(i, -w, 0.02), at(i + 1, -w2, 0.02), at(i + 1, w2, 0.02), at(i, w, 0.02), [0.1, 0.1, 0.103], 'stone', tar, [run * 0.4, 0, (run - l) * 0.4, 4]);
      if (!far && w > 4) [-0.09, 0.09].forEach(function (o) { S.panel(g, at(i, o - 0.05, 0.035), at(i + 1, o - 0.05, 0.035), at(i + 1, o + 0.05, 0.035), at(i, o + 0.05, 0.035), YEL, 'paint'); });
      [1, -1].forEach(function (s) {
        var A = i, B = i + 1, wa = a[3], wb = b[3], up = 0.86, low = Math.min(a[1], b[1]) < 3, bot = low ? [-a[1] - 0.1, -b[1] - 0.1] : [-0.95, -0.95], K = low ? TAN : sc(TAN, 1.05), f = function (oa, ya, ob, yb, od, yd, oc, yc, col, uv) { if (s > 0) S.panel(g, at(B, ob * s, yb), at(A, oa * s, ya), at(A, od * s, yd), at(B, oc * s, yc), col, 'stone', con, uv || u); else S.panel(g, at(A, oa * s, ya), at(B, ob * s, yb), at(B, oc * s, yc), at(A, od * s, yd), col, 'stone', con, uv || u); };
        f(wa, bot[0], wb, bot[1], wa, up, wb, up, K, [u[0], 0, u[2], low ? 0.4 * (up + a[1]) : 0.7]);                       // the face outside
        S.panel.apply(null, s > 0 ? [g, at(A, (wa - 0.28), 0), at(B, (wb - 0.28), 0), at(B, (wb - 0.22), up), at(A, (wa - 0.22), up), sc(TAN, 1.1), 'stone', con, u] : [g, at(B, -(wb - 0.28), 0), at(A, -(wa - 0.28), 0), at(A, -(wa - 0.22), up), at(B, -(wb - 0.22), up), sc(TAN, 1.1), 'stone', con, u]);
        S.panel.apply(null, s > 0 ? [g, at(A, wa - 0.24, up), at(B, wb - 0.24, up), at(B, wb + 0.03, up), at(A, wa + 0.03, up), sc(TAN, 1.25), 'stone', con, u] : [g, at(B, -(wb - 0.24), up), at(A, -(wa - 0.24), up), at(A, -(wa + 0.03), up), at(B, -(wb + 0.03), up), sc(TAN, 1.25), 'stone', con, u]);
        if (!far) for (var n = Math.max(1, Math.round(l / 2.4)), j = 0; j <= n; j++) { var t = j / n, q = at(A, s * (wa - 0.12), up), r = at(B, s * (wb - 0.12), up), m = function (h) { return [q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t + h, q[2] + (r[2] - q[2]) * t]; }; bar(g, m(0), m(0.4), 0.025, 4, GRAY, 'galv'); if (j === n) bar(g, [q[0], q[1] + 0.4, q[2]], [r[0], r[1] + 0.4, r[2]], 0.03, 5, GRAY, 'galv'); }
      });
      if (!(Math.min(a[1], b[1]) < 3)) { S.panel(g, at(i, a[3], -0.95), at(i + 1, b[3], -0.95), at(i + 1, -b[3], -0.95), at(i, -a[3], -0.95), sc(TAN, 0.5), 'stone', con, u); if (Math.min(P[Math.max(0, i - 1)][1], a[1]) < 3) S.panel(g, at(i, a[3], -a[1] - 0.1), at(i, -a[3], -a[1] - 0.1), at(i, -a[3], 0), at(i, a[3], 0), sc(TAN, 0.8), 'stone', con); if (P[i + 2] && Math.min(P[i + 2][1], b[1]) < 3) S.panel(g, at(i + 1, -b[3], -b[1] - 0.1), at(i + 1, b[3], -b[1] - 0.1), at(i + 1, b[3], 0), at(i + 1, -b[3], 0), sc(TAN, 0.8), 'stone', con); }
    }
  }
  // what holds it up: two square columns and a beam with tapered ends, across x
  function bent(hw, top) { return function (g) { var con = mk.scan('concrete'), y = top - 0.95; [-1, 1].forEach(function (s) { S.box(g, s * (hw - 1.1), (y - 0.8) / 2, 0, 0.42, (y - 0.8) / 2, 0.42, TAN, 'stone', con, 0.4, { skip: 'tb' }); S.box(g, s * (hw - 1.1), 0.45, 0, 0.44, 0.45, 0.44, YEL, 'stone', con, 0.4, { skip: 'tb' }); }); S.box(g, 0, y - 0.4, 0, hw - 0.3, 0.4, 0.5, sc(TAN, 0.92), 'stone', con, 0.4, { skip: 't' }); }; }
  function mid(P) { return [(P[0][0] + P[P.length - 1][0]) / 2, (P[0][2] + P[P.length - 1][2]) / 2]; }
  [['northramp', NORTH], ['southramp', SOUTH]].forEach(function (a) { mk.def(a[0], [0, 1].map(function (far) { return function (g) { road(g, a[1], mid(a[1]), far); }; }), [150, 520], { rad: 74, cy: 3, cast: 1 }); });
  mk.def('viabay', [0, 1].map(function (far) { return function (g) { road(g, [[0, 0, -BAY / 2, HW], [0, 0, BAY / 2, HW]], [0, 0], far); }; }), [110, 520], { rad: 11, cy: 0, cast: 1 });
  mk.def('viabent', [bent(HW, UP)], [420], { rad: 4.6, cy: 3.2, cast: 0 });
  Y.pic('terminalsign', 520, 70, function (c, w, h) { c.fillStyle = '#1d4a6b'; c.fillRect(0, 0, w, h); c.strokeStyle = '#eef2f4'; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#eef2f4'; c.font = '700 38px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CRUISE TERMINAL', w / 2, h / 2 + 2, 480); });

  var WALLS = [[-561, -409], [-397, -253], [-238, -190]], BEDS = [[-549, -413], [-389, -303], [-297, -255]], RAIL = [-183.6, -115.4], CROSS = [-551.5, -412.5, -391.5, -256, -236, -101];
  var AREA = [[-1345, -708], [-1335, -708], [-1335, -100], [-1343.2, -100], [-1343.2, -176], [-1350, -205], [-1353, -240], [-1353, -575], [-1345, -600]].map(function (p) { return [X(p[0]), Z(p[1])]; });
  RP.Sets.define('terminal', { x: OX, z: OZ, yaw: 0, y: 0.15, r: 335, area: AREA, clear: AREA,
    spots: { gate: [X(-1339), Z(-403), -PI / 2], deck: [X(MX), Z(-400), 0, UP], north: [X(-1340), Z(-706), 0], south: [X(MX), Z(-110), PI], under: [X(-1347), Z(-330), 0] },
    build: function (L) {
      var i, n, z, k; function put(m, x, z, yaw, o) { return L.add(m, X(x), Z(z), yaw || 0, o); }
      // the ground behind the wall, its bays and the strip of granite blocks along the path
      L.slab('asphalt', X(-1344.4), Z(-404), 17.4, 330, 0, { c: '#85868a' }); L.slab('asphalt', X(-1346.5), Z(-584), 21, 30, 0, { c: '#85868a' }); L.slab('asphalt', X(-1343.6), Z(-214.5), 14.6, 49, 0, { c: '#85868a' });
      [[-566, -407], [-399, -251], [-240, -104]].forEach(function (a) { L.slab('setts', X(PATH - 2.65), Z((a[0] + a[1]) / 2), 1.05, a[1] - a[0], 0, { c: '#9a9a98', y: 0.035 }); });
      WALLS.forEach(function (a) { if (a[0] === -238) return; L.paint('bays', X(-1339.2), Z((a[0] + a[1]) / 2), 5, a[1] - a[0] - 6, 0, { c: '#d9d6cc', p: 2.76, wear: 0.45, y: 0.02 }); });
      L.line(X(-1341.9), Z(-560), X(-1341.9), Z(-250), 0.16, { c: '#e0a21c', wear: 0.4, y: 0.02 }); for (i = 0; i < 16; i++) L.paint('oil', X(-1339 - L.rnd() * 9), Z(-560 + i * 20), 1.5 + L.rnd() * 2, 2, i, { y: 0.024, p: 0.3 }); for (i = 0; i < 9; i++) L.paint('cracks', X(-1346), Z(-548 + i * 38), 6, 7, i, { p: 0.4, y: 0.022 });
      // the wall
      WALLS.forEach(function (a) {
        n = Math.round((a[1] - a[0]) / 4); for (i = 0; i < n; i++) { z = a[0] + 2 + i * 4; put('wavewall', -1335.2, z); L.net('grid', X(-1335.22), H + 0.12, Z(z + 2), PI / 2, 4, 1.62, { tint: '#aab1b8' }); }
        var zm = (a[0] + a[1]) / 2, h = (a[1] - a[0]) / 2; L.solid({ x: X(-1335.2), z: Z(zm), hx: 0.17, hz: h, y1: H + 0.09, mat: 'stone', cover: true }); L.solid({ x: X(-1335.22), z: Z(zm), hx: 0.05, hz: h, y0: H + 0.05, y1: H + 1.76, mat: 'metal', see: true, thru: true });
      });
      [[-1335.62, -412.2], [-1335.62, -256.2]].forEach(function (p) { put('gridgate', p[0], p[1]); L.net('grid', X(p[0]), 0.1, Z(p[1] + 3), PI / 2, 6, 2.7, { tint: '#aab1b8' }); });
      // up to where the ramp comes down, and north of the wall: the pipe railing
      function rail(x, z0, z1) { n = Math.round((z1 - z0) / 2.2); for (var j = 0; j < n; j++) put('piperail', x, z0 + 1.1 + j * 2.2); L.solid({ x: X(x), z: Z((z0 + z1) / 2), hx: 0.05, hz: (z1 - z0) / 2, y1: 1.12, mat: 'metal', see: true, thru: true }); }
      rail(PATH - 3.3, RAIL[0], RAIL[1]); rail(-1335.3, -598, -572);
      // the beds on the road's side: a low wall both sides, hedges and grasses that a wall can't stop
      BEDS.forEach(function (a) {
        n = Math.round((a[1] - a[0]) / 4); var h = (a[1] - a[0]) / 2, zm = (a[0] + a[1]) / 2; k = (a[1] - a[0]) / n; for (i = 0; i < n; i++) { z = a[0] + (i + 0.5) * k; put('bedwall', -1326.72, z); put('bedwall', -1324.95, z); }
        [-1326.72, -1324.95].forEach(function (x) { L.solid({ x: X(x), z: Z(zm), hx: 0.17, hz: h, y1: 0.49, mat: 'stone' }); });
        for (z = a[0] + 0.5; z < a[1]; z += 0.95) { var r = L.rnd(), q = L.rnd(); if (r > 0.94) continue; put(Math.sin(z * 0.11) + r > 0.55 ? 'bush' : 'box', -1325.84 + (q - 0.5) * 0.5, z, r * 9, { y: 0.12, s: 0.72 + q * 0.35, solid: false }); }
      });
      // where cars or people cross: steel posts either side of the path; old iron ones before the carrier
      CROSS.forEach(function (z) { [PATH - 2.35, PATH + 2.35, PATH - 4.4].forEach(function (x) { put('steelpost', x, z); }); }); for (i = 0; i < 11; i++) put('ironpost', -1341.6 + Math.max(0, 3 - i) * 0.5, -92 + i * 2.6);
      // the raised roadway
      z = mid(NORTH); put('northramp', z[0], z[1]); z = mid(SOUTH); put('southramp', z[0], z[1]); for (i = 0; i < NB; i++) put('viabay', MX, N0 + (i + 0.5) * BAY, 0, { y: UP });
      for (i = 0; i <= NB; i++) bentAt('viabent', MX, N0 + i * BAY + (i === 0 ? 0.6 : i === NB ? -0.6 : 0), 0, HW);
      function bentAt(m, x, z, yaw, hw) { put(m, x, z, yaw); [-1, 1].forEach(function (s) { L.solid({ x: X(x + Math.cos(yaw) * s * (hw - 1.1)), z: Z(z - Math.sin(yaw) * s * (hw - 1.1)), yaw: yaw, hx: 0.44, hz: 0.44, y1: UP - 1, mat: 'stone', cover: true }); }); }
      deck(NORTH); deck(SOUTH); for (i = 0; i < 4; i++) deck([[MX, UP, N0 + i * 108, HW], [MX, UP, N0 + (i + 1) * 108, HW]]);
      function deck(P) { for (var j = 0; j < P.length - 1; j++) {
        var a = P[j], b = P[j + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), g = (b[1] - a[1]) / l, e = 0.35, ya = a[1] - g * e + 0.02, yb = b[1] + g * e + 0.02, w = Math.max(a[3], b[3]), lo = Math.min(ya, yb), o = { x: X((a[0] + b[0]) / 2), z: Z((a[2] + b[2]) / 2), yaw: yaw, hz: l / 2 + e };
        L.solid(Object.assign({}, o, { hx: w, y0: lo < 3 ? -1 : lo - 0.95, y1: Math.max(ya, yb), ramp: [0.15 + ya, 0.15 + yb], mat: 'stone', deck: true, kind: 'deck' })); var A = edges(P);
        [-1, 1].forEach(function (s) { var p = A[j].e(s * (a[3] - 0.14), 0), q = A[j + 1].e(s * (b[3] - 0.14), 0); L.solid({ x: X((p[0] + q[0]) / 2), z: Z((p[2] + q[2]) / 2), yaw: Math.atan2(q[0] - p[0], q[2] - p[2]), hx: 0.15, hz: Math.hypot(q[0] - p[0], q[2] - p[2]) / 2 + 0.05, y0: lo - 0.3, y1: Math.max(ya, yb) + 1.26, ramp: [0.15 + ya + 1.26, 0.15 + yb + 1.26], mat: 'stone', kind: 'rail' }); }); } }
      for (i = 0; i < 9; i++) { z = -556 + i * 39; put('decklamp', -1336.15, z, PI, { y: UP + 0.8, sy: 0.75 }); L.lamp(X(MX), Z(z + 9), PI / 2, 0.5, 4.3, 13, 0.9); }
      // the name, over the two ways in
      [-403, -245.5].forEach(function (z) { L.sign('terminalsign', X(MX + HW + 0.05), 6.3, Z(z), 6.6, 0, PI / 2); }); [-399, -411, -240, -251].forEach(function (z, i) { put('coney', -1336.6 - i * 0.2, z); });
      L.car('van', X(-1339.2), Z(-520), PI / 2, '#e9e9e6'); L.car('van', X(-1339.2), Z(-366), PI / 2, '#dcdcd8');
    } });
  // the park's fence there gives way
  if (RP.Parks && RP.Parks.add) ['hud1', 'hud2'].forEach(function (id) { RP.Parks.add(id, { noLine: function (l, x, z) { return l[0] === 'fence' && Math.abs(x(l[4][0]) + 1335.4) < 1 && z(l[4][1]) < -180 && z(l[4][1]) > -310; } }); });
  // the cars parked behind the wall: ones you can take (after streets.js, which takes the city's own off a lot, and before parked.js looks)
  // two of the three pier roofs are car parks, fuller toward the street (from the State's flight of 2024): [x from, to, roof, rows [z, yaw, how full by the water, by the street]]
  var LEAN = 0.62, ROOFS = [[-1536, -1364, 13.14, [[-416.2, LEAN, 0.2, 0.9], [-406.4, LEAN, 0.3, 0.75], [-400.9, LEAN + PI, 0.2, 0.7], [-390.0, LEAN + PI, 0.1, 0.9]]], [-1527, -1414, 13.69, [[-256.6, LEAN, 0.3, 0.9], [-246.8, LEAN, 0.7, 0.95], [-241.4, LEAN + PI, 0.6, 0.9], [-229.4, LEAN + PI, 0.2, 0.9]]]];
  function onRoof(t) {
    var r = [], up = []; if (t.x0 > -1360 || t.x0 + 256 < -1540 || t.z0 > -220 || t.z0 + 256 < -425) return; [17, 18, 19, 20, 21, 22].forEach(function (k) { var A = t.props && t.props[k] || []; for (var i = 0; i < A.length; i += 6) up.push(A[i], A[i + 2]); });
    ROOFS.forEach(function (f) { f[3].forEach(function (q) { for (var x = f[0], i = 0; x < f[1]; x += 3.15, i++) {
      var h = Math.sin(x * 7.13 + q[0] * 3.7) * 43758.5, u = (x - f[0]) / (f[1] - f[0]), j; h -= Math.floor(h); if (h > q[2] + (q[3] - q[2]) * Math.min(1, u * 1.6) || x < t.x0 || x >= t.x0 + 256 || q[0] < t.z0 || q[0] >= t.z0 + 256) continue; for (j = 0; j < up.length; j += 2) if (Math.hypot(up[j] - x, up[j + 1] - q[0]) < 4.5) break; if (j < up.length) continue; r.push(x, f[2], q[0], q[1], 0, 0); } }); });
    if (!r.length) return; var o = t.props[3], n = new Float32Array((o ? o.length : 0) + r.length); if (o) n.set(o); n.set(r, o ? o.length : 0); t.props[3] = n;
  }
  RP.sys.add('terminal', { order: 13, init: function () { if (RP.Rooftops) RP.Rooftops.cars = [[-1720, -1350, -424, -382], [-1720, -1350, -264, -222]];   // (no skylights or solar panels there)
    RP.City.on('tile', onRoof); RP.City.on('tile', function (t) {
    if (t.x0 > -1336 || t.x0 + 256 < -1345 || t.z0 > -240 || t.z0 + 256 < -565) return; var r = [], o = t.props[3], q; WALLS.slice(0, 2).forEach(function (a) { for (var z = a[0] + 4.4, i = 0; z < a[1] - 4; z += 2.76, i++) { var h = Math.sin(z * 12.9 + i) * 43758.5; h -= Math.floor(h); if (h > 0.62 || Math.abs((z - N0 + BAY * 0.5) % BAY - BAY * 0.5) < 1.65 || Math.abs(z + 520) < 3 || Math.abs(z + 366) < 3 || z < t.z0 || z >= t.z0 + 256 || -1339.2 < t.x0 || -1339.2 >= t.x0 + 256) continue; r.push(-1339.2, 0.15, z, h < 0.2 ? -PI / 2 : PI / 2, 0, 0); } });
    if (!r.length) return; q = new Float32Array((o ? o.length : 0) + r.length); if (o) q.set(o); q.set(r, o ? o.length : 0); t.props[3] = q;
  }); } });
})();
