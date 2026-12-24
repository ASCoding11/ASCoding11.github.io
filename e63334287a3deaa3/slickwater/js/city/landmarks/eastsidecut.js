/*
 * The two open cuts of the Queens-Midtown Tunnel's way out, on either side of Second Avenue between 36th and 37th Street, from the aerial photos of 2019 to 2024: stone parapets round a road with its lanes and
 * medians, the green steel of the bridge that carries the avenue, and the striped lot beside it where a house stood until about 2018. In life the road lies some five metres down; the map's ground can't be
 * dug, so here it is level inside its walls.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, PU = { plain: true };
  S('ecRoad', { kind: 0, tex: 'asphalt', wall: '#4c4d4e', rough: 0.95, grit: 1 }); S('ecWall', { kind: 0, tex: 'stone', wall: '#a59a83', rough: 0.9, jh: 0.55, jw: 1.6 }); S('ecCap', { kind: 0, tex: 'stone', wall: '#b9b09c', rough: 0.9 });
  S('ecPaint', { kind: 0, tex: 'stucco', wall: '#b9b9b2', rough: 0.9, grit: 1 }); S('ecTeal', { kind: 0, tex: 'stucco', wall: '#3f6f66', rough: 0.6, grit: 0.7 }); S('ecGround', { kind: 0, tex: 'concrete', wall: '#8f8a7e', rough: 0.95, grit: 0.8 });
  var Y = 0.19;
  function flat(k, x0, z0, x1, z1, y, s) { k.cap([x0, z0, x1, z0, x1, z1, x0, z1], y, s, PU); }
  function wall(k, x0, z0, x1, z1, solid) {   // a parapet along x or along z, with a coping
    var x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = Math.max(0.42, Math.abs(x1 - x0)), d = Math.max(0.42, Math.abs(z1 - z0)); k.box(x, z, w, d, 0, 1.12, 'ecWall', PU); k.box(x, z, w + 0.16, d + 0.16, 1.12, 1.28, 'ecCap', PU); k.solid(x, z, w / 2, d / 2, 0, 1.28);
  }
  function dashes(k, x0, x1, z) { for (var x = x0; x < x1 - 3; x += 9) flat(k, x, z - 0.07, x + 3, z + 0.07, Y + 0.02, 'ecPaint'); }
  function median(k, x0, x1, z, w) { k.box((x0 + x1) / 2, z, x1 - x0, w, 0.1, 0.42, 'ecCap', PU); k.solid((x0 + x1) / 2, z, (x1 - x0) / 2, w / 2, 0, 0.42); }
  // (the house that is gone, and its shed)
  L.add('esTunnelEast', { x: 1462, z: 666, near: 150, high: 3, cut: [[1455.9, 683.6, 2, 1], [1477.4, 677.8, 2, 1]], shell: function (k) {
    flat(k, 1435.5, 646.6, 1489.7, 667.4, Y, 'ecRoad'); wall(k, 1435.3, 646.4, 1489.9, 646.4); wall(k, 1435.3, 667.6, 1489.9, 667.6); wall(k, 1435.3, 646.4, 1435.3, 667.6); wall(k, 1489.9, 646.4, 1489.9, 667.6);
    k.box(1435.72, 657, 0.3, 20.6, 0.2, 0.95, 'ecTeal', PU); flat(k, 1437.5, 668.2, 1489.7, 688, Y, 'ecRoad');
  }, detail: function (k) {
    dashes(k, 1440, 1488, 651.6); dashes(k, 1452, 1488, 662.4); flat(k, 1453, 656.4, 1489, 656.54, Y + 0.02, 'ecPaint'); flat(k, 1453, 656.9, 1489, 657.04, Y + 0.02, 'ecPaint');
    // the painted point where the lanes part, and the lot's slanted stripes
    [[1437, 655.2, 1453, 656.4], [1437, 658.4, 1453, 657.1]].forEach(function (l) { stripe(k, l[0], l[1], l[2], l[3], 0.16); }); for (var i = 0; i < 6; i++) stripe(k, 1440 + i * 8, 681.6, 1445 + i * 8, 687.2, 0.3); flat(k, 1438, 687.2, 1489, 687.45, Y + 0.02, 'ecPaint');
  } });
  function stripe(k, x0, z0, x1, z1, w) { var l = Math.hypot(x1 - x0, z1 - z0), a = -(z1 - z0) / l * w / 2, b = (x1 - x0) / l * w / 2; k.cap(L.wound([x0 + a, z0 + b, x1 + a, z1 + b, x1 - a, z1 - b, x0 - a, z0 - b]), Y + 0.02, 'ecPaint', PU); }
  L.add('esTunnelWest', { x: 1376, z: 657, near: 150, high: 3, local: true, shell: function (k) {
    flat(k, 1340, 645.8, 1406.4, 668.2, Y, 'ecRoad'); wall(k, 1340, 645.6, 1406.6, 645.6); wall(k, 1349, 668.4, 1406.6, 668.4); wall(k, 1406.6, 645.6, 1406.6, 668.4); k.box(1406.2, 657, 0.3, 22, 0.2, 0.95, 'ecTeal', PU);
    median(k, 1343, 1406, 653.4, 1.3); median(k, 1346, 1406, 661, 1.3);
  }, detail: function (k) { [649.6, 657.2, 664.8].forEach(function (z) { dashes(k, 1348, 1405, z); }); } });
  // ------------------------------------------------------------------ the green signs that lead there: a shield, two lines and an arrow on one post at the curb.
  // Down Second Avenue, up Third and along 34th and 36th Street, the ways the traffic goes to it; which corners exactly: judged
  // [x, z, which way the board looks, the arrow: -1 left, 0 straight on, 1 right]
  L.style('ecSign', { kind: 0, tex: 'stucco', wall: '#12603f', rough: 0.5, grit: 0.1 }); L.style('ecShB', { wall: '#24458f' }, 'ecSign'); L.style('ecShR', { wall: '#a8262c' }, 'ecSign');
  [[1433.7, 470, Math.PI, 0], [1433.7, 580, Math.PI, 0], [1410.2, 400, Math.PI, 0], [1217, 800, 0, 1], [1217, 728, 0, 1], [1386, 887.6, -Math.PI / 2, -1], [1240, 887.6, -Math.PI / 2, 0], [1384, 721.1, -Math.PI / 2, 0]].forEach(function (q, i) {
    L.add('esToTunnel' + i, { x: q[0], z: q[1], near: 130, high: 6, local: true, shell: function () {}, detail: function (k) {
      k.at(q[0], q[1], q[2]); k.tube([[0, 0.1, 0], [0, 5, 0]], 0.055, 6, 'steel'); k.solid(q[0], q[1], 0.08, 0.08, 0, 5);
      V.slab(k, -1.3, 1.3, 3, 4.95, 0.1, 'vWhite', { z0: 0.06, under: true }); V.slab(k, -1.26, 1.26, 3.04, 4.91, 0.115, 'ecSign', { z0: 0.1 });
      var P = function (p, s, z) { k.poly(p.map(function (a) { return [a[0], a[1], z]; }), s, { plain: true, n: [0, 0, 1] }); };
      P([[-0.94, 3.95], [-0.62, 4.1], [-0.5, 4.4], [-0.56, 4.62], [-1.32 + 0.0, 4.62], [-1.38 + 0.0, 4.4], [-1.26, 4.1]].map(function (a) { return [a[0] + 0.16, a[1]]; }), 'ecShB', 0.125); P([[-1.18, 4.6], [-0.4, 4.6], [-0.44, 4.78], [-0.78, 4.74], [-1.12, 4.78]], 'ecShR', 0.125);
      V.text(k, '495', -0.78, 4.26, 0.19, 0.13, 'vWhite', { w: 1.4, lit: true }); V.text(k, 'QUEENS', 0.42, 4.24, 0.25, 0.13, 'vWhite', { w: 1.4, lit: true }); V.text(k, 'MIDTOWN TUNNEL', 0, 3.62, Math.min(0.24, 2.3 / V.width('MIDTOWN TUNNEL', 1)), 0.13, 'vWhite', { w: 1.4, lit: true });
      // the arrow
      var r = q[3] ? -q[3] * Math.PI / 2 : 0, c = Math.cos(r), s = Math.sin(r), A = function (l) { P(l.map(function (a) { return [a[0] * c - a[1] * s, 3.32 + a[0] * s + a[1] * c]; }), 'vWhite', 0.13); }; A([[-0.035, -0.18], [0.035, -0.18], [0.035, 0.06], [-0.035, 0.06]]); A([[-0.13, 0.05], [0.13, 0.05], [0, 0.2]]);
      k.at();
    } });
  });
})();
