/*
 * The two open cuts of the Queens-Midtown Tunnel's way out, on either side of Second Avenue between 36th and 37th Street, from the aerial photos of 2019 to 2024: stone parapets round a road with its lanes and
 * medians, the green steel of the bridge that carries the avenue, and the striped lot beside it where a house stood until about 2018. In life the road lies some five metres down; the map's ground can't be
 * dug, so here it is level inside its walls.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PU = { plain: true };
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
})();
