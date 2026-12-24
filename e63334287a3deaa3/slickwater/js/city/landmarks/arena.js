/*
 * Madison Square Garden: the round arena over the station, Seventh to Eighth Avenue, 31st to 33rd Street.
 *
 * Every measure is from the City's laser scan of 2017 (tools/photos/scan.py): the drum's wall stands 65 m from the middle and is 41.9 m high, the white
 * ring over it 46.7 m, the roof hangs inside it like a shallow dish. What it is made of was read off open photos from Eighth Avenue, 2017 to 2026, by day
 * and by night (credits/landmarks.md): 48 slabs of brown ribbed concrete, a pale slot between each two, a tower of bronze glass with the escalators in it on
 * every diagonal, a big board on each; toward Eighth Avenue curved walls of the same glass, before them the theatre's block of pale panels on a foot of red
 * granite. At night the slots and the ring glow blue and the escalator towers are lit from top to bottom.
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
  function foot(a) { if (near(a, 90) < 28) return near(a, 90) > 22 ? 99 : 36.8; if (near(a, 268) < 37) return a > 283.5 || a < 251 ? 28.6 : 23.8; if (near((a + 360) % 90, 45) < 4) return 99; return 4.2; }

  S('mgRib', { kind: 2, bay: 1.45, fh: 3.14, w: 1, h: 0.05, mw: 0.17, tex: 'concrete', wall: '#84694f', sp: '#54432f', mu: '#a99a80', jw: 0.29, jh: 3.14, rough: 0.9, grit: 0.7, e: 0 });
  S('mgPale', { kind: 0, tex: 'concrete', wall: '#9c917f', rough: 0.85, grit: 0.7, e: 0 }); S('mgBeige', { kind: 0, tex: 'concrete', wall: '#a79c8c', jw: 3, jh: 1.6, rough: 0.85, grit: 0.7, e: 0 });
  S('mgSlot', { kind: 4, tex: 'concrete', sp: '#918777', wall: '#0096f6', glow: 1.1, jh: 1.57, e: 0 }); S('mgHalo', { kind: 4, tex: 'stucco', sp: '#807c74', wall: '#00a0f8', glow: 1.5, grit: 0.3, e: 0 });
  S('mgWhite', { kind: 0, tex: 'stucco', wall: '#cdcec9', rough: 0.6, grit: 0.45, e: 0 }); S('mgDeck', { kind: 0, tex: 'concrete', wall: '#adaea9', rough: 0.85, grit: 0.6, e: 0 }); S('mgRoof', { kind: 0, tex: 'tar', wall: '#7b7871', rough: 0.9, grit: 0.9, e: 0 });
  S('mgDark', { kind: 0, tex: 'stucco', wall: '#2b2e32', rough: 0.45, metal: 0.3, grit: 0.35, e: 0 }); S('mgSteel', { kind: 0, tex: 'stucco', wall: '#6d7074', rough: 0.6, metal: 0.4, grit: 0.5, e: 0 });
  // the escalator towers and the lounges: one even net of bronze glass, a pane 1.6 m wide and 2.4 m high, so that no floor shows
  S('mgGlass', { kind: 1, bay: 1.58, fh: 2.4, w: 1.5, h: 2.31, sill: 0.045, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.02, tex: 'stucco', wall: '#4b4741', mu: '#4b4741', gl: '#b9b3a8', f0: 0.19, bl: 0, lit: 2.2, metal: 0.3, rough: 0.35, grit: 0.25, e: 0 });
  S('mgBand', { fh: 2.5, h: 2.38, lit: 1.4 }, 'mgGlass'); S('mgLoungeG', { bay: 1.6, fh: 2.5, w: 1.54, h: 2.3, sill: 0.1, gl: '#dfe9e6', f0: 0.12, lit: 7, wall: '#7d8688', mu: '#7d8688' }, 'mgGlass'); S('mgBase', { bay: 3.5, fh: 4.2, w: 3.2, h: 3.35, sill: 0.25, n: 2, gl: '#c9d2d5', lit: 5, wall: '#2e3237', mu: '#1d1f22' }, 'mgGlass');
  // the theatre's block: panels as high as a floor, below its ledge smooth ones, below those red granite
  S('mgPan', { kind: 0, tex: 'concrete', wall: '#a59b8c', jw: 1.21, jh: 2.9, rough: 0.8, grit: 1, e: 0 }); S('mgSmooth', { kind: 0, tex: 'stucco', wall: '#a19d95', jw: 2.42, jh: 9, rough: 0.6, grit: 0.7, e: 0 }); S('mgGran', { kind: 0, tex: 'stucco', wall: '#745a4c', jw: 1.5, jh: 1.42, rough: 0.35, grit: 0.4, e: 0 });
  S('mgLouv', { kind: 2, bay: 2, fh: 0.2, w: 2, h: 0.12, mw: 0.02, tex: 'stucco', wall: '#77736c', sp: '#2c2b29', mu: '#77736c', rough: 0.8, grit: 0.7, e: 0 }); S('mgParapet', { kind: 0, tex: 'stucco', wall: '#6f6c69', jw: 1.2, jh: 0.62, rough: 0.55, metal: 0.2, grit: 0.4, e: 0 }); S('mgFascia', { kind: 0, tex: 'stucco', wall: '#2b3b50', jw: 1.6, jh: 0, rough: 0.35, metal: 0.2, grit: 0.3, e: 0 });
  S('mgBar', { kind: 0, tex: 'stucco', wall: '#9a9385', rough: 0.5, metal: 0.4, grit: 0.4, e: 0 }); S('mgTile', { kind: 0, tex: 'stucco', wall: '#6b8494', jw: 1.2, jh: 0.6, rough: 0.4, grit: 0.4, e: 0 }); S('mgBrass', { kind: 0, tex: 'stucco', wall: '#a8894f', rough: 0.4, metal: 0.6, grit: 0.3, e: 0 }); S('mgPost', { kind: 0, tex: 'stucco', wall: '#1f78b8', rough: 0.4, grit: 0.3, e: 0 }); S('mgNavy', { kind: 0, tex: 'stucco', wall: '#22406f', rough: 0.85, grit: 0.4, e: 0 });
  S('mgDoor', { bay: 1.9, fh: 4.1, w: 1.82, h: 3.2, sill: 0.03, n: 2, mw: 0.06, py: 1, gl: '#e6ecec', f0: 0.06 }, 'mgGlass');
  S('mgWords', { kind: 4, tex: 'stucco', sp: '#e2dfd6', wall: '#fff0d6', glow: 1.9, grit: 0, e: 0 }); S('mgStairs', { kind: 4, tex: 'stucco', sp: '#5a5d60', wall: '#ffe2b4', glow: 1.5, grit: 0, e: 0 }); S('mgBlue', { kind: 0, tex: 'stucco', wall: '#3f6fa3', rough: 0.8, grit: 0.5, e: 0 }); S('mgBlueLit', { kind: 4, tex: 'stucco', sp: '#2f6288', wall: '#1d6fd0', glow: 0.7, grit: 0, e: 0 });
  S('mgBan1', { kind: 0, tex: 'stucco', wall: '#1f4a86', rough: 0.85, grit: 0.4, e: 0 }); S('mgBan2', { kind: 0, tex: 'stucco', wall: '#c8641e', rough: 0.85, grit: 0.4, e: 0 }); S('mgInk', { kind: 0, tex: 'stucco', wall: '#efeadd', rough: 0.7, grit: 0.2, e: 0 }); S('mgHole', { kind: 0, tex: 'stucco', wall: '#0c0d0e', rough: 1, grit: 0, e: 0 });

  var TOWERS = [45, 135, 225, 315], FRONT = 72.6;
  // the glass tower on a diagonal: 19 m wide in front, a little wider where it meets the drum
  function tower(k, a) {
    var A = at(a, 63), ca = Math.cos(a * RAD), sa = Math.sin(a * RAD), F = at(a, FRONT), p = function (c, t) { return [c[0] + ca * t, c[1] + sa * t]; };   // t: to the left as seen from the street
    var q = [p(A, -11.2), p(F, -9.5), p(F, 9.5), p(A, 11.2)], P = L.wound([].concat.apply([], q));
    for (var i = 0; i < 3; i++) { k.wall(q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], 4.2, 38.7, 'mgGlass', { fl: 14, t: 0.35, v0: 4.2, n: i === 1 ? 12 : 6 }); k.wall(q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], 0, 4.2, 'mgDoor', { fl: 1 }); }
    k.cap(P, 38.5, 'mgDeck'); face(k, a, 67.6); k.box(0.6, 0, 16.5, 7, 38.5, 39.8, 'mgWhite', { top: 'mgDeck' }); k.hard(0, 0.2, 20, 9.6, 0, 38.5); k.at();
    // its board, 15 m by 14, stands out from the glass
    if (RP.Screens) { var l = p(F, 7.5), r = p(F, -7.5); RP.Screens.add([l[0], l[1], r[0], r[1]], 9.4, 22.8, { ads: a === 315 || a === 45 ? ['band', 'fizz', 'stiff', 'express', 'hush'] : ['band', 'goat', 'kerb', 'plunk', 'nimbus'], t: 10, off: 0.55, rim: 0.7, k: 1.05 }); }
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
      // toward Eighth Avenue: curved walls of glass that follow the drum, over the south one a parapet of grey panels, over the north one a lounge under a blue band
      along(k, arc(231.8, 251, 5, 73.5), 4.2, 25.7, 'mgGlass', { fl: 9, n: 3 }); along(k, arc(231.8, 251, 5, 72.9), 25.7, 29.8, 'mgParapet', P0); k.cap(ringPart(231.8, 251, 5, 64.6, 73.5), 25.7, 'mgDeck'); k.cap(ringPart(231.8, 251, 5, 64.6, 72.9), 29.4, 'mgDeck');
      along(k, arc(283.5, 308.2, 6, 73.5), 4.2, 23.6, 'mgGlass', { fl: 8, n: 3 }); along(k, arc(283.5, 308.2, 6, 73.5), 23.6, 26.1, 'mgLoungeG', { fl: 1, n: 3 }); along(k, arc(283.5, 308.2, 6, 73.7), 26.1, 29.7, 'mgFascia', P0); k.cap(ringPart(283.5, 308.2, 6, 64.6, 73.7), 29.6, 'mgDeck');
      [[231.8, 241, 2], [299, 308.2, 2]].forEach(function (w) { along(k, arc(w[0], w[1], w[2], 73.5), 0, 4.2, 'mgDoor', { fl: 1 }); });
      along(k, arc(251, 283.5, 8, 72.9), 19.6, 24.6, 'mgBand', { fl: 2 }); k.cap(ringPart(251, 283.5, 8, 64.6, 72.9), 24.5, 'mgDeck');
      [[251, 73.5, 64.7, 'mgParapet'], [283.5, 64.7, 73.6, 'mgFascia']].forEach(function (e) { var u = at(e[0], e[2]), v = at(e[0], e[1]); k.wall(u[0], u[1], v[0], v[1], 24.4, 29.7, e[3], P0); });
      // the theatre's block before them: a flat front of panels, its lower third a ledge that swells out toward the avenue over a foot of red granite
      var B = [-259.4, 1004.7, -247.2, 1004.7, -247.2, 1077.2, -259.4, 1077.2]; k.prism(B, 0, 4.3, 'mgGran', P0); k.prism(B, 4.3, 20, 'mgPan', P0); k.cap(B, 19.6, 'mgDeck'); k.cornice(B, 19.6, [[0, 0.4], [-0.35, 0.4], [-0.35, 0]], 'mgPan');
      along(k, arc(257, 283, 10, 75.6), 4.3, 8.9, 'mgSmooth', P0); k.cap(ringPart(257, 283, 10, 72, 75.6), 8.9, 'mgPan'); k.cap(ringPart(257, 283, 10, 72, 75.6), 4.3, 'mgPan', { down: true });
      // toward the office tower on Seventh: back rooms along the drum, then a low wing between the two
      along(k, arc(67.4, 112.6, 9, 69.8), 13, 36.9, 'mgBeige', P0); k.cap(ringPart(67.4, 112.6, 9, 64.6, 69.8), 36.9, 'mgDeck');
      [64.9, 115.1].forEach(function (t) { face(k, t, 68.7); k.box(0, 0, 6.2, 9.4, 0, 45.1, 'mgBeige', { plain: true, top: 'mgDeck' }); k.hard(0, 0, 6.2, 9.4, 0, 45.1); }); k.at();
      k.box(-101.4, 1041.4, 36, 51, 0, 15.6, 'mgBeige', { plain: true, top: 'mgDeck' }); k.box(-101.5, 1041, 11, 22, 15.6, 19.6, 'mgSteel', { plain: true, top: 'mgDeck' }); k.solid(-101.4, 1041.4, 18, 25.5, 0, 15.6);
      // three boards on the block: one at each end, one over the avenue
      if (RP.Screens) [[-249.9, 1004.7, -259.3, 1004.7, 10.3], [-259.4, 1033.9, -259.4, 1048.6, 9.3], [-259.3, 1077.2, -249.9, 1077.2, 10.3]].forEach(function (s, j) { RP.Screens.add(s.slice(0, 4), s[4], 15.6, { ads: j < 1 ? ['band', 'tap', 'car', 'huff'] : j < 2 ? ['band', 'air', 'car', 'tide'] : ['band', 'air', 'coffee', 'tide'], t: 9, off: 0.7, rim: 0.4, seed: 0.31 + j * 0.18 }); });
      for (i = 0; i < 12; i++) { k.solid(X, Z, 62.9 * Math.cos(PI / 24), 62.9 * Math.sin(PI / 24), 0, 4.2, i * PI / 12); k.solid(X, Z, R * Math.cos(PI / 24), R * Math.sin(PI / 24), 4.2, TOP, i * PI / 12); } for (i = 0; i < 6; i++) k.solid(X, Z, 47.4 * Math.cos(PI / 12), 47.4 * Math.sin(PI / 12), TOP, 44.2, i * PI / 6);
      k.solid(-253.3, 1040.95, 6.1, 36.25, 0, 20); [236, 242, 248, 254, 261, 268, 275, 281, 286, 292, 298, 304].forEach(function (t) { var o = at(t, 69); k.solid(o[0], o[1], 5.2, 4.4, 0, t > 283 || t < 251 ? 29.7 : 24.6, PI - t * RAD); }); [260, 265, 270, 275, 280].forEach(function (t) { var o = at(t, 74.6); k.solid(o[0], o[1], 3.3, 1, 4.3, 8.9, PI - t * RAD); });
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
        // pale bars before the glass, and the escalators behind it: a lit line under each flight
        for (i = 0; i <= 12; i++) k.box(-9.5 + i * 19 / 12, 0.07, 0.09, 0.14, 4.2, 38.7, 'mgBar', P0); k.box(0, 0.1, 19.2, 0.2, 38.4, 38.8, 'mgBar', { plain: true, under: true });
        for (i = 0; i < 7; i++) if (i < 1 || i > 3) { y = 5.95 + 4.75 * i; V.stroke(k, -4.4, y + 2.6, 0.7, y + 0.15, 0.2, 0.02, 'mgStairs'); V.stroke(k, -2.6, y + 2.75, 2.9, y + 0.15, 0.7, 0.015, 'mgDark'); }
        k.box(0, 0.32, 15.8, 0.5, 8.8, 9.35, 'mgDark', { plain: true, under: true });
        // the way down to the trains: a white slab with a blue band on it, on two blue posts, tiled walls and steel doors under it
        k.box(0, 2.7, 15.6, 5.6, 3.85, 4.25, 'mgWhite', { plain: true, under: true }); k.box(0, 2.5, 14.8, 5, 4.25, 5.3, 'mgFascia', { plain: true, top: 'mgDeck' });
        [-6.5, 6.5].forEach(function (x) { k.box(x, 4.2, 1.25, 0.85, 0, 2.3, 'mgPost', P0); k.box(x, 4.2, 1.25, 0.85, 2.3, 3.85, 'mgTile', P0); k.hard(x, 4.2, 1.25, 0.85, 0, 3.85); var c = x < 0 ? -1 : 1; k.box(c * 6.25, 0.25, 6.3, 0.5, 0, 3.85, 'mgTile', P0); k.box(c * 3.05, 0.45, 0.3, 0.5, 0, 3.85, 'mgSteel', P0); });
        for (u = -6; u < 7; u += 2.4) k.box(u, 2.6, 0.5, 0.5, 3.8, 3.86, 'mgWords', { plain: true, under: true });
        V.text(k, a > 180 ? 'PENNSYLVANIA STATION' : 'PENN STATION', 0, 4.47, 0.62, 5.03, 'mgWords', { w: 1.2 });
      });
      k.at();
    }, function (k) {
      // the theatre's block: louvres under its edge and round the boards, deep slots between the fields of panels, dark lines over and under the ledge, a row of lamps over the walk
      var i, z, D = -259.4, n = 9, LQ = { plain: false, n: 1 };
      for (i = 1; i < n; i++) { z = 1004.7 + 72.5 * i / n; if (z < 1033 || z > 1049.5) k.box(D, z, 0.1, 0.42, 9.3, 18.1, 'mgHole', P0); }
      for (i = 0; i < n; i++) { z = 1004.7 + 72.5 * (i + 0.5) / n; if (i % 3 !== 1) k.wall(D - 0.03, z - 1.5, D - 0.03, z + 1.5, 18.5, 19.3, 'mgLouv', LQ); } k.box(D, 1041, 0.16, 72.5, 18.15, 18.3, 'mgSteel', { plain: true, under: true });
      [[1004.7, -1], [1077.2, 1]].forEach(function (e) { var q = e[0] + e[1] * 0.03, w = function (y0, y1) { if (e[1] < 0) k.wall(-249.9, q, -259, q, y0, y1, 'mgLouv', LQ); else k.wall(-259, q, -249.9, q, y0, y1, 'mgLouv', LQ); }; w(16.2, 17.6); w(18.4, 19.3); w(9.2, 10); });
      along(k, arc(257, 283, 10, 75.75), 8.55, 8.75, 'mgDark', P0); along(k, arc(257, 283, 10, 75.68), 5.3, 5.45, 'mgDark', P0); along(k, arc(257, 283, 10, 75.9), 8.75, 8.95, 'mgPan', P0); k.cap(ringPart(257, 283, 10, 75.5, 75.9), 8.95, 'mgPan'); k.cap(ringPart(257, 283, 10, 75.5, 75.9), 8.55, 'mgPan', { down: true });
      [[1004.7, 1024.5], [1057.6, 1077.2]].forEach(function (e) { k.box(D - 0.12, (e[0] + e[1]) / 2, 0.3, e[1] - e[0], 8.6, 8.95, 'mgPan', { plain: true, under: true }); k.box(D - 0.05, (e[0] + e[1]) / 2, 0.14, e[1] - e[0], 5.3, 5.45, 'mgDark', { plain: true, under: true }); k.box(D - 0.02, (e[0] + e[1]) / 2, 0.06, e[1] - e[0], 5.45, 8.6, 'mgSmooth', P0); });
      for (i = 258; i < 283; i += 3) { face(k, i, 74.6); k.box(0, 0, 0.35, 0.35, 4.24, 4.31, 'mgWords', { plain: true, under: true }); }
      face(k, 270, 75.75); k.box(0, 0.12, 10.8, 0.3, 5.75, 8.2, 'mgNavy', { plain: true, under: true }); V.text(k, 'THE THEATER', 0, 6.85, 0.95, 0.29, 'mgInk', { w: 1.15 }); V.text(k, 'AT THE GARDEN', 0, 6.12, 0.4, 0.29, 'mgInk', { w: 1.1 });
      [-7, 7].forEach(function (x) { k.quad([x - 1.1, 0.05, -2.02], [x + 1.1, 0.05, -2.02], [x + 1.1, 2.7, -2.02], [x - 1.1, 2.7, -2.02], 'mgDark'); }); k.at();
      k.quad([-258.2, 0.05, 1077.24], [-253.2, 0.05, 1077.24], [-253.2, 3.5, 1077.24], [-258.2, 3.5, 1077.24], 'mgLouv');   // the truck door
      // the doors between the block and the glass towers: a wide blue sign over a blue awning, before them a round pillar with bills on it
      [[303.4, 'NORTH DOORS', 1], [236.6, 'SOUTH DOORS', -1]].forEach(function (d) {
        var m = d[2] * 0.35, l = m - 6.35, r = m + 6.35, x; face(k, d[0], 76); k.box(m, 0.15, 12.7, 0.3, 4.75, 8.15, 'mgBlueLit', { plain: true, under: true }); V.text(k, 'THE GARDEN', m, 6.35, 1.05, 0.33, 'mgWords', { w: 1.2 }); V.text(k, d[1], m, 5.4, 0.5, 0.33, 'mgWords', { w: 1.2 });
        [[[l, 3.85, 3.6], [r, 3.85, 3.6], [r, 4.72, 0.3], [l, 4.72, 0.3]], [[l, 3.5, 3.62], [r, 3.5, 3.62], [r, 3.87, 3.62], [l, 3.87, 3.62]]].forEach(function (q) { k.quad(q[0], q[1], q[2], q[3], 'mgNavy'); k.quad(q[1], q[0], q[3], q[2], 'mgNavy'); }); for (x = l; x <= r + 0.1; x += 3.175) k.lathe(x, 3.5, [[0.05, 0], [0.05, 3.6]], 6, 'mgSteel');
        k.lathe(-d[2] * 1.5, 7.5, [[1.45, 0], [1.45, 0.35], [1.3, 0.4], [1.3, 3.5], [1.45, 3.55], [1.45, 4.2], [1.25, 4.35], [0, 4.45]], 18, 'mgDark'); [0.38, 3.5].forEach(function (y) { k.lathe(-d[2] * 1.5, 7.5, [[1.47, y], [1.47, y + 0.08]], 18, 'mgBrass'); }); k.hard(-d[2] * 1.5, 7.5, 2.5, 2.5, 0, 4.4);
      }); k.at();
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
