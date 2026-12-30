/*
 * The garment district's tall lofts and the West Side's old towers with steps (lines: midwest-cakes.js). After 1916 a building had to stand back from the street as it rose; the
 * dress makers' lofts of the twenties are the plainest result: a block of factory windows to the first line, then a step every floor or two, water tanks on top.
 *   the lowest part   the builder of chelsea-lofts.js (V.loft): shops, two floors of stone, piers, a crown; its shops get their insides from there too
 *   the steps         the City's outlines; streetside walls with windows in pairs between piers, rear walls plain brick with small ones; a stone edge at every step
 *   near              piers to the first step, rails and doors on the terraces, a loading dock on the side street, an entrance with a clock or a name of our own
 * Style, docks, names and where the tanks stand are our guess from what is usual for the kind and year; colour is our tile's.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, D = L.D, PI = Math.PI, N = ['SEAM & SONS', 'THE BUTTON EXCHANGE', 'ZIPPER CENTRAL', 'COAT TALES', 'HEM & HAW', 'THE LINING BUILDING', 'BOLT & BOBBIN', 'PLEAT STREET', 'SLEEVES UNLIMITED', 'DARTS & CRAFTS', 'THE CUTTING ROOM', 'SELVEDGE HOUSE'];
  S('mkK', { kind: 1, bay: 4.2, fh: 4, w: 1.5, h: 1.9, sill: 1, n: 1, mw: 0, px: 3, py: 4, fr: 0.045, dep: 0.16, tex: 'brick', wall: '#a3937b', mu: '#34352f', bl: 0.4, lit: 0.9, e: 1.6, rough: 0.85 }); S('mkRoll', { kind: 2, bay: 0, fh: 0.14, h: 0.04, mw: 0, wall: '#6f716c', sp: '#50524e', tex: 'stucco', grit: 0.8, e: 0 }); S('mkDeck', { kind: 0, tex: 'stucco', wall: '#6c6963', rough: 0.95, top: 1 }); S('mkBump', { kind: 0, tex: 'stucco', wall: '#c9a227', rough: 0.9 });
  // V.hard lays a roof in slices; along a side that slants a little they come out too thin to stand on: one box along each such side
  V.rim = function (k, P, y) {
    for (var i = 0, n = P.length / 2; i < n; i++) { var j = (i + 1) % n, dx = P[j * 2] - P[i * 2], dz = P[j * 2 + 1] - P[i * 2 + 1], l = Math.hypot(dx, dz); if (l < 4 || n < 5 || Math.min(Math.abs(dx), Math.abs(dz)) < 0.04) continue; var x = (P[i * 2] + P[j * 2]) / 2, z = (P[i * 2 + 1] + P[j * 2 + 1]) / 2, a = dz / l, b = -dx / l; if (!V.inside(P, x + a * 0.3, z + b * 0.3)) { a = -a; b = -b; } k.solid(x + a * 0.55, z + b * 0.55, l / 2 - 0.1, 0.55, y - 0.35, y, Math.atan2(a, b)); }
  };
  function hash(s) { var h = 7, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function mid(P) { var A = 0, x = 0, z = 0, n = P.length / 2, i, j, c; for (i = 0; i < n; i++) { j = (i + 1) % n; c = P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; A += c; x += (P[i * 2] + P[j * 2]) * c; z += (P[i * 2 + 1] + P[j * 2 + 1]) * c; } return [x / 3 / A, z / 3 / A]; }
  var GRID = { '463 7 Av': 1 };   // single windows in a plain grid on their photographs, though they are of the twenties
  // the row as V.loft wants it: the lowest part only (what stands on it is drawn here, so its own roof stays empty)
  function loft(c) {
    var h = hash(c[0]), home = /^[RDH]/.test(c[6]), st = Math.max(3, Math.round((c[4] - 1.6) / (home ? 3.4 : 3.85))), m = mid(c[3]), y = c[4] + 0.05;
    return [c[0], c[1], c[2], c[3], c[4], c[5], c[4] < 24 ? 'plain' : c[7] < 1912 || GRID[c[0]] ? 'beaux' : h % 3 ? 'gothic' : 'plain', st, c[8], [[y, [m[0] + 1, m[1] - 1, m[0] + 1, m[1] + 1, m[0] - 1, m[1] + 1, m[0] - 1, m[1] - 1]]]];
  }
  V.GRAND = V.GRAND || [];
  V.CAKES.forEach(function (c, ci) {
    var r = loft(c), G = [r], h = hash(c[0]), w = 'lf' + c[5], rear = /tan|marble|grey/.test(c[5]) ? 'mkK' : w + 'K', tr = /lime|marble|grey/.test(c[5]) ? w : c[5] === 'buff' ? 'lfterra' : 'lflime', T = c[9], top = T.length ? T[T.length - 1][1] : c[4], home = /^[RDH]/.test(c[6]), fh = home ? 3.3 : 3.7;
    var bays = V.loft.fronts(r); bays.forEach(function (o) { o.r = r; o.G = G; V.GRAND.push(o); });
    L.add('cake' + ci, {
      local: top < 112, rows: G, x: c[1], z: c[2], near: 110, high: 50, cut: [[c[1], c[2], 0.8]],
      shell: function (k) {
        V.loft.shell(k, r); k.at(); (c[10] || []).forEach(function (q) { V.hard(k, q[1], 0, q[0]); var P = q[1], n = P.length / 2; q[2].forEach(function (i) { var j = (i + 1) % n; k.wall(P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1], 0, q[0], rear, { fl: Math.max(1, Math.round(q[0] / 3.85)) }); }); k.cap(P, q[0], 'mkDeck'); });
        T.forEach(function (t, ti) {
          var P = t[2], n = P.length / 2, i, y0 = t[0], y1 = t[1], small = Math.abs(L.area(P)) < 90, fl = Math.max(1, Math.round((y1 - y0) / fh)); V.hard(k, P, y0, y1); V.rim(k, P, y1);
          for (i = 0; i < n; i++) {
            var j = (i + 1) % n, l = Math.hypot(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]), f = t[3].indexOf(i) >= 0, m = Math.max(1, Math.round((l - 0.8) / 2.7));
            if (l < 1.4 || small) k.wall(P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1], y0, y1, w + 'P', { fl: 1 }); else k.wall(P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1], y0, y1, f ? w + (h % 2 ? 'N' : 'S') : rear, { n: f ? m : Math.max(1, Math.round(l / 4.2)), fl: fl });
          }
          k.cap(P, y1, 'mkDeck'); k.parapet(P, y1, small ? 0.4 : 1, (ti % 2 ? w : tr) + 'P', 0.3);
        });
        // the tanks: where the roof is big enough, one on the top, one a step lower
        var put = 0; for (var a = T.length - 1; a >= 0 && put < 2 && c[4] > 14; a--) { var A = Math.abs(L.area(T[a][2])), m = mid(T[a][2]), x = m[0], z = m[1]; if (A < 22 || !V.inside(T[a][2], x, z)) continue; if (put || a < T.length - 1) { x += put ? 5 : 0; z += put ? 2.5 : 0; if (T[a + 1] && V.inside(T[a + 1][2], x, z) || !V.inside(T[a][2], x, z)) { x = m[0] - 6; z = m[1] - 2.5; } if (T[a + 1] && V.inside(T[a + 1][2], x, z) || !V.inside(T[a][2], x, z)) continue; } D.tank(k, x, z, T[a][1] + 0.05, 1.7 + h % 3 * 0.2); put++; }
        k.at();
      },
      detail: [function (k) { V.loft.detail(k, r); }, function (k) {
        var done = 0; c[8].forEach(function (i, si) {
          var s = V.side(c[3], i), l = V.front(k, s[0], s[1]), m = Math.max(1, Math.round((l - 1.4) / 5.4)), b = (l - 1.4) / m, j, x, y0 = c[4] > 24 ? 13.4 : 5.2; if (l < 6) return;
          for (j = 0; j <= m; j++) { x = Math.max(0.35, Math.min(l - 0.35, 0.7 + j * b)); V.slab(k, x - 0.3, x + 0.3, y0, c[4] - 0.5, 0.2, (h % 2 ? tr : w) + 'P', { top: false }); if (c[4] > 24) V.slab(k, x - 0.42, x + 0.42, c[4] - 0.9, c[4] + 1.5, 0.3, tr + 'P', { under: true }); }
          // the goods' side: the longest front that isn't an avenue's
          if (home || done || l < 14 || Math.abs(s[1][0] - s[0][0]) < Math.abs(s[1][1] - s[0][1])) return; done = 1;
          var B = bays.filter(function (o) { return Math.hypot(o.a[0] - s[0][0], o.a[1] - s[0][1]) < 0.1; })[0], K = B ? B.loft.map(function (q) { return q.k; }) : [], door = K.indexOf('door'), dock = K.indexOf('gate'); if (door < 0 || m < 2) return; if (dock < 0) dock = door === m - 1 ? 0 : m - 1; x = 0.7 + (dock + 0.5) * b; var q = Math.min(b / 2 - 0.4, 2.1);
          k.quad([x - q, 1.05, 0.3], [x + q, 1.05, 0.3], [x + q, 4, 0.3], [x - q, 4, 0.3], 'mkRoll'); V.slab(k, x - q - 0.25, x + q + 0.25, 0, 1.05, 0.75, 'lfgreyP', { under: false }); [-1, 0, 1].forEach(function (d) { V.slab(k, x + d * q * 0.7 - 0.12, x + d * q * 0.7 + 0.12, 0.45, 1, 0.95, 'vBlack', { z0: 0.75 }); }); V.slab(k, x - q - 0.25, x + q + 0.25, 0.9, 1.06, 0.8, 'mkBump', { z0: 0.75 }); V.slab(k, x - q - 0.4, x + q + 0.4, 4.05, 4.3, 1.7, 'vIron', { under: true }); V.text(k, 'FREIGHT', x, 3.62, 0.34, 0.36, 'vWhite', { w: 1.2 });
          // the way in: a stone frame two floors high with the building's name
          x = 0.7 + (door + 0.5) * b; var e = Math.min(b / 2 - 0.1, 2.3); [-1, 1].forEach(function (d) { V.slab(k, x + d * e - 0.3, x + d * e + 0.3, 0, 8.6, 0.42, tr + 'P'); }); V.slab(k, x - e - 0.5, x + e + 0.5, 7.7, 8.9, 0.55, tr + 'P', { under: true }); var nm = N[(ci * 5 + 1) % N.length]; V.text(k, nm, x, 8.05, Math.min(0.55, e * 1.8 / V.width(nm, 1)), 0.6, 'vBlack', { w: 1.2 }); V.slab(k, x - e, x + e, 3.5, 3.75, 2.2, 'vIron', { under: true });
        }); k.at();
      }]
    });
  });
})();
