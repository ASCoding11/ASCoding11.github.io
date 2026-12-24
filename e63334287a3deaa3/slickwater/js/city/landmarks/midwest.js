/*
 * 34th to 60th Street west of Fifth Avenue, without Times Square (list `midwest` in tools/landmarks/known.json). See MANHATTAN.md; the
 * kit is in ../landmarks.js. Outlines are the City's (tools/landmarks/sect.py) unless it says otherwise: some of its newest towers have
 * no true height or shape there, and those are drawn from their published heights. (Hale Meridian, ours, stands for 111 West 57th: midtown.js)
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI;

  // ------------------------------------------------------------------ for all of them
  S('mwGlass', { bay: 1.52, fh: 4.0, w: 1.46, h: 3.1, sill: 0.6, n: 1, mw: 0.05, dep: 0.03, px: 1, py: 1, fr: 0.03, span: 1, tex: 'stucco', wall: '#8fa1ac', sp: '#5f7583', mu: '#93a2ab', gl: '#d4e4ee', f0: 0.3, bl: 0.14, e: 0, rough: 0.22, metal: 0.7, grit: 0.25, lit: 0.8 });
  S('mwSteel', { kind: 0, tex: 'stucco', wall: '#cfd5d8', rough: 0.28, metal: 0.9, grit: 0.2 });
  S('mwDark', { kind: 0, tex: 'stucco', wall: '#2d3236', rough: 0.45, metal: 0.4, grit: 0.35 });
  S('mwLouvre', { kind: 2, bay: 1.52, fh: 1.2, w: 1, h: 0.6, mw: 0.12, sp: '#23282c', mu: '#6f7a81', wall: '#59646b', tex: 'stucco', metal: 0.5, rough: 0.4, grit: 0.3, e: 0 });
  S('mwLobby', { bay: 3, fh: 8, w: 2.86, h: 7.7, sill: 0.1, n: 1, dep: 0.08, px: 1, py: 2, fr: 0.05, span: 0, bl: 0, lit: 5, gl: '#e6eff2', f0: 0.12, wall: '#7f8a90' }, 'mwGlass');
  S('mwLime', { kind: 1, bay: 3.1, fh: 3.7, w: 1.6, h: 2.3, sill: 0.7, n: 1, dep: 0.32, px: 2, py: 2, fr: 0.06, tex: 'stone', wall: '#d6ccb8', mu: '#4b4a46', jw: 1.3, jh: 0.62, bl: 0.5, e: 1.1, grit: 0.5 }); S('mwLimeP', { kind: 0 }, 'mwLime');

  S('mwPlant', { kind: 0, tex: 'stucco', wall: '#56703a', rough: 0.95, grit: 0.9 });

  function up(a, b, c) { var n = L.norm(L.cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])); return n; }
  // a piece of glass that faces away from (cx, cz)
  function pane(k, p, cx, cz, s, o) {
    var n = up(p[0], p[1], p[2]), mx = 0, mz = 0; p.forEach(function (q) { mx += q[0] / p.length; mz += q[2] / p.length; }); if (n[0] * (mx - cx) + n[2] * (mz - cz) < 0) p = p.slice().reverse();
    k.poly(p, s, Object.assign({ win: true }, o)); return p;
  }
  // a cut crystal: a foot [[x, z, y]...] and a top of as many corners; each side breaks along the diagonal that makes it bulge
  function crystal(k, B, Q, s, o) {
    o = o || {}; var n = B.length, cx = 0, cz = 0, i, E = []; B.concat(Q).forEach(function (p) { cx += p[0] / n / 2; cz += p[1] / n / 2; });
    for (i = 0; i < n; i++) {
      var j = (i + 1) % n, a = [B[i][0], B[i][2], B[i][1]], b = [B[j][0], B[j][2], B[j][1]], c = [Q[j][0], Q[j][2], Q[j][1]], d = [Q[i][0], Q[i][2], Q[i][1]], m = up(a, b, c), out = m[0] * ((a[0] + c[0]) / 2 - cx) + m[2] * ((a[2] + c[2]) / 2 - cz) < 0 ? -1 : 1, h = ((d[0] - a[0]) * m[0] + (d[1] - a[1]) * m[1] + (d[2] - a[2]) * m[2]) * out, t = o.each && o.each(i) || s;
      k.seed = 5 + i * 9; if (Math.abs(h) < 0.05) pane(k, [a, b, c, d], cx, cz, t); else if (h < 0) { pane(k, [a, b, c], cx, cz, t); k.seed++; pane(k, [a, c, d], cx, cz, t); E.push([a, c]); } else { pane(k, [a, b, d], cx, cz, t); k.seed++; pane(k, [b, c, d], cx, cz, t); E.push([b, d]); }
      E.push([a, d], [d, c]);
    }
    if (o.edge) E.forEach(function (e) { k.tube(e, o.edge, 3, o.es || 'mwSteel'); });
    if (o.top) k.poly(Q.map(function (q) { return [q[0], q[2] - (o.sunk || 0), q[1]]; }), o.top, { n: [0, 1, 0] });
  }
  // a flat bar lying on a face that looks along n
  function bar(k, a, b, n, w, s, off) {
    var d = L.norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), t = L.cross(n, d), q = off || 0.12, p = function (c, m) { return [c[0] + t[0] * m * w / 2 + n[0] * q, c[1] + t[1] * m * w / 2 + n[1] * q, c[2] + t[2] * m * w / 2 + n[2] * q]; }; k.poly([p(a, 1), p(a, -1), p(b, -1), p(b, 1)], s, { n: n });
  }
  // the way in, seen from the street: doors under a canopy
  function entry(k, x, z, yaw, w, h, s) {
    k.at(x, z, yaw); k.quad([-w / 2, 0.05, 0.12], [w / 2, 0.05, 0.12], [w / 2, 3, 0.12], [-w / 2, 3, 0.12], 'door'); k.quad([-w / 2, 3, 0.12], [w / 2, 3, 0.12], [w / 2, h - 0.2, 0.12], [-w / 2, h - 0.2, 0.12], 'mwLobby'); k.box(0, 1.5, w + 2, 3.2, h, h + 0.4, s, { under: true });
    for (var i = -1; i < 2; i++) k.box(i * w / 3, 1.6, 0.35, 2.4, h - 0.06, h, 'glow', { under: true }); [-w / 2 - 0.3, w / 2 + 0.3].forEach(function (u) { k.box(u, 0.25, 0.5, 0.6, 0, h, s, { plain: true }); }); k.at();
  }
  function rect(x0, z0, x1, z1) { return [x0, z0, x1, z0, x1, z1, x0, z1]; }
  function ground(k, P, h) { var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (var i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } k.solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, h); }

  L.mw = { up: up, pane: pane, crystal: crystal, bar: bar, entry: entry, rect: rect, ground: ground };   // (midwest2.js uses them too)

  // ------------------------------------------------------------------ Bank of America Tower's place, 42nd and Sixth (2009): two leaning crystals and a mast, 366 m
  S('bofa', { bay: 1.52, fh: 4.1, w: 1.48, h: 3.5, sill: 0.4, wall: '#a9bcc6', sp: '#7f98a5', mu: '#b8c6cd', gl: '#e2eff5', f0: 0.36, bl: 0.12, lit: 0.9 }, 'mwGlass');
  S('bofaMast', { kind: 2, bay: 0.6, fh: 2.2, h: 0.5, w: 1, mw: 0.1, sp: '#7f8c93', wall: '#d5dcdf', mu: '#eef2f3', tex: 'stucco', metal: 0.7, rough: 0.3, grit: 0.2, e: 0 });
  L.add('bofa', {
    x: 212, z: 192, near: 230, high: 60, cut: [[189, 194.8, 3]],
    shell: function (k) {
      var A = [123.9, 219.1, 134.8, 219.1, 134.9, 222.7, 253.8, 223.4, 254.1, 162.2, 124.2, 161.5], B = [134.9, 222.7, 218.6, 223.2, 218.7, 218.3, 248.5, 218.5, 253.1, 166.2, 187.9, 165.8, 187.7, 181, 135.1, 181.4], C = [135.5, 216.3, 182.8, 216.3, 182.8, 183.7, 135.6, 183.7];
      k.prism(A, 0, 9, 'mwLobby', { t: 0.4 }); k.prism(A, 9, 14.5, 'bofa'); k.cap(A, 14.5, 'gravel'); k.prism([134.9, 181, 187.7, 181, 187.7, 162.2, 134.9, 162.2], 14.5, 28.5, 'bofa', { top: 'gravel' }); k.prism(B, 14.5, 40.2, 'bofa'); k.cap(B, 40.2, 'gravel'); k.prism(C, 40.2, 46.2, 'mwLouvre', { top: 'gravel' });
      // the one behind (43rd Street) and the one in front, on the park
      crystal(k, [[187.9, 165.8, 40.2], [253.1, 166.2, 40.2], [253.1, 192, 40.2], [187.7, 192.2, 40.2]], [[195.2, 165.8, 246], [233.6, 172.1, 243], [238.1, 191.9, 254], [187.7, 192.2, 256]], 'bofa', { edge: 0.22, top: 'mwDark', sunk: 2 });
      crystal(k, [[182.8, 192.1, 40.2], [248.9, 192.1, 40.2], [248.5, 218.5, 40.2], [182.8, 218.1, 40.2]], [[202.7, 191.9, 268], [248.7, 192.1, 288], [240, 218.4, 275], [200.1, 211.5, 262]], 'bofa', { edge: 0.22, top: 'mwDark', sunk: 2 }); k.prism([208, 212, 226, 212, 226, 196, 208, 196], 255, 283, 'mwLouvre', { top: 'mwDark' });
      k.flood = ['#dfe9ff', 1.0, 0.8, 250, 370]; k.lathe(228, 202.4, [[3.9, 252], [3.2, 280], [2.4, 305], [1.6, 330], [0.9, 352], [0.35, 366]], 3, 'bofaMast', { flat: true, win: 8 }); k.lathe(214, 182, [[1.3, 240], [0.9, 268], [0.25, 290]], 3, 'bofaMast', { flat: true, win: 3 }); k.flood = null;
      ground(k, A, 40);
    },
    detail: function (k) { entry(k, 254, 206, PI / 2, 9, 5.2, 'mwSteel'); entry(k, 232, 223.2, 0, 8, 5.2, 'mwSteel'); k.at(); for (var i = 0; i < 11; i++) k.box(140 + i * 10.4, 223.3, 0.7, 0.7, 0, 9, 'mwSteel', { plain: true }); k.box(194, 224, 118, 1.8, 8.8, 9.3, 'mwSteel', { under: true }); }
  });

  // ------------------------------------------------------------------ One57, 157 West 57th (2014): stripes of blue glass that pour over their shoulders like water
  ['#8fb0cc', '#4f7396', '#2f4a68'].forEach(function (c, i) { S('blue' + i, { bay: 1.5, fh: 3.7, h: 3.2, sill: 0.4, wall: c, sp: c, mu: c, gl: ['#cfe4f4', '#93b4d0', '#5e7f9f'][i], f0: 0.34 - i * 0.04, bl: 0.1, lit: 0.6 }, 'mwGlass'); });
  // one box of it: its south edge rolled over by r
  function pour(k, x0, z0, x1, z1, y0, y1, r, seed) {
    var P = [[x0, z1, x1, z1], [x1, z1, x1, z0], [x1, z0, x0, z0], [x0, z0, x0, z1]], n, i; r = r || 0;
    P.forEach(function (w, e) { var l = Math.hypot(w[2] - w[0], w[3] - w[1]), t = 0, m = seed + e * 3; while (t < l - 0.1) { m = (m * 7 + 3) % 23; var d = Math.min(l - t, 3 + (m % 4) * 1.5); if (l - t - d < 2) d = l - t; var a = [w[0] + (w[2] - w[0]) * t / l, w[1] + (w[3] - w[1]) * t / l], b = [w[0] + (w[2] - w[0]) * (t + d) / l, w[1] + (w[3] - w[1]) * (t + d) / l], s = 'blue' + (m % 3), h = e === 0 ? y1 - r : y1;
      k.poly([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]], s, { win: true }); if (!e && r) for (i = 0; i < 5; i++) { var p = i * PI / 10, q = (i + 1) * PI / 10; k.poly([[a[0], y1 - r + Math.sin(p) * r, z1 - r + Math.cos(p) * r], [b[0], y1 - r + Math.sin(p) * r, z1 - r + Math.cos(p) * r], [b[0], y1 - r + Math.sin(q) * r, z1 - r + Math.cos(q) * r], [a[0], y1 - r + Math.sin(q) * r, z1 - r + Math.cos(q) * r]], s, { win: true }); } t += d; } });
    // the two sides are square at the rolled corner; the cap covers what is left of the roof
    k.cap(rect(x0, z0, x1, z1 - r), y1, 'mwDark');
  }
  L.add('one57', {
    x: 78, z: -1004, near: 200, high: 60, cut: [[78.1, -1004, 3]],
    shell: function (k) {
      k.prism([51, -1019, 56.5, -1019, 56.5, -982.1, 105.1, -982, 105.1, -1003.4, 85.2, -1003.5, 85.1, -1012.5, 74.4, -1012.6, 74.5, -1043.3, 51.5, -1043], 0, 25.9, 'blue0', { b: 0.2, top: 'gravel' });
      pour(k, 56.5, -1022.9, 74.4, -994.8, 25.9, 301.6, 14, 3); pour(k, 74.4, -1012.5, 84.2, -994.8, 25.9, 288.4, 12, 8); pour(k, 84.2, -1001.6, 99.9, -987.6, 25.9, 225.3, 12, 5); pour(k, 56.5, -994.8, 84.2, -987.6, 25.9, 152.4, 7, 9); pour(k, 99.9, -1001, 105.1, -984, 25.9, 121.2, 9, 2); pour(k, 60, -987.6, 99.9, -982.2, 25.9, 88.6, 5, 11);
      ground(k, [56.5, -1019, 105.1, -982], 40);
    },
    detail: function (k) { k.at(81, -982, 0); for (var i = 0; i < 9; i++) { var y = 9.6 - i * 0.42, d = 0.2 + Math.pow(i / 8, 2) * 4.2; k.quad([-13, y, d], [13, y, d], [13, y + 0.44, Math.max(0.1, 0.2 + Math.pow((i - 1) / 8, 2) * 4.2)], [-13, y + 0.44, Math.max(0.1, 0.2 + Math.pow((i - 1) / 8, 2) * 4.2)], i % 3 ? 'blue1' : 'blue0'); } k.at(); entry(k, 81, -982, 0, 7, 5, 'mwSteel'); }
  });

  // ------------------------------------------------------------------ 217 West 57th (2020), 472 m: the tallest home there is. Glass between steel fins, leaning out to the east over its neighbour
  S('t217', { bay: 2.2, fh: 4.6, w: 1.9, h: 4.0, sill: 0.35, wall: '#c3ced4', sp: '#8496a1', mu: '#a3b2ba', gl: '#d9e8f1', f0: 0.34, lit: 0.6, metal: 0.85 }, 'mwGlass'); S('t217W', { bay: 3.4, w: 3.3, wall: '#93a7b3', sp: '#8ea2ae' }, 't217');
  L.add('west57_217', {
    x: -124, z: -1014, near: 210, high: 60, cut: [[-123.3, -1013.6, 3]],
    shell: function (k) {
      var V = [[[-169.9, -997.7, -140.2, -997.7, -140.1, -982.9, -105.6, -983, -105.6, -1045, -154.1, -1044.2, -154, -1013.3, -169.7, -1013.2], 0, 90], [[-152.3, -1004.2, -133.9, -1004.2, -133.8, -995, -96.4, -995.2, -96.4, -1033.5, -142.5, -1033, -142.4, -1014.2, -152.2, -1013.8], 90, 298], [[-149, -1005.4, -132.7, -1005.4, -132.7, -997.3, -99.6, -997.4, -99.6, -1031.4, -140.4, -1031, -140.3, -1014.2, -149, -1013.9], 298, 390], [[-143.9, -1007.3, -130.9, -1007.3, -130.8, -1000.8, -103, -1000.9, -103, -1028.1, -137, -1027.7, -136.9, -1014.4, -143.9, -1014.1], 390, 440], [[-137.5, -1009.7, -128.6, -1009.7, -128.5, -1005.3, -107, -1005.3, -107, -1023.9, -132.7, -1023.6, -132.7, -1014.4, -137.4, -1014.3], 440, 472]];
      V.forEach(function (v, i) {
        var P = L.wound(v[0]), y = v[1], e = v[2]; if (!i) { k.prism(P, 0, 9, 'mwLobby', { t: 0.4 }); y = 9; } else k.cap(P, y, 't217W', { down: true });
        for (var a = y; a < e - 1; a = b) { var b = Math.min(e, a + 92); k.prism(P, a, b - (b < e ? 5 : 0), 't217', { each: function (j, x0, z0, x1, z1) { return { s: Math.abs(z1 - z0) < 1 ? 't217W' : 't217' }; } }); if (b < e) k.prism(P, b - 5, b, 'mwLouvre'); } k.cap(P, e, 'mwDark'); k.cornice(P, e - 0.2, [[0, 0], [0.35, 0.1], [0.35, 1.4], [-0.3, 1.4], [-0.3, 0.2]], 'mwSteel');
      });
      ground(k, V[0][0], 40);
    },
    detail: function (k) { // the shop's front: glass in slow waves along 57th Street
      var i, x = -139; for (i = 0; i < 24; i++) { var a = 0.3 + 0.9 * Math.pow(Math.sin(i * PI / 6), 2), b = 0.3 + 0.9 * Math.pow(Math.sin((i + 1) * PI / 6), 2), w = 1.38; k.quad([x + i * w, 5, -983 + a], [x + (i + 1) * w, 5, -983 + b], [x + (i + 1) * w, 30, -983 + b], [x + i * w, 30, -983 + a], 't217W'); }
      k.box(-122.4, -982.2, 34, 2.2, 4.4, 5, 'mwSteel', { under: true }); entry(k, -122, -982.9, 0, 8, 4.2, 'mwSteel');
    }
  });

  // ------------------------------------------------------------------ 220 Central Park South (2019): a new tower in the old manner, all pale limestone, 290 m, with its villa on the park
  S('t220', { bay: 3.3, fh: 4.1, w: 2.1, h: 3.0, sill: 0.5, n: 1, dep: 0.35, px: 2, py: 2, wall: '#ddd5c3', mu: '#3f3f3c', bl: 0.45, e: 1.4, jw: 1.5, jh: 0.7, grit: 0.35, span: 1, sp: '#b9b09c' }, 'mwLime'); S('t220P', { kind: 0 }, 't220');
  L.add('cps220', {
    x: -121, z: -1089, near: 190, high: 60, cut: [[-121.2, -1089.6, 3]],
    shell: function (k) {
      var T = [[-151, -1091, -112, -1063, 0, 60], [-147, -1089, -114, -1064.5, 60, 196], [-144.5, -1087.5, -116.5, -1066, 196, 238], [-141.5, -1085.5, -119.5, -1068, 238, 262], [-138, -1083.5, -123, -1070, 262, 278], [-134.5, -1081.5, -126.5, -1072, 278, 290]];
      T.forEach(function (t, i) { var P = rect(t[0], t[1], t[2], t[3]); k.prism(P, t[4], t[5], 't220', { t: 1.6, b: i ? 0.6 : 7, each: null }); k.cornice(P, t[5] - 1.2, [[0, 0], [0.6, 0.4], [0.6, 1], [0.1, 1.2], [0.1, 2.1], [-0.4, 2.1], [-0.4, 1.2]], 't220P'); k.cap(P, t[5], 'gravel');
        if (i > 1) [[t[0], t[1]], [t[2], t[1]], [t[0], t[3]], [t[2], t[3]]].forEach(function (c) { k.box(c[0] + (c[0] < -131 ? 1.2 : -1.2), c[1] + (c[1] < -1076 ? 1.2 : -1.2), 2, 2, t[5], t[5] + 4.2, 't220P', { plain: true }); }); });
      var V = rect(-118.5, -1122.8, -94.6, -1095), W = rect(-116.5, -1119, -96.6, -1097); k.prism(V, 0, 52, 't220', { b: 7, t: 1.4, top: 'gravel' }); k.cornice(V, 51, [[0, 0], [0.7, 0.4], [0.7, 1], [0, 1.1], [0, 2], [-0.4, 2]], 't220P'); k.prism(W, 52, 66, 't220', { t: 1.2, top: 'gravel' }); k.cornice(V, 6.4, [[0, 0], [0.4, 0.2], [0.4, 0.7], [0, 0.9]], 't220P');
      k.prism(rect(-112, -1095, -94.6, -1063), 0, 14, 't220', { b: 6, t: 1, top: 'mwPlant' }); k.flood = ['#ffe6bd', 0.8, 0.5, 262, 292]; k.lathe(-130.5, -1076.7, [[3.4, 290], [3.4, 293], [0, 294.5]], 8, 't220P', { flat: true }); k.flood = null; k.solid(-131.5, -1077, 19.5, 14, 0, 60); k.solid(-106.5, -1109, 12, 14, 0, 50); k.solid(-103, -1079, 9, 16, 0, 14);
    },
    detail: function (k) { entry(k, -106.5, -1122.8, PI, 5, 4, 't220P'); entry(k, -131, -1063, 0, 5, 4, 't220P'); k.at(); k.cornice(rect(-118.5, -1122.8, -94.6, -1095), 0, [[0.25, 0], [0.25, 1], [0, 1.2]], 'granite'); }
  });

  // ------------------------------------------------------------------ Hearst Tower, Eighth and 57th: steel triangles (2006) standing on a theatrical stone base (1928)
  S('hearst', { bay: 1.55, fh: 4.1, w: 1.5, h: 3.2, sill: 0.55, wall: '#8c9aa2', sp: '#6f808a', mu: '#a7b2b8', gl: '#cbdce6', f0: 0.32, lit: 0.9, bl: 0.2 }, 'mwGlass'); S('hearstB', { bay: 3.7, fh: 4.4, w: 1.7, h: 2.5, sill: 0.8, wall: '#d3c5a6', mu: '#4b4a44', jw: 1.2, jh: 0.6, e: 3.4, grit: 0.7 }, 'mwLime'); S('hearstBP', { kind: 0 }, 'hearstB');
  L.add('hearst', {
    x: -324, z: -920.6, near: 220, high: 50, cut: [[-303.7, -920.1, 3]],
    shell: function (k) {
      // the old base: cut corners, columns that stand clear of them and carry urns
      var c = 6, B = [-353, -890.3, -292 - c, -890.3, -291.9, -890.3 - c, -291.9, -950.9 + c, -292 - c, -950.9, -353, -950.9]; k.prism(B, 0, 6.4, 'hearstB', { plain: true }); k.prism(B, 6.4, 10.2, 'hearstB', { fl: 1 }); k.prism(B, 10.2, 22.2, 'hearstB', { fl: 3 }); k.prism(B, 22.2, 26.4, 'hearstB', { fl: 1 }); k.cornice(B, 9.8, [[0, 0], [0.5, 0.3], [0.7, 0.8], [0.7, 1.9], [0, 1.9]], 'hearstBP'); k.cornice(B, 6, [[0, 0], [0.5, 0.3], [0.5, 0.8], [0, 1]], 'hearstBP'); k.cornice(B, 21.6, [[0, 0], [0.4, 0.2], [0.9, 0.8], [0.9, 1.3], [0, 1.6]], 'hearstBP'); k.cornice(B, 26.4, [[0, 0], [0, 1.5], [-0.6, 1.5], [-0.6, 0]], 'hearstBP'); k.cap(B, 26.4, 'gravel');
      [[-296.2, -890.9], [-292.5, -894.6], [-296.2, -950.3], [-292.5, -946.6], [-292.2, -911.8], [-292.2, -929.4], [-317, -890.6], [-326, -890.6], [-317, -950.6], [-326, -950.6]].forEach(function (p) { var x = p[0], z = p[1]; k.box(x, z, 2.2, 2.2, 0, 10.6, 'hearstBP', { plain: true }); k.lathe(x, z, [[1.05, 10.6], [0.95, 11.4], [0.8, 30], [1.1, 30.6]], 8, 'hearstBP'); k.lathe(x, z, [[0.5, 30.6], [1.25, 32.4], [1.05, 33.6], [0.4, 34], [0, 35.4]], 6, 'hearstBP'); });
      // the clear storey, then nine rows of triangles: nodes at the corners on every other row, so the corners are bitten off between
      var X0 = -351.7, X1 = -301.7, Z0 = -939.8, Z1 = -901.8, cx = -326.7, cz = -920.8, y0 = 34.3, H = 142.9 / 9, r = function (j) { var P = [], h = j & 1 ? 0.5 : 0, i; for (i = 0; i < 4; i++) P.push([X0 + (i + h) * 12.5, Z1]); for (i = 0; i < 3; i++) P.push([X1, Z1 - (i + h) * 12.667]); for (i = 0; i < 4; i++) P.push([X1 - (i + h) * 12.5, Z0]); for (i = 0; i < 3; i++) P.push([X0, Z0 + (i + h) * 12.667]); return P; };
      k.prism(rect(X0 + 1.5, Z0 + 1.5, X1 - 1.5, Z1 - 1.5), 26.4, y0, 'mwLobby'); k.cap(rect(X0 + 1, Z0 + 1, X1 - 1, Z1 - 1), y0, 'mwSteel', { down: true });
      for (var j = 0; j < 9; j++) { var A = r(j), Q = r(j + 1), a = y0 + j * H, b = a + H, n = 14; for (var i = 0; i < n; i++) { var i2 = (i + 1) % n, h = j & 1, t1, t2, V = function (p, y) { return [p[0], y, p[1]]; };
        t1 = [V(A[i], a), V(A[i2], a), V(h ? Q[i2] : Q[i], b)]; t2 = [V(h ? A[i] : A[i2], a), V(Q[i2], b), V(Q[i], b)]; k.seed = 3 + (i * 5 + j) % 40; [t1, t2].forEach(function (t, m) { t = pane(k, t, cx, cz, 'hearst'); var N = up(t[0], t[1], t[2]); for (var e = 0; e < 3; e++) { var p = t[e], q = t[(e + 1) % 3]; if (Math.abs(p[1] - q[1]) < 0.1 ? m === 0 : true) bar(k, p, q, N, 1.0, 'mwSteel', 0.1); } }); } }
      var T = r(9), F = []; T.forEach(function (p) { F.push(p[0], p[1]); }); k.cap(F, 177.2, 'mwDark'); k.cornice(F, 177.2, [[0, 0], [0.1, 0], [0.1, 4.8], [-0.5, 4.8], [-0.5, 0]], 'hearst');
      ground(k, B, 26);
    },
    detail: function (k) {
      k.at(-291.9, -920.6, PI / 2); k.face(-7, 0, 7, 0, 0, [0, 0, 14, 0, 14, 15, 0, 15], [k.arch(7, 0, 8, 7, 12)], 'hearstBP', { deep: -0.15, off: 0.9, fill: 'mwLobby' }); k.box(0, 0.8, 15.4, 1.8, 15, 16, 'hearstBP', { under: true }); k.quad([-3, 0.05, 0.25], [3, 0.05, 0.25], [3, 3, 0.25], [-3, 3, 0.25], 'door'); k.at();
      for (var i = 0; i < 6; i++) [[-347 + i * 9, -890.2, 0], [-347 + i * 9, -951, PI]].forEach(function (p) { if (i === 3 || p[0] > -299) return; k.at(p[0], p[1], p[2]); k.quad([-3.2, 0.6, 0.1], [3.2, 0.6, 0.1], [3.2, 4.8, 0.1], [-3.2, 4.8, 0.1], 'winBig'); k.box(0, 0.2, 7.2, 0.4, 4.8, 5.3, 'hearstBP', { under: true }); }); k.at(-291.9, -920.6, PI / 2); [-22, -14.6, 14.6, 22].forEach(function (u) { k.quad([u - 3, 0.6, 0.1], [u + 3, 0.6, 0.1], [u + 3, 4.8, 0.1], [u - 3, 4.8, 0.1], 'winBig'); k.box(u, 0.2, 6.8, 0.4, 4.8, 5.3, 'hearstBP', { under: true }); }); k.at();
    }
  });

  // ------------------------------------------------------------------ the two towers on Columbus Circle (2003): a base that follows the circle, two dark slabs cut on the slant of Broadway
  S('cc', { bay: 1.5, fh: 4.0, w: 1.4, h: 3.0, wall: '#4d5a63', sp: '#39454d', mu: '#75838b', gl: '#a7bccb', f0: 0.3, lit: 0.8 }, 'mwGlass'); S('ccStone', { bay: 3, fh: 4, w: 2.3, h: 2.8, sill: 0.6, dep: 0.25, wall: '#a9a194', mu: '#4c5358', jw: 1.5, jh: 0.8, e: 0.6 }, 'mwLime'); S('ccNet', { bay: 2.6, fh: 2.6, w: 2.5, h: 2.5, sill: 0.05, dep: 0.03, mw: 0.03, fr: 0.03, wall: '#aebcc4', gl: '#eef5f8', f0: 0.1, bl: 0, lit: 5, px: 1, py: 1 }, 'mwGlass');
  L.add('columbus10', {
    x: -375, z: -1125, near: 230, high: 50, cut: [[-374.6, -1123, 3]],
    shell: function (k) {
      var A = [-441.5, -1067.8, -292.6, -1067.7, -292.6, -1071.2, -301.8, -1072.3, -313, -1080.5, -325.3, -1092.7, -335.7, -1107.4, -341.6, -1124.3, -346.2, -1124.5, -345.8, -1151, -341.6, -1151, -337.1, -1165, -354.5, -1195.3, -441.5, -1195.3];
      var B = [-437.3, -1070.5, -319.5, -1070.5, -343, -1089.7, -375.7, -1124.6, -374, -1157.1, -357, -1190.4, -437.3, -1190.4], N = [-437.3, -1083.4, -337.7, -1083.4, -373.6, -1124.5, -437.3, -1124.5], M = [-437.3, -1150.8, -375.7, -1150.7, -366, -1186.3, -437.3, -1186.1];
      k.prism(A, 0, 9, 'mwLobby', { t: 0.4 }); k.prism(A, 9, 41.7, 'ccStone', { t: 1.5, each: function (i, x0, z0, x1, z1) { return Math.min(z0, z1) < -1123 && Math.max(z0, z1) > -1152 && x0 > -350 && x1 > -350 && Math.abs(z1 - z0) > 20 ? { s: 'ccNet', t: 0, e: 0 } : null; } }); k.cap(A, 41.7, 'gravel'); k.cornice(A, 40.6, [[0, 0], [0.5, 0.2], [0.5, 1], [0, 1.4], [0, 2], [-0.4, 2]], 'ccStone');
      k.prism(B, 41.7, 58, 'cc', { top: 'gravel' }); k.prism(N, 58, 109, 'cc', { top: 'gravel' }); k.prism(M, 58, 99.3, 'cc', { top: 'gravel' });
      [[[-400, -1124.5, -383, -1092.7, -352.5, -1092.7, -349.8, -1088.7, -373.6, -1124.5], 109], [[-434, -1182.6, -416.9, -1150.8, -388.9, -1150.7, -407.1, -1186.1, -428.3, -1186.1], 99.3]].forEach(function (t) {
        var P = t[0], y; for (y = t[1]; y < 200; y = e) { var e = y + 47 > 200 ? 213 : y + 47; k.prism(P, y, e - 2.6, 'cc'); k.prism(L.grow(P, -0.4), e - 2.6, e, 'mwLouvre'); } k.cap(P, 222, 'mwDark'); k.flood = ['#dfe8ff', 1.1, 0.9, 210, 231]; k.cornice(P, 213, [[0, 0], [0, 16], [-0.6, 16], [-0.6, 0]], 'ccNet'); k.flood = null;
        for (var i = 0; i < P.length; i += 2) k.tube([[P[i], t[1], P[i + 1]], [P[i], 230.2, P[i + 1]]], 0.3, 3, 'mwSteel');
      });
      // solid along the curve
      [[-399, -1131, 42, 64], [-346, -1078, 26, 10], [-352, -1100, 16, 14], [-350, -1172, 11, 21]].forEach(function (b) { k.solid(b[0], b[1], b[2], b[3], 0, 41); });
    },
    detail: function (k) { entry(k, -345.6, -1137.8, PI / 2 - 0.02, 14, 8, 'mwSteel'); k.at(); for (var i = 0; i < 6; i++) k.tube([[-344.9, 9, -1149 + i * 4.6], [-344.9, 41, -1149 + i * 4.6]], 0.12, 4, 'mwSteel'); for (i = 0; i < 9; i++) k.tube([[-344.9, 10 + i * 3.8, -1150], [-344.9, 10 + i * 3.8, -1125]], 0.05, 3, 'mwSteel'); }
  });

  // ------------------------------------------------------------------ 53 West 53rd (2019), over the museum: steel-grey bones on the slant, three slabs shaved to points, 320 m
  S('t53', { bay: 1.6, fh: 3.8, w: 1.5, h: 3.1, wall: '#2a2e31', sp: '#2f3538', mu: '#3a3f42', gl: '#87939b', f0: 0.24, lit: 0.6 }, 'mwGlass'); S('t53B', { kind: 0, tex: 'stucco', wall: '#b4b8b7', rough: 0.45, metal: 0.4, grit: 0.3 }); S('t53C', { kind: 0, tex: 'stucco', wall: '#e4e4df', rough: 0.5, grit: 0.2 });
  L.add('west53_53', {
    x: 338, z: -684, near: 190, high: 60, cut: [[338.7, -685.7, 3]],
    shell: function (k) {
      var A = [316.8, -652.4, 343.5, -652.4, 343.5, -683, 355.7, -683, 355.7, -713.5, 322.8, -713.5, 322.8, -683, 316.8, -683]; k.prism(A, 0, 8, 'mwLobby', { t: 0.3, top: 'gravel' });
      // slabs side by side, west to east; every long wall leans in on its way up: [x0, x1, foot z0 z1, top z0 z1, height, how much the top slants]
      [[316.8, 326, -683, -652.4, -683, -671, 214, 14], [326, 335, -713.5, -652.4, -688, -677, 320, -16], [335, 343.5, -713.5, -652.4, -696, -682, 290, 12], [343.5, 355.7, -713.5, -683, -700, -691, 226, -14]].forEach(function (s, n) {
        var y = 8, h = s[6], q = s[7], a0 = [s[0], y], F = function (x, z, t) { return [x, t, z]; }, P = [[s[0], s[3]], [s[1], s[3]], [s[1], s[2]], [s[0], s[2]]], Q = [[s[0], s[5], h - Math.max(0, q)], [s[1], s[5], h - Math.max(0, -q)], [s[1], s[4], h - Math.max(0, -q)], [s[0], s[4], h - Math.max(0, q)]];
        crystal(k, P.map(function (p) { return [p[0], p[1], y]; }), Q, 't53', { top: 't53B', sunk: 6 });
        // its bones: on each of the four faces, zigzags that never quite repeat
        for (var f = 0; f < 4; f++) { var g = (f + 1) % 4, at = function (u, v) { var a = P[f], b = P[g], c = Q[g], d = Q[f], x = (a[0] + (b[0] - a[0]) * u) * (1 - v) + (d[0] + (c[0] - d[0]) * u) * v, z = (a[1] + (b[1] - a[1]) * u) * (1 - v) + (d[1] + (c[1] - d[1]) * u) * v, t = y * (1 - v) + (d[2] + (c[2] - d[2]) * u) * v; return [x, t, z]; }, N = up(at(0, 0), at(1, 0), at(0, 1)), mx = at(0.5, 0.5); if (N[0] * (mx[0] - (s[0] + s[1]) / 2) + N[2] * (mx[2] - (s[2] + s[3]) / 2) < 0) N = [-N[0], -N[1], -N[2]];
          [[0, 0, 0, 1], [1, 0, 1, 1]].forEach(function (e) { bar(k, at(e[0], e[1]), at(e[2], e[3]), N, 1.25, 't53B'); }); var c = f & 1 ? 6 : 9, w = f & 1 ? [0, 0.62, 0.2, 1, 0.45, 0.9, 0.1, 0.7] : [0, 1, 0.15, 0.85, 0, 1, 0.3, 1, 0, 0.8]; for (var i = 0; i < c; i++) bar(k, at(w[(i + n) % w.length], i / c), at(w[(i + n + 1) % w.length], (i + 1) / c), N, 1.45, 't53B'); if (!(f & 1)) continue; for (i = 0; i < 5; i++) bar(k, at(1 - w[(i + n) % w.length], i / 5), at(1 - w[(i + n + 1) % w.length], (i + 1) / 5), N, 1.45, 't53B'); }
      });
      ground(k, A, 40);
    },
    detail: function (k) { entry(k, 330, -652.4, 0, 6, 4.4, 't53B'); k.at(330, -652.4, 0); k.box(0, 2.1, 26, 4.2, 4.5, 4.95, 't53C', { plain: true, under: true }); for (var i = 0; i < 7; i++) { var x = -12.4 + i * 4.13; k.tube([[x, 0.1, 3.7], [x, 4.5, 3.7]], 0.08, 6, 't53C'); if (i < 6) k.tube([[x, 3.4, 3.7], [x + 0.6, 4.2, 3.7], [x + 2.06, 4.5, 3.7], [x + 3.53, 4.2, 3.7], [x + 4.13, 3.4, 3.7]], 0.05, 5, 't53C'); } k.at(); }
  });

  // ------------------------------------------------------------------ Hudson Yards. The City's model has blocks here: shapes and heights after what is published
  S('hy', { bay: 1.52, fh: 4.3, w: 1.47, h: 3.6, sill: 0.45, wall: '#93a5af', sp: '#66808f', mu: '#a2b1b9', gl: '#cfe2ee', f0: 0.36, bl: 0.1, lit: 0.9 }, 'mwGlass'); S('hyMall', { bay: 6, fh: 7, w: 5.6, h: 6.2, sill: 0.4, dep: 0.1, wall: '#8d8f8e', f0: 0.18, lit: 2, bl: 0 }, 'mwGlass'); S('hyStone', { bay: 4.4, fh: 4.3, w: 3.2, h: 3.7, sill: 0.3, n: 1, dep: 0.3, px: 2, py: 1, wall: '#cfc3ac', mu: '#5b5a55', jw: 0, jh: 0, f0: 0.22, e: 0.5, grit: 0.4, lit: 0.6 }, 'mwLime'); S('hyBronze', { bay: 2.2, w: 1.9, wall: '#8b7a64', sp: '#5b554c', mu: '#7d6f5b', gl: '#c4d2d8', lit: 0.6 }, 'hy');
  L.add('hudson30', {   // 387 m; its deck hangs out over the plaza at 335
    x: -880, z: 1020, near: 240, high: 60, cut: [[-905.5, 1050.9, 3]],
    shell: function (k) {
      var Mall = [-950, 1036, -843, 1036, -843, 1133, -949, 1133]; k.prism(Mall, 0, 7.4, 'mwLobby', { t: 0.3 }); k.prism(Mall, 7.4, 35, 'hyMall', { t: 1, top: 'gravel' }); k.prism([-930, 1050, -860, 1050, -860, 1118, -930, 1118], 35, 41, 'mwLouvre', { top: 'gravel' });
      var F = [[-905, 1036, 0], [-843, 1036, 0], [-843, 973, 0], [-905, 973, 0]], M = [[-904, 1036, 150], [-843, 1032, 150], [-843, 975, 150], [-901, 973, 150]]; k.prism([-905, 1036, -843, 1036, -843, 973, -905, 973], 0, 10, 'mwLobby', { t: 0.4 }); F.forEach(function (p) { p[2] = 10; });
      crystal(k, F, M, 'hy', { edge: 0.25 }); crystal(k, M, [[-897, 1027, 352], [-856, 1021, 387], [-857, 986, 375], [-893, 982, 343]], 'hy', { edge: 0.3, top: 'mwDark', sunk: 8 });
      // the deck: a triangle of glass and steel, 24 m out to the south
      var D = [[-895.5, 335, 1027], [-862, 335, 1023], [-884, 335, 1051]]; k.poly(D, 'mwSteel', { n: [0, 1, 0] }); k.poly(D.map(function (p) { return [p[0], 331.5, p[2]]; }), 'mwDark', { n: [0, -1, 0] }); [[0, 2], [2, 1]].forEach(function (e) { var a = D[e[0]], b = D[e[1]]; k.quad([a[0], 331.5, a[2]], [b[0], 331.5, b[2]], [b[0], 335.2, b[2]], [a[0], 335.2, a[2]], 'mwSteel'); k.quad([a[0], 335.2, a[2]], [b[0], 335.2, b[2]], [b[0], 338, b[2]], [a[0], 338, a[2]], 'hyRail'); }); k.poly([[-884, 331.5, 1047], [-893, 331.5, 1027], [-884, 314, 1027.4]], 'mwDark'); k.poly([[-884, 331.5, 1047], [-884, 314, 1027.4], [-872, 331.5, 1026]], 'mwDark');
      ground(k, Mall, 35); k.solid(-874, 1004.5, 31, 31.5, 0, 60);
    },
    detail: function (k) { entry(k, -950, 1085, -PI / 2, 14, 7, 'mwSteel'); entry(k, -874, 973, PI, 9, 6, 'mwSteel'); entry(k, -843, 1004, PI / 2, 9, 6, 'mwSteel'); k.at(); for (var i = 0; i < 12; i++) k.box(-950.4, 1040 + i * 8.2, 0.9, 0.9, 0, 35, 'hyStone', { plain: true }); }
  });
  S('hyRail', { bay: 1.6, fh: 3, w: 1.56, h: 2.9, sill: 0.04, wall: '#aebcc4', f0: 0.2, bl: 0, lit: 0 }, 'mwGlass');
  L.add('hudson10', {   // 268 m; leans its cut top the other way, and stands over the High Line on tall concrete legs
    x: -895, z: 1160, near: 220, high: 60, cut: [[-902, 1156.5, 3]],
    shell: function (k) {
      var P = [-934.2, 1134, -859, 1134, -859, 1171, -934.2, 1171]; k.prism(P, 0, 8, 'mwLobby', { t: 0.4 }); k.cap([-934.2, 1171, -859, 1171, -859, 1186, -934.2, 1186], 14, 'mwDark', { down: true }); k.prism([-934.2, 1134, -859, 1134, -859, 1186, -934.2, 1186], 14, 44, 'hy', { top: 'gravel' }); k.prism(P, 8, 14, 'hy');
      for (var i = 0; i < 6; i++) k.box(-931.5 + i * 14, 1184, 1.8, 1.8, 0, 14, 'hyStone', { plain: true });
      crystal(k, [[-930, 1186, 44], [-859, 1186, 44], [-859, 1136, 44], [-930, 1136, 44]], [[-918, 1177, 268], [-871, 1181, 246], [-866, 1146, 236], [-914, 1142, 256]], 'hy', { edge: 0.28, top: 'mwDark', sunk: 8 }); k.solid(-896.6, 1152.5, 37.6, 18.5, 0, 14);
    },
    detail: function (k) { entry(k, -859, 1152, PI / 2, 9, 6, 'mwSteel'); entry(k, -896, 1134, PI, 8, 6, 'mwSteel'); }
  });
  L.add('hudson15', {   // 279 m; a square foot that turns into four round stalks tied together
    x: -1050, z: 1148, near: 210, high: 60, cut: [[-1039.6, 1147.9, 3]],
    shell: function (k) {
      var x = -1057, z = 1147.6, i, j, n = 40, y = [0, 9, 70, 110, 150, 190, 230, 279], R = function (a, t) { var c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), sq = Math.min(23 / Math.max(c, s), 28.5), q = 17.6 + 6.6 * Math.pow(Math.abs(Math.sin(2 * a)), 1.1); return sq * (1 - t) + q * t; };
      for (j = 0; j + 1 < y.length; j++) for (i = 0; i < n; i++) { var a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, t0 = Math.max(0, Math.min(1, (y[j] - 70) / 150)), t1 = Math.max(0, Math.min(1, (y[j + 1] - 70) / 150)), p = function (g, t, h) { var r = R(g, t); return [x + Math.sin(g) * r, h, z + Math.cos(g) * r]; }; k.poly([p(a, t0, y[j]), p(b, t0, y[j]), p(b, t1, y[j + 1]), p(a, t1, y[j + 1])], j ? 'hy' : 'mwLobby', { win: true, u: 0 }); }
      var T = []; for (i = 0; i < n; i++) { a = i / n * 2 * PI; T.push(x + Math.sin(a) * R(a, 1), z + Math.cos(a) * R(a, 1)); } k.cap(T, 277, 'mwDark'); k.cap(T.map(function (v, q) { return q & 1 ? z + (v - z) * 0.985 : x + (v - x) * 0.985; }), 279, 'mwSteel'); k.solid(x, z, 22, 22, 0, 70);
    },
    detail: function (k) { entry(k, -1057, 1124.4, PI, 8, 5, 'mwSteel'); entry(k, -1057, 1170.8, 0, 8, 5, 'mwSteel'); }
  });
  L.add('hudson35', {   // 305 m; limestone edges and glass, turning as it steps
    x: -1057, z: 1000, near: 210, high: 60, cut: [[-1057.7, 1000.3, 3]],
    shell: function (k) {
      var x = -1057, z = 1000, V = [[26, 28, 0, 46, 0], [23, 24, 46, 112, 0], [21, 22, 112, 178, 0.12], [19, 20.5, 178, 232, 0], [17, 18.5, 232, 276, 0.12], [14.5, 15.5, 276, 305, 0]]; V.forEach(function (v, i) {
        var a = v[0], b = v[1], c = a * 0.3, P = [x - a + c, z - b, x + a, z - b, x + a, z + b - c, x + a - c, z + b, x - a, z + b, x - a, z - b + c]; if (!i) k.prism(P, 0, 8, 'mwLobby', { t: 0.4 }); k.prism(P, i ? v[2] : 8, v[3], 'hyStone', { t: 1.2, e: 1.2, each: function (j) { return j === 2 || j === 5 ? { s: 'hy', e: 0 } : null; } }); k.cap(P, v[3], 'gravel'); k.cornice(P, v[3], [[0, 0], [0, 1.3], [-0.4, 1.3], [-0.4, 0]], 'hyStone'); if (i) k.cap(P, v[2] + 0.02, 'mwDark', { down: true }); });
      k.solid(x, z, 26, 28, 0, 60);
    },
    detail: function (k) { entry(k, -1057, 1028, 0, 8, 5, 'hyBronze'); entry(k, -1057, 972, PI, 8, 5, 'hyBronze'); }
  });
  L.add('spiral', {   // 66 Hudson Boulevard, 314 m: a planted step winds once round the tower on its way to the top
    x: -888, z: 830, near: 220, high: 60, cut: [[-888.3, 830.3, 3]],
    shell: function (k) {
      var X0 = -935, X1 = -841.5, Z0 = 803, Z1 = 857.5; k.prism(rect(X0, Z0, X1, Z1), 0, 9, 'mwLobby', { t: 0.4 }); var r = [X0, Z0, X1, Z1], y = 9, i, n = 21, st = (314 - 9) / n, D = [2.7, 1.35, 2.9, 1.35];
      // each storey-group takes a bite out of the side whose turn it is; the bite carries trees
      for (i = 0; i < n; i++) { var s = Math.floor(i / 5.3) % 4, o = r.slice(), h = y + st, P = rect(r[0], r[1], r[2], r[3]); k.prism(P, y, h, 'hyBronze', { e: 0 }); k.cornice(P, h - 0.4, [[0, 0], [0.12, 0], [0.12, 1.5], [-0.12, 1.5]], 'hyRail'); if (s === 0) r[3] -= D[1] * 1.6; else if (s === 1) r[0] += D[0] * 1.6; else if (s === 2) r[1] += D[1] * 1.6; else r[2] -= D[2] * 1.6; k.cap(P, h, i < n - 1 ? 'mwPlant' : 'mwDark');
        var gx = s === 1 ? (o[0] + r[0]) / 2 : s === 3 ? (o[2] + r[2]) / 2 : 0, gz = s === 0 ? (o[3] + r[3]) / 2 : s === 2 ? (o[1] + r[1]) / 2 : 0; for (var j = 0; j < 6 && i < n - 1; j++) { var u = (j + 0.5 + (i % 2) * 0.3) / 6.4; k.lathe(gx || o[0] + (o[2] - o[0]) * u, gz || o[1] + (o[3] - o[1]) * u, [[0, h + 0.2], [1.15, h + 1.4], [0.75, h + 3], [0, h + 3.8]], 4, 'mwPlant'); } y = h; }
      ground(k, rect(X0, Z0, X1, Z1), 60);
    },
    detail: function (k) { entry(k, -935, 830, -PI / 2, 12, 7, 'hyBronze'); entry(k, -841.5, 830, PI / 2, 10, 6, 'hyBronze'); }
  });
})();
