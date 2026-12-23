/*
 * The rest of midtown west (see midwest.js): Fifth Avenue in the Fifties, the museum, the convention centre and the pyramid by the river,
 * the power house, and the smaller ones people know: the clubs of 44th Street, City Center, Alwyn Court, the white one on Columbus Circle.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, M = L.mw, bar = M.bar, entry = M.entry, rect = M.rect, ground = M.ground, stack = M.stack, letters = M.letters;
  var CORN = [[0, 0], [0.3, 0.2], [0.5, 0.8], [1.2, 1.2], [1.2, 1.7], [0, 2]], BAND = [[0, 0], [0.35, 0.2], [0.35, 0.7], [0, 0.9]];
  function row(k, x, z, yaw, us, y0, y1, w, s, d) { k.at(x, z, yaw); us.forEach(function (u) { k.quad([u - w / 2, y0, d || 0.12], [u + w / 2, y0, d || 0.12], [u + w / 2, y1, d || 0.12], [u - w / 2, y1, d || 0.12], s); }); k.at(); }
  function many(n, w) { var A = [], i; for (i = 0; i < n; i++) A.push((i - (n - 1) / 2) * w); return A; }

  // ------------------------------------------------------------------ St Thomas, Fifth and 53rd (1913): French Gothic, one tower on the corner and none on the other side
  S('thom', { kind: 0, tex: 'stone', wall: '#c8bfab', jw: 0.9, jh: 0.42, rough: 0.85, grit: 0.9 }); S('thomG', { kind: 5, bay: 5.4, fh: 11, w: 2.7, h: 8.6, sill: 1.6, n: 2, mw: 0.35, dep: 0.5, px: 3, py: 9, fr: 0.08, wall: '#c8bfab', mu: '#8f8672', gl: '#6a6f8c', bl: 0, lit: 1.5, e: 0.8, f0: 0.05 }, 'thom');
  function pinnacle(k, x, z, y, h, r) { k.box(x, z, r * 2, r * 2, y - h * 0.35, y + h * 0.3, 'thom', { plain: true }); k.lathe(x, z, [[r * 1.3, y + h * 0.3], [r * 0.25, y + h * 0.92], [r * 0.45, y + h * 0.95], [0, y + h]], 4, 'thom', { flat: true, turn: PI / 4 }); }
  L.add('stThomas', {
    x: 527, z: -668, near: 170, local: true, cut: [[523.8, -666.3, 2]],
    shell: function (k) {
      k.flood = ['#ffe3b5', 0.8, 0.4, 0, 46]; k.prism(rect(496.4, -682.8, 553.2, -653), 0, 15.4, 'thomG', { t: 1.4, fl: 1 }); k.cap(rect(496.4, -682.8, 553.2, -653), 15.4, 'slate'); k.prism(rect(496.4, -680, 553.2, -662.2), 15.4, 28, 'thomG', { t: 1.2, fl: 1 }); k.cornice(rect(496.4, -680, 553.2, -662.2), 27.4, [[0, 0], [0.4, 0.3], [0.4, 0.8], [0, 1], [0, 2.2], [-0.3, 2.2]], 'thom'); k.gable(496.4, 553.2, -680, -662.2, 28.2, 34.6, 'slate', 'thom', 0); k.prism(rect(488.4, -671, 496.4, -652.2), 0, 16, 'thomG', { fl: 1, top: 'slate' });
      for (var i = 0; i < 9; i++) { var x = 499 + i * 6.3; pinnacle(k, x, -662, 29, 5, 0.45); pinnacle(k, x, -652.8, 16, 4, 0.5); k.poly([[x, 14.5, -653.4], [x, 23.5, -662], [x, 21, -662]], 'thom', { n: [1, 0, 0] }); k.poly([[x, 14.5, -653.4], [x, 23.5, -662], [x, 21, -662]], 'thom', { n: [-1, 0, 0] }); }
      // the west... the avenue front: a great gable with the rose, its tower to the left of it as you look, 46 m
      k.prism(rect(553.2, -682.8, 562.8, -665), 0, 30, 'thom', { top: 'slate' }); k.prism(rect(553.2, -665, 563.4, -654.4), 0, 45.2, 'thom', { plain: true }); k.cap(rect(553.2, -665, 563.4, -654.4), 44, 'slate'); k.cornice(rect(553.2, -665, 563.4, -654.4), 44, BAND, 'thom'); k.cornice(rect(553.2, -665, 563.4, -654.4), 45, [[0, 0], [0, 1.2], [-0.4, 1.2], [-0.4, 0]], 'thom');
      [[553.4, -664.8], [563.2, -664.8], [553.4, -654.6], [563.2, -654.6]].forEach(function (p) { k.box(p[0], p[1], 1.9, 1.9, 0, 44, 'thom', { plain: true }); pinnacle(k, p[0], p[1], 46, 6.6, 0.75); }); [[562.8, -682.6], [562.8, -665.6]].forEach(function (p) { k.box(p[0], p[1], 1.5, 1.5, 0, 31, 'thom', { plain: true }); pinnacle(k, p[0], p[1], 32, 5.4, 0.6); });
      [[558.3, -654.4, 0], [563.4, -659.7, PI / 2], [558.3, -665, PI], [553.2, -659.7, -PI / 2]].forEach(function (f) { k.at(f[0], f[1], f[2]); k.face(-3.6, 0, 3.6, 0, 27, [0, 0, 7.2, 0, 7.2, 15.6, 0, 15.6], [k.arch(2, 1, 2.2, 10.6, 6, 2), k.arch(5.2, 1, 2.2, 10.6, 6, 2)], 'thom', { off: 0.5, deep: -0.1, fill: 'mwLouvre', rim: false }); }); k.at(); k.flood = null; k.solid(526, -667.5, 38, 15.3, 0, 30);
    },
    detail: function (k) {
      k.flood = ['#ffe3b5', 0.8, 0.4, 0, 46]; k.at(562.8, -673.9, PI / 2); k.face(-7.6, 0, 7.6, 0, 0, [0, 0, 15.2, 0, 15.2, 29.6, 0, 29.6], [k.arch(7.6, 0.7, 6.8, 5.6, 14, 4.8), k.arch(7.6, 13.6, 8.4, 4.2, 18, 4.2)], 'thom', { off: 0.8, deep: -0.2, fill: 'sash' });
      for (var i = 0; i < 3; i++) { var P = k.arch(3.4 - i * 0.55, 0, 6.8 - i * 1.1, 5.6, 12, 4.8 - i * 0.5).slice(4), T = []; for (var j = 0; j < P.length; j += 2) T.push([P[j] - 3.4 + i * 0.55 + (i * 0.0), 0.7 + P[j + 1], 0.9 - i * 0.2]); k.tube(T, 0.16, 5, 'thom'); }
      [-1.6, 1.6].forEach(function (x) { k.quad([x - 1.25, 0.7, 0.3], [x + 1.25, 0.7, 0.3], [x + 1.25, 4.4, 0.3], [x - 1.25, 4.4, 0.3], 'door'); }); k.box(0, 0.4, 0.5, 0.5, 0.7, 5, 'thom', { plain: true }); k.figure(0, 5, 0.6, 1.9, 'thom');
      // the rose
      for (i = 0; i < 12; i++) { var a = i * PI / 6; k.tube([[Math.sin(a) * 0.9, 17.8 + Math.cos(a) * 0.9, 0.45], [Math.sin(a) * 3.9, 17.8 + Math.cos(a) * 3.9, 0.45]], 0.11, 4, 'thom'); k.tube([0, 1, 2, 3, 4, 5, 6].map(function (q) { var b = q * PI / 3; return [Math.sin(a + 0.26) * 3.1 + Math.sin(b) * 0.7, 17.8 + Math.cos(a + 0.26) * 3.1 + Math.cos(b) * 0.7, 0.45]; }), 0.07, 3, 'thom'); } k.tube(many(17, 1).map(function (q) { return [Math.sin(q * PI / 8) * 0.95, 17.8 + Math.cos(q * PI / 8) * 0.95, 0.45]; }), 0.1, 4, 'thom'); k.tube(many(25, 1).map(function (q) { return [Math.sin(q * PI / 12) * 4, 17.8 + Math.cos(q * PI / 12) * 4, 0.6]; }), 0.2, 5, 'thom');
      for (i = 0; i < 7; i++) k.figure(-5.4 + i * 1.8, 24.3, 0.7, 2.6, 'thom'); k.box(0, 0.7, 15, 0.9, 23.8, 24.3, 'thom', { under: true }); k.steps(0, 0.9, 8, 0.7, 4, 'granite');
    }
  });

  // ------------------------------------------------------------------ Crown Building, 57th and Fifth (1921): limestone with gold on every edge, an eight-sided top
  S('crwn', { bay: 2.7, fh: 3.7, w: 1.35, h: 2.1, sill: 0.8, n: 1, dep: 0.25, px: 2, py: 2, tex: 'stone', wall: '#d9d0bd', mu: '#4a463b', bl: 0.4, e: 1.1, grit: 0.5 }); S('crwnP', { kind: 0 }, 'crwn');
  S('crwB', { tex: 'brickbuff', wall: '#a39680', jh: 0, w: 1.25 }, 'crwn'); S('crwBP', { kind: 0 }, 'crwB');
  L.add('crown730', {   // (LP-2678: nine floors of limestone, a tower of buff brick with rounded corners, the gold from the 22nd floor up and on the panels between the windows)
    x: 540, z: -932, near: 190, high: 60, cut: [[531.6, -922.5, 3]],
    shell: function (k) {
      var GB = [[0, -0.6], [0.25, -0.6], [0.4, 0], [0.4, 0.9], [-0.3, 0.9], [-0.3, 0]], A = [498.9, -890.5, 529.6, -890.4, 529.7, -920.9, 567.6, -920.8, 567.7, -951.1, 518.4, -951.2, 518.3, -921, 499, -921]; stack(k, [[A, 0, 28.2]], 'crwn', 'crwnP', { b: 9, prof: GB }); stack(k, [[[518.3, -921, 520.7, -914.5, 529.7, -914.5, 529.8, -920.9, 567.6, -920.8, 567.7, -951.1, 518.4, -951.2], 28.2, 40.2]], 'crwn', 'crwnP', { prof: CORN });
      stack(k, [[rect(518.3, -944.4, 558.8, -920.9), 40.2, 56.1], [[525.4, -942.5, 527.2, -944.3, 552.6, -944.3, 554.4, -942.5, 554.4, -922.7, 552.6, -920.9, 527.2, -920.9, 525.4, -922.7], 56.1, 88.5]], 'crwB', 'crwBP', { prof: GB }); k.cornice(rect(525.4, -944.3, 554.4, -920.9), 86.6, [[0, 0], [0.5, 0.4], [0.5, 0.9], [0, 1]], 'gilt');
      var o = [530.1, -924.2, 533, -920.9, 546.4, -920.9, 549.5, -924.1, 549.5, -935.3, 545.1, -939.4, 534.2, -939.5, 530.1, -935.3]; k.flood = ['#ffcf83', 1.4, 1.1, 86, 126]; k.prism(o, 88.5, 101.7, 'crwB', { t: 1.6, b: 1 }); k.cornice(o, 100, CORN, 'gilt'); for (var i = 0; i < 16; i += 2) k.box(o[i], o[i + 1], 1.1, 1.1, 88.5, 104, i % 4 ? 'crwBP' : 'gilt', { plain: true });
      k.lathe(539.8, -930, [[9.6, 101.7], [8.4, 104], [7.2, 110], [4.6, 116], [4.2, 116.6]], 8, 'copper', { flat: true, turn: PI / 8 }); for (i = 0; i < 8; i++) { var a = i * PI / 4; k.tube([[539.8 + Math.sin(a) * 9.7, 101.8, -930 + Math.cos(a) * 9.7], [539.8 + Math.sin(a) * 7.3, 110.1, -930 + Math.cos(a) * 7.3], [539.8 + Math.sin(a) * 4.4, 116.6, -930 + Math.cos(a) * 4.4]], 0.2, 4, 'gilt'); }
      for (i = 0; i < 4; i++) { k.at(539.8, -930, i * PI / 2); k.box(0, 8.6, 4, 2.4, 101.7, 105.4, 'crwBP', { plain: true }); k.quad([-1.2, 102.4, 9.86], [1.2, 102.4, 9.86], [1.2, 104.9, 9.86], [-1.2, 104.9, 9.86], 'winBig'); k.poly([[-2.4, 105.4, 9.9], [2.4, 105.4, 9.9], [0, 107.8, 9.9]], 'gilt', { n: [0, 0, 1] }); k.poly([[-2.4, 105.4, 9.9], [0, 107.8, 9.9], [0, 107.8, 6.6], [-2.4, 105.4, 7.8]], 'copper', { n: [-0.7, 0.7, 0] }); k.poly([[2.4, 105.4, 9.9], [0, 107.8, 9.9], [0, 107.8, 6.6], [2.4, 105.4, 7.8]], 'copper', { n: [0.7, 0.7, 0] }); } k.at();
      k.lathe(539.8, -930, [[4.6, 116.6], [4.6, 117.4], [3.2, 117.6], [3.1, 121], [3.7, 121.6], [2, 123.6], [0.4, 124.6], [0, 127.5]], 8, 'gilt', { flat: true }); k.box(529.4, -923.6, 2.2, 2.2, 88.5, 112, 'crwBP', { plain: true }); k.cornice(rect(528.3, -924.7, 530.5, -922.5), 110, [[0, 0], [0.4, 0.5], [0.4, 1.6], [0, 2]], 'gilt');   // its chimney, south-west
      k.flood = null; ground(k, [518.4, -951.2, 567.7, -920.9], 50); k.solid(514, -905, 15, 15, 0, 28);
    },
    detail: function (k) { k.cornice(L.wound(rect(518.4, -951.2, 567.7, -920.9)), 8, [[0, 0], [0.4, 0.2], [0.5, 0.7], [0, 1]], 'crwnP'); [[567.7, -936, PI / 2, 5, 5.6], [543, -951.2, PI, 8, 5.8]].forEach(function (f) { var w = f[3] * f[4] / 2; k.at(f[0], f[1], f[2]); k.box(0, 0.08, w * 2, 0.16, 6, 7.2, 'gilt', { plain: true, under: true }); k.box(0, 0.1, w * 2, 0.2, 0, 0.7, 'crwnP', { plain: true }); many(f[3], f[4]).forEach(function (u, i) { if (i % 3 !== 1) return; k.quad([u - 0.6, 0.02, 0.2], [u + 0.6, 0.02, 0.2], [u + 0.6, 2.75, 0.2], [u - 0.6, 2.75, 0.2], 'glassDoor'); k.box(u, 0.12, 1.5, 0.24, 2.75, 2.9, 'gilt', { plain: true, under: true }); }); }); k.at(); k.at(567.7, -936, PI / 2); many(6, 5.6).forEach(function (u) { k.box(u, 0.25, 0.9, 0.5, 0, 8, 'crwnP', { plain: true }); }); k.at(543, -951.2, PI); many(9, 5.8).forEach(function (u) { k.box(u, 0.25, 0.9, 0.5, 0, 8, 'crwnP', { plain: true }); });
      [[567.7, -936, PI / 2, 10], [543, -951.2, PI, 17]].forEach(function (f) { k.at(f[0], f[1], f[2]); for (var i = 2; i < f[3] - 2; i++) for (var j = 0; j < 4; j++) k.box((i + 0.5 - f[3] / 2) * 2.8, 0.06, 1.2, 0.1, 13.2 + j * 3.7, 14.3 + j * 3.7, 'gilt', { plain: true, under: true }); }); k.lathe(567.5, -951, [[0.7, 9], [0.45, 9.8], [0.4, 27], [0.7, 28]], 8, 'crwnP'); k.at(); }
  });
  // the store on Fifth from 57th to 58th (1928): grey-white marble, slate mansards, two higher pavilions at its ends (LP-0735)
  S('berg', { kind: 1, bay: 5.5, fh: 3.95, w: 3.5, h: 1.9, sill: 0.9, n: 3, mw: 0.35, dep: 0.35, px: 2, py: 3, tex: 'stucco', wall: '#b3b0a5', jw: 1.6, jh: 0.7, mu: '#4a4d4a', bl: 0.3, e: 1.4, grit: 0.4 }); S('bergP', { kind: 0, jw: 0, jh: 0 }, 'berg');
  L.add('bergdorf', {
    x: 548, z: -1012, near: 170, high: 30, local: true, cut: [[545.7, -1009.1, 3], [541.5, -1036.3, 3]],
    shell: function (k) {
      var A = rect(526.7, -1043.2, 568, -982.1), man = [[0.25, 0], [-0.4, 0.5], [-2, 4.2], [-2.2, 4.4]]; k.prism(A, 0, 26, 'berg', { b: 6.4, t: 0.4 }); k.cornice(A, 6, BAND, 'bergP'); k.cornice(A, 25, CORN, 'bergP'); k.cornice(A, 26.9, man, 'slate'); k.cap(L.grow(A, -2.2), 31.3, 'gravel');
      [rect(527, -1043.2, 568, -1030.4), rect(530, -994.1, 568, -982.1)].forEach(function (P, i) { k.prism(P, 26, 34, 'berg', { t: 0.6, fl: 2 }); k.cornice(P, 33.2, CORN, 'bergP'); k.cornice(P, 35, [[0.3, 0], [-0.4, 0.5], [-2.6, 4.6], [-2.9, 4.8]], 'slate'); k.cap(L.grow(P, -2.9), 39.8, 'slate'); var z = i ? -988.1 : -1036.8; k.at(568, z, PI / 2); k.face(-3, -0.4, 3, -0.4, 34.4, [0, 0, 6, 0, 6, 2.4, 5.2, 3.9, 3, 4.6, 0.8, 3.9, 0, 2.4], [[0.7, 0.5, 5.3, 0.5, 5.3, 2.6, 0.7, 2.6]], 'bergP', { deep: 0.3, fill: 'winBig' }); k.box(0, -1.9, 5.8, 2.8, 34.4, 37.4, 'bergP', { plain: true }); k.at(); });
      var U = rect(527, -1030.4, 560.4, -994.1); k.prism(U, 26, 38, 'berg', { b: 6.4, t: 0.6 }); k.cap(U, 38, 'gravel'); k.cornice(U, 37.2, BAND, 'bergP');   // two more floors set back behind the mansard (38 m by the scan)
      ground(k, A, 34);
    },
    detail: function (k) { // arched shop windows along Fifth, the round-headed dormers between the pavilions
      k.at(568, -1012.65, PI / 2); k.face(-30.55, 0, 30.55, 0, 0, [0, 0, 61.1, 0, 61.1, 6.2, 0, 6.2], many(11, 5.4).map(function (u) { var m = Math.abs(u) < 1 || Math.abs(u) > 26; return k.arch(30.55 + u, m ? 0.05 : 0.5, m ? 3.8 : 3.3, 2.6, 10, m ? 1.9 : 1.6); }), 'bergP', { off: 0.35, deep: -0.1, noFoot: true, fill: 'winBig' }); [-27, 0, 27].forEach(function (u) { k.quad([u - 1.2, 0.05, 0.2], [u + 1.2, 0.05, 0.2], [u + 1.2, 2.7, 0.2], [u - 1.2, 2.7, 0.2], 'door'); }); [-1, 1].forEach(function (d) { k.flagpole(d * 8.1, 9, 0.2, 5, 1); });
      [-14, -7, 0, 7, 14].forEach(function (u) { k.face(u - 1.5, -0.35, u + 1.5, -0.35, 26.9, [0, 0, 3, 0, 3, 1.8, 2.4, 2.8, 1.5, 3.2, 0.6, 2.8, 0, 1.8], [[0.5, 0.4, 2.5, 0.4, 2.5, 1.9, 0.5, 1.9]], 'bergP', { deep: 0.2, fill: 'winBig' }); k.box(u, -1.4, 2.9, 1.8, 26.9, 29.2, 'bergP', { plain: true }); });
      [[-982.1, 0], [-1043.2, PI]].forEach(function (f) { k.at(547.3, f[0], f[1]); k.face(-20.6, 0, 20.6, 0, 0, [0, 0, 41.2, 0, 41.2, 6.2, 0, 6.2], many(7, 5.6).map(function (u) { return k.arch(20.6 + u, u ? 0.5 : 0.05, 3.4, 2.6, 10, 1.6); }), 'bergP', { off: 0.35, deep: -0.1, noFoot: true, fill: 'winBig' }); k.quad([-1.2, 0.05, 0.2], [1.2, 0.05, 0.2], [1.2, 2.7, 0.2], [-1.2, 2.7, 0.2], 'door'); }); k.at(); }
  });

  // ------------------------------------------------------------------ Museum of Modern Art, 53rd Street: white 1939 front with its row of round holes in the roof slab, black glass beside it, the tower over it
  S('mblk', { bay: 1.5, fh: 4.4, w: 1.46, h: 4.2, sill: 0.1, wall: '#15181b', sp: '#15181b', mu: '#1d2124', gl: '#74838e', f0: 0.3, bl: 0.05, lit: 1 }, 'mwGlass'); S('mwht', { kind: 0, tex: 'stucco', wall: '#e2e2de', rough: 0.5, grit: 0.3, jw: 1.5, jh: 1 }); S('mwin', { bay: 1.55, fh: 3.9, w: 1.5, h: 2.7, sill: 0.6, wall: '#d9dcdb', sp: '#c9cecf', mu: '#8f979b', gl: '#dbe6ea', bl: 0.7, lit: 1, f0: 0.12 }, 'mwGlass');
  S('mtow', { bay: 1.52, fh: 3.7, w: 1.42, h: 2.4, sill: 0.7, wall: '#7a8289', sp: '#5c5049', mu: '#9aa3a8', gl: '#bfcfd8', bl: 0.25, lit: 0.7 }, 'mwGlass');
  L.add('moma', {
    x: 388, z: -680, near: 170, high: 60, cut: [[389.2, -674.6, 2]],
    shell: function (k) {
      k.prism(rect(348.7, -694.9, 372, -652.2), 0, 32, 'mblk', { top: 'gravel' }); k.prism(rect(372, -658, 404.4, -652.2), 0, 25.6, 'mwht', { each: function (i, x0, z0, x1, z1) { return z0 > -653 && z1 > -653 ? { s: 'mwin', b: 4.6, t: 4.2, e: 2.6, plain: false } : null; } }); k.cap(rect(372, -658, 404.4, -652.2), 25.6, 'gravel'); k.prism(rect(372, -709, 404.4, -658), 0, 33.4, 'mblk', { top: 'gravel' }); k.prism(rect(404.4, -708.7, 412, -652.4), 0, 34, 'mblk', { top: 'gravel' });
      k.prism(rect(356.4, -695, 388.4, -670.5), 32, 75.6, 'mwin', { top: 'gravel' }); k.prism(rect(404.4, -679.7, 412, -652.4), 34, 161.2, 'mtow', { top: 'gravel' }); k.prism(rect(356.3, -709, 372, -695), 0, 33.4, 'mblk', { top: 'gravel' }); k.prism(rect(356.3, -713.6, 434, -709), 0, 24.1, 'mblk', { top: 'gravel' }); k.prism(rect(412, -709, 434, -688), 0, 24.4, 'mblk', { top: 'gravel' });
      // the thin roof slab of the old front, holed
      k.box(388.2, -654, 32.4, 6.6, 28.6, 29, 'mwht', { under: true, plain: true }); for (var i = 0; i < 5; i++) k.box(375 + i * 6.6, -656.4, 0.4, 0.4, 25.6, 28.6, 'mwht', { plain: true }); ground(k, [348.7, -712, 412, -652.4], 30);
      // the garden's wall on 54th Street
      k.box(455, -713, 42, 0.6, 0, 4.4, 'mwDark', { plain: true }); k.solid(455, -713, 21, 0.4, 0, 4.4);
    },
    detail: function (k) {
      k.at(388.2, -652.2, 0); for (var i = 0; i < 8; i++) { var p = [], j; for (j = 0; j < 14; j++) p.push([-13.6 + i * 3.9 + Math.sin(j * PI / 7) * 1.1, 28.58, -0.2 + Math.cos(j * PI / 7) * 1.1]); k.poly(p, 'glow', { n: [0, -1, 0] }); }
      k.quad([-13, 0.05, 0.1], [13, 0.05, 0.1], [13, 4.4, 0.1], [-13, 4.4, 0.1], 'mwLobby'); p = []; for (i = 0; i <= 14; i++) { var a = i / 14; p.push([-9 + a * 15, 1.4 + 1.9 * Math.sin(a * PI) + 1.1 * Math.sin(a * 2 * PI)]); } var top = [], bot = []; p.forEach(function (q) { top.push([q[0], 4.75, q[1]]); bot.push([q[0], 4.4, q[1]]); }); [[6, 0], [-9, 0]].forEach(function (q) { top.push([q[0], 4.75, 0]); bot.push([q[0], 4.4, 0]); }); k.poly(top, 'mwht', { n: [0, 1, 0] }); k.poly(bot, 'mwht', { n: [0, -1, 0] }); for (i = 0; i < 14; i++) k.quad(bot[i], bot[i + 1], top[i + 1], top[i], 'mwht', { plain: true }); [-6, 3].forEach(function (x) { k.tube([[x, 0.1, 2.2], [x, 4.4, 2.2]], 0.08, 6, 'mwSteel'); });
      // the banner that hangs down the street side: the museum's name, in our own plain letters
      k.at(371.4, -650.6, PI / 2, 0); k.box(0, 0, 2.6, 0.12, 8, 24, 'mwht', { plain: true, under: true }); ['M', 'O', 'D', 'E', 'R', 'N'].forEach(function (c, i) { [0, PI].forEach(function (y) { k.at(371.4, -650.6, PI / 2 + y, 21.2 - i * 2.4); var u = 0.3, off = 0; letters(k, c, 0, 1.7, 'sash', 1.1); }); }); k.at();
    }
  });

  // ------------------------------------------------------------------ Javits Center, Eleventh Avenue (1986): dark glass boxes on a frame of steel pipes, corners cut, the hall in the middle the highest
  S('jav', { bay: 3.05, fh: 3.05, w: 2.97, h: 2.97, sill: 0.04, n: 1, dep: 0.02, mw: 0.05, px: 1, py: 1, fr: 0.03, span: 0, wall: '#4f5b62', sp: '#4f5b62', mu: '#56636b', gl: '#8fa3ae', f0: 0.34, bl: 0, lit: 0.9 }, 'mwGlass'); S('javR', { kind: 0, tex: 'stucco', wall: '#5e7352', rough: 0.95, grit: 0.9 });
  L.add('javits', {
    x: -1240, z: 700, near: 260, high: 40, cut: [[-1259.9, 760, 3], [-1241.7, 510.8, 3], [-1324.5, 549.4, 3]],
    shell: function (k) {
      function cut(x0, z0, x1, z1, c) { return [x0 + c, z0, x1 - c, z0, x1, z0 + c, x1, z1 - c, x1 - c, z1, x0 + c, z1, x0, z1 - c, x0, z0 + c]; }
      // three storeys all over, then steps: each hall a pile of shrinking boxes
      [[cut(-1345, 547, -1148.8, 852.3, 6), 0, 18.3, 1], [cut(-1204, 712, -1121.4, 797, 9), 0, 30.5], [cut(-1192, 724, -1133, 785, 9), 30.5, 42.7], [cut(-1181, 736, -1146, 772, 7), 42.7, 55.7], [cut(-1335, 742, -1200, 766, 5), 18.3, 27.4], [cut(-1178, 560, -1148.8, 600, 6), 18.3, 27.4], [cut(-1178, 640, -1148.8, 690, 6), 18.3, 27.4], [cut(-1178, 812, -1148.8, 846, 6), 18.3, 27.4], [cut(-1311, 461.2, -1166, 547, 6), 0, 30.5, 1], [cut(-1166, 522, -1118, 549, 5), 0, 24.4], [cut(-1300, 475, -1190, 535, 6), 30.5, 45.7]].forEach(function (b) { k.prism(b[0], b[1], b[2], 'jav', { e: 0 }); k.cap(b[0], b[2], b[3] ? 'javR' : 'mwDark'); k.cornice(b[0], b[2] - 0.2, [[0, 0], [0.15, 0], [0.15, 0.6], [-0.3, 0.6]], 'mwSteel'); });
      ground(k, [-1345, 547, -1148.8, 852], 18); k.solid(-1135, 754.5, 14, 42, 0, 30); k.solid(-1238, 504, 72, 42, 0, 30); k.solid(-1142, 535, 24, 13, 0, 24);
    },
    detail: function (k) {   // the pipes behind the glass, seen as a net of crosses over the main hall's front; its doors
      k.at(-1121.4, 754.5, PI / 2); for (var i = -5; i < 5; i++) for (var j = 0; j < 5; j++) { var u = i * 6.1, v = 0.2 + j * 6.1; k.tube([[u, v, 0.12], [u + 6.1, v + 6, 0.12]], 0.06, 3, 'mwSteel'); k.tube([[u + 6.1, v, 0.12], [u, v + 6, 0.12]], 0.06, 3, 'mwSteel'); } for (i = -3; i < 4; i++) k.quad([i * 6.1 - 2.4, 0.05, 0.15], [i * 6.1 + 2.4, 0.05, 0.15], [i * 6.1 + 2.4, 3, 0.15], [i * 6.1 - 2.4, 3, 0.15], 'door'); k.box(0, 2.6, 48, 5.2, 4, 4.6, 'mwSteel', { under: true }); k.at();
    }
  });

  // ------------------------------------------------------------------ the pyramid at 57th and the river (2016): a block round a garden, one corner pulled up to 142 m
  S('via', { bay: 5.2, fh: 5.4, w: 3.4, h: 2.3, sill: 1.4, n: 1, dep: 0.6, px: 1, py: 1, tex: 'stucco', wall: '#cfd3d4', sp: '#aab1b4', mu: '#7a8387', gl: '#9fb2bd', f0: 0.12, bl: 0.2, e: 0, metal: 0.5, rough: 0.35, grit: 0.25 }); S('viaW', { bay: 3.2, fh: 3.2, w: 2.5, h: 2.3, sill: 0.4, dep: 0.3, wall: '#a9b1b5', mu: '#50585c', metal: 0.4 }, 'via'); S('viaP', { kind: 0 }, 'via');
  L.add('via57', {
    x: -1281, z: -1013, near: 200, high: 50, cut: [[-1281.4, -1012.8, 3]],
    shell: function (k) {
      var X0 = -1356.6, X1 = -1206.1, Z0 = -1042, Z1 = -983.8, h = function (x, z) { var u = (x - X0) / (X1 - X0), v = (Z1 - z) / (Z1 - Z0); return 11 + 131 * u * v * (0.62 + 0.38 * u); }, xs = [X0, -1338, -1322, -1306, -1290, -1274, -1258, -1242, -1229, -1217, X1], zs = [Z0, -1034, -1026, -1000.5, -992, Z1], i, j;
      for (i = 0; i < 10; i++) for (j = 0; j < 5; j++) { if (j === 2 && i > 0 && i < 8) continue; var a = [xs[i], 0, zs[j]], b = [xs[i + 1], 0, zs[j]], c = [xs[i + 1], 0, zs[j + 1]], d = [xs[i], 0, zs[j + 1]]; [a, b, c, d].forEach(function (p) { p[1] = h(p[0], p[2]); }); k.seed = 9; k.poly([d, c, b], 'via', { win: true }); k.poly([d, b, a], 'via', { win: true }); }
      var side = function (P, s) { for (var q = 0; q + 1 < P.length; q++) { var A = P[q], B = P[q + 1]; k.poly([[A[0], 6, A[1]], [B[0], 6, B[1]], [B[0], h(B[0], B[1]), B[1]], [A[0], h(A[0], A[1]), A[1]]], s, { win: true }); k.quad([A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], 6, B[1]], [A[0], 6, A[1]], 'mwLobby'); } }, xr = xs.slice().reverse();
      side(xr.map(function (x) { return [x, Z0]; }), 'viaW'); side(xs.map(function (x) { return [x, Z1]; }), 'viaW'); side([[X0, Z0], [X0, -1026], [X0, -1000.5], [X0, Z1]], 'viaW'); side([[X1, Z1], [X1, -1000.5], [X1, -1026], [X1, Z0]], 'viaW');
      // the garden inside: walls that look into it, trees
      var g0 = xs[1], g1 = xs[8], x2 = xs.slice(1, 9); side(x2.map(function (x) { return [x, -1026]; }), 'viaW'); side(x2.slice().reverse().map(function (x) { return [x, -1000.5]; }), 'viaW'); side([[g0, -1000.5], [g0, -1026]], 'viaW'); side([[g1, -1026], [g1, -1000.5]], 'viaW'); k.cap(rect(g0, -1026, g1, -1000.5), 6, 'mwPlant'); for (i = 0; i < 14; i++) k.lathe(g0 + 6 + i * 6.7, -1013 + Math.sin(i * 2.4) * 7, [[0, 6.5], [2.2, 9], [1.9, 12], [0, 14.4]], 6, 'mwPlant');
      k.solid((X0 + X1) / 2, (Z0 + Z1) / 2, 75, 29, 0, 14);
    },
    detail: function (k) { entry(k, -1281, Z(-1042), PI, 8, 5, 'viaP'); entry(k, -1262, -983.8, 0, 7, 5, 'viaP'); function Z(v) { return v; } }
  });

  // ------------------------------------------------------------------ the power house of 1904, 58th to 59th and the river: a palace for boilers, a row of great arches in cream brick and terracotta
  S('pwr', { kind: 5, bay: 6.4, fh: 14, w: 3.2, h: 9.4, sill: 2.6, n: 1, dep: 0.7, px: 4, py: 9, fr: 0.09, tex: 'brickbuff', wall: '#c3a88a', mu: '#5b4f42', bl: 0, lit: 0.7, e: 2.2, grit: 0.8 }); S('pwrP', { kind: 0 }, 'pwr'); S('pwrT', { kind: 0, tex: 'stucco', wall: '#d3bf9e', rough: 0.8, grit: 0.7 });
  S('pwrA', { kind: 1, bay: 3.2, fh: 4.2, w: 1.3, h: 2.2, sill: 0.8, px: 2, py: 2 }, 'pwr');
  L.add('powerhouse', {   // (LP-2374: 19 bays of two arches on the streets, eight on the avenue, small square windows over them; the great cornice is gone, one of the six chimneys' places is taken by a newer one)
    x: -1237, z: -1091, near: 210, high: 40, cut: [[-1260.7, -1085.6, 4]],
    shell: function (k) {
      var A = rect(-1358.6, -1122.2, -1115.2, -1061); k.prism(A, 0, 3, 'granite', { plain: true }); k.prism(A, 3, 17.4, 'pwr', { fl: 1, e: 0.6 }); k.prism(A, 17.4, 25.2, 'pwrA', { t: 2.6, b: 1, fl: 1, e: 0.6 }); k.cornice(A, 2.8, BAND, 'granite'); k.cornice(A, 17, [[0, 0], [0.35, 0.2], [0.35, 0.6], [0.6, 0.9], [0.6, 1.2], [0, 1.5]], 'pwrT'); k.cornice(A, 22.8, [[0, 0], [0.3, 0.2], [0.3, 1.2], [0.5, 1.5], [0, 1.8]], 'pwrT'); k.cornice(A, 25.4, [[0, 0], [0, 1.4], [-0.6, 1.4], [-0.6, 0]], 'pwrT'); k.cap(A, 25.4, 'gravel');
      // pilasters between the arches, on the avenue and 59th and 58th
      for (var i = 0; i <= 19; i++) [-1122.2, -1061].forEach(function (z) { var x = -1358.4 + i * 12.8; [-0.95, 0.95].forEach(function (d) { k.box(Math.min(-1115.9, Math.max(-1357.9, x + d)), z, 1.05, 0.9, 3, 17, 'pwrT', { plain: true }); }); }); for (i = 1; i <= 7; i++) k.box(-1115.2, -1122.2 + i * 7.65, 1.2, 1.5, 3, 17, 'pwrT', { plain: true });
      k.gable(-1326, -1121.4, -1116.3, -1092, 26, 35.5, 'slate', 'pwrP', 0.4); k.gable(-1299.5, -1143.7, -1080.2, -1067.5, 26, 36.5, 'slate', 'pwrP', 0.4); k.box(-1339.4, -1076.6, 26, 30.8, 25.4, 42, 'pwrP', { plain: true, top: 'gravel' }); k.lathe(-1135, -1077, [[4.4, 26], [3.4, 74], [3.8, 75], [3.8, 76.4], [3.1, 76.4]], 16, 'pwrT'); ground(k, A, 26);
    },
    detail: function (k) { row(k, -1115.2, -1091.6, PI / 2, [0], 0.1, 5.4, 4.6, 'door', 0.5); k.at(-1115.2, -1091.6, PI / 2); k.box(0, 0.5, 7, 1, 5.4, 6.4, 'pwrT', { under: true }); k.at(); }
  });

  // ================================================================== list B
  // 80 West 40th, Bryant Park Studios (1901): red brick, windows two floors high for painters
  S('stud', { bay: 5.4, fh: 7.4, w: 3.5, h: 5.9, sill: 0.8, n: 2, mw: 0.3, dep: 0.35, px: 3, py: 6, tex: 'brickbuff', wall: '#9a7f72', mu: '#4b3f35', bl: 0.2, e: 1.2, grit: 0.7 }); S('studP', { kind: 0, tex: 'stucco', wall: '#c4b092' }, 'stud');
  S('studB', { bay: 3.7, fh: 3.7, w: 1.25, h: 2.1, sill: 0.8, n: 1, px: 1, py: 2 }, 'stud');
  L.add('west40_80', {   // (LP-1542: pink brick; on the park the painters' windows two floors high in stone frames, on Sixth Avenue ordinary ones; a cornice and a rail under the last two floors, a mansard at the west end)
    x: 302, z: 419, near: 140, local: true, cut: [[298.3, 421.5, 2]],
    shell: function (k) {
      var A = rect(287.4, 409.9, 317.6, 428); k.prism(A, 0, 8.2, 'studP', { plain: true }); k.prism(A, 8.2, 12, 'studB', { fl: 1 }); k.prism(A, 12, 41, 'studB', { each: function (i, x0, z0, x1, z1) { return z0 < 411 && z1 < 411 ? { s: 'stud', fl: 4 } : null; } }); k.prism(A, 41, 48.8, 'studB', { t: 0.8, each: function (i, x0, z0, x1, z1) { return z0 < 411 && z1 < 411 ? { s: 'stud', fl: 1, t: 0.8 } : null; } });
      [7.8, 11.6].forEach(function (y) { k.cornice(A, y, BAND, 'studP'); }); k.cornice(A, 40, [[0, 0], [0.3, 0.3], [1.3, 0.9], [1.3, 1.5], [0, 1.7]], 'studP'); k.cornice(A, 47.8, BAND, 'studP'); k.cap(A, 49, 'gravel'); k.cornice(rect(287.6, 410.1, 295, 427.8), 48.9, [[0, 0], [-1.2, 3.8]], 'slate'); k.cap(rect(288.8, 411.3, 293.8, 426.6), 52.7, 'gravel'); k.prism(rect(296, 414, 312, 426), 49, 52.4, 'studB', { fl: 1, top: 'gravel' }); ground(k, A, 48);
    },
    detail: function (k) {
      k.at(302.5, 409.9, PI); k.face(-15.1, 0, 15.1, 0, 0, [0, 0, 30.2, 0, 30.2, 7.8, 0, 7.8], [-11.6, -5.6, 0, 5.6, 11.6].map(function (u) { return k.arch(15.1 + u, u ? 0.5 : 0.05, 3.8, 4.6, 10, Math.abs(u) > 6 ? 0.8 : 1.9); }), 'studP', { off: 0.3, deep: -0.1, noFoot: true, fill: 'winBig' }); k.quad([-1.2, 0.05, 0.2], [1.2, 0.05, 0.2], [1.2, 2.8, 0.2], [-1.2, 2.8, 0.2], 'door');
      k.box(0, 0.7, 16.6, 1.4, 7.9, 8.4, 'studP', { plain: true, under: true }); k.balustrade(-8.2, 8.2, 1.25, 8.4, 1, 'studP'); k.balustrade(-15, 15, 1.1, 41.7, 0.9, 'studP'); [-10.9, -5.4, 5.4, 10.9].forEach(function (u) { [-2, 2].forEach(function (d) { k.box(u + d, 0.16, 0.36, 0.3, 12.6, 26.2, 'studP', { plain: true }); }); k.poly([[u - 2.6, 26.3, 0.4], [u + 2.6, 26.3, 0.4], [u, 27.6, 0.4]], 'studP', { n: [0, 0, 1] }); k.box(u, 0.45, 3.6, 0.9, 12, 12.3, 'studP', { plain: true, under: true }); });
      row(k, 287.4, 419, -PI / 2, many(3, 5.4), 0.5, 5.4, 4.2, 'winBig'); k.at(); }
  });

  // 424 Fifth, the old department store (1914): grey brick over limestone, its corner cut off, a copper cornice like a brim
  S('dept', { bay: 3.4, fh: 4.7, w: 2.1, h: 2.9, sill: 0.9, n: 1, mw: 0.2, dep: 0.3, px: 4, py: 5, tex: 'brickbuff', wall: '#948c80', mu: '#4b4a45', bl: 0.3, e: 1.4, grit: 0.6 }); S('deptP', { kind: 0, tex: 'stone', wall: '#d5cdbb' }, 'dept');
  L.add('fifth424', { x: 529, z: 519, near: 170, local: true, cut: [[506.5, 519.1, 3]], shell: function (k) { var A = [488.9, 550.6, 566, 550.6, 570.2, 546.3, 570.2, 500.8, 562.2, 500.8, 562.1, 503.9, 537.5, 503.9, 537.4, 488.2, 488.9, 488.1]; k.prism(A, 0, 9.4, 'deptP', { plain: true }); k.prism(A, 9.4, 47.8, 'dept', { t: 1.4 }); [9, 14.4, 37.6].forEach(function (y) { k.cornice(A, y, BAND, 'deptP'); }); k.cornice(A, 45.8, [[0, 0], [0.4, 0.3], [0.7, 1], [2.2, 1.6], [2.2, 2.1], [0, 2.6]], 'copper'); k.cap(A, 48, 'gravel'); k.prism(rect(489, 494, 500, 545), 48, 58, 'deptP', { top: 'gravel' }); k.prism(rect(501, 513, 522, 526), 48, 54, 'mwLouvre', { top: 'gravel' }); ground(k, [489, 504, 570, 550.6], 48); },
    detail: function (k) { k.at(570.2, 523.5, PI / 2); k.face(-22.7, 0, 22.7, 0, 0, [0, 0, 45.4, 0, 45.4, 9, 0, 9], [k.arch(22.7, 0.05, 6.4, 4.8, 14)].concat([4, 9.4, 14.8, 30.6, 36, 41.4].map(function (u) { return [u - 2.1, 0.6, u + 2.1, 0.6, u + 2.1, 4.8, u - 2.1, 4.8]; })), 'deptP', { off: 0.3, deep: -0.1, noFoot: true, fill: 'winBig' }); [-18.7, -13.3, -7.9, 7.9, 13.3, 18.7].forEach(function (u) { k.box(u, 0.34, 4, 0.1, 5.8, 8.2, 'deptP', { plain: true, under: true }); }); [[-21, 1], [21, 1], [-3.6, 1], [3.6, 1]].forEach(function (q) { k.tube([[q[0], 9.6, 0.3], [q[0], 13.4, 4]], 0.06, 5, 'steel'); }); [[570.2, 523.5, PI / 2, 12, 3.6], [529, 550.6, 0, 21, 3.5]].forEach(function (f) { k.at(f[0], f[1], f[2]); for (var i = 0; i <= f[3]; i++) k.lathe((i - f[3] / 2) * f[4], 0.05, [[0.5, 38.4], [0.42, 38.8], [0.36, 45], [0.6, 45.8]], 6, 'deptP'); }); k.at(); row(k, 527, 550.6, 0, many(13, 5.6), 0.6, 7.6, 4.4, 'winBig'); entry(k, 568.1, 548.45, PI / 4, 3.6, 5.6, 'bronze'); row(k, 570.2, 523.5, PI / 2, [0], 0.05, 3.4, 4.4, 'door', 0.25); } });

  // the New York Yacht Club, 37 West 44th (1901): three bay windows that are the sterns of old ships, wash and all
  S('ycht', { kind: 0, tex: 'stone', wall: '#cdc2ab', jw: 1.2, jh: 0.5, rough: 0.8, grit: 0.7 });
  L.add('yachtClub', { x: 412, z: 48, near: 130, local: true, cut: [[410.7, 47.3, 2]], shell: function (k) { var A = rect(400.4, 32.5, 423.4, 63.3); k.prism(A, 0, 17.4, 'ycht', { plain: true }); k.cornice(A, 16.6, [[0, 0], [0.4, 0.2], [1, 0.8], [1, 1.2], [0, 1.5]], 'ycht'); k.cap(A, 17.4, 'gravel'); k.prism(rect(401.4, 44, 422.4, 59), 17.4, 22.6, 'winStd', { fl: 1, top: 'gravel' }); k.at(411.9, 63.3, 0); many(3, 6.4).forEach(function (u) { k.face(u - 2.6, 0, u + 2.6, 0, 4.6, [0, 0, 5.2, 0, 5.2, 11, 0, 11], [k.arch(2.6, 0.4, 4.2, 7.2, 10)], 'ycht', { off: 0.25, deep: -0.06, fill: 'winBig' }); }); k.at(); ground(k, A, 18); },
    detail: function (k) {
      k.at(411.9, 63.3, 0); many(3, 6.4).forEach(function (u) { // a hull's end leaning out over the pavement: round below, three windows, a carved rail, a stone wave running down
        var P = [[2.3, 4.9, 0.3], [2.2, 5.6, 1.1], [2.0, 6.4, 1.55], [1.9, 7.4, 1.65], [1.8, 9, 1.3], [1.7, 9.8, 1.2]], i, j; for (i = 0; i + 1 < P.length; i++) for (j = 0; j < 5; j++) { var c = function (p, t) { var a = -PI / 2 + t * PI; return [u + Math.sin(a) * p[0], p[1], 0.2 + Math.pow(Math.cos(a), 0.6) * p[2]]; }; k.quad(c(P[i], j / 5), c(P[i], (j + 1) / 5), c(P[i + 1], (j + 1) / 5), c(P[i + 1], j / 5), i === 3 ? 'winBig' : 'ycht', i === 3 ? {} : { plain: true }); }
        k.poly([0, 1, 2, 3, 4, 5].map(function (j) { var a = -PI / 2 + j * PI / 5; return [u + Math.sin(a) * 1.7, 9.8, 0.2 + Math.pow(Math.cos(a), 0.6) * 1.2]; }), 'ycht', { n: [0, 1, 0] }); [0, 1, 2].forEach(function (q) { k.tube([[u - 1.6 + q * 1.1, 5.1 - q * 0.1, 1], [u - 0.9 + q * 1.1, 4.2 - q * 0.2, 0.7], [u - 1.2 + q * 1.1, 3.4, 0.45], [u - 0.6 + q * 1, 2.9, 0.2]], [0.3, 0.26, 0.2, 0.08], 6, 'ycht'); }); });
      k.quad([-11 + 1, 0.05, 0.1], [-11 + 3, 0.05, 0.1], [-11 + 3, 3, 0.1], [-11 + 1, 3, 0.1], 'door'); row(k, 411.9, 63.3, 0, many(3, 6.4), 1, 2.6, 1.4, 'winBig', 0.1); k.at(411.9, 63.3, 0); k.balustrade(-11, 11, 0.4, 18, 1, 'ycht'); k.flagpole(-6, 12, 0.5, 6, 0.9); k.at();
    } });
  // the hotel three doors down (1902): red brick, four columns of bay windows, limestone below
  S('algo', { bay: 2.9, fh: 3.6, w: 1.2, h: 2.1, sill: 0.7, n: 1, dep: 0.2, px: 2, py: 2, tex: 'brickbuff', wall: '#82655a', mu: '#d8cfbc', bl: 0.45, e: 0.6, grit: 0.7 }); S('algoP', { kind: 0, tex: 'stone', wall: '#d0c5af' }, 'algo'); S('algoB', { bay: 0.95, w: 0.8, h: 2.3, sill: 0.6, wall: '#c9beaa', e: 0.1, tex: 'stone' }, 'algo');
  L.add('algonquin', {   // (LP-1547: limestone below, light red brick banded with stone, four stacks of metal bay windows from the third floor to the eleventh, three windows between the inner two; the cornice is gone)
    x: 343, z: 54, near: 130, local: true, cut: [[344.1, 57.6, 2], [342.2, 45.5, 2]],
    shell: function (k) {
      var A = rect(331.8, 35.5, 353.7, 63.1); k.prism(A, 0, 7.4, 'algoP', { plain: true }); k.prism(A, 7.4, 44, 'algo', { t: 0.6, fl: 10 }); k.cornice(A, 7, [[0, 0], [0.5, 0.4], [0.9, 0.8], [0.9, 1.2], [0, 1.3]], 'algoP'); k.cornice(A, 36.6, [[0, 0], [0.4, 0.4], [0.9, 0.8], [0.9, 1.2], [0, 1.3]], 'algoP'); k.cornice(A, 43.6, [[0, 0], [0.12, 0], [0.12, 1], [-0.4, 1], [-0.4, 0]], 'algoP'); k.cap(A, 44, 'gravel'); k.prism(rect(336.4, 45, 348.6, 59.4), 44, 48, 'algo', { fl: 1, top: 'gravel' });
      [334.1, 338.2, 347.3, 351.4].forEach(function (x) { var P = [x - 1.7, 63.1, x + 1.7, 63.1, x + 1, 64.1, x - 1, 64.1]; k.prism(P, 8.3, 40.4, 'algoB', { fl: 9, top: 'algoP' }); k.cap(P, 8.3, 'algoP', { down: true }); }); ground(k, A, 44);
    },
    detail: function (k) {
      k.at(342.75, 63.1, 0); k.face(-10.95, 0, 10.95, 0, 0, [0, 0, 21.9, 0, 21.9, 7, 0, 7], [2, 6.2, 10.95, 15.7, 19.9].map(function (u, i) { return k.arch(u, i === 0 || i === 2 || i === 4 ? 0.05 : 0.8, i === 2 ? 3.4 : 2.4, i === 1 || i === 3 ? 2 : 2.7, 8, 0.45); }).concat([2.1, 6.3, 10.95, 15.6, 19.8].map(function (u) { return [u - 1.25, 4.4, u + 1.25, 4.4, u + 1.25, 6.3, u - 1.25, 6.3]; })), 'algoP', { off: 0.22, deep: -0.08, noFoot: true, fill: 'winBig' }); k.quad([-1.1, 0.05, 0.14], [1.1, 0.05, 0.14], [1.1, 2.6, 0.14], [-1.1, 2.6, 0.14], 'door');
      k.box(0, 1.7, 5.4, 3, 3.5, 4.1, 'mwPlant', { under: true, plain: true }); k.balustrade(-3, 3, 0.8, 8.3, 0.9, 'algoP'); k.flagpole(0, 8.6, 0.9, 5, 0.9); for (var j = 0; j < 9; j++) [-2.7, 2.7].forEach(function (u) { k.box(u, 0.04, 0.55, 0.08, 9 + j * 3.6, 9.5 + j * 3.6, 'algoP', { plain: true, under: true }); k.box(u, 0.04, 0.55, 0.08, 10.4 + j * 3.6, 10.9 + j * 3.6, 'algoP', { plain: true, under: true }); }); k.at(); }
  });

  // 787 Seventh (1985): pinkish stone, and right at the top an arched window as high as a house
  S('seven', { bay: 3, fh: 3.9, w: 1.7, h: 2.1, sill: 0.8, n: 1, dep: 0.25, px: 1, py: 1, tex: 'stone', wall: '#b99c86', jw: 1.5, jh: 0.78, mu: '#4d5458', gl: '#aebcc6', f0: 0.2, bl: 0.3, e: 1.5, grit: 0.4 }); S('sevenP', { kind: 0 }, 'seven');
  L.add('seventh787', { x: 74, z: -523, near: 180, high: 60, cut: [[67.3, -521.8, 3]], shell: function (k) {
    stack(k, [[rect(13, -550.5, 135, -496.2), 0, 26.9], [rect(47.8, -550.5, 135, -496.2), 26.9, 39], [rect(47.8, -550.5, 100.2, -496.2), 39, 57.9], [rect(47.8, -546.3, 100.2, -500.5), 57.9, 158.8], [rect(47.8, -542, 100.2, -504.6), 158.8, 205], [rect(47.8, -534, 100.2, -513), 205, 227]], 'seven', 'sevenP', { b: 9 });
    [[47.8, -PI / 2], [100.2, PI / 2]].forEach(function (f) { k.at(f[0], -523.5, f[1]); k.face(-10.5, 0, 10.5, 0, 205, [0, 0, 21, 0, 21, 22, 0, 22], [k.arch(10.5, 0.6, 13.4, 13, 14)], 'sevenP', { off: 0.5, deep: -0.1, fill: 'ccNet' }); }); k.at(); ground(k, [13, -550.5, 135, -496.2], 40); }, detail: function (k) { k.at(13, -523.4, -PI / 2); k.face(-14, 0, 14, 0, 0, [0, 0, 28, 0, 28, 25, 0, 25], [k.arch(14, 0, 14, 14, 14)], 'sevenP', { off: 0.6, deep: -0.1, fill: 'mwLobby' }); k.at(); entry(k, 12.3, -523.4, -PI / 2, 8, 5, 'bronze'); } });

  // the big hotel on Sixth at 53rd (1963): a blue slab as thin as a book on a wide low base
  // seen from the avenue: the base is a wall of close bronze ribs over a lobby of glass, with a pale box of big panes on the corner of 54th; the slab is grey-blue glass in a white grid
  S('hotl', { bay: 1.95, fh: 2.87, w: 1.5, h: 1.65, sill: 0.75, n: 1, dep: 0.12, wall: '#ced1cf', sp: '#8794a0', mu: '#b4babd', gl: '#8fa0ad', bl: 0.55, lit: 0.6, f0: 0.2, span: 1, metal: 0.25, rough: 0.4 }, 'mwGlass'); S('hotRib', { kind: 0, tex: 'stucco', wall: '#7a6a57', rough: 0.55, metal: 0.2, grit: 0.3, jw: 0, jh: 0 }); S('hotDark', { wall: '#4d4238' }, 'hotRib'); S('hotPale', { kind: 0, tex: 'concrete', wall: '#cfcbc0', rough: 0.7, grit: 0.4, jw: 3, jh: 1.6 }); S('hotPane', { kind: 1, bay: 2.2, fh: 2.6, w: 2.1, h: 2.5, sill: 0.05, n: 1, dep: 0.05, wall: '#7d868b', mu: '#7d868b', gl: '#a3aca9', f0: 0.12, bl: 0, lit: 1.6 }, 'mwGlass');
  L.add('americas1335', { x: 187, z: -684, near: 180, high: 60, cut: [[194.8, -676.9, 3]], shell: function (k) {
    var A = [115.5, -682.7, 115.5, -652.2, 256.6, -652.4, 256.5, -713, 119.2, -712.7, 119.3, -682.8], T = rect(119.3, -700.4, 239.3, -682.8), C = rect(226, -714, 257.4, -690); k.prism(A, 0, 5, 'mwLobby', { t: 0.4 }); k.prism(A, 5, 18.6, 'hotDark', { plain: true }); k.prism(A, 18.6, 20.1, 'hotRib', { plain: true }); k.cap(A, 20.1, 'gravel');
    k.prism(C, 4.6, 17.4, 'hotPale', { plain: true, top: 'hotPale' }); k.cap(C, 4.6, 'hotPale', { down: true });
    k.prism(T, 20.1, 148.7, 'hotl', { each: function (i, x0, z0, x1) { return Math.abs(x0 - x1) < 1 ? { s: 'mwht', plain: true } : null; } }); k.cap(T, 148.7, 'gravel'); k.prism(rect(150, -697, 210, -686), 148.7, 155, 'mwht', { top: 'gravel' }); ground(k, A, 20); }, detail: function (k) {
    var i, rib = function (n, l) { for (var u = -l / 2 + 0.4; u < l / 2; u += 0.86) k.box(u, 0.2, 0.3, 0.4, 5.2, 18.6, 'hotRib', { plain: true, top: false }); for (u = -l / 2; u <= l / 2 + 0.1; u += l / n) k.box(u, 0.28, 0.75, 0.56, 0, 19.2, 'hotRib', { plain: true }); };
    k.at(186, -652.3, 0); rib(16, 141); k.at(256.6, -671.2, PI / 2); rib(4, 37.4); k.at();
    // the pale box: great panes, a name nobody could sleep without, flags
    k.at(257.4, -702, PI / 2); [-6.2, 6.2].forEach(function (x) { k.wall(x + 5.2, 0.1, x - 5.2, 0.1, 6, 13.6, 'hotPane', { n: 5, fl: 3 }); }); k.letters('THE BIG PILLOW', 0, 14.6, 0.12, 1.25, 'hotDark', { r: 0.5 }); [-9, -3, 3, 9].forEach(function (x, n) { k.flagpole(x, 12.6, 0.3, 5, 0.9); var a = [x, 12.6 + 5 * Math.cos(0.9), 0.3 + 5 * Math.sin(0.9)], b = [x, 12.6 + 2.6 * Math.cos(0.9), 0.3 + 2.6 * Math.sin(0.9)]; [[a, b, [b[0], b[1] - 1.7, b[2] + 0.2], [a[0], a[1] - 1.8, a[2] - 0.1]]].forEach(function (q) { var s = ['hotlF1', 'hotlF2', 'hotlF3', 'hotlF1'][n]; k.quad(q[0], q[1], q[2], q[3], s); k.quad(q[1], q[0], q[3], q[2], s); }); });
    k.at(241.5, -714, PI); [-8, 0, 8].forEach(function (x) { k.wall(x + 3.4, 0.1, x - 3.4, 0.1, 6, 13.6, 'hotPane', { n: 3, fl: 3 }); }); k.letters('THE BIG PILLOW', 0, 14.6, 0.12, 1.25, 'hotDark', { r: 0.5 }); k.at();
    entry(k, 256.6, -683, PI / 2, 12, 5, 'mwSteel'); } });
  S('hotlF1', { kind: 0, tex: 'stucco', wall: '#2c4b87', jw: 0, jh: 0 }); S('hotlF2', { wall: '#f0ede4' }, 'hotlF1'); S('hotlF3', { wall: '#b3403a' }, 'hotlF1');

  // City Center, 55th Street (1924): a Shriners' mosque: sandstone, tall Moorish arches, a tiled dome with twelve sides
  S('moorG', { kind: 5, bay: 3.35, fh: 7, w: 1.7, h: 5.4, sill: 0.7, n: 2, mw: 0.2, dep: 0.3, px: 2, py: 4, tex: 'stucco', wall: '#9a7f5a', mu: '#41382c', bl: 0, lit: 1.5, e: 0.2 }); S('moorT', { kind: 0, tex: 'stucco', wall: '#8c9186', rough: 0.4, jw: 0.4, jh: 0.4, grit: 0.6 }); S('moor', { kind: 0, tex: 'stone', wall: '#bba88c', jw: 1.1, jh: 0.5, rough: 0.85, grit: 0.7 }); S('tile', { kind: 0, tex: 'stucco', wall: '#94705e', rough: 0.55, grit: 0.7, jw: 0.5, jh: 0.4 });
  L.add('cityCenter', {   // (LP-1234: a huge cube of sandstone, one shallow pointed arch right across it; at its foot nine horseshoe arches in a field of glazed tile; dentils along the top, the corners cut, the dome behind; a brick tower on 56th)
    x: 130, z: -826, near: 150, local: true, cut: [[129.9, -828.7, 3]],
    shell: function (k) {
      var A = rect(108.7, -841, 150.4, -811); k.flood = ['#ffd49a', 0.9, 0.4, 0, 34]; k.prism(A, 0, 27.5, 'moor', { plain: true, sides: [0, 1, 2, 3].filter(function (i) { return i !== side(A); }) });
      // the front: the great arch is a recess 2.4 m deep, 31 m wide
      var O = [0, 0, 41.7, 0, 41.7, 23, 38.6, 26.8, 3.1, 26.8, 0, 23], H = [6, 0.1, 35.7, 0.1]; [[35.7, 9], [35, 13], [33, 16.8], [29.6, 20], [25.4, 22.2], [20.85, 23.4], [16.3, 22.2], [12.1, 20], [8.7, 16.8], [6.7, 13], [6, 9]].forEach(function (p) { H.push(p[0], p[1]); }); k.at(129.55, -811, 0); k.face(-20.85, 0, 20.85, 0, 0, O, [H], 'moor', { deep: 2.4, noFoot: true, fill: 'moorP' });
      k.wall(14.4, -1.6, -14.4, -1.6, 8.6, 14.6, 'moorG', { n: 9, fl: 1 }); for (var i = 0; i < 25; i++) k.box(-18.2 + i * 1.517, 0.2, 0.7, 0.6, 26, 27.7, 'moor', { plain: true, under: true }); k.at();
      k.cap(A, 26.8, 'gravel'); k.lathe(129.6, -827, [[13.6, 26.8], [13.6, 34], [14.2, 34.4], [14.2, 35.2]], 12, 'moor', { flat: true }); k.dome(129.6, -827, 13.6, 35.2, 14.4, 12, 'tile', { flat: true }); k.lathe(129.6, -827, [[1.5, 48.6], [1.3, 51], [1.8, 51.3], [0.3, 53.6], [0, 55.4]], 8, 'moor'); k.flood = null;
      k.prism(rect(119.6, -872.3, 150.4, -841), 0, 9, 'moor', { plain: true }); k.prism(rect(119.6, -872.3, 150.4, -841), 9, 40, 'moorB', { top: 'gravel' }); k.prism(rect(123.6, -871.6, 146.4, -845), 40, 46, 'moorB', { fl: 2, top: 'gravel' }); ground(k, [108.7, -872, 150.4, -811], 27);
    },
    detail: function (k) {
      k.at(129.55, -812.4, 0); k.face(-14.4, 0, 14.4, 0, 0, [0, 0, 28.8, 0, 28.8, 8.2, 0, 8.2], many(9, 3.2).map(function (u) { var P = [14.4 + u - 0.85, 0.05, 14.4 + u + 0.85, 0.05, 14.4 + u + 0.85, 3.9], i; for (i = 0; i <= 12; i++) { var a = -0.7 + i / 12 * (PI + 1.4); P.push(14.4 + u + Math.cos(a) * 1.15, 4.7 + Math.sin(a) * 1.15); } P.push(14.4 + u - 0.85, 3.9); return P; }), 'moorT', { deep: 0.45, noFoot: true, fill: 'winBig' });
      many(10, 3.2).forEach(function (u) { [-0.32, 0.32].forEach(function (d) { k.lathe(u + d, 0.25, [[0.24, 0.1], [0.17, 0.5], [0.16, 3.2], [0.3, 3.8]], 8, 'granite'); }); }); many(9, 3.2).forEach(function (u) { k.quad([u - 0.8, 0.05, -0.4], [u + 0.8, 0.05, -0.4], [u + 0.8, 3, -0.4], [u - 0.8, 3, -0.4], 'door'); }); k.at(129.55, -811, 0);
      [-18.2, 18.2].forEach(function (u) { [8, 14.6, 20.6].forEach(function (y) { k.face(u - 0.8, 0, u + 0.8, 0, y, [0, 0, 1.6, 0, 1.6, 3.8, 0, 3.8], [k.arch(0.8, 0.4, 0.7, 2.3, 6, 0.7)], 'moor', { off: 0.12, deep: -0.05, fill: 'winBig' }); }); k.face(u - 1.9, 0, u + 1.9, 0, 0, [0, 0, 3.8, 0, 3.8, 6.4, 0, 6.4], [k.arch(1.9, 0.1, 2.7, 3.2, 10, 1.9)], 'moor', { off: 0.15, deep: -0.06, noFoot: true, fill: 'winBig' }); }); [-4, 0, 4].forEach(function (u) { k.flagpole(u, 9, 0.2, 5, 1); }); k.at(); }
  });
  S('moorP', { wall: '#a8967c', jw: 1.1, jh: 0.5 }, 'moor'); S('moorB', { kind: 1, bay: 3.4, fh: 3.5, w: 1.15, h: 1.9, sill: 0.8, tex: 'brickbuff', wall: '#a5957d', mu: '#3c3a35', bl: 0.4, e: 1 });
  function side(A) { for (var i = 0; i < 4; i++) if (A[i * 2 + 1] > -812 && A[(i * 2 + 3) % 8] > -812) return i; }

  // Alwyn Court, Seventh and 58th (1909): not a hand's breadth of it is plain. Panels and pilasters stand for the carving, the corner is rounded off
  S('alwy', { bay: 6.4, fh: 4, w: 4.2, h: 2.4, sill: 0.8, n: 3, mw: 0.35, dep: 0.4, px: 2, py: 2, tex: 'stucco', wall: '#d2c5aa', mu: '#4a443a', bl: 0.4, e: 0.7, grit: 1 }); S('alwyP', { kind: 0 }, 'alwy');
  L.add('alwyn', {   // (LP-0254: a foot of four floors, a middle of five, three at the top, strong bands between; four bays on Seventh, five on 58th, three windows to each, a rounded corner)
    x: 29, z: -1029, near: 150, local: true, cut: [[26.5, -1027.3, 2]],
    shell: function (k) {
      var A = [47.6, -1043.4, 47.6, -1028.6, 44.4, -1028.6, 44.4, -1016.1, 30.6, -1016.2, 30.5, -1012.8, 12.9, -1012.8], i, W, c = 4.2, F; for (i = 0; i <= 5; i++) { var a = PI / 2 * i / 5; A.push(12.9 + c - Math.cos(a) * c, -1043.3 + c - Math.sin(a) * c); }
      k.prism(A, 0, 48, 'alwy', { fl: 12, e: 0.5, each: function (i, x0, z0, x1, z1) { return Math.hypot(x1 - x0, z1 - z0) < 2 ? { s: 'alwyC', e: 0.1, fl: 12 } : null; } }); [15.2, 35.2].forEach(function (y) { k.cornice(A, y, [[0, 0], [0.4, 0.3], [0.9, 0.8], [0.9, 1.2], [0, 1.6]], 'alwyP'); }); k.cornice(A, 46.6, [[0, 0], [0.5, 0.4], [0.9, 1], [0.9, 1.5], [0, 2]], 'alwyP'); k.cap(A, 48, 'gravel'); k.prism(rect(19, -1036, 42, -1018), 48, 52, 'alwyP', { top: 'gravel' }); ground(k, A, 48);
    },
    detail: function (k) { // between the bays pilasters like carved panels, over and under every group of windows a row of shields
      [[32.4, -1043.35, PI, 5, 6.1], [12.9, -1026, -PI / 2, 4, 6.55]].forEach(function (f) { k.at(f[0], f[1], f[2]); for (var i = 0; i <= f[3]; i++) { var u = (i - f[3] / 2) * f[4]; [[4.2, 15], [16.9, 35], [36.9, 46.4]].forEach(function (y) { k.box(u, 0.14, 1.15, 0.34, y[0], y[1], 'alwyP', { plain: true }); k.tube([[u, y[0] + 0.3, 0.4], [u, y[1] - 0.8, 0.4]], 0.2, 5, 'alwyP'); k.box(u, 0.24, 1.5, 0.56, y[1] - 0.9, y[1] - 0.1, 'alwyP', { plain: true, under: true }); });
        if (i < f[3]) for (var j = 1; j < 12; j++) [-1.4, 0, 1.4].forEach(function (d) { var y = j * 4 - 0.55; k.lathe(u + f[4] / 2 + d, 0.1, [[0.05, y - 0.15], [0.42, y + 0.1], [0.36, y + 0.75], [0.05, y + 1.05]], 4, 'alwyP'); }); } }); k.at(); entry(k, 32.4, -1043.35, PI, 3, 4.4, 'alwyP'); }
  });
  S('alwyC', { bay: 1.4, w: 0.95, n: 1, px: 1 }, 'alwy');

  // the University Club, 54th and Fifth (1899): a palace out of Florence, pink granite, three great floors each with a hidden one above
  S('univ', { kind: 5, bay: 5.2, fh: 11.4, w: 2.2, h: 6.2, sill: 2, n: 1, dep: 0.6, px: 2, py: 4, tex: 'stone', wall: '#c2aa99', jw: 1.7, jh: 0.75, mu: '#4a423a', bl: 0.2, e: 2, grit: 0.7 }); S('univP', { kind: 0 }, 'univ');
  L.add('universityClub', { x: 545, z: -748, near: 150, local: true, cut: [[532.3, -753.5, 3]], shell: function (k) { var A = rect(526, -762.1, 567.5, -731.9), B = rect(514.4, -792.7, 529, -746); k.prism(A, 0, 38.6, 'univ', { fl: 3, t: 3.4, b: 1 }); k.cornice(A, 12.2, BAND, 'univP'); k.cornice(A, 24, BAND, 'univP'); k.cornice(A, 35.6, [[0, 0], [0.5, 0.4], [0.8, 1.3], [2.2, 1.9], [2.2, 2.6], [0, 3]], 'univP'); k.cap(A, 38.6, 'gravel'); k.prism(rect(529, -758, 564.3, -735.4), 38.6, 45.6, 'univP', { top: 'gravel' }); k.prism(B, 0, 45.6, 'algo', { top: 'gravel' }); k.prism(rect(514.4, -746, 526, -731.8), 0, 26, 'algo', { top: 'gravel' });
      // the small square windows of the floors between, on both streets
      [[546.7, -731.9, 0, 7], [567.5, -747, PI / 2, 5]].forEach(function (f) { [10.2, 21.8, 33].forEach(function (y) { row(k, f[0], f[1], f[2], many(f[3], 5.35), y, y + 1.4, 1.5, 'winBig', 0.08); }); }); ground(k, [514.4, -762, 567.5, -731.9], 38); k.solid(521.7, -777, 7.3, 15.7, 0, 38); },
    detail: function (k) { k.at(546.7, -731.9, 0); k.box(0, 0.8, 5.6, 1.6, 0, 0.6, 'univP', { plain: true }); [-2.1, 2.1].forEach(function (x) { k.column(x, 1, 0.42, 0.6, 6.6, 'univP', { n: 12 }); }); k.box(0, 0.9, 6, 1.8, 6.6, 7.6, 'univP', { under: true }); k.quad([-1.3, 0.6, 0.12], [1.3, 0.6, 0.12], [1.3, 5, 0.12], [-1.3, 5, 0.12], 'door'); many(7, 5.35).forEach(function (u) { k.box(u, 0.5, 2.9, 1, 13.1, 13.5, 'univP', { under: true }); k.balustrade(u - 1.4, u + 1.4, 0.9, 13.5, 0.9, 'univP'); }); k.at(); } });

  // 2 Columbus Circle: the small curved one, white glazed tile now, with a slot cut that wanders down it
  S('circ', { kind: 0, tex: 'stucco', wall: '#d9d9d3', rough: 0.35, grit: 0.25, jw: 1.1, jh: 0.35 });
  L.add('columbus2', { x: -248, z: -1069, near: 170, cut: [[-248.1, -1070.8, 2]], shell: function (k) { var A = [-261.4, -1061.3, -231.8, -1061.2, -240.6, -1082.5, -244.4, -1080.6, -248.4, -1078, -254.8, -1075.2, -261.3, -1073.6]; k.prism(A, 0, 5.6, 'mwLobby', { t: 0.4 }); k.prism(A, 5.6, 37, 'circ', { plain: true }); k.prism(L.grow(A, -0.5), 37, 41, 'ccNet'); k.prism(A, 41, 45.6, 'circ', { plain: true, top: 'gravel' }); k.prism(rect(-255, -1070, -244, -1063), 45.6, 48.5, 'circ', { top: 'gravel' });
      [[-249.8, -1078.2, -2.664, 6.5], [-261.35, -1067.5, -PI / 2, 5.6], [-236.2, -1071.85, PI / 2 + 0.392, 11], [-246.6, -1061.25, 0, 13.4]].forEach(function (f) { k.at(f[0], f[1], f[2]); [[-0.75, 8, -0.75, 20], [-0.75, 20, 0.35, 20], [0.35, 20, 0.35, 31], [0.35, 31, -0.4, 31], [-0.4, 31, -0.4, 36], [0.7, 6, 0.7, 14], [0.7, 14, 0, 14]].forEach(function (e) { bar(k, [e[0] * f[3], e[1], 0], [e[2] * f[3], e[3], 0], [0, 0, 1], 0.55, 'slotg', 0.28); }); }); k.at(); ground(k, [-261, -1078, -241, -1061.3], 45); }, detail: function (k) { entry(k, -253, -1075.9, PI + 0.4, 4, 4.4, 'mwSteel'); } });
  S('slotg', { bay: 1, fh: 1, w: 0.99, h: 0.99, sill: 0, kind: 0, tex: 'stucco', wall: '#38444c', rough: 0.1, metal: 0.3, grit: 0.1 });

  // 50 Hudson Yards (2022): broad blocks set back twice, white stone frames three floors high
  S('fifty', { bay: 6.1, fh: 13.2, w: 5.3, h: 12.2, sill: 0.4, n: 3, mw: 0.1, dep: 0.45, px: 1, py: 3, fr: 0.12, tex: 'stucco', wall: '#d8d6cf', mu: '#4d565b', gl: '#a9bcc8', f0: 0.26, bl: 0.05, e: 0.2, grit: 0.25 }, 'mwLime'); S('fiftyP', { kind: 0 }, 'fifty');
  L.add('west34_50', { x: -893, z: 923, near: 190, high: 60, cut: [[-892.7, 922.9, 3]], shell: function (k) { [[rect(-939.5, 899.6, -845.9, 946.3), 0, 110], [rect(-932, 903.4, -853.4, 942.5), 110, 216], [rect(-924, 907, -861, 939), 216, 300]].forEach(function (b, i) { if (!i) k.prism(b[0], 0, 11, 'mwLobby', { t: 0.4 }); k.prism(b[0], i ? b[1] : 11, b[2] - 4, 'fifty'); k.prism(L.grow(b[0], -0.6), b[2] - 4, b[2], 'mwLouvre'); k.cap(b[0], b[2], 'gravel'); k.cornice(b[0], b[2] - 0.6, [[0, 0], [0, 1.6], [-0.5, 1.6]], 'fiftyP'); }); k.prism(rect(-915, 912, -870, 934), 300, 308, 'mwLouvre', { top: 'gravel' }); ground(k, [-939.5, 899.6, -845.9, 946.3], 60); }, detail: function (k) { entry(k, -939.5, 923, -PI / 2, 10, 6, 'fiftyP'); entry(k, -892, 899.6, PI, 10, 6, 'fiftyP'); } });

  // Manhattan West (2019, 2022): two tall glass towers with rounded corners across a square
  S('mwst', { bay: 1.52, fh: 4.2, w: 1.46, h: 3.4, sill: 0.5, wall: '#7f929d', sp: '#54697a', mu: '#a8b7c0', gl: '#c1d5e2', f0: 0.36, lit: 0.8 }, 'mwGlass');
  L.add('manhattanWest1', { x: -615, z: 1038, near: 210, high: 60, cut: [[-604.5, 1000.5, 3], [-609.2, 1079.4, 3]], shell: function (k) {
    [[-646.5, 975.4, -586.4, 1020, 303], [-639.5, 1058, -580, 1104.8, 285]].forEach(function (t, n) { var H = t[4], P = function (d) { var A = [], c = 9, x0 = t[0] + d, x1 = t[2] - d, z0 = t[1] + d, z1 = t[3] - d; [[x1 - c, z1 - c, 0], [x1 - c, z0 + c, 1], [x0 + c, z0 + c, 2], [x0 + c, z1 - c, 3]].forEach(function (q) { for (var i = 0; i < 5; i++) { var a = q[2] * PI / 2 + i * PI / 8; A.push(q[0] + Math.sin(a) * c, q[1] + Math.cos(a) * c); } }); return A; }, y = [0, 10, 60, 140, 220, H - 8], d = [2, 2, 0, 1.6, 4, 6.5]; for (var i = 0; i + 1 < y.length; i++) { var A = P(d[i]), B = P(d[i + 1]); for (var j = 0; j < 20; j++) { var q = (j + 1) % 20; M.pane(k, [[A[j * 2], y[i], A[j * 2 + 1]], [A[q * 2], y[i], A[q * 2 + 1]], [B[q * 2], y[i + 1], B[q * 2 + 1]], [B[j * 2], y[i + 1], B[j * 2 + 1]]], (t[0] + t[2]) / 2, (t[1] + t[3]) / 2, i ? 'mwst' : 'mwLobby'); } } k.cap(P(6.5), H - 8, 'mwDark'); k.prism(P(7.2), H - 8, H, 'mwLouvre', { top: 'mwDark' }); k.solid((t[0] + t[2]) / 2, (t[1] + t[3]) / 2, (t[2] - t[0]) / 2 - 2, (t[3] - t[1]) / 2 - 2, 0, 60); }); },
    detail: function (k) { entry(k, -616, 1018, 0, 10, 6, 'mwSteel'); entry(k, -610, 1060, PI, 10, 6, 'mwSteel'); for (var i = 0; i < 5; i++) { k.at(-634 + i * 10, 1039); k.box(0, 0, 3.4, 3.4, 0, 0.6, 'granite', { plain: true }); k.solid(0 - 634 + i * 10, 1039, 1.7, 1.7, 0, 0.6); } k.at(); } });

  // 620 West 42nd (2009): two plain silver slabs of sixty floors, one a step behind the other
  S('silv', { bay: 1.5, fh: 3.05, w: 1.42, h: 2.2, sill: 0.6, wall: '#a9b3b8', sp: '#8d9aa1', mu: '#c2cacd', gl: '#c3d0d6', f0: 0.3, bl: 0.35, lit: 0.8 }, 'mwGlass');
  L.add('west42_620', { x: -1156, z: 280, near: 180, high: 60, cut: [[-1151.2, 278.4, 3]], shell: function (k) {
    [[-1177.8, 252.5, -1118.2, 279], [-1194.5, 281, -1141.4, 307.8]].forEach(function (t) { var A = rect(t[0], t[1], t[2], t[3]); k.prism(A, 0, 7, 'mwLobby', { t: 0.4 }); k.prism(A, 7, 198, 'silv'); k.prism(L.grow(A, -0.8), 198, 205, 'mwLouvre', { top: 'gravel' }); k.cap(A, 198, 'gravel'); }); k.prism(rect(-1177, 279, -1142, 281), 0, 18, 'silv', { top: 'gravel' }); ground(k, [-1177.8, 252.5, -1118.2, 279], 60); k.solid(-1168, 294.4, 26.5, 13.4, 0, 60); },
    detail: function (k) { entry(k, -1148, 252.5, PI, 9, 5, 'mwSteel'); entry(k, -1168, 307.8, 0, 9, 5, 'mwSteel'); } });

  // the great music hall, Sixth and 50th (1932), with the office tower over it: a marquee that runs round the corner in bands of neon, and tall upright signs. The name on them is ours
  S('mush', { kind: 1, bay: 2.75, fh: 3.62, w: 1.35, h: 1.95, sill: 0.8, n: 1, dep: 0.3, px: 1, py: 2, span: 1, tex: 'stone', wall: '#c6baa3', sp: '#7d7a74', mu: '#55585a', bl: 0.45, e: 0.9, jh: 0.75, rough: 0.8 }); S('mushP', { kind: 0 }, 'mush');
  S('neonR', { kind: 4, sp: '#b8402f', tex: 'stucco', wall: '#ff3a24', glow: 4, grit: 0 }); S('neonB', { kind: 4, sp: '#4f7fb0', tex: 'stucco', wall: '#3f8cff', glow: 3.6, grit: 0 }); S('neonY', { kind: 4, sp: '#d9b45a', tex: 'stucco', wall: '#ffc85a', glow: 3.2, grit: 0 }); S('mushD', { kind: 0, tex: 'stucco', wall: '#23272d', rough: 0.35, metal: 0.4, grit: 0.3 });
  L.add('musicHall', {
    x: 318, z: -430, near: 210, high: 50, local: true, cut: [[304.7, -443.8, 2], [360.3, -450.8, 2]],
    shell: function (k) {
      var X = 287.7, Z = -413.4; stack(k, [[rect(X, -474.3, 325.6, Z), 0, 24.1], [[X, -462.6, X, -425.7, 296.5, -425.7, 296.5, -419.4, 319.8, -419.4, 319.8, -468.7, 296.5, -468.7, 296.5, -462.6], 24.1, 110.3], [rect(291.2, -462.6, 319.8, -425.7), 110.3, 114.7], [rect(296.5, -457.4, 313.5, -430.7), 114.7, 122]], 'mush', 'mushP', { b: 8.6 });
      k.prism(rect(325.6, -474.4, 396.2, Z), 0, 27, 'mushP', { plain: true, top: 'gravel' }); k.prism(rect(325.6, -468.6, 396.2, -419.6), 27, 34.3, 'mushP', { plain: true, top: 'gravel' }); k.prism(rect(376.4, -469.1, 396.1, -460.5), 34.3, 45, 'mushP', { plain: true, top: 'gravel' });
      // the marquee: along the avenue and round into 50th Street, its corner rounded
      var M1 = [X, -452, X, Z, 332, Z, 332, Z + 3.6, X + 1, Z + 3.6, X - 2.2, Z + 2.6, X - 3.6, Z - 0.6, X - 3.6, -452]; k.prism(M1, 4.9, 8.1, 'mushD', { plain: true }); k.cap(M1, 8.1, 'mushD'); k.cap(M1, 4.9, 'neonY', { down: true });
      [[5.0, 0.22, 'neonB'], [5.45, 0.3, 'neonR'], [7.25, 0.3, 'neonR'], [7.75, 0.22, 'neonB']].forEach(function (b) { k.cornice(M1, b[0], [[0, 0], [0.12, 0], [0.12, b[1]], [0, b[1]]], b[2]); });
      // the upright signs, one on each street
      [[X - 1.9, -447.5, 0], [329, Z + 1.9, PI / 2]].forEach(function (p) { k.at(p[0], p[1], p[2]); k.box(0, 0, 3.2, 0.7, 9.5, 35.5, 'mushD', { plain: true, under: true }); [0.36, -0.36].forEach(function (d) { [-1.5, 1.5].forEach(function (u) { k.quad([d > 0 ? u - 0.08 : u + 0.08, 9.8, d], [d > 0 ? u + 0.08 : u - 0.08, 9.8, d], [d > 0 ? u + 0.08 : u - 0.08, 35.2, d], [d > 0 ? u - 0.08 : u + 0.08, 35.2, d], 'neonB'); }); }); });
      [[X - 1.9, -447.5, 0], [329, Z + 1.9, PI / 2]].forEach(function (p) { [0, PI].forEach(function (t) { var a = p[2] + t; k.at(p[0] + Math.sin(a) * 0.38, p[1] + Math.cos(a) * 0.38, a); ['M', 'U', 'S', 'I', 'C', '', 'H', 'A', 'L', 'L'].forEach(function (c, i) { letters(k, c, 33 - i * 2.42, 1.75, 'neonR', 1.15); }); }); });
      k.at(); ground(k, rect(X, -474.3, 396.2, Z), 27);
    },
    detail: function (k) {
      // bronze doors under the marquee, the three round plaques high on the 50th Street wall (plain discs: the real ones are an artist's), the bill in lights
      k.at(287.7, -432, -PI / 2); many(8, 4.4).forEach(function (u) { k.quad([u - 1.9, 0.05, 0.12], [u + 1.9, 0.05, 0.12], [u + 1.9, 3.6, 0.12], [u - 1.9, 3.6, 0.12], 'door'); k.box(u + 2.2, 0.2, 0.5, 0.4, 0, 4.9, 'bronze', { plain: true }); }); k.at(287.7 - 3.72, -432, -PI / 2); letters(k, 'ON STAGE TONIGHT', 5.95, 1.05, 'neonY', 0.8);
      k.at(309.6, -413.4 + 3.72, 0); letters(k, 'THE NEW YEAR SHOW', 5.95, 1.05, 'neonY', 0.8); k.at(309, -413.4, 0); many(6, 4.4).forEach(function (u) { k.quad([u - 1.9, 0.05, 0.12], [u + 1.9, 0.05, 0.12], [u + 1.9, 3.6, 0.12], [u - 1.9, 3.6, 0.12], 'door'); });
      k.at(362, -413.4, 0); [-16, 0, 16].forEach(function (u) { var P = [], i; for (i = 0; i < 24; i++) P.push([u + Math.sin(i * PI / 12) * 2.8, 18 + Math.cos(i * PI / 12) * 2.8, 0.3]); k.poly(P, 'bronze', { n: [0, 0, 1] }); k.tube(P.concat([P[0]]), 0.16, 5, 'gold'); }); k.at();
    }
  });
})();
