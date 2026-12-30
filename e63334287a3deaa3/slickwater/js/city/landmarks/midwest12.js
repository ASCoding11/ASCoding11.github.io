/*
 * The newest towers round Hudson Yards and on Sixth Avenue: 55 Hudson Yards (2018), 70 Hudson Yards (going up: half its height at the end of 2026), the 239 m tower at Sixth and 37th
 * (2026), Hudson Commons on Ninth (2020), the hotel with the rippling front in 33rd Street (2021). Outlines and heights: the City's model; what they are made of was read as facts in public
 * descriptions (credits/landmarks.md). All but 70 Hudson Yards are `local`: from afar the City's own house, which has the same shape, stands in for them.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, PI = Math.PI, P0 = { plain: true };
  function R(x0, z0, x1, z1) { return L.wound([x0, z0, x1, z0, x1, z1, x0, z1]); }
  function at(c, P) { return L.wound(P.map(function (v, i) { return c[i & 1] + v / 10; })); }
  function rail(k, P, y) { k.cornice(P, y, [[-0.35, 0], [-0.35, 1.15], [-0.4, 1.15], [-0.4, 0]], 'nyRail'); }
  // a wall that carries, walked on top
  function up(k, P, y0, y1, s, o, cap) { V.hard(k, P, y0, y1); k.prism(P, y0, y1, s, o || {}); k.cap(P, y1, cap || 'gravel'); }
  S('nyRail', { kind: 0, tex: 'stucco', wall: '#a9bcc4', rough: 0.15, metal: 0.4, grit: 0 }); S('nyDark', { kind: 0, tex: 'stucco', wall: '#24282b', rough: 0.4, metal: 0.4 });

  // ------------------------------------------------------------------ 55 Hudson Yards: a deep grid of dull dark metal like an iron front in SoHo; one floor to a window below, two above
  S('h55', { kind: 1, bay: 3.05, fh: 4.3, w: 2.3, h: 3.45, sill: 0.45, n: 1, dep: 0.55, fr: 0.12, px: 1, py: 1, tex: 'stucco', wall: '#5d5f60', mu: '#46494b', metal: 0.45, rough: 0.55, grit: 0.35, gl: '#a9bcc6', f0: 0.2, bl: 0.12, e: 0 });
  S('h55t', { bay: 3.05, fh: 8.7, w: 2.45, h: 7.9, sill: 0.4, dep: 0.5 }, 'h55'); S('h55P', { kind: 0 }, 'h55'); S('h55g', { kind: 1, bay: 3.05, fh: 8, w: 2.9, h: 7.4, sill: 0.1, dep: 0.1, fr: 0.05, lit: 4, gl: '#e6eff2' }, 'h55');
  L.add('hudson55', { local: true, x: -1052, z: 926, near: 210, high: 60, cut: [[-1047.8, 927.5, 2]],
    shell: function (k) {
      var c = [-1047.8, 927.5], A = at(c, [-352, -325, -352, 255, 267, 255, 148, 141, 148, -274, 267, -325]), T = at(c, [-292, -275, 147, -275, 147, 210, -292, 210]);
      V.hard(k, A, 0, 43); k.prism(A, 0, 8, 'h55g', { fl: 1 }); k.prism(A, 8, 43, 'h55', { fl: 8 }); k.cap(A, 43, 'gravel'); k.cornice(A, 43, [[0, -0.5], [0.3, -0.5], [0.3, 0.5], [-0.5, 0.5]], 'h55P'); rail(k, A, 43.4);
      up(k, T, 43, 226, 'h55t', { fl: 21 }); k.cornice(T, 225.6, [[0, 0], [0.3, 0], [0.3, 1.6], [-0.6, 1.6]], 'h55P'); k.prism(at(c, [-272, -255, 127, -255, 127, 190, -272, 190]), 226, 237.6, 'mwLouvre', { top: 'gravel' });
      // terraces two floors high cut into the east and the west side
      [[14.72, PI / 2, 0, 95.2], [14.72, PI / 2, 9.2, 156.2], [-29.2, -PI / 2, -9.2, 121.3], [-29.2, -PI / 2, 3, 182.2]].forEach(function (t) { k.at(c[0] + t[0], c[1] - 3.2, t[1]); k.quad([t[2] - 5.6, t[3], 0.1], [t[2] + 5.6, t[3], 0.1], [t[2] + 5.6, t[3] + 8.1, 0.1], [t[2] - 5.6, t[3] + 8.1, 0.1], 'nyDark', P0); k.box(t[2], 0.1, 11.4, 0.2, t[3], t[3] + 1.2, 'nyRail', P0); k.at(); });
    },
    detail: function (k) {   // the metal between the windows stands out in steps, on the podium where you walk past it
      var c = [-1047.8, 927.5]; [[-4.25, 25.5, 0, 61.9], [-4.25, -32.5, PI, 61.9], [-35.2, -3.5, -PI / 2, 58]].forEach(function (f) { k.at(c[0] + f[0], c[1] + f[1], f[2]); var n = Math.round(f[3] / 3.05), w = f[3] / n, i; for (i = 0; i <= n; i++) k.box(-f[3] / 2 + i * w, 0.2, 0.34, 0.4, 0, 43, 'h55P', P0); for (i = 0; i <= 8; i++) k.box(0, 0.14, f[3], 0.28, 7.8 + i * 4.375, 8.15 + i * 4.375, 'h55P', { plain: true, under: true }); });
      k.at(c[0] - 4, c[1] + 25.5, 0); k.box(0, 2, 14, 4, 5.2, 5.6, 'nyDark', { under: true }); [-4, 0, 4].forEach(function (x) { k.quad([x - 1.5, 0.05, 0.5], [x + 1.5, 0.05, 0.5], [x + 1.5, 3.2, 0.5], [x - 1.5, 3.2, 0.5], 'door'); }); k.at();
    } });

  // ------------------------------------------------------------------ 70 Hudson Yards, 35th to 36th: glass on the foot, great steel beams over it, then bare floors round a core, two cranes
  S('h70g', { kind: 1, bay: 1.55, fh: 4.4, w: 1.48, h: 3.7, sill: 0.35, n: 1, dep: 0.05, fr: 0.04, px: 1, py: 1, tex: 'stucco', wall: '#87939a', mu: '#78848b', metal: 0.6, rough: 0.25, gl: '#c3d6e2', f0: 0.28, bl: 0.05, e: 0 }); S('h70s', { kind: 0, tex: 'stucco', wall: '#8e3f2c', rough: 0.85, grit: 0.5 }); S('h70c', { kind: 0, tex: 'stucco', wall: '#86827a', rough: 0.95 }); S('h70y', { kind: 0, tex: 'stucco', wall: '#c9a23a', rough: 0.6, grit: 0.4 }); S('h70n', { kind: 0, tex: 'stucco', wall: '#b8562a', rough: 0.95, grit: 0.3 });
  L.add('hudson70', { x: -910, z: 754, near: 230, high: 60, cut: [[-910, 754, 2]],
    shell: function (k) {
      var c = [-910, 754], A = at(c, [-302, -299, 392, -299, 394, 0, 245, 0, 242, 304, -302, 304]), i, y, F = 4.4, n = 19;
      V.hard(k, A, 0, 36); k.prism(A, 0, 8, 'mwLobby', { t: 0.4 }); k.prism(A, 8, 34.4, 'h70g', { fl: 6 }); k.prism(A, 34.4, 36, 'h70c'); k.cap(A, 36, 'gravel');
      k.at(c[0], c[1], 0); [-24, -12, 0, 12, 24].forEach(function (z) { k.box(0, z, 50, 1.3, 36, 39, 'h70s', { under: true }); });
      for (i = 0; i <= n; i++) { y = 39.4 + i * F; k.box(0, 0, 50, 53, y - 0.4, y, 'h70c', { under: true }); }
      for (i = 0; i < 6; i++) [-26, 26].forEach(function (z) { k.box(-24 + i * 9.6, z, 0.7, 0.7, 39, 39.4 + n * F + (i % 2 ? 4.2 : 0), 'h70s', P0); }); for (i = 1; i < 5; i++) [-24.4, 24.4].forEach(function (x) { k.box(x, -26 + i * 10.4, 0.7, 0.7, 39, 39.4 + n * F + (i % 2 ? 0 : 4.2), 'h70s', P0); });
      k.box(0, 0, 26, 17, 36, 134, 'h70c'); k.box(0, 0, 27, 18, 128, 133, 'h70y', { plain: true, under: true });
      // glass has got six floors up, nets hang where the men work
      var B = R(c[0] - 25.1, c[1] - 26.6, c[0] + 25.1, c[1] + 26.6); k.at(); k.prism(B, 39.4, 39.4 + 6 * F, 'h70g', { fl: 6 }); k.prism(R(c[0] - 25.1, c[1] - 26.6, c[0] + 25.1, c[1] + 26.6), 39.4 + 16 * F, 39.4 + 17.4 * F, 'h70n', P0); V.hard(k, B, 36, 39.4 + n * F);
      k.at(c[0], c[1], 0); [[-29, 10, 1, 150], [28.5, -12, -1, 164]].forEach(function (t) { var x = t[0], z = t[1], s = t[2], h = t[3]; k.box(x, z, 2, 2, t[2] > 0 ? 36 : 0, h, 'h70y'); k.box(x, z, 3.4, 5, h, h + 2.6, 'h70y'); k.box(x, z - s * 6, 2.8, 7, h + 0.4, h + 3, 'h70c'); k.tube([[x, h + 2, z + s * 1.5], [x + s * 6, h + 30, z + s * 30]], 0.6, 4, 'h70y'); k.tube([[x, h + 2, z - s * 3], [x, h + 11, z - s]], 0.25, 4, 'h70y'); k.tube([[x, h + 11, z - s], [x + s * 6, h + 30, z + s * 30]], 0.07, 3, 'h70y'); k.tube([[x + s * 6, h + 30, z + s * 30], [x + s * 6, h - 24, z + s * 30]], 0.06, 3, 'h70y'); }); k.at();
    },
    detail: function (k) {
      var c = [-910, 754], i, j, y; k.at(c[0], c[1], 0);
      for (i = 6; i < 19; i++) { y = 39.4 + i * 4.4; [0.55, 1.1].forEach(function (h) { [-26.4, 26.4].forEach(function (z) { k.box(0, z, 50, 0.05, y + h, y + h + 0.05, 'h70y', P0); }); [-24.9, 24.9].forEach(function (x) { k.box(x, 0, 0.05, 53, y + h, y + h + 0.05, 'h70y', P0); }); }); for (j = 0; j < 4; j++) k.box(-20 + ((i * 7 + j * 11) % 40), -20 + ((i * 5 + j * 13) % 38), 2.4, 1.2, y, y + 0.9, j % 2 ? 'h70c' : 'h70s', P0); }
      // the hoist on 36th Street, the shed over the sidewalk
      for (y = 0; y < 122; y += 3) k.box(8, -31.2, 3.2, 0.12, y, y + 0.14, 'h70y', P0); [6.4, 9.6].forEach(function (x) { k.box(x, -31.2, 0.16, 0.16, 0, 122, 'h70y', P0); }); k.box(8, -32.4, 3, 1.8, 61, 64, 'h70n', P0);
      k.box(-3, 32.4, 54, 3.6, 3.4, 3.9, 'siPly', { under: true }); for (i = 0; i < 10; i++) k.box(-29 + i * 5.8, 34, 0.12, 0.12, 0, 3.4, 'h70c', P0); k.box(-3, 34.1, 54, 0.1, 3.9, 5, 'siPly', P0); k.at();
    } });

  // ------------------------------------------------------------------ Sixth Avenue and 37th Street, the west corner: 70 storeys of champagne glass between pale grey bands, three planted setbacks, stacks of balconies near the top
  S('cas', { kind: 1, bay: 1.52, fh: 3.4, w: 1.44, h: 2.75, sill: 0.3, n: 1, dep: 0.06, fr: 0.04, px: 1, py: 1, tex: 'stucco', wall: '#c9c5bb', mu: '#a89a80', metal: 0.45, rough: 0.3, gl: '#e2cfae', f0: 0.24, bl: 0.25, e: 0 }); S('casP', { kind: 0 }, 'cas'); S('casG', { fh: 7, h: 6.6, sill: 0.1, bay: 2.4, w: 2.3, lit: 4, bl: 0 }, 'cas');
  L.add('sixth989', { local: true, x: 243, z: 660, near: 190, high: 60, cut: [[250.3, 649.5, 2]],
    shell: function (k) {
      var c = [250.3, 649.5], A = at(c, [-240, 262, 76, 263, 77, -49, -127, -49, -118, 18, -164, 104, -238, 106]), T = [[-235, 109, -235, 260, -3, 260, 53, 241, 73, 185, 63, -5, 22, -43, -119, -35, -118, 18, -167, 109], [-230, 114, -230, 255, -4, 255, 49, 237, 66, 184, 56, -3, 20, -38, -116, -30, -116, 13, -169, 114], [-225, 119, -225, 250, -5, 250, 44, 233, 59, 183, 52, 0, 18, -33, -111, -26, -111, 14, -167, 119], [-220, 124, -220, 245, -5, 245, 40, 229, 53, 182, 47, 2, 16, -28, -106, -21, -106, 14, -165, 124]].map(function (p) { return at(c, p); }), Y = [22, 78, 132, 186, 232];
      // the foot opens like a funnel: narrow at the door, as wide as the lot above
      V.hard(k, A, 0, 22); k.prism(L.grow(A, -1.6), 0, 7, 'casG', { fl: 1 }); k.cornice(L.grow(A, -1.6), 7, [[0, 0], [1.6, 5.2]], 'casP'); k.prism(A, 12.2, 22, 'cas', { fl: 3 }); k.cap(A, 22, 'mwDark'); rail(k, A, 22);
      T.forEach(function (P, i) { up(k, P, Y[i], Y[i + 1], 'cas', { fl: Math.round((Y[i + 1] - Y[i]) / 3.4) }, i < 3 ? 'mwDark' : 'gravel'); k.cornice(P, Y[i + 1] - 0.7, [[0, 0], [0.18, 0], [0.18, 0.7], [-0.4, 0.7]], 'casP'); rail(k, P, Y[i + 1]); });
      k.prism(L.grow(T[3], -2.4), 232, 239, 'mwLouvre', { top: 'gravel' });
      for (var i = 0; i < 27; i++) { var y = 135.4 + i * 3.4 + (i > 14 ? 3 : 0); k.box(c[0] - 14, c[1] + 25.6, 5.4, 1.7, y - 0.25, y, 'casP', { plain: true, under: true }); k.box(c[0] - 14, c[1] + 26.4, 5.4, 0.08, y, y + 1.05, 'nyRail', P0); if (i > 5) { k.box(c[0] + 6.2, c[1] + 9, 1.7, 5.4, y - 0.25, y, 'casP', { plain: true, under: true }); k.box(c[0] + 7, c[1] + 9, 0.08, 5.4, y, y + 1.05, 'nyRail', P0); } }
    },
    detail: function (k) { var c = [250.3, 649.5]; k.at(c[0] + 6, c[1] + 11, PI / 2); k.box(0, 1.4, 6.5, 2.8, 4, 4.3, 'nyDark', { under: true }); [-1.4, 1.4].forEach(function (x) { k.quad([x - 1.2, 0.05, 0.12], [x + 1.2, 0.05, 0.12], [x + 1.2, 3.2, 0.12], [x - 1.2, 3.2, 0.12], 'door'); }); k.at(); [[78, 0], [132, 1], [186, 2]].forEach(function (s) { for (var i = 0; i < 7; i++) k.box(c[0] - 18 + i * 3.1, c[1] + 24.6 - s[1] * 0.5, 1.8, 0.6, s[0], s[0] + 1.3 + (i % 3) * 0.3, 'hedge', P0); }); } });

  // ------------------------------------------------------------------ Hudson Commons, Ninth Avenue, 34th to 35th: a warehouse of 1962 with new windows, seventeen storeys of glass set on its roof in 2020
  S('hcB', { kind: 1, bay: 6.1, fh: 5.2, w: 5.2, h: 3.3, sill: 1, n: 3, mw: 0.12, dep: 0.3, fr: 0.06, px: 1, py: 2, tex: 'brick', wall: '#74695f', mu: '#2b2d2f', bl: 0.1, e: 0.4 }); S('hcP', { kind: 0 }, 'hcB'); S('hcT', { kind: 1, bay: 1.52, fh: 4.4, w: 1.46, h: 3.6, sill: 0.4, n: 1, dep: 0.05, fr: 0.04, tex: 'stucco', wall: '#5f6b73', mu: '#77838a', metal: 0.6, rough: 0.25, gl: '#b9ccd8', f0: 0.28, bl: 0.15, e: 0 }); S('hcTP', { kind: 0 }, 'hcT');
  L.add('hudsonCommons', { local: true, x: -600, z: 830, near: 190, high: 60, cut: [[-606.2, 825.2, 1], [-595, 828, 1]],
    shell: function (k) {
      var c = [-606.2, 825.2], A = at(c, [-203, -226, -203, 77, -183, 78, -182, 98, -121, 86, -124, 165, -113, 166, -180, 374, 406, 376, 407, -224]), T = [R(-619.6, 812.4, -575.4, 853.8), R(-617, 814.6, -578, 851.6)];
      V.hard(k, A, 0, 38); k.prism(A, 0, 5.8, 'mwLobby', { t: 0.4 }); k.prism(A, 5.8, 38, 'hcB', { fl: 6, t: 0.8 }); k.cap(A, 38, 'gravel'); k.parapet(A, 38, 1.1, 'hcP', 0.4);
      k.prism(L.grow(T[0], -1.6), 38, 42.4, 'mwLobby', { t: 0.3 }); up(k, T[0], 42.4, 86.4, 'hcT', { fl: 10 }); k.cap(T[0], 42.4, 'mwDark', { down: true }); rail(k, T[0], 86.4); up(k, T[1], 86.4, 121.6, 'hcT', { fl: 8 }); k.prism(L.grow(T[1], -1.2), 121.6, 128, 'mwLouvre', { top: 'gravel' }); V.hard(k, T[0], 38, 42.4);
      [56, 73.6, 95.2, 108.4].forEach(function (y, i) { var P = T[i > 1 ? 1 : 0]; k.cornice(P, y - 0.3, [[0, 0], [0.22, 0], [0.22, 0.5], [0, 0.5]], 'hcTP'); });
    },
    detail: function (k) { k.at(-565.5, 832.5, PI / 2); k.box(0, 1.8, 14, 3.6, 4.6, 5, 'nyDark', { under: true }); [-3, 0, 3].forEach(function (x) { k.quad([x - 1.2, 0.05, 0.12], [x + 1.2, 0.05, 0.12], [x + 1.2, 3, 0.12], [x - 1.2, 3, 0.12], 'door'); }); k.at(); } });

  // ------------------------------------------------------------------ the hotel in 33rd Street: every room has a bay of curved glass, dark granite bends back between them, all the way up
  S('pdG', { kind: 1, bay: 1.2, fh: 3.35, w: 1.16, h: 2.9, sill: 0.15, n: 1, dep: 0.03, fr: 0.03, px: 4, py: 1, tex: 'stucco', wall: '#3c3f42', mu: '#33363a', metal: 0.4, rough: 0.2, gl: '#a8bcc8', f0: 0.26, bl: 0.35, e: 0 }); S('pdS', { kind: 0, tex: 'stone', wall: '#3f4043', rough: 0.35, jw: 1.1, jh: 0.56, grit: 0.4 });
  L.add('rippleHotel', { local: true, x: -699.6, z: 1001.5, near: 170, high: 45, cut: [[-701.8, 990.7, 1]],
    shell: function (k) {
      var C = [[-710.6, 976.3], [-689, 976.3], [-688.3, 1022], [-692, 1026.6], [-710.4, 1026.4]], P = [], K = [], G = {}, i;
      // round the outline: in each bay four panes of a bow, then a hollow of stone
      C.forEach(function (a, q) { var b = C[(q + 1) % C.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 5.1)), ux = dx / l, uz = dz / l, nx = uz, nz = -ux, w = l / n; if (l < 7) { P.push(a[0], a[1]); K.push(1); return; } for (var j = 0; j < n; j++) [[0.1, 0], [0.24, 0.62], [0.41, 0.9], [0.59, 0.9], [0.76, 0.62], [0.9, 0]].forEach(function (t, h) { var u = (j + t[0]) * w; P.push(a[0] + ux * u + nx * t[1], a[1] + uz * u + nz * t[1]); K.push(h === 5 ? 1 : 0); }); });
      for (i = 0; i < K.length; i++) G[P[i * 2].toFixed(2) + ',' + P[i * 2 + 1].toFixed(2)] = K[i];
      // (the kit may turn the outline round: a side is stone when it starts, or ends, at a pane's last corner)
      var each = function (i, x0, z0, x1, z1) { var a = G[x0.toFixed(2) + ',' + z0.toFixed(2)], l = Math.hypot(x1 - x0, z1 - z0), b = G[x1.toFixed(2) + ',' + z1.toFixed(2)]; return (a || b) && l > 0.8 && Math.abs(l - 1.02) < 0.1 || l > 3 ? { s: 'pdS', plain: true } : null; };
      var B = L.wound([].concat.apply([], C)); V.hard(k, B, 0, 72.6); k.prism(L.grow(B, -0.5), 0, 5.4, 'mwLobby', { t: 0.3 }); k.cap(P, 5.4, 'pdS', { down: true }); k.prism(P, 5.4, 72.6, 'pdG', { each: each, fl: 20 }); k.cap(P, 72.6, 'gravel'); k.cornice(P, 72.6, [[0, -0.5], [0.12, -0.5], [0.12, 0.7], [-0.4, 0.7]], 'pdS'); k.prism(L.grow(B, -2.4), 72.6, 76.6, 'mwLouvre', { top: 'gravel' });
    },
    detail: function (k) { k.at(-699.8, 976.3, PI); k.box(0, 1.8, 7, 3.6, 4, 4.3, 'nyDark', { under: true }); [-1.3, 1.3].forEach(function (x) { k.quad([x - 1.1, 0.05, 0.2], [x + 1.1, 0.05, 0.2], [x + 1.1, 3, 0.2], [x - 1.1, 3, 0.2], 'door'); }); k.at(); } });
})();
