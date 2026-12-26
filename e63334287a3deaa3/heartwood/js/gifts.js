/*
 * Idle Woodshop Tycoon's river boat, its landing and the twenty-four presents it brings (data.js D.BOAT, rules in boat.js), made
 * with craft.js. A present stands in the camp for good and does something small when you walk up to it.
 *
 * M.gift(id) is one present standing at 0, 0, its front towards the player (+z): { g, move(t, hit) }. hit is 1 the moment
 * you touch it and falls to 0; move() turns, swings or rings whatever does that by itself. M.riverBoat() is { g, move(t) } with the two
 * decks its goods lie on, M.jetty() the landing, M.present() the wrapped present on its deck.
 */
(function () {
  'use strict';
  var HW = window.HW, M = HW.Models, C = HW.Craft, PI = Math.PI;
  function lite() { return !!HW.lite; }
  var WOOD = '#c98b4b', DARK = '#8b5530', RED = '#e8453c', CREAM = '#fff3d6', GOLD = '#ffd23f', BLUE = '#3f8cff', STONE = '#cfd6e4', INK = '#2a2230';
  function n(few, many) { return lite() ? few : many; }

  // a hull pointed at both ends, L long, w wide, its rim at h; top(u) and half(u) say how high and wide it is at u (0 to 1)
  function hull(b, L, w, h, c, trim) {
    function half(u) { return Math.max(0.03, w / 2 * Math.pow(1 - Math.pow(Math.abs(2 * u - 1), 2.6), 0.75)); }
    function top(u) { return h + h * 0.55 * Math.pow(Math.abs(2 * u - 1), 2.4); }
    b.grid(n(10, 18), n(6, 10), function (u, v) { var a = PI * v, s = Math.pow(Math.sin(a), 0.7); return [(u - 0.5) * L, top(u) - (top(u) + 0.12) * s, -Math.cos(a) * half(u) * -1, 0.8 + 0.25 * (1 - s)]; }, { c: c, two: true });
    [-1, 1].forEach(function (s) { var P = []; for (var i = 0; i <= 12; i++) { var u = i / 12; P.push([(u - 0.5) * L, top(u) + 0.02, s * half(u), 0.055]); } b.tube(P, n(4, 6), { c: trim }); });
    return { half: half, top: top };
  }
  function deck(b, L, H, y, c, k) { var m = n(7, 13), i; for (i = 0; i < m; i++) { var u = (i + 0.5) / m; if (Math.abs(2 * u - 1) < 0.93) b.box(L / m - 0.015, 0.05, H.half(u) * 1.86, { x: (u - 0.5) * L, y: y, c: c, k: (k || 1) * (0.92 + 0.12 * ((i * 5) % 4) / 3), r: 0.01 }); } }
  function posts(b, list, r, h, c) { list.forEach(function (q) { b.cyl(r, h, 8, { x: q[0], y: h / 2, z: q[1], c: c }); }); }
  function wheel(b, x, y, z, r) { b.cyl(r, 0.12, n(9, 14), { x: x, y: y, z: z, rx: PI / 2, c: '#2b2d42' }).cyl(r * 0.5, 0.14, 9, { x: x, y: y, z: z, rx: PI / 2, c: GOLD }); }
  function note(b, x, y, z, c, s) { b.put({ x: x, y: y, z: z, s: s || 1 }, function () { b.ball(0.1, 0.075, 0.05, { rz: 0.35, seg: 8, rows: 5, c: c }).box(0.035, 0.36, 0.035, { x: 0.085, y: 0.18, c: c, r: 0.01 }).box(0.16, 0.07, 0.035, { x: 0.15, y: 0.33, rz: -0.35, c: c, r: 0.01 }); }); }
  // white strips cut into a digit, so the squares on the ground read as numbers: each is [x, z, w, d] in a 1 x 1 box
  var DIG = { 1: [[0, 0, 0.16, 0.8]], 2: [[0, -0.33, 0.5, 0.14], [0, 0, 0.5, 0.14], [0, 0.33, 0.5, 0.14], [0.18, -0.17, 0.14, 0.4], [-0.18, 0.17, 0.14, 0.4]], 3: [[0, -0.33, 0.5, 0.14], [0.03, 0, 0.44, 0.14], [0, 0.33, 0.5, 0.14], [0.18, 0, 0.14, 0.76]],
    4: [[-0.18, -0.18, 0.14, 0.44], [0, 0, 0.5, 0.14], [0.18, 0, 0.14, 0.8]], 5: [[0, -0.33, 0.5, 0.14], [0, 0, 0.5, 0.14], [0, 0.33, 0.5, 0.14], [-0.18, -0.17, 0.14, 0.4], [0.18, 0.17, 0.14, 0.4]], 6: [[0, -0.33, 0.5, 0.14], [0, 0, 0.5, 0.14], [0, 0.33, 0.5, 0.14], [-0.18, 0, 0.14, 0.76], [0.18, 0.17, 0.14, 0.4]] };

  // b takes the still parts, gl what shines without light, mv(shape, x, y, z, fn(g, t, hit), kind) what moves
  var DRAW = {
    hop: function (b, gl) {
      [[0, 1.55], [0, 0.93], [-0.32, 0.31], [0.32, 0.31], [0, -0.31], [0, -0.93]].forEach(function (q, i) {
        gl.box(0.6, 0.03, 0.6, { x: q[0], y: 0.02, z: q[1], c: '#ffffff', r: 0 }).box(0.52, 0.03, 0.52, { x: q[0], y: 0.027, z: q[1], c: ['#ff8fb4', '#ffd23f', '#7dc8ff', '#a5e86a', '#ffb13b', '#c9a6ff'][i], r: 0 });
        DIG[i + 1].forEach(function (d) { gl.box(d[2] * 0.62, 0.03, d[3] * 0.62, { x: q[0] + d[0] * 0.62, y: 0.034, z: q[1] + d[1] * 0.62, c: '#ffffff', r: 0 }); });
      });
      gl.cyl(0.42, 0.03, n(12, 24), { y: 0.022, z: -1.5, r: 0, c: '#ffffff' }).cyl(0.36, 0.03, n(12, 24), { y: 0.03, z: -1.5, r: 0, c: '#ff5a5f' });
      b.ball(0.11, 0.06, 0.09, { x: 0.12, y: 0.07, z: 0.95, seg: 7, rows: 5, c: '#7a8399' });
    },
    oven: function (b, gl, mv) {
      b.box(1.7, 0.6, 1.4, { y: 0.3, c: '#c9a184', k: 0.95, r: 0.06 }); [-0.6, -0.1, 0.42].forEach(function (x, i) { b.box(0.4, 0.2, 0.05, { x: x, y: 0.18 + (i % 2) * 0.22, z: 0.7, c: '#a97f63', r: 0.02 }); });
      b.box(1.86, 0.12, 1.55, { y: 0.64, c: '#e8d5c0', r: 0.03 }).ball(0.82, 0.82, 0.68, { y: 0.68, seg: n(10, 18), rows: n(6, 10), bot: PI / 2, c: '#f0dcc4', kf: function (x, y) { return 0.86 + 0.16 * y; } });
      b.box(0.3, 0.75, 0.3, { x: 0.35, y: 1.65, z: -0.32, c: '#b06a4a', r: 0.03 }).box(0.42, 0.12, 0.42, { x: 0.35, y: 2.05, z: -0.32, c: '#e8d5c0', r: 0.03 });
      b.lathe([[0.42, 0, 0.8], [0.42, 0.09, 1]], n(8, 14), { y: 0.98, z: 0.62, rx: PI / 2, a0: -PI / 2, a1: PI / 2, c: '#b06a4a' });
      gl.slab([[-0.32, 0], [0.32, 0], [0.3, 0.24], [0.16, 0.42], [-0.16, 0.42], [-0.3, 0.24]], 0.06, { y: 0.71, z: 0.66, c: '#4a1f14' }).slab([[-0.2, 0], [0.2, 0], [0.12, 0.2], [0, 0.1], [-0.1, 0.24]], 0.07, { y: 0.72, z: 0.665, c: '#ff9f1c' });
      [[-0.62, 0.62], [-0.35, 0.68]].forEach(function (q) { b.ball(0.18, 0.11, 0.12, { x: q[0], y: 0.79, z: q[1], seg: 9, rows: 6, c: '#d9903c' }); });
      [0, 1, 2].forEach(function (i) { var s = C(); s.ball(0.16, 0.15, 0.16, { seg: 8, rows: 6, c: '#ffffff' }); mv(s, 0.35, 2.2, -0.32, function (g, t, hit) { var k = (t * 0.35 + i / 3) % 1; g.position.y = 2.15 + k * (1.3 + hit); g.position.x = 0.35 + Math.sin(k * 5 + i) * 0.15; g.scale.setScalar((0.5 + k * 1.1) * (1 - k * k) * (1 + hit)); }); });
    },
    row: function (b, gl, mv) { rowing(mv); },
    hens: function (b, gl, mv) {
      b.lathe([[0.62, 0, 0.8], [0.7, 0.1], [0.62, 0.16], [0.5, 0.1, 0.8], [0, 0.08, 0.8]], n(9, 14), { x: 0.55, z: -0.5, c: '#e8c15a' }); [[0.42, -0.5], [0.62, -0.38], [0.6, -0.62]].forEach(function (q) { b.ball(0.09, 0.11, 0.09, { x: q[0], y: 0.17, z: q[1], seg: 7, rows: 5, c: CREAM }); });
      [[-0.7, 0.35, '#ffffff', 0.6], [0.1, 0.75, '#d9903c', -0.5], [-0.35, -0.6, '#5a4b55', 2.2]].forEach(function (q, i) {
        var s = C(), c = q[2]; s.ball(0.26, 0.24, 0.34, { y: 0.36, seg: n(8, 12), rows: n(6, 9), c: c, kf: function (x, y) { return 0.92 + 0.12 * y; } }).tube([[0, 0.42, 0.18, 0.15], [0, 0.62, 0.3, 0.11], [0, 0.72, 0.32, 0.105]], n(6, 9), { c: c }).tube([[0, 0.42, -0.2, 0.14], [0, 0.62, -0.42, 0.06]], n(6, 9), { c: c });
        [-1, 1].forEach(function (e) { s.ball(0.05, 0.17, 0.22, { x: e * 0.24, y: 0.36, z: -0.03, seg: 7, rows: 5, c: c, k: 0.9 }).cyl(0.02, 0.18, 5, { x: e * 0.09, y: 0.08, r: 0, c: '#ffb21f' }).box(0.13, 0.025, 0.16, { x: e * 0.09, y: 0.015, z: 0.05, c: '#ffb21f', r: 0.005 }).ball(0.022, 0.026, 0.022, { x: e * 0.085, y: 0.76, z: 0.38, seg: 6, rows: 4, c: INK }); });
        s.lathe([[0.045, 0], [0, 0.12]], 6, { y: 0.71, z: 0.41, rx: PI / 2, c: '#ffb21f' }); [0, 1, 2].forEach(function (j) { s.ball(0.03, 0.06, 0.045, { y: 0.86 - Math.abs(j - 1) * 0.02, z: 0.38 - j * 0.07, seg: 6, rows: 4, c: RED }); }); s.ball(0.03, 0.05, 0.03, { y: 0.63, z: 0.42, seg: 6, rows: 4, c: RED });
        mv(s, q[0], 0, q[1], function (g, t, hit) { var k = Math.max(0, Math.sin(t * (1.1 + i * 0.23) + i * 2)); g.rotation.set(k > 0.6 ? Math.abs(Math.sin(t * 7)) * 0.5 * (1 - hit) : 0, q[3] + Math.sin(t * 0.4 + i) * 0.5, 0); g.position.y = hit * Math.abs(Math.sin(hit * 9 + i)) * 0.6; });
      });
    },
    fount: function (b, gl, mv) {
      b.lathe([[1.15, 0, 0.8], [1.2, 0.12], [1.12, 0.42, 1.03], [1.2, 0.5, 1.08], [1.02, 0.5, 1.05], [0.98, 0.34, 0.8]], n(14, 26), { c: STONE }).lathe([[0.26, 0.2, 0.8], [0.16, 0.5], [0.14, 0.95], [0.55, 1.15, 1.05], [0.58, 1.22, 1.08], [0.48, 1.22, 1.02], [0.44, 1.16, 0.8]], n(10, 18), { c: STONE }).lathe([[0.09, 1.1], [0.07, 1.45], [0.12, 1.52, 1.05], [0, 1.6, 1.08]], 10, { c: STONE });
      gl.cyl(1.0, 0.03, n(14, 24), { y: 0.4, r: 0, c: '#5fd0ff' }).cyl(0.47, 0.03, n(10, 16), { y: 1.2, r: 0, c: '#8fe2ff' });
      for (var i = 0; i < 8; i++) (function (i) { var a = i * PI / 4, s = C(), P = []; for (var j = 0; j <= 5; j++) { var u = j / 5; P.push([Math.sin(a) * (0.5 + 0.28 * u), 0.8 * (0.35 * u - 1.35 * u * u), Math.cos(a) * (0.5 + 0.28 * u), 0.035 + 0.012 * u]); } s.tube(P, 4, { c: '#bdefff' }); mv(s, 0, 1.22, 0, function (g, t, hit) { g.scale.set(1 + 0.25 * hit, 1 + 0.06 * Math.sin(t * 9 + i * 2) + 0.05 * hit, 1 + 0.25 * hit); }, 'basic'); })(i);
      var s = C(); s.lathe([[0.03, 0], [0.05, 0.3], [0.09, 0.42], [0, 0.5]], 7, { c: '#d6f6ff' }); mv(s, 0, 1.58, 0, function (g, t, hit) { g.scale.set(1, 0.8 + 0.25 * Math.sin(t * 8) + 1.6 * hit, 1); }, 'basic');
    },
    bell: function (b, gl, mv) {
      b.box(1.5, 0.16, 0.9, { y: 0.08, c: STONE, r: 0.04 }); [-0.55, 0.55].forEach(function (x) { b.box(0.17, 1.9, 0.17, { x: x, y: 1.05, c: RED, r: 0.03 }); }); b.box(1.5, 0.17, 0.2, { y: 2.05, c: RED, k: 0.92, r: 0.03 }).gable(1.7, 0.8, 2.12, 0.42, { c: '#b8322b', rows: 3, sw: 0.35 });
      var s = C(); s.lathe([[0.4, -0.78, 0.82], [0.39, -0.7], [0.28, -0.4, 1.04], [0.2, -0.1, 1.08], [0, -0.02, 1.1]], n(10, 18), { c: '#ffc52b' }).ball(0.09, 0.09, 0.09, { y: -0.8, seg: 7, rows: 5, c: '#a5741a' }).tube([[0.02, -0.85, 0.02, 0.018], [0.1, -1.35, 0.1, 0.018]], 4, { c: CREAM });
      mv(s, 0, 1.98, 0, function (g, t, hit) { g.rotation.z = Math.sin(t * 1.3) * 0.03 + Math.sin(t * 15) * 0.55 * hit; });
    },
    books: function (b, gl, mv) {
      b.box(0.13, 0.85, 0.13, { y: 0.42, c: DARK, r: 0.02 }).box(1.15, 0.8, 0.5, { y: 1.22, c: BLUE, r: 0.03 }).box(1.03, 0.68, 0.06, { y: 1.22, z: 0.235, c: '#1d3f7d', r: 0 }).gable(1.4, 0.8, 1.6, 0.36, { c: RED, rows: 2, sw: 0.35 });
      var x = -0.46, i = 0, col = [RED, GOLD, '#2ec46b', '#b28dff', '#ff9f1c', '#ffffff', '#ff5d8f']; [1.02, 1.38].forEach(function (y, r) { x = -0.46; while (x < 0.42) { var w = 0.08 + 0.035 * ((i * 7) % 3), h = 0.2 + 0.03 * ((i * 5) % 3); b.box(w, h, 0.1, { x: x + w / 2, y: y - 0.12 + h / 2 - r * 0.02, z: 0.27, c: col[i % 7], r: 0.01 }); x += w + 0.012; i++; } b.box(1.05, 0.035, 0.1, { y: y - 0.14 - r * 0.02, z: 0.26, c: CREAM, r: 0 }); });
      var s = C(); [-1, 1].forEach(function (e) { s.grid(4, 1, function (u, v) { return [e * u * 0.3, 0.1 * Math.sin(u * PI) + 0.02, (v - 0.5) * -0.36 * e, 1]; }, { c: '#ffffff', two: true }); }); s.box(0.62, 0.02, 0.4, { y: 0, c: RED, r: 0 });
      mv(s, 0, 2.06, 0.1, function (g, t, hit) { g.position.y = 2.12 + Math.sin(t * 2) * 0.05 + hit * 0.5; g.rotation.set(0.5, Math.sin(t * 0.8) * 0.3 + hit * 6.28, 0); });
    },
    drum: function (b, gl, mv) {
      [-0.55, 0.55].forEach(function (x) { b.tube([[x, 0.02, 0.4, 0.05], [x * 0.7, 0.5, -0.05, 0.05]], 6, { c: DARK }).tube([[x, 0.02, -0.4, 0.05], [x * 0.7, 0.5, 0.05, 0.05]], 6, { c: DARK }); });
      var s = C(), i, seg = n(12, 24); s.cyl(0.72, 0.62, seg, { rx: PI / 2, c: RED }); [-0.32, 0.32].forEach(function (z) { s.lathe([[0.7, -0.05], [0.77, -0.05], [0.77, 0.05], [0.7, 0.05]], seg, { rx: PI / 2, z: z, c: GOLD }); }); s.cyl(0.68, 0.03, seg, { rx: PI / 2, z: 0.36, c: CREAM, r: 0 });
      for (i = 0; i < 10; i++) { var a = i / 10 * 6.283, e = i % 2 ? 0.28 : -0.28; s.tube([[Math.sin(a) * 0.74, Math.cos(a) * 0.74, -e, 0.018], [Math.sin(a + 0.63) * 0.74, Math.cos(a + 0.63) * 0.74, e, 0.018]], 4, { c: CREAM }); }
      s.slab(C.star(5, 0.3, 0.13), 0.02, { z: 0.385, c: BLUE }); mv(s, 0, 1.12, 0, function (g, t, hit) { var k = 1 + 0.09 * hit * Math.sin(t * 40); g.scale.set(k, k, 1 / k); });
      var q = C(); q.tube([[0, 0, 0, 0.03], [0, 0.6, 0, 0.03]], 5, { c: WOOD }).ball(0.13, 0.13, 0.13, { y: 0.66, seg: 9, rows: 6, c: CREAM }); mv(q, 0.62, 0.72, 0.6, function (g, t, hit) { g.rotation.set(-0.2 - Math.abs(Math.sin(t * 12)) * 0.5 * hit, 0, 0.65); });
    },
    pole: function (b, gl, mv) {
      b.lathe([[0.42, 0, 0.8], [0.4, 0.18], [0.24, 0.24, 1.05], [0.22, 0.4], [0, 0.42]], n(9, 14), { c: STONE }).cyl(0.06, 3.7, 8, { y: 2.15, c: '#ffffff' }).ball(0.12, 0.12, 0.12, { y: 4.05, seg: 9, rows: 6, c: GOLD });
      var m = 7; function strip(i) { var q = C(); q.face([[0, -0.4, 0], [1.6 / m, -0.4, 0], [1.6 / m, 0.4, 0], [0, 0.4, 0]], i === 3 ? GOLD : BLUE, i % 2 ? 0.95 : 1).face([[0, 0.4, 0], [1.6 / m, 0.4, 0], [1.6 / m, -0.4, 0], [0, -0.4, 0]], i === 3 ? GOLD : BLUE, 0.8); return q; }
      for (var i = 0; i < m; i++) (function (i) { mv(strip(i), 0.06 + i * 1.5 / m, 3.5, 0, function (g, t, hit) { var A = 0.16 * (1 + hit), z = function (j) { return Math.sin(t * 4 - j * 0.9) * A * j / m; }; g.position.z = z(i); g.rotation.y = -Math.atan2(z(i + 1) - z(i), 1.5 / m); g.position.y = 3.5 - i * 0.012; }, 'basic'); })(i);
    },
    cookies: function (b, gl, mv) {
      b.box(1.7, 0.75, 0.8, { y: 0.55, c: '#ff8fb4', r: 0.04 }); [-0.6, -0.2, 0.2, 0.6].forEach(function (x) { b.box(0.16, 0.72, 0.03, { x: x, y: 0.55, z: 0.41, c: '#ffffff', r: 0.01 }); }); b.box(1.86, 0.09, 0.98, { y: 0.96, c: CREAM, r: 0.03 }); [-0.62, 0.62].forEach(function (x) { wheel(b, x, 0.24, 0.42, 0.24); });
      posts(b, [[-0.8, -0.35], [0.8, -0.35]], 0.04, 2.15, CREAM); [[-0.8, 0.35], [0.8, 0.35]].forEach(function (q) { b.cyl(0.04, 1.2, 8, { x: q[0], y: 1.55, z: q[1], c: CREAM }); });
      for (var i = 0; i < 6; i++) b.grid(1, 4, function (u, v) { var d = v * v; return [-1 + (i + u) / 3, 2.36 - 0.05 - 0.34 * v * v, -0.45 + v * 1.05, 1 - 0.1 * d]; }, { c: i % 2 ? '#ffffff' : '#ff5d8f', two: true, flip: true });
      [-0.6, -0.2, 0.2, 0.6].forEach(function (x) { b.cyl(0.17, 0.05, 10, { x: x, y: 1.03, z: 0.22, c: '#d9903c' }); [[0.05, 0.03], [-0.06, 0.05], [0.0, -0.07]].forEach(function (q) { b.ball(0.028, 0.02, 0.028, { x: x + q[0], y: 1.06, z: 0.22 + q[1], seg: 5, rows: 3, c: '#5a3a24' }); }); });
      var s = C(); s.cyl(0.42, 0.13, n(12, 20), { rx: PI / 2, c: '#d9903c' }); [[0.14, 0.12], [-0.18, 0.08], [0.02, -0.18], [0.2, -0.1], [-0.12, -0.16], [-0.04, 0.24]].forEach(function (q) { s.ball(0.06, 0.06, 0.05, { x: q[0], y: q[1], z: 0.06, seg: 6, rows: 4, c: '#5a3a24' }).ball(0.06, 0.06, 0.05, { x: q[0], y: q[1], z: -0.06, seg: 6, rows: 4, c: '#5a3a24' }); });
      mv(s, 0, 2.72, 0, function (g, t, hit) { g.rotation.y = Math.sin(t * 0.9) * 0.5 + hit * 6.28; g.position.y = 2.72 + hit * 0.25; });
    },
    sail: function (b, gl, mv) {
      var s = C(), H = hull(s, 2.5, 0.95, 0.42, '#ffffff', RED); deck(s, 2.5, H, 0.3, WOOD); s.cyl(0.045, 2.7, 7, { x: 0.1, y: 1.65, c: DARK }).box(1.15, 0.05, 0.05, { x: -0.48, y: 0.72, c: DARK, r: 0.01 });
      s.grid(4, 5, function (u, v) { var w = 1.1 * (1 - v); return [0.04 - w * u, 0.78 + 2.05 * v, 0.18 * Math.sin(u * PI) * (1 - v), 1, v > 0.34 && v < 0.62 ? RED : '#ffffff']; }, { c: '#ffffff', two: true, flip: true }).grid(3, 4, function (u, v) { var w = 0.85 * (1 - v); return [0.18 + w * u, 0.62 + 1.7 * v, 0.14 * Math.sin(u * PI) * (1 - v)]; }, { c: GOLD, two: true });
      s.slab([[0, 0], [0.34, 0.1], [0, 0.22]], 0.02, { x: 0.12, y: 2.95, c: BLUE });
      mv(s, 0, 0, 0, function (g, t, hit) { g.position.y = -0.04 + Math.sin(t * 1.6) * 0.04; g.position.x = Math.sin(t * 0.25) * 1.6; g.rotation.set(Math.sin(t * 1.2) * 0.05 + 0.3 * hit * Math.sin(t * 8), Math.sin(t * 0.25 + 1.4) * 0.12, Math.sin(t * 1.6) * 0.03); });
    },
    sheep: function (b, gl, mv) {
      [[-0.75, 0.1, 0.55, '#ffffff'], [0.7, -0.35, -0.7, '#5a4b55']].forEach(function (q, i) {
        var s = C(), c = q[3], f = i ? '#ffffff' : '#3b3342', few = lite(), B = [[0, 0.62, 0, 0.42], [0.2, 0.68, 0.24, 0.3], [-0.2, 0.68, 0.24, 0.3], [0.2, 0.66, -0.26, 0.3], [-0.2, 0.66, -0.26, 0.3], [0, 0.92, 0, 0.28]]; B.forEach(function (w) { s.ball(w[3], w[3] * 0.92, w[3], { x: w[0], y: w[1], z: w[2], seg: few ? 7 : 11, rows: few ? 5 : 8, c: c, kf: function (x, y) { return 0.88 + 0.14 * y; } }); });
        [[0.2, 0.26], [-0.2, 0.26], [0.2, -0.26], [-0.2, -0.26]].forEach(function (w) { s.cyl(0.06, 0.34, 6, { x: w[0], y: 0.17, z: w[1], c: f }); });
        s.ball(0.17, 0.2, 0.24, { y: 0.82, z: 0.62, rx: 0.35, seg: few ? 8 : 12, rows: few ? 6 : 8, c: f }).ball(0.19, 0.13, 0.17, { y: 1.0, z: 0.5, seg: 8, rows: 6, c: c });
        [-1, 1].forEach(function (e) { s.ball(0.13, 0.045, 0.07, { x: e * 0.24, y: 0.88, z: 0.52, rz: e * -0.5, seg: 7, rows: 5, c: f }).ball(0.04, 0.045, 0.03, { x: e * 0.09, y: 0.88, z: 0.81, seg: 7, rows: 5, c: '#ffffff' }).ball(0.02, 0.024, 0.02, { x: e * 0.09, y: 0.88, z: 0.835, seg: 5, rows: 4, c: INK }); });
        mv(s, q[0], 0, q[1], function (g, t, hit) { g.rotation.y = q[2] + Math.sin(t * 0.35 + i * 2) * 0.35; g.position.y = Math.abs(Math.sin(hit * 8 + i * 1.2)) * hit * 0.55; g.scale.set(1, 1 + 0.02 * Math.sin(t * 2.4 + i), 1); });
      });
    },
    lights: function (b, gl, mv) {
      var X = [-4.8, -2.4, 0, 2.4, 4.8], cols = ['#fff0a0', '#ff9fc4', '#9fe0ff', '#b8f28a', '#ffc27a']; X.forEach(function (x) { b.cyl(0.07, 2.3, 7, { x: x, y: 1.15, c: DARK }).ball(0.12, 0.12, 0.12, { x: x, y: 2.34, seg: 7, rows: 5, c: GOLD }); });
      for (var i = 0; i < 4; i++) { var P = [], j; for (j = 0; j <= 6; j++) { var u = j / 6; P.push([X[i] + 2.4 * u, 2.22 - 0.5 * 4 * u * (1 - u), 0, 0.02]); } b.tube(P, 4, { c: '#5a4630', open: true }); }
      for (var c = 0; c < 5; c++) (function (c) { var s = C(); for (var i = 0; i < 4; i++) for (var j = 1; j < 6; j++) if ((i * 5 + j) % 5 === c) { var u = j / 6; s.ball(0.13, 0.16, 0.13, { x: X[i] + 2.4 * u, y: 2.06 - 0.5 * 4 * u * (1 - u), seg: 7, rows: 5, c: cols[c] }); } mv(s, 0, 0, 0, function (g, t, hit) { g.position.y = hit * 0.14 * Math.sin(t * 9 + c * 1.3); g.rotation.x = 0.05 * Math.sin(t * 1.4 + c); }, 'basic'); })(c);
    },
    sheet: function (b, gl, mv) {
      var i, seg = n(12, 24); b.lathe([[1.08, 0.36, 0.8], [1.2, 0.36], [1.22, 0.46, 1.05], [1.08, 0.46, 1.05]], seg, { c: RED }); for (i = 0; i < 8; i++) { var a = i / 8 * 6.283; b.cyl(0.05, 0.38, 6, { x: Math.sin(a) * 1.14, y: 0.19, z: Math.cos(a) * 1.14, c: '#4b5675' }); }
      var s = C(); s.lathe([[1.1, 0, 0.92], [0.75, -0.04, 1, '#ffffff'], [0.72, -0.04, 1, RED], [0.42, -0.07, 1, RED], [0.4, -0.07, 1, '#ffffff'], [0, -0.08, 1, '#ffffff']], seg, { c: '#ffffff', hard: 0 }); mv(s, 0, 0.45, 0, function (g, t, hit) { g.scale.set(1, 1 + 3.2 * Math.max(0, Math.sin(hit * 14)) * hit, 1); });
    },
    nook: function (b, gl, mv) {
      b.boards(0.6, 1.7, 3, { y: 0.48, z: -0.12, rx: -PI / 2, c: WOOD, lay: true, seed: 4 }).boards(0.5, 1.7, 2, { y: 0.92, z: -0.42, rx: -0.15, c: WOOD, lay: true, seed: 6 }); [-0.72, 0.72].forEach(function (x) { b.box(0.1, 0.48, 0.5, { x: x, y: 0.24, z: -0.12, c: DARK, r: 0.02 }).box(0.1, 0.7, 0.1, { x: x, y: 0.82, z: -0.44, c: DARK, r: 0.02 }); });
      b.ball(0.24, 0.2, 0.09, { x: -0.55, y: 0.74, z: -0.28, rx: -0.2, seg: 9, rows: 6, c: '#ff5d8f' });
      [['#3f8cff', 0], ['#ffd23f', 0.1], ['#2ec46b', 0.2]].forEach(function (q, i) { b.box(0.44, 0.09, 0.32, { x: 0.98 + 0.03 * i, y: 0.06 + q[1], z: 0.35, ry: 0.3 * i - 0.2, c: q[0], r: 0.015 }).box(0.4, 0.06, 0.29, { x: 1.0 + 0.03 * i, y: 0.06 + q[1], z: 0.37, ry: 0.3 * i - 0.2, c: '#ffffff', r: 0 }); });
      b.cyl(0.05, 2.0, 7, { x: 1.05, y: 1.0, z: -0.45, c: '#4b5675' }).cyl(0.2, 0.06, 10, { x: 1.05, y: 0.03, z: -0.45, c: '#4b5675' }).lathe([[0.32, 0], [0.12, 0.3, 1.05], [0, 0.33]], n(8, 14), { x: 1.05, y: 1.9, z: -0.45, c: '#2ec46b' }); gl.ball(0.13, 0.13, 0.13, { x: 1.05, y: 1.88, z: -0.45, seg: 9, rows: 6, c: '#fff0a0' });
      var s = C(); [-1, 1].forEach(function (e) { s.grid(4, 1, function (u, v) { return [e * u * 0.32, 0.09 * Math.sin(u * PI) + 0.03, (v - 0.5) * -0.42 * e, 1]; }, { c: '#ffffff', two: true }); [0.06, 0, -0.06, -0.12].forEach(function (z) { s.box(0.2, 0.01, 0.018, { x: e * 0.17, y: 0.13, z: z, c: '#9aa3b8', r: 0 }); }); }); s.box(0.68, 0.025, 0.46, { c: RED, r: 0 });
      mv(s, 0.2, 0.54, -0.1, function (g, t, hit) { g.position.y = 0.54 + 0.5 * hit; g.rotation.set(0.25, 0.2 + hit * 6.28, 0); });
    },
    chimes: function (b, gl, mv) {
      b.box(0.17, 2.1, 0.17, { x: -1.15, y: 1.05, c: '#b28dff', r: 0.03 }).box(0.17, 2.1, 0.17, { x: 1.15, y: 1.05, c: '#b28dff', r: 0.03 }).box(2.6, 0.16, 0.2, { y: 2.12, c: '#7d5fd6', r: 0.03 }); [-1.15, 1.15].forEach(function (x) { b.box(0.36, 0.12, 0.7, { x: x, y: 0.06, c: '#7d5fd6', r: 0.03 }).ball(0.13, 0.13, 0.13, { x: x, y: 2.3, seg: 8, rows: 6, c: GOLD }); });
      ['#ff5a5f', '#ff9f1c', '#ffd23f', '#2ec46b', '#3f8cff', '#b28dff', '#ff5d8f'].forEach(function (c, i) { var L = 1.5 - i * 0.14, s = C(); s.tube([[0, 0, 0, 0.012], [0, -0.16, 0, 0.012]], 4, { c: CREAM }).cyl(0.09, L, 9, { y: -0.16 - L / 2, c: c }).cyl(0.092, 0.05, 9, { y: -0.2, c: '#ffffff', r: 0 }); mv(s, -0.84 + i * 0.28, 2.04, 0, function (g, t, hit) { g.rotation.x = Math.sin(t * 1.5 + i * 0.6) * 0.04 + Math.sin(t * 9 - i * 0.8) * 0.4 * hit; g.rotation.z = Math.sin(t * 1.1 + i) * 0.02; }); });
    },
    seesaw: function (b, gl, mv) {
      b.slab([[-0.42, 0], [0.42, 0], [0.1, 0.62], [-0.1, 0.62]], 0.6, { c: BLUE, r: 0.03 }); var s = C(); s.box(3.4, 0.1, 0.42, { c: GOLD, r: 0.03 });
      [-1, 1].forEach(function (e) { s.box(0.55, 0.06, 0.46, { x: e * 1.4, y: 0.07, c: RED, r: 0.02 }).tube([[e * 1.02, 0.03, 0.17, 0.03], [e * 1.02, 0.42, 0.12, 0.03], [e * 1.02, 0.42, -0.12, 0.03], [e * 1.02, 0.03, -0.17, 0.03]], 6, { c: '#4b5675' }).cyl(0.16, 0.09, 9, { x: e * 1.4, y: -0.09, c: '#4b5675' }); });
      mv(s, 0, 0.64, 0, function (g, t, hit) { g.rotation.z = 0.3 * Math.cos((1 - hit) * 4 * PI * (hit > 0 ? 1 : 0)); });
    },
    cake: function (b, gl, mv) {
      var seg = n(14, 28); b.cyl(1.5, 0.1, seg, { y: 0.05, c: '#ffffff' });
      [[1.25, 0.1, 0.75, '#ff9fc4'], [0.88, 0.85, 0.62, '#fff3d6'], [0.52, 1.47, 0.5, '#9fe0ff']].forEach(function (q, j) {
        b.cyl(q[0], q[2], seg, { y: q[1] + q[2] / 2, c: q[3], r: 0.06 }); b.lathe([[q[0] + 0.02, -0.02], [q[0] + 0.05, 0.05], [q[0], 0.1], [q[0] - 0.1, 0.1]], seg, { y: q[1] + q[2] - 0.07, c: '#ffffff' });
        var m = Math.round(q[0] * 11), i; for (i = 0; i < m; i++) { var a = i / m * 6.283, d = 0.1 + 0.12 * ((i * 3) % 4) / 3; b.ball(0.075, d, 0.05, { x: Math.sin(a) * (q[0] + 0.015), y: q[1] + q[2] - 0.06 - d * 0.5, z: Math.cos(a) * (q[0] + 0.015), ry: a, seg: 6, rows: 4, c: '#ffffff' }); if (i % 2) b.ball(0.085, 0.085, 0.085, { x: Math.sin(a) * (q[0] - 0.14), y: q[1] + q[2] + 0.06, z: Math.cos(a) * (q[0] - 0.14), seg: 7, rows: 5, c: [RED, GOLD, '#b28dff'][j] }); }
      });
      [[0, 0], [0.24, 0.1], [-0.24, 0.1]].forEach(function (q, i) { b.cyl(0.05, 0.4, 7, { x: q[0], y: 2.15, z: q[1], c: [BLUE, GOLD, '#ff5d8f'][i] }); var s = C(); s.lathe([[0.001, 0], [0.07, 0.07], [0.05, 0.16], [0, 0.26]], 7, { c: '#ffb21f' }); mv(s, q[0], 2.36, q[1], function (g, t, hit) { g.scale.set(1, 1 + 0.15 * Math.sin(t * 13 + i * 2) + hit, 1); g.rotation.z = Math.sin(t * 5 + i) * 0.12; }, 'basic'); });
    },
    light: function (b, gl, mv) {
      var seg = n(10, 20); for (var i = 0; i < 7; i++) { var a = i / 7 * 6.283; b.ball(0.42, 0.28, 0.36, { x: Math.sin(a) * 0.95, y: 0.12, z: Math.cos(a) * 0.95, ry: a, seg: 6, rows: 4, c: i % 2 ? '#aab4c8' : '#c9d1e0' }); }
      b.lathe([[0.86, 0, 0.9], [0.78, 0.7], [0.78, 0.7, 1, RED], [0.7, 1.4, 1, RED], [0.7, 1.4, 1, '#ffffff'], [0.62, 2.1, 1, '#ffffff'], [0.62, 2.1, 1, RED], [0.55, 2.8, 1, RED], [0.76, 2.86, 1, '#4b5675'], [0.76, 2.96, 1, '#4b5675'], [0.36, 2.98, 1, '#4b5675']], seg, { c: '#ffffff' });
      b.cyl(0.05, 0.75, 6, { x: 0.34, y: 3.3, z: 0.2, c: '#4b5675' }).cyl(0.05, 0.75, 6, { x: -0.34, y: 3.3, z: 0.2, c: '#4b5675' }).cyl(0.05, 0.75, 6, { y: 3.3, z: -0.38, c: '#4b5675' }).lathe([[0.55, 3.66, 0.9], [0.1, 4.05, 1.05], [0, 4.08]], seg, { c: RED }).ball(0.09, 0.09, 0.09, { y: 4.14, seg: 7, rows: 5, c: GOLD });
      for (i = 0; i < 9; i++) { a = i / 9 * 6.283; b.cyl(0.022, 0.26, 4, { x: Math.sin(a) * 0.72, y: 3.08, z: Math.cos(a) * 0.72, c: '#ffffff', r: 0 }); } b.box(0.4, 0.62, 0.08, { y: 0.36, z: 0.83, rx: -0.1, c: BLUE, r: 0.03 }); gl.ball(0.26, 0.3, 0.26, { y: 3.32, seg: 10, rows: 7, c: '#fff0a0' });
      var s = C(); [1, -1].forEach(function (e) { s.face([[0.2, -0.05, 0], [2.7, -0.55, e * 0.5], [2.7, 0.35, e * 0.5]], '#fff6c2').face([[2.7, 0.35, e * 0.5], [2.7, -0.55, e * 0.5], [0.2, -0.05, 0]], '#fff6c2'); }); mv(s, 0, 3.32, 0, function (g, t, hit) { g.rotation.y = t * 0.9 - hit * 6; g.material.opacity = 0.35 + 0.4 * hit; }, 'own');
    },
    pumpkin: function (b, gl, mv) {
      var s = C(), i; s.ball(0.98, 0.78, 0.98, { y: 0.74, seg: n(20, 40), rows: n(7, 12), c: '#ff8a1f', df: function (x, y, z) { var a = Math.atan2(x, z), e = Math.sqrt(1 - y * y); return 1 + 0.07 * Math.abs(Math.cos(a * 5)) * e - 0.16 * Math.pow(Math.abs(y), 6); }, kf: function (x, y, z) { return 0.82 + 0.22 * Math.abs(Math.cos(Math.atan2(x, z) * 5)); } });
      s.tube([[0, 1.32, 0, 0.13], [0.05, 1.55, 0.03, 0.09], [0.2, 1.72, 0.06, 0.08]], 7, { c: '#5a8a3a' }).tube([[0.1, 1.45, 0.05, 0.03], [0.5, 1.55, 0.3, 0.025], [0.85, 1.2, 0.5, 0.02], [1.02, 0.7, 0.62, 0.02]], 5, { c: '#4cb04c' });
      mv(s, 0, 0, 0, function (g, t, hit) { g.rotation.z = 0.14 * hit * Math.sin(t * 11); });
      [[1.1, 0.55, 0.3], [-0.95, 0.75, 2], [0.75, 0.95, 1]].forEach(function (q) { b.ball(0.32, 0.05, 0.27, { x: q[0], y: 0.09, z: q[1], ry: q[2], rz: 0.15, seg: 7, rows: 4, c: '#4cb04c' }); }); b.ball(0.26, 0.2, 0.26, { x: -1.15, y: 0.18, z: 0.35, seg: n(10, 20), rows: 6, c: '#ffb13b', df: function (x, y, z) { return 1 + 0.07 * Math.abs(Math.cos(Math.atan2(x, z) * 4)); } }).cyl(0.035, 0.14, 5, { x: -1.15, y: 0.42, z: 0.35, c: '#5a8a3a' });
    },
    balloon: function (b, gl, mv) {
      b.box(0.3, 0.3, 0.3, { x: 0.9, y: 0.12, z: 0.2, c: DARK, r: 0.04 }); var s = C(), cols = [RED, GOLD, '#2ec46b', BLUE, '#b28dff', '#ff9f1c'];
      s.ball(1.45, 1.6, 1.45, { y: 3.7, seg: n(12, 24), rows: n(8, 14), df: function (x, y) { return y < -0.2 ? 1 - 0.32 * (-y - 0.2) : 1; }, cf: function (x, y, z) { return cols[Math.floor((Math.atan2(x, z) / 6.2832 + 1) * 12 + 0.001) % 6]; }, c: RED, kf: function (x, y) { return 0.9 + 0.12 * y; } });
      s.lathe([[0.36, 2.2, 0.8], [0.44, 2.36]], n(10, 16), { c: CREAM }); [[0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]].forEach(function (q) { s.tube([[q[0], 1.42, q[1], 0.018], [q[0] * 1.2, 2.3, q[1] * 1.2, 0.018]], 4, { c: '#5a4630' }); });
      s.box(0.74, 0.5, 0.74, { y: 1.15, c: '#d9a05a', r: 0.05, kb: 0.8 }).box(0.84, 0.1, 0.84, { y: 1.42, c: DARK, r: 0.03 }); [-0.12, 0.08].forEach(function (y) { s.box(0.77, 0.04, 0.77, { y: 1.15 + y, c: '#b87f3c', r: 0.01 }); }); s.tube([[0.35, 0.95, 0.2, 0.02], [0.7, 0.45, 0.2, 0.02], [0.9, 0.2, 0.2, 0.02]], 4, { c: CREAM });
      mv(s, 0, 0, 0, function (g, t, hit) { g.position.y = 0.12 + Math.sin(t * 0.8) * 0.12 + 0.9 * hit; g.rotation.set(Math.sin(t * 0.6) * 0.03, Math.sin(t * 0.2) * 0.4, Math.sin(t * 0.7) * 0.04); });
    },
    engine: function (b, gl, mv) {
      b.box(2.2, 0.55, 0.95, { y: 0.55, c: RED, r: 0.08 }).box(0.8, 0.62, 0.9, { x: 0.62, y: 1.08, c: RED, r: 0.08 }).box(2.26, 0.09, 0.99, { y: 0.52, c: '#ffffff', r: 0.02 }).box(0.6, 0.34, 0.94, { x: 0.64, y: 1.12, c: '#a9e4ff', r: 0.04 }).box(0.06, 0.34, 0.74, { x: 1.02, y: 1.12, c: '#a9e4ff', r: 0.02 }); [-0.62, 0.62].forEach(function (x) { [-0.46, 0.46].forEach(function (z) { wheel(b, x, 0.27, z, 0.27); }); });
      b.box(0.16, 0.2, 1.0, { x: 1.12, y: 0.36, c: '#e0e6f0', r: 0.04 }); [-0.28, 0.28].forEach(function (z) { b.box(1.5, 0.05, 0.06, { x: -0.42, y: 1.24, z: z * 0.6, rz: -0.12, c: '#ffffff', r: 0.01 }); }); for (var i = 0; i < 6; i++) b.box(0.05, 0.05, 0.36, { x: -1.02 + i * 0.24, y: 1.31 - i * 0.029, c: '#ffffff', r: 0.01 }); b.cyl(0.2, 0.12, 10, { x: -0.55, y: 0.72, z: 0.49, rx: PI / 2, c: GOLD });
      gl.ball(0.08, 0.08, 0.06, { x: 1.12, y: 0.62, z: 0.3, seg: 7, rows: 5, c: '#fff6c2' }).ball(0.08, 0.08, 0.06, { x: 1.12, y: 0.62, z: -0.3, seg: 7, rows: 5, c: '#fff6c2' });
      [-0.2, 0.2].forEach(function (z, i) { var s = C(); s.lathe([[0.12, 0], [0.11, 0.12, 1.1], [0, 0.18, 1.2]], 9, { c: i ? '#ff3b30' : '#2f7bff' }); mv(s, 0.62, 1.4, z, function (g, t, hit) { var on = hit > 0.02 && Math.sin(t * 16 + i * PI) > 0; g.scale.setScalar(on ? 1.5 : 1); }, 'basic'); });
    },
    owl: function (b, gl, mv) {
      b.box(0.95, 0.24, 0.85, { y: 0.12, c: '#aab4c8', r: 0.05 }).box(0.75, 0.42, 0.66, { y: 0.44, c: STONE, r: 0.05 }).ball(0.4, 0.52, 0.36, { y: 1.1, seg: n(9, 14), rows: n(7, 11), c: '#b9a58a', cf: function (x, y, z) { return z > 0.45 && y < 0.35 ? '#e8dcc4' : '#b9a58a'; } });
      [-1, 1].forEach(function (e) { b.ball(0.12, 0.38, 0.24, { x: e * 0.37, y: 1.05, z: -0.02, rz: e * 0.12, seg: 8, rows: 6, c: '#94806a' }).ball(0.09, 0.05, 0.12, { x: e * 0.14, y: 0.67, z: 0.27, seg: 6, rows: 4, c: '#ffb21f' }); });
      b.put({ y: 0.92, z: 0.44, rx: 0.9 }, function () { b.box(0.52, 0.03, 0.36, { c: BLUE, r: 0 }).box(0.46, 0.05, 0.32, { y: 0.03, c: '#ffffff', r: 0.01 }); });
      var s = C(); s.ball(0.38, 0.32, 0.32, { seg: n(9, 14), rows: n(7, 10), c: '#b9a58a' }); [-1, 1].forEach(function (e) { s.lathe([[0.1, 0], [0, 0.22]], 6, { x: e * 0.23, y: 0.2, rz: e * -0.35, c: '#94806a' }).ball(0.15, 0.15, 0.05, { x: e * 0.15, y: 0.03, z: 0.27, ry: e * 0.25, seg: 10, rows: 7, c: '#fff3d6' }).ball(0.075, 0.08, 0.04, { x: e * 0.15, y: 0.03, z: 0.31, seg: 8, rows: 6, c: INK }).ball(0.025, 0.025, 0.02, { x: e * 0.15 + 0.03, y: 0.07, z: 0.345, seg: 5, rows: 4, c: '#ffffff' }); }); s.lathe([[0.05, 0], [0, 0.14]], 6, { y: -0.03, z: 0.33, rx: 2.4, c: '#ffb21f' });
      s.box(0.62, 0.035, 0.62, { y: 0.36, ry: 0.78, c: INK, r: 0.01 }).cyl(0.22, 0.12, 9, { y: 0.3, c: INK }).tube([[0, 0.38, 0, 0.014], [0.3, 0.37, 0.18, 0.014], [0.33, 0.2, 0.2, 0.03]], 4, { c: GOLD });
      mv(s, 0, 1.72, 0.02, function (g, t, hit) { g.rotation.y = Math.sin(t * 0.5) * 0.5 * (Math.sin(t * 0.21) > 0 ? 1 : 0.2) + hit * 6.28; });
    },
    band: function (b, gl, mv) {
      var i, a, R = 1.55, m = 8; function at(j, r) { a = (j + 0.5) / m * 6.283; return [Math.sin(a) * r, Math.cos(a) * r]; }
      b.lathe([[1.85, 0, 0.8], [1.85, 0.3], [1.75, 0.34, 1.05], [0, 0.34]], m, { a0: 6.283 / 16, a1: 6.283 * 17 / 16, c: STONE }).lathe([[1.72, 0.34], [1.72, 0.4, 1.02], [0, 0.4]], m, { a0: 6.283 / 16, a1: 6.283 * 17 / 16, c: WOOD }).box(0.9, 0.16, 0.4, { y: 0.08, z: 1.85, c: STONE, r: 0.03 });
      for (i = 0; i < m; i++) { var p = at(i, R), q = at(i + 1, R); b.cyl(0.07, 1.75, 7, { x: p[0], y: 1.25, z: p[1], c: '#ffffff' }); if (i !== m - 1) { var L = Math.hypot(q[0] - p[0], q[1] - p[1]), ry = Math.atan2(-(q[1] - p[1]), q[0] - p[0]); [0.95, 0.62].forEach(function (y) { b.box(L, 0.06, 0.06, { x: (p[0] + q[0]) / 2, y: y, z: (p[1] + q[1]) / 2, ry: ry, c: '#ffffff', r: 0.01 }); }); } }
      b.lathe([[1.95, 2.06, 0.85], [1.95, 2.18], [1.6, 2.18]], m, { a0: 6.283 / 16, a1: 6.283 * 17 / 16, c: GOLD });
      for (i = 0; i < m; i++) { p = at(i, 1.95); q = at(i + 1, 1.95); b.face([[p[0], 2.17, p[1]], [q[0], 2.17, q[1]], [0, 3.15, 0]], i % 2 ? '#7d5fd6' : CREAM, [0.92, 0.92, 1.1]); }
      b.ball(0.15, 0.17, 0.15, { y: 3.24, seg: 9, rows: 6, c: GOLD });
      b.tube([[0.45, 0.4, 0.2, 0.025], [0.45, 1.25, 0.2, 0.02]], 5, { c: '#4b5675' }).box(0.4, 0.28, 0.03, { x: 0.45, y: 1.3, z: 0.18, rx: -0.4, c: '#ffffff', r: 0.01 }).lathe([[0.05, 0.4], [0.2, 0.46], [0.13, 0.75], [0.17, 1.0], [0, 1.03]], 10, { x: -0.45, z: 0.05, c: '#c9742a', rf: function (an) { return 0.6 + 0.4 * Math.abs(Math.sin(an)); } }).box(0.06, 0.62, 0.05, { x: -0.45, y: 1.28, z: 0.05, c: DARK, r: 0.01 });
      [['#ff5d8f', -0.5, 0], ['#3f8cff', 0.1, 1.6], ['#ffd23f', 0.65, 3]].forEach(function (q, i) { var s = C(); note(s, 0, 0, 0, q[0], 1.25); mv(s, q[1], 3.5, 0.6, function (g, t, hit) { var k = (t * 0.22 + i / 3) % 1; g.position.set(q[1] + Math.sin(t + q[2]) * 0.18, 3.35 + k * 1.1, 0.6); g.scale.setScalar(Math.sin(k * PI) * (0.55 + 0.9 * hit)); g.rotation.z = Math.sin(t * 2 + i) * 0.3; }, 'basic'); });
    }
  };
  function rowing(mv) {
    var s = C(), H = hull(s, 2.3, 0.95, 0.42, '#2ec46b', CREAM); deck(s, 2.3, H, 0.16, WOOD, 0.9); [-0.45, 0.4].forEach(function (x) { s.box(0.26, 0.06, 0.82, { x: x, y: 0.36, c: WOOD, r: 0.02 }); });
    mv(s, 0, 0, 0, function (g, t, hit) { bob(g, t, hit); });
    [-1, 1].forEach(function (e) { var o = C(); o.tube([[0, 0, 0, 0.03], [0, -0.16, e * 1.05, 0.03]], 5, { c: DARK }).box(0.17, 0.03, 0.42, { y: -0.2, z: e * 1.2, rx: e * 0.16, c: WOOD, r: 0.01 }); mv(o, 0, 0.5, e * 0.36, function (g, t, hit) { g.rotation.y = e * (0.5 + 0.7 * hit * Math.sin(t * 7)); g.rotation.x = 0.12 * hit * Math.cos(t * 7) * e; g.position.y = 0.46 + Math.sin(t * 1.5) * 0.035; }); });
    function bob(g, t, hit) { g.position.y = -0.04 + Math.sin(t * 1.5) * 0.035; g.rotation.set(Math.sin(t * 1.1) * 0.05 + 0.22 * hit * Math.sin(t * 9), 0, Math.sin(t * 1.5 + 1) * 0.02); }
  }

  function made(fn, arg) {
    var b = C(), gl = C(), g = new THREE.Group(), mvs = [];
    fn(b, gl, function (s, x, y, z, how, kind) { var m = kind === 'own' ? new THREE.Mesh(s.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.35, depthWrite: false })) : s.mesh({ kind: kind }); m.position.set(x, y, z); g.add(m); mvs.push([m, how]); }, arg);
    if (b.i.length) g.add(b.mesh()); if (gl.i.length) g.add(gl.mesh({ kind: 'basic' }));
    return { g: g, move: function (t, hit) { for (var j = 0; j < mvs.length; j++) mvs[j][1](mvs[j][0], t, hit || 0); } };
  }

  // the boat: pointed at both ends (it leaves the way it came), a deck for goods on either side of the little cabin
  function riverBoat() {
    return made(function (b, gl, mv) {
      var L = 4.7, H = hull(b, L, 1.75, 0.62, RED, '#ffffff'); deck(b, L, H, 0.42, WOOD);
      b.box(1.2, 0.95, 1.05, { y: 0.92, c: '#ffffff', r: 0.05 }).box(1.5, 0.12, 1.35, { y: 1.45, c: BLUE, r: 0.04 }).box(1.5, 0.05, 1.4, { y: 1.38, c: '#ffffff', r: 0.01 }); M.pane(b, gl, 0.42, 0.36, { x: -0.26, y: 1.02, z: 0.53, c: BLUE }); M.pane(b, gl, 0.42, 0.36, { x: 0.3, y: 1.02, z: 0.53, c: BLUE });
      b.lathe([[0.17, 1.5], [0.17, 1.95], [0.2, 1.95, 1, INK], [0.2, 2.08, 1, INK], [0.12, 2.08, 0.6, INK]], n(8, 14), { x: 0.3, z: -0.15, c: GOLD });
      [-1.2, 0, 1.2].forEach(function (x) { b.lathe([[0.1, -0.05], [0.17, -0.05], [0.17, 0.05], [0.1, 0.05]], n(8, 14), { x: x, y: 0.34, z: 0.9, rx: PI / 2, c: '#ffffff' }); });
      b.cyl(0.03, 1.0, 5, { x: -2.05, y: 1.35, r: 0, c: '#ffffff' });
      for (var i = 0; i < 4; i++) (function (i) { var s = C(); s.face([[0, -0.17, 0], [0.16, -0.17, 0], [0.16, 0.17, 0], [0, 0.17, 0]], i % 2 ? '#ffffff' : GOLD).face([[0, 0.17, 0], [0.16, 0.17, 0], [0.16, -0.17, 0], [0, -0.17, 0]], i % 2 ? '#ffffff' : GOLD, 0.85); mv(s, -2.02 + i * 0.16, 1.66, 0, function (g, t) { var z = function (j) { return Math.sin(t * 5 - j) * 0.02 * j; }; g.position.z = z(i); g.rotation.y = -Math.atan2(z(i + 1) - z(i), 0.16); }, 'basic'); })(i);
      [0, 1, 2].forEach(function (i) { var s = C(); s.ball(0.15, 0.14, 0.15, { seg: 8, rows: 6, c: '#ffffff' }); mv(s, 0.3, 2.1, -0.15, function (g, t, hit) { var k = (t * (0.3 + 0.5 * hit) + i / 3) % 1; g.position.set(0.3 + k * 0.35, 2.05 + k * 1.1, -0.15); g.scale.setScalar((0.5 + k) * (1 - k * k) * (0.6 + 0.6 * hit)); }); });
    });
  }
  // the landing: a short stage of planks from the bank out over the water
  function jetty() {
    var b = C(), i; for (i = 0; i < 5; i++) b.box(2.0, 0.09, 0.27, { y: 0.1, z: -0.6 + i * 0.3, c: WOOD, k: 0.92 + 0.05 * (i % 3), r: 0.02 }); [-0.94, 0.94].forEach(function (x) { b.box(0.12, 0.12, 1.5, { x: x, y: 0.05, c: DARK, r: 0.02 }).cyl(0.11, 0.8, 8, { x: x, y: 0.3, z: 0.62, c: DARK }).cyl(0.13, 0.07, 8, { x: x, y: 0.72, z: 0.62, c: GOLD }); });
    var g = new THREE.Group(); g.add(b.mesh()); return g;
  }
  function present() {
    return made(function (b, gl, mv) {
      var s = C(); s.box(0.8, 0.62, 0.8, { y: 0.31, c: '#b28dff', r: 0.04 }).box(0.88, 0.16, 0.88, { y: 0.66, c: '#9b7bff', r: 0.03 }).box(0.17, 0.78, 0.91, { y: 0.38, c: GOLD, r: 0.02 }).box(0.91, 0.78, 0.17, { y: 0.38, c: GOLD, r: 0.02 }); [-1, 1].forEach(function (e) { s.tube([[0, 0.76, 0, 0.05], [e * 0.24, 1.0, 0, 0.07], [e * 0.34, 0.84, 0, 0.06], [e * 0.04, 0.76, 0, 0.05]], 6, { c: GOLD }); });
      mv(s, 0, 0, 0, function (g, t) { var k = Math.abs(Math.sin(t * 3)); g.position.y = 0.16 * k; g.scale.set(1 + 0.05 * (1 - k), 1 - 0.07 * (1 - k), 1 + 0.05 * (1 - k)); g.rotation.y = 0.3; });
    });
  }
  // a chest of coins, for the loads after the last present
  function chest() {
    return made(function (b, gl, mv) {
      var s = C(); s.box(0.95, 0.5, 0.7, { y: 0.25, c: WOOD, r: 0.04 }).box(0.16, 0.54, 0.74, { x: -0.33, y: 0.26, c: GOLD, r: 0.02 }).box(0.16, 0.54, 0.74, { x: 0.33, y: 0.26, c: GOLD, r: 0.02 }).box(0.2, 0.22, 0.08, { y: 0.36, z: 0.36, c: GOLD, r: 0.02 });
      s.ball(0.4, 0.2, 0.27, { y: 0.5, seg: 10, rows: 6, c: GOLD }); [[-0.22, 0.62, 0.1], [0.05, 0.69, 0.05], [0.24, 0.61, -0.04], [-0.05, 0.63, 0.2], [0.18, 0.62, 0.18]].forEach(function (p, i) { s.cyl(0.11, 0.04, 10, { x: p[0], y: p[1], z: p[2], rx: 0.5 + i, rz: 0.3 * i, r: 0.01, c: '#ffe066' }); });
      s.box(0.99, 0.1, 0.5, { y: 0.78, z: -0.42, rx: -1.1, c: DARK, r: 0.03 });
      mv(s, 0, 0, 0, function (g, t) { var k = Math.abs(Math.sin(t * 3)); g.position.y = 0.16 * k; g.scale.set(1 + 0.05 * (1 - k), 1 - 0.07 * (1 - k), 1 + 0.05 * (1 - k)); g.rotation.y = 0.3; });
    });
  }
  // the mast at the landing with a flag from each shop that has had a load, `up` of them; rounds: a golden ring on the mast for each time all were up
  function mast(up, rounds) {
    return made(function (b, gl, mv) {
      b.cyl(0.26, 0.16, 10, { y: 0.08, c: DARK, r: 0.03 }).cyl(0.065, 4.3, 8, { y: 2.2, r: 0, c: '#ffffff' }).ball(0.15, 0.15, 0.15, { y: 4.42, seg: 10, rows: 7, c: GOLD }).box(1.3, 0.07, 0.07, { y: 3.95, c: WOOD, r: 0.02 });
      for (var r = 0; r < Math.min(5, rounds); r++) b.cyl(0.12, 0.09, 10, { y: 0.32 + r * 0.17, r: 0.01, c: GOLD });
      for (var i = 0; i < up; i++) (function (i) {
        var side = i % 2 ? 1 : -1, c = HW.DATA.BOAT.more.flags[i], s = C(), y = 3.62 - (i >> 1) * 0.62;   // left and right of the mast, from the top down
        for (var k = 0; k < 2; k++) { var P = [[0, -0.29, 0], [side * 0.95, 0, 0], [0, 0.29, 0]]; if ((side < 0) === !k) P.reverse(); s.face(P, c, k ? 0.86 : 1); }
        mv(s, side * 0.07, y, 0, function (g, t) { g.rotation.y = side * (0.16 + 0.2 * Math.sin(t * 2.6 - i * 0.7)); }, 'basic');
      })(i);
    });
  }
  M.gift = function (id) { return made(DRAW[id]); }; M.riverBoat = riverBoat; M.jetty = jetty; M.present = present; M.chest = chest; M.mast = mast;
})();
