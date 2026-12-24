/*
 * City Hall (1812), after an open street photo of October 2025 and the heights of the laser scan of 2017: a brownstone foot, two floors of
 * white limestone with a row of round-headed windows below and tall square ones under garlands above, wings with blind arches between
 * pilasters, the portico and its five great windows, the attic, and the cupola with its clocks and Justice on top.
 * Its own frame: x to the right along the front, z out toward the park, from the middle of the front.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, AT = [921.6, 5238, -0.081], CX = -0.4, UZ = -13.6, F1 = 2.35, F2 = 8.1, CO = 14.3, TOP = 16.5;
  var STONE = '#c9c3b5';
  S('chP', { kind: 0, tex: 'stucco', wall: STONE, rough: 0.66, grit: 0.8 });
  S('chMain', { kind: 5, tex: 'stucco', wall: STONE, mu: '#c9cbc7', bay: 2.95, fh: 5.75, w: 1.4, h: 3.75, sill: 1.15, n: 1, dep: 0.42, px: 4, py: 5, fr: 0.06, jh: 0.47, rough: 0.66, bl: 0.3, e: 0.9 });
  S('chUp', { kind: 1, jh: 0.5, jw: 1.4, fh: 6.2, h: 3.55, sill: 0.95, py: 6 }, 'chMain');
  S('chGreat', { w: 2.05, h: 4.7, sill: 0.35, px: 5, py: 7, fh: 6.2, jw: 1.4, bl: 0.85 }, 'chMain');
  S('chDoor', { w: 1.7, h: 4.1, sill: 0.02, px: 2, py: 5, dep: 0.55 }, 'chMain');
  S('chAttic', { kind: 1, fh: 4, w: 1.35, h: 1.75, sill: 1.35, px: 3, py: 4, dep: 0.3, jw: 0, jh: 0 }, 'chMain');
  S('chFoot', { kind: 1, wall: '#94796c', bay: 2.95, fh: 2.35, w: 1.25, h: 1.0, sill: 0.8, px: 3, py: 2, dep: 0.35, jw: 1.3, jh: 0.58, rough: 0.8 }, 'chMain');
  S('chStep', { kind: 0, tex: 'stone', wall: '#8f9296', jw: 1.9, jh: 0, rough: 0.78 });
  S('chRail', { kind: 0, tex: 'stucco', wall: '#8b6b35', metal: 0.75, rough: 0.35, grit: 0.4 });
  S('chLid', { kind: 0, tex: 'tar', wall: '#77756f', top: 1 });

  // its outline, and how many windows each wall has (the front between the wings is drawn by itself)
  var B = [-33.4, -30.1, -9.5, -30.1, -9.5, -33.5, 8.8, -33.5, 8.8, -30.1, 33, -30.1, 33, 2.2, 21.2, 2.2, 21.2, -4.6, -21.3, -4.6, -21.3, 2.2, -33.4, 2.2];
  var N = [[7, 0.7], [0], [5, 1.6], [0], [7, 0.7], [9, 1.3], [3, 1.5], [1, 1.8], null, [1, 1.8], [3, 1.5], [9, 1.3]];
  function centre(k) { k.at(AT[0], AT[1], AT[2]); k.flood = ['#ffefd0', 0.5, 0.7, 0, 40]; }
  // one stretch of wall from its right end to its left (as walls go), all floors of it
  function bay(k, x0, z0, x1, z1, n, e, mid) {
    var o = function (s) { return n ? { n: n, e: e, fl: 1, v0: s } : { plain: true }; };
    if (!mid) k.wall(x0, z0, x1, z1, 0, F1, 'chFoot', o(0)); k.wall(x0, z0, x1, z1, F1, F2, mid ? 'chDoor' : 'chMain', o(F1)); k.wall(x0, z0, x1, z1, F2, CO + 0.4, mid ? 'chGreat' : 'chUp', o(F2 + 0.1));
  }
  // round the head of an opening: a band w wide on the wall that faces the way (dx, dz) is walked, standing out by d
  function hood(k, x, z, yaw, y, r, w, d, s) {
    var P = [], i, n = 6, a; for (i = 0; i <= n; i++) { a = PI - PI * i / n; P.push(Math.cos(a) * (r + w), Math.sin(a) * (r + w)); } for (i = n; i >= 0; i--) { a = PI - PI * i / n; P.push(Math.cos(a) * r, Math.sin(a) * r); }
    var c = Math.cos(yaw), q = Math.sin(yaw), X = x + q * d, Z = z + c * d; k.face(X, Z, X + c, Z - q, y, P, [], s, { deep: d }); return k;
  }
  // a garland under a sill's worth of wall: hangs from two knots, h2 deep
  function swag(k, x, z, yaw, y, w, h2) {
    var c = Math.cos(yaw), q = Math.sin(yaw), P = [], i, t; for (i = 0; i <= 4; i++) { t = i / 2 - 1; P.push([x + c * t * w / 2 + q * 0.1, y - h2 * (1 - t * t), z - q * t * w / 2 + c * 0.1]); }
    k.tube(P, [0.05, 0.095, 0.11, 0.095, 0.05], 4, 'chP'); [-1, 1].forEach(function (s) { var X = x + c * s * w / 2 + q * 0.07, Z = z - q * s * w / 2 + c * 0.07; k.tube([[X, y + 0.12, Z], [X, y - h2 * 0.9, Z]], [0.1, 0.05], 4, 'chP'); });
  }
  function pilaster(k, x, z, yaw, w, y0, y1) {
    var c = Math.cos(yaw), q = Math.sin(yaw), p = function (d) { return [x + q * d, z + c * d]; }, a = p(0.09), b = p(0.13), o = { yaw: yaw, plain: true, top: null };
    k.box(a[0], a[1], w, 0.22, y0 + 0.3, y1 - 0.62, 'chP', o); k.box(b[0], b[1], w * 1.18, 0.34, y0, y0 + 0.3, 'chP', { yaw: yaw, plain: true }); k.box(b[0], b[1], w * 1.1, 0.3, y1 - 0.62, y1 - 0.14, 'chP', o); k.box(b[0], b[1], w * 1.32, 0.44, y1 - 0.14, y1, 'chP', { yaw: yaw, plain: true, under: true });
  }

  L.add('cityHall', { local: true, x: 922, z: 5224, near: 200, cut: [[922.5, 5224.5, 3]],
    shell: function (k) {
      var i, n = B.length / 2, x = CX; centre(k);
      for (i = 0; i < n; i++) { var j = (i + 1) % n, q = N[i]; if (q) bay(k, B[i * 2], B[i * 2 + 1], B[j * 2], B[j * 2 + 1], q[0], q[1]); }
      bay(k, 21.2, -4.6, 8.7, -4.6, 4, 0.35); bay(k, 8.7, -4.6, -9.5, -4.6, 5, 1.5, true); bay(k, -9.5, -4.6, -21.3, -4.6, 4, 0.35);
      k.cornice(B, F2 - 0.2, [[0, 0], [0.16, 0.08], [0.16, 0.42], [0.24, 0.5], [0, 0.56]], 'chP');
      k.cornice(B, CO, [[0, 0], [0.08, 0.02], [0.08, 0.42], [0.2, 0.5], [0.62, 0.62], [0.7, 0.9], [0.62, 0.98], [0, 1.05]], 'chP');
      // the parapet: solid over the recesses and the back, an open balustrade on the wings (its small posts come with the detail)
      var A = L.grow(B, -0.12), I = L.grow(B, -0.5); k.cap(I, 15.7, 'chLid');
      for (i = 0; i < n; i++) { var j2 = (i + 1) % n, open = i >= 5 && i !== 8; k.far(open); k.wall(A[i * 2], A[i * 2 + 1], A[j2 * 2], A[j2 * 2 + 1], 15.3, TOP - 0.2, 'chP'); k.wall(I[j2 * 2], I[j2 * 2 + 1], I[i * 2], I[i * 2 + 1], 15.3, TOP - 0.2, 'chP'); k.far(false); }
      k.cornice(A, TOP - 0.22, [[0, 0], [0.12, 0.05], [0.12, 0.2], [0, 0.22], [-0.42, 0.22], [-0.52, 0.18], [-0.52, 0.02], [-0.38, 0]], 'chP');
      // the attic over the middle, with its chimneys and the skylight over the great stair
      var M = [-9.5, -33.5, 8.7, -33.5, 8.7, -4.6, -9.5, -4.6]; k.prism(M, 15.3, 19.35, 'chAttic', { each: function (e, x0, z0, x1, z1) { return Math.abs(z0 - z1) < 0.1 ? { n: 5, e: 1.5, fl: 1 } : { n: 7, e: 1.5, fl: 1 }; } });
      k.cornice(M, 19.2, [[0, 0], [0.1, 0.05], [0.1, 0.2], [0.42, 0.34], [0.48, 0.55], [0, 0.6], [0, 0.95], [-0.45, 0.95], [-0.45, 0.3]], 'chP'); k.cap(L.grow(M, -0.4), 19.5, 'chLid');
      k.box(-8.3, -8.6, 1.0, 1.9, 19.4, 22.3, 'chP', { plain: true }); k.box(7.5, -8.6, 1.0, 1.9, 19.4, 22.3, 'chP', { plain: true }); k.cornice(k.rect(-8.8, -9.55, -7.8, -7.65), 21.8, [[0, 0], [0.14, 0.08], [0.14, 0.24], [0, 0.3]], 'chP'); k.cornice(k.rect(7, -9.55, 8, -7.65), 21.8, [[0, 0], [0.14, 0.08], [0.14, 0.24], [0, 0.3]], 'chP');
      k.box(-0.3, -21.4, 5.4, 5.8, 19.4, 21.6, 'chP', { plain: true }); k.pyr(-0.3, -21.4, [[2.6, 21.6], [0.3, 23.1], [0, 23.2]], 'slate');
      // the cupola: its foot, the room of the clocks with a pair of columns at each corner, the drum, the dome, Justice
      k.box(x, UZ, 6.8, 6.8, 19.4, 22.1, 'chP', { plain: true }); k.box(x, UZ, 6.1, 6.1, 22.1, 23.9, 'chP', { plain: true }); k.cornice(k.rect(x - 3.4, UZ - 3.4, x + 3.4, UZ + 3.4), 21.9, [[0, 0], [0.12, 0.05], [0.12, 0.2], [0, 0.24]], 'chP');
      var h = 2.35, g = 1.15, O = [-h + g, -h, h - g, -h, h, -h + g, h, h - g, h - g, h, -h + g, h, -h, h - g, -h, -h + g].map(function (v, m) { return v + (m % 2 ? UZ : x); }); k.prism(O, 23.9, 30, 'chP', { plain: true });
      var W = [-3.35, -1.75, -2.85, -2.45, -2.45, -2.85, -1.75, -3.35], c; O = []; for (c = 0; c < 4; c++) for (i = 0; i < 4; i++) { var a = W[i * 2], b = W[i * 2 + 1]; O.push((c === 0 ? a : c === 1 ? -b : c === 2 ? -a : b) + x, (c === 0 ? b : c === 1 ? a : c === 2 ? -b : -a) + UZ); }
      O = L.wound(O); k.prism(O, 29.7, 30.5, 'chP', { plain: true }); k.cap(O, 29.7, 'chP', { down: true }); k.cornice(O, 30.4, [[0, 0], [0.1, 0.05], [0.36, 0.3], [0.4, 0.5], [0, 0.6]], 'chP'); k.cap(O, 30.95, 'chP');
      for (c = 0; c < 4; c++) { var t = PI / 4 + c * PI / 2, u = Math.sin(t), v = Math.cos(t); k.box(x + u * 3.25, UZ + v * 3.25, 2.1, 1.0, 23.9, 24.5, 'chP', { yaw: t, plain: true }); [-0.62, 0.62].forEach(function (s) { k.lathe(x + u * 3.3 + v * s, UZ + v * 3.3 - u * s, [[0.42, 24.5], [0.4, 24.7], [0.32, 24.8], [0.27, 29.0], [0.4, 29.4], [0.42, 29.7]], 8, 'chP'); }); k.lathe(x + u * 3.2, UZ + v * 3.2, [[0.3, 31], [0.16, 31.2], [0.42, 31.7], [0.3, 32], [0.1, 32.3], [0, 32.45]], 7, 'chP'); }
      k.lathe(x, UZ, [[2.75, 30.95], [2.75, 31.3], [2.5, 31.4], [2.5, 32.7], [2.72, 32.85], [2.72, 33.1], [2.45, 33.15]], 20, 'chP'); k.dome(x, UZ, 2.42, 33.1, 2.5, 20, 'chP'); k.lathe(x, UZ, [[0.75, 35.4], [0.75, 35.7], [0.5, 35.8], [0.5, 36.5], [0.66, 36.6], [0.66, 36.8], [0, 36.8]], 10, 'chP'); k.figure(x, 36.8, UZ, 2.7, 'chP', { arm: [1.25, 0.95] });
      // the portico, its terrace and the flight of steps before it, until the finer ones are there
      k.box(CX, -2.7, 30, 3.8, 0, F1, 'chFoot', { plain: true, top: 'chStep' }); k.box(CX, -2.6, 18.6, 4, 7.05, 7.98, 'chP', { plain: true, top: 'chStep', under: true }); k.cornice(k.rect(CX - 9.3, -4.6, CX + 9.3, -0.6), 7.5, [[0, 0], [0.1, 0.06], [0.42, 0.28], [0.46, 0.46], [0, 0.52]], 'chP');
      k.far(true); k.box(CX, -1.1, 18.4, 0.6, F1, 7.05, 'chP', { plain: true }); for (i = 0; i < 4; i++) k.box(CX, -0.35 + i * 0.95, 30, 0.95, 0, F1 * (4 - i) / 4.6, 'chStep', { plain: true }); k.far(false);
      // what stops you: the house, the attic, the wings, the terrace with its columns and the balcony over it
      k.hard(-0.2, -17.35, 66.4, 25.5, 0, TOP); k.hard(-0.35, -31.8, 18.3, 3.4, 0, 19.5); k.hard(CX, -19, 18.2, 28.8, TOP, 19.5); k.hard(-27.35, -1.2, 12.1, 6.8, 0, TOP); k.hard(27.1, -1.2, 11.8, 6.8, 0, TOP); k.hard(CX, -2.7, 30, 3.8, 0, F1); k.hard(CX, -2.6, 18.6, 4, 7.05, 7.98); k.hard(CX, UZ, 6.8, 6.8, 19.5, 30.9);
      COLS.forEach(function (p) { k.hard(CX + p, -1.15, 0.8, 0.8, F1, 7.05); });
    },
    detail: [
      function (k) {   // the portico: steps, columns, doors' heads, the balcony
        centre(k); k.climb(CX, -0.8, 30, F1, 14, 'chStep', 0.27); COLS.forEach(function (p) { k.column(CX + p, -1.15, 0.33, F1, 7.05, 'chP', { order: 2, n: 12 }); });
        COLS.forEach(function (p) { pilaster(k, CX + p, -4.6, 0, 0.62, F1, 7.05); }); for (var i = 0; i < 5; i++) hood(k, CX + (i - 2) * 3.04, -4.6, 0, F1 + 0.02 + 4.1 - 0.85, 0.87, 0.2, 0.12, 'chP');
        rail(k, CX - 9, -0.85, CX + 9, -0.85, 7.98, 8.95, [-9, -7.5, -4.5, -1.5, 1.5, 4.5, 7.5, 9].map(function (v) { return v + 9; })); rail(k, CX - 9, -4.4, CX - 9, -0.85, 7.98, 8.95, [0]); rail(k, CX + 9, -4.4, CX + 9, -0.85, 7.98, 8.95, [0]);
        [-3, 3, -9.2, 9.2].forEach(function (p) { k.tube([[CX + p, F1 + 0.05, -1.25], [CX + p, F1 + 0.95, -1.2], [CX + p, F1 + 0.95, -0.7], [CX + p, 1.0, 2.95], [CX + p, 0.1, 2.98]], 0.03, 5, 'chRail'); k.tube([[CX + p, F1 + 0.5, -0.7], [CX + p, 0.55, 2.95]], 0.02, 4, 'chRail'); });
      },
      function (k) {   // the great windows over it, the attic, the garlands and the heads of the round windows
        centre(k); var i, s; COLS.forEach(function (p) { k.lathe(CX + p, -4.6, [[0.42, F2 + 0.35], [0.4, F2 + 0.6], [0.3, F2 + 0.7], [0.26, CO - 0.7], [0.42, CO - 0.15], [0.44, CO]], 6, 'chP', { a0: -PI / 2, a1: PI / 2 }); });
        for (i = 0; i < 5; i++) hood(k, CX + (i - 2) * 3.04, -4.6, 0, F2 + 0.1 + 0.35 + 4.7 - 1.02, 1.04, 0.2, 0.12, 'chP'); [-9, -7.6, -4.55, -1.5, 1.5, 4.55, 7.6, 9].forEach(function (p) { k.box(CX + p * 0.985, -4.5, 0.7, 0.24, 15.9, 19.2, 'chP', { plain: true, top: null }); });
        for (s = -1; s < 2; s += 2) for (i = 0; i < 4; i++) { var x = s < 0 ? -21.3 + 0.35 + (i + 0.5) * 2.775 : 8.7 + 0.35 + (i + 0.5) * 2.95; hood(k, x, -4.6, 0, F1 + 1.15 + 3.75 - 0.7, 0.72, 0.17, 0.1, 'chP'); k.box(x, -4.55, 1.7, 0.16, F2 + 4.75, F2 + 5.8, 'chP', { plain: true }); swag(k, x, -4.47, 0, F2 + 5.55, 1.2, 0.42); k.box(x, -4.5, 1.7, 0.3, F2 + 0.82, F2 + 0.98, 'chP', { plain: true }); }
      },
      wing(-27.35, 12.1, -1), wing(27.1, 11.8, 1),
      function (k) {   // small blocks under the main cornice, all along what the park sees; the clocks
        centre(k); var i, a; for (i = 6; i < 11; i++) { var j = (i + 1) % 12, x0 = B[i * 2], z0 = B[i * 2 + 1], dx = B[j * 2] - x0, dz = B[j * 2 + 1] - z0, l = Math.hypot(dx, dz), n = Math.round(l / 0.8); dx /= l; dz /= l; for (a = 0; a < n; a++) { var d = (a + 0.5) * l / n; k.box(x0 + dx * d + dz * 0.3, z0 + dz * d - dx * 0.3, 0.26, 0.42, CO + 0.44, CO + 0.6, 'chP', { yaw: Math.atan2(dz, -dx), plain: true, top: null, under: true }); } }
        for (i = 0; i < 4; i++) {
          var t = i * PI / 2, sn = Math.sin(t), cs = Math.cos(t), m = Math.cos(AT[2]), q = Math.sin(AT[2]), lx = CX + sn * 2.35, lz = UZ + cs * 2.35; k.at(AT[0] + lx * m + lz * q, AT[1] - lx * q + lz * m, AT[2] + t);
          k.face(-0.95, 0.06, 0.95, 0.06, 24.6, k.arch(0.95, 0, 1.5, 3.9, 10), [], 'sash', {}); k.clock(0, 28.1, 0.1, 0.72, 'chP'); hood(k, 0, 0, 0, 28.5, 0.75, 0.2, 0.16, 'chP'); [-0.86, 0.86].forEach(function (p) { k.box(p, 0.08, 0.2, 0.16, 24.6, 28.5, 'chP', { plain: true }); }); rail(k, -0.72, 0.18, 0.72, 0.18, 24.5, 25.3, []);
        }
        centre(k); for (i = 0; i < 8; i++) { a = (i + 0.5) * PI / 4; swag(k, CX + Math.sin(a) * 2.5, UZ + Math.cos(a) * 2.5, a, 32.45, 1.2, 0.4); }
        var h = 36.8 + 2.7 * 0.78; k.tube([[CX + 0.95, h - 0.5, UZ + 0.2], [CX + 0.95, h + 0.75, UZ + 0.25]], 0.04, 5, 'chP'); k.tube([[CX - 1.3, h + 0.15, UZ + 0.2], [CX - 0.6, h + 0.15, UZ + 0.2]], 0.03, 5, 'chP'); [-1.3, -0.6].forEach(function (p) { k.lathe(CX + p, UZ + 0.2, [[0, h - 0.45], [0.17, h - 0.36], [0.02, h + 0.14]], 6, 'chP'); });
        k.flagpole(-27.3, 15.7, -1.5, 12); k.flagpole(CX - 6.4, 19.5, -6, 9); k.flagpole(CX + 6.4, 19.5, -6, 9);
      }
    ]
  });

  // where the portico's columns stand: single ones between the doors, two at each end
  var COLS = [-8.7, -7.55, -4.55, -1.52, 1.52, 4.55, 7.55, 8.7];
  // a balustrade from (x0, z0) to (x1, z1): foot rail, posts at the given places (metres from the start), small turned pillars, top rail
  function rail(k, x0, z0, x1, z1, y0, y1, posts, gap) {
    var dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), h = y1 - y0, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, n = Math.max(1, Math.round(l / (gap || 0.36))), i, d; dx /= l; dz /= l;
    k.box(xm, zm, l, 0.3, y0, y0 + h * 0.16, 'chP', { yaw: yaw, plain: true }); k.box(xm, zm, l, 0.34, y1 - h * 0.15, y1, 'chP', { yaw: yaw, plain: true, under: true }); posts.forEach(function (p) { k.box(x0 + dx * p, z0 + dz * p, 0.62, 0.36, y0, y1 + 0.04, 'chP', { yaw: yaw, plain: true }); });
    for (i = 0; i < n; i++) { d = (i + 0.5) * l / n; if (!posts.some(function (p) { return Math.abs(p - d) < 0.42; })) k.lathe(x0 + dx * d, z0 + dz * d, [[0.06, y0 + h * 0.16], [0.105, y0 + h * 0.36], [0.05, y1 - h * 0.15]], 4, 'chP'); }
  }
  // one wing: pilasters in pairs at its corners, blind arches over the upper windows with a garland in each, the balustrade on top. q: which side of the house
  function wing(xm, w, q) {
    return function (k) {
      centre(k); var x0 = xm - w / 2, x1 = xm + w / 2, b = (w - 3) / 3, i, z; [0.45, 1.3, 1.5 + b, 1.5 + 2 * b, w - 1.3, w - 0.45].forEach(function (p) { pilaster(k, x0 + p, 2.2, 0, 0.56, F2 + 0.4, CO); });
      for (i = 0; i < 3; i++) { var x = x0 + 1.5 + (i + 0.5) * b; hood(k, x, 2.2, 0, F1 + 1.15 + 3.75 - 0.7, 0.72, 0.17, 0.1, 'chP'); hood(k, x, 2.2, 0, F2 + 4.55, 1.0, 0.18, 0.1, 'chP'); swag(k, x, 2.28, 0, F2 + 5.15, 1.0, 0.32); k.box(x, 2.3, 1.7, 0.3, F2 + 0.82, F2 + 0.98, 'chP', { plain: true }); }
      // its two long sides: toward the other wing, and out to the street
      var inn = q < 0 ? x1 : x0, out = q < 0 ? x0 : x1, yi = q < 0 ? PI / 2 : -PI / 2, yo = -yi; hood(k, inn, -1.2, yi, F1 + 1.15 + 3.75 - 0.7, 0.72, 0.17, 0.1, 'chP'); hood(k, inn, -1.2, yi, F2 + 4.55, 1.0, 0.18, 0.1, 'chP'); swag(k, inn + Math.sin(yi) * 0.08, -1.2, yi, F2 + 5.15, 1.0, 0.32); [-3.9, 1.5].forEach(function (p) { pilaster(k, inn, p, yi, 0.56, F2 + 0.4, CO); });
      for (i = 0; i < 9; i++) { z = 2.2 - 1.3 - (i + 0.5) * 29.7 / 9; hood(k, out, z, yo, F1 + 1.15 + 3.75 - 0.7, 0.72, 0.17, 0.1, 'chP'); if (i % 3 === 0) pilaster(k, out, z + 1.65, yo, 0.56, F2 + 0.4, CO); }
      var X0 = x0 + 0.3, X1 = x1 - 0.3; rail(k, X0, 1.9, X1, 1.9, 15.25, TOP - 0.2, [0.1, 0.9 + b, 0.9 + 2 * b, w - 0.7]); rail(k, inn - Math.sin(yi) * 0.3, -4.6, inn - Math.sin(yi) * 0.3, 1.9, 15.25, TOP - 0.2, [0.2, 3.2]);
      var P = []; for (i = 0; i <= 9; i++) P.push(i * 31.7 / 9); rail(k, out - Math.sin(yo) * 0.3, -29.8, out - Math.sin(yo) * 0.3, 1.9, 15.25, TOP - 0.2, P, 0.62);
    };
  }
})();
