/*
 * Little Island: a garden with hills, carried over the river by more than a hundred concrete tulips. h(x, z) is how high it lies there (over
 * the sidewalk); everything else (ground, plants, lamps, people's feet) follows it. The city's flat pier goes away (erase).
 */
(function () {
  'use strict';
  var K = RP.Parks, TAU = Math.PI * 2, X0 = -1045.4, X1 = -943.6, Z0 = 2519.8, Z1 = 2619.1, AX = -1043, AZ = 2552;
  function g(x, z, a, b, s) { var u = (x - a) / s, v = (z - b) / s; return Math.exp(-(u * u + v * v) / 2); }
  function sm(a, b, t) { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }
  function h(x, z) {
    if (x > X1 - 0.5 && z > 2578) return 3.2 * (1 - sm(X1, -906, x));                                     // the south bridge
    if (z < Z0 + 3 && x > -988 && z < 2523 - Math.max(0, x + 975) * 0.33) return 3.2 * (1 - sm(-984, -914, x));   // the north one
    var y = 3.2 + 14.5 * g(x, z, -1046, 2620, 17) + 9 * g(x, z, -1042, 2520, 12) + 5.5 * g(x, z, -948, 2525, 12) + 3.5 * g(x, z, -1010, 2600, 12) + 3 * g(x, z, -950, 2616, 12);
    var r = Math.hypot(x - AX, z - AZ), a = Math.atan2(z - AZ, x - AX), k = (1 - sm(1.0, 1.3, Math.abs(a))) * (1 - sm(24, 28, r)); return y + (1.0 + Math.max(0, r - 7.5) * 0.4 - y) * k;
  }
  K.add('little', { near: 480, h: h, erase: [[-1060, 2508, -942, 2632], [-992, 2486, -911, 2524], [-944, 2581, -905, 2592]], stone: 'pkConc', lamp: 'parklamp',
    things: function (S, p, L) {
      [[-985, 2535], [-975, 2560], [-978, 2590], [-1000, 2560], [-1012, 2575], [-1025, 2594], [-1000, 2606], [-960, 2540], [-1015, 2535], [-962, 2606]].forEach(function (q) { K.lampAt(S, p, L, q[0], q[1], 0); });
      K.scatter(p, S, ['pkwire1', 'pkwire2'], -978, 2572, -962, 2596, 3.2, 0.6, ['hexa', 'pave', 'conc']); K.umb(p, S, [[-972, 2577], [-968, 2584], [-974, 2590]], [0.75, 0.62, 0.3]);
      // a rail round the edge
      var e = [X0 + 0.5, Z0 + 0.5, X1 - 0.5, Z1 - 0.5], i, n = 50, run = function (a, b, c, d) { var m = h((a + c) / 2, (b + d) / 2); if (c > X1 - 1 && a > X1 - 1 && b > 2582 && d < 2591) return; if (b < Z0 + 1 && d < Z0 + 1 && a > -988 && a < -968) return; K.run(p, S, 'rail', a, b, c, d, 0.15 + m); };
      for (i = 0; i < n; i++) { var t = i / n, u = (i + 1) / n, x = e[0] + (e[2] - e[0]) * t, x2 = e[0] + (e[2] - e[0]) * u, z = e[1] + (e[3] - e[1]) * t, z2 = e[1] + (e[3] - e[1]) * u; run(x, e[1], x2, e[1]); run(x, e[3], x2, e[3]); run(e[0], z, e[0], z2); run(e[2], z, e[2], z2); }
      for (i = 0; i < 20; i++) { t = i / 20; u = (i + 1) / 20; [[-944, 2583.7, -905.5, 2583.7], [-944, 2589.3, -905.5, 2589.3], [-960, 2516.4, -912, 2498.8], [-986, 2517.7, -914.4, 2493.8]].forEach(function (q) { var a = q[0] + (q[2] - q[0]) * t, b = q[1] + (q[3] - q[1]) * t, c = q[0] + (q[2] - q[0]) * u, d = q[1] + (q[3] - q[1]) * u; K.run(p, S, 'rail', a, b, c, d, 0.15 + h((a + c) / 2, (b + d) / 2)); }); }
    },
    build: [function (k) {   // the tulips: petals of concrete on a pile, each as high as what it carries
      var n = 12, i, j; for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
        if (i > 1 && j > 1 && i < n - 2 && j < n - 2) continue; var st = (X1 - X0) / n, x = X0 + (i + 0.5) * st, z = Z0 + (j + 0.5) * (Z1 - Z0) / n, y = 1e9, a; [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { y = Math.min(y, h(x + q[0] * 4, z + q[1] * 4)); }); y += 0.1; var r = st / 2 + 0.25, v = ((i * 7 + j * 5) % 4) * 0.35;
        k.at(x, z, (i * 3 + j * 5) % 4 * TAU / 4 + 0.1, 0); k.lathe(0, 0, [[0.5, -4], [0.46, y - 5.2 + v], [0.62, y - 4.5 + v], [1.25, y - 3.7 + v], [2.3, y - 2.7 + v * 0.6], [3.3, y - 1.7], [r - 0.35, y - 0.7], [r, y - 0.1], [r, y + 0.12], [r - 0.6, y + 0.12]], 12, 'pkConc', { sq: 3.2 }); a = 0; void a; k.at();
      }
    }, function (k) {   // its edge, down to the tulips; the bridges' beams and legs
      var i, n = 60; function skirt(a, b, c, d, N, dep) { var y0 = 0.17 + h(a, b), y1 = 0.17 + h(c, d); K.face(k, [[a, y0, b], [c, y1, d], [c, y1 - dep, d], [a, y0 - dep, b]], 'pkConc', N); }
      for (i = 0; i < n; i++) { var t = i / n, u = (i + 1) / n, x = X0 + (X1 - X0) * t, x2 = X0 + (X1 - X0) * u, z = Z0 + (Z1 - Z0) * t, z2 = Z0 + (Z1 - Z0) * u; skirt(x + 0.05, Z0 + 0.02, x2 + 0.05, Z0 + 0.02, [0, 0, -1], 1.7); skirt(x, Z1, x2, Z1, [0, 0, 1], 1.9); skirt(X0, z, X0, z2, [-1, 0, 0], 1.9); skirt(X1 - 0.52, z, X1 - 0.52, z2, [1, 0, 0], 1.7); }
      [[-944, 2583.5, -905, 2583.5, -905, 2589.5, -944, 2589.5], [-987, 2518, -914, 2493.5, -911.5, 2499, -960, 2516.5]].forEach(function (q) { for (i = 0; i < 14; i++) { var t = i / 14, u = (i + 1) / 14, A = function (a, b, s) { return a + (b - a) * s; }, l0 = [A(q[0], q[2], t), A(q[1], q[3], t)], l1 = [A(q[0], q[2], u), A(q[1], q[3], u)], r0 = [A(q[6], q[4], t), A(q[7], q[5], t)], r1 = [A(q[6], q[4], u), A(q[7], q[5], u)]; skirt(l0[0], l0[1], l1[0], l1[1], [0, 0, -1], 0.7); skirt(r0[0], r0[1], r1[0], r1[1], [0, 0, 1], 0.7); K.face(k, [[l0[0], h(l0[0], l0[1]) - 0.5, l0[1]], [l1[0], h(l1[0], l1[1]) - 0.5, l1[1]], [r1[0], h(r1[0], r1[1]) - 0.5, r1[1]], [r0[0], h(r0[0], r0[1]) - 0.5, r0[1]]], 'pkConc', [0, -1, 0]); if (i % 4 === 2) [l0, r0].forEach(function (o) { var mx = (l0[0] + r0[0]) / 2, mz = (l0[1] + r0[1]) / 2; k.lathe(o[0] + (mx - o[0]) * 0.35, o[1] + (mz - o[1]) * 0.35, [[0.4, -4], [0.4, h(o[0], o[1]) - 0.3]], 10, 'pkConc'); }); } });
    }, function (k) {   // the amphitheatre: benches of wood in arcs, looking out over the stage to the river
      var r, j; for (j = 0; j < 11; j++) { r = 8.6 + j * 1.45; var y = 0.15 + h(AX + r, AZ), n = Math.round(r * 1.1), i; for (i = 0; i < n; i++) { var a = -0.92 + (i + 0.5) / n * 1.84, x = AX + Math.cos(a) * r, z = AZ + Math.sin(a) * r, w = r * 1.84 / n; if (Math.abs(a - 0.3) < 0.9 / r || Math.abs(a + 0.35) < 0.9 / r) continue; k.box(x, z, 0.5, w * 0.97, y + 0.02, y + 0.5, 'pkTeak', { yaw: -a, plain: true }); k.solid(x, z, 0.25, w / 2, y, y + 0.5, -a); } }
      k.lathe(AX + 1.2, AZ, [[6.4, 0.6], [6.4, 1.32], [0, 1.33]], 28, 'pkTeak');
    }] });
})();
