/*
 * Midtown East, 2: 42nd Street from Vanderbilt Avenue to the river, Tudor City, and the towers by the United Nations.
 * Shared pieces: RP.Landmarks.E in mideast.js. 42nd Street's middle is z = 232: its north side stands at z = 222, its south side at 253.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, D = L.D, E = L.E;

  // ------------------------------------------------------------------ One Vanderbilt (2020), 427 m: four leaning volumes, each cut off on a slant
  S('v1', { kind: 1, bay: 1.52, fh: 4.55, w: 1.48, h: 3.35, sill: 0.95, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#cfc9ba', mu: '#c3cacb', gl: '#d3e8f2', f0: 0.34, bl: 0.02, e: 0, grit: 0.15, rough: 0.35, lit: 0.9 }); S('v1P', { kind: 0, wall: '#d7d2c6' }, 'v1'); S('v1C', { kind: 1, fh: 4.4, h: 4.3, sill: 0.05, f0: 0.24, lit: 9, bl: 0 }, 'v1');
  L.add('vanderbilt1', {
    x: 784, z: 191, near: 220, high: 80, cut: [[783.1, 191, 3]],
    shell: function (k) {
      var B = [750.3, 160.4, 816, 160.4, 816, 221.6, 750.3, 221.6], C = [753, 163, 813.4, 163, 813.4, 186, 797, 208, 753, 214];
      k.flood = ['#fff3e0', 0.7, 0.2, 0, 40]; k.prism(C, 0, 15, 'lobby', { fl: 2 }); k.loft([[15, 0], [27, 1]].map(function (t) { var a = t[1] ? [750.3, 160.4, 816, 160.4, 816, 186, 816, 221.6, 750.3, 221.6] : C, P = [], i; for (i = 0; i < 10; i += 2) P.push([a[i], t[0], a[i + 1]]); return P; }), 'v1P', { flat: true, close: true, flip: true }); k.prism(B, 27, 41, 'v1', { fl: 3 }); k.cap(B, 41, 'gravel'); k.flood = null;
      E.taper(k, [750.3, 178, 792, 221.6], 41, [764, 184, 788, 209], 262, [240, 250, 268, 258], 'v1', 'v1C'); E.taper(k, [756, 160.4, 816, 196], 41, [768, 171.5, 804, 192], 300, [276, 288, 306, 294], 'v1', 'v1C');
      E.taper(k, [772, 184, 816, 221.6], 41, [779, 190, 803.5, 210], 345, [318, 330, 352, 338], 'v1', 'v1C'); var P = [757, 166, 811, 217], Q = [770, 178, 799, 205]; E.taper(k, P, 41, Q, 397, [366, 366, 372, 372], 'v1', 'gravel');
      k.flood = ['#fff4e0', 0.8, 1.6, 360, 420]; E.taper(k, [769, 176.5, 786, 206], 360, [770, 178, 785, 204], 410, [384, 390, 404, 396], 'v1C'); E.taper(k, [783, 176.5, 800.6, 206], 360, [784, 178, 799, 204], 410, [392, 398, 412, 402], 'v1C'); k.lathe(786, 192, [[1.5, 385], [1.1, 412], [0.5, 424], [0.1, 427]], 8, 'chrome'); k.flood = null;
      E.solid(k, [[0, 27, C], [27, 41, B], [41, 250, [752, 162, 814, 162, 814, 220, 752, 220]]]);
    },
    detail: function (k) { [['s', 780, 210.5], ['e', 813.4, 176]].forEach(function (f, i) { E.front(k, f[0], f[1], f[2]); E.canopy(k, 0, i ? 10 : 12, 2.4, 4.4, 'brass', { t: 0.3 }); E.doors(k, 0, 8, 3.4, 'glassDoor', 0.3); }); }
  });

  // ------------------------------------------------------------------ One Grand Central Place, the old Lincoln Building (1930)
  S('goth', { kind: 5, bay: 3.2, fh: 11, w: 1.5, h: 9, sill: 1, n: 1, dep: 0.6, px: 1, py: 4, tex: 'stone', wall: '#c4bba8', mu: '#6c675d', bl: 0, e: 0.6, lit: 9 });
  L.add('east42_60', {
    x: 809, z: 282, near: 160, high: 60, cut: [[810.5, 285.2, 3]],
    shell: function (k) {
      var T = D.east42_60; E.stack(k, T, function (a, b) { return a < 1 ? ['baseL', { b: 6 }] : a > 200 ? null : a > 114 ? ['brBT', { t: 13 }] : 'brB'; }, { par: 'brLP' }); k.flood = ['#ffe6bd', 1.3, 0.9, 186, 212]; var P = E.R(791.7, 269.5, 841.3, 290.2); k.prism(L.grow(P, 0.1), 188.5, 200.7, 'goth', { fl: 1 });
      for (var i = 0; i < 12; i++) [269.2, 290.5].forEach(function (z) { var x = 793.6 + i * 4.15; k.box(x, z, 0.8, 0.8, 186, 203.4, 'brLP', { plain: true }); k.lathe(x, z, [[0.55, 203.4], [0, 205.6]], 4, 'brLP', { flat: true, turn: PI / 4 }); }); [791.5, 841.4].forEach(function (x) { for (i = 0; i < 5; i++) { var z = 270.6 + i * 4.7; k.box(x, z, 0.8, 0.8, 186, 203.4, 'brLP', { plain: true }); } });
      k.prism(E.R(797, 272.8, 836, 287), 200.7, 211, 'goth', { fl: 1 }); k.cap(E.R(797, 272.8, 836, 287), 211, 'walCu'); k.flood = null; E.solid(k, T, 100);
    },
    detail: function (k) { E.front(k, 'n', 816.5, 252.8); k.face(-7, 0, 7, 0, 0, [0, 0, 14, 0, 14, 17, 0, 17], [k.arch(7, 0, 8.4, 8.6, 14)], 'brLP', { off: 1.1, deep: 0, noFoot: true }); E.pane(k, -4.2, 4.2, 4, 13, 0.08, 'walGr'); E.doors(k, 0, 8.4, 4, 'door', 0.1); [-20, -13, 13, 20].forEach(function (x) { E.pane(k, x - 2.8, x + 2.8, 0.4, 5, 0.06, 'shop'); }); }
  });

  // ------------------------------------------------------------------ Bowery Savings Bank (1923): an arch as tall as a church under a row of small ones, brick piers nine floors high, tiles along the top
  S('bow', { kind: 1, bay: 2.6, fh: 3.45, w: 1.5, h: 2.3, sill: 0.7, n: 1, dep: 0.45, px: 2, py: 2, span: 1, sp: '#5d665c', tex: 'brickbuff', wall: '#a99a88', mu: '#4c453a', bl: 0.3, e: 1 }); S('bowA', { kind: 5, bay: 1.75, fh: 4.4, w: 1.15, h: 3.2, sill: 0.7, px: 1, py: 2, dep: 0.5, span: 0, e: 0.4 }, 'bow'); S('bowP', { kind: 0, tex: 'stone', wall: '#b1a797', jw: 1.3, jh: 0.6 }, 'bow'); S('bowS', { jw: 0, jh: 0 }, 'bowP'); S('bowT', { kind: 0, tex: 'brickold', wall: '#96553a' }, 'bow'); S('bowG', { kind: 0, tex: 'stucco', wall: '#a4766a', rough: 0.35, grit: 0.4 }, 'bow');
  L.add('east42_110', {
    x: 969, z: 283, near: 170, local: true, cut: [[970.8, 279.9, 3]],
    shell: function (k) {
      var T = D.east42_110, V = RP.Villages, not = function (i, a, b, c, d) { return b < 253.5 && d < 253.5 ? false : null; }; k.prism(T[0][2], 0, 38.4, 'bow', { fl: 9, b: 6, each: not }); k.cap(L.wound(T[0][2]), 38.4, 'gravel'); k.prism(T[1][2], 38.4, 65.2, 'bow'); k.prism(T[1][2], 65.2, 69.3, 'bowA', { fl: 1 }); k.cap(L.wound(T[1][2]), 69.3, 'gravel'); k.cornice(L.wound(T[1][2]), 68.6, [[0, 0], [0.3, 0.2], [0.8, 0.8], [0.8, 1.1]], 'bowS', { open: false }); k.cornice(L.wound(T[1][2]), 69.7, [[0.95, 0], [0.95, 0.2], [-0.8, 1.1]], 'bowT'); k.prism(T[2][2], 69.3, 79.7, 'bow', { fl: 3 }); k.cap(L.wound(T[2][2]), 79.7, 'bowT'); k.cornice(L.wound(T[2][2]), 79.2, [[0, 0], [0.7, 0.4], [0.7, 0.7], [-0.6, 1.4]], 'bowT');
      E.front(k, 'n', 970, 252.9); var A = [k.arch(15.7, 0, 10.6, 13.4, 18)]; [4.4, 27].forEach(function (u) { A.push(k.arch(u, 1, 2.6, 4.6, 8)); });
      k.flood = ['#ffdca6', 0.9, 0.3, 0, 40]; k.face(-15.7, 0, 15.7, 0, 0, [0, 0, 31.4, 0, 31.4, 27, 0, 27], A, 'bowP', { deep: 2.6, fill: 'walGr', noFoot: true }); k.at(); E.front(k, 'n', 970, 252.9); k.wall(15.7, 0, -15.7, 0, 27, 31.4, 'bowA', { fl: 1, n: 18, e: 0.3 }); k.wall(15.7, 0, -15.7, 0, 31.4, 38.4, 'bow', { fl: 2 }); k.cornice([15.7, 0, -15.7, 0], 26.2, [[0, 0], [0.35, 0.2], [0.4, 0.7], [0, 0.9]], 'bowS', { open: true }); k.cornice([15.7, 0, -15.7, 0], 31.4, [[0, 0], [0.25, 0.1], [0.5, 0.5], [0, 0.8]], 'bowS', { open: true });
      // the brick piers between its windows, all the way up
      for (var i = 0; i <= 6; i++) V.slab(k, -15.5 + i * 5.17 - (i ? 0.5 : 0), -15.5 + i * 5.17 + (i < 6 ? 0.5 : 0), 32.2, 64.8, 0.45, 'bowS', { under: true }); k.flood = null; k.at(); E.solid(k, T);
    },
    detail: function (k) {
      var V = RP.Villages, i; E.front(k, 'n', 970, 252.9); k.flood = ['#ffdca6', 0.9, 0.3, 0, 40];
      // the arch steps back in rings, every other stone of the outer one carved; its columns are rose granite
      [0, 1, 2, 3].forEach(function (j) { var r = 5.45 + j * 0.42, z = 0.1 - j * 0.03, P = []; for (i = 0; i <= 18; i++) { var a = PI * i / 18; P.push([Math.cos(a) * r, 13.4 + Math.sin(a) * r, z]); } k.tube(P, 0.19, 6, 'bowS'); [-1, 1].forEach(function (q) { k.tube([[q * r, 0.9, z], [q * r, 12.9, z]], 0.17, 6, j & 1 ? 'bowG' : 'bowS'); }); }); [-1, 1].forEach(function (q) { V.slab(k, q * 6.1 - 0.95, q * 6.1 + 0.95, 12.8, 13.45, 0.45, 'bowS', { under: true }); V.slab(k, q * 6.1 - 0.95, q * 6.1 + 0.95, 0, 0.9, 0.45, 'bowS'); }); for (i = 0; i < 17; i++) { var b = PI * (i + 0.5) / 17; if (i & 1) continue; var c = Math.cos(b), d = Math.sin(b), q = function (r, t) { return [c * r - d * t, 13.4 + d * r + c * t, 0.16]; }; k.poly([q(7, -0.5), q(8.1, -0.58), q(8.1, 0.58), q(7, 0.5)], 'bowS', { n: [0, 0, 1] }); }
      // two rose windows by its head, corbels under the small arches, their columns
      [-10.6, 10.6].forEach(function (x) { V.disc(k, x, 21, 1.15, 0.06, 'sash', 18); V.loop(k, x, 21, 1.3, 0.32, 0.18, 'bowS', 18); for (i = 0; i < 8; i++) { var e = i * PI / 8; V.stroke(k, x - Math.cos(e) * 1.15, 21 - Math.sin(e) * 1.15, x + Math.cos(e) * 1.15, 21 + Math.sin(e) * 1.15, 0.07, 0.1, 'bowS'); } }); for (i = 0; i < 36; i++) V.slab(k, -15.5 + i * 0.88, -15.1 + i * 0.88, 25.6, 26.3, 0.3, 'bowS', { under: true, top: false }); for (i = 0; i <= 18; i++) k.lathe(-15.4 + i * 1.711, 0.1, [[0.2, 27.6], [0.13, 27.9], [0.12, 29.6], [0.24, 30]], 6, 'bowG'); [-11.3, 11.3].forEach(function (x) { V.ring(k, x, 5.6, 2.6, 0.35, 0.15, 'bowS', { n: 9, inner: false }); });
      E.doors(k, 0, 10.4, 4.2, 'door', -2.5); k.box(0, -2.2, 10.4, 0.7, 4.2, 5, 'brass', { under: true }); [-1.8, 1.8].forEach(function (x) { k.tube([[x, 1, -2.2], [x, 18.4, -2.2]], 0.16, 6, 'brass'); }); V.disc(k, 8.7, 13.2, 0.8, 0.95, 'marbleP', 18); V.loop(k, 8.7, 13.2, 0.85, 0.14, 1, 'brass', 18); E.hands(k, 8.7, 13.2, 1.02, 0.7); V.slab(k, 8.55, 8.85, 12.9, 13.5, 0.92, 'brass'); k.flood = null;
    }
  });

  // ------------------------------------------------------------------ Chanin Building (1929)
  S('chF', { kind: 0, tex: 'rock', wall: '#c9b48c', rough: 0.6, grit: 1 }); S('chB', { kind: 0, tex: 'stucco', wall: '#7d6238', rough: 0.4, metal: 0.8, grit: 0.7 });
  E.shopRow('chanin', [['e', 1038.8, 282.9, 59.8, -1, 0, [-4.8, 4.8]], ['n', 1020.1, 253, 37.3, -1, 0, [-4.8, 4.8]]], 'black');
  L.add('chanin', {
    x: 1016, z: 286, near: 210, high: 70, cut: [[1019.7, 284.1, 3]],
    shell: function (k) {
      var T = D.chanin, i; E.stack(k, T, function (a, b) { return a < 1 ? ['brB', { b: 18.4 }] : a > 175 ? null : a > 90 ? ['brBT', { t: 3 }] : 'brB'; }, { par: 'brBP' }); var P = L.wound(T[0][2]); k.prism(L.grow(P, 0.05), 0, 5.4, 'shop', { fl: 1 }); k.prism(L.grow(P, 0.12), 5.4, 7.4, 'chB'); k.prism(L.grow(P, 0.06), 7.4, 12.6, 'baseL', { fl: 1 }); k.prism(L.grow(P, 0.2), 12.6, 17.4, 'chF'); k.cornice(P, 17.2, [[0, 0], [0.4, 0.2], [0.4, 0.8], [0, 1]], 'brLP');
      // the crown: buttresses standing out from a set-back core, lit from behind them
      k.flood = ['#ffdf9c', 1.7, 0.7, 170, 200]; var c = E.R(1014.6, 267.6, 1025.2, 297.6); k.prism(E.R(1012.7, 264.6, 1027, 300.6), 174.5, 178.6, 'brBP'); k.cap(E.R(1012.7, 264.6, 1027, 300.6), 178.6, 'gravel'); k.prism(c, 176, 196, 'brBT', { t: 3 }); k.cap(c, 196, 'gravel');
      for (i = 0; i < 12; i++) { var z = 264.9 + i * 3.22; [[1012.7, -1], [1027.2, 1]].forEach(function (s) { k.box(s[0] + s[1] * 0.2, z, 2.6, 1, 174, 187, 'brLP', { plain: true }); k.box(s[0] - s[1] * 1.4, z, 2.4, 1, 187, 193, 'brLP', { plain: true }); }); } for (i = 0; i < 5; i++) [[264.4, -1], [300.8, 1]].forEach(function (s) { var x = 1014 + i * 2.95; k.box(x, s[0] + s[1] * 0.2, 1, 2.6, 174, 187, 'brLP', { plain: true }); k.box(x, s[0] - s[1] * 1.6, 1, 2.6, 187, 193, 'brLP', { plain: true }); }); k.flood = null; E.solid(k, T, 90);
    },
    detail: [function (k) {
      // the terracotta band: curling leaves of our own, over the bronze one
      [['n', 1020, 252.8, 18.4], ['e', 1038.9, 282.8, 29.6]].forEach(function (f) { E.front(k, f[0], f[1], f[2]); for (var x = -f[3] + 1; x < f[3] - 1; x += 3.1) { var P = [], i; for (i = 0; i <= 9; i++) { var a = -0.6 + i * 0.62, r = 0.25 + i * 0.13; P.push([x + 1.2 + Math.cos(a) * r, 15.2 + Math.sin(a) * r * 1.2, 0.32]); } k.tube(P, [0.1, 0.16, 0.2, 0.22, 0.22, 0.22, 0.2, 0.18, 0.14, 0.05], 5, 'chF'); k.leaf([[x, 12.9, 0.3], [x + 0.5, 14.4, 0.55], [x, 16.6, 0.3], [x - 0.4, 14.4, 0.5]], 'chF'); }
        // the bronze band: life beginning in the waves, then fish, then birds (our own drawing of the idea)
        var n = Math.round(f[3] / 1.3), w = 2 * f[3] / n, j; for (j = 0; j < n; j++) { var u = -f[3] + (j + 0.5) * w, p = j / n, W = []; for (i = 0; i <= 6; i++) W.push([u - w / 2 + i * w / 6, 5.72 + Math.sin(i / 6 * PI * 2) * 0.11, 0.2]); k.tube(W, 0.06, 4, 'brass');
          if (p < 0.3) k.tube([0, 1, 2, 3, 4, 5].map(function (a) { return [u + Math.cos(a * 1.1) * (0.12 + a * 0.08), 6.55 + Math.sin(a * 1.1) * (0.12 + a * 0.08), 0.2]; }), [0.05, 0.07, 0.09, 0.1, 0.09, 0.04], 4, 'brass');
          else if (p < 0.65) { k.leaf([[u - 0.75, 6.5, 0.16], [u, 6.2, 0.26], [u + 0.6, 6.5, 0.18], [u, 6.85, 0.26]], 'brass'); k.leaf([[u + 0.5, 6.5, 0.18], [u + 0.95, 6.15, 0.22], [u + 0.8, 6.5, 0.18], [u + 0.95, 6.85, 0.22]], 'brass'); }
          else { k.leaf([[u - 0.9, 6.45, 0.16], [u, 6.35, 0.26], [u + 0.7, 6.5, 0.18], [u, 6.55, 0.26]], 'brass'); k.leaf([[u - 0.15, 6.45, 0.24], [u + 0.5, 7.2, 0.2], [u + 0.35, 6.5, 0.24]], 'brass'); k.leaf([[u - 0.1, 6.45, 0.24], [u + 0.75, 5.95, 0.2], [u + 0.35, 6.45, 0.24]], 'brass'); } } });
    }, function (k) { E.shopDraw(k, 'chanin', 'blackstone'); E.front(k, 'n', 1020, 252.8); k.box(0, 0.4, 9, 1, 0, 7.6, 'blackstone', { plain: true }); E.doors(k, 0, 6.4, 3.4, 'door', 0.95); E.pane(k, -3.2, 3.2, 3.6, 6.8, 0.95, 'walGr'); E.front(k, 'e', 1038.8, 283); k.box(0, 0.4, 9, 1, 0, 7.6, 'blackstone', { plain: true }); E.doors(k, 0, 6.4, 3.4, 'door', 0.95); E.pane(k, -3.2, 3.2, 3.6, 6.8, 0.95, 'walGr'); }]
  });

  // ------------------------------------------------------------------ Graybar Building (1927): Lexington Avenue's back door to Grand Central, with rats on the canopy's struts
  E.shopRow('graybar', [['e', 1038.6, 107.1, 75.5, -1, 0, [-14.6, 14.6]]], 'dark');
  S('gbL', { kind: 0, tex: 'stone', wall: '#aaa091', jw: 1.5, jh: 0.75 }); S('gbB', { kind: 0, tex: 'stucco', wall: '#7d6d45', metal: 0.5, rough: 0.5 }); S('gbC', { kind: 1, bay: 2.45, fh: 3.65, w: 1.3, h: 1.9, sill: 0.85, n: 1, span: 1, dep: 0.25, px: 1, py: 2, tex: 'brickbuff', wall: '#cbbd9f', sp: '#2a2624', mu: '#3b3631', bl: 0.35, e: 0.7 });
  L.add('graybar', {
    x: 997, z: 107, near: 170, local: true, cut: [[1008.2, 112, 3]],
    shell: function (k) { var T = D.graybar; E.stack(k, T, function (a, b) { return a < 1 ? ['baseL', { b: 7 }] : a > 118 ? null : 'brB'; }, { par: 'brLP' }); E.solid(k, T, 90);
      // the head of the deep court on Lexington: pale piers with black brick between the windows, floor over floor
      k.wall(1017.55, 96.2, 1017.55, 125.3, 12.6, 82.6, 'gbC'); k.wall(1012.15, 101.4, 1012.15, 120.2, 84.2, 110.4, 'gbC');
    },
    detail: function (k) {
      // over the middle door: a carved panel, two robed figures with their hands full, and a flagpole on a post of coloured tiles
      E.front(k, 'e', 1038.6, 107.3); var V = RP.Villages; V.slab(k, -4.6, 4.6, 11, 14.6, 0.5, 'brLP'); V.slab(k, -1.9, 1.9, 14.6, 15.2, 0.5, 'brLP'); [-1, 1].forEach(function (s) { V.slab(k, s * 3.1 - 1.15, s * 3.1 + 1.15, 10.4, 14.3, 0.62, 'baseL'); k.figure(s * 3.1, 10.7, 0.7, 3.2, 'brLP', { arm: [0.5, 0.3] }); for (var i = -3; i < 4; i++) k.tube([[s * 3.1 + i * 0.12, 13.4, 0.64], [s * 3.1 + i * 0.32, 14.2, 0.64]], 0.03, 4, 'brLP'); }); k.lathe(0, 0.95, [[0, 10.7], [0.4, 10.9], [0.24, 11.3], [0.34, 12.6]], 8, 'darkmetal'); k.lathe(0, 0.95, [[0.34, 12.6], [0.62, 12.9], [0.62, 14.7], [0.4, 15]], 8, 'clothB'); [13.1, 13.8, 14.5].forEach(function (y) { k.lathe(0, 0.95, [[0.64, y - 0.1], [0.66, y], [0.64, y + 0.1]], 8, 'clothY'); }); k.lathe(0, 0.95, [[0.14, 15], [0.07, 27], [0, 27.3]], 6, 'darkmetal'); for (var f = 0; f < 7; f++) k.box(2.3, 0.95, 4.4, 0.05, 26.6 - f * 0.42 - 0.42, 26.6 - f * 0.42, f % 2 ? 'clothW' : 'clothR', { plain: true }); k.box(1, 0.95, 1.9, 0.09, 24.9, 26.61, 'clothB', { plain: true });
      // three doors to the trains under bronze canopies: the middle one hangs from a coved recess, the side ones from carved heads. Rats climb the rods towards their cones (drawn after a photograph)
      E.front(k, 'e', 1038.6, 107.3); k.face(-14.5, 0, 14.5, 0, 0, [0, 0, 29, 0, 29, 11.2, 0, 11.2], [[10.7, 0, 18.3, 0, 18.3, 10.5, 10.7, 10.5], [2.6, 0, 7.6, 0, 7.6, 3.5, 2.6, 3.5], [21.4, 0, 26.4, 0, 26.4, 3.5, 21.4, 3.5]], 'gbL', { off: 0.9, deep: 0, noFoot: true });
      E.pane(k, -3.1, 3.1, 4.9, 8.8, 0.22, 'walGr'); k.poly([[-3.1, 8.8, 0.26], [3.1, 8.8, 0.26], [3.8, 10.5, 0.9], [-3.8, 10.5, 0.9]], 'brLP'); [-1, 1].forEach(function (d) { k.poly([[d * 3.1, 4.6, 0.26], [d * 3.8, 4.6, 0.9], [d * 3.8, 10.5, 0.9], [d * 3.1, 8.8, 0.26]], 'gbL', { n: [-d * 0.65, 0, 0.76] }); });
      var rod = function (x, y, z, x1, z1, rat) { k.tube([[x, y, z], [x1, 4.95, z1]], 0.075, 6, 'gbB'); var t = 0.45, X = x + (x1 - x) * t, Y = y + (4.95 - y) * t, Z = z + (z1 - z) * t; k.lathe(X, Z, [[0.08, Y - 0.3], [0.3, Y], [0.3, Y + 0.06], [0.08, Y + 0.1]], 10, 'gbB'); if (rat) { k.tube([[X, Y - 0.95, Z + 0.32], [X, Y - 0.7, Z + 0.24], [X, Y - 0.42, Z + 0.17], [X, Y - 0.2, Z + 0.12]], [0.05, 0.14, 0.11, 0.03], 6, 'gbB'); k.tube([[X, Y - 0.95, Z + 0.32], [X + 0.14, Y - 1.2, Z + 0.36], [X - 0.06, Y - 1.45, Z + 0.36]], 0.02, 4, 'gbB'); } };
      [[-9.5, 6.6, 2.4], [0, 8.6, 3.2], [9.5, 6.6, 2.4]].forEach(function (c, j) {
        var x = c[0], w = c[1], d = c[2]; E.doors(k, x, j === 1 ? 6.6 : 5, 3.5, 'door', 0.22); if (j === 1) k.box(0, 0.35, 7.4, 0.3, 3.6, 4.3, 'gbB', { plain: true });
        k.box(x, 0.9 + d / 2, w, d, 4.35, 4.95, 'gbB', { plain: true, under: true }); k.poly([[x - w / 2 + 0.3, 4.33, 1.1], [x + w / 2 - 0.3, 4.33, 1.1], [x + w / 2 - 0.3, 4.33, 0.7 + d], [x - w / 2 + 0.3, 4.33, 0.7 + d]], 'glow', { n: [0, -1, 0] }); for (var i = 0; i < 8; i++) k.box(x + (i - 3.5) * w / 8, 0.92 + d, w / 8 - 0.3, 0.06, 4.47, 4.82, 'darkmetal', { plain: true });
        [-1, 0, 1].forEach(function (i) {
          if (j === 1) { k.lathe(i * 2, 0.62, [[0, 9.45], [0.36, 9.55], [0.36, 9.75], [0, 9.85]], 10, 'gbB'); rod(i * 2, 9.6, 0.62, i * 2.7, 0.7 + d, true); }
          else { var X = x + i * 2.3; k.box(X, 1.15, 0.66, 0.5, 7.7, 8, 'brLP', { plain: true }); k.box(X, 1.12, 0.56, 0.44, 7.0, 7.7, 'gbL', { plain: true }); k.tube([[X, 7.62, 1.36], [X, 7.38, 1.46], [X, 7.12, 1.36]], [0.2, 0.25, 0.12], 7, 'gbL'); k.box(X, 1.42, 0.34, 0.12, 7.5, 7.58, 'brLP', { plain: true }); rod(X, 7.1, 1.42, X, 0.7 + d, false); }
        });
      });
      E.shopDraw(k, 'graybar', 'brLP');
    }
  });

  // ------------------------------------------------------------------ Socony-Mobil Building (1956): seven thousand panels of embossed steel
  S('soc', { kind: 1, bay: 1.75, fh: 3.66, w: 0.92, h: 1.75, sill: 0.95, n: 1, dep: 0.12, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#868583', mu: '#6c6d6e', metal: 0.25, rough: 0.55, jw: 1.75, jh: 0, bl: 0.4, e: 0.4, grit: 0.8 }); S('socP', { kind: 0, jh: 1.83 }, 'soc'); S('socB', { kind: 1, bay: 3.4, fh: 5, w: 3.3, h: 3.1, sill: 0.9, n: 1, dep: 0.08, tex: 'stucco', wall: '#2b2e30', mu: '#a9afb1', rough: 0.25, bl: 0.1, e: 0, grit: 0.2, lit: 2 }, 'soc');
  E.shopRow('socony', [['n', 1126, 253, 127.5, -1, 0, [-9.8, 9.8]], ['w', 1062.3, 282.6, 59.5, 27, 5]], 'dark');
  L.add('socony', {
    x: 1126, z: 282, near: 190, high: 60, cut: [[1123.9, 286.6, 3]],
    shell: function (k) { var T = D.socony; k.prism(L.grow(L.wound(T[0][2]), 0.06), 0, 5.6, 'shop', { fl: 1 }); k.prism(L.grow(L.wound(T[0][2]), 0.12), 5.6, 7, 'chrome'); E.stack(k, T, function (a, b) { return a < 1 ? ['socB', { b: 7 }] : a > 170 ? 'socP' : 'soc'; }, { par: 'socP' }); E.solid(k, T, 160); },
    detail: function (k) {
      // relief: pyramids stamped into the lower panels, where one can see them
      E.front(k, 'n', 1126, 268.95); for (var i = 0; i < 6; i++) for (var j = 0; j < 14; j++) { var x = -36 + j * 5.55, y = 19 + i * 3.66; k.poly([[x - 0.42, y - 0.42, 0.02], [x + 0.42, y - 0.42, 0.02], [x, y, 0.3]], 'socP'); k.poly([[x + 0.42, y - 0.42, 0.02], [x + 0.42, y + 0.42, 0.02], [x, y, 0.3]], 'socP'); k.poly([[x + 0.42, y + 0.42, 0.02], [x - 0.42, y + 0.42, 0.02], [x, y, 0.3]], 'socP'); k.poly([[x - 0.42, y + 0.42, 0.02], [x - 0.42, y - 0.42, 0.02], [x, y, 0.3]], 'socP'); }
      E.front(k, 'n', 1126, 253); E.pane(k, -9.8, 9.8, 0.1, 9.6, 0.55, 'lobby'); [-9.8, 9.8].forEach(function (x) { k.box(x, 0.3, 0.3, 0.6, 0, 9.6, 'chrome', { plain: true }); }); k.poly([[-9.6, 6.6, 0.1], [9.6, 6.6, 0.1], [9.6, 6, 5], [-9.6, 6, 5]], 'chrome', { n: [0, 1, 0] }); k.poly([[-9.6, 6.55, 0.1], [9.6, 6.55, 0.1], [9.6, 5.95, 5], [-9.6, 5.95, 5]], 'glow', { n: [0, -1, 0] }); k.box(0, 5, 19.2, 0.12, 5.7, 6.4, 'chrome', { plain: true }); E.doors(k, 0, 10, 3.2, 'glassDoor', 0.61); E.shopDraw(k, 'socony', 'socP', true);
    }
  });

  // ------------------------------------------------------------------ Daily News Building (1930): white stripes, the granite door, the globe behind it
  S('dn', { kind: 1, bay: 2.35, fh: 3.5, w: 1.2, h: 1.85, sill: 0.95, n: 1, span: 1, dep: 0.3, px: 1, py: 2, tex: 'brickbuff', wall: '#d6d1c4', sp: '#5a3a30', mu: '#3b2f2b', bl: 0.45, e: 1, rough: 0.75, grit: 0.6 }); S('dnP', { kind: 0 }, 'dn'); S('dnG', { kind: 0, tex: 'stone', wall: '#b3a99b', rough: 0.6 }); S('ocean', { kind: 4, sp: '#2d5f7d', wall: '#5fa0c4', tex: 'stucco', glow: 0.8, grit: 0 }); S('landG', { kind: 4, sp: '#b89a55', wall: '#d9c07c', tex: 'stucco', glow: 0.7, grit: 0 });
  L.add('dailyNews', {
    x: 1352, z: 282, near: 200, high: 60, cut: [[1332.8, 284.9, 3]],
    shell: function (k) {
      var T = D.dailyNews; E.stack(k, T, function (a, b) { return a < 1 ? null : a > 139 ? 'dnP' : ['dn', { t: 0.4 }]; }, { par: 'dnP', ph: 0.5 }); var P = L.wound(T[0][2]);
      k.prism(P, 0, 13.7, 'dn', { b: 0.9, each: function (i, x0, z0, x1, z1) { return z0 < 254.5 && z1 < 254.5 && Math.min(x0, x1) < 1336 ? false : null; } }); k.cap(P, 13.7, 'gravel'); E.front(k, 'n', 1350.4, 253.5); k.face(-44.5, 0, 44.5, 0, 0, [0, 0, 89, 0, 89, 13.7, 0, 13.7], [[70.5, 0, 79.5, 0, 79.5, 6.4, 70.5, 6.4]], 'dnP', { deep: 0.1, noFoot: true, win: false }); k.at(1350.4, 253.42, PI); k.wall(20.2, 0, -44.4, 0, 5.8, 13.5, 'dn', { n: 27, fl: 2, e: 0 }); k.wall(44.4, 0, 40.8, 0, 5.8, 13.5, 'dn', { n: 1, fl: 2, e: 0 });
      k.at(); E.solid(k, T.slice(1), 130); k.solid(1343.5, 288.5, 62.4 / 2 + 6, 24, 0, 13.7); k.solid(1310.4, 260, 4.3, 7, 0, 13.7); k.solid(1392.6, 288.5, 12.2, 24, 0, 13.7); k.solid(1329, 260, 4.8, 7, 0, 13.7); k.solid(1365, 259, 30, 6.4, 0, 13.7);
    },
    detail: [function (k) {
      // the granite front: rays over a skyline of our own, people hurrying beneath (the carving there is still somebody's)
      E.front(k, 'n', 1319.9, 253.35); k.flood = ['#fff0d2', 0.9, 0.5, 0, 14]; var i, x; k.face(-10, 0, 10, 0, 0, [0, 0, 20, 0, 20, 14.6, 0, 14.6], [[5.5, 0, 14.5, 0, 14.5, 6.4, 5.5, 6.4]], 'dnG', { off: 0.7, deep: 0.2, noFoot: true }); for (i = -8; i <= 8; i++) { var a = i * 0.17, r0 = 2.4, r1 = 6.6; k.poly([[Math.sin(a) * r0, 7.2 + Math.cos(a) * r0 * 0.6, 0.78], [Math.sin(a + 0.05) * r1 * 1.35, 7.2 + Math.cos(a + 0.05) * r1, 0.78], [Math.sin(a - 0.05) * r1 * 1.35, 7.2 + Math.cos(a - 0.05) * r1, 0.78]], 'dnP', { n: [0, 0, 1] }); }
      [2.2, 3.4, 2.6, 4.6, 3.8, 5.4, 3.2, 4.2, 2.4, 3, 2].forEach(function (h, j) { var u = -7.6 + j * 1.52; k.box(u, 0.85, 1.05, 0.35, 7, 7.2 + h, 'dnG', { plain: true }); k.box(u, 0.85, 0.5, 0.35, 7.2 + h, 7.8 + h, 'dnG', { plain: true }); }); for (i = 0; i < 13; i++) k.figure(-9 + i * 1.5, 6.5, 0.95, 1.25, 'dnG', { arm: [0.4, 0.2] }); [-7.6, 7.6].forEach(function (u) { k.box(u, 0.95, 0.4, 0.4, 2, 5.4, 'glow', { plain: true }); }); k.flood = null;
      // tall shop windows between the piers all along the street, a bronze frieze of leaves over them, and round the corner on Second Avenue too
      [[1350.4, 253.5, 'n', -44.4, 20.2, 14], [1405.9, 297.55, 'e', -14.6, 14.6, 6]].forEach(function (f, q) { E.front(k, f[2], f[0], f[1]); var V = RP.Villages, w = (f[4] - f[3]) / f[5], j; for (j = 0; j < f[5]; j++) { var u = f[3] + (j + 0.5) * w; if (j % 4 === 3) E.pane(k, u - w / 2 + 0.55, u + w / 2 - 0.55, 0.5, 4.5, 0.08, 'shop'); else E.display(k, u, w - 1.1, 0.5, 4.5, 260 + j + q * 20, 'brass'); if (j % 5 === 2) E.doors(k, u + w * 0.27, 1.1, 2.7, 'glassDoor', 0.2); V.slab(k, u - w / 2 + 0.55, u + w / 2 - 0.55, 4.7, 5.5, 0.14, 'brass'); for (var m = 0; m < 3; m++) V.disc(k, u - w * 0.3 + m * w * 0.3, 5.1, 0.24, 0.18, 'dnG', 6); } for (j = 0; j <= f[5]; j++) V.slab(k, f[3] + j * w - 0.35, f[3] + j * w + 0.35, 0, 5.8, 0.18, 'dnP'); });
      // and in the narrow corner by the alley
      E.front(k, 'n', 1350.4, 253.5); E.display(k, 42.6, 2.5, 0.5, 4.5, 299, 'brass'); RP.Villages.slab(k, 41.35, 43.85, 4.7, 5.5, 0.14, 'brass'); [41, 44.2].forEach(function (u) { RP.Villages.slab(k, u - 0.3, u + 0.2, 0, 5.8, 0.18, 'dnP'); });
    }, function (k) {
      // the lobby: black glass, and the great globe sunk in its pit
      E.front(k, 'n', 1319.9, 253.5); var z0 = -13.2; k.quad([-4.6, 0.1, z0], [4.6, 0.1, z0], [4.6, 6.4, z0], [-4.6, 6.4, z0], 'blackstone', { plain: true }); k.quad([-4.6, 0.1, 0], [-4.6, 0.1, z0], [-4.6, 6.4, z0], [-4.6, 6.4, 0], 'blackstone', { plain: true }); k.quad([4.6, 0.1, z0], [4.6, 0.1, 0], [4.6, 6.4, 0], [4.6, 6.4, z0], 'blackstone', { plain: true }); k.poly([[-4.6, 6.4, z0], [4.6, 6.4, z0], [4.6, 6.4, 0], [-4.6, 6.4, 0]], 'glow', { n: [0, -1, 0] }); k.poly([[-4.6, 0.16, 0], [4.6, 0.16, 0], [4.6, 0.16, z0], [-4.6, 0.16, z0]], 'greenMarble', { n: [0, 1, 0] });
      var R = 1.85, y = 1.75, z = -8, P = [], i, j; for (i = 0; i <= 10; i++) { var a = -PI / 2 + PI * i / 10; P.push([Math.cos(a) * R, y + Math.sin(a) * R]); } k.lathe(0, z, P, 18, 'ocean'); [[-0.5, 0.65, 0.5], [-0.35, 0.1, 0.42], [-0.2, -0.35, 0.36], [0.55, 0.5, 0.5], [0.75, 0.05, 0.42], [0.62, -0.4, 0.3], [1.6, 0.6, 0.6], [2.6, 0.5, 0.55], [2.9, -0.5, 0.35]].forEach(function (c) { var Q = [], N = [Math.sin(c[0]) * Math.cos(c[1]), Math.sin(c[1]), Math.cos(c[0]) * Math.cos(c[1])], U = L.norm([N[2], 0, -N[0]]), V = L.cross(N, U); for (j = 0; j < 9; j++) { var t = j * 0.698, q = c[2] * R * (0.7 + 0.3 * Math.sin(j * 2.3 + c[0])); var p = [N[0] * R + U[0] * Math.cos(t) * q + V[0] * Math.sin(t) * q, N[1] * R + V[1] * Math.sin(t) * q, N[2] * R + U[2] * Math.cos(t) * q + V[2] * Math.sin(t) * q], l = Math.hypot(p[0], p[1], p[2]) / (R * 1.015); Q.push([p[0] / l, y + p[1] / l, z + p[2] / l]); } var C = [N[0] * R * 1.02, y + N[1] * R * 1.02, z + N[2] * R * 1.02]; for (j = 0; j < 9; j++) k.poly([C, Q[j], Q[(j + 1) % 9]], 'landG', { n: N }); });
      k.lathe(0, z, [[3.3, 0.16], [3.3, 1], [3.1, 1], [3.1, 0.2]], 20, 'brass'); k.lathe(0, z, [[3.1, 0.18], [0.4, 0.17]], 20, 'glow');
    }]
  });

  // ------------------------------------------------------------------ Tudor City (1927 to 1930): the towers, their sign, the bridge over 42nd Street
  S('tud', { kind: 1, bay: 2.7, fh: 2.95, w: 1.15, h: 1.55, sill: 0.8, n: 1, dep: 0.2, px: 2, py: 3, fr: 0.045, tex: 'brick', wall: '#8c6250', sp: '#c1b196', mu: '#8d8878', bl: 0.4, e: 0.9, rough: 0.88 }); S('tudP', { kind: 0 }, 'tud'); S('tudB', { kind: 5, bay: 4, fh: 4.2, w: 1.9, h: 3, sill: 0.6, tex: 'stone', wall: '#bda98a', mu: '#5d564a', jw: 1.1, jh: 0.5 }, 'tud'); S('signR', { kind: 4, sp: '#c9c4b8', wall: '#ff5a3c', tex: 'stucco', glow: 3.5, grit: 0 });
  function tudor(k, T, top) { E.stack(k, T, function (a, b) { return a < 1 && b > 60 ? 'tud' : a < 1 ? ['tud', { b: 0.5 }] : a > top ? null : 'tud'; }, { par: 'limeP', ph: 1.3, thin: 1 }); var F = T[0][1] < 2 ? T[1][2] : T[0][2]; k.prism(L.grow(L.wound(F), 0.06), 0, 9, 'tudB', { fl: 2 }); k.cornice(L.wound(F), 9, [[0, 0], [0.3, 0.15], [0.3, 0.6], [0, 0.8]], 'limeP'); E.solid(k, T, 90); }
  // (Windsor Tower and Tudor Tower are in mideast-tudor.js, with the rest of the houses; here the block behind them and the bridge)
  E.TUD = { tudorCity: D.tudorCity, tudor3: D.tudor3 };
  L.add('tudor2', { x: 1553, z: 362, near: 180, local: true, cut: [[1553, 362.2, 3]], shell: function (k) { tudor(k, D.tudor2, 200); }, detail: function (k) { E.front(k, 'e', 1581.2, 361); E.canopy(k, 0, 3.6, 4.6, 3.2, 'clothG', { posts: 'brass', t: 0.5 }); E.doors(k, 0, 2.8, 3); } });
  L.add('tudor3', {
    x: 1590.5, z: 232.5, near: 190, local: true, cut: [],
    shell: function (k) {
      // Tudor City Place crosses over 42nd Street on a steel arch; stairs up from the sidewalks on both sides
      var X = 1590.5, Y = 6.3, i, P = [], z0 = 207, z1 = 258; k.box(X, 232.5, 13, z1 - z0, Y - 0.7, Y, 'granite', { plain: true, top: 'pave', under: true }); for (i = 0; i <= 12; i++) P.push([0, 2.2 + 3.2 * Math.sin(PI * i / 12), 214 + 37 * i / 12]); [-6, -2, 2, 6].forEach(function (d) { k.tube(P.map(function (p) { return [X + d, p[1], p[2]]; }), 0.2, 4, 'tudG'); }); [z0 + 2.5, z1 - 2.5].forEach(function (z) { k.box(X, z, 13, 5, 0, Y - 0.7, 'granite', { plain: true }); k.solid(X, z, 6.5, 2.5, 0, Y - 0.7); });
      k.solid(X, 232.5, 6.5, (z1 - z0) / 2, Y - 0.7, Y); [-6.4, 6.4].forEach(function (d) { k.box(X + d, 232.5, 0.3, z1 - z0 - (d < 0 ? 10 : 0), Y, Y + 0.25, 'tudG', { plain: true }); k.box(X + d, 232.5, 0.14, z1 - z0 - (d < 0 ? 10 : 0), Y + 1, Y + 1.12, 'tudG', { plain: true, under: true }); k.solid(X + d, 232.5, 0.12, (z1 - z0) / 2 - (d < 0 ? 5 : 0), Y, Y + 1.12); }); [z0, z1].forEach(function (z) { k.box(X, z, 13, 0.3, Y, Y + 1.1, 'granite', { plain: true }); k.solid(X, z, 6.5, 0.15, Y, Y + 1.1); });
      [z0 + 2.5, z1 - 2.5].forEach(function (z) { for (var n = 0; n < 18; n++) { var h = Y * (18 - n) / 18, x = X - 6.5 - 0.36 * (n + 0.5); k.box(x, z, 0.36, 3.6, 0, h, 'granite', { plain: true }); k.solid(x, z, 0.18, 1.8, 0, h); } });
    },
    detail: function (k) { var X = 1590.5, Y = 6.3; for (var z = 212; z < 254; z += 0.9) [-6.4, 6.4].forEach(function (d) { k.box(X + d, z, 0.05, 0.05, Y + 0.2, Y + 1.05, 'tudG', { plain: true }); }); [214, 226, 239, 251].forEach(function (z) { [-5.9, 5.9].forEach(function (d) { k.tube([[X + d, Y, z], [X + d, Y + 3.4, z]], 0.07, 6, 'tudG'); k.lathe(X + d, z, [[0.1, Y + 3.4], [0.26, Y + 3.7], [0.2, Y + 4.1], [0, Y + 4.25]], 8, 'glowwhite'); }); }); }
  });
  S('tudG', { kind: 0, tex: 'stucco', wall: '#33463a', rough: 0.55, metal: 0.3, grit: 0.5 });

  // ------------------------------------------------------------------ Ford Foundation (1967): offices on two sides of a garden under glass
  S('ford', { kind: 1, bay: 1.95, fh: 4.1, w: 1.88, h: 3.4, sill: 0.35, n: 1, dep: 0.12, px: 1, py: 1, fr: 0.04, tex: 'stucco', wall: '#6d4a37', mu: '#6d4a37', bl: 0.2, e: 0, gl: '#d9c6a8', lit: 1.6, grit: 0.7, rough: 0.7 }); S('fordR', { kind: 0, tex: 'stucco', wall: '#74503c', rough: 0.75, grit: 0.9 }); S('fordG', { kind: 0, tex: 'stone', wall: '#a68d7c', rough: 0.7 });
  L.add('ford', {
    x: 1496, z: 193, near: 190, local: true, cut: [[1482.8, 187.9, 3]],
    shell: function (k) {
      var x0 = 1468.6, x1 = 1522.7, z0 = 166.6, z1 = 218.6, H = 49.3, ax = 1486, az = 186; k.prism([x0, z0, x1, z0, x1, az, ax, az, ax, z1, x0, z1], 0, 40.8, 'ford', { fl: 10, b: 0.5 }); k.cap([x0, z0, x1, z0, x1, az, ax, az, ax, z1, x0, z1], 40.8, 'gravel'); k.prism(E.R(x0, z0, x1, z1), 40.8, H, 'ford', { fl: 2 }); k.wall(ax, z1 - 1, ax, az, 40.8, H, 'ford', { fl: 2 }); k.wall(ax, az, x1 - 1, az, 40.8, H, 'ford', { fl: 2 });
      k.cap(E.R(x0, z0, x1, z1), H, 'gravel', { holes: [L.wound(E.R(ax + 6, az + 6, x1 - 7, z1 - 7))] }); k.cap(E.R(ax, az, x1, z1), 40.8, 'fordR', { down: true, holes: [L.wound(E.R(ax + 6, az + 6, x1 - 7, z1 - 7))] }); k.box(1473.5, 186, 9.6, 19.6, H, 59.7, 'fordG', { plain: true });
      // the granite piers
      [[x0 + 2, z0 + 2.6], [x0 + 2, z1 - 2.6], [x1 - 2, z0 + 2.6], [x1 - 2, z1 - 2.6], [ax, z1 - 2.6], [x1 - 2, az], [x0 + 2, az]].forEach(function (p) { k.box(p[0], p[1], 4.6, 5.8, 0, H + 0.4, 'fordG', { plain: true }); k.solid(p[0], p[1], 2.3, 2.9, 0, H); });
      // the garden's glass is left out: only its bars are drawn, and you look in
      var i; for (i = 1; i < 10; i++) { var y = i * 4.1; k.box((ax + x1) / 2, z1 - 0.4, x1 - ax, 0.22, y - 0.1, y + 0.1, 'fordR', { plain: true, under: true }); k.box(x1 - 0.4, (az + z1) / 2, 0.22, z1 - az, y - 0.1, y + 0.1, 'fordR', { plain: true, under: true }); } for (i = 1; i < 8; i++) k.box(ax + i * 4.6, z1 - 0.4, 0.2, 0.3, 0, 40.8, 'fordR', { plain: true }); for (i = 1; i < 7; i++) k.box(x1 - 0.4, az + i * 4.7, 0.3, 0.2, 0, 40.8, 'fordR', { plain: true });
      k.solid((x0 + ax) / 2, 192.6, (ax - x0) / 2, 26, 0, H); k.solid((ax + x1) / 2, (z0 + az) / 2, (x1 - ax) / 2, (az - z0) / 2, 0, H); k.solid((ax + x1) / 2, z1 - 0.4, (x1 - ax) / 2, 0.2, 0, 40.8); k.solid(x1 - 0.4, (az + z1) / 2, 0.2, (z1 - az) / 2, 0, 40.8); k.solid((ax + x1) / 2, (az + z1) / 2, (x1 - ax) / 2, (z1 - az) / 2, 40.8, H);
    },
    detail: function (k) {
      // the terraces of the garden, a pool, trees
      k.at(); var M = RP.M.rng(41), i; [[1504, 192, 34, 11, 2.6], [1504, 200, 34, 6, 1.7], [1500, 206, 24, 6, 0.9]].forEach(function (b) { k.box(b[0], b[1], b[2], b[3], 0, b[4], 'fordG', { plain: true, top: 'hedge' }); }); k.box(1503, 212, 8, 5, 0.1, 0.55, 'fordG', { plain: true, top: 'pool' });
      for (i = 0; i < 11; i++) { var x = 1490 + M() * 28, z = 189 + M() * 24, y = z < 197.5 ? 2.6 : z < 203 ? 1.7 : 0.5, h = 6 + M() * 11, r = 1.6 + M() * 1.5; k.tube([[x, y, z], [x + 0.3, y + h * 0.5, z], [x, y + h, z + 0.2]], [0.2, 0.13, 0.05], 5, 'soil'); [[0, 0.75, 1], [0.9, 0.6, 0.72], [-0.8, 0.9, 0.66], [0.1, 1.06, 0.6]].forEach(function (c) { var R = r * c[2], cy = y + h * c[1]; k.lathe(x + c[0] * r * 0.7, z + c[0] * 0.5, [[0, cy - R * 0.8], [R * 0.85, cy - R * 0.35], [R, cy + R * 0.1], [R * 0.6, cy + R * 0.6], [0, cy + R * 0.8]], 7, 'hedge'); }); }
      for (i = 0; i < 26; i++) { x = 1488 + M() * 32; z = 188 + M() * 21; y = z < 197.5 ? 2.6 : z < 203 ? 1.7 : 0.9; r = 0.5 + M() * 0.6; k.shrub(x, z, y, r * 1.1, r * 1.45, 'hedge', 8); } E.front(k, 'n', 1477, 166.55); E.doors(k, 0, 6, 3.4, 'glassDoor'); E.canopy(k, 0, 8, 3, 4, 'fordR');
    }
  });

  // ------------------------------------------------------------------ One UN Plaza (1976): folded blue-green glass, no wall anywhere (the concrete tower north of it: mideast-mission.js)
  S('unp', { kind: 1, bay: 1.42, fh: 1.63, w: 1.38, h: 1.58, sill: 0.03, n: 1, dep: 0.02, px: 1, py: 1, fr: 0.025, tex: 'stucco', wall: '#8f9fa3', mu: '#c6cbcb', gl: '#adc8cf', f0: 0.36, bl: 0.12, e: 0, metal: 0.15, rough: 0.25, grit: 0.1, lit: 0.6 }); S('unpP', { kind: 0, wall: '#93acb2' }, 'unp'); S('unM', { kind: 0, tex: 'stucco', wall: '#868f9b', jw: 2.4, jh: 1.05, cast: 1, metal: 0.2, rough: 0.55, grit: 0.5, e: 0 }); S('unW', { kind: 0, tex: 'stucco', wall: '#dfe2e2', rough: 0.4, grit: 0.1, e: 0 });
  S('unG', { kind: 0, tex: 'stucco', wall: '#5f7a72', metal: 0.2, rough: 0.5, grit: 0.15, e: 0 }); S('unC', { kind: 0, tex: 'stucco', wall: '#8fb0ab', metal: 0.2, rough: 0.2, grit: 0.05, e: 0 });
  L.add('un1', {
    x: 1607, z: 48, near: 170, high: 60, cut: [[1612.2, 41.6, 3]],
    shell: function (k) {
      // the City's shape, and the slanted folds between its tiers
      var low = function (y) { return Math.abs(y - 49.8) < 0.2 || Math.abs(y - 108.9) < 0.2 ? y - 7 : y; }, A = D.un1.map(function (t) { return [low(t[0]), low(t[1])].concat(t.slice(2)); }); E.stack(k, A.slice(1), 'unp', { par: 'unpP', ph: 0.4 }); k.prism(A[0][2], 0, 8.1, 'lobby', { fl: 1 });
      [[49.8, 37.2, 41.7, 1607, 1602.6], [108.9, 41.7, 44.9, 1610.1, 1607]].forEach(function (f) { k.poly([[1634.6, f[0] - 7, f[1] - 0.05], [f[4], f[0] - 7, f[1] - 0.05], [f[3], f[0] + 7, f[2] - 0.05], [1634.6, f[0] + 7, f[2] - 0.05]], 'unp', { win: true }); k.poly([[1634.6, f[0] - 7, f[1]], [1634.6, f[0] - 7, f[2]], [1634.6, f[0] + 7, f[2]]], 'unpP', { n: [1, 0, 0] }); k.poly([[f[4], f[0] - 7, f[1]], [f[4], f[0] - 7, f[2]], [f[3], f[0] + 7, f[2]]], 'unpP', { n: [-1, 0, 0] }); }); E.solid(k, A, 150);
      // its foot (credits/mideast.md): grey metal over the doors on the avenue, and a skirt of the same glass that hangs over the whole sidewalk of 44th Street
      E.front(k, 'e', 1634.6, 47.95); k.box(0, 0.16, 30.7, 0.32, 3.8, 8, 'unM', { plain: true }); E.front(k, 's', 1609.2, 63.1); k.box(0, 2.25, 53, 4.5, 3.9, 9.2, 'unp', { top: 'gravel', under: true }); k.at(); k.solid(1609.2, 65.35, 26.5, 2.25, 3.9, 9.2);
    },
    detail: function (k) {   // lamps under the skirt, the hotel's doors, the glass roof on green steel over those on the avenue
      E.front(k, 's', 1609.2, 63.1); for (var x = -23.4; x <= 24; x += 5.2) k.poly([[x - 0.5, 3.87, 1.6], [x + 0.5, 3.87, 1.6], [x + 0.5, 3.87, 2.6], [x - 0.5, 3.87, 2.6]], 'glow', { n: [0, -1, 0] }); E.doors(k, 0, 6, 3, 'glassDoor'); E.front(k, 'e', 1634.6, 40); k.box(0, 4.5, 12.2, 0.12, 4.98, 5.24, 'unW', { plain: true, under: true }); [-6.04, 6.04].forEach(function (x) { k.box(x, 2.24, 0.12, 4.5, 4.98, 5.24, 'unW', { plain: true, under: true }); }); k.poly([[-6, 5.2, 4.5], [6, 5.2, 4.5], [6, 5.2, 0], [-6, 5.2, 0]], 'unC'); k.poly([[-6, 5.16, 0], [6, 5.16, 0], [6, 5.16, 4.5], [-6, 5.16, 4.5]], 'unC', { n: [0, -1, 0] });
      for (var i = 0; i < 8; i++) for (var j = 0; j < 3; j++) { var X = -6 + i * 1.5, Z = j * 1.48, m = [X + 0.75, 4.2, Z + 0.74]; [[X, 5.1, Z], [X + 1.5, 5.1, Z], [X, 5.1, Z + 1.48], [X + 1.5, 5.1, Z + 1.48]].forEach(function (c) { k.tube([m, c], 0.045, 3, 'unG'); }); if (i < 7) k.tube([m, [X + 2.25, 4.2, m[2]]], 0.045, 3, 'unG'); }
      [-5.2, 5.2].forEach(function (x) { k.box(x, 0.9, 1.1, 1.4, 0, 4.15, 'blackstone', { plain: true }); }); for (x = -20; x < 9; x += 2.3) { k.lathe(x, 5.6, [[0.16, 0], [0.16, 0.98], [0.1, 1.04], [0, 1.05]], 12, 'chrome'); k.solid(1640.2, 40 - x, 0.16, 0.16, 0, 1.05); } k.solid(1635.5, 45.2, 0.7, 0.55, 0, 4.15); k.solid(1635.5, 34.8, 0.7, 0.55, 0, 4.15); E.doors(k, 0, 5, 3, 'glassDoor'); }
  });

  // ------------------------------------------------------------------ 845 UN Plaza (2001), 262 m of bronze glass
  S('u845', { kind: 1, bay: 1.95, fh: 3.62, w: 1.9, h: 2.9, sill: 0.45, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#3a302a', mu: '#2d2622', gl: '#a88f74', f0: 0.24, bl: 0.12, e: 0, metal: 0.4, rough: 0.3, grit: 0.15 });
  L.add('unPlaza845', { x: 1608, z: -212, near: 170, high: 80, cut: [[1607.8, -211.4, 3]], shell: function (k) { var P = L.wound(D.unPlaza845[0][2]); k.prism(P, 7, 262, 'u845'); k.cap(P, 262, 'tar'); k.prism(L.grow(P, -0.5), 0, 7, 'lobbyBz', { fl: 1 }); k.cap(P, 7, 'seaP', { down: true }); E.solid(k, [[0, 262, P]]); }, detail: function (k) { E.front(k, 'e', 1620.3, -209.7); E.canopy(k, 0, 9, 7, 4, 'brass', { posts: 'brass' }); E.doors(k, 0, 5, 3, 'door', -0.4); [-14, 14].forEach(function (x) { E.planter(k, x, 3, 12, 2, 0.8, 'blackstone', 'blooms'); }); } });

  // ------------------------------------------------------------------ Beekman Tower (1928), River House (1931)
  S('brMT', { wall: '#9c8a72', sp: '#6a5a4b' }, 'brOT'); S('brMP', { kind: 0 }, 'brMT');
  L.add('mitchell3', { x: 1677, z: -355, near: 170, local: true, high: 40, cut: [[1678.8, -354.6, 3]], shell: function (k) { var T = D.mitchell3; E.stack(k, T, function (a, b) { return a < 1 ? 'baseL' : a > 74 ? 'brMP' : 'brMT'; }, { par: 'brMP' }); k.flood = ['#ffd49a', 1.3, 0.8, 60, 92]; for (var i = 0; i < 8; i++) { var a = PI / 8 + i * PI / 4, x = 1676 + Math.sin(a) * 6, z = -354.6 + Math.cos(a) * 5.4; k.box(x, z, 1.3, 1.3, 63, 87.6, 'brMP', { yaw: a, plain: true }); k.lathe(x, z, [[0.7, 87.6], [0, 89.4]], 4, 'brLP', { flat: true }); } k.lathe(1676, -354.6, [[4.4, 85.8], [4.4, 90.6], [3.2, 91.4], [0, 92]], 8, 'brMP', { flat: true, turn: PI / 8 }); k.flood = null; E.solid(k, T, 80); }, detail: function (k) { E.front(k, 'e', 1703.5, -354); E.canopy(k, 0, 4, 4, 3.4, 'clothK', { posts: 'brass' }); E.doors(k, 0, 3, 3); } });
  S('rhW', { kind: 1, bay: 2.9, fh: 3.15, w: 1.3, h: 1.75, sill: 0.8, n: 1, dep: 0.16, px: 1, py: 2, tex: 'brick', wall: '#7f766b', mu: '#b5b0a4', bl: 0.4, e: 0.7 }); S('rhB', { kind: 0 }, 'rhW'); S('rhS', { kind: 0, tex: 'stone', wall: '#a59b8a', jw: 0, jh: 0 }); S('rhM', { kind: 0, tex: 'stucco', wall: '#565b5e', metal: 0.2, rough: 0.6 }); S('rhG', { kind: 1, bay: 2.4, fh: 3.45, w: 2.1, h: 2.1, sill: 0.9, n: 1, dep: 0.05, px: 3, py: 1, tex: 'stucco', wall: '#565b5e', mu: '#7f8486', bl: 0.3, e: 0 });
  L.add('riverHouse', {
    x: 1831, z: -603, near: 300, high: 40, cut: [[1834.4, -601.4, 3]],
    shell: function (k) {
      var T = D.riverHouse; E.stack(k, T, function (a, b) { return a < 1 ? 'baseL' : 'rhW'; }, { par: 'rhS', to: 95.8 }); E.solid(k, T, 96); k.solid(1823.2, -602.9, 5.5, 6.5, 95, 106);
      // the lantern: eight-sided, stepped, a stone buttress at every corner, pale panels between them, a lead cap and a finial
      var c = { flat: true, turn: PI / 8 }, x = 1823.2, z = -602.9, i, a; k.lathe(x, z, [[7, 95.8], [7, 98.4], [6, 98.9], [5, 98.9], [5, 105.4], [4.4, 105.9], [4.1, 107.6], [3.3, 108.1], [3, 109.8]], 8, 'rhS', c); k.lathe(x, z, [[3, 109.8], [2.3, 111.4], [1.2, 112.5], [0.5, 112.9], [0.25, 113.2], [0.12, 115.4], [0, 115.6]], 8, 'rhM', c);
      for (i = 0; i < 8; i++) { a = PI / 8 + i * PI / 4; k.box(x + Math.sin(a) * 5.3, z + Math.cos(a) * 5.3, 1.3, 1.5, 98.4, 104.2, 'rhB', { yaw: a, plain: true, top: 'rhS' }); k.box(x + Math.sin(a) * 4.7, z + Math.cos(a) * 4.7, 0.9, 1, 104.2, 106.8, 'rhS', { yaw: a, plain: true }); }
    },
    detail: function (k) {
      // toward the river: stone belts, a bay of grey metal near each edge of both wings, pale piers through the top floors; the same piers round the head of the tower
      var V = RP.Villages; [[-592.7, -572.9], [-633.9, -611.8]].forEach(function (q) { var l = V.front(k, [1855.4, q[1]], [1855.4, q[0]]), i; [15.2, 46.2, 50.1, 57.2].forEach(function (y) { V.slab(k, 0, l, y - 0.35, y + 0.1, 0.16, 'rhS', { under: true }); }); [2, l - 2].forEach(function (x) { V.slab(k, x - 1.3, x + 1.3, 11, 46, 0.7, 'rhM', { under: true }); k.wall(x + 1.2, 0.72, x - 1.2, 0.72, 11.4, 45.8, 'rhG', { n: 1, fl: 10 }); V.slab(k, x - 1.45, x + 1.45, 46, 46.5, 0.8, 'rhS', { under: true }); }); for (i = 0; i < 6; i++) V.slab(k, l * (i + 1) / 7 - 0.18, l * (i + 1) / 7 + 0.18, 46.4, 56.9, 0.22, 'rhS'); k.at(); });
      [[[1855.4, -572.9], [1840.9, -572.9]], [[1828.5, -572.9], [1809.2, -572.9]]].forEach(function (q) { var l = V.front(k, q[1], q[0]); [15.2, 46.2, 50.1].forEach(function (y) { V.slab(k, 0, l, y - 0.35, y + 0.1, 0.16, 'rhS', { under: true }); }); k.at(); });
      [[[1834.1, -594.3], [1834.1, -612.8]], [[1815, -589.7], [1831.2, -589.7]], [[1815, -616.1], [1815, -589.7]], [[1831.2, -616.1], [1815, -616.1]]].forEach(function (q) { var l = V.front(k, q[0], q[1]), n = Math.round(l / 2.7), i; V.slab(k, 0, l, 86.2, 86.8, 0.2, 'rhS', { under: true }); for (i = 0; i <= n; i++) V.slab(k, Math.max(0, i * l / n - 0.25), Math.min(l, i * l / n + 0.25), 78.5, 95.4, 0.24, 'rhS', { under: true }); k.at(); });
      E.front(k, 's', 1832, -572.9); [-6, 6].forEach(function (x) { k.box(x, 5, 1.4, 1.4, 0, 5, 'limeP', { plain: true }); k.lathe(x, 5, [[0.5, 5], [0.7, 5.6], [0.3, 6.2], [0, 6.3]], 8, 'limeP'); k.solid(1832 + x, -567.9, 0.7, 0.7, 0, 5); }); for (var i = -11; i < 12; i++) k.tube([[i * 0.46, 0.15, 5], [i * 0.46, 3.4 + (1 - Math.abs(i) / 12) * 1.1, 5]], 0.03, 4, 'darkmetal'); k.box(0, 5, 10.6, 0.08, 0.9, 1, 'darkmetal'); k.box(0, 5, 10.6, 0.08, 3, 3.1, 'darkmetal'); E.doors(k, 0, 3.4, 3.4); }
  });

  // ------------------------------------------------------------------ the Barclay (1926), the Roosevelt (1924)
  L.add('barclayHotel', { x: 1005, z: -285, near: 170, local: true, cut: [[1003.3, -288.9, 3]], shell: function (k) { var T = D.barclayHotel; E.stack(k, T, function (a) { return a < 6 ? 'baseL' : 'brR'; }, { par: 'brLP' }); [975.4, 1019.2].forEach(function (x, i) { var P = E.R(x, -316.7, x + 19.9, -253.7); if (!i) k.cornice(P, 45, [[0, 0], [0.5, 0.5], [0.9, 0.8], [0.9, 1.5], [0, 1.8]], 'brLP'); }); k.cornice(L.wound(T[1][2]), 9.5, [[0, 0], [0.4, 0.2], [0.4, 0.8], [0, 1]], 'brLP'); E.solid(k, T); },
    detail: function (k) { E.front(k, 's', 1007.3, -253.7); E.canopy(k, 0, 7, 5, 4.2, 'brass', { posts: 'brass', t: 0.7 }); E.doors(k, 0, 6, 3.4, 'door', 0.1); [-6, 6].forEach(function (x) { E.flag(k, x, 8.4, 0.4, 5, x < 0 ? 'us' : ['clothB', 'clothY', 'clothB']); }); [['s', 1007.3, -253.7, 31], ['n', 1007.3, -316.7, 31], ['e', 1039.2, -285, 30], ['w', 975.4, -285, 30]].forEach(function (f, i) { E.front(k, f[0], f[1], f[2]); for (var x = -f[3] + 3.6; x < f[3]; x += 6) if (i || Math.abs(x) > 5) E.awning(k, x, 3, 3.6, 1.1, 'clothG'); }); } });
  L.add('madisonRoosevelt', { x: 783, z: -46, near: 170, local: true, cut: [[786.1, -46.3, 3]], shell: function (k) { var T = D.madisonRoosevelt; E.stack(k, T, function (a) { return a < 1 ? ['baseL', { b: 5.4 }] : 'brR'; }, { par: 'brLP' }); k.cornice(L.wound(T[0][2]), 17.4, [[0, 0], [0.4, 0.3], [0.7, 0.9], [0, 1.3]], 'brLP'); E.solid(k, T); },
    detail: function (k) { [['s', 783, -15.6, 32], ['w', 750.4, -46.5, 30], ['n', 783, -77.5, 32]].forEach(function (f, i) { E.front(k, f[0], f[1], f[2]); for (var x = -f[3] + 3; x < f[3]; x += 6.2) if (i === 1 || Math.abs(x) > 6) { E.pane(k, x - 2.3, x + 2.3, 0.4, 4.6, 0.06, 'shop'); E.awning(k, x, 4.6, 3.4, 1.1, 'clothR'); } if (i === 2) { E.canopy(k, 0, 7, 2.4, 4.4, 'brass', { t: 0.6 }); E.doors(k, 0, 7, 3.6, 'door', 0.1); } if (!i) { E.canopy(k, 0, 9, 4, 4.4, 'brass', { t: 0.8 }); E.doors(k, 0, 7, 3.6, 'door', 0.1); k.box(0, 0.5, 2.2, 0.7, 6.4, 8.8, 'brass', { plain: true }); E.disc(k, 0, 7.6, 0.9, 0.9, 'clockface'); E.hands(k, 0, 7.6, 0.93, 0.9); [-6, 6].forEach(function (x) { E.flag(k, x, 7.4, 0.4, 5.4, 'us'); }); } }); } });

  // ------------------------------------------------------------------ Vanderbilt Avenue between 42nd and 43rd: no cars, planters, trees, tables under parasols beside the terminal
  if (RP.Park) [161, 176, 191, 206].forEach(function (z, j) { [[823, z - 1.2], [823, z + 1.2], [840.5, z + 5.8], [840.5, z + 8.2]].forEach(function (p, q) { RP.Park.PLANT.push(['locust', p[0], p[1], 6 + (j * 5 + q * 3) % 4 * 0.6, 0.7]); }); });
  L.add('vanderbiltPlaza', {
    x: 832, z: 190, near: 200, local: true,
    shell: function (k) { [161, 176, 191, 206].forEach(function (z) { k.solid(823, z, 1.3, 2.6, 0, 0.8); k.solid(840.5, z + 7, 1.3, 2.6, 0, 0.8); }); },
    detail: function (k) {
      var M = RP.M.rng(42), i; k.box(831.8, 189, 21, 66, 0.02, 0.17, 'pave', { plain: true });
      [161, 176, 191, 206].forEach(function (z, j) { [[823, z], [840.5, z + 7]].forEach(function (p) { E.planter(k, p[0], p[1], 2.4, 5, 0.75, 'blackstone', j & 1 ? 'blooms' : 'hedge'); }); });
      for (i = 0; i < 9; i++) { var x = 828 + (i % 3) * 3.8, z = 168 + Math.floor(i / 3) * 16; k.lathe(x, z, [[0.42, 0.86], [0.42, 0.9], [0, 0.91]], 10, 'chrome'); k.tube([[x, 0.17, z], [x, 2.7, z]], 0.035, 5, 'chrome'); if (i % 3 !== 1) { k.lathe(x, z, [[1.5, 2.25], [0, 2.85]], 8, 'clothG', { flat: true }); k.lathe(x, z, [[0, 2.8], [1.5, 2.24]], 8, 'clothG', { flat: true }); } [0.4, 2.5, 4.6].forEach(function (a) { var u = x + Math.cos(a) * 0.95, v = z + Math.sin(a) * 0.95; k.box(u, v, 0.4, 0.4, 0.58, 0.62, 'clothR', { plain: true, under: true }); k.box(u + Math.cos(a) * 0.18, v + Math.sin(a) * 0.18, 0.06, 0.06, 0.17, 1.02, 'clothR', { plain: true }); }); }
    }
  });

  // ------------------------------------------------------------------ Bush Tower (1918), 130 West 42nd Street: thin as a book, false shafts of dark and light brick painted up its sides, a Gothic head
  // (west of this file's area; the lead asked for it here)
  S('bush', { kind: 1, bay: 2.5, fh: 3.75, w: 1.35, h: 2.3, sill: 0.8, n: 1, span: 1, dep: 0.45, px: 1, py: 2, tex: 'brickbuff', wall: '#c0ad8b', sp: '#8f7f66', mu: '#46423a', bl: 0.35, e: 0.6 }); S('bushP', { kind: 0 }, 'bush'); S('bushD', { kind: 0, wall: '#7d6a52' }, 'bush'); S('bushL', { kind: 0, wall: '#d9cdb4' }, 'bush'); S('bushA', { kind: 5, bay: 3, fh: 6.4, w: 1.7, h: 5, sill: 0.4, tex: 'stone', wall: '#cabfa8' }, 'bush');
  L.add('bushTower', {
    x: 158.2, z: 267, near: 190, high: 60, cut: [[153.4, 281.3, 3]],
    shell: function (k) {
      var x0 = 150.7, x1 = 165.7, z0 = 253.3, z1 = 280.7, A = E.R(x0, z0, x1, z1), O = function (a, b, c, d, e) { return [a + e, b, c - e, b, c, b + e, c, d - e, c - e, d, a + e, d, a, d - e, a, b + e]; };
      k.prism(A, 0, 89, 'bush', { t: 1, each: function (n, xa, za, xb, zb) { return za === zb ? { b: za === z0 ? 8 : 2 } : { s: 'bushP' }; } }); k.cap(A, 89, 'gravel');
      // the sides: shadows and lights of shafts that are not there, only brick
      [[x1, 1], [x0, -1]].forEach(function (f) { for (var i = 0; i < 5; i++) { var z = z0 + 3.2 + i * 5.2; k.box(f[0], z, 0.12, 0.8, 42, 86, 'bushL', { plain: true }); k.box(f[0], z + 0.95, 0.12, 1.1, 42, 86, 'bushD', { plain: true }); } });
      for (var i = 0; i < 4; i++) k.box(x0 + 0.7 + i * 4.53, z0, 1, 0.7, 8, 90.6, 'bushL', { plain: true });
      k.flood = ['#ffe2b0', 0.7, 0.6, 86, 134]; var B = O(x0, z0, x1, z1, 4.3), C = O(153.2, 256.1, 162.9, 277.8, 2.7); k.prism(B, 89, 113.8, 'bush', { t: 1.5 }); k.cap(L.wound(B), 113.8, 'gravel'); k.cornice(L.wound(B), 112.6, [[0, 0], [0.4, 0.4], [0.4, 1.3], [-0.3, 1.9]], 'bushL'); k.prism(C, 113.8, 121, 'bushA', { fl: 1 });
      k.at(158.05, 266.95, PI / 2); k.gable(-10.8, 10.8, -4.85, 4.85, 121, 131.5, 'slate', 'bushL', 0.3); k.at(); for (i = 0; i < 8; i++) k.lathe(B[i * 2], B[i * 2 + 1], [[0.6, 111], [0.6, 116], [0, 119.4]], 4, 'bushL', { flat: true, turn: PI / 4 }); k.flood = null;
      // the lower part behind it, toward 41st Street
      var F = E.R(135.5, 295.3, 165.7, 312); k.prism(F, 0, 40.1, 'brB', { b: 5 }); k.cap(F, 40.1, 'gravel'); var G = E.R(153.5, 280.7, 162.4, 295.3); k.prism(G, 0, 40.1, 'brB', { sides: [1, 3] }); k.cap(G, 40.1, 'gravel'); var H = E.R(138.3, 283.3, 148, 295.3); k.prism(H, 0, 38, 'brB', { sides: [0, 1, 3] }); k.cap(H, 38, 'gravel');
      k.solid(158.2, 267, 7.5, 13.7, 0, 113.8); k.solid(150.6, 303.6, 15.1, 8.4, 0, 40); k.solid(158, 288, 4.45, 7.3, 0, 40); k.solid(143.1, 289.3, 4.85, 6, 0, 38);
    },
    detail: function (k) { E.front(k, 'n', 158.2, 253.3); k.face(-7.5, 0, 7.5, 0, 0, [0, 0, 15, 0, 15, 8.2, 0, 8.2], [k.arch(7.5, 0, 4.6, 4.4, 12, 1.1), k.arch(2.5, 0.6, 2.4, 4.6, 8, 1.1), k.arch(12.5, 0.6, 2.4, 4.6, 8, 1.1)], 'bushL', { off: 0.4, deep: 0.35, fill: 'walGr', noFoot: true }); k.at(158.2, 253.3, PI, 0); E.doors(k, 0, 3, 3.2, 'bzDoor', 0.12); k.cornice([150.7, 253, 165.7, 253], 8.1, [[0, 0], [0.5, 0.3], [0.5, 0.7], [0, 1]], 'bushL', { open: true }); }
  });
})();
