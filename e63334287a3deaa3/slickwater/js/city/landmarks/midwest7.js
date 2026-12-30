/*
 * The west half of the block between 49th and 50th Street, Eighth and Ninth Avenue: the apartment houses behind Worldwide Plaza (1989), terraces of
 * rose brick round a garden, the wing on Ninth Avenue and the tower each with a green pyramid, and the plaza's two pavilions and its fountain.
 * Outlines and heights: the City's tiles. Colour, stripes, pyramids, terraces and the fountain's rings: the government's aerial photos (NAIP 2022 and
 * 2023, tools/photos/air.py). Windows, shops, doors and the fountain's height are our guess.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, PI = Math.PI, A;
  S('whB', { kind: 1, bay: 2.9, fh: 2.95, w: 1.55, h: 1.6, sill: 0.8, n: 2, mw: 0.07, dep: 0.16, px: 1, py: 1, fr: 0.06, tex: 'brick', wall: '#a8806f', mu: '#54504b', bl: 0.5, e: 0.8 }); S('whBP', { kind: 0 }, 'whB');
  S('whC', { kind: 0, tex: 'stone', wall: '#cbbfac', jw: 1.4, jh: 0.7, rough: 0.8 }); S('whDeck', { kind: 0, tex: 'stucco', wall: '#8c7167', rough: 0.9 }); S('whCop', { kind: 0, tex: 'stucco', wall: '#4c7567', rough: 0.6, grit: 0.5 }); S('whRib', { kind: 0, tex: 'stucco', wall: '#628b7c', rough: 0.6 });
  S('whShop', { kind: 1, bay: 4.4, fh: 5.2, w: 3.5, h: 3.7, sill: 0.35, n: 3, mw: 0.08, dep: 0.35, fr: 0.08, tex: 'stone', wall: '#d2c4ae', mu: '#3b3d3c', bl: 0, lit: 3, e: 0 });
  S('whGlass', { kind: 1, bay: 2, fh: 4.6, w: 1.85, h: 4.2, sill: 0.2, n: 1, mw: 0.06, dep: 0.1, fr: 0.06, tex: 'stucco', wall: '#3f5a50', mu: '#3f5a50', bl: 0, lit: 3, e: 0 }); S('whPool', { kind: 0, tex: 'stucco', wall: '#33454a', rough: 0.12 });
  function R(a, b, c, d) { return L.wound([a, b, c, b, c, d, a, d]); }
  // cream piers standing out of the brick, from edge to edge of every wall longer than four metres
  function piers(k, P, y0, y1, gap, w) {
    for (var n = P.length / 2, i = 0; i < n; i++) {
      var j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, l = Math.hypot(dx, dz); if (l < 4) continue; dx /= l; dz /= l;
      var nx = dz, nz = -dx, m = Math.max(1, Math.round(l / gap)), h; if (V.inside(P, ax + dx * l / 2 + nx * 0.3, az + dz * l / 2 + nz * 0.3)) { nx = -nx; nz = -nz; }
      for (h = 0; h <= m; h++) { var u = w / 2 + (l - w) * h / m; k.box(ax + dx * u + nx * 0.08, az + dz * u + nz * 0.08, w, 0.24, y0, y1, 'whC', { yaw: Math.atan2(-dz, dx), plain: true, top: false }); }
    }
  }
  function block(k, P, y0, y1, o) {
    o = o || {}; if (o.shop) k.prism(P, 0, 5.2, 'whShop', { fl: 1, e: 0 }); k.prism(P, o.shop ? 5.2 : y0, y1, 'whB', { fl: Math.max(1, Math.round((y1 - (o.shop ? 5.2 : y0)) / 2.95)) }); k.cap(P, y1, 'whDeck'); k.parapet(P, y1, 0.95, 'whC', 0.3);
    if (o.shop) k.cornice(P, 5.0, [[0, 0], [0.22, 0.05], [0.22, 0.45], [0, 0.5]], 'whC'); if (o.belt) k.cornice(P, o.belt, [[0, 0], [0.14, 0.05], [0.14, 0.4], [0, 0.45]], 'whC');
  }
  function pyramid(k, x, z, a, b, y0, y1, ribs) {
    var c = [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]], T = [x, y1, z], n = [[0, .6, -1], [1, .6, 0], [0, .6, 1], [-1, .6, 0]];
    c.forEach(function (p, i) { var q = c[(i + 1) % 4]; k.poly([[p[0], y0, p[1]], [q[0], y0, q[1]], T], 'whCop', { n: n[i] }); k.tube([[p[0], y0, p[1]], T], 0.14, 4, 'whRib'); if (ribs) for (var j = 1; j < 6; j++) { var t = j / 6, m = 1 - Math.abs(2 * t - 1), bx = p[0] + (q[0] - p[0]) * t, bz = p[1] + (q[1] - p[1]) * t, mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; k.tube([[bx, y0, bz], [bx + (x - mx) * m, y0 + (y1 - y0) * m, bz + (z - mz) * m]], 0.07, 3, 'whRib'); } });
  }
  // [x0, z0, x1, z1, roof]: along 50th (first five), along 49th, the two ends of the wing on Ninth, the tower's foot
  var LOW = [[-520, -394.8, -507.4, -375.1, 17.2], [-507.4, -394.8, -491.7, -377.5, 20.6], [-491.7, -392.8, -479.6, -375.1, 16.2], [-479.6, -394.8, -464.2, -377.6, 20.4], [-464.2, -394.8, -450.7, -375.1, 16.9],
    [-520, -352.9, -507.3, -333.9, 16.7], [-507.3, -351.3, -492, -333.9, 21.6], [-492, -352.9, -479.6, -335.8, 17.4], [-479.6, -351.3, -464.1, -333.9, 21.1], [-464.1, -352.9, -450.8, -333.9, 16.3], [-450.8, -352.9, -435.8, -333.8, 20.9], [-450.7, -394.8, -435.8, -377.3, 20.3]];
  var T0 = L.wound([-458.5, -375.1, -450.7, -375.1, -450.7, -377.3, -435.8, -377.3, -435.8, -375.5, -428.5, -375.5, -428.5, -352.8, -458.6, -352.9]), T1 = L.wound([-450.7, -377.3, -435.8, -377.3, -435.8, -371.6, -431, -371.6, -431, -356.7, -435.8, -356.7, -435.8, -352.8, -450.7, -352.9, -450.7, -356.7, -456.8, -356.7, -456.8, -372, -450.7, -372]);
  var CR = L.wound([-438.5, -371.8, -448.9, -371.8, -451, -369.1, -451, -358.9, -448.6, -356.8, -438.6, -356.8, -436.3, -359, -436.3, -369.6]);
  L.add('worldwideHomes', {
    x: -487.7, z: -365.8, near: 190, high: 60, cut: [[-487.7, -365.8, 1], [-468, -381.2, 1], [-484, -381, 1], [-474.5, -340.2, 1], [-458, -385.7, 1], [-458.3, -340.2, 1], [-489, -383.9, 1], [-491.7, -381.2, 1], [-482, -338, 1], [-487.8, -340.8, 1], [-497.1, -346, 1], [-440.8, -340.2, 1], [-508.7, -343.2, 1], [-510.1, -382.8, 1]],
    shell: function (k) {
      LOW.forEach(function (q) { var P = R(q[0], q[1], q[2], q[3]), tall = q[4] > 19; V.hard(k, P, 0, q[4]); block(k, P, 0, q[4], { belt: tall ? 5.2 : 0 }); if (tall) k.box((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, 5.5, 3.2, q[4], q[4] + 2.6, 'whBP', { plain: true, top: 'whDeck' }); });
      // the wing on Ninth: ends at 20 m, shoulders at 24, the middle with its pyramid at 37
      var E = R(-535.6, -394.8, -520, -333.9), M = R(-533.9, -387.5, -520, -341.2), H = R(-532.9, -372, -518.6, -356.5); V.hard(k, E, 0, 20.4); V.hard(k, M, 20.4, 24.2); V.hard(k, H, 24.2, 29.2); V.hard(k, R(-531, -370.4, -520.3, -358.3), 29.2, 32); block(k, E, 0, 20.4, { shop: true }); block(k, M, 20.4, 24.2); block(k, H, 24.2, 29.2); block(k, R(-531, -370.4, -520.3, -358.3), 29.2, 32); pyramid(k, -525.6, -364.4, 5.8, 6.4, 32, 38.6);
      // the garden's floor over the garage
      k.cap(R(-514.7, -375.1, -458.5, -352.9), 5.9, 'whDeck'); k.prism(R(-514.7, -375.1, -458.5, -352.9), 0, 5.9, 'whBP', { fl: 1 });
      V.hard(k, T0, 0, 98); k.prism(T0, 0, 5.4, 'whShop', { fl: 1, e: 0 }); k.prism(T0, 5.4, 98.4, 'whB', { fl: 31 }); k.cap(T0, 98.4, 'whDeck'); piers(k, T0, 5.4, 99.4, 5.8, 1.15); k.parapet(T0, 98.4, 1, 'whC', 0.3);
      k.flood = ['#ffe2b8', 0.6, 0.3, 98, 128, 1]; k.prism(T1, 98.4, 110, 'whB', { fl: 4 }); piers(k, T1, 98.4, 111, 5, 1); k.cap(T1, 110, 'whDeck'); k.parapet(T1, 110, 1, 'whC', 0.3); k.prism(CR, 110, 114.6, 'whC', { fl: 1 }); k.cap(CR, 114.6, 'whDeck'); k.parapet(CR, 114.6, 0.9, 'whC', 0.3); pyramid(k, -443.6, -364.3, 5.7, 5.9, 114.6, 125.6); k.flood = null;
    },
    detail: function (k) {
      var i; pyramid(k, -525.6, -364.4, 5.85, 6.45, 32, 38.65, true); pyramid(k, -443.6, -364.3, 5.75, 5.95, 114.6, 125.65, true);
      LOW.forEach(function (q) { if (q[4] > 19) piers(k, R(q[0], q[1], q[2], q[3]), 5.6, q[4], 5.2, 0.7); }); piers(k, R(-535.6, -394.8, -520, -333.9), 5.5, 20.4, 6.1, 0.8);
      // Ninth Avenue: seven shops under green awnings
      var N = ['NINTH LIFE PHARMACY', 'BAGEL AGAIN', 'KEYS & MORE KEYS', 'THE SLOW LAUNDRY', 'PLANT PARENTHOOD', 'SOUP, OBVIOUSLY', 'CORK DORKS WINE']; k.at(-535.6, -364.35, -PI / 2);
      N.forEach(function (s, i) { var u = (i - 3) * 8.6; V.awning(k, u - 3.7, u + 3.7, 3.55, 1.3, i % 2 ? 'awRed' : 'whCop'); V.sign(k, u - 3.6, u + 3.6, 3.75, 4.75, 0.2, 'vBlack', s, 'vWhite'); });
      // the house doors on both side streets: a flat canopy on two posts
      [[-443.2, -333.8, 0], [-471.9, -333.9, 0], [-499.6, -333.9, 0], [-443.2, -394.8, PI], [-471.9, -394.8, PI], [-499.6, -394.8, PI]].forEach(function (d) { k.at(d[0], d[1], d[2]); k.box(0, 0.12, 4.4, 0.3, 0, 4.3, 'whC', { plain: true }); k.quad([-1.6, 0.05, 0.3], [1.6, 0.05, 0.3], [1.6, 3.1, 0.3], [-1.6, 3.1, 0.3], 'winBig'); k.box(0, 1.3, 4, 2.6, 3.3, 3.6, 'whCop', { plain: true, under: true }); [-1.8, 1.8].forEach(function (u) { k.lathe(u, 2.4, [[0.07, 0], [0.07, 3.3]], 6, 'whRib'); }); });
      k.at(); [-503, -487, -471].forEach(function (x) { [-369, -359].forEach(function (z) { k.box(x, z, 8, 3.2, 5.9, 6.5, 'whC', { plain: true }); k.box(x, z, 7.4, 2.6, 6.5, 7.3, 'whHedge', { plain: true }); }); });
    }
  });
  S('whHedge', { leaf: 1, kind: 0, tex: 'stucco', wall: '#3f5a30', rough: 1 });
  // the plaza: a glass pavilion under a green hipped roof on either street, the round fountain between them
  var PV = [[-411.3, -390, PI], [-411.1, -338.5, 0]];
  L.add('worldwidePlazaPavilions', {
    local: true, x: -411.2, z: -364.2, near: 90, high: 14, cut: [[-411.4, -345, 1], [-410.8, -383.3, 1]],
    shell: function (k) {
      PV.forEach(function (p) { k.at(p[0], p[1], p[2]); k.box(0, 0, 19, 8, 0, 0.35, 'whC', { plain: true }); k.box(0, 0, 18.4, 7.4, 0.35, 5, 'whGlass', { top: 'whCop' }); k.box(0, 0, 20, 9.2, 5, 5.6, 'whC', { plain: true, under: true });
        var a = 10, b = 4.6, r = 5, y = 5.6, t = 9.4; k.quad([-a, y, b], [a, y, b], [r, t, 0], [-r, t, 0], 'whCop'); k.quad([a, y, -b], [-a, y, -b], [-r, t, 0], [r, t, 0], 'whCop'); k.poly([[a, y, b], [a, y, -b], [r, t, 0]], 'whCop', { n: [1, 1, 0] }); k.poly([[-a, y, -b], [-a, y, b], [-r, t, 0]], 'whCop', { n: [-1, 1, 0] }); k.at(); k.solid(p[0], p[1], 9.4, 4, 0, 5.6); });
      k.at(-411.2, -364.2); k.lathe(0, 0, [[4.9, 0], [4.9, 0.5], [4.3, 0.5], [4.3, 0.3]], 24, 'whC'); k.cap(ring(4.35, 24), 0.36, 'whPool'); k.lathe(0, 0, [[1.5, 0.3], [1.5, 1.1], [1.9, 1.3], [1.9, 1.5], [0.5, 1.5], [0.4, 2.6], [1.1, 2.9], [1.1, 3.05], [0, 3.05]], 16, 'whC'); k.at(); k.solid(-411.2, -364.2, 3.5, 3.5, 0, 0.5); k.solid(-411.2, -364.2, 4.7, 1.8, 0, 0.5); k.solid(-411.2, -364.2, 1.8, 4.7, 0, 0.5);
    },
    detail: function (k) { PV.forEach(function (p) { k.at(p[0], p[1], p[2]); [-9.1, -5.5, -1.9, 1.9, 5.5, 9.1].forEach(function (u) { k.box(u, 4, 0.5, 0.5, 0.3, 5, 'whC', { plain: true }); }); [[-10, 4.6, -5], [10, 4.6, 5]].forEach(function (c) { [1, -1].forEach(function (s) { k.tube([[c[0], 5.6, c[1] * s], [c[2], 9.4, 0]], 0.1, 4, 'whRib'); }); }); k.tube([[-5, 9.4, 0], [5, 9.4, 0]], 0.13, 5, 'whRib'); }); k.at(); }
  });
  function ring(r, n) { for (var P = [], i = 0; i < n; i++) P.push(r * Math.cos(i / n * PI * 2), r * Math.sin(i / n * PI * 2)); return L.wound(P); }
})();
