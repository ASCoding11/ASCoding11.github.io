/*
 * Bigger pieces for the Villages and the Lower East Side (on top of villagekit.js and villagehouse.js): churches, towers, stone and brick blocks.
 *
 *   V.on(a, b)                        the frame of a front as numbers: .l its length, .p(x, z) a point of it in the world (z toward the street)
 *   V.church(k, near, o)              a nave with a gabled front: o.a, o.b the front's foot (left, right), o.d how deep, o.e the eaves, o.r the ridge, o.s wall,
 *                                     o.t trim, o.rf roof, o.g glass, o.n bays, o.w [y, width, height] of the side windows, o.round round heads, o.ais { w, e } aisles
 *   V.tower(k, near, F, o)            a square tower in that frame: o.x0, o.x1, o.z0, o.z1, o.st stages [y0, y1, style, { n, w, h, y, kind }], o.t trim, o.but buttresses
 *   V.block(k, P, L, C, o)            an outline in layers: L [y0, y1, style, floors], C cornices [y, height, depth, style], o.blind points whose sides have no windows
 *   V.trims(k, a, b, o)               sills and heads of one front's windows, on the same grid as its wall
 *   V.wallLine(k, pts, h, t, s, cap)  a garden wall along points, solid
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, PI = Math.PI, P0 = { plain: true };
  S('vMarble', { kind: 0, tex: 'stone', wall: '#c4c0b5', rough: 0.8 });

  V.on = function (a, b) { var dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l; return { a: a, b: b, l: l, p: function (x, z) { return [a[0] + ux * x - uz * z, a[1] + uz * x + ux * z]; } }; };
  var outline = function (o, u, y, w, h) { return o.round ? V.round(u, y, w, h) : V.pointed(u, y, w, h, 4, o.q); };
  V.opening = function (k, near, o, u, y, w, h, z) {   // one church window: glass in the shell, stone in the detail
    z = z || 0; if (!near) { V.pane(k, outline(o, u, y, w, h), z + 0.03, o.g); return; }
    if (o.round) V.ring(k, u, y + h, w, w * 0.12, z + 0.1, o.t, { n: 8, inner: false }); else V.hood(k, u, y + h, w, w * 0.11, z + 0.12, o.t, 4, o.q); V.slab(k, u - w * 0.62, u + w * 0.62, y - 0.22, y, z + 0.2, o.t, { under: true, z0: z }); if (w > 1.5) { if (o.round) V.slab(k, u - 0.05, u + 0.05, y, y + h + w / 2, z + 0.08, o.t, { z0: z }); else V.tracery(k, u, y, w * 0.96, h, w > 2.6 ? 3 : 2, z + 0.09, o.t, w * 0.045); }
  };
  V.church = function (k, near, o) {
    var F = V.on(o.a, o.b), w = F.l, d = o.d, e = o.e, r = o.r, n = o.n || 5, i, A = o.ais, x0 = A ? A.w : 0, x1 = w - x0, W = o.w || [2.4, 1.5, 3.6], wall = function (side, x, z0, z1, y0, y1, win) {
      var a = side ? F.p(x, z0) : F.p(x, z1), b = side ? F.p(x, z1) : F.p(x, z0), l = V.front(k, a, b), m = (z0 - z1) / n, i; if (!near) k.wall(l, 0, 0, 0, y0, y1, o.s);
      for (i = 0; i < n; i++) if (win) V.opening(k, near, o, (i + 0.5) * m, win[0], win[1], win[2]);
      for (i = 0; i <= n; i++) if (!near && o.but !== false) { V.slab(k, Math.max(0, i * m - 0.35), Math.min(l, i * m + 0.35), y0, y0 + (y1 - y0) * 0.62, 0.7, o.s); V.slab(k, Math.max(0, i * m - 0.35), Math.min(l, i * m + 0.35), y0 + (y1 - y0) * 0.62, y0 + (y1 - y0) * 0.85, 0.35, o.s); }
      V.run(k, 0, l, y1 - 0.45, V.belt(0.45, 0.3), o.t);
    };
    if (!near) { k.at(); V.hard(k, [].concat(F.p(0, 0), F.p(w, 0), F.p(w, -d), F.p(0, -d)), 0, A ? A.e : e); if (A) V.hard(k, [].concat(F.p(x0, 0), F.p(x1, 0), F.p(x1, -d), F.p(x0, -d)), 0, e); }
    wall(1, x1, 0, -d, A ? A.e + 1 : 0, e, A ? o.cw || [A.e + 1.4, W[1] * 0.8, W[2] * 0.45] : W); wall(0, x0, 0, -d, A ? A.e + 1 : 0, e, A ? o.cw || [A.e + 1.4, W[1] * 0.8, W[2] * 0.45] : W);
    if (A) { wall(1, w, 0, -(A.d || d), 0, A.e, W); wall(0, 0, 0, -(A.d || d), 0, A.e, W); }
    if (!near) {
      var gab = function (z, s) { return s > 0 ? [[x0, 0, z], [x1, 0, z], [x1, e, z], [(x0 + x1) / 2, r, z], [x0, e, z]] : [[x1, 0, z], [x0, 0, z], [x0, e, z], [(x0 + x1) / 2, r, z], [x1, e, z]]; };
      V.front(k, o.a, o.b); k.poly(gab(0, 1), o.s); k.poly(gab(-d, -1), o.s); var xm = (x0 + x1) / 2; [[x0 - 0.4, e - 0.1, xm, r], [xm, r, x1 + 0.4, e - 0.1]].forEach(function (q) { k.quad([q[0], q[1], 0.2], [q[2], q[3], 0.2], [q[2], q[3], -d - 0.2], [q[0], q[1], -d - 0.2], o.rf, P0); });
      if (A) { var ad = A.d || d; [[-0.3, x0, 1], [x1, w + 0.3, 0]].forEach(function (q) { var y0 = q[2] ? A.e : A.e + 2, y1 = q[2] ? A.e + 2 : A.e; k.poly([[q[0], 0, 0], [q[1], 0, 0], [q[1], y1 + 0.4, 0], [q[0], y0 + 0.4, 0]], o.s); k.quad([q[0], y0, 0.1], [q[1], y1, 0.1], [q[1], y1, -ad], [q[0], y0, -ad], o.rf, P0); k.poly([[q[1], 0, -ad], [q[0], 0, -ad], [q[0], y0, -ad], [q[1], y1, -ad]], o.s); }); }
      
    } else { V.front(k, o.a, o.b); xm = (x0 + x1) / 2; V.stroke(k, x0 - 0.2, e, xm, r + 0.1, 0.5, 0.25, o.t); V.stroke(k, xm, r + 0.1, x1 + 0.2, e, 0.5, 0.25, o.t); }
    V.front(k, o.a, o.b); return F;
  };
  V.tower = function (k, near, F, o) {
    var c = [[[o.x0, o.z1], [o.x1, o.z1]], [[o.x1, o.z1], [o.x1, o.z0]], [[o.x1, o.z0], [o.x0, o.z0]], [[o.x0, o.z0], [o.x0, o.z1]]], t = o.t;
    c.forEach(function (q, j) { if (o.skip && o.skip.indexOf(j) >= 0) return; var l = V.front(k, F.p(q[0][0], q[0][1]), F.p(q[1][0], q[1][1])); o.st.forEach(function (s, m) { var y0 = s[0], y1 = s[1], w = s[3], i; if (!near) k.wall(l, 0, 0, 0, y0, y1, s[2]); V.run(k, 0, l, y1 - 0.4, V.belt(0.4, 0.35), t); if (w && !(w.only != null && w.only !== j)) for (i = 0; i < w.n; i++) V.opening(k, near, Object.assign({}, o, { round: w.round == null ? o.round : w.round, g: w.g || o.g }), l * (i + 0.5) / w.n, w.y, w.w, w.h); });
      if (o.but && !near) [[0, o.but], [l - o.but, l]].forEach(function (x) { var H = o.st[o.st.length - 1][1]; [[0, 0.5, 0.9], [0.5, 0.78, 0.6], [0.78, 0.97, 0.32]].forEach(function (y) { V.slab(k, x[0], x[1], H * y[0], H * y[1], y[2], o.st[0][2]); }); }); });
    V.front(k, F.a, F.b); return [(o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2];
  };
  V.crenels = function (k, F, x0, x1, z0, z1, y, h, s) { [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]].forEach(function (q) { var l = V.front(k, F.p(q[0][0], q[0][1]), F.p(q[1][0], q[1][1])), n = Math.max(3, Math.round(l / 1.3)), i; V.slab(k, 0, l, y, y + h * 0.45, 0.12, s, { z0: -0.35, under: true }); for (i = 0; i < n; i++) V.slab(k, (i + 0.2) * l / n, (i + 0.8) * l / n, y + h * 0.45, y + h, 0.12, s, { z0: -0.35 }); }); V.front(k, F.a, F.b); };
  V.block = function (k, P, A, C, o) {
    o = o || {}; P = L.wound(P); var bl = (o.blind || []).map(function (q) { return V.facing(P, q[0], q[1]); }), ea = bl.length ? function (i) { return bl.indexOf(i) >= 0 ? { s: o.party || 'vParty' } : null; } : null;
    A.forEach(function (q, i) { var p = { fl: q[3] || 1 }; if (ea) p.each = ea; if (i === A.length - 1 || q[4]) p.top = 'vTar'; k.prism(P, q[0], q[1], q[2], p); }); (C || []).forEach(function (c) { k.cornice(P, c[0], c[4] ? V.belt(c[1], c[2]) : V.crown(c[1], c[2]), c[3]); }); return P;
  };
  V.trims = function (k, a, b, o) {   // y0, fh, fl, n, e, w, h, sill, s; arch: rings for round heads; key
    var l = V.front(k, a, b), e = o.e == null ? 0.25 : o.e, n = o.n || Math.max(1, Math.round((l - 2 * e) / o.bay)), bw = (l - 2 * e) / n, i, j, w = o.w * (o.bay ? bw / o.bay : 1); for (j = 0; j < o.fl; j++) for (i = 0; i < n; i++) { var x = e + (i + 0.5) * bw, y = o.y0 + j * o.fh; if (o.sill !== false) V.slab(k, x - w * 0.62, x + w * 0.62, y + o.sl - 0.16, y + o.sl, 0.16, o.s, { under: true });
      if (o.arch) V.ring(k, x, y + o.sl + o.h - w / 2, w, o.t || 0.22, 0.1, o.s, { n: 7, inner: false, key: o.key }); else V.slab(k, x - w * 0.62, x + w * 0.62, y + o.sl + o.h, y + o.sl + o.h + 0.28, 0.08, o.s, { under: true }); } return l;
  };
  // a pediment with its field filled
  V.ped = function (k, x, y, z, w, h, d, s, b) { var a = w / 2 + d, t = h * (1 + 2 * d / w); k.pediment(x, y, z, w, h, d, s, b); k.poly([[x - a, y, z + 0.03], [x + a, y, z + 0.03], [x, y + t, z + 0.03]], b); return k; };
  V.wallLine = function (k, pts, h, t, s, cap) { for (var i = 0; i + 1 < pts.length; i++) { var l = V.front(k, pts[i], pts[i + 1]); k.box(l / 2, -t / 2, l, t, 0, h, s, { plain: false }); k.box(l / 2, -t / 2, l + t * 0.4, t * 1.4, h, h + 0.18, cap || 'tstone', P0); V.solid(k, 0, l, -t, 0, 0, h); } };
})();
