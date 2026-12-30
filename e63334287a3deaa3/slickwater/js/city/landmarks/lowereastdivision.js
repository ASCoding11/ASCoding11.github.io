/*
 * Two corners by the Manhattan Bridge: 88 Division Street, the narrow orange tenement with the round corner and the yellow restaurant sign wrapped about its foot, and 154 Madison Street at Pike,
 * the hotel in grey panels with a small orange square under every window. Outlines and heights: the City's model; fronts: photographs (credits/lowereast.md). Names are ours.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, E = RP.LowerEast, P0 = { plain: true };
  function flat(k, a, b, y0, y1, z, s) { if (b - a > 0.02 && y1 - y0 > 0.02) k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], s, P0); }
  function on(k, P, i) { var e = V.side(P, i); return V.front(k, e[0], e[1]); }
  E.OUT['88 Division'] = E.OUT['154 Madison'] = 1;

  // ---- 88 Division Street
  S('livW', { kind: 1, bay: 2.4, fh: 3.3, w: 1.05, h: 2.0, sill: 0.6, px: 1, py: 2, dep: 0.18, tex: 'brick', wall: '#94523a', mu: '#c9c0ac', bl: 0.5, lit: 1, e: 1 }); S('livB', { kind: 0 }, 'livW'); S('livT', { kind: 0, tex: 'stone', wall: '#a89a80' }); S('livC', { kind: 0, tex: 'stucco', wall: '#3d2a22', rough: 0.7 }); S('livG', { kind: 0, tex: 'stucco', wall: '#23292d', rough: 0.25, f0: 0.1 }); S('livY', { kind: 0, tex: 'stucco', wall: '#d9b235', rough: 0.55 }); S('livR', { kind: 0, tex: 'stucco', wall: '#a8322a', rough: 0.6 });
  var ap = [1734.99, 4566.53], a = [1734.72, 4564.35], b = [1736.79, 4565.27], N = 8, arc = [], i, t, P = [1731.7, 4540.4]; for (i = 0; i <= N; i++) { t = i / N; arc.push((1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * ap[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * ap[1] + t * t * b[1]); }
  P = L.wound(P.concat(arc, [1741.2, 4562.2, 1738.3, 4539.6])); var H = 22.7, G = 4.6, FH = (H - 1.3 - G) / 5, W = V.facing(P, 1722, 4552), F = V.facing(P, 1742, 4572), NO = V.facing(P, 1735, 4530), EA = V.facing(P, 1755, 4550);
  var R = []; for (i = 0; i < P.length / 2; i++) if (i !== W && i !== F && i !== NO && i !== EA) R.push(i);
  L.add('leRoundCorner', { local: true, x: 1736.5, z: 4553, near: 130, high: 23, cut: [[1737.5, 4555.9, 1]], outline: P,
    shell: function (k) {
      V.body(k, P, H, { fronts: [W, F, NO].concat(R), s: 'vParty', par: 0.5 });
      [[W, 9], [F, 2], [NO, 3]].forEach(function (q) { var l = on(k, P, q[0]); flat(k, 0, l, 0, G, 0, 'livB'); k.wall(l, 0, 0, 0, G, H - 1.3, 'livW', { n: q[1], fl: 5, e: q[0] === F ? 0.3 : 0.5 }); flat(k, 0, l, H - 1.3, H + 0.5, 0, 'livB'); });
      R.forEach(function (q) { var l = on(k, P, q); flat(k, 0, l, 0, H + 0.5, 0, 'livB'); });
      [W, F].concat(R).forEach(function (q) { var l = on(k, P, q); V.run(k, 0, l, H - 0.35, V.crown(0.75, 0.8), 'livC'); });
    },
    detail: [function (k) {
      [W, F].concat(R).forEach(function (q) {
        var l = on(k, P, q), round = q !== W && q !== F, n = q === W ? 9 : 2, e = q === F ? 0.3 : 0.5, i, j, y, x;
        for (i = 0; i <= 5; i++) { y = G + i * FH; V.slab(k, 0, l, y - 0.1, y + 0.14, 0.12, 'livT', { under: true, noEnds: round }); }
        if (round) { j = R.indexOf(q); if (j > 1 && j < 6) for (i = 0; i < 5; i++) { y = G + i * FH; flat(k, 0, l, y + 0.6, y + 2.6, 0.03, 'livG'); V.slab(k, 0, l, y + 1.55, y + 1.63, 0.06, 'livT', { noEnds: true }); V.slab(k, 0, l, y + 2.6, y + 2.85, 0.13, 'livT', { under: true, noEnds: true }); } }
        else for (i = 0; i < 5; i++) for (j = 0; j < n; j++) { y = G + i * FH; x = e + (j + 0.5) * (l - 2 * e) / n; if (i === 3) V.ring(k, x, y + 2.35, 1.35, 0.2, 0.09, 'livT', { n: 6, inner: false, z0: 0, rise: 0.62 }); else V.slab(k, x - 0.68, x + 0.68, y + 2.62, y + 2.86, 0.12, 'livT', { under: true }); V.slab(k, x - 0.62, x + 0.62, y + 0.46, y + 0.6, 0.12, 'livT', { under: true }); }
        for (i = 0; i * 0.8 < l - 0.3; i++) { x = 0.15 + i * 0.8; V.slab(k, x, x + 0.2, H - 1.05, H - 0.35, 0.36, 'livC', { under: true }); }
        // the restaurant: panes, and the yellow board running round the corner under a red rim
        var o = round ? 0.14 : 0; flat(k, -o * 0.3, l + o * 0.3, 0.7, 2.85, 0.03, 'livG'); V.slab(k, 0, l, 0, 0.7, 0.07, 'livT', { noEnds: round }); V.slab(k, -o, l + o, 2.85, 3.95, round ? 0.46 : 0.5, 'livY', { under: true, noEnds: round }); V.slab(k, -o, l + o, 3.95, 4.12, round ? 0.5 : 0.56, 'livR', { noEnds: round });
        if (q === F) { V.text(k, 'EIGHTY EIGHT DUMPLINGS', l / 2 + 0.1, 3.25, 0.3, 0.52, 'livR', { w: 1.6 }); V.slab(k, l * 0.5, l * 0.5 + 1.0, 0, 2.6, 0.08, 'livR'); } if (q === W) { V.text(k, 'EIGHTY EIGHT DUMPLINGS', l - 5, 3.2, 0.5, 0.52, 'livR', { w: 1.7 }); V.text(k, 'NOODLES   ROAST DUCK   CONGEE', l - 17, 3.2, 0.36, 0.52, 'livR', { w: 1.6 }); flat(k, 0.4, 5.2, 0.05, 2.7, 0.08, 'abRoll'); flat(k, 5.6, 8.4, 0, 2.85, 0.08, 'livB'); flat(k, 6.4, 7.5, 0.1, 2.4, 0.1, 'livR'); for (i = 0; i <= 9; i++) { x = 8.4 + i * (l - 8.55) / 9; V.slab(k, x, x + 0.14, 0, 2.85, 0.14, 'livR', { top: false }); if (i < 9) { flat(k, x + 0.14, x + (l - 8.55) / 9, 0.1, 0.72, 0.1, 'livR'); V.slab(k, x, x + (l - 8.55) / 9, 2.2, 2.27, 0.08, 'livT'); if (i % 3 === 1) flat(k, x + 0.3, x + 1.2, 1.2, 2.0, 0.05, 'vFace'); if (i === 5) flat(k, x + 0.25, x + (l - 8.55) / 9 - 0.1, 0.1, 2.15, 0.12, 'livT'); } } }
      });
    }, function (k) {
      var l = on(k, P, F), ys = [], i; for (i = 0; i < 5; i++) ys.push(G + i * FH + 0.45); V.escape(k, l / 2, 2.9, ys, { s: 'vBlack', cor: H }); l = on(k, P, W); V.escape(k, l * 0.4, 3.2, ys, { s: 'vBlack', cor: H }); V.blade(k, l - 1.2, 4.4, 0.1, 'NOODLES', 0.5, 1, 'livY', 'livR', 4.6); V.blade(k, l - 1.32, 4.4, 0.1, 'NOODLES', 0.5, -1, 'livY', 'livR', 4.6);
    }] });

  // ---- 154 Madison Street: the hotel at Pike Street
  S('lihP', { kind: 0, tex: 'stucco', wall: '#8d959b', rough: 0.5, metal: 0.15 }); S('lihD', { kind: 0, tex: 'stucco', wall: '#50575d', rough: 0.55 }); S('lihB', { kind: 0, tex: 'stucco', wall: '#372a28', rough: 0.5 }); S('lihO', { kind: 0, tex: 'stucco', wall: '#c4502a', rough: 0.6 }); S('lihF', { kind: 0, tex: 'stucco', wall: '#c9ccca', rough: 0.5 });
  S('lihG', { kind: 1, bay: 1.7, fh: 1.75, w: 1.6, h: 1.66, sill: 0.04, n: 2, mw: 0.06, px: 1, py: 1, dep: 0.06, tex: 'stucco', wall: '#c9ccca', mu: '#c9ccca', bl: 0.6, lit: 1.1, e: 0, f0: 0.08 });
  var Q = L.wound([1921.4, 4717.6, 1927.9, 4712.9, 1945.5, 4737.6, 1939.0, 4742.2]), QH = 21.4, QG = 4.3, QF = 3.1, QE = V.facing(Q, 1950, 4715), QN = V.facing(Q, 1920, 4708), QS = V.facing(Q, 1945, 4750), LONG = [0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0];
  function bays(l, f) { var o = [], X = f === QE ? LONG : [0, 1, 0], u = 0, x = 0.35, w; X.forEach(function (b) { u += b ? 0.62 : 1; }); w = (l - 0.7) / u; X.forEach(function (b) { var q = w * (b ? 0.62 : 1); o.push([x, x + q, b]); x += q; }); return o; }
  L.add('leOrangeHotel', { local: true, x: 1933.5, z: 4727.5, near: 130, high: 22, cut: [[1932.6, 4728.0, 1]], outline: Q,
    shell: function (k) {
      V.body(k, Q, QH, { fronts: [QE, QN, QS], s: 'lihD', par: 0.1 }); [QE, QN, QS].forEach(function (f) { var l = on(k, Q, f), i; flat(k, 0, l, 0, QG, 0, 'lihB'); flat(k, 0, l, QG, QG + 5 * QF, 0, f === QS ? 'lihD' : 'lihP'); flat(k, 0, l, QG + 5 * QF, QH, 0, 'lihB'); if (f === QS) return;
        bays(l, f).forEach(function (b) { if (b[2]) flat(k, b[0], b[1], QG, QG + 5 * QF, 0.03, 'lihB'); for (i = 0; i < 5; i++) { var y = QG + i * QF, c = (b[0] + b[1]) / 2, w = b[2] ? 0.42 : 0.85; k.wall(c + w, 0.05, c - w, 0.05, y + (b[2] ? 1.35 : 0.95), y + (b[2] ? 2.2 : 2.7), 'lihG', { n: 1, fl: 1 }); } }); });
      k.at(); k.prism(L.wound([1926.4, 4721.0, 1930.0, 4718.4, 1940.0, 4732.4, 1936.4, 4735.0]), QH, 24.4, 'lihB', { plain: true, top: 'vTar' });
    },
    detail: [function (k) {
      [QE, QN].forEach(function (f) {
        var l = on(k, Q, f), i, y; bays(l, f).forEach(function (b, j) { for (i = 0; i < 5; i++) { y = QG + i * QF; var c = (b[0] + b[1]) / 2; if (b[2]) { for (var h = 0; h < 5; h++) V.slab(k, b[0], b[1], y + 0.3 + h * 0.62, y + 0.33 + h * 0.62, 0.045, 'lihD', { noEnds: true, top: false }); continue; } flat(k, b[0] + 0.18, b[1] - 0.18, y + 0.18, y + 0.85, 0.03, 'lihD'); flat(k, f === QN && j === 2 ? c + 0.28 : c - 0.85, f === QN && j === 2 ? c + 0.85 : c - 0.28, y + 0.3, y + 0.9, 0.05, 'lihO'); } });
        for (i = 0; i <= 5; i++) V.slab(k, 0, l, QG + i * QF - 0.03, QG + i * QF + 0.03, 0.045, 'lihD', { noEnds: true, top: false }); V.slab(k, 0, l, QH - 0.12, QH + 0.12, 0.1, 'lihF', { under: true });
        for (i = 0; i < Math.round(l / 2.6); i++) { var x = 0.5 + i * (l - 1) / Math.round(l / 2.6); flat(k, x, x + (l - 1) / Math.round(l / 2.6) - 0.35, 0.5, 3.1, 0.04, 'vPane'); }
      });
      var l = on(k, Q, QN); V.slab(k, -0.4, l + 0.4, 3.75, 3.9, 1.5, 'lihF', { under: true }); V.text(k, 'PIKE SLIP', l * 0.27, QG + 0.02, 0.5, 0.1, 'vWhite', { w: 1.5 }); V.text(k, 'HOTEL', l * 0.8, QG + 0.02, 0.5, 0.1, 'vWhite', { w: 1.5 }); V.disc(k, l / 2 + 0.05, QG + 0.28, 0.44, 0.09, 'lihO', 16);
      l = on(k, Q, QE); V.slab(k, l - 9, l + 0.4, 3.75, 3.9, 1.5, 'lihF', { under: true });
    }] });
})();
