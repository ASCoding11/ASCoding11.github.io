/*
 * 14th to 34th Street, river to river (list `chelsea`, see MANHATTAN.md). This file: the pieces the whole district shares, and Madison Square.
 * More: chelsea-union.js (Union Square, Gramercy, the east side), chelsea-herald.js (Herald Square, Penn Station, NoMad), chelsea-mile.js
 * (Ladies' Mile), chelsea-west.js (Chelsea and the High Line). Outlines and low roofs come from the City's model (tools/landmarks/sect.py),
 * setbacks it doesn't have from the State's aerial photo (tools/landmarks/aerial.py), fronts from photos and landmark reports (credits/chelsea.md).
 *
 * L.D, the shared pieces (k: the kit; everything in the kit's present frame unless it takes an outline P):
 *   D.along(k, P, step, fn, { e, only, n })   puts the frame on every edge of P, outside = +z, and calls fn(u, i, edge, length) every `step` metres
 *   D.band(k, P, y, s, size)                  a plain moulding · D.crown(k, P, y, s, size) a full cornice, `size` metres out
 *   D.mansard(k, P, y0, y1, [[in, up 0..1]..], s)   a sloped or curved roof on an outline · D.dormers(k, P, y, { step, w, h, d, s, win, roof })
 *   D.text(k, 'WORDS', x, y, z, h, s, { t, deep, up, both, gap })   letters of flat strokes, h high, their middle at x; up: one under the other
 *   D.clock(k, x, y, z, r, { face, rim, hand, num })   · D.shops(k, P, h, { step, s, frame, only, awn, door })   a street floor of shop windows
 *   D.block(k, P)                             solid for the feet · D.tank(k, x, z, y)   a wooden water tank
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, D = L.D = {};

  D.along = function (k, P, step, fn, o) {
    o = o || {}; P = L.wound(P); var n = P.length / 2, i, e = o.e || 0;
    for (i = 0; i < n; i++) {
      if (o.only && o.only.indexOf(i) < 0) continue; var j = (i + 1) % n, x0 = P[i * 2], z0 = P[i * 2 + 1], x1 = P[j * 2], z1 = P[j * 2 + 1], l = Math.hypot(x1 - x0, z1 - z0); if (l < (o.min || 0.5)) continue;
      var dx = (x1 - x0) / l, dz = (z1 - z0) / l, yaw = Math.atan2(dz, -dx), m = o.n || Math.max(1, Math.round((l - 2 * e) / step)), a, st = (l - 2 * e) / m;
      for (a = 0; a < m + (o.ends ? 1 : 0); a++) { var u = e + (a + (o.ends ? 0 : 0.5)) * st; k.at(x1 - dx * u, z1 - dz * u, yaw); fn(u, a, i, l, st, m); }
    }
    k.at();
  };
  D.edge = function (k, P, i, fn, y) { P = L.wound(P); var n = P.length / 2, j = (i + 1) % n, x0 = P[i * 2], z0 = P[i * 2 + 1], x1 = P[j * 2], z1 = P[j * 2 + 1], l = Math.hypot(x1 - x0, z1 - z0); k.at((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2((z1 - z0) / l, -(x1 - x0) / l), y || 0); fn(l); k.at(); };
  D.band = function (k, P, y, s, q, o) { q = q || 0.35; k.cornice(P, y, [[0, 0], [q, q * 0.5], [q * 1.1, q * 1.5], [0, q * 1.8]], s, o); };
  D.crown = function (k, P, y, s, q, o) { q = q || 1; k.cornice(P, y, [[0, 0], [q * 0.15, q * 0.1], [q * 0.2, q * 0.6], [q * 0.8, q * 0.85], [q * 0.92, q * 1.25], [q, q * 1.3], [q, q * 1.5], [-0.3, q * 1.6]], s, o); };
  D.mansard = function (k, P, y0, y1, prof, s) { k.cornice(P, y0, prof.map(function (p) { return [-p[0], p[1] * (y1 - y0)]; }), s); };
  D.dormers = function (k, P, y, o) {
    var w = o.w || 1.8, h = o.h || 2.4, d = o.d || 1.6, back = o.back || 0; D.along(k, P, o.step || 4, function () {
      var z = -back, hp = o.peak == null ? w * 0.35 : o.peak; k.box(0, z - d / 2, w, d, y, y + h, o.s, { plain: true, top: hp ? null : o.s }); k.quad([-w * 0.36, y + h * 0.14, z + 0.03], [w * 0.36, y + h * 0.14, z + 0.03], [w * 0.36, y + h * 0.9, z + 0.03], [-w * 0.36, y + h * 0.9, z + 0.03], o.win || 'dWin');
      if (o.round) { var A = [], i; for (i = 0; i <= 6; i++) { var a = PI * i / 6; A.push([Math.cos(a) * w * 0.58, y + h + Math.sin(a) * w * 0.4]); } k.poly(A.map(function (p) { return [p[0], p[1], z + 0.08]; }), o.s, { n: [0, 0, 1] }); for (i = 0; i < 6; i++) k.quad([A[i][0], A[i][1], z + 0.08], [A[i][0], A[i][1], z - d], [A[i + 1][0], A[i + 1][1], z - d], [A[i + 1][0], A[i + 1][1], z + 0.08], o.roof || o.s, { plain: true }); }
      else if (hp) { var q = w * 0.6; k.poly([[-q, y + h, z + 0.1], [q, y + h, z + 0.1], [0, y + h + hp, z + 0.1]], o.s, { n: [0, 0, 1] }); k.quad([q, y + h, z + 0.1], [q, y + h, z - d], [0, y + h + hp, z - d], [0, y + h + hp, z + 0.1], o.roof || o.s, { plain: true }); k.quad([-q, y + h, z - d], [-q, y + h, z + 0.1], [0, y + h + hp, z + 0.1], [0, y + h + hp, z - d], o.roof || o.s, { plain: true }); }
    }, { e: o.e || 1, only: o.only, n: o.n, min: o.min || 3 });
  };

  // letters: strokes on a grid 4 wide and 6 high
  var FONT = {
    A: '0,0 0,4 1.2,6 2.8,6 4,4 4,0/0,2.4 4,2.4', B: '0,0 0,6 3,6 4,5 4,4 3,3.1 0,3.1/3,3.1 4,2.2 4,1 3,0 0,0', C: '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1', D: '0,0 0,6 2.8,6 4,4.8 4,1.2 2.8,0 0,0', E: '4,6 0,6 0,0 4,0/0,3.1 3,3.1', F: '4,6 0,6 0,0/0,3.1 3,3.1', G: '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,2.8 2.4,2.8',
    H: '0,0 0,6/4,0 4,6/0,3 4,3', I: '2,0 2,6', J: '4,6 4,1 3,0 1,0 0,1', K: '0,0 0,6/4,6 0.3,2.8/1.4,3.6 4,0', L: '0,6 0,0 4,0', M: '0,0 0,6 2,2.8 4,6 4,0', N: '0,0 0,6 4,0 4,6', O: '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0', P: '0,0 0,6 3,6 4,5 4,3.8 3,2.8 0,2.8', Q: '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0/2.6,1.6 4.2,-0.4', R: '0,0 0,6 3,6 4,5 4,3.8 3,2.8 0,2.8/2.2,2.8 4,0', S: '4,5 3,6 1,6 0,5 0,4 1,3.1 3,2.9 4,2 4,1 3,0 1,0 0,1',
    T: '0,6 4,6/2,6 2,0', U: '0,6 0,1 1,0 3,0 4,1 4,6', V: '0,6 2,0 4,6', W: '0,6 0.9,0 2,4 3.1,0 4,6', X: '0,0 4,6/0,6 4,0', Y: '0,6 2,3 4,6/2,3 2,0', Z: '0,6 4,6 0,0 4,0', "'": '2,6 1.6,4.6', '-': '0.8,3 3.2,3', '.': '1.8,0 2.2,0', ':': '1.9,1.6 2.1,1.6/1.9,4.2 2.1,4.2', '&': '4,0 0.6,4.4 0.8,5.6 1.8,6 2.8,5.4 2.6,4.2 0.3,2 0.2,0.8 1.2,0 2.6,0.2 4,2.4',
    0: '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0', 1: '0.9,4.8 2.2,6 2.2,0', 2: '0,5 1,6 3,6 4,5 4,3.8 0,0 4,0', 3: '0,5.2 1,6 3,6 4,5 4,4 3,3.1 1.4,3.1/3,3.1 4,2.2 4,1 3,0 1,0 0,0.8', 4: '3,0 3,6 0,2 4,2', 5: '4,6 0.4,6 0,3.2 2.8,3.6 4,2.6 4,1 3,0 1,0 0,0.8', 6: '3.6,6 1.4,5 0,2.6 0,1 1,0 3,0 4,1 4,2.4 3,3.4 1,3.4 0,2.2', 7: '0,6 4,6 1.4,0', 8: '1,3.1 0,4 0,5 1,6 3,6 4,5 4,4 3,3.1 1,3.1 0,2.2 0,1 1,0 3,0 4,1 4,2.2 3,3.1', 9: '0.4,0 2.6,1 4,3.4 4,5 3,6 1,6 0,5 0,3.6 1,2.6 3,2.6 4,3.8'
  };
  for (var ch in FONT) FONT[ch] = FONT[ch].split('/').map(function (l) { return l.split(' ').map(function (p) { return p.split(',').map(Number); }); });
  D.text = function (k, str, x, y, z, h, s, o) {
    o = o || {}; var q = h / 6, t = (o.t || 0.9) * q / 2, wd = (o.wide || 1) * q, gap = (o.gap || 1.7) * q, w = 4 * wd + gap, i, X = o.up ? x - 2 * wd : x - (str.length * w - gap) / 2, d = o.deep || 0;
    for (i = 0; i < str.length; i++) {
      var F = FONT[str[i]], ox = o.up ? X : X + i * w, oy = o.up ? y - (i + 1) * (h + gap) : y; if (!F) continue;
      F.forEach(function (l) {
        for (var j = 0; j + 1 < l.length; j++) {
          var ax = ox + l[j][0] * wd, ay = oy + l[j][1] * q, bx = ox + l[j + 1][0] * wd, by = oy + l[j + 1][1] * q, m = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / m * t, uy = (by - ay) / m * t, c = [[ax - ux + uy, ay - uy - ux], [bx + ux + uy, by + uy - ux], [bx + ux - uy, by + uy + ux], [ax - ux - uy, ay - uy + ux]];
          k.quad([c[0][0], c[0][1], z], [c[1][0], c[1][1], z], [c[2][0], c[2][1], z], [c[3][0], c[3][1], z], s, { n: [0, 0, 1], plain: true });
          if (o.both) k.quad([c[1][0], c[1][1], z - d], [c[0][0], c[0][1], z - d], [c[3][0], c[3][1], z - d], [c[2][0], c[2][1], z - d], s, { n: [0, 0, -1], plain: true });
          if (d) for (var e = 0; e < 4; e++) { var a = c[e], b = c[(e + 1) % 4]; k.quad([b[0], b[1], z], [a[0], a[1], z], [a[0], a[1], z - d], [b[0], b[1], z - d], o.side || s, { plain: true }); }
        }
      });
    }
  };
  D.disc = function (k, x, y, z, r, s, n, r0) { var P = [], i; n = n || 24; if (r0) { for (i = 0; i < n; i++) { var a = i / n * PI * 2, b = (i + 1) / n * PI * 2; k.quad([x + Math.sin(b) * r0, y + Math.cos(b) * r0, z], [x + Math.sin(a) * r0, y + Math.cos(a) * r0, z], [x + Math.sin(a) * r, y + Math.cos(a) * r, z], [x + Math.sin(b) * r, y + Math.cos(b) * r, z], s, { n: [0, 0, 1], plain: true }); } return; } for (i = 0; i < n; i++) P.push([x + Math.cos(i / n * 2 * PI) * r, y + Math.sin(i / n * 2 * PI) * r, z]); k.poly(P, s, { n: [0, 0, 1] }); };
  // num: true draws the numerals here, 'near' leaves them out: call D.numerals from the detail
  D.numerals = function (k, x, y, z, r, s) { for (var i = 0; i < 12; i++) { var a = i * PI / 6; D.text(k, String(i || 12), x + Math.sin(a) * r * 0.77, y + Math.cos(a) * r * 0.77 - r * 0.12, z + 0.03, r * 0.24, s, { t: 1.6, gap: 1.5 }); } };
  D.clock = function (k, x, y, z, r, o) {
    o = o || {}; var hd = o.hand || 'sash', i, bar = function (a, r0, r1, w, zz) { var c = Math.cos(a), q = Math.sin(a), p = function (u, v) { return [x + q * v + c * u, y + c * v - q * u, zz]; }; k.quad(p(-w, r0), p(w, r0), p(w * 0.7, r1), p(-w * 0.7, r1), hd, { n: [0, 0, 1], plain: true }); };
    if (o.rim) D.disc(k, x, y, z + 0.02, r * 1.16, o.rim, o.n, r); D.disc(k, x, y, z, r, o.face || 'clockface', o.n);
    if (o.num === true) D.numerals(k, x, y, z, r, hd); else if (!o.num) for (i = 0; i < 12; i++) bar(i * PI / 6, r * 0.76, r * 0.93, r * (i % 3 ? 0.025 : 0.045), z + 0.03);
    bar(PI * 2 * (10.15 / 12), -r * 0.12, r * 0.52, r * 0.075, z + 0.05); bar(PI * 2 * 0.155, -r * 0.16, r * 0.84, r * 0.055, z + 0.06); D.disc(k, x, y, z + 0.07, r * 0.08, hd, 8);
  };
  // a street floor: windows between piers, a sill, a lintel. only: which edges; awn: a style for awnings
  D.shops = function (k, P, h, o) {
    o = o || {}; var fr = o.frame || 'granite', g = o.glass || 'dShop'; D.along(k, P, o.step || 5, function (u, i, e, l, st) {
      var w = st - (o.pier || 1); k.quad([-w / 2, 0.15, 0.06], [w / 2, 0.15, 0.06], [w / 2, h, 0.06], [-w / 2, h, 0.06], o.door && i % o.door === 1 ? 'door' : g, { n: [0, 0, 1] }); k.box(st / 2, 0.16, o.pier || 1, 0.5, 0.1, h + 0.25, fr, { plain: true }); if (i === 0) k.box(-st / 2, 0.16, o.pier || 1, 0.5, 0.1, h + 0.25, fr, { plain: true });
      if (o.awn && (!o.awnEvery || i % o.awnEvery === 0)) { var y = h * 0.78, r = 1.3; k.quad([-w / 2, y - 0.75, r], [w / 2, y - 0.75, r], [w / 2, y + 0.2, 0.1], [-w / 2, y + 0.2, 0.1], o.awn, { plain: true }); k.quad([w / 2, y + 0.2, 0.1], [w / 2, y - 0.75, r], [-w / 2, y - 0.75, r], [-w / 2, y + 0.2, 0.1], o.awn, { plain: true }); k.quad([-w / 2, y - 1.0, r], [w / 2, y - 1.0, r], [w / 2, y - 0.75, r], [-w / 2, y - 0.75, r], o.awn, { plain: true }); }
    }, { e: o.e == null ? 0.6 : o.e, only: o.only, min: 4 });
  };
  D.block = function (k, P, y1) { var a = 1e9, b = -1e9, c = 1e9, d = -1e9, i; for (i = 0; i < P.length; i += 2) { a = Math.min(a, P[i]); b = Math.max(b, P[i]); c = Math.min(c, P[i + 1]); d = Math.max(d, P[i + 1]); } k.solid((a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, 0, y1); };
  D.tank = function (k, x, z, y, r) { r = r || 1.9; for (var i = 0; i < 4; i++) { var a = PI / 4 + i * PI / 2; k.box(x + Math.sin(a) * r * 0.75, z + Math.cos(a) * r * 0.75, 0.18, 0.18, y, y + 2.6, 'sash', { plain: true, top: null }); } k.cap([x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r], y + 2.6, 'sash', { down: true }); k.lathe(x, z, [[r, y + 2.6], [r * 0.97, y + 6.2], [r * 1.08, y + 6.2], [0, y + 7.9]], 10, 'dTank'); };
  // a simple tower: levels of [y0, y1, style, options], a flat roof
  D.stack = function (k, P, lv, roof) { lv.forEach(function (l) { k.prism(P, l[0], l[1], l[2], l[3]); }); if (roof) k.cap(P, lv[lv.length - 1][1], roof); };
  D.flag = function (k, x, y, z, w, s) { var h = w * 0.55, i, p = [[x, z], [x + w * 0.33, z + 0.22], [x + w * 0.66, z - 0.15], [x + w, z + 0.12]]; for (i = 0; i < 3; i++) { var a = p[i], b = p[i + 1], c = [[a[0], y, a[1]], [b[0], y - 0.1, b[1]], [b[0], y + h - 0.1, b[1]], [a[0], y + h, a[1]]]; k.quad(c[0], c[1], c[2], c[3], s, { plain: true }); k.quad(c[1], c[0], c[3], c[2], s, { plain: true }); } };

  S('dWin', { kind: 1, bay: 1.3, fh: 2.2, w: 1.24, h: 2.14, sill: 0.03, n: 1, dep: 0.1, px: 1, py: 2, fr: 0.07, wall: '#3a3630', mu: '#d8d2c4', e: 0, bl: 0.4, tex: 'stucco', grit: 0.3 });
  S('dShop', { kind: 1, bay: 2.0, fh: 4, w: 1.94, h: 3.94, sill: 0.03, n: 1, dep: 0.12, px: 1, py: 1, fr: 0.05, wall: '#2c2d2c', mu: '#33342f', e: 0, bl: 0, lit: 5, tex: 'stucco', grit: 0.3 });
  S('dTank', { kind: 2, bay: 0, fh: 0.9, h: 0.06, w: 1, mw: 0, tex: 'planks', wall: '#6b5a48', sp: '#2c2824', rough: 0.9, e: 0 });
  S('neonR', { kind: 4, tex: 'stucco', wall: '#ff3a24', sp: '#a8261c', glow: 2.2, grit: 0 }); S('neonW', { wall: '#fff1d8', sp: '#e6e2d6', glow: 1.8 }, 'neonR'); S('neonB', { wall: '#6fb2ff', sp: '#5b7ea8', glow: 2 }, 'neonR'); S('neonY', { wall: '#ffc04a', sp: '#d29a35', glow: 2 }, 'neonR');
  S('white', { kind: 0, tex: 'stucco', wall: '#d8d5cc', rough: 0.6, grit: 0.5 }); S('black', { kind: 0, tex: 'stucco', wall: '#1d1e20', rough: 0.4, grit: 0.4 }); S('awnG', { kind: 0, tex: 'stucco', wall: '#24432f', grit: 0.4 }); S('awnR', { wall: '#7c1f1c' }, 'awnG'); S('awnK', { wall: '#26272a' }, 'awnG'); S('awnN', { wall: '#1e2c47' }, 'awnG');

  // ------------------------------------------------------------------ Metropolitan Life Tower (1909): a Venetian campanile, 213 m, four clocks 8 m across
  S('mlt', { kind: 1, bay: 7.4, fh: 3.95, w: 5.3, h: 2.15, sill: 0.95, n: 3, mw: 0.62, dep: 0.3, px: 1, py: 2, tex: 'stucco', wall: '#bcb6a9', mu: '#bcb6a9', jh: 0.66, jw: 0, bl: 0.45, e: 1.7, rough: 0.7, grit: 0.7 });
  S('mltP', { kind: 0, jh: 0 }, 'mlt'); S('mltQ', { kind: 0 }, 'mlt'); S('mltLog', { kind: 5, bay: 3.7, fh: 11.4, w: 2.4, h: 9.4, sill: 1.1, n: 1, dep: 1.4, px: 1, py: 1, jh: 0, e: 1.9, bl: 0, mu: '#4a4844' }, 'mlt'); S('mltTop', { kind: 1, bay: 3.4, fh: 4.6, w: 1.25, h: 1.7, sill: 1.6, n: 1, jh: 0.66, e: 1.6 }, 'mlt');
  S('mltRoof', { kind: 0, tex: 'stone', wall: '#b3ac9d', jh: 1.1, jw: 1.6, rough: 0.7 }); S('mltShop', { bay: 5.4, fh: 7, w: 3.8, h: 5.4, sill: 0.4, n: 1, px: 2, py: 2, dep: 0.5, bl: 0, lit: 2.5, e: 1.6 }, 'mlt');
  L.add('metLifeTower', {
    x: 763, z: 1689, near: 260, high: 90, cut: [[762.6, 1688.4, 3]],
    shell: function (k) {
      var P = [750.3, 1677.5, 776.2, 1677.5, 776.2, 1699.4, 750.3, 1699.4], Q = L.grow(P, -1.6), cx = 763.25, cz = 1688.45, i;
      k.prism(P, 0, 8, 'mltShop', { fl: 1, t: 1 }); k.prism(P, 8, 120, 'mlt', { fl: 28, n: 3 }); D.crown(k, P, 7.4, 'mltP', 0.8); D.band(k, P, 23.6, 'mltP', 0.4); D.band(k, P, 111.4, 'mltP', 0.5);
      k.flood = ['#fff0d6', 0.15, 1.1, 112, 152]; k.prism(P, 120, 131.6, 'mltLog', { fl: 1 }); D.band(k, P, 119.6, 'mltP', 0.55); k.prism(P, 131.6, 135.6, 'mltQ'); D.crown(k, P, 133.6, 'mltP', 1.9); k.cap(P, 136.4, 'mltP');
      k.prism(Q, 136, 150.4, 'mltTop', { fl: 3 }); D.crown(k, Q, 149.4, 'mltP', 0.9); k.cap(Q, 150.9, 'mltP');
      // the pyramid: four stone slopes, slightly swept, dormers in three rows
      k.flood = ['#fff0d6', 1.0, 1.4, 150, 182]; k.lathe(0, 0, [[0, 0], [0, 0]], 3, 'mltP'); var lv = [[150.9, 10.2, 8.4], [156, 9.0, 7.5], [181.4, 3.7, 3.6]];
      for (i = 0; i < 2; i++) { var a = lv[i], b = lv[i + 1], A = [[cx - a[1], a[0], cz + a[2]], [cx + a[1], a[0], cz + a[2]], [cx + a[1], a[0], cz - a[2]], [cx - a[1], a[0], cz - a[2]]], B = [[cx - b[1], b[0], cz + b[2]], [cx + b[1], b[0], cz + b[2]], [cx + b[1], b[0], cz - b[2]], [cx - b[1], b[0], cz - b[2]]]; for (var j = 0; j < 4; j++) { var q = (j + 1) % 4; k.poly([A[j], A[q], B[q], B[j]], 'mltRoof'); } }
      for (i = 0; i < 4; i++) { var yaw = i * PI / 2, hw = i & 1 ? 1 : 0; [[156.2, 4], [162.5, 3], [168.6, 2], [174.3, 1]].forEach(function (r) { var t = (r[0] - 156) / 25.4, reach = hw ? 9 - t * 5.3 : 7.5 - t * 3.9, half = hw ? 7.5 - t * 3.9 : 9 - t * 5.3; for (var m = 0; m < r[1]; m++) { k.at(cx, cz, yaw); var x = (m - (r[1] - 1) / 2) * half * 2 / (r[1] + 0.2); k.box(x, reach - 0.35, 1.0, 1.3, r[0], r[0] + 1.7, 'mltP', { plain: true }); k.quad([x - 0.33, r[0] + 0.35, reach + 0.32], [x + 0.33, r[0] + 0.35, reach + 0.32], [x + 0.33, r[0] + 1.45, reach + 0.32], [x - 0.33, r[0] + 1.45, reach + 0.32], 'sash'); } }); }
      // the lantern: a gallery, eight columns round a glowing room, a gilded dome and spire
      k.at(); k.flood = ['#fff0d6', 1.5, 1.2, 180, 200]; k.box(cx, cz, 9.6, 9.2, 181.4, 183, 'mltP', { plain: true, under: true }); k.cornice([cx - 4.6, cz - 4.4, cx + 4.6, cz - 4.4, cx + 4.6, cz + 4.4, cx - 4.6, cz + 4.4], 183, [[0, 0], [0.1, 1.0], [-0.25, 1.0], [-0.25, 0]], 'mltP');
      k.lathe(cx, cz, [[3.3, 183], [3.3, 185.2], [2.3, 185.3]], 8, 'mltP', { flat: true }); k.lathe(cx, cz, [[1.9, 185.2], [1.9, 192.2]], 8, 'mltLamp', { flat: true }); for (i = 0; i < 8; i++) k.lathe(cx + Math.sin(i * PI / 4) * 2.75, cz + Math.cos(i * PI / 4) * 2.75, [[0.36, 185.2], [0.3, 192.2]], 6, 'mltP');
      k.lathe(cx, cz, [[2.2, 192.2], [3.5, 192.4], [3.6, 193.3], [2.9, 193.5]], 8, 'mltP', { flat: true }); k.flood = ['#ffd98a', 1.6, 1.6, 190, 215]; k.lathe(cx, cz, [[2.9, 193.5], [3.0, 194.8], [2.6, 196.9], [1.6, 198.6], [1.0, 199.6], [1.0, 201.4], [1.35, 201.7], [0.6, 203.6], [0.25, 206.4], [0.55, 207], [0.15, 208], [0.05, 213]], 8, 'gold', { flat: true });
      k.flood = null; for (i = 0; i < 4; i++) { k.at(cx, cz, i * PI / 2); D.clock(k, 0, 104.6, (i & 1 ? 12.95 : 10.95) + 0.42, 4.0, { face: 'mltFace', rim: 'mltHand', hand: 'mltHand', num: 'near', n: 28 }); k.box(0, (i & 1 ? 12.95 : 10.95) + 0.1, 9.8, 0.5, 99.6, 109.6, 'mltP', { plain: true }); }
      k.at(); D.block(k, P, 135);
    },
    detail: function (k) {
      var P = [750.3, 1677.5, 776.2, 1677.5, 776.2, 1699.4, 750.3, 1699.4]; D.along(k, P, 3.7, function () { k.box(0, 0.5, 0.5, 1.1, 132.2, 133.8, 'mltP', { plain: true, under: true }); }, { e: 1 });
      for (var i = 0; i < 4; i++) { k.at(763.25, 1688.45, i * PI / 2); D.numerals(k, 0, 104.6, (i & 1 ? 12.95 : 10.95) + 0.42, 4, 'mltHand'); } k.at();
      for (i = 0; i < 28; i++) if (i % 4 === 0) D.band(k, P, 8 + i * 4, 'mltP', 0.16); D.along(k, P, 6.4, function () { k.balustrade(-3, 3, 0.3, 119.9, 1.1, 'mltP'); }, { e: 1.6 });
      k.at(750.3, 1688.4, -PI / 2); k.box(0, 1.2, 9, 2.4, 5.3, 5.7, 'bronze', { under: true }); k.quad([-3, 0.15, 0.1], [3, 0.15, 0.1], [3, 5, 0.1], [-3, 5, 0.1], 'door'); [-3.9, 3.9].forEach(function (x) { k.column(x, 0.7, 0.42, 0.15, 6.6, 'mltP', { n: 10 }); });
    }
  });
  S('mltLamp', { kind: 4, tex: 'stucco', wall: '#fff0cc', sp: '#5c5a52', glow: 2.2, grit: 0 }); S('mltFace', { kind: 4, tex: 'stucco', wall: '#ffeec9', sp: '#a8a69c', glow: 0.75, grit: 0.35 }); S('mltHand', { kind: 0, tex: 'stucco', wall: '#2b3a3c', rough: 0.5, grit: 0.2 });

  // ------------------------------------------------------------------ Metropolitan Life North, 11 Madison (1932): the foot of a tower of a hundred storeys that was never built
  S('mln', { kind: 1, bay: 4.3, fh: 4.35, w: 2.5, h: 2.9, sill: 0.7, n: 2, mw: 0.5, dep: 0.4, px: 1, py: 3, span: 1, sp: '#a49b89', tex: 'stucco', wall: '#bab1a0', mu: '#565650', jh: 0.7, jw: 1.5, bl: 0.45, e: 0.8, rough: 0.72, grit: 0.75 }); S('mlnP', { kind: 0, jh: 0, jw: 0 }, 'mln'); S('mlnQ', { kind: 0 }, 'mln');
  S('mlnShop', { bay: 6.1, fh: 8, w: 4.2, h: 6.6, sill: 0.3, n: 1, mw: 0.12, span: 0, px: 3, py: 3, dep: 0.5, fr: 0.08, bl: 0, lit: 2.5, mu: '#6b5836', e: 1.4 }, 'mln');
  S('dVault', { kind: 1, bay: 3, fh: 11, w: 2.8, h: 10.6, sill: 0.2, n: 1, dep: 0.3, px: 3, py: 5, fr: 0.12, tex: 'stucco', wall: '#a89d86', mu: '#5b4a2c', bl: 0, lit: 4, e: 0.2 });
  function mirrorX(P, cz) { var Q = P.slice(), i; for (i = P.length - 2; i >= 0; i -= 2) Q.push(P[i], 2 * cz - P[i + 1]); return Q; }
  L.add('madison11', {
    x: 814, z: 1628.5, near: 260, high: 80, cut: [[814.2, 1628.5, 3], [826.1, 1670.5, 2]],
    shell: function (k) {
      // the outlines step in like a crystal: each step as the laser scan of 2017 has it
      var B = [749.8, 1599.2, 878.6, 1599.2, 878.6, 1657.9, 749.8, 1657.9], C = 9.4, T = [[41.4, 57.1, 4, [761.5, 1658, 761.5, 1655.9, 751.9, 1655.9, 751.9, 1646.5, 749.8, 1646.5, 749.8, 1610.9, 751.8, 1610.9, 751.8, 1601.3, 761.4, 1601.3, 761.4, 1599.1, 797.5, 1599.1, 808, 1603.1, 820, 1603.4, 830.5, 1599.1, 866.6, 1599.1, 866.6, 1600.9, 876.2, 1600.9, 876.2, 1610.4, 878.7, 1610.4, 878.7, 1646.3, 876.3, 1646.3, 876.4, 1655.8, 866.5, 1655.8, 866.5, 1658, 830.8, 1658, 819.8, 1653.4, 808, 1653.4, 797.3, 1658]],
        [57.1, 69, 3, [756.5, 1605.2, 766.3, 1604.7, 766.4, 1599.1, 792.7, 1599.1, 792.6, 1604.7, 807.6, 1611.2, 819.8, 1610.8, 835.6, 1604.9, 835.4, 1599.1, 862, 1599.1, 862, 1604.5, 871.7, 1605.3, 872, 1615.2, 878.7, 1615.1, 878.7, 1641.5, 872.2, 1641.6, 871.8, 1651.3, 861.8, 1652, 861.8, 1658, 835.4, 1658, 835.4, 1652, 819.9, 1646.1, 808.2, 1646.1, 792.6, 1652, 792.6, 1658, 766.4, 1658, 766.4, 1652.2, 756.4, 1651.6, 755.9, 1641.8, 749.8, 1641.8, 749.8, 1615.2, 755.8, 1615.2]],
        [69, 87.9, 4, [756.5, 1605.2, 767.6, 1604.7, 779.3, 1600.8, 794.7, 1605.8, 807.6, 1611.2, 819.8, 1610.8, 833.3, 1604.9, 848.5, 1601, 860.4, 1604.5, 871.7, 1605.3, 872, 1616.5, 876, 1628.5, 872.2, 1640.1, 871.8, 1651.3, 860.1, 1652, 848.5, 1655.8, 833.3, 1651.3, 819.9, 1646.1, 808.2, 1646.1, 794.7, 1651.3, 779.3, 1656.1, 767.8, 1652.2, 756.4, 1651.6, 755.9, 1640.2, 751.7, 1628.4, 755.9, 1616.6]],
        [87.9, 95.4, 2, [762.1, 1610.7, 767.5, 1610.7, 767.5, 1604.7, 779.3, 1600.8, 790.9, 1604.7, 790.9, 1612, 807.3, 1617, 820.7, 1617, 837, 1611.7, 837, 1604.8, 848.5, 1601, 860.4, 1604.5, 860.6, 1610.5, 865.8, 1610.8, 866.4, 1616.5, 872.2, 1616.5, 876, 1628.5, 872.2, 1640.1, 866.5, 1640.1, 866, 1645.7, 860.1, 1646.3, 860.1, 1652, 848.5, 1655.8, 837, 1651.9, 837, 1644.8, 820.9, 1639.6, 807.5, 1639.6, 791, 1644.8, 791, 1652.1, 779.3, 1656.1, 767.8, 1652.2, 767.8, 1646.5, 762.2, 1645.8, 761.4, 1640.3, 755.9, 1640.3, 751.7, 1628.4, 755.8, 1616.8, 761.6, 1616.8]],
        [95.4, 118, 5, [762.1, 1610.7, 779.2, 1606.5, 807.3, 1617, 820.7, 1617, 848.6, 1606.7, 865.8, 1610.8, 870.3, 1628.6, 866, 1645.7, 848.4, 1650.3, 820.9, 1639.6, 807.5, 1639.6, 779.3, 1650.4, 762.2, 1645.8, 757.7, 1628.6]],
        [118, 127.2, 2, [790.9, 1644.8, 784.4, 1628.5, 790.8, 1612, 807.3, 1617, 820.7, 1617, 837.2, 1612, 843.8, 1628.5, 837.1, 1644.8, 820.9, 1639.6, 807.5, 1639.6]],
        [127.2, 135.6, 2, [820.8, 1617, 824.8, 1628.3, 821, 1639.6, 807.4, 1639.6, 803.3, 1628.6, 807.2, 1617]],
        [118, 127.2, 0, [854.4, 1647.3, 854.4, 1635.9, 843.1, 1635.9, 843.1, 1647.3]],
        [118, 127.2, 0, [843, 1620.2, 854.3, 1620.2, 854.3, 1609.6, 843, 1609.6]]];
      // the street wall, open at its corners behind two tall arches each
      var body = [B[0] + C, B[1], B[2] - C, B[3], B[2] - C, B[3] + C, B[2], B[3] + C, B[2], B[5] - C, B[2] - C, B[5] - C, B[2] - C, B[5], B[0] + C, B[5], B[0] + C, B[5] - C, B[0], B[5] - C, B[0], B[1] + C, B[0] + C, B[1] + C];
      k.prism(body, 0, 17.4, 'mlnShop', { fl: 1, b: 0.6, t: 8.8, each: function (i) { return { 1: 1, 2: 1, 4: 1, 5: 1, 7: 1, 8: 1, 10: 1, 11: 1 }[i] ? { s: 'dVault', fl: 1, t: 4.4, b: 0 } : null; } });
      [[0, 0, 0], [1, 0, PI / 2], [1, 1, 0], [0, 1, PI / 2]].forEach(function (c, i) { var x = c[0] ? B[2] : B[0], z = c[1] ? B[5] : B[1], sx = c[0] ? -1 : 1, sz = c[1] ? -1 : 1, H = [k.arch(C / 2, 0.15, 6.2, 9.2, 12)], O = [0, 0, C, 0, C, 17.4, 0, 17.4]; void i;
        if (c[1]) k.face(c[0] ? x - C : x, z, c[0] ? x : x + C, z, 0, O, H, 'mlnQ', { deep: 1.5, rim: false }); else k.face(c[0] ? x : x + C, z, c[0] ? x - C : x, z, 0, O, H, 'mlnQ', { deep: 1.5, rim: false });
        if (c[0]) k.face(x, c[1] ? z : z + C, x, c[1] ? z - C : z, 0, O, H, 'mlnQ', { deep: 1.5, rim: false }); else k.face(x, c[1] ? z - C : z, x, c[1] ? z : z + C, 0, O, H, 'mlnQ', { deep: 1.5, rim: false });
        k.cap([x, z, x + sx * C, z, x + sx * C, z + sz * C, x, z + sz * C], 15.4, 'mlnP', { down: true }); k.solid(x + sx * 0.9, z + sz * 0.9, 0.9, 0.9, 0, 15); k.solid(x + sx * (C - 0.7), z + sz * 0.8, 0.8, 0.8, 0, 15); k.solid(x + sx * 0.8, z + sz * (C - 0.7), 0.8, 0.8, 0, 15); });
      k.prism(B, 17.4, 41.4, 'mln', { fl: 6 }); D.band(k, B, 17, 'mlnP', 0.4); k.cap(B, 41.4, 'gravel'); k.parapet(B, 41.4, 1.2, 'mlnP');
      k.flood = ['#fff2dc', 0.35, 0.8, 60, 136]; T.forEach(function (t) { k.prism(t[3], t[0], t[1], t[2] ? 'mln' : 'mlnP', { fl: t[2] || 1, t: t[1] - t[0] > 10 ? 1.6 : 0.6 }); k.cap(t[3], t[1], 'gravel'); D.band(k, t[3], t[1] - 0.5, 'mlnP', 0.22); RP.Villages.hard(k, t[3], t[0], t[1]); }); k.flood = null;
      k.box(826.3, 1667.8, 4.2, 19.8, 20, 27.4, 'mln', { under: true, fl: 2, top: 'gravel' });   // the bridge over 24th Street
      k.solid(814.2, 1628.5, 64.4 - C, 29.3, 0, 41.4); k.solid(814.2, 1628.5, 64.4, 29.3 - C, 0, 41.4);
    },
    detail: [function (k) {
      var B = [749.8, 1599.2, 878.6, 1599.2, 878.6, 1657.9, 749.8, 1657.9]; D.along(k, B, 12.2, function (u) { k.box(0, 0.14, 0.9, 0.5, 17.6, 41.2, 'mlnP', { plain: true }); k.box(0, 0.3, 1.5, 0.7, 39.6, 43.2, 'mlnP', { plain: true }); void u; }, { e: 12 }); k.cornice(B, 0.1, [[0, 0], [0.16, 0], [0.16, 1.5], [0, 1.6]], 'granite');
      // the arches' mouldings, lanterns hung in the corner halls, their bronze doors
      [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(function (c) { var x = c[0] ? 878.6 : 749.8, z = c[1] ? 1657.9 : 1599.2, sx = c[0] ? -1 : 1, sz = c[1] ? -1 : 1; k.at(x + sx * 4.7, z + sz * 4.7, 0); k.tube([[0, 15.4, 0], [0, 10.4, 0]], 0.04, 4, 'bronze'); k.lathe(0, 0, [[0, 7.9], [0.4, 8.3], [0.52, 10], [0.2, 10.5], [0, 10.5]], 6, 'mlnLamp', { flat: true });
        [[0, 0, sz < 0 ? 0 : PI], [1, 0, sx < 0 ? PI / 2 : -PI / 2]].forEach(function (f) { k.at(f[0] ? x : x + sx * 4.7, f[0] ? z + sz * 4.7 : z, f[2]); var A = k.arch(0, 0.15, 6.8, 9.2, 12), p = []; for (var i = 0; i < A.length; i += 2) p.push([A[i], A[i + 1], 0.06]); p.push(p.shift()); k.tube(p, 0.2, 5, 'mlnP'); }); });
    }]
  });
  S('mlnLamp', { kind: 4, tex: 'stucco', wall: '#ffd793', sp: '#b99a5a', glow: 3, grit: 0 });

  // ------------------------------------------------------------------ New York Life (1928): Cass Gilbert's limestone Gothic under a gilded pyramid
  S('nyl', { kind: 1, bay: 3.3, fh: 3.95, w: 2.3, h: 2.2, sill: 0.85, n: 2, mw: 0.42, dep: 0.3, px: 1, py: 2, span: 0, tex: 'stucco', wall: '#b8af9c', mu: '#4c4a42', sp: '#a39a86', jh: 0.7, jw: 0, bl: 0.45, e: 1.0, rough: 0.72, grit: 0.8 }); S('nylP', { kind: 0, jh: 0 }, 'nyl'); S('nylT', { bay: 2.9, w: 1.9, span: 1, sp: '#a79e8b', e: 1.4 }, 'nyl');
  S('nylShop', { kind: 5, bay: 8.4, fh: 9.4, w: 5.6, h: 8.4, sill: 0.3, n: 1, px: 3, py: 4, fr: 0.1, dep: 0.7, bl: 0, lit: 2.6, e: 1.6 }, 'nyl'); S('nylArc', { kind: 5, bay: 2.4, fh: 6.4, w: 1.6, h: 5.2, sill: 0.7, n: 1, py: 3, bl: 0.2, e: 1.4 }, 'nyl'); S('nylRoof', { kind: 2, bay: 0, fh: 1.5, h: 0.07, w: 1, mw: 0, tex: 'stucco', wall: '#c99a4e', sp: '#8f672a', metal: 0.55, rough: 0.42, grit: 0.45, e: 0 });
  L.add('nyLife', {
    x: 815, z: 1472, near: 260, high: 90, cut: [[821.9, 1470.4, 4]],
    shell: function (k) {
      var B = [751.8, 1442.5, 877.6, 1442.5, 877.6, 1502, 751.8, 1502], C = [759.1, 1449.2, 779.6, 1449.2, 779.7, 1455.2, 790.7, 1455.2, 790.8, 1449.2, 838.4, 1449.2, 838.6, 1455.3, 849.2, 1455.3, 849.3, 1449.3, 869.6, 1449.3, 869.6, 1495.7, 849.4, 1495.7, 849.3, 1489.3, 838.2, 1489.3, 838.1, 1495.4, 759.1, 1495.4], M = [778.7, 1462.2, 850.1, 1462.2, 850.1, 1482.4, 778.7, 1482.4], T = [801, 1457.6, 828, 1457.6, 828, 1486.7, 801, 1486.7], cx = 814.3, cz = 1472.3, i;
      k.prism(B, 0, 10.6, 'nylShop', { fl: 1, t: 0.8 }); k.prism(B, 10.6, 22.4, 'nyl', { fl: 3 }); D.band(k, B, 10.2, 'nylP', 0.4); D.band(k, B, 21.4, 'nylP', 0.4); k.cap(B, 22.4, 'gravel'); k.parapet(B, 22.4, 1.3, 'nylP');
      k.prism(C, 22.4, 59.6, 'nyl', { fl: 9, t: 1.2 }); k.cap(C, 59.6, 'gravel'); k.parapet(C, 59.6, 1.3, 'nylP'); D.band(k, C, 50.4, 'nylP', 0.3);
      k.prism(M, 59.6, 104, 'nylT', { fl: 11, t: 1 }); k.cap(M, 104, 'gravel'); k.parapet(M, 104, 1.2, 'nylP');
      k.flood = ['#ffdfa0', 0.05, 1.0, 118, 146]; k.prism(T, 59.6, 134, 'nylT', { fl: 19 }); k.prism(T, 134, 142.4, 'nylArc', { fl: 1, t: 1 }); D.band(k, T, 133.6, 'nylP', 0.35); D.crown(k, T, 141, 'nylP', 0.8); k.cap(T, 142.4, 'gravel'); k.parapet(T, 142.4, 1.8, 'nylP');
      for (i = 0; i < 4; i++) { var sx = i & 1 ? 1 : -1, sz = i & 2 ? 1 : -1, x = cx + sx * 12.6, z = cz + sz * 13.6; k.lathe(x, z, [[2.0, 104], [2.0, 143.6], [2.3, 144], [2.2, 144.8], [1.4, 145]], 8, 'nylP', { flat: true }); k.flood[1] = 1; k.lathe(x, z, [[1.15, 144.8], [1.15, 147.4], [1.5, 147.6], [0.7, 149.8], [0.2, 152], [0, 153]], 8, 'nylRoof', { flat: true }); k.flood[1] = 0.05; }
      k.flood = ['#ffc860', 1.9, 1.5, 143, 190]; k.lathe(cx, cz, [[13.2, 142.8], [13.2, 144.8], [12.7, 145.2]], 8, 'nylP', { flat: true, turn: PI / 8 }); k.lathe(cx, cz, [[12.7, 145.2], [11.2, 149.4], [3.1, 171.4]], 8, 'nylRoof', { flat: true, turn: PI / 8 });
      // the lantern: open tracery in two stages, a crocketed spire
      k.lathe(cx, cz, [[3.6, 171.4], [3.7, 172.4], [3.0, 172.5]], 8, 'nylRoof', { flat: true, turn: PI / 8 }); k.lathe(cx, cz, [[2.0, 172.4], [2.0, 177.4]], 8, 'nylLamp', { flat: true, turn: PI / 8 }); for (i = 0; i < 8; i++) { var a = i * PI / 4; k.lathe(cx + Math.sin(a) * 2.75, cz + Math.cos(a) * 2.75, [[0.34, 172.4], [0.28, 178], [0.3, 178], [0, 180.4]], 4, 'nylRoof', { flat: true }); }
      k.lathe(cx, cz, [[2.9, 177.2], [2.9, 177.9], [1.7, 178], [1.6, 181], [1.95, 181.2], [1.1, 183.2], [0.35, 187], [0.5, 187.4], [0.06, 188], [0.04, 190]], 8, 'nylRoof', { flat: true, turn: PI / 8 }); k.flood = null;
      D.block(k, B, 22);
    },
    detail: [function (k) {
      var T = [801, 1457.6, 828, 1457.6, 828, 1486.7, 801, 1486.7], B = [751.8, 1442.5, 877.6, 1442.5, 877.6, 1502, 751.8, 1502], C = [759.1, 1449.2, 838.4, 1449.2, 869.6, 1449.3, 869.6, 1495.7, 759.1, 1495.4]; k.flood = ['#ffdfa0', 1, 1, 118, 146];
      D.along(k, T, 2.9, function () { k.box(0, 0.25, 0.55, 0.7, 134, 146, 'nylP', { plain: true }); k.lathe(0, 0.25, [[0.42, 146], [0.05, 148.4]], 4, 'nylP', { flat: true, turn: PI / 4 }); }, { ends: true, e: 1.4 }); k.flood = null;
      D.along(k, C, 6.6, function () { k.box(0, 0.12, 0.7, 0.6, 50, 62.6, 'nylP', { plain: true }); }, { ends: true, e: 1 }); D.along(k, B, 8.4, function () { k.box(0, 0.15, 1.4, 0.5, 0, 10.2, 'nylP', { plain: true }); k.box(0, 0.2, 0.8, 0.6, 10.6, 25, 'nylP', { plain: true }); }, { ends: true, e: 1.6 });
      k.cornice(B, 0.1, [[0, 0], [0.2, 0], [0.2, 1.4], [0, 1.5]], 'granite'); D.along(k, B, 8.4, function (u, i, e) { if (i % 2) return; k.quad([-2.6, 3.4, 1.3], [2.6, 3.4, 1.3], [2.6, 4.5, 0.2], [-2.6, 4.5, 0.2], 'awnK', { plain: true }); k.quad([2.6, 4.5, 0.2], [2.6, 3.4, 1.3], [-2.6, 3.4, 1.3], [-2.6, 4.5, 0.2], 'awnK', { plain: true }); void e; }, { e: 1.6, only: [0, 1, 2] });
    }]
  });
  S('nylLamp', { kind: 4, tex: 'stucco', wall: '#ffd070', sp: '#6a4d20', glow: 2.6, grit: 0 });

  // ------------------------------------------------------------------ One Madison (2010): one very thin tower of dark bronze glass, boxes hung off its north-east side
  S('onem', { kind: 1, bay: 1.7, fh: 3.35, w: 1.66, h: 2.85, sill: 0.42, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.05, span: 0, tex: 'stucco', wall: '#6d5e4a', mu: '#5a4e3e', gl: '#dcb98c', f0: 0.2, bl: 0.2, e: 0.2, metal: 0.5, rough: 0.3, grit: 0.25 }); S('onemPod', { w: 1.62, h: 2.9, sill: 0.4, wall: '#dcdcd6', mu: '#b9bcba', gl: '#d6e6ec', f0: 0.12, metal: 0, rough: 0.5 }, 'onem'); S('onemP', { kind: 0 }, 'onem'); S('onemC', { kind: 0, wall: '#8d8674', metal: 0 }, 'onem');
  L.add('madisonOne', {
    x: 746, z: 1780, near: 200, high: 90, cut: [[752, 1800, 3]],
    shell: function (k) {
      var T = [736.4, 1769.4, 752.6, 1769.4, 752.6, 1787.6, 736.4, 1787.6]; k.prism([734, 1767.6, 757.2, 1767.6, 757.2, 1788, 734, 1788], 0, 23.8, 'onemPod', { fl: 6, top: 'gravel' }); k.prism([734, 1788, 757.2, 1788, 757.2, 1799.5, 734, 1799.5], 0, 6.4, 'onemPod', { fl: 1, top: 'gravel' }); k.prism([749.5, 1799.5, 759.7, 1799.5, 759.7, 1827.8, 749.5, 1827.8], 0, 22.2, 'onem', { fl: 6, top: 'gravel' }); k.box(751.2, 1814, 3.4, 27, 22.2, 24.8, 'onemP', { top: 'gravel' });
      k.prism(T, 23.8, 186, 'onem', { fl: 50 }); k.prism(T, 186, 190.5, 'onemP'); k.cap(T, 190.5, 'tar'); k.box(746, 1778.6, 10, 9, 190.5, 193.4, 'onemP');
      for (var i = 0; i < 9; i++) { var y = 24.6 + i * 16.85, h = i === 8 ? 9.6 : 14.2; k.prism([740.6, 1766.6, 756.6, 1766.6, 756.6, 1783.4, 752.6, 1783.4, 752.6, 1769.4, 740.6, 1769.4], y, y + h, 'onemPod', { fl: Math.round(h / 3.4), e: 0.1, sides: [0, 1, 2, 5] }); k.cap([740.6, 1766.6, 756.6, 1766.6, 756.6, 1783.4, 740.6, 1783.4], y + h, 'onemC'); k.cap([740.6, 1766.6, 756.6, 1766.6, 756.6, 1783.4, 740.6, 1783.4], y, 'onemC', { down: true }); }
      k.solid(745.6, 1777.8, 11.6, 10.2, 0, 23.8); k.solid(745.6, 1793.8, 11.6, 5.8, 0, 6.4); k.solid(754.6, 1813.6, 5.1, 14.2, 0, 22.2);
    }
  });

  // ------------------------------------------------------------------ 1 Madison Avenue: the insurance company's plain white home office of 1955, and the glass tower set on it in 2023
  S('om1', { kind: 1, bay: 3.1, fh: 3.9, w: 1.7, h: 2.0, sill: 0.9, n: 1, dep: 0.25, px: 1, py: 2, tex: 'stucco', wall: '#b7b1a4', mu: '#70706a', jh: 0.8, jw: 1.6, bl: 0.4, e: 1.4, span: 1, sp: '#a9a498', rough: 0.72, grit: 0.7 }); S('om1P', { kind: 0 }, 'om1'); S('om1Shop', { bay: 6.2, fh: 6.4, w: 5, h: 4.6, sill: 0.4, n: 2, mw: 0.12, span: 0, bl: 0, lit: 4, py: 1 }, 'om1'); S('om1Glass', { kind: 1, bay: 1.5, fh: 4.2, w: 1.44, h: 3.3, sill: 0.8, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.03, span: 1, tex: 'stucco', wall: '#3f464c', sp: '#4c5a64', mu: '#2f353a', gl: '#c4d8e6', f0: 0.26, bl: 0.15, e: 0.1, metal: 0.3, rough: 0.3, grit: 0.2 });
  L.add('madison1', {
    x: 815, z: 1707, local: true, near: 220, high: 70, cut: [[815.4, 1701.8, 4]],
    shell: function (k) {
      var B = [776.4, 1677.5, 879.4, 1677.5, 879.4, 1737.3, 850, 1737.3, 850, 1732.4, 779.8, 1732.4, 779.8, 1737.3, 750.3, 1737.3, 750.3, 1699.5, 776.4, 1699.5], T = [778.5, 1684, 850.7, 1684, 850.7, 1717.6, 778.5, 1717.6];
      k.prism(B, 0, 6.6, 'om1Shop', { fl: 1 }); k.prism(B, 6.6, 38, 'om1', { fl: 8 }); D.band(k, B, 6.2, 'om1P', 0.25); k.cap(B, 38, 'gravel'); k.parapet(B, 38, 1.1, 'om1P');
      k.prism(T, 38, 46.6, 'om1Glass', { fl: 2, e: 0 }); k.prism(L.grow(T, -3), 46.6, 50, 'om1Glass', { fl: 1 }); k.cap(T, 46.6, 'gravel'); k.cap(T, 50, 'black', { down: true }); k.prism(T, 50, 128, 'om1Glass', { fl: 18 }); k.cap(T, 128, 'tar'); k.box(814, 1700, 50, 16, 128, 132, 'om1Glass', { plain: true });
      k.solid(828, 1707, 51.5, 29.8, 0, 38); k.solid(765, 1718.4, 14.7, 18.9, 0, 38);
    }
  });

  // ------------------------------------------------------------------ 200 Fifth Avenue (1909), and the gilded clock on its sidewalk
  S('fa', { kind: 1, bay: 4.6, fh: 4.0, w: 3.3, h: 2.3, sill: 0.8, n: 2, mw: 0.3, dep: 0.3, px: 1, py: 2, span: 0, tex: 'brickbuff', wall: '#c2b79f', mu: '#3f4440', sp: '#8f8874', bl: 0.45, e: 1.2 }); S('faL', { tex: 'stone', wall: '#cbc1ad', jh: 0.7, jw: 1.5 }, 'fa'); S('faP', { kind: 0, tex: 'stone', wall: '#cbc1ad' }, 'fa'); S('faTop', { kind: 5, bay: 4.6, fh: 8.2, w: 3.2, h: 6.8, sill: 0.5, n: 1, px: 3, py: 4, dep: 0.5 }, 'faL');
  S('faShop', { bay: 9.2, fh: 6, w: 7.4, h: 4.9, sill: 0.4, n: 3, mw: 0.14, bl: 0, lit: 4, py: 1, dep: 0.4, mu: '#2f3630' }, 'faL');
  L.add('fifth200', {
    x: 528, z: 1707, local: true, near: 220, cut: [[518.4, 1706.3, 4]],
    shell: function (k) {
      var P = [480.3, 1678, 484.4, 1677.5, 561.5, 1677.3, 568.7, 1696.6, 568.8, 1738, 496, 1738, 496, 1719.3, 502.6, 1719.3, 502.7, 1715.6, 535.2, 1715.6, 535.2, 1699.6, 496.7, 1699.6, 496.6, 1705.7, 486, 1705.7, 486, 1707.7, 480.4, 1707.7];
      k.prism(P, 0, 6.4, 'faShop', { fl: 1 }); k.prism(P, 6.4, 14.8, 'faL', { fl: 2 }); k.prism(P, 14.8, 47, 'fa', { fl: 8 }); k.prism(P, 47, 56, 'faTop', { fl: 1 }); D.band(k, P, 6, 'faP', 0.3); D.band(k, P, 14.2, 'faP', 0.45); D.band(k, P, 46.6, 'faP', 0.45); D.crown(k, P, 55.2, 'faP', 1.5); k.cap(P, 56.8, 'gravel');
      k.prism([535.2, 1693.5, 545.1, 1688.8, 545.1, 1680.3, 553.9, 1680.3, 556.6, 1691.1, 564.5, 1691.1, 564.5, 1718.7, 542.1, 1718.7, 542.1, 1737.6, 523, 1737.6, 523, 1733.9, 502.6, 1731.3, 496.4, 1728.4, 496.4, 1719.3, 518, 1717.6, 535.2, 1715.6], 56.8, 61.2, 'fa', { fl: 1, top: 'gravel' }); k.prism([540.4, 1695.6, 556.6, 1695.6, 556.6, 1718.6, 540.4, 1718.6], 61.2, 65.4, 'faP', { top: 'gravel' }); k.prism([515.6, 1685, 535.2, 1685, 535.2, 1697, 518, 1697], 56.8, 61.2, 'fa', { fl: 1, top: 'gravel' }); k.prism([480.6, 1683.5, 494, 1683.5, 494, 1691.2, 487.6, 1691.2, 487.6, 1698.1, 480.6, 1698.1], 56.8, 62, 'faP', { top: 'gravel' }); k.prism([496.7, 1699.6, 518, 1699.6, 518, 1715.6, 496.7, 1715.6], 0, 20.8, 'faP', { sides: [1], top: 'gravel' }); k.prism([518, 1699.6, 535.2, 1699.6, 535.2, 1715.6, 518, 1715.6], 0, 7, 'faP', { sides: [], top: 'gravel' }); D.tank(k, 510, 1725, 61.2);
      k.solid(532.4, 1689, 36.2, 11.6, 0, 56); k.solid(552, 1719, 16.8, 19, 0, 56); k.solid(516, 1727, 20, 11, 0, 56); k.solid(490, 1693, 9.8, 14.6, 0, 56);
      // the clock: a fluted iron post on a square foot, two faces in a wreath, a crown
      k.flood = ['#ffe0a0', 0.5, 0.8, 0, 6]; k.at(573.2, 1725, 0); k.box(0, 0, 1.0, 1.0, 0.15, 0.55, 'gold'); k.box(0, 0, 0.72, 0.72, 0.55, 1.5, 'gold'); k.lathe(0, 0, [[0.42, 1.5], [0.24, 1.75], [0.21, 3.6], [0.34, 3.9], [0.38, 4.05], [0.12, 4.2]], 10, 'gold');
      k.lathe(0, 0, [[0, 0], [0, 0]], 3, 'gold'); for (var q = 0; q < 2; q++) { k.at(573.2, 1725, q * PI); D.disc(k, 0, 5.0, 0.2, 0.84, 'gold', 20); D.clock(k, 0, 5.0, 0.22, 0.62, { rim: 'gold', n: 20 }); } k.at(573.2, 1725, 0); var R = []; for (q = 0; q < 20; q++) R.push([Math.sin(q * PI / 10) * 0.8, 5 + Math.cos(q * PI / 10) * 0.8]); for (q = 0; q < 20; q++) { var a = R[q], b = R[(q + 1) % 20]; k.quad([b[0], b[1], 0.2], [b[0], b[1], -0.2], [a[0], a[1], -0.2], [a[0], a[1], 0.2], 'gold', { plain: true }); }
      k.lathe(0, 0, [[0.34, 5.8], [0.16, 6.1], [0.22, 6.3], [0, 6.7]], 8, 'gold'); k.flood = null; k.at(); k.solid(573.2, 1725, 0.5, 0.5, 0, 5.6);
    },
    detail: function (k) {
      var P = [480.3, 1678, 561.5, 1677.3, 568.7, 1696.6, 568.8, 1738, 496, 1738]; D.along(k, P, 4.6, function () { k.box(0, 0.1, 0.8, 0.5, 14.9, 46.6, 'faP', { plain: true }); k.box(0, 0.5, 0.45, 1.0, 54.2, 55.6, 'faP', { plain: true, under: true }); }, { ends: true, e: 1.2, only: [0, 1, 2, 3] });
      k.at(568.8, 1716, PI / 2); k.face(-5, 1.05, 5, 1.05, 0, [0, 0, 10, 0, 10, 8.4, 0, 8.4], [k.arch(5, 0.1, 5, 4.2, 12)], 'faP', { deep: 0.9, fill: 'winBig', noFoot: true }); [-4.1, 4.1].forEach(function (x) { k.column(x, 1.6, 0.45, 0.15, 7.4, 'faP', { order: 2, n: 12 }); });
    }
  });
})();
