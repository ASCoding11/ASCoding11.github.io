/*
 * Simple solid shapes for street things (RP.Shape), written into a RP.Pool.Geo. Lengths in metres, colours linear.
 * The last arguments are always: colour, material (RP.Pool.MAT), and optionally layer (RP.Pool.LAYER, 'paint' if left out) and
 * how many times the picture repeats a metre.
 *   box(g, x, y, z, hx, hy, hz, c, mat, layer, rep, o)   middle and half sizes; o: { yaw, skip: 'b' (faces left out: t b l r f k), top: colour }
 *   tube(g, [[x, y, z] ...], r or [r ...], sides, c, mat, layer, rep)       a round bar through points
 *   lathe(g, x, z, [[r, y] ...], sides, c, mat, layer, rep, o)              turned about the upright; o: { flat: facets, c: [colour each ring] }
 *   ball(g, x, y, z, r, sides, rings, c, mat) · panel(g, a, b, c, d, col, mat, layer, [u0, v0, u1, v1])  a picture on four corners
 */
(function () {
  'use strict';
  var S = RP.Shape = {}, P = RP.Pool, TAU = Math.PI * 2;
  function ly(l) { return l == null ? P.LAYER.paint : l; }
  S.box = function (g, x, y, z, hx, hy, hz, c, mat, layer, rep, o) {
    o = o || {}; var ca = Math.cos(o.yaw || 0), sa = Math.sin(o.yaw || 0), L = ly(layer), k = rep || 1, skip = o.skip || '';
    function face(id, nx, ny, nz, ax, ay, az, bx, by, bz, wa, wb, col) {
      if (skip.indexOf(id) >= 0) return; var q = [], e = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      e.forEach(function (s) { var X = nx * hx + ax * hx * s[0] + bx * hx * s[1], Y = ny * hy + ay * hy * s[0] + by * hy * s[1], Z = nz * hz + az * hz * s[0] + bz * hz * s[1]; q.push(g.v(x + X * ca + Z * sa, y + Y, z + Z * ca - X * sa, nx * ca + nz * sa, ny, nz * ca - nx * sa, col || c, 1, (s[0] * wa + (nx ? z : x)) * k, (s[1] * wb + (ny ? z : y)) * k, L, mat)); }); g.q(q[0], q[1], q[2], q[3]);
    }
    face('t', 0, 1, 0, 1, 0, 0, 0, 0, -1, hx, hz, o.top); face('b', 0, -1, 0, 1, 0, 0, 0, 0, 1, hx, hz); face('f', 0, 0, 1, 1, 0, 0, 0, 1, 0, hx, hy); face('k', 0, 0, -1, -1, 0, 0, 0, 1, 0, hx, hy); face('r', 1, 0, 0, 0, 0, -1, 0, 1, 0, hz, hy); face('l', -1, 0, 0, 0, 0, 1, 0, 1, 0, hz, hy);
  };
  S.tube = function (g, pts, r, n, c, mat, layer, rep) {
    var L = ly(layer), k = rep || 1, N = pts.length, ring = [], ax = 0, ay = 0, az = 1, i, j, len = 0;
    for (i = 0; i < N; i++) {
      var p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, rr = r.length ? r[i] : r; dx /= l; dy /= l; dz /= l; if (i === 0 && Math.abs(dz) > 0.9) { ax = 1; az = 0; }
      if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
      var d = ax * dx + ay * dy + az * dz; ax -= dx * d; ay -= dy * d; az -= dz * d; l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; var bx = dy * az - dz * ay, by = dz * ax - dx * az, bz = dx * ay - dy * ax; ring.push([]);
      for (j = 0; j <= n; j++) { var t = j / n * TAU, ct = Math.cos(t), st = Math.sin(t), nx = ax * ct + bx * st, ny = ay * ct + by * st, nz = az * ct + bz * st; ring[i].push(g.v(p[0] + nx * rr, p[1] + ny * rr, p[2] + nz * rr, nx, ny, nz, c, 1, j / n * TAU * rr * k, len * k, L, mat)); }
    }
    for (i = 0; i < N - 1; i++) for (j = 0; j < n; j++) g.q(ring[i][j], ring[i][j + 1], ring[i + 1][j + 1], ring[i + 1][j]);
  };
  S.lathe = function (g, x, z, prof, n, c, mat, layer, rep, o) {
    o = o || {}; var L = ly(layer), k = rep || 1, i, j, len = 0;
    for (i = 0; i < prof.length - 1; i++) {   // (each band has its own corners: edges stay crisp; o.smooth: round ones)
      var a = prof[i], b = prof[i + 1], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1, nr = dy / l, ny = -dr / l, na = [nr, ny], nb = [nr, ny], cc = o.c && o.c[i] || c, l1 = len + l; if (l < 1e-5) continue;
      if (o.smooth) { if (i) { var p = prof[i - 1], e = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1; na = [nr + (a[1] - p[1]) / e, ny - (a[0] - p[0]) / e]; } if (i < prof.length - 2) { p = prof[i + 2]; e = Math.hypot(p[0] - b[0], p[1] - b[1]) || 1; nb = [nr + (p[1] - b[1]) / e, ny - (p[0] - b[0]) / e]; } }
      for (j = 0; j < n; j++) {
        var t0 = j / n * TAU + (o.turn || 0), t1 = (j + 1) / n * TAU + (o.turn || 0), tm = (t0 + t1) / 2, q = [[t0, a, na, len], [t0, b, nb, l1], [t1, b, nb, l1], [t1, a, na, len]].map(function (e) { var f = o.flat ? tm : e[0]; return g.v(x + Math.sin(e[0]) * e[1][0], e[1][1], z + Math.cos(e[0]) * e[1][0], Math.sin(f) * e[2][0], e[2][1], Math.cos(f) * e[2][0], cc, 1, (o.u ? (e[0] - (o.turn || 0)) / TAU * o.u : e[0] * Math.max(a[0], b[0]) * k), (o.v ? (e[3] === len ? i : i + 1) * o.v : e[3] * k), L, mat); }); g.q(q[0], q[3], q[2], q[1]);
      }
      len = l1;
    }
  };
  S.ball = function (g, x, y, z, r, n, m, c, mat, layer, squash) { var q = [], i; for (i = 0; i <= m; i++) { var t = -Math.PI / 2 + i / m * Math.PI; q.push([Math.max(0, Math.cos(t) * r), y + Math.sin(t) * r * (squash || 1)]); } S.lathe(g, x, z, q, n, c, mat, layer, 1, { smooth: true }); };
  // four corners, anticlockwise seen from its front (foot left, foot right, top right, top left)
  S.panel = function (g, a, b, c, d, col, mat, layer, uv) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, w = Math.hypot(ux, uy, uz), h = Math.hypot(vx, vy, vz); uv = uv || [0, 0, w, h];
    var q = [[a, uv[0], uv[1]], [b, uv[2], uv[1]], [c, uv[2], uv[3]], [d, uv[0], uv[3]]].map(function (e) { return g.v(e[0][0], e[0][1], e[0][2], nx, ny, nz, col, 1, e[1], e[2], ly(layer), mat); }); g.q(q[0], q[1], q[2], q[3]);
  };
})();
