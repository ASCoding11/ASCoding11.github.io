/*
 * Midtown East, the corner of Beekman Place and 50th Street after photographs (list `mideast`, credits/mideast.md): the red brick consulate with its limestone floor and green mansard, the windows and shutters
 * on the long side of the brick corner house across from it (the house itself is a row in mideast-rows.js), and ivy on the end of the street under the terrace of mideast-river.js.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, PI = Math.PI, P0 = { plain: true }, U = { under: true };
  S('bkB', { kind: 0, tex: 'brick', wall: '#7a5040', rough: 0.9 }); S('bkL', { kind: 0, tex: 'stone', wall: '#c9c1ae', jw: 1.3, jh: 0.6, rough: 0.8 }); S('bkP', { kind: 0, tex: 'stone', wall: '#cfc7b4', rough: 0.8 });
  S('bkG', { kind: 0, tex: 'stucco', wall: '#7fa88b', rough: 0.7 }); S('bkD', { kind: 0, tex: 'stucco', wall: '#24343a', rough: 0.5 }); S('bkS', { kind: 0, tex: 'stucco', wall: '#26292a', rough: 0.6 });
  S('bkF', { kind: 0, tex: 'stucco', wall: '#4f8fc0' });
  S('bkW', { kind: 1, bay: 1, fh: 3, w: 0.94, h: 2.9, sill: 0.05, n: 1, dep: 0.03, px: 2, py: 4, fr: 0.05, tex: 'stucco', wall: '#24343a', mu: '#24343a', bl: 0.3, e: 0, lit: 1.5 });
  // one sash window in a frame standing on the wall, with a stone sill
  function win(k, x, w, y0, y1, s) { V.slab(k, x - w / 2 - 0.07, x + w / 2 + 0.07, y0 - 0.05, y1 + 0.07, 0.03, 'bkD', { top: false }); k.wall(x + w / 2, 0.04, x - w / 2, 0.04, y0, y1, 'bkW', { n: 1, fl: 1 }); V.slab(k, x - w / 2 - 0.15, x + w / 2 + 0.15, y0 - 0.17, y0 - 0.05, 0.14, s || 'bkP', U); }
  // a tall window with a round head, a ring of brick over it and an iron rail
  function arch(k, x, w, y0, y1) {
    var r = w / 2, P = [], i; win(k, x, w, y0, y1); for (i = 0; i <= 8; i++) P.push([x + Math.cos(PI * i / 8) * (r + 0.05), y1 + Math.sin(PI * i / 8) * (r + 0.05), 0.045]); k.poly(P, 'bkD', { n: [0, 0, 1] });
    for (i = 0, P = []; i <= 8; i++) P.push([x + Math.cos(PI * i / 8) * (r - 0.07), y1 + 0.07 + Math.sin(PI * i / 8) * (r - 0.1), 0.055]); k.poly(P, 'glassDoor', { n: [0, 0, 1] }); V.ring(k, x, y1, w + 0.14, 0.22, 0.05, 'bkB', { n: 8, inner: false }); V.fence(k, x - r - 0.05, 0.16, x + r + 0.05, 0.16, y0, 0.95, { gap: 0.16 });
  }
  function shut(k, x, w, y0, y1) { win(k, x, w, y0, y1); [-1, 1].forEach(function (d) { var c = x + d * (w / 2 + 0.34); V.slab(k, c - 0.25, c + 0.25, y0, y1, 0.08, 'bkS', { top: false }); }); V.slab(k, x - w / 2 - 0.2, x + w / 2 + 0.2, y1 + 0.08, y1 + 0.32, 0.08, 'bkP', { top: false }); }

  // ------------------------------------------------------------------ 17 Beekman Place (Harold Sterner, 1930)
  var A = [1789.1, -395.6, 1809.7, -395.6, 1809.7, -389.6, 1789.1, -389.6], N = [[1809.7, -395.6], [1789.1, -395.6]], W = [[1789.1, -395.6], [1789.1, -389.6]], O = [[1809.7, -389.6], [1809.7, -395.6]];
  L.add('beekman17', { x: 1799.4, z: -392.6, near: 170, local: true, cut: [[1805.7, -392.4, 2]],
    shell: function (k) {
      k.prism(A, 0, 3.8, 'bkL'); k.prism(A, 3.8, 14.5, 'bkB'); k.cornice(A, 14.6, [[-0.05, 0], [-0.35, 0.9], [-1.4, 3]], 'bkG'); k.cap([1790.5, -394.2, 1808.3, -394.2, 1808.3, -391, 1790.5, -391], 17.6, 'gravel'); k.solid(1799.4, -392.6, 10.3, 3, 0, 17.6);
      [N, W, O].forEach(function (q) { var l = V.front(k, q[0], q[1]); V.run(k, 0, l, 3.7, V.belt(0.3, 0.14), 'bkP'); V.slab(k, 0, l, 10.4, 10.95, 0.06, 'bkP', { top: false }); V.run(k, 0, l, 10.95, V.belt(0.35, 0.3), 'bkP'); V.run(k, 0, l, 14.15, V.belt(0.45, 0.38), 'bkP'); k.at(); });
    },
    detail: function (k) {
      var l = V.front(k, N[0], N[1]), c;
      // 50th Street: five bays, the three on the right between flat pilasters, the two on the left behind an iron porch
      [1.7, 4.9].forEach(function (x) { win(k, x, 1.1, 1.1, 2.9); win(k, x, 1.1, 4.1, 6.9); }); [9.25, 13, 16.7].forEach(function (x) { arch(k, x, 1.2, 4.1, 6.4); }); [13, 16.7].forEach(function (x) { win(k, x, 1.1, 1.1, 2.9); });
      [1.7, 4.9, 9.25, 13, 16.7, 19.3].forEach(function (x, i) { if (i < 5) { win(k, x, 1.05, 8.1, 9.8); win(k, x, 1.05, 11.9, 13.5); } });
      [7.4, 11.1, 14.85, 18.5].forEach(function (x) { V.slab(k, x - 0.42, x + 0.42, 4, 10, 0.12, 'bkB'); V.slab(k, x - 0.52, x + 0.52, 4, 4.3, 0.18, 'bkP'); V.slab(k, x - 0.5, x + 0.5, 9.95, 10.4, 0.2, 'bkP', U); [-1, 1].forEach(function (d) { k.box(x + d * 0.42, 0.16, 0.3, 0.2, 9.75, 10.15, 'bkP', P0); }); disc(k, x, 12.7, 0.42, 0.06); });
      [7.4, 11.1, 14.85].forEach(function (x) { disc(k, x, 2.35, 0.2, 0.05, 'vIron'); });
      c = 9.25; V.slab(k, c - 1.35, c + 1.35, 3, 3.6, 0.5, 'bkP', U); [-1, 1].forEach(function (d) { V.half(k, c + d * 1, 0.17, 0, 3, 'bkP', { whole: true, z: 0.28, n: 5, cor: true }); }); E.doors(k, c, 1.15, 2.7, 'bkD', 0.07); k.quad([c - 0.4, 2.2, 0.09], [c + 0.4, 2.2, 0.09], [c + 0.4, 2.6, 0.09], [c - 0.4, 2.6, 0.09], 'glassDoor'); V.slab(k, c - 1.3, c + 1.3, 0, 0.16, 0.9, 'bkP'); disc(k, c, 4, 0.3, 0.3);
      V.slab(k, 0.1, 6.6, 3.62, 3.8, 1.15, 'bkP', U); V.fence(k, 0.15, 1.05, 6.55, 1.05, 3.8, 0.95, { gap: 0.2 }); V.slab(k, 0, 6.7, 7.3, 7.42, 1.2, 'vIron', U); [0.2, 3.3, 6.5].forEach(function (x) { k.column(x, 1.05, 0.05, 3.8, 7.3, 'vIron', { order: 0, n: 5 }); });
      V.flag(k, 11.1, 7.6, 0.5, 1.5, 2.2, ['vRed', 'vWhite', 'bkF']);
      [1.7, 5, 9.25, 13, 16.7].forEach(function (x) { dorm(k, x); });
      // the planted strip behind its fence, open at the door
      [[0.1, 7.6], [10.9, l + 1.4]].forEach(function (q) { V.fence(k, q[0], 1.75, q[1], 1.75, 0.15, 1.35, { gap: 0.16, post: 14 }); for (var x = q[0] + 0.7, i = 0; x < q[1] - 0.6; x += 1.15, i++) k.shrub(x, 1.05, 0.15, 0.42, 0.7 + (i % 3) * 0.2); k.poly([[q[0], 0.2, 1.7], [q[1], 0.2, 1.7], [q[1], 0.2, 0.05], [q[0], 0.2, 0.05]], 'soil', { n: [0, 1, 0] }); }); k.at();
      l = V.front(k, W[0], W[1]); [1.6, 4.4].forEach(function (x) { arch(k, x, 1.1, 4.1, 6.4); win(k, x, 1.05, 8.1, 9.8); win(k, x, 1.05, 11.9, 13.5); }); win(k, 1.6, 1.1, 1.1, 2.9); E.doors(k, 4.4, 1.05, 2.4, 'bkD', 0.07); dorm(k, 3); V.fence(k, -1.4, 1.4, 3.4, 1.4, 0.15, 1.35, { gap: 0.16, post: 14 }); k.at();
      l = V.front(k, O[0], O[1]); [1.6, 4.4].forEach(function (x) { win(k, x, 1.1, 4.1, 6.7); win(k, x, 1.05, 8.1, 9.8); win(k, x, 1.05, 11.9, 13.5); }); dorm(k, 3); k.at();
    } });
  function disc(k, x, y, r, z, s) { var P = [], i; for (i = 0; i < 12; i++) P.push([x + Math.cos(PI * i / 6) * r, y + Math.sin(PI * i / 6) * r * (s ? 1 : 1.25), z]); k.poly(P, s || 'bkP', { n: [0, 0, 1] }); }
  function dorm(k, x) {
    var z = -0.2, i, w = 0.62, a, b; k.box(x, z - 0.6, 1.24, 1.2, 14.7, 16.2, 'bkG', { plain: true }); k.wall(x + 0.45, z + 0.03, x - 0.45, z + 0.03, 14.85, 16.15, 'bkW', { n: 1, fl: 1 });
    for (i = 0; i < 6; i++) { a = PI * i / 6; b = PI * (i + 1) / 6; k.quad([x + Math.cos(a) * w * 1.15, 16.15 + Math.sin(a) * 0.42, z + 0.12], [x + Math.cos(a) * w * 1.15, 16.15 + Math.sin(a) * 0.42, z - 1.3], [x + Math.cos(b) * w * 1.15, 16.15 + Math.sin(b) * 0.42, z - 1.3], [x + Math.cos(b) * w * 1.15, 16.15 + Math.sin(b) * 0.42, z + 0.12], 'bkG', P0); }
    var Q = []; for (i = 0; i <= 6; i++) Q.push([x + Math.cos(PI * i / 6) * w * 1.15, 16.15 + Math.sin(PI * i / 6) * 0.42, z + 0.1]); k.poly(Q, 'bkG', { n: [0, 0, 1] });
  }

  // ------------------------------------------------------------------ 21 Beekman Place: its long side on 50th Street, stone below, five windows with black shutters on each floor, an iron porch round the corner
  L.add('beekman21side', { x: 1796, z: -414, near: 150, local: true, cut: [], shell: function () {}, detail: function (k) {
    var l = V.front(k, [1789.1, -413.85], [1803.3, -413.85]), f, x; k.wall(l, 0.03, 0, 0.03, 0, 3.3, 'bkL', {}); V.run(k, 0, l, 3.2, V.belt(0.25, 0.12), 'bkP'); V.run(k, 0, l, 13.75, V.belt(0.3, 0.12), 'bkP'); V.run(k, 0, l, 16.9, V.belt(0.6, 0.4), 'bkP');
    for (f = 0; f < 4; f++) for (x = 1.7; x < l - 1; x += 3.6) shut(k, x, 1.05, [4, 7.6, 10.9, 14.4][f], [6.3, 9.4, 12.6, 16][f]);
    [1.7, 8.9, 12.5].forEach(function (x) { win(k, x, 1, 1.1, 2.7); }); E.doors(k, 5.3, 1.1, 2.4, 'bkD', 0.08);
    V.slab(k, 0, 3.6, 3.42, 3.55, 1.1, 'vIron', U); V.fence(k, 0.05, 1.05, 3.55, 1.05, 3.55, 0.9, { gap: 0.18 }); V.slab(k, 0, 3.7, 6.75, 6.87, 1.2, 'vIron', U); [0.1, 1.8, 3.5].forEach(function (x) { k.column(x, 1.02, 0.05, 3.55, 6.75, 'vIron', { order: 0, n: 5 }); }); k.at();
  } });
  // ------------------------------------------------------------------ the end of 50th Street: ivy hanging down the wall of the terrace
  L.add('beekmanIvy', { x: 1817, z: -404, near: 140, local: true, cut: [], shell: function () {}, detail: function (k) {
    var r = RP.M.rng(5017), l = V.front(k, [1817.5, -420], [1817.5, -396]), i, x, y, a, w, h, n; if (typeof r !== 'function') return;
    for (i = 0; i < 2400; i++) { x = r() * l; n = 0.35 + 0.65 * Math.abs(Math.sin(x * 0.55 + 1) * Math.cos(x * 0.21)); y = 7.7 - r() * 7.4 * n; w = 0.09 + r() * 0.13; h = w * 1.1; a = r() * 6.28; var c = Math.cos(a) * w, s = Math.sin(a) * h, z = 0.05 + r() * 0.16; k.quad([x - c, y - s, z], [x + s, y - c, z + 0.06], [x + c, y + s, z], [x - s, y + c, z + 0.03], ['vIvy', 'vIvy1', 'vIvy1', 'vIvy2'][i % 4], P0); }
    k.at();
  } });
})();
