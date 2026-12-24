/*
 * Bryant Park: a terrace behind the Library, a lawn sunk into it, plane trees in rows, a thousand green chairs. From its own plan
 * (OpenStreetMap) and the State's aerial pictures. The fountain, the poet's monument, the carousel, the kiosks and the restaurant are here.
 */
(function () {
  'use strict';
  var K = RP.Parks, TAU = Math.PI * 2, FX = 319.5, FZ = 319.9, W = -Math.PI / 2, KEEP = [[FX, FZ, 6.6], [311, 296, 4], [311, 345, 4], [365.5, 366, 6.5], [332, 378, 4.5], [366, 372, 4]];
  K.add('bryant', {
    noTree: function (x, z) { return x < 308.4 && z < 271 || Math.hypot(x - 289.8, z - 388.3) < 4.5 || x < 293 && z > 308 && z < 333 || Math.hypot(x - 448.6, z - 317) < 6 || Math.hypot(x - 446, z - 301) < 6 || Math.hypot(x - 449.5, z - 288) < 7; },   // (the terrace's monument and the two kiosks)
    near: 200, stone: 'pkGranite', cut: [[289.5, 387.5, 3], [292, 264, 3], [299, 256.5, 3], [311, 296, 3], [311, 345, 3], [317.5, 320.5, 4], [332, 378, 3], [365.5, 366, 4], [423, 255, 4], [423, 386.5, 4], [446.5, 350, 6], [448, 301, 5], [449.5, 288, 5]], grass: 1.0,
    ground: [['conc', 0.006, [284.7, 252.6, 284.7, 271.4, 298.4, 271.4, 298.4, 252.6], true], ['conc', 0.006, [285.4, 378.4, 285.4, 392, 293, 392, 293, 378.4], true], ['water', 2.02, K.disc(FX, FZ, 4.3, 40), true], ['pale', 1.515, K.disc(FX, FZ, 7.4, 40), true]],
    things: function (S, p, L) {
      var i, a, B = ['blue', 'gravel']; function sc(m, x0, z0, x1, z1, st, sh, o, k) { K.scatter(p, S, m, x0, z0, x1, z1, st, sh, B, KEEP.concat(k || []), o); }
      var T = ['pkset0', 'pkset1', 'pkset2', 'pkset1', 'pkchair2', 'pkchair1'];
      sc(T, 299, 301, 317, 339, 2.5, 0.62, null, [[296, 316, 319, 324]]); sc(T, 319, 304, 334, 336, 2.4, 0.5);                                           // round the fountain
      sc(T, 323, 290, 420, 292, 2.2, 0.5); sc(T, 323, 347.6, 420, 350, 2.2, 0.6); sc(T, 416.5, 292, 420.5, 348, 2.3, 0.55);                                  // round the lawn
      sc(T, 425, 256, 431, 300, 2.2, 0.72); sc(T, 425, 340, 431, 384, 2.2, 0.72); sc(['pkset2', 'pkset1'], 433, 334, 439.5, 368, 2.5, 0.6);                    // under the trees by the Library
      sc(T, 348, 268, 381, 281, 2.6, 0.55); sc(T, 348, 358, 381, 372, 2.6, 0.35); sc(T, 297, 262, 306, 300, 2.8, 0.5); sc(T, 296, 336, 317, 352, 2.7, 0.55);
      // chairs people have carried out onto the lawn
      K.scatter(p, S, ['pkchair1', 'pkchair2'], 330, 295, 414, 345, 4.5, 0.16, ['lawn'], null, { r: 0.4 });
      // parasols on Sixth Avenue's side
      [[299, 303], [302.4, 306], [298.6, 309.6], [303, 312.4], [306.6, 307.6], [299.4, 329], [303, 332.2], [299, 335.4], [306, 336.4], [307, 330.6]].forEach(function (q, j) { S.add('pkumb', q[0], 1.65, q[1], j, 1.05, 1.05, RP.Pool.tint(0.92, 0.86, 0.72)); S.add('pkset2', q[0], 1.65, q[1], j * 1.7); K.solid(p, { x: q[0], z: q[1], hx: 0.3, hz: 0.3, y0: 1.6, y1: 2.4, mat: 'metal' }); });
      p.own.lamp = 'pklantern'; [[322.6, 281.6], [349.8, 281.6], [379.6, 281.6], [404, 281.6], [322.6, 357.6], [349.8, 357.6], [379.6, 357.6], [404, 357.6], [308, 301], [308, 338.6]].forEach(function (q) { K.lampAt(S, p, L, q[0], q[1], 0.5); }); p.own.lamp = 'pkglobe'; [[424.4, 302], [424.4, 336.6], [438, 302], [438, 336.6]].forEach(function (q) { K.lampAt(S, p, L, q[0], q[1], 0.5); });
      for (i = 0; i < 34; i++) { S.add('pklow', 446.6 - 6.35, 7.0, 334.6 + i * 0.97, i, 1.1); if (i % 3 !== 1) S.add('pkhosta', 446.6 - 7.4, 2.15, 334.6 + i * 0.97, i * 2, 1.0); }
      p.own.lamp = 'parklamp'; for (i = 0; i < 7; i++) { a = 305 + i * 18.4; K.lampAt(S, p, L, a, 268.4); K.lampAt(S, p, L, a, 370.9); } [272, 288, 352, 366].forEach(function (z) { K.lampAt(S, p, L, 305.4, z); K.lampAt(S, p, L, 435.4, z); });
      [[297.6, 301], [297.6, 339], [345, 280.4], [382.5, 280.4], [345, 358.8], [382.5, 358.8], [424.8, 320.6], [437, 326], [437, 311], [320, 283], [320, 357]].forEach(function (q) { var y = p.y(q[0], q[1]); S.add('basket', q[0], y, q[1], 0); K.solid(p, { x: q[0], z: q[1], hx: 0.28, hz: 0.28, y0: y, y1: y + 0.86, mat: 'metal' }); });
      // planters on the steps' cheeks, benches along the promenades
      [[297.6, 308.4], [297.6, 331.6], [423.8, 303], [423.8, 335.6]].forEach(function (q) { S.add('pkpot', q[0], p.y(q[0], q[1]), q[1], 0, 1.3); S.add('pkhydrangea', q[0], p.y(q[0], q[1]) + 0.6, q[1], 1, 0.9); K.solid(p, { x: q[0], z: q[1], hx: 0.5, hz: 0.5, y0: p.y(q[0], q[1]), y1: p.y(q[0], q[1]) + 0.75, mat: 'stone' }); });
    },
    build: [fountain, poet, statues, carousel, kiosks, grill, rooms],
    here: function (p) { var J = [], i; for (i = 0; i < 12; i++) { var a = i / 12 * TAU; J.push([FX + Math.sin(a) * 1.72, 4.52, FZ + Math.cos(a) * 1.72, 0.03, 0.35, a, 0.02, 34, 2.4]); } J.push([FX, 4.9, FZ, 0.9, 0.5, null, 0.025, 160, 0.3]); for (i = 0; i < 20; i++) { a = i / 20 * TAU; J.push([FX + Math.sin(a) * 1.8, 4.5, FZ + Math.cos(a) * 1.8, 0.02, 0.2, a, 0.014, 10, 2.4]); } K.jets(p, J); }, gone: K.jetsOff
  });
  // pink granite: a basin ten metres across, a stem, a broad dish the water spills from
  function fountain(k) {
    var s = 'pkPink', y = 1.65; K.basin(k, FX, FZ, 4.35, y, 0.62, 0.55, s); k.lathe(FX, FZ, [[1.5, y - 0.1], [1.5, y + 0.5], [1.1, y + 0.62], [0.72, y + 0.75], [0.6, y + 1.0], [0.52, y + 1.6], [0.62, y + 1.95], [0.95, y + 2.2]], 28, s); K.bowl(k, FX, y + 1.55, FZ, 1.8, 1.32, s); k.lathe(FX, FZ, [[0.3, y + 2.6], [0.24, y + 2.9], [0.34, y + 3.1], [0.28, y + 3.24], [0, y + 3.24]], 14, s); k.solid(FX, FZ, 1.4, 1.4, y, y + 3);
    // (the rim's corners: four blocks)
    for (var i = 0; i < 4; i++) { var a = i * TAU / 4 + TAU / 8, x = FX + Math.sin(a) * 5.0, z = FZ + Math.cos(a) * 5.0; k.box(x, z, 1.3, 1.3, y - 0.1, y + 0.7, s, { yaw: a, plain: true }); k.solid(x, z, 0.65, 0.65, y - 0.1, y + 0.7, a); }
  }
  // the poet sits under a half dome on columns, looking down the lawn
  function poet(k) {
    var x = 448.6, z = 319.4, y = 2.15, s = 'pkMarble'; k.at(x, z, W, y); k.steps(0, 3.6, 9.4, 0.48, 3, s, 0.42); k.box(0, 0.6, 9.4, 6, 0, 0.48, s, { plain: true });
    k.box(0, -3.3, 6.4, 0.5, 0.48, 6.0, s, { plain: true, top: s }); [-2.65, 2.65].forEach(function (q) { k.box(q, -1.3, 1.1, 4.2, 0.48, 1.35, s, { plain: true, top: s }); k.box(q, -1.55, 0.95, 3.4, 1.35, 5.1, s, { plain: true, top: null }); k.column(q, 0.45, 0.27, 1.35, 5.1, s, { order: 1 }); });
    k.box(0, -1.3, 6.4, 4.3, 5.1, 5.85, s, { plain: true, under: true }); k.cornice([-3.2, -3.45, 3.2, -3.45, 3.2, 0.85, -3.2, 0.85], 5.6, [[0, 0], [0.12, 0], [0.2, 0.14], [0.34, 0.2], [0.34, 0.3], [0, 0.34]], s);
    k.lathe(0, -0.95, [[2.15, 0.48], [2.15, 3.9], [2.0, 4.6], [1.5, 5.0], [0.9, 5.1]].reverse(), 14, s, { a0: Math.PI / 2, a1: Math.PI * 1.5 }); k.box(0, -0.6, 1.7, 1.6, 0.48, 1.75, s, { plain: true }); k.box(0, -1.05, 1.0, 0.45, 1.75, 2.9, 'pkBronze', { plain: true }); k.box(0, -0.6, 0.95, 0.7, 1.75, 2.28, 'pkBronze', { plain: true });
    [[-9.6, -4.9], [4.9, 9.6]].forEach(function (q) { k.balustrade(q[0], q[1], -1.5, 0.0, 1.05, s); }); [-9.9, -4.6, 4.6, 9.9].forEach(function (q) { k.box(q, -1.5, 0.6, 0.6, 0, 1.25, s, { plain: true }); k.lathe(q, -1.5, [[0.16, 1.25], [0.3, 1.6], [0.36, 1.75], [0, 1.72]], 12, s); }); k.at();
    K.man(k, x + 0.65, y + 1.72, z, W, 2.6, 'pkBronze', { sit: true, coat: true, beard: true, cape: true, arm: [5, 5] }); k.solid(x + 1.3, z, 2.2, 3.2, y - 0.3, y + 6); k.solid(x + 1.5, z, 0.3, 10, y - 0.3, y + 1.1); k.solid(x - 1.2, z, 1.9, 4.7, y - 0.3, y + 0.3);
  }
  function statues(k) {
    var y = K.plinth(k, 388.5, 270.6, 0, [[2.4, 2.4, 0.3], [1.5, 1.5, 1.7], [1.7, 1.7, 0.2]], 1.6, 'pkGranite'); K.man(k, 388.5, y, 270.6, 0, 2.5, 'pkBronze', { coat: true, beard: true, arm: [1, 4] });          // a merchant in a long coat
    y = K.plinth(k, 387.2, 379.5, Math.PI, [[1.0, 1.0, 0.25], [0.6, 0.6, 1.25]], 1.6, 'pkGraniteP'); K.bust(k, 387.2, y, 379.5, Math.PI, 0.8, 'pkBronzeD');                                                            // a poet's head
    y = K.plinth(k, 426.5, 350.2, W, [[1.3, 1.3, 0.2], [0.95, 0.95, 0.7]], 2.1, 'pkGraniteP'); K.man(k, 426.7, y - 0.05, 350.2, W, 1.35, 'pkBronzeD', { sit: true, robe: true, arm: [5, 5] });                          // a writer, sitting
    y = K.plinth(k, 290.9, 369.0, W, [[2.6, 2.6, 0.4], [1.6, 1.6, 2.2], [1.8, 1.8, 0.2]], 0.1, 'pkGranite'); K.man(k, 290.9, y, 369.0, W, 2.7, 'pkBronze', { coat: true, arm: [4, 0], cape: true });
  }
  // a small French carousel: a striped tent of a roof, ten horses in two rings, a mirror drum
  var CX = 365.5, CZ = 366, turn = null;
  function carousel(k) {
    var y = 1.65, i, n = 12, R = 3.9; k.lathe(CX, CZ, [[R + 0.15, y - 0.1], [R + 0.15, y + 0.28], [0, y + 0.3]], 32, 'pkTeak'); k.lathe(CX, CZ, [[R + 0.18, y - 0.1], [R + 0.18, y + 0.24]], 32, 'pkRed'); k.lathe(CX, CZ, [[0.85, y + 0.3], [0.85, y + 3.1]], 10, 'pkCream', { flat: true }); for (i = 0; i < 10; i++) { var b = (i + 0.5) / 10 * TAU; k.box(CX + Math.sin(b) * 0.83, CZ + Math.cos(b) * 0.83, 0.34, 0.06, y + 0.8, y + 2.6, 'pkSteel', { yaw: b, plain: true }); }
    for (i = 0; i < n * 2; i++) { var a = i / n / 2 * TAU, c = (i + 1) / n / 2 * TAU, m = (a + c) / 2, s = i % 2 ? 'pkCream' : 'pkRed', P = function (r, t, h) { return [CX + Math.sin(t) * r, h, CZ + Math.cos(t) * r]; }; K.face(k, [P(R + 0.3, a, y + 3.2), P(R + 0.3, c, y + 3.2), P(0.35, c, y + 4.55), P(0.35, a, y + 4.55)], s, [Math.sin(m), 2, Math.cos(m)]); K.face(k, [P(R + 0.3, a, y + 2.78), P(R + 0.3, c, y + 2.78), P(R + 0.3, c, y + 3.2), P(R + 0.3, a, y + 3.2)], i % 2 ? 'pkGreen' : 'pkCream', [Math.sin(m), 0, Math.cos(m)], true); if (!(i % 2)) { var q = P(R + 0.33, m, y + 3.0); k.lathe(q[0], q[2], [[0, q[1] - 0.06], [0.06, q[1]], [0, q[1] + 0.06]], 6, 'pkGlow'); } }
    k.lathe(CX, CZ, [[0.35, y + 4.5], [0.4, y + 4.7], [0.12, y + 4.9], [0.05, y + 5.3], [0, y + 5.35]], 12, 'pkGold'); k.lathe(CX, CZ, [[R + 0.2, y + 2.86], [0.8, y + 3.05]].reverse(), 24, 'pkCream');
    for (i = 0; i < 14; i++) { a = (i + 0.5) / 14 * TAU; var out = i % 2 ? 3.15 : 1.95, x = CX + Math.sin(a) * out, z = CZ + Math.cos(a) * out, up = 0.62 + 0.18 * Math.sin(i * 2.1); k.tube([[x, y + 0.3, z], [x, y + 3.0, z]], 0.022, 6, 'pkGold'); K.horse(k, x, y + 0.3 + up - 0.45, z, a - Math.PI / 2, 1.25, ['pkWhite', 'pkCream', 'pkBronzeD', 'pkWhite', 'pkTeak'][i % 5], {}); k.box(x, z, 0.24, 0.32, y + 0.3 + up + 0.24, y + 0.3 + up + 0.3, i % 3 ? 'pkRed' : 'pkBlue', { yaw: a - Math.PI / 2, plain: true }); }
    // its fence
    for (i = 0; i < 24; i++) { a = i / 24 * TAU; b = (i + 1) / 24 * TAU; if (i === 12) continue; var r = 5.0, A = [CX + Math.sin(a) * r, CZ + Math.cos(a) * r], B = [CX + Math.sin(b) * r, CZ + Math.cos(b) * r]; [0.12, 0.5, 0.98].forEach(function (h) { k.tube([[A[0], y + h, A[1]], [B[0], y + h, B[1]]], 0.016, 4, 'pkGreen'); }); k.tube([[A[0], y, A[1]], [A[0], y + 1.05, A[1]]], 0.025, 5, 'pkGreen'); k.solid((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0.68, 0.05, y, y + 1.05, (a + b) / 2); }
    k.solid(CX, CZ, 3.2, 3.2, y, y + 4); void turn;
  }
  // the kiosks at the corners of Sixth Avenue: green posts and glass under a wide skirt of canvas, a seamed roof of green copper that sweeps up to a louvred lantern, a second small roof, a ball
  // (their places: the State's aerial picture of 2024; their look: photographs)
  function pagoda(k, x, z, y, cloth) {
    function ring(h, a, c) { c = a * (c || 0.42); return [[-a, h, c], [-c, h, a], [c, h, a], [a, h, c], [a, h, -c], [c, h, -a], [-c, h, -a], [-a, h, -c]]; }
    function band(A, B, s, out) { for (var i = 0; i < 8; i++) { var j = (i + 1) % 8, m = [(A[i][0] + A[j][0]) / 2, out == null ? 0.4 : out, (A[i][2] + A[j][2]) / 2]; K.face(k, [A[i], A[j], B[j], B[i]], s, m, true); } }
    k.at(x, z, 0, y); band(ring(-0.1, 1.95), ring(0.75, 1.95), 'pkGreen', 0); band(ring(0.75, 1.88), ring(2.55, 1.88), 'pkPaneG', 0); band(ring(2.55, 1.98), ring(3.25, 1.98), 'pkGreen', 0);
    ring(0, 1.96).forEach(function (q) { k.box(q[0], q[2], 0.16, 0.16, 0, 2.6, 'pkGreen', { plain: true }); }); [0, 1, 2, 3].forEach(function (i) { var s = Math.sin(i * Math.PI / 2), c = Math.cos(i * Math.PI / 2); k.box(s * 2.08, c * 2.08, s ? 0.5 : 1.5, s ? 1.5 : 0.5, 0.95, 1.02, 'pkSteel', { plain: true, under: true }); });
    band(ring(3.2, 2.05), ring(2.62, 3.05), cloth, 1); band(ring(2.62, 3.05), ring(2.42, 3.05), cloth, 0);
    var R = [[3.25, 2.45], [3.42, 2.4], [3.8, 1.72], [4.25, 1.15], [4.62, 0.82]], i, j; band(ring(3.2, 2.0), ring(3.25, 2.45), 'pkGreen', -1); for (i = 0; i < 4; i++) band(ring(R[i][0], R[i][1]), ring(R[i + 1][0], R[i + 1][1]), i ? 'pkCopper' : 'pkGreen', i ? 1 : 0);
    for (j = 0; j < 8; j++) [0, 0.25, 0.5, 0.75].forEach(function (t) { k.tube([1, 2, 3, 4].map(function (i) { var q = ring(R[i][0] + 0.03, R[i][1]), a = q[j], b = q[(j + 1) % 8]; return [a[0] + (b[0] - a[0]) * t, a[1], a[2] + (b[2] - a[2]) * t]; }), t ? 0.022 : 0.04, 3, 'pkCopper'); });
    band(ring(4.6, 0.7), ring(5.02, 0.7), 'pkGreen', 0); for (i = 0; i < 3; i++) band(ring(4.72 + i * 0.1, 0.71), ring(4.68 + i * 0.1, 0.8), 'pkGreen', 1); band(ring(5.0, 0.7), ring(5.02, 1.0), 'pkGreen', -1); band(ring(5.02, 1.0), ring(5.1, 0.98), 'pkCopper', 0); band(ring(5.1, 0.98), ring(5.36, 0.5), 'pkCopper', 1); band(ring(5.36, 0.5), ring(5.72, 0.1), 'pkCopper', 1);
    k.lathe(0, 0, [[0.1, 5.68], [0.05, 5.8], [0.2, 5.92], [0.25, 6.07], [0.2, 6.22], [0.04, 6.34], [0, 6.5]], 10, 'pkCopper'); k.at(); k.solid(x, z, 2, 2, y - 0.2, y + 5);
  }
  function kiosks(k, p) {
    [[292.4, 264.8, 'pkCream'], [299.4, 257.6, 'pkCanvas'], [289.8, 388.3, 'pkCream']].forEach(function (q) { var f = function (k) { pagoda(k, q[0], q[1], p.y(q[0], q[1]), q[2]); }; if (k.later) k.later(f); else f(k); });
    [[311, 296, -1], [311, 345, -1], [332, 378, Math.PI]].forEach(function (q, i) { K.shed(k, q[0], q[1], q[2] === -1 ? W : q[2], 3.7, 3.7, 3.0, 1.65, { roof: 'hip', wall: 'pkGreen', top: 'pkCopper', awn: i === 1 ? 'pkRed' : 'pkGreen', counter: true, over: 0.35, rise: 1.3 }); });
    K.shed(k, 423.0, 386.2, Math.PI, 5, 4, 3.1, 1.65, { roof: 'hip', wall: 'pkGreen', top: 'pkCopper', awn: 'pkCream', counter: true });
    K.shed(k, 449.5, 288, W, 12, 6, 3.6, 2.15, { wall: 'pkGreen', top: 'pkCopper', over: 0.9 }); K.shed(k, 448, 301, W, 6, 9, 3.3, 2.15, { wall: 'pkGreen', top: 'pkCopper', over: 0.7 });
  }
  // the restaurant: a long pavilion of glass between limestone piers under trellises, a garden on its roof
  function grill(k) {
    var x = 446.6, z = 350.6, w = 33, d = 12.6, y = 2.15, s = 'limeP', i; k.at(x, z, W, y); k.box(0, 0, w, d, -0.2, 0.45, s, { plain: true }); k.box(0, 0, w - 0.8, d - 0.8, 0.45, 4.3, 'pkGlass', { e: 0, top: null }); k.box(0, 0, w + 0.1, d + 0.1, 4.3, 4.95, s, { plain: true, top: 'pkSlate', under: true }); k.cornice([-w / 2, -d / 2, w / 2, -d / 2, w / 2, d / 2, -w / 2, d / 2], 4.7, [[0, 0], [0.15, 0], [0.28, 0.14], [0.28, 0.26], [0, 0.3]], s);
    // dark timber all round: bundles of posts with lattice between them, a crown of slats, boxes of green along the roof (after photographs)
    var t = 'pkSleeper', u, n; [[d / 2, w, 0, 8], [-d / 2, w, 0, 8], [w / 2, d, 1, 3], [-w / 2, d, 1, 3]].forEach(function (e) {
      var B = function (a, o, l, h, y0, y1) { var q = e[0] + (e[0] > 0 ? o : -o); if (e[2]) k.box(q, a, h, l, y0, y1, t, { plain: true }); else k.box(a, q, l, h, y0, y1, t, { plain: true }); }, T = function (a, y0, b, y1) { var q = e[0] + (e[0] > 0 ? 0.42 : -0.42); k.tube([e[2] ? [q, y0, a] : [a, y0, q], e[2] ? [q, y1, b] : [b, y1, q]], 0.018, 4, t); };
      for (i = 0; i <= e[3]; i++) { u = -e[1] / 2 + 0.75 + (e[1] - 1.5) * i / e[3]; [-0.6, 0.6].forEach(function (a) { B(u + a, 0.42, 0.13, 0.13, 0.2, 4.35); B(u + a, 0.0, 0.13, 0.13, 0.45, 4.3); }); B(u, 0.42, 1.2, 0.08, 1.0, 1.1); B(u, 0.42, 1.2, 0.08, 3.3, 3.4); for (n = 0; n < 6; n++) { T(u - 0.55, 1.1 + n * 0.37, u + 0.55, 1.1 + n * 0.37 + (n < 5 ? 0.37 : 0.3)); T(u + 0.55, 1.1 + n * 0.37, u - 0.55, 1.1 + n * 0.37 + (n < 5 ? 0.37 : 0.3)); } }
      B(0, 0.3, e[1] + 0.9, 0.5, 4.3, 4.42); B(0, 0.42, e[1] + 1.0, 0.1, 4.95, 5.05); n = Math.round(e[1] / 0.5); for (i = 0; i <= n; i++) B(-e[1] / 2 + e[1] * i / n, 0.42, 0.07, 0.07, 4.42, 4.95);
    });
    k.box(0, d / 2 + 0.9, 3.2, 1.7, 3.0, 3.55, 'pkGreen', { plain: true, under: true }); K.face(k, [[-1.6, 4.1, d / 2 + 0.1], [1.6, 4.1, d / 2 + 0.1], [1.6, 3.55, d / 2 + 1.75], [-1.6, 3.55, d / 2 + 1.75]], 'pkGreen', [0, 1, 1], true);
    for (i = 0; i < 5; i++) { u = -12 + i * 6; k.lathe(u, 1.5, [[0.03, 4.95], [0.03, 7.0]], 5, 'pkTeak'); k.lathe(u, 1.5, [[1.7, 6.9], [0, 7.5]], 8, 'pkGreen', { flat: true }); k.lathe(u, 1.5, [[0, 7.48], [1.7, 6.88]], 8, 'pkGreen', { flat: true }); }
    k.at(); k.solid(x, z, w / 2, d / 2, y - 0.3, y + 5, W);
  }
  // the little stone house on 42nd Street
  function rooms(k) {
    var x = 423, z = 255.4, y = 1.65; k.at(x, z, 0, y); k.box(0, 0, 5.6, 7.6, -0.2, 0.35, 'limeP', { plain: true }); k.box(0, 0, 5.3, 7.3, 0.35, 3.9, 'lime', { plain: true, top: 'pkSlate' }); k.cornice([-2.65, -3.65, 2.65, -3.65, 2.65, 3.65, -2.65, 3.65], 3.4, [[0, 0], [0.1, 0], [0.16, 0.12], [0.36, 0.2], [0.36, 0.32], [0, 0.4]], 'limeP'); [-1.4, 1.4].forEach(function (q) { k.box(q, 3.7, 1.0, 0.12, 0.35, 2.6, 'pkBronze', { plain: true }); k.box(q, 3.74, 1.3, 0.12, 2.6, 2.85, 'limeP', { plain: true }); }); k.box(0, 3.74, 0.9, 0.1, 1.2, 2.5, 'limeP', { plain: true }); k.at(); k.solid(x, z, 2.8, 3.8, y - 0.3, y + 4);
  }
})();
