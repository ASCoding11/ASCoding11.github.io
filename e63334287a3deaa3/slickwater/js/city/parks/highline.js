/*
 * The High Line's garden, on the deck Landmarks built (RP.Landmarks.highLine: its middle and half width). Eight stretches of it, each a park of
 * its own: soil and plants in the old track bed, the rails left in place, a walk of concrete planks, benches that peel up out of it, a lawn,
 * two thickets, the wide sundeck and, over Tenth Avenue, rows of seats in front of a window on the street.
 */
(function () {
  'use strict';
  var K = RP.Parks, L = RP.Landmarks, TOP = 8.9, N = 8, H = [[-951, 1194, 5], [-916, 1211, 5], [-899, 1232, 5], [-885, 1260, 5], [-879.7, 1284, 4.8], [-879.5, 1485, 4.9], [-878, 1530, 6.5], [-877.5, 1575, 6.3], [-876.5, 1600, 4.2], [-876, 1740, 4.4], [-876, 1980, 4.6], [-875.5, 2052, 4.4], [-872, 2085, 4.6], [-871, 2145, 5], [-866, 2176, 5], [-857, 2193, 6], [-842, 2212, 6], [-829, 2228, 6], [-815, 2247, 6.6], [-806, 2262, 6.4], [-801, 2284, 8], [-800.5, 2300, 10], [-799.5, 2356, 10], [-801.5, 2384, 8.4], [-800, 2412, 9.6], [-788, 2444, 9.4], [-769.5, 2488, 7.6], [-752, 2538, 7.4], [-723, 2625, 8], [-712, 2653, 8], [-680, 2721, 7.6]];
  var M = (L && L.highLine) || H, A = [], tot = 0, i, j;
  function h(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
  // points every two metres: x, z, the way it goes (ux, uz), half width, how far
  for (i = 0; i + 1 < M.length; i++) { var a = M[i], b = M[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2)); for (j = 0; j < n; j++) { var t = j / n; A.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l, a[2] + (b[2] - a[2]) * t, tot + l * t]); } tot += l; }
  // what grows there: 0 prairie, 1 thicket, 2 lawn, 3 sundeck, 4 under a building, 5 young wood
  function sort(z) { return z < 1700 ? 0 : z < 1850 ? 5 : z < 1955 ? 0 : z < 2010 ? 2 : z < 2060 ? 0 : z < 2175 ? 1 : z < 2300 ? 0 : z < 2362 ? 4 : z < 2462 ? 0 : z < 2512 ? 4 : z < 2562 ? 0 : z < 2588 ? 3 : z < 2645 ? 0 : 5; }
  function mid(o) { var k = sort(o[1]), f = Math.max(0, o[4] - 3.7); return k === 2 ? f * 0.95 : Math.sin(o[5] / 34) * f * 0.75; }   // the walk's middle, off the deck's
  K.lineWalk = function () { return A.map(function (o) { return pt(o, mid(o)); }); };   // (the middle of the walk, every two metres: tests)
  function pt(o, c) { return [o[0] + o[3] * c, o[1] - o[2] * c]; }
  var PL = [[['pkgrass', 0.42, 0.95], ['pkcone', 0.16, 1.1], ['tuft', 0.12, 1.1], ['fern', 0.06, 0.9], ['pkhydrangea', 0.03, 0.75], ['bedPink', 0.05, 0.8], ['bedWhite', 0.05, 0.8], ['pkhosta', 0.11, 1.1]], [['fern', 0.3, 1.1], ['bush', 0.22, 0.8], ['pkhosta', 0.2, 1.1], ['pkgrass', 0.14, 0.9], ['ivybed', 0.14, 1]], [['pkgrass', 0.6, 0.9], ['pkcone', 0.4, 1]], [['pkgrass', 0.5, 1], ['bedYellow', 0.2, 0.7], ['pkcone', 0.3, 1]], [], [['fern', 0.34, 1], ['pkgrass', 0.26, 0.9], ['pkhosta', 0.2, 1], ['bedWhite', 0.08, 0.8], ['bush', 0.12, 0.7]]];
  for (i = 0; i < N; i++) (function (part) {
    var Q = A.filter(function (o) { return Math.floor(o[5] / tot * N) === part; }), q2 = A.indexOf(Q[Q.length - 1]); if (A[q2 + 1]) Q.push(A[q2 + 1]); var x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; Q.forEach(function (o) { x0 = Math.min(x0, o[0] - 11); x1 = Math.max(x1, o[0] + 11); z0 = Math.min(z0, o[1] - 11); z1 = Math.max(z1, o[1] + 11); });
    var B = [Math.floor(x0), Math.floor(z0), Math.ceil(x1), Math.ceil(z1)], G = [], id = 'highline' + part;
    // the beds on both sides of the walk, a strip at a time
    for (var i = 0; i + 1 < Q.length; i++) { var o = Q[i], e = Q[i + 1], k = sort(o[1]); if (k === 4) continue; [-1, 1].forEach(function (s) { var a = mid(o) + s * 1.55, b = s * (o[4] - 0.55), c = mid(e) + s * 1.55, d = s * (e[4] - 0.55); if ((b - a) * s < 0.5 || (d - c) * s < 0.5) return; if (k === 3 && s < 0) return; G.push([k === 2 && s < 0 ? 'lawn' : 'bed', TOP + 0.02, [].concat(pt(o, a), pt(e, c), pt(e, d), pt(o, b)), true, a, b, s, k, o]); }); }
    K.add(id, { box: B, near: 170, J: { b: B, g: [], l: [], t: [], e: [], p: {}, s: [], n: [], r: [] }, ground: G, gate: 1,
      things: function (S, p, Lm) {
        G.forEach(function (g) {   // plants in drifts: neighbours are mostly the same
          var o = g[8], w = Math.abs(g[5] - g[4]), m = Math.max(1, Math.round(w / 0.62)), li = PL[g[7]], u, v; if (g[0] === 'lawn') return;
          for (u = 0; u < 3; u++) for (v = 0; v < m; v++) { var r = h(o[5] * 1.7 + u * 3.1, v * 7.7 + g[6]), c = g[4] + g[6] * (v + 0.25 + r * 0.5) / m * w, d = (u + h(v, o[5] + u)) * 0.66, x = o[0] + o[3] * c + o[2] * d, z = o[1] - o[2] * c + o[3] * d, dr = h(Math.floor(o[5] / 5.5) + g[6] * 9, Math.floor(c / 1.6)) * 0.75 + h(x, z) * 0.25, n = 0; if (!li.length || r > 0.93) continue; while (n < li.length - 1 && dr > li[n][1]) { dr -= li[n][1]; n++; } S.add(li[n][0], x, TOP + 0.16, z, r * 40, li[n][2] * (0.75 + 0.5 * h(z, x)), li[n][2] * (0.75 + 0.5 * h(z, x)), RP.Pool.tint(0.85 + 0.35 * h(x, 2), 0.95, 0.9)); }
          if ((g[7] === 1 || g[7] === 5 || Math.floor(o[5]) % 9 === 0) && w > 1.3 && sort(o[1] - 7) !== 4 && sort(o[1] + 7) !== 4 && h(o[5], g[6] + 4) < (g[7] === 0 ? 0.3 : 0.24)) { var cc = g[5] - g[6] * 0.35, X = pt(o, cc); RP.Flora.addTree(S, g[7] === 0 ? 'cherry' : ['locust', 'cherry', 'pear'][Math.floor(h(o[5], 6) * 3)], X[0], TOP + 0.05, X[1], h(o[5], 7) * 6.28, 3.2 + h(o[5], 8) * 1.7, 1); K.solid(p, { x: X[0], z: X[1], hx: 0.08, hz: 0.08, y0: TOP, y1: TOP + 2.4, mat: 'wood' }); }
        });
        Q.forEach(function (o, i) { if (i % 11 === 5) { var c = mid(o), s = i % 2 ? 1 : -1, x = pt(o, c + s * 1.35); Lm.push(x[0], TOP + 0.9, x[1], 1); } if (sort(o[1]) === 3 && i % 2) { x = pt(o, -o[4] + 2.6); S.add('pkwire2', x[0], TOP, x[1], i); } });
      },
      build: Q.map(function (o, a) { return a % 24 ? null : a; }).filter(function (a) { return a !== null; }).map(function (a0) { return function (k, pk) { for (var i = a0; i + 1 < Q.length && i < a0 + 24; i++) {   // kerbs of steel, rails and sleepers, the parapet
        var o = Q[i], e = Q[i + 1], kd = sort(o[1]), yaw = Math.atan2(e[0] - o[0], e[1] - o[1]), l = Math.hypot(e[0] - o[0], e[1] - o[1]), W = function (c, w, y0, y1, s, len) { var p = pt(o, c), q = pt(e, c); k.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, w, (len || l) + 0.04, y0, y1, s, { yaw: yaw, plain: true }); };
        [-1, 1].forEach(function (s) {
          W(s * (o[4] - 0.22), 0.09, TOP + 1.02, TOP + 1.08, 'pkTeak'); W(s * (o[4] - 0.22), 0.03, TOP + 0.36, TOP + 0.39, 'pkIron'); W(s * (o[4] - 0.22), 0.03, TOP + 0.7, TOP + 0.73, 'pkIron'); var p = pt(o, s * (o[4] - 0.22)); k.box(p[0], p[1], 0.05, 0.09, TOP, TOP + 1.02, 'pkIron', { yaw: yaw, plain: true }); k.solid((p[0] + pt(e, s * (e[4] - 0.22))[0]) / 2, (p[1] + pt(e, s * (e[4] - 0.22))[1]) / 2, 0.06, l / 2 + 0.05, TOP, TOP + 1.08, yaw);
          if (kd === 4 || kd === 3 && s < 0) return; var c = mid(o) + s * 1.55; if (Math.abs(o[4] - 0.55 - s * c) < 0.5) return; W(c, 0.06, TOP, TOP + 0.24, 'pkIron');
          var r = c + s * 0.75; if (s * (s * (o[4] - 0.6) - r) > 1.7 && kd !== 2) { W(r, 0.07, TOP + 0.17, TOP + 0.3, 'pkRust'); W(r + s * 1.44, 0.07, TOP + 0.17, TOP + 0.3, 'pkRust'); [0.25, 0.75].forEach(function (t) { var x = pt([o[0] + (e[0] - o[0]) * t, o[1] + (e[1] - o[1]) * t, o[2], o[3]], r + s * 0.72); k.box(x[0], x[1], 2.3, 0.2, TOP + 0.1, TOP + 0.19, 'pkSleeper', { yaw: yaw, plain: true }); }); }
        });
        if (i % 7 === 3 && kd !== 3) {   // a bench that grows out of the walk
          var s = i % 2 ? 1 : -1, c = mid(o) + s * 1.12, p = pt(o, c), X = Math.sin(yaw), Z = Math.cos(yaw), P = function (d, y, w) { return [p[0] + X * d + Z * w, TOP + y, p[1] + Z * d - X * w]; }, t; for (t = -1; t < 2; t++) { var w0 = t * 0.17 - 0.075, w1 = w0 + 0.15; K.face(k, [P(-2.3, 0.02, w0), P(-1.2, 0.42, w0), P(-1.2, 0.42, w1), P(-2.3, 0.02, w1)], 'pkConc', [-X * 0.3, 1, -Z * 0.3]); K.face(k, [P(-2.3, 0.0, s > 0 ? w0 : w1), P(-1.2, 0.42, s > 0 ? w0 : w1), P(-1.2, 0.33, s > 0 ? w0 : w1)], 'pkConc', [-s * Z, 0, s * X], true); }
          var q = P(0.1, 0, 0); k.box(q[0], q[2], 0.5, 2.6, TOP + 0.36, TOP + 0.44, 'pkTeak', { yaw: yaw, plain: true, under: true }); q = P(1.2, 0, 0); k.box(q[0], q[2], 0.44, 0.08, TOP, TOP + 0.36, 'pkIron', { yaw: yaw, plain: true }); k.solid(P(0, 0, 0)[0], P(0, 0, 0)[2], 0.26, 1.4, TOP, TOP + 0.44, yaw); pk.kitSeats.push([p[0], TOP, p[1], yaw - s * Math.PI / 2]);
        }
      } }; }).concat(Q.some(function (o) { return Math.abs(o[1] - 2290) < 2; }) ? [window10] : [], Q.some(function (o) { return Math.abs(o[1] - 2575) < 2; }) ? [sundeck] : []) });
  })(i);
  function window10(k) {   // rows of seats that look through glass at the avenue below
    for (var i = 0; i < 5; i++) { k.box(-811.2, 2285 + i * 1.5, 6.2, 1.5, TOP, TOP + 0.05 + i * 0.36, 'pkTeak', { plain: true }); k.solid(-811.2, 2285 + i * 1.5, 3.1, 0.75, TOP - 0.2, TOP + 0.05 + i * 0.36); } for (i = 0; i < 4; i++) k.box(-813.4 + i * 1.55, 2282.6, 1.45, 0.05, TOP, TOP + 2.6, 'pkGlass', { e: 0 }); k.box(-811.1, 2282.6, 6.4, 0.14, TOP + 2.6, TOP + 2.72, 'pkIron', { plain: true, under: true }); [-814.3, -811.1, -807.9].forEach(function (x) { k.box(x, 2282.6, 0.12, 0.14, TOP, TOP + 2.6, 'pkIron', { plain: true }); }); k.solid(-811.1, 2282.6, 3.2, 0.1, TOP, TOP + 2.7);
  }
  function sundeck(k) {   // big wooden loungers on wheels, that roll on the old rails
    for (var i = 0; i < 6; i++) { var z = 2564 + i * 4.1, o = A.reduce(function (a, b) { return Math.abs(b[1] - z) < Math.abs(a[1] - z) ? b : a; }), p = pt(o, -o[4] + 2.2), yaw = Math.atan2(o[2], o[3]) - Math.PI / 2; k.at(p[0], p[1], yaw, TOP); for (var j = 0; j < 9; j++) k.box(-0.8 + j * 0.2, 0.2, 0.17, 1.7, 0.34, 0.4, 'pkTeak', { plain: true, under: true }); K.face(k, [[-0.9, 0.4, -0.65], [0.9, 0.4, -0.65], [0.9, 1.0, -1.35], [-0.9, 1.0, -1.35]], 'pkTeak', [0, 1, 0.8], true); [-0.7, 0.7].forEach(function (x) { k.box(x, 0.2, 0.08, 1.8, 0.12, 0.34, 'pkIron', { plain: true }); }); k.at(); k.solid(p[0], p[1], 0.9, 1.1, TOP, TOP + 0.42, yaw); }
  }
  // No street tree under the deck, its crown would come up through the walk: they leave the tile's list before anybody plants it (this file
  // listens first), so their trunks and pits go too. The same for what the city puts on grass (RP.Park.OFF).
  function over(x, z) { if (z < 1185 || z > 2790) return false; for (var i = 0; i < A.length; i++) { var o = A[i], dx = x - o[0], dz = z - o[1]; if (dx * dx + dz * dz < (o[4] + 1.6) * (o[4] + 1.6)) return true; } return false; }
  RP.City.on('tile', function (t) {
    if (!t.props || t.x0 > -600 || t.x0 + 256 < -1000 || t.z0 > 2790 || t.z0 + 256 < 1185) return;
    // (and what stood on the roofs of the houses that through.js takes away: it would hang in the air, or stand on the walk)
    for (var k in t.props) { var B = t.props[k], l = [], i, j; if (!B || !B.length || B.length % 6) continue; for (i = 0; i < B.length; i += 6) if (k === '0' ? !over(B[i], B[i + 2]) : B[i + 1] < 3 || !over(B[i], B[i + 2]) && !(K.roofs || []).some(function (b) { return B[i] > b[0] && B[i] < b[2] && B[i + 2] > b[1] && B[i + 2] < b[3]; })) for (j = 0; j < 6; j++) l.push(B[i + j]); if (l.length < B.length) t.props[k] = new B.constructor(l); }
  });
  if (RP.Park) for (i = 0; i < A.length; i += 10) { var e = A[Math.min(A.length - 1, i + 10)], w = A[i][4] + 1.5; RP.Park.OFF.push([Math.min(A[i][0], e[0]) - w, Math.min(A[i][1], e[1]) - 1, Math.max(A[i][0], e[0]) + w, Math.max(A[i][1], e[1]) + 1]); }
  // Landmarks' own stand-ins for the beds go
  K.quietDeck = function () { if (!RP.Landmarks || !RP.Landmarks.by) return; for (var p = 0; p < 16; p++) { var o = RP.Landmarks.by['highLine' + p]; if (o) { o.detail = null; o.near = 0; } } };
  K.quietDeck();
})();
