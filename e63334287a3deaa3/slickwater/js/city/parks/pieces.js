/*
 * The centrepieces of the small squares and plazas a daily visitor would miss: the tilted field on its striped base in Battery Park City, the white
 * slatted canopy on the corner of Greenwich Avenue, black steel on Maiden Lane, the ship at Coenties Slip, and what stands in the
 * garden of the United Nations. Nearly all of the real pieces are younger than 1930: none is copied. What stands here is our own, of about the
 * size the laser scan of 2017 shows on each spot.
 */
(function () {
  'use strict';
  var K = RP.Parks, TAU = Math.PI * 2, Y = 0.15;
  function add(id, f, o) { K.add(id, Object.assign({ near: 170, build: [f] }, o || {})); }
  function rnd(a, b, c) { var s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); }
  // a ring that stands on edge
  function ring(k, x, y, z, r, t, yaw, s) { var P = [], i, a; for (i = 0; i <= 28; i++) { a = i / 28 * TAU; P.push([x + Math.cos(yaw) * Math.cos(a) * r, y + Math.sin(a) * r, z - Math.sin(yaw) * Math.cos(a) * r]); } k.tube(P, t, 8, s); }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  // a plate with a thickness: a convex outline [u, y] standing at x, z with u along yaw
  function plate(k, x, y, z, yaw, P, t, s) {
    var c = Math.cos(yaw), v = -Math.sin(yaw), nx = Math.sin(yaw), nz = Math.cos(yaw), i, f = function (p, e) { return [x + c * p[0] + nx * e, y + p[1], z + v * p[0] + nz * e]; }, m = [0, 0]; P.forEach(function (p) { m[0] += p[0] / P.length; m[1] += p[1] / P.length; });
    K.face(k, P.map(function (p) { return f(p, t / 2); }), s, [nx, 0, nz]); K.face(k, P.map(function (p) { return f(p, -t / 2); }), s, [-nx, 0, -nz]);
    for (i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length], u = (a[0] + b[0]) / 2 - m[0], w = (a[1] + b[1]) / 2 - m[1]; K.face(k, [f(a, t / 2), f(b, t / 2), f(b, -t / 2), f(a, -t / 2)], s, [c * u, w, v * u]); }
  }
  function leaf(w, h, y) { var P = [], i; for (i = 0; i < 9; i++) { var a = i / 8 * Math.PI; P.push([Math.sin(a) * w * (0.75 + 0.25 * Math.cos(a)), y - Math.cos(a) * h / 2]); } P.push([-w * 0.12, y]); return P; }

  // ---- the field in Battery Park City (the memorial to a famine): a quarter acre of rough grass that rises from the east to a lookout over the river, on a
  // base striped with stone and glass; in its middle the roofless walls of a cottage. The ground is measured; walls, cottage and planting are our own
  var RIM = [43.2, 5417.3, 43.2, 5409.5, 36.2, 5409.5, 30.4, 5408.8, 24.3, 5408.4, 19.7, 5408.6, 14.3, 5407.6, 9, 5408.2, 5, 5408.5, -2.8, 5408.1, -3.9, 5409, -6.7, 5413.2, -8.2, 5416.9, -9, 5421.3, -9.1, 5426.7, -3.8, 5431.5, -1.6, 5433.5, 1.7, 5435.1, 3.8, 5435, 6.8, 5436.2, 15.6, 5436.6, 17.5, 5435.7, 27.1, 5435.5, 35.7, 5434.4];
  function onRim(x, z) { for (var i = 0; i + 3 < RIM.length; i += 2) { var dx = RIM[i + 2] - RIM[i], dz = RIM[i + 3] - RIM[i + 1], t = Math.max(0, Math.min(1, ((x - RIM[i]) * dx + (z - RIM[i + 1]) * dz) / (dx * dx + dz * dz))); if (Math.hypot(x - RIM[i] - dx * t, z - RIM[i + 1] - dz * t) < 0.4) return true; } return false; }
  add('hunger', function (k, p) {
    var i, j, cx = 16, cz = 5422, H = p.own.h;
    // the stripes: thin lines of pale glass in the stone, all round, as far up as the wall goes there
    for (i = 0; i + 3 < RIM.length; i += 2) {
      var x0 = RIM[i], z0 = RIM[i + 1], x1 = RIM[i + 2], z1 = RIM[i + 3], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / (x0 < -8 ? 0.5 : 3))), nx = -(z1 - z0) / L, nz = (x1 - x0) / L; if (nx * (x0 - cx) + nz * (z0 - cz) < 0) { nx = -nx; nz = -nz; }
      for (j = 0; j < n; j++) { if (x0 < -8 && Math.abs((z0 + (z1 - z0) * (j + 0.5) / n) - 5421) < 1.25) continue; var a = j / n, b = (j + 1) / n, ax = x0 + (x1 - x0) * a + nx * 0.235, az = z0 + (z1 - z0) * a + nz * 0.235, bx = x0 + (x1 - x0) * b + nx * 0.235, bz = z0 + (z1 - z0) * b + nz * 0.235, top = Math.min(H(ax - nx * 1.2, az - nz * 1.2), H(bx - nx * 1.2, bz - nz * 1.2)), y, r = 0;
        for (y = 0.45; y < top; y += 0.42) { r++; K.face(k, [[ax, Y + y, az], [bx, Y + y, bz], [bx, Y + y + (r % 3 ? 0.05 : 0.09), bz], [ax, Y + y + (r % 3 ? 0.05 : 0.09), az]], r % 3 ? 'pkPane' : 'pkGlow', [nx, 0, nz]); } }
    }
    // the way in from the river side: a passage under the field, its walls dark stone with lines of light, that comes out in the cottage
    var T0 = -8.7, T1 = 13.7, CE = 2.55, fl = function (x) { return Y + H(x, 5421); }, over = p.own.over.h; for (i = 0; i < 6; i++) {
      var u0 = T0 + (T1 - T0) * i / 6, u1 = T0 + (T1 - T0) * (i + 1) / 6, f0 = fl(u0), f1 = fl(u1), c0 = f0 + CE, c1 = f1 + CE; K.face(k, [[u0, c0, 5420], [u1, c1, 5420], [u1, c1, 5422], [u0, c0, 5422]], 'pkSlate', [0, -1, 0]);
      [[5420, 1], [5422, -1]].forEach(function (e) { var z = e[0], q = z + e[1] * 0.02; K.face(k, [[u0, f0 - 0.1, z], [u1, f1 - 0.1, z], [u1, c1, z], [u0, c0, z]], 'pkSlate', [0, 0, e[1]]); for (var r = 0; r < 8; r++) { var y = 0.35 + r * 0.27; K.face(k, [[u0, f0 + y, q], [u1, f1 + y, q], [u1, f1 + y + 0.05, q], [u0, f0 + y + 0.05, q]], 'pkGlow', [0, 0, e[1]]); } k.solid((u0 + u1) / 2, z - e[1] * 0.12, (u1 - u0) / 2 + 0.05, 0.14, 0, c0 + 0.2); });
      var t0 = Y + over(u0, 5421), t1 = Y + over(u1, 5421); k.solids.push({ x: (u0 + u1) / 2, z: 5421, hx: 1.05, hz: (u1 - u0) / 2 + 0.02, y0: Math.min(c0, c1) + 0.05, y1: Math.max(t0, t1), ramp: [t0, t1], yaw: Math.PI / 2, mat: 'dirt' });
    }
    k.box(14.08, 5422.16, 0.95, 0.32, 0, fl(14) + CE + 0.6, 'pkSchist', { plain: true }); k.solid(14.08, 5422.16, 0.47, 0.16, 0, fl(14) + CE + 0.6); k.box(13.98, 5421.3, 0.7, 1.4, fl(14) + CE - 0.03, fl(14) + CE + 0.5, 'pkSchist', { plain: true, under: true }); k.box(13.62, 5420.32, 0.36, 0.66, fl(14) + CE - 0.03, fl(14) + CE + 0.5, 'pkSchist', { plain: true, under: true });   // (the cottage stands askew to it)
    // over its two doors the wall goes on
    [[-8.76, 5420, -9, 5421.3, 5.75, 'limeP'], [-9, 5421.3, -9.01, 5422, 5.75, 'limeP'], [13.57, 5420, 14.36, 5422, F0(), 'pkSchist']].forEach(function (q, n) { var dx = q[2] - q[0], dz = q[3] - q[1], l = Math.hypot(dx, dz), lo = fl(q[0]) + CE - 0.05; K.wall(k, q.slice(0, 4), lo, q[4], n < 2 ? 0.2 : 0.3, q[5], false, 0); k.solid(q[0] + dx / 2, q[1] + dz / 2, l / 2, 0.22, lo, q[4], Math.atan2(-dz, dx)); });
    function F0() { return H(20, 5418) + Y + 3.2; }
    // the cottage: two rooms, no roof; one gable still stands, with its hearth
    var F = H(20, 5418) + Y, G = [[25.4, 5413.5], [27.1, 5417.8]], S = 'pkSchist', yaw = Math.atan2(-(G[1][1] - G[0][1]), G[1][0] - G[0][0]), w = 2.31, mx = 26.25, mz = 5415.65;
    plate(k, mx, F, mz, yaw, [[-w, 0], [w, 0], [w, 2.7], [0.35, 4.7], [-0.35, 4.7], [-w, 2.7]], 0.55, S); k.box(mx - 0.35, mz + 0.14, 1.5, 0.3, F, F + 1.25, 'pkNight', { yaw: yaw, plain: true }); k.box(mx - 0.42, mz + 0.17, 2.0, 0.42, F + 1.25, F + 1.5, 'pkGranite', { yaw: yaw, plain: true, under: true }); k.solid(mx, mz, w, 0.3, F - 0.3, F + 4, yaw);
    [[12.9, 5418.3, 17, 5416.72, 3.1], [17, 5416.72, 21, 5415.18, 2.6], [21, 5415.18, 25.4, 5413.5, 2.9], [12.9, 5418.3, 13.57, 5420, 3.2], [14.36, 5422, 14.6, 5422.6, 3.2], [14.6, 5422.6, 17.4, 5421.5, 2.7], [18.5, 5421.1, 20.4, 5420.4, 3], [20.4, 5420.4, 19.6, 5418.4, 2.8], [19.2, 5417.4, 18.85, 5416.55, 2.8]].forEach(function (q) { var dx = q[2] - q[0], dz = q[3] - q[1]; K.wall(k, q.slice(0, 4), F - 0.4, F + q[4], 0.3, S, false, 0); k.solid(q[0] + dx / 2, q[1] + dz / 2, Math.hypot(dx, dz) / 2, 0.32, F - 0.4, F + q[4], Math.atan2(-dz, dx)); });
    // two steps on to the field at its low end
    var e = H(42, 5426) + Y; k.box(43.5, 5426, 0.7, 5, Y - 0.1, Y + (e - Y) * 0.68, 'limeP', { plain: true }); k.solid(43.5, 5426, 0.35, 2.5, Y - 0.3, Y + (e - Y) * 0.68); k.box(44.1, 5426, 0.6, 5, Y - 0.1, Y + (e - Y) * 0.34, 'limeP', { plain: true }); k.solid(44.1, 5426, 0.3, 2.5, Y - 0.3, Y + (e - Y) * 0.34);
    // stones lying in the grass
    for (i = 0; i < 26; i++) { var u = rnd(i, 3, 1) * 48 - 6, v = 5410 + rnd(i, 5, 2) * 23, m = p.mat(u, v), q = 0.25 + rnd(i, 7, 3) * 0.4; if (m !== 'lawn') continue; k.lathe(u, v, [[q, H(u, v) + Y - 0.2], [q * 0.9, H(u, v) + Y + q * 0.35], [q * 0.3, H(u, v) + Y + q * 0.7], [0, H(u, v) + Y + q * 0.72]], 6, 'pkRock', { flat: true }); }
  }, { near: 240, ground: [['conc', 0.045, [-9.5, 5420, 14.5, 5420, 14.5, 5422, -9.5, 5422], true]], fine: function (x, z) { return x > -10.6 && x < 15.6 && z > 5418.9 && z < 5423.1 ? 1 : 0; }, prep: function (J) {
    // the passage: under it the ground lies low, the field goes on over it; the map's walls get two doors
    var scan = K.scanned(J), top = function (x, z) { return scan(x > 12.4 && x < 14.2 && z > 5419.9 && z < 5422.1 ? 12.4 : x, z); }, D = [[-8.76, 5420, -9.01, 5422], [13.57, 5420, 14.36, 5422]]; this.over = { q: [-8.5, 5420, 13.5, 5422], h: top, mat: function (x, z) { return x < -2.5 || x > 11.4 + (z - 5420) * 0.36 ? 'conc' : 'lawn'; } };
    this.h = function (x, z) { return x > -9.5 && x < 14.5 && z > 5420 && z < 5422 ? Math.max(0, (x + 9) / 23) * 0.7 : scan(x, z); };
    var L = []; J.l.forEach(function (l) { if (l[0] !== 'wall') { L.push(l); return; } var q = l[4], run = [q[0], q[1]]; for (var i = 0; i + 3 < q.length; i += 2) { var inside = false; D.forEach(function (d) { var a = [q[i] / 100 + J.b[0], q[i + 1] / 100 + J.b[1]], b = [q[i + 2] / 100 + J.b[0], q[i + 3] / 100 + J.b[1]], ax = a[0], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.1 || Math.abs((a[0] + b[0]) / 2 - (d[0] + d[2]) / 2) > 1.6 || Math.min(a[1], b[1]) > 5421.9 || Math.max(a[1], b[1]) < 5420.1) return;
        var A = a[1] < b[1] ? a : b, B = A === a ? b : a, at = function (z) { var t = (z - A[1]) / (B[1] - A[1]); return [Math.round((A[0] + (B[0] - A[0]) * t - J.b[0]) * 100), Math.round((z - J.b[1]) * 100)]; }, lo = A[1] < 5420 ? at(5420) : null, hi = B[1] > 5422 ? at(5422) : null, first = A === a ? lo : hi, last = A === a ? hi : lo; if (first) run.push(first[0], first[1]); if (run.length > 2) L.push(l.slice(0, 4).concat([run])); run = last ? [last[0], last[1]] : []; inside = !last; }); if (!inside) run.push(q[i + 2], q[i + 3]); } if (run.length > 2) L.push(l.slice(0, 4).concat([run])); }); J.l = L;
    J.e = J.e.filter(function (e) { var x = J.b[0] + e[0] / 100, z = J.b[1] + e[1] / 100; return !(x > 12 && x < 28 && z > 5412 && z < 5423) && !(x > -10 && x < 14 && z > 5419 && z < 5423); }); }, stoneOf: function (x, z) { return onRim(x, z) ? 'limeP' : 'pkSchist'; }, noTree: function (x, z) { return x > -9.5 && x < 43.5 && z > 5407 && z < 5437; } });

  // ---- the corner of Greenwich Avenue and West 12th Street (the AIDS memorial): a white roof of slats in one triangle, on folded legs, over a ring of
  // grey granite where water wells up. Our own folds
  add('aids', function (k) {
    var A = [-81, Y + 4.4, 2634.2], B = [-58.6, Y + 5.9, 2634.2], C = [-63, Y + 5.7, 2648.2], s = 'pkWhite';
    function slats(P, Q, R, n, d) {   // blades side by side, along P-Q, closing in on R
      for (var i = 0; i < n; i++) { var t = i / n, a = mix(P, R, t), b = mix(Q, R, t); K.face(k, [a, b, [b[0], b[1] - d, b[2]], [a[0], a[1] - d, a[2]]], s, [-(b[2] - a[2]), 0, b[0] - a[0]], true); }
      [[P, Q], [Q, R], [R, P]].forEach(function (e) { k.tube(e, 0.09, 5, s); });
    }
    slats(A, B, C, 34, 0.2);
    // the legs: each side of the roof folds down to a point on the ground
    var a = [-73, Y, 2636.4], b = [-60.2, Y, 2639.6], c = [-69.4, Y, 2643.2];
    [[A, mix(A, B, 0.55), a], [mix(B, A, 0.12), mix(B, C, 0.8), b], [mix(C, A, 0.12), mix(C, A, 0.72), c]].forEach(function (q) { slats(q[0], q[1], q[2], 26, 0.12); k.solid(q[2][0], q[2][2], 0.3, 0.3, 0, 3); });
    k.lathe(-66, 2638.4, [[1.55, Y - 0.1], [1.55, Y + 0.44], [1.5, Y + 0.48], [0.2, Y + 0.45], [0, Y + 0.45]], 36, 'pkNight'); k.solid(-66, 2638.4, 1.35, 1.35, 0, Y + 0.45);
    [[-70.6, 2639.6, -0.5], [-63, 2643.5, 0.9], [-75, 2635.2, 0]].forEach(function (q) { k.box(q[0], q[1], 2.6, 0.5, Y - 0.1, Y + 0.45, 'pkGraniteP', { yaw: q[2], plain: true }); k.solid(q[0], q[1], 1.3, 0.25, 0, Y + 0.45, q[2]); });
  }, { noHouse: true });

  // ---- Maiden Lane and William Street: four pieces of black steel, the tallest as high as a house of six floors
  function black(k, x, z, h, n, seed, yaw) {
    var s = 'pkIron', i, r = function (i, j) { return rnd(i + seed * 17, j, seed); }; k.lathe(x, z, [[0.9, Y - 0.1], [0.9, Y + 0.12], [0.3, Y + 0.14]], 20, s); k.box(x, z, 0.34, 0.34, Y, Y + h * 0.93, s, { yaw: yaw, plain: true }); k.solid(x, z, 0.35, 0.35, 0, Y + h);
    for (i = 0; i < n; i++) { var t = (i + 0.6) / n, y = Y + h * (0.22 + 0.7 * t), a = yaw + (r(i, 1) - 0.5) * 1.5 + (i % 2) * 1.4, w = (0.5 + r(i, 2) * 0.55) * (h > 12 ? 1.5 : 1), l = h * (0.2 + r(i, 3) * 0.16), o = (r(i, 4) - 0.5) * 1.1; plate(k, x + Math.cos(a) * o + Math.sin(a) * 0.24, y - l / 2, z - Math.sin(a) * o + Math.cos(a) * 0.24, a, leaf(w, l, l / 2), 0.05, s); if (i % 3 === 1) k.lathe(x + Math.cos(a) * o * 1.3, z - Math.sin(a) * o * 1.3, [[0, y - 0.7], [0.22, y - 0.68], [0.22, y + 0.7], [0, y + 0.72]], 10, s); }
    plate(k, x, Y + h * 0.82, z, yaw + 0.7, leaf(0.6, h * 0.18, h * 0.09), 0.06, s);
  }
  add('nevelson', function (k) { black(k, 1036.3, 5790.4, 19, 13, 1, 0.3); black(k, 1068.2, 5804, 5.2, 6, 2, 1.1); black(k, 1062.8, 5795.6, 6.2, 6, 3, 0.2); black(k, 1050.6, 5799.4, 7.4, 7, 4, 0.9); }, { near: 230 });

  // ---- Liberty Park lies on a roof (the walls below it are Downtown's, landmarks/fidi.js): the garden up there, and on the Greenwich Street side stairs down
  // between beds. On it a cracked globe of bronze and a rider: both our own
  var DECK = 7.72, EDGE = 549.9, FOOT = 566.5, LB = [415, 5748];
  function deck(x, z) { if (x < EDGE) return DECK; if (x >= FOOT) return 0; return DECK * (1 - (x - EDGE) / (FOOT - EDGE)); }
  add('liberty', function (k) {
    var i, a, s = 'pkBronze', y = DECK + Y, x = 460, z = 5763.9, n = 25, w = (FOOT - EDGE) / n, h = DECK / n;
    K.stairs(k, EDGE, 5783, EDGE, 5797, 0.001, y, y, 1, 'pkGraniteP'); for (i = 0; i < n; i++) k.box(EDGE + (i + 0.5) * w, 5790, w, 14, Y - 0.1, y - i * h, 'pkGraniteP', { plain: true }); k.solids.push({ x: (EDGE + FOOT) / 2, z: 5790, hx: 7, hz: (FOOT - EDGE) / 2, y0: Y - 0.3, y1: y, ramp: [y, Y], yaw: Math.PI / 2, mat: 'stone' });
    [5783, 5797].forEach(function (e) { K.wall(k, [EDGE, e, EDGE + 5.5, e], 0, y + 0.5, 0.25, 'pkGranite', false, 0.05); K.wall(k, [EDGE + 5.5, e, EDGE + 11, e], 0, y - 2.0, 0.25, 'pkGranite', false, 0.05); K.wall(k, [EDGE + 11, e, FOOT, e], 0, y - 4.5, 0.25, 'pkGranite', false, 0.05); });
    // the globe: shells of plate that do not quite meet, a hole torn in its side
    K.basin(k, x, z, 2.2, y, 0.35, 0.25, 'pkNight'); for (i = 0; i < 9; i++) { if (i === 3) continue; a = i / 9 * TAU; var g = [], j, m = 0.26; for (j = 0; j < 6; j++) { var t = -1.25 + j * 0.5, R = 1.75; g.push([[x + Math.sin(a - m) * Math.cos(t) * R, y + 2.1 + Math.sin(t) * R, z + Math.cos(a - m) * Math.cos(t) * R], [x + Math.sin(a + m) * Math.cos(t) * R, y + 2.1 + Math.sin(t) * R, z + Math.cos(a + m) * Math.cos(t) * R]]); }
      for (j = 0; j < 5; j++) K.face(k, [g[j][0], g[j][1], g[j + 1][1], g[j + 1][0]], i % 4 === 1 ? 'pkBronzeD' : 'pkBronze', [Math.sin(a), 0, Math.cos(a)], true); }
    k.lathe(x, z, [[0.5, y], [0.35, y + 0.4], [0.9, y + 0.62], [1.3, y + 1.4], [1.3, y + 2.7], [0.9, y + 3.5], [0, y + 3.85]], 18, 'pkBronzeD'); k.solid(x, z, 1.5, 1.5, y, y + 3.6);
    a = K.plinth(k, 450, 5774.3, Math.PI / 2, [[2, 3.4, 0.35], [1.3, 2.7, 0.8]], y, 'pkNight'); K.horse(k, 450, a, 5774.3, Math.PI / 2, 2.5, s, { rider: { coat: true, arm: [2, 1] } });
  }, { near: 260, ground: [['lawn', 0.06, [550.2, 5763, 564.5, 5763, 565.5, 5782.6, 550.2, 5782.6]], ['lawn', 0.06, [550.2, 5797.4, 565.8, 5797.4, 566, 5803.5, 550.2, 5800.5]]], h: deck, scan: deck, fine: function (x, z) { return x < EDGE - 1.2 || x > FOOT + 1 ? 0 : z > 5782 && z < 5798 && x > EDGE - 0.6 && x < FOOT ? 2 : 1; }, noTree: function (x, z) { return x > EDGE - 1 && z > 5781 && z < 5799 || Math.hypot(x - 460, z - 5763.9) < 3.5; },
    // the map gives its retaining walls no height: up there Downtown's parapet stands, down here only the low ones are true
    prep: function (J) { J.l = J.l.filter(function (l) { return l[0] === 'kerb' && LB[0] + l[4][0] / 100 < 545; }); J.g.forEach(function (g) { var u = 0; if (g[0] !== 'bed') return; g[2].forEach(function (v, i) { if (!(i & 1)) u = Math.max(u, v); }); if (LB[0] + u / 100 > 551) g[0] = 'conc'; }); J.g = J.g.filter(function (g) { return g[0] !== 'wood'; }); J.e = J.e.filter(function (e) { var x = LB[0] + e[0] / 100, z = LB[1] + e[1] / 100; return x < EDGE - 2 || x > FOOT + 5; }); } });

  // ---- Coenties Slip was a dock once: a ship of steel sheets, bow to the river
  add('coenties', function (k) {
    k.at(1086.6, 6307.3, 0.6, Y); var s = 'pkSteel', i; k.box(0, 0, 2.2, 1.6, -0.1, 0.25, 'pkGranite', { plain: true });
    [-1, 1].forEach(function (e) { [[[-1.5, 1.0], [1.7, 1.25], [1.05, 0.3], [-1.05, 0.3]]].forEach(function (P) { plate(k, 0, 0, e * 0.42, 0, P, 0.05, s); }); }); K.face(k, [[-1.4, 0.92, -0.4], [1.5, 1.1, -0.4], [1.5, 1.1, 0.4], [-1.4, 0.92, 0.4]], 'pkTeak', [0, 1, 0]);
    k.tube([[-0.35, 0.3, 0], [-0.35, 3.9, 0]], 0.045, 7, s); k.tube([[0.75, 0.3, 0], [0.75, 3.1, 0]], 0.04, 7, s); k.tube([[1.6, 1.2, 0], [2.4, 1.65, 0]], 0.035, 6, s);
    for (i = 0; i < 3; i++) plate(k, -0.33, 1.35 + i * 0.82, 0.06, 0.25, [[-0.85 + i * 0.14, 0], [0.85 - i * 0.14, 0], [0.72 - i * 0.14, 0.72], [-0.72 + i * 0.14, 0.72]], 0.03, 'pkWhite'); for (i = 0; i < 2; i++) plate(k, 0.77, 1.4 + i * 0.8, 0.06, 0.25, [[-0.5, 0], [0.5, 0], [0.42, 0.68], [-0.42, 0.68]], 0.03, 'pkWhite');
    k.at(); k.solid(1086.6, 6307.3, 1.5, 0.8, 0, Y + 1.2, 0.6);
  });

  // ---- the garden of the United Nations: gifts from all over the world stand on its lawns. Ours stand on the same spots, as tall as theirs, and are other things
  add('ungarden', function (k) {
    var i, a, b = 'pkBronze', g = 'pkGraniteP', y;
    // two sails of stone in a round bed
    k.lathe(1779.5, -166, [[5.2, Y - 0.1], [5.2, Y + 0.45], [4.8, Y + 0.45], [4.8, Y + 0.1]], 40, g); plate(k, 1778.6, Y, -166.6, 0.5, [[-1.1, 0], [1.2, 0], [0.5, 7.5], [0.1, 7.6]], 0.7, 'pkMarble'); plate(k, 1780.8, Y, -165.2, 0.9, [[-1.2, 0], [0.9, 0], [0, 6.1], [-0.4, 6]], 0.7, 'pkMarble'); k.solid(1779.6, -166, 1.7, 1.2, 0, Y + 6);
    // a great bronze wing, ten metres long
    y = K.plinth(k, 1714.9, -152.9, 0, [[2.2, 9.4, 0.5], [1.6, 8.6, 0.4]], Y, g); plate(k, 1714.9, y, -152.9, -Math.PI / 2, [[-3.9, 0], [3.2, 0], [4.6, 2.4], [4.9, 5.2], [4.2, 9.6], [2.2, 7.6], [-0.4, 4.6], [-3, 1.6]], 0.45, b); for (i = 0; i < 5; i++) k.tube([[1715.2, y + 0.4, -155.6 + i * 1.1], [1715.25, y + 2 + i * 1.3, -153.6 + i * 1.35]], 0.07, 6, b);
    // a column with a rider's height again on top: a figure that lets a bird go
    y = K.plinth(k, 1773.2, -112.4, 0, [[4.2, 6.4, 0.4], [3, 5, 0.5], [2, 2.6, 0.9]], Y, 'pkMarble'); k.lathe(1773.2, -112.4, [[0.95, y], [0.8, y + 0.4], [0.72, y + 6.6], [1.0, y + 7], [1.0, y + 7.2]], 20, 'pkMarble'); K.man(k, 1773.2, y + 7.2, -112.4, 1.57, 3.8, b, { robe: true, arm: [6, 1] }); k.solid(1773.2, -112.4, 1, 1, 0, y + 10);
    // an anvil, and on it a ploughshare half made
    y = K.plinth(k, 1819.4, -63.8, 0, [[2.6, 2.6, 0.3], [1.9, 1.9, 1.1]], Y, g); k.lathe(1819.4, -63.8, [[0.7, y], [0.6, y + 0.25], [0.36, y + 0.5], [0.36, y + 0.8], [0.6, y + 1]], 16, b); k.box(1819.4, -63.8, 1.9, 0.62, y + 1, y + 1.4, b, { plain: true, under: true }); plate(k, 1819.3, y + 1.4, -63.8, 0.2, [[-1.2, 0], [0.9, 0], [1.4, 0.35], [0.5, 1.15], [-0.7, 0.8]], 0.12, 'pkBronzeD');
    // a cauldron on three legs
    y = K.plinth(k, 1819.3, -55.8, 0, [[2.2, 2.2, 0.5]], Y, 'pkMarble'); k.lathe(1819.3, -55.8, [[0, y + 0.72], [0.6, y + 0.78], [0.86, y + 1.1], [0.9, y + 1.6], [1.0, y + 1.66], [1.0, y + 1.78], [0.84, y + 1.78], [0.8, y + 1.2], [0, y + 1.0]], 24, b); for (i = 0; i < 3; i++) { a = i / 3 * TAU; k.tube([[1819.3 + Math.sin(a) * 0.62, y, -55.8 + Math.cos(a) * 0.62], [1819.3 + Math.sin(a) * 0.6, y + 0.95, -55.8 + Math.cos(a) * 0.6]], 0.12, 8, b); } [-1, 1].forEach(function (e) { k.tube([[1819.3 + e * 0.92, y + 1.75, -56.1], [1819.3 + e * 0.96, y + 2.2, -56.1], [1819.3 + e * 0.96, y + 2.2, -55.5], [1819.3 + e * 0.92, y + 1.75, -55.5]], 0.07, 6, b); });
    // a knot of roots
    y = K.plinth(k, 1826.4, -151.8, 0, [[1.4, 1.4, 0.8]], Y, g); for (i = 0; i < 3; i++) { var P = [], j; for (j = 0; j <= 14; j++) { a = j / 14 * TAU; P.push([1826.4 + Math.cos(a) * 0.62 * Math.cos(i * 1.05), y + 0.68 + Math.sin(a) * 0.62, -151.8 + Math.cos(a) * 0.62 * Math.sin(i * 1.05)]); } k.tube(P, 0.085, 7, b); }
    // a wall of open panes, a standing stone cut like a T, a broad low ring, a beast asleep in bronze, three small ones on blocks
    for (i = 0; i < 4; i++) { k.box(1795 + i * 1.15, -161, 0.95, 0.3, Y, Y + 3.6 - (i % 2) * 0.7, i % 2 ? 'pkPink' : g, { plain: true }); } k.solid(1796.8, -161, 2.4, 0.2, 0, Y + 3);
    k.box(1694, -178, 0.95, 0.42, Y - 0.1, Y + 2.0, 'pkSand', { plain: true }); k.box(1694, -178, 1.9, 0.46, Y + 2.0, Y + 2.7, 'pkSand', { plain: true, under: true }); k.solid(1694, -178, 0.95, 0.25, 0, Y + 2.7);
    k.lathe(1812.5, -64, [[1.5, Y - 0.1], [1.5, Y + 0.3], [0, Y + 0.32]], 28, g); ring(k, 1812.5, Y + 1.45, -64, 1.12, 0.12, 0.4, 'pkSteel');
    k.lathe(1695.9, -205, [[1.5, Y - 0.1], [1.55, Y + 0.5], [1.2, Y + 1.15], [0.6, Y + 1.4], [0, Y + 1.45]], 18, 'pkBronzeD'); k.lathe(1697.5, -204.4, [[0.6, Y - 0.1], [0.66, Y + 0.35], [0.4, Y + 0.72], [0, Y + 0.8]], 14, 'pkBronzeD'); k.tube([[1698, Y + 0.3, -204.2], [1698.7, Y + 0.14, -204.3], [1699, Y + 0.12, -204.9], [1698.6, Y + 0.12, -205.4]], 0.13, 8, 'pkBronzeD'); k.solid(1696.2, -205, 1.8, 1.4, 0, Y + 1.2);
    [[1737, -186, 1.5], [1698, -190.4, 1.9], [1818.5, -30, 1.7]].forEach(function (q, n) { y = K.plinth(k, q[0], q[1], 0, [[1.2, 1.2, 0.7]], Y, g); if (n < 2) K.man(k, q[0], y, q[1], n ? 1.57 : 0, q[2], b, n ? { arm: [6, 6] } : { robe: true, arm: [4, 4] }); else ring(k, q[0], y + 0.8, q[1], 0.6, 0.14, 1.2, b); });
  }, { near: 230 });
})();
