/*
 * Tenth and Eleventh Avenue, 48th to 59th Street: the big ones that stand by themselves. Mercedes House (2012), a wall of flats that climbs in a Z from eight floors to thirty; the old
 * high school of 1903 (Haaren Hall) and the college's new glass house behind it, a lawn on the roof between them; the telephone company's tower without windows (1964); a stone tower by
 * a Portuguese architect (2019); the Helena (2005); the broadcast centre; the car dealers' houses; the trades school of the twenties.
 * Outlines and heights: the City's tiles. Steps, gables, fins, lawns, the glass wedge: the laser scan of 2017 (tools/photos/scan.py) and the aerial photos of 2022 to 2024 (air.py).
 * Wall colours: as measured in those flights where they are (js/city/walls.js). Windows, doors, signs and what is under the gables are our guess.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, D = L.D, S = L.style, PI = Math.PI, P0 = { plain: true };
  function turn(P, c) { var Q = [], i; for (i = 0; i < P.length; i += 2) Q.push(c[0] + P[i] / 10, c[1] + P[i + 1] / 10); return L.wound(Q); }
  function R(a, b, c, d) { return L.wound([a, b, c, b, c, d, a, d]); }
  // levels [y0, y1, outline] in decimetres from c; sh: the street floor's style and height
  function mass(k, c, lv, s, sh, fh, trim, o) {
    o = o || {}; lv.forEach(function (l) { var P = turn(l[2], c), y0 = l[0]; V.hard(k, P, l[0], l[1]); if (!y0 && sh) { k.prism(P, 0, sh[1], sh[0], { fl: 1, e: 0 }); y0 = sh[1]; } k.prism(P, y0, l[1], s, { fl: Math.max(1, Math.round((l[1] - y0) / fh)) }); k.cap(P, l[1], 'gravel'); k.parapet(P, l[1], o.par || 1, trim, 0.3); });
  }
  // stand on the street side from a to b (left and right end as seen from the street): x runs along it, z out of it
  function on(k, a, b, fn) { var l = V.front(k, a, b); fn(l); k.at(); }
  S('nxShop', { kind: 1, bay: 5, fh: 5, w: 4.7, h: 4.3, sill: 0.25, n: 2, mw: 0.08, dep: 0.25, fr: 0.07, tex: 'stucco', wall: '#8f9292', mu: '#3a3d40', bl: 0, lit: 3, e: 0 });

  // ------------------------------------------------------------------ Mercedes House, 53rd to 54th
  S('nxAl', { kind: 1, bay: 2.95, fh: 3.1, w: 1.85, h: 2.0, sill: 0.6, n: 1, dep: 0.18, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#a9acad', metal: 0.3, rough: 0.45, grit: 0.4, mu: '#4a4e52', bl: 0.5, e: 0.4 }); S('nxAlP', { kind: 0 }, 'nxAl');
  S('nxLawn', { kind: 0, tex: 'stucco', wall: '#5b7a3c', rough: 1 }); S('nxPave', { kind: 0, tex: 'stone', wall: '#b3ada0', jw: 1.2, jh: 1.2, rough: 0.9 }); S('nxPool', { kind: 0, tex: 'stucco', wall: '#4fa3b8', rough: 0.1 });
  var STEP = [[-1050.5, -667.8, -1036.2, -652.5, -1030.4, -657.1, -1043.8, -672.6, 45.5], [-1043.8, -672.6, -1030.4, -657.1, -1024.6, -661.7, -1037.2, -677.4, 49.5], [-1037.2, -677.4, -1024.6, -661.7, -1018.8, -666.3, -1030.5, -682.2, 54], [-1030.5, -682.2, -1018.8, -666.3, -1013, -670.9, -1023.8, -687.1, 58.5], [-1023.8, -687.1, -1013, -670.9, -1007.2, -675.6, -1017.2, -691.9, 63],
    [-1017.2, -691.9, -1007.2, -675.6, -1001.4, -680.2, -1010.5, -696.8, 68], [-1010.5, -696.8, -1001.4, -680.2, -995.6, -684.8, -1003.8, -701.6, 73], [-1003.8, -701.6, -995.6, -684.8, -989.8, -689.4, -997.2, -706.4, 79], [-997.2, -706.4, -989.8, -689.4, -984, -694, -990.5, -711.2, 84.5], [-990.5, -711.2, -984, -694, -966.8, -694, -966.8, -711.2, 93]];
  L.add('mercedesHouse', {
    x: -985, z: -690, near: 190, high: 70, cut: [[-1014.6, -682.4, 1], [-985, -690, 1]],
    shell: function (k) {
      var B = R(-1086.6, -712.4, -942.7, -652.4), W = L.wound([-1084, -652.5, -1036.8, -652.5, -1049.8, -667, -1066.2, -667, -1066.2, -711.2, -1084, -711.2]), E = R(-966.8, -711.2, -950.5, -652.5), T = R(-965.5, -695.8, -954, -659.5);
      V.hard(k, B, 0, 11.7); k.prism(B, 0, 5.6, 'nxShop', { fl: 1, e: 0 }); k.prism(B, 5.6, 11.7, 'nxAl', { fl: 2 }); k.cap(B, 11.7, 'nxPave'); k.parapet(B, 11.7, 1, 'nxAlP', 0.3);
      [[-1084, -711.2, -1066.2, -701, 27.4], [-1084, -701, -1066.2, -690.5, 30], [-1084, -690.5, -1066.2, -680, 32.4], [-1084, -680, -1066.2, -667, 34.6], [-1084, -667, -1066.2, -652.5, 36.8], [-1066.2, -667, -1050.2, -652.5, 39.6]].forEach(function (w) { var P = R(w[0], w[1], w[2], w[3]), y = w[4]; V.hard(k, P, 11.7, y); k.prism(P, 11.7, y, 'nxAl', { fl: Math.round((y - 11.7) / 3.1) }); k.cap(P, y, 'gravel'); k.parapet(P, y, 1.1, 'nxAlP', 0.3); }); W = L.wound([-1050.2, -652.5, -1036.2, -652.5, -1050.2, -667.6]); V.hard(k, W, 11.7, 42.6); k.prism(W, 11.7, 42.6, 'nxAl', { fl: 10 }); k.cap(W, 42.6, 'gravel');
      // the diagonal: every slice two floors higher than the one before
      STEP.forEach(function (q) { var P = L.wound(q.slice(0, 8)), y = q[8]; V.hard(k, P, 11.7, y); k.prism(P, 11.7, y, 'nxAl', { fl: Math.round((y - 11.7) / 3.1) }); k.cap(P, y, 'gravel'); k.parapet(P, y, 1.1, 'nxAlP', 0.25); });
      V.hard(k, E, 11.7, 102.6); k.prism(E, 11.7, 102.6, 'nxAl', { fl: 29 }); k.cap(E, 102.6, 'gravel'); k.parapet(E, 102.6, 1.1, 'nxAlP', 0.3); k.prism(T, 102.6, 105.6, 'nxAlP', { fl: 1 }); k.cap(T, 105.6, 'gravel'); D.tank(k, -961, -663, 105.6, 2); D.tank(k, -957, -668, 105.6, 2);
    },
    detail: function (k) {
      var i, P = [], Q = [], a; for (i = 0; i < 20; i++) { a = i / 20 * PI * 2; P.push(-988 + Math.cos(a) * 11, -669 + Math.sin(a) * 11); Q.push(-1052 + Math.cos(a) * 9, -694 + Math.sin(a) * 9); } P = L.wound(P); Q = L.wound(Q);
      k.cap(R(-1062, -708, -1022, -700), 11.8, 'nxLawn'); k.cap(Q, 11.84, 'nxLawn'); k.cap(P, 11.8, 'nxLawn'); k.cap(P.map(function (v, i) { return i % 2 ? -669 + (v + 669) * 0.72 : -988 + (v + 988) * 0.72; }), 11.86, 'nxPave'); k.cap(R(-992.5, -672, -983.5, -666), 11.92, 'nxPool');
      STEP.forEach(function (q) { var x = (q[0] + q[4]) / 2, z = (q[1] + q[5]) / 2; k.box(x, z, 4.2, 3, q[8], q[8] + 1, 'nxLawn', { yaw: 0.72, plain: true }); });
      // the dealer's hall on the avenue, the house door on 54th
      on(k, [-1086.6, -712.4], [-1086.6, -652.4], function (l) { V.slab(k, 0.4, l - 0.4, 4.9, 5.7, 0.5, 'nxAlP', { under: true }); V.text(k, 'THREE POINTS OF INTEREST MOTORS', l / 2, 5.02, 0.52, 0.55, 'vBlack', { w: 1.2 }); for (i = 0; i <= 12; i++) V.slab(k, i * l / 12 - 0.14, i * l / 12 + 0.14, 0, 4.9, 0.35, 'nxAlP', { top: false }); });
      on(k, [-1000, -652.4], [-986, -652.4], function (l) { V.slab(k, l / 2 - 4, l / 2 + 4, 3.8, 4.15, 3, 'nxAlP', { under: true }); k.quad([l / 2 - 1.8, 0.1, 0.08], [l / 2 + 1.8, 0.1, 0.08], [l / 2 + 1.8, 3.4, 0.08], [l / 2 - 1.8, 3.4, 0.08], 'winBig'); });
    }
  });

  // ------------------------------------------------------------------ Haaren Hall, Tenth Avenue from 58th to 59th: brick and pale stone, rows of curled Flemish gables, a court on the avenue
  S('haB', { kind: 1, bay: 3.6, fh: 4.8, w: 2.6, h: 3.2, sill: 0.8, n: 2, mw: 0.16, dep: 0.3, px: 2, py: 3, fr: 0.06, span: 1, sp: '#b9aa90', tex: 'brick', wall: '#9d7f63', mu: '#47433c', bl: 0.35, e: 0.9 }); S('haBP', { kind: 0 }, 'haB'); S('haS', { kind: 0, tex: 'stone', wall: '#cbbd9f', jw: 1.3, jh: 0.6 });
  S('haG', { kind: 1, bay: 3.6, fh: 6.6, w: 2.4, h: 4.2, sill: 1.6, n: 2, mw: 0.16, px: 2, py: 3, dep: 0.4, tex: 'stone', wall: '#c6b89b', jh: 0.6, mu: '#47433c', e: 0.9 }); S('haCop', { kind: 0, tex: 'stucco', wall: '#73827a', rough: 0.7, grit: 0.7 }); S('haGl', { kind: 1, bay: 1.6, fh: 1.6, w: 1.5, h: 1.5, sill: 0.05, n: 1, dep: 0.05, tex: 'stucco', wall: '#5c6a70', mu: '#5c6a70', bl: 0, lit: 2, e: 0 });
  // one gable: a stepped and curled outline w wide and h high over the cornice at y, a round-headed window with a keystone in it, a ball on top
  function gable(k, x, y, w, h, near) {
    var a = w / 2, O = [[-a, 0], [a, 0], [a, h * 0.22]], i, t; for (i = 0; i <= 5; i++) { t = i / 5 * PI / 2; O.push([a - (1 - Math.cos(t)) * a * 0.42, h * (0.22 + 0.34 * Math.sin(t))]); } O.push([a * 0.46, h * 0.56]); for (i = 0; i <= 8; i++) { t = i / 8 * PI; O.push([Math.cos(t) * a * 0.46, h * (0.66 + 0.34 * Math.sin(t))]); } for (i = 5; i >= 0; i--) { t = i / 5 * PI / 2; O.push([-a + (1 - Math.cos(t)) * a * 0.42, h * (0.22 + 0.34 * Math.sin(t))]); }
    if (!near) { [[0.12, 1], [-0.35, -1]].forEach(function (q) { var Q = O.map(function (p) { return [x + p[0], y + p[1], q[0]]; }); k.poly(q[1] < 0 ? Q.reverse() : Q, 'haBP', { n: [0, 0, q[1]] }); }); return; }
    for (i = 1; i < O.length; i++) { var p = O[i], q = O[(i + 1) % O.length]; if (i < O.length - 1 && Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.15) V.stroke(k, x + p[0], y + p[1], x + q[0], y + q[1], 0.3, 0.32, 'haS'); }
    V.ring(k, x, y + h * 0.42, w * 0.32, 0.28, 0.22, 'haS', { n: 8, key: true }); k.quad([x - w * 0.16, y - 0.2, 0.16], [x + w * 0.16, y - 0.2, 0.16], [x + w * 0.16, y + h * 0.42, 0.16], [x - w * 0.16, y + h * 0.42, 0.16], 'winBig'); k.lathe(x, -0.1, [[0.3, y + h], [0.2, y + h + 0.4], [0.42, y + h + 0.8], [0, y + h + 1.4]], 6, 'haS');
  }
  var HB = R(-932, -1122.6, -889, -1062.6), HN = R(-889, -1122.6, -844, -1101.5), HS = R(-889, -1083, -844, -1062.6);
  // fronts: [left end, right end, gables]
  var HF = [[[-844, -1062.6], [-844, -1083], 2], [[-844, -1101.5], [-844, -1122.6], 2], [[-932, -1062.6], [-844, -1062.6], 6], [[-844, -1122.6], [-932, -1122.6], 6]];
  L.add('haarenHall', {
    x: -886.7, z: -1092.6, near: 170, high: 40, cut: [[-886.7, -1092.6, 1]],
    shell: function (k) {
      [HB, HN, HS].forEach(function (P) { V.hard(k, P, 0, 27); k.prism(P, 0, 6.6, 'haG', { fl: 1 }); k.prism(P, 6.6, 27, 'haB', { fl: 4 }); k.cap(P, 27, 'gravel'); });
      var HM = R(-928, -1113, -889, -1071), HE = R(-889, -1101.5, -866, -1083); k.prism(HM, 27, 38.6, 'haBP', { fl: 1 }); k.cornice(HM, 38.6, [[0, 0], [-7, 5], [-15, 7]], 'haCop'); k.cap(L.grow(HM, -14.9), 45.6, 'gravel'); k.prism(HE, 0, 38.6, 'haB', { fl: 8, top: 'gravel' }); V.hard(k, HE, 0, 38.6);
      // the steep roof behind the gables, its foot in green copper
      [[HN, -1112, 10.5], [HS, -1072.8, 10.2]].forEach(function (q) { var z = q[1], w = q[2]; k.quad([-932, 27, z + w], [-844, 27, z + w], [-844, 34.4, z + w - 5], [-932, 34.4, z + w - 5], 'haCop'); k.quad([-844, 27, z - w], [-932, 27, z - w], [-932, 34.4, z - w + 5], [-844, 34.4, z - w + 5], 'haCop'); k.quad([-932, 34.4, z + w - 5], [-844, 34.4, z + w - 5], [-844, 34.4, z - w + 5], [-932, 34.4, z - w + 5], 'gravel', { n: [0, 1, 0] }); k.poly([[-844.4, 27, z - w], [-844.4, 27, z + w], [-844.4, 34.4, z + w - 5], [-844.4, 34.4, z - w + 5]], 'haBP', { n: [1, 0, 0] }); });
      HF.forEach(function (f) { on(k, f[0], f[1], function (l) { for (var i = 0; i < f[2]; i++) gable(k, (i + 0.5) * l / f[2], 26.6, l / f[2] * 0.82, 8.2); }); }); [HB, HN, HS].forEach(function (P) { k.cornice(P, 25.9, [[0, 0], [0.5, 0.3], [0.5, 0.7], [0, 0.9]], 'haS'); k.cornice(P, 6.3, [[0, 0], [0.25, 0.1], [0.25, 0.5], [0, 0.6]], 'haS'); });
      // the court: a terrace over the hall, the glass wedge that lights it
      V.hard(k, R(-889, -1101.5, -850, -1083), 0, 8); k.prism(R(-889, -1101.5, -850, -1083), 0, 8, 'haG', { fl: 1 }); k.cap(R(-889, -1101.5, -850, -1083), 8, 'nxPave'); var x0 = -874, x1 = -854, a = -1100, b = -1084.5; k.quad([x0, 15.5, b], [x1, 8, b], [x1, 8, a], [x0, 15.5, a], 'haGl'); k.poly([[x0, 8, b], [x1, 8, b], [x0, 15.5, b]], 'haGl', { n: [0, 0, 1] }); k.poly([[x1, 8, a], [x0, 8, a], [x0, 15.5, a]], 'haGl', { n: [0, 0, -1] }); k.quad([x0, 8, a], [x0, 8, b], [x0, 15.5, b], [x0, 15.5, a], 'haGl');
    },
    detail: [function (k) { HF.forEach(function (f) { on(k, f[0], f[1], function (l) { for (var i = 0; i < f[2]; i++) gable(k, (i + 0.5) * l / f[2], 26.6, l / f[2] * 0.82, 8.2, true); for (i = 0; i <= f[2]; i++) { var x = Math.max(0.5, Math.min(l - 0.5, i * l / f[2])); V.slab(k, x - 0.5, x + 0.5, 0, 26, 0.32, 'haBP', { top: false }); [9, 13, 17, 21, 25].forEach(function (y) { V.slab(k, x - 0.55, x + 0.55, y, y + 0.7, 0.38, 'haS'); }); k.lathe(x, 0.1, [[0.45, 26.8], [0.4, 29.5], [0.6, 30], [0, 31.5]], 6, 'haS'); } }); }); },
      function (k) { on(k, [-850, -1083], [-850, -1101.5], function (l) { var m = l / 2; [0, 1, 2, 3, 4].forEach(function (i) { k.box(m, 3.3 - i * 0.4, 13 - i, 6.6 - i * 0.8, i * 0.17, i * 0.17 + 0.17, 'haS', { plain: true }); }); [-4.2, 0, 4.2].forEach(function (d) { V.ring(k, m + d, 4.4, 2.6, 0.4, 0.4, 'haS', { n: 8, key: true }); k.quad([m + d - 1.3, 0.9, 0.12], [m + d + 1.3, 0.9, 0.12], [m + d + 1.3, 4.4, 0.12], [m + d - 1.3, 4.4, 0.12], 'winBig'); }); V.text(k, 'HAAREN HALL', m, 6.75, 0.75, 0.3, 'vBlack', { w: 1.2 }); }); }]
  });

  // ------------------------------------------------------------------ the college's new house on Eleventh Avenue (2011): grey-blue glass behind upright fins, a lawn on the low part's roof
  var JJ = [-1029.2, -1091.2], JT = turn([-495, 315, -58, 316, -58, 67, -70, 65, -58, -291, -494, -291], JJ);
  S('jjG', { kind: 1, bay: 1.52, fh: 4.9, w: 1.42, h: 4.2, sill: 0.4, n: 1, dep: 0.12, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#6f7c88', mu: '#59646e', grit: 0.3, rough: 0.4, bl: 0.25, f0: 0.12, e: 0 }); S('jjP', { kind: 0 }, 'jjG'); S('jjFin', { kind: 0, tex: 'stucco', wall: '#6d666c', rough: 0.35, grit: 0.2 });
  L.add('collegeEleventh', {
    x: -1029.2, z: -1091.2, near: 150, high: 60, cut: [[-1029.2, -1091.2, 1]],
    shell: function (k) {
      mass(k, JJ, [[0, 20.8, [-495, 315, 961, 309, 962, -290, -494, -291]]], 'jjG', ['nxShop', 5.6], 5, 'jjP'); V.hard(k, JT, 20.8, 76.2); k.prism(JT, 20.8, 76.2, 'jjG', { fl: 11 }); k.cap(JT, 76.2, 'gravel'); k.parapet(JT, 76.2, 1.6, 'jjP', 0.3); k.box(-1057, -1091, 22, 34, 76.2, 81, 'jjP', { plain: true, top: 'gravel' });
      k.cap(R(-1032, -1118, -936, -1100), 20.95, 'nxLawn'); k.cap(R(-1032, -1096, -990, -1086), 20.95, 'nxLawn'); k.cap(R(-1032, -1082, -936, -1062.5), 20.95, 'nxLawn');
    },
    detail: function (k) {
      var i; [[[-1078.7, -1120.3], [-1078.7, -1059.7]], [[-1078.7, -1059.6], [-1035, -1059.6]], [[-1035, -1120.3], [-1078.7, -1120.3]]].forEach(function (f, n) { on(k, f[0], f[1], function (l) { var m = Math.round(l / 1.52); for (i = 0; i <= m; i++) { if (!n && i > m * 0.35 && i < m * 0.55) continue; var x = i * l / m; k.box(x, 0.24, 0.05, 0.42, 5.8, 77.4, 'jjFin', { plain: true, top: null }); } if (!n) { V.slab(k, l * 0.33, l * 0.57, 4.4, 4.9, 4.5, 'jjP', { under: true }); V.slab(k, l * 0.35, l * 0.55, 30, 58, 0.5, 'jjP'); } }); });
      for (i = 0; i < 12; i++) k.box(-1029 + i * 8, -1098, 3, 1, 21, 21.5, 'nxPave', P0);
    }
  });

  // ------------------------------------------------------------------ the telephone company's exchange (1964), 53rd to 54th: pale, ribbed, hardly a window in 135 metres
  var AT = [-888.2, -683.7]; S('teW', { kind: 2, bay: 1.9, fh: 30, h: 0, w: 0, mw: 0.42, wall: '#d6d2c6', sp: '#c9c4b6', mu: '#dedacf', tex: 'stucco', grit: 0.7, e: 0 }); S('teP', { kind: 0, tex: 'stucco', wall: '#d3cfc3' }); S('teG', { kind: 0, tex: 'stone', wall: '#6b655c', jw: 1.5, jh: 1.5, rough: 0.5 }); S('teV', { kind: 2, bay: 0, fh: 0.35, h: 0.12, mw: 0, wall: '#6d6f6e', sp: '#3e4040', tex: 'stucco', e: 0 });
  L.add('longLines', {
    x: -888.2, z: -683.7, near: 130, high: 40, cut: [[-888.2, -683.7, 1]],
    shell: function (k) {
      mass(k, AT, [[0, 16.1, [-523, 321, 472, 324, 474, -283, -521, -286]], [16.1, 34.4, [-191, -225, -193, 322, 472, 324, 474, -283, 38, -284, 37, -225]], [34.4, 50.3, [-192, -127, -193, 253, 35, 253, 36, 277, 437, 277, 437, -213, -26, -213, -26, -155, -59, -155, -60, -127]], [50.3, 105.5, [-192, -127, -193, 156, -62, 157, -61, 186, 278, 187, 279, -154, -59, -155, -61, -127]], [105.5, 135.5, [-192, -127, -193, 156, 13, 157, 13, -127]]], 'teW', ['teG', 4.6], 30, 'teP', { par: 1.4 });
      [[-2.6, 9], [6.2, 9], [15, 9]].forEach(function (q) { k.box(-895 + q[0] - 30, -690 + q[1] - 14, 6, 6, 16.1, 20, 'teV', { plain: true, top: 'gravel' }); });
    },
    detail: function (k) {
      var i; [[[-841, -651.3], [-840.8, -712], 1], [[-940.5, -651.6], [-841, -651.3], 0], [[-840.8, -712], [-940.3, -712.3], 0]].forEach(function (f) { on(k, f[0], f[1], function (l) { var n = Math.round(l / 9); for (i = 0; i < n; i++) { var x = (i + 0.5) * l / n; if (i % 3 === 1) k.quad([x - 2.4, 0.2, 0.06], [x + 2.4, 0.2, 0.06], [x + 2.4, 3.9, 0.06], [x - 2.4, 3.9, 0.06], 'teV'); V.slab(k, x + l / n / 2 - 0.4, x + l / n / 2 + 0.4, 0, 15.6, 0.35, 'teP', { top: false }); } V.slab(k, 0, l, 4.5, 5, 0.4, 'teP', { under: true }); if (f[2]) { V.slab(k, l / 2 - 5, l / 2 + 5, 3.6, 4.1, 2.6, 'teP', { under: true }); k.quad([l / 2 - 2.4, 0.1, 0.1], [l / 2 + 2.4, 0.1, 0.1], [l / 2 + 2.4, 3.3, 0.1], [l / 2 - 2.4, 3.3, 0.1], 'winBig'); V.text(k, 'PLEASE HOLD', l / 2, 4.6, 0.7, 0.55, 'vBlack', { w: 1.2 }); } }); });
    }
  });

  // ------------------------------------------------------------------ 611 West 56th Street (2019): a slim tower of pale stone, square windows in even rows
  var SZ = [-1146, -900.2], SP = turn([-305, -73, -304, 93, 299, 94, 300, -38, 10, -76], SZ); S('szS', { kind: 1, bay: 2.75, fh: 3.62, w: 1.75, h: 2.2, sill: 0.75, n: 1, dep: 0.42, px: 1, py: 1, fr: 0.05, tex: 'stone', wall: '#cbc5b6', jw: 1.4, jh: 0.9, mu: '#4b4d4c', bl: 0.4, e: 0.9, rough: 0.7 }); S('szP', { kind: 0 }, 'szS');
  L.add('stone611', { x: -1146, z: -900.2, near: 120, high: 60, cut: [[-1146, -900.2, 1]],
    shell: function (k) { V.hard(k, SP, 0, 136.5); k.prism(SP, 0, 6, 'nxShop', { fl: 1, e: 0 }); k.prism(SP, 6, 126, 'szS', { fl: 33 }); k.prism(SP, 126, 136.5, 'szP', { fl: 1 }); k.cap(SP, 135.4, 'gravel'); k.box(-1160, -899, 14, 9, 126, 135, 'szP', P0); },
    detail: function (k) { on(k, [-1116.1, -904], [-1116.1, -890.8], function (l) { V.slab(k, -0.1, l + 0.1, 5.3, 6.2, 0.5, 'szP', { under: true }); }); on(k, [-1176.4, -890.8], [-1116.1, -890.8], function (l) { V.slab(k, 0, l, 5.3, 6.2, 0.5, 'szP', { under: true }); V.slab(k, l * 0.3 - 3, l * 0.3 + 3, 3.4, 3.8, 2.6, 'szP', { under: true }); for (var i = 0; i <= 10; i++) V.slab(k, i * l / 10 - 0.35, i * l / 10 + 0.35, 0, 5.3, 0.5, 'szP', { top: false }); }); }
  });

  // ------------------------------------------------------------------ 605 West 42nd Street (2016): two slabs of blue-grey glass set side by side, the one towards the street lower; a white line every second
  // floor, a white fin down each corner that meets the other slab, a white rim on top; a base of black glass, two pools on it over the avenue, a playing field on its west wing. (The City's model has it as two
  // buildings, one inside the other. Heights and roofs: the scan of 2017 and the aerial photos of 2023 and 2025. The front: a photo of March 2017, see credits.)
  S('skG', { kind: 1, bay: 1.55, fh: 2.72, w: 1.49, h: 2.3, sill: 0.36, n: 1, mw: 0, dep: 0.05, px: 1, py: 1, fr: 0.035, tex: 'stucco', wall: '#5f737e', sp: '#d5dadb', mu: '#7f8f98', gl: '#a9c6d6', bn: 2, bh: 0.34, f0: 0.3, metal: 0.35, rough: 0.28, grit: 0.2, bl: 0.42, lit: 0.8, e: 0 });
  S('skN', { bn: 0 }, 'skG'); S('skW', { kind: 0, tex: 'stucco', wall: '#dfe2e1', rough: 0.45, grit: 0.3 }); S('skB', { kind: 1, bay: 3.1, fh: 6.4, w: 3, h: 6, sill: 0.2, n: 2, mw: 0.05, dep: 0.06, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#1d2124', mu: '#2a2f33', gl: '#7c8a93', f0: 0.2, metal: 0.3, rough: 0.3, bl: 0, lit: 1.6, e: 0 }); S('skD', { kind: 0, tex: 'stucco', wall: '#33383b', rough: 0.4 }); S('skR', { kind: 0, tex: 'stucco', wall: '#bfe0dc', metal: 0.2, rough: 0.2 }); S('skF', { kind: 0, tex: 'stucco', wall: '#c9c9c4', rough: 0.9 }); S('skL', { kind: 0, tex: 'stucco', wall: '#41552c', rough: 1 }); S('skT', { kind: 0, tex: 'stucco', wall: '#8b7358', rough: 0.9 });
  var SK = L.wound([-1189, 184.3, -1163, 184.3, -1163, 170.4, -1116.5, 170.4, -1116.5, 173.9, -1119.5, 173.9, -1119.5, 190.3, -1147.6, 190.3, -1147.6, 203.3, -1189, 203.3]), SCR = R(-1162.9, 171.2, -1119.6, 188.3);
  // (the shops are the ones the City's register has there)
  L.E.shopRow('slabs605', [['e', -1116.52, 191.91, 59.8, -1, 0], ['s', -1130.3, 221.79, 27.5, -1, 0]], L.E.nearest('#2c2d2e'), { g: 5 });
  L.add('slabs605', { x: -1153.5, z: 187.5, near: 190, high: 90, cut: [[-1153.5, 187.5, 1], [-1180.5, 194.2, 1]],
    shell: function (k) {
      // the base: the north half two floors higher than the terrace on the avenue; the wing with the field; the link behind the slabs
      [[R(-1200.2, 162.2, -1136.2, 185.1), 19.8, 0.9], [L.wound([-1136.2, 162.1, -1116.5, 162.1, -1116.5, 221.8, -1144.1, 221.8, -1144.1, 190, -1136.2, 190]), 13.8, 0], [R(-1250.8, 162.3, -1200.2, 189.9), 11.6, 1.9], [R(-1199.5, 185, -1189, 196.2), 14.6, 0.7]].forEach(function (b) {
        V.hard(k, b[0], 0, b[1]); k.prism(b[0], 0, b[1], 'skB', { fl: Math.round(b[1] / 6.4) }); k.cap(b[0], b[1], b[2] ? 'gravel' : 'nxPave'); if (b[2]) k.parapet(b[0], b[1], b[2], 'skD', 0.25); });
      V.hard(k, SK, 0, 195.5); k.prism(SK, 0, 14, 'skB', { fl: 2 }); k.prism(SK, 14, 195.5, 'skG', { fl: 67 }); k.cap(SK, 195.5, 'skF'); k.parapet(SK, 195.5, 1.1, 'skW', 0.3);
      // the taller slab ends in a screen of glass eleven metres high, open to the sky, the machines inside
      for (var q = 0; q < 4; q++) { var u = (q * 2 + 2) % 8, X0 = SCR[q * 2], Z0 = SCR[q * 2 + 1], X1 = SCR[u], Z1 = SCR[u + 1]; k.wall(X0, Z0, X1, Z1, 195.5, 206.4, 'skN', { fl: 4 }); k.solid((X0 + X1) / 2, (Z0 + Z1) / 2, Math.abs(X1 - X0) / 2 + 0.1, Math.abs(Z1 - Z0) / 2 + 0.1, 195.5, 206.4, 0); } k.cornice(SCR, 195.5, [[-0.1, 10.9], [-0.5, 10.9], [-0.5, 0]], 'skD'); k.cornice(SCR, 206, [[0, 0], [0.12, 0], [0.12, 0.45], [-0.5, 0.45]], 'skW'); k.box(-1148, 180.2, 17.5, 13, 195.5, 205.4, 'skD', P0);
      k.box(-1166.5, 192, 21, 10.4, 195.5, 199.2, 'skW', { plain: true, top: 'skF' });
      // white fins where the two slabs meet, and down the east end
      [[-1147.5, 203.2, 0.5, 0.6], [-1119.4, 190.2, 0.5, 0.6], [-1189, 184.4, 0.5, 0.5], [-1163.1, 170.4, 0.5, 0.5]].forEach(function (p) { k.box(p[0], p[1], p[2], p[3], 14, 196.6, 'skW', P0); });
    },
    detail: function (k) {
      var i, x;
      [[-1135, 180], [-1130, 175.6]].forEach(function (d) { k.lathe(d[0], d[1], [[2.7, 198.6], [2.7, 202.4], [0.1, 204.1]], 14, 'skT'); k.box(d[0], d[1], 3.6, 3.6, 195.6, 198.6, 'skD', P0); });
      for (i = 0; i < 3; i++) { k.box(-1154 + i * 5.6, 176.6, 5, 4.6, 205.4, 206.1, 'skW', P0); k.lathe(-1154 + i * 5.6, 176.6, [[2, 206.1], [2, 206.9], [1.8, 206.9], [1.7, 206.4], [0, 206.4]], 14, 'skD'); }
      // the terrace over Eleventh Avenue: two pools with white rims, chairs in rows, a rail of glass
      [[-1135, 195, -1123.2, 203.6], [-1135, 208.4, -1123.2, 217]].forEach(function (p) {
        k.box((p[0] + p[2]) / 2, (p[1] + p[3]) / 2, p[2] - p[0] + 1.2, p[3] - p[1] + 1.2, 13.8, 14.05, 'skW', P0); k.cap(R(p[0], p[1], p[2], p[3]), 14.09, 'nxPool');
        for (i = 0; i < 6; i++) { k.box(-1118.9, p[1] + 0.4 + i * 1.5, 1.9, 0.65, 14.05, 14.25, 'skW', P0); k.box(-1118.2, p[1] + 0.4 + i * 1.5, 0.5, 0.65, 14.25, 14.6, 'skW', P0); }
      });
      k.parapet(L.wound([-1136.2, 162.1, -1116.5, 162.1, -1116.5, 221.8, -1144.1, 221.8, -1144.1, 204.8, -1144.1, 190.4, -1119.6, 190.4, -1119.6, 170.3, -1136.2, 170.3]), 13.8, 1.2, 'skR', 0.06);
      // the field on the wing, a hedge round it
      k.cap(R(-1239.6, 164.6, -1220, 185.4), 11.68, 'skL'); [[-1243.6, 176, 5, 22], [-1210.5, 176, 5, 22]].forEach(function (b) { k.box(b[0], b[1], b[2], b[3], 11.6, 12.9, 'skL', P0); });
      // a pale band over the shops and a second one under the terrace, on the avenue and both streets
      [[[-1144.1, 221.8], [-1116.5, 221.8]], [[-1116.5, 221.8], [-1116.5, 162.1]], [[-1116.5, 162.1], [-1200.2, 162.2]]].forEach(function (f, n) { on(k, f[0], f[1], function (l) {
        V.slab(k, 0, l, 5.5, 6.35, 0.25, 'skW', { under: true }); V.slab(k, 0, l, 13.2, 13.8, 0.25, 'skW', { under: true }); if (n < 2) V.text(k, 'NO VIEW TERRACE', l * (n ? 0.3 : 0.5), 5.63, 0.6, 0.3, 'vBlack', { w: 1.2 });
      }); });
      L.E.shopDraw(k, 'slabs605', 'skD');
      // the way in, back from 42nd Street between the slab and the corner: a flat white roof on four posts over the drive
      k.box(-1161, 206.6, 25, 4.8, 5.9, 6.4, 'skW', { plain: true, under: true }); for (i = 0; i < 4; i++) { x = -1171.5 + i * 7; k.box(x, 208.3, 0.35, 0.35, 0, 5.9, 'skW', P0); k.solid(x, 208.3, 0.2, 0.2, 0, 5.9, 0); }
    }
  });

  // ------------------------------------------------------------------ the Helena, 601 West 57th Street (2005): clear glass, floors like shelves, a windmill-thin wall of solar cells at the door
  var HE = [-1157, -999.7]; S('heG', { kind: 1, bay: 1.7, fh: 2.98, w: 1.62, h: 2.42, sill: 0.42, n: 1, dep: 0.06, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#c3cccb', mu: '#8fa09f', grit: 0.3, rough: 0.35, bl: 0.35, f0: 0.1, e: 0 }); S('heP', { kind: 0 }, 'heG'); S('heSun', { kind: 1, bay: 0.8, fh: 0.8, w: 0.74, h: 0.74, sill: 0.03, tex: 'stucco', wall: '#9aa4ad', mu: '#2b3a58', bl: 0, lit: 0, e: 0, gl: '#3a4f86' });
  L.add('helena', { x: -1157, z: -999.7, near: 120, high: 50, cut: [[-1157, -999.7, 1]],
    shell: function (k) { mass(k, HE, [[0, 5.9, [-340, -122, -340, 186, -67, 185, -65, 88, 205, 185, 419, 182, 418, -124]], [5.9, 24.3, [-340, 0, -340, 186, -67, 185, -65, 87, 225, 88, 227, 184, 419, 182, 418, -124, -69, -123, -70, -109, -239, -108, -220, -1]], [24.3, 32.6, [-239, -108, -239, -75, -220, -51, -220, 60, -66, 87, 225, 88, 227, 184, 419, 182, 418, -124, -69, -123, -70, -109]], [32.6, 110.5, [-239, -108, -239, -75, -220, -51, -220, 60, -66, 87, 226, 88, 228, 69, 373, 69, 373, -111, -69, -123, -70, -109]], [110.5, 117.2, [-159, -40, -157, 0, 135, 53, 135, -123, -69, -123, -69, -53]]], 'heG', ['nxShop', 5.6], 2.98, 'heP'); },
    detail: function (k) { on(k, [-1115.1, -981.5], [-1115.2, -1012.1], function (l) { V.slab(k, 0, l, 5.2, 5.9, 0.4, 'heP', { under: true }); V.slab(k, l * 0.2, l * 0.45, 3.6, 3.9, 2.8, 'heP', { under: true }); }); on(k, [-1136.4, -981.4], [-1115.1, -981.5], function (l) { k.quad([1, 6.3, 0.14], [l - 1, 6.3, 0.14], [l - 1, 23.6, 0.14], [1, 23.6, 0.14], 'heSun'); }); }
  });

  // ------------------------------------------------------------------ 555 West 57th Street (1973): twenty floors of brown ribbons over a car dealer's glass
  var BM = [-1039.2, -1011.2]; S('bmB', { kind: 1, bay: 6, fh: 4.1, w: 5.7, h: 1.9, sill: 1.1, n: 4, mw: 0.1, dep: 0.22, px: 1, py: 1, fr: 0.05, tex: 'brick', wall: '#927560', mu: '#3c3835', bl: 0.45, e: 0.8 }); S('bmP', { kind: 0 }, 'bmB');
  L.add('fiveFiftyFive', { x: -1039.2, z: -1011.2, near: 130, high: 40, cut: [[-1039.2, -1011.2, 1]],
    shell: function (k) { mass(k, BM, [[0, 87.3, [-372, -243, -366, 224, 457, 222, 448, -250]], [87.3, 95, [-248, -184, -248, 161, -96, 161, -95, 57, 220, 57, 219, -185]]], 'bmB', ['nxShop', 7.2], 4.1, 'bmP'); },
    detail: function (k) { [[[-1076.3, -1035.6], [-1075.8, -988.8], 'ULTIMATE PARKING MACHINES'], [[-1075.8, -988.8], [-993.5, -989], 'ULTIMATE PARKING MACHINES']].forEach(function (f) { on(k, f[0], f[1], function (l) { V.slab(k, 0, l, 5.9, 7.2, 0.45, 'bmP', { under: true }); V.text(k, f[2], l / 2, 6.2, 0.7, 0.5, 'vWhite', { w: 1.2 }); var n = Math.round(l / 6), i; for (i = 0; i <= n; i++) V.slab(k, Math.max(0, i * l / n - 0.3), Math.min(l, i * l / n + 0.3), 0, 87, 0.3, 'bmP', { top: false }); }); }); }
  });

  // ------------------------------------------------------------------ the broadcast centre, 56th to 57th (a dairy's depot until 1952): long blocks of brick, few windows, dishes on the roof
  var CB = [-1028.8, -910.9], CP = turn([-558, -404, -557, 204, 1115, 200, 1114, -102, 1036, -103, 1035, -407], CB); S('cbB', { kind: 1, bay: 6.4, fh: 5.2, w: 2.2, h: 1.3, sill: 2.4, n: 2, dep: 0.2, px: 1, py: 2, tex: 'brick', wall: '#a4907a', mu: '#4a4743', bl: 0.6, e: 2 }); S('cbP', { kind: 0 }, 'cbB'); S('cbDish', { kind: 0, tex: 'stucco', wall: '#d9d9d6', rough: 0.5 });
  L.add('broadcastCentre', { x: -1028.8, z: -910.9, near: 150, high: 30, local: true, cut: [[-1028.8, -910.9, 1]],
    shell: function (k) {
      V.hard(k, CP, 0, 20.4); k.prism(CP, 0, 4.8, 'cbP', { fl: 1 }); k.prism(CP, 4.8, 20.4, 'cbB', { fl: 3 }); k.cap(CP, 20.4, 'gravel'); k.parapet(CP, 20.4, 1, 'cbP', 0.3); [[-1009.2, -945, -960.4, -914.2, 24.7], [-1040.4, -925.8, -1022.4, -913.4, 26.1], [-947.2, -950.4, -924.8, -921, 27.9]].forEach(function (b) { var P = R(b[0], b[1], b[2], b[3]); k.prism(P, 20.4, b[4], 'cbP', { fl: 1 }); k.cap(P, b[4], 'gravel'); });
      [[-1079, -945, 2.6], [-1080, -898, 2.2], [-1072, -946, 1.8]].forEach(function (d) { k.lathe(d[0], d[1], [[0.25, 20.4], [0.25, 22.4], [0.4, 22.5], [d[2] * 0.6, 22.9], [d[2], 23.7], [d[2] * 0.96, 23.75], [d[2] * 0.55, 23.1], [0, 22.8]], 14, 'cbDish'); });
    },
    detail: function (k) { [[[-1084.6, -951.3], [-1084.5, -890.5]], [[-1084.5, -890.5], [-917.3, -890.9]], [[-925.3, -951.6], [-1084.6, -951.3]]].forEach(function (f, n) { on(k, f[0], f[1], function (l) { var m = Math.round(l / 12), i, x; for (i = 0; i < m; i++) { x = (i + 0.5) * l / m; if (i % 3 === 0) { k.quad([x - 2.4, 0.15, 0.06], [x + 2.4, 0.15, 0.06], [x + 2.4, 4.1, 0.06], [x - 2.4, 4.1, 0.06], 'teV'); V.slab(k, x - 2.8, x + 2.8, 4.2, 4.5, 0.8, 'vIron', { under: true }); } V.slab(k, x + l / m / 2 - 0.4, x + l / m / 2 + 0.4, 0, 20, 0.25, 'cbP', { top: false }); } if (n === 2) { x = l * 0.4; V.slab(k, x - 6, x + 6, 3.7, 4.3, 3.2, 'cbDish', { under: true }); V.text(k, 'EYEBROW BROADCASTING', x, 4.6, 0.75, 0.4, 'vWhite', { w: 1.2 }); k.quad([x - 3, 0.1, 0.1], [x + 3, 0.1, 0.1], [x + 3, 3.4, 0.1], [x - 3, 3.4, 0.1], 'winBig'); } }); }); }
  });

  // ------------------------------------------------------------------ the car dealers: glass at the foot, concrete decks full of cars above
  S('dlC', { kind: 1, bay: 7.5, fh: 4.14, w: 7, h: 1.7, sill: 1.5, n: 3, mw: 0.12, dep: 0.35, px: 1, py: 1, tex: 'stucco', wall: '#a39f98', mu: '#5b5d5c', bl: 0, lit: 1.4, e: 0.4 }); S('dlP', { kind: 0 }, 'dlC'); S('dlR', { kind: 0, tex: 'stucco', wall: '#9c2f2a', rough: 0.4 }); S('dlB', { kind: 0, tex: 'stucco', wall: '#22406b', rough: 0.4 });
  function dealer(id, c, lv, sh, front, name, band) {
    L.add(id, { x: c[0], z: c[1], near: 100, high: 24, local: true, cut: [[c[0], c[1], 1]], shell: function (k) { mass(k, c, lv, 'dlC', ['nxShop', sh], 4.14, 'dlP'); },
      detail: function (k) { front.forEach(function (f, n) { on(k, f[0], f[1], function (l) { V.slab(k, 0, l, sh - 1.3, sh, 0.5, band, { under: true }); if (n < 2) V.text(k, name, l / 2, sh - 1.02, Math.min(0.75, l * 0.8 / V.width(name, 1)), 0.55, 'vWhite', { w: 1.3 }); var m = Math.round(l / 7.5), i; for (i = 0; i <= m; i++) { var x = Math.max(0.3, Math.min(l - 0.3, i * l / m)); V.slab(k, x - 0.3, x + 0.3, 0, lv[0][1] - 0.4, 0.3, 'dlP', { top: false }); } if (!n) [0.12, 0.88].forEach(function (q) { k.tube([[l * q, sh + 0.3, 0.2], [l * q, lv[0][1] + 5, 0.9]], 0.05, 4, 'vSteel'); }); }); }); } });
  }
  dealer('dealer802', [-1067.6, -847.6], [[0, 25.7, [-170, -235, -169, 373, 134, 372, 133, -236]], [25.7, 29.3, [-119, -235, -119, -164, 13, -164, 13, -235]]], 6.6, [[[-1084.6, -871.1], [-1084.5, -810.3]], [[-1084.5, -810.3], [-1054.2, -810.4]], [[-1054.3, -871.2], [-1084.6, -871.1]]], 'LEMON BROTHERS NEW & NEARLY', 'dlB');
  dealer('dealer801', [-1139.4, -862], [[0, 11.7, [-216, -95, -217, 303, -138, 316, -137, 141, 243, 141, 243, -95]], [11.7, 16.5, [-138, 140, 243, 141, 243, -95, -137, -95]]], 6, [[[-1115.1, -847.9], [-1115.1, -871.5]], [[-1115.1, -871.5], [-1161, -871.5]]], 'WRONG WAY AUTO', 'dlR');
  dealer('dealer677', [-1134.2, -304.4], [[0, 41.1, [-189, -112, -187, 113, 188, 111, 188, -112]]], 7, [[[-1115.4, -293.3], [-1115.4, -315.6]], [[-1152.9, -293.1], [-1115.4, -293.3]], [[-1115.4, -315.6], [-1153.1, -315.6]]], 'HONEST ABE MOTORS', 'dlR');

  // ------------------------------------------------------------------ the trades school, Tenth Avenue from 55th to 56th (1924): six high floors of brick, tall windows in threes, stone at the foot and round the doors
  var GR = [-749.7, -842], GP = turn([-608, -307, -608, 307, 228, 306, 228, 1, 380, 0, 380, -308], GR); S('grB', { kind: 1, bay: 7.4, fh: 4.33, w: 6, h: 2.9, sill: 0.9, n: 3, mw: 0.35, dep: 0.32, px: 2, py: 4, fr: 0.05, tex: 'brick', wall: '#9c8066', mu: '#4b4843', bl: 0.5, e: 1.2 }); S('grP', { kind: 0 }, 'grB'); S('grS', { kind: 1, wall: '#c2b69c', tex: 'stone', jw: 1.4, jh: 0.65, fh: 5 }, 'grB'); S('grSP', { kind: 0 }, 'grS');
  L.add('tradesSchool', { x: -749.7, z: -842, near: 130, high: 30, local: true, cut: [[-749.7, -842, 1]],
    shell: function (k) { var GN = R(-762.5, -872.8, -711.7, -842.5); V.hard(k, GN, 20, 26.4); k.prism(GN, 20.6, 26.4, 'grB', { fl: 1, top: 'gravel' }); k.cornice(GN, 25.8, [[0, 0], [0.5, 0.3], [0.5, 0.7], [0, 0.8]], 'grSP'); V.hard(k, GP, 0, 20.6); k.prism(GP, 0, 5, 'grS', { fl: 1 }); k.prism(GP, 5, 20.6, 'grB', { fl: 4 }); k.cap(GP, 20.6, 'gravel'); k.parapet(GP, 20.6, 1.2, 'grP', 0.35); k.cornice(GP, 4.8, [[0, 0], [0.25, 0.1], [0.25, 0.4], [0, 0.5]], 'grSP'); k.cornice(GP, 20, [[0, 0], [0.5, 0.3], [0.5, 0.7], [0, 0.8]], 'grSP'); k.box(-770, -842, 10, 7, 20.6, 24.6, 'grP', { plain: true, top: 'gravel' }); },
    detail: function (k) { [[[-810.5, -872.7], [-810.5, -811.3]], [[-810.5, -811.3], [-726.9, -811.4]], [[-711.7, -872.8], [-810.5, -872.7]]].forEach(function (f, n) { on(k, f[0], f[1], function (l) { var m = Math.round((l - 2.4) / 7.4), i, x; for (i = 0; i <= m; i++) { x = 1.2 + i * (l - 2.4) / m; V.slab(k, x - 0.45, x + 0.45, 5.3, 20, 0.25, 'grP', { top: false }); V.slab(k, x - 0.6, x + 0.6, 18.8, 20, 0.4, 'grSP', { under: true }); } [0.25, 0.75].forEach(function (q) { x = 1.2 + (Math.floor(q * m) + 0.5) * (l - 2.4) / m; V.slab(k, x - 2.4, x + 2.4, 0, 6.6, 0.5, 'grSP'); V.ring(k, x, 3.2, 2.6, 0.35, 0.62, 'grSP', { n: 8, key: true }); k.quad([x - 1.3, 0.1, 0.54], [x + 1.3, 0.1, 0.54], [x + 1.3, 3.2, 0.54], [x - 1.3, 3.2, 0.54], 'vDoor'); V.text(k, n ? 'GIRLS' : 'BOYS', x, 5.6, 0.5, 0.6, 'vBlack', { w: 1.2 }); }); }); }); }
  });

  // 200 Central Park South, 1963: the white house itself is a line of midwest-towers.js; this is what everyone knows it by, the long balconies that sweep round the corner of the park,
  // one to a storey (storeys of 2.68 m over a ground floor of 5.3, counted by the laser scan). Depth and railings are our judgement.
  (function () {
    var C = [[-60, -1122.9]], i, t, a = [-36, -1120.4], c = [-21, -1117], b = [-18.6, -1096]; for (i = 0; i <= 9; i++) { t = i / 9; C.push([(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]]); } C.push([-18.2, -1086]);
    function out(d) { return C.map(function (p, i) { var q = C[Math.max(0, i - 1)], r = C[Math.min(C.length - 1, i + 1)], x = r[0] - q[0], z = r[1] - q[1], l = Math.hypot(x, z); return [p[0] + z / l * d, p[1] - x / l * d]; }); }
    var O = out(1.5), I = out(-2.2), N = 18;
    L.add('cps200', { local: true, x: -36, z: -1108, near: 150, high: 60, cut: [],
      shell: function (k) {
        for (var f = 1; f <= N; f++) { var y = 5.3 + f * 2.68, i; if (y > 54) break; for (i = 0; i + 1 < C.length; i++) {
          var p = O[i], q = O[i + 1], r = I[i + 1], s = I[i]; k.quad([q[0], y - 0.2, q[1]], [p[0], y - 0.2, p[1]], [p[0], y + 0.95, p[1]], [q[0], y + 0.95, q[1]], 'vWhite', { plain: true });
          k.poly([[p[0], y, p[1]], [q[0], y, q[1]], [r[0], y, r[1]], [s[0], y, s[1]]], 'vWhite', { n: [0, 1, 0] }); k.poly([[p[0], y - 0.2, p[1]], [q[0], y - 0.2, q[1]], [r[0], y - 0.2, r[1]], [s[0], y - 0.2, s[1]]], 'vWhite', { n: [0, -1, 0] });
        } }
      },
      detail: function (k) { for (var f = 1; f <= N; f++) { var y = 5.3 + f * 2.68; if (y > 54) break; k.tube(O.map(function (p) { return [p[0], y + 1.05, p[1]]; }), 0.035, 4, 'vSteel'); [0, 4, 7, 10].forEach(function (i) { var p = O[i], q = I[i], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2; k.box(x, z, 0.12, 3.6, y, y + 2.4, 'vWhite', { plain: true, yaw: Math.atan2(p[0] - q[0], p[1] - q[1]) }); }); } }
    });
  })();
})();
