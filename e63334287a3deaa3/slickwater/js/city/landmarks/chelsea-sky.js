/*
 * Four new towers between Madison Square and 29th Street that everybody knows by their outline, so they are there from afar too (not `local`): the glass one that grows wider as it climbs (22nd Street, 2017),
 * the bronze one with a stepped crown (29th Street, 2021), the splintered glass one (Park Avenue South at 28th, 2014) and the banded hotel (Broadway at 28th, 2022).
 * Outlines and heights are the City's; shape and colour after the aerial photos and written descriptions; how much the first one widens (23 m at the foot, about 32 at the top) after a review of it.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, P0 = { plain: true };
  // walls between two outlines with the same number of corners, one above the other: they may lean
  function loft(k, A, B, y0, y1, s) { A = L.wound(A); B = L.wound(B); var n = A.length / 2, i, j; for (i = 0; i < n; i++) { j = (i + 1) % n; k.quad([A[j * 2], y0, A[j * 2 + 1]], [A[i * 2], y0, A[i * 2 + 1]], [B[i * 2], y1, B[i * 2 + 1]], [B[j * 2], y1, B[j * 2 + 1]], s); } }
  // a splinter: an outline whose top slopes; h(x, z) is its height at a corner. Glass outside, a white edge along the top, its back seen from behind
  function shard(k, P, y0, h, s, edge) {
    P = L.wound(P); var n = P.length / 2, i, j; for (i = 0; i < n; i++) { j = (i + 1) % n; var a = [P[j * 2], P[j * 2 + 1]], b = [P[i * 2], P[i * 2 + 1]], ya = h(a[0], a[1]), yb = h(b[0], b[1]);
      k.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], yb, b[1]], [a[0], ya, a[1]], s); k.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], ya, a[1]], [b[0], yb, b[1]], edge, P0);
      var l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * 0.12, nz = (b[0] - a[0]) / l * 0.12; k.quad([a[0] + nx, ya - 0.7, a[1] + nz], [b[0] + nx, yb - 0.7, b[1] + nz], [b[0] + nx, yb + 0.1, b[1] + nz], [a[0] + nx, ya + 0.1, a[1] + nz], edge, P0); }
  }
  // ------------------------------------------------------------------ 22nd Street east of Broadway (Kohn Pedersen Fox, 2017): five floors of granite, then glass that spreads east and west on the way up
  S('msG', { kind: 1, bay: 1.6, fh: 3.6, w: 1.52, h: 3.3, sill: 0.15, n: 1, px: 1, py: 1, dep: 0.03, tex: 'stucco', wall: '#8fa3a3', mu: '#b4c2c1', gl: '#7fa6a4', f0: 0.26, bl: 0.2, lit: 1.2, e: 0, rough: 0.35, metal: 0.2 }); S('msS', { kind: 1, bay: 4.2, fh: 4.1, w: 2.4, h: 2.8, sill: 0.7, n: 2, px: 1, py: 1, dep: 0.45, tex: 'stone', wall: '#9b968b', mu: '#2f3232', bl: 0.2, lit: 1.3, jh: 0.8, jw: 1.6, e: 0.8 }); S('msP', { kind: 0, tex: 'stone', wall: '#9b968b', jh: 0.8, jw: 1.6 }); S('msT', { kind: 0, tex: 'stucco', wall: '#a7b4b3', rough: 0.4, metal: 0.2 });
  var foot = [822.3, 1817, 823.8, 1823.2, 827.2, 1823.2, 827.2, 1825.1, 845.3, 1825.1, 845.3, 1807, 826.4, 1807.2, 822.6, 1811.5], mid = [820.6, 1817.2, 823, 1823.2, 826.7, 1823.2, 826.7, 1825.1, 846.4, 1825.1, 846.4, 1807, 825.3, 1807.2, 820.8, 1811.4], top = [816.9, 1817.6, 821.2, 1823.2, 825.7, 1823.2, 825.7, 1825.1, 848.8, 1825.1, 848.8, 1807, 823.1, 1807.2, 817.1, 1811.1];
  L.add('spreadTower', { x: 828.4, z: 1817.4, near: 170, high: 200, cut: [[828.4, 1817.4, 1.5]],
    shell: function (k) {
      k.prism(foot, 0, 5, 'msS', { fl: 1 }); k.prism(foot, 5, 21.4, 'msS', { fl: 4 }); V.hard(k, foot, 21.4, 90); loft(k, foot, foot, 21.4, 64.6, 'msG'); loft(k, foot, mid, 64.6, 122.2, 'msG'); loft(k, mid, top, 122.2, 194.2, 'msG'); loft(k, top, top, 194.2, 230.2, 'msG'); V.hard(k, mid, 90, 150); V.hard(k, top, 150, 230.2); k.cap(L.wound(top), 230.2, 'gravel');
      shard(k, top, 230.2, function (x) { return 233 + (848.8 - x) * 0.13; }, 'msG', 'msT');
    },
    detail: function (k) {
      var l = V.front(k, [827.2, 1825.1], [845.3, 1825.1]), i, x; for (i = 0; i <= 4; i++) { x = Math.max(0.45, Math.min(l - 0.45, i * l / 4)); V.slab(k, x - 0.45, x + 0.45, 0, 20.6, 0.35, 'msP'); } V.slab(k, 0, l, 4.9, 5.4, 0.45, 'msP', { under: true }); V.slab(k, 0, l, 20.6, 21.5, 0.55, 'msP', { under: true });
      V.slab(k, l * 0.27, l * 0.73, 3.5, 3.75, 2.6, 'msT', { under: true }); k.quad([l / 2 - 1.8, 0.1, 0.1], [l / 2 + 1.8, 0.1, 0.1], [l / 2 + 1.8, 3.4, 0.1], [l / 2 - 1.8, 3.4, 0.1], 'vDoor'); [-0.9, 0, 0.9].forEach(function (d) { V.slab(k, l / 2 + d - 0.05, l / 2 + d + 0.05, 0.1, 3.4, 0.16, 'msT'); }); V.text(k, 'THE BELL BOTTOM', l / 2, 3.86, 0.42, 2.55, 'vBlack'); k.at();
    } });
  // ------------------------------------------------------------------ 29th Street between Madison and Park (CetraRuddy, 2021): bronze ribs close together from the pavement up, chevrons over the door, a crown in steps with lights in it
  S('rhB', { kind: 1, bay: 1.95, fh: 3.65, w: 1.35, h: 2.75, sill: 0.5, n: 1, px: 1, py: 1, dep: 0.42, span: 1, tex: 'stucco', wall: '#6b5c49', mu: '#3b342b', sp: '#51463a', bl: 0.25, lit: 1.2, e: 0.3, rough: 0.45, metal: 0.35, grit: 0.3 }); S('rhP', { kind: 0, tex: 'stucco', wall: '#75654f', rough: 0.45, metal: 0.35, grit: 0.3 }); S('rhT', { kind: 5, fh: 7, h: 6.2, sill: 0.3, w: 1.2, py: 4, dep: 0.6, lit: 2.6, bl: 0 }, 'rhB'); S('rhG', { bay: 3.9, fh: 6.5, w: 3.1, h: 5.4, sill: 0.4, n: 2, mw: 0.1, py: 2, bl: 0, lit: 3 }, 'rhB');
  var rh = [785.4, 1305.6, 787.1, 1305.5, 787.2, 1314.5, 814.1, 1314.3, 814.1, 1308.7, 812.2, 1308.7, 812.1, 1305.4, 816.7, 1305.4, 816.6, 1284.4, 787.2, 1284.6, 787.2, 1291, 785.4, 1291];
  function step(d) { return [787.4 + d, 1284.6 + d, 814.6 - d, 1284.6 + d, 814.6 - d, 1312.6 - d, 787.4 + d, 1312.6 - d]; }
  V.bigStack('bronzeCrown', { sky: true, near: 170, x: 801, z: 1302.5, high: 170, T: [
    [0, 172, rh, [[0, 6.6, 'rhG', 1], [6.6, 14, 'rhT', 1], [14, 172, 'rhB', 43]]], [172, 180, step(0), [[172, 180, 'rhT', 1]]], [180, 187, step(2.4), [[180, 187, 'rhT', 1]]], [187, 193.8, step(5), [[187, 193.8, 'rhT', 1]]]],
    pick: function (s, nx, nz, n) { return n < 2.5 ? 'rhP' : null; }, bands: [[1, 179.2, 'rhP', 0.3], [2, 186.2, 'rhP', 0.3], [3, 193, 'rhP', 0.3]],
    more: function (k) {
      V.bigShops(k, [816.6, 1284.4], [787.2, 1284.6], ['ROSE COLORED GLASSES', null, null, '*', null, 'SMALL PLATES'], 6.2, 'rhP'); var l = V.front(k, [816.6, 1284.4], [787.2, 1284.6]), i, w = l / 12, j; for (i = 0; i < 12; i++) for (j = 0; j < 3; j++) { V.stroke(k, i * w + 0.1, 6.7 + j * 0.55, (i + 0.5) * w, 7.3 + j * 0.55, 0.16, 0.16 + j * 0.05, 'vGold'); V.stroke(k, (i + 0.5) * w, 7.3 + j * 0.55, (i + 1) * w - 0.1, 6.7 + j * 0.55, 0.16, 0.16 + j * 0.05, 'vGold'); }
      for (i = 0; i <= 12; i++) { var x = Math.max(0.25, Math.min(l - 0.25, i * w)); V.slab(k, x - 0.22, x + 0.22, 8.8, 46, 0.4, 'rhP'); }
    } });
  // ------------------------------------------------------------------ Park Avenue South at 28th (Christian de Portzamparc, 2014): a bundle of blue-green glass splinters, no two sides square, a broken top
  S('ptG', { kind: 1, bay: 1.7, fh: 3.05, w: 1.64, h: 2.9, sill: 0.08, n: 1, px: 1, py: 1, dep: 0.03, tex: 'stucco', wall: '#8ba3ab', mu: '#a7bcc2', gl: '#6f9fae', f0: 0.28, bl: 0.3, lit: 1.2, e: 0, rough: 0.35, metal: 0.2 }); S('ptW', { gl: '#a9c3cb', bl: 0.75 }, 'ptG'); S('ptE', { kind: 0, tex: 'stucco', wall: '#d3dcde', rough: 0.4 }); S('ptS', { kind: 1, bay: 3.4, fh: 4.7, w: 3.1, h: 4, sill: 0.3, n: 2, py: 1, px: 1, dep: 0.2, tex: 'stucco', wall: '#5e686b', mu: '#2c3133', bl: 0, lit: 3, e: 0.2 });
  var A = [836.9, 1376.6, 838, 1384.3, 852.7, 1384.4, 852.7, 1389.8, 858, 1389.8, 858.6, 1395, 855.7, 1394.6, 858.1, 1405.5, 866.6, 1407.5, 879.3, 1402.7, 879.4, 1370.5, 875, 1370.3, 868.1, 1372.8, 868, 1363.7, 849.5, 1363.8, 849.5, 1367.5, 839.4, 1368.6],
    W = [836.9, 1376.6, 838, 1384.3, 849.5, 1384.4, 849.5, 1367.5, 839.4, 1368.6], C = [849.5, 1363.8, 849.6, 1384.3, 852.7, 1384.4, 852.7, 1389.8, 858, 1389.8, 858.5, 1394.5, 872.9, 1394.7, 875.3, 1392.7, 877, 1375, 877, 1370.3, 868.1, 1372.8, 868, 1363.7];
  V.bigStack('splinters', { sky: true, near: 170, x: 863.2, z: 1381.1, high: 125, T: [
    [0, 5.2, [836.9, 1376.6, 838, 1384.3, 852.7, 1384.4, 852.7, 1389.8, 858, 1389.8, 858.6, 1395, 855.7, 1394.6, 858.1, 1405.5, 866.6, 1407.5, 879.4, 1402.7, 879.6, 1363.6, 849.5, 1363.8, 849.5, 1367.5, 839.4, 1368.6], [[0, 5.2, 'ptS', 1]]],
    [5.2, 24.3, A, [[5.2, 24.3, 'ptG', 6]]], [24.3, 61.9, A, [[24.3, 61.9, 'ptG', 13]]], [61.9, 80, W, [[61.9, 80, 'ptW', 6]]], [61.9, 95, [855.7, 1394.6, 858.1, 1405.5, 866.6, 1407.5, 879.3, 1402.7, 873.1, 1397.6, 868.4, 1397.2, 868.6, 1394.6], [[61.9, 95, 'ptW', 11]]], [61.9, 121, C, [[61.9, 121, 'ptG', 20]]]],
    pick: function (s, nx, nz, n) { return s === 'ptG' && Math.abs(nx) > 0.12 && Math.abs(nx) < 0.99 ? 'ptW' : null; },
    roof: function (k) {
      // the floors inside the broken rims go on up, as high as the City measured them
      [[858.3, 1372.7, 868.4, 1372.7, 876.6, 1370.8, 875.8, 1384.1, 858.3, 1384.1, 133], [858.3, 1364.1, 867.7, 1364.1, 867.7, 1372.1, 858.3, 1372.1, 126], [853, 1384.7, 875.7, 1384.7, 874.9, 1392.5, 872.7, 1394.3, 858.8, 1394.1, 858.3, 1389.5, 853, 1389.5, 125.8]].forEach(function (q) { var P = L.wound(q.slice(0, -1)), y = q[q.length - 1]; k.prism(P, 120.9, y, 'ptG', { fl: Math.round((y - 121) / 3), top: 'gravel' }); });
      shard(k, W, 80, function (x, z) { return 83 + (z - 1367) * 0.25 + (849.5 - x) * 0.12; }, 'ptW', 'ptE'); shard(k, [849.5, 1363.8, 849.6, 1384.3, 858, 1384.4, 858, 1363.8], 121, function (x, z) { return 123.6 + (1384 - z) * 0.06; }, 'ptG', 'ptE');
      shard(k, [858, 1363.8, 858, 1372.4, 868.1, 1372.4, 868, 1363.7], 121, function (x) { return 126.6 + (x - 858) * 0.16; }, 'ptG', 'ptE'); shard(k, [858, 1372.4, 858, 1384.4, 876.1, 1384.4, 877, 1375, 877, 1370.3, 868.1, 1372.4], 121, function (x, z) { return 133.4 + (1384.4 - z) * 0.36 + Math.max(0, x - 868) * 0.5; }, 'ptG', 'ptE');
      shard(k, [852.7, 1384.4, 852.7, 1389.8, 858, 1389.8, 858.5, 1394.5, 872.9, 1394.7, 875.3, 1392.7, 876.1, 1384.4], 121, function (x) { return 126.2 + (x - 852) * 0.24; }, 'ptW', 'ptE'); shard(k, [855.7, 1394.6, 858.1, 1405.5, 866.6, 1407.5, 879.3, 1402.7, 873.1, 1397.6, 868.4, 1397.2, 868.6, 1394.6], 95, function (x) { return 96.6 + Math.max(0, x - 868) * 0.75; }, 'ptW', 'ptE');
    },
    more: function (k) { V.bigShops(k, [879.4, 1402.7], [879.6, 1363.6], ['SHARD OF ARTHUR', null, null, 'ANGLES & CO', null, '*', null, null], 5, 'ptE'); V.bigShops(k, [879.6, 1363.6], [849.5, 1363.8], ['THE OBTUSE CAFE', null, null, null, '*', null, null], 5, 'ptE'); } });
  // ------------------------------------------------------------------ the hotel at Broadway and 28th (Rafael Vinoly, 2022): bands of glass and bands of pale concrete round and round, a tall lobby at the foot, gardens on the ledges
  S('rzB', { kind: 1, bay: 3.2, fh: 3.75, w: 3.14, h: 2.1, sill: 0.75, n: 1, px: 1, py: 1, dep: 0.4, tex: 'stucco', wall: '#c9c7be', mu: '#6f7674', gl: '#93a5a8', bl: 0.35, lit: 1.2, e: 0, rough: 0.7, jw: 6.4, jh: 3.75 }); S('rzP', { kind: 0, tex: 'stucco', wall: '#c9c7be', jw: 6.4, jh: 3.75 }); S('rzG', { kind: 1, bay: 4, fh: 9, w: 3.8, h: 8.2, sill: 0.3, n: 2, px: 1, py: 2, dep: 0.3, tex: 'stucco', wall: '#7c705c', mu: '#4b4336', bl: 0, lit: 3, e: 0.2 }); S('rzN', { fh: 3.75, w: 2.9, h: 3.2, sill: 0.3 }, 'rzB');
  V.bigStack('bandHotel', { sky: true, near: 170, x: 402.2, z: 1333.4, high: 140, T: [
    [0, 146, [371.3, 1314.4, 371.3, 1332.7, 403.5, 1332.9, 403.2, 1341, 410.7, 1341.1, 410.6, 1345.2, 429.5, 1345.5, 417.3, 1314.3], [[0, 9, 'rzG', 1], [9, 142.5, 'rzB', 36], [142.5, 146, 'rzP']]], [146, 154.8, [378, 1317.5, 378, 1330, 406.5, 1330, 409, 1338, 423, 1339, 414.6, 1317.5], [[146, 154.8, 'rzN', 2]]]],
    pick: function (s, nx, nz, n) { return s === 'rzB' && nx < -0.9 ? 'rzP' : null; }, bands: [[0, 8.7, 'rzP', 0.4]],
    more: function (k) { V.bigShops(k, [429.5, 1345.5], [417.3, 1314.3], [null, null, '*', null, null, null], 8.6, 'rzP'); V.bigShops(k, [410.6, 1345.2], [429.5, 1345.5], ['STEM & THORN', null, null, 'STEM & THORN'], 8.6, 'rzP'); var l = V.front(k, [429.5, 1345.5], [417.3, 1314.3]); V.text(k, 'HOTEL BANDWAGON', l * 0.42, 6.2, 0.5, 0.35, 'vGold'); k.at(); } });
})();
