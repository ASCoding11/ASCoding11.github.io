/*
 * More of midtown west (see midwest.js): the towers round Bryant Park, the stone slabs of Sixth Avenue, Carnegie Hall and its neighbours,
 * the hotels on the park, the Shed.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, M = L.mw, bar = M.bar, entry = M.entry, rect = M.rect, ground = M.ground;
  // a stack of outlines: [[outline, y0, y1]...], each with its roof and a coping
  function stack(k, A, s, p, o) { o = o || {}; A.forEach(function (a, i) { var P = L.wound(a[0]); k.prism(P, a[1], a[2], a[3] || s, Object.assign({ t: o.t == null ? 1.2 : o.t }, i ? null : { b: o.b || 0 })); k.cap(P, a[2], o.roof || 'gravel'); k.cornice(P, a[2] - 0.3, o.prof || [[0, 0], [0.2, 0.1], [0.2, 1.3], [-0.35, 1.3], [-0.35, 0.3]], p); }); }
  // a wall that is a curve in section: [[how far out, y]...] along the line from (x0, z) to (x1, z); dir 1 faces +z, -1 faces -z
  function swoop(k, x0, x1, z, dir, prof, s) { for (var i = 0, v = 0; i + 1 < prof.length; i++) { var a = prof[i], b = prof[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = dir > 0 ? x0 : x1, q = dir > 0 ? x1 : x0; k.quad([p, a[1], z + dir * a[0]], [q, a[1], z + dir * a[0]], [q, b[1], z + dir * b[0]], [p, b[1], z + dir * b[0]], s, { v: v }); v += l; } }
  // letters out of straight strokes, on a grid 4 wide and 6 high
  var ABC = { S: [4, 6, 0, 6, 0, 6, 0, 3, 0, 3, 4, 3, 4, 3, 4, 0, 4, 0, 0, 0], U: [0, 6, 0, 0, 0, 0, 4, 0, 4, 0, 4, 6], T: [0, 6, 4, 6, 2, 6, 2, 0], E: [0, 0, 0, 6, 0, 6, 4, 6, 0, 3, 3, 3, 0, 0, 4, 0], R: [0, 0, 0, 6, 0, 6, 4, 6, 4, 6, 4, 3, 4, 3, 0, 3, 1.6, 3, 4, 0], H: [0, 0, 0, 6, 4, 0, 4, 6, 0, 3, 4, 3], O: [0, 0, 0, 6, 0, 6, 4, 6, 4, 6, 4, 0, 4, 0, 0, 0], M: [0, 0, 0, 6, 0, 6, 2, 3, 2, 3, 4, 6, 4, 6, 4, 0], N: [0, 0, 0, 6, 0, 6, 4, 0, 4, 0, 4, 6], A: [0, 0, 0, 6, 0, 6, 4, 6, 4, 6, 4, 0, 0, 3, 4, 3], D: [0, 0, 0, 6, 0, 6, 3, 6, 3, 6, 4, 5, 4, 5, 4, 1, 4, 1, 3, 0, 3, 0, 0, 0], I: [2, 0, 2, 6], C: [4, 6, 0, 6, 0, 6, 0, 0, 0, 0, 4, 0], L: [0, 6, 0, 0, 0, 0, 4, 0], G: [4, 6, 0, 6, 0, 6, 0, 0, 0, 0, 4, 0, 4, 0, 4, 3, 4, 3, 2, 3], W: [0, 6, 0.8, 0, 0.8, 0, 2, 3, 2, 3, 3.2, 0, 3.2, 0, 4, 6], Y: [0, 6, 2, 3, 4, 6, 2, 3, 2, 3, 2, 0], 9: [4, 0, 4, 6, 4, 6, 0, 6, 0, 6, 0, 3, 0, 3, 4, 3] };
  function letters(k, text, y, h, s, w) { var u = h / 6, x = -(text.length * 5.6 - 1.6) / 2 * u; text.split('').forEach(function (c) { var A = ABC[c] || [], i; for (i = 0; i < A.length; i += 4) bar(k, [x + A[i] * u, y + A[i + 1] * u, 0], [x + A[i + 2] * u, y + A[i + 3] * u, 0], [0, 0, 1], (w || 0.9) * u, s, 0.15); x += 5.6 * u; }); }

  Object.assign(M, { stack: stack, swoop: swoop, letters: letters, stripes: function () { return stripes.apply(null, arguments); } });

  // ------------------------------------------------------------------ Grace Building, 42nd to 43rd (1974): white travertine and black glass, sweeping out to the pavement
  S('grace', { bay: 8.9, fh: 3.75, w: 7.2, h: 2.5, sill: 0.7, n: 4, mw: 0.1, dep: 0.45, px: 1, py: 1, fr: 0.04, span: 1, tex: 'stone', wall: '#e6e0d2', sp: '#25282b', mu: '#1f2224', gl: '#8f9da8', f0: 0.2, bl: 0.2, e: 0, grit: 0.35 }); S('graceP', { kind: 0, jw: 3, jh: 1.25 }, 'grace');
  function swept(k, x0, x1, z0, z1, d0, d1, H, s, p, st) {   // both long sides sweep; the ends are plain stone cut to the same curve
    var i, A = [], n = 9, h = 66; for (i = 0; i <= n; i++) { var t = i / n; A.push([Math.pow(1 - t, 2.3), st + (h - st) * t]); } A.push([0, H]); var a = A.map(function (p) { return [p[0] * d1, p[1]]; }), b = A.map(function (p) { return [p[0] * d0, p[1]]; }), O = [];
    swoop(k, x0, x1, z1 - d1, 1, a, s); swoop(k, x0, x1, z0 + d0, -1, b, s); b.forEach(function (p) { O.push([z0 + d0 - p[0], p[1]]); }); a.slice().reverse().forEach(function (p) { O.push([z1 - d1 + p[0], p[1]]); });
    k.poly(O.map(function (q) { return [x0, q[1], q[0]]; }), p, { n: [-1, 0, 0] }); k.poly(O.map(function (q) { return [x1, q[1], q[0]]; }), p, { n: [1, 0, 0] }); k.cap(rect(x0, z0 + d0, x1, z1 - d1), H, 'gravel'); return h;
  }
  L.add('graceBuilding', {
    x: 387, z: 194, near: 200, high: 60, cut: [[391.3, 195.2, 3]],
    shell: function (k) {
      k.prism(rect(355, 167, 417, 220), 0, 7.4, 'mwLobby', { t: 0.4 }); swept(k, 353.5, 418.2, 164.9, 222.3, 11, 11, 192, 'grace', 'graceP', 7.4); k.cap(rect(353.5, 164.9, 418.2, 222.3), 7.4, 'graceP', { down: true }); k.prism(rect(366, 184, 406, 204), 192, 196, 'mwLouvre', { top: 'gravel' });
      for (var i = 0; i < 8; i++) [165.6, 221.6].forEach(function (z) { k.box(354.2 + i * 9.05, z, 1.4, 1.4, 0, 7.4, 'graceP', { plain: true }); }); ground(k, [355, 167, 417, 220], 60);
    },
    detail: function (k) { entry(k, 386, 220, 0, 8, 5, 'graceP'); entry(k, 386, 167, PI, 8, 5, 'graceP'); }
  });
  // ------------------------------------------------------------------ 9 West 57th (1974): the ski slope, dark glass between white edges, and a red 9 on the pavement
  S('slope', { bay: 1.62, fh: 3.9, w: 1.56, h: 3.1, sill: 0.5, wall: '#33393d', sp: '#262b2f', mu: '#3c4347', gl: '#93a5b2', f0: 0.3, lit: 0.8 }, 'mwGlass'); S('mwRed', { kind: 0, tex: 'stucco', wall: '#c3201c', rough: 0.35, grit: 0.25 });
  L.add('west57_9', {
    x: 465, z: -1012, near: 200, high: 60, cut: [[463.7, -1011.4, 3]],
    shell: function (k) {
      k.prism(rect(428, -1034, 502.5, -987.3), 0, 6.5, 'mwLobby', { t: 0.4 }); swept(k, 426.6, 504, -1036.3, -985.4, 9.5, 9.5, 205, 'slope', 'graceP', 6.5); k.cap(rect(426.6, -1036, 504, -985.6), 6.5, 'mwDark', { down: true });
      // the white frame that runs up its four edges and across the top
      [[-1026.8, -1], [-994.9, 1]].forEach(function (z) { [426.6, 502.4].forEach(function (x) { k.box(x + 0.8, z[0] + z[1] * 0.1, 1.6, 0.6, 66, 206.5, 'graceP', { plain: true }); var i, n = 9; for (i = 0; i < n; i++) { var y = function (j) { return 6.5 + 59.5 * j / n; }, o = function (j) { return z[0] + z[1] * (Math.pow(1 - j / n, 2.3) * 9.5 + 0.4); }, a = [x, y(i), o(i)], b = [x + 1.6, y(i), o(i)], c = [x + 1.6, y(i + 1), o(i + 1)], d = [x, y(i + 1), o(i + 1)]; if (z[1] > 0) k.quad(a, b, c, d, 'graceP', { plain: true }); else k.quad(b, a, d, c, 'graceP', { plain: true }); } }); k.box(465.3, z[0] + z[1] * 0.1, 77.4, 0.6, 203.5, 206.5, 'graceP', { plain: true }); });
      k.prism(rect(456, -1022, 480, -999), 204.8, 208, 'mwLouvre', { top: 'gravel' }); ground(k, [428, -1034, 502.5, -987.3], 60);
    },
    detail: function (k) { // the number is ours: nine square bars, bright red
      k.at(478, -981, 0); var h = 0.5; [[0, 0.5], [0, 2.9], [0, 1.7]].forEach(function (p, i) { k.box(0, 0, 2, h * 1.5, p[1] - 0.25, p[1] + 0.25, 'mwRed', { plain: true, under: true }); }); k.box(0.75, 0, h, h * 1.5, 0.15, 3.15, 'mwRed', { plain: true }); k.box(-0.75, 0, h, h * 1.5, 1.5, 3.15, 'mwRed', { plain: true }); k.solid(478, -981, 1.1, 0.5, 0, 3); entry(k, 465, -987.3, 0, 10, 5, 'mwDark');
    }
  });

  // ------------------------------------------------------------------ American Radiator Building, 40 West 40th (1924): coal-black brick under a crown of gold
  S('radi', { bay: 2.75, fh: 3.7, w: 1.15, h: 2.1, sill: 0.8, n: 1, dep: 0.25, px: 2, py: 2, tex: 'brickbuff', wall: '#2f2b28', mu: '#4a4238', sp: '#201d1b', span: 1, bl: 0.45, e: 0.9, grit: 0.7 }); S('radiP', { kind: 0 }, 'radi'); S('radiB', { kind: 0, tex: 'stone', wall: '#3a3633', jw: 1.2, jh: 0.6, rough: 0.5 }); S('gilt', { kind: 0, tex: 'stucco', wall: '#a98a4e', rough: 0.34, metal: 0.75, grit: 0.5 });
  L.add('radiator', {
    x: 406, z: 424, near: 180, high: 40, cut: [[406.1, 421.6, 2]],
    shell: function (k) {
      var c = 2, P = function (x0, z0, x1, z1) { return [x0 + c, z0, x1 - c, z0, x1, z0 + c, x1, z1 - c, x1 - c, z1, x0 + c, z1, x0, z1 - c, x0, z0 + c]; };
      k.prism(rect(396.9, 409.8, 415.4, 440.1), 0, 14, 'radiB', { plain: true }); k.cornice(rect(396.9, 409.8, 415.4, 440.1), 13, [[0, 0], [0.5, 0.3], [0.5, 1], [0, 1.2]], 'gilt'); k.cap(rect(396.9, 409.8, 415.4, 440.1), 14, 'gravel');
      stack(k, [[rect(397, 409.8, 415.4, 436.4), 14, 43.5], [rect(397, 409.8, 415.4, 432.4), 43.5, 62], [P(396.9, 411, 415.3, 428.6), 62, 80]], 'radi', 'gilt', { prof: [[0, 0], [0.35, 0.4], [0.35, 1.4], [-0.4, 1.4], [-0.4, 0.3]] });
      k.flood = ['#ffc877', 1.5, 1.2, 78, 107]; stack(k, [[P(398, 412.4, 414, 427.8), 80, 93.4], [P(399.6, 414.6, 412.6, 427), 93.4, 99.6], [P(401.4, 416.6, 410.6, 424.6), 99.6, 102.6]], 'radi', 'gilt', { prof: [[0, -1], [0.4, 0], [0.4, 1.5], [-0.3, 1.9], [-0.3, 0]] });
      // gold pinnacles on every step
      [[62, 397.6, 410.6, 414.7, 431.8, 3.4, 4], [80, 397.6, 411.8, 414.6, 428, 5.2, 5], [93.4, 397.9, 412.3, 414.1, 427.9, 7.4, 5], [99.6, 399.6, 414.6, 412.6, 427, 6.2, 4]].forEach(function (r) { for (var i = 0; i < r[6]; i++) { var t = (i + 0.5) / r[6]; [[r[1] + (r[3] - r[1]) * t, r[2]], [r[1] + (r[3] - r[1]) * t, r[4]], [r[1], r[2] + (r[4] - r[2]) * t], [r[3], r[2] + (r[4] - r[2]) * t]].forEach(function (q) { k.lathe(q[0], q[1], [[r[0] > 90 ? 0.95 : 0.55, r[0] - 1.6], [r[0] > 90 ? 0.75 : 0.5, r[0] + r[5] * 0.6], [0, r[0] + r[5]]], 4, 'gilt', { flat: true }); }); } });
      k.lathe(406.1, 420.7, [[3.6, 102.6], [3, 104.4], [1.6, 105.4], [0, 108]], 8, 'gilt', { flat: true }); k.flood = null; k.solid(406.1, 425, 9.3, 15.2, 0, 50);
    },
    detail: function (k) { k.at(406.1, 409.8, PI); k.face(-9.2, 0, 9.2, 0, 0, [0, 0, 18.4, 0, 18.4, 9.6, 0, 9.6], [k.arch(4, 0, 4.4, 5, 8), k.arch(9.2, 0, 3.6, 5.6, 8), k.arch(14.4, 0, 4.4, 5, 8)], 'radiB', { off: 0.5, deep: -0.12, fill: 'winBig' }); k.box(0, 0.5, 19, 1, 9.6, 10.2, 'gilt', { under: true }); for (var i = -3; i < 4; i++) k.lathe(i * 2.8, 0.6, [[0.35, 10.2], [0.45, 11], [0.25, 11.8], [0, 12.2]], 6, 'gilt'); k.quad([-1.5, 0.05, 0.16], [1.5, 0.05, 0.16], [1.5, 2.8, 0.16], [-1.5, 2.8, 0.16], 'door'); }
  });

  // ------------------------------------------------------------------ 500 Fifth Avenue (1931): the slim stepped one across from the Library
  S('five', { bay: 2.5, fh: 3.6, w: 1.25, h: 2.0, sill: 0.8, n: 1, dep: 0.3, px: 2, py: 2, tex: 'stone', wall: '#cdbf9f', mu: '#3d3b36', sp: '#5d584d', span: 1, bl: 0.4, e: 1.4, grit: 0.7 }); S('fiveP', { kind: 0 }, 'five');
  L.add('fifth500', {
    x: 540, z: 207, near: 180, high: 60, cut: [[542, 206.1, 3]],
    shell: function (k) {
      stack(k, [[rect(505, 192, 567.8, 222.2), 0, 20, 'winStd'], [[511.6, 192, 511.6, 222.2, 529.5, 222.1, 529.5, 211, 547, 211, 547, 222.1, 567.8, 222.1, 567.8, 192], 20, 53.2], [[511.6, 192, 511.6, 222.2, 529.5, 222.1, 529.5, 211, 547, 211, 547, 219.2, 559.3, 219.1, 561.5, 210, 561.5, 192], 53.2, 71.2], [[511.6, 192, 511.6, 219.2, 529.5, 219.1, 529.5, 210, 555, 210, 557, 204, 557, 192], 71.2, 91.1], [[512, 192, 512, 215.5, 528.8, 215.5, 528.8, 209.3, 553.1, 209.3, 553.1, 192], 91.1, 112], [rect(514.5, 192, 553.1, 209.3), 112, 126.1], [rect(523.4, 192, 553.1, 209.3), 126.1, 192], [rect(526, 192, 550.5, 209.3), 192, 202], [rect(530, 193, 546, 208.4), 202, 211]], 'five', 'fiveP', { b: 7, t: 2 });
      k.prism(rect(533.6, 196, 542.8, 206), 211, 216.5, 'mwLouvre', { top: 'gravel' });
      // dark strips down the middle of the shaft: windows and black panels between ribs that run past the roof
      [[209.3, 1], [192, -1]].forEach(function (z) { for (var i = 0; i < 6; i++) k.box(531 + i * 2.9, z[0] + z[1] * 0.2, 0.7, 0.5, 126, 205.5, 'fiveP', { plain: true }); }); for (var i = 0; i < 4; i++) k.box(553.2, 195.4 + i * 3.5, 0.5, 0.7, 126, 196, 'fiveP', { plain: true }); ground(k, [505, 192, 567.8, 222.2], 60);
    },
    detail: function (k) { entry(k, 567.8, 207, PI / 2, 5, 5.4, 'bronze'); entry(k, 522, 222.2, 0, 4, 5, 'bronze'); for (var i = 0; i < 6; i++) if (i !== 2) { k.at(528 + i * 6.4, 222.2, 0); k.quad([-2.7, 0.4, 0.1], [2.7, 0.4, 0.1], [2.7, 4.8, 0.1], [-2.7, 4.8, 0.1], 'winBig'); } k.at(); }
  });

  // ------------------------------------------------------------------ Sixth Avenue's four slabs, all across from Radio City: stone stripes from the ground to the sky
  // made: americas1271 americas1251 americas1221 americas1211
  function stripes(name, wall, sp, o) { S(name, Object.assign({ bay: 1.83, fh: 3.8, w: 1.05, h: 2.35, sill: 0.8, n: 1, dep: 0.5, px: 1, py: 1, fr: 0.04, span: 1, tex: 'stone', wall: wall, sp: sp, mu: '#34373a', gl: '#a9b6bf', f0: 0.18, bl: 0.3, e: 0.7, grit: 0.45 }, o)); S(name + 'P', { kind: 0 }, name); }
  stripes('six71', '#d3cab6', '#8f9494', { bay: 5.85, w: 5.0, n: 3, mw: 0.12, dep: 0.35 }); stripes('six51', '#d2c7b0', '#33373a'); stripes('six21', '#8d6250', '#3a2e2a'); stripes('six11', '#d8cfbd', '#3c4043');
  [['americas1271', 188, -444, [186.9, -451.2], [132, -474, 255.2, -474, 255.2, -460.3, 235.6, -460.3, 235.6, -422.3, 141.8, -422.4, 141.8, -413.2, 132, -413.2], 29.2, rect(141.8, -454, 235.6, -422.3), 178.6, 'six71'],
    ['americas1251', 160, -363, [135.8, -358], [102.2, -363.7, 102.3, -335.6, 147.8, -335.7, 147.9, -347.5, 222.1, -347.6, 222.1, -381.6, 142.2, -381.4, 142.1, -393.1, 120.3, -393, 120.4, -363.8], 29.8, rect(131, -381.5, 222.1, -347.5), 226, 'six51'],
    ['americas1221', 156, -284, [148.9, -282.6], [103.3, -315.3, 105.2, -255.5, 194.8, -255.5, 194.9, -268.1, 222.6, -268.1, 222.6, -302.3, 147.3, -302.3, 147.2, -315.2], 31.4, rect(120.8, -302.4, 222.6, -268.1), 206, 'six21'],
    ['americas1211', 180, -205, [166.9, -199.1], [122.7, -177, 148.4, -177, 148.4, -189, 159.7, -189, 159.8, -185.7, 209.9, -185.7, 210, -176.2, 255.9, -176.2, 255.9, -190.1, 236.9, -190.2, 236.9, -225.5, 194.1, -225.5, 194, -234.4, 133.5, -234.5, 133.5, -199.5, 122.7, -199.4], 18.9, rect(159.5, -224.5, 236.9, -186), 180, 'six11', [[rect(133.5, -234.4, 194, -224.5), 30.6], [rect(133.5, -224.5, 159.5, -190.5), 57.4], [rect(122.7, -189, 148.4, -177), 26.5]]]].forEach(function (a) {
    var id = a[0], P = a[4], T = a[6], s = a[8];
    L.add(id, {
      x: a[1], z: a[2], near: 190, high: 60, cut: [[a[3][0], a[3][1], 3]],
      shell: function (k) {
        k.prism(P, 0, 7.4, 'mwLobby', { t: 0.4 }); k.prism(P, 7.4, a[5], s, { t: 1.5 }); k.cap(P, a[5], 'gravel'); k.cornice(P, a[5], [[0, 0], [0, 1.1], [-0.4, 1.1], [-0.4, 0]], s + 'P'); (a[9] || []).forEach(function (w) { k.prism(w[0], a[5], w[1], s, { t: 1.5, top: 'gravel' }); }); k.prism(T, a[5], a[7], s, { t: 5 }); k.cap(T, a[7], 'gravel'); k.cornice(T, a[7], [[0, 0], [0, 1.4], [-0.5, 1.4], [-0.5, 0]], s + 'P'); var cx = (T[0] + T[2]) / 2, cz = (T[1] + T[5]) / 2; k.prism(rect(cx - 24, cz - 7, cx + 24, cz + 7), a[7], a[7] + 5, 'mwLouvre', { top: 'gravel' });
        // the piers come down through the glass of the lobby along the front, on the avenue
        for (var z = T[1] + 0.8, n = 0; z < T[5]; z += (T[5] - T[1] - 1.6) / 9) k.box(T[2] + 0.1, z, 1.1, 0.9, 0, 9, s + 'P', { plain: true }); k.solid(cx, cz, (T[2] - T[0]) / 2, (T[5] - T[1]) / 2, 0, 60); k.solid((P[0] + T[0]) / 2 + 9, cz, 14, 24, 0, 25);
      },
      detail: function (k) {
        var x = T[2], zm = (T[1] + T[5]) / 2, i; entry(k, x, zm, PI / 2, 10, 5.6, s + 'P'); k.at();
        if (id === 'americas1271') for (i = 0; i < 22; i++) { var pts = [], j; for (j = 0; j <= 10; j++) pts.push([x + 1.6 + i * 0.95 + Math.sin(j * 1.25 + i * 0.0) * 0.9, -454 + j * 3.15]); for (j = 0; j < 10; j++) k.quad([pts[j + 1][0] - 0.24, 0.165, pts[j + 1][1]], [pts[j + 1][0] + 0.24, 0.165, pts[j + 1][1]], [pts[j][0] + 0.24, 0.165, pts[j][1]], [pts[j][0] - 0.24, 0.165, pts[j][1]], i & 1 ? 'graceP' : 'slate', { n: [0, 1, 0], plain: true }); }   // the pavement in waves
        if (id === 'americas1251') { k.box(x + 14, zm, 9, 22, 0.1, 0.75, 'granite', { plain: true }); k.quad([x + 10, 0.8, zm + 10.5], [x + 18, 0.8, zm + 10.5], [x + 18, 0.8, zm - 10.5], [x + 10, 0.8, zm - 10.5], 'mwPool', { n: [0, 1, 0], plain: true }); for (i = 0; i < 9; i++) k.lathe(x + 14, zm - 9 + i * 2.25, [[0.05, 0.8], [0.12, 2.2], [0.3, 2.7], [0.02, 2.75]], 6, 'spray'); k.solid(x + 14, zm, 4.5, 11, 0, 0.8); }
        if (id === 'americas1221') { [[-8, 0], [8, 0]].forEach(function (d) { k.box(x + 15, zm + d[0], 16, 0.4, 0.1, 1.1, 'six21P', { plain: true }); k.solid(x + 15, zm + d[0], 8, 0.2, 0, 1.1); }); k.box(x + 23, zm, 0.4, 16, 0.1, 1.1, 'six21P', { plain: true }); k.quad([x + 7, 0.18, zm + 7.8], [x + 22.8, 0.18, zm + 7.8], [x + 22.8, 0.18, zm - 7.8], [x + 7, 0.18, zm - 7.8], 'slate', { n: [0, 1, 0], plain: true }); k.tube([[x + 11, 0.2, zm - 5], [x + 19, 0.2, zm - 5], [x + 11, 11, zm - 1], [x + 11, 0.2, zm - 5]], 0.35, 4, 'mwSteel'); }
        if (id === 'americas1211') { k.at(x + 0.7, zm, PI / 2); k.box(0, 0, 38, 0.5, 6.4, 7.6, 'mwDark', { under: true }); for (i = 0; i < 19; i++) k.quad([-18.6 + i * 1.98, 6.65, 0.3], [-18.6 + i * 1.98 + (i % 5 === 3 ? 0.6 : 1.7), 6.65, 0.3], [-18.6 + i * 1.98 + (i % 5 === 3 ? 0.6 : 1.7), 7.35, 0.3], [-18.6 + i * 1.98, 7.35, 0.3], 'amber'); k.at(); }
      }
    });
  });
  S('mwPool', { kind: 0, tex: 'stucco', wall: '#3f6672', rough: 0.06, grit: 0.1 }); S('spray', { kind: 0, tex: 'stucco', wall: '#eef5f7', rough: 0.2, grit: 0 }); S('amber', { kind: 4, tex: 'stucco', wall: '#ffb347', sp: '#7a4a1a', glow: 1.6, grit: 0 });

  // ------------------------------------------------------------------ Black Rock, 52nd and Sixth (1965): dark granite piers, three-cornered, from the pavement to the top without a break
  S('blkr', { kind: 0, tex: 'stone', wall: '#3d3f42', rough: 0.62, grit: 0.6 }); S('blkrW', { bay: 1.55, fh: 3.75, w: 1.5, h: 2.5, sill: 0.65, dep: 0.05, wall: '#1f2224', sp: '#1b1e20', mu: '#2a2d30', gl: '#8d9aa4', f0: 0.22, bl: 0.35, e: 0 }, 'mwGlass');
  L.add('blackRock', {
    x: 320, z: -603, near: 170, high: 60, cut: [[320.2, -602.9, 3]],
    shell: function (k) {
      var P = L.wound([295.4, -584.6, 343.1, -582.8, 345, -621.2, 297.3, -623]), Q = [], F = [], i; for (i = 0; i < 4; i++) { var a = [P[i * 2], P[i * 2 + 1]], b = [P[(i * 2 + 2) % 8], P[(i * 2 + 3) % 8]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.round(l / 3.05), u = l / n, o = [d[1], -d[0]]; for (var j = 0; j < n; j++) { var t = j * u, p = function (v, q) { Q.push(a[0] + d[0] * v + o[0] * q, a[1] + d[1] * v + o[1] * q); }; p(t, 0); F.push(1); p(t + u * 0.5, 0); F.push(0); p(t + u * 0.75, 0.75); F.push(0); } }
      k.prism(Q, 0, 150.7, 'blkr', { each: function (i) { return F[i] ? { s: 'blkrW', e: 0, t: 1.2, b: 0.1 } : { plain: true }; } }); k.cap(P, 149.4, 'gravel'); ground(k, P, 60);
    },
    detail: function (k) { entry(k, 344.4, -602, PI / 2 + 0.047, 6, 4.6, 'blkr'); }
  });

  // ------------------------------------------------------------------ Carnegie Hall, Seventh and 57th (1891): narrow brown brick and terracotta, five arches
  S('carnG', { kind: 5, bay: 5.2, fh: 8.4, w: 3.2, h: 6.2, sill: 0.7, n: 1, mw: 0.3, dep: 0.5, px: 2, py: 3, tex: 'brickbuff', wall: '#7a6350', mu: '#3a2c22', bl: 0, e: 1.6, grit: 0.8 });   // (LP-0278: reddish brown Roman brick, band courses, arches, pilasters, terracotta)
  S('carn', { kind: 5, bay: 5.2, fh: 6.4, w: 2.6, h: 4.6, sill: 0.8, n: 2, mw: 0.5, dep: 0.45, px: 2, py: 3, tex: 'brickbuff', wall: '#7a6350', mu: '#4b3a2d', bl: 0.2, e: 1.6, grit: 0.8 }); S('carnS', { kind: 1, bay: 3.4, fh: 4, w: 1.4, h: 2.3, n: 1 }, 'carn'); S('carnP', { kind: 0 }, 'carn'); S('carnT', { kind: 0, tex: 'stucco', wall: '#806551', rough: 0.8, grit: 0.7 });
  S('carnU', { bay: 1.92, fh: 6.6, w: 1.55, h: 4.7, sill: 1.1, n: 1, px: 1, py: 3, mu: '#a59a86', e: 0.6 }, 'carn'); S('carnD', { wall: '#5f4b3c' }, 'carnT');
  var CP = [[0, 0], [0.3, 0.2], [0.5, 0.8], [1.1, 1.1], [1.1, 1.6], [0, 1.9]];
  L.add('carnegie', {
    x: 33, z: -922, near: 190, local: true, cut: [[33.8, -906.6, 3]],
    shell: function (k) {
      var A = rect(11.8, -951.3, 57.7, -905.5), B = rect(11.8, -905.5, 50.8, -889.8), BF = rect(11.8, -900.5, 50.8, -889.8), BB = rect(18, -907.2, 50.8, -900.5); k.flood = ['#ffd9a0', 0.9, 0.3, 0, 36]; k.prism(A, 0, 28.4, 'carnP', { fl: 1 }); k.prism(A, 28.4, 35, 'carnU', { fl: 1 }); k.cornice(A, 8.4, [[0, 0], [0.3, 0.2], [0.5, 0.6], [0, 0.9]], 'carnT'); k.cornice(A, 27, CP, 'carnT'); k.cornice(A, 34.2, [[0, 0], [0.3, 0.3], [0.8, 0.7], [0.8, 1.1], [0, 1.4]], 'carnT'); k.cap(A, 35, 'gravel'); k.flood = null;
      // piers between the big windows of the studios on top; behind them the taller studios and, on 57th Street, the square tower
      [[34.7, -951.3, PI, 1], [11.8, -928.4, -PI / 2, 0]].forEach(function (f) { k.at(f[0], f[1], f[2]); for (var i = 0; i < 9; i++) k.box(-22.9 + 0.55 + i * 5.59, 0.12, 1.1, 0.34, 28.6, 34.3, 'carnT', { plain: true }); }); k.at(); k.prism(rect(17.5, -913.5, 25.5, -907.2), 35, 41, 'carnP', { top: 'gravel' }); k.prism(rect(37.6, -949, 43.6, -907.2), 35, 42, 'carnP', { top: 'gravel' }); k.prism(B, 0, 8.4, 'carnP', { fl: 1 }); k.cornice(B, 8.2, [[0, 0], [0.3, 0.2], [0.5, 0.6], [0, 0.9]], 'carnT'); k.prism(B, 8.4, 34.2, 'carnS', { b: 1, top: 'gravel' }); k.prism(BF, 34.2, 55, 'carnS', { t: 1.4, top: 'gravel' }); k.prism(BB, 34.2, 56.4, 'carnS', { t: 1, top: 'gravel' }); k.cornice(BF, 53.6, CP, 'carnT'); k.prism(rect(43.6, -940.5, 57.7, -907.2), 35, 58, 'carnS', { t: 1, top: 'gravel' }); k.prism(rect(43.6, -951.2, 57.7, -940.5), 35, 54.6, 'carnS', { t: 1 }); var TW = rect(43.6, -951.2, 57.7, -940.5); k.prism(TW, 54.6, 61, 'carnU', { fl: 1, top: 'gravel' }); k.cornice(TW, 54.2, [[0, 0], [0.4, 0.3], [0.4, 0.7], [0, 0.9]], 'carnT'); k.cornice(TW, 60.4, CP, 'carnT'); k.cap(TW, 62.3, 'gravel');
      ground(k, [11.8, -951.3, 57.7, -889.8], 36);
    },
    detail: function (k) {
      k.at(34.7, -951.3, PI); k.flood = ['#ffd9a0', 0.9, 0.3, 0, 36]; var H = [], i; for (i = -2; i < 3; i++) H.push(k.arch(22.9 + i * 5.6, 0, 3.7, 3.8, 10)); [4.4, 41.4].forEach(function (x) { H.push(k.arch(x, 0.8, 3.2, 3.6, 10)); }); k.face(-22.9, 0, 22.9, 0, 0, [0, 0, 45.8, 0, 45.8, 8, 0, 8], H, 'carnP', { off: 0.7, deep: -0.15, fill: 'winBig' }); H = []; for (i = -2; i < 3; i++) H.push(k.arch(22.9 + i * 5.6, 1.5, 3.4, 7.8, 10)); [3.2, 5.6, 40.2, 42.6].forEach(function (x) { H.push(k.arch(x, 1.2, 1.25, 2.9, 8)); H.push(k.arch(x, 7, 1.25, 2.9, 8)); }); k.face(-22.9, 0, 22.9, 0, 9, [0, 0, 45.8, 0, 45.8, 12.2, 0, 12.2], H, 'carnP', { off: 0.45, deep: -0.12, fill: 'winBig' });
      for (i = -2; i < 4; i++) { k.box(i * 5.6 - 2.8, 0.85, 0.9, 0.5, 9, 20.4, 'carnT', { plain: true }); k.box(i * 5.6 - 2.8, 0.9, 1.3, 0.8, 19.4, 20.4, 'carnT', { plain: true }); } for (i = -2; i < 3; i++) k.quad([i * 5.6 - 1.4, 0.05, 0.2], [i * 5.6 + 1.4, 0.05, 0.2], [i * 5.6 + 1.4, 2.8, 0.2], [i * 5.6 - 1.4, 2.8, 0.2], 'door');
      k.flood = null; k.box(0, 2.6, 17, 3.8, 4.5, 5.1, 'bronze', { under: true }); for (i = -5; i < 6; i++) k.box(i * 1.5, 2.6, 0.5, 2.8, 4.44, 4.5, 'glow', { under: true }); [-7, 0, 7].forEach(function (x) { k.flagpole(x, 10.2, 0.9, 6, 0.9); });
      // above the great arches rows of small windows, a pair of round ones at each corner
      k.at(34.7, -951.3, PI); H = []; for (i = -5; i < 6; i++) H.push([22.9 + i * 2.6 - 0.65, 1.2, 22.9 + i * 2.6 + 0.65, 1.2, 22.9 + i * 2.6 + 0.65, 3.4, 22.9 + i * 2.6 - 0.65, 3.4]); [3.2, 5.8, 40, 42.6].forEach(function (x) { H.push(k.arch(x, 0.8, 1.3, 2.6, 8)); }); k.face(-22.9, 0, 22.9, 0, 21.6, [0, 0, 45.8, 0, 45.8, 5.2, 0, 5.2], H, 'carnP', { off: 0.45, deep: -0.12, fill: 'winBig' });
      // Seventh Avenue: the wall of the hall itself, no daylight wanted: blind arches in threes, panels, two bands of terracotta; doors at its foot
      k.at(11.8, -928.4, -PI / 2); [[8.9, 8.5, [4.2, 7.2, 10.2], []], [18.6, 8.2, [4.2, 7.2, 10.2, 24.4, 28.6, 32.8], [38, 40.6, 43.2]]].forEach(function (f) {
        var B = f[2].map(function (x) { return k.arch(x, 1.2, x > 20 ? 2.7 : 2, x > 20 ? 4 : 3.8, 8); }); if (f[0] < 10) B.push([15.4, 1.2, 21, 1.2, 21, 7, 15.4, 7], [24, 1.2, 32, 1.2, 32, 4.4, 24, 4.4], [34.4, 1.2, 42.8, 1.2, 42.8, 4.4, 34.4, 4.4]);
        k.face(-22.9, 0, 22.9, 0, f[0], [0, 0, 45.8, 0, 45.8, f[1], 0, f[1]], B.concat(f[3].map(function (x) { return k.arch(x, 1.2, 1.3, 3.2, 8); })), 'carnP', { off: 0.34, deep: -0.02, fill: 'carnD' }); f[3].forEach(function (x) { k.quad([x - 23.5, f[0] + 1.3, 0.1], [x - 22.3, f[0] + 1.3, 0.1], [x - 22.3, f[0] + 4, 0.1], [x - 23.5, f[0] + 4, 0.1], 'winBig'); }); });
      k.box(0, 0.25, 45.8, 0.5, 17.4, 18.6, 'carnT', { plain: true, under: true }); [0.35, 5.2].forEach(function (y) { k.box(0, 0.06, 45.8, 0.24, y, y + 0.35, 'carnT', { plain: true }); });
      [-17.6, -1, 14].forEach(function (x) { k.box(x, 0.2, 4.2, 0.5, 0, 4.9, 'carnT', { plain: true }); k.poly([[x - 2.1, 4.9, 0.46], [x + 2.1, 4.9, 0.46], [x + 1.6, 6, 0.46], [x, 6.7, 0.46], [x - 1.6, 6, 0.46]], 'carnT'); k.quad([x - 1.3, 0.05, 0.5], [x + 1.3, 0.05, 0.5], [x + 1.3, 3.3, 0.5], [x - 1.3, 3.3, 0.5], 'door'); k.quad([x - 1.3, 3.5, 0.5], [x + 1.3, 3.5, 0.5], [x + 1.3, 4.6, 0.5], [x - 1.3, 4.6, 0.5], 'glow'); });
      // the iron stair out of the balcony, down across the wall to a long gallery
      var S0 = [-5.4, 23.6], S1 = [3.6, 14.9]; k.quad([S0[0], S0[1], 1.75], [S1[0], S1[1], 1.75], [S1[0], S1[1] + 1.5, 1.75], [S0[0], S0[1] + 1.5, 1.75], 'carnD', { plain: true }); k.quad([S1[0], S1[1], 0.35], [S1[0], S1[1], 1.75], [S0[0], S0[1], 1.75], [S0[0], S0[1], 0.35], 'carnD', { plain: true }); k.quad([S0[0], S0[1] + 0.5, 0.35], [S0[0], S0[1] + 0.5, 1.75], [S1[0], S1[1] + 0.5, 1.75], [S1[0], S1[1] + 0.5, 0.35], 'carnD', { plain: true });
      k.box(S0[0] - 0.8, 1.05, 1.7, 1.4, 23.6, 25.1, 'carnD', { plain: true, under: true }); k.box(12.6, 1.05, 18, 1.4, 14.5, 15, 'carnD', { plain: true, under: true }); for (i = 0; i < 19; i++) k.box(3.8 + i * 0.98, 1.7, 0.14, 0.1, 15, 16.2, 'carnD', { plain: true }); k.box(12.6, 1.7, 18, 0.12, 16.2, 16.4, 'carnD', { plain: true, under: true }); k.at();
    }
  });
  // its tower (1990): one slim slab of ochre brick beside another, banded, a dark comb of a cornice right at the top
  S('ctow', { bay: 2.1, fh: 3.75, w: 1.1, h: 2.0, sill: 0.8, n: 1, dep: 0.2, px: 1, py: 2, tex: 'brickbuff', wall: '#9c8068', mu: '#3c4a3f', bl: 0.3, e: 0.8, grit: 0.6, bn: 6, bh: 0.7, sp: '#6a4c3e' }); S('ctowP', { kind: 0 }, 'ctow');
  L.add('carnegieTower', {
    x: 66, z: -920, near: 150, high: 60, cut: [[69.5, -914.1, 3]],
    shell: function (k) {
      k.prism(rect(57.8, -951.2, 74.5, -889.8), 0, 29.3, 'ctow', { b: 6, t: 1, top: 'gravel' }); var A = rect(57.7, -943, 74.5, -900.3), B = rect(50.8, -921.6, 57.7, -899.9); k.prism(A, 29.3, 224, 'ctow', { t: 1 }); k.prism(B, 36, 157.8, 'ctow', { top: 'gravel' });
      [[A, 224], [B, 157.8]].forEach(function (c) { k.cornice(c[0], c[1] - 3, [[0, 0], [0.25, 0], [0.25, 1], [0, 1]], 'ctowP'); k.cornice(c[0], c[1] + 1.6, [[-0.4, 0], [2, 0], [2, 1], [-0.4, 1], [-0.4, 0]], 'mwDark'); }); k.cap(A, 224, 'gravel'); for (var i = 0; i < 12; i++) [-943.6, -899.7].forEach(function (z) { k.box(58.6 + i * 1.36, z, 0.4, 1.2, 222, 225.8, 'mwDark', { plain: true }); }); k.prism(rect(60, -938, 72, -905), 224, 230.9, 'ctowP', { top: 'gravel' }); k.solid(66.1, -920.5, 8.4, 30.7, 0, 60);
    },
    detail: function (k) { entry(k, 66, -951.2, PI, 5, 5, 'ctowP'); entry(k, 66, -889.8, 0, 4, 4.4, 'ctowP'); }
  });
  // Metropolitan Tower's place, 146 West 57th (1987): a blade of black glass
  S('wedge', { bay: 1.5, fh: 3.6, w: 1.48, h: 3.5, sill: 0.05, wall: '#1b2126', sp: '#1b2228', mu: '#262d33', gl: '#7f94a4', f0: 0.42, bl: 0.05, lit: 0.6 }, 'mwGlass');
  L.add('west57_142', {
    x: 96, z: -928, near: 150, high: 60, cut: [[96, -923.3, 3]],
    shell: function (k) { k.prism([81.6, -908.9, 111.8, -908.9, 111.8, -920.4, 107, -920.5, 107, -951.1, 81.7, -951.1], 0, 7, 'mwLobby', { t: 0.4 }); k.prism([81.6, -908.9, 111.8, -908.9, 111.8, -920.4, 107, -920.5, 107, -951.1, 81.7, -951.1], 7, 62.8, 'wedge', { top: 'mwDark' }); var T = [81.6, -908.9, 111.6, -908.9, 111.6, -915, 83.9, -948.2, 81.6, -948.2]; k.prism(T, 62.8, 218.8, 'wedge', { top: 'mwDark' }); for (var i = 0; i < 10; i += 2) k.tube([[T[i], 62, T[i + 1]], [T[i], 218.8, T[i + 1]]], 0.12, 3, 'mwDark'); ground(k, [81.6, -951.1, 107, -908.9], 60); },
    detail: function (k) { entry(k, 94, -951.1, PI, 6, 5, 'mwDark'); }
  });
  // CitySpire, 56th Street (1987): eight sides, wings that fall away, a green ribbed dome
  S('cspi', { bay: 2.9, fh: 3.6, w: 1.7, h: 2.0, sill: 0.8, n: 2, mw: 0.1, dep: 0.15, px: 1, py: 1, tex: 'stone', wall: '#b9aa98', mu: '#4b5357', gl: '#b9c8d0', f0: 0.16, bl: 0.35, e: 0.6, grit: 0.4, span: 1, sp: '#7f8a8c' }); S('cspiP', { kind: 0 }, 'cspi');
  L.add('cityspire', {
    x: 90, z: -856, near: 150, high: 60, cut: [[91.8, -854.6, 3]],
    shell: function (k) {
      stack(k, [[[51.3, -871.6, 51.2, -847.8, 66.2, -847.8, 66.3, -841.4, 119.5, -841.4, 119.6, -871.5], 0, 24], [[60.5, -853.5, 69.4, -846.2, 116.1, -845.2, 119.5, -848.4, 119.5, -863.1, 113, -867.8, 70.7, -867.8, 60.6, -861.1], 24, 95.5], [[64.8, -852.2, 72, -850, 85.3, -844.1, 102.7, -844, 118.3, -850.5, 118.3, -861.1, 102.8, -867.8, 84.8, -867.9, 66.8, -861.7], 95.5, 157], [[70.6, -850.8, 81.2, -849.3, 87, -844.1, 100.8, -844, 106, -849.3, 116.9, -851.1, 116.9, -860.5, 105.5, -862.8, 100.8, -867.8, 87.1, -867.9, 80.8, -863, 72.5, -862.8], 157, 205.4], [[81.7, -850.4, 88.6, -844.1, 99.7, -844, 105.9, -850.6, 105.9, -861.2, 99.8, -867.8, 88.6, -867.9, 81.7, -861.4], 205.4, 231]], 'cspi', 'cspiP', { b: 6 });
      k.flood = ['#d8ffe9', 0.7, 0.5, 230, 252]; k.lathe(93.8, -856, [[12.4, 231.6], [11.9, 233.5], [10.8, 238], [8.8, 242.4], [6, 246], [3, 248.4], [0, 249.4]], 16, 'copper', { turn: PI / 16 }); for (var i = 0; i < 8; i++) { var a = i * PI / 4 + PI / 8, p = function (r, y) { return [93.8 + Math.sin(a) * r, y, -856 + Math.cos(a) * r]; }; k.tube([p(12.7, 231), p(12.1, 233.5), p(11, 238.1), p(9, 242.6), p(6.1, 246.3), p(0.5, 249.8)], 0.32, 3, 'cspiP'); } k.lathe(93.8, -856, [[0.8, 249], [0.6, 251], [0, 256]], 6, 'copper'); k.flood = null; ground(k, [60, -871.5, 119.5, -841.4], 60);
    },
    detail: function (k) { entry(k, 92, -871.5, PI, 6, 5, 'cspiP'); }
  });

  // ------------------------------------------------------------------ 1 Central Park West (1970, refaced 1997): a bronze slab, and a steel globe where the circle opens
  S('cpw', { bay: 1.55, fh: 3.75, w: 1.3, h: 2.9, sill: 0.45, wall: '#8a6f45', sp: '#5b4a31', mu: '#a1834f', gl: '#c9b78f', f0: 0.32, bl: 0.15, e: 0.3, metal: 0.8, lit: 0.6 }, 'mwGlass'); S('cpwP', { kind: 0 }, 'cpw');
  L.add('cpw1', {
    x: -308, z: -1254, near: 190, high: 60, cut: [[-307.9, -1255.2, 3]],
    shell: function (k) { var P = [-321.4, -1276.2, -321.2, -1236.6, -315.7, -1236.6, -315.6, -1228.9, -301.2, -1229, -301.2, -1236.8, -295.8, -1236.9, -295.8, -1276.5]; k.prism(P, 0, 8, 'mwLobby', { t: 0.4 }); k.prism(P, 8, 172, 'cpw', { t: 1, top: 'gravel' }); k.prism(rect(-319, -1269, -299.4, -1240.4), 172, 177.7, 'cpwP', { top: 'gravel' }); P.forEach(function (v, i) { if (!(i & 1)) k.box(v, P[i + 1], 0.9, 0.9, 0, 173, 'cpwP', { plain: true }); }); ground(k, [-321, -1276, -296, -1237], 60); },
    detail: function (k) { entry(k, -308.4, -1229, 0, 6, 5, 'cpwP'); var i, x = -303, z = -1212, y = 6.4, r = 4.6; for (i = 0; i < 6; i++) { var a = i * PI / 6, j, p = []; for (j = 0; j <= 18; j++) { var b = j * PI / 9; p.push([x + Math.sin(b) * Math.cos(a) * r, y + Math.cos(b) * r, z + Math.sin(b) * Math.sin(a) * r]); } k.tube(p, 0.07, 4, 'mwSteel'); } for (i = 1; i < 6; i++) { p = []; var h = Math.cos(i * PI / 6) * r, q = Math.sin(i * PI / 6) * r; for (j = 0; j <= 18; j++) p.push([x + Math.cos(j * PI / 9) * q, y + h, z + Math.sin(j * PI / 9) * q]); k.tube(p, 0.07, 4, 'mwSteel'); } k.lathe(x, z, [[0, 3.4], [1.6, 3.7], [2.6, 5], [2.9, 6.4], [2.6, 7.8], [1.6, 9.1], [0, 9.4]], 14, 'mwSteel'); k.lathe(x, z, [[1.6, 0.1], [1.4, 0.7], [0.5, 1], [0.45, 2.2]], 12, 'granite'); k.solid(x, z, 1.5, 1.5, 0, 3); }
  });

  // ------------------------------------------------------------------ the hotels on Central Park South. The rooftop name is ours: Sutter House
  S('essx', { bay: 2.9, fh: 3.35, w: 1.35, h: 1.9, sill: 0.75, n: 1, dep: 0.22, px: 2, py: 2, tex: 'brickbuff', wall: '#a8967f', mu: '#4b463c', bl: 0.45, e: 0.8, grit: 0.7 }); S('essxP', { kind: 0, tex: 'stone', wall: '#c2b59d' }, 'essx'); S('redsign', { kind: 4, tex: 'stucco', wall: '#ff2a1a', sp: '#b3201a', glow: 1.7, grit: 0 });
  L.add('essexHouse', {
    x: 75, z: -1092, near: 170, high: 60, cut: [[76.8, -1091.2, 3]],
    shell: function (k) {
      stack(k, [[rect(42.7, -1122.5, 107, -1061.8), 0, 6.7, 'winStd'], [[42.7, -1122.5, 107, -1122.5, 107, -1108.5, 91.7, -1108.4, 91.7, -1082.4, 107, -1074.7, 107, -1061.8, 42.7, -1061.9, 42.7, -1074.9, 57.5, -1082.4, 57.5, -1107.8, 42.7, -1107.8], 6.7, 41.9], [[59, -1122.5, 90, -1122.5, 91.7, -1082.4, 84, -1082.3, 84.7, -1063.7, 64.5, -1064, 65, -1082.3, 57.5, -1082.4], 41.9, 56], [[57.5, -1082.4, 65, -1082.4, 65.1, -1077.8, 83.9, -1077.6, 84.1, -1082.4, 91.7, -1082.4, 91.7, -1100.8, 83.9, -1100.9, 83.8, -1116.7, 65.3, -1116.7, 65.3, -1100.9, 57.5, -1100.8], 56, 94.7], [[61, -1083.4, 88.5, -1083.4, 88.5, -1100, 83.8, -1100, 83.8, -1113.5, 65.3, -1113.5, 65.3, -1100, 61, -1100], 94.7, 121], [[65.3, -1083.4, 88.5, -1083.4, 88.5, -1100, 83.8, -1100, 83.8, -1113.5, 65.3, -1113.5], 121, 128], [rect(65.8, -1106.5, 83.5, -1086), 128, 137]], 'essx', 'essxP');
      k.prism(rect(68, -1100, 82, -1088), 137, 142.5, 'essxP', { top: 'gravel' }); k.prism(rect(70, -1097, 81, -1090), 142.5, 149, 'essxP', { top: 'gravel' });
      // steel scaffold with red letters, on the side of the park and on the other
      [[-1108, PI], [-1085, 0]].forEach(function (f) { k.at(74.5, f[0], f[1], 0); [-10, -3.5, 3.5, 10].forEach(function (x) { k.tube([[x, 128, -0.3], [x, 146, -0.3]], 0.14, 4, 'steel'); }); [136.4, 141, 145.8].forEach(function (y) { k.tube([[-12.6, y, -0.3], [12.6, y, -0.3]], 0.1, 4, 'steel'); }); k.at(74.5, f[0], f[1], 136); letters(k, 'SUTTER', 5.3, 4.1, 'redsign', 1); letters(k, 'HOUSE', 0.3, 4.1, 'redsign', 1); }); k.at(); ground(k, [42.7, -1122.5, 107, -1061.8], 40);
    },
    detail: function (k) { entry(k, 74.8, -1122.5, PI, 7, 4.6, 'gilt'); k.at(74.8, -1122.5, PI); [-5, 5].forEach(function (x) { k.box(x, 0.3, 1.4, 0.6, 0, 14, 'essxP', { plain: true }); k.quad([x - 0.5, 6, 0.65], [x + 0.5, 6, 0.65], [x + 0.5, 13, 0.65], [x - 0.5, 13, 0.65], 'gilt'); }); k.at(); }
  });
  S('hamp', { bay: 3.1, fh: 3.35, w: 1.5, h: 1.9, sill: 0.75, n: 1, dep: 0.2, px: 2, py: 2, tex: 'brickbuff', wall: '#ded6c4', mu: '#5b5a54', bl: 0.45, e: 0.9, grit: 0.5 }); S('hampP', { kind: 0 }, 'hamp');
  L.add('hampshire', {
    x: 123, z: -1104, near: 160, high: 60, cut: [[122, -1108.9, 3]],
    shell: function (k) {
      stack(k, [[[107, -1095, 118.8, -1095, 118.8, -1085, 139.2, -1085, 139.2, -1122.5, 107, -1122.5], 0, 6.6, 'winStd'], [rect(107, -1122.5, 139.2, -1094.6), 6.6, 72.6], [rect(107, -1119.4, 139.2, -1094.6), 72.6, 91], [rect(107, -1115.8, 139.2, -1094.6), 91, 105.4], [rect(112.6, -1115, 133.6, -1108), 105.4, 113.4], [rect(107, -1112, 139.2, -1094.6), 105.4, 121]], 'hamp', 'hampP');
      // the green roof, very steep, a chimney at each end and round windows of dormers
      k.gable(108.6, 137.6, -1111, -1095.2, 121.6, 137, 'copper', 'hampP', 0.3); [108.4, 137.8].forEach(function (x) { k.box(x, -1103, 2.2, 6.4, 118, 139.5, 'hampP', { plain: true }); k.cornice(rect(x - 1.1, -1106.2, x + 1.1, -1099.8), 137.4, [[0, 0], [0.35, 0.3], [0.35, 1.2], [0, 1.4]], 'hampP'); }); for (var i = 0; i < 4; i++) [-1, 1].forEach(function (q) { var x = 113 + i * 6.8, z = -1103.1 + q * 6.3; k.box(x, z, 2.2, 3, 121.8, 125.6, 'hamp', { plain: true, top: 'copper' }); }); ground(k, [107, -1122.5, 139.2, -1095], 40);
    },
    detail: function (k) { entry(k, 123, -1122.5, PI, 5, 4.4, 'hampP'); }
  });

  // ------------------------------------------------------------------ The Plaza (1907), a chateau blown up to nineteen floors: white brick, green slates, a round turret on each corner of the avenue
  S('plz', { bay: 3.3, fh: 3.7, w: 1.35, h: 2.3, sill: 0.7, n: 1, dep: 0.3, px: 2, py: 2, tex: 'brickbuff', wall: '#e2dccd', mu: '#6d6b62', bl: 0.5, e: 1.2, grit: 0.45 }); S('plzM', { tex: 'stucco', wall: '#dcd6c8', jw: 1.6, jh: 0.8, w: 1.6, h: 3, fh: 5 }, 'plz'); S('plzP', { kind: 0, tex: 'stucco', wall: '#dcd6c8', jw: 0, jh: 0 }, 'plz'); S('plzR', { kind: 0, tex: 'tar', wall: '#64736a', rough: 0.7, grit: 0.7 });
  L.add('plaza', {
    x: 467, z: -1092, near: 230, high: 40, local: true, cut: [[471.7, -1090.7, 3]],
    shell: function (k) {
      var A = L.wound([419.5, -1091.5, 419.8, -1062, 506.5, -1061.5, 506.5, -1123, 430.9, -1122.9, 433.8, -1091.8]), B = L.wound([425, -1081.8, 425.3, -1062, 506.5, -1061.5, 506.5, -1123, 430.9, -1122.9, 433.8, -1093.3, 447.8, -1099, 468.3, -1099, 470.8, -1104, 483.3, -1104, 486.3, -1079.8, 467.5, -1081.8]);
      k.flood = ['#fff0d2', 0.9, 0.35, 0, 90]; k.prism(A, 0, 12.5, 'plzM', { b: 0.8, t: 0.6, top: 'gravel' }); k.cornice(A, 11.8, [[0, 0], [0.5, 0.3], [0.5, 0.8], [0, 1.1]], 'plzP'); k.prism(B, 12.5, 58, 'plz', { t: 0.6 }); [20, 50].forEach(function (y) { k.cornice(B, y, [[0, 0], [0.4, 0.2], [0.7, 0.7], [0, 1]], 'plzP'); }); k.cornice(B, 57, [[0, 0], [0.5, 0.3], [1.3, 1], [1.3, 1.6], [0, 2]], 'plzP');
      // the copper roof slopes to the three streets only, steep first, then flatter (the scan's cut through it); round the court the walls go straight up
      var RF = [[0, 58.8], [1.3, 68], [3.5, 75], [6.5, 80], [10, 84.4], [13, 86.4]], ring = function (d) { return B.map(function (v, i) { return i % 2 ? (v < -1120 ? v + d : v > -1063 ? v - d : v) : v > 505 ? v - d : v; }); };
      for (var q = 0; q < 5; q++) for (var U = ring(RF[q][0]), O = ring(RF[q + 1][0]), i = 0, n = B.length / 2; i < n; i++) { var j = (i + 1) % n, st = B[i * 2] > 505 && B[j * 2] > 505 || B[i * 2 + 1] < -1120 && B[j * 2 + 1] < -1120 || B[i * 2 + 1] > -1063 && B[j * 2 + 1] > -1063; k.quad([U[j * 2], RF[q][1], U[j * 2 + 1]], [U[i * 2], RF[q][1], U[i * 2 + 1]], [O[i * 2], RF[q + 1][1], O[i * 2 + 1]], [O[j * 2], RF[q + 1][1], O[j * 2 + 1]], st ? 'plzR' : 'plz', st ? { plain: true } : { u: 0 }); }
      k.cap(ring(13), 86.4, 'gravel'); k.prism(L.wound([425, -1081.8, 467.5, -1081.8, 486.3, -1079.8, 483.3, -1104, 470.8, -1104, 468.3, -1099, 447.8, -1099, 433.8, -1093.3]), 12.5, 19.4, 'plzM', { b: 0.8, top: 'gravel' }); k.box(453, -1077.8, 40, 8, 86.4, 93, 'plzP', { plain: true, top: 'gravel' }); k.box(479.5, -1077, 13, 5.5, 86.4, 91.4, 'plzP', { plain: true, top: 'gravel' });
      // dormers in two rows along the park and the avenue, big gables in the middle of both sides
      var dorm = function (x, z, yaw, n, w) { k.at(x, z, yaw); for (var i = 0; i < n; i++) { var u = (i - (n - 1) / 2) * w; k.box(u, -1.4, 1.9, 3, 60, 63.6, 'plzP', { plain: true, top: 'plzR' }); k.quad([u - 0.6, 60.6, 0.14], [u + 0.6, 60.6, 0.14], [u + 0.6, 62.9, 0.14], [u - 0.6, 62.9, 0.14], 'winBig'); k.poly([[u - 1.1, 63.6, 0.15], [u + 1.1, 63.6, 0.15], [u, 65.2, 0.15]], 'plzP'); if (i & 1) k.box(u, -2, 1.5, 2.8, 67.4, 70,  'plzP', { plain: true, top: 'plzR' }); } k.at(); };
      dorm(506.5, -1092, PI / 2, 14, 3.4); dorm(468.6, -1122.9, PI, 17, 3.6); dorm(466, -1061.7, 0, 19, 3.7);
      [[506.6, -1092, PI / 2, 15], [468.6, -1123, PI, 16]].forEach(function (g) { k.at(g[0], g[1], g[2]); k.box(0, -3, g[3], 7, 58, 68, 'plz', { top: 'plzR', t: 0.4 }); k.poly([[-g[3] / 2 - 0.5, 68, 0.5], [g[3] / 2 + 0.5, 68, 0.5], [0, 88, 0.5]], 'plzP'); k.quad([g[3] / 2 + 0.6, 68, 0.6], [g[3] / 2 + 0.6, 68, -13], [0, 88.4, -13], [0, 88.4, 0.6], 'plzR', { plain: true }); k.quad([-g[3] / 2 - 0.6, 68, -13], [-g[3] / 2 - 0.6, 68, 0.6], [0, 88.4, 0.6], [0, 88.4, -13], 'plzR', { plain: true }); k.quad([-1.6, 69.4, 0.56], [1.6, 69.4, 0.56], [1.6, 73.4, 0.56], [-1.6, 73.4, 0.56], 'winBig'); k.at(); });
      [[504.4, -1121], [504.4, -1063.6], [433, -1120.8]].forEach(function (t) { k.lathe(t[0], t[1], [[4.2, 12.5], [4.2, 60]], 14, 'plz', { win: 26.4 }); k.lathe(t[0], t[1], [[4.2, 60], [4.9, 60.8], [4.9, 61.6], [4.2, 62]], 14, 'plzP'); k.lathe(t[0], t[1], [[4.2, 62], [4.2, 69.6]], 14, 'plz', { win: 26.4 }); k.lathe(t[0], t[1], [[4.9, 69.6], [4.4, 71], [3.6, 76], [2.6, 81.5], [1.3, 86], [0.5, 88.4], [0.5, 90], [0, 93.6]], 14, 'plzR'); });
      k.flood = null; ground(k, [434, -1123, 506.5, -1061.5], 50); k.solid(427, -1077, 8, 15, 0, 50);
    },
    detail: [function (k) {
      // the avenue's door: a porch of six columns, a glass canopy, flags over it
      k.at(506.5, -1092, PI / 2); k.flood = ['#fff0d2', 0.9, 0.35, 0, 90]; k.box(0, 1.8, 17, 3.6, 0, 1, 'granite', { plain: true }); k.steps(0, 3.6, 11, 1, 6, 'granite'); k.row([-7.5, -4.5, -1.6, 1.6, 4.5, 7.5], 2.8, 0.42, 1, 7.4, 'plzP', { order: 0, n: 12 }); k.beam(-8.3, 8.3, 3.4, 3.4, 7.4, 1.5, 'plzP'); k.balustrade(-8.2, 8.2, 3.2, 8.9, 1, 'plzP'); [-3, 0, 3].forEach(function (x) { k.quad([x - 1.1, 1, 0.1], [x + 1.1, 1, 0.1], [x + 1.1, 4.4, 0.1], [x - 1.1, 4.4, 0.1], 'door'); }); k.flood = null; k.box(0, 5.4, 11, 4, 5.4, 5.8, 'gilt', { under: true });
      [-10, -5, 0, 5, 10].forEach(function (x, i) { k.flagpole(x, 12, 0.5, 7, 0.95); }); k.solid(508.3, -1092, 1.8, 8.5, 0, 1); k.at();
    }, function (k) {
      k.at(468.6, -1122.9, PI); k.box(0, 1.6, 12, 3.2, 5, 5.5, 'gilt', { under: true }); k.quad([-2.4, 0.05, 0.12], [2.4, 0.05, 0.12], [2.4, 4.4, 0.12], [-2.4, 4.4, 0.12], 'door'); for (var i = -8; i < 9; i++) if (Math.abs(i) > 1) { k.box(i * 4.2, 0.25, 2.6, 0.5, 6.2, 6.7, 'plzP', { under: true }); k.quad([i * 4.2 - 1, 1, 0.12], [i * 4.2 + 1, 1, 0.12], [i * 4.2 + 1, 5.8, 0.12], [i * 4.2 - 1, 5.8, 0.12], 'winBig'); } k.at();
    }]
  });

  // ------------------------------------------------------------------ the Shed, 30th Street (2019): a quilted shell on wheels taller than a man, drawn out over its square
  S('quilt', { kind: 4, tex: 'stucco', wall: '#d8e6ff', sp: '#dbe1e4', glow: 0.55, rough: 0.35, grit: 0.12 });
  L.add('shed', {
    x: -1002, z: 1148, near: 210, cut: [], local: true,
    shell: function (k) {
      k.prism(rect(-1034, 1127, -1006, 1169), 0, 34, 'hy', { top: 'gravel' }); var x0 = -1007, x1 = -972, z0 = 1125, z1 = 1171, H = 37, r = 6, i, j, prof = [[z1, 3]]; for (i = 0; i <= 4; i++) { var a = i * PI / 8; prof.push([z1 - r + Math.cos(a) * r, H - r + Math.sin(a) * r]); } for (i = 0; i <= 4; i++) { a = PI / 2 + i * PI / 8; prof.push([z0 + r + Math.cos(a) * r, H - r + Math.sin(a) * r]); } prof.push([z0, 3]);
      k.flood = ['#eaf2ff', 1.1, 0.8, 0, 38]; for (i = 0; i + 1 < prof.length; i++) { var p = prof[i], q = prof[i + 1]; k.poly([[x0, p[1], p[0]], [x1, p[1], p[0]], [x1, q[1], q[0]], [x0, q[1], q[0]]], 'quilt', { win: true }); } k.poly(prof.map(function (p) { return [x1, p[1], p[0]]; }), 'quilt', { win: true, n: [1, 0, 0] });
      // the steel that carries it: slanted ribs over sides and roof, and crossed bars on the front
      for (j = 0; j < 4; j++) for (i = 0; i + 1 < prof.length; i++) { p = prof[i]; q = prof[i + 1]; var t = i / (prof.length - 1), u = (i + 1) / (prof.length - 1), X = function (v) { var d = j * 11.67, w = Math.abs(v - 0.5) * 2; return x0 + Math.min(35, d + (j & 1 ? w : 1 - w) * 11.67 * (j < 3 ? 1 : 0)); }; k.tube([[X(t), p[1], p[0]], [X(u), q[1], q[0]]], 0.4, 4, 'mwSteel'); }
      for (i = 0; i < 4; i++) { var a0 = z0 + i * 11.5, b0 = a0 + 11.5; [[a0, 3, b0, 20], [b0, 3, a0, 20], [a0, 20, b0, 36.4], [b0, 20, a0, 36.4]].forEach(function (e) { bar(k, [x1, e[1], e[0]], [x1, e[3], e[2]], [1, 0, 0], 0.6, 'mwSteel', 0.25); }); } k.box(x1 + 0.2, 1148, 0.9, 46, 19.6, 20.4, 'mwSteel', { under: true });
      k.flood = null; [z0 - 0.2, z1 + 0.2].forEach(function (z) { k.box((x0 + x1) / 2, z, 35, 1.2, 2, 3.6, 'mwSteel', { under: true, plain: true }); k.solid((x0 + x1) / 2, z, 17.5, 0.7, 0, 30); }); k.solid(-1020, 1148, 14, 21, 0, 34); k.quad([x1 - 0.1, 0, z1], [x1 - 0.1, 0, z0], [x1 - 0.1, 3.2, z0], [x1 - 0.1, 3.2, z1], 'mwLobby'); k.solid(x1 - 0.3, 1148, 0.3, 22, 0, 30);
    },
    detail: function (k) { [1124.4, 1171.6].forEach(function (z) { for (var i = 0; i < 3; i++) { k.at(-1001 + i * 11.6, z, 0); var p = [], j; for (j = 0; j <= 12; j++) p.push([Math.sin(j * PI / 6) * 0.92, 0.98 + Math.cos(j * PI / 6) * 0.92, 0.7]); k.tube(p, 0.12, 5, 'mwSteel'); k.tube([[0, 0.98, -0.6], [0, 0.98, 1]], 0.86, 14, 'mwDark'); k.lathe(0, 0, [[0, 0], [0, 0]], 3, 'mwDark'); } }); k.at(); entry(k, -971.9, 1148, PI / 2, 12, 5, 'mwSteel'); }
  });
})();
