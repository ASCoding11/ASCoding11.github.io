/*
 * Houses the City's 3D file simply does not have, so there was a bare lot in our streets: the cinema on 23rd Street, a church with its school on 25th, a store block that runs from 14th
 * through to 13th, the corner of Fifth and 32nd, and a few smaller ones; and one put up since (the storage house on 29th Street). Found by laying the laser scan of 2017 over the game;
 * outlines and heights are measured in that scan (the storage house: in the government's aerial photos of 2024), colours come from the same photos, what stands at the pavement from general knowledge.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, D = L.D, V = RP.Villages, P0 = { plain: true }, U = { plain: true, under: true };
  function box(x0, z0, x1, z1) { return [x0, z1, x1, z1, x1, z0, x0, z0]; }
  function piers(k, a, b, w, y0, y1, d, s, h) { var l = V.front(k, a, b), n = Math.max(1, Math.round(l / w)), j, x; h = h || 0.3; for (j = 0; j <= n; j++) { x = Math.max(h, Math.min(l - h, j * l / n)); V.slab(k, x - h, x + h, y0, y1, d, s); } k.at(); }
  function dentils(k, a, b, y, d, s) { var l = V.front(k, a, b), n = Math.round(l / 1.2), j, x; for (j = 0; j < n; j++) { x = (j + 0.5) * l / n; V.slab(k, x - 0.14, x + 0.14, y - 0.7, y, d, s, { under: true, top: false }); } k.at(); }
  // plain walls with a few windows for the sides over the neighbours: only the sides that look at a street get the front's style
  function fronts(list, blank) { return function (s, nx, nz, n) { return n > 2.4 && list.some(function (d) { return nx * d[0] + nz * d[1] > 0.9; }) ? null : /P$/.test(s) ? null : blank; }; }
  var N = [0, -1], SO = [0, 1], E = [1, 0];

  // ------------------------------------------------------------------ the cinema on 23rd Street between Seventh and Eighth: its back is on 22nd
  S('fcW', { kind: 2, bay: 3.2, fh: 1.6, h: 0.04, w: 0, mw: 0.03, tex: 'stucco', wall: '#b9b3a4', sp: '#8d887c', mu: '#8d887c', e: 0, grit: 0.4 }); S('fcP', { kind: 0, tex: 'stucco', wall: '#c5bfae' }); S('fcD', { kind: 0, tex: 'stucco', wall: '#3b3d3f', rough: 0.6 }); S('fcR', { kind: 0, tex: 'stucco', wall: '#8e2a25' });
  S('fcG', { kind: 1, bay: 1.7, fh: 2.6, w: 1.6, h: 2.5, sill: 0.05, n: 1, px: 1, py: 1, dep: 0.1, tex: 'stucco', wall: '#4a5052', mu: '#4a5052', bl: 0, lit: 3, e: 0 }); S('fcS', { kind: 4, tex: 'stucco', wall: '#fff3da', sp: '#e2ddd0', glow: 1.4, grit: 0.1 }); S('fcK', { kind: 0, tex: 'brickbuff', wall: '#a89c84' });
  var cn = [-200, 1768.6], cw = [-228.8, 1768.6];
  // The front after photographs: windowless grey panels in thin vertical joints, stepping up from the left to a fin with the name on it downwards, a black band that bends round the right half, and a black marquee the whole width
  S('fcF', { kind: 2, bay: 2.2, fh: 3.6, h: 0.03, mw: 0.03, tex: 'stucco', wall: '#8b8d8f', sp: '#55585a', grit: 0.35, e: 0 }); S('fcFp', { kind: 0, tex: 'stucco', wall: '#8b8d8f', grit: 0.35 }); S('fcBk', { kind: 0, tex: 'stucco', wall: '#1d1f22', rough: 0.5, grit: 0.15 });
  V.bigStack('cinema23', { near: 150, x: -211, z: 1799, high: 28, T: [
    [0, 21, [-200, 1768.6, -228.8, 1768.6, -228.8, 1775, -200, 1775], [[0, 21, 'fcFp']]],
    [0, 25.4, [-222.3, 1827.6, -192.4, 1827.6, -192.4, 1804.2, -200, 1804.2, -200, 1775, -228.8, 1775, -228.8, 1792.5, -222.3, 1792.5], [[0, 25.4, 'fcW', 1]]],
    [0, 20.5, box(-211.5, 1827.6, -192.4, 1829.6), [[0, 20.5, 'fcK']]], [25.4, 28.9, box(-222.3, 1792.5, -212.3, 1818), [[25.4, 28.9, 'fcD']]], [25.4, 34.2, box(-200.6, 1804.4, -192.6, 1810), [[25.4, 34.2, 'fcK']]]],
    pick: fronts([N, SO], 'fcK'), bands: [[1, 24.9, 'fcP', 0.25]],
    roof: function (k) {
      V.front(k, cn, cw); k.wall(28.8, 0.03, 0, 0.03, 5.6, 19.4, 'fcF', { n: 13, fl: 4 }); [[0, 4.4, 19.6], [4.4, 6.6, 20.6], [6.6, 8.8, 21.6], [8.8, 11, 22.7], [11, 12.8, 23.9], [16, 28.8, 23]].forEach(function (s) { V.slab(k, s[0], s[1], 19.4, s[2], 0.12, 'fcFp', { z0: -1.2 }); k.quad([s[1], 21, -1.2], [s[0], 21, -1.2], [s[0], s[2], -1.2], [s[1], s[2], -1.2], 'fcFp', P0); });
      V.slab(k, 12.8, 16, 5.6, 26.6, 0.9, 'fcFp', { z0: -1.2, under: true }); k.quad([16, 21, -1.2], [12.8, 21, -1.2], [12.8, 26.6, -1.2], [16, 26.6, -1.2], 'fcFp', P0); V.slab(k, 16, 25.4, 17.6, 19.6, 0.2, 'fcBk', { under: true }); V.slab(k, 23.4, 25.4, 5.6, 17.6, 0.2, 'fcBk');
      V.slab(k, 0, 28.8, 0, 4.4, 0.05, 'fcFp'); k.quad([8.6, 0.12, 0.08], [28.2, 0.12, 0.08], [28.2, 3.7, 0.08], [8.6, 3.7, 0.08], 'fcG'); V.slab(k, 6.4, 28.8, 4, 6, 2.8, 'fcBk', { under: true }); 'CHELSEA'.split('').forEach(function (c, i) { V.text(k, c, 14.4, 22 - i * 2.4, 1.65, 0.95, 'vWhite', { w: 1.5, lit: true }); }); k.at();
    },
    more: function (k) {
      V.front(k, cn, cw); var i; for (i = 0; i < 4; i++) { belt4(k, 12.9, 15.9, 24.3 + i * 0.5, 1.02); belt4(k, 12.9, 15.9, 6.2 + i * 0.36, 1.02); } [[20.4, 26.6], [21.2, 27.4], [22, 28.2]].forEach(function (g) { V.slab(k, 16, g[1], g[0], g[0] + 0.1, 0.17, 'fcD', { noEnds: true }); V.slab(k, g[1] - 0.1, g[1], 5.6, g[0], 0.17, 'fcD', { noEnds: true }); });
      k.quad([2.4, 0.12, 0.08], [6, 0.12, 0.08], [6, 3.3, 0.08], [2.4, 3.3, 0.08], 'fcD', P0); V.text(k, 'PIGEON PICTURES', 17.4, 4.7, 0.6, 2.83, 'vWhite', { lit: true, w: 1.4 }); V.text(k, 'NOW: THE LONG STOPLIGHT', 24, 4.25, 0.24, 2.83, 'vCream', { lit: true });
      for (i = 0; i < 5; i++) { V.slab(k, 9 + i * 1.5, 10.2 + i * 1.5, 0.8, 3, 0.2, 'vSteel'); V.slab(k, 9.1 + i * 1.5, 10.1 + i * 1.5, 0.9, 2.9, 0.23, ['fcR', 'fcS', 'fcP', 'fcD', 'fcR'][i]); } for (i = 0; i < 9; i++) V.slab(k, 17.2 + i * 1.35, 17.28 + i * 1.35, 0.1, 3.7, 0.16, 'fcBk'); for (i = 0; i < 20; i++) k.box(7 + i * 1.1, 1.4, 0.14, 0.14, 3.93, 3.99, 'neonWarm', U); k.at();
      piers(k, [-222.3, 1827.6], [-211.5, 1827.6], 3.6, 0, 24.6, 0.35, 'fcP'); piers(k, [-211.5, 1829.6], [-192.4, 1829.6], 3.8, 0, 20.2, 0.3, 'fcP');
      V.front(k, [-211.5, 1829.6], [-192.4, 1829.6]); [3, 8.6, 14].forEach(function (x) { V.slab(k, x - 1, x + 1, 0.1, 2.6, 0.14, 'fcD'); V.slab(k, x - 1.2, x + 1.2, 2.7, 2.85, 0.7, 'fcD', { under: true }); }); k.at();
    } });
  function belt4(k, a, b, y, d) { V.slab(k, a, b, y, y + 0.18, d, 'fcD', { under: true }); }

  // ------------------------------------------------------------------ the old Catholic church on West 25th (1845) with its school and rectory: a cream front, a brick nave under a dark roof, five pale storeys of classrooms beside it
  S('fkB', { kind: 0, tex: 'brick', wall: '#7c4c3f' }); S('fkC', { kind: 0, tex: 'stucco', wall: '#cbbfa4' }); S('fkR', { kind: 0, tex: 'stucco', wall: '#6d4a3e', rough: 0.9 }); S('fkA', { kind: 5, bay: 4, fh: 8, w: 1.7, h: 5.8, sill: 1.6, n: 1, px: 3, py: 5, dep: 0.45, tex: 'brick', wall: '#7c4c3f', mu: '#3d3a34', e: 0 });
  S('fkS', { kind: 1, bay: 4.2, fh: 3.9, w: 3.3, h: 2.3, sill: 1, n: 2, mw: 0.25, px: 2, py: 3, dep: 0.3, tex: 'stone', jh: 0.5, jw: 1.1, wall: '#b3a99b', mu: '#4b4a46', bl: 0.35, lit: 0.8, e: 0.4 }); S('fkQ', { kind: 0, tex: 'brickbuff', wall: '#c4b48e' }); S('fkV', { kind: 5, bay: 4.2, fh: 8.4, w: 2.9, h: 7.2, sill: 0.4, n: 3, mw: 0.2, px: 1, py: 4, span: 1, sp: '#b3a99b', dep: 0.35, tex: 'stone', wall: '#b3a99b', mu: '#4b4a46', bl: 0, lit: 0.8 }); S('fkL', { kind: 0, tex: 'stone', wall: '#d6ceb8' });
  S('fkH', { kind: 1, bay: 2.6, fh: 3.6, w: 1.1, h: 1.9, sill: 0.9, n: 1, px: 2, py: 2, dep: 0.25, tex: 'brick', wall: '#8a5647', mu: '#ddd6c6', bl: 0.4, e: 0.8 }); S('fkO', { kind: 0, tex: 'stucco', wall: '#8b2f28' });
  var ca = [-438, 1579.6], cb = [-419.5, 1579.6];
  V.bigStack('columba25', { near: 140, x: -428, z: 1566, high: 26, T: [
    [0, 11.6, box(-438, 1551, -419.5, 1579.6), [[0, 11.6, 'fkA', 1]]],
    [0, 21.4, box(-419.5, 1554, -398.2, 1581.4), [[0, 4.4, 'fkS', 1], [4.4, 12.9, 'fkV', 1], [12.9, 21.4, 'fkV', 1]]], [0, 9, box(-419.5, 1551, -409, 1554), [[0, 9, 'fkS', 2]]], [21.4, 24.4, box(-418.6, 1567.5, -412, 1571.6), [[21.4, 24.4, 'fkQ']]], [21.4, 24.4, box(-404.6, 1567.5, -398.2, 1571.6), [[21.4, 24.4, 'fkQ']]],
    [0, 18.2, box(-398.2, 1562, -390.3, 1579), [[0, 18.2, 'fkS', 4]]], [0, 8.2, box(-398.2, 1559, -390.3, 1562), [[0, 8.2, 'fkQ']]],
    [0, 11.4, [-451, 1582, -443, 1582, -443, 1580, -438, 1580, -438, 1569, -451, 1569], [[0, 11.4, 'fkH', 3]]], [0, 11.2, box(-451, 1551.5, -438, 1558), [[0, 11.2, 'fkH', 3]]]],
    pick: function (s, nx, nz, n, l, i) { return i === 0 && Math.abs(nz) > 0.9 ? 'fkC' : null; }, bands: [[1, 20.6, 'fkL', 0.3], [1, 4.2, 'fkL', 0.25], [5, 17.6, 'fkL', 0.25], [7, 10.9, 'fkL', 0.3]],
    roof: function (k) {
      [-419, -414.8, -410.7, -406.6, -402.5, -398.7].forEach(function (x) { k.box(x, 1581.3, 0.6, 0.6, 20.8, 23.2, 'fkL', { plain: true }); k.lathe(x, 1581.3, [[0.4, 23.2], [0, 24.6]], 4, 'fkL'); });
      var l = V.front(k, ca, cb), m = l / 2, d = 28.6, e = 0.35; k.poly([[-e, 11.4, 0.1], [m, 15.6, 0.1], [m, 15.6, -d], [-e, 11.4, -d]], 'fkR'); k.poly([[m, 15.6, 0.1], [l + e, 11.4, 0.1], [l + e, 11.4, -d], [m, 15.6, -d]], 'fkR'); k.poly([[l, 11.5, -d], [0, 11.5, -d], [m, 15.6, -d]], 'fkB');
      // the front: a gable a little over the roof, a lower vestibule with three doors, tall arches with red in them, a cross
      k.poly([[0, 0, 0.5], [l, 0, 0.5], [l, 12.4, 0.5], [m, 17, 0.5], [0, 12.4, 0.5]], 'fkC'); k.poly([[l, 0, -0.1], [0, 0, -0.1], [0, 12.4, -0.1], [m, 17, -0.1], [l, 12.4, -0.1]], 'fkC'); [[0, 12.4, m, 17], [m, 17, l, 12.4]].forEach(function (q) { k.poly([[q[0], q[1], 0.75], [q[2], q[3], 0.75], [q[2], q[3], -0.15], [q[0], q[1], -0.15]], 'fkL'); k.poly([[q[0], q[1] - 0.5, 0.75], [q[2], q[3] - 0.5, 0.75], [q[2], q[3], 0.75], [q[0], q[1], 0.75]], 'fkL'); }); V.slab(k, 0, 0.1, 0, 12.4, 0.5, 'fkC'); V.slab(k, l - 0.1, l, 0, 12.4, 0.5, 'fkC');
      V.slab(k, 1.2, l - 1.2, 0, 4.6, 1.9, 'fkC'); k.box(m, 0.25, 0.22, 0.22, 17, 19.4, 'fkL', P0); k.box(m, 0.25, 1.3, 0.2, 18.3, 18.55, 'fkL', U);
      [m - 5.4, m, m + 5.4].forEach(function (x, i) { var w = i === 1 ? 1.35 : 1.05, y = i === 1 ? 11.2 : 9.6, A = [], B = [], j, a; [[w + 0.35, 0.56, A], [w, 0.62, B]].forEach(function (q) { q[2].push([x - q[0], 5.6, q[1]], [x + q[0], 5.6, q[1]]); for (j = 0; j <= 8; j++) { a = j / 8 * Math.PI; q[2].push([x + Math.cos(a) * q[0], y + Math.sin(a) * q[0], q[1]]); } }); k.poly(A, 'fkL'); k.poly(B, 'fkO'); }); k.at();
    },
    more: function (k) {
      var l = V.front(k, ca, cb), m = l / 2; [m - 5.4, m, m + 5.4].forEach(function (x, i) { var h = i === 1 ? 3.5 : 3; V.slab(k, x - 1.2, x + 1.2, 0, h + 0.3, 2.02, 'fkL'); k.quad([x - 0.9, 0.3, 2.06], [x + 0.9, 0.3, 2.06], [x + 0.9, h, 2.06], [x - 0.9, h, 2.06], 'vDoor'); V.slab(k, x - 0.05, x + 0.05, 5.7, i === 1 ? 12.3 : 10.5, 0.72, 'fkL'); [7.2, 8.8].forEach(function (y) { V.slab(k, x - 1, x + 1, y, y + 0.08, 0.7, 'fkL', { under: true }); }); V.slab(k, x - 1.6, x + 1.6, 0, 0.3, 2.9, 'fkL'); });
      [0.45, l - 0.45, m - 2.7, m + 2.7].forEach(function (x) { V.slab(k, x - 0.42, x + 0.42, 0, x < 1 || x > l - 1 ? 12.2 : 14, 0.8, 'fkC'); }); k.at(); piers(k, [-419.5, 1581.4], [-398.2, 1581.4], 4.2, 0, 20.6, 0.35, 'fkQ', 0.4);
      l = V.front(k, [-419.5, 1581.4], [-398.2, 1581.4]); V.text(k, 'PARISH SCHOOL', l / 2, 20.75, 0.5, 0.32, 'black'); V.slab(k, l / 2 - 1.8, l / 2 + 1.8, 0, 3.6, 0.6, 'fkL'); k.quad([l / 2 - 1.2, 0.1, 0.64], [l / 2 + 1.2, 0.1, 0.64], [l / 2 + 1.2, 2.8, 0.64], [l / 2 - 1.2, 2.8, 0.64], 'vDoor'); k.at();
      l = V.front(k, [-451, 1582], [-443, 1582]); V.slab(k, 3.2, 4.9, 0, 0.7, 1.6, 'fkL'); k.quad([3.5, 0.7, 0.06], [4.6, 0.7, 0.06], [4.6, 3, 0.06], [3.5, 3, 0.06], 'vDoor'); V.slab(k, 3.1, 5, 3.1, 3.4, 0.4, 'fkL', { under: true }); k.at();
    } });

  // ------------------------------------------------------------------ a store and loft block from 14th Street through to 13th, west of Fifth: pale brick, a water tank in the middle of the long roof
  S('flB', { kind: 1, bay: 4.6, fh: 4.1, w: 3.8, h: 2.7, sill: 0.7, n: 3, mw: 0.16, px: 1, py: 2, dep: 0.35, tex: 'brickbuff', wall: '#b9ab8d', mu: '#3c4038', bl: 0.35, lit: 0.9, e: 0.6 }); S('flP', { kind: 0, tex: 'stone', wall: '#c6bca6' }); S('flQ', { kind: 0, tex: 'brick', wall: '#7f6656', grit: 0.8 });
  S('flA', { kind: 5, h: 3.3, sill: 0.45, n: 1 }, 'flB'); S('flG', { kind: 1, bay: 4.6, fh: 5, w: 4, h: 3.9, sill: 0.5, n: 2, mw: 0.12, py: 1, dep: 0.4, tex: 'stone', wall: '#c6bca6', mu: '#33383a', bl: 0, lit: 2.8 }); S('flR', { wall: '#8b5a49', tex: 'brick' }, 'flB'); S('flX', { kind: 0, tex: 'brick', wall: '#8b5a49' });
  V.bigStack('through14', { near: 140, x: 511, z: 2500, high: 34, T: [
    [0, 28.2, [500.2, 2503.4, 515, 2503.4, 515, 2508, 522.8, 2508, 522.8, 2471.6, 500.2, 2471.6], [[0, 5.2, 'flG', 1], [5.2, 23.6, 'flB', 4], [23.6, 28.2, 'flA', 1]]],
    [0, 23.5, [492.7, 2533.8, 515, 2533.8, 515, 2503.4, 500.2, 2503.4, 500.2, 2508, 492.7, 2508], [[0, 5, 'flG', 1], [5, 23.5, 'flR', 4]]], [0, 32.3, box(515, 2508, 522.8, 2520), [[0, 32.3, 'flQ']]], [0, 28.3, box(515, 2520, 522.8, 2527), [[0, 28.3, 'flQ']]],
    [0, 36, box(515, 2527, 522.8, 2533.8), [[0, 5, 'flG', 1], [5, 36, 'flB', 7]]], [23.5, 27.4, box(494.5, 2525.5, 501, 2533), [[23.5, 27.4, 'flQ']]], [23.5, 27, box(511.5, 2527, 515, 2533), [[23.5, 27, 'flQ']]]],
    pick: fronts([N, SO], 'flQ'), bands: [[0, 4.8, 'flP', 0.35], [0, 23.2, 'flP', 0.35], [1, 4.6, 'flP', 0.3], [4, 4.6, 'flP', 0.3]], crowns: [[0, 27.2, 'flP', 1.1], [1, 22.6, 'flP', 0.7], [4, 35.1, 'flP', 0.8]], roof: function (k) { D.tank(k, 511.5, 2498, 28.3, 2.7); },
    more: function (k) {
      V.bigShops(k, [522.8, 2471.6], [500.2, 2471.6], ['SOCK MARKET', null, '*', 'THE HALF PRICE'], 4.7, 'flP'); V.bigShops(k, [492.7, 2533.8], [515, 2533.8], ['FROZEN ASSETS GELATO', '*', null, 'LEFT SHOE ONLY'], 4.6, 'flP'); piers(k, [522.8, 2471.6], [500.2, 2471.6], 4.52, 5.2, 23, 0.25, 'flP'); piers(k, [492.7, 2533.8], [515, 2533.8], 4.46, 5, 22.4, 0.22, 'flX');
      piers(k, [515, 2533.8], [522.8, 2533.8], 3.9, 5, 34.8, 0.22, 'flP'); dentils(k, [522.8, 2471.6], [500.2, 2471.6], 27.3, 0.8, 'flP');
    } });

  // ------------------------------------------------------------------ Fifth Avenue and 32nd Street, south-west corner: two narrow old houses in stone and stucco, shops below
  S('ffB', { kind: 1, bay: 2.6, fh: 3.8, w: 1.5, h: 2.5, sill: 0.7, n: 1, px: 2, py: 2, dep: 0.3, tex: 'stone', wall: '#c2baa8', mu: '#3a3d3c', bl: 0.35, lit: 1, e: 1 }); S('ffP', { kind: 0, tex: 'stone', wall: '#cdc5b2' }); S('ffG', { kind: 1, bay: 5.2, fh: 5, w: 4.8, h: 4.1, sill: 0.4, n: 2, mw: 0.1, py: 1, dep: 0.3, tex: 'stucco', wall: '#35393a', mu: '#35393a', bl: 0, lit: 3, e: 0 }); S('ffQ', { kind: 0, tex: 'brick', wall: '#806a5c', grit: 0.8 });
  V.bigStack('fifth314', { near: 130, x: 553, z: 1056, high: 28, T: [
    [0, 26.8, box(538.3, 1049.5, 568, 1057.3), [[0, 5, 'ffG', 1], [5, 26.8, 'ffB', 6]]], [0, 21.2, box(541.7, 1057.3, 568, 1065), [[0, 5, 'ffG', 1], [5, 21.2, 'ffB', 4]]], [26.8, 29, box(543, 1051, 547, 1056), [[26.8, 29, 'ffQ']]]],
    pick: fronts([N, E], 'ffQ'), bands: [[0, 4.7, 'ffP', 0.3], [1, 4.7, 'ffP', 0.3], [0, 22.6, 'ffP', 0.25]], crowns: [[0, 25.9, 'ffP', 0.9], [1, 20.4, 'ffP', 0.7]],
    more: function (k) { V.bigShops(k, [568, 1065], [568, 1057.3], ['LUCKY SOUVENIR'], 4.6, 'ffP'); V.bigShops(k, [568, 1057.3], [568, 1049.5], ['WIG WAM'], 4.6, 'ffP'); V.bigShops(k, [568, 1049.5], [538.3, 1049.5], ['WIG WAM', null, 'NOODLE THEORY', '*', null], 4.6, 'ffP'); dentils(k, [568, 1049.5], [538.3, 1049.5], 25.9, 0.6, 'ffP'); dentils(k, [568, 1057.3], [568, 1049.5], 25.9, 0.6, 'ffP'); } });

  // ------------------------------------------------------------------ 29th Street east of Park Avenue South: seven floors of orange brick between two taller neighbours
  S('foB', { kind: 1, bay: 4.2, fh: 3.7, w: 3.3, h: 2.4, sill: 0.8, n: 3, mw: 0.14, px: 1, py: 2, dep: 0.35, tex: 'brick', wall: '#9a6a4e', mu: '#3b413a', bl: 0.35, lit: 0.9, e: 0.5 }); S('foQ', { kind: 0, tex: 'brick', wall: '#8a6650', grit: 0.7 }); S('foG', { wall: '#bfb49c', tex: 'stone' }, 'flG'); S('foP', { kind: 0, tex: 'stone', wall: '#c4b99f' });
  V.bigStack('east29', { near: 120, x: 941, z: 1255, high: 27, T: [[0, 25.4, [934.7, 1267, 947.5, 1267, 947.5, 1241.6, 939.6, 1241.6, 939.6, 1247, 934.7, 1247], [[0, 4.6, 'foG', 1], [4.6, 25.4, 'foB', 6]]], [25.4, 28.4, box(940.8, 1253, 945, 1257.8), [[25.4, 28.4, 'foQ']]]],
    pick: fronts([SO, N], 'foQ'), bands: [[0, 4.3, 'foP', 0.3], [0, 21, 'foP', 0.25]], crowns: [[0, 24.5, 'foP', 0.6]], more: function (k) { V.bigShops(k, [934.7, 1267], [947.5, 1267], ['RUG OF WAR', '*', null], 4.2, 'foP'); piers(k, [934.7, 1267], [947.5, 1267], 4.27, 4.6, 24.4, 0.22, 'foQ'); } });

  // ------------------------------------------------------------------ 14th Street east of Sixth, north side: two low old store houses
  S('fsB', { kind: 1, bay: 2.4, fh: 3.6, w: 1.3, h: 2.2, sill: 0.7, n: 1, px: 2, py: 2, dep: 0.25, tex: 'brick', wall: '#7f5344', mu: '#d8d1c0', bl: 0.4, e: 1.4 }); S('fsC', { wall: '#a99c86', tex: 'stucco' }, 'fsB'); S('fsP', { kind: 0, tex: 'stucco', wall: '#b8ad98' }); S('fsQ', { kind: 0, tex: 'brick', wall: '#775a4b', grit: 0.8 });
  V.bigStack('stores14', { near: 120, x: 416.6, z: 2427, high: 15, T: [[0, 13.4, box(409.4, 2410.6, 416.7, 2442), [[0, 4.4, 'ffG', 1], [4.4, 13.4, 'fsC', 2]]], [0, 10.4, box(416.7, 2411.2, 424.2, 2442), [[0, 4.4, 'ffG', 1], [4.4, 10.4, 'fsB', 2]]], [13.4, 16.6, box(410, 2418.4, 415.6, 2423), [[13.4, 16.6, 'fsQ']]]],
    pick: fronts([SO, N], 'fsQ'), crowns: [[0, 12.6, 'fsP', 0.6], [1, 9.7, 'fsP', 0.6]], more: function (k) { V.bigShops(k, [409.4, 2442], [416.7, 2442], ['PHONE HOME REPAIRS'], 4.1, 'fsP'); V.bigShops(k, [416.7, 2442], [424.2, 2442], ['HATS ALL FOLKS'], 4.1, 'fsP'); dentils(k, [409.4, 2442], [416.7, 2442], 12.6, 0.4, 'fsP'); dentils(k, [416.7, 2442], [424.2, 2442], 9.7, 0.4, 'fsP'); } });

  // ------------------------------------------------------------------ its two neighbours to the east on 23rd Street, low houses with shops
  V.bigStack('east23_250', { near: 120, x: -188, z: 1780, high: 19, T: [[0, 14.4, box(-199.9, 1768.6, -191.7, 1782), [[0, 4.4, 'ffG', 1], [4.4, 14.4, 'fsC', 3]]], [0, 6.6, box(-199.9, 1782, -191.7, 1785.5), [[0, 6.6, 'fsQ']]], [0, 6.8, box(-199.9, 1798.8, -191.7, 1804.2), [[0, 6.8, 'fsQ']]], [0, 15, box(-191.7, 1768.6, -177.6, 1791.4), [[0, 4.4, 'ffG', 1], [4.4, 15, 'fsB', 3]]], [15, 18.4, box(-191.4, 1773.2, -184, 1784), [[15, 18.4, 'fsQ']]]],
    pick: fronts([N, SO], 'fsQ'), crowns: [[0, 13.6, 'fsP', 0.55], [3, 14.2, 'fsP', 0.6]],
    more: function (k) { V.bigShops(k, [-191.7, 1768.6], [-199.9, 1768.6], ['CORN IN THE USA'], 4.1, 'fsP'); V.bigShops(k, [-177.6, 1768.6], [-191.7, 1768.6], ['KEYS TO THE CITY', '*', 'PLANT PARENTHOOD'], 4.1, 'fsP'); dentils(k, [-191.7, 1768.6], [-199.9, 1768.6], 13.6, 0.4, 'fsP'); dentils(k, [-177.6, 1768.6], [-191.7, 1768.6], 14.2, 0.4, 'fsP'); } });

  // ------------------------------------------------------------------ 23rd Street, north side, between the French church and the big apartment house: a house of one narrow front and thirty metres of depth
  V.bigStack('west23_131', { near: 120, x: 162, z: 1724, high: 18, T: [[0, 17.6, box(158.6, 1720.4, 165.8, 1738.5), [[0, 4.4, 'ffG', 1], [4.4, 17.6, 'fsC', 4]]], [0, 17.2, box(158.6, 1707.6, 164.6, 1720.4), [[0, 17.2, 'fsC', 5]]], [17.6, 20, box(161.4, 1723, 164.6, 1727), [[17.6, 20, 'fsQ']]]],
    pick: fronts([N, SO], 'fsQ'), crowns: [[0, 16.8, 'fsP', 0.6]], more: function (k) { V.bigShops(k, [158.6, 1738.5], [165.8, 1738.5], ['SHOE HORN OF PLENTY'], 4.1, 'fsP'); dentils(k, [158.6, 1738.5], [165.8, 1738.5], 16.8, 0.4, 'fsP'); } });

  // ------------------------------------------------------------------ 29th Street by the High Line: two brick workshops and the low garage beside them
  S('fgG', { kind: 2, bay: 0, fh: 0.3, h: 0.04, mw: 0, tex: 'stucco', wall: '#6f757a', sp: '#565c60', e: 0, rough: 0.6 });
  V.bigStack('shops29', { near: 120, x: -1012, z: 1300, high: 13, T: [[0, 12.2, box(-1015.2, 1286, -1007.6, 1315.4), [[0, 12.2, 'fsB', 3]]], [0, 11.6, box(-1007.6, 1286, -1000.1, 1315), [[0, 4, 'fsP'], [4, 11.6, 'fsC', 2]]], [0, 6.4, box(-1029, 1286, -1015.2, 1315), [[0, 6.4, 'fsQ']]]],
    pick: fronts([N, SO], 'fsQ'), bands: [[2, 5.9, 'fsP', 0.2]], crowns: [[0, 11.6, 'fsP', 0.5], [1, 11, 'fsP', 0.45]],
    more: function (k) { var l = V.front(k, [-1015.2, 1286], [-1029, 1286]); [[1, 6], [7.4, 12.8]].forEach(function (d) { V.slab(k, d[0] - 0.2, d[1] + 0.2, 0, 4.3, 0.2, 'fsP'); V.slab(k, d[0], d[1], 0.05, 4, 0.24, 'fgG'); }); V.text(k, 'NO IDLING. NO IDLERS.', l / 2, 4.75, 0.42, 0.06, 'vCream'); V.front(k, [-1000.1, 1286], [-1007.6, 1286]); V.slab(k, 1, 5, 0, 3.4, 0.2, 'fgG'); k.quad([5.7, 0.1, 0.08], [6.8, 0.1, 0.08], [6.8, 2.5, 0.08], [5.7, 2.5, 0.08], 'vDoor'); V.front(k, [-1007.6, 1286], [-1015.2, 1286]); k.quad([0.8, 0.1, 0.1], [1.9, 0.1, 0.1], [1.9, 2.5, 0.1], [0.8, 2.5, 0.1], 'vDoor'); k.at(); } });

  // ------------------------------------------------------------------ 246 West 18th Street: an old tenement with a light court, and its lower neighbour
  V.bigStack('west18_246', { near: 120, x: -202, z: 2156, high: 18, T: [[0, 16.8, [-206.2, 2163.2, -198.5, 2163.2, -198.5, 2149, -206.2, 2149], [[0, 3.6, 'fsP'], [3.6, 16.8, 'fsB', 4]]], [0, 16.8, box(-203, 2163.2, -198.5, 2167.4), [[0, 16.8, 'fsQ']]], [0, 16.8, box(-206.2, 2167.4, -198.5, 2175), [[0, 16.8, 'fsB', 5]]], [0, 14.2, box(-198.5, 2149, -191.7, 2161.6), [[0, 3.6, 'fsP'], [3.6, 14.2, 'fsC', 3]]]],
    pick: fronts([N, SO], 'fsQ'), crowns: [[0, 16, 'fsP', 0.55], [3, 13.4, 'fsP', 0.55]],
    more: function (k) { V.front(k, [-198.5, 2149], [-206.2, 2149]); V.slab(k, 2.8, 4.9, 0, 0.6, 1.4, 'fsP'); k.quad([3.2, 0.6, 0.07], [4.5, 0.6, 0.07], [4.5, 3, 0.07], [3.2, 3, 0.07], 'vDoor'); V.slab(k, 2.8, 4.9, 3.1, 3.4, 0.5, 'fsP', { under: true }); V.front(k, [-191.7, 2149], [-198.5, 2149]); V.slab(k, 0.7, 2.7, 0, 0.6, 1.4, 'fsP'); k.quad([1.1, 0.6, 0.07], [2.3, 0.6, 0.07], [2.3, 3, 0.07], [1.1, 3, 0.07], 'vDoor'); k.at(); dentils(k, [-198.5, 2149], [-206.2, 2149], 16, 0.4, 'fsP'); dentils(k, [-191.7, 2149], [-198.5, 2149], 13.4, 0.4, 'fsP'); } });

  // ------------------------------------------------------------------ the storage house on 29th Street (2022): seventeen floors with hardly a window, grey and white metal, a planted ledge at each of its steps
  S('fuG', { kind: 2, bay: 0.6, fh: 60, h: 0, w: 0, mw: 0.05, tex: 'stucco', wall: '#7d838b', sp: '#7d838b', mu: '#6b7178', e: 0, rough: 0.55, metal: 0.2, grit: 0.2 }); S('fuW', { wall: '#cfd1cf', sp: '#cfd1cf', mu: '#b9bcbb' }, 'fuG'); S('fuP', { kind: 0, tex: 'stucco', wall: '#c9cbc9', grit: 0.2 }); S('fuO', { kind: 0, tex: 'stucco', wall: '#c79a45' }); S('fuH', { kind: 0, tex: 'stucco', wall: '#5f6431', rough: 1 });
  S('fuL', { kind: 1, bay: 4.8, fh: 4.4, w: 4.4, h: 3.8, sill: 0.3, n: 3, mw: 0.08, py: 1, dep: 0.2, tex: 'stucco', wall: '#d9d6cc', mu: '#4d5357', bl: 0, lit: 2.8, e: 0 });
  var ux = 44.4, uw = 82.4, ut = [[0, 28, 1267], [28, 44, 1261.4], [44, 54.5, 1259], [54.5, 64.7, 1256.6], [64.7, 74.7, 1254.2]];
  V.bigStack('storage29', { near: 170, x: 63, z: 1250, high: 76, T: ut.map(function (t, i) { return [t[0], t[1], box(ux, i ? 1244.8 : 1239, uw, t[2]), i ? [[t[0], t[1], 'fuG']] : [[0, 9, 'fuL', 2], [9, 28, 'fuG']]]; }).concat([[[74.7, 79, box(63, 1245.2, 81.8, 1252.6), [[74.7, 79, 'fuP']]]][0]]),
    pick: function (s, nx, nz, n, l, i) { return i < 5 && nz < 0.9 ? s === 'fuL' ? 'fuP' : 'fuW' : null; }, bands: [[0, 9, 'fuO', 0.2]],
    roof: function (k) {
      ut.forEach(function (t, i) { V.front(k, [ux, t[2]], [uw, t[2]]); k.wall(33.8, 0.14, 17.6, 0.14, i ? t[0] : 10, t[1] + 0.4, 'fuW'); if (i) { k.box(19, 1.2, 37.4, 1.1, t[0], t[0] + 1, 'fuH', P0); } k.at(); }); D.tank(k, 66.5, 1248.8, 79, 2.3); D.tank(k, 72.6, 1248.8, 79, 2.3);
    },
    more: function (k) { ut.forEach(function (t, i) { var l = V.front(k, [ux, t[2]], [uw, t[2]]); V.slab(k, 0, l, t[1] - 0.2, t[1] + 0.35, 0.18, 'fuP'); V.slab(k, 9.6, 10, i ? t[0] : 10, t[1], 0.12, 'vBlack'); k.at(); }); var l = V.front(k, [ux, 1267], [uw, 1267]); V.text(k, 'OUT OF SIGHT SELF STORAGE', 25.7, 24, 0.72, 0.22, 'black'); V.slab(k, 28, 33, 0, 4, 0.3, 'fgG'); V.slab(k, 0, l, 4.3, 4.6, 1.2, 'fuP', { under: true }); k.at(); } });

  // ------------------------------------------------------------------ two apartment houses finished in 2019, where the City's file still has the low houses they replaced: 130 West 23rd (fifteen floors, grey brick) and 532 West 20th (eleven floors, pale frames, its top two set back)
  S('fnB', { kind: 1, bay: 5, fh: 2.95, w: 4, h: 2.35, sill: 0.35, n: 2, mw: 0.1, px: 1, py: 1, dep: 0.35, tex: 'brick', wall: '#85827c', mu: '#2f3335', bl: 0.3, lit: 1, e: 0 }); S('fnQ', { kind: 0, tex: 'brick', wall: '#8d8a83' }); S('fnP', { kind: 0, tex: 'stucco', wall: '#c9c5ba', grit: 0.3 });
  S('fnW', { kind: 1, bay: 5.3, fh: 3.5, w: 4.7, h: 3, sill: 0.25, n: 3, mw: 0.08, px: 1, py: 1, dep: 0.45, tex: 'stucco', wall: '#c9c5ba', mu: '#33383a', bl: 0.2, lit: 1.1, e: 0, grit: 0.3 }); S('fnG', { kind: 1, bay: 5, fh: 5, w: 4.7, h: 4.4, sill: 0.2, n: 3, mw: 0.08, py: 1, dep: 0.4, tex: 'stucco', wall: '#c9c5ba', mu: '#2f3335', bl: 0, lit: 2.6, e: 0, grit: 0.3 });
  V.bigStack('west23_130', { near: 130, x: 166.5, z: 1784, high: 46, cut: [[164, 1782.7, 1.5], [171, 1784.5, 1.5]], T: [[0, 5, box(159, 1769, 174, 1797.5), [[0, 5, 'fnG', 1]]], [5, 43.4, box(159, 1769, 174, 1786), [[5, 43.4, 'fnB', 13]]], [43.4, 47.4, box(162, 1774, 171, 1782), [[43.4, 47.4, 'fnQ']]]],
    pick: fronts([N, SO], 'fnQ'), bands: [[0, 4.6, 'fnP', 0.3], [1, 42.8, 'fnP', 0.2]],
    more: function (k) { V.bigShops(k, [174, 1769], [159, 1769], ['SLEEP ON IT MATTRESSES', '*', null], 4.6, 'fnP'); piers(k, [174, 1769], [159, 1769], 5, 5, 43, 0.22, 'fnQ', 0.45); var l = V.front(k, [159, 1786], [174, 1786]), i; for (i = 1; i < 13; i++) { V.slab(k, 1, 5.4, 5 + i * 2.95, 5.2 + i * 2.95, 1.5, 'fnP', { under: true }); V.slab(k, 1, 5.4, 5.2 + i * 2.95, 6.2 + i * 2.95, 0.05, 'fgG'); } k.at(); } });
  V.bigStack('west20_532', { near: 130, x: -969, z: 2012, high: 42, cut: [[-976.5, 2000.2, 1.5]], T: [[0, 5, box(-977, 2000.2, -961.4, 2028), [[0, 5, 'fnG', 1]]], [5, 33, box(-977, 2000.2, -961.4, 2021), [[5, 33, 'fnW', 8]]], [33, 40, box(-976.6, 2003.4, -961.8, 2018), [[33, 40, 'fnW', 2]]], [40, 43, box(-973, 2006, -965, 2014), [[40, 43, 'fnQ']]]],
    pick: fronts([N, SO], 'fnQ'), bands: [[0, 4.6, 'fnP', 0.3], [1, 32.7, 'fnP', 0.2], [2, 39.7, 'fnP', 0.2]],
    more: function (k) { V.bigShops(k, [-961.4, 2000.2], [-977, 2000.2], [null, '*', null], 4.6, 'fnP'); var l = V.front(k, [-961.4, 2000.2], [-977, 2000.2]), i, j; for (i = 0; i < 8; i++) for (j = 0; j < 3; j++) { var a = j * l / 3 + 0.12, b = (j + 1) * l / 3 - 0.12, y = 5 + i * 3.5; V.slab(k, a, a + 0.22, y + 0.12, y + 3.38, 0.34, 'fnP', { top: false }); V.slab(k, b - 0.22, b, y + 0.12, y + 3.38, 0.34, 'fnP', { top: false }); V.slab(k, a, b, y + 3.16, y + 3.38, 0.34, 'fnP', { under: true }); } k.at(); } });
})();
