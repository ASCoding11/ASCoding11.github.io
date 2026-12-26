/*
 * What stands between the tenements of Hell's Kitchen (lines: midwest-public.js): churches, schools, firehouses, a police station, small stages, studios, the old opera house of 1906 in
 * 34th Street, clubs and mission houses. Outline and heights are the City's, the wall is the material measured in the aerial photos; what the front looks like is our guess from the kind
 * and the year: no photo of these fronts was used. Public and historic names are the real ones, every other name is ours.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, D = L.D, PI = Math.PI, P0 = { plain: true }, HAVE = {};
  S('wpGlass', { kind: 1, bay: 0.9, fh: 1.1, w: 0.84, h: 1.04, sill: 0.03, n: 1, dep: 0.03, fr: 0.05, px: 2, py: 2, tex: 'stucco', wall: '#3a3f44', mu: '#2f3338', bl: 0, lit: 1.2, e: 0, gl: '#8290a8' }); S('wpRed', { kind: 0, tex: 'stucco', wall: '#9a1f1c', rough: 0.4, grit: 0.5 }); S('wpBlue', { kind: 0, tex: 'stucco', wall: '#22315c', rough: 0.8 }); S('wpSlate', { kind: 0, tex: 'stucco', wall: '#5b5f63', rough: 0.8 }); S('wpGreen', { kind: 4, wall: '#3d9a5c', sp: '#3d9a5c', glow: 1.5 }); S('wpDoor', { kind: 0, tex: 'stucco', wall: '#5a2a20', rough: 0.55 }); S('wpTrim', { kind: 0, tex: 'stone', wall: '#c3b89f', jh: 0.5, jw: 1.1 }); S('wpGrey', { kind: 0, tex: 'stone', wall: '#8f8a80', jh: 0.4, jw: 1 }); S('wpRoll', { kind: 2, bay: 0, fh: 0.2, h: 0.05, mw: 0, wall: '#7d8080', sp: '#56595a', tex: 'stucco', e: 0 });
  var STAGE = ['TONIGHT: MOSTLY SITTING DOWN', 'A PLAY WITH ONE CHAIR', 'NOW IN PREVIEWS, FOREVER', 'HAMLET, BUT SHORTER', 'BRING YOUR OWN APPLAUSE'];
  function hash(s) { var h = 7, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function style(c, use) {
    var n = 'wp' + c[6] + use; if (HAVE[n]) return n; HAVE[n] = 1; var st = c[7] === 'brick', o = { kind: 1, tex: c[7], wall: c[8], mu: '#3b3a36', bl: 0.45, dep: 0.2, fr: 0.05, e: 0.8 };
    Object.assign(o, use === 's' ? { bay: 7.4, fh: 4, w: 6, h: 2.5, sill: 0.95, n: 4, mw: 0.22, px: 1, py: 3, e: 1.2 } : use === 'g' ? { bay: 4.2, fh: 9, w: 1.3, h: 4.6, sill: 2.2, kind: 5, px: 2, py: 5, bl: 0, e: 1.4, gl: '#8290a8' } : use === 'o' ? { bay: 7, fh: 6, w: 1.6, h: 1.2, sill: 3.6, px: 2, py: 2, e: 2.5 } : { bay: 2.35, fh: 3.5, w: 1.15, h: 2, sill: 0.8, px: 1, py: 2, e: 0.6 });
    if (!st) { o.jh = 0.55; o.jw = 1.2; } S(n, o); S(n + 'P', { kind: 0 }, n); return n;
  }
  // a pointed or round window or door, w wide, its springing at y: what fills it, and the stone round it
  function arc(x, w, y, pt) { var A = [], i, a, r = w / 2; if (!pt) { for (i = 0; i <= 8; i++) { a = PI * i / 8; A.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return A; } for (i = 0; i <= 4; i++) { a = PI / 3 * i / 4; A.push([x - r + Math.cos(a) * w, y + Math.sin(a) * w]); } for (i = 3; i >= 0; i--) { a = PI / 3 * i / 4; A.push([x + r - Math.cos(a) * w, y + Math.sin(a) * w]); } return A; }
  function opening(k, x, w, y0, y, pt, fill, trim, near, z) {
    z = z || 0; var A = arc(x, w, y, pt); k.poly([[x - w / 2, y0, z + 0.1], [x + w / 2, y0, z + 0.1]].concat(A.map(function (p) { return [p[0], p[1], z + 0.1]; })), fill, { n: [0, 0, 1] }); if (!near) return;
    A = [[x + w / 2, y0]].concat(A, [[x - w / 2, y0]]); for (var i = 0; i + 1 < A.length; i++) V.stroke(k, A[i][0], A[i][1], A[i + 1][0], A[i + 1][1], Math.min(0.42, w * 0.13), z + 0.26, trim);
    if (fill !== 'wpGlass' || w < 1.6) return; var n = Math.max(2, Math.min(4, Math.round(w / 1.3))), q = w / n; for (i = 1; i < n; i++) V.stroke(k, x - w / 2 + i * q, y0, x - w / 2 + i * q, y, 0.13, z + 0.17, trim); for (i = 0; i < n; i++) { var B = arc(x - w / 2 + (i + 0.5) * q, q, y, pt), e; for (e = 0; e + 2 < B.length; e += 2) V.stroke(k, B[e][0], B[e][1], B[e + 2][0], B[e + 2][1], 0.1, z + 0.16, trim); }
    if (w > 2.4) { var cy = y + w * (pt ? 0.52 : 0.3), cr = w * 0.13; for (i = 0; i < 8; i++) V.stroke(k, x + Math.cos(i * PI / 4) * cr, cy + Math.sin(i * PI / 4) * cr, x + Math.cos((i + 1) * PI / 4) * cr, cy + Math.sin((i + 1) * PI / 4) * cr, 0.1, z + 0.16, trim); } for (i = y0 + 1.5; i < y - 0.4; i += 1.5) V.stroke(k, x - w / 2, i, x + w / 2, i, 0.05, z + 0.14, 'vBlack');
  }
  // the stars and stripes on a slanting pole
  function flag(k, x, y) {
    k.tube([[x, y, 0.1], [x, y + 1.9, 2.6]], 0.045, 5, 'vSteel'); function at(u, v) { return [x + Math.sin(u * 5) * 0.06, y + 1.8 - u * 1.25 - v * 1, 2.5 - u * 1.6 + v * 0.1]; }
    function bit(u0, u1, v0, v1, s) { var Q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]; k.poly(Q, s, { n: [1, 0, 0] }); k.poly(Q.slice().reverse(), s, { n: [-1, 0, 0] }); }
    for (var i = 0; i < 7; i++) bit(i < 4 ? 0.42 : 0, 1, i / 7, (i + 1) / 7, i % 2 ? 'vWhite' : 'wpRed'); bit(0, 0.42, 0, 4 / 7, 'wpBlue');
  }
  // what descriptions say these fronts are made of, where the aerial photos had only the roof to go by: red brick with terracotta (1885), grey schist with limestone round everything
  // (1902; the church behind that front is red brick), brick with a roof of slates in scales (1872)
  var FACT = { '451 WEST 51': ['red', 'brick', '#8d4d3a', 'fpT2'], '503 WEST 40': ['schist', 'stone', '#6c6b66', 'wpPale'], "423 WEST 46": ['red', 'brick', '#8a4a38', 'wpTrim'] };
  S('fpT2', { kind: 0, tex: 'stucco', wall: '#a8644a', rough: 0.7, grit: 0.4 }); S('wpPale', { kind: 0, tex: 'stone', wall: '#c4bdab', jw: 1, jh: 0.5, grit: 0.4 });
  V.WPUBLIC.forEach(function (c, ci) {
    var fact = FACT[c[0]]; if (fact) c.splice(6, 3, fact[0], fact[1], fact[2]);
    var h = hash(c[0]), kind = c[3], T = c[9], F = c[10], f = F[0], l = f[4], top = Math.max.apply(null, T.map(function (t) { return t[1]; })), low = T[0][1], ch = kind[0] === 'g' || kind === 'r', pt = kind[0] === 'g', w = style(c, ch ? 'g' : kind === 's' ? 's' : kind === 'o' ? 'o' : 'c'), tr = /brown|red|orange/.test(c[6]) ? 'wpTrim' : c[7] === 'brick' ? 'wpTrim' : 'wpGrey'; if (fact) tr = fact[3];
    var two = kind === 'g2', side = !two && ch && l > 14, tw = two ? l * 0.26 : side ? Math.min(6, l * 0.3) : 0, eave = ch ? Math.min(low, top * (tw ? 0.56 : 0.66)) : 0, ridge = tw ? top * 0.82 : top, M = c[11], a = side ? tw : two ? tw : 0, b = two ? l - tw : l, dw = Math.min(3, (b - a) * 0.28), ds = Math.max(1.6, Math.min(3.4, eave * 0.32, eave * 0.62 - 1.15 - dw * (pt ? 0.87 : 0.5))), depth;
    // (measured in the laser scan: eaves, ridge, tower)
    if (ch && M) { eave = M[0]; ridge = M[1]; top = Math.max(M[2], tw ? ridge + 1 : ridge); dw = Math.min(3, (b - a) * 0.28); ds = Math.max(1.6, Math.min(3.4, eave * 0.32, eave * 0.62 - 1.15 - dw * (pt ? 0.87 : 0.5))); }
    function towers(fn) { if (two) { fn(tw / 2); fn(l - tw / 2); } else if (side) fn(tw / 2); }
    // the nave stands behind the front, as deep as the outline goes
    (function () { var X = 0, i, P = T[0][2], nx = -(f[3] - f[1]) / l, nz = (f[2] - f[0]) / l; for (i = 0; i < P.length; i += 2) X = Math.max(X, -((P[i] - f[0]) * nx + (P[i + 1] - f[1]) * nz)); depth = X; })();
    L.add('wpub' + ci, {
      local: true, x: c[1], z: c[2], near: 95, high: 26, cut: [[c[1], c[2], 0.8]], outline: T[0][2],
      shell: function (k) {
        if (ch) {
          var P = T[0][2]; V.hard(k, P, 0, eave); for (var i = 0, n = P.length / 2; i < n; i++) { var j = (i + 1) % n, fr = Math.hypot(P[j * 2] - f[0], P[j * 2 + 1] - f[1]) + Math.hypot(P[i * 2] - f[2], P[i * 2 + 1] - f[3]) < 1; k.wall(P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1], 0, eave, fr ? w + 'P' : w, { fl: 1 }); } k.cap(P, eave, 'wpSlate'); V.front(k, [f[0], f[1]], [f[2], f[3]]); var m = (a + b) / 2, d = depth;
          k.quad([a, eave, 0], [m, ridge - 0.2, 0], [m, ridge - 0.2, -d], [a, eave, -d], 'wpSlate'); k.quad([m, ridge - 0.2, 0], [b, eave, 0], [b, eave, -d], [m, ridge - 0.2, -d], 'wpSlate'); k.poly([[b, eave, -d], [a, eave, -d], [m, ridge - 0.2, -d]], w + 'P', { n: [0, 0, -1] });
          // the gable a little higher than the roof behind it
          k.poly([[a, eave - 0.1, 0.05], [b, eave - 0.1, 0.05], [b, eave + 0.7, 0.05], [m, ridge + 0.6, 0.05], [a, eave + 0.7, 0.05]], w + 'P', { n: [0, 0, 1] }); k.poly([[a, eave + 0.7, -0.3], [m, ridge + 0.6, -0.3], [b, eave + 0.7, -0.3]], w + 'P', { n: [0, 0, -1] }); V.stroke(k, a, eave + 0.7, m, ridge + 0.6, 0.5, 0.2, tr); V.stroke(k, m, ridge + 0.6, b, eave + 0.7, 0.5, 0.2, tr);
          var ww = (b - a) * 0.34; opening(k, m, ww, eave * 0.62, eave * 0.62 + (ridge - eave * 0.62) * 0.36, pt, 'wpGlass', tr, false); opening(k, m, dw, 0.6, ds, pt, 'wpDoor', tr, false);
          towers(function (x) {
            k.box(x, -tw / 2, tw, tw, 0, top, w + 'P', { plain: true }); V.solid(k, x - tw / 2, x + tw / 2, -tw, 0, eave, top); [[x, 0.02]].forEach(function () { opening(k, x, tw * 0.36, top - tw * 1.05, top - tw * 0.6, pt, 'wpRoll', tr, false); opening(k, x, tw * 0.3, eave * 0.55, eave * 0.8, pt, 'wpGlass', tr, false); });
            if (h % 2 && !two) k.lathe(x, -tw / 2, [[tw * 0.7, top], [0, top + tw * 1.1]], 4, 'wpSlate', { flat: true }); else [-1, 1].forEach(function (i) { [-1, 1].forEach(function (j) { k.box(x + i * (tw / 2 - 0.4), -tw / 2 + j * (tw / 2 - 0.4), 0.8, 0.8, top, top + 1.8, tr, P0); }); });
          }); k.at(); return;
        }
        T.forEach(function (t, i) {
          var P = t[2], A = Math.abs(L.area(P)), bump = i && A < 60, fh = kind === 's' ? 4.1 : kind === 'o' ? 6.2 : kind === 'h' ? 5.4 : 3.6; V.hard(k, P, t[0], t[1]); k.prism(P, t[0], t[1], bump ? w + 'P' : w, { fl: Math.max(1, Math.round((t[1] - t[0]) / fh)) }); k.cap(P, t[1], 'gravel'); if (!bump) k.parapet(P, t[1], 0.8, w + 'P', 0.25);
        });
        F.forEach(function (s) { var n = V.front(k, [s[0], s[1]], [s[2], s[3]]); if (kind !== 'o' && kind !== 'p') V.run(k, 0, n, low - 0.5, [[0, 0], [0.4, 0.3], [0.45, 0.8], [0, 1]], tr); if (kind === 's' || kind === 'h') V.slab(k, 0, n, 4.3, 4.8, 0.22, tr); });
        k.at();
        if (kind === 'h') { V.front(k, [f[0], f[1]], [f[2], f[3]]); var g = Math.min(low - 3, 26), q = (l - 4) / 5; for (var j = 0; j < 5; j++) opening(k, 2 + (j + 0.5) * q, q * 0.66, 7, g * 0.62, false, 'wpGlass', tr, false); k.at(); }
      },
      detail: function (k) {
        V.front(k, [f[0], f[1]], [f[2], f[3]]); var i, x, m = l / 2, no = c[0].split(' ')[0], name = c[4];
        function steps(x, w2, n) { for (var i = 0; i < n; i++) k.box(x, 0.35 * (n - i) / 2, w2 + (n - i) * 0.3, 0.35 * (n - i), i * 0.16, i * 0.16 + 0.16, 'wpGrey', P0); }
        if (ch) {
          m = (a + b) / 2; var W = b - a; opening(k, m, W * 0.34, eave * 0.62, eave * 0.62 + (ridge - eave * 0.62) * 0.36, pt, 'wpGlass', tr, true, 0.04); opening(k, m, dw, 0.6, ds, pt, 'wpDoor', tr, true, 0.04); steps(m, dw + 0.8, 4); V.stroke(k, m, 0.65, m, ds, 0.08, 0.2, 'vBlack');
          if (W > 9) [-1, 1].forEach(function (d) { x = m + d * W * 0.33; opening(k, x, dw * 0.55, 0.6, Math.min(2.7, ds * 0.9), pt, 'wpDoor', tr, true, 0.04); opening(k, x, W * 0.1, eave * 0.55, eave * 0.8, pt, 'wpGlass', tr, true, 0.04); });
          [a + 0.45, b - 0.45].forEach(function (q) { V.slab(k, q - 0.45, q + 0.45, 0, eave * 0.55, 0.9, w + 'P', { top: false }); k.quad([q - 0.45, eave * 0.55, 0.9], [q + 0.45, eave * 0.55, 0.9], [q + 0.45, eave * 0.55 + 0.9, 0.35], [q - 0.45, eave * 0.55 + 0.9, 0.35], tr, P0); V.slab(k, q - 0.4, q + 0.4, eave * 0.55, eave + 0.5, 0.4, w + 'P'); });
          k.box(m, -0.1, 0.16, 0.16, ridge + 0.6, ridge + 2.5, 'vIron', P0); k.box(m, -0.1, 0.95, 0.16, ridge + 1.6, ridge + 1.78, 'vIron', P0); towers(function (q) { opening(k, q, tw * 0.36, top - tw * 1.05, top - tw * 0.6, pt, 'wpRoll', tr, true, 0.03); [eave * 0.45, eave].forEach(function (y) { V.slab(k, q - tw / 2, q + tw / 2, y, y + 0.35, 0.22, tr); }); [-1, 1].forEach(function (d) { V.slab(k, q + d * (tw / 2 - 0.4) - 0.4, q + d * (tw / 2 - 0.4) + 0.4, 0, top - 0.4, 0.3, w + 'P', { top: false }); }); if (two) opening(k, q, tw * 0.3, 0.6, 2.7, pt, 'wpDoor', tr, true, 0.03); V.slab(k, q - tw / 2, q + tw / 2, top - tw * 1.25, top - tw * 1.15, 0.25, tr); V.slab(k, q - tw / 2, q + tw / 2, top - 0.4, top, 0.3, tr, { under: true }); });
          if (name) { var z = Math.min(0.42, W * 0.48 / V.width(name, 1)); V.text(k, name, m, eave * 0.62 - 0.72, z, 0.12, tr === 'wpTrim' && c[7] === 'brick' ? 'vWhite' : 'vBlack', { w: 1.2 }); }
          V.slab(k, a + 1.1, a + 2.3, 1.2, 2.5, 0.12, 'vBlack');
          if (c[0] === '451 WEST 51') {   // Romanesque: a stair of little arches up the gable, bands of terracotta, round windows in a row over the doors
            for (i = 0; i < 9; i++) { x = a + (i + 0.5) * W / 9; var gy = eave + 0.2 + (ridge - eave) * (1 - Math.abs(x - m) / (W / 2)) - 1.7; if (gy > eave * 0.9) opening(k, x, W / 9 * 0.62, gy - 0.6, gy, false, 'wpRoll', tr, true, 0.05); } [0.3, 0.56].forEach(function (q) { V.slab(k, a, b, eave * q, eave * q + 0.3, 0.3, tr); });
          }
          if (c[0] === '503 WEST 40') {   // the saint stands in the gable under a small canopy; pale stone round the corners of both towers
            var sy = ridge - 3.6; opening(k, m, 1.5, sy - 0.6, sy + 1.5, true, 'wpRoll', tr, true, 0.12); k.lathe(m, 0.55, [[0.4, sy - 0.6], [0.34, sy - 0.3], [0.3, sy + 0.6], [0.36, sy + 1], [0.12, sy + 1.2], [0.17, sy + 1.4], [0, sy + 1.62]], 7, tr); V.slab(k, m - 0.7, m + 0.7, sy - 1, sy - 0.6, 0.95, tr, { under: true });
            towers(function (q) { [-1, 1].forEach(function (d) { for (var y = 0.6; y < top - 1; y += 1.5) V.slab(k, q + d * (tw / 2 - 0.35) - 0.35, q + d * (tw / 2 - 0.35) + 0.35, y, y + 0.75, 0.34, tr); }); });
          }
          if (c[0] === '423 WEST 46') for (i = 0; i < 5; i++) V.slab(k, a, b, 1.6 + i * eave * 0.17, 1.78 + i * eave * 0.17, 0.07, i % 2 ? 'vBlack' : tr);   // courses of black and pale brick
        } else if (kind === 'f') {
          var n = l > 13 ? 2 : 1, dw2 = Math.min(4, l / n - 2.4); for (i = 0; i < n; i++) { x = (i + 0.5) * l / n; k.quad([x - dw2 / 2, 0.05, 0.12], [x + dw2 / 2, 0.05, 0.12], [x + dw2 / 2, 3.9, 0.12], [x - dw2 / 2, 3.9, 0.12], 'wpRed', P0); [0.9, 1.75, 2.6].forEach(function (y) { V.slab(k, x - dw2 / 2, x + dw2 / 2, y, y + 0.07, 0.17, 'vBlack'); }); k.quad([x - dw2 * 0.4, 2.8, 0.15], [x + dw2 * 0.4, 2.8, 0.15], [x + dw2 * 0.4, 3.4, 0.15], [x - dw2 * 0.4, 3.4, 0.15], 'wpGlass'); [-1, 1].forEach(function (d) { V.slab(k, x + d * (dw2 / 2 + 0.3) - 0.3, x + d * (dw2 / 2 + 0.3) + 0.3, 0, 4.1, 0.35, tr); k.box(x + d * (dw2 / 2 + 0.3), 0.55, 0.3, 0.3, 3.1, 3.6, 'glow', P0); }); V.slab(k, x - dw2 / 2 - 0.8, x + dw2 / 2 + 0.8, 4.1, 5, 0.42, tr, { under: true }); V.text(k, i ? 'LADDER' : 'ENGINE', x, 4.32, 0.48, 0.46, 'wpRed', { w: 1.5 }); } flag(k, m, 6.4);
        } else if (kind === 'p') {
          V.slab(k, m - 5, m + 5, 3.7, 4.6, 2.4, 'wpGrey', { under: true }); V.text(k, 'CITY PATROL', m, 3.88, 0.55, 2.45, 'vBlack', { w: 1.4 }); k.quad([m - 2.2, 0.1, 0.12], [m + 2.2, 0.1, 0.12], [m + 2.2, 3.2, 0.12], [m - 2.2, 3.2, 0.12], 'winBig'); [-3.4, 3.4].forEach(function (d) { k.tube([[m + d, 0, 1.4], [m + d, 2.2, 1.4]], 0.07, 6, 'vIron'); k.lathe(m + d, 1.4, [[0.12, 2.2], [0.28, 2.45], [0.26, 2.85], [0, 3.05]], 8, 'wpGreen'); }); flag(k, m - 7, 5.2); flag(k, m + 7, 5.2);
        } else if (kind === 't') {
          V.slab(k, m - Math.min(4.5, l * 0.44), m + Math.min(4.5, l * 0.44), 3.6, 4.9, 2.6, 'vBlack', { under: true }); var e = Math.min(4.3, l * 0.42), s = STAGE[h % STAGE.length]; k.quad([m - e, 3.75, 2.63], [m + e, 3.75, 2.63], [m + e, 4.75, 2.63], [m - e, 4.75, 2.63], 'glow', P0); V.text(k, s, m, 4.08, Math.min(0.4, e * 1.85 / V.width(s, 1)), 2.67, 'vBlack', { w: 1.3 }); V.text(k, name || 'THE BLACK BOX', m, 5.3, Math.min(0.62, l * 0.8 / V.width(name || 'THE BLACK BOX', 1)), 0.15, 'neonWarm', { neon: 0.04 });
          for (i = -1; i <= 1; i++) { x = m + i * Math.min(2.4, l * 0.27); k.quad([x - 0.95, 0.08, 0.12], [x + 0.95, 0.08, 0.12], [x + 0.95, 2.9, 0.12], [x - 0.95, 2.9, 0.12], 'winBig'); } [-1, 1].forEach(function (d) { x = m + d * (l / 2 - 0.9); if (l > 11) V.slab(k, x - 0.55, x + 0.55, 0.9, 2.6, 0.12, 'wpRed'); });
        } else if (kind === 'o') {
          var N = Math.max(1, Math.round(l / 9)); for (i = 0; i < N; i++) { x = (i + 0.5) * l / N; var u = Math.min(2.2, l / N / 2 - 0.5); k.quad([x - u, 0.1, 0.1], [x + u, 0.1, 0.1], [x + u, 4.4, 0.1], [x - u, 4.4, 0.1], 'wpRoll', P0); V.slab(k, x - u - 0.3, x + u + 0.3, 4.4, 4.7, 0.35, 'vIron', { under: true }); V.text(k, 'STAGE ' + (i + 1), x, 4.95, 0.42, 0.12, c[7] === 'brick' && !/buff|tan/.test(c[6]) ? 'vWhite' : 'vBlack', { w: 1.3 }); }
        } else if (kind === 's') {
          V.slab(k, m - 4, m - 3, 0, 6, 0.6, tr); V.slab(k, m + 3, m + 4, 0, 6, 0.6, tr); V.slab(k, m - 4.4, m + 4.4, 6, 7.2, 0.75, tr, { under: true }); name = name || 'PUBLIC SCHOOL'; V.text(k, name, m, 6.35, 0.52, 0.8, 'vBlack', { w: 1.3 }); [-1.5, 0, 1.5].forEach(function (d) { k.quad([m + d - 0.68, 0.5, 0.2], [m + d + 0.68, 0.5, 0.2], [m + d + 0.68, 3.4, 0.2], [m + d - 0.68, 3.4, 0.2], 'wpRed', P0); }); k.quad([m - 2.9, 3.7, 0.2], [m + 2.9, 3.7, 0.2], [m + 2.9, 5.7, 0.2], [m - 2.9, 5.7, 0.2], 'wpGlass'); steps(m, 7.4, 3); flag(k, m, 8.4);
          var K = Math.round((l - 2.4) / 7.4); for (i = 0; i <= K; i++) { x = 1.2 + i * (l - 2.4) / K; if (Math.abs(x - m) > 4.6) V.slab(k, x - 0.4, x + 0.4, 4.8, low - 0.6, 0.22, w + 'P', { top: false }); }
        } else if (kind === 'h') {
          var G = Math.min(low - 3, 26), Q = (l - 4) / 5; for (i = 0; i < 5; i++) { x = 2 + (i + 0.5) * Q; opening(k, x, Q * 0.66, 7, G * 0.62, false, 'wpGlass', tr, true, 0.04); k.quad([x - Q * 0.36, 0.1, 0.12], [x + Q * 0.36, 0.1, 0.12], [x + Q * 0.36, 3.3, 0.12], [x - Q * 0.36, 3.3, 0.12], 'winBig'); } for (i = 0; i <= 5; i++) { x = 2 + i * Q; V.slab(k, x - 0.5, x + 0.5, 6.5, G * 0.62 + 4, 0.5, tr, { under: true }); }
          V.slab(k, 2, l - 2, 3.8, 4.7, 3.2, 'vIron', { under: true }); for (i = 0; i < 30; i++) k.box(2.4 + i * (l - 4.8) / 29, 3.24, 0.12, 0.08, 4.15, 4.27, 'glow', P0); V.slab(k, 2, l - 2, G * 0.62 + 4, G * 0.62 + 5.4, 0.7, tr, { under: true }); V.text(k, name, m, G * 0.62 + 4.35, Math.min(0.75, l * 0.7 / V.width(name, 1)), 0.75, 'vBlack', { w: 1.2 });
        } else {
          // a house or a club: the door with its stone frame to one side, a few steps, lintels, its number or its name
          var big = l > 10, dx = big ? m : h % 2 ? 1.35 : l - 1.35; steps(dx, 1.5, 3); k.quad([dx - 0.58, 0.5, 0.14], [dx + 0.58, 0.5, 0.14], [dx + 0.58, 2.85, 0.14], [dx - 0.58, 2.85, 0.14], h % 3 ? 'vDoor' : 'wpRed', P0); [-0.8, 0.8].forEach(function (d) { V.slab(k, dx + d - 0.18, dx + d + 0.18, 0, 3, 0.3, tr); }); V.slab(k, dx - 1.1, dx + 1.1, 3, 3.45, 0.5, tr, { under: true }); V.text(k, name || no, dx, 3.1, name ? Math.min(0.24, 4 / V.width(name, 1)) : 0.25, 0.53, 'vBlack', { w: 1.2 });
          var fl = Math.max(1, Math.round(low / 3.6)), fh2 = low / fl, B = Math.max(1, Math.round((l - 1.2) / 2.35)); for (i = 1; i < fl && i < 7; i++) for (var j = 0; j < B; j++) { x = 0.6 + (j + 0.5) * (l - 1.2) / B; V.slab(k, x - 0.72, x + 0.72, i * fh2 + 0.55, i * fh2 + 0.7, 0.2, tr); V.slab(k, x - 0.72, x + 0.72, i * fh2 + 2.85, i * fh2 + 3.12, 0.14, tr); }
          if (!big) { for (i = 0; i < 9; i++) { x = (h % 2 ? 2.5 : 0.2) + i * (l - 2.8) / 8; k.box(x, 1.2, 0.04, 0.04, 0, 1.05, 'vIron', P0); } k.box((h % 2 ? 2.5 : 0.2) + (l - 2.8) / 2, 1.2, l - 2.8, 0.05, 1.03, 1.08, 'vIron', P0); }
        }
        k.at();
      }
    });
  });

  // Fifth Avenue Presbyterian Church, 55th Street, 1875: red-brown stone, a steep roof, the tall spire on the corner and a small one beside it, the church house at its back.
  // Heights and outline are read off the laser scan (ridge 30, eaves 18.5, the spire about 86, the small one 54); that it has a clock in the tower and doors on both streets is on record, how the openings and the stonework look is from memory
  S('fpP', { kind: 0, tex: 'stone', wall: '#7d5b4a', jh: 0.45, jw: 1 }); S('fpT', { kind: 0, tex: 'stone', wall: '#94705c', jh: 0.4, jw: 0.9 }); S('fpW', { kind: 5, bay: 6.2, fh: 18.5, w: 2.1, h: 11, sill: 3.4, n: 1, px: 2, py: 6, dep: 0.45, fr: 0.08, tex: 'stone', wall: '#7d5b4a', mu: '#5d4437', jh: 0.45, jw: 1, bl: 0, e: 1.6, gl: '#8290a8' }); S('fpH', { kind: 1, bay: 3.1, fh: 4.4, w: 1.35, h: 2.5, sill: 0.9, px: 2, py: 2, dep: 0.25, tex: 'stone', wall: '#7d5b4a', mu: '#4d392f', jh: 0.45, jw: 1, bl: 0.3, e: 0.7 });
  (function () {
    var X1 = 566.8, Z0 = -840.6, Z1 = -812.9, M = (Z0 + Z1) / 2, W = Z1 - Z0, R = function (a, b, c, d) { return [a, d, c, d, c, b, a, b]; };
    // the avenue's side: x runs along the front from the left (55th Street) to the right, z out over the pavement
    function front(k) { k.at(X1, M, PI / 2); }
    function spire(k, x, z, r, y0, y1, n) { k.lathe(x, z, [[r, y0], [r * 0.52, y0 + (y1 - y0) * 0.5], [0.22, y1]], n || 8, 'fpT', { flat: true, turn: PI / 8 }); }
    L.add('fifthPresbyterian', { local: true, x: 540, z: -827, near: 170, high: 60, cut: [[533.5, -826.1, 2]],
      shell: function (k) {
        var N = L.wound(R(524, Z0, X1, Z1)), t; V.hard(k, N, 0, 18.5); k.prism(N, 0, 18.5, 'fpW', { fl: 1, sides: [0, 1, 2, 3].filter(function (i) { var a = i * 2, b = (a + 2) % 8; return Math.abs(N[a + 1] - N[b + 1]) < 1; }) });
        N.forEach(function (v, i) { if (i % 2) return; var j = (i + 2) % 8; if (Math.abs(N[i] - N[j]) < 1) k.wall(N[i], N[i + 1], N[j], N[j + 1], 0, 18.5, 'fpP', { fl: 1 }); });
        k.at(524, M, 0); k.gable(0, X1 - 524, -W / 2, W / 2, 18.5, 30.2, 'wpSlate', 'fpP', 0.2); k.at(); k.solid(545, M, 21, 7, 18, 24); k.solid(545, M, 21, 3.4, 24, 28.4);
        // the church house: five floors behind, its own square tower
        [[506.4, -837.4, 516, Z1, 37], [516, -829, 524.2, Z1, 44], [506.4, -837.4, 516, -829, 44], [516, -837.4, 524.2, -829, 52.5]].forEach(function (b) { t = L.wound(R(b[0], b[1], b[2], b[3])); V.hard(k, t, 0, b[4]); k.prism(t, 0, b[4], 'fpH', { fl: Math.round(b[4] / 4.4) }); k.cap(t, b[4], 'wpSlate'); k.parapet(t, b[4], 0.9, 'fpT', 0.3); });
        // the corner tower and its spire of stone; the small one at the other end
        t = L.wound(R(557.4, -823.4, 568, -812.2)); V.hard(k, t, 0, 49); k.prism(t, 0, 49, 'fpP', { plain: true }); k.cap(t, 49, 'fpT'); [18.5, 32, 48.4].forEach(function (y) { k.cornice(t, y, [[0, 0], [0.4, 0.25], [0.4, 0.7], [0, 0.9]], 'fpT'); }); spire(k, 562.7, -817.8, 5.2, 49, 86);
        [[557.9, -822.9], [567.5, -822.9], [557.9, -812.7], [567.5, -812.7]].forEach(function (c) { k.box(c[0], c[1], 1.3, 1.3, 49, 53, 'fpT', P0); k.lathe(c[0], c[1], [[0.95, 53], [0, 58.5]], 4, 'fpT', { flat: true, turn: PI / 4 }); });
        t = L.wound(R(561, Z0 - 0.2, 567.6, -834.4)); V.hard(k, t, 0, 36.4); k.prism(t, 0, 36.4, 'fpP', { plain: true }); k.cap(t, 36.4, 'fpT'); k.cornice(t, 35.8, [[0, 0], [0.35, 0.2], [0.35, 0.6], [0, 0.8]], 'fpT'); spire(k, 564.3, -837.5, 3, 36.4, 54.5);
        // big openings, seen from afar: the great window, the belfries
        front(k); opening(k, 0.6, 7.2, 9.6, 14.6, true, 'wpGlass', 'fpT', false, 0.05); opening(k, -9.1, 3, 34, 41, true, 'wpRoll', 'fpT', false, 1.2); opening(k, 10.6, 1.9, 25, 30, true, 'wpRoll', 'fpT', false, 0.8); k.at(562.7, -812.2, 0); opening(k, 0, 3, 34, 41, true, 'wpRoll', 'fpT', false); k.at(562.7, -823.4, PI); opening(k, 0, 3, 34, 41, true, 'wpRoll', 'fpT', false); k.at(557.4, -817.8, -PI / 2); opening(k, 0, 3, 34, 41, true, 'wpRoll', 'fpT', false); k.at();
        [[562.7, -812.2, 0], [568, -817.8, PI / 2]].forEach(function (c) { k.at(c[0], c[1], c[2]); [[1.85, 'fpT', 0.1], [1.5, 'clockface', 0.16]].forEach(function (r) { var P = [], i; for (i = 0; i < 20; i++) P.push([Math.cos(i * PI / 10) * r[0], 45.8 + Math.sin(i * PI / 10) * r[0], r[2]]); k.poly(P, r[1], { n: [0, 0, 1] }); }); }); k.at();
      },
      detail: function (k) {
        front(k); var i, x;
        opening(k, 0.6, 7.2, 9.6, 14.6, true, 'wpGlass', 'fpT', true, 0.1); [-3.4, 0.6, 4.6].forEach(function (x, i) { opening(k, x, i === 1 ? 2.8 : 2.1, 1, i === 1 ? 4 : 3.6, true, 'wpDoor', 'fpT', true, 0.1); }); opening(k, 10.6, 2, 1, 3.4, true, 'wpDoor', 'fpT', true, 0.9); opening(k, 10.6, 1.3, 12, 16.4, true, 'wpGlass', 'fpT', true, 0.8); opening(k, 10.6, 1.9, 25, 30, true, 'wpRoll', 'fpT', true, 0.85);
        opening(k, -9.1, 2.8, 1, 4.2, true, 'wpDoor', 'fpT', true, 1.25); opening(k, -9.1, 2.6, 10.4, 15, true, 'wpGlass', 'fpT', true, 1.25); opening(k, -9.1, 1.6, 21.4, 28, true, 'wpGlass', 'fpT', true, 1.25); opening(k, -9.1, 3, 34, 41, true, 'wpRoll', 'fpT', true, 1.25);
        for (i = 0; i < 5; i++) k.box(0.6, 1 + (5 - i) * 0.17, 12.5 + (5 - i) * 0.3, (5 - i) * 0.34, i * 0.2, i * 0.2 + 0.2, 'wpGrey', P0);
        V.stroke(k, -3.6, 28, 0, 30.9, 0.5, 0.25, 'fpT'); V.stroke(k, 0, 30.9, 7.4, 24.6, 0.5, 0.25, 'fpT'); V.slab(k, -3.4, 7, 8.2, 8.7, 0.35, 'fpT'); V.text(k, 'PRESBYTERIAN CHURCH', 0.7, 7.45, 0.44, 0.14, 'fpT', { w: 1.3 });
        [[-14.4, 26], [-4, 26], [7.2, 17], [13.4, 17]].forEach(function (b) { var z = b[0] < 0 ? 1.2 : 0.8; V.slab(k, b[0] - 0.55, b[0] + 0.55, 0, b[1] * 0.6, z + 0.9, 'fpP'); V.slab(k, b[0] - 0.45, b[0] + 0.45, b[1] * 0.6, b[1], z + 0.45, 'fpP'); });
        // 55th Street: buttresses between the windows, the tower's openings; the other three sides of the belfry
        k.at(524, Z1, 0); for (i = 0; i <= 5; i++) { x = 0.6 + i * 6.55; V.slab(k, x - 0.5, x + 0.5, 0, 12.5, 1.1, 'fpP', { top: false }); k.quad([x - 0.5, 12.5, 1.1], [x + 0.5, 12.5, 1.1], [x + 0.5, 14, 0], [x - 0.5, 14, 0], 'fpT', P0); }
        k.at(562.7, -812.2, 0); opening(k, 0, 2.2, 1, 3.6, true, 'wpDoor', 'fpT', true, 0.05); opening(k, 0, 2.6, 10.4, 15, true, 'wpGlass', 'fpT', true, 0.05); opening(k, 0, 1.6, 21.4, 28, true, 'wpGlass', 'fpT', true, 0.05); opening(k, 0, 3, 34, 41, true, 'wpRoll', 'fpT', true, 0.05); k.at(557.4, -817.8, -PI / 2); opening(k, 0, 3, 34, 41, true, 'wpRoll', 'fpT', true, 0.05); k.at(562.7, -823.4, PI); opening(k, 0, 3, 34, 41, true, 'wpRoll', 'fpT', true, 0.05);
        // small windows with their own gables at the spire's foot, and the crosses
        for (i = 0; i < 4; i++) { k.at(562.7, -817.8, i * PI / 2); k.box(0, 4.2, 1.7, 1.6, 50, 54, 'fpT', P0); k.poly([[-1.1, 54, 5.05], [1.1, 54, 5.05], [0, 56.6, 5.05]], 'fpT', { n: [0, 0, 1] }); k.quad([-0.45, 50.6, 5.04], [0.45, 50.6, 5.04], [0.45, 53.4, 5.04], [-0.45, 53.4, 5.04], 'wpRoll', P0); } k.at();
        [[562.7, -817.8, 86], [564.3, -837.5, 54.5]].forEach(function (c) { k.box(c[0], c[1], 0.16, 0.16, c[2] - 0.5, c[2] + 2, 'vIron', P0); k.box(c[0], c[1], 0.14, 1.1, c[2] + 1.1, c[2] + 1.25, 'vIron', P0); });
        k.at(516, Z1, 0); opening(k, -5, 1.6, 0.3, 2.6, true, 'wpDoor', 'fpT', true, 0.05); k.at();
      }
    });
  })();
})();
