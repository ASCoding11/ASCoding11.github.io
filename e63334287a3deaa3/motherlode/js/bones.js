/*
 * Idle Mine Tycoon's old bones: the six creatures of the dig (dig.js), drawn in code like the rest of the game (art.js).
 *   MLBones.draw(c, k, have, o)   creature k in a box 300 wide and 160 high, its feet on y 160, looking right. have: how many of its
 *                                 bones are up, in the order they are found; the others show as a faint outline. Or what each of the
 *                                 seven is made of: 0 not up, 1 bone, 2 gold, 3 crystal (SKIN; one more than its round, D.DIG.rounds).
 *                                 o: { t: seconds, move: 0..1 (how lively it is: it breathes and looks about), hide: a bone to leave out }
 *   MLBones.part(c, k, i, size, r)  bone i alone, centred on (0, 0), fitted into size x size; r: its round, 0 when left out
 *   MLBones.chip(c, i, s, r)      one broken piece of a bone, as it lies in the rock
 * Each creature is a list of layers from back to front: [which bone it belongs to, how it is drawn, how it moves].
 */
(function () {
  'use strict';
  var A = window.MLArt, INK = A.INK, B = {}, W = 300, H = 160;
  var st = null;   // what a bone is painted with right now
  var REAL = { fill: '#fff4d9', dark: '#dcc090', far: '#cdb48c', ink: INK, lw: 3 }, GOLD = { fill: '#ffcf33', dark: '#e39a12', far: '#cf8d1c', ink: INK, lw: 3, wing: '255,190,40' }, CRYSTAL = { fill: '#aef1ff', dark: '#6fc4ee', far: '#78a9e8', ink: INK, lw: 3, wing: '120,200,255' }, GHOST = { fill: 'rgba(255,255,255,.07)', dark: 'rgba(255,255,255,0)', far: 'rgba(255,255,255,.05)', ink: 'rgba(255,255,255,.34)', lw: 2, ghost: true };
  var SKIN = [GHOST, REAL, GOLD, CRYSTAL], GLINT = ['', '', '#fffbe0', '#ffffff'];

  function paint(c, far, size) { c.lineJoin = c.lineCap = 'round'; c.fillStyle = far ? st.far : st.fill; c.fill(); c.lineWidth = size ? Math.min(st.lw, size * 0.3) : st.lw; c.strokeStyle = st.ink; c.stroke(); }
  function poly(c, p, far) { c.beginPath(); c.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); paint(c, far); }
  // a smooth closed shape through the middles of its corners
  function blob(c, p, far) {
    var n = p.length / 2, i; c.beginPath();
    for (i = 0; i <= n; i++) { var a = i % n, b = (i + 1) % n, mx = (p[a * 2] + p[b * 2]) / 2, my = (p[a * 2 + 1] + p[b * 2 + 1]) / 2; if (!i) c.moveTo(mx, my); else c.quadraticCurveTo(p[a * 2], p[a * 2 + 1], mx, my); }
    c.closePath(); paint(c, far);
  }
  // a long bone with a knuckle at each end
  function bone(c, x1, y1, x2, y2, w, far) {
    var a = Math.atan2(y2 - y1, x2 - x1), l = Math.hypot(x2 - x1, y2 - y1), r = w * 0.72;
    c.save(); c.translate(x1, y1); c.rotate(a);
    c.beginPath(); c.moveTo(0, -w * 0.42); c.lineTo(l, -w * 0.42); c.arc(l + r * 0.1, -r * 0.55, r * 0.72, Math.PI * 0.9, Math.PI * 2.3); c.arc(l + r * 0.1, r * 0.55, r * 0.72, -Math.PI * 0.3, Math.PI * 1.1);
    c.lineTo(0, w * 0.42); c.arc(-r * 0.1, r * 0.55, r * 0.72, -Math.PI * 0.1, Math.PI * 1.3); c.arc(-r * 0.1, -r * 0.55, r * 0.72, Math.PI * 0.7, Math.PI * 2.1); c.closePath(); paint(c, far);
    c.restore();
  }
  // a bend: points of a curve from a to b, pulled toward m
  function at(q, u) { var v = 1 - u; return [v * v * q[0] + 2 * v * u * q[2] + u * u * q[4], v * v * q[1] + 2 * v * u * q[3] + u * u * q[5]]; }
  function turn(q, u) { var a = at(q, Math.max(0, u - 0.02)), b = at(q, Math.min(1, u + 0.02)); return Math.atan2(b[1] - a[1], b[0] - a[0]); }
  // a chain of little backbones along a bend q = [x, y, mx, my, x, y], s0 to s1 big; spike: how far each one sticks up
  function chain(c, q, n, s0, s1, spike) {
    for (var i = 0; i < n; i++) {
      var u = n > 1 ? i / (n - 1) : 0, p = at(q, u), s = s0 + (s1 - s0) * u;
      c.save(); c.translate(p[0], p[1]); c.rotate(turn(q, u));
      if (spike) { c.beginPath(); c.moveTo(-s * 0.3, 0); c.lineTo(-s * 0.1, -s * spike); c.lineTo(s * 0.35, 0); c.closePath(); paint(c, false, s); }
      A.rr(c, -s * 0.52, -s * 0.5, s * 1.04, s, s * 0.36); paint(c, false, s); c.restore();
    }
  }
  // ribs hanging from a bend: n of them, as long as len(u) says, curling to the front
  function ribs(c, q, n, len, curl) {
    for (var i = 0; i < n; i++) {
      var u = (i + 0.5) / n, p = at(q, u), l = len(u), k = curl || 0.5;
      [st.lw * 2 + (st.ghost ? 0 : 2.4), st.ghost ? 0 : 3.6].forEach(function (w, j) {
        if (!w) return; c.beginPath(); c.moveTo(p[0], p[1]); c.bezierCurveTo(p[0] - l * 0.34, p[1] + l * 0.3, p[0] - l * 0.24, p[1] + l * 0.86, p[0] + l * (k - 0.32), p[1] + l);
        c.lineCap = 'round'; c.lineWidth = j ? w : (st.ghost ? 3 : w); c.strokeStyle = j ? st.fill : st.ink; c.stroke();
      });
    }
  }
  function eye(c, x, y, r) { if (st.ghost) return; A.circ(c, x, y, r); c.fillStyle = INK; c.fill(); if (st.glow) { A.circ(c, x + r * 0.1, y, r * 0.45); c.fillStyle = st.glow; c.fill(); } }
  function hole(c, x, y, r) { if (st.ghost) return; A.circ(c, x, y, r); c.fillStyle = 'rgba(42,24,64,.75)'; c.fill(); }
  // a row of teeth along a line
  function teeth(c, x1, y1, x2, y2, n, len) {
    for (var i = 0; i < n; i++) { var u = i / n, v = (i + 1) / n, ax = x1 + (x2 - x1) * u, ay = y1 + (y2 - y1) * u, bx = x1 + (x2 - x1) * v, by = y1 + (y2 - y1) * v; c.beginPath(); c.moveTo(ax, ay); c.lineTo((ax + bx) / 2, (ay + by) / 2 + len); c.lineTo(bx, by); c.closePath(); c.fillStyle = st.ghost ? st.fill : '#fff'; c.fill(); c.lineWidth = Math.min(2, st.lw); c.strokeStyle = st.ink; c.stroke(); }
  }
  // a leg: thigh, shin and a foot with toes
  function leg(c, p, w, far, toes) {
    bone(c, p[2], p[3], p[4], p[5], w * 0.8, far); bone(c, p[0], p[1], p[2], p[3], w, far);
    for (var i = 0; i < (toes || 3); i++) { A.rr(c, p[4] - w * 0.7 + i * w * 0.62, H - w * 0.72, w * 0.78, w * 0.72, w * 0.3); paint(c, far); }
  }
  // a flipper: a stub and a fan of finger bones
  function flipper(c, x, y, a, l, far) {
    c.save(); c.translate(x, y); c.rotate(a);
    for (var i = 0; i < 3; i++) { var b = (i - 1) * 0.27; c.save(); c.rotate(b); for (var j = 0; j < 3; j++) { var s = l * 0.19 * (1 - j * 0.2), d = l * (0.4 + j * 0.23); A.rr(c, d, -s * 0.5, l * 0.24, s, s * 0.45); paint(c, far, s * 1.1); } c.restore(); }
    bone(c, 0, 0, l * 0.36, 0, l * 0.19, far); c.restore();
  }

  var L = [
    // ------------------------------------------------ Triceratops: tail, back legs, ribs, backbone, front legs, frill, skull
    [
      [1, function (c) { leg(c, [100, 70, 96, 106, 106, 146], 13, true); }], [4, function (c) { leg(c, [176, 80, 180, 114, 184, 146], 12, true); }],
      [0, function (c) { chain(c, [76, 62, 40, 66, 8, 104], 9, 13, 5, 1); }, 'tail'],
      [2, function (c) { ribs(c, [92, 58, 130, 46, 172, 62], 8, function (u) { return 44 + 16 * Math.sin(u * Math.PI); }, 0.5); }, 'chest'],
      [3, function (c) { chain(c, [84, 58, 128, 42, 182, 62], 9, 14, 14, 1); }],
      [1, function (c) { blob(c, [70, 56, 92, 44, 108, 62, 98, 80, 78, 78]); leg(c, [86, 72, 74, 108, 84, 146], 15); }], [4, function (c) { leg(c, [164, 80, 156, 114, 162, 146], 14); }],
      [5, function (c) { poly(c, [206, 100, 186, 84, 174, 60, 178, 40, 186, 26, 198, 18, 212, 14, 226, 18, 234, 30, 238, 60]); hole(c, 196, 44, 8); hole(c, 214, 36, 7); }, 'head'],
      [6, function (c) { blob(c, [204, 58, 226, 44, 250, 58, 272, 82, 288, 110, 270, 116, 252, 112, 226, 118, 204, 104]); blob(c, [216, 62, 218, 46, 240, 34, 286, 8, 262, 40, 244, 62]); blob(c, [206, 58, 206, 42, 224, 30, 260, 2, 244, 34, 230, 54]); blob(c, [250, 74, 258, 66, 280, 48, 276, 74, 268, 88]); eye(c, 230, 76, 7); hole(c, 262, 92, 4); blob(c, [214, 112, 240, 114, 268, 116, 280, 118, 262, 130, 232, 130, 212, 124]); }, 'head']
    ],
    // ------------------------------------------------ Stegosaurus: tail spikes, back legs, ribs, front legs, back plates, backbone, skull
    [
      [1, function (c) { leg(c, [112, 66, 112, 104, 120, 146], 13, true); }], [3, function (c) { leg(c, [196, 98, 200, 124, 204, 148], 10, true); }],
      [0, function (c) { [[14, 88, -12, -17], [27, 82, -13, -36], [24, 96, -26, 4]].forEach(function (s) { poly(c, [s[0] - 4, s[1] + 5, s[0] + s[2], s[1] + s[3], s[0] + 7, s[1] - 2]); }); chain(c, [92, 58, 54, 62, 16, 92], 9, 13, 6); }, 'tail'],
      [2, function (c) { ribs(c, [106, 50, 146, 40, 196, 80], 8, function (u) { return 40 + 20 * Math.sin(u * Math.PI * 0.9); }, 0.5); }, 'chest'],
      [4, function (c) { [[62, 52, 15], [84, 36, 19], [110, 22, 24], [138, 17, 27], [166, 27, 24], [190, 46, 18], [208, 66, 13]].forEach(function (p, i) { c.save(); c.translate(p[0], p[1]); c.rotate((i - 3) * 0.17); var s = p[2]; poly(c, [-s * 0.42, s * 0.9, -s * 0.78, s * 0.1, 0, -s, s * 0.78, s * 0.1, s * 0.42, s * 0.9]); if (!st.ghost) { c.beginPath(); c.moveTo(0, -s * 0.55); c.lineTo(0, s * 0.6); c.lineWidth = 2; c.strokeStyle = st.dark; c.stroke(); } c.restore(); }); }, 'plates'],
      [5, function (c) { chain(c, [92, 54, 148, 26, 204, 80], 12, 13, 12); chain(c, [210, 88, 224, 102, 244, 108], 5, 11, 9); }],
      [1, function (c) { blob(c, [84, 50, 104, 40, 122, 56, 112, 76, 92, 74]); leg(c, [100, 66, 90, 104, 98, 146], 15); }], [3, function (c) { leg(c, [186, 96, 178, 124, 184, 148], 11); }],
      [6, function (c) { blob(c, [240, 102, 256, 96, 276, 106, 292, 118, 290, 126, 262, 126, 242, 120]); blob(c, [248, 122, 270, 126, 288, 128, 276, 136, 254, 134]); eye(c, 260, 110, 4.5); hole(c, 281, 116, 2.5); }, 'head']
    ],
    // ------------------------------------------------ Mammoth: back legs, ribs, front legs, backbone, tail, skull, tusks
    [
      [0, function (c) { leg(c, [96, 76, 98, 112, 102, 146], 14, true, 3); }], [2, function (c) { leg(c, [190, 74, 194, 110, 196, 146], 14, true, 3); }],
      [4, function (c) { poly(c, [43, 104, 51, 104, 45, 122]); chain(c, [72, 62, 50, 78, 47, 104], 8, 11, 7, 0.9); }, 'tail'],
      [1, function (c) { ribs(c, [88, 48, 134, 32, 186, 40], 9, function (u) { return 58 + 14 * Math.sin(u * Math.PI); }, 0.46); }, 'chest'],
      [3, function (c) { chain(c, [78, 54, 126, 34, 196, 36], 11, 14, 15, 1.2); }],
      [0, function (c) { blob(c, [68, 54, 90, 42, 108, 60, 98, 84, 76, 82]); leg(c, [84, 74, 78, 112, 82, 146], 17, false, 3); }], [2, function (c) { blob(c, [164, 40, 188, 36, 186, 76, 170, 82]); leg(c, [176, 74, 170, 110, 174, 146], 17, false, 3); }],
      [6, function (c) { tusk(c, [236, 92, 250, 132, 290, 128, 292, 86], 12, true); }, 'head'],
      [5, function (c) { blob(c, [198, 40, 206, 12, 230, 2, 252, 16, 256, 44, 250, 76, 244, 104, 226, 106, 214, 82, 200, 66]); eye(c, 234, 50, 7); hole(c, 246, 66, 5); blob(c, [208, 84, 222, 98, 240, 108, 232, 118, 214, 108, 202, 92]); }, 'head'],
      [6, function (c) { tusk(c, [228, 96, 234, 146, 286, 146, 284, 96], 14); }, 'head']
    ],
    // ------------------------------------------------ Elasmosaurus: tail, back flippers, ribs, front flippers, backbone, neck, skull
    [
      [1, function (c) { flipper(c, 72, 116, 1.0, 46, true); }], [3, function (c) { flipper(c, 148, 116, 0.75, 52, true); }],
      [0, function (c) { chain(c, [54, 100, 28, 104, 6, 126], 8, 11, 4, 0.9); }, 'tail'],
      [2, function (c) { ribs(c, [66, 96, 106, 82, 148, 92], 8, function (u) { return 26 + 14 * Math.sin(u * Math.PI); }, 0.5); }, 'chest'],
      [4, function (c) { chain(c, [60, 98, 106, 78, 158, 92], 10, 12, 13, 1); }],
      [1, function (c) { flipper(c, 66, 112, 2.0, 46); }, 'flap'], [3, function (c) { flipper(c, 142, 114, 1.9, 54); }, 'flap'],
      [5, function (c) { chain(c, [166, 90, 214, 78, 206, 40], 10, 11, 8); chain(c, [204, 33, 206, 10, 236, 16], 7, 8, 7); }, 'neck'],
      [6, function (c) { blob(c, [234, 10, 250, 4, 274, 12, 292, 22, 288, 28, 262, 28, 238, 26]); teeth(c, 256, 27, 288, 27, 5, 7); blob(c, [240, 28, 262, 34, 286, 36, 274, 42, 246, 38]); eye(c, 252, 15, 4.5); }, 'neck']
    ],
    // ------------------------------------------------ T. rex: tail, legs, ribs, backbone, tiny arms, jaw, skull
    [
      [1, function (c) { bone(c, 126, 86, 142, 112, 13, true); bone(c, 142, 112, 126, 138, 10, true); toes(c, 122, true); }],
      [0, function (c) { chain(c, [100, 74, 56, 70, 6, 92], 11, 14, 5, 0.9); }, 'tail'],
      [2, function (c) { ribs(c, [126, 66, 156, 52, 186, 44], 7, function (u) { return 34 + 14 * Math.sin(u * Math.PI); }, 0.42); }, 'chest'],
      [3, function (c) { chain(c, [104, 74, 150, 62, 196, 34], 9, 14, 13, 1); }],
      [1, function (c) { blob(c, [92, 70, 118, 58, 132, 74, 118, 92, 98, 90]); bone(c, 112, 84, 128, 114, 17); bone(c, 128, 114, 104, 138, 12); toes(c, 100); }],
      [4, function (c) { poly(c, [208, 86, 224, 82, 210, 92]); poly(c, [208, 90, 222, 94, 206, 97]); bone(c, 178, 76, 190, 96, 9); bone(c, 190, 97, 206, 89, 8); }, 'arms'],
      [5, function (c) { teeth(c, 224, 66, 276, 74, 7, -9); blob(c, [204, 50, 220, 66, 248, 72, 280, 72, 282, 82, 252, 88, 222, 82, 204, 66]); }, 'jaw'],
      [6, function (c) { teeth(c, 226, 48, 286, 52, 8, 11); blob(c, [196, 26, 212, 8, 240, 4, 270, 16, 292, 30, 294, 50, 262, 52, 226, 52, 206, 54, 196, 42]); eye(c, 226, 24, 7); hole(c, 252, 30, 7); hole(c, 280, 32, 3.5); }, 'head']
    ],
    // ------------------------------------------------ Dragon: tail, back legs, ribs, front legs, backbone, wings, skull
    [
      [5, function (c) { wing(c, 150, 62, -0.42, 0.86, true); }, 'wing'],
      [1, function (c) { leg(c, [96, 92, 98, 118, 104, 148], 11, true); }], [3, function (c) { leg(c, [166, 88, 172, 118, 176, 148], 10, true); }],
      [0, function (c) { poly(c, [12, 58, -2, 44, 16, 40, 24, 54]); chain(c, [78, 84, 20, 112, 18, 58], 12, 12, 5, 0.9); }, 'tail'],
      [2, function (c) { ribs(c, [92, 78, 128, 68, 164, 74], 8, function (u) { return 34 + 12 * Math.sin(u * Math.PI); }, 0.5); }, 'chest'],
      [4, function (c) { chain(c, [84, 82, 126, 64, 170, 74], 9, 13, 13, 1); chain(c, [180, 72, 214, 66, 214, 36], 7, 12, 10, 0.9); }],
      [1, function (c) { blob(c, [72, 80, 92, 70, 106, 84, 98, 100, 78, 98]); leg(c, [84, 92, 76, 118, 84, 148], 13); }], [3, function (c) { leg(c, [156, 90, 148, 118, 154, 148], 12); }],
      [5, function (c) { wing(c, 138, 66, 0, 1); }, 'wing'],
      [6, function (c) { poly(c, [214, 24, 226, 18, 190, -2]); poly(c, [222, 18, 234, 14, 206, -14]); teeth(c, 238, 42, 280, 44, 6, 8); blob(c, [208, 26, 224, 12, 246, 14, 268, 26, 290, 32, 288, 44, 256, 44, 226, 46, 210, 40]); poly(c, [278, 30, 286, 32, 288, 18]); eye(c, 234, 27, 5.5); hole(c, 280, 36, 2.5); blob(c, [216, 44, 240, 50, 274, 52, 266, 60, 236, 60, 216, 54]); }, 'head']
    ]
  ];
  function tusk(c, p, w, far) {
    var up = [], dn = [], n = 14; for (var i = 0; i <= n; i++) { var u = i / n, v = 1 - u, x = v * v * v * p[0] + 3 * v * v * u * p[2] + 3 * v * u * u * p[4] + u * u * u * p[6], y = v * v * v * p[1] + 3 * v * v * u * p[3] + 3 * v * u * u * p[5] + u * u * u * p[7]; up.push([x, y]); }
    var L1 = [], L2 = []; up.forEach(function (q, i) { var a = up[Math.max(0, i - 1)], b = up[Math.min(n, i + 1)], t = Math.atan2(b[1] - a[1], b[0] - a[0]), s = w / 2 * (1 - i / n * 0.92); L1.push(q[0] - Math.sin(t) * s, q[1] + Math.cos(t) * s); L2.unshift(q[0] + Math.sin(t) * s, q[1] - Math.cos(t) * s); });
    for (var k = 0; k < L2.length; k += 2) { dn.push(L2[k], L2[k + 1]); } poly(c, L1.concat(dn), far);
  }
  function toes(c, x, far) { for (var i = 0; i < 3; i++) poly(c, [x - 6 + i * 10, 144, x + 4 + i * 10, 142, x + 14 + i * 9, H, x - 2 + i * 9, H], far); }
  function wing(c, x, y, tilt, k, far) {
    c.save(); c.translate(x, y); c.rotate(tilt); c.scale(k, k);
    var tips = [[-112, -14], [-88, 8], [-56, 20], [-24, 18]], e = [-42, -60];
    c.beginPath(); c.moveTo(0, 0); c.lineTo(e[0], e[1]); c.lineTo(tips[0][0], tips[0][1]);
    for (var i = 1; i < 4; i++) { var a = tips[i - 1], b = tips[i]; c.quadraticCurveTo((a[0] + b[0]) / 2 + 2, (a[1] + b[1]) / 2 - 14, b[0], b[1]); }
    c.quadraticCurveTo(-10, 2, 0, 0); c.closePath(); c.fillStyle = st.ghost ? st.fill : st.wing ? 'rgba(' + st.wing + (far ? ',.28)' : ',.45)') : far ? 'rgba(255,106,213,.28)' : 'rgba(255,140,220,.42)'; c.fill(); c.lineWidth = st.lw * 0.7; c.strokeStyle = st.ink; c.stroke();
    tips.forEach(function (t) { bone(c, e[0], e[1], t[0], t[1], 4.5, far); });
    bone(c, 0, 0, e[0], e[1], 8, far); c.restore();
  }

  // how each kind of part moves: [turning point, how far, how fast]
  var MOVE = [
    { tail: [80, 62, 0.07, 1.7], head: [196, 66, 0.05, 1.1] }, { tail: [92, 58, 0.08, 1.8], head: [242, 112, 0.1, 1.3] }, { tail: [72, 62, 0.14, 2.1], head: [204, 50, 0.05, 1] },
    { tail: [56, 100, 0.09, 2], neck: [166, 90, 0.05, 1], flap: [104, 100, 0.05, 2] }, { tail: [102, 74, 0.07, 1.9], head: [200, 44, 0.05, 1.3], jaw: [204, 52, 0.08, 2.6], arms: [180, 72, 0.18, 3.4] },
    { tail: [78, 84, 0.06, 1.6], head: [214, 38, 0.07, 1.2], wing: [140, 64, 0.1, 2.2] }
  ];
  function layer(c, k, l, o) {
    var mv = o.move && l[2] && MOVE[k][l[2]];
    if (!mv) { l[1](c); return; }
    c.save(); c.translate(mv[0], mv[1]); c.rotate(Math.sin(o.t * mv[3] + (l[2] === 'jaw' ? 1 : 0)) * mv[2] * o.move + (l[2] === 'jaw' ? 0.06 * o.move : 0)); c.translate(-mv[0], -mv[1]); l[1](c); c.restore();
  }
  B.draw = function (c, k, have, o) {
    o = o || {}; o.t = o.t || 0; c.save(); var m = have, i;
    if (typeof have === 'number') for (m = [], i = 0; i < 7; i++) m.push(i < have ? 1 : 0);
    var full = m.every(Boolean), glow = full && o.move ? '#ffd21f' : null;
    if (!full) { st = GHOST; L[k].forEach(function (l) { if (!m[l[0]] || l[0] === o.hide) l[1](c); }); }
    L[k].forEach(function (l) { if (!m[l[0]] || l[0] === o.hide) return; st = SKIN[m[l[0]]]; st.glow = glow; layer(c, k, l, o); });
    // gold and crystal glint: a small star on each such bone, one after the other
    for (i = 0; i < 7; i++) if (m[i] > 1 && i !== o.hide) { var b = B.box(k, i), z = o.move ? Math.max(0, Math.sin(o.t * 1.7 + i * 2.2)) : 0.6; if (z > 0.05) star(c, b.x + b.w * 0.2, b.y - b.h * 0.24, 8 * z, GLINT[m[i]]); }
    c.restore();
  };
  function star(c, x, y, r, col) { c.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, q = i % 2 ? r * 0.28 : r; if (i) c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else c.moveTo(x + q, y); } c.closePath(); c.fillStyle = col; c.fill(); }
  // where bone i of creature k is: the middle and the size of everything it draws, measured once on a small canvas
  var BOX = {};
  B.box = function (k, i) {
    var id = k + '.' + i; if (BOX[id]) return BOX[id];
    var P = 40, cv = document.createElement('canvas'); cv.width = (W + P * 2) / 2; cv.height = (H + P * 2) / 2; var c = cv.getContext('2d', { willReadFrequently: true }); c.scale(0.5, 0.5); c.translate(P, P);
    st = REAL; st.glow = null; L[k].forEach(function (l) { if (l[0] === i) l[1](c); });
    var d = c.getImageData(0, 0, cv.width, cv.height).data, x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
    for (var y = 0; y < cv.height; y++) for (var x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return BOX[id] = { x: (x0 + x1 + 1) - P, y: (y0 + y1 + 1) - P, w: (x1 - x0 + 1) * 2, h: (y1 - y0 + 1) * 2 };
  };
  B.part = function (c, k, i, size, r) {
    var b = B.box(k, i), s = size / Math.max(b.w, b.h, 40);
    c.save(); c.scale(s, s); c.translate(-b.x, -b.y); st = SKIN[1 + (r || 0)]; st.glow = null; L[k].forEach(function (l) { if (l[0] === i) l[1](c); }); c.restore();
  };
  B.chip = function (c, i, s, r) {
    c.save(); c.rotate([-0.5, 0.7, 0.1, 2.4, -1.1, 1.6, 2.9][i % 7]); st = SKIN[1 + (r || 0)];
    var w = s * 0.34; c.beginPath(); c.moveTo(-s * 0.3, -w * 0.5); c.lineTo(s * 0.24, -w * 0.5); c.lineTo(s * 0.36, -w * 0.1); c.lineTo(s * 0.26, w * 0.14); c.lineTo(s * 0.34, w * 0.5); c.lineTo(-s * 0.3, w * 0.5); c.arc(-s * 0.34, w * 0.42, w * 0.44, 0, Math.PI * 1.4); c.arc(-s * 0.34, -w * 0.42, w * 0.44, Math.PI * 0.6, Math.PI * 2); c.closePath(); paint(c);
    c.restore();
  };
  B.W = W; B.H = H;
  window.MLBones = B;
})();
