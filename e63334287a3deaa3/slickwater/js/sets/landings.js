/*
 * The working edge of the rivers: the ferry landings (all shut: the game ends at the water) and the old piers of which only the posts are left.
 *   sets 'ferryHook', 'ferry20'                 the wide barges at Corlears Hook and Stuyvesant Cove, which the map has as land (the one at East 34th Street is East Side's)
 *   sets 'ferryWall', 'ferryCove', 'ferry39'    a barge on four steel posts, its roof, a gangway with a locked gate, a ferry of our own drawing alongside
 *   sets 'posts0' ...                                                 rows of rotten pilings standing in the water
 * In a landing's own frame the quay's edge is z = 0 and +z goes out over the water; heights are from the quay (0.15), the water is at W.
 */
(function () {
  'use strict';
  var Y = RP.Yard, S = RP.Shape, mk = Y.make, B = RP.Boatyard, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, W = -2.05, D = -0.85;   // W: the water, D: the barge's deck
  var WH = Y.rgb('#d9d8d2'), BL = Y.rgb('#1d4d7c'), ST = Y.rgb('#6d7376'), YE = Y.rgb('#d9a21b'), GL = [0.02, 0.026, 0.03];

  // the barge: 30 m long, 9 deep, from z = 0 (its side to the land) to 9; y = 0 is its deck
  mk.def('ferrybarge', [0, 1].map(function (d) { return function (g) {
    var i, s; box(g, 0, -0.75, 4.5, 30, 1.4, 9, sc(ST, 0.45), 'paint'); box(g, 0, -0.03, 4.5, 30, 0.06, 9, sc(ST, 0.75), 'steel'); [[0.12, 1], [8.88, 1]].forEach(function (z) { box(g, 0, 0.012, z[0], 29.6, 0.02, 0.16, YE, 'paint'); });
    [-14.2, 14.2].forEach(function (x) { [-0.5, 9.5].forEach(function (z) { bar(g, [x, -6, z], [x, 4.6, z], 0.38, d ? 7 : 14, sc(ST, 0.62), 'steel'); S.lathe(g, x, z, [[0.4, 4.6], [0, 5.1]], d ? 7 : 14, WH, 'paint'); if (!d) box(g, x, 0.25, z + (z < 0 ? 0.2 : -0.2), 1.1, 0.5, 0.9, YE, 'paint'); }); });
    // the roof on its posts, a blue edge, lamps under it
    for (i = -2; i <= 2; i++) [2.2, 6.2].forEach(function (z) { bar(g, [i * 5.4, 0, z], [i * 5.4, 2.9, z], 0.07, d ? 4 : 8, WH, 'paint'); }); box(g, 0, 3.0, 4.2, 24, 0.16, 6, WH, 'paint'); box(g, 0, 3.0, 7.23, 24.1, 0.42, 0.06, BL, 'paint'); box(g, 0, 3.0, 1.17, 24.1, 0.42, 0.06, BL, 'paint'); [-1, 1].forEach(function (s) { box(g, s * 12.03, 3.0, 4.2, 0.06, 0.42, 6.1, BL, 'paint'); }); for (i = -2; i < 2; i++) box(g, i * 5.4 + 2.7, 2.89, 4.2, 1.6, 0.06, 0.2, mk.LAMP, 'glow');
    // glass along the land side, benches, rails, tyres to lie against
    for (i = -2; i < 2; i++) if (i !== -1 && i !== 0) { box(g, i * 5.4 + 2.7, 1.3, 2.2, 5.0, 1.9, 0.03, sc(BL, 0.35), 'gloss'); box(g, i * 5.4 + 2.7, 0.45, 2.8, 3.4, 0.06, 0.45, mk.WOOD, 'wood'); [-1.4, 1.4].forEach(function (x) { box(g, i * 5.4 + 2.7 + x, 0.22, 2.8, 0.08, 0.44, 0.4, mk.DARK, 'dull'); }); }
    [-1, 1].forEach(function (s) { [0.55, 1.05].forEach(function (y) { bar(g, [s * 14.85, y, 0.3], [s * 14.85, y, 8.7], 0.025, d ? 3 : 5, mk.GALV, 'galv'); bar(g, [s * 14.85, y, 0.15], [s * 2.0, y, 0.15], 0.025, d ? 3 : 5, mk.GALV, 'galv'); }); if (!d) for (i = 0; i < 5; i++) { bar(g, [s * 14.85, 0, 0.3 + i * 2.1], [s * 14.85, 1.05, 0.3 + i * 2.1], 0.03, 5, mk.GALV, 'galv'); bar(g, [s * (2 + i * 3.2), 0, 0.15], [s * (2 + i * 3.2), 1.05, 0.15], 0.03, 5, mk.GALV, 'galv'); } });
    if (!d) for (i = -6; i <= 6; i++) { var A = [], k; for (k = 0; k <= 10; k++) A.push([i * 2.2 + Math.cos(k * PI / 5) * 0.34, -0.55 + Math.sin(k * PI / 5) * 0.34, 9.12]); S.tube(g, A, 0.12, 6, mk.RUBBER, 'dull'); }
  }; }), [60, 460], { rad: 17, cy: 1, cast: 1 });
  // the gangway: 13 m, from the quay (y = 0) down to the barge
  mk.def('gangway', [0, 1].map(function (d) { return function (g) {
    var L = 13, n = d ? 4 : 9, i, y = function (z) { return D * z / L; }; S.panel(g, [-1.3, 0.03, 0], [-1.3, 0.03 + D, L], [1.3, 0.03 + D, L], [1.3, 0.03, 0], sc(mk.GALV, 0.8), 'galv'); S.panel(g, [1.3, -0.12, 0], [1.3, -0.12 + D, L], [-1.3, -0.12 + D, L], [-1.3, -0.12, 0], ST, 'dull');
    [-1.35, 1.35].forEach(function (x) { [[0, 0.09], [1.2, 0.05]].forEach(function (r) { bar(g, [x, r[0], 0], [x, r[0] + D, L], r[1], d ? 4 : 7, WH, 'paint'); }); for (i = 0; i <= n; i++) { var z = L * i / n; bar(g, [x, y(z), z], [x, y(z) + 1.2, z], 0.035, 4, WH, 'paint'); if (i < n) { var z1 = L * (i + 1) / n; bar(g, [x, y(z) + (i % 2 ? 1.2 : 0), z], [x, y(z1) + (i % 2 ? 0 : 1.2), z1], 0.025, 4, WH, 'paint'); } } });
  }; }), [40, 300], { rad: 7.5, cy: 0, cast: 1 });
  // its gate on the quay: two posts, a barred gate, a beam for the board
  mk.def('ferrygate', [0, 1].map(function (d) { return function (g) {
    [-1.75, 1.75].forEach(function (x) { box(g, x, 1.75, 0, 0.22, 3.5, 0.22, BL, 'paint'); box(g, x, 0.1, 0, 0.42, 0.2, 0.42, mk.CONC, 'stone'); }); box(g, 0, 3.3, 0, 7.0, 0.95, 0.16, BL, 'paint'); box(g, 0, 0.18, 0, 3.2, 0.06, 0.06, mk.GALV, 'galv'); box(g, 0, 2.1, 0, 3.2, 0.06, 0.06, mk.GALV, 'galv'); for (var i = 0; i < (d ? 9 : 22); i++) { var x = -1.55 + 3.1 * i / (d ? 8 : 21); bar(g, [x, 0.18, 0], [x, 2.1, 0], 0.014, d ? 3 : 5, mk.GALV, 'galv'); } if (!d) box(g, 0.1, 1.1, 0.06, 0.16, 0.2, 0.07, YE, 'paint');
  }; }), [30, 260], { rad: 3.8, cy: 1.8, cast: 1 }, { hx: 1.8, hz: 0.14, h: 2.2, mat: 'metal', see: true, thru: true });
  // the ferry: 26 m, bow at +z, waterline y = 0
  mk.def('ferryboat', [0, 1, 2].map(function (d) { return function (g) {
    var A = B.hull(g, 26, 7.2, 1.5, 2.1, 1.6, d ? d > 1 ? 6 : 11 : 20, WH, sc(ST, 0.9)), i, s; [-1, 1].forEach(function (s) { box(g, s * 3.5, 1.15, -4, 0.06, 0.34, 17, BL, 'gloss'); });
    B.house(g, -11.4, 7.6, 3.15, 0.62, 1.5, 4.05, 1.5, WH, 0.36, 0.8, true); box(g, 0, 4.12, -2.6, 6.5, 0.12, 18.4, WH, 'paint'); B.house(g, 0.2, 4.6, 1.75, 0.72, 4.18, 6.2, 0.9, WH, 0.4, 0.84); box(g, 0, 6.26, 2.0, 3.9, 0.1, 4.4, BL, 'paint');
    if (d < 2) { [-1, 1].forEach(function (s) { [0.55, 1.1].forEach(function (y) { bar(g, [s * 3.1, 4.18 + y, -11.6], [s * 3.1, 4.18 + y, 0], 0.025, 4, mk.GALV, 'galv'); }); for (i = 0; i < 7; i++) bar(g, [s * 3.1, 4.18, -11.6 + i * 1.9], [s * 3.1, 5.28, -11.6 + i * 1.9], 0.025, 3, mk.GALV, 'galv'); }); bar(g, [-3.1, 5.28, -11.6], [3.1, 5.28, -11.6], 0.025, 4, mk.GALV, 'galv'); for (i = 0; i < 5; i++) [-1.4, 1.4].forEach(function (x) { box(g, x, 4.6, -10 + i * 1.8, 2.0, 0.07, 0.42, BL, 'plastic'); box(g, x, 4.88, -10.2 + i * 1.8, 2.0, 0.42, 0.05, BL, 'plastic'); }); }
    bar(g, [0, 6.3, 1.4], [0, 9.4, 1.0], 0.07, d ? 4 : 7, WH, 'paint'); box(g, 0, 8.2, 1.3, 1.9, 0.12, 0.16, WH, 'paint'); if (!d) { box(g, 0, 9.5, 1.0, 0.14, 0.14, 0.14, mk.LAMP, 'glow'); S.lathe(g, 0.9, 3.4, [[0.26, 6.3], [0.32, 6.42], [0.26, 6.6], [0, 6.68]], 10, WH, 'gloss'); [-1, 1].forEach(function (s) { S.tube(g, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (k) { return [s * 3.13, 4.75 + Math.sin(k * PI / 4) * 0.34, -5.7 + Math.cos(k * PI / 4) * 0.34]; }), 0.07, 5, mk.ORANGE, 'plastic'); }); }
  }; }), [30, 110, 520], { rad: 14, cy: 3, cast: 1 }, { hx: 3.5, hz: 12.4, h: 4, mat: 'metal' });

  var FN = '"Helvetica Neue", Arial, sans-serif'; function text(c, s, x, y, size, col, max, w) { c.font = (w || 700) + ' ' + size + 'px ' + FN; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, max); }
  Y.pic('noboats', 200, 150, function (c, w, h) { c.fillStyle = '#efe9d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#a3271d'; c.fillRect(0, 0, w, 40); text(c, 'NO BOATS TODAY', w / 2, 21, 21, '#efe9d8', 188); ['The river is closed.', 'Yes, all of it.', 'Try again tomorrow.'].forEach(function (s, i) { text(c, s, w / 2, 64 + i * 27, 18, '#222', 184, 600); }); });
  //            x, z, yaw out over the water, what its board says, with a boat or not
  var ALL = { ferryWall: [1343.6, 6180, 1.196, 'WALL STREET', 1], ferryCove: [-109.7, 5290, -1.212, 'BATTERY PARK CITY', 1], ferry39: [-1502.4, 488, -PI / 2, 'WEST 39TH STREET', 1] };
  Object.keys(ALL).forEach(function (n, i) {
    var o = ALL[n]; Y.pic(n, 420, 52, function (c, w, h) { c.fillStyle = '#1d4d7c'; c.fillRect(0, 0, w, h); text(c, 'HARBOR FERRY', 98, 27, 23, '#f0eee6', 180); c.fillStyle = '#d9a21b'; c.fillRect(200, 9, 3, h - 18); text(c, o[3], 310, 27, 21, '#f0eee6', 200); });
    RP.Sets.define(n, { x: o[0], z: o[1], yaw: o[2], y: 0.15, r: 30, area: [[-5, -5], [5, -5], [5, 2], [-5, 2]], clear: [[-5, -4], [5, -4], [5, 1], [-5, 1]], spots: { quay: [0, -9, 0] },
      build: function (L) {
        L.add('ferrygate', 0, -1.2, 0); L.sign(n, 0, 2.9, -1.32, 6.7, 0.83, PI); L.sign(n, 0, 2.9, -1.08, 6.7, 0.83, 0); L.sign('noboats', -0.75, 0.95, -1.27, 1.0, 0.75, PI); L.add('gangway', 0, -0.6, 0, { solid: false }); L.add('ferrybarge', 0, 12.4, 0, { y: D, solid: false });
        [-3, 3].forEach(function (x) { L.add('jersey', x * 1.25, -1.2, 0); });
        L.solid({ x: 0, z: 16.9, hx: 15, hz: 4.5, y0: W - 1, y1: D, mat: 'metal', deck: true }); L.solid({ x: 0, z: 5.9, hx: 1.35, hz: 6.5, y0: D - 0.4, y1: 0.03, ramp: [0.18, 0.18 + D], mat: 'metal', deck: true });
        if (o[4]) L.add('ferryboat', 2.5 - (i % 2) * 5, 12.4 + 9.3 + 3.75, i % 2 ? PI / 2 : -PI / 2, { y: W });
      } });
  });

  // ------------------------------------------------------------------ Corlears Hook: a barge as wide as a house under one white roof, 26 m out on a long gangway; both lie level with the quay (the map has them as land)
  // in its frame z = 0 is the quay's edge, the gangway runs along x = 1.8 to z = 26, the barge from -12.6 to 17.4 and 25.6 to 36.6 (New York State's aerial photograph of 2024)
  mk.def('hookbarge', [0, 1].map(function (d) { return function (g) {
    var i, n = d ? 4 : 8; box(g, 0, -1.15, 0, 31, 2.24, 12, sc(ST, 0.45), 'paint'); box(g, 0, -0.0, 0, 30.8, 0.05, 11.8, sc(ST, 0.8), 'steel'); box(g, 0, 0.03, 5.6, 30, 0.02, 0.18, YE, 'paint'); box(g, 0, -0.5, 6.05, 31, 0.3, 0.12, mk.RUBBER, 'dull');
    [-15.2, 15.2].forEach(function (x) { [-6.6, 6.6].forEach(function (z) { bar(g, [x, -6, z], [x, 5.4, z], 0.42, d ? 7 : 14, sc(ST, 0.62), 'steel'); S.lathe(g, x, z, [[0.44, 5.4], [0, 5.95]], d ? 7 : 14, WH, 'paint'); if (!d) box(g, x * 0.985, 0.3, z * 0.93, 1.2, 0.56, 0.9, YE, 'paint'); }); });
    for (i = -2; i <= 2; i++) [-4.2, 4.2].forEach(function (z) { bar(g, [i * 6, 0, z], [i * 6, 3.4, z], 0.09, n, WH, 'paint'); }); box(g, 0, 3.52, 0, 26.6, 0.18, 10.6, WH, 'paint'); [-5.32, 5.32].forEach(function (z) { box(g, 0, 3.5, z, 26.7, 0.5, 0.07, BL, 'paint'); }); [-13.32, 13.32].forEach(function (x) { box(g, x, 3.5, 0, 0.07, 0.5, 10.7, BL, 'paint'); }); if (!d) for (i = -2; i <= 2; i++) box(g, i * 6, 3.3, 0, 0.14, 0.24, 9.6, WH, 'paint');
    for (i = -2; i < 2; i++) [-2.2, 2.2].forEach(function (z) { box(g, i * 6 + 3, 3.4, z, 1.8, 0.06, 0.22, mk.LAMP, 'glow'); });
    [[-9, -3.4], [-3, 0.4], [9, -3.4], [9, 0.4], [-9, 0.4]].forEach(function (p) { box(g, p[0], 0.47, p[1], 3.6, 0.06, 0.46, mk.WOOD, 'wood'); [-1.5, 1.5].forEach(function (x) { box(g, p[0] + x, 0.23, p[1], 0.08, 0.46, 0.42, mk.DARK, 'dull'); }); }); [-9, 9].forEach(function (x) { box(g, x, 1.35, -4.2, 5.7, 2.0, 0.03, sc(BL, 0.35), 'gloss'); });
    [0.55, 1.05].forEach(function (y) { [-1, 1].forEach(function (s) { bar(g, [s * 15.3, y, -5.8], [s * 15.3, y, 5.6], 0.028, d ? 3 : 5, mk.GALV, 'galv'); }); bar(g, [-15.3, y, -5.8], [-2.9, y, -5.8], 0.028, d ? 3 : 5, mk.GALV, 'galv'); bar(g, [1.5, y, -5.8], [15.3, y, -5.8], 0.028, d ? 3 : 5, mk.GALV, 'galv'); }); if (!d) { for (i = 0; i < 7; i++) [-15.3, 15.3].forEach(function (x) { bar(g, [x, 0, -5.8 + i * 1.9], [x, 1.05, -5.8 + i * 1.9], 0.03, 5, mk.GALV, 'galv'); }); for (i = 0; i < 16; i++) { var x = -15.3 + i * 2.04; if (x < -2.8 || x > 1.4) bar(g, [x, 0, -5.8], [x, 1.05, -5.8], 0.03, 5, mk.GALV, 'galv'); } }
    if (!d) for (i = -6; i <= 6; i++) { var A = [], k; for (k = 0; k <= 10; k++) A.push([i * 2.3 + Math.cos(k * PI / 5) * 0.36, -0.75 + Math.sin(k * PI / 5) * 0.36, 6.14]); S.tube(g, A, 0.13, 6, mk.RUBBER, 'dull'); }
  }; }), [70, 520], { rad: 18, cy: 1.5, cast: 1 });
  mk.def('hookway', [0, 1].map(function (d) { return function (g) {
    var L = 24.6, n = d ? 6 : 16, i; box(g, 0, -0.22, L / 2, 4.3, 0.46, L, sc(mk.GALV, 0.72), 'galv'); [-2.1, 2.1].forEach(function (x) { [[0.08, 0.1], [1.35, 0.07]].forEach(function (r) { bar(g, [x, r[0], 0], [x, r[0], L], r[1], d ? 4 : 7, WH, 'paint'); }); for (i = 0; i <= n; i++) { var z = L * i / n, z1 = L * (i + 1) / n; bar(g, [x, 0, z], [x, 1.35, z], 0.045, 4, WH, 'paint'); if (i < n) bar(g, [x, i % 2 ? 1.35 : 0.08, z], [x, i % 2 ? 0.08 : 1.35, z1], 0.035, 4, WH, 'paint'); } });
    if (!d) for (i = 1; i < 24; i++) box(g, 0, 0.018, i, 4.0, 0.012, 0.06, sc(ST, 0.6), 'steel');
  }; }), [60, 420], { rad: 13, cy: 0.5, cast: 1 });
  // [x, z, yaw out, what its board says, where the gangway runs (x), how many lengths of it, the barge's middle x, z]
  var WIDE = { ferryHook: [3020.5, 4351, 0.59, 'CORLEARS HOOK', 1.8, 1, 2.4, 31.2], ferry20: [2286, 2034, 2.28, 'EAST 20TH STREET', -2.6, 2, -3.3, 57.3] };
  Object.keys(WIDE).forEach(function (n) {
    var o = WIDE[n], g = o[4], bx = o[6], bz = o[7], q = bz - 7.2, H = [[g - 4.3, -8], [g + 4.3, -8], [g + 4.3, 0.4], [g + 3, 0.4], [g + 3, q], [bx + 17, q], [bx + 17, bz + 7.8], [bx - 17, bz + 7.8], [bx - 17, q], [g - 3, q], [g - 3, 0.4], [g - 4.3, 0.4]];
    Y.pic(n, 420, 52, function (c, w, h) { c.fillStyle = '#1d4d7c'; c.fillRect(0, 0, w, h); text(c, 'HARBOR FERRY', 98, 27, 23, '#f0eee6', 180); c.fillStyle = '#d9a21b'; c.fillRect(200, 9, 3, h - 18); text(c, o[3], 310, 27, 21, '#f0eee6', 200); });
    RP.Sets.define(n, { x: o[0], z: o[1], yaw: o[2], y: 0.15, r: bz + 14, area: H, clear: H, spots: { quay: [g, -9, 0] }, build: function (L) {
      L.add('ferrygate', g, -0.3, 0); L.sign(n, g, 2.9, -0.42, 6.7, 0.83, PI); L.sign(n, g, 2.9, -0.18, 6.7, 0.83, 0); L.sign('noboats', g - 0.75, 0.95, -0.37, 1.0, 0.75, PI); [-3.75, 3.75].forEach(function (x) { L.add('jersey', g + x, -0.3, 0); });
      for (var i = 0; i < o[5]; i++) L.add('hookway', g, 1.2 + i * 24.6, 0, { solid: false }); L.add('hookbarge', bx, bz, 0, { solid: false }); L.add('ferryboat', bx + 2.6, bz + 10.4, PI / 2, { y: W });
      L.solid({ x: bx, z: bz, hx: 15.5, hz: 6, y0: -2.2, y1: 0.03, mat: 'metal', deck: true }); L.solid({ x: g, z: 1.2 + o[5] * 12.3, hx: 2.15, hz: o[5] * 12.3, y0: -0.4, y1: 0.03, mat: 'metal', deck: true });
    } });
  });
  if (RP.Parks && RP.Parks.add) RP.Parks.add('shore15', { noLine: function () { return true; } });   // (the map's railing round the barge would stand between it and the boat)

  // the lamps under a barge's roof light the deck at night: they join their tile's street lamps (night.js reads x, y, z, 2)
  RP.sys.add('landings', { order: 41, init: function () { RP.City.on('tile', function (t) {
    var l = [], k, o, q; for (k in WIDE) { o = RP.Sets.get(k); [-7, 7].forEach(function (u) { var p = RP.Sets.place(o, [WIDE[k][6] + u, WIDE[k][7]]); if (Math.floor(p.x / 256) * 256 === t.x0 && Math.floor(p.z / 256) * 256 === t.z0) l.push(p.x, 2.9, p.z, 2); }); } for (k in ALL) { o = RP.Sets.get(k); [-7, 7].forEach(function (u) { var p = RP.Sets.place(o, [u, 16.6]); if (Math.floor(p.x / 256) * 256 === t.x0 && Math.floor(p.z / 256) * 256 === t.z0) l.push(p.x, 2.0, p.z, 2); }); }
    if (l.length) { o = t.stLamps || []; q = new Float32Array(o.length + l.length); q.set(o); q.set(l, o.length); t.stLamps = q; }
  }); } });

  // ------------------------------------------------------------------ what is left of old piers: x, z of the shore's end, yaw out, how many rows out, how many across
  [[-1438, 1120, -PI / 2, 22, 5], [-1402, 1400, -1.45, 17, 7], [-692, 3140, -1.36, 24, 6], [-146, 4340, -1.28, 20, 5], [2648, 2320, 1.9, 15, 5], [3120, 3880, 1.75, 20, 6]].forEach(function (o, n) {
    RP.Sets.define('posts' + n, { x: o[0], z: o[1], yaw: o[2], y: -1.9, r: 45, area: [[0, 0], [0, 0.01], [0.01, 0]], build: function (L) {
      var r = function () { return L.rnd(); }; for (var j = 1; j <= o[3]; j++) for (var i = 0; i < o[4]; i++) { var out = j / o[3]; if (r() < 0.12 + out * 0.35) continue; var h = 0.1 + r() * 1.1 * (1 - out * 0.5) + (r() < 0.12 ? 0.8 : 0); L.add('pile', (i - (o[4] - 1) / 2) * 3.1 + (r() - 0.5) * 0.35, j * 3.0 + (r() - 0.5) * 0.4, r() * 6, { y: h - 0.75, s: 0.9 + r() * 0.3 }); }
    } });
  });
})();
