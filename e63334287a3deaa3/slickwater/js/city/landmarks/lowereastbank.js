/*
 * 72 Second Avenue at East 4th Street, the Industrial National Bank of 1928: a tan brick slip of a tower seven metres wide, three windows between two piers with red terracotta under them,
 * three arches at the top, a balustrade; a limestone bank below with a big arched window and a clock over the door. Outline: the City's model. Front: a photograph (credits/lowereast.md).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, P0 = { plain: true }, UP = { n: [0, 0, 1] };
  L.list.some(function (o, i) { if (o.id !== 'industrialBank') return false; L.list.splice(i, 1); delete L.by[o.id]; return true; });   // (villagesleft.js drew it red, with a door hanging in the arch)
  S('lebW', { kind: 1, bay: 1.9, fh: 2.8, w: 1.0, h: 1.75, sill: 0.7, px: 1, py: 2, fr: 0.055, dep: 0.16, tex: 'brickbuff', wall: '#a18a6a', mu: '#3f4a42', bl: 0.5, lit: 0.95, e: 0.28, rough: 0.9 }); S('lebP', { kind: 0 }, 'lebW');
  S('lebT', { bay: 1.5, w: 1.2, h: 1.85, sill: 0.65 }, 'lebW'); S('lebRed', { kind: 0, tex: 'stucco', wall: '#8d4a35', rough: 0.7 }); S('lebGreen', { wall: '#5f7a5e' }, 'lebRed');
  var P = [1468.6, 3228.7, 1438.3, 3228.8, 1438.3, 3221.6, 1468.5, 3221.5], G = 6.9, F = 2.8, T = G + 5 * F, H = T + 2.9, W = V.facing(P, 1430, 3225), U = V.facing(P, 1453, 3236);
  function arch(k, x, y, r, n, z, s) { var Q = [], i; for (i = 0; i <= n; i++) Q.push([x + r * Math.cos(Math.PI * i / n), y + r * Math.sin(Math.PI * i / n), z]); k.poly(Q, s, UP); }
  function front(k, i) { var e = V.side(P, i); return V.front(k, e[0], e[1]); }
  // the bank's own floor: piers, an arched window (or the door under its clock), a moulding with the name over it
  function base(k, l, xs, near) {
    if (!near) { k.wall(l, 0, 0, 0, 0, G, 'leLime'); V.slab(k, 0, l, 0, 0.7, 0.12, 'leStone'); V.run(k, 0, l, G - 0.55, [[0.12, 0], [0.12, 0.2], [0.42, 0.35], [0.42, 0.55], [0, 0.55]], 'leLime'); xs.forEach(function (q) { var r = q[1]; k.quad([q[0] - r, 0.9, 0.04], [q[0] + r, 0.9, 0.04], [q[0] + r, 3.4, 0.04], [q[0] - r, 3.4, 0.04], 'vSashK', P0); arch(k, q[0], 3.4, r, 8, 0.04, 'vSashK'); }); return; }
    xs.forEach(function (q) {
      var x = q[0], r = q[1]; V.ring(k, x, 3.4, r * 2, 0.3, 0.16, 'leLime', { n: 10, inner: false, key: true }); [-1, 1].forEach(function (e) { V.slab(k, x + e * (r + 0.15) - 0.15, x + e * (r + 0.15) + 0.15, 0.7, 3.4, 0.16, 'leLime', { top: false }); V.slab(k, x + e * r * 0.33 - 0.04, x + e * r * 0.33 + 0.04, 0.9, 3.4 + r * 0.85, 0.09, 'lebGreen'); }); V.slab(k, x - r, x + r, 3.32, 3.44, 0.1, 'lebGreen');
      if (!q[2]) { V.slab(k, x - r - 0.2, x + r + 0.2, 0.74, 0.9, 0.22, 'leLime'); return; }
      V.slab(k, x - 0.9, x + 0.9, 0, 2.75, 0.12, 'vGold'); [-1, 1].forEach(function (e) { k.quad([x + e * 0.42 - 0.35, 0.25, 0.14], [x + e * 0.42 + 0.35, 0.25, 0.14], [x + e * 0.42 + 0.35, 2.5, 0.14], [x + e * 0.42 - 0.35, 2.5, 0.14], 'vDoor', P0); }); V.slab(k, x - 1.05, x + 1.05, 2.75, 3.0, 0.3, 'vGold', { under: true }); V.clock(k, x, 3.62, 0.42, 0.24);
    });
  }
  function shaft(k, l, x0, x1, n, near) {   // the windows between two piers
    var w = (x1 - x0) / n, i, j, x, y;
    if (!near) return;
    for (j = 0; j <= n; j++) V.slab(k, x0 + j * w - 0.1, x0 + j * w + 0.1, G + 0.1, T + 1.55, 0.1, 'lebP', { top: false });
    for (i = 0; i < 5; i++) for (j = 0; j < n; j++) { x = x0 + (j + 0.5) * w; y = G + i * F; V.slab(k, x - w / 2 + 0.12, x + w / 2 - 0.12, y + 0.06, y + 0.6, 0.05, 'lebRed'); V.slab(k, x - 0.2, x + 0.2, y + 0.14, y + 0.52, 0.09, 'lebGreen'); }
    V.run(k, x0 - 0.2, x1 + 0.2, T, [[0.05, 0], [0.16, 0.12], [0.16, 0.3], [0, 0.3]], 'lebRed');
    for (j = 0; j < n; j++) { x = x0 + (j + 0.5) * w; V.ring(k, x, T + 1.6, w - 0.4, 0.2, 0.12, 'lebRed', { n: 8, inner: false }); }
  }
  function crown(k, l) { V.run(k, 0, l, H - 0.35, [[0.05, 0], [0.24, 0.18], [0.24, 0.35], [0, 0.35]], 'leLime'); [[0, 1.2], [l - 1.2, l]].forEach(function (s) { V.slab(k, s[0], s[1], H, H + 1.35, 0.04, 'lebP', { z0: -0.4 }); k.quad([s[1], H, -0.4], [s[0], H, -0.4], [s[0], H + 1.35, -0.4], [s[1], H + 1.35, -0.4], 'lebP', P0); }); [[H, H + 0.18], [H + 1.0, H + 1.2]].forEach(function (y) { V.slab(k, 1.2, l - 1.2, y[0], y[1], 0.04, 'leLime', { z0: -0.3, under: true }); k.quad([l - 1.2, y[0], -0.3], [1.2, y[0], -0.3], [1.2, y[1], -0.3], [l - 1.2, y[1], -0.3], 'leLime', P0); }); }
  L.add('leIndustrialBank', { local: true, x: 1453, z: 3225, near: 95, high: 14, outline: P, cut: [[1459.8, 3224.8, 1]],
    shell: function (k) {
      V.body(k, P, H, { fronts: [W, U], par: 0.35, s: 'lebP' });
      var l = front(k, W), x0 = 1.25, x1 = l - 1.25, w = (x1 - x0) / 3, j; base(k, l, [[l / 2, 1.75, 1]]);
      [[0, x0], [x1, l]].forEach(function (s) { k.quad([s[0], G, 0], [s[1], G, 0], [s[1], H, 0], [s[0], H, 0], 'lebP', P0); }); k.wall(x1, 0, x0, 0, G, T, 'lebT', { n: 3, fl: 5, e: 0 }); k.quad([x0, T, 0], [x1, T, 0], [x1, H, 0], [x0, H, 0], 'lebP', P0);
      for (j = 0; j < 3; j++) { var x = x0 + (j + 0.5) * w, r = w / 2 - 0.2; k.quad([x - r, T + 0.45, 0.03], [x + r, T + 0.45, 0.03], [x + r, T + 1.6, 0.03], [x - r, T + 1.6, 0.03], 'vSashK', P0); arch(k, x, T + 1.6, r, 6, 0.03, 'vSashK'); } crown(k, l);
      l = front(k, U); base(k, l, [[3.6, 1.6], [8.6, 1.6], [13.6, 1.6], [18.6, 1.6]]); k.wall(l, 0, 0, 0, G, H, 'lebW', { n: 13, fl: 6 }); crown(k, l);
      k.at(); k.box(1456, 3224.6, 6, 5, H, H + 4.6, 'lebP', P0);
    },
    detail: [function (k) {
      var l = front(k, W); base(k, l, [[l / 2, 1.75, 1]], true); shaft(k, l, 1.25, l - 1.25, 3, true); V.text(k, 'INDUSTRIAL NATIONAL BANK', l / 2, G - 1.0, Math.min(0.32, (l - 1) / V.width('INDUSTRIAL NATIONAL BANK', 1)), 0.05, 'vBrown');
      for (var x = 1.45; x < l - 1.3; x += 0.36) V.slab(k, x, x + 0.14, H + 0.18, H + 1.0, 0, 'leLime', { z0: -0.2, top: false });
      l = front(k, U); base(k, l, [[3.6, 1.6], [8.6, 1.6], [13.6, 1.6], [18.6, 1.6]], true); for (x = 1.45; x < l - 1.3; x += 0.5) V.slab(k, x, x + 0.16, H + 0.18, H + 1.0, 0, 'leLime', { z0: -0.2, top: false });
      var ys = []; for (var i = 0; i < 6; i++) ys.push(G + i * F + 0.35); V.escape(k, l / 2 - 1, 3.4, ys, {});
    }] });
})();
