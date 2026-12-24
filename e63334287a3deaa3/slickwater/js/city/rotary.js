/*
 * The road out of the Holland Tunnel (RP.Rotary): up beside Canal Street and round the bend to its exits, with the painted corner, the black fences and the
 * guardrail along it, and the two caged footbridges that carry people over it to the park in the middle.
 * Measured on New Jersey's aerial pictures of 2023; what it looks like from the ground, from photographs (credits/streets.md). Its big signs: highway.js.
 * Its roadway: STRIP in worker.js. Its lanes: tools/streets/rotary.py.
 */
(function () {
  'use strict';
  var O = RP.Rotary = {}, L = RP.Landmarks, S = L.style, P0 = { plain: true }, top = [], low = [];
  // ------------------------------------------------------------------ paint: [kind, x, z, x, z, width]
  function run(k, w, p) { for (var i = 0; i + 3 < p.length; i += 2) top.push([k, p[i], p[i + 1], p[i + 2], p[i + 3], w]); }
  function along(p, d) { for (var i = 0; i + 3 < p.length; i += 2) { var l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); if (d <= l || i + 5 >= p.length) return [p[i] + (p[i + 2] - p[i]) * d / l, p[i + 1] + (p[i + 3] - p[i + 1]) * d / l]; d -= l; } }
  function long(p) { var s = 0; for (var i = 0; i + 3 < p.length; i += 2) s += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); return s; }
  var EDGE = [346.7, 4304.2, 355.6, 4307.4, 362.2, 4313.3, 368.3, 4322.2, 373.3, 4331.7, 376.9, 4342.2, 378.2, 4346.4, 376.9, 4353.4], WALL = [349.5, 4304.8, 361, 4314.6, 367.8, 4324.6, 373.2, 4336.9, 376, 4348], i, a, b, l;
  run(0, 0.2, EDGE); l = long(EDGE); for (i = 0; i < 15; i++) { a = along(EDGE, 4.6 + i * 2.9); b = along(WALL, Math.max(0, i * 2.9 - 0.8)); if (4.6 + i * 2.9 < l - 6) top.push([0, a[0], a[1], b[0], b[1], 0.3]); }
  // the solid line beside the broken one until the bend
  run(0, 0.14, [345.6, 4294.6, 350.6, 4296.7, 355.8, 4300.1]);
  // where Exit 1 leaves the others, a white wedge; and the long one between it and the next
  [[343, 4412.4, 328.2, 4418.3], [343, 4412.7, 329, 4421.2]].forEach(function (q) { run(0, 0.2, q); }); [0.25, 0.4, 0.55, 0.7, 0.85].forEach(function (t) { top.push([0, 343 - 14.8 * t, 4412.4 + 5.9 * t, 343 - 14 * t, 4412.7 + 8.5 * t, 0.5]); });
  run(0, 0.2, [325.6, 4420.2, 312.8, 4423.3]); run(0, 0.2, [318.6, 4424.3, 311.5, 4433.5, 306.3, 4444.6]); run(0, 0.2, [325.2, 4420.6, 318.6, 4424.3]);
  function here(q, t) { var x = (q[1] + q[3]) / 2, z = (q[2] + q[4]) / 2; return x >= t.x0 && z >= t.z0 && x < t.x0 + 256 && z < t.z0 + 256; }
  RP.Paint.more.push(function (t, lo, up) { top.forEach(function (q, i) { if (here(q, t)) up.push(q[0], q[1], q[2], q[3], q[4], q[5], 0, i); }); });

  // ------------------------------------------------------------------ fences, guardrail, footbridges
  S('roSage', { kind: 0, tex: 'stucco', wall: '#8f9384', rough: 0.55, grit: 0.45 }); S('roIron', { kind: 0, tex: 'stucco', wall: '#15171a', rough: 0.5, grit: 0.25 }); S('roZinc', { kind: 0, tex: 'stucco', wall: '#9aa0a2', rough: 0.4, metal: 0.5, grit: 0.45 });
  S('roCurb', { kind: 0, tex: 'concrete', wall: '#a39d8c', jw: 3, jh: 0, rough: 0.92 }); S('roWhite', { kind: 0, tex: 'stucco', wall: '#cfcdc4', rough: 0.7, grit: 0.7 }); S('roBlack', { kind: 0, tex: 'stucco', wall: '#1d1d1c', rough: 0.7, grit: 0.7 }); S('roDeck', { kind: 0, tex: 'concrete', wall: '#8d8b83', jw: 2.4, jh: 0, rough: 0.92 });
  // the outer edge from the top of the ramp to the footbridge, the inner one beside the cobbled street
  var OUT = [347.2, 4290.4, 351.2, 4292.2, 362.4, 4298.8, 371.6, 4308.2, 380.7, 4321.6, 387.4, 4335.2, 390.8, 4348.8, 392.4, 4357.8, 391.6, 4371.2, 388.5, 4380.4, 385, 4388.2], IN = [351, 4305.9, 360.4, 4315, 367, 4324.8, 372.4, 4337, 375.5, 4351.2, 375.2, 4364.2, 372.5, 4376.4, 367.4, 4385.4];
  function legs(p, f) { for (var i = 0; i + 3 < p.length; i += 2) { var x = p[i + 2] - p[i], z = p[i + 3] - p[i + 1], l = Math.hypot(x, z); f(p[i], p[i + 1], p[i + 2], p[i + 3], l, x / l, z / l, Math.atan2(-z, x), i / 2); } }
  function fence(k, p, near) {
    legs(p, function (x0, z0, x1, z1, l, ux, uz, yaw, n) {
      k.at(x0, z0, yaw); if (!near) { k.box(l / 2, 0, l + 0.1, 0.3, 0, 0.55, 'roCurb', P0); k.box(l / 2, 0, l, 0.045, 0.68, 0.73, 'roIron', P0); k.box(l / 2, 0, l, 0.045, 1.62, 1.67, 'roIron', P0); k.at(); k.solid((x0 + x1) / 2, (z0 + z1) / 2, l / 2, 0.15, 0, 1.75, yaw); return; }
      for (var m = Math.round(l / 0.17), i = 0; i <= m; i++) { var x = l * i / m, big = i % 14 === 0, w = big ? 0.045 : 0.011; if (big) k.box(x, 0, 0.09, 0.09, 0.55, 1.9, 'roIron', P0); else [1, -1].forEach(function (s) { k.quad([x - w * s, 0.55, 0], [x + w * s, 0.55, 0], [x + w * s, 1.76, 0], [x - w * s, 1.76, 0], 'roIron', P0); }); } k.at();
    });
  }
  function guard(k, near) {   // a beam of folded steel before the outer fence
    legs(OUT, function (x0, z0, x1, z1, l, ux, uz, yaw, n) {
      if (n < 2) return; k.at(x0 - uz * 0.75, z0 + ux * 0.75, yaw); if (!near) { [[0.5, 0.6, 0.02], [0.6, 0.69, 0.07], [0.69, 0.79, 0.02]].forEach(function (q) { k.box(l / 2, 0.1, l + 0.12, 0.03 + q[2], q[0], q[1], 'roZinc', P0); }); return k.at(); }
      for (var m = Math.round(l / 1.9), i = 0; i < m; i++) k.box(l * (i + 0.5) / m, -0.06, 0.1, 0.16, 0, 0.8, 'roZinc', P0); k.at();
    });
  }
  // slanting black and white on the wall where the road begins to bend
  function warned(k) { legs(OUT, function (x0, z0, x1, z1, l, ux, uz, yaw, n) { if (n > 1) return; k.at(x0 - uz * 0.2, z0 + ux * 0.2, yaw); var m = Math.round(l / 0.45), w = l / m, i; k.box(l / 2, 0, l, 0.16, 0, 1.02, 'roWhite', P0); for (i = 0; i < m; i += 2) k.poly([[i * w, 0.04, 0.09], [(i + 1) * w, 0.04, 0.09], [Math.min(l, (i + 1.7) * w), 1, 0.09], [Math.min(l, (i + 0.7) * w), 1, 0.09]], 'roBlack', { n: [0, 0, 1] }); k.at(); }); }

  // a bridge from A to B, its stairs down from there to a and b
  var Y = 4.95, W = 1.15, BR = [{ A: [360.5, 4385], B: [397.2, 4397.2], a: [352.2, 4390], b: [399.8, 4387.9] }, { A: [312.8, 4411], B: [331.7, 4441.7], a: [303.6, 4408], b: [336.6, 4449.9] }];
  function solid(k, p, q, w, y0, h, x) { k.solids.push(Object.assign({ x: (p[0] + q[0]) / 2, z: (p[2] + q[2]) / 2, hx: w, hz: Math.hypot(q[0] - p[0], q[2] - p[2]) / 2 + 0.12, y0: y0, y1: Math.max(p[1], q[1]) + h, ramp: [p[1] + h, q[1] + h], yaw: Math.atan2(q[0] - p[0], q[2] - p[2]), mat: 'metal' }, x)); }
  function frame(p, q) { var x = q[0] - p[0], z = q[1] - p[1], l = Math.hypot(x, z); return { l: l, yaw: Math.atan2(-z, x), u: [x / l, z / l], p: function (s, o) { return [p[0] + x / l * s - z / l * o, p[1] + z / l * s + x / l * o]; } }; }
  function arch(v) { return [[-W, 0], [-W, 1.75], [-W * 0.86, 2.2], [-W * 0.5, 2.5], [0, 2.6], [W * 0.5, 2.5], [W * 0.86, 2.2], [W, 1.75], [W, 0]]; }
  function bridge(k, q) {
    var f = frame(q.A, q.B), l = f.l, s; k.at(q.A[0], q.A[1], f.yaw); k.box(l / 2, 0, l + 1.6, W * 2, Y - 0.12, Y, 'roDeck', { plain: true, under: true });
    [-1, 1].forEach(function (s) { k.box(l / 2, s * (W + 0.06), l + 1.6, 0.14, Y - 0.8, Y + 0.16, 'roSage', { plain: true, under: true }); k.box(l / 2, s * (W + 0.05), l + 1.6, 0.26, Y - 0.84, Y - 0.76, 'roSage', { plain: true, under: true }); });
    [0.2, l - 0.2].forEach(function (x) { k.box(x, 0, 0.5, 0.5, 0, Y - 0.8, 'roSage', { plain: true, top: null }); k.box(x, 0, 0.42, W * 2 + 0.3, Y - 1.2, Y - 0.8, 'roSage', { plain: true, under: true }); k.box(x, 0, 0.9, 0.9, 0, 0.25, 'roCurb', P0); }); k.at();
    [0.2, l - 0.2].forEach(function (x) { var p = f.p(x, 0); k.solid(p[0], p[1], 0.3, 0.3, 0, Y - 0.8, f.yaw); });
    var e = [f.p(-0.8, 0), f.p(l + 0.8, 0)]; solid(k, [e[0][0], Y, e[0][1]], [e[1][0], Y, e[1][1]], W, Y - 0.8, 0, { deck: true, kind: 'deck' });
    // (the cage stops short of the ends where the stairs turn off)
    [-1, 1].forEach(function (s) { var a = f.p(1.2, s * W), b = f.p(l - 1.2, s * W); solid(k, [a[0], Y, a[1]], [b[0], Y, b[1]], 0.06, Y, 2.4, { kind: 'rail', see: true, thru: true }); });
    [[q.A, q.a, -0.2], [q.B, q.b, l + 0.2]].forEach(function (c) {
      var g = frame(c[0], c[1]), h, i; solid(k, [c[0][0] + g.u[0] * 0.9, Y, c[0][1] + g.u[1] * 0.9], [c[1][0], 0.15, c[1][1]], 0.95, -0.2, 0, { deck: true, kind: 'deck' });
      k.at(c[0][0], c[0][1], g.yaw); [-1, 1].forEach(function (s) { var z = s * 1; k.quad([0.9, Y - 0.35, z], [g.l, -0.05, z], [g.l, 0.35, z], [0.9, Y + 0.1, z], 'roSage'); k.quad([g.l, -0.05, z], [0.9, Y - 0.35, z], [0.9, Y + 0.1, z], [g.l, 0.35, z], 'roSage');
        var a = g.p(0.9, z), b = g.p(g.l, z); solid(k, [a[0], Y, a[1]], [b[0], 0.15, b[1]], 0.06, 0, 1.05, { kind: 'rail', see: true, thru: true }); }); k.at();
    });
  }
  function cage(k, q) {
    var f = frame(q.A, q.B), l = f.l, n = Math.round(l / 2.45), i, j, x, P = arch(); k.at(q.A[0], q.A[1], f.yaw);
    for (i = 0; i <= n; i++) { x = l * i / n; k.tube(P.map(function (p) { return [x, Y + p[1], p[0]]; }), 0.04, 4, 'roSage'); }
    P.forEach(function (p, j) { if (j && j < 8) k.tube([[0, Y + p[1], p[0]], [l, Y + p[1], p[0]]], 0.025, 4, 'roSage'); }); [-W, W].forEach(function (o) { k.tube([[0, Y + 1.05, o], [l, Y + 1.05, o]], 0.03, 4, 'roSage'); });
    for (x = 0.12; x < l; x += 0.245) for (j = 0; j + 1 < P.length; j++) { var a = P[j], b = P[j + 1], w = 0.009; if (j > 1 && j < 6 && Math.round(x / 0.245) % 2) continue; [1, -1].forEach(function (s) { k.quad([x - w * s, Y + a[1], a[0]], [x + w * s, Y + a[1], a[0]], [x + w * s, Y + b[1], b[0]], [x - w * s, Y + b[1], b[0]], 'roSage', P0); }); }
    // a white ring on every second field (our own ornament)
    for (i = 0; i < n; i++) [-1, 1].forEach(function (s) { var c = l * (i + 0.5) / n, R = []; for (j = 0; j <= 14; j++) { var t = j / 14 * Math.PI * 2; R.push([c + Math.cos(t) * 0.33, Y + 1.15 + Math.sin(t) * 0.33, s * (W + 0.05)]); } k.tube(R, 0.035, 4, 'roWhite'); k.tube([[c, Y + 0.95, s * (W + 0.05)], [c, Y + 1.35, s * (W + 0.05)]], 0.035, 4, 'roWhite'); }); k.at();
    [[q.A, q.a], [q.B, q.b]].forEach(function (c) {
      var g = frame(c[0], c[1]), m = 28, d = (g.l - 0.9) / m, r = (Y - 0.15) / m; k.at(c[0][0], c[0][1], g.yaw); for (i = 0; i < m; i++) k.box(0.9 + d * (i + 0.5), 0, d + 0.03, 1.96, Y - r * (i + 1) - 0.07, Y - r * (i + 1) + 0.02, 'roDeck', P0);
      [-1, 1].forEach(function (s) { [0.55, 1.05].forEach(function (h) { k.tube([[0.9, Y + h, s], [g.l, 0.15 + h, s]], 0.028, 5, 'roSage'); }); for (i = 0; i <= 8; i++) { x = 0.9 + (g.l - 0.9) * i / 8; var y = Y + (0.15 - Y) * i / 8; k.tube([[x, y, s], [x, y + 1.05, s]], 0.028, 4, 'roSage'); } }); k.at();
    });
  }
  L.add('tunnelroad', { local: true, x: 371, z: 4338, near: 130, high: 4, cut: [], shell: function (k) { fence(k, OUT); fence(k, IN); guard(k); warned(k); }, detail: function (k) { fence(k, OUT, true); fence(k, IN, true); guard(k, true); } });
  BR.forEach(function (q, i) { L.add('tunnelwalk' + i, { local: true, x: (q.A[0] + q.B[0]) / 2, z: (q.A[1] + q.B[1]) / 2, near: 150, high: 8, cut: [], shell: function (k) { bridge(k, q); }, detail: function (k) { cage(k, q); } });
    if (RP.Props && RP.Props.clear) [q.a, q.b, q.A, q.B].forEach(function (p) { RP.Props.clear.push([p[0], p[1], 2.2]); });
    [[q.A, q.a], [q.B, q.b]].forEach(function (c) { for (var t = 0; t <= 1.1; t += 0.1) { var x = Math.round(c[0][0] + (c[1][0] - c[0][0]) * t), z = Math.round(c[0][1] + (c[1][1] - c[0][1]) * t); for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) if (RP.Flora && RP.Flora.NOT) RP.Flora.NOT[(x + a) + ',' + (z + b)] = 1; } }); });
})();
