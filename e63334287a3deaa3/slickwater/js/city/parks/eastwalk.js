/*
 * The East River walk from 54th to 60th Street (part of parks.js): a deck on piles that stands off the shore, the river on both sides of it.
 * On the land side a path of pale concrete for bicycles and walkers, then a bed of grasses and young trees, then a promenade by the river, a
 * step lower, of grey six-sided pavers in three shades. At its downtown end a bridge over the highway to the foot of 54th Street.
 * Its edges were read off New York's public air photographs of 2025, its make-up seen in open photos (credits/parks.md).
 */
(function () {
  'use strict';
  var K = RP.Parks, Y = 0.17, E = Math.PI / 2, TAU = Math.PI * 2, C = 'pkConc', R = 'pkIron';
  // z, the deck's land side, its river side
  var EDGE = [[-1167, 1952, 1964.4], [-1140, 1952.6, 1964.8], [-1100, 1954.6, 1966.4], [-1040, 1957.6, 1970], [-1000, 1957.9, 1970.3], [-840, 1958, 1970.3], [-820, 1956.4, 1968.6], [-800, 1953.8, 1966.4], [-780, 1950.6, 1963.2], [-740, 1942.4, 1954.4], [-700, 1933, 1946.2], [-681, 1929.4, 1943], [-680.9, 1929.4, 1949.4], [-645, 1924.4, 1944.6]];
  function on(L, z, i) { for (var n = 0; n + 2 < L.length && z > L[n + 1][0]; n++); var a = L[n], b = L[n + 1], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))); return a[i] + (b[i] - a[i]) * t; }
  function W(z) { return on(EDGE, z, 1); } function V(z) { return on(EDGE, z, 2); }
  var RISE = [[-1167, 0], [-1085, 0], [-1045, 0.95], [-735, 0.95], [-700, 0], [-645, 0]]; function H(z) { return Y + on(RISE, z, 1); }
  function h(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
  var PATH = 6.9, BED = 9.3;   // from the land side: the path, the bed, the promenade
  function q(k, x0, x1, za, zb, y, st) { K.face(k, [[W(za) + x0, y(za), za], [W(za) + x1, y(za), za], [W(zb) + x1, y(zb), zb], [W(zb) + x0, y(zb), zb]], st, [0, 1, 0]); }
  function up(d) { return function (z) { return H(z) + d; }; }
  function low() { return Y; }
  function steps(a, b, f) { var z = a, n = 0; while (z < b - 0.01) { var e = Math.min(b, (Math.floor(z / 10 + 1e-6) + 1) * 10); EDGE.concat(RISE).forEach(function (p) { if (p[0] > z + 0.01 && p[0] < e) e = p[0]; }); f(z, e, n++); z = e; } }
  function slab(k, xa, xb, za, zb, wa, wb, ya, yb) { var dx = xb - xa, dz = zb - za, l = Math.hypot(dx, dz); k.solids.push({ x: (xa + xb) / 2, z: (za + zb) / 2, hx: (wa + wb) / 4, hz: l / 2 + 0.05, y0: Math.min(ya, yb) - 0.6, y1: Math.max(ya, yb), ramp: Math.abs(ya - yb) > 0.01 ? [ya, yb] : undefined, yaw: Math.atan2(dx, dz), mat: 'stone' }); }
  function deck(a, b) { return function (k) {
    steps(a, b, function (z, e, n) {
      var m = (z + e) / 2, wa = V(z) - W(z), wb = V(e) - W(e), s = -700, bed = m < s, i;
      if (bed) { q(k, 0, 0.45, z, e, up(0.12), 'pkGraniteP'); q(k, 0.45, PATH, z, e, up(0), C); q(k, 0.78, 1.12, z, e, up(0.008), 'pkGraniteP'); for (var g0 = z + 0.1; g0 < e - 0.1; g0 += 0.2) q(k, 0.82, 1.08, g0, g0 + 0.075, up(0.013), 'pkIron'); q(k, 1.4, 1.54, z, e, up(0.008), 'pkWhite'); q(k, PATH - 0.5, PATH - 0.36, z, e, up(0.008), 'pkWhite'); q(k, PATH, BED, z, e, function (z) { return (H(z) + Y) / 2 + 0.06; }, 'pkSoil');
        [[PATH, 1, up(0.1)], [BED, -1, function () { return Y + 0.14; }]].forEach(function (g) { q(k, g[0] - 0.12, g[0] + 0.12, z, e, g[2], 'pkGraniteP'); [-0.12, 0.12].forEach(function (o) { var x = g[0] + o; K.face(k, [[W(z) + x, Y - 0.1, z], [W(e) + x, Y - 0.1, e], [W(e) + x, g[2](e), e], [W(z) + x, g[2](z), z]], 'pkGraniteP', [o, 0, 0]); }); });
        q(k, BED, Math.min(wa, wb), z, e, low, 'pkPath'); if (Math.abs(wa - wb) > 0.02) K.face(k, [[W(z) + Math.min(wa, wb), Y, z], [V(z), Y, z], [V(e), Y, e], [W(e) + Math.min(wa, wb), Y, e]], 'pkPath', [0, 1, 0]);
        for (var c = Math.ceil(z / 9) * 9; c < e; c += 9) q(k, 3.9, 4.02, c, Math.min(c + 1.3, b), up(0.008), 'pkGold');
        slab(k, W(z) + PATH / 2, W(e) + PATH / 2, z, e, PATH, PATH, H(z), H(e)); slab(k, W(z) + (PATH + BED) / 2, W(e) + (PATH + BED) / 2, z, e, 2.4, 2.4, (H(z) + Y) / 2 + 0.1, (H(e) + Y) / 2 + 0.1); slab(k, (W(z) + BED + V(z)) / 2, (W(e) + BED + V(e)) / 2, z, e, wa - BED, wb - BED, Y, Y);
      } else { K.face(k, [[W(z), Y, z], [V(z), Y, z], [V(e), Y, e], [W(e), Y, e]], C, [0, 1, 0]); slab(k, (W(z) + V(z)) / 2, (W(e) + V(e)) / 2, z, e, wa, wb, Y, Y); }
      // the edge beam on both sides, its underside, the piles
      K.face(k, [[W(z), -0.95, z], [W(e), -0.95, e], [W(e), H(e) + 0.12, e], [W(z), H(z) + 0.12, z]], C, [-1, 0, 0]); K.face(k, [[V(z), -0.95, z], [V(e), -0.95, e], [V(e), Y, e], [V(z), Y, z]], C, [1, 0, 0]);
      if (n % 2 === 0) [1.4, (wa) / 2, wa - 1.4].forEach(function (o) { k.tube([[W(z) + o, -4, z + 1], [W(z) + o, -0.6, z + 1]], 0.38, 7, C); });
    });
    [[a, -1], [b, 1]].forEach(function (g) { K.face(k, [[W(g[0]), -0.95, g[0]], [V(g[0]), -0.95, g[0]], [V(g[0]), Y, g[0]], [W(g[0]), Y, g[0]]], C, [0, 0, g[1]]); });
  }; }
  // the pavers: dark and speckled ones laid over the plain grey, thick along both edges and in drifts between
  function pavers(a, b) { return function (k) {
    var r = 0.29, dx = r * 1.5, dz = r * Math.sqrt(3), z1 = Math.min(b, -702), z, i; for (z = a + 0.4; z < z1; z += dz) for (i = 0; i < 9; i++) {
      var u = BED + 0.45 + i * dx, cz = z + (i & 1 ? dz / 2 : 0), w = V(cz) - W(cz); if (u > w - 0.35) break; var edge = Math.min(u - BED, w - u), d = Math.sin(cz * 0.21) * 0.5 + Math.sin(cz * 0.083 + u) * 0.5, f = h(i * 3.1, Math.round(cz * 10)); if (edge > 0.75 + d * 1.1 && f < 0.93) continue;
      var p = [], x = W(cz) + u; for (var j = 0; j < 6; j++) p.push([x + Math.cos(j * TAU / 6) * r * 0.95, Y + 0.006, cz + Math.sin(j * TAU / 6) * r * 0.95]); K.face(k, p, f > 0.52 ? 'pkMarble' : f > 0.24 ? 'pkSlate' : 'pkKerb', [0, 1, 0]);
    }
  }; }
  function things(a, b, tail) { return function (S, p, L) {
    var P = RP.Pool, z, i; steps(a, b, function (z, e) {
      K.run(p, S, 'fence', W(z) + 0.2, z, W(e) + 0.2, e, Math.max(H(z), H(e)) + 0.1, 1.15); K.run(p, S, 'fence', V(z) - 0.2, z, V(e) - 0.2, e, Y, 1.15); if (Math.min(H(z), H(e)) > Y + 0.5 && e <= -735) K.run(p, S, 'fence', W(z) + PATH - 0.05, z, W(e) + PATH - 0.05, e, H(z) + 0.05, 1.1); });
    var end = Math.min(b, -702); for (z = a + 2; z < end; z += 0.8) for (i = 0; i < 3; i++) { var x = W(z) + PATH + 0.45 + i * 0.72 + (h(z, i) - 0.5) * 0.35, f = h(Math.floor(z / 4), i) * 0.75 + h(i, z) * 0.25, y = (H(z) + Y) / 2 + 0.05, s = 0.6 + 0.4 * h(z, 7); S.add(f < 0.42 ? 'pkgrass' : f < 0.62 ? 'bush' : f < 0.8 ? 'fern' : 'tall', x, y, z + h(i, z) * 0.4, h(z, i) * 40, s, f > 0.42 && f < 0.62 ? s * 0.75 : s, P.tint(0.85 + 0.3 * h(z, 2), 0.95, 0.88)); }
    function tree(x, z, y, i) { var t = 4.4 + h(z, 5) * 1.6; RP.Flora.addTree(S, ['pear', 'locust', 'cherry', 'pear', 'locust'][i % 5], x, y, z, i * 1.9, t, 1, ''); K.solid(p, { x: x, z: z, hx: 0.09, hz: 0.09, y0: y, y1: y + 3, mat: 'wood' }); }
    for (z = Math.ceil(a / 9) * 9 + 4, i = 0; z < end - 2; z += 9, i++) tree(W(z) + (PATH + BED) / 2, z, (H(z) + Y) / 2, Math.abs(Math.round(z / 9)));
    function bench(x, z, yaw) { S.add('bench', x, Y, z, yaw); p.seats.push([x, Y, z, yaw]); K.solid(p, { x: x, z: z, hx: 0.9, hz: 0.27, y0: Y, y1: Y + 0.6, yaw: yaw, mat: 'wood' }); }
    for (z = Math.ceil(a / 26) * 26 + 6; z < end - 6; z += 26) [0, 2.3, 4.6].forEach(function (d) { bench(W(z + d) + BED + 0.55, z + d, E); });
    for (z = Math.ceil(a / 30) * 30 + 12; z < b - 3; z += 30) { var x = W(z) + PATH + 0.35, y = H(z); S.add('parklamp', x, y, z, 0); L.push(x, y + 3.1, z, 2); K.solid(p, { x: x, z: z, hx: 0.12, hz: 0.12, y0: y, y1: y + 2.9, mat: 'metal' }); }
    if (tail) tail(S, p, L, tree, bench);
  }; }
  function add(id, a, b, o, tail) { var x0 = 1e9, x1 = -1e9; steps(a, b, function (z, e) { x0 = Math.min(x0, W(z), W(e)); x1 = Math.max(x1, V(z), V(e)); }); var B = [Math.floor(x0) - 2, Math.floor(a), Math.ceil(x1) + 1, Math.ceil(b)]; if (o.x0) B[0] = o.x0; K.add(id, { box: B, J: { b: B, g: [], l: [], t: [], e: [], p: {}, s: [], n: [], r: [] }, near: 260, bench: 'bench', touch: o.touch, build: [deck(a, b), pavers(a, b)].concat(o.build || []), things: things(a, b, tail) }); }

  // the uptown stretch begins on the land under the bridge; boulders lie between it and the highway
  // (the river's old edge runs under the deck: nobody else puts a railing or a lamp there)
  K.claims.push(function (x, z, m) { return z > -1169 - m && z < -643 + m && x > W(z) - m && x < V(z) + m; });
  add('erwalk1', -1167, -1010, { build: [function (k) { for (var i = 0; i < 90; i++) { var z = -1112 + (i >> 1) * 1.3 + h(i, 6) * 0.8, x = 1950.6 + (i & 1) * 1.9 + h(i, 1) * 1.1 + (z + 1112) * 0.03, s = 0.6 + h(i, 2) * 0.55; k.at(x, z, h(i, 3) * 3, 0); var w = s * 0.75, d = s * 0.5, t = s * (0.45 + h(i, 4) * 0.35), l = (h(i, 5) - 0.5) * 0.6; [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (g) { var A = g[0] ? [[g[0] * w, -0.4, -d], [g[0] * w, -0.4, d], [g[0] * w * 0.86, t + l * g[0], d * 0.9], [g[0] * w * 0.86, t + l * g[0], -d * 0.9]] : [[-w, -0.4, g[1] * d], [w, -0.4, g[1] * d], [w * 0.86, t + l, g[1] * d * 0.9], [-w * 0.86, t - l, g[1] * d * 0.9]]; K.face(k, A, 'pkRock', [g[0], 0.1, g[1]]); }); K.face(k, [[-w * 0.86, t - l, -d * 0.9], [w * 0.86, t + l, -d * 0.9], [w * 0.86, t + l, d * 0.9], [-w * 0.86, t - l, d * 0.9]], 'pkRock', [0, 1, 0]); k.at(); k.solid(x, z, s * 0.6, s * 0.4, 0, t, h(i, 3) * 3); } }] });
  add('erwalk2', -1010, -840, {});

  // the downtown end: a wider square on the water, and the bridge that curls up from it, over the highway and down by stairs to 54th Street
  var B = [[1925.5, -652.5], [1920.5, -653.6], [1916.6, -657.4], [1915.8, -663], [1917.4, -671], [1921.6, -680], [1924.6, -687], [1924.4, -693], [1921, -698], [1915.6, -700.6], [1910.4, -701.6], [1883.4, -705]], TOP = 5.35, HW = 1.8, D = [0], i;
  for (i = 1; i < B.length; i++) D.push(D[i - 1] + Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1])); var UP = D[10];
  function by(d) { return Y + (TOP - Y) * Math.min(1, d / UP); }
  function side(i, s) { var a = B[Math.max(0, i - 1)], b = B[Math.min(B.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [B[i][0] - (b[1] - a[1]) / l * HW * s, by(D[i]), B[i][1] + (b[0] - a[0]) / l * HW * s]; }
  function sub(v, d) { return [v[0], v[1] + d, v[2]]; }
  add('erwalk3', -840, -645, { x0: 1874, build: [function (k) {
    for (var i = 0; i + 1 < B.length; i++) {
      var a = side(i, -1), b = side(i, 1), c = side(i + 1, 1), d = side(i + 1, -1), T = i === 10 ? 1.0 : 0.7; K.face(k, [a, b, c, d], C, [0, 1, 0]); K.face(k, [a, b, c, d].map(function (v) { return sub(v, -T); }), R, [0, -1, 0]);
      [[a, d, -1], [b, c, 1]].forEach(function (g) { var n = [-(B[i + 1][1] - B[i][1]) * g[2], 0, (B[i + 1][0] - B[i][0]) * g[2]], l = Math.hypot(g[1][0] - g[0][0], g[1][2] - g[0][2]), m = Math.max(1, Math.round(l / 1.3)), j; K.face(k, [sub(g[0], -T), sub(g[1], -T), sub(g[1], 0.12), sub(g[0], 0.12)], C, n, true); k.tube([sub(g[0], 1.12), sub(g[1], 1.12)], 0.04, 6, 'pkSteel'); [0.3, 0.55, 0.8].forEach(function (y) { k.tube([sub(g[0], y), sub(g[1], y)], 0.014, 3, 'pkSteel'); });
        for (j = 0; j < m; j++) { var t = j / m, v = [0, 1, 2].map(function (q) { return g[0][q] + (g[1][q] - g[0][q]) * t; }); k.tube([v, sub(v, 1.12)], 0.025, 4, 'pkSteel'); }
        k.solid((g[0][0] + g[1][0]) / 2, (g[0][2] + g[1][2]) / 2, 0.07, l / 2 + 0.03, Math.min(g[0][1], g[1][1]) - T, Math.max(g[0][1], g[1][1]) + 1.1, Math.atan2(g[1][0] - g[0][0], g[1][2] - g[0][2])); });
      slab(k, B[i][0], B[i + 1][0], B[i][1], B[i + 1][1], HW * 2 + 0.1, HW * 2 + 0.1, by(D[i]), by(D[i + 1]));
      if (i > 1 && i < 10) k.tube([[B[i][0], -4, B[i][1]], [B[i][0], by(D[i]) - 0.6, B[i][1]]], 0.42, 8, C);
    }
    // over the highway: two arches of white tube that lean on the deck's edges, a pier on each side of the road
    [-1, 1].forEach(function (s) { var a = side(10, s), b = side(11, s), p = [], j; for (j = 0; j <= 12; j++) { var t = j / 12; p.push([a[0] + (b[0] - a[0]) * t, TOP + Math.sin(t * Math.PI) * 2.6, a[2] + (b[2] - a[2]) * t]); } k.tube(p, 0.13, 6, 'pkWhite'); for (j = 1; j < 12; j++) k.tube([[p[j][0], TOP, p[j][2]], p[j]], 0.035, 4, 'pkWhite'); });
    [[1911.6, -701.4], [1883.6, -705]].forEach(function (p) { k.box(p[0], p[1], 1, 3.4, 0, TOP - 1, C, { yaw: -0.125, plain: true, top: null }); k.solid(p[0], p[1], 0.5, 1.7, 0, TOP - 1, -0.125); });
    // the landing on 54th Street's side and its stairs, down uptown
    var x0 = 1880, x1 = 1883.6, z0 = -706.8, z1 = -703.2, n = 28, r = 0.34, st = (TOP - Y) / n, j; k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, TOP, C, { plain: true }); k.solid((x0 + x1) / 2, (z0 + z1) / 2, 1.8, 1.8, 0, TOP);
    for (j = 0; j < n; j++) k.box((x0 + x1) / 2, z0 - (j + 0.5) * r, x1 - x0, r, 0, TOP - j * st - st, C, { plain: true }); var ze = z0 - n * r; k.solids.push({ x: (x0 + x1) / 2, z: (z0 + ze) / 2, hx: 1.8, hz: (z0 - ze) / 2, y0: 0, y1: TOP, ramp: [Y, TOP], yaw: 0, mat: 'stone' });
    function bar(a, b) { [1.1, 0.75, 0.4].forEach(function (y, i) { k.tube([sub(a, y), sub(b, y)], i ? 0.016 : 0.035, i ? 3 : 6, 'pkSteel'); }); for (var j = 0; j <= 5; j++) { var v = [0, 1, 2].map(function (q) { return a[q] + (b[q] - a[q]) * j / 5; }); k.tube([v, sub(v, 1.1)], 0.025, 4, 'pkSteel'); } }
    [x0 + 0.08, x1 - 0.08].forEach(function (x) { bar([x, TOP, z0], [x, Y, ze]); k.solids.push({ x: x, z: (z0 + ze) / 2, hx: 0.06, hz: (z0 - ze) / 2, y0: 0, y1: TOP + 1.1, ramp: [Y + 1.1, TOP + 1.1], yaw: 0, mat: 'metal' }); }); bar([x0 + 0.08, TOP, z0], [x0 + 0.08, TOP, z1]); bar([x0, TOP, z1 - 0.08], [x1, TOP, z1 - 0.08]); k.solid(x0 + 0.08, (z0 + z1) / 2, 0.06, 1.8, TOP, TOP + 1.1); k.solid((x0 + x1) / 2, z1 - 0.08, 1.8, 0.06, TOP, TOP + 1.1);
    K.face(k, [[1875.5, 0.18, -726], [1883.6, 0.18, -726], [1883.6, 0.18, ze], [1880, 0.18, ze]], C, [0, 1, 0]);
  }] }, function (S, p, L, tree, bench) {   // the square: planters with trees, long rows of benches towards the river, a rail across the end
    K.run(p, S, 'fence', W(-645) + 0.3, -645.3, V(-645) - 0.2, -645.3, Y, 1.15); K.run(p, S, 'fence', V(-681.1), -680.8, V(-680.8), -680.8, Y, 1.15);
    [[1936, -672], [1935, -661], [1934, -652]].forEach(function (q, i) { tree(q[0], q[1], Y, i * 3 + 1); for (var j = 0; j < 14; j++) { var a = j * 2.4, r = 0.4 + (j % 3) * 0.5; S.add(j % 3 ? 'pkgrass' : 'bush', q[0] + Math.sin(a) * r, Y, q[1] + Math.cos(a) * r, a, 0.75, 0.7); } });
    [-676, -668, -656].forEach(function (z) { bench(1941, z, E); bench(1941, z + 2.3, E); });
  });
})();
