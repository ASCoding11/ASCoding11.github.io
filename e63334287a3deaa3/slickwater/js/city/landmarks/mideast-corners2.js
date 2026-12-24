/*
 * Midtown East, corners of Second and First Avenue after photographs (list `mideast`, credits/mideast.md): the striped brick house at Second and 52nd, the church's offices behind their fins
 * at 43rd, the thin tower and the tan corner at 49th, and along First the corners of 50th, 51st and 53rd. Outlines are the City's (tools/landmarks/tiers.py). `x`/`z` in metres.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, PI = Math.PI, P0 = { plain: true };
  function shops(id, rows, c, w) { var n = E.ROWS.length; E.shopRow(id, rows, c, w); V.GRAND = V.GRAND.concat(E.ROWS.slice(n)); }
  function box(k, x0, x1, z0, z1, y1) { k.solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y1); }
  // the places of the windows in a front of length l: the wall's own arithmetic (K.wall)
  function bays(l, s) { var n = Math.max(1, Math.round((l - 2 * s.e) / s.bay)), b = (l - 2 * s.e) / n, o = [], i; for (i = 0; i < n; i++) o.push(s.e + (i + 0.5) * b); o.w = s.w * b / s.bay; return o; }

  // ------------------------------------------------------------------ 251 East 52nd Street: tan brick with brown stripes from top to bottom, round arches in the third row, a rounded corner, a white fire escape, a red cornice
  var C2 = { bay: 1.9, e: 0.3, w: 0.92 };
  S('c2W', { kind: 1, bay: 1.9, fh: 3.5, w: 0.92, h: 2.05, sill: 0.72, n: 1, dep: 0.2, px: 1, py: 2, tex: 'brickbuff', wall: '#9a8e78', mu: '#2c2a27', bl: 0.35, e: 0.3 }); S('c2A', { kind: 5, h: 2.35, sill: 0.6 }, 'c2W'); S('c2Br', { kind: 0, tex: 'brick', wall: '#5d483c' }); S('c2Co', { kind: 0, tex: 'stucco', wall: '#6e4637', rough: 0.7 });
  S('c2St', { kind: 0, tex: 'stone', wall: '#b3a68c', jw: 0, jh: 0 }); S('c2Gr', { kind: 0, tex: 'stucco', wall: '#a3a5a5' }); S('c2Dk', { kind: 0, tex: 'stucco', wall: '#33353a', rough: 0.5 });
  var P2 = [1376.6, -580.3, 1376.6, -572.9, 1403.9, -572.9, 1405.6, -573.6, 1406.3, -575.3, 1406.3, -580.3];
  L.add('striped52', { x: 1392, z: -576.6, near: 170, local: true, cut: [[1393.7, -578, 2]],
    shell: function (k) {
      k.prism(P2, 0, 4.4, 'c2Gr'); for (var f = 0; f < 4; f++) k.prism(P2, 4.4 + f * 3.5, 7.9 + f * 3.5, f === 2 ? 'c2A' : 'c2W', { fl: 1 }); k.cap(P2, 18.4, 'gravel'); k.parapet(P2, 18.4, 1.1, 'c2Co'); k.cornice(L.wound(P2), 17.9, V.crown(1.5, 0.75), 'c2Co'); box(k, 1376.6, 1406.1, -580.3, -573.1, 18.4);
    },
    detail: function (k) {
      var W = L.wound(P2), i, f, j, l, q, B, y;
      for (i = 0; i < W.length / 2; i++) {
        q = V.side(P2, i); if (Math.min(q[0][1], q[1][1]) < -580 && Math.max(q[0][1], q[1][1]) < -580 || q[0][0] < 1377 && q[1][0] < 1377) continue; l = V.front(k, q[0], q[1]); B = bays(l, C2);
        for (f = 0; f < 4; f++) { var y0 = 4.4 + f * 3.5, a = f === 2;
          for (y = 0.32; y < 3.3; y += 0.46) { if (a && y > 2.35 && y < 3.05) continue; var open = y > 0.5 && y < 2.8, x = 0; if (open) { B.forEach(function (c) { V.slab(k, x, c - B.w / 2 - 0.04, y0 + y, y0 + y + 0.2, 0.02, 'c2Br', { top: false, noEnds: true }); x = c + B.w / 2 + 0.04; }); } V.slab(k, x, l, y0 + y, y0 + y + 0.2, 0.02, 'c2Br', { top: false, noEnds: true }); }
          B.forEach(function (c) { V.slab(k, c - B.w / 2 - 0.12, c + B.w / 2 + 0.12, y0 + (a ? 0.45 : 0.58), y0 + (a ? 0.6 : 0.72), 0.12, 'c2St', { under: true }); if (a) V.ring(k, c, y0 + 2.95 - B.w / 2, B.w, 0.24, 0.09, 'c2Br', { n: 6, inner: false }); else V.slab(k, c - B.w / 2 - 0.14, c + B.w / 2 + 0.14, y0 + 2.77, y0 + 3.02, 0.06, 'c2St', { under: true }); });
          V.slab(k, 0, l, y0 - 0.12, y0 + 0.1, 0.14, f ? 'c2Br' : 'c2St', { under: true }); if (f) for (j = 0.12; j < l; j += 0.3) k.box(j, 0.08, 0.13, 0.12, y0 - 0.26, y0 - 0.12, 'c2Br', P0); }
        if (l > 20) { V.slab(k, 0, l, 3.75, 4.3, 0.1, 'c2Dk', { under: true }); [2, 5.5, 9.5, 15, 18.5, 22, 25].forEach(function (x, n) { if (n === 3) E.doors(k, x, 1.3, 2.6, 'glassDoor', 0.15); else { E.pane(k, x - 0.62, x + 0.62, 1, 2.9, 0.03, 'lobby'); V.slab(k, x - 0.7, x + 0.7, 0.85, 1, 0.1, 'c2Dk', { under: true }); } }); }
        else { V.slab(k, 0, l, 3.4, 4.3, 0.16, 'c2Dk', { under: true }); E.pane(k, 0.2, l - 0.2, 0.45, 3.4, 0.04, 'lobby'); V.slab(k, 0, l, 0, 0.45, 0.1, 'c2Dk'); if (l > 4) { [0.1, 1.7, 3.3, l - 0.1].forEach(function (x) { V.slab(k, x - 0.08, x + 0.08, 0.4, 3.4, 0.12, 'c2Dk'); }); E.awning(k, l / 2, l - 0.6, 2.9, 1, 'clothB', { h: 0.7 }); V.escape(k, l / 2, 3.4, [4.95, 8.45, 11.95, 15.45], { s: 'vWhite', bars: 0.3, cor: 17.8 }); } }
      }
      k.at(); k.lathe(1405.75, -573.45, [[0.2, 0], [0.15, 0.3], [0.13, 3.2], [0.24, 3.45]], 8, 'c2Dk');
    } });

  // ------------------------------------------------------------------ 815 Second Avenue (1963): grey-white fins from over the arcade to the open air above the roof, tan panels and small windows between them; the arcade's thin vaults are below
  S('c8W', { kind: 1, bay: 1.575, fh: 3.7, w: 0.86, h: 2.05, sill: 0.9, n: 1, dep: 0.14, px: 1, py: 1, fr: 0.04, tex: 'stone', wall: '#887762', mu: '#6a665e', jw: 0, jh: 0, bl: 0.4, e: 0, rough: 0.8, lit: 0.9 }); S('c8F', { kind: 0, tex: 'stucco', wall: '#a3a097', rough: 0.85, grit: 0.4 }); S('c8G', { kind: 1, bay: 1.575, fh: 4.7, w: 1.45, h: 4.2, sill: 0.2, n: 1, dep: 0.05, tex: 'stucco', wall: '#5f6468', mu: '#777d80', bl: 0.3, e: 0 });
  S('c8Go', { kind: 0, tex: 'stucco', wall: '#c99a35', rough: 0.3, metal: 0.6, grit: 0.8 }); ['#571d24', '#1b2c55', '#7d5f24', '#23443a', '#2a3f6b'].forEach(function (c, i) { S('c8L' + i, { kind: 0, tex: 'stucco', wall: c, rough: 0.2, metal: 0.1, grit: 0.1 }); });
  L.add('fins815', { x: 1392, z: 123, near: 210, local: true, cut: [[1389.9, 114.8, 2]],
    shell: function (k) {
      var A = [1376.4, 104.6, 1376.4, 111.6, 1381.8, 111.6, 1381.8, 142.4, 1405.9, 142.4, 1405.9, 104.6], B = [1376.4, 104.6, 1376.4, 111.6, 1381.8, 111.6, 1381.8, 139.7, 1403.2, 139.7, 1403.2, 104.6], C = [1376.4, 104.6, 1376.4, 111.6, 1381.8, 111.6, 1381.8, 123.6, 1387.8, 123.6, 1387.8, 111.6, 1385, 111.6, 1385, 104.6];
      k.prism(A, 0, 5.4, 'c8F'); k.prism(A, 5.4, 38.7, 'c8W', { fl: 9 }); k.prism(A, 38.7, 39.5, 'c8F'); k.cap(A, 39.5, 'gravel'); k.prism(B, 39.5, 44.2, 'c8G', { fl: 1 }); k.cap(B, 44.2, 'gravel'); k.prism(C, 44.2, 47.5, 'c8F'); k.cap(C, 47.5, 'gravel');
      [[[1405.9, 142.4], [1405.9, 104.6], 24], [[1381.8, 142.4], [1405.9, 142.4], 15]].forEach(function (q) { var l = V.front(k, q[0], q[1]), i; for (i = 0; i <= q[2]; i++) { var x = i * l / q[2]; k.box(Math.min(l - 0.12, Math.max(0.12, x)), 0.19, 0.24, 0.62, 5.6, 44.5, 'c8F', { plain: true, under: true }); } k.box(l / 2, -0.1, l, 0.3, 44.2, 44.5, 'c8F', { plain: true, under: true }); }); k.at();
      box(k, 1381.8, 1405.9, 104.6, 142.4, 39.5); box(k, 1376.4, 1381.8, 104.6, 111.6, 47);
    },
    detail: function (k) {
      var r = RP.M.rng(815);
      [[[1405.9, 142.4], [1405.9, 104.6], 8, 3], [[1381.8, 142.4], [1405.9, 142.4], 5, -1]].forEach(function (q) {
        var l = V.front(k, q[0], q[1]), n = q[2], d = l / n, i, j; k.box(l / 2, 0.06, l, 0.04, 0, 5.3, 'c2Dk', P0);
        for (i = 0; i <= n; i++) k.box(Math.min(l - 0.2, Math.max(0.2, i * d)), 0.22, 0.4, 0.44, 0, 3.7, 'c8F', P0);
        for (i = 0; i < n; i++) {
          var c = (i + 0.5) * d, w = d / 2 - 0.2, x0 = c - w; for (j = 0; j < 8; j++) { var a = PI * j / 8, b = PI * (j + 1) / 8, A = [c + Math.cos(a) * w, 3.7 + Math.sin(a) * 1.15], B = [c + Math.cos(b) * w, 3.7 + Math.sin(b) * 1.15]; k.quad([A[0], A[1], 0.1], [A[0], A[1], 0.95], [B[0], B[1], 0.95], [B[0], B[1], 0.1], 'c8Go', P0); k.quad([A[0], A[1], 0.95], [A[0], 5.4, 0.95], [B[0], 5.4, 0.95], [B[0], B[1], 0.95], 'c8W', { plain: true, n: [0, 0, 1] }); }
          if (i === q[3]) { E.doors(k, c, 3, 2.9, 'glassDoor', 0.2); continue; } if (n === 5 || i < 2 || i > 4) { E.pane(k, x0 + 0.1, c + w - 0.1, 0.4, 3.7, 0.12, 'lobby'); continue; }
          var u = x0 + 0.15; while (u < c + w - 0.3) { var g = Math.min(0.16 + r() * 0.24, c + w - 0.15 - u), y = 0.58; while (y < 3.4) { var h = Math.min(0.2 + r() * 0.5, 3.52 - y); k.quad([u, y, 0.12], [u + g, y, 0.12], [u + g, y + h, 0.12], [u, y + h, 0.12], 'c8L' + Math.floor(r() * 5), P0); y += h + 0.04; } u += g + 0.04; }
        }
        k.quad([0, 5.4, 0.95], [l, 5.4, 0.95], [l, 5.4, 0], [0, 5.4, 0], 'c8F', P0);
      }); k.at();
    } });

  // ------------------------------------------------------------------ Second Avenue and 49th, east side: a tower hardly wider than a house, all its balconies round, behind it nothing but concrete; the plain tan corner to the south of it
  S('c9C', { kind: 0, tex: 'concrete', wall: '#625a50', rough: 0.9 }); S('c9G', { kind: 1, bay: 1.7, fh: 2.95, w: 1.64, h: 2.5, sill: 0.35, n: 1, dep: 0.05, px: 1, py: 1, tex: 'stucco', wall: '#3a4048', mu: '#22262b', gl: '#9db4c8', f0: 0.25, bl: 0.2, e: 0 }); S('c9S', { kind: 1, bay: 4.2, fh: 2.95, w: 1.5, h: 1.6, sill: 0.8, n: 1, dep: 0.15, tex: 'concrete', wall: '#625a50', mu: '#2c2d2f', bl: 0.35, e: 1 });
  S('c9T', { kind: 1, bay: 3.4, fh: 3.05, w: 1.05, h: 1.6, sill: 0.8, n: 1, dep: 0.18, px: 1, py: 2, tex: 'brickbuff', wall: '#766b5d', mu: '#33302c', bl: 0.42, e: 0.5 }); S('c9P', { kind: 0 }, 'c9T'); shops('tan49', [['w', 1436.5, -338.2, 7.5, -1, 0], ['s', 1451, -334.5, 28.9, 20, 3.4]], 'dark', { g: 4.4, n: [2, 8] });
  L.add('pencil49', { x: 1449, z: -344, near: 200, local: true, cut: [[1449.4, -346.5, 2], [1455.8, -337, 2]],
    shell: function (k) {
      var T = [1440.8, -349.5, 1457.6, -349.5, 1457.6, -342, 1440.8, -342], U = [1445.9, -349.5, 1451, -349.5, 1451, -342, 1445.9, -342], Q = [1436.5, -342, 1465.4, -342, 1465.4, -334.5, 1436.5, -334.5], l, i;
      k.prism(T, 0, 63.9, 'c9S', { each: function (i, x0, z0, x1) { return Math.abs(x0 - x1) < 0.1 && x0 < 1441 ? false : null; } }); l = V.front(k, [1440.8, -349.5], [1440.8, -342]); k.wall(1.7, 0, 0, 0, 0, 63.9, 'c9C'); k.wall(5.2, 0, 1.7, 0, 4.4, 63.9, 'c9G', { fl: 20, n: 2 }); k.wall(5.2, 0, 1.7, 0, 0, 4.4, 'c9C'); k.wall(l, 0, 5.2, 0, 0, 63.9, 'c9G', { fl: 21, n: 1 }); k.at();
      for (i = 7; i < 21; i++) k.lathe(1440.9, -342.6, [[0, 4.3 + i * 2.95], [1.95, 4.3 + i * 2.95], [1.95, 5.35 + i * 2.95], [1.8, 5.35 + i * 2.95], [1.8, 4.5 + i * 2.95], [0, 4.5 + i * 2.95]], 9, 'c9C', { a0: -PI, a1: PI * 0.5 });
      k.cap(T, 63.9, 'gravel'); k.parapet(T, 63.9, 1, 'c9C'); k.prism(U, 63.9, 73.9, 'c9C'); k.cap(U, 73.9, 'gravel');
      k.prism(Q, 0, 4.7, 'c9P'); k.prism(Q, 4.7, 23, 'c9T', { fl: 6 }); k.cap(Q, 23, 'gravel'); k.parapet(Q, 23, 0.9, 'c9P'); k.box(1451, -339.8, 8, 4.4, 23, 26.6, 'c9P', P0); box(k, 1440.8, 1457.6, -349.5, -342, 63.9); box(k, 1436.5, 1465.4, -342, -334.5, 23);
    },
    detail: function (k) {
      E.shopDraw(k, 'tan49', 'c9P'); V.front(k, [1436.5, -342], [1436.5, -334.5]); V.escape(k, 3.7, 3.5, [5.3, 8.35, 11.4, 14.45, 17.5, 20.55], { bars: 0.4, cor: 23.6 }); V.front(k, [1436.5, -334.5], [1465.4, -334.5]); [3.2, 8.4, 13.6].forEach(function (x) { E.awning(k, x, 4.6, 3.1, 1.3, 'clothR'); }); k.at(); k.cornice(L.wound([1436.5, -342, 1465.4, -342, 1465.4, -334.5, 1436.5, -334.5]), 23.5, [[0, 0], [0.18, 0.1], [0.18, 0.4], [0, 0.4]], 'c9P');
      E.front(k, 'w', 1440.8, -345.75); E.doors(k, -0.3, 2.4, 2.8, 'glassDoor', 0.15); E.canopy(k, -0.3, 3.2, 2.2, 3.2, 'chrome', { t: 0.3 }); k.at();
    } });

  // a brick walk-up as the photographs show most of them here: shops, floors of plain sashes, the top one perhaps arched. fr: the fronts that show, [left, right, escapes at (part of the length)]
  function walkup(id, o) {
    var P = o.P, g = o.g, H = g + o.n * o.fh;
    L.add(id, { x: o.x, z: o.z, near: 160, local: true, cut: o.cut,
      shell: function (k) {
        k.prism(P, 0, g, o.p); var m = o.top ? o.n - 1 : o.n;
        k.prism(P, g, g + m * o.fh, o.s, { fl: m, each: o.each }); if (o.top) k.prism(P, g + m * o.fh, H, o.top, { fl: 1, each: o.each }); k.cap(P, H, 'gravel'); k.parapet(P, H, o.par || 1, o.p); E.boxes(P).forEach(function (b) { k.solid((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[1] - b[0]) / 2, (b[3] - b[2]) / 2, 0, H); }); if (o.shell) o.shell(k, H);
      },
      detail: function (k) {
        E.shopDraw(k, id, o.p); var ys = [], i; for (i = 0; i < o.n; i++) ys.push(g + i * o.fh + 0.5); o.fr.forEach(function (f) { var l = V.front(k, f[0], f[1]); f[2].forEach(function (t) { V.escape(k, l * t, 3.6, ys, { bars: 0.4, cor: H + 0.5 }); }); if (o.front) o.front(k, l, H, f); k.at(); });
      } });
  }
  function brick(n, wall, o) { S(n, Object.assign({ kind: 1, bay: 2.6, fh: 3.05, w: 1, h: 1.7, sill: 0.8, n: 1, dep: 0.18, px: 1, py: 2, tex: 'brick', wall: wall, mu: '#cfccc3', bl: 0.42, e: 0.8 }, o || {})); S(n + 'A', { kind: 5, h: 1.85 }, n); S(n + 'P', { kind: 0 }, n); }

  // ------------------------------------------------------------------ First Avenue and 50th, north-west: red-brown brick, six floors, arched windows on top, stone garlands and ovals under a parapet that swells three times; the corner's restaurant all red
  brick('f8', '#5e3c33'); S('f8S', { kind: 0, tex: 'stone', wall: '#b5aa98', jw: 0, jh: 0 }); shops('first891', [['e', 1634.8, -436.8, 45.5, 30, 3.4]], 'dark', { g: 4.4, n: [12] });
  walkup('first891', { x: 1626, z: -436, cut: [[1622.5, -436.7, 2]], P: [1608.6, -455.1, 1608.6, -444, 1614.7, -444, 1614.7, -438.1, 1624.2, -438.1, 1624.2, -427.5, 1621, -427.5, 1621, -414, 1634.8, -414, 1634.8, -459.7, 1617.5, -459.7, 1617.5, -455.1], g: 4.7, n: 5, fh: 3.05, s: 'f8', top: 'f8A', p: 'f8P', par: 1.3,
    fr: [[[1634.8, -414], [1634.8, -459.7], [0.42, 0.72]], [[1621, -414], [1634.8, -414], [0.28]]],
    front: function (k, l, H, f) {
      V.slab(k, 0, l, 4.5, 4.85, 0.12, 'f8S', { under: true }); V.slab(k, 0, l, H - 3.25, H - 3.05, 0.1, 'f8S', { under: true }); V.slab(k, 0, l, H + 1.3, H + 1.42, 0.08, 'f8S', { under: true });
      (l > 20 ? [0.2, 0.52, 0.84] : [0.5]).forEach(function (t) { var c = l * t, i; k.poly([[c - 3.4, H + 1.3, 0.03], [c + 3.4, H + 1.3, 0.03], [c + 1.4, H + 2.5, 0.03], [c - 1.4, H + 2.5, 0.03]], 'f8P', { n: [0, 0, 1] }); k.poly([[c + 3.4, H + 1.3, -0.3], [c - 3.4, H + 1.3, -0.3], [c - 1.4, H + 2.5, -0.3], [c + 1.4, H + 2.5, -0.3]], 'f8P', { n: [0, 0, -1] }); V.disc(k, c, H + 1.15, 0.42, 0.07, 'f8S', 14);
        [-1, 1].forEach(function (s) { for (i = 0; i < 4; i++) { var a = c + s * (0.5 + i * 0.3), b = a + s * 0.3; V.stroke(k, a, H + 1.2 - [0, 0.28, 0.36, 0.22][i], b, H + 1.2 - [0.28, 0.36, 0.22, -0.05][i], 0.14, 0.08, 'f8S'); } V.stroke(k, c + s * 1.7, H + 1.25, c + s * 1.75, H + 0.5, 0.12, 0.08, 'f8S'); }); });
      (l > 20 ? [0.03, 0.36, 0.68, 0.97] : [0.08, 0.92]).forEach(function (t) { V.disc(k, l * t, H + 0.6, 0.38, 0.06, 'f8S', 12); });
      if (l < 20) { V.slab(k, 0, l, 0, 4.4, 0.16, 'vRed'); [1.6, 4.6, 7.6, 11.2].forEach(function (x, i) { if (i === 2) E.doors(k, x, 1.6, 2.7, 'glassDoor', 0.25); else E.pane(k, x - 1.05, x + 1.05, 0.5, 3, 0.2, 'lobby'); }); E.awning(k, 7.6, 2.4, 2.95, 1.2, 'clothR', { h: 0.9 }); }
      else { V.slab(k, 0, 9.5, 0, 4.42, 0.55, 'vRed', { under: true }); [1.7, 4.7, 7.7].forEach(function (x, i) { if (i === 1) { E.doors(k, x, 1.7, 2.7, 'glassDoor', 0.62); E.awning(k, x, 2.5, 2.95, 1.7, 'clothR', { h: 0.9 }); } else E.pane(k, x - 1.1, x + 1.1, 0.5, 3, 0.58, 'lobby'); }); }
    } });

  // ------------------------------------------------------------------ First Avenue and 51st, south-west: four plain plastered floors, grey to the avenue, terracotta to the street, no cornice at all
  brick('f5', '#7f7d7d', { tex: 'stucco', mu: '#2d2f33', bay: 2.7, w: 1.1, h: 1.85, fh: 3.25 }); S('f5T', { wall: '#907668', bay: 3.6 }, 'f5'); S('f5B', { kind: 0, tex: 'stucco', wall: '#46505f' }); shops('first911', [['e', 1634.6, -467.3, 15, -1, 0]], 'grey', { g: 4, n: [4] });
  walkup('first911', { x: 1625, z: -467.3, cut: [[1618.6, -472.9, 2], [1619.7, -464.7, 2]], P: [1615.9, -474.8, 1634.6, -474.8, 1634.6, -459.8, 1615.9, -459.8], g: 4.3, n: 3, fh: 3.25, s: 'f5', p: 'f5P', par: 0.9, fr: [[[1634.6, -459.8], [1634.6, -474.8], [0.28, 0.72]], [[1634.6, -474.8], [1615.9, -474.8], []]],
    each: function (i, x0, z0, x1, z1) { return z0 < -474 && z1 < -474 ? { s: 'f5T' } : null; }, shell: function (k) { k.box(1612.2, -467.3, 7.4, 15, 0, 6, 'f5P', { plain: true, top: 'gravel' }); box(k, 1608.5, 1615.9, -474.8, -459.8, 6); },
    front: function (k, l, H, f) { if (f[2].length) return; V.slab(k, 0, l, 0, 4.1, 0.05, 'f5B'); V.slab(k, 0, l, H, H + 0.92, 0.04, 'f5T', { top: false }); [2.2, 5.6].forEach(function (x) { E.pane(k, x - 1.2, x + 1.2, 0.6, 3, 0.08, 'lobby'); E.awning(k, x, 2.8, 3.1, 0.9, 'clothK', { h: 0.6 }); }); V.slab(k, 11, l, 0, 4.12, 0.07, 'f5T', { top: false }); E.pane(k, 12, 15, 0.5, 2.9, 0.1, 'lobby'); E.awning(k, 13.5, 3.6, 2.9, 1.2, 'clothR'); E.doors(k, 16.8, 1, 2.4, 'door', 0.12); } });

  // ------------------------------------------------------------------ First Avenue and 53rd, north-west: dark brown brick, six floors, the top row arched; north of it a tenement painted white, a hood over every window
  brick('f9', '#5b483c', { bay: 2.4 }); S('f9S', { kind: 0, tex: 'brick', wall: '#4a392f' }); shops('first957', [['e', 1634.4, -660, 15.2, -1, 0], ['s', 1617.7, -652.4, 33, 24, 3.4]], 'olive', { g: 4.2, n: [4, 9] });
  var P9 = [1601.1, -670.5, 1601.1, -652.4, 1634.4, -652.4, 1634.4, -667.7, 1619.6, -667.7, 1619.6, -661.8, 1613.5, -661.8, 1613.5, -665.7, 1610.5, -665.7, 1610.5, -682.7, 1602.7, -682.7, 1602.7, -670.5];
  walkup('first957', { x: 1618, z: -664, cut: [[1612.5, -666.1, 2]], P: P9, g: 4.5, n: 5, fh: 3, s: 'f9', top: 'f9A', p: 'f9P', par: 1.1, fr: [[[1634.4, -652.4], [1634.4, -667.7], [0.72]], [[1601.1, -652.4], [1634.4, -652.4], [0.45, 0.82]]],
    front: function (k, l, H) { [H - 3.05, 4.45, H + 1.02].forEach(function (y) { V.slab(k, 0, l, y, y + 0.16, 0.08, 'f9S', { under: true }); }); } });
  brick('f6', '#b7b3a8', { bay: 2.15, w: 1, h: 1.95, fh: 3.3, mu: '#3a3835', tex: 'brickold' }); S('f6S', { kind: 0, tex: 'stucco', wall: '#c4c1b8' }); shops('first965', [['e', 1634.4, -679.1, 22.6, 10.2, 2.6]], 'dark', { g: 3.9, n: [6] });
  walkup('first965', { x: 1626, z: -679, cut: [[1622.7, -672.8, 2], [1624.2, -682.9, 2]], P: [1616.9, -690.5, 1634.4, -690.5, 1634.4, -667.7, 1616.9, -667.7], g: 4.4, n: 4, fh: 3.35, s: 'f6', p: 'f6P', par: 1, fr: [[[1634.4, -667.7], [1634.4, -690.5], [0.27, 0.77]]],
    front: function (k, l, H) { var B = bays(l, { e: 0.8, bay: 2.15, w: 1 }), f; for (f = 0; f < 4; f++) B.forEach(function (c) { var y = 4.4 + f * 3.35 + 2.8; V.slab(k, c - 0.75, c + 0.75, y, y + 0.28, 0.2, 'f6S', { under: true }); V.slab(k, c - 0.65, c + 0.65, y - 2.15, y - 2, 0.12, 'f6S', { under: true }); }); V.run(k, 0, l, H + 0.3, V.crown(0.8, 0.5), 'f6S'); } });

  // ------------------------------------------------------------------ the church centre of 1963 across from the United Nations: a blank stone wall at the street, over it an open floor on piers, then dark windows and zinc-grey panels between thin fins. A
  // chapel with coloured glass toward 44th Street (the pattern is ours)
  S('c7W', { kind: 1, bay: 1.5, fh: 3.35, w: 1.36, h: 2.15, sill: 1.1, n: 1, dep: 0.1, px: 1, py: 2, fr: 0.04, tex: 'stucco', wall: '#94928b', mu: '#35342f', gl: '#a9aeb0', f0: 0.16, bl: 0.5, e: 0, metal: 0.2, rough: 0.5, grit: 0.5, lit: 0.9 }); S('c7F', { kind: 0, tex: 'stucco', wall: '#5b5851', metal: 0.3, rough: 0.5 }); S('c7B', { kind: 0, tex: 'stone', wall: '#a39b8b', jw: 1.5, jh: 1.9, rough: 0.85 }); S('c7D', { kind: 0, tex: 'stucco', wall: '#2f2f2e', rough: 0.5 });
  L.add('church777', { x: 1619, z: 89, near: 170, local: true, cut: [[1617.4, 89, 2]],
    shell: function (k) {
      var A = [1604, 81.5, 1634.6, 81.5, 1634.6, 96.6, 1604, 96.6], I = [1606.5, 83.6, 1632.6, 83.6, 1632.6, 94.6, 1606.5, 94.6], R = [1612.1, 83.2, 1632.6, 83.2, 1632.6, 87.7, 1624.6, 87.7, 1624.6, 96.6, 1612.1, 96.6], i;
      k.prism(A, 0, 6, 'c7B'); k.cap(A, 6, 'pave'); k.prism(I, 6, 8.7, 'glassDoor'); k.cap(A, 8.7, 'c7F', { down: true }); k.prism(A, 8.7, 38.8, 'c7W', { fl: 9 }); k.cap(A, 38.8, 'gravel'); k.parapet(A, 38.8, 0.9, 'c7F'); k.prism(R, 38.8, 45.4, 'c7F'); k.cap(R, 45.4, 'gravel'); k.box(1608, 89, 7.8, 15, 38.8, 46.9, 'c7F', P0);
      [[1606.5, 82.8], [1615.2, 82.8], [1624, 82.8], [1632.4, 82.8], [1632.4, 95.3], [1624, 95.3], [1615.2, 95.3]].forEach(function (p) { k.box(p[0], p[1], 0.9, 0.9, 6, 8.7, 'c7B', P0); }); box(k, 1604, 1634.6, 81.5, 96.6, 38.8);
      [[[1634.6, 81.5], [1604, 81.5], 20], [[1634.6, 96.6], [1634.6, 81.5], 10]].forEach(function (q) { var l = V.front(k, q[0], q[1]); for (i = 0; i <= q[2]; i++) k.box(Math.min(l - 0.06, Math.max(0.06, i * l / q[2])), 0.13, 0.12, 0.3, 8.5, 39.7, 'c7F', { plain: true, under: true }); }); k.at();
    },
    detail: function (k) {
      E.front(k, 'n', 1626.4, 81.5); var i, j, G = [2, 1, 3, 0, 4]; V.slab(k, -5.1, 5.1, 0.6, 5.5, 0.1, 'c7D', { under: true }); for (i = 0; i < 14; i++) for (j = 0; j < 4; j++) V.slab(k, -4.95 + i * 0.71, -4.31 + i * 0.71, 0.76 + j * 1.17, 1.84 + j * 1.17, 0.13, 'c8L' + G[(i * i * 3 + j * j * 5 + i * j * 7 + i + j * 2) % 5], { under: true });
      E.doors(k, 8.5, 2.2, 2.7, 'glassDoor', 0.15); E.canopy(k, 8.5, 3.4, 1.8, 3, 'chrome', { t: 0.25 }); k.at(); E.front(k, 'e', 1634.6, 89.05); V.text(k, 'CHURCH CENTER', -6.7, 0.9, 0.27, 0.12, 'c7D', { up: true, w: 1 }); k.at();
    } });

  // ------------------------------------------------------------------ Lexington and 57th, south-east: the pale brick pavilion the brown hotel wraps round (the hotel is `allerton` in mideast-towers.js), with a band for its sign and a white roof on brackets
  S('c5W', { kind: 1, bay: 2, fh: 3.35, w: 1.05, h: 1.95, sill: 0.75, n: 1, dep: 0.18, px: 1, py: 2, tex: 'brick', wall: '#7d6a5e', mu: '#c9c2b2', bl: 0.4, e: 0.7 }); S('c5A', { kind: 5, h: 2.2, sill: 0.6 }, 'c5W'); S('c5P', { kind: 0 }, 'c5W'); S('c5S', { kind: 0, tex: 'stone', wall: '#c2b69f', jw: 0, jh: 0 });
  L.add('pavilion57', { x: 1035, z: -948, near: 150, local: true, cut: [[1034.9, -951.9, 2]],
    shell: function (k) { var A = [1031.5, -951.9, 1038.4, -951.9, 1038.4, -943.9, 1031.5, -943.9]; k.prism(A, 0, 4.4, 'c5P'); k.prism(A, 4.4, 7.44, 'c5A', { fl: 1 }); k.prism(A, 7.44, 10.48, 'c5P'); k.prism(A, 10.48, 19.6, 'c5W', { fl: 3 }); k.cap(A, 19.6, 'gravel'); k.cornice(A, 19.3, [[0.05, 0], [0.05, 0.35], [1.5, 0.6], [1.5, 0.95], [0, 1.15]], 'c5S'); box(k, 1031.5, 1038.4, -951.9, -943.9, 19.6); },
    detail: function (k) {
      [[[1038.4, -951.9], [1031.5, -951.9]], [[1038.4, -943.9], [1038.4, -951.9]]].forEach(function (q) {
        var l = V.front(k, q[0], q[1]), i, B = bays(l, { e: 0.7, bay: 2, w: 1.05 }); V.slab(k, 0.1, l - 0.1, 7.7, 10.2, 0.28, 'c2Dk', { under: true }); V.text(k, 'HOTEL', l / 2, 8.5, 0.95, 0.31, 'vGold', { w: 1, lit: true });
        for (i = 0; i <= 4; i++) { var x = 0.3 + i * (l - 0.6) / 4; k.box(x, 0.55, 0.22, 1.1, 19.05, 19.45, 'c5S', P0); k.box(x, 0.2, 0.22, 0.4, 18.45, 19.05, 'c5S', P0); }
        [4.3, 7.4, 10.4, 16.3].forEach(function (y) { V.slab(k, 0, l, y, y + 0.18, 0.1, 'c5S', { under: true }); }); B.forEach(function (c) { V.ring(k, c, 4.4 + 2.8 - B.w / 2, B.w, 0.2, 0.08, 'c5S', { n: 6, inner: false }); [10.48, 13.52].forEach(function (y) { V.slab(k, c - 0.7, c + 0.7, y + 2.72, y + 2.9, 0.12, 'c5S', { under: true }); }); });
        E.pane(k, 0.5, l - 0.5, 0.5, 3.5, 0.04, 'lobby'); [0.25, l / 2, l - 0.25].forEach(function (x) { V.slab(k, x - 0.25, x + 0.25, 0, 3.6, 0.14, 'c5P', { top: false }); }); V.slab(k, 0, l, 3.5, 4.3, 0.2, 'c5S', { under: true });
      }); k.at();
    } });

  // ------------------------------------------------------------------ 500 Park Avenue's tower (1984): toward the avenue it is no stone but a thin slab of glass with pale bands, like the little office house at its foot
  S('c4G', { kind: 1, bay: 1.85, fh: 3.3, w: 1.83, h: 2, sill: 1.1, n: 1, mw: 0.05, dep: 0.03, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#a9b1b0', mu: '#8d9696', gl: '#cfdfe2', f0: 0.4, bl: 0.12, e: 0, metal: 0.2, rough: 0.35, grit: 0.1, lit: 0.8 });
  L.add('glass500', { x: 839, z: -1107, near: 120, local: true, shell: function (k) { k.prism([833.9, -1112.6, 843.1, -1112.6, 843.1, -1101.2, 833.9, -1101.2], 42.3, 126.1, 'c4G', { fl: 25 }); k.parapet([833.9, -1112.6, 843.1, -1112.6, 843.1, -1101.2, 833.9, -1101.2], 126, 1.2, 'c8F'); }, detail: function () {} });
})();
