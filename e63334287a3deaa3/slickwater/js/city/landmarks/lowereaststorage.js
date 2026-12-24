/*
 * 220 South Street, the old municipal market house beside the drive (1937): grey concrete, a pavilion at each end with a tall niche, windows in narrow upright pairs between piers, a row of
 * big panes over the buttressed street floor, a tower with a green roof, and on the end that looks at the Manhattan Bridge three painted boards one over the other. It is a storage house now.
 * Outline and heights: the City's model; fronts: photographs of 2015 and 2024 (credits/lowereast.md). Name, boards and what they say are ours. The Cherry Street side is estimated.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, P0 = { plain: true }, UP = { n: [0, 0, 1] };
  S('lesW', { kind: 1, bay: 2.25, fh: 4.1, w: 0.92, h: 2.7, sill: 0.8, px: 1, py: 2, fr: 0.05, dep: 0.25, tex: 'stucco', wall: '#7e7a70', mu: '#3a3d3c', bl: 0.3, lit: 0.35, e: 0.3, rough: 0.9, grit: 0.7 }); S('lesP', { kind: 0 }, 'lesW'); S('lesD', { wall: '#6b675e' }, 'lesP');
  S('lesG', { bay: 2.2, fh: 3.6, w: 2.05, h: 3.3, sill: 0.15, px: 1, py: 1, mu: '#2f3436', lit: 0.9, bl: 0.05 }, 'lesW'); S('lesK', { kind: 0, tex: 'stucco', wall: '#23272a', rough: 0.5 }); S('lesC', { kind: 0, tex: 'stucco', wall: '#5f8c74', rough: 0.7, grit: 0.6 });
  // the boards' paint
  [['White', '#e6e3da'], ['Navy', '#17294a'], ['Red', '#b23a2a'], ['Sun', '#e0a52c'], ['Sofa', '#2f7f78'], ['SofaD', '#22605b'], ['Card', '#a97a45'], ['CardD', '#86602f'], ['Skin', '#c98f66']].forEach(function (q) { S('lesA' + q[0], { kind: 0, tex: 'stucco', wall: q[1], rough: 0.75, grit: 0.15 }); });
  var P = [1955.8, 5036.5, 1963.9, 5046.9, 1917.3, 5086.9, 1867.4, 5129.6, 1860.3, 5122.2, 1838.2, 5096.4, 1848.0, 5088.1, 1886.5, 5055.1, 1889.0, 5052.9, 1903.5, 5069.8, 1907.8, 5066.0, 1912.4, 5071.4, 1940.2, 5047.7, 1941.3, 5049.0];
  var W = [1838.2, 5096.4, 1860.3, 5122.2, 1848.8, 5132.0, 1826.8, 5106.2], TW = [1908.0, 5086.7, 1901.8, 5079.5, 1908.4, 5073.8, 1914.6, 5081.0], H = 24.1;
  var SE = [[1867.4, 5129.6], [1963.9, 5046.9]], NE = [[1963.9, 5046.9], [1955.8, 5036.5]], CH = [[1886.5, 5055.1], [1848.0, 5088.1]], CO = [[1903.5, 5069.8], [1889.0, 5052.9]], CT = [[1940.2, 5047.7], [1912.4, 5071.4]];   // left end first, as seen from outside
  var RUN = [[12.6, 65.4, 12], [72.8, 113.8, 9]], PAV = [[0, 12.6, 27.4], [65.4, 72.8, 27.2], [113.8, 0, 25.6]];   // the bays (from, to, how many) and the pavilions between them (from, to, how high)
  function flat(k, a, b, y0, y1, z, s) { k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], s, P0); }
  function on(k, e) { return V.front(k, e[0], e[1]); }
  function side(e) { return V.facing(P, (e[0][0] + e[1][0]) / 2 + (e[1][1] - e[0][1]) * -0.5, (e[0][1] + e[1][1]) / 2 + (e[1][0] - e[0][0]) * 0.5); }
  L.add('leStorage', { local: true, x: 1909.5, z: 5072, near: 170, high: 30, outline: P, cut: [[1909.5, 5072, 1]],
    shell: function (k) {
      var w = L.wound(P), n = w.length / 2, F = [], i; for (i = 0; i < n; i++) { var j = (i + 1) % n, a = [w[i * 2], w[i * 2 + 1]], b = [w[j * 2], w[j * 2 + 1]], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (mx + mz > 6990 && mz > 5050 && mx > 1870 && Math.hypot(a[0] - b[0], a[1] - b[1]) > 40 || Math.hypot(mx - 1867.2, mz - 5071.6) < 1) F.push(i); }   // (the front on South Street, in two pieces, and the one on Cherry Street)
      V.body(k, P, H, { fronts: F, s: 'lesP', par: 0.7 }); k.prism(W, 0, 8.6, 'lesP', { plain: true }); k.cap(W, 8.6, 'vTar'); V.hard(k, L.wound(W), 0, 8.6);
      var l = on(k, SE); flat(k, 0, l, 0, 5.0, 0, 'lesD'); PAV.forEach(function (p) { var x1 = p[1] || l; flat(k, p[0], x1, 5.0, H + 0.7, 0, 'lesP'); if (p[2] > H + 0.7) { V.slab(k, p[0], x1, H + 0.7, p[2], 0, 'lesP', { z0: -7 }); k.quad([x1, H, -7], [p[0], H, -7], [p[0], p[2], -7], [x1, p[2], -7], 'lesP', P0); } });
      RUN.forEach(function (r) { var m = r[2] * 2; k.wall(r[1], 0, r[0], 0, 5.0, 8.8, 'lesG', { n: m, fl: 1, e: 0 }); flat(k, r[0], r[1], 8.8, 9.6, 0, 'lesP'); k.wall(r[1], 0, r[0], 0, 9.6, 21.9, 'lesW', { n: m, fl: 3, e: 0 }); flat(k, r[0], r[1], 21.9, H + 0.7, 0, 'lesP'); });
      l = on(k, CH); flat(k, 0, l, 0, 5.4, 0, 'lesP'); k.wall(l, 0, 0, 0, 5.4, 21.8, 'lesW', { n: 20, fl: 4, e: 1 }); flat(k, 0, l, 21.8, H + 0.7, 0, 'lesP');
      // the tower and its green roof
      k.at(); k.prism(TW, H, 37.4, 'lesP', { plain: true }); V.hard(k, L.wound(TW), H, 37.4); var c = [0, 0], T; for (i = 0; i < 4; i++) { c[0] += TW[i * 2] / 4; c[1] += TW[i * 2 + 1] / 4; } T = L.wound(TW);
      for (i = 0; i < 4; i++) { var q = (i + 1) % 4, e = function (m, f) { return [c[0] + (T[m * 2] - c[0]) * f, c[1] + (T[m * 2 + 1] - c[1]) * f]; }, A = e(i, 1.06), B = e(q, 1.06), nx = -(c[0] - (A[0] + B[0]) / 2), nz = -(c[1] - (A[1] + B[1]) / 2), h = Math.hypot(nx, nz); k.poly([[A[0], 37.4, A[1]], [B[0], 37.4, B[1]], [c[0], 40.2, c[1]]], 'lesC', { n: [nx / h * 0.5, 0.86, nz / h * 0.5] }); }
      // the three boards, from afar
      l = on(k, NE); [[19.5, 23.0, 'White'], [15.8, 19.3, 'Sun'], [12.1, 15.6, 'Navy']].forEach(function (b) { V.slab(k, 0.9, 11.6, b[0], b[1], 0.22, 'lesA' + b[2], { under: true }); }); [[2.0, 3.3], [4.0, 5.3], [8.0, 9.3], [10.0, 11.3]].forEach(function (x) { flat(k, x[0], x[1], 8.7, 11.2, 0.03, 'lesK'); flat(k, x[0], x[1], 4.4, 7.0, 0.03, 'lesK'); }); k.at();
    },
    detail: [function (k) {
      var l = on(k, SE), i, y;
      // piers between the pairs of windows, thinner ones inside a pair; the street floor's buttresses
      RUN.forEach(function (r) { var d = (r[1] - r[0]) / r[2]; for (i = 0; i <= r[2]; i++) { var x = r[0] + i * d, a = Math.max(r[0], x - 0.5), b = Math.min(r[1], x + 0.5); V.slab(k, a, b, 4.6, 22.6, 0.42, 'lesP'); V.slab(k, a, b, 0, 3.2, 0.95, 'lesD', { top: false }); k.quad([a, 3.2, 0.95], [b, 3.2, 0.95], [b, 4.9, 0.42], [a, 4.9, 0.42], 'lesD', P0); if (i < r[2]) V.slab(k, x + d / 2 - 0.28, x + d / 2 + 0.28, 9.4, 22.0, 0.22, 'lesP'); }
        V.slab(k, r[0], r[1], 8.75, 9.15, 0.5, 'lesD', { under: true }); V.slab(k, r[0], r[1], 22.6, 23.0, 0.5, 'lesP', { under: true }); });
      V.slab(k, 0, l, 0, 0.7, 0.16, 'lesD');
    }, function (k) {
      // the pavilions: a column of small windows on either side, a niche of three tall slots, the door under it
      var l = on(k, SE); PAV.forEach(function (p, j) {
        var a = p[0], b = p[1] || l, m = (a + b) / 2, y, i, w = b - a, wide = w > 9;
        V.slab(k, a, b, 9.0, 9.35, 0.18, 'lesD', { under: true }); V.slab(k, a, a + 0.7, 9.3, p[2], 0.2, 'lesP'); V.slab(k, b - 0.7, b, 9.3, p[2], 0.2, 'lesP');
        if (wide) [a + 1.9, b - 1.9].forEach(function (x) { for (y = 5.4; y < 22; y += 4.1) { flat(k, x - 0.55, x + 0.55, y, y + 2.5, 0.03, 'lesK'); V.slab(k, x - 0.7, x + 0.7, y - 0.2, y, 0.12, 'lesD', { under: true }); } });
        V.slab(k, m - 2.6, m - 2.15, 10.2, 22.4, 0.3, 'lesP', { under: true }); V.slab(k, m + 2.15, m + 2.6, 10.2, 22.4, 0.3, 'lesP', { under: true }); V.slab(k, m - 2.9, m + 2.9, 10.0, 10.4, 0.5, 'lesD', { under: true }); V.slab(k, m - 2.6, m + 2.6, 22.2, 22.8, 0.34, 'lesP', { under: true });
        for (i = -1; i < 2; i++) flat(k, m + i * 1.35 - 0.45, m + i * 1.35 + 0.45, 11.2, 21.6 - Math.abs(i) * 0.8, 0.03, 'lesD'); if (wide) V.text(k, 'MCMXXXVII', m, p[2] - 1.6, 0.75, 0.03, 'lesD');
        [m - 2.4, m + 2.4].forEach(function (x) { V.slab(k, x - 0.35, x + 0.35, 0, 6.4, 0.8, 'lesP'); }); flat(k, m - 1.3, m + 1.3, 0.05, 3.0, 0.04, 'lesK'); V.slab(k, m - 1.7, m + 1.7, 3.0, 3.9, 0.3, 'lesP', { under: true }); if (j === 2) V.text(k, '220', m, 3.2, 0.5, 0.32, 'lesK');
      });
      // the storage house's own name, over the big panes
      [22, 50, 84, 104].forEach(function (x) { V.text(k, 'THE BIG CLOSET', x, 9.35, 0.95, 0.62, 'lesAWhite'); });
      l = on(k, CH); for (var i = 0; i <= 10; i++) { var x = i * l / 10; V.slab(k, Math.max(0, x - 0.45), Math.min(l, x + 0.45), 0, 22.6, 0.35, 'lesP'); } V.slab(k, 0, l, 22.6, 23.1, 0.42, 'lesP', { under: true });
      // the yard's side: panels between flat piers, two columns of windows
      l = on(k, CO); [0.4, l * 0.45, l * 0.72, l - 0.4].forEach(function (x) { V.slab(k, x - 0.4, x + 0.4, 0, 23.4, 0.25, 'lesP'); }); for (var y = 8; y < 22; y += 3.9) [l * 0.56, l * 0.63].forEach(function (x) { flat(k, x - 0.55, x + 0.55, y, y + 2.3, 0.03, 'lesK'); }); V.slab(k, 0, l, 23.4, 23.8, 0.3, 'lesP', { under: true });
      l = on(k, CT); for (i = 0; i <= 6; i++) { x = i * l / 6; V.slab(k, Math.max(0, x - 0.35), Math.min(l, x + 0.35), 0, 23.4, 0.25, 'lesP'); }
      // the tower's slits, its belt
      k.at(); var T = L.wound(TW); for (i = 0; i < 4; i++) { var e = V.side(T, i); l = V.front(k, e[0], e[1]); flat(k, l / 2 - 0.5, l / 2 + 0.5, 30.5, 35.4, 0.03, 'lesK'); V.slab(k, 0, l, 36.6, 37.4, 0.25, 'lesD', { under: true }); [0.5, l - 0.5].forEach(function (x) { V.slab(k, x - 0.5, x + 0.5, 25, 36.6, 0.14, 'lesP'); }); } k.at();
    }] });

  // what is painted on the boards: read from the bridge and the drive, so it is there from much further off than the rest
  L.add('leStorageAds', { local: true, x: 1955, z: 5044, near: 330, high: 24, cut: [],
    shell: function () { },
    detail: [function (k) {
      var l = on(k, NE), z = 0.25, q = function (a, b, y0, y1, s, d) { flat(k, a, b, y0, y1, z + (d || 0) * 0.012, 'lesA' + s); }, i; void l;
      function say(t, y, h, most, s) { h = Math.min(h, most / V.width(t, 1)); V.text(k, t, 6.25, y, h, z + 0.01, s); }
      say('YOUR SOFA CALLED.', 21.5, 0.9, 9.6, 'lesANavy'); say('IT NEEDS SPACE.', 20.1, 0.9, 9.6, 'lesARed');
      // a sofa with a telephone at its ear, boxes round it
      q(3.6, 8.9, 16.5, 17.5, 'Sofa', 1); q(3.9, 8.6, 17.5, 18.75, 'Sofa', 1); q(3.0, 3.8, 16.3, 18.1, 'SofaD', 2); q(8.7, 9.5, 16.3, 18.1, 'SofaD', 2); q(6.2, 6.28, 16.5, 18.7, 'SofaD', 2); q(3.8, 8.7, 17.2, 17.32, 'SofaD', 2); q(3.3, 3.6, 15.95, 16.3, 'Navy', 1); q(8.9, 9.2, 15.95, 16.3, 'Navy', 1);
      [[5.45, 18.15], [7.0, 18.15]].forEach(function (e) { V.disc(k, e[0], e[1], 0.24, z + 0.03, 'lesAWhite', 12); V.disc(k, e[0] + 0.06, e[1] - 0.04, 0.11, z + 0.045, 'lesANavy', 10); }); V.stroke(k, 5.8, 17.62, 6.65, 17.62, 0.1, z + 0.045, 'lesAWhite');
      V.stroke(k, 8.55, 17.7, 8.95, 18.6, 0.2, z + 0.045, 'lesARed'); V.disc(k, 8.55, 17.7, 0.2, z + 0.05, 'lesARed', 10); V.disc(k, 8.95, 18.6, 0.2, z + 0.05, 'lesARed', 10);
      [[1.3, 2.7, 15.95, 17.1], [1.6, 2.5, 17.1, 17.9], [10.0, 11.3, 15.95, 17.0]].forEach(function (b) { q(b[0], b[1], b[2], b[3], 'Card', 1); q((b[0] + b[1]) / 2 - 0.1, (b[0] + b[1]) / 2 + 0.1, b[2], b[3], 'CardD', 2); });
      say('THE BIG CLOSET', 13.8, 1.0, 9.6, 'lesAWhite'); say('STORAGE BY THE MONTH', 12.65, 0.55, 8.4, 'lesASun');
      // the frames, the antennas over them
      [12.0, 15.7, 19.4, 23.05].forEach(function (y) { V.slab(k, 0.8, 11.7, y - 0.05, y + 0.08, 0.34, 'lesK', { under: true }); }); [0.85, 11.65].forEach(function (x) { V.slab(k, x - 0.05, x + 0.05, 12, 23.1, 0.3, 'lesK'); });
      for (i = 0; i < 5; i++) { V.slab(k, 3.6 + i * 1.5, 3.85 + i * 1.5, 25.2, 26.9, 0.1, 'lesAWhite', { under: true, z0: -0.05 }); k.tube([[3.72 + i * 1.5, 24.2, -0.1], [3.72 + i * 1.5, 26.9, -0.1]], 0.04, 4, 'lesK'); } k.at();
    }] });
})();
