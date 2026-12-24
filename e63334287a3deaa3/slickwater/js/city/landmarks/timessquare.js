/*
 * Times Square, the theatre streets and 42nd Street (landmarks.js tells how a landmark is made, screens.js how a screen is).
 *
 * Outlines and heights come from the City's 3D model (tools/landmarks/sect.py). Buildings, theatres and squares keep their names; what
 * was a company's name or picture is ours: every advert, show and shop sign is made up (tools/screens/ads.json).
 * Walls below 45 m that look on the square get `lit()`: the light of the screens opposite, which no lamp of night.js reaches that high.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style;
  // ------------------------------------------------------------------ what they are made of
  S('tsGlass', { kind: 1, bay: 1.5, fh: 3.9, w: 1.44, h: 2.6, sill: 0.95, n: 1, mw: 0.05, dep: 0.05, px: 1, py: 1, fr: 0.035, span: 1, tex: 'stucco', wall: '#8f9ca3', sp: '#4e6470', mu: '#9ba7ad', gl: '#cfe2ec', f0: 0.3, bl: 0.18, e: 0, rough: 0.28, metal: 0.5, grit: 0.25, lit: 1 });
  S('tsGreen', { sp: '#3f5d58', wall: '#8a9a94', mu: '#a3b0aa', gl: '#c4e4da' }, 'tsGlass');
  S('tsBlue', { sp: '#3a5a78', wall: '#7f93a6', mu: '#93a7b8', gl: '#bcdcf6', f0: 0.36 }, 'tsGlass');
  S('tsDark', { kind: 0, tex: 'stucco', wall: '#26282b', rough: 0.55, grit: 0.5 });
  S('tsWhite', { kind: 0, tex: 'stucco', wall: '#c9cdce', rough: 0.4, metal: 0.3, grit: 0.35 });
  S('tsStone', { kind: 1, bay: 3.0, fh: 3.9, w: 1.7, h: 2.0, sill: 0.95, n: 1, dep: 0.22, px: 1, py: 1, fr: 0.05, tex: 'stone', wall: '#b8b4ab', mu: '#6e7478', jw: 1.5, jh: 0.78, bl: 0.3, e: 0.8 });
  S('tsShop', { kind: 1, bay: 4.2, fh: 6, w: 3.95, h: 4.9, sill: 0.12, n: 2, mw: 0.08, dep: 0.25, px: 1, py: 1, fr: 0.06, tex: 'stucco', wall: '#2b2c2f', mu: '#a3a7a9', rough: 0.4, bl: 0, lit: 6, e: 0.2, grit: 0.3 });
  S('tsLobby', { bay: 3, fh: 9, w: 2.86, h: 8.2, sill: 0.1, n: 1, wall: '#80868a', lit: 5 }, 'tsShop');
  S('tsSteel', { kind: 0, tex: 'stucco', wall: '#8d9396', metal: 0.7, rough: 0.4, grit: 0.3 });
  S('tsRoof', { top: 1, kind: 0, tex: 'tar', wall: '#5c5a57' });
  S('tsBrick', { kind: 1, bay: 2.6, fh: 3.7, w: 1.25, h: 1.95, sill: 0.85, n: 1, dep: 0.25, px: 1, py: 2, fr: 0.06, tex: 'brickbuff', wall: '#b79f7e', mu: '#3c3a34', bl: 0.45, e: 1.0 });
  S('tsConc', { kind: 1, bay: 4.2, fh: 3.05, w: 4.1, h: 1.5, sill: 1.05, n: 3, mw: 0.08, dep: 0.5, px: 1, py: 1, fr: 0.05, tex: 'concrete', wall: '#8d8781', sp: '#8d8781', mu: '#4d4f50', bl: 0.5, e: 0.5, lit: 1 });
  S('tsConcP', { kind: 0, tex: 'concrete', wall: '#8d8781', jw: 3, jh: 3.05, rough: 0.85 });
  S('tsBrown', { kind: 1, bay: 1.55, fh: 3.8, w: 1.2, h: 2.3, sill: 0.9, n: 1, dep: 0.25, px: 1, py: 1, span: 1, tex: 'stucco', wall: '#59524b', sp: '#2f3031', mu: '#3a3a3a', gl: '#d8cbb6', f0: 0.2, bl: 0.2, e: 0.2, rough: 0.5 });
  S('tsBand', { kind: 1, bay: 1.5, fh: 3.9, w: 1.46, h: 1.9, sill: 1.2, n: 1, mw: 0.05, dep: 0.05, px: 1, py: 1, fr: 0.03, span: 1, tex: 'stucco', wall: '#8fb1b4', sp: '#5f8b90', mu: '#c3d0d2', gl: '#bfe4ea', f0: 0.36, bl: 0.12, e: 0, rough: 0.25, metal: 0.5, grit: 0.2, bn: 1, bh: 0.35 });
  S('tsLamp', { kind: 4, tex: 'stucco', wall: '#eef4ff', sp: '#d5dade', glow: 2.2, grit: 0 });
  S('tsWarm', { kind: 4, tex: 'stucco', wall: '#ffd9a0', sp: '#dccfb8', glow: 1.6, grit: 0 });
  S('tsRed', { kind: 4, tex: 'stucco', wall: '#d8222c', sp: '#b3141e', glow: 0.9, grit: 0, rough: 0.2 });
  S('tsLouvre', { kind: 2, bay: 3, fh: 0.5, h: 0.24, w: 1, mw: 0.12, tex: 'stucco', wall: '#8f9498', sp: '#4b5054', mu: '#a5aaad', metal: 0.5, rough: 0.5 });
  S('tsBall', { kind: 1, bay: 0.55, fh: 0.55, w: 0.5, h: 0.5, sill: 0.02, n: 1, dep: 0.02, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#dfe8f0', mu: '#dfe8f0', gl: '#e8f2ff', f0: 0.5, bl: 0, lit: 12, e: 0, metal: 0.8, rough: 0.2, grit: 0 });

  // (hush: a building that comes and goes with its square is being built; its signs are in the list since the start, see lateSigns)
  var hush = false, scr = function (P, y0, y1, o) { return RP.Screens && !hush ? RP.Screens.add(P, y0, y1, o) : null; };
  // the light of the screens on a wall
  var LIT = ['#c9a8d8', 0.55, 0.0, 6, 62, 1], WARM = ['#ffc888', 0.5, 0.05, 4, 40, 1];
  // points along an arc: middle, radius, from and to (degrees; 0 looks uptown, 90 east), how many pieces
  function arc(x, z, r, a0, a1, n) { var P = []; for (var i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; P.push(x + Math.sin(a) * r, z - Math.cos(a) * r); } return P; }
  // floors of [outline, from, to, style], each with its roof
  function pile(k, F, top) { F.forEach(function (f) { k.prism(f[0], f[1], f[2], f[3], { top: f[4] === undefined ? top || 'tsRoof' : f[4] }); }); }
  // the street floor all round an outline (or along an open line: o.open), shop after shop: names of adverts, 'lobby' for a way in to the offices
  function shops(k, P, h, ads, o) {
    o = o || {}; var Q = P; if (!o.open) { P = L.wound(P); Q = []; for (var i = P.length - 2; i >= 0; i -= 2) Q.push(P[i], P[i + 1]); Q.push(Q[0], Q[1]); k.prism(P, 0, h, 'tsDark', { top: 'tsRoof' }); }
    scr(Q, 0.12, h, { kind: 'shops', ads: ads, b: o.b, off: 0.16, rim: 0.16 });
  }
  function box(P) { var a = [1e9, 1e9, -1e9, -1e9]; for (var i = 0; i < P.length; i += 2) { a[0] = Math.min(a[0], P[i]); a[1] = Math.min(a[1], P[i + 1]); a[2] = Math.max(a[2], P[i]); a[3] = Math.max(a[3], P[i + 1]); } return a; }
  function solid(k, P, y) { var b = box(P); k.solid((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2, (b[3] - b[1]) / 2, 0, y); }
  // what stands on every flat roof here: tanks, fans, a lift's house
  function plant(k, x, z, w, d, y, h) { k.box(x, z, w, d, y, y + h, 'tsLouvre', { top: 'tsRoof' }); }

  // ------------------------------------------------------------------ One Times Square as it stands since its rebuilding (2022-2025): mirror glass with black metal, the north half 69 m high (laser scan) under
  // the deck of the 19th floor, which reaches 16.8 m north, 1.8 m to both avenues and 3 m south behind glass 2.4 m high; lifts in a glass shaft outside, one ribbon of light up the shaft and round the deck;
  // twelve floors of screens on the north face, more on every side. Published: these measures and the roof, 110.6 m. Ours: which wall the lifts run up, and how the screens are shared out
  S('otGlass', { sp: '#20252a', wall: '#2b3035', mu: '#3a4046', gl: '#d3e2ea', f0: 0.46, bl: 0.12, w: 1.42, h: 2.9, sill: 0.7, rough: 0.2, metal: 0.4 }, 'tsGlass'); S('otBlack', { kind: 0, tex: 'stucco', wall: '#1b1d20', rough: 0.35, metal: 0.4, grit: 0.15, jw: 1.5, jh: 3.9 });
  S('otPave', { kind: 0, tex: 'stone', wall: '#9a9b9a', jw: 0.6, jh: 0.6, grit: 0.3 }); S('otRib', { kind: 0, tex: 'stucco', wall: '#dfeaff', glow: 1.6, grit: 0, e: 0 }); S('otShaft', { bay: 1.6, w: 1.52, fh: 4.1, h: 3.95, sill: 0.08, sp: '#5d6970', wall: '#767f85', mu: '#8d979d', gl: '#c4dbe4', f0: 0.3, bl: 0, lit: 2.2 }, 'tsGlass');
  var DECK = 73.6, OTD = [10.3, 226.4, 33.9, 226.6, 28.4, 204.4, 25.4, 188.8, 10.5, 188.6];
  L.add('oneTimes', { x: 20, z: 205, near: 320, high: 100, cut: [[17.7, 203.6, 3]],
    shell: function (k) {
      var A = [12.1, 223.0, 31.2, 223.2, 20.0, 180.5, 13.3, 180.4], B = [12.1, 223.0, 31.2, 223.2, 26.6, 205.6, 12.3, 205.4]; solid(k, [12, 205, 28, 223], 100); solid(k, [12.5, 180.5, 22, 205], 69);
      k.flood = LIT; shops(k, A, 9, ['lobby', 'news', 'kerb', 'tap'], { b: 10 }); k.prism(A, 9, 69.2, 'otGlass', { top: 'tsRoof' }); k.flood = null;
      k.prism(B, 69.2, 103.6, 'otGlass', { top: 'tsRoof' }); k.prism(L.grow(B, -1.6), 103.6, 110.6, 'otShaft', { fl: 2, top: 'tsRoof' }); k.prism(L.grow(B, 0.25), 102.9, 104.6, 'otBlack', { plain: true, top: 'tsRoof' });   // (the lit glass top)
      // black metal: the edges, a band under the deck, the foot of the glass top
      k.prism(L.grow(A, 0.12), 66, 69.6, 'otBlack', { plain: true, top: 'tsRoof' }); [[12.1, 223], [31.2, 223.2]].forEach(function (p) { k.box(p[0], p[1], 0.9, 0.9, 12.6, 103, 'otBlack', { plain: true, top: false }); });
      // the frame of the screens at its north end, a little wider than the building
      k.prism([22, 180.2, 22, 189, 11.2, 189, 11.2, 180.2], 12.6, 66.4, 'tsDark', { top: 'tsRoof' });
      k.prism([11.6, 223.5, 31.8, 223.7, 20.4, 180, 12.8, 179.9], 8.6, 12.6, 'tsDark', { top: 'tsDark' }); k.cap([11.6, 223.5, 31.8, 223.7, 20.4, 180, 12.8, 179.9], 8.6, 'tsDark', { down: true });
      var W = [22, 188.5, 22, 180.2, 11.2, 180.2, 11.2, 188.5], N = [26.2, 205.3, 12.7, 205.1];
      scr([31.8, 223.7, 20.4, 180, 12.8, 179.9, 11.6, 223.5], 9.0, 12.2, { kind: 'news', k: 1.2, off: 0.15 }); scr([11.6, 223.5, 31.8, 223.7], 9.0, 12.2, { kind: 'news', k: 1.2, off: 0.15 });
      scr(W, 13.4, 36.4, { ads: 'big', t: 8, k: 1.05 }); scr([22, 180.2, 11.2, 180.2], 36.9, 47.9, { ads: 'town', t: 9 }); scr([22, 180.2, 11.2, 180.2], 48.4, 65.8, { ads: 'film', t: 10 });
      // over the deck, on the north wall of the tall half
      scr(N, 80, 93.4, { ads: 'big2', t: 8 }); scr(N, 93.9, 97.6, { kind: 'stocks', k: 1.1 }); scr(N, 98.4, 102, { kind: 'sign', s: '2027', k: 1.6, off: 0.5 });
      // its long sides and the south wall
      scr([28.6, 214.2, 22.6, 191.2], 14, 30, { ads: 'shop', t: 9 }); scr([30.4, 221, 26.9, 207.7], 34, 62, { ads: 'shows', t: 9 }); scr([11.7, 193.0, 12.2, 219.0], 14, 32, { ads: 'big3', t: 8 }); scr([11.8, 206.5, 12.1, 220.5], 36, 62, { ads: 'shows', t: 8 }); scr([20.2, 223.2, 30.8, 223.3], 14, 34, { ads: 'town', t: 9 });
      // the lifts' glass shaft on 42nd Street, up through the deck to the glass top
      k.box(16.2, 224.5, 5.2, 3, 12.6, 82, 'otShaft', { top: 'otBlack', under: true }); [13.5, 18.9].forEach(function (x) { k.box(x, 226.05, 0.28, 0.16, 12.6, DECK, 'otRib', { plain: true }); });
      // the deck: slab, a deep black edge, beams drawn in toward the end of the reach
      k.prism(OTD, DECK - 0.75, DECK, 'otBlack', { plain: true }); k.cap(OTD, DECK - 0.75, 'otBlack', { down: true }); k.flat(OTD, DECK, 'otPave'); k.prism(L.grow(OTD, 0.07), DECK - 0.5, DECK - 0.28, 'otRib', { plain: true });
      [13.4, 18, 22.4].forEach(function (x) { k.poly([[x, 69.2, 205], [x, DECK - 0.75, 205], [x, DECK - 0.75, 189.4], [x, DECK - 1.3, 189.4]], 'otBlack', { both: true }); k.box(x, 197.2, 0.5, 15.8, DECK - 1.5, DECK - 0.7, 'otBlack', { plain: true, under: true }); });
      k.solid(19, 197, 7.6, 8.4, DECK - 1, DECK); k.solid(22, 215.4, 11.6, 11, DECK - 1, DECK);
      // roof house, the pole and the ball
      k.box(20.5, 214, 11, 12, 110.6, 113, 'tsLouvre', { top: 'tsRoof' });
      k.lathe(17, 209, [[1.1, 110.4], [0.75, 120], [0.45, 134], [0.28, 141.5]], 8, 'tsSteel');
      k.lathe(17, 209, [[0, 136.2], [1.0, 136.45], [1.6, 137.1], [1.86, 138], [1.6, 138.9], [1.0, 139.55], [0, 139.8]], 12, 'tsBall', { win: 11.55, flat: true });
      if (RP.Screens) RP.Screens.ball = [17, 138, 209];
    },
    detail: [function (k) {
      // the glass round the deck: its posts and rails (the panes themselves are left out, clear glass), catwalks between the screens, the entrance to the lifts, the subway's stair at its foot
      var P = L.wound(OTD), n = P.length, i, j; for (i = 0; i < n; i += 2) { var a = [P[i], P[i + 1]], b = [P[(i + 2) % n], P[(i + 3) % n]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.round(l / 1.5); k.tube([[a[0], DECK + 2.42, a[1]], [b[0], DECK + 2.42, b[1]]], 0.05, 4, 'tsSteel'); k.tube([[a[0], DECK + 0.12, a[1]], [b[0], DECK + 0.12, b[1]]], 0.07, 4, 'tsSteel'); for (j = 0; j < m; j++) { var x = a[0] + (b[0] - a[0]) * j / m, z = a[1] + (b[1] - a[1]) * j / m; k.tube([[x, DECK, z], [x, DECK + 2.42, z]], 0.03, 4, 'tsSteel'); } }
      [36.65, 48.15].forEach(function (y) { k.box(16.6, 180.1, 11.4, 0.9, y - 0.1, y + 0.05, 'tsSteel', { under: true }); });
      for (i = 0; i < 4; i++) k.tube([[17 + (i & 1 ? 2.6 : -2.6), 113, 209 + (i & 2 ? 2.6 : -2.6)], [17, 126, 209]], 0.09, 5, 'tsSteel');
      k.lathe(17, 209, [[1.9, 134.6], [1.9, 134.8], [0.4, 134.8]], 12, 'tsSteel'); k.box(20.4, 224.6, 12, 3, 4.4, 4.7, 'otBlack', { under: true }); k.box(20.4, 226.15, 12, 0.08, 4.47, 4.63, 'otRib', { plain: true });
    }]
  });

  // ------------------------------------------------------------------ 4 Times Square: the drum of a screen on its corner, four great signs and a mast on top
  // Towards the square and 43rd Street dark glass in long silver bands, a round tower of clear glass at 42nd Street, a grid of grey stone on 42nd and to the east (photographs of 2008-2024)
  S('ftBand', { bay: 1.5, fh: 3.9, w: 1.46, h: 2.0, sill: 1.1, sp: '#75828a', wall: '#7c888f', mu: '#5a656c', gl: '#a9bfcf', f0: 0.34, bn: 1, bh: 0.22 }, 'tsBand'); S('ftDark', { sp: '#2f3a40', wall: '#3a454b', mu: '#4a555b', gl: '#9db4c0', bn: 1, bh: 0.2 }, 'tsBand'); S('ftBase', { sp: '#39423f', wall: '#454e4a', mu: '#2e3634', gl: '#a7bbb4', h: 1.7, sill: 1.5, bn: 1, bh: 0.3 }, 'tsBand');
  S('ftRound', { bay: 1.5, w: 1.45, fh: 3.9, h: 3.5, sill: 0.35, sp: '#8a99a3', wall: '#97a4ac', mu: '#8d9aa2', gl: '#cfe0ea', f0: 0.42, bl: 0.1 }, 'tsGlass'); S('ftStone', { bay: 2.9, w: 1.75, h: 2.25, sill: 0.85, wall: '#8f8b84', mu: '#4f565a' }, 'tsStone');
  L.add('fourTimes', { x: 86, z: 191, near: 300, high: 200, cut: [[89, 193.4, 4]],
    shell: function (k) {
      var G = [94.7, 222.5, 94.8, 220, 123.9, 220.2, 124.2, 161.5, 57.5, 161.9].concat(arc(57.6, 170.5, 8.6, -10, -104, 5), [62.4, 216.8, 65.9, 220.1, 71.2, 222.2]);
      solid(k, [66, 162, 124, 221], 200); solid(k, [50, 163, 66, 200], 45);
      k.flood = LIT; shops(k, G, 7, ['hush', 'lobby', 'coffee', 'gloss', 'nimbus', 'slurp', 'stiff', 'bank']); k.prism(G, 7, 43.3, 'ftBase', { top: 'tsRoof' });
      k.prism([60.7, 194.1, 65.7, 194.2, 65.6, 203.2, 70.6, 203.3, 70.7, 209.3, 73, 213.2, 77.5, 215.7, 86.3, 215.9, 86.3, 220, 123.9, 220.2, 124.2, 165, 60.9, 163.8], 43.3, 76, 'ftDark', { top: 'tsRoof' }); k.flood = null;
      var T1 = [65.6, 203.2, 70.6, 203.3, 71, 210, 74.1, 214.2, 78.2, 215.8, 86.3, 215.9, 86.3, 220, 123.9, 220.2, 124.1, 171, 114.4, 167.4, 65.8, 167.1], T2 = [70.8, 170.6, 70.6, 208.6, 73.5, 213.7, 77.5, 215.7, 86.3, 215.9, 86.3, 220, 123.9, 220.2, 124.1, 183.3, 120.7, 170.9];
      // glass toward the square, stone toward 42nd Street and the east
      var side = function (i, x0, z0, x1, z1) { return Math.min(x0, x1) > 78 ? { s: 'ftStone' } : Math.min(z0, z1) > 203 && x0 !== x1 ? { s: 'ftRound' } : null; };
      k.prism(T1, 76, 116.3, 'ftBand', { each: side, top: 'tsRoof' }); k.prism(T2, 116.3, 196, 'ftBand', { each: side, top: 'tsRoof' });
      k.prism([71, 182.9, 71.1, 204.2, 77.2, 212.8, 85, 215.5, 105.7, 215.6, 115.7, 211.6, 120.2, 203.8, 120.1, 182.6, 114.1, 174.2, 106, 171.6, 85.2, 171.5, 75.7, 174.9], 196, 214.3, 'ftBand', { top: 'tsRoof' });
      // the four signs' frame and the mast
      k.prism([87, 184, 87, 206, 105, 206, 105, 184], 214.3, 222.7, 'tsLouvre', { top: 'tsRoof' });
      [[105.5, 167.6, 85.5, 167.6, 0, 1], [66.6, 183.5, 66.6, 203.5, 1, 0], [85.5, 219, 105.5, 219, 0, -1], [123.6, 203.5, 123.6, 183.5, -1, 0]].forEach(function (f) {
        var mx = (f[0] + f[2]) / 2 + f[4] * 0.8, mz = (f[1] + f[3]) / 2 + f[5] * 0.8, i, u; k.box(mx, mz, f[4] ? 1.2 : 20.6, f[4] ? 20.6 : 1.2, 203, 224, 'tsDark', { top: 'tsDark', under: true }); scr(f.slice(0, 4), 203.6, 223.6, { ads: ['kerb'], kind: 'poster', k: 1.5, off: 0.3, rim: 0.5 });
        // what holds it: struts back to the core, and down to the roof below
        for (i = -1; i < 2; i += 2) { u = i * 8; k.tube([[mx + (f[4] ? 0 : u), 221, mz + (f[4] ? u : 0)], [f[4] ? 95.5 - f[4] * 15 : mx + u, 213, f[4] ? mz + u : 194 - f[5] * 15]], 0.3, 4, 'tsSteel'); k.tube([[mx + (f[4] ? 0 : u), 203, mz + (f[4] ? u : 0)], [f[4] ? 95.5 - f[4] * 23 : mx + u, 196, f[4] ? mz + u : 194 - f[5] * 21]], 0.3, 4, 'tsSteel'); }
      });
      k.lathe(95.5, 193.4, [[5, 222.7], [3.6, 247], [2.1, 249], [1.9, 290], [1.1, 291], [0.8, 326], [0.25, 327], [0.2, 341.7]], 8, 'tsLouvre', { win: 24 });
      // the drum: one screen seven floors high, with the windows left dark in rows
      scr(arc(57.6, 170.5, 8.9, 14, -108, 10), 8.5, 42.5, { round: true, ads: ['news', 'fizz', 'nimbus', 'express', 'goat', 'band', 'air', 'gus'], t: 9, off: 0.35, k: 1.1 });
      scr(arc(57.6, 170.5, 8.9, 14, -108, 10), 6.6, 8.3, { round: true, kind: 'stocks', off: 0.4 });
      for (var wr = 0; wr < 6; wr++) for (var wc = 0; wc < 7; wc++) if ((wr + wc) & 1) { var wa = (4 - wc * 16) * Math.PI / 180, wy = 17.2 + wr * 4.1; k.at(57.6 + Math.sin(wa) * 9.28, 170.5 - Math.cos(wa) * 9.28, Math.PI - wa); k.quad([-0.55, wy, 0.1], [0.55, wy, 0.1], [0.55, wy + 1.35, 0.1], [-0.55, wy + 1.35, 0.1], 'thWin'); k.box(0, 0, 1.3, 0.1, wy - 0.1, wy + 1.45, 'tsDark', { plain: true }); } k.at();
      scr([49.8, 175.8, 57.9, 202.0], 14, 26, { ads: 'shop', t: 8 }); scr([58.6, 204.6, 62.2, 216.4], 9, 34, { ads: 'film', t: 9 }); scr([100, 161.6, 70, 161.8], 9, 21, { ads: 'calm', t: 10 });
      scr([72.5, 222.4, 93.5, 222.4], 9, 22, { ads: 'food', t: 8 });
    },
    detail: function (k) { k.box(83, 223.6, 21, 3, 5.2, 5.6, 'tsSteel', { under: true }); for (var x = 74; x < 93; x += 3.2) k.box(x, 223.6, 0.12, 2.8, 4.9, 5.2, 'tsLamp', { plain: true }); for (var a = 0; a < 4; a++) { var s = a & 1 ? 1 : -1, t = a & 2 ? 1 : -1; k.tube([[95.5 + s * 11, 226, 193.4 + t * 11], [95.5 + s * 2, 247, 193.4 + t * 2]], 0.22, 5, 'tsSteel'); } }
  });

  // ------------------------------------------------------------------ 3 Times Square: a glass wedge rising to a blade over the round corner on 42nd Street
  S('t3Grid', { bay: 2.9, w: 1.95, h: 2.35, sill: 0.75, wall: '#bdb9b1', mu: '#5f666a', gl: '#c3d6e2' }, 'tsStone'); S('t3Brown', { kind: 0, tex: 'stone', wall: '#6d5546', jw: 0.7, jh: 0.5 }); S('t3Bay', { kind: 1, bay: 3.1, fh: 4.9, w: 2.3, h: 4.2, sill: 0.4, n: 3, mw: 0.08, dep: 0.3, px: 1, py: 3, fr: 0.06, tex: 'stone', wall: '#6d5546', mu: '#2c2a29', bl: 0, e: 0, lit: 3 });
  L.add('threeTimes', { x: -40, z: 190, near: 280, high: 150, cut: [[-34.4, 202.9, 4]],
    shell: function (k) {
      var C = arc(-29, 212, 11.1, 180, 62, 6), P = [-20.2, 202.4, -20.2, 179.4, -17.1, 179.2, -17.1, 164.8, -20.5, 161.6, -62.5, 161.5, -62.6, 163.9, -67.2, 163.9, -67.3, 192.3, -56.9, 192.4, -56.9, 218.8, -39.1, 218.9].concat(C);
      solid(k, [-57, 162, -19, 219], 130); solid(k, [-67, 164, -56, 192], 36);
      k.flood = LIT; shops(k, P, 7, ['goat', 'toys', 'lobby', 'donut', 'sublet', 'fizz', 'kerb', 'oops']); k.prism(P, 7, 36.6, 'tsGlass', { top: 'tsRoof' }); k.flood = null;
      k.prism([-67.2, 163.9, -67.3, 192.3, -56.9, 192.4, -56.9, 218.8, -32.1, 218.2, -26.1, 221.7, -17.9, 207.7, -20.2, 202.4, -20.2, 179.4, -18.8, 170, -26.7, 163.8], 36.6, 86.3, 't3Grid', { top: 'tsRoof', each: function (i, x0, z0, x1, z1) { return Math.max(x0, x1) > -33 && Math.max(z0, z1) > 181 ? { s: 'tsBlue' } : null; } });
      k.prism([-56.8, 163.8, -56.8, 199.2, -53.2, 218.8, -32.1, 218.2, -26.1, 221.7, -17.9, 207.7, -20.2, 202.4, -20.2, 179.4, -18.8, 170, -26.7, 163.8], 86.3, 131.3, 't3Grid', { top: 'tsRoof', each: function (i, x0, z0, x1, z1) { return Math.max(x0, x1) > -33 && Math.max(z0, z1) > 181 ? { s: 'tsBlue' } : null; } });
      k.prism([-54.1, 205.7, -26.1, 221.7, -17.9, 207.7, -20.2, 202.4, -20.2, 179.4, -18.8, 170, -25, 170, -25.2, 203.3], 131.3, 146, 'tsBlue', { top: 'tsRoof' });
      k.prism([-35.2, 207.7, -30.5, 219.1, -26.1, 221.7, -17.9, 207.7, -18.8, 204.8, -35.1, 201.2], 146, 166.8, 'tsBlue', { top: 'tsRoof' }); k.tube([[-24, 166, 210], [-24, 178, 210]], 0.2, 6, 'tsSteel'); k.box(-37.5, 179.5, 28, 11, 131.3, 141.8, 't3Grid', { top: 'tsRoof' }); k.box(-40, 194.5, 14, 19, 131.3, 149.7, 't3Grid', { top: 'tsRoof' });
      // the round corner of 42nd Street: a row of small screens over the shops, two floors of brown stone with bays of glass between pilasters, one great curved screen, a plain black drum above
      k.lathe(-29, 212, [[11.5, 6.6], [11.5, 9.6]], 30, 'tsDark'); scr(arc(-29, 212, 11.6, 184, 62, 10), 6.9, 9.3, { round: true, ads: 'shop', t: 8, off: 0.12, rim: 0.1 }); k.flood = LIT; k.lathe(-29, 212, [[11.35, 9.6], [11.35, 19.4]], 30, 't3Bay', { win: 71.3 }); k.lathe(-29, 212, [[11.4, 19.2], [12.1, 19.6], [12.1, 20.2], [11.4, 20.6]], 30, 't3Brown'); k.lathe(-29, 212, [[11.4, 9.5], [11.9, 9.8], [11.9, 10.4], [11.4, 10.6]], 30, 't3Brown');
      for (var q = 0; q < 9; q++) { var qa = (186 - q * 15.6) * Math.PI / 180; [-1.6, 1.6].forEach(function (e) { var A = qa + e * Math.PI / 180; k.at(-29 + Math.sin(A) * 11.6, 212 - Math.cos(A) * 11.6, Math.PI - A); k.box(0, 0, 0.42, 0.6, 10.4, 19.4, 't3Brown', { plain: true }); }); } k.at(); k.flood = null;
      k.lathe(-29, 212, [[12.2, 20.6], [12.2, 33.4], [11.3, 33.5], [11.3, 47], [10.8, 47.4]], 30, 'tsDark'); k.cap(arc(-29, 212, 12.2, 0, 348, 29), 20.6, 'tsDark', { down: true }); k.cap(arc(-29, 212, 10.8, 0, 348, 29), 47.4, 'tsRoof'); scr(arc(-29, 212, 12.3, 184, 62, 12), 21, 33, { round: true, ads: 'film', t: 9, k: 1.05, off: 0.12, rim: 0.12 });
      [[150, 'PIGGY BANK'], [100, 'PIGGY BANK']].forEach(function (e) { var A = e[0] * Math.PI / 180; k.at(-29 + Math.sin(A) * 12.1, 212 - Math.cos(A) * 12.1, Math.PI - A); k.letters(e[1], 0, 11.4, 0, 0.95, 'tsLamp', { r: 0.8 }); }); k.at();
      // 43rd Street: one tall board wrapped round the cut corner, and a blade of light far above it
      scr([-17, 180, -17, 165, -20.4, 161.6, -32, 161.6], 8.5, 34.5, { ads: 'big3', t: 7.5, face: [0.62, 0.5] }); k.box(-19.8, 166, 1.2, 5.4, 46, 96, 'tsSteel', { top: 'tsSteel', under: true }); scr([-19.1, 168.6, -19.1, 163.4, -20.4, 163.2], 47, 95, { ads: ['tide', 'nimbus', 'band'], t: 9, off: 0.05, rim: 0.1 });
      scr([-56.5, 219, -40.5, 219], 8, 20, { ads: 'shop', t: 8 });
    }
  });

  // ------------------------------------------------------------------ 5 Times Square: green glass cut at odd angles, 42nd Street
  S('fvGlass', { sp: '#66777f', wall: '#a3adb2', mu: '#8b979d', gl: '#c6dceb', f0: 0.42, h: 2.3, sill: 1.2 }, 'tsGlass'); S('fvSilv', { kind: 0, tex: 'stucco', wall: '#b9bec1', jw: 0, jh: 0, metal: 0.75, rough: 0.3 }); S('fvRed', { kind: 4, tex: 'stucco', wall: '#ff3a2a', sp: '#c4241c', glow: 1.7, grit: 0 });
  var PI = Math.PI, DISC = [['N', '#e8b80a'], ['Q', '#e8b80a'], ['R', '#e8b80a'], ['W', '#e8b80a'], ['S', '#7c8286'], ['1', '#d0342c'], ['2', '#d0342c'], ['3', '#d0342c'], ['7', '#8f3d9a']]; DISC.forEach(function (c) { S('fvD' + c[0], { kind: 0, tex: 'stucco', wall: c[1], jw: 0, jh: 0, rough: 0.5 }); });
  L.add('fiveTimes', { x: -41, z: 277, near: 260, high: 150, cut: [[-41.3, 277.3, 4]],
    shell: function (k) {
      var P = [-63.9, 258.8, -63.9, 283.5, -55.2, 283.6, -55.1, 313.1, -19, 313, -19.1, 254.2, -38.5, 257, -38.6, 253.7, -54.8, 253.7, -54.8, 258.8]; solid(k, [-55, 254, -19, 313], 160); solid(k, [-64, 259, -55, 283], 100);
      k.flood = LIT; shops(k, P, 7.5, ['burger', 'gloss', 'lobby', 'huff', 'hush', 'jersey', 'coffee', 'stiff']); k.prism(P, 7.5, 37.5, 'fvGlass', { top: 'tsRoof' }); k.flood = null;
      k.prism([-62.8, 258.8, -59.9, 283.5, -55.2, 283.6, -55.1, 313.1, -19, 313, -19.1, 254.2, -38.5, 257, -38.6, 253.7, -54.8, 253.7, -54.8, 258.8], 37.5, 106, 'fvGlass', { top: 'tsRoof' });
      k.prism([-62.8, 258.8, -59.9, 283.5, -55.2, 283.6, -55.1, 313.1, -21.4, 309.7, -19.1, 254.2, -38.5, 257, -38.6, 253.7, -54.8, 253.7, -54.8, 258.8], 106, 142, 'fvGlass', { top: 'tsRoof' });
      k.prism([-55.1, 313.1, -21.4, 309.7, -19.1, 254.2, -38.5, 257, -38.6, 253.7, -54.8, 253.7], 142, 159, 'fvGlass', { top: 'tsRoof' }); k.prism([-46.8, 312.3, -21.4, 309.7, -19.1, 254.2, -28.7, 255.5, -29.6, 280.6, -44.7, 280.5], 159, 171.5, 'fvGlass', { top: 'tsRoof' });
      // the great slanting edge that catches the light, from the street to the top
      k.poly([[-38.55, 37.5, 256.9], [-38.55, 159, 256.9], [-30, 159, 255.4]], 'tsWhite'); k.box(-25, 285, 2, 40, 171.5, 172, 'tsSteel');
      // after photographs (2021): on the corner a drum of silver blades with three curved screens, over it a slim ladder of dark steel with red letters down both faces; slanted boards on either side; on 42nd Street the subway door under its row of coloured discs
      var cx = -21.7, cz = 256.8, q, y, A = [], t, E;
      for (q = 0; q <= 14; q++) { t = PI * (0.98 - 1.46 * q / 14); A.unshift(cx + 4.62 * Math.cos(t), cz - 4.62 * Math.sin(t)); }
      k.lathe(cx, cz, [[4.35, 7.5], [4.35, 36], [4.75, 36.1], [4.75, 37.4], [0, 37.5]], 24, 'fvSilv');
      for (y = 7.6; y < 36; y += 0.62) k.lathe(cx, cz, [[4.35, y], [4.62, y + 0.1], [4.62, y + 0.3], [4.35, y + 0.42]], 20, 'fvSilv');
      [[8.4, 16.4], [18.4, 24.6], [27.4, 34.6]].forEach(function (r) { scr(A, r[0], r[1], { ads: 'food', t: 8, off: 0.25, rim: 0.2 }); });
      cx = -18.6; cz = 253.7; [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]].forEach(function (o) { k.box(cx + o[0], cz + o[1], 0.24, 0.24, 37.4, 100, 'tsDark', { plain: true }); });
      for (y = 38; y < 100; y += 2) { k.box(cx, cz, 1.95, 1.95, y, y + 0.14, 'tsDark', { plain: true, under: true }); [[-0.9, 0.9], [0.9, -0.9]].forEach(function (o) { k.tube([[cx + o[0], y, cz - 0.95], [cx + o[1], y + 2, cz - 0.95]], 0.05, 4, 'tsDark'); k.tube([[cx + 0.95, y, cz + o[0]], [cx + 0.95, y + 2, cz + o[1]]], 0.05, 4, 'tsDark'); }); }
      'ERNEST AND YOUNGER'.split('').forEach(function (c, n) { if (c === ' ') return; [[cx, cz - 1.05, PI], [cx + 1.05, cz, PI / 2]].forEach(function (f) { k.at(f[0], f[1], f[2]); k.letters(c, 0, 96.2 - n * 3.35, 0.06, 2.35, 'fvRed', { r: 0.5 }); }); }); k.at();
      scr([-19, 312, -19, 294], 9, 21, { ads: 'food', t: 8 }); scr([-18.4, 292, -17.6, 266], 9, 27, { ads: 'big', t: 8.5 }); scr([-28.6, 254.6, -37.8, 256], 9, 29, { ads: 'shows', t: 8 }); scr([-39.4, 253.4, -54.4, 253.6], 9.5, 24, { ads: 'film', t: 8 }); scr([-19, 293, -19, 263], 29, 31, { kind: 'stocks' });
      k.box(-46.8, 252.6, 13, 2.2, 5.6, 7.3, 'tsSteel', { plain: true, under: true }); k.at(-46.8, 251.5, PI); k.letters('SUBWAY', 0, 7.4, 0.1, 1.5, 'fvSilv', { r: 1 });
      DISC.forEach(function (c, n) { E = []; for (q = 0; q < 14; q++) E.push([(n - 4) * 1.15 + 0.48 * Math.cos(q / 7 * PI), 6.45 + 0.48 * Math.sin(q / 7 * PI), 0.06]); k.poly(E, 'fvD' + c[0]); k.letters(c[0] === 'Q' ? 'O' : c[0], (n - 4) * 1.15, 6.17, 0.1, 0.56, n < 4 ? 'tsDark' : 'tsWhite', { r: 0.7 }); }); k.tube([[-3.4, 6.4, 0.16], [-3.18, 6.12, 0.16]], 0.045, 4, 'tsDark'); k.at();
    }
  });

  // ------------------------------------------------------------------ Times Square Tower (7 Times Square): a glass wedge with long zigzags of light
  L.add('sevenTimes', { x: 36, z: 294, near: 280, high: 200, cut: [[36.4, 293.8, 4]],
    shell: function (k) {
      var P = [13.7, 254.8, 13.8, 313.1, 55.6, 313, 39.8, 254.7]; solid(k, [14, 255, 47, 313], 210);
      k.flood = LIT; shops(k, P, 8.5, ['lobby', 'kerb', 'lobby', 'tardy', 'slurp', 'bank'], { b: 10 }); k.flood = null; k.prism(P, 8.5, 205.3, 'tsBlue', { top: 'tsRoof' }); k.poly([[13.75, 205.3, 254.8], [13.8, 221.6, 313.1], [13.8, 205.3, 313.1]], 'tsBlue'); k.poly([[39.8, 205.3, 254.7], [55.6, 205.3, 313], [55.6, 221.6, 313]], 'tsBlue'); k.poly([[13.8, 205.3, 313.1], [13.8, 221.6, 313.1], [55.6, 221.6, 313], [55.6, 205.3, 313]].reverse(), 'tsBlue');
      k.poly([[13.75, 205.3, 254.8], [39.8, 205.3, 254.7], [55.6, 221.6, 313], [13.8, 221.6, 313.1]].reverse(), 'tsGlass');
      // the zigzags: thin lines of light over the glass, on the north and the two long sides
      var zig = function (x0, z0, x1, z1, nx, nz, n, y0, y1) { for (var i = 0; i < n; i++) { var a = i & 1, ya = y0 + (y1 - y0) * i / n, yb = y0 + (y1 - y0) * (i + 1) / n, p = a ? [x1, z1] : [x0, z0], q = a ? [x0, z0] : [x1, z1]; k.tube([[p[0] + nx * 0.25, ya, p[1] + nz * 0.25], [q[0] + nx * 0.25, yb, q[1] + nz * 0.25]], 0.24, 4, 'tsLamp'); } };
      zig(13.75, 254.8, 39.8, 254.7, 0, -1, 7, 38, 205); zig(13.75, 254.8, 13.8, 313.1, -1, 0, 4, 38, 205); zig(39.8, 254.7, 55.6, 313, 0.96, -0.26, 4, 38, 205);
      scr([33, 250.7, 20, 250.7], 4.5, 5.5, { kind: 'sign', s: 'SUBWAY', off: 0.1, k: 1.3 }); k.box(26.5, 252.6, 15, 3.8, 4.4, 5.6, 'tsDark', { under: true }); scr([53, 303.6, 39.8, 254.6, 13.7, 254.6, 13.7, 300], 10, 13.2, { kind: 'news', k: 1.1 }); scr([44.6, 272.2, 39.8, 254.6, 13.7, 254.6, 13.7, 274], 14.5, 36.5, { ads: ['band', 'car', 'nimbus', 'pigeon', 'tide', 'hale', 'maybe', 'huff'], t: 9, k: 1.05 });
    },
    detail: function (k) { k.box(26.5, 252.6, 15, 4, 5.4, 5.8, 'tsSteel', { under: true }); ['tsNeonR', 'tsNeonB', 'tsLamp', 'tsWarm', 'tsNeonR', 'tsNeonB'].forEach(function (c, i) { var x = 32.2 - i * 2.3; k.poly(ring(0, 0, 0, 0.8, 16).map(function (p) { return [x - p[0], 7.4 + p[1], 254.35]; }), c); }); for (var i = 0; i < 6; i++) k.box(20.5 + i * 2.4, 254.3, 0.25, 0.3, 0.15, 8, 'tsSteel', { plain: true }); }
  });

  // ------------------------------------------------------------------ the Paramount Building: brick steps up to a globe between four clocks
  S('tsBrickP', { kind: 0, jw: 0, jh: 0 }, 'tsBrick');
  // (js/city/landmarks/timessquare-paramount.js)
  function ring(x, y, z, r, n) { var P = [], i; for (i = 0; i < n; i++) { var a = i * 2 * Math.PI / n; P.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]); } return P; }
  function bar(x, y, a, w, l, z) { var s = Math.sin(a), c = Math.cos(a); return [[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l / 2], [-w / 2, l / 2]].map(function (p) { return [x + p[0] * c + p[1] * s, y - p[0] * s + p[1] * c, z]; }); }

  // ------------------------------------------------------------------ One Astor Plaza (1515 Broadway): a brown slab whose corners run up into fins
  S('a1Hall', { kind: 1, bay: 3.42, fh: 7.5, w: 3.3, h: 7.2, sill: 0.15, n: 1, dep: 0.25, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#26282a', mu: '#3c4043', gl: '#c4cdd0', f0: 0.2, bl: 0, e: 0, lit: 3, rough: 0.5 }); S('a1Glass', { kind: 1, bay: 1.55, fh: 3.8, w: 1.38, h: 2.75, sill: 0.5, n: 1, dep: 0.12, px: 1, py: 1, span: 1, tex: 'stucco', wall: '#8b8780', sp: '#4c5a66', mu: '#77746e', gl: '#b7cde0', f0: 0.34, bl: 0.15, e: 0, rough: 0.35 }); S('a1Stone', { kind: 0, tex: 'stone', wall: '#8f887d', jw: 3.1, jh: 1.9, rough: 0.8 });
  L.add('broadway1515', { x: -67, z: 32, near: 280, high: 180, cut: [[-67.2, 32.4, 4]],
    shell: function (k) {
      var B = [-105.6, 7, -25.4, 2.5, -24.3, 10.5, -17.5, 8.1, -17.2, 57.6, -24.1, 55.7, -25.1, 63.5, -108.6, 60.5]; solid(k, [-106, 5, -25, 62], 40); solid(k, [-25, 9, -17.5, 57], 30);
      k.flood = LIT; shops(k, B, 8, ['nimbus', 'lobby', 'jelly', 'stiff', 'fluff', 'donut', 'sale', 'air']); k.prism(B, 8, 30.5, 'a1Hall', { top: 'tsRoof' }); k.prism([-105.6, 7, -25.4, 2.5, -31.4, 4.1, -31.2, 43.2, -36.8, 59.9, -108.6, 60.5], 30.5, 36, 'a1Stone', { top: 'tsRoof' }); k.flood = null;
      // the shaft is a pinwheel: stone corners that each lean past the glass one way round; four of them end in a fin
      var stone = function (i, x0, z0, x1, z1) { return Math.hypot(x1 - x0, z1 - z0) < 30 ? { s: 'a1Stone' } : null; };
      k.prism([-110.2, 6.9, -104.7, 6.9, -104.7, 8.4, -70.1, 8.4, -68, 4.4, -67.2, 4.4, -67.2, 5.4, -56.4, 5.4, -56.4, 10.9, -57.9, 10.9, -57.9, 45.5, -53.6, 47.9, -55, 48.6, -55, 59.3, -60.5, 59.3, -60.5, 57.6, -95.1, 57.6, -97.3, 61.8, -98, 61.8, -98, 60.6, -109, 60.6, -109, 55.4, -107.4, 55.4, -107.4, 20.4, -111.6, 18, -110.2, 17.7], 36, 200, 'a1Glass', { top: 'tsRoof', each: stone });
      k.prism([-98, 6.3, -93.5, 9.8, -71, 9.8, -68, 4.4, -67.2, 4.4, -67.2, 17.7, -55.6, 17.7, -59.3, 21, -59.3, 44.6, -53.6, 47.9, -53.8, 48.3, -67.2, 48.3, -67.2, 60, -71.5, 56.2, -94, 56.2, -97.3, 61.8, -98, 61.8, -98, 48.3, -109.6, 48.3, -105.8, 45, -105.8, 21, -111.6, 18, -111.4, 17.7, -98, 17.7], 200, 213.4, 'a1Stone', { top: 'tsRoof' });
      // each fin: its tip, the two corners it slopes down to
      [[-67.2, 4.4, -67.2, 18, -75.5, 18.6], [-53.6, 48.2, -68, 48.2, -68, 39.8], [-98, 61.8, -98, 47.6, -89.2, 47.6], [-111.6, 17.8, -96.8, 17.8, -96, 27]].forEach(function (f) {
        var t = [f[0], 224.6, f[1]], a = [f[2], 214.6, f[3]], b = [f[4], 214.6, f[5]], g = function (p) { return [p[0], 213.3, p[2]]; }, both = function (p, q, r, s) { k.quad(p, q, r, s, 'a1Stone', { plain: true }); k.quad(s, r, q, p, 'a1Stone', { plain: true }); };
        both(t, a, b, b); both(g(t), g(a), a, t); both(g(b), g(t), t, b); both(g(a), g(b), b, a);
      });
      [24.8, 33, 41, 51].forEach(function (z) { k.lathe(z > 50 ? -76 : -74.8, z, [[3.4, 213.4], [3.4, 216.4], [3, 216.6]], 12, 'tsSteel'); }); k.tube([[-82.5, 213, 28.5], [-82.5, 234, 28.5]], 0.25, 6, 'tsSteel');
      // the hall of glass on Broadway: three tall floors behind steel fins; inside it hang the show's great yellow sheet and the news; outside a screen at 45th Street, a tall one on the corner of 44th
      var hz; for (hz = 0; hz <= 14; hz++) k.box(-17.05, 9.2 + hz * 3.42, 0.5, 0.14, 8, 30.9, 'tsSilver', { plain: true }); [8.1, 15.5, 23, 30.6].forEach(function (y) { k.box(-17.15, 33, 0.3, 49.4, y, y + 0.28, 'tsDark', { plain: true, under: true }); });
      scr([-17.2, 45, -17.2, 18], 23.4, 30.3, { ads: ['moose', 'chowder'], t: 14, off: 0.02, rim: 0 }); scr([-17.2, 56, -17.2, 22], 8.5, 15.3, { ads: ['news', 'express'], t: 14, off: 0.02, rim: 0 }); scr([-16.6, 21, -17, 8.6, -24, 6.6], 8.6, 16.4, { ads: 'big3', t: 9 });
      [[56.6, 15.5], [9.0, 17]].forEach(function (e, n) { k.box(-15.6, e[0], 2.6, 0.5, e[1], e[1] + 14.5, 'tsDark', { under: true }); scr([-16.8, e[0] + 0.26, -14.4, e[0] + 0.26], e[1] + 0.2, e[1] + 14.3, { ads: n ? 'shows' : 'film', t: 12, off: 0.02, rim: 0.05 }); scr([-14.4, e[0] - 0.26, -16.8, e[0] - 0.26], e[1] + 0.2, e[1] + 14.3, { ads: n ? 'shows' : 'film', t: 12, off: 0.02, rim: 0.05 }); });
      // the corner of 44th Street: a great portrait board on a frame, set slantwise over the way in, whose own sign glows white
      k.prism([-29, 63.6, -26.4, 60.6, -18.6, 58.6, -18.6, 59.8, -27.6, 65.4], 16.6, 34.5, 'tsDark', { top: 'tsDark' }); k.cap([-29, 63.6, -26.4, 60.6, -18.6, 58.6, -18.6, 59.8, -27.6, 65.4], 16.6, 'tsDark', { down: true }); scr([-27.8, 65.6, -18.5, 60.0], 17.2, 34, { ads: ['pigeon', 'tide', 'band', 'hale', 'nimbus'], t: 10, k: 1.05 });
      k.at(-20.9, 60.9, 0.6); k.box(0, 0, 9, 0.4, 12.6, 15.6, 'tsLamp', { plain: true, under: true }); k.letters('CHANNEL 6', -0.5, 13.6, 0.24, 1.05, 'tsNeonB', { r: 0.8 }); k.at();
      scr([-30, 3, -56, 4.4], 9, 22, { ads: 'shows', t: 9 });
      // its theatre's canopy on 44th Street
      k.box(-52, 66.4, 26, 5.6, 5.2, 7.4, 'tsDark', { top: 'tsRoof', under: true }); scr([-65, 63.7, -65, 69.2, -39, 69.2, -39, 63.7], 5.3, 7.3, { kind: 'bulbs', c: '#101a30', off: 0.1 }); scr([-61, 69.2, -43, 69.2], 5.4, 7.2, { kind: 'sign', s: 'w:moose', off: 0.2 });
    }
  });

  // ------------------------------------------------------------------ the Marquis: two concrete slabs bridged over a drum of lifts, above a screen as long as the block
  S('mqDrum', { bay: 1.7, w: 1.64, fh: 3.9, h: 3.75, sill: 0.08, sp: '#1b1f22', wall: '#23282b', mu: '#30363a', gl: '#a9b8c0', f0: 0.4, bl: 0.05, lit: 2 }, 'tsGlass');
  L.add('marquis', { x: -84, z: -46, near: 300, high: 150, cut: [[-83.9, -45.9, 4]],
    shell: function (k) {
      var B = [-132, -62.4, -125, -62.4, -125.1, -75.5, -37.1, -75.5, -34.1, -63.2, -28.9, -30.1, -26.1, -16, -137.4, -16, -142.1, -17.3, -142.1, -30, -154.8, -30, -154.8, -46.3, -132.2, -46.3];
      solid(k, [-137, -75, -36, -16], 150); solid(k, [-36, -62, -30, -16], 30); solid(k, [-155, -46, -137, -30], 38);
      k.flood = LIT; shops(k, B, 8.4, ['toys', 'gloss', 'lobby', 'fizz', 'sublet', 'hush', 'burger', 'moose'], { b: 9.5 }); k.prism(B, 8.4, 38.5, 'tsConc', { top: 'tsRoof' }); k.flood = null;
      var N = [-125.1, -75.5, -39, -75.5, -39, -63.1, -120.7, -62.3, -125.1, -62.4], U = [-142.1, -30, -30.2, -30.1, -30.2, -18, -34.6, -18, -34.7, -16, -137.4, -16, -137.5, -17.3, -142.1, -17.3];
      // the ends toward Broadway and the west are bare concrete, cut by one long slot of windows
      var end = function (i, x0, z0, x1, z1) { return Math.abs(x1 - x0) < 6 ? { s: 'tsConcP' } : null; };
      k.prism(N, 38.5, 150.6, 'tsConc', { top: 'tsRoof', each: end }); k.prism(U, 38.5, 150.6, 'tsConc', { top: 'tsRoof', each: end });
      // floors between the slabs, set back more and more: the hollow above the terrace
      k.prism([-42.3, -63.1, -42.3, -30.1, -120.7, -30.1, -120.7, -62.4], 38.5, 51.4, 'tsGlass', { top: 'tsRoof' }); k.prism([-48.4, -63.1, -48.4, -30.1, -120.7, -30.1, -120.7, -62.4], 51.4, 64, 'tsGlass', { top: 'tsRoof' }); k.prism([-51.8, -63.1, -51.8, -30.1, -69, -30.1, -69, -62.6], 64, 103.6, 'tsGlass', { top: 'tsRoof' }); k.prism([-68.2, -63.1, -68.2, -30.1, -120.7, -30.1, -120.7, -62.4], 64, 148.1, 'tsGlass', { top: 'tsRoof' });
      k.prism([-120.7, -65.5, -112, -65.5, -112, -63.6, -77.6, -63.6, -77.5, -29, -112, -28.9, -112, -27.3, -120.6, -27.3, -128, -39.9, -128.1, -52.7], 150.6, 156, 'tsConcP', { top: 'tsRoof' }); k.prism([-112.2, -63.6, -77.7, -63.6, -77.5, -29.1, -112, -28.9], 156, 168.3, 'tsBrown', { top: 'tsRoof' });
      k.lathe(-99, -46.5, [[10.2, 168.3], [10.2, 175], [9.4, 175.9]], 20, 'tsGlass', { win: 64 }); k.cap(arc(-99, -46.5, 9.4, 0, 342, 19), 175.9, 'tsRoof');
      // the drum in front: a round restaurant of black mirror glass over the boards. Two rows of boards since 2014: one as long as the block above, four smaller below, all in black
      k.lathe(-39.2, -46.4, [[12.6, 33.3], [12.6, 41]], 28, 'mqDrum', { win: 80 }); k.lathe(-39.2, -46.4, [[12.9, 41], [12.9, 41.7], [12.4, 41.8]], 28, 'tsDark'); k.cap(arc(-39.2, -46.4, 12.6, 0, 345, 23), 41.7, 'tsRoof');
      k.prism([-37.6, -75.7, -36.3, -75.7, -20.2, -16, -27, -16], 8.3, 34.4, 'tsDark', { top: 'tsRoof' }); k.cap([-37.6, -75.7, -36.3, -75.7, -20.2, -16, -27, -16], 8.3, 'tsDark', { down: true }); k.flood = null;
      scr([-27, -16, -20.2, -16, -36.3, -75.6], 20.4, 33.4, { ads: ['nimbus', 'tide', 'fizz', 'air', 'express', 'kerb', 'goat', 'car'], t: 11, k: 1.1, off: 0.3, rim: 0.3 });
      (function () { var a = [-20.2, -16], b = [-36.3, -75.6], p = function (t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }; [[0.01, 0.22, 'shows'], [0.235, 0.49, 'shop'], [0.505, 0.76, 'food'], [0.775, 0.99, 'film']].forEach(function (q, i) { var A = p(q[0]), B = p(q[1]); scr([A[0], A[1], B[0], B[1]], 9.6, 18.6, { ads: q[2], t: 8 + i, off: 0.3, rim: 0.12 }); }); })();
      scr([-36.4, -75.8, -44, -75.8], 9.6, 33.2, { ads: 'big3', t: 9.5, off: 0.2 });
      // canopies of the hotel and its theatre
      k.box(-26, -23, 4, 9, 4.8, 5.8, 'tsDark', { top: 'tsRoof', under: true }); scr([-23.9, -18.6, -23.9, -27.4], 4.9, 5.7, { kind: 'bulbs', c: '#3a2a10', b: 0.24, off: 0.06 }); scr([-35.6, -70.0, -33.9, -63.4], 5.4, 8, { kind: 'sign', s: 'w:gold', off: 1.2 });
    }
  });

  // ------------------------------------------------------------------ 1540 Broadway: glass turned against itself, a prow and a spire
  S('bmGlass', { sp: '#1c2b3c', wall: '#33424f', mu: '#3d4c5a', gl: '#8fb2d2', f0: 0.34, bl: 0.12 }, 'tsGlass'); S('bmPale', { sp: '#9fc6cf', wall: '#8fb4bd', mu: '#6d8d97', gl: '#d9f2f2', f0: 0.2, bl: 0.85, e: 0 }, 'tsGlass');
  L.add('broadway1540', { x: 48, z: -42, near: 260, high: 150, cut: [[48.5, -41.9, 4]],
    shell: function (k) {
      var B = [12.6, -70.1, 13.3, -15.6, 69.9, -16.3, 69.5, -46, 80.4, -46.3, 80, -77, 44.1, -76.5, 44.1, -70.5]; solid(k, [13, -70, 80, -16], 20); solid(k, [32, -70, 80, -23], 160);
      k.flood = LIT; shops(k, B, 7.6, ['jelly', 'kerb', 'plunk', 'maybe', 'lobby', 'coffee', 'huff', 'stiff']); k.prism(B, 7.6, 18.5, 'bmGlass', { top: 'tsRoof' }); k.flood = null;
      k.prism([32.2, -57.3, 27.2, -40.4, 32.2, -23.1, 69.8, -23.1, 69.5, -46, 80.4, -46.3, 80.1, -69.7, 36.9, -69.6, 37.1, -57.4], 18.5, 131.9, 'bmGlass', { top: 'tsRoof' }); k.prism([32.2, -57.3, 28.4, -40.4, 32.2, -23.1, 69.8, -23.1, 69.3, -56.6, 41.1, -56.1], 131.9, 167.8, 'bmGlass', { top: 'tsRoof' });
      k.prism([40.8, -56.1, 40.9, -24.1, 69.8, -24.1, 69.3, -56.6], 167.8, 176, 'tsLouvre', { top: 'tsRoof' }); k.prism([33, -48.5, 42.5, -48.5, 42.5, -32, 33, -32], 167.8, 188.3, 'tsGreen', { top: 'tsRoof' });
      // panes of pale glass strewn in tall ladders over the dark ones
      for (var g = 0; g < 7; g++) [[74, 3], [52, 6], [45.5, 1.6]].forEach(function (c, i) { var y = 22.4 + g * 15.6 + i * 3.9, h = i === 1 ? 7.8 : 11.7; if (y + h < 131) k.wall(c[0], -69.95, c[0] - c[1], -69.95, y, y + h, 'bmPale'); });
      for (g = 0; g < 7; g++) k.wall(32.0, -56.4 + 0.4, 29.6, -47.6, 26 + g * 15.6, 33.8 + g * 15.6, 'bmPale');
      // the mast: a square lattice standing on the prow, a pyramid on top
      var M = [[24.9, -44.2], [32.4, -44.2], [32.4, -36.2], [24.9, -36.2]], p, q, y; for (var m = 0; m < 4; m++) {
        p = M[m]; q = M[(m + 1) % 4]; k.tube([[p[0], 167.8, p[1]], [p[0], 207.5, p[1]], [28.6, 219, -40.2]], 0.3, 4, 'tsSteel');
        for (y = 168; y < 206; y += 7.9) { k.tube([[p[0], y + 7.9, p[1]], [q[0], y + 7.9, q[1]]], 0.2, 4, 'tsSteel'); k.tube([[p[0], y, p[1]], [q[0], y + 7.9, q[1]]], 0.14, 3, 'tsSteel'); k.tube([[q[0], y, q[1]], [p[0], y + 7.9, p[1]]], 0.14, 3, 'tsSteel'); }
      }
      k.tube([[28.6, 168, -40.2], [28.6, 223, -40.2]], 0.35, 6, 'tsSteel');
      k.prism([15.3, -64.5, 19.6, -64.5, 19.6, -40.5, 15.3, -40.5], 18.5, 34.8, 'tsDark', { top: 'tsRoof' }); k.prism([16.4, -33, 24, -33, 24, -16.6, 16.4, -16.6], 18.5, 37.2, 'tsDark', { top: 'tsRoof' });
      scr([12.4, -69.8, 12.9, -45.5], 8, 18.4, { ads: ['donut', 'jelly', 'jersey', 'maybe'], t: 9 }); scr([15.2, -64.4, 15.2, -40.6], 20, 34.6, { ads: ['toys', 'moose', 'donut', 'plunk', 'jelly', 'fizz', 'jersey', 'maybe'], t: 8 }); scr([12.95, -44, 13.05, -15.35, 30, -15.5], 8, 16, { ads: ['kerb', 'huff', 'stiff', 'jelly', 'plunk'], t: 8 }); scr([12.95, -44, 13.05, -15.35, 30, -15.5], 16.4, 18.4, { kind: 'stocks' }); scr([16.3, -33, 16.3, -16.5, 24, -16.5], 20, 37, { ads: 'big2', t: 8 });
      k.prism([13, -47, 13, -44, 20, -44, 20, -47], 18.5, 46, 'tsDark', { top: 'tsRoof' }); scr([12.9, -47.4, 12.9, -43.6], 30, 45, { kind: 'glow', c: '#ff2f6e', c2: '#3a4cff', wave: 1 }); scr([26, -70.3, 12.6, -70.3], 8, 24, { ads: 'shop', t: 8 });
    }
  });

  // ------------------------------------------------------------------ Two Times Square: the tower at the north end, nothing but screens
  L.add('twoTimes', { x: -29, z: -203, near: 340, high: 80, cut: [[-28.6, -202.7, 3]],
    shell: function (k) {
      var B = [-45.1, -226.7, -39, -226.6, -35.6, -194.9, -34.7, -194.9, -30.7, -175, -19.1, -175, -19.1, -194.9, -17.7, -195, -17.6, -235.6, -45.1, -235.7], T = [-39, -226.7, -34.2, -189.8, -19.1, -187.6, -18, -197.2, -21.7, -229.2]; solid(k, [-39, -235, -18, -190], 78); solid(k, [-33, -190, -19, -175], 17);
      k.flood = LIT; shops(k, B, 6.6, ['donut', 'fizz', 'sale', 'slurp', 'jersey', 'kerb'], { b: 7 }); k.prism(B, 6.6, 17.3, 'tsGlass', { top: 'tsRoof' }); k.prism(T, 17.3, 78.5, 'tsGlass', { top: 'tsRoof' }); k.flood = null; k.prism([-38, -223.3, -34.9, -209.5, -29, -210.2, -30.6, -224.1], 78.5, 85, 'tsLouvre', { top: 'tsRoof' });
      // the wall of signs, wider than what stands behind it
      k.prism([-35.4, -191, -35.4, -187.4, -17.8, -187.4, -17.8, -192], 17.8, 86, 'tsDark', { top: 'tsDark' }); var F = [-35.4, -190.8, -35.4, -187.4, -17.8, -187.4, -17.8, -191.6], W = [-35.4, -187.4, -17.8, -187.4];
      scr([-32.6, -184, -30.9, -174.9, -19, -174.9, -19, -184], 7.4, 17.8, { ads: 'food', t: 8 }); scr(W, 19, 33.4, { ads: 'big2', t: 7 }); scr(F, 34.4, 52.6, { ads: ['fizz', 'fizz', 'goat', 'fizz', 'tap'], t: 9, k: 1.2 }); scr(F, 53.6, 65, { ads: 'film', t: 8 }); scr(F, 66, 84.6, { ads: 'big', t: 10, k: 1.1 }); scr(W, 33.6, 34.2, { kind: 'glow', c: '#ffffff', off: 0.35 });
    }
  });

  // ------------------------------------------------------------------ the tower over the Palace: a screen that turns the corner of 47th Street
  L.add('tsx', { x: 35, z: -146, near: 280, high: 130, cut: [[35.2, -146.3, 4]],
    shell: function (k) {
      var C = arc(21.6, -149, 8.8, 0, -90, 6), B = [13, -126.4, 50.7, -126.4, 50.8, -129.8, 75.7, -129.8, 75.7, -157.6].concat(C); solid(k, [13, -156, 75, -126.5], 44); solid(k, [20, -147, 70, -127], 140);
      k.flood = LIT; shops(k, B, 9.5, ['lobby', 'gloss', 'chowder', 'lobby', 'hush', 'tardy'], { b: 11 }); k.prism(B, 9.5, 20.7, 'tsDark', { top: 'tsRoof' }); k.prism([19.2, -126.4, 50.7, -126.4, 50.8, -129.8, 75.7, -129.8, 75.7, -156.9, 37.8, -156.9, 20.9, -154, 17, -148.2, 17, -126.4], 20.7, 41.2, 'tsDark', { top: 'tsRoof' }); k.flood = null;
      k.prism([19.2, -140, 19.2, -126.4, 37.2, -126.4, 37.3, -132.4, 69.9, -132.4, 69.9, -147.5, 23.5, -147.5, 20.7, -145.5], 41.2, 137.5, 'tsGlass', { top: 'tsRoof' }); k.prism([19.2, -140, 19.2, -126.4, 37.2, -126.4, 37.2, -140], 137.5, 146.4, 'tsLouvre', { top: 'tsRoof' });
      var F = [44, -157.7].concat(C, [12.8, -126.6]); scr(F, 15.5, 40.5, { ads: ['band', 'gloss', 'nimbus', 'fluff', 'pigeon', 'maybe', 'hale', 'huff'], t: 9, k: 1.1, off: 0.5, rim: 0.5, face: [0.77, 0.4] });
      // the stage that opens over the crowd, and the Palace's own marquee on 47th Street
      k.box(12.4, -137.5, 2.4, 14, 9.8, 10.2, 'tsSteel', { under: true }); scr([11.4, -144.5, 11.4, -130.5], 10.4, 14.6, { kind: 'glow', c: '#7a2cff', c2: '#ff3d81', wave: 1, off: 0.1 });
      k.box(58, -160, 14, 5, 4.8, 7.2, 'tsDark', { top: 'tsRoof', under: true }); scr([65, -157.6, 65, -162.5, 51, -162.5, 51, -157.6], 4.9, 7.1, { kind: 'bulbs', c: '#5a0a12', off: 0.08 }); scr([64, -162.5, 52, -162.5], 5.1, 6.9, { kind: 'sign', s: 'CHATEAU', off: 0.2 }); k.box(67.4, -160.4, 0.5, 2.6, 8, 24, 'tsDark'); scr([67.7, -159.1, 67.7, -161.7], 8.2, 23.8, { kind: 'sign', s: 't:CHATEAU', off: 0.08, rim: 0 }); scr([67.1, -161.7, 67.1, -159.1], 8.2, 23.8, { kind: 'sign', s: 't:CHATEAU', off: 0.08, rim: 0 });
    }
  });

  // ------------------------------------------------------------------ 1585 Broadway: green and blue glass, three lines of stock prices round its foot
  S('a5Base', { kind: 1, bay: 7.5, fh: 4.6, w: 5.6, h: 1.9, sill: 1.3, n: 5, mw: 0.06, dep: 0.2, px: 5, py: 3, fr: 0.05, tex: 'stucco', wall: '#6d736f', mu: '#33393a', gl: '#8fa3a8', bl: 0.1, e: 0, metal: 0.3, rough: 0.45 }); S('a5Fin', { kind: 0, tex: 'stucco', wall: '#1d2233', jw: 0, jh: 0, rough: 0.25, metal: 0.4 }); S('a5Tower', { wall: '#9db3c0', sp: '#a9bfcb', mu: '#c9d5db', gl: '#9ccbe6' }, 'tsBand');
  L.add('broadway1585', { x: -97, z: -206, near: 280, high: 180, cut: [[-96.7, -205.7, 4]],
    shell: function (k) {
      var B = [-146.7, -235.6, -146.7, -175.1, -72.3, -175.2, -67.8, -176.6, -65, -179.4, -64.8, -184.4, -75.1, -226.6, -77.4, -232.5, -82.8, -235.7]; solid(k, [-147, -235, -82, -175], 200); solid(k, [-82, -226, -68, -176], 38);
      k.flood = LIT; shops(k, B, 8.6, ['lobby', 'bank', 'lobby', 'lobby', 'coffee'], { b: 10 }); k.prism(B, 8.6, 19.3, 'a5Base', { top: 'tsRoof' }); k.prism([-146.7, -231.4, -146.7, -179.3, -72.3, -179.3, -71.1, -183.8, -81.4, -227, -82.8, -231.5], 19.3, 38.4, 'a5Base', { top: 'tsRoof' }); k.flood = null;
      k.prism([-101.2, -226.7, -91.9, -226.7, -88.5, -216.3, -87.3, -205.4, -88.9, -192.8, -91.9, -184.1, -101.2, -184.1], 38.4, 54.7, 'a5Base', { top: 'tsRoof' }); k.prism([-146.7, -231.4, -146.7, -179.3, -101.2, -179.3, -101.2, -231.5], 38.4, 180.2, 'a5Tower', { top: 'tsRoof' });
      k.prism([-142.4, -226.8, -142.4, -183.9, -133.4, -183.9, -133.3, -179.3, -114.8, -179.3, -114.8, -183.9, -105.8, -183.9, -105.8, -226.8, -114.9, -231.5, -133.4, -231.4], 180.2, 192.2, 'a5Tower', { top: 'tsRoof' }); k.prism([-142.4, -217.6, -142.4, -193, -133.4, -193, -133.3, -183.9, -114.8, -183.9, -114.8, -193, -105.8, -193.1, -105.9, -217.6, -114.8, -217.7, -114.9, -226.8, -133.4, -226.8], 192.2, 201.5, 'tsLouvre', { top: 'tsRoof' }); k.prism([-133.4, -217.6, -133.3, -193, -114.8, -193, -114.9, -217.6], 201.5, 209.4, 'tsLouvre', { top: 'tsRoof' });
      // the front of 2019: dark blades of glass over the shops, three ribbons of light above them, a tall round screen on the corner of 47th Street and a drum on the corner of 48th
      var D0 = -72.6, D1 = -182.8, q; k.lathe(D0, D1, [[7.7, 8.6], [7.7, 38.8]], 28, 'tsDark'); k.cap(arc(D0, D1, 7.7, 0, 348, 29), 38.8, 'tsRoof'); k.cap(arc(D0, D1, 7.7, 0, 348, 29), 8.6, 'tsDark', { down: true }); scr(arc(D0, D1, 7.9, 192, 78, 12), 9.2, 38.4, { round: true, ads: 'big3', t: 10, off: 0.08, rim: 0.06 });
      var U = [-69.6, -188.5, -78.9, -227]; [[20.6, 24.6, 'stocks'], [26.6, 30.6, 'news'], [32.6, 36.6, 'stocks']].forEach(function (r) { k.prism([-71.6, -189, -70, -188.6, -79.2, -227, -80.8, -226.6], r[0] - 0.2, r[1] + 0.2, 'tsDark', { top: 'tsDark' }); scr(U, r[0], r[1], { kind: r[2], off: 0.1, rim: 0.08, k: 1.1 }); });
      for (q = 0; q < 10; q++) { var t = 0.13 + q * 0.082, fx = -64.8 - 10.3 * t, fz = -184.4 - 42.2 * t; k.box(fx + 0.5, fz, 2.6, 0.55, 7.2, 19.8 - (q & 1) * 0.5, 'a5Fin', { yaw: 0.5, under: true, top: 'a5Fin' }); }
      k.lathe(-81, -229.4, [[6.5, 6.8], [6.5, 20.6]], 28, 'tsDark'); k.cap(arc(-81, -229.4, 6.5, 0, 348, 29), 6.8, 'tsDark', { down: true }); k.cap(arc(-81, -229.4, 6.5, 0, 348, 29), 20.6, 'tsRoof'); scr(arc(-81, -229.4, 6.65, 92, -22, 12), 7.2, 20.2, { round: true, ads: ['tide', 'nimbus', 'hale', 'calm'].slice(0, 3), t: 11, off: 0.08, rim: 0.06 });
      scr([-85, -231.7, -96, -231.7], 21, 38, { ads: 'film', t: 9, off: 0.3 }); k.box(-101.1, -205.4, 0.5, 21, 142, 150, 'tsLouvre', { plain: true }); k.box(-124, -179.4, 17, 0.5, 142, 150, 'tsLouvre', { plain: true });
    }
  });

  // ------------------------------------------------------------------ the hotel at 47th Street: a dark tower behind the brightest corner of all
  L.add('seventh701', { x: 39, z: -191, near: 280, high: 120, cut: [[39.4, -190.8, 4]],
    shell: function (k) {
      var B = [11.8, -173.5, 53.4, -173.5, 62.1, -175.1, 62.1, -205.5, 11.8, -205.5]; solid(k, [12, -205, 62, -174], 136);
      k.flood = LIT; shops(k, B, 6, ['burger', 'lobby', 'goat', 'stiff', 'nimbus', 'donut', 'oops', 'toys']); var Q = arc(18, -179.7, 6.2, 270, 180, 9); k.cap(B, 6, 'tsDark'); k.prism(Q.concat([53.4, -173.5, 62.1, -175.1, 62.1, -205.5, 11.8, -205.5]), 6, 38.9, 'tsDark', { top: 'tsRoof' }); k.flood = null; k.prism([22.6, -181.5, 27, -181.5, 27, -203.5, 22.6, -203.5], 38.9, 58.5, 'tsGlass', { top: 'tsRoof' }); k.prism([25, -177.4, 40, -177.4, 40, -181.5, 25, -181.5], 38.9, 51.5, 'tsGlass', { top: 'tsRoof' }); k.prism([27, -181.5, 62, -181.5, 62, -203.5, 27, -203.5], 38.9, 136, 'tsGlass', { top: 'tsRoof' }); k.prism([27, -188.6, 62, -188.6, 62, -203.5, 27, -203.5], 136, 148.6, 'tsGlass', { top: 'tsRoof' }); k.prism([29, -190, 60, -190, 60, -202, 29, -202], 148.6, 153.7, 'tsLouvre', { top: 'tsRoof' });
      k.box(35, -176, 40, 3.6, 38.9, 41, 'tsConcP', { top: 'gravel' });
      var F = [11.6, -201.5].concat(arc(18, -179.7, 6.4, 270, 180, 9), [49.6, -173.3]); scr(F, 6.6, 37.4, { ads: ['tide', 'fizz', 'express', 'band', 'kerb', 'nimbus', 'hush', 'moose'], t: 10, k: 1.1, off: 0.5, rim: 0.3, round: true }); [[11.3, -203.6, -Math.PI / 2], [51.6, -173.0, 0]].forEach(function (e) { k.at(e[0], e[1], e[2]); k.box(0, 0.1, 3.4, 0.6, 6.4, 38.9, 'crRed', { plain: true, under: true }); 'CHOCOLATE'.split('').forEach(function (c, i) { k.letters(c, 0, 34.4 - i * 3.3, 0.44, 2.5, 'tsLamp', { r: 0.6 }); }); k.at(); }); scr(F, 37.6, 39, { kind: 'glow', c: '#ffffff', off: 0.5 });
    }
  });

  // ------------------------------------------------------------------ the west side of Duffy Square, 46th to 47th Street
  S('tsOld', { kind: 1, bay: 3.2, fh: 3.8, w: 1.5, h: 2.1, sill: 0.8, n: 1, dep: 0.25, px: 1, py: 2, fr: 0.06, tex: 'stucco', wall: '#a49a8c', mu: '#4b463e', bl: 0.4, e: 0.6 });
  S('tsBronze', { kind: 0, tex: 'stucco', wall: '#4c4a3a', metal: 0.55, rough: 0.45, grit: 0.5 }); S('tsGreenStone', { kind: 0, tex: 'stucco', wall: '#5f6d5f', rough: 0.4 });
  L.add('duffyWest', { x: -60, z: -118, near: 260, high: 40, cut: [[-65.5, -102.6, 3], [-65.3, -114.3, 3], [-53.4, -136.3, 2.5], [-54.3, -139.6, 2.5]],
    shell: function (k) {
      var A = [-73.6, -95.5, -43.1, -94.7, -46.7, -109.3, -73.6, -109.4], B = [-73.6, -109.4, -46.7, -109.3, -48.6, -116.7, -73.6, -116.7], C = [-73.6, -116.7, -48.6, -116.7, -53.4, -136.3, -73.5, -136.4], D = [-73.5, -136.4, -53.4, -136.3, -55.1, -142.9, -73.5, -143]; solid(k, [-73.6, -109.4, -45, -95], 20); solid(k, [-73.6, -143, -51, -109.4], 14);
      k.flood = LIT; k.prism(A, 0, 24, 'tsOld', { top: 'tsRoof' }); k.prism(B, 0, 18.8, 'tsGlass', { top: 'tsRoof' }); k.prism(C, 0, 16, 'tsDark', { top: 'tsRoof' }); k.prism(D, 0, 19, 'tsBrick', { top: 'tsRoof' }); k.flood = null;
      var F = [-73.6, -95.4, -43.1, -94.6, -46.7, -109.3, -48.6, -116.7, -53.4, -136.3, -55.1, -143, -73.5, -143.1]; shops(k, F, 6, ['fluff', 'burger', 'chowder', 'gloss', 'donut', 'goat', 'sale', 'hush'], { open: true, b: 7.5 });
      scr([-66, -95.2, -43, -94.6], 7, 22.5, { ads: 'food', t: 8 }); scr([-43, -94.8, -46.5, -109], 7, 27, { ads: 'big3', t: 8.5 }); k.prism([-44.4, -95, -43.4, -95, -46.9, -109.2, -47.9, -109.2], 22, 28, 'tsDark', { top: 'tsDark' });
      scr([-46.8, -109.8, -48.5, -116.4], 7, 32, { ads: 'shows', t: 9 }); k.prism([-47.9, -109.6, -46.9, -109.6, -48.6, -116.6, -49.6, -116.6], 18, 33, 'tsDark', { top: 'tsDark' });
      scr([-48.7, -117.2, -53.2, -136], 7, 25, { ads: 'film', t: 9 }); k.prism([-49.9, -117, -48.9, -117, -53.5, -136.2, -54.5, -136.2], 16, 26, 'tsDark', { top: 'tsDark' }); scr([-53.4, -136.8, -55, -142.8, -66, -143], 7, 18.5, { ads: 'shop', t: 8 });
      scr([-43.1, -94.7, -46.7, -109.3], 6, 6.9, { kind: 'bulbs', c: '#7a1020', off: 0.5, b: 0.3 });
    }
  });

  // ------------------------------------------------------------------ the east side: the shoemaker's four statues on 46th Street, and the hotel behind
  S('deSt', { bay: 2.75, w: 1.35, h: 2.05, tex: 'stone', wall: '#a19a8d', jw: 1.2, jh: 0.62, mu: '#4a4c4a' }, 'tsBrick'); S('deStP', { kind: 0, tex: 'stone', wall: '#aaa396', jw: 0, jh: 0 });
  L.add('duffyEast', { x: 40, z: -110, near: 260, high: 70, cut: [[21, -97.7, 3], [43.8, -111.8, 3]],
    shell: function (k) {
      var A = [11.1, -101.6, 14.4, -95.8, 37.5, -95.8, 37.5, -107.8, 13.2, -107.8], B = [12.4, -126.4, 12.4, -107.8, 37.4, -107.8, 37.5, -95.8, 67.5, -95.8, 67.5, -126.4, 61.5, -126.4, 61.5, -121.6, 40.5, -121.6, 40.5, -126.4], C = [14.3, -126.4, 14.4, -107.8, 37.4, -107.8, 37.5, -96.6, 67, -96.6, 67.5, -126.4, 61.5, -126.4, 61.5, -121.6, 40.5, -121.6, 40.5, -126.4]; solid(k, [12, -126, 67, -96], 60);
      k.flood = LIT; k.prism(B, 0, 31.3, 'deSt', { top: 'tsRoof' }); k.flood = null; k.prism(C, 31.3, 56.9, 'deSt', { top: 'tsRoof' }); k.prism([14.3, -126.4, 14.4, -107.8, 37.5, -107.8, 40.6, -111.4, 40.1, -126.4], 56.9, 63.5, 'deSt', { top: 'tsRoof' }); k.box(34, -117, 6, 8, 63.5, 71.9, 'deSt', { top: 'tsRoof' }); k.box(49.5, -108, 13, 12, 56, 59.6, 'deSt', { top: 'tsRoof' }); k.box(51, -124, 21, 4.8, 0, 11, 'deSt', { top: 'tsRoof' }); k.prism([67.5, -121.6, 67.5, -100.5, 73.6, -100.5, 73.6, -121.6], 0, 24.4, 'deSt', { top: 'tsRoof' }); k.prism([67.5, -100.5, 67.5, -95.8, 73.6, -95.8, 73.6, -100.5], 0, 17, 'deSt', { top: 'tsRoof' }); solid(k, [67.5, -121, 73.6, -96], 17);
      // the hotel's crown: an open gallery of columns under a deep cornice, on Seventh and over the corner
      [[14.35, -126.4, 14.35, -107.8, 1], [14.4, -107.75, 37.4, -107.75, 0]].forEach(function (e) { var n = e[4] ? 7 : 9, q, x, z; for (q = 0; q <= n; q++) { x = e[0] + (e[2] - e[0]) * q / n; z = e[1] + (e[3] - e[1]) * q / n; k.box(x - (e[4] ? 0.35 : 0), z + (e[4] ? 0 : 0.35), 0.75, 0.75, 49.4, 55.4, 'deStP', { plain: true }); } });
      [[48.6, 49.4, 0.9], [55.4, 56.4, 0.9], [56.4, 57.3, 1.9]].forEach(function (c) { k.box(14.35 - c[2] / 2, -117.1, c[2], 18.6 + c[2], c[0], c[1], 'deStP', { plain: true, under: true }); k.box(25.9, -107.75 + c[2] / 2, 23, c[2], c[0], c[1], 'deStP', { plain: true, under: true }); });
      // the shoemaker's: limestone, four niches on 46th Street, his promise carved along the top
      k.flood = WARM; k.prism(A, 0, 17, 'lime', { top: 'tsRoof' }); k.cornice(A, 16, [[0, 0], [0.5, 0.3], [0.7, 0.8], [0.7, 1.1], [-0.4, 1.4]], 'lime'); k.cornice(A, 6, [[0, 0], [0.25, 0.1], [0.25, 0.5], [0, 0.6]], 'lime');
      for (var i = 0; i < 4; i++) { var x = 18 + i * 5.4; k.box(x, -95.7, 3.2, 0.5, 7.2, 14.2, 'bronze', { plain: true }); k.box(x + 2.7, -95.75, 0.7, 0.8, 7, 14.6, 'lime', { plain: true }); } k.flood = null;
      shops(k, [12.3, -126.4, 12.3, -107.8, 13.1, -107.8, 11, -101.6, 14.4, -95.7, 37.5, -95.7, 67.5, -95.7], 6, ['slurp', 'kerb', 'moose', 'tap', 'stiff', 'coffee', 'pigeon'], { open: true, b: 8 });
      scr([12.2, -126.2, 12.2, -108.8], 8, 20.5, { ads: 'big', t: 8 }); k.box(12.9, -117.4, 0.9, 18, 7.4, 21, 'tsDark');
      // one tall sheet of light bent round the corner of 46th Street, standing on the shoemaker's roof on a frame of black steel; a flat one before the shoemaker's upper wall
      var V = [12.2, -108.2].concat(arc(20.4, -103.8, 8.6, -80, -160, 8), [30, -95.6]); scr(V, 18.6, 47, { round: true, ads: ['stiff', 'gloss', 'huff', 'band', 'fluff', 'maybe'], t: 9, k: 1.05, off: 0.3, rim: 0.3 }); k.prism(V.concat([30, -96.6, 21, -97.4, 14, -103]), 17.4, 47.4, 'tsDark', { top: 'tsDark' });
      [20, 28, 36, 44].forEach(function (y) { k.tube([[30, y, -96.4], [34, y, -107.6]], 0.16, 4, 'tsDark'); k.tube([[30, y, -96.4], [30, y - 8, -107.6]], 0.12, 4, 'tsDark'); });
    },
    detail: function (k) { for (var i = 0; i < 4; i++) k.figure(18 + i * 5.4, 7.7, -95.2, 5.2, 'marble', { arm: i & 1 ? [0.5, 0.2] : [0.2, 0.7] }); for (i = 0; i < 4; i++) k.box(18 + i * 5.4, -95.2, 1.6, 0.9, 7.2, 7.7, 'lime', { plain: true }); }
  });
  L.add('east45', { x: 24, z: -74, near: 220, high: 40, cut: [[20, -76, 3]], shell: function (k) {
    var A = [12.5, -78, 12.5, -70.1, 44.2, -70.1, 44.2, -78]; solid(k, A, 16); k.flood = LIT; k.prism(A, 0, 16, 'tsGlass', { top: 'tsRoof' }); k.flood = null; shops(k, [44.2, -78, 12.4, -78, 12.4, -70.2], 6, ['plunk', 'jelly', 'sublet', 'lobby'], { open: true, b: 8 });
    scr([34, -78.1, 12.3, -78.1], 7, 24, { ads: 'big2', t: 8 }); k.box(23, -77.4, 22, 1, 15, 24.6, 'tsDark'); } });

  // ------------------------------------------------------------------ 44th to 45th Street, east side: a low block of stores under a cliff of screens
  L.add('broadway1530', { x: 55, z: 30, near: 280, high: 60, cut: [[61.9, 30.3, 4]],
    shell: function (k) {
      var B = [17.2, 5.6, 25, 53.5, 33, 63.3, 83, 63.3, 83, 33.2, 93.7, 33.1, 93.7, 2.5, 19.6, 2.5]; solid(k, [26, 2.5, 83, 63], 20); solid(k, [18.5, 2.5, 26, 40], 20);
      shops(k, B, 8, ['toys', 'nimbus', 'gloss', 'kerb', 'lobby', 'stiff', 'burger', 'huff'], { b: 10 }); k.flood = LIT; k.prism(B, 8, 16.8, 'tsGlass', { top: 'tsRoof' });
      // the great curved sign stands on the roof, a step back from the front, on a frame no deeper than a truck; a band of shops' signs runs under it
      k.prism([25.6, 4, 27.8, 31, 30, 51, 36.2, 62, 39, 61, 33, 50, 29.8, 4], 16.8, 37.4, 'tsDark', { top: 'tsRoof' }); k.flood = null; plant(k, 60, 20, 26, 12, 16.8, 3); plant(k, 66, 34, 26, 8, 16.8, 3.4);
      scr([25.4, 4.4, 27.5, 30.2], 17.4, 37, { ads: 'big3', t: 8.5, k: 1.05 }); scr([27.7, 31.8, 29.8, 51, 35.9, 61.8], 17.4, 37, { ads: ['kerb', 'band', 'pigeon', 'hale', 'plunk', 'huff', 'moose', 'fizz'], t: 9.5, k: 1.05 });
      scr([17.3, 6.2, 24.8, 53.3, 32.8, 63.1], 9, 15.8, { ads: ['huff', 'fizz', 'band', 'kerb', 'goat'], t: 10 }); scr([36, 63.3, 56, 63.3], 9, 16, { ads: 'food', t: 8 }); scr([48, 2.4, 20.4, 2.4], 9, 16, { ads: 'shows', t: 9 }); scr([58, 63.3, 80, 63.3], 9, 16, { ads: 'calm', t: 10 });
    }
  });

  // ------------------------------------------------------------------ the television studio at 44th Street: ribbons of light that wave round its corner
  S('bzBlack', { sp: '#1d1b1a', wall: '#2b2826', mu: '#3a3532', gl: '#a59a8c', f0: 0.24, bl: 0.18, bay: 1.55, w: 1.36 }, 'tsGlass');
  L.add('broadway1500', { x: 55, z: 112, near: 280, high: 110, cut: [[61, 117.3, 4]],
    shell: function (k) {
      var B = [30.2, 82, 37.4, 125.2, 44.2, 125.2, 44.3, 143.4, 78.6, 143.2, 78.5, 118.8, 70.1, 118.7, 69.9, 81.8]; solid(k, [37, 82, 70, 143], 120); solid(k, [31, 82, 37, 105], 26);
      shops(k, B, 7, ['news', 'lobby', 'news', 'tap', 'coffee', 'sublet', 'bank'], { b: 11 }); k.flood = LIT; k.prism(B, 7, 26.6, 'bzBlack', { top: 'tsRoof' }); k.flood = null; k.prism([44.1, 94.3, 44.3, 134.1, 78.6, 134, 78.5, 118.8, 70.1, 118.7, 70, 94.2], 26.6, 49.9, 'bzBlack', { top: 'tsRoof' }); k.prism([44.1, 94.3, 44.3, 134.1, 65.8, 134, 65.8, 125.1, 70.2, 125.1, 70.1, 108.5, 65.6, 108.5, 65.5, 94.2], 49.9, 126.4, 'bzBlack', { top: 'tsRoof' });
      // the ribbons: each bows out over Broadway in its own way
      for (var r = 0; r < 5; r++) { var P = [52, 81.4], n = 9; for (var i = 0; i <= n; i++) { var t = i / n, bow = Math.sin(t * Math.PI) * 1.6 + Math.sin(t * 7 + r * 1.3) * 0.55; P.push(29.8 + 7.2 * t - bow, 81.6 + 43.4 * t); } P.push(44, 125.6); scr(P, 8 + r * 3.3, 10.5 + r * 3.3, r === 2 ? { kind: 'news', round: true, off: 0.5, rim: 0.5, k: 1.1 } : { round: true, ads: r === 1 ? ['news', 'air'] : r === 3 ? ['ny', 'news'] : ['news', 'jersey', 'tap'], t: 12, off: 0.5, rim: 0.5, seed: 0.1 }); }
      scr([31, 87, 35, 111], 25.5, 40, { ads: ['news', 'express', 'pigeon', 'chowder', 'hale', 'tide'], t: 10 }); k.prism([31.2, 86, 32.6, 86, 36.6, 112, 35.2, 112], 26, 41, 'tsDark', { top: 'tsDark' }); scr([44.2, 143.4, 60, 143.4], 8, 24, { ads: 'food', t: 8 });
    }
  });

  // ------------------------------------------------------------------ 47th to 49th Street, east of Seventh
  L.add('east48', { x: 25, z: -222, near: 240, high: 40, cut: [[25.2, -221.4, 3], [29.3, -223.6, 3], [24.7, -232.9, 3]], shell: function (k) {
    var A = [13, -206.2, 13, -236.6, 36.6, -236.6, 49, -236.4, 49, -206.2]; solid(k, A, 17); k.flood = LIT; k.prism(A, 0, 17.4, 'tsOld', { top: 'tsRoof' }); k.flood = null; shops(k, [49, -236.6, 12.9, -236.7, 12.9, -206.2], 6, ['sale', 'donut', 'jersey', 'goat', 'slurp'], { open: true, b: 7.5 }); scr([30, -236.7, 12.8, -236.7, 12.8, -207], 7, 27, { ads: 'big2', t: 8, face: [0.7, 0.55] }); k.prism([13, -207, 14.4, -207, 14.4, -235, 30, -235, 30, -236.4, 13, -236.4], 17, 28, 'tsDark', { top: 'tsDark' }); } });

  // ------------------------------------------------------------------ Duffy Square: the red glass steps over the ticket booth, the priest and his cross, the showman
  S('tsGran', { kind: 0, tex: 'stone', wall: '#77756f', jw: 0, jh: 0, rough: 0.5 }); S('tsLeaf', { kind: 0, tex: 'stucco', wall: '#3f5a2c', jw: 0, jh: 0 }); S('tsFlY', { kind: 0, tex: 'stucco', wall: '#d8b01e', jw: 0, jh: 0 }); S('tsFlV', { kind: 0, tex: 'stucco', wall: '#7a6fc0', jw: 0, jh: 0 }); S('tsFlP', { kind: 0, tex: 'stucco', wall: '#c2507c', jw: 0, jh: 0 }); S('tsSilver', { kind: 0, tex: 'stucco', wall: '#a9adaf', metal: 0.6, rough: 0.35, jw: 0, jh: 0 });
  L.add('redSteps', { local: true, x: -20, z: -140, near: 160, high: 6, cut: [[-21.3, -147.6, 3]],
    shell: function (k) {
      // 27 steps of red glass, wider toward the top
      var n = 16, z0 = -139.6, z1 = -155.6, y1 = 4.9, i; for (i = 0; i < n; i++) { var t = i / n, t2 = (i + 1) / n, za = z0 + (z1 - z0) * t, zb = z0 + (z1 - z0) * t2, xa = -25.9 - 3.4 * t, y = 0.15 + (y1 - 0.15) * t2, y0 = 0.15 + (y1 - 0.15) * t; k.quad([xa, y0, za], [-14.6, y0, za], [-14.6, y, za], [xa, y, za], 'tsRed', { plain: true }); k.quad([xa, y, za], [-14.6, y, za], [-14.6, y, zb], [-25.9 - 3.4 * t2, y, zb], 'tsRed', { plain: true }); k.solid((xa - 14.6) / 2, (za + z1) / 2, (-14.6 - xa) / 2, Math.abs(za - z1) / 2, 0, y);
        if (i % 2) { k.solid(-14.5, za, 0.1, 1, 0, y + 1.05); k.solid(-25.95 - 3.4 * t, za, 0.1, 1.02, 0, y + 1.05, 0); } }
      k.solid(-22, -155.75, 7.5, 0.65, 0, 6);   // (far enough forward that nobody's legs go through the board)
      // white glass sides, the booth's windows under the high end, its name along the top
      k.poly([[-14.55, 0.15, -139.6], [-14.55, 0.15, -156], [-14.55, 5.9, -156], [-14.55, 5.9, -155.6], [-14.55, 1.2, -139.6]], 'tsGlassS'); k.poly([[-25.95, 0.15, -139.6], [-25.95, 1.2, -139.6], [-29.4, 5.9, -155.6], [-29.5, 5.9, -156], [-29.5, 0.15, -156]], 'tsGlassS');
      [[-14.5, -14.5], [-25.98, -29.45]].forEach(function (e) { strut(k, [e[0], 1.2, -139.6], [e[1], 5.9, -155.6], 0.07, 'tsRed'); });
      k.wall(-29.5, -156, -14.5, -156, 0, 3.4, 'tsBooth'); k.box(-22, -155.9, 15, 0.7, 3.4, 5.9, 'tsWhite'); k.at(-22, -156.27, Math.PI); [-6.2, -3.72, -1.24, 1.24, 3.72, 6.2].forEach(function (u, i) { k.letters('TICKETS', u, 3.85, 0.03, 0.37, i === 1 ? 'tsRed' : 'tsSteel', { r: 1 }); }); k.at(); k.cap([-29.6, -158.8, -14.4, -158.8, -14.4, -156.2, -29.6, -156.2], 5.58, 'tsWarm', { down: true });
      scr([-28.6, -155.4, -15.4, -155.4], 5.0, 6.2, { kind: 'sign', s: 'TICKETS', off: 0.05, rim: 0 }); scr([-15.4, -156.3, -28.6, -156.3], 4.6, 5.3, { kind: 'news', off: 0.05, rim: 0.03 });
      // the booth's roof of red glass, and red pillars with its name at the corners
      k.box(-22, -157.2, 16.4, 3.4, 5.6, 5.95, 'tsRed', { plain: true, under: true }); [[-32.2, -154.6], [-12.2, -154.6], [-31, -141.5]].forEach(function (q) { k.box(q[0], q[1], 1.7, 0.7, 0.15, 6.1, 'tsRed', { plain: true, top: 'tsRed' }); k.solid(q[0], q[1], 0.85, 0.35, 0, 6.1); [0, Math.PI].forEach(function (a) { k.at(q[0], q[1] + (a ? -0.37 : 0.37), a); 'TICKETS'.split('').forEach(function (c, i) { k.letters(c, -0.28, 5.4 - i * 0.55, 0.02, 0.46, 'tsLamp', { r: 0.9 }); }); [0, 1, 2, 3, 4, 5].forEach(function (i) { k.box(0.1, 0.02, 1.0 - (i % 3) * 0.2, 0.03, 0.5 + i * 0.19, 0.57 + i * 0.19, 'tsWarm', { plain: true }); }); }); k.at(); });
      // the priest before his cross of granite, in a trench coat, hands before him; the songwriter in an open jacket, hat in one hand, stick in the other, on a tapering block in a bed of flowers with a steel rim.
      // Stand-ins of our own, not the sculptors' work: place, size and stance only (photographs: credits)
      var M = RP.Parks.man, i2, u; k.at(-20.4, -132.4, 0); k.box(0, 0, 5.4, 3.8, 0.15, 0.5, 'tsBench', { plain: true }); k.box(0, 0, 3.4, 2.5, 0.5, 1.9, 'tsGran', { plain: true }); k.box(0, 0, 3.6, 2.7, 1.9, 2.1, 'tsGran', { plain: true });
      k.face(-1.55, -0.32, 1.55, -0.32, 2.1, [0.75, 0, 2.35, 0, 2.18, 2.9, 3.1, 2.75, 3.1, 4.0, 2.12, 3.85, 2.2, 5.0, 0.9, 5.0, 0.98, 3.85, 0, 4.0, 0, 2.75, 0.92, 2.9], [], 'tsGran', { deep: 0 }); k.face(1.55, -0.85, -1.55, -0.85, 2.1, [0.75, 0, 2.35, 0, 2.18, 2.9, 3.1, 2.75, 3.1, 4.0, 2.12, 3.85, 2.2, 5.0, 0.9, 5.0, 0.98, 3.85, 0, 4.0, 0, 2.75, 0.92, 2.9], [], 'tsGran', { deep: 0 });
      k.box(0, -0.58, 1.5, 0.5, 2.1, 7.05, 'tsGran', { plain: true }); k.box(0, -0.58, 3.08, 0.5, 4.95, 6.0, 'tsGran', { plain: true }); k.tube(ring(0, 5.48, -0.58, 1.22, 20).concat([[1.22, 5.48, -0.58]]), 0.24, 6, 'tsGran'); k.at(); k.solid(-20.4, -132.4, 1.8, 1.35, 0, 7);
      M(k, -20.4, 2.1, -132.15, 0, 2.45, 'tsBronze', { arm: [4, 4], coat: 1 });
      k.at(-13.6, -101.2, 0); [[0, 2.35, 4.9, 0.2], [0, -2.35, 4.9, 0.2], [2.35, 0, 0.2, 4.5], [-2.35, 0, 0.2, 4.5]].forEach(function (r) { k.box(r[0], r[1], r[2], r[3], 0.15, 0.68, 'tsSilver', { plain: true }); }); k.box(0, 0, 4.6, 4.6, 0.15, 0.56, 'tsLeaf', { plain: true });
      k.box(0, 0, 4.3, 4.3, 0.56, 0.66, 'tsLeaf', { plain: true });
      k.lathe(0, 0, [[1.12, 0.5], [0.92, 2.75], [0, 2.75]], 4, 'tsGran', { flat: true, a0: Math.PI / 4, a1: Math.PI * 2.25 }); k.box(0, 0, 1.36, 1.36, 2.7, 2.92, 'tsBronze', { plain: true }); k.at(); k.solid(-13.6, -101.2, 2.45, 2.45, 0, 0.68); k.solid(-13.6, -101.2, 0.75, 0.75, 0, 5.4);
      M(k, -13.6, 2.92, -101.2, 0.15, 2.55, 'tsBronze', { arm: [2, 0] }); k.at(-13.6, -101.2, 0.15); k.tube([[-0.42, 2.94, 0.72], [-0.42, 4.7, 0.62]], 0.028, 5, 'tsBronze'); k.lathe(0.42, 0.14, [[0.02, 3.88], [0.2, 3.9], [0.2, 3.93], [0.12, 3.95], [0.1, 4.1], [0, 4.1]], 9, 'tsBronze'); k.at();
    },
    detail: function (k) { // rails up the steps
      // the bed round the songwriter: blades of leaf, and small blossoms in drifts of one colour
      for (var n = 0; n < 560; n++) { var R = function (q) { var v = Math.sin((n + 1) * q) * 43758.5; return v - Math.floor(v); }, bx = (R(91.7) - 0.5) * 4.4, bz = (R(47.3) - 0.5) * 4.4, ba = R(13.1) * 6.283, bh = 0.74 + R(7.7) * 0.2, c = Math.cos(ba), q = Math.sin(ba), r = 0.045 + R(3.3) * 0.035, o; if (Math.max(Math.abs(bx), Math.abs(bz)) < 1.1) continue;
        bx -= 13.6; bz -= 101.2; k.poly([[bx - c * 0.07, 0.62, bz - q * 0.07], [bx + c * 0.07, 0.62, bz + q * 0.07], [bx + q * 0.08, bh, bz - c * 0.08]], n & 1 ? 'hdB' : 'hdC'); k.poly([[bx + c * 0.07, 0.62, bz + q * 0.07], [bx - c * 0.07, 0.62, bz - q * 0.07], [bx + q * 0.08, bh, bz - c * 0.08]], n & 1 ? 'hdB' : 'hdC');
        if (n % 3) { o = []; for (var e = 0; e < 5; e++) o.push([bx + Math.cos(e * 1.2566 + ba) * r, bh + 0.02 + Math.cos(e * 1.2566 + ba) * r * 0.5 * c, bz - Math.sin(e * 1.2566 + ba) * r]); k.poly(o, ['tsFlY', 'tsFlV', 'tsFlP'][Math.floor((Math.sin(bx * 2.1) + Math.sin(bz * 1.7 + 1) + 2) * 0.74) % 3]); } }
      // the joints of the glass on both sides
      for (var g = 1; g < 11; g++) { var t = g / 11, z = -139.6 - 16 * t, h = 1.2 + 4.7 * t; k.box(-14.53, z, 0.05, 0.05, 0.15, h, 'tsSteel', { plain: true }); k.box(-25.97 - 3.45 * t, z, 0.07, 0.05, 0.15, h, 'tsSteel', { plain: true }); }
      [-25.7, -21.5, -18, -14.8].forEach(function (x, j) { var top = j ? x : -29; k.tube([[x, 1.15, -139.7], [top, 5.9, -155.4]], 0.035, 5, 'tsSteel'); for (var i = 0; i < 5; i++) { var t = i / 4; k.tube([[x + (top - x) * t, 0.15 + 4.75 * t, -139.7 - 15.7 * t], [x + (top - x) * t, 1.15 + 4.75 * t, -139.7 - 15.7 * t]], 0.025, 4, 'tsSteel'); } }); }
  });
  S('tsGlassS', { kind: 4, tex: 'stucco', wall: '#e8dcd6', sp: '#c5c9cb', glow: 0.35, grit: 0, rough: 0.15 }); S('tsBooth', { kind: 1, bay: 1.35, fh: 3.4, w: 1.1, h: 1.3, sill: 1.0, n: 1, dep: 0.12, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#a9aaa6', mu: '#e8e4dc', bl: 0, lit: 12, e: 0.4 });

  // ------------------------------------------------------------------ the recruiting station with its flags of light, and the Patrol's glass box
  S('tsNeonR', { kind: 4, tex: 'stucco', wall: '#ff2a33', sp: '#a51820', glow: 1.7, grit: 0 }); S('tsNeonB', { kind: 4, tex: 'stucco', wall: '#2f5bff', sp: '#1d337f', glow: 1.7, grit: 0 });
  S('rsGrille', { kind: 2, bay: 1.45, fh: 0.14, h: 0.06, w: 1, mw: 0.05, tex: 'stucco', wall: '#6f6d69', sp: '#26241f', mu: '#807d78', metal: 0.5, rough: 0.5 }); S('rsNavy', { kind: 0, tex: 'stucco', wall: '#1f2f5c', jw: 0, jh: 0 }); S('rsSky', { kind: 0, tex: 'stucco', wall: '#3f6fae', jw: 0, jh: 0 });
  L.add('recruiting', { x: 11, z: 132, near: 140, high: 6, cut: [[10, 132, 3]],
    shell: function (k) {
      // a steel box behind grilles taller than itself; on the two ends the name and four round badges (ours: a star, an anchor's ring, a wing, a globe, in plain discs), on the long sides a flag of light tubes
      k.box(10.6, 131.5, 4.9, 12.3, 0, 4.4, 'tsDark', { top: 'tsRoof' }); k.solid(10.6, 131.5, 2.75, 6.5, 0, 5.6); k.box(10.6, 131.5, 2.6, 4, 4.4, 5.9, 'rsGrille', { top: 'tsRoof' });
      [[137.9, 0], [125.1, Math.PI]].forEach(function (e) { k.at(10.6, e[0], e[1]); k.box(0, 0, 5.8, 0.24, 0.15, 5.6, 'rsGrille'); [-2.9, -1.45, 0, 1.45, 2.9].forEach(function (u) { k.box(u, 0.06, 0.07, 0.24, 0.12, 5.66, 'tsDark', { plain: true }); });
        k.letters('RECRUITING', 0, 4.72, 0.24, 0.5, 'tsSilver', { r: 1 }); k.letters('STATION', 0, 4.05, 0.24, 0.5, 'tsSilver', { r: 1 }); ['tsFlY', 'rsNavy', 'rsSky', 'tsRed'].forEach(function (c, i) { var u = -1.95 + i * 1.3; k.poly(ring(u, 3.3, 0.2, 0.5, 18), 'tsWhite'); k.poly(ring(u, 3.3, 0.22, 0.43, 18), c); k.poly(ring(u, 3.3, 0.24, 0.24, 14), 'tsWhite'); k.poly(star(u, 3.3, 0.2, 0.08).reverse().map(function (p) { return [p[0], p[1], 0.26]; }), c); });
        k.letters('ALL WELCOME', 0, 2.35, 0.22, 0.24, 'tsSilver', { r: 0.6 }); k.box(-2, 0.2, 1, 0.08, 0.6, 1.4, 'tsBronze', { plain: true }); }); k.at();
      [[13.45, 137.4, 0, -1, 1], [7.75, 125.6, 0, 1, -1]].forEach(function (f) { k.box(f[0] - f[4] * 0.2, 131.5, 0.35, 12.6, 0.15, 5.0, 'tsDark', { plain: true }); for (var i = 0; i < 13; i++) { var y = 0.75 + i * 0.3, a = i > 5 ? 4.9 : 0, z0 = f[1] + f[3] * a, z1 = f[1] + f[3] * 11.8; k.quad([f[0], y, z0], [f[0], y, z1], [f[0], y + 0.25, z1], [f[0], y + 0.25, z0], i & 1 ? 'tsLamp' : 'tsNeonR', { plain: true }); } k.quad([f[0], 2.55, f[1]], [f[0], 2.55, f[1] + f[3] * 4.8], [f[0], 4.6, f[1] + f[3] * 4.8], [f[0], 4.6, f[1]], 'tsNeonB', { plain: true }); });
    },
    detail: function (k) { for (var q = 0; q < 2; q++) for (var i = 0; i < 9; i++) { var z = (q ? 125.6 : 137.4) + (q ? 1 : -1) * (0.6 + (i % 5) * 0.9 + (i > 4 ? 0.45 : 0)), y = i > 4 ? 3.05 : 3.95, x = q ? 7.71 : 13.49, s = q ? -1 : 1; k.poly(star(z, y, 0.24, 0.1).map(function (p) { return [x, p[1], p[0]]; }), 'tsLamp', { n: [s, 0, 0] }); }
      // each stripe is three tubes: dark gaps between the panels
      [13.5, 7.7].forEach(function (x) { [128.2, 131.5, 134.8].forEach(function (z) { k.box(x, z, 0.06, 0.1, 0.5, 4.8, 'tsDark', { plain: true }); }); }); k.flagpole(10.6, 5.9, 126.8, 7); k.leaf([[10.62, 12.7, 126.8], [10.62, 11.1, 126.8], [12.8, 10.9, 127.5], [12.8, 12.5, 127.5]], 'tsNeonR'); }
  });
  function star(x, y, a, b) { var P = []; for (var i = 0; i < 10; i++) { var r = i & 1 ? b : a, t = i * Math.PI / 5; P.push([x + Math.sin(t) * r, y + Math.cos(t) * r]); } return P; }
  L.add('patrolBooth', { x: 15, z: 169, near: 140, high: 6, cut: [[15, 169, 3]],
    shell: function (k) {
      k.solid(14.6, 169, 3.6, 5.2, 0, 3.6); shops(k, [11, 163.8, 18.2, 163.8, 18.2, 174.2, 11, 174.2], 3.3, ['lobby'], { b: 5 }); k.prism([10.7, 163.5, 18.5, 163.5, 18.5, 174.5, 10.7, 174.5], 3.3, 4.4, 'tsSteel', { top: 'tsRoof' });
      [[18.5, 163.5, 10.7, 163.5], [10.7, 174.5, 18.5, 174.5], [18.5, 174.5, 18.5, 163.5], [10.7, 163.5, 10.7, 174.5]].forEach(function (f) { var a = [f[0] * 0.8 + f[2] * 0.2, f[1] * 0.8 + f[3] * 0.2, f[0] * 0.2 + f[2] * 0.8, f[1] * 0.2 + f[3] * 0.8]; scr(a, 3.4, 4.3, { kind: 'sign', s: 'CITY PATROL', off: 0.08, k: 1.4 }); scr(f, 3.22, 3.36, { kind: 'glow', c: '#3a6cff', off: 0.1, rim: 0 }); });
    }
  });

  // ------------------------------------------------------------------ the plazas: red chairs and tables, long blocks of granite to sit on
  S('tsChair', { kind: 0, tex: 'stucco', wall: '#c4202a', metal: 0.2, rough: 0.35, grit: 0.2 }); S('tsBench', { kind: 0, tex: 'stucco', wall: '#5f6062', rough: 0.3, jw: 2.4, grit: 0.6 });
  function chair(k, x, z, a) { k.at(x, z, a, 0.15); k.box(0, 0, 0.44, 0.42, 0.43, 0.46, 'tsChair', { plain: true, under: true }); k.quad([-0.21, 0.5, 0.21], [0.21, 0.5, 0.21], [0.21, 0.86, 0.27], [-0.21, 0.86, 0.27], 'tsChair', { plain: true }); k.quad([0.21, 0.5, 0.2], [-0.21, 0.5, 0.2], [-0.21, 0.86, 0.26], [0.21, 0.86, 0.26], 'tsChair', { plain: true }); [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.2], [0.2, 0.2]].forEach(function (p) { k.box(p[0], p[1], 0.03, 0.03, 0, 0.43, 'tsChair', { plain: true, top: null, e: 0 }); }); k.at(); }
  function table(k, x, z) { k.lathe(x, z, [[0.34, 0.86], [0.34, 0.89], [0, 0.89]], 10, 'tsChair'); k.lathe(x, z, [[0.22, 0.15], [0.03, 0.2], [0.03, 0.87]], 5, 'tsSteel'); }
  // sets of a table and two or three chairs scattered over a strip from (xa, za) to (xb, zb), w wide
  function sets(k, xa, za, xb, zb, w, n, seed) { for (var i = 0; i < n; i++) { var r = function (q) { var v = Math.sin((i + 1) * 12.9898 * q + seed * 78.233) * 43758.5453; return v - Math.floor(v); }, t = (i + 0.3 + 0.4 * r(1)) / n, x = xa + (xb - xa) * t + (r(2) - 0.5) * w, z = za + (zb - za) * t; table(k, x, z); var c = 2 + (r(3) > 0.5 ? 1 : 0); for (var j = 0; j < c; j++) { var a = j * 6.283 / c + r(4) * 3; chair(k, x + Math.sin(a) * (0.62 + 0.3 * r(5 + j)), z + Math.cos(a) * (0.62 + 0.3 * r(5 + j)), a + (r(7 + j) - 0.5) * 0.7); } } }
  function bench(k, x0, z0, x1, z1) { var dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), a = Math.atan2(-dz, dx); k.box((x0 + x1) / 2, (z0 + z1) / 2, l, 1.5, 0.15, 0.62, 'tsBench', { yaw: a, plain: true }); k.solid((x0 + x1) / 2, (z0 + z1) / 2, l / 2, 0.75, 0, 0.62, a); }
  L.add('tsPlazaS', { x: 30, z: 150, near: 130, high: 3, shell: function (k) { bench(k, 32.6, 176, 38.4, 197); bench(k, 41.4, 172, 45.6, 188); bench(k, 47.6, 196, 52, 212); bench(k, 13.6, 92, 15.4, 107); bench(k, 21.6, 96, 23.6, 109); }, detail: [function (k) { sets(k, 33, 168, 48, 218, 6, 12, 1); }, function (k) { sets(k, 17, 88, 24, 134, 6, 11, 2); }] });
  L.add('tsPlazaN', { x: -28, z: -100, near: 140, high: 3, shell: function (k) { bench(k, -41, -149, -37.6, -134); bench(k, -36, -127, -32.6, -112); bench(k, -28.4, -118, -26, -107); bench(k, -14.4, -70, -13.8, -56); }, detail: [function (k) { sets(k, -43, -146, -31, -99, 6, 12, 3); }, function (k) { sets(k, -21, -72, -17, -22, 5, 10, 4); sets(k, 8.6, 6, 11.5, 44, 3, 6, 5); }] });

  // since 2017 every plaza ends in a row of fat steel bollards, a stride apart, so that no car gets in; steel barriers of the Patrol lean in rows at the corners, waiting for New Year's Eve.
  // Where the rows run is the City's kerb line; their spacing is judged from photographs
  S('tsBoll', { kind: 0, tex: 'stucco', wall: '#a9adb0', metal: 0.75, rough: 0.28, grit: 0.25 });
  function posts(R, f) { R.forEach(function (r) { var l = Math.hypot(r[2] - r[0], r[3] - r[1]), n = Math.round(l / 1.6), i; for (i = 0; i <= n; i++) f(r[0] + (r[2] - r[0]) * i / n, r[1] + (r[3] - r[1]) * i / n); }); }
  function pen(k, x, z, a, n) { k.at(x, z, a); for (var i = 0; i < n; i++) { var u = i * 2.25, j; k.box(u, 0, 2.15, 0.045, 1.06, 1.1, 'tsBoll', { plain: true, under: true }); k.box(u, 0, 2.15, 0.045, 0.27, 0.31, 'tsBoll', { plain: true }); for (j = 0; j < 10; j++) k.box(u - 1.05 + j * 0.2333, 0, j % 9 ? 0.02 : 0.045, 0.03, 0.3, 1.07, 'tsBoll', { plain: true }); [-0.8, 0.8].forEach(function (e) { k.box(u + e, 0, 0.05, 0.6, 0.15, 0.19, 'tsBoll', { plain: true }); }); } k.at(); }
  [['tsPostsN', -28, -126, [[-56, -159.9, -10, -160.1], [-43, -92.6, -8, -93.4]], [[-9.4, -104, PI / 2, 5]]], ['tsPostsM', -20, -47, [[-37, -80.8, -7.4, -79.8], [-27, -13, -14, -13.9], [11, -0.8, 25, -0.8]], [[-9.6, -66, PI / 2, 4]]], ['tsPostsC', 27, 112, [[13, 65.4, 31, 65.8], [16, 78.7, 39, 78.7], [14, 146, 42, 146]], [[12.4, 118, PI / 2, 4]]], ['tsPostsS', 32, 194, [[10, 158.2, 44, 158.3], [12, 228.6, 62, 227.7]], [[29, 190, PI / 2, 4]]]].forEach(function (e) {
    L.add(e[0], { x: e[1], z: e[2], near: 90, high: 2, local: true,
      shell: function (k) { posts(e[3], function (x, z) { k.solid(x, z, 0.16, 0.16, 0, 1); }); e[4].forEach(function (p) { k.solid(p[0], p[1] - (p[3] - 1) * 1.125, 0.1, p[3] * 1.12, 0, 1.1); }); k.box(e[3][0][0], e[3][0][1], 0.2, 0.2, 0.1, 0.9, 'tsBoll', { plain: true }); },
      detail: function (k) { posts(e[3], function (x, z) { k.lathe(x, z, [[0.175, 0.15], [0.175, 0.17], [0.155, 0.18], [0.155, 0.98], [0.13, 1.02], [0, 1.02]], 8, 'tsBoll'); }); e[4].forEach(function (p) { pen(k, p[0], p[1], p[2], p[3]); }); } });
  });

  // ------------------------------------------------------------------ the theatres, 41st to 54th Street
  function thStyle(n, tex, wall, o) { S('th' + n, Object.assign({ kind: 1, bay: 3.4, fh: 3.9, w: 1.3, h: 2.2, sill: 0.9, n: 1, dep: 0.25, px: 2, py: 2, fr: 0.05, tex: tex, wall: wall, mu: '#4a443a', bl: 0.5, e: 1.2, lit: 0.6 }, o || {})); S('th' + n + 'P', { kind: 0, tex: tex, wall: wall, grit: 0.7 }); }
  thStyle('Buff', 'brickbuff', '#bba888'); thStyle('Gold', 'brickbuff', '#c09c68'); thStyle('Red', 'brick', '#865a4c'); thStyle('Lime', 'stone', '#cfc6b2', { jw: 1.4, jh: 0.6 }); thStyle('White', 'stucco', '#dcd6c8'); thStyle('Pink', 'stucco', '#c99f86'); thStyle('Tan', 'brickbuff', '#a98f6e'); thStyle('Brown', 'brick', '#8a6a52'); thStyle('Grey', 'stone', '#aaa79e', { jw: 1.4, jh: 0.6 }); thStyle('Terra', 'stucco', '#b08a68');
  S('thBack', { kind: 0, tex: 'brick', wall: '#7d6355' }); S('thTile', { kind: 0, tex: 'stucco', wall: '#9a5638', rough: 0.8 }); 
  S('thWin', { kind: 1, bay: 1.3, fh: 2.4, w: 1.16, h: 2.26, sill: 0.07, n: 1, dep: 0.06, px: 2, py: 3, fr: 0.045, tex: 'stucco', wall: '#3a352c', mu: '#3f3a30', bl: 0.15, e: 0, lit: 3 }); S('thDoor', { kind: 1, bay: 1.0, fh: 2.9, w: 0.86, h: 2.6, sill: 0.1, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.07, tex: 'stucco', wall: '#7a5a24', mu: '#a8813a', metal: 0.5, rough: 0.35, bl: 0, e: 0, lit: 12, gl: '#ffe2b0' });

  // brass frames of a row of doors, two and two, before a lit lobby: from u0 to u1, d toward you, h high (in the front's own measures)
  function doors(k, u0, u1, d, h) {
    var n = Math.max(2, Math.round((u1 - u0) / 1.05)), b = (u1 - u0) / n, i; k.box((u0 + u1) / 2, d, u1 - u0, 0.1, h - 0.22, h, 'thBrass', { plain: true, under: true }); k.box((u0 + u1) / 2, d, u1 - u0, 0.08, 0.02, 0.26, 'thBrass', { plain: true }); k.box((u0 + u1) / 2, d, u1 - u0, 0.08, 2.3, 2.38, 'thBrass', { plain: true, under: true });
    for (i = 0; i <= n; i++) k.box(u0 + b * i, d, i % 2 ? 0.09 : 0.17, 0.1, 0, h, 'thBrass', { plain: true }); for (i = 0; i < n; i++) k.box(u0 + b * (i + (i % 2 ? 0.16 : 0.84)), d + 0.07, 0.04, 0.05, 0.9, 1.6, 'thBrass', { plain: true });
  }
  S('thShade', { kind: 0, tex: 'stucco', wall: '#5c4436', rough: 0.9, glow: 0.12, grit: 0.2 }); S('thBrass', { kind: 0, tex: 'stucco', wall: '#b08a45', metal: 0.5, rough: 0.35, glow: 0.05, grit: 0.2 });
  // t: P outline, h height, f: 1 its front looks downtown (+z), -1 uptown; x0 x1 z: the front; w: wall; trim; top: how it ends;
  // o: the order of the front: arch (n round windows), col (n columns), pil (n pilasters), grid (one great latticed window), flat;
  // s: its name; show, ad: what is on; m: [middle of the marquee as a share of the front, its width]; bl: a sign standing out over the street
  // some have a front of their own, made after photographs (playhouses.js): then only the street floor, the marquee and the roofs come from here
  // what is left of an outline on the near side of a line: p u + q d <= c, in the front's own measures
  function clip(P, U, p, q, c) { var O = [], n = P.length / 2, i, v = []; for (i = 0; i < n; i++) { var w = U(P[2 * i], P[2 * i + 1]); v.push(w[0] * p + w[1] * q - c); } for (i = 0; i < n; i++) { var j = (i + 1) % n, a = v[i], b = v[j], f; if (a <= 0) O.push(P[2 * i], P[2 * i + 1]); if ((a < 0) !== (b < 0) && a !== b) { f = a / (a - b); O.push(P[2 * i] + (P[2 * j] - P[2 * i]) * f, P[2 * i + 1] + (P[2 * j + 1] - P[2 * i + 1]) * f); } } return O; }
  function frontOf(t) { return L.ts.fronts && (t.fr || t.P) && L.ts.fronts[t.fr || t.s]; }
  function theatre(k, t) {
    if (t.i == null) t.i = thN++; if (!t.show) t.show = SHOW[t.ad];
    var yaw = t.yaw == null ? t.f > 0 ? 0 : Math.PI : t.yaw, ca = Math.cos(yaw), sa = Math.sin(yaw), W = t.W || t.x1 - t.x0, xc = t.yaw != null ? t.c[0] : (t.x0 + t.x1) / 2, zc = t.yaw != null ? t.c[1] : t.z, f = t.f, w = 'th' + t.w, wp = w + 'P', fr = frontOf(t), tr = fr ? fr.base : t.trim ? 'th' + t.trim + 'P' : 'lime', H = t.h, back = fr && fr.back || 1.2, body = t.P, m = fr && fr.m || t.m, bu = fr && fr.bu != null ? fr.bu : t.bu, n = t.n || 3, g = 5.6, i, u;
    // from the front's own measures (u to the right as you face it, d toward you) to the map, for the signs
    var X = function (P) { var Q = []; for (var j = 0; j < P.length; j += 2) Q.push(xc + ca * P[j] + sa * P[j + 1], zc - sa * P[j] + ca * P[j + 1]); return Q; }, sg = function (P, y0, y1, o) { scr(X(P), y0, y1, o); };
    if (fr && fr.round) { var U = function (x, z) { x -= xc; z -= zc; return [ca * x - sa * z, sa * x + ca * z]; }, R = fr.r, cu = W / 2 - R, cd = 0.45 - R; body = clip(body, U, fr.round, 1, cu + cd + R * 1.25); }
    if (t.P) { solid(k, body, H); if (fr && fr.round) body = clip(body, U, fr.round, 0, W / 2 - 0.5); k.prism(body.map(function (v, j) { return j & 1 && (v - t.z) * f > -back ? t.z - f * back : v; }), 0, t.b || H - 0.6, 'thBack', { top: 'tsRoof' });
      // the roof as the laser scan has it: the back of the front's parapet, then the stage house and what stands on it (t.up: x0, z0, x1, z1, height, five numbers each)
      if (t.b && t.b < H - 0.6) k.box((t.x0 + t.x1) / 2 - (fr && fr.round ? ca * fr.round * 2.6 : 0), t.z - f * (back - 0.4), t.x1 - t.x0 - (fr && fr.round ? 5.3 : 0.1), 0.9, t.b - 0.1, H - (fr && fr.lid || 0.5), 'thBack', { top: 'tsRoof' });
      for (i = 0; t.up && i < t.up.length; i += 5) { u = t.up; k.box((u[i] + u[i + 2]) / 2, (u[i + 1] + u[i + 3]) / 2, u[i + 2] - u[i], u[i + 3] - u[i + 1], t.b - 0.1, u[i + 4], 'thBack', { top: 'tsRoof' }); } }
    k.at(xc, zc, yaw); k.flood = WARM;
    var F = 0.45, a = -W / 2 + (fr && fr.round < 0 ? fr.r : 0), b = W / 2 - (fr && fr.round > 0 ? fr.r : 0), mid = (m ? m[0] - 0.5 : 0) * W, mw = Math.min(m ? m[1] : 11, W - 1), lob = Math.min(mw * 0.86, W < 9 ? W - 1.6 : W - 5), y1 = H - 2.6, holes = []; if (fr && fr.none) lob = 0;
    // street floor: a row of glass doors under the marquee, posters in frames to each side
    k.wall(mid - lob / 2, F, a, F, 0, g, tr, { plain: true }); k.wall(b, F, mid + lob / 2, F, 0, g, tr, { plain: true }); if (lob) { doors(k, mid - lob / 2, mid + lob / 2, -0.44, 3.1); sg([mid - lob / 2, -0.5, mid + lob / 2, -0.5], 0.12, 3.97, { kind: 'shops', ads: ['lobby'], b: 7, off: 0, rim: 0 }); k.wall(mid + lob / 2, F, mid - lob / 2, F, 3.1, g, tr, { plain: true }); k.quad([mid - lob / 2, 3.1, -0.5], [mid + lob / 2, 3.1, -0.5], [mid + lob / 2, 3.1, F], [mid - lob / 2, 3.1, F], 'tsWarm', { plain: true, n: [0, -1, 0] });
    k.quad([mid - lob / 2, 0, F], [mid - lob / 2, 0, -0.5], [mid - lob / 2, 3.1, -0.5], [mid - lob / 2, 3.1, F], tr, { plain: true }); k.quad([mid + lob / 2, 0, -0.5], [mid + lob / 2, 0, F], [mid + lob / 2, 3.1, F], [mid + lob / 2, 3.1, -0.5], tr, { plain: true }); }
    var side = [[a + 0.6, mid - lob / 2 - 0.4], [mid + lob / 2 + 0.4, b - 0.6]], sd = t.sd == null ? (side[0][1] - side[0][0] > side[1][1] - side[1][0] ? 0 : 1) : t.sd;
    // at the far end of the front the stage door, where the crowd waits after the show: grey steel, a lamp in a cage, the words over it, a barrier to lean on
    if (side[sd] && side[sd][1] - side[sd][0] > 4) { var se = sd ? side[1][1] : side[0][0], sv = sd ? -1 : 1, sx = se + sv * 0.8; side[sd][sd ? 1 : 0] += sv * 2.1;
      k.box(sx, F + 0.05, 1.5, 0.14, 0, 2.5, 'tsSteel', { plain: true }); k.box(sx, F + 0.1, 1.16, 0.14, 0.06, 2.3, 'sdDoor', { plain: true }); k.box(sx + sv * 0.36, F + 0.2, 0.05, 0.1, 1, 1.3, 'gold40', { plain: true }); k.box(sx, F + 0.12, 0.34, 0.12, 1.45, 1.85, 'tsWarm', { plain: true });
      k.box(sx + sv * 0.15, F + 0.12, 2.1, 0.2, 2.72, 3.16, 'tsDark', { plain: true, under: true }); k.letters('STAGE DOOR', sx + sv * 0.15, 2.84, F + 0.23, 0.19, 'tsWarm', { r: 0.4 }); k.lathe(sx, F + 0.42, [[0.02, 3.62], [0.2, 3.5], [0.15, 3.32], [0.05, 3.24], [0, 3.23]], 7, 'tsWarm'); k.box(sx, F + 0.24, 0.05, 0.4, 3.6, 3.65, 'tsSteel', { plain: true });
      for (i = 0; i < 2; i++) { var bx = sx + sv * (1.4 + i * 2.2); if (Math.abs(bx + sv - mid) < lob / 2) break; [0.25, 1.05].forEach(function (y) { k.box(bx, F + 1.55, 2, 0.04, y, y + 0.04, 'tsSteel', { plain: true, under: true }); }); for (u = -1; u < 1.01; u += 0.25) k.box(bx + u, F + 1.55, 0.03, 0.03, u * u > 0.9 ? 0 : 0.25, 1.05, 'tsSteel', { plain: true }); } }
    if (lob) side.forEach(function (r) { var c = Math.min(4, Math.floor((r[1] - r[0]) / 1.9)); for (var j = 0; j < c; j++) { var q = r[0] + (r[1] - r[0]) * (j + 0.5) / c; sg([q - 0.72, F, q + 0.72, F], 0.85, 3.0, { kind: 'poster', ads: [j % 3 === 1 ? SHOWS[(t.i + j) % SHOWS.length] : t.ad], off: 0.1, rim: 0.1, k: 0.8 }); } });
    k.box((a + b) / 2, F / 2, b - a, F + 0.36, g, g + 0.4, tr, { plain: true, under: true });
    // the front over it
    if (fr) fr.draw(k, { fine: false, W: W, H: H, a: a, b: b, F: F, y0: g + 0.4, mid: mid, round: fr.round, x: xc, z: zc, yaw: yaw, sg: sg }); else {
    var ws = W / n, ord = t.o || 'flat', y0 = g + 0.4;
    if (ord === 'arch' || ord === 'grid') {
      if (ord === 'grid') holes.push([W * 0.2, 1.4, W * 0.8, 1.4, W * 0.8, y1 - y0 - 1.6, W * 0.2, y1 - y0 - 1.6]); else for (i = 0; i < n; i++) { var aw = Math.min(ws * 0.62, 4.6); holes.push(k.arch(ws * (i + 0.5), 1.5, aw, Math.max(1.6, y1 - y0 - 3.4 - aw / 2), 9)); }
      k.face(a, F, b, F, y0, [0, 0, W, 0, W, y1 - y0, 0, y1 - y0], holes, wp, { deep: 0.6, fill: 'thWin' });
      if (ord === 'grid') { for (i = 1; i < 6; i++) k.box(a + W * (0.2 + 0.6 * i / 6), F - 0.1, 0.32, 0.3, y0 + 1.4, y1 - 1.6, tr, { plain: true }); for (i = 1; i < 4; i++) k.box(0, F - 0.12, W * 0.6, 0.24, y0 + 1.2 + (y1 - y0 - 3) * i / 4, y0 + 1.5 + (y1 - y0 - 3) * i / 4, tr, { plain: true, under: true }); k.box(0, F, W * 0.66, 0.7, y1 - 1.6, y1 - 1.0, tr, { plain: true, under: true }); }
      else for (i = 0; i <= n; i++) { u = Math.max(a + 0.5, Math.min(b - 0.5, a + ws * i)); k.box(u, F + 0.12, 0.7, 0.3, y0, y1, tr, { plain: true }); }
    } else {
      k.wall(b, F, a, F, y0, y1, w, { n: t.nw || n });
      if (ord === 'pil') for (i = 0; i <= n; i++) { u = Math.max(a + 0.6, Math.min(b - 0.6, a + ws * i)); k.box(u, F + 0.16, 0.95, 0.36, y0, y1, tr, { plain: true }); k.box(u, F + 0.2, 1.25, 0.5, y1 - 0.7, y1, tr, { plain: true }); }
      if (ord === 'col') { var cw = Math.min(W * 0.8, 20), r = 0.52; for (i = 0; i < n; i++) k.column(-cw / 2 + cw * i / (n - 1), F + 0.75, r, y0, y1 - 0.2, tr); k.box(0, F + 0.7, cw + 2.2, 1.6, y0 - 0.5, y0, tr, { plain: true, under: true }); k.box(0, F + 0.7, cw + 2.2, 1.6, y1 - 0.2, y1 + 0.6, tr, { plain: true, under: true }); }
      if (ord === 'flat') { k.box(0, F + 0.1, W * 0.94, 0.2, y0 + (y1 - y0) * 0.52, y0 + (y1 - y0) * 0.52 + 0.5, tr, { plain: true, under: true }); [a + 0.5, b - 0.5].forEach(function (q) { k.box(q, F + 0.08, 0.9, 0.2, y0, y1, tr, { plain: true }); }); }
    }
    k.wall(b, F, a, F, y1, H, wp, { plain: true }); k.quad([a, 0, -1.3], [a, 0, F], [a, H, F], [a, H, -1.3], wp, { plain: true }); k.quad([b, 0, F], [b, 0, -1.3], [b, H, -1.3], [b, H, F], wp, { plain: true });
    // under the roof a cornice, or (t.log) a loggia: a gallery in shade behind little columns
    if (t.log) { var lw = W * 0.9, ln = Math.round(lw / 1.7), l0 = y1 - 0.1, l1 = H - 0.55; k.quad([-lw / 2, l0, F + 0.02], [lw / 2, l0, F + 0.02], [lw / 2, l1, F + 0.02], [-lw / 2, l1, F + 0.02], 'thShade', { plain: true, n: [0, -1, 0] }); k.box(0, F + 0.35, lw + 0.6, 0.75, l0 - 0.35, l0 + 0.5, wp, { plain: true, under: true }); k.box(0, F + 0.4, lw + 0.8, 0.9, l0 + 0.5, l0 + 0.62, tr, { plain: true, under: true }); k.box(0, F + 0.35, lw + 0.6, 0.75, l1 - 0.25, l1 + 0.3, tr, { plain: true, under: true });
      for (i = 0; i <= ln; i++) k.column(-lw / 2 + lw * i / ln, F + 0.42, 0.14, l0 + 0.62, l1 - 0.25, tr); [-1, 1].forEach(function (e) { k.box(e * (lw / 2 + 0.05), F + 0.3, 0.5, 0.7, l0, l1, wp, { plain: true }); }); }
    else { k.box(0, F + 0.05, W, 0.8, y1 + 0.5, y1 + 0.95, tr, { plain: true, under: true }); k.box(0, F + 0.18, W + 0.1, 1.1, y1 + 0.95, y1 + 1.25, tr, { plain: true, under: true }); }
    if (t.top === 'tile') { k.quad([a - 0.3, H - 0.2, F + 1.1], [b + 0.3, H - 0.2, F + 1.1], [b + 0.3, H + 1.7, -2.4], [a - 0.3, H + 1.7, -2.4], 'thTile', { plain: true }); k.quad([a - 0.3, H - 0.3, -0.2], [b + 0.3, H - 0.3, -0.2], [b + 0.3, H - 0.3, F + 1.1], [a - 0.3, H - 0.3, F + 1.1], tr, { plain: true, n: [0, -1, 0] }); }
    else if (t.top === 'mansard') { k.quad([a, H, F], [b, H, F], [b - 0.8, H + 3.6, -1.6], [a + 0.8, H + 3.6, -1.6], 'tsKnG', { plain: true }); for (i = 0; i < n; i++) k.box(a + ws * (i + 0.5), 0, 1.5, 1.6, H + 0.4, H + 2.6, 'thWhiteP'); }
    else if (t.top === 'ped') k.pediment(0, H, F + 0.2, W * 0.5, W * 0.09, 0.5, tr); else k.box(0, (F - 1.3) / 2, W, F + 1.3, H - 0.6, H + 0.35, tr, { plain: true });
    }
    k.flood = null;
    // the marquee: the show on three sides, the theatre's name standing on it, bulbs under it and round its edge
    var d = t.md || 3.5, m0 = 4.1, m1 = 5.7, l = mid - mw / 2, r2 = mid + mw / 2, pc = function (u, y, q) { return [xc + ca * u + sa * q, y, zc - sa * u + ca * q]; }, bulbs = function (l, r2, y, d) { if (RP.Screens && !hush) RP.Screens.piece(pc(l, y - 0.03, F), pc(r2, y - 0.03, F), pc(r2, y - 0.03, F + d - 0.1), pc(l, y - 0.03, F + d - 0.1), { kind: 'bulbs', c: '#c08a40', b: 0.55, off: 0, rim: 0, k: 1.1 }); };
    if (fr && fr.none) { k.at(); return; }
    if (fr && fr.canopy) fr.canopy(k, { fine: false, F: F, sg: sg, bulbs: bulbs }); else {
    k.box(mid, F + d / 2, mw, d, m0, m1, 'tsDark', { top: 'tsRoof', under: true });
    var line = [l, F, l, F + d, r2, F + d, r2, F]; sg(line, m0, m0 + 0.26, { kind: 'bulbs', c: '#5a3208', b: 0.24, off: 0.06, rim: 0 }); sg(line, m1 - 0.26, m1, { kind: 'bulbs', c: '#5a3208', b: 0.24, off: 0.06, rim: 0 });
    var sh = m1 - m0 - 0.52; sg([l, F + d, r2, F + d], m0 + 0.26, m1 - 0.26, { kind: 'glow', c: typeof t.c === 'string' ? t.c : '#7a1420', off: 0.03, rim: 0, k: 0.7 }); var sw = Math.min(mw, sh * 8.2) / 2; sg([mid - sw, F + d, mid + sw, F + d], m0 + 0.26, m1 - 0.26, { kind: 'sign', s: t.show, off: 0.06, rim: 0, k: 1.15 });
    [[l, F + 0.1, l, F + d - 0.05], [r2, F + d - 0.05, r2, F + 0.1]].forEach(function (q) { sg(q, m0 + 0.26, m1 - 0.26, { kind: 'poster', ads: [t.ad], off: 0.05, rim: 0 }); });
    var nh = Math.min(1.15, mw / 9), nw = nh * 4; sg([mid - nw, F + d - 0.5, mid + nw, F + d - 0.5], m1 + 0.05, m1 + 0.05 + nh, { kind: 'sign', s: t.s, cut: true, off: 0.05, rim: 0, k: 1.4 });
    bulbs(l + 0.1, r2 - 0.1, m0, d); }
    // a name on edge in raised letters, one over the other, to be read from both sides
    if (fr && fr.blade) { var B = fr.blade, bn = B[0].length, bt = Math.min(1.25, Math.min(11, H - 7) / bn), bz = F + 1.3; k.box(B[1], bz, 0.4, 1.6, 7, 7.4 + bn * bt, B[2], { plain: true, under: true }); [1, -1].forEach(function (e) { var o = pc(B[1], 0, bz); k.at(o[0], o[2], yaw + e * Math.PI / 2); for (var j = 0; j < bn; j++) k.letters(B[0][j], 0, 7.2 + (bn - 1 - j) * bt + bt * 0.14, 0.23, bt * 0.74, B[3], { r: 0.4 }); }); k.at(xc, zc, yaw); }
    // the sign over the street
    if (t.bl) { var q = -W / 2 + W * (bu == null ? 0.5 : bu), by = m1 + 1.7, bh = Math.min(10, H - by - 0.4), bw = bh / 8 < 1.1 ? 1.1 : bh / 7; k.box(q, F + 0.5 + bw / 2, 0.42, bw + 0.3, by - 0.15, by + bh + 0.15, 'tsDark', { under: true }); [[q - 0.21, F + 0.5, q - 0.21, F + 0.5 + bw], [q + 0.21, F + 0.5 + bw, q + 0.21, F + 0.5]].forEach(function (e) { sg(e, by, by + bh, { kind: 'sign', s: 't:' + t.bl, off: 0.05, rim: 0, k: 1.3 }); }); sg([q - 0.16, F + 0.65 + bw, q + 0.16, F + 0.65 + bw], by, by + bh, { kind: 'bulbs', c: '#5a3208', b: 0.3, off: 0.03, rim: 0 }); k.box(q, F + 0.25, 0.12, 0.6, by + bh * 0.2, by + bh * 0.2 + 0.12, 'tsSteel', { plain: true }); k.box(q, F + 0.25, 0.12, 0.6, by + bh * 0.8, by + bh * 0.8 + 0.12, 'tsSteel', { plain: true }); }
    k.at();
  }
  var SHOWS = ['chowder', 'moose', 'baritone', 'duchess', 'automat', 'knock', 'gold'], SHOW = { chowder: 'CHOWDER!', moose: 'MOOSE', baritone: 'THE MASKED BARITONE', duchess: 'DUCHESS OF DELANCEY', automat: 'MIDNIGHT AT THE AUTOMAT', knock: 'KNOCK KNOCK', gold: 'HAMLET, BUT SHORTER' }, thN = 0;
  // the close work of a front of its own: rails, brackets
  function finer(k, t) { var fr = frontOf(t), W = t.x1 - t.x0, m = fr.m || t.m, yaw = t.f > 0 ? 0 : Math.PI, x = (t.x0 + t.x1) / 2; k.at(x, t.z, yaw); fr.draw(k, { fine: true, W: W, H: t.h, a: -W / 2 + (fr.round < 0 ? fr.r : 0), b: W / 2 - (fr.round > 0 ? fr.r : 0), F: 0.45, y0: 6, mid: (m ? m[0] - 0.5 : 0) * W, round: fr.round, x: x, z: t.z, yaw: yaw, sg: function () {} }); k.at(); }
  // one landmark for each street, so that a street costs one thing to draw
  // one landmark for each square of the city (256 m) they stand in: they come and go with it, over the roofs from further off nobody sees them
  function theatres(id, x, z, T, more) {
    var G = {}, at = []; T.forEach(function (t) { t.i = thN++; if (!t.show) t.show = SHOW[t.ad]; var q = Math.floor(t.at[0] / 256) + '_' + Math.floor(t.at[1] / 256); if (!G[q]) { G[q] = []; at.push(q); } G[q].push(t); });
    at.forEach(function (q, n) {
      var T = G[q], cut = [], sx = 0, sz = 0; T.forEach(function (t) { if (t.P && !t.keep) cut.push(t.at.concat([3])); sx += t.at[0] / T.length; sz += t.at[1] / T.length; });
      L.add(n ? id + '_' + n : id, { local: true, x: sx, z: sz, near: 220, high: 30, cut: cut, shell: function (k) { T.forEach(function (t) { theatre(k, t); }); if (more && !n) more(k); }, detail: function (k) { T.filter(frontOf).forEach(function (t) { finer(k, t); }); } });
    });
  }
  theatres('theatres44', -172, 74, [
    { s: 'HUBBARD', bl: 'HUBBARD', ad: 'duchess', at: [-143.4, 46.8], P: [-155.6, 30.2, -155.6, 60.8, -151.5, 60.9, -151.5, 63, -121.8, 62.2, -121.2, 30.2], f: 1, x0: -151.5, x1: -121.5, z: 62.8, h: 22.4, w: 'Terra', trim: 'White', o: 'pil', n: 5, m: [0.5, 14], bu: 0.12, c: '#6a0f14', b: 21.8, up: [-134, 30.26, -128, 37, 25.7, -125, 33, -122, 41, 24.6, -141, 41, -137, 45, 25.2] },
    { s: 'BROADWATER', bl: 'BROADWATER', ad: 'baritone', at: [-172.2, 52.6], P: [-187.8, 33.1, -187.8, 63, -156.3, 62.2, -155.6, 33.1], f: 1, x0: -187.7, x1: -156.4, z: 62.9, h: 19.4, w: 'Buff', trim: 'White', o: 'flat', n: 6, m: [0.42, 13], bu: 0.9, c: '#4a0010', b: 12.1, up: [-187, 39, -177, 60, 20.6, -182, 34, -176, 39, 20.5, -175, 33.16, -166, 36, 17.8] },
    { s: 'MONARCH', bl: 'MONARCH', ad: 'automat', at: [-199.8, 52], P: [-231.1, 63, -187.8, 63, -187.8, 37.4, -230.5, 37.4], f: 1, x0: -231, x1: -187.9, z: 63.1, h: 20.8, w: 'Gold', trim: 'Terra', o: 'arch', n: 6, m: [0.6, 16], top: 'tile', bu: 0.86, c: '#1c0f0a', b: 18.5, up: [-225, 46, -205, 55, 21.9, -201, 39, -197, 60, 22.9, -197, 46, -191, 55, 25.1, -191, 45, -188, 60, 23.4, -197, 55, -191, 60, 22.8] },
    { s: 'ST. BARNABY', bl: 'ST. BARNABY', ad: 'chowder', at: [-194.3, 99.3], P: [-215.1, 82.6, -215.1, 112.6, -177.6, 112.5, -177.7, 82.5], f: -1, x0: -215, x1: -177.8, z: 82.4, h: 23, w: 'Pink', trim: 'White', o: 'pil', n: 5, m: [0.5, 17], bu: 0.85, c: '#0e4b9a', b: 22.4, up: [-215, 89, -208, 97, 27.2, -213, 98, -208, 103, 31.6, -187, 106, -179, 109, 32.7, -191, 86, -187, 91, 27.2] },
    { s: 'TEENY', ad: 'gold', show: 'A VERY LONG PLAY · BRING A SANDWICH', at: [-172.6, 92.1], P: [-177.7, 84, -177.6, 112.6, -153.9, 112.5, -154, 83.9], f: -1, x0: -177.6, x1: -154.1, z: 83.8, h: 13.3, w: 'Red', trim: 'White', o: 'col', n: 4, nw: 5, m: [0.5, 9], c: '#f4efe2', b: 15.8, up: [-177, 88, -173, 103, 21.9, -172, 102, -159, 105, 19.9, -167, 105, -161, 110, 22.4, -168, 110, -160, 112.54, 19.9, -172, 105, -168, 109, 20.2] }
  ]);
  theatres('theatres45', -180, -7, [
    { s: 'POTTS', ad: 'gold', at: [-138.2, 14.1], P: [-155.6, 6.5, -155.6, 30.2, -121.2, 30.2, -121.2, 4.6, -151.5, 3.1, -151.5, 6.5], f: -1, x0: -151.4, x1: -121.3, z: 3.2, h: 16.8, w: 'Terra', trim: 'White', o: 'pil', n: 5, m: [0.5, 12], c: '#5a1408', b: 15.2, up: [-146, 20, -139, 30, 22, -138, 22, -128, 29, 25.3, -152, 20, -146, 25, 20.8, -128, 20, -123, 26, 25.3, -137, 20, -128, 22, 22.4, -142, 17, -137, 20, 18.4] },
    { s: 'PORTSEA', ad: 'knock', at: [-172.6, 12], P: [-184.7, 3.1, -184.7, 33.1, -155.6, 33.1, -156.5, 3.7], f: -1, x0: -184.6, x1: -156.4, z: 3.1, h: 18.7, w: 'Buff', trim: 'White', o: 'flat', n: 6, m: [0.55, 12], c: '#1b1f6a', b: 12.5, up: [-184.64, 6, -175, 14, 20.8, -184.64, 23, -175, 28, 21.4, -183, 15, -176, 22, 23.1, -179, 29, -174, 33, 22, -165, 31, -156, 33, 16.5] },
    { s: 'REGALE', ad: 'moose', show: 'GHOST ON THE G TRAIN', at: [-197.6, 20.4], P: [-214.5, 19.2, -212.5, 37.4, -187.8, 37.4, -187.8, 33.2, -184.7, 33.1, -184.7, 3.1, -211.7, 3.1], f: -1, x0: -211.6, x1: -184.8, z: 3.1, h: 17.2, w: 'Gold', trim: 'Terra', o: 'arch', n: 5, m: [0.5, 13], top: 'tile', c: '#7ee07a', b: 16, up: [-214, 16, -195, 23, 18.9, -195, 6, -185, 15, 21, -192, 15, -187, 23, 23.4, -195, 15, -192, 26, 21.1, -187, 15, -185, 26, 21.1, -192, 26, -186, 29, 30.3] },
    { s: 'GILDED', ad: 'duchess', show: 'POSSUMS! THEY PLAY DEAD. YOU CLAP.', at: [-220.8, 22.5], P: [-230.7, 3.1, -230.7, 37.4, -212.5, 37.4, -214.5, 19.2, -211.8, 3.1], f: -1, x0: -230.6, x1: -211.9, z: 3.1, h: 17.2, w: 'Gold', trim: 'Terra', o: 'arch', n: 3, m: [0.5, 10], top: 'tile', c: '#10301c', b: 14.9, up: [-227, 25, -220, 31, 23.4, -230, 22, -227, 32, 21.1] },
    { s: 'SONG CHEST', bl: 'SONG CHEST', ad: 'duchess', at: [-175, -31.7], P: [-184.7, -43.3, -184.7, -16.3, -154.8, -16.3, -154.8, -43.3], f: 1, x0: -184.6, x1: -154.9, z: -16.3, h: 15, w: 'White', trim: 'White', o: 'col', n: 4, nw: 5, m: [0.5, 12], top: 'mansard', bu: 0.08, c: '#8a5a10', b: 13.1, up: [-184.64, -28, -174, -20, 20.2, -184.64, -43, -175, -35, 20.1, -169, -42, -155, -39, 17.4, -183, -34, -177, -28, 22.8, -177, -34, -174, -28, 21.2] },
    { keep: 1, fr: 'EMPEROR45', ad: 'knock', s: 'EMPEROR', at: [0, 0], f: 1, x0: -191, x1: -184.9, z: -16.2, h: 12.6, w: 'Lime', trim: 'Lime', o: 'flat', n: 2, m: [0.5, 5.4], c: '#1b1f6a' },
    { s: 'MARTIN BUCKLE', ad: 'moose', at: [-341.3, 19.9], P: [-362.7, 3, -362.7, 29.7, -334.1, 29.8, -334, 33.2, -322.1, 33.2, -322.2, 3], f: -1, x0: -362.6, x1: -322.3, z: 2.9, h: 16.6, w: 'Tan', trim: 'White', o: 'arch', n: 9, m: [0.3, 14], c: '#f09a18', b: 15.7, up: [-362, 7, -350, 13, 23.3, -362.64, 13, -360, 30, 23.6, -360, 14, -353, 21, 26.4, -328, 9, -322.16, 16, 18.5, -353, 13, -350, 23, 23.5] }
  ]);
  theatres('theatres46', -160, -87, [
    { s: '46TH STREET', ad: 'chowder', show: 'SEVEN ANGRY BAKERS', at: [-156.7, -64.2], P: [-166.1, -76.2, -166.1, -46.3, -132.1, -46.3, -132.1, -76.2], f: -1, x0: -166, x1: -132.2, z: -76.2, h: 21.6, w: 'White', trim: 'White', o: 'arch', n: 3, m: [0.5, 14], c: '#f0dcb0', b: 19.6, up: [-166, -72, -156, -65, 22, -164, -65, -159, -55, 24.6, -158, -61, -142, -59, 22, -166, -74.8, -160, -72, 22, -165, -54, -158, -51, 31.7, -166, -65, -164, -55, 22.9] },
    { s: 'EMPEROR', bl: 'EMPEROR', ad: 'knock', at: [-182.7, -52.8], P: [-200.2, -76.2, -200.2, -46.3, -191.1, -46.2, -191, -17.6, -184.8, -17.6, -184.7, -46.3, -166.1, -46.3, -166.1, -76.2], f: -1, x0: -200.1, x1: -166.2, z: -76.2, h: 19, w: 'Red', trim: 'Lime', o: 'flat', n: 7, m: [0.5, 13], bu: 0.85, c: '#1b1f6a', b: 16.5, up: [-178, -74.8, -166.16, -66, 19.5, -178, -57, -167, -51, 19.5, -175, -65, -169, -58, 22.5, -178, -66, -175, -57, 19.6, -169, -66, -166.16, -57, 20.8, -200, -52, -195, -47, 19.4] },
    { s: 'PLANET', ad: 'baritone', at: [-98.6, -108], P: [-116, -125.9, -116, -101.1, -113.1, -101.1, -113.2, -95.7, -73.8, -95.6, -73.8, -125.8], f: 1, x0: -113.1, x1: -73.9, z: -95.7, h: 19, w: 'White', trim: 'White', o: 'arch', n: 5, m: [0.55, 15], c: '#5a0010', b: 18.4, up: [-115.94, -117, -100, -101, 26, -102, -101, -86, -98, 21.3, -109, -123, -106, -117, 26.4, -92, -112, -85, -110, 20.9] }
  ]);
  theatres('theatres47', -205, -165, [
    { s: 'MERRIWEATHER', ad: 'moose', at: [-163.1, -192.8], P: [-177.3, -206, -177.3, -175.6, -146.7, -175.6, -146.7, -206], f: 1, x0: -177.2, x1: -146.8, z: -175.6, h: 18.6, w: 'White', trim: 'Lime', o: 'grid', m: [0.5, 14], c: '#f09a18', b: 18, up: [-166, -202, -159, -199, 24.7] },
    { s: 'GILTMORE', ad: 'gold', show: 'THE UNDERSTUDY · TONIGHT: ALSO THE UNDERSTUDY', at: [-217.2, -196.2], P: [-231.1, -209.8, -231.1, -175.6, -208.1, -176.8, -208.1, -207.7, -226.6, -212.4, -226.7, -208.7], f: 1, x0: -231, x1: -208.2, z: -175.6, h: 17, w: 'White', trim: 'White', o: 'pil', n: 4, m: [0.5, 11], c: '#2a1030', b: 15.9, up: [-220, -206, -209, -203, 20.3, -227, -204, -220, -200, 22.9, -215, -201, -212, -194, 21.8, -218, -202, -215, -197, 26.1, -212, -201, -209, -196, 26.1, -220, -190, -218, -183, 18.2] },
    { s: 'MANDERLING', ad: 'automat', at: [-224.6, -142.3], P: [-230.8, -125.5, -200.5, -125.4, -200.4, -155.6, -230.7, -155.6], f: -1, x0: -230.6, x1: -200.5, z: -155.6, h: 15.2, w: 'Tan', trim: 'Terra', o: 'arch', n: 3, m: [0.5, 12], top: 'tile', c: '#1c0f0a', b: 12.7, up: [-230.74, -152, -221, -146, 19.7, -229, -144, -222, -138, 22.3] }
  ]);
  theatres('theatres48', -150, -265, [
    { s: 'LONG MEADOW', ad: 'duchess', show: 'TAP DANCE EMERGENCY', at: [-163.7, -216.3], P: [-174, -235.1, -174, -206, -146.7, -206, -146.7, -235.1], f: -1, x0: -173.9, x1: -146.8, z: -235.1, h: 18.4, w: 'Lime', trim: 'White', o: 'pil', n: 5, m: [0.5, 13], c: '#d0142f', b: 16.3, up: [-169, -216, -154, -206.06, 20.9, -173.94, -217, -169, -211, 20.6, -154, -218, -150, -214, 22.1] },
    { s: 'WALTER CRUMB', ad: 'baritone', at: [-157.2, -272.3], P: [-163.7, -254.6, -139.5, -254.6, -139.5, -284.4, -163.7, -284.4], f: 1, x0: -163.6, x1: -139.6, z: -254.6, h: 19.2, w: 'Buff', trim: 'White', o: 'arch', n: 3, m: [0.5, 11], c: '#5a0010', b: 13.7, up: [-163, -265, -155, -256, 19.4, -163, -281, -156, -274, 19.4, -163, -273, -157, -266, 22.1, -157, -274, -155, -265, 20.5, -145, -260, -140, -257, 16.2] },
    { s: 'QUILL', bl: 'QUILL', ad: 'knock', at: [115.6, -218.9], P: [105.9, -216.1, 105.9, -205.5, 133.5, -205.5, 133.5, -212.9, 130, -213, 130, -235.3, 107.8, -235.3, 107.8, -216.2], f: -1, x0: 107.9, x1: 129.9, z: -235.3, h: 13.4, w: 'White', trim: 'White', o: 'col', n: 4, nw: 3, m: [0.5, 11], bu: 0.92, c: '#1b1f6a', b: 12.8, up: [106, -216, 115, -206, 20.9, 125, -213, 133, -206, 20.9, 115, -216, 130, -213, 21, 115, -213, 124, -208, 22.7, 115, -208, 125, -206, 21, 108, -220, 112, -216, 18.1] },
    { s: 'DIPLOMAT', ad: 'chowder', at: [-145.2, -354.2], P: [-154.7, -360.4, -154.7, -345.9, -151.1, -345.8, -151.1, -334.4, -124, -334.5, -124, -361.2, -135.3, -361.2, -135.4, -364, -150.8, -364], f: 1, x0: -151, x1: -124.1, z: -334.4, h: 19, w: 'Tan', trim: 'Terra', o: 'flat', n: 6, m: [0.45, 13], c: '#0e4b9a', b: 15.7, up: [-151, -340, -132, -335.8, 18.9, -154.64, -356, -150, -346, 19.7, -146, -363.94, -141, -360, 19.7, -149, -358, -145, -353, 22.7, -129, -343, -125, -339, 19.9, -131, -338, -127, -335.8, 23.4] },
    { s: "EUSTACE O'DELL", ad: 'automat', at: [-193.6, -302.9], P: [-200.5, -314.6, -200.5, -288.2, -171.3, -288.1, -171.3, -314.6], f: -1, x0: -200.4, x1: -171.4, z: -314.6, h: 15.2, w: 'White', trim: 'White', o: 'pil', n: 5, m: [0.5, 13], c: '#1c0f0a', b: 13.6, up: [-199, -306, -193, -297, 22, -200, -311, -190, -307, 19.5, -193, -307, -191, -294, 20.4] }
  ]);
  theatres('theatres52', -185, -560, [
    { s: 'MELVIN', ad: 'moose', at: [-208.8, -539.8], P: [-218, -553.2, -218, -528.1, -216.8, -528, -216.7, -523.6, -180.6, -523.6, -180.5, -553.1], f: -1, x0: -217.9, x1: -180.6, z: -553.2, h: 21.5, w: 'Red', trim: 'White', o: 'pil', n: 5, m: [0.4, 14], top: 'ped', c: '#f09a18', b: 19, up: [-210, -550, -206, -527, 22.5, -217.94, -550, -210, -543, 22.4, -215, -542, -210, -536, 25.7, -217.94, -543, -215, -535, 22.6, -212, -535, -210, -527, 22.4] },
    { s: 'GUILDER', log: 1, ad: 'duchess', at: [-199, -588.3], P: [-213.8, -602.7, -213.8, -573, -173.9, -573, -174, -602.8], f: 1, x0: -213.7, x1: -174, z: -573, h: 17, w: 'Pink', trim: 'Terra', o: 'arch', n: 7, m: [0.5, 14], top: 'tile', c: '#8a5a10', b: 16.4, up: [-213.7, -602.6, -209, -594.5, 49, -210, -593, -202, -583, 38.4, -212, -582, -199, -578, 33.3, -202, -600, -199, -586, 32.9, -208, -599, -202, -595, 33.9] }
  ]);
  theatres('merrywick', 141, 161, [
    { s: 'MERRYWICK', ad: 'moose', keep: 1, at: [141, 161.2], P: [128, 160.6, 128, 162.2, 154, 162.2, 154, 160.6], f: -1, x0: 128, x1: 154, z: 160.6, h: 18.6, w: 'Red', trim: 'White', o: 'flat', n: 5, c: '#f09a18', b: 18, up: [] }
  ]);
  theatres('lyceum', 82, -30, [
    { s: 'ODEUM', ad: 'baritone', show: 'HAMLET, BUT SHORTER', at: [79.5, -37.6], P: [69.5, -46.1, 69.9, -16.9, 96.2, -17.3, 95.7, -46.5, 85, -46.4, 84.5, -76.4, 80, -76.4, 80.4, -46.3], f: 1, x0: 70, x1: 96.1, z: -17.2, h: 21, w: 'Grey', trim: 'Grey', o: 'col', n: 6, nw: 5, m: [0.5, 20], md: 4.2, top: 'mansard', c: '#5a1408', b: 18, up: [76, -46, 95, -36, 28.4, 81, -76, 85, -51, 31.5, 74, -24, 90, -18.6, 25.9, 91, -24, 95, -18.6, 24.1, 71, -40, 76, -35, 28.3] }
  ]);

  // ------------------------------------------------------------------ Shubert Alley, and the caricature restaurant across 44th Street
  L.add('shubertAlley', { x: -116, z: 33, near: 130, high: 8,
    shell: function (k) {
      // posters in lit frames all along the backs of the Shubert and the Booth; lamps on brackets; bollards at both ends
      for (var i = 0; i < 13; i++) { var z = 58.5 - i * 4.1; if (z < 33 && z > 27) continue; scr([-121, z + 1.1, -121, z - 1.1], 1.0, 4.3, { kind: 'poster', ads: [SHOWS[i % SHOWS.length]], off: 0.3, rim: 0.14, k: 0.95 }); }
      scr([-121, 33.2, -121, 27.2], 4.7, 5.5, { kind: 'sign', s: 'HUBBARD', off: 0.3 }); [4.4, 61.6].forEach(function (z) { for (var i = 0; i < 5; i++) k.solid(-119.6 + i * 1.9, z, 0.15, 0.15, 0, 1.1); });
    },
    detail: function (k) {
      for (var i = 0; i < 6; i++) { var z = 56.4 - i * 8.2; k.tube([[-121, 5.2, z], [-120.2, 5.6, z], [-119.8, 5.3, z]], 0.04, 5, 'tsDark'); k.lathe(-119.8, z, [[0.05, 4.7], [0.24, 4.85], [0.24, 5.2], [0.08, 5.35]], 6, 'tsWarm', { flat: true }); }
      [4.4, 61.6].forEach(function (z) { for (var i = 0; i < 5; i++) k.lathe(-119.6 + i * 1.9, z, [[0.14, 0.15], [0.14, 0.95], [0.17, 1.0], [0.1, 1.1], [0, 1.12]], 8, 'tsDark'); });
    }
  });
  S('sardRed', { kind: 0, tex: 'stucco', wall: '#7a1620', rough: 0.6 });
  L.add('sardines', { x: -144, z: 82, near: 150, high: 44, cut: [[-148, 91, 3]],
    shell: function (k) {
      var P = [-154, 82.2, -154, 112.5, -133.9, 112.5, -133.9, 82.2]; solid(k, P, 44); k.flood = WARM; k.prism(P, 0, 5, 'thWhiteP'); k.prism(P, 5, 42, 'thLime', { top: 'tsRoof' }); k.cornice(P, 41.2, [[0, 0], [0.3, 0.2], [0.8, 0.7], [0.8, 1.1], [-0.3, 1.5]], 'lime'); k.flood = null;
      k.wall(-153, 82.05, -146, 82.05, 0.4, 2.9, 'thWin'); k.wall(-142, 82.05, -135, 82.05, 0.4, 2.9, 'thWin'); k.wall(-145.4, 82.05, -142.6, 82.05, 0, 2.9, 'thDoor');
      // a red awning the width of the house, its name along it, and the upright sign at the corner
      k.quad([-134.4, 4.6, 81.8], [-153.6, 4.6, 81.8], [-153.6, 3.5, 79.6], [-134.4, 3.5, 79.6], 'sardRed', { plain: true, n: [0, 0.8, -0.6] }); k.quad([-134.4, 3.5, 79.6], [-153.6, 3.5, 79.6], [-153.6, 2.9, 79.6], [-134.4, 2.9, 79.6], 'sardRed', { plain: true, n: [0, 0, -1] });
      scr([-139, 81.7, -149, 81.7], 4.8, 6.05, { kind: 'sign', s: "Sardine's", off: 0.2, k: 1.3 }); scr([-134.8, 79.6, -153.2, 79.6], 2.82, 2.92, { kind: 'glow', c: '#ffcf8a', off: 0.02, rim: 0, k: 1.1 });
    }
  });

  // ------------------------------------------------------------------ 42nd Street, Seventh to Eighth Avenue
  // a straight bar between two points in space
  function strut(k, a, b, w, st) { k.tube([a, b], w, 4, st); }
  theatres('theatres42', -90, 238, [
    { s: 'SONNET', ad: 'gold', show: 'HAMLET, BUT SHORTER', at: [-86, 182], P: [-103.9, 162, -103.9, 192.6, -84.4, 192.7, -84.4, 221.2, -78.2, 221.2, -78.2, 192.2, -67.2, 192.2, -67.2, 162], f: -1, x0: -103.8, x1: -67.3, z: 162, h: 24, w: 'Terra', trim: 'White', o: 'arch', n: 5, m: [0.5, 16], c: '#5a1408', b: 19, up: [-103.84, 173, -78, 181, 22, -84, 163.4, -71, 168, 23.6, -75, 170, -72, 185, 21.6, -82, 181, -78, 188, 22.2, -86, 163.4, -84, 173, 21.8] }
  ]);


  
  // 42nd Street's north side: panels of dark metal, a wall of glass in a steel net, pale panels
  S('dcDark', { kind: 0, tex: 'stucco', wall: '#3a3d44', metal: 0.5, rough: 0.5, jw: 2.4, jh: 1.2 }); S('dcGlass', { kind: 1, bay: 2.1, fh: 3.1, w: 2.0, h: 2.98, sill: 0.06, n: 1, dep: 0.08, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#c2c7ca', mu: '#c2c7ca', gl: '#a9c6d4', bl: 0, e: 0, rough: 0.2, metal: 0.5, lit: 2.2 });
  // a sign on edge over the pavement of a cross street: x, z on the front, f: 1 the front looks downtown, -1 uptown
  function bladeZ(k, x, z, f, y, h, t) {
    var w = Math.max(1, h / 7), a = z + f * 0.5, b = a + f * w, l = Math.min(a, b), q = Math.max(a, b); k.box(x, (a + b) / 2, 0.4, w + 0.24, y - 0.12, y + h + 0.12, 'tsDark', { under: true, top: 'tsDark' });
    scr([x + 0.2, q, x + 0.2, l], y, y + h, { kind: 'sign', s: 't:' + t, off: 0.04, rim: 0, k: 1.35 }); scr([x - 0.2, l, x - 0.2, q], y, y + h, { kind: 'sign', s: 't:' + t, off: 0.04, rim: 0, k: 1.35 });
    [0.15, 0.85].forEach(function (g) { k.box(x, z + f * 0.25, 0.1, 0.6, y + h * g, y + h * g + 0.1, 'tsSteel', { plain: true }); });
  }
  // the way in to a house of amusement: glass doors in a frame of its own colour before the row of shops. x, z the middle of it on the front, f: 1 looks downtown, -1 uptown, w: its width,
  // st: the frame, ads: posters over the doors, glow: colours of the tubes of light round it, one inside the other
  function wayIn(k, x, z, f, w, st, ads, glow) {
    var a = w / 2, sg = function (u0, u1, d, y0, y1, o) { scr([x + f * u0, z + f * d, x + f * u1, z + f * d], y0, y1, o); }, n = ads.length, i, c;
    k.flood = WARM; k.at(x, z, f > 0 ? 0 : Math.PI); doors(k, 0.9 - a, a - 0.9, 0.36, 3); sg(0.9 - a, a - 0.9, 0.3, 0.12, 3.85, { kind: 'shops', ads: ['lobby'], b: 7, off: 0, rim: 0 }); k.wall(a - 0.9, 0.5, 0.9 - a, 0.5, 3, 6, st, { plain: true }); k.box(0, 0.6, w - 1.8, 0.6, 2.95, 3.2, st, { plain: true, under: true });
    [-1, 1].forEach(function (e) { k.box(e * (a - 0.45), 0.5, 0.9, 1.1, 0, 6, st, { plain: true }); }); k.box(0, 0.5, w, 1.1, 5.7, 6.05, st, { plain: true, under: true }); k.at(); k.flood = null;
    c = (w - 2) / n; for (i = 0; i < n; i++) sg(1 - a + c * i + 0.12, 1 - a + c * (i + 1) - 0.12, 0.5, 3.35, 5.6, { kind: 'poster', ads: [ads[i]], off: 0.1, rim: 0.06, k: 0.95 });
    (glow || []).forEach(function (g, j) { var u = a - 0.12 - j * 0.24; sg(-u - 0.06, -u + 0.06, 1.05, 0.2, 5.95 - j * 0.24, { kind: 'glow', c: g, off: 0.03, rim: 0 }); sg(u - 0.06, u + 0.06, 1.05, 0.2, 5.95 - j * 0.24, { kind: 'glow', c: g, off: 0.03, rim: 0 }); });
  }
  S('sdDoor', { kind: 0, tex: 'stucco', wall: '#59636a', metal: 0.3, rough: 0.6 });
  S('flame', { kind: 0, tex: 'stucco', wall: '#ffa02c', glow: 1.6, grit: 0 });
  // a candle as tall as a door, wax running down it: what else would stand before a wax museum
  function candle(k, x, z, h) {
    k.lathe(x, z, [[0.62, 0.1], [0.66, 0.3], [0.5, 0.42], [0.36, 0.6], [0.34, h - 0.3], [0.4, h - 0.12], [0.3, h], [0, h - 0.06]], 10, 'thWhiteP'); for (var i = 0; i < 7; i++) { var a = i * 0.9, l = 0.5 + (i * 37 % 10) * 0.13, X = x + Math.cos(a) * 0.35, Z = z + Math.sin(a) * 0.35; k.tube([[X, h - 0.1, Z], [X, h - l, Z]], 0.075, 5, 'thWhiteP'); }
    k.lathe(x, z, [[0.03, h - 0.05], [0.13, h + 0.2], [0.09, h + 0.45], [0, h + 0.75]], 7, 'flame'); k.solid(x, z, 0.5, 0.5, 0, h);
  }
  // the block of 42nd Street itself stands in fortysecond.js, which builds with these
  // Signs of what comes and goes with its square (local: true). RP.Screens wants every sign before the first picture, long before those buildings are there, or their marquees stay black: so all of them are
  // gone through once at the start, with hands that build nothing, for their signs alone. o.signs = true says that a local landmark has some
  var NOTHING = function () { return []; }, hands = window.Proxy && new Proxy({}, { get: function (t, n) { return n === 'n' || n === 'flood' || n === 'm' ? null : NOTHING; }, set: function () { return true; } });
  function late(list) { list.forEach(function (o) { if (!o || !o.local || o.signs) return; var shell = o.shell; o.signs = shell; o.shell = function (k) { hush = true; try { shell(k); } finally { hush = false; } }; }); }
  L.add('lateSigns', { x: -160, z: -20, near: 10, high: 3, cut: [], shell: function (k) { k.box(-131, 55, 0.2, 0.2, -0.3, -0.1, 'tsDark', { plain: true }); L.list.forEach(function (o) { if (o.signs) o.signs(hands); }); } });
  // A big building that is seen from the river, in two halves: what is large stays in the shape that is always there, for the whole city; everything small (frames, letters, teeth of a cornice, ladders, marquees)
  // comes and goes with its square, in a local landmark called <id>Near. Both are made by the same shell(k), so a building is still written in one piece: every call to the kit is weighed after it is drawn,
  // and belongs to one half or the other. big: metres a piece must measure both ways to be seen from afar; one of many triangles must be larger. The signs, and what is solid, belong to the first half
  function halve(ids, big, up) {   // up: metres; what stands higher is a landmark of its own (<id>Near2), so the street front is thinned out by its own distance, not by that of the whole tower
    ids.forEach(function (id) {
      var o = L.by[id], shell = o.shell; function half(k, near) {
        var own = [], deep = 0, n; for (n in k) if (typeof k[n] === 'function' && k[n].piece && !Object.prototype.hasOwnProperty.call(k, n)) own.push(n);
        own.forEach(function (n) { var f = k[n]; k[n] = function () {
          if (deep) return f.apply(k, arguments); deep = 1; var v = k.n, x = k.X.length, q = k.ones && k.ones.length, out, a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9], i, j, t; try { out = f.apply(k, arguments); } finally { deep = 0; } if (k.n === v) return out;
          for (i = v * 3; i < k.P.length; i += 3) for (j = 0; j < 3; j++) { t = k.P[i + j]; if (t < a[j]) a[j] = t; if (t > b[j]) b[j] = t; } var w = Math.max(b[0] - a[0], b[2] - a[2]), h = b[1] - a[1], T = (k.X.length - x) / 3;
          var far = (h < 0.3 ? Math.min(b[0] - a[0], b[2] - a[2]) : Math.min(w, h)) > (o.bigger || big || 2) + T / 60; if (near ? !far && (!up || (a[1] > up ? 2 : 1) === near) : far) return out;
          k.P.length = v * 3; k.N.length = v * 4; k.U.length = v * 2; k.Q.length = v * 4; k.F.length = v * 4; k.X.length = x; k.n = v; if (k.ones) k.ones.length = q; return out;
        }; });
        if (near) k.solid = function () { return k; }; var was = hush; if (near) hush = true; try { shell.call(o, k); } finally { hush = was; own.forEach(function (n) { delete k[n]; }); if (near) delete k.solid; }
      }
      o.shell = function (k) { half(k, 0); }; (up ? ['Near', 'Near2'] : ['Near']).forEach(function (e, i) { L.add(id + e, { half: id, local: true, x: o.x, z: o.z, near: o.near, high: o.high, cut: [], shell: function (k) { half(k, i + 1); } }).file = o.file; });
    });
  }
  // close work of a few hundred triangles costs more to draw by itself (a mesh of its own, up to three draw calls) than it saves: it stands in the shape instead
  function fold(ids) { ids.forEach(function (id) { var o = L.by[id], sh = o.shell, D = [].concat(o.detail || []); delete o.detail; o.shell = function (k) { sh.call(o, k); D.forEach(function (d) { k.at(); k.flood = null; d.call(o, k); }); k.at(); }; }); }
  L.ts = { fold: fold, late: late, halve: halve, scr: scr, shops: shops, solid: solid, box: box, doors: doors, bladeZ: bladeZ, wayIn: wayIn, candle: candle, strut: strut, ring: ring, WARM: WARM, LIT: LIT };
  S('tsGold', { kind: 0, tex: 'stucco', wall: '#c99a3a', metal: 0.7, rough: 0.35, grit: 0.15 });
  // a great golden hand, palm up over the sidewalk, that holds the sign
  function hand(k, x, z, y) { k.flood = WARM; k.at(x, z, 0); k.lathe(0, 0, [[0.95, y], [0.9, y + 2], [1.15, y + 3.4], [1.5, y + 4.6], [1.45, y + 5.6], [0.9, y + 6.1], [0, y + 6.2]], 10, 'tsGold'); [[-1.35, 3.1, 0.28], [-0.5, 3.8, 0.3], [0.4, 3.6, 0.3], [1.2, 2.9, 0.26]].forEach(function (f) { k.tube([[f[0], y + 5.3, 0], [f[0] * 1.15, y + 5.6 + f[1] * 0.5, -0.1], [f[0] * 1.2, y + 5.6 + f[1], -0.7]], f[2] * 1.25, 7, 'tsGold'); }); k.tube([[1.2, y + 3.6, 0], [2.2, y + 4.9, -0.2], [2.5, y + 6.3, -0.4]], 0.4, 7, 'tsGold'); k.at(); k.flood = null; }

  // ------------------------------------------------------------------ Eleven Times Square: a crystal on the corner of Eighth Avenue
  S('elBar', { kind: 0, tex: 'stucco', wall: '#dadddc', jw: 0, jh: 0, rough: 0.4 }); S('elGlass', { sp: '#aab5ba', wall: '#c3cbce', mu: '#7f8a90', gl: '#cfe0ea', f0: 0.42, h: 2.5, sill: 1 }, 'tsGlass');
  L.add('elevenTimes', { x: -226, z: 283, near: 300, high: 180, cut: [[-227.7, 290.7, 4], [-208.6, 274.8, 3]],
    shell: function (k) {
      var B = [-259.3, 258.4, -255.6, 291.5, -254.4, 309.5, -240.4, 312.9, -185.9, 312.6, -186.2, 284.1, -195.9, 283.2, -195.9, 254.2, -253.2, 253.9]; solid(k, [-256, 254, -186, 312], 180);
      // the round corner (photographs): glass between long silver blades that run round it without a break, two boards low on either side
      var i, n = 10, R = 12, C = [], t; for (i = 0; i <= n; i++) { t = i / n * PI / 2; C.push(-247.2 - R * Math.cos(t), 266 - R * Math.sin(t)); } B = [-255.6, 291.5, -254.4, 309.5, -240.4, 312.9, -185.9, 312.6, -186.2, 284.1, -195.9, 283.2, -195.9, 254].concat(C.reduceRight(function (a, v, q) { if (q % 2 === 0) a.push(v, C[q + 1]); return a; }, []));
      var O = [-196, 254].concat(B.slice(16), [-258.4, 289]); for (var y = 7.6; y < 28.6; y += 1.55) for (i = 0; i + 3 < O.length; i += 2) { var ax = O[i], az = O[i + 1], bx = O[i + 2], bz = O[i + 3], l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l * -0.35, nz = (bx - ax) / l * 0.35; k.prism([bx, bz, bx + nx, bz + nz, ax + nx, az + nz, ax, az], y, y + 0.5, 'elBar', { plain: true, top: 'elBar' }); } shops(k, B, 7, ['bank', 'lobby', 'news', 'tardy', 'lobby', 'coffee'], { b: 11 }); k.prism(B, 7, 28.5, 'tsGlass', { top: 'tsRoof' });
      k.prism([-256.2, 262.5, -258, 276, -255.6, 291.5, -254.4, 309.5, -218.9, 309.7, -218.8, 307.3, -198.6, 307.2, -198.7, 284.2, -221.8, 284.2, -221.9, 259.8], 28.5, 141.6, 'elGlass', { top: 'tsRoof' }); k.prism([-254.4, 262.5, -258.5, 276, -253, 291.5, -241.8, 291.7, -241.7, 307.4, -198.6, 307.2, -198.7, 284.2, -221.8, 284.2, -221.9, 262], 141.6, 172, 'elGlass', { top: 'tsRoof' }); k.prism([-241.8, 283, -241.7, 307.4, -198.6, 307.2, -198.7, 284.2], 172, 183.5, 'tsLouvre', { top: 'tsRoof' });
      scr([-226, 253.4, -245, 253.4], 8.4, 16, { ads: 'big3', t: 9 }); scr([-259.6, 268, -259, 286], 8.4, 16, { ads: 'town', t: 9 });
    }
  });

  // ------------------------------------------------------------------ the bus terminal: brick and dark glass behind steel trusses in great Xs, ramps behind
  S('paBol', { kind: 0, tex: 'stucco', wall: '#8b8781', metal: 0.35, rough: 0.45, grit: 0.5, jw: 0, jh: 0 });
  S('paGran', { kind: 0, tex: 'stucco', wall: '#4d413d', rough: 0.2, grit: 0.55, jw: 2.4, jh: 1.6 }); S('paPan', { kind: 0, tex: 'concrete', wall: '#9c9a94', jw: 2.42, jh: 1.25, grit: 0.5 }); S('paGrey', { kind: 0, tex: 'stucco', wall: '#77756f', jw: 2.4, jh: 1.6, rough: 0.7 }); S('paPlum', { kind: 0, tex: 'brick', wall: '#5b3a37' }); S('paYel', { kind: 0, tex: 'stucco', wall: '#d9a514', rough: 0.55, grit: 0.7 }); S('paBlk', { kind: 0, tex: 'stucco', wall: '#1b1b1d', rough: 0.45, grit: 0.4 }); S('paBlue', { kind: 0, tex: 'stucco', wall: '#6d8296', rough: 0.5, grit: 0.7 }); S('paGrn', { kind: 0, tex: 'stucco', wall: '#24483a', rough: 0.8, jw: 1.2, jh: 1.2, grit: 0.7 }); S('paDark', { kind: 1, bay: 1.8, fh: 2.9, w: 1.7, h: 2.74, sill: 0.08, n: 1, dep: 0.1, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#232424', mu: '#232424', gl: '#77807f', bl: 0, e: 0, lit: 1.4, rough: 0.4 }); S('paDoor', { kind: 0, tex: 'stucco', wall: '#4b5357', metal: 0.5, rough: 0.45, jw: 1.4 });
  S('paWin', { kind: 1, bay: 4.9, fh: 6.4, w: 4.5, h: 4.7, sill: 1.1, n: 3, mw: 0.1, dep: 0.5, px: 1, py: 3, fr: 0.06, tex: 'brick', wall: '#6b4a3c', mu: '#3a3a3a', gl: '#9ba7a8', bl: 0.05, e: 0, lit: 1.6 }); S('paBrick', { kind: 0, tex: 'brick', wall: '#a8705a' }); S('paSteel', { kind: 0, tex: 'stucco', wall: '#8b8f90', metal: 0.45, rough: 0.5, grit: 0.7 }); S('paConc', { kind: 0, tex: 'concrete', wall: '#8f8a82', jw: 3, jh: 1.5 });
  L.add('portAuthority', { x: -340, z: 325, near: 320, high: 40, cut: [[-349.7, 339.6, 6]],
    shell: function (k) {
      var N = [-404.8, 254.2, -404.8, 283, -397.8, 283.2, -397.8, 315, -292.6, 315, -292.6, 254.2], Z = [-535, 331.4, -535, 392.4, -292.6, 392.4, -292.6, 331.4], i;
      solid(k, [-404, 254.2, -292.6, 315], 27); [[-535, -503.4, 331.4, 392.4, 0], [-492.1, -292.6, 331.4, 392.4, 0], [-503.4, -492.1, 331.4, 383, 0], [-503.4, -492.1, 383, 392.4, 4.4]].forEach(function (b) { k.solid((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[1] - b[0]) / 2, (b[3] - b[2]) / 2, b[4], 30); }); k.solid(-345, 323, 52, 8.4, 6.6, 27);
      k.flood = ['#ffd9a8', 0.4, 0.02, 4, 30, 1]; k.prism(N, 6.4, 27, 'paWin', { top: 'tsRoof' }); k.prism(Z, 6.4, 30, 'paWin', { top: 'tsRoof' }); k.wall(-397, 315, -292.8, 315, 6.6, 27, 'paConc', { plain: true }); k.prism([-396.8, 315, -396.8, 331.4, -293.4, 331.4, -293.4, 315], 6.6, 27, 'paWin', { top: 'tsRoof' }); k.cap([-396.8, 315, -396.8, 331.4, -293.4, 331.4, -293.4, 315], 6.6, 'paConc', { down: true });
      k.prism(N, 0, 6.4, 'paBrick'); k.prism([-535, 331.4, -535, 392.4, -503.4, 392.4, -503.4, 383, -492.1, 383, -492.1, 392.4, -292.6, 392.4, -292.6, 331.4], 0, 6.4, 'paBrick'); shops(k, [-292.6, 315, -292.6, 254.2, -404.8, 254.2], 6.4, ['lobby', 'news', 'donut', 'lobby', 'coffee', 'burger', 'lobby', 'sale'], { b: 11, open: true }); shops(k, [-292.6, 392.4, -292.6, 331.4], 6.4, ['lobby', 'pigeon', 'lobby', 'coffee', 'donut', 'news'], { b: 12, open: true });
      // 40th and 41st Street: the long blind sides. Orange brick over a chest-high foot of polished granite, concrete piers between, steel doors and louvres
      var side = function (x0, x1, z, f) { var n = Math.round((x1 - x0) / 7.3), b = (x1 - x0) / n, w = function (a, c, y0, y1, d, st) { var A = Math.max(a, c), B = Math.min(a, c); if (f > 0) k.wall(A, z + d, B, z + d, y0, y1, st, { plain: true }); else k.wall(B, z - d, A, z - d, y0, y1, st, { plain: true }); }; k.box((x0 + x1) / 2, z + f * 0.08, x1 - x0, 0.36, 0, 1.55, 'paGran', { plain: true });
        for (var j = 0; j <= n; j++) { var x = x0 + b * j; k.box(x, z + f * 0.2, 1.3, 0.8, 1.55, 6.4, 'paConc', { plain: true }); k.box(x, z + f * 0.22, 1.5, 0.96, 0, 1.6, 'paGran', { plain: true }); if (j === n) break; if (j % 5 === 2) w(x + 1.6, x + b - 1.6, 0.1, 2.9, 0.3, 'paDoor'); else if (j % 5 === 4) w(x + 1.4, x + b - 1.4, 2.4, 5.4, 0.06, 'tsLouvre'); } };
      // 40th Street bay by bay from Ninth Avenue, as the photos of March 2024 have it. B bowling, G grey stone, C bare concrete in panels with the holes of its ties, R the ramp, K brick on granite, D dark glass doors, M steel doors, N plum brick, W shop windows on granite
      var south = function () { var Q = 'BBGCRRCKKKCCKDKKKKKCCMKKKKKKCCNWW', b = 240 / 33, z = 392.4, j, x, t, a, c, on = function (u, v, y0, y1, d, st) { k.box((u + v) / 2, z + d / 2, v - u, d, y0, y1, st, { plain: true }); };
        for (j = 0; j < 33; j++) { t = Q[j]; a = -534 + b * j; c = a + b; x = (a + c) / 2; if (t === 'R') continue; if ('KMDW'.indexOf(t) >= 0) on(a, c, 0, 1.55, 0.26, 'paGran');
          if (t === 'C') on(j === 6 ? -492.1 : a, j === 3 ? -503.4 : c, 0, 6.4, 0.34, 'paPan'); else if (t === 'G') on(a, c, 0, 6.4, 0.3, 'paGrey'); else if (t === 'N') on(a, c, 0, 6.4, 0.06, 'paPlum'); else if (t === 'M') k.wall(x + 1.7, z + 0.3, x - 1.7, z + 0.3, 0.1, 2.9, 'paDoor', { plain: true });
          else if (t === 'D') { on(x - 2.9, x + 2.9, 0, 3.3, 0.3, 'paBlk'); k.wall(x + 2.7, z + 0.34, x - 2.7, z + 0.34, 0.1, 3, 'paDark'); } else if (t === 'W') { on(a, c, 1.55, 4.7, 0.2, 'paBlk'); k.wall(c - 0.8, z + 0.24, a + 0.8, z + 0.24, 1.6, 4.5, 'paDark'); } }
        for (j = 0; j <= 33; j++) { if (j < 3 || j === 4 || j === 5 || j === 6) continue; if (Q[j - 1] === 'C' && Q[j] === 'C') continue; x = Math.min(-534 + b * j, -294.6); k.box(x, z + 0.2, 1.3, 0.8, 1.55, 6.4, 'paConc', { plain: true }); k.box(x, z + 0.22, 1.5, 0.96, 0, 1.6, 'paGran', { plain: true }); }
        // the ramp for the buses and the staff's cars: yellow to a man's height, a roller gate at the back
        k.box(-497.75, 387.7, 11.3, 9.4, 4.4, 6.4, 'paPan', { under: true }); k.box(-503.3, 387.8, 0.2, 9.5, 0, 2.1, 'paYel', { plain: true }); k.box(-492.2, 387.8, 0.2, 9.5, 0, 2.1, 'paYel', { plain: true }); k.box(-503.32, 387.8, 0.16, 9.4, 2.1, 4.4, 'paPan', { plain: true }); k.box(-492.18, 387.8, 0.16, 9.4, 2.1, 4.4, 'paPan', { plain: true });
        k.wall(-492.1, 383.08, -503.4, 383.08, 0, 4.4, 'paPan', { plain: true }); k.wall(-493, 383.15, -502.5, 383.15, 0.1, 4.1, 'ptGate', { plain: true }); [-500.5, -495].forEach(function (u) { k.box(u, 387.5, 0.25, 3.4, 4.3, 4.38, 'ptTube', { plain: true, under: true }); });
        // the bowling lounge at the corner of Ninth: black, a low wide window, its name over it
        on(-534.6, -519.2, 0, 6.4, 0.3, 'paBlk'); shops(k, [-533.4, z + 0.3, -520.6, z + 0.3], 3.5, ['lobby'], { b: 6.4 }); scr([-533, z + 0.34, -521, z + 0.34], 3.9, 5.4, { kind: 'sign', s: 'GUTTER GLORY BOWLING', off: 0.12, rim: 0.12, k: 1.25 }); };
      south(); side(-534, -406, 331.4, -1); k.flood = null;
      // the trusses: top and bottom chords, and an X in every bay, on Eighth Avenue, 42nd and 41st Street
      var X = function (x0, z0, x1, z1, n, y0, y1) { var P = function (t, y) { return [x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t]; }; strut(k, P(0, y0), P(1, y0), 0.6, 'paSteel'); strut(k, P(0, y1), P(1, y1), 0.6, 'paSteel'); strut(k, P(0, (y0 + y1) / 2), P(1, (y0 + y1) / 2), 0.32, 'paSteel'); for (var j = 0; j < n; j++) { strut(k, P(j / n, y0), P((j + 1) / n, y1), 0.42, 'paSteel'); strut(k, P(j / n, y1), P((j + 1) / n, y0), 0.42, 'paSteel'); strut(k, P(j / n, y0), P(j / n, y1), 0.42, 'paSteel'); } strut(k, P(1, y0), P(1, y1), 0.42, 'paSteel'); };
      X(-291.7, 392.6, -291.7, 330.8, 4, 6.8, 26.4); X(-291.7, 315.4, -291.7, 253.4, 4, 6.8, 26.4); X(-291.8, 253.4, -405, 253.4, 7, 6.8, 26.4); X(-291.7, 330.8, -291.7, 315.4, 1, 6.8, 26.4); X(-396, 330.6, -500, 330.6, 6, 6.8, 26.4);
      for (i = 0; i < 9; i++) k.box(-291.9, 389 - i * 7.2 - (i > 7 ? 14 : 0), 1, 1, 0, 6.4, 'paSteel', { plain: true });
      k.box(-290.3, 284, 3.6, 56, 6.0, 6.6, 'paSteel', { under: true }); k.box(-290.3, 362, 3.6, 56, 6.0, 6.6, 'paSteel', { under: true }); scr([-290.6, 312, -290.6, 256], 5.9, 6.05, { kind: 'glow', c: '#ffe8c8', off: 0, rim: 0 });
      scr([-288.4, 380, -288.4, 344], 6.7, 9.6, { kind: 'sign', s: 'BUS TERMINAL', off: 0.05, k: 1.25, rim: 0.3 }); scr([-288.4, 308, -288.4, 284], 6.7, 9.4, { kind: 'sign', s: 'BUS TERMINAL', off: 0.05, k: 1.25 });
      // the corner wrapped in a net of lights
      scr([-291, 280, -291, 252.7, -330, 252.7], 11.5, 25.5, { ads: ['nimbus', 'air', 'band', 'ny', 'jersey', 'tide'], t: 10, off: 0.6, k: 0.9, face: [0.72, 0.5] });
      // the roof where cars park, and the ramps for the buses going down toward Ninth Avenue
      k.box(-420, 362, 190, 50, 30, 33.4, 'paConc', { top: 'tsRoof' }); k.box(-305, 384.6, 9, 7, 30, 38, 'paBrick', { top: 'tsRoof' }); plant(k, -375, 298, 17, 24, 27, 7);
    },
    // fat steel bollards along the kerbs of 40th Street and Eighth Avenue
    detail: function (k) {
      // (the kerbs are at z 395.65, further west 396.15, and x -286.5; none where a tree, a lamp or a box stands, nor in front of the ramp)
      var no = [-524.2, -519.5, -523.9, -509, -510.4, -491.9, -481.8, -479.9, -476, -457.3, -456.4, -443, -431.4, -429.3, -428.1, -411.8, -410, -397.8, -395.3, -384, -383, -377, -372.4, -368.5, -361.1, -344, -334.7, -325.8, -318, -310.3], x, z, i;
      for (x = -530; x < -296; x += 2.1) { if (x > -503.6 && x < -492 || no.some(function (u) { return Math.abs(u - x) < 0.95; })) continue; slant(k, x, x < -450 ? 395.6 : 395.1); } for (z = 340; z < 388; z += 2.4) slant(k, -287.05, z);
      // two in black and yellow at the ramp
      [-503.9, -491.4].forEach(function (u) { for (i = 0; i < 5; i++) k.lathe(u, 394, [[0.17, 0.1 + i * 0.2], [0.17, 0.3 + i * 0.2]], 8, i % 2 ? 'paBlk' : 'paYel'); k.lathe(u, 394, [[0.17, 1.1], [0, 1.16]], 8, 'paYel'); k.solid(u, 394, 0.17, 0.17, 0, 1.1); });
      // steel hatches in the sidewalk, each in its pale frame
      [-331, -341, -352, -404].forEach(function (u) { k.box(u, 393.95, 3, 1.3, 0.1, 0.162, 'paPan', { plain: true }); k.box(u, 393.95, 2.7, 1, 0.1, 0.17, 'paDoor', { plain: true }); });
      // iron hoops round the beds of the trees
      [-519.5, -479.9, -456.4, -431.4, -395.3, -384, -310.3].forEach(function (u) { var w = u < -450 ? 395.35 : 395, Y = [0.28, 0.5]; Y.forEach(function (y) { [-0.62, 0.55].forEach(function (d) { k.box(u, w + d, 2.3, 0.03, y, y + 0.03, 'paBlk', { plain: true }); }); [-1.15, 1.15].forEach(function (d) { k.box(u + d, w - 0.035, 0.03, 1.17, y, y + 0.03, 'paBlk', { plain: true }); }); }); for (i = 0; i < 7; i++) k.box(u - 1.15 + i * 0.383, w - 0.62, 0.03, 0.03, 0.1, 0.5, 'paBlk', { plain: true }); hedge(k, u, w - 0.03, 2.1, 1.0, u); });
      // yellow barriers in front of the bowling lounge
      [-532, -529.6, -524.4, -522].forEach(function (u) { var w = 393.7; k.tube([[u - 1.1, 0.25, w], [u - 1.1, 1.12, w], [u + 1.1, 1.12, w], [u + 1.1, 0.25, w], [u - 1.1, 0.25, w]], 0.025, 5, 'paYel'); for (i = 0; i < 12; i++) k.tube([[u - 1 + i * 0.18, 0.25, w], [u - 1 + (i + (i % 2 ? -0.35 : 0.35)) * 0.18, 1.12, w]], 0.012, 3, 'paYel'); [-0.8, 0.8].forEach(function (d) { k.tube([[u + d, 0.12, w - 0.28], [u + d, 0.27, w], [u + d, 0.12, w + 0.28]], 0.022, 4, 'paYel'); }); k.solid(u, w, 1.1, 0.08, 0, 1.1); });
      // scaffolding over the sidewalk, on pipes painted in whatever paint there was
      var P = ['paBlue', 'paYel', 'paConc', 'paBlue', 'paPlum', 'paYel', 'paConc', 'paBlue']; k.box(-480.2, 394.05, 21.6, 2.3, 3.1, 3.25, 'paGrn', { under: true }); k.box(-480.2, 395.2, 21.6, 0.06, 3.25, 4.2, 'paGrn', { plain: true }); [-491, -469.4].forEach(function (u) { k.box(u, 394.05, 0.06, 2.3, 3.25, 4.2, 'paGrn', { plain: true }); });
      for (i = 0; i < 8; i++) { x = -490.7 + i * 3; [393.15, 395.02].forEach(function (w) { k.tube([[x, 0.12, w], [x, 3.1, w]], 0.045, 6, P[(i + (w > 394 ? 3 : 0)) % 8]); k.box(x, w, 0.26, 0.26, 0.1, 0.15, 'nyWd', { plain: true }); k.solid(x, w, 0.06, 0.06, 0, 3.1); if (i < 7) { k.tube([[x, 2.9, w], [x + 3, 2.9, w]], 0.03, 4, 'paBlue'); if (w < 394) { k.tube([[x, 1.05, w], [x + 3, 1.05, w]], 0.025, 4, 'paBlue'); k.tube([[x, 0.4, w], [x + 3, 2.6, w]], 0.02, 4, 'paConc'); k.tube([[x, 2.6, w], [x + 3, 0.4, w]], 0.02, 4, 'paConc'); } } }); if (i % 2) k.box(x - 1.5, 394.05, 0.7, 0.12, 3.02, 3.08, 'ptTube', { plain: true, under: true }); }
    }
  });

  // ------------------------------------------------------------------ 41st Street under the bus terminal: a hundred metres of cream tile and lamps, the doors to the buses, the cab stand.
  // No sun gets in: every face here looks at the ground as far as the light is concerned (n), and has a little light of its own
  S('ptTile', { kind: 0, tex: 'stucco', wall: '#cbc3aa', jw: 0.42, jh: 0.21, rough: 0.9, glow: 0.16, grit: 0.7 }); S('ptBlue', { kind: 0, tex: 'stucco', wall: '#2f5f8f', jw: 0.42, jh: 0.21, rough: 0.9, glow: 0.2, grit: 0.4 }); S('ptConc', { kind: 0, tex: 'concrete', wall: '#8b867c', glow: 0.1, grit: 0.9 }); S('ptGran', { kind: 0, tex: 'stucco', wall: '#4f4542', rough: 0.95, jw: 1.5, jh: 1.1, glow: 0.06 }); S('ptGate', { kind: 0, tex: 'stucco', wall: '#6d757a', jw: 8, jh: 0.12, rough: 0.9, glow: 0.08 }); S('ptTube', { kind: 0, tex: 'stucco', wall: '#f2f6ee', glow: 2.2, grit: 0 });
  S('ptDoor', { kind: 1, bay: 1.3, fh: 2.9, w: 1.2, h: 2.74, sill: 0.08, n: 1, dep: 0.06, px: 1, py: 1, fr: 0.07, tex: 'stucco', wall: '#8f979b', mu: '#8f979b', metal: 0.5, rough: 0.4, bl: 0, e: 0, lit: 14, gl: '#e6f0ea' });
  L.add('passage41', { x: -345, z: 323, near: 170, high: 7, cut: [],
    shell: function (k) {
      var X0 = -396.8, B = 103.6 / 14, D = [0, -1, 0], i, x, q = function (f, a, b, y0, y1, d, st) { var z = f > 0 ? 315 + d : 331.4 - d, l = f > 0 ? a : b, r = f > 0 ? b : a; k.quad([l, y0, z], [r, y0, z], [r, y1, z], [l, y1, z], st, { plain: true, n: D }); };
      var sg = function (f, a, b, y0, y1, d, o) { var z = f > 0 ? 315 + d : 331.4 - d; scr(f > 0 ? [a, z, b, z] : [b, z, a, z], y0, y1, o); };
      k.flood = ['#fff0d4', 0.55, 0.5, 0, 7, 1]; // (the city's own data hangs a dark slab over the road here, 5.4 m up, from x -406.6 to -291.8: this ceiling goes just under it, with an edge at each end)
      [[X0, X0 + 103.6, 315, 331.4], [-406.8, X0, 316.6, 328.2], [X0 + 103.6, -291.6, 316.6, 328.2]].forEach(function (c) { k.quad([c[0], 5.36, c[2]], [c[1], 5.36, c[2]], [c[1], 5.36, c[3]], [c[0], 5.36, c[3]], 'ptConc', { plain: true, n: D }); });
      k.quad([-291.6, 5.36, 331.4], [-291.6, 5.36, 315], [-291.6, 6.7, 315], [-291.6, 6.7, 331.4], 'ptConc', { plain: true }); k.quad([-406.8, 5.36, 316.6], [-406.8, 5.36, 328.2], [-406.8, 5.8, 328.2], [-406.8, 5.8, 316.6], 'ptConc', { plain: true });
      [1, -1].forEach(function (f) { q(f, X0, X0 + 103.6, 0, 1.1, 0.16, 'ptGran'); q(f, X0, X0 + 103.6, 1.1, 4.25, 0.1, 'ptTile'); q(f, X0, X0 + 103.6, 4.25, 4.6, 0.12, 'ptBlue'); q(f, X0, X0 + 103.6, 4.6, 5.36, 0.1, 'ptTile'); });
      for (i = 0; i <= 14; i++) { x = Math.max(X0 + 0.45, Math.min(X0 + 103.15, X0 + B * i));
        // a beam from wall to wall on its two piers
        [[-0.4, -1], [0.4, 1]].forEach(function (e) { var u = x + e[0], a = e[1] > 0 ? 331 : 315.4, b = e[1] > 0 ? 315.4 : 331; k.quad([u, 4.86, a], [u, 4.86, b], [u, 5.36, b], [u, 5.36, a], 'ptConc', { plain: true, n: D }); }); k.quad([x - 0.4, 4.86, 315], [x + 0.4, 4.86, 315], [x + 0.4, 4.86, 331.4], [x - 0.4, 4.86, 331.4], 'ptConc', { plain: true, n: D });
        [1, -1].forEach(function (f) { var w = f > 0 ? 315 : 331.4; q(f, x - 0.4, x + 0.4, 0, 4.9, 0.5, 'ptConc'); [[-0.4, -1], [0.4, 1]].forEach(function (e) { var u = x + e[0], a = w, b = w + f * 0.5, lo = Math.min(a, b), hi = Math.max(a, b); k.quad([u, 0, e[1] > 0 ? hi : lo], [u, 0, e[1] > 0 ? lo : hi], [u, 4.9, e[1] > 0 ? lo : hi], [u, 4.9, e[1] > 0 ? hi : lo], 'ptConc', { plain: true, n: D }); }); }); }
      k.flood = null;
      var N = 'TDDPLTDDPRTLDP', Z = 'LPDDTRTPDDLTPR';
      for (i = 0; i < 14; i++) { x = X0 + B * (i + 0.5); [319.2, 327.2].forEach(function (z) { [-1.7, 1.7].forEach(function (e) { k.box(x + e, z, 2.4, 0.3, 5.18, 5.3, 'ptTube', { under: true, plain: true }); }); });
        [[1, N[i]], [-1, Z[i]]].forEach(function (e) { var f = e[0], t = e[1], z = f > 0 ? 315 : 331.4;
          if (t === 'D') { var c = z + f * 0.2; if (f > 0) k.wall(x + 2.6, c, x - 2.6, c, 0.06, 2.96, 'ptDoor'); else k.wall(x - 2.6, c, x + 2.6, c, 0.06, 2.96, 'ptDoor'); k.box(x, z + f * 0.7, 5.8, 1.4, 3.05, 3.3, 'ptConc', { under: true }); k.box(x, z + f * 0.75, 4.6, 0.25, 2.99, 3.05, 'ptTube', { under: true, plain: true }); sg(f, x - 2.6, x + 2.6, 3.45, 4.1, 0.14, { kind: 'sign', s: i % 2 ? 'BUS TERMINAL' : 'BUSES · TICKETS · GATES', off: 0.1, rim: 0.05, k: 1.1 }); }
          else if (t === 'P') [-1.95, 0, 1.95].forEach(function (u, j) { sg(f, x + u - 0.72, x + u + 0.72, 1.35, 3.5, 0.14, { kind: 'poster', ads: [SHOWS[(i + j * 2) % SHOWS.length]], off: 0.08, rim: 0.08, k: 0.9 }); });
          else if (t === 'L') q(f, x - 2.4, x + 2.4, 2, 3.9, 0.13, 'ptGate'); else if (t === 'R') { q(f, x - 2.7, x + 2.7, 0.05, 3.8, 0.19, 'ptGate'); k.box(x, z + f * 0.25, 5.8, 0.4, 3.75, 4.1, 'paDoor', { plain: true, under: true }); } }); }
      // the cab stand on the south side
      scr([-344.9, 328.75, -347.9, 328.75], 2.75, 3.13, { kind: 'sign', s: 'TAXI STAND', off: 0.03, rim: 0, k: 1.1 }); scr([-347.9, 328.95, -344.9, 328.95], 2.75, 3.13, { kind: 'sign', s: 'TAXI STAND', off: 0.03, rim: 0, k: 1.1 }); k.box(-346.4, 328.85, 3.1, 0.18, 2.7, 3.18, 'tsDark', { plain: true, under: true });
      [-347.6, -345.2].forEach(function (u) { k.box(u, 328.85, 0.09, 0.09, 0.1, 2.75, 'tsSteel', { plain: true }); }); k.solid(-346.4, 328.85, 1.3, 0.1, 0, 3);
    },
    // rails for the queue, the dispatcher's box
    detail: function (k) {
      [328.85, 330.05].forEach(function (z) { k.tube([[-359, 1.02, z], [-348, 1.02, z]], 0.035, 5, 'tsSteel'); k.tube([[-359, 0.6, z], [-348, 0.6, z]], 0.025, 5, 'tsSteel'); for (var x = -359; x < -347.9; x += 2.2) k.tube([[x, 0.1, z], [x, 1.02, z]], 0.035, 5, 'tsSteel'); k.solid(-353.5, z, 5.5, 0.06, 0, 1.05); });
      k.box(-343.3, 330.2, 1.3, 1.3, 0.1, 1.1, 'paSteel', { plain: true }); [-0.6, 0.6].forEach(function (a) { [-0.6, 0.6].forEach(function (b) { k.box(-343.3 + a, 330.2 + b, 0.08, 0.08, 1.1, 2.3, 'paSteel', { plain: true }); }); }); k.box(-343.3, 330.2, 1.6, 1.6, 2.3, 2.42, 'paSteel', { under: true }); k.box(-343.3, 330.2, 0.9, 0.16, 2.24, 2.3, 'ptTube', { under: true, plain: true }); k.solid(-343.3, 330.2, 0.65, 0.65, 0, 2.4);
    }
  });

  // ------------------------------------------------------------------ The New York Minute: a cross of glass behind screens of pale ceramic rods that rise past its roof
  S('nyGl', { kind: 1, bay: 3.05, fh: 4.19, w: 2.9, h: 3.3, sill: 0.5, n: 1, dep: 0.08, px: 1, py: 1, fr: 0.04, tex: 'stucco', wall: '#adb2b4', mu: '#d5d8d8', gl: '#f2f4f4', f0: 0.3, bl: 0.45, e: 0, lit: 1.3, metal: 0.4, rough: 0.35, grit: 0.2 });
  S('nyRod', { kind: 1, bay: 1.525, fh: 4.19, w: 1.45, h: 1.15, sill: 1.35, n: 1, dep: 0.32, px: 1, py: 1, fr: 0.02, tex: 'stucco', wall: '#c3c6c6', mu: '#d5d8d8', gl: '#c4ccd0', f0: 0.08, bl: 0.2, e: 0, lit: 1.3, bn: 1, bh: 0.12, jh: 0.2, rough: 0.6, grit: 0.15 }); S('nySteel', { kind: 0, tex: 'stucco', wall: '#b9bcbd', metal: 0.3, rough: 0.5, grit: 0.2 });
  S('nyFr', { kind: 0, tex: 'stucco', wall: '#7d848a', metal: 0.45, rough: 0.5, grit: 0.3 }); S('nyOr', { kind: 0, tex: 'stucco', wall: '#b0683c', glow: 0.18, jw: 1.5, jh: 3.5, grit: 0.3 }); S('nyGr', { kind: 0, tex: 'stucco', wall: '#5d6b3c', rough: 1, grit: 0.6 }); S('nyCl', { kind: 0, tex: 'stucco', wall: '#d9d2c6', glow: 0.3, jw: 3, jh: 3, grit: 0 }); S('nyFl', { kind: 0, tex: 'stucco', wall: '#8b7a64', rough: 0.35, jw: 1.2, jh: 1.2 }); S('nyWd', { kind: 0, tex: 'stucco', wall: '#a5713c', glow: 0.2, rough: 0.6 }); S('nyBi', { kind: 0, tex: 'stucco', wall: '#dcd8cc', rough: 0.8 });
  // a column put together from four angles with steel laced across: a: along x (true) or along z
  function laced(k, x, z, h, a) {
    [-0.26, 0.26].forEach(function (e) { k.box(x + (a ? e : 0), z + (a ? 0 : e), a ? 0.1 : 0.42, a ? 0.42 : 0.1, 0.1, h, 'nyFr', { plain: true }); }); k.box(x, z, a ? 0.8 : 0.55, a ? 0.55 : 0.8, 0.1, 0.5, 'nyFr', { plain: true });
    for (var y = 0.6, i = 0; y < h - 0.6; y += 0.62, i++) strut(k, [x + (a ? -0.24 : 0.16), y, z + (a ? 0.16 : -0.24)], [x + (a ? 0.24 : 0.16), y + 0.58, z + (a ? 0.16 : 0.24)], 0.035, 'nyFr'), strut(k, [x + (a ? 0.24 : -0.16), y, z + (a ? -0.16 : 0.24)], [x + (a ? -0.24 : -0.16), y + 0.58, z + (a ? -0.16 : -0.24)], 0.035, 'nyFr');
  }
  // a stout steel bollard, its top cut at a slant
  function slant(k, x, z) { var n = 12, R = 0.2, T = [], i, a, b; for (i = 0; i <= n; i++) { a = i / n * Math.PI * 2; T.push([x + Math.cos(a) * R, 0.98 + Math.sin(a) * 0.09, z + Math.sin(a) * R]); } for (i = 0; i < n; i++) { a = T[i]; b = T[i + 1]; k.quad([b[0], 0.1, b[2]], [a[0], 0.1, a[2]], a, b, 'paBol', { plain: true }); } k.poly(T.slice(0, n).reverse(), 'paBol'); k.solid(x, z, R, R, 0, 1.1); }
  // a low bed of box: tufts of small leaves, three shades of green
  function hedge(k, x, z, w, d, seed) { var i, j, n = Math.round(w * d * 60), h = function (a) { var v = Math.sin(a * 127.1 + seed * 31.7) * 43758.5; return v - Math.floor(v); }; k.box(x, z, w, d, 0.08, 0.3, 'hdA', { plain: true });
    for (i = 0; i < n; i++) { var px = x + (h(i) - 0.5) * w, pz = z + (h(i + 0.31) - 0.5) * d, y = 0.24 + h(i + 0.57) * 0.16, a = h(i + 0.77) * 6.28, r = 0.09 + h(i + 0.13) * 0.07; for (j = 0; j < 2; j++) { var c = Math.cos(a + j * 1.9) * r, q = Math.sin(a + j * 1.9) * r; k.poly([[px - c, y, pz - q], [px + c, y, pz + q], [px + q * 0.7, y + 0.14, pz - c * 0.7]], ['hdA', 'hdB', 'hdC'][i % 3]); k.poly([[px + c, y, pz + q], [px - c, y, pz - q], [px + q * 0.7, y + 0.14, pz - c * 0.7]], ['hdA', 'hdB', 'hdC'][i % 3]); } } }
  S('hdA', { kind: 0, tex: 'stucco', wall: '#33451f', rough: 1, grit: 0.4, jw: 0, jh: 0 }); S('hdB', { kind: 0, tex: 'stucco', wall: '#4d6530', rough: 0.9, grit: 0.3, jw: 0, jh: 0 }); S('hdC', { kind: 0, tex: 'stucco', wall: '#6a8140', rough: 0.9, grit: 0.3, jw: 0, jh: 0 });
  // the low wing after photos of March 2024: blue-grey steel, tall panes with warm rooms behind them, and grey screens of rods hung before the upper floors
  S('nyCol', { kind: 0, tex: 'stucco', wall: '#5b6470', metal: 0.3, rough: 0.55, grit: 0.4, jw: 0, jh: 0 }); S('nyWing', { kind: 1, bay: 3.05, fh: 4, w: 2.92, h: 3.35, sill: 0.35, n: 2, mw: 0.06, dep: 0.12, px: 1, py: 3, fr: 0.05, tex: 'stucco', wall: '#59626c', mu: '#4d555f', gl: '#c9d2d4', f0: 0.14, bl: 0.1, e: 0, lit: 1.8, metal: 0.3, rough: 0.5, grit: 0.3 });
  S('nyShop', { kind: 1, bay: 3.05, fh: 6, w: 2.95, h: 5.5, sill: 0.2, n: 2, mw: 0.07, dep: 0.1, px: 1, py: 3, fr: 0.06, tex: 'stucco', wall: '#555d66', mu: '#4d555f', gl: '#d9b88a', f0: 0.08, bl: 0, e: 0, lit: 9, metal: 0.3, rough: 0.5, grit: 0.3 });
  S('nyLet', { kind: 0, tex: 'stucco', wall: '#f4f1ea', glow: 0.7, jw: 0, jh: 0, grit: 0 }); S('nyRoof', { kind: 0, tex: 'stucco', wall: '#8f9a9c', rough: 0.2, grit: 0.3, jw: 1.5, jh: 1.1 }); S('nyScr', { kind: 2, bay: 3.05, fh: 0.3, h: 0.17, w: 1, mw: 0.07, tex: 'stucco', wall: '#a2a4a5', sp: '#50555a', mu: '#7d8287', rough: 0.6, grit: 0.4 });
  var WING = [[-209.5, -181.8], [-172.6, -148.2]];   // from where to where the screens hang (on 41st Street taken to be the same)
  L.add('timesTower', { x: -230, z: 362, near: 380, high: 250, cut: [[-193.8, 364.2, 5]],
    shell: function (k) {
      var P = [-260.4, 337.9, -260.3, 383.4, -245.8, 383.3, -245.7, 391.1, -227.4, 391, -227.3, 382.2, -212.7, 382.1, -212.8, 338.2, -228.2, 338.2, -228.3, 332.5, -246.5, 332.5, -246.6, 337.9], Q = [-212.8, 334, -212.8, 390.4, -139, 390.2, -139.2, 334]; solid(k, [-260, 338, -212.8, 383], 240); solid(k, [-246, 332.5, -227.4, 391], 240); solid(k, Q, 22);
      k.prism([-212.8, 333.6, -212.8, 390.8, -138.7, 390.6, -138.9, 333.6], 0, 6, 'nyShop', { fl: 1, top: 'nyCol' }); k.prism(Q, 6, 22, 'nyWing', { top: 'tsRoof', fl: 4 }); WING.forEach(function (w) { k.box((w[0] + w[1]) / 2, 391.55, w[1] - w[0], 0.22, 7.6, 21, 'nyScr', { under: true }); k.box((w[0] + w[1]) / 2, 332.8, w[1] - w[0], 0.22, 7.6, 21, 'nyScr', { under: true }); }); for (var c = 0; c < 9; c++) [390.75, 333.65].forEach(function (z) { k.box(-211 + c * 9 - (c === 8 ? 0.6 : 0), z, 0.5, 0.6, 6, 22, 'nyCol', { plain: true }); });
      // the hall: open from street to street behind the glass, walls the colour of marigolds round the lifts, steel columns, a garden of birches at its back
      [[-236.55, 360.7, 47.4, 45.2, 0], [-236.95, 361.75, 18.8, 58.4, 0.02]].forEach(function (b) { k.box(b[0], b[1], b[2], b[3], 7.18 - b[4], 7.42, 'nyCl', { under: true }); k.box(b[0], b[1], b[2], b[3], 0, 0.17 + b[4] * 0.5, 'nyFl', { top: 'nyFl' }); });
      k.box(-237, 356, 13, 9, 0.1, 7.2, 'nyOr', { plain: true }); k.box(-237, 369, 13, 7, 0.1, 7.2, 'nyOr', { plain: true }); [-232, -242].forEach(function (x) { k.box(x, 362.9, 0.8, 4.2, 0.1, 7.2, 'nyWd', { plain: true }); }); [345.5, 379].forEach(function (z) { k.box(-237, z, 26, 0.3, 7.02, 7.12, 'tsWarm', { under: true, plain: true }); }); [-252, -221].forEach(function (x) { k.box(x, 361, 0.3, 34, 7.02, 7.12, 'tsWarm', { under: true, plain: true }); }); k.flood = ['#e8eef4', 0.35, 0.12, 8, 240, 1]; k.prism(P, 7.4, 227.6, 'nyGl', { top: 'tsRoof' });
      // the screens of rods stand off the four fronts, stop short of the corners, and go on above the roof with sky behind them
      [[-261.2, 340.6, -261.2, 380.7], [-211.9, 380, -211.9, 340.4], [-230.2, 331.6, -244.7, 331.6], [-243.8, 392, -229.3, 392]].forEach(function (f, i) { var dx = f[2] - f[0], dz = f[3] - f[1], nx = i === 0 ? 0.3 : i === 1 ? -0.3 : 0, nz = i === 2 ? 0.3 : i === 3 ? -0.3 : 0, y0 = i === 1 ? 27 : 11; k.prism([f[0], f[1], f[2], f[3], f[2] + nx, f[3] + nz, f[0] + nx, f[1] + nz], y0, 227.6, 'nyRod'); k.prism([f[0], f[1], f[2], f[3], f[2] + nx, f[3] + nz, f[0] + nx, f[1] + nz], 227.6, 249, 'tsLouvre', { top: 'nySteel' }); });
      // steel left bare in the notches of the cross: rods in Xs two floors high
      [[-253.6, 332.9, 1], [-220.4, 332.9, 1], [-253, 389.6, -1], [-220.2, 389.6, -1]].forEach(function (c) { for (var i = 0; i < 9; i++) { var y = 10 + i * 24, w = 6.4; strut(k, [c[0] - w, y, c[1] + 4.6 * c[2]], [c[0] + w, y + 24, c[1] + 4.6 * c[2]], 0.14, 'nySteel'); strut(k, [c[0] + w, y, c[1] + 4.6 * c[2]], [c[0] - w, y + 24, c[1] + 4.6 * c[2]], 0.14, 'nySteel'); } });
      k.prism([-241.3, 353.8, -241.2, 370.1, -232.4, 370, -232.4, 353.8], 227.6, 238, 'tsLouvre', { top: 'tsRoof' }); k.flood = ['#ffffff', 0.7, 0.7, 238, 319, 1]; k.lathe(-236.8, 362, [[1.1, 238], [0.9, 262], [0.6, 285], [0.32, 305], [0.1, 319], [0, 319.2]], 8, 'nySteel'); k.flood = null;
      scr([-261.6, 341, -261.6, 380.4], 13, 18, { kind: 'sign', s: 'THE NEW YORK MINUTE', cut: true, k: 1.3, off: 0.4, rim: 0 }); k.box(-263.4, 360.6, 4, 26, 6.6, 7.1, 'nySteel', { under: true });
      [[-259.6, 332.9], [-247.6, 332.9], [-226.6, 332.9], [-259.6, 389.8], [-226.2, 389.8], [-214, 389.8]].forEach(function (c) { k.box(c[0], c[1], 0.62, 0.42, 9.8, 227, 'nySteel', { plain: true }); });
      // the low wing's steel: one beam over all its shops instead of painted names
      [[-175.9, 333.7, 73.8, 0.5], [-175.9, 390.6, 73.8, 0.5]].forEach(function (b) { k.box(b[0], b[1], b[2], b[3], 5.75, 6.3, 'nyCol', { plain: true, under: true }); });
      // the names of its two shops, cut out and hung in the glass; a roof of steel and glass over the sidewalk
      k.letters('BEAN COUNTER COFFEE', -198.4, 4.5, 394.2, 0.55, 'nyLet', { r: 0.5 }); k.letters('PLAIN & SIMPLE', -161.5, 4.6, 391.0, 0.62, 'nyLet', { r: 0.5 });
      k.box(-198.4, 392.5, 25.2, 3.4, 4.36, 4.44, 'nyRoof', { under: true }); for (c = 0; c < 9; c++) k.box(-211 + c * 3.15, 392.5, 0.1, 3.5, 4.18, 4.36, 'nyCol', { plain: true, under: true }); k.box(-198.4, 394.2, 25.4, 0.14, 4.12, 4.46, 'nyCol', { plain: true, under: true });
    },
    detail: function (k) {
      // the panes' frames all round the hall, one bar at the height of the doors
      var P = [-260.4, 337.9, -260.3, 383.4, -245.8, 383.3, -245.7, 391.1, -227.4, 391, -227.3, 382.2, -212.7, 382.1, -212.8, 338.2, -228.2, 338.2, -228.3, 332.5, -246.5, 332.5, -246.6, 337.9], i, j;
      for (i = 0; i < P.length; i += 2) { var x0 = P[i], z0 = P[i + 1], x1 = P[(i + 2) % P.length], z1 = P[(i + 3) % P.length], l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 2.9)), h = Math.abs(x1 - x0) > Math.abs(z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; [[0.1, 0.32], [2.95, 3.1], [6.95, 7.4]].forEach(function (y) { k.box(mx, mz, h ? l : 0.14, h ? 0.14 : l, y[0], y[1], 'nyFr', { plain: true, under: true }); });
        for (j = 0; j < n; j++) { k.box(x0 + (x1 - x0) * j / n, z0 + (z1 - z0) * j / n, 0.12, 0.12, 0.1, 7.2, 'nyFr', { plain: true }); } }
      // who is in the hall: somebody at the desk, two who talk, two who wait with a phone, one by the birches (js/spots.js sees to them)
      if (RP.Spots && !RP.Spots.LIST.some(function (o) { return o.id === 'timeshall'; })) RP.Spots.LIST.push({ id: 'timeshall', m: [], x: -237, z: 361, n: function (h) { return h >= 8 && h < 20 ? 7 : h >= 6 && h < 23 ? 3 : 1; },
        at: function (i) { var q = [[-247.9, 361, -1.57, 'idle'], [-254.6, 348.2, 0.4, 'talk'], [-254.2, 349.2, 3.54, 'listen'], [-250.6, 358.6, 1.57, 'text'], [-223.6, 350, 1.57, 'phone'], [-252.6, 374.4, 0.9, 'text'], [-224.4, 369, 1.2, 'idle']][i]; return q ? { x: q[0], z: q[1], y: 0.17, yaw: q[2], pose: q[3] } : null; } });
      // doors on Eighth Avenue, the desk, the birches
      for (i = 0; i < 6; i++) { k.box(-260.5, 353.4 + i * 2.4, 0.1, 0.09, 0.2, 2.95, 'nyFr', { plain: true }); k.box(-260.72, 354.2 + i * 2.4, 0.05, 0.05, 0.8, 1.9, 'tsSteel', { plain: true }); } k.box(-249, 361, 1.1, 6.5, 0.15, 1.2, 'nyWd');
      [[-219, 345], [-217.5, 351], [-220.4, 356.5], [-217.2, 362], [-219.6, 368], [-217.8, 374.5]].forEach(function (b, n) { k.lathe(b[0], b[1], [[0.11, 0.15], [0.08, 3.4], [0.04, 6.9]], 6, 'nyBi'); }); k.box(-218.6, 360, 5.6, 34, 0.16, 0.42, 'nyGr', { plain: true });
      // the laced columns before the wing on both streets and in the notches of the tower; the bollards
      for (i = 0; i < 9; i++) { laced(k, -211 + i * 9, 333.3, 6, true); laced(k, -211 + i * 9, 391, 6, true); } [[-259.6, 332.9], [-247.6, 332.9], [-226.6, 332.9], [-259.6, 389.8], [-226.2, 389.8], [-214, 389.8]].forEach(function (c) { laced(k, c[0], c[1], 9.8, true); });
      [-257, -254.8, -252.6, -250.4, -224.6, -222.4, -220.2, -218, -215.8].forEach(function (x) { slant(k, x, 387.4); });
    }
  });

  // ------------------------------------------------------------------ McGrowl-Hill: bands of blue-green terra cotta, a crown of fins with its name
  S('mgh', { kind: 1, bay: 3.35, fh: 3.7, w: 3.1, h: 1.65, sill: 0.95, n: 4, mw: 0.09, dep: 0.16, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#5d9a90', mu: '#41685f', bl: 0.45, e: 0, rough: 0.35, bn: 1, bh: 0.1, grit: 0.5 }); S('mghP', { kind: 0, tex: 'stucco', wall: '#5d9a90', rough: 0.35, grit: 0.5 }); S('mghD', { kind: 0, tex: 'stucco', wall: '#22403f', rough: 0.35 });
  L.add('mcgraw', { x: -421, z: 280, near: 320, high: 150, cut: [[-420.2, 282, 4]],
    shell: function (k) {
      var A = [-444.9, 253.9, -444.7, 313, -405.4, 313, -405.4, 253.9], c = -424.95; solid(k, A, 64); k.flood = ['#a8e0d8', 0.35, 0.1, 4, 148, 1];
      for (var i = 0; i < 6; i++) k.box(c, 283.4, 39.7, 59.3, i * 0.95, i * 0.95 + 0.95, i & 1 ? 'mghP' : 'mghD', { plain: true, top: null }); shops(k, [-405.3, 253.7, -445, 253.7], 5.4, ['lobby', 'coffee', 'lobby'], { open: true, b: 9 });
      k.prism(A, 5.7, 27.6, 'mgh', { top: 'tsRoof' }); k.prism([-444.9, 253.9, -444.7, 306.9, -405, 306.7, -405.2, 253.9], 27.6, 44.8, 'mgh', { top: 'tsRoof' }); k.prism([-444.9, 260.2, -444.7, 300.4, -405.2, 300.3, -405.2, 260], 44.8, 64.5, 'mgh', { top: 'tsRoof' }); k.prism([-444.9, 266.7, -444.7, 294, -405, 293.9, -405.1, 266.5], 64.5, 123.8, 'mgh', { top: 'tsRoof' }); k.prism([-444.8, 273.4, -444.8, 286.8, -405.1, 286.7, -405.1, 273.2], 123.8, 133.5, 'mgh', { top: 'tsRoof' }); k.prism([-441, 269.9, -441, 290.4, -409, 290.3, -409, 269.8], 123.8, 131, 'mgh', { top: 'tsRoof' });
      // the crown: tubes of terra cotta piled up, the name between them
      [[133.5, 137.6, 0], [138, 139.2, 0.35], [139.7, 142, 1.2], [142.4, 143.6, 1.6], [144, 146.4, 2.6], [146.8, 148.6, 3.6]].forEach(function (f) { k.prism([-444.8 + f[2], 275.4 + f[2] * 0.3, -444.8 + f[2], 285 - f[2] * 0.3, -405.1 - f[2], 285 - f[2] * 0.3, -405.1 - f[2], 275.4 + f[2] * 0.3], f[0], f[1], 'mghP', { top: 'mghD' }); }); k.box(c, 280.2, 36, 7, 133.5, 147, 'mghD');
      k.flood = null; scr([-407, 275.2, -443, 275.2], 133.4, 137.9, { kind: 'sign', s: 'McGROWL-HILL', cut: true, k: 1.4, off: 0.3, rim: 0 }); scr([-443, 285.2, -407, 285.2], 133.4, 137.9, { kind: 'sign', s: 'McGROWL-HILL', cut: true, k: 1.4, off: 0.3, rim: 0 });
      scr([-417, 253.5, -433, 253.5], 4, 5.6, { kind: 'sign', s: 'McGROWL-HILL', cut: true, k: 1.1, off: 0.25, rim: 0 });
    }
  });

  // ------------------------------------------------------------------ the hotel at 43rd and Eighth, split from foot to sky by a curved beam of light
  [['1', '#3f8fc4'], ['2', '#b9ad92'], ['3', '#7a3038'], ['4', '#23407a']].forEach(function (c) { S('weS' + c[0], { kind: 0, tex: 'stucco', wall: c[1], rough: 0.25, metal: 0.4, grit: 0.1 }); }); S('weArc', { kind: 4, tex: 'stucco', wall: '#eef4ff', sp: '#e6e9ea', glow: 1.8, grit: 0 });
  S('weB', { kind: 1, bay: 1.9, fh: 3, w: 1.6, h: 2.5, sill: 0.3, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.03, span: 1, tex: 'stucco', wall: '#5f86a8', sp: '#3d6388', mu: '#7fa3bd', gl: '#8fb8d8', f0: 0.4, bl: 0.25, e: 0, rough: 0.25, metal: 0.5, grit: 0.15 }); S('weC', { kind: 1, bay: 6, fh: 3, w: 5.9, h: 1.7, sill: 0.8, n: 4, mw: 0.05, dep: 0.05, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#7d5a4a', mu: '#a5877a', gl: '#c4a08c', f0: 0.38, bl: 0.25, e: 0, rough: 0.28, metal: 0.55, grit: 0.15 });
  S('weP', { kind: 0, tex: 'stucco', wall: '#5d5f63', jw: 1.9, jh: 1.55, metal: 0.4, rough: 0.45 }); S('weM', { kind: 1, bay: 1.7, fh: 5.2, w: 1.62, h: 5.1, sill: 0.05, n: 1, dep: 0.02, px: 1, py: 1, fr: 0.02, tex: 'stucco', wall: '#b9cbc8', mu: '#b9cbc8', gl: '#d9ece8', f0: 0.1, bl: 0.7, e: 0, lit: 2 });
  L.add('splitHotel', { x: -236, z: 178, near: 340, high: 160, cut: [[-229.4, 174.2, 4], [-185.5, 174.8, 3]],
    shell: function (k) {
      var B = [-260.6, 161.8, -260.6, 192.3, -207.9, 192.4, -207.8, 161.8], W0 = [-256.1, 162, -256.1, 192.3, -231.4, 192.4, -231.4, 162], E0 = [-231.4, 162, -231.4, 192.3, -221.4, 192.4, -221.4, 162], i; solid(k, B, 40); solid(k, W0, 158); shops(k, B, 6.4, ['lobby', 'hush', 'lobby', 'coffee', 'bank'], { b: 10 }); k.prism(B, 6.4, 25.3, 'weP', { top: 'tsRoof' });
      // on Eighth: the corner in grey metal sheets, a wall of pale glass cut into a maze of bars, the board over it, the name on edge, the canopy round the corner
      k.quad([-260.75, 6.8, 164], [-260.75, 6.8, 181], [-260.75, 17.2, 181], [-260.75, 17.2, 164], 'weM'); for (i = 0; i < 9; i++) { k.box(-260.85, 172.5, 0.2, 17.2, 6.8 + i * 1.3, 6.92 + i * 1.3, 'tsSteel', { plain: true, under: true }); var mz = 164.6 + (i * 5.3) % 15; k.box(-260.85, mz, 0.2, 0.14, 6.8 + (i % 7) * 1.3, 6.8 + (i % 7 + 2.6) * 1.3, 'tsSteel', { plain: true }); k.box(-260.85, 180.4 - (i * 3.7) % 14, 0.2, 0.14, 6.8 + (i % 6) * 1.3, 6.8 + (i % 6 + 1.4) * 1.3, 'tsSteel', { plain: true }); }
      k.box(-262.3, 192, 4, 12, 5, 6.4, 'weP', { under: true, top: 'tsRoof' }); k.box(-250, 194.4, 24, 5, 5, 6.4, 'weP', { under: true, top: 'tsRoof' }); k.at(-264.35, 191.6, -PI / 2); k.letters('THE SPLIT', 0, 5.3, 0.04, 0.85, 'tsLamp', { r: 0.8 }); k.at(-250, 196.95, 0); k.letters('THE SPLIT HOTEL', 0, 5.35, 0.04, 0.75, 'tsLamp', { r: 0.8 }); k.at(); k.box(-262, 182, 2.2, 0.6, 9, 20, 'weP', { under: true, top: 'weP' }); [0, PI].forEach(function (a) { k.at(-262, 182 + (a ? -0.32 : 0.32), a); 'HOTEL'.split('').forEach(function (c, q) { k.letters(c, 0, 17.8 - q * 1.9, 0.02, 1.4, 'tsLamp', { r: 0.8 }); }); }); k.at(); k.prism([-256, 162, -256, 192.3, -207.9, 192.4, -207.8, 162], 25.3, 40, 'weB', { top: 'tsRoof' });
      k.prism(W0, 40, 151, 'weB', { top: 'tsRoof' }); k.box(-238, 177, 12.5, 27, 143, 158.4, 'weB', { top: 'tsRoof' }); k.prism(E0, 40, 143.3, 'weB', { top: 'tsRoof' });
      // the beam: x of the curve at a height. West of it (and all of the west side) blue glass with upright strips of darker and lighter blue, east of it copper with strips that lie down (photographs; until December 2026 it was the other way round)
      var cx = function (y) { var t = Math.max(0, (y - 40) / 103); return -244.6 + 13.4 * Math.pow(t, 1.9); }, n = 18, y0 = 40, y1 = 143, rnd = function (q) { var v = Math.sin(q * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); };
      [[192.75, 1], [161.6, -1]].forEach(function (f) { var st = function (xa, xb, ya, yb, s) { var z = f[0] + f[1] * 0.05; if (f[1] > 0) k.quad([xa, ya, z], [xb, ya, z], [xb, yb, z], [xa, yb, z], s, { plain: true }); else k.quad([xb, ya, z], [xa, ya, z], [xa, yb, z], [xb, yb, z], s, { plain: true }); };
        for (var y = 40; y < 142; y += 3) { var xw = cx(y + 1.5); if (f[1] > 0) k.wall(-221.3, f[0], xw, f[0], y, Math.min(143, y + 3), 'weC', { fl: 1, e: 0 }); else k.wall(xw, f[0], -221.3, f[0], y, Math.min(143, y + 3), 'weC', { fl: 1, e: 0 });
          if (rnd(y) < 0.75) { var l = 3 + rnd(y + 9) * 8, s0 = xw + 0.8 + rnd(y + 4) * Math.max(0, -223 - xw - l); st(s0, Math.min(-221.6, s0 + l), y + 0.1, y + 0.75, ['weS1', 'weS2', 'weS3', 'weS1'][Math.floor(rnd(y + 2) * 4)]); } }
        for (i = 0; i < 12; i++) { var u = -255.6 + rnd(i + f[1]) * 23, ya = 42 + rnd(i * 3 + 1) * 70, h = 14 + rnd(i * 5) * 45, yb = Math.min(150, ya + h); while (cx(ya) < u + 1.2 && ya < 150) ya += 4; if (yb - ya > 6) st(u, u + 0.8, ya, yb, i % 3 ? 'weS4' : 'weS1'); }
        for (i = 0; i < n; i++) { var a = y0 + (y1 + 3 - y0) * i / n, b = y0 + (y1 + 3 - y0) * (i + 1) / n, z = f[0] + f[1] * 0.35, xa = cx(a), xb = cx(b); if (f[1] > 0) k.quad([xa - 0.55, a, z], [xa + 0.55, a, z], [xb + 0.55, b, z], [xb - 0.55, b, z], 'weArc', { plain: true }); else k.quad([xa + 0.55, a, z], [xa - 0.55, a, z], [xb - 0.55, b, z], [xb + 0.55, b, z], 'weArc', { plain: true }); } });
      k.wall(-221.3, 162, -221.3, 192.4, 40, 143, 'weC', { e: 0 }); k.wall(-221.3, 192.4, -221.3, 162, 40, 143, 'weC', { e: 0 }); for (i = 0; i < 22; i++) { var zz = 163 + rnd(i + 40) * 20, yy = 43 + i * 4.5; k.box(-221.25, zz + 4, 0.2, 3 + rnd(i + 60) * 6, yy + 0.1, yy + 0.75, ['weS1', 'weS2', 'weS3'][i % 3], { plain: true, under: true }); }
      for (i = 0; i < 14; i++) { var za = 163 + rnd(i + 80) * 28, y2 = 44 + rnd(i + 90) * 60; k.box(-256.2, za, 0.25, 0.8, y2, Math.min(150, y2 + 15 + rnd(i + 70) * 50), i % 3 ? 'weS4' : 'weS1', { plain: true }); }
      scr([-260.8, 163, -260.8, 181], 17.8, 25, { ads: 'calm', t: 10, off: 0.6 }); scr([-252, 192.9, -258, 192.9], 26, 30, { kind: 'sign', s: 'HOTEL' });
      // the stepped brick house beside it, on 43rd Street
      var H = [-207.8, 162, -207.8, 192.4, -163.8, 192.5, -163.7, 162]; solid(k, H, 60); shops(k, H, 5.6, ['tap', 'lobby', 'slurp', 'sublet'], { b: 9 }); k.prism(H, 5.6, 24.5, 'tsBrick', { top: 'tsRoof' });
      // over the shops it is a horseshoe round a light shaft (the scan of 2017 shows the shaft; that it opens to 43rd Street is a simplification)
      [[-207.8, -188.4, 162.5, 185.9, 24.5, 50.5], [-188.4, -183.8, 162.5, 177.6, 24.5, 50.5], [-183.8, -163.8, 162.5, 185.9, 24.5, 50.5], [-207.4, -188.4, 167.4, 181.6, 50.5, 71.4], [-188.4, -183.8, 163.4, 177, 50.5, 83.6], [-183.8, -164.2, 167.4, 181.6, 50.5, 71.4], [-194, -188.4, 167.4, 178, 71.4, 83.6], [-183.8, -178, 167.4, 178, 71.4, 83.6]].forEach(function (q) { k.prism([q[0], q[2], q[0], q[3], q[1], q[3], q[1], q[2]], q[4], q[5], 'tsBrick', { top: 'tsRoof' }); });
    }
  });

  // ------------------------------------------------------------------ Restaurant Row: 46th Street, Eighth to Ninth Avenue; every house a kitchen under its own awning
  var ROWS = ['thRed', 'thLime', 'thTan', 'thBuff'], AWN = ['awnG', 'sardRed', 'awnB', 'sardRed', 'awnG', 'tsRoof']; S('awnG', { kind: 0, tex: 'stucco', wall: '#1c3a28', rough: 0.8 }); S('awnB', { kind: 0, tex: 'stucco', wall: '#14224a', rough: 0.8 });
L.add('restaurantRow', { local: true, x: -430, z: -87, near: 230, high: 25, cut: [[-509, -113, 1.5], [-504, -112, 1.5], [-497, -115, 1.5], [-492, -105, 1.5], [-487, -105, 1.5], [-482, -105, 1.5], [-477, -105, 1.5], [-473, -109, 1.5], [-465, -114, 1.5], [-456, -115, 1.5], [-448, -115, 1.5], [-442, -115, 1.5], [-436, -104, 1.5], [-429, -107, 1.5], [-387, -97, 1.5], [-379, -97, 1.5], [-373, -97, 1.5], [-366, -97, 1.5], [-360, -97, 1.5], [-357, -111, 1.5], [-351, -117, 1.5], [-509, -69, 1.5], [-503, -66, 1.5], [-496, -59, 1.5], [-491, -61, 1.5], [-486, -64, 1.5], [-482, -58, 1.5], [-477, -63, 1.5], [-449, -62, 1.5], [-446, -69, 1.5], [-439, -68, 1.5], [-432, -61, 1.5], [-397, -68, 1.5], [-409, -68, 1.5], [-404, -65, 1.5], [-413, -65, 1.5], [-391, -65, 1.5], [-419, -64, 1.5], [-368, -62, 1.5], [-385, -62, 1.5], [-426, -61, 1.5], [-373, -59, 1.5], [-379, -59, 1.5]],
    shell: function (k) {
      var N = ['CHEZ GARLIC', "THE OTHER JOE'S", 'BISTRO 8½', 'SUSHI, BASICALLY', 'CURTAIN CALL', 'LA SEGUNDA ROSA', 'OYSTERS & DEBT', 'PASTA LA VISTA', 'KNISHFUL THINKING', 'LE PARKING', 'WOK ON BY', 'TAPAS OF THE MORNING', 'THE STAGE DOOR', "GRANDMA'S REVENGE", 'CLAMS, MOSTLY', 'THE LAST CANNOLI'], c = 0;
      // [west, east, front, back, f: 1 the front looks downtown]; the gap on the north side is a car park in the real street as well
      var H = [[-509.7, -504.8, -96.4, -120, 1], [-504.8, -499.9, -96.4, -120, 1], [-499.9, -495, -96.4, -120, 1], [-495, -489.8, -96.4, -120, 1], [-489.8, -484.6, -96.4, -112, 1], [-484.6, -479.6, -96.4, -112, 1], [-479.6, -474.8, -96.4, -112, 1], [-474.8, -468.4, -96.4, -112, 1], [-468.4, -462.5, -96.4, -120, 1], [-462.5, -456.6, -96.4, -120, 1], [-456.6, -450.7, -96.4, -120, 1], [-450.7, -444.7, -96.4, -120, 1], [-444.7, -438.7, -96.4, -120, 1], [-438.7, -432.7, -96.4, -112, 1], [-432.7, -426.7, -96.4, -112, 1], [-389.8, -383.8, -96.4, -112, 1], [-383.8, -378.7, -96.4, -112, 1], [-378.7, -372.6, -96.4, -112, 1], [-372.6, -366.4, -96.4, -112, 1], [-366.4, -360.2, -96.4, -112, 1], [-360.1, -354.2, -96.4, -112, 1], [-354.2, -348.6, -96.4, -112, 1],
        [-510.7, -505, -75.5, -63, -1], [-505, -499.8, -75.5, -52, -1], [-499.8, -494.7, -75.5, -47, -1], [-494.7, -489.7, -75.5, -51, -1], [-489.7, -484.6, -75.5, -55, -1], [-484.6, -479.6, -75.5, -50, -1], [-479.6, -474.7, -75.5, -50, -1], [-451.7, -447.3, -75.5, -49, -1], [-447.3, -442.3, -75.5, -60, -1], [-442.3, -436.3, -75.5, -60, -1], [-436.3, -429.9, -75.5, -48, -1], [-429.9, -423.9, -75.5, -47, -1], [-423.9, -418, -75.5, -47, -1], [-418, -411.6, -75.5, -55, -1], [-411.6, -405.6, -75.5, -60, -1], [-405.6, -400, -75.5, -60, -1], [-400, -393.4, -75.5, -60, -1], [-393.4, -387.5, -75.5, -60, -1], [-387.5, -381.6, -75.5, -58, -1], [-381.6, -376.3, -75.5, -51, -1], [-376.3, -371.1, -75.5, -51, -1], [-371.1, -365.9, -75.5, -51, -1]];
      H.forEach(function (h, i) {
        var f = h[4], W = h[1] - h[0], xc = (h[0] + h[1]) / 2, y = h[0] < -494 && h[4] < 0 ? 20 : h[0] < -436.5 && h[0] > -448 && h[4] < 0 ? 23.5 : 14 + (i * 7 % 5) * 0.45, st = ROWS[(i * 5 + (i >> 2)) % 4], a = -W / 2, b = W / 2, P = [h[0], h[2], h[0], h[3], h[1], h[3], h[1], h[2]], name = N[c++ * 5 % N.length], sx = function (u, d) { return [xc + f * u, h[2] + f * d]; };
        k.flood = ['#ffc888', 0.5, 0, 0, 9, 1]; solid(k, P, y); k.prism(P, 3.9, y, st, { top: 'tsRoof' }); k.prism(P, 0, 3.9, AWN[i % 6]); k.at(xc, h[2], f > 0 ? 0 : Math.PI);
        // a wide window, the door beside it, steps, and the awning over both
        k.wall(b - 0.4, 0.06, a + 2, 0.06, 0.7, 3, 'thWin'); k.wall(a + 1.6, 0.06, a + 0.5, 0.06, 0.15, 2.7, 'thDoor', { e: 0 }); k.box(0, 0.1, W, 0.4, y - 0.7, y - 0.1, 'thLimeP', { plain: true, under: true }); k.box(0, 0.25, W, 0.8, y - 0.1, y + 0.15, 'thLimeP', { plain: true, under: true }); k.box(0, 0.08, W, 0.24, 3.8, 4.1, 'thLimeP', { plain: true, under: true });
        var w = AWN[(i * 5 + 1) % 6]; k.quad([a + 0.2, 2.75, 1.5], [b - 0.2, 2.75, 1.5], [b - 0.2, 3.75, 0.1], [a + 0.2, 3.75, 0.1], w, { plain: true }); k.quad([a + 0.2, 2.4, 1.5], [b - 0.2, 2.4, 1.5], [b - 0.2, 2.75, 1.5], [a + 0.2, 2.75, 1.5], w, { plain: true }); k.quad([a + 0.2, 2.74, 0.1], [b - 0.2, 2.74, 0.1], [b - 0.2, 2.74, 1.5], [a + 0.2, 2.74, 1.5], 'tsWarm', { plain: true, n: [0, -1, 0] }); [a + 0.2, b - 0.2].forEach(function (u) { k.poly([[u, 2.4, 1.5], [u, 2.75, 1.5], [u, 3.75, 0.1], [u, 2.74, 0.1]], w); k.poly([[u, 2.74, 0.1], [u, 3.75, 0.1], [u, 2.75, 1.5], [u, 2.4, 1.5]], w); }); k.at(); k.flood = null;
        var l = sx(a + 0.5, 0.1), r = sx(b - 0.5, 0.1); scr([l[0], l[1], r[0], r[1]], 4.2, 4.2 + (W - 1) / 8 * 1.05, { kind: 'sign', s: name, off: 0.18, rim: 0.12, k: 1.1 });
      });
      // the car park's hut, its board and its rail
      k.box(-424, -99.6, 2.4, 2.2, 0.1, 2.7, 'thTan', { top: 'tsRoof' }); k.wall(-423, -98.44, -425, -98.44, 1.1, 2.4, 'thWin'); k.solid(-424, -99.6, 1.2, 1.1, 0, 2.7); k.box(-425.6, -96.8, 0.18, 0.18, 0, 7.6, 'tsSteel', { plain: true }); scr([-425.5, -97.0, -425.5, -98.1], 2.9, 7.4, { kind: 'sign', s: 't:PARKING', off: 0.12, rim: 0.1, k: 1.2 }); scr([-425.7, -98.1, -425.7, -97.0], 2.9, 7.4, { kind: 'sign', s: 't:PARKING', off: 0.12, rim: 0.1, k: 1.2 });
      k.tube([[-419, 0.75, -96.9], [-404, 0.75, -96.9]], 0.05, 5, 'tsSteel'); k.tube([[-398, 0.75, -96.9], [-390.4, 0.75, -96.9]], 0.05, 5, 'tsSteel'); [-419, -414, -409, -404, -398, -394, -390.4].forEach(function (x) { k.box(x, -96.9, 0.12, 0.12, 0, 0.8, 'tsSteel', { plain: true }); }); k.solid(-411.5, -96.9, 7.5, 0.1, 0, 0.8); k.solid(-394.2, -96.9, 3.8, 0.1, 0, 0.8);
    }
  });

  // ------------------------------------------------------------------ Broadway above 48th Street
  S('brW', { kind: 1, bay: 5.0, fh: 3.7, w: 3.5, h: 2.1, sill: 0.8, n: 2, mw: 0.32, dep: 0.25, px: 1, py: 2, fr: 0.06, span: 1, tex: 'brickbuff', wall: '#bdb6ab', sp: '#8d877e', mu: '#8d877e', bl: 0.45, e: 0.8 }); S('brP', { kind: 1, bay: 5.0, fh: 4.2, w: 4.1, h: 3.1, sill: 0.8, n: 3, mw: 0.14, dep: 0.3, px: 1, py: 3, fr: 0.07, tex: 'stone', wall: '#a48c84', mu: '#7d8a86', gl: '#cfd8d6', bl: 0.05, e: 0.4, lit: 3 }); S('brQ', { kind: 0, tex: 'stone', wall: '#a48c84', jw: 2, jh: 1 }); S('crG', { kind: 1, bay: 1.7, fh: 3, w: 1.4, h: 1.7, sill: 0.7, n: 1, dep: 0.06, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#8d6a66', mu: '#a98682', gl: '#c7a7a8', f0: 0.3, bl: 0.4, e: 0.6, rough: 0.3 });
  // (black glass in a fine net of pale lines; its steps wind round it, four metres up at each corner, to a pin at the top: every level as in the City's model)
  S('up750', { kind: 1, bay: 1.52, fh: 3.95, w: 1.42, h: 2.35, sill: 0.95, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.03, span: 1, tex: 'stucco', wall: '#6a6c6b', sp: '#3a3b39', mu: '#85888a', gl: '#8c8a84', f0: 0.24, bl: 0.12, e: 0, rough: 0.25, metal: 0.5, grit: 0.2, lit: 1.2 });
  S('up750M', { kind: 0, tex: 'stucco', wall: '#c3c1b9', metal: 0.7, rough: 0.3, jw: 1.52, jh: 0, grit: 0.2 }); S('up750G', { kind: 0, tex: 'stucco', wall: '#25211f', rough: 0.2, jw: 1.5, jh: 1.5 }); S('up750R', { kind: 1, bay: 1.6, fh: 1.85, w: 1.57, h: 1.82, sill: 0.015, n: 1, dep: 0.02, px: 1, py: 1, fr: 0.01, tex: 'stucco', wall: '#3c4a50', mu: '#3c4a50', gl: '#b9cdd6', f0: 0.7, rough: 0.08, bl: 0, e: 0, lit: 0.3 }); S('up750Y', { kind: 0, tex: 'stucco', wall: '#eee3a4', glow: 0.9, grit: 0, jw: 0, jh: 0 });
  S('crT', { kind: 1, bay: 1.45, fh: 1.45, w: 1.36, h: 1.36, sill: 0.05, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#3f3942', mu: '#54505a', gl: '#a99db4', f0: 0.36, bl: 0, e: 0, rough: 0.2, lit: 0.7 }); S('crB', { kind: 1, bay: 2.1, fh: 2.6, w: 1.65, h: 2.05, sill: 0.3, n: 1, dep: 0.3, px: 1, py: 1, fr: 0.04, tex: 'stone', wall: '#7c6258', mu: '#3a3435', gl: '#8d8894', bl: 0.1, e: 0 }); S('crS', { kind: 0, tex: 'stone', wall: '#94756a', jw: 1.6, jh: 1.45, rough: 0.7 }); S('crRed', { kind: 0, tex: 'stucco', wall: '#8e2530', jw: 0, jh: 0 });
  L.add('uppershow', { x: -75, z: -320, near: 300, high: 150, cut: [[-104, -286, 4], [-113, -355, 4], [-38.8, -358.5, 4], [-35.8, -273.7, 4]],
    shell: function (k) {
      // the hotel at 48th: rose glass, a round arch of light five floors high over its door
      var A = [-139.5, -314.5, -139.5, -254.5, -88.4, -254.5, -84.1, -256.5, -82.3, -260, -83.6, -272.8, -92, -274.8, -91.9, -287.3, -86.2, -288.8, -89.3, -314.5], B = [-139.5, -306, -139.5, -254.5, -88.4, -254.5, -84.1, -256.5, -82.3, -260, -83.6, -272.8, -92, -274.8, -91.9, -287.3, -86.2, -288.8, -88, -303, -92.7, -309.3, -130, -309.3], C0 = [-139.5, -304.1, -139.5, -259.4, -100.4, -259.4, -94.5, -264.5, -92, -269.8, -92, -292.8, -94.4, -304.1, -100.2, -309.3, -129.9, -309.3], D0 = [-139.5, -304.1, -139.5, -259.4, -105.2, -259.4, -101.3, -262, -98.5, -269.9, -98.5, -296.5, -103.5, -302.1, -108.4, -309.3, -130, -309.3], E0 = [-139.5, -304.1, -139.5, -291.2, -116.6, -291.1, -116.5, -261.4, -104.7, -259.4, -101.2, -263, -98.5, -269.9, -98.5, -296.5, -103.5, -302.1, -108.4, -309.3, -130, -309.3];
      solid(k, [-139, -314, -91, -254.5], 55); solid(k, [-92, -273, -83.5, -255], 17); solid(k, [-92, -314, -88, -289], 17); solid(k, [-139, -309, -98.5, -260], 142);
      shops(k, A, 6.4, ['lobby', 'jersey', 'kerb', 'lobby', 'burger', 'sublet'], { b: 9 }); k.prism(A, 6.4, 10.4, 'crB', { top: 'tsRoof' }); k.prism(B, 10.4, 17.7, 'crB', { top: 'tsRoof' }); k.prism(C0, 17.7, 35.7, 'crB', { top: 'tsRoof' }); k.prism(D0, 35.7, 55.2, 'crT', { top: 'tsRoof' }); k.prism(E0, 55.2, 142.4, 'crT', { top: 'tsRoof' }); k.prism([-112.6, -299.5, -112.6, -289, -110.5, -286, -112, -272, -112, -262, -102.4, -262, -102.4, -299.5], 142.4, 150.5, 'tsLouvre', { top: 'tsRoof' });
      var R = []; for (var i = 0; i <= 16; i++) { var a = Math.PI * i / 16; R.push([-91, 10 + Math.sin(a) * 15, -281 + Math.cos(a) * 9.6]); } k.tube(R, 0.8, 7, 'crS'); [3, 5.5, 8, 10.5, 13].forEach(function (i) { var a = Math.PI * i / 16; k.tube([[-91.4, 10, -281], [-91.4, 10 + Math.sin(a) * 14.6, -281 + Math.cos(a) * 9.2]], 0.12, 4, 'crS'); });
      // two round shafts of brown stone up the corners, a slot of glass in each, and the hotel's red board over the arch
      [[-103.6, -262.8, 35], [-104.6, -303.4, -38]].forEach(function (c) { var a = (c[2] > 0 ? 140 : 42) * Math.PI / 180, dx = Math.sin(a), dz = -Math.cos(a); k.lathe(c[0], c[1], [[4.4, 34], [4.4, 146], [3.6, 147.6], [0, 148]], 24, 'crS'); k.box(c[0] + dx * 3.9, c[1] + dz * 3.9, 2.0, 1.5, 37, 143, 'crT', { yaw: Math.PI - a }); });
      k.box(-86.6, -281, 0.8, 26, 26.4, 31, 'crRed', { plain: true, under: true, top: 'crRed' }); [-292, -281, -270].forEach(function (z) { k.box(-89, z, 5, 0.3, 28.4, 28.8, 'tsDark', { plain: true, under: true }); }); k.at(-86.18, -281, Math.PI / 2); k.letters('ROSE GARDEN HOTEL', 0, 27.7, 0.04, 1.9, 'tsLamp', { r: 0.8 }); k.at();
      scr([-82, -260.2, -83.3, -272.6], 7.5, 25, { ads: 'food', t: 8 }); scr([-85.8, -289.4, -89, -313.6], 7.5, 25, { ads: 'shows', t: 9 }); k.prism([-83.2, -260.2, -84.4, -272.6, -85.4, -272.6, -84.2, -260.2], 17, 25.5, 'tsDark', { top: 'tsDark' }); k.prism([-87, -289.4, -90.2, -313.6, -91.2, -313.6, -88, -289.4], 10, 25.5, 'tsDark', { top: 'tsDark' }); scr([-90.6, -275.5, -90.6, -286.5], 7, 8.6, { kind: 'sign', s: 'HOTEL' });
      // the songwriters' building: white brick over black stone, a doorway of brass, a bronze head above it
      var C = [-124, -364, -124, -334.5, -90, -334.5, -91.6, -371.5, -116.3, -371.5, -116.3, -364.3]; solid(k, C, 53); shops(k, C, 6, ['band', 'lobby', 'hush', 'coffee', 'tap'], { b: 8 }); k.flood = WARM; k.prism(C, 6, 14.4, 'brP'); k.prism(C, 14.4, 39, 'brW', { top: 'tsRoof' }); k.cornice(C, 5.7, [[0, 0], [0.4, 0.1], [0.4, 0.6], [0, 0.7]], 'tsDark'); k.cornice(C, 13.8, [[0, 0], [0.3, 0.2], [0.35, 1], [0, 1.2]], 'brQ'); k.cornice(C, 38.4, [[0, 0], [0.25, 0.2], [0.3, 0.7], [0, 0.9]], 'brQ'); k.prism([-124, -364, -124, -344, -90.4, -343.7, -91.2, -362, -116.2, -362, -116.3, -364.3], 39, 44.2, 'brW', { top: 'tsRoof' }); k.prism([-124, -364, -124, -347.7, -112.3, -347.7, -112.3, -362], 44.2, 50, 'brW', { top: 'tsRoof' });
      k.box(-89.4, -353, 0.9, 6.4, 0, 8.6, 'tsDark', { plain: true }); k.wall(-88.9, -351, -88.9, -355, 0.15, 4.2, 'thDoor', { e: 0 }); k.wall(-88.9, -355, -88.9, -351, 0.15, 4.2, 'thDoor', { e: 0 }); k.box(-89, -353, 1.4, 5, 4.2, 4.7, 'tsGold', { plain: true, under: true }); k.box(-89, -350.7, 1.2, 0.4, 0, 4.2, 'tsGold', { plain: true }); k.box(-89, -355.3, 1.2, 0.4, 0, 4.2, 'tsGold', { plain: true }); k.box(-88.8, -353, 1, 1.6, 4.7, 5.4, 'tsGold', { plain: true }); k.lathe(-89, -353, [[0.62, 5.4], [0.5, 5.8], [0.2, 6], [0.32, 6.3], [0.36, 6.65], [0.25, 6.95], [0, 7.05]], 10, 'tsGold'); k.box(-89.8, -353, 0.6, 1.8, 39, 41.4, 'thLimeP');
      k.flood = null; k.prism([-97, -334.5].concat(arc(-93.2, -337.2, 3.6, 180, 90, 6), [-90, -341, -92, -341, -97, -337]), 8.4, 21, 'tsDark', { top: 'tsDark' }); k.cap([-97, -334.5].concat(arc(-93.2, -337.2, 3.6, 180, 90, 6), [-90, -341, -92, -341, -97, -337]), 8.4, 'tsDark', { down: true }); scr([-96.8, -333.6].concat(arc(-93.2, -337.2, 3.7, 180, 90, 6), [-89.6, -340.8]), 8.8, 20.6, { ads: 'film', t: 9, round: true, off: 0.1, rim: 0.1 }); scr([-89.9, -342, -90.2, -348.6], 13, 18, { ads: 'food', t: 7, off: 0.25 }); scr([-89.9, -342, -90.2, -350], 8.2, 12.2, { ads: 'shop', t: 8, off: 0.25 }); scr([-106, -334.4, -98, -334.4], 9, 13.6, { ads: 'town', t: 8, off: 0.25 });
      // the dark tower that winds up in steps to a spike
      var D = [[0, 24.3, [-61.2, -379.6, -59.6, -333.7, -17.5, -333.9, -17.8, -382.3, -45.7, -382.2, -45.7, -379.7]],[24.3, 28, [-60.3, -352.9, -59.6, -333.7, -17.5, -333.9, -17.8, -382.3, -45.7, -382.2, -45.8, -378.5, -57.7, -378.4, -57.2, -353]],[28, 30.5, [-57.7, -378.4, -56.9, -336.8, -46.3, -336.8, -46.2, -333.7, -17.5, -333.9, -17.8, -382.3, -45.7, -382.2, -45.8, -378.5]],[30.5, 34.4, [-57.7, -378.4, -56.9, -336.8, -32.5, -336.9, -32.4, -333.8, -17.5, -333.9, -17.8, -382.3, -45.7, -382.2, -45.8, -378.5]],[34.4, 43.7, [-57.7, -378.4, -56.9, -336.8, -20.1, -337, -20.3, -364.9, -17.7, -365.1, -17.8, -382.3, -45.7, -382.2, -45.8, -378.5]],[43.7, 59.3, [-57.7, -378.4, -56.9, -336.8, -20.1, -337, -20.4, -378.6]],[59.3, 61.9, [-57.7, -378.4, -55.7, -340, -46.3, -340.1, -46.2, -336.8, -20.1, -337, -20.4, -378.6]],[61.9, 67, [-57.7, -378.4, -55.7, -340, -32.5, -340.2, -32.4, -336.9, -20.1, -337, -20.4, -378.6]],[67, 71.1, [-57.7, -378.4, -55.7, -340, -21.3, -340.2, -20.4, -378.6]],[71.1, 75.1, [-57.7, -378.4, -55.7, -340, -21.3, -340.2, -20.4, -378.6, -31.1, -378.6, -31.2, -377.4]],[75.1, 86.9, [-57.5, -366.2, -55.7, -340, -21.3, -340.2, -21.5, -377.5, -56, -377.2, -56, -366.4]],[86.9, 90.5, [-56, -377.2, -55.7, -340, -21.3, -340.2, -21.5, -377.5]],[90.5, 94.8, [-56, -377.2, -55.1, -343.1, -46.3, -343.2, -46.2, -340.1, -21.3, -340.2, -21.5, -377.5]],[94.8, 98.1, [-56, -377.2, -55.1, -343.1, -32.5, -343.3, -32.4, -340.2, -21.3, -340.2, -21.5, -377.5]],[98.1, 103.3, [-56, -377.2, -55.1, -343.1, -22.7, -343.3, -22.7, -351.5, -21.4, -351.6, -21.5, -377.5]],[103.3, 107.1, [-56, -377.2, -55.1, -343.1, -22.7, -343.3, -21.5, -377.5]],[107.1, 113.7, [-56, -377.2, -55.1, -343.1, -22.7, -343.3, -22.9, -376.6]],[113.7, 121.9, [-55.3, -376.4, -55.1, -343.1, -22.7, -343.3, -22.9, -376.6]],[121.9, 126, [-55.3, -376.4, -55.2, -353.4, -54.2, -353.3, -54, -346.2, -46.3, -346.3, -46.2, -343.2, -22.7, -343.3, -22.9, -376.6]],[126, 131.6, [-55.3, -376.4, -55.2, -353.4, -54.2, -353.3, -54, -346.2, -32.6, -346.3, -32.4, -343.3, -22.7, -343.3, -22.9, -376.6]],[131.6, 134.5, [-55.3, -376.4, -55.2, -353.4, -54.2, -353.3, -54, -346.2, -25.1, -346.3, -25.1, -351.5, -22.7, -351.6, -22.9, -376.6]],[134.5, 139.4, [-55.3, -376.4, -55.2, -353.4, -54.2, -353.3, -54, -346.2, -25.1, -346.3, -25.1, -351.5, -23.7, -351.6, -22.9, -376.6]],[139.4, 142.5, [-55.3, -376.4, -55.2, -353.4, -54.2, -353.3, -54, -346.2, -25.1, -346.3, -25.1, -351.5, -23.7, -351.6, -23.9, -375.3, -45.6, -375.1, -45.7, -376.5]],[142.5, 146.2, [-55.3, -376.4, -55.2, -353.4, -54.2, -353.3, -54, -346.2, -44.8, -346.3, -44.9, -350.8, -29.1, -350.9, -25.1, -346.3, -25.1, -351.5, -28.3, -351.6, -28.4, -364.9, -23.8, -365, -23.9, -375.3, -45.6, -375.1, -45.7, -376.5]],[146.2, 151.6, [-55.3, -376.4, -55.3, -367.1, -53, -367, -54, -346.2, -44.8, -346.3, -44.9, -350.8, -28.3, -351.5, -27.1, -371.9, -31.7, -371.8, -31.8, -373.1, -45.7, -373.1, -45.7, -376.5]],[151.6, 154.2, [-54.2, -353.4, -54, -346.2, -44.8, -346.3, -45.8, -352.8]],[154.2, 171.9, [-53, -352.5, -52.8, -347.4, -45.6, -347.6, -45.8, -352.8]]];
      solid(k, [-58, -378, -20, -337], 140); shops(k, D[0][2], 6.6, ['bank', 'tap', 'lobby', 'news', 'slurp', 'hush'], { b: 10 }); D.forEach(function (d, i) { k.prism(d[2], i ? d[0] : 6.6, d[1], d[0] > 151 ? 'nySteel' : 'up750', { top: 'tsRoof', v0: 6.6 }); });
      // bright metal slopes on every step of the spiral (from, to, how far in, height), as in the photographs
      [[-60.3, -353.4, -61.0, -373.0, 3.1, -0.1, 24.3], [-61.0, -373.5, -61.1, -378.1, 3.4, -0.1, 24.3], [-57.7, -379.6, -46.2, -379.7, 0.0, 1.2, 24.3], [-46.6, -333.8, -56.6, -333.7, -0.0, -3.0, 28], [-59.7, -336.7, -60.3, -352.9, 2.8, -0.1, 28], [-32.6, -333.8, -46.2, -333.7, -0.0, -3.1, 30.5], [-17.7, -364.7, -17.5, -337.4, -2.6, 0.0, 34.4], [-20.6, -333.9, -32.4, -333.8, -0.0, -3.1, 34.4], [-45.7, -382.2, -20.8, -382.3, 0.0, 3.7, 43.7], [-17.8, -378.3, -17.7, -365.1, -2.6, 0.0, 43.7], [-46.3, -336.9, -55.4, -336.8, -0.0, -3.2, 59.3], [-57.0, -340.3, -57.1, -349.3, 1.3, -0.0, 59.3], [-57.2, -349.8, -57.3, -358.9, 0.9, -0.0, 59.3], [-32.6, -336.9, -46.2, -336.8, -0.0, -3.3, 61.9], [-20.2, -348.0, -20.1, -340.5, -0.9, 0.0, 67], [-21.6, -337.0, -32.4, -336.9, -0.0, -3.2, 67], [-36.0, -378.5, -31.5, -378.5, 0.0, 0.9, 71.1], [-31.1, -378.6, -21.9, -378.6, -0.0, 1.2, 75.1], [-20.4, -377.1, -20.7, -367.0, -1.1, -0.0, 75.1], [-20.7, -366.5, -20.9, -356.4, -0.8, -0.0, 75.1], [-57.1, -366.8, -57.4, -372.3, 1.1, -0.1, 75.1], [-57.4, -372.8, -57.6, -376.9, 1.4, -0.1, 75.1], [-55.7, -378.3, -49.7, -378.1, -0.0, 1.1, 75.1], [-49.2, -378.1, -43.2, -377.9, -0.0, 0.8, 75.1], [-56.8, -355.6, -57.1, -360.2, 0.9, -0.1, 86.9], [-57.1, -360.7, -57.4, -365.2, 1.3, -0.1, 86.9], [-46.6, -340.1, -54.7, -340.0, -0.0, -3.1, 90.5], [-32.5, -340.2, -46.2, -340.1, -0.0, -2.9, 94.8], [-21.4, -351.3, -21.3, -343.7, -1.3, 0.0, 98.1], [-22.8, -340.2, -32.4, -340.2, -0.0, -3.1, 98.1], [-21.5, -376.5, -21.8, -369.5, -1.4, -0.0, 107.1], [-21.8, -368.9, -22.0, -361.9, -1.1, -0.0, 107.1], [-22.1, -361.4, -22.3, -354.4, -0.7, -0.0, 107.1], [-55.0, -377.2, -43.0, -377.0, -0.0, 0.8, 113.7], [-46.5, -343.2, -53.6, -343.1, -0.0, -3.1, 121.9], [-55.1, -346.6, -55.2, -353.2, 1.1, -0.0, 121.9], [-32.7, -343.3, -46.2, -343.2, -0.0, -3.0, 126], [-22.7, -351.4, -22.7, -346.3, -2.4, 0.0, 131.6], [-25.3, -343.3, -32.4, -343.3, -0.0, -3.0, 131.6], [-22.9, -375.1, -23.2, -368.1, -1.0, -0.0, 139.4], [-45.2, -376.5, -23.9, -376.6, 0.0, 1.4, 139.4]].forEach(function (q) { var a = [q[0], q[6], q[1]], b = [q[2], q[6], q[3]], c = [q[2] + q[4], q[6] + 3.6, q[3] + q[5]], d = [q[0] + q[4], q[6] + 3.6, q[1] + q[5]]; k.quad(b, a, d, c, 'up750M', { plain: true }); k.poly([a, [d[0], q[6], d[2]], d], 'up750M'); k.poly([b, c, [c[0], q[6], c[2]]], 'up750M'); });
      // on Seventh Avenue: black granite, three boards over the shops, the middle one a mirror with the house's number over a wide door
      [[-335.5, -349.5, ['tide', 'air']], [-366.5, -381, ['band', 'gold']]].forEach(function (q) { scr([-17.3, q[0], -17.3, q[1]], 7.4, 14.6, { ads: q[2], t: 11, off: 0.35 }); }); k.box(-17.5, -358, 1.1, 14.6, 6.6, 15.4, 'up750G', { plain: true, under: true }); k.box(-16.98, -358, 0.1, 12.8, 7.2, 14.6, 'up750R', { plain: true }); k.at(-16.9, -358, PI / 2); k.letters('750', 0, 9.8, 0.05, 3.4, 'up750Y', { r: 0.55 }); k.at();
      k.box(-17.4, -364.2, 1.3, 1.6, 0, 6.8, 'up750G', { plain: true }); k.box(-17.4, -351.8, 1.3, 1.6, 0, 6.8, 'up750G', { plain: true }); k.wall(-17.05, -363.4, -17.05, -352.6, 0.15, 4.4, 'thDoor', { e: 0 }); k.box(-17.3, -358, 0.9, 10.8, 4.4, 6.7, 'tsDark', { plain: true, under: true }); scr([-57, -334, -20, -334.2], 8, 23, { ads: 'big', t: 8 });
      // the candy store: three floors of sweets under a stepped apartment tower
      var E = [-54.3, -288, -49.5, -256.5, -17.7, -256.5, -17.7, -288]; solid(k, E, 90); shops(k, E, 7, ['jelly'], { b: 9 }); k.prism(E, 7, 14.3, 'tsGlass', { top: 'tsRoof' }); k.prism([-48.6, -277.1, -46.5, -266, -40.2, -260, -27.8, -260, -20.6, -266, -21.6, -288, -46.5, -288], 14.3, 65, 'tsGlass', { top: 'tsRoof' }); k.prism([-48.3, -268.8, -32.8, -266, -21.7, -268.9, -21.6, -288, -46.5, -288], 65, 88.6, 'tsGlass', { top: 'tsRoof' }); k.prism([-45, -287, -45, -276, -24, -276, -24, -287], 88.6, 97, 'tsLouvre', { top: 'tsRoof' });
      scr([-54.6, -287.5, -49.8, -256.4, -17.5, -256.2, -17.5, -287], 8, 21, { ads: ['jelly', 'fizz', 'donut'], t: 12, face: [0.42, 0.34] });
    }
  });
  // the Winter Garden: two floors of posters as large as houses along Broadway, the marquee under them
  S('wgWin', { kind: 1, bay: 7, fh: 4, w: 5, h: 2.4, sill: 0.9, n: 3, mw: 0.12, dep: 0.25, px: 1, py: 2, fr: 0.07, tex: 'brick', wall: '#6a3c33', mu: '#2f2a28', bl: 0.1, e: 0.8, lit: 3 });
  L.add('winterGardenTheatre', { x: -62, z: -438, near: 240, high: 22, cut: [[-35.8, -428, 4]],
    shell: function (k) {
      var A = [-66.8, -461.6, -63, -413.5, -17, -413.5, -17.5, -457]; solid(k, [-64, -461, -17.5, -413.5], 20); k.flood = WARM; k.prism(A, 0, 12, 'thBack', { top: 'tsRoof' }); k.prism([-51.5, -438, -48, -414, -18, -414, -18.4, -438], 12, 21.3, 'thBack', { top: 'tsRoof' }); k.prism([-48, -437, -46.5, -416, -41, -416, -42.5, -437], 21.3, 26.9, 'thBack', { top: 'tsRoof' }); k.flood = null; shops(k, [-67, -461.6, -64.3, -427.4], 4.4, ['lobby', 'lobby', 'lobby', 'tap'], { open: true, b: 8.6 }); shops(k, [-64.3, -427.4, -63.2, -413.5], 4.4, ['sale', 'jersey'], { open: true, b: 7 }); shops(k, [-17, -413.6, -17.4, -457], 5.6, ['burger', 'donut', 'sublet', 'goat', 'tap'], { open: true });
      // one board as wide as the house over a black sign with its name; south of it the brick front with yellow awnings, a hoarding on the roof
      k.prism([-66.9, -460.9, -64.5, -428.5, -63.4, -428.5, -65.8, -460.9], 8.4, 20.4, 'tsDark', { top: 'tsDark' }); scr([-67.1, -460.7, -64.7, -428.7], 8.7, 20.1, { ads: ['chowder', 'automat'], t: 14 }); for (var w = 0; w < 9; w++) { var wx = -67.6 + w * 0.27, wz = -459 + w * 3.6; k.box(wx - 0.6, wz, 1.4, 0.08, 20.6, 20.7, 'tsDark', { plain: true, under: true }); k.box(wx - 1.3, wz, 0.4, 0.7, 20.45, 20.7, 'tsSteel', { plain: true, under: true }); }
      k.prism([-70.2, -460, -68.6, -438, -65, -438, -66.6, -460], 4.6, 8.2, 'tsDark', { top: 'tsDark' }); var l = [-66.6, -460, -70.2, -460, -68.6, -438, -65, -438]; scr(l, 4.6, 4.9, { kind: 'bulbs', c: '#5a3208', b: 0.26, off: 0.06, rim: 0 }); scr([-70.1, -458.6, -68.7, -439.4], 5, 8, { kind: 'sign', s: 'AUTUMN GARDEN', off: 0.08, rim: 0, k: 1.4 }); scr([-67, -460, -70, -460], 5, 8, { kind: 'poster', ads: ['chowder'], off: 0.08, rim: 0 }); scr([-68.4, -438, -65.4, -438], 5, 8, { kind: 'poster', ads: ['chowder'], off: 0.08, rim: 0 }); scr([-68.4, -437.9, -65.4, -437.9], 8.3, 9.1, { kind: 'sign', s: 'AUTUMN GARDEN', off: 0.05, rim: 0, k: 1.3 });
      if (RP.Screens && !hush) RP.Screens.piece([-70.1, 4.57, -459.9], [-68.5, 4.57, -438.1], [-64.6, 4.57, -438.1], [-66.4, 4.57, -459.9], { kind: 'bulbs', c: '#c08a40', b: 0.55, off: 0, rim: 0, k: 1.1 });
      k.quad([-64.75, 5, -427.8], [-63.5, 5, -413.5], [-63.5, 13, -413.5], [-64.75, 13, -427.8], 'wgWin'); [6.6, 10.6].forEach(function (y) { [-424.2, -417.2].forEach(function (z) { var x = -64.1 + (z + 420) * 0.08; k.quad([x - 0.1, y + 2.1, z - 2.7], [x - 0.1, y + 2.1, z + 2.7], [x - 1.3, y + 1.2, z + 2.7], [x - 1.3, y + 1.2, z - 2.7], 'tsFlY', { plain: true }); k.quad([x - 1.3, y + 1.2, z - 2.7], [x - 1.3, y + 1.2, z + 2.7], [x - 1.3, y + 0.95, z + 2.7], [x - 1.3, y + 0.95, z - 2.7], 'tsFlY', { plain: true }); }); });
      k.prism([-63.6, -426.4, -62.9, -415, -62, -415, -62.7, -426.4], 13.6, 22.4, 'tsDark', { top: 'tsDark' }); scr([-63.7, -426.2, -63, -415.2], 14, 22.2, { ads: 'calm', t: 12 }); k.box(-64.2, -414.2, 1.7, 0.42, 5, 13, 'tsDark'); [[-65.1, -413.98, -63.5, -413.98], [-63.5, -414.42, -65.1, -414.42]].forEach(function (e) { scr(e, 5.2, 12.8, { kind: 'sign', s: 't:DINER', off: 0.05, rim: 0, k: 1.3 }); });
      // its back on Seventh: the plain brick wall of the stage house, with piers, posters in frames and iron stairs from the fly floor (how it is shared out is a guess)
      [-456.4, -447.2, -438.2, -426.2, -414.2].forEach(function (z, i) { k.box(-17, z, 0.7, 1.1, 5.7, i < 2 ? 12.5 : 21.8, 'thBack', { plain: true }); }); k.box(-17, -426.1, 0.6, 24, 20.4, 21, 'thLimeP', { plain: true, under: true }); k.box(-17.1, -447.4, 0.6, 18.4, 11.3, 11.9, 'thLimeP', { plain: true, under: true });
      scr([-16.75, -427.4, -16.75, -437], 7.6, 19.4, { kind: 'poster', ads: ['chowder'], k: 1 }); scr([-16.75, -415.4, -16.75, -425], 12.2, 19.4, { kind: 'poster', ads: ['automat'], k: 1 }); scr([-16.85, -448.2, -16.85, -455.4], 6.6, 10.9, { kind: 'poster', ads: ['baritone'], k: 1 }); scr([-16.85, -439.2, -16.85, -446.2], 6.6, 10.9, { kind: 'poster', ads: ['moose'], k: 1 });
      k.box(-16.4, -420.2, 1.3, 8.4, 8.2, 8.35, 'tsDark', { under: true }); k.box(-15.8, -420.2, 0.06, 8.4, 9.2, 9.28, 'tsDark', { under: true }); [-424.3, -421.6, -418.9, -416.1].forEach(function (z) { k.box(-15.8, z, 0.06, 0.06, 8.35, 9.25, 'tsDark'); }); k.box(-16.95, -418, 0.2, 1.2, 8.35, 10.5, 'tsDark');
    }
  });

  // ------------------------------------------------------------------ 44th Street east of the square, and the red brick hotel at 42nd and Broadway
  theatres('theatres44e', 165, 72, [
    { s: 'BELLINO', bl: 'BELLINO', ad: 'baritone', at: [208.3, 50.9], P: [180.7, 62.8, 215.8, 62.8, 215.8, 33.2, 180.7, 33.2], f: 1, x0: 180.8, x1: 215.7, z: 62.8, h: 19.7, w: 'Red', trim: 'White', o: 'pil', n: 5, m: [0.5, 14], top: 'ped', bu: 0.9, c: '#5a0010', b: 19.1, up: [196, 37, 210, 44, 24.9, 195, 44, 211, 47, 23.9, 191, 36, 196, 42, 23, 210, 36, 215.74, 40, 23.4, 185, 49, 191, 52, 23.6] },
    { s: 'DELAWARE', bl: 'DELAWARE', ad: 'duchess', at: [125.7, 21.2], P: [118.4, 33.2, 118.4, 62.8, 132.1, 62.8, 132.1, 33.3], f: 1, x0: 118.5, x1: 132, z: 62.8, h: 18, w: 'Tan', trim: 'White', o: 'arch', n: 3, m: [0.5, 9], bu: 0.9, c: '#8a5a10' }
  ]);
  S('tsKnG', { kind: 0, tex: 'stucco', wall: '#6f9c86', rough: 0.6 });
  L.add('knickerbocker', { x: 100, z: 270, near: 300, high: 66, cut: [[109, 272.4, 3]],
    shell: function (k) {
      var A = [71.6, 253.9, 79.9, 283, 112.4, 283.1, 112.4, 294, 122.1, 294.1, 122.1, 312.8, 127.5, 312.8, 127.5, 253.9], B = [71.6, 253.9, 79.9, 283, 112.3, 283.1, 112.4, 294, 124.8, 294, 124.8, 265.2, 127.5, 265.1, 127.5, 253.9], i;
      solid(k, [78, 254, 127.5, 283], 60); solid(k, [112.4, 283, 124.8, 294], 60); solid(k, [73, 254, 78, 270], 60);
      // the rear of the block behind the hotel's old lot
      k.prism([110.7, 2.5, 111.9, 12.5, 132.8, 12.5, 132.8, 2.5], 0, 23, 'thTan', { top: 'tsRoof' }); k.prism([109.7, 12.5, 109.7, 33.1, 135.4, 33.1, 135, 12.5], 0, 13.7, 'thBack', { top: 'tsRoof' }); k.solid(122.5, 17.8, 12.6, 15.2, 0, 13.7);
      shops(k, A, 5.8, ['stiff', 'lobby', 'kerb', 'coffee', 'tardy', 'lobby', 'huff'], { b: 9 }); k.flood = WARM; k.prism(A, 5.8, 13, 'thLime', { top: 'tsRoof' }); k.cornice(A, 12.2, [[0, 0], [0.4, 0.2], [0.4, 0.8], [0, 1]], 'lime'); k.prism(B, 13, 50.1, 'thRed', { top: 'tsRoof' }); k.cornice(B, 48.6, [[0, 0], [0.5, 0.4], [1.3, 1], [1.3, 1.6], [-0.4, 2]], 'lime');
      // the green mansard with its dormers
      var C = [74.8, 255.6, 82, 281, 93.8, 281, 112, 281, 114.1, 292, 122.8, 292, 122.8, 263, 125.5, 263, 125.5, 255.6]; k.prism(C, 50.1, 51.6, 'thLimeP'); k.cornice(C, 51.6, [[0, 0], [-1.4, 7.6], [-1.4, 7.9]], 'tsKnG'); k.cap([76.6, 257, 83, 279.6, 112.8, 279.6, 115.4, 290.6, 121.4, 290.6, 121.4, 261.6, 124.1, 261.6, 124.1, 257], 59.5, 'tsRoof');
      for (i = 0; i < 11; i++) k.box(79 + i * 4.3, 256, 1.7, 1.7, 51.6, 55.4, 'thLimeP'); for (i = 0; i < 5; i++) k.box(77.2 + i * 1.35, 260.5 + i * 4.6, 1.7, 1.7, 51.6, 55.4, 'thLimeP');
      k.box(105, 270, 26, 9, 57, 65.9, 'thRed', { top: 'tsRoof' }); k.flood = null; scr([84, 253.8, 74, 253.8], 6.4, 7.6, { kind: 'sign', s: 'HOTEL', off: 0.2 });
    }
  });

  // ------------------------------------------------------------------ the big houses above 50th Street
  // the dark tower on Broadway from 50th to 51st with two theatres in its back: the Gershwin upstairs on 51st, the Circle in the cellar on 50th
  S('ppPale', { kind: 0, tex: 'stucco', wall: '#c3c1bb', jw: 0, jh: 0, metal: 0.3, rough: 0.4 }); S('ppGl', { kind: 1, bay: 2, fh: 5, w: 1.94, h: 4.9, sill: 0.05, n: 1, dep: 0.02, px: 1, py: 1, fr: 0.02, tex: 'stucco', wall: '#a9adaf', mu: '#c9cdcf', gl: '#6f8288', f0: 0.12, bl: 0, e: 0, lit: 4 }); S('ppz', { kind: 1, bay: 2.8, fh: 3.9, w: 2.45, h: 2.45, sill: 0.7, n: 1, dep: 0.16, px: 1, py: 1, fr: 0.05, span: 1, tex: 'stucco', wall: '#2f3032', sp: '#26272a', mu: '#3b3c3e', gl: '#b3b4b2', f0: 0.22, bl: 0.35, e: 0.4, metal: 0.4, rough: 0.4, grit: 0.3 });
  S('bwG', { kind: 1, bay: 1.6, fh: 3.8, w: 1.2, h: 2.1, sill: 0.8, n: 1, dep: 0.14, px: 1, py: 1, fr: 0.05, tex: 'stone', wall: '#4d5551', mu: '#39403d', gl: '#c2d0cc', f0: 0.25, bl: 0.35, e: 0.8, jw: 1.6, jh: 1.9, rough: 0.35, grit: 0.3 });
  L.add('paramountPlaza', { x: -178, z: -444, near: 280, high: 203, cut: [[-180.6, -443.8, 5]],
    shell: function (k) {
      var A = [-194.8, -469.3, -194.7, -418, -120.7, -418.2, -120.8, -469.4], B = [-230.8, -473, -230.7, -414.4, -194.9, -414.4, -194.9, -473]; solid(k, [-194.8, -469.3, -120.7, -418], 193); solid(k, [-230.8, -474.3, -194.8, -413.2], 30);
      shops(k, A, 8.2, ['lobby', 'huff', 'lobby', 'bank', 'lobby', 'stiff'], { b: 12 }); k.flood = null; k.prism(A, 8.2, 193.7, 'ppz', { top: 'tsRoof' }); k.prism(A, 193.7, 199.2, 'tsDark', { top: 'tsRoof' }); for (var m = 0; m <= 9; m++) { [-417.85, -469.55].forEach(function (z) { k.box(-194.6 + m * 8.2, z, 0.28, 0.5, 8.2, 193.7, 'ppPale', { plain: true }); }); if (m < 7) [-120.45, -195.1].forEach(function (x) { k.box(x, -418.3 - m * 8.5, 0.5, 0.28, 8.2, 193.7, 'ppPale', { plain: true }); }); }
      // the glass hall on the plaza over the stairs down
      k.flood = LIT; k.prism([-114, -434, -114, -424, -101, -424, -101, -434], 0.3, 5.3, 'ppGl', { plain: false }); k.flood = null; k.box(-107.5, -429, 13.8, 10.8, 5.3, 6, 'tsSteel', { top: 'tsRoof', under: true }); [[-114, -434], [-114, -424], [-101, -424], [-101, -434]].forEach(function (c) { k.box(c[0], c[1], 0.7, 0.7, 0, 5.4, 'tsSteel', { plain: true }); }); k.solid(-107.5, -429, 6.5, 5, 0, 6); k.at(-100.9, -429, Math.PI / 2); k.letters('1633', 0, 3.2, 0.1, 1.1, 'tsSilver', { r: 1 }); k.at(); k.box(-159.4, -443.8, 28.8, 16.8, 194, 202.6, 'tsDark', { top: 'tsRoof' });
      k.prism(B, 0, 30, 'thGreyP', { top: 'tsRoof' }); k.prism([-230.8, -462.2, -230.7, -425.5, -216.9, -425.5, -216.9, -462.2], 30, 37, 'thGreyP', { top: 'tsRoof' });
      theatre(k, { s: 'GRISHAW', bl: 'GRISHAW', bu: 0.93, ad: 'knock', show: 'POSSUMS! THEY PLAY DEAD. YOU CLAP.', f: -1, x0: -230.6, x1: -197.4, z: -474.2, h: 25, w: 'Grey', trim: 'Grey', o: 'flat', n: 7, m: [0.45, 24], md: 4.4, c: '#0a3a22' });
      theatre(k, { s: 'OVAL', ad: 'gold', show: 'HAMLET, BUT SHORTER', f: 1, x0: -230.6, x1: -197.4, z: -413.3, h: 14, w: 'Grey', trim: 'Grey', o: 'flat', n: 7, m: [0.6, 12], c: '#5a1408' });
      scr([-222, -474.8, -206, -474.8].reverse(), 13, 21, { ads: ['knock', 'chowder', 'moose'], t: 9, off: 0.3 });
    }
  });
  // the Broadway: a palace for films once, now under a tower of green granite; its door looks at the street it is named after
  L.add('broadway53', { x: -132, z: -604, near: 260, high: 150, cut: [[-135.8, -634.2, 4], [-134.3, -611, 4], [-129.2, -591.4, 5]],
    shell: function (k) {
      var A = [-161.8, -605.5, -161.8, -572.6, -102.2, -572.7, -105.6, -605.6], C = [-162.4, -634.2, -162.4, -616.9, -108.6, -616.9, -110.3, -634.2];
      solid(k, [-161.8, -616.8, -110.9, -580.5], 138); solid(k, A, 35); solid(k, C, 15.3); shops(k, [-161.8, -605.5, -161.8, -572.6, -102.2, -572.7, -105.6, -605.6, -106.8, -616.8], 6.4, ['lobby', 'coffee', 'lobby', 'stiff', 'tap', 'lobby', 'donut'], { b: 9 });
      k.prism(A, 6.4, 27.2, 'bwG', { top: 'tsRoof' }); k.prism([-161.8, -616.8, -161.8, -605.5, -105.6, -605.5, -106.8, -616.8], 6.4, 27.2, 'bwG', { top: 'tsRoof' });
      // steps up from 52nd Street and from the theatre's side, as the laser scan of 2017 has them [x0, x1, z0, z1, from, to]
      [[-156, -112.5, -612, -573.4, 27.2, 35.4], [-112.5, -105.8, -608, -582, 27.2, 41], [-158, -114.5, -612, -576.2, 35.4, 80], [-161.8, -113, -616.3, -580.2, 35.4, 117.5], [-161.8, -113, -611.8, -580.2, 117.5, 122.4], [-113, -108, -606, -588, 41, 126], [-161.8, -113, -611.8, -584.2, 122.4, 138.4], [-161.8, -111.6, -608, -588.2, 138.4, 149.3]].forEach(function (q) { k.prism([q[0], q[2], q[0], q[3], q[1], q[3], q[1], q[2]], q[4], q[5], 'bwG', { top: 'tsRoof' }); });
      k.prism(C, 0, 15.3, 'thGreyP', { top: 'tsRoof' });
      theatre(k, { s: 'BOULEVARD', bl: 'BOULEVARD', bu: 0.1, ad: 'chowder', yaw: Math.PI / 2, W: 16.4, h: 19, w: 'Grey', trim: 'Lime', o: 'flat', n: 5, m: [0.5, 14], md: 4, c: [-108.4, -625.6] });
      // the long side on 53rd Street: a second marquee and the posters of what has been
      scr([-114, -634.3, -158, -634.3], 7.6, 12.6, { ads: ['chowder', 'baritone', 'automat', 'duchess'], t: 11 }); for (var i = 0; i < 9; i++) scr([-117 - i * 4.8, -634.3, -118.8 - i * 4.8, -634.3], 1, 3.7, { kind: 'poster', ads: [SHOWS[i % SHOWS.length]], off: 0.1, rim: 0.1, k: 0.8 });
    }
  });
  // the Gallo, 254 West 54th: an opera house that lasted three weeks, then a dance hall that lasted three years and is still talked about
  L.add('gallo', { x: -206, z: -690, near: 240, high: 66, cut: [[-214.2, -698, 4], [-202, -668.1, 5]],
    shell: function (k) {
      var A = [-223.2, -711.6, -223.3, -685.4, -208.1, -685.4, -208, -711.6], B = [-219.3, -685.4, -219.3, -652, -185, -651.9, -184.9, -682.5, -208.1, -682.5, -208.1, -685.4]; solid(k, [-223.2, -712.8, -208, -685.4], 65); solid(k, [-219.3, -685.4, -185, -652], 18);
      k.prism(B, 0, 17.8, 'thBack', { top: 'tsRoof' }); k.prism([-196.7, -651.9, -185, -651.9, -185, -678.7, -195.9, -678.7], 17.8, 20.7, 'thBack', { top: 'tsRoof' });
      k.prism(A, 0, 16, 'thBack'); k.flood = WARM; k.prism([-223.2, -712.8, -223.3, -687.2, -208.1, -687.3, -208, -712.8], 15.6, 45, 'thTan', { top: 'tsRoof' }); k.cornice([-223.2, -712.8, -223.3, -689.9, -208.1, -689.9, -208, -712.8], 44.2, [[0, 0], [0.4, 0.3], [0.4, 0.8], [0, 1]], 'lime'); k.prism([-223.2, -709.1, -223.3, -689.9, -208.1, -689.9, -208.1, -709.2], 45, 58.7, 'thTan', { top: 'tsRoof' }); k.prism([-222, -706, -222, -692, -209.4, -692, -209.4, -706], 58.7, 65.4, 'thTan', { top: 'tsRoof' }); k.flood = null;
      theatre(k, { s: 'GALLINA', bl: 'GALLINA', bu: 0.93, ad: 'baritone', f: -1, x0: -223.1, x1: -208.1, z: -712.7, h: 16, w: 'Lime', trim: 'White', o: 'arch', n: 3, m: [0.5, 12], c: '#14141a' });
    }
  });
  // the Hellinger, 51st Street: the most splendid of the film palaces inside, plain outside, a church since 1989
  theatres('theatres51', -160, -496, [{ s: 'HOLLOWAY', bl: 'HOLLOWAY', bu: 0.08, ad: 'automat', show: 'A VERY LONG PLAY · BRING A SANDWICH', at: [-170.4, -511.5], P: [-187, -492.8, -187, -520, -171.1, -520, -166.2, -523.6, -154.7, -523.6, -154.6, -526.7, -148.4, -526.7, -148.3, -517.8, -130.5, -517.7, -130.5, -492.8], f: 1, x0: -180.5, x1: -130.6, z: -492.8, h: 20.9, w: 'Brown', trim: 'Lime', o: 'arch', n: 7, m: [0.42, 16], c: '#2a1030', b: 20.3, up: [-181, -504, -170, -498, 28, -181, -516, -170, -512, 26.8, -179, -511, -173, -506, 30, -173, -512, -170, -504, 28, -177, -520, -171, -517, 36.5, -181, -512, -179, -504, 27] }], function (k) { k.prism([-195.2, -519.8, -195.2, -493, -187, -493, -187, -519.8], 0, 10.4, 'thBack', { top: 'tsRoof' }); k.quad([-195.2, 0, -492.9], [-187, 0, -492.9], [-187, 10.6, -492.9], [-195.2, 10.6, -492.9], 'tsConcP', { plain: true }); solid(k, [-195.2, -519, -187, -493], 10);
    // the low wing beside it: the balcony's own way out, two old posters, a cornice
    [-193.6, -188.6].forEach(function (x, i) { scr([x - 0.8, -492.85, x + 0.8, -492.85], 0.9, 3.3, { kind: 'poster', ads: [i ? 'knock' : 'gold'], off: 0.08, rim: 0.1, k: 0.8 }); }); k.box(-191.1, -492.8, 2.6, 0.2, 0, 3, 'tsConcP', { plain: true }); k.box(-191.1, -492.7, 2.1, 0.2, 0.05, 2.6, 'sdDoor', { plain: true }); k.box(-191.1, -492.58, 0.05, 0.06, 0.05, 2.6, 'tsSteel', { plain: true }); k.box(-191.1, -492.2, 3, 1.3, 3.2, 3.42, 'bronze', { plain: true, under: true });
    k.box(-191.1, -492.7, 8.2, 0.5, 5.4, 5.8, 'lime', { plain: true, under: true }); k.box(-191.1, -492.6, 8.4, 0.9, 10, 10.7, 'lime', { plain: true, under: true }); [-193.6, -191.1, -188.6].forEach(function (x) { k.box(x, -492.8, 1.3, 0.2, 6.4, 9.2, 'tsDark', { plain: true }); }); });
  // St Malachy's on 49th, where the actors go: the mass is late on Saturdays so they can come after the show
  L.add('malachys', { x: -211, z: -345, near: 180, high: 22, cut: [[-211.2, -349, 3], [-227, -349, 2]],
    shell: function (k) {
      var x0 = -223.2, x1 = -199.6, z0 = -333.8, xm = -207.8, h = 20.3, a = xm - 5.2, b = xm + 5.2, i; k.flood = WARM; solid(k, [x0, z0, x1, -364.5], 11.7); solid(k, [-230.6, z0, x0, -364.5], 8.9);
      k.prism([x0, -334.8, x0, -364.5, x1, -364.5, x1, -334.8], 0, 9, 'thGreyP', { top: 'tsRoof' }); k.prism([-230.6, z0, -230.6, -364.5, x0, -364.5, x0, z0], 0, 8.9, 'thTan', { top: 'tsRoof' });
      // the gable with its great window, lower fronts to each side, buttresses between
      k.face(a, z0, b, z0, 0, [0, 0, 10.4, 0, 10.4, 14, 5.2, h, 0, 14], [k.arch(5.2, 0.2, 2.6, 2.6, 9), k.arch(5.2, 6, 4.6, 4.2, 11)], 'thGreyP', { deep: 0.7, fill: 'thWin' });
      k.face(x0, z0, a, z0, 0, [0, 0, a - x0, 0, a - x0, 10.5, 0, 9], [k.arch(2.6, 0.2, 1.7, 2.2, 9), k.arch(7.2, 2, 1.7, 3.4, 9)], 'thGreyP', { deep: 0.6, fill: 'thWin' }); k.face(b, z0, x1, z0, 0, [0, 0, x1 - b, 0, x1 - b, 8.6, 0, 9.4], [k.arch((x1 - b) / 2, 1.6, 1.2, 3, 9)], 'thGreyP', { deep: 0.6, fill: 'thWin' });
      [a, b].forEach(function (x) { k.box(x, z0 + 0.35, 1.1, 1, 0, 15.2, 'thLimeP', { plain: true }); k.lathe(x, z0 + 0.35, [[0.7, 15.2], [0.25, 17], [0, 18.4]], 4, 'thLimeP', { flat: true }); });
      k.quad([a, 14, -334.4], [xm, h, -334.4], [xm, h, -362.4], [a, 14, -362.4], 'tsRoof', { plain: true }); k.quad([xm, h, -334.4], [b, 14, -334.4], [b, 14, -362.4], [xm, h, -362.4], 'tsRoof', { plain: true }); k.wall(a, z0 - 0.7, a, -362.4, 8.6, 14, 'thGreyP', { plain: true }); k.wall(b, -362.4, b, z0 - 0.7, 8.6, 14, 'thGreyP', { plain: true }); k.poly([[a, 8, -362.4], [xm, 8, -362.4], [b, 8, -362.4], [b, 14, -362.4], [xm, h, -362.4], [a, 14, -362.4]].reverse(), 'thGreyP');
      k.box(xm, z0, 0.3, 0.3, h, h + 2.4, 'thLimeP', { plain: true }); k.box(xm, z0, 1.4, 0.3, h + 1.3, h + 1.6, 'thLimeP', { plain: true, under: true }); k.flood = null;
    }
  });

  // ------------------------------------------------------------------ 42nd Street west of the terminal
  // the two brick towers where the actors live, 9th to 10th Avenue, and the white bubble over the tennis courts between them
  S('tsSlate', { kind: 0, tex: 'tar', wall: '#4a4d52' }); S('mpB', { kind: 1, bay: 3.5, fh: 2.75, w: 2.3, h: 1.45, sill: 0.85, n: 2, mw: 0.1, dep: 0.18, px: 1, py: 1, fr: 0.05, tex: 'brick', wall: '#7f675b', mu: '#4a4038', bl: 0.5, e: 0.9, lit: 1.1 }); S('mpP', { kind: 0, tex: 'brick', wall: '#7f675b', grit: 0.7 }); S('mpW', { kind: 0, tex: 'stucco', wall: '#eceef0', rough: 0.6, grit: 0.2 });
  L.add('manhattanPlaza', { x: -690, z: 194, near: 320, high: 138, cut: [[-598.7, 190.5, 4], [-708, 202.9, 5], [-779.2, 187.2, 4]],
    shell: function (k) {
      var A = [-622.9, 194, -622.9, 198, -620.9, 198.1, -620.9, 205, -622.9, 205.1, -622.9, 209.1, -620.9, 209.2, -620.9, 222.3, -600.8, 222.3, -600.8, 212.2, -598.6, 212.1, -598.6, 207.2, -600.9, 207.1, -600.9, 199.5, -603, 199.5, -603, 193.6, -601.6, 192.2, -588.7, 192.2, -588.6, 196.7, -583.8, 196.7, -583.7, 194.5, -566, 194.5, -566.5, 174.3, -580.9, 174.3, -581, 176.4, -589, 176.4, -590, 175.5, -590, 161.8, -612.2, 161.8, -612.2, 166.6, -610.1, 166.7, -610.1, 184.2, -620.9, 184.3, -620.9, 194],
        B = [-809.7, 173.7, -809.7, 195.5, -796.5, 195.5, -795.1, 196.9, -795.1, 204.7, -797.6, 204.8, -797.5, 219, -777, 219, -777, 202.2, -774.8, 202.1, -774.8, 197.3, -778.9, 197.2, -779, 184.2, -777.6, 182.8, -772, 182.7, -771.9, 185, -764.2, 185.1, -764.1, 187, -759.5, 187, -759.3, 185, -748.9, 185, -748.9, 164.9, -762.2, 164.9, -762.3, 162.8, -766.3, 162.8, -766.4, 164.9, -773.1, 164.9, -773.2, 162.7, -777.3, 162.7, -777.4, 164.9, -787.1, 164.9, -787.1, 174.1, -789, 175.9, -804.5, 175.9, -804.6, 173.7];
      // the low part with the shops, the garage and the courts on its roof
      var G = [-745.7, 183.1, -745.7, 222.7, -669.3, 222.7, -671.3, 183]; solid(k, [-745.7, 183.1, -670.3, 222.7], 10.4);
      [[-622.9, 184.2, -600.8, 222.3], [-612.2, 161.8, -566, 196.7], [-809.7, 173.7, -777, 219], [-789, 162.7, -748.9, 187]].forEach(function (b) { solid(k, b, 121); });
      k.prism(G, 5, 10.4, 'mpP', { top: 'tsRoof' }); shops(k, G, 5, ['tap', 'lobby', 'donut', 'coffee', 'lobby', 'huff', 'slurp', 'bank'], { b: 8 });
      k.prism([-767.7, 188.7, -767.7, 222.8, -745.7, 222.8, -745.7, 188.7], 0, 11.9, 'mpP', { top: 'tsRoof' }); k.prism([-600.8, 194.5, -600.8, 218.5, -568.2, 218.5, -566.2, 216.4, -566.2, 194.5], 0, 5.1, 'mpP', { top: 'tsRoof' });
      k.prism(A, 0, 5.1, 'mpP'); k.prism(B, 0, 5.1, 'mpP'); k.prism(A, 5.1, 121.6, 'mpB', { top: 'tsRoof' }); k.prism(B, 5.1, 123.8, 'mpB', { top: 'tsRoof' });
      k.box(-602, 184.4, 16, 12, 121.6, 130.2, 'mpP', { top: 'tsRoof' }); k.box(-600, 181.6, 7, 7, 130.2, 134.8, 'mpP', { top: 'tsRoof' }); k.box(-783, 188, 16, 12, 123.8, 132, 'mpP', { top: 'tsRoof' }); k.box(-783, 188, 7, 7, 132, 137.5, 'mpP', { top: 'tsRoof' });
      // the bubble
      var x0 = -737, x1 = -667.5 - 4, z0 = 185, z1 = 220.5, N = 12, M = 7, P = function (i, j) { var u = i / N * 2 - 1, v = j / M * 2 - 1, h = Math.pow(Math.max(0, (1 - Math.pow(Math.abs(u), 5)) * (1 - Math.pow(Math.abs(v), 2.6))), 0.5); return [x0 + (x1 - x0) * i / N, 10.4 + 8.6 * h, z0 + (z1 - z0) * j / M]; };
      for (var i = 0; i < N; i++) for (var j = 0; j < M; j++) k.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), 'mpW', { plain: true });
    }
  });
  // Holy Cross, the parish of Hell's Kitchen since 1870: red brick, a round window, two short towers
  S('hcB', { kind: 0, tex: 'brick', wall: '#85503f', grit: 0.75 });
  L.add('holyCross', { x: -430, z: 206, near: 220, high: 27, cut: [[-429.6, 206.3, 3]],
    shell: function (k) {
      var z = 222.6, a = -437, b = -421.8, m = (a + b) / 2, h = 21.5; k.flood = WARM; solid(k, [-443.3, 183.7, -414.5, 222.6], 15);
      k.prism([-440.5, 184, -440.5, 221.4, -418, 221.4, -418, 184], 0, 13.6, 'hcB'); k.prism([-443.3, 191.6, -443.3, 207.4, -440.5, 207.4, -440.5, 191.6], 0, 12.4, 'hcB', { top: 'tsRoof' }); k.prism([-418, 191.6, -418, 207.3, -415.2, 207.3, -414.5, 191.6], 0, 12.4, 'hcB', { top: 'tsRoof' });
      k.quad([-440.8, 13.4, 221.6], [m, h - 0.6, 221.6], [m, h - 0.6, 184], [-440.8, 13.4, 184], 'tsSlate', { plain: true }); k.quad([m, h - 0.6, 221.6], [-417.7, 13.4, 221.6], [-417.7, 13.4, 184], [m, h - 0.6, 184], 'tsSlate', { plain: true });
      k.face(a, z, b, z, 0, [0, 0, 15.2, 0, 15.2, 15.6, 7.6, h, 0, 15.6], [k.arch(2.6, 0.3, 1.9, 2.6, 9), k.arch(7.6, 0.3, 2.6, 3.2, 9), k.arch(12.6, 0.3, 1.9, 2.6, 9), k.arch(2.6, 7, 1.5, 3.4, 9), k.arch(12.6, 7, 1.5, 3.4, 9), k.arch(7.6, 9.6, 6, 0.4, 13)], 'hcB', { deep: 0.6, fill: 'thWin' });
      k.box(m, z + 0.1, 15.2, 0.5, 6, 6.4, 'lime', { plain: true, under: true }); k.box(m, z + 0.1, 15.2, 0.4, 14.9, 15.2, 'lime', { plain: true, under: true }); k.box(m, z + 0.7, 13, 1.4, 0, 0.32, 'lime', { plain: true }); k.box(m, z + 0.4, 12.4, 0.8, 0.32, 0.5, 'lime', { plain: true });
      [[2.6, 0.3, 1.9, 2.6], [7.6, 0.3, 2.6, 3.2], [12.6, 0.3, 1.9, 2.6], [7.6, 9.6, 6, 0.4]].forEach(function (d) { var r = d[2] / 2, y = d[1] + d[3], c = a + d[0], n = 9, o = 0.42; for (var i = 0; i < n; i++) { var p = Math.PI * i / n, q = Math.PI * (i + 1) / n, P = function (t, e) { return [c + Math.cos(t) * (r + e), y + Math.sin(t) * (r + e), z + 0.08]; }; k.quad(P(p, 0), P(p, o), P(q, o), P(q, 0), 'lime', { plain: true }); } [-1, 1].forEach(function (s) { k.box(c + s * (r + o / 2), z + 0.02, o, 0.14, d[1], y, 'lime', { plain: true }); }); });
      [[a, 15.6, m, h], [m, h, b, 15.6]].forEach(function (l) { k.quad([l[0], l[1] - 0.1, z + 0.3], [l[2], l[3] - 0.1, z + 0.3], [l[2], l[3] + 0.45, z + 0.3], [l[0], l[1] + 0.45, z + 0.3], 'lime', { plain: true }); k.quad([l[0], l[1] + 0.45, z + 0.3], [l[2], l[3] + 0.45, z + 0.3], [l[2], l[3] + 0.45, z - 0.8], [l[0], l[1] + 0.45, z - 0.8], 'lime', { plain: true }); });
      [-439.7, -419.1].forEach(function (x) { k.box(x, z - 3, 5.4, 5, 0, 19, 'hcB'); [6, 12.4, 18.6].forEach(function (y) { k.box(x, z - 2.6, 5.8, 6, y, y + 0.4, 'lime', { plain: true, under: true }); }); k.face(x - 2.7, z + 0.22, x + 2.7, z + 0.22, 0, [0.4, 0.4, 5, 0.4, 5, 18.4, 0.4, 18.4], [k.arch(2.7, 7.2, 1.5, 3.4, 9), k.arch(2.7, 13.4, 2, 2.6, 9)], 'hcB', { deep: 0.4, fill: 'thWin' }); k.quad([x - 3, 19, z + 0.4], [x + 3, 19, z + 0.4], [x, 25, z - 2.6], [x, 25, z - 2.6], 'copper', { plain: true }); k.quad([x + 3, 19, z - 5.6], [x - 3, 19, z - 5.6], [x, 25, z - 2.6], [x, 25, z - 2.6], 'copper', { plain: true }); k.quad([x + 3, 19, z + 0.4], [x + 3, 19, z - 5.6], [x, 25, z - 2.6], [x, 25, z - 2.6], 'copper', { plain: true }); k.quad([x - 3, 19, z - 5.6], [x - 3, 19, z + 0.4], [x, 25, z - 2.6], [x, 25, z - 2.6], 'copper', { plain: true }); });
      k.box(m, z, 0.25, 0.25, h, h + 2.2, 'lime', { plain: true }); k.box(m, z, 1.2, 0.25, h + 1.2, h + 1.45, 'lime', { plain: true, under: true }); k.flood = null;
    }
  });
  S('tsRow', { kind: 1, bay: 3.1, fh: 2.9, w: 1.9, h: 1.65, sill: 0.8, n: 2, dep: 0.2, px: 1, py: 2, fr: 0.05, bl: 0.5, e: 0.7, tex: 'brick', wall: '#94786a', mu: '#5a5650' }); S('tsRowP', { kind: 0, tex: 'stone', wall: '#b9a892', jw: 1.3, jh: 0.65 });
  // Theatre Row: the small stages on the south side of 42nd, west of Ninth, that turned the worst block of the street around
  theatres('theatreRow', -606, 268, [
    { s: 'FOOTLIGHT ROW', bl: null, ad: 'moose', at: [-591.9, 270.2], P: [-605.2, 254, -604.1, 282.6, -597.2, 282.7, -597.2, 299.4, -567, 298.8, -567.1, 254], f: -1, x0: -604.4, x1: -567.2, z: 253.8, h: 16.8, w: 'Red', trim: 'Lime', o: 'flat', n: 9, m: [0.5, 22], c: '#2a0a0e' },
    { s: "PLAYWRIGHTS' CORNER", ad: 'gold', show: 'SEVEN ANGRY BAKERS', at: [-609.1, 262], P: [-619.2, 253.1, -619.2, 278.7, -604.6, 278.7, -604.6, 253.1], f: -1, x0: -619.1, x1: -604.6, z: 253.1, h: 20.5, w: 'White', trim: 'Grey', o: 'grid', n: 3, m: [0.5, 12], c: '#14224a', b: 17.2, up: [-616, 271, -609, 278, 20, -609, 268, -605, 275, 19.5, -617, 263, -615, 271, 19.6, -615, 257, -611, 261, 19.7] }], function (k) {   // the brick flats of 2001 that stand on top of the stages
    k.prism([-601, 267.5, -601, 275.7, -596, 275.7, -596, 281, -589.5, 281, -589.5, 267.5], 16, 90, 'tsRow', { top: 'tsRoof' }); [[-587.8, 258.2, -573.8, 299], [-595.5, 281.2, -587.8, 299]].forEach(function (b, i) { if (!i) k.prism([b[0], b[1], b[2], b[1], b[2], b[3], b[0], b[3]], 16, 102, 'tsRow', { t: 1, top: 'tsRoof' }); });
    k.prism([-589.5, 262, -587.8, 262, -587.8, 281, -589.5, 281], 16, 102, 'tsRow', { top: 'tsRoof' }); k.prism([-587.4, 258.5, -574, 258.5, -574, 275.2, -587.4, 275.2], 102, 118, 'tsRow', { t: 0.8, top: 'tsRoof' }); k.cornice([-587.8, 258.2, -573.8, 258.2, -573.8, 299, -587.8, 299], 101, [[0, 0], [0.3, 0.2], [0.3, 0.9], [0, 1.1]], 'tsRowP');
  });

  // ------------------------------------------------------------------ Eighth Avenue: the hotel of two brick slabs from 44th to 45th (28 floors, 1,300 rooms, 1928), and the neon of the low houses
  S('h700', { kind: 1, bay: 2.45, fh: 3.05, w: 1.15, h: 1.75, sill: 0.8, n: 1, dep: 0.2, px: 1, py: 2, fr: 0.05, tex: 'brickbuff', wall: '#c0a27c', mu: '#d6d0c2', bl: 0.5, e: 0.9, lit: 1.3 }); S('h700P', { kind: 0, tex: 'brickbuff', wall: '#c0a27c', grit: 0.75 }); S('h700T', { wall: '#cdbda4', bay: 1.9 }, 'h700'); S('h700G', { kind: 1, bay: 2.4, fh: 4.6, w: 2.25, h: 3.9, sill: 0.4, n: 1, dep: 0.15, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#2f3538', mu: '#444b4f', gl: '#b9c9cc', bl: 0, e: 0, lit: 3 });
  L.add('eighth700', { x: -246, z: 33, near: 300, high: 100, cut: [[-246.3, 33.9, 4]],
    shell: function (k) {
      var A = [-261.1, 63.5, -231.1, 63.5, -230.7, 2.6, -261.1, 2.6], N = [-261.1, 2.6, -261.1, 25.4, -248.9, 25.4, -248.9, 15.3, -230.7, 15.3, -230.7, 2.6], C = [-261.1, 25.4, -261.1, 40.5, -230.7, 40.5, -230.7, 25.4], U = [-261.1, 40.5, -261.1, 63.5, -231.1, 63.5, -231, 50.9, -248.4, 50.8, -248.4, 40.5]; solid(k, [-261.1, 2.6, -230.7, 63.5], 81);
      shops(k, A, 5.2, ['donut', 'lobby', 'coffee', 'lobby', 'slurp', 'tap'], { b: 9 }); k.flood = WARM; k.prism(A, 5.2, 10.2, 'h700G'); k.prism(A, 10.2, 14.9, 'h700', { top: 'tsRoof' }); k.cornice(A, 9.8, [[0, 0], [0.25, 0.1], [0.25, 0.7], [0, 0.9]], 'lime'); k.cornice(A, 14.2, [[0, 0], [0.4, 0.3], [0.4, 0.8], [0, 1]], 'lime'); k.flood = null;
      [N, U].forEach(function (P) { k.prism(P, 14.9, 61.5, 'h700', { top: 'tsRoof' }); k.cornice(P, 60.7, [[0, 0], [0.35, 0.3], [0.35, 0.8], [0, 1]], 'lime'); }); k.prism(C, 14.9, 88.4, 'h700T', { top: 'tsRoof' });
      // corners of pale stone from the second floor up, an arched pair of windows at their head; the middle tower with its stone piers and crown
      [[-261.1, 2.6], [-261.1, 63.5], [-231.1, 63.5], [-230.7, 2.6]].forEach(function (c) { var ix = c[0] < -245 ? 1 : -1, iz = c[1] < 30 ? 1 : -1; k.box(c[0] + ix * 1.6, c[1] - iz * 0.1, 3.4, 0.5, 10.2, 62.5, 'lime'); k.box(c[0] - ix * 0.1, c[1] + iz * 1.6, 0.5, 3.4, 10.2, 62.5, 'lime'); });
      [[-261.15, 5.2, 60.9, 53.4], [-258.45, 7.2, 59, 76.5]].forEach(function (b) { k.box(b[0], 14, 0.3, 22.4, b[3], b[3] + 0.5, 'lime', { plain: true, under: true }); k.box(b[0], 52, 0.3, 22.4, b[3], b[3] + 0.5, 'lime', { plain: true, under: true }); });
      for (var q = 0; q < 6; q++) { var z = 25.8 + q * 2.86; k.box(-261.3, z, 0.6, 0.5, 14.9, q % 5 ? 89.5 : 92, 'lime', { plain: true, top: 'lime' }); } k.box(-246, 25.6, 30, 0.5, 86.6, 87.4, 'lime', { plain: true, under: true }); k.box(-246, 40.3, 30, 0.5, 86.6, 87.4, 'lime', { plain: true, under: true }); k.box(-261.3, 33, 0.7, 15.4, 86.6, 87.4, 'lime', { plain: true, under: true });
      for (q = 0; q < 6; q++) { k.box(-258 + (q % 2) * 4, 27.5 + (q >> 1) * 5.5, 0.18, 0.18, 88.4, 101, 'tsSteel', { plain: true }); if (q < 4) k.box(-258 + (q % 2) * 4, 33, 0.16, 11, 92 + (q >> 1) * 5, 92.2 + (q >> 1) * 5, 'tsSteel', { plain: true, under: true }); }
      k.prism([-258.4, 5.6, -258.4, 25.4, -248.9, 25.4, -248.9, 15.3, -231, 15.3, -231, 5.6], 61.5, 81.5, 'h700', { top: 'tsRoof' }); k.prism([-258.4, 40.5, -258.4, 60.6, -231, 60.6, -231, 50.9, -248.4, 50.8, -248.4, 40.5], 61.5, 81.5, 'h700', { top: 'tsRoof' });
      k.box(-248, 33, 22, 11, 88.4, 98, 'h700P', { top: 'tsRoof' });
      // its name in red on the roof, and down the corner of 45th
      [[-261.4, 28, -261.4, 38], [-236.6, 38, -236.6, 28]].forEach(function (l) { scr(l, 91.3, 93.8, { kind: 'sign', s: 'HOTEL', k: 1.5 }); }); blade(k, -261.2, 4.6, -1, 17, 13, 'HOTEL'); blade(k, -261.2, 61.4, -1, 17, 13, 'HOTEL');
      k.box(-262.9, 33, 3.4, 13, 4.3, 5.5, 'tsDark', { top: 'tsRoof', under: true }); scr([-264.7, 27, -264.7, 39], 4.4, 5.4, { kind: 'bulbs', c: '#5a3208', b: 0.24, off: 0.04, rim: 0 });
    }
  });
  // a sign on edge over the pavement: x, z on the front, s: which way the front looks (1 east, -1 west), y: its foot, h: its height
  function blade(k, x, z, s, y, h, t) {
    var w = Math.max(1, h / 7), a = x + s * 0.5, b = a + s * w; k.box((a + b) / 2, z, w + 0.24, 0.4, y - 0.12, y + h + 0.12, 'tsDark', { under: true, top: 'tsDark' });
    var l = Math.min(a, b), r = Math.max(a, b); scr([l, z + 0.2, r, z + 0.2], y, y + h, { kind: 'sign', s: 't:' + t, off: 0.04, rim: 0, k: 1.35 }); scr([r, z - 0.2, l, z - 0.2], y, y + h, { kind: 'sign', s: 't:' + t, off: 0.04, rim: 0, k: 1.35 });
    [0.15, 0.85].forEach(function (f) { k.box(x + s * 0.25, z, 0.6, 0.1, y + h * f, y + h * f + 0.1, 'tsSteel', { plain: true }); });
  }
  // a painted or lit board flat on a front, over the shops: from z0 to z1 at x
  function board(x, z0, z1, s, y, t) { var l = Math.min(Math.abs(z1 - z0) * 0.92, 11), m = (z0 + z1) / 2, h = l / 8; scr(s > 0 ? [x, m + l / 2, x, m - l / 2] : [x, m - l / 2, x, m + l / 2], y, y + h, { kind: 'sign', s: t, off: 0.12, rim: 0.08, k: 1.1 }); }
  // [front's x, from z, to z, side (1 west of the avenue), what hangs over the street, how high, the board on its front]
  var W8 = -291.6, E8 = -261.7, NEON = { eighthS: [-276, 120, [[W8, 112.5, 118.9, 1, 'BAR', 6.4, 'COLD BEER, WARM WELCOME'], [W8, 118.9, 124.8, 1, null, 0, null], [W8, 160.6, 187.5, 1, 'DINER', 7, '1ST CUP DINER'], [E8, 81.8, 89.8, -1, 'PIZZA', 7, 'PIZZA'], [E8, 89.7, 97.1, -1, null, 0, 'KNISHFUL THINKING'], [E8, 112.6, 120.4, -1, 'BAR', 6.4, 'DEUCE BILLIARDS'], [W8, 2.6, 33.4, 1, 'LIQUORS', 6.6, 'LIQUOR & LOTTO']]],
    eighthM: [-276, -160, [[W8, -53.8, -46.2, 1, null, 0, 'OPEN 24 HOURS'], [W8, -77, -54.5, 1, 'DINER', 7, 'THE STAGE DOOR'], [W8, -148.8, -141.2, 1, 'PIZZA', 7, 'PIZZA'], [W8, -156.2, -148.8, 1, 'BAR', 7, null], [E8, -156.2, -132.1, -1, 'ROOMS', 7, 'TAPAS OF THE MORNING'], [W8, -205.2, -190.2, 1, 'LIQUORS', 7, 'LIQUOR & LOTTO'], [W8, -211, -205.1, 1, null, 0, 'CLAMS, MOSTLY'], [W8, -219, -211, 1, 'BAR', 5.6, null]]],
    eighthN: [-276, -380, [[W8, -235.9, -226, 1, 'DINER', 7, '1ST CUP DINER'], [W8, -261.9, -254.5, 1, 'BAR', 6, null], [W8, -268.4, -261.9, 1, null, 0, 'THE LAST CANNOLI'], [W8, -277, -268.4, 1, 'PIZZA', 6, null], [W8, -315.7, -277, 1, 'HOTEL', 11, null], [E8, -420.9, -413.2, -1, 'BAR', 7, null], [E8, -500.6, -492.8, -1, 'LIQUORS', 7, null], [E8, -508.3, -500.5, -1, null, 0, 'SHOES REPAIRED, SOULS EXTRA'], [E8, -515.8, -508.3, -1, 'DINER', 6, null], [E8, -523.3, -515.8, -1, null, 0, "GRANDMA'S REVENGE"], [E8, -529.3, -523.3, -1, 'BAR', 6, null]]] };
  Object.keys(NEON).forEach(function (id) { var n = NEON[id]; L.add(id, { x: n[0], z: n[1], near: 260, high: 20, cut: [], shell: function (k) { n[2].forEach(function (e, i) { var x = e[0]; if (e[4]) blade(k, x, i % 2 ? e[1] + 1.2 : e[2] - 1.2, e[3], 5.6, e[5], e[4]); if (e[6]) board(x, e[1], e[2], e[3], 5.2, e[6]); }); } }); });

  // ------------------------------------------------------------------ the old houses of Eighth Avenue: tin cornices on brackets, fire escapes, boards on the roofs. They hang on the fronts that the city builds
  S('eaIron', { kind: 0, tex: 'stucco', wall: '#23262a', rough: 0.7 }); S('eaGreen', { kind: 0, tex: 'stucco', wall: '#75857a', rough: 0.7, grit: 0.5 }); S('eaCream', { kind: 0, tex: 'stucco', wall: '#d2c8b0', rough: 0.8, grit: 0.5 }); S('eaBrown', { kind: 0, tex: 'stucco', wall: '#5a3a2c', rough: 0.7, grit: 0.5 });
  // cor: [x, z0, z1, side (1 west), top, style, band heights] · esc: [x, z, side, the sills it stops at, its width] · roof: [x, z0, z1, side, roof, adverts]
  var OLD8 = { x: -276, z: 105, cor: [[-292, 2.6, 33.4, 1, 11.8, 'eaGreen', []]],
    esc: [[-291.6, 121.85, 1, [5.2, 10.35], 3.9], [-261.2, 85.8, -1, [6.3, 9.73, 13.3, 16.8], 3.8], [-261.2, 93.4, -1, [8.65, 12.05, 15.5], 3.4]], roof: [[-295, 34.4, 47.4, 1, 20.8, 'shop']] };
  L.add('eighthOld', { x: OLD8.x, z: OLD8.z, near: 150, high: 30, cut: [],
    shell: function (k) {
      OLD8.cor.forEach(function (c) { var w = c[2] - c[1], t = c[4], n = Math.round(w / 1.15), i; k.at(c[0], (c[1] + c[2]) / 2, c[3] * Math.PI / 2);
        k.box(0, 0.12, w, 0.28, t - 1.5, t - 1.25, c[5], { plain: true, under: true }); k.box(0, 0.1, w, 0.2, t - 1.25, t - 0.45, c[5], { plain: true }); k.box(0, 0.42, w + 0.3, 0.9, t - 0.45, t - 0.15, c[5], { plain: true, under: true }); k.box(0, 0.5, w + 0.5, 1.1, t - 0.15, t + 0.12, c[5], { plain: true, under: true });
        for (i = 0; i <= n; i++) k.box(-w / 2 + 0.15 + (w - 0.3) * i / n, 0.38, 0.2, 0.56, t - 1.2, t - 0.45, c[5], { plain: true, under: true }); c[6].forEach(function (y) { k.box(0, 0.08, w, 0.2, y, y + 0.3, 'eaCream', { plain: true, under: true }); }); k.at(); });
      OLD8.roof.forEach(function (r) { var x = r[0], y = r[4], i, z; for (i = 0; i < 5; i++) { z = r[1] + (r[2] - r[1]) * i / 4; k.box(x - 0.15, z, 0.14, 0.14, y, y + 7.2, 'eaIron', { plain: true }); strut(k, [x - 0.2, y + 6, z], [x - 3, y, z], 0.07, 'eaIron'); } k.box(x - 0.15, (r[1] + r[2]) / 2, 0.16, r[2] - r[1], y + 1.6, y + 1.75, 'eaIron', { plain: true, under: true });
        k.box(x - 0.05, (r[1] + r[2]) / 2, 0.16, r[2] - r[1] + 0.2, y + 1.8, y + 7.3, 'tsDark', { under: true }); scr([x + 0.05, r[2], x + 0.05, r[1]], y + 1.9, y + 7.2, { ads: r[5], t: 11 }); });
    },
    detail: function (k) {
      OLD8.esc.forEach(function (e) { var w = e[4], Y = e[3], h = w / 2; k.at(e[0], e[1], e[2] * Math.PI / 2);
        Y.forEach(function (y0, i) { var y = y0 - 0.12, s = i % 2 ? 1 : -1, j, t = Y[i + 1] - 0.12;
          for (j = 0; j < 6; j++) k.box(0, 0.22 + j * 0.17, w, 0.06, y - 0.05, y, 'eaIron', { plain: true, under: true }); k.box(0, 1.1, w, 0.05, y - 0.1, y + 0.02, 'eaIron', { plain: true, under: true });
          [0.5, 0.95].forEach(function (r) { k.box(0, 1.1, w, 0.035, y + r, y + r + 0.035, 'eaIron', { plain: true, under: true }); [-h, h].forEach(function (u) { k.box(u, 0.6, 0.035, 1, y + r, y + r + 0.035, 'eaIron', { plain: true, under: true }); }); });
          for (j = 0; j <= 12; j++) k.box(-h + w * j / 12, 1.1, 0.025, 0.025, y, y + 0.95, 'eaIron', { plain: true }); [-h, h].forEach(function (u) { [0.35, 0.7].forEach(function (d) { k.box(u, d, 0.025, 0.025, y, y + 0.95, 'eaIron', { plain: true }); }); strut(k, [u, y - 0.95, 0.08], [u, y - 0.08, 1.05], 0.03, 'eaIron'); });
          // the stair to the next landing, steep; from the last one a ladder to the roof; under the first the drop ladder
          if (i < Y.length - 1) { [0.55, 0.98].forEach(function (d) { strut(k, [-s * h * 0.8, y, d], [s * h * 0.62, t, d], 0.035, 'eaIron'); }); var n = Math.round((t - y) / 0.27); for (j = 1; j < n; j++) k.box(-s * h * 0.8 + s * h * 1.42 * j / n, 0.77, 0.16, 0.42, y + (t - y) * j / n, y + (t - y) * j / n + 0.03, 'eaIron', { plain: true, under: true }); } });
        [-0.2, 0.2].forEach(function (u) { k.box(h - 0.5 + u, 1.0, 0.04, 0.04, Y[0] - 1.7, Y[0] + 1.6, 'eaIron', { plain: true, under: true }); }); for (var q = 0; q < 11; q++) k.box(h - 0.5, 1.0, 0.4, 0.03, Y[0] - 1.6 + q * 0.29, Y[0] - 1.57 + q * 0.29, 'eaIron', { plain: true, under: true }); k.at(); });
    }
  });

  // ------------------------------------------------------------------ the souvenir shops: half their stock hangs outside. Shirts in two rows over the window, racks of postcards, suitcases chained in a row
  var STOCK = ['svW', 'svK', 'svB', 'svW', 'svR', 'svA', 'svK', 'svW', 'svG', 'svY', 'svK'], CASES = ['svK', 'svM', 'svN', 'svK', 'svA', 'svP']; [['svR', '#9c2430'], ['svY', '#c9a93a'], ['svB', '#2a4478'], ['svW', '#d9d6cd'], ['svK', '#232429'], ['svP', '#b0567f'], ['svG', '#355e46'], ['svA', '#7f8387'], ['svM', '#5c1f2a'], ['svN', '#1d2a4c']].forEach(function (q) { S(q[0], { kind: 0, tex: 'stucco', wall: q[1], rough: 0.85, grit: 0.2 }); });
  // x: the front, z0 to z1, s: 1 looks east, -1 west, t: the board over it (null: it has one), y: its foot
  var GIFTS = { giftsEighth: [-276, 72, [[W8, 33.6, 46.2, 1, 'CAMERAS · PHONES · HATS', '#1230a0'], [E8, 97.4, 112.3, -1, 'T-SHIRTS · 5 FOR $10', '#d0121e']]], giftsSeventh: [-3, -283, [[12.6, -269.2, -254.4, -1, 'GIFTS, GIFTS & MORE GIFTS', '#ffd400'], [12.6, -277.2, -269.7, -1, "LAST MAGNET BEFORE JERSEY", '#1230a0'], [-17.6, -315.2, -309.9, 1, 'TINY STATUES, BIG PRICES', '#0a7a4a']]] };
  Object.keys(GIFTS).forEach(function (id) { var g = GIFTS[id]; L.add(id, { x: g[0], z: g[1], near: 110, high: 8, cut: [],
    shell: function (k) { g[2].forEach(function (e) { 
      // a front of its own over whatever shop the City put there: glass from side to side, the whole band above it lit in one loud colour
      var D = e[6] || 0.48, x = e[0] + e[3] * 0.32, z0 = e[1], z1 = e[2], m = (z0 + z1) / 2, W = z1 - z0, h = Math.min(1.35, W / 8.2), P = e[3] > 0 ? [x, z1, x, z0] : [x, z0, x, z1]; k.box(e[0] + e[3] * 0.14, m, 0.3, W, 0.1, 4.15 + h + 0.2, 'tsDark', { top: 'tsDark' });
      scr(P, 0.12, 5.05, { kind: 'shops', ads: ['jersey'], b: W, off: 0.03, rim: 0 }); k.box(e[0] + e[3] * (D / 2 + 0.12), m, D - 0.24, W, 3.95, 4.15 + h + 0.12, 'tsDark', { top: 'tsDark', under: true });
      var Q = P.map(function (v, i) { return i & 1 ? v : e[0] + e[3] * D; }); scr(Q, 4.0, 4.15 + h + 0.08, { kind: 'glow', c: e[5], off: 0.02, rim: 0, k: 0.75 }); var w = h * 4, d = e[3] > 0 ? w : -w; scr([Q[0], m + d, Q[0], m - d], 4.1, 4.1 + h, { kind: 'sign', s: e[4], off: 0.05, rim: 0, k: 1.1 }); }); },
    detail: function (k) { g[2].forEach(function (e, n) {
      var x = e[0], s = e[3], z0 = e[1] + 0.5, z1 = e[2] - 0.5, W = z1 - z0, m = (z0 + z1) / 2, i, j, z, c;
      // the rails and the shirts on them, clear of heads; a gap over the door in the middle
      [3.55, 2.75].forEach(function (y, r) { k.box(x + s * 0.78, m, 0.04, W, y + 0.02, y + 0.06, 'tsSteel', { plain: true, under: true }); var c = Math.floor(W / 0.62); for (i = 0; i < c; i++) { z = z0 + (i + 0.5) * W / c; if (r && Math.abs(z - m) < 1.5) continue; var q = STOCK[(i * 3 + r * 5 + n) % 11]; k.box(x + s * 0.78, z, 0.05, 0.36, y - 0.62, y, q, { plain: true, under: true }); k.box(x + s * 0.815, z, 0.03, 0.17, y - 0.33, y - 0.19, q === 'svW' ? (i % 2 ? 'svR' : 'svB') : q === 'svY' ? 'svK' : 'svW', { plain: true }); k.box(x + s * 0.78, z, 0.05, 0.56, y - 0.22, y - 0.03, q, { plain: true, under: true }); } });
      // on the pavement to each side of the door: postcards that turn, and suitcases by size
      [-1, 1].forEach(function (d) { z = m + d * Math.min(W / 2 - 0.6, 2.4); k.lathe(x + s * 1.25, z, [[0.24, 0.15], [0.05, 0.2], [0.04, 1.75], [0, 1.76]], 6, 'tsSteel'); for (j = 0; j < 4; j++) for (i = 0; i < 4; i++) { var a = i * Math.PI / 2 + 0.4 + d; k.box(x + s * 1.25 + Math.cos(a) * 0.17, z + Math.sin(a) * 0.17, 0.16, 0.16, 0.55 + j * 0.29, 0.77 + j * 0.29, STOCK[(i * 2 + j * 3 + n) % 11], { plain: true }); } k.solid(x + s * 1.25, z, 0.28, 0.28, 0, 1.8);
        c = Math.min(6, Math.floor((W / 2 - 3.2) / 0.5)); for (i = 0; i < c; i++) { var h = 0.8 - i * 0.07, q = z + d * (0.75 + i * 0.48); k.box(x + s * 1.1, q, 0.28, 0.4, 0.2, 0.2 + h, CASES[(i + n + (d > 0 ? 2 : 0)) % 6], { plain: true }); k.box(x + s * 1.1, q, 0.05, 0.24, 0.2 + h, 0.45 + h, 'tsDark', { plain: true }); } if (c > 0) k.solid(x + s * 1.1, z + d * (0.55 + c * 0.24), 0.16, c * 0.24, 0, 1.1); }); }); } }); });

  // ------------------------------------------------------------------ where people may sit and stand here, for the crowd: [x, y, z, yaw] each, like RP.Parks' seats (y: the feet, yaw: where one looks; 0 is downtown)
  var STEP = 0.25, TS = RP.TimesSquare = { seats: [], stands: [], queue: [] };
  (function () {
    // the red steps, every second one; free ways along the rails and in the middle, so that you can still climb
    for (var i = 1; i < 15; i += 2) { var t = (i + 0.5) / 16, y = 0.15 + 4.75 * (i + 1) / 16, z = -139.6 - i + 0.22, x0 = -25.2 - 3.4 * t, n = 0; for (var x = x0; x < -15.2; x += 0.78, n++) if (Math.abs(x + 21.5) > 0.9 && Math.abs(x + 18) > 0.5) TS.seats.push([+x.toFixed(2), +(y - STEP).toFixed(2), +z.toFixed(2), ((n * 7 + i) % 5 - 2) * 0.12]); }
    // looking up at the screens from the plaza; the line for the ticket windows under the steps' high end, one behind the other
    [[-24, -134, 0.2], [-17, -129, 0.5], [-25.5, -126, 0.9], [-15.5, -120, -0.6], [-22, -117, 0.1], [-18.5, -111, 0.3], [-12.5, -107, 0.8], [-20.5, -105, -0.3]].forEach(function (q) { TS.stands.push([q[0], 0.15, q[1], q[2]]); });
    for (i = 0; i < 14; i++) TS.queue.push([-28 + (i % 7) * 1.9 * (i < 7 ? 1 : -1) + (i < 7 ? 0 : 11.4), 0.15, -157.7 - (i < 7 ? 0 : 1.3), i < 7 ? -Math.PI / 2 : Math.PI / 2]);
  })();

  // ------------------------------------------------------------------ Seventh Avenue, 49th to 53rd Street: the bank's glass tower with bands of light round its foot, and the big hotels
  S('b745', { kind: 1, bay: 1.52, fh: 4.1, w: 1.46, h: 2.5, sill: 1.1, n: 1, mw: 0.05, dep: 0.05, px: 1, py: 1, fr: 0.03, span: 1, tex: 'stucco', wall: '#7f8f9c', sp: '#44607c', mu: '#aebbc6', gl: '#b4d2ee', f0: 0.36, bl: 0.15, e: 0, rough: 0.25, metal: 0.5, grit: 0.2, bn: 1, bh: 0.28 });
  S('a7Gran', { kind: 0, tex: 'stone', wall: '#8a8c89', jw: 1.6, jh: 1.2, rough: 0.6 });
  L.add('seventh745', { x: 58, z: -364, near: 300, high: 176, cut: [[60, -363.8, 5]],
    shell: function (k) {
      var A = [13.8, -394.5, 13.9, -335.4, 85.6, -335.6, 86.3, -364.5, 88.1, -364.6, 88, -389.6, 85.3, -389.6, 85.3, -394.7], F = [66, -394.6, 13.8, -394.5, 13.9, -335.4, 66, -335.5]; solid(k, [13.8, -394.6, 88, -335.4], 18); solid(k, [29.1, -386.7, 86.4, -340.3], 170);
      k.prism(A, 5.6, 18, 'b745', { top: 'tsRoof' }); shops(k, A, 5.6, ['lobby', 'bank', 'lobby', 'lobby', 'coffee', 'lobby'], { b: 11 });
      // granite piers and a frieze of cities over the pavement, three bands of light between two of windows, then the glass box with the name on it
      for (var g = 0; g < 6; g++) { k.box(13.7, -394.2 + g * 11.7, 1.1, 1.7, 0, 5.8, 'a7Gran', { plain: true }); if (g < 5) { k.box(15 + g * 12.6, -335.3, 1.7, 1.1, 0, 5.8, 'a7Gran', { plain: true }); k.box(15 + g * 12.6, -394.7, 1.7, 1.1, 0, 5.8, 'a7Gran', { plain: true }); } } k.prism([13.3, -395, 13.3, -334.9, 66, -335, 66, -395], 5.5, 7.4, 'a7Gran', { top: 'a7Gran' }); k.at(13.25, -365, -Math.PI / 2); [['LISBON', -20], ['OSLO', 0], ['LAGOS', 20]].forEach(function (w) { k.letters(w[0], w[1], 5.95, 0.05, 0.95, 'tsSilver', { r: 1 }); }); k.at(40, -334.95, 0); [['LISBON', -16], ['OSLO', 1], ['LAGOS', 17]].forEach(function (w) { k.letters(w[0], w[1], 5.95, 0.05, 0.95, 'tsSilver', { r: 1 }); }); k.at(18.9, -362, -Math.PI / 2); k.letters('BASTION', 0, 31.6, 0.1, 2.6, 'tsLamp', { r: 1 }); k.at(48, -338.3, 0); k.letters('BASTION', 0, 31.6, 0.1, 2.6, 'tsLamp', { r: 1 }); k.at();
      [['glow', 7.6, 10], ['glow', 12, 14.2], ['glow', 16.2, 18.4]].forEach(function (b) { scr(F, b[1], b[2], b[0] === 'glow' ? { kind: 'glow', c: '#1450d8', c2: b[1] > 12 ? '#10c0c8' : '#5a28c8', wave: true, off: 0.35, rim: 0.3, k: 0.9 } : { kind: b[0], off: 0.35, k: 1.1 }); });
      scr([20.5, -394.8, 13.6, -394.8, 13.6, -386], 18.6, 30, { ads: 'calm', t: 11, off: 0.3 });
      [[[19.1, -338.6, 75.9, -338.4, 76, -340.3, 86.4, -340.4, 88, -389.6, 41.2, -389.5, 41.1, -386.6, 29.2, -386.7, 29.1, -382.3, 19.2, -382.4], 18, 36.9], [[29.1, -352.5, 33.1, -352.5, 33.1, -344.5, 42.9, -344.4, 43, -340.3, 86.4, -340.4, 88, -389.6, 41.2, -389.5, 41.1, -386.6, 29.2, -386.7], 36.9, 109.6], [[29.1, -352.5, 33.1, -352.5, 33.1, -344.5, 42.9, -344.4, 43, -340.3, 86.4, -340.4, 86.3, -377.5, 80.8, -377.5, 80.8, -382.5, 75.2, -382.5, 75.2, -386.6, 29.2, -386.7], 109.6, 123.1], [[29.1, -352.5, 33.1, -352.5, 33.1, -344.5, 80.7, -344.3, 80.8, -382.5, 75.2, -382.5, 75.2, -386.6, 29.2, -386.7], 123.1, 134.8], [[33.1, -344.5, 80.7, -344.3, 80.8, -382.5, 33.2, -382.6], 134.8, 160.9]].forEach(function (f) { k.prism(f[0], f[1], f[2], 'b745', { top: 'tsRoof' }); });
      k.prism([33.1, -344.5, 80.7, -344.3, 80.8, -382.5, 33.2, -382.6], 160.9, 175.2, 'tsLouvre', { top: 'tsRoof' });
    }
  });
  // the tall pale slab from 52nd to 53rd, fifty floors with a kink in it; 1962, and a thousand and seven hundred beds
  S('h811', { kind: 1, bay: 2.7, fh: 2.85, w: 2.6, h: 1.5, sill: 0.95, n: 2, mw: 0.08, dep: 0.18, px: 1, py: 1, fr: 0.05, span: 1, tex: 'stucco', wall: '#8b8880', sp: '#a08455', mu: '#4d4a45', bl: 0.5, e: 1.2, lit: 1.4, grit: 0.6 }); S('h811P', { kind: 0, tex: 'stucco', wall: '#9b9b97', jw: 2.7, jh: 2.85, grit: 0.6 }); S('h811R', { kind: 1, bay: 3.29, fh: 4.7, w: 2.75, h: 4.1, sill: 0.35, n: 2, mw: 0.07, dep: 0.3, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#9b9b97', mu: '#c9ccca', gl: '#cfdcdc', bl: 0, e: 0, lit: 3 });
  L.add('hotel811', { x: 60, z: -600, near: 300, high: 152, cut: [[60.6, -598.8, 5]],
    shell: function (k) {
      var A = [15.1, -584.3, 17.4, -580.6, 21.1, -578.6, 28.2, -577.7, 28.2, -573, 104.7, -572.8, 104.8, -596.6, 105.7, -596.7, 105.7, -633.1, 15.2, -632.9], G = [20.4, -596.2, 22, -586.3, 21.4, -579.6, 56, -587.4, 101.3, -587.4, 101.3, -604.3, 54.6, -604.3, 48.7, -603.1, 42, -632.1, 27.6, -629.1, 33.6, -600.1], W = [20.4, -596.2, 22, -586.3, 21.4, -579.6, 56, -587.4, 101.3, -587.4, 101.3, -594.9, 104.1, -595, 104.2, -601, 101.3, -601.1, 101.3, -604.3, 54.6, -604.3, 23.4, -597.9];
      solid(k, [15.1, -633, 105.7, -577.7], 15); solid(k, [28.2, -577.7, 104.7, -572.8], 15); solid(k, [21, -604.3, 104, -580], 138); shops(k, [15.2, -632.9, 15.1, -598], 5.4, ['lobby', 'lobby', 'coffee'], { open: true, b: 11 }); shops(k, [53, -572.9, 104.7, -572.8], 5.4, ['lobby', 'coffee', 'slurp', 'lobby'], { open: true, b: 12 }); k.prism([15.2, -598.2, 15.2, -584, 28.2, -577.9, 28.2, -573, 53, -573, 53, -598], 0, 5.4, 'h811P'); 
      // the round glass hall on the corner of 52nd Street, a blank wall with the name beside it, and the narrow end of the slab in grey panels
      k.flood = LIT; k.lathe(25.6, -588.2, [[11.5, 0.2], [11.5, 14.3]], 44, 'h811R', { win: 72.3 }); k.flood = null; k.lathe(25.6, -588.2, [[11.6, 14.2], [12, 14.4], [12, 15.6], [11.4, 15.7]], 44, 'h811P'); k.cap(arc(25.6, -588.2, 11.5, 0, 352, 44), 15.6, 'tsRoof');
      k.box(45, -573.1, 17, 0.9, 0, 16.4, 'h811P', { top: 'h811P' }); k.at(43, -572.6, 0); k.letters('GRAND', -1.6, 11.2, 0.06, 1.25, 'tsBronze', { r: 1 }); k.letters('SEVENTH', -1.6, 9.5, 0.06, 1.25, 'tsBronze', { r: 1 }); k.poly(ring(5.4, 11, 0.08, 1.45, 24), 'tsGold'); k.poly(ring(5.4, 11, 0.1, 1.2, 24), 'tsBronze'); k.letters('7', 5.4, 10.25, 0.12, 1.5, 'tsGold', { r: 1 }); k.at();
      k.prism([19.9, -598, 21.6, -586.3, 20.95, -579.1, 28, -580.5, 28, -582, 23, -581.5, 23.5, -586.5, 21.5, -597.5], 15.6, 138.7, 'h811P', { top: 'tsRoof' });
      k.flood = ['#ffe2b8', 0.45, 0.1, 5, 70, 1]; k.prism(A, 5.4, 15.2, 'h811P', { top: 'tsRoof' }); k.prism(G, 15.2, 60, 'h811', { top: 'tsRoof' }); k.prism(W, 60, 138.7, 'h811', { top: 'tsRoof' }); k.flood = null; k.prism([33.7, -600, 36.4, -584.8, 56.3, -589.8, 93.8, -590, 93.5, -602.4, 55.9, -602.3], 138.7, 151.3, 'h811P', { top: 'tsRoof' });
      // the way in from the avenue: a long canopy full of bulbs, the name over it and on edge
      k.box(11.4, -612, 7.4, 26, 5.2, 6.3, 'tsDark', { top: 'tsRoof', under: true }); scr([7.7, -625, 7.7, -599], 5.3, 6.2, { kind: 'glow', c: '#ffd9a0', off: 0.04, rim: 0, k: 0.9 }); if (RP.Screens && !hush) RP.Screens.piece([8, 5.17, -624.6], [8, 5.17, -599.4], [14.8, 5.17, -599.4], [14.8, 5.17, -624.6], { kind: 'bulbs', c: '#c08a40', b: 0.6, off: 0, rim: 0, k: 1.1 });
      [-624, -612, -600].forEach(function (z) { k.box(8.4, z, 0.3, 0.3, 0, 5.2, 'tsSteel', { plain: true }); }); scr([14.8, -620, 14.8, -604], 8, 12, { kind: 'sign', s: 'HOTEL', off: 0.25, k: 1.3 }); scr([24, -578.6, 21.4, -579.8, 20.6, -590], 128, 131, { kind: 'glow', c: '#ffd9a0', off: 0.2, rim: 0, k: 0.8 });
    }
  });
  // what the other houses of the avenue wear: the old Taft (51st), the hotel opposite, and on the corner of Broadway and 51st the diner where the waiters sing
  S('dnCh', { kind: 6, bay: 0.16, fh: 4, tex: 'stucco', wall: '#c4ccd2', metal: 0.85, rough: 0.25, grit: 0.15 });
  L.add('seventhSigns', { x: -20, z: -480, near: 260, high: 30, cut: [], shell: function (k) {
    blade(k, 13.1, -468, -1, 14, 12, 'HOTEL'); k.box(10.6, -445, 5, 8, 4.6, 5.8, 'tsDark', { top: 'tsRoof', under: true }); scr([8.1, -449, 8.1, -441], 4.7, 5.7, { kind: 'sign', s: 'HOTEL', off: 0.04, rim: 0, k: 1.2 });
    blade(k, -17.8, -500, 1, 16, 12, 'HOTEL'); k.box(-15.2, -522, 5.4, 10, 4.6, 5.8, 'tsDark', { top: 'tsRoof', under: true }); scr([-12.5, -517, -12.5, -527], 4.7, 5.7, { kind: 'bulbs', c: '#5a3208', b: 0.24, off: 0.04, rim: 0 }); blade(k, -17.6, -588, 1, 5.6, 7, 'PIZZA');
    // the low houses at 48th to 50th carry more board than wall
    [[[-17.6, -298.2, -17.6, -309.4], 5.6, 11, 'food', 9], [[12.6, -277, 12.6, -270], 6.5, 17, 'shows', 11], [[12.6, -284.3, 12.6, -278], 7, 21, 'big3', 10], [[12.6, -269, 12.6, -255], 7.5, 22, 'big2', 9], [[-45, -394.9, -58, -394.9], 5.4, 11.4, 'shop', 10], [[-61.5, -394, -61.4, -380.2], 5.4, 11.4, 'film', 9]].forEach(function (q) { scr(q[0], q[1], q[2], { ads: q[3], t: q[4] }); });
    // the diner: chrome, two lines of neon, its name round the corner
    var q = [-51, -474.95, -65.8, -474.95, -65.55, -463.4]; k.wall(-65.8, -475, -51, -475, 3.5, 6.6, 'dnCh'); k.wall(-65.45, -463.4, -65.8, -475, 3.5, 6.6, 'dnCh'); [[3.5, '#ff2a6a'], [6.45, '#20d0ff']].forEach(function (n) { scr(q, n[0], n[0] + 0.16, { kind: 'glow', c: n[1], off: 0.16, rim: 0, k: 1.6 }); });
    scr([-53.5, -475, -63.5, -475], 4.2, 5.6, { kind: 'sign', s: '1ST CUP DINER', off: 0.14, rim: 0.08, k: 1.2 }); scr([-65.75, -474, -65.45, -464.4], 4.3, 5.5, { kind: 'sign', s: '1ST CUP DINER', off: 0.14, rim: 0.08, k: 1.2 }); blade(k, -65.8, -473.6, -1, 7.2, 9, 'DINER'); } });

  // the electricity yard between Tenth and Eleventh: a row of transformers along 41st Street, each in its own stall of concrete, under a steel frame with the wires
  S('tsStoneP', { kind: 0, tex: 'stucco', wall: '#6d4a3c', rough: 0.3 }); S('elGrn', { kind: 0, tex: 'stucco', wall: '#7f8c8e', metal: 0.4, rough: 0.5 }); S('elFin', { kind: 2, bay: 1.6, fh: 0.36, h: 0.2, w: 1.5, mw: 0.1, tex: 'stucco', wall: '#8b9799', sp: '#4c5658', metal: 0.4, rough: 0.5 }); S('elCon', { kind: 0, tex: 'concrete', wall: '#a19d93', jw: 3, jh: 2.4 });
  // the hotel row on 40th Street between Eighth and Ninth: thin towers shoulder to shoulder. The towers are the city's own; here are their canopies, names and doors
  // [middle of the hotel's front, canopy's width, front, sign on edge at x, its foot, its length, the word, canopy's style]
  var ROW40 = [[-469.9, 6, 409.8, -475.1, 15, 12, 'HOTEL', 'nySteel'], [-461, 4.6, 409.8, -445, 15, 14, 'ROOMS', 'tsSteel'], [-441, 4.6, 417.2, -429.6, 12, 14, 'HOTEL', 'tsDark'], [-417.6, 5, 417.1, -414.8, 11, 11, 'ROOMS', 'tsDark']];
  L.add('hotels40', { x: -460, z: 414, near: 240, high: 36, cut: [],
    shell: function (k) {
      ROW40.forEach(function (h, i) {
        var c = h[0], z = h[2], w = h[1], d = z > 415 ? 5.4 : 2; bladeZ(k, h[3], z, -1, h[4], h[5], h[6]);
        k.box(c, z - d / 2, w, d, 3.05, 3.4, h[7], { under: true, top: 'tsRoof' }); k.box(c, z - d / 2, w - 0.7, d - 0.7, 3, 3.06, 'tsWarm', { under: true, plain: true }); scr([c + w / 2, z - d - 0.03, c - w / 2, z - d - 0.03], 3.1, 3.36, { kind: 'bulbs', c: '#5a3208', b: 0.3, off: 0.05, rim: 0 });
        if (d > 3) [-1, 1].forEach(function (e) { k.box(c + e * (w / 2 - 0.3), z - d + 0.3, 0.16, 0.16, 0.1, 3.05, 'tsSteel', { plain: true }); });
      });
    },
    detail: function (k) {
      ROW40.forEach(function (h, i) {
        var c = h[0], z = h[2], w = h[1], e;
        for (e = -1; e < 2; e += 2) { strut(k, [c + e * w * 0.3, 6.2, z], [c + e * w * 0.3, 8.2, z - 1.9], 0.045, 'tsSteel'); k.box(c + e * w * 0.3, z - 1.35, 0.04, 1, 6.5, 7.5, ['red40', 'tsBlue'][(i + (e > 0 ? 1 : 0)) % 2], { plain: true }); k.box(c + e * (w / 2 + 0.5), z - 0.45, 0.7, 0.7, 0.1, 0.75, 'tsStoneP'); k.lathe(c + e * (w / 2 + 0.5), z - 0.45, [[0.1, 0.75], [0.42, 1.15], [0.3, 1.7], [0, 2]], 7, 'nyGr'); }
        // a luggage cart by the door: a deck, two hoops of brass, cases
        var x = c + w / 2 - 1.6, y = z - 0.75; k.box(x, y, 1.15, 0.6, 0.22, 0.3, 'red40'); [-0.5, 0.5].forEach(function (q) { k.tube([[x + q, 0.3, y - 0.25], [x + q, 1.7, y - 0.25], [x + q * 0.8, 1.95, y], [x + q, 1.7, y + 0.25], [x + q, 0.3, y + 0.25]], 0.025, 4, 'gold40'); }); k.box(x, y, 0.8, 0.04, 1.92, 1.96, 'gold40', { plain: true, under: true }); k.box(x - 0.18, y, 0.5, 0.3, 0.3, 0.95, 'tsBlue', { plain: true }); k.box(x + 0.25, y, 0.3, 0.34, 0.3, 0.75, 'nyWd', { plain: true });
      });
    }
  });
  // the big hotels of Eighth Avenue, Broadway and Seventh: the same at their doors. [x of the front, middle z, the way it looks (1 east, -1 west), canopy's width, sign's z, foot, length, word]
  var DOORS = { hotelsEighth: [-276, 0, [[-291.6, 97.5, 1, 8, 84, 17, 14, 'HOTEL'], [-291.6, -126.5, 1, 6, -123.4, 14, 14, 'HOTEL'], [-261.7, -113, -1, 7, -128.5, 14, 14, 'ROOMS']]], hotelsUpper: [-60, -520, [[-96.8, -523, 1, 9, -551, 15, 15, 'HOTEL'], [-17.6, -507.6, 1, 6]]] };
  Object.keys(DOORS).forEach(function (id) {
    var D = DOORS[id]; L.add(id, { x: D[0], z: D[1], near: 260, high: 32, cut: [],
      shell: function (k) { D[2].forEach(function (h) { var f = h[2], x = h[0], w = h[3]; if (h[7]) blade(k, x, h[4], f, h[5], h[6], h[7]);
        k.box(x + f * 1.3, h[1], 2.6, w, 3.05, 3.45, 'tsDark', { under: true, top: 'tsRoof' }); k.box(x + f * 1.3, h[1], 2, w - 0.6, 3, 3.06, 'tsWarm', { under: true, plain: true }); scr(f > 0 ? [x + 2.63, h[1] + w / 2, x + 2.63, h[1] - w / 2] : [x - 2.63, h[1] - w / 2, x - 2.63, h[1] + w / 2], 3.1, 3.4, { kind: 'bulbs', c: '#5a3208', b: 0.3, off: 0.05, rim: 0 }); }); },
      detail: function (k) { D[2].forEach(function (h) { var f = h[2], x = h[0], w = h[3];
        [-1, 0, 1].forEach(function (e) { var z = h[1] + e * w * 0.34; strut(k, [x, 6.2, z], [x + f * 1.9, 8.2, z], 0.045, 'tsSteel'); k.box(x + f * 1.35, z, 1, 0.04, 6.5, 7.5, e ? 'red40' : 'tsBlue', { plain: true }); });
        [-1, 1].forEach(function (e) { var z = h[1] + e * (w / 2 + 0.5); k.box(x + f * 0.45, z, 0.7, 0.7, 0.1, 0.75, 'tsStoneP'); k.lathe(x + f * 0.45, z, [[0.1, 0.75], [0.42, 1.15], [0.3, 1.7], [0, 2]], 7, 'nyGr'); });
        var c = h[1] + w / 2 - 1.6, y = x + f * 0.8; k.box(y, c, 0.6, 1.15, 0.22, 0.3, 'red40'); [-0.5, 0.5].forEach(function (q) { k.tube([[y - 0.25, 0.3, c + q], [y - 0.25, 1.7, c + q], [y, 1.95, c + q * 0.8], [y + 0.25, 1.7, c + q], [y + 0.25, 0.3, c + q]], 0.025, 4, 'gold40'); }); k.box(y, c - 0.18, 0.3, 0.5, 0.3, 0.95, 'tsBlue', { plain: true }); k.box(y, c + 0.25, 0.34, 0.3, 0.3, 0.75, 'nyWd', { plain: true });
      }); } });
  });
  S('red40', { kind: 0, tex: 'stucco', wall: '#8e2b2a', rough: 0.8 }); S('gold40', { kind: 0, tex: 'stucco', wall: '#b98f3e', metal: 0.8, rough: 0.3 });
  S('subBr', { kind: 0, tex: 'brickbuff', wall: '#8c7f72', grit: 0.6 });
  // hotels in the side streets: a canopy to the curb with the name on it, doors of brass, bay trees, a rope, flags; or only the tall sign, where a scaffold stands
  // [x of the door, front z, f: 1 looks downtown, name, canopy's width, colour, blade: its x, foot, height, how far the canopy reaches]
  S('cnBlue', { kind: 0, tex: 'stucco', wall: '#20304f', rough: 0.9 }); S('cnOrange', { kind: 0, tex: 'stucco', wall: '#c4602a', rough: 0.9 });
  var HOTELS = {
    hotels44: [385, 66, [[378, 63.9, 1, null, 0, null, 368.2, 11, 11]]],
    hotels46: [-180, -170, [[-150, -156.8, -1, null, 0, null, -150, 14, 17], [-172, -96.1, 1, null, 0, null, -173.5, 13, 15], [-204.6, -237, -1, 'THE VICE PRESIDENT', 3.6, 'cnBlue', -196.5, 13, 13, 2.9]]],
    hotels56: [190, -890, [[182.5, -895.6, 1, 'LE MERINGUE', 4.6, 'cnOrange']]],
    hotels55: [475, -812, [[476.4, -811.9, 1, 'THE SHOREBIRD', 3, 'cnBlue']]]
  };
  Object.keys(HOTELS).forEach(function (id) { var D = HOTELS[id]; L.add(id, { x: D[0], z: D[1], near: 230, high: 30, cut: [], shell: function (k) { D[2].forEach(function (h) {
    if (h[6] != null) bladeZ(k, h[6], h[1], h[2], h[7], h[8], 'HOTEL'); var w = h[4], c = h[5], d = h[9] || 3.7, e, i; if (!w) return; k.at(h[0], h[1], h[2] > 0 ? 0 : Math.PI);
    // the cloth: two slopes and a scalloped edge, on brass posts at the curb
    k.quad([-w / 2, 2.75, d], [-w / 2, 2.75, 0], [0, 3.6, 0], [0, 3.6, d], c, { plain: true }); k.quad([0, 3.6, d], [0, 3.6, 0], [w / 2, 2.75, 0], [w / 2, 2.75, d], c, { plain: true }); k.quad([w / 2, 2.74, d], [w / 2, 2.74, 0], [0, 3.58, 0], [0, 3.58, d], c, { plain: true, n: [0, -1, 0] }); k.quad([0, 3.58, d], [0, 3.58, 0], [-w / 2, 2.74, 0], [-w / 2, 2.74, d], c, { plain: true, n: [0, -1, 0] });
    k.box(0, d - 0.02, w, 0.05, 2.35, 2.78, c, { plain: true, under: true }); k.poly([[-w / 2, 2.75, d + 0.01], [w / 2, 2.75, d + 0.01], [0, 3.6, d + 0.01]], c, { plain: true }); [-1, 1].forEach(function (e) { k.box(e * w / 2, d / 2, 0.05, d, 2.35, 2.78, c, { plain: true, under: true }); k.box(e * (w / 2 - 0.06), d - 0.1, 0.07, 0.07, 0.1, 2.7, 'gold40', { plain: true });
      k.box(e * (w / 2 + 0.55), 0.5, 0.6, 0.6, 0.1, 0.6, 'tsStoneP', { plain: true }); k.box(e * (w / 2 + 0.55), 0.5, 0.06, 0.06, 0.6, 1.2, 'nyWd', { plain: true }); k.lathe(e * (w / 2 + 0.55), 0.5, [[0, 1.1], [0.32, 1.3], [0.4, 1.6], [0.3, 1.95], [0, 2.1]], 8, 'nyGr');
      for (i = 0; i < 3; i++) k.box(e * (w / 2 - 0.35), 0.9 + i, 0.05, 0.05, 0.1, 1.05, 'gold40', { plain: true }); for (i = 0; i < 2; i++) k.tube([[e * (w / 2 - 0.35), 1, 0.9 + i], [e * (w / 2 - 0.35), 0.8, 1.4 + i], [e * (w / 2 - 0.35), 1, 1.9 + i]], 0.025, 4, 'red40');
      strut(k, [e * w * 0.75, 5.6, 0], [e * w * 0.75, 7.6, 1.9], 0.045, 'tsSteel'); k.box(e * w * 0.75, 1.35, 0.04, 1, 5.9, 6.9, e > 0 ? 'red40' : 'tsBlue', { plain: true }); });
    k.box(0, d / 2, w - 1.1, d - 0.1, 0.1, 0.13, 'red40', { plain: true }); k.letters(h[3], 0, 2.44, d + 0.02, Math.min(0.26, w * 0.9 / h[3].length / 0.8), 'gold40', { r: 0.5 }); k.box(0, d / 2, 0.4, d - 0.8, 3.1, 3.14, 'tsWarm', { plain: true, under: true }); k.at();
  }); } }); });
  // The yard as the laser scan of 2017 and the aerial photos show it: a row of concrete bays 15 m high along 41st Street, open above under a steel grating, two gaps between them; behind it a spine of ducts,
  // 12 m; on 42nd a yard for vans behind a wall, and at the east end a low brick house round a court (the houses between are others')
  L.add('substation42', { local: true, x: -968, z: 292, near: 220, high: 18, cut: [[-1031.2, 298.8, 3], [-984, 306.1, 3], [-954.2, 300.6, 3], [-911.4, 282.3, 3]],
    shell: function (k) {
      var x0 = -1052, x1 = -925, i, j;
      function block(a, c, b, d, h, st, top) { k.prism([a, c, a, d, b, d, b, c], 0, h, st || 'elCon', { top: top || 'tsRoof' }); k.solid((a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, 0, h); }
      [[-1052, -1029], [-993.5, -968], [-963, -939.5]].forEach(function (B) {   // the high bays: fire walls between them stand up over the grating
        var w = B[1] - B[0], n = Math.round(w / 6), u; block(B[0], 299.6, B[1], 313, 14.3, 'elCon', 'elFin');
        for (i = 0; i <= n; i++) { u = Math.min(Math.max(B[0] + w / n * i, B[0] + 0.3), B[1] - 0.3); k.box(u, 306.3, 0.6, 13.4, 14.3, 15.3, 'elCon', { plain: true }); k.box(u, 313.12, 0.6, 0.3, 0, 15.3, 'elCon', { plain: true }); if (i === n) break; u = B[0] + w / n * (i + 0.5);
          k.box(u, 313.04, w / n - 1.7, 0.12, 6.4, 12.6, 'elFin'); k.box(u, 313.1, w / n - 1.3, 0.2, 12.6, 12.85, 'elCon', { plain: true, under: true }); }
        [301.4, 304.9, 308.4, 311.9].forEach(function (z) { k.box((B[0] + B[1]) / 2, z, w - 0.8, 0.22, 14.75, 15.05, 'tsSteel', { plain: true, under: true }); });
      });
      block(-1029, 299.6, -1024, 313, 9.6); block(-1024, 305.2, -998.5, 313, 9.7); block(-1024, 299.6, -998.5, 305.2, 11.8); block(-968, 299.6, -963, 313, 10.4);
      k.box(-996, 303, 5, 0.4, 0, 7.1, 'elCon', { plain: true }); k.box(-996, 308.5, 3.2, 3.6, 0.5, 5.2, 'elGrn', { plain: true }); for (j = -1; j < 2; j++) k.lathe(-996 + j, 308.5, [[0.3, 5.2], [0.22, 7], [0.1, 7.6], [0, 7.7]], 6, 'tsStoneP');
      block(x0, 287.8, -940, 299.6, 9.9); for (i = 0; i < 2; i++) k.box((x0 - 940) / 2, 291.3 + i * 5.4, 111.6, 2.2, 9.9, 12.1, 'elCon', { plain: true, under: true }); for (i = 0; i < 15; i++) k.box(x0 + 4 + i * 7.4, 294, 3.4, 2.6, 9.9, 11.2, i % 3 ? 'elFin' : 'elGrn', { plain: true });
      block(-940, 280, -925.2, 313, 12.6);
      // the brick house at the corner of the yard, round its court
      block(-925.2, 253.8, -884.6, 262, 10.8, 'subBr'); block(-925.2, 262, -917, 288, 10.7, 'subBr'); block(-906.4, 262, -884.6, 288, 10.6, 'subBr'); block(-917, 262, -906.4, 288, 5.2); block(-925.2, 288, -884.6, 313, 10.7, 'subBr');
      [[253.72, -1], [313.08, 1]].forEach(function (f) { var s = f[1]; k.box(-904.9, f[0], 40.8, 0.3, 10.1, 10.9, 'elCon', { plain: true, under: true }); k.box(-904.9, f[0], 40.6, 0.24, 0, 0.9, 'elCon', { plain: true });
        for (i = 0; i < 7; i++) { var x = -922 + i * 5.7; [1.4, 6].forEach(function (y, q) { if (!q && i === 3) { k.box(x, f[0] + s * 0.06, 3.6, 0.1, 0.05, 3.7, 'paDoor', { plain: true, under: true }); return; } k.box(x, f[0] + s * 0.02, 3, 0.1, y, y + 2.7, 'elFin'); k.box(x, f[0] + s * 0.1, 3.5, 0.26, y - 0.22, y, 'elCon', { plain: true, under: true }); }); } });
      k.box(-1002, 254, 58, 0.4, 0, 3.4, 'elCon', { plain: true }); k.solid(-1002, 254, 29, 0.25, 0, 3.4);
      // both walls: piers and a cap, sliding steel gates with a lamp over them, brick panels, bills pasted in rows
      [[313.35, 1, x0, x1, 5.2, [-1040, -977, -932]], [253.8, -1, -1031, -973, 3.4, [-1002]]].forEach(function (w) {
        var z = w[0], f = w[1], h = w[4], m = Math.round((w[3] - w[2]) / 6.9), st = (w[3] - w[2]) / m, i, q; k.box((w[2] + w[3]) / 2, z + f * 0.05, w[3] - w[2] + 0.4, 0.7, h, h + 0.22, 'elCon', { plain: true, under: true });
        for (i = 0; i <= m; i++) k.box(w[2] + st * i, z + f * 0.14, 0.7, 0.3, 0, h + 0.45, 'elCon', { plain: true });
        for (i = 0; i < m; i++) { var c = w[2] + st * (i + 0.5); if (w[5].some(function (g) { return Math.abs(g - c) < 5.6; })) continue; k.box(c, z + f * 0.03, st - 1.5, 0.08, 0.5, h - 0.5, 'subBr', { plain: true, under: true });
          if (i % 3 === 1) for (q = -1; q < 2; q++) scr(f > 0 ? [c + q * 1.45 - 0.68, z + 0.08, c + q * 1.45 + 0.68, z + 0.08] : [c + q * 1.45 + 0.68, z - 0.08, c + q * 1.45 - 0.68, z - 0.08], 0.75, 2.85, { kind: 'poster', ads: [['duchess', 'baritone', 'automat'][(i + (f < 0 ? 1 : 0)) % 3]], off: 0.02, rim: 0 }); }
        w[5].forEach(function (g) { k.box(g, z + f * 0.32, 8.4, 0.12, 0.12, h - 0.25, 'paDoor', { plain: true, under: true }); for (q = 0; q < 9; q++) k.box(g - 4 + q, z + f * 0.4, 0.09, 0.08, 0.12, h - 0.25, 'tsSteel', { plain: true }); k.box(g, z + f * 0.42, 9.4, 0.14, h - 0.35, h - 0.12, 'tsSteel', { plain: true, under: true }); k.box(g, z + f * 0.55, 1.1, 0.5, h + 0.25, h + 0.42, 'tsWarm', { under: true }); });
      });
    },
    detail: function (k) {
      // three strands of wire on slanting irons along both walls; a buzzer and a camera at each gate
      [[313.35, 1, -1052, -925, 5.42, [-1040, -977, -932]], [253.8, -1, -1031, -973, 3.62, [-1002]]].forEach(function (w) {
        var i, j; if (w[1] < 0) for (i = w[2] + 1; i < w[3]; i += 3.45) strut(k, [i, w[4], w[0]], [i, w[4] + 0.6, w[0] - w[1] * 0.4], 0.03, 'tsSteel'); if (w[1] < 0) for (j = 1; j < 4; j++) k.box((w[2] + w[3]) / 2, w[0] - w[1] * j * 0.133, w[3] - w[2], 0.025, w[4] + j * 0.2 - 0.012, w[4] + j * 0.2 + 0.012, 'tsSteel', { plain: true, under: true });
        w[5].forEach(function (g) { k.box(g + 5, w[0] + w[1] * 0.35, 0.22, 0.12, 1.2, 1.55, 'tsSteel'); k.box(g - 5, w[0] + w[1] * 0.6, 0.16, 0.5, w[4] - 0.7, w[4] - 0.52, 'tsDark', { under: true }); });
      });
    }
  });

  // ------------------------------------------------------------------ the knot of ramps by which the buses get from the terminal to the tunnel, over Ninth Avenue and 40th Street (traced from the State's aerial photograph)
  L.add('busRamps', { x: -690, z: 405, near: 260, high: 17, cut: [],
    shell: function (k) {
      // each: half its width, then x, height, z of its middle
      [[7.6, -534.5, 14, 340, -580, 13, 340, -620, 11.5, 340.4, -648, 10.5, 344, -666, 10, 354, -684, 9.5, 370, -705, 9, 388, -728, 8.4, 412, -750, 8, 430, -767, 7.8, 440, -785, 7.6, 443.6, -806, 7.6, 444.5, -870, 7.4, 444.5, -905, 6.2, 444.5, -950, 0.4, 444.5],
        [4.6, -534.5, 11.4, 353, -580, 10.8, 350.6, -620, 10, 351.6, -642, 9.2, 357.5, -661, 8.6, 368, -676, 8.2, 382, -697, 7.6, 402, -708, 6.8, 419, -718, 5.6, 437, -733, 4.1, 452, -752, 2.4, 460, -772, 0.8, 459, -786, 0.2, 455],
        [4.4, -534.5, 9.6, 372, -560, 9.2, 366, -590, 8.9, 364.4, -620, 8.6, 366, -644, 8.3, 373, -664, 8, 386, -683, 7.6, 402, -694, 7.2, 428, -700, 6.4, 443, -710, 5.4, 457, -725, 4.2, 466, -750, 2.6, 470, -778, 0.9, 469, -795, 0.2, 467],
        [4, -694, 7.2, 428, -694.5, 6.6, 443, -690, 5.8, 456, -679, 4.6, 465, -662, 3.2, 467.4, -640, 1.4, 467.4, -624, 0.2, 467.4]].forEach(function (R) {
        var h = R[0], n = (R.length - 1) / 3, P = [], i, run = 11; for (i = 0; i < n; i++) P.push([R[1 + i * 3], R[2 + i * 3] + 0.05, R[3 + i * 3]]);
        var N = P.map(function (p, i) { var a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; });
        for (i = 0; i + 1 < n; i++) {
          var p = P[i], q = P[i + 1], a = N[i], b = N[i + 1], V = function (e, m, s, y) { return [e[0] + m[0] * h * s, Math.max(0, e[1] + y), e[2] + m[1] * h * s]; }, l = Math.hypot(q[0] - p[0], q[2] - p[2]);
          k.quad(V(p, a, -1, 0), V(p, a, 1, 0), V(q, b, 1, 0), V(q, b, -1, 0), 'tsRoof', { plain: true, n: [0, 1, 0] }); if (q[1] > 1) k.quad(V(p, a, 1, -1.4), V(p, a, -1, -1.4), V(q, b, -1, -1.4), V(q, b, 1, -1.4), 'paConc', { plain: true, n: [0, -1, 0] });
          [-1, 1].forEach(function (s) { var o = [a[0] * s, 0, a[1] * s], w = s > 0 ? [V(q, b, s, -1.4), V(p, a, s, -1.4), V(p, a, s, 1), V(q, b, s, 1)] : [V(p, a, s, -1.4), V(q, b, s, -1.4), V(q, b, s, 1), V(p, a, s, 1)], u = 0.94 * s, v = s < 0 ? [V(q, b, u, 0), V(p, a, u, 0), V(p, a, u, 1), V(q, b, u, 1)] : [V(p, a, u, 0), V(q, b, u, 0), V(q, b, u, 1), V(p, a, u, 1)]; k.quad(w[0], w[1], w[2], w[3], 'paConc', { plain: true, n: o }); k.quad(v[0], v[1], v[2], v[3], 'paConc', { plain: true, n: [-o[0], 0, -o[2]] }); k.quad(V(p, a, s, 1), V(q, b, s, 1), V(q, b, u, 1), V(p, a, u, 1), 'paConc', { plain: true, n: [0, 1, 0] }); });
          for (var c = 0, m = Math.max(1, Math.round(l / 12)); c < m; c++) { var t = (c + 0.5) / m, y = p[1] + (q[1] - p[1]) * t; k.solid(p[0] + (q[0] - p[0]) * t, p[2] + (q[2] - p[2]) * t, l / m / 2, h, Math.max(0, y - 1.4), y + 0.3, Math.atan2(-(q[2] - p[2]), q[0] - p[0])); }
          for (; run < l; run += 21) { var t2 = run / l, x = p[0] + (q[0] - p[0]) * t2, z = p[2] + (q[2] - p[2]) * t2, y2 = p[1] + (q[1] - p[1]) * t2 - 1.4, yw = Math.atan2(-(q[2] - p[2]), q[0] - p[0]); if (y2 < 2.6 || x > -570 || z > 392 && z < 417 || x < -808 && x > -840) continue;
            k.box(x, z, 1.3, h * 1.8, y2 - 0.9, y2, 'paConc', { yaw: yw, under: true, plain: true }); [-0.55, 0.55].forEach(function (f) { var X = x + a[0] * h * f, Z = z + a[1] * h * f; k.box(X, Z, 1.1, 1.1, 0, y2 - 0.9, 'paConc', { yaw: yw, plain: true }); k.solid(X, Z, 0.55, 0.55, 0, y2, yw); }); }
          run -= l;
        }
      });
    }
  });
  // Close work of a few hundred triangles is not worth a mesh of its own (two or three draw calls each, all at once round the square): it belongs to the building
  fold(['oneTimes', 'shubertAlley', 'passage41', 'hotelsEighth', 'fourTimes', 'sevenTimes', 'recruiting', 'theatres45_2', 'theatres48']);
  late(L.list.filter(function (o) { return /^(theatre(s|Row)|lyceum|merrywick|redSteps|substation42|restaurantRow)/.test(o.id); }));
  halve(['fiveTimes', 'paramountPlaza'], 2);
})();
