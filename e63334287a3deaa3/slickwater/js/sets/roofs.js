/*
 * Fenn's roof on Bayard Street and the way over the roofs from there (js/story/m04.js, Slow Tail). One block, walked from end to end without touching the street:
 *   'noodle'      the alley behind the corner: bins, a kitchen door, paper lanterns, the fuse box; iron stairs up its wall; on the corner roof Fenn's place
 *                 Places: door, fuse, stair0..3, roof (beside Fenn's desk), knock, alley. 'lights' 'noodle' false puts its lamps out, a new start lights them again
 *   'roofline'    from there east: steps over the walls between the roofs, a short stair, a pair of planks over the gap, stairs down the far side
 *                 Places: planks (this side), over (the other side), low, end (the sidewalk on the far corner)
 *   'roofdown'    the last stairs, on the sidewalk, with the builders' boards round their foot
 * RP.Stairs(L, x, z, yaw, y0, y1, n): n flights of iron stairs against a wall whose face is z = 0; they start at the -x end and go up to y1. Walked like any slope.
 */
(function () {
  'use strict';
  var Y = RP.Yard, G3 = RP.Shape, mk = Y.make, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, HP = PI / 2, FN = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  var IRON = Y.rgb('#2b3230'), GAL = mk.GALV, BLK = mk.BLACK, WOOD = mk.WOOD, RED = Y.rgb('#c2331f'), GOLD = Y.rgb('#d6a63a'), TEAL = Y.rgb('#3f7f80'), GREY = Y.rgb('#7f8482'), RUN = 1.9, RISE = 3.4;

  // ---- a flight (3.8 m along x, 3.4 m up, 0.9 m wide), and the landing at its end
  mk.def('fsflight', [function (g) {
    var i, k = RISE / (2 * RUN), at = function (x) { return (x + RUN) * k; };
    [-0.43, 0.43].forEach(function (z) {
      G3.panel(g, [-RUN, -0.12, z], [RUN, RISE - 0.12, z], [RUN, RISE + 0.1, z], [-RUN, 0.1, z], IRON, 'paint'); G3.panel(g, [RUN, RISE - 0.12, z], [-RUN, -0.12, z], [-RUN, 0.1, z], [RUN, RISE + 0.1, z], IRON, 'paint');
      [0.55, 1.0].forEach(function (h) { bar(g, [-RUN, h, z], [RUN, RISE + h, z], h > 0.9 ? 0.024 : 0.014, 5, IRON); });
      for (i = 0; i < 4; i++) { var x = -RUN + 0.1 + i * 1.2; bar(g, [x, at(x), z], [x, at(x) + 1, z], 0.018, 4, IRON); }
    });
    for (i = 0; i < 16; i++) { var X = -RUN + 0.12 + i * 2 * RUN / 16; box(g, X, at(X) + 0.02, 0, 0.23, 0.03, 0.84, sc(IRON, 1.5), 'galv'); }
  }, function (g) { [-0.43, 0.43].forEach(function (z) { G3.panel(g, [-RUN, -0.12, z], [RUN, RISE - 0.12, z], [RUN, RISE + 0.1, z], [-RUN, 0.1, z], IRON, 'paint'); G3.panel(g, [RUN, RISE - 0.12, z], [-RUN, -0.12, z], [-RUN, 0.1, z], [RUN, RISE + 0.1, z], IRON, 'paint'); bar(g, [-RUN, 1, z], [RUN, RISE + 1, z], 0.03, 3, IRON); }); G3.panel(g, [-RUN, 0.04, 0.4], [RUN, RISE + 0.04, 0.4], [RUN, RISE + 0.04, -0.4], [-RUN, 0.04, -0.4], sc(IRON, 1.3), 'galv'); G3.panel(g, [-RUN, 0.03, -0.4], [RUN, RISE + 0.03, -0.4], [RUN, RISE + 0.03, 0.4], [-RUN, 0.03, 0.4], sc(IRON, 0.8), 'galv'); }], [34, 170], { rad: 3.1, cy: 1.9, cast: 0 });
  function landing(e, open) {   // e: which end its rail is on (+1: x = 0.5); open: none along the outside, planks start there
    return function (g) {
      box(g, 0, -0.04, 1, 1.04, 0.07, 1.94, sc(IRON, 1.35), 'galv'); [0.08, 1.92].forEach(function (z) { box(g, 0, -0.1, z, 1.06, 0.14, 0.06, IRON, 'paint'); });
      [[e * 0.5, 0.06, e * 0.5, 1.94], [-0.5, 1.94, 0.5, 1.94]].slice(0, open ? 1 : 2).forEach(function (p) { [0.55, 1.0].forEach(function (h) { bar(g, [p[0], h, p[1]], [p[2], h, p[3]], h > 0.9 ? 0.024 : 0.014, 5, IRON); }); }); [[e * 0.5, 0.06], [e * 0.5, 1.0], [e * 0.5, 1.94], [-e * 0.5, 1.94]].forEach(function (p) { bar(g, [p[0], -0.1, p[1]], [p[0], 1, p[1]], 0.02, 4, IRON); });
      [-0.46, 0.46].forEach(function (x) { bar(g, [x, -1.5, 0.03], [x, -0.12, 1.75], 0.03, 4, IRON); bar(g, [x, -1.6, 0.03], [x, -0.1, 0.03], 0.03, 4, IRON); });
    };
  }
  mk.def('fslandr', [landing(1)], [150], { rad: 1.8, cy: 0.2, cast: 0 }); mk.def('fslandl', [landing(-1)], [150], { rad: 1.8, cy: 0.2, cast: 0 }); mk.def('fslando', [landing(-1, true)], [150], { rad: 1.8, cy: 0.2, cast: 0 });
  RP.Stairs = function (L, x, z, yaw, y0, y1, n) {
    var c = Math.cos(yaw), s = Math.sin(yaw), h = (y1 - y0) / n, i, at = function (a, b) { return [x + a * c + b * s, z + b * c - a * s]; }, w = L.at(x, z, 0), f = L.floor(w);
    function solid(a, b, hx, hz, lo, hi, o) { var p = at(a, b); L.solid(Object.assign({ x: p[0], z: p[1], yaw: yaw, hx: hx, hz: hz, y0: lo, y1: hi, mat: 'metal' }, o)); }
    for (i = 0; i < n; i++) {
      var up = i % 2 ? -1 : 1, lane = i % 2 ? 0.53 : 1.47, lo = y0 + i * h, p = at(0, lane); L.add('fsflight', p[0], p[1], yaw + (up < 0 ? PI : 0), { y: lo, sy: h / RISE });
      L.solid({ x: p[0], z: p[1], yaw: yaw + up * HP, hx: 0.47, hz: RUN + 0.02, y0: i ? lo - 0.15 : lo - 0.1, y1: lo + h, ramp: [f + lo, f + lo + h], mat: 'metal', see: true });
      p = at(up * (RUN + 0.5), 0); L.add(up > 0 ? 'fslandr' : 'fslandl', p[0], p[1], yaw, { y: lo + h }); solid(up * (RUN + 0.5), 1, 0.52, 1, lo + h - 0.12, lo + h, { deck: true, see: true });
    }
    var R = { see: true, thru: true, kind: 'balustrade' }; solid(0, 1, RUN - 0.35, 0.02, y0 + 0.4, y1 + 1, R); solid(0, 2.0, RUN, 0.02, y0, y1 + 1, R);
    solid(RUN + 0.5, 2.0, 0.5, 0.02, y0 + h, y1 + 1, R); solid(RUN + 1.04, 1, 0.02, 1, y0 + h, y1 + 1, R); if (n > 1) { solid(-RUN - 0.5, 2.0, 0.5, 0.02, y0 + 2 * h, y1 + 1, R); solid(-RUN - 1.04, 1, 0.02, 1, y0 + 2 * h, y1 + 1, R); }
  };
  // ---- wooden steps up to the top of a low wall; (x, z) on the wall's face, yaw away from the wall, h: from this roof to the wall's top
  mk.def('roofstep', [function (g) { box(g, 0, 0.97, 0, 1.1, 0.06, 0.34, WOOD, 'wood'); [-0.46, 0.46].forEach(function (x) { box(g, x, 0.47, 0, 0.06, 0.94, 0.28, sc(WOOD, 0.7), 'wood'); }); }], [90], { rad: 0.8, cy: 0.5, cast: 0 });
  function over(L, x, z, yaw, y, h) {   // (walked as a slope: a body is wider than one tread)
    var m = Math.max(1, Math.round(h / 0.3) - 1), r = Math.max(0.75, h * 1.1), a = Math.sin(yaw), b = Math.cos(yaw), f = L.floor(L.at(x, z, 0)) + y, k, d;
    for (k = 1; k <= m; k++) { d = r * (1 - k / (m + 1)) - 0.02; L.add('roofstep', x + a * d, z + b * d, yaw, { y: y, sy: h * k / (m + 1), solid: false }); }
    L.solid({ x: x + a * r / 2, z: z + b * r / 2, yaw: yaw + PI, hx: 0.55, hz: r / 2, y0: y - 0.1, y1: y + h, ramp: [f, f + h], mat: 'wood', see: true });
  }

  // ---- things
  mk.def('planksway', [function (g) { [-0.24, 0.24].forEach(function (x, i) { G3.panel(g, [x - 0.22, 0.05, 2.7], [x + 0.22, 0.05, 2.7], [x + 0.22, 3.15, -2.7], [x - 0.22, 3.15, -2.7], sc(WOOD, i ? 1.1 : 0.9), 'wood'); G3.panel(g, [x - 0.22, 3.09, -2.7], [x + 0.22, 3.09, -2.7], [x + 0.22, -0.01, 2.7], [x - 0.22, -0.01, 2.7], sc(WOOD, 0.6), 'wood'); }); for (var i = 0; i < 12; i++) { var z = -2.4 + i * 0.44; box(g, 0, 0.09 + (2.7 - z) * 3.1 / 5.4, z, 0.8, 0.035, 0.05, sc(WOOD, 0.75), 'wood'); } [-0.5, 0.5].forEach(function (x) { bar(g, [x, 4.05, -2.7], [x, 0.95, 2.7], 0.014, 4, Y.rgb('#c9b78c')); [[3.1, -2.7], [0, 2.7]].forEach(function (p) { bar(g, [x, p[0] - 0.5, p[1]], [x, p[0] + 1, p[1]], 0.03, 5, sc(WOOD, 0.8), 'wood'); }); }); }], [220], { rad: 3.6, cy: 1.7, cast: 0 });
  function lantern(on) { return function (g) { var c = sc(RED, on ? 0.75 : 0.45); bar(g, [0, 0.33, 0], [0, 0.6, 0], 0.006, 3, BLK); G3.lathe(g, 0, 0, [[0.1, -0.2], [0.2, -0.12], [0.25, 0], [0.2, 0.12], [0.1, 0.2]], 10, c, on ? 'glow' : 'dull'); [-0.22, 0.24].forEach(function (y) { G3.lathe(g, 0, 0, [[0.1, y - 0.03], [0.1, y + 0.03], [0, y + 0.03]], 8, GOLD, 'paint'); }); bar(g, [0, -0.22, 0], [0, -0.42, 0], 0.012, 4, GOLD); }; }
  mk.def('lanternlit', [lantern(1)], [90], { rad: 0.6, cy: 0, cast: -1 }); mk.def('lanterndark', [lantern(0)], [90], { rad: 0.6, cy: 0, cast: -1 });
  mk.def('fusebox', [function (g) { box(g, 0, 1.45, 0.1, 0.62, 0.85, 0.2, GREY, 'paint'); box(g, 0.27, 1.45, 0.215, 0.05, 0.16, 0.03, BLK, 'dull'); [-0.18, 0, 0.18].forEach(function (x, i) { bar(g, [x, 1.88, 0.08], [x, 3.2 + i * 0.4, 0.05], 0.02, 5, GAL); }); bar(g, [0, 0, 0.08], [0, 1.04, 0.08], 0.03, 5, GAL); }], [70], { rad: 1.7, cy: 1.8, cast: -1 });
  mk.def('pigeonloft', [function (g) { [[-1.3, -0.6], [1.3, -0.6], [-1.3, 0.6], [1.3, 0.6]].forEach(function (p) { box(g, p[0], 0.25, p[1], 0.1, 0.5, 0.1, WOOD, 'wood'); }); box(g, 0, 0.52, 0, 2.8, 0.06, 1.4, WOOD, 'wood'); box(g, 0, 1.3, -0.66, 2.8, 1.5, 0.05, TEAL, 'wood'); [-1.37, 0, 1.37].forEach(function (x) { box(g, x, 1.3, 0, 0.05, 1.5, 1.35, TEAL, 'wood'); }); box(g, 0, 2.1, 0, 3.1, 0.07, 1.7, sc(GREY, 0.7), 'galv');
    box(g, -0.68, 1.1, 0.3, 1.3, 0.04, 0.6, WOOD, 'wood'); box(g, 0.68, 1.4, 0.3, 1.3, 0.04, 0.6, WOOD, 'wood'); for (var i = 0; i < 15; i++) if (i !== 7) bar(g, [-1.32 + i * 0.189, 0.55, 0.66], [-1.32 + i * 0.189, 2.06, 0.66], 0.008, 3, GAL); [[-0.95, 1.12], [-0.4, 0.55], [0.4, 1.42], [0.85, 1.42], [1.1, 0.55]].forEach(function (p, i) { var c = Y.rgb(i % 2 ? '#8d939c' : '#d9d6cf'); G3.lathe(g, p[0], 0.35, [[0.02, p[1]], [0.085, p[1] + 0.08], [0.06, p[1] + 0.18], [0.045, p[1] + 0.27], [0, p[1] + 0.3]], 7, c, 'dull'); }); }], [160], { rad: 1.9, cy: 1.2, cast: 0 }, { hx: 1.4, hz: 0.7, h: 2.1, mat: 'wood', cover: true });
  mk.def('radiomast', [function (g) { var i; bar(g, [0, 0, 0], [0, 7.5, 0], 0.035, 7, GAL); for (i = 0; i < 6; i++) { var L = 1.25 - i * 0.14; bar(g, [-L, 6.9, i * 0.32 - 0.8], [L, 6.9, i * 0.32 - 0.8], 0.012, 4, GAL); } bar(g, [0, 6.9, -0.9], [0, 6.9, 0.95], 0.02, 5, GAL); [[1.3, 0.9], [-1.4, 0.7], [0.1, -1.5]].forEach(function (p) { bar(g, [0, 5.4, 0], [p[0], 0.05, p[1]], 0.007, 3, GAL); }); G3.lathe(g, 0.35, 0, [[0.02, 5.2], [0.38, 5.32], [0.4, 5.34], [0.02, 5.24]], 14, sc(GAL, 1.1), 'paint'); bar(g, [0, 5.25, 0], [0.35, 5.25, 0], 0.02, 4, GAL); bar(g, [0.06, 6.8, 0], [0.09, 0.1, 0], 0.012, 4, BLK); }], [260], { rad: 4, cy: 3.8, cast: 0 }, { hx: 0.06, hz: 0.06, h: 7, see: true });
  mk.def('radiodesk', [function (g) { box(g, 0, 0.72, 0, 2.1, 0.05, 0.75, WOOD, 'wood'); [-0.85, 0.85].forEach(function (x) { box(g, x, 0.35, 0, 0.42, 0.7, 0.6, Y.rgb('#58686b'), 'paint'); [0.18, 0.4, 0.6].forEach(function (y) { box(g, x, y, 0.31, 0.12, 0.02, 0.02, GAL, 'galv'); }); });
    [[-0.7, 0.5, 0.3, '#2c3337'], [-0.12, 0.56, 0.42, '#4a4f45'], [0.52, 0.44, 0.24, '#23282b']].forEach(function (b, i) { box(g, b[0], 0.745 + b[2] / 2, -0.12, b[1], b[2], 0.36, Y.rgb(b[3]), 'paint'); box(g, b[0] - b[1] * 0.18, 0.745 + b[2] * 0.68, 0.07, b[1] * 0.45, b[2] * 0.3, 0.02, i === 1 ? Y.rgb('#7dffb0') : Y.rgb('#ffcf7a'), 'glow'); [0, 1, 2].forEach(function (j) { box(g, b[0] - b[1] * 0.3 + j * b[1] * 0.3, 0.745 + b[2] * 0.24, 0.08, 0.05, 0.05, 0.04, GAL, 'steel'); }); });
    G3.lathe(g, 0.92, 0.1, [[0.09, 0.745], [0.09, 0.765], [0.015, 0.78], [0.015, 1.1], [0.1, 1.12], [0.13, 1.2], [0.06, 1.28], [0, 1.28]], 10, GOLD, 'paint'); [[-0.4, 0.24], [0.2, 0.22]].forEach(function (p) { box(g, p[0], 0.752, p[1], 0.21, 0.012, 0.28, mk.WHITE, 'dull'); }); }], [90], { rad: 1.4, cy: 0.6, cast: 0 }, { hx: 1.05, hz: 0.38, h: 0.8, mat: 'wood', cover: true });
  mk.def('roofsofa', [function (g) { var c = Y.rgb('#7a5a34'); box(g, 0, 0.24, 0, 1.9, 0.3, 0.8, sc(c, 0.7), 'dull'); box(g, 0, 0.62, -0.34, 1.9, 0.62, 0.2, c, 'dull'); [-0.94, 0.94].forEach(function (x) { box(g, x, 0.42, 0, 0.2, 0.62, 0.84, c, 'dull'); }); [-0.43, 0.43].forEach(function (x) { box(g, x, 0.45, 0.07, 0.82, 0.16, 0.62, sc(c, 1.2), 'dull'); }); box(g, 0.5, 0.62, -0.1, 0.4, 0.34, 0.12, Y.rgb('#a33d30'), 'dull', -0.3); }], [80], { rad: 1.2, cy: 0.5, cast: 0 }, { hx: 0.98, hz: 0.42, h: 0.9, mat: 'wood', cover: true });
  mk.def('rooftarp', [function (g) { var c = Y.rgb('#2f6f9a'), N = 6, i; [[-1.9, 1.5, 2.2], [1.9, 1.5, 2.25], [-1.9, -1.5, 2.7], [1.9, -1.5, 2.65]].forEach(function (p) { bar(g, [p[0], 0, p[1]], [p[0], p[2] + 0.1, p[1]], 0.03, 5, WOOD, 'wood'); }); for (i = 0; i < N; i++) { var a = i / N, b = (i + 1) / N, h = function (u) { return 2.7 - 0.5 * u - 0.22 * Math.sin(u * PI); }, z = function (u) { return -1.55 + 3.1 * u; }; G3.panel(g, [-2, h(b), z(b)], [2, h(b), z(b)], [2, h(a), z(a)], [-2, h(a), z(a)], c, 'dull'); G3.panel(g, [2, h(b) - 0.01, z(b)], [-2, h(b) - 0.01, z(b)], [-2, h(a) - 0.01, z(a)], [2, h(a) - 0.01, z(a)], sc(c, 0.7), 'dull'); } }], [150], { rad: 2.9, cy: 1.4, cast: 0 });
  function text(c, s, x, y, size, col, o) { o = o || {}; c.font = (o.w || 700) + ' ' + size + 'px ' + (o.f || FN); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, o.max); }
  Y.pic('kitchendoor', 180, 330, function (c, w, h) { c.fillStyle = '#33564b'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1f362f'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = '#ffd48a'; c.fillRect(42, 36, 96, 74); c.fillStyle = 'rgba(80,50,20,0.35)'; c.fillRect(42, 78, 96, 32); c.strokeStyle = '#1f362f'; c.lineWidth = 5; c.strokeRect(42, 36, 96, 74); c.fillStyle = '#e9e2cf'; c.fillRect(34, 136, 112, 62); text(c, 'KITCHEN', w / 2, 154, 23, '#8f1f14'); text(c, 'Ring twice', w / 2, 180, 18, '#333', { w: 500 }); c.fillStyle = '#8d9390'; c.fillRect(0, 288, w, 34); c.fillRect(150, 190, 12, 34); });
  Y.pic('fennsign', 260, 110, function (c, w, h) { c.fillStyle = '#7b6242'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(40,25,10,0.5)'; c.lineWidth = 2; [28, 55, 83].forEach(function (y) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }); text(c, 'KNOCK FIRST', w / 2, 38, 38, '#f4ead2'); text(c, 'the pigeons are on the air', w / 2, 78, 21, '#f4ead2', { w: 500 }); });
  Y.pic('roofwork', 240, 120, function (c, w, h) { c.fillStyle = '#e07a1f'; c.fillRect(0, 0, w, h); text(c, 'ROOF WORKS', w / 2, 38, 37, '#1b1b1b'); text(c, 'Finishing spring 2009', w / 2, 80, 23, '#1b1b1b', { w: 500 }); });

  // ---- the alley and Fenn's roof: x = 0, z = 0 is on the alley's north wall, +x east, +z south
  RP.Sets.define('noodle', {
    x: 1266.52, z: 4659.42, yaw: 0.1566, y: 0.15, r: 24, area: [[-11, 0], [18, 0], [18, 2.2], [-11, 2.2]],
    spots: { alley: [-9.4, 1.2, HP], door: [-6.2, 0.75, 0], fuse: [-8.6, 0.6, PI], stair0: [-4.6, 1.2, -HP], stair1: [2.4, 1.4, -HP, 3.43], stair2: [-2.4, 0.9, HP, 6.86], stair3: [2.4, 0.9, -HP, 10.29], roof: [-8.2, -9.6, 0, 16.97], knock: [-7.2, -7.6, -2.6, 16.97] },
    build: function (L, S) {
      var T = 16.25, F = 16.97, W = 17.17, i; RP.Stairs(L, 0, 0, 0, 0, W, 5);
      // the alley
      L.sign('kitchendoor', -6.2, 0.02, 0.02, 1.15, 2.1, 0); L.add('walllamp', -6.2, 0.02, 0, { y: 2.55 }); L.add('fusebox', -8.6, 0, 0); L.add('dumpster', 5.6, 1.0, 0.05); L.add('dumpster', 8.4, 1.6, PI + 0.04); L.add('bags', 11, 0.7, 0.4); L.add('bags', 13.4, 1.7, 2.2); L.add('pallets', 11.8, 1.6, 0.2); [[-4.9, 0.4], [-7.5, 0.42], [6.9, 0.5]].forEach(function (p, k) { L.add('crate', p[0], p[1], k * 0.3, { s: 0.62, y: 0 }); });
      L.paint('oil', 6, 1.2, 2.4, 1.8, 0.3, { p: 0.6 }); L.paint('oil', -5, 1.2, 1.6, 1.6, 1, { p: 0.6 });
      S.lit = []; S.out = []; for (i = 0; i < 7; i++) { var x = -9.4 + i * 1.05, y = 4.55 - 0.3 * Math.sin(i / 6 * PI); S.lit.push(L.add('lanternlit', x, 1.05 + (i % 2) * 0.2, 0, { y: y })); S.out.push(L.add('lanterndark', x, 1.05 + (i % 2) * 0.2 + 500, 0, { y: y })); } L.lamp(-8.2, 1.1, 0, 0, 4.2, 8, 0.5, true); L.lamp(-4.4, 1.1, 0, 0, 4.2, 8, 0.45, true); L.lamp(9, 1.2, 0, 0, 3.4, 7, 0.3, true);
      // off the stairs onto the roof, and over the wall to the corner roof
      over(L, 2.4, -0.24, PI, T, W - T); over(L, -3.74, -8, HP, T, 1.75); over(L, -3.98, -8, -HP, F, T + 1.75 - F);
      L.add('roofstep', -3.86, -8, HP, { y: F, sy: T + 1.75 - F, solid: false }); L.solid({ x: -3.86, z: -8, yaw: HP, hx: 0.55, hz: 0.16, y0: F, y1: T + 1.75, mat: 'wood', see: true });   // (a landing of our own between the two flights: the houses here have been rebuilt without the wall that was there)
      L.add('washing', 4.5, -8.4, 0.3, { y: T }); L.add('planter', 0.4, -11.6, 0.05, { y: T }); L.add('planter', 3.4, -11.7, -0.04, { y: T }); L.add('stairhouse', 8.6, -9.6, PI + HP, { y: T, sy: 0.82 }); L.add('duct', -0.6, -4.4, 0.1, { y: T }); L.add('airbox', 7.8, -3.4, 0.02, { y: T }); L.add('foldchair', 1.9, -9.8, 0.6, { y: T });
      // Fenn's: a tarpaulin, a desk that listens to everybody, a loft of pigeons, a mast
      L.add('rooftarp', -8.4, -11.2, 0, { y: F }); L.add('radiodesk', -8.4, -11.9, 0, { y: F }); L.add('foldchair', -8.6, -10.9, PI + 0.2, { y: F }); L.add('radiomast', -5.6, -12.2, 0.4, { y: F }); L.add('pigeonloft', -9.4, -2.6, PI + 0.06, { y: F }); L.add('roofsofa', -10.3, -7.2, HP + 0.06, { y: F }); L.add('crate', -8.9, -7.1, 0.2, { y: F, s: 0.55 }); L.add('crate', -5.0, -10.4, 0.1, { y: F }); L.add('crate', -5.0, -10.4, 0.5, { y: F + 1, s: 0.7 });
      L.add('post', -5.1, -7.0, 0, { y: F, sy: 0.55, solid: false }); L.sign('fennsign', -5.1, F + 1.1, -6.94, 1.0, 0, 0); L.add('wbulbs', -10.8, -9.65, 0, { y: F - 0.6 }); L.lamp(-8.4, -10.9, 0, 0, F + 2.3, 7, 0.8, true); L.lamp(-8.4, -7, 0, 0, F + 2.6, 8, 0.45, true); L.lamp(4.5, -9, 0, 0, T + 2.6, 8, 0.35, true);
      L.paint('patch', -8.4, -10.6, 4.6, 3.6, 0.02, { y: F + 0.012, c: '#8a4536' }); L.paint('patch', 3, -6, 5, 3, 0.1, { y: T + 0.012, c: '#5d5f60' }); for (i = 0; i < 4; i++) L.paint('cracks', -8 + i * 5, -4 - (i % 2) * 6, 5, 5, i, { y: (i ? T : F) + 0.012, p: 0.4 });
      S.all = L.lit; S.dark = false;
      S.power = function (on) { if (S.dark === !on) return; S.dark = !on; L.lit = on ? S.all : S.all.slice(-3, -1); for (var k = 0; k < S.lit.length; k++) { L.slide(S.lit[k], 0, on ? -500 : 500); L.slide(S.out[k], 0, on ? 500 : -500); } };
    },
    start: function (S) { S.power(true); }, on: { lights: function (S, id, on) { if (id === 'noodle') S.power(!!on); } }
  });
  // ---- the way over: in the world's own directions, x = 1293, z = 4655 in the middle, heights from the road
  RP.Sets.define('roofline', {
    x: 1293, z: 4655, yaw: 0, y: 0, r: 32, area: [[0, 0], [0, 0.01], [0.01, 0]], roof: [[-36, -14], [26, -14], [26, 11], [-36, 11]], spots: { planks: [2.6, 1.6, HP, 23.0], over: [14, 5.8, HP, 17.6], low: [17, -2, 0, 8.0] },
    build: function (L, S) {
      var a = 1.727, X = -8.5, Z = -3; over(L, -23.72, -2.38, a - PI, 16.28, 0.86); over(L, -23.48, -2.42, a, 16.2, 0.94); over(L, X - 0.12, Z, a - PI, 16.2, 1.4); over(L, X + 0.12, Z, a, 16.8, 0.8);   // (its yaw 1.727 looks east)
      RP.Stairs(L, -0.57, 4.2, 1.675 - PI, 16.8, 23.9, 2); over(L, -0.45, 1.8, 1.675, 23.0, 0.9);
      // the middle house is 23 m high: one flight down its far wall to a landing, and from there a pair of planks over the gap
      var w = 1.676, X1 = 5.02, Z1 = 3.7, at = function (a, b) { return [X1 + a * Math.cos(w) + b * Math.sin(w), Z1 + b * Math.cos(w) - a * Math.sin(w)]; }, p = at(2.4, -0.02), D = 20.5;
      over(L, p[0], p[1], w + PI, 23.0, 0.9); RP.Stairs(L, X1, Z1, w, D, 23.9, 1); p = at(-2.4, 0); L.add('fslando', p[0], p[1], w, { y: D }); p = at(-2.4, 1); L.solid({ x: p[0], z: p[1], yaw: w, hx: 0.52, hz: 1, y0: D - 0.12, y1: D, mat: 'metal', deck: true, see: true }); p = at(-2.94, 1); L.solid({ x: p[0], z: p[1], yaw: w, hx: 0.02, hz: 1, y0: D, y1: D + 1, mat: 'metal', see: true, thru: true, kind: 'balustrade' });
      p = at(-2.4, 4.6); L.add('planksway', p[0], p[1], w, { y: 17.6, sy: 0.92 }); L.solid({ x: p[0], z: p[1], yaw: w, hx: 0.48, hz: 2.7, y0: 17.5, y1: D, ramp: [D, 17.65], mat: 'wood', see: true });
      RP.Stairs(L, 18.5, 3.06, 0.104 - PI, 8.0, 18.5, 3); over(L, 16.05, 3.36, 0.104, 17.6, 0.9);
      // what people keep up here
      L.add('lounger', -5.6, -5.5, 0.3, { y: 16.8 }); L.add('lounger', -4.4, -5.4, 0.45, { y: 16.8 }); L.add('parasol', -5.0, -4.3, 0, { y: 16.8 }); L.add('grill', -6.0, 5.6, 0.4, { y: 16.8 }); L.add('washing', 13.5, 8.1, 0.1, { y: 17.6 }); L.add('crate', 10.8, 9.4, 0.3, { y: 17.6 }); L.add('airbox', 20, 7.6, 0.1, { y: 17.6 });
      L.add('duct', 15.5, -6, 0.1, { y: 8 }); L.add('airbox', 17.8, -9.2, 0.1, { y: 8 }); L.add('airbox', 14.6, -9.9, 0.1, { y: 8 }); L.add('pallet', 14.9, -1.5, 0.3, { y: 8 });
      L.lamp(-5, -4, 0, 0, 19.3, 8, 0.4, true); L.lamp(4, 3, 0, 0, 25.7, 7, 0.4, true); L.lamp(6.6, 5.5, 0, 0, 22.8, 7, 0.35, true); L.lamp(12, 6, 0, 0, 20.2, 7, 0.4, true); L.lamp(17, -2, 0, 0, 10.8, 8, 0.4, true);
    }
  });
  RP.Sets.define('roofdown', {
    x: 1314.92, z: 4650, yaw: 1.677, y: 0.15, r: 9, area: [[-3.4, 0], [3.4, 0], [3.4, 2.4], [-3.4, 2.4]], clear: [[-4.4, 0], [4.4, 0], [4.4, 3.2], [-4.4, 3.2]], spots: { end: [-4.6, 1.4, -HP] },
    build: function (L) { RP.Stairs(L, 0, 0, 0, 0, 8.65, 3); over(L, 2.4, -0.24, PI, 7.85, 0.8); L.sign('roofwork', 0, 1.3, 2.06, 1.5, 0, 0); L.sign('roofwork', 0, 1.3, 2.04, 1.5, 0, PI); L.add('coney', -3.5, 2.1, 0); L.add('coney', 3.6, 2.0, 0.4); L.add('walllamp', -3.4, 0.03, 0, { y: 3.1 }); }
  });
})();
