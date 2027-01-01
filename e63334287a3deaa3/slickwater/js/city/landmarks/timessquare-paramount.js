/*
 * The Paramount Building of 1926 (1501 Broadway), after photographs from 2008 to 2026 (credits/timessquare.md): five floors of grey limestone with bays of dark bronze, the great carved arch of
 * the lost theatre near 43rd Street with a bowed marquee under it, bronze doors in the middle, grey-brown brick in steps above, dark clocks whose hours are stars, a ball of ribbed glass.
 * Outlines and heights of the steps: the City's 3D model and the laser scan. Read off photographs: everything on the front. Ours: every sign (the theatre is the Paramour here).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, H = L.ts, TAU = PI * 2;
  var P0 = function (n, wall, o) { S(n, Object.assign({ kind: 0, tex: 'stone', wall: wall, jw: 1.4, jh: 0.62, rough: 0.82 }, o)); };
  P0('paSt', '#94908a'); P0('paStP', '#97938c', { jw: 0, jh: 0 }); P0('paCop', '#a59a87', { jw: 1.6, jh: 0.8 }); P0('paIron', '#2d2c2a', { tex: 'stucco', jw: 0, jh: 0, metal: 0.4, rough: 0.5 }); P0('paBrz', '#7a5a2c', { tex: 'stucco', jw: 0, jh: 0, metal: 0.7, rough: 0.35 });
  S('paBr', { wall: '#9b8d7f', mu: '#34332f', bl: 0.5, w: 1.3, h: 2.0, lit: 1 }, 'tsBrick'); S('paBay', { kind: 1, bay: 1.6, fh: 3.2, w: 1.5, h: 2.15, sill: 0.95, n: 1, dep: 0.1, px: 1, py: 1, fr: 0.06, span: 1, tex: 'stucco', wall: '#33312e', sp: '#3b3835', mu: '#282725', bl: 0.2, e: 0, lit: 1.8, rough: 0.5, metal: 0.3 });
  P0('paBrP', '#9b8d7f', { tex: 'brickbuff', jw: 0, jh: 0 }); S('paName', { kind: 4, tex: 'stucco', wall: '#ffe2a0', sp: '#3b372f', glow: 1.7, grit: 0 });
  S('paTop', { kind: 1, bay: 2.15, fh: 2.9, w: 1.5, h: 1.95, sill: 0.45, n: 1, dep: 0.25, px: 1, py: 2, fr: 0.06, tex: 'stone', wall: '#94908a', jw: 0, jh: 0, mu: '#34332f', bl: 0.4, e: 0, lit: 1 }); S('paDoor', { kind: 1, bay: 1.3, fh: 3.1, w: 1.16, h: 2.9, sill: 0.1, n: 1, dep: 0.08, px: 2, py: 4, fr: 0.05, tex: 'stucco', wall: '#7a5a2c', mu: '#8a6a34', bl: 0, e: 0, lit: 3, metal: 0.6, rough: 0.35 });
  S('paArch', { kind: 1, bay: 0.95, fh: 2.6, w: 0.87, h: 2.5, sill: 0.05, n: 1, dep: 0.06, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#2d2c2a', mu: '#2d2c2a', bl: 0, e: 0, lit: 2.4 }); S('paBall', { kind: 4, tex: 'stucco', wall: '#ffe7b4', sp: '#6e7a72', glow: 1.5, grit: 0, rough: 0.2 });
  S('paRed', { kind: 4, tex: 'stucco', wall: '#ff3326', sp: '#c9271e', glow: 1.7, grit: 0 }); S('paGold', { kind: 4, tex: 'stucco', wall: '#ffd070', sp: '#d9a63c', glow: 1.6, grit: 0 }); S('paHour', { kind: 4, tex: 'stucco', wall: '#fff0c8', sp: '#dcd8cc', glow: 1.5, grit: 0 });

  var NAME = { huff: 'HUFF', fluff: 'FLUFF', jersey: 'JERSEY', slurp: 'SLURP', burger: 'BURGERS', toys: 'TOYS', sale: 'GIFTS', coffee: 'COFFEE', tap: 'TAP', sublet: 'SUBLET', moose: 'MOOSE' };
  var F = { e: [-17.5, 112.3, PI / 2], s: [-48.9, 142.9, 0], n: [-48.9, 81.8, PI] };
  function on(k, f) { var a = F[f]; k.at(a[0], a[1], a[2]); }
  function sg(f, P, y0, y1, o) { var a = F[f], Q = [], i; for (i = 0; i < P.length; i += 2) f === 'e' ? Q.push(a[0] + P[i + 1], a[1] - P[i]) : f === 's' ? Q.push(a[0] + P[i], a[1] + P[i + 1]) : Q.push(a[0] - P[i], a[1] - P[i + 1]); H.scr(Q, y0, y1, o); }
  function b(k, u, d, w, dd, y0, y1, s) { k.box(u, d, w, dd, y0, y1, s, { plain: true, under: true }); }
  function hemi(u, y, r, n) { var P = [], i; for (i = 0; i <= n; i++) P.push([u - Math.cos(i / n * PI) * r, y + Math.sin(i / n * PI) * r]); return P; }
  // the stone base: E the lines between the bays along the front; what: per bay a shop's name, 0 blank, '' something else stands there
  function base(k, f, E, what) {
    on(k, f); var i, u, w, a = E[0], z = E[E.length - 1], n = E.length - 1;
    for (i = 0; i < n; i++) { u = (E[i] + E[i + 1]) / 2; w = E[i + 1] - E[i]; if (what[i] === '') continue;
      k.wall(E[i + 1] - 0.6, 0.06, E[i] + 0.6, 0.06, 6.5, 16.1, 'paBay'); if (what[i]) sg(f, [E[i] + 0.55, 0.1, E[i + 1] - 0.55, 0.1], 0.12, 6.55, { kind: 'shops', ads: [what[i]], b: w - 1.1, off: 0, rim: 0 }); else k.wall(E[i + 1] - 0.6, 0.06, E[i] + 0.6, 0.06, 0.1, 5.9, 'paBay');
      b(k, u, 0.22, w - 1.1, 0.44, 5.3, 6.6, 'paIron'); if (what[i]) { var nm = NAME[what[i]] || what[i].toUpperCase(); k.letters(nm, u, 5.65, 0.47, Math.min(0.62, (w - 1.5) / nm.length / 0.85), ['paRed', 'tsLamp', 'paGold'][i % 3], { r: 0.8 }); } }
    for (i = 0; i <= n; i++) { u = E[i]; w = i === 0 || i === n ? 0.7 : 1.3; k.box(i === 0 ? u + 0.35 : i === n ? u - 0.35 : u, 0.22, w, 0.5, 0.1, 16.1, 'paSt'); b(k, i === 0 ? u + 0.4 : i === n ? u - 0.4 : u, 0.26, w + 0.12, 0.6, 0.1, 0.9, 'paStP'); }
    b(k, (a + z) / 2, 0.24, z - a, 0.56, 16.1, 16.7, 'paStP'); k.wall(z, 0.34, a, 0.34, 16.7, 19.6, 'paTop', { v0: 16.7 }); b(k, (a + z) / 2, 0.3, z - a, 0.7, 19.6, 20, 'paStP'); b(k, (a + z) / 2, 0.42, z - a, 1.1, 20, 20.45, 'paStP');
    // a carved shield over every pier
    for (i = 1; i < n; i++) { u = E[i]; b(k, u, 0.38, 1.15, 0.16, 17.0, 19.3, 'paStP'); k.tube(hemi(u, 18.2, 0.4, 8).concat(hemi(u, 18.2, -0.4, 8)).map(function (p) { return [p[0], p[1], 0.5]; }), 0.09, 4, 'paStP'); b(k, u, 0.5, 0.36, 0.12, 17.95, 18.45, 'paStP'); }
    k.at();
  }
  function clock(k, x, z, yaw, r) {
    var y = 122, i, j, a, P, R = function (rr, d, n) { var Q = []; for (var i = 0; i < n; i++) Q.push([Math.cos(i / n * TAU) * rr, y + Math.sin(i / n * TAU) * rr, d]); return Q; }; k.at(x, z, yaw); k.poly(R(r, 0.16, 28), 'paIron'); k.tube(R(r, 0.2, 28).concat([[r, y, 0.2]]), 0.16, 4, 'paIron'); k.tube(R(r * 0.6, 0.2, 20).concat([[r * 0.6, y, 0.2]]), 0.09, 4, 'paBrz');
    for (i = 0; i < 12; i++) { a = i * PI / 6; var cx = Math.sin(a) * r * 0.8, cy = y + Math.cos(a) * r * 0.8; k.poly(R(r * 0.155, 0.24, 10).map(function (p) { return [p[0] + cx, p[1] - y + cy, 0.24]; }), 'paHour'); P = []; for (j = 0; j < 10; j++) { var q = j * PI / 5, s = r * (j & 1 ? 0.045 : 0.115); P.push([cx - Math.sin(q) * s, cy + Math.cos(q) * s, 0.28]); } for (j = 0; j < 10; j += 2) k.poly([[cx, cy, 0.28], P[(j + 9) % 10], P[j], P[(j + 1) % 10]].reverse().reverse(), 'paIron'); }
    [[5.25, 0.42, 0.34], [1.05, 0.68, 0.24]].forEach(function (h) { var s = Math.sin(h[0]), c = Math.cos(h[0]), l = r * h[1], w = h[2] / 2; k.poly([[-c * w, y + s * w, 0.32], [c * w, y - s * w, 0.32], [s * l + c * w * 0.4, y + c * l - s * w * 0.4, 0.32], [s * l - c * w * 0.4, y + c * l + s * w * 0.4, 0.32]], 'paHour'); }); k.at();
  }

  L.add('paramount', { x: -48, z: 112, near: 300, high: 120, cut: [[-37.7, 110.3, 4]],
    shell: function (k) {
      var P = [-80.3, 81.8, -80.3, 93.7, -75.5, 93.9, -77.1, 110.2, -77.1, 132.5, -80.2, 132.6, -80.2, 143, -17.5, 142.9, -17.6, 81.7], i, u, y; H.solid(k, [-80, 82, -17.5, 143], 47); H.solid(k, [-47, 84, -20, 141], 80);
      k.flood = H.LIT; k.prism(P, 0, 20.4, 'paSt'); k.flood = null; k.prism(P, 20.4, 31.7, 'paBr', { v0: 20.4 });
      k.prism([-73.5, 81.8, -73.4, 84.3, -70.9, 84.4, -70.8, 92, -80.3, 93.7, -75.5, 93.9, -77.1, 110.2, -77.1, 132.5, -80.2, 132.6, -80.2, 143, -17.5, 142.9, -17.6, 81.7, -47, 81.8, -47, 91.9, -70, 92], 31.7, 47.6, 'paBr', { top: 'tsRoof' });
      // the steps, one behind another on three sides, their lights (at night) from below
      var T = [[-47, 81.8, -17.6, 142.9, 47.6, 62.2], [-47, 83.9, -19.1, 141.1, 62.2, 69.6], [-46.9, 86.4, -21.7, 138.6, 69.6, 80.6], [-46.9, 88.4, -23.5, 136.7, 80.6, 87.3], [-45, 91.3, -24.1, 133.7, 87.3, 94.4], [-36.3, 95.8, -25, 129.6, 94.4, 104.9], [-36.2, 98.1, -25.3, 127, 104.9, 108.4], [-35.2, 100.2, -26.1, 125, 108.4, 117]];
      T.forEach(function (t, i) { k.flood = i > 1 ? ['#ffd9a0', 1.0, 0.1, t[4], t[5] + 2, 0.7] : null; var R = [t[0], t[1], t[2], t[1], t[2], t[3], t[0], t[3]], z, m; k.prism(R, t[4], t[5], 'paBr', { top: 'tsRoof' }); k.cornice(R, t[5] - 0.35, [[0, 0], [0.12, 0.05], [0.12, 0.6], [-0.4, 0.6]], 'paCop');
        // blunt buttresses of stone on the edge of every step: a pair at each corner, more along the front
        m = i < 7 ? Math.max(2, Math.round((t[3] - t[1]) / 10.4)) : 1; for (z = 0; z <= m; z++) { var zz = t[1] + 0.9 + (t[3] - t[1] - 1.8) * z / m, e = z === 0 || z === m; k.box(t[2] - 0.55, zz, 1.5, 1.7, t[5] - (e ? 3.2 : 1.8), t[5] + (e ? 1.9 : 1.1), 'paCop', { plain: true }); k.box(t[2] - 0.75, zz, 1.0, 1.1, t[5] + (e ? 1.9 : 1.1), t[5] + (e ? 2.6 : 1.6), 'paCop', { plain: true }); if (e) k.box(t[2] - 3.4, zz, 1.5, 1.7, t[5] - 2, t[5] + 1.2, 'paCop', { plain: true }); } });
      // the clocks' head, a carved block over it with a stone at each corner, the ball
      k.flood = ['#ffe2b0', 1.2, 0.5, 116, 140, 0.7]; var C = [-35.2, 105, -26.4, 105, -26.4, 120, -35.2, 120]; k.prism(C, 117, 126.6, 'paBrP', { top: 'tsRoof' }); k.cornice(C, 126.3, [[0, 0], [0.25, 0.2], [0.25, 0.6], [-0.4, 0.7]], 'paCop'); k.prism([-34.4, 107, -27.2, 107, -27.2, 118, -34.4, 118], 126.6, 130.6, 'paCop', { top: 'tsRoof' });
      [[-34.4, 105.8], [-27.2, 105.8], [-34.4, 119.2], [-27.2, 119.2]].forEach(function (c) { k.box(c[0], c[1], 1.7, 1.8, 124.6, 128.4, 'paCop', { plain: true }); }); [[-33.6, 108], [-28, 108], [-33.6, 117], [-28, 117]].forEach(function (c) { k.box(c[0], c[1], 1.5, 1.7, 130.6, 132, 'paCop', { plain: true }); });
      k.at(-27.1, 112.5, PI / 2); [-1.3, 1.3].forEach(function (e) { k.tube(hemi(e, 128.6, 1.05, 8).concat(hemi(e, 128.6, -1.05, 8)).map(function (p) { return [p[0], p[1], 0.05]; }), 0.14, 4, 'paCop'); }); k.at(); k.flood = null;
      clock(k, -26.4, 112.5, PI / 2, 4.1); clock(k, -35.2, 112.5, -PI / 2, 4.1); clock(k, -30.8, 120, 0, 3.9); clock(k, -30.8, 105, PI, 3.9);
      k.lathe(-30.8, 112.5, [[2.4, 130.6], [2.1, 132.2], [1.5, 132.7]], 12, 'paIron'); var ball = [[0, 132.4]], j; for (i = 1; i < 8; i++) ball.push([Math.sin(i / 8 * PI) * 3.1, 135.5 - Math.cos(i / 8 * PI) * 3.1]); ball.push([0, 138.6]); k.lathe(-30.8, 112.5, ball, 16, 'paBall');
      for (i = 0; i < 8; i++) k.tube(ball.map(function (p) { var a = i / 8 * PI, r = p[0] + 0.03; return [-30.8 + Math.cos(a) * r, p[1], 112.5 + Math.sin(a) * r]; }).concat(ball.slice(0, 8).reverse().map(function (p) { var a = i / 8 * PI, r = -p[0] - 0.03; return [-30.8 + Math.cos(a) * r, p[1], 112.5 + Math.sin(a) * r]; })), 0.06, 3, 'paIron');
      k.flagpole(-30.8, 138.4, 112.5, 5); k.box(-62, 118, 12, 14, 47.6, 52.6, 'tsLouvre', { top: 'tsRoof' });

      // ---- the fronts
      k.flood = H.LIT; base(k, 'e', [-30.6, -25.6, -15.9, -11.7, -7.5, -3.3, 3.3, 7.5, 11.7, 15.9, 20.8, 25.7, 30.6], ['huff', '', 'fluff', 'jersey', 'slurp', '', 'burger', 'burger', 'toys', 'sale', 'coffee', 'huff']);
      base(k, 's', [-31.3, -26, -20.8, -15.6, -10.4, -5.2, 0, 5.2, 10.4, 15.6, 20.8, 26, 31.4], [0, 0, 'tap', 'hush', 0, 0, 'sublet', 'tardy', 0, 'fluff', 'jersey', 'huff']); base(k, 'n', [-31.4, -26, -20.8, -15.6, -10.4, -5.2, 0, 5.2, 10.4, 15.6, 20.8, 26, 31.3], ['huff', 'coffee', 'sale', 0, 'moose', 'slurp', 0, 0, 0, 0, 0, 0]);
      // the arch: panes in a dark frame, a border of carved work round it, the name on a bow above
      on(k, 'e'); var U = -20.75; k.wall(U + 3.2, 0.1, U - 3.2, 0.1, 5.8, 16.2, 'paArch'); var O = [U + 4.85, 16.1, U + 4.85, 5.9, U + 3, 5.9].concat(hemi(U, 11.6, 3, 16).reverse().reduce(function (a, p) { return a.concat(p); }, []), [U - 3, 5.9, U - 4.85, 5.9, U - 4.85, 16.1]), z0; O = O.map(function (v, i) { return i & 1 ? v - 5.9 : v - (U - 4.85); }); void z0;
      k.face(U - 4.85, 0.62, U + 4.85, 0.62, 5.9, O.length ? (function () { var R = [], i; for (i = O.length - 2; i >= 0; i -= 2) R.push(O[i], O[i + 1]); return R; })() : null, [], 'paStP', { deep: 0.5 });
      [[3.12, 0.14], [3.75, 0.2], [4.3, 0.13]].forEach(function (r) { k.tube([[U - r[0], 6, 0.66]].concat(hemi(U, 11.6, r[0], 18).map(function (p) { return [p[0], p[1], 0.66]; }), [[U + r[0], 6, 0.66]]), r[1], 5, 'paStP'); });
      for (i = 0; i <= 26; i++) { var t = i / 26 * (PI * 3.75 + 11), q = t < 5.5 ? [U - 3.75, 6.1 + t] : t > 5.5 + PI * 3.75 ? [U + 3.75, 11.6 - (t - 5.5 - PI * 3.75)] : [U - Math.cos((t - 5.5) / 3.75) * 3.75, 11.6 + Math.sin((t - 5.5) / 3.75) * 3.75]; k.lathe(q[0], 0.68, [[0, q[1] - 0.34], [0.33, q[1]], [0, q[1] + 0.34]], 6, 'paStP'); }
      hemi(U, 11.6, 2.0, 10).concat().forEach(function (p, i, A) { if (i) k.tube([[A[i - 1][0], A[i - 1][1], 0.2], [p[0], p[1], 0.2]], 0.1, 4, 'paIron'); }); k.poly(hemi(U, 11.6, 1.25, 12).reverse().map(function (p) { return [p[0], p[1], 0.22]; }), 'paIron'); k.letters('1501', U, 11.85, 0.26, 0.55, 'paGold', { r: 0.5 });
      'PARAMOUR'.split('').forEach(function (c, i) { var v = (i - 3.5) / 3.5; k.letters(c, U + v * 4.25, 16.4 + (1 - v * v) * 1.35, 0.95, i ? 1.2 : 1.7, 'paName', { r: 0.6 }); }); k.tube([-1, -0.6, -0.2, 0.2, 0.6, 1].map(function (v) { return [U + v * 5, 16.15 + (1 - v * v) * 1.35, 0.85]; }), 0.09, 4, 'paIron');
      // the marquee: two screens bowed out over the walk, each in a black frame hung with bulbs, a crest on each and a disc between
      var M = [U - 7, 0.5, U - 6.6, 3.9, U - 3.4, 5, U, 4.5, U + 3.4, 5, U + 6.6, 3.9, U + 7, 0.5]; k.poly(M.reduce(function (a, v, i) { return i & 1 ? a : a.concat([[v, 5.3, M[i + 1]]]); }, []), 'tsWarm'); k.poly(M.reduce(function (a, v, i) { return i & 1 ? a : a.concat([[v, 8.3, M[i + 1]]]); }, []).reverse(), 'paIron');
      for (i = 0; i < 12; i += 2) { k.quad([M[i], 5.3, M[i + 1]], [M[i + 2], 5.3, M[i + 3]], [M[i + 2], 8.3, M[i + 3]], [M[i], 8.3, M[i + 1]], 'paIron', { plain: true }); }
      sg('e', [M[2], M[3], M[4], M[5], M[6], M[7]], 5.55, 7.9, { ads: 'film', t: 8, off: 0.12, rim: 0.12 }); sg('e', [M[6], M[7], M[8], M[9], M[10], M[11]], 5.55, 7.9, { ads: 'shows', t: 9, off: 0.12, rim: 0.12 });
      for (i = 0; i < 12; i += 2) [5.35, 8.2].forEach(function (y) { for (j = 0; j < 8; j++) { var g = (j + 0.5) / 8, x = M[i] + (M[i + 2] - M[i]) * g, d = M[i + 1] + (M[i + 3] - M[i + 1]) * g + 0.12; k.lathe(x, d, [[0, y - 0.09], [0.09, y], [0, y + 0.09]], 5, 'paGold'); } });
      [-3.4, 3.4].forEach(function (e) { k.at(-17.5 + 5.0, 112.3 - U - e, PI / 2); k.poly([[-2.1, 8.2, 0.1], [2.1, 8.2, 0.1], [1.6, 8.9, 0.1], [0.9, 9.5, 0.1], [0, 9.8, 0.1], [-0.9, 9.5, 0.1], [-1.6, 8.9, 0.1]], 'paIron'); k.poly([[-2.1, 8.2, 0], [-1.6, 8.9, 0], [-0.9, 9.5, 0], [0, 9.8, 0], [0.9, 9.5, 0], [1.6, 8.9, 0], [2.1, 8.2, 0]], 'paIron'); k.letters('ENCORE', 0, 8.45, 0.14, 0.62, 'paRed', { r: 0.6 }); k.tube([[-2.1, 8.25, 0.1], [-1.6, 8.95, 0.1], [-0.9, 9.55, 0.1], [0, 9.85, 0.1], [0.9, 9.55, 0.1], [1.6, 8.95, 0.1], [2.1, 8.25, 0.1]], 0.07, 4, 'paGold'); });
      on(k, 'e'); [-5.5, 5.5].forEach(function (e) { k.tube([[U + e, 8.4, 4.1], [U + e * 0.9, 13.4, 0.7]], 0.05, 4, 'paIron'); }); sg('e', [U - 6.6, 0.2, U + 6.6, 0.2], 0.12, 5.2, { kind: 'shops', ads: ['lobby'], b: 8, off: 0, rim: 0 });
      // the offices' own doors: bronze, two floors high, in a stone frame
      k.wall(2.2, 0.1, -2.2, 0.1, 0.1, 9.4, 'paDoor'); [-1, 1].forEach(function (e) { k.box(e * 2.72, 0.36, 1.1, 0.8, 0.1, 9.6, 'paSt'); }); b(k, 0, 0.36, 6.6, 0.8, 9.4, 10.5, 'paStP'); b(k, 0, 0.5, 7.2, 1.2, 10.5, 10.95, 'paStP'); k.wall(2.7, 0.06, -2.7, 0.06, 10.9, 16.1, 'paBay'); b(k, 0, 0.3, 4.5, 0.4, 5.1, 5.8, 'paBrz'); k.letters('1501', 0, 9.65, 0.78, 0.6, 'paBrz', { r: 0.6 });
      k.at(); k.flood = null;
      // signs on edge: a tall screen at 43rd Street, a red one at 44th, the guitar
      k.box(-16.4, 140.9, 2.2, 0.5, 24, 41, 'tsDark', { under: true }); H.scr([-17.4, 141.16, -15.4, 141.16], 24.3, 40.7, { ads: ['tide', 'nimbus'], t: 9, off: 0.02, rim: 0.05 }); H.scr([-15.4, 140.64, -17.4, 140.64], 24.3, 40.7, { ads: ['tide', 'nimbus'], t: 9, off: 0.02, rim: 0.05 });
      k.box(-16.2, 83.2, 1.9, 0.5, 8.5, 19.5, 'paRed', { plain: true, under: true }); [0, PI].forEach(function (a) { k.at(-16.2, 83.2 + (a ? -0.26 : 0.26), a); 'DRUMSTICK'.split('').forEach(function (c, i) { k.letters(c, 0, 18.2 - i * 1.15, 0.03, 0.85, 'tsLamp', { r: 0.8 }); }); }); k.at();
      var gu = [[-0.5, 0], [0.7, 0.1], [1.5, 0.8], [1.5, 1.9], [0.95, 2.7], [1.35, 3.6], [1.25, 4.6], [0.6, 4.5], [0.35, 3.9], [0.3, 8.2], [0.55, 8.5], [0.5, 9.7], [-0.3, 9.9], [-0.35, 8.4], [-0.3, 3.9], [-0.7, 4.7], [-1.35, 4.4], [-1.3, 3.5], [-0.95, 2.7], [-1.5, 1.8], [-1.35, 0.7]];
      [1, -1].forEach(function (e) { k.at(-18.6 + e * 0.16, 145, e * PI / 2); var c = function (a) { return a.map(function (p) { return [p[0] * e, 7.6 + p[1], 0]; }); }, body = [gu.slice(0, 5).concat(gu.slice(18)), gu.slice(4, 9).concat(gu.slice(14, 19)), gu.slice(8, 15)]; body.forEach(function (p, i) { p = c(p); if (e < 0) p.reverse(); k.poly(p, i < 2 ? 'paRed' : 'paBrz'); }); k.tube(c(gu.concat([gu[0]])), 0.08, 4, 'paGold'); b(k, 0, 0.04, 0.9, 0.06, 9.0, 9.35, 'tsWhite'); b(k, 0, 0.04, 0.9, 0.06, 10.6, 10.9, 'tsWhite'); }); k.at(); [9.2, 14].forEach(function (y) { k.tube([[-18.6, y, 142.9], [-18.6, y, 145]], 0.07, 4, 'paIron'); });
      [[13.1, 'shows'], [18.3, 'film'], [23.5, 'big3']].forEach(function (s, i) { sg('s', [s[0] - 1.9, 0.9, s[0] + 1.9, 0.9], 7, 15.8, { ads: s[1], t: 8 + i }); });
    }
  });
  L.ts.halve(['paramount'], 2, 31);
})();
