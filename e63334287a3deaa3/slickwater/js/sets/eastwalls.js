/*
 * Two long walls beside the East River's path. RP.Sets 'floodwall': the flood wall at Stuyvesant Cove (Parks draws the plain wall, 3 m high) gets a relief on both sides, concrete
 * fins whose tops run up and down in one long wave from bay to bay, a plinth, a coping and lamps. RP.Sets 'steamwall': the power plant's wall by East 14th Street, 98 m of it:
 * piers, louvers, conduit, a steel door, warnings, lamps, and the steam pipes in their white lagging along its top.
 */
(function () {
  'use strict';
  var Y = RP.Yard, S = RP.Shape, mk = Y.make, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, CO = Y.rgb('#a5a39b'), FIN = Y.rgb('#b9b6ac'), ST = Y.rgb('#5d6468'), LAG = Y.rgb('#c9c7bf'), TAU = PI * 2;
  var LINES = [[[2060.1,1795.0],[2067.0,1805.7],[2074.0,1815.3],[2081.8,1824.6],[2092.5,1836.9],[2105.4,1851.8],[2111.4,1858.4],[2133.6,1884.0],[2144.0,1896.5],[2149.6,1903.6],[2162.3,1920.3],[2169.3,1929.3],[2176.2,1937.2],[2183.2,1945.1],[2194.3,1957.1],[2199.8,1963.0],[2213.2,1978.0]],[[2227.3,1993.6],[2233.4,2000.0],[2239.8,2007.4],[2245.4,2015.0],[2251.3,2022.7],[2256.5,2030.6],[2261.7,2037.2],[2267.3,2043.5],[2272.8,2048.7],[2277.9,2053.6],[2294.0,2066.2],[2305.0,2074.6]]];
  // ---- one bay of the flood wall, 2.5 m along x; four of them make a wave
  [0, 1, 2, 3].forEach(function (v) {
    mk.def('floodbay' + v, [0, 1].map(function (d) { return function (g) {
      var i, n = d ? 5 : 10, x, h; box(g, 0, 3.06, 0, 2.54, 0.14, 0.62, FIN, 'stone'); [-1, 1].forEach(function (s) {
        box(g, 0, 0.16, s * 0.23, 2.54, 0.34, 0.1, sc(CO, 0.8), 'stone'); for (i = 0; i < n; i++) { x = -1.25 + (i + 0.5) * 2.5 / n; h = 1.45 + 0.85 * Math.sin((v + (x + 1.25) / 2.5) / 4 * TAU) + 0.12 * Math.sin((v + (x + 1.25) / 2.5) * TAU * 0.5); box(g, x, 0.33 + h / 2, s * 0.245, d ? 0.3 : 0.13, h, d ? 0.06 : 0.12, FIN, 'stone'); }
      });
    }; }), [38, 260], { rad: 2.2, cy: 1.6, cast: -1 });
  });
  mk.def('floodlamp', [function (g) { box(g, 0, 0, 0.06, 0.5, 0.16, 0.12, mk.DARK, 'paint'); box(g, 0, -0.09, 0.07, 0.42, 0.03, 0.09, mk.LAMP, 'glow'); }], [160], { rad: 0.4, cy: 0, cast: -1 });
  var FX = 2185, FZ = 1935;
  RP.Sets.define('floodwall', { x: FX, z: FZ, yaw: 0, y: 0.15, r: 190, area: [], clear: [], spots: { path: [2273 - FX, 2037 - FZ, 0] },
    build: function (L) {
      var k = 0; LINES.forEach(function (P) { for (var i = 0; i + 1 < P.length; i++) {
        var dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 2.5)), yaw = Math.atan2(-dz, dx), j, x, z;
        for (j = 0; j < n; j++, k++) { x = P[i][0] + dx * (j + 0.5) / n - FX; z = P[i][1] + dz * (j + 0.5) / n - FZ; L.add('floodbay' + k % 4, x, z, yaw, { s: 1, solid: false }); if (k % 6 === 2) [0, PI].forEach(function (t) { L.add('floodlamp', x + Math.sin(yaw + t) * 0.32, z + Math.cos(yaw + t) * 0.32, yaw + t, { y: 2.86, solid: false }); L.lamp(x + Math.sin(yaw + t) * 0.32, z + Math.cos(yaw + t) * 0.32, yaw + t, 1.4, 2.8, 8, 0.55, 1); }); }
      } });
    } });

  // ---- the plant's wall: x along it, the path at +z, the wall's face z = 0
  mk.def('steampier', [0, 1].map(function (d) { return function (g) { box(g, 0, 1.82, 0.14, 0.62, 3.64, 0.3, CO, 'stone'); box(g, 0, 0.2, 0.17, 0.74, 0.4, 0.38, sc(CO, 0.8), 'stone'); box(g, 0, 3.7, 0.1, 0.8, 0.16, 0.5, FIN, 'stone'); if (d) return; box(g, 0, 4.0, -0.5, 0.18, 0.5, 1.5, ST, 'paint'); }; }), [40, 300], { rad: 2.2, cy: 1.9, cast: 1 });
  mk.def('steambay', [0, 1].map(function (d) { return function (g) {   // 6.1 m: coping, plinth, conduit; two lagged pipes and a thinner one on the roof's edge
    var n = d ? 6 : 14; box(g, 0, 3.66, 0.04, 6.12, 0.13, 0.34, FIN, 'stone'); box(g, 0, 0.14, 0.05, 6.12, 0.28, 0.1, sc(CO, 0.8), 'stone'); [[-0.35, 4.42, 0.27], [-1.0, 4.42, 0.27]].forEach(function (p) { bar(g, [-3.06, p[1], p[0]], [3.06, p[1], p[0]], p[2], n, LAG, 'paint'); if (!d) [-2, 0, 2].forEach(function (x) { bar(g, [x - 0.03, p[1], p[0]], [x + 0.03, p[1], p[0]], p[2] + 0.012, n, ST, 'galv'); }); });
    bar(g, [-3.06, 2.95, 0.09], [3.06, 2.95, 0.09], 0.035, d ? 3 : 6, ST, 'galv'); if (!d) { bar(g, [-3.06, 2.84, 0.08], [3.06, 2.84, 0.08], 0.022, 5, ST, 'galv'); [-1.5, 1.5].forEach(function (x) { box(g, x, 2.9, 0.05, 0.05, 0.24, 0.1, ST, 'galv'); }); }
  }; }), [40, 420], { rad: 3.6, cy: 2.4, cast: 1 });
  mk.def('steamvent', [0, 1].map(function (d) { return function (g) { box(g, 0, 1.55, 0.03, 2.6, 1.7, 0.06, mk.DARK, 'dull'); [-1.32, 1.32].forEach(function (x) { box(g, x, 1.55, 0.06, 0.1, 1.86, 0.12, ST, 'paint'); }); [0.66, 2.44].forEach(function (y) { box(g, 0, y, 0.06, 2.74, 0.1, 0.12, ST, 'paint'); }); for (var i = 0; i < (d ? 5 : 11); i++) box(g, 0, 0.8 + i * 1.6 / (d ? 5 : 11), 0.07, 2.56, d ? 0.16 : 0.07, 0.06, sc(ST, 1.25), 'galv'); }; }), [35, 220], { rad: 1.7, cy: 1.5, cast: -1 });
  mk.def('steamdoor', [function (g) { box(g, 0, 1.08, 0.04, 1.1, 2.16, 0.08, Y.rgb('#3c5a50'), 'paint'); [-0.6, 0.6].forEach(function (x) { box(g, x, 1.1, 0.06, 0.1, 2.24, 0.12, ST, 'paint'); }); box(g, 0, 2.24, 0.06, 1.3, 0.1, 0.12, ST, 'paint'); box(g, 0.42, 1.05, 0.11, 0.06, 0.2, 0.06, mk.GALV, 'galv'); box(g, 0, 0.05, 0.4, 1.4, 0.1, 0.8, CO, 'stone'); }], [180], { rad: 1.4, cy: 1.1, cast: -1 });
  function text(c, s, x, y, size, col, max) { c.font = '800 ' + size + 'px "Helvetica Neue", Arial, sans-serif'; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, max); }
  Y.pic('steamwarn', 120, 84, function (c, w, h) { c.fillStyle = '#efe9d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#a8322a'; c.fillRect(0, 0, w, 28); text(c, 'DANGER', w / 2, 15, 20, '#f0eee6', 108); text(c, 'HIGH VOLTAGE', w / 2, 44, 14, '#222', 110); text(c, 'and low patience', w / 2, 66, 12, '#444', 110); });
  RP.Sets.define('steamwall', { x: 2718.9, z: 2494.75, yaw: Math.atan2(0.9313, -0.3643), y: 0.15, r: 55, area: [[-49, -0.3], [49, -0.3], [49, 0.5], [-49, 0.5]], clear: [], spots: { path: [0, 3, PI] },
    build: function (L) {
      for (var i = 0; i <= 16; i++) { var x = -48.8 + i * 6.1; L.add('steampier', x, 0, 0, { solid: false }); if (i === 16) break; x += 3.05; L.add('steambay', x, 0, 0, { solid: false }); if (i === 6) L.add('steamdoor', x, 0, 0, { solid: false }); else if (i % 3 !== 1) L.add('steamvent', x, 0, 0, { solid: false }); else { L.sign('steamwarn', x, 1.45, 0.05, 1.3, 0, 0); }
        if (i % 2 === 0) { L.add('floodlamp', x, 0.08, 0, { y: 3.3, solid: false }); L.lamp(x, 0.1, 0, 1.6, 3.2, 9, 0.7, 1); } }
      L.solid({ x: 0, z: 0.16, hx: 49, hz: 0.18, y1: 3.7, mat: 'stone' });
    } });
})();
