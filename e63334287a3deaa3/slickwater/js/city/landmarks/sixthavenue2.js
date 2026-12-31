/*
 * Sixth Avenue between 43rd and 47th Street, its west side and 1166 opposite: five towers of 1970 to 1992, each unlike the next: stone piers and strips of glass (1133), black polished granite with square windows and glass at its
 * cut corners (1155), a bronze grid with two dark bands (1166), rose granite in steps with a silver crown (1177), black glass between six pale marble piers (1185).
 * Outlines, setbacks and heights: the laser scan of 2017 (tools/landmarks/plans.py). Bays, floors and stuff: photographs on Wikimedia Commons, only looked at (credits/city.md).
 */
// made: s1133 s1155 s1166 s1177 s1185
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, SMOOTH = { tex: 'stucco', jw: 0, jh: 0, e: 0 };
  function P0(n, wall, o) { S(n, Object.assign({ kind: 0, tex: 'stucco', wall: wall, jw: 0, jh: 0 }, o)); }
  function W(n, o) { S(n, Object.assign({ kind: 1, n: 1, px: 1, py: 1, dep: 0.06, fr: 0.04, mu: '#23272a', bl: 0.2, grit: 0.2, rough: 0.4 }, SMOOTH, o)); }
  function at(c, P) { var Q = []; for (var i = 0; i < P.length; i += 2) Q.push(c[0] + P[i] / 10, c[1] + P[i + 1] / 10); return Q; }
  // every side of an outline: its first corner, its direction, its length (seen from outside it runs from right to left)
  function each(P, fn) { P = L.wound(P); for (var i = 0, n = P.length; i < n; i += 2) { var ax = P[i], az = P[i + 1], bx = P[(i + 2) % n], bz = P[(i + 3) % n], l = Math.hypot(bx - ax, bz - az); if (l > 0.3) fn(ax, az, (bx - ax) / l, (bz - az) / l, l); } }
  function rim(k, P, y, s, h) { k.cap(P, y, 'gravel'); k.cornice(P, y, [[0, 0], [0, h || 1], [-0.4, h || 1], [-0.4, 0]], s); }
  function door(k, x, z, yaw, w, s, y) { k.at(x, z, yaw); for (var u = -w / 2 + 1.1; u < w / 2; u += 2.6) k.quad([u - 1, 0.05, 0.14], [u + 1, 0.05, 0.14], [u + 1, 3, 0.14], [u - 1, 3, 0.14], 'door'); k.box(0, 1.1, w + 1.6, 2.2, y || 3.7, (y || 3.7) + 0.3, s, { plain: true, under: true }); k.at(); }

  // ------------------------------------------------------------------ 1133 Sixth (1970): piers of limestone as wide as the strips of glass between them, open under the roof like a comb; two low shops stand before it at the corners
  var LIME = { tex: 'stone', wall: '#b3aea4', jw: 3.05, jh: 1.83, rough: 0.8, grit: 0.6 };
  W('sz33', Object.assign({}, LIME, { bay: 3.05, fh: 3.66, w: 1.6, h: 2.5, sill: 0.6, dep: 0.42, span: 1, sp: '#25282a', mu: '#4a4e50', gl: '#c3ccd3', f0: 0.17, bl: 0.25, lit: 0.9 }));
  W('sz33T', Object.assign({}, LIME, { bay: 3.05, fh: 6.9, w: 1.6, h: 5.9, sill: 0.1, dep: 1.2, mu: '#2a2c2d', gl: '#17191a', f0: 0.02, bl: 0, lit: 0 }));
  W('sz33L', Object.assign({}, LIME, { bay: 6.1, fh: 9.6, w: 4.65, h: 8.7, sill: 0.1, n: 2, px: 1, py: 3, dep: 0.6, mu: '#1f2122', gl: '#d9dfe0', f0: 0.1, bl: 0, lit: 3 }));
  W('sz33S', { bay: 4.4, fh: 4.6, w: 4.2, h: 4.35, sill: 0.15, px: 1, py: 1, wall: '#1d1f20', mu: '#1d1f20', gl: '#dbe4e6', f0: 0.1, bl: 0, lit: 4 });
  P0('sz33P', '#b3aea4', { tex: 'stone', jw: 3.05, jh: 1.83, rough: 0.8, grit: 0.6 }); P0('sz33B', '#a9a396', { tex: 'concrete', jw: 5.2, jh: 0.9, rough: 0.8, grit: 0.7 });
  (function () {
    var c = [233.8, 113.8], T = at(c, [-303, -210, -301, 183, -98, 183, -97, 201, -25, 201, -24, 183, 154, 183, 154, -210]), WING = at(c, [-303, -253, -300, 227, -92, 226, -90, 255, -43, 255, -43, 202, -25, 201, -24, 183, 154, 183, 154, -210, 29, -210, 28, -254]);
    var SH = [at(c, [-90, 183, -90, 287, 231, 287, 230, 111, 152, 111, 152, 183]), at(c, [-40, -254, -39, -316, 229, -317, 230, -136, 152, -136, 152, -210, 29, -210, 28, -254])];
    L.add('s1133', { x: c[0], z: c[1], near: 180, high: 60, cut: [[c[0], c[1], 3]], shell: function (k) {
      k.prism(WING, 0, 9.6, 'sz33L', { fl: 1, e: 0.9 }); k.prism(WING, 9.6, 40.1, 'sz33', { e: 1.1 }); rim(k, WING, 40.1, 'sz33P'); k.prism(T, 40.1, 161.5, 'sz33', { e: 1.1 }); k.prism(T, 161.5, 168.4, 'sz33T', { fl: 1, e: 1.1 }); rim(k, T, 168.4, 'sz33P', 0.6);
      [[18, -122, 100, -28], [18, 3, 100, 97], [-155, -141, -97, 63]].forEach(function (b) { k.prism(k.rect(c[0] + b[0] / 10, c[1] + b[1] / 10, c[0] + b[2] / 10, c[1] + b[3] / 10), 168.4, 170.8, 'mwLouvre', { top: 'gravel' }); });
      SH.forEach(function (P) { k.prism(P, 0, 4.6, 'sz33S', { fl: 1 }); k.prism(P, 4.6, 6.3, 'sz33B', { plain: true }); k.cap(P, 6.3, 'gravel'); });
      k.solid(226.4, 112.4, 23, 19.6, 0, 100); k.solid(220, 113, 16.4, 24.4, 0, 40); k.solid(240.8, 137.3, 16, 5.2, 0, 6.3); k.solid(243.4, 85.3, 13.4, 3.2, 0, 6.3); k.solid(253, 133.7, 3.8, 8.8, 0, 6.3); k.solid(253, 91, 3.8, 9, 0, 6.3); door(k, 249.3, 112.4, PI / 2, 8, 'sz33B', 4.4);
    } });
  })();

  // ------------------------------------------------------------------ 1155 Sixth (1984): polished black granite, square windows, every corner cut off: glass from top to bottom between two bright rails, paler stone in the low front
  var BLACK = { tex: 'stucco', wall: '#5c5e63', jw: 1.6, jh: 1.25, rough: 0.46, grit: 0.2 };   // black, but polished: under an open sky it looks a middle grey, as in the photographs
  W('sz55', Object.assign({}, BLACK, { bay: 3.15, fh: 3.75, w: 1.55, h: 1.66, sill: 1.05, mu: '#17191b', gl: '#f0f5f8', f0: 0.42, bl: 0.05, lit: 0.9, rough: 0.46 }));
  W('sz55B', Object.assign({}, BLACK, { bay: 3.6, fh: 4.35, w: 1.72, h: 2.3, sill: 1.1, mu: '#17191b', gl: '#e8f0f4', f0: 0.32, bl: 0.08, lit: 0.9 }));
  W('sz55G', { bay: 1.5, fh: 3.75, w: 1.42, h: 3.5, sill: 0.12, py: 2, wall: '#5a686c', mu: '#6d7c80', gl: '#b9d2d3', f0: 0.22, bl: 0.05, lit: 0.8, rough: 0.3 });
  W('sz55C', { tex: 'stone', bay: 4.6, fh: 4.35, w: 2.3, h: 2.5, sill: 1, wall: '#7e7f82', jw: 1.6, jh: 1.25, mu: '#2b2d2f', gl: '#f0f5f8', f0: 0.5, bl: 0, rough: 0.46 });
  W('sz55L', { bay: 3.6, fh: 6.4, w: 3.4, h: 5.9, sill: 0.15, wall: '#2a2b2e', mu: '#33363a', gl: '#d9e2e4', f0: 0.12, bl: 0, lit: 3.4, py: 2 });
  P0('sz55P', '#5c5e63', { jw: 1.6, jh: 1.25, rough: 0.46, grit: 0.2 }); P0('sz55R', '#c6cacb', { rough: 0.35, metal: 0.4, grit: 0.1 });
  (function () {
    var c = [234.5, 30.8], cut = function (s) { return function (i, x0, z0, x1, z1) { if (z1 == null) return null; var a = Math.abs(x1 - x0), b = Math.abs(z1 - z0); return a > 1.5 && b > 1.5 && a + b < 11 ? { s: s } : null; }; };
    var T = at(c, [-178, -55, -178, 24, -148, 25, -149, 193, -114, 227, 109, 227, 145, 191, 147, -160, 112, -194, -124, -194, -157, -161, -157, -55]), A = at(c, [-421, -251, -421, 24, -149, 24, -149, 193, -114, 227, 109, 227, 145, 191, 145, 128, 193, 128, 193, -217, 159, -251]);
    var V = [[24.9, 31.1, at(c, [-421, -251, -421, -38, -178, -37, -178, 24, -148, 25, -149, 193, -114, 227, 109, 227, 145, 191, 147, -211, 117, -211, 116, -194, -299, -194, -300, -240, -268, -241, -268, -251])], [31.1, 49.8, at(c, [-421, -194, -421, -38, -178, -37, -178, 24, -148, 25, -149, 193, -114, 227, 109, 227, 145, 191, 147, -160, 112, -194])]];
    function rails(k, P, y0, y1) { each(P, function (x, z, dx, dz, l) { if (Math.abs(dx) < 0.4 || Math.abs(dz) < 0.4 || l > 6) return; var yaw = Math.atan2(-dz, dx); [0, l].forEach(function (d) { k.box(x + dx * d, z + dz * d, 0.34, 0.5, y0, y1, 'sz55R', { plain: true, yaw: yaw }); }); }); }
    L.add('s1155', { x: c[0], z: c[1], near: 180, high: 60, cut: [[c[0], c[1], 3]], shell: function (k) {
      k.prism(A, 0, 6.4, 'sz55L', { fl: 1 }); k.prism(A, 6.4, 7.5, 'sz55P', { plain: true }); k.prism(A, 7.5, 24.9, 'sz55B', { fl: 4, each: cut('sz55C') }); rim(k, A, 24.9, 'sz55P', 0.9);
      V.forEach(function (l) { k.prism(l[2], l[0], l[1], 'sz55', { each: cut('sz55G') }); rim(k, l[2], l[1], 'sz55P', 0.8); }); k.prism(T, 49.8, 155.9, 'sz55', { each: cut('sz55G') }); rim(k, T, 155.9, 'sz55P', 0.8); rails(k, T, 25, 157);
      k.prism(at(c, [-157, -92, -157, 133, 60, 133, 60, -92]), 155.9, 162.8, 'mwLouvre', { top: 'gravel' }); k.solid(233.6, 32.4, 15.6, 21, 0, 100); k.solid(222.4, 24, 30, 6, 0, 31); k.solid(224, 13, 31, 7.2, 0, 24.9); k.solid(246, 26.3, 7.7, 16.8, 0, 24.9); door(k, 253.8, 26.2, PI / 2, 7.6, 'sz55R', 4);
    } });
  })();

  // ------------------------------------------------------------------ 1166 Sixth (1974): bronze, a grid of windows wider than high, one dark row of louvres nine floors up and one five floors below the roof
  var BRONZE = { tex: 'stucco', wall: '#514c4a', rough: 0.34, metal: 0.3, jw: 8.62, jh: 0, grit: 0.2 };
  W('sz66', Object.assign({}, BRONZE, { bay: 2.874, fh: 3.857, w: 2.05, h: 2.35, sill: 0.62, mu: '#2f2c2b', gl: '#d3dee6', f0: 0.23, bl: 0.12, lit: 0.95 }));
  W('sz66V', Object.assign({}, BRONZE, { bay: 2.874, fh: 3.857, w: 2.35, h: 2.35, sill: 0.62, dep: 0.4, mu: '#1b1a19', gl: '#121212', f0: 0.02, bl: 0, lit: 0 }));
  W('sz66H', Object.assign({}, BRONZE, { bay: 2.874, fh: 6.8, w: 2.2, h: 5.1, sill: 0.55, mu: '#2f2c2b', gl: '#a9b7c0', f0: 0.18, bl: 0, lit: 1.6 }));
  W('sz66L', Object.assign({}, BRONZE, { bay: 5.75, fh: 4.7, w: 5.2, h: 4.2, sill: 0.15, n: 2, mw: 0.12, mu: '#2f2c2b', gl: '#d9dfe0', f0: 0.12, bl: 0, lit: 3.4 })); P0('sz66P', '#514c4a', BRONZE);
  (function () {
    var A = at([316.4, -46.6], [-260, -271, -258, 273, 287, 270, 284, -274]);
    L.add('s1166', { x: 316.4, z: -46.6, near: 180, high: 60, cut: [[316.4, -46.6, 3]], shell: function (k) {
      k.prism(A, 0, 4.7, 'sz66L', { fl: 1 }); k.prism(A, 4.7, 5.6, 'sz66P', { plain: true }); k.prism(A, 5.6, 12.4, 'sz66H', { fl: 1, n: 19 }); k.prism(A, 12.4, 47.1, 'sz66', { fl: 9, n: 19 }); k.prism(A, 51, 151.3, 'sz66', { fl: 26, n: 19 }); k.prism(A, 155.1, 174.4, 'sz66', { fl: 5, n: 19 }); rim(k, A, 174.4, 'sz66P', 0.5);
      [47.1, 151.2].forEach(function (y) { each(A, function (x, z, dx, dz, l) { var m = l * 3 / 19, q = function (d) { return [x + dx * d, z + dz * d]; }, a = q(m), b = q(l - m), e = q(l); k.wall(x, z, a[0], a[1], y, y + 3.9, 'sz66', { n: 3, fl: 1 }); k.wall(a[0], a[1], b[0], b[1], y, y + 3.9, 'sz66V', { n: 13, fl: 1 }); k.wall(b[0], b[1], e[0], e[1], y, y + 3.9, 'sz66', { n: 3, fl: 1 }); }); });
      k.prism(at([316.4, -46.6], [-105, -108, -104, 110, 78, 109, 77, -109]), 174.4, 182.8, 'mwLouvre', { top: 'gravel' }); k.solid(317.7, -46.6, 27.2, 27.2, 0, 100); door(k, 290.4, -46.6, -PI / 2, 8, 'sz66P', 3.9);
    } });
  })();

  // ------------------------------------------------------------------ 1177 Sixth (1992): rose granite: wide piers round two-storey windows in the base, then pier after pier with two windows between them, stepping back to a crown of silver blades
  var ROSE = { tex: 'stone', wall: '#a18b7f', jw: 1.55, jh: 1.29, rough: 0.6, grit: 0.7 };
  W('sz77', Object.assign({}, ROSE, { bay: 4.7, fh: 3.86, w: 3.05, h: 2.05, sill: 0.95, n: 2, mw: 0.2, dep: 0.45, span: 1, sp: '#85868a', mu: '#5b5e62', gl: '#b4c6d8', f0: 0.18, bl: 0.25, lit: 0.9 }));
  W('sz77B', Object.assign({}, ROSE, { bay: 5.5, fh: 10.2, w: 3.1, h: 8.5, sill: 0.4, n: 2, mw: 0.16, py: 4, dep: 0.8, mu: '#2f2d2d', gl: '#93a0ab', f0: 0.12, bl: 0.05, lit: 1.4 }));
  W('sz77L', Object.assign({}, ROSE, { bay: 5.5, fh: 5.6, w: 3.6, h: 4.6, sill: 0.2, n: 2, py: 2, dep: 0.7, mu: '#2f2d2d', gl: '#dcdfda', f0: 0.1, bl: 0, lit: 3.4 }));
  W('sz77C', { bay: 2.4, fh: 3.86, w: 1.5, h: 3.1, sill: 0.4, wall: '#b9bcbd', mu: '#8b8f92', gl: '#c4d6e2', f0: 0.24, bl: 0.1, lit: 0.8, metal: 0.35, dep: 0.25, span: 1, sp: '#8b9094' });
  P0('sz77P', '#a18b7f', ROSE); P0('sz77D', '#7c665d', Object.assign({}, ROSE, { wall: '#7c665d', rough: 0.3 })); P0('sz77S', '#c3c7c8', { rough: 0.35, metal: 0.5, grit: 0.1 });
  (function () {
    var c = [236.3, -48.1], A = at(c, [-392, -256, -390, -45, -156, -48, -154, -48, -150, 289, 206, 284, 199, -264]);
    var V = [[27.1, 121.1, [-391, -183, -390, -45, -154, -48, -150, 289, -115, 289, -114, 261, 132, 258, 131, 226, 145, 226, 146, 211, 162, 211, 161, 155, 145, 154, 144, 123, 161, 121, 156, -191, 141, -190, 139, -203, 126, -203, 125, -235, -377, -228, -377, -184]], [121.1, 127.4, [-339, -184, -338, -73, -182, -75, -180, -48, -154, -48, -151, 215, -117, 215, -115, 229, 100, 226, 101, 212, 131, 211, 130, 107, 99, 107, 98, 78, 129, 76, 126, -139, 96, -140, 95, -190, 81, -190, 80, -202, -121, -199, -122, -187, -134, -186, -134, -170, -146, -169, -146, -116, -179, -115, -182, -186]],
      [127.4, 164.3, [-159, -115, -151, 215, -117, 215, -115, 229, 100, 226, 101, 212, 131, 211, 130, 107, 99, 107, 98, 78, 129, 76, 126, -139, 96, -140, 95, -190, 81, -190, 80, -202, -121, -199, -122, -187, -134, -186, -134, -170, -146, -169, -146, -116]], [164.3, 179.9, [-159, -115, -151, 159, -130, 159, -129, 170, -117, 170, -116, 200, 86, 197, 86, 184, 100, 183, 99, 78, 129, 76, 127, -51, 97, -51, 95, -173, -121, -170, -121, -137, -146, -136, -146, -116]],
      [179.9, 191.5, [-159, -115, -151, 159, -130, 159, -129, 170, 100, 167, 98, 78, 129, 76, 127, -51, 97, -51, 95, -139, -146, -136, -146, -116]], [191.5, 197.7, [-159, -76, -152, 111, 99, 108, 99, 77, 129, 76, 127, -51, 97, -51, 96, -79]], [197.7, 203.6, [-132, -47, -130, 80, 129, 76, 128, -16, 97, -16, 97, -50]]].map(function (l) { return [l[0], l[1], at(c, l[2])]; });
    // blades of bright metal that stand up over a roof's edge: [how far apart, how high over it, how far down they run]
    function blades(k, P, y, step, up, down) { each(P, function (x, z, dx, dz, l) { if (l < 3) return; var m = Math.round(l / step), yaw = Math.atan2(-dz, dx); for (var j = 0; j <= m; j++) k.box(x + dx * l * j / m + dz * 0.18, z + dz * l * j / m - dx * 0.18, 0.3, 0.6, y - down, y + up, 'sz77S', { plain: true, yaw: yaw }); }); }
    L.add('s1177', { x: c[0], z: c[1], near: 180, high: 60, cut: [[c[0], c[1], 3]], shell: function (k) {
      k.prism(A, 0, 5.6, 'sz77L', { fl: 1 }); k.prism(A, 5.6, 26, 'sz77B', { fl: 2 }); k.prism(A, 26, 27.1, 'sz77D', { plain: true }); rim(k, A, 27.1, 'sz77P', 0.9);
      V.forEach(function (l, i) { k.prism(l[2], l[0], l[1], i > 3 ? 'sz77C' : 'sz77', {}); rim(k, l[2], l[1], i > 2 ? 'sz77S' : 'sz77P', 1.1); }); blades(k, V[3][2], 179.9, 4.7, 2.6, 9); blades(k, V[4][2], 191.5, 4.7, 2.2, 11); blades(k, V[6][2], 203.6, 2.4, 2.2, 5.9); k.lathe(236, -48, [[0.35, 203.6], [0.16, 211], [0, 213]], 6, 'sz77S');
      k.solid(238, -46, 16, 26, 0, 100); k.solid(224, -62, 26, 9.4, 0, 100); k.solid(238.6, -46.8, 17.8, 27.4, 0, 27); k.solid(227, -63, 29.4, 10.4, 0, 27); door(k, 256.6, -46, PI / 2, 8, 'sz77D', 4.6);
    }, detail: function (k) {   // the base's wide piers stand forward, with a set-off half way up
      each(A, function (x, z, dx, dz, l) { if (l < 12) return; var m = Math.round(l / 5.5), yaw = Math.atan2(-dz, dx); for (var j = 0; j <= m; j++) { var d = l * j / m, px = x + dx * d, pz = z + dz * d; k.box(px + dz * 0.2, pz - dx * 0.2, 1.9, 0.4, 0, 27.6, 'sz77P', { yaw: yaw }); k.box(px + dz * 0.42, pz - dx * 0.42, 1.3, 0.3, 0, 16, 'sz77P', { yaw: yaw }); } });
    } });
  })();

  // ------------------------------------------------------------------ 1185 Sixth (1971): black glass, five panes between one pier of pale marble and the next, right up from the sidewalk and a little over the roof
  W('sz85', { bay: 1.4, fh: 3.86, w: 1.33, h: 2.45, sill: 0.95, wall: '#4d5154', sp: '#1b1c1e', span: 1, mu: '#565a5d', gl: '#b2bdc8', f0: 0.2, bl: 0.1, lit: 0.9, rough: 0.2, metal: 0.1 });
  W('sz85T', { bay: 1.4, fh: 3.6, w: 1.3, h: 2.6, sill: 0.6, wall: '#232527', mu: '#2f3234', gl: '#141516', f0: 0.02, bl: 0, lit: 0, dep: 0.4 });
  W('sz85L', { bay: 2.35, fh: 8.9, w: 2.25, h: 7.9, sill: 0.1, py: 3, wall: '#26282a', mu: '#26282a', gl: '#d3dadb', f0: 0.12, bl: 0, lit: 3 }); P0('sz85P', '#d4d2ce', { jw: 0, jh: 1.45, rough: 0.6, grit: 0.45 }); P0('sz85K', '#26282a', { rough: 0.4 });
  (function () {
    var c = [229.2, -125.1], T = at(c, [-160, -266, -160, 247, 245, 247, 245, -266]), LOW = at(c, [-314, 0, -314, 152, -160, 152, -160, -1]);
    L.add('s1185', { x: c[0], z: c[1], near: 180, high: 60, cut: [[c[0], c[1], 3]], shell: function (k) {
      k.prism(LOW, 0, 8.9, 'sz85K', { plain: true, top: 'gravel' });
      each(T, function (x, z, dx, dz, l) {
        var m = l > 45 ? 6 : 5, yaw = Math.atan2(-dz, dx), j, g = 0.55; for (j = 0; j < m; j++) { var a = l * j / m + g, b = l * (j + 1) / m - g, w = function (y0, y1, s, o) { k.wall(x + dx * a - dz * 0.35, z + dz * a + dx * 0.35, x + dx * b - dz * 0.35, z + dz * b + dx * 0.35, y0, y1, s, o); }; w(0, 8.4, 'sz85L', { fl: 1, n: 3 }); w(8.4, 9.4, 'sz85K', { plain: true }); w(9.4, 164.2, 'sz85', { n: 5 }); w(164.2, 167.8, 'sz85T', { n: 5, fl: 1 }); }
        for (j = 1; j < m; j++) k.box(x + dx * l * j / m, z + dz * l * j / m, 1.1, 0.8, 0, 169, 'sz85P', { plain: true, yaw: yaw }); k.box(x, z, 1.7, 1.7, 0, 169, 'sz85P', { plain: true });
      });
      k.cap(L.grow(T, -0.2), 167.8, 'gravel'); k.prism(at(c, [-55, 96, 127, 97, 128, -29, -55, -30]), 167.8, 171.3, 'mwLouvre', { top: 'gravel' }); k.solid(233.4, -126, 20.4, 25.7, 0, 100); k.solid(205.5, -117.5, 7.8, 7.7, 0, 8.9); door(k, 253.4, -126.2, PI / 2, 6.6, 'sz85K', 4.4);
    } });
  })();
})();
