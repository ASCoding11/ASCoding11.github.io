/*
 * Midtown East's quiet corners (list `mideast`, see MANHATTAN.md): what the town houses of mideast-rows.js do not cover. Uses the Villages' house kit (V)
 * and mideast.js (E). Sniffen Court: ten stables of 1864 round a lane off East 36th Street.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, P0 = { plain: true };
  S('qzWood', { kind: 0, tex: 'planks', wall: '#4a3a2c', rough: 0.7 }); S('qzGreen', { kind: 0, tex: 'planks', wall: '#2f4438', rough: 0.6 }); S('qzBlack', { kind: 0, tex: 'planks', wall: '#26272a', rough: 0.55 }); S('qzRed', { kind: 0, tex: 'planks', wall: '#5e2a24', rough: 0.6 });
  S('qzPave', { kind: 0, tex: 'stone', wall: '#6f6a62', jw: 0.6, jh: 0.6, rough: 0.9 });
  // a stable's front, a to b: the carriage door under a round arch, round-headed windows over it, brick teeth under the eaves
  function stable(k, a, b, H, c, door, near) {
    var l = V.front(k, a, b), m = l / 2, P = 'h' + c + 'P', n = l > 7 ? 3 : 2, i, w = 2.7, y = 4.55, X = []; for (i = 0; i < n; i++) X.push(m + (i - (n - 1) / 2) * 1.75);
    if (!near) {
      k.face(0, 0, l, 0, 0, [0, 0, l, 0, l, H, 0, H], [k.arch(m, 0, w, 2.1, 10)].concat(X.map(function (x) { return k.arch(x, y, 1.05, 1.25, 8); })), P, { deep: 0.28, fill: 'vPane', noFoot: true }); k.at(); V.front(k, a, b);
      V.slab(k, m - w / 2, m + w / 2, 0, 2.15, -0.12, door, { z0: -0.2 }); V.run(k, 0, l, H - 0.75, [[0, 0], [0.1, 0.12], [0.1, 0.4], [0.26, 0.5], [0.26, 0.72], [0.34, 0.8], [0, 0.8]], P); return;
    }
    V.ring(k, m, 2.1, w, 0.3, 0.09, P, { n: 10, inner: false, key: true }); X.forEach(function (x) { V.ring(k, x, y + 1.25, 1.05, 0.2, 0.07, P, { n: 7, inner: false }); V.slab(k, x - 0.66, x + 0.66, y - 0.14, y, 0.13, 'tstone', { under: true }); });
    V.slab(k, 0, l, 3.95, 4.12, 0.08, P, { under: true }); var N = Math.round(l / 0.42); for (i = 0; i < N; i++) V.slab(k, (i + 0.25) * l / N, (i + 0.75) * l / N, H - 0.65, H - 0.3, 0.2, P, { top: false, under: true });
    // the door's two leaves, their panes and iron
    [-1, 0, 1].forEach(function (q) { V.slab(k, m + q * 0.87 - 0.03, m + q * 0.87 + 0.03, 0, 2.1, -0.08, door, { z0: -0.14 }); }); [-0.87, 0.87].forEach(function (q) { k.quad([m + q - 0.3, 1.2, -0.1], [m + q + 0.3, 1.2, -0.1], [m + q + 0.3, 1.95, -0.1], [m + q - 0.3, 1.95, -0.1], 'vPane', { u: 0 }); });
    V.lantern(k, m + w / 2 + 0.55, 2.75, 0.22, 0.42, 'vIron');
  }
  // [outline, height, first front's height, wall, door, fronts [[a, b] ...]]: the west side, then the east, from 36th Street down the lane
  var X0 = 1141.5, X1 = 1147.15, H = [
    [[1129, 723.7, X0, 723.7, X0, 729.6, 1129, 729.6], 7.6, 'red', 'qzGreen', [[[X0, 723.7], [1129, 723.7]], [[X0, 729.6], [X0, 723.7]]]],
    [[1129.8, 729.6, X0, 729.6, X0, 735.5, 1129.8, 735.5], 7.8, 'white', 'qzBlack', [[[X0, 735.5], [X0, 729.6]]]],
    [[1130.5, 735.5, X0, 735.5, X0, 741.6, 1130.5, 741.6], 8.3, 'deep', 'qzWood', [[[X0, 741.6], [X0, 735.5]]]],
    [[1129.1, 741.6, X0, 741.6, X0, 747.5, 1129.1, 747.5], 8, 'grey', 'qzRed', [[[X0, 747.5], [X0, 741.6]]]],
    [[1129.1, 747.5, X0, 747.5, X0, 753.4, 1129.1, 753.4], 8, 'red', 'qzBlack', [[[X0, 753.4], [X0, 747.5]]]],
    [[X1, 723.7, 1159.8, 723.7, 1159.8, 729.6, X1, 729.6], 8.6, 'cream', 'qzBlack', [[[1159.8, 723.7], [X1, 723.7]], [[X1, 723.7], [X1, 729.6]]]],
    [[X1, 729.6, 1159.8, 729.6, 1159.8, 735.4, X1, 735.4], 7.8, 'red', 'qzWood', [[[X1, 729.6], [X1, 735.4]]]],
    [[X1, 735.4, 1159.8, 735.4, 1159.8, 741.9, X1, 741.9], 8.2, 'orange', 'qzGreen', [[[X1, 735.4], [X1, 741.9]]]],
    [[X1, 741.9, 1159.8, 741.9, 1159.8, 747.5, X1, 747.5], 8.2, 'white', 'qzRed', [[[X1, 741.9], [X1, 747.5]]]],
    [[X1, 747.5, 1159, 747.5, 1159, 753.4, X1, 753.4], 8.2, 'deep', 'qzBlack', [[[X1, 747.5], [X1, 753.4]]]]
  ];
  L.add('sniffenCourt', {
    local: true, x: 1144.3, z: 738, near: 90, high: 14, cut: [[1141.5, 723.7, 1.2], [1133.7, 731.6, 1.2], [1135.2, 738.5, 1.2], [1134.9, 746.3, 1.2], [1151.4, 727.7, 1.2], [1147.2, 735.5, 1], [1151.3, 737.6, 1.2], [1152.7, 745.6, 1.2], [1152.9, 750.6, 1.2]],
    shell: function (k) {
      H.forEach(function (h) { k.at(); V.body(k, h[0], h[1], { fronts: h[4].map(function (f) { return V.facing(h[0], (f[0][0] + f[1][0]) / 2 + (f[0][0] === f[1][0] ? (f[0][0] === X0 ? 3 : -3) : 0), (f[0][1] + f[1][1]) / 2 - (f[0][0] === f[1][0] ? 0 : 3)); }), par: 0, s: 'vParty' }); h[4].forEach(function (f) { stable(k, f[0], f[1], h[1], h[2], h[3], false); }); });
      // the lane, and the wall that ends it
      k.at(); k.cap([X0, 723.7, X1, 723.7, X1, 753.4, X0, 753.4], 0.16, 'qzPave'); k.box((X0 + X1) / 2, 753.5, X1 - X0, 0.4, 0, 5.6, 'hwhiteP', P0);
    },
    detail: [function (k) { H.forEach(function (h) { h[4].forEach(function (f) { stable(k, f[0], f[1], h[1], h[2], h[3], true); }); }); }, function (k) {
      // the gate on the street stands open: brick piers, a lamp over the way in, leaves folded back
      k.at(); [X0 + 0.35, X1 - 0.35].forEach(function (x) { k.box(x, 723.9, 0.6, 0.6, 0, 2.9, 'hredP', P0); k.lathe(x, 723.9, [[0.42, 2.9], [0.42, 3], [0.2, 3.15], [0.24, 3.4], [0, 3.6]], 8, 'tstone'); });
      k.tube([[X0 + 0.6, 2.9, 723.9], [X0 + 1.6, 3.7, 723.9], [(X0 + X1) / 2, 4, 723.9], [X1 - 1.6, 3.7, 723.9], [X1 - 0.6, 2.9, 723.9]], 0.05, 5, 'vIron'); V.lantern(k, (X0 + X1) / 2, 3.35, 723.9, 0.6, 'vIron');
      V.fence(k, X0 + 0.55, 724.3, X0 + 0.55, 726.3, 0.15, 1.9, { gap: 0.16 }); V.fence(k, X1 - 0.55, 724.3, X1 - 0.55, 726.3, 0.15, 1.9, { gap: 0.16 });
      // tubs of box and bay beside the doors, ivy on two of the walls
      [730.1, 736, 742, 747.9].forEach(function (z, i) { [X0 + 0.45, X1 - 0.45].forEach(function (x, j) { if ((i + j) % 3 === 2) return; k.box(x, z, 0.5, 0.5, 0.16, 0.62, j ? 'qzWood' : 'tstone', P0); k.lathe(x, z, [[0.1, 0.6], [0.34, 0.85], [0.3, 1.25], [0, 1.5]], 7, 'hedge'); }); });
      V.front(k, [X0, 741.6], [X0, 735.5]); V.ivy(k, 0.1, 2.0, 0.2, 7, 3); V.front(k, [X1, 729.6], [X1, 735.4]); V.ivy(k, 4, 5.7, 0.2, 6.5, 8);
    }]
  });
})();
