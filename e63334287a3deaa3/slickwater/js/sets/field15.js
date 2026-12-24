/*
 * The ball field beside the power plant, 15th to 16th Street east of Avenue C, as New York State's aerial photograph of 2024 has it: artificial turf with a big and a small soccer pitch, over them the clay
 * of two softball diamonds back to back, a paved strip with stands along 16th Street, batting cages on the west side. The map had a lawn there. Its ground is a park's (RP.Parks), its fences are a set's.
 */
(function () {
  'use strict';
  if (!RP.Parks || !RP.Parks.add) return;
  var B = [2374, 2290, 2496, 2364], CX = 2434, CZ = 2328, PI = Math.PI;
  function cm(l) { return l.map(function (v, i) { return Math.round((v - B[i & 1]) * 100); }); }
  // a round patch of clay, cut off at x0 and x1 and at z1 (the backstop's corner)
  function clay(x, z, r, x0, x1, z1, n) { var o = []; for (var i = 0; i < n; i++) { var a = i / n * PI * 2, p = Math.max(x0, Math.min(x1, x + Math.cos(a) * r)), q = Math.min(z1, z + Math.sin(a) * r); o.push(p, q); } return o; }
  function dot(x, z, r) { return clay(x, z, r, -1e9, 1e9, 1e9, 14); } function box(x0, z0, x1, z1) { return [x0, z0, x1, z0, x1, z1, x0, z1]; }
  // [the clay's middle x, z; its cuts; the grass inside; the mound; home]
  var ONE = clay(2400.5, 2343.6, 14.6, 2387.2, 2420, 2355.6, 44), TWO = clay(2477.6, 2343.6, 14.6, 2458, 2490.6, 2355.6, 44), IN1 = box(2391, 2336.4, 2406, 2350), IN2 = box(2471, 2336.4, 2486.6, 2350);
  var FIELD = [2389.6, 2302, 2456, 2302, 2456, 2297, 2491.4, 2297, 2491.4, 2357.8, 2386.6, 2357.8, 2386.6, 2334, 2380.4, 2328, 2389.6, 2312];
  var g = [['turf', 0, cm(FIELD), cm(ONE), cm(TWO)], ['gravel', 0, cm(ONE), cm(IN1)], ['gravel', 0, cm(TWO), cm(IN2)], ['turf', 0, cm(IN1), cm(dot(2399, 2343.6, 1.5))], ['turf', 0, cm(IN2), cm(dot(2479, 2343.6, 1.5))], ['gravel', 0, cm(dot(2399, 2343.6, 1.5))], ['gravel', 0, cm(dot(2479, 2343.6, 1.5))],
    ['conc', 0, cm(box(2389.6, 2296, 2456, 2302))], ['court', 0, cm([2376, 2333, 2380.4, 2328, 2386.6, 2334, 2386.6, 2350, 2376, 2350])], ['conc', 0, cm(box(2376, 2350, 2386.6, 2359))], ['conc', 0, cm(box(2386.6, 2357.8, 2491.4, 2359))]];
  RP.Parks.add('field15', { box: B, near: 200, J: { b: B, g: g, l: [], t: [], e: [], s: [], n: [], r: [], p: { bin: cm([2392, 2299]).concat(0, cm([2452, 2299]), 0), drink: cm([2421, 2297.4]).concat(0) },
    f: [['soccer', 4890, 4000, 0, 3320, 2400], ['soccer', 10050, 3680, 90, 2720, 1340]] },
    things: function () { var p = this.p || RP.Parks.by.field15; p.paint = p.paint || []; [[2391.6, 2353, 2391.6, 2331, 2413.6, 2353], [2486.4, 2353, 2486.4, 2331, 2464.4, 2353]].forEach(function (h) {   // (foul lines, bases, home)
      [[h[0], h[1], h[2], h[3]], [h[0], h[1], h[4], h[5]]].forEach(function (l) { var dx = l[2] - l[0], dz = l[3] - l[1], d = Math.hypot(dx, dz), nx = -dz / d * 0.05, nz = dx / d * 0.05; p.paint.push([[l[0] + nx, l[1] + nz, l[2] + nx, l[3] + nz, l[2] - nx, l[3] - nz, l[0] - nx, l[1] - nz], 0.024]); });
      var s = h[4] > h[0] ? 1 : -1; [[0, 0], [0, -17.5], [17.5 * s, -17.5], [17.5 * s, 0]].forEach(function (q) { var x = h[0] + q[0], z = h[1] + q[1]; p.paint.push([[x - 0.25, z - 0.25, x + 0.25, z - 0.25, x + 0.25, z + 0.25, x - 0.25, z + 0.25], 0.028]); }); }); } });

  function at(l) { return l.map(function (p) { return [p[0] - CX, p[1] - CZ]; }); }
  var LOT = at([[2376, 2359], [2491.8, 2359], [2491.8, 2295.8], [2389.4, 2295.8], [2389.4, 2311.8], [2376, 2332.6]]);
  RP.Sets.define('field15', { x: CX, z: CZ, yaw: 0, y: 0.15, r: 66, area: LOT, clear: LOT, spots: { gate: [-4, 34, PI] }, build: function (L) {
    var G = '#7e8580', o = { h: 3.6, tint: G }; function f(p, q) { L.fence(at(p), q || o); }
    // all round: low along 16th Street, high behind the diamonds and the goals; a way in from 15th Street, two from 16th
    f([[2376, 2359], [2388, 2359]]); f([[2388, 2359], [2430, 2359]], { h: 3.6, tint: G, gaps: [[36, 40.6]] }); f([[2430, 2359], [2491.8, 2359]]); f([[2491.8, 2359], [2491.8, 2295.8]]); f([[2491.8, 2295.8], [2389.4, 2295.8]], { h: 2.44, tint: G, gaps: [[36, 40], [88, 92]] }); f([[2389.4, 2295.8], [2389.4, 2311.8], [2376, 2332.6], [2376, 2359]]);
    // the backstops: two walls of netting that meet behind home
    [[2387.4, 1], [2490.8, -1]].forEach(function (b) { f([[b[0], 2340], [b[0], 2353], [b[0] + 4 * b[1], 2357.2], [b[0] + 16 * b[1], 2357.2]], { h: 5.4, tint: G }); });
    // the cages
    [2379.6, 2383.2].forEach(function (x) { f([[x, 2334.6], [x, 2350]], { h: 3.2, tint: '#4d5452', brk: false }); }); f([[2376.2, 2350], [2386.4, 2350]], { h: 3.2, tint: '#4d5452', gaps: [[1.2, 2.6], [4.8, 6.2], [8.2, 9.6]] });
    // stands and benches
    [2398, 2408, 2438, 2447].forEach(function (x) { L.add('bleacher', x - CX, 2298.6 - CZ, 0); }); [[2402, 2358.2, PI], [2475, 2358.2, PI]].forEach(function (b) { L.add('bleacher', b[0] - CX, b[1] - CZ, b[2]); });
    [[2389.5, 2332.4], [2489.6, 2332.4]].forEach(function (p, i) { L.add('drum', p[0] - CX, p[1] - CZ, i); });
  } });
})();
