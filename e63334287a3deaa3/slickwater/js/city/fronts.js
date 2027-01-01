/*
 * Real shapes on the fronts near you (RP.Fronts): fire escapes, metal and stone cornices, window units, awnings, door canopies,
 * area railings and steps, balconies, sidewalk sheds. The walls themselves are flat (facade.js): RP.Facade.lay and RP.Facade.look give this file
 * the same bays, floors and colours as the shader has, so everything sits on the window or door it belongs to. If you change how facade.js lays
 * a wall out, change RP.Facade.lay with it (and the shader's dice, h11 and h21 here).
 *
 *   wall(t, o, S, L)   one wall of a tile: what goes on it. S: the set the things go in, L: solid boxes to come
 *   Tiles are worked through a little at a time (B.MS milliseconds a frame), the nearest first; 'near' and 'far' (collide.js) bring
 *   and take the solid boxes.
 */
(function () {
  'use strict';
  var P = RP.Pool, F = RP.Furniture, S = RP.Shape, B = RP.Fronts = { MS: 1.5 }, L = P.LAYER, W = [1, 1, 1], fr = Math.fround, box = F.geo.box, lv = F.geo.lv;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  // the shader's own dice, in single precision as there
  function fract(v) { return v - Math.floor(v); }
  var K1 = fr(0.1031), K2 = fr(0.1030), K3 = fr(33.33);
  function h11(p) { p = fr(fr(p) * K1); p = fr(p - Math.floor(p)); p = fr(p * fr(p + K3)); p = fr(p * fr(p + p)); return fr(p - Math.floor(p)); }
  function h21(x, y) { x = fr(fract(fr(fr(x) * K1))); y = fr(fract(fr(fr(y) * K2))); var d = fr(x * (y + 33.33) + y * (x + 33.33)); x = fr(x + d); y = fr(y + d); return fract(fr((x + y) * x)); }
  B.h11 = h11; B.h21 = h21;

  // ------------------------------------------------------------------ models. x along the wall (to the right, seen from the street), +z out from it
  var J = B.make = {};
  var FW = 3.9, FD = 1.05, FH = 3.2;   // a fire escape: width, depth, from floor to floor
  function rail(g, a, b, y0, y1, n, r, c, sides) {   // bars from a to b ([x, z]), a rail on top, one at the foot
    var i; for (i = 0; i <= n; i++) { var k = i / n, x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; box(g, x, y0, z, r, y1 - y0, r, c, 'paint', { skip: 'tb' }); }
    [y1, y0 + 0.06].forEach(function (y) { S.tube(g, [[a[0], y, a[1]], [b[0], y, b[1]]], y === y1 ? r * 1.5 : r, sides || 3, c, 'paint'); });
  }
  // kind 0: a landing with the stairs up to the next, 1: the top one, with a ladder over the roof, 2: the lowest, with a drop ladder as well
  J.escape = function (kind) {
    return lv(3, function (g, l) {
      var c = W, w = FW, d = FD, x0 = -w / 2, x1 = w / 2, i, top = 0.92, far = l === 2, n;
      if (far) {   // from far: what makes its shadow and its outline
        [0.1, 0.42, 0.74, d].forEach(function (z) { box(g, 0, -0.05, z - 0.05, w, 0.05, 0.1, c, 'dull', { skip: 'lr' }); }); [0.45, top].forEach(function (y) { box(g, 0, y, d, w, 0.05, 0.04, c, 'dull', { skip: 'lr' }); }); [x0, -w / 6, w / 6, x1].forEach(function (x) { box(g, x, 0, d, 0.05, top, 0.05, c, 'dull', { skip: 'tb' }); });
        if (kind !== 1) S.panel(g, [x0 + 0.5, 0, 0.55], [x1 - 0.7, FH, 0.55], [x1 - 0.7, FH + 0.14, 0.55], [x0 + 0.5, 0.2, 0.55], c, 'dull'); return;
      }
      // the floor: a frame and slats you can see through, with a hole where the stairs from below come up
      [0.04, d].forEach(function (z) { box(g, 0, -0.07, z, w, 0.07, 0.04, c, 'paint', { skip: 'lr' }); }); [x0, x1].forEach(function (x) { box(g, x, -0.07, d / 2, 0.04, 0.07, d, c, 'paint', { skip: 'fk' }); });
      n = l ? 5 : 11; for (i = 1; i < n; i++) { var z = d * i / n, cut = z < 0.62 && kind !== 2; box(g, cut ? -0.45 : 0, -0.035, z, cut ? w - 0.9 : w, 0.02, l ? 0.09 : 0.045, c, 'paint', { skip: 'lrfk' }); }
      n = l ? 9 : 26; rail(g, [x0, d], [x1, d], 0, top, n, l ? 0.022 : 0.015, c); [x0, x1].forEach(function (x) { rail(g, [x, 0.02], [x, d], 0, top, l ? 2 : 6, l ? 0.022 : 0.015, c); });
      // brackets underneath, to the wall
      [x0 + 0.35, x1 - 0.35].forEach(function (x) { S.tube(g, [[x, -0.06, d - 0.08], [x, -0.75, 0.02]], 0.02, l ? 3 : 4, c, 'paint'); });
      if (kind !== 1) {   // stairs: two strings and treads, a rail on the outer side
        var a = [x0 + 0.45, 0.0], b = [x1 - 0.55, FH], m = l ? 6 : 13; [0.14, 0.6].forEach(function (z) { S.tube(g, [[a[0], a[1], z], [b[0], b[1], z]], 0.035, l ? 3 : 4, c, 'paint'); });
        for (i = 1; i < m; i++) { var k = i / m; box(g, a[0] + (b[0] - a[0]) * k, FH * k - 0.01, 0.37, 0.19, 0.02, 0.46, c, 'paint', { skip: l ? 'lrfk' : 'lr' }); }
        S.tube(g, [[a[0], 0.85, 0.62], [b[0] - 0.75, FH + 0.05, 0.62]], 0.016, 3, c, 'paint'); if (!l) for (i = 1; i < 5; i++) { k = i / 5.6; S.tube(g, [[a[0] + (b[0] - a[0]) * k, FH * k, 0.62], [a[0] + (b[0] - a[0]) * k, FH * k + 0.85, 0.62]], 0.01, 3, c, 'paint'); }
      } else ladder(g, x1 - 0.55, 0, FH + 0.7, 0.16, l, c, true);
      if (kind === 2) ladder(g, x0 + 0.42, -2.35, 0.95, d + 0.06, l, c, false);
    });
  };
  function ladder(g, x, y0, y1, z, l, c, hook) {
    [-0.2, 0.2].forEach(function (o) { var p = [[x + o, y0, z], [x + o, y1, z]]; if (hook) p.push([x + o, y1 + 0.3, z - 0.1], [x + o, y1 + 0.35, z - 0.45]); S.tube(g, p, 0.018, l ? 3 : 4, c, 'paint'); });
    var n = Math.round((y1 - y0) / (l ? 0.62 : 0.31)), i; for (i = 1; i < n; i++) box(g, x, y0 + (y1 - y0) * i / n, z, 0.4, 0.02, 0.02, c, 'paint', { skip: 'lr' });
  }
  // a stretch of cornice, 1.86 m, 1 m high from 0 up. metal: big brackets, stone: a row of small blocks
  var CW = 1.86;
  J.cornice = function (stone) {
    return lv(3, function (g, l) {
      var w = CW, m = stone ? 'stone' : 'paint', d = stone ? 0.52 : 0.62, i, n; function run(y, h, z, sk) { box(g, 0, y, z / 2, w, h, z, W, m, { skip: (sk || '') + 'k' }); }
      if (l === 2) { S.panel(g, [-w / 2, 0.58, 0.1], [w / 2, 0.58, 0.1], [w / 2, 0.76, d], [-w / 2, 0.76, d], [0.55, 0.55, 0.55], m); box(g, 0, 0.76, d / 2, w, 0.24, d, W, m, { skip: 'bk' }); return; }
      run(0.90, 0.10, d); run(0.80, 0.10, d * 0.90, 't'); run(0.74, 0.06, d * 0.78, 't');   // the crown, stepping back
      run(0, 0.07, 0.14); run(0.07, 0.12, 0.09, 'b'); box(g, 0, 0.19, 0.02, w, 0.55, 0.04, W, m, { skip: 'kblr' });
      n = stone ? (l ? 4 : 7) : 3; for (i = 0; i < n; i++) {
        var x = (i + 0.5) / n * w - w / 2; if (stone) { box(g, x, 0.56, d * 0.3, w / n * 0.55, 0.18, d * 0.6, W, m, { skip: 'kt' }); continue; }
        box(g, x, 0.56, d * 0.35, 0.15, 0.18, d * 0.7, W, m, { skip: 'kt' }); box(g, x, 0.36, d * 0.21, 0.15, 0.2, d * 0.42, W, m, { skip: 'kt' }); if (!l) { box(g, x, 0.22, d * 0.12, 0.12, 0.14, d * 0.24, W, m, { skip: 'kt' }); box(g, x + w / n / 2, 0.26, 0.045, w / n * 0.45, 0.24, 0.03, W, m, { skip: 'k' }); }
      }
    });
  };
  // an air conditioner in a window: its foot in the middle of the sill
  J.unit = function () {
    return lv(2, function (g, l) {
      var c = [0.62, 0.61, 0.57], i; box(g, 0, 0.02, 0.1, 0.62, 0.4, 0.62, c, 'plastic', { skip: 'k' }); if (l) { box(g, 0, 0.05, 0.415, 0.54, 0.34, 0.006, [0.14, 0.14, 0.135], 'dull', { skip: 'kblr' }); return; }
      box(g, 0, 0.055, 0.412, 0.55, 0.33, 0.006, [0.10, 0.10, 0.1], 'dull', { skip: 'kblr' }); for (i = 0; i < 9; i++) box(g, 0, 0.07 + i * 0.035, 0.418, 0.55, 0.012, 0.012, c, 'plastic', { skip: 'klr' });
      [-1, 1].forEach(function (s) { box(g, s * 0.38, 0, -0.06, 0.14, 0.42, 0.03, [0.7, 0.69, 0.64], 'plastic', { skip: 'k' }); for (var j = 0; j < 4; j++) box(g, s * 0.312, 0.11 + j * 0.065, 0.24, 0.006, 0.025, 0.2, [0.14, 0.14, 0.135], 'dull', { skip: s > 0 ? 'l' : 'r' }); });
      [-0.22, 0.22].forEach(function (x) { S.tube(g, [[x, 0.02, 0.33], [x, -0.3, 0.02]], 0.012, 3, F.geo.GALV, 'galv'); });
    });
  };
  // an awning 5 m wide, its back edge at 0; stripes: 0 plain, 1 striped
  J.awning = function (str) {
    return lv(3, function (g, l) {
      var w = 5, d = 1.25, h = 0.72, n = str ? 14 : 1, i, x = -w / 2; for (i = 0; i < n; i++) {
        var a = x + w * i / n, b = x + w * (i + 1) / n, c = str && i % 2 ? [1.9, 1.85, 1.7] : W; if (l > 1 && str) { a = x; b = -x; c = [1.35, 1.3, 1.25]; i = n; }
        S.panel(g, [a, -h, d], [b, -h, d], [b, 0, 0.03], [a, 0, 0.03], c, 'dull'); S.panel(g, [b, -h - 0.012, d], [a, -h - 0.012, d], [a, -0.02, 0.03], [b, -0.02, 0.03], c.map(function (v) { return v * 0.6; }), 'dull');
        if (!l && str) { var m = (a + b) / 2; S.panel(g, [a, -h - 0.17, d], [b, -h - 0.17, d], [b, -h, d], [a, -h, d], c, 'dull'); S.panel(g, [m - 0.12, -h - 0.22, d], [m + 0.12, -h - 0.22, d], [b - 0.02, -h - 0.17, d], [a + 0.02, -h - 0.17, d], c, 'dull'); } else S.panel(g, [a, -h - 0.2, d], [b, -h - 0.2, d], [b, -h, d], [a, -h, d], c, 'dull');
        S.panel(g, [b, -h - 0.2, d - 0.01], [a, -h - 0.2, d - 0.01], [a, -h, d - 0.01], [b, -h, d - 0.01], c, 'dull');
      }
      [-1, 1].forEach(function (s) { var X = s * w / 2, p = [[X, 0, 0.03], [X, -h, d], [X, -h, 0.03]]; [0, 1].forEach(function (k) { var nx = k ? -1 : 1, q = p.map(function (e) { return g.v(e[0], e[1], e[2], nx, 0, 0, W, 0.85, 0, 0, L.paint, 'dull'); }); if (k) g.t(q[0], q[1], q[2]); else g.t(q[0], q[2], q[1]); }); if (l < 2) S.tube(g, [[X * 0.99, -h, d], [X * 0.99, -h, 0.02]], 0.014, 3, F.geo.GALV, 'galv'); });
      if (l < 2) S.tube(g, [[-w / 2, -h, d - 0.02], [w / 2, -h, d - 0.02]], 0.016, 3, F.geo.GALV, 'galv');
    });
  };
  // the canopy from an apartment house's door to the curb: 2.3 m wide, 3.6 long
  J.canopy = function () {
    return lv(3, function (g, l) {
      var w = 1.15, d = 3.6, n = l > 1 ? 3 : l ? 5 : 9, i, p = [], c = W; for (i = 0; i <= n; i++) { var a = i / n * Math.PI; p.push([-Math.cos(a) * w, 2.62 + Math.sin(a) * 0.5]); } p.unshift([-w, 2.38]); p.push([w, 2.38]);
      for (i = 0; i < p.length - 1; i++) { var q = p[i], r = p[i + 1]; S.panel(g, [r[0], r[1], 0], [r[0], r[1], d], [q[0], q[1], d], [q[0], q[1], 0], c, 'dull'); S.panel(g, [q[0] * 0.985, q[1] - 0.012, 0], [q[0] * 0.985, q[1] - 0.012, d], [r[0] * 0.985, r[1] - 0.012, d], [r[0] * 0.985, r[1] - 0.012, 0], [0.55, 0.55, 0.55], 'dull'); }
      var f = p.map(function (e) { return g.v(e[0], e[1], d, 0, 0, 1, c, 1, 0, 0, L.paint, 'dull'); }), m = g.v(0, 2.38, d, 0, 0, 1, c, 1, 0, 0, L.paint, 'dull'), k; for (i = 0; i < f.length - 1; i++) g.t(m, f[i + 1], f[i]);
      f = p.map(function (e) { return g.v(e[0], e[1], d - 0.01, 0, 0, -1, c, 0.6, 0, 0, L.paint, 'dull'); }); k = g.v(0, 2.38, d - 0.01, 0, 0, -1, c, 0.6, 0, 0, L.paint, 'dull'); for (i = 0; i < f.length - 1; i++) g.t(k, f[i], f[i + 1]);
      if (l < 2) S.box(g, 0, 2.98, 1.2, 0.18, 0.03, 0.18, [1, 0.85, 0.6], 'glow');
    });
  };
  // its brass poles (apart, or they would take the cloth's colour)
  J.poles = function () { return lv(2, function (g, l) { var w = 1.15, d = 3.6; [-1, 1].forEach(function (s) { (l ? [d - 0.12] : [d - 0.12, 1.9]).forEach(function (z) { S.tube(g, [[s * (w - 0.05), 0, z], [s * (w - 0.05), 2.4, z]], 0.028, l ? 4 : 8, [0.75, 0.62, 0.34], 'chrome'); }); }); }); };
  // 1.2 m of area railing, its spikes 0.95 m up · the two steps of a brownstone's door, with their railings
  J.railing = function () { return lv(3, function (g, l) { var w = 1.2, n = l ? (l > 1 ? 4 : 5) : 9, i; box(g, 0, 0, 0, w, 0.1, 0.16, [0.24, 0.16, 0.12], 'stone', { skip: 'b' }); for (i = 0; i < n; i++) { var x = (i + 0.5) / n * w - w / 2; box(g, x, 0.1, 0, l ? 0.026 : 0.017, 0.84, l ? 0.026 : 0.017, F.geo.IRON, 'paint', { skip: 'tb' }); if (!l) S.lathe(g, x, 0, [[0.02, 0.94], [0.0001, 1.03]], 4, F.geo.IRON, 'paint'); } [0.88, 0.2].forEach(function (y) { box(g, 0, y, 0, w, 0.03, 0.03, F.geo.IRON, 'paint', { skip: 'lr' }); }); }); };
  J.steps = function () {
    return lv(3, function (g, l) {
      var c = W, w = 1.7; box(g, 0, 0, 0.62, w, 0.175, 1.24, c, 'stone', { skip: 'bk' }); box(g, 0, 0.175, 0.42, w, 0.175, 0.84, c, 'stone', { skip: 'bk' }); if (l > 1) return;
      [-1, 1].forEach(function (s) { var x = s * (w / 2 - 0.06), k = F.geo.IRON; rail(g, [x, 0.06], [x, 0.8], 0.35, 1.25, l ? 2 : 6, 0.017, k); S.tube(g, [[x, 1.25, 0.8], [x, 1.08, 1.16], [x, 0.175, 1.18]], 0.024, l ? 3 : 5, k, 'paint'); if (!l) { S.ball(g, x, 1.3, 0.8, 0.05, 6, 4, k, 'paint'); S.ball(g, x, 1.1, 1.17, 0.05, 6, 4, k, 'paint'); } });
    });
  };
  // the flight up to a house's door. rise: how high, n risers, land: the landing's depth, w: its width; the cheeks at its sides are stone, the railings iron with a newel at the foot
  B.STOOP = { stoop0: { rise: 1.55, n: 8, tread: 0.27, land: 0.62, w: 1.9 }, stoop1: { rise: 0.95, n: 5, tread: 0.28, land: 0.72, w: 1.6 } };
  J.stoop = function (id) {
    var o = B.STOOP[id], h = o.rise / o.n, end = o.land + (o.n - 1) * o.tread, IR = F.geo.IRON;
    return lv(3, function (g, l) {
      var c = W, i, w = o.w, x = w / 2, k = 0.17, m = l > 1 ? 3 : o.n;   // (from far three big steps do)
      for (i = 0; i < m; i++) { var y0 = o.rise * i / m, y1 = o.rise * (i + 1) / m, z = i === m - 1 ? o.land : end - i * (end - o.land) / (m - 1); box(g, 0, y0, z / 2, w - 2 * k, y1 - y0, z, c, 'stone', { skip: 'bklr' }); if (!l) box(g, 0, y1 - 0.045, z + 0.012, w - 2 * k, 0.045, 0.024, [1.06, 1.06, 1.06], 'stone', { skip: 'klrb' }); }
      [-1, 1].forEach(function (s) {   // the cheek: level beside the landing, then down with the steps, a coping on it
        var a = s * x, b = s * (x - k), zs = [0, o.land, end + 0.04], ys = [o.rise + 0.1, o.rise + 0.1, h + 0.1], j; for (j = 0; j < 2; j++) {
          var p = [zs[j], ys[j]], q = [zs[j + 1], ys[j + 1]], f = function (X, out) { var A = [X, 0, p[0]], B2 = [X, 0, q[0]], C2 = [X, q[1], q[0]], D = [X, p[1], p[0]]; if ((out > 0) === (s > 0)) S.panel(g, [B2[0], 0, B2[2]], [A[0], 0, A[2]], D, C2, c, 'stone'); else S.panel(g, A, B2, C2, D, c, 'stone'); };
          f(a, 1); if (l < 2) f(b, -1); var L0 = [Math.min(a, b) - 0.02, p[1], p[0]], R0 = [Math.max(a, b) + 0.02, p[1], p[0]], L1 = [Math.min(a, b) - 0.02, q[1], q[0]], R1 = [Math.max(a, b) + 0.02, q[1], q[0]]; S.panel(g, L1, R1, R0, L0, [1.05, 1.05, 1.05], 'stone');
        }
        box(g, s * (x - k / 2), 0, end + 0.04, k + 0.06, h + 0.16, 0.16, c, 'stone', { skip: 'b' }); if (l > 1) { S.tube(g, [[s * (x - k / 2), o.rise + 0.95, 0.02], [s * (x - k / 2), o.rise + 0.95, o.land], [s * (x - k / 2), 1.1, end]], 0.03, 3, IR, 'paint'); return; }
        var X = s * (x - k / 2), top = function (z) { return z < o.land ? o.rise + 0.1 : o.rise + 0.1 + (h - o.rise) * (z - o.land) / (end + 0.04 - o.land); }, H = 0.84, nb = l ? 6 : 17, z2;
        S.tube(g, [[X, o.rise + 0.1 + H, 0.02], [X, o.rise + 0.1 + H, o.land], [X, top(end) + H, end]], 0.028, l ? 4 : 6, IR, 'paint'); S.tube(g, [[X, o.rise + 0.2, 0.02], [X, o.rise + 0.2, o.land], [X, top(end) + 0.1, end]], 0.016, 3, IR, 'paint');
        for (i = 0; i < nb; i++) { z2 = 0.06 + (end - 0.14) * i / (nb - 1); box(g, X, top(z2) + 0.06, z2, l ? 0.03 : 0.02, H - 0.06, l ? 0.03 : 0.02, IR, 'paint', { skip: 'tb' }); }
        S.lathe(g, X, end + 0.04, [[0.075, h + 0.16], [0.075, h + 0.3], [0.05, h + 0.34], [0.045, h + 0.95], [0.07, h + 1.0], [0.07, h + 1.06], [0.03, h + 1.1], [0.055, h + 1.17], [0.0001, h + 1.25]], l ? 5 : 8, IR, 'paint');
      });
    });
  };
  // a balcony 3 m wide, 1.45 deep, its floor at 0; kind 0 bars, 1 glass, 2 a solid front
  J.balcony = function (kind) {
    return lv(3, function (g, l) {
      var w = 3, d = 1.45, c = [0.44, 0.43, 0.40], h = 1.05, x = w / 2; box(g, 0, -0.18, d / 2, w, 0.18, d, c, 'stone', { skip: 'k' });
      if (kind === 0 && l < 2) { var n = l ? 9 : 24, r = l ? 0.024 : 0.016; rail(g, [-x + 0.03, d - 0.04], [x - 0.03, d - 0.04], 0, h, n, r, F.geo.IRON); [-x + 0.03, x - 0.03].forEach(function (e) { rail(g, [e, 0.02], [e, d - 0.04], 0, h, l ? 3 : 10, r, F.geo.IRON); }); return; }
      var k = kind === 1 ? [0.40, 0.46, 0.46] : kind ? W : F.geo.IRON, m = kind === 1 ? 'chrome' : 'paint', y0 = kind === 0 ? 0.45 : 0.04, t = kind === 0 ? 0.03 : 0.05; if (kind === 0) { box(g, 0, h - 0.04, d - 0.04, w, 0.05, 0.04, k, 'dull', { skip: 'lr' }); [-x, 0, x].forEach(function (e) { box(g, e * 0.98, 0, d - 0.04, 0.05, h, 0.05, k, 'dull', { skip: 'tb' }); }); }
      box(g, 0, y0, d - 0.04, w, kind === 0 ? 0.05 : h - y0, t, k, m, {}); if (l < 2) [-x + 0.03, x - 0.03].forEach(function (e) { box(g, e, y0, d / 2, t, h - y0, d - 0.06, k, m, { skip: 'fk' }); }); if (kind === 1 && l < 2) box(g, 0, h, d - 0.04, w, 0.04, 0.06, F.geo.GALV, 'galv', {});
    });
  };
  // 3 m of the pipe railing round the roof of a housing estate's tower, on its parapet
  J.roofrail = function () {
    return lv(2, function (g, l) {
      var c = F.geo.GALV, i, r = l ? 0.075 : 0.045; (l ? [0.62, 1.12] : [0.2, 0.66, 1.12]).forEach(function (y) { if (l) box(g, 0, y, 0, 3, r, r, c, 'galv', { skip: 'lr' }); else S.tube(g, [[-1.5, y, 0], [1.5, y, 0]], r / 2, 5, c, 'galv'); });
      for (i = 0; i < (l ? 1 : 3); i++) box(g, l ? 0 : -1 + i, 0, 0, l ? 0.09 : 0.05, 1.14, l ? 0.09 : 0.05, c, 'galv', { skip: 'b' });
    });
  };
  B.jobs = function () {
    var q = RP.R.qname, k = q === 'high' ? 1.4 : q === 'low' ? 0.5 : 1;
    return [['fe0', 'escape', 0, [17, 48, 260], 2.6, 1.6, 1], ['fe1', 'escape', 1, [17, 48, 260], 2.8, 1.6, 1], ['fe2', 'escape', 2, [17, 48, 260], 2.9, 1.2, 1], ['cor0', 'cornice', 0, [26, 70, 230], 1.2, 0.5, 2], ['cor1', 'cornice', 1, [26, 70, 230], 1.2, 0.5, 2], ['acu', 'unit', 0, [20, 110], 0.6, 0.2, 1],
      ['awn0', 'awning', 0, [18, 50, 170], 2.9, -0.4, 2], ['awn1', 'awning', 1, [18, 50, 170], 2.9, -0.4, 2], ['canopy', 'canopy', 0, [16, 45, 170], 2.7, 1.8, 2], ['poles', 'poles', 0, [16, 120], 2.7, 1.2, 1], ['roofrail', 'roofrail', 0, [45, 330], 1.7, 0.6, 1], ['railing', 'railing', 0, [10, 28, 80], 0.8, 0.5, 1], ['steps', 'steps', 0, [12, 35, 110], 1.3, 0.5, 1], ['stoop0', 'stoop', 'stoop0', [16, 46, 190], 2.6, 1.0, 1], ['stoop1', 'stoop', 'stoop1', [16, 46, 170], 2.0, 0.8, 1], ['bal0', 'balcony', 0, [14, 46, 300], 1.9, 0.4, 1], ['bal1', 'balcony', 1, [14, 46, 300], 1.9, 0.4, 1], ['bal2', 'balcony', 2, [14, 46, 300], 1.9, 0.4, 1]
    ].map(function (d) { return function () { P.model(d[0], { levels: J[d[1]](d[2]), lines: d[3].map(function (v) { return v * k; }), rad: d[4], cy: d[5], cast: q === 'low' ? -1 : d[6] }); }; });
  };

  // ------------------------------------------------------------------ how the shader lays a wall out
  var IRONS = null, CLOTH = null, SEEN = {}, LY = {}, DR = {};
  function lin(hex, k, m, tex) { var c = RP.col(hex); if (tex) c = RP.Walls.worn(c, tex); var l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; return P.tint((l + (c.r - l) * k) * m, (l + (c.g - l) * k) * m, (l + (c.b - l) * k) * m); }
  function colours() {
    IRONS = [[0.022, 0.023, 0.025], [0.022, 0.023, 0.025], [0.03, 0.045, 0.036], [0.075, 0.03, 0.022], [0.05, 0.05, 0.05], [0.3, 0.27, 0.21]].map(function (c) { return P.tint(c[0], c[1], c[2]); });
    CLOTH = [[0.02, 0.11, 0.06], [0.26, 0.025, 0.025], [0.02, 0.045, 0.16], [0.03, 0.03, 0.03], [0.30, 0.13, 0.02], [0.12, 0.02, 0.035], [0.05, 0.12, 0.13]].map(function (c) { return P.tint(c[0], c[1], c[2]); });
    // (the colours of a building's trim and dark parts: look())
  }
  // a building's trim and dark colour as tints, k: how much of the colour stays
  function look(si, tint, sd) { var id = si * 65536 + tint * 256 + sd, o = SEEN[id]; if (!o) { var c = RP.Facade.look(si, tint, sd); o = SEEN[id] = c.mat ? { trim: lin(c.trim, 1, 1, c.mat.f0 ? '' : 'stone'), dark: lin(c.dark, 1, 1), corn: lin(c.corn, 1, 1), step: lin(c.trim, 0.9, 0.95, c.mat.f0 ? '' : 'stone') } : { trim: lin(c.trim, 0.75, 0.9), dark: lin(c.dark, 1, 1), corn: lin(c.corn, 1, 1), step: lin(c.trim, 0.7, 0.85) }; } return o; }
  var q = {};
  function lay(t, j, i) {   // wall i of the tile
    var I = j.I, U = j.U, b = j.B, o = i * 16, e = i * 32, dx = (I[o + 2] - I[o]) / 64, dz = (I[o + 3] - I[o + 1]) / 64, wl = Math.sqrt(dx * dx + dz * dz); if (wl < 0.3) return null;
    q.x0 = t.x0 + 128 + I[o] / 64; q.z0 = t.z0 + 128 + I[o + 1] / 64; q.dx = dx / wl; q.dz = dz / wl; q.wl = wl; q.y0 = U[o + 4] / 64; q.par = b[e + 28] * 0.1; q.y1 = U[o + 5] / 64 + q.par; q.off = U[o + 12] / 64; q.L = Math.max(U[o + 13] / 64, wl);
    q.si = b[e + 16]; q.tint = b[e + 17]; q.sd = b[e + 18]; q.bf = b[e + 19]; q.fh = b[e + 20] * 0.02 + 2; q.gh = b[e + 21] * 0.1; q.wf = b[e + 23]; q.ws = b[e + 31]; q.b = b[e + 30];
    q.yaw = Math.atan2(q.dz, -q.dx); q.nx = q.dz; q.nz = -q.dx; q.st = RP.Facade.STYLES[q.si]; q.seed = RP.Facade.seed(q.si, q.sd, q.bf); return q.st ? q : null;
  }
  function at(u) { var s = q.L - q.off - u; q.s = s; q.px = q.x0 + q.dx * s; q.pz = q.z0 + q.dz * s; return s >= 0 && s <= q.wl; }   // the point u metres along the run; false: on another wall of it
  function clear(d, w) {   // sidewalk all the way out to d metres, w to either side
    var C = RP.City, k, a, x, z; for (a = -1; a <= 1; a++) for (k = 0.7; k <= d; k += 0.8) { x = q.px + q.nx * k - q.dx * a * w; z = q.pz + q.nz * k - q.dz * a * w; var v = C.kind(x, z); if (v !== 1 && v !== 6 && v !== 3 && !(v === 255 && k < 1) || k > 1.1 && C.height(x, z) > 1) return false; } return true;
  }
  function solid(j, x, z, hx, hz, y0, y1, yaw, mat, ramp, see) { var b = { x: x, z: z, hx: hx, hz: hz, y0: y0, y1: y1, yaw: yaw, mat: mat, kind: 'street' }; if (ramp) b.ramp = ramp; if (see) b.see = true; j.L.push(b); }

  // balconies, where the shader has a door for them: before every second bay, the outer ones, pairs, or all of them
  function balconies(j, H, foot, front) {
    if (q.L <= 6 || q.wl < 2) return; var o = RP.Facade.lay(q.si, q.L, H, q.fh, q.gh, front, foot, LY), r = h11(q.seed + 91), k = h11(q.seed + 92), odd = Math.floor(h11(q.seed + 93) * 2), b, f, y; if (o.nb < 2) return;
    for (b = 0; b < o.nb; b++) {
      if (!(r < 0.4 ? (b + odd) % 2 : r < 0.65 ? Math.min(b, o.nb - 1 - b) < 1 : r < 0.85 ? (b + 1) % 4 > 1 : 1) || !at(o.edge + (b + 0.5) * o.bw)) continue;
      for (f = 1; f < o.nfl; f++) { y = q.gh + f * o.fh; if (y > q.y0 + 0.5 && y < H - 1.2) j.S.add(k < 0.45 ? 'bal0' : k < 0.75 ? 'bal1' : 'bal2', q.px, y, q.pz, q.yaw, (o.bw - 0.24) / 3, 1, k < 0.75 ? P.WHITE : look(q.si, q.tint, q.sd).trim); }
    }
  }

  // is this building one with scaffolding over the sidewalk (shops.js asks as well): those with a permit for it, assets/streets/sheds.json (tools/streets/sheds.py)
  var permits = {};
  B.load = function () { return fetch('assets/streets/sheds.json?v=1').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { for (var i = 0; i < d.P.length; i += 2) { var x = d.P[i] / 10, z = d.P[i + 1] / 10, k = Math.floor(x / 256) + '_' + Math.floor(z / 256); (permits[k] = permits[k] || []).push(x, z); } }).catch(function (e) { console.warn('Fronts: no scaffolding (' + e.message + ')'); }); };
  function sheds(t) {   // each permit goes to the building whose street front is nearest to its point
    var o = {}, A = permits[t.x0 / 256 + '_' + t.z0 / 256], i, j; if (!A || !t.wallBuf || !t.wallBuf.byteLength) return o; var I = new Int16Array(t.wallBuf), U = new Uint16Array(t.wallBuf), b = new Uint8Array(t.wallBuf), n = b.length / 32, L = [];
    for (i = 0; i < n; i++) if (b[i * 32 + 23] & 128 && U[i * 16 + 4] < 64) L.push(i);
    for (j = 0; j < A.length; j += 2) { var x = (A[j] - t.x0 - 128) * 64, z = (A[j + 1] - t.z0 - 128) * 64, bd = 16 * 64, best = -1; for (var k = 0; k < L.length; k++) { i = L[k] * 16; var dx = I[i + 2] - I[i], dz = I[i + 3] - I[i + 1], s = Math.max(0, Math.min(1, ((x - I[i]) * dx + (z - I[i + 1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(I[i] + dx * s - x, I[i + 1] + dz * s - z); if (d < bd) { bd = d; best = L[k]; } } if (best >= 0) o[b[best * 32 + 30] * 256 + b[best * 32 + 18]] = 1; }
    // (never before a place you can walk into: its sign, its door and its shutter stay clear)
    if (RP.Rooms && RP.Rooms.front) for (k = 0; k < L.length; k++) { i = L[k] * 16; j = b[L[k] * 32 + 30] * 256 + b[L[k] * 32 + 18]; if (!o[j]) continue; dx = (I[i + 2] - I[i]) / 64; dz = (I[i + 3] - I[i + 1]) / 64; bd = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 2)); for (s = 0; s <= bd; s++) if (RP.Rooms.front(t.x0 + 128 + I[i] / 64 + dx * s / bd, t.z0 + 128 + I[i + 1] / 64 + dz * s / bd)) { o[j] = 0; break; } }
    return o;
  }
  B.shed = function (t, b, sd) { return !!(t.frSheds || (t.frSheds = sheds(t)))[b * 256 + sd]; };
  function wall(t, j, i) {
    if (!lay(t, j, i)) return; var s = q.st, S = j.S, face = q.wf & 3, foot = !!(q.wf & 128), H = q.y1 - q.par, corH = s.cor > 0 && q.wf & 64 ? s.ch : 0, k, n, u, y, hh = RP.Flora.hash; if (q.bf & 4 && face) balconies(j, H, foot, face !== 3);
    if (q.si === 8 && q.y1 > 15 && q.wl > 1) { n = Math.max(1, Math.round(q.wl / 3)); u = q.wl / n; for (k = 0; k < n; k++) S.add('roofrail', q.x0 + q.dx * (k + 0.5) * u - q.nx * 0.2, q.y1, q.z0 + q.dz * (k + 0.5) * u - q.nz * 0.2, q.yaw, u / 3, 1); }
    if (face !== 1 && face !== 2) return;
    var o = RP.Facade.lay(q.si, q.L, H, q.fh, q.gh, true, foot, LY), C = look(q.si, q.tint, q.sd); q.fh = o.fh;
    var edge = o.edge, nb = o.nb, bw = o.bw, wh = o.wh, nf = 0; while (nf < 40 && H - corH * 0.7 - (q.gh + nf * q.fh) >= s.sill + wh * 0.85) nf++;
    // the cornice, in lengths that fill this wall
    if (corH && s.cor < 3 && q.wl > 0.9) {
      n = Math.max(1, Math.round(q.wl / CW)); var cw = q.wl / n, col = s.cor === 1 ? C.corn : C.trim;
      for (k = 0; k < n; k++) S.add(s.cor === 1 ? 'cor0' : 'cor1', q.x0 + q.dx * (k + 0.5) * cw + q.nx * 0.01, q.y1 - corH + 0.02, q.z0 + q.dz * (k + 0.5) * cw + q.nz * 0.01, q.yaw, cw / CW, corH, col);
    }
    // the fire escape: two bays wide, from the first floor over the shops to the last
    if (q.wf & 32 && nb >= 2 && nf >= 2 && q.y0 < 1) {
      var N = nb >= 9 && bw < 3 ? 2 : 1, c = IRONS[Math.floor(h11(q.seed + 3.3) * IRONS.length)], wide = bw > 2.7 ? 1 : 2, m;
      for (m = 0; m < N; m++) { var b0 = clamp(Math.round(nb * (m + 0.5) / N - wide / 2), 0, nb - wide); u = edge + (b0 + wide / 2) * bw; if (!at(u)) continue; for (k = 0; k < nf; k++) { y = q.gh + k * q.fh + Math.max(0.2, s.sill - 0.42); S.add(k === nf - 1 ? 'fe1' : k ? 'fe0' : 'fe2', q.px, y, q.pz, q.yaw, wide * bw / FW, q.fh / FH, c); } }
    }
    // window units: in the very windows where the shader puts them
    if (s.ac > 0 && s.type !== 5 && q.si !== 7 && q.si !== 21 && q.si !== 43 && q.L > 2.3 && RP.R.qname !== 'low') {
      var a0 = Math.max(0, Math.floor((q.L - q.off - q.wl - edge) / bw)), a1 = Math.min(nb - 1, Math.floor((q.L - q.off - edge) / bw)), f1 = Math.min(nf, 9), w; for (k = 0; k < f1; k++) for (n = a0; n <= a1; n++) for (w = 0; w < o.G; w++) { if (s.mix && RP.Facade.col(q.si, o, q.seed, n, q.bf) < 1 || h21(n * o.G + w + q.seed * 0.71, k + q.seed * 0.71) >= s.ac || !at(RP.Facade.win(o, n, w))) continue; y = q.gh + k * q.fh + s.sill; if (y < q.y0 || y > H - 0.5) continue; S.add('acu', q.px - q.nx * 0.1, y, q.pz - q.nz * 0.1, q.yaw); }
    }
    if (!foot || q.y0 > 1) return;
    var shed = q.y1 > 16 && q.wl > 7 && !(q.bf & 128) && B.shed(t, q.b, q.sd);
    if (shed) {   // scaffolding over the sidewalk, while the front is mended
      n = Math.floor(q.wl / 3); var g0 = (q.wl - n * 3) / 2, bay = -1; function posts(s, kind) { q.px = q.x0 + q.dx * s; q.pz = q.z0 + q.dz * s; S.add(kind, q.px, 0.15, q.pz, q.yaw); if (kind !== 'shedend1') [0.25, 2.5].forEach(function (d) { solid(j, q.px + q.nx * d, q.pz + q.nz * d, 0.07, 0.07, 0.15, 3.1, q.yaw, 'metal'); }); }
      for (k = 0; k < n; k++) { var ss = g0 + (k + 1) * 3; q.px = q.x0 + q.dx * (ss - 1.5); q.pz = q.z0 + q.dz * (ss - 1.5); if (!clear(2.7, 1.4)) { if (bay === k - 1 && k) posts(ss - 3, 'shedend1'); continue; } if (bay !== k - 1 || !k) posts(ss - 3, 'shedend0'); posts(ss, 'shed'); bay = k; if (k === n - 1) posts(ss, 'shedend1'); }
    }
    if (RP.Shopfront.at(t, i)) return;   // shops (their awnings and signs: shops.js)
    // (a house you can go into, js/rooms.js, brings its own stoop, door and railing)
    if (RP.Rooms && RP.Rooms.front && RP.Rooms.front(q.x0 + q.dx * q.wl / 2, q.z0 + q.dz * q.wl / 2)) return;
    if (q.si === 14) { var cu = RP.Facade.church(o, q.L, H, q.bf, q.wf); if (cu >= 0 && at(cu) && clear(1.4, 1.6)) { S.add('steps', q.px, 0, q.pz, q.yaw, 1.9, 1, C.trim); solid(j, q.px + q.nx * 0.42, q.pz + q.nz * 0.42, 1.6, 0.42, -0.2, 0.35, q.yaw, 'stone'); solid(j, q.px + q.nx * 1.04, q.pz + q.nz * 1.04, 1.6, 0.2, -0.2, 0.18, q.yaw, 'stone'); } return; }
    // the front door
    var D = RP.Facade.street(q.si, q.bf, q.wf, q.L, o, q.seed, DR); if (D.dk < 0) return; var du = D.du, here = at(du), rise = D.rise;
    if (here && s.base === 2 && (q.si === 4 || q.si === 5 || q.si === 40 || q.si === 41) && !shed && hh(q.sd, q.b, 9) < 0.5 && !(RP.Rooms && RP.Rooms.front(q.px, q.pz)) && clear(3.9, 1.3)) { S.add('canopy', q.px, 0.15, q.pz, q.yaw, 1, 1, CLOTH[Math.floor(hh(q.sd, q.b, 10) * 4)]); S.add('poles', q.px, 0.15, q.pz, q.yaw); [-1.1, 1.1].forEach(function (o) { solid(j, q.px + q.nx * 3.48 + q.dx * o, q.pz + q.nz * 3.48 + q.dz * o, 0.05, 0.05, 0.15, 2.5, q.yaw, 'metal'); }); }
    // a house: the flight up to its door (its foot stands on the sidewalk), a railing round the area in front
    var id2 = rise > 1.2 ? 'stoop0' : rise > 0.8 ? 'stoop1' : rise ? 'steps' : null, st = B.STOOP[id2], out = 1.15;
    if (st) {
      var end = st.land + (st.n - 1) * st.tread, G2 = 0.15, hx = st.w / 2; out = end - 0.75;
      if (here) {
        S.add(id2, q.px, G2, q.pz, q.yaw, 1, (st.rise - G2) / st.rise, C.step); var slab = function (x, z0, z1, w, y1, ramp, see, mat) { solid(j, q.px + q.nx * (z0 + z1) / 2 - q.dx * x, q.pz + q.nz * (z0 + z1) / 2 - q.dz * x, w, (z1 - z0) / 2, -0.2, y1, q.yaw, mat || 'stone', ramp, see); };
        slab(0, -0.1, st.land, hx, st.rise, null); slab(0, st.land, end + 0.1, hx, st.rise, [st.rise, 0.2]);
        [-1, 1].forEach(function (g) { slab(g * (hx - 0.08), 0, st.land, 0.07, st.rise + 0.9, null, true, 'metal'); slab(g * (hx - 0.08), st.land, end, 0.07, st.rise + 0.9, [st.rise + 0.9, 1.1], true, 'metal'); });
      }
    } else if (id2 && here) { S.add('steps', q.px, 0, q.pz, q.yaw, 1, 1, C.step); solid(j, q.px + q.nx * 0.42, q.pz + q.nz * 0.42, 0.85, 0.42, -0.2, 0.35, q.yaw, 'stone'); solid(j, q.px + q.nx * 1.04, q.pz + q.nz * 1.04, 0.85, 0.2, -0.2, 0.18, q.yaw, 'stone'); }
    if ((q.si === 1 || q.si === 22) && (st || q.si === 1) && !shed) {
      n = Math.floor(q.wl / 1.2); for (k = 0; k < n; k++) { var sm = (q.wl - n * 1.2) / 2 + (k + 0.5) * 1.2; u = q.L - q.off - sm; if (Math.abs(u - du) < (st ? st.w / 2 + 0.62 : 1.42)) continue; at(u); if (!clear(out + 1.6, 0.5)) continue; S.add('railing', q.px + q.nx * out, 0.15, q.pz + q.nz * out, q.yaw); solid(j, q.px + q.nx * out, q.pz + q.nz * out, 0.6, 0.06, 0.1, 1.1, q.yaw, 'metal', null, true); }
    }
  }

  // ------------------------------------------------------------------ tile by tile
  var jobs = [];
  function tile(t) { if (!IRONS) colours(); t.frSheds = null; if (!t.wallBuf || !t.wallBuf.byteLength) return; jobs.push({ t: t, i: 0, S: P.set(), L: [], I: new Int16Array(t.wallBuf), U: new Uint16Array(t.wallBuf), B: new Uint8Array(t.wallBuf) }); }
  function near(t) { if (t.frBoxes || !t.frSolid) return; t.frBoxes = t.frSolid.map(function (b) { return RP.W.addBox(Object.assign({}, b)); }); }
  function far(t) { if (t.frBoxes) RP.W.drop(t.frBoxes); t.frBoxes = null; }
  function drop(t) { far(t); t.frSolid = null; jobs = jobs.filter(function (j) { return j.t !== t; }); P.drop('front ' + t.k); }
  B.busy = function () { return jobs.length; };
  B.work = function (ms) {
    if (!jobs.length) return; var end = performance.now() + ms, e = P.eyeU.value, best = 0, bd = 1e18, i;
    for (i = 0; i < jobs.length; i++) { var t = jobs[i].t, d = Math.pow(t.x0 + 128 - e.x, 2) + Math.pow(t.z0 + 128 - e.z, 2) - (jobs[i].i ? 3e4 : 0); if (d < bd) { bd = d; best = i; } }
    var j = jobs[best], n = j.B.length / 32; while (j.i < n) { wall(j.t, j, j.i++); if ((j.i & 7) === 0 && performance.now() > end) return; }
    jobs.splice(best, 1); if (j.S.n) P.put('front ' + j.t.k, j.S); j.t.frSolid = j.L; if (j.t.near) near(j.t);
  };
  B.frame = function () { B.work(RP.CityLight && RP.CityLight.now ? 1000 : B.MS); };
  B.init = function () { var C = RP.City; C.on('tile', tile); C.on('drop', drop); C.on('near', near); C.on('far', far); };
})();
