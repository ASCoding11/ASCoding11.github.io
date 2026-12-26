/*
 * The Hudson River's bicycle path where the map breaks off: before the piers and the ferry (RP.Greenway). The parks' files (tools/parks/bake.py) cut the path
 * wherever a street's line crosses it; in life its asphalt, the white lines along it and the yellow dashes run straight on over every driveway.
 * Laid as ground of our own on the parks' (RP.Parks: ground). Before each crossing it says YIELD TO PEDS, the nearest word first, on the lane that comes to it.
 *
 *   GAPS   [park, how wide, x, z, x, z ...] the middle of each missing piece from north to south. Between its two ends where the park's file leaves off; the bends
 *          at 14th and 11th Street read off New Jersey's public air photograph of 2023
 */
(function () {
  'use strict';
  var K = RP.Parks, W = RP.Greenway = { GAPS: [
    ['hud0', 5.2, -1416.34, -1141, -1416.21, -1132], ['hud3', 5.2, -1408.38, 415.5, -1407.6, 421, -1406.2, 428, -1405.48, 433], ['hud3', 5.2, -1405.16, 473.5, -1405.06, 488.5], ['hud3', 5.2, -1405.05, 589, -1404.9, 641],
    ['hud4', 5.2, -1404.74, 707, -1404.77, 717], ['hud6', 5.4, -1305.4, 1660.5, -1300.5, 1670.5, -1295, 1681, -1289.34, 1691], ['hud7', 5.4, -996.7, 2202.6, -991, 2224, -987.6, 2239, -985.89, 2250.5], ['hud7', 5.4, -978.6, 2276.5, -976.6, 2285, -972.5, 2290.8, -964.5, 2294, -958.8, 2299.5, -955.4, 2308, -953.4, 2318]] };
  // where the words go: the path's middle 9 m and 1 m before each end, first the one that rides downtown to it
  var ENDS = [[-1415.9, -1150, -1416.36, -1142, -1416.28, -1123, -1416.22, -1131], [-1408.42, 406.5, -1408.37, 414.5, -1405.14, 442, -1405.3, 434], [-1405.15, 464.5, -1405.16, 472.5, -1405.05, 497.5, -1405.06, 489.5], [-1405.01, 580, -1405.05, 588, -1404.88, 650, -1404.9, 642],
    [-1404.76, 698, -1404.74, 706, -1404.71, 726, -1404.75, 718], [-1308.45, 1651.5, -1305.36, 1659.5, -1283.59, 1700, -1288.7, 1692], [-999.79, 2193.6, -996.83, 2201.6, -983.65, 2259.5, -985.85, 2251.5], [-981.13, 2267.5, -978.62, 2275.5, -950.01, 2327, -953.24, 2319]];
  // the letters, strokes in a box one wide and one high
  var ABC = { Y: [[0, 1, .5, .5], [1, 1, .5, .5], [.5, .55, .5, 0]], I: [[.5, 0, .5, 1]], E: [[.1, 0, .1, 1], [.1, .94, .9, .94], [.1, .5, .75, .5], [.1, .06, .9, .06]], L: [[.1, 0, .1, 1], [.1, .06, .9, .06]], D: [[.1, 0, .1, 1], [.1, .94, .6, .94], [.1, .06, .6, .06], [.6, .94, .9, .7], [.9, .72, .9, .28], [.9, .3, .6, .06]],
    T: [[.5, 0, .5, 1], [0, .94, 1, .94]], O: [[.1, .1, .1, .9], [.9, .1, .9, .9], [.1, .94, .9, .94], [.1, .06, .9, .06]], P: [[.1, 0, .1, 1], [.1, .94, .85, .94], [.9, .94, .9, .5], [.1, .5, .85, .5]], S: [[.9, .94, .1, .94], [.1, .94, .1, .5], [.1, .5, .9, .5], [.9, .5, .9, .06], [.9, .06, .1, .06]] };
  function stroke(q, w, h, u, v) { var ax = q[0] * w + u, ay = q[1] * h + v, bx = q[2] * w + u, by = q[3] * h + v, l = Math.hypot(bx - ax, by - ay), t = 0.045 + 0.03 * Math.abs(bx - ax) / l, nx = -(by - ay) / l * t, ny = (bx - ax) / l * t; return [[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]]; }
  function words(put) { ['YIELD', 'TO', 'PEDS'].forEach(function (s, i) { var n = s.length, w = 0.26, d = 0.35; for (var k = 0; k < n; k++) ABC[s[k]].forEach(function (q) { put(stroke(q, w, 1.25, (k - (n - 1) / 2) * d - w / 2, i * 1.75)); }); }); }   // ([to the right, ahead] of who rides)
  W.GAPS.forEach(function (G, gi) {
    var P = [], S = [0], i, j, own = K.own[G[0]] = K.own[G[0]] || {}, out = own.ground = (own.ground || []).slice(), h = G[1] / 2; for (i = 2; i < G.length; i += 2) P.push([G[i], G[i + 1]]);
    for (i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); var L = S[S.length - 1];
    function nrm(i) { var a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }   // (to the right of who rides downtown)
    function at(s, o) { for (var i = 0; i < P.length - 2 && S[i + 1] < s; i++); var t = (s - S[i]) / (S[i + 1] - S[i]), a = nrm(i), b = nrm(i + 1), c = Math.max(0, Math.min(1, t)); return [P[i][0] + (P[i + 1][0] - P[i][0]) * t + (a[0] + (b[0] - a[0]) * c) * o, P[i][1] + (P[i + 1][1] - P[i][1]) * t + (a[1] + (b[1] - a[1]) * c) * o]; }
    function band(m, y, o, w, s0, s1) { var n = Math.max(1, Math.ceil((s1 - s0) / 2)); if (P.length === 2) n = 1; for (var i = 0; i < n; i++) { var a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n; out.push([m, y, [].concat(at(a, o - w), at(b, o - w), at(b, o + w), at(a, o + w)), true]); } }
    band('bike', 0.03, 0, h, 0, L); [-1, 1].forEach(function (s) { band('line', 0.036, s * 2.1, 0.065, 0, L); }); for (i = 2; i < L - 3; i += 8.5) band('yline', 0.036, 0, 0.09, i, i + 2.8);
    [0, 4].forEach(function (e) { var q = ENDS[gi].slice(e, e + 4), l = Math.hypot(q[2] - q[0], q[3] - q[1]), ux = (q[2] - q[0]) / l, uz = (q[3] - q[1]) / l; words(function (Q) { out.push(['line', 0.042, [].concat.apply([], Q.map(function (v) { var r = v[0] + 1.0; return [q[0] + ux * v[1] - uz * r, q[1] + uz * v[1] + ux * r]; })), true]); }); });
    // the map has nothing here, so benches, lamps, trees and the curbs of the beds beside it lie across: away with what is on the path itself
    function off(x, z) { var b = 1e9; for (var i = 0; i + 1 < P.length; i++) { var dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], t = ((x - P[i][0]) * dx + (z - P[i][1]) * dz) / (dx * dx + dz * dz); if (t < -0.02 || t > 1.02) continue; b = Math.min(b, Math.hypot(P[i][0] + dx * t - x, P[i][1] + dz * t - z)); } return b; }
    var had = own.noTree, prep = own.prep; own.noTree = function (x, z) { return off(x, z) < h + 0.5 || !!(had && had(x, z)); };
    own.prep = function (J) {
      if (prep) prep.apply(this, arguments); var b = J.b, X = function (v) { return b[0] + v / 100; }, Z = function (v) { return b[1] + v / 100; };
      J.e = J.e.filter(function (e) { return off(X(e[0]), Z(e[1])) > h + 0.5; });
      ['lamp', 'drink', 'bin', 'sign'].forEach(function (k) { var a = J.p[k], o = []; if (!a) return; for (var i = 0; i < a.length; i += 3) if (off(X(a[i]), Z(a[i + 1])) > h + 0.2) o.push(a[i], a[i + 1], a[i + 2]); J.p[k] = o; });
      var out = []; J.l.forEach(function (l) {
        var q = l[4], run = [], cut = false, R = []; for (var i = 0; i + 3 < q.length; i += 2) { var dx = q[i + 2] - q[i], dz = q[i + 3] - q[i + 1], n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 25)); if (!run.length) run.push(q[i], q[i + 1]);
          for (var j = 1; j <= n; j++) { var x = q[i] + dx * j / n, z = q[i + 1] + dz * j / n, inn = off(X(x - dx / n / 2), Z(z - dz / n / 2)) < h - 0.15; if (inn) { cut = true; if (run.length > 2) R.push(run); run = [x, z]; } else if (j === n) run.push(x, z); else if (off(X(x + dx / n / 2), Z(z + dz / n / 2)) < h - 0.15) run.push(x, z); } }
        if (!cut) { out.push(l); return; } if (run.length > 2) R.push(run); if (l[3] && R.length > 1 && R[0][0] === q[0] && R[0][1] === q[1]) R[0] = R.pop().concat(R[0].slice(2)); R.forEach(function (r) { var k = l.slice(); k[3] = 0; k[4] = r; out.push(k); }); }); J.l = out;
    };
  });
  // two short links of the map's cycle routes lie as asphalt right across the highway, at Clarkson and at 26th Street, and one at Gansevoort: in life the crossing there is the way over
  var STRAY = { hud11: [-352, 3743, -326, 3771], hud6: [-1336, 1506, -1296, 1534], hud9: [-811, 2799, -777, 2818] };
  Object.keys(STRAY).forEach(function (id) {
    var own = K.own[id] = K.own[id] || {}, prep = own.prep, B = STRAY[id]; own.prep = function (J) {
      if (prep) prep.apply(this, arguments); var b = J.b; function box(q) { var o = [1e9, 1e9, -1e9, -1e9]; for (var i = 0; i < q.length; i += 2) { var x = b[0] + q[i] / 100, z = b[1] + q[i + 1] / 100; o[0] = Math.min(o[0], x); o[1] = Math.min(o[1], z); o[2] = Math.max(o[2], x); o[3] = Math.max(o[3], z); } return o; }
      function hit(q) { var o = box(q); return o[0] > B[0] && o[1] > B[1] && o[2] < B[2] && o[3] < B[3]; }
      J.g = J.g.filter(function (g) { if (!/^(bike|wline|yline|line)$/.test(g[0])) return true; if (hit(g[2])) return false; if (id === 'hud9') { var q = g[2], n = [], i, cut = false; for (i = 0; i < q.length; i += 2) { if (b[0] + q[i] / 100 > -783 && b[1] + q[i + 1] / 100 < 2808) { cut = true; continue; } n.push(q[i], q[i + 1]); } if (cut && n.length > 5 && g[0] === 'bike') g[2] = n; else if (cut) return false; } return true; });
    };
  });
})();
