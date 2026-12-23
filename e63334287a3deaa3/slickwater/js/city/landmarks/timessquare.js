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
  S('tsRoof', { kind: 0, tex: 'tar', wall: '#5c5a57' });
  S('tsBrick', { kind: 1, bay: 2.6, fh: 3.7, w: 1.25, h: 1.95, sill: 0.85, n: 1, dep: 0.25, px: 1, py: 2, fr: 0.06, tex: 'brickbuff', wall: '#b79f7e', mu: '#3c3a34', bl: 0.45, e: 1.0 });
  S('tsConc', { kind: 1, bay: 4.2, fh: 3.05, w: 4.1, h: 1.5, sill: 1.05, n: 3, mw: 0.08, dep: 0.5, px: 1, py: 1, fr: 0.05, tex: 'concrete', wall: '#a7a299', sp: '#a7a299', mu: '#4d4f50', bl: 0.5, e: 0.5, lit: 1 });
  S('tsConcP', { kind: 0, tex: 'concrete', wall: '#a7a299', jw: 3, jh: 3.05, rough: 0.85 });
  S('tsBrown', { kind: 1, bay: 1.55, fh: 3.8, w: 1.2, h: 2.3, sill: 0.9, n: 1, dep: 0.25, px: 1, py: 1, span: 1, tex: 'stucco', wall: '#59524b', sp: '#2f3031', mu: '#3a3a3a', gl: '#d8cbb6', f0: 0.2, bl: 0.2, e: 0.2, rough: 0.5 });
  S('tsBand', { kind: 1, bay: 1.5, fh: 3.9, w: 1.46, h: 1.9, sill: 1.2, n: 1, mw: 0.05, dep: 0.05, px: 1, py: 1, fr: 0.03, span: 1, tex: 'stucco', wall: '#8fb1b4', sp: '#5f8b90', mu: '#c3d0d2', gl: '#bfe4ea', f0: 0.36, bl: 0.12, e: 0, rough: 0.25, metal: 0.5, grit: 0.2, bn: 1, bh: 0.35 });
  S('tsLamp', { kind: 4, tex: 'stucco', wall: '#eef4ff', sp: '#d5dade', glow: 2.2, grit: 0 });
  S('tsWarm', { kind: 4, tex: 'stucco', wall: '#ffd9a0', sp: '#dccfb8', glow: 1.6, grit: 0 });
  S('tsRed', { kind: 4, tex: 'stucco', wall: '#d8222c', sp: '#b3141e', glow: 0.9, grit: 0, rough: 0.2 });
  S('tsLouvre', { kind: 2, bay: 3, fh: 0.5, h: 0.24, w: 1, mw: 0.12, tex: 'stucco', wall: '#8f9498', sp: '#4b5054', mu: '#a5aaad', metal: 0.5, rough: 0.5 });
  S('tsBall', { kind: 1, bay: 0.55, fh: 0.55, w: 0.5, h: 0.5, sill: 0.02, n: 1, dep: 0.02, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#dfe8f0', mu: '#dfe8f0', gl: '#e8f2ff', f0: 0.5, bl: 0, lit: 12, e: 0, metal: 0.8, rough: 0.2, grit: 0 });

  var scr = function (P, y0, y1, o) { return RP.Screens ? RP.Screens.add(P, y0, y1, o) : null; };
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

  // ------------------------------------------------------------------ One Times Square, with the ball on its pole
  L.add('oneTimes', { x: 20, z: 205, near: 320, high: 100, cut: [[17.7, 203.6, 3]],
    shell: function (k) {
      var A = [12.1, 223.0, 31.2, 223.2, 20.0, 180.5, 13.3, 180.4], B = [12.1, 223.0, 31.2, 223.2, 26.6, 205.6, 12.3, 205.4]; solid(k, [12, 205, 28, 223], 100); solid(k, [12.5, 180.5, 22, 205], 100);
      k.flood = LIT; shops(k, A, 9, ['lobby', 'news', 'kerb', 'tap'], { b: 10 }); k.prism(A, 9, 68, 'tsGlass', { top: 'tsRoof' }); k.flood = null; k.prism(B, 68, 102, 'tsGlass', { top: 'tsRoof' });
      // the wall of signs at its north end, wider than the building itself
      k.prism([22, 180.2, 22, 189, 24.6, 199, 24.6, 206, 11.2, 206, 11.2, 180.2], 12.6, 104.5, 'tsDark', { top: 'tsRoof' });
      k.prism([11.6, 223.5, 31.8, 223.7, 20.4, 180, 12.8, 179.9], 8.6, 12.6, 'tsDark', { top: 'tsDark' }); k.cap([11.6, 223.5, 31.8, 223.7, 20.4, 180, 12.8, 179.9], 8.6, 'tsDark', { down: true });
      var W = [22, 188.5, 22, 180.2, 11.2, 180.2, 11.2, 189.5], F = [22, 180.2, 11.2, 180.2];
      scr([31.8, 223.7, 20.4, 180, 12.8, 179.9, 11.6, 223.5], 9.0, 12.2, { kind: 'news', k: 1.2, off: 0.15 }); scr([11.6, 223.5, 31.8, 223.7], 9.0, 12.2, { kind: 'news', k: 1.2, off: 0.15 });
      scr(W, 13.6, 31.5, { ads: 'big', t: 8, k: 1.05 }); scr(W, 32.6, 45.5, { ads: 'shows', t: 9 }); scr(F, 46.6, 56.4, { ads: 'food', t: 7 }); scr(F, 57.4, 75.4, { ads: 'film', t: 10 }); scr(F, 76.4, 92.8, { ads: 'big2', t: 8 });
      scr(F, 99.2, 101.9, { kind: 'sign', s: '2027', k: 1.6, off: 0.5 }); scr(F, 93.6, 98.4, { kind: 'stocks', k: 1.1 });
      // two on its long sides
      scr([28.6, 214.2, 22.6, 191.2], 14, 30, { ads: 'shop', t: 9 }); scr([11.7, 193.0, 12.2, 219.0], 14, 32, { ads: 'big3', t: 8 }); scr([12.5, 223.1, 30.8, 223.3], 14, 26, { ads: 'town', t: 9 });
      // roof house, railings, the pole and the ball
      k.box(20.5, 214, 11, 14, 102, 106.5, 'tsLouvre', { top: 'tsRoof' }); k.box(17, 197, 10, 14, 104.5, 105.3, 'tsSteel');
      k.lathe(17, 199, [[1.1, 105.3], [0.75, 118], [0.45, 134], [0.28, 141.5]], 8, 'tsSteel');
      k.lathe(17, 199, [[0, 136.2], [1.0, 136.45], [1.6, 137.1], [1.86, 138], [1.6, 138.9], [1.0, 139.55], [0, 139.8]], 12, 'tsBall', { win: 11.55, flat: true });
      if (RP.Screens) RP.Screens.ball = [17, 138, 199];
    },
    detail: [function (k) {
      // steel behind the signs' edges, catwalks, the entrance to the lifts on Broadway, the subway's stair at its foot
      for (var y = 12.6; y < 100; y += 14.5) { k.box(16.6, 180.6, 11.8, 1.2, y - 0.12, y, 'tsSteel', { under: true }); }
      for (var i = 0; i < 4; i++) k.tube([[17 + (i & 1 ? 2.6 : -2.6), 105.3, 199 + (i & 2 ? 2.6 : -2.6)], [17, 124, 199]], 0.09, 5, 'tsSteel');
      k.lathe(17, 199, [[1.9, 134.6], [1.9, 134.8], [0.4, 134.8]], 12, 'tsSteel'); k.box(20.4, 221.7, 9, 5.4, 4.4, 4.7, 'tsSteel', { under: true });
    }]
  });

  // ------------------------------------------------------------------ 4 Times Square: the drum of a screen on its corner, four great signs and a mast on top
  L.add('fourTimes', { x: 86, z: 191, near: 300, high: 200, cut: [[89, 193.4, 4]],
    shell: function (k) {
      var G = [94.7, 222.5, 94.8, 220, 123.9, 220.2, 124.2, 161.5, 57.5, 161.9].concat(arc(57.6, 170.5, 8.6, -10, -104, 5), [62.4, 216.8, 65.9, 220.1, 71.2, 222.2]);
      solid(k, [66, 162, 124, 221], 200); solid(k, [50, 163, 66, 200], 45);
      k.flood = LIT; shops(k, G, 7, ['hush', 'lobby', 'coffee', 'gloss', 'nimbus', 'slurp', 'stiff', 'bank']); k.prism(G, 7, 43.3, 'tsGreen', { top: 'tsRoof' });
      k.prism([60.7, 194.1, 65.7, 194.2, 65.6, 203.2, 70.6, 203.3, 70.7, 209.3, 73, 213.2, 77.5, 215.7, 86.3, 215.9, 86.3, 220, 123.9, 220.2, 124.2, 165, 60.9, 163.8], 43.3, 76, 'tsGreen', { top: 'tsRoof' }); k.flood = null;
      var T1 = [65.6, 203.2, 70.6, 203.3, 71, 210, 74.1, 214.2, 78.2, 215.8, 86.3, 215.9, 86.3, 220, 123.9, 220.2, 124.1, 171, 114.4, 167.4, 65.8, 167.1], T2 = [70.8, 170.6, 70.6, 208.6, 73.5, 213.7, 77.5, 215.7, 86.3, 215.9, 86.3, 220, 123.9, 220.2, 124.1, 183.3, 120.7, 170.9];
      // glass toward the square, stone toward 42nd Street and the east
      var side = function (i, x0, z0, x1, z1) { return Math.min(x0, x1) > 78 ? { s: 'tsStone' } : null; };
      k.prism(T1, 76, 116.3, 'tsGreen', { each: side, top: 'tsRoof' }); k.prism(T2, 116.3, 180, 'tsGreen', { each: side, top: 'tsRoof' });
      k.prism([71, 182.9, 71.1, 204.2, 77.2, 212.8, 85, 215.5, 105.7, 215.6, 115.7, 211.6, 120.2, 203.8, 120.1, 182.6, 114.1, 174.2, 106, 171.6, 85.2, 171.5, 75.7, 174.9], 180, 202, 'tsGreen', { top: 'tsRoof' });
      // the four signs' frame and the mast
      k.prism([80, 178, 80, 209, 111, 209, 111, 178], 202, 204.5, 'tsSteel', { top: 'tsRoof' }); k.prism([84, 182, 84, 205, 107, 205, 107, 182], 204.5, 226, 'tsLouvre', { top: 'tsRoof' });
      [[107.6, 181.4, 83.4, 181.4], [83.4, 181.4, 83.4, 205.6], [83.4, 205.6, 107.6, 205.6], [107.6, 205.6, 107.6, 181.4]].forEach(function (f) { scr(f, 206, 224.5, { ads: ['kerb'], kind: 'poster', k: 1.5, off: 0.6, rim: 0.5 }); });
      k.lathe(95.5, 193.4, [[5, 226], [3.6, 247], [2.1, 249], [1.9, 290], [1.1, 291], [0.8, 326], [0.25, 327], [0.2, 341.7]], 8, 'tsLouvre', { win: 24 });
      // the drum: one screen seven floors high, with the windows left dark in rows
      scr(arc(57.6, 170.5, 8.9, 14, -108, 10), 8.5, 42.5, { round: true, ads: ['news', 'fizz', 'nimbus', 'express', 'goat', 'band', 'air', 'gus'], t: 9, off: 0.35, k: 1.1 });
      scr(arc(57.6, 170.5, 8.9, 14, -108, 10), 6.6, 8.3, { round: true, kind: 'stocks', off: 0.4 });
      scr([49.8, 175.8, 57.9, 202.0], 14, 26, { ads: 'shop', t: 8 }); scr([58.6, 204.6, 62.2, 216.4], 9, 34, { ads: 'film', t: 9 }); scr([100, 161.6, 70, 161.8], 9, 21, { ads: 'calm', t: 10 });
      scr([72.5, 222.4, 93.5, 222.4], 9, 22, { ads: 'food', t: 8 });
    },
    detail: function (k) { k.box(83, 223.6, 21, 3, 5.2, 5.6, 'tsSteel', { under: true }); for (var x = 74; x < 93; x += 3.2) k.box(x, 223.6, 0.12, 2.8, 4.9, 5.2, 'tsLamp', { plain: true }); for (var a = 0; a < 4; a++) { var s = a & 1 ? 1 : -1, t = a & 2 ? 1 : -1; k.tube([[95.5 + s * 11, 226, 193.4 + t * 11], [95.5 + s * 2, 247, 193.4 + t * 2]], 0.22, 5, 'tsSteel'); } }
  });

  // ------------------------------------------------------------------ 3 Times Square: a glass wedge rising to a blade over the round corner on 42nd Street
  L.add('threeTimes', { x: -40, z: 190, near: 280, high: 150, cut: [[-34.4, 202.9, 4]],
    shell: function (k) {
      var C = arc(-29, 212, 11.1, 180, 62, 6), P = [-20.2, 202.4, -20.2, 179.4, -17.1, 179.2, -17.1, 164.8, -20.5, 161.6, -62.5, 161.5, -62.6, 163.9, -67.2, 163.9, -67.3, 192.3, -56.9, 192.4, -56.9, 218.8, -39.1, 218.9].concat(C);
      solid(k, [-57, 162, -19, 219], 130); solid(k, [-67, 164, -56, 192], 36);
      k.flood = LIT; shops(k, P, 7, ['goat', 'toys', 'lobby', 'donut', 'sublet', 'fizz', 'kerb', 'oops']); k.prism(P, 7, 36.6, 'tsGlass', { top: 'tsRoof' }); k.flood = null;
      k.prism([-67.2, 163.9, -67.3, 192.3, -56.9, 192.4, -56.9, 218.8, -32.1, 218.2, -26.1, 221.7, -17.9, 207.7, -20.2, 202.4, -20.2, 179.4, -18.8, 170, -26.7, 163.8], 36.6, 86.3, 'tsStone', { top: 'tsRoof', each: function (i, x0, z0, x1, z1) { return Math.max(x0, x1) > -33 && Math.max(z0, z1) > 165 ? { s: 'tsBlue' } : null; } });
      k.prism([-56.8, 163.8, -56.8, 199.2, -53.2, 218.8, -32.1, 218.2, -26.1, 221.7, -17.9, 207.7, -20.2, 202.4, -20.2, 179.4, -18.8, 170, -26.7, 163.8], 86.3, 131.3, 'tsStone', { top: 'tsRoof', each: function (i, x0, z0, x1, z1) { return Math.max(x0, x1) > -33 ? { s: 'tsBlue' } : null; } });
      k.prism([-54.1, 205.7, -26.1, 221.7, -17.9, 207.7, -20.2, 202.4, -20.2, 179.4, -18.8, 170, -25, 170, -25.2, 203.3], 131.3, 146, 'tsBlue', { top: 'tsRoof' });
      k.prism([-35.2, 207.7, -30.5, 219.1, -26.1, 221.7, -17.9, 207.7, -18.8, 204.8, -35.1, 201.2], 146, 166.8, 'tsBlue', { top: 'tsRoof' }); k.tube([[-24, 166, 210], [-24, 178, 210]], 0.2, 6, 'tsSteel'); plant(k, -42, 192, 14, 16, 131.3, 6);
      scr(arc(-29, 212, 11.2, 184, 62, 10), 8, 31, { round: true, ads: 'film', t: 9, k: 1.05 }); scr(arc(-29, 212, 11.2, 184, 62, 10), 32, 34.6, { round: true, kind: 'news' });
      scr([-20.1, 201.6, -20.1, 180], 9, 29, { ads: 'big2', t: 8 }); scr([-17, 179, -17, 165, -20.4, 161.6, -31, 161.6], 9, 35, { ads: 'big3', t: 7.5 }); scr([-56.5, 219, -40.5, 219], 8, 20, { ads: 'shop', t: 8 });
    }
  });

  // ------------------------------------------------------------------ 5 Times Square: green glass cut at odd angles, 42nd Street
  L.add('fiveTimes', { x: -41, z: 277, near: 260, high: 150, cut: [[-41.3, 277.3, 4]],
    shell: function (k) {
      var P = [-63.9, 258.8, -63.9, 283.5, -55.2, 283.6, -55.1, 313.1, -19, 313, -19.1, 254.2, -38.5, 257, -38.6, 253.7, -54.8, 253.7, -54.8, 258.8]; solid(k, [-55, 254, -19, 313], 160); solid(k, [-64, 259, -55, 283], 100);
      k.flood = LIT; shops(k, P, 7.5, ['burger', 'gloss', 'lobby', 'huff', 'hush', 'jersey', 'coffee', 'stiff']); k.prism(P, 7.5, 37.5, 'tsGreen', { top: 'tsRoof' }); k.flood = null;
      k.prism([-62.8, 258.8, -59.9, 283.5, -55.2, 283.6, -55.1, 313.1, -19, 313, -19.1, 254.2, -38.5, 257, -38.6, 253.7, -54.8, 253.7, -54.8, 258.8], 37.5, 106, 'tsGreen', { top: 'tsRoof' });
      k.prism([-62.8, 258.8, -59.9, 283.5, -55.2, 283.6, -55.1, 313.1, -21.4, 309.7, -19.1, 254.2, -38.5, 257, -38.6, 253.7, -54.8, 253.7, -54.8, 258.8], 106, 142, 'tsGreen', { top: 'tsRoof' });
      k.prism([-55.1, 313.1, -21.4, 309.7, -19.1, 254.2, -38.5, 257, -38.6, 253.7, -54.8, 253.7], 142, 159, 'tsGreen', { top: 'tsRoof' }); k.prism([-46.8, 312.3, -21.4, 309.7, -19.1, 254.2, -28.7, 255.5, -29.6, 280.6, -44.7, 280.5], 159, 171.5, 'tsGreen', { top: 'tsRoof' });
      // the great slanting edge that catches the light, from the street to the top
      k.poly([[-38.55, 37.5, 256.9], [-38.55, 159, 256.9], [-30, 159, 255.4]], 'tsWhite'); k.box(-25, 285, 2, 40, 171.5, 172, 'tsSteel');
      scr([-19, 312, -19, 283], 9, 21, { ads: 'food', t: 8 }); scr([-19, 281.5, -19.05, 254.3, -37.6, 256.8], 9, 33, { ads: 'big', t: 8.5 }); scr([-39.4, 253.6, -54.4, 253.6], 9, 24, { ads: 'shows', t: 8 }); scr([-19, 281.5, -19.05, 254.3, -37.6, 256.8], 34, 36, { kind: 'stocks' });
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
  S('tsBrickP', { kind: 0, jw: 0, jh: 0 }, 'tsBrick'); S('tsPara', { kind: 1, bay: 4.6, fh: 6.2, w: 3.4, h: 4.7, sill: 0.4, n: 2, mw: 0.14, dep: 0.35, px: 1, py: 2, fr: 0.08, tex: 'stone', wall: '#b9ab92', mu: '#6b5a34', bl: 0, lit: 5, jh: 0.8, jw: 1.4, e: 0.7 });
  L.add('paramount', { x: -48, z: 112, near: 300, high: 120, cut: [[-37.7, 110.3, 4]],
    shell: function (k) {
      var P = [-80.3, 81.8, -80.3, 93.7, -75.5, 93.9, -77.1, 110.2, -77.1, 132.5, -80.2, 132.6, -80.2, 143, -17.5, 142.9, -17.6, 81.7]; solid(k, [-80, 82, -17.5, 143], 47); solid(k, [-47, 84, -20, 141], 80);
      k.flood = LIT; k.prism(P, 0, 7.4, 'tsPara'); shops(k, [-17.4, 100, -17.5, 82, -80, 82], 5.6, ['huff', 'coffee', 'sale', 'toys', 'slurp'], { open: true }); shops(k, [-79, 143, -17.4, 142.9, -17.4, 119], 5.6, ['burger', 'hush', 'jersey', 'sublet', 'tap', 'fluff'], { open: true }); k.prism(P, 7.4, 31.7, 'tsBrick', { v0: 8.2 });
      k.flood = null; k.prism([-73.5, 81.8, -73.4, 84.3, -70.9, 84.4, -70.8, 92, -80.3, 93.7, -75.5, 93.9, -77.1, 110.2, -77.1, 132.5, -80.2, 132.6, -80.2, 143, -17.5, 142.9, -17.6, 81.7, -47, 81.8, -47, 91.9, -70, 92], 31.7, 47.6, 'tsBrick', { top: 'tsRoof' });
      // the steps, one behind another on three sides, each with its white coping; an unlit back toward the west
      var G = ['#ffd9a0', 1.1, 0.12, 0, 0, 0.7], T = [[-47, 81.8, -17.6, 142.9, 47.6, 62.4], [-47, 84, -19.6, 141, 62.4, 69.8], [-46.9, 86.7, -22.4, 138.4, 69.8, 81], [-46.9, 88.6, -24, 136.3, 81, 88], [-44.7, 91.4, -25.8, 133.2, 88, 94.4], [-35.7, 95.9, -25.9, 128.8, 94.4, 105.4], [-35.7, 98, -25.9, 126.7, 105.4, 108.5]];
      T.forEach(function (t, i) { G[3] = t[4]; G[4] = t[5] + 2; k.flood = i > 1 ? ['#ffd9a0', 1.0, 0.1, t[4], t[5] + 2, 0.7] : null; var R = [t[0], t[1], t[2], t[1], t[2], t[3], t[0], t[3]]; k.prism(R, t[4], t[5], 'tsBrick', { top: 'tsRoof' }); k.cornice(R, t[5] - 0.5, [[0, 0], [0.18, 0.05], [0.18, 0.75], [-0.4, 0.75]], 'lime'); });
      // the clocks: a square head with a face on every side, then the globe
      k.flood = ['#ffe2b0', 1.2, 0.5, 108, 130, 0.7]; k.prism([-35.4, 100.8, -26.4, 100.8, -26.4, 124.2, -35.4, 124.2], 108.5, 112, 'tsBrickP', { top: 'tsRoof' });
      k.prism([-36, 107.4, -25.4, 107.4, -25.4, 118, -36, 118], 112, 123.4, 'lime', { top: 'tsRoof' }); k.cornice([-36, 107.4, -25.4, 107.4, -25.4, 118, -36, 118], 122.4, [[0, 0], [0.5, 0.4], [0.5, 1], [-0.4, 1.2]], 'lime');
      [[-25.3, 112.7, Math.PI / 2], [-36.1, 112.7, -Math.PI / 2], [-30.7, 118.1, 0], [-30.7, 107.3, Math.PI]].forEach(function (f) { k.at(f[0], f[1], f[2]); k.flood = null; k.poly(ring(0, 117.4, 0.12, 3.9, 20), 'clockface'); for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; k.poly(bar(Math.sin(a) * 3.05, 117.4 + Math.cos(a) * 3.05, a, 0.22, i % 3 ? 0.5 : 0.9, 0.2), 'tsDark'); } k.poly(bar(Math.sin(5.25) * 1.1, 117.4 + Math.cos(5.25) * 1.1, 5.25, 0.3, 2.6, 0.24), 'tsDark'); k.poly(bar(Math.sin(1.05) * 1.5, 117.4 + Math.cos(1.05) * 1.5, 1.05, 0.2, 3.6, 0.26), 'tsDark'); }); k.at();
      k.flood = ['#ffe2b0', 1, 0.6, 123, 135, 0.7]; k.lathe(-30.7, 112.7, [[3.6, 123.6], [3.2, 125], [2.4, 125.6], [2.2, 126.4]], 8, 'lime', { flat: true }); k.flood = null; k.lathe(-30.7, 112.7, [[0, 126.2], [1.7, 126.8], [2.8, 128.2], [3.2, 130], [2.8, 131.8], [1.7, 133.2], [0, 133.8]], 14, 'tsWarm'); k.flagpole(-30.7, 133.7, 112.7, 8);
      plant(k, -62, 118, 12, 14, 47.6, 5);
      // the marquee over Broadway, its bow, and the theatre's name in lights
      var M = [-17.4, 118, -13.2, 116.8, -11.6, 113.6, -11.2, 109.5, -11.6, 105.4, -13.2, 102.2, -17.4, 101]; k.prism(M.concat([-17.4, 101]), 5.6, 8.6, 'tsDark', { top: 'tsRoof' }); k.cap(M, 5.6, 'tsWarm', { down: true });
      scr(M, 5.7, 8.5, { kind: 'bulbs', c: '#5a0a12', b: 0.32, round: true, off: 0.12 }); scr([-11.55, 113.4, -11.15, 109.5, -11.55, 105.6], 6.1, 8.1, { kind: 'sign', s: 'PARAMOUR', off: 0.3, k: 1.3 });
      k.prism([-17.5, 119.5, -14.6, 119.5, -14.6, 99.5, -17.5, 99.5], 8.6, 9.2, 'bronze', { top: 'bronze' }); scr([-17.4, 117.6, -17.4, 101.4], 9.6, 21, { ads: 'film', t: 9 });
      scr([-17.3, 98.6, -17.4, 82.4], 8.4, 26, { ads: 'food', t: 8 }); scr([-17.3, 142.4, -17.3, 121], 8.4, 24, { ads: 'shop', t: 8.5 }); scr([-38, 142.9, -18.2, 142.9], 8.4, 22, { ads: 'big3', t: 9 });
    },
    detail: function (k) { for (var z = 85; z < 141; z += 4.6) if (z < 99 || z > 120) k.box(-17.1, z, 0.9, 0.5, 0.15, 7.2, 'lime', { plain: true }); k.cornice([-17.4, 142.9, -17.6, 81.7], 7.2, [[0, 0], [0.4, 0.2], [0.5, 0.7], [0, 0.8]], 'lime', { open: true }); }
  });
  function ring(x, y, z, r, n) { var P = [], i; for (i = 0; i < n; i++) { var a = i * 2 * Math.PI / n; P.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]); } return P; }
  function bar(x, y, a, w, l, z) { var s = Math.sin(a), c = Math.cos(a); return [[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l / 2], [-w / 2, l / 2]].map(function (p) { return [x + p[0] * c + p[1] * s, y - p[0] * s + p[1] * c, z]; }); }

  // ------------------------------------------------------------------ One Astor Plaza (1515 Broadway): a brown slab whose corners run up into fins
  L.add('broadway1515', { x: -67, z: 32, near: 280, high: 180, cut: [[-67.2, 32.4, 4]],
    shell: function (k) {
      var B = [-105.6, 7, -25.4, 2.5, -24.3, 10.5, -17.5, 8.1, -17.2, 57.6, -24.1, 55.7, -25.1, 63.5, -108.6, 60.5], T = [-105.5, 8.6, -98, 8.6, -93.9, 10.1, -70.6, 9.9, -56.9, 9.9, -56.9, 18.1, -59.7, 22, -59.6, 43.8, -55.2, 48, -55.2, 57.4, -69.2, 57.3, -95.3, 57.5, -105.6, 57.5]; solid(k, [-106, 5, -25, 62], 40); solid(k, [-25, 9, -17.5, 57], 30);
      k.flood = LIT; shops(k, B, 8, ['nimbus', 'lobby', 'jelly', 'stiff', 'fluff', 'donut', 'sale', 'air']); k.prism(B, 8, 30.5, 'tsBrown', { top: 'tsRoof' }); k.prism([-105.6, 7, -25.4, 2.5, -31.4, 4.1, -31.2, 43.2, -36.8, 59.9, -108.6, 60.5], 30.5, 36, 'tsConcP', { top: 'tsRoof' }); k.flood = null;
      k.prism(T, 36, 205, 'tsBrown', { top: 'tsRoof' });
      // stone piers up the edges of the slab, and the four pairs of fins that lean out over the corners
      [[-56.4, 12.5, 1], [-56.4, 53.5, 1], [-106.2, 12.5, -1], [-106.2, 53.5, -1]].forEach(function (c) { k.box(c[0], c[1], 2.4, 5.4, 30, 205, 'tsConcP', { top: 'tsRoof' }); var x = c[0], q = c[2], z0 = c[1] - 2.7, z1 = c[1] + 2.7; [z0, z1 - 0.9].forEach(function (z) { k.box(x + q * 0.9, z + 0.45, 4.2, 0.9, 188, 213.3, 'tsConcP', { top: 'tsConcP' }); }); });
      [[-100, 8.2, -1], [-62, 8.2, -1], [-100, 58, 1], [-62, 58, 1]].forEach(function (c) { k.box(c[0], c[1], 6, 1.8, 30, 205, 'tsConcP', { top: 'tsRoof' }); [-2.6, 2.6].forEach(function (d) { k.box(c[0] + d, c[1] + c[2] * 0.8, 0.9, 3.6, 188, 213.3, 'tsConcP', { top: 'tsConcP' }); }); });
      plant(k, -82, 33, 30, 26, 205, 5);
      // the screens: a band down the whole front on Broadway, round both its corners, words running under it, a great one above
      var F = [-32, 63.2, -25.1, 63.5, -24.1, 57.9, -17.1, 57.7, -17.4, 8.0, -25.2, 4.6, -34, 3.0]; scr([-24, 57.8, -17.1, 57.7, -17.4, 8.0, -24.4, 6.4], 9.2, 26, { ads: ['express', 'nimbus', 'pigeon', 'plunk', 'band', 'rent', 'news', 'tide'], t: 10, k: 1.05 });
      scr([-24, 57.8, -17.1, 57.7, -17.4, 8.0, -24.4, 6.4], 26.8, 29.4, { kind: 'news' }); scr([-31, 43, -31.2, 5], 31.2, 46, { ads: 'shows', t: 9 }); scr([-30, 3, -56, 4.4], 9, 22, { ads: 'shows', t: 9 }); scr([-58, 61.6, -27, 63.4], 9, 22, { ads: 'film', t: 9 }); void F;
      // its theatre's canopy on 44th Street
      k.box(-52, 66.4, 26, 5.6, 5.2, 7.4, 'tsDark', { top: 'tsRoof', under: true }); scr([-65, 63.7, -65, 69.2, -39, 69.2, -39, 63.7], 5.3, 7.3, { kind: 'bulbs', c: '#101a30', off: 0.1 }); scr([-61, 69.2, -43, 69.2], 5.4, 7.2, { kind: 'sign', s: 'w:moose', off: 0.2 });
    }
  });

  // ------------------------------------------------------------------ the Marquis: two concrete slabs bridged over a drum of lifts, above a screen as long as the block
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
      k.prism([-42.3, -63.1, -42.3, -30.1, -120.7, -30.1, -120.7, -62.4], 38.5, 51.4, 'tsGlass', { top: 'tsRoof' }); k.prism([-48.4, -63.1, -48.4, -30.1, -120.7, -30.1, -120.7, -62.4], 51.4, 64, 'tsGlass', { top: 'tsRoof' }); k.prism([-68.2, -63.1, -68.2, -30.1, -120.7, -30.1, -120.7, -62.4], 64, 148.1, 'tsGlass', { top: 'tsRoof' });
      k.prism([-120.7, -65.5, -112, -65.5, -112, -63.6, -77.6, -63.6, -77.5, -29, -112, -28.9, -112, -27.3, -120.6, -27.3, -128, -39.9, -128.1, -52.7], 150.6, 156, 'tsConcP', { top: 'tsRoof' }); k.prism([-112.2, -63.6, -77.7, -63.6, -77.5, -29.1, -112, -28.9], 156, 168.3, 'tsBrown', { top: 'tsRoof' });
      k.lathe(-99, -46.5, [[10.2, 168.3], [10.2, 175], [9.4, 175.9]], 20, 'tsGlass', { win: 64 }); k.cap(arc(-99, -46.5, 9.4, 0, 342, 19), 175.9, 'tsRoof');
      // the drum in front
      k.flood = LIT; k.lathe(-39.2, -46.4, [[10.8, 0], [10.8, 42.4]], 22, 'tsConc', { win: 67.2 }); k.cap(arc(-39.2, -46.4, 10.8, 0, 344, 21), 42.4, 'tsRoof'); k.flood = null;
      var F = [-25.8, -16.3, -28.6, -30.1].concat(arc(-39.2, -46.4, 11.2, 108, 74, 4), [-33.9, -63.2, -36.8, -75.2]); scr([-25.8, -16.3, -28.6, -30.1, -28.0, -46, -30.4, -56, -33.9, -63.2, -36.8, -75.2], 9.6, 33, { ads: ['nimbus', 'tide', 'fizz', 'air', 'express', 'kerb', 'goat', 'car'], t: 11, k: 1.1, off: 0.9, rim: 0.6, face: [0.5, 0.62] }); void F;
      scr([-25.8, -16.3, -28.6, -30.1, -28.0, -46, -30.4, -56, -33.9, -63.2, -36.8, -75.2], 34, 36.4, { kind: 'news', off: 0.9 }); scr([-30.3, -18.4, -30.3, -29.8], 42, 74, { ads: 'shows', t: 9 }); scr([-39.1, -63.4, -39.1, -75.2], 42, 74, { ads: 'big3', t: 9.5 });
      // canopies of the hotel and its theatre
      k.box(-26, -23, 4, 9, 4.8, 5.8, 'tsDark', { top: 'tsRoof', under: true }); scr([-23.9, -18.6, -23.9, -27.4], 4.9, 5.7, { kind: 'bulbs', c: '#3a2a10', b: 0.24, off: 0.06 }); scr([-35.6, -70.0, -33.9, -63.4], 5.4, 8, { kind: 'sign', s: 'w:gold', off: 1.2 });
    }
  });

  // ------------------------------------------------------------------ 1540 Broadway: glass turned against itself, a prow and a spire
  L.add('broadway1540', { x: 48, z: -42, near: 260, high: 150, cut: [[48.5, -41.9, 4]],
    shell: function (k) {
      var B = [12.6, -70.1, 13.3, -15.6, 69.9, -16.3, 69.5, -46, 80.4, -46.3, 80, -77, 44.1, -76.5, 44.1, -70.5]; solid(k, [13, -70, 80, -16], 20); solid(k, [32, -70, 80, -23], 160);
      k.flood = LIT; shops(k, B, 7.6, ['jelly', 'kerb', 'plunk', 'maybe', 'lobby', 'coffee', 'huff', 'stiff']); k.prism(B, 7.6, 18.5, 'tsBlue', { top: 'tsRoof' }); k.flood = null;
      k.prism([32.2, -57.3, 27.2, -40.4, 32.2, -23.1, 69.8, -23.1, 69.5, -46, 80.4, -46.3, 80.1, -69.7, 36.9, -69.6, 37.1, -57.4], 18.5, 131.9, 'tsBlue', { top: 'tsRoof' }); k.prism([32.2, -57.3, 28.4, -40.4, 32.2, -23.1, 69.8, -23.1, 69.3, -56.6, 41.1, -56.1], 131.9, 167.8, 'tsBlue', { top: 'tsRoof' });
      k.prism([40.8, -56.1, 40.9, -24.1, 69.8, -24.1, 69.3, -56.6], 167.8, 176, 'tsLouvre', { top: 'tsRoof' }); k.prism([31.5, -47.7, 31.5, -34.9, 40.8, -34.9, 40.9, -47.8], 167.8, 183, 'tsGreen', { top: 'tsRoof' }); k.lathe(33.5, -41, [[2.2, 183], [1.2, 192], [0.5, 206], [0.12, 223]], 8, 'tsSteel');
      // the green slab that cuts through the blue one
      k.prism([46, -22.4, 58, -22.4, 58, -14.9, 46, -14.9], 18.5, 116, 'tsGreen', { top: 'tsRoof' });
      scr([12.4, -69.8, 12.9, -45.5], 8, 31, { ads: ['toys', 'moose', 'donut', 'plunk', 'jelly', 'fizz', 'jersey', 'maybe'], t: 8 }); scr([12.95, -44, 13.2, -16, 30, -15.6], 8, 26, { ads: 'big2', t: 8 }); scr([12.95, -44, 13.2, -16, 30, -15.6], 26.8, 28.8, { kind: 'stocks' });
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
      k.box(58, -160, 14, 5, 4.8, 7.2, 'tsDark', { top: 'tsRoof', under: true }); scr([65, -157.6, 65, -162.5, 51, -162.5, 51, -157.6], 4.9, 7.1, { kind: 'bulbs', c: '#5a0a12', off: 0.08 }); scr([64, -162.5, 52, -162.5], 5.1, 6.9, { kind: 'sign', s: 'PALACE', off: 0.2 }); k.box(67.4, -160.4, 0.5, 2.6, 8, 24, 'tsDark'); scr([67.7, -159.1, 67.7, -161.7], 8.2, 23.8, { kind: 'sign', s: 't:PALACE', off: 0.08, rim: 0 }); scr([67.1, -161.7, 67.1, -159.1], 8.2, 23.8, { kind: 'sign', s: 't:PALACE', off: 0.08, rim: 0 });
    }
  });

  // ------------------------------------------------------------------ 1585 Broadway: green and blue glass, three lines of stock prices round its foot
  L.add('broadway1585', { x: -97, z: -206, near: 280, high: 180, cut: [[-96.7, -205.7, 4]],
    shell: function (k) {
      var B = [-146.7, -235.6, -146.7, -175.1, -72.3, -175.2, -67.8, -176.6, -65, -179.4, -64.8, -184.4, -75.1, -226.6, -77.4, -232.5, -82.8, -235.7]; solid(k, [-147, -235, -82, -175], 200); solid(k, [-82, -226, -68, -176], 38);
      k.flood = LIT; shops(k, B, 8.6, ['lobby', 'bank', 'lobby', 'lobby', 'coffee'], { b: 10 }); k.prism(B, 8.6, 19.3, 'tsBand', { top: 'tsRoof' }); k.prism([-146.7, -231.4, -146.7, -179.3, -72.3, -179.3, -71.1, -183.8, -81.4, -227, -82.8, -231.5], 19.3, 38.4, 'tsBand', { top: 'tsRoof' }); k.flood = null;
      k.prism([-101.2, -226.7, -91.9, -226.7, -88.5, -216.3, -87.3, -205.4, -88.9, -192.8, -91.9, -184.1, -101.2, -184.1], 38.4, 54.7, 'tsBand', { top: 'tsRoof' }); k.prism([-146.7, -231.4, -146.7, -179.3, -101.2, -179.3, -101.2, -231.5], 38.4, 180.2, 'tsBand', { top: 'tsRoof' });
      k.prism([-142.4, -226.8, -142.4, -183.9, -133.4, -183.9, -133.3, -179.3, -114.8, -179.3, -114.8, -183.9, -105.8, -183.9, -105.8, -226.8, -114.9, -231.5, -133.4, -231.4], 180.2, 192.2, 'tsBand', { top: 'tsRoof' }); k.prism([-142.4, -217.6, -142.4, -193, -133.4, -193, -133.3, -183.9, -114.8, -183.9, -114.8, -193, -105.8, -193.1, -105.9, -217.6, -114.8, -217.7, -114.9, -226.8, -133.4, -226.8], 192.2, 201.5, 'tsLouvre', { top: 'tsRoof' }); k.prism([-133.4, -217.6, -133.3, -193, -114.8, -193, -114.9, -217.6], 201.5, 209.4, 'tsLouvre', { top: 'tsRoof' });
      var F = [-100, -175.1, -72.3, -175.2, -67.8, -176.6, -65, -179.4, -64.8, -184.4, -75.1, -226.6, -77.4, -232.5]; scr(F, 11, 12.7, { kind: 'stocks', k: 1.1 }); scr(F, 13.3, 15, { kind: 'news', k: 1.1 }); scr(F, 15.6, 18.4, { kind: 'stocks', k: 1.1 });
      scr([-71, -183.6, -81.3, -226.8], 20.5, 37.5, { ads: ['news', 'hale', 'bank', 'air', 'car', 'tardy', 'ny', 'jersey'], t: 10 });
    }
  });

  // ------------------------------------------------------------------ the hotel at 47th Street: a dark tower behind the brightest corner of all
  L.add('seventh701', { x: 39, z: -191, near: 280, high: 120, cut: [[39.4, -190.8, 4]],
    shell: function (k) {
      var B = [11.8, -173.5, 53.4, -173.5, 62.1, -175.1, 62.1, -205.5, 11.8, -205.5]; solid(k, [12, -205, 62, -174], 136);
      k.flood = LIT; shops(k, B, 6, ['burger', 'lobby', 'goat', 'stiff', 'nimbus', 'donut', 'oops', 'toys']); k.prism(B, 6, 38.9, 'tsDark', { top: 'tsRoof' }); k.flood = null; k.prism([15, -178, 57, -178, 57, -203, 15, -203], 38.9, 132, 'tsGlass', { top: 'tsRoof' }); k.prism([15, -178, 57, -178, 57, -203, 15, -203], 132, 138, 'tsLouvre', { top: 'tsRoof' }); plant(k, 40, -190, 18, 12, 138, 4);
      k.box(35, -176, 40, 3.6, 38.9, 41, 'tsConcP', { top: 'gravel' });
      var F = [11.6, -205.2, 11.6, -173.3, 53.2, -173.3]; scr(F, 6.6, 37.4, { ads: ['tide', 'fizz', 'express', 'band', 'kerb', 'nimbus', 'hush', 'moose'], t: 10, k: 1.1, off: 0.5, rim: 0.5 }); scr(F, 37.6, 39, { kind: 'glow', c: '#ffffff', off: 0.5 });
    }
  });

  // ------------------------------------------------------------------ the west side of Duffy Square, 46th to 47th Street
  S('tsOld', { kind: 1, bay: 3.2, fh: 3.8, w: 1.5, h: 2.1, sill: 0.8, n: 1, dep: 0.25, px: 1, py: 2, fr: 0.06, tex: 'stucco', wall: '#a49a8c', mu: '#4b463e', bl: 0.4, e: 0.6 });
  S('tsGranite', { kind: 0, tex: 'stone', wall: '#8d8a86', jw: 1.6, jh: 0, rough: 0.35 }); S('tsBronze', { kind: 0, tex: 'stucco', wall: '#4c4a3a', metal: 0.55, rough: 0.45, grit: 0.5 }); S('tsGreenStone', { kind: 0, tex: 'stucco', wall: '#5f6d5f', rough: 0.4 });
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
  L.add('duffyEast', { x: 40, z: -110, near: 260, high: 70, cut: [[21, -97.7, 3], [43.8, -111.8, 3]],
    shell: function (k) {
      var A = [11.1, -101.6, 14.4, -95.8, 37.5, -95.8, 37.5, -107.8, 13.2, -107.8], B = [12.4, -126.4, 12.4, -107.8, 37.4, -107.8, 37.5, -95.8, 67.5, -95.8, 67.5, -126.4], C = [14.3, -126.4, 14.4, -107.8, 37.4, -107.8, 37.5, -96.6, 67, -96.6, 67.5, -126.4]; solid(k, [12, -126, 67, -96], 60);
      k.flood = LIT; k.prism(B, 0, 31.3, 'tsBrick', { top: 'tsRoof' }); k.flood = null; k.prism(C, 31.3, 56.9, 'tsBrick', { top: 'tsRoof' }); k.prism([14.3, -126.4, 14.4, -107.8, 37.5, -107.8, 40.6, -111.4, 40.1, -126.4], 56.9, 72, 'tsBrick', { top: 'tsRoof' });
      // the shoemaker's: limestone, four niches on 46th Street, his promise carved along the top
      k.flood = WARM; k.prism(A, 0, 17, 'lime', { top: 'tsRoof' }); k.cornice(A, 16, [[0, 0], [0.5, 0.3], [0.7, 0.8], [0.7, 1.1], [-0.4, 1.4]], 'lime'); k.cornice(A, 6, [[0, 0], [0.25, 0.1], [0.25, 0.5], [0, 0.6]], 'lime');
      for (var i = 0; i < 4; i++) { var x = 18 + i * 5.4; k.box(x, -95.7, 3.2, 0.5, 7.2, 14.2, 'bronze', { plain: true }); k.box(x + 2.7, -95.75, 0.7, 0.8, 7, 14.6, 'lime', { plain: true }); } k.flood = null;
      shops(k, [12.3, -126.4, 12.3, -107.8, 13.1, -107.8, 11, -101.6, 14.4, -95.7, 37.5, -95.7, 67.5, -95.7], 6, ['slurp', 'kerb', 'moose', 'tap', 'stiff', 'coffee', 'pigeon'], { open: true, b: 8 });
      scr([12.2, -126.2, 12.2, -108.4], 7, 30, { ads: 'big', t: 8 }); scr([12.2, -126.2, 12.2, -108.4], 31.5, 46, { ads: 'calm', t: 10 }); k.prism([12.6, -126.4, 13.6, -126.4, 13.6, -108, 12.6, -108], 31, 47, 'tsDark', { top: 'tsDark' });
      k.prism([12.4, -107, 14.8, -96.6, 15.8, -96.6, 13.4, -107], 17, 34, 'tsDark', { top: 'tsDark' }); scr([13, -107.4, 10.9, -101.7, 14.2, -95.9], 17.6, 33.5, { ads: 'film', t: 9 }); scr([15.2, -95.9, 36, -95.9], 18, 30, { ads: 'shows', t: 9 }); k.box(26, -96.4, 21, 0.8, 17, 30.4, 'tsDark');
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
      shops(k, B, 8, ['toys', 'nimbus', 'gloss', 'kerb', 'lobby', 'stiff', 'burger', 'huff'], { b: 10 }); k.flood = LIT; k.prism(B, 8, 20, 'tsGlass', { top: 'tsRoof' });
      k.prism([19.2, 3.4, 27, 53, 34.4, 62.4, 40, 62.4, 40, 3.4], 20, 38, 'tsDark', { top: 'tsRoof' }); k.flood = null; plant(k, 60, 25, 26, 16, 20, 4); plant(k, 66, 48, 14, 12, 20, 3);
      scr([19, 5.8, 23, 30.4], 9, 37, { ads: 'big3', t: 8.5, k: 1.05 }); scr([23.3, 32, 26.7, 53, 34, 62], 9, 37, { ads: ['kerb', 'band', 'pigeon', 'hale', 'plunk', 'huff', 'moose', 'fizz'], t: 9.5, k: 1.05 }); scr([36, 63.3, 56, 63.3], 9, 19.5, { ads: 'food', t: 8 }); scr([48, 2.4, 20.4, 2.4], 9, 34, { ads: 'shows', t: 9 }); k.box(34, 3, 28, 1, 20, 35, 'tsDark'); scr([58, 63.3, 80, 63.3], 9, 19.5, { ads: 'calm', t: 10 });
    }
  });

  // ------------------------------------------------------------------ the television studio at 44th Street: ribbons of light that wave round its corner
  L.add('broadway1500', { x: 55, z: 112, near: 280, high: 110, cut: [[61, 117.3, 4]],
    shell: function (k) {
      var B = [30.2, 82, 37.4, 125.2, 44.2, 125.2, 44.3, 143.4, 78.6, 143.2, 78.5, 118.8, 70.1, 118.7, 69.9, 81.8]; solid(k, [37, 82, 70, 143], 120); solid(k, [31, 82, 37, 105], 26);
      shops(k, B, 7, ['news', 'lobby', 'news', 'tap', 'coffee', 'sublet', 'bank'], { b: 11 }); k.flood = LIT; k.prism(B, 7, 26.6, 'tsGlass', { top: 'tsRoof' }); k.flood = null; k.prism([44.1, 94.3, 44.3, 134.1, 78.6, 134, 78.5, 118.8, 70.1, 118.7, 70, 94.2], 26.6, 49.9, 'tsBlue', { top: 'tsRoof' }); k.prism([44.1, 94.3, 44.3, 134.1, 65.8, 134, 65.8, 125.1, 70.2, 125.1, 70.1, 108.5, 65.6, 108.5, 65.5, 94.2], 49.9, 126.4, 'tsBlue', { top: 'tsRoof' });
      // the ribbons: each bows out over Broadway in its own way
      for (var r = 0; r < 5; r++) { var P = [52, 81.4], n = 9; for (var i = 0; i <= n; i++) { var t = i / n, bow = Math.sin(t * Math.PI) * 1.6 + Math.sin(t * 7 + r * 1.3) * 0.55; P.push(29.8 + 7.2 * t - bow, 81.6 + 43.4 * t); } P.push(44, 125.6); scr(P, 8 + r * 3.3, 10.5 + r * 3.3, r === 2 ? { kind: 'news', round: true, off: 0.5, rim: 0.5, k: 1.1 } : { round: true, ads: r === 1 ? ['news', 'air'] : r === 3 ? ['ny', 'news'] : ['news', 'jersey', 'tap'], t: 12, off: 0.5, rim: 0.5, seed: 0.1 }); }
      scr([31, 87, 35, 111], 25.5, 40, { ads: ['news', 'express', 'pigeon', 'chowder', 'hale', 'tide'], t: 10 }); k.prism([31.2, 86, 32.6, 86, 36.6, 112, 35.2, 112], 26, 41, 'tsDark', { top: 'tsDark' }); scr([44.2, 143.4, 60, 143.4], 8, 24, { ads: 'food', t: 8 });
    }
  });

  // ------------------------------------------------------------------ 47th to 49th Street, east of Seventh
  L.add('east48', { x: 25, z: -222, near: 240, high: 40, cut: [[25.2, -221.4, 3], [29.3, -223.6, 3], [24.7, -232.9, 3]], shell: function (k) {
    var A = [13, -206.2, 13, -236.6, 36.6, -236.6, 49, -236.4, 49, -206.2]; solid(k, A, 17); k.flood = LIT; k.prism(A, 0, 17.4, 'tsOld', { top: 'tsRoof' }); k.flood = null; shops(k, [49, -236.6, 12.9, -236.7, 12.9, -206.2], 6, ['sale', 'donut', 'jersey', 'goat', 'slurp'], { open: true, b: 7.5 }); scr([30, -236.7, 12.8, -236.7, 12.8, -207], 7, 27, { ads: 'big2', t: 8, face: [0.7, 0.55] }); k.prism([13, -207, 14.4, -207, 14.4, -235, 30, -235, 30, -236.4, 13, -236.4], 17, 28, 'tsDark', { top: 'tsDark' }); } });

  // ------------------------------------------------------------------ Duffy Square: the red glass steps over the ticket booth, the priest and his cross, the showman
  L.add('redSteps', { x: -20, z: -140, near: 160, high: 6, cut: [[-21.3, -147.6, 3]],
    shell: function (k) {
      // 27 steps of red glass, wider toward the top
      var n = 16, z0 = -139.6, z1 = -155.6, y1 = 4.9, i; for (i = 0; i < n; i++) { var t = i / n, t2 = (i + 1) / n, za = z0 + (z1 - z0) * t, zb = z0 + (z1 - z0) * t2, xa = -25.9 - 3.4 * t, y = 0.15 + (y1 - 0.15) * t2, y0 = 0.15 + (y1 - 0.15) * t; k.quad([xa, y0, za], [-14.6, y0, za], [-14.6, y, za], [xa, y, za], 'tsRed', { plain: true }); k.quad([xa, y, za], [-14.6, y, za], [-14.6, y, zb], [-25.9 - 3.4 * t2, y, zb], 'tsRed', { plain: true }); if (!(i % 2)) k.solid((xa - 14.6) / 2, (za + z1) / 2, (-14.6 - xa) / 2, Math.abs(za - z1) / 2, 0, y); }
      // white glass sides, the booth's windows under the high end, its name along the top
      k.poly([[-14.55, 0.15, -139.6], [-14.55, 0.15, -156], [-14.55, 5.9, -156], [-14.55, 5.9, -155.6], [-14.55, 1.2, -139.6]], 'tsGlassS'); k.poly([[-25.95, 0.15, -139.6], [-25.95, 1.2, -139.6], [-29.4, 5.9, -155.6], [-29.5, 5.9, -156], [-29.5, 0.15, -156]].reverse(), 'tsGlassS');
      k.wall(-14.5, -156, -29.5, -156, 0, 3.4, 'tsBooth'); k.box(-22, -155.9, 15, 0.7, 3.4, 5.9, 'tsWhite'); k.box(-22, -157.3, 15.4, 2.8, 3.2, 3.4, 'tsWarm', { under: true });
      scr([-15.4, -156.3, -28.6, -156.3], 3.7, 5.7, { kind: 'sign', s: 'TICKETS', off: 0.15, k: 1.2 }); scr([-28.6, -155.4, -15.4, -155.4], 5.0, 6.2, { kind: 'sign', s: 'TICKETS', off: 0.05, rim: 0 }); scr([-15.2, -158.7, -28.8, -158.7], 2.9, 3.25, { kind: 'stocks', off: 0.05, rim: 0.05 });
      // Father Duffy before his cross
      k.at(-20.4, -132.4, 0); k.box(0, 0, 5.2, 3.6, 0.15, 0.6, 'tsGranite', { plain: true }); k.box(0, 0, 3.6, 2.4, 0.6, 1.5, 'tsGranite', { plain: true }); k.box(0, -0.4, 1.2, 0.5, 1.5, 6.4, 'tsGreenStone', { plain: true }); k.box(0, -0.4, 2.9, 0.5, 4.6, 5.5, 'tsGreenStone', { plain: true }); k.tube(ring(0, 5.05, -0.4, 1.05, 12).concat([[1.05, 5.05, -0.4]]), 0.14, 5, 'tsGreenStone'); k.figure(0, 1.5, 0.45, 2.45, 'tsBronze', { arm: [0.15, 0.15], w: 1.05 }); k.at(); k.solid(-20.4, -132.4, 1.8, 1.2, 0, 6);
      // the showman at the south end, hat and cane
      k.at(-13.6, -101.2, 0); k.box(0, 0, 3, 3, 0.15, 0.5, 'tsGranite', { plain: true }); k.lathe(0, 0, [[0.95, 0.5], [0.95, 0.9], [0.75, 1.1], [0.75, 2.7], [0.95, 2.9], [0.95, 3.1]], 10, 'tsGranite', { flat: true }); k.figure(0, 3.1, 0, 2.5, 'tsBronze', { arm: [0.5, 0.25] }); k.tube([[-0.95, 3.1, 0.75], [-0.75, 4.35, 0.5]], 0.03, 4, 'tsBronze'); k.at(); k.solid(-13.6, -101.2, 1, 1, 0, 5);
    },
    detail: function (k) { // rails up the steps
      [-25.7, -21.5, -18, -14.8].forEach(function (x, j) { var top = j ? x : -29; k.tube([[x, 1.15, -139.7], [top, 5.9, -155.4]], 0.035, 5, 'tsSteel'); for (var i = 0; i < 5; i++) { var t = i / 4; k.tube([[x + (top - x) * t, 0.15 + 4.75 * t, -139.7 - 15.7 * t], [x + (top - x) * t, 1.15 + 4.75 * t, -139.7 - 15.7 * t]], 0.025, 4, 'tsSteel'); } }); }
  });
  S('tsGlassS', { kind: 4, tex: 'stucco', wall: '#e8dcd6', sp: '#c5c9cb', glow: 0.35, grit: 0, rough: 0.15 }); S('tsBooth', { kind: 1, bay: 1.35, fh: 3.4, w: 1.1, h: 1.3, sill: 1.0, n: 1, dep: 0.12, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#b3141e', mu: '#e8e4dc', bl: 0, lit: 12, e: 0.4 });

  // ------------------------------------------------------------------ the recruiting station with its flags of light, and the Patrol's glass box
  S('tsNeonR', { kind: 4, tex: 'stucco', wall: '#ff2a33', sp: '#a51820', glow: 1.7, grit: 0 }); S('tsNeonB', { kind: 4, tex: 'stucco', wall: '#2f5bff', sp: '#1d337f', glow: 1.7, grit: 0 });
  L.add('recruiting', { x: 11, z: 132, near: 140, high: 6, cut: [[10, 132, 3]],
    shell: function (k) {
      k.box(10.6, 131.5, 5.2, 12.6, 0, 4.4, 'tsSteel', { top: 'tsRoof' }); k.solid(10.6, 131.5, 2.6, 6.3, 0, 4.4); k.box(10.6, 131.5, 5.8, 13.2, 4.4, 4.8, 'tsSteel', { under: true });
      [[13.3, 137.4, 0, -1, 1], [7.9, 125.6, 0, 1, -1]].forEach(function (f) { for (var i = 0; i < 13; i++) { var y = 0.6 + i * 0.28, a = i > 5 ? 4.9 : 0, z0 = f[1] + f[3] * a, z1 = f[1] + f[3] * 11.8; k.quad([f[0], y, z0], [f[0], y, z1], [f[0], y + 0.24, z1], [f[0], y + 0.24, z0], i & 1 ? 'tsLamp' : 'tsNeonR', { plain: true }); } k.quad([f[0], 2.28, f[1]], [f[0], 2.28, f[1] + f[3] * 4.8], [f[0], 4.2, f[1] + f[3] * 4.8], [f[0], 4.2, f[1]], 'tsNeonB', { plain: true }); });
      scr([8.2, 137.9, 13, 137.9], 3.2, 3.9, { kind: 'sign', s: 'RECRUITING STATION', off: 0.05, rim: 0 }); scr([13, 125.1, 8.2, 125.1], 3.2, 3.9, { kind: 'sign', s: 'RECRUITING STATION', off: 0.05, rim: 0 }); k.box(10.6, 137.9, 2, 0.12, 0.15, 2.6, 'tsLamp', { plain: true });
    },
    detail: function (k) { for (var q = 0; q < 2; q++) for (var i = 0; i < 9; i++) { var z = (q ? 125.6 : 137.4) + (q ? 1 : -1) * (0.6 + (i % 5) * 0.9 + (i > 4 ? 0.45 : 0)), y = i > 4 ? 2.75 : 3.6, x = q ? 7.86 : 13.34, s = q ? -1 : 1; k.poly(star(z, y, 0.24, 0.1).map(function (p) { return [x, p[1], p[0]]; }), 'tsLamp', { n: [s, 0, 0] }); } k.flagpole(10.6, 4.8, 126.5, 7); k.leaf([[10.62, 11.6, 126.5], [10.62, 10, 126.5], [12.8, 9.8, 127.2], [12.8, 11.4, 127.2]], 'tsNeonR'); }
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
})();
