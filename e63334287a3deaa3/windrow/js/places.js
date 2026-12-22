/* Leaf Sweep: buildings and garden things, made from parts.js and plants.js: walls with coping stones and piers, roofs,
   houses, sheds, glasshouses, gates, bins, chutes, benches, lamp posts, fountains and ponds. Every story calls these
   (through ctx) with the footprints it has already marked solid, so nothing here stops a leaf or changes a layout.
   B is the garden's own batch; B.leaf takes its leaves and B.panes its windows. */
(function () {
  'use strict';
  var WR = window.WR, K = WR.kit, S = WR.surf, col = K.col, tone = K.tone, rng = K.rng, PI = Math.PI;
  var IRON = '#2c2e31', STONE = '#c2baa9';

  /* ---------- one upright face ----------
     Works on a wall seen from outside: u metres from its left end, y up, d out from it. (x, z) is the left end and
     (tx, tz) the way along it, so it faces (-tz, tx); only walls square to the garden. */
  function face(B, x, z, tx, tz) {
    var nx = -tz, nz = tx, F = { nx: nx, nz: nz };
    F.at = function (u, y, d) { return [x + tx * u + nx * d, y, z + tz * u + nz * d]; };
    var ry = Math.abs(tx) > 0.999 || Math.abs(tz) > 0.999 ? null : Math.atan2(-tz, tx);   // a face at an angle needs turned boxes
    F.box = function (u0, y0, u1, y1, d0, d1, color, cut) { if (ry != null) { var m = F.at((u0 + u1) / 2, 0, (d0 + d1) / 2); B.box(m[0], (y0 + y1) / 2, m[2], Math.abs(u1 - u0), Math.abs(y1 - y0), Math.abs(d1 - d0), color, ry, cut); return F; } var a = F.at(u0, y0, d0), b = F.at(u1, y1, d1); B.bar(a[0], a[1], a[2], b[0], b[1], b[2], color, cut); return F; };
    F.quad = function (u0, y0, u1, y1, d, color) { B.face(F.at(u0, y0, d), F.at(u1, y0, d), F.at(u1, y1, d), F.at(u0, y1, d), nx, 0, nz, color); };
    // the wall from (U0, Y0) to (U1, Y1) with holes [[u0, y0, u1, y1], ...] cut in it, their sides going `deep` in
    F.wall = function (U0, Y0, U1, Y1, holes, deep, color) {
      var us = [U0, U1], ys = [Y0, Y1], i, j, run; holes.forEach(function (q) { us.push(q[0], q[2]); ys.push(q[1], q[3]); });
      function uq(a, lo, hi) { a = a.filter(function (v) { return v >= lo - 1e-6 && v <= hi + 1e-6; }).sort(function (p, q) { return p - q; }); return a.filter(function (v, k) { return !k || v - a[k - 1] > 1e-4; }); } us = uq(us, U0, U1); ys = uq(ys, Y0, Y1);
      function open(u, y) { return holes.some(function (h) { return u > h[0] && u < h[2] && y > h[1] && y < h[3]; }); }
      for (j = 0; j < ys.length - 1; j++) { run = null; for (i = 0; i < us.length; i++) { var o = i === us.length - 1 || open((us[i] + us[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2); if (!o) { if (run === null) run = us[i]; } else if (run !== null) { F.quad(run, ys[j], us[i], ys[j + 1], 0, color); run = null; } } }
      var c = tone(color, 0.62); holes.forEach(function (q) { var P = F.at, a = q[0], b = q[1], e = q[2], g = q[3]; B.face(P(a, b, 0), P(a, b, -deep), P(a, g, -deep), P(a, g, 0), tx, 0, tz, c); B.face(P(e, b, 0), P(e, b, -deep), P(e, g, -deep), P(e, g, 0), -tx, 0, -tz, c); B.face(P(a, g, 0), P(e, g, 0), P(e, g, -deep), P(a, g, -deep), 0, -1, 0, tone(c, 0.7)); B.face(P(a, b, 0), P(e, b, 0), P(e, b, -deep), P(a, b, -deep), 0, 1, 0, c); });
      return F;
    };
    F.pane = function (u, y, w, h, d, seed, lit, kind) { var a = F.at(u, y, d); if (B.panes) B.panes.glass(a[0], y, a[2], tx, tz, w, h, seed, lit, kind); else F.box(u, y, u + w, y + h, d - 0.02, d, '#f3cf8a', 0); };
    /* a window in a hole at (u, y), w by h. o: { frame, depth, bars (upright), rails (across), sill, lit, kind, seed } */
    F.window = function (u, y, w, h, o) {
      o = o || {}; var fr = o.frame || '#f4f1e8', d = o.depth || 0.09, t = Math.min(0.055, w * 0.12), k, nb = o.bars == null ? 1 : o.bars, nr = o.rails == null ? 1 : o.rails, ct = !B.plain && WR.near(x, z) ? null : 0;   // ct: far off, plain boxes will do
      F.pane(u + t * 0.6, y + t * 0.6, w - t * 1.2, h - t * 1.2, -d + 0.012, o.seed || (u * 0.37 + y * 0.11 + Math.abs(x + z) * 0.073), o.lit == null ? 0.8 : o.lit, o.kind || 0);
      B.as('paint'); F.box(u - 0.004, y, u + t, y + h, -d - 0.01, -d + 0.055, fr, ct); F.box(u + w - t, y, u + w + 0.004, y + h, -d - 0.01, -d + 0.055, fr, ct); F.box(u + t, y + h - t, u + w - t, y + h, -d - 0.01, -d + 0.055, fr, ct); F.box(u + t, y, u + w - t, y + t, -d - 0.01, -d + 0.04, fr, ct);
      for (k = 1; k <= nb; k++) { var bx = u + w * k / (nb + 1); F.box(bx - 0.014, y + t, bx + 0.014, y + h - t, -d, -d + 0.034, fr, 0); }
      for (k = 1; k <= nr; k++) { var by = y + h * k / (nr + 1), m = k === Math.ceil(nr / 2) && nr % 2 ? 0.022 : 0.013; F.box(u + t, by - m, u + w - t, by + m, -d, -d + (m > 0.02 ? 0.046 : 0.032), fr, m > 0.02 ? ct : 0); }
      B.as('stone'); if (o.sill !== false) F.box(u - 0.09, y - 0.085, u + w + 0.09, y - 0.002, -d, 0.085, o.sill || STONE, ct); B.as(); return F;
    };
    /* A church window with a pointed top in a rectangular hole (u, y, w, h) that is `deep` in: the wall is filled in
       round the point, with a moulding, and stone bars divide it. o: { color, surf (the wall's), trim, lit, kind, seed, deep } */
    F.lancet = function (u, y, w, h, o) {
      var rise = w * 0.866, ys = y + h - rise, n = WR.fine ? 8 : 4, k, d = o.deep || 0.22, L = [], R = [], tr = o.trim || STONE, P = F.at; for (k = 0; k <= n; k++) { var a = k / n * PI / 3; L.push([u + w - Math.cos(a) * w, ys + Math.sin(a) * w]); R.push([u + Math.cos(a) * w, ys + Math.sin(a) * w]); }
      F.pane(u, y, w, h, -d + 0.01, o.seed || u * 0.31, o.lit == null ? 0.7 : o.lit, o.kind == null ? 0.5 : o.kind);
      B.as(o.surf || 'ashlar'); [L, R].forEach(function (A, i) { var cu = i ? u + w : u, s = i ? -1 : 1; for (k = 0; k < n; k++) { B.tri(P(cu, y + h, 0), P(A[k][0], A[k][1], 0), P(A[k + 1][0], A[k + 1][1], 0), nx, 0, nz, o.color); B.face(P(A[k][0], A[k][1], 0), P(A[k + 1][0], A[k + 1][1], 0), P(A[k + 1][0], A[k + 1][1], -d), P(A[k][0], A[k][1], -d), tx * s, -0.6, tz * s, tone(o.color, 0.6)); } });
      B.as('stone'); function path(Q, r2, dd, seg) { if (WR.fine) B.pipe(Q.map(function (q) { return P(q[0], q[1], dd); }), r2, tr, seg); else for (var j = 0; j < Q.length - 1; j++) { var a1 = P(Q[j][0], Q[j][1], dd), b1 = P(Q[j + 1][0], Q[j + 1][1], dd); B.rod(a1[0], a1[1], a1[2], b1[0], b1[1], b1[2], r2, r2, tr, 4); } }
      path([[u, y], [u, (y + ys) / 2]].concat(L), 0.055, 0.0, 6); path([[u + w, y], [u + w, (y + ys) / 2]].concat(R), 0.055, 0.0, 6); F.box(u - 0.12, y - 0.14, u + w + 0.12, y, -d, 0.12, tr);
      var m = u + w / 2, dd = -d + 0.05; F.box(m - 0.028, y, m + 0.028, ys + rise * 0.30, -d, -d + 0.09, tr); if (WR.fine) { [[u, m], [m, u + w]].forEach(function (q) { var hw = (q[1] - q[0]) / 2, c = (q[0] + q[1]) / 2, A = []; for (k = 0; k <= 6; k++) { var t = k / 6 * PI; A.push([c - Math.cos(t) * hw, ys + Math.sin(t) * hw * 1.1]); } path(A, 0.024, dd, 5); }); var C = []; for (k = 0; k <= 12; k++) { var b = k / 12 * 6.2832; C.push([m + Math.cos(b) * w * 0.17, ys + rise * 0.52 + Math.sin(b) * w * 0.17]); } path(C, 0.022, dd, 5); for (k = 1; k < 4; k++) F.box(u, y + (ys - y) * k / 4 - 0.008, u + w, y + (ys - y) * k / 4 + 0.008, -d, -d + 0.03, IRON, 0); }
      B.as(); return F;
    };
    // the same pointed top round a doorway: just the stone, no window
    F.lancetFill = function (u, y, w, h, d, color, tr, surf) {
      var rise = w * 0.866, ys = y + h - rise, n = WR.fine ? 10 : 5, k, P = F.at; [0, 1].forEach(function (i) { var s = i ? -1 : 1, cu = i ? u + w : u, A = []; for (k = 0; k <= n; k++) { var a = k / n * PI / 3; A.push([i ? u + Math.cos(a) * w : u + w - Math.cos(a) * w, ys + Math.sin(a) * w]); } B.as(surf || 'ashlar');
        for (k = 0; k < n; k++) { B.tri(P(cu, y + h, 0), P(A[k][0], A[k][1], 0), P(A[k + 1][0], A[k + 1][1], 0), nx, 0, nz, color); B.face(P(A[k][0], A[k][1], 0), P(A[k + 1][0], A[k + 1][1], 0), P(A[k + 1][0], A[k + 1][1], -d), P(A[k][0], A[k][1], -d), tx * s, -0.6, tz * s, tone(color, 0.6)); }
        B.as('stone').pipe([[cu, y], [cu, (y + ys) / 2]].concat(A).map(function (q) { return P(q[0], q[1], 0.02); }), 0.09, tr, 7); }); B.as(); return F;
    };
    // a door in a hole at u, standing on y: w by h, colour c. o: { frame, glass, planks }
    F.door = function (u, y, w, h, c, o) {
      o = o || {}; var d = 0.11, fr = o.frame || '#f4f1e8', k; B.as('paint'); F.box(u - 0.07, y, u, y + h + 0.06, -d - 0.02, 0.03, fr); F.box(u + w, y, u + w + 0.07, y + h + 0.06, -d - 0.02, 0.03, fr); F.box(u, y + h, u + w, y + h + 0.06, -d - 0.02, 0.03, fr);
      if (o.planks) { B.as('timber'); var n = Math.max(3, Math.round(w / 0.17)); for (k = 0; k < n; k++) F.box(u + k * w / n + 0.004, y + 0.02, u + (k + 1) * w / n - 0.004, y + h - 0.01, -d - 0.02, -d + 0.02, tone(c, 0.86 + 0.28 * ((k * 5) % 7) / 7)); B.as('metal'); [0.16, 0.82].forEach(function (f) { F.box(u + 0.02, y + h * f, u + w * 0.72, y + h * f + 0.045, -d + 0.018, -d + 0.032, IRON); }); }
      else { F.box(u, y, u + w, y + h, -d - 0.02, -d + 0.02, c); [[0.11, 0.09, 0.46, 0.42], [0.54, 0.09, 0.89, 0.42], [0.11, 0.54, 0.46, 0.92], [0.54, 0.54, 0.89, 0.92]].forEach(function (q) { F.box(u + q[0] * w, y + q[1] * h, u + q[2] * w, y + q[3] * h, -d + 0.012, -d + 0.024, tone(c, 0.55), 0); F.box(u + q[0] * w + 0.045, y + q[1] * h + 0.045, u + q[2] * w - 0.045, y + q[3] * h - 0.045, -d + 0.018, -d + 0.036, tone(c, 1.15), 0.012); }); B.as('metal'); F.box(u + w * 0.36, y + h * 0.47, u + w * 0.64, y + h * 0.505, -d + 0.018, -d + 0.03, '#c9a94e', 0.004); }
      var p = F.at(u + w - 0.10, y + h * 0.485, -d + 0.062); B.as('metal').ball(p[0], p[1], p[2], 0.034, 0.034, 0.034, o.planks ? IRON : '#d9b94a', 8).as(); return F;
    };
    return F;
  }
  // the four faces of a block x0..x1, z0..z1: [towards -z, +x, +z, -x], each with its length in `len`
  function faces(B, x0, x1, z0, z1) { var a = [face(B, x1, z0, -1, 0), face(B, x1, z1, 0, -1), face(B, x0, z1, 1, 0), face(B, x0, z0, 0, 1)]; a[0].len = a[2].len = x1 - x0; a[1].len = a[3].len = z1 - z0; return a; }

  /* ---------- roofs ----------
     A pitched roof over a rectangle: its ridge along x or z (`axis`), its underside at height y at the eaves, rising
     `rise` to the ridge. It has thickness, boards along its edges and ridge tiles, and the end walls are carried up to it.
     o: { surf: 'slate', color, color2: the other slope, board, ridge, gable: { color, surf, x0, x1, z0, z1 }, t: thickness } */
  function roof(B, x0, z0, x1, z1, y, rise, axis, o) {
    o = o || {}; var X = axis !== 'z', L = X ? x1 - x0 : z1 - z0, W = X ? z1 - z0 : x1 - x0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, th = o.t || 0.09, hl = L / 2, hs = W / 2, sl = Math.sqrt(rise * rise + hs * hs), sf = o.surf || 'slate', c = o.color || '#5d6168', bd = o.board || '#4a3d32', k, fine = WR.fine && K.near(cx, cz);
    function P(a, h, b) { return X ? [cx + a, h, cz + b] : [cx + b, h, cz - a]; }
    function N(b) { return X ? [0, hs, b * rise] : [b * rise, hs, 0]; }
    [1, -1].forEach(function (s) {
      var n = N(s), cc = s < 0 && o.color2 ? o.color2 : c, e0 = P(-hl, y + th, hs * s), e1 = P(hl, y + th, hs * s), r1 = P(hl, y + rise + th, 0), r0 = P(-hl, y + rise + th, 0), ph = s > 0 ? 0 : 0.37;
      B.as(sf).face(e0, e1, r1, r0, n[0], n[1], n[2], cc, [[0, ph], [L, ph], [L, ph + sl], [0, ph + sl]]);
      B.as('board').face(P(-hl, y, hs * s), P(hl, y, hs * s), P(hl, y + rise, 0), P(-hl, y + rise, 0), -n[0], -n[1], -n[2], '#5f4f3e');
      B.as('paint').face(P(-hl, y, hs * s), P(hl, y, hs * s), e1, e0, X ? 0 : s, 0, X ? s : 0, bd);
      if (fine && sf === 'slate') { var g = P(0, y + 0.02, (hs + 0.05) * s); B.as('metal'); if (X) B.rod(x0, g[1], g[2], x1, g[1], g[2], 0.055, 0.055, '#3a3d40', 8); else B.rod(g[0], g[1], z0, g[0], g[1], z1, 0.055, 0.055, '#3a3d40', 8); }
    });
    [1, -1].forEach(function (s) { [1, -1].forEach(function (t) { B.as('paint').face(P(hl * s, y, hs * t), P(hl * s, y + rise, 0), P(hl * s, y + rise + th, 0), P(hl * s, y + th, hs * t), X ? s : 0, 0, X ? 0 : -s, bd); }); });
    if (fine) {   // barge boards up the gable ends, and a row of ridge tiles
      var an = Math.atan2(rise, hs); [1, -1].forEach(function (s) { [1, -1].forEach(function (t) { var g = new THREE.BoxGeometry(X ? 0.045 : sl, 0.2, X ? sl : 0.045), m = new THREE.Matrix4(), p = P(s * (hl - 0.02), y + rise / 2 - 0.01, t * hs / 2); if (X) m.makeRotationX(t * an); else m.makeRotationZ(-t * an); m.setPosition(p[0], p[1], p[2]); B.as('paint').geo(g, m, bd); g.dispose(); }); });
      var nr = Math.max(2, Math.round(L / 0.45)), rl = L / nr; for (k = 0; k < nr; k++) { var a = P(-hl + k * rl + 0.006, y + rise + th - 0.012, 0), b = P(-hl + (k + 1) * rl - 0.006, y + rise + th - 0.012, 0); B.as('render').rod(a[0], a[1], a[2], b[0], b[1], b[2], 0.10, 0.092, tone(o.ridge || '#7d4a35', 0.8 + 0.4 * ((k * 37) % 7) / 7), 9); }
    } else { var ra = P(-hl, y + rise + th, 0), rb = P(hl, y + rise + th, 0); B.as('render').rod(ra[0], ra[1], ra[2], rb[0], rb[1], rb[2], 0.1, 0.1, o.ridge || '#7d4a35', 5); }
    var G = o.gable; if (G) { B.as(G.surf || 'brick'); [1, -1].forEach(function (s) { var g = X ? (s > 0 ? G.x1 : G.x0) : (s > 0 ? G.z1 : G.z0), a = X ? G.z0 : G.x0, b = X ? G.z1 : G.x1, m = X ? cz : cx; function T(q) { var h = y + rise * Math.max(0, 1 - Math.abs(q - m) / hs); return X ? [g, h, q] : [q, h, g]; } function U(q) { return X ? [g, y - 0.02, q] : [q, y - 0.02, g]; }
      B.face(U(a), U(b), T(b), T(a), X ? s : 0, 0, X ? 0 : s, G.color); B.tri(T(a), T(b), T(m), X ? s : 0, 0, X ? 0 : s, G.color); }); }
    B.as();
  }
  // a chimney standing on the ground at (x, z), from height y to `top`, with pots
  function chimney(B, x, z, y, top, w, d, color, n, surf) {
    B.as(surf || 'brick').bar(x - w / 2, y, z - d / 2, x + w / 2, top - 0.22, z + d / 2, color).bar(x - w / 2 - 0.05, top - 0.22, z - d / 2 - 0.05, x + w / 2 + 0.05, top - 0.08, z + d / 2 + 0.05, color).bar(x - w / 2 - 0.01, top - 0.08, z - d / 2 - 0.01, x + w / 2 + 0.01, top, z + d / 2 + 0.01, color).as('render').bar(x - w / 2 + 0.03, top, z - d / 2 + 0.03, x + w / 2 - 0.03, top + 0.05, z + d / 2 - 0.03, '#a8a294');
    for (var k = 0; k < n; k++) { var o = (k - (n - 1) / 2) * 0.3, X = w >= d; B.turn([[0.08, 0], [0.12, 0.03], [0.095, 0.10], [0.09, 0.34], [0.125, 0.37], [0.125, 0.42], [0.085, 0.43], [0.07, 0.25]], x + (X ? o : 0), top + 0.03, z + (X ? 0 : o), k % 2 ? '#b0623f' : '#9c5638', WR.fine ? 14 : 8); } B.as();
  }
  // courses of cut stones up an outside corner at (x, z); sx, sz: which way the walls run from it
  function quoins(B, x, z, sx, sz, y0, y1, color) { var n = Math.round((y1 - y0) / 0.32), h = (y1 - y0) / n, k; B.as('stone'); for (k = 0; k < n; k++) { var a = k % 2 ? 0.46 : 0.27, b = k % 2 ? 0.27 : 0.46; B.bar(x - sx * 0.025, y0 + k * h + 0.006, z - sz * 0.025, x + sx * a, y0 + (k + 1) * h - 0.006, z + sz * b, tone(color, 0.86 + 0.28 * ((k * 31) % 7) / 7)); } B.as(); }
  // what a wall of this colour is made of: reds are brick, the rest is plaster
  function wallOf(c) { c = col(c); return c.r > c.b * 2.6 ? 'brick' : 'render'; }

  /* a garden house facing -z: door, lit windows with shutters, roof, chimneys, a step and pots. Hs = { x0, x1, z0, z1 }
     (its footprint; mark it solid in the plan's solids()), pots = [[x, z], ...]. `o` may change the colours: wall, trim,
     roof, roof2, door (the defaults are the Walled Gardens' house), and `surf`, what its walls are made of. */
  function house(B, glow, Hs, pots, o) {
    o = o || {}; var x0 = Hs.x0, x1 = Hs.x1, z0 = Hs.z0, z1 = Hs.z1, w = x1 - x0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, wall = o.wall || '#eadfc4', trim = o.trim || '#f6f1e4', roofC = o.roof || '#a4543a', door = o.door || '#35604a', sf = o.surf || wallOf(wall), H = 3.1, F = faces(B, x0, x1, z0, z1), f = F[0], m = w / 2, plinth = o.plinth || '#9a5b42', k;
    var off = Math.max(1.55, Math.min(3.05, m - 1.3)), shut = m - off > 1.2, wins = [m - off, m + off], ww = 1.36, wh = 1.26, wy = 1.12, holes = [[m - 0.60, 0, m + 0.60, 2.22]]; wins.forEach(function (u) { holes.push([u - ww / 2, wy, u + ww / 2, wy + wh]); });
    B.as(sf); f.wall(0, 0, w, H, holes, 0.13, wall); F[1].quad(0, 0, F[1].len, H, 0, wall); F[2].quad(0, 0, F[2].len, H, 0, wall); F[3].quad(0, 0, F[3].len, H, 0, wall);
    // a brick foot all round, stones up the corners, and a board course under the eaves
    B.as('brick'); [[0, m - 0.72], [m + 0.72, w]].forEach(function (q) { f.box(q[0] - (q[0] ? 0 : 0.05), 0, q[1] + (q[1] === w ? 0.05 : 0), 0.52, -0.05, 0.05, plinth); }); [1, 2, 3].forEach(function (i) { F[i].box(-0.05, 0, F[i].len + 0.05, 0.52, -0.05, 0.05, plinth); }); B.as('stone'); [[0, m - 0.72], [m + 0.72, w]].forEach(function (q) { f.box(q[0] - (q[0] ? 0 : 0.07), 0.52, q[1] + (q[1] === w ? 0.07 : 0), 0.58, -0.05, 0.07, STONE); });
    [[x0, z0, 1, 1], [x1, z0, -1, 1]].forEach(function (q) { quoins(B, q[0], q[1], q[2], q[3], 0.58, H - 0.04, '#cfc6b2'); });
    roof(B, x0 - 0.4, z0 - 0.35, x1 + 0.4, z1 + 0.35, H, 1.9, 'x', { color: roofC, color2: o.roof2, board: trim, ridge: o.ridge || (wallOf(roofC) === 'brick' ? '#8c4630' : '#6b4a3c'), gable: { color: wall, surf: sf, x0: x0, x1: x1, z0: z0, z1: z1 } });
    chimney(B, cx + Math.min(3.1, m - 0.7), cz + 0.9, 3.6, 5.95, 0.8, 0.62, plinth, 2); chimney(B, x0 + 0.75, cz + 0.4, 3.6, 5.7, 0.62, 0.62, plinth, 1);
    // the door under a little tiled porch on brackets, with its step, mat and lamp
    f.door(m - 0.53, 0.16, 1.06, 2.0, door, { frame: trim }); B.as('stone').bar(cx - 1.0, 0, z0 - 0.84, cx + 1.0, 0.16, z0 + 0.12, '#c9c2b2').bar(cx - 1.18, 0, z0 - 1.16, cx + 1.18, 0.08, z0 - 0.80, '#bdb5a4').as('straw').bar(cx - 0.46, 0.158, z0 - 0.72, cx + 0.46, 0.185, z0 - 0.22, '#8a6238').as();
    var pz = z0 - 0.78; B.as('paint'); [-0.86, 0.86].forEach(function (u) { B.bar(cx + u - 0.04, 1.78, z0 - 0.06, cx + u + 0.04, 2.50, z0 + 0.0, trim).bar(cx + u - 0.04, 2.40, pz + 0.08, cx + u + 0.04, 2.48, z0, trim).rod(cx + u, 1.86, z0 - 0.03, cx + u, 2.42, pz + 0.16, 0.032, 0.032, trim, 6); }); B.bar(cx - 1.02, 2.48, pz, cx + 1.02, 2.56, z0, trim);
    B.as('slate').face([cx - 1.1, 2.56, pz - 0.08], [cx + 1.1, 2.56, pz - 0.08], [cx + 1.1, 2.98, z0], [cx - 1.1, 2.98, z0], 0, 0.8, -0.4, roofC, [[0, 0], [2.2, 0], [2.2, 0.9], [0, 0.9]]).as('paint').bar(cx - 1.1, 2.50, pz - 0.1, cx + 1.1, 2.57, pz - 0.06, trim); [-1, 1].forEach(function (s) { B.tri([cx + s * 1.1, 2.56, pz - 0.08], [cx + s * 1.1, 2.56, z0], [cx + s * 1.1, 2.98, z0], s, 0, 0, trim); }); B.as();
    lantern(B, glow, cx + 1.18, 1.92, z0 - 0.16, 0.8); B.as('metal').bar(cx + 1.16, 2.18, z0 - 0.17, cx + 1.2, 2.21, z0, IRON).as();
    // windows, with shutters and a box of flowers under each
    wins.forEach(function (u, i) {
      f.window(u - ww / 2, wy, ww, wh, { frame: trim, bars: 2, rails: 1, seed: 0.21 + i * 0.37, lit: o.lit });
      if (shut) B.as('paint'), [[u - ww / 2 - 0.48, u - ww / 2 - 0.05], [u + ww / 2 + 0.05, u + ww / 2 + 0.48]].forEach(function (q) { f.box(q[0], wy - 0.04, q[1], wy + wh + 0.06, 0.005, 0.05, door); if (WR.fine) for (k = 0; k < 11; k++) { var y = wy + 0.05 + k * 0.105 + (k > 5 ? 0.05 : 0); f.box(q[0] + 0.05, y, q[1] - 0.05, y + 0.062, 0.044, 0.066, tone(door, 0.82 + (k % 2) * 0.12), 0.006); } });
      B.as('timber'); f.box(u - 0.76, 0.80, u + 0.76, 1.02, 0.09, 0.36, '#7b5536'); f.box(u - 0.62, 0.70, u - 0.54, 0.80, 0.02, 0.30, '#5e4129'); f.box(u + 0.54, 0.70, u + 0.62, 0.80, 0.02, 0.30, '#5e4129'); B.as();
      for (k = 0; k < 5; k++) { var p = f.at(u - 0.60 + k * 0.30, 1.05, 0.23); K.flowers(B, p[0], p[1], p[2], 0.17, 0.15, 0.15, [['#c8452a', '#e08a32'], ['#f0c95a', '#c8452a'], ['#e9e2d2', '#c25a7a']][(i + k) % 3], 7); }
    });
    K.climber(B, x0 + 1.15, 0.5, z0, -1, 0, 1.1, 2.5, o.climb || 'creeper', 88); K.climber(B, x1 - 0.05, 0.5, z0, -1, 0, 1.0, 2.6, 'rose', 89);
    (pots || []).forEach(function (pt, i) { pot(B, pt[0], pt[1], 1, i); });
  }
  // a clay pot with something in flower
  function pot(B, x, z, s, i, y) { y = y || 0; B.as('render').turn([[0, 0], [0.18 * s, 0], [0.20 * s, 0.02], [0.245 * s, 0.33 * s], [0.285 * s, 0.34 * s], [0.29 * s, 0.43 * s], [0.25 * s, 0.44 * s], [0.24 * s, 0.38 * s], [0, 0.38 * s]], x, y, z, '#b0623f', WR.fine ? 20 : 10).as(); K.flowers(B, x, y + 0.60 * s, z, 0.30 * s, 0.25 * s, 0.30 * s, [['#d98a2b', '#e2b53c'], ['#b8442f', '#d9772a'], ['#e8dcd0', '#c08ab0']][(i || 0) % 3], 16); }

  /* ---------- lamps ---------- */
  // a four-sided lantern hanging or standing with its middle at (x, y, z); it glows
  function lantern(B, glow, x, y, z, s) { s = s || 1; B.as('metal'); var k, a = 0.105 * s, h = 0.17 * s; for (k = 0; k < 4; k++) { var sx = k & 1 ? 1 : -1, sz = k & 2 ? 1 : -1; B.rod(x + sx * a * 0.72, y - h, z + sz * a * 0.72, x + sx * a, y + h, z + sz * a, 0.009 * s, 0.009 * s, IRON, 4); } B.box(x, y - h, z, a * 1.7, 0.02 * s, a * 1.7, IRON).box(x, y + h, z, a * 2.5, 0.022 * s, a * 2.5, IRON); B.turn([[a * 1.25, 0], [a * 0.62, 0.075 * s], [a * 0.45, 0.13 * s], [0.018 * s, 0.15 * s], [0.026 * s, 0.175 * s], [0, 0.2 * s]], x, y + h, z, IRON, 4).as(); glow.ball(x, y - 0.01, z, a * 0.52, h * 0.66, a * 0.52, '#fff1c4', 8); }
  // an iron lamp post, h to the lamp
  function lampPost(B, glow, x, z, h) {
    h = h || 3; B.as('metal').turn([[0, 0], [0.15, 0], [0.15, 0.05], [0.12, 0.08], [0.105, 0.30], [0.12, 0.33], [0.10, 0.37], [0.062, 0.44], [0.055, 0.95], [0.072, 0.98], [0.072, 1.02], [0.05, 1.06], [0.036, h - 0.28], [0.055, h - 0.25], [0.055, h - 0.21], [0.03, h - 0.17], [0.026, h - 0.02], [0.05, h], [0, h]], x, 0, z, IRON, WR.fine ? 14 : 7);
    B.rod(x - 0.24, h - 0.32, z, x + 0.24, h - 0.32, z, 0.012, 0.012, IRON, 6).as(); lantern(B, glow, x, h + 0.19, z, 1.35);
  }

  /* ---------- the walls round every garden ----------
     walls: [[x0, x1, z0, z1, height], ...]. st: the plan's wallStyle: { surf, color, cap, piers }. */
  function walls(B, list, st) {
    var fine = WR.fine, sf = st.surf || 'brick', c = st.color || '#a8583e', cap = st.cap, r = rng(808), k;
    list.forEach(function (w) {
      var ax = w[1] - w[0] > w[3] - w[2], a0 = ax ? w[0] : w[2], a1 = ax ? w[1] : w[3], m = ax ? (w[2] + w[3]) / 2 : (w[0] + w[1]) / 2, hw = (ax ? w[3] - w[2] : w[1] - w[0]) / 2, h = w[4], len = a1 - a0, ct = tone(c, 0.92 + 0.16 * r());
      function at(a, b, y0, y1, d, color, cut) { if (ax) B.bar(a, y0, m - d, b, y1, m + d, color, cut); else B.bar(m - d, y0, a, m + d, y1, b, color, cut); }
      B.as(sf); at(a0, a1, -0.1, h, hw, ct, 0); if (st.foot !== false && sf !== 'rubble' && h > 0.9) { at(a0, a1, -0.1, 0.30, hw + 0.045, tone(ct, 0.94), 0); at(a0, a1, 0.30, 0.335, hw + 0.022, tone(ct, 0.94), 0); }
      // coping: separate stones, each with a peaked top, that shed the rain
      if (cap) {
        B.as('stone'); var n = Math.max(1, Math.round(len / (fine ? 0.78 : 2.6))), L = len / n, o = hw + 0.075;
        for (k = 0; k < n; k++) { var a = a0 + k * L + 0.005, b = a0 + (k + 1) * L - 0.005, y = h + (fine ? (r() - 0.5) * 0.008 : 0), cc = tone(cap, 0.76 + 0.36 * r()), P = function (q, yy, d) { return ax ? [q, yy, m + d] : [m + d, yy, q]; };
          [1, -1].forEach(function (s) { var nx = ax ? 0 : s, nz = ax ? s : 0; B.face(P(a, y + 0.075, s * o), P(b, y + 0.075, s * o), P(b, y + 0.145, 0), P(a, y + 0.145, 0), nx * 0.2, 1, nz * 0.2, cc); B.face(P(a, y, s * o), P(b, y, s * o), P(b, y + 0.075, s * o), P(a, y + 0.075, s * o), nx, 0, nz, cc); B.face(P(a, y, s * o), P(b, y, s * o), P(b, y, s * hw), P(a, y, s * hw), 0, -1, 0, tone(cc, 0.5)); });
          [a, b].forEach(function (q, i) { var s = i ? 1 : -1; B.face(P(q, y, -o), P(q, y, o), P(q, y + 0.075, o), P(q, y + 0.075, -o), ax ? s : 0, 0, ax ? 0 : s, tone(cc, 0.7)); B.tri(P(q, y + 0.075, -o), P(q, y + 0.075, o), P(q, y + 0.145, 0), ax ? s : 0, 0, ax ? 0 : s, tone(cc, 0.7)); }); }
      }
      if (st.piers === true) { var np = Math.max(1, Math.round(len / 4.2)); for (k = 0; k <= np; k++) { var t = a0 + len * k / np; pier(B, ax ? t : m, ax ? m : t, h, st, WR.GATES.some(function (g) { return Math.abs((ax ? t : m) - g.x) < 2.1 && Math.abs((ax ? m : t) - g.z) < 2.1; })); } }
      if (st.piers === 'gates') [a0, a1].forEach(function (t) { var x = ax ? t : m, z = ax ? m : t; if (WR.GATES.some(function (g) { return Math.abs(x - g.x) < 2.1 && Math.abs(z - g.z) < 2.1; })) pier(B, x, z, h, st, true); });
      B.as();
    });
  }
  var PIERS = {};
  function pier(B, x, z, h, st, gate) {
    var key = Math.round(x * 4) + '_' + Math.round(z * 4); if (PIERS[key] >= h) return; PIERS[key] = h;   // walls that meet share one
    var sf = st.surf || 'brick', c = tone(st.color || '#a8583e', 1.04), cap = st.cap || STONE, H = h + 0.24; B.as(sf).bar(x - 0.34, -0.1, z - 0.34, x + 0.34, H, z + 0.34, c, 0).bar(x - 0.385, -0.1, z - 0.385, x + 0.385, 0.32, z + 0.385, c, 0);
    B.as('stone').box(x, H + 0.035, z, 0.78, 0.07, 0.78, tone(cap, 0.8)).box(x, H + 0.105, z, 0.88, 0.07, 0.88, cap); var o = 0.40, y = H + 0.14, t = gate ? 0.10 : 0.02, yy = y + (gate ? 0.12 : 0.17);
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var px = -d[1], pz = d[0]; B.face([x + d[0] * o - px * o, y, z + d[1] * o - pz * o], [x + d[0] * o + px * o, y, z + d[1] * o + pz * o], [x + d[0] * t + px * t, yy, z + d[1] * t + pz * t], [x + d[0] * t - px * t, yy, z + d[1] * t - pz * t], d[0] * 0.4, 1, d[1] * 0.4, tone(cap, 0.95)); });
    if (gate) B.turn([[0.10, 0], [0.12, 0.02], [0.075, 0.05], [0.07, 0.08], [0.11, 0.11], [0.165, 0.19], [0.18, 0.27], [0.165, 0.35], [0.11, 0.43], [0.04, 0.47], [0, 0.48]], x, yy, z, cap, WR.fine ? 18 : 9); B.as();
  }

  /* ---------- benches, sheds and glasshouses ---------- */
  function bench(B, x, z, turned) {
    var q, k, W1 = '#a06c3e', W2 = '#8d5c34'; function at(lx, y, lz) { return turned ? [x + lz, y, z + lx] : [x + lx, y, z + lz]; }
    function bar(u0, y0, v0, u1, y1, v1, c) { var a = at(u0, y0, v0), b = at(u1, y1, v1); B.bar(a[0], a[1], a[2], b[0], b[1], b[2], c); }
    B.as('timber'); for (q = 0; q < 4; q++) bar(-0.9, 0.42, -0.25 + q * 0.125, 0.9, 0.46, -0.145 + q * 0.125, q % 2 ? W2 : W1); for (q = 0; q < 3; q++) bar(-0.9, 0.56 + q * 0.125, 0.235 + q * 0.018, 0.9, 0.65 + q * 0.125, 0.265 + q * 0.018, q % 2 ? W1 : W2);
    B.as('metal'); [-0.78, 0.78].forEach(function (e) {   // cast ends: a curl for the arm, splayed feet
      function rod(pts, r0) { if (WR.fine) B.pipe(pts.map(function (p) { return at(e, p[1], p[0]); }), r0, IRON, 6); else for (k = 0; k < pts.length - 1; k++) { var a = at(e, pts[k][1], pts[k][0]), b = at(e, pts[k + 1][1], pts[k + 1][0]); B.rod(a[0], a[1], a[2], b[0], b[1], b[2], r0, r0, IRON, 4); } }
      rod([[-0.27, 0.01], [-0.22, 0.06], [-0.21, 0.24], [-0.24, 0.40]], 0.022); rod([[0.30, 0.01], [0.24, 0.07], [0.20, 0.24], [0.22, 0.42], [0.26, 0.70], [0.29, 0.94]], 0.022); rod([[-0.25, 0.40], [0, 0.385], [0.21, 0.40]], 0.018); rod([[-0.24, 0.42], [-0.27, 0.56], [-0.20, 0.64], [0, 0.65], [0.24, 0.66]], 0.018);
    }); B.as();
  }
  // a flat roof leaning one way over x0..x1, z0..z1: its underside at y0 along the side it comes from and y1 at the far one. dir: '+x', '-x', '+z' or '-z', the way it goes
  function lean(B, x0, x1, z0, z1, y0, y1, dir, color, surf, t) {
    t = t || 0.07; var X = dir[1] === 'x', f = dir[0] === '-', L = X ? x1 - x0 : z1 - z0, dy = y1 - y0, sl = Math.sqrt(L * L + dy * dy); function h(x, z) { var q = X ? (x - x0) / L : (z - z0) / L; if (f) q = 1 - q; return y0 + dy * q; }
    var c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], top = c.map(function (q) { return [q[0], h(q[0], q[1]) + t, q[1]]; }), bot = c.map(function (q) { return [q[0], h(q[0], q[1]), q[1]]; }), up = (f ? 1 : -1) * dy;
    var uv = c.map(function (q) { var a = X ? q[1] - z0 : q[0] - x0, b = X ? q[0] - x0 : q[1] - z0; b = b / L * sl; if ((dy < 0) === !f) b = sl - b; return [a, b]; });
    B.as(surf || 'slate').face(top[0], top[1], top[2], top[3], X ? up : 0, L, X ? 0 : up, color, uv).as('board').face(bot[0], bot[1], bot[2], bot[3], X ? -up : 0, -L, X ? 0 : -up, '#6b5844').as('timber'); [[0, 1, 0, -1], [1, 2, 1, 0], [2, 3, 0, 1], [3, 0, -1, 0]].forEach(function (e) { B.face(bot[e[0]], bot[e[1]], top[e[1]], top[e[0]], e[2], 0, e[3], '#4a3d32'); }); B.as();
  }
  /* a garden shed or a timber hut: lapped boards, a felted or slated roof, a door and perhaps a window.
     o: { h, color, roof, rise, axis, side: which face has the door (0 -z, 1 +x, 2 +z, 3 -x), door: u, win: u, trim, over, surf } */
  function shed(B, x0, x1, z0, z1, o) {
    var h = o.h || 2.1, c = o.color || '#7c8f6a', F = faces(B, x0, x1, z0, z1), k, i, r = rng(Math.round(x0 * 7 + z0 * 13) + 5), over = o.over == null ? 0.18 : o.over, tr = o.trim || tone(c, 0.7), axis = o.axis || (x1 - x0 > z1 - z0 ? 'x' : 'z');
    B.as('stone').bar(x0 - 0.05, 0, z0 - 0.05, x1 + 0.05, 0.09, z1 + 0.05, '#9a958b'); B.as('timber');
    if (WR.fine) { var n = Math.round((h - 0.09) / 0.155), bh = (h - 0.09) / n; F.forEach(function (f) { for (k = 0; k < n; k++) { var ya = 0.09 + k * bh, q = tone(c, 0.78 + 0.42 * r()), L = f.len, u = k * 0.31 + r(), a = f.at(0, ya, 0.02), b = f.at(L, ya, 0.02), d = f.at(L, ya + bh, 0.004), e = f.at(0, ya + bh, 0.004); B.face(a, b, d, e, f.nx, 0.05, f.nz, q, [[u, 0], [u, L], [u + bh, L], [u + bh, 0]]); B.face(a, b, f.at(L, ya, 0), f.at(0, ya, 0), 0, -1, 0, tone(q, 0.3)); } }); [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(function (p) { B.box(p[0], h / 2 + 0.04, p[1], 0.09, h - 0.08, 0.09, tr); }); }
    else B.as('board').bar(x0, 0.05, z0, x1, h, z1, c);
    roof(B, x0 - over, z0 - over, x1 + over, z1 + over, h, o.rise || 0.6, axis, { surf: o.roofSurf || 'slate', color: o.roof || '#4b4f52', board: tr, ridge: '#3b3e40', gable: { color: c, surf: 'board', x0: x0, x1: x1, z0: z0, z1: z1 }, t: 0.06 });
    var f = F[o.side || 0]; if (o.door != null) { var dc = o.doorColor || tone(c, 0.62); B.as('timber'); f.box(o.door - 0.5, 0.09, o.door + 0.5, 2.0 > h - 0.05 ? h - 0.05 : 2.0, 0.01, 0.035, tone(c, 0.4)); var dh = Math.min(1.94, h - 0.12); for (k = 0; k < 6; k++) f.box(o.door - 0.44 + k * 0.148, 0.12, o.door - 0.44 + (k + 1) * 0.148 - 0.006, dh, 0.03, 0.06, tone(dc, 0.85 + 0.3 * ((k * 5) % 7) / 7)); [0.42, 1.05, dh - 0.2].forEach(function (y) { f.box(o.door - 0.42, y - 0.05, o.door + 0.42, y + 0.05, 0.055, 0.08, tone(dc, 0.85)); }); B.as('metal'); [0.42, dh - 0.2].forEach(function (y) { f.box(o.door - 0.45, y - 0.016, o.door - 0.05, y + 0.016, 0.078, 0.09, IRON); }); f.box(o.door + 0.30, 1.0, o.door + 0.42, 1.04, 0.075, 0.10, IRON); }
    if (o.win != null) { B.as('paint'); f.pane(o.win - 0.36, 1.12, 0.72, 0.58, 0.03, 0.3 + r(), o.lit || 0, 1); [[-0.42, 1.06, -0.36, 1.76], [0.36, 1.06, 0.42, 1.76], [-0.36, 1.70, 0.36, 1.76]].forEach(function (q) { f.box(o.win + q[0], q[1], o.win + q[2], q[3], 0.01, 0.06, o.frame || '#efeade'); }); f.box(o.win - 0.46, 1.04, o.win + 0.46, 1.12, 0.01, 0.10, o.frame || '#efeade'); f.box(o.win - 0.013, 1.12, o.win + 0.013, 1.70, 0.03, 0.055, o.frame || '#efeade', 0); f.box(o.win - 0.36, 1.40, o.win + 0.36, 1.425, 0.03, 0.055, o.frame || '#efeade', 0); }
    B.as(); return F;
  }
  /* a glasshouse: a brick foot, white glazing bars, a pitched glass roof with a crest, benches of plants inside. The
     sheets of glass go into G (a Builder for S.glass()). o: { foot, h, rise, seed, frame } */
  function glasshouse(B, G, x0, x1, z0, z1, o) {
    o = o || {}; var fh = o.foot || 0.6, H = o.h || 2.45, rise = o.rise || 1.0, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = o.frame || '#f3f1e8', F = faces(B, x0, x1, z0, z1), GF = faces(G, x0 + 0.05, x1 - 0.05, z0 + 0.05, z1 - 0.05), k, r = rng(o.seed || 1), step = WR.fine ? 0.62 : 1.6, sl = Math.sqrt(w * w / 4 + rise * rise);
    F.forEach(function (f, i) {
      var L = f.len; B.as('brick'); f.box(-0.0, 0, L, fh - 0.06, -0.22, 0, '#9a6248', 0); B.as('stone'); f.box(-0.04, fh - 0.06, L + 0.04, fh, -0.26, 0.04, '#c9c0ae'); B.as('paint'); f.box(0, H - 0.1, L, H, -0.11, 0.01, W);
      var n = Math.max(2, Math.round(L / step)); for (k = 0; k <= n; k++) { var u = Math.min(L - 0.03, Math.max(0.03, k * L / n)), m = k % 3 === 0 || k === n ? 0.035 : 0.016; f.box(u - m, fh, u + m, H - 0.08, -0.08, m > 0.02 ? 0 : -0.02, W, m > 0.02 ? null : 0); } f.box(0, fh + (H - fh) * 0.62, L, fh + (H - fh) * 0.62 + 0.03, -0.07, -0.015, W, 0);
      GF[i].quad(0, fh, GF[i].len, H - 0.08, 0, '#ffffff');
    });
    // the roof: bars from the eaves to the ridge, and the glass between
    var nr = Math.max(2, Math.round(d / step)); [-1, 1].forEach(function (s) {
      for (k = 0; k <= nr; k++) { var z = Math.min(z1 - 0.03, Math.max(z0 + 0.03, z0 + k * d / nr)), m = k % 3 === 0 || k === nr ? 0.032 : 0.014; B.as('paint').rod(cx + s * w / 2, H - 0.03, z, cx, H + rise, z, m, m, W, 4); } G.face([cx + s * w / 2, H, z0], [cx + s * w / 2, H, z1], [cx, H + rise, z1], [cx, H + rise, z0], s * rise, w / 2, 0, '#ffffff');
      B.rod(cx + s * w / 4, H + rise / 2, z0, cx + s * w / 4, H + rise / 2, z1, 0.016, 0.016, W, 4); });
    [z0, z1].forEach(function (z, i) { G.tri([x0, H, z], [x1, H, z], [cx, H + rise, z], 0, 0, i ? 1 : -1, '#ffffff'); if (WR.fine) for (k = 1; k < 6; k++) { var x = x0 + w * k / 6, h = H + rise * (1 - Math.abs(x - cx) / (w / 2)); B.rod(x, H, z, x, h, z, 0.014, 0.014, W, 4); } });
    B.box(cx, H + rise + 0.02, cz, 0.12, 0.08, d + 0.08, W); [z0, z1].forEach(function (z) { B.turn([[0.03, 0], [0.035, 0.08], [0.02, 0.12], [0.05, 0.2], [0.02, 0.28], [0, 0.36]], cx, H + rise + 0.05, z, W, 8); }); if (WR.fine) for (k = 0; k < Math.round(d / 0.3); k++) B.rod(cx, H + rise + 0.05, z0 + 0.15 + k * 0.3, cx, H + rise + 0.16, z0 + 0.15 + k * 0.3, 0.012, 0.002, W, 4);
    // a door in the end that faces -z
    var f0 = F[0], du = w / 2; f0.box(du - 0.5, fh - 0.55, du - 0.43, 2.1, -0.09, 0.02, W); f0.box(du + 0.43, fh - 0.55, du + 0.5, 2.1, -0.09, 0.02, W); f0.box(du - 0.5, 2.05, du + 0.5, 2.12, -0.09, 0.02, W); f0.box(du - 0.43, 0.05, du + 0.43, 0.75, -0.06, 0.012, W); f0.box(du - 0.02, 0.75, du + 0.02, 2.05, -0.06, 0, W, 0); B.as('metal'); f0.box(du + 0.32, 1.0, du + 0.36, 1.12, 0, 0.05, '#c9a94e'); B.as();
    // benches along both sides, set with pots, and bigger things growing in the middle
    [x0 + 0.75, x1 - 0.75].forEach(function (x, i) { B.as('timber').bar(x - 0.38, 0.80, z0 + 0.5, x + 0.38, 0.85, z1 - 0.5, '#a58a64').as(); for (k = 0; k < Math.floor((d - 1.2) / 0.55); k++) { if (r() < 0.22) continue; var pz = z0 + 0.85 + k * 0.55; if (WR.fine) pot(B, x + (r() - 0.5) * 0.3, pz, 0.42 + r() * 0.22, k + i, 0.85); else K.bush(B, x, 1.1, pz, 0.24, 0.26, 0.24, col('#4d8a3e')); } });
    for (k = 0; k < Math.floor(d / 1.5); k++) { var g = 0.55 + r() * 0.35; K.bush(B, cx + (r() - 0.5) * 0.5, 0.35 + g * 1.1, z0 + 1 + k * 1.5, g * 0.75, g * 1.2, g * 0.75, col(['#3f7d3a', '#5a9a45', '#2f6a3a', '#7fae4a'][k % 4]), { tile: k % 2 ? 'fern' : 'broad' }); }
  }

  // the stone above one arch of an arcade, between two pillars: from height ys, where the arch springs, up to yt; th thick, the pillars' radius r
  function arch(B, ax, az, bx, bz, ys, yt, th, r, color, surf) {
    var L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx, hw = L / 2 - r, rise = Math.min(hw, yt - ys - 0.10), n = WR.fine ? 12 : 6, k, A = []; function P(u, y, d) { return [ax + tx * u + nx * d, y, az + tz * u + nz * d]; }
    for (k = 0; k <= n; k++) { var t = k / n * PI; A.push([L / 2 - Math.cos(t) * hw, ys + Math.sin(t) * rise]); } B.as(surf || 'ashlar');
    [1, -1].forEach(function (s) { var d = s * th / 2; B.face(P(0, ys, d), P(r, ys, d), P(r, yt, d), P(0, yt, d), nx * s, 0, nz * s, color); B.face(P(L - r, ys, d), P(L, ys, d), P(L, yt, d), P(L - r, yt, d), nx * s, 0, nz * s, color); for (k = 0; k < n; k++) B.face(P(A[k][0], A[k][1], d), P(A[k + 1][0], A[k + 1][1], d), P(A[k + 1][0], yt, d), P(A[k][0], yt, d), nx * s, 0, nz * s, color); });
    var c = tone(color, 0.72); for (k = 0; k < n; k++) { var m = (k + 0.5) / n * PI; B.face(P(A[k][0], A[k][1], th / 2), P(A[k + 1][0], A[k + 1][1], th / 2), P(A[k + 1][0], A[k + 1][1], -th / 2), P(A[k][0], A[k][1], -th / 2), tx * Math.cos(m), -Math.sin(m) - 0.01, tz * Math.cos(m), c); }
    if (WR.fine) [1, -1].forEach(function (s) { B.as('stone').pipe(A.map(function (q) { return P(q[0], q[1] + 0.012, s * th / 2); }), 0.022, tone(color, 1.08), 5); }); B.as();
  }
  // battlements along a wall top from (ax, az) to (bx, bz), square to the garden: merlons `w` wide on a pitch near `pitch`, standing at height y, each with a sloped capstone. skip(x, z) leaves one out
  function battlements(B, ax, az, bx, bz, y, h, th, w, pitch, color, surf, skip) {
    var L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / pitch)), X = Math.abs(bx - ax) > Math.abs(bz - az), k; for (k = 0; k <= n; k++) { var u = w / 2 + (L - w) * k / n, x = ax + (bx - ax) * u / L, z = az + (bz - az) * u / L; if (skip && skip(x, z)) continue; var a = X ? w / 2 : th / 2, b = X ? th / 2 : w / 2; B.as(surf || 'ashlar').bar(x - a, y, z - b, x + a, y + h, z + b, tone(color, 0.9 + 0.2 * ((k * 5) % 7) / 7), 0).as('stone').bar(x - a - 0.04, y + h, z - b - 0.05, x + a + 0.04, y + h + 0.07, z + b + 0.05, tone(color, 1.12)).bar(x - (X ? a : a * 0.4), y + h + 0.07, z - (X ? b * 0.4 : b), x + (X ? a : a * 0.4), y + h + 0.11, z + (X ? b * 0.4 : b), tone(color, 1.05)); } B.as();
  }
  // a round tower: r across at the top and a battered foot, h high, with a corbelled crown of merlons, and a conical roof if `cone` is its height
  function tower(B, x, z, r, h, color, cone, surf) {
    var sg = WR.fine ? 32 : 14, k, n = Math.round(r * 5.2), P = []; for (k = 0; k <= 6; k++) P.push([r * 1.12 - r * 0.12 * Math.min(1, k / 1.5), h * k / 6]); P[0][0] = r * 1.16; B.as(surf || 'ashlar').turn([[0, 0]].concat(P), x, 0, z, color, sg).as('stone').turn([[r, -0.42], [r + 0.05, -0.36], [r + 0.05, -0.30], [r + 0.12, -0.18], [r + 0.16, -0.12], [r + 0.16, 0], [r - 0.2, 0], [0, 0]], x, h, z, tone(color, 0.92), sg);
    for (k = 0; k < n; k++) { var a = k / n * 6.2832, g = new THREE.BoxGeometry(0.34, 0.62, r * 0.52), m = new THREE.Matrix4().makeRotationY(-a).setPosition(x + Math.cos(a) * (r - 0.02), h + 0.31, z + Math.sin(a) * (r - 0.02)); B.as(surf || 'ashlar').geo(g, m, tone(color, 0.92 + 0.18 * (k % 3) / 2)); g.dispose(); }
    if (cone) { B.as('slate').turn([[r - 0.16, 0], [r * 0.70, cone * 0.22], [r * 0.36, cone * 0.60], [0.05, cone]], x, h + 0.1, z, '#4f545b', sg).as('metal').turn([[0.06, 0], [0.09, 0.05], [0.05, 0.1], [0.03, 0.2], [0.07, 0.27], [0.03, 0.34], [0.014, 0.9], [0, 0.92]], x, h + 0.06 + cone, z, IRON, 9); } B.as();
  }
  // a narrow window to shoot arrows from, on a face: a slit in a stone frame
  function loop(B, F, u, y, h) { B.as('stone'); F.box(u - 0.16, y - 0.08, u + 0.16, y + h + 0.08, 0, 0.035, '#8d877b'); B.as('paint'); F.box(u - 0.035, y, u + 0.035, y + h, 0.03, 0.04, '#0c0b0a', 0); F.box(u - 0.10, y + h * 0.5 - 0.035, u + 0.10, y + h * 0.5 + 0.035, 0.03, 0.04, '#0c0b0a', 0); B.as(); }

  /* ---------- vegetable beds and garden things ---------- */
  // a raised bed [x0, x1, z0, z1] of boards, h high, full of soil. grow(x, z, k, y): what stands in it, k from 0 to n - 1 along it
  function bed(B, b, h, n, grow) {
    var x0 = b[0], x1 = b[1], z0 = b[2], z1 = b[3], r = rng(Math.round(x0 * 17 + z0 * 31) + 400), rows = h > 0.4 ? 2 : 1, k, q, H = h / rows, c = '#8a6440', y = h - 0.05, SX = WR.fine ? 5 : 2, SZ = WR.fine ? Math.round((z1 - z0) * 3) : 3, i, j; B.as('timber');
    for (q = 0; q < rows; q++) { var a = q * H + 0.004, e = (q + 1) * H - 0.004; [[x0, z0, x0 + 0.055, z1], [x1 - 0.055, z0, x1, z1], [x0 + 0.055, z0, x1 - 0.055, z0 + 0.055], [x0 + 0.055, z1 - 0.055, x1 - 0.055, z1]].forEach(function (w) { B.bar(w[0], a, w[1], w[2], e, w[3], tone(c, 0.75 + 0.45 * r())); }); }
    [[x0 + 0.1, z0 + 0.1], [x1 - 0.1, z0 + 0.1], [x0 + 0.1, z1 - 0.1], [x1 - 0.1, z1 - 0.1]].forEach(function (w) { B.bar(w[0] - 0.045, 0, w[1] - 0.045, w[0] + 0.045, h + 0.03, w[1] + 0.045, '#6f4d30'); });
    // the soil: heaped a little, with lumps
    function at(i2, j2) { var u = i2 / SX, v = j2 / SZ, x = x0 + 0.05 + u * (x1 - x0 - 0.1), z = z0 + 0.05 + v * (z1 - z0 - 0.1); return [x, y + 0.07 * Math.sin(u * PI) * Math.sin(Math.min(1, v * (z1 - z0)) * PI / 2) + 0.018 * Math.sin(x * 17 + z * 11) * Math.sin(z * 13), z]; } B.as('soil'); for (i = 0; i < SX; i++) for (j = 0; j < SZ; j++) { var A = at(i, j), C = at(i + 1, j), D = at(i + 1, j + 1), E = at(i, j + 1); B.face(A, C, D, E, (A[1] - C[1]) * 2.5, 1, (A[1] - E[1]) * 2.5, '#5a3f2a'); } B.as();
    for (k = 0; k < n; k++) grow((x0 + x1) / 2, z0 + 0.55 + k * (z1 - z0 - 1.1) / Math.max(1, n - 1), k, y + 0.04, r);
  }
  // a barrel or a water butt: staves and hoops, or ribbed plastic (`plain`), with a lid
  function barrel(B, x, z, r, h, color, plain) {
    var k, n = WR.fine ? 16 : 8; if (plain) { var P = [[0, 0], [r * 0.92, 0]]; for (k = 0; k <= 5; k++) { P.push([r * (0.95 + 0.05 * Math.sin(k / 5 * PI)), h * (0.06 + 0.86 * k / 5)]); if (k < 5) P.push([r * 1.03, h * (0.06 + 0.86 * (k + 0.42) / 5)], [r * 1.03, h * (0.06 + 0.86 * (k + 0.58) / 5)]); } P.push([r * 1.05, h * 0.95], [r * 1.05, h], [r * 0.96, h + 0.03], [0, h + 0.05]); B.as('paint').turn(P, x, 0, z, color, WR.fine ? 24 : 10).as('metal').rod(x, h * 0.16, z - r, x, h * 0.16, z - r - 0.10, 0.018, 0.018, '#b9963c', 6).as(); return; }
    B.as('timber'); for (k = 0; k < n; k++) { var a = k / n * 6.2832, b = (k + 0.94) / n * 6.2832, c = tone(color, 0.76 + 0.4 * ((k * 7) % 5) / 5), prev = null; [0, 0.25, 0.5, 0.75, 1].forEach(function (t) { var q = r * (0.86 + 0.14 * Math.sin(t * PI)), cur = [[x + Math.cos(a) * q, h * t, z + Math.sin(a) * q], [x + Math.cos(b) * q, h * t, z + Math.sin(b) * q]]; if (prev) B.face(prev[0], prev[1], cur[1], cur[0], Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2), c, [[k * 0.2, h * (t - 0.25)], [k * 0.2 + 0.12, h * (t - 0.25)], [k * 0.2 + 0.12, h * t], [k * 0.2, h * t]]); prev = cur; }); }
    B.disc(x, h - 0.03, z, 0, 1, 0, r * 0.87, 0.02, tone(color, 0.8), n).as('metal'); [0.12, 0.36, 0.66, 0.9].forEach(function (t) { var q = r * (0.875 + 0.14 * Math.sin(t * PI)); B.turn([[q - 0.02, -0.018], [q, -0.018], [q, 0.018], [q - 0.02, 0.018]], x, h * t, z, IRON, n); }); B.as();
  }
  // a wooden pail with a rope handle
  function pail(B, x, y, z, r, h) { var c = '#8a6a46', k; B.as('timber').turn([[0, 0.02], [r * 0.82, 0.02], [r * 0.82, 0], [r, h], [r * 0.88, h], [r * 0.72, 0.05], [0, 0.05]], x, y, z, c, 14).as('metal'); [0.2, 0.75].forEach(function (t) { var q = r * (0.82 + 0.18 * t) + 0.004; B.turn([[q - 0.008, -0.014], [q + 0.004, -0.014], [q + 0.004, 0.014], [q - 0.008, 0.014]], x, y + h * t, z, IRON, 14); }); var P = []; for (k = 0; k <= 6; k++) { var a = k / 6 * PI; P.push([x + Math.cos(a) * r * 0.96, y + h - 0.02 + Math.sin(a) * 0.17, z]); } B.pipe(P, 0.008, IRON, 5).as(); }
  // a two-wheeled cart over [x0, x1, z0, z1], long in x, tipped level, with pumpkins in it
  function cart(B, C) {
    var x0 = C[0], x1 = C[1], z0 = C[2], z1 = C[3], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = '#8a6a46', d = '#5e452e', k, q, R = 0.56, hz = (z1 - z0) / 2 - 0.02; B.as('timber');
    for (k = 0; k < 6; k++) B.bar(x0 + 0.25, 0.72, z0 + 0.16 + k * (z1 - z0 - 0.32) / 6 + 0.004, x1 - 0.05, 0.76, z0 + 0.16 + (k + 1) * (z1 - z0 - 0.32) / 6 - 0.004, tone(w, 0.75 + 0.4 * ((k * 5) % 7) / 7)); [z0 + 0.16, z1 - 0.20].forEach(function (z) { for (q = 0; q < 3; q++) B.bar(x0 + 0.22, 0.79 + q * 0.14, z, x1, 0.915 + q * 0.14, z + 0.04, tone(w, 0.8 + 0.12 * q)); [0.3, 1.2, 2.2].forEach(function (u) { B.bar(x0 + u, 0.66, z - 0.03, x0 + u + 0.07, 1.24, z + 0.07, d); }); }); [x0 + 0.22, x1 - 0.04].forEach(function (x) { for (q = 0; q < 3; q++) B.bar(x, 0.79 + q * 0.14, z0 + 0.2, x + 0.04, 0.915 + q * 0.14, z1 - 0.2, tone(w, 0.92 - 0.1 * q)); });
    B.bar(cx - 0.05, 0.52, z0 + 0.1, cx + 0.05, 0.62, z1 - 0.1, d); [z0 + 0.3, z1 - 0.38].forEach(function (z) { B.bar(x0 - 0.0, 0.63, z, x1, 0.72, z + 0.08, d); B.rod(x0 + 0.1, 0.68, z + 0.04, x0 - 0.0, 0.62, z + 0.04, 0.035, 0.03, d, 6); }); B.bar(x0 + 0.35, 0, cz - 0.04, x0 + 0.43, 0.66, cz + 0.04, d);
    [-1, 1].forEach(function (s) { var z = cz + s * (hz - 0.03), m = new THREE.Matrix4().makeRotationX(PI / 2).setPosition(cx, R, z), n = WR.fine ? 24 : 12; B.as('timber').turn([[R - 0.10, -0.035], [R - 0.012, -0.035], [R - 0.012, 0.035], [R - 0.10, 0.035], [R - 0.10, -0.035]], 0, 0, 0, d, n, m).as('metal').turn([[R - 0.012, -0.032], [R, -0.032], [R, 0.032], [R - 0.012, 0.032]], 0, 0, 0, IRON, n, m).as('timber').turn([[0, -0.09], [0.06, -0.09], [0.09, -0.05], [0.09, 0.05], [0.06, 0.09], [0, 0.09]], 0, 0, 0, d, 12, m); for (k = 0; k < 10; k++) { var a = k / 10 * 6.2832 + 0.2; B.rod(cx + Math.cos(a) * 0.07, R + Math.sin(a) * 0.07, z, cx + Math.cos(a) * (R - 0.08), R + Math.sin(a) * (R - 0.08), z, 0.022, 0.018, w, 6); } });
    B.as(); [[-0.55, -0.12, 0.34, '#d9772a'], [0.18, 0.14, 0.30, '#e69a3a'], [0.72, -0.16, 0.27, '#d9772a'], [-0.95, 0.24, 0.22, '#c8662a'], [-0.18, -0.3, 0.2, '#e08a32']].forEach(function (p, i) { K.pumpkin(B, cx + p[0], 0.76, cz + p[1], p[2], p[3], 30 + i); });
  }
  // a round straw bale standing on end, tied with twine
  function bale(B, x, z, r, h, color) { var P = [[0, 0], [r * 0.93, 0], [r, 0.07]], k; for (k = 1; k < 6; k++) P.push([r * (1 + 0.012 * (k % 2)), h * k / 6]); P.push([r, h - 0.07], [r * 0.93, h], [r * 0.5, h + 0.015], [0, h + 0.02]); B.as('straw').turn(P, x, 0, z, color, WR.fine ? 30 : 12).as('cloth'); [0.22, 0.5, 0.78].forEach(function (t) { B.turn([[r + 0.005, -0.01], [r + 0.02, 0], [r + 0.005, 0.01]], x, h * t, z, '#b9582f', WR.fine ? 30 : 12); }); B.as(); if (B.leaf) { var g = rng(Math.round(x * 9 + z * 5) + 60); for (k = 0; k < (WR.fine ? 26 : 8); k++) { var a = g() * 6.283; B.leaf.card(x + Math.cos(a) * r * (1 + g() * 0.25), 0, z + Math.sin(a) * r * (1 + g() * 0.25), 0, 1, 0, 0.16 + g() * 0.14, tone(color, 0.8 + 0.5 * g()), 'grass', g, true); } } }

  /* ---------- water ---------- */
  var WATER = null; function water() { return WATER || (WATER = S.water()); }
  function pool(scene, x, y, z, r) { var m = new THREE.Mesh(new THREE.CircleGeometry(r, 36), water()); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; }
  // still water in a rectangle
  function sheet(scene, x0, x1, z0, z1, y) { var m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), water()); m.rotation.x = -PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); return m; }
  // a round fountain: a moulded basin of radius R, a bowl on a stem, and water running over its lip
  function fountain(B, scene, x, z, R, color) {
    var c = color || STONE, sg = WR.fine ? 40 : 20, h = 0.52, k; B.as('stone').turn([[R + 0.14, 0], [R + 0.14, 0.09], [R + 0.07, 0.12], [R + 0.03, 0.40], [R + 0.10, 0.45], [R + 0.13, 0.50], [R + 0.13, h + 0.05], [R + 0.09, h + 0.08], [R - 0.09, h + 0.08], [R - 0.13, h + 0.05], [R - 0.15, 0.20], [0, 0.20]], x, 0, z, c, sg);
    B.turn([[0.42, 0.2], [0.42, 0.28], [0.30, 0.34], [0.20, 0.46], [0.16, 0.62], [0.17, 0.86], [0.24, 0.92], [0.17, 1.0], [0.14, 1.12], [0.20, 1.24], [0.46, 1.36], [0.80, 1.46], [0.88, 1.52], [0.88, 1.56], [0.80, 1.57], [0.72, 1.50], [0.12, 1.42], [0.10, 1.62], [0.16, 1.70], [0.20, 1.80], [0.15, 1.92], [0.05, 2.0], [0, 2.02]], x, 0, z, tone(c, 0.95), WR.fine ? 30 : 14).as();
    pool(scene, x, h - 0.05, z, R - 0.12); pool(scene, x, 1.535, z, 0.76);
    // thin falls from the bowl's lip
    var W = new K.Builder(), n = WR.fine ? 14 : 7; W.as('paint'); for (k = 0; k < n; k++) { var a = k / n * 6.283 + 0.2, q = [0.88, 0.95, 0.99, 1.02].map(function (u, i) { return [x + Math.cos(a) * u, [1.55, 1.42, 1.0, h - 0.04][i], z + Math.sin(a) * u]; }); W.pipe(q, 0.011, '#ffffff', 4); } var m = W.mesh(S.glass()); scene.add(m);
  }
  // a round pond edged with separate stones, with lilies and rushes
  function pond(B, scene, x, z, R, o) {
    o = o || {}; var c = o.color || '#aaa292', r = rng(o.seed || 21), n = Math.round(R * 6.283 / (WR.fine ? 0.62 : 1.3)), k; B.as('stone').turn([[R + 0.05, 0], [R + 0.02, 0.22], [R - 0.12, 0.22], [R - 0.16, 0.05], [0, 0.05]], x, 0, z, tone(c, 0.7), WR.fine ? 40 : 20);
    for (k = 0; k < n; k++) { var a0 = (k + 0.015) / n * 6.283, a1 = (k + 0.985) / n * 6.283, h = 0.335 + r() * 0.02, ri = R - 0.16 - r() * 0.04, ro = R + 0.10 + r() * 0.04, cc = tone(c, 0.78 + 0.42 * r()), P = function (a, q, y) { return [x + Math.cos(a) * q, y, z + Math.sin(a) * q]; }, m = (a0 + a1) / 2, cm = Math.cos(m), sm = Math.sin(m), e = 0.018;
      B.face(P(a0, ri + e, h), P(a1, ri + e, h), P(a1, ro - e, h), P(a0, ro - e, h), 0, 1, 0, cc); B.face(P(a0, ro - e, h), P(a1, ro - e, h), P(a1, ro, h - e), P(a0, ro, h - e), cm, 1, sm, tone(cc, 1.12)); B.face(P(a0, ro, h - e), P(a1, ro, h - e), P(a1, ro, 0.2), P(a0, ro, 0.2), cm, 0, sm, cc); B.face(P(a0, ri + e, h), P(a1, ri + e, h), P(a1, ri, h - e), P(a0, ri, h - e), -cm, 1, -sm, tone(cc, 1.12)); B.face(P(a0, ri, h - e), P(a1, ri, h - e), P(a1, ri, 0.2), P(a0, ri, 0.2), -cm, 0, -sm, tone(cc, 0.8)); [a0, a1].forEach(function (a, i) { B.face(P(a, ri, 0.2), P(a, ro, 0.2), P(a, ro, h - e), P(a, ri, h - e), i ? -Math.sin(a) : Math.sin(a), 0, i ? Math.cos(a) : -Math.cos(a), tone(cc, 0.5)); }); }
    B.as(); pool(scene, x, 0.25, z, R - 0.1); K.lilies(B, x, 0.25, z, R - 0.75, o.lilies == null ? 14 : o.lilies, (o.seed || 21) + 3);
    for (k = 0; k < (o.rushes == null ? 4 : o.rushes); k++) { var g = 0.7 + k * 1.9 + r() * 0.5; for (var q = 0; q < 3; q++) K.rushes(B, x + Math.cos(g + q * 0.12) * (R - 0.32), z + Math.sin(g + q * 0.12) * (R - 0.32), 0.75 + r() * 0.5, r, 0.2); }
  }

  /* ---------- gates, chutes and bins ---------- */
  // one half of a garden gate, hung at x = 0 and reaching 1.46 m to `-side`: upright pales with a dipping top. from: where it starts (the face of a pier)
  function gateLeaf(side, color, from) {
    var b = new K.Builder(), c = color || '#3f6b52', d = tone(c, 0.72), k, n = 9, u0 = from || 0, w = 1.46 - u0; if (u0 > 0.2) n = 7; function X(u) { return -side * (u0 + u); } b.as('timber');
    b.bar(X(0.02), 0.08, -0.045, X(0.12), 1.98, 0.045, d).bar(X(w - 0.10), 0.08, -0.045, X(w), 1.62, 0.045, d); [0.32, 1.32].forEach(function (y) { b.bar(X(0.12), y, -0.02, X(w - 0.10), y + 0.11, 0.05, d); }); b.rod(X(0.13), 1.34, 0.03, X(w - 0.11), 0.42, 0.03, 0.04, 0.04, d, 4);
    var q = (w - 0.23) / n; for (k = 0; k < n; k++) { var u = 0.13 + k * q, t = 1.92 - 0.36 * Math.sin((k + 0.5) / n * 1.57); b.bar(X(u), 0.12, -0.045, X(u + q - 0.02), t, -0.018, tone(c, 0.84 + 0.32 * ((k * 5) % 7) / 7)); b.box(X(u + q / 2 - 0.01), t + 0.012, -0.032, q * 0.6, 0.03, 0.027, tone(c, 1.05), 0, 0); }
    b.as('metal'); [0.375, 1.375].forEach(function (y) { b.bar(X(0.0), y - 0.022, -0.062, X(w * 0.42), y + 0.022, -0.045, IRON).bar(X(0.0), y - 0.022, 0.05, X(w * 0.36), y + 0.022, 0.064, IRON); b.rod(X(0), y - 0.06, 0, X(0), y + 0.06, 0, 0.028, 0.028, IRON, 8); }); if (side > 0) { b.bar(X(w - 0.23), 1.05, -0.07, X(w + 0.03), 1.08, -0.05, IRON); b.turn([[0.05, 0], [0.05, 0.012], [0, 0.012]], 0, 0, 0, IRON, 10, new THREE.Matrix4().makeRotationX(-PI / 2).setPosition(X(w - 0.05), 0.95, -0.05)); }
    b.as('timber').ball(X(0.07), 2.03, 0, 0.06, 0.07, 0.06, d, 9); return b;
  }
  // an iron arch over a gate that its sign hangs from. y: the height it springs from; top: how high the walls beside it are (it stands on its own posts where they are low)
  function overthrow(y, top) {
    var b = new K.Builder().as('metal'), k, P = [], Q2 = []; for (k = 0; k <= 10; k++) { var u = -1 + k / 5, h = Math.sqrt(1 - u * u * 0.96); P.push([u * 1.66, y - 0.25 + h * 0.95, 0]); Q2.push([u * 1.52, y - 0.35 + h * 0.80, 0]); } b.pipe(P, 0.022, IRON, 6); b.pipe(Q2, 0.015, IRON, 5);
    if (WR.fine) [-1, 1].forEach(function (s) { [0.35, 0.85, 1.25].forEach(function (x, i) { var t = [], R = 0.12 - i * 0.02, j; for (j = 0; j <= 9; j++) { var a = j / 9 * 5.2 + 0.6, q = R * (1 - j * 0.075); t.push([s * (x + Math.cos(a) * q), y + 0.51 - x * x * 0.36 + Math.sin(a) * q - 0.02, 0]); } b.pipe(t, 0.009, IRON, 4); }); });
    if (top < 2.4) [-1.62, 1.62].forEach(function (x) { b.rod(x, top > 0.5 ? top + 0.1 : 0, 0, x, y + 0.02, 0, 0.036, 0.03, IRON, 8).ball(x, y + 0.05, 0, 0.05, 0.05, 0.05, IRON, 8); });
    [-0.85, 0.85].forEach(function (x) { b.rod(x, 3.28, 0, x, Math.max(3.32, y + 0.42), 0, 0.009, 0.009, IRON, 5); }); return b;
  }
  // a mulch chute: a dark pit under an iron grate, in a yellow kerb. hh: half its width
  function chute(B, x, z, hh) {
    var k, n = WR.fine ? 11 : 7; B.as('paint').box(x, 0.004, z, hh * 2, 0.008, hh * 2, '#0d0b09', 0, 0); B.as('metal'); for (k = 0; k < n; k++) B.box(x - hh + (k + 0.5) * hh * 2 / n, 0.022, z, 0.045, 0.028, hh * 2, '#5a5c5e'); [-0.33, 0.33].forEach(function (u) { B.box(x, 0.016, z + u * hh * 2, hh * 2, 0.02, 0.05, '#4a4c4e'); });
    B.as('stone'); [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (s) { B.box(x + s[0] * (hh + 0.07), 0.018, z + s[1] * (hh + 0.07), s[0] ? 0.14 : hh * 2 + 0.28, 0.036, s[0] ? hh * 2 + 0.28 : 0.14, '#e3b32c'); }); B.as('paint'); if (WR.fine) [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (s) { for (k = 0; k < 4; k++) { var u = -hh + (k + 0.5) * hh / 2; B.box(x + (s[0] ? s[0] * (hh + 0.07) : u), 0.0365, z + (s[1] ? s[1] * (hh + 0.07) : u), s[0] ? 0.13 : 0.16, 0.004, s[0] ? 0.16 : 0.13, '#3a3326', 0, 0); } }); B.as();
  }
  // a compost bin with a flag. Returns its heap, a group that grows as it fills
  function bin(B, x, z) {
    var k, q, c = '#a67544', r = rng(Math.round(x * 13 + z * 29) + 3); B.as('soil').box(x, 0.12, z, 1.22, 0.24, 1.22, '#4a3524', 0, 0).as('timber');
    for (q = 0; q < 6; q++) { var y = 0.13 + q * 0.18, a = tone(c, 0.72 + 0.5 * r()), b = tone(c, 0.72 + 0.5 * r()); B.box(x - 0.665, y, z, 0.035, 0.135, 1.3, a).box(x + 0.665, y, z, 0.035, 0.135, 1.3, b); if (q < 5) B.box(x, y, z - 0.665, 1.3, 0.135, 0.035, tone(b, 1.1)); B.box(x, y, z + 0.665, 1.3, 0.135, 0.035, tone(a, 1.1)); }
    [[-0.66, -0.66], [0.66, -0.66], [-0.66, 0.66], [0.66, 0.66]].forEach(function (s) { B.box(x + s[0], 0.61, z + s[1], 0.11, 1.22, 0.11, '#77522f').box(x + s[0], 1.235, z + s[1], 0.14, 0.035, 0.14, '#8a6238'); });
    B.rod(x + 0.66, 1.2, z + 0.66, x + 0.66, 2.72, z + 0.66, 0.024, 0.018, '#c9a678', 7).as('paint').ball(x + 0.66, 2.74, z + 0.66, 0.036, 0.036, 0.036, '#e3b32c', 7);
    // a small pennant, stirred by a breeze
    B.as('cloth'); var P = [], n = WR.fine ? 6 : 2; for (k = 0; k <= n; k++) { var u = k / n, w = 0.05 * Math.sin(u * 7) * u, d = 0.62 * u; P.push([x + 0.68 + d * 0.707 + w, z + 0.64 - d * 0.707 + w, 2.66 - 0.17 * u - 0.03 * u * u, 2.30 + 0.17 * u - 0.03 * u * u]); } for (k = 0; k < n; k++) { var A = P[k], C = P[k + 1]; [1, -1].forEach(function (s) { B.face([A[0], A[3], A[1]], [C[0], C[3], C[1]], [C[0], C[2], C[1]], [A[0], A[2], A[1]], s, 0, s, k % 2 ? '#e2572f' : '#d84d28'); }); } B.as();
    return heap(r);
  }
  // a heap of gathered leaves about 0.55 across: a group, so that it can grow
  function heap(r) {
    var k, g = new THREE.Group(), core = new K.Builder(), lv = new K.Builder(), cols = ['#a8672b', '#c8822c', '#b8552a', '#d3a03c', '#8a4a26'].map(col); core.as('soil').ball(0, -0.05, 0, 0.54, 0.44, 0.54, '#6b4526', 12); g.add(core.mesh());
    for (k = 0; k < (WR.fine ? 150 : 40); k++) { var h = 0.12 + 0.88 * r(), t = r() * 6.283, s2 = Math.sqrt(1 - h * h); lv.card(Math.cos(t) * s2 * 0.58, h * 0.47 - 0.05, Math.sin(t) * s2 * 0.58, Math.cos(t) * s2, h + 0.3, Math.sin(t) * s2, (WR.fine ? 0.26 : 0.42) * (0.8 + 0.5 * r()), tone(cols[(r() * 5) | 0], 0.7 + 0.6 * r()), r() < 0.5 ? 'broad' : 'twig', r, false, 0.8); } g.add(lv.mesh(LV || (LV = S.leaves({ sway: 0 })))); return g;
  }
  var LV = null, NM = null;
  /* a catching net on a frame, 2 hh long, across x or (along) z: two staked posts, a rail, and mesh that bellies with what
     it holds. Returns { panel, heap }; the heap starts empty */
  function net(B, scene, x, z, hh, along) {
    function P(u, y, d) { return along ? [x + d, y, z + u] : [x + u, y, z + d]; } var fine = WR.fine, k, e = hh + 0.07, nu = fine ? 14 : 4, nv = fine ? 6 : 2;
    [-e, e].forEach(function (u) { var a = P(u, 0, 0), b = P(u * 1.12, 0.02, 0.42), c = P(u, 0.86, 0.01); B.as('timber').turn([[0, 0], [0.055, 0], [0.048, 1.12], [0.03, 1.18], [0, 1.19]], a[0], 0, a[2], '#83694a', fine ? 9 : 5).rod(b[0], b[1], b[2], c[0], c[1], c[2], 0.02, 0.02, '#74593c', 5); });
    var t0 = P(-e, 1.09, 0), t1 = P(e, 1.09, 0); B.rod(t0[0], 1.09, t0[2], t1[0], 1.09, t1[2], 0.028, 0.028, '#8f7452', fine ? 8 : 5).as('cloth'); if (fine) for (k = 0; k < 9; k++) { var q = P(-hh + (k + 0.5) * hh / 4.5, 1.09, 0); B.disc(q[0], q[1], q[2], along ? 0 : 1, 0, along ? 1 : 0, 0.034, 0.03, '#d9cfae', 9); } B.as();
    var g = new THREE.PlaneGeometry(hh * 2, 1.04, nu, nv), A = g.attributes.position, uv = g.attributes.uv; for (k = 0; k < A.count; k++) { var u = A.getX(k) / hh, v = A.getY(k) / 1.04 + 0.5; A.setZ(k, 0.20 * (1 - u * u) * Math.sin(Math.min(1, (1 - v) * 1.15) * PI * 0.62)); uv.setXY(k, (u + 1) * hh / 0.13, v * 8); } g.computeVertexNormals();
    if (!NM) { var cv = K.canvas(64, function (c, n) { c.clearRect(0, 0, n, n); c.strokeStyle = '#efe6cc'; c.lineWidth = 5; c.beginPath(); [[0, 0, n, n], [n, 0, 0, n]].forEach(function (l) { c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); }); c.stroke(); c.fillStyle = '#fff8e4'; [[0, 0], [n, 0], [0, n], [n, n], [n / 2, n / 2]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 6, 0, 7); c.fill(); }); }), tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; tx.encoding = THREE.sRGBEncoding; NM = new THREE.MeshLambertMaterial({ map: tx, color: K.lin('#d8cfb2'), transparent: true, side: THREE.DoubleSide, depthWrite: false }); }
    var m = new THREE.Mesh(g, NM); m.position.set(x, 0.55, z); if (along) m.rotation.y = PI / 2; scene.add(m); var h = heap(rng(Math.round(x * 7 + z * 3) + 9)); h.position.set(x, 0.04, z); h.visible = false; scene.add(h); return { panel: m, heap: h };
  }

  var add = { heap: heap, net: net, face: face, faces: faces, roof: roof, chimney: chimney, quoins: quoins, house: house, pot: pot, lantern: lantern, lampPost: lampPost, walls: walls, pier: pier, bench: bench, shed: shed, glasshouse: glasshouse, waterMat: water, pool: pool, sheet: sheet, arch: arch, battlements: battlements, tower: tower, loop: loop, lean: lean, bed: bed, barrel: barrel, pail: pail, cart: cart, bale: bale, fountain: fountain, pond: pond, gateLeaf: gateLeaf, overthrow: overthrow, chute: chute, bin: bin, IRON: IRON, STONE: STONE };
  for (var nm in add) K[nm] = add[nm];
})();
