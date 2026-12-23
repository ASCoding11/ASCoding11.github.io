/*
 * Fronts by which one knows a street between 14th and 34th, set before the city's own buildings (no cut): the taxi garages and tyre shops by the river, the cinema and the art school
 * on 23rd Street. The fronts are [from, to, metres from the street's middle, height] along a street, measured with tools/landmarks/chelsea-fronts.py: run it again when the tiles
 * change. Below that two buildings: the hospital's glass tower on the East River and the pavilion at 34th Street and Eighth Avenue. (Plants, curry houses, wholesalers: js/city/shops.js.)
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, D = L.D, PI = Math.PI, P0 = { plain: true }, PN = { plain: true, top: null }, U = { plain: true, under: true };
  // a line along a street's middle: its start and direction; side 1 is on the right hand of whoever walks along it. Puts the frame on a front, +z to the street
  function line(x0, z0, x1, z1) {
    var l = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l, dz = (z1 - z0) / l; return function (k, f, side) { var m = (f[0] + f[1]) / 2, nx = -dz * side, nz = dx * side, x = x0 + dx * m + nx * f[2], z = z0 + dz * m + nz * f[2]; k.at(x, z, Math.atan2(-nx, -nz)); return { w: f[1] - f[0], x: x, z: z }; };
  }
  ['Red #a02a20', 'Gold #c08a24', 'Green #22593a', 'Blue #23457a', 'Purple #5a2f66', 'Orange #c05f22', 'Black #1f2022', 'White #d4d1c6', 'Pink #b84a72', 'Yellow #d4a21c', 'Teal #1f6a68'].forEach(function (c) { c = c.split(' '); S('st' + c[0], { kind: 0, tex: 'stucco', wall: c[1], rough: 0.6, grit: 0.45 }); });
  S('stTyre', { kind: 0, tex: 'stucco', wall: '#1b1b1c', rough: 0.95 });

  // ------------------------------------------------------------------ taxi garages and tyre shops of the far West Side
  function garage(id, ln, side, f, name, c, sub, tyres) {
    var p = { m: null, solids: [], at: function (x, z, y) { this.p = [x, z, y]; } }; ln(p, f, side); L.add(id, {
      local: true, x: p.p[0], z: p.p[1], near: 110, high: 8, shell: function (k) {
        var g = ln(k, f, side), n = Math.max(2, Math.round(g.w / 5.5)), b = g.w / n, i; k.box(0, 0.05, g.w - 0.1, 0.22, 0, 1.1, 'st' + c, P0); for (i = 0; i <= n; i++) k.box(Math.max(-g.w / 2 + 0.4, Math.min(g.w / 2 - 0.4, -g.w / 2 + i * b)), 0.08, 0.7, 0.3, 0, 4, 'st' + c, P0); for (i = 0; i < n; i++) k.quad([-g.w / 2 + i * b + 0.7, 0.1, 0.19], [-g.w / 2 + (i + 1) * b - 0.7, 0.1, 0.19], [-g.w / 2 + (i + 1) * b - 0.7, 3.8, 0.19], [-g.w / 2 + i * b + 0.7, 3.8, 0.19], i === 1 ? 'black' : 'lfGate', i === 1 ? P0 : null);
        k.box(0, 0.25, g.w - 0.2, 0.5, 4, 5.3, 'st' + c, U); D.text(k, name, 0, 4.35, 0.52, Math.min(0.75, (g.w - 1) / name.length * 0.95), /Yellow|White/.test(c) ? 'black' : 'white', { t: 1.2 }); k.at();
      },
      detail: function (k) { var g = ln(k, f, side), i, j, x = g.w / 2 - 1.2; D.text(k, sub, -g.w / 2 + 0.7 + sub.length * 0.13, 5.5, 0.3, 0.26, 'neonR', { t: 0.9 }); for (i = 0; i < tyres; i++) for (j = 0; j < 3 + i % 3; j++) k.lathe(x - i * 0.75, 0.75, [[0.16, 0.14 + j * 0.2], [0.32, 0.12 + j * 0.2], [0.35, 0.22 + j * 0.2], [0.32, 0.31 + j * 0.2], [0.16, 0.29 + j * 0.2]], 9, 'stTyre'); k.box(-g.w / 2 + 0.35, 1.3, 0.12, 1.5, 5.2, 6.4, 'st' + (c === 'Yellow' ? 'Black' : 'Yellow'), U); k.at(); }
    });
  }
  garage('taxiGarage', line(-1085, 1511, -840, 1511), -1, [70.8, 111.8, 7.9], 'HACK & SONS TAXI', 'Yellow', 'OFF DUTY FOREVER', 3); garage('taxiGarage2', line(-1085, 1590, -840, 1590), 1, [32, 84.8, 9.8], 'METER RUNNING TAXI CORP.', 'Yellow', 'DRIVERS WANTED', 4);
  garage('autoBody', line(-1085, 1668, -840, 1668), -1, [2.2, 67, 8.2], 'NOBODY LIKE AUTO BODY', 'Blue', 'DENTS WHILE YOU WAIT', 5); garage('flatFix', line(-1085, 1668, -840, 1668), -1, [184.6, 201.8, 8.1], 'FLAT FIXED', 'Red', 'OPEN 25 HOURS', 7);

  // ------------------------------------------------------------------ the cinema on 23rd Street near Eighth, and the art school near Third
  L.add('cinema23', {
    local: true, x: -251, z: 1769, near: 130, high: 12,
    shell: function (k) {
      line(-276, 1752.5, 0, 1752.5)(k, [15.7, 34, 16.4], 1); k.box(0, 0.15, 17.9, 0.3, 4.2, 13.5, 'stRed', P0); k.box(0, 0.2, 17.9, 0.4, 0, 4.2, 'stBlack', P0); k.quad([-7.8, 0.2, 0.42], [7.8, 0.2, 0.42], [7.8, 3.3, 0.42], [-7.8, 3.3, 0.42], 'pvG'); k.box(0, 1.5, 15, 2.9, 3.6, 5, 'stBlack', U); k.box(0, 1.5, 14.6, 3, 3.85, 4.75, 'stScreen', P0);
      D.text(k, 'NOW SHOWING: THE LONG STOPLIGHT', 0, 4.12, 3.03, 0.36, 'black', { t: 1.1 }); D.text(k, 'CHELSEA PICTURES', 0, 9, 0.36, 0.9, 'neonW', { t: 1 }); [-7.6, 7.6].forEach(function (x) { k.box(x, 0.5, 0.35, 0.6, 5.2, 13.8, 'neonR', U); }); k.at();
    },
    detail: function (k) { line(-276, 1752.5, 0, 1752.5)(k, [15.7, 34, 16.4], 1); for (var x = -7.2; x <= 7.3; x += 0.48) { k.box(x, 3.02, 0.1, 0.1, 3.64, 3.74, 'neonY', U); k.box(x, 3.02, 0.1, 0.1, 4.86, 4.96, 'neonY', U); } [-5.6, -3.4, 3.4, 5.6].forEach(function (q, i) { k.box(q, 0.45, 1.3, 0.08, 1, 2.9, 'stGold', P0); k.box(q, 0.5, 1.14, 0.06, 1.08, 2.82, ['stBlue', 'stOrange', 'stPurple', 'stTeal'][i], P0); }); k.at(); }
  });
  S('stScreen', { kind: 4, tex: 'stucco', wall: '#fff3da', sp: '#e2ddd0', glow: 1.4, grit: 0.1 });
  L.add('artSchool', {
    local: true, x: 1276, z: 1738, near: 130, high: 24,
    shell: function (k) {
      [[45.5, 60.6], [60.6, 82.9]].forEach(function (f, i) { line(1205, 1752, 1421, 1752)(k, [f[0], f[1], 14.1], -1); var w = f[1] - f[0]; k.box(0, 0.2, w - 0.2, 0.4, 3.4, 4.9, 'stBlack', U); D.text(k, i ? 'SCHOOL OF LOOKING' : 'GALLERY', 0, 3.85, 0.42, i ? 0.75 : 0.6, 'white', { t: 1.1 }); for (var x = -w / 2 + 2; x < w / 2 - 1; x += 5.6) { k.box(x, 0.75, 0.07, 1.2, 7, 14, 'stRed', U); k.box(x, 0.7, 0.05, 1.4, 14, 14.06, 'black', P0); } }); k.at();
    }
  });

  // ------------------------------------------------------------------ the hospital's glass tower on the East River, 33rd to 34th Street (2018), a sharp prow to the north
  S('lk', { kind: 1, bay: 1.6, fh: 4.6, w: 1.52, h: 3.5, sill: 0.95, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.04, tex: 'stucco', wall: '#a9b6bd', mu: '#c3ccd0', gl: '#a9c6d6', f0: 0.3, bl: 0.35, lit: 1.2, e: 0.2, rough: 0.35, grit: 0.25 }); S('lkP', { kind: 0 }, 'lk'); S('lkG', { fh: 9, bay: 3.2, w: 3.1, h: 8.6, sill: 0.2, px: 1, py: 3, bl: 0, lit: 3 }, 'lk');
  S('ts', { kind: 1, bay: 2.9, fh: 3.75, w: 1.7, h: 1.75, sill: 1, n: 2, dep: 0.15, px: 1, py: 1, tex: 'brickbuff', wall: '#b9b6ab', mu: '#6b7072', bl: 0.5, lit: 1.3, e: 0.8 }); S('tsP', { kind: 0 }, 'ts');
  var KP = [1708.8, 997, 1724.2, 997, 1724.3, 991.7, 1781.7, 991.8, 1776, 968.1, 1771.1, 941.8, 1767.1, 906.3, 1753.7, 906.3, 1753.6, 899.7, 1737.8, 905.5, 1708.8, 905.5], TP = [1666.7, 997.2, 1666.8, 1030.6, 1720, 1030.3, 1720.2, 1041.8, 1740.1, 1041.7, 1740.1, 1030.2, 1770.5, 1030.1, 1770.3, 991.5, 1724.2, 991.7, 1724.1, 997];
  L.add('hospitalTower', {
    x: 1742, z: 975, near: 220, high: 110, cut: [[1751.7, 950.2, 3], [1717.8, 1023.3, 3]],
    shell: function (k) {
      k.prism(KP, 0, 9, 'lkG', { fl: 1 }); k.prism(KP, 9, 100, 'lk', { fl: 20 }); D.band(k, KP, 8.8, 'lkP', 0.4); D.band(k, KP, 53, 'lkP', 0.35); k.cap(KP, 100, 'gravel'); k.parapet(KP, 100, 2.4, 'lkP'); k.prism(k.rect(1716, 912, 1752, 984), 100, 110, 'lkP', { top: 'gravel' }); k.prism(TP, 0, 6, 'lkG', { fl: 1 }); k.prism(TP, 6, 71, 'ts', { fl: 17 }); k.cap(TP, 71, 'gravel'); k.parapet(TP, 71, 1, 'tsP'); k.prism(k.rect(1690, 1000, 1750, 1026), 71, 75.4, 'tsP', { top: 'gravel' });
    },
    detail: function (k) { k.at(1708.8, 951, -PI / 2); k.box(0, 2.5, 26, 5, 5, 5.5, 'lkP', U); D.text(k, 'EMERGENCY', 0, 5.75, 4.9, 0.9, 'neonR', { t: 1.1 }); [-12, 12].forEach(function (x) { k.box(x, 4.4, 0.4, 0.4, 0, 5, 'lkP', PN); }); k.at(); }
  });

  // ------------------------------------------------------------------ the low pavilion at 34th Street and Eighth Avenue: glass, a bright sign, the crowd's corner
  S('pvG', { kind: 1, bay: 2.8, fh: 5, w: 2.7, h: 4.4, sill: 0.3, n: 1, dep: 0.08, px: 1, py: 2, fr: 0.06, tex: 'stucco', wall: '#2a2c2e', mu: '#2f3234', bl: 0, lit: 5, e: 0.15, rough: 0.4 }); S('pvP', { kind: 0 }, 'pvG');
  L.add('eighth34', {
    local: true, x: -250, z: 916, near: 130, high: 7, cut: [[-250, 916, 4]], shell: function (k) { var P = k.rect(-260.8, 901.6, -244.7, 945.2); k.prism(P, 0, 5, 'pvG', { fl: 1 }); k.prism(P, 5, 6.4, 'pvP', { top: 'gravel' }); D.band(k, P, 4.9, 'stRed', 0.3); k.at(-260.8, 923.4, -PI / 2); D.text(k, 'DOUGH & BEHOLD', -9, 5.35, 0.1, 0.72, 'neonY', { t: 1.1 }); D.text(k, 'SPORTS THING', 11, 5.35, 0.1, 0.72, 'neonR', { t: 1.1 }); k.at(-252.75, 901.6, PI); D.text(k, 'DOUGH & BEHOLD', 0, 5.35, 0.1, 0.7, 'neonY', { t: 1.1 }); k.at(); },
    detail: function (k) { k.at(-260.8, 923.4, -PI / 2); [-14, 3, 15].forEach(function (x) { k.quad([x - 1, 0.12, 0.05], [x + 1, 0.12, 0.05], [x + 1, 2.9, 0.05], [x - 1, 2.9, 0.05], 'door'); k.box(x, 0.7, 3, 1.4, 3, 3.15, 'pvP', U); }); k.at(); }
  });
})();
