/*
 * Pieces that several landmarks share (more of the kit in landmarks.js): roofs, pediments, colonnades, steps, statues, lions, flags.
 * All in the kit's current frame (k.at): +z is the front, y up, lengths in metres.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, K = L.Kit.prototype, S = L.style;
  // the stones most of them are built of
  S('lime', { kind: 0, tex: 'stone', wall: '#cfc5b1', jw: 1.6, jh: 0.7, rough: 0.82 });
  S('limeP', { jw: 0, jh: 0 }, 'lime');
  S('limeF', { kind: 6, jw: 0, jh: 0 }, 'lime');                       // fluted
  S('marble', { kind: 0, tex: 'stucco', wall: '#c2bdb0', jw: 1.8, jh: 0.75, rough: 0.6, grit: 0.7 });
  S('marbleP', { jw: 0, jh: 0 }, 'marble');
  S('marbleF', { kind: 6, jw: 0, jh: 0 }, 'marble');
  S('granite', { kind: 0, tex: 'stone', wall: '#a79f93', jw: 1.8, jh: 0.8, rough: 0.7 });
  S('copper', { kind: 0, tex: 'stucco', wall: '#718579', rough: 0.72, grit: 0.8 });
  S('slate', { kind: 0, tex: 'tar', wall: '#565b60', rough: 0.8 });
  S('winBig', { kind: 1, bay: 1.7, fh: 2.4, w: 1.6, h: 2.3, sill: 0.05, n: 1, mw: 0.08, dep: 0.08, px: 2, py: 2, fr: 0.05, wall: '#3a3d38', mu: '#3f423c', e: 0, bl: 0, lit: 2.2, tex: 'stucco', grit: 0.4 });
  S('winStd', { kind: 1, bay: 3.4, fh: 4.4, w: 1.4, h: 2.5, sill: 1.0, n: 1, dep: 0.35, px: 2, py: 2, wall: '#cfc5b1', mu: '#3a3630', tex: 'stone', jw: 1.6, jh: 0.7, bl: 0.35, e: 1 });
  S('sash', { kind: 0, tex: 'stucco', wall: '#24272a', rough: 0.3, grit: 0.2 });

  // a pitched roof, its ridge along x; the gables' ends are closed with style g (null: open)
  K.gable = function (x0, x1, z0, z1, y0, y1, s, g, over) {
    var o = over || 0, m = (z0 + z1) / 2, d = o * (y1 - y0) / ((z1 - z0) / 2); this.quad([x0, y0 - d, z1 + o], [x1, y0 - d, z1 + o], [x1, y1, m], [x0, y1, m], s, { plain: true }); this.quad([x1, y0 - d, z0 - o], [x0, y0 - d, z0 - o], [x0, y1, m], [x1, y1, m], s, { plain: true });
    if (g) { this.poly([[x1, y0, z1], [x1, y0, z0], [x1, y1, m]], g); this.poly([[x0, y0, z0], [x0, y0, z1], [x0, y1, m]], g); } return this;
  };
  // a pediment on the front plane z: w wide, h high, standing out by d
  K.pediment = function (x, y, z, w, h, d, s, back) {
    var a = w / 2, t = 0.28 * Math.sqrt(h), self = this; this.poly([[x - a - d, y, z], [x + a + d, y, z], [x, y + h + d * h / a, z]], back || s);   // (as wide as the slopes in front of it, or the sky shows between)
    var rake = function (q) { var n = [q * h, a], l = Math.hypot(n[0], n[1]), ux = q * n[0] / l * 1, uy = n[1] / l; ux = q * h / l; var p = [[x + q * (a + d), y], [x, y + h + d * h / a]], P = p.map(function (c) { return [c[0] + ux * t, c[1] + uy * t]; }); var f = z + d;
      var A = q > 0 ? [p[0], P[0], P[1], p[1]] : [p[1], P[1], P[0], p[0]]; self.poly(A.map(function (c) { return [c[0], c[1], f]; }), s, { n: [0, 0, 1] });
      self.poly([[P[0][0], P[0][1], f], [P[1][0], P[1][1], f], [P[1][0], P[1][1], z - 0.6], [P[0][0], P[0][1], z - 0.6]], s, { n: [ux, uy, 0] }); self.poly([[p[0][0], p[0][1], f], [p[1][0], p[1][1], f], [p[1][0], p[1][1], z], [p[0][0], p[0][1], z]], s, { n: [-ux, -uy, 0] }); };
    rake(1); rake(-1); return this;
  };
  // a flight of steps coming down toward +z from height y at z0; w wide
  K.steps = function (x, z0, w, y, n, s, run) { run = run || 0.34; for (var i = 0; i < n; i++) this.box(x, z0 + run * (i + 0.5), w, run, 0, y * (n - i) / n, s, { plain: true, top: s }); return this; };
  // something solid, placed like a box (where k.at() stands); climb: steps you can walk up
  K.hard = function (x, z, w, d, y0, y1) { var m = this.m || [0, 0, 1, 0, 0]; return this.solid(m[0] + x * m[2] + z * m[3], m[1] - x * m[3] + z * m[2], w / 2, d / 2, m[4] + y0, m[4] + y1, Math.atan2(m[3], m[2])); };
  K.climb = function (x, z0, w, y, n, s, run) { run = run || 0.34; this.steps(x, z0, w, y, n, s, run); for (var i = 0; i < n; i++) this.hard(x, z0 + run * (i + 1) / 2, w, run * (i + 1), i ? y * (n - i - 1) / n : 0, y * (n - i) / n); return this; };
  // columns at the given x along the line z
  K.row = function (xs, z, r, y0, y1, s, o) { var self = this; xs.forEach(function (x) { self.column(x, z, r, y0, y1, s, o); }); return this; };
  // an entablature over them: from x0 to x1, front at z, d deep, h high
  K.beam = function (x0, x1, z, d, y, h, s) { var P = [x0, z - d, x1, z - d, x1, z, x0, z]; this.box((x0 + x1) / 2, z - d / 2, x1 - x0, d, y, y + h, s, { plain: true, under: true }); this.cornice(P, y + h * 0.36, [[0, 0], [0.08, 0], [0.12, h * 0.05], [0, h * 0.05]], s); this.cornice(P, y + h * 0.74, [[0, 0], [h * 0.1, h * 0.05], [h * 0.12, h * 0.1], [h * 0.3, h * 0.12], [h * 0.34, h * 0.26], [-0.3, h * 0.26]], s); return this; };
  K.balustrade = function (x0, x1, z, y, h, s) { var n = Math.max(2, Math.round((x1 - x0) / 0.42)), i; this.box((x0 + x1) / 2, z, x1 - x0, 0.34, y, y + h * 0.18, s, { plain: true }); this.box((x0 + x1) / 2, z, x1 - x0, 0.38, y + h * 0.84, y + h, s, { plain: true, under: true }); for (i = 0; i < n; i++) this.lathe(x0 + (i + 0.5) * (x1 - x0) / n, z, [[0.07, y + h * 0.18], [0.12, y + h * 0.36], [0.05, y + h * 0.66], [0.08, y + h * 0.84]], 5, s); return this; };
  // a standing figure in a robe, h high (a plain stand-in for a sculptor's work: holds up from the street, not nose to nose). o.arm: [right, left] angle of the arms (0 down, 1 out, 2 up)
  K.figure = function (x, y, z, h, s, o) {
    o = o || {}; var a = o.arm || [0.2, 0.2], u = h / 7.6, self = this, g = o.w || 1;
    this.lathe(x, z, [[1.05 * u * g, y], [0.98 * u * g, y + 0.3 * u], [0.72 * u * g, y + 2.2 * u], [0.62 * u * g, y + 3.9 * u], [0.55 * u * g, y + 4.5 * u], [0.74 * u * g, y + 5.4 * u], [0.78 * u * g, y + 5.9 * u], [0.3 * u * g, y + 6.35 * u], [0.2 * u * g, y + 6.6 * u]], 10, s, { sq: 0.72 });
    this.lathe(x, z, [[0, y + 6.45 * u], [0.3 * u, y + 6.6 * u], [0.4 * u, y + 7.0 * u], [0.36 * u, y + 7.35 * u], [0, y + 7.6 * u]], 8, s);
    [1, -1].forEach(function (q, i) { var t = a[i] * Math.PI / 2, d = [Math.sin(t) * q, -Math.cos(t)], sx = x + q * 0.72 * u * g, sy = y + 5.75 * u; self.tube([[sx, sy, z], [sx + d[0] * 1.35 * u, sy + d[1] * 1.35 * u, z + 0.15 * u], [sx + d[0] * 2.5 * u, sy + d[1] * 2.5 * u, z + 0.5 * u]], [0.27 * u * g, 0.2 * u * g, 0.12 * u * g], 7, s); }); return this;
  };
  // a lion lying on its block, head toward +z, l long
  K.lion = function (x, y, z, l, s) {
    var u = l / 3.2, p = function (a, b, c) { return [x + a * u, y + b * u, z + c * u]; };
    this.tube([p(0, 0.5, -1.75), p(0, 0.62, -1.45), p(0, 0.66, -0.9), p(0, 0.68, -0.2), p(0, 0.86, 0.5), p(0, 1.02, 0.85), p(0, 0.9, 1.1)], [0.08 * u, 0.42 * u, 0.55 * u, 0.5 * u, 0.56 * u, 0.5 * u, 0.2 * u], 10, s);
    this.tube([p(0, 1.15, 0.6), p(0, 1.42, 0.78), p(0, 1.5, 1.02), p(0, 1.44, 1.24)], [0.45 * u, 0.62 * u, 0.55 * u, 0.36 * u], 10, s);             // the mane
    this.tube([p(0, 1.5, 1.1), p(0, 1.48, 1.38), p(0, 1.38, 1.58), p(0, 1.34, 1.72)], [0.34 * u, 0.32 * u, 0.2 * u, 0.1 * u], 8, s); this.tube([p(-0.24, 1.88, 0.98), p(-0.27, 2.02, 1.0)], [0.12 * u, 0.04 * u], 5, s); this.tube([p(0.24, 1.88, 0.98), p(0.27, 2.02, 1.0)], [0.12 * u, 0.04 * u], 5, s);
    for (var q = -1; q < 2; q += 2) { this.tube([p(q * 0.34, 0.6, 0.7), p(q * 0.36, 0.2, 1.1), p(q * 0.36, 0.15, 1.75), p(q * 0.36, 0.12, 1.98)], [0.24 * u, 0.19 * u, 0.16 * u, 0.13 * u], 7, s); this.tube([p(q * 0.42, 0.55, -1.1), p(q * 0.62, 0.5, -0.75), p(q * 0.6, 0.16, -0.4), p(q * 0.56, 0.12, 0.05)], [0.34 * u, 0.32 * u, 0.16 * u, 0.12 * u], 7, s); }
    this.tube([p(0, 0.45, -1.7), p(0.5, 0.15, -1.6), p(0.8, 0.12, -1.1), p(0.78, 0.14, -0.7)], [0.09 * u, 0.07 * u, 0.06 * u, 0.11 * u], 5, s); return this;
  };
  // a slanting pole with the country's flag hanging from its outer end, in soft folds: thirteen stripes that fall from the pole, the blue corner at its tip
  S('usR', { kind: 0, tex: 'stucco', wall: '#a8202c', rough: 0.85, grit: 0.15 }); S('usW', { wall: '#e8e6e0' }, 'usR'); S('usB', { wall: '#1f2d5c' }, 'usR');
  K.ensign = function (x, y, z, h, tilt) {
    var k = this, c = Math.cos(tilt), s = Math.sin(tilt), w = h * 0.36, l = w * 1.6, i, P = function (a, v, o) { var q = h - 0.15 - w * (1 - a); return [x + Math.sin(v * 2.6 + a * 2.2 + x) * 0.22 * v + (o || 0), y + q * c - v * l, z + q * s - v * (1 - a) * w * 0.16]; };
    function cloth(a, b, u, v, st, o) { [1, -1].forEach(function (d) { var A = P(a, v, d * o), B = P(b, v, d * o), C = P(b, u, d * o), D = P(a, u, d * o); if (d > 0) k.quad(B, A, D, C, st, { plain: true }); else k.quad(A, B, C, D, st, { plain: true }); }); }
    k.flagpole(x, y, z, h, tilt); for (i = 0; i < 13; i++) { cloth(i / 13, (i + 1) / 13, 0, 0.5, i % 2 ? 'usW' : 'usR', 0.004); cloth(i / 13, (i + 1) / 13, 0.5, 1, i % 2 ? 'usW' : 'usR', 0.004); } cloth(6 / 13, 1, 0, 0.4, 'usB', 0.02); return k;
  };
  K.flagpole = function (x, y, z, h, tilt) { var t = tilt || 0; this.tube([[x, y, z], [x, y + h * Math.cos(t), z + h * Math.sin(t)]], [0.08, 0.04], 5, 'steel'); return this; };
  // a small round dome on a drum
  K.dome = function (x, z, r, y, h, n, s, o) { var P = [], i, m = 7; for (i = 0; i <= m; i++) { var a = Math.PI / 2 * i / m; P.push([Math.cos(a) * r, y + Math.sin(a) * h]); } P[m][0] = 0; return this.lathe(x, z, P, n, s, o); };
})();
(function () {
  'use strict';
  var L = RP.Landmarks, K = L.Kit.prototype;
  // a skin over ribs: secs = [[[x, y, z] ...] ...], each with the same number of points. o.flip turns it inside out, o.close joins the last point to the first,
  // o.flat keeps the edges
  K.loft = function (secs, s, o) {
    o = o || {}; var n = secs[0].length, m = secs.length, i, j, self = this, q = o.flip ? -1 : 1, N = [], w = o.close ? n : n - 1;
    var P = function (i, j) { return secs[Math.max(0, Math.min(m - 1, i))][o.close ? (j + n) % n : Math.max(0, Math.min(n - 1, j))]; }, sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
    if (o.flat) { for (i = 0; i + 1 < m; i++) for (j = 0; j < w; j++) { var c = [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)]; if (o.flip) c.reverse(); var nn = L.norm(L.cross(sub(c[1], c[0]), sub(c[3], c[0]))); if (Math.hypot(nn[0], nn[1], nn[2]) < 0.5) nn = L.norm(L.cross(sub(c[2], c[1]), sub(c[0], c[1]))); this.quad(c[0], c[1], c[2], c[3], s, { n: nn, plain: !o.win }); } return this; }
    var b = this.n, u = 0; for (i = 0; i < m; i++) { u = 0; for (j = 0; j <= w; j++) { var p = P(i, j), a = L.norm(L.cross(sub(P(i, j + 1), P(i, j - 1)), sub(P(i + 1, j), P(i - 1, j)))); if (j) u += Math.hypot.apply(null, sub(p, P(i, j - 1))); this.v(p[0], p[1], p[2], a[0] * q, a[1] * q, a[2] * q, u, o.v ? i * o.v : p[1], s, o.win ? 0 : 1); } }
    for (i = 0; i + 1 < m; i++) for (j = 0; j < w; j++) { var t = b + i * (w + 1) + j, e = t + w + 1; if (o.flip) { self.t(t, e + 1, t + 1); self.t(t, e, e + 1); } else { self.t(t, t + 1, e + 1); self.t(t, e + 1, e); } } return this;
  };
  // both sides of a flat piece
  K.leaf = function (pts, s) { this.poly(pts, s); this.poly(pts.slice().reverse(), s); return this; };
})();
