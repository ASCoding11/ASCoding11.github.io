/*
 * Midtown East, houses on Lexington and Park Avenue after photographs (list `mideast`, credits/mideast.md): the brick and limestone hotel of 1902 at 55th Street with its green cornice. Outlines are the City's.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, PI = Math.PI, P0 = { plain: true }, U = { under: true };
  function shops(id, rows, c, w) { var n = E.ROWS.length; E.shopRow(id, rows, c, w); V.GRAND = V.GRAND.concat(E.ROWS.slice(n)); }
  function box(k, x0, x1, z0, z1, y1) { k.solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y1); }
  S('lxB', { kind: 0, tex: 'brick', wall: '#654c3f', rough: 0.9 }); S('lxL', { kind: 0, tex: 'stone', wall: '#a59c8b', rough: 0.85 }); S('lxR', { jw: 9, jh: 0.55 }, 'lxL'); S('lxG', { kind: 0, tex: 'stucco', wall: '#4d7f69', rough: 0.7 });
  S('lxD', { kind: 0, tex: 'stucco', wall: '#25282b', rough: 0.5 }); S('lxW', { kind: 1, bay: 1, fh: 3, w: 0.94, h: 2.9, sill: 0.05, n: 1, dep: 0.03, px: 2, py: 3, fr: 0.05, tex: 'stucco', wall: '#25282b', mu: '#25282b', bl: 0.35, e: 0, lit: 1.3 });
  S('lxY', { kind: 1, bay: 3.2, fh: 3.4, w: 1.5, h: 1.8, sill: 0.8, n: 1, dep: 0.12, px: 2, py: 1, tex: 'brick', wall: '#654c3f', mu: '#25282b', bl: 0.35 });
  function win(k, x, w, y0, y1, o) { o = o || {}; V.slab(k, x - w / 2 - 0.08, x + w / 2 + 0.08, y0 - 0.05, y1 + 0.08, 0.03 + (o.z || 0), 'lxD', { top: false }); k.wall(x + w / 2, 0.04 + (o.z || 0), x - w / 2, 0.04 + (o.z || 0), y0, y1, 'lxW', { n: 1, fl: 1 }); }

  // ------------------------------------------------------------------ 661 Lexington Avenue
  var A = [1060.6, -829.4, 1085.5, -829.4, 1085.5, -810.3, 1060.6, -810.3], F = [8.9, 12.5, 16.1, 19.6];
  shops('lex661', [['s', 1073, -810.3, 24.9, 11.7, 4.2], ['w', 1060.6, -819.9, 19, 9.5, 4.2]], 'dark');
  L.add('lex661', { x: 1073, z: -820, near: 190, local: true, cut: [[1076.1, -821.1, 2]],
    shell: function (k) {
      k.prism(A, 0, 7.9, 'lxR'); k.prism(A, 7.9, 23.6, 'lxB'); var B = L.grow(L.wound(A), -0.5), T = [1064, -827.5, 1083.5, -827.5, 1083.5, -813.2, 1064, -813.2], H = [1074, -822.5, 1085, -822.5, 1085, -813.4, 1074, -813.4]; k.cap(A, 23.6, 'gravel'); k.prism(B, 23.6, 27.2, 'lxY', { fl: 1 }); k.cap(B, 27.2, 'gravel'); k.parapet(B, 27.2, 0.8, 'lxB'); k.prism(T, 27.2, 30.4, 'lxY', { fl: 1 }); k.cap(T, 30.4, 'gravel'); k.prism(H, 30.4, 36.4, 'lxB'); k.cap(H, 36.4, 'gravel');
      k.cornice(A, 7.7, V.belt(1.25, 0.2), 'lxL'); k.cornice(A, 22.7, V.crown(1.25, 1.15), 'lxG'); box(k, 1060.6, 1085.5, -829.4, -810.3, 28); k.solid(1079.5, -818, 5.5, 4.5, 28, 36.4);
    },
    detail: function (k) {
      [[[1060.6, -829.4], [1060.6, -810.3], [2.6, 7, 10.7, 14.6]], [[1060.6, -810.3], [1085.5, -810.3], [4.4, 8.1, 11.8, 15.5, 19.2, 22.7]]].forEach(function (q, s) {
        var l = V.front(k, q[0], q[1]), B = q[2], i, f, x;
        for (x = 0.5; x < l; x += 0.85) { k.box(x, 0.24, 0.3, 0.14, 8.05, 8.4, 'lxL', P0); V.ring(k, x + 0.42, 8.05, 0.34, 0.1, 0.24, 'lxL', { n: 4, inner: false }); }
        B.forEach(function (c, i) {
          win(k, c, 1.25, 4.9, 7.1); V.slab(k, c - 0.85, c + 0.85, 4.65, 4.85, 0.12, 'lxL', U);
          // third and fourth floors: stone round the windows, toothed into the brick, heavy lintels and iron rails
          V.slab(k, c - 1, c + 1, 8.95, 15.7, 0.02, 'lxL', { top: false }); [9.3, 10.4, 11.5, 12.9, 14, 15.1].forEach(function (y) { V.slab(k, c - 1.3, c + 1.3, y, y + 0.55, 0.025, 'lxL', { top: false }); });
          win(k, c, 1.3, 9.4, 11.5); V.slab(k, c - 1.15, c + 1.15, 11.6, 12.05, 0.14, 'lxL', U); win(k, c, 1.3, 12.6, 15); k.quad([c - 1.2, 15.1, 0.16], [c + 1.2, 15.1, 0.16], [c + 1.5, 15.75, 0.16], [c - 1.5, 15.75, 0.16], 'lxB', P0); V.slab(k, c - 0.18, c + 0.18, 15.05, 15.9, 0.24, 'lxL', U);
          V.slab(k, c - 1.05, c + 1.05, 12.4, 12.5, 0.55, 'lxL', U); V.fence(k, c - 1, 0.5, c + 1, 0.5, 12.5, 0.9, { gap: 0.18 });
          win(k, c, 1.45, 16.6, 18.6); V.slab(k, c - 0.9, c + 0.9, 18.75, 19.2, 0.1, 'lxD', { top: false }); win(k, c, 1.45, 19.5, 21.5); V.ring(k, c, 21.5, 1.6, 0.3, 0.12, 'lxL', { n: 8, inner: false, rise: 0.45 }); var P = [], j; for (j = 0; j <= 8; j++) P.push([c + Math.cos(PI * j / 8) * 0.8, 21.5 + Math.sin(PI * j / 8) * 0.45, 0.06]); k.poly(P, 'lxD', { n: [0, 0, 1] });
        });
        V.slab(k, 0, l, 15.9, 16.25, 0.16, 'lxL', U);
        // brick piers through the two top floors, each with a scroll of stone under the cornice; the one at the corner is the widest
        var X = [[0.7, 1.1]]; for (i = 0; i < B.length - 1; i++) X.push([(B[i] + B[i + 1]) / 2, B[i + 1] - B[i] - 1.75]); X.push(s ? [l - 0.4, 0.8] : [l - 1.5, 2.6]); if (s) X[0] = [1.4, 2.6];
        X.forEach(function (p) { V.slab(k, p[0] - p[1] / 2, p[0] + p[1] / 2, 16.25, 21.4, 0.2, 'lxB'); V.slab(k, p[0] - p[1] / 2 - 0.05, p[0] + p[1] / 2 + 0.05, 21.4, 22.7, 0.3, 'lxL', U); [-1, 1].forEach(function (d) { k.box(p[0] + d * Math.min(0.5, p[1] * 0.3), 0.45, 0.4, 0.4, 21.7, 22.65, 'lxL', P0); }); });
        for (x = 0.3; x < l; x += 0.62) k.box(x, 0.5, 0.22, 0.9, 23.1, 23.3, 'lxG', P0); for (x = 0.6; x < l; x += 1.15) k.box(x, 1, 0.3, 0.14, 23.9, 24.25, 'lxG', P0);
        k.at();
      });
      var l = V.front(k, [1060.6, -810.3], [1085.5, -810.3]), c = 11.7; [-1, 1].forEach(function (d) { V.half(k, c + d * 1.35, 0.26, 0, 4, 'lxL', { whole: true, z: 0.8, n: 5 }); }); V.slab(k, c - 1.8, c + 1.8, 4, 4.6, 1.15, 'lxL', U); V.flag(k, c, 5.4, 0.9, 1.1, 1.8, ['vRed', 'vWhite', 'vRed', 'vWhite', 'vRed']); E.doors(k, c, 1.8, 2.9, 'glassDoor', 0.1); k.at(); E.shopDraw(k, 'lex661', 'lxR'); V.front(k, [1060.6, -829.4], [1060.6, -810.3]); E.doors(k, 9.5, 1.5, 2.8, 'glassDoor', 0.09); V.slab(k, 8.5, 10.5, 2.95, 3.3, 0.35, 'lxL', U); k.at();
    } });
})();
