/*
 * Washington Square: the round basin with its steps, seats round the big circle, paths that curve away under elms, the chess tables in
 * the south-west corner, two playgrounds, the dog runs, the two men in bronze. (The Arch: landmarks/villages.js.) Layout: OpenStreetMap and the State's aerial pictures.
 */
(function () {
  'use strict';
  var K = RP.Parks, TAU = Math.PI * 2, Y = 0.15, FX = 580.2, FZ = 3116.5;
  K.add('washington', {
    near: 200, cut: [[521.5, 3160, 5]], noTree: function (x, z) { return x > 568 && x < 600 && z > 3080 && z < 3096; },   // (the arch stands free from the fountain)
    ground: [['pale', 0.012, K.disc(FX, FZ, 17.5, 56), true], ['water', 0.18, K.disc(FX, FZ, 10.6, 48), true]],
    things: function (S, p, L) {
      var i, a; for (i = 0; i < 16; i++) { a = i / 16 * TAU + 0.2; var r = 5.2, x = 442.4 + Math.sin(a) * (r + (i % 2) * 2.4), z = 3155.9 + Math.cos(a) * (r + (i % 2) * 2.4); if (p.mat(x, z) !== 'hexa') continue; S.add('pkchess', x, Y, z, a); K.solid(p, { x: x, z: z, hx: 0.45, hz: 0.45, y0: Y, y1: Y + 0.75, mat: 'stone' }); }
      // pianos and cases do not stand here at night; the drums' chairs do
      for (i = 0; i < 9; i++) { a = 2.2 + i * 0.22; S.add('pkchair' + (1 + i % 2), FX + Math.sin(a) * 15.6, Y, FZ + Math.cos(a) * 15.6, a + Math.PI); }
      for (i = 0; i < 12; i++) { a = i / 12 * TAU; S.add('basket', FX + Math.sin(a) * 24.6, Y, FZ + Math.cos(a) * 24.6, 0); }
    },
    build: [fountain, ring, men, play, house],
    here: function (p) { var J = [[FX, 1.2, FZ, 5.2, 1.4, null, 0.035, 420, 1.0]], i; for (i = 0; i < 10; i++) { var a = i / 10 * TAU; J.push([FX + Math.sin(a) * 8.8, 0.5, FZ + Math.cos(a) * 8.8, 2.2, 5.6, a + Math.PI, 0.03, 64, 0.1]); } K.jets(p, J); }, gone: K.jetsOff
  });
  // a rim you can sit on, three steps down inside to the water, a low mound in the middle where the water stands up
  function fountain(k) {
    k.lathe(FX, FZ, [[12.1, Y - 0.1], [12.1, Y + 0.16], [11.8, Y + 0.18], [11.75, Y + 0.62], [11.95, Y + 0.72], [11.95, Y + 0.86], [11.15, Y + 0.86], [11.15, Y + 0.45], [10.8, Y + 0.45], [10.8, Y + 0.2], [10.6, Y + 0.2], [10.6, Y]], 64, 'pkGranite'); k.lathe(FX, FZ, [[2.4, Y], [2.4, Y + 0.45], [1.6, Y + 0.6], [1.4, Y + 0.85], [0.4, Y + 0.95], [0.3, Y + 1.15], [0, Y + 1.15]], 28, 'pkGranite');
    for (var i = 0; i < 20; i++) { var a = (i + 0.5) / 20 * TAU; k.solid(FX + Math.sin(a) * 11.6, FZ + Math.cos(a) * 11.6, 1.9, 0.42, 0, Y + 0.86, a); } k.solid(FX, FZ, 1.8, 1.8, 0, Y + 0.8);
    for (i = 0; i < 4; i++) { a = i * TAU / 4 + TAU / 8; k.lathe(FX + Math.sin(a) * 11.6, FZ + Math.cos(a) * 11.6, [[0.5, Y], [0.5, Y + 1.0], [0.56, Y + 1.1], [0.3, Y + 1.25], [0, Y + 1.3]], 14, 'pkGranite'); }
  }
  function ring() {}
  function men(k) {
    var x = 638.3, z = 3113.5, y = K.plinth(k, x, z, -Math.PI / 2, [[2.8, 2.8, 0.35], [1.9, 1.9, 1.6], [2.2, 2.2, 0.25]], Y, 'pkGraniteP'); K.man(k, x, y, z, -Math.PI / 2, 2.6, 'pkBronze', { cape: true, beard: true, coat: true, arm: [4, 1], hat: 'cap' });      // the general who draws his sword
    x = 504.2; z = 3100.3; k.at(x, z, 0, Y); k.box(0, 0, 5.4, 1.4, -0.1, 0.4, 'limeP', { plain: true }); k.box(0, -0.2, 3.6, 0.8, 0.4, 1.5, 'limeP', { plain: true }); k.box(0, -0.2, 1.0, 1.0, 0.4, 2.7, 'limeP', { plain: true }); [-2.3, 2.3].forEach(function (e) { k.box(e, 0, 0.7, 1.1, 0.4, 1.1, 'limeP', { plain: true }); }); k.at(); K.bust(k, x, Y + 2.7, z - 0.1, 0, 0.85, 'pkBronze'); k.solid(x, z, 2.7, 0.7, 0, Y + 1.5);              // the steel maker
    // the two flagpoles' stones, and the drinking fountain under its small roof
    y = K.plinth(k, 611.5, 3134.8, 0, [[1.2, 1.2, 0.4], [0.7, 0.7, 0.9]], Y, 'limeP'); k.lathe(611.5, 3134.8, [[0.5, y], [0.55, y + 0.12], [0.4, y + 0.05]], 12, 'limeP');
  }
  function net(k, x, z, r, h) { var i, j; k.tube([[x, Y, z], [x, Y + h, z]], 0.09, 8, 'pkSteel'); for (i = 0; i < 8; i++) { var a = i / 8 * TAU, b = (i + 1) / 8 * TAU; k.tube([[x, Y + h, z], [x + Math.sin(a) * r, Y + 0.1, z + Math.cos(a) * r]], 0.018, 4, 'pkRed'); for (j = 1; j < 6; j++) { var q = j / 6 * r, e = Y + h - (h - 0.1) * j / 6; k.tube([[x + Math.sin(a) * q, e, z + Math.cos(a) * q], [x + Math.sin(b) * q, e, z + Math.cos(b) * q]], 0.014, 4, 'pkRed'); } } k.solid(x, z, 0.3, 0.3, 0, Y + h); }
  K.net = net;
  function play(k) {
    net(k, 463, 3150, 3.4, 5.2); net(k, 476, 3146, 2.6, 3.8);
    // three grassy mounds' climbing frames, slides and swings in the east playground
    [[625, 3085, 0.3], [647, 3086, -0.4]].forEach(function (q) { k.at(q[0], q[1], q[2], Y); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { k.tube([[a, 0, b], [a, 3, b]], 0.06, 6, 'pkGreen'); }); }); k.box(0, 0, 2.2, 2.2, 1.4, 1.5, 'pkWood', { plain: true, under: true }); K.face(k, [[-1.4, 2.9, 0], [1.4, 2.9, 0], [1.4, 2.3, 1.5], [-1.4, 2.3, 1.5]], 'pkCream', [0, 1, 1], true); K.face(k, [[-1.4, 2.9, 0], [1.4, 2.9, 0], [1.4, 2.3, -1.5], [-1.4, 2.3, -1.5]], 'pkCream', [0, 1, -1], true); K.face(k, [[-0.35, 1.5, 1.1], [0.35, 1.5, 1.1], [0.35, 0.3, 3.5], [-0.35, 0.3, 3.5]], 'pkSteel', [0, 1, 0.5], true); k.at(); k.solid(q[0], q[1], 1.1, 1.1, 0, 3, q[2]); });
  }
  // the park house: low, stone and dark timber, a long roof with panels that follow its curve
  function house(k) {
    var x = 519.5, z = 3158.4, a = 0.13; k.at(x, z, a, Y); k.box(0, 0, 27, 6.5, -0.2, 0.2, 'pkConc', { plain: true }); k.box(-8.5, 0, 9, 5.6, 0.2, 3.1, 'pkSchist', { plain: true, top: null }); k.box(8.5, 0, 9, 5.6, 0.2, 3.1, 'pkSchist', { plain: true, top: null }); k.box(0, 0, 8, 5, 0.2, 3.1, 'pkGlass', { e: 0, top: null }); k.box(0, 0, 28.4, 8, 3.1, 3.4, 'pkTeak', { plain: true, under: true, top: 'pkSlate' }); k.box(0, 0.2, 18, 5.6, 3.42, 3.6, 'pkBlue', { plain: true });
    k.at(); k.solid(x, z, 13.6, 3.2, 0, 3.4, a);
  }
})();
