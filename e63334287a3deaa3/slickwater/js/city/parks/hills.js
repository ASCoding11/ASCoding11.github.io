/*
 * The knolls of Central Park south of 72nd Street: how far each lawn really rises above the paths round it (assets/parks/hills.json, made by tools/parks/hills.py from the
 * ground heights of the U.S. Geological Survey). Paths, drives and lakes stay level. The floor, what grows there and the blades of grass all go up with it.
 *   RP.Parks.rise(x, z)   metres over the level ground there (0 nearly everywhere)
 */
(function () {
  'use strict';
  var K = RP.Parks, C = RP.City, P = RP.Pool, F = RP.Flora, D = null, LOW = -0.08, x0 = 1e9, z0 = 1e9, x1 = 1e9, z1 = 1e9, W = 0;
  fetch('assets/parks/hills.json?v=' + K.VERSION).then(function (r) { return r.json(); }).then(function (J) {
    var s = atob(J.d), q = new Float32Array(J.w * J.h).fill(LOW), i, o = 0, c; for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); if (c) q[o++] = c * J.u; else o += s.charCodeAt(++i); }   // (0, n: n level places)
    D = q; W = J.w; x0 = J.x; z0 = J.z; x1 = x0 + (J.w - 2) * 2; z1 = z0 + (J.h - 2) * 2;
  }).catch(function (e) { console.warn('hills', e); });
  // the heights stand at the even metres; between them straight, as the mesh is
  function rise(x, z) {
    if (!D || x <= x0 || z <= z0 || x >= x1 || z >= z1) return 0; var u = (x - x0) / 2, v = (z - z0) / 2, i = Math.floor(u), j = Math.floor(v), o = j * W + i, a = D[o], b = D[o + 1], c = D[o + W], d = D[o + W + 1]; u -= i; v -= j;
    var h = u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); return h > 0 ? h : 0;
  }
  K.rise = rise;
  var floor0 = C.floor; C.floor = function (x, z) { var h = x < x1 && x > x0 && z < z1 && z > z0 ? rise(x, z) : 0; return h ? floor0(x, z) + h : floor0(x, z); };
  // a tree goes up as a whole, everything else where it stands
  var tree = false, tree0 = F.addTree, set0 = P.set;
  F.addTree = function (S, kind, x, y, z) { var h = rise(x, z); if (h) arguments[3] = y + h - 0.06; tree = true; var r = tree0.apply(this, arguments); tree = false; return r; };
  P.set = function () { var S = set0.apply(this, arguments), add = S.add; S.add = function (m, x, y, z) { if (!tree && x < x1 && x > x0 && z < z1 && z > z0) { var h = rise(x, z); if (h) arguments[2] = y + h; } return add.apply(S, arguments); }; return S; };
  // the lawn itself, for the ground of one of the park's pieces (parks.js): its triangles, a millisecond's worth a step
  K.knolls = function* (p, cx, cz, k, vert, X) {
    if (!D || !/^cp\d/.test(p.id)) return; var b = p.b, i0 = Math.max(1, Math.ceil((b[0] + 2 - x0) / 2)), i1 = Math.min(W - 2, Math.floor((b[2] - 2 - x0) / 2)), j0 = Math.max(1, Math.ceil((b[1] + 2 - z0) / 2)), j1 = Math.min(D.length / W - 2, Math.floor((b[3] - 2 - z0) / 2)), at = new Map(), i, j;
    function v(i, j) { var o = j * W + i, n = at.get(o); if (n == null) { var gx = D[o - 1] - D[o + 1], gz = D[o - W] - D[o + W], l = Math.hypot(gx, 4, gz); n = vert(x0 + i * 2 - cx, 0.15 + D[o], z0 + j * 2 - cz, k, gx / l, 4 / l, gz / l); at.set(o, n); } return n; }
    // squares of 16, 8 and 4 metres where two triangles lie within 6 cm of what is walked on (the seams between them show the lawn below, which is the same green)
    function even(i, j, s) { var o = j * W + i, a = D[o], b = D[o + s], c = D[o + s * W], d = D[o + s * W + s], x, y; if (a < 0 && b < 0 && c < 0 && d < 0) { for (y = 0; y <= s; y++) for (x = 0; x <= s; x++) if (D[o + y * W + x] >= 0) return false; return true; }
      for (y = 0; y <= s; y++) for (x = 0; x <= s; x++) { var h = D[o + y * W + x], m = x + y < s ? a + ((b - a) * x + (c - a) * y) / s : d + ((c - d) * (s - x) + (b - d) * (s - y)) / s; if (h < 0 || Math.abs(m - h) > 0.06) return false; } return true; }
    function square(i, j, s) {
      if (i >= i1 || j >= j1) return; if (s > 1 && (i + s > i1 || j + s > j1 || !even(i, j, s))) { s /= 2; square(i, j, s); square(i + s, j, s); square(i, j + s, s); square(i + s, j + s, s); return; }
      var o = j * W + i; if (D[o] < 0 && D[o + s] < 0 && D[o + s * W] < 0 && D[o + s * W + s] < 0) return; var a = v(i, j), c = v(i + s, j), d = v(i, j + s), e = v(i + s, j + s); X.push(a, d, c, c, d, e);
    }
    var since = performance.now(); for (j = j0; j < j1; j += 8) for (i = i0; i < i1; i += 8) { square(i, j, 8); if (performance.now() - since > 1.2) { yield; since = performance.now(); } }
  };
})();
