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

  // pieces for the fronts drawn after the City's landmark reports (credits/mideast.md); all in the current front's frame, x from -half to half
  function bays(k, a, b, y0, y1, s, n, fl) { k.wall(b, 0, a, 0, y0, y1, s, { n: n, fl: fl || 1, e: 0 }); }
  function every(a, b, n, f) { for (var i = 0; i < n; i++) f(a + (i + 0.5) * (b - a) / n, i); }
  function hood(k, x, y, w, s, d) { var V = RP.Villages; V.slab(k, x - w / 2 - 0.3, x + w / 2 + 0.3, y + 0.35, y + 0.6, d || 0.5, s, { under: true }); V.slab(k, x - w / 2 - 0.12, x + w / 2 + 0.12, y, y + 0.35, 0.18, s); }
  function jambs(k, x, y0, y1, w, s) { var V = RP.Villages; [-1, 1].forEach(function (q) { V.slab(k, x + q * (w / 2 + 0.16) - 0.14, x + q * (w / 2 + 0.16) + 0.14, y0, y1, 0.14, s, { top: false }); }); }
  function dome(k, x, y, r, d, h) { var i, j, p = function (i, j) { var a = PI * i / 8, b = PI / 2 * j / 3; return [x - Math.cos(a) * Math.cos(b) * r, y + Math.sin(b) * h, 0.1 + Math.sin(a) * Math.cos(b) * d]; }; for (i = 0; i < 8; i++) for (j = 0; j < 3; j++) { var A = p(i, j), B = p(i + 1, j), a = PI * (i + 0.5) / 8, b = PI / 6 * (j + 0.5); k.quad(A, B, p(i + 1, j + 1), p(i, j + 1), 'clothW', { n: [-Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], plain: true }); if (!j) k.quad([A[0], y - 0.3, A[2]], [B[0], y - 0.3, B[2]], B, A, 'clothW', { n: [-Math.cos(a), 0, Math.sin(a)], plain: true }); } }
  // a balustrade seen from far below: flat bars between two rails, a fifth of the weight of k.balustrade
  function farRail(k, x0, x1, d, y, h, s) { var V = RP.Villages, n = Math.round((x1 - x0) / 0.8), i; V.slab(k, x0, x1, y, y + 0.16, d, s, { z0: d - 0.3 }); V.slab(k, x0, x1, y + h - 0.18, y + h, d, s, { z0: d - 0.3, under: true }); for (i = 0; i < n; i++) { var x = x0 + (i + 0.5) * (x1 - x0) / n, w = i % 6 ? 0.13 : 0.34; k.quad([x - w, y + 0.16, d - 0.05], [x + w, y + 0.16, d - 0.05], [x + w, y + h - 0.18, d - 0.05], [x - w, y + h - 0.18, d - 0.05], s, { plain: true }); } }
  function rail(k, x0, x1, y, d, s) { var V = RP.Villages, n = Math.round((x1 - x0) / (y > 25 ? 1 : 0.42)), i; V.slab(k, x0, x1, y - 0.2, y, d, s, { under: true }); V.slab(k, x0, x1, y + 0.82, y + 0.9, d - 0.04, 'darkmetal', { z0: d - 0.1, under: true }); for (i = 0; i <= n; i++) { var x = x0 + 0.03 + (x1 - x0 - 0.06) * i / n; k.quad([x - 0.03, y, d - 0.06], [x + 0.03, y, d - 0.06], [x + 0.03, y + 0.82, d - 0.06], [x - 0.03, y + 0.82, d - 0.06], 'darkmetal', { plain: true }); } }

  // ------------------------------------------------------------------ B. Altman's store (1906): arches between columns below, five plain floors, arches again under the cornice
  S('alt', { kind: 1, bay: 5.0, fh: 5.2, w: 3.3, h: 3.4, sill: 0.9, n: 3, mw: 0.14, dep: 0.45, px: 1, py: 2, tex: 'stone', wall: '#c4b89f', mu: '#3e3a33', jw: 1.6, jh: 0.75, bl: 0.2, e: 1.6 });
  S('altR', { kind: 5, w: 4.3, h: 4.0, sill: 0.5, n: 1, px: 3, py: 2, fr: 0.1, fh: 5 }, 'alt'); S('altT', { kind: 5, w: 3.7, h: 8.3, sill: 0.6, n: 1, px: 3, py: 4, fr: 0.1, fh: 9.6 }, 'alt');
  L.add('fifth365', {
    x: 647, z: 832, near: 190, local: true, cut: [[653.9, 837.8, 3]],
    shell: function (k) {
      var T = D.fifth365, P = L.wound(T[0][2]), V = RP.Villages; k.flood = ['#ffe6bd', 0.7, 0.3, 0, 44];
      [['w', 598.8, 832.15, 29.75, 9], ['s', 647.25, 861.9, 48.45, 17], ['n', 647.25, 802.4, 48.45, 17], ['e', 695.7, 832.15, 29.75, 9]].forEach(function (f) {
        E.front(k, f[0], f[1], f[2]); var w = f[3], n = f[4], i; bays(k, -w, w, 0, 5.4, 'limeP', n); bays(k, -w, w, 5.4, 11, 'altR', n); bays(k, -w, w, 11, 32, 'alt', n, 4); bays(k, -w, w, 32, 43.8, 'altT', n);
        for (i = 0; i <= n; i++) { var x = Math.max(-w + 0.55, Math.min(w - 0.55, -w + i * 2 * w / n)); V.slab(k, x - 0.55, x + 0.55, 0, 10, 0.42, 'limeP', { top: false }); }
      }); k.at(); k.cap(P, 43.8, 'gravel'); E.stack(k, T.slice(1), 'alt', { par: 'limeP' }); k.cornice(P, 9.9, [[0, 0], [0.5, 0], [0.5, 0.6], [0.9, 0.9], [0.9, 1.3], [0, 1.4]], 'limeP'); k.cornice(P, 31.2, [[0, 0], [0.3, 0.1], [0.3, 0.8], [0.6, 1], [0.6, 1.3], [0, 1.4]], 'limeP'); k.cornice(P, 41.8, [[0, 0], [0.5, 0.4], [0.8, 0.9], [1.7, 1.3], [1.8, 2], [0, 2.4], [0, 3], [-0.5, 3]], 'limeP'); k.flood = null; E.solid(k, T);
      k.solid(597.4, 832.2, 1.4, 10.4, 0, 0.3); [-9.9, -3.3, 3.3, 9.9].forEach(function (x) { k.solid(597.2, 832.15 + x, 0.75, 0.75, 0, 10); });
    },
    detail: [function (k) {
      // the porch of three bays on Fifth Avenue: fluted columns on blocks, three round awnings over the doors
      E.front(k, 'w', 598.8, 832.15); var c = [-9.92, -3.31, 3.31, 9.92], V = RP.Villages; c.forEach(function (x) { k.box(x, 1.6, 1.5, 1.5, 0, 1.1, 'limeP', { plain: true }); k.column(x, 1.6, 0.58, 1.1, 10, 'limeF', { order: 2, n: 14 }); }); k.beam(-10.8, 10.8, 1.3, 2.2, 10, 1.5, 'limeP'); k.box(0, 1.1, 22, 2.6, 11.5, 11.9, 'limeP', { plain: true, under: true });
      [-6.61, 0, 6.61].forEach(function (x) { E.doors(k, x, 4.6, 3.6, 'door', 0.09); E.pane(k, x - 2.3, x + 2.3, 3.6, 5.2, 0.085, 'walGr'); dome(k, x, 3.5, 2.15, 1.7, 1.5); });
      [-26.4, -19.8, -13.2, 13.2, 19.8, 26.4].forEach(function (x) { k.column(x < 0 ? x - 3.3 : x + 3.3, 0.25, 0.56, 0.9, 10, 'limeP', { order: 2, n: 10 }); shops(k, x - 2.55, x + 2.55, 5.1, 4.9, 'clothW'); V.slab(k, x - 2.4, x + 2.4, 5.2, 5.5, 0.3, 'limeP', { under: true }); }); E.flag(k, -3.3, 14.4, 0.5, 6, 'us'); E.flag(k, 3.3, 14.4, 0.5, 6, ['clothB', 'clothY', 'clothB']);
    }, function (k) {
      [['s', 861.9, 'clothG'], ['n', 802.4, 'clothG']].forEach(function (f) { E.front(k, f[0], 647.25, f[1]); every(-48.45, 48.45, 17, function (x, i) { RP.Villages.slab(k, x - 2.1, x + 2.1, 5.2, 5.5, 0.3, 'limeP', { under: true }); if (i < 4 || i > 14 || i === 6) shops(k, x - 2.4, x + 2.4, 4.8, 4.9, f[2]); else E.pane(k, x - 1.9, x + 1.9, 1.7, 4.9, 0.08, 'walGr'); }); }); E.front(k, 'e', 695.7, 832.15); every(-29.75, 29.75, 9, function (x, i) { if (i === 4) E.doors(k, x, 4.4, 3.6, 'door', 0.09); else shops(k, x - 2.6, x + 2.6, 5.2, 4.9); });
    }]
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
  S('brown', { kind: 5, bay: 4.6, fh: 8, w: 1.5, h: 4.8, sill: 1.6, n: 1, dep: 0.4, px: 1, py: 4, tex: 'stone', wall: '#7c6352', mu: '#4b3f36', jw: 0.9, jh: 0.42, bl: 0, e: 1.2, lit: 2, gl: '#b9a4d0' }); S('brownP', { kind: 0, jw: 0, jh: 0 }, 'brown'); S('sandT', { kind: 0, tex: 'stone', wall: '#b39a78', rough: 0.85 });
  L.add('incarnation', {
    x: 770, z: 768, near: 170, local: true, cut: [[769.9, 767.9, 3]],
    shell: function (k) {
      // the gable with its great window on Madison, a slip of wall with one tall window north of it, the tower with its spire on the corner of 35th Street
      var x0 = 750.7, x1 = 795.1, P = R(x0, 761, x1, 781.5), Q = R(776.6, 754.5, x1, 761), zm = 769, w = 6; k.prism(P, 0, 9, 'brown', { fl: 1, each: function (i, a, b, c, d) { return Math.abs(b - d) < 0.1 && b < 762 || Math.max(a, c) < 751 ? { plain: true, s: 'brownP' } : null; } }); k.cap(L.wound(P), 9, 'slate'); k.prism(Q, 0, 9, 'brown', { fl: 1 }); k.cap(L.wound(Q), 9, 'slate'); k.at(0, zm, 0); k.gable(x0 + 0.3, x1, -w - 0.6, w + 0.6, 9, 19, 'slate', 'brownP', 0.3); k.at();
      E.front(k, 'w', x0, zm); k.face(-w, 0, w, 0, 0, [0, 0, 2 * w, 0, 2 * w, 9.6, w, 20, 0, 9.6], [k.arch(w - 1.3, 0, 1.7, 2.8, 8), k.arch(w + 1.3, 0, 1.7, 2.8, 8), k.arch(w, 7.4, 4.6, 4, 12)], 'brownP', { off: 0.4, deep: -0.13, fill: 'stained', noFoot: true }); k.at();
      var tx = x0 + 3, tz = 778.4, c4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; k.box(tx, tz, 6, 6, 0, 24, 'brown', { fl: 3 }); k.lathe(tx, tz, [[3.3, 24], [0.3, 49], [0.1, 51]], 8, 'brownP', { flat: true, turn: PI / 8 }); c4.forEach(function (c) { k.lathe(tx + c[0] * 2.7, tz + c[1] * 2.7, [[0.6, 24], [0, 28]], 4, 'brownP', { flat: true, turn: PI / 4 }); k.box(tx + c[0] * 2.9, tz + c[1] * 2.9, 1.1, 1.1, 0, 15, 'brownP', { plain: true, top: 'slate' }); });
      k.solid((x0 + x1) / 2, 771.2, (x1 - x0) / 2, 10.2, 0, 14); k.solid(785.8, 757.8, 9.2, 3.2, 0, 9);
    },
    detail: function (k) {
      var V = RP.Villages, i; E.front(k, 'w', 750.7, 769); V.ring(k, 0, 11.4, 4.6, 0.4, 0.55, 'sandT', { n: 12, inner: false, z0: 0.4 }); [-0.8, 0.8].forEach(function (x) { V.slab(k, x - 0.09, x + 0.09, 7.4, 12.6, 0.42, 'sandT', { z0: 0.1 }); }); V.disc(k, 0, 12.4, 0.75, 0.44, 'sandT', 12);
      // the porch: two doors behind three posts, a steep slate roof with a gable of its own
      [-2.9, 0, 2.9].forEach(function (x) { k.column(x, 1.7, 0.2, 0.3, 3.4, 'sandT', { order: 1, n: 8 }); }); k.box(0, 1.1, 6.6, 1.9, 0, 0.3, 'brownP', { plain: true, top: 'brownP' }); V.slab(k, -3.3, 3.3, 3.4, 3.9, 2.1, 'brownP', { z0: 0.4, under: true }); k.quad([-3.4, 3.9, 2.2], [3.4, 3.9, 2.2], [3.4, 6.3, 0.4], [-3.4, 6.3, 0.4], 'slate', { plain: true }); k.pediment(0, 3.9, 1.6, 3, 2.6, 0.7, 'sandT'); [-1.3, 1.3].forEach(function (x) { E.doors(k, x, 1.4, 3, 'door', 0.46); });
      [-6, 5.3].forEach(function (x) { V.slab(k, x, x + 0.8, 0, 12, 0.9, 'brownP'); }); V.stroke(k, -6, 9.8, 0, 20.2, 0.4, 0.5, 'sandT'); V.stroke(k, 0, 20.2, 6, 9.8, 0.4, 0.5, 'sandT'); E.pane(k, -7.55, -6.75, 2, 8, 0.06, 'stained'); V.ring(k, -7.15, 8, 0.8, 0.22, 0.12, 'sandT', { n: 7, inner: false });
      // the long side on 35th Street: buttresses and a railing
      E.front(k, 's', 773, 781.5); for (i = 0; i < 9; i++) V.slab(k, -15.4 + i * 4.6, -14.5 + i * 4.6, 0, 7.6, 0.7, 'brownP'); V.slab(k, -16, 22, 8.6, 9.1, 0.4, 'sandT', { under: true }); V.fence(k, -22, 1.8, 22, 1.8, 0.1, 1.1, { gap: 0.4 });
      k.at(753.7, 778.4, 0); [0, 1, 2, 3].forEach(function (q) { k.at(753.7 + Math.sin(q * PI / 2) * 3, 778.4 + Math.cos(q * PI / 2) * 3, q * PI / 2); V.ring(k, 0, 21.2, 1.7, 0.3, 0.2, 'sandT', { n: 9, inner: false }); [8, 16, 23.6].forEach(function (y) { V.slab(k, -3.1, 3.1, y, y + 0.35, 0.18, 'sandT', { under: true }); }); });
    }
  });
  // Union League Club (1931): a stone floor, great Venetian windows in red brick over it, stone corners, a pediment on 37th Street, floors set back above the cornice
  S('uln', { kind: 1, bay: 4.4, fh: 4.7, w: 1.4, h: 2.4, sill: 1, n: 1, dep: 0.3, px: 2, py: 3, fr: 0.05, tex: 'brickmix', wall: '#8b5244', mu: '#d8d2c4', bl: 0.2, e: 0 }); S('ulnA', { kind: 5, fh: 8.4, h: 6.1, w: 3.3, sill: 0.9, px: 3, py: 4 }, 'uln'); S('ulnB', { tex: 'stone', wall: '#c3b8a2', jh: 0.72, fh: 8, h: 3.4, w: 1.9, sill: 2.2, py: 4 }, 'uln'); S('ulnP', { kind: 0 }, 'uln');
  L.add('unionLeague', {
    x: 854, z: 660, near: 160, local: true, cut: [[847.9, 660.9, 3]],
    shell: function (k) {
      var T = D.unionLeague, P = L.wound(T[0][2]), V = RP.Villages; [['n', 854.55, 647.8, 18.45, 5, 9], ['e', 873, 661, 13.2, 3, 6]].forEach(function (f) { E.front(k, f[0], f[1], f[2]); var w = f[3], n = f[4]; bays(k, -w, w, 0, 8, 'ulnB', n); bays(k, -w, w, 8, 16.6, 'ulnA', n); bays(k, -w, w, 16.6, 25.4, 'uln', f[5], 2); bays(k, -w, w, 25.4, 29.1, 'limeP', n); }); k.at(); k.wall(873, 674.2, 836.1, 674.2, 0, 29.1, 'uln', { b: 7 }); k.wall(836.1, 674.2, 836.1, 647.8, 0, 29.1, 'uln', { b: 7 }); k.cap(P, 29.1, 'gravel'); E.stack(k, T.slice(1), 'uln', { par: 'limeP' });
      k.cornice(P, 7.7, [[0, 0], [0.3, 0.1], [0.4, 0.6], [0, 0.8]], 'limeP'); k.cornice(P, 25.4, [[0, 0], [0.2, 0.2], [0.2, 1], [0.6, 1.3], [1.3, 1.5], [1.4, 2.2], [0, 2.4]], 'limeP'); E.front(k, 'n', 854.55, 647.8); k.pediment(0, 27.8, 1.3, 9.4, 2.1, 0.3, 'limeP'); [[-18.45, 1], [-3.9, 1], [3.9, -1], [18.45, -1]].forEach(function (c) { V.slab(k, c[1] > 0 ? c[0] : c[0] - 1.1, c[1] > 0 ? c[0] + 1.1 : c[0], 8.4, 25.4, 0.12, 'lime', { top: false }); }); E.front(k, 'e', 873, 661); [[-13.2, 1], [13.2, -1]].forEach(function (c) { V.slab(k, c[1] > 0 ? c[0] : c[0] - 1.1, c[1] > 0 ? c[0] + 1.1 : c[0], 8.4, 25.4, 0.12, 'lime', { top: false }); }); E.solid(k, T);
    },
    detail: function (k) {
      var V = RP.Villages; [['n', 854.55, 647.8, 18.45, 5, 9], ['e', 873, 661, 13.2, 3, 6]].forEach(function (f, q) { E.front(k, f[0], f[1], f[2]); every(-f[3], f[3], f[4], function (x) { V.ring(k, x, 13.35, 3.3, 0.7, 0.12, 'limeP', { n: 9, inner: false, key: true }); [-1, 1].forEach(function (d) { V.slab(k, x + d * 0.62 - 0.12, x + d * 0.62 + 0.12, 8.9, 13.35, 0.05, 'limeP'); }); V.slab(k, x - 1.65, x + 1.65, 13.2, 13.5, 0.08, 'limeP', { under: true }); V.slab(k, x - 1.9, x + 1.9, 8.5, 8.8, 0.35, 'limeP', { under: true }); }); every(-f[3], f[3], f[5], function (x) { [17.6, 22].forEach(function (y, i) { jambs(k, x, y, y + 2.5, 1.4, 'limeP'); V.slab(k, x - 1.05, x + 1.05, y + 2.4, y + 2.75, 0.18, 'limeP', { under: true }); V.slab(k, x - 1.05, x + 1.05, y - 0.25, y, i ? 0.2 : 0.4, 'limeP', { under: true }); }); }); for (var x = -f[3] + 0.4; x < f[3]; x += 0.7) V.slab(k, x - 0.14, x + 0.14, 26.45, 26.85, 0.9, 'limeP', { under: true, top: false }); void q; });
      // the round porch on 37th Street, its balcony, a blue awning on brass poles, flags
      E.front(k, 'n', 854.55, 647.8); k.lathe(0, 0, [[3.1, 0], [3.1, 6.7], [3.5, 6.9], [3.6, 7.5], [3.2, 7.6], [0, 7.62]], 20, 'limeP', { a0: -PI / 2, a1: PI / 2 }); k.box(0, 3.05, 1.9, 0.12, 0.1, 3.3, 'blackstone', { plain: true }); E.doors(k, 0, 1.7, 3.1, 'door', 3.13); E.pane(k, -0.8, 0.8, 4, 6, 3.13, 'sash'); [-1.35, 1.35].forEach(function (x) { k.column(x, 3, 0.24, 0.1, 6.6, 'limeP', { order: 2, n: 8 }); V.lantern(k, x * 3.4, 3, 0.35, 0.7, 'vIron'); }); for (var i = 0; i <= 14; i++) { var a = PI * i / 14; k.tube([[Math.cos(a) * 3.35, 7.6, Math.sin(a) * 3.35], [Math.cos(a) * 3.35, 8.6, Math.sin(a) * 3.35]], 0.025, 3, 'vIron'); if (i) k.tube([[Math.cos(a) * 3.35, 8.6, Math.sin(a) * 3.35], [Math.cos(a - PI / 14) * 3.35, 8.6, Math.sin(a - PI / 14) * 3.35]], 0.03, 4, 'vIron'); }
      k.at(854.55, 647.8 - 2.4, PI); E.canopy(k, 0, 2.6, 3, 2.9, 'clothB', { posts: 'brass' }); E.front(k, 'n', 854.55, 647.8); E.flag(k, 0, 9.6, 0.4, 6, 'us'); E.flag(k, 12, 9.6, 0.4, 6, ['clothB', 'clothW', 'clothB']); [[-18, -4], [4, 18]].forEach(function (r) { V.fence(k, r[0], 1.6, r[1], 1.6, 0.15, 1.1, { gap: 0.3 }); });
      E.front(k, 'e', 873, 661); V.slab(k, -12.4, -9.8, 3.5, 4.2, 0.4, 'limeP', { under: true }); E.doors(k, -11.1, 1.8, 3.2, 'door', 0.1);
    }
  });
  S('p3', { kind: 1, bay: 2.9, fh: 3.75, w: 1.5, h: 2.6, sill: 0.6, n: 1, span: 1, dep: 0.35, px: 1, py: 1, tex: 'brick', wall: '#9c6145', sp: '#5e3c2e', mu: '#3c302a', gl: '#c2a184', bl: 0.35, e: 0.9 }); S('p3P', { kind: 0 }, 'p3');
  L.add('park3', {
    x: 951, z: 922, near: 170, local: true, high: 60, cut: [[946.9, 924.5, 3]],
    shell: function (k) { var T = D.park3; E.stack(k, T, function (a, b) { return a < 1 ? ['p3', { b: 6 }] : 'p3'; }, { par: 'p3P', ph: 1.6 }); k.prism(L.grow(L.wound(T[0][2]), 0.06), 0, 6, 'shop', { fl: 1 }); [896, 946].forEach(function (z) { k.solid(942, z, 3, 2, 0, 48); }); E.solid(k, T, 160); }
  });

  // ------------------------------------------------------------------ Fred F. French Building (1927)
  S('ffr', { kind: 1, bay: 2.75, fh: 3.35, w: 1.25, h: 1.8, sill: 0.85, n: 1, dep: 0.24, px: 1, py: 2, tex: 'brick', wall: '#94705a', sp: '#7c5442', mu: '#45443f', bl: 0.45, e: 1 }); S('ffrP', { kind: 0 }, 'ffr'); S('ffrL', { bay: 2.45, fh: 3.6, w: 1.35, h: 2.1, sill: 0.7, tex: 'stone', wall: '#c4baa6', jw: 1.4, jh: 0.7 }, 'ffr'); S('ffrW', { bay: 1.2, fh: 2.6, w: 1.1, h: 2.5, sill: 0.05, mu: '#6b5230', wall: '#6b5230', bl: 0.2 }, 'ffr');
  S('faiG', { kind: 0, tex: 'stucco', wall: '#3f7d5f', rough: 0.22, grit: 0.5 }); S('faiR', { wall: '#a8432f' }, 'faiG'); S('faiY', { wall: '#c08d3c' }, 'faiG'); S('brzF', { kind: 0, tex: 'stucco', wall: '#7d6035', metal: 0.5, rough: 0.4, grit: 0.5 }); S('faiB', { wall: '#26221f' }, 'faiG'); S('faiC', { wall: '#d6c8a4' }, 'faiG'); S('faiL', { wall: '#78a7b5' }, 'faiG');
  E.shopRow('fredFrench', [['w', 598.4, -27.7, 23.5, -1, 0, [-9.4, -4.6]], ['s', 628.8, -16, 60.9, -1, 0, [5, 10.2]]], 'tan', { n: [5, 12] });
  L.add('fredFrench', {
    x: 628, z: -31, near: 210, high: 50, cut: [[627.6, -28.4, 3]],
    shell: function (k) {
      var T = D.fredFrench; E.stack(k, T, function (a, b) { return a < 1 ? ['ffr', { b: 13.4 }] : a > 113 ? 'ffrP' : 'ffr'; }); var P = L.wound(T[0][2]); k.prism(L.grow(P, 0.08), 0, 9, 'limeP'); k.prism(L.grow(P, 0.08), 9, 12.6, 'ffrL', { fl: 1 }); k.cornice(P, 12.3, [[0, 0], [0.4, 0.2], [0.4, 0.8], [0, 1]], 'limeP'); k.cornice(P, 13.1, [[0, 0], [0.12, 0.1], [0.12, 0.4], [0, 0.5]], 'faiY');
      T.forEach(function (t) { if (t[1] > 38 && t[1] < 122) { var Q = L.wound(t[2]); k.cornice(Q, t[1] - 0.7, [[0.1, 0], [0.1, 0.5]], 'faiB'); k.cornice(Q, t[1] - 0.2, [[0.1, 0], [0.1, 0.16]], 'faiY'); k.cornice(Q, t[1] - 0.04, [[0.1, 0], [0.1, 0.55]], 'faiR'); k.cornice(Q, t[1] + 0.51, [[0.12, 0], [0.12, 0.6], [-0.35, 0.6]], 'limeP'); } });
      // the head: glazed tiles on all four sides, a rising sun between two beasts, beehives
      k.flood = ['#ffe3ae', 0.9, 1.1, 108, 132]; var c = [626.6, -31.4]; [['n', 0, -37.5, 24.4], ['s', 0, -25.3, 24.4]].forEach(function (f) {
        E.front(k, f[0], c[0], f[2], 0); var w = f[3] / 2, z = 0.12, i; k.quad([-w, 114.4, z], [w, 114.4, z], [w, 121.6, z], [-w, 121.6, z], 'faiG'); k.quad([-w + 0.7, 115.2, z + 0.05], [w - 0.7, 115.2, z + 0.05], [w - 0.7, 120.9, z + 0.05], [-w + 0.7, 120.9, z + 0.05], 'faiC');
        for (i = -7; i <= 7; i++) { var a = i * 0.2; k.poly([[Math.sin(a) * 1.3, 115.4 + Math.cos(a) * 1.3, z + 0.12], [Math.sin(a + 0.07) * 4.6, 115.4 + Math.cos(a + 0.07) * 4.6, z + 0.12], [Math.sin(a - 0.07) * 4.6, 115.4 + Math.cos(a - 0.07) * 4.6, z + 0.12]], i & 1 ? 'faiY' : 'faiR', { n: [0, 0, 1] }); } var H = []; for (i = 0; i <= 10; i++) H.push([Math.cos(PI * i / 10) * 1.5, 115.4 + Math.sin(PI * i / 10) * 1.5, z + 0.16]); k.poly(H, 'gold', { n: [0, 0, 1] });
        [-1, 1].forEach(function (q) { k.poly([[q * 5.2, 115.4], [q * 9.8, 115.4], [q * 9.6, 117.4], [q * 8.6, 117.9], [q * 9.4, 119.9], [q * 7.4, 118.2], [q * 6.3, 118.1], [q * 5.9, 119.3], [q * 5, 118.7], [q * 5.5, 117.4]].map(function (p) { return [p[0], p[1], z + 0.12]; }), 'faiR', { n: [0, 0, 1] }); });
      }); [['w', 614.4, -31.4], ['e', 644.3, -31.4]].forEach(function (f) { E.front(k, f[0], f[1], f[2]); k.quad([-5.6, 114.4, 0.12], [5.6, 114.4, 0.12], [5.6, 121.6, 0.12], [-5.6, 121.6, 0.12], 'faiG'); for (var i = -2; i < 3; i++) k.quad([i * 2 - 0.6, 115.2, 0.2], [i * 2 + 0.6, 115.2, 0.2], [i * 2 + 0.6, 120.8, 0.2], [i * 2 - 0.6, 120.8, 0.2], i & 1 ? 'faiY' : 'faiR'); }); k.at(); k.cornice(R(614.4, -37.5, 644.3, -25.3), 121.4, [[0, 0], [0.4, 0.1], [0.4, 0.9], [-0.4, 0.9]], 'faiY'); k.cornice(R(614.4, -37.5, 638.8, -25.3), 128, [[0, 0], [0.3, 0.1], [0.3, 0.9], [-0.4, 0.9]], 'faiR'); k.flood = null; E.solid(k, T, 90);
    },
    detail: function (k) {
      // five bays on Fifth, the entrance in the second from the north; twelve on 45th, the entrance in the eighth from the Avenue; each bay two storeys high in a bronze frame, a bronze frieze across it
      E.shopDraw(k, 'fredFrench', 'limeP');
      [['w', 598.32, -27.8, 23.4, 5, 1], ['s', 628.8, -16.02, 60.8, 12, 7]].forEach(function (f) {
        var bw = f[3] / f[4]; E.front(k, f[0], f[1], f[2]);
        every(-f[3] / 2, f[3] / 2, f[4], function (x, i) {
          if (i === f[5]) return; var a = x - bw / 2 + 0.55, b = x + bw / 2 - 0.55, q; k.box(x, 0.14, b - a, 0.28, 5.22, 6.1, 'brzF', { plain: true, under: true });
          for (q = 0; q < 5; q++) k.poly([[-0.24, 5.4], [0.2, 5.4], [0.3, 5.75], [0.08, 5.95], [-0.1, 5.7], [-0.3, 5.85]].map(function (p) { return [a + (q + 0.5) * (b - a) / 5 + p[0], p[1], 0.3]; }), 'brass', { n: [0, 0, 1] });
          E.pane(k, a, b, 6.1, 8.7, 0.12, 'ffrW'); [a + 0.05, a + (b - a) * 0.27, b - (b - a) * 0.27, b - 0.05].forEach(function (u) { k.box(u, 0.13, 0.12, 0.16, 6.1, 8.7, 'brzF', { plain: true }); }); k.box(x, 0.13, b - a, 0.16, 8.7, 8.86, 'brzF', { plain: true });
        });
        var m = -f[3] / 2 + (f[5] + 0.5) * bw, W = bw - 0.5; k.box(m, 0.25, W, 0.5, 0, 8.9, 'brzF', { plain: true }); k.face(m - W / 2, 0, m + W / 2, 0, 0, [0, 0, W, 0, W, 8.9, 0, 8.9], [k.arch(W / 2, 0, W - 1.5, 4.9, 12)], 'brzF', { off: 0.85, deep: 0, noFoot: true });
        E.pane(k, m - W / 2 + 0.75, m + W / 2 - 0.75, 3.2, 6.7, 0.53, 'walGr'); E.doors(k, m, W - 1.5, 3.2, 'door', 0.54); k.box(m, 0.5, W, 0.75, 7.25, 8, 'blackstone', { plain: true, under: true }); E.text(k, 'FRENCH BUILDING', m, 7.45, 0.9, 0.34, 'brass'); [-1, 1].forEach(function (q) { for (var i = 0; i < 6; i++) k.box(m + q * (W / 2 - 0.36), 0.88, 0.4, 0.06, 0.8 + i * 0.95, 1.3 + i * 0.95, 'brass', { plain: true }); });
      }); E.front(k, 'w', 598.32, -27.8); [-7.02, 7.02].forEach(function (x, i) { E.flag(k, x, 9.4, 0.2, 4.4, i ? ['clothG', 'clothW', 'clothG'] : 'us'); });
    }
  });

  // ------------------------------------------------------------------ Scribner's (1913): black iron and gold leaf
  S('scr', { kind: 1, bay: 0.98, fh: 1.18, w: 0.9, h: 1.1, sill: 0.04, n: 1, dep: 0.07, px: 1, py: 1, fr: 0.045, tex: 'stucco', wall: '#1d1c1b', mu: '#26241f', bl: 0, e: 0, lit: 10, metal: 0.3, rough: 0.4 });
  S('scrW', { kind: 1, bay: 0.92, fh: 1.3, w: 0.86, h: 1.24, sill: 0.03, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#25282a', mu: '#25282a', bl: 0.1, e: 0, lit: 1.4 });
  L.add('fifth597', {
    x: 611, z: -269, near: 160, local: true, cut: [[604.9, -267, 3]],
    shell: function (k) {
      var T = D.fifth597, P = L.wound(T[0][2]), V = RP.Villages, C = [2.0, 5.2, 8.25, 11.3, 14.5], box = function (u, v, w, h) { return [u - w / 2, v, u + w / 2, v, u + w / 2, v + h, u - w / 2, v + h]; }; k.flood = ['#ffe9c6', 0.7, 0.4, 0, 46];
      k.prism(P, 9.6, 38, 'brL', { e: 2, t: 1, each: function (i, x0, z0, x1, z1) { return Math.max(x0, x1) < 599 ? false : null; } }); k.prism(P, 0, 9.6, 'limeP', { each: function (i, x0, z0, x1, z1) { return Math.max(x0, x1) < 599 ? false : null; } }); k.cap(P, 38, 'gravel'); E.front(k, 'w', 597.8, -268.85);
      k.face(-8.25, 0, 8.25, 0, 0, [0, 0, 16.5, 0, 16.5, 9.6, 0, 9.6], [box(8.25, 0, 14.9, 8.7)], 'limeP', { deep: 0.3, fill: 'scr', noFoot: true });
      // third and fourth floors; then three bays of black iron four floors high, arched at the top, between plain windows; a ninth floor of threes
      k.face(-8.25, 0, 8.25, 0, 9.6, [0, 0, 16.5, 0, 16.5, 8, 0, 8], C.map(function (u) { return box(u, 0.9, 1.75, 2.6); }).concat(C.map(function (u, i) { return box(u, 4.7, i % 4 ? 2 : 1.4, 2.7); })), 'limeP', { deep: 0.35, fill: 'scrW' });
      k.face(-8.25, 0, 8.25, 0, 17.6, [0, 0, 16.5, 0, 16.5, 16, 0, 16], [5.2, 8.25, 11.3].map(function (u) { return box(u, 0.5, 2.1, 11); }).concat([5.2, 8.25, 11.3].map(function (u) { return k.arch(u, 12.5, 2.1, 1.7, 8); })), 'limeP', { deep: 0.4, fill: 'scr' }); [2, 14.5].forEach(function (u) { for (var i = 0; i < 4; i++) k.quad([u - 8.95, 18.6 + i * 4, 0.03], [u - 7.55, 18.6 + i * 4, 0.03], [u - 7.55, 21 + i * 4, 0.03], [u - 8.95, 21 + i * 4, 0.03], 'scrW'); });
      k.face(-8.25, 0, 8.25, 0, 33.6, [0, 0, 16.5, 0, 16.5, 4.4, 0, 4.4], C.map(function (u, i) { return box(u, 0.7, i % 4 ? 2.3 : 1.5, 2.4); }), 'limeP', { deep: 0.35, fill: 'scrW' });
      k.at(); k.cornice(P, 9.3, [[0, 0], [0.3, 0.1], [0.4, 0.6], [0, 0.8]], 'limeP'); k.cornice(P, 33, [[0, 0], [0.2, 0.1], [0.3, 0.5], [0, 0.6]], 'limeP'); k.cornice(P, 36.6, [[0, 0], [0.25, 0.2], [0.35, 0.8], [1.2, 1.1], [1.3, 1.7], [0, 2], [0, 2.8], [-0.4, 2.8]], 'limeP');
      k.loft([[38, -0.6], [45.4, -2.4]].map(function (c) { var g = L.grow(P, c[1]); return [0, 1, 2, 3].map(function (i) { return [g[i * 2], c[0], g[i * 2 + 1]]; }); }), 'slate', { flat: true, close: true, flip: true }); k.cap(L.grow(P, -2.4), 45.4, 'copper'); k.cornice(L.grow(P, -2.4), 45, [[0, 0], [0.3, 0.1], [0.3, 0.5], [0, 0.6]], 'copper');
      // the tall stone dormer in the middle of the roof
      E.front(k, 'w', 597.8, -268.6); k.box(0, -2.2, 4.4, 4.2, 38, 46, 'limeP', { plain: true }); k.pediment(0, 46, -0.05, 4.6, 1.6, 0.3, 'limeP'); E.pane(k, -1.3, 1.3, 39.6, 45, -0.06, 'scrW'); [-7.8, 7.8].forEach(function (x) { k.lathe(x, -0.5, [[0.4, 39.4], [0.4, 40], [0.26, 40.2], [0, 43]], 4, 'limeP', { flat: true }); }); [-6, -3.9, 3.9, 6].forEach(function (x) { k.box(x, -1.9, 1.3, 2, 39.8, 42.6, 'copper', { plain: true }); E.pane(k, x - 0.5, x + 0.5, 40, 42.3, -0.88, 'scrW'); }); k.at(); k.flood = null; E.solid(k, T); void V;
    },
    detail: function (k) {
      var V = RP.Villages, i, a, P = []; E.front(k, 'w', 597.8, -268.85); [-7.35, -4.55, 4.55, 7.35].forEach(function (x) { k.lathe(x, 0.12, [[0.24, 0], [0.24, 0.9], [0.13, 1.1], [0.12, 7.6], [0.24, 8], [0.24, 8.4]], 8, 'blackstone'); k.lathe(x, 0.12, [[0.15, 1.1], [0.2, 1.2], [0.15, 1.3]], 8, 'gold'); k.lathe(x, 0.12, [[0.14, 7.5], [0.22, 7.6], [0.14, 7.7]], 8, 'gold'); });
      k.box(0, 0.1, 14.8, 0.4, 4.7, 5.2, 'blackstone', { plain: true, under: true }); k.box(0, 0.1, 14.8, 0.4, 8.3, 8.7, 'blackstone', { plain: true, under: true }); for (i = 0; i <= 14; i++) { a = PI * i / 14; P.push([-Math.cos(a) * 4.35, 5.25 + Math.sin(a) * 2.9, 0.16]); } k.tube(P, 0.11, 6, 'blackstone'); k.tube(P.map(function (p) { return [p[0] * 0.965, p[1] - 0.1, 0.25]; }), 0.04, 4, 'gold');
      [-1, 1].forEach(function (q) { V.loop(k, q * 5.95, 6.75, 1.05, 0.12, 0.16, 'blackstone', 16); V.loop(k, q * 3.85, 7.65, 0.42, 0.07, 0.18, 'gold', 12); V.loop(k, q * 3.1, 7.95, 0.22, 0.05, 0.18, 'gold', 10); V.loop(k, q * 5.95, 6.75, 0.3, 0.05, 0.18, 'gold', 10); }); [4.72, 5.14].forEach(function (y) { k.box(0, 0.32, 14.6, 0.05, y, y + 0.05, 'gold', { plain: true }); });
      E.doors(k, 0, 2.3, 3, 'door', 0.12); [-1.35, 1.35].forEach(function (x) { k.box(x, 0.2, 0.22, 0.4, 0, 3.4, 'blackstone', { plain: true }); }); k.box(0, 0.25, 3.2, 0.5, 3.2, 3.6, 'blackstone', { plain: true, under: true }); k.pediment(0, 3.6, 0.3, 3.2, 0.8, 0.15, 'blackstone'); E.doors(k, 5.95, 1.8, 3, 'door', 0.12); V.sign(k, -2.4, 2.4, 8.78, 9.32, 0.36, 'blackstone', 'BOOKS & PRINTS', 'gold', { h: 0.3 });
      // brackets and the carved balcony on the fourth floor, panels with heads between its windows, gables over the outer ones
      [-4.65, -1.52, 1.52, 4.65].forEach(function (x) { V.slab(k, x - 0.22, x + 0.22, 12.4, 13.7, 0.6, 'limeP', { under: true }); V.slab(k, x - 0.3, x + 0.3, 14.6, 17.2, 0.16, 'limeP'); V.disc(k, x, 16, 0.24, 0.2, 'marbleP', 10); }); V.slab(k, -5, 5, 13.7, 13.95, 0.95, 'limeP', { under: true }); k.balustrade(-4.9, 4.9, 0.8, 13.95, 0.85, 'limeP'); [-6.25, 6.25].forEach(function (x) { k.pediment(x, 17.1, 0.25, 2.2, 0.6, 0.15, 'limeP'); V.slab(k, x - 1, x + 1, 14.1, 14.3, 0.25, 'limeP', { under: true }); });
      [-4.6, -1.52, 1.52, 4.6].forEach(function (x) { V.slab(k, x - 0.4, x + 0.4, 18, 29, 0.14, 'limeP'); k.lathe(x, 0.2, [[0.05, 34.1], [0.2, 34.3], [0.18, 36], [0.3, 36.4]], 6, 'limeP'); }); V.slab(k, -5.1, 5.1, 29, 29.7, 0.3, 'limeP', { under: true }); [21.4, 25.2].forEach(function (y) { [-3.05, 0, 3.05].forEach(function (x) { V.slab(k, x - 1, x + 1, y, y + 1, -0.2, 'blackstone', { z0: -0.38 }); V.disc(k, x, y + 0.5, 0.26, -0.17, 'gold', 8); }); });
      [-3.05, 0, 3.05].forEach(function (x) { V.ring(k, x, 31.8, 2.1, 0.22, 0.12, 'limeP', { n: 8, inner: false, key: true }); [-0.38, 0.38].forEach(function (d) { k.lathe(x + d, 0.02, [[0.1, 34.3], [0.08, 36.7]], 6, 'limeP'); }); }); [-6.25, 6.25].forEach(function (x) { for (i = 0; i < 4; i++) { V.slab(k, x - 0.95, x + 0.95, 18.3 + i * 4, 18.55 + i * 4, 0.2, 'limeP', { under: true }); jambs(k, x, 18.55 + i * 4, 21.1 + i * 4, 1.4, 'limeP'); } }); for (i = 0; i < 18; i++) V.slab(k, -7.95 + i * 0.93 - 0.14, -7.95 + i * 0.93 + 0.14, 37, 37.7, 1, 'limeP', { under: true, top: false });
    }
  });

  // ------------------------------------------------------------------ the department store by the cathedral (1924): "Ansel & Vane"
  S('saks', { kind: 1, bay: 4.05, fh: 4.4, w: 2.5, h: 3, sill: 0.8, n: 2, mw: 0.3, dep: 0.4, px: 1, py: 3, tex: 'brickbuff', wall: '#a9977f', mu: '#45413a', bl: 0.25, e: 0 }); S('saksL', { tex: 'stone', wall: '#b8ad97', fh: 5.4, h: 3.9 }, 'saks'); S('saksT', { w: 1.7, n: 1, px: 2 }, 'saks'); S('saksM', { w: 1.7, h: 1.6, sill: 0.7, fh: 3, py: 1, tex: 'stone', wall: '#aca08a', jw: 1.35, jh: 0.75, bl: 0 }, 'saks'); S('saksB', { e: 2, w: 1.75, n: 1, px: 2 }, 'saks'); S('storeW', { kind: 1, bay: 4.4, fh: 4.4, w: 4.1, h: 3.9, sill: 0.3, n: 1, dep: 0.25, px: 1, py: 1, fr: 0.07, tex: 'stucco', wall: '#6d5a38', mu: '#8a7244', metal: 0.6, bl: 0, e: 0, lit: 2.6, f0: 0.06 });
  S('signG', { kind: 4, sp: '#b9923f', wall: '#ffcf7d', tex: 'stucco', glow: 1.6, grit: 0 });
  var SAK = [['w', 598.3, -364.65, 28.15, 14], ['s', 629.8, -333.8, 28.9, 14], ['n', 629.8, -395.5, 28.9, 14]];
  L.add('saks', {
    x: 629, z: -364, near: 210, local: true, cut: [[634.3, -360, 3]],
    shell: function (k) {
      var T = D.saks, P = L.wound(T[0][2]), V = RP.Villages; k.flood = ['#ffe4b8', 0.8, 0.35, 5, 42];
      // a stone ground floor with small windows over the show windows; two floors between flat fluted pilasters; three of brick; one under the balustrade
      SAK.forEach(function (f) { E.front(k, f[0], f[1], f[2]); var w = f[3], n = f[4], i; bays(k, -w, w, 0, 5.8, 'limeP', n); bays(k, -w, w, 5.8, 9, 'saksM', n); bays(k, -w, w, 9, 20.2, 'saksL', n, 2); bays(k, -w, w, 20.2, 33.4, 'saks', n, 3); bays(k, -w, w, 33.4, 38, 'saksT', n); for (i = 0; i <= n; i++) { var x = Math.max(-w + 0.4, Math.min(w - 0.4, -w + i * 2 * w / n)); V.slab(k, x - 0.4, x + 0.4, 9.6, 19, 0.3, 'limeF', { top: false }); } }); k.at();
      [[600.9, -333.8, 598.3, -336.5], [598.3, -392.8, 600.9, -395.5]].forEach(function (c) { k.wall(c[0], c[1], c[2], c[3], 0, 9, 'limeP'); k.wall(c[0], c[1], c[2], c[3], 9, 38, 'saksT', { n: 1, fl: 6, e: 0 }); }); k.prism(P, 0, 38, 'limeP', { each: function (i, x0, z0, x1, z1) { return Math.max(x0, x1) < 602 || Math.abs(z0 - z1) < 0.1 && (z0 < -395 || z0 > -334) ? false : null; } }); k.prism(P, 38, 39.6, 'limeP'); k.cap(P, 39.6, 'gravel');
      k.cornice(P, 8.7, [[0, 0], [0.3, 0.2], [0.4, 0.7], [0, 0.9]], 'limeP'); k.cornice(P, 19, [[0, 0], [0.35, 0.1], [0.35, 0.8], [0.7, 1], [0.7, 1.4], [0, 1.5]], 'limeP'); k.cornice(P, 33.1, [[0, 0], [0.25, 0.1], [0.25, 0.4], [0, 0.5]], 'limeP'); k.cornice(P, 37.8, [[0, 0], [0.4, 0.3], [1, 0.9], [1.1, 1.5], [0, 1.8]], 'limeP'); k.flood = null; E.stack(k, T.slice(1), 'saksB', { par: 'limeP' }); E.solid(k, T);
    },
    detail: [function (k) {
      E.front(k, 'w', 598.3, -364.65); var V = RP.Villages, i; every(-28.15, 28.15, 14, function (x, i) { if (i === 4 || i === 9) { E.doors(k, x, 3.2, 3.2, 'door', 0.12); E.pane(k, x - 1.6, x + 1.6, 3.3, 5.4, 0.11, 'walGr'); V.slab(k, x - 2, x - 1.65, 0, 5.7, 0.35, 'brass'); V.slab(k, x + 1.65, x + 2, 0, 5.7, 0.35, 'brass'); V.slab(k, x - 2.1, x + 2.1, 5.6, 6, 0.6, 'limeP', { under: true }); E.canopy(k, x, 4, 2, 4.5, 'brass', { t: 0.35 }); } else E.display(k, x, 3.4, 0.7, 4.4, i + 20, 'brzF'); }); V.slab(k, -28, 28, 4.9, 5.3, 0.25, 'brass', { under: true });
      // the flags over the ground floor: every other one the country's, the others the house's blue and gold
      for (i = 0; i < 10; i++) E.flag(k, -22.7 + i * 5.05, 12.8, 0.4, 6.4, i & 1 ? ['clothB', 'clothY', 'clothB'] : 'us', { tilt: 0.85 }); k.box(0, 0.42, 11, 0.14, 7.3, 8.6, 'blackstone', { plain: true }); k.at(598.3, -364.65, -PI / 2, 7.5); E.text(k, 'ANSEL & VANE', 0, 0, 0.52, 0.85, 'signG', { t: 0.17 });
      E.front(k, 'w', 598.3, -364.65); farRail(k, -28, 28, 0.35, 39.6, 1, 'limeP'); every(-28.15, 28.15, 14, function (x) { V.slab(k, x - 1.5, x + 1.5, 14.2, 14.7, 0.4, 'limeP', { under: true }); V.slab(k, x - 1.5, x + 1.5, 24.1, 24.7, 0.14, 'limeP', { under: true }); jambs(k, x, 21, 24.1, 2.5, 'limeP'); V.slab(k, x - 1.15, x + 1.15, 37.2, 37.5, 0.25, 'limeP', { under: true }); }); for (i = 1; i < 14; i++) V.disc(k, -28.15 + i * 4.02, 35.8, 0.62, 0.1, 'limeP', 14);
    }, function (k) { var V = RP.Villages; SAK.slice(1).forEach(function (f) { E.front(k, f[0], f[1], f[2]); every(-28.9, 28.9, 14, function (x, i) { var at = f[0] === 's' ? 13 - i : i; if (i === (f[0] === 's' ? 7 : 6)) { E.doors(k, x, 3.2, 3.2, 'door', 0.12); E.canopy(k, x, 4, 2, 4.5, 'brass', { t: 0.35 }); } else E.pane(k, x - 1.7, x + 1.7, 0.5, 4.6, 0.08, 'storeW'); void at; V.slab(k, x - 1.5, x + 1.5, 14.2, 14.7, 0.4, 'limeP', { under: true }); V.slab(k, x - 1.5, x + 1.5, 24.1, 24.7, 0.14, 'limeP', { under: true }); }); farRail(k, -28.8, 28.8, 0.35, 39.6, 1, 'limeP'); }); }]
  });

  // ------------------------------------------------------------------ Olympic Tower (1975); the jeweller's mansion (1905)
  S('oly', { kind: 1, bay: 1.45, fh: 3.5, w: 1.41, h: 3.1, sill: 0.3, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#3d3029', mu: '#352a24', gl: '#b08e6c', f0: 0.24, bl: 0.08, e: 0, metal: 0.4, rough: 0.3, grit: 0.12, lit: 0.8 });
  L.add('olympic', { x: 630, z: -515, near: 170, high: 60, cut: [[628.3, -508.7, 3]], shell: function (k) { var T = D.olympic; E.stack(k, T, function (a, b) { return a < 1 ? ['oly', { b: 6 }] : a > 180 ? 'seaP' : 'oly'; }, { par: 'seaP', ph: 0.6 }); k.prism(L.grow(L.wound(T[0][2]), 0.05), 0, 6, 'storeW', { fl: 1 }); E.solid(k, T, 170); }, detail: function (k) { E.front(k, 's', 625, -493.2); E.canopy(k, 0, 6, 2.6, 4, 'brass', { t: 0.4 }); E.doors(k, 0, 4.4, 3.2, 'glassDoor', 0.12); E.front(k, 'w', 598.3, -510); [-10, 0, 10].forEach(function (x) { E.flag(k, x, 9, 0.3, 5, ['clothK', 'clothY', 'clothK']); }); } });
  S('man', { kind: 1, bay: 3.35, fh: 5, w: 1.45, h: 3.1, sill: 0.9, n: 1, dep: 0.4, px: 2, py: 3, tex: 'stone', wall: '#c8bea9', mu: '#4b463e', bl: 0.2, e: 1.2 }); S('manR', { jh: 0.55, jw: 0 }, 'limeP');
  L.add('fifth651', {   // (after its landmark report: three floors with framed windows, those of the second between columns on low balusters; toward 52nd four pilasters on a balcony with a low gable; the attic's windows in the frieze; a balustrade)
    x: 620, z: -545, near: 170, local: true, cut: [[624.8, -540.6, 3]],
    shell: function (k) {
      var A = R(598.5, -554.2, 615.5, -538.6), B = R(615.5, -554.2, 638.5, -540.5), i; k.flood = ['#ffe7c4', 0.8, 0.5, 0, 24]; [A, B].forEach(function (P) { k.prism(P, 0, 5.4, 'manR'); k.prism(P, 5.4, 20.4, 'man', { fl: 3 }); k.prism(P, 20.4, 23.2, 'limeP'); k.cap(P, 23.2, 'gravel'); k.cornice(P, 5, [[0, 0], [0.25, 0.1], [0.25, 0.5], [0, 0.6]], 'limeP'); k.cornice(P, 19.7, [[0, 0], [0.22, 0.1], [0.22, 0.4], [0, 0.5]], 'limeP'); k.cornice(P, 22.3, [[0, 0], [0.3, 0.25], [0.9, 0.6], [1, 1.1], [-0.2, 1.3]], 'limeP'); });
      k.prism(R(601, -552, 636, -542), 23.2, 26.4, 'copper'); k.cap(R(601, -552, 636, -542), 26.4, 'gravel'); E.front(k, 'n', 610, -554.2); for (i = -1.5; i < 2; i++) { k.box(1.17 + i * 3.65, 0.22, 0.86, 0.44, 11, 19.8, 'limeP', { plain: true }); k.box(1.17 + i * 3.65, 0.3, 1.12, 0.6, 19.8, 20.4, 'limeP', { plain: true, under: true }); } k.pediment(1.17, 23.5, 0.95, 13.2, 1.9, 0.2, 'limeP'); k.at(); k.flood = null; E.solid(k, D.fifth651);
    },
    detail: [function (k) {
      [['n', 612, -554.2, [-21, -16.8, -12.6, -8.4, 0, 4.2, 8.4, 11.6]], ['w', 598.5, -546.4, [-5.2, 0, 5.2]]].forEach(function (f, q) { E.front(k, f[0], f[1], f[2]); f[3].forEach(function (x, i) { E.pane(k, x - 1.35, x + 1.35, 0.6, 4.3, 0.08, 'storeW'); E.awning(k, x, 2.9, 3.4, 1.1, 'clothR'); }); if (!q) { E.doors(k, -4.2, 2.6, 3.4, 'door', 0.1); E.canopy(k, -4.2, 3.4, 1.6, 4.2, 'brass', { t: 0.3 }); } [-6, 6].forEach(function (x) { E.flag(k, q ? x : x + 2, 13, 0.4, 4.6, ['clothR', 'clothR', 'clothR']); }); });
      E.clockpost(k, 0, 0, 0, 'brass', 0.01);
    }, function (k) {
      // [side, x, z, from, to, how many windows across]
      var V = RP.Villages; [['n', 610, -554.2, -4.3, 10.3, 4, 1], ['n', 610, -554.2, -27.3, -6.7, 6, 0], ['w', 598.5, -546.4, -6.6, 6.6, 4, 0]].forEach(function (f) {
        E.front(k, f[0], f[1], f[2]); every(f[3], f[4], f[5], function (x, i) {
          var mid = f[6] && i < 3, y = 6.3, w = 1.5; if (mid) x += 0; [-1, 1].forEach(function (s) { k.lathe(x + s * 1.02, 0.24, [[0.17, y - 0.1], [0.13, y + 0.1], [0.12, y + 2.9], [0.19, y + 3.1]], 7, 'limeP'); }); V.slab(k, x - 1.3, x + 1.3, y - 0.85, y - 0.72, 0.4, 'limeP', { under: true }); for (var b = -3; b < 4; b++) k.lathe(x + b * 0.33, 0.3, [[0.05, y - 0.72], [0.09, y - 0.5], [0.04, y - 0.2]], 5, 'limeP'); V.slab(k, x - 1.3, x + 1.3, y - 0.2, y - 0.08, 0.42, 'limeP', { under: true }); hood(k, x, y + 3.1, w + 0.5, 'limeP', 0.46);
          [11.3, 16.3].forEach(function (y, j) { jambs(k, x, y, y + 3.1, w, 'limeP'); V.slab(k, x - 1.1, x + 1.1, y - 0.22, y, 0.28, 'limeP', { under: true }); if (!j) hood(k, x, y + 3.05, w, 'limeP', 0.36); else { V.slab(k, x - 1, x + 1, y + 3.1, y + 3.35, 0.16, 'limeP', { under: true }); k.box(x, 0.13, 0.34, 0.26, y + 2.9, y + 3.45, 'limeP', { plain: true }); } });
          E.pane(k, x - 0.62, x + 0.62, 20.75, 21.9, 0.03, 'blackstone'); V.slab(k, x - 0.82, x + 0.82, 20.5, 20.75, 0.12, 'limeP'); jambs(k, x, 20.75, 21.95, 1.24, 'limeP'); V.slab(k, x - 0.03, x + 0.03, 20.75, 21.9, 0.06, 'limeP', { top: false }); [-1, 1].forEach(function (s) { V.disc(k, x + s * 1.38, 21.3, 0.3, 0.12, 'limeP', 8); });
        }); farRail(k, f[3] - 1, f[4] + 1, 0.75, 23.6, 0.9, 'limeP');
      });
      // the carved balcony on its brackets
      E.front(k, 'n', 610, -554.2); V.slab(k, -5.2, 7.55, 10.55, 10.85, 1.25, 'limeP', { under: true }); k.balustrade(-5.1, 7.45, 1.1, 10.85, 0.9, 'limeP'); for (var i = -1.5; i < 2; i++) [-0.28, 0.28].forEach(function (d) { k.box(1.17 + i * 3.65 + d, 0.5, 0.24, 1, 9.6, 10.55, 'limeP', { plain: true, under: true }); }); E.front(k, 'w', 598.5, -546.4); k.balustrade(-7, 7, 0.3, 5.6, 0.75, 'limeP');
    }]
  });

  // ------------------------------------------------------------------ the Villard Houses (1884) round their court, and the hotel's dark tower (1980)
  S('vil', { kind: 1, bay: 3.9, fh: 5.6, w: 1.35, h: 3, sill: 1.2, n: 1, dep: 0.35, px: 1, py: 2, tex: 'stone', wall: '#7f6350', mu: '#3c3029', jw: 1.3, jh: 0.62, bl: 0.2, e: 1.6 }); S('vilP', { kind: 0, jw: 0, jh: 0 }, 'vil'); S('vilT', { kind: 1, bay: 1.6, fh: 3.1, w: 1.52, h: 1.85, sill: 0.9, n: 1, dep: 0.04, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#40362f', mu: '#564a40', gl: '#ab9076', f0: 0.15, bl: 0.25, e: 0.3, metal: 0.4, rough: 0.4, grit: 0.2, lit: 1.1 });
  L.add('villard', {
    x: 784, z: -444, near: 190, local: true, cut: [[791.5, -444.7, 3]],
    shell: function (k) {
      var U = [750.3, -474.5, 780.9, -474.5, 780.9, -414.1, 750.3, -414.1, 750.3, -431.9, 772.9, -431.9, 772.9, -456.3, 750.3, -456.3]; k.flood = ['#ffd9a4', 0.7, 0.3, 0, 24]; k.prism(U, 0, 21, 'vil', { fl: 4, t: 1.2 }); k.cap(L.wound(U), 21, 'slate'); k.cornice(L.wound(U), 5.6, [[0, 0], [0.25, 0.1], [0.25, 0.5], [0, 0.6]], 'vilP'); k.cornice(L.wound(U), 20, [[0, 0], [0.4, 0.3], [1.1, 0.7], [1.2, 1.3], [-0.4, 1.7]], 'vilP');
      [[-474.5, -456.3], [-431.9, -414.1]].forEach(function (z) { var m = (z[0] + z[1]) / 2; k.at(761.5, m, 0); k.gable(-11, 19, -8.8, 8.8, 21.4, 25.6, 'slate', 'vilP'); }); k.at(); k.flood = null; var B = R(780.9, -474.5, 811.5, -414.1); k.prism(B, 0, 30, 'vilT', { sides: [0, 1, 2] }); k.cap(B, 30, 'gravel'); var A = [780.9, -474.5, 801.6, -474.5, 801.6, -414.1, 780.9, -414.1]; k.prism(A, 21, 161.2, 'vilT'); k.cap(A, 161.2, 'gravel'); k.parapet(A, 161.2, 5, 'seaP'); k.box(792, -444, 14, 34, 161.2, 168, 'seaP', { plain: true }); k.box(796.6, -444.5, 10, 21, 161.2, 180, 'seaP', { plain: true }); E.solid(k, D.villard, 160);
    },
    detail: [function (k) {
      // a stone frame round every window: a shelf over the first floor's, round heads in square panels on the second's, pairs of little arches at the top
      var V = RP.Villages, W = 1.4; [['w', 750.3, -465.4, 18.2, 4], ['w', 750.3, -423, 17.8, 4], ['w', 772.9, -444.1, 24.4, 5], ['s', 761.6, -456.3, 22.6, 5], ['n', 761.6, -431.9, 22.6, 5], ['n', 765.6, -474.5, 30.6, 7], ['s', 765.6, -414.1, 30.6, 7]].forEach(function (f, q) {
        E.front(k, f[0], f[1], f[2]); every(1.6 - f[3] / 2, f[3] / 2 - 1.6, f[4], function (x) { for (var i = q === 2 ? 1 : 0; i < 4; i++) { var y = i * 4.95 + 1.06, t = y + 2.65; jambs(k, x, y, t, W, 'vilP'); V.slab(k, x - 1.02, x + 1.02, y - 0.24, y, 0.26, 'vilP', { under: true }); if (i === 1) hood(k, x, t, W, 'vilP', 0.42); else V.slab(k, x - 1, x + 1, t, t + 0.26, 0.16, 'vilP', { under: true }); if (i === 2) V.ring(k, x, t - 0.72, 0.7, 0.13, 0.07, 'vilP', { n: 8, inner: false, key: true }); if (i === 3) V.slab(k, x - 0.07, x + 0.07, y, t, 0.06, 'vilP', { top: false }); } });
      });
    }, function (k) {
      E.front(k, 'w', 772.9, -444.1); k.face(-11.8, 0, 11.8, 0, 0, [0, 0, 23.6, 0, 23.6, 6.4, 0, 6.4], [2.6, 7.2, 11.8, 16.4, 21].map(function (u) { return k.arch(u, 0, 3.1, 3, 10); }), 'vilP', { off: 1.4, deep: 0, noFoot: true }); [-9.2, -4.6, 0, 4.6, 9.2].forEach(function (x) { E.pane(k, x - 1.55, x + 1.55, 0.05, 4.6, 0.09, 'lobby'); }); E.doors(k, 0, 3, 3, 'door', 0.12);
      // the court: gates, lamps on their arches, a mosaic of paving, clipped trees
      k.box(0, 12.4, 23.4, 21, 0.15, 0.2, 'pave', { plain: true }); [[7.4, 7, 'vilP'], [7, 5.2, 'travert'], [5.2, 4.7, 'blackstone'], [4.7, 2.4, 'vilP'], [2.4, 2, 'blackstone'], [2, 0, 'travert']].forEach(function (c, i) { k.lathe(0, 12, [[c[0], 0.212], [c[1], 0.214]], 32, c[2]); }); for (var g = 0; g < 16; g++) { var ga = g * PI / 8, gp = function (a, r) { return [Math.cos(a) * r, 0.222, 12 + Math.sin(a) * r]; }; k.poly([gp(ga - 0.09, 5.2), gp(ga, 6.9), gp(ga + 0.09, 5.2)], 'vilP', { n: [0, 1, 0] }); k.poly([gp(ga - 0.16, 2.4), gp(ga, 4.6), gp(ga + 0.16, 2.4)], 'travert', { n: [0, 1, 0] }); } [-11.2, -3.6, 3.6, 11.2].forEach(function (x) { k.box(x, 22.4, 1, 1, 0, 3.6, 'vilP', { plain: true }); k.lathe(x, 22.4, [[0.2, 3.6], [0.36, 4.2], [0.26, 4.7], [0, 5]], 8, 'glow'); }); k.tube([[-3.6, 3.8, 22.4], [-2.4, 5.8, 22.4], [0, 6.6, 22.4], [2.4, 5.8, 22.4], [3.6, 3.8, 22.4]], 0.08, 5, 'darkmetal'); k.lathe(0, 22.4, [[0.1, 5.3], [0.34, 5.8], [0.24, 6.4], [0, 6.6]], 8, 'glow'); for (var i = -10.6; i <= 10.6; i += 0.42) if (Math.abs(i) > 3.8) k.box(i, 22.4, 0.05, 0.05, 0.2, 2.6, 'darkmetal', { plain: true }); [-8, 8].forEach(function (x) { [7, 16].forEach(function (z) { E.planter(k, x, z, 1.5, 1.5, 0.8, 'vilP'); k.lathe(x, z, [[0.12, 0.8], [0.1, 1.9], [0.8, 2], [0.95, 2.6], [0.6, 3.3], [0, 3.5]], 8, 'hedge'); }); });
    }]
  });

  // ------------------------------------------------------------------ the Look Building (1950): white bands round the corners
  S('look', { kind: 1, bay: 1.42, fh: 3.28, w: 1.42, h: 1.55, sill: 0.95, n: 1, mw: 0.09, dep: 0.12, px: 1, py: 1, fr: 0.05, tex: 'brickbuff', wall: '#d3cfc4', mu: '#77797a', bl: 0.35, e: 0, grit: 0.5 }); S('lookP', { kind: 0 }, 'look');
  L.add('madison488', { x: 708, z: -519, near: 170, local: true, high: 40, cut: [[710.2, -519.8, 3]], shell: function (k) { var T = D.madison488.map(function (t) { return [t[0], t[1], E.round(t[2], 4, 4, function (x) { return x > 690; })]; }); E.stack(k, T, function (a, b) { return a < 1 ? ['look', { b: 6 }] : a > 74 ? 'lookP' : 'look'; }, { par: 'lookP' }); k.prism(L.grow(T[0][2], 0.05), 0, 6, 'storeW', { fl: 1, plain: false }); k.cornice(T[0][2], 5.8, [[0, 0], [0.7, 0], [0.7, 0.4], [0, 0.4]], 'bandS'); E.solid(k, D.madison488); }, detail: function (k) { E.front(k, 'e', 726.1, -523); E.doors(k, 0, 5, 3.2, 'glassDoor', 0.12); E.canopy(k, 0, 7, 2, 4.2, 'chrome', { t: 0.3 }); } });

  // ------------------------------------------------------------------ St Regis (1904): two floors of rusticated arches, a balcony all along, balconied windows, three floors of roof
  S('reg', { kind: 1, bay: 3.8, fh: 4.6, w: 1.45, h: 3, sill: 0.7, n: 1, dep: 0.4, px: 2, py: 2, tex: 'stone', wall: '#c5bba7', mu: '#4b463e', bl: 0.35, e: 0, jw: 0, jh: 0.76 }); S('regA', { kind: 5, w: 2.5, h: 5, sill: 0.4, fh: 6.8, px: 3, py: 3, lit: 1.8 }, 'reg'); S('regM', { jh: 0, fh: 4.4 }, 'reg'); S('regT', { h: 6.6, fh: 9.4, sill: 1.1, py: 4, jh: 0 }, 'reg'); S('regP', { kind: 0, jh: 0 }, 'reg');
  var REG = [['w', 597.8, -783.05, 9.55, 5], ['n', 635.8, -792.6, 38, 20], ['s', 658.7, -773.5, 15.1, 8]];
  L.add('stRegis', {
    x: 638, z: -779, near: 180, local: true, cut: [[630.5, -779.6, 3]],
    shell: function (k) {
      var A = R(597.8, -792.6, 673.8, -773.5), V = RP.Villages; k.flood = ['#ffe2b4', 0.8, 0.45, 0, 88];
      REG.forEach(function (f) { E.front(k, f[0], f[1], f[2]); var w = f[3], n = f[4]; bays(k, -w, w, 0, 7.4, 'regA', n); bays(k, -w, w, 7.4, 12.6, 'reg', n); bays(k, -w, w, 13.4, 27.2, 'reg', n, 3); bays(k, -w, w, 27.2, 62.4, 'regM', n, 8); bays(k, -w, w, 62.4, 67.6, 'reg', n); }); k.at();
      k.wall(673.8, -792.6, 673.8, -773.5, 0, 67.6, 'regM'); k.wall(643.6, -773.5, 597.8, -773.5, 14, 67.6, 'regP'); k.cap(A, 67.6, 'gravel'); k.prism(R(631.2, -775, 643.7, -761.8), 0, 80, 'brL'); k.cap(R(631.2, -775, 643.7, -761.8), 80, 'gravel'); k.prism(R(597.8, -773.5, 612.8, -769.9), 0, 67.6, 'regP', { sides: [1, 2, 3] }); k.cap(R(597.8, -773.5, 612.8, -769.9), 67.6, 'gravel'); k.prism(R(612.8, -774, 631.2, -769.9), 0, 60, 'regM', { sides: [1, 2] });
      k.cornice(A, 12.6, [[0, 0], [0.3, 0.1], [1.1, 0.4], [1.2, 0.9], [0, 0.95]], 'limeP'); k.cornice(A, 61.8, [[0, 0], [0.5, 0.2], [0.8, 0.7], [0, 0.9]], 'limeP'); k.cornice(A, 66.6, [[0, 0], [0.5, 0.4], [1.4, 0.8], [1.5, 1.5], [0, 1.7]], 'limeP');
      // the roof: two floors of tall windows behind the balustrade, then slate and copper with round and gabled dormers
      var B = L.grow(A, -1.2); k.prism(B, 67.6, 78.2, 'regT', { fl: 1, n: 5 }); k.cornice(B, 77.4, [[0, 0], [0.4, 0.3], [0.6, 0.9], [0, 1.1]], 'walCu'); k.loft([[78.2, -1.2], [82, -1.7], [85.6, -3.2], [87.2, -4.8]].map(function (c) { var g = L.grow(A, c[1]); return [0, 1, 2, 3].map(function (i) { return [g[i * 2], c[0], g[i * 2 + 1]]; }); }), 'slate', { flat: true, close: true, flip: true }); k.cap(L.grow(A, -4.8), 87.2, 'walCu'); k.cornice(L.grow(A, -4.8), 86.9, [[0, 0], [0.4, 0.1], [0.4, 0.6], [0, 0.7]], 'walCu'); k.box(644, -778, 12, 7, 87.2, 96, 'brL', { plain: true });
      REG.slice(0, 2).forEach(function (f) { E.front(k, f[0], f[1], f[2]); every(-f[3], f[3], f[4], function (x, i) { var end = !i || i === f[4] - 1; if (end) { k.box(x, -1.9, 2.5, 1.8, 78.4, 82.6, 'walCu', { plain: true }); k.pediment(x, 82.6, -1, 2.7, 0.9, 0.1, 'walCu'); E.disc(k, x, 80.8, -0.96, 0.75, 'sash'); } else { k.box(x, -2.1, 1.7, 1.8, 78.6, 81.8, 'walCu', { plain: true }); k.pediment(x, 81.8, -1.2, 1.9, 0.7, 0.1, 'walCu'); E.pane(k, x - 0.55, x + 0.55, 79, 81.4, -1.17, 'winBig'); } }); }); k.at(); k.flood = null; void V; k.solid(637.5, -767, 6.2, 6, 0, 80); E.solid(k, [[0, 80, R(597.8, -792.6, 673.8, -769.9)]]);
    },
    detail: [function (k) {
      // Fifth Avenue: brackets and garlands, balconies floor by floor, balustrades, pediments on the roof's windows
      var V = RP.Villages; [REG[0]].concat([['n', 616.8, -792.6, 19, 10]]).forEach(function (f, q) { E.front(k, f[0], f[1], f[2]); var w = f[3], n = f[4], b = 2 * w / n, i; farRail(k, -w, w, 1.05, 13.5, 0.95, 'limeP'); for (i = 0; i <= n; i++) { var X = Math.max(-w + 0.4, Math.min(w - 0.4, -w + i * b)); V.slab(k, X - 0.28, X + 0.28, 10.9, 12.8, 0.7, 'limeP', { under: true }); if (!q || i % 2 === 0) { V.disc(k, X, 25.3, 0.42, 0.24, 'limeP', 10); [[24.2, 0.3], [22.6, 0.24], [21, 0.32], [19.4, 0.2], [18.2, 0.12]].forEach(function (g) { V.slab(k, X - g[1], X + g[1], g[0] - 0.75, g[0] + 0.7, 0.05 + g[1] * 0.5, 'limeP', { under: true }); }); } }
        every(-w, w, n, function (x, i) { hood(k, x, 21.7, 1.45, 'limeP', 0.4); rail(k, x - 1.15, x + 1.15, 18.5, 0.5, 'limeP'); rail(k, x - 1.25, x + 1.25, 23.1, 0.75, 'limeP'); [27.9, 32.3, 36.7, 41.1, 45.5, 49.9, 54.3].forEach(function (y, j) { if (q && j % 2) { V.slab(k, x - 1, x + 1, y - 0.2, y, 0.32, 'limeP', { under: true }); return; } rail(k, x - 1, x + 1, y, 0.42, 'limeP'); }); k.pediment(x, 76, -1.15, 2.3, 0.8, 0.25, 'limeP'); }); });
    }, function (k) {
      E.front(k, 'n', 654.8, -792.6); var V = RP.Villages; farRail(k, -19, 19, 1.05, 13.5, 0.95, 'limeP'); every(-19, 19, 10, function (x) { rail(k, x - 1.25, x + 1.25, 23.1, 0.75, 'limeP'); [27.9, 32.3, 36.7, 41.1, 45.5, 49.9, 54.3].forEach(function (y) { V.slab(k, x - 1, x + 1, y - 0.2, y, 0.32, 'limeP', { under: true }); }); k.pediment(x, 76, -1.15, 2.3, 0.8, 0.25, 'limeP'); V.slab(k, x - 0.28, x + 0.28, 10.9, 12.8, 0.7, 'limeP', { under: true }); });
      E.front(k, 'w', 597.8, -783.05); farRail(k, -9.5, 9.5, 1.2, 68.2, 0.9, 'limeP'); E.front(k, 'n', 635.8, -792.6); farRail(k, -38, 38, 1.2, 68.2, 0.9, 'limeP');
    }, function (k) {
      E.front(k, 'n', 629.8, -792.6); portal(k, 0, 3.4, 4.4, 8, 7.2, 'limeP', { arch: true }); k.loft([-3, -1.5, 0, 1.5, 3].map(function (x) { var y = 4.6 + (1 - x * x / 9) * 0.8; return [[x, y + 0.5, 0.7], [x, y, 4.6]]; }), 'brass', { flat: true }); k.loft([-3, -1.5, 0, 1.5, 3].map(function (x) { var y = 4.55 + (1 - x * x / 9) * 0.8; return [[x, y + 0.5, 0.7], [x, y, 4.6]]; }), 'glow', { flat: true, flip: true }); [-2.9, 2.9].forEach(function (x) { k.tube([[x, 0.1, 4.5], [x, 4.7, 4.5]], 0.06, 6, 'brass'); }); k.box(0, 2.6, 3, 5.2, 0.15, 0.2, 'clothR', { plain: true });
      k.lathe(5.4, 3.6, [[0.65, 0.15], [0.7, 0.4], [0.62, 0.6], [0.62, 2.2], [0.9, 2.3], [0.7, 2.8], [0.2, 3.1], [0.05, 3.5], [0, 3.6]], 12, 'brass'); [-9, 9].forEach(function (x) { E.flag(k, x, 9, 0.4, 5, x < 0 ? 'us' : ['clothR', 'clothY', 'clothR']); }); E.front(k, 'w', 597.8, -783.05); every(-9.55, 9.55, 5, function (x) { E.awning(k, x, 2.6, 3.6, 1.1, 'clothR'); });
    }]
  });

  // ------------------------------------------------------------------ 550 Madison (1984): the pink cupboard with the broken pediment
  S('pink', { kind: 1, bay: 2.55, fh: 4.0, w: 1.35, h: 2.35, sill: 0.85, n: 1, dep: 0.4, px: 1, py: 1, tex: 'stone', wall: '#b89a88', mu: '#4b4642', jw: 1.27, jh: 0.8, bl: 0.35, e: 1.4, rough: 0.6 }); S('pinkT', { span: 1, w: 1.5, sp: '#7e6a60', jw: 0 }, 'pink'); S('pinkP', { kind: 0 }, 'pink'); S('pinkS', { jw: 0, jh: 0 }, 'pinkP');
  L.add('madison550', {
    x: 710, z: -842, near: 210, local: true, high: 60, cut: [[694.1, -847.2, 3]],
    shell: function (k) {
      var x0 = 695.8, x1 = 726.5, z0 = -872.2, z1 = -811, zm = -841.6, H = 181, i, q; k.prism(R(x0, z0, x1, z1), 31, H, 'pinkT', { t: 3, sides: [1, 3] }); k.wall(x0, z0, x1, z0, 31, H, 'pink', { t: 3 }); k.wall(x1, z1, x0, z1, 31, H, 'pink', { t: 3 }); k.cornice(R(x0, z0, x1, z1), H - 1.6, [[0, 0], [0.4, 0.2], [0.8, 0.9], [0.9, 1.6], [0, 1.8]], 'pinkS');
      // the pediment: two slopes, and the round bite out of the middle that goes right through
      var w = 30.6, h = 16, r = 5.2, O = [0, 0, 2 * w, 0]; O.push(w + r * 0.98, h * (1 - r / w)); for (i = 1; i < 12; i++) { var a = PI * i / 12; O.push(w + Math.cos(a) * r, h * (1 - r / w) + 0.6 - Math.sin(a) * r); } O.push(w - r * 0.98, h * (1 - r / w)); E.front(k, 'e', x1, zm); k.face(-w, 0, w, 0, H, O, [], 'pinkP', { off: 0.1, deep: 0 }); E.front(k, 'w', x0, zm); k.face(-w, 0, w, 0, H, O, [], 'pinkP', { off: 0.1, deep: 0 }); k.at();
      [-1, 1].forEach(function (s) { var a = [zm + s * w, H], b = [zm + s * r, H + h * (1 - r / w)], P = [[x0 - 0.5, a[1], a[0]], [x1 + 0.5, a[1], a[0]], [x1 + 0.5, b[1] + 0.3, b[0]], [x0 - 0.5, b[1] + 0.3, b[0]]]; k.poly(s > 0 ? P : P.slice().reverse(), 'pinkS'); [x0, x1].forEach(function (x) { k.tube([[x, a[1] + 0.3, a[0]], [x, b[1] + 0.5, b[0]]], 0.75, 4, 'pinkS', { turn: PI / 4 }); }); });
      for (i = 0; i < 12; i++) { var a0 = PI * i / 12, a1 = PI * (i + 1) / 12, y = H + h * (1 - r / w) + 0.6; k.quad([x1, y - Math.sin(a0) * r, zm - Math.cos(a0) * r], [x0, y - Math.sin(a0) * r, zm - Math.cos(a0) * r], [x0, y - Math.sin(a1) * r, zm - Math.cos(a1) * r], [x1, y - Math.sin(a1) * r, zm - Math.cos(a1) * r], 'pinkS', { n: [0, Math.sin((a0 + a1) / 2), Math.cos((a0 + a1) / 2)] }); }
      // the foot: an arch 30 m high, tall openings left and right of it
      E.front(k, 'e', x1, zm); var A = [k.arch(30.6, 0, 8.4, 19.6, 16)]; [4.6, 11, 17.4, 43.8, 50.2, 56.6].forEach(function (u) { A.push([u - 2, 0, u + 2, 0, u + 2, 18, u - 2, 18]); }); k.face(-30.6, 0, 30.6, 0, 0, [0, 0, 61.2, 0, 61.2, 31, 0, 31], A, 'pinkP', { deep: 2, fill: 'lobby', noFoot: true }); k.lathe(0, 0, [[0, 0], [0, 0]], 3, 'pinkS'); [-20.5, 20.5].forEach(function (x) { [-7, 0, 7].forEach(function (d) { E.disc(k, x + d, 24.6, 0.05, 1.5, 'blackstone'); }); }); k.at();
      [[0, 2.6], [6.6, 9], [13, 15.4], [19.4, 22.2]].forEach(function (p) { [-1, 1].forEach(function (s) { k.solid(x1 - 1, zm + s * (30.6 - (p[0] + p[1]) / 2), 1, (p[1] - p[0]) / 2, 0, 31); }); });
      k.wall(x0, z0, x1, z0, 0, 31, 'pink', { b: 8 }); k.wall(x1, z1, x0, z1, 0, 31, 'pink', { b: 8 }); var r0 = 687.8, RB = R(r0, z0, x0, z1); k.wall(r0, z0, x0, z0, 0, 31.5, 'pink', { b: 8 }); k.wall(x0, z1, r0, z1, 0, 31.5, 'pink', { b: 8 }); k.wall(r0, z1, r0, z0, 0, 31.5, 'pink', { b: 8 }); k.cap(RB, 31.5, 'gravel'); k.solid((r0 + x0) / 2, zm, (x0 - r0) / 2, 30.6, 0, 31.5);   // its lower back part
      // the garden behind it under its glass roof
      k.at(678, zm, 0); for (i = -3; i < 4; i++) k.tube([[-9, 13, i * 9], [-4, 19.5, i * 9], [4, 19.5, i * 9], [9, 13, i * 9]], 0.25, 5, 'chrome'); [-9, 9].forEach(function (x) { for (i = -3; i < 4; i++) k.tube([[x, 0, i * 9], [x, 13, i * 9]], 0.25, 6, 'chrome'); }); [[9, 13], [4, 19.5], [-4, 19.5], [-9, 13]].forEach(function (p) { k.tube([[p[0], p[1], -27], [p[0], p[1], 27]], 0.16, 5, 'chrome'); }); k.at(); k.box(678.3, zm, 18, 58, 0.1, 0.17, 'pave', { plain: true });
      k.solid((x0 + x1) / 2, zm, (x1 - x0) / 2 - 1, 30.6, 0, H + 8);
    },
    detail: function (k) { var M = RP.M.rng(9), i; for (i = 0; i < 12; i++) { var x = 672 + (i % 3) * 6, z = -864 + Math.floor(i / 3) * 15, h = 5 + M() * 5; E.planter(k, x, z, 3.4, 5, 0.6, 'pinkS'); k.tube([[x, 0.6, z], [x + 0.2, h, z]], [0.14, 0.05], 5, 'soil'); [[0, 1, 1.9], [0.9, 0.8, 1.4], [-0.8, 0.86, 1.3]].forEach(function (c) { k.lathe(x + c[0], z + c[0] * 0.4, [[0, h * c[1] - c[2]], [c[2], h * c[1] - c[2] * 0.2], [c[2] * 0.7, h * c[1] + c[2] * 0.6], [0, h * c[1] + c[2]]], 7, 'hedge'); }); } E.front(k, 'e', 726.5, -841.6); E.doors(k, 0, 7, 3.6, 'glassDoor', -1.9); k.box(0, -1.7, 8.4, 0.5, 3.8, 4.4, 'brass', { plain: true, under: true }); }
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
  S('ful', { kind: 1, bay: 2.5, fh: 3.7, w: 1.35, h: 2, sill: 0.9, n: 1, dep: 0.25, px: 1, py: 2, tex: 'stucco', wall: '#cfcbc0', mu: '#3a3a39', bl: 0.4, e: 0.9, rough: 0.6, grit: 0.7 }); S('fulB', { kind: 1, bay: 5.72, fh: 3.3, w: 4.7, h: 2.5, sill: 0.45, n: 3, wall: '#1f1e1e', mu: '#8a7a55', rough: 0.25, bl: 0, lit: 5 }, 'ful'); S('fulE', { kind: 1, bay: 1.05, fh: 1.3, w: 0.95, h: 1.2, sill: 0.05, n: 1, wall: '#1f1e1e', mu: '#1f1e1e', bl: 0 }, 'ful'); S('fulS', { kind: 0, tex: 'stucco', wall: '#4b3f30', metal: 0.4, rough: 0.45 }, 'ful');
  E.shopRow('fuller', [['s', 773.6, -982.6, 45.8, -1, 0, [-5.8, 0.06]], ['w', 750.6, -993.7, 22.2, -1, 0, [-11, -5.7]]], 'black', { n: [8, 4] });
  L.add('fuller', {
    x: 774, z: -994, near: 180, local: true, cut: [[769, -992.7, 3]],
    shell: function (k) {
      var T = D.fuller; E.stack(k, T, function (a, b) { return a < 1 ? ['ful', { b: 22 }] : a > 134 ? null : 'ful'; }, { par: 'faiB' }); k.prism(L.grow(L.wound(T[0][2]), 0.06), 0, 5, 'fulB', { fl: 1 }); k.prism(L.grow(L.wound(T[0][2]), 0.06), 5, 21.6, 'fulB', { fl: 5, t: 0.4 }); k.cornice(L.wound(T[0][2]), 21.4, [[0, 0], [0.25, 0.1], [0.25, 0.7], [0, 0.8]], 'faiC');
      k.flood = ['#fff0d0', 1, 0.8, 130, 152]; var P = R(761.2, -1004.8, 779.2, -988.2); k.prism(P, 134.6, 141, 'faiB'); k.cap(P, 141, 'gravel'); [['n', 770.2, -1004.8], ['s', 770.2, -988.2], ['w', 761.2, -996.5], ['e', 779.2, -996.5]].forEach(function (f) { E.front(k, f[0], f[1], f[2]); for (var i = -3; i < 4; i++) k.poly([[i * 2.2 - 1.1, 135.2, 0.1], [i * 2.2 + 1.1, 135.2, 0.1], [i * 2.2, 140.2, 0.1]], 'faiC', { n: [0, 0, 1] }); }); k.at(); k.prism(R(763.6, -1002.5, 777.2, -990.8), 141, 148, 'ful'); k.cap(R(763.6, -1002.5, 777.2, -990.8), 148, 'gravel'); k.parapet(R(763.6, -1002.5, 777.2, -990.8), 148, 1, 'faiB'); k.box(769.9, -997, 6.4, 6.4, 148, 151, 'faiB');
      // the tower's two middle bays between broad piers, black bands across them near the top, a sunburst over them
      [['n', 770.2, -1004.8], ['s', 770.2, -988.2], ['w', 761.2, -996.5], ['e', 779.2, -996.5]].forEach(function (f) { E.front(k, f[0], f[1], f[2]); [-3, 3].forEach(function (x) { k.box(x, 0.2, 1, 0.55, 81, 134.6, 'limeP', { plain: true }); for (var i = 0; i < 5; i++) k.box(x, 0.24, 1.04, 0.56, 118 + i * 2.6, 118.3 + i * 2.6 + i * 0.22, 'faiB', { plain: true }); }); k.box(0, 0.1, 5, 0.3, 129.6, 134.4, 'faiB', { plain: true }); for (var i = -4; i < 5; i++) { var a = i * 0.36; k.poly([[Math.sin(a - 0.07) * 0.9, 130 + Math.cos(a) * 0.9, 0.28], [Math.sin(a + 0.07) * 0.9, 130 + Math.cos(a) * 0.9, 0.28], [Math.sin(a + 0.09) * 2.4, 130 + Math.cos(a) * 3.8, 0.28], [Math.sin(a - 0.09) * 2.4, 130 + Math.cos(a) * 3.8, 0.28]], 'faiC', { n: [0, 0, 1] }); } }); k.at(); k.flood = null; E.solid(k, T, 130);
    },
    detail: function (k) {
      // eight bays on 57th, the entrance in the fourth from Madison, four storeys high; on Madison four bays, the entrance in the northernmost
      var V = RP.Villages, m = -2.87, i; E.shopDraw(k, 'fuller', 'blackstone'); E.front(k, 's', 773.6, -982.54);
      k.box(m, 0.25, 5.9, 0.5, 0, 17.5, 'blackstone', { plain: true }); [-1, 1].forEach(function (q) { k.box(m + q * 2.55, 0.45, 0.8, 0.9, 0, 12, 'limeP', { plain: true }); [-0.18, 0.18].forEach(function (o) { k.box(m + q * 2.55 + o, 0.91, 0.1, 0.03, 0.3, 11.2, 'blackstone', { plain: true }); }); k.box(m + q * 2.55, 0.92, 0.8, 0.05, 11.3, 11.9, 'faiB', { plain: true }); });
      E.doors(k, m, 4.2, 3.1, 'door', 0.53); k.box(m, 0.6, 4.3, 0.24, 3.1, 3.7, 'brass', { plain: true, under: true }); for (i = 0; i < 4; i++) k.poly([[-0.4, 3.4], [0, 3.15], [0.4, 3.4], [0, 3.65]].map(function (p) { return [m - 1.6 + i * 1.07 + p[0], p[1], 0.74]; }), 'gold', { n: [0, 0, 1] }); E.pane(k, m - 2.1, m + 2.1, 3.7, 6.2, 0.53, 'walGr'); k.box(m, 0.55, 4.3, 0.2, 6.2, 6.6, 'blackstone', { plain: true, under: true }); E.pane(k, m - 2.1, m + 2.1, 6.6, 11.9, 0.53, 'fulE');
      k.box(m, 0.5, 5.9, 1, 12, 13.2, 'blackstone', { plain: true, under: true }); E.text(k, 'FULLER BUILDING', m, 12.35, 1.03, 0.5, 'limeP');
      // over the name a clock in a six-sided frame before a row of towers, a builder at each side (our own figures)
      [[-2.1, 1.5], [-1.5, 2.3], [-0.8, 2.9], [0.8, 3], [1.5, 2.2], [2.1, 1.6]].forEach(function (p) { k.box(m + p[0], 0.62, 0.55, 0.3, 13.2, 13.2 + p[1], 'limeP', { plain: true }); }); var H = []; for (i = 0; i < 6; i++) H.push([m + Math.cos(i * PI / 3) * 1.15, 14.5 + Math.sin(i * PI / 3) * 1.15, 0.84]); k.poly(H, 'brass', { n: [0, 0, 1] }); E.disc(k, m, 14.5, 0.88, 0.86, 'clockface'); E.hands(k, m, 14.5, 0.91, 0.86); [-1, 1].forEach(function (q) { k.figure(m + q * 1.9, 13.2, 0.95, 2.3, 'limeP', { arm: [0.4, 0.5] }); });
      [['s', 773.6, -982.54, 45.8, 8], ['w', 750.64, -993.7, 22.2, 4]].forEach(function (f, w) { E.front(k, f[0], f[1], f[2]); every(-f[3] / 2, f[3] / 2, f[4] * 7, function (x) { k.box(x, 0.03, 0.62, 0.06, 18.02, 18.12, 'limeP', { plain: true }); k.box(x - 0.28, 0.03, 0.09, 0.06, 17.72, 18.02, 'limeP', { plain: true }); k.box(x + 0.1, 0.03, 0.4, 0.06, 17.72, 17.81, 'limeP', { plain: true }); }); for (var j = 1; j < 5; j++) if (j < 4) every(-f[3] / 2, f[3] / 2, f[4], function (x) { if (w || Math.abs(x - m) > 1) V.slab(k, x - 2.3, x + 2.3, 5.02 + j * 3.32 - 0.62, 5.02 + j * 3.32 + 0.3, 0.05, 'fulS', { top: false }); }); });
      E.front(k, 's', 773.6, -982.54); [-17.2, -8.6, 8.6, 17.2].forEach(function (x, i) { E.flag(k, x, 17.2, 0.1, 5, i & 1 ? 'us' : ['clothK', 'clothY', 'clothK']); });
      E.front(k, 'w', 750.64, -993.7); k.box(-8.33, 0.25, 5.3, 0.5, 0, 5.2, 'blackstone', { plain: true }); E.doors(k, -8.9, 2.3, 3, 'door', 0.53); E.pane(k, -7.2, -6, 0.1, 2.7, 0.53, 'brass'); E.text(k, 'FULLER BUILDING', -8.33, 3.7, 0.54, 0.42, 'limeP');
    }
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
      var T = D.gm, P = L.wound(T[1][2]); k.prism(P, 11, 213.6, 'gm', { t: 8 }); k.cap(P, 213.6, 'gravel'); k.parapet(P, 213.6, 2, 'gmP'); k.cap(P, 11, 'gmP', { down: true }); k.prism(L.grow(P, -4), 0, 11, 'lobby', { fl: 1 }); [[633.2, -1122.8, 725.9, -1107], [633.2, -1077, 725.9, -1062], [716.4, -1107, 725.9, -1077]].forEach(function (b) { var B = R(b[0], b[1], b[2], b[3]); k.prism(B, 0, 7, 'storeW', { fl: 1 }); k.prism(B, 7, 12.2, 'gmP'); k.cap(B, 12.2, 'gravel'); k.cornice(B, 11.6, [[0, 0], [0.3, 0], [0.3, 1.2], [-0.3, 1.2]], 'gmP'); k.solid((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2, (b[3] - b[1]) / 2, 0, 12.2); });
      for (var i = 0; i < 5; i++) { k.box(626.6, -1106 + i * 7, 1.5, 1.9, 0, 11, 'gmP', { plain: true }); k.solid(626.6, -1106 + i * 7, 0.8, 1, 0, 11); } k.solid(671, -1092.2, 41, 11, 0, 11); k.solid(685.5, -1093.8, 26.5, 14.3, 0, 11); k.solid(671, -1092.2, 45, 15, 11, 213.6);
      // the cube: panes held by glass fins; only the seams can be seen, and the round stair going down
      var X = 611, Z = -1092.2, a = 4.95, H = 9.9, y0 = 0.35, j; k.box(X, Z, 12.4, 12.4, 0.1, y0, 'pave', { plain: true }); for (i = 0; i <= 3; i++) { var d = -a + i * a * 2 / 3, t = i % 3 ? 0.09 : 0.17; [[d, -a], [d, a], [-a, d], [a, d]].forEach(function (p) { k.box(X + p[0], Z + p[1], t, t, y0, y0 + H, 'cubeE', { plain: true }); }); k.box(X + d, Z, t, a * 2, y0 + H - 0.08, y0 + H, 'cubeE', { plain: true, under: true }); k.box(X, Z + d, a * 2, t, y0 + H - 0.08, y0 + H, 'cubeE', { plain: true, under: true }); }
      for (j = 1; j < 3; j++) { var y = y0 + H * j / 3; [-a, a].forEach(function (s) { k.box(X + s, Z, 0.06, a * 2, y - 0.03, y + 0.03, 'cubeE', { plain: true }); k.box(X, Z + s, a * 2, 0.06, y - 0.03, y + 0.03, 'cubeE', { plain: true }); }); } k.solid(X, Z, a + 0.15, a + 0.15, 0, y0 + H);
      // glass you look through, without see-through surfaces: only the inner sides are drawn, so the near panes vanish and the far ones show as pale glass
      [[-a, -a, a, -a], [a, -a, a, a], [a, a, -a, a], [-a, a, -a, -a]].forEach(function (c) { k.quad([X + c[0], y0, Z + c[1]], [X + c[2], y0, Z + c[3]], [X + c[2], y0 + H, Z + c[3]], [X + c[0], y0 + H, Z + c[1]], 'cubeG'); });
      // our own sign hanging in it: a small sun with twelve rays, on both faces
      [-1, 1].forEach(function (s) { k.at(X, Z, s * PI / 2, 0); for (var r = 0, C = []; r < 20; r++) C.push([Math.cos(r * PI / 10) * 0.82, 5.8 + Math.sin(r * PI / 10) * 0.82, 0.06]); k.poly(C, 'cubeS', { n: [0, 0, 1] }); for (r = 0; r < 12; r++) { var a = r * PI / 6, c = Math.cos(a), q = Math.sin(a), l = r % 2 ? 1.55 : 1.95, h = 0.17; k.poly([[c * 1.08 + q * h, 5.8 + q * 1.08 - c * h, 0.06], [c * l, 5.8 + q * l, 0.06], [c * 1.08 - q * h, 5.8 + q * 1.08 + c * h, 0.06]], 'cubeS', { n: [0, 0, 1] }); } }); k.at();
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

  // ------------------------------------------------------------------ Metropolitan Club (1894): a marble palace, seven bays by five, under a cornice two metres deep; the Pierre (1930)
  S('mclub', { kind: 1, bay: 5.8, fh: 8, w: 1.9, h: 4.6, sill: 1.6, n: 1, dep: 0.5, px: 2, py: 2, tex: 'stucco', wall: '#cbc6b9', mu: '#4a463d', jw: 1.6, jh: 0.8, bl: 0.2, e: 0, rough: 0.6, grit: 0.7 }); S('mclubB', { jw: 0, jh: 0.62, sill: 2.7, h: 4.6, fh: 9.6 }, 'mclub'); S('mclubT', { w: 1.8, h: 1.8, sill: 1, fh: 4, py: 1, jw: 0, jh: 0 }, 'mclub');
  var MET = [['w', 598.1, -1235.4, 14.4, 5], ['s', 620.45, -1221, 22.35, 7]];
  L.add('metClub', {
    x: 629, z: -1236, near: 170, local: true, cut: [[640.6, -1237.6, 3]],
    shell: function (k) {
      var A = R(598.1, -1249.8, 642.8, -1221), B = R(657.6, -1248.1, 666.6, -1221), C = R(642.8, -1249, 657.6, -1240); k.flood = ['#fff0d2', 0.7, 0.35, 0, 33];
      MET.concat([['n', 620.45, -1249.8, 22.35, 7], ['e', 642.8, -1235.4, 14.4, 4]]).forEach(function (f) { E.front(k, f[0], f[1], f[2]); var w = f[3], n = f[4]; bays(k, -w, w, 0, 9.6, 'mclubB', n); bays(k, -w, w, 9.6, 25.2, 'mclub', n, 2); bays(k, -w, w, 25.2, 29.4, 'mclubT', n); }); k.at(); k.prism(A, 29.4, 32.6, 'marbleP'); k.cap(A, 32.6, 'gravel');
      k.cornice(A, 0, [[0.35, 0], [0.35, 1.7], [0.15, 2], [0, 2.05]], 'marbleP'); k.cornice(A, 9.2, [[0, 0], [0.35, 0.15], [0.45, 0.8], [0, 1]], 'marbleP'); k.cornice(A, 17, [[0, 0], [0.15, 0.1], [0.2, 0.4], [0, 0.5]], 'marbleP'); k.cornice(A, 29.2, [[0, 0], [0.3, 0.2], [0.5, 0.9], [1.9, 1.3], [2, 2.1], [2.2, 2.5], [0.6, 3.4], [-0.4, 3.4]], 'copper'); k.prism(B, 0, 19, 'mclub', { fl: 3 }); k.cap(B, 19, 'gravel'); k.cornice(B, 18.2, [[0, 0], [0.3, 0.2], [0.8, 0.6], [0.8, 1], [0, 1.1]], 'marbleP'); k.prism(C, 0, 12, 'mclub'); k.cap(C, 12, 'gravel'); k.flood = null; E.solid(k, [[0, 32, A], [0, 19, B], [0, 12, C]]); [643.8, 646.4, 653.4, 656].forEach(function (x) { k.solid(x, -1221.8, 0.4, 0.4, 0, 6); });
    },
    detail: function (k) {
      var V = RP.Villages; MET.forEach(function (f) {
        E.front(k, f[0], f[1], f[2]); var w = f[3], n = f[4], b = 2 * w / n, m = (n - 1) / 2, y, i; every(-w, w, n, function (x, i) { [[11.4, 16.2], [19.2, 23.9]].forEach(function (y) { jambs(k, x, y[0] - 0.2, y[1], 1.9, 'marbleP'); hood(k, x, y[1], 1.9, 'marbleP', 0.65); V.slab(k, x - 1.3, x + 1.3, y[0] - 0.45, y[0] - 0.2, 0.35, 'marbleP', { under: true }); }); jambs(k, x, 2.7, 7.3, 1.9, 'marbleP'); V.slab(k, x - 1.25, x + 1.25, 7.3, 7.7, 0.2, 'marbleP', { under: true }); void i; });
        // stone corners, the long balcony of the first floor and the short one over it, brackets under the cornice
        for (y = 10.4, i = 0; y < 28.6; y += 0.95, i++) [-1, 1].forEach(function (q) { var l = i & 1 ? 0.75 : 1.2, a = q < 0 ? -w - 0.1 : w - l; V.slab(k, a, a + l + 0.1, y, y + 0.8, 0.1, 'marbleP', { under: true }); }); V.slab(k, -1.5 * b + 0.6, 1.5 * b - 0.6, 10.1, 10.5, 1.3, 'marbleP', { under: true }); k.balustrade(-1.5 * b + 0.7, 1.5 * b - 0.7, 1.15, 10.5, 1, 'marbleP'); V.slab(k, -1.7, 1.7, 18, 18.35, 1.1, 'marbleP', { under: true }); k.balustrade(-1.6, 1.6, 0.95, 18.35, 0.95, 'marbleP'); [-1.2, 1.2].forEach(function (x) { V.slab(k, x - 0.2, x + 0.2, 17, 18, 0.7, 'marbleP', { under: true }); }); every(-w, w, Math.round(w * 1.6), function (x) { V.slab(k, x - 0.18, x + 0.18, 29.9, 30.4, 1.7, 'copper', { under: true, top: false }); }); void m;
      });
      k.at(650.2, -1221.4, 0); k.row([-6.4, -5.2, -3.4, 3.4, 5.2, 6.4], 0, 0.36, 0.1, 5.6, 'marbleP', { order: 2, n: 10 }); k.beam(-7.4, 7.4, 0.6, 1.2, 5.6, 1.6, 'marbleP'); for (var i = -12; i <= 12; i++) k.box(i * 0.25, 0, 0.04, 0.04, 0.15, 3.2, 'darkmetal', { plain: true });
    }
  });
  S('regD', { kind: 5, bay: 3.3, fh: 5, w: 1.3, h: 2.8, sill: 0.8, n: 1, dep: 0.3, tex: 'stucco', wall: '#6b7f76', mu: '#4b463e', bl: 0.3, e: 1.2 }); S('pie', { wall: '#c4b9a4', bay: 2.8 }, 'brB');
  L.add('pierre', {
    x: 639, z: -1267, near: 180, high: 60, cut: [[637.6, -1265.8, 3]],
    shell: function (k) {
      var T = D.pierre; E.stack(k, T, function (a, b) { return a < 1 ? 'baseL' : a > 140 ? null : 'pie'; }, { par: 'brLP', ph: 1.2 }); var A = R(621.8, -1269.9, 656, -1251.4); k.cornice(A, 138.6, [[0, 0], [0.6, 0.5], [1, 1.2], [0, 1.8]], 'brLP'); k.flood = ['#ffeec8', 0.9, 0.9, 136, 162]; k.prism(L.grow(A, -0.8), 140.4, 146, 'regD', { fl: 1, n: 9 });
      k.loft([[146, -0.4], [151, -1.4], [156, -3.4], [159, -5.6]].map(function (c) { var g = L.grow(A, c[1]); return [0, 1, 2, 3].map(function (i) { return [g[i * 2], c[0], g[i * 2 + 1]]; }); }), 'walCu', { flat: true, close: true, flip: true }); k.cap(L.grow(A, -5.6), 159, 'walCu'); k.cornice(L.grow(A, -5.6), 158.8, [[0, 0], [0.3, 0.2], [0.3, 0.9], [-0.2, 0.9]], 'walCu'); [-1, 1].forEach(function (q) { k.box(638.9 + q * 13, -1260.6, 2.4, 6, 146, 160.5, 'brLP', { plain: true }); }); [['n', -1269.9], ['s', -1251.4]].forEach(function (f) { E.front(k, f[0], 638.9, f[1]); for (var i = -3; i < 4; i++) { k.lathe(i * 4.4, -1.1, [[0, 0], [0, 0]], 3, 'brLP'); k.box(i * 4.4, -1.6, 1.9, 1.8, 146.4, 150, 'walCu', { plain: true }); E.disc(k, i * 4.4, 148.4, -0.66, 0.6, 'sash'); } }); k.flood = null; E.solid(k, T, 130);
    },
    detail: function (k) { E.front(k, 'n', 640, -1281.7); portal(k, 0, 4, 4.6, 9, 9, 'brLP', { arch: true }); E.canopy(k, 0, 5, 5, 3.9, 'clothK', { posts: 'brass', t: 0.6 }); [-8, 8].forEach(function (x) { E.flag(k, x, 11, 0.4, 5.4, x < 0 ? 'us' : ['clothW', 'clothB', 'clothW']); }); shops(k, 9, 38, 5.8, 4.8, 'clothK'); shops(k, -38, -9, 5.8, 4.8, 'clothK'); E.front(k, 'w', 598.1, -1266.5); shops(k, -14, 14, 5.6, 4.8, 'clothK'); }
  });
})();
