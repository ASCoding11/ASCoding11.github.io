/*
 * What our city's houses don't have at all on the Bowery and Grand Street (found with tools/landmarks/chelsea-holes.py):
 *   the second building of the New Museum, opened in March 2026: seven floors, 53 m, as high as the first; folded glass with a metal mesh in it, a stair behind clear glass where the two meet,
 *   a three-cornered forecourt where the front folds back at the foot. Size, height and idea from the press; where the folds lie is roughly right, not measured (the laser scan and the newest aerial photo are older)
 *   two lots where the houses came down: 156 to 166 Bowery and the corner of Grand and Mulberry Street (vacant in the City's lots, no footprint any more): a green plywood fence round them
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, P0 = { plain: true };
  S('lsMesh', { kind: 1, bay: 1.5, fh: 4.3, w: 1.45, h: 4.18, sill: 0.04, px: 1, py: 1, fr: 0.03, dep: 0.03, tex: 'stucco', wall: '#8f979b', mu: '#a9b0b3', sp: '#8f979b', gl: '#dfe6ea', bl: 0.55, f0: 0.13, lit: 1.3, e: 0, metal: 0.3, rough: 0.35, grit: 0.2 });
  S('lsSide', { kind: 2, bay: 0, fh: 0.9, h: 0.05, mw: 0, tex: 'stucco', wall: '#a4abae', sp: '#7d8487', e: 0, metal: 0.35, rough: 0.4, grit: 0.4 }); S('lsClear', { kind: 1, bay: 1.7, fh: 4.3, w: 1.66, h: 4.1, sill: 0.05, px: 1, py: 1, fr: 0.03, dep: 0.05, tex: 'stucco', wall: '#6f777b', mu: '#6f777b', bl: 0, lit: 3, f0: 0.07, e: 0 });
  S('lsFrame', { kind: 0, tex: 'stucco', wall: '#c3c8ca', metal: 0.4, rough: 0.35, grit: 0.2 }); S('lsStair', { kind: 0, tex: 'stucco', wall: '#5f8f6a', rough: 0.5, grit: 0.2 });
  S('lsPly', { kind: 0, tex: 'planks', wall: '#2f5a41', rough: 0.8 }); S('lsPost', { kind: 0, tex: 'planks', wall: '#8d7450', rough: 0.9 });

  var N = [1365.7, 3763.9], B = [1368.8, 3777.9], H = 53, D = 48, Q = [1365.7, 3763.9, 1368.8, 3777.9, 1419.6, 3771.1, 1417.6, 3757.1, 1400.6, 3759.4, 1395.4, 3760];
  L.add('leMuseum2', { local: true, x: 1392, z: 3768, near: 90, high: 14, cut: [], shell: function (k) {
    var l = V.front(k, N, B), G = 3.4, tri = function (a, b, c, s) { k.poly([a, b, c], s, { win: true }); }, i;
    // the folded front: out over the forecourt up to a slanting ridge, then back to the roof
    var L0 = [G, 0, -8.5], R0 = [l, 0, -1.2], L1 = [G, 27, -0.6], R1 = [l, 17.5, -0.1], L2 = [G, H, -11], R2 = [l, H, -7];
    tri(L0, R0, R1, 'lsMesh'); tri(L0, R1, L1, 'lsMesh'); tri(L1, R1, R2, 'lsMesh'); tri(L1, R2, L2, 'lsMesh');
    k.poly([[l, 0, -D], [l, 0, -1.2], [l, 17.5, -0.1], [l, H, -7], [l, H, -D]].reverse(), 'lsSide', { n: [1, 0, 0] }); k.poly([[G, 0, -8.5], [G, 27, -0.6], [G, H, -11], [G, H, -D], [G, 0, -D]], 'lsSide', { n: [-1, 0, 0] });
    // the stair between the two buildings, behind clear glass
    k.quad([0, 0, -9.5], [G, 0, -9.5], [G, 46, -9.5], [0, 46, -9.5], 'lsClear', { fl: 10 }); k.quad([0, 46, -9.5], [G, 46, -9.5], [G, 46, -30], [0, 46, -30], 'lsSide', P0); k.quad([0, 0, -30], [0, 0, -9.5], [0, 46, -9.5], [0, 46, -30], 'lsSide', P0);
    k.quad([l, 0, -D], [0, 0, -D], [0, H, -D], [l, H, -D], 'lsSide', P0); k.poly([[G, H, -11], [l, H, -7], [l, H, -D], [G, H, -D]], 'gravel', { n: [0, 1, 0] });
    k.at(); V.hard(k, [N[0] + 8.4, N[1] - 1.1, B[0] + 1.2, B[1] - 0.2, 1419.6, 3771.1, 1417.6, 3757.1, 1400.6, 3759.4, 1395.4, 3760], 0, H);
  }, detail: function (k) {
    var l = V.front(k, N, B), G = 3.4, line = function (a, b) { k.tube([a, b], 0.07, 5, 'lsFrame'); }, i;
    line([G, 0.1, -8.45], [l, 17.5, -0.05]); line([G, 27, -0.55], [l, 17.5, -0.05]); line([G, 27, -0.55], [l, H, -6.95]); line([G, 0.1, -8.45], [G, 27, -0.55]); line([G, 27, -0.55], [G, H, -10.95]); line([l, 0.1, -1.15], [l, 17.5, -0.05]); line([l, 17.5, -0.05], [l, H, -6.95]); line([G, H, -11], [l, H, -7]);
    // flights of the stair, seen through the glass; doors on the forecourt; benches
    for (i = 0; i < 9; i++) { var y = 0.6 + i * 4.9, e = i % 2; k.poly([[e ? 0.2 : G - 0.2, y, -9.42], [e ? G - 0.2 : 0.2, y + 4.7, -9.42], [e ? G - 0.2 : 0.2, y + 5.2, -9.42], [e ? 0.2 : G - 0.2, y + 0.5, -9.42]], 'lsStair', { n: [0, 0, 1] }); }
    k.box(G / 2, -9.35, 2.5, 0.16, 0.1, 2.7, 'glassDoor', { fl: 1 }); k.box(G / 2, -9, 3, 1, 2.7, 2.86, 'lsFrame', P0); [[5.2, -3.4], [2.2, -4.2]].forEach(function (b) { k.box(b[0], b[1], 1.8, 0.5, 0.15, 0.6, 'lsFrame', P0); }); k.at();
  } });

  function fence(k, pts, near) {
    for (var s = 0; s + 1 < pts.length; s++) {
      var l = V.front(k, pts[s], pts[s + 1]), n = Math.max(1, Math.round(l / 2.44)), i, w = l / n;
      if (!near) { V.slab(k, 0, l, 0, 2.44, 0.05, 'lsPly', { z0: -0.05 }); k.quad([l, 0, -0.05], [0, 0, -0.05], [0, 2.44, -0.05], [l, 2.44, -0.05], 'lsPost', P0); V.solid(k, 0, l, -0.1, 0.1, 0, 2.5); continue; }
      for (i = 0; i <= n; i++) k.box(Math.min(l - 0.05, i * w + 0.05), 0.07, 0.1, 0.05, 0.1, 2.5, 'lsPost', P0); V.slab(k, 0, l, 2.44, 2.52, 0.1, 'lsPost', { z0: -0.08 });
      for (i = 0; i < n; i++) { var x = (i + 0.5) * w, j; if (i % 4 === 1) { V.text(k, 'POST NO BILLS', x, 1.5, 0.17, 0.065, 'vCream', { w: 1 }); continue; } if (i % 4 === 2) for (j = 0; j < 3; j++) { var a = x - 0.95 + j * 0.65; k.quad([a, 0.85, 0.062], [a + 0.6, 0.85, 0.062], [a + 0.6, 1.8, 0.062], [a, 1.8, 0.062], ['awYellow', 'vCream', 'awRed'][(i + s) % 3], P0); k.quad([a + 0.08, 1.35, 0.066], [a + 0.52, 1.35, 0.066], [a + 0.52, 1.7, 0.066], [a + 0.08, 1.7, 0.066], ['awBlack', 'awWine', 'awNavy'][(i + s) % 3], P0); V.slab(k, a + 0.08, a + 0.45, 1.1, 1.18, 0.066, 'awBlack', { top: false, noEnds: true }); } }
      if (l > 20) { var g = l * 0.42; [-1, 1].forEach(function (e) { k.quad([Math.min(g, g + e * 2.2), 0.15, 0.075], [Math.max(g, g + e * 2.2), 0.15, 0.075], [Math.max(g, g + e * 2.2), 2.4, 0.075], [Math.min(g, g + e * 2.2), 2.4, 0.075], 'lnDark', P0); V.stroke(k, g + e * 2.1, 0.25, g + e * 0.1, 2.3, 0.07, 0.085, 'lsPost'); }); V.sign(k, g + 2.7, g + 4.9, 1.1, 2.1, 0.08, 'vWhite', 'KEEP OUT', 'awRed'); }
    } k.at();
  }
  [['leSite156', 1384, 4042, [[1395.6, 4061.2], [1386.2, 4021.8]]], ['leSite188', 1216, 4202, [[1209.4, 4186.6], [1212, 4216.6], [1223.1, 4215.5]]]].forEach(function (q) { L.add(q[0], { local: true, x: q[1], z: q[2], near: 55, high: 2.5, cut: [], shell: function (k) { fence(k, q[3], false); }, detail: function (k) { fence(k, q[3], true); } }); });

  // ------------------------------------------------------------------ 165 Essex Street, beside the car park: a public transit building without a shop or a window to speak of. Steps of the
  // roof from the laser scan, the pale wall and two tall dark openings on Essex Street from the government's aerial photos; what the openings are filled with is a guess
  S('lsEnam', { kind: 0, tex: 'stucco', wall: '#54707c', rough: 0.5 }); S('lsTr', { kind: 0, tex: 'brickbuff', wall: '#989184', grit: 1 }); S('lsTrB', { kind: 0, tex: 'brickbuff', wall: '#7f796d', grit: 1.3 }); S('lsLouv', { kind: 2, bay: 0, fh: 0.22, h: 0.07, mw: 0, tex: 'stucco', wall: '#3d4344', sp: '#24292a', e: 0, rough: 0.6, grit: 0.5 }); S('lsCap', { kind: 0, tex: 'stone', wall: '#a9a294', rough: 0.9 });
  var TL = [1840, 3593.1, 1867.1, 3589.5, 1869.2, 3605.4, 1842.1, 3608.9], TH = [1843.3, 3596.4, 1859.5, 3594.3, 1859.2, 3590.6, 1867.1, 3589.5, 1869.2, 3605.4, 1856.5, 3607, 1855.9, 3603.5, 1851.9, 3604, 1852.3, 3607.6, 1844.9, 3608.5], TA = [1869.2, 3605.4], TB = [1867.1, 3589.5];
  L.add('leEssex165', { local: true, x: 1853.5, z: 3600.7, near: 60, high: 10, cut: [[1853.5, 3600.7, 0.8]], outline: TL, shell: function (k) {
    [[TL, 0, 7], [TH, 6.8, 10.7]].forEach(function (q) { var P = L.wound(q[0]); k.at(); V.hard(k, P, q[1], q[2]); k.prism(P, q[1], q[2], 'lsTrB', { top: 'vTar' }); k.parapet(P, q[2], 0.5, 'lsTrB', 0.3); });
    var f = V.front(k, TA, TB); V.slab(k, 0, f, 0, 11.2, 0.12, 'lsTr'); [0.27, 0.73].forEach(function (u) { var x = f * u; k.quad([x - 1.7, 0.1, 0.15], [x + 1.7, 0.1, 0.15], [x + 1.7, 6.6, 0.15], [x - 1.7, 6.6, 0.15], 'lsLouv'); });
  }, detail: function (k) {
    var f = V.front(k, TA, TB), i; V.slab(k, -0.05, f + 0.05, 10.95, 11.3, 0.3, 'lsCap', { under: true }); V.slab(k, 0, f, 8.1, 8.35, 0.22, 'lsCap', { under: true });
    [0.27, 0.73].forEach(function (u) { var x = f * u; [-1, 1].forEach(function (e) { V.slab(k, x + e * 1.85 - 0.16, x + e * 1.85 + 0.16, 0, 6.6, 0.24, 'lsCap'); }); V.slab(k, x - 2, x + 2, 6.6, 7, 0.26, 'lsCap', { under: true }); V.slab(k, x - 1.7, x + 1.7, 3.3, 3.55, 0.2, 'lsFrame', { under: true }); V.stroke(k, x, 0.1, x, 3.3, 0.06, 0.18, 'vBlack'); });
    // the doorway: stepped limestone, its name cut into it, a barred door the blue of old enamel (photograph: Substation 409 NYC a)
    var c = f / 2; V.slab(k, c - 1.55, c + 1.55, 0, 3.5, 0.22, 'lsCap'); V.slab(k, c - 1.2, c + 1.2, 3.5, 4.3, 0.22, 'lsCap'); V.slab(k, c - 0.42, c + 0.42, 4.3, 5.4, 0.22, 'lsCap'); for (i = 0; i < 5; i++) V.disc(k, c, 4.5 + i * 0.19, 0.12, 0.235, 'lsTrB', 4);
    V.text(k, 'CITY OF NEW YORK', c, 3.82, 0.15, 0.24, 'lsTrB', { w: 1.3 }); V.text(k, 'STANTON', c, 3.38, 0.24, 0.24, 'lsTrB', { w: 1.3 }); V.text(k, 'SUBSTATION', c, 2.98, 0.24, 0.24, 'lsTrB', { w: 1.3 });
    k.quad([c - 0.85, 0.1, 0.235], [c + 0.85, 0.1, 0.235], [c + 0.85, 2.75, 0.235], [c - 0.85, 2.75, 0.235], 'lsEnam', P0); for (i = 0; i < 9; i++) V.stroke(k, c - 0.8 + i * 0.2, 0.12, c - 0.8 + i * 0.2, 2.72, 0.025, 0.28, 'lsPost'); V.stroke(k, c - 0.85, 1.4, c + 0.85, 1.4, 0.04, 0.285, 'lsPost');
    V.slab(k, 0, f, 0, 0.6, 0.18, 'lsCap'); for (i = 0; i < 3; i++) V.slab(k, f * (0.02 + i * 0.44), f * (0.02 + i * 0.44) + 1.3, 0.6, 10.95, 0.17, 'lsTr');
  } });
})();
