/*
 * Three houses in Chinatown, east: 55 East Broadway (two columns), the painted corner of Division and Allen Street, and
 * 70 East Broadway, on the corner before the Manhattan Bridge's viaduct: white panels, bands and strips of ochre, wide dark windows running round the corner.
 * Outline and height: the City's model; the front: photographs (credits/lowereast.md). Shop names are ours.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, E = RP.LowerEast, P0 = { plain: true };
  S('leqW', { kind: 0, tex: 'stucco', wall: '#c3c8c9', rough: 0.4, metal: 0.1 }); S('leqO', { kind: 0, tex: 'stucco', wall: '#b1803f', rough: 0.6 }); S('leqG', { kind: 1, bay: 1.7, fh: 2.4, w: 1.64, h: 2.32, sill: 0.04, px: 1, py: 1, fr: 0.03, dep: 0.05, tex: 'stucco', wall: '#22272a', mu: '#22272a', bl: 0.25, lit: 0.9, e: 0, f0: 0.12, rough: 0.35 }); S('leqT', { kind: 0, tex: 'stucco', wall: '#30383c', rough: 0.3 });
  function flat(k, a, b, y0, y1, z, s) { if (b - a > 0.02 && y1 - y0 > 0.02) k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], s, P0); }
  E.OUT['70 East Broadway'] = E.OUT['55 East Broadway'] = E.OUT['98 Division'] = 1;
  // the lot, a little wider than the model's sliver: up to the neighbour's wall
  var P = L.wound([1682.6, 4649.0, 1683.5, 4648.4, 1698.4, 4660.0, 1693.0, 4663.8]), H = 20.6, G = 4.2, FH = (H - 0.8 - G) / 5, A = V.facing(P, 1700, 4675), B = V.facing(P, 1715, 4640), D = V.facing(P, 1680, 4662);
  L.add('leOchre', { local: true, x: 1690, z: 4655.5, near: 130, high: 21, outline: P, cut: [[1688.2, 4652.5, 1]],
    shell: function (k) {
      V.body(k, P, H - 0.8, { fronts: [A, B, D], s: 'leqW', par: 0.8 });
      [A, B, D].forEach(function (f) {
        var e = V.side(P, f), l = V.front(k, e[0], e[1]), i, y; flat(k, 0, l, 0, H, 0, 'leqW'); flat(k, 0, l, H - 1.6, H - 0.9, 0.03, 'leqO'); k.wall(l - 0.1, 0.03, 0.1, 0.03, 0, G - 0.9, 'sgreyG', { n: Math.max(1, Math.round(l / 1.75)), fl: 1 });
        for (i = 0; i < 5; i++) { y = G + i * FH; if (l < 2) continue; var x0 = f === B ? Math.max(0.9, l * 0.34) : 0.25, x1 = l - (f === B ? 0 : 0.25);
          k.wall(x1, 0.04, x0, 0.04, y + 0.35, y + 2.55, 'leqG', { n: Math.max(1, Math.round((x1 - x0) / 1.7)), fl: 1, e: 0 }); if (i === 1 || i === 2 || i === 4) flat(k, x0, x1, y + 2.55, y + FH + 0.35 - (i === 4 ? 0.3 : 0), 0.03, 'leqO'); }
        if (f === B) { flat(k, l * 0.34 - 0.75, l * 0.34 - 0.1, G + FH, H - 2.6, 0.03, 'leqO'); }
      });
    },
    detail: [function (k) {
      [A, B, D].forEach(function (f, q) {
        var e = V.side(P, f), l = V.front(k, e[0], e[1]), i, y, x; if (l < 2) return; V.slab(k, 0, l, H - 0.18, H, 0.1, 'leqW', { under: true });
        for (i = 0; i < 5; i++) { y = G + i * FH; var x0 = f === B ? l * 0.34 : 0.25; V.slab(k, x0, l, y + 0.25, y + 0.35, 0.12, 'leqT', { under: true }); V.slab(k, x0, l, y + 2.55, y + 2.65, 0.12, 'leqT', { under: true }); if (f === B) for (x = 0; x < 3; x++) { var u = 0.7 + x * (l * 0.34 - 2.2) / 2; if ((i + x) % 3 !== 2) flat(k, u, u + 0.75, y + 0.9, y + 2.2, 0.04, 'leqT'); } }
        for (x = 1.2; x < l; x += 1.2) V.slab(k, x - 0.012, x + 0.012, G, H, 0.012, 'leqT', { top: false });
        if (l > 3.5) V.shop(k, 0.15, l - 0.15, G - 0.1, q ? { c: 'white', name: 'HERBS & ROOTS' } : { c: 'white', name: 'GOLDEN GINSENG' }, true);
      });
    }] });

  // ---- 55 East Broadway: a small bank of about 1910 behind a grocer's: two tall columns between piers, a heavy cornice (photograph of 2020 from the bridge)
  S('leqL', { kind: 0, tex: 'stone', wall: '#a59f91', rough: 0.85, grit: 0.8 }); S('leqP', { kind: 1, bay: 1.5, fh: 2.3, w: 1.3, h: 2.1, sill: 0.1, px: 2, py: 2, fr: 0.06, dep: 0.1, tex: 'stone', wall: '#6f6b62', mu: '#3a3d3c', bl: 0.3, lit: 0.8, e: 0 });
  var BP = L.wound([1656.5, 4718.9, 1662.9, 4714.3, 1676.1, 4733.0, 1673.3, 4735.0, 1670.4, 4731.0, 1666.8, 4733.5]), BF = V.facing(BP, 1652, 4704);
  L.add('leBank55', { local: true, x: 1665, z: 4724, near: 90, high: 15, cut: [[1669.9, 4730.5, 1]], outline: BP,
    shell: function (k) {
      V.body(k, BP, 14.6, { fronts: [BF], s: 'vParty', par: 0.8 }); var e = V.side(BP, BF), l = V.front(k, e[0], e[1]); flat(k, 0, l, 0, 15.4, -0.45, 'leqL'); flat(k, 0, l, 12, 15.4, 0, 'leqL'); flat(k, 0, l, 0, 4.4, 0, 'leqT'); k.quad([0, 4.4, -0.45], [l, 4.4, -0.45], [l, 4.4, 0], [0, 4.4, 0], 'leqL', P0);
      [[0, 1.3], [l - 1.3, l]].forEach(function (q) { V.slab(k, q[0], q[1], 4.4, 12, 0, 'leqL', { z0: -0.45 }); }); k.wall(l - 1.3, -0.4, 1.3, -0.4, 4.6, 11.8, 'leqP', { fl: 3, e: 0 }); [l / 2 - 1.05, l / 2 + 1.05].forEach(function (x) { k.lathe(x, -0.02, [[0.5, 4.4], [0.5, 4.8], [0.4, 4.9], [0.42, 6.5], [0.34, 11.2], [0.5, 11.6], [0.52, 12]], 10, 'leqL'); });
      V.run(k, 0, l, 12.7, V.crown(0.7, 0.6), 'leqL');
    },
    detail: [function (k) { var e = V.side(BP, BF), l = V.front(k, e[0], e[1]), i; V.shop(k, 0.1, l - 0.1, 4.2, { c: 'red', name: 'MORNING GREENS', aw: 'Red' }, true); for (i = 0; i < 14; i++) V.slab(k, 0.15 + i * l / 14, 0.4 + i * l / 14, 12.45, 12.68, 0.3, 'leqL', { under: true }); V.slab(k, 0, l, 15.2, 15.45, 0.12, 'leqL', { under: true }); [l / 2 - 1.05, l / 2 + 1.05].forEach(function (x) { V.slab(k, x - 0.55, x + 0.55, 11.75, 12, 0.35, 'leqL', { z0: -0.4, under: true }); }); }] });

  // ---- the corner of Division and Allen Street (98-100 Division): brown brick over a low row of shops, the walls painted from top to bottom. The real letters are other people's work: these are ours
  S('leqB', { kind: 1, bay: 3.4, fh: 3.5, w: 1.6, h: 1.45, sill: 1.15, n: 2, mw: 0.07, px: 1, py: 1, dep: 0.16, tex: 'brick', wall: '#54413a', mu: '#26282a', bl: 0.4, lit: 0.8, e: 0.6 }); S('leqBP', { kind: 0 }, 'leqB'); S('leqC', { kind: 0, tex: 'stucco', wall: '#5faea6', rough: 0.8 }); S('leqM', { kind: 0, tex: 'stucco', wall: '#9a5b86', rough: 0.8 }); S('leqY', { kind: 0, tex: 'stucco', wall: '#c9a23a', rough: 0.8 });
  var T = L.wound([1756.9, 4511.8, 1776.3, 4509.2, 1778.3, 4524.2, 1774.1, 4534.0, 1769.7, 4534.6, 1770.6, 4541.7, 1766.8, 4544.4, 1763.9, 4523.0, 1758.5, 4523.7]), Q = L.wound([1769.6, 4534.6, 1774.1, 4533.9, 1778.3, 4524.3, 1776.3, 4509.2, 1782.4, 4508.3, 1785.6, 4532.1, 1775.3, 4538.7, 1770.3, 4539.4]), TH = 18.3;
  var WE = V.facing(T, 1790, 4516), WC = V.facing(T, 1786, 4534), SF = [V.facing(Q, 1795, 4520), V.facing(Q, 1784, 4545)];
  L.add('lePainted', { local: true, x: 1772, z: 4526, near: 110, high: 18, cut: [[1781.1, 4526.4, 1], [1768.5, 4530, 1]], outline: [1756.9, 4511.8, 1782.4, 4508.3, 1785.6, 4532.1, 1766.8, 4544.4, 1763.9, 4523.0, 1758.5, 4523.7],
    shell: function (k) {
      var i, n = T.length / 2, e, l; V.hard(k, T, 0, TH); for (i = 0; i < n; i++) { e = V.side(T, i); l = V.front(k, e[0], e[1]); if (l > 5.5) { flat(k, 0, l, 0, 4.1, 0, 'leqBP'); k.wall(l, 0, 0, 0, 4.1, TH - 0.6, 'leqB', { fl: 4 }); flat(k, 0, l, TH - 0.6, TH, 0, 'leqBP'); } else flat(k, 0, l, 0, TH, 0, 'leqBP'); } k.at(); k.cap(T, TH, 'vTar'); k.parapet(T, TH, 0.5, 'leqBP', 0.3);
      V.hard(k, Q, 0, 4.1); k.prism(Q, 0, 4.1, 'leqT', { plain: true, top: 'vTar' });
    },
    detail: [function (k) {
      function word(t, x, y, h, z, a, b, w) { V.text(k, t, x + h * 0.07, y - h * 0.07, h, z, b, { w: w || 1.7 }); V.text(k, t, x, y, h, z + 0.02, a, { w: w || 1.7 }); }
      [[WE, 'NOON', ['MOTH', 'OK!', 'PEAR', 'LOU 9', 'ZIP', 'BREAD']], [WC, 'SOUP', ['HUSH', 'ELBOW', 'TUBA', 'DOT', 'PLUM']]].forEach(function (q, j) {
        var e = V.side(T, q[0]), l = V.front(k, e[0], e[1]), i, C = ['vWhite', 'leqC', 'leqM', 'vWhite', 'leqY', 'vWhite'], h = Math.min(2.6, l / 5); word(q[1], l / 2, 8.6, h, 0.06, 'leqC', 'vBlack', 2.2); word(q[2][0], l * 0.3, 14.9, 1.1, 0.06, 'vWhite', 'vBlack'); word(q[2][1], l * 0.75, 15.1, 0.9, 0.06, 'leqC', 'vBlack'); word(q[2][2], l * 0.68, 12.0, 1.0, 0.06, 'vWhite', 'vBlack');
        for (i = 0; i < 8; i++) { var t = q[2][(i * 2 + j) % q[2].length]; word(t, l * (0.14 + (i % 4) * 0.24), 4.7 + (i > 3 ? 1.9 : 0), Math.min(1.4, l * 0.22 / (t.length * 0.85)), 0.05, C[(i + j) % 6], 'vBlack', 1.9); }
      });
      SF.forEach(function (f, j) {
        var e = V.side(Q, f), l = V.front(k, e[0], e[1]), m = Math.max(2, Math.round(l / 5)), i; V.sign(k, 0.1, l - 0.1, 3.05, 4.05, 0.3, 'vWhite', j ? 'ALL GOOD TRADING' : 'GREENS & GINGER WHOLESALE', 'awRed', {});
        for (i = 0; i < m; i++) { var a = 0.2 + i * (l - 0.2) / m, b = a + (l - 0.2) / m - 0.25; k.quad([a, 0.1, 0.05], [b, 0.1, 0.05], [b, 2.95, 0.05], [a, 2.95, 0.05], 'abRoll', P0); var t = [['LUCK', 'CAT', 'PEACH', 'HELLO', 'CARP'], ['HELLO', 'CARP', 'PEAR']][j][i % (j ? 3 : 5)]; word(t, (a + b) / 2, 0.8, Math.min(1.3, (b - a) * 0.8 / (t.length * 0.95)), 0.07, ['leqM', 'leqC', 'leqY'][(i + j) % 3], 'vBlack', 2.2); }
      }); k.at();
    }] });
})();
