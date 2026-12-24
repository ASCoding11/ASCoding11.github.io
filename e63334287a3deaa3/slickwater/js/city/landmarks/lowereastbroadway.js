/*
 * 70 East Broadway, on the corner before the Manhattan Bridge's viaduct: white panels, bands and strips of ochre, wide dark windows running round the corner.
 * Outline and height: the City's model; the front: photographs (credits/lowereast.md). Shop names are ours.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, E = RP.LowerEast, P0 = { plain: true };
  S('leqW', { kind: 0, tex: 'stucco', wall: '#c3c8c9', rough: 0.4, metal: 0.1 }); S('leqO', { kind: 0, tex: 'stucco', wall: '#b1803f', rough: 0.6 }); S('leqG', { kind: 1, bay: 1.7, fh: 2.4, w: 1.64, h: 2.32, sill: 0.04, px: 1, py: 1, fr: 0.03, dep: 0.05, tex: 'stucco', wall: '#22272a', mu: '#22272a', bl: 0.25, lit: 0.9, e: 0, f0: 0.12, rough: 0.35 }); S('leqT', { kind: 0, tex: 'stucco', wall: '#30383c', rough: 0.3 });
  function flat(k, a, b, y0, y1, z, s) { if (b - a > 0.02 && y1 - y0 > 0.02) k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], s, P0); }
  E.OUT['70 East Broadway'] = 1;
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
})();
