/*
 * The power company's switchyard between 13th and 14th Street, from Avenue C to Avenue D (where a flat brick house of 200 m stood before): a wall 4.6 m high all round,
 * a concrete deck behind it 7.4 m up, and on that the steel: three tubes side by side at 14 m, round three sides, and three more at 24 m along 14th Street with their cross bays.
 * Outlines and heights are from the laser scan of 2017, the houses on the deck from the aerial of 2024 (tools/photos). Two halves: what is seen from afar is a landmark's shell
 * ('switchyard'), the insulators, breakers and transformers are the set of the same place (RP.Sets 'volts'), in the city's metres moved to its middle.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, Y = RP.Yard, mk = Y.make, S = RP.Shape, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, P0 = { plain: true }, TOP = 7.4, CX = 2431, CZ = 2502, ST = L.style;
  ST('swWall', { kind: 0, tex: 'brickbuff', wall: '#857a69', rough: 0.9 }); ST('swConc', { kind: 0, tex: 'stone', wall: '#8d8a82', rough: 0.9, jw: 6, jh: 3.7 }); ST('swTop', { kind: 0, tex: 'tar', wall: '#77736a', rough: 0.95 }); ST('swSteel', { kind: 0, tex: 'stucco', wall: '#8b9294', rough: 0.55, metal: 0.35, grit: 0.4 }); ST('swTube', { kind: 0, tex: 'stucco', wall: '#b4b9ba', rough: 0.4, metal: 0.5, grit: 0.2 }); ST('swHouse', { kind: 0, tex: 'stucco', wall: '#cfcdc4', rough: 0.7, grit: 0.5 }); ST('swRed', { kind: 0, tex: 'stucco', wall: '#8e2b22', rough: 0.6, grit: 0.3 }); ST('swGate', { kind: 0, tex: 'stucco', wall: '#39454a', rough: 0.6, grit: 0.4, jw: 1.2, jh: 5 }); ST('swInk', { kind: 0, tex: 'stucco', wall: '#e9e4d6', rough: 0.7, grit: 0.1 });
  var W = [2328.6, 2470.8, 2534.8, 2534], old = L.by.vblock825; if (old) old.shell = old.detail = function () {};
  // a frame: two posts and a beam from a to b, h high; the beam has two booms, the posts two legs each, so that you see through them
  function frame(k, x0, z0, x1, z1, y0, h) {
    var ax = x1 !== x0, t = 0.3, o = 0.55; [[x0, z0], [x1, z1]].forEach(function (p) { [-o, o].forEach(function (q) { k.box(p[0] + (ax ? 0 : q), p[1] + (ax ? q : 0), t, t, y0, h, 'swSteel', P0); }); for (var y = y0 + 1.6; y < h - 0.8; y += 1.9) k.box(p[0], p[1], ax ? 0.14 : 2 * o, ax ? 2 * o : 0.14, y, y + 0.14, 'swSteel', { plain: true, under: true }); });
    [[-o, h - 0.3], [o, h - 0.3], [-o, h - 1.3], [o, h - 1.3]].forEach(function (q) { k.box((x0 + x1) / 2 + (ax ? 0 : q[0]), (z0 + z1) / 2 + (ax ? q[0] : 0), ax ? x1 - x0 + 0.3 : 0.22, ax ? 0.22 : z1 - z0 + 0.3, q[1], q[1] + 0.22, 'swSteel', { plain: true, under: true }); });
  }
  function tubes(k, a, b, at, y, ax) { at.forEach(function (q) { k.box(ax ? (a + b) / 2 : q, ax ? q : (a + b) / 2, ax ? b - a : 0.17, ax ? 0.17 : b - a, y, y + 0.17, 'swTube', { plain: true, under: true }); }); }
  // where the frames stand, for the insulators under them as well: [x0, z0, x1, z1, height]
  var LOW = [], HIGH = [], i; for (i = 0; i < 8; i++) LOW.push([2362 + i * 19.6, 2503.4, 2362 + i * 19.6, 2513.6, 13.4]); [2475, 2488, 2501, 2516, 2530].forEach(function (z) { LOW.push([2346.6, z, 2356.4, z, 13.4], [2504.6, z, 2514.4, z, 13.4]); });
  [2362, 2385, 2408, 2433.5, 2457, 2479, 2502].forEach(function (x) { HIGH.push([x, 2483.4, x, 2494.2, 23.4]); }); [2396, 2421, 2446, 2482].forEach(function (x) { HIGH.push([x - 4.4, 2472.6, x + 4.4, 2472.6, 20.4], [x - 4.4, 2481, x + 4.4, 2481, 20.4]); });
  // the bays towards 13th Street: three tubes across each, out to where the cables go down beside the wall
  var BAYS = [2371, 2384, 2408, 2420, 2441, 2453, 2478, 2490]; BAYS.forEach(function (x, j) { LOW.push([x - 4, 2517.6, x + 4, 2517.6, 11.4]); if (j % 3) HIGH.push([x - 4, 2530.4, x + 4, 2530.4, 10.6, 0]); });
  var SPUR = [2487, 2511.5, 2527]; SPUR.forEach(function (z) { HIGH.push([2331, z - 4, 2331, z + 4, 11.2, 0], [2532, z - 4, 2532, z + 4, 11.2, 0]); });
  L.add('switchyard', { local: true, x: CX, z: CZ, near: 130, high: 24, shell: function (k) {
    var x, z, w = W, u = { plain: true };
    [[(w[0] + w[2]) / 2, w[1], w[2] - w[0], 0.4], [(w[0] + w[2]) / 2, w[3], w[2] - w[0], 0.4], [w[0], (w[1] + w[3]) / 2, 0.4, w[3] - w[1]], [w[2], (w[1] + w[3]) / 2, 0.4, w[3] - w[1]]].forEach(function (b) { k.box(b[0], b[1], b[2], b[3], 0, 4.4, 'swWall', u); k.box(b[0], b[1], b[2] + 0.24, b[3] + 0.24, 4.4, 4.62, 'swConc', u); k.solid(b[0], b[1], b[2] / 2 + 0.05, b[3] / 2 + 0.05, 0, 4.62); });
    for (x = w[0]; x < w[2] + 1; x += (w[2] - w[0]) / 26) [w[1], w[3]].forEach(function (q) { k.box(x, q, 0.75, 0.66, 0, 4.7, 'swWall', u); }); for (z = w[1] + 7.9; z < w[3] - 2; z += 7.9) [w[0], w[2]].forEach(function (q) { k.box(q, z, 0.66, 0.75, 0, 4.7, 'swWall', u); });
    // the deck, its two wings towards 13th Street, and what stands on it
    [[2430.5, 2497, 187, 48], [2350, 2527, 26, 12], [2510.5, 2527, 27, 12]].forEach(function (b) { k.box(b[0], b[1], b[2], b[3], 0, TOP, 'swConc', { plain: true, top: 'swTop' }); k.solid(b[0], b[1], b[2] / 2, b[3] / 2, 0, TOP); });
    [[2342.6, 2499, 3.6, 9.6, 11], [2518, 2499, 3.6, 9.6, 11], [2393.4, 2516.4, 9.4, 4, 10.8], [2428.6, 2514.8, 9, 3.6, 10.6], [2465.4, 2517, 6, 3.6, 10.4], [2450, 2498.4, 4.6, 6, 11.4], [2359, 2526.4, 2.6, 10, 10], [2502.6, 2527, 3.4, 11, 10]].forEach(function (b) { k.box(b[0], b[1], b[2], b[3], TOP, b[4], 'swHouse', { plain: true, top: 'gravel' }); k.solid(b[0], b[1], b[2] / 2, b[3] / 2, TOP, b[4]); });
    k.box(2430.6, 2527.4, 11.6, 11.4, 0, 9.2, 'swHouse', { plain: true, top: 'gravel' }); k.solid(2430.6, 2527.4, 5.8, 5.7, 0, 9.2);
    // walls between the transformers on 14th Street's side
    [[2408.5, 15], [2433.5, 15], [2464, 26]].forEach(function (b) { k.box(b[0], 2481.4, b[1], 0.7, TOP, 15.6, 'swConc', u); k.solid(b[0], 2481.4, b[1] / 2, 0.35, TOP, 15.6); });
    LOW.forEach(function (f) { frame(k, f[0], f[1], f[2], f[3], TOP, f[4]); }); HIGH.forEach(function (f) { frame(k, f[0], f[1], f[2], f[3], f[5] == null ? TOP : f[5], f[4]); }); BAYS.forEach(function (x, j) { tubes(k, 2512, j % 3 ? 2530.6 : 2521, [x - 2.7, x, x + 2.7], 11.8, false); });
    tubes(k, 2354.5, 2506.6, [2505.6, 2508.5, 2511.4], 14.1, true); tubes(k, 2473.6, 2531.6, [2348.8, 2351.5, 2354.2, 2506.8, 2509.5, 2512.2], 14.4, false); tubes(k, 2359.6, 2504.4, [2485.8, 2488.7, 2491.6], 24.1, true); [2396, 2421, 2446, 2482].forEach(function (q) { tubes(k, 2471.6, 2491.6, [q - 2.7, q, q + 2.7], 21, false); });
    SPUR.forEach(function (q) { tubes(k, 2330.6, 2354.2, [q - 2.7, q, q + 2.7], 11.6, true); tubes(k, 2506.8, 2532.2, [q - 2.7, q, q + 2.7], 11.6, true); });
    // where the high tubes come down to the ring at both ends
    [2485.8, 2488.7, 2491.6].forEach(function (q, j) { k.tube([[2360, 24.2, q], [2354.2 - j * 2.7, 14.5, q]], 0.1, 5, 'swTube'); k.tube([[2504, 24.2, q], [2506.8 + j * 2.7, 14.5, q]], 0.1, 5, 'swTube'); });
    // the oil and cooling pipes on the open strip in the middle, in long bends, on their sleepers
    [[2361, 2492.6, 2392, 0.2, 2500.6], [2378, 2494, 2416, 0.16, 2499.4], [2398, 2496, 2444, 0.22, 2501.2], [2456, 2493, 2482, 0.2, 2500.2], [2466, 2494.4, 2500, 0.26, 2499.6], [2474, 2495.8, 2503, 0.16, 2501.4]].forEach(function (p, j) { var y = TOP + 0.45 + (j % 2) * 0.3; k.tube([[p[0], TOP, p[1]], [p[0], y, p[1]], [p[0] + 7, y, p[1]], [p[0] + 7, y, p[4]], [p[2], y, p[4]], [p[2], TOP, p[4]]], p[3], 5, j % 2 ? 'swHouse' : 'swTube'); });
  }, detail: function (k) {
    // the gates, and what is written beside them
    [[2346, W[1] - 0.24, PI, 7], [2478, W[3] + 0.24, 0, 6]].forEach(function (g) { k.at(g[0], g[1], g[2]); k.box(0, 0.12, g[3], 0.16, 0.1, 4.2, 'swGate', P0); RP.Villages.slab(k, -g[3] / 2 - 0.4, g[3] / 2 + 0.4, 4.1, 4.4, 0.34, 'swSteel', { under: true }); });
    [[2360, W[1], PI], [2420, W[1], PI], [2500, W[1], PI], [2352, W[3], 0], [2404, W[3], 0], [2462, W[3], 0], [2516, W[3], 0]].forEach(function (g) { k.at(g[0], g[1], g[2]); k.box(3.9, 0.25, 2.2, 0.05, 1.7, 2.7, 'swRed', P0); RP.Villages.text(k, 'DANGER', 3.9, 2.27, 0.3, 0.3, 'swInk', { w: 1 }); RP.Villages.text(k, 'HIGH VOLTAGE', 3.9, 1.87, 0.2, 0.3, 'swInk', { w: 1 }); }); k.at();
  } });

  // ------------------------------------------------------------------ what stands on the deck
  var BR = Y.rgb('#584a42'), GR = Y.rgb('#8b9294'), LG = Y.rgb('#a9afae'), n0 = [9, 6, 4];
  function post(g, d, x, y0, z, h, r, tx, tz) { tx = tx || 0; tz = tz || 0; var i, m = d ? 1 : 7; if (d) bar(g, [x, y0, z], [x + tx, y0 + h, z + tz], r * 0.95, n0[d], BR, 'gloss'); else { bar(g, [x, y0, z], [x + tx, y0 + h, z + tz], r * 0.62, 7, BR, 'gloss'); for (i = 0; i < m; i++) { var a = (i + 0.35) / m, b = (i + 0.62) / m; S.tube(g, [[x + tx * a, y0 + h * a, z + tz * a], [x + tx * b, y0 + h * b, z + tz * b]], [r * 1.25, r * 0.7], 9, BR, 'gloss'); } } }
  mk.def('swpost', [0, 1, 2].map(function (d) { return function (g) { [-2.7, 0, 2.7].forEach(function (x) { box(g, x, 0.95, 0, 0.26, 1.9, 0.26, GR, 'galv'); if (d < 2) box(g, x, 1.94, 0, 0.6, 0.1, 0.6, GR, 'galv'); post(g, d, x, 1.98, 0, 2.2, 0.17); if (d < 2) box(g, x, 4.24, 0, 0.3, 0.12, 0.5, LG, 'galv'); }); box(g, 0, 1.7, 0, 5.6, 0.16, 0.16, GR, 'galv'); }; }), [32, 110, 420], { rad: 4, cy: 2.2, cast: 0 }, { hx: 2.9, hz: 0.25, h: 2, mat: 'metal' });
  mk.def('swbreak', [0, 1, 2].map(function (d) { return function (g) { [-2.7, 0, 2.7].forEach(function (x) { bar(g, [x, 1.5, -1.0], [x, 1.5, 1.0], 0.46, [14, 8, 5][d], LG, 'paint'); [-0.62, 0.62].forEach(function (z) { post(g, d, x, 1.85, z, 2.1, 0.17, 0, z * 0.9); if (d < 2) box(g, x, 0.55, z, 0.16, 1.1, 0.16, GR, 'galv'); }); }); box(g, 0, 0.98, 0.62, 6, 0.14, 0.16, GR, 'galv'); box(g, 0, 0.98, -0.62, 6, 0.14, 0.16, GR, 'galv'); box(g, 3.5, 0.9, 0, 0.6, 1.4, 0.9, LG, 'paint'); }; }), [32, 110, 420], { rad: 4, cy: 2, cast: 0 }, { hx: 3.6, hz: 1.1, h: 2, mat: 'metal', cover: true });
  mk.def('swtrans', [0, 1].map(function (d) { return function (g) { var i; box(g, 0, 1.75, 0, 6.2, 3.1, 2.6, LG, 'paint'); box(g, 0, 3.36, 0, 6.5, 0.16, 2.9, GR, 'paint'); [-1, 1].forEach(function (s) { if (d) box(g, s * 3.75, 1.8, 0, 1.1, 2.6, 2.5, GR, 'paint'); else for (i = 0; i < 9; i++) box(g, s * 3.75, 1.8, -1.2 + i * 0.3, 1.1, 2.6, 0.12, GR, 'paint'); }); bar(g, [-2, 4.6, -0.9], [1.4, 4.6, -0.9], 0.42, d ? 7 : 14, LG, 'paint'); [-1.6, 1].forEach(function (x) { box(g, x, 3.95, -0.9, 0.14, 1.1, 0.14, GR, 'galv'); }); [-1.9, 0, 1.9].forEach(function (x) { post(g, d, x, 3.4, 0.55, 2.3, 0.2, 0, 0.5); }); if (!d) { box(g, 1.9, 1.5, 1.38, 0.9, 1.3, 0.24, GR, 'paint'); for (i = 0; i < 5; i++) box(g, -2.6 + i * 0.9, 1.7, 1.33, 0.1, 2.9, 0.08, GR, 'paint'); } }; }), [50, 420], { rad: 5.2, cy: 2.6, cast: 0 }, { hx: 4.3, hz: 1.45, h: 3.4, mat: 'metal', cover: true });
  mk.def('swstring', [0, 1].map(function (d) { return function (g) { [-2.7, 0, 2.7].forEach(function (x) { if (d) bar(g, [x, 0, 0], [x, 2.0, 0], 0.13, 4, BR, 'gloss'); else { bar(g, [x, 0, 0], [x, 2.0, 0], 0.03, 4, GR, 'galv'); for (var i = 0; i < 9; i++) S.lathe(g, x, 0, [[0.03, 0.2 + i * 0.19], [0.17, 0.22 + i * 0.19], [0.05, 0.32 + i * 0.19]], 8, BR, 'gloss'); } }); }; }), [45, 420], { rad: 3.4, cy: 1, cast: 0 });
  var X0 = W[0] - CX, Z0 = W[1] - CZ, X1 = W[2] - CX, Z1 = W[3] - CZ, edge = [[X0 - 0.5, Z0 - 0.5], [X1 + 0.5, Z0 - 0.5], [X1 + 0.5, Z1 + 0.5], [X0 - 0.5, Z1 + 0.5]];
  RP.Sets.define('volts', { x: CX, z: CZ, yaw: 0, y: 0.15, r: 108, area: edge, clear: edge, spots: { street: [-85, -36, 0] }, build: function (L) {
    var up = TOP - 0.15, x, i; function P(id, x, z, yaw, y) { L.add(id, x - CX, z - CZ, yaw || 0, { y: y == null ? up : y }); }
    // the low yard: in every bay a breaker between two rows of posts; the same under the high tubes
    BAYS.forEach(function (x) { P('swpost', x, 2500.6); P('swbreak', x, 2517); P('swpost', x, 2520.2); }); for (i = 0; i < 12; i++) { x = 2367 + i * 11.6; P(i % 2 ? 'swpost' : 'swbreak', x, 2487.6); P('swpost', x, 2495.4); }
    [2479, 2494, 2509, 2522].forEach(function (z) { P('swpost', 2351.5, z); P('swpost', 2509.5, z); }); [2487, 2511.5, 2527].forEach(function (z) { P('swbreak', 2345.6, z + (z > 2520 ? 0 : 0.2), PI / 2); P('swpost', 2339, z, PI / 2); P('swbreak', 2515.4, z, PI / 2); P('swpost', 2521.8, z, PI / 2); });
    [2408.5, 2433.5, 2457.6, 2470.4].forEach(function (x) { P('swtrans', x, 2477.4, PI); }); P('swtrans', 2374, 2477, PI); [2376, 2384, 2412, 2446, 2456, 2484].forEach(function (x, j) { P('swtrans', x, 2527 + (j % 2) * 0.6, 0, 0); });
    HIGH.forEach(function (f) { P('swstring', (f[0] + f[2]) / 2, (f[1] + f[3]) / 2 + (f[0] === f[2] ? -0.2 : 0), f[0] === f[2] ? PI / 2 : 0, f[4] - 3.5 - 0.15); }); LOW.forEach(function (f) { P('swstring', (f[0] + f[2]) / 2, (f[1] + f[3]) / 2, f[0] === f[2] ? PI / 2 : 0, f[4] - 3.4 - 0.15); });
    [[2339, 2476, 0.8], [2522, 2476, -0.8], [2400, 2498, 0], [2470, 2498, 0]].forEach(function (p) { P('lighttower', p[0], p[1], p[2]); });
  } });
  RP.sys.add('volts', { order: 41, init: function () { RP.City.on('tile', function (t) {
    if (t.k !== '9_9') return; var o = t.stLamps || new Float32Array(0), l = [2341, 13, 2478, 2, 2520, 13, 2478, 2, 2400, 13, 2500, 2, 2470, 13, 2500, 2], q = new Float32Array(o.length + l.length); q.set(o); q.set(l, o.length); t.stLamps = q;
  }); } });
})();
