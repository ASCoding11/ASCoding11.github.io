/*
 * Two places on the water downtown. RP.Sets 'forecourt': the square before the Seaport's pier: an old ship's anchor in the middle of a compass laid into the paving, tables under strings of
 * bulbs with two kiosks, wooden steps to sit on that look at the bridges, long planters with a bench round them. Its frame lies along the market hall: +x to the river, +z to the hall's wall.
 * RP.Sets 'slipquay': the railing round the ferry terminal's slip at Whitehall Street (the frame is the world's).
 */
(function () {
  'use strict';
  var Y = RP.Yard, S = RP.Shape, mk = Y.make, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, HP = PI / 2, X0 = 1586, Z0 = 5650, YAW = -0.434, TK = [0.36, 0.25, 0.16], IR = Y.rgb('#2b3033'), GR = Y.rgb('#8f8c86');
  // ---- an admiralty anchor leaning on its stock, 4.2 m, on a granite step
  mk.def('sptanchor', [0, 1].map(function (d) { return function (g) {
    var n = d ? 6 : 12, i, A = [], s; S.lathe(g, 0, 0, [[2.3, 0], [2.3, 0.22], [1.9, 0.22], [1.9, 0.44], [0, 0.44]], d ? 12 : 28, GR, 'stone');
    bar(g, [0, 0.75, -0.55], [0, 4.1, 0.5], 0.17, n, IR, 'paint'); for (i = 0; i <= 10; i++) { s = (i - 5) / 5; A.push([s * 1.45, 0.72 + s * s * 0.95, -0.56 + s * s * 0.3]); } S.tube(g, A, 0.17, n, IR, 'paint');
    [-1, 1].forEach(function (k) { S.panel(g, [k * 1.12, 1.18, -0.02], [k * 1.62, 1.5, 0.0], [k * 1.52, 2.05, 0.0], [k * 1.02, 1.72, -0.02], IR, 'paint'); S.panel(g, [k * 1.62, 1.5, -0.02], [k * 1.12, 1.18, -0.04], [k * 1.02, 1.72, -0.04], [k * 1.52, 2.05, -0.02], IR, 'paint'); bar(g, [k * 1.45, 1.67, -0.26], [k * 1.52, 2.15, -0.2], 0.09, n, IR, 'paint'); });
    bar(g, [0, 3.7, -0.95], [0, 3.45, 1.75], 0.12, n, sc(TK, 0.8), 'wood'); if (!d) { var R = []; for (i = 0; i <= 14; i++) R.push([Math.sin(i * PI / 7) * 0.34, 4.42 + Math.cos(i * PI / 7) * 0.34, 0.6]); S.tube(g, R, 0.055, 6, IR, 'paint'); for (i = 0; i < 16; i++) { var a = 0.4 + i * 0.17, e = a + 0.21; bar(g, [Math.cos(a) * 1.5, 0.5, Math.sin(a) * 1.5], [Math.cos(e) * 1.5, 0.5, Math.sin(e) * 1.5], i % 2 ? 0.075 : 0.05, 6, IR, 'paint'); } }
  }; }), [60, 420], { rad: 3, cy: 2, cast: 1 });
  // ---- a planter 6 m long, 1.5 deep, its wooden lip a bench on both sides
  mk.def('sptplanter', [0, 1].map(function (d) { return function (g) {
    var i; box(g, 0, 0.36, 0, 5.9, 0.72, 1.1, sc(GR, 1.15), 'stone'); box(g, 0, 0.7, 0, 5.6, 0.06, 0.84, [0.06, 0.045, 0.03], 'dull'); [-1, 1].forEach(function (s) { box(g, 0, 0.2, s * 0.68, 5.7, 0.36, 0.1, IR, 'paint'); if (d) box(g, 0, 0.43, s * 0.8, 5.9, 0.06, 0.48, TK, 'wood'); else for (i = 0; i < 4; i++) box(g, 0, 0.43, s * (0.62 + i * 0.125), 5.9, 0.05, 0.1, TK, 'wood'); });
  }; }), [40, 260], { rad: 3.2, cy: 0.4, cast: 1 }, { hx: 2.95, hz: 0.55, h: 0.75, mat: 'stone', cover: true });
  // ---- steps to sit on: 9 m along z, three of them, rising away from the river (+x)
  mk.def('sptsteps', [0, 1].map(function (d) { return function (g) { for (var i = 0; i < 3; i++) { var x = 1.0 - i * 0.95, y = 0.36 * (i + 1), k, m = d ? 1 : 6; box(g, x, y / 2 - 0.03, 0, 0.93, y - 0.06, 8.9, sc(TK, 0.55), 'wood'); for (k = 0; k < m; k++) box(g, x - 0.47 + (k + 0.5) * 0.95 / m, y - 0.03, 0, 0.95 / m - (d ? 0 : 0.012), 0.06, 9, sc(TK, 1.1 - (k % 2) * 0.1), 'wood'); } }; }), [45, 300], { rad: 4.8, cy: 0.6, cast: 1 });
  // ---- a steel post for the bulbs, 4.4 m; a string of them, 8 m along x
  mk.def('sptpole', [0, 1].map(function (d) { return function (g) { S.lathe(g, 0, 0, [[0.34, 0], [0.34, 0.42], [0.09, 0.46], [0.06, 0.6], [0.05, 4.3], [0.08, 4.34], [0, 4.44]], d ? 5 : 10, IR, 'paint'); }; }), [40, 260], { rad: 2.4, cy: 2.2, cast: 1 }, { hx: 0.24, hz: 0.24, h: 4.3, mat: 'metal', see: true });
  mk.def('sptbulbs', [0, 1].map(function (d) { return function (g) { var P = [], i, m = d ? 6 : 14; for (i = 0; i <= m; i++) { var u = i / m, w = 2 * u - 1; P.push([u * 8, 4.25 - 0.75 * (1 - w * w), 0]); } S.tube(g, P, 0.01, 3, IR, 'dull'); for (i = 1; i < m; i++) d ? box(g, P[i][0], P[i][1] - 0.1, 0, 0.09, 0.1, 0.09, Y.rgb('#ffd890'), 'glow') : S.lathe(g, P[i][0], 0, [[0, P[i][1] - 0.18], [0.05, P[i][1] - 0.12], [0.03, P[i][1] - 0.04], [0, P[i][1]]], 6, Y.rgb('#ffd890'), 'glow'); }; }), [45, 180], { rad: 4.2, cy: 3.8, cast: -1 });
  // ---- the compass in the paving, seen from above, north up (a picture that lies flat comes out mirrored: drawn upside down)
  Y.pic('sptcompass', 420, 420, function (c, w, h) {
    c.clearRect(0, 0, w, h); c.translate(w / 2, h / 2); c.scale(1, -1); c.fillStyle = '#b9b4a8'; c.beginPath(); c.arc(0, 0, 203, 0, PI * 2); c.fill(); function ring(r, l, k) { c.beginPath(); c.arc(0, 0, r, 0, PI * 2); c.lineWidth = l; c.strokeStyle = k; c.stroke(); } ring(200, 7, '#5b5f62'); ring(158, 3, '#5b5f62'); ring(96, 3, '#8a7f6c');
    for (var i = 0; i < 16; i++) { c.save(); c.rotate(i * PI / 8); var L = i % 4 === 0 ? 152 : i % 2 === 0 ? 118 : 88, b = i % 4 === 0 ? 24 : 15; c.fillStyle = '#4a4f53'; c.beginPath(); c.moveTo(0, -L); c.lineTo(b, -b * 1.2); c.lineTo(0, 0); c.fill(); c.fillStyle = '#e4dfd2'; c.beginPath(); c.moveTo(0, -L); c.lineTo(-b, -b * 1.2); c.lineTo(0, 0); c.fill(); c.restore(); }
    c.fillStyle = '#4a4f53'; c.font = '800 34px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; [['N', 0, -179], ['E', 179, 1], ['S', 0, 180], ['W', -179, 1]].forEach(function (q) { c.fillText(q[0], q[1], q[2]); });
  });
  function text(c, s, x, y, size, col, max) { c.font = '800 ' + size + 'px "Helvetica Neue", Arial, sans-serif'; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, max); }
  [['sptclams', 'CLAMS & CO.', '#1f4a5c'], ['sptlemon', 'COLD LEMON', '#8a6a14']].forEach(function (q) { Y.pic(q[0], 260, 48, function (c, w, h) { c.fillStyle = q[2]; c.fillRect(0, 0, w, h); text(c, q[1], w / 2, h / 2 + 2, 31, '#f4efe0', w - 20); }); });
  var PL = [[-24, -22, HP], [-24, -11, HP], [10, -29, 0], [0, -29, 0], [-10, -29, 0], [13, 10, HP], [13, 20, HP]], SEAT = [], SQ = [[-32, -35], [33, -35], [33, 28], [-32, 28]];
  PL.forEach(function (p) { [-1, 1].forEach(function (s) { [-1.6, 1.4].forEach(function (u) { SEAT.push([p[0] + u * Math.cos(p[2]) + s * 0.8 * Math.sin(p[2]), p[1] - u * Math.sin(p[2]) + s * 0.8 * Math.cos(p[2]), p[2] + (s < 0 ? PI : 0)]); }); }); });
  var KEEP = [[-24, 2], [8, 2], [8, 26], [-24, 26]];
  RP.Sets.define('forecourt', { x: X0, z: Z0, yaw: YAW, y: 0.15, r: 60, area: SQ, clear: SQ, spots: { anchor: [2, -5, PI], tables: [-8, 4, 0], steps: [27, -14, -HP] },
    build: function (L) {
      var i, j, k; L.sign('sptcompass', 2, 0.035, -12, 12, 12, -YAW, { flat: true, l: 12, wear: 0.25 }); L.add('sptanchor', 2, -12, 0.5, { solid: false }); L.solid({ x: 2, z: -12, hx: 1.6, hz: 1.6, y1: 0.44, mat: 'stone' }); L.solid({ x: 2, z: -12, yaw: 0.5, hx: 1.5, hz: 0.45, y1: 3.4, mat: 'metal', cover: true });
      PL.forEach(function (p, n) { L.add('sptplanter', p[0], p[1], p[2]); var c = Math.cos(p[2]), s = -Math.sin(p[2]); for (var q = 0; q < 9; q++) { var u = -2.4 + q * 0.6; L.add(q % 4 === 1 ? ['bedWhite', 'bedYellow', 'bedPink'][n % 3] : 'tuft', p[0] + u * c, p[1] + u * s, q * 1.7 + n, { y: 0.66, s: 0.6 + L.rnd() * 0.3, solid: false }); }
        var w = L.at(p[0] + 0.4 * c, p[1] + 0.4 * s), kd = n % 2 ? 'locust' : 'cherry', H = RP.Flora.KIND[kd].H * (0.45 + L.rnd() * 0.15); RP.Flora.addTree(L.set, kd, w.x, 0.8, w.z, n * 1.3, H); });
      // the tables, twelve posts and the strings between them
      for (i = 0; i < 4; i++) for (j = 0; j < 3; j++) { var x = -22 + i * 9.3, z = 4 + j * 9.3; L.add('sptpole', x, z, 0); if (i < 3) L.add('sptbulbs', x, z, 0, { s: 9.3 / 8, sy: 1, solid: false }); if (j < 2) L.add('sptbulbs', x, z, -HP, { s: 9.3 / 8, sy: 1, solid: false }); if (i < 3 && j < 2) { L.lamp(x + 4.65, z + 4.65, 0, 0, 3.6, 11, 1.0, 1); [[2.4, 2.5], [6.9, 2.7], [2.5, 6.8], [6.8, 6.9]].forEach(function (q, m) { if (j === 0 && i !== 1 && q[1] < 3) return; var a = x + q[0] + L.rnd() * 0.5, b = z + q[1] + L.rnd() * 0.5; L.add('pzcafe', a, b, L.rnd() * 6); if ((m + i + j) % 2 === 0) L.add('parasol', a, b, L.rnd() * 6); }); } }
      [[-17.4, 6.2, 'sptclams'], [1.2, 6.2, 'sptlemon']].forEach(function (q) { L.add('pzkiosk', q[0], q[1], PI); L.sign(q[2], q[0], 2.42, q[1] - 1.11, 2.2, 0.4, PI); L.lamp(q[0], q[1] - 1, PI, 1.2, 2.3, 8, 0.9, 1); });
      // the steps to the river
      [[25.5, -23], [25.5, -11.5]].forEach(function (q) { L.add('sptsteps', q[0], q[1], 0, { solid: false }); for (k = 0; k < 3; k++) L.solid({ x: q[0] + 1.0 - k * 0.95, z: q[1], hx: 0.475, hz: 4.5, y1: 0.36 * (k + 1), mat: 'wood' }); L.lamp(q[0], q[1], HP, 1, 1, 7, 0.5, 1); });
      [-1, 1].forEach(function (s) { L.add('pzflag', 2 + s * 9, -21, 0); });
    } });
  // people sit on the planters' lips
  var P0 = RP.Parks.own.seaport && RP.Parks.own.seaport.things; RP.Parks.add('seaport', { things: function (S1, p) { if (P0) P0.apply(this, arguments); var c = Math.cos(YAW), s = Math.sin(YAW); SEAT.forEach(function (q) { p.seats.push([X0 + q[0] * c + q[1] * s, 0.15, Z0 + q[1] * c - q[0] * s, YAW + q[2]]); }); } });

  var QX = 990, QZ = 6700, QL = [[978.6, 6734], [967.6, 6690], [997.2, 6678.4], [1014.6, 6700]];
  RP.Sets.define('slipquay', { x: QX, z: QZ, yaw: 0, y: 0.15, r: 50, area: [], clear: [], spots: { edge: [996 - QX, 6676 - QZ, 0] },
    build: function (L) { for (var i = 0; i < 3; i++) { var a = QL[i], b = QL[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = Math.round(l / 2.2), yaw = Math.atan2(dx, dz), j; for (j = 0; j < n; j++) L.add('piperail', a[0] + dx * (j + 0.5) / n - QX, a[1] + dz * (j + 0.5) / n - QZ, yaw, { solid: false }); L.solid({ x: (a[0] + b[0]) / 2 - QX, z: (a[1] + b[1]) / 2 - QZ, yaw: yaw, hx: 0.05, hz: l / 2, y1: 1.12, mat: 'metal', see: true, thru: true, kind: 'rail' }); } } });
})();
