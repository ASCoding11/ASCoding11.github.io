/*
 * 75 Essex Street at Broome Street, the old Eastern Dispensary (about 1890): orange brick on a red terracotta ground floor of five arches, windows in groups of two, one, three, one and two,
 * all round-headed at the top, under one heavy dark cornice. Outline and height: the City's model. Front on Essex Street: a photograph (credits/lowereast.md); the Broome Street side is only seen at a slant there, its groups are estimated.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, P0 = { plain: true }, UP = { n: [0, 0, 1] };
  S('ledW', { kind: 1, bay: 1.3, fh: 4.3, w: 1.05, h: 2.45, sill: 0.95, px: 1, py: 2, fr: 0.05, dep: 0.2, tex: 'brickbuff', wall: '#a07a55', mu: '#2f322e', bl: 0.5, lit: 0.8, e: 0.25, rough: 0.9 }); S('ledP', { kind: 0 }, 'ledW');
  S('ledT', { kind: 0, tex: 'brick', wall: '#7c4d41', rough: 0.85 }); S('ledC', { kind: 0, tex: 'stucco', wall: '#37322f', rough: 0.7 }); S('ledR', { kind: 0, tex: 'stucco', wall: '#8b8d8b', rough: 0.5, metal: 0.3 });
  var P = [1910.3, 4006.4, 1922.1, 4004.8, 1925.5, 4030.0, 1913.7, 4031.6], G = 6.0, F = 4.3, T = G + 2 * F, H = 19.6;
  // groups of windows: [middle, how many]; arches of the ground floor: [middle, half width]
  var D = [
    { i: V.facing(P, 1950, 4015), w: [[0.13, 2], [0.32, 1], [0.52, 3], [0.71, 1], [0.88, 2]], a: [0.13, 0.32, 0.52, 0.71, 0.88], r: 1.25 },
    { i: V.facing(P, 1920, 4060), w: [[0.2, 1], [0.5, 2], [0.8, 1]], a: [0.2, 0.5, 0.8], r: 1.2 }];
  function front(k, d) { var e = V.side(P, d.i); return V.front(k, e[0], e[1]); }
  function arch(k, x, y, r, n, z, s) { var Q = [], i; for (i = 0; i <= n; i++) Q.push([x + r * Math.cos(Math.PI * i / n), y + r * Math.sin(Math.PI * i / n), z]); k.poly(Q, s, UP); }
  function flat(k, a, b, y0, y1, z, s) { k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], s, P0); }
  L.add('leDispensary', { local: true, x: 1918, z: 4018, near: 95, high: 14, outline: P, cut: [[1915.3, 4021.2, 1]],
    shell: function (k) {
      V.body(k, P, H, { fronts: [D[0].i, D[1].i], par: 0.3, s: 'ledP' });
      D.forEach(function (d) {
        var l = front(k, d), x = 0; flat(k, 0, l, 0, G, 0, 'ledT'); flat(k, 0, l, T, H, 0, 'ledP');
        d.w.forEach(function (g) { var a = g[0] * l - g[1] * 0.7, b = a + g[1] * 1.4, i; flat(k, x, a, G, T, 0, 'ledP'); k.wall(b, 0, a, 0, G, T, 'ledW', { n: g[1], fl: 2, e: 0 }); x = b; for (i = 0; i < g[1]; i++) { var m = a + (i + 0.5) * 1.4; flat(k, m - 0.52, m + 0.52, T + 0.95, T + 2.55, 0.03, 'vSashK'); arch(k, m, T + 2.55, 0.52, 6, 0.03, 'vSashK'); } }); flat(k, x, l, G, T, 0, 'ledP');
        d.a.forEach(function (u) { flat(k, u * l - d.r, u * l + d.r, 0.1, 3.7, 0.03, 'ledR'); arch(k, u * l, 3.7, d.r, 6, 0.03, 'ledP'); });
        V.slab(k, 0, l, G - 0.35, G, 0.22, 'ledT', { under: true }); V.run(k, 0, l, H - 1.0, [[0.05, 0], [0.12, 0.3], [0.75, 0.6], [0.85, 0.95], [0, 1.0]], 'ledC');
      });
    },
    detail: [function (k) {
      D.forEach(function (d) {
        var l = front(k, d), y, x, i;
        d.a.forEach(function (u) { x = u * l; V.ring(k, x, 3.7, d.r * 2, 0.55, 0.14, 'ledT', { n: 9, inner: false, key: true }); V.slab(k, x - d.r - 0.1, x + d.r + 0.1, 3.4, 3.72, 0.2, 'ledC', { under: true }); for (y = 0.3; y < 3.3; y += 0.3) V.slab(k, x - d.r, x + d.r, y, y + 0.05, 0.05, 'ledC', { top: false }); });
        for (y = 0.75; y < 5.4; y += 0.62) { var at = 0; d.a.concat(1 + (d.r + 0.6) / l).forEach(function (u) { var b = Math.min(l, u * l - d.r - 0.6); if (b > at) V.slab(k, at, b, y, y + 0.06, 0.04, 'ledC', { top: false }); at = u * l + d.r + 0.6; }); }   // the terracotta's courses
        V.slab(k, 0, l, 0, 0.5, 0.12, 'leStone');
        d.w.forEach(function (g) {
          var a = g[0] * l - g[1] * 0.7, b = a + g[1] * 1.4; [G, G + F].forEach(function (y) { V.slab(k, a - 0.15, b + 0.15, y + 0.72, y + 0.93, 0.18, 'ledT', { under: true }); V.slab(k, a - 0.1, b + 0.1, y + 3.42, y + 3.7, 0.08, 'ledT', { under: true }); });
          V.slab(k, a - 0.1, b + 0.1, T + 0.74, T + 0.94, 0.18, 'ledT', { under: true }); for (i = 0; i < g[1]; i++) V.ring(k, a + (i + 0.5) * 1.4, T + 2.55, 1.04, 0.2, 0.09, 'ledT', { n: 7, inner: false });
        });
        V.slab(k, 0, l, T + 2.42, T + 2.5, 0.05, 'ledT', { top: false }); for (x = 0.3; x < l - 0.2; x += 0.62) V.slab(k, x, x + 0.26, H - 0.78, H - 0.42, 0.55, 'ledC', { under: true });
      });
    }] });
})();
