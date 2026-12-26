/*
 * Henry Street 267 and 269: the third house of the Settlement, red brick with a white bracketed cornice and its door under a small white portico, and next to it the firehouse of 1884, brick and dark stone
 * over a red iron front. Outlines and heights: the City's model and the aerial photo; fronts: a photograph (credits/lowereast.md). (263 and 265 are in villagesown.js, and the building at the back that was taken for 267.)
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, E = RP.LowerEast, P0 = { plain: true };
  function flat(k, a, b, y0, y1, z, s) { if (b - a > 0.02 && y1 - y0 > 0.02) k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], s, P0); }
  function on(k, P, i) { var e = V.side(P, i); return V.front(k, e[0], e[1]); }
  E.OUT['265 Henry'] = E.OUT['269 Henry'] = 1;
  var A = L.wound([2440.6, 4210.8, 2446.7, 4206.4, 2454.7, 4217.5, 2448.6, 4221.8]), a = V.side(A, V.facing(A, 2458, 4228));
  V.houses('leHenry267', A, 13.4, [{ a: a[0], b: a[1], n: 3, st: 3, c: 'red', t: 'ital', bh: 1.5, door: 0, tr: 'white', port: true, six: true }], { cut: [[2451.7, 4219.7, 1]], near: 85 });

  // ---- the firehouse, 269 Henry Street
  S('lyeB', { kind: 0, tex: 'brick', wall: '#8d4634' }); S('lyeD', { kind: 0, tex: 'stone', wall: '#4c4541' }); S('lyeS', { kind: 0, tex: 'stone', wall: '#a99c88' }); S('lyeR', { kind: 0, tex: 'stucco', wall: '#a01f1c', rough: 0.45 }); S('lyeP', { kind: 0, tex: 'brick', wall: '#6d3126' }); S('lyeG', { kind: 1, bay: 1.5, fh: 2.2, w: 1.3, h: 2.1, sill: 0.02, px: 1, py: 2, dep: 0.16, tex: 'brick', wall: '#3a3633', mu: '#2c2f30', bl: 0.35, lit: 1, e: 0 }); S('lyeN', { kind: 0, tex: 'stucco', wall: '#22282b', rough: 0.25, f0: 0.1 });
  var F = L.wound([2450.5, 4211.8, 2456.8, 4207.5, 2460.6, 4213.1, 2454.7, 4217.5]), M = L.wound([2442.6, 4200.8, 2449.0, 4196.1, 2456.8, 4207.5, 2450.5, 4211.8]), B = L.wound([2440.1, 4197.4, 2446.7, 4192.6, 2449.0, 4196.1, 2442.6, 4200.8]), i0 = V.facing(F, 2464, 4224), H = 18.0;
  L.add('leEngineHouse', { local: true, x: 2451, z: 4206, near: 100, high: 19, cut: [[2449.4, 4204.9, 1]], outline: [2440.1, 4197.4, 2446.7, 4192.6, 2460.6, 4213.1, 2454.7, 4217.5],
    shell: function (k) {
      V.body(k, F, H, { fronts: [i0], s: 'vParty', par: 0.6 }); k.at(); [[M, 14.2], [B, 5.7]].forEach(function (q) { V.hard(k, q[0], 0, q[1]); k.prism(q[0], 0, q[1], 'vParty', { plain: true, top: 'vTar' }); });
      var l = on(k, F, i0), b = l / 3, j; flat(k, 0, l, 0, 4.6, 0, 'lyeR'); flat(k, 0, l, 4.6, H + 0.6, 0, 'lyeB'); for (j = 0; j < 3; j++) { var x = (j + 0.5) * b; k.wall(x + 0.68, 0.02, x - 0.68, 0.02, 6.6, 8.8, 'lyeG', { n: 1, fl: 1 }); k.wall(x + 0.68, 0.02, x - 0.68, 0.02, 10.5, 12.7, 'lyeG', { n: 1, fl: 1 }); }
      V.run(k, 0, l, H - 0.4, V.crown(0.7, 0.6), 'lyeD');
    },
    detail: [function (k) {
      var l = on(k, F, i0), b = l / 3, i, j, x;
      [[4.6, 5.0, 0.2, 'lyeD'], [6.35, 6.6, 0.12, 'lyeD'], [8.8, 9.2, 0.1, 'lyeD'], [10.25, 10.5, 0.12, 'lyeD'], [12.7, 13.05, 0.1, 'lyeS'], [13.85, 14.05, 0.12, 'lyeD']].forEach(function (q) { V.slab(k, 0, l, q[0], q[1], q[2], q[3], { under: true }); });
      [[5.15, 6.25], [9.3, 10.15], [13.1, 13.8], [16.6, 17.5]].forEach(function (q) { var n = Math.round(l / 0.42), h = q[1] - q[0]; for (i = 0; i < n; i++) V.stroke(k, 0.25 + i * (l - 0.9) / n, q[0], 0.25 + i * (l - 0.9) / n + h * 0.5, q[1], 0.12, 0.03, 'lyeP'); });      // the slanting brickwork
      // the top floor: one wide arch between two pairs of narrow ones
      [[l / 2, 1.35, 14.15, 1.5], [l / 2 - 1.55, 0.72, 14.15, 1.25], [l / 2 - 2.5, 0.72, 14.15, 1.25], [l / 2 + 1.55, 0.72, 14.15, 1.25], [l / 2 + 2.5, 0.72, 14.15, 1.25]].forEach(function (q) {
        var P = [[q[0] - q[1] / 2, q[2], 0.04], [q[0] + q[1] / 2, q[2], 0.04]], m = 8, r = q[1] / 2; for (i = 0; i <= m; i++) P.push([q[0] + Math.cos(Math.PI * i / m) * r, q[2] + q[3] + Math.sin(Math.PI * i / m) * r, 0.04]); k.poly(P, 'lyeN', { n: [0, 0, 1] }); V.ring(k, q[0], q[2] + q[3], q[1] + 0.3, 0.17, 0.12, 'lyeD', { n: 8, inner: false, z0: 0 }); V.slab(k, q[0] - 0.03, q[0] + 0.03, q[2], q[2] + q[3] + r, 0.07, 'lyeD', { top: false }); V.slab(k, q[0] - r, q[0] + r, q[2] + q[3] - 0.08, q[2] + q[3], 0.08, 'lyeD'); });
      [0, l - 0.45].forEach(function (x) { V.slab(k, x, x + 0.45, 5, 15.6, 0.14, 'lyeB', { top: false }); V.slab(k, x - 0.06, x + 0.51, 15.6, H + 0.9, 0.42, 'lyeB', { under: true }); V.slab(k, x - 0.12, x + 0.57, H + 0.9, H + 1.15, 0.5, 'lyeD', { under: true }); });
      // the iron front, all red: four columns, the wide door, a door and a window beside it
      [0.05, 1.45, l - 1.95, l - 0.55].forEach(function (x) { V.slab(k, x, x + 0.5, 0, 0.6, 0.34, 'lyeR'); k.lathe(x + 0.25, 0.14, [[0.2, 0.6], [0.17, 3.3], [0.26, 3.6], [0.27, 3.8]], 8, 'lyeR'); }); V.slab(k, 0, l, 3.8, 4.6, 0.42, 'lyeR', { under: true });
      flat(k, 2.05, l - 2.05, 0.05, 3.5, 0.04, 'lyeP'); for (i = 0; i < 5; i++) V.slab(k, 2.05, l - 2.05, 0.6 + i * 0.6, 0.66 + i * 0.6, 0.07, 'lyeR'); flat(k, 2.3, l - 2.3, 2.45, 2.95, 0.08, 'lyeN'); flat(k, 0.62, 1.4, 0.1, 2.5, 0.04, 'lyeN'); flat(k, l - 1.4, l - 0.62, 1.0, 3.0, 0.04, 'lyeN'); V.text(k, 'ENGINE COMPANY', l / 2, 4.02, 0.38, 0.44, 'vCream', { w: 1.5 });
    }] });
})();
