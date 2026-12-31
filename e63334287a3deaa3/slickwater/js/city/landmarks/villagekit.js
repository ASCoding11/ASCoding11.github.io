/*
 * The pieces the Villages, SoHo and the Lower East Side are made of (RP.Villages, `V`), on top of the kit in landmarks.js.
 *
 * A front is worked on in its own frame: V.front(k, a, b) puts x = 0 at its left end as you stand before it, +x to the right, +z toward you,
 * and gives back its length. a and b are [x, z] on the ground. Everything below is measured in that frame.
 *
 *   V.body(k, P, H, o)      a building's plain part: every side of the outline but the fronts (o.fronts: numbers of the sides, in L.wound order),
 *                           its flat roof, a parapet and what stands on the roof (o.top: [x, z, w, d, height, yaw])
 *   V.iron(k, o, near)      a whole cast-iron front (see there): call it from shell (near false) and from detail (near true)
 *   V.run(k, x0, x1, y, profile, style)   a moulding along the front, closed at its ends · V.slab(k, x0, x1, y0, y1, z1, style) a flat piece standing out to z1
 *   V.half(k, x, r, y0, y1, style, o)     a column standing half out of the wall · V.ring(k, x, y, w, t, d, style) the moulding round an arch
 *   V.escape(k, x, w, ys, o)              fire stairs: ys are the landings' heights from the bottom up
 *   V.stoop(k, x, w, h, o)                a brownstone's front steps with railings · V.rails(k, x0, x1, z, y, h) an iron fence
 *   V.awning(k, x0, x1, y, d, style)      an awning · V.canopy, V.banner, V.lantern
 *   V.text(k, words, x, y, h, z, style, o)   letters out of flat strokes (o.neon: a radius, glowing tubes; o.up: one under the other; o.w: weight)
 *   V.disc(k, x, y, r, z, style) · V.clock(k, x, y, r, z)
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, V = RP.Villages = {};

  // ------------------------------------------------------------------ materials they share
  S('vBrick', { kind: 0, tex: 'brick', wall: '#7d584d', rough: 0.9 }); S('vBrickD', { wall: '#634842' }, 'vBrick'); S('vBrickT', { tex: 'brickbuff', wall: '#a98f6c' }, 'vBrick'); S('vParty', { tex: 'brickold', wall: '#6d5247' }, 'vBrick'); S('vWash', { tex: 'brickold', wall: '#9c9180' }, 'vBrick'); S('vWashInk', { tex: 'brickold', wall: '#3c4550' }, 'vBrick');
  S('vRear', { kind: 1, bay: 3, fh: 3.8, w: 1.2, h: 2.1, sill: 0.8, py: 2, dep: 0.15, tex: 'brickold', wall: '#7d5a48', mu: '#5b5a55', bl: 0.5 });
  S('vBrown', { kind: 0, tex: 'stone', wall: '#6d564c', rough: 0.85 }); S('vLime', { kind: 0, tex: 'stone', wall: '#c4b9a3', rough: 0.8 }); S('vWhite', { kind: 0, tex: 'stucco', wall: '#d9d6cd', rough: 0.6, grit: 0.4 }); S('vCream', { wall: '#d3c8b0' }, 'vWhite');
  S('vBlack', { kind: 0, tex: 'stucco', wall: '#1d1f20', rough: 0.45, grit: 0.3, metal: 0.1 }); S('vIron', { wall: '#2a2c2c' }, 'vBlack'); S('vGreen', { wall: '#22402f' }, 'vBlack'); S('vRed', { wall: '#8f2018', rough: 0.7 }, 'vBlack'); S('vSteel', { wall: '#9aa0a2', metal: 0.7, rough: 0.35 }, 'vBlack');
  // paint on a shop's board under its lamps: the same colours, and they give light after dark
  V.LIT = {}; [['vCream', '#e2d3b0'], ['vWhite', '#e4e2da'], ['vGold', '#dda53c']].forEach(function (c) { V.LIT[c[0]] = c[0] + 'Lit'; S(c[0] + 'Lit', { kind: 4, tex: 'stucco', wall: c[1], sp: c[1], glow: 0.9, grit: 0.2 }); });
  S('vSignLit', { kind: 4, tex: 'stucco', wall: '#fff6e4', sp: '#e8e4da', glow: 3.2, grit: 0 });   // (white letters on a board that is lit itself)
  S('vGold', { kind: 0, tex: 'stucco', wall: '#c8962f', metal: 0.75, rough: 0.32, grit: 0.2 }); S('vCopper', { kind: 0, tex: 'stucco', wall: '#6d9482', rough: 0.7, grit: 0.7 }); S('vSlate', { kind: 0, tex: 'tar', wall: '#4d5257', rough: 0.75, jw: 0.5, jh: 0.28 }); S('vTar', { top: 1, kind: 0, tex: 'tar', wall: '#4a4845', rough: 0.95 }); S('vWood', { kind: 0, tex: 'planks', wall: '#6b4a30', rough: 0.7 });
  S('vDoor', { kind: 1, bay: 1.1, fh: 2.5, w: 0.98, h: 2.4, sill: 0.02, px: 1, py: 1, fr: 0.13, dep: 0.06, wall: '#2b2320', mu: '#33261d', tex: 'stucco', grit: 0.3, bl: 0, lit: 2.2, e: 0 }); S('vPane', { kind: 1, bay: 2, fh: 3, w: 1.96, h: 2.96, sill: 0.02, px: 1, py: 1, fr: 0.05, dep: 0.05, wall: '#26282a', mu: '#2c2e30', tex: 'stucco', grit: 0.2, bl: 0, lit: 3, e: 0 });
  S('vSash', { bay: 1, fh: 2, w: 0.98, h: 1.96, py: 2, fr: 0.05, wall: '#d8d6ce', mu: '#d8d6ce', bl: 0.45, lit: 0.9 }, 'vPane'); S('vSashK', { mu: '#24282a', wall: '#24282a' }, 'vSash'); S('vFace', { kind: 4, tex: 'stucco', wall: '#fff4d8', sp: '#e9e4d3', glow: 0.9, grit: 0 });
  function neon(n, c, day) { S('neon' + n, { kind: 4, tex: 'stucco', wall: c, sp: day || c, glow: 2.6, grit: 0, rough: 0.4 }); }
  neon('Red', '#ff3a22', '#d8482f'); neon('Pink', '#ff4f9a', '#d9688f'); neon('Blue', '#4aa0ff', '#7fa6cf'); neon('Green', '#46ff8a', '#79b88f'); neon('White', '#fff1d6', '#e8e2d3'); neon('Yellow', '#ffc53a', '#d9b34c'); neon('Warm', '#ffc98a', '#cfc3ab');

  // ------------------------------------------------------------------ a front's frame
  V.front = function (k, a, b) { var dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); k.at(a[0], a[1], Math.atan2(-dz, dx)); return l; };
  // side i of an outline wound the kit's way, as a front: [left, right] seen from outside
  V.side = function (P, i) { P = L.wound(P); var n = P.length / 2, j = (i + 1) % n; return [[P[j * 2], P[j * 2 + 1]], [P[i * 2], P[i * 2 + 1]]]; };
  // which side of an outline faces a point best
  V.facing = function (P, x, z) { P = L.wound(P); var n = P.length / 2, best = 0, bd = 1e9; for (var i = 0; i < n; i++) { var j = (i + 1) % n, dx = P[j * 2] - P[i * 2], dz = P[j * 2 + 1] - P[i * 2 + 1], l = Math.hypot(dx, dz); if (l < 2.5) continue; var t = Math.max(0, Math.min(1, ((x - P[i * 2]) * dx + (z - P[i * 2 + 1]) * dz) / l / l)), d = Math.hypot(P[i * 2] + dx * t - x, P[i * 2 + 1] + dz * t - z); if (((x - P[i * 2]) * dz - (z - P[i * 2 + 1]) * dx) < 0) d += 50; if (d < bd) { bd = d; best = i; } } return best; };

  // what you bump into and stand on: the outline P (in the frame in hand) from y0 to y1, as one box where it is about a rectangle, else a thin wall along each side.
  // An ordinary building that is left out takes its walls with it, so every hand-made one needs this: V.body does it itself, and every prism and big box of
  // ours that has a cut gets it from V.harden (at the end of villagesmore.js)
  V.hard = function (k, P, y0, y1) {
    var m = k.m, W = [], i, j, A = 0, best = 0, u = 1, v = 0, n; for (i = 0; i < P.length; i += 2) W.push(m ? m[0] + P[i] * m[2] + P[i + 1] * m[3] : P[i], m ? m[1] - P[i] * m[3] + P[i + 1] * m[2] : P[i + 1]); if (m) { y0 += m[4]; y1 += m[4]; } if (y0 < 1) y0 = -1;
    W = L.wound(W); n = W.length / 2; for (i = 0; i < n; i++) { j = (i + 1) % n; var dx = W[j * 2] - W[i * 2], dz = W[j * 2 + 1] - W[i * 2 + 1], l = Math.hypot(dx, dz); A += W[i * 2] * W[j * 2 + 1] - W[j * 2] * W[i * 2 + 1]; if (l > best) { best = l; u = dx / l; v = dz / l; } }
    var a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (i = 0; i < n; i++) { var s = W[i * 2] * u + W[i * 2 + 1] * v, t = -W[i * 2] * v + W[i * 2 + 1] * u; a = Math.min(a, s); b = Math.max(b, s); c = Math.min(c, t); d = Math.max(d, t); }
    // (one box, if it does not stand out over a slanting front by more than a hand or two: at 307 Canal Street it closed the fire escape)
    var out = [[a, c], [b, c], [b, d], [a, d]].some(function (q) { for (var h = 0; h < n; h++) if (Math.hypot(W[h * 2] * u + W[h * 2 + 1] * v - q[0], -W[h * 2] * v + W[h * 2 + 1] * u - q[1]) < 0.9) return false; return true; });
    if (!out && Math.abs(A) / 2 > 0.95 * (b - a) * (d - c)) { var x = (a + b) / 2, z = (c + d) / 2; k.solids.push({ x: x * u - z * v, z: x * v + z * u, hx: (b - a) / 2, hz: (d - c) / 2, y0: y0, y1: y1, yaw: Math.atan2(-v, u), mat: 'stone', kind: 'building' }); return; }
    for (i = 0; i < n; i++) { j = (i + 1) % n; dx = W[j * 2] - W[i * 2]; dz = W[j * 2 + 1] - W[i * 2 + 1]; l = Math.hypot(dx, dz); if (l < 0.1) continue; var nx = dz / l, nz = -dx / l; if (V.inside(W, W[i * 2] + dx / 2 + nx * 0.05, W[i * 2 + 1] + dz / 2 + nz * 0.05)) { nx = -nx; nz = -nz; } k.solids.push({ x: W[i * 2] + dx / 2 - nx * 0.15, z: W[i * 2 + 1] + dz / 2 - nz * 0.15, hx: l / 2, hz: 0.15, y0: y0, y1: y1, yaw: Math.atan2(-nx, -nz), mat: 'stone', kind: 'building', face: true }); }
    V.lid(k, W, u, v, y1);
  };
  // the roof of an outline that is no rectangle: flat boxes side by side, cut across at every corner (a slanting side in steps of half a metre, hidden by the walls)
  V.lid = function (k, W, u, v, y1) {
    var n = W.length / 2, S = [], T = [], i, j, e, out = []; for (i = 0; i < n; i++) { S.push(W[i * 2] * u + W[i * 2 + 1] * v); T.push(-W[i * 2] * v + W[i * 2 + 1] * u); }
    function cross(t) { var r = []; for (i = 0; i < n; i++) { j = (i + 1) % n; if (T[i] > t !== T[j] > t) r.push(S[i] + (S[j] - S[i]) * (t - T[i]) / (T[j] - T[i])); } return r.sort(function (a, b) { return a - b; }); }
    var C = T.slice().sort(function (a, b) { return a - b; }).filter(function (t, i, l) { return !i || t - l[i - 1] > 0.02; });
    for (e = 0; e + 1 < C.length; e++) {
      var t0 = C[e], t1 = C[e + 1], A = cross(t0 + 0.005), B = cross(t1 - 0.005), m = 0, q; for (i = 0; i < A.length && i < B.length; i++) m = Math.max(m, Math.abs(A[i] - B[i])); m = Math.max(1, Math.min(40, Math.ceil(m / 0.5)));
      for (q = 0; q < m; q++) { var a = t0 + (t1 - t0) * q / m, b = t0 + (t1 - t0) * (q + 1) / m, X = cross((a + b) / 2), h; for (h = 0; h + 1 < X.length; h += 2) { var o = out.filter(function (o) { return Math.abs(o[3] - a) < 0.03 && Math.abs(o[0] - X[h]) < 0.12 && Math.abs(o[1] - X[h + 1]) < 0.12; })[0]; if (o) o[3] = b; else out.push([X[h], X[h + 1], a, b]); } }
    }
    out.forEach(function (o) { if (o[1] - o[0] < 0.3) return; var s = (o[0] + o[1]) / 2, t = (o[2] + o[3]) / 2; k.solids.push({ x: s * u - t * v, z: s * v + t * u, hx: (o[1] - o[0]) / 2, hz: (o[3] - o[2]) / 2, y0: y1 - 0.35, y1: y1, yaw: Math.atan2(-v, u), mat: 'stone', kind: 'building' }); });
  };
  V.inside = function (P, x, z) { var r = false, n = P.length / 2, i, j; for (i = 0, j = n - 1; i < n; j = i++) { var a = P[i * 2 + 1], b = P[j * 2 + 1]; if (a > z !== b > z && x < (P[j * 2] - P[i * 2]) * (z - a) / (b - a) + P[i * 2]) r = !r; } return r; };
  V.first = L.list.length; V.mine = function (o) { return !!o.hard; };
  V.harden = function () { var l = L.list.slice(V.first); (L.before = L.before || []).push(function () { l.forEach(function (o) { if (!o.shell || !(o.cut && o.cut.length || o.id === 'squareBacks')) return; var f = o.shell; o.hard = true; o.shell = function (k) { var p = k.prism, b = k.box; k.prism = function (P, y0, y1) { if (y1 - y0 > 1.5) V.hard(this, P, y0, y1); return p.apply(this, arguments); }; k.box = function (x, z, w, d, y0, y1, s, q) { if (w > 3 && d > 3 && y1 - y0 > 2) { var c = Math.cos(q && q.yaw || 0), e = Math.sin(q && q.yaw || 0), h = function (i, j) { return [x + i * w / 2 * c + j * d / 2 * e, z - i * w / 2 * e + j * d / 2 * c]; }; V.hard(this, [].concat(h(-1, -1), h(1, -1), h(1, 1), h(-1, 1)), y0, y1); } return b.apply(this, arguments); }; try { return f(k); } finally { o.hit = k.solids; k.prism = p; k.box = b; } }; }); }); };
  V.parapet = function (k, P, y, h, s, t) { t = t || 0.35; k.cornice(P, y, [[0, 0], [0, h], [-t, h], [-t, 0]], s); };   // (flush with the wall: k.parapet stands 6 cm out with nothing under it, and from the street the sky shows through)
  V.body = function (k, P, H, o) {
    o = o || {}; P = L.wound(P); if (o.hard !== false) V.hard(k, P, 0, H); var n = P.length / 2, i, f = o.fronts || [];
    for (i = 0; i < n; i++) { if (f.indexOf(i) >= 0) continue; var j = (i + 1) % n, back = (o.rear || []).indexOf(i) >= 0; k.wall(P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1], 0, H, back ? o.rearS || 'vRear' : o.s || 'vParty', back ? { b: 4 } : null); }
    k.cap(P, H, o.roof || 'vTar'); if (o.par !== 0) V.parapet(k, P, H, o.par || 0.7, o.s || 'vParty', 0.3);
    (o.top || []).forEach(function (t) { k.box(t[0], t[1], t[2], t[3], H, H + t[4], t[6] || o.s || 'vParty', { yaw: t[5] || 0, plain: true, top: 'vTar' });
      if (o.hard !== false) { var m = k.m || [0, 0, 1, 0, 0]; k.solid(m[0] + t[0] * m[2] + t[1] * m[3], m[1] - t[0] * m[3] + t[1] * m[2], t[2] / 2, t[3] / 2, H + m[4] - 0.3, H + m[4] + t[4], (t[5] || 0) + Math.atan2(m[3], m[2])); }   // (a house on the roof is as solid as the one under it)
    }); return P;
  };

  // ------------------------------------------------------------------ small pieces, in the front's frame
  V.slab = function (k, x0, x1, y0, y1, z1, s, o) {   // from the wall (or o.z0) out to z1: its face, its two ends, its top and (o.under) its underside
    o = o || {}; var z0 = o.z0 || 0, p = { plain: true }; if (k.hedge(x0 / 2 + x1 / 2, z0 / 2 + z1 / 2, x1 - x0, z1 - z0, y0, y1, s)) return k; k.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], s, o.win ? { u: 0 } : p);
    if (!o.noEnds) { k.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], s, p); k.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], s, p); }
    if (o.top !== false) k.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], s, p); if (o.under) k.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], s, p); return k;
  };
  V.run = function (k, x0, x1, y, prof, s) {
    k.cornice([x1, 0, x0, 0], y, prof, s, { open: true }); var n = prof.length, A = [[0, prof[0][1]]].concat(prof, [[0, prof[n - 1][1]]]).filter(function (p, i, q) { return !i || Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) > 1e-3; });
    if (A.length > 2) [[x0, -1], [x1, 1]].forEach(function (e) { k.poly(A.map(function (p) { return [e[0], y + p[1], p[0]]; }), s, { n: [e[1], 0, 0] }); }); return k;
  };
  // the height of a cornice h from its foot, standing out by d: a frieze, a bed moulding, a corona, a gutter
  V.crown = function (h, d) { return [[0.05, 0], [0.05, h * 0.42], [d * 0.22, h * 0.52], [d * 0.24, h * 0.62], [d * 0.8, h * 0.66], [d * 0.84, h * 0.82], [d, h * 0.94], [d, h], [0, h]]; };
  V.belt = function (h, d) { return [[0, 0], [d * 0.35, h * 0.1], [d * 0.4, h * 0.45], [d, h * 0.6], [d, h], [0, h]]; };
  V.half = function (k, x, r, y0, y1, s, o) {
    o = o || {}; var c = o.cap || r * 2, b = o.foot == null ? r * 1.1 : o.foot, n = o.n || 4, z = o.z || 0, t = r * 0.86, a = PI / 2; if (o.whole) a = PI;
    var P = b ? [[r * 1.35, y0], [r * 1.35, y0 + b * 0.55], [r, y0 + b], [t, y1 - c]] : [[r, y0], [t, y1 - c]];
    if (o.lite) { k.lathe(x, z, [[r * 1.35, y0], [r, y0 + b], [t, y1 - c], [t * 1.6, y1 - c * 0.12]], n, s, { a0: -a, a1: a }); V.slab(k, x - t * 1.75, x + t * 1.75, y1 - c * 0.16, y1, z + t * 1.75, s, { under: true, top: false }); return k; }
    k.lathe(x, z, P.concat(o.cor ? [[t * 1.12, y1 - c * 0.96], [t * 1.3, y1 - c * 0.55], [t * 1.15, y1 - c * 0.5], [t * 1.65, y1 - c * 0.12]] : [[t * 1.25, y1 - c * 0.45], [t * 1.35, y1 - c * 0.25]]), o.whole ? n * 2 : n, s, { a0: -a, a1: a });
    V.slab(k, x - t * 1.75, x + t * 1.75, y1 - c * 0.16, y1, z + t * 1.75, s, { under: true, top: false, z0: o.whole ? z - t * 1.75 : 0 }); return k;
  };
  V.ring = function (k, x, y, w, t, d, s, o) {   // round the arch whose opening is w wide and springs at y
    o = o || {}; var n = o.n || 8, i, r = w / 2, rise = (o.rise == null ? r : o.rise) / r, p = function (a, q) { return [x - Math.cos(a) * q, y + Math.sin(a) * q * (q > r ? (rise * r + t) / (r + t) : rise)]; };
    for (i = 0; i < n; i++) { var a = PI * i / n, b = PI * (i + 1) / n, A = p(a, r), B = p(b, r), C = p(b, r + t), D = p(a, r + t), m = (a + b) / 2, z0 = o.z0 || 0; k.quad([A[0], A[1], d], [B[0], B[1], d], [C[0], C[1], d], [D[0], D[1], d], s, { n: [0, 0, 1], plain: true }); k.quad([C[0], C[1], z0], [D[0], D[1], z0], [D[0], D[1], d], [C[0], C[1], d], s, { n: [-Math.cos(m), Math.sin(m), 0], plain: true }); if (o.inner !== false) { k.quad([A[0], A[1], z0], [B[0], B[1], z0], [B[0], B[1], d], [A[0], A[1], d], s, { n: [Math.cos(m), -Math.sin(m), 0], plain: true }); } }
    if (o.key) V.slab(k, x - t * 0.7, x + t * 0.7, y + rise * r - t * 0.3, y + rise * r + t * 1.5, d + 0.06, s, { under: true }); return k;
  };
  function flip(k) { var X = k.X, n = X.length; for (var i = n - 6; i < n; i += 3) { var t = X[i + 1]; X[i + 1] = X[i + 2]; X[i + 2] = t; } }   // the last four corners went round the other way
  V.flip = flip;
  V.disc = function (k, x, y, r, z, s, n) { var P = [], i; n = n || 20; for (i = 0; i < n; i++) P.push([x + Math.cos(i * 2 * PI / n) * r, y + Math.sin(i * 2 * PI / n) * r, z]); k.poly(P, s, { n: [0, 0, 1] }); return k; };
  V.stroke = function (k, x0, y0, x1, y1, w, z, s) { var dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, a = -dy / l * w / 2, b = dx / l * w / 2, e = dx / l * w * 0.45, f = dy / l * w * 0.45; k.quad([x0 - e - a, y0 - f - b, z], [x1 + e - a, y1 + f - b, z], [x1 + e + a, y1 + f + b, z], [x0 - e + a, y0 - f + b, z], s, { n: [0, 0, 1], plain: true }); return k; };
  V.clock = function (k, x, y, r, z, o) {
    o = o || {}; V.disc(k, x, y, r * 1.12, z, o.rim || 'vIron', 24); V.disc(k, x, y, r, z + 0.03, o.face || 'vFace', 24); var i, h = o.at || [10, 9]; for (i = 0; i < 12; i++) { var a = i * PI / 6, c = Math.sin(a), d = Math.cos(a); V.stroke(k, x + c * r * 0.76, y + d * r * 0.76, x + c * r * 0.9, y + d * r * 0.9, r * (i % 3 ? 0.05 : 0.1), z + 0.05, 'vBlack'); }
    [[(h[0] + h[1] / 60) * PI / 6, 0.5, 0.09], [h[1] * PI / 30, 0.78, 0.06]].forEach(function (q) { V.stroke(k, x - Math.sin(q[0]) * r * 0.12, y - Math.cos(q[0]) * r * 0.12, x + Math.sin(q[0]) * r * q[1], y + Math.cos(q[0]) * r * q[1], r * q[2], z + 0.06, 'vBlack'); }); return k;
  };
  // ------------------------------------------------------------------ letters: strokes on a field 4 wide and 6 high
  var G = { A: '0,0 2,6 4,0|0.8,2.2 3.2,2.2', B: '0,0 0,6 2.8,6 3.7,5.2 3.7,3.9 2.8,3.2 0,3.2|2.8,3.2 4,2.4 4,0.9 3,0 0,0', C: '4,4.9 3,6 1,6 0,4.9 0,1.1 1,0 3,0 4,1.1', D: '0,0 0,6 2.6,6 4,4.6 4,1.4 2.6,0 0,0', E: '3.8,0 0,0 0,6 3.8,6|0,3.1 3,3.1', F: '0,0 0,6 3.8,6|0,3.1 3,3.1', G: '4,4.9 3,6 1,6 0,4.9 0,1.1 1,0 3,0 4,1.1 4,2.8 2.4,2.8', H: '0,0 0,6|4,0 4,6|0,3.1 4,3.1', I: '2,0 2,6', J: '3.4,6 3.4,1.1 2.5,0 1,0 0.2,1.1', K: '0,0 0,6|4,6 0,2.6|1.4,3.8 4,0', L: '0,6 0,0 3.7,0', M: '0,0 0,6 2,2 4,6 4,0', N: '0,0 0,6 4,0 4,6', O: '1,0 0,1.1 0,4.9 1,6 3,6 4,4.9 4,1.1 3,0 1,0', P: '0,0 0,6 3,6 4,5 4,3.8 3,2.8 0,2.8', Q: '1,0 0,1.1 0,4.9 1,6 3,6 4,4.9 4,1.1 3,0 1,0|2.5,1.6 4.2,-0.4', R: '0,0 0,6 3,6 4,5 4,4 3,3 0,3|2.2,3 4,0', S: '3.9,5 3,6 1,6 0,5 0,4 1,3.2 3,2.8 4,2 4,1 3,0 1,0 0,1', T: '0,6 4,6|2,6 2,0', U: '0,6 0,1.1 1,0 3,0 4,1.1 4,6', V: '0,6 2,0 4,6', W: '-0.4,6 0.8,0 2,4.4 3.2,0 4.4,6', X: '0,0 4,6|0,6 4,0', Y: '0,6 2,3 4,6|2,3 2,0', Z: '0,6 4,6 0,0 4,0',
    0: '1,0 0,1.1 0,4.9 1,6 3,6 4,4.9 4,1.1 3,0 1,0', 1: '0.8,4.8 2.2,6 2.2,0', 2: '0,5 1,6 3,6 4,5 4,3.9 0,0 4,0', 3: '0,5.2 1,6 3,6 3.8,5.2 3.8,3.9 2.9,3.2 1.6,3.2|2.9,3.2 4,2.3 4,0.9 3,0 1,0 0,0.9', 4: '3,0 3,6 0,1.8 4.2,1.8', 5: '3.8,6 0.4,6 0.2,3.4 2.8,3.7 4,2.6 4,1.1 3,0 1,0 0,0.8', 6: '3.6,5.4 2.8,6 1.1,6 0,4.6 0,1.1 1,0 3,0 4,1.1 4,2.5 3,3.5 1,3.5 0,2.6', 7: '0,6 4,6 1.4,0', 8: '1,3.2 0.2,4 0.2,5.1 1,6 3,6 3.8,5.1 3.8,4 3,3.2 1,3.2 0,2.2 0,1 1,0 3,0 4,1 4,2.2 3,3.2', 9: '4,3.4 3,2.5 1,2.5 0,3.5 0,4.9 1,6 3,6 4,4.9 4,1.4 2.9,0 1,0', '&': '4,0 0.8,4.4 0.8,5.4 1.5,6 2.4,6 3,5.3 2.8,4.2 0.4,2.4 0,1.2 0.8,0 2.2,0 4,2.4', '.': '1.9,0.1 2.1,0.1', "'": '2.1,6 1.8,4.8', '-': '0.8,3 3.2,3', '!': '2,6 2,1.8|2,0.1 2,0.2', ':': '2,1.4 2,1.5|2,4.2 2,4.3' }, NARROW = { I: 1.4, '.': 1.2, "'": 1.2, '!': 1.4, ' ': 2.4, 1: 3, ':': 1.2 };
  V.glyphs = {}; Object.keys(G).forEach(function (c) { V.glyphs[c] = G[c].split('|').map(function (l) { return l.split(' ').map(function (p) { return p.split(',').map(Number); }); }); });
  V.width = function (t, h, sp) { var w = 0; t.toUpperCase().split('').forEach(function (c) { w += (NARROW[c] || 4) + (sp || 1.7); }); return (w - (sp || 1.7)) * h / 6; };
  V.text = function (k, t, x, y, h, z, s, o) {   // centred on x, standing on y, letters h high
    o = o || {}; if (o.lit) s = V.LIT[s] || s; var u = h / 6, sp = o.sp || 1.7, q = o.nx || 1, X = o.up ? x : x - V.width(t, h, sp) * q / 2, Y = y; t = t.toUpperCase(); if (o.up) Y = y + (t.length - 1) * h * 1.28;
    t.split('').forEach(function (c) { var n = NARROW[c] || 4, off = o.up ? -2 : (n - 4) / 2; (V.glyphs[c] || []).forEach(function (l) { if (o.neon) k.tube(l.map(function (p) { return [X + (p[0] + off) * u * q, Y + p[1] * u, z]; }), o.neon, 4, s); else for (var i = 0; i + 1 < l.length; i++) V.stroke(k, X + (l[i][0] + off) * u * q, Y + l[i][1] * u, X + (l[i + 1][0] + off) * u * q, Y + l[i + 1][1] * u, u * (o.w || 1), z, s); }); if (o.up) Y -= h * 1.28; else X += (n + sp) * u * q; }); return k;
  };
  // a sign board with words on it
  V.sign = function (k, x0, x1, y0, y1, z, board, words, ink, o) { o = o || {}; V.slab(k, x0, x1, y0, y1, z, board, { under: true, z0: o.z0 }); var h = o.h || (y1 - y0) * 0.5, w = V.width(words, h), m = (x1 - x0) * 0.92; if (w > m) h *= m / w; V.text(k, words, (x0 + x1) / 2, (y0 + y1 - h) / 2, h, z + 0.02, ink, Object.assign({ w: 1.45, lit: true }, o)); return k; };
  // ------------------------------------------------------------------ stairs, rails, awnings
  V.rails = function (k, x0, x1, z, y, h, o) { o = o || {}; var s = o.s || 'vIron', n = Math.max(1, Math.round((x1 - x0) / (o.gap || 0.24))), i; k.quad([x0, y + h - 0.05, z], [x1, y + h - 0.05, z], [x1, y + h, z], [x0, y + h, z], s); k.quad([x1, y + h - 0.05, z], [x0, y + h - 0.05, z], [x0, y + h, z], [x1, y + h, z], s); for (i = 0; i <= n; i++) k.tube([[x0 + (x1 - x0) * i / n, y, z], [x0 + (x1 - x0) * i / n, y + h + (o.spike ? 0.12 : 0), z]], 0.014, 3, s); return k; };
  // a fence from one point of the frame to another
  V.fence = function (k, x0, z0, x1, z1, y, h, o) { o = o || {}; var s = o.s || 'vIron', l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / (o.gap || 0.22))), i, r = o.r || 0.013; [y + 0.12, y + h * 0.9].forEach(function (Y) { k.tube([[x0, Y, z0], [x1, Y, z1]], 0.018, 3, s); }); for (i = 0; i <= n; i++) { var t = i / n, big = i % (o.post || 1e9) === 0; k.tube([[x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t], [x0 + (x1 - x0) * t, y + h + (big ? 0.15 : 0), z0 + (z1 - z0) * t]], big ? 0.04 : r, 3, s); } return k; };
  // the shape js/escape.js climbs (RP.Escape.put; J.escape in fronts.js at the scale w / 3.9): every flight rises to the right, a hole over it, the drop ladder at the left, the ladder to the roof at the right.
  // The drop ladder ends 2.4 m over the walk: in reach of a jump, over everybody's head.
  // ys: the landings from the bottom up · o.s its paint · o.bars from bar to bar · o.cor where a cornice begins that the roof ladder must go round · o.ladder false: only to look at
  V.escape = function (k, x, w, ys, o) {
    o = o || {}; var s = o.s || 'vIron', drop = Math.max(1, ys[0] - 2.55), q = w / 3.9, d = 1.05 * q, z0 = 0.62 * q, x0 = x - w / 2, x1 = x + w / 2, a = x0 + 0.45 * q, b = x1 - 0.55 * q, n = ys.length, i, j, p = { plain: true }, m = k.m;
    function floor(u0, u1, v0, v1, y) { if (u1 - u0 < 0.05) return; k.quad([u0, y, v1], [u1, y, v1], [u1, y, v0], [u0, y, v0], 'vGrate', p); k.quad([u0, y - 0.04, v0], [u1, y - 0.04, v0], [u1, y - 0.04, v1], [u0, y - 0.04, v1], 'vGrate', p); }
    function ladder(X, z, y0, y1, hook) { [-0.2, 0.2].forEach(function (e) { var t = [[X + e, y0, z], [X + e, y1, z]]; if (hook) t.push([X + e, y1 + 0.3, z - 0.1], [X + e, y1 + 0.35, z - 0.45]); k.tube(t, 0.018, 3, s); }); for (var r = y0 + 0.31; r < y1 - 0.05; r += 0.31) k.tube([[X - 0.2, r, z], [X + 0.2, r, z]], 0.012, 3, s); }
    ys.forEach(function (y, i) {
      if (i) { var u = y - ys[i - 1], h0 = Math.min(x1 - 2.1 * q, a + (b - a) * Math.max(0, u - 1.85) / u - 0.25); floor(x0, x1, z0, d, y); floor(x0, h0, 0.05, z0, y); floor(b, x1, 0.05, z0, y); } else floor(x0, x1, 0.05, d, y);
      V.slab(k, x0, x1, y - 0.08, y, d, s, { top: false, z0: d - 0.04 });
      [y + 0.45, y + 0.92].forEach(function (Y) { k.tube([[x0, Y, 0], [x0, Y, d], [x1, Y, d], [x1, Y, 0]], 0.02, 3, s); }); var c = Math.round(w / (o.bars || 0.3)); for (j = 0; j <= c; j++) k.tube([[x0 + w * j / c, y, d], [x0 + w * j / c, y + 0.92, d]], 0.012, 3, s);
      [x0 + 0.35 * q, x1 - 0.35 * q].forEach(function (e) { k.tube([[e, y - 0.05, d - 0.1], [e, y - 0.7, 0.02]], 0.022, 3, s); });
      if (i + 1 < n) { var h = ys[i + 1] - y; [0.14 * q, 0.6 * q].forEach(function (z) { [1, -1].forEach(function (f) { var A = [a, y - 0.03, z], B = [b, y + h - 0.13, z], C = [b, y + h + 0.03, z], E = [a, y + 0.13, z]; k.poly(f > 0 ? [A, B, C, E] : [E, C, B, A], s, { n: [0, 0, f], plain: true }); }); });
        for (j = 1; j < 11; j++) { var t = j / 11, X = a + (b - a) * t, Y = y + h * t; [1, -1].forEach(function (f) { var P = [[X - 0.1, Y, 0.6 * q], [X + 0.1, Y, 0.6 * q], [X + 0.1, Y, 0.14 * q], [X - 0.1, Y, 0.14 * q]]; if (f > 0) k.quad(P[0], P[1], P[2], P[3], s, p); else if (j % 2) k.quad(P[3], P[2], P[1], P[0], s, p); }); }
        k.tube([[a, y + 0.88, z0], [b - 0.75 * q, y + h + 0.05, z0]], 0.016, 3, s); }
    });
    if (o.ladder === false) return k; ladder(x0 + 0.42 * q, d + 0.06, ys[0] - drop, ys[0] + 0.95); ladder(b, 0.16 * q, ys[n - 1], ys[n - 1] + 3.9, true);
    if (n > 1 && RP.Escape && RP.Escape.put && m) RP.Escape.put({ x: m[0] + x * m[2], z: m[1] - x * m[3], yaw: Math.atan2(m[3], m[2]), w: w, drop: drop, cor: o.cor, Y: ys.map(function (y) { return y + (m[4] || 0); }), c: { vRed: 1053241, icreamP: 5921370 }[s] });
    return k;
  };
  S('vGrate', { kind: 2, bay: 0, fh: 0.12, h: 0.05, mw: 0, wall: '#3a3c3b', sp: '#17191a', tex: 'stucco', grit: 0.2, e: 0 });
  // steps up to a door h above the walk. o.s: stone, o.run: one tread, o.rail: style of the railing (false: none), o.land: the landing's depth
  V.stoop = function (k, x, w, h, o) {
    o = o || {}; var s = o.s || 'vBrown', n = Math.max(1, Math.round(h / 0.18)), r = o.run || 0.28, l = o.land == null ? 0.9 : o.land, i, out = l + n * r, m = { plain: true }, y0 = o.y0 == null ? 0.15 : o.y0; h -= y0;
    for (i = 0; i < n; i++) { var y = y0 + h * (n - i) / n, a = i ? l + i * r : 0, b = l + (i + 1) * r; k.quad([x - w / 2, y - h / n, b], [x + w / 2, y - h / n, b], [x + w / 2, y, b], [x - w / 2, y, b], s, m); k.quad([x - w / 2, y, b], [x + w / 2, y, b], [x + w / 2, y, a], [x - w / 2, y, a], s, m); }
    [-1, 1].forEach(function (q) { var X = x + q * w / 2, P = [[X, y0, 0], [X, y0, out], [X, y0 + h / n, out], [X, y0 + h, l + r], [X, y0 + h, 0]]; k.poly(P, s, { n: [q, 0, 0] });
      if (o.rail !== false) { var R = o.rail || 'vIron', nb = Math.round(out / 0.22), j; if (o.solid) { k.poly(P.map(function (p, i) { return [X + q * 0.28, p[1] + (i > 1 ? 0.5 : 0), p[2]]; }), s, { n: [q, 0, 0] }); k.quad([X - 0, y0 + h + 0.5, l + r], [X + q * 0.28, y0 + h + 0.5, l + r], [X + q * 0.28, y0 + h / n + 0.5, out], [X, y0 + h / n + 0.5, out], s, { n: L.norm([0, n * r, h]), plain: true }); if (q > 0) flip(k); }
        k.tube([[X, y0 + h + 0.92, 0], [X, y0 + h + 0.92, l], [X, y0 + 0.98, out - 0.1], [X, y0 + 0.9, out + 0.1]], 0.03, 4, R); for (j = 1; j <= nb; j++) { var z = out * j / nb - 0.08, yy = z < l ? y0 + h : y0 + h * (1 - (z - l) / (n * r)); k.tube([[X, yy, z], [X, yy + 0.92, z]], 0.012, 3, R); } k.lathe(X, out, [[0.1, y0], [0.1, y0 + 0.1], [0.055, y0 + 0.2], [0.055, y0 + 0.95], [0.1, y0 + 1.0], [0.06, y0 + 1.12], [0, y0 + 1.18]], 6, R); } });
    return out;
  };
  // solid boxes for it, in the world: call from shell with the same frame
  V.solid = function (k, x0, x1, z0, z1, y0, y1) { var m = k.m || [0, 0, 1, 0, 0], x = (x0 + x1) / 2, z = (z0 + z1) / 2; k.solid(m[0] + x * m[2] + z * m[3], m[1] - x * m[3] + z * m[2], Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, y0, y1, Math.atan2(m[3], m[2])); return k; };
  V.stoopSolid = function (k, x, w, h, o) { o = o || {}; var r = o.run || 0.28, l = o.land == null ? 0.9 : o.land, n = Math.max(1, Math.round(h / 0.18)), m = Math.ceil(n / 2), i; for (i = 0; i < m; i++) V.solid(k, x - w / 2, x + w / 2, i ? l + (2 * i - 1) * r : 0, l + (2 * i + 1) * r, 0, 0.15 + (h - 0.15) * (1 - 2 * i / n)); };
  V.awning = function (k, x0, x1, y, d, s, o) { o = o || {}; var h = o.h || d * 0.55, f = o.fall || 0.25; k.quad([x0, y - h, d], [x1, y - h, d], [x1, y, 0.03], [x0, y, 0.03], s, { plain: !o.win }); k.quad([x1, y - h, d], [x0, y - h, d], [x0, y, 0.03], [x1, y, 0.03], s, { plain: true }); k.quad([x0, y - h - f, d], [x1, y - h - f, d], [x1, y - h, d], [x0, y - h, d], s, { plain: true }); [[x0, -1], [x1, 1]].forEach(function (e) { k.poly([[e[0], y - h, d], [e[0], y, 0.03], [e[0], y - h, 0.03]], s, { n: [e[1], 0, 0] }); }); if (o.words) V.text(k, o.words, (x0 + x1) / 2, y - h - f + f * 0.18, f * 0.64, d + 0.02, o.ink || 'vWhite', o); return k; };
  V.lantern = function (k, x, y, z, h, s, glow) { k.lathe(x, z, [[0, y], [h * 0.14, y + h * 0.06], [h * 0.26, y + h * 0.7]], 6, glow || 'neonWarm', { flat: true }); k.lathe(x, z, [[h * 0.32, y + h * 0.7], [h * 0.1, y + h * 0.92], [0, y + h * 1.05]], 6, s || 'vIron', { flat: true }); k.lathe(x, z, [[h * 0.03, y - h * 0.15], [h * 0.12, y + h * 0.06]], 6, s || 'vIron'); return k; };
  V.banner = function (k, x, y, z, w, h, s) { k.quad([x, y, z], [x, y, z + w], [x, y + h, z + w], [x, y + h, z], s, { n: [-1, 0, 0], plain: true }); k.quad([x, y, z + w], [x, y, z], [x, y + h, z], [x, y + h, z + w], s, { n: [1, 0, 0], plain: true }); k.tube([[x, y + h, 0], [x, y + h, z + w]], 0.03, 4, 'vIron'); return k; };
  V.flag = function (k, x, y, z, w, h, stripes, tilt) {   // on a pole leaning out of the wall; stripes from the top down
    var t = tilt || 0.75, l = h + 1.6, c = Math.cos(t), s = Math.sin(t); k.tube([[x, y, z], [x, y + l * c, z + l * s]], 0.03, 4, 'vSteel'); stripes.forEach(function (q, i) { var a = (l - h * i / stripes.length), b = (l - h * (i + 1) / stripes.length), A = [x, y + a * c, z + a * s], B = [x, y + b * c, z + b * s]; k.leaf([[A[0], A[1], A[2]], [B[0], B[1], B[2]], [B[0] + 0.12, B[1] - w, B[2] + 0.1], [A[0] + 0.12, A[1] - w, A[2] + 0.1]], q); }); return k;
  };

  // ------------------------------------------------------------------ cast iron
  // Each paint has five looks: W tall windows, A round-headed ones, T wide ones in threes, G the shop floor, P the bare iron
  V.paint = function (n, wall, frame) {
    var f = frame || '#2f3231'; S(n + 'W', { kind: 1, bay: 2.5, fh: 4, w: 1.94, h: 3.0, sill: 0.42, n: 1, dep: 0.42, px: 1, py: 2, fr: 0.07, tex: 'stucco', wall: wall, mu: f, rough: 0.6, grit: 0.75, bl: 0.3, lit: 0.9, e: 0.45 });
    S(n + 'S', { w: 1.6, h: 2.8, sill: 0.55, px: 2 }, n + 'W'); S(n + 'A', { kind: 5, w: 1.5, h: 3.0, sill: 0.62 }, n + 'W'); S(n + 'T', { bay: 6, w: 5.3, h: 2.7, sill: 0.6, n: 3, mw: 0.26, dep: 0.36, mu: f }, n + 'W');
    S(n + 'G', { fh: 5, w: 2.1, h: 3.7, sill: 0.5, py: 1, dep: 0.5, bl: 0, lit: 3, fr: 0.06 }, n + 'W'); S(n + 'P', { kind: 0 }, n + 'W'); return n;
  };
  ['cream #c9bfa9', 'white #cbc9c1', 'grey #9c9d9b', 'blue #a3a9ac', 'tan #a89a80', 'dark #4a4d4e', 'black #2c2d2e', 'olive #63675a', 'red #5f3329', 'sand #b9ac92'].forEach(function (c) { c = c.split(' '); V.paint('i' + c[0], c[1], /dark|black/.test(c[0]) ? '#1f2121' : c[0] === 'cream' || c[0] === 'sand' ? '#5a4c3b' : null); });
  /*
   * V.iron(k, o, near): o.a, o.b its ends (left, right) · o.H to the top of the cornice · o.st storeys, the street floor counted · o.g height of the street floor ·
   * o.n bays · o.c paint ('cream' ...) · o.t kind of front:
   *   'v' Venetian: arches on little columns between big ones, a balustrade at each floor · 'c' columns between tall windows, a moulding at each floor ·
   *   'p' flat pilasters (neo-Grec, from about 1878) · 'w' heavy piers, wide windows in threes (from about 1885) · 's' two floors under one arch ("sperm candle", 1860)
   * o.e: width of the piers at the ends · o.k: every how many bays a heavier pier (0: none) · o.ped: a pediment over the cornice, metres wide · o.h: height of the cornice
   */
  V.SHOPS = ['MERCER & SONS', 'NORTH LIGHT', 'OBJECTS', 'SALT', 'PLAIN GOODS', 'STUDIO NINE', 'VERY SMALL BAG', 'LINEN', 'FORM', 'WHITE ROOM', 'THE GOOD CHAIR', 'HALF PRICE NOTHING'];
  // the openings of an iron front's street floor, for whoever fills them with shops (metres above the pavement; x, z the middle of the opening on the wall's plane,
  // yaw as in k.at: the opening's own +z looks at the street; lx its middle along the front). step: there is an iron step 0.32 high here, so a door belongs here
  V.ironBays = function (o) {
    var dx = o.b[0] - o.a[0], dz = o.b[1] - o.a[1], len = Math.hypot(dx, dz), n = o.n, e = o.e || 0.42, g = o.g || 5, bw = (len - 2 * e) / n, R = [], i, half = function (i) { return i === 0 || i === n ? 0.02 : (o.heavy ? o.heavy.indexOf(i) >= 0 : o.k && i % o.k === 0) ? e * 0.5 : 0.17; };
    for (i = 0; i < n; i++) { var a = e + i * bw + half(i), b = e + (i + 1) * bw - half(i + 1), m = (a + b) / 2; R.push({ x: o.a[0] + dx * m / len, z: o.a[1] + dz * m / len, y: 0.05, yaw: Math.atan2(-dz, dx), w: b - a, h: g - 0.8, lx: m, bay: i, step: (i + (o.d || 0)) % 3 === 1 || n < 3 && i === n - 1 }); }
    return R;
  };
  // o.open: the openings are left open, without glass, doors, names or awnings of ours (see V.ironBays)
  // a shop's or a hall's door between iron columns, over the shop glass that stands there anyway (js/city/shops.js, glass()): two leaves with tall panes and a light above, in the front's own
  // paint P; of eight, one is of dark wood, one a gallery's plain steel door; three have the bells of the floors above beside them
  V.ironDoor = function (k, x, y, P, q) {
    var v = q % 8, s = v === 5 ? 'vIron' : v === 2 ? 'vBrown' : P, h = 2.35, b = function (x0, x1, y0, y1, z, st) { V.slab(k, x + x0, x + x1, y + y0, y + y1, z, st || s, { z0: 0.02 }); };
    [-1, 1].forEach(function (d) { b(d * 0.7 - 0.05, d * 0.7 + 0.05, 0, 3.05, 0.16); }); b(-0.65, 0.65, h, h + 0.12, 0.16); b(-0.65, 0.65, 2.95, 3.05, 0.16);
    if (v === 5) { b(-0.65, 0.65, 0, h, 0.09, 'vSteel'); b(0.44, 0.48, 0.9, 1.3, 0.16, 'vIron'); b(-0.65, 0.65, 0.02, 0.2, 0.1, 'vIron'); }
    else {
      b(-0.65, 0.65, 0, v % 3 ? 0.62 : 0.3, 0.09); b(-0.65, 0.65, h - 0.14, h, 0.09); b(-0.1, -0.008, 0.3, h - 0.14, 0.09); b(0.008, 0.1, 0.3, h - 0.14, 0.09); b(-0.65, -0.55, 0.3, h - 0.14, 0.09); b(0.55, 0.65, 0.3, h - 0.14, 0.09);
      if (v % 3) { b(-0.52, -0.16, 0.12, 0.5, 0.115); b(0.16, 0.52, 0.12, 0.5, 0.115); } [-0.055, 0.055].forEach(function (d) { b(d - 0.015, d + 0.015, 0.85, 1.35, 0.15, 'vSteel'); });
    }
    if (v % 3 === 1) { b(0.8, 0.95, 1.15, 1.5, 0.07, 'vSteel'); for (var i = 0; i < 4; i++) b(0.83, 0.86, 1.2 + i * 0.075, 1.23 + i * 0.075, 0.085, 'vIron'); }
  };
  // the floors above the street floor, from the first to where the cornice begins: o.ys if they are known, else each storey o.r times as high as the one below it (as built: they get lower toward the top)
  V.levels = function (o, top) { var g = o.g || 5, n = o.st - 1, r = o.r || 1, R = [g], s = 0, i; if (o.ys) return o.ys.slice(0, n).concat([top]); for (i = 0; i < n; i++) s += Math.pow(r, i); for (i = 0; i < n; i++) R.push(i === n - 1 ? top : R[i] + (top - g) / s * Math.pow(r, i)); return R; };
  V.iron = function (k, o, near) {
    var len = V.front(k, o.a, o.b), n = o.n, t = o.t || 'c', c = 'i' + (o.c || 'cream'), P = c + 'P', e = o.e || 0.42, hc = o.h || 1.25, g = o.g || 5, bw = (len - 2 * e) / n, top = o.H - hc, Y = V.levels(o, top), i, j, y, x, W = c + (t === 'v' ? 'A' : t === 's' ? 'S' : t === 'w' ? 'T' : 'W'), nb = t === 'w' ? Math.max(1, Math.round(n / 3)) : n;
    if (!near) {
      if (o.open) { var u = 0; V.ironBays(o).forEach(function (q) { k.wall(q.lx - q.w / 2, 0, u, 0, 0, g, P); k.wall(q.lx + q.w / 2, 0, q.lx - q.w / 2, 0, 0, q.y, P); k.wall(q.lx + q.w / 2, 0, q.lx - q.w / 2, 0, q.y + q.h, g, P); u = q.lx + q.w / 2; }); k.wall(len, 0, u, 0, 0, g, P); }
      else k.wall(len, 0, 0, 0, 0, g, c + 'G', { n: n, e: e, fl: 1, t: 0.7 });
      if (t === 's') { for (i = 1; i < o.st; i += 2) { var up = Math.min(2, o.st - i); k.wall(len, 0, 0, 0, Y[i - 1], Y[i - 1 + up], W, { n: n, e: e, fl: up }); } } else if (!o.r && !o.ys) k.wall(len, 0, 0, 0, g, top, W, { n: nb, e: e, fl: o.st - 1 }); else for (i = 1; i < o.st; i++) k.wall(len, 0, 0, 0, Y[i - 1], Y[i], W, { n: nb, e: e, fl: 1 });
      k.wall(len, 0, 0, 0, top, o.H, P); V.run(k, 0, len, o.H - hc, V.crown(hc, 0.95), o.cap || o.trim || P); for (i = 1; i < o.st; i++) if (t !== 's' || i % 2) V.run(k, 0, len, Y[i - 1] - 0.3, V.belt(0.42, i === 1 ? 0.5 : 0.3), P);
      if (o.ped) { x = o.pedx || len / 2; k.poly([[x - o.ped / 2, o.H, 0.7], [x + o.ped / 2, o.H, 0.7], [x, o.H + o.ped * 0.2, 0.7]], P); k.poly([[x + o.ped / 2, o.H, 0.3], [x - o.ped / 2, o.H, 0.3], [x, o.H + o.ped * 0.2, 0.3]], P); k.quad([x - o.ped / 2 - 0.2, o.H, 0.85], [x, o.H + o.ped * 0.2 + 0.1, 0.85], [x, o.H + o.ped * 0.2 + 0.1, 0.2], [x - o.ped / 2 - 0.2, o.H, 0.2], P, { plain: true }); k.quad([x, o.H + o.ped * 0.2 + 0.1, 0.85], [x + o.ped / 2 + 0.2, o.H, 0.85], [x + o.ped / 2 + 0.2, o.H, 0.2], [x, o.H + o.ped * 0.2 + 0.1, 0.2], P, { plain: true }); }
      return len;
    }
    var heavy = function (i) { return o.heavy ? o.heavy.indexOf(i) >= 0 : o.k && i % o.k === 0; }, pier = function (x, w, y0, y1, d) { V.slab(k, x - w / 2, x + w / 2, y0, y1, d, P, { top: false }); }, X = function (i) { return e + i * bw; };
    // the street floor: columns, a moulding, bulkheads and doors, the iron step
    for (i = 0; i <= n; i++) { x = i === 0 ? e / 2 : i === n ? len - e / 2 : X(i); if (i === 0 || i === n || heavy(i)) { pier(x, e * 0.94, 0, g - 0.7, 0.22); V.slab(k, x - e * 0.6, x + e * 0.6, 0, 0.6, 0.3, P); V.slab(k, x - e * 0.6, x + e * 0.6, g - 1.1, g - 0.7, 0.32, P, { under: true }); } else V.half(k, x, 0.17, 0.15, g - 0.7, P, { cor: t !== 'p' && t !== 'w', cap: 0.5, foot: 0.4 }); }
    for (i = 0; i < n; i++) { x = X(i + 0.5); if ((i + (o.d || 0)) % 3 === 1 || n < 3 && i === n - 1) { if (!o.open) V.ironDoor(k, x, 0.32, P, Math.abs(Math.floor(o.a[0] * 7 + o.a[1] * 3)) + i * 5); V.slab(k, x - 0.95, x + 0.95, 0.1, 0.32, 0.75, 'vIron'); } }
    if (o.shop && !o.open) { var sh = o.shop; if (sh % 3 === 0 && n > 2) { V.text(k, sh === 0 ? 'ATELIER' : V.SHOPS[sh % V.SHOPS.length], len / 2, g - 0.56, 0.3, 0.1, /dark|black|olive|red/.test(c) ? 'vWhite' : 'vIron', { sp: 2.6, w: 0.8 }); } else if (sh % 3 === 1) { x = X(1) + 0.02; k.box(x, 0.62, 0.06, 0.95, g - 1.75, g - 1.0, sh % 2 ? 'vBlack' : 'vWhite', { plain: true, under: true }); k.tube([[x, g - 0.92, 0], [x, g - 0.92, 1.15]], 0.02, 3, 'vIron'); } else V.awning(k, X(0) + 0.2, X(Math.min(n, 3)) - 0.2, g - 0.9, 1.3, sh % 4 ? 'vBlack' : 'vCream', { h: 0.75, fall: 0.2 }); }
    // fire stairs, as many have them
    if (o.esc) V.escape(k, X(Math.floor(n / 2) + (n % 2 ? 0.5 : 0)), Math.min(3.9, len * 0.55), Array.apply(null, Array(o.st - 1)).map(function (v, i) { return Y[i] + 0.32; }), { s: P, bars: 0.4 });
    // the floors above
    var hb = 0.42, rep = t === 'w' ? nb : n, ww = (len - 2 * e) / rep, two = t === 's';
    for (j = 1; j < o.st; j += two ? 2 : 1) {
      var f = Y[j] - Y[j - 1], y0 = Y[j - 1] + 0.12, y1 = Y[j - 1 + (two ? Math.min(2, o.st - j) : 1)] - 0.3; if (y1 > top - 0.3 && j + (two ? 2 : 1) >= o.st) y1 = top;
      for (i = 0; i <= rep; i++) {
        x = i === 0 ? e / 2 : i === rep ? len - e / 2 : e + i * ww; var end = i === 0 || i === rep, big = end || heavy(i);
        if (big && t !== 'v') { pier(x, end ? e * 0.94 : 0.5, y0, y1, 0.2); V.slab(k, x - 0.29, x + 0.29, y1 - 0.36, y1, 0.3, P, { under: true, top: false }); if (o.q) for (var m = 0; m < 5; m++) V.slab(k, x - e * 0.55, x + e * 0.55, y0 + 0.2 + m * (y1 - y0 - 0.6) / 5, y0 + 0.2 + (m + 0.62) * (y1 - y0 - 0.6) / 5, 0.29, P); }
        else if (t === 'p') { pier(x, 0.3, y0, y1, 0.2); V.slab(k, x - 0.23, x + 0.23, y1 - 0.62, y1 - 0.2, 0.28, P, { under: true }); }
        else if (t === 'w') { pier(x, 0.72, y0, y1, 0.3); V.slab(k, x - 0.46, x + 0.46, y1 - 0.5, y1, 0.42, P, { under: true, top: false }); }
        else V.half(k, x, two ? 0.13 : t === 'v' ? 0.2 : 0.16, y0 + (t === 'v' ? 0.62 : 0.05), y1, o.trim || P, { cor: o.cor, lite: t === 'v', cap: 0.42, foot: 0.24 });
        if (t === 'v') V.slab(k, x - 0.27, x + 0.27, y0 - 0.02, y0 + 0.62, 0.34, P);
      }
      for (i = 0; i < rep; i++) {
        x = e + (i + 0.5) * ww;
        if (t === 'v') { var aw = ww * 0.6, sp = y0 - 0.12 + f * 0.905 - aw / 2; V.ring(k, x, sp, aw, 0.15, 0.17, o.trim || P, { key: true, n: 6, inner: false }); [-1, 1].forEach(function (q) { var cx = x + q * (aw / 2 + 0.12); k.lathe(cx, 0, [[0.09, y0 + 0.62], [0.08, sp - 0.24], [0.13, sp]], 3, o.trim || P, { a0: -PI / 2, a1: PI / 2 }); V.slab(k, cx - 0.14, cx + 0.14, sp - 0.05, sp + 0.03, 0.17, P, { top: false, noEnds: true }); }); V.slab(k, x - ww / 2 + 0.26, x + ww / 2 - 0.26, y0 + 0.5, y0 + 0.62, 0.3, P, { noEnds: true, under: true }); for (m = 0; m < 5; m++) { var bx = x + (m - 2) * (ww - 0.6) / 5; k.quad([bx - 0.055, y0, 0.2], [bx + 0.055, y0, 0.2], [bx + 0.055, y0 + 0.5, 0.2], [bx - 0.055, y0 + 0.5, 0.2], P, { plain: true }); } }
        else if (two) V.ring(k, x, y1 - 0.25 - ww * 0.36, ww * 0.64, 0.1, 0.1, P, { n: 6, inner: false });
        else if (t === 'c') { var q0 = x - ww * 0.388, q1 = x + ww * 0.388, yt = Y[j - 1] + f * 0.856; [[q0, 1], [q1, -1]].forEach(function (q) { k.poly([[q[0], yt + 0.02, 0.02], [q[0], yt - 0.42, 0.02], [q[0] + q[1] * 0.09, yt - 0.16, 0.02], [q[0] + q[1] * 0.4, yt + 0.02, 0.02]], P, { n: [0, 0, 1] }); }); V.slab(k, q0, q1, y0 + 0.12, y0 + 0.27, 0.12, P, { noEnds: true }); }
        else if (t === 'w') [-1, 1].forEach(function (q) { V.half(k, x + q * ww * 0.147, 0.09, y0 + 0.3, y1 - 0.45, P, { n: 4, cap: 0.24, foot: 0.14 }); });
        else V.slab(k, x - ww * 0.36, x + ww * 0.36, y0 + 0.02, y0 + 0.24, 0.1, P, { noEnds: true });
      }
    }
    // brackets under the cornice, a big one over each pier
    var N = Math.max(2, Math.round((len - 0.4) / Math.max(0.9, bw / 2))); for (i = 0; i <= N; i++) { x = 0.2 + (len - 0.4) * i / N; m = i === 0 || i === N ? 0.2 : 0.1; V.slab(k, x - m, x + m, o.H - hc * (m > 0.15 ? 0.95 : 0.6), o.H - hc * 0.34, m > 0.15 ? 0.82 : 0.7, P, { under: true, top: false }); }
    return len;
  };
})();
(function () {
  'use strict';
  var V = RP.Villages, PI = Math.PI;
  // a pointed arch for face(): middle, foot, width, height to the springing, how steep (1: as high as it is wide)
  V.pointed = function (u, v, w, h, n, q) { q = q || 1; n = n || 5; var P = [u - w / 2, v, u + w / 2, v], i, a; for (i = 0; i <= n; i++) { a = i / n * PI / 3; P.push(u - w / 2 + Math.cos(a) * w, v + h + Math.sin(a) * w * q); } for (i = n - 1; i >= 0; i--) { a = i / n * PI / 3; P.push(u + w / 2 - Math.cos(a) * w, v + h + Math.sin(a) * w * q); } return P; };
  // a window (or a door) of any outline laid on the wall at z
  V.pane = function (k, P, z, s) { var r = [], u = 1e9, v = 1e9, i; for (i = 0; i < P.length; i += 2) { r.push([P[i], P[i + 1], z]); u = Math.min(u, P[i]); v = Math.min(v, P[i + 1]); } k.poly(r, s, { win: true, u: u, v: v, n: [0, 0, 1] }); return k; };
  // its moulding, d out from the wall, t wide
  V.hood = function (k, u, y, w, t, d, s, n, q) { var A = V.pointed(u, y, w, 0, n, q).slice(4), B = V.pointed(u, y, w + 2 * t, 0, n, q).slice(4), i; for (i = 0; i + 3 < A.length; i += 2) { k.quad([B[i], B[i + 1], d], [B[i + 2], B[i + 3], d], [A[i + 2], A[i + 3], d], [A[i], A[i + 1], d], s, { n: [0, 0, 1], plain: true }); var dx = B[i + 2] - B[i], dy = B[i + 3] - B[i + 1], l = Math.hypot(dx, dy) || 1; k.quad([B[i], B[i + 1], 0], [B[i + 2], B[i + 3], 0], [B[i + 2], B[i + 3], d], [B[i], B[i + 1], d], s, { n: [dy / l, -dx / l, 0], plain: true }); } return k; };
  // stone bars in it: n lights with their own small arches, a ring or two in the head
  V.tracery = function (k, u, y, w, h, n, d, s, t) { t = t || 0.12; var i, b = w / n, q; for (i = 1; i < n; i++) V.slab(k, u - w / 2 + i * b - t / 2, u - w / 2 + i * b + t / 2, y, y + h, d, s, { top: false }); for (i = 0; i < n; i++) V.hood(k, u - w / 2 + (i + 0.5) * b, y + h - b * 0.2, b - t, t * 0.7, d, s, 3, 1); if (n > 1) V.loop(k, u, y + h + w * 0.36, w * 0.17, t * 0.8, d, s, 10); return k; };
  V.loop = function (k, x, y, r, t, d, s, n) { n = n || 12; for (var i = 0; i < n; i++) { var a = i * 2 * PI / n, b = (i + 1) * 2 * PI / n, c = function (a, r) { return [x + Math.cos(a) * r, y + Math.sin(a) * r, d]; }; k.quad(c(a, r), c(a, r + t), c(b, r + t), c(b, r), s, { n: [0, 0, 1], plain: true }); } return k; };
  // a pinnacle · a cross
  V.pinnacle = function (k, x, z, w, y0, y1, y2, s) { k.box(x, z, w, w, y0, y1, s, { plain: true }); k.lathe(x, z, [[w * 0.85, y1], [w * 0.85, y1 + w * 0.2], [w * 0.55, y1 + w * 0.5], [0, y2]], 4, s, { flat: true, a0: PI / 4 }); return k; };
  V.cross = function (k, x, y, z, h, s, t) { t = t || h * 0.1; k.box(x, z, t, t, y, y + h, s, { plain: true }); k.box(x, z, h * 0.55, t, y + h * 0.6, y + h * 0.6 + t, s, { plain: true, under: true }); return k; };
})();
