/*
 * More of the Lower East Side beside its photographs (credits/lowereast.md): 82 Rutgers Slip in brick and cream bands, the school at 70 Mulberry as the fire of 2020 left it (two floors and the corner tower),
 * 90 Rivington, the post office in Doyers Street, the porch of the old savings bank on the Bowery; and colours put right on houses that other files draw.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, E = RP.LowerEast, U = E.kit, P0 = { plain: true }, flat = U.flat, arch = U.arch, shops = U.shops, un = { under: true }, nt = { top: false };
  function each(n, f) { for (var i = 0; i < n; i++) f(i); }
  function rows(Y, o) { return Y.map(function (y) { var q = { y: y }, j; for (j in o) q[j] = o[j]; return q; }); }
  function paint(n, c, t, r) { S(n, { kind: 0, tex: t || 'stucco', wall: c, rough: r || 0.75 }); }

  // the synagogue at 13 Pike Street is painted pale grey, not cream
  ['mPkS', 'mPkP'].forEach(function (n) { if (L.S[n]) L.S[n].wall = '#b3b4af'; });

  // ==================================================================================== 82 Rutgers Slip (1997): orange-red brick, a cream band under every row of windows, a cream top floor
  E.OUT['82 Rutgers Slip'] = 1; paint('lvBr', '#8a4a35', 'brick', 0.9); paint('lvCr', '#c3b591', 'brickbuff', 0.9); paint('lvIr', '#23282a', 0, 0.5);
  S('lvTw', { kind: 1, bay: 2.9, fh: 2.88, w: 1.65, h: 1.5, sill: 0.95, bn: 1, bh: 0.42, px: 2, py: 1, fr: 0.05, dep: 0.1, tex: 'brick', wall: '#8a4a35', sp: '#c3b591', mu: '#cfccc2', bl: 0.5, lit: 0.95, e: 0.2 }); S('lvTy', { wall: '#bfa676', tex: 'brickbuff' }, 'lvTw');
  (function () {
    var B = [2176.1, 4822.1, 2198.1, 4849.9, 2214.6, 4836.1, 2212.9, 4833.6, 2218.5, 4829.6, 2212.3, 4820.8, 2217.2, 4817.4, 2218.1, 4818.6, 2221.7, 4816, 2220.9, 4814.7, 2225, 4811.8, 2226, 4813, 2232.3, 4808.5, 2231.4, 4807, 2238.5, 4801.9, 2228.6, 4788.1, 2206.9, 4803.7, 2205.4, 4801.9, 2201.8, 4804.4, 2200.6, 4803, 2197.1, 4805.5, 2197.8, 4806.6, 2188.8, 4813, 2188, 4812, 2181.4, 4816.7, 2182.1, 4817.8],
      T = [2176.1, 4822.1, 2186.4, 4835, 2191.5, 4831.3, 2192.1, 4832, 2200.7, 4825.9, 2200.2, 4825.1, 2204.4, 4822, 2205.2, 4822.9, 2210.7, 4818.9, 2212.3, 4820.9, 2217.2, 4817.4, 2218.1, 4818.6, 2221.7, 4816, 2220.9, 4814.7, 2225, 4811.8, 2226, 4813, 2232.3, 4808.5, 2231.4, 4807, 2238.5, 4801.9, 2228.6, 4788.1, 2206.9, 4803.7, 2205.4, 4801.9, 2201.8, 4804.4, 2200.6, 4803, 2197.1, 4805.5, 2197.8, 4806.6, 2188.8, 4813, 2188, 4812, 2181.4, 4816.7, 2182.1, 4817.8];
    L.add('leRutgers82', { local: false, x: 2207.2, z: 4818.1, near: 150, high: 66, cut: [[2207.2, 4818.1, 1.5]], outline: B, shell: function (k) {
      var b = L.wound(B), t = L.wound(T), i, n = t.length; k.prism(b, 0, 8.9, 'lvTw', { fl: 3 }); k.cap(b, 8.9, 'vTar');
      for (i = 0; i < n; i += 2) { var x0 = t[i], z0 = t[i + 1], x1 = t[(i + 2) % n], z1 = t[(i + 3) % n], l = Math.hypot(x1 - x0, z1 - z0); if (l < 2.2) k.wall(x0, z0, x1, z1, 8.9, 60.4, 'lvBr', P0); else k.wall(x0, z0, x1, z1, 8.9, 60.4, l < 7.5 && l > 4 ? 'lvTy' : 'lvTw', { fl: 18, n: Math.max(1, Math.round(l / 2.9)) }); k.wall(x0, z0, x1, z1, 58.9, 61.2, 'lvCr', P0); }
      k.cap(t, 60.4, 'vTar'); [[[2201, 4805.4, 2204.5, 4810.3, 2209.1, 4807, 2205.4, 4801.9], 66.2], [[2216.6, 4800.2, 2219.7, 4804.6, 2222, 4802.9, 2218.9, 4798.5], 63.3], [[2190, 4823.1, 2193.1, 4827.1, 2195.7, 4825.1, 2192.6, 4821.1], 63.3]].forEach(function (q) { var p = L.wound(q[0]); k.prism(p, 60.4, q[1], 'lvBr', P0); k.cap(p, q[1], 'vTar'); });
    }, detail: [function (k) { var t = L.wound(T), n = t.length, i; for (i = 0; i < n; i += 2) { var l = V.front(k, [t[i], t[i + 1]], [t[(i + 2) % n], t[(i + 3) % n]]); if (l < 2.2) continue; V.slab(k, 0, l, 60.4, 61.3, 0.12, 'lvCr'); V.slab(k, 0, l, 8.8, 9.2, 0.14, 'lvCr'); } }] });
  })();

  // ==================================================================================== the old school at Mulberry and Bayard, 70 Mulberry (1893): the fire of January 2020 took its upper floors. Red brick, green sashes, the stair tower at the corner whose windows climb with the stairs
  E.OUT['70 Mulberry'] = 1; paint('lvSc', '#7d3c2f', 'brick', 0.9); paint('lvSt', '#6d5a50', 'stone'); paint('lvGn', '#2c4a3f', 0, 0.55); paint('lvBn', '#8d1c22', 0, 0.6); S('lvBig', { kind: 1, bay: 1, fh: 2, w: 0.98, h: 1.96, sill: 0.02, px: 1, py: 2, fr: 0.06, dep: 0.08, tex: 'stucco', wall: '#2c4a3f', mu: '#2c4a3f', bl: 0.3, lit: 1, e: 0 });
  (function () {
    var P = [1249.7, 4596.4, 1252.3, 4631.9, 1271.4, 4630, 1280.6, 4629.9, 1279.7, 4617.2, 1278.2, 4617.2, 1278, 4614.6, 1279.5, 4614.4, 1279, 4608.4, 1281.2, 4608.1, 1280, 4592.1, 1264.8, 4593.2, 1264.8, 4595.3], H = 9.4, C = [1280.6, 4629.9], w = 7.4, T = [1273.2, 4622.9, 1273.7, 4630.3, 1280.95, 4630.25, 1280.45, 4622.4];
    function F(at, n, sh) { return { at: at, w: 'lvSc', n: n, rows: rows([[1.6, 4.1], [5.8, 8.2]], { w: 1.5, h: 'flat', t: 'lvSt', g: 'lvBig', f: 'lvGn', bars: 2 }), bands: [[0, 1.0, 0.16, 'lvSt'], [4.7, 5.05, 0.14, 'lvSt'], [9.0, 9.9, 0.2, 'lvSt']], sh: sh }; }
    function tower(k, near) { [[T[2], T[3], T[4], T[5]], [T[4], T[5], T[6], T[7]]].forEach(function (q, j) { var l = V.front(k, [q[0], q[1]], [q[2], q[3]]); each(3, function (i) { each(4, function (m) { var x = l * (0.24 + i * 0.26), y = 5.4 + m * 5.2 + (2 - i) * 1.55; if (y > 23.3) return; var r = { y: [y, y + 1.9], w: 0.85, h: 'flat', t: 'lvSt', g: 'lvBig', f: 'lvGn' }; if (near) U.win(k, x, r); else U.pane(k, x, r); }); });
      if (near) { [0.04, 0.37, 0.63, 0.96].forEach(function (t) { V.slab(k, t * l - 0.24, t * l + 0.24, 5, 25.4, 0.14, 'lvSc', nt); }); V.slab(k, 0, l, 25.2, 25.6, 0.2, 'lvSc', un); V.slab(k, 0, l, 26.4, 27.0, 0.3, 'lvSt', un); V.slab(k, 0, l, 4.7, 5.05, 0.2, 'lvSt', un); [0.2, 0.8].forEach(function (t, i) { if (i === j) return; [-1, 1].forEach(function (d) { k.quad(d < 0 ? [t * l, 5.6, 0.25] : [t * l, 5.6, 1.15], [t * l, 5.6, d < 0 ? 1.15 : 0.25], [t * l, 9.6, d < 0 ? 1.15 : 0.25], [t * l, 9.6, d < 0 ? 0.25 : 1.15], 'lvBn', P0); }); [5.6, 9.6].forEach(function (y) { k.tube([[t * l, y, 0], [t * l, y, 1.25]], 0.03, 4, 'lvIr'); }); V.text(k, 'DANCE', t * l + 0.02, 6.2, 0.01, 0.2, 'vWhite'); }); } }); }
    E.photo('leMulberry70', { P: P, H: H, near: 130, high: 27, cut: [[1270.5, 4609.8, 1.5]], fr: [F([1300, 4600], 5), F([1262, 4650], 6), F([1272, 4580], 5)],
      shell: function (k) { var t = L.wound(T); k.prism(t, 0, 27, 'lvSc', P0); k.cap(t, 27, 'vTar'); tower(k, false); k.at(); }, more: [function (k) { tower(k, true); }] }); void C; void w;
  })();

  // ==================================================================================== 90 Rivington: orange-red brick with green bands, a pink awning, a white fence on the walk
  E.OUT['90 Rivington'] = 1; paint('lvRi', '#944531', 'brick', 0.9); paint('lvGb', '#4f7a4c'); paint('lvPi', '#b8538a', 0, 0.7);
  (function () { var s = shops([[0.24, 0.99, 3.5, { c: 'black', name: '' }]]);
    E.photo('leRivington90', { P: [1781.9, 3769.2, 1789.7, 3768.1, 1792, 3784.7, 1784.3, 3785.8], H: 17.4, cut: [[1788.5, 3776.8, 1]], fr: [{ at: [1790, 3800], w: 'lvRi', base: [3.7, 'lvRi'], rows: rows([[4.6, 6.5], [7.8, 9.6], [10.9, 12.7], [14.0, 15.7]], { w: 1.45, xs: [0.21, 0.52, 0.83], h: 'flat', t: 'lvGb', f: 'lvIr' }), cor: [16.5, 1.0, 0.7, 'lvGb'], esc: [[0.4, 4.7, [4.2, 7.45, 10.55, 13.65], 'lvIr']], sh: function (k, l) { s.far(k, l); flat(k, 0.05 * l, 0.19 * l, 0.3, 2.8, 0.05, 'lphG'); },
      more: function (k, l) { s.near(k, l); k.quad([l * 0.22, 2.9, 1.3], [l, 2.9, 1.3], [l, 3.95, 0.1], [l * 0.22, 3.95, 0.1], 'lvPi', P0); V.slab(k, l * 0.22, l, 2.6, 2.9, 1.3, 'lvPi', { z0: 1.27, under: true }); V.text(k, 'TEA & TOAST  ALL PLANTS', l * 0.61, 2.66, 0.18, 1.32, 'vWhite', { w: 1.4 }); V.rails(k, l * 0.24, l * 0.98, 2.1, 0, 0.95, { s: 'vWhite' }); V.slab(k, l * 0.24, l * 0.98, 0.9, 1.0, 2.2, 'vWhite', { z0: 2.0, under: true }); each(9, function (i) { k.lathe(l * (0.28 + i * 0.08), 2.1, [[0.1, 1.0], [0.2, 1.12], [0.12, 1.3], [0, 1.36]], 6, i % 3 ? 'lvGb' : 'lvPi'); }); } }] });
  })();

  // ==================================================================================== the post office at the bend of Doyers Street, number 6: stained grey concrete, black window frames with yellow light behind, one bay closed with brown tiles
  paint('lvCo', '#85807b', 'concrete', 0.95); paint('lvCd', '#6b6662', 'concrete', 0.95); paint('lvTl', '#7d5146', 'brick', 0.6); S('lvYe', { kind: 4, wall: '#bda04e', sp: '#968250', tex: 'stucco', glow: 0.7 });
  (function () {
    function glass(k, l, near) { each(6, function (i) { var a = l * i / 6 + 0.42, b = l * (i + 1) / 6 - 0.42, c = (a + b) / 2;
      if (i === 4) return flat(k, a, b, 0, 3.15, 0.02, 'lvTl'); flat(k, a, b, 0, 3.15, 0.02, 'lvIr'); if (i === 5) return flat(k, a + 0.2, b - 0.9, 0.05, 2.3, 0.04, 'lvSt');
      [[a + 0.08, c - 0.05], [c + 0.05, b - 0.08]].forEach(function (q) { flat(k, q[0], q[1], i === 2 ? 0.25 : 1.1, 2.3, 0.04, i === 2 ? 'lphG' : 'lvYe'); flat(k, q[0], q[1], 2.42, 3.05, 0.04, 'lvYe'); }); if (near && i === 2) k.tube([[c - 0.14, 0.95, 0.1], [c - 0.14, 1.35, 0.1]], 0.03, 5, 'vSteel'); }); }
    function piers(k, l) { each(7, function (i) { var x = l * i / 6; V.slab(k, Math.max(0, x - 0.42), Math.min(l, x + 0.42), 0, 3.15, 0.4, 'lvCo', { z0: 0 }); }); V.slab(k, 0, l, 3.15, 5.1, 0.42, 'lvCo', { z0: 0, under: true }); }
    E.photo('lePostOffice', { P: [1424.6, 4719.8, 1419.1, 4720, 1419.2, 4733, 1438.4, 4733.5, 1438.3, 4714.1, 1432.5, 4714.4, 1432.3, 4719.4], H: 4.9, s: 'lvCd', near: 80, fr: [{ at: [1430, 4745], w: 'lvCd', rows: [], sh: function (k, l) { glass(k, l, false); piers(k, l); },
      more: function (k, l) { glass(k, l, true); piers(k, l); each(26, function (i) { var x = l * (i + 0.4) / 26, w = 0.03 + (i * 7 % 5) * 0.025; flat(k, x - w, x + w, 3.4 + (i * 3 % 5) * 0.3, 5.08, 0.425, 'lvCd'); }); V.text(k, 'UNITED STATES POST OFFICE', l * 0.74, 4.45, 0.28, 0.45, 'vWhite'); V.text(k, 'CHINATOWN STATION', l * 0.74, 4.05, 0.2, 0.45, 'vWhite', { w: 1.1 }); V.slab(k, l * 0.44 - 0.5, l * 0.44 + 0.5, 3.85, 4.75, 0.48, 'lvSt', { z0: 0.42 }); k.tube([[l - 0.6, 4.2, 0.4], [l - 0.1, 6.4, 1.7]], 0.04, 4, 'vSteel'); } }] });
  })();

  // ==================================================================================== the savings bank, 130 Bowery (1895), beside its photograph: behind the two great columns a deep porch under a coffered vault, lions on the steps, a clock and reclining figures in the gable.
  //   The front on Grand Street is as villageseast.js has it
  paint('lvBk', '#b3a892', 'stone', 0.85); S('lvBk', { jw: 1.6, jh: 0.7 }, 'lvBk'); paint('lvCf', '#5f5443', 'stone'); paint('lvWt', '#c4bdac', 'stone');
  (function () {
    var A = [1358, 4173.8, 1364.3, 4203, 1392, 4200.8, 1390.9, 4186.4, 1422, 4183.9, 1418.8, 4169], a = [1422, 4183.9], b = [1418.8, 4169], G = [[1364.3, 4203], [1392, 4200.8]], L0 = Math.hypot(3.2, 14.9), yaw = Math.atan2(14.9, -3.2), c = L0 / 2, R = 3, SP = 7.9, D = 5.2;
    function W(x, z) { return [a[0] + x * Math.cos(yaw) + z * Math.sin(yaw), a[1] - x * Math.sin(yaw) + z * Math.cos(yaw)]; }
    var N = A.slice(0, 10).concat(W(2.5, 0), W(2.5, -1), W(c - R, -1), W(c - R, -D), W(c + R, -D), W(c + R, -1), W(L0 - 2.5, -1), W(L0 - 2.5, 0), b), PT = [[c - R, SP]]; each(12, function (i) { var t = Math.PI * (1 - (i + 1) / 12); PT.push([c + R * Math.cos(t), SP + R * Math.sin(t)]); });
    Object.assign(L.by.bowery130, { high: 26, outline: A, shell: function (k) {
      var l, i; V.block(k, N, [[0, 13.4, 'lvBk', 1]], []); V.block(k, A, [[13.4, 17.2, 'lvBk', 1]], [[15.6, 1.5, 1, 'lvBk']]); k.prism([1362, 4176, 1367, 4200, 1389, 4198.4, 1388, 4174], 17.2, 23.4, 'lvBk', { top: 'vTar' }); k.lathe(1377, 4187, [[8, 23.2], [8, 24.6], [0, 29.2]], 4, 'lphG', { flat: true, a0: Math.PI / 4 - 0.1 });
      l = V.front(k, a, b); k.quad([2.5, 13.4, -1], [l - 2.5, 13.4, -1], [l - 2.5, 13.4, 0], [2.5, 13.4, 0], 'lvBk', P0);
      each(12, function (i) { var p = PT[i], q = PT[i + 1]; k.quad([p[0], p[1], -1], [q[0], q[1], -1], [q[0], 13.4, -1], [p[0], 13.4, -1], 'lvBk', P0); k.quad([p[0], p[1], -1], [p[0], p[1], -D], [q[0], q[1], -D], [q[0], q[1], -1], 'lvBk', P0); });
      k.quad([2.5, 0.92, 0], [l - 2.5, 0.92, 0], [l - 2.5, 0.92, -1], [2.5, 0.92, -1], 'lvBk', P0); k.quad([c - R, 0.92, -1], [c + R, 0.92, -1], [c + R, 0.92, -D], [c - R, 0.92, -D], 'lvBk', P0); V.solid(k, 2.5, l - 2.5, -1, 0, 0, 0.92); V.solid(k, c - R, c + R, -D, -1, 0, 0.92);
      V.pane(k, V.round(c, SP + 0.1, 5.2, 0.2), 0.05 - D, 'lvIr'); V.ped(k, c, 17, 0.4, l, 3.4, 1, 'lvBk', 'lvBk'); [0.9, 0.72, 0.54, 0.36, 0.18].forEach(function (h, i) { V.slab(k, 0, l, 0, h, 1.7 + i * 0.32, 'lvBk'); V.solid(k, 0, l, 0, 1.7 + i * 0.32, 0, h); });
      [0, l - 2.5].forEach(function (x) { V.slab(k, x, x + 2.5, 0.9, 15.4, 1.5, 'lvBk'); }); V.slab(k, 0, l, 13.4, 15.6, 1.5, 'lvBk', { under: true }); l = V.front(k, G[0], G[1]); for (i = 0; i < 5; i++) V.pane(k, V.round((i + 0.5) * l / 5, 2.4, 2.4, 6), 0.05, 'stG');
    }, detail: [function (k) {
      var l = V.front(k, a, b), i, j; [4, l - 4].forEach(function (x) { k.column(x, 0.55, 0.8, 0.9, 13.4, 'lvBk', { order: 2, n: 18 }); }); V.ring(k, c, SP, R * 2, 0.55, -0.82, 'lvWt', { n: 14, z0: -1, inner: false }); V.slab(k, c - 0.35, c + 0.35, SP + R - 0.1, SP + R + 1.1, -0.6, 'lvWt', { z0: -1, under: true });
      // the coffers
      for (i = 0; i < 9; i++) for (j = 0; j < 6; j++) { [[0.13, 0.03, 'lvCf'], [0.3, 0.045, 'lvWt']].forEach(function (q) { var t0 = Math.PI * (1 - (i + q[0]) / 9), t1 = Math.PI * (1 - (i + 1 - q[0]) / 9), r = R - q[1], z0 = -1.05 - (j + q[0]) * 0.69, z1 = -1.05 - (j + 1 - q[0]) * 0.69; k.quad([c + r * Math.cos(t0), SP + r * Math.sin(t0), z0], [c + r * Math.cos(t0), SP + r * Math.sin(t0), z1], [c + r * Math.cos(t1), SP + r * Math.sin(t1), z1], [c + r * Math.cos(t1), SP + r * Math.sin(t1), z0], q[2], P0); }); }
      V.text(k, 'THE BOWERY SAVINGS BANK', c, 14.15, 0.68, 1.54, 'lvIr', { w: 0.95 }); [1.25, l - 1.25].forEach(function (x) { ['SAFE', 'DEPOSIT', 'VAULT'].forEach(function (w, m) { V.text(k, w, x, 3.0 - m * 0.34, 0.2, 1.53, 'lvIr'); }); V.slab(k, x - 1.35, x + 1.35, 12.5, 13.3, 1.62, 'lvBk', { z0: 1.5, under: true }); });
      V.clock(k, c, 18.45, 0.95, 0.7); [-1, 1].forEach(function (q) { k.tube([[c + q * 1.25, 18.75, 0.8], [c + q * 1.45, 18.3, 0.85], [c + q * 1.8, 17.8, 0.85], [c + q * 2.6, 17.95, 0.95], [c + q * 3.3, 17.65, 0.85]], [0.1, 0.24, 0.27, 0.2, 0.09], 7, 'lvWt'); k.lathe(c + q * 1.22, 0.82, [[0, 18.72], [0.15, 18.85], [0.16, 19.0], [0, 19.13]], 7, 'lvWt'); k.tube([[c + q * 1.4, 18.6, 0.95], [c + q * 1.0, 18.2, 1.0], [c + q * 0.9, 17.7, 0.95]], 0.075, 5, 'lvWt'); k.tube([[c + q * 1.55, 18.5, 0.9], [c + q * 2.1, 18.35, 1.0], [c + q * 2.5, 18.1, 1.05]], 0.075, 5, 'lvWt'); V.slab(k, c + q * 2.5 - 1.1, c + q * 2.5 + 1.1, 17.15, 17.6, 1.05, 'lvWt', { z0: 0.5 }); k.lion(c + q * 4.3, 17.15, 0.85, 1.1, 'lvWt'); k.lion(c + q * 2.1, 1.75, 1.0, 1.35, 'lvWt'); V.slab(k, c + q * 2.1 - 0.5, c + q * 2.1 + 0.5, 0.9, 1.75, 1.75, 'lvWt', { z0: 0.3 });
        k.lathe(c + q * 4.9, 3.6, [[0.2, 0], [0.12, 0.4], [0.07, 0.6], [0.07, 3.1], [0.1, 3.2]], 8, 'lvIr'); k.box(c + q * 4.9, 3.6, 1.1, 0.35, 3.2, 4.2, 'lvIr', P0); V.text(k, 'BALLROOM', c + q * 4.9, 3.55, 0.19, 3.8, 'vWhite'); k.tube([[c + q * 1.1, 1.8, 0.9], [c + q * 1.1, 0.95, 3.3]], 0.035, 5, 'vSteel'); [[0.95, 0.85], [3.25, 0]].forEach(function (p) { k.tube([[c + q * 1.1, p[1], p[0]], [c + q * 1.1, p[1] + 0.95, p[0]]], 0.03, 5, 'lvIr'); });
        k.box(c + q * (R - 0.2), -1.6, 0.12, 1.3, 0.92, 4.6, 'lvIr', P0); });
      // the wall at the back of the porch
      [-1, 0, 1].forEach(function (q) { flat(k, c + q * 1.75 - 0.6, c + q * 1.75 + 0.6, 5.2, 6.5, 0.05 - D, 'lvIr'); each(3, function (m) { V.slab(k, c + q * 1.75 - 0.42 + m * 0.4, c + q * 1.75 - 0.38 + m * 0.4, 5.2, 6.5, 0.1 - D, 'vSteel', { z0: 0.05 - D, top: false }); }); });
      each(7, function (m) { var x = -2.1 + m * 0.7, h = Math.sqrt(Math.max(0.1, 6.6 - x * x)); V.slab(k, c + x - 0.04, c + x + 0.04, SP + 0.2, SP + h, 0.12 - D, 'lvBk', { z0: 0.05 - D, top: false }); }); V.slab(k, c - R, c + R, 6.7, 7.8, 0.25 - D, 'lvBk', { z0: -D, under: true }); V.text(k, 'CHARTERED 1834', c, 7.0, 0.42, 0.27 - D, 'lvIr'); V.slab(k, c - 1.2, c + 1.2, 0.92, 4.3, 0.16 - D, 'lvWt', { z0: -D }); flat(k, c - 0.85, c + 0.85, 0.95, 3.8, 0.18 - D, 'lvIr'); V.text(k, '130', c + 1.9, 3.1, 0.35, 0.03 - D, 'lvIr');
    }, function (k) { var l = V.front(k, G[0], G[1]), i; for (i = 0; i <= 5; i++) V.half(k, 0.8 + (l - 1.6) * i / 5, 0.5, 1, 15.4, 'lvBk', { cor: true }); for (i = 0; i < 5; i++) V.ring(k, (i + 0.5) * l / 5, 8.4, 2.4, 0.35, 0.14, 'lvBk', { n: 9, inner: false, key: true }); V.sign(k, l / 2 - 2.1, l / 2 + 2.1, 13.2, 14.0, 0.1, 'lvBk', 'THE BOWERY SAVINGS BANK', 'vBlack', { h: 0.3 }); }] });
  })();
  V.NAMED['59 Orchard'] = { c: 'teal', name: 'SMALL ROOM GALLERY' };
})();
