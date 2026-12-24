/*
 * Madison Square Garden: the round arena over the station, Seventh to Eighth Avenue, 31st to 33rd Street.
 *
 * Every measure is from the City's laser scan of 2017 (tools/photos/scan.py): the drum's wall stands 65 m from the middle and is 41.9 m high, the white
 * ring over it 46.7 m, the roof hangs inside it like a shallow dish. What it is made of was read off two open photos from Eighth Avenue and 33rd Street,
 * one by day and one by night (credits/landmarks.md): 48 slabs of brown ribbed concrete, a pale slot between each two, a glass tower with the escalators in
 * it on every diagonal, a big board on each. At night the slots and the ring glow blue and the escalator towers are lit from top to bottom.
 *
 * Angles here are like a compass laid on the game's map: 0 is uptown, 90 east, 180 downtown, 270 Eighth Avenue.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, PI = Math.PI, RAD = PI / 180, P0 = { plain: true };
  var X = -185.3, Z = 1041.05, R = 65, TOP = 41.9, N = 48, STEP = 360 / N, SLOT = 0.56;   // SLOT: half a slot's width in degrees
  function at(a, r) { return [X + Math.sin(a * RAD) * r, Z - Math.cos(a * RAD) * r]; }
  function arc(a0, a1, n, r) { var P = [], i, p; for (i = 0; i <= n; i++) { p = at(a0 + (a1 - a0) * i / n, r); P.push(p[0], p[1]); } return P; }
  function ringPart(a0, a1, n, r0, r1) { return L.wound(arc(a0, a1, n, r1).concat(arc(a1, a0, n, r0))); }
  // walls along a line of points that runs clockwise: their outside is the drum's outside
  function along(k, P, y0, y1, s, o) { for (var i = 0; i + 3 < P.length; i += 2) k.wall(P[i], P[i + 1], P[i + 2], P[i + 3], y0, y1, s, o || {}); }
  // from here on u goes to the right and w to the street, for one who stands before the drum at this angle
  function face(k, a, r, y) { var p = at(a, r); return k.at(p[0], p[1], PI - a * RAD, y || 0); }
  function near(a, b) { return Math.abs((a - b + 540) % 360 - 180); }
  // how high the buildings before the wall reach: the drum begins there
  function foot(a) { if (near(a, 90) < 28) return near(a, 90) > 22 ? 99 : 36.8; if (near(a, 270) < 34) return near(a, 270) > 18 ? 28.2 : 23.4; if (near((a + 360) % 90, 45) < 4) return 99; return 4.2; }

  S('mgRib', { kind: 2, bay: 1.45, fh: 3.14, w: 1, h: 0.05, mw: 0.17, tex: 'concrete', wall: '#9b856d', sp: '#66574a', mu: '#c0b199', jw: 0.29, jh: 3.14, rough: 0.9, grit: 0.7, e: 0 });
  S('mgPale', { kind: 0, tex: 'concrete', wall: '#b9ad99', rough: 0.85, grit: 0.7, e: 0 }); S('mgBeige', { kind: 0, tex: 'concrete', wall: '#a79c8c', jw: 3, jh: 1.6, rough: 0.85, grit: 0.7, e: 0 });
  S('mgSlot', { kind: 4, tex: 'concrete', sp: '#a89d8c', wall: '#0096f6', glow: 1.1, jh: 1.57, e: 0 }); S('mgHalo', { kind: 4, tex: 'stucco', sp: '#d2d3ce', wall: '#00a0f8', glow: 1.5, grit: 0.3, e: 0 });
  S('mgWhite', { kind: 0, tex: 'stucco', wall: '#cdcec9', rough: 0.6, grit: 0.45, e: 0 }); S('mgDeck', { kind: 0, tex: 'concrete', wall: '#adaea9', rough: 0.85, grit: 0.6, e: 0 }); S('mgRoof', { kind: 0, tex: 'tar', wall: '#7b7871', rough: 0.9, grit: 0.9, e: 0 });
  S('mgDark', { kind: 0, tex: 'stucco', wall: '#2b2e32', rough: 0.45, metal: 0.3, grit: 0.35, e: 0 }); S('mgSteel', { kind: 0, tex: 'stucco', wall: '#6d7074', rough: 0.6, metal: 0.4, grit: 0.5, e: 0 });
  // the escalator towers: a floor every 4.75 m, three metres of glass and a dark band
  S('mgGlass', { kind: 1, bay: 3.17, fh: 4.75, w: 3.09, h: 3, sill: 1.72, n: 2, mw: 0.07, dep: 0.12, px: 1, py: 1, fr: 0.04, tex: 'stucco', wall: '#2e3237', sp: '#26292d', mu: '#1d1f22', gl: '#8d99a4', f0: 0.16, bl: 0, lit: 9, metal: 0.3, rough: 0.35, grit: 0.25, e: 0 });
  S('mgBand', { bay: 1.62, fh: 5.4, w: 1.57, h: 2.35, sill: 2.25, n: 1 }, 'mgGlass'); S('mgLobby', { bay: 2.3, fh: 7.2, w: 2.22, h: 6.7, sill: 0.15, n: 1, py: 2, gl: '#dfe8ea', f0: 0.08 }, 'mgGlass'); S('mgBase', { bay: 3.5, fh: 4.2, w: 3.2, h: 3.35, sill: 0.25, n: 2, gl: '#c9d2d5', lit: 5 }, 'mgGlass');
  S('mgDoor', { bay: 1.9, fh: 4.1, w: 1.82, h: 3.2, sill: 0.03, n: 2, mw: 0.06, py: 1, gl: '#e6ecec', f0: 0.06 }, 'mgGlass');
  S('mgWords', { kind: 4, tex: 'stucco', sp: '#e2dfd6', wall: '#fff0d6', glow: 1.9, grit: 0, e: 0 }); S('mgStairs', { kind: 4, tex: 'stucco', sp: '#5a5d60', wall: '#ffe2b4', glow: 1.5, grit: 0, e: 0 }); S('mgBlue', { kind: 0, tex: 'stucco', wall: '#3f6fa3', rough: 0.8, grit: 0.5, e: 0 }); S('mgBlueLit', { kind: 4, tex: 'stucco', sp: '#24517f', wall: '#1d6fd0', glow: 0.7, grit: 0, e: 0 });
  S('mgBan1', { kind: 0, tex: 'stucco', wall: '#1f4a86', rough: 0.85, grit: 0.4, e: 0 }); S('mgBan2', { kind: 0, tex: 'stucco', wall: '#c8641e', rough: 0.85, grit: 0.4, e: 0 }); S('mgInk', { kind: 0, tex: 'stucco', wall: '#efeadd', rough: 0.7, grit: 0.2, e: 0 }); S('mgHole', { kind: 0, tex: 'stucco', wall: '#0c0d0e', rough: 1, grit: 0, e: 0 });

  var TOWERS = [45, 135, 225, 315], FRONT = 72.6;
  // the glass tower on a diagonal: 19 m wide in front, a little wider where it meets the drum
  function tower(k, a) {
    var A = at(a, 63), ca = Math.cos(a * RAD), sa = Math.sin(a * RAD), F = at(a, FRONT), p = function (c, t) { return [c[0] + ca * t, c[1] + sa * t]; };   // t: to the left as seen from the street
    var q = [p(A, -11.2), p(F, -9.5), p(F, 9.5), p(A, 11.2)], P = L.wound([].concat.apply([], q));
    for (var i = 0; i < 3; i++) { k.wall(q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], 4.2, 37.9, 'mgGlass', { fl: 7, t: 0.45, v0: 4.2, n: i === 1 ? 6 : 3 }); k.wall(q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], 0, 4.2, 'mgDoor', { fl: 1 }); }
    k.cap(P, 37.9, 'mgDeck'); face(k, a, 67.6); k.box(0.6, 0, 16.5, 7, 37.9, 39.4, 'mgWhite', { top: 'mgDeck' }); k.hard(0, 0.2, 20, 9.6, 0, 37.9); k.at();
    // its board, 15 m by 14, stands out from the glass
    if (RP.Screens) { var l = p(F, 7.5), r = p(F, -7.5); RP.Screens.add([l[0], l[1], r[0], r[1]], 10.3, 24.1, { ads: a === 315 || a === 45 ? ['band', 'fizz', 'stiff', 'express', 'hush'] : ['band', 'goat', 'kerb', 'plunk', 'nimbus'], t: 10, off: 0.55, rim: 0.7, k: 1.05 }); }
  }

  L.add('garden', {   // (not local: from afar a red brick block stood in for it)
    x: -184, z: 1041, near: 210, high: 40, cut: [[-182.6, 1040.2, 3]],
    shell: function (k) {
      var i, a, p, q, f;
      for (i = 0; i < N; i++) {
        a = (i + 0.5) * STEP; f = Math.min(foot(a), foot(a + STEP));
        if (f < 60) { p = at(a + SLOT, R); q = at(a + STEP - SLOT, R); k.wall(p[0], p[1], q[0], q[1], f, TOP, 'mgRib', { n: 5, v0: 4.2 - 0.2, plain: false }); }
        f = foot(a); if (f < 60) { p = at(a - 2.9, R - 0.75); q = at(a + 2.9, R - 0.75); k.wall(p[0], p[1], q[0], q[1], f, TOP, 'mgSlot'); }
      }
      k.at(X, Z, 0);
      k.lathe(0, 0, [[R, TOP], [61.2, TOP]], N, 'mgDeck', { flat: true }); k.lathe(0, 0, [[61.2, TOP], [63.1, 45.8]], N, 'mgHalo'); k.lathe(0, 0, [[63.1, 45.8], [63.5, 45.85], [63.5, 46.7], [59.6, 46.3], [59.4, 41.2]], N, 'mgWhite');
      k.lathe(0, 0, [[59.4, 41.2], [48, 40.9]], 32, 'mgDeck'); k.lathe(0, 0, [[48, 40.9], [47.4, 43.9]], 32, 'mgWhite'); k.lathe(0, 0, [[47.4, 43.9], [27, 44.3], [8.3, 44.7]], 32, 'mgRoof'); k.lathe(0, 0, [[8.3, 44.7], [8.3, 40.2], [0, 40.2]], 16, 'mgDeck');
      // under the wall's edge the street floor stands back
      [118, -56].forEach(function (b) { k.lathe(0, 0, [[62.8, 0], [62.8, 4.2]], 15, 'mgBase', { a0: b * RAD, a1: (b + 118) * RAD, win: 3.5 * 37, flat: true }); k.lathe(0, 0, [[62.8, 4.2], [R, 4.2]], 15, 'mgPale', { a0: b * RAD, a1: (b + 118) * RAD }); }); k.at();
      TOWERS.forEach(function (t) { tower(k, t); });
      // toward Eighth Avenue: lounges behind dark glass that follow the drum, higher at both ends, and a low beige block with the main doors in its middle
      [[231.5, 252, 5, 28.3], [252, 288, 8, 23.4], [288, 308.5, 5, 28.3]].forEach(function (w) { var O = arc(w[0], w[1], w[2], 72.5); along(k, O, 0, 17.5, 'mgDark', P0); along(k, O, 17.5, w[3], 'mgBand', { fl: w[3] > 25 ? 2 : 1, v0: 17.5, t: w[3] > 25 ? 0 : 0.5 }); k.cap(ringPart(w[0], w[1], w[2], 64.6, 72.5), w[3], 'mgDeck'); });
      [[252, 64.7, 72.5], [288, 72.5, 64.7]].forEach(function (e) { var u = at(e[0], e[1]), v = at(e[0], e[2]); k.wall(u[0], u[1], v[0], v[1], 23.4, 28.3, 'mgDark', P0); });
      var B = [-259.4, 1004.7, -247.2, 1004.7, -247.2, 1077.2, -259.4, 1077.2]; k.prism(B, 0, 19.2, 'mgBeige', { plain: true, top: 'mgDeck' }); along(k, arc(257, 283, 8, 75.6), 0, 14.9, 'mgLobby', { fl: 2 }); k.cap(ringPart(257, 283, 8, 70, 75.6), 14.9, 'mgDeck');
      [[234.5, 241.5], [298.5, 305.5]].forEach(function (w, j) { var e = j ? 1 : 0, u = at(w[e], j ? 76.2 : 72), v = at(w[e], j ? 72 : 76.2); k.wall(u[0], u[1], v[0], v[1], 0, 7.9, 'mgDark', P0); along(k, arc(w[0], w[1], 2, 76.2), 0, 7.9, 'mgDark', P0); k.cap(ringPart(w[0], w[1], 2, 72, 76.2), 7.9, 'mgDeck'); });
      // toward the office tower on Seventh: back rooms along the drum, then a low wing between the two
      along(k, arc(67.4, 112.6, 9, 69.8), 13, 36.9, 'mgBeige', P0); k.cap(ringPart(67.4, 112.6, 9, 64.6, 69.8), 36.9, 'mgDeck');
      [64.9, 115.1].forEach(function (t) { face(k, t, 68.7); k.box(0, 0, 6.2, 9.4, 0, 45.1, 'mgBeige', { plain: true, top: 'mgDeck' }); k.hard(0, 0, 6.2, 9.4, 0, 45.1); }); k.at();
      k.box(-101.4, 1041.4, 36, 51, 0, 15.6, 'mgBeige', { plain: true, top: 'mgDeck' }); k.box(-101.5, 1041, 11, 22, 15.6, 19.6, 'mgSteel', { plain: true, top: 'mgDeck' }); k.solid(-101.4, 1041.4, 18, 25.5, 0, 15.6);
      // the boards at both ends of the beige block go round its corners
      if (RP.Screens) [[-251.8, 1004.7, -259, 1004.7], [-259.4, 1005.1, -259.4, 1012.6], [-259.4, 1069.3, -259.4, 1076.8], [-259, 1077.2, -251.8, 1077.2]].forEach(function (s, j) { RP.Screens.add(s, 12.6, 18.9, { ads: j < 2 ? ['band', 'tap', 'car', 'huff'] : ['band', 'air', 'coffee', 'tide'], t: 9, off: 0.3, rim: 0.4, seed: j < 2 ? 0.31 : 0.67 }); });
      for (i = 0; i < 12; i++) { k.solid(X, Z, 62.9 * Math.cos(PI / 24), 62.9 * Math.sin(PI / 24), 0, 4.2, i * PI / 12); k.solid(X, Z, R * Math.cos(PI / 24), R * Math.sin(PI / 24), 4.2, TOP, i * PI / 12); } for (i = 0; i < 6; i++) k.solid(X, Z, 47.4 * Math.cos(PI / 12), 47.4 * Math.sin(PI / 12), TOP, 44.2, i * PI / 6);
      k.solid(-253.3, 1040.95, 6.1, 36.25, 0, 19.2); [236, 242, 249, 256, 264, 272, 280, 284, 291, 298, 304].forEach(function (t) { var o = at(t, 68.5); k.solid(o[0], o[1], 5.2, 4, 0, near(t, 270) > 18 ? 28.3 : 23.4, PI - t * RAD); }); [240, 300].forEach(function (t) { var o = at(t, 74); k.solid(o[0], o[1], 3.6, 2.2, 0, 7.9, PI - t * RAD); }); [264, 270, 276].forEach(function (t) { var o = at(t, 73); k.solid(o[0], o[1], 4.2, 2.6, 0, 14.9, PI - t * RAD); });
      [72, 81, 90, 99, 108].forEach(function (t) { var o = at(t, 67); k.solid(o[0], o[1], 5.4, 2.8, 0, 36.9, PI - t * RAD); });
    },
    detail: [function (k) {
      // the slots' cheeks take the light, the slabs have a pale edge on top, the ring stands on brackets with a pair of cables at each
      var i, a, f, t;
      for (i = 0; i < N; i++) {
        a = (i + 0.5) * STEP; f = foot(a); if (f < 60) { face(k, a, R); t = R * SLOT * RAD; k.flood = ['#2a96ff', 2.6, 1.2, 2.6, 42]; k.quad([-t, f, 0], [-t, f, -0.75], [-t, TOP, -0.75], [-t, TOP, 0], 'mgPale'); k.quad([t, f, -0.75], [t, f, 0], [t, TOP, 0], [t, TOP, -0.75], 'mgPale'); k.flood = null; }
        face(k, a, R); k.box(0, -2.5, 1, 2, TOP, 42.5, 'mgDark', P0); [-1, 1].forEach(function (s) { k.tube([[s * 0.2, 42.5, -2], [s * 2.9, 45.6, -1.75]], 0.05, 3, 'mgSteel'); }); k.box(0, -1.6, 0.3, 0.45, 45.6, 47.1, 'mgWhite', P0);
        if (Math.min(foot(a), foot(a + STEP)) < 60) { face(k, a + STEP / 2, R - 0.1); k.box(0, -0.1, 7.2, 0.5, TOP - 0.36, TOP + 0.12, 'mgPale', { plain: true, under: true }); }
      }
      k.at();
    }, function (k) {
      // the roof: beams from the ring to the dish, the machines between them, the lid in the middle
      var i; for (i = 0; i < N; i++) { face(k, i * STEP, 53.7); k.box(0, 0, 0.45, 11.4, 41, 43.4 + (i % 2) * 0.5, 'mgWhite', P0); }
      [[-9.4, 47], [0, 47.6], [9.6, 47.2], [172.6, 46.8], [187.2, 46.8]].forEach(function (u) { face(k, u[0], 54); k.box(0, 0, 5.4, 6.8, 41, u[1] - 1, 'mgSteel', { plain: true, top: 'mgDeck' }); k.lathe(0, 0, [[2.2, u[1] - 1], [2.2, u[1]], [1.9, u[1]], [1.9, u[1] - 0.5], [0, u[1] - 0.5]], 12, 'mgDark'); });
      k.at(X, Z, 0); k.box(-1.5, -0.4, 9, 6.4, 40.2, 43.9, 'mgSteel', { plain: true, top: 'mgWhite' }); k.box(4.6, 1.8, 2.4, 5, 40.2, 42.6, 'mgWhite', P0); k.box(-1, 5.4, 6, 2, 40.2, 42.2, 'mgSteel', P0); k.at();
      // hatches and little fans on the dish, where the scan saw them
      [[-189, 1012.2], [-185, 1012], [-174.3, 1014], [-203.3, 1018], [-210.6, 1026.6], [-203.7, 1031], [-214, 1037], [-214, 1044.6], [-206.3, 1043.4], [-212, 1052], [-208, 1059], [-202.3, 1064], [-196, 1068], [-192.6, 1069], [-192, 1059], [-174.2, 1068], [-171, 1066.4], [-167.8, 1064], [-166.6, 1051], [-156.4, 1044.6], [-156.2, 1041], [-162.6, 1041], [-157.4, 1033.6]].forEach(function (c, j) { k.box(c[0], c[1], j % 3 ? 1.3 : 1.7, j % 3 ? 1.3 : 1.7, 43.8, 45.6, j % 4 ? 'mgWhite' : 'mgSteel', { plain: true, yaw: j * 0.7 }); });
    }, function (k) {
      TOWERS.forEach(function (a) {
        var i, u, y; face(k, a, FRONT);
        // bars before the glass, and the escalators behind it: a lit line under each flight
        for (i = 0; i < 7; i++) { y = 4.2 + 4.75 * i; k.box(0, 0.06, 19, 0.12, y + 1.62, y + 1.72, 'mgSteel', { plain: true, under: true }); k.box(0, 0.06, 19, 0.12, y + 4.72, y + 4.82, 'mgSteel', { plain: true, under: true }); }
        for (i = 0; i < 7; i++) k.box(-9.5 + i * 19 / 6, 0.05, 0.12, 0.1, 4.2, 37.9, 'mgDark', P0);
        for (i = 0; i < 7; i++) if (i < 1 || i > 3) { y = 5.95 + 4.75 * i; V.stroke(k, -4.4, y + 2.6, 0.7, y + 0.15, 0.2, 0.02, 'mgStairs'); V.stroke(k, -2.6, y + 2.75, 2.9, y + 0.15, 0.7, 0.015, 'mgDark'); }
        k.box(0, 0.32, 15.8, 0.5, 9.7, 10.25, 'mgDark', { plain: true, under: true });
        // the way down to the trains
        k.box(-0.5, 2.6, 14, 5, 3.85, 4.3, 'mgDark', { plain: true, top: 'mgDeck', under: true }); [-6.6, 5.6].forEach(function (x) { k.lathe(x, 4.7, [[0.12, 0], [0.12, 3.9]], 8, 'mgSteel'); k.hard(x, 4.7, 0.24, 0.24, 0, 3.9); });
        for (u = -6; u < 6; u += 2.4) k.box(u, 2.6, 0.5, 0.5, 3.8, 3.86, 'mgWords', { plain: true, under: true });
        if (a > 180) V.text(k, 'PENNSYLVANIA STATION', -0.5, 4.42, 0.72, 5.02, 'mgWords', { w: 1.15 }); else V.text(k, 'PENN STATION', -0.5, 4.42, 0.72, 5.02, 'mgWords', { w: 1.15 });
      });
      k.at();
    }, function (k) {
      // the main doors on Eighth Avenue under a blade of steel that follows the curve
      var P = ringPart(256, 284, 8, 75.4, 77.6), i, Q = arc(256, 284, 8, 77.6); k.cap(P, 8.5, 'mgWhite'); k.cap(P, 8.05, 'mgWhite', { down: true }); along(k, Q, 8.05, 8.5, 'mgWhite', P0); for (i = 258; i < 284; i += 4) { face(k, i, 76.6); k.box(0, 0, 0.4, 0.4, 7.98, 8.06, 'mgWords', { plain: true, under: true }); }
      face(k, 270, 77.5); V.text(k, 'THE GARDEN', 0, 8.75, 1.7, 0, 'mgWords', { w: 1.25 }); for (i = 0; i < 4; i++) k.box(-7.5 + i * 5, -0.2, 0.08, 0.3, 8.5, 9.4, 'mgSteel', P0);
      along(k, arc(258, 282, 8, 75.75), 0, 3.4, 'mgDoor', { fl: 1 });
      // the lower doors beside the glass towers: a blue sign
      [[301.2, 'NORTH DOORS'], [238.8, 'SOUTH DOORS']].forEach(function (d) { face(k, d[0], 76.2); k.quad([-3.5, 5.1, 0.12], [3.5, 5.1, 0.12], [3.5, 7.7, 0.12], [-3.5, 7.7, 0.12], 'mgBlueLit'); V.text(k, 'THE GARDEN', 0, 6.5, 0.72, 0.15, 'mgWords', { w: 1.2 }); V.text(k, d[1], 0, 5.55, 0.45, 0.15, 'mgWords', { w: 1.2 }); k.quad([-3.3, 0.05, 0.1], [3.3, 0.05, 0.1], [3.3, 3.6, 0.1], [-3.3, 3.6, 0.1], 'mgDoor'); });
      // 33rd and 31st Street: a marquee over the offices' door, two blue awnings, banners at the foot of the slabs
      face(k, 17, 62.9); k.box(0, 2.2, 7.6, 4.4, 3.4, 4.5, 'mgDark', { plain: true, under: true }); V.text(k, 'FOUR PENN PLAZA', 0, 3.7, 0.46, 4.42, 'mgWords', { w: 1.2 }); k.quad([-3, 0.05, 0.08], [3, 0.05, 0.08], [3, 3.2, 0.08], [-3, 3.2, 0.08], 'mgDoor');
      face(k, 180, 62.9); k.box(0, 2.4, 3.6, 4.8, 3.3, 3.9, 'mgDark', { plain: true, under: true }); k.quad([-1.7, 0.05, 0.08], [1.7, 0.05, 0.08], [1.7, 3.2, 0.08], [-1.7, 3.2, 0.08], 'mgDoor');
      [202.7, 210].forEach(function (a) { face(k, a, 62.9); k.quad([-3, 3.1, 7], [3, 3.1, 7], [3, 4.4, 2.1], [-3, 4.4, 2.1], 'mgBlue'); k.quad([3, 3.1, 7], [-3, 3.1, 7], [-3, 4.4, 2.1], [3, 4.4, 2.1], 'mgBlue'); k.quad([-3, 2.75, 7], [3, 2.75, 7], [3, 3.1, 7], [-3, 3.1, 7], 'mgBlue'); k.quad([3, 2.75, 7], [-3, 2.75, 7], [-3, 3.1, 7], [3, 3.1, 7], 'mgBlue'); [-2.9, 2.9].forEach(function (x) { k.lathe(x, 6.9, [[0.05, 0], [0.05, 3.05]], 6, 'mgSteel'); }); k.quad([-2.8, 0.05, 0.08], [2.8, 0.05, 0.08], [2.8, 3.2, 0.08], [-2.8, 3.2, 0.08], 'mgDoor'); });
      [3.75, 11.25, 26.25, 33.75, 326.25, 341.25, 356.25, 153.75, 168.75, 191.25, 221.25 - 7.5].forEach(function (a, j) { face(k, a + 1.6, R + 0.35); k.quad([-0.65, 4.7, 0], [0.65, 4.7, 0], [0.65, 9.9, 0], [-0.65, 9.9, 0], j % 2 ? 'mgBan2' : 'mgBan1'); k.quad([0.65, 4.7, 0], [-0.65, 4.7, 0], [-0.65, 9.9, 0], [0.65, 9.9, 0], j % 2 ? 'mgBan2' : 'mgBan1'); V.text(k, 'GARDEN', 0, 5.2, 0.55, 0.02, 'mgInk', { up: true, w: 1.1 }); [4.7, 9.9].forEach(function (y) { k.tube([[0, y, -0.4], [0, y, 0.1]], 0.03, 4, 'mgSteel'); }); });
      // the two round shafts of the station beside the low wing
      [[-126.5, 1002.3], [-126.5, 1078.6]].forEach(function (c) { k.at(c[0], c[1], 0); k.lathe(0, 0, [[4, 0], [4, 1.05], [3.6, 1.05], [3.6, 0.1]], 24, 'mgPale'); k.lathe(0, 0, [[3.6, 0.25], [0, 0.25]], 16, 'mgHole'); for (var i = 0; i < 16; i++) { var t = i * PI / 8; k.lathe(Math.sin(t) * 3.8, Math.cos(t) * 3.8, [[0.025, 1.05], [0.025, 1.75]], 4, 'mgSteel'); } k.lathe(0, 0, [[3.84, 1.72], [3.84, 1.78], [3.76, 1.78], [3.76, 1.72]], 24, 'mgSteel'); k.hard(0, 0, 7.2, 3.6, 0, 1.8); k.hard(0, 0, 3.6, 7.2, 0, 1.8); k.hard(0, 0, 5.6, 5.6, 0, 1.8); k.at(); });
    }]
  });
})();
