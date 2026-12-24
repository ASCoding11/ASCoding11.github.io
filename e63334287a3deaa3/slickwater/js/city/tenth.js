/*
 * The foot of Tenth Avenue at Gansevoort Street (RP.Tenth): two lanes run down beside Route 9A, and the rest of the old roadway is a blue
 * painted square with planters and boulders, after the State of New York's aerial pictures of 2024. A photograph from the ground was not found:
 * the square's place, colour and big things are measured, what grows in the planters is ours.
 */
(function () {
  'use strict';
  var T = RP.Tenth = {}, A = [-780.5, 2792], B = [-758, 2828], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, YAW = Math.atan2(ux, uz);
  // u metres down the square's edge along the lanes, v metres in from it (towards the houses)
  function at(u, v) { return [A[0] + ux * u + uz * v, A[1] + uz * u - ux * v]; }
  function line(k, a, b, w) { return [k, a[0], a[1], b[0], b[1], w]; }
  // kind (paint.js), from, to, width. The square reaches under the curb: only the road shows it
  T.low = [line(37, at(0, 7), at(L, 7), 14), [37, -758.6, 2833, -752.6, 2843, 3]];
  T.top = [line(0, at(0.2, 0.18), at(L - 0.5, 0.18), 0.15), line(0, at(0.2, 0.5), at(L - 0.8, 0.5), 0.15), line(0, at(0.1, 0.1), at(0.1, 13), 0.15)];
  var D = [[-778.8, 2801.5], [-772.6, 2811.5], [-766.8, 2822], [-762.9, 2832], [-763.4, 2842], [-766.4, 2851]], i; for (i = 1; i < D.length; i++) { var a = D[i - 1], b = D[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), q = 1.5 / l; T.top.push([0, m[0] - (b[0] - a[0]) * q, m[1] - (b[1] - a[1]) * q, m[0] + (b[0] - a[0]) * q, m[1] + (b[1] - a[1]) * q, 0.13]); }
  function here(q, t) { var x = (q[1] + q[3]) / 2, z = (q[2] + q[4]) / 2; return x >= t.x0 && z >= t.z0 && x < t.x0 + 256 && z < t.z0 + 256; }
  RP.Paint.more.push(function (t, low, top) { [[T.low, low], [T.top, top]].forEach(function (p) { p[0].forEach(function (q, i) { if (here(q, t)) p[1].push(q[0], q[1], q[2], q[3], q[4], q[5], 0, i); }); }); });

  RP.Props.more.push(function (t, S) {
    if (t.x0 > -752 || t.x0 + 256 < -790 || t.z0 > 2845 || t.z0 + 256 < 2780) return; var h = RP.Flora.hash, c = RP.Pool.tint, u;
    function put(m, x, z, y, yaw, s, sy, tint) { if (x >= t.x0 && z >= t.z0 && x < t.x0 + 256 && z < t.z0 + 256) S.add(m, x, y, z, yaw, s, sy, tint); }
    function bed(p, yaw, s, sy) { put('planter1', p[0], p[1], 0, yaw, s, sy); for (var k = -1; k < 2; k++) { var r = h(p[0] + k, p[1], 5), o = k * 0.36 * s; put(r < 0.4 ? 'tuft' : r < 0.75 ? 'bush' : 'fern', p[0] + Math.cos(yaw) * o, p[1] - Math.sin(yaw) * o, 0.58 * sy, r * 6, 0.35 + 0.25 * r); } }
    for (u = 1.2; u < L - 6; u += 3.1) { var p = at(u, 0.95), r = h(p[0], p[1], 3); if (Math.round(u / 3.1) % 3 === 2) put('boulder', p[0], p[1], 0, r * 6, 0.8 + 0.3 * r); else bed(p, YAW + Math.PI / 2, 1.25, 1); }
    [[14, 6], [16.6, 6.1], [19.2, 6.2], [21.8, 6.1]].forEach(function (q) { bed(at(q[0], q[1]), YAW + Math.PI / 2, 2.3, 1); });   // the long bed in the middle
    [[5, 5], [7.5, 9.5], [12, 9], [27, 4.4]].forEach(function (q, i) { var p = at(q[0], q[1]); if (RP.City.kind(p[0], p[1]) === 0) put(i % 2 ? 'boulder' : 'bistro2', p[0], p[1], 0, i * 1.7, 1); });
    // the strip between these lanes and Route 9A is planted
    for (u = 0; u < 27; u += 0.95) { var f = u / 27, z = 2809 + 26.5 * f, w = [], j; for (j = -3; j <= 3; j += 0.25) { var g = RP.City.kind(-780.6 + 10 * f + j, z); if (g !== 0 && g !== 255) w.push(-780.6 + 10 * f + j); } if (w.length > 2) [0.3, 0.7].forEach(function (o) { var x = w[0] + (w[w.length - 1] - w[0]) * o, r = h(x, z, 9); put(r < 0.6 ? 'ivybed' : r < 0.8 ? 'bush' : 'tuft', x, z, 0.15, r * 6, r < 0.6 ? 0.95 : 0.4 + 0.25 * r); }); }
  });
})();
