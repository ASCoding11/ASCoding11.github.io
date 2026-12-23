/*
 * The piers on the East River: Pier 15 with its two decks (lawns above, glass rooms below), and the timber deck of Pier 16.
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

  // ------------------------------------------------------------------ the Seaport: Pier 16's planks, two booths for tickets, tables under parasols
  K.add('seaport', { near: 230, bench: 'bench', cut: [[1515, 5786, 8], [1534.5, 5798.5, 4]],
    build: [function (k) { [[1517, 5787, 6.4, 3.2], [1531, 5792, 4.2, 3.2]].forEach(function (b) { K.shed(k, b[0], b[1], YAW, b[2], b[3], 3.1, G, { wall: 'pkGreen', awn: 'pkCream', counter: true }); }); }],
    things: function (S, p) { K.scatter(p, S, ['pkset2', 'pkset1', 'pkset2'], 1540, 5798, 1600, 5832, 5.2, 0.55, ['wood'], null, { r: 1.6 }); K.scatter(p, S, ['pkset2', 'pkset1'], 1536, 5752, 1580, 5776, 5, 0.45, ['slab'], null, { r: 1.6 }); K.umb(p, S, [[1546, 5758], [1556, 5762], [1566, 5767], [1550, 5768], [1562, 5806], [1578, 5814]], [0.16, 0.3, 0.42]); } });
})();
