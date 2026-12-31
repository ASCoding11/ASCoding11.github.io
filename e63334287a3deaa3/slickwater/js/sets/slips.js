/*
 * Two working places on the Hudson. RP.Sets 'transfer': the garbage pier at West 59th Street: its yard by the bicycle path with two real garbage trucks you can take, a scale, a guard's booth
 * and an open gate; in the slip beside it two barges, one stacked with sealed boxes, and a tug. RP.Sets 'fueldock': a floating dock south of West 26th Street with two pumps, a hut,
 * an ice chest and a motorboat of yours for the taking. RP.Sets 'pier76': a trucking firm in the shed of Pier 76: roller doors along its wall, a yard behind a gate, box trucks and a van you can take. (The tow pound is Bastion's, at Pier 36: pound.js.)
 * Both frames are the world's: +x east, +z downtown.
 */
(function () {
  'use strict';
  var Y = RP.Yard, S = RP.Shape, mk = Y.make, B = RP.Boatyard, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, W = -2.05;
  var WH = Y.rgb('#dedcd4'), ST = Y.rgb('#5d6468'), RUSTY = Y.rgb('#6b4433'), GN = Y.rgb('#2f5d49'), RD = Y.rgb('#8f2f26'), BUFF = Y.rgb('#c99a4b'), GL = [0.02, 0.026, 0.03], YE = Y.rgb('#d9a21b');
  // ---- a deck barge, 40 m along z, both ends raked, the water at y = 0
  mk.def('scow', [0, 1].map(function (d) { return function (g) {
    var h = 5.3, t = 1.15, c = Y.rgb('#3b4043'), con = mk.scan('concrete'), i, s; function q(a, b, e, f, col, m) { S.panel(g, a, b, e, f, col, m || 'dull', con, [0, 0, 6, 0.8]); }
    [1, -1].forEach(function (s) { q(s > 0 ? [h, 0.32, 18.6] : [-h, 0.32, -18.6], s > 0 ? [h, 0.32, -18.6] : [-h, 0.32, 18.6], s > 0 ? [h, t, -20] : [-h, t, 20], s > 0 ? [h, t, 20] : [-h, t, -20], c); q(s > 0 ? [h, -0.6, 17] : [-h, -0.6, -17], s > 0 ? [h, -0.6, -17] : [-h, -0.6, 17], s > 0 ? [h, 0.32, -18.6] : [-h, 0.32, 18.6], s > 0 ? [h, 0.32, 18.6] : [-h, 0.32, -18.6], RUSTY);
      q([-s * h, -0.6, s * 17], [s * h, -0.6, s * 17], [s * h, 0.32, s * 18.6], [-s * h, 0.32, s * 18.6], RUSTY); q([-s * h, 0.32, s * 18.6], [s * h, 0.32, s * 18.6], [s * h, t, s * 20], [-s * h, t, s * 20], c); });
    S.panel(g, [-h, t, 20], [h, t, 20], [h, t, -20], [-h, t, -20], sc(RUSTY, 0.75), 'dull', mk.scan('concrete'), [0, 0, 4, 16]);
    [-1, 1].forEach(function (s) { box(g, s * (h - 0.05), t + 0.09, 0, 0.1, 0.18, 39.6, c, 'paint'); box(g, s * (h + 0.05), t - 0.22, 0, 0.12, 0.16, 38.6, c, 'dull'); if (!d) for (i = -3; i <= 3; i++) { box(g, s * (h - 0.35), t + 0.14, i * 6 + 0.5, 0.26, 0.28, 0.6, YE, 'paint'); var A = [], k; for (k = 0; k <= 8; k++) A.push([s * (h + 0.14), 0.62 + Math.sin(k * PI / 4) * 0.36, i * 6 - 1.4 + Math.cos(k * PI / 4) * 0.36]); S.tube(g, A, 0.13, 6, mk.RUBBER, 'dull'); } });
  }; }), [70, 600], { rad: 21, cy: 1, cast: 1 });
  // ---- a sealed box for garbage: 6 m along z
  mk.def('garbox', [0, 1].map(function (d) { return function (g) { var c = [1, 1, 1], i; box(g, 0, 1.3, 0, 2.44, 2.5, 6.0, sc(c, 0.85), 'paint'); if (!d) { for (i = 0; i < 7; i++) [-1, 1].forEach(function (s) { box(g, s * 1.24, 1.3, -2.7 + i * 0.9, 0.05, 2.3, 0.14, c, 'paint'); }); [-1, 1].forEach(function (s) { box(g, 0, 1.3, s * 3.01, 2.2, 0.1, 0.06, sc(c, 0.6), 'paint'); box(g, 0, 2.2, s * 3.01, 2.2, 0.1, 0.06, sc(c, 0.6), 'paint'); }); } box(g, 0, 2.58, 0, 2.3, 0.08, 5.86, sc(c, 0.62), 'dull'); }; }), [45, 600], { rad: 3.5, cy: 1.3, cast: 1 });
  // ---- the tug: 23 m, bow at +z
  mk.def('tug', [0, 1, 2].map(function (d) { return function (g) {
    var A = B.hull(g, 23, 7.4, 1.35, 2.9, 1.0, d ? d > 1 ? 7 : 12 : 22, mk.DARK, sc(RD, 0.8)), i, n = d ? 5 : 9;
    B.house(g, -5.4, 5.6, 2.35, 0.78, 1.4, 4.0, 0.5, BUFF, 0.5, 0.78); box(g, 0, 4.06, 0, 5.0, 0.12, 11.6, sc(RD, 0.9), 'paint'); B.house(g, -0.4, 4.6, 1.85, 0.8, 4.1, 6.5, 0.35, BUFF, 0.42, 0.86); box(g, 0, 6.57, 2.0, 4.3, 0.12, 5.6, sc(RD, 0.9), 'paint');
    S.lathe(g, 0, -3.1, [[0.85, 4.1], [0.8, 7.0], [0.72, 7.05], [0.6, 6.8]], n + 3, RD, 'paint'); S.lathe(g, 0, -3.1, [[0.835, 5.6], [0.825, 6.2]], n + 3, WH, 'paint'); bar(g, [0, 6.6, 1.2], [0, 11, 0.9], 0.08, n, WH, 'paint'); box(g, 0, 8.8, 1.05, 1.8, 0.1, 0.12, WH, 'paint'); box(g, 0, 11.05, 0.9, 0.14, 0.14, 0.14, mk.LAMP, 'glow');
    // the rope fender on its nose, tires down its sides, a winch and bitts aft
    if (d < 2) { for (i = 0; i < 6; i++) [-1, 1].forEach(function (s) { var z = -8 + i * 2.7, a = A.at(z), R = [], k, m = d ? 5 : 8; for (k = 0; k <= m; k++) R.push([s * (a[0] + 0.06), a[1] - 0.62 + Math.sin(k * 2 * PI / m) * 0.42, z + Math.cos(k * 2 * PI / m) * 0.42]); S.tube(g, R, 0.15, d ? 4 : 6, mk.RUBBER, 'dull'); }); var N = [], z, a; for (i = -5; i <= 5; i++) { z = 11.35 - Math.abs(i) * 0.55; a = A.at(z); N.push([i ? (i < 0 ? -1 : 1) * a[0] : 0, a[1] - 0.12, i ? z : 11.6]); } S.tube(g, N, 0.24, d ? 5 : 8, Y.rgb('#4a3d2a'), 'dull'); S.lathe(g, 0, -8.2, [[0.5, 1.4], [0.5, 1.5], [0.3, 1.55], [0.3, 2.3], [0.5, 2.35], [0.5, 2.45], [0, 2.46]], n, ST, 'paint'); [-1.5, 1.5].forEach(function (x) { bar(g, [x, 1.35, -9.4], [x, 2.1, -9.4], 0.14, n, mk.DARK, 'paint'); }); bar(g, [-1.9, 1.95, -9.4], [1.9, 1.95, -9.4], 0.1, n, mk.DARK, 'paint'); }
    if (!d) [-1, 1].forEach(function (s) { [2.0, 2.5].forEach(function (y) { bar(g, [s * 2.45, y + 2.5, -5.5], [s * 2.45, y + 2.5, 5.4], 0.02, 4, WH, 'paint'); }); S.tube(g, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (k) { return [s * 2.42, 3.1 + Math.sin(k * PI / 4) * 0.34, -4.6 + Math.cos(k * PI / 4) * 0.34]; }), 0.07, 5, mk.ORANGE, 'plastic'); });
  }; }), [32, 110, 600], { rad: 13, cy: 4, cast: 1 }, { hx: 2.6, hz: 9, h: 4, mat: 'metal' });
  // ---- the fuel dock: 24 m along z, 4 wide, y = 0 its deck; pumps, hut, reels
  mk.def('fuelfloat', [0, 1].map(function (d) { return function (g) {
    var i; box(g, 0, -0.32, 0, 4.2, 0.6, 24, sc(ST, 0.6), 'dull'); S.box(g, 0, 0, 0, 2.15, 0.05, 12.05, [0.32, 0.25, 0.18], 'wood', mk.scan('planks'), 0.4, { skip: 'b' }); [-1, 1].forEach(function (s) { [-11, 0, 11].forEach(function (z) { if (s > 0) { bar(g, [2.5, -6, z], [2.5, 2.7, z], 0.2, d ? 6 : 11, sc(ST, 0.8), 'steel'); S.lathe(g, 2.5, z, [[0.22, 2.7], [0, 3.0]], d ? 6 : 11, WH, 'paint'); } }); box(g, s * 2.14, -0.06, 0, 0.09, 0.16, 24, mk.RUBBER, 'dull'); });
    // the hut
    box(g, 0.75, 1.3, -10, 2.3, 2.5, 3.0, WH, 'paint'); box(g, 0.65, 2.62, -10, 3.1, 0.14, 3.7, GN, 'paint'); box(g, -0.42, 1.55, -10, 0.04, 0.95, 1.7, GL, 'gloss'); box(g, -0.55, 1.02, -10, 0.34, 0.06, 1.9, GN, 'paint'); box(g, 0.75, 1.05, -8.48, 0.85, 2.0, 0.05, GN, 'paint'); box(g, 0.75, 3.05, -10, 0.12, 0.8, 3.0, GN, 'paint');
    // two pumps and their hoses
    [-1.6, 1.4].forEach(function (z, i) { box(g, 0.6, 0.12, z, 0.75, 0.16, 0.95, mk.CONC, 'stone'); box(g, 0.6, 0.98, z, 0.5, 1.6, 0.72, i ? YE : RD, 'paint'); box(g, 0.34, 1.4, z, 0.02, 0.42, 0.52, GL, 'gloss'); box(g, 0.33, 0.95, z, 0.03, 0.14, 0.4, WH, 'paint'); if (!d) { S.tube(g, [[0.4, 1.6, z + 0.38], [0.1, 1.3, z + 0.5], [0.0, 0.5, z + 0.52], [0.2, 0.3, z + 0.5], [0.33, 0.9, z + 0.42]], 0.022, 5, mk.RUBBER, 'dull'); box(g, 0.34, 0.95, z + 0.42, 0.14, 0.2, 0.06, mk.DARK, 'dull'); } });
    // ice chest, a ring on a post, a lamp, cleats
    box(g, 1.2, 0.62, 5.2, 1.1, 1.1, 1.7, WH, 'paint'); box(g, 1.2, 1.2, 5.2, 1.14, 0.08, 1.74, Y.rgb('#4f8fb8'), 'paint'); bar(g, [1.6, 0, 8.6], [1.6, 1.5, 8.6], 0.05, 5, WH, 'paint'); if (!d) S.tube(g, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (k) { return [1.5, 1.15 + Math.sin(k * PI / 4) * 0.32, 8.6 + Math.cos(k * PI / 4) * 0.32]; }), 0.065, 5, mk.ORANGE, 'plastic'); bar(g, [1.7, 0, 3.4], [1.7, 3.6, 3.4], 0.05, d ? 4 : 6, mk.GALV, 'galv'); box(g, 1.35, 3.6, 3.4, 0.8, 0.08, 0.2, mk.GALV, 'galv'); box(g, 1.15, 3.55, 3.4, 0.4, 0.03, 0.16, mk.LAMP, 'glow'); if (!d) for (i = 0; i < 6; i++) { bar(g, [-1.9, 0.12, -10 + i * 4 - 0.18], [-1.9, 0.12, -10 + i * 4 + 0.18], 0.035, 5, mk.DARK, 'dull'); }
  }; }), [45, 340], { rad: 13, cy: 1, cast: 1 });
  // ---- a roller door 4.4 m wide, 4.3 high, on a wall behind it (z = 0); hood, rails, bumpers, a lamp
  mk.def('pierdoor', [0, 1].map(function (d) { return function (g) {
    var i, c = [1, 1, 1], n = d ? 0 : 17; box(g, 0, 2.15, 0.05, 4.4, 4.3, 0.06, sc(c, 0.7), 'paint'); for (i = 0; i < n; i++) box(g, 0, 0.2 + i * 0.25, 0.1, 4.36, 0.1, 0.05, sc(c, 0.86), 'paint'); [-1, 1].forEach(function (s) { box(g, s * 2.32, 2.2, 0.12, 0.24, 4.4, 0.24, ST, 'paint'); box(g, s * 2.32, 0.5, 0.36, 0.3, 1.0, 0.26, YE, 'paint'); });
    box(g, 0, 4.58, 0.24, 4.9, 0.56, 0.48, ST, 'paint'); if (!d) { box(g, 0, 0.09, 0.13, 4.36, 0.16, 0.09, mk.RUBBER, 'dull'); bar(g, [0, 5.1, 0], [0, 5.25, 0.75], 0.035, 5, mk.DARK, 'paint'); } box(g, 0, 5.2, 0.8, 0.5, 0.14, 0.3, mk.DARK, 'paint'); box(g, 0, 5.12, 0.8, 0.4, 0.03, 0.22, mk.LAMP, 'glow');
  }; }), [40, 380], { rad: 3.6, cy: 2.5, cast: 1 });
  function text(c, s, x, y, size, col, max, al) { c.font = '700 ' + size + 'px "Helvetica Neue", Arial, sans-serif'; c.fillStyle = col; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, max); }
  Y.pic('transfername', 520, 56, function (c, w, h) { c.fillStyle = '#22483a'; c.fillRect(0, 0, w, h); text(c, 'DEPARTMENT OF GARBAGE', 180, 29, 25, '#f0eee6', 330); c.fillStyle = '#d9a21b'; c.fillRect(356, 9, 3, h - 18); text(c, 'W 59 ST PIER', 440, 29, 20, '#f0eee6', 146); });
  Y.pic('transferrule', 160, 150, function (c, w, h) { c.fillStyle = '#efe9d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#22483a'; c.fillRect(0, 0, w, 34); text(c, 'ALL TRUCKS STOP', w / 2, 18, 16, '#f0eee6', 148); ['Weigh in. Tip. Weigh out.', 'No sofas. No, not that', 'one either.', 'Mind the gulls.'].forEach(function (s, i) { text(c, s, w / 2, 54 + i * 24, 13, '#222', 150); }); });
  Y.pic('fuelsign', 210, 60, function (c, w, h) { c.fillStyle = '#2f5d49'; c.fillRect(0, 0, w, h); text(c, 'FUEL & ICE', w / 2, 32, 36, '#f0eee6', 196); });

  Y.pic('truckname', 520, 48, function (c, w, h) { c.fillStyle = '#1c3350'; c.fillRect(0, 0, w, h); c.fillStyle = '#d9a21b'; c.fillRect(0, h - 4, w, 4); text(c, 'PIER 76', 66, 23, 24, '#d9a21b', 116); text(c, 'WEST SIDE TRUCKING', 322, 23, 31, '#f0eee6', 380); });
  Y.pic('truckrule', 170, 130, function (c, w, h) { c.fillStyle = '#efe9d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#a8322a'; c.fillRect(0, 0, w, 32); text(c, 'DELIVERIES', w / 2, 17, 17, '#f0eee6', 156); ['Ring at door 4.', 'Not at door 3.', 'Never at door 3.'].forEach(function (s, i) { text(c, s, w / 2, 56 + i * 25, 15, '#222', 158); }); });

  // ---- West 59th Street
  var TX = -1430, TZ = -1126, x = function (v) { return v - TX; }, z = function (v) { return v - TZ; }, YARD = [[-1437.6, -1139.6], [-1421.6, -1139.6], [-1421.6, -1123.4], [-1430, -1120], [-1431.6, -1111.4], [-1437.6, -1111.4]].map(function (p) { return [x(p[0]), z(p[1])]; });
  RP.Sets.define('transfer', { x: TX, z: TZ, yaw: 0, y: 0.15, r: 60, area: YARD, clear: YARD, spots: { gate: [x(-1418), z(-1131.5), -PI / 2], yard: [x(-1428), z(-1131.5), -PI / 2] },
    build: function (L) {
      var i, j, k; L.slab('asphalt', x(-1429.7), z(-1131.3), 15.8, 16.4, 0, { c: '#7c7e80', y: 0.02 }); L.slab('asphalt', x(-1434.4), z(-1117.4), 6.2, 11.6, 0, { c: '#7c7e80', y: 0.02 });
      L.slab('concrete', x(-1428), z(-1131.5), 9, 3.4, 0, { c: '#a9a59b', y: 0.028 }); [-1133.2, -1129.8].forEach(function (v) { L.line(x(-1432.5), z(v), x(-1423.5), z(v), 0.14, { c: '#d9a21b', wear: 0.4, y: 0.034 }); }); [[-1430, -1136, 2.4], [-1434, -1128, 3], [-1434, -1118, 2.4]].forEach(function (p, i) { L.paint('oil', x(p[0]), z(p[1]), p[2], p[2], i, { y: 0.036, p: 0.5 }); });
      L.fence([[x(-1421.7), z(-1139.4)], [x(-1421.7), z(-1123.2)]], { h: 2.2, gaps: [[4.4, 11.8]] }); L.add('booth', x(-1423.4), z(-1125.2), PI / 2); L.add('signpost', x(-1422.4), z(-1137), PI / 2); L.sign('transferrule', x(-1422.34), 1.5, z(-1137), 1.5, 0, PI / 2);
      L.sign('transfername', x(-1437.92), 4.7, z(-1130.5), 11, 0, PI / 2); L.add('dumpster', x(-1436.4), z(-1124.6), PI / 2); L.add('dumpster', x(-1436.4), z(-1122.6), PI / 2); L.add('coney', x(-1424.4), z(-1134), 0); L.add('coney', x(-1432.6), z(-1134), 0); L.add('barrel', x(-1432.6), z(-1112.6), 0); L.add('barrel', x(-1433.4), z(-1112.4), 1); L.lamp(x(-1437.4), z(-1131), PI / 2, 4, 6.5, 17, 1);
      // the slip: a stacked barge, a half empty one, the tug
      [[-1482, 1], [-1524, 0]].forEach(function (b) {
        L.add('scow', x(b[0]), z(-1100.9), PI / 2, { y: W }); L.solid({ x: x(b[0]), z: z(-1100.9), hx: 19.8, hz: 5.3, y0: W - 1, y1: W + 1.17, mat: 'metal', deck: true });
        for (i = 0; i < 6; i++) for (j = 0; j < 3; j++) for (k = 0; k < 2; k++) { if (!b[1] && (i > 2 || k && L.rnd() > 0.45)) continue; L.add('garbox', x(b[0] - 15.4 + i * 6.16), z(-1100.9 + (j - 1) * 2.62), PI / 2, { y: W + 1.17 + k * 2.64, tint: L.pick(['#2f5d49', '#2f5d49', '#3d6b57', '#4c6a72', '#b06a2c', '#8a8f8c']), solid: false }); }
        L.solid(b[1] ? { x: x(b[0]), z: z(-1100.9), hx: 18.5, hz: 3.9, y0: W + 1, y1: W + 6.4, mat: 'metal', cover: true } : { x: x(b[0] - 9.3), z: z(-1100.9), hx: 9.3, hz: 3.9, y0: W + 1, y1: W + 3.8, mat: 'metal', cover: true });
      });
      L.add('tug', x(-1444.5), z(-1098.6), PI / 2, { y: W });
    } });
  // ---- Pier 76, by West 36th Street: the shed's wall runs from -1434.7,608.9 to -1435.5,753.5
  var PX = -1425, PZ = 736, px = function (v) { return v - PX; }, pz = function (v) { return v - PZ; }, wall = function (z) { return -1434.7 - (z - 608.9) * 0.0055; }, GATE = [-1425.4, -1419.2], PYARD = [[-1434.6, 722], [-1413.8, 722], [-1413.8, 752.6], [-1434.6, 752.6]].map(function (p) { return [px(p[0]), pz(p[1])]; });
  RP.Sets.define('pier76', { x: PX, z: PZ, yaw: 0, y: 0.15, r: 95, area: PYARD, clear: PYARD, spots: { gate: [px(-1422.3), pz(716), 0], yard: [px(-1423), pz(735), 0] },
    build: function (L) {
      L.slab('asphalt', px(-1424.2), pz(737.2), 20.6, 30.6, 0, { c: '#6f7173', y: 0.03 }); [[-1424, 731, 3], [-1422, 744, 2.4], [-1428, 739, 2.6]].forEach(function (p, i) { L.paint('oil', px(p[0]), pz(p[1]), p[2], p[2], i, { y: 0.05, p: 0.5 }); });
      for (var i = 0; i < 9; i++) L.line(px(-1421.6), pz(725.6 + i * 3.2), px(-1414.0), pz(725.6 + i * 3.2), 0.11, { c: '#d9d6cc', wear: 0.5, y: 0.048 });
      [617, 626, 635, 706.5, 714.5, 728.3, 736, 743.6].forEach(function (z, i) { L.add('pierdoor', px(wall(z)) + 0.02, pz(z), PI / 2, { tint: i % 3 === 1 ? '#6f8791' : '#8e9a96', solid: false }); });
      L.sign('truckname', px(wall(735)) + 0.12, 8.5, pz(735.4), 13.4, 0, PI / 2); L.sign('truckname', px(wall(626)) + 0.12, 8.5, pz(626), 13.4, 0, PI / 2); L.add('booth', px(-1416.4), pz(723.6), 0); L.add('signpost', px(-1417.4), pz(719.8), PI); L.sign('truckrule', px(-1417.4), 1.5, pz(719.74), 1.5, 0, PI);
      L.lamp(px(-1434.4), pz(736), PI / 2, 6, 5.1, 20, 1, 1); L.lamp(px(-1434.4), pz(710), PI / 2, 5, 5.1, 16, 0.8, 1); [[-1428.6, 723.4], [-1418.4, 725.2]].forEach(function (p) { L.add('coney', px(p[0]), pz(p[1]), 0); });
    } });
  // the park's fence across the forecourt gets a gate's width of nothing
  if (RP.Parks && RP.Parks.add) (function () { var F = null; RP.Parks.add('hud4', { noLine: function (l, x, z) { var q = l[4]; if (l[0] !== 'fence' || q.length !== 12 || Math.abs(x(q[10]) + 1435.4) > 0.3 || Math.abs(z(q[11]) - 720.9) > 0.3) return false; F = [l, x, z]; return true; },
    things: function (S, p) { if (!F) return; var l = F[0], q = l[4], y = 0.15 + l[2] / 100, h = l[1] / 100, X = F[1], Z = F[2], K = RP.Parks; for (var i = 0; i + 3 < q.length; i += 2) { var a = [X(q[i]), Z(q[i + 1])], b = [X(q[i + 2]), Z(q[i + 3])]; if (i === 8) { K.run(p, S, 'fence', a[0], a[1], GATE[1], a[1], y, h); K.run(p, S, 'fence', GATE[0], b[1], b[0], b[1], y, h); } else K.run(p, S, 'fence', a[0], a[1], b[0], b[1], y, h); } } }); })();

  // ---- the trucks that stand in these yards: real ones, there when you come near
  var TRUCKS = [['garbage', -1431.5, -1136.4, PI / 2], ['garbage', -1434.6, -1117, PI], ['boxtruck', -1417.4, 733.6, -PI / 2], ['boxtruck', -1417.4, 746.4, -PI / 2], ['boxtruck', -1429.8, 736, PI / 2], ['van', -1417.0, 740, PI / 2]], lie = [], last = [], wait = 0;
  RP.sys.add('slips', { order: 41, clear: function () { lie.length = last.length = 0; wait = 0; }, step: function (dt) {
    if ((wait -= dt) > 0) return; wait = 0.7; var p = RP.G && RP.G.focus, V = RP.Vehicles; if (!p || !V) return;
    TRUCKS.forEach(function (m, i) { var v = lie[i], d = Math.hypot(m[1] - p.x, m[2] - p.z), l = last[i]; last[i] = d; if (d > 400 && !v || !RP.Cars.has(m[0])) return; if (v && V.list.indexOf(v) < 0) v = lie[i] = null; if (!v) { if (d < 220 && (d > 70 || !(l < 220))) { v = lie[i] = V.spawn(m[0], m[1], m[2], m[3]); if (v) { v.lights = 0; v.dirt = 0.5; } } } else if (v.used) { if (d > 300) lie[i] = null; } else if (d > 280) { V.remove(v); lie[i] = null; } });
  } });

  // ---- south of West 26th Street: a gangway through a gap in the park's railing
  var QX = -1364.1, QZ = 1571.6, FX = QX - 0.4 - 13 - 1.95, FZ = QZ + 7, D = -0.85, RAIL = null;
  RP.Sets.define('fueldock', { x: FX, z: FZ, yaw: 0, y: 0.15, r: 24, area: [[14.5, -8.6], [18, -8.6], [18, -5.4], [14.5, -5.4]], clear: [[14.5, -9], [18, -9], [18, -5], [14.5, -5]], spots: { dock: [-0.9, 9.4, 0, D + 0.05], quay: [17.6, -7, -PI / 2] },
    build: function (L) {
      L.add('fuelfloat', 0, 0, 0, { y: D, solid: false }); L.solid({ x: 0, z: 0, hx: 2.15, hz: 12.05, y0: W - 1, y1: D + 0.05, mat: 'wood', deck: true }); L.solid({ x: 0.75, z: -10, hx: 1.15, hz: 1.5, y0: D, y1: D + 2.7, mat: 'wood', cover: true }); [-1.6, 1.4].forEach(function (v) { L.solid({ x: 0.6, z: v, hx: 0.27, hz: 0.38, y0: D, y1: D + 1.8, mat: 'metal', cover: true }); }); L.solid({ x: 1.2, z: 5.2, hx: 0.56, hz: 0.87, y0: D, y1: D + 1.2, mat: 'metal', cover: true });
      [1, -1].forEach(function (s) { L.sign('fuelsign', 0.75 + s * 0.07, D + 2.68, -10, 2.6, 0, s * PI / 2); });
      var g = QX - 0.2 - FX; L.add('gangway', g, -7, -PI / 2, { solid: false }); L.solid({ x: g - 6.5, z: -7, yaw: -PI / 2, hx: 1.35, hz: 6.6, y0: D - 0.4, y1: 0.05, ramp: [0.18, 0.2 + D], mat: 'metal', deck: true }); [-1.35, 1.35].forEach(function (v) { L.solid({ x: g - 6.5, z: -7 + v, yaw: -PI / 2, hx: 0.05, hz: 6.5, y0: D, y1: 1.2, ramp: [1.35, 1.35 + D], mat: 'metal', see: true, thru: true }); });
      L.add('signpost', g + 1.6, -4.6, PI / 2); L.sign('fuelsign', g + 1.66, 2.6, -4.6, 1.5, 0, PI / 2);
    } });
  // the railing there is drawn again with 2.6 m left open
  if (RP.Parks && RP.Parks.add) RP.Parks.add('hud6', { noLine: function (l, x, z) { if (l[0] !== 'rail') return false; for (var q = l[4], i = 0; i < q.length; i += 2) if (Math.abs(x(q[i]) - QX) < 0.3 && Math.abs(z(q[i + 1]) - QZ) < 2) { RAIL = [l, x, z]; return true; } return false; },
    things: function (S, p) { if (!RAIL) return; var K = RP.Parks, l = RAIL[0], q = l[4], y = 0.15 + l[2] / 100, h = l[1] / 100; for (var i = 0; i + 3 < q.length; i += 2) { var ax = RAIL[1](q[i]), az = RAIL[2](q[i + 1]), bx = RAIL[1](q[i + 2]), bz = RAIL[2](q[i + 3]); if (Math.abs(ax - QX) < 0.3 && Math.abs(bx - QX) < 0.3 && Math.abs((az + bz) / 2 - QZ) < 1) continue; K.run(p, S, 'rail', ax, az, bx, bz, y, h); } } });
  if (RP.Boats && RP.Boats.AT) RP.Boats.AT.push([FX - 3.6, FZ + 1, 0, '#e9e7e0']);
})();
