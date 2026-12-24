/*
 * The corner of Vesey and Church Street, measured in an open street photo of 25 October 2025 (Panoramax, tools/photos/pairs.json number 20; solve.py):
 *   90 Church Street (1935), the post office: a block of 41 m, windows in pairs every 8.99 m, four storeys of 6.1 m over a nearly blank ground floor, a frieze of round
 *   medallions between small windows; over it two towers of 77 m where every other pair of windows runs up in one dark strip.
 *   The lot where the second tower is still to come: a painted wall 3.5 m high along the west, one tall painted box at the corner, ducts and dark boxes behind, a small plaza with
 *   blue parasols and painted tubs before it. All paintings are our own (V.mural: downtownplaces.js). What the photo doesn't show (the sides on Church and Barclay Street) follows the south side.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, D = L.D, PI = Math.PI, PU = { plain: true, under: true };
  S('c9P', { kind: 0, tex: 'stone', wall: '#a39c91', jw: 1.5, jh: 0.76, rough: 0.85 }); S('c9R', { kind: 0, tex: 'stucco', wall: '#82796b', jw: 0, jh: 0 }); S('c9I', { kind: 0, tex: 'stucco', wall: '#8d958f', jw: 0, jh: 0 });
  S('c9W', { kind: 1, tex: 'stone', wall: '#a39c91', bay: 3.5, fh: 6.1, w: 1.85, h: 2.9, sill: 1.6, n: 1, dep: 0.45, px: 2, py: 2, mu: '#5d645f', fr: 0.07, bl: 0.35, e: 0, jw: 1.5, jh: 0.76, rough: 0.85 });
  S('c9L', { fh: 9.05, w: 2.1, h: 3.1, sill: 4.1 }, 'c9W'); S('c9F', { bay: 3, fh: 7.85, w: 1.1, h: 2.2, sill: 1.35 }, 'c9W'); S('c9D', { fh: 9.05, w: 2.6, h: 7.6, sill: 0.1, py: 4, mu: '#4b4437', bl: 0, lit: 2 }, 'c9W');
  S('c9S', { bay: 3.6, fh: 3.94, w: 1.45, h: 2, sill: 0.95 }, 'c9W'); S('c9V', { bay: 2.55, fh: 3.94, w: 1.35, h: 2, sill: 0.95, span: 1, sp: '#5b5a54', dep: 0.35 }, 'c9W');
  var B = 41.3, T = 77;
  function wall(k, x0, x1, y0, y1, s, o) { if (x1 - x0 > 0.05) k.wall(x1, 0, x0, 0, y0, y1, s, Object.assign({ t: 0.6 }, o)); }
  function each(P, fn) { P = L.wound(P); for (var i = 0, n = P.length; i < n; i += 2) { var j = (i + 2) % n; fn([P[j], P[j + 1]], [P[i], P[i + 1]], Math.hypot(P[j] - P[i], P[j + 1] - P[i + 1])); } }
  function pairs(l) { var n = Math.max(1, Math.round((l - 24) / 8.99) + 1), m = (l - (n - 1) * 8.99) / 2, r = []; while (n--) r.push(m + n * 8.99); return r.reverse(); }
  L.town('church90', { local: true, near: 190, high: 90, shell: function (k) {
    var d = D.church90.l, P = d[0][2], U = d[1][2]; k.hull(P, 0, B); k.flood = ['#ffe9c8', 0.35, 0.25, 0, 40];
    each(P, function (a, b, l) {
      V.front(k, a, b); var C = pairs(l), x = 0, church = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]) && a[0] > D.church90.c[0];
      [[C[0] - 7.3, 1, 3.5]].concat(C.map(function (c) { return [c, 2, 7]; }), [[C[C.length - 1] + 7.3, 1, 3.5]]).forEach(function (q) {
        var x0 = q[0] - q[2] / 2, x1 = q[0] + q[2] / 2; wall(k, x, x0, 0, 33.45, 'c9P'); wall(k, x0, x1, 0, 9.05, q[1] === 2 ? church ? 'c9D' : 'c9L' : 'c9P', { n: q[1], fl: 1 }); wall(k, x0, x1, 9.05, 33.45, 'c9W', { n: q[1], fl: 4 }); x = x1;
      }); wall(k, x, l, 0, 33.45, 'c9P');
      wall(k, 0, C[0] - 4.5, 33.45, B, 'c9P'); wall(k, C[0] - 4.5, C[C.length - 1] + 4.5, 33.45, B, 'c9F', { n: C.length * 3, fl: 1 }); wall(k, C[C.length - 1] + 4.5, l, 33.45, B, 'c9P');
      C.slice(1).forEach(function (c, i) { var m = (c + C[i]) / 2; V.slab(k, m - 0.8, m + 0.8, 10.2, 32.6, 0.28, 'c9P'); });
    }); k.at();
    k.cornice(P, 9.7, [[0, 0], [0.22, 0.1], [0.22, 0.45], [0, 0.55]], 'c9P'); k.cornice(P, 33.4, [[0, 0], [0.45, 0.25], [0.5, 0.7], [0, 0.8]], 'c9P'); k.cornice(P, 38, [[0, 0], [0.3, 0.2], [0.3, 0.5], [0, 0.6]], 'c9P'); k.cap(P, B - 0.8, 'gravel'); k.parapet(P, B - 0.8, 0.9, 'c9P', 0.5); k.flood = null;
    each(U, function (a, b, l) {
      V.front(k, a, b); if (l < 8) wall(k, 0, l, B - 0.8, T, 'c9P'); else {
        var n = Math.max(1, Math.round((l - 3.6) / 8.72)), p = (l - 3.6) / n, i; for (i = 0; i <= n; i++) { wall(k, i * p, i * p + 3.6, 42.75, 74.27, 'c9S', { n: 1, fl: 8 }); if (i < n) wall(k, i * p + 3.6, (i + 1) * p, 42.75, 74.27, 'c9V', { n: 2, fl: 8 }); }
        wall(k, 0, l, B - 0.8, 42.75, 'c9P'); wall(k, 0, l, 74.27, T, 'c9P'); if (l > 25) [0, l - 1.9].forEach(function (x) { k.box(x + 0.95, -0.95, 1.9, 1.9, T, T + 2.4, 'c9P', PU); });
      }
    }); k.at(); k.cap(U, T - 0.9, 'gravel'); k.cornice(U, 74.4, [[0, 0], [0.18, 0.1], [0.18, 0.4], [0, 0.5]], 'c9P'); k.parapet(U, T - 0.9, 0.95, 'c9P', 0.45);
    d.slice(2).forEach(function (l) { if (l[1] < 84) return; k.prism(l[2], T - 1, l[1], 'c9P', { plain: true }); k.cap(l[2], l[1], 'gravel'); });
  }, detail: function (k) {
    each(D.church90.l[0][2], function (a, b, l) { V.front(k, a, b); pairs(l).forEach(function (c) {
      [-1.5, 1.5].forEach(function (u) { k.disc(c + u, 35.95, 0.05, 0.86, 'c9R', 12); k.disc(c + u, 35.95, 0.09, 0.66, 'c9P', 12); k.disc(c + u * 0.8, 39.6, 0.05, 0.55, 'c9R', 8); });
      [-1.75, 1.75].forEach(function (u) { var y = 10.65, q; k.box(c + u, 0.12, 2, 0.12, y, y + 0.1, 'c9I', PU); k.box(c + u, 0.12, 2, 0.12, y + 0.95, y + 1.05, 'c9I', PU); [-0.95, 0, 0.95].forEach(function (x) { k.box(c + u + x, 0.12, 0.08, 0.1, y, y + 1, 'c9I', PU); }); for (q = -1; q < 2; q += 2) k.quad([c + u - 0.9, y + (q < 0 ? 0.92 : 0.08), 0.14], [c + u - 0.9, y + (q < 0 ? 0.84 : 0), 0.14], [c + u + 0.9, y + (q < 0 ? 0.08 : 0.92), 0.14], [c + u + 0.9, y + (q < 0 ? 0.16 : 1), 0.14], 'c9I'); });
    }); }); k.at();
  } });

  // ------------------------------------------------------------------ the lot of the tower to come
  var LOT = [521.5, 5470, 612, 5463.5, 622, 5512, 536, 5518.5], RUN = { w: [[43.6, 3.5], [7, 8.7]], s: [[11.5, 8.7], [16, 3.4], [16.4, 9], [14, 3.4], [15, 6.6], [13.4, 4.6]], e: [[13, 4.6], [21, 3.4], [15.6, 6]], n: [[13, 6], [22, 3.4], [16, 5], [26, 3.4], [13.8, 3.5]] };
  function runs(fn) { each(LOT, function (a, b, l) { var mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, k = mz > 5512 ? 's' : mz < 5468 ? 'n' : mx < 540 ? 'w' : 'e', x = 0; RUN[k].forEach(function (q, i) { var w = i === RUN[k].length - 1 ? l - x : q[0]; fn(a, b, x, w, q[1], i, k); x += w; }); }); }
  S('shG', { kind: 6, jw: 0, jh: 0, tex: 'stucco', wall: '#8d9396', rough: 0.55, grit: 0.35 }); S('shK', { wall: '#2b2e30' }, 'shG'); S('shD', { kind: 0, tex: 'stucco', wall: '#a9afb1', rough: 0.4, metal: 0.3, jw: 0, jh: 0 }); S('shB', { kind: 0, tex: 'stucco', wall: '#7fb7d8', rough: 0.8, jw: 0, jh: 0 });
  S('shE', { kind: 0, tex: 'stucco', wall: '#4a3b2c' }); S('shL', { kind: 0, tex: 'tar', wall: '#41583a', rough: 0.95 });
  var TUBS = [[527, 5519.5, 0.2], [522.5, 5514, 1.25], [519, 5507, 1.25], [533, 5523.5, -0.1], [512, 5497, 1.25]];
  L.add('wtc2low', { x: 566, z: 5482, near: 170, local: true, cut: [[566, 5481.9, 1.5]], shell: function (k) {
    k.prism(L.grow(LOT, -9), 0, 5.2, 'shG', { plain: true }); k.cap(L.grow(LOT, -9), 5.2, 'gravel'); k.hull(LOT, 0, 7);
    runs(function (a, b, x, w, h, i, s) { V.front(k, a, b); var low = h < 4; k.box(x + w / 2, low ? -0.15 : -3, w, low ? 0.3 : 6, 0, h, low ? 'muS6' : 'muR' + (i * 3 + 1) % 8, { plain: true }); });
    k.at(); var w = null; each(LOT, function (a, b) { if ((a[0] + b[0]) / 2 < 540 && Math.abs(a[1] - b[1]) > 30) w = [a, b]; }); V.front(k, w[0], w[1]);
    k.box(38, -6, 8, 8, 0, 8, 'shG', { plain: true }); k.box(38, -6, 8.1, 8.1, 6.3, 8.1, 'shK', { plain: true }); k.box(9, -5, 9, 6, 0, 4.6, 'shK', { plain: true }); k.box(28, -7, 9, 7, 0, 5.6, 'shG', { plain: true });
    [[18, 1], [23.5, -1], [31, 1]].forEach(function (q) { k.tube([[q[0], 2, -3], [q[0], 5, -3], [q[0] + 0.5 * q[1], 6.1, -3], [q[0] + 2 * q[1], 6.4, -3], [q[0] + 4 * q[1], 5.2, -3.6]], 0.85, 8, 'shD'); }); k.at();
  }, detail: function (k) {
    var r = RP.M.rng(31); runs(function (a, b, x, w, h) { V.front(k, a, b); V.mural(k, x + 0.1, x + w - 0.1, 0.12, h - (h < 4 ? 0.55 : 0.1), 0.05, h < 4 ? 'muS' : 'muR', r); if (h < 4) k.box(x + w / 2, 0.03, w, 0.1, h - 0.04, h + 0.06, 'dRail', PU); });
    // the plaza before it
    k.at(); [[519, 5485], [517, 5492], [521, 5500], [512, 5489]].forEach(function (p, i) { k.at(p[0], p[1], i * 0.7); k.lathe(0, 0, [[0.32, 0], [0.32, 0.08], [0.03, 0.1], [0.03, 2.5]], 6, 'shD'); k.lathe(0, 0, [[0.05, 2.22], [1.55, 2.25], [0.05, 2.75]], 4, 'shB'); k.lathe(0, 0, [[0.04, 0.1], [0.04, 0.7], [0.5, 0.72], [0.5, 0.76], [0, 0.77]], 10, 'shD'); });
    TUBS.forEach(function (p, i) { k.at(p[0], p[1], p[2]); k.box(0, 0, 3, 1, 0, 0.85, 'muS' + [4, 2, 3, 1, 0][i % 5], { plain: true, top: 'shE' }); [-1, 0, 1].forEach(function (x) { k.lathe(x + (r() - 0.5) * 0.3, 0, [[0.1, 0.8], [0.45 + r() * 0.15, 1.05], [0.3, 1.35], [0.04, 1.5]], 6, 'shL'); }); k.solid2(0, 0, 1.5, 0.5, 0, 1); });
  } });
})();
