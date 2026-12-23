/*
 * Midtown East, 3: Fifth Avenue's east side (its walls stand at x = 598) from 34th to 60th Street, and Madison Avenue (its west side at
 * x = 726, its east side at 750). Shared pieces: RP.Landmarks.E in mideast.js.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, D = L.D, E = L.E, R = E.R;

  // the outline with its outer corners rounded (r metres, n pieces each)
  E.round = function (P, r, n, only) {
    P = L.wound(P); var Q = [], m = P.length / 2, i, j; for (i = 0; i < m; i++) { var a = (i + m - 1) % m, b = (i + 1) % m, p = [P[i * 2], P[i * 2 + 1]], u = [P[a * 2] - p[0], P[a * 2 + 1] - p[1]], v = [P[b * 2] - p[0], P[b * 2 + 1] - p[1]], lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]), t = u[0] * v[1] - u[1] * v[0]; if (t > 0 || Math.min(lu, lv) < r * 1.2 || only && !only(p[0], p[1])) { Q.push(p[0], p[1]); continue; }
      u = [u[0] / lu * r, u[1] / lu * r]; v = [v[0] / lv * r, v[1] / lv * r]; for (j = 0; j <= n; j++) { var q = PI / 2 * j / n, c = 1 - Math.sin(q), s = 1 - Math.cos(q); Q.push(p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s); } } return Q;
  };
  // a row of shop windows with awnings along the current front: from x0 to x1, each w wide
  function shops(k, x0, x1, w, h, aw, s) { var n = Math.max(1, Math.round((x1 - x0) / w)), d = (x1 - x0) / n; for (var i = 0; i < n; i++) { var x = x0 + (i + 0.5) * d; E.pane(k, x - d / 2 + 0.45, x + d / 2 - 0.45, 0.5, h, 0.07, s || 'shop'); if (aw) E.awning(k, x, d - 1.2, h - 1.1, 1.2, aw); } }
  function portal(k, x, w, h, W, H, s, o) { o = o || {}; k.face(x - W / 2, 0, x + W / 2, 0, 0, [0, 0, W, 0, W, H, 0, H], [o.arch ? k.arch(W / 2, 0, w, h, 12) : [(W - w) / 2, 0, (W + w) / 2, 0, (W + w) / 2, h, (W - w) / 2, h]], s, { off: o.off || 0.7, deep: 0, noFoot: true }); E.doors(k, x, w, Math.min(3.4, h), o.door || 'door', 0.09); if (h > 3.6 || o.arch) E.pane(k, x - w / 2, x + w / 2, 3.4, o.arch ? h + w / 2 : h, 0.085, o.glass || 'walGr'); }

  // ------------------------------------------------------------------ B. Altman's store (1906)
  S('alt', { kind: 1, bay: 5.0, fh: 5.2, w: 3.2, h: 3.3, sill: 1, n: 1, dep: 0.45, px: 3, py: 2, tex: 'stone', wall: '#c4b89f', mu: '#3e3a33', jw: 1.6, jh: 0.75, bl: 0.2, e: 1.6 });
  L.add('fifth365', {
    x: 647, z: 832, near: 190, local: true, cut: [[653.9, 837.8, 3]],
    shell: function (k) {
      var T = D.fifth365, P = L.wound(T[0][2]); k.prism(P, 0, 11.4, 'alt', { fl: 2 }); k.prism(P, 11.4, 35, 'alt', { t: 1.2 }); k.prism(P, 35, 43.8, 'alt', { fl: 1, t: 2.4, b: 1 }); k.cap(P, 43.8, 'gravel'); E.stack(k, T.slice(1), 'alt', { par: 'limeP' }); k.cornice(P, 10.6, [[0, 0], [0.4, 0.2], [0.5, 0.8], [0, 1]], 'limeP'); k.cornice(P, 34, [[0, 0], [0.3, 0.2], [0.4, 0.8], [0, 1]], 'limeP'); k.cornice(P, 41.8, [[0, 0], [0.5, 0.4], [0.8, 0.9], [1.7, 1.3], [1.8, 2], [0, 2.4], [0, 3], [-0.5, 3]], 'limeP'); E.solid(k, T);
      k.solid(598, 832, 1.4, 0.7, 0, 9);
    },
    detail: function (k) {
      // the colonnade on Fifth Avenue
      E.front(k, 'w', 598.8, 832.2); [-15.5, -10.3, -5.2, 5.2, 10.3, 15.5].forEach(function (x) { k.column(x, 1.1, 0.52, 0.1, 9, 'limeP', { order: 2, n: 12 }); }); k.beam(-17, 17, 1.9, 1.9, 9, 1.9, 'limeP'); [-12.9, -7.7, 0, 7.7, 12.9].forEach(function (x, i) { E.pane(k, x - 1.8, x + 1.8, i === 2 ? 3.6 : 0.6, 8.2, 0.08, 'walGr'); }); E.doors(k, 0, 5, 3.6, 'door', 0.09);
      [-26, 26].forEach(function (x) { shops(k, x - 3.4, x + 3.4, 6.8, 5.6); }); E.flag(k, -8, 12.4, 0.5, 6, 'us'); E.flag(k, 8, 12.4, 0.5, 6, ['clothB', 'clothY', 'clothB']); E.front(k, 's', 647, 861.9); shops(k, -46, 46, 5, 5.4, 'clothG'); E.front(k, 'n', 647, 802.4); shops(k, -46, 46, 5, 5.4);
    }
  });

  // ------------------------------------------------------------------ the old Tiffany store at 37th Street (1906): a Venetian palace
  S('ven', { kind: 1, bay: 5.6, fh: 5, w: 3.9, h: 4.0, sill: 0.5, n: 1, dep: 0.9, px: 3, py: 2, tex: 'stucco', wall: '#c9c4b7', mu: '#6a665d', bl: 0.1, e: 1.3, rough: 0.55, grit: 0.7 });
  L.add('fifth401', {
    x: 620, z: 662, near: 180, local: true, cut: [[617.2, 666.8, 3]],
    shell: function (k) {
      var T = D.fifth401, P = L.wound(T[0][2]); k.prism(P, 0, 36.7, 'ven', { fl: 7, t: 1.4 }); k.cap(P, 36.7, 'gravel'); k.prism(T[1][2], 36.7, 40, 'marbleP'); k.cap(L.wound(T[1][2]), 40, 'gravel'); k.solid(596.8, 662.2, 0.8, 18.4, 0, 36); E.solid(k, T); [12, 23.4, 35].forEach(function (y, i) { k.cornice(P, y, i < 2 ? [[0, 0], [0.7, 0.1], [1, 0.6], [1.2, 1.1], [0, 1.4]] : [[0, 0], [0.8, 0.2], [1.2, 0.9], [2, 1.2], [2.1, 1.8], [0, 2.2]], 'marbleP'); });
      k.far(true); E.front(k, 'w', 597, 662.2); for (var i = 0; i < 7; i++) for (var j = 0; j < 3; j++) k.box(-17.2 + i * 5.73, 0.35, 1.7, 0.7, [0.6, 13.4, 24.8][j], [12, 23.4, 35][j], 'marbleP', { plain: true }); k.far(false);
    },
    detail: function (k) { [['w', 597, 662.2, 7, 17.2], ['s', 620.8, 680.7, 0, 0]].forEach(function (f, q) { if (q) return; E.front(k, f[0], f[1], f[2]); for (var i = 0; i < 7; i++) for (var j = 0; j < 3; j++) [-0.5, 0.5].forEach(function (d) { k.column(-17.2 + i * 5.73 + d, 0.45, 0.36, [0.4, 13.4, 24.8][j], [12, 23.4, 35][j], 'marbleP', { order: 1, n: 8 }); }); E.doors(k, 0, 3.6, 3.4, 'door', 0.1); }); }
  });

  // ------------------------------------------------------------------ Morgan Library (1906) and its glass court
  S('mor', { kind: 0, tex: 'stucco', wall: '#cdc8bc', jw: 1.5, jh: 0.62, rough: 0.55, grit: 0.6 });
  L.add('morgan', {
    x: 776, z: 662, near: 180, local: true, cut: [[774.8, 661.9, 3], [784.7, 685.2, 3]],
    shell: function (k) {
      var T = D.morgan; T.forEach(function (t) { var lib = t[2][1] > 676 || t[2][3] > 678; k.prism(t[2], t[0], t[1], t[1] > 15 ? 'lobby' : lib ? 'mor' : 'brL', t[1] > 15 ? {} : { b: 1 }); k.cap(L.wound(t[2]), t[1], 'gravel'); }); E.solid(k, T); var zf = zOf(D.morgan); k.solid(785.3, zf - 9, 5.9, 9, 0, 9.4); k.solid(784.7, zf + 1.3, 4, 1.3, 0, 1); E.stair(k, 's', 784.7, zf, 2.6, 8, 1, 6);
    },
    detail: function (k) {
      // the library's porch on 36th Street: an arch between paired columns, two lionesses
      E.front(k, 's', 784.7, 699.6); k.at(784.7, zOf(D.morgan), 0); k.face(-5.6, 0, 5.6, 0, 0, [0, 0, 11.2, 0, 11.2, 9.4, 0, 9.4], [k.arch(5.6, 1, 3.4, 4.2, 12)], 'marbleP', { off: 1.6, deep: 0, noFoot: true }); E.pane(k, -1.7, 1.7, 1, 7, 0.09, 'bzDoor'); k.quad([-1.7, 1, 0.1], [1.7, 1, 0.1], [1.7, 4.4, 0.1], [-1.7, 4.4, 0.1], 'bzDoor'); [-3.9, -2.6, 2.6, 3.9].forEach(function (x) { k.column(x, 2, 0.3, 1, 7.4, 'marbleP', { order: 2, n: 10 }); }); k.beam(-5.6, 5.6, 2.5, 2.5, 7.4, 1.4, 'marbleP'); k.steps(0, 2.6, 8, 1, 6, 'marbleP'); [-5.4, 5.4].forEach(function (x) { k.box(x, 3.4, 1.6, 3.4, 0, 1.3, 'marbleP', { plain: true }); k.lion(x, 1.3, 3.3, 2.7, 'marbleP'); }); k.pediment(0, 8.8, 2.5, 11, 1.7, 0.2, 'marbleP');
    }
  });
  function zOf(T) { var z = -1e9; T.forEach(function (t) { for (var i = 1; i < t[2].length; i += 2) if (t[2][i - 1] > 770 && t[2][i - 1] < 800) z = Math.max(z, t[2][i]); }); return z; }

  // ------------------------------------------------------------------ Church of the Incarnation (1864), Union League Club (1931), 3 Park Avenue (1973)
  S('brown', { kind: 5, bay: 4.6, fh: 8, w: 1.5, h: 4.8, sill: 1.6, n: 1, dep: 0.4, px: 1, py: 4, tex: 'stone', wall: '#7c6352', mu: '#4b3f36', jw: 0.9, jh: 0.42, bl: 0, e: 1.2, lit: 2, gl: '#b9a4d0' }); S('brownP', { kind: 0, jw: 0, jh: 0 }, 'brown');
  L.add('incarnation', {
    x: 770, z: 767, near: 170, local: true, cut: [[769.9, 767.9, 3]],
    shell: function (k) {
      var P = D.incarnation[0][2], x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, i; for (i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } var zm = (z0 + z1) / 2, w = Math.min(8, (z1 - z0) / 2 - 0.4); k.prism(P, 0, 9, 'brown', { fl: 1 }); k.cap(L.wound(P), 9, 'slate'); k.at(0, zm, 0); k.gable(x0, x1, -w, w, 9, 19, 'slate', 'brownP', 0.3); k.at();
      E.front(k, 'w', x0, zm); k.face(-w, 0, w, 0, 0, [0, 0, 2 * w, 0, 2 * w, 9, w, 19.6, 0, 9], [k.arch(w, 0, 2.6, 2.6, 10), k.arch(w, 6.6, 4, 3.6, 12)], 'brownP', { off: 0.4, deep: 0.3, fill: 'stained', noFoot: true }); k.at(); var tx = x0 + 3, tz = z0 + 3; k.box(tx, tz, 6, 6, 0, 24, 'brown', { fl: 3 }); k.lathe(tx, tz, [[3.3, 24], [0.3, 49], [0.1, 51]], 8, 'brownP', { flat: true, turn: PI / 8 }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { k.lathe(tx + c[0] * 2.7, tz + c[1] * 2.7, [[0.6, 24], [0, 28]], 4, 'brownP', { flat: true, turn: PI / 4 }); });
      k.solid((x0 + x1) / 2, zm, (x1 - x0) / 2, (z1 - z0) / 2, 0, 14); k.solid(tx, tz, 3, 3, 0, 24);
    }
  });
  S('uln', { kind: 1, bay: 4.4, fh: 4.7, w: 1.5, h: 2.8, sill: 1, n: 1, dep: 0.3, px: 3, py: 4, fr: 0.05, tex: 'brickmix', wall: '#8b5244', mu: '#d8d2c4', bl: 0.2, e: 1.4 }); S('ulnA', { kind: 5, fh: 6, h: 4.3, w: 2 }, 'uln');
  L.add('unionLeague', {
    x: 817, z: 659, near: 160, local: true, cut: [[815.8, 657.4, 3]],
    shell: function (k) { var T = D.unionLeague, P = L.wound(T[0][2]); E.stack(k, T, function (a, b) { return a < 1 ? ['uln', { b: 7 }] : 'uln'; }, { par: 'limeP' }); k.prism(L.grow(P, 0.08), 0, 7, 'lime'); k.cornice(P, 6.6, [[0, 0], [0.3, 0.1], [0.4, 0.6], [0, 0.8]], 'limeP'); k.cornice(P, T[0][1] - 1.4, [[0, 0], [0.4, 0.4], [1, 0.8], [1, 1.4], [0, 1.6]], 'limeP'); E.solid(k, T); },
    detail: function (k) { var P = D.unionLeague[0][2], z1 = -1e9, x0 = 1e9, x1 = -1e9, i; for (i = 0; i < P.length; i += 2) { z1 = Math.max(z1, P[i + 1]); x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); } E.front(k, 's', (x0 + x1) / 2, z1); portal(k, 0, 2.4, 3.2, 6, 6.8, 'limeP', { arch: true, off: 0.5 }); E.canopy(k, 0, 3, 4, 3.3, 'clothR', { posts: 'brass' }); E.flag(k, 0, 8.4, 0.4, 6, 'us'); }
  });
  S('p3', { kind: 1, bay: 2.9, fh: 3.75, w: 1.5, h: 2.6, sill: 0.6, n: 1, span: 1, dep: 0.35, px: 1, py: 1, tex: 'brick', wall: '#9c6145', sp: '#5e3c2e', mu: '#3c302a', gl: '#c2a184', bl: 0.35, e: 0.9 }); S('p3P', { kind: 0 }, 'p3');
  L.add('park3', {
    x: 951, z: 922, near: 170, high: 60, cut: [[946.9, 924.5, 3]],
    shell: function (k) { var T = D.park3; E.stack(k, T, function (a, b) { return a < 1 ? ['p3', { b: 6 }] : 'p3'; }, { par: 'p3P', ph: 1.6 }); k.prism(L.grow(L.wound(T[0][2]), 0.06), 0, 6, 'shop', { fl: 1 }); [896, 946].forEach(function (z) { k.solid(942, z, 3, 2, 0, 48); }); E.solid(k, T, 160); }
  });

  // ------------------------------------------------------------------ Fred F. French Building (1927)
  S('ffr', { kind: 1, bay: 2.75, fh: 3.35, w: 1.25, h: 1.8, sill: 0.85, n: 1, dep: 0.24, px: 1, py: 2, tex: 'brick', wall: '#94705a', sp: '#7c5442', mu: '#45443f', bl: 0.45, e: 1 }); S('ffrP', { kind: 0 }, 'ffr');
  S('faiG', { kind: 0, tex: 'stucco', wall: '#3f7d5f', rough: 0.22, grit: 0.5 }); S('faiR', { wall: '#a8432f' }, 'faiG'); S('faiY', { wall: '#c08d3c' }, 'faiG'); S('brzF', { kind: 0, tex: 'stucco', wall: '#7d6035', metal: 0.5, rough: 0.4, grit: 0.5 }); S('faiB', { wall: '#26221f' }, 'faiG'); S('faiC', { wall: '#d6c8a4' }, 'faiG'); S('faiL', { wall: '#78a7b5' }, 'faiG');
  L.add('fredFrench', {
    x: 628, z: -31, near: 210, high: 50, cut: [[627.6, -28.4, 3]],
    shell: function (k) {
      var T = D.fredFrench; E.stack(k, T, function (a, b) { return a < 1 ? ['ffr', { b: 13.4 }] : a > 113 ? 'ffrP' : 'ffr'; }); var P = L.wound(T[0][2]); k.prism(L.grow(P, 0.08), 0, 12.6, 'baseL', { fl: 2 }); k.cornice(P, 12.4, [[0, 0], [0.4, 0.2], [0.4, 0.8], [0, 1]], 'faiY');
      T.forEach(function (t) { if (t[1] > 38 && t[1] < 122) { var Q = L.wound(t[2]); k.cornice(Q, t[1] - 0.9, [[0.1, 0], [0.1, 0.5]], 'faiR'); k.cornice(Q, t[1] - 0.4, [[0.1, 0], [0.1, 0.6]], 'faiY'); k.cornice(Q, t[1] + 0.2, [[0.1, 0], [0.1, 0.9], [-0.35, 0.9]], 'faiB'); } });
      // the head: glazed tiles on all four sides, a rising sun between two beasts, beehives
      k.flood = ['#ffe3ae', 0.9, 1.1, 108, 132]; var c = [626.6, -31.4]; [['n', 0, -37.5, 24.4], ['s', 0, -25.3, 24.4]].forEach(function (f) {
        E.front(k, f[0], c[0], f[2], 0); var w = f[3] / 2, z = 0.12, i; k.quad([-w, 114.4, z], [w, 114.4, z], [w, 121.6, z], [-w, 121.6, z], 'faiG'); k.quad([-w + 0.7, 115.2, z + 0.05], [w - 0.7, 115.2, z + 0.05], [w - 0.7, 120.9, z + 0.05], [-w + 0.7, 120.9, z + 0.05], 'faiC');
        for (i = -7; i <= 7; i++) { var a = i * 0.2; k.poly([[Math.sin(a) * 1.3, 115.4 + Math.cos(a) * 1.3, z + 0.12], [Math.sin(a + 0.07) * 4.6, 115.4 + Math.cos(a + 0.07) * 4.6, z + 0.12], [Math.sin(a - 0.07) * 4.6, 115.4 + Math.cos(a - 0.07) * 4.6, z + 0.12]], i & 1 ? 'faiY' : 'faiR', { n: [0, 0, 1] }); } var H = []; for (i = 0; i <= 10; i++) H.push([Math.cos(PI * i / 10) * 1.5, 115.4 + Math.sin(PI * i / 10) * 1.5, z + 0.16]); k.poly(H, 'gold', { n: [0, 0, 1] });
        [-1, 1].forEach(function (q) { k.poly([[q * 5.2, 115.4], [q * 9.8, 115.4], [q * 9.6, 117.4], [q * 8.6, 117.9], [q * 9.4, 119.9], [q * 7.4, 118.2], [q * 6.3, 118.1], [q * 5.9, 119.3], [q * 5, 118.7], [q * 5.5, 117.4]].map(function (p) { return [p[0], p[1], z + 0.12]; }), 'faiR', { n: [0, 0, 1] }); });
      }); [['w', 614.4, -31.4], ['e', 644.3, -31.4]].forEach(function (f) { E.front(k, f[0], f[1], f[2]); k.quad([-5.6, 114.4, 0.12], [5.6, 114.4, 0.12], [5.6, 121.6, 0.12], [-5.6, 121.6, 0.12], 'faiG'); for (var i = -2; i < 3; i++) k.quad([i * 2 - 0.6, 115.2, 0.2], [i * 2 + 0.6, 115.2, 0.2], [i * 2 + 0.6, 120.8, 0.2], [i * 2 - 0.6, 120.8, 0.2], i & 1 ? 'faiY' : 'faiR'); }); k.at(); k.cornice(R(614.4, -37.5, 644.3, -25.3), 121.4, [[0, 0], [0.4, 0.1], [0.4, 0.9], [-0.4, 0.9]], 'faiY'); k.cornice(R(614.4, -37.5, 638.8, -25.3), 128, [[0, 0], [0.3, 0.1], [0.3, 0.9], [-0.4, 0.9]], 'faiR'); k.flood = null; E.solid(k, T, 90);
    },
    detail: function (k) {
      E.front(k, 'w', 598.3, -27.8); portal(k, 0, 5, 7.4, 8.6, 12.4, 'brzF', { arch: true, off: 0.45, door: 'door' }); for (var i = 0; i < 7; i++) { k.box(-3.6, 0.5, 0.9, 0.2, 0.6 + i * 1.5, 1.5 + i * 1.5, i & 1 ? 'faiB' : 'faiG', { plain: true }); k.box(3.6, 0.5, 0.9, 0.2, 0.6 + i * 1.5, 1.5 + i * 1.5, i & 1 ? 'faiB' : 'faiG', { plain: true }); } shops(k, -11.4, -4.8, 6.6, 5); shops(k, 4.8, 11.4, 6.6, 5); E.front(k, 's', 629, -16.1); shops(k, -29, 28, 5.6, 5, 'clothG');
    }
  });

  // ------------------------------------------------------------------ Scribner's (1913): black iron and gold leaf
  S('scr', { kind: 1, bay: 0.98, fh: 1.18, w: 0.9, h: 1.1, sill: 0.04, n: 1, dep: 0.07, px: 1, py: 1, fr: 0.045, tex: 'stucco', wall: '#1d1c1b', mu: '#26241f', bl: 0, e: 0, lit: 10, metal: 0.3, rough: 0.4 });
  L.add('fifth597', {
    x: 611, z: -269, near: 160, local: true, cut: [[604.9, -267, 3]],
    shell: function (k) {
      var T = D.fifth597, P = L.wound(T[0][2]); k.prism(P, 9.6, 39.1, 'brL', { e: 2, t: 1 }); k.prism(P, 0, 9.6, 'limeP', { sides: null, each: function (i, x0, z0, x1, z1) { return Math.max(x0, x1) < 599 ? false : null; } }); k.cap(P, 39.1, 'gravel'); E.front(k, 'w', 597.8, -268.85); k.face(-8.25, 0, 8.25, 0, 0, [0, 0, 16.5, 0, 16.5, 9.6, 0, 9.6], [[1, 0, 15.5, 0, 15.5, 8.6, 1, 8.6]], 'limeP', { deep: 0.3, fill: 'scr', noFoot: true }); k.at();
      k.cornice(P, 9.4, [[0, 0], [0.3, 0.1], [0.4, 0.6], [0, 0.8]], 'limeP'); k.cornice(P, 35, [[0, 0], [0.3, 0.3], [0.9, 0.6], [0.9, 1.2], [0, 1.4]], 'limeP'); k.cornice(P, 38.6, [[0, 0], [0.4, 0.3], [0.4, 0.9], [-0.4, 0.9]], 'limeP'); k.lathe(600, -268.8, [[0, 0], [0, 0]], 3, 'limeP'); k.prism([599.7, -277.1, 624.7, -277.1, 624.7, -260.6, 599.7, -260.6], 39.1, 45.4, 'copper'); k.cap(R(599.7, -277.1, 624.7, -260.6), 45.4, 'gravel'); E.solid(k, T);
    },
    detail: function (k) { E.front(k, 'w', 597.8, -268.85); [-7.1, -3.4, 3.4, 7.1].forEach(function (x) { k.box(x, 0.05, 0.32, 0.4, 0, 8.6, 'blackstone', { plain: true }); k.box(x, 0.28, 0.1, 0.06, 0.6, 8.2, 'gold', { plain: true }); }); k.box(0, 0.2, 14.4, 0.7, 4.5, 5.4, 'blackstone', { plain: true, under: true }); [4.55, 5.25].forEach(function (y) { k.box(0, 0.58, 14.2, 0.06, y, y + 0.1, 'gold', { plain: true }); }); for (var i = 0; i < 15; i++) k.lathe(-6.6 + i * 0.94, 0.58, [[0, 4.78], [0.12, 4.92], [0, 5.08]], 6, 'gold'); E.doors(k, 0, 3.4, 3.2, 'door', 0.02); k.tube([[-3.4, 5.4, 0.3], [-2.4, 7.4, 0.3], [0, 8.3, 0.3], [2.4, 7.4, 0.3], [3.4, 5.4, 0.3]], 0.1, 6, 'gold'); }
  });

  // ------------------------------------------------------------------ the department store by the cathedral (1924): "Ansel & Vane"
  S('saks', { kind: 1, bay: 5.05, fh: 4.75, w: 1.75, h: 2.7, sill: 1, n: 1, dep: 0.4, px: 2, py: 3, tex: 'stone', wall: '#b3a893', mu: '#45413a', jw: 1.6, jh: 0.75, bl: 0.25, e: 2 }); S('saksB', { wall: '#a9977f', tex: 'brickbuff', jw: 0, jh: 0 }, 'saks'); S('storeW', { kind: 1, bay: 4.4, fh: 4.4, w: 4.1, h: 3.9, sill: 0.3, n: 1, dep: 0.25, px: 1, py: 1, fr: 0.07, tex: 'stucco', wall: '#6d5a38', mu: '#8a7244', metal: 0.6, bl: 0, e: 0, lit: 2.6, f0: 0.06 });
  S('signG', { kind: 4, sp: '#b9923f', wall: '#ffcf7d', tex: 'stucco', glow: 1.6, grit: 0 });
  L.add('saks', {
    x: 629, z: -364, near: 210, local: true, cut: [[634.3, -360, 3]],
    shell: function (k) {
      var T = D.saks, P = L.wound(T[0][2]); k.flood = ['#ffe4b8', 0.8, 0.35, 5, 42]; k.prism(P, 0, 12, 'saks', { fl: 2 }); k.prism(P, 12, 31.4, 'saks', { fl: 4 }); k.prism(P, 31.4, 40.5, 'saks', { fl: 2, t: 1.4 }); k.cap(P, 40.5, 'gravel'); k.cornice(P, 11.4, [[0, 0], [0.3, 0.2], [0.4, 0.8], [0, 1]], 'limeP'); k.cornice(P, 31, [[0, 0], [0.5, 0.3], [1, 0.8], [1, 1.3], [0, 1.6]], 'limeP'); k.cornice(P, 39.6, [[0, 0], [0.3, 0.3], [0.4, 0.9], [0, 1], [0, 1.9], [-0.4, 1.9]], 'limeP'); k.flood = null; E.stack(k, T.slice(1), 'saksB', { par: 'limeP' }); E.solid(k, T);
      // tall pilasters up the middle of the avenue front
      E.front(k, 'w', 598.3, -364.4); for (var i = 0; i < 10; i++) k.box(-22.7 + i * 5.05, 0.2, 1.5, 0.5, 12.4, 31, 'limeF', { plain: true }); k.at();
    },
    detail: [function (k) {
      E.front(k, 'w', 598.3, -364.4); for (var i = -5; i < 6; i++) { if (i % 3) E.display(k, i * 5.05, 4, 0.7, 4.2, i + 20, 'brzF'); } [-15.15, 0, 15.15].forEach(function (x) { E.doors(k, x, 3.9, 3.2, 'door', 0.12); E.canopy(k, x, 4.8, 2, 4.7, 'brass', { t: 0.4 }); });
      // the flags over the ground floor: every other one the country's, the others the house's blue and gold
      for (i = 0; i < 10; i++) E.flag(k, -22.7 + i * 5.05, 12.8, 0.4, 6.4, i & 1 ? ['clothB', 'clothY', 'clothB'] : 'us', { tilt: 0.85 }); k.box(0, 0.3, 17, 0.14, 9.2, 11, 'blackstone', { plain: true }); k.at(598.3, -364.4, -PI / 2, 9.55); E.text(k, 'ANSEL & VANE', 0, 0, 0.4, 1.1, 'signG', { t: 0.17 });
    }, function (k) { E.front(k, 's', 630, -333.8); for (var x = -26; x < 27; x += 5.2) E.pane(k, x - 2, x + 2, 0.4, 4.6, 0.08, 'storeW'); E.front(k, 'n', 630, -395.5); for (x = -26; x < 27; x += 5.2) E.pane(k, x - 2, x + 2, 0.4, 4.6, 0.08, 'storeW'); }]
  });

  // ------------------------------------------------------------------ Olympic Tower (1975); the jeweller's mansion (1905)
  S('oly', { kind: 1, bay: 1.45, fh: 3.5, w: 1.41, h: 3.1, sill: 0.3, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#3d3029', mu: '#352a24', gl: '#b08e6c', f0: 0.24, bl: 0.08, e: 0, metal: 0.4, rough: 0.3, grit: 0.12, lit: 0.8 });
  L.add('olympic', { x: 630, z: -515, near: 170, high: 60, cut: [[628.3, -508.7, 3]], shell: function (k) { var T = D.olympic; E.stack(k, T, function (a, b) { return a < 1 ? ['oly', { b: 6 }] : a > 180 ? 'seaP' : 'oly'; }, { par: 'seaP', ph: 0.6 }); k.prism(L.grow(L.wound(T[0][2]), 0.05), 0, 6, 'storeW', { fl: 1 }); E.solid(k, T, 170); }, detail: function (k) { E.front(k, 's', 625, -493.2); E.canopy(k, 0, 6, 2.6, 4, 'brass', { t: 0.4 }); E.doors(k, 0, 4.4, 3.2, 'glassDoor', 0.12); E.front(k, 'w', 598.3, -510); [-10, 0, 10].forEach(function (x) { E.flag(k, x, 9, 0.3, 5, ['clothK', 'clothY', 'clothK']); }); } });
  S('man', { kind: 1, bay: 3.35, fh: 5, w: 1.45, h: 3.1, sill: 0.9, n: 1, dep: 0.4, px: 2, py: 3, tex: 'stone', wall: '#c8bea9', mu: '#4b463e', bl: 0.2, e: 1.2 }); S('manR', { jh: 0.55, jw: 0 }, 'limeP');
  L.add('fifth651', {
    x: 620, z: -545, near: 170, local: true, cut: [[624.8, -540.6, 3]],
    shell: function (k) {
      var A = R(598.5, -554.2, 615.5, -538.6), B = R(615.5, -554.2, 638.5, -540.5); k.flood = ['#ffe7c4', 0.8, 0.5, 0, 24]; [A, B].forEach(function (P, i) { k.prism(P, 0, 5.4, 'manR'); k.prism(P, 5.4, 20.4, 'man', { fl: 3 }); k.prism(P, 20.4, 23, 'limeP'); k.cap(P, 23, 'gravel'); k.cornice(P, 5.2, [[0, 0], [0.3, 0.1], [0.3, 0.6], [0, 0.7]], 'limeP'); k.cornice(P, 19.4, [[0, 0], [0.3, 0.3], [0.9, 0.7], [1, 1.3], [0, 1.6]], 'limeP'); k.cornice(P, 22.6, [[0, 0], [0.2, 0.1], [0.2, 0.5], [-0.3, 0.5]], 'limeP'); });
      k.prism(R(601, -552, 636, -542), 23, 26.4, 'copper'); k.cap(R(601, -552, 636, -542), 26.4, 'gravel'); E.front(k, 'n', 610, -554.2); for (var i = -2; i < 3; i++) k.box(i * 3.4, 0.25, 0.8, 0.5, 5.8, 19.4, 'limeF', { plain: true }); k.pediment(0, 20.9, 0.7, 14.4, 2.6, 0.2, 'limeP'); k.at(); k.flood = null; E.solid(k, D.fifth651);
    },
    detail: function (k) {
      [['n', 612, -554.2, [-21, -16.8, -12.6, -8.4, 0, 4.2, 8.4, 11.6]], ['w', 598.5, -546.4, [-5.2, 0, 5.2]]].forEach(function (f, q) { E.front(k, f[0], f[1], f[2]); f[3].forEach(function (x, i) { E.pane(k, x - 1.35, x + 1.35, 0.6, 4.3, 0.08, 'storeW'); E.awning(k, x, 2.9, 3.4, 1.1, 'clothR'); }); if (!q) { E.doors(k, -4.2, 2.6, 3.4, 'door', 0.1); E.canopy(k, -4.2, 3.4, 1.6, 4.2, 'brass', { t: 0.3 }); } else k.balustrade(-7, 7, 0.3, 5.9, 0.9, 'limeP'); [-6, 6].forEach(function (x) { E.flag(k, q ? x : x + 2, 13, 0.4, 4.6, ['clothR', 'clothY', 'clothR']); }); });
      E.clockpost(k, 0, 0, 0, 'brass', 0.01);
    }
  });

  // ------------------------------------------------------------------ the Villard Houses (1884) round their court, and the hotel's dark tower (1980)
  S('vil', { kind: 1, bay: 3.9, fh: 5.6, w: 1.35, h: 3, sill: 1.2, n: 1, dep: 0.35, px: 1, py: 2, tex: 'stone', wall: '#7f6350', mu: '#3c3029', jw: 1.3, jh: 0.62, bl: 0.2, e: 1.6 }); S('vilP', { kind: 0, jw: 0, jh: 0 }, 'vil'); S('vilT', { kind: 1, bay: 1.6, fh: 3.1, w: 1.52, h: 1.85, sill: 0.9, n: 1, dep: 0.04, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#40362f', mu: '#564a40', gl: '#ab9076', f0: 0.15, bl: 0.25, e: 0.3, metal: 0.4, rough: 0.4, grit: 0.2, lit: 1.1 });
  L.add('villard', {
    x: 784, z: -444, near: 190, local: true, cut: [[791.5, -444.7, 3]],
    shell: function (k) {
      var U = [750.3, -474.5, 780.9, -474.5, 780.9, -414.1, 750.3, -414.1, 750.3, -431.9, 772.9, -431.9, 772.9, -456.3, 750.3, -456.3]; k.flood = ['#ffd9a4', 0.7, 0.3, 0, 24]; k.prism(U, 0, 21, 'vil', { fl: 4, t: 1.2 }); k.cap(L.wound(U), 21, 'slate'); k.cornice(L.wound(U), 5.6, [[0, 0], [0.25, 0.1], [0.25, 0.5], [0, 0.6]], 'vilP'); k.cornice(L.wound(U), 20, [[0, 0], [0.4, 0.3], [1.1, 0.7], [1.2, 1.3], [-0.4, 1.7]], 'vilP');
      [[-474.5, -456.3], [-431.9, -414.1]].forEach(function (z) { var m = (z[0] + z[1]) / 2; k.at(761.5, m, 0); k.gable(-11, 19, -8.8, 8.8, 21.4, 25.6, 'slate', 'vilP'); }); k.at(); k.flood = null; var B = R(780.9, -474.5, 811.5, -414.1); k.prism(B, 0, 30, 'vilT', { sides: [0, 1, 2] }); k.cap(B, 30, 'gravel'); var A = [780.9, -474.5, 801.6, -474.5, 801.6, -414.1, 780.9, -414.1]; k.prism(A, 21, 161.2, 'vilT'); k.cap(A, 161.2, 'gravel'); k.parapet(A, 161.2, 5, 'seaP'); k.box(792, -444, 14, 34, 161.2, 168, 'seaP', { plain: true }); E.solid(k, D.villard, 160);
    },
    detail: function (k) {
      E.front(k, 'w', 772.9, -444.1); k.face(-11.8, 0, 11.8, 0, 0, [0, 0, 23.6, 0, 23.6, 6.4, 0, 6.4], [2.6, 7.2, 11.8, 16.4, 21].map(function (u) { return k.arch(u, 0, 3.1, 3, 10); }), 'vilP', { off: 1.4, deep: 0, noFoot: true }); [-9.2, -4.6, 0, 4.6, 9.2].forEach(function (x) { E.pane(k, x - 1.55, x + 1.55, 0.05, 4.6, 0.09, 'lobby'); }); E.doors(k, 0, 3, 3, 'door', 0.12);
      // the court: gates, lamps on their arches, a mosaic of paving, clipped trees
      k.box(0, 12.4, 23.4, 21, 0.15, 0.2, 'pave', { plain: true }); k.lathe(0, 12, [[5, 0.21], [0, 0.22]], 20, 'brickPlz'); [-11.2, -3.6, 3.6, 11.2].forEach(function (x) { k.box(x, 22.4, 1, 1, 0, 3.6, 'vilP', { plain: true }); k.lathe(x, 22.4, [[0.2, 3.6], [0.36, 4.2], [0.26, 4.7], [0, 5]], 8, 'glow'); }); k.tube([[-3.6, 3.8, 22.4], [-2.4, 5.8, 22.4], [0, 6.6, 22.4], [2.4, 5.8, 22.4], [3.6, 3.8, 22.4]], 0.08, 5, 'darkmetal'); k.lathe(0, 22.4, [[0.1, 5.3], [0.34, 5.8], [0.24, 6.4], [0, 6.6]], 8, 'glow'); for (var i = -10.6; i <= 10.6; i += 0.42) if (Math.abs(i) > 3.8) k.box(i, 22.4, 0.05, 0.05, 0.2, 2.6, 'darkmetal', { plain: true }); [-8, 8].forEach(function (x) { [7, 16].forEach(function (z) { E.planter(k, x, z, 1.5, 1.5, 0.8, 'vilP'); k.lathe(x, z, [[0.12, 0.8], [0.1, 1.9], [0.8, 2], [0.95, 2.6], [0.6, 3.3], [0, 3.5]], 8, 'hedge'); }); });
    }
  });

  // ------------------------------------------------------------------ the Look Building (1950): white bands round the corners
  S('look', { kind: 1, bay: 1.42, fh: 3.28, w: 1.42, h: 1.55, sill: 0.95, n: 1, mw: 0.09, dep: 0.12, px: 1, py: 1, fr: 0.05, tex: 'brickbuff', wall: '#d3cfc4', mu: '#77797a', bl: 0.35, e: 0, grit: 0.5 }); S('lookP', { kind: 0 }, 'look');
  L.add('madison488', { x: 708, z: -519, near: 170, local: true, high: 40, cut: [[710.2, -519.8, 3]], shell: function (k) { var T = D.madison488.map(function (t) { return [t[0], t[1], E.round(t[2], 4, 4, function (x) { return x > 690; })]; }); E.stack(k, T, function (a, b) { return a < 1 ? ['look', { b: 6 }] : a > 74 ? 'lookP' : 'look'; }, { par: 'lookP' }); k.prism(L.grow(T[0][2], 0.05), 0, 6, 'storeW', { fl: 1, plain: false }); k.cornice(T[0][2], 5.8, [[0, 0], [0.7, 0], [0.7, 0.4], [0, 0.4]], 'bandS'); E.solid(k, D.madison488); }, detail: function (k) { E.front(k, 'e', 726.1, -523); E.doors(k, 0, 5, 3.2, 'glassDoor', 0.12); E.canopy(k, 0, 7, 2, 4.2, 'chrome', { t: 0.3 }); } });

  // ------------------------------------------------------------------ St Regis (1904)
  S('reg', { kind: 1, bay: 3.3, fh: 4.1, w: 1.35, h: 2.6, sill: 0.8, n: 1, dep: 0.32, px: 2, py: 2, tex: 'stone', wall: '#c5bba7', mu: '#4b463e', bl: 0.35, e: 1.3, jw: 0, jh: 0.68 }); S('regD', { kind: 5, bay: 3.3, fh: 5, w: 1.3, h: 2.8, sill: 0.8, n: 1, dep: 0.3, tex: 'stucco', wall: '#6b7f76', mu: '#4b463e', bl: 0.3, e: 1.2 });
  L.add('stRegis', {
    x: 638, z: -779, near: 180, local: true, cut: [[630.5, -779.6, 3]],
    shell: function (k) {
      var A = R(597.8, -792.6, 673.8, -773.5), B = R(597.8, -792.6, 624, -769.9); k.prism(A, 0, 66, 'reg', { t: 1 }); k.prism(R(631.2, -775, 643.7, -761.8), 0, 80, 'brL'); k.cap(R(631.2, -775, 643.7, -761.8), 80, 'gravel'); k.prism(R(612.8, -774, 631.2, -769.9), 0, 66, 'reg', { sides: [1, 2] }); k.prism(R(597.8, -775, 612.8, -769.9), 0, 66, 'reg', { sides: [1, 2, 3] });
      k.cornice(A, 63.6, [[0, 0], [0.5, 0.5], [1.4, 1.1], [1.5, 1.8], [0, 2.2]], 'limeP'); k.cornice(A, 15, [[0, 0], [0.4, 0.2], [0.5, 0.8], [0, 1]], 'limeP'); k.cornice(A, 50, [[0, 0], [0.5, 0.2], [0.6, 0.7], [0, 0.9]], 'limeP');
      k.loft([[66, 0], [73, -1], [79, -3], [81, -5]].map(function (c) { var g = L.grow(A, c[1]); return [0, 1, 2, 3].map(function (i) { return [g[i * 2], c[0], g[i * 2 + 1]]; }); }), 'walCu', { flat: true, close: true, flip: true }); k.cap(L.grow(A, -5), 81, 'walCu'); k.solid(637.5, -767, 6.2, 6, 0, 80); E.solid(k, [[0, 80, R(597.8, -792.6, 673.8, -769.9)]]); void B;
      [['n', -792.6, 9], ['s', -773.5, 9]].forEach(function (f) { E.front(k, f[0], 635.8, f[1]); for (var i = -4; i < 5; i++) { k.box(i * 7.8, -1.4, 2.2, 2.4, 66, 71, 'limeP', { plain: true }); k.pediment(i * 7.8, 71, -0.2, 2.4, 0.9, 0.1, 'limeP'); k.quad([i * 7.8 - 0.7, 66.8, -0.16], [i * 7.8 + 0.7, 66.8, -0.16], [i * 7.8 + 0.7, 70.2, -0.16], [i * 7.8 - 0.7, 70.2, -0.16], 'winBig'); } }); E.front(k, 'w', 597.8, -783); [-6, 0, 6].forEach(function (x) { k.box(x, -1.4, 2.2, 2.4, 66, 71, 'limeP', { plain: true }); k.pediment(x, 71, -0.2, 2.4, 0.9, 0.1, 'limeP'); });
    },
    detail: function (k) {
      E.front(k, 'n', 630, -792.6); portal(k, 0, 3.6, 4.4, 8, 7.6, 'limeP', { arch: true }); k.loft([-3, -1.5, 0, 1.5, 3].map(function (x) { var y = 4.6 + (1 - x * x / 9) * 0.8; return [[x, y + 0.5, 0.7], [x, y, 4.6]]; }), 'brass', { flat: true }); k.loft([-3, -1.5, 0, 1.5, 3].map(function (x) { var y = 4.55 + (1 - x * x / 9) * 0.8; return [[x, y + 0.5, 0.7], [x, y, 4.6]]; }), 'glow', { flat: true, flip: true }); [-2.9, 2.9].forEach(function (x) { k.tube([[x, 0.1, 4.5], [x, 4.7, 4.5]], 0.06, 6, 'brass'); }); k.box(0, 2.6, 3, 5.2, 0.15, 0.2, 'clothR', { plain: true });
      k.lathe(5.4, 3.6, [[0.65, 0.15], [0.7, 0.4], [0.62, 0.6], [0.62, 2.2], [0.9, 2.3], [0.7, 2.8], [0.2, 3.1], [0.05, 3.5], [0, 3.6]], 12, 'brass'); [-9, 9].forEach(function (x) { E.flag(k, x, 9, 0.4, 5, x < 0 ? 'us' : ['clothR', 'clothY', 'clothR']); }); shops(k, 13, 31, 4.5, 4.6, 'clothR'); shops(k, -38, -13, 5, 4.6, 'clothR'); E.front(k, 'w', 597.8, -781); shops(k, -10, 10, 5, 4.8, 'clothR');
    }
  });

  // ------------------------------------------------------------------ 550 Madison (1984): the pink cupboard with the broken pediment
  S('pink', { kind: 1, bay: 2.55, fh: 4.0, w: 1.35, h: 2.35, sill: 0.85, n: 1, dep: 0.4, px: 1, py: 1, tex: 'stone', wall: '#b89a88', mu: '#4b4642', jw: 1.27, jh: 0.8, bl: 0.35, e: 1.4, rough: 0.6 }); S('pinkT', { span: 1, w: 1.5, sp: '#7e6a60', jw: 0 }, 'pink'); S('pinkP', { kind: 0 }, 'pink'); S('pinkS', { jw: 0, jh: 0 }, 'pinkP');
  L.add('madison550', {
    x: 710, z: -842, near: 210, high: 60, cut: [[694.1, -847.2, 3]],
    shell: function (k) {
      var x0 = 695.8, x1 = 726.5, z0 = -872.2, z1 = -811, zm = -841.6, H = 181, i, q; k.prism(R(x0, z0, x1, z1), 31, H, 'pinkT', { t: 3, sides: [1, 3] }); k.wall(x0, z0, x1, z0, 31, H, 'pink', { t: 3 }); k.wall(x1, z1, x0, z1, 31, H, 'pink', { t: 3 }); k.cornice(R(x0, z0, x1, z1), H - 1.6, [[0, 0], [0.4, 0.2], [0.8, 0.9], [0.9, 1.6], [0, 1.8]], 'pinkS');
      // the pediment: two slopes, and the round bite out of the middle that goes right through
      var w = 30.6, h = 16, r = 5.2, O = [0, 0, 2 * w, 0]; O.push(w + r * 0.98, h * (1 - r / w)); for (i = 1; i < 12; i++) { var a = PI * i / 12; O.push(w + Math.cos(a) * r, h * (1 - r / w) + 0.6 - Math.sin(a) * r); } O.push(w - r * 0.98, h * (1 - r / w)); E.front(k, 'e', x1, zm); k.face(-w, 0, w, 0, H, O, [], 'pinkP', { off: 0.1, deep: 0 }); E.front(k, 'w', x0, zm); k.face(-w, 0, w, 0, H, O, [], 'pinkP', { off: 0.1, deep: 0 }); k.at();
      [-1, 1].forEach(function (s) { var a = [zm + s * w, H], b = [zm + s * r, H + h * (1 - r / w)], P = [[x0 - 0.5, a[1], a[0]], [x1 + 0.5, a[1], a[0]], [x1 + 0.5, b[1] + 0.3, b[0]], [x0 - 0.5, b[1] + 0.3, b[0]]]; k.poly(s > 0 ? P : P.slice().reverse(), 'pinkS'); [x0, x1].forEach(function (x) { k.tube([[x, a[1] + 0.3, a[0]], [x, b[1] + 0.5, b[0]]], 0.75, 4, 'pinkS', { turn: PI / 4 }); }); });
      for (i = 0; i < 12; i++) { var a0 = PI * i / 12, a1 = PI * (i + 1) / 12, y = H + h * (1 - r / w) + 0.6; k.quad([x1, y - Math.sin(a0) * r, zm - Math.cos(a0) * r], [x0, y - Math.sin(a0) * r, zm - Math.cos(a0) * r], [x0, y - Math.sin(a1) * r, zm - Math.cos(a1) * r], [x1, y - Math.sin(a1) * r, zm - Math.cos(a1) * r], 'pinkS', { n: [0, Math.sin((a0 + a1) / 2), Math.cos((a0 + a1) / 2)] }); }
      // the foot: an arch 30 m high, tall openings left and right of it
      E.front(k, 'e', x1, zm); var A = [k.arch(30.6, 0, 8.4, 19.6, 16)]; [4.6, 11, 17.4, 43.8, 50.2, 56.6].forEach(function (u) { A.push([u - 2, 0, u + 2, 0, u + 2, 18, u - 2, 18]); }); k.face(-30.6, 0, 30.6, 0, 0, [0, 0, 61.2, 0, 61.2, 31, 0, 31], A, 'pinkP', { deep: 2, fill: 'lobby', noFoot: true }); k.lathe(0, 0, [[0, 0], [0, 0]], 3, 'pinkS'); [-20.5, 20.5].forEach(function (x) { [-7, 0, 7].forEach(function (d) { E.disc(k, x + d, 24.6, 0.05, 1.5, 'blackstone'); }); }); k.at();
      [[0, 2.6], [6.6, 9], [13, 15.4], [19.4, 22.2]].forEach(function (p) { [-1, 1].forEach(function (s) { k.solid(x1 - 1, zm + s * (30.6 - (p[0] + p[1]) / 2), 1, (p[1] - p[0]) / 2, 0, 31); }); });
      k.wall(x0, z0, x1, z0, 0, 31, 'pink', { b: 8 }); k.wall(x1, z1, x0, z1, 0, 31, 'pink', { b: 8 }); k.wall(x0, z1, x0, z0, 0, 31, 'pink', { b: 8 });
      // the garden behind it under its glass roof
      k.at(682, zm, 0); for (i = -3; i < 4; i++) k.tube([[-13, 13, i * 9], [-6, 19.5, i * 9], [6, 19.5, i * 9], [13, 13, i * 9]], 0.25, 5, 'chrome'); [-13, 13].forEach(function (x) { for (i = -3; i < 4; i++) k.tube([[x, 0, i * 9], [x, 13, i * 9]], 0.25, 6, 'chrome'); }); [[13, 13], [6, 19.5], [-6, 19.5], [-13, 13]].forEach(function (p) { k.tube([[p[0], p[1], -27], [p[0], p[1], 27]], 0.16, 5, 'chrome'); }); k.at(); k.box(682, zm, 22, 52, 0.1, 0.17, 'pave', { plain: true });
      k.solid((x0 + x1) / 2, zm, (x1 - x0) / 2 - 1, 30.6, 0, H + 8);
    },
    detail: function (k) { var M = RP.M.rng(9), i; for (i = 0; i < 12; i++) { var x = 673.5 + (i % 3) * 8, z = -864 + Math.floor(i / 3) * 15, h = 5 + M() * 5; E.planter(k, x, z, 3.4, 5, 0.6, 'pinkS'); k.tube([[x, 0.6, z], [x + 0.2, h, z]], [0.14, 0.05], 5, 'soil'); [[0, 1, 1.9], [0.9, 0.8, 1.4], [-0.8, 0.86, 1.3]].forEach(function (c) { k.lathe(x + c[0], z + c[0] * 0.4, [[0, h * c[1] - c[2]], [c[2], h * c[1] - c[2] * 0.2], [c[2] * 0.7, h * c[1] + c[2] * 0.6], [0, h * c[1] + c[2]]], 7, 'hedge'); }); } E.front(k, 'e', 726.5, -841.6); E.doors(k, 0, 7, 3.6, 'glassDoor', -1.9); k.box(0, -1.7, 8.4, 0.5, 3.8, 4.4, 'brass', { plain: true, under: true }); }
  });

  // ------------------------------------------------------------------ 590 Madison (1983): a wedge of dark green stone and glass hanging over its corner
  S('ibm', { kind: 1, bay: 1.5, fh: 3.95, w: 1.5, h: 1.95, sill: 1, n: 1, mw: 0.04, dep: 0.04, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#46514b', mu: '#2c3330', gl: '#a9c2b6', f0: 0.16, bl: 0.2, e: 0, rough: 0.25, grit: 0.4, lit: 0.9 }); S('ibmP', { kind: 0, jw: 1.5, jh: 0.98 }, 'ibm'); S('atri', { kind: 1, bay: 1.5, fh: 1.5, w: 1.44, h: 1.44, sill: 0.03, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#cfd5d3', mu: '#d6dbd9', gl: '#cfe6da', bl: 0, e: 0, f0: 0.1, lit: 6, grit: 0.1 });
  L.add('madison590', {
    x: 696, z: -922, near: 190, high: 60, cut: [[700.1, -924.2, 3]],
    shell: function (k) {
      var P = [675.2, -951.7, 724.1, -951.7, 724.1, -901.9, 710.3, -901.9, 675.2, -938.7], i; k.prism(P, 13, 178.7, 'ibm', { t: 3 }); k.cap(P, 178.7, 'gravel'); k.parapet(P, 178.7, 2, 'ibmP'); k.box(704, -932, 20, 20, 178.7, 184.8, 'ibmP', { plain: true }); k.cap(P, 13, 'ibmP', { down: true }); k.prism([681, -940, 706, -940, 712, -934, 712, -908, 707, -905, 681, -934], 0, 13, 'lobby', { fl: 2 }); k.box(700, -922, 12, 12, 0, 13, 'ibmP', { plain: true });
      [[677, -950], [692, -950], [722.6, -920], [722.6, -904]].forEach(function (p) { k.box(p[0], p[1], 2, 2, 0, 13, 'ibmP', { plain: true }); k.solid(p[0], p[1], 1, 1, 0, 13); });
      // the bamboo garden under its saw-toothed glass
      var A = [667, -944.3, 675.2, -944.3, 675.2, -938.7, 710.3, -901.9, 710.3, -890.6, 674.1, -890.6, 674.1, -901.9, 667, -901.9]; for (i = 0; i < 7; i++) { var z = -938 + i * 6.7, x1 = Math.min(710, 676 + (z + 938) * 0.95 + 4); k.poly([[668, 15, z + 6.7], [x1, 15, z + 6.7], [x1, 20.5, z], [668, 20.5, z]], 'atri', { win: true }); k.poly([[x1, 15, z], [668, 15, z], [668, 20.5, z], [x1, 20.5, z]], 'atri', { win: true }); } k.wall(674.1, -890.6, 710.3, -890.6, 0, 0.1, 'ibmP'); k.wall(710.3, -890.6, 674.1, -890.6, 4, 15, 'atri'); k.wall(667, -901.9, 667, -944.3, 4, 15, 'atri'); k.wall(674.1, -901.9, 667, -901.9, 0, 15, 'atri'); void A;
      k.solid(694, -924, 18, 16, 0, 13); k.solid(700, -928, 24, 22, 13, 178.7);
    },
    detail: function (k) { var M = RP.M.rng(5), i, j; for (i = 0; i < 9; i++) { var x = 671 + (i % 3) * 9, z = -930 + Math.floor(i / 3) * 14; if (x > 678 + (z + 938)) continue; E.planter(k, x, z, 2.4, 2.4, 0.6, 'ibmP'); for (j = 0; j < 7; j++) { var a = x + (M() - 0.5) * 1.8, b = z + (M() - 0.5) * 1.8, h = 8 + M() * 5; k.tube([[a, 0.6, b], [a + (M() - 0.5), h, b + (M() - 0.5)]], [0.05, 0.03], 4, 'hedge'); k.lathe(a, b, [[0, h * 0.5], [0.55, h * 0.7], [0, h]], 5, 'hedge'); } } }
  });

  // ------------------------------------------------------------------ the saw-toothed tower (1983), no name on it
  S('saw', { kind: 1, bay: 1.45, fh: 3.45, w: 1.41, h: 3.3, sill: 0.08, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.035, tex: 'stucco', wall: '#57442f', mu: '#5d4931', gl: '#c8a272', f0: 0.3, bl: 0.04, e: 0, metal: 0.6, rough: 0.28, grit: 0.12, lit: 0.8 }); S('sawP', { kind: 0, wall: '#6b5237' }, 'saw');
  L.add('fifth725', {
    x: 624, z: -907, near: 210, high: 60, cut: [[618.5, -903.1, 3]],
    shell: function (k) { var T = D.fifth725; E.stack(k, T, function (a, b) { return a > 200 ? 'sawP' : a < 1 ? ['saw', { b: 9 }] : 'saw'; }, { par: 'sawP', ph: 0.7 }); k.prism(L.grow(L.wound(T[0][2]), 0.04), 0, 9, 'storeW', { fl: 2 }); k.cornice(L.wound(T[0][2]), 8.8, [[0, 0], [0.2, 0], [0.2, 0.9], [0, 0.9]], 'brass'); E.solid(k, T, 190); },
    detail: function (k) {
      // trees on the steps of the south-west corner
      var M = RP.M.rng(3); [[15.9, [[600.5, -892.4], [599.6, -897.8], [605, -892.4], [642, -893.6], [646, -895]]], [25.8, [[602.8, -897], [606.4, -892.4], [600, -901.6]]], [37.5, [[600, -909], [603.4, -905.6], [607.4, -902], [611, -897.4], [615, -893], [599.8, -913.4], [605, -901.5]]]].forEach(function (g) { g[1].forEach(function (p) { var h = 2.6 + M() * 1.6; k.tube([[p[0], g[0], p[1]], [p[0], g[0] + h * 0.5, p[1]]], 0.07, 5, 'soil'); [[0, 0.75, 1.15], [0.6, 0.55, 0.85], [-0.5, 0.6, 0.9]].forEach(function (c) { var y = g[0] + h * c[1], r = c[2]; k.lathe(p[0] + c[0], p[1] + c[0] * 0.5, [[0, y - r * 0.6], [r, y], [r * 0.7, y + r * 0.6], [0, y + r]], 6, 'hedge'); }); }); });
      E.front(k, 'w', 598.35, -908); k.box(0, 0.25, 9, 0.7, 0, 13, 'brass', { plain: true }); E.pane(k, -3.6, 3.6, 0.1, 11.6, 0.65, 'lobbyBz'); E.doors(k, 0, 5.4, 3.2, 'door', 0.7); E.canopy(k, 0, 8, 2.6, 4.2, 'brass', { t: 0.5 });
    }
  });

  // ------------------------------------------------------------------ the jeweller at 57th Street (1940; the glass floors 2023): "Halloway"
  S('jew', { kind: 0, tex: 'stone', wall: '#b8b0a2', jw: 1.8, jh: 0.9, rough: 0.6 }); S('jewP', { jw: 0, jh: 0 }, 'jew'); S('jewG', { kind: 0, tex: 'stucco', wall: '#6d625a', rough: 0.3, grit: 0.6 });
  L.add('fifth727', {
    x: 616, z: -939, near: 180, local: true, cut: [[625.6, -937.1, 3]],
    shell: function (k) {
      var P = L.wound(D.fifth727[0][2]), i; k.flood = ['#fff0d8', 0.8, 0.35, 0, 40]; k.prism(P, 0, 33, 'jew'); k.prism(P, 33, 39.5, 'jewP'); k.cap(P, 39.5, 'gravel'); k.cornice(P, 32.4, [[0, 0], [0.3, 0.2], [0.3, 0.9], [0, 1.1]], 'jewP'); k.cornice(P, 39, [[0, 0], [0.25, 0], [0.25, 0.8], [-0.4, 0.8]], 'jewP'); k.flood = null; var G = R(600.5, -949.2, 635.7, -927); k.prism(G, 39.5, 50.9, 'curt'); k.cap(G, 50.9, 'gravel'); k.cornice(G, 50.6, [[0, 0], [0.5, 0], [0.5, 0.5], [-0.3, 0.5]], 'chrome');
      [['w', 598.3, -938.5, 13], ['n', 617, -951.5, 18.7]].forEach(function (f, q) { E.front(k, f[0], f[1], f[2]); for (var x = -f[3] + 3.4; x < f[3] - 2; x += q ? 5.3 : 6.4) for (i = 0; i < 4; i++) k.quad([x - 0.9, 12.6 + i * 5, 0.06], [x + 0.9, 12.6 + i * 5, 0.06], [x + 0.9, 15.6 + i * 5, 0.06], [x - 0.9, 15.6 + i * 5, 0.06], 'winBig'); }); k.at(); E.solid(k, D.fifth727);
    },
    detail: function (k) {
      E.front(k, 'w', 598.3, -938.5); k.flood = ['#fff0d8', 0.9, 0.5, 0, 14]; k.box(0, 0.25, 8.6, 0.6, 0, 11, 'jewG', { plain: true }); E.pane(k, -2.6, 2.6, 0.1, 7.6, 0.6, 'walGr'); E.doors(k, 0, 5, 3.4, 'chrome', 0.62); E.doors(k, 0, 4.4, 3.2, 'glassDoor', 0.65);
      // the man with the clock on his shoulders (carved in wood in 1853)
      k.box(0, 0.7, 3, 1.4, 7.7, 8.4, 'jewG', { plain: true, under: true }); k.tube([[-0.35, 8.4, 1], [-0.36, 9.1, 1], [-0.22, 9.8, 0.98]], [0.16, 0.2, 0.26], 7, 'bronze'); k.tube([[0.4, 8.4, 1.1], [0.38, 9.1, 1.05], [0.2, 9.8, 0.98]], [0.16, 0.2, 0.26], 7, 'bronze'); k.tube([[0, 9.7, 0.98], [0, 10.4, 0.98], [0, 10.95, 1]], [0.34, 0.4, 0.42], 9, 'bronze'); k.lathe(0, 1.05, [[0, 11.05], [0.22, 11.2], [0.26, 11.45], [0, 11.7]], 8, 'bronze'); [-1, 1].forEach(function (q) { k.tube([[q * 0.4, 10.9, 1], [q * 0.85, 11.2, 1], [q * 0.9, 11.85, 1]], [0.14, 0.13, 0.1], 6, 'bronze'); }); k.lathe(0, 0.95, [[0, 0], [0, 0]], 3, 'bronze'); E.disc(k, 0, 12.75, 1.22, 1.08, 'bronze'); E.disc(k, 0, 12.75, 1.26, 0.9, 'clockface'); E.hands(k, 0, 12.75, 1.29, 0.9); k.flood = null;
      [-9.6, -6.6, 6.6, 9.6].forEach(function (x) { k.box(x, 0.18, 2.1, 0.4, 0.9, 4, 'jewG', { plain: true }); E.pane(k, x - 0.7, x + 0.7, 1.4, 3.4, 0.4, 'storeW'); }); [-9, 9].forEach(function (x) { E.flag(k, x, 9.6, 0.4, 5.4, x < 0 ? 'us' : ['clothW', 'clothG', 'clothW']); }); E.front(k, 'n', 617, -951.5); for (var x = -15; x <= 15; x += 5) { k.box(x, 0.18, 2.1, 0.4, 0.9, 4, 'jewG', { plain: true }); E.pane(k, x - 0.7, x + 0.7, 1.4, 3.4, 0.4, 'storeW'); }
    }
  });
  S('curt', { kind: 1, bay: 2.2, fh: 11.4, w: 2.16, h: 11.3, sill: 0.05, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#c9d2d5', mu: '#cdd6d9', gl: '#e2eff4', f0: 0.3, bl: 0, e: 0, lit: 7, grit: 0.08 });

  // ------------------------------------------------------------------ Fuller Building (1929), the hotel of pale stone on 57th Street (1993)
  S('ful', { kind: 1, bay: 2.5, fh: 3.7, w: 1.35, h: 2, sill: 0.9, n: 1, dep: 0.25, px: 1, py: 2, tex: 'stucco', wall: '#cfcbc0', mu: '#3a3a39', bl: 0.4, e: 0.9, rough: 0.6, grit: 0.7 }); S('fulB', { kind: 1, bay: 5, fh: 5.4, w: 4, h: 4.2, sill: 0.5, n: 2, wall: '#1f1e1e', mu: '#8a7a55', rough: 0.25, bl: 0, lit: 5 }, 'ful');
  L.add('fuller', {
    x: 774, z: -994, near: 180, local: true, cut: [[769, -992.7, 3]],
    shell: function (k) {
      var T = D.fuller; E.stack(k, T, function (a, b) { return a < 1 ? ['ful', { b: 22 }] : a > 134 ? null : 'ful'; }, { par: 'faiB' }); k.prism(L.grow(L.wound(T[0][2]), 0.06), 0, 21.6, 'fulB', { fl: 4 }); k.cornice(L.wound(T[0][2]), 21.4, [[0, 0], [0.25, 0.1], [0.25, 0.7], [0, 0.8]], 'faiC');
      k.flood = ['#fff0d0', 1, 0.8, 130, 152]; var P = R(761.2, -1004.8, 777.7, -988.6); k.prism(P, 134.6, 141, 'faiB'); k.cap(P, 141, 'gravel'); [['n', 769.4, -1004.8], ['s', 769.4, -988.6], ['w', 761.2, -996.7], ['e', 777.7, -996.7]].forEach(function (f) { E.front(k, f[0], f[1], f[2]); for (var i = -3; i < 4; i++) k.poly([[i * 2.2 - 1.1, 135.2, 0.1], [i * 2.2 + 1.1, 135.2, 0.1], [i * 2.2, 140.2, 0.1]], 'faiC', { n: [0, 0, 1] }); }); k.at(); k.prism(R(763.6, -1002.5, 776.3, -990.8), 141, 148, 'ful'); k.cap(R(763.6, -1002.5, 776.3, -990.8), 148, 'gravel'); k.parapet(R(763.6, -1002.5, 776.3, -990.8), 148, 1, 'faiB'); k.box(769.9, -997, 6.4, 6.4, 148, 151, 'faiB'); k.flood = null; E.solid(k, T, 130);
    },
    detail: function (k) { E.front(k, 's', 773.6, -982.6); k.box(0, 0.3, 8, 0.7, 0, 13, 'blackstone', { plain: true }); E.pane(k, -2.6, 2.6, 0.1, 8, 0.72, 'walGr'); E.doors(k, 0, 5, 3.4, 'door', 0.76); E.disc(k, 0, 10.4, 0.72, 1.3, 'brass'); E.disc(k, 0, 10.4, 0.76, 1.05, 'clockface'); E.hands(k, 0, 10.4, 0.79, 1.05); [-1, 1].forEach(function (q) { k.figure(q * 2.1, 9, 0.8, 3, 'limeP', { arm: [0.4, 0.5] }); }); }
  });
  S('fsn', { kind: 1, bay: 3.05, fh: 3.5, w: 1.45, h: 2.1, sill: 0.8, n: 1, dep: 0.4, px: 1, py: 1, tex: 'stone', wall: '#cbbfa6', mu: '#4b463e', bl: 0.4, e: 1.6, jw: 1.5, jh: 0.87 }); S('fsnP', { kind: 0 }, 'fsn');
  L.add('east57_57', {
    x: 817, z: -1013, near: 170, high: 60, cut: [[815.6, -1008.9, 3]],
    shell: function (k) { var T = D.east57_57; E.stack(k, T, function (a, b) { return a < 1 ? ['fsn', { b: 14 }] : 'fsn'; }, { par: 'limeP', ph: 1.4, thin: 1 }); k.flood = ['#ffe9c4', 1.1, 0.9, 150, 214]; T.forEach(function (t) { if (t[0] < 100) return; var P = L.wound(t[2]), i; for (i = 0; i < P.length; i += 2) if (i % 6 === 0) k.lathe(P[i], P[i + 1], [[0.9, t[1] - 1], [0.9, t[1] + 2.6], [0, t[1] + 4]], 4, 'limeP', { flat: true, turn: PI / 4 }); }); k.flood = null; E.solid(k, T, 190); },
    detail: function (k) { E.front(k, 's', 817, -982.6); k.at(817, zMax(D.east57_57[0][2]), 0); portal(k, 0, 7, 8.4, 16, 13.4, 'fsnP', { off: 1.2, glass: 'walGr' }); E.canopy(k, 0, 9, 4, 4.6, 'brass', { t: 0.6 }); E.disc(k, 0, 11, 1.3, 1.1, 'blackstone'); [-6, 6].forEach(function (x) { k.box(x, 2, 0.9, 0.9, 2.2, 4.4, 'glow', { plain: true }); }); }
  });
  function zMax(P) { var z = -1e9; for (var i = 1; i < P.length; i += 2) z = Math.max(z, P[i]); return z; }

  // ------------------------------------------------------------------ the GM Building (1968) and the glass cube on its plaza
  S('gm', { kind: 1, bay: 3.35, fh: 4.05, w: 1.85, h: 3.4, sill: 0.4, n: 1, span: 1, dep: 0.7, px: 1, py: 1, tex: 'stucco', wall: '#d5d1c7', sp: '#22211f', mu: '#2b2a28', gl: '#a9a59b', bl: 0.25, e: 0.7, rough: 0.55, grit: 0.4 }); S('gmP', { kind: 0 }, 'gm'); S('cubeG', { kind: 0, tex: 'stucco', wall: '#9fbac6', rough: 0.12, metal: 0.35, grit: 0 }); S('cubeE', { kind: 4, sp: '#e4eef1', wall: '#eaf6ff', tex: 'stucco', glow: 1.2, grit: 0 }); S('cubeS', { kind: 4, sp: '#f2f4f5', wall: '#ffffff', tex: 'stucco', glow: 2.6, grit: 0 });
  L.add('gm', {
    x: 677, z: -1093, near: 210, high: 60, cut: [[670.9, -1091, 3]],
    shell: function (k) {
      var T = D.gm, P = L.wound(T[1][2]); k.prism(P, 11, 213.6, 'gm', { t: 8 }); k.cap(P, 213.6, 'gravel'); k.parapet(P, 213.6, 2, 'gmP'); k.cap(P, 11, 'gmP', { down: true }); k.prism(L.grow(P, -4), 0, 11, 'lobby', { fl: 1 }); [[633.2, -1122.8, 725.9, -1112], [633.2, -1072, 725.9, -1062]].forEach(function (b) { var B = R(b[0], b[1], b[2], b[3]); k.prism(B, 0, 7, 'storeW', { fl: 1 }); k.cap(B, 7, 'pave'); k.cornice(B, 6.4, [[0, 0], [0.3, 0], [0.3, 0.8], [-0.3, 0.8]], 'gmP'); k.solid((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2, (b[3] - b[1]) / 2, 0, 7); });
      for (var i = 0; i < 5; i++) { k.box(626.6, -1106 + i * 7, 1.5, 1.9, 0, 11, 'gmP', { plain: true }); k.solid(626.6, -1106 + i * 7, 0.8, 1, 0, 11); } k.solid(671, -1092.2, 41, 11, 0, 11); k.solid(685.5, -1093.8, 26.5, 14.3, 0, 11); k.solid(671, -1092.2, 45, 15, 11, 213.6);
      // the cube: panes held by glass fins; only the seams can be seen, and the round stair going down
      var X = 611, Z = -1092.2, a = 4.95, H = 9.9, y0 = 0.35, j; k.box(X, Z, 12.4, 12.4, 0.1, y0, 'pave', { plain: true }); for (i = 0; i <= 3; i++) { var d = -a + i * a * 2 / 3, t = i % 3 ? 0.09 : 0.17; [[d, -a], [d, a], [-a, d], [a, d]].forEach(function (p) { k.box(X + p[0], Z + p[1], t, t, y0, y0 + H, 'cubeE', { plain: true }); }); k.box(X + d, Z, t, a * 2, y0 + H - 0.08, y0 + H, 'cubeE', { plain: true, under: true }); k.box(X, Z + d, a * 2, t, y0 + H - 0.08, y0 + H, 'cubeE', { plain: true, under: true }); }
      for (j = 1; j < 3; j++) { var y = y0 + H * j / 3; [-a, a].forEach(function (s) { k.box(X + s, Z, 0.06, a * 2, y - 0.03, y + 0.03, 'cubeE', { plain: true }); k.box(X, Z + s, a * 2, 0.06, y - 0.03, y + 0.03, 'cubeE', { plain: true }); }); } k.solid(X, Z, a, a, 0, y0 + H);
      // glass you look through, without see-through surfaces: only the inner sides are drawn, so the near panes vanish and the far ones show as pale glass
      [[-a, -a, a, -a], [a, -a, a, a], [a, a, -a, a], [-a, a, -a, -a]].forEach(function (c) { k.quad([X + c[0], y0, Z + c[1]], [X + c[2], y0, Z + c[3]], [X + c[2], y0 + H, Z + c[3]], [X + c[0], y0 + H, Z + c[1]], 'cubeG'); });
      // our own sign hanging in it: a pear with its leaf, on both faces
      [-1, 1].forEach(function (s) { k.at(X, Z, s * PI / 2, 0); var Q = [[0, 4.2], [0.75, 4.3], [1.25, 4.85], [1.2, 5.55], [0.75, 6.15], [0.52, 6.9], [0.3, 7.35], [0, 7.45]], P = Q.concat(Q.slice(1, 7).reverse().map(function (p) { return [-p[0], p[1]]; })); k.poly(P.map(function (p) { return [p[0], p[1], 0.06]; }), 'cubeS', { n: [0, 0, 1] }); k.poly([[0.05, 7.6, 0.06], [0.5, 7.75, 0.06], [0.95, 8.3, 0.06], [0.4, 8.2, 0.06]], 'cubeS', { n: [0, 0, 1] }); }); k.at();
      k.lathe(X, Z, [[3.4, 0.37], [0.2, 0.36]], 20, 'glowwhite');
    },
    detail: function (k) { [[-1112, 1], [-1072, 1]].forEach(function (z) { for (var i = 0; i < 3; i++) E.planter(k, 604 + i * 8, z[0], 5, 2.4, 0.7, 'gmP', i & 1 ? 'blooms' : 'hedge'); }); for (var i = 0; i < 14; i++) { var x = 603 + (i % 7) * 3.4, z = i < 7 ? -1105.5 : -1079; k.lathe(x, z, [[0.35, 0.88], [0.35, 0.92], [0, 0.93]], 8, 'chrome'); k.tube([[x, 0.12, z], [x, 0.9, z]], 0.03, 4, 'chrome'); } E.front(k, 'w', 606, -1092.2); E.doors(k, 0, 1.8, 2.5, 'chrome', 0.1); }
  });

  // ------------------------------------------------------------------ Sherry-Netherland (1927) and its clock
  S('she', { kind: 1, bay: 2.95, fh: 3.4, w: 1.2, h: 1.9, sill: 0.8, n: 1, dep: 0.25, px: 1, py: 2, tex: 'brickbuff', wall: '#a78c72', sp: '#89715c', mu: '#45403a', bl: 0.45, e: 1 }); S('sheP', { kind: 0, tex: 'stone', wall: '#b9ab96' }, 'she');
  L.add('sherry', {
    x: 616, z: -1156, near: 190, high: 60, cut: [[613.6, -1156.7, 3]],
    shell: function (k) {
      var T = D.sherry, i; E.stack(k, T.slice(0, 3), function (a, b) { return a < 1 ? ['she', { b: 16 }] : 'she'; }, { par: 'sheP' }); k.prism(L.grow(L.wound(T[0][2]), 0.05), 0, 15.6, 'baseL', { fl: 3 }); k.cornice(L.wound(T[0][2]), 15.4, [[0, 0], [0.4, 0.2], [0.4, 0.8], [0, 1]], 'sheP'); var A = R(602, -1165, 620, -1148); k.prism(A, 83.8, 128, 'she'); k.prism(R(620, -1161, 635.3, -1150), 83.8, 118, 'she', { sides: [0, 1, 2] }); k.cap(R(620, -1161, 635.3, -1150), 118, 'gravel');
      // the gothic head: gargoyles, a steep green-grey roof, a lantern and its needle
      k.flood = ['#ffe6bc', 1.1, 1, 118, 171]; k.cornice(A, 127, [[0, 0], [0.8, 0.6], [1, 1.4], [0, 1.8]], 'sheP'); var c = [611, -1156.5]; k.prism(R(603.4, -1163.6, 618.6, -1149.4), 128, 137, 'goth', { fl: 1 }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { k.box(c[0] + q[0] * 8, c[1] + q[1] * 7.4, 1.5, 1.5, 124, 139, 'sheP', { plain: true }); k.lathe(c[0] + q[0] * 8, c[1] + q[1] * 7.4, [[1, 139], [0, 144]], 4, 'sheP', { flat: true, turn: PI / 4 }); k.tube([[c[0] + q[0] * 8.6, 126.6, c[1] + q[1] * 8], [c[0] + q[0] * 10.4, 127.4, c[1] + q[1] * 9.8]], [0.4, 0.14], 5, 'sheP'); });
      k.lathe(c[0], c[1], [[10.4, 137], [6.6, 149], [3.4, 156]], 4, 'walCu', { flat: true, turn: PI / 4, sq: 0.94 }); for (i = 0; i < 4; i++) { k.at(c[0], c[1], i * PI / 2); k.box(0, 6.2, 2.4, 2, 137, 142, 'sheP', { plain: true }); k.pediment(0, 142, 7.2, 2.6, 2.4, 0.1, 'sheP'); k.quad([-0.7, 137.6, 7.24], [0.7, 137.6, 7.24], [0.7, 141.4, 7.24], [-0.7, 141.4, 7.24], 'winBig'); } k.at(); k.lathe(c[0], c[1], [[2.5, 155.6], [2.5, 156.2], [1.7, 156.4], [1.7, 160.6], [2.1, 161], [0.9, 164], [0.25, 170], [0, 173]], 8, 'walCu', { flat: true }); k.flood = null; E.solid(k, T, 80);
    },
    detail: function (k) { E.front(k, 'w', 598.2, -1156.4); portal(k, -4, 3.4, 5, 7.4, 10, 'sheP', { arch: true }); E.canopy(k, -4, 4, 5.4, 3.5, 'clothK', { posts: 'brass', t: 0.7 }); shops(k, 1.5, 14, 6, 5, 'clothG'); E.clockpost(k, 5.6, 6.1, 4.7, 'gold', 0.62); k.solid(592.1, -1150.8, 0.3, 0.3, 0, 5); [-9, 9].forEach(function (x) { E.flag(k, x, 12, 0.4, 5.4, x < 0 ? 'us' : ['clothB', 'clothW', 'clothB']); }); E.front(k, 's', 617, -1141.7); shops(k, -17, 17, 5.6, 5, 'clothG'); }
  });

  // ------------------------------------------------------------------ Metropolitan Club (1894), the Pierre (1930)
  S('mclub', { kind: 1, bay: 4.9, fh: 6.2, w: 1.6, h: 3.6, sill: 1.4, n: 1, dep: 0.4, px: 2, py: 2, tex: 'stucco', wall: '#cbc6b9', mu: '#4a463d', jw: 1.6, jh: 0.75, bl: 0.2, e: 1.7, rough: 0.6, grit: 0.7 });
  L.add('metClub', {
    x: 629, z: -1236, near: 170, local: true, cut: [[640.6, -1237.6, 3]],
    shell: function (k) { var A = R(598.1, -1249.8, 642.8, -1221), B = R(657.6, -1248.1, 666.6, -1221), C = R(642.8, -1249, 657.6, -1240); k.prism(A, 0, 31, 'mclub', { fl: 5, t: 2 }); k.cap(A, 31, 'gravel'); k.cornice(A, 28.6, [[0, 0], [0.5, 0.4], [0.7, 1], [1.9, 1.4], [2, 2.1], [0, 2.5], [-0.4, 2.6]], 'marbleP'); [6.2, 18.6].forEach(function (y) { k.cornice(A, y, [[0, 0], [0.3, 0.1], [0.3, 0.6], [0, 0.7]], 'marbleP'); }); k.prism(B, 0, 22, 'mclub', { fl: 4 }); k.cap(B, 22, 'gravel'); k.prism(C, 0, 14, 'mclub'); k.cap(C, 14, 'gravel'); E.solid(k, [[0, 31, A], [0, 22, B], [0, 14, C]]); [643.8, 646.4, 653.4, 656].forEach(function (x) { k.solid(x, -1221.8, 0.4, 0.4, 0, 6); }); },
    detail: function (k) { k.at(650.2, -1221.4, 0); k.row([-6.4, -5.2, -3.4, 3.4, 5.2, 6.4], 0, 0.36, 0.1, 5.6, 'marbleP', { order: 2, n: 10 }); k.beam(-7.4, 7.4, 0.6, 1.2, 5.6, 1.6, 'marbleP'); for (var i = -12; i <= 12; i++) k.box(i * 0.25, 0, 0.04, 0.04, 0.15, 3.2, 'darkmetal', { plain: true }); }
  });
  S('pie', { wall: '#c4b9a4', bay: 2.8 }, 'brB');
  L.add('pierre', {
    x: 639, z: -1267, near: 180, high: 60, cut: [[637.6, -1265.8, 3]],
    shell: function (k) {
      var T = D.pierre; E.stack(k, T, function (a, b) { return a < 1 ? 'baseL' : a > 140 ? null : 'pie'; }, { par: 'brLP', ph: 1.2 }); var A = R(621.8, -1269.9, 656, -1251.4); k.cornice(A, 138.6, [[0, 0], [0.6, 0.5], [1, 1.2], [0, 1.8]], 'brLP'); k.flood = ['#ffeec8', 0.9, 0.9, 136, 162]; k.prism(L.grow(A, -0.8), 140.4, 146, 'regD', { fl: 1, n: 9 });
      k.loft([[146, -0.4], [151, -1.4], [156, -3.4], [159, -5.6]].map(function (c) { var g = L.grow(A, c[1]); return [0, 1, 2, 3].map(function (i) { return [g[i * 2], c[0], g[i * 2 + 1]]; }); }), 'walCu', { flat: true, close: true, flip: true }); k.cap(L.grow(A, -5.6), 159, 'walCu'); k.cornice(L.grow(A, -5.6), 158.8, [[0, 0], [0.3, 0.2], [0.3, 0.9], [-0.2, 0.9]], 'walCu'); [-1, 1].forEach(function (q) { k.box(638.9 + q * 13, -1260.6, 2.4, 6, 146, 160.5, 'brLP', { plain: true }); }); [['n', -1269.9], ['s', -1251.4]].forEach(function (f) { E.front(k, f[0], 638.9, f[1]); for (var i = -3; i < 4; i++) { k.lathe(i * 4.4, -1.1, [[0, 0], [0, 0]], 3, 'brLP'); k.box(i * 4.4, -1.6, 1.9, 1.8, 146.4, 150, 'walCu', { plain: true }); E.disc(k, i * 4.4, 148.4, -0.66, 0.6, 'sash'); } }); k.flood = null; E.solid(k, T, 130);
    },
    detail: function (k) { E.front(k, 'n', 640, -1281.7); portal(k, 0, 4, 4.6, 9, 9, 'brLP', { arch: true }); E.canopy(k, 0, 5, 5, 3.9, 'clothK', { posts: 'brass', t: 0.6 }); [-8, 8].forEach(function (x) { E.flag(k, x, 11, 0.4, 5.4, x < 0 ? 'us' : ['clothW', 'clothB', 'clothW']); }); shops(k, 9, 38, 5.8, 4.8, 'clothK'); shops(k, -38, -9, 5.8, 4.8, 'clothK'); E.front(k, 'w', 598.1, -1266.5); shops(k, -14, 14, 5.6, 4.8, 'clothK'); }
  });
})();
