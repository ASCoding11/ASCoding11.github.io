/*
 * Washington Square: the round basin with its steps, seats round the big circle, paths that curve away under elms, the chess tables in
 * the south-west corner, two playgrounds, the dog runs, the two men in bronze. (The Arch's walls: landmarks/downtown.js; its carving: here.) Layout: OpenStreetMap and the State's aerial pictures.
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
    build: [fountain, arch, statues, men, play, house],
    here: function (p) { var J = [[FX, 1.2, FZ, 5.2, 1.4, null, 0.035, 420, 1.0]], i; for (i = 0; i < 10; i++) { var a = i / 10 * TAU; J.push([FX + Math.sin(a) * 8.8, 0.5, FZ + Math.cos(a) * 8.8, 2.2, 5.6, a + Math.PI, 0.03, 64, 0.1]); } K.jets(p, J); }, gone: K.jetsOff
  });
  // a rim you can sit on, three steps down inside to the water, a low mound in the middle where the water stands up
  function fountain(k) {
    k.lathe(FX, FZ, [[12.1, Y - 0.1], [12.1, Y + 0.16], [11.8, Y + 0.18], [11.75, Y + 0.62], [11.95, Y + 0.72], [11.95, Y + 0.86], [11.15, Y + 0.86], [11.15, Y + 0.45], [10.8, Y + 0.45], [10.8, Y + 0.2], [10.6, Y + 0.2], [10.6, Y]], 64, 'pkGranite'); k.lathe(FX, FZ, [[2.4, Y], [2.4, Y + 0.45], [1.6, Y + 0.6], [1.4, Y + 0.85], [0.4, Y + 0.95], [0.3, Y + 1.15], [0, Y + 1.15]], 28, 'pkGranite');
    for (var i = 0; i < 20; i++) { var a = (i + 0.5) / 20 * TAU; k.solid(FX + Math.sin(a) * 11.6, FZ + Math.cos(a) * 11.6, 1.9, 0.42, 0, Y + 0.86, a); } k.solid(FX, FZ, 1.8, 1.8, 0, Y + 0.8);
    for (i = 0; i < 4; i++) { a = i * TAU / 4 + TAU / 8; k.lathe(FX + Math.sin(a) * 11.6, FZ + Math.cos(a) * 11.6, [[0.5, Y], [0.5, Y + 1.0], [0.56, Y + 1.1], [0.3, Y + 1.25], [0, Y + 1.3]], 14, 'pkGranite'); }
  }
  // The Arch's carving, after photographs: coffers under the vault, frames and wreaths on the piers, victories in the corners over it, stars and wreaths in the frieze, teeth under the
  // cornice, panels in the attic. The walls stand in landmarks/downtown.js, whose simpler carving steps back (heraldfree.js).
  var AX = 584.4, AZ = 3062.4, AY = -0.067, M = 'marbleP';
  function arch(k) {
    var i, j, f, q, a, R = 4.55, C = 9.9, arc = function (r, z, n, a0, a1) { var P = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; P.push([Math.cos(a) * r, C + Math.sin(a) * r, z]); } return P; }, hoop = function (x, y, z, r, t) { var P = []; for (var i = 0; i <= 14; i++) P.push([x + Math.cos(i / 14 * TAU) * r, y + Math.sin(i / 14 * TAU) * r, z]); k.tube(P, t, 5, M); };
    var frame = function (x, y, z, w, h, t) { k.box(x, z, w, 0.14, y + h - t, y + h, M, { plain: true, under: true }); k.box(x, z, w, 0.14, y, y + t, M, { plain: true, under: true }); [-1, 1].forEach(function (e) { k.box(x + e * (w - t) / 2, z, t, 0.14, y + t, y + h - t, M, { plain: true, top: null }); }); };
    k.at(AX, AZ, AY); k.flood = ['#fff2da', 0.9, 0.45, 0, 23];
    for (i = 0; i <= 7; i++) k.tube(arc(R - 0.03, -3.15 + i * 0.9, 24, 0, Math.PI), i % 7 ? 0.1 : 0.16, 4, M); for (i = 1; i < 18; i++) { a = i / 18 * Math.PI; k.tube([[Math.cos(a) * (R - 0.03), C + Math.sin(a) * (R - 0.03), -3.2], [Math.cos(a) * (R - 0.03), C + Math.sin(a) * (R - 0.03), 3.2]], 0.1, 4, M); }
    [-1, 1].forEach(function (e) { k.box(e * 7.02, 0, 5.36, 7.2, 0, 1.5, M, { plain: true }); k.box(e * 7.02, 0, 5.2, 7.04, 1.5, 2.0, M, { plain: true }); k.box(e * 7.02, 0, 5.2, 7.04, 9.3, 9.55, M, { plain: true, under: true }); k.box(e * 7.02, 0, 5.4, 7.24, 9.55, 9.9, M, { plain: true, under: true }); });
    for (f = 0; f < 2; f++) {
      k.at(AX, AZ, AY + f * Math.PI); k.tube(arc(4.95, 3.46, 24, 0, Math.PI), 0.3, 6, M); k.tube(arc(5.45, 3.42, 24, 0.02, Math.PI - 0.02), 0.1, 5, M); k.box(0, 3.6, 1.1, 0.9, 14.0, 15.3, M, { plain: true, under: true });
      for (q = -1; q < 2; q += 2) {
        frame(q * 7.4, 10.3, 3.44, 3.0, 4.0, 0.2); hoop(q * 7.4, 12.5, 3.5, 0.95, 0.16); hoop(q * 7.4, 12.5, 3.46, 0.5, 0.1); k.tube([[q * 7.4 - 0.7, 10.9, 3.46], [q * 7.4, 11.4, 3.5], [q * 7.4 + 0.7, 10.9, 3.46]], [0.05, 0.14, 0.05], 5, M);
        // a victory with a trumpet, floating in the corner beside the vault
        k.tube([[q * 5.3, 12.2, 3.42], [q * 4.6, 13.2, 3.5], [q * 3.7, 13.95, 3.52], [q * 2.9, 14.35, 3.5]], [0.08, 0.3, 0.28, 0.1], 6, M); k.tube([[q * 3.0, 14.3, 3.52], [q * 2.7, 14.5, 3.55], [q * 2.45, 14.6, 3.52]], [0.1, 0.17, 0.06], 6, M); k.tube([[q * 3.7, 14.1, 3.46], [q * 4.5, 14.5, 3.46], [q * 5.4, 14.45, 3.44]], [0.12, 0.26, 0.05], 5, M);
        frame(q * 7.4, 19.0, 3.44, 3.4, 2.7, 0.18); hoop(q * 7.4, 20.35, 3.48, 0.75, 0.13); k.tube([[q * 7.4 - 1.35, 19.6, 3.44], [q * 7.4, 20.0, 3.48], [q * 7.4 + 1.35, 19.6, 3.44]], [0.05, 0.13, 0.05], 5, M);
      }
      frame(0, 19.0, 3.44, 10.4, 2.7, 0.18); k.box(0, 3.43, 19.0, 0.1, 14.95, 15.08, M, { plain: true, under: true }); for (i = 0; i < 5; i++) [-1, 1].forEach(function (e) { hoop(e * (1.75 + i * 1.75), 15.62, 3.45, i % 2 ? 0.24 : 0.36, 0.08); });
      k.tube([[-1.6, 15.9, 3.6], [-0.7, 15.55, 3.8], [0, 15.75, 3.95], [0.7, 15.55, 3.8], [1.6, 15.9, 3.6]], [0.06, 0.24, 0.3, 0.24, 0.06], 6, M); k.tube([[0, 15.9, 3.95], [0, 16.2, 4.1]], [0.16, 0.05], 6, M);
      for (i = -20; i <= 20; i++) k.box(i * 0.47, 3.78, 0.24, 0.34, 17.05, 17.35, M, { plain: true, under: true });
    }
    [-1, 1].forEach(function (e) { k.at(AX, AZ, AY + e * Math.PI / 2); frame(0, 10.3, 9.54, 4.6, 4.0, 0.2); frame(0, 19.0, 9.54, 5.0, 2.7, 0.18); });
  }
  // On the side of Fifth Avenue the first president twice, as general in his cloak and in a plain coat, with two shapes in low relief behind him (1916 and 1918; figures of our own making)
  function statues(k) {
    k.flood = ['#fff2da', 0.9, 0.45, 0, 23]; [-1, 1].forEach(function (q) {
      var T = AY + Math.PI, w = function (x, z) { return [AX + x * Math.cos(T) + z * Math.sin(T), AZ - x * Math.sin(T) + z * Math.cos(T)]; }, c = w(q * 7.02, 4.35); k.at(AX, AZ, T); k.box(q * 7.02, 4.15, 3.1, 1.8, 0, 0.9, M, { plain: true }); k.box(q * 7.02, 4.1, 2.8, 1.5, 0.9, 3.7, M, { plain: true }); k.box(q * 7.02, 4.15, 3.2, 1.9, 3.7, 4.15, M, { plain: true, under: true });
      k.box(q * 7.02, 3.45, 2.9, 0.16, 4.15, 7.4, M, { plain: true }); [-0.85, 0.85].forEach(function (e) { k.tube([[q * 7.02 + e, 4.2, 3.5], [q * 7.02 + e, 6.0, 3.52], [q * 7.02 + e * 0.95, 7.0, 3.55]], [0.4, 0.42, 0.24], 7, M); k.tube([[q * 7.02 + e * 0.95, 7.0, 3.6], [q * 7.02 + e * 0.95, 7.3, 3.66], [q * 7.02 + e * 0.95, 7.62, 3.6]], [0.12, 0.23, 0.08], 7, M); });
      k.at(); var s = w(q * 7.02, 4.2); k.solid(s[0], s[1], 1.6, 0.95, 0, 4.15, AY); K.man(k, c[0], 4.15, c[1], T, 3.7, M, q < 0 ? { cape: true, coat: true, hat: 'cocked', arm: [4, 5] } : { coat: true, arm: [5, 0] });
    });
  }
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
