// The garden between the two slabs of Washington Square Village (1959), raised over its garage: a court of red brick with a fountain basin and a planted bed, brick walks between beds to the
// north, two flights of steps let into its long sides. Its plan is measured in the government's aerial photos (tools/photos/air.py above 742 3372 52); the kinds of plants are a guess.
// The trees are the city's own (from the laser scan).
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, H = 2.2, CX = 741, CZ = 3372, YAW = -0.0665, FLAT = { plain: true };
  var S = function (n, c, o) { L.style(n, Object.assign({ kind: 0, tex: 'stucco', wall: c, rough: 0.95, grit: 0.5 }, o)); };
  S('wgWall', '#a9a397'); S('wgBrick', '#7a4b40', { tex: 'herring', rough: 0.85 }); S('wgPath', '#8b877f'); S('wgLawn', '#4d5f33', { tex: 'lawn' }); S('wgHedge', '#30401f', { tex: 'lawn' }); S('wgSoil', '#4a4034', { tex: 'dirt', rough: 1 }); S('wgWater', '#26363a', { rough: 0.12, grit: 0 }); S('wgRim', '#bdb8ab'); S('wgWood', '#6b5540'); S('wgJet', '#dfe9ea', { rough: 0.3, grit: 0 });
  var P = [743.5, 3330.3, 728.7, 3329.3, 727, 3329.2, 727.1, 3327.3, 711.4, 3326.3, 708.7, 3366.3, 725, 3367.4, 724.5, 3375.2, 708.2, 3374.2, 705.2, 3416.8, 720.8, 3417.9, 720.9, 3416.2, 754.2, 3418.5, 754.1, 3420.2, 768, 3421.1, 770.9, 3378.1, 756.4, 3377.1, 756.9, 3369.6, 771.4, 3370.6, 774.1, 3330.6, 760.3, 3329.6, 760.2, 3331.5];
  // a flat piece of ground, a hedge, a low shrub, a bench; x across, z along the garden, from its middle
  var flat = function (k, x0, x1, z0, z1, y, s) { k.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], s, FLAT); },
    block = function (k, x0, x1, z0, z1, y0, y1, s) { k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y0, y1, s, { plain: true, top: s }); },
    ring = function (k, x0, x1, z0, z1, w, y0, y1, s) { block(k, x0, x1, z0, z0 + w, y0, y1, s); block(k, x0, x1, z1 - w, z1, y0, y1, s); block(k, x0, x0 + w, z0 + w, z1 - w, y0, y1, s); block(k, x1 - w, x1, z0 + w, z1 - w, y0, y1, s); };
  var FX = [-6.6, 5.4], FZ = [17.6, 26], BED = [-7.8, 6.7, -6.2, 10.8], WALKS = [-13, -6.5, 0, 6.5, 13], ROWS = [-34, -26, -18];
  // (the top step runs in under the edge, or one falls through the crack)
  var steps = function (k, q, near) { for (var i = 0; i < 12; i++) { var a = 15.9 + i * 0.36, y = 0.15 + (H - 0.15) * (12 - i) / 13, x0 = q < 0 ? -a - 0.36 : a, z = q < 0 ? 0.1 : 0.4; if (near) block(k, x0, x0 + 0.36, z - 3.8, z + 3.8, 0, y, 'wgWall'); else V.solid(k, x0 - (i || q < 0 ? 0 : 0.7), x0 + (i || q > 0 ? 0.36 : 1.06), z - 3.8, z + 3.8, -0.5, y); } };
  L.add('squareGarden', { local: true, x: 746.4, z: 3366.7, near: 95, high: 4, cut: [[746.4, 3366.7, 1]],
    shell: function (k) {
      k.at(); V.body(k, P, H, { s: 'wgWall', par: 0, roof: 'wgLawn' }); k.at(CX, CZ, YAW, 0);
      flat(k, -11.3, 10.3, -10.3, 31.3, H + 0.02, 'wgPath'); flat(k, -10, 9, -9, 30, H + 0.05, 'wgBrick'); flat(k, FX[0], FX[1], FZ[0], FZ[1], H + 0.22, 'wgWater'); flat(k, BED[0], BED[1], BED[2], BED[3], H + 0.08, 'wgSoil');
      flat(k, -16, -11.3, -4.2, -1.6, H + 0.03, 'wgPath'); flat(k, 10.3, 16, -0.9, 1.7, H + 0.03, 'wgPath'); WALKS.forEach(function (x) { flat(k, x - 0.9, x + 0.9, -38, -10.3, H + 0.03, 'wgBrick'); }); ROWS.forEach(function (z) { flat(k, -13, 13, z - 0.9, z + 0.9, H + 0.045, 'wgBrick'); });
      steps(k, -1, true); steps(k, 1, true); steps(k, -1); steps(k, 1); V.solid(k, FX[0], FX[1], FZ[0], FZ[0] + 0.5, H, H + 0.45); V.solid(k, FX[0], FX[1], FZ[1] - 0.5, FZ[1], H, H + 0.45); V.solid(k, FX[0], FX[0] + 0.5, FZ[0], FZ[1], H, H + 0.45); V.solid(k, FX[1] - 0.5, FX[1], FZ[0], FZ[1], H, H + 0.45);
    },
    detail: [function (k) {
      // coping and railing round the edge, not where the steps come up
      var W = L.wound(P), n = W.length / 2, i; for (i = 0; i < n; i++) { var e = V.side(P, i), l = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), mx = (e[0][0] + e[1][0]) / 2; k.at(); V.front(k, e[0], e[1]); V.slab(k, 0, l, H - 0.12, H + 0.12, 0.06, 'wgRim', { z0: -0.4, under: true });
        if (l < 2.5 || l > 7 && l < 8.5 && mx > 722 && mx < 759) continue; V.rails(k, 0.1, l - 0.1, -0.2, H + 0.12, 0.95, { gap: 0.55 }); }
    }, function (k) {
      // the fountain: a pale rim, low jets in the middle; benches down both sides of the court
      k.at(CX, CZ, YAW, 0); ring(k, FX[0], FX[1], FZ[0], FZ[1], 0.5, H, H + 0.45, 'wgRim'); var cx = (FX[0] + FX[1]) / 2, cz = (FZ[0] + FZ[1]) / 2, i; for (i = 0; i < 9; i++) { var a = i * Math.PI / 4, r = i < 8 ? 1.5 : 0, h = i < 8 ? 1.0 : 2.1; k.lathe(cx + Math.cos(a) * r * 1.5, cz + Math.sin(a) * r, [[0.035, H + 0.2], [0.03, H + 0.2 + h * 0.7], [0.05, H + 0.2 + h * 0.9], [0, H + 0.2 + h]], 5, 'wgJet'); }
      [-9.6, 8.1].forEach(function (x) { for (var z = -6; z < 28; z += 4.6) { block(k, x, x + 0.5, z, z + 2.2, H + 0.42, H + 0.48, 'wgWood'); [z + 0.25, z + 1.85].forEach(function (u) { block(k, x + 0.05, x + 0.45, u - 0.05, u + 0.05, H + 0.05, H + 0.42, 'wgWall'); }); } });
    }, function (k) {
      // the planted bed in the court: a clipped edge, shrubs and flowers round a small paved place
      k.at(CX, CZ, YAW, 0); ring(k, BED[0], BED[1], BED[2], BED[3], 0.55, H, H + 0.55, 'wgHedge'); flat(k, -3.4, 2.4, -2, 7, H + 0.11, 'wgPath');
    }, function (k) {
      // hedges round the beds to the north
      k.at(CX, CZ, YAW, 0); var i, j; for (i = 0; i + 1 < WALKS.length; i++) for (j = 0; j < 3; j++) { var z0 = ROWS[j] + 1.3, z1 = j < 2 ? ROWS[j + 1] - 1.3 : -11, a = WALKS[i] + 1.3, b = WALKS[i + 1] - 1.3; ring(k, a, b, z0, z1, 0.4, H, H + 0.45, 'wgHedge'); }
    }] });
  // the plants, the city's own models: [model, x, z, size]
  var G = [], put = function (m, x, z, s) { var c = Math.cos(YAW), e = Math.sin(YAW); G.push([m, CX + x * c + z * e, CZ - x * e + z * c, s]); }, r = function (i) { var q = Math.sin(i * 91.7) * 43758.5; return q - Math.floor(q); }, i, j, n = 0, a, x, z;
  for (i = 0; i < 46; i++) { a = i / 46 * Math.PI * 2; put(['bush', 'bedPink', 'ivybed', 'pkhydrangea', 'bedWhite', 'bush', 'pkhosta'][i % 7], -0.55 + Math.cos(a) * (4.6 + r(i) * 1.6), 2.3 + Math.sin(a) * (5.6 + r(i + 50) * 1.7), 0.75 + r(i + 90) * 0.4); }
  for (i = 0; i + 1 < WALKS.length; i++) for (j = 0; j < 3; j++) { z = j < 2 ? ROWS[j] + 4 : -14.5; for (n = 0; n < 5; n++) put([['bedPink', 'bedWhite', 'bedYellow', 'pkhosta'][(i + j) % 4], 'ivybed'][n % 2], WALKS[i] + 2.2 + (n % 3) * 1.05, z + (n < 3 ? -0.9 : 0.8), 1); }
  for (i = 0; i < 44; i++) { x = i % 2 ? 12.4 + r(i) * 13 : -13.4 - r(i) * 15; z = 6 + r(i + 40) * 32; put(['bush', 'bush', 'ivybed', 'pklow', 'fern'][i % 5], x, z, 0.8 + r(i + 70) * 0.6); }
  (L.before = L.before || []).push(function () {
    var here = function (t) { return G.filter(function (g) { return Math.floor(g[1] / 256) === t.tx && Math.floor(g[2] / 256) === t.tz; }); };
    RP.City.on('tile', function (t) { if (!RP.Pool || !RP.Pool.set) return; var M = here(t); if (!M.length) return; var A = RP.Pool.set(); M.forEach(function (g) { A.add(g[0], g[1], H, g[2], g[1] * 7.3 % 6.28, g[3], g[3]); }); RP.Pool.put('square garden ' + t.k, A); });
    RP.City.on('drop', function (t) { if (RP.Pool && RP.Pool.drop && here(t).length) RP.Pool.drop('square garden ' + t.k); });
  });
})();
