/*
 * Downtown and the harbour: the Woolworth Building, City Hall, the Stock Exchange, Federal Hall, the Oculus, Washington Square Arch,
 * the tall ship at the Seaport and the Statue of Liberty. See landmarks.js for the kit; outlines and heights are the City's (tools/landmarks/sect.py).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI;

  // ------------------------------------------------------------------ Woolworth Building (1913), 241 m
  S('wool', { kind: 1, bay: 3.1, fh: 3.85, w: 1.7, h: 2.15, sill: 0.75, n: 2, mw: 0.16, dep: 0.35, px: 1, py: 2, span: 1, tex: 'stucco', wall: '#cdc5b2', sp: '#a9a492', mu: '#8f8a7a', jw: 0, jh: 0.9, bl: 0.4, e: 0.9, rough: 0.55 }); S('woolP', { kind: 0 }, 'wool');
  S('woolB', { kind: 5, bay: 6.2, fh: 13, w: 4.2, h: 11, sill: 0.6, n: 1, dep: 0.7, px: 3, py: 5, fr: 0.12, span: 0, lit: 2.5, bl: 0, sp: '#a9a492' }, 'wool');
  L.add('woolworth', {
    x: 780, z: 5347, near: 200, high: 80, cut: [[777.8, 5347, 3]],
    shell: function (k) {
      k.at(794.4, 5347.3, 1.534); var U = [-22, -58.7, -6.5, -58.7, -6.5, -28.5, 6.2, -28.5, 6.2, -58.7, 22, -58.7, 22, 0, -22, 0], T = [-13.4, -25.5, 13.4, -25.5, 13.4, 0.7, -13.4, 0.7], i, q;
      k.prism(U, 0, 14, 'woolB', { fl: 1, t: 1 }); k.prism(U, 14, 118, 'wool', { t: 2 }); k.cap(U, 118, 'copper'); k.parapet(U, 118, 1.6, 'woolP', 0.7); k.cornice(U, 13, [[0, 0], [0.6, 0.4], [0.6, 1.1], [0, 1.3]], 'woolP'); k.cornice(U, 112, [[0, 0], [0.5, 1], [0.7, 2.2], [0, 2.6]], 'woolP');
      k.flood = ['#fff1cf', 0.35, 1.0, 118, 243, 1.6]; k.prism(T, 14, 176, 'wool', { t: 2, e: 1.6 }); [[-13.2, 0.5], [13.2, 0.5], [13.2, -25.3], [-13.2, -25.3]].forEach(function (c) { k.box(c[0], c[1], 2.4, 2.4, 14, 180, 'woolP'); spire(c[0], c[1], 180, 1.5, 9); });
      k.cap(T, 176, 'copper'); k.cornice(T, 172, [[0, 0], [0.8, 1.2], [0.9, 3], [0.2, 3.4], [0.2, 5]], 'woolP'); var M = L.grow(T, -2.3); k.prism(M, 176, 206, 'wool', { t: 1.5, e: 1 }); k.cap(M, 206, 'copper'); k.cornice(M, 203, [[0, 0], [0.7, 0.8], [0.8, 2.6], [0.1, 3]], 'woolP');
      function spire(x, z, y, r, h) { k.lathe(x, z, [[r, y - 1], [r, y + h * 0.4], [r * 1.2, y + h * 0.42], [0.1, y + h]], 8, 'woolP', { flat: true }); }
      [[-9.8, -3], [9.8, -3], [9.8, -21.8], [-9.8, -21.8]].forEach(function (c) { k.lathe(c[0], c[1], [[2.4, 190], [2.4, 213], [2.7, 213.3], [0.15, 226]], 8, 'woolP', { flat: true }); });
      // the copper roof: a steep pyramid in two steps, dormers, the lantern
      k.lathe(0, -12.4, [[11.6, 206], [11.2, 209], [6.4, 224.5]], 8, 'woolRoof', { flat: true, turn: PI / 8 }); k.lathe(0, -12.4, [[6.8, 224.3], [6.8, 225.3], [5.4, 225.3], [5.2, 230], [5.5, 230.2], [1.4, 238], [1.2, 239.5], [0.2, 243]], 8, 'woolRoof', { flat: true, turn: PI / 8 });
      for (i = 0; i < 8; i++) { q = i * PI / 4; k.box(Math.sin(q) * 9.6, -12.4 + Math.cos(q) * 9.6, 1.8, 2.6, 207, 211.5, 'woolP', { yaw: q }); k.lathe(Math.sin(q) * 9.9, -12.4 + Math.cos(q) * 9.9, [[1.35, 211.5], [0.1, 215]], 4, 'woolRoof', { flat: true, turn: q + PI / 4 }); }
      k.flood = null; k.at(); k.solid(779, 5331.7, 15.6 + 13, 8, 0, 118, 0.036); k.solid(779, 5361, 28.6, 7.8, 0, 118, 0.036); k.solid(780, 5347, 14, 22, 0, 176, 0.036);
    },
    detail: function (k) {   // the great pointed door, and slender shafts up the first floors
      k.at(794.4, 5347.3, 1.534); for (var i = 0; i < 3; i++) { var w = 5.4 + i * 0.9, O = k.arch(0, 0, w, 5.6 + i * 0.3, 12, w * 0.75).slice(4), P = [[w / 2, 0.2, 0.5 + i * 0.35]], j; for (j = 0; j < O.length; j += 2) P.push([O[j], O[j + 1], 0.5 + i * 0.35]); P.push([-w / 2, 0.2, 0.5 + i * 0.35]); k.tube(P, 0.3, 6, 'woolP'); } k.quad([-2.6, 0.1, 0.12], [2.6, 0.1, 0.12], [2.6, 5.4, 0.12], [-2.6, 5.4, 0.12], 'door');
      for (i = 0; i < 8; i++) { var x = -21.7 + i * 6.2; k.tube([[x, 0.2, 0.25], [x, 14, 0.25]], 0.45, 6, 'woolP'); k.lathe(x, 0.3, [[0.6, 14], [0.7, 16], [0.05, 19]], 6, 'woolP'); }
    }
  });
  S('woolRoof', { kind: 0, tex: 'stucco', wall: '#6d8c7c', rough: 0.65, jh: 1.2 });

  // ------------------------------------------------------------------ City Hall (1812)
  S('chall', { kind: 5, bay: 3.9, fh: 7.6, w: 1.9, h: 4.9, sill: 1.1, n: 1, dep: 0.35, px: 2, py: 4, tex: 'stucco', wall: '#c9c2b2', mu: '#d8d4c8', jw: 1.5, jh: 0.6, bl: 0.3, e: 0.9, rough: 0.65 }); S('challP', { kind: 0, jw: 0, jh: 0 }, 'chall');
  L.add('cityHall', { local: true,
    x: 922, z: 5224, near: 200, cut: [[922.5, 5224.5, 3]],
    shell: function (k) {
      k.at(921.6, 5238, -0.081); k.flood = ['#ffefd0', 0.5, 0.7, 0, 38]; var B = [-31, -32, 31, -32, 31, 3, 20.5, 3, 20.5, -4, -20.5, -4, -20.5, 3, -31, 3], i; k.prism(B, 1.4, 16.8, 'chall', { fl: 2 }); k.prism(L.grow(B, 0.15), 0, 1.4, 'granite'); k.cap(B, 16.8, 'gravel');
      k.cornice(B, 8.6, [[0, 0], [0.3, 0.15], [0.3, 0.5], [0, 0.6]], 'challP'); k.cornice(B, 15.8, [[0, 0], [0.2, 0.1], [0.8, 0.6], [0.8, 1], [0, 1.1], [0, 2.1], [-0.4, 2.1], [-0.4, 1]], 'challP');
      k.box(0, -14, 26, 17, 16.8, 19.6, 'challP'); k.box(0, -10, 9, 9, 19.6, 24, 'challP'); k.cornice([-4.5, -14.5, 4.5, -14.5, 4.5, -5.5, -4.5, -5.5], 23.4, [[0, 0], [0.5, 0.3], [0.5, 0.7], [0, 0.8]], 'challP');
      k.lathe(0, -10, [[3.4, 24], [3.4, 25], [2.5, 25], [2.5, 30.6], [3.2, 30.8], [3.2, 31.4]], 16, 'challP'); for (i = 0; i < 8; i++) { var a = PI / 8 + i * PI / 4; k.lathe(Math.sin(a) * 3, -10 + Math.cos(a) * 3, [[0.28, 25], [0.24, 30.6]], 8, 'challP'); k.at(921.6, 5238, -0.081); } k.dome(0, -10, 2.8, 31.4, 2.6, 16, 'copper'); k.lathe(0, -10, [[0.7, 33.6], [0.7, 35], [0, 35.2]], 8, 'challP'); k.figure(0, 35, -10, 3.2, 'challP', { arm: [1.1, 0.4], w: 1.2 });
      k.far(true); k.box(0, -2.4, 21, 3.4, 0, 7.6, 'challP'); k.far(false); k.solid(921.6 - 1.2, 5223.5, 31, 16, 0, 16.8, -0.081);
    },
    detail: function (k) { k.at(921.6, 5238, -0.081); k.flood = ['#ffefd0', 0.5, 0.7, 0, 38]; k.row([-9.6, -6.2, -2.8, 2.8, 6.2, 9.6], 0, 0.42, 2.2, 7.4, 'challP', { order: 2, n: 12 }); k.beam(-10.6, 10.6, 0.6, 4.4, 7.4, 1.3, 'challP'); k.balustrade(-10.4, 10.4, 0.2, 8.7, 1.1, 'challP'); k.box(0, -1.6, 22, 4.6, 0, 2.2, 'granite'); k.steps(0, 0.7, 19, 2.2, 13, 'granite', 0.34); }
  });

  // ------------------------------------------------------------------ the Stock Exchange (1903), its front on Broad Street
  L.add('stockExchange', { local: true,
    x: 846, z: 6003, near: 200, cut: [[838.1, 6001.7, 3]],
    shell: function (k) {
      k.flood = ['#fff0d6', 0.7, 0.45, 4, 40]; var P = [823.4, 5984.3, 867.3, 5983.1, 869.3, 6024.5, 848.1, 6024, 847.9, 6019.2, 824.8, 6020.8], N = [823.4, 5984.3, 867.3, 5983.1, 867.64, 5987.02, 864.45, 5987.17, 865.86, 6016.54, 869.06, 6016.38, 869.3, 6024.5, 848.1, 6024, 847.9, 6019.2, 824.8, 6020.8], o = { t: 3, b: 7, e: 2.4, each: function (i, x0, z0, x1) { return x0 > 862 && x1 > 862 ? { s: 'marbleP', plain: true } : null; } };   // (between the columns and the glass there are three metres of air)
      k.prism(P, 0, 9.4, 'exch', o); k.cap(P, 9.4, 'marbleP'); k.prism(N, 9.4, 27, 'exch', o); k.prism(P, 27, 43, 'exch', o); k.cap(P, 27, 'marbleP', { down: true }); k.cap([823.4, 5984.3, 867.3, 5983.1, 869.3, 6024.5, 848.1, 6024, 847.9, 6019.2, 824.8, 6020.8], 43, 'gravel');
      k.prism([829.6, 5985.6, 851.6, 5985, 852.4, 6009.6, 863, 6009.4, 863.4, 6022.4, 849.2, 6021.8, 849, 6017.4, 830.4, 6018], 43, 47.6, 'exch', { top: 'gravel', e: 1, b: 1, t: 1 }); k.prism([834.4, 5990.6, 850.4, 5990.2, 851.2, 6010.8, 861.6, 6010.6, 862, 6021, 850.4, 6020.6, 850.2, 6016.4, 835, 6016.8], 47.6, 55.4, 'exch', { top: 'gravel', e: 1, b: 1, t: 1 });   // (the floors behind the pediment, measured by the laser)
      k.at(868.7, 6001.7, 1.619);
      k.box(0, 0.6, 33.5, 2.6, 0, 9.4, 'marble', { plain: true }); k.quad([-14.6, 10.2, -3.4], [14.6, 10.2, -3.4], [14.6, 26.6, -3.4], [-14.6, 26.6, -3.4], 'exchG');
      k.far(true); for (var i = -3; i < 3; i++) k.box((i + 0.5) * 5.1, 0.9, 1.5, 1.4, 9.4, 27, 'marbleP', { plain: true }); k.far(false); [-15.7, 15.7].forEach(function (x) { k.box(x, 0.6, 2.4, 2.4, 9.4, 27, 'marble', { plain: true }); });
      k.beam(-16.9, 16.9, 2.1, 2.2, 27, 3.2, 'marbleP'); k.pediment(0, 30.2, 1.5, 34, 6.2, 0.9, 'marbleP', 'exchT'); k.box(0, -2, 34, 5, 30, 36.5, 'marble', { plain: true }); k.balustrade(-16.8, 16.8, 1.4, 9.4, 1.1, 'marbleP'); k.flood = null; k.at(); k.solid(846.6, 6002.7, 22.2, 19.5, 0, 43, 0.045);
    },
    detail: function (k) {
      k.at(868.7, 6001.7, 1.619); k.flood = ['#fff0d6', 0.7, 0.45, 4, 40]; for (var i = -3; i < 3; i++) k.column((i + 0.5) * 5.1, 0.9, 0.82, 9.4, 27, 'marbleP', { order: 1, fluted: 'marbleF', n: 16 }); var f = [[0, 3.6, 1.2], [-3, 2.8, 0.6], [3, 2.8, 0.6], [-5.8, 2.1, 0.4], [5.8, 2.1, 0.4], [-8.4, 1.5, 0.2], [8.4, 1.5, 0.2], [-1.5, 2.4, 1], [1.5, 2.4, 1], [-4.4, 2.2, 1.1], [4.4, 2.2, 1.1], [-10.8, 1, 0.8], [10.8, 1, 0.8]]; f.forEach(function (p) { k.figure(p[0], 30.7, 2.0, p[1], 'marbleP', { arm: [p[2], p[2]], w: 1.4 }); });
      k.flood = null; flagWall(k, 0, 18.6, 2.35, 10.6);
      for (i = -3; i < 4; i++) { k.quad([i * 4.6 - 1.2, 0.1, 1.94], [i * 4.6 + 1.2, 0.1, 1.94], [i * 4.6 + 1.2, 5.4, 1.94], [i * 4.6 - 1.2, 5.4, 1.94], i % 2 ? 'door' : 'winBig'); k.box(i * 4.6, 2.2, 3.2, 0.7, 5.6, 6, 'marbleP', { under: true }); }
    }
  });
  // the country's flag, hung flat between the columns: w wide, its lower left corner's height y
  function flagWall(k, x, y, z, w) {
    var h = w / 1.9 / 13, i, j, c = w * 0.4, X = x - w / 2; for (i = 0; i < 13; i++) k.quad([X, y + i * h, z], [X + w, y + i * h, z], [X + w, y + i * h + h, z], [X, y + i * h + h, z], i % 2 ? 'exchW' : 'exchR');
    k.quad([X, y + 6 * h, z + 0.03], [X + c, y + 6 * h, z + 0.03], [X + c, y + 13 * h, z + 0.03], [X, y + 13 * h, z + 0.03], 'exchB'); for (i = 0; i < 9; i++) for (j = 0; j < (i % 2 ? 5 : 6); j++) { var u = X + c * (j + (i % 2 ? 1 : 0.5)) / 6, v = y + h * (6 + 7 * (i + 1) / 10), r = h * 0.3; k.poly([[u, v - r, z + 0.06], [u + r, v, z + 0.06], [u, v + r, z + 0.06], [u - r, v, z + 0.06]], 'exchW', { n: [0, 0, 1] }); }
  }
  S('exchR', { kind: 0, tex: 'stucco', wall: '#8f2330', rough: 0.9, grit: 0.2 }); S('exchW', { kind: 0, tex: 'stucco', wall: '#d5d2c8', rough: 0.9, grit: 0.2 }); S('exchB', { kind: 0, tex: 'stucco', wall: '#22315c', rough: 0.9, grit: 0.2 }); S('exchT', { kind: 0, tex: 'stucco', wall: '#77736b', rough: 0.9 });
  S('exchG', { kind: 1, bay: 2.45, fh: 4.1, w: 2.3, h: 3.95, sill: 0.08, n: 1, dep: 0.1, px: 2, py: 2, fr: 0.07, tex: 'stucco', wall: '#4a4338', mu: '#4a4338', metal: 0.4, bl: 0, lit: 1.2, e: 0 });
  S('exch', { kind: 1, bay: 4.4, fh: 5, w: 2.0, h: 3.2, sill: 0.9, n: 1, dep: 0.4, px: 2, py: 3, tex: 'stucco', wall: '#c2bdb0', mu: '#3a3a36', jw: 1.8, jh: 0.75, rough: 0.6 });

  // ------------------------------------------------------------------ Federal Hall (1842): a Greek temple on Wall Street, and the figure on its steps
  L.add('federalHall', { local: true,
    x: 899, z: 5923, near: 200, cut: [[899.8, 5922.6, 3]],
    shell: function (k) {
      k.at(896.3, 5949.6, -0.1304); k.flood = ['#fff0d6', 0.7, 0.4, 0, 20]; k.prism([-13.6, -54, 13.6, -54, 13.6, -6, -13.6, -6], 0, 14.6, 'fedSide', { sides: [1, 2, 3], fl: 1, b: 3, e: 1.2 }); k.box(0, -27.5, 29, 56, 0, 3.2, 'marble', { plain: true });
      k.beam(-14.4, 14.4, -0.4, 53.4, 14.2, 2.6, 'marbleP'); k.at(896.3, 5949.6, -0.1304 - PI / 2); k.gable(-54, -0.8, -14.6, 14.6, 16.8, 20.4, 'slate', null, 0.2); k.at(896.3, 5949.6, -0.1304); k.pediment(0, 16.8, -0.8, 29.2, 3.6, 0.7, 'marbleP');
      k.far(true); for (var i = -4; i < 4; i++) k.box((i + 0.5) * 3.74, -2, 1.5, 1.5, 3.2, 14.2, 'marbleP', { plain: true }); k.far(false); k.steps(0, 0.4, 27, 3.2, 18, 'granite', 0.34); k.flood = null; k.solid(896.3 + 3.8, 5949.6 - 29, 14.5, 25, 0, 17, -0.1304); k.solid2(0, -2, 14.5, 2.5, 0, 3.2); for (i = 0; i < 18; i++) k.solid2(0, 0.4 + 0.34 * (i + 0.5), 13.5, 0.17, 0, 3.2 * (18 - i) / 18); k.solid2(0, 3.4, 1.2, 1.2, 0, 3.6); for (i = -4; i < 4; i++) k.solid2((i + 0.5) * 3.74, -2, 0.8, 0.8, 0, 14);   // (the porch and the steps: people walk up them)
    },
    detail: function (k) {
      k.at(896.3, 5949.6, -0.1304); k.flood = ['#fff0d6', 0.7, 0.4, 0, 20]; for (var i = -4; i < 4; i++) { var x = (i + 0.5) * 3.74; k.lathe(x, -2, [[0.92, 3.2], [0.88, 7], [0.72, 13.2]], 16, 'marbleF', { ru: 0.92, win: 20 }); k.lathe(x, -2, [[0.72, 13.2], [1.05, 13.7], [1.05, 13.75]], 16, 'marbleP'); k.box(x, -2, 2.1, 2.1, 13.75, 14.2, 'marbleP', { under: true }); }
      k.quad([-1.6, 3.2, -5.92], [1.6, 3.2, -5.92], [1.6, 9, -5.92], [-1.6, 9, -5.92], 'door'); k.flood = null; k.box(0, 3.4, 2.4, 2.4, 0, 3.6, 'granite'); k.figure(0, 3.6, 3.4, 3.7, 'bronzeOld', { arm: [0.35, 0.1], w: 1.0 });
    }
  });
  S('fedSide', { kind: 1, bay: 5.4, fh: 11, w: 1.9, h: 7.4, sill: 1.6, n: 1, dep: 0.6, px: 2, py: 5 }, 'exch'); S('bronzeOld', { kind: 0, tex: 'stucco', wall: '#46534a', metal: 0.4, rough: 0.5 });

  // ------------------------------------------------------------------ Washington Square Arch (1892), 23 m
  L.add('washingtonArch', {
    x: 584, z: 3062, near: 200, cut: [[587.7, 3061.4, 4]],
    shell: function (k) {
      k.at(584.4, 3062.4, -0.067); k.flood = ['#fff2da', 0.9, 0.45, 0, 23]; var O = [0, 0, 19, 0, 19, 23.4, 0, 23.4], A = [k.arch(9.5, 0, 9.1, 9.9, 18)]; k.face(-9.5, 3.4, 9.5, 3.4, 0, O, A, 'marble', { deep: 6.8, noFoot: true }); k.face(9.5, -3.4, -9.5, -3.4, 0, O, A, 'marble'); k.cap([-9.5, -3.4, 9.5, -3.4, 9.5, 3.4, -9.5, 3.4], 23.4, 'marbleP');
      var P = [-9.5, -3.4, 9.5, -3.4, 9.5, 3.4, -9.5, 3.4]; k.cornice(P, 16.2, [[0, 0], [0.3, 0.2], [0.35, 0.8], [1, 1.2], [1.1, 1.8], [0, 2]], 'marbleP'); k.cornice(P, 22.2, [[0, 0], [0.4, 0.3], [0.6, 0.7], [0.6, 1.2], [-1, 1.4]], 'marbleP'); k.solid(584.4 - 7.02, 3062, 2.5, 3.4, 0, 23, -0.067); k.solid(584.4 + 7.02, 3062.9, 2.5, 3.4, 0, 23, -0.067); k.solid(584.4, 3062.4, 9.5, 3.4, 14.6, 23, -0.067);
    },
    detail: function (k) {
      k.at(584.4, 3062.4, -0.067); k.flood = ['#fff2da', 0.9, 0.45, 0, 23]; var f, q; for (f = 0; f < 2; f++) { k.at(584.4, 3062.4, -0.067 + f * PI); var O = k.arch(0, 0, 9.9, 9.9, 18).slice(4), P = [], j; for (j = 0; j < O.length; j += 2) P.push([O[j], O[j + 1], 3.45]); k.tube(P, 0.32, 6, 'marbleP'); k.box(0, 3.5, 1.2, 0.8, 14.1, 16.3, 'marbleP');
        for (q = -1; q < 2; q += 2) { k.box(q * 7, 3.6, 4.6, 0.6, 0, 2.2, 'marbleP'); k.box(q * 4.95, 3.5, 0.7, 0.4, 9.4, 10, 'marbleP'); k.box(q * 7, 3.45, 3.4, 0.2, 17.6 + 1.2, 21.6, 'marbleP'); k.lathe(q * 7, 3.5, [[1.2, 19], [1.25, 20.2], [1.1, 21.4]], 12, 'marbleP', { sq: 0.2 }); if (f) { k.box(q * 7, 4.2, 2.4, 1.7, 2.2, 3.2, 'marbleP'); k.figure(q * 7, 3.2, 4.2, 4.6, 'marbleP', { arm: [0.3, 0.5], w: 1.15 }); } } }
    }
  });

  // ------------------------------------------------------------------ the Oculus (2016): white ribs like a bird let go
  S('ocu', { kind: 0, tex: 'stucco', wall: '#d9dbda', rough: 0.45, grit: 0.35 }); S('ocuGlass', { kind: 1, bay: 1.9, fh: 3, w: 1.8, h: 2.9, sill: 0.05, n: 1, dep: 0.04, px: 1, py: 1, fr: 0.03, wall: '#c8cccb', mu: '#c8cccb', tex: 'stucco', bl: 0, lit: 4, e: 0, gl: '#e6f0f0', grit: 0.2 });
  L.add('oculus', { local: true,
    x: 587, z: 5563, near: 170, cut: [[583.6, 5562.1, 3]],
    shell: function (k) {
      k.at(586.6, 5562.8, -0.164); k.flood = ['#eef4ff', 0.8, 0.5, 0, 48]; var N = 34, q, i, H = 53, w = function (t) { return 17.6 * Math.pow(Math.max(0, 1 - t * t), 0.55) + 0.6; }, spine = function (t) { return 22 + 8 * (1 - t * t); };
      for (q = -1; q < 2; q += 2) {
        var G = [], g; for (i = 0; i <= 16; i++) { var t = -0.985 + 1.97 * i / 16, W = w(t), Y = spine(t); G.push([[t * H, 0, q * W * 0.95], [t * H, Y * 0.42, q * W * 0.93], [t * H, Y * 0.78, q * W * 0.62], [t * H, Y - 0.4, q * 1.6]]); } k.loft(G, 'ocuGlass', { flip: q > 0, win: true });
        for (i = 0; i < N; i++) { t = -0.96 + 1.92 * i / (N - 1); W = w(t); Y = spine(t); var x = t * H, m = Math.pow(1 - t * t, 0.6), out = 9 + 17 * m, up = 5 + 15 * m; g = 0.42; k.tube([[x, 0, q * (W + 0.7)], [x, Y * 0.45, q * (W + 0.5)], [x, Y * 0.82, q * W * 0.7], [x, Y + 0.4, q * 2.2]], [g, g, g * 0.9, g * 0.8], 4, 'ocu', { turn: PI / 4 });
          k.tube([[x, Y * 0.74, q * W * 0.78], [x, Y + 1.2, q * (W * 0.62 + out * 0.2)], [x, Y + up * 0.55, q * (W * 0.62 + out * 0.58)], [x, Y + up, q * (W * 0.62 + out)]], [g * 0.9, g * 0.95, g * 0.6, 0.1], 4, 'ocu', { turn: PI / 4 }); }
        var A = []; for (i = 0; i <= 14; i++) { t = -1 + 2 * i / 14; A.push([t * H, spine(t), q * 2]); } k.tube(A, 0.7, 5, 'ocu');
      }
      k.flood = null; k.solid(586.6, 5562.8, 40, 14.5, 0, 24, -0.164); k.solid(586.6, 5562.8, 50, 7, 0, 20, -0.164);
    }
  });

  // ------------------------------------------------------------------ the tall ship at the Seaport: ours, an iron square-rigger
  S('hullB', { kind: 0, tex: 'stucco', wall: '#23262a', rough: 0.5 }); S('hullR', { wall: '#6d2a22' }, 'hullB'); S('spar', { kind: 0, tex: 'stucco', wall: '#9a6c36', rough: 0.55, grit: 0.4 }); S('decking', { kind: 2, bay: 0, fh: 0.16, h: 0.015, mw: 0, wall: '#8a7455', sp: '#4c3e2c', tex: 'stucco', rough: 0.8 }); S('rope', { kind: 0, tex: 'stucco', wall: '#2b2723', rough: 0.9 }); S('canvas', { kind: 0, tex: 'stucco', wall: '#cfc6b1', rough: 0.9 });
  L.add('tallShip', {
    x: 1556, z: 5834, near: 260,
    shell: function (k) {
      k.at(1556, 5834, 1.19, -1.9); var S0 = [], S1 = [], i, D = [], l = 78, hw = function (t) { return 6 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), t > 0 ? 3.2 : 5)), 0.6) + 0.05; };   // z: toward the bow
      for (i = 0; i <= 16; i++) { var t = -1 + i / 8, z = t * l / 2, w = hw(t), y = 6.6 + 1.7 * t * t; S0.push([[-w * 0.92, -0.4, z * 0.97], [-w, 2, z], [-w, y, z + (t > 0.9 ? 1.5 : 0)]]); S1.push([[w * 0.92, -0.4, z * 0.97], [w, 2, z], [w, y, z + (t > 0.9 ? 1.5 : 0)]]); D.push([w, y - 1, z, y]); }
      k.loft(S0, 'hullB'); k.loft(S1, 'hullB', { flip: true }); for (i = 0; i < 16; i++) { var a = D[i], b = D[i + 1]; k.poly([[-a[0], a[1], a[2]], [-b[0], b[1], b[2]], [b[0], b[1], b[2]], [a[0], a[1], a[2]]], 'decking', { n: [0, 1, 0] }); }
      [-24, -2, 19].forEach(function (z, i) { var h = [40, 46, 43][i]; k.tube([[0, 5, z], [0, h * 0.5, z], [0, h, z]], [0.42, 0.34, 0.1], 7, 'spar'); [0.34, 0.5, 0.64, 0.77, 0.89].forEach(function (f, j) { var w = 13.5 - j * 2.2; k.tube([[-w, h * f, z + 0.5], [0, h * f, z + 0.5], [w, h * f, z + 0.5]], [0.09, 0.2, 0.09], 5, 'spar'); k.tube([[-w * 0.9, h * f - 0.35, z + 0.5], [0, h * f - 0.5, z + 0.5], [w * 0.9, h * f - 0.35, z + 0.5]], [0.15, 0.38, 0.15], 5, 'canvas'); });
        for (var q = -1; q < 2; q += 2) for (j = 0; j < 3; j++) k.tube([[q * 5.7, 6.4, z - 1.5 - j * 1.4], [0, h * (0.5 + j * 0.16), z]], 0.05, 3, 'rope'); var j; k.tube([[0, h * 0.95, z], [0, i === 2 ? 11 : 9, z + (i === 2 ? 27 : 19)]], 0.05, 3, 'rope'); });
      k.tube([[0, 7.6, 36], [0, 11, 50]], [0.4, 0.14], 7, 'spar'); k.box(0, -31, 7, 9, 5.5, 8.4, 'spar'); k.box(0, 8, 5, 7, 5.5, 7.8, 'spar'); for (i = -1; i < 2; i += 2) k.box(i * 0, -12, 3, 4, 5.5, 7.2, 'spar'); k.solid(1556, 5834, 5.6, 36, -3, 5.6, 1.19);
    }
  });

  // ------------------------------------------------------------------ the Statue of Liberty (1886): 93 m from the ground to the torch
  S('verd', { kind: 0, tex: 'stucco', wall: '#6f9c89', rough: 0.72, grit: 0.7 }); S('verdF', { kind: 6 }, 'verd'); S('fort', { kind: 0, tex: 'stone', wall: '#9b9285', jw: 1.6, jh: 0.7 }); S('ped', { kind: 0, tex: 'stone', wall: '#b9ad98', jw: 1.5, jh: 0.75 }); S('lawn', { kind: 0, tex: 'stucco', wall: '#4d6a34', rough: 1 }); S('leafy', { kind: 0, tex: 'stucco', wall: '#33512a', rough: 1 });
  L.add('liberty', {
    x: -659, z: 9082, near: 0,
    shell: function (k) {
      k.at(-659, 9082, 1.03); var i, a, P = []; for (i = 0; i < 28; i++) { a = i / 28 * PI * 2; P.push(Math.sin(a) * (105 + 14 * Math.sin(a * 3)), -40 + Math.cos(a) * (165 + 12 * Math.cos(a * 2 + 1))); } k.prism(L.wound(P), -3, 1.2, 'fort'); k.cap(L.wound(P), 1.2, 'lawn'); for (i = 0; i < 46; i++) { a = i * 2.4; var rr = 0.75 + 0.18 * Math.sin(i * 7.1); if (Math.cos(a) > 0.75) continue; k.lathe(Math.sin(a) * 104 * rr, -40 + Math.cos(a) * 160 * rr, [[0.5, 1], [4.5, 5], [5.2, 9], [3, 13], [0, 14.5]], 6, 'leafy'); }
      var F = []; for (i = 0; i < 22; i++) { a = (i + 0.5) / 22 * PI * 2; var r = i % 2 ? 31 : 47; F.push(Math.sin(a) * r, Math.cos(a) * r); } k.prism(L.wound(F), 1, 11, 'fort'); k.cap(L.wound(F), 11, 'lawn');
      k.flood = ['#eafff2', 0.9, 0.9, 10, 95]; k.lathe(0, 0, [[28, 11], [28, 13], [19, 20], [18, 20.5]], 4, 'ped', { flat: true, turn: PI / 4 }); k.lathe(0, 0, [[14.2, 20.5], [13, 27], [13.8, 27.4], [13.8, 28.6], [12.2, 29], [11.4, 40], [13, 41], [13, 43], [11.8, 43.2], [11.4, 47]], 4, 'ped', { flat: true, turn: PI / 4 }); for (i = 0; i < 4; i++) { k.at(-659, 9082, 1.03 + i * PI / 2); for (var j = -1; j < 2; j++) k.quad([j * 3.6 - 1.2, 30, 8.65], [j * 3.6 + 1.2, 30, 8.65], [j * 3.6 + 1.2, 39, 8.2], [j * 3.6 - 1.2, 39, 8.2], 'sash'); }
      // the robe: folds run down it, the left knee pushes forward
      k.at(-659, 9082, 1.03); var sec = [[47, 5.6, 5.2, 0], [50, 5.3, 4.8, 0], [56, 4.7, 4.3, 0.15], [62, 4.3, 3.7, 0.2], [67, 3.9, 3.2, 0.1], [71, 4.2, 3.1, 0], [74, 4.5, 2.9, -0.1], [76, 3.2, 2.2, 0], [77.2, 1.5, 1.5, 0.1], [79, 1.35, 1.4, 0.2]], R0 = sec.map(function (s, m) { var P = []; for (var i = 0; i < 40; i++) { var a = i / 40 * PI * 2, f = m < 7 ? 1 + 0.075 * Math.sin(a * 11 + m * 0.35) * (1 - m / 9) + 0.045 * Math.sin(a * 5 + m * 0.8) : 1, kn = m < 5 ? 0.6 * Math.max(0, Math.cos(a - 0.5)) * Math.sin(m / 5 * PI) : 0; P.push([Math.sin(a) * s[1] * f, s[0], Math.cos(a) * (s[2] * f + kn) + s[3]]); } return P; }); k.loft(R0, 'verd', { close: true });
      k.tube([[-3.9, 73.8, 0.4], [-1.5, 70, 3.3], [1.8, 64, 4.3], [3.8, 58, 4.0]], [1.1, 1.0, 0.9, 0.4], 7, 'verd');
      k.lathe(0, 0.35, [[1.3, 78.6], [2.1, 80], [2.25, 82], [2.1, 83.6], [1.4, 84.8], [0, 85.2]], 14, 'verd', { sq: 1.08 }); k.tube([[0, 82, 2.4], [0, 81.2, 2.95], [0, 80.9, 2.5]], [0.2, 0.36, 0.2], 6, 'verd'); k.tube([[0, 82.2, -1.2], [0, 80.8, -2.4], [0, 79.6, -1.9]], [1.4, 1.1, 0.5], 8, 'verd'); k.lathe(0, 0.35, [[2.35, 82.9], [2.75, 84.1], [2.5, 84.2]], 16, 'verd'); for (i = -3; i < 4; i++) { a = i * 0.42; k.tube([[Math.sin(a) * 2.3, 83.9 + Math.cos(a) * 0.4, 1], [Math.sin(a) * 6, 84.4 + Math.cos(a) * 3.8, 1.9]], [0.34, 0.05], 4, 'verd'); }
      // the arm with the torch, the arm with the tablet
      k.tube([[-3.6, 74.2, 0.2], [-4.9, 78, 0.6], [-5.5, 82.5, 1], [-5.6, 86.6, 1.4]], [1.75, 1.45, 1.05, 0.7], 10, 'verd'); k.tube([[-3.6, 73.5, 0], [-4.6, 76, 0.2], [-5.1, 78.4, 0.4]], [2.0, 1.9, 1.5], 8, 'verd'); k.lathe(-5.65, 1.4, [[0.35, 85.4], [0.6, 87.4], [1.9, 88.6], [1.9, 89.4], [1.2, 89.5]], 10, 'verd'); k.flood = ['#ffc860', 3, 3, 0, 1]; k.lathe(-5.65, 1.4, [[0.9, 89.4], [1.35, 90.4], [0.8, 91.9], [0, 93.2]], 8, 'gold'); k.flood = ['#eafff2', 0.9, 0.9, 10, 95];
      k.tube([[3.7, 74, 0], [5, 70.4, 0.8], [4.4, 68, 2.6], [3.2, 67.4, 3.8]], [1.6, 1.35, 1.0, 0.6], 9, 'verd'); k.at(-659, 9082, 1.03); var T0 = [[2.9, 66.4, 2.7], [5.6, 66.9, 1.7], [6.1, 74, 1.1], [3.4, 73.5, 2.1]], T1 = T0.map(function (p) { return [p[0] + 0.25, p[1], p[2] + 0.8]; }); k.poly(T1, 'verd'); k.poly(T0.slice().reverse(), 'verd'); for (i = 0; i < 4; i++) { j = (i + 1) % 4; k.quad(T0[i], T0[j], T1[j], T1[i], 'verd'); } k.flood = null;
    }
  });
})();
