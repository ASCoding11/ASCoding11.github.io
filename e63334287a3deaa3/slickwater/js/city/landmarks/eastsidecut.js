/*
 * The green signs that lead to the Queens-Midtown Tunnel, and the house that is gone beside its cut on Second Avenue. The cuts themselves, their walls, roads and mouths, are js/city/ramps.js and cuts.js.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, PU = { plain: true };
  S('ecRoad', { kind: 0, tex: 'asphalt', wall: '#4c4d4e', rough: 0.95, grit: 1 }); S('ecWall', { kind: 0, tex: 'stone', wall: '#a59a83', rough: 0.9, jh: 0.55, jw: 1.6 }); S('ecCap', { kind: 0, tex: 'stone', wall: '#b9b09c', rough: 0.9 });
  S('ecPaint', { kind: 0, tex: 'stucco', wall: '#b9b9b2', rough: 0.9, grit: 1 }); S('ecTeal', { kind: 0, tex: 'stucco', wall: '#3f6f66', rough: 0.6, grit: 0.7 }); S('ecGround', { kind: 0, tex: 'concrete', wall: '#8f8a7e', rough: 0.95, grit: 0.8 });
  // the house at Second Avenue that went for it, and its shed: only the cut is mine, what stands and lies there now is drawn by js/city/ramps.js
  L.add('esTunnelEast', { x: 1462, z: 666, near: 150, high: 3, local: true, cut: [[1455.9, 683.6, 2, 1], [1477.4, 677.8, 2, 1]], shell: function () {}, detail: function () {} });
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
