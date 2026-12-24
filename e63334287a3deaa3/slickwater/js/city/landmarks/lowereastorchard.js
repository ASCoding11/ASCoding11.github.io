/*
 * Orchard Street from Delancey to Rivington: the draper's painted loft (130) and the small hotel with the mint-green cornice and two gabled roofs (100). (The stone corner between them, 85 Delancey, is in lowereastdelancey.js.)
 * Outlines and heights: the City's model and the aerial photo; fronts: photographs of 2009 and 2010 (credits/lowereast.md). The painted words are ours. How far the later floors stand back is about a metre's guess.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, E = RP.LowerEast, P0 = { plain: true };
  function flat(k, a, b, y0, y1, z, s) { if (b - a > 0.02 && y1 - y0 > 0.02) k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], s, P0); }
  function on(k, P, i) { var e = V.side(P, i); return V.front(k, e[0], e[1]); }
  // a window under a flat arch: panes between posts, y0..y1 the straight part, r the rise
  function arch(k, x, w, y0, y1, r, n, z, glass, bar, rim) {
    var A = [[x - w / 2, y0, z], [x + w / 2, y0, z]], i, m = 8, t; for (i = 0; i <= m; i++) { t = i / m * 2 - 1; A.push([x - t * w / 2, y1 + r * (1 - t * t), z]); } k.poly(A, glass, { n: [0, 0, 1] });
    for (i = 0; i <= n; i++) { t = i / n * 2 - 1; V.slab(k, x + t * w / 2 - (i ? 0.1 : 0), x + t * w / 2 + (i < n ? 0.1 : 0), y0, y1 + r * (1 - t * t), z + 0.05, bar, { z0: z, top: false }); }
    V.slab(k, x - w / 2, x + w / 2, (y0 + y1) / 2 + 0.1, (y0 + y1) / 2 + 0.2, z + 0.04, bar, { z0: z }); if (rim) for (i = 0; i < m; i++) { t = i / m * 2 - 1; var u = (i + 1) / m * 2 - 1; V.stroke(k, x + t * w / 2, y1 + r * (1 - t * t) + 0.14, x + u * w / 2, y1 + r * (1 - u * u) + 0.14, 0.28, z + 0.12, rim); }
  }
  ['130 Orchard', '100 Orchard'].forEach(function (a) { E.OUT[a] = 1; });
  S('ldG', { kind: 0, tex: 'stucco', wall: '#20262b', rough: 0.25, f0: 0.1 }); S('ldBar', { kind: 0, tex: 'stucco', wall: '#8b8d86' }); S('ldBlue', { kind: 0, tex: 'stucco', wall: '#6d8fb0', rough: 0.8 }); S('ldNavy', { kind: 0, tex: 'stucco', wall: '#2c3a4c', rough: 0.7 }); S('ldRed', { kind: 0, tex: 'brick', wall: '#8a3a32' }); S('ldPlum', { kind: 0, tex: 'stucco', wall: '#3a3048', rough: 0.7 }); S('ldGold', { kind: 0, tex: 'stucco', wall: '#c9a94a', rough: 0.7 });
  S('ldNew', { kind: 1, bay: 2.6, fh: 3, w: 1.5, h: 2.1, sill: 0.5, px: 1, py: 1, dep: 0.12, tex: 'brick', wall: '#6d5448', mu: '#2a2c2e', bl: 0.35, lit: 0.9, e: 0.6 }); S('ldNewP', { kind: 0 }, 'ldNew');

  // ---- 130 Orchard Street: red brick, two rows of wide arches, painted over with the draper's words; a brown brick wing with balconies beside it, more floors behind
  var A = L.wound([1780.15, 3867.3, 1781.5, 3867.1, 1805.3, 3863.9, 1807.5, 3879.9, 1782.3, 3883.3]), N = L.wound([1779.6, 3863.3, 1804.8, 3859.9, 1805.3, 3863.9, 1780.15, 3867.3]), R = L.wound([1782.4, 3867.0, 1804.9, 3864.0, 1807.1, 3879.95, 1784.3, 3883.0]), AH = 14.4, TH = 25.5;
  A = L.wound([1780.15, 3867.3, 1805.3, 3863.9, 1807.5, 3879.9, 1782.3, 3883.3]);
  var AF = V.facing(A, 1765, 3877), NF = V.facing(N, 1765, 3867), RF = V.facing(R, 1765, 3877);
  L.add('leDraper', { local: true, x: 1793, z: 3872, near: 130, high: 26, cut: [[1791.8, 3872.3, 1]], outline: [1779.6, 3863.3, 1804.8, 3859.9, 1807.5, 3879.9, 1782.3, 3883.3],
    shell: function (k) {
      var i, n, l, e; V.body(k, A, AH, { fronts: [AF], s: 'ldRed', par: 0.6 }); l = on(k, A, AF); flat(k, 0, l, 0, AH + 0.6, 0, 'ldRed'); flat(k, 0, l, 3.9, 5.1, 0.03, 'ldBlue'); flat(k, 0, l, AH - 1.0, AH - 0.1, 0.03, 'ldBlue');
      [[N, NF, 0, TH, 4], [R, RF, AH, TH, 0]].forEach(function (q) { k.at(); V.hard(k, q[0], q[2], q[3]); for (i = 0, n = q[0].length / 2; i < n; i++) { l = on(k, q[0], i); if (i === q[1]) { flat(k, 0, l, q[2], q[2] + q[4], 0, 'ldNewP'); k.wall(l, 0, 0, 0, q[2] + q[4], q[3] - 0.7, 'ldNew', { fl: Math.round((q[3] - q[2] - q[4]) / 3) }); flat(k, 0, l, q[3] - 0.7, q[3], 0, 'ldNewP'); } else flat(k, 0, l, q[2], q[3], 0, 'ldNewP'); } k.at(); k.cap(q[0], q[3], 'vTar'); k.parapet(q[0], q[3], 0.8, 'ldNewP', 0.25); });
    },
    detail: [function (k) {
      var l = on(k, A, AF), i, x, w = 2.9, X = [1.85, 5.1, l - 5.1, l - 1.85];
      X.forEach(function (x) { arch(k, x, w, 5.7, 7.9, 0.45, 3, 0.05, 'ldG', 'ldBar', 'ldNavy'); arch(k, x, w, 9.9, 11.9, 0.6, 3, 0.05, 'ldG', 'ldBar', 'ldNavy'); V.text(k, '130', x, 8.75, 0.62, 0.05, 'vWhite', { w: 1.5 }); });
      ['DRAPERIES', 'REMNANTS'].forEach(function (t, j) { var a = l / 2 + (j ? 0.85 : -0.85); for (i = 0; i < t.length; i++) V.text(k, t[i], a, 11.9 - i * 0.74, 0.58, 0.05, j ? 'ldGold' : 'vWhite', { w: 2 }); });
      V.text(k, 'WOOLENS  ABERNATHY & SONS  SILKS', l / 2, AH - 0.78, 0.5, 0.05, 'vWhite', { w: 1.5 }); V.text(k, 'THE WHOLE BLOCK KNOWS OUR FABRICS', l / 2, 4.42, 0.45, 0.05, 'ldNavy', { w: 1.3 });
      V.run(k, 0, l, AH - 0.1, V.crown(0.6, 0.7), 'ldNavy'); for (i = 0; i < 32; i++) { x = 0.12 + i * l / 32; V.slab(k, x, x + 0.26, AH - 0.32, AH, 0.42, 'ldNavy', { under: true }); }
      V.blade(k, l / 2, 5.4, 0.25, 'FABRICS', 0.7, 1, 'ldGold', 'ldNavy', 7.4);
      V.shop(k, 0.1, l / 2 - 0.1, 3.8, { c: 'red', name: 'HATS OF ALL SIZES', aw: 'Red' }, true); V.shop(k, l / 2 + 0.1, l - 0.1, 3.8, { c: 'yellow', name: 'NAPOLI LEATHER' }, true);
      l = on(k, N, NF); V.shop(k, 0.1, l - 0.1, 3.7, { c: 'black', name: 'NO. 132 LOFTS' }, true); for (i = 0; i < 7; i++) { var y = 4 + i * 2.97; V.slab(k, 0.5, l - 0.5, y - 0.12, y, 1.0, 'vBlack', { under: true }); V.rails(k, 0.55, l - 0.55, 0.95, y, 0.95, { gap: 0.4 }); }
    }] });

  // ---- 100 Orchard Street: a tenement of 1879 made into a hotel: red brick, white bands, a mint-green cornice, an orange wooden front; above, new floors in pale brick under two gables
  S('ldT', { kind: 1, bay: 2, fh: 3, w: 0.98, h: 1.85, sill: 0.6, px: 1, py: 2, dep: 0.16, tex: 'brick', wall: '#8b4739', mu: '#d3cfc2', bl: 0.5, lit: 1, e: 0.7 }); S('ldTP', { kind: 0 }, 'ldT'); S('ldBand', { kind: 0, tex: 'stone', wall: '#bdb29c' }); S('ldMint', { kind: 0, tex: 'stucco', wall: '#7fae95', rough: 0.7 }); S('ldWood', { kind: 0, tex: 'stucco', wall: '#a4502a', rough: 0.45, grit: 0.5 }); S('ldWoodD', { kind: 0, tex: 'stucco', wall: '#6e2a22', rough: 0.5 }); S('ldPale', { kind: 1, bay: 2.4, fh: 3, w: 1.6, h: 2.1, sill: 0.4, px: 1, py: 1, dep: 0.12, tex: 'brickbuff', wall: '#a28d74', mu: '#2c2e30', bl: 0.4, lit: 1, e: 0.6 }); S('ldPaleP', { kind: 0 }, 'ldPale');
  var M = L.wound([1797.7, 3987.4, 1817.2, 3985.0, 1818.2, 3993.0, 1798.7, 3995.5]), U = L.wound([1799.2, 3987.2, 1817.2, 3985.0, 1818.2, 3993.0, 1800.2, 3995.3]), MF = V.facing(M, 1785, 3992), UF = V.facing(U, 1785, 3992), MH = 18.6, UH = 24.8, GH = 28.5;
  L.add('leMintInn', { local: true, x: 1809, z: 3990.5, near: 130, high: 28, cut: [[1810.5, 3991.1, 1]], outline: M,
    shell: function (k) {
      var i, n, l; V.body(k, M, MH, { fronts: [MF], s: 'vParty', par: 0.1 }); l = on(k, M, MF); flat(k, 0, l, 0, 4.1, 0, 'ldWoodD'); k.wall(l, 0, 0, 0, 4.1, MH - 1.1, 'ldT', { n: 4, fl: 4 }); flat(k, 0, l, MH - 1.1, MH, 0, 'ldTP'); k.at(); V.hard(k, U, MH, UH);
      for (i = 0, n = 4; i < n; i++) { l = on(k, U, i); if (i === UF) k.wall(l, 0, 0, 0, MH, UH, 'ldPale', { n: 3, fl: 2 }); else flat(k, 0, l, MH, UH, 0, 'ldPaleP'); }
      // two gabled roofs, the ridge going back from the street, a flat part between them
      l = on(k, U, UF); var B = Math.hypot(18, 2.2); k.quad([0, UH, -B], [l, UH, -B], [l, UH, 0], [0, UH, 0], 'vTar', { n: [0, 1, 0] }); [[0, -5.6], [-B + 5.6, -B]].forEach(function (z) {
        k.quad([0, UH, z[1]], [0, UH, z[0]], [l / 2, GH, z[0]], [l / 2, GH, z[1]], 'vSlate', P0); k.quad([l, UH, z[0]], [l, UH, z[1]], [l / 2, GH, z[1]], [l / 2, GH, z[0]], 'vSlate', P0);
        k.poly([[0, UH, z[0]], [l, UH, z[0]], [l / 2, GH, z[0]]], 'ldPaleP', { n: [0, 0, 1] }); k.poly([[l, UH, z[1]], [0, UH, z[1]], [l / 2, GH, z[1]]], 'ldPaleP', { n: [0, 0, -1] }); });
    },
    detail: [function (k) {
      var l = on(k, M, MF), fh = (MH - 5.2) / 4, i, j, y, x; for (i = 0; i < 4; i++) { y = 4.1 + i * fh; for (j = 0; j < 4; j++) { x = (j + 0.5) * l / 4; V.slab(k, x - 0.66, x + 0.66, y + 0.44, y + 0.58, 0.1, 'ldBand', { under: true }); V.slab(k, x - 0.68, x + 0.68, y + 2.5, y + 2.78, 0.1, 'ldBand', { under: true }); }
        flat(k, 0, l, y + 2.55, y + 2.72, 0.02, 'ldBand'); flat(k, 0, l, y + 0.47, y + 0.58, 0.02, 'ldBand'); if (i) { V.slab(k, l / 4 - 0.1, l * 0.75 + 0.1, y + 0.25, y + 0.33, 0.62, 'vBlack', { under: true }); V.rails(k, l / 4 - 0.08, l * 0.75 + 0.08, 0.6, y + 0.33, 0.85, { gap: 0.22 }); } }
      flat(k, 0, l, MH - 1.1, MH - 0.35, 0.05, 'ldMint'); for (i = 0; i < 9; i++) { x = 0.1 + i * (l - 0.42) / 8; V.slab(k, x, x + 0.22, MH - 1.0, MH - 0.35, 0.42, 'ldMint', { under: true }); } V.run(k, 0, l, MH - 0.35, V.crown(0.55, 0.62), 'ldMint');
      // the wooden front: a deep cornice, two bay windows, three doors
      flat(k, 0.2, l - 0.2, 0, 3.4, 0.04, 'ldWood'); V.run(k, 0.05, l - 0.05, 3.45, V.crown(0.6, 0.75), 'ldWood'); for (i = 0; i < 4; i++) { x = 0.1 + i * (l - 0.45) / 3; V.slab(k, x, x + 0.25, 2.95, 3.6, 0.6, 'ldWoodD', { under: true }); }
      [[0.45, 2.45], [l - 2.45, l - 0.45]].forEach(function (q) { V.slab(k, q[0], q[1], 0, 0.95, 0.5, 'ldWood'); V.slab(k, q[0], q[1], 2.75, 2.95, 0.5, 'ldWood', { under: true }); flat(k, q[0] + 0.08, q[1] - 0.08, 0.95, 2.75, 0.44, 'ldG'); [q[0], q[1] - 0.09, (q[0] + q[1]) / 2 - 0.04].forEach(function (x) { V.slab(k, x, x + 0.09, 0.95, 2.75, 0.5, 'ldWood', { top: false }); }); });
      for (i = 0; i < 3; i++) { x = 2.62 + i * (l - 5.24) / 3; var w = (l - 5.24) / 3; flat(k, x + 0.14, x + w - 0.14, 1.0, 2.2, 0.06, 'ldG'); flat(k, x + 0.1, x + w - 0.1, 2.4, 2.95, 0.06, 'vFace'); V.slab(k, x - 0.05, x + 0.05, 0, 2.95, 0.12, 'ldWoodD', { top: false }); }
      V.disc(k, 0.55, 4.9, 0.42, 0.5, 'vWhite', 14);
      // the terrace on the old roof, the small arched window and balcony in the gable
      l = on(k, M, MF); V.rails(k, 0.1, l - 0.1, -0.15, MH + 0.1, 0.95, { gap: 0.3 }); l = on(k, U, UF); arch(k, l / 2, 1.7, UH + 0.1, UH + 1.5, 0.5, 3, 0.05, 'ldG', 'ldBar', 'ldBand'); V.slab(k, l * 0.22, l * 0.78, UH - 0.12, UH, 0.8, 'vBlack', { under: true }); V.rails(k, l * 0.23, l * 0.77, 0.76, UH, 0.95, { gap: 0.25 }); V.stroke(k, 0, UH + 0.05, l / 2, GH + 0.05, 0.24, 0.1, 'ldBand'); V.stroke(k, l / 2, GH + 0.05, l, UH + 0.05, 0.24, 0.1, 'ldBand');
    }] });
})();
