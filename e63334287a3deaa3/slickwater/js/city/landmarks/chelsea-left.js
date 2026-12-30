/*
 * The last plain buildings between 14th and 34th Street, by hand: the seminary's oldest hall and its professors' houses, the Friends' meeting house and St George's
 * chapel on Stuyvesant Square, the square's two little brick kiosks, and the new houses that stand where the register still has parking lots.
 * Outlines and heights from the City's model; fronts from general knowledge, no photograph compared.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, D = L.D, PI = Math.PI, V = RP.Villages, P0 = { plain: true }, U = { plain: true, under: true };
  function south(x0, x1, z) { return [[x0, z], [x1, z]]; } function north(x0, x1, z) { return [[x1, z], [x0, z]]; } function east(z0, z1, x) { return [[x, z1], [x, z0]]; } function west(z0, z1, x) { return [[x, z0], [x, z1]]; }
  // ------------------------------------------------------------------ the new houses. parts: [outline, foot, top, fronts, style, floors]; a front: its two corners as seen from the street
  var G = V.glass; G('lnPale', '#b9b2a2', null, { bay: 3, fh: 3.7, w: 2.3, h: 2.9, sill: 0.4, n: 2, mw: 0.07, dep: 0.4, wall: '#b9b2a2', mu: '#3b3a37' }); G('lnDark', '#3f4143', null, { bay: 2.6 }); G('lnGrey', '#7d8284', null, { bay: 2.4, w: 2.2, h: 3 }); G('lnClay', '#8c5f4a', null, { bay: 2.8, w: 2.1, h: 2.6, sill: 0.6, tex: 'brick', mu: '#2c2c2b' });
  S('lnBr', { kind: 1, bay: 3.4, fh: 3.2, w: 2.1, h: 1.85, sill: 0.75, n: 3, mw: 0.06, px: 1, py: 1, dep: 0.14, tex: 'brick', wall: '#86543f', mu: '#d3cdbd', bl: 0.5, lit: 0.9, e: 0.5 }); S('lnBrP', { kind: 0 }, 'lnBr'); S('lnLt', { tex: 'brickbuff', wall: '#ab9a78' }, 'lnBr'); S('lnLtP', { kind: 0 }, 'lnLt');
  function newer(id, o) {
    L.add(id, { local: true, x: o.x, z: o.z, near: 130, high: o.high || 40, cut: [[o.x, o.z, 1.5]],
      shell: function (k) {
        o.parts.forEach(function (p) {
          var y0 = p[1], y1 = p[2], P = L.wound(p[0]), s = p[4]; V.hard(k, P, y0, y1); k.prism(P, y0, y1, (p[6] || s) + 'P'); k.cap(P, y1, 'gravel'); k.parapet(P, y1, 1, (p[6] || s) + 'P');
          p[3].forEach(function (f) { var l = V.front(k, f[0], f[1]), g = y0 < 1 ? 5 : y0; if (y0 < 1) k.wall(l, o.shops ? 0.02 : 0.05, 0, o.shops ? 0.02 : 0.05, 0, 5, (o.base || 'lnPale') + 'G', { fl: 1 }); k.wall(l, 0.05, 0, 0.05, g, y1, s, { fl: p[5] }); }); k.at();
        }); (o.top || []).forEach(function (t) { k.box(t[0], t[1], t[2], t[3], t[4], t[5], 'lnGreyP', { top: 'gravel' }); });
      },
      detail: function (k) {
        o.parts.forEach(function (p, no) {
          var y0 = p[1], y1 = p[2], s = p[4] + 'P'; p[3].forEach(function (f, fi) {
            var l = V.front(k, f[0], f[1]), n = Math.max(1, Math.round(l / (o.bay || 5.6))), i, x, g = y0 < 1 ? 5 : y0;
            for (i = 0; i <= n; i++) { x = Math.max(0.2, Math.min(l - 0.2, l * i / n)); V.slab(k, x - 0.2, x + 0.2, y0 + 0.1, y1, 0.32, s, { top: true }); }
            var m = Math.round(p[5] / (o.every || 2)); for (i = 0; i <= m; i++) V.slab(k, 0, l, g + (y1 - g) * i / m - 0.35, g + (y1 - g) * i / m, i === m ? 0.6 : 0.3, s, { under: true });
            if (o.green) for (i = 0; i < n; i++) for (m = 1; m * 3 < p[5]; m++) { if ((i + m) % 2) continue; x = l * (i + 0.5) / n; var y = g + (y1 - g) * m * 3 / p[5]; V.slab(k, x - l / n * 0.4, x + l / n * 0.4, y - 0.15, y + 0.5, 0.9, s, { under: true }); V.slab(k, x - l / n * 0.36, x + l / n * 0.36, y + 0.5, y + 0.85, 0.75, 'lnLeaf', { z0: 0.1 }); }
            if (o.shops && !no && (fi || !o.name)) for (i = 0; i < n; i++) { var c = ['green', 'navy', 'red', 'black', 'cream', 'wood'][(i * 5 + fi * 2) % 6], xa = l * i / n + 0.5, xb = l * (i + 1) / n - 0.5; k.wall(xb, 0.05, xa, 0.05, 0, 4.4, 's' + c + 'G', { n: Math.round((xb - xa) / 1.75), fl: 1 }); V.shop(k, xa, xb, 4.4, { c: c, name: o.shops[(i + fi * 6) % o.shops.length], d: i % 3 }, true); if (i % 3 === 1) V.awning(k, xa + 0.1, xb - 0.1, 3.4, 1.15, 'awGreen', { h: 0.6 }); }
            if (!no && !fi && o.name) { x = o.door == null ? l / 2 : o.door; V.slab(k, x - 2, x + 2, 3.5, 3.85, 1.9, 'vBlack', { under: true }); V.text(k, o.name, x, 3.95, 0.45, 1.8, 'neonWarm', { neon: 0.02 }); k.quad([x - 1, 0.12, 0.12], [x + 1, 0.12, 0.12], [x + 1, 2.9, 0.12], [x - 1, 2.9, 0.12], 'vDoor'); }
          });
        }); k.at();
      } });
  }
  S('lnLeaf', { leaf: 1, kind: 0, tex: 'stucco', wall: '#4c6336', rough: 1, grit: 1 });
  // Sixth Avenue, the whole block front between 22nd and 23rd: brick over a pale two-floor base of shops, a taller wing along 23rd Street
  newer('sixthBlock', { x: 331.4, z: 1788.2, base: 'lnPale', bay: 9.6, every: 3, name: 'THE CARDIGAN', door: 11.5, shops: ['TILE & ERROR', 'OAT CUISINE', 'LAMP CHOPS', 'SOCK EXCHANGE', 'THE DAILY GRIND', 'PEDAL TO THE METTLE', 'PILLOW TALK', 'WOK THIS WAY'], high: 40, parts: [
    [[343.4, 1809, 343.4, 1828.7, 288.3, 1828.7, 288.3, 1768.4, 311.3, 1768.4, 311.3, 1788.6, 305.2, 1788.6, 305.2, 1809], 0, 31.9, [north(288.3, 311.3, 1768.4), west(1768.4, 1828.7, 288.3), south(288.3, 343.4, 1828.7)], 'lnBr', 8],
    [[352.5, 1788.6, 352.5, 1798.1, 343.4, 1798.1, 343.4, 1809, 305.2, 1809, 305.2, 1788.6], 0, 10, [], 'lnBr', 2],
    [[311.3, 1768.4, 374.9, 1768.4, 374.9, 1788.6, 311.3, 1788.6], 0, 54.4, [north(311.3, 374.9, 1768.4)], 'lnLt', 15],
    [[311.3, 1772.1, 364.8, 1772.1, 364.8, 1784.4, 311.3, 1784.4], 54.4, 60.3, [north(311.3, 364.8, 1772.1)], 'lnLt', 2]], top: [[347.8, 1778.2, 22, 9.8, 60.3, 65.9], [331, 1778.2, 11, 9.8, 60.3, 66.1]] });
  newer('flatironHouse', { x: 431.2, z: 1704.4, base: 'lnDark', bay: 4.4, every: 1, green: true, name: 'NO. THIRTY-NINE AND A BIT', door: 9.5, high: 60, parts: [
    [[440.2, 1700.4, 440.2, 1706.3, 436.4, 1706.4, 436.8, 1737, 423.3, 1736.6, 423.2, 1701.5, 422.1, 1701.5, 422.1, 1677, 434.2, 1677.3, 434.3, 1700.5], 0, 83.5, [[[423.3, 1736.6], [436.8, 1737]], [[436.6, 1723], [436.4, 1706.4]], [[434.2, 1677.3], [422.1, 1677]]], 'lnPale', 22, 'lnDark']], top: [[430, 1712, 9, 12, 83.5, 87]] });
  newer('west21a', { x: 391.9, z: 1879.5, base: 'lnGrey', bay: 5.2, name: 'NOT A GARAGE', high: 35, parts: [
    [[379, 1886.5, 410.1, 1886.5, 410, 1906.8, 379, 1906.7], 0, 43.1, [south(379, 410, 1906.75)], 'lnGrey', 11], [[379, 1889.3, 410, 1889.3, 410, 1902.4, 379, 1902.4], 43.1, 46.1, [south(379, 410, 1902.4)], 'lnGrey', 1],
    [[379, 1877.2, 410, 1877.2, 410, 1886.5, 379, 1886.5], 0, 3.7, [], 'lnGrey', 1], [[387.7, 1846.6, 395, 1846.8, 395, 1877.2, 387.7, 1877.2], 0, 24.2, [north(387.7, 395, 1846.7)], 'lnGrey', 6]], top: [[394.4, 1893.8, 9.5, 5.3, 46.1, 48.6]] });
  // (two buildings back to back round a court, and a tower set back: heights and steps from the laser scan)
  newer('west21b', { x: 504.5, z: 1875.2, base: 'lnDark', bay: 6.1, every: 1, name: 'SEVEN & SEVEN', high: 45, parts: [
    [[483.9, 1885, 516.5, 1885, 516.5, 1906.1, 484, 1906.1], 0, 46.9, [south(484, 516.5, 1906.1)], 'lnPale', 12], [[483.9, 1889.5, 516.5, 1889.5, 516.5, 1904.6, 483.9, 1904.6], 46.9, 56.8, [south(484, 516.5, 1904.6)], 'lnPale', 3],
    [[481.6, 1846.2, 524.1, 1846.4, 524.2, 1868.5, 481.6, 1868.5], 0, 46.9, [north(481.6, 524.1, 1846.3)], 'lnPale', 12], [[481.6, 1847.8, 524.1, 1847.8, 524.2, 1864.6, 481.6, 1864.6], 46.9, 56.8, [north(481.6, 524.1, 1847.8)], 'lnPale', 3],
    [[483.9, 1868.5, 524.2, 1868.5, 524.2, 1876.6, 516.5, 1876.6, 516.5, 1885, 483.9, 1885], 0, 5, [], 'lnPale', 1]], top: [[495.2, 1877.6, 7, 10.6, 5, 47], [495.2, 1860, 25.4, 10.4, 56.8, 65.6], [491.4, 1896, 15, 5.8, 56.8, 65.6]] });
  newer('west18', { x: 417.9, z: 2166.2, base: 'lnDark', bay: 5.8, name: 'WIDE AWAKE', high: 40, parts: [[[412.8, 2147.4, 436.1, 2147.3, 436.2, 2168.8, 420.7, 2168.8, 420.7, 2166.5, 412.8, 2166.5], 0, 44.4, [north(412.8, 436.1, 2147.3)], 'lnDark', 11], [[412.8, 2152.4, 436.1, 2152.4, 436.1, 2164.4, 412.8, 2164.4], 44.4, 55.8, [north(412.8, 436.1, 2152.4)], 'lnDark', 3], [[412.8, 2166.5, 420.7, 2166.5, 420.7, 2168.8, 436.2, 2168.8, 436.2, 2177.2, 420.5, 2177.2, 420.5, 2174.1, 412.8, 2174.1], 0, 9.2, [], 'lnDark', 2]], top: [[424.8, 2161, 8, 6, 55.8, 66]] });
  newer('west17', { x: 423.9, z: 2194.5, base: 'lnGrey', bay: 3.6, every: 1, high: 30, parts: [[[420.8, 2187.3, 428.1, 2187.3, 428.2, 2204.3, 420.9, 2204.3], 0, 38.4, [south(420.9, 428.2, 2204.3)], 'lnClay', 10], [[420.8, 2178, 428.1, 2177.9, 428.1, 2187.3, 420.8, 2187.3], 0, 11.8, [], 'lnClay', 3]], top: [[422.5, 2194, 3, 6, 38.4, 45]] });
  newer('west17b', { x: 472.5, z: 2237.4, base: 'lnDark', bay: 4, every: 1, high: 35, parts: [[[469.9, 2223.3, 477.8, 2223.3, 477.8, 2244.5, 469.8, 2244.5], 0, 48.2, [north(469.9, 477.8, 2223.3)], 'lnClay', 13], [[469.8, 2244.5, 477.8, 2244.5, 477.8, 2251, 469.8, 2251], 0, 12.6, [], 'lnClay', 3]] });
  newer('west20new', { x: 443.9, z: 1971, base: 'lnDark', bay: 3.6, high: 35, parts: [[[440.3, 1961.7, 447.5, 1961.7, 447.5, 1980.3, 440.3, 1980.3], 0, 47.5, [south(440.3, 447.5, 1980.35)], 'lnDark', 12]], top: [[443.9, 1968, 4, 6, 47.5, 50.5]] });
  newer('west19', { x: 437.6, z: 2044, base: 'lnGrey', bay: 3.3, high: 35, parts: [[[433.3, 2035.1, 439.8, 2035.1, 439.7, 2054.3, 433.2, 2054.3], 0, 46.9, [south(433.2, 439.7, 2054.35)], 'lnGrey', 12]], top: [[437.6, 2041, 4, 7, 46.9, 50.1]] });
  // ------------------------------------------------------------------ the seminary's West Building (1836), the oldest: rough grey stone, pointed windows, battlements and a gable in the middle; and three professors' houses in brick with steep gables
  S('swS', { kind: 5, bay: 3.2, fh: 3.7, w: 1.25, h: 1.7, sill: 0.8, n: 1, px: 2, py: 3, dep: 0.4, tex: 'stone', wall: '#77736a', mu: '#a7a08e', jh: 0.4, jw: 0.8, bl: 0.2, lit: 0.9, e: 0.8, rough: 1 }); S('swQ', { kind: 0 }, 'swS'); S('swT', { kind: 0, tex: 'stucco', wall: '#a59a84' });
  L.add('seminaryWest', { local: true, x: -690, z: 1967, near: 110, high: 16, cut: [[-720.9, 1965.4, 1.5], [-653.1, 1973.5, 1.5], [-640, 1970.1, 1.5], [-631, 1971.6, 1.5]],
    shell: function (k) {
      var A = L.wound([-742.4, 1957.4, -707.6, 1957.4, -707.6, 1975, -742.4, 1975]), H = 11.4; V.hard(k, A, 0, H); k.prism(A, 0, H, 'swS', { fl: 3 }); k.at(-725, 1966.2, 0); k.gable(-17, 17, -8.4, 8.4, H, 15.4, 'slate', 'swQ', 0); k.at(); D.band(k, A, H - 0.3, 'swT', 0.25);
      [[south(-742.4, -707.6, 1975)], [north(-742.4, -707.6, 1957.4)]].forEach(function (f) { var l = V.front(k, f[0][0], f[0][1]), i, m = l / 2; for (i = 0; i < l - 0.5; i += 1.7) if (Math.abs(i + 0.5 - m) > 4) V.slab(k, i, i + 1, H, H + 0.9, 0.12, 'swT', { z0: -0.4 }); k.poly([[m - 3.8, H - 0.1, 0.3], [m + 3.8, H - 0.1, 0.3], [m + 3.8, H + 0.6, 0.3], [m, 16.4, 0.3], [m - 3.8, H + 0.6, 0.3]], 'swQ'); V.slab(k, m - 3.8, m + 3.8, 0, H, 0.3, 'swQ', { top: false }); [[0.3, 2.6, 2, 'vDoor'], [4.6, 2.4, 2, 'owLead'], [8.4, 2, 1.6, 'owLead']].forEach(function (w) { V.opening(k, false, { q: 1, t: 'swT', g: w[3] }, m, w[0], w[1], w[2], 0.32); }); }); k.at();
      [-738, -712].forEach(function (x) { [1961.5, 1970.8].forEach(function (z) { k.box(x, z, 1.4, 1.4, 11.6, 17.4, 'swQ', { plain: true, top: 'swT' }); }); });
      [[-654.1, -647.4, 1963.6, 1982.2, 16.3], [-647.4, -637.4, 1966.8, 1981.5, 16.2], [-637.4, -627.1, 1967.2, 1982.1, 15.5]].forEach(function (h) {
        var e = 10.6, w = h[1] - h[0], P = L.wound([h[0], h[2], h[1], h[2], h[1], h[3], h[0], h[3]]); V.hard(k, P, 0, e); k.prism(P, 0, e, 'se', { fl: 3 }); k.at((h[0] + h[1]) / 2, (h[2] + h[3]) / 2, PI / 2); k.gable(-(h[3] - h[2]) / 2, (h[3] - h[2]) / 2, -w / 2, w / 2, e, h[4], 'slate', 'seQ', 0.1); k.at(); k.box(h[0] + 0.9, (h[2] + h[3]) / 2, 1.1, 2.4, e, h[4] + 1.8, 'seQ', { plain: true, top: 'seP' });
      });
    },
    detail: function (k) {
      [south(-742.4, -707.6, 1975), north(-742.4, -707.6, 1957.4)].forEach(function (f) { var l = V.front(k, f[0], f[1]), m = l / 2, i; [[0.3, 2.6, 2], [4.6, 2.4, 2], [8.4, 2, 1.6]].forEach(function (w) { V.opening(k, true, { q: 1, t: 'swT' }, m, w[0], w[1], w[2], 0.32); }); V.stroke(k, m - 3.9, 12, m, 16.5, 0.3, 0.45, 'swT'); V.stroke(k, m, 16.5, m + 3.9, 12, 0.3, 0.45, 'swT'); [0.5, m - 3.6, m + 3.6, l - 0.5].forEach(function (x) { V.slab(k, x - 0.4, x + 0.4, 0, 6.5, 0.8, 'swQ'); V.slab(k, x - 0.4, x + 0.4, 6.5, 10.5, 0.5, 'swQ'); }); V.slab(k, 0, l, 0, 0.8, 0.18, 'swT'); });
      [[-654.1, -647.4, 1982.2, 16.3], [-647.4, -637.4, 1981.5, 16.2], [-637.4, -627.1, 1982.1, 15.5]].forEach(function (h) {   // a bay window of stone, a pointed door, a coping on the gable
        var l = V.front(k, [h[0], h[2]], [h[1], h[2]]), m = l / 2, b = l > 8 ? m + 1.6 : m + 1.1; k.prism([b - 1.5, 0, b - 1, 0.95, b + 1, 0.95, b + 1.5, 0], 0.1, 7.2, 'seP', { top: 'seP' }); [1, 4.6].forEach(function (y) { [-0.5, 0.5].forEach(function (x) { k.quad([b + x - 0.42, y, 0.98], [b + x + 0.42, y, 0.98], [b + x + 0.42, y + 1.9, 0.98], [b + x - 0.42, y + 1.9, 0.98], 'owLead'); }); }); V.opening(k, false, { q: 1, g: 'vDoor' }, b - (l > 8 ? 4.2 : 3), 0.5, 1.2, 1.7, 0.04); V.opening(k, true, { q: 1, t: 'seP' }, b - (l > 8 ? 4.2 : 3), 0.5, 1.2, 1.7, 0.04); V.stroke(k, -0.1, 10.6, m, h[3] + 0.15, 0.35, 0.25, 'seP'); V.stroke(k, m, h[3] + 0.15, l + 0.1, 10.6, 0.35, 0.25, 'seP'); V.opening(k, false, { q: 1, g: 'owLead' }, m, 11, 1.1, 1.3, 0.04); V.opening(k, true, { q: 1, t: 'seP' }, m, 11, 1.1, 1.3, 0.04);
      }); k.at();
    } });
  // ------------------------------------------------------------------ Rutherford Place: the Friends' meeting house (1861), plain red brick under one broad gable, tall windows of many panes, a small white porch
  S('fmW', { kind: 1, bay: 3.8, fh: 5.6, w: 1.6, h: 3.4, sill: 1.2, n: 1, px: 4, py: 7, fr: 0.05, dep: 0.25, tex: 'brick', wall: '#7f4a3b', mu: '#ddd8ca', bl: 0.15, lit: 0.9, e: 0.9 }); S('fmQ', { kind: 0 }, 'fmW'); S('fmT', { kind: 0, tex: 'stucco', wall: '#cfc8b6' }); S('fmB', { kind: 0, tex: 'stone', wall: '#7c6050' });
  L.add('meetingHouse', { local: true, x: 1328, z: 2323, near: 110, high: 14, cut: [[1328.1, 2323, 1.5]],
    shell: function (k) {
      var P = L.wound([1334.9, 2313.5, 1334.9, 2332.6, 1313, 2332.6, 1313, 2314.2]); V.hard(k, P, 0, 12); k.prism(P, 0, 12, 'fmW', { fl: 2 }); k.at(1323.9, 2323.2, 0); k.gable(-10.9, 11, -9.6, 9.6, 12, 17, 'slate', 'fmQ', 0.7); k.at(); D.band(k, P, 0.6, 'fmB', 0.12);
      var l = V.front(k, [1334.9, 2332.6], [1334.9, 2313.5]), m = l / 2; V.portico(k, m - 2, m + 2, [0.5, 4.3], 2.2, 'fmT', false); V.slab(k, m - 2.6, m + 2.6, 0, 0.5, 2.7, 'fmB'); k.at();
    },
    detail: function (k) {
      var l = V.front(k, [1334.9, 2332.6], [1334.9, 2313.5]), m = l / 2, i; V.portico(k, m - 2, m + 2, [0.5, 4.3], 2.2, 'fmT', true); V.slab(k, m - 3.1, m + 3.1, 0, 0.25, 3.1, 'fmB'); k.quad([m - 0.95, 0.5, 0.06], [m + 0.95, 0.5, 0.06], [m + 0.95, 3.4, 0.06], [m - 0.95, 3.4, 0.06], 'vDoor');
      V.stroke(k, -0.6, 11.9, m, 17, 0.55, 0.6, 'fmT'); V.stroke(k, m, 17, l + 0.6, 11.9, 0.55, 0.6, 'fmT'); V.run(k, 0, l, 11.5, V.belt(0.5, 0.35), 'fmT'); V.opening(k, false, { round: true, g: 'owLead' }, m, 13, 1.5, 0.7, 0.04); V.opening(k, true, { round: true, t: 'fmT' }, m, 13, 1.5, 0.7, 0.04);
      for (i = 0; i < 2; i++) [2.1, 5.9, 13.3, 17.1].concat(i ? [m] : []).forEach(function (x) { V.slab(k, x - 1.05, x + 1.05, i * 5.6 + 1.6 - 0.4, i * 5.6 + 1.2, 0.16, 'fmB', { under: true }); V.slab(k, x - 1.05, x + 1.05, i * 5.6 + 4.6, i * 5.6 + 5, 0.14, 'fmB', { under: true }); }); V.text(k, 'QUIET, PLEASE', m, 4.55, 0.32, 2.45, 'vBlack', { w: 1 }); k.at();
    } });
  // ------------------------------------------------------------------ St George's chapel (1912): a narrow round-arched front, pale terracotta round one deep door and a wheel window, beside the great church
  S('scS', { kind: 0, tex: 'stone', wall: '#8a6f5e', jh: 0.45, jw: 1 }); S('scT', { kind: 0, tex: 'stucco', wall: '#c2b092' });
  L.add('stGeorgeChapel', { local: true, x: 1318.1, z: 2245.4, near: 110, high: 14, cut: [[1318.1, 2245.4, 1.5]],
    shell: function (k) { var o = { a: [1335.5, 2249.35], b: [1335.5, 2241.45], d: 25, e: 12, r: 16.7, n: 5, w: [6, 1.1, 2.6], s: 'scS', t: 'scT', rf: 'vSlate', g: 'owLead', round: true }; V.church(k, false, o); k.at(); k.lathe(1310.5, 2245.4, [[3.6, 0], [3.6, 10], [3.9, 10.2], [0, 13.4]], 10, 'scS'); var l = V.front(k, o.a, o.b), m = l / 2; V.opening(k, false, { round: true, g: 'vDoor' }, m, 0.4, 2.2, 2.8); D.disc(k, m, 10.4, 0.05, 1.7, 'owLead', 18); k.at(); },
    detail: function (k) {
      var o = { a: [1335.5, 2249.35], b: [1335.5, 2241.45], d: 25, e: 12, r: 16.7, n: 5, w: [6, 1.1, 2.6], s: 'scS', t: 'scT', rf: 'vSlate', g: 'owLead', round: true }; V.church(k, true, o); var l = V.front(k, o.a, o.b), m = l / 2, i;
      [[2.6, 0.45, 0.3], [3.5, 0.4, 0.5], [4.4, 0.4, 0.7]].forEach(function (r) { V.ring(k, m, 3.2, r[0], r[1], r[2], 'scT', { n: 10 }); [-1, 1].forEach(function (q) { V.half(k, m + q * (r[0] / 2 + r[1] / 2), 0.17, 0.4, 3.2, 'scT', { z: r[2] - 0.15, cor: true, n: 3 }); }); }); V.slab(k, m - 2.8, m + 2.8, 0, 0.4, 1.3, 'scT');
      for (i = 0; i < 8; i++) { var a = i * PI / 8; k.tube([[m + Math.cos(a) * 1.7, 10.4 + Math.sin(a) * 1.7, 0.12], [m - Math.cos(a) * 1.7, 10.4 - Math.sin(a) * 1.7, 0.12]], 0.05, 4, 'scT'); } for (i = 0; i < 20; i++) { var b = i * PI / 10, c = (i + 1) * PI / 10; V.stroke(k, m + Math.cos(b) * 1.85, 10.4 + Math.sin(b) * 1.85, m + Math.cos(c) * 1.85, 10.4 + Math.sin(c) * 1.85, 0.36, 0.2, 'scT'); }
      V.run(k, 0, l, 7.2, V.belt(0.4, 0.3), 'scT'); [0.45, l - 0.45].forEach(function (x) { V.slab(k, x - 0.45, x + 0.45, 0, 12.4, 0.35, 'scS'); V.slab(k, x - 0.5, x + 0.5, 12.4, 12.8, 0.45, 'scT', { under: true }); }); V.cross(k, m, 16.9, 0, 1.4, 'scT'); k.at();
    } });
  // ------------------------------------------------------------------ Stuyvesant Square's two brick kiosks (1936), one on either side of Second Avenue
  L.add('squareKiosks', { local: true, x: 1422, z: 2355.4, near: 90, high: 5, cut: [[1404.6, 2355.5, 1.2], [1440.1, 2355.4, 1.2]],
    shell: function (k) { [1404.65, 1440.15].forEach(function (x) { k.solid(x, 2355.5, 3.7, 3.7, 0, 4); k.lathe(x, 2355.5, [[4.4, 0], [4.4, 0.5]], 8, 'fmB', { flat: true, turn: PI / 8 }); k.lathe(x, 2355.5, [[4.25, 0.5], [4.25, 3.3]], 8, 'fmQ', { flat: true, turn: PI / 8 }); k.lathe(x, 2355.5, [[4.5, 3.3], [4.75, 3.5], [4.75, 3.65], [0, 5]], 8, 'slate', { flat: true, turn: PI / 8 }); }); },
    detail: function (k) { [1404.65, 1440.15].forEach(function (x) { for (var i = 0; i < 4; i++) { k.at(x, 2355.5, i * PI / 2); if (i % 2) { k.quad([-0.5, 0.05, 3.98], [0.5, 0.05, 3.98], [0.5, 2.2, 3.98], [-0.5, 2.2, 3.98], 'vDoor'); D.text(k, i > 1 ? 'MEN' : 'WOMEN', 0, 2.45, 4, 0.26, 'black', { t: 1.1 }); } else k.quad([-0.7, 1.6, 3.98], [0.7, 1.6, 3.98], [0.7, 2.7, 3.98], [-0.7, 2.7, 3.98], 'dWin'); } k.lathe(0, 0, [[0.35, 4.9], [0.35, 5.3], [0, 5.7]], 8, 'fmT'); }); k.at(); } });
})();
