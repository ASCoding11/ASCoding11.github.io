/*
 * E.photo(id, o): a house put together from what a photograph of it shows, a few lines each. Used by lowereastcorners.js and later files of the Lower East Side.
 *   o.P outline · o.H roof · o.cut · o.s style of the plain sides · o.par parapet · o.fr fronts, each { at: a point on its street, w: wall, base: [height, style], n or xs: windows across (xs: 0 to 1),
 *   rows: [{ y: [foot, head], w: width, h: head, t: trim, g: glass, f: frame, sur: 1 a moulding round it, xs, sill: 0 none }], bands: [[y0, y1, d, style]], piers: [[x 0 to 1, width, y0, y1, d, style]],
 *   cor: [y0, h, d, style], esc: [[x 0 to 1, width, [landings], style]], sh: fn(k, l) in the shell, more: fn(k, l) in the detail }
 *   head: flat (a lintel), cap (a shelf on two ends), arch (round), seg (a flat arch), ped (a gable), key (a flat arch of stones with a keystone), none
 *   o.rc a round corner between front 0 (left) and front 1: { C: its point, R, w: wall, fs: windows on it (0 to 1), hw: half a window, rows, bands: [[y0, y1, d, style]], base }
 *   o.more: more pieces of detail
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, E = RP.LowerEast, P0 = { plain: true }, PI = Math.PI, U = E.kit = {}, S = L.style;
  S('lphG', { kind: 1, bay: 1, fh: 2, w: 0.98, h: 1.96, sill: 0.02, px: 1, py: 1, fr: 0.03, dep: 0.05, tex: 'stucco', wall: '#22272a', mu: '#22272a', bl: 0.4, lit: 1, e: 0 }); S('lphK', { bay: 1.8, fh: 3, w: 1.77, h: 2.97, bl: 0.05, lit: 1.4 }, 'lphG'); S('lphF', { kind: 0, tex: 'stucco', wall: '#24292b', rough: 0.5 }); S('lphW', { kind: 0, tex: 'stucco', wall: '#cfccc2', rough: 0.6 });
  U.GLASS = { lphG: 1, lphK: 1 };
  var glass = function (s) { return U.GLASS[s] || (L.S[s] && L.S[s].kind === 1); };
  U.flat = function (k, a, b, y0, y1, z, s) { if (b - a < 0.02 || y1 - y0 < 0.02) return; if (glass(s)) V.pane(k, [a, y0, b, y0, b, y1, a, y1], z, s); else k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], s, P0); };
  U.arch = function (k, x, y0, y1, w, z, s, h, n) { var P = [x - w / 2, y0, x + w / 2, y0], i; h = h || w / 2; n = n || 10; for (i = 0; i <= n; i++) P.push(x + Math.cos(PI * i / n) * w / 2, y1 + Math.sin(PI * i / n) * h); if (glass(s)) V.pane(k, P, z, s); else { var q = []; for (i = 0; i < P.length; i += 2) q.push([P[i], P[i + 1], z]); k.poly(q, s, { n: [0, 0, 1] }); } };
  U.band = function (k, x, y, w, t, z, d, s, h, n) { h = h || w / 2; n = n || 10; for (var i = 0; i < n; i++) { var p = PI * i / n, q = PI * (i + 1) / n, c = function (g, e, Z) { return [x + Math.cos(g) * (w / 2 + e), y + Math.sin(g) * (h + e), Z]; }, m = (p + q) / 2; k.quad(c(p, 0, z + d), c(p, t, z + d), c(q, t, z + d), c(q, 0, z + d), s, { n: [0, 0, 1], plain: true }); k.quad(c(p, t, z + d), c(p, t, z), c(q, t, z), c(q, t, z + d), s, { n: [Math.cos(m), Math.sin(m), 0], plain: true }); } };
  // a few Chinese characters for our own signs, stroke by stroke on the letters' field (4 wide, 6 high): work, person, middle, heart, big, mountain, firm, gold, jade, sky, water, rice, tea
  (function (G) { Object.keys(G).forEach(function (c) { if (!V.glyphs[c]) V.glyphs[c] = G[c].split('|').map(function (l) { return l.split(' ').map(function (p) { return p.split(',').map(Number); }); }); }); })({
    '工': '0.4,5.2 3.6,5.2|2,5.2 2,0.6|0,0.6 4,0.6', '人': '2.1,5.8 1.9,3.6 0.1,0.2|1.9,3.6 3.9,0.2', '中': '0.4,4.6 3.6,4.6 3.6,2 0.4,2 0.4,4.6|2,6 2,0', '心': '0.5,3.2 0.1,1.2|1.2,3.8 1.2,0.9 1.7,0.3 3,0.3 3.2,1.4|2,4.8 2.4,3.8|3.3,3.6 3.9,2', '大': '0.1,3.9 3.9,3.9|2,5.9 1.9,3.6 0.1,0.2|2,3.6 3.9,0.2', '山': '2,5.6 2,0.7|0.3,3.8 0.3,0.7 3.7,0.7|3.7,3.8 3.7,0.2',
    '行': '1.3,5.8 0.1,4.4|1.4,4.2 0.1,2.6|0.9,3.3 0.9,0.1|1.9,5.1 3.8,5.1|1.7,3.4 4,3.4|3.1,3.4 3.1,0.3 2.4,0.7', '金': '2,5.9 0.1,3.9|2,5.9 3.9,3.9|1,3.7 3,3.7|0.6,2.5 3.4,2.5|2,3.7 2,0.4|0.9,1.8 1.3,0.9|3.1,1.8 2.7,0.9|0.1,0.3 3.9,0.3', '玉': '0.4,5.3 3.6,5.3|0.6,3.1 3.4,3.1|2,5.3 2,0.6|0.1,0.6 3.9,0.6|2.7,2.2 3.3,1.4', '天': '0.5,5.3 3.5,5.3|0.1,3.4 3.9,3.4|2,5.3 1.9,3.2 0.1,0.2|2,3.2 3.9,0.2',
    '水': '2,5.9 2,0.4 1.4,0.8|0.2,4 1.5,4 0.1,1|3.6,4.6 2.2,3.3 3.9,0.5', '米': '0.7,5.5 1.3,4.2|3.3,5.5 2.7,4.2|0.1,3.6 3.9,3.6|2,5.9 2,0.1|1.9,3.5 0.1,0.8|2.1,3.5 3.9,0.8', '茶': '0.2,5.3 3.8,5.3|1.3,5.9 1.3,4.8|2.7,5.9 2.7,4.8|2,4.8 0.1,3|2,4.8 3.9,3|0.7,2.6 3.3,2.6|2,3.6 2,0.1|1.5,1.8 0.4,0.6|2.5,1.8 3.6,0.6' });
  var flat = U.flat, arch = U.arch, band = U.band;
  U.pane = function (k, x, r) { var w = r.w / 2, s = r.g || 'lphG'; if (r.h === 'arch') arch(k, x, r.y[0], r.y[1] - w, r.w, 0.03, s, 0, 8); else if (r.h === 'seg') arch(k, x, r.y[0], r.y[1] - r.w * 0.16, r.w, 0.03, s, r.w * 0.16, 6); else flat(k, x - w, x + w, r.y[0], r.y[1], 0.03, s); };
  U.win = function (k, x, r) {
    var w = r.w / 2, a = r.y[0], b = r.y[1], t = r.t, f = r.f || 'lphF', m = r.mid || 0.5, i, u = { under: true }, e = r.sur ? 0.2 : 0; if (r.bars !== 0) { V.slab(k, x - w, x + w, a + (b - a) * m - 0.035, a + (b - a) * m + 0.035, 0.09, f, { z0: 0.03, under: true }); for (i = 1; i < (r.bars || 1); i++) flat(k, x - w + i * r.w / r.bars - 0.035, x - w + i * r.w / r.bars + 0.035, a, b, 0.08, f); } [-1, 1].forEach(function (d) { flat(k, x + d * w - 0.045, x + d * w + 0.045, a, r.h === 'arch' ? b - w : b, 0.07, f); });
    if (!t) return; if (r.sill !== 0) V.slab(k, x - w - 0.1 - e, x + w + 0.1 + e, a - 0.15, a, 0.16, t, u); if (r.sur) [-1, 1].forEach(function (d) { V.slab(k, x + d * (w + 0.1) - 0.1, x + d * (w + 0.1) + 0.1, a, r.h === 'arch' ? b - w : b, 0.12, t, { top: false }); });
    if (r.h === 'flat') V.slab(k, x - w - 0.15, x + w + 0.15, b, b + 0.28, 0.08, t, u);
    else if (r.h === 'cap') { V.slab(k, x - w - 0.12, x + w + 0.12, b, b + 0.24, 0.14, t, u); V.slab(k, x - w - 0.24, x + w + 0.24, b + 0.24, b + 0.36, 0.3, t, u); [-1, 1].forEach(function (d) { V.slab(k, x + d * (w + 0.1) - 0.08, x + d * (w + 0.1) + 0.08, b - 0.22, b + 0.24, 0.22, t, u); }); }
    else if (r.h === 'arch') { band(k, x, b - w, r.w, 0.22, 0, 0.14, t, 0, 8); V.slab(k, x - 0.09, x + 0.09, b - 0.02, b + 0.34, 0.22, t, u); [-1, 1].forEach(function (d) { V.slab(k, x + d * (w + 0.12) - 0.14, x + d * (w + 0.12) + 0.14, b - w - 0.16, b - w, 0.18, t, u); }); }
    else if (r.h === 'seg') { band(k, x, b - r.w * 0.16, r.w + 0.1, 0.24, 0, 0.14, t, r.w * 0.16, 6); [-1, 1].forEach(function (d) { V.slab(k, x + d * (w + 0.12) - 0.12, x + d * (w + 0.12) + 0.12, b - r.w * 0.16 - 0.25, b - r.w * 0.16 + 0.06, 0.18, t, u); }); }
    else if (r.h === 'ped') { V.slab(k, x - w - 0.22, x + w + 0.22, b, b + 0.2, 0.22, t, u); k.poly([[x - w - 0.22, b + 0.2, 0.2], [x + w + 0.22, b + 0.2, 0.2], [x, b + 0.62, 0.2]], t, { n: [0, 0, 1] }); }
    else if (r.h === 'key') { [[-1, -0.72], [-0.72, -0.28], [0.28, 0.72], [0.72, 1]].forEach(function (q) { V.slab(k, x + q[0] * (w + 0.12), x + q[1] * (w + 0.12) - 0.03, b, b + 0.34, 0.05, t); }); V.slab(k, x - 0.14, x + 0.14, b - 0.04, b + 0.46, 0.14, t, u); }
  };
  function xs(f, r) { var o = [], n = r.n || f.n, i; if (r.xs || (f.xs && !r.n)) return r.xs || f.xs; for (i = 0; i < n; i++) o.push((i + 0.5) / n); return o; }
  U.round = function (C, A, B, R) {                                  // the corner C between a front that comes from A (left) and one that goes to B (right), rounded with R
    function u(q) { var l = Math.hypot(q[0] - C[0], q[1] - C[1]); return [(q[0] - C[0]) / l, (q[1] - C[1]) / l]; } var a = u(A), b = u(B), d = a[0] * b[0] + a[1] * b[1], t = R / Math.tan(Math.acos(d) / 2), t0 = [C[0] + a[0] * t, C[1] + a[1] * t], t1 = [C[0] + b[0] * t, C[1] + b[1] * t], h = Math.hypot(a[0] + b[0], a[1] + b[1]), m = R / Math.sin(Math.acos(d) / 2), c = [C[0] + (a[0] + b[0]) / h * m, C[1] + (a[1] + b[1]) / h * m];
    var g0 = Math.atan2(t0[1] - c[1], t0[0] - c[0]), g = Math.atan2(t1[1] - c[1], t1[0] - c[0]) - g0; while (g > PI) g -= 2 * PI; while (g < -PI) g += 2 * PI; var o = { c: c, t0: t0, t1: t1, R: R, arc: [] }, i;
    o.on = function (f, r) { var q = g0 + g * f; return [c[0] + Math.cos(q) * r, c[1] + Math.sin(q) * r]; }; for (i = 0; i <= 6; i++) { var p = o.on(i / 6, R); o.arc.push(p[0], p[1]); }
    o.chord = function (k, f, half, r) { var e = half / r / Math.abs(g); return V.front(k, o.on(f - e, r), o.on(f + e, r)); }; o.ring = function (k, pr, s, n) { k.at(); k.lathe(c[0], c[1], pr.map(function (a) { return [R + a[0], a[1]]; }), n || 24, s); }; return o;
  };
  E.photo = function (id, o) {
    var P = L.wound(o.P), rc = o.rc, K = rc && rc.K, F = o.fr.map(function (f) { var i = f.i == null ? V.facing(P, f.at[0], f.at[1]) : f.i; return { i: i, e: V.side(P, i), f: f }; }), c = [0, 0], i; for (i = 0; i < P.length; i += 2) { c[0] += P[i] * 2 / P.length; c[1] += P[i + 1] * 2 / P.length; }
    function on(k, q) { return V.front(k, q.e[0], q.e[1]); }
    var d = { local: true, x: o.x || c[0], z: o.z || c[1], near: o.near || 110, high: o.high || o.H + 2, cut: o.cut, outline: P,
      shell: function (k) {
        V.body(k, P, o.H, { fronts: F.map(function (q) { return q.i; }), s: o.s || 'vParty', par: o.par == null ? 0.4 : o.par, top: o.top });
        F.forEach(function (q) { var f = q.f, l = on(k, q), b = f.base ? f.base[0] : 0, T = f.H || o.H; if (b) flat(k, 0, l, 0, b, 0, f.base[1]); if (f.w) flat(k, 0, l, b, T, 0, f.w); (f.rows || []).forEach(function (r) { xs(f, r).forEach(function (t) { U.pane(k, t * l, r); }); }); if (f.cor) V.run(k, f.cor[4] || 0, l - (f.cor[5] || 0), f.cor[0], V.crown(f.cor[1], f.cor[2]), f.cor[3]); if (f.sh) f.sh(k, l); });
        if (rc) { K.ring(k, [[0.02, 0], [0.02, rc.base ? rc.base[0] : 0]], rc.base ? rc.base[1] : rc.w); K.ring(k, [[0.02, rc.base ? rc.base[0] : 0], [0.02, o.H], [-rc.K.R, o.H]], rc.w); if (rc.top) K.ring(k, rc.top[0], rc.top[1]); (rc.rows || []).forEach(function (r) { rc.fs.forEach(function (t) { var l = K.chord(k, t, r.w / 2, K.R + 0.03); U.pane(k, l / 2, r); }); }); }
        k.at(); if (o.shell) o.shell(k);
      }, detail: [] };
    F.forEach(function (q) { var f = q.f; d.detail.push(function (k) { var l = on(k, q); (f.rows || []).forEach(function (r) { xs(f, r).forEach(function (t) { U.win(k, t * l, r); }); }); (f.bands || []).forEach(function (b) { V.slab(k, 0, l, b[0], b[1], b[2], b[3], { under: true }); }); (f.piers || []).forEach(function (b) { V.slab(k, b[0] * l - b[1] / 2, b[0] * l + b[1] / 2, b[2], b[3], b[4], b[5], { top: false }); }); (f.esc || []).forEach(function (e) { V.escape(k, e[0] * l, e[1], e[2], { s: e[3] }); }); });
      if (f.more) d.detail.push(function (k) { f.more(k, on(k, q)); }); });
    if (rc) d.detail.push(function (k) { (rc.rows || []).forEach(function (r) { rc.fs.forEach(function (t) { var l = K.chord(k, t, r.w / 2, K.R + 0.05); U.win(k, l / 2, r); }); }); (rc.bands || []).forEach(function (b) { K.ring(k, [[0, b[0]], [b[2], b[0]], [b[2], b[1]], [0, b[1]]], b[3]); }); });
    (o.more || []).forEach(function (f) { d.detail.push(function (k) { k.at(); f(k); }); });
    var old = L.by[id]; if (old) { d.cut = o.cut || old.cut; for (i in d) old[i] = d[i]; } else L.add(id, d);
  };
})();
