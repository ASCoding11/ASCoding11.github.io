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
  L.Kit.prototype.parapet = function (P, y, h, s, t) { t = t || 0.35; return this.cornice(P, y, [[0.06, 0], [0.06, h], [-t, h], [-t, 0]], s); };

  // ------------------------------------------------------------------ Empire State Building (1931), 381 m to the roof, 443 m to the tip
  var LS = '#c9beaa', AL = '#85888a';
  S('esb', { bay: 4.35, fh: 3.62, w: 3.05, h: 1.95, sill: 0.95, n: 2, mw: 0.3, dep: 0.28, px: 1, py: 2, span: 1, tex: 'stone', jh: 0.72, wall: LS, sp: '#55565a', mu: AL, bl: 0.45, e: 1.0, rough: 0.8 });
  S('esb3', { bay: 5.7, w: 4.5, n: 3 }, 'esb');
  S('esb1', { bay: 2.9, w: 1.35, n: 1 }, 'esb');
  S('esbBase', { bay: 5.0, fh: 4.55, w: 3.6, h: 2.7, sill: 1.1, n: 2, dep: 0.4 }, 'esb');
  S('esbShop', { bay: 5.0, fh: 6.4, w: 4.1, h: 4.9, sill: 0.45, n: 2, mw: 0.16, px: 1, py: 2, fr: 0.1, dep: 0.45, span: 0, wall: '#b7ab95', mu: '#a7a9a8', bl: 0.05, lit: 3 }, 'esb');
  S('esbStone', { kind: 0, jw: 1.5 }, 'esb');
  S('esbMast', { kind: 1, bay: 2.1, fh: 3.4, w: 1.0, h: 2.9, sill: 0.25, n: 1, mw: 0.1, dep: 0.15, px: 1, py: 1, span: 1, tex: 'stucco', wall: '#9da1a3', sp: '#777d80', mu: '#b9bdbd', metal: 0.75, rough: 0.38, grit: 0.4, bl: 0, lit: 6, e: 0 });
  var A = [438.9, 893.9, 567.25, 893.9, 567.25, 952.1, 438.9, 952.1], CX = 502.85, CZ = 922.95;
  L.add('empireState', {
    x: 503, z: 923, near: 240, high: 60, cut: [[504, 924.3, 3]],
    shell: function (k) {
      k.prism(A, 0, 6.6, 'esbShop', { e: 1.6 }); k.prism(A, 6.6, 25.2, 'esbBase', { fl: 4, e: 1.6, t: 0.9 }); k.cap(A, 25.2, 'gravel'); k.parapet(A, 25.2, 1.1, 'esbStone');
      k.box(428.4, 938, 21, 22, 0, 16.1, 'esbStone', { top: 'tar' });
      var tier = function (P, a, b, o) { k.prism(P, a, b, 'esb', Object.assign({ t: 1.6 }, o || {})); k.cap(P, b, 'gravel'); k.parapet(P, b, 1.0, 'esbStone'); };
      var mid = function (n) { return function (i, x0, z0, x1, z1) { var l = Math.hypot(x1 - x0, z1 - z0); return Math.abs(z1 - z0) < 0.5 && l > 15 && l < 29 && n(z0) ? { s: 'esb3' } : null; }; };
      tier([456, 902.5, 467.1, 902.5, 467.1, 897.9, 488.8, 897.9, 488.8, 902.5, 516.9, 902.5, 516.9, 897.9, 538.6, 897.9, 538.6, 902.5, 549.9, 902.5, 549.9, 943.4, 538.6, 943.4, 538.6, 947.9, 516.9, 947.9, 516.9, 943.5, 488.9, 943.5, 488.9, 947.9, 467.1, 947.9, 467.1, 943.4, 456, 943.4], 25.2, 80.8, { each: mid(function (z) { return z > 902 && z < 944; }) });
      tier([467.1, 897.9, 488.8, 897.9, 488.8, 902.5, 516.9, 902.5, 516.9, 897.9, 538.6, 897.9, 538.6, 947.9, 516.9, 947.9, 516.9, 943.5, 488.9, 943.5, 488.9, 947.9, 467.1, 947.9], 80.8, 95.5, { each: mid(function (z) { return z > 902 && z < 944; }) });
      var core = [474.5, 902.5, 494.4, 902.5, 494.4, 908.4, 511.4, 908.4, 511.4, 902.5, 531, 902.5, 531, 943.5, 511.4, 943.5, 511.4, 937.4, 494.4, 937.4, 494.4, 943.5, 474.5, 943.5];
      var cr = { each: function (i, x0, z0, x1, z1) { return Math.abs(z0 - z1) < 0.5 && Math.abs(x1 - x0) < 18 ? { s: 'esb3' } : null; } };
      tier([468.1, 908.5, 474.5, 908.5, 474.5, 902.5, 494.4, 902.5, 494.4, 908.4, 511.4, 908.4, 511.4, 902.5, 531, 902.5, 531, 908.5, 537.9, 908.5, 537.9, 937.4, 531, 937.4, 531, 943.5, 511.4, 943.5, 511.4, 937.4, 494.4, 937.4, 494.4, 943.5, 474.5, 943.5, 474.5, 937.4, 468.1, 937.4], 95.5, 114.9, cr);
      k.prism(core, 114.9, 266.5, 'esb', Object.assign({ t: 2.2 }, cr)); k.cap(core, 266.5, 'gravel'); k.parapet(core, 266.5, 1, 'esbStone');
      // from the 72nd floor up it stands in light at night
      var W = '#fff1da';
      k.flood = [W, 1.5, 0.75, 266, 300]; var E = [476.6, 904.7, 492.3, 904.7, 492.3, 908.8, 513.1, 908.8, 513.1, 904.7, 529, 904.7, 529, 941.4, 513.1, 941.4, 513.1, 936.9, 492.3, 936.9, 492.3, 941.4, 476.6, 941.4]; tier(E, 266.5, 299.2, cr);
      k.flood = [W, 1.7, 0.9, 299, 323]; var F = [483.2, 908.7, 522.8, 908.7, 525.1, 911, 525.1, 934.7, 522.8, 937, 483.2, 937, 480.9, 934.7, 480.9, 911];
      k.prism(F, 299.2, 315.4, 'esb', { t: 1.2 }); k.cap(F, 315.4, 'gravel'); var G = L.grow(F, -1.25); k.prism(G, 315.4, 320.2, 'esb1', { t: 0.4, fl: 1 }); k.cap(G, 320.2, 'gravel'); k.cornice(G, 320.2, [[0.1, -0.5], [0.4, 0], [0.4, 1.2], [0, 1.2], [0, 0]], 'esbStone');
      k.flood = [W, 1.8, 1.0, 320, 337];
      var H = [488.5, 912.9, 517.5, 912.9, 519.6, 915, 519.6, 931, 517.5, 933.3, 488.5, 933.3, 486.4, 931, 486.4, 915]; k.prism(H, 320.2, 327.7, 'esb1', { t: 0.8 }); k.cap(H, 327.7, 'gravel'); k.parapet(H, 327.7, 0.7, 'esbStone');
      var J = [492.4, 914.3, 513.3, 914.3, 513.3, 931.7, 492.4, 931.7]; k.prism(J, 327.7, 336.2, 'esbMast', { t: 1.2, e: 0.6 }); k.cap(J, 336.2, 'gravel'); k.cornice(J, 335.4, [[0, 0], [0.3, 0.3], [0.3, 0.9], [0, 0.9]], 'steel');
      // the mooring mast: a round tower of glass and metal with four winged buttresses at its corners, and the dome of the 102nd floor
      k.flood = [W, 1.5, 0.9, 336, 372]; k.lathe(CX, CZ, [[5.3, 336.2], [5.15, 369]], 20, 'esbMast', { win: 2.1 * 16 });
      for (var a = 0; a < 4; a++) {
        k.at(CX, CZ, Math.PI / 4 + a * Math.PI / 2); var pr = [[0.9, 336.2, 9.6], [0.9, 341.5, 9.4], [0.8, 347.5, 8.2], [0.7, 354, 6.7], [0.6, 361, 5.7], [0.5, 368, 5.2]];
        for (var j = 0; j + 1 < pr.length; j++) { var p = pr[j], q = pr[j + 1]; k.quad([-p[0], p[1], p[2]], [p[0], p[1], p[2]], [q[0], q[1], q[2]], [-q[0], q[1], q[2]], 'steel'); k.quad([p[0], p[1], p[2]], [p[0], p[1], 3], [q[0], q[1], 3], [q[0], q[1], q[2]], 'steel'); k.quad([-p[0], p[1], 3], [-p[0], p[1], p[2]], [-q[0], q[1], q[2]], [-q[0], q[1], 3], 'steel'); }
      } k.at();
      k.lathe(CX, CZ, [[5.15, 369], [5.9, 369.4], [5.9, 370.6], [5.5, 370.6]], 20, 'steel'); k.lathe(CX, CZ, [[5.0, 370.6], [5.0, 373.4]], 20, 'glowwhite'); k.lathe(CX, CZ, [[5.4, 373.4], [5.4, 374.2], [4.6, 374.6], [4.5, 376.8], [4.7, 377], [4.7, 377.5], [3.9, 379], [2.9, 380.6], [1.9, 381.6], [1.6, 383]], 20, 'steel');
      k.flood = [W, 0.7, 0.5, 383, 443]; k.lathe(CX, CZ, [[1.55, 383], [1.5, 396], [1.75, 396], [1.75, 397], [1.3, 397], [1.25, 409], [1.5, 409], [1.5, 410], [0.95, 410], [0.9, 421], [1.1, 421], [1.1, 421.8], [0.5, 421.8], [0.42, 434], [0.2, 434], [0.16, 443.2], [0, 443.4]], 8, 'steel');
      [386, 390, 394, 400, 404, 408, 413, 417].forEach(function (y) { k.lathe(CX, CZ, [[1.3, y], [2.1, y + 0.1], [2.1, y + 0.6], [1.3, y + 0.7]], 8, 'darkmetal'); }); k.flood = null; k.lathe(CX, CZ, [[0, 443.2], [0.35, 443.6], [0, 444]], 6, 'red');
      k.solid(503.1, 923, 64.2, 29.1, 0, 25.2); k.solid(428.4, 938, 10.5, 11, 0, 16.1);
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
      k.flood = ['#fff4e2', 0.3, 0.45, 204, 280];
      k.prism([X - 9, z0, X + 9, z0, X + 9, z1, X - 9, z1], 204.2, 214.5, 'chr', { t: 0.6 }); k.cap([X - 9, z0, X + 9, z0, X + 9, z1, X - 9, z1], 214.5, 'nirosta'); k.prism([x0, Z - 9.4, x1, Z - 9.4, x1, Z + 9.4, x0, Z + 9.4], 204.2, 214.5, 'chr', { t: 0.4, sides: [1, 3] });
      k.prism([X - 11.3, Z - 11.3, X + 11.3, Z - 11.3, X + 11.3, Z + 11.3, X - 11.3, Z + 11.3], 204.2, 226, 'chrSide', { t: 0.5 }); k.cap([X - 11.3, Z - 11.3, X + 11.3, Z - 11.3, X + 11.3, Z + 11.3, X - 11.3, Z + 11.3], 226, 'nirosta');
      TIERS.forEach(function (t, i) { crown(k, t, i); });
      k.flood = ['#fff4e2', 0.6, 0.3, 270, 319]; k.lathe(X, Z, [[3.4, 271], [2.75, 277], [2.05, 283], [1.35, 290], [0.75, 299], [0.36, 309], [0.12, 317.5], [0, 318.9]], 4, 'nirosta', { flat: true, turn: Math.PI / 4 });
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
      k.poly(O.map(function (p) { return [p[0], p[1], d]; }), 'nirosta', { n: [0, 0, 1] });
      // a rolled edge that catches the light, and the vault going back to the next arch
      for (j = 0; j < n; j++) {
        var a = O[j], b = O[j + 1], m = L.norm([b[1] - a[1], a[0] - b[0], 0]), i0; var e = 0.35;
        var pa = [a[0] - Math.cos(Math.PI * j / n) * e, a[1] - Math.sin(Math.PI * j / n) * e], pb = [b[0] - Math.cos(Math.PI * (j + 1) / n) * e, b[1] - Math.sin(Math.PI * (j + 1) / n) * e];
        k.quad([a[0], a[1], d + 0.28], [a[0], a[1], back], [b[0], b[1], back], [b[0], b[1], d + 0.28], 'nirosta', { n: m }); k.quad([a[0], a[1], d + 0.28], [b[0], b[1], d + 0.28], [pb[0], pb[1], d + 0.28], [pa[0], pa[1], d + 0.28], 'nirosta', { n: [0, 0, 1] });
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
  S('wtc', { bay: 1.52, fh: 4.02, w: 1.48, h: 3.4, sill: 0.42, n: 1, mw: 0.04, dep: 0.03, px: 1, py: 1, fr: 0.03, span: 1, tex: 'stucco', wall: '#a9b7c0', sp: '#7d929f', mu: '#8fa3b0', gl: '#d6e8f4', f0: 0.36, bl: 0.1, e: 0, rough: 0.2, metal: 0.8, grit: 0.25, lit: 0.9 });
  S('wtcEdge', { kind: 0, tex: 'stucco', wall: '#d3dade', rough: 0.18, metal: 1, grit: 0.15 });
  S('wtcFin', { kind: 2, bay: 1.52, fh: 4.0, h: 0.22, w: 1, mw: 0.5, tex: 'stucco', wall: '#a9bac4', sp: '#5f7380', mu: '#dfe8ed', rough: 0.25, metal: 0.7, grit: 0.25, e: 0 });
  S('wtcDark', { kind: 0, tex: 'stucco', wall: '#31383d', rough: 0.4, metal: 0.5, grit: 0.3 });
  var WX = 379.8, WZ = 5491.3, H1 = 57, H2 = 417, q = 32.6;
  L.add('worldTrade', {
    x: WX, z: WZ, near: 260, high: 60, cut: [[379.7, 5491.2, 3]],
    shell: function (k) {
      var b = [[-q, -q], [q, -q], [q, q], [-q, q]], t = [[0, -q], [q, 0], [0, q], [-q, 0]], i;
      k.flood = ['#cfe2ff', 0.75, 0.25, 0, 57]; k.prism([WX - q, WZ - q, WX + q, WZ - q, WX + q, WZ + q, WX - q, WZ + q], 0, H1, 'wtcFin'); k.flood = null;
      // eight tall triangles: the square at the foot turns through 45 degrees on its way up
      for (i = 0; i < 4; i++) {
        var a = b[i], c = b[(i + 1) % 4], m = t[i], n = t[(i + 1) % 4], P = function (p, y) { return [WX + p[0], y, WZ + p[1]]; };
        k.seed = 11 + i; k.poly([P(c, H1), P(a, H1), P(m, H2)], 'wtc', { win: true, v: H1 }); k.poly([P(c, H1), P(m, H2), P(n, H2)], 'wtc', { win: true, v: H1 });
        edge(k, P(a, H1), P(m, H2)); edge(k, P(c, H1), P(m, H2));
      }
      var top = [WX, WZ - q, WX + q, WZ, WX, WZ + q, WX - q, WZ]; k.cap(top, H2 - 3, 'wtcDark'); k.cornice(top, H2 - 3, [[0, 0], [0.15, 0], [0.15, 4], [-0.6, 4], [-0.6, 0]], 'wtcEdge');
      k.lathe(WX, WZ, [[17.5, 414], [17.5, 419.5]], 24, 'wtcDark'); k.flood = ['#dfe9ff', 1.1, 0.9, 414, 545]; k.lathe(WX, WZ, [[16.2, 420.5], [20.4, 420.5], [20.4, 422], [20.4, 430.6], [16.2, 430.6], [16.2, 420.5]], 28, 'wtcRing', { win: 60 });
      // the mast and the rings that stiffen it
      k.lathe(WX, WZ, [[3.4, 414], [3.2, 440], [2.7, 465], [2.2, 487], [1.7, 505], [1.2, 520], [0.9, 533], [0.9, 536]], 8, 'wtcMast', { flat: true, win: 8 }); [441, 453, 465, 477, 489, 501, 512, 522].forEach(function (y, j) { var r = 4.3 - j * 0.36; k.lathe(WX, WZ, [[r - 0.7, y], [r, y], [r, y + 0.8], [r - 0.7, y + 0.8]], 10, 'wtcEdge'); });
      for (i = 0; i < 8; i++) { var an = i * Math.PI / 4 + 0.39; k.tube([[WX + Math.sin(an) * 17, 421, WZ + Math.cos(an) * 17], [WX + Math.sin(an) * 2.6, 464, WZ + Math.cos(an) * 2.6]], 0.11, 3, 'wtcEdge'); }
      k.flood = null; k.lathe(WX, WZ, [[0.9, 536], [1.0, 536.4], [1.0, 540.2], [0, 541.3]], 8, 'glowwhite');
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
  S('wtcRing', { kind: 2, bay: 1, fh: 1.4, h: 0.5, w: 1, mw: 0.12, sp: '#56626a', tex: 'stucco', wall: '#c4ccd0', mu: '#e6ebee', rough: 0.35, metal: 0.6, grit: 0.2 });
  S('wtcMast', { kind: 2, bay: 0.25, fh: 1.6, h: 0.4, w: 1, mw: 0.02, sp: '#8d979c', tex: 'stucco', wall: '#c4ccd0', mu: '#e6ebee', rough: 0.35, metal: 0.6, grit: 0.2 });
  function edge(k, a, b) { k.tube([a, b], 0.35, 4, 'wtcEdge'); }
})();
