/*
 * Madison Square: the oval lawn, the pool at its north end that the sky lies in, the fountain at its south end, the admiral on his curved bench,
 * the burger kiosk with its gravel full of green tables, the dog run and the star on its pole. Layout: OpenStreetMap and the State's aerial pictures.
 */
(function () {
  'use strict';
  var K = RP.Parks, TAU = Math.PI * 2, Y = 0.15, PX = 661.5, PZ = 1576.3, FX = 669.2, FZ = 1682.3, BX = 690, BZ = 1698.5, BA = -0.72;
  K.add('madison', {
    near: 200, cut: [[690, 1698.5, 4]], ground: [['pale', 0.012, K.disc(PX, PZ, 9.6, 48), true], ['water', 0.24, K.disc(PX, PZ, 7.2, 40), true], ['pale', 0.012, K.disc(FX, FZ, 9.4, 48), true], ['water', 0.42, K.disc(FX, FZ, 5.0, 36), true], ['gravel', 0.014, [664, 1700, 672, 1696, 684, 1698, 694, 1706, 697, 1716, 684, 1725, 668, 1727, 655, 1722, 657, 1712], true]],
    noTree: function (x, z) { return Math.hypot(x - BX, z - BZ) < 9; },
    things: function (S, p, L) {
      for (var v = 0; v < 8; v++) S.add(v & 1 ? 'bedPink' : 'bedWhite', FX + Math.sin(v * TAU / 8) * 5.35, Y + 1.2, FZ + Math.cos(v * TAU / 8) * 5.35, v, 0.42);
      var T = ['pkset0', 'pkset2', 'pkset1', 'pkset2'], keep = [[677, 1708, 9], [FX, FZ, 10]], i; K.scatter(p, S, T, 657, 1700, 696, 1725, 2.5, 0.72, null, keep); K.scatter(p, S, T, 624, 1690, 650, 1712, 2.7, 0.5, ['sand', 'gravel', 'hexa', 'dirt'], keep);
      // strings of small lamps over the tables, on poles
      [[657, 1702], [672, 1697], [688, 1702], [694, 1714], [680, 1725], [663, 1724]].forEach(function (q) { S.add('pkpost', q[0], Y, q[1], 0, 1.6, 3.2); });
      for (i = 0; i < 9; i++) { S.add('basket', 640 + (i * 37 % 60), Y, 1560 + i * 18, 0); }
      [[611, 1612], [618, 1636], [614, 1650]].forEach(function (q) { S.add('bench', q[0], p.y(q[0], q[1]), q[1], 1.2); });
    },
    build: [pool, fountain, admiral, statesmen, star, kiosk, play],
    here: function (p) { var J = [[FX, 2.9, FZ, 0.6, 0.3, null, 0.02, 90, 0.4]], i; for (i = 0; i < 16; i++) { var a = i / 16 * TAU; J.push([FX + Math.sin(a) * 1.35, 2.35, FZ + Math.cos(a) * 1.35, 0.02, 0.3, a, 0.015, 16, 1.8]); } for (i = 0; i < 8; i++) { a = i / 8 * TAU; J.push([FX + Math.sin(a) * 4.4, 0.7, FZ + Math.cos(a) * 4.4, 0.9, 2.2, a + Math.PI, 0.02, 34, 0]); } K.jets(p, J); }, gone: K.jetsOff
  });
  function pool(k) { k.lathe(PX, PZ, [[7.9, Y - 0.1], [7.9, Y + 0.42], [7.2, Y + 0.42], [7.2, Y]], 48, 'pkGranite'); k.solid(PX, PZ, 7.3, 3.0, 0, Y + 0.42); k.solid(PX, PZ, 3.0, 7.3, 0, Y + 0.42); k.solid(PX, PZ, 5.3, 5.3, 0, Y + 0.42); }
  function fountain(k) {
    K.basin(k, FX, FZ, 5.0, Y, 0.62, 0.55, 'pkGranite'); k.lathe(FX, FZ, [[0.95, Y], [0.95, Y + 0.7], [0.6, Y + 0.85], [0.34, Y + 1.1], [0.3, Y + 1.6], [0.5, Y + 1.85]], 16, 'pkIron'); K.bowl(k, FX, Y + 1.35, FZ, 1.45, 0.9, 'pkIron'); k.lathe(FX, FZ, [[0.22, Y + 2.1], [0.16, Y + 2.5], [0.24, Y + 2.7]], 10, 'pkIron'); K.bowl(k, FX, Y + 2.35, FZ, 0.95, 0.65, 'pkIron'); k.lathe(FX, FZ, [[0.16, Y + 2.9], [0.12, Y + 3.3], [0.16, Y + 3.4]], 10, 'pkIron'); K.bowl(k, FX, Y + 3.15, FZ, 0.55, 0.45, 'pkIron'); k.lathe(FX, FZ, [[0.1, Y + 3.5], [0.07, Y + 3.9], [0.12, Y + 4.05], [0, Y + 4.25]], 8, 'pkIron');
    // round the rim a low iron fence of hoops, and between its pieces eight vases on pedestals (after a photograph)
    var i, j, top = Y + 0.62, P = function (a, r, y) { return [FX + Math.sin(a) * r, y, FZ + Math.cos(a) * r]; }; for (i = 0; i < 8; i++) { var a0 = i * TAU / 8, x = FX + Math.sin(a0) * 5.35, z = FZ + Math.cos(a0) * 5.35, L = [], H = []; k.lathe(x, z, [[0.36, Y - 0.05], [0.36, Y + 0.14], [0.26, Y + 0.2], [0.24, Y + 0.62], [0.32, Y + 0.7], [0.12, Y + 0.76], [0.1, Y + 0.9], [0.3, Y + 1.02], [0.38, Y + 1.24], [0.44, Y + 1.3], [0.38, Y + 1.3], [0.3, Y + 1.2], [0, Y + 1.18]], 12, 'pkIron'); k.solid(x, z, 0.35, 0.35, 0, Y + 1.3);
      for (j = 0; j <= 6; j++) { var a = a0 + (0.09 + 0.82 * j / 6) * TAU / 8 + 0.0; L.push(P(a, 4.86, top + 0.08)); H.push(P(a, 4.86, top + 0.46)); k.tube([P(a, 4.86, top), P(a, 4.86, top + 0.58)], 0.016, 4, 'pkIron'); if (j) { var b = a - 0.82 / 6 * TAU / 8, A = []; for (var n = 0; n <= 6; n++) A.push(P(b + (a - b) * n / 6, 4.86, top + 0.46 - 0.3 * Math.sin(n / 6 * Math.PI))); k.tube(A, 0.012, 4, 'pkIron'); } } k.tube(L, 0.016, 4, 'pkIron'); k.tube(H, 0.018, 4, 'pkIron'); } k.solid(FX, FZ, 5.2, 2.2, 0, Y + 0.62); k.solid(FX, FZ, 2.2, 5.2, 0, Y + 0.62); k.solid(FX, FZ, 3.8, 3.8, 0, Y + 0.62);
  }
  // the admiral stands in the wind on a tall stone between two curved wings to sit on
  function admiral(k) {
    var x = 660.1, z = 1555.8, y = Y; k.lathe(x, z + 5.0, [[5.6, y - 0.1], [5.6, y + 1.35], [5.3, y + 1.5], [5.05, y + 1.35], [5.0, y + 0.5], [4.4, y + 0.46], [4.4, y - 0.1]].reverse(), 24, 'pkBrown', { a0: Math.PI * 0.68, a1: Math.PI * 1.32 }); k.lathe(x, z + 5.0, [[5.0, y + 0.46], [4.4, y + 0.46]].reverse(), 24, 'pkBrown', { a0: Math.PI * 0.68, a1: Math.PI * 1.32 });
    var t = K.plinth(k, x, z, 0, [[1.7, 1.5, 0.5], [1.25, 1.1, 2.0], [1.45, 1.3, 0.18]], y, 'pkBrown'); K.man(k, x, t, z, 0, 2.6, 'pkBronze', { coat: true, arm: [0, 5], hat: 'cap' }); [-1, 1].forEach(function (e) { K.man(k, x + e * 1.9, y + 0.5, z + 0.35, e * 0.3, 1.5, 'pkBrown', { sit: true, robe: true, arm: [5, 5] }); k.solid(x + e * 3, z + 0.5, 1.8, 0.4, 0, y + 1.4, e * -0.5); });
  }
  function statesmen(k) {
    var y = K.plinth(k, 641.4, 1726.6, 0, [[3.2, 3.2, 0.35], [2.4, 2.4, 0.4], [1.7, 1.7, 1.5], [2.0, 2.0, 0.25]], Y, 'pkGraniteP'); K.man(k, 641.4, y, 1726.4, 0, 2.7, 'pkBronze', { sit: true, coat: true, arm: [5, 2] }); k.box(641.4, 1725.9, 1.0, 0.25, y, y + 1.9, 'pkBronze', { plain: true });
    y = K.plinth(k, 702.4, 1725.9, 0, [[2.2, 2.2, 0.3], [1.4, 1.4, 1.5], [1.6, 1.6, 0.2]], Y, 'pkGranite'); K.man(k, 702.4, y, 1725.9, 0, 2.5, 'pkBronze', { coat: true, beard: true, arm: [2, 0] });
    y = K.plinth(k, 702.7, 1529.6, 0, [[2.4, 2.4, 0.3], [1.5, 1.5, 1.8], [1.8, 1.8, 0.25]], Y, 'pkBrown'); K.man(k, 702.7, y, 1529.6, 0, 2.6, 'pkBronze', { coat: true, arm: [0, 4] }); k.box(702.7, 1528.9, 0.8, 0.6, y, y + 1.1, 'pkBronze', { plain: true });
  }
  // the pole with the star that never goes out
  function star(k) {
    var x = 620.5, z = 1667.4, y = K.plinth(k, x, z, 0, [[6.2, 6.2, 0.3], [5.0, 5.0, 0.3], [2.6, 2.6, 1.5], [2.0, 2.0, 0.5]], Y, 'pkPink'); k.lathe(x, z, [[0.7, y], [0.45, y + 0.6], [0.3, y + 1.5], [0.22, y + 18], [0.14, y + 34], [0.3, y + 34.2], [0.1, y + 34.6]], 12, 'pkBronze'); for (var i = 0; i < 6; i++) k.tube([[x + Math.sin(i * TAU / 6) * 0.7, y + 35 + Math.cos(i * TAU / 6) * 0.7, z], [x, y + 35, z], [x, y + 35, z + (i % 2 ? 0.4 : -0.4)]], 0.07, 5, 'pkGlow'); K.flag(k, x, y + 27, z);
  }
  // a kiosk of zinc with ivy on its roof and a long counter; a rail that leads the queue
  function kiosk(k) {
    var i; k.at(BX, BZ, BA, Y); k.box(0, 0, 14, 5.4, -0.2, 0.1, 'pkConc', { plain: true }); k.box(0, -0.3, 12.6, 4.4, 0.1, 1.05, 'pkSteel', { plain: true, top: null }); k.box(0, -0.3, 12.4, 4.2, 1.05, 2.75, 'pkGlass', { e: 0, top: null }); for (i = 0; i <= 6; i++) k.box(-6.2 + i * 2.07, 1.85, 0.14, 0.14, 0.1, 2.9, 'pkIron', { plain: true });
    // (the roof: a thin wedge that leans up and out over the counter)
    K.face(k, [[-7.4, 3.5, 4.2], [7.4, 3.5, 4.2], [7.4, 2.8, -3.0], [-7.4, 2.8, -3.0]], 'pkSteel', [0, 1, -0.1]); K.face(k, [[-7.4, 3.28, 4.2], [7.4, 3.28, 4.2], [7.4, 2.68, -3.0], [-7.4, 2.68, -3.0]], 'pkCream', [0, -1, 0]); K.face(k, [[-7.4, 3.28, 4.2], [7.4, 3.28, 4.2], [7.4, 3.5, 4.2], [-7.4, 3.5, 4.2]], 'pkSteel', [0, 0, 1]); [-1, 1].forEach(function (e) { K.face(k, [[e * 7.4, 3.28, 4.2], [e * 7.4, 3.5, 4.2], [e * 7.4, 2.8, -3], [e * 7.4, 2.68, -3]], 'pkSteel', [e, 0, 0]); }); k.box(0, 4.0, 13, 0.06, 2.95, 3.1, 'pkGlow', { plain: true }); k.box(0, -3.05, 14.6, 0.12, 2.5, 2.9, 'pkSteel', { plain: true });
    k.box(0, 2.1, 9, 0.5, 1.02, 1.1, 'pkSteel', { plain: true, under: true }); for (i = 0; i < 3; i++) { k.box(-4 + i * 4, 1.9, 2.6, 0.05, 2.1, 2.65, 'pkWin', { plain: true }); } for (i = 0; i < 3; i++) { k.tube([[-7 - i * 0.02, 0, 3.4 + i * 1.5], [-7, 1.0, 3.4 + i * 1.5]], 0.03, 5, 'pkIron'); k.tube([[4 - i, 0, 3.4], [4 - i, 1.0, 3.4]], 0.03, 5, 'pkIron'); } k.tube([[-7, 1.0, 3.4], [-7, 1.0, 6.4]], 0.025, 5, 'pkIron'); k.tube([[0, 1.0, 3.4], [4, 1.0, 3.4]], 0.025, 5, 'pkIron'); k.at(); k.solid(BX, BZ, 6.4, 2.5, 0, 3, BA);
  }
  function play(k) {   // the playground: a tower with two slides, a row of swings
    var y = Y; k.at(696, 1562, 0.5, y); [-1.1, 1.1].forEach(function (a) { [-1.1, 1.1].forEach(function (b) { k.tube([[a, 0, b], [a, 3.4, b]], 0.06, 6, 'pkGreen'); }); }); k.box(0, 0, 2.4, 2.4, 1.5, 1.6, 'pkWood', { plain: true, under: true }); K.face(k, [[-1.4, 3.3, 1.4], [1.4, 3.3, 1.4], [0, 4.4, 0]], 'pkRed', [0, 1, 1], true); K.face(k, [[-1.4, 3.3, -1.4], [1.4, 3.3, -1.4], [0, 4.4, 0]], 'pkRed', [0, 1, -1], true); K.face(k, [[1.4, 3.3, -1.4], [1.4, 3.3, 1.4], [0, 4.4, 0]], 'pkRed', [1, 1, 0], true); K.face(k, [[-1.4, 3.3, -1.4], [-1.4, 3.3, 1.4], [0, 4.4, 0]], 'pkRed', [-1, 1, 0], true);
    K.face(k, [[-0.35, 1.6, 1.2], [0.35, 1.6, 1.2], [0.35, 0.3, 3.7], [-0.35, 0.3, 3.7]], 'pkSteel', [0, 1, 0.5], true); for (var i = 0; i < 5; i++) k.tube([[-1.2 - i * 0.1, 0.3 * i, -0.4], [-1.2 - i * 0.1, 0.3 * i, 0.4]], 0.03, 5, 'pkIron'); k.tube([[4, 0, -2.5], [4, 2.6, -2], [4, 2.6, 3], [4, 0, 3.5]], 0.06, 6, 'pkGreen'); for (i = 0; i < 3; i++) { [-0.22, 0.22].forEach(function (e) { k.tube([[4, 2.6, -1 + i * 1.5 + e], [4, 0.6, -1 + i * 1.5 + e]], 0.012, 4, 'pkIron'); }); k.box(4, -1 + i * 1.5, 0.2, 0.46, 0.56, 0.6, 'pkIron', { plain: true, under: true }); } k.at(); k.solid(696, 1562, 1.3, 1.3, 0, 3.4, 0.5);
  }
})();
