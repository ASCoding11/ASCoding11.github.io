/*
 * Delancey Street, north side from the old Essex Street Market to the old cinema: the blank slate-blue shop house (122), the low white one (124), the grey base of the blue tower with its bands of windows and planted
 * roof (126), the white corner house of two floors (134), the bank all in pale blue glass, the cinema's huge brick walls (140), and over them 100 Norfolk Street: glass boxes, each hanging out farther than the one below.
 * Also the brick corner with the black two-storey windows at Orchard and Stanton Street (167 Orchard).
 * Outlines and heights: the City's model, the overhangs of 100 Norfolk to about a metre. Fronts: photographs (credits/lowereast.md). All names on the shops are ours.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, E = RP.LowerEast, P0 = { plain: true };
  function flat(k, a, b, y0, y1, z, s) { if (b - a > 0.02 && y1 - y0 > 0.02) k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], s, P0); }
  function win(k, a, b, y0, y1, z, s, n, f) { k.wall(b, z, a, z, y0, y1, s, { n: n || 1, fl: f || 1, e: 0 }); }
  function on(k, P, i) { var e = V.side(P, i); return V.front(k, e[0], e[1]); }
  function low() { return !!RP.R && RP.R.qname === 'low'; }
  ['122 Delancey', '124 Delancey', '126 Delancey', '134 Delancey', '138 Delancey', '140 Delancey', '100 Norfolk', '167 Orchard'].forEach(function (a) { E.OUT[a] = 1; });

  // ---- 100 Norfolk Street
  S('lunG', { kind: 1, bay: 1.5, fh: 3.1, w: 1.44, h: 2.72, sill: 0.3, px: 1, py: 1, fr: 0.03, dep: 0.03, tex: 'stucco', wall: '#7f898c', mu: '#6e787b', bl: 0.25, lit: 0.9, e: 0, f0: 0.16, rough: 0.35, metal: 0.2 }); S('lunM', { kind: 0, tex: 'stucco', wall: '#5d6567', rough: 0.5, metal: 0.3 }); S('lunK', { kind: 0, tex: 'stucco', wall: '#25292b', rough: 0.5 }); S('lunW', { kind: 0, tex: 'stucco', wall: '#a19e95', rough: 0.8 });
  var B = [[[1996.5, 3866.6, 2019.3, 3863.6, 2021.4, 3879.6, 1998.6, 3882.6], 0, 19.0], [[1996.5, 3866.6, 2022.0, 3863.2, 2024.4, 3881.6, 1998.9, 3885.0], 19.0, 25.3], [[2000.4, 3866.1, 2024.8, 3862.9, 2027.5, 3883.4, 2003.1, 3886.6], 25.3, 31.6], [[2003.4, 3865.7, 2027.2, 3862.6, 2030.1, 3884.8, 2006.3, 3887.9], 31.6, 38.0]];
  var T0 = {
    shell: function (k) {
      B.forEach(function (b, j) {
        var P = L.wound(b[0]), n = P.length / 2, i; k.at(); V.hard(k, P, b[1], b[2]); for (i = 0; i < n; i++) { var l = on(k, P, i); k.wall(l, 0, 0, 0, b[1] + (j ? 0.25 : 4.2), b[2] - 0.3, 'lunG', { fl: j ? 2 : 5, e: 0 }); flat(k, 0, l, b[2] - 0.3, b[2], 0, 'lunM'); if (j) flat(k, 0, l, b[1], b[1] + 0.25, 0, 'lunM'); else k.wall(l, 0, 0, 0, 0, 4.2, 'vPane', { fl: 1 }); }
        k.at(); k.cap(P, b[2], j === 3 ? 'gravel' : 'vTar'); if (j) { var Q = [], q; for (q = n - 1; q >= 0; q--) Q.push([P[q * 2], b[1], P[q * 2 + 1]]); k.poly(Q, 'lunK', { n: [0, -1, 0] }); }
      });
      k.box(2010, 3870, 6, 5, 38, 41.4, 'lunK', { yaw: 0.13, plain: true, top: 'vTar' });
      var T = [2005.4, 3872.4, 2029.0, 3869.4, 2031.2, 3886.0, 2007.6, 3889.0]; k.prism(T, 41.0, 41.3, 'lunW', P0); k.cap(T, 41.3, 'lunW'); k.poly([3, 2, 1, 0].map(function (q) { return [T[q * 2], 41.0, T[q * 2 + 1]]; }), 'lunW', { n: [0, -1, 0] });     // the slatted roof over the terrace
    },
    detail: [function (k) {
      B.forEach(function (b, j) { var P = L.wound(b[0]), n = P.length / 2, i, y; for (i = 0; i < n; i++) { var l = on(k, P, i), m = Math.round(l / 1.5), q, fl = j ? 2 : 5, y0 = b[1] + (j ? 0.25 : 4.2), fh = (b[2] - 0.3 - y0) / fl; for (y = 0; y <= fl; y++) V.slab(k, 0, l, y0 + y * fh - 0.1, y0 + y * fh + 0.1, 0.05, 'lunM', { noEnds: true, top: false }); if (!low()) for (q = 0; q <= m; q += 1) V.slab(k, Math.min(l - 0.05, q * l / m), Math.min(l, q * l / m + 0.05), y0, b[2] - 0.3, 0.04, 'lunM', { top: false }); } });
      var T = B[3][0], e = V.side(T, V.facing(T, 2020, 3930)), l = V.front(k, e[0], e[1]), i; for (i = 0; i <= 5; i++) k.box(0.4 + i * (l - 0.8) / 5, -0.4, 0.14, 0.14, 38, 41, 'lunW', { plain: true }); V.slab(k, 0, l, 38, 39.05, 0.02, 'lunG', { z0: 0 }); for (i = 0; i < 26; i++) V.slab(k, 0.3 + i * l / 26, 0.3 + i * l / 26 + 0.12, 40.78, 41.0, 1.1, 'lunW', { z0: -13, under: true });
      // the slanting legs of the street floor
      var P = B[0][0], f = V.side(P, V.facing(P, 1975, 3873)); l = V.front(k, f[0], f[1]); for (i = 0; i < 4; i++) V.stroke(k, 1.5 + i * 4, 0, 3.4 + i * 4, 4.2, 0.4, 0.12, 'lunM');
    }] };

  // ---- 134 Delancey and the bank next to it
  S('lunB', { kind: 0, tex: 'brick', wall: '#b9b5a9', rough: 0.85 }); S('lunN', { kind: 0, tex: 'stucco', wall: '#3b241f', rough: 0.7 }); S('lunC', { kind: 0, tex: 'stucco', wall: '#4b6a7e', rough: 0.35, metal: 0.2 }); S('lunP', { kind: 1, bay: 1.5, fh: 2.6, w: 1.45, h: 2.5, sill: 0.05, px: 1, py: 1, fr: 0.03, dep: 0.03, tex: 'stucco', wall: '#7d99a8', mu: '#d3d8d9', bl: 0.8, lit: 1, e: 0, f0: 0.12, rough: 0.35 });
  var W = [1998.5, 3882.5, 2013.5, 3880.6, 2015.3, 3894.9, 2000.4, 3896.9], K = [2013.6, 3880.6, 2028.9, 3878.6, 2030.6, 3892.9, 2015.4, 3894.9], WS = V.facing(W, 2008, 3925), WW = V.facing(W, 1980, 3890), KS = V.facing(K, 2023, 3925);
  var T1 = {
    shell: function (k) { V.body(k, W, 8.9, { fronts: [WS, WW], s: 'lunB', par: 0.6 }); [WS, WW].forEach(function (i) { var l = on(k, W, i), n = Math.round(l / 5), j; flat(k, 0, l, 0, 9.5, 0, 'lunB'); flat(k, 0, l, 0, 4.7, 0.02, 'lunN'); for (j = 0; j < n; j++) win(k, (j + 0.5) * l / n - 0.95, (j + 0.5) * l / n + 0.95, 5.3, 7.4, 0.04, 'lewD', 2); V.run(k, 0, l, 8.0, V.belt(0.35, 0.35), 'lunB'); }); },
    detail: [function (k) { [WS, WW].forEach(function (i, q) { var l = on(k, W, i), n = Math.round(l / 5), j, m = q ? 3 : 2; for (j = 0; j < n; j++) { var x = (j + 0.5) * l / n; V.slab(k, x - 1.05, x + 1.05, 5.12, 5.3, 0.12, 'lunB', { under: true }); V.slab(k, x - 0.08, x + 0.08, 5.3, 7.4, 0.1, 'lunB', { top: false }); } for (j = 0; j < 30; j++) V.slab(k, 0.05 + j * l / 30, 0.05 + j * l / 30 + 0.2, 7.78, 8.0, 0.18, 'lunB', { under: true }); var N = [['GOLD & SILVER SMITH', 'wood', 'Wine'], ['WATCHES REPAIRED', 'wood', 'Wine'], ['ONLY ONIONS', 'white', null], ['GOLD & SILVER SMITH', 'wood', 'Wine'], ['EMPANADAS', 'red', 'Red']]; for (j = 0; j < m; j++) { var o = N[(j + q * 2) % 5]; V.shop(k, l * j / m + 0.15, l * (j + 1) / m - 0.15, 4.5, { c: o[1], name: o[0], aw: o[2] }, true); } }); }] };
  var T2 = {
    shell: function (k) { V.body(k, K, 11.4, { fronts: [KS], s: 'lunC', par: 0.4 }); k.at(); k.prism([2019.4, 3863.6, 2022.6, 3863.1, 2021.4, 3853.9, 2025.4, 3853.4, 2028.9, 3878.6, 2021.4, 3879.6], 0, 5.9, 'vParty', P0); k.cap([2019.4, 3863.6, 2022.6, 3863.1, 2021.4, 3853.9, 2025.4, 3853.4, 2028.9, 3878.6, 2021.4, 3879.6], 5.9, 'vTar'); V.hard(k, [2020.4, 3863.6, 2026.8, 3862.7, 2028.9, 3878.6, 2021.4, 3879.6], 0, 5.9); var l = on(k, K, KS), i; for (i = 0; i < 4; i++) { flat(k, 0, l, i * 2.95, i * 2.95 + 0.75, 0.02, 'lunC'); win(k, 0, l, i * 2.95 + 0.75, Math.min(11.8, i * 2.95 + 2.95), 0.02, 'lunP', 10); } },
    detail: [function (k) { var l = on(k, K, KS), i; for (i = 0; i <= 10; i++) V.slab(k, Math.max(0, i * l / 10 - 0.04), Math.min(l, i * l / 10 + 0.04), 0, 11.8, 0.1, 'lunW', { top: false }); for (i = 1; i < 4; i++) V.slab(k, 0, l, i * 2.95 - 0.03, i * 2.95 + 0.03, 0.09, 'lunW', { noEnds: true }); V.sign(k, 0.6, 7.4, 2.7, 3.6, 0.2, 'lunC', 'PENNY WISE BANK', 'vWhite'); k.quad([l - 4.2, 0.15, 0.12], [l - 2.2, 0.15, 0.12], [l - 2.2, 2.6, 0.12], [l - 4.2, 2.6, 0.12], 'vDoor', P0); }] };
  // (one landmark: the tower hangs over the two houses in front of it)
  L.add('leNorfolk', { local: true, x: 2012, z: 3880, near: 160, high: 41, outline: [1996.5, 3866.6, 2022.6, 3863.1, 2028.9, 3878.6, 2030.6, 3892.9, 2000.4, 3896.9, 1998.5, 3882.5], cut: [[2008.4, 3872.4, 1], [2002.3, 3891.8, 1], [2009.8, 3890.8, 1], [2026.0, 3873.4, 1]],
    shell: function (k) { [T0, T1, T2].forEach(function (t) { k.at(); t.shell(k); }); }, detail: [T0, T1, T2].map(function (t) { return function (k) { k.at(); t.detail[0](k); }; }) });

  // ---- 140 Delancey: the cinema of the thirties, brick without a window, a pale frieze round the top, shops and huge signs below
  S('lucB', { kind: 0, tex: 'brick', wall: '#684a3d', rough: 0.9 }); S('lucF', { kind: 0, tex: 'stone', wall: '#aca595', rough: 0.85 }); S('lucR', { kind: 0, tex: 'stucco', wall: '#a3271f', rough: 0.5 });
  var M = [2030.0, 3856.5, 2056.3, 3853.1, 2061.0, 3889.0, 2034.7, 3892.4], MS = V.facing(M, 2049, 3930), ME = V.facing(M, 2090, 3870), N1 = [2025.6, 3855.1, 2029.8, 3854.5, 2034.7, 3892.4, 2030.6, 3892.9], NS = V.facing(N1, 2032, 3930), MW = V.facing(M, 2010, 3875);
  L.add('leCinema', { local: true, x: 2045.5, z: 3872.5, near: 130, high: 21, outline: M, cut: [[2038.9, 3868.3, 1]],
    shell: function (k) {
      V.body(k, M, 19.2, { fronts: [MS, ME, MW], s: 'lucB', par: 0.9 }); k.at(); V.hard(k, L.wound(N1), 0, 5); k.cap(L.wound(N1), 5, 'vTar'); var q0 = V.side(N1, NS), l0 = V.front(k, q0[0], q0[1]); flat(k, 0, l0, 0, 5.4, 0, 'lunK'); k.at(); k.box(2050, 3859, 9, 8, 19.2, 26, 'lucB', { yaw: 0.13, plain: true, top: 'vTar' });
      [MS, ME, MW].forEach(function (i) { var l = on(k, M, i); flat(k, 0, l, i === MW ? 0 : 0, 20.1, 0, 'lucB'); flat(k, 0, l, 16.9, 18.7, 0.05, 'lucF'); if (i !== MW) V.run(k, 0, l, 19.6, V.belt(0.5, 0.35), 'lucF'); if (i === MS) { flat(k, 0, l, 0, 4.4, 0.03, 'lunK'); flat(k, 1, 9.5, 5.4, 10.6, 0.2, 'lunW'); flat(k, 14, l - 1, 5.2, 8.2, 0.2, 'lucR'); } });
    },
    detail: [function (k) {
      var l = on(k, M, MS), i, x; for (i = 0; i < 5; i++) { x = 2.6 + i * (l - 5.2) / 4; V.slab(k, x - 0.7, x + 0.7, 11.6, 15.9, 0.12, 'lucB'); V.slab(k, x - 0.45, x + 0.45, 11.9, 15.6, 0.15, 'lucF', { under: true }); flat(k, x - 0.3, x + 0.3, 12.05, 15.45, 0.155, 'lucB'); }
      for (i = 0; i < 26; i++) { x = 0.35 + i * (l - 0.7) / 26; V.slab(k, x, x + 0.55, 17.2, 18.4, 0.14, 'lucF'); V.disc(k, x + 0.28, 17.8, 0.2, 0.15, 'lucB', 6); }
      V.slab(k, 0.9, 9.6, 5.3, 10.7, 0.24, 'lunW', { under: true }); V.text(k, 'EVERYTHING', 5.2, 8.9, 0.95, 0.27, 'lucR', { w: 1.6 }); V.text(k, 'MUST', 5.2, 7.3, 1.15, 0.27, 'lucR', { w: 1.6 }); V.text(k, 'STAY', 5.2, 5.7, 1.15, 0.27, 'lucR', { w: 1.6 }); V.sign(k, 14, l - 1, 5.2, 8.2, 0.26, 'lucR', 'BARGAIN AISLE', 'vWhite', { h: 1.3 });
      var N = [['SHOES BY THE POUND', 'red'], ['MATTRESS KINGDOM', 'blue'], ['CHICKEN & CHIPS', 'white'], ['CLEAN SPECTACLES', 'black']]; for (i = 0; i < 4; i++) V.shop(k, l * i / 4 + 0.15, l * (i + 1) / 4 - 0.15, 4.3, { c: N[i][1], name: N[i][0] }, true);
      l = on(k, N1, NS); V.shop(k, 0.05, l - 0.05, 4.6, { c: 'green', name: 'KEYS CUT' }, true);
    }, function (k) {
      var l = on(k, M, ME), i, x; for (i = 0; i < 6; i++) { x = 3 + i * (l - 6) / 5; V.slab(k, x - 0.55, x + 0.55, 5, 16.3, 0.14, 'lucB'); } k.quad([5, 0.15, 0.06], [7, 0.15, 0.06], [7, 2.6, 0.06], [5, 2.6, 0.06], 'vDoor', P0); k.quad([l - 9, 0.15, 0.06], [l - 7, 0.15, 0.06], [l - 7, 2.6, 0.06], [l - 9, 2.6, 0.06], 'vDoor', P0); V.slab(k, 0, l, 0, 1, 0.1, 'lucF');
      var ys = [4.2, 8.2, 12.2]; ys.forEach(function (y) { V.slab(k, l - 9.4, l - 4.4, y - 0.08, y, 1.1, 'vIron', { under: true }); V.rails(k, l - 9.4, l - 4.4, 1.08, y, 0.95, { gap: 0.6 }); });
    }] });

  // ---- 122, 124 and 126 Delancey, next to the old market
  S('ludB', { kind: 0, tex: 'stucco', wall: '#46535c', rough: 0.8 }); S('ludG', { kind: 0, tex: 'stone', wall: '#97948a', rough: 0.85 }); S('ludW', { kind: 1, bay: 1.6, fh: 1.9, w: 1.54, h: 1.8, sill: 0.04, px: 1, py: 1, fr: 0.05, dep: 0.1, tex: 'stucco', wall: '#54585a', mu: '#54585a', bl: 0.4, lit: 1, e: 0 }); S('ludT', { kind: 0, tex: 'stucco', wall: '#4d5c34', sp: '#3d4a2a', rough: 1 });
  var A = [1944.6, 3886.7, 1952.5, 3885.6, 1954.7, 3902.3, 1946.8, 3903.4], AR = [1943.2, 3876.5, 1951.1, 3875.4, 1952.5, 3885.6, 1944.6, 3886.7], C = [1950.6, 3872.4, 1958.3, 3871.3, 1962.3, 3901.3, 1954.6, 3902.3], D = [1980.9, 3868.3, 1984.9, 3898.2, 1962.2, 3901.2, 1958.2, 3871.4], AS = V.facing(A, 1951, 3930), CS = V.facing(C, 1958, 3930), DS = V.facing(D, 1974, 3930), DE = V.facing(D, 2010, 3883);
  L.add('leShopRow', { local: true, x: 1964, z: 3889, near: 120, high: 17, outline: [1944.6, 3886.7, 1980.9, 3868.3, 1984.9, 3898.2, 1946.8, 3903.4], cut: [[1949.6, 3894.5, 1], [1954.7, 3883.3, 1], [1971.0, 3884.1, 1]],
    shell: function (k) {
      V.body(k, A, 16.3, { fronts: [AS], s: 'ludB', par: 0.3 }); k.at(); k.prism(AR, 0, 7.4, 'vParty', P0); k.cap(AR, 7.4, 'vTar'); V.hard(k, L.wound(AR), 0, 7.4); var l = on(k, A, AS); flat(k, 0, l, 0, 16.6, 0, 'ludB'); flat(k, 0.2, l - 0.2, 0, 4.0, 0.02, 'lunK');
      k.at(); V.body(k, C, 5.4, { fronts: [CS], s: 'lunW', par: 0.3 }); l = on(k, C, CS); flat(k, 0, l, 4.0, 8.4, 0, 'lunW'); flat(k, 0, l, 0, 4.0, 0, 'lucR'); k.quad([l, 5, -0.3], [0, 5, -0.3], [0, 8.4, -0.3], [l, 8.4, -0.3], 'lunW', P0); k.quad([0, 8.4, 0], [l, 8.4, 0], [l, 8.4, -0.3], [0, 8.4, -0.3], 'lunW', P0);
      k.at(); V.body(k, D, 11.4, { fronts: [DS, DE], s: 'ludG', par: 0.9, roof: 'ludT' }); [DS, DE].forEach(function (i) { var l = on(k, D, i), n = Math.round(l / 1.6); flat(k, 0, l, 0, 12.3, 0, 'ludG'); flat(k, 0, l, 0, 4.0, 0.02, 'lunK'); win(k, 0.9, l - 0.9, 5.3, 7.2, 0.03, 'ludW', n - 1); win(k, 0.9, l - 0.9, 8.7, 10.6, 0.03, 'ludW', n - 1); });
    },
    detail: [function (k) {
      var l = on(k, A, AS), i; V.text(k, 'TIP TOE', l / 2, 10.3, 1.05, 0.12, 'vWhite', { w: 1.5 }); V.slab(k, 0.1, l - 0.1, 6.0, 8.4, 0.14, 'lunK', { under: true }); for (i = 0; i < 4; i++) V.slab(k, 0.4 + i * (l - 0.6) / 4, 0.2 + (i + 1) * (l - 0.6) / 4, 5.0, 5.8, 0.16, 'lunW', { under: true }); V.shop(k, 0.2, l - 0.2, 4.1, { c: 'black', name: 'TIP TOE SNEAKERS' }, true);
      l = on(k, C, CS); V.text(k, 'HAPPY HEELS', l / 2, 6.0, 0.8, 0.06, 'lucR', { w: 1.7 }); V.text(k, 'SHOES FOR THE WHOLE FAMILY', l / 2, 5.1, 0.32, 0.06, 'lucR', { w: 1.3 }); V.shop(k, 0.15, l - 0.15, 4.0, { c: 'red', name: 'HAPPY HEELS' }, true);
      [DS, DE].forEach(function (f, q) { l = on(k, D, f); [5.3, 7.2, 8.7, 10.6].forEach(function (y) { V.slab(k, 0.6, l - 0.6, y - 0.1, y + 0.1, 0.14, 'ludG', { under: true }); }); for (i = 0; i <= 5; i++) V.slab(k, Math.min(l - 0.5, i * (l - 0.5) / 5), Math.min(l, i * (l - 0.5) / 5 + 0.5), 4.1, 12.3, 0.16, 'ludG'); V.slab(k, 0, l, 4.0, 4.5, 0.3, 'ludG', { under: true }); var N = [['PHARMACY', 'white'], ['VISION & HEARING', 'green'], ['CLINIC', 'blue'], ['BURGERS', 'yellow'], ['NAIL SALON', 'pink']], m = q ? 4 : 4; for (i = 0; i < m; i++) V.shop(k, l * i / m + 0.3, l * (i + 1) / m - 0.3, 3.9, { c: N[(i + q * 3) % 5][1], name: N[(i + q * 3) % 5][0] }, true); });
    }] });

  // ---- 167 Orchard Street at Stanton: red brick, black windows two storeys high
  S('luoB', { kind: 0, tex: 'brick', wall: '#8d5140', rough: 0.9 }); S('luoD', { kind: 0, tex: 'brick', wall: '#6e3b30', rough: 0.95 });
  var O = [1729.6, 3669.5, 1737.6, 3668.4, 1740.6, 3690.7, 1732.6, 3691.8], ON = V.facing(O, 1733, 3650), OE = V.facing(O, 1760, 3680);
  function bays(l) { var n = Math.max(1, Math.round(l / 3.7)), r = [], i; for (i = 0; i < n; i++) r.push([(i + 0.5) * l / n - 1.4, (i + 0.5) * l / n + 1.4]); if (n < 3) r = [[l / 2 - 2.2, l / 2 + 2.2]]; return r; }
  L.add('leOrchardBrick', { local: true, x: 1735, z: 3680, near: 110, high: 13, outline: O, cut: [[1734.6, 3682.9, 1]],
    shell: function (k) { V.body(k, O, 11.6, { fronts: [ON, OE], s: 'luoB', par: 0.7 }); [ON, OE].forEach(function (i) { var l = on(k, O, i); flat(k, 0, l, 0, 12.3, 0, 'luoB'); flat(k, 0, l, 0, 3.3, 0.02, 'lunK'); bays(l).forEach(function (b) { flat(k, b[0], b[1], 4.8, 10.3, 0.03, 'lunK'); win(k, b[0], b[1], 4.85, 7.1, 0.05, 'lewD', 4); win(k, b[0], b[1], 7.9, 10.25, 0.05, 'lewD', 4); }); }); },
    detail: [function (k) { [ON, OE].forEach(function (f, q) { var l = on(k, O, f), i; [3.4, 4.55, 10.45, 11.75].forEach(function (y) { V.slab(k, 0, l, y, y + 0.16, 0.08, 'luoD', { under: true }); }); V.slab(k, 0, l, 12.15, 12.35, 0.1, 'lunW', { z0: -0.35, under: true }); bays(l).forEach(function (b) { V.slab(k, b[0] - 0.08, b[1] + 0.08, 7.1, 7.9, 0.14, 'lunK', { under: true }); for (i = 0; i < 4; i++) V.disc(k, b[0] + 0.35 + i * (b[1] - b[0] - 0.7) / 3, 7.5, 0.07, 0.16, 'lunM', 6); for (var y = 0; y < 5; y++) for (i = 0; i < 12; i++) if ((i + y) % 2) V.slab(k, b[0] + i * (b[1] - b[0]) / 12, b[0] + (i + 0.8) * (b[1] - b[0]) / 12, 10.75 + y * 0.18, 10.86 + y * 0.18, 0.05, 'luoD', { top: false }); }); [0.25, l - 0.25].forEach(function (x) { V.slab(k, x - 0.2, x + 0.2, 4.7, 10.4, 0.05, 'luoB'); });
        if (q) { V.shop(k, 0.2, l / 2 - 0.1, 3.3, { c: 'black', name: 'DUCK SOUP', aw: 'Black' }, true); V.shop(k, l / 2 + 0.1, l - 0.2, 3.3, { c: 'black', name: 'DUCK SOUP', aw: 'Black' }, true); } else V.shop(k, 0.2, l - 0.2, 3.3, { c: 'black', name: 'DUCK SOUP', aw: 'Black' }, true); }); }] });

  // ---- on the roof of 165 Broome Street: solar panels on a frame along its edge, like a pergola
  S('lusP', { kind: 2, bay: 1.05, fh: 50, h: 0, w: 0, mw: 0.07, tex: 'stucco', wall: '#161c24', sp: '#161c24', mu: '#6d7276', rough: 0.7, e: 0 }); S('lusF', { kind: 0, tex: 'stucco', wall: '#8a8f92', rough: 0.5, metal: 0.4 });
  L.add('leSolar', { local: true, x: 2205, z: 4040, near: 260, high: 50, cut: [], shell: function (k) { k.at(2184, 4042, 0.12); [-1, 1].forEach(function (a) { k.box(a * 4.1, 0, 0.25, 0.25, 46.3, 49.2, 'lusF', { plain: true }); }); k.at(); }, detail: function (k) {
    [[2184, 4042, 9, 34, 0], [2221, 4024.5, 26, 12, 0]].forEach(function (q) { k.at(q[0], q[1], 0.12); k.box(0, 0, q[2], q[3], 49.2, 49.35, 'lusP', { under: true, top: 'lusP', plain: true }); [-1, 1].forEach(function (a) { [-1, 0, 1].forEach(function (b) { k.box(a * (q[2] / 2 - 0.4), b * (q[3] / 2 - 0.4), 0.25, 0.25, 46.3, 49.2, 'lusF', { plain: true }); }); }); }); k.at(); } });
})();
