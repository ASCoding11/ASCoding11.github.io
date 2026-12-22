/*
 * Wet Paint: the museum's furniture (WP.dress). js/world.js calls this once; it stands every bench, plinth, statue,
 * display case, counter and crate in its room, hangs the pictures, and marks the floor each thing stands on as
 * blocked, so the player walks round it. Everything is made in code with js/kit.js; nothing is a model file and
 * nothing is copied from a real museum or another game.
 *
 * HOW A ROOM IS WRITTEN: room('hall') picks the room's kit; at(x, z, turn, thing) stands a thing with its middle at
 * (x, z) in the museum's metres (turn 0 faces south, PI / 2 east, PI north); foot(x, z, w, d) and D(x, z, r) block the
 * floor under it. H('id', along, height, side) hangs a work from js/art.js: side is n, s, w or e, and `along` is an x
 * on a north or south wall, a z on the others. A label goes to the right of its picture as you face it, so leave
 * 26 cm there. wallAt(along, side, fn) draws on a wall: x to the right, y up, z out of it. Things hanging from the
 * ceiling (pendant, tube, chandelier, beam) start above 2.1 m, where the camera ignores them.
 * FOR THE CROWD (js/crowd.js): benches and sofas note their own seats; look(x, z, r) marks something worth stopping at (r:
 * how far its edge is from its middle) and stand(x, z, turn) a place to wait, facing `turn`. They only make notes.
 * Keep 1.25 m clear between things where people should pass, and doorways empty: WP.MAP.check() reports the rest.
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, PI = Math.PI, TAU = PI * 2;
  // furniture colours, named once
  var P = {
    wood: '#a8794f', woodDark: '#6b4a34', woodLight: '#caa06e', walnut: '#5b3f2c', brass: '#c79a3a', brassDark: '#8a6a22',
    metal: '#8e9499', metalDark: '#555b62', metalLight: '#c5cace', white: '#f1ede4', black: '#2c2730', felt: '#3f5a52',
    marble: '#ece6d8', marbleGrey: '#bfc3c1', bronze: '#6e5a40', verdigris: '#5d7a6a', stone: '#cfc6b2', stoneDark: '#a39a86', terracotta: '#c06a3e', clay: '#d9a070', glaze: '#3a2f33',
    leaf: '#5f8f5a', leafDark: '#467048', leafLight: '#86ad6c', pot: '#b8674a', potGrey: '#7a8a8c', soil: '#4a3a30', hedge: '#5a8256',
    glass: '#cfe6ea', velvet: '#5a2f52', cushion: '#3f6f6a', cushionWarm: '#a0705a', leather: '#6a4a3a', rope: '#2f4a5a', rug: '#3f6f6a', rugEdge: '#d9b566', rugWarm: '#8a4a4a',
    paper: '#f3ecdc', card: '#d8c9a6', crate: '#c9a36c', crateDark: '#9a7848', warn: '#e9c342', van: '#eef0ee', tyre: '#2c2a2e', screen: '#1c2a2c', teal: '#3f8a84', coral: '#e2735a', cobalt: '#3d5a98', mustard: '#dba93a',
    gold: '#e2bd5a', water: '#9cc8dc', sheet: '#e9e6dc', coffee: '#4a3024', cream: '#f4ecd8', sage: '#9fb08a', kitchen: '#7f9a94', steel: '#b6bcc0',
    coats: ['#4f6a7a', '#8a6a4a', '#5a4a6a', '#c9a76a', '#3f5a48', '#7a4f5a', '#2f3a4a', '#b9b2a2'],
    books: ['#7a3f3a', '#3f5a6a', '#c9a23a', '#4f6a4a', '#5a4a6a', '#b9b2a2', '#8a5a3a', '#2f3a4a'],
    goods: ['#e2735a', '#3f8a84', '#dba93a', '#3d5a98', '#eeb9a8', '#9fb08a', '#f1ede4'],
    gems: ['#6fc0d0', '#e0a0c0', '#9ad08a', '#e9c46a', '#b9a0e0', '#f1ede4']
  };

  WP.dress = function (ctx) {
    var G = null, K = null, R = ctx.rng(777), Fig = WP.Figure, MAP = WP.MAP, here = '', top = 3;
    function room(id) { here = id; K = ctx.kit(id); G = ctx.glass(id); K.line = 1; top = MAP.room[id] ? MAP.room[id].h : 6; }
    function H(id, u, y, side, opt) { ctx.hang(here, id, u, y, side, opt); }
    function stick(id, u, y, side, out) { ctx.sticker(here, id, u, y, side, out); }
    function wallAt(u, side, fn) { ctx.onWall(here, u, side, fn); }
    function at(x, z, ry, fn) { K.push(x, 0, z, ry || 0); G.push(x, 0, z, ry || 0); fn(); K.pop(); G.pop(); }
    function foot(x, z, w, d) { ctx.block(x - w / 2, z - d / 2, x + w / 2, z + d / 2); }
    function D(x, z, r) { ctx.disc(x, z, r); }
    function pick(a) { return a[Math.floor(R() * a.length)]; }
    function thin(w, fn) { var was = K.line; K.line = w; fn(); K.line = was; }
    function world(x, y, z) { var v = new THREE.Vector3(x, y, z); if (K.m) v.applyMatrix4(K.m); return [v.x, v.y, v.z]; }

    // notes for the crowd: a seat (in the furniture's own directions, z out of its front), a thing to look at, a place to wait
    function seat(x, z) { var p = world(x, 0, z), q = world(x, 0, z + 1); MAP.seats.push({ x: p[0], z: p[2], a: Math.atan2(q[0] - p[0], q[2] - p[2]), room: here }); }
    function look(x, z, r) { MAP.looks.push({ x: x, z: z, r: r, room: here }); }
    function stand(x, z, a) { MAP.stands.push({ x: x, z: z, a: a, room: here }); }

    // ---------------------------------------------------------------- the furniture
    function bench(len, col) { seat(-len / 4, 0); seat(len / 4, 0); K.rbox(0, 0.36, 0, len, 0.1, 0.46, 0.03, col || P.wood); K.box(-len / 2 + 0.18, 0, 0, 0.1, 0.36, 0.36, P.woodDark); K.box(len / 2 - 0.18, 0, 0, 0.1, 0.36, 0.36, P.woodDark); }
    function padBench(len, col) {
      seat(-len / 4, 0); seat(len / 4, 0);
      K.box(0, 0.1, 0, len, 0.2, 0.54, P.walnut); K.rbox(0, 0.3, 0, len - 0.02, 0.16, 0.52, 0.05, col || P.cushion); thin(0.4, function () { for (var x = -len / 2 + 0.3; x < len / 2 - 0.2; x += 0.3) { K.ball(x, 0.462, 0.1, 0.016, 0.008, 0.016, P.brass, 6); K.ball(x, 0.462, -0.1, 0.016, 0.008, 0.016, P.brass, 6); } });
      [-1, 1].forEach(function (s) { K.box(s * (len / 2 - 0.1), 0, 0.2, 0.07, 0.1, 0.07, P.brass); K.box(s * (len / 2 - 0.1), 0, -0.2, 0.07, 0.1, 0.07, P.brass); });
    }
    function plinth(w, h, col, d) { d = d || w; K.box(0, 0, 0, w + 0.1, 0.08, d + 0.1, col); K.box(0, 0.08, 0, w + 0.04, 0.04, d + 0.04, col); K.box(0, 0.12, 0, w, h - 0.22, d, col); K.box(0, h - 0.1, 0, w + 0.04, 0.04, d + 0.04, col); K.rbox(0, h - 0.06, 0, w + 0.1, 0.06, d + 0.1, 0.015, col); if (h > 0.6 && w > 0.4) thin(0.4, function () { K.box(0, h * 0.44, d / 2 + 0.006, w * 0.5, h * 0.16, 0.012, P.brass); }); }
    function post(x, z) { K.cyl(x, 0, z, 0.15, 0.13, 0.03, P.brass, 12); K.cyl(x, 0.03, z, 0.026, 0.026, 0.85, P.brass, 8); K.ball(x, 0.92, z, 0.05, 0.05, 0.05, P.brass, 8); }
    function rope(x0, z0, x1, z1) {
      var n = 5, i, a, b; function sag(t) { return 0.86 - 0.16 * 4 * t * (1 - t); }
      thin(0.6, function () { for (i = 0; i < n; i++) { a = i / n; b = (i + 1) / n; K.bar(x0 + (x1 - x0) * a, sag(a), z0 + (z1 - z0) * a, x0 + (x1 - x0) * b, sag(b), z0 + (z1 - z0) * b, 0.022, P.rope, 5, { bottom: false, cap: false }); } });
    }
    // a line of rope posts (museum metres, not inside at()): pts [[x, z], ...]; `loop` closes it
    function barrier(pts, loop) {
      pts.forEach(function (p, i) {
        post(p[0], p[1]); D(p[0], p[1], 0.14);
        var q = pts[i + 1] || (loop ? pts[0] : null); if (!q) return;
        rope(p[0], p[1], q[0], q[1]); ctx.block(Math.min(p[0], q[0]) - 0.02, Math.min(p[1], q[1]) - 0.02, Math.max(p[0], q[0]) + 0.02, Math.max(p[1], q[1]) + 0.02);
      });
    }
    function plant(kind, s) {
      s = s || 1; var i, a;
      K.cyl(0, 0, 0, 0.17 * s, 0.24 * s, 0.4 * s, kind === 'tree' ? P.potGrey : P.pot, 10, { top: P.soil });
      if (kind === 'bush') { K.ball(0, 0.72 * s, 0, 0.3 * s, 0.28 * s, 0.3 * s, P.leaf, 9); K.ball(-0.2 * s, 0.58 * s, 0.1 * s, 0.2 * s, 0.18 * s, 0.2 * s, P.leafDark, 8); K.ball(0.2 * s, 0.62 * s, -0.05 * s, 0.2 * s, 0.2 * s, 0.2 * s, P.leafLight, 8); K.ball(0.05 * s, 0.95 * s, 0.05 * s, 0.18 * s, 0.17 * s, 0.18 * s, P.leafLight, 8); }
      else if (kind === 'tree') { K.cyl(0, 0.4 * s, 0, 0.04 * s, 0.03 * s, 0.7 * s, P.woodDark, 6); K.ball(0, 1.4 * s, 0, 0.36 * s, 0.34 * s, 0.36 * s, P.leaf, 10); K.ball(-0.22 * s, 1.18 * s, 0.1 * s, 0.24 * s, 0.22 * s, 0.24 * s, P.leafDark, 8); K.ball(0.24 * s, 1.22 * s, -0.06 * s, 0.24 * s, 0.22 * s, 0.24 * s, P.leafLight, 8); }
      else for (i = 0; i < 7; i++) { a = i / 7 * TAU + 0.3; K.ball(Math.cos(a) * 0.2 * s, (0.66 + (i % 2) * 0.14) * s, Math.sin(a) * 0.2 * s, 0.07 * s, 0.36 * s, 0.13 * s, i % 2 ? P.leaf : P.leafDark, 6, { ry: -a, rz: -(0.45 + (i % 2) * 0.3) }); }
    }
    // a display case: a cabinet, a felt top, and glass over it. gh: height of the glass.
    function showcase(w, d, gh, base) {
      gh = gh || 0.5; var y = 0.83, sx, sz;
      K.box(0, 0, 0, w, 0.78, d, base || P.walnut); K.box(0, 0.78, 0, w + 0.05, 0.05, d + 0.05, P.walnut, { top: P.felt });
      G.box(0, y, 0, w - 0.06, gh, d - 0.06, P.glass, { skip: 'b' });
      thin(0.5, function () {
        for (sx = -1; sx <= 1; sx += 2) for (sz = -1; sz <= 1; sz += 2) K.box(sx * (w / 2 - 0.03), y, sz * (d / 2 - 0.03), 0.024, gh, 0.024, P.brass);
        for (sz = -1; sz <= 1; sz += 2) K.box(0, y + gh - 0.024, sz * (d / 2 - 0.03), w - 0.06, 0.024, 0.024, P.brass);
        for (sx = -1; sx <= 1; sx += 2) K.box(sx * (w / 2 - 0.03), y + gh - 0.024, 0, 0.024, 0.024, d - 0.06, P.brass);
      });
    }
    var POTS = {
      amphora: [[0.05, 0], [0.07, 0.02], [0.05, 0.06], [0.14, 0.2], [0.17, 0.34], [0.15, 0.46], [0.08, 0.56], [0.06, 0.62], [0.09, 0.68]],
      bowl: [[0.06, 0], [0.08, 0.02], [0.16, 0.08], [0.2, 0.14], [0.2, 0.16]],
      jug: [[0.07, 0], [0.12, 0.08], [0.13, 0.18], [0.08, 0.28], [0.06, 0.34], [0.08, 0.38]],
      vase: [[0.06, 0], [0.1, 0.06], [0.12, 0.18], [0.07, 0.3], [0.05, 0.38], [0.08, 0.44]],
      urn: [[0.12, 0], [0.16, 0.03], [0.08, 0.08], [0.08, 0.14], [0.26, 0.3], [0.3, 0.46], [0.26, 0.6], [0.16, 0.68], [0.2, 0.74], [0.2, 0.77]]
    };
    function pot(kind, x, y, z, s, col, band) {
      var pts = POTS[kind].map(function (p) { return [p[0] * s, p[1] * s]; }), cols = band ? pts.map(function (p, i) { return i === 3 || i === 5 ? band : col; }) : null;
      K.lathe(x, y, z, pts, col, 10, { cols: cols, top: P.glaze });
      if (kind === 'amphora') thin(0.5, function () { [-1, 1].forEach(function (d) { K.bar(x + d * 0.07 * s, y + 0.6 * s, z, x + d * 0.2 * s, y + 0.52 * s, z, 0.016 * s, col, 5); K.bar(x + d * 0.2 * s, y + 0.52 * s, z, x + d * 0.16 * s, y + 0.38 * s, z, 0.016 * s, col, 5); }); });
    }
    function tableRound(r, h, col) { K.cyl(0, 0, 0, r * 0.5, r * 0.42, 0.03, P.metalDark, 10); K.cyl(0, 0.03, 0, 0.035, 0.035, h - 0.07, P.metalDark, 6); K.cyl(0, h - 0.04, 0, r, r, 0.04, col || P.woodLight, 14, { bottom: true }); }
    function chair(col) {
      K.box(0, 0.4, 0, 0.38, 0.04, 0.38, col || P.wood); K.box(0, 0.44, -0.17, 0.38, 0.4, 0.04, col || P.wood);
      thin(0.5, function () { [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { K.box(sx * 0.16, 0, sz * 0.16, 0.035, 0.4, 0.035, P.metalDark); }); }); });
    }
    // a round table with chairs round it, and the floor under them blocked
    function cafeSet(x, z, n, turn, col) {
      at(x, z, 0, function () { tableRound(0.45, 0.74, P.woodLight); thin(0.5, function () { K.cyl(0.12, 0.74, 0.08, 0.045, 0.055, 0.08, P.white, 8, { top: P.coffee }); K.cyl(-0.14, 0.74, -0.06, 0.1, 0.1, 0.012, P.white, 10); }); });
      D(x, z, 0.45);
      for (var i = 0; i < n; i++) { var a = turn + i / n * TAU, cx = x + Math.cos(a) * 0.74, cz = z + Math.sin(a) * 0.74; at(cx, cz, Math.atan2(-Math.cos(a), -Math.sin(a)), function () { chair(col); }); D(cx, cz, 0.2); }
    }
    function stool(col) { K.cyl(0, 0.42, 0, 0.17, 0.17, 0.05, col || P.wood, 10, { bottom: true }); thin(0.5, function () { for (var i = 0; i < 3; i++) { var a = i / 3 * TAU; K.bar(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17, Math.cos(a) * 0.1, 0.42, Math.sin(a) * 0.1, 0.018, P.metalDark, 5); } }); }
    function column(r, h, col) {            // a proper one: square foot, two rings, a shaft that thins, a turned head and a square cap
      K.box(0, 0, 0, r * 3, 0.1, r * 3, col); K.lathe(0, 0.1, 0, [[r * 1.42, 0], [r * 1.46, 0.05], [r * 1.36, 0.1], [r * 1.12, 0.12], [r * 1.1, 0.15], [r * 1.24, 0.18], [r * 1.24, 0.22], [r * 1.04, 0.25], [r, 0.3]], col, 14, { cap: false });
      K.cyl(0, 0.4, 0, r, r * 0.86, h - 0.86, col, 14, { cap: false }); K.lathe(0, h - 0.46, 0, [[r * 0.86, 0], [r * 1.0, 0.02], [r * 1.0, 0.05], [r * 0.86, 0.07], [r * 0.88, 0.16], [r * 1.18, 0.28], [r * 1.34, 0.34], [r * 1.34, 0.37]], col, 14, { cap: false }); K.box(0, h - 0.1, 0, r * 2.9, 0.1, r * 2.9, col);
    }
    // shelves, w wide and h high, seen from the front (+z). kind: books, goods, boxes, jars, bags. open: no back panel.
    function shelfUnit(w, h, d, rows, kind, open) {
      var i, x, y, bw, bh, t = 0.04, gap = (h - 0.1) / rows, c;
      if (!open) K.box(0, 0, -d / 2 + 0.02, w, h, 0.04, P.woodDark);
      K.box(-w / 2 + t / 2, 0, 0, t, h, d, P.wood); K.box(w / 2 - t / 2, 0, 0, t, h, d, P.wood); K.box(0, h - t, 0, w, t, d, P.wood);
      for (i = 0; i < rows; i++) K.box(0, 0.06 + i * gap, 0, w - 2 * t, t, d - 0.02, P.wood);
      thin(0.45, function () {
        for (i = 0; i < rows; i++) {
          y = 0.06 + i * gap + t; x = -w / 2 + t + 0.03;
          while (x < w / 2 - t - 0.1) {
            if (kind === 'books') { bw = 0.045 + R() * 0.05; bh = Math.min(gap - 0.08, 0.2 + R() * 0.1); if (R() < 0.12) { x += 0.1; continue; } K.box(x + bw / 2, y, 0.02, bw - 0.006, bh, d * 0.62, pick(P.books), { skip: 'bn' }); x += bw; }
            else if (kind === 'jars') { bw = 0.11 + R() * 0.05; K.cyl(x + bw / 2, y, 0.02, bw * 0.38, bw * 0.38, 0.12 + R() * 0.1, P.glass, 7, { top: pick(P.goods) }); x += bw + 0.03; }
            else if (kind === 'boxes') { bw = 0.3 + R() * 0.2; bh = Math.min(gap - 0.07, 0.18 + R() * 0.14); K.box(x + bw / 2, y, 0, bw - 0.02, bh, d * 0.8, R() < 0.3 ? P.card : P.crate, { skip: 'b' }); x += bw + 0.03; }
            else if (kind === 'bags') { bw = 0.3 + R() * 0.1; c = pick(P.coats); if (R() < 0.75) K.ball(x + bw / 2, y + 0.11, 0, bw * 0.42, 0.11, d * 0.36, c, 7); x += bw + 0.04; }
            else { bw = 0.14 + R() * 0.12; c = pick(P.goods); bh = Math.min(gap - 0.08, 0.1 + R() * 0.16); if (R() < 0.4) K.cyl(x + bw / 2, y, 0.02, bw * 0.36, bw * 0.3, bh, c, 8); else if (R() < 0.5) K.ball(x + bw / 2, y + bw * 0.36, 0.02, bw * 0.36, bw * 0.36, bw * 0.36, c, 7); else K.box(x + bw / 2, y, 0.02, bw - 0.02, bh, d * 0.5, c, { skip: 'b' }); x += bw + 0.04; }
          }
        }
      });
    }
    function crate(s, hgt) { hgt = hgt || s; K.box(0, 0, 0, s, hgt, s, P.crate); K.box(0, 0, 0, s + 0.03, 0.07, s + 0.03, P.crateDark); K.box(0, hgt - 0.07, 0, s + 0.03, 0.07, s + 0.03, P.crateDark); K.box(0, hgt * 0.46, 0, s + 0.03, 0.07, s + 0.03, P.crateDark); }
    // an easel carrying a work from js/art.js (its canvas stays up when walls sink)
    function easel(id) {
      var d = WP.ART.WORKS[id], w = d.w, h = d.h, y0 = 0.68, lean = 0.13, zf = 0.1;
      thin(0.6, function () { K.bar(-0.32, 0, 0.14, -0.06, 1.75, -0.12, 0.022, P.wood, 5); K.bar(0.32, 0, 0.14, 0.06, 1.75, -0.12, 0.022, P.wood, 5); K.bar(0, 0, -0.5, 0, 1.6, -0.12, 0.022, P.wood, 5); });
      K.box(0, y0 - 0.04, zf, Math.max(0.7, w * 0.8), 0.04, 0.09, P.wood);
      K.box(0, y0, zf - h * lean / 2 - 0.02, w, h, 0.03, P.cream, { rx: -lean });
      ctx.pic(here, id, [world(-w / 2, y0 + 0.004, zf + 0.012), world(w / 2, y0 + 0.004, zf + 0.012), world(w / 2, y0 + h * 0.992, zf - h * lean + 0.012), world(-w / 2, y0 + h * 0.992, zf - h * lean + 0.012)]);
    }
    function aframe(id) {                    // a folding floor sign, with a work from js/art.js on its front
      K.box(0, 0, 0.13, 0.5, 0.8, 0.025, P.warn, { rx: -0.3 }); K.box(0, 0, -0.13, 0.5, 0.8, 0.025, P.warn, { rx: 0.3 });
      if (id) { ctx.pic(here, id, [world(-0.2, 0.2, 0.208), world(0.2, 0.2, 0.208), world(0.2, 0.6, 0.086), world(-0.2, 0.6, 0.086)]); ctx.pic(here, id, [world(0.2, 0.2, -0.208), world(-0.2, 0.2, -0.208), world(-0.2, 0.6, -0.086), world(0.2, 0.6, -0.086)]); }
    }
    function counter(w, d, h, col, top) { K.box(0, 0, 0, w, h - 0.05, d, col || P.walnut); K.rbox(0, h - 0.05, 0, w + 0.08, 0.05, d + 0.08, 0.018, top || P.woodLight); K.box(0, 0, 0, w + 0.02, 0.1, d + 0.02, P.woodDark);
      thin(0.5, function () { var n = Math.max(1, Math.round(w / 0.8)), i, pw = w / n; for (i = 0; i < n; i++) [1, -1].forEach(function (f) { K.box(-w / 2 + (i + 0.5) * pw, 0.2, f * (d / 2 + 0.008), pw - 0.16, h - 0.38, 0.018, col || P.walnut); }); }); }
    function till() { thin(0.6, function () { K.box(0, 0, 0, 0.34, 0.12, 0.34, P.metalDark); K.box(0, 0.12, -0.08, 0.3, 0.2, 0.04, P.black, { rx: -0.3 }); }); }
    function desk(w, d, col) { K.box(0, 0.68, 0, w, 0.05, d, col || P.woodLight); K.box(-w / 2 + 0.04, 0, 0, 0.05, 0.68, d - 0.06, P.metalDark); K.box(w / 2 - 0.04, 0, 0, 0.05, 0.68, d - 0.06, P.metalDark); K.box(0, 0.25, -d / 2 + 0.05, w - 0.1, 0.4, 0.03, P.metalDark); }
    function officeChair(col) { K.cyl(0, 0, 0, 0.26, 0.26, 0.04, P.metalDark, 5); K.cyl(0, 0.04, 0, 0.03, 0.03, 0.36, P.metalDark, 6); K.box(0, 0.4, 0, 0.44, 0.08, 0.44, col || P.cobalt); K.box(0, 0.5, -0.2, 0.42, 0.46, 0.07, col || P.cobalt, { rx: 0.12 }); }
    function lockers(n, col) { for (var i = 0; i < n; i++) { var x = (i - (n - 1) / 2) * 0.4; K.box(x, 0, 0, 0.385, 1.8, 0.5, col || P.kitchen); thin(0.4, function () { K.box(x, 1.4, 0.251, 0.2, 0.06, 0.006, P.metalDark); K.box(x + 0.12, 0.95, 0.255, 0.03, 0.1, 0.012, P.metalLight); }); } }
    function sofa(len, col, light) {
      if (len < 1.5) seat(0, 0.1); else { seat(-len / 4, 0.1); seat(len / 4, 0.1); }
      K.rbox(0, 0.1, 0.05, len, 0.3, 0.72, 0.05, col); K.rbox(0, 0.1, -0.31, len, 0.74, 0.22, 0.08, col); K.rbox(-len / 2 + 0.1, 0.1, 0.05, 0.22, 0.5, 0.74, 0.07, col); K.rbox(len / 2 - 0.1, 0.1, 0.05, 0.22, 0.5, 0.74, 0.07, col);
      K.rbox(0, 0.38, 0.12, len - 0.44, 0.13, 0.56, 0.05, light || col); K.rbox(0, 0.5, -0.16, len - 0.5, 0.32, 0.14, 0.05, light || col, { rx: -0.2 });
      thin(0.5, function () { [-1, 1].forEach(function (s) { K.box(s * (len / 2 - 0.1), 0, 0.3, 0.07, 0.1, 0.07, P.woodDark); K.box(s * (len / 2 - 0.1), 0, -0.3, 0.07, 0.1, 0.07, P.woodDark); }); });
    }
    function rug(w, d, col, edge) { thin(0.5, function () { K.box(0, 0.008, 0, w, 0.012, d, edge || P.rugEdge, { skip: 'b' }); K.box(0, 0.016, 0, w - 0.28, 0.01, d - 0.28, col || P.rug, { skip: 'b' }); K.box(0, 0.022, 0, w - 0.7, 0.006, d - 0.7, edge || P.rugEdge, { skip: 'b' }); K.box(0, 0.026, 0, w - 0.8, 0.006, d - 0.8, col || P.rug, { skip: 'b' }); }); }
    function spinner() {
      K.cyl(0, 0, 0, 0.26, 0.22, 0.05, P.metalDark, 10); K.cyl(0, 0.05, 0, 0.025, 0.025, 1.5, P.metalDark, 6);
      thin(0.4, function () { for (var t = 0; t < 3; t++) for (var i = 0; i < 6; i++) { var a = i / 6 * TAU + t * 0.4; K.box(Math.cos(a) * 0.16, 0.5 + t * 0.34, Math.sin(a) * 0.16, 0.16, 0.24, 0.02, pick(P.goods), { ry: PI / 2 - a }); } });
      K.ball(0, 1.58, 0, 0.05, 0.05, 0.05, P.brass, 6);
    }
    function coatRail(len) {
      thin(0.7, function () { K.bar(-len / 2, 0, 0, -len / 2, 1.5, 0, 0.025, P.metalDark, 6); K.bar(len / 2, 0, 0, len / 2, 1.5, 0, 0.025, P.metalDark, 6); K.bar(-len / 2, 1.48, 0, len / 2, 1.48, 0, 0.02, P.metalLight, 6); K.box(-len / 2, 0, 0, 0.06, 0.03, 0.5, P.metalDark); K.box(len / 2, 0, 0, 0.06, 0.03, 0.5, P.metalDark); });
      for (var x = -len / 2 + 0.2; x < len / 2 - 0.15; x += 0.2 + R() * 0.1) { if (R() < 0.18) continue; var hgt = 0.6 + R() * 0.35; K.cyl(x, 1.42 - hgt, 0, 0.1, 0.07, hgt, pick(P.coats), 8, { sx: 0.5, sz: 2.2, bottom: true }); }
    }
    function lamp(h, col) { K.cyl(0, 0, 0, 0.1, 0.08, 0.03, P.brass, 8); K.cyl(0, 0.03, 0, 0.015, 0.015, h - 0.2, P.brass, 5); K.cyl(0, h - 0.2, 0, 0.14, 0.07, 0.17, col || P.felt, 10); }
    function lampPost() { K.cyl(0, 0, 0, 0.14, 0.1, 0.3, P.metalDark, 8); K.cyl(0, 0.3, 0, 0.05, 0.04, 2.5, P.metalDark, 6); K.ball(0, 2.98, 0, 0.2, 0.2, 0.2, P.cream, 10); K.cyl(0, 2.76, 0, 0.1, 0.14, 0.06, P.metalDark, 8); }
    function outTree(s) { var was = WP.kit.detail; WP.kit.detail = Math.min(was, 0.7); K.cyl(0, 0, 0, 0.12 * s, 0.08 * s, 1.3 * s, P.woodDark, 7); K.ball(0, 2.1 * s, 0, 0.9 * s, 0.8 * s, 0.9 * s, P.leaf, 10); K.ball(-0.55 * s, 1.7 * s, 0.25 * s, 0.6 * s, 0.52 * s, 0.6 * s, P.leafDark, 8); K.ball(0.6 * s, 1.75 * s, -0.1 * s, 0.62 * s, 0.55 * s, 0.62 * s, P.leafLight, 8); WP.kit.detail = was; }
    function hedge(w, d, h) { K.box(0, 0, 0, w, h, d, P.hedge, { top: P.leafLight }); }
    function gem(x, y, z, s, col) { K.lathe(x, y, z, [[0.001, 0], [s, s * 0.8], [s * 0.6, s * 1.2], [0.001, s * 1.2]], col, 6, { cap: false }); }
    // ---------------------------------------------------------------- things overhead, and things on walls
    function floorGlow(x, z, r, k, hex) { ctx.glow(here, 'pool', [[x - r, 0.033, z + r], [x + r, 0.033, z + r], [x + r, 0.033, z - r], [x - r, 0.033, z - r]], hex || '#ffe3b0', k); }
    function roofGlow(x, z, r, k) { ctx.glow(here, 'pool', [[x - r, top - 0.012, z - r], [x + r, top - 0.012, z - r], [x + r, top - 0.012, z + r], [x - r, top - 0.012, z + r]], '#ffe3b0', k); }
    function shine(x, y, z, w, d, hex) { ctx.lit(here, [[x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2]], hex || '#fff8e4'); }
    function pendant(x, z, y, col, r) {     // a lampshade on a rod, its rim at y
      r = r || 0.2; at(x, z, 0, function () { thin(0.6, function () { K.cyl(0, top - 0.04, 0, 0.07, 0.07, 0.04, P.brass, 8, { bottom: true }); K.cyl(0, y + r * 0.9, 0, 0.01, 0.01, top - y - r * 0.9, P.black, 5); }); K.lathe(0, y, 0, [[r, 0], [r * 0.96, r * 0.12], [r * 0.6, r * 0.62], [r * 0.24, r * 0.86], [r * 0.12, r]], col, 12); thin(0.4, function () { K.ball(0, y + 0.02, 0, r * 0.42, r * 0.34, r * 0.42, '#fff6dc', 9); }); });
      floorGlow(x, z, 1.3, 0.16); roofGlow(x, z, 0.8, 0.1);
    }
    function tube(x, z, len, turn) {        // a striplight
      at(x, z, turn || 0, function () { thin(0.5, function () { K.box(0, top - 0.07, 0, len + 0.06, 0.07, 0.3, P.white); }); });
      var w = turn ? 0.22 : len - 0.04, d = turn ? len - 0.04 : 0.22; shine(x, top - 0.073, z, w, d, '#fbffff'); roofGlow(x, z, len * 0.8, 0.12); floorGlow(x, z, 1.7, 0.1, '#eef6ff');
    }
    function chandelier(x, z, y, r, n) {
      at(x, z, 0, function () {
        thin(0.7, function () { K.lathe(0, top - 0.09, 0, [[0.03, 0], [0.16, 0.04], [0.24, 0.08], [0.24, 0.09]], P.brass, 12); K.cyl(0, y + 0.3, 0, 0.014, 0.014, top - y - 0.36, P.brass, 6); K.lathe(0, y - 0.16, 0, [[0.001, 0], [0.05, 0.03], [0.11, 0.12], [0.08, 0.24], [0.04, 0.3], [0.07, 0.38], [0.03, 0.48]], P.brass, 10); });
        thin(0.6, function () {
          for (var i = 0; i < n; i++) { var a = i / n * TAU, b = (i + 1) / n * TAU, ca = Math.cos(a), sa = Math.sin(a); K.bar(ca * r, y, sa * r, Math.cos(b) * r, y, Math.sin(b) * r, 0.02, P.brass, 6); K.bar(0, y + 0.02, 0, ca * r, y, sa * r, 0.014, P.brass, 5); K.bar(0, y + 0.3, 0, ca * r, y + 0.02, sa * r, 0.007, P.brassDark, 4);
            K.cyl(ca * r, y, sa * r, 0.035, 0.05, 0.04, P.brass, 7); K.cyl(ca * r, y + 0.04, sa * r, 0.022, 0.022, 0.1, P.cream, 6); K.ball(ca * r, y + 0.18, sa * r, 0.03, 0.05, 0.03, '#fff3c8', 6); }
        });
      });
      roofGlow(x, z, r * 2.4, 0.2); floorGlow(x, z, r * 2.6, 0.12);
    }
    function beam(x0, z0, x1, z1, w, h, col) { var ew = Math.abs(x1 - x0) > Math.abs(z1 - z0); K.box((x0 + x1) / 2, top - h, (z0 + z1) / 2, ew ? Math.abs(x1 - x0) : w, h, ew ? w : Math.abs(z1 - z0), col, { skip: 't' }); }
    // a glazed roof light: panes of sky with bars between them and a deep frame round the edge
    function rooflight(x0, z0, x1, z1, n, m, col) {
      var i; ctx.skylight(here, x0, z0, x1, z1, top - 0.006, n, m);
      thin(0.7, function () {
        beam(x0 - 0.15, z0, x1 + 0.15, z0, 0.2, 0.16, col); beam(x0 - 0.15, z1, x1 + 0.15, z1, 0.2, 0.16, col); beam(x0, z0, x0, z1, 0.2, 0.16, col); beam(x1, z0, x1, z1, 0.2, 0.16, col);
        for (i = 1; i < n; i++) beam(x0 + (x1 - x0) * i / n, z0, x0 + (x1 - x0) * i / n, z1, 0.07, 0.09, col); for (i = 1; i < m; i++) beam(x0, z0 + (z1 - z0) * i / m, x1, z0 + (z1 - z0) * i / m, 0.07, 0.09, col);
      });
    }
    function rose(x, z, r, col) { at(x, z, 0, function () { thin(0.6, function () { K.cyl(0, top - 0.03, 0, r * 0.94, r, 0.03, col, 18, { bottom: true }); K.cyl(0, top - 0.055, 0, r * 0.6, r * 0.64, 0.03, col, 16, { bottom: true }); }); }); }
    function track(x0, z0, x1, z1) { thin(0.5, function () { K.box((x0 + x1) / 2, top - 0.1, (z0 + z1) / 2, Math.max(0.05, Math.abs(x1 - x0)), 0.045, Math.max(0.05, Math.abs(z1 - z0)), P.black); }); }
    function watcher(u, side, dir) {        // a security camera high on a wall
      wallAt(u, side, function (K) { var y = Math.min(top - 0.5, 2.75); K.line = 0.6; K.box(0, y - 0.06, 0.02, 0.12, 0.14, 0.04, P.white); K.bar(0, y, 0.03, 0, y, 0.16, 0.018, P.metalLight, 6); K.box(dir * 0.04, y - 0.06, 0.24, 0.12, 0.12, 0.26, P.white, { ry: dir * 0.6, rx: 0.35 }); K.ball(dir * 0.11, y - 0.05, 0.35, 0.045, 0.045, 0.03, P.black, 8); K.ball(dir * 0.02, y + 0.055, 0.2, 0.012, 0.012, 0.012, P.coral, 5); K.line = 1; });
    }
    function extinguisher(u, side) { wallAt(u, side, function (K) { K.line = 0.6; K.cyl(0, 0.42, 0.11, 0.075, 0.075, 0.36, '#c4483e', 10, { bottom: true }); K.ball(0, 0.78, 0.11, 0.075, 0.05, 0.075, '#c4483e', 9); K.cyl(0, 0.81, 0.11, 0.022, 0.022, 0.06, P.black, 6); K.box(0.03, 0.86, 0.12, 0.12, 0.025, 0.03, P.black); K.bar(-0.03, 0.84, 0.13, -0.09, 0.56, 0.16, 0.012, P.black, 5); K.box(0, 0.6, 0.02, 0.18, 0.04, 0.04, P.metalDark); K.line = 1; }); }
    function vent(u, y, w, h, side) { wallAt(u, side, function (K) { K.line = 0.5; K.box(0, y, 0.014, w, h, 0.028, P.metalLight, { skip: 'n' }); for (var i = 0; i < 5; i++) K.box(0, y + h * (0.13 + i * 0.165), 0.032, w * 0.84, h * 0.06, 0.012, P.metalDark, { skip: 'n' }); K.line = 1; }); }
    function switches(u, side) { wallAt(u, side, function (K) { K.line = 0.4; K.box(0, 1.02, 0.008, 0.09, 0.12, 0.016, P.white, { skip: 'n' }); K.box(0, 1.055, 0.02, 0.03, 0.05, 0.014, P.cream, { skip: 'n' }); K.line = 1; }); }
    // the signs over every doorway, on both sides, saying where it goes; and the swing doors of the staff ways, standing open in the corridor
    function wayfinding() {
      MAP.DOORS.forEach(function (d) {
        if (!d.r) return;
        [[d.a, d.b], [d.b, d.a]].forEach(function (q) {
          var from = MAP.room[q[0]], to = MAP.room[q[1]], r = from.r, side = d.z < r[1] ? 'n' : d.z > r[3] ? 's' : d.x < r[0] ? 'w' : 'e', u = d.ew ? d.x : d.z, y; if (from.out) return;
          y = Math.min(d.top + d.rise + (d.rise ? 0.44 : 0.34), from.h - (from.staff ? 0.2 : 0.4)); room(from.id);
          if (to.out) { wallAt(u, side, function (K) { K.line = 0.5; K.box(0, y - 0.15, 0.09, 0.64, 0.3, 0.16, P.white); K.line = 1; }); stick('exit', u, y, side, 0.18); return; }
          wallAt(u, side, function (K) { K.line = 0.5; K.box(0, y - 0.18, 0.08, 1.78, 0.36, 0.12, P.walnut, { skip: 'n' }); K.line = 1; }); stick('way-' + to.id, u, y, side, 0.15);
          if (from.id !== 'corridor') return;
          [-1, 1].forEach(function (s) { wallAt(u, side, function (K) {
            var w = d.w / 2 - 0.02, x = s * (d.w / 2 + w / 2 + 0.03); K.line = 0.7; K.box(x, 0.02, 0.085, w, 1.96, 0.05, '#8aa29c'); K.line = 0.5; K.box(x, 0.06, 0.113, w - 0.1, 0.26, 0.008, P.metalLight); K.cyl(x, 1.5, 0.1, 0.15, 0.15, 0.02, P.metalLight, 14, { rx: PI / 2 }); K.cyl(x, 1.5, 0.108, 0.115, 0.115, 0.02, '#a9c6cf', 14, { rx: PI / 2 }); K.box(x + s * (w / 2 - 0.12), 0.95, 0.115, 0.09, 0.26, 0.012, P.brass); K.line = 1;
          }); });
        });
      });
    }

    // one of the museum's round people, in stone or bronze: the base body's own outline, turned on the lathe
    function roundFigure(x, y, z, s, col) {
      var rd = { belly: 0.5 * s, head: 0.3 * s, sink: 0.38, blend: 0.7, depth: 1 }, H = Fig.roundDims(rd).H, pts = [], i, t;
      for (i = 0; i <= 16; i++) { t = i / 16; pts.push([Math.max(0.001, Fig.roundShape(rd, t)[0]), t * H]); }
      K.lathe(x, y, z, pts, col, 16, { cap: false }); return H;
    }
    function bust(col) { plinth(0.46, 1.0, P.marble); roundFigure(0, 1.0, 0, 0.42, col || P.bronze); }

    // ================================================================= ENTRANCE HALL
    room('hall');
    H('banner', 16.7, 1.75); H('plaque', 18.4, 1.5); H('coats', 19.65, 1.5); H('banner2', 25.6, 1.75); H('plan', 27.75, 1.6); H('gift', 29.4, 1.5);
    H('cove', 31.3, 1.7, 'w'); H('hayday', 26.2, 1.6, 'e'); H('opening', 31.4, 1.75, 'e'); stick('clock', 22.5, 3.42, 's', 0.07);
    [16.9, 19.2, 25.8, 28.2].forEach(function (x) { ctx.win('hall', 's', x, { w: 1.3, h: 1.85, y: 1.2 }); });
    rose(22.5, 29.1, 1.2, '#efe6d4'); chandelier(22.5, 29.1, 2.95, 0.85, 10); [[17.4, 27], [27.6, 27], [17.4, 31.3], [27.6, 31.3]].forEach(function (q) { rose(q[0], q[1], 0.42, '#efe6d4'); pendant(q[0], q[1], 2.75, P.cream, 0.22); });
    [27.25, 31].forEach(function (z) { beam(15.25, z, 30, z, 0.36, 0.2, '#efe6d4'); }); [19.75, 25.25].forEach(function (x) { beam(x, 25, x, 33, 0.36, 0.2, '#efe6d4'); });
    watcher(16.0, 's', -1); watcher(29.2, 'n', -1); extinguisher(24.45, 's'); switches(20.2, 'n');
    [[19.75, 27.25], [25.25, 27.25], [19.75, 31], [25.25, 31]].forEach(function (p) { at(p[0], p[1], 0, function () { column(0.27, top - 0.2, P.marble); }); D(p[0], p[1], 0.38); });
    at(22.5, 29.1, 0, function () { thin(0.5, function () { K.cyl(0, 0.004, 0, 1.6, 1.6, 0.008, P.brass, 28); K.cyl(0, 0.01, 0, 1.5, 1.5, 0.006, P.marbleGrey, 28); K.cyl(0, 0.014, 0, 0.9, 0.9, 0.006, P.brass, 24); K.cyl(0, 0.018, 0, 0.82, 0.82, 0.006, P.marble, 24); for (var i = 0; i < 8; i++) K.box(0, 0.02, 0, 0.1, 0.006, 1.4, P.brass, { ry: i * PI / 8, skip: 'b' }); K.cyl(0, 0.026, 0, 0.2, 0.2, 0.006, P.brassDark, 14); }); });
    at(17.6, 31.875, 0, function () { counter(3.2, 0.75, 1.02, P.walnut, P.brass); K.push(-0.9, 1.02, 0, 0); till(); K.pop(); thin(0.5, function () { K.box(0.5, 1.02, 0.1, 0.22, 0.06, 0.3, P.paper); K.box(0.9, 1.02, 0.05, 0.22, 0.1, 0.3, P.coral); K.box(1.25, 1.02, 0.08, 0.2, 0.04, 0.28, P.teal); }); }); foot(17.6, 31.875, 3.2, 0.75);
    at(17.2, 32.6, 0, function () { stool(P.leather); });
    barrier([[16.25, 30.3], [17.75, 30.3], [19.25, 30.3]]);
    at(26.75, 31.3, 0, function () { plinth(0.5, 0.9, P.walnut); G.box(0, 0.9, 0, 0.4, 0.42, 0.4, P.glass, { skip: 'b' }); thin(0.4, function () { for (var i = 0; i < 12; i++) K.cyl((R() - 0.5) * 0.26, 0.9 + i * 0.008, (R() - 0.5) * 0.26, 0.035, 0.035, 0.008, i % 3 ? P.gold : P.metalLight, 8); }); }); D(26.75, 31.3, 0.32);
    at(29.4, 31.25, PI / 2, function () { bench(1.8); }); foot(29.4, 31.25, 0.5, 1.8);
    at(15.9, 25.65, 0, function () { plant('fern', 1.5); }); D(15.9, 25.65, 0.3); at(29.35, 25.65, 0, function () { plant('fern', 1.5); }); D(29.35, 25.65, 0.3);
    at(28.4, 32.45, 0, function () { K.box(0, 0, 0, 0.9, 1.1, 0.3, P.walnut); thin(0.4, function () { for (var j = 0; j < 3; j++) for (var i = 0; i < 4; i++) K.box(-0.32 + i * 0.21, 0.2 + j * 0.3, -0.155, 0.17, 0.22, 0.02, pick(P.goods)); }); }); foot(28.4, 32.45, 0.9, 0.5);
    at(22.5, 32.45, 0, function () { rug(2.6, 0.9, P.metalDark, P.black); });
    ctx.pool({ b: [19.6, 26.6, 25.4, 31.6], a: 0.1, f: 0.9 });
    look(26.75, 31.3, 0.3); stand(17.0, 30.95, 0); stand(18.4, 30.95, 0); stand(21.2, 28.0, PI * 0.9); stand(24.0, 30.4, -PI * 0.6); stand(28.4, 31.2, 0);

    // ================================================================= CLOAKROOM
    room('cloak');
    H('coats', 13.1, 2.15); ctx.win('cloak', 's', 13.1, { w: 1.7, h: 0.85, y: 1.75, view: 'view2' }); pendant(13.1, 28.5, 2.3, P.cobalt, 0.2); pendant(13.1, 31.2, 2.3, P.cobalt, 0.2);
    H('nana', 31.4, 1.6, 'e'); extinguisher(30.0, 'w'); [26.0, 31.6].forEach(function (z) { wallAt(z, 'w', function (K) { K.line = 0.6; K.box(0, 1.5, 0.02, 1.5, 0.12, 0.04, P.woodDark, { skip: 'n' }); for (var i = 0; i < 6; i++) { K.bar(-0.62 + i * 0.25, 1.56, 0.03, -0.62 + i * 0.25, 1.6, 0.12, 0.012, P.brass, 5); if (R() < 0.55) K.cyl(-0.62 + i * 0.25, 0.85 + R() * 0.2, 0.12, 0.13, 0.05, 0.62, pick(P.coats), 8, { sz: 0.55, bottom: true }); } K.line = 1; }); });
    at(13.1, 25.6, 0, function () { coatRail(3.0); }); foot(13.1, 25.55, 3.0, 0.5);
    at(13.1, 26.6, 0, function () { coatRail(2.6); }); foot(13.1, 26.6, 2.6, 0.5);
    at(12.75, 30.5, 0, function () { counter(3.0, 0.55, 1.0, P.wood, P.woodLight); thin(0.5, function () { K.cyl(-1.1, 1.0, 0, 0.06, 0.05, 0.05, P.brass, 8); K.ball(-1.1, 1.08, 0, 0.03, 0.03, 0.03, P.brass, 6); K.box(0.6, 1.0, 0, 0.3, 0.03, 0.22, P.paper); }); }); foot(12.75, 30.5, 3.0, 0.5);
    at(13.1, 32.72, PI, function () { shelfUnit(3.3, 1.5, 0.5, 4, 'bags', true); }); foot(13.1, 32.75, 3.3, 0.5);
    at(11.7, 29.95, 0, function () { K.cyl(0, 0, 0, 0.15, 0.17, 0.5, P.brass, 10, { top: P.black }); thin(0.5, function () { K.bar(0.03, 0.2, 0, 0.1, 1.0, 0.06, 0.018, P.cobalt, 5); K.bar(-0.04, 0.2, 0.02, -0.12, 0.95, -0.03, 0.018, P.coral, 5); K.bar(0, 0.2, -0.04, 0.02, 1.05, -0.1, 0.018, P.black, 5); }); }); D(11.7, 29.95, 0.2);
    stand(12.4, 29.5, 0); stand(13.6, 29.5, 0);

    // ================================================================= CAFE
    room('cafe');
    H('breakfast', 2.1, 1.98); H('menu', 8.6, 2.02); H('teapot', 31.4, 1.98, 'e'); H('pears', 26.2, 1.98, 'e');
    [4.7, 7.2, 9.7].forEach(function (x) { ctx.win('cafe', 's', x, { w: 1.4, h: 1.55, y: 1.4, curtain: x === 7.2 ? null : P.cream }); }); ctx.win('cafe', 'w', 26.7, { w: 1.4, h: 1.55, y: 1.4, view: 'view2' });
    [[8.6, 26.6], [5.4, 30.3], [8.4, 31.3], [1.7, 26.4], [2.6, 29.3], [2.6, 31.3]].forEach(function (q) { pendant(q[0], q[1], 2.12, P.kitchen, 0.24); });
    [27.6, 30.4].forEach(function (z) { beam(0.25, z, 11, z, 0.2, 0.18, P.wood); });
    wallAt(30.5, 'w', function (K) {       // shelves behind the counter: cups, jars and the good plates
      [1.5, 1.95].forEach(function (y, j) { K.line = 0.7; K.box(0, y, 0.15, 3.2, 0.05, 0.3, P.wood); K.line = 0.45; [-1.4, 0, 1.4].forEach(function (x) { K.box(x, y - 0.14, 0.12, 0.04, 0.14, 0.22, P.metalDark); });
        for (var x = -1.45; x < 1.5; x += 0.19) { if (R() < 0.12) continue; if ((j + Math.floor(x * 1.2)) % 2 === 0) K.cyl(x, y + 0.05, 0.16, 0.05, 0.062, 0.1, pick(P.goods), 8, { top: P.coffee }); else K.cyl(x, y + 0.05, 0.16, 0.06, 0.06, 0.18, P.glass, 8, { top: pick(P.goods) }); } }); K.line = 1;
    });
    watcher(10.4, 'n', 1); extinguisher(3.4, 'n');
    at(2.6, 30.25, PI / 2, function () {
      counter(3.6, 0.7, 1.02, P.kitchen, P.woodLight);
      thin(0.5, function () {
        K.cyl(-1.1, 1.02, 0, 0.2, 0.2, 0.02, P.white, 12); K.cyl(-1.1, 1.04, 0, 0.03, 0.03, 0.1, P.white, 6); K.cyl(-1.1, 1.14, 0, 0.19, 0.19, 0.02, P.white, 12); K.cyl(-1.1, 1.16, 0, 0.14, 0.14, 0.09, P.cream, 12, { top: P.coral });
        G.cyl(-1.1, 1.16, 0, 0.18, 0.1, 0.18, P.glass, 10);
        for (var i = 0; i < 3; i++) K.cyl(-0.3 + i * 0.16, 1.02, 0.1, 0.05, 0.05, 0.16, P.glass, 7, { top: pick(P.goods) });
      });
      K.push(1.1, 1.02, 0, 0); till(); K.pop();
    }); foot(2.6, 30.25, 0.75, 3.5);
    at(0.6, 30.5, PI / 2, function () {
      counter(3.4, 0.6, 0.92, P.kitchen, P.steel);
      K.box(-0.9, 0.92, 0, 0.5, 0.42, 0.4, P.metalDark); thin(0.5, function () { K.cyl(-1.02, 0.92, 0.22, 0.03, 0.03, 0.1, P.steel, 6); K.cyl(-0.78, 0.92, 0.22, 0.03, 0.03, 0.1, P.steel, 6); K.box(-0.9, 1.34, 0, 0.44, 0.05, 0.34, P.steel);
        for (var i = 0; i < 4; i++) K.cyl(0.1 + i * 0.13, 0.92, 0, 0.05, 0.055, 0.2 - (i % 2) * 0.07, P.white, 7); K.box(1.1, 0.92, 0, 0.4, 0.3, 0.36, P.steel); });
    }); foot(0.6, 30.5, 0.75, 3.5);
    cafeSet(8.6, 26.6, 3, 0.4, P.wood); cafeSet(5.4, 30.3, 2, 0.2, P.wood); cafeSet(8.4, 31.3, 3, 1.3, P.wood); cafeSet(1.7, 26.4, 2, 0.9, P.wood);
    at(10.45, 25.6, 0, function () { plant('bush', 1.3); }); D(10.45, 25.6, 0.3); at(10.45, 32.45, 0, function () { plant('fern', 1.3); }); D(10.45, 32.45, 0.3);
    ctx.pool({ b: [4, 26, 10, 32], a: 0.06, f: 1 });
    stand(3.75, 29.6, -PI / 2); stand(3.75, 30.9, -PI / 2); look(8.6, 26.6, 0.95); look(8.4, 31.3, 0.95); look(5.4, 30.3, 0.95);

    // ================================================================= GIFT SHOP
    room('shop');
    H('prints', 31.7, 1.6); H('tote', 33.6, 1.7); H('fern2', 31.6, 1.7, 'e'); H('cream', 31.8, 1.75, 'w');
    ctx.win('shop', 's', 31.7, { w: 1.5, h: 1.85, y: 1.15 }); ctx.win('shop', 's', 34.3, { w: 1.5, h: 1.85, y: 1.15 }); ctx.win('shop', 's', 37.4, { w: 2.2, h: 1.4, y: 1.6 });
    track(31, 26.05, 39.3, 26.05); track(38.95, 30.5, 38.95, 32.6); [[32.0, 31.4], [35.6, 31.0], [33.2, 26.9], [37.6, 28.6]].forEach(function (q, i) { pendant(q[0], q[1], 2.25, [P.coral, P.teal, P.mustard, P.coral][i], 0.24); });
    watcher(30.8, 'n', 1); extinguisher(37.9, 'n');
    [26.2, 26.9].forEach(function (z, j) { wallAt(z, 'w', function (K) { K.line = 0.5; for (var i = 0; i < 3; i++) { K.box(0, 1.0 + i * 0.42, 0.03, 0.5, 0.32, 0.03, pick(P.goods)); K.box(0, 1.05 + i * 0.42, 0.047, 0.34, 0.2, 0.01, P.paper); } K.line = 1; }); });
    at(38.85, 25.28, 0, function () { shelfUnit(1.7, 1.7, 0.45, 4, 'goods'); }); foot(38.85, 25.25, 1.75, 0.5);
    at(32.0, 31.625, 0, function () { counter(2.4, 0.7, 1.0, P.walnut, P.woodLight); K.push(-0.6, 1.0, 0, 0); till(); K.pop(); thin(0.5, function () { K.box(0.5, 1.0, 0, 0.36, 0.16, 0.3, P.paper); K.box(0.95, 1.0, 0.05, 0.2, 0.26, 0.08, P.mustard); }); }); foot(32.0, 31.625, 2.5, 0.75);
    function displayTable(w, d) {
      K.box(0, 0.7, 0, w, 0.06, d, P.woodLight); [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { K.box(sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08), 0.07, 0.7, 0.07, P.woodDark); }); });
      thin(0.45, function () { for (var x = -w / 2 + 0.16; x < w / 2 - 0.1; x += 0.3) for (var z = -d / 2 + 0.18; z < d / 2 - 0.1; z += 0.3) { var c = pick(P.goods), t = R(); if (t < 0.3) K.cyl(x, 0.76, z, 0.06, 0.07, 0.12, c, 8, { top: P.coffee }); else if (t < 0.55) K.ball(x, 0.86, z, 0.1, 0.1, 0.1, c, 7); else if (t < 0.85) K.box(x, 0.76, z, 0.2, 0.04 + R() * 0.1, 0.16, c, { skip: 'b' }); } });
    }
    at(35.6, 31.0, 0, function () { displayTable(2.0, 0.9); }); foot(35.625, 31.0, 2.25, 1.0);
    at(33.2, 26.6, 0, function () { displayTable(1.5, 0.75); }); foot(33.25, 26.625, 1.5, 0.75);
    at(38.9, 26.85, 0, spinner); D(38.9, 26.85, 0.28); at(30.9, 26.4, 0, spinner); D(30.9, 26.4, 0.28);
    at(37.4, 32.72, PI, function () { shelfUnit(3.6, 1.3, 0.5, 3, 'goods', true); }); foot(37.375, 32.75, 3.75, 0.5);
    at(39.5, 31.6, 0, function () { K.cyl(0, 0, 0, 0.2, 0.22, 0.6, P.card, 10, { top: P.black }); thin(0.5, function () { for (var i = 0; i < 5; i++) K.cyl((R() - 0.5) * 0.2, 0.3, (R() - 0.5) * 0.2, 0.04, 0.04, 0.6 + R() * 0.3, pick(P.goods), 6); }); }); D(39.5, 31.6, 0.24);
    look(35.6, 31.0, 0.5); look(33.2, 26.6, 0.5); look(38.9, 26.85, 0.3); look(30.9, 26.4, 0.3); stand(32.0, 30.6, 0); stand(37.8, 26.2, PI * 0.8); stand(37.0, 31.9, 0);

    // ================================================================= READING ROOM
    room('reading');
    H('founder', 44.2, 1.9); H('stars', 26.5, 1.75, 'w'); H('scholar', 31.4, 1.85, 'w');
    ctx.win('reading', 's', 42.7, { w: 1.7, h: 1.85, y: 1.1, curtain: '#7a5a3a', col: P.walnut }); ctx.win('reading', 'e', 28.8, { w: 0.9, h: 1.7, y: 1.05, view: 'view2', col: P.walnut });
    [26.8, 28.9, 31].forEach(function (z) { beam(40.25, z, 45, z, 0.18, 0.18, P.walnut); }); beam(42.6, 25, 42.6, 33, 0.18, 0.16, P.walnut); chandelier(42.6, 28.4, 2.55, 0.5, 6); pendant(42.6, 31.25, 2.2, P.felt, 0.3); watcher(32.4, 'w', 1);
    at(40.9, 25.28, 0, function () { shelfUnit(1.1, 2.3, 0.45, 6, 'books'); }); foot(40.875, 25.25, 1.25, 0.5);
    at(44.25, 25.26, 0, function () { shelfUnit(1.3, 0.9, 0.42, 2, 'books'); }); foot(44.25, 25.25, 1.5, 0.5);
    at(44.72, 27.2, -PI / 2, function () { shelfUnit(2.0, 2.5, 0.5, 7, 'books'); }); foot(44.75, 27.25, 0.5, 2.0);
    at(44.72, 30.6, -PI / 2, function () { shelfUnit(2.4, 2.5, 0.5, 7, 'books'); }); foot(44.75, 30.625, 0.5, 2.5);
    at(42.5, 28.4, 0, function () { rug(2.6, 2.4, P.rugWarm, P.rugEdge); });
    at(42.625, 31.25, 0, function () {
      K.box(0, 0.7, 0, 2.2, 0.06, 1.0, P.walnut); [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { K.box(sx * 0.98, 0, sz * 0.4, 0.09, 0.7, 0.09, P.walnut); }); });
      K.push(-0.7, 0.76, 0, 0); lamp(0.5, P.felt); K.pop();
      thin(0.5, function () { K.box(0.2, 0.76, 0.1, 0.36, 0.03, 0.26, P.paper, { ry: 0.2 }); K.box(0.75, 0.76, -0.1, 0.24, 0.1, 0.3, P.books[0], { ry: -0.3 }); K.box(0.75, 0.86, -0.1, 0.22, 0.05, 0.28, P.books[2], { ry: 0.1 }); });
    }); foot(42.625, 31.25, 2.25, 1.0);
    at(42.0, 30.3, 0, function () { chair(P.walnut); }); D(42.0, 30.3, 0.2); at(43.2, 30.3, 0, function () { chair(P.walnut); }); D(43.2, 30.3, 0.2); at(42.6, 32.2, PI, function () { chair(P.walnut); }); D(42.6, 32.2, 0.2);
    at(41.0, 32.2, PI * 0.75, function () { sofa(0.95, P.leather, P.cushionWarm); }); D(41.0, 32.2, 0.5);
    at(41.0, 26.6, PI / 2, function () { sofa(0.95, P.leather, P.cushionWarm); }); D(41.0, 26.6, 0.5);
    at(43.95, 28.75, 0, function () { K.cyl(0, 0, 0, 0.2, 0.16, 0.04, P.walnut, 10); K.cyl(0, 0.04, 0, 0.03, 0.03, 0.6, P.walnut, 6); K.ball(0, 0.92, 0, 0.26, 0.26, 0.26, P.water, 12, { rz: 0.4 }); thin(0.5, function () { K.ball(0.1, 1.0, 0.16, 0.12, 0.1, 0.1, P.leaf, 6); K.ball(-0.14, 0.86, 0.14, 0.09, 0.12, 0.1, P.leafLight, 6); }); }); D(43.95, 28.75, 0.3);
    stand(43.8, 27.2, PI / 2); stand(43.8, 30.4, PI / 2); stand(40.9, 26.0, PI); look(43.95, 28.75, 0.3);

    // ================================================================= PORTRAIT GALLERY
    room('portrait');
    H('duchess', 1.2, 1.6); H('breath', 2.9, 1.6); H('admiral', 7.5, 1.6); H('aunt', 9.15, 1.6); H('hungry', 10.85, 1.6);
    H('judge', 1.45, 1.6, 's'); H('poet', 3.15, 1.6, 's'); H('colonel', 7.9, 1.6, 's'); H('heiress', 9.5, 1.6, 's'); H('baker', 11.0, 1.6, 's');
    H('regent', 22.0, 1.95, 'w'); H('magnate', 19.9, 1.6, 'w'); H('botanist', 18.1, 1.6, 'w'); stick('panel-portrait', 23.8, 1.5, 'w', 0.03); H('twins', 17.4, 1.6, 'e'); H('twin2', 23.5, 1.6, 'e');
    rose(3.2, 20.5, 0.6, '#f1eadb'); rose(9.0, 20.5, 0.6, '#f1eadb'); chandelier(3.2, 20.5, 2.6, 0.55, 8); chandelier(9.0, 20.5, 2.6, 0.55, 8); [6.1].forEach(function (x) { beam(x, 16.25, x, 24.75, 0.3, 0.2, '#f1eadb'); }); watcher(11.4, 'n', -1); watcher(0.8, 's', -1); stick('gauge', 3.72, 1.3, 'n');
    at(5.25, 20.5, 0, function () { rug(2.4, 7.0, P.rugWarm, P.rugEdge); });
    at(2.2, 19.4, 0, function () { padBench(1.75, P.velvet); }); foot(2.2, 19.375, 1.75, 0.5);
    at(9.2, 19.4, 0, function () { padBench(1.75, P.velvet); }); foot(9.2, 19.375, 1.75, 0.5);
    at(11.5, 18.45, 0, function () { bust(P.bronze); }); D(11.5, 18.45, 0.34); at(11.5, 22.55, 0, function () { bust(P.marbleGrey); }); D(11.5, 22.55, 0.34);
    at(0.62, 22.0, PI / 2, function () {
      K.box(0, 0.72, 0, 1.8, 0.06, 0.5, P.walnut); K.box(0, 0.3, 0, 1.7, 0.42, 0.44, P.walnut); [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { K.box(sx * 0.8, 0, sz * 0.18, 0.06, 0.3, 0.06, P.walnut); }); });
      pot('vase', 0, 0.78, 0, 1.1, P.cobalt, P.gold); thin(0.5, function () { K.cyl(-0.6, 0.78, 0, 0.05, 0.03, 0.3, P.brass, 6); K.cyl(0.6, 0.78, 0, 0.05, 0.03, 0.3, P.brass, 6); });
    }); foot(0.625, 22.0, 0.75, 2.0);
    ctx.pool({ b: [0.8, 17.0, 11.4, 18.4], a: 0.09, f: 0.8 });
    look(11.5, 18.45, 0.35); look(11.5, 22.55, 0.35);

    // ================================================================= GRAND GALLERY
    room('grand');
    H('reservoir', 14.3, 1.75); H('plums', 16.85, 1.75); H('hay', 18.95, 1.75); H('flowers', 25.6, 1.75); H('ferry', 27.95, 1.75); H('window', 31.0, 1.75);
    H('regatta', 14.2, 1.75, 's'); H('supper', 17.0, 1.75, 's'); H('nettles', 19.2, 1.75, 's'); H('peonies', 25.9, 1.75, 's'); H('harvest', 28.4, 1.75, 's'); H('moonrise', 31.3, 1.75, 's');
    H('snowless', 17.5, 1.75, 'w'); H('buoy', 23.5, 1.75, 'w'); H('squall', 17.5, 1.75, 'e'); H('causeway', 23.4, 1.75, 'e', { label: 'l' });
    H('lowtide', 16.5, 1.42, MAP.SCREENS[0].faces.s); H('orchard', 28.5, 1.42, MAP.SCREENS[1].faces.s); H('committee', 28.5, 1.42, MAP.SCREENS[1].faces.n); H('dunes', 15.9, 1.42, MAP.SCREENS[0].faces.n); stick('panel-grand', 17.8, 1.4, MAP.SCREENS[0].faces.n, 0.03);
    rooflight(14.2, 18.9, 30.8, 22.1, 10, 2, '#f1eadb'); [18.35, 26.65].forEach(function (x) { beam(x, 16.25, x, 18.8, 0.34, 0.22, '#f1eadb'); beam(x, 22.2, x, 24.75, 0.34, 0.22, '#f1eadb'); });
    watcher(20.2, 'n', -1); watcher(24.8, 's', -1); extinguisher(22.5, 'w'); extinguisher(18.5, 'e'); stick('gauge', 24.8, 1.3, 'n'); vent(22.4, 0.3, 0.6, 0.36, 'e');
    at(22.5, 20.5, 0, function () { rug(3.0, 8.3, P.rug, P.rugEdge); });
    barrier([[13.0, 17.3], [14.3, 17.3], [15.6, 17.3]]); barrier([[27.0, 17.3], [28.0, 17.3], [29.0, 17.3]]);
    at(16.5, 19.6, 0, function () { padBench(2.4, P.cushion); }); foot(16.5, 19.625, 2.5, 0.5);
    at(28.5, 19.6, 0, function () { padBench(2.4, P.cushion); }); foot(28.5, 19.625, 2.5, 0.5);
    [[20.05, 24.3], [24.95, 24.3]].forEach(function (p) { at(p[0], p[1], 0, function () { plinth(0.6, 0.7, P.marble); pot('urn', 0, 0.7, 0, 1.0, P.verdigris, P.gold); }); D(p[0], p[1], 0.36); });
    at(19.2, 22.4, 0, function () { plant('tree', 1.15); }); D(19.2, 22.4, 0.3); at(25.8, 22.4, 0, function () { plant('tree', 1.15); }); D(25.8, 22.4, 0.3);
    ctx.pool({ b: [13.4, 17.8, 19.6, 21.2], a: 0.1, f: 0.9 }); ctx.pool({ b: [25.4, 17.8, 31.6, 21.2], a: 0.1, f: 0.9 });

    // ================================================================= LANDSCAPE ROOM
    room('land');
    H('rain', 37.7, 1.6); H('rumour', 39.7, 1.6); H('cypress', 43.95, 1.6); H('panorama', 20.4, 1.75, 'e'); H('longfield', 17.5, 1.6, 'w'); H('ditch', 23.5, 1.6, 'w'); H('gate', 40.45, 1.6, 's'); H('pines', 38.65, 1.6, 's'); stick('panel-land', 33.95, 1.5, 's', 0.03);
    barrier([[44.25, 18.0], [44.25, 19.6], [44.25, 21.2], [44.25, 22.8]]); rooflight(37.0, 19.2, 40.8, 22.2, 3, 2, '#f1f2ec'); [36.0, 41.9].forEach(function (x) { beam(x, 16.25, x, 24.75, 0.24, 0.18, '#f1f2ec'); }); pendant(34.5, 20.5, 2.6, P.cream, 0.26); pendant(43.4, 20.5, 2.6, P.cream, 0.26);
    watcher(33.4, 'n', 1); watcher(44.6, 's', 1); extinguisher(22.5, 'w'); stick('gauge', 34.2, 1.3, 'n');
    at(38.9, 20.7, 0, function () { K.cyl(0, 0, 0, 0.78, 0.8, 0.14, P.walnut, 18); K.cyl(0, 0.14, 0, 0.82, 0.8, 0.3, P.cushion, 18); K.cyl(0, 0.44, 0, 0.3, 0.26, 0.36, P.cushion, 12); }); D(38.9, 20.7, 0.84);
    at(40.3, 17.95, 0, function () { easel('half'); }); D(40.3, 17.9, 0.38);
    at(40.3, 18.85, 0, function () { stool(P.wood); }); D(40.3, 18.85, 0.2);
    at(33.6, 24.2, 0, function () { plant('bush', 1.3); }); D(33.6, 24.2, 0.3); at(44.4, 24.2, 0, function () { plant('bush', 1.3); }); D(44.4, 24.2, 0.3);
    ctx.pool({ b: [36.4, 17.6, 41.6, 22], a: 0.1, f: 0.9 });
    look(40.3, 17.9, 0.4); for (var ps = 0; ps < 5; ps++) at(38.9, 20.7, ps / 5 * TAU, function () { seat(0, 0.58); });

    // ================================================================= SCULPTURE COURT
    room('court');
    H('procession', 17.4, 1.95); H('hunt', 23.7, 1.95); H('banquet', 14.6, 1.95, 's'); H('geese', 18.3, 1.95, 's'); stick('panel-court', 26.0, 1.5, 's', 0.03);
    rooflight(13.2, 8.6, 25.05, 14.4, 7, 4, '#ece4d2'); [[9.0, 'w'], [14.6, 'w'], [9.0, 'e'], [14.6, 'e']].forEach(function (q) {       // round-headed niches with a pot in each
      wallAt(q[0], q[1], function (K) { var i, r = 0.42; K.line = 0.7; K.box(0, 0.98, 0.09, 1.1, 0.1, 0.18, P.stone, { skip: 'n' }); K.box(0, 1.08, 0.006, 2 * r, 0.9, 0.012, P.stoneDark, { skip: 'n' }); K.cyl(0, 1.98, 0, r, r, 0.012, P.stoneDark, 18, { rx: PI / 2 }); [-1, 1].forEach(function (d) { K.box(d * (r + 0.05), 1.08, 0.035, 0.1, 0.9, 0.07, P.stone, { skip: 'n' }); });
        for (i = 0; i < 10; i++) { var a = i / 10 * PI, b = (i + 1) / 10 * PI, R1 = r + 0.05, x0 = Math.cos(a) * R1, y0 = 1.98 + Math.sin(a) * R1, x1 = Math.cos(b) * R1, y1 = 1.98 + Math.sin(b) * R1; K.box((x0 + x1) / 2, (y0 + y1) / 2 - 0.05, 0.035, Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)) + 0.02, 0.1, 0.07, P.stone, { rz: Math.atan2(y1 - y0, x1 - x0), skip: 'n' }); } K.line = 1; pot(q[0] < 10 ? 'urn' : 'amphora', 0, 1.08, 0.13, q[0] < 10 ? 0.62 : 0.85, q[1] === 'w' ? P.verdigris : P.bronze); });
    }); watcher(11.8, 'n', 1); watcher(26.4, 's', 1); extinguisher(20.2, 's'); vent(12.2, 0.3, 0.6, 0.36, 'n');
    [[19.75, 8.75], [25.25, 8.75], [19.75, 13.75], [25.25, 13.75]].forEach(function (p) { at(p[0], p[1], 0, function () { column(0.3, top - 0.16, P.stone); }); D(p[0], p[1], 0.44); });
    at(22.5, 11.25, 0, function () {                                  // the landmark you see from the front door: the museum's founder, more or less
      K.cyl(0, 0, 0, 1.15, 1.1, 0.22, P.stone, 20); K.cyl(0, 0.22, 0, 0.85, 0.8, 0.2, P.stone, 20); K.cyl(0, 0.42, 0, 0.62, 0.6, 0.5, P.marble, 16);
      var H = roundFigure(0, 0.92, 0, 1.0, P.marble);
      K.bar(0.44, 0.92 + H * 0.42, 0.1, 0.78, 0.92 + H * 0.78, 0.16, 0.07, P.marble, 7); K.ball(0.8, 0.92 + H * 0.8, 0.16, 0.1, 0.1, 0.1, P.marble, 7);
      thin(0.6, function () { K.bar(0.8, 0.92 + H * 0.74, 0.16, 0.84, 0.92 + H * 1.16, 0.2, 0.022, P.brass, 6); K.ball(0.845, 0.92 + H * 1.2, 0.2, 0.045, 0.08, 0.045, P.teal, 6); });
      K.bar(-0.44, 0.92 + H * 0.42, 0.1, -0.6, 0.92 + H * 0.2, 0.2, 0.07, P.marble, 7);
      thin(0.5, function () { K.ball(-0.11, 0.92 + H * 0.8, 0.27, 0.03, 0.035, 0.02, P.glaze, 6); K.ball(0.11, 0.92 + H * 0.8, 0.27, 0.03, 0.035, 0.02, P.glaze, 6); });
    }); D(22.5, 11.25, 1.15);
    at(14.75, 9.25, 0, function () { plinth(0.8, 0.5, P.stone); K.ball(0, 0.74, 0, 0.36, 0.24, 0.3, P.glaze, 10); K.ball(0.04, 1.14, 0, 0.26, 0.18, 0.24, P.verdigris, 10, { rz: 0.2 }); K.ball(-0.02, 1.44, 0.02, 0.17, 0.13, 0.16, P.glaze, 9, { rz: -0.25 }); }); D(14.75, 9.25, 0.5);
    at(16.75, 14.25, 0, function () { plinth(0.9, 0.4, P.stone, 0.5); for (var i = 0; i < 14; i++) { var a = i / 14 * TAU, b = (i + 1) / 14 * TAU; K.bar(Math.cos(a) * 0.55, 1.02 + Math.sin(a) * 0.55, 0, Math.cos(b) * 0.55, 1.02 + Math.sin(b) * 0.55, 0, 0.075, P.bronze, 7, { bottom: false, cap: false }); } }); foot(16.75, 14.25, 1.0, 0.5);
    at(26.2, 15.1, 0, function () { plinth(0.6, 0.3, P.stone); var pts = [], i; for (i = 0; i <= 14; i++) pts.push([0.14 + 0.09 * Math.sin(i * 1.15), i * 0.115]); K.lathe(0, 0.3, 0, pts, P.verdigris, 10); K.ball(0, 2.0, 0, 0.16, 0.16, 0.16, P.brass, 9); }); D(26.2, 15.1, 0.38);
    at(26.2, 7.85, 0, function () { K.cyl(0, 0, 0, 0.3, 0.27, 0.1, P.stone, 12); K.cyl(0, 0.1, 0, 0.2, 0.18, 1.0, P.stone, 12); K.cyl(0, 1.1, 0, 0.19, 0.27, 0.08, P.stone, 12); roundFigure(0, 1.18, 0, 0.44, P.marble); }); D(26.2, 7.85, 0.34);
    at(12.1, 7.9, 0, function () { K.cyl(0, 0, 0, 0.36, 0.33, 0.12, P.stone, 12); K.cyl(0, 0.12, 0, 0.26, 0.24, 0.9, P.stone, 12); K.cyl(0, 1.02, 0, 0.24, 0.2, 0.16, P.stoneDark, 7, { turn: 0.5 }); K.cyl(0.5, 0, 0.3, 0.25, 0.25, 0.3, P.stone, 12); }); D(12.1, 7.9, 0.4); D(12.6, 8.2, 0.26);
    at(16.5, 8.6, 0, function () { plinth(1.8, 0.45, P.stone, 0.7); K.ball(-0.2, 0.78, 0, 0.6, 0.32, 0.28, P.marble, 12); K.ball(0.5, 0.92, 0, 0.26, 0.26, 0.24, P.marble, 10); K.ball(-0.66, 0.66, 0.02, 0.26, 0.2, 0.2, P.marble, 9); }); foot(16.5, 8.625, 2.0, 0.75);
    at(13.6, 13.0, 0, function () { bench(1.8, P.stone); }); foot(13.6, 13.0, 1.8, 0.5);
    at(19.9, 15.45, 0, function () { plant('tree', 1.25); }); D(19.9, 15.45, 0.3); at(25.1, 15.45, 0, function () { plant('tree', 1.25); }); D(25.1, 15.45, 0.3);
    for (var pi = 0; pi < 3; pi++) for (var pj = 0; pj < 2; pj++) ctx.pool({ b: [12.6 + pi * 4.7, 8.2 + pj * 3.7, 12.6 + pi * 4.7 + 3.9, 8.2 + pj * 3.7 + 2.9], a: 0.11, f: 0.5 });
    [[22.5, 11.25, 1.3], [14.75, 9.25, 0.5], [16.75, 14.25, 0.5], [26.2, 15.1, 0.35], [26.2, 7.85, 0.35], [12.1, 7.9, 0.4], [16.5, 8.6, 0.7]].forEach(function (q) { look(q[0], q[1], q[2]); });

    // ================================================================= ANTIQUITIES
    room('antiq');
    H('fish', 1.75, 1.75); H('oldmap', 4.5, 1.7); H('feet', 9.72, 1.7); H('tiles', 9.2, 1.75, 'w'); H('oldmap2', 13.7, 1.7, 'w'); H('runners', 2.2, 1.7, 's'); stick('panel-antiq', 7.5, 1.55, 's', 0.03);
    ctx.win('antiq', 'w', 11.4, { w: 1.2, h: 1.5, y: 1.3, view: 'view2' }); [9.2, 11.4, 13.6].forEach(function (z) { beam(0.25, z, 11, z, 0.26, 0.24, '#b98f4a'); }); track(0.6, 8.05, 10.7, 8.05); track(1.3, 7.4, 1.3, 15.6); track(0.6, 14.95, 10.7, 14.95); [[2, 10], [2, 13.25], [8.9, 14.4], [5.25, 11.75]].forEach(function (q) { pendant(q[0], q[1], 2.5, P.terracotta, 0.18); });
    watcher(10.4, 'n', -1); extinguisher(13.0, 'e'); stick('gauge', 6.9, 1.3, 'n');
    at(2.0, 10.0, 0, function () { showcase(1.5, 0.7); pot('jug', -0.45, 0.83, 0, 0.9, P.terracotta, P.glaze); pot('bowl', 0, 0.83, 0, 0.9, P.clay); pot('vase', 0.45, 0.83, 0, 0.85, P.glaze, P.terracotta); }); foot(2.0, 10.0, 1.5, 0.75);
    at(2.0, 13.25, 0, function () { showcase(1.5, 0.7); thin(0.5, function () { K.ball(-0.4, 1.02, 0, 0.14, 0.18, 0.05, P.gold, 9, { rx: -0.5 }); for (var i = 0; i < 7; i++) K.cyl(0.1 + (i % 4) * 0.12, 0.83, -0.1 + Math.floor(i / 4) * 0.2, 0.04, 0.04, 0.012, i % 2 ? P.gold : P.verdigris, 8); pot('bowl', 0.5, 0.83, 0.12, 0.6, P.terracotta); }); }); foot(2.0, 13.25, 1.5, 0.75);
    at(8.9, 14.4, 0, function () { showcase(1.5, 0.7); pot('jug', 0.4, 0.83, 0, 0.95, P.clay, P.glaze); thin(0.4, function () { for (var i = 0; i < 9; i++) { var a = PI * (0.1 + i * 0.1); K.ball(-0.3 + Math.cos(a) * 0.22, 0.86, 0.05 - Math.sin(a) * 0.16, 0.028, 0.028, 0.028, i % 2 ? P.cobalt : P.gold, 5); } }); }); foot(8.9, 14.375, 1.5, 0.75);
    at(5.25, 11.75, 0, function () { showcase(1.25, 1.25, 0.86); pot('amphora', 0, 0.83, 0, 1.15, P.terracotta, P.glaze); }); foot(5.25, 11.75, 1.25, 1.25);
    at(5.0, 8.625, 0, function () { K.box(0, 0, 0, 2.1, 0.12, 0.9, P.stoneDark); K.box(0, 0.12, 0, 2.0, 0.5, 0.8, P.stone); K.box(0, 0.62, 0, 2.1, 0.1, 0.9, P.stone); K.box(0, 0.72, 0, 1.7, 0.08, 0.5, P.stone); thin(0.4, function () { for (var i = 0; i < 6; i++) K.box(-0.8 + i * 0.32, 0.22, 0.401, 0.18, 0.3, 0.01, P.stoneDark); }); }); foot(5.0, 8.625, 2.0, 0.75);
    at(0.95, 7.85, 0, function () { plinth(0.6, 0.4, P.stone); K.cyl(0, 0.4, 0, 0.2, 0.15, 0.8, P.terracotta, 10); K.ball(0, 1.36, 0, 0.19, 0.2, 0.17, P.terracotta, 9); K.cyl(0, 1.54, 0, 0.24, 0.24, 0.05, P.terracotta, 10); thin(0.5, function () { K.ball(-0.07, 1.38, 0.15, 0.03, 0.03, 0.02, P.glaze, 5); K.ball(0.07, 1.38, 0.15, 0.03, 0.03, 0.02, P.glaze, 5); }); }); D(0.95, 7.85, 0.38);
    at(10.2, 7.9, 0, function () { K.cyl(0, 0, 0, 0.42, 0.4, 0.14, P.stone, 12); pot('urn', 0, 0.14, 0, 1.45, P.clay, P.glaze); }); D(10.2, 7.9, 0.44);
    at(1.0, 15.2, 0, function () { K.cyl(0, 0.28, -0.3, 0.28, 0.28, 0.6, P.stone, 12, { rx: PI / 2, bottom: true }); }); foot(1.0, 15.25, 0.75, 0.75);
    at(10.3, 15.2, 0, function () { K.cyl(0, 0, 0, 0.34, 0.31, 0.12, P.stone, 12); K.cyl(0, 0.12, 0, 0.25, 0.23, 1.2, P.stone, 12); K.cyl(0, 1.32, 0, 0.23, 0.17, 0.14, P.stoneDark, 6, { turn: 0.3 }); }); D(10.3, 15.2, 0.36);
    at(8.6, 9.6, 0, function () { bench(1.6, P.stone); }); foot(8.6, 9.625, 1.6, 0.5);
    ctx.pool({ b: [1.2, 8.4, 9.8, 14.6], a: 0.07, f: 1 });
    [[2.0, 10.0, 0.5], [2.0, 13.25, 0.5], [8.9, 14.4, 0.5], [5.25, 11.75, 0.7], [5.0, 8.625, 0.55], [10.2, 7.9, 0.45], [10.3, 15.2, 0.35]].forEach(function (q) { look(q[0], q[1], q[2]); });

    // ================================================================= MODERN WING
    room('modern');
    H('circle', 28.3, 1.65); H('parallel', 30.1, 1.65); H('tuesday', 33.6, 1.65); H('dots', 35.6, 1.65); H('untitled', 7.8, 1.65, 'e'); H('nothing', 9.4, 1.65, 'e'); H('puddle', 14.2, 1.65, 'e'); H('six', 8.6, 1.65, 'w'); H('static', 14.2, 1.65, 'w');
    H('barcode', 32.4, 1.65, 's'); H('gemsong', 30.35, 1.65, 's'); H('floorplan', 28.6, 1.65, 's'); H('argument', 31.25, 1.42, MAP.SCREENS[2].faces.s); stick('panel-modern', 31.25, 1.45, MAP.SCREENS[2].faces.n, 0.03);
    track(27.6, 8.05, 37.1, 8.05); track(27.6, 14.95, 34.2, 14.95); track(28.3, 7.4, 28.3, 15.6); track(36.45, 7.4, 36.45, 15.6); [[30.6, 9.6], [30.6, 12.0], [34.0, 9.6], [34.0, 12.0]].forEach(function (q) { tube(q[0], q[1], 1.8, PI / 2); });
    [8.6, 10.9, 13.2].forEach(function (z) { thin(0.6, function () { K.cyl(27.25, top - 0.3, z + 0.9, 0.12, 0.12, 10.25, P.metalLight, 10, { rz: -PI / 2 }); }); }); watcher(37.0, 'n', -1); watcher(27.7, 's', -1); extinguisher(12.8, 'w');
    at(32.25, 10.0, 0, function () { K.box(0, 0, 0, 2.3, 0.14, 2.3, P.white); K.cyl(-0.55, 0.14, -0.4, 0.45, 0.001, 1.3, P.teal, 16, { cap: false }); K.ball(0.55, 0.59, 0.35, 0.45, 0.45, 0.45, P.coral, 14); K.box(0.5, 0.14, -0.6, 0.6, 0.6, 0.6, P.cobalt, { ry: 0.5 }); }); foot(32.25, 10.0, 2.5, 2.5);
    at(28.9, 14.6, 0, function () { K.box(0, 0.16, 0, 0.9, 0.9, 0.9, P.mustard, { rx: 0.62, rz: 0.62, ry: 0.3 }); thin(0.4, function () { [[-0.95, 0, 1.9, 0.06], [0.95, 0, 1.9, 0.06]].forEach(function (q) { K.box(q[0], 0.006, 0, 0.06, 0.006, 1.96, P.black, { skip: 'b' }); K.box(0, 0.006, q[0], 1.96, 0.006, 0.06, P.black, { skip: 'b' }); }); }); }); D(28.9, 14.6, 0.62);
    at(36.3, 9.0, 0, function () { K.cyl(0, 0, 0, 0.5, 0.5, 0.08, P.white, 14); K.ball(0, 0.5, 0, 0.42, 0.42, 0.42, P.cobalt, 12); K.ball(0.05, 1.18, 0, 0.3, 0.3, 0.3, P.white, 12); K.ball(-0.02, 1.66, 0.02, 0.2, 0.2, 0.2, P.coral, 10); }); D(36.3, 9.0, 0.5);
    at(31.25, 15.0, 0, function () { K.box(0, 0.12, 0, 2.0, 0.3, 0.5, P.black); K.box(0, 0, 0, 1.7, 0.12, 0.34, P.metalDark); }); foot(31.25, 15.0, 2.0, 0.5);
    ctx.pool({ b: [28.2, 8.2, 36.6, 12.4], a: 0.09, f: 1 });
    look(32.25, 10.0, 1.2); look(28.9, 14.6, 0.95); look(36.3, 9.0, 0.5);

    // ================================================================= JEWEL ROOM
    room('jewel');
    H('lady', 39.7, 1.6); H('diamond', 43.0, 1.6); H('ring', 11.3, 1.6, 'e'); H('guardian', 39.2, 1.6, 's'); stick('panel-jewel', 44.05, 1.5, 's', 0.03);
    rose(41.4, 11.0, 0.9, '#3a4066'); pendant(41.4, 11.0, 2.45, P.brass, 0.24); [[44.4, 9.0], [44.4, 13.6], [38.4, 8.6], [38.4, 14.4]].forEach(function (q) { pendant(q[0], q[1], 2.3, P.brassDark, 0.13); }); (function () { for (var i = 0; i < 46; i++) { var x = 38.1 + R() * 6.5, z = 7.4 + R() * 8.2, q = 0.02 + R() * 0.03; shine(x, top - 0.008, z, q, q, '#fff0c4'); } })();
    watcher(44.6, 'n', -1); watcher(38.2, 's', 1);
    at(41.4, 11.0, 0, function () {
      K.cyl(0, 0, 0, 0.6, 0.56, 0.12, P.black, 8, { turn: PI / 8 }); K.cyl(0, 0.12, 0, 0.5, 0.5, 0.78, P.black, 8, { turn: PI / 8 }); K.cyl(0, 0.9, 0, 0.56, 0.56, 0.05, P.brass, 8, { turn: PI / 8 });
      G.cyl(0, 0.95, 0, 0.46, 0.46, 0.62, P.glass, 12);
      K.ball(0, 1.02, 0, 0.3, 0.09, 0.3, P.velvet, 10);
      thin(0.5, function () {
        K.cyl(0, 1.09, 0, 0.17, 0.19, 0.12, P.gold, 10, { cap: false });
        for (var i = 0; i < 5; i++) { var a = i / 5 * TAU; K.cyl(Math.cos(a) * 0.18, 1.21, Math.sin(a) * 0.18, 0.04, 0.001, 0.12, P.gold, 5, { cap: false }); gem(Math.cos(a + 0.6) * 0.19, 1.12, Math.sin(a + 0.6) * 0.19, 0.035, P.gems[i]); }
        K.ball(0, 1.2, 0, 0.14, 0.1, 0.14, P.velvet, 8);
      });
    }); D(41.4, 11.0, 0.6);
    barrier([[40.3, 9.9], [42.5, 9.9], [42.5, 12.1], [40.3, 12.1]], true);
    function jewels() { thin(0.4, function () { for (var i = 0; i < 6; i++) { var x = -0.5 + i * 0.2; K.cyl(x, 0.83, 0, 0.06, 0.07, 0.05, P.velvet, 8); gem(x, 0.88, 0, 0.045 + (i % 3) * 0.012, P.gems[i % 6]); } }); }
    at(44.5, 9.0, -PI / 2, function () { showcase(1.4, 0.6, 0.45, P.black); jewels(); }); foot(44.625, 9.0, 0.75, 1.5);
    at(44.5, 13.6, -PI / 2, function () { showcase(1.4, 0.6, 0.45, P.black); jewels(); }); foot(44.625, 13.625, 0.75, 1.5);
    at(38.25, 8.6, PI / 2, function () { showcase(1.4, 0.6, 0.45, P.black); jewels(); }); foot(38.125, 8.625, 0.75, 1.5);
    at(38.25, 14.4, PI / 2, function () { showcase(1.4, 0.6, 0.45, P.black); jewels(); }); foot(38.125, 14.375, 0.75, 1.5);
    ctx.pool({ x: 41.4, z: 11.0, r: 1.3, a: 0.3, f: 0.8 }); ctx.pool({ b: [38.8, 7.1, 44.0, 8.0], a: 0.16, f: 0.6 });
    [[44.4, 9.0], [44.4, 13.6], [38.4, 8.6], [38.4, 14.4]].forEach(function (p) { ctx.pool({ x: p[0], z: p[1], r: 0.8, a: 0.2, f: 0.6 }); });
    look(41.4, 11.0, 1.25); look(44.6, 9.0, 0.4); look(44.6, 13.6, 0.4); look(38.15, 8.6, 0.4); look(38.15, 14.4, 0.4);

    // ================================================================= STAFF CORRIDOR
    room('corridor');
    H('notice', 16.6, 1.5); stick('safety', 24.6, 1.55, 'n'); stick('safety', 26.0, 1.55, 's'); H('rota', 37.6, 1.5, 's');
    [2.6, 6.8, 11.0, 15.2, 19.4, 23.6, 27.8, 32.0, 36.2, 40.4, 43.6].forEach(function (x) { tube(x, 5.6, 1.5); });
    thin(0.6, function () { K.cyl(0.25, 2.42, 4.68, 0.06, 0.06, 44.75, P.metalLight, 8, { rz: -PI / 2 }); K.cyl(0.25, 2.46, 4.86, 0.035, 0.035, 44.75, '#b98a5e', 7, { rz: -PI / 2 }); for (var x = 1.6; x < 45; x += 3.1) K.box(x, 2.34, 4.76, 0.05, 0.24, 0.34, P.metalDark); });
    extinguisher(17.4, 's'); extinguisher(35.2, 's'); vent(22.4, 0.3, 0.7, 0.4, 's'); watcher(0.9, 's', -1); watcher(44.4, 's', 1); switches(27.0, 's');
    at(10.4, 4.95, 0, function () { thin(0.6, function () { K.box(0, 0.14, 0, 0.9, 0.04, 0.5, P.metal); K.box(0, 0.54, 0, 0.9, 0.04, 0.5, P.metal); [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { K.box(sx * 0.42, 0, sz * 0.22, 0.03, 0.9, 0.03, P.metalDark); }); }); K.box(-0.2, 0.58, 0, 0.3, 0.22, 0.3, P.card); K.box(0.22, 0.58, 0.02, 0.26, 0.14, 0.26, P.crate); K.box(0, 0.18, 0, 0.5, 0.2, 0.36, P.card); }); }); foot(10.4, 4.875, 1.0, 0.75);
    at(17.9, 5.0, 0, function () { K.cyl(0, 0, 0, 0.16, 0.2, 0.3, P.warn, 10, { top: P.water }); thin(0.5, function () { K.bar(0.05, 0.1, 0, 0.3, 1.2, -0.2, 0.016, P.wood, 5); }); }); D(17.9, 5.0, 0.22);
    at(18.8, 5.35, 0.3, function () { aframe(null); }); D(18.8, 5.35, 0.24);
    at(42.6, 4.78, 0, function () { lockers(5, P.kitchen); }); foot(42.625, 4.75, 2.0, 0.5);
    at(34.9, 4.95, 0, function () { for (var i = 0; i < 4; i++) { K.push(0, i * 0.1, 0, 0); chair(P.metal); K.pop(); } }); D(34.9, 4.95, 0.28);
    at(36.6, 4.85, 0, function () { K.box(0, 0, 0, 0.34, 0.9, 0.34, P.white); K.cyl(0, 0.9, 0, 0.13, 0.13, 0.36, P.water, 10); }); D(36.6, 4.85, 0.22);
    at(2.0, 5.0, 0.2, function () { crate(0.7); }); foot(2.0, 5.0, 0.75, 0.75);

    // ================================================================= LOADING DOCK and YARD
    room('dock');
    stick('safety', 7.75, 1.6, 'n'); tube(2.8, 2.3, 1.8); tube(6.4, 2.3, 1.8); [0.9, 3.4].forEach(function (z) { beam(0.25, z, 9, z, 0.16, 0.26, P.metalDark); }); extinguisher(7.4, 's'); thin(0.7, function () { K.cyl(2.5, 2.95, 0.42, 0.17, 0.17, 4, P.metal, 12, { rz: -PI / 2, bottom: true }); [2.42, 6.42].forEach(function (x) { K.box(x + 0.04, 0, 0.32, 0.12, 2.95, 0.14, P.metalDark); }); });
    at(1.0, 3.6, 0, function () { crate(1.0); K.push(0.05, 1.0, 0, 0.3); crate(0.6); K.pop(); }); foot(1.0, 3.625, 1.0, 1.0);
    at(1.1, 2.5, 0.1, function () { crate(0.8); }); foot(1.125, 2.5, 0.75, 0.75);
    at(8.5, 3.95, 0, function () { K.box(0, 0, 0, 1.4, 1.2, 0.16, P.crate, { rx: -0.14 }); K.box(0, 0.5, 0.02, 1.44, 0.08, 0.2, P.crateDark, { rx: -0.14 }); }); foot(8.5, 4.0, 1.0, 0.5);
    at(8.0, 0.9, 0, function () { thin(0.6, function () { K.box(0, 0, 0, 1.1, 0.12, 0.9, P.crateDark); K.box(-0.22, 0.12, 0, 0.5, 0.4, 0.6, P.card); K.box(0.3, 0.12, 0.05, 0.4, 0.3, 0.5, P.card); K.box(-0.1, 0.52, 0, 0.36, 0.28, 0.4, P.crate); }); }); foot(8.0, 0.875, 1.25, 1.0);
    at(1.0, 0.95, 0.5, function () { thin(0.7, function () { K.box(0, 0, 0.14, 0.42, 0.03, 0.3, P.metal); K.bar(-0.18, 0.03, 0, -0.18, 1.15, -0.2, 0.02, P.teal, 5); K.bar(0.18, 0.03, 0, 0.18, 1.15, -0.2, 0.02, P.teal, 5); K.bar(-0.18, 1.15, -0.2, 0.18, 1.15, -0.2, 0.02, P.teal, 5); K.cyl(-0.26, 0.1, -0.04, 0.1, 0.1, 0.05, P.tyre, 8, { rz: PI / 2 }); K.cyl(0.21, 0.1, -0.04, 0.1, 0.1, 0.05, P.tyre, 8, { rz: PI / 2 }); }); }); D(1.0, 0.95, 0.3);
    thin(0.3, function () { for (var i = 0; i < 9; i++) K.box(2.9 + i * 0.4, 0.004, 0.72, 0.12, 0.006, 0.8, P.warn, { ry: 0.6, skip: 'b' }); });
    room('yard');
    var FB = ctx.outWall('yard', 'back'); ctx.wall('yard', FB, MAP.ROOF, MAP.PAL.outside, ctx.doorOps(FB, ['shutter']));
    ctx.onWall('yard', 4.5, FB, function (K) { K.line = 0.8; K.box(0, 2.7, 0.09, 4.4, 0.42, 0.18, P.metalDark); K.box(-2.12, 0, 0.07, 0.24, 2.7, 0.14, P.warn); K.box(2.12, 0, 0.07, 0.24, 2.7, 0.14, P.warn); K.line = 1; }); stick('safety', 7.6, 1.6, FB, 0.03);
    ctx.onWall('yard', 9.3, FB, function (K) { K.line = 0.7; K.cyl(0, 0, 0.12, 0.06, 0.06, 5.2, P.metal, 8); [1.2, 3.0, 4.6].forEach(function (y) { K.box(0, y, 0.08, 0.2, 0.05, 0.16, P.metalDark); }); K.line = 1; }); ctx.onWall('yard', 22, FB, function (K) { K.box(0, 5.1, 0.1, 45.4, 0.3, 0.2, P.stone); });
    at(4.5, -2.85, 0, function () {            // the van, backed up to the shutter with its doors open
      K.box(0, 0.5, 0.45, 1.9, 1.75, 2.9, P.van); K.box(0, 0.5, -1.65, 1.84, 1.2, 1.3, P.van); K.box(0, 1.15, -2.31, 1.6, 0.5, 0.02, P.screen); K.box(0, 0.3, 0, 1.94, 0.24, 4.5, P.metalDark);
      thin(0.5, function () { K.box(0.96, 0.95, 0.45, 0.02, 0.34, 2.9, P.teal); K.box(-0.96, 0.95, 0.45, 0.02, 0.34, 2.9, P.teal); K.box(0.93, 1.2, -1.75, 0.02, 0.4, 0.7, P.screen); K.box(-0.93, 1.2, -1.75, 0.02, 0.4, 0.7, P.screen); });
      [[-1, -1.5], [1, -1.5], [-1, 1.2], [1, 1.2]].forEach(function (w) { K.cyl(w[0] * 0.98 + (w[0] > 0 ? 0 : 0.22), 0.34, w[1], 0.34, 0.34, 0.22, P.tyre, 12, { rz: PI / 2, bottom: true }); });
      K.box(1.38, 0.5, 2.2, 0.9, 1.7, 0.05, P.van, { ry: 1.15 }); K.box(-1.38, 0.5, 2.2, 0.9, 1.7, 0.05, P.van, { ry: -1.15 });
      K.box(0, 0.56, 1.5, 1.7, 0.02, 0.7, P.metalDark); K.box(0.3, 0.58, 1.5, 0.7, 0.7, 0.6, P.crate);
    }); ctx.block(3.5, -5, 5.5, -0.95);
    at(10.4, -0.6, 0, function () { K.box(0, 0, 0, 0.62, 1.0, 0.72, P.leafDark); K.box(0, 1.0, 0, 0.68, 0.08, 0.78, P.black); }); at(11.2, -0.6, 0, function () { K.box(0, 0, 0, 0.62, 1.0, 0.72, P.cobalt); K.box(0, 1.0, 0, 0.68, 0.08, 0.78, P.black); }); ctx.block(10.0, -1.0, 11.6, -0.2);
    at(8.5, -3.6, 0.15, function () { for (var i = 0; i < 4; i++) K.box(0, i * 0.15, 0, 1.2, 0.12, 1.0, i % 2 ? P.crateDark : P.crate, { ry: (i % 2) * 0.08 }); }); foot(8.5, -3.6, 1.25, 1.25);
    at(6.1, -5.3, 0, function () { hedge(12.2, 0.5, 1.0); }); at(12.3, -2.6, 0, function () { hedge(0.5, 5.6, 1.0); }); at(0, -2.6, 0, function () { hedge(0.5, 5.6, 1.0); });

    // ================================================================= THE STORES
    room('stores');
    tube(11.2, 2.4, 1.6); tube(15.6, 2.4, 1.6); vent(17.0, 0.3, 0.7, 0.45, 's'); extinguisher(14.0, 's'); H('hay2', 14.6, 1.35, 's', { unlit: 1 });
    at(11.0, 0.52, 0, function () { shelfUnit(2.6, 1.8, 0.5, 4, 'boxes'); }); foot(11.0, 0.5, 2.75, 0.5);
    at(15.2, 0.7, 0, function () {                                    // a rack of wrapped pictures
      K.box(0, 0, -0.3, 3.2, 0.1, 0.9, P.woodDark); [-1.55, -0.5, 0.55, 1.55].forEach(function (x) { K.box(x, 0.1, -0.5, 0.06, 1.3, 0.06, P.woodDark); });
      thin(0.5, function () { var x = -1.4; while (x < 1.35) { var w = 0.5 + R() * 0.6, hgt = 0.6 + R() * 0.6; K.box(x + w / 2, 0.1, -0.3 + R() * 0.2, w, hgt, 0.06, R() < 0.5 ? P.card : P.sheet, { rx: -0.16 }); x += w * 0.55 + 0.12; } });
    }); foot(15.2, 0.625, 3.25, 0.75);
    at(11.1, 3.8, 0, function () { K.cyl(0, 0, 0, 0.36, 0.3, 0.1, P.sheet, 10); K.ball(0, 0.5, 0, 0.36, 0.5, 0.34, P.sheet, 10); K.ball(0, 1.2, 0, 0.24, 0.3, 0.23, P.sheet, 9); K.cyl(0, 0.06, 0, 0.44, 0.34, 0.3, P.sheet, 9, { cap: false }); }); D(11.1, 3.8, 0.36);
    at(16.6, 4.0, 0, function () { thin(0.6, function () { K.bar(-0.2, 0, -0.2, -0.2, 1.9, 0.2, 0.02, P.metal, 5); K.bar(0.2, 0, -0.2, 0.2, 1.9, 0.2, 0.02, P.metal, 5); for (var i = 1; i < 7; i++) K.bar(-0.2, i * 0.27, -0.2 + i * 0.057, 0.2, i * 0.27, -0.2 + i * 0.057, 0.014, P.metal, 4); }); }); foot(16.625, 4.0, 0.75, 0.5);
    at(15.0, 3.7, -0.2, function () { crate(0.75); }); foot(15.0, 3.75, 0.75, 0.75);

    // ================================================================= SECURITY OFFICE
    room('security');
    H('cctv', 22.3, 1.6); H('keys', 19.5, 1.5); tube(20.4, 2.4, 1.4); tube(23.4, 2.4, 1.4); stick('plan', 23.4, 1.5, 's', 0.03); ctx.glow('security', 'pool', [[20.6, 0.034, 3.0], [24.0, 0.034, 3.0], [24.0, 0.034, 0.4], [20.6, 0.034, 0.4]], '#9fd6cc', 0.2);
    at(22.3, 0.66, 0, function () { desk(2.8, 0.75, P.metalLight); thin(0.5, function () { K.box(-0.7, 0.73, 0.1, 0.44, 0.02, 0.16, P.black); K.box(0.4, 0.73, 0.1, 0.44, 0.02, 0.16, P.black); K.cyl(1.1, 0.73, 0.05, 0.045, 0.05, 0.1, P.coral, 8, { top: P.coffee }); K.box(-1.15, 0.73, 0, 0.2, 0.07, 0.24, P.black); }); }); foot(22.3, 0.75, 2.75, 1.0);
    at(21.55, 1.8, PI, function () { officeChair(P.cobalt); }); D(21.55, 1.8, 0.26); at(23.1, 1.75, PI - 0.4, function () { officeChair(P.cobalt); }); D(23.1, 1.75, 0.26);
    at(24.55, 0.62, 0, function () { K.box(0, 0, 0, 0.5, 1.2, 0.6, P.metal); thin(0.4, function () { for (var i = 0; i < 3; i++) K.box(0, 0.2 + i * 0.36, 0.301, 0.24, 0.04, 0.012, P.metalDark); }); }); foot(24.625, 0.625, 0.75, 0.75);
    at(24.72, 3.3, -PI / 2, function () { lockers(3, P.metal); }); foot(24.75, 3.3, 0.5, 1.2);
    at(18.75, 3.8, 0, function () { plant('bush', 0.9); }); D(18.75, 3.8, 0.24);

    // ================================================================= CONSERVATION STUDIO
    room('studio');
    H('chart', 28.9, 1.55); [27.0, 30.4, 33.8].forEach(function (x) { tube(x, 2.2, 1.8); }); stick('safety', 31.0, 1.55, 's'); H('figure', 32.0, 1.5, 's', { unlit: 1 }); H('half', 33.6, 1.5, 's', { unlit: 1 }); extinguisher(30.5, 's');
    at(26.6, 0.48, 0, function () { shelfUnit(2.2, 1.7, 0.4, 4, 'jars'); }); foot(26.625, 0.5, 2.25, 0.5);
    at(26.75, 2.6, 0, function () {
      K.box(0, 0.74, 0, 2.2, 0.06, 1.0, P.woodLight); [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { K.box(sx * 0.98, 0, sz * 0.4, 0.08, 0.74, 0.08, P.wood); }); });
      K.box(-0.25, 0.8, 0, 0.86, 0.03, 0.66, P.cream);
      ctx.pic(here, 'figure', [world(-0.65, 0.834, 0.31), world(0.15, 0.834, 0.31), world(0.15, 0.834, -0.31), world(-0.65, 0.834, -0.31)]);
      thin(0.5, function () { for (var i = 0; i < 4; i++) K.cyl(0.55 + (i % 2) * 0.2, 0.8, -0.2 + Math.floor(i / 2) * 0.3, 0.06, 0.06, 0.12, P.glass, 7, { top: P.goods[i] }); K.bar(0.9, 0.8, 0.3, 0.6, 0.83, 0.38, 0.012, P.wood, 4); });
      K.push(0.92, 0.8, -0.34, 0); lamp(0.55, P.metalDark); K.pop();
    }); foot(26.75, 2.625, 2.25, 1.25);
    at(31.3, 1.35, 0, function () { easel('half'); }); D(31.3, 1.3, 0.4); at(31.3, 2.3, 0, function () { stool(P.wood); }); D(31.3, 2.3, 0.2);
    at(33.6, 1.45, 0, function () {
      thin(0.3, function () { K.box(0, 0.004, 0.2, 1.9, 0.008, 1.7, P.sheet, { skip: 'b' }); for (var i = 0; i < 14; i++) K.cyl((R() - 0.5) * 1.6, 0.012, 0.2 + (R() - 0.5) * 1.4, 0.04 + R() * 0.05, 0.04, 0.004, pick(P.goods), 7); });
      easel('fresh');
      thin(0.5, function () { K.cyl(-0.6, 0, 0.55, 0.09, 0.1, 0.18, P.metalLight, 8, { top: P.teal }); K.cyl(-0.36, 0, 0.72, 0.09, 0.1, 0.18, P.metalLight, 8, { top: P.coral }); K.cyl(0.62, 0, 0.5, 0.09, 0.1, 0.18, P.metalLight, 8, { top: P.mustard }); });
    }); D(33.6, 1.4, 0.4);
    at(34.55, 2.45, -0.25, function () { aframe('wet'); }); D(34.55, 2.45, 0.26);
    at(35.5, 0.62, 0, function () { counter(0.9, 0.6, 0.9, P.white, P.steel); thin(0.5, function () { K.box(0, 0.9, 0, 0.6, 0.02, 0.4, P.metalDark); K.bar(0, 0.9, -0.22, 0, 1.16, -0.22, 0.02, P.steel, 5); K.bar(0, 1.16, -0.22, 0, 1.16, -0.05, 0.02, P.steel, 5); }); }); foot(35.5, 0.625, 1.0, 0.75);

    // ================================================================= STAFF ROOM
    room('staff');
    H('rota', 38.3, 1.5); tube(38.6, 2.3, 1.5); tube(42.6, 2.3, 1.5); stick('clock', 43.4, 1.95, 's', 0.05); switches(38.8, 's');
    at(42.9, 0.58, 0, function () {
      counter(3.6, 0.6, 0.92, P.sage, P.steel);
      thin(0.5, function () { K.cyl(-1.3, 0.92, 0, 0.09, 0.11, 0.2, P.steel, 8); K.ball(-1.3, 1.14, 0, 0.03, 0.03, 0.03, P.black, 5); K.box(-0.5, 0.92, -0.05, 0.5, 0.3, 0.36, P.white); K.box(-0.5, 0.97, 0.132, 0.3, 0.2, 0.01, P.screen); K.box(0.6, 0.92, 0, 0.6, 0.02, 0.4, P.metalDark); for (var i = 0; i < 4; i++) K.cyl(1.2 + (i % 2) * 0.13, 0.92, -0.08 + Math.floor(i / 2) * 0.14, 0.045, 0.05, 0.1, P.goods[i], 7); });
    }); foot(42.9, 0.625, 3.75, 0.75);
    at(40.3, 0.6, 0, function () { K.box(0, 0, 0, 0.66, 1.7, 0.64, P.white); thin(0.4, function () { K.box(0.24, 0.9, 0.325, 0.03, 0.4, 0.02, P.metalDark); K.box(0, 1.15, 0.321, 0.66, 0.015, 0.01, P.metalDark); }); }); foot(40.375, 0.625, 0.75, 0.75);
    at(36.8, 0.68, 0, function () { K.box(0, 0, 0, 0.9, 1.8, 0.7, P.cobalt); K.box(-0.1, 0.5, 0.351, 0.56, 1.1, 0.01, P.screen); thin(0.4, function () { for (var j = 0; j < 4; j++) for (var i = 0; i < 3; i++) K.box(-0.28 + i * 0.18, 0.62 + j * 0.25, 0.36, 0.1, 0.14, 0.01, pick(P.goods)); K.box(0.32, 1.1, 0.351, 0.12, 0.3, 0.01, P.metalLight); }); }); foot(36.75, 0.75, 1.0, 1.0);
    at(44.45, 2.9, -PI / 2, function () { sofa(1.9, P.cushionWarm, P.cream); }); foot(44.5, 2.9, 1.0, 2.0);
    at(43.0, 2.9, 0, function () { K.box(0, 0.3, 0, 0.6, 0.05, 1.0, P.woodLight); [-1, 1].forEach(function (sz) { K.box(0, 0, sz * 0.4, 0.5, 0.3, 0.05, P.wood); }); thin(0.5, function () { K.box(0, 0.35, 0.1, 0.3, 0.02, 0.4, P.paper, { ry: 0.3 }); K.cyl(0.1, 0.35, -0.3, 0.045, 0.05, 0.09, P.teal, 7, { top: P.coffee }); }); }); foot(43.0, 2.875, 0.75, 1.0);
    cafeSet(37.6, 3.4, 2, 2.2, P.metal);

    // ================================================================= FORECOURT and the grounds
    room('steps');
    var FF = ctx.outWall('steps', 'front');
    ctx.wall('steps', FF, MAP.ROOF, MAP.PAL.outside, ctx.doorOps(FF, ['main']));
    K.push(0, 0, 33.25, 0); thin(0.9, function () {
      var L = 45.25, x, xs = [0.2, 11.2, 40.1, 45.05];
      [[0, 21], [24, L]].forEach(function (q) { K.box((q[0] + q[1]) / 2, 0, 0.05, q[1] - q[0], 0.62, 0.1, P.stoneDark, { skip: 'bn' }); K.box((q[0] + q[1]) / 2, 0.62, 0.035, q[1] - q[0], 0.08, 0.07, P.stone, { skip: 'n' }); });
      K.box(L / 2, 4.55, 0.06, L + 0.12, 0.16, 0.12, P.stone, { skip: 'n' }); K.box(L / 2, 5.12, 0.11, L + 0.22, 0.14, 0.22, P.stone, { skip: 'n' }); K.box(L / 2, 5.26, 0.16, L + 0.32, 0.16, 0.32, P.stone, { skip: 'n' });
      xs.forEach(function (x) { K.box(x, 0.7, 0.05, 0.5, 3.85, 0.1, P.stone, { skip: 'n' }); K.box(x, 4.3, 0.07, 0.6, 0.25, 0.14, P.stone, { skip: 'n' }); K.box(x, 0, 0.08, 0.62, 0.7, 0.16, P.stoneDark, { skip: 'n' }); });
      ctx.facade.forEach(function (w) {     // the outsides of the windows the rooms inside asked for
        var y = w.y; ctx.pic('steps', 'pane', [[w.x - w.w / 2, y, 33.27], [w.x + w.w / 2, y, 33.27], [w.x + w.w / 2, y + w.h, 33.27], [w.x - w.w / 2, y + w.h, 33.27]]);
        [-1, 1].forEach(function (d) { K.box(w.x + d * (w.w / 2 + 0.07), y - 0.06, 0.05, 0.14, w.h + 0.12, 0.1, P.stone, { skip: 'n' }); }); K.box(w.x, y + w.h, 0.07, w.w + 0.44, 0.18, 0.14, P.stone, { skip: 'n' }); K.box(w.x, y - 0.12, 0.09, w.w + 0.4, 0.12, 0.18, P.stone, { skip: 'n' }); K.box(w.x, y, 0.035, 0.05, w.h, 0.04, P.white, { skip: 'n' }); [1, 2].forEach(function (i) { K.box(w.x, y + w.h * i / 3 - 0.02, 0.035, w.w, 0.04, 0.036, P.white, { skip: 'n' }); });
      });
      // the porch: two columns, a deep lintel with the name on it, and a gable
      K.box(22.5, 3.2, 0.72, 5.9, 0.62, 1.44, P.stone); K.box(22.5, 3.82, 0.76, 6.2, 0.12, 1.56, P.stone);
      K.quad([[19.5, 3.94, 1.3], [25.5, 3.94, 1.3], [22.5, 5.0, 1.3], [22.5, 5.0, 1.3]], P.marble); K.quad([[19.5, 3.94, 0], [19.5, 3.94, 1.3], [22.5, 5.0, 1.3], [22.5, 5.0, 0]], P.stoneDark); K.quad([[25.5, 3.94, 1.3], [25.5, 3.94, 0], [22.5, 5.0, 0], [22.5, 5.0, 1.3]], P.stoneDark);
      [-1, 1].forEach(function (d) { K.box(22.5 + d * 1.52, 4.4, 0.76, 3.32, 0.14, 1.56, P.stone, { rz: -d * 0.34 }); });
      K.cyl(22.5, 4.32, 1.3, 0.26, 0.26, 0.04, P.brass, 16, { rx: PI / 2 });
      [18.05, 27.0].forEach(function (x) { K.bar(x, 2.3, 0.08, x, 2.3, 0.3, 0.02, P.metalDark, 6); K.cyl(x, 1.98, 0.3, 0.07, 0.11, 0.28, P.cream, 6); K.cyl(x, 2.26, 0.3, 0.14, 0.02, 0.1, P.metalDark, 6); });
    }); K.pop();
    stick('name', 22.5, 3.51, { ox: 0, oz: 34.69, dx: 1, dz: 0, nx: 0, nz: 1, L: 45.25, ry: 0, side: 'n' }, 0.02); stick('banner2', 30.1, 2.35, FF, 0.05); stick('banner', 15.1, 2.35, FF, 0.05);
    [[19.95, 34.35], [25.05, 34.35]].forEach(function (p) { at(p[0], p[1], 0, function () { column(0.26, 3.2, P.stone); }); D(p[0], p[1], 0.4); });
    [[18.75, 34.05], [26.25, 34.05]].forEach(function (p) { at(p[0], p[1], 0, function () { K.box(0, 0, 0, 0.8, 0.5, 0.8, P.stone); K.ball(0, 0.82, 0, 0.44, 0.4, 0.44, P.leaf, 10); K.ball(0.2, 0.72, 0.16, 0.26, 0.24, 0.26, P.leafLight, 8); K.ball(-0.2, 0.7, -0.1, 0.26, 0.24, 0.26, P.leafDark, 8); }); foot(p[0], p[1], 0.75, 0.75); });
    at(16.5, 33.8, 0, function () { bench(1.8); }); foot(16.5, 33.75, 1.8, 0.5); at(28.9, 33.8, 0, function () { bench(1.8); }); foot(28.9, 33.75, 1.8, 0.5);
    at(14.0, 36.9, 0, lampPost); D(14.0, 36.9, 0.16); at(31.25, 36.9, 0, lampPost); D(31.25, 36.9, 0.16);
    at(22.5, 35.4, 0, function () { thin(0.4, function () { K.box(0, 0.004, 0, 3.4, 0.008, 2.4, P.stoneDark, { skip: 'b' }); K.box(0, 0.01, 0, 3.0, 0.008, 2.0, P.stone, { skip: 'b' }); }); });
    stand(19.4, 36.3, PI * 0.8); stand(20.6, 36.6, -PI * 0.7); stand(26.0, 35.9, PI); stand(29.5, 35.6, PI * 0.9);
    // the forecourt's open sides: hedges down both flanks and a chained row of bollards along the street, so the edge of the map is something you can see
    at(12.7, 35.98, 0, function () { hedge(0.6, 3.25, 0.8); }); at(32.55, 35.98, 0, function () { hedge(0.6, 3.25, 0.8); });
    (function () {
      var xs = [], x, i; for (x = 13.35; x <= 31.95; x += 2.325) xs.push(x);
      xs.forEach(function (x) { K.cyl(x, 0, 37.78, 0.14, 0.12, 0.62, P.stoneDark, 8); K.ball(x, 0.64, 37.78, 0.14, 0.09, 0.14, P.stone, 8); });
      thin(0.5, function () { for (i = 0; i < xs.length - 1; i++) { var m = (xs[i] + xs[i + 1]) / 2; K.bar(xs[i], 0.52, 37.78, m, 0.36, 37.78, 0.022, P.metalDark, 5); K.bar(m, 0.36, 37.78, xs[i + 1], 0.52, 37.78, 0.022, P.metalDark, 5); } });
    })();
    room('grounds');
    ctx.wall('grounds', ctx.outWall('grounds', 'west'), MAP.ROOF, MAP.PAL.outside); ctx.wall('grounds', ctx.outWall('grounds', 'east'), MAP.ROOF, MAP.PAL.outside);
    (function () {                          // the street across the road: a terrace of tall houses, no two the same colour
      var x = -16, i = 0, cols = ['#d8a58c', '#cdb9a0', '#a9b9bd', '#d9c290', '#c4a3a0', '#b3bf9f', '#d6cbb8'], w, h, c, a, b;
      while (x < 62) {
        w = 4.6 + R() * 2.2; h = 6.2 + R() * 2.4; c = cols[i++ % cols.length]; at(x + w / 2, 51.5, 0, function () {
          K.box(0, 0, 0, w, h, 5, c, { skip: 'b' }); K.box(0, h, -2.4, w + 0.16, 0.24, 0.4, P.cream, { skip: 's' }); K.box(0, h, 0, w - 0.3, 0.9, 4, P.slate || '#6d7480', { skip: 'b' });
          thin(0.7, function () { for (b = 0; b < 3; b++) for (a = 0; a < 3; a++) { if (b === 0 && a === 1) continue; var wx = (a - 1) * w * 0.3, wy = 0.95 + b * (h - 1.1) / 3; K.box(wx, wy, -2.52, 0.86, 1.2, 0.06, P.cream, { skip: 'bs' }); K.box(wx, wy + 0.08, -2.56, 0.7, 1.04, 0.05, '#5d7486', { skip: 'tbsew' }); K.box(wx, wy - 0.08, -2.58, 1.0, 0.08, 0.16, P.cream, { skip: 'bs' }); }
            K.box(0, 0, -2.53, 1.1, 2.1, 0.08, P.cream); K.box(0, 0, -2.58, 0.86, 1.95, 0.06, pick(P.coats)); K.ball(-0.28, 1.0, -2.63, 0.04, 0.04, 0.04, P.brass, 6); K.box(0, 0, -2.85, 1.3, 0.14, 0.5, P.stone); });
        }); x += w;
      }
      for (x = -12; x < 60; x += 9.5) at(x, 47, 0, lampPost);
      [[9, 44.2, '#4f7f9a'], [33, 41.0, '#c06a3e'], [-3, 41.0, '#7d9463']].forEach(function (q) { at(q[0], q[1], q[1] > 42 ? PI / 2 : -PI / 2, function () {        // parked cars, round like everything else
        K.rbox(0, 0.24, 0, 1.6, 0.56, 3.5, 0.18, q[2]); K.rbox(0, 0.72, -0.15, 1.4, 0.58, 1.9, 0.24, q[2]); thin(0.6, function () { K.rbox(0, 0.8, -0.15, 1.44, 0.36, 1.5, 0.1, '#3a4a55'); K.rbox(0, 0.8, -0.15, 1.2, 0.36, 1.94, 0.1, '#3a4a55'); [[-1, 1.1], [1, 1.1], [-1, -1.1], [1, -1.1]].forEach(function (c) { K.cyl(c[0] * 0.8 + 0.1, 0.32, c[1], 0.32, 0.32, 0.2, P.tyre, 12, { rz: PI / 2, bottom: true }); }); K.ball(-0.5, 0.56, 1.72, 0.12, 0.12, 0.06, P.cream, 8); K.ball(0.5, 0.56, 1.72, 0.12, 0.12, 0.06, P.cream, 8); K.box(0, 0.3, 1.74, 1.5, 0.12, 0.12, P.metalLight); }); }); });
    })();
    [[-3, 2], [-3.5, 10], [-2.8, 18], [-3.6, 26], [-3, 33], [48, 3], [48.6, 11], [47.8, 19], [48.5, 27], [48, 34], [6, 35.8], [10.5, 36.4], [35, 36], [39.5, 35.6], [43.6, 36.3], [16, -8], [24, -7.5], [32, -8.2], [40, -7.6], [2, 36.2], [-7, 14], [52, 22], [-7.5, 30], [52.5, 7]].forEach(function (p, i) { at(p[0], p[1], i, function () { outTree(0.9 + (i % 3) * 0.18); }); });
    at(6.4, 34.0, 0, function () { hedge(12.6, 0.7, 0.8); }); at(38.9, 34.0, 0, function () { hedge(12.6, 0.7, 0.8); });
    wayfinding(); room('grounds');
    at(22.5, 42.6, 0, function () { thin(0.3, function () { for (var i = -12; i <= 12; i++) K.box(i * 4.2, -0.016, 0, 1.8, 0.006, 0.16, P.cream, { skip: 'b' }); }); });
  };
  WP.dress.P = P;
})();
