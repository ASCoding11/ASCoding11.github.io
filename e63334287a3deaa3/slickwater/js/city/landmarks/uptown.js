/*
 * Uptown and the West Side: Lincoln Center, Columbus Circle, the Guggenheim, the fronts of the Metropolitan and Natural History museums,
 * Madison Square Garden, the lantern at Hudson Yards (ours), the carrier (ours) and the High Line.
 * See landmarks.js for the kit; outlines and heights are the City's (tools/landmarks/sect.py, highline.py).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI;

  // ------------------------------------------------------------------ Lincoln Center (1962 to 1966): three travertine halls round a fountain
  S('trav', { kind: 0, tex: 'stucco', wall: '#cfc6b2', jw: 2.4, jh: 1.2, rough: 0.6, grit: 0.7 }); S('travP', { jw: 0, jh: 0 }, 'trav'); S('hall', { kind: 1, bay: 2.4, fh: 3.6, w: 2.3, h: 3.5, sill: 0.04, n: 1, px: 1, py: 1, fr: 0.05, dep: 0.05, wall: '#4a4337', mu: '#4a4337', lit: 5, bl: 0, e: 0, tex: 'stucco', grit: 0.3 });
  S('operaL', { kind: 1, bay: 3.1, fh: 26, w: 1.1, h: 23, sill: 1.2, n: 1, px: 1, py: 6, dep: 0.8, bl: 0, e: 1, tex: 'stucco', wall: '#cfc6b2', mu: '#6a6458' }, 'trav');
  S('fount', { kind: 4, tex: 'stucco', wall: '#cfe6ff', sp: '#dfe8ea', glow: 0.8, grit: 0.3 }); S('pool', { kind: 0, tex: 'stucco', wall: '#2c3b40', rough: 0.12, grit: 0.1 });
  L.add('lincolnCenter', {
    x: -640, z: -1490, near: 220, cut: [[-615.7, -1547.4, 3], [-615.7, -1404, 3], [-745.2, -1484.6, 3]],
    shell: function (k) {
      var i, q; k.flood = ['#ffe6bd', 0.45, 0.3, 0, 32];
      // the opera house: five arches the height of the front, at the head of the plaza
      var op = [-791, -1513.8, -684, -1513.8, -684, -1462, -791, -1462]; k.prism(op, 0, 29.6, 'operaL', { t: 2.2, b: 1.4, fl: 1, each: function (i, x0, z0, x1, z1) { return Math.abs(x1 - x0) < 1 ? { s: 'trav' } : null; } }); k.cap(op, 29.6, 'gravel'); k.box(-799.9, -1487.9, 17.8, 51.8, 0, 19.6, 'trav', { top: 'gravel' });
      k.box(-769, -1488.6, 44, 33, 29.6, 41, 'trav', { top: 'gravel' }); for (i = 0; i < 4; i++) k.box(-767.6 + i * 6.4, -1488.6, 3.6, 28, 41, 42, 'travP', { plain: true }); k.box(-744.6, -1487.9, 1.2, 51, 29.6, 31.2, 'travP', { plain: true }); [[-716, -1507], [-716, -1469]].forEach(function (q) { k.box(q[0], q[1], 9, 5, 29.6, 32, 'travP', { plain: true }); });
      k.at(-672, -1487.9, PI / 2); var A = [], O = [0, 0, 51.8, 0, 51.8, 30.6, 0, 30.6]; for (i = 0; i < 5; i++) A.push(k.arch(5.4 + i * 10.25, 0, 9.4, 20.2, 14, 4.7)); k.face(-25.9, 0, 25.9, 0, 0, O, A, 'travP', { deep: 3, noFoot: true }); k.quad([-25.9, 0, -9], [25.9, 0, -9], [25.9, 27, -9], [-25.9, 27, -9], 'hall'); k.cap([-25.9, -12, 25.9, -12, 25.9, 0, -25.9, 0], 30.6, 'gravel'); k.cap([-25.9, -12, 25.9, -12, 25.9, -3, -25.9, -3], 26.4, 'travP', { down: true }); [-25.9, 25.9].forEach(function (x) { k.wall(x, x > 0 ? -12 : 0, x, x > 0 ? 0 : -12, 0, 30.6, 'trav'); }); k.prism([-25.9, -12.4, 25.9, -12.4, 25.9, -12, -25.9, -12], 26, 30.6, 'travP');
      // the concert hall: tapering piers all round
      var hall = function (x0, z0, x1, z1, h, n, m) {
        k.at(); k.prism([x0 + 6, z0 + 6, x1 - 6, z0 + 6, x1 - 6, z1 - 6, x0 + 6, z1 - 6], 0, h - 2, 'hall'); k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, h - 2, h, 'travP', { plain: true, under: true, top: 'gravel' }); k.box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) * 0.62, (z1 - z0) * 0.68, h, h + 5, 'trav', { top: 'gravel' });
        [[x0, z0, x1, z0, n], [x1, z0, x1, z1, m], [x1, z1, x0, z1, n], [x0, z1, x0, z0, m]].forEach(function (e) { for (var i = 0; i < e[4]; i++) { var t = i / e[4], x = e[0] + (e[2] - e[0]) * t, z = e[1] + (e[3] - e[1]) * t, X = x + (x < (x0 + x1) / 2 ? 0.8 : -0.8), Z = z + (z < (z0 + z1) / 2 ? 0.8 : -0.8); k.lathe(X, Z, [[0.75, 0], [0.5, h * 0.55], [0.62, h * 0.78], [1.7, h - 2]], 4, 'travP', { flat: true, turn: PI / 4 }); } });
        k.solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 - 6, (z1 - z0) / 2 - 6, 0, h);
      };
      hall(-645.5, -1592.4, -586.4, -1513.5, 23.6, 8, 11);
      // the theatre across from it: paired columns before a glass front
      k.at(); k.prism([-645.6, -1450, -586.4, -1450, -586.4, -1383, -645.6, -1383], 0, 23, 'trav', { each: function (i, x0, z0, x1, z1) { return z0 < -1449 && z1 < -1449 ? { s: 'hall' } : null; } }); k.box(-616, -1422.7, 59.2, 79.4, 21, 24, 'travP', { plain: true, under: true, top: 'gravel' }); k.box(-616, -1418, 41, 60, 24, 28, 'trav', { top: 'gravel' }); k.box(-615, -1394, 26, 15.6, 28, 33, 'trav', { top: 'gravel' }); for (i = 0; i < 8; i++) for (q = -1; q < 2; q += 2) k.box(-643.6 + i * 7.88 + q * 1.05, -1460.8, 0.9, 1.5, 0, 21, 'travP', { plain: true }); k.box(-616, -1456, 58, 12, 7.2, 8, 'travP', { plain: true, under: true });
      k.solid(-616, -1416, 29.6, 33, 0, 24); k.solid(-748, -1488, 63, 26, 0, 29);
      // the fountain
      k.lathe(-618, -1488, [[6.4, 0.9], [6.4, 1.45], [5.6, 1.45], [5.6, 1.3]], 32, 'granite'); k.lathe(-618, -1488, [[5.6, 1.25], [0, 1.3]], 32, 'pool'); k.flood = null; k.solid(-618, -1488, 4.5, 6, 0, 1.45); k.solid(-618, -1488, 6, 4.5, 0, 1.45);
    },
    detail: function (k) { for (var i = 0; i < 28; i++) { var a = i / 28 * PI * 2, x = -618 + Math.sin(a) * 4.4, z = -1488 + Math.cos(a) * 4.4; k.tube([[x, 1.25, z], [x - Math.sin(a) * 0.4, 3.25, z - Math.cos(a) * 0.4], [x - Math.sin(a) * 1.1, 3.85, z - Math.cos(a) * 1.1], [x - Math.sin(a) * 1.9, 2.95, z - Math.cos(a) * 1.9], [x - Math.sin(a) * 2.4, 1.25, z - Math.cos(a) * 2.4]], [0.05, 0.07, 0.09, 0.1, 0.12], 4, 'fount'); } for (i = 0; i < 9; i++) k.tube([[-618 + Math.sin(i * 0.7) * 0.5, 1.25, -1488 + Math.cos(i * 0.7) * 0.5], [-618 + Math.sin(i * 0.7) * 0.7, 6.35 - i % 3, -1488 + Math.cos(i * 0.7) * 0.7]], [0.16, 0.05], 5, 'fount'); }
  });

  // ------------------------------------------------------------------ Columbus Circle: the column (1892)
  L.add('columbus', { local: true,
    x: -278, z: -1138, near: 200,
    shell: function (k) {
      k.at(-278, -1138, 0); k.flood = ['#fff2da', 0.6, 0.5, 0, 24]; k.lathe(0, 0, [[9, 0.1], [9, 0.55], [7.6, 0.55], [7.6, 1], [6.2, 1], [6.2, 1.45], [0, 1.45]], 8, 'granite', { flat: true }); k.box(0, 0, 4.4, 4.4, 1.4, 6.2, 'marbleP'); k.cornice([-2.2, -2.2, 2.2, -2.2, 2.2, 2.2, -2.2, 2.2], 5.6, [[0, 0], [0.35, 0.2], [0.35, 0.6], [0, 0.7]], 'marbleP');
      k.lathe(0, 0, [[1.35, 6.2], [1.35, 6.8], [0.95, 7.1], [0.9, 13], [0.78, 18.4], [1.2, 18.9], [1.2, 19.4]], 14, 'granite'); k.figure(0, 19.4, 0, 4.2, 'marbleP', { arm: [0.5, 0.2], w: 1.1 }); [9, 11.6, 14.2].forEach(function (y) { k.box(0, 0.9, 0.5, 1.1, y, y + 0.7, 'bronzeOld', { under: true }); k.box(0, -0.9, 0.5, 1.1, y, y + 0.7, 'bronzeOld', { under: true }); }); k.flood = null; k.solid(-278, -1138, 2.3, 2.3, 0, 19);
      for (var i = 0; i < 24; i++) { var a = i * PI / 12, r = 21; if (i % 6 === 0) continue; k.tube([[Math.sin(a) * r, 0.2, Math.cos(a) * r], [Math.sin(a) * (r - 0.6), 0.9, Math.cos(a) * (r - 0.6)], [Math.sin(a) * (r - 1.3), 0.2, Math.cos(a) * (r - 1.3)]], 0.18, 4, 'fount'); }
    }
  });

  // ------------------------------------------------------------------ the Guggenheim (1959)
  S('gugg', { kind: 0, tex: 'stucco', wall: '#d3cec2', rough: 0.75, grit: 0.5 }); S('guggGap', { kind: 1, bay: 1.6, fh: 1.4, w: 1.5, h: 1.3, sill: 0.04, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.05, wall: '#6b675e', mu: '#8a867c', bl: 0, lit: 5, e: 0, tex: 'stucco', grit: 0.2 }); S('guggTower', { kind: 1, bay: 2.9, fh: 3.9, w: 1.5, h: 1.5, sill: 1.2, n: 1, dep: 0.25, px: 2, py: 1, tex: 'stone', wall: '#c4bba8', mu: '#6a665d', jw: 1.45, jh: 1.95, bl: 0.5 });
  L.add('guggenheim', { local: true,
    x: 614, z: -3525, near: 200, cut: [[612.8, -3524.3, 3]],
    shell: function (k) {
      k.flood = ['#fff4e2', 0.35, 0.5, 0, 32]; k.prism([619.8, -3560.8, 636.1, -3560.8, 636.1, -3511.2, 626, -3511.2, 626, -3530.6, 619.8, -3530.6], 0, 47.6, 'guggTower', { top: 'gravel', t: 1.4, b: 1.2 });
      var P = [598.6, -3560.6, 621, -3560.6, 621, -3503, 607, -3500.8, 599, -3506], W = L.grow(P, 1.2); k.prism(P, 0, 5.4, 'guggGap', { fl: 2, e: 1 }); k.prism(W, 5.4, 9.4, 'gugg'); k.cap(W, 5.4, 'gugg', { down: true }); k.cap(W, 9.4, 'gravel');
      var cx = 615.2, cz = -3516, i, r0 = 14.4; for (i = 0; i < 5; i++) { var y = 9.4 + i * 4.35, r = r0 + i * 1.05; k.lathe(cx, cz, [[r - 1, y - 0.1], [r - 1, y + 1.35]], 40, 'guggGap', { win: 2 * PI * r }); k.lathe(cx, cz, [[r - 1, y + 1.35], [r + 0.02, y + 1.35], [r + 0.75, y + 4.35], [r - 1, y + 4.35]], 48, 'gugg', { flat: false }); } k.lathe(cx, cz, [[17.9, 31], [15.4, 31], [15.4, 30.2], [11, 30.2]], 40, 'gugg'); k.dome(cx, cz, 11.2, 30.2, 4.4, 12, 'guggGap', { flat: true, win: 60 });
      k.lathe(608.4, -3547, [[8.4, 9], [8.4, 12.4], [9.2, 12.4], [9.2, 15.4], [7.4, 15.4], [7.4, 18.6], [8.2, 18.6], [8.2, 21], [0, 21.4]], 32, 'gugg'); k.flood = null; k.solid(610.5, -3531.5, 12, 29.5, 0, 9.4); k.solid(628, -3545.7, 8.2, 15.2, 0, 47); k.solid(615.2, -3516, 13, 13, 9, 31);
    }
  });

  // ------------------------------------------------------------------ the Metropolitan Museum's front on Fifth Avenue (1902), set before the building the City's data gives
  S('metF', { kind: 5, bay: 9, fh: 15, w: 4, h: 9.6, sill: 3.4, n: 1, dep: 0.8, px: 3, py: 5, tex: 'stucco', wall: '#c6bda9', mu: '#4a4335', jw: 1.8, jh: 0.75, rough: 0.65, bl: 0.1, e: 2 }); S('metP', { kind: 0, jw: 0, jh: 0 }, 'metF'); S('metJ', { kind: 0 }, 'metF'); S('metC', { kind: 6 }, 'metP');
  L.add('metMuseum', {
    x: 560, z: -2996, near: 260,
    shell: function (k) {
      k.at(549.5, -2996.4, PI / 2); k.flood = ['#ffeccc', 0.65, 0.35, 0, 30]; k.face(-33, 0, 33, 0, 0, [0, 0, 66, 0, 66, 25.4, 0, 25.4], [k.arch(15, 4.2, 9, 9.6, 14), k.arch(33, 4.2, 9, 9.6, 14), k.arch(51, 4.2, 9, 9.6, 14)], 'metJ', { deep: 2.4, fill: 'winBig' }); k.box(0, -10, 66, 20, 24, 25.4, 'metP', { plain: true, top: 'gravel' }); k.wall(33, 0, 33, -6, 0, 25.4, 'metJ'); k.wall(-33, -6, -33, 0, 0, 25.4, 'metJ');
      k.far(true); [-24.2, -9, 9, 24.2].forEach(function (x) { [-1.7, 1.7].forEach(function (d) { k.box(x + d, 1.6, 1.6, 1.6, 4.2, 21, 'metP', { plain: true }); }); }); k.far(false); [-24.2, -9, 9, 24.2].forEach(function (x) { k.box(x, 1.5, 6.2, 3.4, 0, 4.2, 'metP'); k.box(x, 1.4, 6.4, 3.2, 21, 24, 'metP', { plain: true, under: true }); k.box(x, 1.6, 5.2, 2.8, 24, 28.4, 'metP', { plain: true }); });
      k.cornice([-33, -0.1, 33, -0.1], 21, [[0, 0], [0.4, 0.4], [0.5, 1.6], [1.2, 2.1], [1.4, 3], [0, 3.1]], 'metP', { open: true }); k.steps(0, 3.2, 42, 4.2, 26, 'granite', 0.42); k.solid(549.5 + 1, -2996.4, 2.2, 33, 0, 25);
      // the long wings north and south
      [[-2844, -2907.8, 557.5], [-3086.2, -3148.7, 556.8]].forEach(function (w) { var m = (w[0] + w[1]) / 2, a = Math.abs(w[0] - w[1]) / 2; k.at(w[2] + 0.5, m, PI / 2); k.wall(a, 0, -a, 0, 0, 23, 'metF', { fl: 1, b: 1, t: 4 }); k.cornice([-a, 0, a, 0], 19.6, [[0, 0], [0.3, 0.4], [1.1, 1], [1.2, 1.8], [0, 2], [0, 3.4], [-0.7, 3.4]], 'metP', { open: true }); for (var i = 0; i <= 7; i++) k.box(-a + 0.6 + i * (2 * a - 1.2) / 7, 0.35, 1.2, 0.7, 0, 19.6, 'metP', { plain: true }); });
      [[-2937, 28.4], [-3057, 28.4]].forEach(function (w) { k.at(546.6 + 0.6, w[0], PI / 2); k.wall(w[1] - 1, 0, -w[1] + 1, 0, 0, 19, 'metF', { fl: 1, t: 3 }); });
      k.flood = null;
    },
    detail: function (k) { k.at(549.5, -2996.4, PI / 2); k.flood = ['#ffeccc', 0.65, 0.35, 0, 30]; [-24.2, -9, 9, 24.2].forEach(function (x) { k.row([x - 1.7, x + 1.7], 1.6, 0.82, 4.2, 21, 'metP', { order: 1, fluted: 'metC', n: 14 }); }); k.flood = null; for (var q = -1; q < 2; q += 2) { k.lathe(q * 36, 16, [[11, 0.2], [11, 0.75], [10.2, 0.75], [10.2, 0.6]], 28, 'granite', { sq: 0.5 }); k.lathe(q * 36, 16, [[10.2, 0.55], [0, 0.6]], 28, 'pool', { sq: 0.5 }); for (var i = 0; i < 14; i++) k.tube([[q * 36 - 7 + i * 1.08, 0.5, 16], [q * 36 - 7 + i * 1.08, 2.6, 16]], [0.1, 0.03], 4, 'fount'); } }
  });

  // ------------------------------------------------------------------ the Museum of Natural History: the Roman front on the park (1936), the castle on 77th Street (1900), the sphere in its cube
  S('castle', { kind: 5, bay: 4.4, fh: 7, w: 2, h: 4.8, sill: 1.2, n: 1, dep: 0.6, px: 2, py: 3, tex: 'stone', wall: '#957c70', mu: '#2e2824', jw: 1.1, jh: 0.5, bl: 0.2, e: 1 }); S('amBrick', { kind: 5, bay: 5.2, fh: 7, w: 2.2, h: 4.8, sill: 1.2, n: 1, dep: 0.5, px: 2, py: 3, tex: 'brickbuff', wall: '#b09a84', mu: '#3a332c', bl: 0.3, e: 1 }); S('castleP', { kind: 0 }, 'castle'); S('castleR', { kind: 0, tex: 'tar', wall: '#7b574b', rough: 0.85 }); S('orb', { kind: 0, tex: 'stucco', wall: '#cfd3d4', rough: 0.35, grit: 0.3, metal: 0.3 });
  // (All plans, eaves and ridges: the laser scan of 2017; the pale wing on Columbus Avenue opened in 2023 and is after the State's photo of 2024, its height and openings our judgement)
  S('amPink', { kind: 1, bay: 4.3, fh: 7.2, w: 1.7, h: 3.9, sill: 1.4, n: 2, mw: 0.1, py: 4, wall: '#a8968b', mu: '#33302d' }, 'castle'); S('amPinkP', { kind: 0 }, 'amPink'); S('amRom', { kind: 0, tex: 'stone', wall: '#b3aba0', jw: 2, jh: 0.95, rough: 0.8, grit: 0.5 }); S('amGate', { kind: 1, bay: 1.5, fh: 2.6, w: 1.38, h: 2.48, sill: 0.06, n: 3, mw: 0.07, px: 1, py: 2, fr: 0.05, dep: 0.06, tex: 'stucco', wall: '#3c3328', mu: '#4b3f2f', bl: 0, e: 0, lit: 1.4 });
  S('amCop', { kind: 0, tex: 'stucco', wall: '#7c978a', rough: 0.7, grit: 0.4 }); S('amLawn', { kind: 0, tex: 'stucco', wall: '#5d7738', rough: 0.95, grit: 0.6 }); S('amSlate', { kind: 0, tex: 'tar', wall: '#5b5d63', rough: 0.8 }); S('amPale', { kind: 0, tex: 'stucco', wall: '#d9cdc0', rough: 0.8, grit: 0.4 });
  // a roof from an eaves box up to a smaller box: hipped, pyramid, or a gable where the ridge runs to the end
  function hip(k, x0, z0, x1, z1, y0, a0, b0, a1, b1, y1, s, gable, top) {
    var e = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], r = [[a0, y1, b0], [a1, y1, b0], [a1, y1, b1], [a0, y1, b1]], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (var i = 0; i < 4; i++) { var j = (i + 1) % 4, P = [e[i], e[j]], up = Math.hypot(r[j][0] - e[j][0], r[j][2] - e[j][2]) < 0.2 || Math.hypot((r[i][0] + r[j][0] - e[i][0] - e[j][0]) / 2, (r[i][2] + r[j][2] - e[i][2] - e[j][2]) / 2) < 0.4; if (Math.hypot(r[i][0] - r[j][0], r[i][2] - r[j][2]) > 0.05) P.push(r[j], r[i]); else P.push(r[i]);
      var A = L.cross([P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]]), mx = (e[i][0] + e[j][0]) / 2 - cx, mz = (e[i][2] + e[j][2]) / 2 - cz; if (A[0] * mx + A[2] * mz < 0) P.reverse(); k.poly(P, up ? gable || s : s); }
    if (a1 - a0 > 0.1 && b1 - b0 > 0.1) k.cap([a0, b0, a1, b0, a1, b1, a0, b1], y1, top || s);
  }
  function soft(P) { var Q = [], n = P.length; for (var i = 0; i < n; i += 2) { var x = P[i], z = P[i + 1], X = P[(i + 2) % n], Z = P[(i + 3) % n]; Q.push(x * 0.78 + X * 0.22, z * 0.78 + Z * 0.22, x * 0.22 + X * 0.78, z * 0.22 + Z * 0.78); } return Q; }   // corners cut, for the wing of 2023
  S('amBan', { kind: 0, tex: 'stucco', wall: '#2d4358', rough: 0.8 }); var COL = [-16, -8.9, 8.9, 16];
  if (RP.Flora && RP.Flora.no) { var noT = RP.Flora.no; RP.Flora.no = function (x, z) { return x > -306 && x < -284 && z > -2772 && z < -2725 || noT(x, z); }; }   // (no street tree in the great stair)
  L.add('naturalHistory', {
    x: -400, z: -2740, near: 270, local: true, cut: [[-402.8, -2662.4, 3], [-491.8, -2761.5, 3]],
    shell: function (k) {
      var R = k.rect, i, j, y, blk = function (x0, z0, x1, z1, y0, y1, s, fl, top) { k.prism(R(x0, z0, x1, z1), y0, y1, s, { t: 1.6, b: 1, fl: fl || Math.max(1, Math.round((y1 - y0) / 7)), top: top || 'gravel' }); };
      k.cap([-512, -2647, -313, -2647, -313, -2780, -512, -2722], 0.3, 'gravel');
      // the long wings round the block: pink granite under red tile
      blk(-490, -2670, -441, -2649.5, 0, 24.5, 'castle', 3); hip(k, -490, -2670, -441, -2649.5, 24.5, -490, -2659, -441, -2657.5, 32.6, 'castleR');
      blk(-392, -2670, -340, -2649.5, 0, 24.5, 'castle', 3); hip(k, -392, -2670, -340, -2649.5, 24.5, -392, -2659, -340, -2657.5, 32.6, 'castleR');
      blk(-512, -2722, -490.5, -2669, 0, 24.5, 'castle', 3); hip(k, -512, -2722, -490.5, -2669, 24.5, -502.5, -2722, -499.5, -2669, 33, 'castleR', 'castleP');
      blk(-340, -2722, -316.3, -2667, 0, 26.6, 'amPink', 3); hip(k, -340, -2722, -316.3, -2667, 26.6, -329.6, -2722, -327, -2667, 32.8, 'castleR', 'castleP');
      blk(-340, -2824.6, -316.3, -2776, 0, 26.6, 'amPink', 3); hip(k, -340, -2824.6, -316.3, -2776, 26.6, -329.6, -2824.6, -327, -2776, 32.8, 'castleR', 'castleP'); blk(-331, -2830, -324, -2824.6, 0, 33.5, 'castleP', 1);
      [[-490, -2670, -441, -2649.5], [-392, -2670, -340, -2649.5], [-512, -2722, -490.5, -2669], [-340, -2722, -316.3, -2667], [-340, -2824.6, -316.3, -2776]].forEach(function (q, n) { k.cornice(R(q[0], q[1], q[2], q[3]), n > 2 ? 25.5 : 23.4, [[0, 0], [0.5, 0.4], [0.6, 1], [0, 1.2]], n > 2 ? 'amPinkP' : 'castleP'); });
      // the corner blocks: a steep red pyramid, a lantern on it, a round tower with a crown and a cone at its foot
      [[-503.5, -518.3, 1], [-327, -313.2, -1]].forEach(function (c) {
        var x = c[0]; blk(x - 13.2, -2670, x + 13.2, -2645.5, 0, 28, 'castle', 3); k.cornice(R(x - 13.2, -2670, x + 13.2, -2645.5), 26.8, [[0, 0], [0.5, 0.4], [0.6, 1], [0, 1.2]], 'castleP'); hip(k, x - 13.2, -2670, x + 13.2, -2645.5, 28, x - 5, -2662.5, x + 5, -2652.5, 39, 'castleR');
        k.lathe(x, -2657.5, [[4.4, 38.9], [4.4, 40.4]], 8, 'winBig'); for (j = 0; j < 8; j++) { var u = Math.PI * (j - 0.5) / 4, v = Math.PI * (j + 0.5) / 4; k.poly([[x + Math.sin(u) * 5.8, 40.3, -2657.5 + Math.cos(u) * 5.8], [x + Math.sin(v) * 5.8, 40.3, -2657.5 + Math.cos(v) * 5.8], [x, 43.4, -2657.5]], 'amCop'); } k.lathe(x, -2657.5, [[0.3, 43], [0.2, 44.6]], 6, 'castleP');
        k.at(x, -2645.5, 0); k.quad([-3.6, 28, 0.1], [3.6, 28, 0.1], [0.05, 38.6, 0.1], [-0.05, 38.6, 0.1], 'castleP'); k.quad([3.6, 28, 0.1], [3.6, 28, -5], [0.05, 38.6, -7], [0.05, 38.6, 0.1], 'castleR'); k.quad([-3.6, 28, -5], [-3.6, 28, 0.1], [-0.05, 38.6, 0.1], [-0.05, 38.6, -7], 'castleR');
        k.at(c[1], -2644.8, 0); k.lathe(0, 0, [[5.6, 0], [5.6, 34.2], [6.9, 35], [6.9, 36.2], [5.9, 36.4], [5.9, 39.2], [4.8, 39.2]], 20, 'castleP'); k.lathe(0, 0, [[5.2, 39], [0.5, 46.2], [0.9, 47], [0.7, 47.8], [0, 48]], 20, 'castleR'); for (j = 0; j < 4; j++) k.lathe(0, 0, [[5.66, 4 + j * 7.4], [5.66, 9.6 + j * 7.4]], 20, 'castle', { win: 35.2 }); k.at();
      });
      // the middle of 77th Street: a high red hip, two arms that end in round towers, seven arches between them and the great stair
      blk(-441, -2670, -392, -2650, 0, 27, 'castle', 3); hip(k, -434, -2671, -399, -2650, 27, -429.5, -2661.8, -403.5, -2659.6, 40, 'castleR');
      [-437.3, -395.3].forEach(function (x) { blk(x - 4.4, -2674, x + 4.4, -2642.6, 0, 27.5, 'castle', 3); hip(k, x - 4.4, -2674, x + 4.4, -2642.6, 27.5, x - 0.1, -2674, x + 0.1, -2642.6, 32.4, 'castleR', 'castleP'); k.lathe(x, -2642.4, [[4.7, 0], [4.7, 26.6], [5.2, 27.2], [5.2, 27.9]], 18, 'castleP'); k.lathe(x, -2642.4, [[5.3, 27.7], [0.3, 35.2], [0.3, 36.8], [0, 37]], 18, 'castleR'); for (j = 0; j < 3; j++) k.lathe(x, -2642.4, [[4.76, 4 + j * 8], [4.76, 9.6 + j * 8]], 18, 'castle', { win: 30, a0: -1.7, a1: 1.7 }); });
      var H = []; for (i = 0; i < 7; i++) H.push(k.arch(2.6 + i * 4.3, 4.4, 2.9, 3, 8)); k.face(-431.9, -2643.8, -400.3, -2643.8, 0, [0, 0, 31, 0, 31, 11, 0, 11], H, 'castleP', { deep: 0.9, fill: 'winBig' }); blk(-432.4, -2650.2, -400.2, -2644.8, 0, 11, 'castleP', 1);
      k.box(-414.8, -2640.4, 14, 7, 0, 4.4, 'castleP', { plain: true, top: 'granite' }); k.at(-414.8, -2636.9, 0); k.steps(0, 0, 14, 4.4, 14, 'granite', 0.4); k.at();
      // inside the block: the oldest wing with its copper ridge, the lecture hall under a copper pyramid, workshops, halls, the lecture theatre's grey tent in the east court
      blk(-425, -2722, -403.5, -2670, 0, 27, 'amBrick'); hip(k, -425, -2722, -403.5, -2670, 27, -418, -2722, -410.5, -2670, 31.4, 'amSlate', 'amBrick', 'amCop'); blk(-428, -2731.4, -400.5, -2722, 0, 32.6, 'amBrick', 0, 'amCop'); blk(-403.5, -2722, -394.4, -2670, 0, 22.8, 'amBrick');
      blk(-432, -2763, -399, -2731.4, 0, 13.6, 'amBrick'); hip(k, -432, -2763, -399, -2731.4, 13.6, -418.5, -2750.5, -412, -2744.5, 17.6, 'amCop'); blk(-418.5, -2750.5, -412, -2744.5, 17.6, 19.6, 'winBig', 1, 'amCop');
      blk(-481.5, -2722, -449.5, -2705, 0, 28.3, 'amBrick'); blk(-481.5, -2705, -432, -2688, 0, 22.4, 'amBrick', 0, 'amCop'); blk(-481, -2687.6, -437, -2670, 0, 6, 'amBrick', 1); for (i = 0; i < 5; i++) k.box(-476 + i * 7.6, -2679, 4.6, 12, 6, 9.4, 'amPale', { plain: true });
      blk(-392.5, -2757.4, -349.6, -2739.2, 0, 31.2, 'amBrick'); blk(-399.6, -2754.6, -394.4, -2741.6, 0, 41, 'amBrick', 2); blk(-388, -2752, -379, -2745, 31.2, 34, 'castleP', 1); blk(-394, -2763.4, -349.6, -2757.4, 0, 16, 'amBrick', 0, 'amCop'); blk(-394, -2739.2, -349.6, -2734.6, 0, 16, 'amBrick', 0, 'amCop');
      blk(-394.4, -2734.6, -348.8, -2714.8, 0, 37.4, 'amBrick'); blk(-391, -2732.6, -381.5, -2725, 37.4, 43.8, 'amBrick', 1); blk(-361, -2727, -354, -2719.6, 37.4, 40.6, 'amBrick', 1); blk(-391.2, -2684, -340, -2670, 0, 34, 'amBrick');
      blk(-391.6, -2714.8, -349.8, -2684, 0, 9.6, 'amBrick', 1); hip(k, -391.6, -2714.8, -349.8, -2684, 9.6, -377, -2714.8, -364, -2703, 18, 'amSlate');
      blk(-380.4, -2780, -345, -2762.4, 0, 28.8, 'amBrick'); blk(-346, -2776, -313, -2769.4, 0, 27.4, 'limeP', 1); blk(-346, -2728, -313, -2722, 0, 27.4, 'limeP', 1);
      // the terrace on 81st Street, a storey up, with its lawn, and the low hall behind it; the west hall under three glass ridges
      k.box(-414, -2798.6, 54, 41, 0, 4.6, 'limeP', { plain: true, top: 'granite' }); k.cap(R(-436, -2812, -392, -2806), 4.66, 'amLawn'); k.cap(R(-436, -2793, -392, -2784), 4.66, 'amLawn'); blk(-440, -2778, -380.4, -2757.6, 0, 11, 'amBrick', 1);
      blk(-481.4, -2815, -456.6, -2780, 0, 24, 'amBrick'); for (i = 0; i < 3; i++) hip(k, -479, -2809.5 + i * 9.4, -459, -2801.6 + i * 9.4, 24, -478.9, -2805.7 + i * 9.4, -459.1, -2805.5 + i * 9.4, 26.6, 'amCop');
      // the wing of 2023: pale stone in two soft swellings with a hollow between them, openings like holes worn in a rock
      var G = soft([-476, -2773, -440, -2773, -440, -2757, -432.4, -2757, -432.4, -2708, -449, -2708, -449, -2722.4, -506, -2722.4, -511.5, -2726, -511.5, -2733, -505, -2740.5, -497, -2743.4, -493, -2746.5, -493.6, -2757, -492, -2766, -486, -2771]); k.prism(G, 0, 28, 'amPale', { plain: true, top: 'amPale' }); G = L.wound(G);
      for (i = 0; i < G.length; i += 2) { var gx = G[i], gz = G[i + 1], dx = G[(i + 2) % G.length] - gx, dz = G[(i + 3) % G.length] - gz, l = Math.hypot(dx, dz); if (-dz / l > -0.25 && dz / l > -0.2 || l < 3.4 || gx > -486) continue; k.at(gx + dx / 2, gz + dz / 2, Math.atan2(dz, -dx));
        for (j = 0; j < 4; j++) { var ow = Math.min(l - 1.1, 3.2 + ((i * 7 + j * 5) % 6) * 0.55), oh = 1.5 + ((i * 3 + j * 11) % 5) * 0.32, cu = (((i * 5 + j * 3) % 5) - 2) * 0.25 * Math.max(0, l - 0.8 - ow) / 1.1, O = []; for (y = 0; y < 12; y++) { var q = Math.PI * y / 6, cs = Math.cos(q), sn = Math.sin(q); O.push([cu + Math.sign(cs) * Math.pow(Math.abs(cs), 0.6) * ow / 2, 3.9 + j * 6.7 + Math.sign(sn) * Math.pow(Math.abs(sn), 0.6) * oh, 0.06]); } k.poly(O, 'winBig', { n: [0, 0, 1] }); } }
      k.at();  k.cornice(G, 28, [[0, 0], [0, 1], [-0.7, 1], [-0.7, 0]], 'amPale'); hip(k, -488, -2748.6, -456, -2740, 28, -485, -2744.8, -459, -2743.8, 30.6, 'winBig'); blk(-476, -2772, -460, -2763, 28, 31.4, 'amPale', 1, 'amPale'); blk(-498, -2732, -480, -2724.6, 28, 31, 'amPale', 1, 'amPale');
      // the Roman front on the park: an arch as high as the house, four columns with their figures, a green vault behind the attic
      blk(-350.4, -2769.4, -309, -2728, 0, 31, 'amRom', 1); for (i = 0; i < 8; i++) { var a = Math.PI * i / 8, b = Math.PI * (i + 1) / 8, X = function (v) { return -330.8 - Math.cos(v) * 11.7; }, Y = function (v) { return 33 + Math.sin(v) * 4.6; }; k.quad([X(a), Y(a), -2769], [X(a), Y(a), -2728.4], [X(b), Y(b), -2728.4], [X(b), Y(b), -2769], 'amCop'); }
      [-2769, -2728.4].forEach(function (z, n) { var P = []; for (i = 0; i <= 8; i++) P.push([-330.8 - Math.cos(Math.PI * i / 8) * 11.7, 33 + Math.sin(Math.PI * i / 8) * 4.6, z]); if (n) P.reverse(); k.poly(P, 'limeP', { n: [0, 0, n ? 1 : -1] }); }); k.box(-330.8, -2748.7, 23.4, 40.6, 31, 33, 'limeP', { plain: true });
      k.at(-304.9, -2748.8, PI / 2); k.flood = ['#ffeccc', 0.65, 0.35, 0, 34]; k.face(-19, 0, 19, 0, 0, [0, 0, 38, 0, 38, 28, 0, 28], [k.arch(19, 3.6, 13.4, 11.6, 18), [5.4, 5.6, 7.8, 5.6, 7.8, 10.4, 5.4, 10.4], [30.2, 5.6, 32.6, 5.6, 32.6, 10.4, 30.2, 10.4]], 'amRom', { deep: 4.2, fill: 'winBig' });
      [-12.4, 12.4].forEach(function (x) { k.quad([x - 1.2, 5.6, -0.5], [x + 1.2, 5.6, -0.5], [x + 1.2, 10.4, -0.5], [x - 1.2, 10.4, -0.5], 'winBig'); });
      // the attic: one solid block, its front a long inscribed panel, the figures standing before it over their columns
      k.box(0, -5.2, 38, 10, 28, 36.6, 'amRom', { plain: true, top: 'gravel' }); k.cornice([-19, -10.2, 19, -10.2, 19, -0.2, -19, -0.2], 36, [[0, 0], [0.3, 0.2], [0.6, 0.7], [0.6, 1.1], [0, 1.4]], 'amRom'); [30.2, 35].forEach(function (y) { k.box(0, -0.12, 15.6, 0.3, y, y + 0.3, 'amRom', { plain: true, under: true }); });
      k.cornice([-19, -0.2, 19, -0.2], 22.4, [[0, 0], [0.5, 0], [0.5, 1.2], [0.7, 1.3], [0.7, 3.4], [1.2, 3.9], [1.9, 4.6], [1.9, 5.2], [0, 5.8]], 'amRom', { open: true });
      COL.forEach(function (x) { k.box(x, 1.4, 2.5, 3.2, 22.4, 26.2, 'amRom', { plain: true, under: true }); k.box(x, 1.7, 3.7, 4.4, 26.2, 27.4, 'amRom', { plain: true, under: true }); k.box(x, 1.1, 2.4, 2.6, 27.4, 29.4, 'amRom', { plain: true }); k.figure(x, 29.4, 1.2, 5.6, 'amRom', { arm: [0.3, 0.3], w: 1.2 }); k.box(x, 1.7, 2.8, 2.8, 0, 3.6, 'amRom'); });
      k.far(true); COL.forEach(function (x) { k.box(x, 1.7, 1.8, 1.8, 3.6, 22.4, 'amRom', { plain: true }); }); k.far(false); k.steps(0, 3, 38, 3.6, 22, 'granite', 0.4); k.solid(-304.9, -2748.8, 2, 19, 0, 33);
      // the sphere in the glass cube on 81st Street
      k.at(-365.8, -2801, 0); k.flood = ['#a9c8ff', 1.1, 1.1, 0, 30]; k.lathe(0, 0, [[0, 4.4], [5.4, 5.7], [9.6, 8.6], [12.3, 12.6], [13.3, 17.3], [12.3, 22], [9.6, 26], [5.4, 28.9], [0, 30.2]], 28, 'orb'); k.flood = ['#a9c8ff', 0.5, 0.5, 0, 30]; for (i = -4; i < 5; i++) { k.tube([[i * 4, 0, 18.4], [i * 4, 30.5, 18.4]], 0.14, 4, 'orb'); k.tube([[i * 4, 0, -18.4], [i * 4, 30.5, -18.4]], 0.14, 4, 'orb'); k.tube([[i * 4, 30.5, -18.4], [i * 4, 30.5, 18.4]], 0.16, 4, 'orb'); } for (i = 0; i < 9; i++) { var y = i * 3.8; k.tube([[-16.2, y, 18.4], [16.2, y, 18.4]], 0.1, 4, 'orb'); k.tube([[-16.2, y, -18.4], [16.2, y, -18.4]], 0.1, 4, 'orb'); } for (i = -4; i < 5; i++) k.tube([[-16.2, 30.5, i * 4.6], [16.2, 30.5, i * 4.6]], 0.12, 4, 'orb');
      k.box(0, 0, 32.4, 36.8, 0, 1.4, 'granite'); k.flood = null; k.box(0, 0, 33.4, 38, 30.5, 33.2, 'amPale', { plain: true, top: 'gravel', under: true });

      [[-412.5, -2659, 99.5, 11, 28], [-501, -2696, 11, 28, 28], [-328, -2696, 12, 28, 28], [-328, -2801, 12, 26, 28], [-330, -2748, 21, 22, 33], [-420, -2718, 74, 48, 24], [-414, -2798.6, 27, 20.5, 4.6], [-469, -2797, 12.4, 18, 24], [-365.8, -2801, 16.2, 18.4, 30], [-414.8, -2640, 7, 3.6, 4.4], [-416, -2647, 16, 3, 11], [-518.3, -2644.8, 5, 5, 36], [-313.2, -2644.8, 5, 5, 36], [-437.3, -2642.4, 4.2, 4.2, 27], [-395.3, -2642.4, 4.2, 4.2, 27]].forEach(function (q) { k.solid(q[0], q[1], q[2], q[3], 0, q[4]); });
    },
    detail: function (k) { k.at(-304.9, -2748.8, PI / 2); k.flood = ['#ffeccc', 0.65, 0.35, 0, 34]; k.row(COL, 1.7, 1, 3.6, 22.4, 'amRom', { order: 1, n: 18 });
      // in the arch: a screen of bronze and glass over three doors, a banner in its head; windows with gables and round shields between the columns
      k.wall(6.6, -3.9, -6.6, -3.9, 3.6, 16.6, 'amGate', { fl: 5 }); k.box(0, -3.7, 13.2, 0.4, 8, 8.6, 'bronze', { plain: true, under: true }); [-4, 0, 4].forEach(function (x) { k.quad([x - 1.4, 3.65, -3.6], [x + 1.4, 3.65, -3.6], [x + 1.4, 7.6, -3.6], [x - 1.4, 7.6, -3.6], 'door'); }); var A = [[-6.6, 15.2, -0.7], [6.6, 15.2, -0.7]], i; for (i = 1; i < 12; i++) A.push([Math.cos(i * PI / 12) * 6.6, 15.2 + Math.sin(i * PI / 12) * 6.6, -0.7]); k.poly(A, 'amBan', { n: [0, 0, 1] });
      k.box(0, 0.4, 1.7, 1, 21.2, 23.2, 'amRom', { plain: true, under: true });
      [-12.4, 12.4].forEach(function (x) { [-1, 1].forEach(function (d) { k.box(x + d * 1.6, 0.25, 0.55, 0.5, 4.8, 10.8, 'amRom', { plain: true }); }); k.box(x, 0.35, 4.4, 0.8, 10.8, 11.5, 'amRom', { plain: true, under: true }); k.pediment(x, 11.5, 0, 4.4, 1.1, 0.7, 'amRom'); k.box(x, 0.3, 4, 0.6, 4.6, 5.2, 'amRom', { plain: true, under: true }); var R = []; for (i = 0; i < 17; i++) R.push([x + Math.cos(i * PI / 8) * 1.35, 17 + Math.sin(i * PI / 8) * 1.35, 0.05]); k.tube(R, 0.16, 5, 'amRom'); }); k.flood = null;
      // dormers in the red roofs, a taller one with a gable among them
      var dor = function (x, z, yaw, big) { k.at(x, z, yaw); var h = big ? 5 : 3; k.box(0, -1.6, big ? 2.6 : 2, 3.4, 24.5, 24.5 + h, 'castleP', { plain: true }); k.quad([-0.7, 25.2, 0.12], [0.7, 25.2, 0.12], [0.7, 24.2 + h, 0.12], [-0.7, 24.2 + h, 0.12], 'winBig'); var q = big ? 1.5 : 1.2, y = 24.4 + h; k.poly([[-q, y, 0.14], [q, y, 0.14], [0, y + 1.3, 0.14]], 'castleP', { n: [0, 0, 1] }); k.quad([q, y, 0.3], [q, y, -3.6], [0, y + 1.4, -3.6], [0, y + 1.4, 0.3], 'castleR'); k.quad([-q, y, -3.6], [-q, y, 0.3], [0, y + 1.4, 0.3], [0, y + 1.4, -3.6], 'castleR'); };
      [-481.5, -475.8, -470.1, -464.4, -458.7, -453, -447.3].forEach(function (x, i) { dor(x, -2650.2, 0, i === 1 || i === 5); dor(x + 99.6 - 4, -2650.2, 0, i === 1 || i === 5); }); [-2717, -2711.4, -2705.8, -2700.2, -2694.6, -2689, -2683.4, -2677.8].forEach(function (z, i) { dor(-511.4, z, -PI / 2, i === 2 || i === 6); }); k.at(); }
  });

  // ------------------------------------------------------------------ the lantern at Hudson Yards: ours, a twist of bronze bars with a stair round its heart
  S('bronzeL', { kind: 0, tex: 'stucco', wall: '#9a6a43', metal: 0.7, rough: 0.35, grit: 0.4 });
  // A honeycomb of stairs, open to the sky: every landing sends a flight up to either side, and the next ring takes them half a step on. Copper outside and
  // underneath, pale stone underfoot, wider at the top than at the foot. Our own plan (six sides, fourteen rings), not the real one's
  S('hiveC', { kind: 0, tex: 'stucco', wall: '#a5826a', rough: 0.3, metal: 0.85, grit: 0.25 }); S('hiveI', { kind: 0, tex: 'stucco', wall: '#3b3e44', rough: 0.5, metal: 0.2, grit: 0.3 });
  L.add('hudsonLantern', {
    x: -1005, z: 1077, near: 200, high: 50, cut: [[-1007.3, 1079.3, 3], [-993.4, 1097.1, 1]],
    shell: function (k) {
      var N = 6, M = 14, H = 3.1, W = 2.5, cx = -1005, cz = 1077.5, l, i, q, R = function (y) { return 9.4 + 12.2 * Math.pow(y / (M * H), 1.35); };
      // a point on the ring at height y: a round the middle, d metres in from its outer edge
      function at(a, y, d) { var r = R(y) - d; return [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r]; }
      function up(p, h) { return [p[0], p[1] + h, p[2]]; }
      // a length of walk from angle a to b, climbing from y to z: its underside, both cheeks inside and out, the floor
      function piece(a, b, y, z) {
        var o0 = at(a, y, 0), o1 = at(b, z, 0), i0 = at(a, y, W), i1 = at(b, z, W), t = 0.32, h = 1.3, m = (a + b) / 2, n = [Math.sin(m), -0.25, Math.cos(m)], v = [-n[0], 0.25, -n[2]], f = [-(z - y) * Math.cos(m), Math.hypot(o1[0] - o0[0], o1[2] - o0[2]), (z - y) * Math.sin(m)]; if (b < a) f = [-f[0], f[1], -f[2]];
        F(k, [o0, o1, i1, i0], 'hiveC', [-f[0], -f[1], -f[2]]); F(k, [up(o0, t), up(o1, t), up(i1, t), up(i0, t)], 'granite', f);
        F(k, [o0, o1, up(o1, h), up(o0, h)], 'hiveC', n); F(k, [up(o0, t), up(o1, t), up(o1, h), up(o0, h)], 'hiveI', v); F(k, [i0, i1, up(i1, h), up(i0, h)], 'hiveC', v); F(k, [up(i0, t), up(i1, t), up(i1, h), up(i0, h)], 'hiveI', n);
      }
      k.flood = ['#ffc98a', 0.3, 0.8, 0, M * H];
      for (l = 0; l <= M; l++) for (i = 0; i < N; i++) {
        var y = l * H, r = R(y) - W / 2, a = (i + (l % 2) / 2) * PI * 2 / N, half = PI / N, land = Math.max(0.75, (half * r - 5.4) / 2) / r; if (l) piece(a - land, a + land, y, y); if (l === M) continue;
        var r1 = R(y + H) - W / 2, land1 = Math.max(0.75, (half * r1 - 5.4) / 2) / r1; for (q = -1; q < 2; q += 2) { piece(a + q * land, a + q * (half - land1), y, y + H); if (!l) { var c = at(a + q * (land + half - land1) / 2, 0, W / 2); k.solid(c[0], c[2], 1.6, 1.3, 0, 3.4, a + q * half / 2); } }
        if (l > 1) { c = at(a, y, W / 2); k.solid(c[0], c[2], Math.max(1.5, land * r), 1.3, y, y + 1.3, a); }
      }
      // the lift: a glass stalk that leans out with the wall
      k.tube([at(0.26, 0, 3.6), at(0.26, M * H * 0.5, 3.6), at(0.26, M * H + 1.5, 3.6)], 1.0, 8, 'haleLobby', { win: true }); k.flood = null;
    }
  });
  function F(k, P, s, n) { var u = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], v = [P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]], d = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; if (d < 0) P = [P[1], P[0], P[3], P[2]]; k.quad(P[0], P[1], P[2], P[3], s, { plain: true }); }

  // ------------------------------------------------------------------ the carrier at its pier: ours, a grey ship from the nineteen-forties. Her deck is the City's outline: bow to the avenue, the
  // slanting deck out over the pier (north), so the island stands on the south side; a white hall on the stern, a submarine across the pier, a needle-nosed airliner at its end
  S('navy', { kind: 0, tex: 'stucco', wall: '#83868a', rough: 0.6, jw: 7, jh: 2.6 }); S('navyP', { jw: 0, jh: 0 }, 'navy'); S('navyD', { kind: 0, tex: 'tar', wall: '#5a5f62', rough: 0.85 }); S('navyW', { kind: 0, tex: 'stucco', wall: '#d2d4d2', rough: 0.8 }); S('navyG', { kind: 1, bay: 1.6, fh: 2.8, w: 0.9, h: 0.8, sill: 1.2, n: 1, dep: 0.1, px: 1, py: 1, bl: 0, e: 0.4, lit: 1.5 }, 'navyP');
  S('navyK', { kind: 0, tex: 'stucco', wall: '#23272a', rough: 0.8 }); S('navyH', { kind: 2, bay: 0, fh: 3.4, h: 0.25, mw: 0, wall: '#d9dcdc', sp: '#aab0b2', tex: 'stucco', rough: 0.55 }); S('navyV', { kind: 1, bay: 3, fh: 5, w: 2.85, h: 4.6, sill: 0.1, n: 1, dep: 0.1, px: 1, py: 2, fr: 0.05, bl: 0, lit: 2, e: 0, tex: 'stucco', wall: '#c9cdcf', mu: '#c9cdcf' });
  function jet(k, x, y, z, yaw, s, l) {
    var c = Math.cos(yaw), q = Math.sin(yaw), p = function (a, b, d) { return [x + (a * c + d * q) * l, y + b * l, z + (-a * q + d * c) * l]; }; k.tube([p(0, 0.2, 1), p(0, 0.21, 0.72), p(0, 0.23, 0.3), p(0, 0.23, -0.4), p(0, 0.24, -0.85)], [0.02 * l, 0.07 * l, 0.1 * l, 0.1 * l, 0.06 * l], 9, s); k.tube([p(0, 0.27, 0.62), p(0, 0.34, 0.4), p(0, 0.31, 0.1)], [0.03 * l, 0.055 * l, 0.03 * l], 7, 'sash');
    [1, -1].forEach(function (m) { k.leaf([p(m * 0.07, 0.2, 0.25), p(m * 0.68, 0.18, -0.32), p(m * 0.68, 0.18, -0.5), p(m * 0.07, 0.2, -0.38)], s); k.leaf([p(m * 0.05, 0.24, -0.6), p(m * 0.3, 0.24, -0.82), p(m * 0.3, 0.24, -0.92), p(m * 0.05, 0.24, -0.84)], s); k.tube([p(m * 0.17, 0.2, -0.05), p(m * 0.17, 0, -0.05)], 0.012 * l, 4, 'steel'); }); k.leaf([p(0, 0.3, -0.45), p(0, 0.56, -0.8), p(0, 0.56, -0.94), p(0, 0.28, -0.86)], s); k.tube([p(0, 0.2, 0.55), p(0, 0, 0.55)], 0.012 * l, 4, 'steel');
  }
  var DECK = [19, -93, 12, -136, 6, -135, -8, -131, -16, -129, -16, -58, -14, -10, -19, 14, -17, 33, -15, 134, 15, 136, 20, 25, 29, 25, 28, -19, 26, -50];
  L.add('carrier', {
    x: -1500, z: -38, near: 320, high: 60, cut: [[-1554.7, -31.7, 4], [-1607.4, -66.4, 2], [-1381.2, -66.6, 3]],
    shell: function (k) {
      k.at(-1500, -38, PI / 2, -1.9); var A = [], B = [], C = [], i, j, l = 266, N = 18, D = []; for (i = 0; i <= N; i++) { var t = -1 + 2 * i / N, z = t * l / 2, w = 14 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), t > 0 ? 2.6 : 7)), 0.62) + 0.3, f = t > 0.75 ? (t - 0.75) * 24 : 0, up = Math.max(w + 0.8, t > 0.6 ? 11.5 : 0); A.push([[-w * 0.94, -0.5, z - f], [-w, 5, z - f * 0.6], [-up, 14.6, z]]); B.push(A[i].map(function (p) { return [-p[0], p[1], p[2]]; })); }
      k.loft(A, 'navy', { flip: true }); k.loft(B, 'navy'); k.quad([-11.5, 14.6, 133], [11.5, 14.6, 133], [15, 17.3, 136], [-15, 17.3, 134], 'navyP', { plain: true }); k.poly([[-11.5, 14.6, 133], [-0.3, 5, 129.4], [0.3, 5, 129.4], [11.5, 14.6, 133]], 'navy', { n: [0, -0.3, 1] });
      D = L.wound(DECK); k.prism(D, 15.4, 17.4, 'navyP'); k.cap(D, 15.4, 'navyP', { down: true }); k.cap(D, 17.4, 'navyD');
      for (i = 0; i < 14; i++) k.quad([-0.35, 17.45, -44 + i * 13], [0.35, 17.45, -44 + i * 13], [0.35, 17.45, -50 + i * 13], [-0.35, 17.45, -50 + i * 13], 'navyW'); k.quad([22.5, 17.45, 22], [23, 17.45, 22], [10.5, 17.45, -52], [10, 17.45, -52], 'navyW'); k.quad([28, 17.45, 22], [28.5, 17.45, 22], [23.5, 17.45, -48], [23, 17.45, -48], 'navyW');
      // the island on the south side, its funnel, the mast
      k.box(-15.4, 10, 7, 40, 17.4, 24, 'navyG'); k.box(-15.4, 14, 6, 26, 24, 29, 'navyG'); k.box(-15.2, 20, 6.6, 10, 29, 33.4, 'navyG'); k.box(-15.4, 0, 5, 12, 24, 38, 'navyP'); k.lathe(-15.4, 0, [[2.4, 38], [2.4, 40], [1.9, 40], [1.9, 37]], 12, 'navyD', { sq: 2 }); k.tube([[-15.4, 33, 16], [-15.4, 62, 16]], [0.5, 0.18], 6, 'navyP'); k.box(-15.4, 16, 9, 0.5, 45, 45.6, 'navyP', { under: true }); k.box(-15.4, 16, 6, 0.5, 52, 52.5, 'navyP', { under: true }); k.box(-15.4, 16, 3.4, 1, 47, 50.4, 'navyD'); k.lathe(-15.4, 8, [[0.8, 33], [1.6, 35.2], [1.6, 36.4], [0, 36.6]], 10, 'navyW');
      // the white hall over the stern, a vault of cloth
      for (i = 0; i <= 5; i++) { z = -127 + i * 14; var R = []; for (j = 0; j <= 12; j++) { var a = j / 12 * PI; R.push([1.5 + Math.cos(a) * 13, 17.4 + Math.pow(Math.sin(a), 0.7) * 15, z]); } C.push(R); } k.loft(C, 'navyH'); [0, 5].forEach(function (q) { k.poly(q ? C[q] : C[q].slice().reverse(), 'navyH', { n: [0, 0, q ? 1 : -1] }); });
      // the welcome hall of glass at the head of the pier, two stair towers up to the deck
      k.at(); k.prism([-1409, -83, -1365, -83, -1365, -65, -1377, -65, -1377, -57, -1409, -57], 0, 10, 'navyV', { fl: 2 }); k.box(-1387, -74.4, 47, 20, 10, 10.9, 'navyW', { plain: true, under: true }); k.box(-1393.2, -60.4, 34.6, 8, 10, 10.9, 'navyW', { plain: true, under: true }); [-1440, -1568].forEach(function (x) { k.box(x, -73, 9, 6, 0, 19.6, 'navyV'); k.box(x, -73, 9.8, 6.8, 19.6, 20.2, 'navyW', { plain: true, under: true }); k.box(x, -64, 2.6, 18, 15.5, 15.9, 'navyP', { plain: true, under: true }); k.solid(x, -73, 4.5, 3, 0, 19); });
      k.solid(-1500, -38, 133, 13, -3, 15.5); k.solid(-1490, -22.6, 20, 3.5, 15, 27); k.solid(-1592, -39.5, 35, 13, 15, 30); k.solid(-1387, -74, 22, 9, 0, 10); k.solid(-1393, -61, 16, 4, 0, 10);
      sub(k); liner(k);
    },
    detail: function (k) {
      var q, i; k.at(-1500, -38, PI / 2, -1.9); [[12, 78, -2.6, 16], [13, 56, -2.6, 16], [17, 12, -2.6, 16], [18, -10, -2.7, 17], [17, -32, -2.6, 16], [-9, 100, 2.5, 15], [-9, 78, 2.5, 15], [-8, 54, 2.6, 15], [-8, -34, 2.6, 16]].forEach(function (j, i) { jet(k, j[0], 17.4, j[1], j[2], i % 3 === 1 ? 'navyW' : 'orb', j[3] / 2); });
      // open doors of the hangar along both sides, gun tubs below the deck's edge, boats' booms, the anchors
      for (q = -1; q < 2; q += 2) for (i = 0; i < 9; i++) { var z = -84 + i * 18; k.quad(q < 0 ? [-14.95, 7.6, z] : [14.95, 7.6, z + 11], q < 0 ? [-14.95, 7.6, z + 11] : [14.95, 7.6, z], q < 0 ? [-15.35, 13, z + 11] : [15.35, 13, z], q < 0 ? [-15.35, 13, z] : [15.35, 13, z + 11], i % 3 === 1 ? 'navyG' : 'navyK', { plain: true }); if (i % 2) { k.box(q * 16.4, z + 14, 3.2, 6, 11.4, 12.6, 'navyP', { plain: true, under: true }); k.lathe(q * 16.6, z + 14, [[1.1, 12.6], [1.1, 13.4], [0, 13.8]], 8, 'navyP'); k.tube([[q * 16.8, 13.3, z + 14], [q * 18.9, 14.6, z + 14.6]], 0.12, 5, 'navyK'); } }
      for (q = -1; q < 2; q += 2) { k.box(q * 5.2, 126.5, 0.7, 1.2, 9.4, 12, 'navyK'); k.box(q * 5.2, 127, 0.8, 3, 9, 9.6, 'navyK'); }
      for (i = 0; i < DECK.length; i += 2) { var x0 = DECK[i], z0 = DECK[i + 1], x1 = DECK[(i + 2) % DECK.length], z1 = DECK[(i + 3) % DECK.length], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 5.5)), m; for (m = 0; m < n; m++) k.tube([[x0 + (x1 - x0) * m / n, 17.4, z0 + (z1 - z0) * m / n], [x0 + (x1 - x0) * m / n, 18.5, z0 + (z1 - z0) * m / n]], 0.04, 3, 'steel'); k.tube([[x0, 18.45, z0], [x1, 18.45, z1]], 0.035, 3, 'steel'); }
    }
  });
  // a submarine of the fifties: a black whale with two humps for its missiles and a tall fin; and a white airliner with one long curved wing
  function sub(k) {
    k.at(-1470, -108, PI / 2, -1.9); var R = [], i, j; for (i = 0; i <= 14; i++) { var t = i / 14 * 2 - 1, r = 4.1 * Math.pow(1 - Math.pow(Math.abs(t), 3.2), 0.6) + 0.05, P = []; for (j = 0; j <= 8; j++) { var a = j / 8 * PI; P.push([Math.cos(a) * r, -0.6 + Math.sin(a) * r * 0.75, t * 47]); } R.push(P); } k.loft(R, 'navyK'); k.box(0, 0, 4.6, 78, 1.6, 3.1, 'navyK', { plain: true });
    [-1.7, 1.7].forEach(function (x) { k.tube([[x, 3.4, 37], [x, 3.9, 32], [x, 4.1, 14], [x, 3.2, 9]], [0.5, 1.6, 1.7, 0.4], 9, 'navyK'); }); k.box(0, -1, 2.2, 11, 3.1, 9.4, 'navyK', { plain: true }); k.tube([[0, 9.4, 0], [0, 14, 0]], 0.16, 5, 'steel'); k.tube([[0, 9.4, -2.4], [0, 12.6, -2.4]], 0.22, 5, 'steel'); k.at(); k.solid(-1470, -108, 46, 4, -3, 1.2);
  }
  function liner(k) {
    k.at(-1606, -82, -PI / 2); k.tube([[0, 4.2, 31], [0, 4.7, 26], [0, 5.1, 20], [0, 5.2, 8], [0, 5.2, -14], [0, 5.5, -24], [0, 5.9, -31]], [0.08, 0.75, 1.35, 1.45, 1.45, 1, 0.1], 12, 'navyW'); var W = [[1.2, 17], [2.4, 8], [4.6, 0], [8.4, -8], [12.6, -16], [12.8, -18.6], [1.2, -21]];
    [1, -1].forEach(function (m) { k.leaf(W.map(function (p) { return [m * p[0], 4.4, p[1]]; }), 'navyW'); k.box(m * 5.6, -15.5, 2.9, 9, 2.8, 4.3, 'navyP', { plain: true, under: true }); k.tube([[m * 3.6, 4.4, -9], [m * 3.6, 0.5, -9]], 0.2, 5, 'steel'); k.box(m * 3.6, -9, 0.7, 1.9, 0, 1, 'navyK', { plain: true }); }); k.leaf([[0, 6, -14], [0, 11.8, -24.5], [0, 11.8, -27], [0, 6, -28]], 'navyW'); k.tube([[0, 4, 14], [0, 0.4, 14]], 0.16, 5, 'steel'); k.box(0, 14, 0.5, 0.9, 0, 0.8, 'navyK', { plain: true }); k.at(); k.solid(-1606, -82, 26, 1.5, 3.4, 6.8);
  }

  // ------------------------------------------------------------------ the High Line: the old freight railway, nine metres up, now a garden
  var HL = [-878.0, 1268.3, -883.7, 1250.5, -887.5, 1241.9, -897.2, 1225.8, -907.4, 1213.9, -915.6, 1206.6, -938.9, 1189.7, -963.3, 1189.7, -943.6, 1199.7, -926.7, 1210.3, -918.7, 1216.2, -906.1, 1229.5, -900.8, 1236.9, -892.1, 1253.0, -884.4, 1282.3, -884.7, 1572.9, -880.9, 1598.8, -880.3, 1739.5, -880.8, 1847.2, -880.0, 2056.1, -877.2, 2072.4, -876.6, 2150.1, -871.7, 2177.0, -862.4, 2198.7, -834.0, 2230.2, -824.4, 2244.9, -814.8, 2259.8, -809.2, 2272.0, -807.3, 2277.7, -814.5, 2282.2, -814.7, 2297.7, -810.0, 2297.6, -810.1, 2355.5, -809.7, 2412.2, -796.9, 2442.6, -773.6, 2503.3, -734.6, 2616.8, -728.0, 2639.1, -686.1, 2726.0, -672.6, 2718.6, -712.1, 2633.8, -765.4, 2472.7, -779.1, 2445.2, -790.1, 2411.7, -793.3, 2383.5, -793.3, 2362.3, -787.9, 2362.3, -788.6, 2297.5, -790.9, 2278.5, -801.1, 2257.2, -801.6, 2246.0, -806.7, 2245.7, -814.0, 2239.4, -827.8, 2224.0, -840.5, 2205.2, -852.6, 2186.1, -862.1, 2164.5, -865.5, 2149.8, -866.7, 2130.2, -867.5, 2077.0, -871.1, 2050.9, -872.0, 1981.0, -871.0, 1774.7, -872.8, 1598.7, -871.4, 1590.5, -870.0, 1526.0, -872.5, 1518.6, -872.2, 1496.7, -874.7, 1485.5, -875.1, 1286.4];
  // its middle and half width, a point every so often from 34th Street down (for beds, posts and the people who walk there)
  L.highLine = [[-951, 1194, 5], [-916, 1211, 5], [-899, 1232, 5], [-885, 1260, 5], [-879.7, 1284, 4.8], [-879.5, 1485, 4.9], [-878, 1530, 6.5], [-877.5, 1575, 6.3], [-876.5, 1600, 4.2], [-876, 1740, 4.4], [-876, 1980, 4.6], [-875.5, 2052, 4.4], [-872, 2085, 4.6], [-871, 2145, 5], [-866, 2176, 5], [-857, 2193, 6], [-842, 2212, 6], [-829, 2228, 6], [-815, 2247, 6.6], [-806, 2262, 6.4], [-801, 2284, 8], [-800.5, 2300, 10], [-799.5, 2356, 10], [-801.5, 2384, 8.4], [-800, 2412, 9.6], [-788, 2444, 9.4], [-769.5, 2488, 7.6], [-752, 2538, 7.4], [-723, 2625, 8], [-712, 2653, 8], [-680, 2721, 7.6]];
  S('rail', { kind: 0, tex: 'stucco', wall: '#3d423f', rough: 0.6 }); S('walk', { kind: 2, bay: 0, fh: 0.32, h: 0.02, mw: 0, wall: '#8f8d88', sp: '#4f4d4a', tex: 'concrete', rough: 0.85 }); ['#5d7338', '#7c8747', '#8c7c4c', '#6b5d7c', '#4b6233'].forEach(function (c, i) { S('plant' + i, { kind: 0, tex: 'stucco', wall: c, rough: 1, grit: 0.9 }); });
  var HY = 8.9;
  L.add('highLine', {
    x: -850, z: 1950, near: 400, high: 60,
    shell: function (k) {
      var P = L.wound(HL), n = P.length / 2, H = L.highLine, i, j; k.prism(P, HY - 1.7, HY + 0.1, 'rail'); k.cap(P, HY, 'walk'); k.cap(P, HY - 1.7, 'rail', { down: true });
      for (i = 0; i + 1 < H.length; i++) { var a = H[i], b = H[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), m = Math.max(1, Math.round(l / 14)), yaw = Math.atan2(dx, dz); for (j = 0; j < m; j++) { var t = (j + 0.5) / m, w = a[2] + (b[2] - a[2]) * t - 0.8, x = a[0] + dx * t, z = a[1] + dz * t; [-1, 1].forEach(function (q) { k.box(x + Math.cos(yaw) * q * w, z - Math.sin(yaw) * q * w, 0.5, 0.5, 0, HY - 1.7, 'rail', { yaw: yaw, plain: true, top: null }); }); }
        k.solids.push({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, hx: (a[2] + b[2]) / 2, hz: l / 2 + 1.5, y0: HY - 1.7, y1: HY, yaw: yaw, mat: 'stone', deck: true }); }
    }
  });
  (function () {
    var F = []; for (var p = 0; p < 96; p++) (function (p) { F.push(function (k) {   // the rails, the beds with their grasses, benches; an eighth of it at a time
        var H = L.highLine, i, j, s = 0, tot = 0, r = p * 977 + 5, rnd = function () { r = (r * 16807) % 2147483647; return r / 2147483647; }; for (i = 0; i + 1 < H.length; i++) tot += Math.hypot(H[i + 1][0] - H[i][0], H[i + 1][1] - H[i][1]);
        for (i = 0; i + 1 < H.length; i++) {
          var a = H[i], b = H[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), m = Math.max(1, Math.round(l / 6)), ux = dx / l, uz = dz / l, yaw = Math.atan2(dx, dz);
          for (j = 0; j < m; j++) { var d = s + (j + 0.5) * l / m; if (Math.floor(d / tot * 96) !== p) continue; var t = (j + 0.5) / m, w = a[2] + (b[2] - a[2]) * t, x = a[0] + dx * t, z = a[1] + dz * t, sw = Math.sin(d / 37) * (w - 3.6) * 0.6;
            [-1, 1].forEach(function (q) { var e = w - 0.35, ww = q > 0 ? w - 0.9 - (sw + 1.7) : w - 0.9 + (sw - 1.7), c = q > 0 ? sw + 1.7 + ww / 2 : sw - 1.7 - ww / 2, X = x + uz * c, Z = z - ux * c; k.at(x + uz * q * e, z - ux * q * e, yaw); k.box(0, 0, 0.06, l / m, HY + 1.0, HY + 1.07, 'rail'); k.box(0, 0, 0.05, l / m, HY + 0.5, HY + 0.54, 'rail'); k.box(0, 0, 0.07, 0.07, HY, HY + 1, 'rail'); k.at(); if (ww < 0.5) return; k.box(X, Z, ww, l / m + 0.02, HY, HY + 0.22, 'granite', { yaw: yaw, top: 'plant4' });
              for (var g = 0; g < 6; g++) { var u = (rnd() - 0.5) * ww * 0.85, v = (rnd() - 0.5) * l / m, gx = X + uz * u + ux * v, gz = Z - ux * u + uz * v, h = 0.4 + rnd() * 0.8, st = 'plant' + (rnd() * 5 | 0), R = 0.22 + rnd() * 0.3; if (rnd() < 0.05) { k.tube([[gx, HY, gz], [gx + 0.15, HY + 2.4, gz]], [0.06, 0.04], 4, 'spar'); for (var c3 = 0; c3 < 40; c3++) { var a3 = rnd() * 6.283, e3 = rnd() * 2 - 1, r3 = Math.sqrt(1 - e3 * e3) * 1.15, q3 = [gx + Math.sin(a3) * r3, HY + 3 + e3 * 1.1, gz + Math.cos(a3) * r3], d3 = rnd() * 6.283, w3 = 0.3; k.leaf([[q3[0] - Math.sin(d3) * w3, q3[1] - 0.1, q3[2] - Math.cos(d3) * w3], [q3[0] + Math.cos(d3) * w3 * 0.6, q3[1], q3[2] - Math.sin(d3) * w3 * 0.6], [q3[0] + Math.sin(d3) * w3, q3[1] + 0.2, q3[2] + Math.cos(d3) * w3], [q3[0] - Math.cos(d3) * w3 * 0.6, q3[1] + 0.05, q3[2] + Math.sin(d3) * w3 * 0.6]], c3 % 3 ? 'plant0' : 'plant4'); } } else for (var c2 = 0; c2 < 9; c2++) { var an = rnd() * 6.283, le = h * (0.7 + rnd() * 0.6), rr = R * (0.5 + rnd()), bx = gx + (rnd() - 0.5) * R, bz = gz + (rnd() - 0.5) * R, sx = Math.cos(an) * 0.035, sz = -Math.sin(an) * 0.035, m1 = [bx + Math.sin(an) * rr * 0.4, HY + 0.2 + le * 0.7, bz + Math.cos(an) * rr * 0.4], tp = [bx + Math.sin(an) * rr * 1.25, HY + 0.2 + le * 0.95, bz + Math.cos(an) * rr * 1.25]; k.leaf([[bx - sx, HY + 0.2, bz - sz], [bx + sx, HY + 0.2, bz + sz], [m1[0] + sx, m1[1], m1[2] + sz], tp, [m1[0] - sx, m1[1], m1[2] - sz]], st); } } });
            if (j % 4 === 1) { k.at(x + uz * (sw + 1.35), z - ux * (sw + 1.35), yaw); k.box(0, 0, 0.55, 2.4, HY + 0.36, HY + 0.46, 'spar', { under: true }); k.box(0, -0.9, 0.4, 0.12, HY, HY + 0.36, 'rail'); k.box(0, 0.9, 0.4, 0.12, HY, HY + 0.36, 'rail'); k.at(); } }
          s += l;
        } }); })(p);
    var H = L.highLine, tot = 0, i; for (i = 0; i + 1 < H.length; i++) tot += Math.hypot(H[i + 1][0] - H[i][0], H[i + 1][1] - H[i][1]);
    for (var p = 0; p < 16; p++) (function (f, p) { var d = (p + 0.5) / 16 * tot, i = 0, l; for (; i + 2 < H.length; i++) { l = Math.hypot(H[i + 1][0] - H[i][0], H[i + 1][1] - H[i][1]); if (d < l) break; d -= l; } d /= l; L.add('highLine' + p, { x: H[i][0] + (H[i + 1][0] - H[i][0]) * d, z: H[i][1] + (H[i + 1][1] - H[i][1]) * d, near: 150, high: 80, shell: function () {}, detail: f }); })(F.slice(p * 6, p * 6 + 6), p);
  })();
})();
