/*
 * A correction to a list made by a tool, before the houses are made from it (js/list.js: between midwest-cakes and midwest8). westcakes.py looks for streets only up to x = 150, so where a cross street
 * runs in from Sixth Avenue five corner lofts on Seventh didn't know that they stand on it: a bare wall to the ground on 35th, 36th, 37th, 38th and 48th. Here that side is a street side too, and the
 * lowest part goes as high as all its street fronts stand straight up, as the tool does it.
 * It does nothing any more once the tool knows these sides.
 */
(function () {
  'use strict';
  var N = [0, -1], S = [0, 1], SIDE = { '463 7 Av': S, '469 7 Av': N, '491 7 Av': N, '501 7 Av': S, '729 7 Av': N };
  // the sides of an outline: which way each looks, how long it is, how far out it lies
  function sides(P) {
    var n = P.length / 2, A = 0, l = [], i, j; for (i = 0; i < n; i++) { j = (i + 1) % n; A += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; } A = A < 0 ? -1 : 1;
    for (i = 0; i < n; i++) { j = (i + 1) % n; var x = P[j * 2] - P[i * 2], z = P[j * 2 + 1] - P[i * 2 + 1], m = Math.hypot(x, z) || 1, d = [A * z / m, -A * x / m]; l.push({ i: i, l: m, d: d, o: (P[i * 2] + P[j * 2]) / 2 * d[0] + (P[i * 2 + 1] + P[j * 2 + 1]) / 2 * d[1] }); } return l;
  }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1]; }
  (RP.Villages.CAKES || []).forEach(function (c) {
    var add = SIDE[c[0]]; if (!add) return; var all = sides(c[3]), D = c[8].map(function (i) { return all[i].d; }); if (D.some(function (d) { return dot(d, add) > 0.94; })) return; D.push(add);
    var y = 0, lv = (c[10] || []).map(function (q) { var r = [y, q[0], q[1]]; y = q[0]; return r; }); lv.push([y, c[4], c[3]]);
    var facing = function (P, m) { return sides(P).filter(function (s) { return s.l > m && D.some(function (d) { return dot(s.d, d) > 0.94; }); }); }, out = function (P, d) { return Math.max.apply(null, sides(P).map(function (s) { return dot(s.d, d) > 0.94 && s.l > 4 ? s.o : -1e9; })); };
    var k = 0; while (k + 1 < lv.length && D.every(function (d) { return Math.abs(out(lv[k + 1][2], d) - out(lv[0][2], d)) < 0.9; })) k++;   // as high as all its street fronts go straight up
    var B = lv[k][2], F = facing(B, 4), top = lv[k][1], front = function (P, i) { var s = sides(P)[i]; return D.some(function (d) { return dot(s.d, d) > 0.94 && Math.abs(s.o - out(B, d)) < 1.2; }); };
    c[9] = lv.slice(k + 1).concat(c[9]).map(function (t) { return [t[0], t[1], t[2], facing(t[2], 2.5).map(function (s) { return s.i; })]; });
    c[10] = (c[10] || []).slice(0, k).map(function (q) { return [q[0], q[1], q[2].filter(function (i) { return !front(q[1], i); })]; });
    c[3] = B; c[4] = top; c[8] = F.filter(function (s) { return front(B, s.i); }).map(function (s) { return s.i; });
  });
})();
