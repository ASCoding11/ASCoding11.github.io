/*
 * Idle Woodshop Tycoon's treehouse, made with craft.js: the old maple and the twenty-two pieces the player nails to it (data.js
 * D.HOUSE.parts, house.js for the rules). Every piece is drawn in the wood it was built of, so two houses never look alike.
 *
 * M.oldMaple() is the bare tree, there from the day the Autumn Hills open. M.housePart(id, sp) is one piece, placed where it
 * belongs: { g, move } (move(t): what swings, waves or turns). M.house(woods of all pieces, which ones) is those pieces in ONE mesh
 * plus their moving bits. The trunk stands at 0, 0; +z is towards the player.
 */
(function () {
  'use strict';
  var HW = window.HW, M = HW.Models, C = HW.Craft, PI = Math.PI, D = HW.DATA, Q = D.HOUSE;
  function lite() { return !!HW.lite; }
  function shade(c, k) { return '#' + new THREE.Color(c).multiplyScalar(k).getHexString(); }
  var F = 2.35, ROPE = '#e8d5a8', X = [-0.35, 0.95];   // the deck's height; the middle of the house on it

  function oldMaple(bloom) {   // bloom: the house is made over, every piece of it
    var b = C(), few = lite(), leaf = bloom ? '#ffa9cf' : '#ff7a45';
    b.trunk(0.62, 4.7, { c: '#7d4a2b', seg: few ? 8 : 14, seed: 11, flare: 0.95, lobes: 5, root: 8, taper: 0.62, wob: 0.08 });
    // the limbs: one low and long to the west (the swing hangs from it), others up into the leaves
    b.tube([[-0.2, 3.0, 0, 0.26], [-1.5, 3.7, 0.15, 0.19], [-2.7, 3.95, 0.35, 0.15], [-3.7, 4.0, 0.5, 0.09]], few ? 5 : 8, { c: '#7d4a2b' }).tube([[0.1, 3.6, -0.1, 0.24], [0.9, 4.7, -0.6, 0.16], [1.3, 5.4, -0.8, 0.1]], few ? 5 : 7, { c: '#7d4a2b' }).tube([[-0.1, 3.9, -0.1, 0.24], [-0.9, 4.9, -0.7, 0.16], [-1.4, 5.5, -0.9, 0.1]], few ? 5 : 7, { c: '#7d4a2b' });
    if (!few) b.ball(0.16, 0.24, 0.08, { x: 0.12, y: 1.25, z: 0.6, seg: 9, rows: 6, c: '#4a2a18' });
    var B = [[0, 5.7, -1.1, 1.35], [-1.35, 5.45, -1.0, 1.05, '#ffb13b'], [1.35, 5.5, -1.05, 1.05, '#ff5d8f'], [0.1, 6.5, -1.3, 0.95, '#ffb13b'], [-3.75, 4.3, 0.35, 0.72], [-2.6, 4.75, -0.35, 0.78, '#ff5d8f']];
    if (bloom) B.forEach(function (q, i) { q[4] = ['#ffa9cf', '#ffd0e4', '#ff8fc0', '#fff0f6', '#ffa9cf', '#ffd0e4'][i]; });
    b.crown(few ? B.slice(0, 5) : B, { c: leaf, seed: 21, det: few ? 1 : 2, knobs: 11, bump: 0.17, leaves: few ? 24 : 150, leaf: 0.27, lc: bloom ? ['#ffffff', '#ff7fb6', '#ffe58a'] : ['#ffb13b', '#ff8fb4', '#ffd23f'] });
    var g = new THREE.Group(); g.add(b.mesh()); return g;
  }

  function railing(b, x0, z0, x1, z1, y, h, c, n) {   // posts, a hand rail and a middle rail from one corner to the other
    var L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), i;
    [h, h * 0.52].forEach(function (yy, j) { b.box(L + 0.1, j ? 0.07 : 0.1, j ? 0.05 : 0.12, { x: (x0 + x1) / 2, y: y + yy, z: (z0 + z1) / 2, ry: ry, c: c, k: j ? 0.9 : 1.04, r: 0.02 }); });
    for (i = 0; i <= n; i++) b.box(0.1, h, 0.1, { x: x0 + (x1 - x0) * i / n, y: y + h / 2, z: z0 + (z1 - z0) * i / n, c: c, k: 0.92 + 0.06 * (i % 2), r: 0.02 });
  }
  function rope(b, a, z, sag, r, c) { var P = [], i; for (i = 0; i <= 6; i++) { var u = i / 6; P.push([a[0] + (z[0] - a[0]) * u, a[1] + (z[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (z[2] - a[2]) * u, r || 0.03]); } b.tube(P, lite() ? 3 : 5, { c: c || ROPE, open: true }); return P; }

  // what each piece adds: b takes the still parts, gl what shines without light, mv(shape, x, y, z, how it moves) the rest
  var DRAW = {
    floor: function (b, c) {
      var n = lite() ? 6 : 10, i, d = shade(c, 0.72); [-1.2, 1.2].forEach(function (x) { b.box(0.2, 0.22, 3.5, { x: x, y: F - 0.22, z: 1.35, c: d, r: 0.03 }); });
      for (i = 0; i < n; i++) b.box(4.7, 0.12, 3.3 / n - 0.02, { y: F - 0.05, z: -0.25 + (i + 0.5) * 3.3 / n, c: c, k: 0.9 + 0.13 * ((i * 7) % 5) / 4, r: 0.02 });
      [-2.05, 2.05].forEach(function (x) { b.box(0.2, F - 0.1, 0.2, { x: x, y: (F - 0.1) / 2, z: 2.8, c: d, r: 0.03, kb: 0.8 }); b.tube([[x * 0.18, 1.1, 0.2, 0.09], [x * 0.85, F - 0.2, 0.7, 0.08]], 5, { c: d }); });
    },
    ladder: function (b, c) {
      var A = [3.05, 0, 1.3], Z = [2.3, F + 0.55, 1.3], i, a = Math.atan2(A[0] - Z[0], Z[1]), L = Math.hypot(A[0] - Z[0], Z[1]);
      [-0.28, 0.28].forEach(function (z) { b.box(0.1, L, 0.1, { x: (A[0] + Z[0]) / 2, y: Z[1] / 2, z: 1.3 + z, rz: a, c: c, r: 0.02 }); });
      for (i = 0; i < 7; i++) { var u = (i + 0.7) / 7.4; b.box(0.09, 0.07, 0.6, { x: A[0] + (Z[0] - A[0]) * u, y: Z[1] * u, z: 1.3, c: c, k: 1.08, r: 0.02 }); }
    },
    rail: function (b, c) { railing(b, -2.25, 2.95, 2.25, 2.95, F, 0.62, c, lite() ? 5 : 8); railing(b, -2.25, 2.95, -2.25, -0.1, F, 0.62, c, lite() ? 3 : 5); railing(b, 2.25, 2.95, 2.25, 1.75, F, 0.62, c, 2); },
    walls: function (b, c) {
      var w = 2.9, d = 1.7, h = 1.5, y = F + h / 2; b.box(w - 0.06, h, d - 0.06, { x: X[0], y: y, z: X[1], c: c, k: 0.55, r: 0 });
      [[0, d / 2, 0, w], [w / 2, 0, PI / 2, d], [-w / 2, 0, -PI / 2, d], [0, -d / 2, PI, w]].forEach(function (q, i) { b.put({ x: X[0] + q[0], y: y, z: X[1] + q[1], ry: q[2] }, function () { b.boards(q[3] - 0.08, h, Math.round((lite() ? 2.4 : 4) * q[3]), { c: c, seed: 30 + i, d: 0.05, kb: 0.8 }); }); });
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) { b.box(0.17, h, 0.17, { x: X[0] + q[0] * w / 2, y: y, z: X[1] + q[1] * d / 2, c: shade(c, 0.74), r: 0.025 }); });
    },
    door: function (b, c, gl) {
      var z = X[1] + 0.92; M.door(b, 0.72, 1.2, { x: X[0], y: F + 0.62, z: z, c: c, trim: shade(c, 0.7) }); b.box(0.92, 0.1, 0.1, { x: X[0], y: F + 1.28, z: z, c: shade(c, 0.7), r: 0.02 });
      [-0.95, 0.95].forEach(function (x) { M.pane(b, gl, 0.46, 0.5, { x: X[0] + x, y: F + 0.82, z: z, c: c, glass: '#ffe28a' }); }); M.pane(b, gl, 0.6, 0.5, { x: X[0] + 1.52, y: F + 0.82, z: X[1], ry: PI / 2, c: c, glass: '#ffe28a' });
    },
    roof: function (b, c) { b.put({ x: X[0], z: X[1] }, function () { b.gable(3.5, 2.5, F + 1.46, 1.15, { c: c, rows: lite() ? 4 : 6, sw: lite() ? 0.6 : 0.42 }); [-1, 1].forEach(function (s) { b.face(s > 0 ? [[1.42, F + 1.46, 0.85], [1.42, F + 1.46, -0.85], [1.42, F + 2.4, 0]] : [[-1.42, F + 1.46, -0.85], [-1.42, F + 1.46, 0.85], [-1.42, F + 2.4, 0]], c, 0.72); }); }); },
    swing: function (b, c, gl, mv) {
      var s = C(); [-0.32, 0.32].forEach(function (x) { s.tube([[x, 0, 0, 0.025], [x, -3.05, 0, 0.025]], 4, { c: ROPE, open: true }); }); s.box(0.9, 0.09, 0.36, { y: -3.05, c: c, r: 0.03 });
      mv(s, -3.2, 3.95, 0.55, function (g, t) { g.rotation.x = Math.sin(t * 1.7) * 0.28; });
    },
    lamps: function (b, c, gl) {
      var j = 0; [[[-2.25, F + 1.35, 2.95], [0, F + 1.35, 2.95]], [[0, F + 1.35, 2.95], [2.25, F + 1.35, 2.95]]].forEach(function (q) { rope(b, q[0], q[1], 0.22, 0.02, '#5a4630').forEach(function (p, i) { if (i < 6 && i) { gl.ball(0.1, 0.13, 0.1, { x: p[0], y: p[1] - 0.13, z: p[2], seg: 7, rows: 5, c: ['#fff0a0', '#ffd6e4', '#c9f3ff'][j++ % 3] }); } }); });
      [-2.25, 0, 2.25].forEach(function (x) { b.box(0.11, 1.42, 0.11, { x: x, y: F + 0.71, z: 2.95, c: c, r: 0.02 }); });
    },
    lookout: function (b, c) {
      var y = Q.top[1] - 0.05, d = shade(c, 0.74), x = 1.6, z = 0.0, i; for (i = 0; i < 5; i++) b.box(1.7, 0.1, 0.3, { x: x, y: y - 0.05, z: z - 0.62 + i * 0.31, c: c, k: 0.92 + 0.05 * (i % 3), r: 0.02 });
      [[0.75, 0.68], [0.75, -0.68], [-0.75, 0.68], [-0.75, -0.68]].forEach(function (q) { b.box(0.14, y - (q[1] > 0 ? F : 0.4), 0.14, { x: x + q[0], y: (y + (q[1] > 0 ? F : 0.4)) / 2, z: z + q[1], c: d, r: 0.02 }); });
      railing(b, x - 0.8, z + 0.74, x + 0.3, z + 0.74, y, 0.55, c, 2); railing(b, x - 0.8, z + 0.74, x - 0.8, z - 0.74, y, 0.55, c, 2); railing(b, x + 0.8, z - 0.74, x - 0.8, z - 0.74, y, 0.55, c, 2);
      [-0.2, 0.2].forEach(function (s) { b.box(0.07, y - F + 0.3, 0.07, { x: x + 0.55 + s, y: (y + F + 0.3) / 2, z: z + 0.86, c: d, r: 0.015 }); }); for (i = 0; i < 6; i++) b.box(0.42, 0.055, 0.06, { x: x + 0.55, y: F + 0.35 + i * 0.42, z: z + 0.86, c: c, r: 0.015 });
    },
    zip: function (b, c) {
      // the wire from the lookout across the camp to a mast by the sawmill, and a heap of leaves to land in
      var A = Q.top, Z = Q.land, ox = Q.at[0], oz = Q.at[1], a = [A[0] - ox, A[1] + 1.0, A[2] - oz], z = [Z[0] - ox, Z[1] + 1.0, Z[2] - oz], d = shade(c, 0.74);
      b.box(0.16, 1.15, 0.16, { x: a[0], y: A[1] + 0.5, z: a[2], c: d, r: 0.025 }).box(0.5, 0.12, 0.12, { x: a[0], y: A[1] + 1.05, z: a[2], c: c, r: 0.02 });
      b.tube([[a[0], a[1], a[2], 0.035], [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2 - 0.12, (a[2] + z[2]) / 2, 0.035], [z[0], z[1], z[2], 0.035]], 4, { c: '#4b5675', open: true });
      b.box(0.22, z[1] + 0.15, 0.22, { x: z[0] + 0.3, y: (z[1] + 0.15) / 2, z: z[2], c: c, r: 0.03, kb: 0.8 }).tube([[z[0] + 0.3, 0.9, z[2], 0.07], [z[0] + 1.05, 0.05, z[2], 0.07]], 5, { c: d }).box(0.55, 0.12, 0.12, { x: z[0] + 0.1, y: z[1], z: z[2], c: d, r: 0.02 });
      [['#ff7a45', 0, 0.55], ['#ffb13b', 0.45, 0.4], ['#ff5d8f', -0.4, 0.42]].forEach(function (q, i) { b.ball(q[2] * 1.35, q[2] * 0.42, q[2], { x: z[0] - 0.15 + q[1], y: 0.05, z: z[2] + (i - 1) * 0.3, seg: 9, rows: 5, c: q[0] }); });
    },
    slide: function (b, c) {
      var P = [[-2.3, F + 0.02, 2.1], [-2.9, F - 0.25, 2.25], [-3.9, 0.95, 2.6], [-4.7, 0.28, 2.95], [-5.3, 0.2, 3.2]], w = 0.36; b.grid(4, 1, function (u, v) { var j = Math.round(u * 4), p = P[j]; return [p[0], p[1], p[2] + (v - 0.5) * 2 * w, 1.05]; }, { c: c, two: true });
      [-1, 1].forEach(function (s) { b.tube(P.map(function (p) { return [p[0], p[1] + 0.09, p[2] + s * w, 0.085]; }), 6, { c: shade(c, 0.78) }); }); b.box(0.12, 1.0, 0.7, { x: -3.9, y: 0.42, z: 2.6, c: shade(c, 0.7), r: 0.02 });
    },
    boxes: function (b, c) {
      var fl = function (x, y, z, w) { b.box(w, 0.2, 0.24, { x: x, y: y, z: z, c: c, r: 0.03 }); for (var i = 0, n = Math.round(w / 0.16); i < n; i++) { var u = x - w / 2 + (i + 0.5) * w / n; b.ball(0.1, 0.09, 0.1, { x: u, y: y + 0.12, z: z, seg: 6, rows: 4, c: '#4cc25c' }).ball(0.075, 0.07, 0.075, { x: u, y: y + 0.2 + (i % 2) * 0.05, z: z + 0.03, seg: 6, rows: 4, c: ['#ff5d8f', '#ffffff', '#ffd23f', '#b28dff'][i % 4] }); } };
      fl(-1.25, F + 0.42, 3.1, 1.3); fl(1.25, F + 0.42, 3.1, 1.3); fl(X[0] - 0.95, F + 0.45, X[1] + 1.0, 0.7); fl(X[0] + 0.95, F + 0.45, X[1] + 1.0, 0.7);
    },
    flag: function (b, c, gl, mv) {
      b.cyl(0.05, 1.7, 7, { x: 2.35, y: Q.top[1] + 0.8, z: -0.74, r: 0, c: '#ffffff' }).ball(0.09, 0.09, 0.09, { x: 2.35, y: Q.top[1] + 1.68, z: -0.74, seg: 8, rows: 6, c: '#ffd23f' });
      var f = C(); f.grid(6, 2, function (u, v) { return [u * 1.05, (v - 0.5) * 0.62, Math.sin(u * 5) * 0.08 * u, 0.96 + 0.1 * Math.cos(u * 5)]; }, { c: c, two: true }).slab(C.star(5, 0.17, 0.075), 0.03, { x: 0.48, z: 0.08, c: '#ffffff' });
      mv(f, 2.4, Q.top[1] + 1.3, -0.74, function (g, t) { g.rotation.y = Math.sin(t * 2.2) * 0.35; });
    },
    bridge: function (b, c) {
      // a round deck on a post of its own to the east, and planks on ropes across to it
      var ex = 5.05, ez = -0.6, y = F + 0.1, i, d = shade(c, 0.74); b.cyl(0.95, 0.14, lite() ? 8 : 12, { x: ex, y: y - 0.07, z: ez, c: c }).cyl(0.2, y - 0.1, 8, { x: ex, y: (y - 0.1) / 2, z: ez, c: d, kb: 0.8 });
      [[0.55, 0.2], [-0.45, 0.4]].forEach(function (q) { b.tube([[ex, 1.2, ez, 0.08], [ex + q[0], y - 0.12, ez + q[1], 0.07]], 5, { c: d }); });
      [-0.36, 0.36].forEach(function (s) { rope(b, [2.3, F + 0.62, 0.55 + s], [ex - 0.75, y + 0.6, ez + 0.2 + s], 0.2, 0.028); rope(b, [2.3, F, 0.55 + s], [ex - 0.8, y, ez + 0.2 + s], 0.2, 0.028); });
      for (i = 0; i < 6; i++) { var u = (i + 0.5) / 6; b.box(0.26, 0.07, 0.8, { x: 2.35 + (ex - 0.8 - 2.35) * u, y: F + (y - F) * u - 0.8 * u * (1 - u) + 0.02, z: 0.55 + (ez + 0.2 - 0.55) * u, ry: 0.42, c: c, k: 0.94 + 0.08 * (i % 2), r: 0.02 }); }
    },
    hut: function (b, c, gl) {
      var ex = 5.05, ez = -0.6, y = F + 0.17, i, n = lite() ? 8 : 12; for (i = 0; i < n; i++) { var a = i / n * PI * 2; if (Math.abs(((a - 5.0 + PI * 3) % (PI * 2)) - PI) < 0.01) continue; b.box(0.34, 1.05, 0.08, { x: ex + Math.sin(a) * 0.66, y: y + 0.52, z: ez + Math.cos(a) * 0.66, ry: a, c: c, k: 0.9 + 0.12 * ((i * 5) % 4) / 3, r: 0.02 }); }
      b.lathe([[1.08, 0, 0.8], [1.0, 0.06], [0.55, 0.62, 1.02], [0, 1.2, 1.08]], n, { x: ex, y: y + 1.0, z: ez, c: shade(c, 0.82) }).ball(0.11, 0.11, 0.11, { x: ex, y: y + 2.22, z: ez, seg: 8, rows: 6, c: '#ffd23f' });
      gl.cyl(0.19, 0.04, 12, { x: ex, y: y + 0.6, z: ez + 0.7, rx: PI / 2, r: 0, c: '#ffe28a' }); b.lathe([[0.2, -0.03], [0.27, -0.03], [0.27, 0.05], [0.2, 0.05]], 12, { x: ex, y: y + 0.6, z: ez + 0.69, rx: PI / 2, c: shade(c, 0.72) });
    },
    hammock: function (b, c) {
      b.grid(8, 4, function (u, v) { var q = Math.sin(u * PI), w = 0.14 + 0.36 * Math.min(1, q * 1.6), i = Math.floor(v * 4 - 0.01); return [-1.65 + 3.3 * u, 1.35 - 0.62 * q - 0.12 * Math.sin(v * PI) * q, 2.8 + (v - 0.5) * 2 * w, 0.95 + 0.1 * v]; }, { c: c, two: true });
      [-1, 1].forEach(function (s) { b.tube([[s * 1.62, 1.36, 2.8, 0.05], [s * 2.0, 1.55, 2.8, 0.03]], 4, { c: ROPE }); });
    },
    bell: function (b, c, gl, mv) {
      b.box(0.12, 1.15, 0.12, { x: 2.25, y: F + 0.58, z: 1.75, c: c, r: 0.02 }).box(0.62, 0.11, 0.11, { x: 2.5, y: F + 1.15, z: 1.75, c: c, r: 0.02 });
      var s = C(); s.lathe([[0.3, -0.42, 0.85], [0.29, -0.36], [0.2, -0.18, 1.05], [0.14, -0.04, 1.05], [0, 0]], 12, { c: '#ffc52b' }).ball(0.07, 0.07, 0.07, { y: -0.42, seg: 7, rows: 5, c: '#a5741a' });
      mv(s, 2.68, F + 1.1, 1.75, function (g, t) { g.rotation.z = Math.sin(t * 5) * 0.3 * Math.max(0, Math.sin(t * 0.5) - 0.6); });
    },
    scope: function (b, c) {
      var x = 1.15, y = Q.top[1], z = 0.45; [[0.2, 0.1], [-0.2, 0.1], [0, -0.22]].forEach(function (q) { b.tube([[x, y + 0.72, z, 0.035], [x + q[0], y, z + q[1], 0.03]], 5, { c: shade(c, 0.74) }); });
      b.put({ x: x, y: y + 0.82, z: z, ry: -0.5, rx: -0.35 }, function () { b.cyl(0.13, 0.7, 10, { rx: PI / 2, z: 0.12, c: c }).cyl(0.16, 0.12, 10, { rx: PI / 2, z: 0.48, c: '#ffd23f' }).cyl(0.09, 0.28, 9, { rx: PI / 2, z: -0.32, c: '#4b5675' }); });
    },
    bird: function (b, c) {
      b.tube([[-2.1, 3.85, 0.3, 0.02], [-2.1, 3.3, 0.3, 0.02]], 4, { c: ROPE, open: true });
      b.put({ x: -2.1, y: 2.9, z: 0.3 }, function () { b.box(0.46, 0.46, 0.42, { c: c, r: 0.03 }).gable(0.6, 0.62, 0.2, 0.26, { c: shade(c, 0.7), rows: 2, sw: 0.3 }).ball(0.1, 0.1, 0.03, { y: 0.04, z: 0.21, seg: 9, rows: 5, c: '#2a2230' }).cyl(0.02, 0.16, 5, { y: -0.12, z: 0.28, rx: PI / 2, r: 0, c: '#5a4630' });
        b.ball(0.11, 0.1, 0.14, { y: -0.02, z: 0.34, seg: 8, rows: 6, c: '#3f8cff' }).ball(0.085, 0.085, 0.085, { y: 0.1, z: 0.4, seg: 8, rows: 6, c: '#3f8cff' }).lathe([[0.03, 0], [0, 0.08]], 5, { y: 0.09, z: 0.47, rx: PI / 2, c: '#ffb21f' }); });
    },
    net: function (b, c) {
      var i, A = function (u, v) { return [-1.6 + 1.5 * u, F * (1 - v), 3.02 + 0.85 * v + 0.12 * Math.sin(v * PI)]; }; for (i = 0; i <= 5; i++) b.tube([0, 0.5, 1].map(function (v) { return A(i / 5, v).concat(0.028); }), 4, { c: ROPE, open: true });
      for (i = 1; i <= 6; i++) b.tube([0, 1].map(function (u) { return A(u, i / 6.5).concat(0.028); }), 4, { c: ROPE, open: true }); b.box(1.75, 0.13, 0.14, { x: -0.85, y: F - 0.02, z: 3.06, c: c, r: 0.03 }).box(1.75, 0.13, 0.14, { x: -0.85, y: 0.06, z: 3.9, c: c, r: 0.03 });
    },
    vane: function (b, c, gl, mv) {
      var y = F + 2.65; b.cyl(0.035, 0.75, 6, { x: X[0] - 1.1, y: y + 0.35, z: X[1], r: 0, c: '#4b5675' });
      var s = C(); s.box(0.95, 0.055, 0.05, { c: c, r: 0.01 }).slab([[0, -0.13], [0.22, 0], [0, 0.13]], 0.05, { x: 0.46, c: c }).slab([[-0.16, -0.14], [0, 0], [-0.16, 0.14], [-0.02, 0.14], [-0.02, -0.14]], 0.05, { x: -0.42, c: c });
      s.slab([[-0.24, 0.05], [0.12, 0.05], [0.22, 0.24], [0.2, 0.42], [0.08, 0.4], [0.02, 0.24], [-0.16, 0.24], [-0.3, 0.44], [-0.36, 0.24]], 0.06, { c: '#ffd23f' }).ball(0.05, 0.05, 0.05, { x: 0.15, y: 0.46, seg: 6, rows: 4, c: '#ff5a5f' });
      mv(s, X[0] - 1.1, y + 0.72, X[1], function (g, t) { g.rotation.y = 0.5 + Math.sin(t * 0.6) * 0.7 + Math.sin(t * 1.7) * 0.2; });
    },
    star: function (b, c, gl, mv) {
      var y = F + 2.65, x = X[0] + 0.95; b.cyl(0.06, 0.7, 7, { x: x, y: y + 0.3, z: X[1], r: 0, c: c }); var s = C(); s.slab(C.star(5, 0.56, 0.25), 0.18, { c: '#ffe066', r: 0.05 });   // on the ridge, where you can see it from the ground
      mv(s, x, y + 1.05, X[1], function (g, t) { g.rotation.y = Math.sin(t * 0.9) * 0.7; }, 'basic');
    }
  };

  // the lanterns, one for each piece made over, in the color it was given: on strings from two poles on the deck to each other, up into the
  // tree and over to the long limb. list: what those pieces are made of
  var LINES = [[[-2.2, F + 2.15, 2.9], [2.2, F + 2.15, 2.9], 0.32, 6], [[0.05, 6.35, 0.05], [-2.2, F + 2.15, 2.9], 0.3, 6], [[0.35, 6.35, 0.05], [2.2, F + 2.15, 2.9], 0.3, 6], [[-3.65, 4.0, 0.5], [-2.2, F + 2.15, 2.9], 0.22, 4]];
  function lanterns(list) {
    var b = C(), gl = C(), g = new THREE.Group(), i = 0; if (!list.length) return g;
    [-2.2, 2.2].forEach(function (x) { b.cyl(0.055, 2.25, 7, { x: x, y: F + 1.1, z: 2.9, r: 0, c: '#8a5a35' }).ball(0.1, 0.1, 0.1, { x: x, y: F + 2.25, z: 2.9, seg: 8, rows: 6, c: '#ffd23f' }); });
    LINES.forEach(function (q) {
      if (i >= list.length) return; rope(b, q[0], q[1], q[2], 0.018, '#fff3d6');
      for (var j = 0; j < q[3] && i < list.length; j++, i++) {
        var u = (j + 0.5) / q[3], x = q[0][0] + (q[1][0] - q[0][0]) * u, y = q[0][1] + (q[1][1] - q[0][1]) * u - q[2] * 4 * u * (1 - u), z = q[0][2] + (q[1][2] - q[0][2]) * u;
        b.cyl(0.09, 0.07, 8, { x: x, y: y - 0.06, z: z, r: 0, c: '#ffd23f' }).cyl(0.08, 0.06, 8, { x: x, y: y - 0.55, z: z, r: 0, c: '#ffd23f' }); gl.ball(0.21, 0.24, 0.21, { x: x, y: y - 0.3, z: z, seg: lite() ? 7 : 10, rows: lite() ? 5 : 8, c: D.SPECIES[list[i]].plank });
      }
    });
    g.add(b.mesh()); g.add(gl.mesh({ kind: 'basic' })); return g;
  }

  // the pieces `which` drawn together, list: what each piece is made of: { g, move(t) }
  function build(list, which) {
    var b = C(), gl = C(), g = new THREE.Group(), mvs = [];
    which.forEach(function (i) { DRAW[Q.parts[i][0]](b, D.SPECIES[list[i]].plank, gl, function (s, x, y, z, fn, kind) { var m = s.mesh({ kind: kind }); m.position.set(x, y, z); g.add(m); mvs.push([m, fn]); }); });
    if (b.i.length) g.add(b.mesh()); if (gl.i.length) g.add(gl.mesh({ kind: 'basic' }));
    return { g: g, move: function (t) { for (var j = 0; j < mvs.length; j++) mvs[j][1](mvs[j][0], t); } };
  }
  M.oldMaple = oldMaple; M.house = build; M.lanterns = lanterns;
})();
