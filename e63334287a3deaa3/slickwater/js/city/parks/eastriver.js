/*
 * The piers on the East River: Pier 15 with its two decks (lawns above, glass rooms below), the ferry terminal on Pier 11, and the timber deck of Pier 16.
 * Pier 15 is laid out along its own line: u metres out over the river, v metres across (0 at its downtown edge, minus towards the Seaport).
 * Its upper decks are slabs a body can stand on and walk under; the stairs and the ramp are slopes in the ground.
 */
(function () {
  'use strict';
  var K = RP.Parks, OX = 1474, OZ = 5881, UX = 0.9387, UZ = 0.3448, YAW = Math.atan2(-UZ, UX), G = 0.17, W = 6.05, E = 3.45;   // (W, E: the tops of the two upper decks)
  function at(u, v) { return [OX + u * UX - v * UZ, OZ + u * UZ + v * UX]; }
  function inn(x, z) { x -= OX; z -= OZ; return [x * UX + z * UZ, -x * UZ + z * UX]; }
  function q4(u0, v0, u1, v1) { return [].concat(at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)); }
  function ramp(u) { return (E - 0.15) * Math.max(0, Math.min(1, (u - 8) / 72.8)); }
  // [u0, v0, u1, v1, top]: the slabs
  var DECK = [[14, -21.6, 64.6, -4.3, W], [36.4, -4.3, 64.6, -1.4, W], [64.6, -21.9, 128.4, -1, E], [80.8, -25, 84.1, -21.9, E]];
  var BEDS = [[18.4, -14.6, 42.4, -7, W, 1], [49.4, -14.2, 60.6, -6.4, W, 0], [64.9, -12.6, 96.2, -5.4, E, 1], [99.3, -13.7, 117.3, -5.4, E, 0]];
  var TREES = [[20.3, -8.7, W], [22.3, -12.7, W], [24.7, -8.7, W], [27.4, -12.3, W], [70.9, -6.8, E], [75.4, -10.9, E], [80.3, -7, E], [85.8, -10.9, E], [90.3, -6.8, E], [94.7, -10.7, E], [67.2, -10.9, E]];
  function solid(k, u0, v0, u1, v1, y0, y1) { var c = at((u0 + u1) / 2, (v0 + v1) / 2); k.solid(c[0], c[1], (u1 - u0) / 2, (v1 - v0) / 2, y0, y1, YAW); }
  function decks(k) {
    k.at(OX, OZ, YAW, 0);
    DECK.forEach(function (d) { k.box((d[0] + d[2]) / 2, (d[1] + d[3]) / 2, d[2] - d[0], d[3] - d[1], d[4] - 0.45, d[4], 'pkTeak', { plain: true, under: true }); });
    BEDS.forEach(function (b) {
      var w = b[2] - b[0], d = b[3] - b[1], u = (b[0] + b[2]) / 2, v = (b[1] + b[3]) / 2, h = b[5] ? 0.45 : 0.16;
      k.box(u, v, w, d, b[4] - 0.02, b[4] + h - 0.06, b[5] ? 'pkSoil' : 'pkLawn', { plain: true });
      [[u, b[1] + 0.12, w, 0.24], [u, b[3] - 0.12, w, 0.24], [b[0] + 0.12, v, 0.24, d], [b[2] - 0.12, v, 0.24, d]].forEach(function (e) { k.box(e[0], e[1], e[2], e[3], b[4], b[4] + h, b[5] ? 'pkTeak' : 'pkSteel', { plain: true }); });
    });
    k.at(); DECK.forEach(function (d) { solid(k, d[0], d[1], d[2], d[3], d[4] - 0.45, d[4]); }); solid(k, 35.7, -4.2, 36.5, -1.7, W - 0.4, W);   /* (no gap at the head of the stairs) */ BEDS.forEach(function (b) { solid(k, b[0], b[1], b[2], b[3], b[4] - 0.1, b[4] + (b[5] ? 0.45 : 0.1)); });
  }
  function posts(k) {   // steel legs that lean out, and the beams on them
    k.at(OX, OZ, YAW, 0); var u, L = [];
    for (u = 18; u < 128; u += 9) [-20, -4.9].forEach(function (v) { var T = (u < 64.6 ? W : E) - 0.45; k.tube([[u, 0.1, v], [u + (v < -10 ? 0.5 : -0.5), T, v]], 0.15, 8, 'pkSteel'); L.push([u, v]); });
    [[14, 64.6, W], [64.6, 128.4, E]].forEach(function (s) { [-20, -4.9].forEach(function (v) { k.box((s[0] + s[1]) / 2, v, s[1] - s[0], 0.3, s[2] - 0.85, s[2] - 0.45, 'pkSteel', { plain: true, under: true }); }); });
    k.at(); L.forEach(function (l) { solid(k, l[0] - 0.16, l[1] - 0.16, l[0] + 0.16, l[1] + 0.16, 0, 3); });
  }
  function rooms(k) {   // two long rooms of glass under the decks, with a core of wood
    k.at(OX, OZ, YAW, 0);
    [[17, 60, -17, -7, W - 0.45, 46, 56], [98, 125, -15, -5.6, E - 0.45, 107, 113]].forEach(function (r) {
      var u = (r[0] + r[1]) / 2, v = (r[2] + r[3]) / 2, w = r[1] - r[0], d = r[3] - r[2], n = Math.round(w / 2.4), i; k.box(u, v, w, d, 0, r[4], 'pkPane', { plain: true, top: null }); k.box((r[5] + r[6]) / 2, v, r[6] - r[5], d + 0.1, 0, r[4], 'pkWood', { plain: true, top: null }); k.box(u, v, w + 0.16, d + 0.16, 0, 0.42, 'pkIron', { plain: true });
      for (i = 0; i <= n; i++) [r[2] - 0.05, r[3] + 0.05].forEach(function (z) { k.box(r[0] + w * i / n, z, 0.07, 0.14, 0.3, r[4], 'pkIron', { plain: true, top: null }); });
      for (i = 0; i <= 4; i++) [r[0] - 0.05, r[1] + 0.05].forEach(function (x) { k.box(x, r[2] + d * i / 4, 0.14, 0.07, 0.3, r[4], 'pkIron', { plain: true, top: null }); });
      k.box(u, v, w + 0.12, d + 0.12, 2.5, 2.6, 'pkIron', { plain: true }); [r[5] - 4, r[6] + 4].forEach(function (x) { [r[2] - 0.09, r[3] + 0.09].forEach(function (z) { k.box(x, z, 1.9, 0.1, 0.1, 2.5, 'pkGraniteP', { plain: true }); k.box(x, z + (z < v ? -0.03 : 0.03), 1.7, 0.1, 0.12, 2.42, 'pkPane', { plain: true }); }); });
    });
    k.at(); solid(k, 17, -17, 60, -7, 0, W - 0.5); solid(k, 98, -15, 125, -5.6, 0, E - 0.5);
  }
  // rails that go with a slope: from (u0, height y0) to (u1, y1) at v
  function slope(k, u0, y0, u1, y1, v) {
    var n = Math.max(2, Math.round(Math.abs(u1 - u0) / 1.8)), i, f = function (t, h) { var p = at(u0 + (u1 - u0) * t, v); return [p[0], y0 + (y1 - y0) * t + h, p[1]]; };
    for (i = 0; i <= n; i++) k.tube([f(i / n, 0), f(i / n, 1.05)], 0.025, 5, 'pkSteel'); k.tube([f(0, 1.05), f(1, 1.05)], 0.035, 6, 'pkSteel'); [0.3, 0.55, 0.8].forEach(function (h) { k.tube([f(0, h), f(1, h)], 0.012, 4, 'pkSteel'); });
    n = Math.max(1, Math.round(Math.abs(y1 - y0) / 0.5)); for (i = 0; i < n; i++) { var a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n, y = y0 + (y1 - y0) * (i + 0.5) / n; solid(k, Math.min(a, b), v - 0.05, Math.max(a, b), v + 0.05, y - 0.3, y + 1.0); }
  }
  // the side of a slope, down to a level
  function side(k, u0, y0, u1, y1, v, low, out) { var a = at(u0, v), b = at(u1, v); K.face(k, [[a[0], y0, a[1]], [b[0], y1, b[1]], [b[0], low, b[1]], [a[0], low, a[1]]], 'pkTeak', [-UZ * out, 0, UX * out], true); }
  function ways(k) {
    // the ramp along the Seaport side, a slope of planks from the quay to the lower of the two decks
    var a = at(8, -25), b = at(80.8, -25), c = at(80.8, -22.3), d = at(8, -22.3), n = 12, i, g; for (i = 0; i < n; i++) { g = [i / n, (i + 1) / n]; var P = [[a, b, g[0]], [a, b, g[1]], [d, c, g[1]], [d, c, g[0]]].map(function (e) { return [e[0][0] + (e[1][0] - e[0][0]) * e[2], G + (E - G) * e[2], e[0][1] + (e[1][1] - e[0][1]) * e[2]]; }); K.face(k, P, 'pkTeak', [0, 1, 0], true); }
    side(k, 8, G, 80.8, E, -25, 0, -1); side(k, 8, G, 80.8, E, -22.3, 0, 1); slope(k, 8, G, 80.8, E, -24.9); slope(k, 8, G, 78.6, E - 0.1, -22.4);
    [[18.3, G, 36.4, W, -4.25, 0], [18.3, G, 36.4, W, -1.65, 0], [76.1, E, 64.4, W, -21, E], [76.1, E, 64.4, W, -18.8, E], [93.2, G, 84.1, E, -24.7, 0], [93.2, G, 84.1, E, -22.3, 0]].forEach(function (s, n) { side(k, s[0], s[1], s[2], s[3], s[4], s[5], n & 1 ? 1 : -1); slope(k, s[0], s[1], s[2], s[3], s[4]); });
    g = at(64.6, -10); k.box(g[0], g[1], 0.3, 17.6, E, W - 0.4, 'pkTeak', { yaw: YAW, plain: true, top: null }); solid(k, 64.4, -18.8, 64.7, -1.2, E, W);
  }
  // (the City's map has a bench of the street where the long ramp runs)
  if (RP.Props && RP.Props.clear) RP.Props.clear.push([1499.4, 5866.3, 1.5]);
  K.add('pier15', { near: 260, bench: 'bench', cut: [[1544.5, 5895.5, 12]], forms: [{ q: q4(8, -25, 84.1, -22.2), y: function (x, z) { return ramp(inn(x, z)[0]); }, hid: true, k: 6 }],
    build: [decks, posts, rooms, ways],
    things: function (S, p) {
      function run(u0, v0, u1, v1, y) { var a = at(u0, v0), b = at(u1, v1); K.run(p, S, 'rail', a[0], a[1], b[0], b[1], y); }
      run(14.2, -21.4, 64.4, -21.4, W); run(14.2, -21.4, 14.2, -4.5, W); run(14.2, -4.5, 36.2, -4.5, W); run(36.6, -1.6, 64.4, -1.6, W); run(64.4, -1.6, 64.4, -18.7, W); run(64.8, -21.7, 80.6, -21.7, E); run(84.3, -21.7, 128.2, -21.7, E); run(128.2, -21.7, 128.2, -1.2, E); run(128.2, -1.2, 64.8, -1.2, E);
      run(0.5, -0.9, 155.7, -0.9, G); run(155.7, -0.9, 155.7, -24.9, G); run(155.7, -24.9, 93.6, -24.9, G); run(8, -24.9, 0.5, -24.9, G);   // (round the pier itself)
      TREES.forEach(function (t, i) { var c = at(t[0], t[1]); RP.Flora.addTree(S, 'locust', c[0], t[2] + 0.35, c[1], i * 1.7, 4.6 + (i % 3) * 0.7, 1, ''); K.solid(p, { x: c[0], z: c[1], hx: 0.08, hz: 0.08, y0: t[2], y1: t[2] + 3, mat: 'wood' }); });
      BEDS.forEach(function (b) { if (!b[5]) return; for (var u = b[0] + 0.7; u < b[2] - 0.4; u += 0.95) for (var v = b[1] + 0.7; v < b[3] - 0.4; v += 0.95) { var r = Math.sin(u * 91.7 + v * 47.3) * 43758.5; r -= Math.floor(r); if (r > 0.82) continue; var c = at(u + r * 0.5 - 0.2, v + (r * 7 % 1) * 0.5 - 0.2); S.add(['pkgrass', 'tall', 'pkgrass', 'bush'][Math.floor(r * 4.8) % 4], c[0], b[4] + 0.36, c[1], r * 6.28, 0.55 + r * 0.3); } });
      // benches and tables: upstairs by the lawns, at the head of the pier, along the open side below
      function bench(u, v, y, back) { var c = at(u, v), yaw = YAW + (back ? Math.PI : 0); S.add('bench', c[0], y, c[1], yaw); p.seats.push([c[0], y, c[1], yaw]); K.solid(p, { x: c[0], z: c[1], hx: 0.9, hz: 0.27, y0: y, y1: y + 0.6, yaw: yaw, mat: 'wood' }); }
      [46, 52, 58].forEach(function (u) { bench(u, -2, W, false); }); [18, 26, 34, 42, 50, 58].forEach(function (u) { bench(u, -16, W, true); }); [68, 76, 84, 92, 100, 108, 116].forEach(function (u) { bench(u, -3.2, E, false); bench(u, -16.6, E, true); }); [68, 76, 84, 92].forEach(function (u) { bench(u, -6.2, G, false); });
      [[121.5, -8], [124.5, -12], [121, -16]].forEach(function (q, i) { var c = at(q[0], q[1]); S.add('pkset2', c[0], E, c[1], i); K.solid(p, { x: c[0], z: c[1], hx: 0.3, hz: 0.3, y0: E, y1: E + 0.72, mat: 'metal' }); });
      [[134, -6], [139, -12], [134, -17], [143, -7], [143, -17]].forEach(function (q, i) { var c = at(q[0], q[1]); S.add('pkset2', c[0], G, c[1], i * 1.3); K.solid(p, { x: c[0], z: c[1], hx: 0.3, hz: 0.3, y0: G, y1: G + 0.72, mat: 'metal' }); });
    } });

  // ------------------------------------------------------------------ Pier 11 at the foot of Wall Street: the ferry terminal. Two long roofs to queue
  // under and between them a hall of steel and glass, open at both ends and toward the pier. The same line as Pier 15's, from its own corner
  var FX = 1360, FZ = 6138, FR = 'pkWhite', GL = 'pkPane';
  // the tree count has four trees on the pier's bare edge: none stands there (the street's planter asks F.no)
  if (RP.Flora && RP.Flora.no) { var noTree = RP.Flora.no; RP.Flora.no = function (x, z) { return x > 1440 && x < 1530 && z > 6120 && z < 6215 || noTree(x, z); }; }
  RP.City.cuts['pk-pier11'] = { k: '5_24', b: 0 };   // (the City's plain box there, by its tile and number)
  function f11(u, v) { return [FX + u * UX - v * UZ, FZ + u * UZ + v * UX]; }
  function bump(k, u0, v0, u1, v1, y1) { var c = f11((u0 + u1) / 2, (v0 + v1) / 2); k.solid(c[0], c[1], (u1 - u0) / 2, (v1 - v0) / 2, 0, y1, YAW); }
  // a wall of panes between steel posts, from (u0, v0) to (u1, v1), along u or along v
  function panes(k, u0, v0, u1, v1, top) {
    var al = Math.abs(u1 - u0) > Math.abs(v1 - v0), l = al ? u1 - u0 : v1 - v0, n = Math.max(1, Math.round(l / 2.1)), i, m = (al ? u0 : v0), c = al ? v0 : u0, B = function (t, w, th, y0, y1, st) { if (al) k.box(t, c, w, th, y0, y1, st, { plain: true }); else k.box(c, t, th, w, y0, y1, st, { plain: true }); };
    B(m + l / 2, l, 0.16, G, 0.55, 'pkGraniteP'); B(m + l / 2, l, 0.05, 0.55, top, GL); B(m + l / 2, l, 0.12, top, top + 0.12, FR); B(m + l / 2, l, 0.09, 2.5, 2.57, FR); for (i = 0; i <= n; i++) B(m + l * i / n, 0.09, 0.14, G, top, FR);
    if (al) bump(k, u0, c - 0.1, u1, c + 0.1, top); else bump(k, c - 0.1, v0, c + 0.1, v1, top);
  }
  // a roof on one row of posts, a glass back towards the water
  function shelter(k, u0, u1, v0, v1) {
    var n = Math.round((u1 - u0) / 5), i, y = 3.7, m = (v0 + v1) / 2; panes(k, u0 + 0.4, v0 + 0.5, u1 - 0.4, v0 + 0.5, 2.7);
    for (i = 0; i <= n; i++) { var u = u0 + 0.8 + (u1 - u0 - 1.6) * i / n, c = f11(u, m + 0.6); k.tube([[u, G, m + 0.6], [u, y, m + 0.6]], 0.11, 8, FR); k.box(u, m, 0.12, v1 - v0 - 0.4, y, y + 0.26, FR, { plain: true, under: true }); k.tube([[u, 2.9, m + 0.6], [u, y + 0.05, v1 - 0.5]], 0.05, 5, FR); k.tube([[u, 2.9, m + 0.6], [u, y + 0.05, v0 + 1]], 0.05, 5, FR); k.solid(c[0], c[1], 0.12, 0.12, 0, y); }
    k.box((u0 + u1) / 2, m, u1 - u0, v1 - v0, y + 0.26, y + 0.36, 'pkSteel', { plain: true, under: true }); [v0, v1].forEach(function (v) { k.box((u0 + u1) / 2, v, u1 - u0 + 0.1, 0.12, y + 0.16, y + 0.46, FR, { plain: true, under: true }); });
  }
  K.claims.push(function (x, z, m) { var u = (x - FX) * UX + (z - FZ) * UZ, v = (z - FZ) * UX - (x - FX) * UZ; return u > 0 - m && u < 142 + m && v > -14.5 - m && v < 9 + m; });   // (all of the pier: its lamps, benches and railings are these, the hall is no place for a planter)
  K.add('pier11', { box: [1340, 6100, 1530, 6215], J: { b: [1340, 6100, 1530, 6215], g: [], l: [], t: [], e: [], p: {}, s: [], n: [], r: [] }, near: 280, bench: 'bench',
    build: [function (k) { k.at(FX, FZ, YAW, 0); shelter(k, 2, 44, -13.4, -7.8); shelter(k, 70, 83, -13.4, -8.4); k.at(); },
    function (k) {   // the hall: posts, glass to two thirds of its height, a roof that rises towards the river
      var u0 = 45, u1 = 69, v0 = -10.4, v1 = 1.6, h = function (u) { return 5.2 + (u - u0) / (u1 - u0) * 1.5; }, i, j; k.at(FX, FZ, YAW, 0);
      panes(k, u0, v0, u1, v0, 3.9); [[u0, 50], [53.5, 60.5], [64, u1]].forEach(function (q) { panes(k, q[0], v1, q[1], v1, 3.9); }); [u0, u1].forEach(function (u) { panes(k, u, v0, u, -6.6, 3.9); panes(k, u, -2.2, u, v1, 3.9); });
      for (i = 0; i <= 5; i++) { var u = u0 + (u1 - u0) * i / 5, y = h(u); [v0, v1].forEach(function (v) { var c = f11(u, v); k.tube([[u, G, v], [u, y, v]], 0.13, 8, FR); k.solid(c[0], c[1], 0.14, 0.14, 0, 5); }); k.box(u, (v0 + v1) / 2, 0.14, v1 - v0 + 2.2, y, y + 0.32, FR, { plain: true, under: true }); k.tube([[u, y - 0.9, v0 + 0.1], [u, y + 0.02, v0 + 2.6]], 0.05, 5, FR); k.tube([[u, y - 0.9, v1 - 0.1], [u, y + 0.02, v1 - 2.6]], 0.05, 5, FR); }
      // the roof, with a strip of glass along its middle
      var a = u0 - 1.4, b = u1 + 1.4, slab = function (z0, z1, st) { var ya = h(a) + 0.32, yb = h(b) + 0.32, t = 0.16; K.face(k, [[a, ya + t, z0], [b, yb + t, z0], [b, yb + t, z1], [a, ya + t, z1]], st, [0, 1, 0]); K.face(k, [[a, ya, z0], [b, yb, z0], [b, yb, z1], [a, ya, z1]], st, [0, -1, 0]); [[z0, -1], [z1, 1]].forEach(function (e) { K.face(k, [[a, ya, e[0]], [b, yb, e[0]], [b, yb + t, e[0]], [a, ya + t, e[0]]], FR, [0, 0, e[1]]); }); [[a, ya, -1], [b, yb, 1]].forEach(function (e) { K.face(k, [[e[0], e[1], z0], [e[0], e[1], z1], [e[0], e[1] + t, z1], [e[0], e[1] + t, z0]], FR, [e[2], 0, 0]); }); };
      slab(v0 - 1.2, -6, 'pkSteel'); slab(-6, -2.8, GL); slab(-2.8, v1 + 1.2, 'pkSteel');
      // the ticket counter against the back
      k.box(57, v0 + 1.7, 8, 0.7, G, 1.15, 'pkTeak', { plain: true }); k.box(57, v0 + 1.7, 8.2, 0.85, 1.15, 1.22, 'pkGraniteP', { plain: true }); bump(k, 53, v0 + 1.3, 61, v0 + 2.1, 1.2); k.box(57, v0 + 0.35, 9, 0.12, 2.5, 3.3, 'pkBlue', { plain: true }); for (j = 0; j < 4; j++) k.box(54 + j * 2, v0 + 1.7, 0.05, 0.6, 1.22, 2.0, FR, { plain: true }); k.at();
    }],
    things: function (S, p) {
      function run(u0, v0, u1, v1) { var a = f11(u0, v0), b = f11(u1, v1); K.run(p, S, 'rail', a[0], a[1], b[0], b[1], G); }
      [[2, 37.5], [57.5, 91.5], [104.5, 141]].forEach(function (q) { run(q[0], 7.6, q[1], 7.6); }); [[45, 69.5], [83.4, 89.5], [95.5, 141]].forEach(function (q) { run(q[0], -13.2, q[1], -13.2); }); run(141, -13.2, 141, -8.4); run(141, -3.6, 141, 7.6);
      function bench(u, v, turn) { var c = f11(u, v), yaw = YAW + (turn ? Math.PI : 0); S.add('bench', c[0], G, c[1], yaw); p.seats.push([c[0], G, c[1], yaw]); K.solid(p, { x: c[0], z: c[1], hx: 0.9, hz: 0.27, y0: 0, y1: 0.6, yaw: yaw, mat: 'wood' }); }
      [6, 11, 16, 21, 26, 31, 36, 41, 74, 79].forEach(function (u) { bench(u, -12, false); }); [47.5, 55.5, 58.5, 66.5].forEach(function (u) { bench(u, 0.8, true); }); [90, 98, 108, 116, 124, 132].forEach(function (u) { bench(u, -1.2, true); bench(u, -0.2, false); });
    } });

  // ------------------------------------------------------------------ the Seaport: Pier 16's planks, two booths for tickets, tables under parasols
  K.add('seaport', { near: 230, bench: 'bench', cut: [[1515, 5786, 8], [1534.5, 5798.5, 4]],
    build: [function (k) { [[1517, 5787, 6.4, 3.2], [1531, 5792, 4.2, 3.2]].forEach(function (b) { K.shed(k, b[0], b[1], YAW, b[2], b[3], 3.1, G, { wall: 'pkGreen', awn: 'pkCream', counter: true }); }); }],
    things: function (S, p) { K.scatter(p, S, ['pkset2', 'pkset1', 'pkset2'], 1540, 5798, 1600, 5832, 5.2, 0.55, ['wood'], null, { r: 1.6 }); K.scatter(p, S, ['pkset2', 'pkset1'], 1536, 5752, 1580, 5776, 5, 0.45, ['slab'], null, { r: 1.6 }); K.umb(p, S, [[1546, 5758], [1556, 5762], [1566, 5767], [1550, 5768], [1562, 5806], [1578, 5814]], [0.16, 0.3, 0.42]); } });
})();
