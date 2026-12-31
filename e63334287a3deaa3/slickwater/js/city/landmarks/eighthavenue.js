/*
 * Eighth Avenue between 43rd and 50th Street, what a New Yorker knows there by sight, made after openly licensed photographs (credits/timessquare.md) and the City's outlines and heights
 * (tools/landmarks/sect.py):
 *   the office tower of 1989 that fills the avenue from 49th to 50th: four corner houses of granite, a round front between each two, brown brick in stripes, a pale crown, a roof of green copper with a
 *     pyramid of glass on it (ours: Whole Wide World)
 *   the old bar on the corner of 44th with its red neon, the former bank of 43rd where a theatre plays, the firehouse of 48th, the last three little houses by 45th: a yellow one, a red one, a cream one.
 * Guesses: the height of single floors, the way into the tower behind its tall openings, everything on the sides nobody photographed.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, H = L.ts, PI = Math.PI, i, j;
  function P0(n, wall, o) { S(n, Object.assign({ kind: 0, tex: 'stone', wall: wall, jw: 1.5, jh: 0.75 }, o)); }
  function W(n, o) { S(n, Object.assign({ kind: 1, tex: 'brick', jw: 0, jh: 0, n: 1, dep: 0.2, px: 1, py: 1, fr: 0.06, bl: 0.4, e: 0.3, mu: '#5d625f', f0: 0.14 }, o)); }
  P0('w8Gran', '#84746a'); P0('w8GranP', '#84746a', { jw: 0, jh: 0 }); P0('w8Pale', '#a3968b', { jw: 2.2, jh: 1.1 }); P0('w8PaleP', '#a3968b', { jw: 0, jh: 0 }); P0('w8Dark', '#5f5048', { jw: 1.5, jh: 0.75 }); P0('w8DarkP', '#5f5048', { jw: 0, jh: 0 });
  S('w8Louv', { kind: 2, bay: 6, fh: 0.42, h: 0.2, w: 1, mw: 0.05, tex: 'stucco', wall: '#2c2a29', sp: '#161616', mu: '#2c2a29', rough: 0.6 });
  W('w8Bow', { tex: 'stone', jw: 1.5, jh: 0.75, bay: 3.1, fh: 4.3, w: 1.75, h: 1.9, sill: 1.3, wall: '#84746a', mu: '#4d4a47' });
  W('w8Tan', { bay: 3, fh: 3.98, w: 1.55, h: 1.75, sill: 1.1, wall: '#a98a72', mu: '#6e6a66', bl: 0.3 }); W('w8Red', { bay: 2.35, fh: 3.98, w: 1.55, h: 1.75, sill: 1.1, span: 1, wall: '#a98a72', sp: '#6d3b33', mu: '#6e6a66', bl: 0.3 }); P0('w8Pil', '#b7a28d', { tex: 'stucco', jw: 0, jh: 0 });
  W('w8Crown', { tex: 'stone', jw: 1.5, jh: 0.8, bay: 3, fh: 3.7, w: 1.4, h: 1.7, sill: 1, wall: '#c3bdb2', mu: '#6e6a66' }); P0('w8CrownP', '#c3bdb2', { jw: 0, jh: 0 });
  P0('w8Copp', '#6f9d8c', { tex: 'stucco', jw: 1.1, jh: 0, rough: 0.6 }); P0('w8CoppD', '#33514a', { tex: 'stucco', jw: 0, jh: 0, rough: 0.6 }); W('w8Lant', { tex: 'stucco', bay: 1.6, fh: 1.9, w: 1.48, h: 1.78, sill: 0.06, wall: '#b9cfc8', mu: '#a9c2ba', gl: '#d8efe9', f0: 0.4, bl: 0, e: 0, lit: 3, dep: 0.03 });
  W('w8Teal', { tex: 'stucco', bay: 1.5, fh: 2.4, w: 1.42, h: 2.32, sill: 0.04, wall: '#47595a', mu: '#3f5051', gl: '#8fc4bf', f0: 0.3, bl: 0, e: 0, lit: 1.4, dep: 0.03 });

  // an outline with its corners cut off
  function oct(x, z, a, b, c) { return [x - a, z + b - c, x - a + c, z + b, x + a - c, z + b, x + a, z + b - c, x + a, z - b + c, x + a - c, z - b, x - a + c, z - b, x - a, z - b + c]; }
  function rect(a, b, c, d) { return [a, b, a, d, c, d, c, b]; }
  // from one outline up to another of as many corners: the slopes of a roof
  function slope(k, A, y0, B, y1, s, o) { for (var i = 0, n = A.length / 2; i < n; i++) { var j = (i + 1) % n; k.quad([A[2 * i], y0, A[2 * i + 1]], [A[2 * j], y0, A[2 * j + 1]], [B[2 * j], y1, B[2 * j + 1]], [B[2 * i], y1, B[2 * i + 1]], s, o || { plain: true }); } }

  // ------------------------------------------------------------------ the tower between 49th and 50th
  var CX = -336.1, CZ = -364.4;
  // stripes on one side: [half the width, how far out], blank brick with single windows at the ends, between them n fields with dark red panels, pale ribs beside every field
  function stripes(k, yaw, half, d, y0, y1, n, end) {
    k.at(CX, CZ, yaw); var w = (2 * (half - end) + 1.5) / n - 1.5; for (var i = 0; i < n; i++) { var u = -half + end + i * (w + 1.5); k.wall(u + w, d + 0.12, u, d + 0.12, y0, y1, 'w8Red', { t: 0.3 }); [-0.45, w + 0.45].forEach(function (q) { k.box(u + q, d + 0.15, 0.6, 0.5, y0, y1 + 0.5, 'w8Pil', { plain: true, top: 'w8Pil' }); }); } k.at();
  }
  // a corner house: arches, tall glass, two rows of little windows, a cornice; sides: [yaw, middle, distance, width, bays]
  function corner(k, a, b, c, d, sides) {
    sides.forEach(function (s) {
      var w = s[3], n = s[4], e = 0.9, bw = (w - 2 * e) / n, A = [], B = [], C = [], i; k.at(s[1][0], s[1][1], s[0]);
      for (i = 0; i < n; i++) { var u = e + bw * (i + 0.5); A.push(k.arch(u, 0, bw - 1.7, 3.3, 8, 0.95)); B.push([u - bw / 2 + 0.75, 0.5, u + bw / 2 - 0.75, 0.5, u + bw / 2 - 0.75, 5.2, u - bw / 2 + 0.75, 5.2]); [-1, 1].forEach(function (q) { [[0.35, 1.0], [1.35, 1.75]].forEach(function (r) { var m = u + q * bw * 0.22; C.push([m - 0.72, r[0], m + 0.72, r[0], m + 0.72, r[0] + r[1], m - 0.72, r[0] + r[1]]); }); }); }
      k.face(-w / 2, 0, w / 2, 0, 0, [0, 0, w, 0, w, 5.6, 0, 5.6], A, 'w8Gran', { deep: 0.7, rim: false }); k.box(0, 0.05, w, 0.3, 5.6, 6.0, 'w8DarkP', { plain: true, under: true });
      k.face(-w / 2, 0, w / 2, 0, 6.0, [0, 0, w, 0, w, 5.7, 0, 5.7], B, 'w8Pale', { deep: 0.55, fill: 'w8Teal', rim: false }); k.box(0, 0.08, w, 0.36, 11.7, 12.0, 'w8DarkP', { plain: true, under: true });
      k.face(-w / 2, 0, w / 2, 0, 12.0, [0, 0, w, 0, w, 3.6, 0, 3.6], C, 'w8Pale', { deep: 0.35, fill: 'thWin', rim: false }); k.box(0, 0.03, w, 0.1, 13.38, 13.62, 'w8DarkP', { plain: true, under: true });
      for (i = 0; i < Math.floor(w / 0.75); i++) k.box(-w / 2 + 0.4 + i * 0.75, 0.32, 0.36, 0.4, 15.7, 16.0, 'w8PaleP', { plain: true, under: true });
      for (i = 0; i <= n; i++) k.lathe(-w / 2 + e + bw * i, 0.18, [[0, 3.4], [0.22, 3.55], [0.22, 3.95], [0, 4.1]], 7, 'tsWarm');
      if (s[5]) for (i = 0; i < n; i++) k.quad([-w / 2 + e + bw * i, 0.1, -0.7], [-w / 2 + e + bw * (i + 1), 0.1, -0.7], [-w / 2 + e + bw * (i + 1), 4.6, -0.7], [-w / 2 + e + bw * i, 4.6, -0.7], 'w8Pub'); k.at();
    });
    k.cornice(rect(a, b, c, d), 15.6, [[0, 0], [0.12, 0.1], [0.2, 0.4], [0.75, 0.55], [0.85, 0.95], [0, 1.15]], 'w8PaleP'); k.cap(rect(a, b, c, d), 16.6, 'tsRoof');
  }
  // the round front in the middle of a side: radius, how far its middle lies from the tower's, half its angle
  function bow(k, yaw, d, r, a, y1, words) {
    k.at(CX, CZ, yaw); var o = { a0: -a, a1: a, win: 2 * a * r }, c = d - r, n = 22;
    k.lathe(0, c, [[r, 9.4], [r, 12.2]], n, 'w8Dark', { a0: -a, a1: a }); k.lathe(0, c, [[r, 12.2], [r, y1 - 1]], n, 'w8Bow', o); k.lathe(0, c, [[r, y1 - 1], [r + 0.15, y1 - 0.9], [r + 0.5, y1 - 0.4], [r + 0.5, y1], [r - 6, y1]], n, 'w8GranP', { a0: -a, a1: a }); [12.1, 16.2, 20.6].forEach(function (y) { if (y < y1 - 2) k.lathe(0, c, [[r, y], [r + 0.1, y], [r + 0.1, y + 0.35], [r, y + 0.35]], n, 'w8DarkP', { a0: -a, a1: a }); });
    // three tall openings with a wall of glass far behind, piers between them
    k.lathe(0, c, [[r - 3.4, 0], [r - 3.4, 9.6]], n, 'w8Teal', o); k.lathe(0, c, [[r - 3.6, 9.4], [r, 9.4]], n, 'w8DarkP', { a0: -a, a1: a });
    var g = 4.3 / r, m = 1.45 / r, cuts = [[-a, -1.5 * g - m], [-0.5 * g - m, -0.5 * g], [0.5 * g, 0.5 * g + m], [1.5 * g + m, a]]; cuts.forEach(function (q) { if (q[1] <= q[0]) return; k.lathe(0, c, [[r, 0], [r, 9.4]], 6, 'w8Gran', { a0: q[0], a1: q[1] }); q.forEach(function (t, e) { var A = [Math.sin(t) * r, Math.cos(t) * r + c], B = [Math.sin(t) * (r - 3.4), Math.cos(t) * (r - 3.4) + c]; if (e) k.quad([A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], 9.4, B[1]], [A[0], 9.4, A[1]], 'w8DarkP', { plain: true }); else k.quad([B[0], 0, B[1]], [A[0], 0, A[1]], [A[0], 9.4, A[1]], [B[0], 9.4, B[1]], 'w8DarkP', { plain: true }); }); });
    [-0.5 * g - m / 2, 0.5 * g + m / 2].forEach(function (t) { k.box(Math.sin(t) * (r + 0.35), Math.cos(t) * (r + 0.35) + c, 0.7, 0.6, 4.6, 6.6, 'tsWarm', { plain: true, under: true }); [4.5, 5.2, 5.9, 6.6].forEach(function (y) { k.box(Math.sin(t) * (r + 0.36), Math.cos(t) * (r + 0.36) + c, 0.8, 0.7, y, y + 0.12, 'tsDark', { plain: true, under: true }); }); });
    if (words) for (var i = 0; i < words.length; i++) if (words[i] !== ' ') { var t = (i - (words.length - 1) / 2) * 1.02 / r, y = yaw + t; k.at(CX + Math.sin(yaw) * c + Math.sin(y) * (r + 0.06), CZ + Math.cos(yaw) * c + Math.cos(y) * (r + 0.06), y); k.letters(words[i], 0, 10.4, 0.05, 0.9, 'w8PaleP', { r: 0.8 }); }
    k.at();
  }
  L.add('worldwide', { x: -335.2, z: -364.3, near: 360, high: 230, cut: [[-335.2, -364.3, 3]],
    shell: function (k) {
      H.solid(k, [-380.2, -394.4, -292, -334], 23); H.solid(k, [-361.4, -390.5, -310.7, -338.6], 226);
      var a, body = oct(CX, CZ, 25.3, 26, 3.2), wide = function (x, z, y0, y1) { var P = rect(CX - x, CZ - z, CX + x, CZ + z); k.prism(P, y0, y1, 'w8Tan', { top: 'tsRoof' }); k.prism(L.grow(P, 0.06), y1 - 3.2, y1 + 0.9, 'w8Crown', { top: 'w8CrownP', fl: 1 }); };
      // the shaft and its two shoulders, one step above the other
      k.prism(body, 0, 159.3, 'w8Tan', { top: 'tsRoof' }); wide(39.2, 19.4, 16, 53.4); wide(36.8, 15.6, 53.4, 64.6); wide(35.3, 12.5, 64.6, 73);
      [[0, 25.3, 25.8, 5], [PI, 25.3, 26.1, 5]].forEach(function (s) { stripes(k, s[0], s[1], 26, 24, 151, s[3], 6.2); }); [PI / 2, -PI / 2].forEach(function (y) { stripes(k, y, 26, 25.3, 77, 151, 5, 6.4); stripes(k, y, 19.4, 39.2, 26, 48.5, 3, 5.2); });
      // the corners go in twice, the pale crown with its steps
      a = oct(CX, CZ, 25.3, 26, 9.2); k.prism(a, 159.3, 181.6, 'w8Tan', { top: 'tsRoof' }); k.flood = ['#ffe9c4', 0.55, 0.35, 150, 240]; k.prism(L.grow(a, 0.05), 181.6, 185.8, 'w8Crown', { top: 'w8CrownP', fl: 1 }); [[0, 25.3, 26], [PI, 25.3, 26], [PI / 2, 26, 25.3], [-PI / 2, 26, 25.3]].forEach(function (s) { k.at(CX, CZ, s[0]); var w = (2 * (s[1] - 11) + 1.5) / 3 - 1.5; for (i = 0; i < 3; i++) { var u = -s[1] + 11 + i * (w + 1.5); k.wall(u + w, s[2] + 0.12, u, s[2] + 0.12, 163, 178.5, 'w8Red', { t: 0.3 }); } for (i = 0; i < 9; i++) k.box(-14 + i * 3.5, s[2], 1.5, 0.6, 180, 186.6 + (i % 2) * 0.7, 'w8CrownP', { plain: true, top: 'w8CrownP' }); k.at(); });
      [[body, 155.5, 160.4]].forEach(function (q) { k.prism(L.grow(q[0], 0.05), q[1], q[2], 'w8Crown', { top: 'w8CrownP', fl: 1 }); });
      k.prism(oct(CX, CZ, 21.2, 21.4, 5.6), 185, 192.2, 'w8Crown', { top: 'w8CrownP' }); k.prism(oct(CX, CZ, 18.8, 19, 4.6), 192.2, 199, 'w8Crown', { top: 'w8CrownP' });
      // the copper roof: a dark rail of ribs at its foot, round windows, a lantern, a pyramid of glass
      k.prism(oct(CX, CZ, 18, 17.4, 4.4), 199, 201.6, 'w8CoppD', { plain: true, top: 'w8CoppD' }); slope(k, oct(CX, CZ, 17.3, 16.6, 4), 201.4, oct(CX, CZ, 7.9, 7.6, 1.9), 219.4, 'w8Copp'); k.prism(oct(CX, CZ, 7.6, 7.3, 1.8), 219.4, 224, 'w8Lant', { top: 'w8CoppD' }); [219.3, 223.9].forEach(function (y) { k.prism(oct(CX, CZ, 8.2, 7.9, 2), y, y + 0.35, 'w8Copp', { plain: true, top: 'w8Copp' }); }); slope(k, rect(CX - 7.3, CZ - 7, CX + 7.3, CZ + 7), 224.2, rect(CX - 0.1, CZ - 0.1, CX + 0.1, CZ + 0.1), 237, 'w8Lant', {});
      [0, PI, PI / 2, -PI / 2].forEach(function (y, q) { k.at(CX, CZ, y); var f = q < 2 ? 16.6 : 17.3, g = q < 2 ? 7.6 : 7.9; [[205, [-9, -3, 3, 9]], [213.6, [-4.2, 0, 4.2]]].forEach(function (r) { var d = f + (g - f) * (r[0] - 201.4) / 18; r[1].forEach(function (u) { k.tube([[u, r[0], d - 1.6], [u, r[0], d + 0.55]], 0.95, 10, 'w8Copp'); var R = []; for (var i = 0; i < 10; i++) R.push([u + Math.cos(PI * i / 5) * 0.95, r[0] + Math.sin(PI * i / 5) * 0.95, d + 0.56]); k.poly(R, 'w8CoppD'); }); }); for (i = 0; i < 18; i++) k.box(-13 + i * 1.53, f + 0.75, 0.3, 0.3, 198.8, 201.9, 'w8CoppD', { plain: true }); }); k.at(); k.flood = null;
      // the bodies of the corner houses and of the round fronts, for when the granite before them is not there
      [[-322.6, -353.2, -292, -334], [-322.4, -394.5, -292, -375.9], [-380.2, -353.2, -349.6, -334], [-380.2, -394.5, -349.7, -375.9]].forEach(function (c) { k.prism(rect(c[0] + 0.9, c[1] + 0.9, c[2] - 0.9, c[3] - 0.9), 0, 16.3, 'w8GranP', { plain: true, top: 'tsRoof' }); });
      [[-310.8, -349.6, -294.8, -337.4, 21.8], [-310.8, -390.4, -294.8, -379.6, 20.6], [-376.4, -349.6, -361.4, -337.4, 20.4]].forEach(function (q) { k.prism(rect(q[0], q[1], q[2], q[3]), 16.6, q[4], 'w8Louv', { top: 'tsRoof' }); });
    },
    detail: function (k) {
      // the granite: four corner houses, black boxes of louvres on three of them, the round fronts
      var E = PI / 2;
      corner(k, -322.6, -353.2, -291.5, -334, [[E, [-291.5, -343.6], 0, 19.2, 3], [0, [-307.05, -334], 0, 31.1, 5]]); corner(k, -322.4, -394.5, -291.5, -375.9, [[E, [-291.5, -385.2], 0, 18.6, 3], [PI, [-306.95, -394.5], 0, 30.9, 5]]);
      corner(k, -380.2, -353.2, -349.6, -334, [[-E, [-380.2, -343.6], 0, 19.2, 3, 1], [0, [-364.9, -334], 0, 30.6, 5]]); corner(k, -380.2, -394.5, -349.7, -375.9, [[-E, [-380.2, -385.2], 0, 18.6, 3, 1], [PI, [-364.95, -394.5], 0, 30.5, 5]]);
      bow(k, E, 44.1, 31, 0.66, 25.6, 'WHOLE WIDE WORLD'); bow(k, -E, 44.1, 31, 0.66, 25.6); bow(k, 0, 31, 50, 0.45, 25.2); bow(k, PI, 30.4, 50, 0.45, 25.2);
    } });

  // ------------------------------------------------------------------ the small ones
  W('w8Lime', { tex: 'stone', jw: 1.4, jh: 0.65, bay: 5, fh: 3.95, w: 3.7, h: 2.15, sill: 0.95, n: 3, mw: 0.22, py: 2, wall: '#8f887b', mu: '#54524d' }); P0('w8LimeP', '#8f887b', { jw: 0, jh: 0 }); P0('w8Black', '#191a1c', { tex: 'stucco', jw: 0, jh: 0, rough: 0.35 }); P0('w8Frame', '#7a1c1e', { tex: 'stucco', jw: 0, jh: 0, rough: 0.5 });
  P0('w8Bank', '#a08a6e', { jw: 1.7, jh: 0.8 }); P0('w8BankP', '#a08a6e', { jw: 0, jh: 0 }); P0('w8Carve', '#c0b396', { tex: 'stucco', jw: 0, jh: 0 }); W('w8Deep', { tex: 'stucco', bay: 1.3, fh: 1.9, w: 1.2, h: 1.8, sill: 0.05, wall: '#3a302b', mu: '#3a302b', bl: 0.1, e: 0, dep: 0.05 });
  P0('w8Brown', '#5a463d', { tex: 'brick', jw: 0, jh: 0 }); P0('w8Door', '#8c2222', { tex: 'stucco', jw: 0, jh: 1.1, rough: 0.5 }); P0('w8White', '#d6d3cb', { tex: 'stucco', jw: 0, jh: 0 }); P0('w8Trim', '#bf9b48', { tex: 'stucco', jw: 0, jh: 0 });
  P0('w8Yel', '#b5975a', { tex: 'stucco', jw: 0, jh: 0 }); P0('w8RedB', '#74463c', { tex: 'brick', jw: 0, jh: 0 }); P0('w8Cream', '#c5bba4', { tex: 'brickbuff', jw: 0, jh: 0 }); P0('w8Awn', '#1d3b2a', { tex: 'stucco', jw: 0, jh: 0, rough: 0.9 }); P0('w8Side', '#a39c90', { tex: 'stucco', jw: 0, jh: 0 }); P0('w8Iron', '#1f2223', { tex: 'stucco', jw: 0, jh: 0 });
  S('w8NeonR', { kind: 4, tex: 'stucco', wall: '#ff3a20', sp: '#c8301e', glow: 1.8, grit: 0, rough: 0.3 }); S('w8NeonG', { kind: 4, tex: 'stucco', wall: '#34e08a', sp: '#2c9a62', glow: 1.5, grit: 0, rough: 0.3 });
  // a frame of a front: b(middle, how far out, width, depth, from, to, style)
  function B(k) { return function (u, d, w, dd, y0, y1, s) { k.box(u, d, w, dd, y0, y1, s, { plain: true, under: true }); }; }
  function box(k, a, y0, y1, s, o) { k.prism(rect(a[0], a[1], a[2], a[3]), y0, y1, s, Object.assign({ top: 'tsRoof' }, o)); }

  // the corner of 44th: five floors of grey stone, wide windows in threes; the bar at the corner in black with its name in red neon
  L.add('barAt44', { local: true, x: -309, z: 45, near: 200, high: 22, cut: [[-309, 45.3, 3]],
    shell: function (k) {
      var A = [-322, 33.4, -292, 63.6], b = B(k); H.solid(k, A, 21); box(k, A, 5, 20.8, 'w8Lime'); k.prism(rect(-321.5, 33.8, -292.5, 63.1), 0, 5, 'w8Black', { plain: true, top: 'tsRoof' }); k.cornice(rect(A[0], A[1], A[2], A[3]), 20.2, [[0, 0], [0.18, 0.1], [0.3, 0.6], [0, 0.9]], 'w8LimeP'); k.cornice(rect(A[0], A[1], A[2], A[3]), 5, [[0, 0], [0.2, 0.1], [0.2, 0.4], [0, 0.5]], 'w8LimeP');
     
      // the bar: on the avenue and round the corner; u runs uptown on the avenue, east on the street
      [[PI / 2, -292, 55, 17, 1], [0, -298, 63.6, 12, 0]].forEach(function (f) {
        k.at(f[1], f[2], f[0]); var w = f[3], n = f[4] ? 4 : 3, i, bw = w / n; b(0, 0.1, w, 0.3, 3.35, 5.05, 'w8Black'); b(0, 0.22, w, 0.16, 3.28, 3.36, 'w8NeonR'); for (i = 0; i <= n; i++) b(-w / 2 + i * bw, 0.1, 0.45, 0.35, 0, 3.4, 'w8Black');
        for (i = 0; i < n; i++) { var u = -w / 2 + (i + 0.5) * bw, door = i === (f[4] ? 1 : 2); if (door) { b(u, 0.02, 1.2, 0.1, 0.05, 2.5, 'w8Frame'); k.quad([u - 0.4, 0.9, 0.09], [u + 0.4, 0.9, 0.09], [u + 0.4, 2.2, 0.09], [u - 0.4, 2.2, 0.09], 'thWin'); } else { b(u, 0.02, bw - 0.7, 0.1, 0.05, 0.95, 'w8Black'); b(u, 0.04, bw - 0.6, 0.12, 0.95, 3.1, 'w8Frame'); k.wall(u + bw / 2 - 0.45, 0.12, u - bw / 2 + 0.45, 0.12, 1.08, 2.98, 'w8Pub', { fl: 1 }); } k.lathe(u - bw / 2 + 0.02, 0.36, [[0, 2.3], [0.13, 2.4], [0.13, 2.75], [0, 2.9]], 6, 'tsWarm'); }
        if (f[4]) { k.letters('LEFTYS', -3.6, 3.75, 0.3, 1.0, 'w8NeonR', { r: 0.7 }); k.letters('BAR', 2.0, 3.75, 0.3, 1.0, 'w8NeonR', { r: 0.9 }); k.letters('RESTAURANT', 5.9, 3.55, 0.3, 0.36, 'w8NeonG', { r: 0.6 }); } else k.letters('LEFTYS BAR', 0, 3.75, 0.3, 0.95, 'w8NeonR', { r: 0.7 });
      });
      // on edge over the corner: BAR in red to one side, GRILL in green to the other
      k.at(-292, 62.2, PI / 2); b(0, 1.7, 0.4, 1.5, 5.6, 9.6, 'w8Black'); [6, 9.2].forEach(function (y) { b(0, 0.5, 0.1, 1, y, y + 0.1, 'w8Iron'); }); [[1, 'BAR', 1.0, 1.24, 'w8NeonR'], [-1, 'GRILL', 0.6, 0.75, 'w8NeonG']].forEach(function (s) { k.at(-290.3, 62.2 - s[0] * 0.21, s[0] > 0 ? PI : 0); s[1].split('').forEach(function (c, i) { k.letters(c, 0, 9.35 - (i + 1) * s[3] + 0.1, 0.03, s[2], s[4], { r: 0.8 }); }); }); k.at();
    } });
  W('w8Pub', { tex: 'stucco', bay: 1.3, fh: 1.9, w: 1.22, h: 1.82, sill: 0.04, wall: '#7a1c1e', mu: '#7a1c1e', bl: 0, e: 0, lit: 2.5, dep: 0.04, py: 1 });

  // the former bank on the corner of 43rd (1927), a theatre since 1999: tan stone, deep tall windows, a carved panel over each, shops under it
  // (a plain house stands there in midwest-public.js, '681 8': this one takes its place as soon as that line is gone)
  var FREE = !(RP.Villages && RP.Villages.WPUBLIC || []).some(function (c) { return c[0] === '681 8'; }); if (FREE) L.add('bankAt43', { local: true, x: -307, z: 132, near: 200, high: 24, cut: [[-307, 132, 2.5]],
    shell: function (k) {
      var A = [-321.9, 124.8, -291.6, 143.5], P = rect(A[0], A[1], A[2], A[3]), b = B(k); H.solid(k, A, 23); k.prism(rect(-321.9, 125.6, -292.4, 142.7), 0, 22.6, 'w8Bank', { plain: true, top: 'tsRoof' }); k.prism(P, 5.0, 6.2, 'w8BankP', { plain: true, top: 'w8BankP' });
      [[PI / 2, -291.6, 134.15, 18.7, [[3.9, 2.5], [9.35, 3.6], [14.8, 2.5]]], [0, -306.75, 143.5, 30.3, [[4, 2.3], [8.7, 2.3], [13.4, 2.3], [18.1, 2.3], [22.8, 2.3], [27, 1.6]]]].forEach(function (f, q) {
        k.at(f[1], f[2], f[0]); var w = f[3], T = f[4].map(function (h) { return [h[0] - h[1] / 2, 0.9, h[0] + h[1] / 2, 0.9, h[0] + h[1] / 2, 11.4, h[0] - h[1] / 2, 11.4]; });
        k.face(-w / 2, 0, w / 2, 0, 6.2, [0, 0, w, 0, w, 16.4, 0, 16.4], T, 'w8Bank', { deep: 0.75, fill: 'w8Deep', rim: false });
        f[4].forEach(function (h, i) { var u = h[0] - w / 2; b(u, 0.05, h[1] + 0.5, 0.2, 17.75, 19.0, 'w8Carve'); [-1, 0, 1].forEach(function (t) { k.lathe(u + t * h[1] * 0.3, 0.12, [[0, 17.95], [0.3, 18.1], [0.36, 18.4], [0.2, 18.7], [0, 18.8]], 7, 'w8BankP'); }); b(u, -0.45, h[1], 0.3, 12, 12.5, 'w8BankP'); });
        [-1, 1].forEach(function (s) { b(s * (w / 2 - 1.2), 0.05, 2, 0.2, 18.6, 20.3, 'w8Carve'); });
      }); k.at();
      k.cornice(P, 21.0, [[0, 0], [0.15, 0.1], [0.25, 0.5], [0.95, 0.8], [1.05, 1.3], [0, 1.6]], 'w8BankP'); k.cap(P, 22.5, 'tsRoof'); box(k, [-318, 127.5, -302, 140.5], 22.5, 25.4, 'w8Bank', { plain: true });
    } });

  // the firehouse of 48th (1974): brown brick, a white band along the corner, a small red door and a wide one, the upper floor standing back at an angle
  // (its walls: timessquare-avenues.js, w48sm245)
  H.firehouse = function (k) {
      var b = B(k), i;
      k.at(-261.1, -226.35, -PI / 2);   // (u runs downtown)
      b(-5.1, 0.02, 8, 0.12, 4.35, 5.1, 'w8White'); b(0, 0.05, 18.3, 0.2, 5.4, 5.62, 'w8Iron');
      b(-1.6, 0.0, 3.1, 0.1, 0.05, 2.9, 'w8Door'); b(-7.6, 0, 1.7, 0.1, 0.9, 2.7, 'w8Iron'); k.quad([-8.35, 1, 0.07], [-6.85, 1, 0.07], [-6.85, 2.6, 0.07], [-8.35, 2.6, 0.07], 'thWin'); b(-4.6, 0, 1.1, 0.1, 0.05, 2.4, 'w8Door'); b(4.6, 0.02, 7.2, 0.14, 3.95, 4.15, 'w8Iron'); b(4.6, 0, 6.8, 0.1, 0.05, 3.95, 'w8Door');
      [0.8, 1.7, 2.6].forEach(function (y) { b(4.6, 0.06, 6.6, 0.05, y, y + 0.05, 'w8Frame'); }); b(4.6, 0.07, 3, 0.06, 1.1, 2.9, 'w8White'); k.lathe(1, 0.4, [[0, 4.4], [0.16, 4.5], [0.16, 4.75], [0, 4.85]], 7, 'w8NeonR');
      ['ENGINE 848', 'LADDER 480', 'NO PARKING'].forEach(function (t, i) { k.letters(t, -6.2 + (i === 0 ? -0.15 : i === 1 ? -0.3 : 0.1), 3.85 - i * 0.44, 0.08, 0.3, 'w8White', { r: 0.7 }); }); [[3.2, 5.8]].forEach(function (q) { b((q[0] + 7.6) / 2, -0.1, 5.2, 0.12, 6.4, 7.5, 'w8Iron'); for (i = 0; i < 4; i++) k.quad([1 + i * 1.7 + 0.95, 6.5, 0.02], [1 + i * 1.7 + 2.4, 6.5, 0.02], [1 + i * 1.7 + 2.4, 7.4, 0.02], [1 + i * 1.7 + 0.95, 7.4, 0.02], 'thWin'); });
      b(-8.2, 1.2, 0.1, 2.4, 5.9, 6.0, 'w8Iron'); k.tube([[0, 6.4, 0.1], [0, 9.6, 2.6]], 0.05, 5, 'w8Iron'); k.at();
  };

  // three little houses that nobody has bought out yet, north of the corner of 45th
  L.add('three45', { local: true, x: -250, z: -36, near: 200, high: 15, cut: [[-255, -41, 1.5], [-250, -37, 1.5], [-247, -30, 1.5]],
    shell: function (k) {
      var b = B(k), D = [[-44.4, -38.4, 13.4, 'w8Yel'], [-38.4, -33, 13.6, 'w8RedB'], [-33, -26.9, 13.6, 'w8Cream']]; H.solid(k, [-261.7, -44.4, -241, -26.9], 13.6);
      D.forEach(function (d, q) {
        var w = d[1] - d[0], m = (d[0] + d[1]) / 2, y, i, fr = q === 0 ? 'w8Trim' : q === 1 ? 'w8Cream' : 'w8White'; box(k, [-261.4, d[0], -241, d[1]], 0, d[2], q === 1 ? 'w8RedB' : 'w8Side', { plain: true }); k.at(-261.7, m, -PI / 2); k.wall(w / 2, 0, -w / 2, 0, 3.7, d[2], d[3], { plain: true });
        for (i = 0; i < 3; i++) { y = 4.7 + i * 2.95; (q === 0 ? [-1.45, 1.45] : [-w * 0.3, 0, w * 0.3]).forEach(function (u) {
          var ww = q === 0 ? 1.7 : 0.95, h = q === 0 ? 1.3 : 1.75; if (q === 0) { var O = k.arch(0, 0, ww, h, 8), pts = [], rim = []; for (var t = 0; t < O.length; t += 2) { pts.push([u + O[t], y + O[t + 1], 0.06]); rim.push([u + O[t] * 1.22, y - 0.15 + O[t + 1] * 1.09, 0.04]); } k.poly(rim, fr); k.poly(pts, 'thWin'); b(u, 0.07, 0.12, 0.05, y, y + 2.1, fr); }
          else { b(u, 0.03, ww + 0.3, 0.12, y - 0.18, y, fr); b(u, 0.05, ww + 0.36, 0.16, y + h, y + h + 0.26, fr); k.quad([u - ww / 2, y, 0.05], [u + ww / 2, y, 0.05], [u + ww / 2, y + h, 0.05], [u - ww / 2, y + h, 0.05], 'thWin'); b(u, 0.08, ww, 0.05, y + h / 2, y + h / 2 + 0.06, fr); if (q === 2) { k.quad([u - 0.6, y + h - 0.75, 0.75], [u + 0.6, y + h - 0.75, 0.75], [u + 0.6, y + h + 0.15, 0.12], [u - 0.6, y + h + 0.15, 0.12], 'w8Awn', { plain: true }); [-1, 1].forEach(function (s) { var T = [[u + s * 0.6, y + h - 0.75, 0.12], [u + s * 0.6, y + h - 0.75, 0.75], [u + s * 0.6, y + h + 0.15, 0.12]]; k.poly(T, 'w8Awn'); k.poly(T.slice().reverse(), 'w8Awn'); }); } }
        }); if (q === 0) b(0, 0.08, w, 0.2, y - 0.55, y - 0.35, fr); }
        k.cornice([-w / 2, -1, w / 2, -1, w / 2, 0, -w / 2, 0], d[2] - 0.7, [[0, 0], [0.12, 0.05], [0.2, 0.35], [0.6, 0.5], [0.65, 0.85], [0, 1]], q === 0 ? 'w8Trim' : q === 1 ? 'w8RedB' : 'w8Cream'); for (i = 0; i < 7; i++) b(-w / 2 + 0.4 + i * (w - 0.8) / 6, 0.3, 0.18, 0.4, d[2] - 0.85, d[2] - 0.25, q === 0 ? 'w8Trim' : q === 1 ? 'w8RedB' : 'w8Cream');
        if (q === 1) { for (i = 0; i < 3; i++) { y = 4.35 + i * 2.95; b(0, 0.55, 3.6, 1, y, y + 0.06, 'w8Iron'); [0.5, 0.95].forEach(function (h) { b(0, 1.03, 3.6, 0.05, y + h, y + h + 0.05, 'w8Iron'); }); for (var t2 = 0; t2 < 9; t2++) b(-1.75 + t2 * 0.44, 1.03, 0.03, 0.03, y, y + 0.98, 'w8Iron'); if (i < 2) k.tube([[i ? 1.4 : -1.4, y + 0.05, 0.7], [i ? -1.4 : 1.4, y + 2.95, 0.7]], 0.09, 4, 'w8Iron'); } }
        // street floors: a pub under two arches of gold, a deli with a red awning, a pizza counter
        if (q === 0) { b(0, 0.05, w, 0.2, 0, 3.75, 'w8Black'); [-1.4, 1.4].forEach(function (u) { var O = k.arch(0, 0, 2.2, 1.5, 9), p = [], r = []; for (var t = 0; t < O.length; t += 2) { p.push([u + O[t], 0.4 + O[t + 1], 0.2]); r.push([u + O[t] * 1.12, 0.3 + O[t + 1] * 1.05, 0.17]); } k.poly(r, 'w8Trim'); k.poly(p, 'thWin'); }); b(0, 0.2, w, 0.12, 3.15, 3.75, 'w8Black'); k.letters('THE SHY PIPER', 0, 3.27, 0.28, 0.36, 'tsWarm', { r: 0.7 }); k.box(-w / 2 + 0.35, 1, 0.2, 1.3, 5, 8.8, 'w8Black', { plain: true, under: true }); [1, -1].forEach(function (s) { k.at(-262.7, d[0] + 0.35 - s * -0.11, s > 0 ? 0 : PI); 'PUB'.split('').forEach(function (c, n) { k.letters(c, 0, 7.6 - n * 1.15, 0.03, 0.9, 'tsWarm', { r: 0.7 }); }); }); }
        k.at();
      });
      k.at(-261.7, -35.7, -PI / 2); k.quad([-2.6, 2.7, 1.5], [2.6, 2.7, 1.5], [2.6, 3.6, 0.2], [-2.6, 3.6, 0.2], 'w8Door', { plain: true }); b(0, 1.5, 5.2, 0.04, 2.45, 2.7, 'w8Door'); k.at();
    } });

  // what is lit in their windows: screens.js wants to know all of it at the start, so it can't be part of a local one
  L.add('eighthWindows', { x: -276, z: 50, near: 130, high: 13, cut: [],
    shell: function (k) {
      H.shops(k, [-322, 63.6, -304, 63.6], 4.8, ['lobby', 'fizz', 'tardy'], { open: true, b: 6 }); H.shops(k, [-261.7, -38.4, -261.7, -33], 3.6, ['news'], { open: true, b: 5.4 }); H.shops(k, [-261.7, -33, -261.7, -26.9], 3.6, ['slurp'], { open: true, b: 6.1 });
      H.shops(k, [-291.6, 143.5, -291.6, 124.8], 4.9, ['slurp', 'news', 'fizz', 'tap'], { open: true, b: 4.7 }); H.shops(k, [-321.9, 143.5, -291.6, 143.5], 4.9, ['lobby', 'tap', 'slurp', 'news', 'fizz'], { open: true, b: 6 });
      // the theatre's long banners
      if (FREE) [[139.6, 1.5], [134.15, 2.4], [128.7, 1.5]].forEach(function (b, i) { H.scr([-291.6, b[0] + b[1] / 2, -291.6, b[0] - b[1] / 2], 8.2, 14.2, { kind: 'poster', ads: [['duchess', 'baritone', 'duchess'][i]], off: 0.12, rim: 0.05, k: 0.8 }); });
    } });

  // ------------------------------------------------------------------ Eighth Avenue, 45th to 46th Street: a whole block of old houses came down here and a tower is to stand here one day. Until then: a fence of
  // painted plywood full of posters, gates of wire, huts on top of each other, a digger, heaps of earth. The three small houses at the south stayed
  S('w8Ply', { kind: 0, tex: 'stucco', wall: '#2c4a3a', jw: 1.22, jh: 0, rough: 0.85, grit: 0.6 }); S('w8PlyB', { kind: 0, tex: 'stucco', wall: '#8a7a5c', rough: 0.9 }); S('w8Dig', { kind: 0, tex: 'stucco', wall: '#c98d1e', rough: 0.55 }); S('w8Rub', { kind: 0, tex: 'stucco', wall: '#1c1c1d', rough: 0.9 }); S('w8Hut', { kind: 0, tex: 'stucco', wall: '#8d9296', jw: 0.3, jh: 0, rough: 0.6 }); S('w8Hut2', { kind: 0, tex: 'stucco', wall: '#33567a', jw: 0.3, jh: 0, rough: 0.6 }); S('w8Earth', { kind: 0, tex: 'stucco', wall: '#6b5844', rough: 1, grit: 1 }); S('w8Net', { kind: 0, tex: 'stucco', wall: '#9aa0a2', rough: 0.5, metal: 0.4 });
  // the fence, from corner to corner; g: a gate of wire instead of boards
  var FENCE = [[-200.4, -76, -223, -76], [-223, -76, -230.5, -76, 1], [-230.5, -76, -261.4, -76], [-261.4, -76, -261.4, -44.8], [-261.4, -26.6, -261.4, -17.2], [-261.4, -17.2, -221, -17.2], [-221, -17.2, -213.5, -17.2, 1], [-213.5, -17.2, -191.4, -17.2]];
  L.add('lot46', { local: true, x: -230, z: -50, near: 170, high: 9, cut: [],
    shell: function (k) {
      FENCE.forEach(function (f, n) {
        var dx = f[2] - f[0], dz = f[3] - f[1], l = Math.hypot(dx, dz), a = Math.atan2(-dz, dx), x = (f[0] + f[2]) / 2, z = (f[1] + f[3]) / 2, i, q, m; k.solid(x, z, l / 2, 0.1, 0, 2.5, a); k.at(x, z, a);
        if (f[4]) { [-l / 2, 0, l / 2].forEach(function (u) { k.box(u, 0, 0.09, 0.09, 0, 2.5, 'w8Net', { plain: true }); }); [0.2, 1.3, 2.4].forEach(function (y) { k.box(0, 0, l, 0.05, y, y + 0.05, 'w8Net', { plain: true, under: true }); }); for (i = 1; i < l / 0.25; i++) k.box(-l / 2 + i * 0.25, 0, 0.015, 0.015, 0.2, 2.4, 'w8Net', { plain: true }); }
        else { k.box(0, 0, l, 0.08, 0.02, 2.44, 'w8Ply', { plain: true, top: 'w8PlyB' }); k.box(0, 0.02, l, 0.16, 2.44, 2.53, 'w8PlyB', { plain: true, under: true }); }
        k.at(); if (f[4]) return;
        // posters in rows, as the men with the glue pot leave them: the same one four times, then the next
        m = Math.floor((l - 2) / 1.3); for (i = 0; i < m; i++) { if (i % 9 > 6) continue; q = 1.4 + i * 1.3; var ux = dx / l, uz = dz / l, P = [f[0] + ux * q, f[1] + uz * q, f[0] + ux * (q + 1.16), f[1] + uz * (q + 1.16)]; H.scr(P, 0.5, 2.24, { kind: 'poster', ads: [['moose', 'chowder', 'knock', 'gold', 'automat'][(Math.floor(i / 9) + n) % 5]], off: 0.06, rim: 0, k: 0.55 }); }
      });
      // huts on top of each other, a stair up
      [[-212, -40, 0, 'w8Hut'], [-212, -40, 2.7, 'w8Hut2'], [-212, -36.6, 0, 'w8Hut2']].forEach(function (c) { k.box(c[0], c[1], 9, 2.8, c[2] + 0.12, c[2] + 2.7, c[3], { plain: true, under: true }); [-2.6, 0, 2.6].forEach(function (u) { k.box(c[0] + u, c[1] - 1.42, 1.2, 0.05, c[2] + 1.1, c[2] + 2, 'tsDark', { plain: true }); }); }); k.solid(-212, -38.4, 4.5, 3.2, 0, 5.4, 0);
      // the digger, its arm up
      k.at(-238, -60, 0.5); [-1.1, 1.1].forEach(function (z) { k.box(0, z, 4, 0.6, 0.1, 0.95, 'w8Rub', { plain: true }); }); k.box(-0.3, 0, 3.2, 2.5, 1.1, 2.1, 'w8Dig', { plain: true, under: true }); k.box(-1.6, 0, 0.9, 2.3, 2.1, 2.5, 'w8Dig', { plain: true }); k.box(0.6, -0.75, 1.5, 1, 2.1, 3.3, 'tsDark', { plain: true, top: 'w8Dig' }); k.tube([[1.1, 1.9, 0.3], [3.4, 5, 0.3], [6, 4.6, 0.3]], 0.24, 6, 'w8Dig'); k.tube([[5.7, 5, 0.3], [6.5, 2, 0.3]], 0.17, 6, 'w8Dig'); k.box(6.4, 0.3, 0.9, 1.1, 1.1, 2, 'w8Rub', { plain: true, under: true }); k.solid(-0.2, 0, 2.1, 1.4, 0, 3.2, 0); k.at();
      // heaps, pipes, blocks of concrete
      [[-248, -66, 5, 2.4], [-243, -70, 3.6, 1.6], [-224, -58, 4, 1.7], [-222, -30, 3.4, 1.4]].forEach(function (h, n) { k.lathe(h[0], h[1], [[h[2], 0.02], [h[2] * 0.72, h[3] * 0.4], [h[2] * 0.36, h[3] * 0.85], [0, h[3]]], 9, 'w8Earth', { a0: n, a1: n + 2 * PI }); k.solid(h[0], h[1], h[2] * 0.6, h[2] * 0.6, 0, h[3] * 0.6, 0.4); }); for (var i = 0; i < 5; i++) k.box(-230 + i * 1.7, -24, 1.5, 0.8, 0.05, 0.85, 'tsConcP', { plain: true }); k.solid(-226.6, -24, 4.2, 0.4, 0, 0.85, 0);
    }
  });
  H.late([L.by.lot46]);
  L.ts.halve(['worldwide'], 2);
})();
