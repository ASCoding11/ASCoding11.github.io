/*
 * Empire State, Chrysler and One World Trade (see landmarks.js for the kit). Outlines and heights from the City's 3D model
 * (tools/landmarks/sect.py), storeys and crowns from published measurements.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style;
  L.style('tar', { top: 1, kind: 0, tex: 'tar', wall: '#5a5854', rough: 0.95 });
  L.style('gravel', { top: 1, kind: 0, tex: 'concrete', wall: '#8b867c', rough: 0.95 });
  L.style('steel', { kind: 0, tex: 'stucco', wall: '#b9bcbc', rough: 0.34, metal: 1, grit: 0.35 });
  L.style('darkmetal', { kind: 0, tex: 'stucco', wall: '#34373a', rough: 0.5, metal: 0.6, grit: 0.4 });
  L.style('bronze', { kind: 0, tex: 'stucco', wall: '#8a6a3c', rough: 0.4, metal: 0.9, grit: 0.4 });
  L.style('gold', { kind: 0, tex: 'stucco', wall: '#d8a94a', rough: 0.3, metal: 1, grit: 0.3 });
  L.style('blackstone', { kind: 0, tex: 'stucco', wall: '#1d1c1c', rough: 0.22, grit: 0.3 });
  L.style('glow', { kind: 4, sp: '#e9dcc0', tex: 'stucco', wall: '#ffe9c4', glow: 1.6, grit: 0 });
  L.style('glowwhite', { kind: 4, sp: '#c9ced4', tex: 'stucco', wall: '#f4f6ff', glow: 2.2, grit: 0 });
  L.style('red', { kind: 4, sp: '#7a1c14', tex: 'stucco', wall: '#ff2a18', glow: 6, grit: 0 });
  L.style('door', { kind: 1, tex: 'stucco', bay: 1.3, fh: 3.2, w: 1.24, h: 3.0, sill: 0.08, n: 1, mw: 0.08, dep: 0.05, px: 1, py: 1, fr: 0.09, wall: '#6a5a3c', mu: '#8c7748', sp: '#4a4030', metal: 0.7, rough: 0.35, bl: 0, f0: 0.08, lit: 2, e: 0 });

  // walls cut across: parts [[metres, style, options]...] from left to right as seen from outside; one part may be 0: what is left
  L.Kit.prototype.parts = function (x0, z0, x1, z1, y0, y1, parts) {   // (0 to 1 as in wall(): from the right to the left, seen from outside)
    var len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len, sum = 0, at = 0, self = this; parts.forEach(function (p) { sum += p[0]; });
    parts.forEach(function (p) { var w = p[0] || len - sum, a = len - at, b = len - at - w; self.wall(x0 + dx * b, z0 + dz * b, x0 + dx * a, z0 + dz * a, y0, y1, p[1], p[2]); at += w; }); return this;
  };
  L.Kit.prototype.parapet = function (P, y, h, s, t) { t = t || 0.35; return this.cornice(P, y, [[0, 0], [0, h], [-t, h], [-t, 0]], s); };   // (flush with the wall below: standing out, a line of sky showed under it)

  // ------------------------------------------------------------------ Empire State Building (1931), 381 m to the roof, 443 m to the tip
  var LS = '#c9beaa', AL = '#85888a';
  S('esb', { bay: 4.35, fh: 3.62, w: 3.05, h: 1.95, sill: 0.95, n: 2, mw: 0.3, dep: 0.28, px: 1, py: 2, span: 1, tex: 'stone', jh: 0.72, wall: LS, sp: '#55565a', mu: AL, bl: 0.45, e: 1.0, rough: 0.8 });
  S('esb3', { bay: 5.7, w: 4.5, n: 3 }, 'esb');
  S('esb1', { bay: 2.9, w: 1.35, n: 1 }, 'esb');
  S('esbBase', { bay: 5.0, fh: 4.55, w: 3.6, h: 2.7, sill: 1.1, n: 2, dep: 0.4 }, 'esb');
  S('esbShop', { bay: 5.0, fh: 6.4, w: 4.1, h: 4.9, sill: 0.45, n: 2, mw: 0.16, px: 1, py: 2, fr: 0.1, dep: 0.45, span: 0, wall: '#b7ab95', mu: '#a7a9a8', bl: 0.05, lit: 3 }, 'esb');
  S('esbStone', { kind: 0, jw: 1.5 }, 'esb');
  S('esbMast', { kind: 1, bay: 2.1, fh: 3.4, w: 1.0, h: 2.9, sill: 0.25, n: 1, mw: 0.1, dep: 0.15, px: 1, py: 1, span: 1, tex: 'stucco', wall: '#9da1a3', sp: '#777d80', mu: '#b9bdbd', metal: 0.4, rough: 0.42, grit: 0.4, bl: 0, lit: 6, e: 0 });
  S('esbMetal', { kind: 0, tex: 'stucco', wall: '#a7a9a9', metal: 0.4, rough: 0.45, grit: 0.3, e: 0 });
  var A = [438.9, 893.9, 567.25, 893.9, 567.25, 952.1, 438.9, 952.1], CX = 502.85, CZ = 922.95;
  L.add('empireState', {
    x: 503, z: 923, near: 240, high: 60, cut: [[504, 924.3, 3]],
    shell: function (k) {
      k.prism(A, 0, 6.6, 'esbShop', { e: 1.6 }); k.prism(A, 6.6, 22.6, 'esbBase', { fl: 4, e: 1.6, t: 0.9 }); k.cap(A, 22.6, 'gravel'); k.parapet(A, 22.6, 1.1, 'esbStone');
      k.box(428.4, 938, 21, 22, 0, 16.1, 'esbStone', { top: 'tar' });
      var tier = function (P, a, b, o) { k.prism(P, a, b, 'esb', Object.assign({ t: 1.6 }, o || {})); k.cap(P, b, 'gravel'); k.parapet(P, b, 1.0, 'esbStone'); };
      var mid = function (n) { return function (i, x0, z0, x1, z1) { var l = Math.hypot(x1 - x0, z1 - z0); return Math.abs(z1 - z0) < 0.5 && l > 15 && l < 29 && n(z0) ? { s: 'esb3' } : null; }; };
      tier([456, 902.5, 467.1, 902.5, 467.1, 897.9, 488.8, 897.9, 488.8, 902.5, 516.9, 902.5, 516.9, 897.9, 538.6, 897.9, 538.6, 902.5, 549.9, 902.5, 549.9, 943.4, 538.6, 943.4, 538.6, 947.9, 516.9, 947.9, 516.9, 943.5, 488.9, 943.5, 488.9, 947.9, 467.1, 947.9, 467.1, 943.4, 456, 943.4], 22.6, 76.9, { each: mid(function (z) { return z > 902 && z < 944; }) });
      tier([467.1, 897.9, 488.8, 897.9, 488.8, 902.5, 516.9, 902.5, 516.9, 897.9, 538.6, 897.9, 538.6, 947.9, 516.9, 947.9, 516.9, 943.5, 488.9, 943.5, 488.9, 947.9, 467.1, 947.9], 76.9, 92.2, { each: mid(function (z) { return z > 902 && z < 944; }) });
      var core = [474.5, 902.5, 494.4, 902.5, 494.4, 908.4, 511.4, 908.4, 511.4, 902.5, 531, 902.5, 531, 943.5, 511.4, 943.5, 511.4, 937.4, 494.4, 937.4, 494.4, 943.5, 474.5, 943.5];
      var cr = { each: function (i, x0, z0, x1, z1) { return Math.abs(z0 - z1) < 0.5 && Math.abs(x1 - x0) < 18 ? { s: 'esb3' } : null; } };
      tier([468.1, 908.5, 474.5, 908.5, 474.5, 902.5, 494.4, 902.5, 494.4, 908.4, 511.4, 908.4, 511.4, 902.5, 531, 902.5, 531, 908.5, 537.9, 908.5, 537.9, 937.4, 531, 937.4, 531, 943.5, 511.4, 943.5, 511.4, 937.4, 494.4, 937.4, 494.4, 943.5, 474.5, 943.5, 474.5, 937.4, 468.1, 937.4], 92.2, 111.2, cr);
      k.prism(core, 111.2, 263, 'esb', Object.assign({ t: 2.2 }, cr)); k.cap(core, 263, 'gravel'); k.parapet(core, 263, 1, 'esbStone');
      // from the 72nd floor up it stands in light at night
      var W = '#ebe8ee', M = '#fff8ee';   // (white lamps on warm stone: measured on night photographs, brightest at the foot of every setback)
      k.flood = [W, 3, 0.7, 263, 296]; var E = [476.6, 904.7, 492.3, 904.7, 492.3, 908.8, 513.1, 908.8, 513.1, 904.7, 529, 904.7, 529, 941.4, 513.1, 941.4, 513.1, 936.9, 492.3, 936.9, 492.3, 941.4, 476.6, 941.4]; tier(E, 263, 295.7, cr);
      k.flood = [W, 3.2, 1.1, 295.7, 321]; var F = [483.2, 908.7, 522.8, 908.7, 525.1, 911, 525.1, 934.7, 522.8, 937, 483.2, 937, 480.9, 934.7, 480.9, 911];
      k.prism(F, 295.7, 315.4, 'esb', { t: 1.2 }); k.cap(F, 315.4, 'gravel'); var G = L.grow(F, -1.25); k.prism(G, 315.4, 320.2, 'esb1', { t: 0.4, fl: 1 }); k.cap(G, 320.2, 'gravel'); k.cornice(G, 320.2, [[0.1, -0.5], [0.4, 0], [0.4, 1.2], [0, 1.2], [0, 0]], 'esbStone');
      k.flood = [M, 3.4, 1.9, 320, 337];
      var H = [488.5, 912.9, 517.5, 912.9, 519.6, 915, 519.6, 931, 517.5, 933.3, 488.5, 933.3, 486.4, 931, 486.4, 915]; k.prism(H, 320.2, 327.7, 'esb1', { t: 0.8 }); k.cap(H, 327.7, 'gravel'); k.parapet(H, 327.7, 0.7, 'esbStone');
      var J = [492.4, 914.3, 513.3, 914.3, 513.3, 931.7, 492.4, 931.7]; k.prism(J, 327.7, 336.2, 'esbMast', { t: 1.2, e: 0.6 }); k.cap(J, 336.2, 'gravel'); k.cornice(J, 335.4, [[0, 0], [0.3, 0.3], [0.3, 0.9], [0, 0.9]], 'esbMetal');
      // the mooring mast: a round tower of glass and metal with four winged buttresses at its corners, and the dome of the 102nd floor
      k.flood = [M, 3.9, 2.4, 336, 372]; k.lathe(CX, CZ, [[5.3, 336.2], [5.15, 369]], 20, 'esbMast', { win: 2.1 * 16 });
      for (var a = 0; a < 4; a++) {
        k.at(CX, CZ, Math.PI / 4 + a * Math.PI / 2); var pr = [[0.9, 336.2, 9.6], [0.9, 341.5, 9.4], [0.8, 347.5, 8.2], [0.7, 354, 6.7], [0.6, 361, 5.7], [0.5, 368, 5.2]];
        for (var j = 0; j + 1 < pr.length; j++) { var p = pr[j], q = pr[j + 1]; k.quad([-p[0], p[1], p[2]], [p[0], p[1], p[2]], [q[0], q[1], q[2]], [-q[0], q[1], q[2]], 'esbMetal'); k.quad([p[0], p[1], p[2]], [p[0], p[1], 3], [q[0], q[1], 3], [q[0], q[1], q[2]], 'esbMetal'); k.quad([-p[0], p[1], 3], [-p[0], p[1], p[2]], [-q[0], q[1], q[2]], [-q[0], q[1], 3], 'esbMetal'); }
      } k.at();
      k.lathe(CX, CZ, [[5.15, 369], [5.9, 369.4], [5.9, 370.6], [5.5, 370.6]], 20, 'esbMetal'); k.lathe(CX, CZ, [[5.0, 370.6], [5.0, 373.4]], 20, 'glowwhite'); k.lathe(CX, CZ, [[5.4, 373.4], [5.4, 374.2], [4.6, 374.6], [4.5, 376.8], [4.7, 377], [4.7, 377.5], [3.9, 379], [2.9, 380.6], [1.9, 381.6], [1.6, 383]], 20, 'esbMetal');
      k.flood = [M, 1.6, 0.25, 383, 425]; k.lathe(CX, CZ, [[1.55, 383], [1.5, 396], [1.75, 396], [1.75, 397], [1.3, 397], [1.25, 409], [1.5, 409], [1.5, 410], [0.95, 410], [0.9, 421], [1.1, 421], [1.1, 421.8], [0.5, 421.8], [0.42, 434], [0.2, 434], [0.16, 443.2], [0, 443.4]], 8, 'esbMetal');
      [386, 390, 394, 400, 404, 408, 413, 417].forEach(function (y) { k.lathe(CX, CZ, [[1.3, y], [2.1, y + 0.1], [2.1, y + 0.6], [1.3, y + 0.7]], 8, 'darkmetal'); }); k.flood = null; k.lathe(CX, CZ, [[0, 443.2], [0.35, 443.6], [0, 444]], 6, 'red');
      k.solid(503.1, 923, 64.2, 29.1, 0, 22.6); k.solid(428.4, 938, 10.5, 11, 0, 16.1);
    },
    detail: [function (k) {
      // Fifth Avenue: a stone frame five storeys tall, two eagles, three tall windows over the doors
      k.at(567.25, 923, Math.PI / 2);
      k.face(-11, 0, 11, 0, 0, [0, 0, 22, 0, 22, 24.4, 0, 24.4], [[4.2, 0.1, 8.0, 0.1, 8.0, 19.6, 4.2, 19.6], [9.1, 0.1, 12.9, 0.1, 12.9, 19.6, 9.1, 19.6], [14, 0.1, 17.8, 0.1, 17.8, 19.6, 14, 19.6]], 'esbStone', { off: 0.95, deep: -0.05, noFoot: true });
      for (var i = -1; i < 2; i++) { var x = i * 4.9; k.quad([x - 1.9, 5.4, 0.12], [x + 1.9, 5.4, 0.12], [x + 1.9, 19.6, 0.12], [x - 1.9, 19.6, 0.12], 'esbPortal'); k.quad([x - 1.9, 0.1, 0.12], [x + 1.9, 0.1, 0.12], [x + 1.9, 4.4, 0.12], [x - 1.9, 4.4, 0.12], 'door'); k.box(x, 0.5, 3.8, 1.0, 4.4, 5.4, 'steel'); for (var j = -2; j < 3; j++) k.box(x + j * 0.76, 0.3, 0.09, 0.3, 5.4, 19.6, 'steel', { plain: true }); }
      [-2.45, 2.45, -7.4, 7.4].forEach(function (x) { k.box(x, 1.05, 0.95, 0.6, 0, 20.4, 'esbStone', { plain: true }); });
      [-7.4, 7.4].forEach(function (x) { eagle(k, x, 20.4, 1.1, 1.15, 'esbStone'); });
      k.box(0, 1.1, 13.4, 0.5, 20.4, 22.1, 'esbStone', { plain: true }); k.cornice([-11, 0.95, 11, 0.95], 24, [[0, 0], [0.35, 0.25], [0.35, 0.8], [-0.2, 0.8]], 'esbStone', { open: true });
    }, function (k) {
      // the canopies over the side-street doors, a course over the shops, flagpoles
      [[893.9, Math.PI], [952.1, 0]].forEach(function (s) {
        [471, 503, 535].forEach(function (x) { k.at(x, s[0], s[1]); k.box(0, 1.3, 9.2, 2.6, 4.7, 5.5, 'steel', { under: true }); k.box(0, 1.3, 9.4, 2.8, 5.5, 5.62, 'darkmetal'); for (var i = -3; i < 4; i++) k.box(i * 1.2, 1.3, 0.12, 2.3, 4.64, 4.7, 'glow', { under: true }); k.quad([-3.9, 0.1, 0.1], [3.9, 0.1, 0.1], [3.9, 4.6, 0.1], [-3.9, 4.6, 0.1], 'door'); [-4.15, 4.15].forEach(function (u) { k.box(u, 0.15, 0.5, 0.3, 0, 4.7, 'blackstone'); }); });
      }); k.at();
      k.cornice(A, 6.35, [[0, 0], [0.22, 0.12], [0.22, 0.5], [0, 0.62]], 'esbStone'); k.cornice(A, 24.3, [[0, 0], [0.3, 0.2], [0.3, 0.55], [0, 0.7]], 'esbStone'); k.cornice(A, 0.15, [[0.12, -0.15], [0.12, 0.42], [0, 0.45]], 'blackstone');
      for (var i = 0; i < 26; i++) [[893.9, -1], [952.1, 1]].forEach(function (s) { var x = 438.9 + 1.6 + i * 125.15 / 25; k.box(x, s[0] + s[1] * 0.14, 0.95, 0.28, 6.9, 24.3, 'esbStone', { plain: true }); });
      for (i = 0; i < 12; i++) [567.25, 438.9].forEach(function (x, j) { var z = 895.5 + i * 55 / 11; if (!j && Math.abs(z - 923) < 11.5) return; if (j && z > 926) return; k.box(x + (j ? -0.14 : 0.14), z, 0.28, 0.95, 6.9, 24.3, 'esbStone', { plain: true }); });
    }]
  });
  S('esbPortal', { bay: 1.27, fh: 4.7, w: 1.16, h: 3.6, sill: 0.5, n: 1, mw: 0.08, dep: 0.1, px: 1, py: 2, span: 1, e: 0, wall: AL, sp: '#6b6d6f', metal: 0.5, rough: 0.45, bl: 0 }, 'esb');

  // a stone eagle standing with folded wings, z forward, h high
  function eagle(k, x, y, z, h, s) {
    var q = function (a, b, c) { return [x + a * h, y + b * h, z + c * h]; };
    k.lathe(x, z, [[0, y], [0.42 * h, y], [0.5 * h, y + 0.5 * h], [0.46 * h, y + 1.0 * h], [0.26 * h, y + 1.4 * h], [0.24 * h, y + 1.6 * h], [0.14 * h, y + 1.78 * h], [0, y + 1.82 * h]], 8, s, { sq: 0.8 });
    [-1, 1].forEach(function (d) { k.poly([q(d * 0.3, 1.45, -0.1), q(d * 0.95, 1.25, -0.2), q(d * 0.85, 0.2, -0.3), q(d * 0.45, 0, -0.1), q(d * 0.35, 0.8, 0.35)], s); k.poly([q(d * 0.35, 0.8, 0.35), q(d * 0.45, 0, -0.1), q(d * 0.85, 0.2, -0.3), q(d * 0.95, 1.25, -0.2), q(d * 0.3, 1.45, -0.1)], s); });
    k.poly([q(-0.1, 1.68, 0.18), q(0.1, 1.68, 0.18), q(0, 1.5, 0.5)], s); k.poly([q(-0.1, 1.55, 0.16), q(0, 1.5, 0.5), q(0.1, 1.55, 0.16)], s); k.poly([q(-0.1, 1.68, 0.18), q(0, 1.5, 0.5), q(-0.1, 1.55, 0.16)], s); k.poly([q(0.1, 1.68, 0.18), q(0.1, 1.55, 0.16), q(0, 1.5, 0.5)], s);
  }
  L.eagle = eagle;

  // ------------------------------------------------------------------ Chrysler Building (1930), 282 m to the roof, 319 m to the tip
  var WB = '#cdcac3';
  S('chr', { bay: 2.62, fh: 3.55, w: 1.45, h: 1.9, sill: 0.85, n: 1, mw: 0.08, dep: 0.2, px: 1, py: 2, span: 1, tex: 'brickbuff', wall: WB, sp: '#3b3c3f', mu: '#6d6f70', bl: 0.45, e: 0.6, rough: 0.7, grit: 0.7 });
  S('chrSide', { bay: 2.4, w: 1.35, span: 0, bn: 1, bh: 0.62, sp: '#77756f', e: 0.55 }, 'chr');
  S('chrLow', { bay: 3.1, w: 1.9, n: 1, span: 0, sp: '#8b8881', bn: 0, e: 0.8 }, 'chr');
  S('chrShop', { bay: 5.2, fh: 6.2, w: 4.2, h: 4.8, sill: 0.4, n: 2, mw: 0.12, py: 2, fr: 0.09, dep: 0.4, span: 0, tex: 'stucco', wall: '#232222', rough: 0.25, mu: '#b6b9b9', bl: 0.05, lit: 3, grit: 0.3, bn: 0 }, 'chr');
  S('chrPlain', { kind: 0, bn: 0 }, 'chr');
  S('chrDark', { kind: 0, wall: '#54534f', bn: 0 }, 'chr');
  S('nirosta', { kind: 0, tex: 'stucco', wall: '#c9cccd', rough: 0.24, metal: 1, grit: 0.25 });
  S('chrCrown', { metal: 0.5, rough: 0.42, wall: '#cdd0d1' }, 'nirosta');   // (seen from far its steel is silver, not a mirror of the sky)
  S('crownwin', { kind: 4, sp: '#23282d', rough: 0.15, tex: 'stucco', wall: '#fff3d6', glow: 3.2, grit: 0 });
  var X = 1092.75, Z = 191.6;
  L.add('chrysler', {
    x: X, z: Z, near: 260, high: 80, cut: [[1092.8, 190.9, 3]],
    shell: function (k) {
      var B0 = [1062.1, 161.3, 1123.9, 161.3, 1123.9, 169.6, 1115.2, 204.1, 1112.7, 222, 1062.1, 222], B1 = [1062.1, 161.3, 1123.9, 161.3, 1123.9, 169.6, 1121.3, 179.2, 1110, 179.3, 1110, 204, 1115.2, 204.1, 1112.7, 222, 1062.1, 222, 1062.1, 204.1, 1079.2, 204.1, 1079.2, 179.2, 1062.1, 179.2];
      k.prism(B0, 0, 6.4, 'chrShop', { e: 1 }); k.prism(B0, 6.4, 27.5, 'chrLow', { t: 0.9 }); k.cap(B0, 27.5, 'gravel');
      k.prism(B1, 27.5, 66.8, 'chrLow', { t: 1 }); k.cap(B1, 66.8, 'gravel'); k.parapet(B1, 66.8, 0.9, 'chrDark');
      var B2 = [1068, 167.1, 1118.1, 167.1, 1118.1, 179.2, 1110, 179.3, 1110, 204, 1115.2, 204.1, 1113.5, 215.9, 1068, 215.9, 1068, 204.1, 1079.2, 204.1, 1079.2, 179.2, 1068, 179.2], B3 = [1070.4, 169.8, 1115.2, 169.8, 1115.2, 179.2, 1109, 179.3, 1109, 204, 1115.2, 204.1, 1113.9, 213.2, 1070.4, 213.2, 1070.4, 204.1, 1079.2, 204.1, 1079.2, 179.2, 1070.4, 179.2];
      k.prism(B2, 66.8, 90, 'chrLow', { t: 1 }); k.cap(B2, 90, 'gravel'); k.parapet(B2, 90, 0.9, 'chrDark'); k.prism(B3, 90, 100.6, 'chrLow', { t: 1 }); k.cap(B3, 100.6, 'gravel'); k.parapet(B3, 100.6, 0.9, 'chrDark');
      // the shaft: dark-panelled strips up the middle of each side, banded corners
      var x0 = X - 13.55, x1 = X + 13.55, z0 = Z - 16.3, z1 = Z + 16.3, shaft = function (a, b, o) {
        [[x0, z0, x1, z0, 5.6], [x1, z0, x1, z1, 7.2], [x1, z1, x0, z1, 5.6], [x0, z1, x0, z0, 7.2]].forEach(function (w) { k.parts(w[0], w[1], w[2], w[3], a, b, [[w[4], 'chrSide', o], [0, 'chr', o], [w[4], 'chrSide', o]]); });
      };
      var R0 = [x0, z0, x1, z0, x1, z1, x0, z1];
      k.prism([x0, Z - 18.8, x1, Z - 18.8, x1, Z + 18.9, x0, Z + 18.9], 100.6, 113.2, 'chrSide', { t: 1 }); k.cap([x0, Z - 18.8, x1, Z - 18.8, x1, Z + 18.9, x0, Z + 18.9], 113.2, 'gravel');
      shaft(113.2, 204.2, { t: 1.2 }); k.cap(R0, 204.2, 'gravel'); k.cornice(R0, 112.2, [[0, 0], [0.12, 0.05], [0.12, 1.6], [0, 1.65]], 'chrDark'); k.cornice(R0, 202.6, [[0, 0], [0.2, 0.2], [0.2, 1.9], [-0.3, 1.9]], 'nirosta');
      // the shoulders, then the crown: seven arches of stainless steel on each side, one behind and above the other
      k.flood = ['#f4f1ea', 3, 1.3, 204, 230];   // (the lamps stand on the shoulders and light the drum; the steel above stays dark round its windows)
      k.prism([X - 9, z0, X + 9, z0, X + 9, z1, X - 9, z1], 204.2, 214.5, 'chr', { t: 0.6 }); k.cap([X - 9, z0, X + 9, z0, X + 9, z1, X - 9, z1], 214.5, 'chrCrown'); k.prism([x0, Z - 9.4, x1, Z - 9.4, x1, Z + 9.4, x0, Z + 9.4], 204.2, 214.5, 'chr', { t: 0.4, sides: [1, 3] });
      k.prism([X - 11.3, Z - 11.3, X + 11.3, Z - 11.3, X + 11.3, Z + 11.3, X - 11.3, Z + 11.3], 204.2, 226, 'chrSide', { t: 0.5 }); k.cap([X - 11.3, Z - 11.3, X + 11.3, Z - 11.3, X + 11.3, Z + 11.3, X - 11.3, Z + 11.3], 226, 'nirosta');
      k.flood = ['#f4f1ea', 0.6, 0.12, 214, 236]; TIERS.forEach(function (t, i) { crown(k, t, i); });
      k.flood = ['#f4f1ea', 0.16, 0.05, 270, 319]; k.lathe(X, Z, [[3.4, 271], [2.75, 277], [2.05, 283], [1.35, 290], [0.75, 299], [0.36, 309], [0.12, 317.5], [0, 318.9]], 4, 'chrCrown', { flat: true, turn: Math.PI / 4 });
      k.flood = null; k.solid(1089, 191.6, 27, 30.3, 0, 66); k.solid(1112, 178, 8, 14, 0, 66);
    },
    detail: [function (k) {
      // Lexington Avenue: the black granite portal, three storeys, its sides leaning in; zigzag glass over the doors
      k.at(1062.1, Z, -Math.PI / 2); portal(k); k.at(1090, 222, 0); portal(k); k.at(1092, 161.3, Math.PI); portal(k); k.at();
      var B0 = [1062.1, 161.3, 1123.9, 161.3, 1123.9, 169.6, 1115.2, 204.1, 1112.7, 222, 1062.1, 222];
      k.cornice(B0, 6.1, [[0, 0], [0.16, 0.05], [0.16, 0.5], [0, 0.55]], 'nirosta'); k.cornice(B0, 26.6, [[0, 0], [0.25, 0.2], [0.25, 1.5], [-0.3, 1.5], [-0.3, 0.9]], 'chrDark');
    }, function (k) {
      // steel eagles on the corners of the 61st floor, winged radiator caps on the 31st
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (c) {
        var yaw = Math.atan2(c[0], c[1]); k.flood = ['#fff4e2', 0.8, 0.8, 200, 210]; k.at(X + c[0] * 13.3, Z + c[1] * 16, yaw, 203.2); gargoyle(k); k.at(X + c[0] * 13.3, Z + c[1] * 16, yaw, 112.6); cap(k);
      }); k.at(); k.flood = null;
    }]
  });
  // d: how far out the arch stands, w: half its width, y: its foot, h: its height
  var TIERS = [[13.6, 9.4, 214.5, 22.5], [12.3, 8.9, 222, 22], [10.95, 8.2, 230, 21], [9.5, 7.3, 238.5, 19.5], [7.95, 6.2, 247, 17.5], [6.35, 5.0, 255.5, 15.5], [4.8, 3.7, 263, 13.5]];
  function crown(k, t, i) {
    var d = t[0], w = t[1], y = t[2], h = t[3], n = 14, j, s, back = i < 6 ? TIERS[i + 1][0] - 0.2 : 0, O = [], at = function (a, r) { return [Math.cos(a) * w * r, y + Math.pow(Math.max(0, Math.sin(a)), 0.92) * h * r]; };
    for (j = 0; j <= n; j++) O.push(at(Math.PI * j / n, 1));
    for (s = 0; s < 4; s++) {
      k.at(X, Z, s * Math.PI / 2);
      k.poly(O.map(function (p) { return [p[0], p[1], d]; }), 'chrCrown', { n: [0, 0, 1] });
      // a rolled edge that catches the light, and the vault going back to the next arch
      for (j = 0; j < n; j++) {
        var a = O[j], b = O[j + 1], m = L.norm([b[1] - a[1], a[0] - b[0], 0]), i0; var e = 0.35;
        var pa = [a[0] - Math.cos(Math.PI * j / n) * e, a[1] - Math.sin(Math.PI * j / n) * e], pb = [b[0] - Math.cos(Math.PI * (j + 1) / n) * e, b[1] - Math.sin(Math.PI * (j + 1) / n) * e];
        k.quad([a[0], a[1], d + 0.28], [a[0], a[1], back], [b[0], b[1], back], [b[0], b[1], d + 0.28], 'chrCrown', { n: m }); k.quad([a[0], a[1], d + 0.28], [b[0], b[1], d + 0.28], [pb[0], pb[1], d + 0.28], [pa[0], pa[1], d + 0.28], 'chrCrown', { n: [0, 0, 1] });
      }
      // the sunburst: three-cornered windows round the arch, their points outward
      var c = i === 6 ? 3 : i > 3 ? 5 : 7, r0 = 0.66 + i * 0.004, r1 = 0.9;
      for (j = 0; j < c; j++) {
        var a0 = Math.PI * (0.10 + 0.8 * j / c), a1 = Math.PI * (0.10 + 0.8 * (j + 1) / c), am = (a0 + a1) / 2, g = (a1 - a0) * 0.1, q0 = at(a0 + g, r0), q1 = at(a1 - g, r0), q2 = at(am, r1); k.poly([[q0[0], q0[1], d + 0.06], [q2[0], q2[1], d + 0.06], [q1[0], q1[1], d + 0.06]], 'crownwin', { n: [0, 0, 1] });
      }
      if (i === 0) for (j = -2; j < 3; j++) k.quad([j * 2.5 - 0.75, y, d + 0.05], [j * 2.5 + 0.75, y, d + 0.05], [j * 2.5 + 0.75, y + 13 - Math.abs(j) * 1.6, d + 0.05], [j * 2.5 - 0.75, y + 13 - Math.abs(j) * 1.6, d + 0.05], 'chrPane', { v: 0 });
    }
    k.at();
  }
  S('chrPane', { bay: 1.5, fh: 3.4, w: 1.3, h: 2.1, sill: 0.6, e: 0, span: 1, mw: 0.1, dep: 0.1, sp: '#9a9c9d', wall: '#b9bcbc' }, 'chr');
  function portal(k) {
    k.face(-7, 0, 7, 0, 0, [0, 0, 14, 0, 14, 17.5, 0, 17.5], [[2.6, 0, 11.4, 0, 9.6, 13.4, 8.2, 14.6, 5.8, 14.6, 4.4, 13.4]], 'blackstone', { off: 0.7, deep: 0, noFoot: true });
    k.quad([-4.3, 0.05, 0.1], [4.3, 0.05, 0.1], [4.3, 4.1, 0.1], [-4.3, 4.1, 0.1], 'door'); k.quad([-4.3, 4.6, 0.1], [4.3, 4.6, 0.1], [4.3, 14.6, 0.1], [-4.3, 14.6, 0.1], 'chrZig'); k.box(0, 0.35, 8.1, 0.6, 4.1, 4.6, 'nirosta', { under: true });
    for (var j = 0; j < 5; j++) { var y = 6 + j * 1.7, w = 3.9 - j * 0.24; k.tube([[-w, y, 0.2], [-w / 2, y + 0.9, 0.2], [0, y, 0.2], [w / 2, y + 0.9, 0.2], [w, y, 0.2]], 0.06, 4, 'nirosta'); }
    k.box(0, 0.4, 14.3, 0.9, 17.5, 18.0, 'nirosta'); [-5.7, 5.7].forEach(function (x) { k.box(x, 0.76, 0.35, 0.12, 2.4, 4.4, 'glow'); });
  }
  S('chrZig', { bay: 1.1, fh: 1.7, w: 1.04, h: 1.62, sill: 0.04, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.05, span: 0, e: 0, wall: '#b9bcbc', mu: '#c9cccc', bl: 0, lit: 4, tex: 'stucco' }, 'chr');
  function gargoyle(k) {   // an eagle's head thrust out from the corner
    var P = [[0, 0.9, -0.6, 1.0, 1.0], [0, 1.0, 1.4, 0.95, 1.0], [0, 1.25, 2.7, 0.8, 0.9], [0, 1.45, 3.5, 0.62, 0.7], [0, 1.1, 4.3, 0.2, 0.34], [0, 0.55, 4.55, 0.03, 0.05]], n = 8, i, j;
    for (i = 0; i + 1 < P.length; i++) for (j = 0; j < n; j++) { var a = P[i], b = P[i + 1], f = function (p, t) { t = t / n * Math.PI * 2; return [p[0] + Math.sin(t) * p[3], p[1] + Math.cos(t) * p[4], p[2]]; }; k.poly([f(a, j), f(b, j), f(b, j + 1), f(a, j + 1)], 'nirosta'); }
    [-1, 1].forEach(function (s) { k.poly([[s * 0.8, 1.6, 0], [s * 2.0, 1.9, -1.4], [s * 1.9, 0.2, -1.8], [s * 0.9, 0.2, 0.6]], 'nirosta'); k.poly([[s * 0.9, 0.2, 0.6], [s * 1.9, 0.2, -1.8], [s * 2.0, 1.9, -1.4], [s * 0.8, 1.6, 0]], 'nirosta'); });
  }
  function cap(k) {
    k.lathe(0, 0.6, [[1.1, -0.6], [1.15, 0.6], [0.7, 0.9], [0.75, 1.5], [0.4, 2.0], [0, 2.1]], 8, 'nirosta');
    [-1, 1].forEach(function (s) { for (var j = 0; j < 3; j++) { var a = [[0, 0.6 + j * 0.45, 0.5], [s * (3.6 - j * 0.7), 1.3 + j * 0.7, -1.2], [s * (3.2 - j * 0.7), 0.9 + j * 0.62, -1.3], [0, 0.2 + j * 0.45, 0.4]]; k.poly(a, 'nirosta'); k.poly(a.slice().reverse(), 'nirosta'); } });
  }

  // ------------------------------------------------------------------ One World Trade Center (2014), 417 m to the parapet, 541 m to the tip
  // Heights of the crown, the slots and the mast measured in two photographs of Commons (tools/photos/solve.py): from the Brooklyn Bridge (15 June 2024) and
  // "1WTC at Sunset"; the ring's three rims, its lattice and the cables after "CBP Returns to the Freedom Tower WTC"
  S('wtc', { bay: 1.52, fh: 4.02, w: 1.48, h: 3.86, sill: 0.08, n: 1, mw: 0.05, dep: 0.03, px: 1, py: 1, fr: 0.02, span: 1, tex: 'stucco', wall: '#5b708c', sp: '#34465f', mu: '#3f526c', gl: '#dcedf6', f0: 0.45, bl: 0.02, e: 0, rough: 0.2, metal: 0.8, grit: 0.25, lit: 0.6 });
  S('wtcEdge', { kind: 0, tex: 'stucco', wall: '#d3dade', rough: 0.18, metal: 1, grit: 0.15 });
  S('wtcRim', { kind: 0, tex: 'stucco', wall: '#a7aeb0', rough: 0.34, metal: 0.8, jw: 1.52, grit: 0.2 });
  S('wtcFin', { kind: 2, bay: 1.52, fh: 4.0, h: 0.22, w: 1, mw: 0.5, tex: 'stucco', wall: '#a9bac4', sp: '#5f7380', mu: '#dfe8ed', rough: 0.25, metal: 0.7, grit: 0.25, e: 0 });
  S('wtcDark', { kind: 0, tex: 'stucco', wall: '#31383d', rough: 0.4, metal: 0.5, grit: 0.3 });
  S('wtcSlot', { kind: 0, tex: 'stucco', wall: '#10151d', rough: 0.7, metal: 0, grit: 0 });
  S('wtcBand', { kind: 0, tex: 'stucco', wall: '#7d90ab', rough: 0.4, metal: 0.2, jw: 1.52, grit: 0.1 });
  S('wtcRing', { kind: 0, tex: 'stucco', wall: '#4d5355', rough: 0.55, metal: 0.4, grit: 0.4 });
  S('wtcLat', { kind: 1, bay: 2.08, fh: 3.1, w: 1.5, h: 2.6, sill: 0.25, dep: 0.35, n: 1, py: 1, fr: 0, tex: 'stucco', wall: '#555c60', sp: '#23292d', mu: '#555c60', gl: '#8b949c', f0: 0.02, bl: 0, lit: 0, e: 0, rough: 0.5, metal: 0.4, grit: 0.3 });
  S('wtcWhite', { kind: 0, tex: 'stucco', wall: '#e4e7e8', rough: 0.35, metal: 0.1, grit: 0.15 }); S('wtcSteel', { kind: 0, tex: 'stucco', wall: '#8d9492', rough: 0.4, metal: 0.6, grit: 0.25 });
  S('wtcBeacon', { kind: 4, tex: 'stucco', wall: '#f4f8ff', sp: '#59626b', rough: 0.3, metal: 0.6, grit: 0.1 });
  var WX = 379.8, WZ = 5491.3, H1 = 57, H2 = 417.5, q = 32.6;
  L.add('worldTrade', {
    x: WX, z: WZ, near: 260, high: 60, cut: [[379.7, 5491.2, 3]],
    shell: function (k) {
      var b = [[-q, -q], [q, -q], [q, q], [-q, q]], t = [[0, -q], [q, 0], [0, q], [-q, 0]], i, j, V = function (p, y) { return [WX + p[0], y, WZ + p[1]]; };
      k.flood = ['#cfe2ff', 0.75, 0.25, 0, 57]; k.prism([WX - q, WZ - q, WX + q, WZ - q, WX + q, WZ + q, WX - q, WZ + q], 0, H1, 'wtcFin'); k.flood = null;
      // eight tall triangles: the square at the foot turns through 45 degrees on its way up
      for (i = 0; i < 4; i++) {
        var a = b[i], c = b[(i + 1) % 4], m = t[i], n = t[(i + 1) % 4];
        k.seed = 11 + i; k.poly([V(c, H1), V(a, H1), V(m, H2)], 'wtc', { win: true, v: H1 }); k.poly([V(c, H1), V(m, H2), V(n, H2)], 'wtc', { win: true, v: H1 });
        // their edges: steel a good metre wide, folded round the corner
        strip(k, V(a, H1), V(m, H2), V(c, H1)); strip(k, V(a, H1), V(m, H2), V(t[(i + 3) % 4], H2)); strip(k, V(c, H1), V(m, H2), V(a, H1)); strip(k, V(c, H1), V(m, H2), V(n, H2));
        // on the faces that are widest at the top: the machine floors' eighteen upright slots, and two storeys that show lighter all round
        var F = face(V(m, H2), V(n, H2), V(c, H1)), u = 0; [4, 5, 5, 4].forEach(function (N) { for (j = 0; j < N; j++, u++) F(k, 6.85 + u * 1.6, 0.4, 352.3, 376.2, 'wtcSlot'); u++; });
        [[345.1, 348.4], [391.3, 394]].forEach(function (y) {
          var h = (H2 - y[0]) / (H2 - H1) * 23.05 + 0.7; F(k, h, 46.1 - 2 * h, y[0], y[1], 'wtcBand', 0.04);
          var w = (H2 - y[1]) / (H2 - H1) * q - 0.7, d = [(c[0] - a[0]) / 2 / q, (c[1] - a[1]) / 2 / q], o = 1 + 0.04 / q, P = function (s, h) { return V([m[0] * o + d[0] * s, m[1] * o + d[1] * s], h); }; if (w > 0.4) k.quad(P(w, y[0]), P(-w, y[0]), P(-w, y[1]), P(w, y[1]), 'wtcBand', { plain: true });
        });
      }
      var top = [WX, WZ - q, WX + q, WZ, WX, WZ + q, WX - q, WZ]; k.cap(top, 413.2, 'wtcDark'); k.cornice(top, 413, [[0.2, 0], [0.4, 0], [0.12, 4.5], [-1.1, 4.5], [-1.1, 0.2]], 'wtcRim', { open: true });
      // the ring the aerials stand on: a drum, three thin rims, a lattice between them
      k.flood = ['#dfe9ff', 1.1, 0.9, 414, 545]; k.lathe(WX, WZ, [[21.3, 413], [21.3, 418.8]], 28, 'wtcDrum', { win: 28 * 4.78 });
      [418.8, 422.7, 426.5].forEach(function (y) { k.lathe(WX, WZ, [[18.6, y + 0.05], [22.4, y], [22.4, y + 0.35], [18.6, y + 0.4]], 28, 'wtcRing'); });
      for (j = 0; j < 2; j++) for (i = 0; i < 28; i++) { var y0 = j ? 423.05 : 419.15, A = pt(i, 19.9), B = pt(i + 0.5, 19.9), C = pt(i + 1, 19.9); bar(k, A, y0, B, y0 + 3.6); bar(k, C, y0, B, y0 + 3.6); }
      // the mast: a lattice, a cone, a collar from which eight pairs of cables run down to the ring, five platforms, two white lengths, the beacon
      k.lathe(WX, WZ, [[2.65, 413], [2.65, 439.5]], 8, 'wtcLat', { flat: true, win: 16.64 }); k.lathe(WX, WZ, [[2.75, 439.5], [1.75, 449.5], [1.7, 455]], 8, 'wtcSteel', { flat: true });
      k.lathe(WX, WZ, [[1.7, 455], [3.9, 455.5], [3.9, 456.4], [3.1, 456.6], [3.1, 459.4], [4.05, 459.7], [4.05, 460.7], [1.8, 461.1]], 8, 'wtcRing', { flat: true });
      k.lathe(WX, WZ, [[1.75, 461], [1.3, 493.4]], 8, 'wtcLat', { flat: true, win: 16.64 }); k.lathe(WX, WZ, [[1.75, 493.4], [1.65, 505.1]], 8, 'wtcWhite', { flat: true }); k.lathe(WX, WZ, [[1.1, 505.1], [1, 517]], 8, 'wtcLat', { flat: true, win: 16.64 }); k.lathe(WX, WZ, [[0.98, 517], [0.92, 527]], 8, 'wtcWhite', { flat: true });
      [[470.2, 3.1, 1.6], [481.9, 2.85, 1.45], [493.4, 2.6, 1.3], [505.1, 2.1, 1.1], [517, 1.65, 0.95]].forEach(function (o) { k.lathe(WX, WZ, [[o[2], o[0] - 1.1], [o[1], o[0] - 0.6], [o[1], o[0] + 0.6], [o[2], o[0] + 1]], 8, 'wtcRing', { flat: true }); });
      for (i = 0; i < 8; i++) { var an = (i + 0.5) * Math.PI / 4; k.tube([[WX + Math.sin(an) * 13.4, 426.9, WZ + Math.cos(an) * 13.4], [WX + Math.sin(an) * 3, 455.6, WZ + Math.cos(an) * 3]], 0.17, 3, 'wtcRing'); }
      k.flood = null; k.lathe(WX, WZ, [[0.95, 526.8], [1.5, 527.4], [1.45, 529.6], [1.05, 533.4], [0.3, 539.2], [0.1, 539.8], [0.07, 541.4]], 8, 'wtcBeacon', { flat: true });
      k.solid(WX, WZ, q, q, 0, H1);
    },
    detail: function (k) {
      // doors in the middle of each side: a tall glass wall behind a slim frame; the fins of the foot, each turned a little
      for (var s = 0; s < 4; s++) {
        k.at(WX, WZ, s * Math.PI / 2); var i, w = s & 1 ? 9 : 11;
        k.quad([-w, 0.05, q + 0.15], [w, 0.05, q + 0.15], [w, 18, q + 0.15], [-w, 18, q + 0.15], 'wtcLobby'); k.box(0, q + 1.2, w * 2 + 1.2, 2.6, 4.2, 4.55, 'wtcEdge', { under: true }); [-w - 0.2, w + 0.2].forEach(function (x) { k.box(x, q + 0.3, 0.4, 0.7, 0, 18.4, 'wtcEdge'); }); k.box(0, q + 0.3, w * 2 + 0.8, 0.7, 18, 18.5, 'wtcEdge', { under: true });
        for (i = 0; i < 43; i++) { var x = -q + 0.75 + i * 1.515; if (Math.abs(x) < w + 0.4) { k.quad([x - 0.05, 18.6, q + 0.02], [x + 0.05, 18.6, q + 0.5], [x + 0.05, H1, q + 0.5], [x - 0.05, H1, q + 0.02], 'wtcFinGlass'); continue; } k.quad([x - 0.3, 5.5, q + 0.02], [x + 0.3, 5.5, q + 0.5], [x + 0.3, H1, q + 0.5], [x - 0.3, H1, q + 0.02], 'wtcFinGlass'); k.quad([x + 0.3, 5.5, q + 0.5], [x + 0.32, 5.5, q + 0.02], [x + 0.32, H1, q + 0.02], [x + 0.3, H1, q + 0.5], 'wtcEdge'); }
        k.box(0, q + 0.1, 2 * q + 0.2, 0.3, 0, 1.1, 'blackstone', { plain: true });
      }
      k.at();
    }
  });
  S('wtcLobby', { bay: 1.8, fh: 4.4, w: 1.74, h: 4.3, sill: 0.05, n: 1, dep: 0.04, fr: 0.05, span: 0, bl: 0, lit: 5, gl: '#e8f2f6', f0: 0.12 }, 'wtc');
  S('wtcFinGlass', { kind: 0, tex: 'stucco', wall: '#b9cbd5', rough: 0.12, metal: 0.85, grit: 0.15 });
  S('wtcDrum', { kind: 1, bay: 2.39, fh: 2.9, w: 2, h: 2.2, sill: 0.35, dep: 0.5, n: 1, py: 1, fr: 0, tex: 'stucco', wall: '#454b4e', sp: '#1b2023', mu: '#454b4e', gl: '#7b848c', f0: 0.02, bl: 0, lit: 0, e: 0, rough: 0.55, metal: 0.4, grit: 0.4 });
  // a flat strip 0.65 m wide along the edge a .. b of a face, on that face (c: a third corner of it)
  function strip(k, a, b, c) {
    var e = L.norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], d = f[0] * e[0] + f[1] * e[1] + f[2] * e[2], g = L.norm([f[0] - d * e[0], f[1] - d * e[1], f[2] - d * e[2]]), n = L.cross(e, g), s = n[0] * (a[0] - WX) + n[2] * (a[2] - WZ) < 0 ? -1 : 1;
    var P = function (p, w) { return [p[0] + g[0] * w + n[0] * s * 0.05, p[1] + g[1] * w + n[1] * s * 0.05, p[2] + g[2] * w + n[2] * s * 0.05]; }; k.poly(s > 0 ? [P(a, 0), P(b, 0), P(b, 0.65), P(a, 0.65)] : [P(b, 0), P(a, 0), P(a, 0.65), P(b, 0.65)], 'wtcEdge');
  }
  // a leaning face with the level upper edge a .. b and the lowest corner c: draws a panel on it, from its left end, w wide, between two heights
  function face(a, b, c) {
    var l = Math.hypot(b[0] - a[0], b[2] - a[2]), e = [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l], m = [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2], h = a[1] - c[1], n = L.norm([m[0] - WX, 0, m[2] - WZ]);
    return function (k, u, w, y0, y1, s, off) { var P = function (u, y) { var t = (a[1] - y) / h, o = off || 0.06; return [a[0] + e[0] * u + (c[0] - m[0]) * t + n[0] * o, y, a[2] + e[2] * u + (c[2] - m[2]) * t + n[2] * o]; }; k.quad(P(u + w, y0), P(u, y0), P(u, y1), P(u + w, y1), s, { plain: true }); };
  }
  function pt(i, r) { var a = i / 28 * Math.PI * 2; return [WX + Math.sin(a) * r, WZ + Math.cos(a) * r]; }
  function bar(k, a, y0, b, y1) { k.tube([[a[0], y0, a[1]], [b[0], y1, b[1]]], 0.16, 3, 'wtcRing'); }
})();
