/*
 * By hand, after the lists of the Garment District and Chelsea (garmenttall.js, chelseatall.js): what their one line each can't say. How: O.more in eastside.js.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, O = RP.East;

  // ------------------------------------------------------------------ 42 West 33rd (2016): 41 storeys of flats on a foot of six; the City's model has foot and tower as two buildings, so it cuts both
  RP.EastData.hs33w42 = { c: [399.1, 986.4], f: 41, y: 2016, a: '42 West 33rd', t: [[0, 24, [379.2, 969.7, 379.7, 980.5, 387.1, 1001.5, 409.6, 1001.5, 409.6, 969.7]], [24, 137, [379.9, 976.6, 386.8, 995.5, 409.6, 995.5, 409.6, 976.6]], [137, 142, [389.9, 978.9, 389.9, 992.1, 405.1, 992.1, 405.1, 978.9]]], s: [['n', 394.4, 969.7, 30.4, 15, 6, 0]] };
  O.towers({ hs33w42: 'g #868d91 #5d666a #c4cfd3 | Glass 5 | flats' });
  L.by.hs33w42.cut.push([398, 984.5, 1]);

  var S = L.style, V = RP.Villages, P0 = { plain: true };
  function rect(k, x, y, w, h, z, s) { return V.pane(k, [x - w / 2, y, x + w / 2, y, x + w / 2, y + h, x - w / 2, y + h], z, s); }
  // a sloping coping from one point of a front to the next: its face, its top
  function rake(k, a, b, t, s) { k.quad([a[0], a[1] - t, 0.22], [b[0], b[1] - t, 0.22], [b[0], b[1], 0.22], [a[0], a[1], 0.22], s, P0); k.quad([a[0], a[1], 0.22], [b[0], b[1], 0.22], [b[0], b[1], -0.5], [a[0], a[1], -0.5], s, P0); }

  // ------------------------------------------------------------------ the Church of the Holy Innocents (Patrick Keely, 1870), 128 West 37th: dark brownstone striped with buff, three deep doors, a great pointed window; its red rectory beside it
  S('goBr', { kind: 0, tex: 'stone', wall: '#514142', jh: 0.42, jw: 0.95, rough: 0.9 }); S('goBf', { kind: 0, tex: 'stone', wall: '#9c8d75', jh: 0, jw: 0, rough: 0.85 }); S('goGl', { kind: 0, tex: 'stucco', wall: '#1d2124', rough: 0.25, f0: 0.08, grit: 0.1 });
  S('goWd', { kind: 0, tex: 'stucco', wall: '#7a4d24', rough: 0.6 }); S('goSide', { kind: 0, tex: 'brick', wall: '#5e4038' }); S('goSl', { kind: 0, tex: 'stucco', wall: '#3d4044', rough: 0.8 }); S('goSaint', { kind: 0, tex: 'stucco', wall: '#c9bfa8' });
  S('goRed', { kind: 1, bay: 2.6, fh: 3.7, w: 1.1, h: 2, sill: 0.9, n: 1, px: 1, py: 2, dep: 0.2, tex: 'brick', wall: '#63352f', mu: '#2f2c2a', bl: 0.3, lit: 1 }); S('goRedP', { kind: 0 }, 'goRed');
  L.add('holyInnocents37', { local: true, x: 117, z: 662, near: 150, high: 27, cut: [[118.3, 659.5, 1.5], [105.6, 656.7, 1.5]],
    shell: function (k) {
      var x0 = 110.3, x1 = 131.8, z0 = 646.2, z1 = 677.2, a = 115.3, b = 126.8, i, l, m; k.prism([x0, z0 + 0.4, x1, z0 + 0.4, x1, z1, x0, z1], 0, 11.6, 'goSide', { sides: [1, 2, 3] }); k.prism([a, z0 + 0.4, b, z0 + 0.4, b, z1, a, z1], 11.6, 17.9, 'goSide', { sides: [1, 2, 3] });
      k.quad([x1, 11.6, z1], [x1, 11.6, z0 + 0.4], [b, 15, z0 + 0.4], [b, 15, z1], 'goSl'); k.quad([x0, 11.6, z0 + 0.4], [x0, 11.6, z1], [a, 15, z1], [a, 15, z0 + 0.4], 'goSl');
      var c = (a + b) / 2; k.quad([b, 17.9, z1], [b, 17.9, z0 + 0.4], [c, 24, z0 + 0.4], [c, 24, z1], 'goSl'); k.quad([a, 17.9, z0 + 0.4], [a, 17.9, z1], [c, 24, z1], [c, 24, z0 + 0.4], 'goSl');
      V.front(k, [x0, z1], [x1, z1]); k.poly([[0, 11.6, 0], [21.5, 11.6, 0], [16.5, 15, 0], [5, 15, 0]], 'goSide'); k.poly([[5, 15, 0], [16.5, 15, 0], [16.5, 17.9, 0], [10.75, 24, 0], [5, 17.9, 0]], 'goSide');
      l = V.front(k, [x1, z0], [x0, z0]); m = l / 2; k.poly([[0, 0, 0], [l, 0, 0], [l, 12, 0], [m + 5.75, 15.8, 0], [m - 5.75, 15.8, 0], [0, 12, 0]], 'goBr'); k.poly([[m - 5.75, 15.8, 0], [m + 5.75, 15.8, 0], [m + 5.75, 18.4, 0], [m, 24.7, 0], [m - 5.75, 18.4, 0]], 'goBr'); k.poly([[m + 5.75, 15.8, -0.5], [m - 5.75, 15.8, -0.5], [m - 5.75, 18.4, -0.5], [m, 24.7, -0.5], [m + 5.75, 18.4, -0.5]], 'goBr');
      rake(k, [m - 5.75, 18.4], [m, 24.7], 0.4, 'goBf'); rake(k, [m, 24.7], [m + 5.75, 18.4], 0.4, 'goBf'); rake(k, [0, 12], [m - 5.75, 15.8], 0.4, 'goBf'); rake(k, [m + 5.75, 15.8], [l, 12], 0.4, 'goBf'); k.box(m, -0.1, 0.22, 0.22, 24.6, 26.8, 'goBf', P0); k.box(m, -0.1, 1.3, 0.2, 25.7, 25.95, 'goBf', P0);
      [[m - 5.6, 1.15, 18.6, 22.6], [m + 5.6, 1.15, 18.6, 22.6], [0.55, 1, 12.2, 15.6], [l - 0.55, 1, 12.2, 15.6]].forEach(function (p) { V.slab(k, p[0] - p[1] / 2, p[0] + p[1] / 2, 0, p[2], 0.6, 'goBr'); V.pinnacle(k, p[0], 0.05, p[1] * 0.95, p[2] - 0.2, p[2] + (p[3] - p[2]) * 0.45, p[3], 'goBf'); });
      [[8.6, 0.35], [12.2, 0.35], [18.3, 0.35]].forEach(function (y, j) { V.slab(k, j < 2 ? 0 : m - 5, j < 2 ? l : m + 5, y[0], y[0] + y[1], 0.2, 'goBf', { under: true, noEnds: true }); });
      V.pane(k, V.pointed(m, 1.4, 3.3, 2.7, 6), 0.1, 'goGl'); [3, l - 3].forEach(function (x) { V.pane(k, V.pointed(x, 1.1, 2.5, 2.4, 5), 0.1, 'goGl'); V.pane(k, V.pointed(x, 9.1, 1.9, 0.6, 5), 0.05, 'goGl'); }); V.pane(k, V.pointed(m, 12.8, 4.1, 1.7, 7), 0.05, 'goGl');
      V.hood(k, m, 4.1, 3.3, 0.75, 0.42, 'goBf', 6); [3, l - 3].forEach(function (x) { V.hood(k, x, 3.5, 2.5, 0.6, 0.38, 'goBf', 5); V.hood(k, x, 9.7, 1.9, 0.42, 0.25, 'goBf', 5); }); V.hood(k, m, 14.5, 4.1, 0.6, 0.3, 'goBf', 7);
      k.at(); k.solid(121.05, 661.9, 10.75, 15.3, 0, 12);
      // the rectory
      k.prism([101.5, 646.2, 107, 646.2, 107, 667.7, 101.5, 667.7], 0, 17.2, 'goRed', { each: function (s) { return s === 0 ? { s: 'goRed' } : { s: 'goRedP' }; } }); k.cap([101.5, 646.2, 107, 646.2, 107, 667.7, 101.5, 667.7], 17.2, 'gravel'); k.prism([107, 647.2, 110.3, 647.2, 110.3, 676, 107, 676], 0, 4.7, 'goRedP', { top: 'gravel' });
      k.solid(104.25, 656.95, 2.75, 10.75, 0, 17); l = V.front(k, [107, 646.2], [101.5, 646.2]); V.slab(k, 0, l, 16.5, 17.5, 0.45, 'goBf', { under: true }); [3.9, 7.5, 11.2, 14.9].forEach(function (y) { V.slab(k, 0, l, y, y + 0.22, 0.1, 'goBf', { noEnds: true }); }); k.at();
    },
    detail: function (k) {
      var l = V.front(k, [131.8, 646.2], [110.3, 646.2]), m = l / 2, i, y;
      // the piers are striped: one block of buff, one of brown
      [[m - 5.6, 1.15, 18.2], [m + 5.6, 1.15, 18.2], [0.55, 1, 11.8], [l - 0.55, 1, 11.8]].forEach(function (p) { for (y = 0.2, i = 0; y < p[2]; y += 0.92, i++) V.slab(k, p[0] - p[1] / 2 - 0.05, p[0] + p[1] / 2 + (i % 2 ? 0.05 : 0.22), y, y + 0.5, 0.66, 'goBf', { under: true }); });
      // doors in their arches, steps, small lights between
      [[m, 3.3, 1.4, 2.6], [3, 2.5, 1.1, 2.3], [l - 3, 2.5, 1.1, 2.3]].forEach(function (d) { [-1, 1].forEach(function (s) { rect(k, d[0] + s * d[1] * 0.2, d[2], d[1] * 0.37, 2.2, 0.14, 'goWd'); V.slab(k, d[0] + s * (d[1] / 2 + 0.3) - 0.14, d[0] + s * (d[1] / 2 + 0.3) + 0.14, d[2], d[2] + d[3], 0.55, 'goBf'); V.slab(k, d[0] + s * (d[1] / 2 + 0.3) - 0.24, d[0] + s * (d[1] / 2 + 0.3) + 0.24, d[2] + d[3], d[2] + d[3] + 0.25, 0.62, 'goBf', { under: true }); }); V.slab(k, d[0] - d[1] / 2, d[0] + d[1] / 2, d[2] + 2.25, d[2] + 2.5, 0.2, 'goWd'); V.tracery(k, d[0], d[2] + 2.5, d[1] * 0.92, 0.1, 2, 0.16, 'goBr', 0.1);
        var n = Math.round(d[2] / 0.18); for (i = 0; i < n; i++) V.slab(k, d[0] - d[1] / 2 - 0.3, d[0] + d[1] / 2 + 0.3, i * d[2] / n, (i + 1) * d[2] / n, 0.55 + (n - i) * 0.28, 'goBr'); });
      [m - 3.45, m + 3.45].forEach(function (x) { V.pane(k, V.pointed(x, 2.6, 0.8, 1.7, 4), 0.05, 'goGl'); V.hood(k, x, 4.3, 0.8, 0.28, 0.2, 'goBf', 4); V.slab(k, x - 0.6, x + 0.6, 2.35, 2.6, 0.2, 'goBf'); });
      function quat(x, y, r) { V.disc(k, x, y, r, 0.08, 'goBf', 4); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (q) { V.disc(k, x + q[0] * r * 0.55, y + q[1] * r * 0.55, r * 0.6, 0.1, 'goBf', 10); V.disc(k, x + q[0] * r * 0.55, y + q[1] * r * 0.55, r * 0.32, 0.12, 'goBr', 8); }); }
      quat(m - 3.4, 7.4, 0.55); quat(m + 3.4, 7.4, 0.55); quat(m - 3.9, 17.1, 0.42); quat(m + 3.9, 17.1, 0.42); quat(3.3, 12.95, 0.32); quat(l - 3.3, 12.95, 0.32);
      for (i = -2; i <= 2; i++) { V.pane(k, V.pointed(m + i * 1.85, 9.1, 0.85, 1.35, 4), 0.05, 'goGl'); V.hood(k, m + i * 1.85, 10.45, 0.85, 0.32, 0.2, 'goBf', 4); [-1, 1].forEach(function (s) { V.slab(k, m + i * 1.85 + s * 0.58 - 0.14, m + i * 1.85 + s * 0.58 + 0.14, 9, 10.45, 0.18, 'goBf'); }); }
      V.tracery(k, m, 12.8, 3.95, 1.7, 3, 0.12, 'goBf', 0.13); [3, l - 3].forEach(function (x) { V.tracery(k, x, 9.1, 1.8, 0.6, 2, 0.1, 'goBf', 0.09); }); V.slab(k, m - 2.8, m + 2.8, 12.55, 12.8, 0.3, 'goBf', { under: true });
      // three saints in the gable
      [[m, 1.25, 1.6], [m - 1.75, 0.9, 0.95], [m + 1.75, 0.9, 0.95]].forEach(function (n) { V.pane(k, V.pointed(n[0], 18.9, n[1], n[2] * 0.75, 4), 0.05, 'goGl'); V.hood(k, n[0], 18.9 + n[2] * 0.75, n[1], 0.3, 0.3, 'goBf', 4); k.lathe(n[0], 0.2, [[0.24 * n[2] / 1.6 + 0.05, 18.9], [0.2, 18.9 + n[2] * 0.5], [0.24, 18.9 + n[2] * 0.72], [0.07, 18.9 + n[2] * 0.8], [0.13, 18.9 + n[2] * 0.92], [0, 18.9 + n[2]]], 8, 'goSaint'); });
      V.sign(k, 4.6, 5.9, 2, 3.4, 0.75, 'goBr', 'HOLY INNOCENTS', 'goBf', { h: 0.16, z0: 0.6 }); k.at();
    } });

  // ------------------------------------------------------------------ Engine Company 26, 220 West 37th: a red iron foot, two storeys of pale brick, a heavy black cornice
  S('goEb', { kind: 0, tex: 'brick', wall: '#8b6650' }); S('goEr', { kind: 0, tex: 'stucco', wall: '#6f1d20', rough: 0.55 }); S('goEd', { kind: 0, tex: 'stucco', wall: '#7f2427', rough: 0.6 }); S('goEk', { kind: 0, tex: 'stucco', wall: '#1b1b1c', rough: 0.7 }); S('goEg', { kind: 0, tex: 'stucco', wall: '#b99548', metal: 0.4, rough: 0.5 }); S('goEs', { kind: 0, tex: 'stone', wall: '#5b4038' });
  S('goEw', { kind: 1, bay: 1.3, fh: 2.6, w: 1.24, h: 2.5, sill: 0.05, n: 1, px: 1, py: 2, dep: 0.04, fr: 0.06, tex: 'stucco', wall: '#1f1f20', mu: '#232325', bl: 0.35, lit: 1.2, e: 0.4 });
  L.add('engine26', { local: true, x: -96.8, z: 659, near: 110, high: 14, cut: [[-96.8, 658.9, 1.5]],
    shell: function (k) {
      var P = [-100.8, 645.3, -92.8, 645.3, -92.8, 672.6, -100.8, 672.6]; k.prism(P, 0, 13, 'goEb'); k.cap(P, 13, 'gravel'); k.solid(-96.8, 658.95, 4, 13.65, 0, 13); var l = V.front(k, [-92.8, 645.3], [-100.8, 645.3]), m = l / 2; V.slab(k, 0, l, 0, 4.8, 0.14, 'goEr'); V.slab(k, -0.05, l + 0.05, 4.8, 5.1, 0.45, 'goEr', { under: true }); V.slab(k, 0, l, 11.9, 12.8, 0.2, 'goEk', { under: true }); V.slab(k, -0.15, l + 0.15, 12.8, 13.3, 0.8, 'goEk', { under: true });
      rect(k, m, 0.1, 3.7, 3.9, 0.17, 'goEd'); [1.55, m, l - 1.55].forEach(function (x) { [5.6, 9.1].forEach(function (y) { rect(k, x, y, 1.3, 2.4, 0.03, 'goEw'); }); }); k.at();
    },
    detail: function (k) {
      var l = V.front(k, [-92.8, 645.3], [-100.8, 645.3]), m = l / 2, i, j; [0.2, m - 2.1, m + 2.1, l - 0.2].forEach(function (x) { V.slab(k, x - 0.18, x + 0.18, 0, 4.8, 0.32, 'goEr'); }); for (i = 0; i < 6; i++) for (j = 0; j < 6; j++) V.slab(k, m - 1.75 + i * 0.6, m - 1.25 + i * 0.6, 0.35 + j * 0.62, 0.82 + j * 0.62, 0.22, 'goEr', { z0: 0.17, under: true }); V.slab(k, m - 1.95, m + 1.95, 0, 0.18, 0.25, 'goEg');
      V.sign(k, m - 1.9, m + 1.9, 4.2, 4.7, 0.42, 'goEk', 'ENGINE 26', 'goEg', { h: 0.3 }); rect(k, 1.05, 0.1, 1, 2.4, 0.18, 'goEd'); V.slab(k, l - 1.6, l - 0.6, 2.6, 3.7, 0.22, 'steel');
      [1.55, m, l - 1.55].forEach(function (x) { [5.6, 9.1].forEach(function (y) { V.slab(k, x - 0.82, x + 0.82, y - 0.2, y, 0.16, 'goEs', { under: true }); V.slab(k, x - 0.85, x + 0.85, y + 2.4, y + 2.7, 0.14, 'goEs', { under: true }); }); }); [0.3, l * 0.36, l * 0.64, l - 0.3].forEach(function (x) { V.slab(k, x - 0.14, x + 0.14, 11.6, 12.8, 0.65, 'goEk', { under: true }); }); for (i = 0; i < 26; i++) V.slab(k, 0.1 + i * 0.3, 0.24 + i * 0.3, 12.6, 12.8, 0.6, 'goEk', { under: true });
      V.flag(k, m + 1.4, 7.6, 0.1, 1.7, 1, ['vRed', 'vWhite', 'vRed', 'vWhite', 'vRed'], 1); k.at();
    } });

  // ------------------------------------------------------------------ the Millinery Center Synagogue (H. I. Feldman, 1948), 1025 Sixth Avenue: a plain narrow face of limestone the hat makers built
  S('goM', { kind: 0, tex: 'stone', wall: '#8f8878', jh: 1.1, jw: 2, rough: 0.9 }); S('goMd', { kind: 0, tex: 'stone', wall: '#6f695c', jh: 0, jw: 0 }); S('goMg', { kind: 0, tex: 'stucco', wall: '#20262a', rough: 0.3, f0: 0.08 }); S('goMw', { kind: 0, tex: 'stucco', wall: '#3a261c', rough: 0.6 }); S('goMl', { kind: 0, tex: 'stucco', wall: '#4d5557', rough: 0.6 });
  L.add('millinery', { local: true, x: 248, z: 533, near: 110, high: 12, cut: [[246.4, 532.1, 1.5]],
    shell: function (k) {
      k.prism([238.8, 530, 256.5, 529.9, 256.5, 536, 238.9, 536.2], 0, 11.2, 'goM', { each: function (s) { return s === 1 ? { s: 'goM' } : { s: 'vParty' }; } }); k.cap([238.8, 530, 256.5, 529.9, 256.5, 536, 238.9, 536.2], 11.2, 'gravel'); k.solid(247.7, 533, 8.8, 3.05, 0, 11.2); var l = V.front(k, [256.5, 536], [256.5, 529.9]), m = l / 2;
      rect(k, m, 0.05, 4.3, 2.55, 0.03, 'goMw'); rect(k, m, 3.4, 2.75, 3.7, 0.03, 'goMg'); V.slab(k, m - 2.45, m + 2.45, 2.75, 3.25, 0.5, 'goMd', { under: true }); V.slab(k, 0, l, 7.8, 8.4, 0.12, 'goMd', { under: true }); [m - 1.15, m, m + 1.15].forEach(function (x) { rect(k, x, 8.45, 0.55, 1.5, 0.03, 'goMg'); }); [m - 1.95, m + 1.95].forEach(function (x) { rect(k, x, 4.9, 0.48, 1.7, 0.03, 'goMg'); }); V.slab(k, 0, l, 11, 11.4, 0.08, 'goMd', { under: true }); k.at();
    },
    detail: function (k) {
      var l = V.front(k, [256.5, 536], [256.5, 529.9]), m = l / 2, i, j, a, R = 0.42; V.text(k, 'MILLINERY CENTER SYNAGOGUE', m, 7.95, 0.32 * Math.min(1, 5.6 / V.width('MILLINERY CENTER SYNAGOGUE', 0.32)), 0.15, 'goM'); for (i = 1; i < 6; i++) V.slab(k, m - 2.15 + i * 0.717 - 0.03, m - 2.15 + i * 0.717 + 0.03, 0.05, 2.6, 0.08, 'goEk'); for (i = 0; i < 4; i++) V.slab(k, m - 1.38 + i * 0.92 - 0.04, m - 1.38 + i * 0.92 + 0.04, 3.4, 7.1, 0.1, 'goEk'); for (j = 0; j <= 5; j++) V.slab(k, m - 1.4, m + 1.4, 3.36 + j * 0.74, 3.43 + j * 0.74, 0.1, 'goEk');
      for (j = 0; j < 5; j++) for (i = 0; i < 3; i++) V.disc(k, m - 0.92 + i * 0.92, 3.77 + j * 0.74, 0.2, 0.05, 'goMl', 6); for (i = 0; i < 16; i++) { a = 0.25 + i * (l - 0.5) / 15; if (Math.abs(a - m) > 0.65) { V.disc(k, a, 11.2, 0.15, 0.1, 'goM', 10); V.disc(k, a, 11.2, 0.07, 0.115, 'goMd', 8); } }
      V.disc(k, m, 11.15, 0.62, 0.16, 'goMd', 24); V.disc(k, m, 11.15, 0.52, 0.17, 'goM', 24); for (j = 0; j < 2; j++) for (i = 0; i < 3; i++) { a = Math.PI / 2 + j * Math.PI + i * 2.0944; V.stroke(k, m + Math.cos(a) * R, 11.15 + Math.sin(a) * R, m + Math.cos(a + 2.0944) * R, 11.15 + Math.sin(a + 2.0944) * R, 0.07, 0.19 + j * 0.005, 'goEk'); }
      [0.5, l - 0.5].forEach(function (x) { V.lantern(k, x, 2.1, 0.25, 0.35); }); V.text(k, '1025', 0.5, 1.4, 0.16, 0.05, 'goMd'); k.at();
    } });
})();
