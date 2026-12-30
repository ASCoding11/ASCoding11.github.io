/*
 * Two houses of Broadway's old Automobile Row that turn their long side to Broadway, made anew after the City's landmark reports (public documents, nothing copied but the facts):
 *   1760 Broadway (LP-2082, 1909): two motor showrooms in one front of white terracotta: a base two floors high, five sections of three windows on each street between buttresses, round arches and a gable
 *     over each section, an oriel on floors 5 to 7 in the second section from the south, a cut corner, and a small brick tower behind.
 *   1790 Broadway (LP-2078, 1912): twenty floors of white marble: two floors of polished grey, rusticated ends with one window a floor, five bays on Broadway and six on 58th between flat piers that join in low
 *     arches above floors 7, 10 and 16, iron rails, pediments on the third floor, a round corner and a very wide eave of copper; bare brick to its neighbours.
 * They keep their place, their id and their cut in midwest4.js; only what is drawn is made here (js/list.js: after midwest4). The shops are the City's list's own (V.realShops).
 * Guesses: the heights of the single floors, the shades, how deep the piers and the oriel stand out.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, PI = Math.PI, G = 4.6;
  function plain(n, wall, o) { S(n, Object.assign({ kind: 0, tex: 'stone', jw: 1.3, jh: 0.6, grit: 0.5, wall: wall, e: 0 }, o)); }
  plain('mrTerra', '#cfcaba', { tex: 'stucco', jw: 0, jh: 0 }); plain('mrMarb', '#cbc8be'); plain('mrRust', '#c6c2b6', { jw: 1.1, jh: 0.68, grit: 1 }); plain('mrGrey', '#77797a', { rough: 0.3, jw: 1.6, jh: 1 }); plain('mrCopp', '#7b9488', { tex: 'stucco', jw: 0, jh: 0, rough: 0.6 }); plain('mrIron', '#2f3431', { tex: 'stucco', jw: 0, jh: 0, rough: 0.5 });
  var W = { kind: 1, tex: 'stone', jw: 1.3, jh: 0.6, grit: 0.5, px: 1, py: 2, dep: 0.28, bl: 0.45, f0: 0.08, e: 0 };
  function win(n, o) { S(n, Object.assign({}, W, o)); }
  win('mrT', { tex: 'stucco', jw: 0, jh: 0, bay: 2.1, fh: 3.7, w: 1.4, h: 2.5, sill: 0.65, span: 1, wall: '#cfcaba', sp: '#b9b4a3', mu: '#4b4a45' });
  win('mrT2', { tex: 'stucco', jw: 0, jh: 0, bay: 6.6, fh: 5, w: 5.4, h: 3.1, sill: 0.7, n: 3, wall: '#cfcaba', mu: '#5a5b57', mw: 0.24 });
  win('mrTan', { tex: 'brick', jw: 0, jh: 0, bay: 3.4, fh: 3.7, w: 1.3, h: 2, sill: 0.9, wall: '#a48c69', mu: '#4b4a45' });
  win('mrM', { bay: 4.5, fh: 4.05, w: 3.5, h: 2.75, sill: 0.55, n: 3, mw: 0.16, span: 1, wall: '#cbc8be', sp: '#434a45', mu: '#434a45' });
  win('mrM8', { bay: 4.5, fh: 4.05, w: 2.9, h: 2.5, sill: 0.75, n: 2, mw: 0.12, py: 3, wall: '#cbc8be', mu: '#434a45' });
  win('mrM20', { bay: 2.4, fh: 4.3, w: 1.2, h: 2.4, sill: 0.95, wall: '#cbc8be', mu: '#434a45' });
  win('mrE', { bay: 4.2, fh: 4.05, w: 1.35, h: 2.35, sill: 0.85, jw: 1.1, jh: 0.68, grit: 1, wall: '#c6c2b6', mu: '#434a45' });
  win('mrG2', { bay: 4.4, fh: 4.8, w: 3.5, h: 2.7, sill: 0.9, n: 3, mw: 0.12, wall: '#77797a', mu: '#3a3d3e', rough: 0.3 });
  win('mrShow', { bay: 3.4, fh: 4.6, w: 3, h: 3.5, sill: 0.45, dep: 0.15, px: 1, py: 1, wall: '#77797a', mu: '#3a3d3e', rough: 0.3 });
  win('mrShowT', { bay: 3.4, fh: 4.6, w: 3, h: 3.5, sill: 0.45, dep: 0.15, px: 1, py: 1, wall: '#8a867c', mu: '#3a3d3e', rough: 0.4 });
  win('mrDoor', { bay: 2.4, fh: 3.25, w: 2.2, h: 3, sill: 0.1, n: 2, mw: 0.1, dep: 0.08, py: 1, wall: '#2f3431', mu: '#2f3431' }); plain('mrCol', '#9a9c98', { tex: 'stucco', jw: 0, jh: 0, metal: 0.7, rough: 0.3 });
  win('mrBrick', { tex: 'brick', jw: 0, jh: 0, bay: 3.9, fh: 4.05, w: 1.2, h: 1.9, sill: 1, wall: '#a99a80', mu: '#434a45' });

  // a street front, from its left end to its right as you look at it: where k stands for it, how wide it is
  function front(a, b) { var x = b[0] - a[0], z = b[1] - a[1], w = Math.hypot(x, z); return { a: a, b: b, w: w, at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], yaw: Math.atan2(-z / w, x / w), n: [-z / w, x / w] }; }
  function turn(c, P) { return P.map(function (v, i) { return c[i & 1] + v / 10; }); }
  function box(k, u, w, y0, y1, out, m, from) { from = from || 0; k.box(u, from + (out - from) / 2, w, out - from, y0, y1, m, { plain: true, under: true }); }
  function course(k, w, y, out, h, m) { box(k, 0, w + out, y, y + h * 0.5, out * 0.6, m); box(k, 0, w + out * 1.6, y + h * 0.5, y + h, out, m); }
  function wall(k, u0, u1, y0, y1, s, n, fl, z) { k.wall(u1, z || 0, u0, z || 0, y0, y1, s, n ? { n: n, fl: fl, e: 0 } : { plain: true }); }
  function hole(u, y, w, h, rise) { var P = [u - w / 2, y, u + w / 2, y], i, n = 8; for (i = 0; i <= n; i++) { var a = i / n * PI; P.push(u + Math.cos(a) * w / 2, y + h - rise + Math.sin(a) * rise); } return P; }
  // a slab before the wall with openings through it, so that the windows behind stand under arches
  function arches(k, u0, u1, y0, y1, H, m, off) { k.face(u0, 0, u1, 0, y0, [0, 0, u1 - u0, 0, u1 - u0, y1 - y0, 0, y1 - y0], H.map(function (h) { return h.map(function (v, i) { return i % 2 ? v - y0 : v - u0; }); }), m, { off: off, deep: off - 0.02, noFoot: true, fill: null }); }
  function gable(k, u, w, y, h, out, m, round) { var P = [[u - w / 2, y, out], [u + w / 2, y, out]], i; if (round) for (i = 1; i < 8; i++) P.push([u + Math.cos(i / 8 * PI) * w / 2, y + Math.sin(i / 8 * PI) * h, out]); else P.push([u, y + h, out]); k.poly(P, m, { n: [0, 0, 1] });
    for (i = 1; i < P.length; i++) { var p = P[i], q = P[(i + 1) % P.length]; k.poly([p, q, [q[0], q[1], 0], [p[0], p[1], 0]], m); } }
  function rail(k, u, w, y) { box(k, u, w, y - 0.22, y, 0.62, 'mrMarb', 0.3); box(k, u, w, y + 0.82, y + 0.9, 0.6, 'mrIron', 0.54); for (var i = 0; i <= 6; i++) box(k, u - w / 2 + 0.05 + i * (w - 0.1) / 6, 0.07, y, y + 0.84, 0.6, 'mrIron', 0.54); }
  function each(n, w) { var l = [], i; for (i = 0; i < n; i++) l.push((i + 0.5 - n / 2) * w / n); return l; }

  // the City's shops of a front stand a hand's breadth before the wall; where its list has none, a show window
  var ALL = [], given = null, was = V && V.realShops;
  if (was) V.realShops = function () { var l = was(); if (!l.length || given === l) return l; given = l; ALL.forEach(function (F) { var q = find(F); if (q) l.push({ r: ['', 0, 0, 0, F.H, F.br], a: shift(F, F.a), b: shift(F, F.b), f: q.f, t: q.t, g: G, front: false }); }); return l; };
  function shift(F, p) { return [p[0] + F.n[0] * 0.14, p[1] + F.n[1] * 0.14]; }
  function find(F) { var q = RP.Shopfront && RP.Shopfront.near ? RP.Shopfront.near(F.a, F.b) : null; return q && q.f.shops.length ? q : null; }
  function street(k, F, s) { var q = find(F), h = F.w / 2, u = 0; if (!q) return wall(k, -h, h, 0, G, s, Math.round(F.w / 3.4), 1); wall(k, -h, h, 0, G, s); q.f.shops.concat([null]).reduce(function (from, p) { var gap = p && p.K.name === 'none', x = u; if (p) u += p.c * F.w / q.f.nc; if (gap) return from < 0 ? x : from; if (from >= 0 && x - from > 1) wall(k, from - h, x - h, 0, G, s, Math.max(1, Math.round((x - from) / 3.4)), 1, 0.2); return -1; }, -1); }

  // the walls that look at no street, the roofs, and what stops a car
  function body(k, lv, F, side, up, cut) { lv.forEach(function (l) { var A = L.wound(l[2]), n = A.length / 2, i; for (i = 0; i < n; i++) { var j = (i + 1) % n, a = [A[i * 2], A[i * 2 + 1]], b = [A[j * 2], A[j * 2 + 1]]; if (cut && Math.hypot(a[0] - b[0], a[1] - b[1]) < 2.5 && a[0] < cut) continue; if (l[1] <= F[0].H + 0.1 && F.some(function (f) { return [a, b].every(function (p) { return Math.abs((p[0] - f.a[0]) * f.n[0] + (p[1] - f.a[1]) * f.n[1]) < 0.5; }); })) continue; k.wall(a[0], a[1], b[0], b[1], l[0], l[1], l[0] >= F[0].H - 0.1 ? up : side, { t: 0.5 }); } k.cap(A, l[1], 'gravel'); k.hull(A, l[0], l[1]); }); }

  // ------------------------------------------------------------------ 1790 Broadway
  var o = L.by.usrubber, R = [-172.6, -1028.7], base = turn(R, [-189, -128, -71, 160, 190, 160, 189, -150, -170, -150, -184, -145]);
  if (o) (function () {
    var H = 82.6, ups = turn(R, [-189, -128, -71, 160, 190, 160, 190, 72, 101, 66, 101, 10, 149, 10, 152, 16, 190, 10, 189, -150, -170, -150, -184, -145]), pent = turn(R, [-83, -119, -83, 103, -13, 99, -12, 160, 123, 160, 123, -52, 52, -52, 52, -119]);
    var F = [front([-191.5, -1041.5], [-179.7, -1012.7]), front([-153.7, -1043.7], [-189.6, -1043.7])]; F.forEach(function (f) { f.H = H; f.br = 'grey'; ALL.push(f); }); F[0].c = 5; F[1].c = 6;
    var y3 = 9.4, f = 4.05, Y = function (n) { return y3 + (n - 3) * f; };   // the floor of a storey
    o.shell = function (k) {
      body(k, [[0, 50.1, base], [50.1, H, ups], [H, 88.5, pent]], F, 'mrBrick', 'mrBrick', -185);   // (the two short sides at the corner: the drum below)
      F.forEach(function (g) {
        k.at(g.at[0], g.at[1], g.yaw); var h = g.w / 2, e = 4.2, w = g.w - e * 2, bw = w / g.c, B = each(g.c, w), P = B.map(function (u) { return u - bw / 2; }).concat([w / 2]);
        street(k, g, 'mrShow'); wall(k, -h, h, G, y3, 'mrG2', g.c + 2, 1); course(k, g.w, y3 - 0.25, 0.4, 0.6, 'mrMarb');
        [-1, 1].forEach(function (s) { var a = s < 0 ? -h : w / 2, b = s < 0 ? -w / 2 : h, c = (a + b) / 2; wall(k, a, b, y3, Y(20), 'mrE', 1, 17, 0.3); [Y(9), Y(11), Y(13), Y(15), Y(17)].forEach(function (y) { rail(k, c, 1.9, y + 0.7); }); box(k, c, 2.6, Y(8) - 1, Y(8) - 0.1, 0.62, 'mrMarb', 0.3); rail(k, c, 2.4, Y(8) + 0.1); gable(k, c, 2.2, Y(9) - 0.75, 0.7, 0.62, 'mrMarb', true); k.wall(s < 0 ? b : a, s < 0 ? 0 : 0.3, s < 0 ? b : a, s < 0 ? 0.3 : 0, y3, Y(20), 'mrMarb', { plain: true }); });
        wall(k, -w / 2, w / 2, y3, Y(8), 'mrM', g.c, 5); wall(k, -w / 2, w / 2, Y(8), Y(9), 'mrM8', g.c, 1); wall(k, -w / 2, w / 2, Y(9), Y(20), 'mrM', g.c, 11);
        P.forEach(function (u) { box(k, u, 0.8, y3, Y(20), 0.32, 'mrMarb'); box(k, u, 0.34, Y(4), Y(20) - 0.6, 0.42, 'mrMarb', 0.3); });
        [7, 10, 16, 19].forEach(function (n) { arches(k, -w / 2, w / 2, Y(n) + 2.2, Y(n + 1), B.map(function (u) { return hole(u, Y(n) + 2.24, bw - 0.8, n === 19 ? 1.1 : 1.35, n === 19 ? 0.05 : 0.6); }), 'mrMarb', 0.3); });
        B.forEach(function (u, i) { box(k, u, bw - 0.9, Y(4) - 0.85, Y(4) - 0.6, 0.5, 'mrMarb'); gable(k, u, bw - 0.9, Y(4) - 0.6, 0.85, 0.5, 'mrMarb', !(i & 1)); [4, 9, 11, 17].forEach(function (n) { rail(k, u, bw - 0.9, Y(n) + 0.3); }); });
        course(k, g.w, Y(8) - 0.35, 0.55, 0.7, 'mrMarb'); course(k, g.w, Y(9) - 0.35, 0.6, 0.75, 'mrMarb'); course(k, g.w, Y(20) - 0.3, 0.6, 0.7, 'mrMarb');
        wall(k, -h, h, Y(20), H, 'mrM20', 12, 1, 0.3);
      }); k.at();
      // the round corner: a drum that touches both fronts, on two columns at the door
      var n0 = F[0].n, n1 = F[1].n, p = F[0].a, z = -1043.7 + 3, r = 3, t = (z - p[1]) * n0[1], x = p[0] - (r + t) / n0[0] * -1; x = p[0] + (-r - t) / n0[0];
      k.lathe(x, z, [[0.02, G], [r + 0.02, G], [r + 0.02, y3 - 0.2], [r + 0.45, y3], [r + 0.45, y3 + 0.35], [r + 0.3, y3 + 0.4]], 40, 'mrGrey'); k.lathe(x, z, [[r + 0.3, y3 + 0.4], [r + 0.3, Y(8) - 0.3], [r + 0.8, Y(8)], [r + 0.8, Y(8) + 0.3], [r + 0.3, Y(8) + 0.35], [r + 0.3, Y(9) - 0.3], [r + 0.85, Y(9)], [r + 0.85, Y(9) + 0.35], [r + 0.3, Y(9) + 0.4], [r + 0.3, Y(20) - 0.3], [r + 0.85, Y(20)], [r + 0.85, Y(20) + 0.35], [r + 0.3, Y(20) + 0.4], [r + 0.3, H]], 40, 'mrRust');
var a = Math.atan2(n0[0] + n1[0], n0[1] + n1[1]); k.at(x + Math.sin(a) * r, z + Math.cos(a) * r, a); k.box(0, -1, 4.6, 0.8, 0, G, 'mrGrey', { plain: true }); k.wall(1.2, -0.54, -1.2, -0.54, 0.05, 3.3, 'mrDoor', { n: 1, fl: 1, e: 0 }); [-1.4, 1.4].forEach(function (u) { k.lathe(u, -0.7 + 0.35, [[0.28, 0], [0.28, G]], 12, 'mrCol'); }); k.at();
      // the eave, with its brackets
      k.cornice(base, H - 0.6, [[0, 0], [0.6, 0.35], [0.75, 0.9], [2.3, 1.15], [2.3, 1.7], [0, 2]], 'mrCopp'); k.cap(L.grow(base, 0.2), H + 1.4, 'mrCopp');
      F.forEach(function (g) { k.at(g.at[0], g.at[1], g.yaw); for (var n = Math.round(g.w / 1.3), i = 0; i < n; i++) box(k, (i + 0.5 - n / 2) * g.w / n, 0.3, H - 0.25, H + 0.6, 1.8, 'mrCopp', 0.3); }); k.at();
    };
    o.detail = undefined; o.high = 60;
  })();

  // ------------------------------------------------------------------ 1760 Broadway
  var d = L.by.demarest, C = [-125.5, -932.9];
  if (d) (function () {
    var H = 35.8, low = turn(C, [-286, -159, -148, 199, 4, 188, 6, 168, 132, 168, 131, -186, -263, -185]), mid = turn(C, [-111, 59, -111, 132, 108, 131, 109, 113, 132, 113, 132, -126, 56, -126, 56, 10, 32, 10, 32, -68, -12, -68, -12, -17, -29, -22, -29, 58]);
    var F = [front([-154.1, -948.8], [-140.3, -913]), front([-112.4, -951.5], [-151.8, -951.4]), front([-151.8, -951.4], [-154.1, -948.8])]; F.forEach(function (f) { f.H = H; f.br = 'cream'; }); ALL.push(F[0], F[1]);
    d.shell = function (k) {
      body(k, [[0, H, low], [H, 39.2, mid], [39.2, 50.5, mid]], F, 'mrTan', 'mrTan'); var y2 = 9.9, f = 3.7, Y = function (n) { return y2 + (n - 3) * f; };
      F.forEach(function (g, q) {
        k.at(g.at[0], g.at[1], g.yaw); var h = g.w / 2, n = q === 2 ? 1 : 5, B = each(n, g.w), bw = g.w / n, m = q === 2 ? 2 : 3, ww = (bw - 1) / m;
        if (q === 2) { wall(k, -h, h, 0, y2, 'mrTerra'); k.wall(1.15, 0.04, -1.15, 0.04, 0.05, 3.3, 'mrDoor', { n: 1, fl: 1, e: 0 }); k.wall(1.15, 0.04, -1.15, 0.04, 3.3, 4.3, 'mrIron', { plain: true }); k.wall(1.2, 0.04, -1.2, 0.04, 5.7, 8.8, 'mrDoor', { n: 1, fl: 1, e: 0 }); arches(k, -h, h, 0, y2, [hole(0, 0.05, 2.3, 4.2, 1.1), hole(0, 5.8, 2.3, 2.9, 0.05)], 'mrTerra', 0.3); } else { street(k, g, 'mrShowT'); wall(k, -h, h, G, y2, 'mrT2', n, 1); }
        course(k, g.w, y2 - 0.3, 0.45, 0.65, 'mrTerra'); wall(k, -h, h, y2, H, 'mrT', n * m, 7);
        B.forEach(function (u, i) {
          arches(k, u - bw / 2, u + bw / 2, Y(9) + 1.5, H, [0, 1, 2].slice(0, m).map(function (j) { return hole(u + (j + 0.5 - m / 2) * ww, Y(9) + 1.54, ww - 0.5, 1.75, (ww - 0.5) / 2); }), 'mrTerra', 0.3);
          for (var j = 1; j < m; j++) k.lathe(u + (j - m / 2) * ww, 0.12, [[0.2, y2], [0.12, y2 + 0.3], [0.12, Y(9) + 1.3], [0.22, Y(9) + 1.5]], 6, 'mrTerra');
          box(k, u, bw - 1, Y(5) - 0.5, Y(5) - 0.15, 0.3, 'mrTerra');
          gable(k, u, bw - 1.1, H + 0.5, q === 2 ? 1.6 : 2.2, 0.3, 'mrTerra'); k.box(u, -0.2, bw - 1.1, 0.4, H, H + 0.55, 'mrTerra', { plain: true }); k.lathe(u, 0.2, [[0.55, H + 1.1], [0.55, H + 1.12], [0, H + 1.13]], 4, 'mrTerra');
          if (!q && i === 3) { var P = [u - 2.5, 0, u - 1.6, 1.2, u + 1.6, 1.2, u + 2.5, 0]; P = L.wound(P); k.prism(P, Y(5) + 0.2, Y(8), 'mrT', { fl: 3 }); k.cap(P, Y(5) + 0.2, 'mrTerra', { down: true }); k.cornice(P, Y(8) - 0.2, [[0, 0], [0.25, 0.15], [0.25, 0.4], [0.05, 0.5], [0.05, 1.3], [-0.2, 1.3]], 'mrTerra'); k.cap(P, Y(8), 'mrTerra'); }
        });
        // the buttresses: thick for two floors, slim above, a crocketed point on the roof
        for (var i = 0; i <= n; i++) { var u = Math.max(-h + 0.45, Math.min(h - 0.45, -h + i * bw)); if (q === 2) continue; box(k, u, 1, 0, y2 - 0.3, 0.45, 'mrTerra'); gable(k, u, 1.1, y2 + 0.35, 0.9, 0.5, 'mrTerra'); box(k, u, 0.7, y2, H + 0.6, 0.42, 'mrTerra'); box(k, u, 0.3, y2, H + 0.6, 0.6, 'mrTerra', 0.4); k.lathe(u, 0.1, [[0.5, H + 0.6], [0.42, H + 0.9], [0.12, H + 2.9], [0.2, H + 3], [0, H + 3.4]], 4, 'mrTerra', { flat: true }); }
      }); k.at();
      k.parapet(low, H, 0.9, 'mrTerra', 0.35); k.cornice(mid, 50.2, [[0, 0], [0.5, 0.3], [0.5, 0.7], [0, 0.9]], 'mrTerra');
    };
    d.detail = undefined; d.high = 50;
  })();
})();
