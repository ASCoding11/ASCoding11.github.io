/*
 * Midtown East, 1: Park Avenue from 46th to 57th Street, and the pieces the other mideast files share (list `mideast`, MANHATTAN.md).
 *
 * The files: mideast-data.js (outlines from the City's 3D model, made by tools/landmarks/tiers.py from tools/landmarks/mideast.json) ·
 * mideast.js (this one) · mideast-42.js (42nd Street and Tudor City) · mideast-5th.js (Fifth and Madison) · mideast-lex.js (Lexington to the river).
 *
 * Shared pieces, RP.Landmarks.E:
 *   E.stack(k, tiers, style, o)   the tiers of mideast-data.js: walls, roofs, parapets. style: a name, or fn(y0, y1, i) -> name, [name, wall options] or null (left out)
 *                                 o.roof, o.par: parapet style (o.ph: its height), o.from: metres from which it begins, o.to
 *   E.solid(k, tiers, top)        what you bump into, from the same tiers (every outline cut into boxes)
 *   E.front(k, wall)              k.at() on a wall: 'n' 's' 'e' 'w', place along it: E.front(k, 'w', 915.5, -364) has +z toward the west, x to the right as you face it
 *   E.doors, E.canopy, E.awning, E.flag, E.shops, E.clockpost   what stands at the street floor; all in the current frame, z = 0 the wall
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, D = L.D, E = L.E = {};
  var FACE = { s: 0, e: PI / 2, n: PI, w: -PI / 2 };
  E.front = function (k, f, x, z, y) { return k.at(x, z, FACE[f], y || 0); };
  E.R = function (x0, z0, x1, z1) { return [x0, z0, x1, z0, x1, z1, x0, z1]; };
  // the parts of an outline that are a roof's edge at height b: not where a tier above goes on in the same wall (a parapet there would hide its windows). null: all of it
  function free(P, b, T) {
    var U = T.filter(function (t) { return t[0] < b + 0.2 && t[1] > b + 0.3; }), n = P.length / 2, out = [], cur = null, hit = false, i; if (!U.length) return null;
    for (i = 0; i < n; i++) {
      var x = P[i * 2], z = P[i * 2 + 1], j = (i + 1) % n, dx = P[j * 2] - x, dz = P[j * 2 + 1] - z, len = Math.hypot(dx, dz), C = [], at = 0; if (len < 0.02) continue; dx /= len; dz /= len;
      U.forEach(function (t) { [t[2]].concat(t[3] || []).forEach(function (q) { for (var e = 0; e < q.length; e += 2) { var f = (e + 2) % q.length, ax = q[e] - x, az = q[e + 1] - z, bx = q[f] - x, bz = q[f + 1] - z; if (Math.abs(ax * dz - az * dx) > 0.12 || Math.abs(bx * dz - bz * dx) > 0.12) continue; var u = ax * dx + az * dz, v = bx * dx + bz * dz, lo = Math.max(0, Math.min(u, v)), hi = Math.min(len, Math.max(u, v)); if (hi - lo > 0.05) C.push([lo, hi]); } }); });
      if (C.length) hit = true; C.sort(function (p, q) { return p[0] - q[0]; }); C.push([len, len]);
      C.forEach(function (c) { if (c[0] - at > 0.05) { if (!cur || at > 0.05) { cur = [x + dx * at, z + dz * at]; out.push(cur); } cur.push(x + dx * c[0], z + dz * c[0]); } if (c[1] > c[0]) cur = null; at = Math.max(at, c[1]); });
    }
    if (hit && out.length > 1) { var l = out[out.length - 1], f = out[0]; if (cur === l && Math.hypot(l[l.length - 2] - f[0], l[l.length - 1] - f[1]) < 0.06) { out[0] = l.concat(f.slice(2)); out.pop(); } }
    return hit ? out : null;
  }
  E.stack = function (k, T, style, o) {
    o = o || {}; T.forEach(function (t, i) {
      var a = t[0], b = t[1], q, s, w; if (o.to && b > o.to + 0.1 || o.from && b <= o.from) return; if (o.from) a = Math.max(a, o.from);
      q = typeof style === 'function' ? style(a, b, i, t) : style; if (!q) return; s = q instanceof Array ? q[0] : q; w = q instanceof Array ? q[1] : null; w = Object.assign({ t: Math.min(1.2, (b - a) * 0.15) }, w || {});
      k.prism(t[2], a, b, s, w); (t[3] || []).forEach(function (h) { var H = L.wound(h), n = H.length / 2, j; for (j = 0; j < n; j++) { var m = (j + 1) % n; k.wall(H[m * 2], H[m * 2 + 1], H[j * 2], H[j * 2 + 1], a, b, s, w); } });
      k.cap(L.wound(t[2]), b, o.roof || 'gravel', { holes: t[3] }); if (o.par) { var par = typeof o.par === 'function' ? o.par(b) : o.par; if (!par) return; var pr = o.thin && t[2].length > 12 ? [[0.02, 0], [0.02, o.ph || 1], [-0.4, o.ph || 1]] : null, F = free(L.wound(t[2]), b, T); if (F) F.forEach(function (c) { k.cornice(c, b, pr || [[0, 0], [0, o.ph || 1], [-0.4, o.ph || 1], [-0.4, 0]], par, { open: true }); }); else if (pr) k.cornice(L.wound(t[2]), b, pr, par); else k.parapet(L.wound(t[2]), b, o.ph || 1, par); }   // thin: without its inner side, for heads with many corners
    });
  };
  // an outline cut into boxes: strips along x, each as wide as the outline stays the same
  E.boxes = function (P, holes) {
    var R = [P].concat(holes || []), X = {}, out = [], i; R.forEach(function (p) { for (i = 0; i < p.length; i += 2) X[p[i]] = 1; }); X = Object.keys(X).map(Number).sort(function (a, b) { return a - b; }); var V = [];
    for (i = 0; i + 1 < X.length; i++) { var w = X[i + 1] - X[i]; if (w < 0.4) continue; var sl = false; R.forEach(function (p) { var n = p.length / 2; for (var j = 0; j < n; j++) { var q = (j + 1) % n, x0 = Math.min(p[j * 2], p[q * 2]), x1 = Math.max(p[j * 2], p[q * 2]); if (x0 < X[i + 1] - 0.1 && x1 > X[i] + 0.1 && Math.abs(p[j * 2 + 1] - p[q * 2 + 1]) > 0.8) sl = true; } }); var m = sl ? Math.max(1, Math.ceil(w / 4)) : 1; for (var c = 0; c < m; c++) V.push([X[i] + w * c / m, X[i] + w * (c + 1) / m]); }
    V.forEach(function (v) {
      var x = (v[0] + v[1]) / 2, z = []; R.forEach(function (p) { var n = p.length / 2; for (var j = 0; j < n; j++) { var q = (j + 1) % n, a = p[j * 2], b = p[q * 2]; if ((a <= x) !== (b <= x)) z.push(p[j * 2 + 1] + (p[q * 2 + 1] - p[j * 2 + 1]) * (x - a) / (b - a)); } }); z.sort(function (a, b) { return a - b; });
      for (var j = 0; j + 1 < z.length; j += 2) { var hit = null; out.forEach(function (o) { if (Math.abs(o[1] - v[0]) < 0.45 && Math.abs(o[2] - z[j]) < 0.5 && Math.abs(o[3] - z[j + 1]) < 0.5) hit = o; }); if (hit) hit[1] = v[1]; else out.push([v[0], v[1], z[j], z[j + 1]]); }
    }); return out;
  };
  E.solid = function (k, T, top) { T.forEach(function (t) { if (t[0] >= (top || 1e9)) return; E.boxes(t[2], t[3]).forEach(function (b) { k.solid((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[1] - b[0]) / 2, (b[3] - b[2]) / 2, t[0], t[1]); }); }); };

  // walls most of the older ones share: R red, O orange, B buff, G grey brick, L limestone; + 'T' piers that run up (dark panels under the windows), + 'P' plain
  [['R', 'brickmix', '#8d5a47', '#7b4a3a'], ['O', 'brick', '#94694f', '#75553f'], ['B', 'brickbuff', '#b3a287', '#8a7c66'], ['G', 'brickbuff', '#a09a90', '#77736c'], ['L', 'stone', '#c1b8a6', '#8b857a'], ['W', 'brickbuff', '#cbc6ba', '#7d7a73']].forEach(function (c) {
    S('br' + c[0], { kind: 1, bay: 2.9, fh: 3.35, w: 1.2, h: 1.8, sill: 0.85, n: 1, dep: 0.24, px: 1, py: 2, tex: c[1], wall: c[2], sp: c[3], mu: '#45443f', bl: 0.45, e: 1, rough: 0.86 }); S('br' + c[0] + 'T', { span: 1, bay: 2.6, w: 1.3, e: 1.2 }, 'br' + c[0]); S('br' + c[0] + 'P', { kind: 0 }, 'br' + c[0]);
  });
  S('baseL', { kind: 1, bay: 4.2, fh: 4.8, w: 2.2, h: 3.1, sill: 0.8, n: 1, dep: 0.35, px: 2, py: 2, tex: 'stone', wall: '#bdb3a0', mu: '#45423c', jw: 1.5, jh: 0.75, bl: 0.25, e: 1.4 });
  // a volume that leans in as it rises: a, b = [x0, z0, x1, z1] at y0 and y1; h: how high each corner really goes (north-west, north-east, south-east, south-west)
  E.taper = function (k, a, y0, b, y1, h, s, roof) {
    var A = [[a[0], a[1]], [a[2], a[1]], [a[2], a[3]], [a[0], a[3]]], B = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]], t = A.map(function (p, i) { var f = (h[i] - y0) / (y1 - y0), q = B[i]; return [p[0] + (q[0] - p[0]) * f, h[i], p[1] + (q[1] - p[1]) * f]; }), i;
    for (i = 0; i < 4; i++) { var j = (i + 1) % 4; k.poly([[A[j][0], y0, A[j][1]], [A[i][0], y0, A[i][1]], t[i], t[j]], s, { win: true }); } k.poly([t[3], t[2], t[1]], roof || s, roof ? {} : { win: true }); k.poly([t[3], t[1], t[0]], roof || s, roof ? {} : { win: true }); return t;
  };
  // letters of our own, made of bars: E.text(k, 'TUDOR CITY', middle, foot, z, height, style, { t: how thick the bars are, back: seen from behind too })
  var G = { A: '0010012414 0222', B: '0004142324 0 02122220 00101121', C: '24140400 0020', D: '0004142321100', E: '24040020 0212', F: '240400 0212', G: '2404002022 12', H: '0004 2024 0222', I: '1014', J: '24201000 01', K: '0004 240220', L: '040020', M: '0004122420', N: '00042024', O: '0004242000', P: '0004242202', Q: '0004242000 1120', R: '0004242202 1220', S: '240402222000', T: '0424 1014', U: '04002024', V: '041024', W: '0400122024', X: '0024 0420', Y: '0412 2412 1210', Z: '04240020', 0: '0004242000', 1: '041410', 2: '042422020020', 3: '04242000 0222', 4: '040222 2420', 5: '240402222000', 6: '240400202202', 7: '042410', 8: '0004242000 0222', 9: '200424220 2', '&': '20040414130020', '.': '1010', '-': '0222' };
  G.A = '00042420 0222'; G.B = '0004142220000 0222'; G.B = '000414221200 0212 122100'; G.D = '000414232110 0010'; G.G = '240400202212'; G.J = '24200001'; G['9'] = '20240402 0222'; G["'"] = '1413'; G['&'] = '1113 0222';
  E.text = function (k, str, x, y, z, h, s, o) {
    o = o || {}; var u = h / 4, t = (o.t || 0.14) * h / 2, adv = 2 * u * (o.wide || 0.9) + t * 2 + h * 0.13, wx = u * (o.wide || 0.9), n = str.length, x0 = x - (n * adv - h * 0.13) / 2 + t, i; str = str.toUpperCase();
    for (i = 0; i < n; i++) { var g = G[str[i]]; if (!g) continue; g.split(' ').forEach(function (w) { for (var j = 0; j + 3 < w.length; j += 2) { var a = [x0 + i * adv + +w[j] * wx, y + t + w[j + 1] * (h - 2 * t) / 4], b = [x0 + i * adv + +w[j + 2] * wx, y + t + w[j + 3] * (h - 2 * t) / 4], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]) || 1, e = [d[0] / l * t, d[1] / l * t], m = [-e[1], e[0]]; var P = [[a[0] - e[0] - m[0], a[1] - e[1] - m[1], z], [b[0] + e[0] - m[0], b[1] + e[1] - m[1], z], [b[0] + e[0] + m[0], b[1] + e[1] + m[1], z], [a[0] - e[0] + m[0], a[1] - e[1] + m[1], z]]; k.poly(P, s, { n: [0, 0, 1] }); if (o.back) k.poly(P, s, { n: [0, 0, -1] }); } }); } return k;
  };

  // ------------------------------------------------------------------ the street floor
  S('brass', { kind: 0, tex: 'stucco', wall: '#a98a4c', rough: 0.35, metal: 0.9, grit: 0.4 });
  S('chrome', { kind: 0, tex: 'stucco', wall: '#c3c7c8', rough: 0.25, metal: 1, grit: 0.25 });
  S('steelDoor', { kind: 2, bay: 0, fh: 0.12, h: 0.03, mw: 0, wall: '#868c8f', sp: '#5d6366', tex: 'stucco', grit: 0.5, e: 0 });
  S('glassDoor', { bay: 1.05, fh: 3, w: 1.0, h: 2.9, sill: 0.05, fr: 0.06, wall: '#3a3c3d', mu: '#54585a', metal: 0.4 }, 'door');
  S('lobby', { kind: 1, bay: 3, fh: 7, w: 2.92, h: 6.7, sill: 0.15, n: 1, mw: 0.08, dep: 0.06, px: 2, py: 2, fr: 0.05, tex: 'stucco', wall: '#4a4c4d', mu: '#55595b', bl: 0, e: 0, lit: 4, f0: 0.07, grit: 0.2, rough: 0.4 });
  S('lobbyBz', { wall: '#3b3027', mu: '#4a3b2c' }, 'lobby');
  S('shop', { kind: 1, bay: 4.2, fh: 4.6, w: 3.7, h: 3.7, sill: 0.45, n: 1, dep: 0.2, px: 1, py: 1, fr: 0.09, tex: 'stucco', wall: '#403d39', mu: '#7c7568', bl: 0, e: 0, lit: 2.2, f0: 0.07, grit: 0.3 });
  S('clothR', { kind: 0, tex: 'stucco', wall: '#a01f25', rough: 0.9, grit: 0.2 }); S('clothB', { wall: '#1f3264' }, 'clothR'); S('clothW', { wall: '#e8e5dc' }, 'clothR'); S('clothG', { wall: '#1e4a33' }, 'clothR'); S('clothK', { wall: '#1c1b1d' }, 'clothR'); S('clothY', { wall: '#d7b44c' }, 'clothR');
  S('hedge', { kind: 0, tex: 'lawn', wall: '#3a5226', rough: 0.95 }); S('soil', { kind: 0, tex: 'dirt', wall: '#5b4a3a', rough: 1 });
  S('blooms', { kind: 0, tex: 'meadow', wall: '#c8475a', rough: 0.9 }); S('bloomsY', { wall: '#e0b63e' }, 'blooms');
  S('pool', { kind: 0, tex: 'stucco', wall: '#2c4648', rough: 0.06, grit: 0.12 });
  S('granP', { kind: 0, tex: 'stone', wall: '#b39f94', jw: 2.4, jh: 1.6, rough: 0.75 });
  S('pave', { kind: 0, tex: 'stone', wall: '#a8a49c', jw: 1.4, jh: 1.4, rough: 0.8 });
  E.doors = function (k, x, w, h, s, z) { z = z == null ? 0.07 : z; k.quad([x - w / 2, 0.03, z], [x + w / 2, 0.03, z], [x + w / 2, h, z], [x - w / 2, h, z], s || 'door'); return k; };
  // a department store's show window, w wide, standing 0.5 m out from the wall: a coloured backdrop that glows at night, figures in our own clothes, boxes; seed picks which
  [['A', '#8d3b3a', '#d85a50'], ['B', '#c9b48f', '#ffd9a0'], ['C', '#2f5d62', '#4fa9b0'], ['D', '#c98f9b', '#ffb3c2'], ['E', '#3c3f63', '#7078c8']].forEach(function (c) { S('show' + c[0], { kind: 4, sp: c[1], wall: c[2], tex: 'stucco', glow: 1.1, grit: 0.1 }); });
  [['A', '#d8d0c0'], ['B', '#2a2b2e'], ['C', '#6e2a30'], ['D', '#2c3a55'], ['E', '#a98455'], ['F', '#59614a']].forEach(function (c) { S('wear' + c[0], { kind: 0, tex: 'stucco', wall: c[1], rough: 0.9, grit: 0.1 }); }); S('bandS', { kind: 0, tex: 'stucco', wall: '#9b9c9a', metal: 0.15, rough: 0.45, grit: 0.4 });
  E.display = function (k, x, w, y0, y1, seed, fr) {
    var M = RP.M.rng(900 + seed), q = 'ABCDE'[seed % 5], h = w / 2, z = 0.52, i, n = 2 + (seed % 2), C = ['wearA', 'wearB', 'wearC', 'wearD', 'wearE', 'wearF'];
    k.quad([x - h, y0, 0.06], [x + h, y0, 0.06], [x + h, y1, 0.06], [x - h, y1, 0.06], 'show' + q); k.box(x, 0.26, w, 0.52, 0.1, y0, fr, { plain: true }); k.box(x, 0.28, w, 0.56, y1, y1 + 0.28, fr, { plain: true, under: true });
    [-1, 1].forEach(function (s) { k.box(x + s * (h - 0.05), 0.26, 0.1, 0.52, y0, y1, fr, { plain: true }); });
    for (i = 0; i < n; i++) { var u = x + (i - (n - 1) / 2) * (w / (n + 0.4)) + (M() - 0.5) * 0.3, f = y0 + (M() < 0.4 ? 0.35 : 0.02), c = C[Math.floor(M() * 6)], e = C[Math.floor(M() * 6)], long = M() < 0.5;
      if (f > y0 + 0.1) k.box(u, 0.28, 0.6, 0.34, y0, f, 'clothW', { plain: true });
      if (long) k.lathe(u, 0.28, [[0.2, f + 0.02], [0.25, f + 0.1], [0.15, f + 1]], 8, c, { sq: 0.6 }); else [-0.08, 0.08].forEach(function (o) { k.tube([[u + o, f, 0.28], [u + o, f + 0.95, 0.28]], [0.05, 0.075], 5, c); });
      k.lathe(u, 0.28, [[0.17, f + 0.86], [0.13, f + 1.1], [0.2, f + 1.42], [0.08, f + 1.52], [0.05, f + 1.6]], 8, e, { sq: 0.6 }); k.lathe(u, 0.28, [[0.03, f + 1.56], [0.09, f + 1.66], [0.09, f + 1.76], [0, f + 1.84]], 7, 'clothW');
      [-1, 1].forEach(function (o) { k.tube([[u + o * 0.19, f + 1.4, 0.28], [u + o * 0.27, f + 1.12, 0.3], [u + o * (0.16 + M() * 0.12), f + 0.9, 0.38]], [0.055, 0.045, 0.03], 5, e); }); }
    for (i = 0; i < 3; i++) { var bx = x + (M() - 0.5) * (w - 0.8), bh = 0.2 + M() * 0.35; k.box(bx, 0.3, 0.3 + M() * 0.25, 0.28, y0, y0 + bh, C[Math.floor(M() * 6)], { plain: true }); }
  };
  // Real shops in a front of ours. E.shopRow(id, rows, colour) says where, as the file is read; E.shopDraw(k, id, pier style) builds what is round them, in the detail. A row:
  // [side 'n' 's' 'e' 'w', the wall's x, z of its middle (for n and s: x of its middle, the wall's z), length, the lobby's middle from the left end (-1: none), its width, [from, to] a gap
  // for an entrance of one's own, metres from the middle, + to the right]. w: { g: the height of it all (5), slim: thin metal between the panes, for lobbies, n: [bays of each row] }. Place and length must be those of the front in shops.bin (within 3 m), which knows what shops it has.
  var P0 = { plain: true }, PAINTS = { cream: 'c9bfa9', white: 'cbc9c1', grey: '9c9d9b', blue: 'a3a9ac', tan: 'a89a80', dark: '4a4d4e', black: '2c2d2e', olive: '63675a', red: '5f3329' }, OUT = 0.13, BYID = {}; E.ROWS = [];
  Object.keys(PAINTS).forEach(function (n) { S('tsF' + n, { kind: 0, px: 2, py: 1, tex: 'stucco', wall: '#' + PAINTS[n], metal: 0.3, rough: 0.45, grit: 0.35 }); });
  E.nearest = function (c) { var b = 'grey', m = 1e9, v = parseInt(c.slice(1), 16); Object.keys(PAINTS).forEach(function (n) { var u = parseInt(PAINTS[n], 16), d = Math.abs((u >> 16) - (v >> 16)) + Math.abs((u >> 8 & 255) - (v >> 8 & 255)) + Math.abs((u & 255) - (v & 255)); if (d < m) { m = d; b = n; } }); return b; };
  E.shopRow = function (id, rows, c, w) {
    BYID[id] = rows.map(function (q, i) { var f = q[0], ew = f === 'e' || f === 'w', h = q[3] / 2 * (f === 'w' || f === 's' ? 1 : -1), X = q[1] + (f === 'w' ? -OUT : f === 'e' ? OUT : 0), Z = q[2] + (f === 'n' ? -OUT : f === 's' ? OUT : 0), o = { id: id, a: ew ? [X, Z - h] : [X - h, Z], b: ew ? [X, Z + h] : [X + h, Z], H: 9, n: w && w.n ? w.n[i] : Math.max(2, Math.round(q[3] / (ew ? 3.2 : 4.6))), d: i + id.length, c: c, g: w && w.g || 5, slim: w && w.slim, e: 0.4, q: q, gap: (q[4] >= 0 ? [[q[4] - q[5] / 2, q[4] + q[5] / 2]] : []).concat(q[6] ? [[q[3] / 2 + q[6][0], q[3] / 2 + q[6][1]]] : []) }; E.ROWS.push(o); return o; });   // (gap: the lobby and the entrance, where shops.js puts nothing)
  };
  E.shopDraw = function (k, id, plain, glass) {
    BYID[id].forEach(function (o) {
      var q = o.q, L = q[3], n = o.n, bw = (L - 0.8) / n, fr = 'tsF' + o.c, gap = q[6], G = o.g, y1 = G * 0.836, j, inGap = function (x, m) { return gap && x > gap[0] - m && x < gap[1] + m; }; E.front(k, q[0], q[1], q[2]);
      for (j = 0; j <= n; j++) { var x = -L / 2 + 0.4 + j * bw, wd = o.slim ? bw * 0.16 : j === 0 || j === n ? 0.7 : Math.min(0.62, bw * 0.17); if (!inGap(x, 0)) k.box(x + (j === 0 ? -0.05 : j === n ? 0.05 : 0), o.slim ? 0.09 : 0.17, wd, o.slim ? 0.18 : 0.34, 0, y1, o.slim ? fr : plain, P0); }
      k.box(0, 0.07, L, 0.14, y1, G, fr, { plain: true, under: true }); k.box(0, 0.24, L, 0.48, G, G + 0.22, plain, { plain: true, under: true }); k.box(0, 0.09, L, 0.18, 0, G * 0.1, fr, P0);
      for (j = 0; j < n; j++) if ((j + o.d) % 3 === 1 && (n < 14 || (j + o.d) % 2 || q[0] === 'e' || q[0] === 'w') || n < 3 && j === n - 1) { var u = -L / 2 + 0.4 + (j + 0.5) * bw; if (inGap(u, 0.7) || q[4] >= 0 && Math.abs(u + L / 2 - q[4]) < q[5] / 2 + 0.6) continue; E.doors(k, u, 1.15, 2.75, 'glassDoor', 0.2); k.box(u, 0.12, 1.5, 0.24, 2.75, 2.9, fr, { plain: true, under: true }); }
      if (q[4] >= 0) { var m = q[4] - L / 2, w = Math.min(3.6, q[5] - 0.6); E.pane(k, m - q[5] / 2 + 0.1, m + q[5] / 2 - 0.1, 0.05, G - 0.1, 0.22, o.slim ? 'lobby' : plain, P0); E.doors(k, m, w, 3.1, glass ? 'glassDoor' : 'door', 0.25); E.canopy(k, m, w + (o.slim ? 2.4 : 1), o.slim ? 3.2 : 2.2, 3.5, 'chrome', { t: 0.35 }); }
    }); k.at();
  };
  // steps you can walk up (k.steps only draws them): the same numbers, from the face f of a wall at x, z; call it in a shell
  E.stair = function (k, f, x, z, z0, w, y, n, run) { for (var i = 0; i < n; i++) { var o = z0 + (run || 0.34) * (i + 0.5), h = y * (n - i) / n, r = (run || 0.34) / 2; if (f === 's' || f === 'n') k.solid(x, z + (f === 's' ? o : -o), w / 2, r, 0, h); else k.solid(x + (f === 'e' ? o : -o), z, r, w / 2, 0, h); } };
  E.pane = function (k, x0, x1, y0, y1, z, s, o) { k.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], s, o); return k; };
  // a flat roof over the door, lit from below; posts at its front corners when it reaches the curb
  E.canopy = function (k, x, w, d, y, s, o) {
    o = o || {}; var t = o.t || 0.45; k.box(x, d / 2, w, d, y, y + t, s, { plain: true, under: true }); k.poly([[x - w / 2 + 0.3, y - 0.02, 0.3], [x + w / 2 - 0.3, y - 0.02, 0.3], [x + w / 2 - 0.3, y - 0.02, d - 0.3], [x - w / 2 + 0.3, y - 0.02, d - 0.3]], 'glow', { n: [0, -1, 0] });
    if (o.posts) [-1, 1].forEach(function (q) { k.tube([[x + q * (w / 2 - 0.15), 0.1, d - 0.2], [x + q * (w / 2 - 0.15), y, d - 0.2]], 0.05, 6, o.posts); }); return k;
  };
  // a sloping awning
  E.awning = function (k, x, w, y, d, s, o) { var h = o && o.h || 1.1, a = x - w / 2, b = x + w / 2; k.quad([a, y, d], [b, y, d], [b, y + h, 0.05], [a, y + h, 0.05], s, { plain: true }); k.quad([b, y, d], [a, y, d], [a, y + h, 0.05], [b, y + h, 0.05], s, { plain: true, n: [0, -1, 0] }); k.quad([a, y - 0.28, d], [b, y - 0.28, d], [b, y, d], [a, y, d], s, { plain: true, n: [0, 0, 1] }); k.leaf([[a, y, d], [a, y + h, 0.05], [a, y, 0.05]], s); k.leaf([[b, y, d], [b, y + h, 0.05], [b, y, 0.05]], s); return k; };
  // a flag on a pole that leans out from the wall. c: 'us' or styles from the pole outward (three stripes)
  E.flag = function (k, x, y, z, len, c, o) {
    o = o || {}; var t = o.tilt == null ? 0.75 : o.tilt, dy = Math.cos(t), dz = Math.sin(t), h = o.h || len * 0.62, w = o.w || h * 1.55, at = function (s, f) { var y1 = y + dy * (len - h + h * s) - f * w * 0.72, z1 = z + dz * (len - h + h * s) + f * w * 0.1; return [x + Math.sin(f * 4 + s * 2 + x) * 0.16 + f * w * 0.24 * (o.blow == null ? 1 : o.blow), y1, z1]; };
    k.tube([[x, y, z], [x, y + dy * len, z + dz * len]], [0.06, 0.035], 5, o.pole || 'steel'); k.lathe(x, z + dz * len, [[0, y + dy * len - 0.05], [0.1, y + dy * len + 0.03], [0, y + dy * len + 0.12]], 6, 'gold');
    var cell = function (s0, s1, f0, f1, s) { var m = Math.max(1, Math.round((f1 - f0) * 3)), i; for (i = 0; i < m; i++) { var a = f0 + (f1 - f0) * i / m, b = f0 + (f1 - f0) * (i + 1) / m; k.leaf([at(s0, a), at(s1, a), at(s1, b), at(s0, b)], s); } };
    if (c === 'us') { cell(0.46, 1, 0, 0.4, 'clothB'); for (var i = 0; i < 7; i++) cell(i / 7, (i + 1) / 7, i > 2 ? 0.4 : 0, 1, i & 1 ? 'clothW' : 'clothR'); } else c.forEach(function (s, j) { cell(j / c.length, (j + 1) / c.length, 0, 1, s); }); return k;
  };
  // a clock on a post, two faces
  E.clockpost = function (k, x, z, h, s, r) {
    r = r || 0.62; k.lathe(x, z, [[0.42, 0.12], [0.42, 0.5], [0.3, 0.7], [0.24, 1.2], [0.15, 1.5], [0.12, h - r * 1.6], [0.22, h - r * 1.45], [0.14, h - r * 1.2]], 10, s); [0, PI].forEach(function (a) { var c = Math.cos(a); E.disc(k, x, h, z + c * 0.24, r * 1.2, s, c); E.disc(k, x, h, z + c * 0.26, r, 'clockface', c); E.hands(k, x, h, z + c * 0.275, r, c); });
    k.lathe(x, z, [[r * 1.2, 0], [r * 1.2, 0]], 3, s); var P = [], i; for (i = 0; i <= 16; i++) P.push([x + Math.cos(i * PI / 8) * r * 1.2, h + Math.sin(i * PI / 8) * r * 1.2]); for (i = 0; i < 16; i++) k.quad([P[i][0], P[i][1], z - 0.24], [P[i][0], P[i][1], z + 0.24], [P[i + 1][0], P[i + 1][1], z + 0.24], [P[i + 1][0], P[i + 1][1], z - 0.24], s, { n: [Math.cos((i + 0.5) * PI / 8), Math.sin((i + 0.5) * PI / 8), 0] }); k.lathe(x, z, [[0.3, h + r * 1.15], [0.12, h + r * 1.5], [0.05, h + r * 1.9], [0, h + r * 2]], 8, s); return k;
  };
  E.disc = function (k, x, y, z, r, s, c) { var P = [], i; for (i = 0; i < 20; i++) P.push([x + Math.cos(i * PI / 10) * r, y + Math.sin(i * PI / 10) * r, z]); k.poly(P, s, { n: [0, 0, c || 1] }); };
  E.hands = function (k, x, y, z, r, c) { c = c || 1; var bar = function (a, l, w) { var s = Math.sin(a) * c, q = Math.cos(a), n = [q * w, -Math.sin(a) * w * c]; k.poly([[x - n[0], y - n[1], z], [x + n[0], y + n[1], z], [x + s * l + n[0] * 0.5, y + q * l + n[1] * 0.5, z], [x + s * l - n[0] * 0.5, y + q * l - n[1] * 0.5, z]], 'sash', { n: [0, 0, c] }); }, i; bar(1.02, r * 0.55, r * 0.06); bar(-1.05, r * 0.82, r * 0.045); for (i = 0; i < 12; i++) { var a = i * PI / 6, p = r * 0.86; k.poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (q) { return [x + Math.sin(a) * p + q[0] * r * 0.045, y + Math.cos(a) * p + q[1] * r * 0.045, z]; }), 'sash', { n: [0, 0, c] }); } };
  // a planted box
  E.planter = function (k, x, z, w, d, h, s, g) { k.box(x, z, w, d, 0.1, h, s, { plain: true, top: 'soil' }); k.box(x, z, w - 0.35, d - 0.35, h, h + 0.35, g || 'hedge', { plain: true }); return k; };

  // ------------------------------------------------------------------ Helmsley Building: its tower stands in bridges.js (the roads run through it); here what you see of it close by
  L.add('helmsley', {
    x: 887, z: -60, near: 200, local: true, shell: function () {},
    detail: function (k) {
      E.front(k, 'n', 887.5, -77.05); k.flood = ['#ffdf9a', 0.9, 0.5, 6, 30];
      // the clock between its two reclining figures, over the arches; bronze lanterns; keystones
      k.box(0, 0.7, 7.4, 1.4, 21, 23.4, 'pkP', { plain: true }); k.box(0, 0.8, 4.6, 1.5, 23.4, 28.2, 'pkP', { plain: true }); E.disc(k, 0, 25.8, 1.62, 1.95, 'gold'); E.disc(k, 0, 25.8, 1.66, 1.6, 'clockface'); E.hands(k, 0, 25.8, 1.7, 1.6); k.pediment(0, 28.2, 1.5, 5.4, 1.5, 0.2, 'pkP');
      [-1, 1].forEach(function (q) { k.tube([[q * 2.7, 23.4, 1], [q * 3.1, 25, 1], [q * 3.5, 26.4, 1.05], [q * 3.4, 27.2, 1.1]], [0.8, 0.8, 0.85, 0.3], 8, 'pkP'); k.lathe(q * 3.35, 1.1, [[0, 27.1], [0.38, 27.4], [0.42, 27.8], [0, 28.3]], 8, 'pkP'); k.tube([[q * 3, 23.9, 1.4], [q * 4.6, 24.8, 1.6], [q * 5.8, 23.8, 1.5], [q * 6.9, 22.4, 1.4]], [0.85, 0.7, 0.5, 0.25], 8, 'pkP'); });
      [-15.5, 3.5, -32.1, 20.1].forEach(function (x, i) { var y = i < 2 ? 12 : 8.7; k.box(x, 0.2, 1.1, 0.6, y - 0.2, y + 1.5, 'pkP', { plain: true }); });
      [-24, -5.9, 13, 30].forEach(function (x) { k.box(x, 0.45, 0.8, 0.8, 4.4, 6.2, 'glow', { plain: true }); k.box(x, 0.45, 1, 1, 6.2, 6.5, 'gold', { plain: true }); k.box(x, 0.45, 0.9, 0.9, 4.2, 4.4, 'gold', { plain: true }); }); k.flood = null;
      E.pane(k, -46, -38, 0.3, 6, 0.05, 'shop'); E.pane(k, 27, 46, 0.3, 6, 0.05, 'shop'); [-42, 36.5].forEach(function (x) { E.awning(k, x, 7, 3.6, 1.4, 'clothG'); }); E.flag(k, -9, 22, 0.6, 6, 'us'); E.flag(k, 9, 22, 0.6, 6, 'us');
    }
  });

  // ------------------------------------------------------------------ 270 Park Avenue (2025), 423 m: bronze, in five steps, standing on fans of steel
  S('bz270', { kind: 1, bay: 1.55, fh: 4.4, w: 1.28, h: 3.3, sill: 0.55, n: 1, span: 1, dep: 0.3, px: 1, py: 1, fr: 0.04, tex: 'stucco', wall: '#554842', sp: '#2a2726', mu: '#554842', metal: 0.65, rough: 0.38, gl: '#a9b0b6', f0: 0.2, bl: 0.05, e: 0.5, grit: 0.35, lit: 0.9 });
  S('bz270P', { kind: 0, wall: '#5e4c42' }, 'bz270'); S('bz270L', { kind: 2, fh: 1.1, w: 1, h: 0.6, mw: 0.5, sp: '#3a2b20' }, 'bz270');
  var X27 = 809.8, Z27 = -207.8, T27 = [[24, 104, 56.5, 25.9], [104, 188, 47, 24.4], [188, 268, 37.5, 24.4], [268, 346, 28, 23], [346, 423, 18.5, 23]];
  L.add('park270', {
    x: X27, z: Z27, near: 230, high: 60, cut: [[809.8, -207.8, 3]],
    shell: function (k) {
      k.at(X27, Z27, 0); T27.forEach(function (t, i) {
        if (i === 4) k.flood = ['#ffc98a', 0.5, 1.5, 350, 423]; var P = E.R(-t[2], -t[3], t[2], t[3]), a = t[0], b = t[1], q, j; k.prism(P, a, b, 'bz270', { t: 5 }); k.cap(P, b, 'gravel'); k.cornice(P, b - 5, [[0, 0], [0.5, 0], [0.5, 5.6], [-0.5, 5.6]], 'bz270P');
        // the great triangles on the ends
        for (q = -1; q < 2; q += 2) for (j = -1; j < 2; j += 2) { var x = q * (t[2] + 0.35), z = t[3], m = (a + b) / 2; k.tube([[x, a, 0], [x, m, j * z], [x, b - 4, 0]], 0.75, 4, 'bz270P'); }
        // broad piers on the long sides
        for (q = -1; q < 2; q += 2) for (j = -t[2]; j <= t[2] + 0.1; j += t[2] / (i < 2 ? 3 : 2)) k.box(j, q * (t[3] + 0.2), 1.1, 0.7, a, b, 'bz270P', { plain: true });
      }); k.flood = null;
      k.cap(E.R(-56.5, -25.9, 56.5, 25.9), 24, 'bz270P', { down: true }); k.flood = ['#ffd9a8', 1.1, 0.6, 0, 24]; k.prism(E.R(-43, -21, 43, 21), 0, 24, 'lobbyBz', { fl: 3 });
      for (var q = -1; q < 2; q += 2) { [-13, 13].forEach(function (z) { for (var i = -2; i < 3; i++) k.tube([[q * 50, 0, z], [q * (50 + (i & 1 ? 4.5 : -1.5)), 24, z + i * 5.8]], [0.85, 0.6], 4, 'bz270P', { turn: PI / 4 }); }); [-28, 0, 28].forEach(function (x) { for (var i = -1; i < 2; i++) k.tube([[x, 0, q * 23.6], [x + i * 9.3, 24, q * 24.6]], [0.75, 0.55], 4, 'bz270P', { turn: PI / 4 }); }); }
      k.flood = null; k.solid(X27, Z27, 43, 21, 0, 24); T27.forEach(function (t) { k.solid(X27, Z27, t[2], t[3], t[0], t[1]); }); [-1, 1].forEach(function (q) { [-13, 13].forEach(function (z) { k.solid(X27 + q * 50, Z27 + z, 1.1, 1.1, 0, 3); }); [-28, 0, 28].forEach(function (x) { k.solid(X27 + x, Z27 + q * 23.6, 0.9, 0.9, 0, 3); }); });
    },
    detail: function (k) {
      [['e', 852.8, -207.8], ['w', 766.8, -207.8]].forEach(function (f, i) { E.front(k, f[0], f[1], f[2]); k.box(0, 0.6, 12, 1.4, 3.4, 4.1, 'bz270P', { under: true }); for (var j = -3; j < 4; j++) k.lathe(j * 3.4, 0.1, [[1.15, 0.05], [1.15, 3.3]], 12, 'lobbyBz'); if (!i) [-20, 20].forEach(function (x) { E.planter(k, x, 11, 4.4, 1.8, 0.9, 'bz270P'); }); });
      k.at(); for (var x = 762; x < 860; x += 8) [-1, 1].forEach(function (q) { k.poly([[x, 23.9, Z27 + q * 22], [x + 5, 23.9, Z27 + q * 22], [x + 5, 23.9, Z27 + q * 23], [x, 23.9, Z27 + q * 23]], 'glow', { n: [0, -1, 0] }); });
    }
  });

  // ------------------------------------------------------------------ 383 Madison (2001): the octagon with the lantern of glass
  S('m383', { kind: 1, bay: 1.9, fh: 4.0, w: 1.25, h: 2.3, sill: 0.85, n: 1, dep: 0.18, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#a39a90', mu: '#6e7174', bn: 0, bl: 0.35, e: 0.6, f0: 0.13, gl: '#cfe0ea', grit: 0.4, rough: 0.55 });
  S('m383B', { bay: 4, fh: 5.2, w: 2.9, h: 3.7, sill: 0.6, n: 2, wall: '#8d837a', jw: 1.6, jh: 0.8 }, 'm383'); S('m383P', { kind: 0 }, 'm383');
  S('m383C', { kind: 1, bay: 2.0, fh: 4.2, w: 1.94, h: 4.0, sill: 0.1, n: 1, dep: 0.03, px: 1, py: 2, fr: 0.05, wall: '#b9c4c9', mu: '#dfe7ea', gl: '#e4f1f6', f0: 0.22, bl: 0, e: 0, lit: 20, tex: 'stucco', grit: 0.1, metal: 0.4, rough: 0.3 });
  L.add('madison383', {
    x: 783, z: -126, near: 200, high: 60, cut: [[785.1, -127.3, 3]],
    shell: function (k) {
      E.stack(k, D.madison383, function (a, b) { return a < 1 ? ['m383B', { b: 8.4 }] : a > 215 ? null : b < 63 ? 'm383B' : 'm383'; }, { par: 'm383P' });
      var C = D.madison383[4][2], I = L.grow(D.madison383[6][2], 0.6); k.flood = ['#dff0ff', 1.6, 1.2, 214, 231]; k.prism(I, 217.8, 231, 'm383C'); var In = L.grow(I, -0.5), Ir = []; for (var ii = In.length - 2; ii >= 0; ii -= 2) Ir.push(In[ii], In[ii + 1]); k.prism(Ir, 226, 231, 'm383C'); k.cornice(I, 230.4, [[0, 0], [0.3, 0], [0.3, 0.7], [-0.8, 0.7]], 'chrome'); k.cap(I, 226, 'm383P'); k.flood = null; void C; E.solid(k, D.madison383, 70);
    },
    detail: function (k) { [['w', 751.2, -126], ['s', 783, -96.1], ['n', 780, -156.4], ['e', 815.1, -124]].forEach(function (f, i) { E.front(k, f[0], f[1], f[2]); var a = i & 1 ? 28 : 27, x; for (x = -a; x < a; x += 9) { E.pane(k, x + 1, x + 8, 0.3, 7.4, 0.06, 'lobby'); k.box(x + 0.2, 0.3, 1.3, 0.8, 0, 8.4, 'm383P', { plain: true }); } E.canopy(k, 0, 9, 3, 5, 'chrome'); E.doors(k, 0, 6.4, 3.2, 'glassDoor', 0.12); }); }
  });

  // ------------------------------------------------------------------ the Waldorf (1931): a limestone and grey brick mountain with two copper lanterns
  S('wal', { kind: 1, bay: 2.75, fh: 3.25, w: 1.2, h: 1.75, sill: 0.85, n: 1, dep: 0.22, px: 1, py: 2, tex: 'brickbuff', wall: '#b3a998', mu: '#4b4a47', sp: '#8f8779', bl: 0.45, e: 1.0, rough: 0.85 });
  S('walT', { span: 1, sp: '#8a8378', w: 1.25, e: 1.3 }, 'wal'); S('walB', { tex: 'stone', wall: '#bdb4a3', bay: 3.8, fh: 4.4, w: 1.9, h: 2.6, jw: 1.5, jh: 0.75, e: 1.4 }, 'wal'); S('walP', { kind: 0, tex: 'stone', wall: '#bab1a0' }, 'wal'); S('walCu', { kind: 0, tex: 'stucco', wall: '#6f8f80', rough: 0.55, metal: 0.25, grit: 0.7 }); S('walG', { kind: 0, tex: 'stone', wall: '#8b8781', jw: 1.6, jh: 0.8, rough: 0.6 });
  L.add('waldorf', {
    x: 976, z: -364, near: 220, high: 70, cut: [[978.4, -365.1, 3]],
    shell: function (k) {
      E.stack(k, D.waldorf, function (a, b) { return a < 1 ? ['walB', { b: 6.4, t: 2 }] : a > 154 ? null : a > 72 ? 'walT' : 'wal'; }, { par: 'walP', ph: 1.2, thin: 1 }); var P = D.waldorf[0][2];
      k.cornice(P, 17, [[0, 0], [0.35, 0.3], [0.35, 1.2], [0, 1.5]], 'walP'); k.cornice(P, 6, [[0, 0], [0.3, 0.15], [0.3, 0.7], [0, 0.9]], 'walP');
      // the ridge between the towers, then the towers' heads
      k.prism(E.R(957.2, -387.6, 995.9, -368.8), 155.7, 162, 'walT'); k.cap(E.R(957.2, -387.6, 995.9, -368.8), 162, 'gravel');
      [955.4, 997.8].forEach(function (x) {
        k.flood = ['#ffe9c8', 0.9, 1.1, 152, 192]; k.at(x, -364.7, 0); var O = function (r) { var A = [], i; for (i = 0; i < 8; i++) { var a = PI / 8 + i * PI / 4; A.push(Math.sin(a) * r, Math.cos(a) * r); } return A; };
        k.prism(O(8.1), 155.7, 171, 'walT', { e: 0.5, n: 2, t: 1.5 }); k.cornice(L.wound(O(8.1)), 169.4, [[0, 0], [0.5, 0.4], [0.5, 1.4], [-0.6, 1.6]], 'walP'); k.cap(L.wound(O(8.1)), 171, 'gravel');
        for (var i = 0; i < 8; i++) { var a = PI / 8 + i * PI / 4, s = Math.sin(a), c = Math.cos(a); k.box(s * 8, c * 8, 1.5, 1.5, 155.7, 173.6, 'walP', { yaw: a, plain: true }); k.lathe(s * 8, c * 8, [[0.8, 173.6], [0.3, 175.2], [0, 176]], 4, 'walCu', { flat: true }); }
        k.prism(O(6.7), 171, 178.6, 'walLan', { e: 0.3 }); k.lathe(0, 0, [[7.1, 178.4], [7.1, 179.2], [6.3, 179.6], [6.0, 182.4], [4.9, 185.2], [3.4, 187.2], [2.3, 188], [2.3, 189.6], [1.5, 190.6], [0.5, 191.4], [0.35, 194], [0, 194.4]], 8, 'walCu', { flat: true, turn: PI / 8 }); k.at(); k.flood = null;
      });
      E.solid(k, D.waldorf, 130);
    },
    detail: [function (k) {
      E.front(k, 'w', 915.5, -364.7); k.flood = ['#ffe2b4', 0.9, 0.2, 4, 26];
      // Park Avenue: three tall openings behind bronze, the marquee, flags; shop windows left and right
      k.box(0, 0.35, 19, 0.7, 0, 23.4, 'walP', { plain: true }); k.box(0, 0.5, 20.4, 1.2, 23.4, 24.4, 'walP', { plain: true, under: true }); [-5.6, 0, 5.6].forEach(function (x) { E.pane(k, x - 1.9, x + 1.9, 6.6, 21.6, 0.76, 'walGr'); E.doors(k, x, 3.8, 3.6, 'door', 0.76); k.box(x - 2.15, 0.85, 0.3, 0.4, 0, 21.8, 'brass', { plain: true }); k.box(x + 2.15, 0.85, 0.3, 0.4, 0, 21.8, 'brass', { plain: true }); });
      E.canopy(k, 0, 17, 3.6, 5, 'chrome', { t: 0.9 }); k.lathe(0, 1.6, [[1.1, 5.9], [0.7, 6.5], [0.5, 7.6], [0.9, 8.4], [0.2, 9.6], [0, 9.7]], 10, 'chrome'); [-1, 1].forEach(function (q) { k.leaf([[q * 0.5, 7.4, 1.6], [q * 2.2, 10.4, 1.3], [q * 1.5, 7.8, 1.5]], 'chrome'); });
      k.flood = null; E.flag(k, -11.5, 13, 0.5, 6.5, 'us'); E.flag(k, 11.5, 13, 0.5, 6.5, 'us'); [-1, 1].forEach(function (q) { for (var i = 0; i < 4; i++) { var x = q * (12.8 + i * 4.6); E.display(k, x, 3.6, 0.7, 4.8, 70 + i + q * 7, 'walP'); k.box(x, 0.3, 4, 0.6, 0, 0.6, 'walG', { plain: true }); if (i > 1) E.awning(k, x, 3.8, 3.4, 1.2, 'clothK'); } });
    }, function (k) {
      [['s', 977, -334.4], ['n', 977, -395], ['e', 1038.8, -364.7]].forEach(function (f, j) { E.front(k, f[0], f[1], f[2]); var a = j < 2 ? 58 : 27, x; for (x = -a; x < a; x += 5.2) if (j < 2 || Math.abs(x + 2.5) > 4.6) { if (j < 2) E.pane(k, x + 0.5, x + 4.5, 0.5, 5.2, 0.05, 'shop'); else E.display(k, x + 2.5, 3.8, 0.6, 4.6, 90 + Math.round(x + a), 'walP'); } if (j < 2) { E.canopy(k, 0, 14, 3, 4.8, 'chrome', { t: 0.7 }); E.pane(k, -8, 8, 0.05, 5.6, 0.09, 'lobbyBz'); } else { E.canopy(k, 0, 9, 3, 4.8, 'chrome', { t: 0.7 }); E.pane(k, -4.2, 4.2, 0.05, 4.8, 0.08, 'lobbyBz'); E.doors(k, 0, 5.6, 3.2, 'door', 0.12); } });
    }]
  });
  S('walLan', { kind: 5, bay: 2.4, fh: 7.6, w: 1.5, h: 6.2, sill: 0.5, n: 1, dep: 0.5, px: 1, py: 3, tex: 'stone', wall: '#b5ac9b', mu: '#5a6a60', bl: 0, e: 0.2, lit: 20 }); S('walGr', { kind: 1, bay: 1.27, fh: 2.5, w: 1.1, h: 2.35, sill: 0.07, n: 1, dep: 0.1, px: 2, py: 3, fr: 0.07, tex: 'stucco', wall: '#8d7340', mu: '#9a7e48', metal: 0.7, rough: 0.4, bl: 0, e: 0, lit: 10 });

  // ------------------------------------------------------------------ St Bartholomew's (1918, dome 1930)
  S('sb', { kind: 5, bay: 5.2, fh: 9, w: 1.7, h: 5.4, sill: 2.2, n: 1, dep: 0.45, px: 2, py: 4, tex: 'brick', wall: '#b39a80', sp: '#cfc3ac', mu: '#5a5148', bn: 0.18, bh: 0.32, bl: 0, e: 1.4, lit: 2, gl: '#c9b8d8', rough: 0.85 }); S('sbP', { kind: 0, bn: 0 }, 'sb'); S('sbL', { kind: 0, tex: 'stone', wall: '#cdbfa6', rough: 0.8, jw: 1.1, jh: 0.5 }); S('sbLP', { jw: 0, jh: 0 }, 'sbL');
  S('sbRoof', { kind: 0, tex: 'tar', wall: '#8a6a55', jh: 0.5, jw: 0.4 }); S('sbDome', { kind: 0, tex: 'pavers', wall: '#b98752', jw: 0.9, jh: 0.7, rough: 0.5 }); S('sbDome2', { wall: '#8c4f3a' }, 'sbDome'); S('sbDome3', { wall: '#cdbb92' }, 'sbDome');
  S('sbDrum', { kind: 5, bay: 2.1, fh: 6.4, w: 1.15, h: 4.6, sill: 0.8, n: 1, dep: 0.35, px: 1, py: 3, tex: 'brick', wall: '#b39a80', mu: '#5a5148', bl: 0, e: 0.3, lit: 5 });
  S('bzDoor', { kind: 1, bay: 0.8, fh: 0.95, w: 0.66, h: 0.78, sill: 0.09, n: 1, dep: 0.08, px: 1, py: 1, fr: 0.38, tex: 'stucco', wall: '#6b5a3c', mu: '#7d6b48', metal: 0.8, rough: 0.42, bl: 0, e: 0, lit: 0 });
  L.add('stBart', {
    x: 957, z: -447, near: 210, local: true, cut: [[958.1, -447.7, 3]],
    shell: function (k) {
      var zc = -455.9; k.flood = ['#ffdcae', 0.8, 0.5, 0, 44];
      // nave, aisles, transept, choir
      // (heights by the laser scan of 2017: aisles and nave under one wide roof, eaves at 23.4 m, ridge at 28.5; transept 24.5 and 29)
      k.prism(E.R(927.2, -467, 978.6, -446.4), 0, 23.4, 'sb', { fl: 2, b: 1 }); k.at(0, -456.7, 0); k.gable(927.2, 978.6, -10.3, 10.3, 23.4, 28.5, 'sbRoof', 'sbP', 0.3); k.at(); k.cornice(E.R(927.2, -467, 978.6, -446.4), 22.6, [[0, 0], [0.3, 0.2], [0.35, 0.7], [0, 0.9]], 'sbLP');
      k.prism(E.R(951.2, -472, 967.6, -439.8), 0, 24.5, 'sb', { fl: 1, b: 9 }); k.at(959.4, 0, PI / 2); k.gable(439.8, 472, -8.2, 8.2, 24.5, 29, 'sbRoof', 'sbP', 0.3); k.at();
      k.lathe(978.6, zc, [[6, 0], [6, 19], [0, 23]], 12, 'sbP', { a0: 0, a1: PI });
      // the dome: an octagon of brick, round-headed windows, tiles in rings, a gilded cross
      var X = 959.4, r = 8.9, i; k.box(X, zc, 17, 17, 23, 34.4, 'sbP', { plain: true, top: 'sbRoof' }); k.lathe(X, zc, [[r, 33.6], [r, 40.4]], 8, 'sbDrum', { flat: true, turn: PI / 8, win: 8 * 6.3, ru: r }); k.lathe(X, zc, [[r + 0.1, 40], [r + 0.6, 40.4], [r + 0.6, 41], [r - 0.3, 41.2]], 8, 'sbLP', { flat: true, turn: PI / 8 }); k.lathe(X, zc, [[r + 0.25, 34.4], [r + 0.25, 35], [r, 35.1]], 8, 'sbLP', { flat: true, turn: PI / 8 });
      for (i = 0; i < 8; i++) { var a = PI / 8 + i * PI / 4; k.lathe(X + Math.sin(a) * r, zc + Math.cos(a) * r, [[0.75, 33.4], [0.75, 41.8], [0, 43]], 6, 'sbLP'); }
      var P = [], m = 8, st = ['sbDome2', 'sbDome', 'sbDome3', 'sbDome', 'sbDome2', 'sbDome', 'sbDome3', 'gold']; for (i = 0; i <= m; i++) { var t = PI / 2 * i / m; P.push([Math.cos(t) * 8.4 + 0.02, 41 + Math.sin(t) * 5]); } for (i = 0; i < m; i++) k.lathe(X, zc, [P[i], P[i + 1]], 16, st[i]);
      k.lathe(X, zc, [[1.1, 45.6], [1.1, 47.2], [0.5, 47.8], [0.12, 48.6], [0.12, 49.2]], 8, 'gold'); k.box(X, zc, 0.22, 0.22, 49.2, 51.6, 'gold', { plain: true }); k.box(X, zc, 0.22, 1.5, 50.4, 50.65, 'gold', { plain: true });
      // the west front: the gable with its great window, the porch in front
      E.front(k, 'w', 926.6, zc); k.face(-7.4, 0, 7.4, 0, 9, [0, 0, 14.8, 0, 14.8, 14.6, 7.4, 19.4, 0, 14.6], [k.arch(7.4, 2, 6.2, 6.6, 12)], 'sbP', { off: 0.4, deep: 0.5, fill: 'winBig' }); for (i = -1; i < 2; i += 2) { k.box(i * 8.1, -0.3, 1.5, 1.6, 0, 23.6, 'sbL', { plain: true }); k.lathe(i * 8.1, -0.3, [[1, 23.6], [0.8, 24.4], [0, 25]], 8, 'sbLP'); } k.at();
      E.front(k, 'w', 920.9, zc); k.face(-12.2, 0, 12.2, 0, 0, [0, 0, 24.4, 0, 24.4, 10.6, 0, 10.6], [k.arch(4.4, 0.7, 3.7, 3.7, 10), k.arch(12.2, 0.7, 5.2, 4.4, 12), k.arch(20, 0.7, 3.7, 3.7, 10)], 'sbL', { off: 0.2, deep: 2, noFoot: true }); k.prism(E.R(-12.2, -6, 12.2, -0.1), 0, 10.6, 'sbL', { sides: [1, 3] }); k.quad([-12.4, 10.6, 0.2], [12.4, 10.6, 0.2], [12.4, 12.2, -5.8], [-12.4, 12.2, -5.8], 'sbRoof', { plain: true }); k.cornice(E.R(-12.2, -6, 12.2, 0.2), 9.8, [[0, 0], [0.25, 0.2], [0.35, 0.7], [0, 0.85]], 'sbLP');
      [[-7.8, 3.7], [0, 5.2], [7.8, 3.7]].forEach(function (d) { E.pane(k, d[0] - d[1] / 2, d[0] + d[1] / 2, 0.7, 7.2, -1.9, 'bzDoor'); }); k.at(); k.flood = null;
      // the community house and its terrace on 50th Street
      k.prism(E.R(965, -440.7, 983.5, -414.2), 0, 21.6, 'sbH', { b: 1, fl: 3 }); k.at(0, -427.4, 0); k.gable(965, 983.5, -13.2, 13.2, 21.6, 27, 'sbRoof', 'sbP', 0.4); k.at(); k.prism(E.R(956.5, -428.6, 965, -414.2), 0, 17.2, 'sbH', { b: 1, fl: 2 }); k.cap(E.R(956.5, -428.6, 965, -414.2), 17.2, 'gravel'); k.parapet(E.R(956.5, -428.6, 965, -414.2), 17.2, 0.8, 'sbP'); k.prism(E.R(948.6, -428.6, 956.5, -414.2), 0, 10.4, 'sbH', { b: 1, fl: 1 }); k.cap(E.R(948.6, -428.6, 956.5, -414.2), 10.4, 'gravel'); k.parapet(E.R(948.6, -428.6, 956.5, -414.2), 10.4, 0.8, 'sbP'); k.prism(E.R(922.4, -443.6, 957.1, -436.7), 0, 6.4, 'sb', { fl: 1, b: 0.6 }); k.quad([922.4, 6.4, -436.7], [957.1, 6.4, -436.7], [957.1, 8.6, -443.6], [922.4, 8.6, -443.6], 'sbRoof', { plain: true });
      k.box(935.5, -425.5, 26.2, 22.4, 0, 1.2, 'sbL', { plain: true, top: 'pave' }); k.solid(939.7, -425.5, 17.3, 11.2, 0, 1.2); E.stair(k, 's', 939.7, -414.3, 0, 6, 1.2, 6); E.stair(k, 'w', 922.3, -425.5, 0, 5, 1.2, 6, 0.3);
      k.solid(951, zc, 27.6, 10.6, 0, 26); k.solid(977, -454, 8, 7, 0, 18); k.solid(959.4, zc, 8.2, 16.1, 0, 25); k.solid(959.4, zc, 8.2, 8.2, 25, 44); k.solid(974.2, -427.4, 9.3, 13.3, 0, 24); k.solid(960.8, -421.4, 4.3, 7.2, 0, 17.2); k.solid(952.5, -421.4, 4, 7.2, 0, 10.4); k.solid(939.7, -440.1, 17.3, 3.5, 0, 7); k.solid(922, zc, 1, 0.6, 0, 9); [-12, -5.4, 5.4, 12].forEach(function (d) { k.solid(921.8, zc + d, 1.1, 1, 0, 9); });
    },
    detail: [function (k) {
      var zc = -455.9, i; E.front(k, 'w', 920.9, zc); k.flood = ['#ffdcae', 1, 0.6, 0, 12]; k.steps(0, 0.2, 25, 0.7, 4, 'sbLP', 0.36); [-10.4, -5.4, -3.2, 3.2, 5.4, 10.4].forEach(function (x) { k.column(x, 0.5, 0.26, 0.7, 4.9, 'sbLP', { order: 1, n: 9 }); }); [[-7.8, 1.85], [0, 2.6], [7.8, 1.85]].forEach(function (d, j) { var P = [], y = j === 1 ? 5.1 : 4.4; for (i = 0; i <= 10; i++) { var a = PI * i / 10; P.push([d[0] + Math.cos(a) * (d[1] + 0.25), y + Math.sin(a) * (d[1] + 0.25), 0.3]); } k.tube(P, 0.24, 6, 'sbLP'); k.poly(P.map(function (p) { return [p[0], p[1], -1.86]; }), 'sbLP', { n: [0, 0, 1] }); });
      // carved band over the doors: a row of small figures of our own
      for (i = 0; i < 9; i++) k.figure(-10.6 + i * 2.65, 7.6, 0.35, 1.7, 'sbLP', { arm: [0.3 + (i % 3) * 0.2, 0.3] }); k.flood = null;
    }, function (k) {
      // the terrace: umbrellas, tables, hedges and the steps up
      E.front(k, 's', 939.7, -414.3); for (var i = 0; i < 6; i++) { var x = -13 + i * 5.2, z = i & 1 ? -5 : -10; k.tube([[x, 1.2, z], [x, 3.8, z]], 0.04, 5, 'steel'); k.lathe(x, z, [[1.7, 3.3], [0.9, 3.7], [0, 4]], 8, 'clothW', { flat: true }); k.lathe(x, z, [[0, 1.95], [0.5, 1.95], [0.5, 1.9], [0, 1.9]], 8, 'steel'); } for (i = -2; i < 3; i++) if (i) { k.box(i * 7.6, -0.4, 5.4, 0.7, 1.2, 1.9, 'hedge', { plain: true }); } k.steps(0, 0, 6, 1.2, 6, 'sbLP');
      E.front(k, 'w', 922.3, -425.5); k.steps(0, 0, 5, 1.2, 6, 'sbLP', 0.3); [-7, 7].forEach(function (x) { k.box(x, -0.4, 7, 0.7, 1.2, 1.9, 'hedge', { plain: true }); });
    }]
  });
  S('sbH', { kind: 5, fh: 7.4, h: 5.2, sill: 1, bay: 4.4, w: 2.2 }, 'sb');

  // ------------------------------------------------------------------ Racquet and Tennis Club (1918)
  // buff-grey brick on a rusticated base: eleven arches, an open loggia of three, a row of blind arches under the big cornice and a balustrade (drawn after a photograph)
  S('rc', { kind: 1, bay: 5.2, fh: 5.2, w: 1.5, h: 2.6, sill: 1.1, n: 1, dep: 0.35, px: 2, py: 2, tex: 'brickbuff', wall: '#9f9789', mu: '#3a3733', bl: 0.3, e: 1.8 }); S('rcP', { kind: 0 }, 'rc'); S('rcB', { bay: 4.5, fh: 4.7, w: 1.7, h: 2.9, sill: 0.4, wall: '#8d8577', dep: 0.12 }, 'rc'); S('rcV', { bay: 1.76, fh: 3.8, w: 1.66, h: 3.6, sill: 0.02, px: 2, py: 4, dep: 0.02, tex: 'stucco', wall: '#3a3733', fr: 0.07 }, 'rc'); S('rcU', { bay: 1.4, fh: 2.5, w: 1.3, h: 2.3, py: 2 }, 'rcV'); S('rcA', { bay: 3.2, fh: 5.3, w: 3.12, h: 5.2, px: 3, py: 3, lit: 1.6, bl: 0 }, 'rcV'); S('rcL', { kind: 0, tex: 'stone', wall: '#b1aca1', jw: 1.5, jh: 0.62 }); S('rcLP', { jw: 0, jh: 0 }, 'rcL');
  var RCS = [['e', 873, -603.2, 62.2, 11], ['n', 857.6, -634.3, 30.8, 5], ['s', 857.6, -572.1, 30.8, 5]];
  L.add('park370', {
    x: 858, z: -603, near: 180, local: true, cut: [[849, -609.3, 3]],
    shell: function (k) {
      var P = E.R(842.2, -634.3, 873, -572.1); k.prism(P, 0, 8, 'rcL', { sides: [3] }); k.prism(P, 8, 28.4, 'rc', { fl: 4, t: 2.6, sides: [3] }); k.cap(P, 28.6, 'gravel');
      RCS.forEach(function (f, q) {
        E.front(k, f[0], f[1], f[2]); var W = f[3], n = f[4], h = W / 2, st = q ? (W - 5) / n : 5.4, u = function (i) { return h + (i - (n - 1) / 2) * st; }, i, A = [], B = [], C = [], D2 = [], F = [], mid = function (i) { return !q && i > 3 && i < 7; };
        var ring = function (x, v, w, r, t, y) { var a = k.arch(x, v, w + t * 2, r, 12), b = k.arch(x, v, w, r, 12), O = a.slice(2), j; O.push(b[0], b[1]); for (j = b.length - 2; j >= 2; j -= 2) O.push(b[j], b[j + 1]); k.face(-h, 0, h, 0, y, O, null, 'rcL', { off: 0.09, deep: 0.02 }); };
        var frame = function (x, w, v0, v1, y) { [[-w / 2 - 0.16, 0.32], [w / 2 + 0.16, 0.32]].forEach(function (t) { k.box(x - h + t[0], 0.06, t[1], 0.12, y + v0, y + v1, 'rcLP', { plain: true }); }); k.box(x - h, 0.08, w + 0.9, 0.16, y + v0 - 0.3, y + v0, 'rcLP', { plain: true }); k.box(x - h, 0.06, w + 0.64, 0.12, y + v1, y + v1 + 0.32, 'rcLP', { plain: true }); };
        for (i = 0; i < n; i++) {
          if (q && i > 0 && i < n - 1) F.push([u(i) - 0.75, 1, u(i) + 0.75, 1, u(i) + 0.75, 4, u(i) - 0.75, 4]); else (!q && (i === 4 || i === 6) ? D2 : A).push(k.arch(u(i), !q && i === 5 || q ? 0 : 0.5, 3.2, !q && i === 5 || q ? 4 : 3.5, 12));
          if (mid(i)) B.push(k.arch(u(i), 0.2, 4.4, 5.6, 14)); else { B.push([u(i) - 0.88, 0.3, u(i) + 0.88, 0.3, u(i) + 0.88, 3.9, u(i) - 0.88, 3.9]); B.push([u(i) - 0.7, 6.7, u(i) + 0.7, 6.7, u(i) + 0.7, 9.1, u(i) - 0.7, 9.1]); }
          C.push(k.arch(u(i), 0.5, 3.3, 4.1, 12));
        }
        var base = [0, 0, W, 0, W, 8, 0, 8]; k.face(-h, 0, h, 0, 0, base, A.concat(D2, F), 'rcL', { deep: 0.6, noFoot: true, rim: false });
        var fill = function (H, y, d, s) { H.forEach(function (p) { k.face(p[0] - h, 0, p[2] - h, 0, y + p[1], p.map(function (v, j) { return v - p[j & 1]; }), null, s, { off: -d, win: s !== 'rcP' && s !== 'rcLP' }); }); };
        fill(A, 0, 0.6, 'rcA'); fill(D2, 0, 0.6, 'rcLP'); fill(F, 0, 0.6, 'rcV');
        var lo = B.filter(function (p) { return p.length > 10; }), sm = B.filter(function (p) { return p.length < 10; });
        // the loggia is a wall of its own, 2.6 m deep
        (lo.length ? [[0, u(4) - 2.7, sm, 0.35], [u(4) - 2.7, u(6) + 2.7, lo, 2.6], [u(6) + 2.7, W, sm, 0.35]] : [[0, W, sm, 0.35]]).forEach(function (c) { k.face(-h, 0, h, 0, 8, [c[0], 0, c[1], 0, c[1], 10.8, c[0], 10.8], c[2].filter(function (p) { return p[0] > c[0] && p[0] < c[1]; }), 'rcP', { deep: c[3], rim: false }); }); sm.forEach(function (p) { fill([p], 8, 0.35, p[2] - p[0] > 1.6 ? 'rcV' : 'rcU'); }); fill(lo, 8, 2.6, 'rcB');
        k.face(-h, 0, h, 0, 18.8, [0, 0, W, 0, W, 9.4, 0, 9.4], C, 'rcP', { deep: 0.14, rim: false }); fill(C, 18.8, 0.14, 'rcP');
        for (i = 0; i < n; i++) {
          if (!q || i === 0 || i === n - 1) ring(u(i), A[0][1] && 0.5, 3.2, 3.5, 0.75, 0); ring(u(i), 0.5, 3.3, 4.1, 0.75, 18.8);
          if (mid(i)) ring(u(i), 0.2, 4.4, 5.6, 0.48, 8); else { frame(u(i), 1.76, 0.3, 3.9, 8); k.box(u(i) - h, 0.25, 3.3, 0.5, 12.6, 12.85, 'rcLP', { plain: true, under: true }); frame(u(i), 1.4, 6.7, 9.1, 8); }
        }
        [-h + 0.55, h - 0.55].forEach(function (x) { k.box(x, 0.04, 1.1, 0.1, 8, 28, 'rcL'); });
        // the balustrade: posts and rails here, the balusters near by
        for (i = 0; i <= n; i++) k.box(-h - 0.9 + (W + 1.8) * i / n, 0.9, 0.6, 0.5, 30.2, 31.6, 'rcLP', { plain: true }); k.box(0, 0.9, W + 2.2, 0.44, 31.45, 31.7, 'rcLP', { plain: true, under: true }); k.box(0, 0.9, W + 2.2, 0.44, 30.1, 30.4, 'rcLP', { plain: true });
      }); k.at();
      k.cornice(P, 7.7, [[0, 0], [0.12, 0.05], [0.28, 0.35], [0.28, 0.6], [0, 0.75]], 'rcLP'); k.cornice(P, 18.55, [[0, 0], [0.18, 0.08], [0.18, 0.34], [0, 0.42]], 'rcLP'); k.cornice(P, 27.2, [[0, 0], [0.12, 0], [0.12, 1], [0.3, 1.2], [0.45, 1.7], [1.35, 2.2], [1.45, 2.8], [0.2, 3], [-0.5, 3]], 'rcLP'); k.solid(857.6, -603.2, 15.4, 31.1, 0, 29);
    },
    detail: function (k) {
      RCS.forEach(function (f, q) { E.front(k, f[0], f[1], f[2]); var W = f[3] + 1.8, n = f[4]; for (var i = 0; i < n; i++) for (var j = 0, m = Math.round(W / n / 0.42) - 1, x0 = -W / 2 + W * i / n; j < m; j++) k.box(x0 + 0.3 + (W / n - 0.6) * (j + 0.5) / m, 0.9, 0.2, 0.2, 30.4, 31.45, 'rcLP', { plain: true }); });
      E.front(k, 'e', 873, -603.2); for (var i = -1; i < 2; i++) { k.balustrade(i * 5.4 - 2.2, i * 5.4 + 2.2, 0.25, 8.2, 0.95, 'rcLP'); k.box(i * 5.4, 0.35, 4, 0.5, 8.9, 9.4, 'hedge', { plain: true }); }
      [-2.7, 2.7, -7.9, 7.9].forEach(function (x) { k.lathe(x, -0.3, [[0.34, 8.2], [0.36, 8.5], [0.27, 8.7], [0.25, 13.1], [0.4, 13.6], [0.42, 13.8]], 10, 'rcLP'); });
      k.lathe(0, 0.12, [[0.05, 17], [0.7, 17.6], [0.95, 18.6], [0.8, 19.4], [0.3, 19.9], [0, 20]], 10, 'rcLP'); E.canopy(k, 0, 3, 6, 3.3, 'clothG', { posts: 'brass', t: 0.7 }); E.doors(k, 0, 2.6, 3.1, 'door', -0.55); E.flag(k, 0, 19.8, 0.4, 5, 'us');
    }
  });

  // ------------------------------------------------------------------ Seagram Building (1958)
  S('sea', { kind: 1, bay: 1.41, fh: 3.62, w: 1.29, h: 2.75, sill: 0.8, n: 1, span: 1, dep: 0.16, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#393330', sp: '#2b2725', mu: '#393330', metal: 0.5, rough: 0.5, gl: '#b79468', f0: 0.12, bl: 0.12, e: 0, grit: 0.5, lit: 0.8 }); S('seaP', { kind: 0, wall: '#332d2a' }, 'sea'); S('seaL', { kind: 2, bay: 1.41, fh: 0.9, h: 0.5, mw: 0.14, sp: '#1d1713' }, 'sea');
  S('greenMarble', { kind: 0, tex: 'stucco', wall: '#3f5a4a', rough: 0.3, grit: 0.7 }); S('travert', { kind: 0, tex: 'stone', wall: '#c2b290', rough: 0.6, jw: 1.4, jh: 2.6 });
  if (RP.Park) [-629, -577.4].forEach(function (z, j) { [950, 957.5, 965].forEach(function (x, i) { RP.Park.PLANT.push(['ginkgo', x, z, 8.5 + (i * 3 + j * 2) % 4 * 0.7, 0.7]); }); });
  L.add('seagram', {
    x: 960, z: -603, near: 220, high: 50, cut: [[963.8, -607.7, 3]],
    shell: function (k) {
      var T = D.seagram, A = E.R(944.5, -624.4, 971.1, -581.9); k.prism(T[1][2], 22.5, 43.5, 'sea', { sides: null }); k.prism(E.R(971.1, -633.3, 1004.9, -572.9), 0, 22.5, 'sea', { b: 4.5 }); k.cap(E.R(971.1, -633.3, 1004.9, -572.9), 22.5, 'gravel'); k.cap(L.wound(T[1][2]), 43.5, 'gravel');
      k.prism(A, 7.6, 158.6, 'sea', { t: 9.4, fl: 38 }); k.prism(L.grow(A, 0.03), 149.2, 157, 'seaL'); k.prism(E.R(971.1, -616.6, 979.5, -589.9), 43.5, 158.6, 'sea', { t: 9.4, fl: 29 }); k.cap(T[2][2].slice(), 158.6, 'tar'); k.cornice(L.wound(A), 157, [[0, 0], [0.16, 0], [0.16, 1.8], [-0.5, 1.8]], 'seaP'); k.cap(A, 7.6, 'travert', { down: true });
      k.prism(E.R(953, -616, 971.1, -590.3), 0, 7.6, 'lobbyBz', { fl: 1 }); for (var i = 0; i < 6; i++) { var z = -623.7 + i * 8.22; k.box(945.3, z, 0.95, 0.95, 0, 7.6, 'seaP', { plain: true }); if (i === 0 || i === 5) [953.8, 962.3].forEach(function (x) { k.box(x, z, 0.95, 0.95, 0, 7.6, 'seaP', { plain: true }); }); }
      [-629, -577.4].forEach(function (z) { k.box(957.5, z, 22, 5.6, 0, 0.7, 'granP', { plain: true }); k.box(957.5, z, 21.2, 4.8, 0.7, 0.95, 'hedge', { plain: true }); k.solid(957.5, z, 11, 2.8, 0, 0.8); });   // ivy, and ginkgos in it (PLANT below)
      // the plaza, its two pools
      k.box(930.6, -603.2, 27.8, 60.2, 0, 0.6, 'granP', { plain: true }); k.solid(930.6, -603.2, 13.9, 30.1, 0, 0.6); E.stair(k, 'w', 916.7, -603.2, 0, 30, 0.6, 3, 0.4); [-621.5, -584.9].forEach(function (z) { k.box(928.5, z, 15.4, 17.4, 0.6, 0.78, 'pave', { plain: true }); k.box(928.5, z, 14.6, 16.6, 0.6, 0.8, 'pool', { plain: true }); });
      [-633, -573.4].forEach(function (z) { k.box(930, z, 24, 0.9, 0.6, 1.4, 'greenMarble', { plain: true }); k.solid(930, z, 12, 0.45, 0, 1.4); });
      k.solid(962, -603.2, 9.1, 12.9, 0, 7.6); k.solid(957.8, -603.2, 13.3, 21.3, 7.6, 158.6); k.solid(988, -603.1, 16.9, 30.2, 0, 22.5); k.solid(988, -603.2, 16.9, 13.4, 22.5, 43.5); k.solid(975.3, -603.2, 4.2, 13.4, 43.5, 158.6); [-623.7, -582.6].forEach(function (z) { [953.8, 962.3].forEach(function (x) { k.solid(x, z, 0.5, 0.5, 0, 7.6); }); }); for (i = 0; i < 6; i++) k.solid(945.3, -623.7 + i * 8.22, 0.5, 0.5, 0, 7.6);
    },
    detail: function (k) {
      E.front(k, 'w', 953, -603.2); E.canopy(k, 0, 12, 9, 4.1, 'seaP', { t: 0.35 }); for (var i = -1; i < 2; i++) k.lathe(i * 4, 0.2, [[1.25, 0.6], [1.25, 3.6]], 14, 'lobbyBz'); k.at(930.6, -603.2, 0);
      // thin jets in the pools; three broad steps from the avenue
      [-18.3, 18.3].forEach(function (z) { for (var q = 0; q < 9; q++) { var x = -2.1 - 1.3 + (q % 3) * 1.3, u = z - 1.3 + Math.floor(q / 3) * 1.3; k.lathe(x, u, [[0.12, 0.8], [0.07, 1.5], [0.09, 2.2], [0.02, 2.4]], 5, 'spray'); } }); E.front(k, 'w', 916.7, -603.2); k.steps(0, 0, 30, 0.6, 3, 'granP', 0.4); k.at(); k.tube([[934, 0.6, -592], [934, 15, -592]], [0.11, 0.05], 8, 'seaP'); k.lathe(934, -592, [[0.24, 0.6], [0.24, 0.8], [0.11, 0.85]], 10, 'seaP');
      k.at(); k.prism(L.grow(E.R(944.5, -624.4, 971.1, -581.9), 0.14), 7.5, 8.1, 'seaP');
    }
  });
  S('spray', { kind: 0, tex: 'stucco', wall: '#dfe9ec', rough: 0.3, grit: 0 });

  // ------------------------------------------------------------------ Lever House (1952)
  S('lev', { kind: 1, bay: 1.42, fh: 3.62, w: 1.36, h: 1.75, sill: 1.05, n: 1, span: 1, dep: 0.04, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#aeb9b7', sp: '#3f6761', mu: '#c3cccb', metal: 0.3, rough: 0.25, gl: '#b4d6cc', f0: 0.2, bl: 0.35, e: 0, grit: 0.12, lit: 1 }); S('levP', { kind: 0, wall: '#c2c9c7', metal: 0.8, rough: 0.3 }, 'lev'); S('levL', { kind: 2, bay: 1.42, fh: 0.8, h: 0.4, mw: 0.08, wall: '#5e827c', sp: '#24433f' }, 'lev');
  L.add('lever', {
    x: 843, z: -686, near: 200, local: true, cut: [[840.8, -690.9, 3]],
    shell: function (k) {
      var T = D.lever, P = L.wound(T[0][2]), H = L.wound(T[0][3][0]), A = E.R(823, -700.3, 872.2, -684.1), i, n = H.length / 2;
      k.prism(P, 5.2, 10.3, 'lev', { fl: 1, t: 0.5, b: 0.6 }); for (i = 0; i < n; i++) { var j = (i + 1) % n; k.wall(H[j * 2], H[j * 2 + 1], H[i * 2], H[i * 2 + 1], 5.2, 10.3, 'lev', { fl: 1, t: 0.5, b: 0.6 }); } k.cap(P, 10.3, 'gravel', { holes: [H] }); k.cap(P, 5.2, 'levP', { down: true, holes: [H] }); k.box(850, -668, 14, 20, 10.3, 10.9, 'hedge', { plain: true });
      k.prism(L.grow(A, -1.6), 10.3, 13.4, 'levL'); k.prism(A, 13.4, 82.8, 'lev', { fl: 19 }); k.prism(A, 82.8, 93.5, 'levL'); k.cap(A, 93.5, 'tar'); k.cap(A, 13.4, 'levP', { down: true }); k.cornice(A, 82.4, [[0, 0], [0.1, 0], [0.1, 0.6], [0, 0.6]], 'levP'); k.cornice(A, 92.8, [[0, 0], [0.12, 0], [0.12, 0.8], [-0.4, 0.8]], 'levP');
      k.prism(E.R(818, -709, 846, -690), 0, 5.2, 'lobby', { fl: 1 }); for (var x = 826.5; x < 872; x += 8.9) [-711.8, -684.1, -667, -653.8].forEach(function (z) { if (x < 846 && z < -690) return; k.box(x, z, 0.75, 0.75, 0, 5.2, 'chrome', { plain: true }); k.solid(x, z, 0.4, 0.4, 0, 5.2); });
      k.solid(832, -699.5, 14, 9.5, 0, 5.2); E.solid(k, [[5.2, 10.3, P, [H]]]); k.solid(847.6, -692.2, 24.6, 8.1, 10.3, 93.5);
    },
    detail: function (k) { k.at(848.3, -675, 0); E.planter(k, 0, 0, 12, 7, 0.7, 'blackstone'); [-1, 1].forEach(function (q) { k.box(0, q * 5.4, 11, 0.7, 0.15, 0.6, 'blackstone', { plain: true }); }); E.front(k, 'e', 846, -699.5); E.doors(k, 0, 5, 3, 'glassDoor'); E.canopy(k, 0, 7, 2, 3.2, 'chrome', { t: 0.25 }); }
  });

  // ------------------------------------------------------------------ 345 Park (1969)
  S('p345', { kind: 1, bay: 1.62, fh: 3.8, w: 1.1, h: 2.2, sill: 0.8, n: 1, span: 0, dep: 0.4, px: 1, py: 1, fr: 0.04, tex: 'concrete', wall: '#c4baa8', sp: '#58514a', mu: '#4b4743', gl: '#cdbb9f', bl: 0.4, e: 0.6, grit: 0.5 }); S('p345P', { kind: 0 }, 'p345'); S('p345D', { kind: 0, tex: 'stucco', wall: '#3b3632', rough: 0.7 }); S('p345B', { bay: 5.6, fh: 4.75, w: 4.1, h: 3, sill: 0.9, n: 4, span: 0, dep: 0.7, mu: '#3d3732' }, 'p345'); S('brickPlz', { kind: 0, tex: 'herring', wall: '#9a6350', rough: 0.85 });
  L.add('park345', {
    x: 987, z: -529, near: 190, high: 60, cut: [[982.4, -522.7, 3]],
    shell: function (k) {
      var A = D.park345[1][2]; k.prism(A, 9, 183.5, 'p345', { t: 7 }); [[50.5, 54], [167, 170.5]].forEach(function (y) { k.prism(L.grow(L.wound(A), 0.06), y[0], y[1], 'p345D'); }); k.cap(L.wound(A), 183.5, 'gravel'); k.cap(L.wound(A), 9, 'p345P', { down: true }); k.parapet(L.wound(A), 183.5, 8, 'p345P'); k.prism(L.grow(A, -5), 0, 9, 'lobbyBz', { fl: 1 }); k.box(1010, -527, 38, 40, 0, 9, 'p345P', { plain: true });
      for (var x = 943.6; x < 1028; x += 12.1) k.box(x, -540.4, 1.6, 1.6, 0, 9, 'p345P', { plain: true }); [-540.4, -531].forEach(function (z) { k.box(943.6, z, 1.6, 1.6, 0, 9, 'p345P', { plain: true }); }); for (x = 957; x < 1006; x += 12.1) k.box(x, -510.6, 1.6, 1.6, 0, 9, 'p345P', { plain: true });
      var low = [924.8, -554.3, 1034.2, -554.3, 1034.2, -494.4, 1003.6, -494.4, 1003.6, -506.8, 1030, -506.8, 1030, -541.8, 942.5, -541.8, 942.5, -531.2, 924.8, -531.2]; k.prism(low, 0, 24, 'p345B', { b: 5 }); k.cap(L.wound(low), 24, 'gravel'); k.parapet(L.wound(low), 24, 1, 'p345P'); E.solid(k, [[0, 24, low]]);   // the low part behind and beside it, round to 51st Street k.solid(987, -525.5, 38, 11, 0, 9); k.solid(1010, -527, 19, 20, 0, 9); k.solid(985.9, -525.5, 43.2, 16, 9, 183.5);
      for (x = 943.6; x < 1028; x += 12.1) k.solid(x, -540.4, 0.8, 0.8, 0, 9); for (x = 957; x < 1006; x += 12.1) k.solid(x, -510.6, 0.8, 0.8, 0, 9); k.solid(943.6, -531, 0.8, 0.8, 0, 9);
      k.box(933, -513, 19, 36, 0, 0.4, 'brickPlz', { plain: true }); k.solid(933, -513, 9.5, 18, 0, 0.4);
    },
    detail: function (k) { E.front(k, 'w', 924, -513); [-14, -5, 5, 14].forEach(function (x) { E.planter(k, x, -5, 6, 3, 1, 'brickPlz', x > 0 ? 'blooms' : 'hedge'); }); k.box(0, -9, 3.2, 1, 0.45, 5.4, 'blackstone', { plain: true }); k.lathe(0, -9, [[0.5, 5.4], [1.5, 6.6], [0.4, 8], [0, 8.1]], 7, 'blackstone', { flat: true }); }
  });

  // ------------------------------------------------------------------ 425 Park (2022), 262 m: three steps on crossed struts, three steel blades on top
  S('p425', { kind: 1, bay: 1.5, fh: 4.1, w: 1.45, h: 3.4, sill: 0.4, n: 1, span: 1, dep: 0.05, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#aab2b5', sp: '#727e84', mu: '#c4cacc', gl: '#d3e2ea', metal: 0.4, rough: 0.3, f0: 0.24, bl: 0.12, e: 0, grit: 0.12 }); S('p425S', { kind: 0, tex: 'stucco', wall: '#d3d5d3', rough: 0.35, metal: 0.55, grit: 0.25 });
  L.add('park425', {
    x: 937, z: -841.7, near: 210, high: 60, cut: [[943.4, -842.3, 3]],
    shell: function (k) {
      var z = -841.7, T = [[0, 46, 915.6, 30.2], [54, 118, 923, 22.4], [126, 214, 930, 15.6]], x1 = 954; T.forEach(function (t, i) {
        var P = E.R(t[2], z - t[3], x1, z + t[3]); k.prism(P, t[0], t[1], 'p425', i ? {} : { b: 13 }); k.cap(P, t[1], 'gravel'); k.cornice(P, t[1] - 0.6, [[0, 0], [0.35, 0], [0.35, 1], [-0.4, 1]], 'p425S'); k.solid((t[2] + x1) / 2, z, (x1 - t[2]) / 2, t[3], t[0], t[1]); if (i) k.cap(P, t[0], 'p425S', { down: true });
        // the glass set back behind crossed struts under each step
        if (i < 2) { var q = T[i + 1], y0 = t[1], y1 = q[0]; k.prism(E.R(q[2] + 4, z - q[3] + 4, x1, z + q[3] - 4), y0, y1, 'lobby', { fl: 1 }); var n = i ? 2 : 3, w = q[3] / n, j; k.flood = ['#fff0d8', 1.2, 1.2, y0, y1]; for (j = -n; j < n; j++) { k.tube([[q[2] + 0.6, y0, z + (j + 0.5) * w], [q[2] + 0.5, y1, z + j * w]], 0.42, 4, 'p425S'); k.tube([[q[2] + 0.6, y0, z + (j + 0.5) * w], [q[2] + 0.5, y1, z + (j + 1) * w]], 0.42, 4, 'p425S'); } [-1, 1].forEach(function (s) { for (j = 0; j < 3; j++) { var a = q[2] + 0.6 + j * 8, o = z + s * (q[3] - 0.5); k.tube([[a + 4, y0, o], [a, y1, o]], 0.42, 4, 'p425S'); k.tube([[a + 4, y0, o], [a + 8, y1, o]], 0.42, 4, 'p425S'); } }); k.flood = null; }
      });
      k.box(957, z, 6, 22, 0, 224, 'p425S', { plain: true }); k.solid(957, z, 3, 11, 0, 224);
      // the blades
      k.flood = ['#fff2df', 1.3, 1.6, 212, 262]; [-10.6, 0, 10.6].forEach(function (d) { k.box(941.5, z + d, 24, 0.8, 214, 262, 'p425S', { plain: true }); [930, 953].forEach(function (x) { k.box(x, z + d, 1.5, 2.6, 214, 262, 'p425S', { plain: true }); }); k.box(941.5, z + d, 24, 2.6, 260.8, 262, 'p425S', { plain: true, under: true }); }); k.flood = null;
    },
    detail: function (k) { E.front(k, 'w', 915.5, -841.7); for (var x = -30; x <= 30; x += 10) k.box(x, 0.1, 0.9, 0.7, 0, 13, 'p425S', { plain: true }); for (x = -30; x < 30; x += 10) E.pane(k, x + 0.4, x + 9.6, 0.1, 12.8, 0.05, 'lobby'); E.canopy(k, 0, 9, 3, 4.4, 'p425S', { t: 0.3 }); E.doors(k, 0, 6, 3.2, 'glassDoor', 0.12); 
      // both side streets: the same tall glass, a smaller door, and steel shutters at the back for deliveries
      [['s', -811.5], ['n', -871.9]].forEach(function (d) { var e = d[0] === 's' ? 1 : -1; E.front(k, d[0], 934.8, d[1]); for (var j = 0; j <= 4; j++) k.box(-19 + j * 9.5, 0.1, 0.9, 0.7, 0, 13, 'p425S', { plain: true }); for (j = 0; j < 4; j++) { var a = -19 + j * 9.5 + 0.45, back = e * (j - 1.5) > 1; E.pane(k, a, a + 8.6, back ? 5.2 : 0.1, 12.8, 0.05, 'lobby'); if (back) { k.box(a + 4.3, 0.1, 8.6, 0.3, 4.8, 5.2, 'p425S', { plain: true }); E.doors(k, a + 4.3, 5, 4.4, 'steelDoor', 0.12); } } E.canopy(k, e * -4.75, 5, 2, 4, 'p425S', { t: 0.25 }); E.doors(k, e * -4.75, 3.4, 3, 'glassDoor', 0.12); }); }
  });

  // ------------------------------------------------------------------ the middle of Park Avenue, 46th to 60th Street: clipped hedges and beds of flowers under the trees
  // (each: where the grass begins and ends, its west and east edge; from the City's own outlines)
  var BEDS = [[-160.9, -91.8, 891, 896.8], [-240.1, -171.4, 890.9, 896.7], [-320.3, -250.8, 890.9, 896.4], [-399, -330.6, 891.1, 896.2], [-478.7, -410.2, 891, 896.8], [-558.4, -489.5, 890.8, 896.5], [-637.9, -569.5, 890.8, 896.6], [-717.5, -648.8, 890.7, 896.7], [-797.1, -728.6, 890.8, 896.6], [-876.7, -807.6, 890.7, 896.7], [-957.9, -887.5, 890.8, 896.4], [-1047.3, -976.9, 890.2, 896.8], [-1126.8, -1059.2, 890.2, 896.9]], TULIP = ['blooms', 'bloomsY', 'bloomsP'];
  S('bloomsP', { wall: '#a8527f' }, 'blooms');
  if (!RP.Medians) BEDS.forEach(function (b, n) {   // (medians.js plants them now)
    L.add('parkFlowers' + n, { x: 894, z: (b[0] + b[1]) / 2, near: 260, local: true, shell: function () {}, detail: function (k) {
      var M = RP.M.rng(700 + n), xm = (b[2] + b[3]) / 2, s0 = TULIP[n % 3], s1 = TULIP[(n + 1) % 3], a = b[0] + 11, e = b[1] - 11;
      [b[2] + 0.95, b[3] - 0.95].forEach(function (c) {
        k.box(c, (a + e) / 2, 1.2, e - a, 0.1, 0.24, 'soil', { plain: true });
        for (var z = a + 0.6; z < e; z += 1.15) { var h = 0.48 + M() * 0.2, x = c + (M() - 0.5) * 0.2; k.lathe(x, z, [[0.6, 0.2], [0.58, h * 0.6]], 6, 'hedge'); k.lathe(x, z, [[0.58, h * 0.6], [0.5, h * 0.85], [0, h]], 6, s0); } });
      // both ends: a hedge round a mound of flowers, where you see it from the crossing
      [[b[0] + 1.5, 1], [b[1] - 1.5, -1]].forEach(function (c) { var z = c[0] + c[1] * 4; k.lathe(xm, z, [[2.45, 0.1], [2.45, 0.62], [2.05, 0.7], [2.0, 0.3]], 18, 'hedge'); k.lathe(xm, z, [[2, 0.3], [1.7, 0.75], [0.9, 1.05], [0.85, 0.95]], 14, s1); k.lathe(xm, z, [[0.95, 0.9], [0.8, 1.35], [0, 1.6]], 10, s0); });
    } });
  });

  // ------------------------------------------------------------------ 432 Park Avenue (2015): a square of white concrete, six windows a side, ninety high, with pairs of open floors
  // (the City's model caught it half built and gave its low shops its full height, so both are cut; the stepped tower beside it on Madison Avenue is madison575 in mideast-towers.js)
  S('p432', { kind: 1, bay: 4.75, fh: 4.733, w: 3.06, h: 3.06, sill: 0.84, n: 1, dep: 0.6, px: 1, py: 1, fr: 0.05, tex: 'concrete', wall: '#dcdad3', mu: '#4c5052', bl: 0.18, e: 0, rough: 0.7, grit: 0.35, f0: 0.12 }); S('p432O', { lit: 0, f0: 0.005, bl: 0, fr: 0.01, dep: 1.4, mu: '#17181a' }, 'p432'); S('p432P', { kind: 0 }, 'p432');
  L.add('park432', {
    x: 812, z: -921, near: 190, high: 60, famous: true, cut: [[821.2, -918.9, 3], [792.5, -935.6, 2]],
    shell: function (k) {
      var A = E.R(797.75, -935.65, 826.25, -907.15), M = 426 / 90, y = 0, n; for (n = 0; n < 7; n++) { var a = n * 14 * M, b = n < 6 ? a + 12 * M : 426; k.prism(A, a, b, 'p432', { t: 0 }); if (n < 6) { k.flood = ['#fff2dc', 1, 0.9, b - 2, b + 2 * M + 2]; k.prism(A, b, b + 2 * M, 'p432O', { t: 0 }); k.flood = null; } } k.cap(A, 426, 'gravel'); k.solid(812, -921.4, 14.25, 14.25, 0, 426);
      // the shops on 57th Street (28.9 m by the scan), and the little cube on Park Avenue: the same grid, low
      var W = [788.8, -952.4, 788.8, -916, 797.75, -916, 797.75, -935.65, 826.2, -935.65, 826.2, -952.4]; k.prism(W, 0, 28.9, 'p432', { t: 0 }); k.cap(L.wound(W), 28.9, 'gravel'); E.solid(k, [[0, 28.9, W]]);
      var C = E.R(854.6, -911.2, 872.4, -891); k.prism(C, 0, 18.93, 'p432', { t: 0 }); k.cap(C, 18.93, 'gravel'); k.solid(863.5, -901.1, 8.9, 10.1, 0, 18.9);
    },
    detail: function (k) {
      k.box(821.6, -899, 65.6, 15.6, 0.06, 0.16, 'pave', { plain: true }); k.box(840.4, -908.8, 28, 4.2, 0.06, 0.16, 'pave', { plain: true });
      E.front(k, 's', 812, -907.15); E.pane(k, -4.6, 4.6, 0.1, 8.6, 0.08, 'walGr'); E.canopy(k, 0, 10, 4.5, 4.4, 'p432P', { t: 0.4 }); E.doors(k, 0, 3.4, 3, 'glassDoor', 0.14);
      k.at(); [832, 839, 846].forEach(function (x) { E.planter(k, x, -901, 3, 3, 0.6, 'p432P'); k.tube([[x, 0.6, -901], [x + 0.2, 6.4, -901]], [0.13, 0.05], 5, 'soil'); [[0, 6.2, 1.9], [0.9, 5, 1.4], [-0.9, 5.3, 1.4]].forEach(function (c) { k.lathe(x + c[0], -901 + c[0] * 0.5, [[0, c[1] - c[2]], [c[2], c[1] - c[2] * 0.2], [c[2] * 0.7, c[1] + c[2] * 0.6], [0, c[1] + c[2]]], 7, 'hedge'); }); });
    }
  });
})();
