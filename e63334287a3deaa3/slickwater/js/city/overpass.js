/*
 * East Houston Street goes over the FDR Drive (RP.Overpass): where the street is higher than the city's level ground, and what holds it up.
 *
 * From Baruch Drive the street climbs to a platform across the drive, 5.1 m up; Mangin Street comes up to it from the south, and four slopes beside the drive lead down from it: to the drive uptown and downtown,
 * from it, and along the lots. Edges and widths are the City's map of the roadways, where the drive runs the laser scan (tools/city/drive.py), the heights the clearance the drive has there and the lengths of the
 * slopes. The roads on it: tools/city/houston.py.
 *
 *   RP.Overpass.at(x, z)     metres the ground there stands over its level (0 nearly everywhere; the bridge over the drive isn't ground)      slab(x, z)  on that bridge?      plain(x, z)  on the loop's bare roadway?      top(x, z)  either of them
 *   RP.Overpass.road(P)      a road's points [x, z, ...] with one every 4 m and their heights, or null if it stays on the ground (roads.js)
 *
 * The ground of the tiles is cut along the pieces below and goes up with what is on it: sidewalks, curbs, paint, trees, lamps, parked cars. Tests: tests/overpass-check.js
 */
(function () {
  'use strict';
  var T = THREE, C = RP.City, P = RP.Pool, F = RP.Flora, L = RP.Landmarks, O = RP.Overpass = {}, PI = Math.PI, TOP = O.TOP = 5.1, THICK = 0.9, CELL = 16;
  // cross-sections: x, z, height at one edge, x, z, height at the other. Of the slopes the drive's side comes first
  var R = {
    nw: [[2868.43, 3332.42, 5.1, 2853.66, 3342.14, 4.95], [2866.47, 3327.94, 5.05, 2854.66, 3333.11, 5.05], [2864.5, 3323.45, 4.9, 2854.12, 3328, 4.9], [2862.82, 3319.6, 4.7, 2852.36, 3324.18, 4.7], [2856.8, 3305.86, 3.84, 2846.01, 3310.59, 3.84], [2850.79, 3292.12, 2.98, 2840.21, 3296.75, 2.98], [2844.77, 3278.38, 2.12, 2834.52, 3282.86, 2.12], [2838.76, 3264.63, 1.26, 2828.64, 3269.05, 1.26], [2832.75, 3250.88, 0.4, 2822.38, 3255.42, 0.4], [2831.07, 3247.04, 0.2, 2820.24, 3251.77, 0.2], [2829.11, 3242.55, 0.05, 2817.74, 3247.53, 0.05], [2827.15, 3238.07, 0, 2815.29, 3243.27, 0]],
    sw: [[2888.93, 3381.78, 5.1, 2872.5, 3387.3, 5.1], [2890.96, 3386.25, 5.04, 2875.75, 3391.92, 5.04], [2892.96, 3390.73, 4.86, 2878.07, 3396.28, 4.86], [2894.62, 3394.59, 4.62, 2879.54, 3400.22, 4.62], [2900.33, 3408.47, 3.58, 2884.78, 3414.27, 3.58], [2905.57, 3422.53, 2.55, 2890.07, 3428.29, 2.55], [2910.68, 3436.62, 1.52, 2895.3, 3442.32, 1.52], [2915.55, 3450.8, 0.48, 2900.22, 3456.47, 0.48], [2916.88, 3454.79, 0.24, 2901.6, 3460.45, 0.24], [2918.4, 3459.45, 0.06, 2903.07, 3465.13, 0.06], [2919.92, 3464.12, 0, 2904.54, 3469.81, 0]],
    ne: [[2888.39, 3325.89, 5.1, 2896.82, 3322.21, 5.1], [2886.42, 3321.39, 5.05, 2894.85, 3317.7, 5.05], [2884.45, 3316.9, 4.88, 2892.88, 3313.21, 4.88], [2882.77, 3313.05, 4.66, 2891.2, 3309.36, 4.66], [2876.05, 3297.71, 3.6, 2884.48, 3294.02, 3.6], [2869.33, 3282.37, 2.55, 2877.76, 3278.68, 2.55], [2862.62, 3267.03, 1.5, 2871.05, 3263.34, 1.5], [2855.91, 3251.68, 0.44, 2864.34, 3248, 0.44], [2854.23, 3247.83, 0.22, 2862.66, 3244.15, 0.22], [2852.27, 3243.34, 0.05, 2860.7, 3239.66, 0.05], [2850.31, 3238.85, 0, 2858.74, 3235.17, 0]],
    se: [[2909.56, 3375.15, 5.1, 2918.49, 3371.82, 5.1], [2911.54, 3379.64, 5.04, 2920.52, 3376.3, 5.04], [2913.46, 3384.16, 4.84, 2922.5, 3380.79, 4.84], [2915.07, 3388.04, 4.57, 2924.16, 3384.65, 4.57], [2921.78, 3404.75, 3.22, 2931.34, 3401.19, 3.22], [2928.01, 3421.65, 1.87, 2938.3, 3417.83, 1.87], [2933.98, 3438.65, 0.52, 2944.34, 3434.81, 0.52], [2935.34, 3442.63, 0.26, 2945.68, 3438.8, 0.26], [2936.92, 3447.26, 0.06, 2947.24, 3443.44, 0.06], [2938.53, 3451.9, 0, 2948.9, 3448.06, 0]],
    houston: [[2778.83, 3362.88, 0, 2787.93, 3401.01, 0], [2783.6, 3361.74, 0.06, 2792.68, 3399.81, 0.06], [2788.36, 3360.61, 0.24, 2797.43, 3398.6, 0.24], [2792.45, 3359.63, 0.49, 2801.51, 3397.57, 0.49], [2804.71, 3356.71, 1.36, 2813.72, 3394.46, 1.36], [2817.35, 3353.69, 2.27, 2826.32, 3391.25, 2.27], [2831.58, 3349.99, 3.29, 2840.6, 3387.6, 3.29], [2845.95, 3345.99, 4.32, 2855.6, 3386.4, 4.32], [2853.66, 3342.14, 4.95, 2866, 3384.6, 4.95]],
    mangin: [[2855.6, 3386.4, 4.32, 2840.6, 3387.6, 3.29], [2856.7, 3397, 3.46, 2842.14, 3398.76, 3.46], [2858.23, 3408.99, 2.85, 2843.74, 3410.74, 2.85], [2860.01, 3422.98, 2.15, 2845.6, 3424.72, 2.15], [2861.8, 3436.97, 1.45, 2847.47, 3438.7, 1.45], [2863.58, 3450.95, 0.75, 2849.33, 3452.68, 0.75], [2864.6, 3458.95, 0.35, 2850.4, 3460.66, 0.35], [2865.36, 3464.94, 0.09, 2851.2, 3466.66, 0.09], [2866.13, 3470.94, 0, 2851.99, 3472.65, 0]]
  };
  var WEST = [[2869.81, 3335.08], [2873.37, 3343.3], [2877.23, 3352.39], [2880.93, 3361.5], [2884.51, 3370.7], [2888.36, 3380.93]], EAST = [[2889.25, 3326.61], [2892.84, 3334.91], [2896.8, 3344.25], [2900.64, 3353.69], [2904.32, 3363.14], [2908.22, 3373.51]], BARE = [[2870.07, 3344.72], [2873.91, 3353.78], [2877.58, 3362.83], [2881.14, 3371.98]], RIVER = [[2902.81, 3335.08], [2908.28, 3347.32], [2913.5, 3359.64]];   // (the bridge's two edges along the drive, from uptown to downtown; from there to BARE the loop is roadway only; the platform's edge toward the river)
  var OVAL = [2885.6, 3355.6, 7.6, 4.9, -0.24];   // the island in the middle of the loop: middle, half its length and width, turn

  // ------------------------------------------------------------------ the pieces: triangles [a, b, c], each corner [x, z, height]
  var i, G = [], S = [], cells = new Map(), box = [1e9, 1e9, -1e9, -1e9];
  function ends(r, i) { var a = r[i]; return [[a[0], a[1], a[2]], [a[3], a[4], a[5]]]; }
  function strip(r) { for (var i = 1; i < r.length; i++) { var a = ends(r, i - 1), b = ends(r, i); G.push([a[0], a[1], b[1]], [a[0], b[1], b[0]]); } }
  function many(p) { T.ShapeUtils.triangulateShape(p.map(function (q) { return new T.Vector2(q[0], q[1]); }), []).forEach(function (f) { G.push([p[f[0]], p[f[1]], p[f[2]]]); }); }
  function up(p) { return [p[0], p[1], TOP]; }
  var hn = R.houston.length - 1; Object.keys(R).forEach(function (k) { strip(R[k]); });
  many([ends(R.houston, hn)[0], ends(R.nw, 0)[0], up(WEST[0])].concat(BARE.map(up), [up(WEST[5]), ends(R.sw, 0)[0], ends(R.sw, 0)[1], ends(R.houston, hn)[1]]));
  many(EAST.slice().reverse().map(up).concat([ends(R.ne, 0)[0], ends(R.ne, 0)[1]], RIVER.map(up), [ends(R.se, 0)[1], ends(R.se, 0)[0]]));
  var bare = [up(WEST[0])].concat(BARE.map(up), [up(WEST[5])]), from = G.length; for (i = 1; i < 6; i++) { if (i > 1) G.push([bare[i - 1], up(WEST[i - 1]), up(WEST[i])]); if (i < 5) G.push([bare[i - 1], up(WEST[i]), bare[i]]); }
  G.slice(from).forEach(function (t) { t.bare = true; });
  for (i = 1; i < WEST.length; i++) { var a = up(WEST[i - 1]), b = up(WEST[i]), c = up(EAST[i]), d = up(EAST[i - 1]); S.push([a, b, c], [a, c, d]); }
  G.forEach(function (t) { put(t, 0); }); S.forEach(function (t) { put(t, 1); });
  function put(t, s) {
    t.slab = s; t.n = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1]); if (t.n < 0) { var q = t[1]; t[1] = t[2]; t[2] = q; t.n = -t.n; }
    var x0 = Math.min(t[0][0], t[1][0], t[2][0]), x1 = Math.max(t[0][0], t[1][0], t[2][0]), z0 = Math.min(t[0][1], t[1][1], t[2][1]), z1 = Math.max(t[0][1], t[1][1], t[2][1]); t.b = [x0, z0, x1, z1]; box = [Math.min(box[0], x0), Math.min(box[1], z0), Math.max(box[2], x1), Math.max(box[3], z1)];
    for (var i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (var j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { var k = i * 4096 + j, l = cells.get(k); if (!l) cells.set(k, l = []); l.push(t); }
  }
  O.box = box; O.G = G; O.S = S;
  // how high the plane of a piece is at a place, and the piece somebody stands on
  function plane(t, x, z) { var a = t[0], b = t[1], c = t[2], u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (z - a[1])) / t.n, v = ((b[0] - a[0]) * (z - a[1]) - (x - a[0]) * (b[1] - a[1])) / t.n; plane.in = u >= -1e-4 && v >= -1e-4 && u + v <= 1.0001; return a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v; }
  function find(x, z) { if (!(x > box[0] && x < box[2] && z > box[1] && z < box[3])) return null; var l = cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)), i, h; if (l) for (i = 0; i < l.length; i++) { h = plane(l[i], x, z); if (plane.in) { find.h = h > 0 ? h : 0; return l[i]; } } return null; }
  O.at = function (x, z) { var t = find(x, z); return t && !t.slab ? find.h : 0; };
  O.slab = function (x, z) { var t = find(x, z); return !!t && !!t.slab; };
  O.plain = function (x, z) { var t = find(x, z); return !!t && !!(t.slab || t.bare); };
  O.top = function (x, z) { return find(x, z) ? find.h : 0; };
  O.road = function (Q) {
    var X = [Q[0], Q[1]], Y, i, k, n, any = false, near = false; for (i = 0; i + 3 < Q.length; i += 2) if (Math.max(Q[i], Q[i + 2]) > box[0] && Math.min(Q[i], Q[i + 2]) < box[2] && Math.max(Q[i + 1], Q[i + 3]) > box[1] && Math.min(Q[i + 1], Q[i + 3]) < box[3]) near = true; if (!near) return null;
    for (i = 0; i + 3 < Q.length; i += 2) { n = Math.max(1, Math.ceil(Math.hypot(Q[i + 2] - Q[i], Q[i + 3] - Q[i + 1]) / 4)); for (k = 1; k <= n; k++) X.push(Q[i] + (Q[i + 2] - Q[i]) * k / n, Q[i + 1] + (Q[i + 3] - Q[i + 1]) * k / n); }
    Y = new Float32Array(X.length / 2); for (i = 0; i < Y.length; i++) { Y[i] = O.top(X[i * 2], X[i * 2 + 1]); if (Y[i] > 0.01) any = true; } return any ? { P: new Float32Array(X), Y: Y } : null;
  };

  // ------------------------------------------------------------------ whoever stands there, and what
  var floor0 = C.floor; C.floor = function (x, z) { return x > box[0] && x < box[2] && z > box[1] && z < box[3] ? floor0(x, z) + O.at(x, z) : floor0(x, z); };   // (the bridge is a thing to stand on, like any other: below)
  var tree = false, tree0 = F.addTree, set0 = P.set;
  F.addTree = function (S, kind, x, y, z) { var h = O.at(x, z); if (h) arguments[3] = y + h; tree = true; var r = tree0.apply(this, arguments); tree = false; return r; };
  P.set = function () { var S = set0.apply(this, arguments), add = S.add; S.add = function (m, x, y, z) { if (!tree && x > box[0] && x < box[2] && z > box[1] && z < box[3]) { var h = O.at(x, z); if (h) arguments[2] = y + h; } return add.apply(S, arguments); }; return S; };
  O.lamps = function (l) { for (var i = 0; i < l.length; i += 4) l[i + 1] += O.at(l[i], l[i + 2]); return l; };

  // ------------------------------------------------------------------ the ground of the tiles
  // a flat piece (corners [x, y, z, ...]) cut along the three sides of a triangle: gives back what lies in it, and puts the rest into out
  function part(Q, q, out) {
    for (var k = 0; k < 3; k++) {
      var a = q[k], b = q[(k + 1) % 3], A = [], B = [], n = Q.length, d = Q.map(function (p) { return (b[0] - a[0]) * (p[2] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); });
      for (var i = 0; i < n; i++) { var p = Q[i], r = Q[(i + 1) % n], e = d[i], f = d[(i + 1) % n]; (e >= 0 ? A : B).push(p); if (e >= 0 !== f >= 0) { var t = e / (e - f), m = [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t, p[2] + (r[2] - p[2]) * t, p[3], p[4], p[5]]; A.push(m); B.push(m); } }
      if (B.length > 2) out.push(B); Q = A; if (Q.length < 3) return null;
    } return Q;
  }
  function here(t) { return t.x0 < box[2] && t.x0 + 256 > box[0] && t.z0 < box[3] && t.z0 + 256 > box[1]; }
  function ground(t) {
    var g = t.ground && t.ground.geometry; if (!here(t) || !g || !g.index) return; var mx = t.x0 + 128, mz = t.z0 + 128, D = g.attributes.aP.data.array, X = g.index.array, V = [], N = [], base = D.length / 6, i, j, H = [];
    G.concat(S).forEach(function (f) { if (f.b[0] >= t.x0 + 256 || f.b[2] <= t.x0 || f.b[1] >= t.z0 + 256 || f.b[3] <= t.z0) return; var a = f[0], u = [f[1][0] - a[0], f[1][2] - a[2], f[1][1] - a[1]], v = [f[2][0] - a[0], f[2][2] - a[2], f[2][1] - a[1]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) * (n[1] < 0 ? -1 : 1);
      n = n.map(function (e) { return Math.round(e / l * 127) & 255; }); H.push({ f: f, P: f.slice(0, 3).map(function (p) { return [(p[0] - mx) * 64, (p[1] - mz) * 64]; }), b: [(f.b[0] - mx) * 64, (f.b[1] - mz) * 64, (f.b[2] - mx) * 64, (f.b[3] - mz) * 64], w0: n[0] | n[1] << 8, w1: n[2] }); });
    function vert(p) { V.push(Math.round(p[0]), Math.round(p[1]), Math.round(p[2]), p[3], p[4], p[5]); return base + V.length / 6 - 1; }
    function fan(I) { for (var k = 1; k + 1 < I.length; k++) N.push(I[0], I[k], I[k + 1]); }
    for (i = 0; i < X.length; i += 3) {
      var a = X[i] * 6, b = X[i + 1] * 6, c = X[i + 2] * 6, x0 = Math.min(D[a], D[b], D[c]), x1 = Math.max(D[a], D[b], D[c]), z0 = Math.min(D[a + 2], D[b + 2], D[c + 2]), z1 = Math.max(D[a + 2], D[b + 2], D[c + 2]), Q = null;
      for (j = 0; j < H.length; j++) {
        var h = H[j]; if (x1 <= h.b[0] || x0 >= h.b[2] || z1 <= h.b[1] || z0 >= h.b[3]) continue; if (!Q) Q = [[a, b, c].map(function (o) { return [D[o], D[o + 1], D[o + 2], D[o + 3], D[o + 4], D[o + 5]]; })];
        var W = []; Q.forEach(function (q) {
          var e = part(q, h.P, W); if (!e) return; var flat = (e[0][4] >> 8 & 255) > 100 && (e[0][4] >> 8 & 255) < 128;
          if (h.f.bare) { if (flat) fan(e.map(function (p) { return vert([p[0], TOP * 64, p[2], p[3] & 255, p[4], p[5]]); })); return; }   // (none of the drive's edges and islands on the loop)
          if (!h.f.slab) { fan(e.map(function (p) { var y = plane(h.f, p[0] / 64 + mx, p[2] / 64 + mz); return vert([p[0], p[1] + y * 64, p[2], p[3], flat ? h.w0 : p[4], flat ? h.w1 : p[5]]); })); return; }
          if (flat) { fan(e.map(function (p) { return vert([p[0], 0, p[2], p[3] & 255, p[4], p[5]]); })); fan(e.map(function (p) { return vert([p[0], TOP * 64, p[2], p[3] & 255, p[4], p[5]]); })); }   // (under the bridge the drive goes on without the loop's islands, and on it there is roadway from edge to edge)
        }); Q = W;
      }
      if (!Q) N.push(X[i], X[i + 1], X[i + 2]); else Q.forEach(function (q) { fan(q.map(vert)); });
    }
    if (C.at(OVAL[0], OVAL[1]) === t) oval(vert, N, mx, mz);
    var n = base + V.length / 6, buf = new ArrayBuffer(n * 12), all = new Int16Array(buf); all.set(D); all.set(V, D.length); var bb = g.boundingBox.clone(); bb.max.y = Math.max(bb.max.y, TOP + 1);
    var m = RP.Ground.ground({ v: buf, i: n > 65535 ? new Uint32Array(N) : new Uint16Array(N), n: n }, bb); t.ground.geometry = m.geometry; g.dispose();
    for (var z = 0; z < 512; z++) for (var x = 0; x < 512; x++) if (t.kinds[z * 512 + x] < 254 && t.x0 + x / 2 > box[0] && t.x0 + x / 2 < box[2] && O.plain(t.x0 + (x + 0.5) / 2, t.z0 + (z + 0.5) / 2)) t.kinds[z * 512 + x] = 0;
  }
  function round(n, k) { var A = [], c = Math.cos(OVAL[4]), s = Math.sin(OVAL[4]); for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, u = Math.cos(a) * (OVAL[2] - k), v = Math.sin(a) * (OVAL[3] - k); A.push([OVAL[0] + u * c - v * s, OVAL[1] + u * s + v * c, Math.cos(a) * c - Math.sin(a) * s, Math.cos(a) * s + Math.sin(a) * c]); } return A; }
  function oval(vert, N, mx, mz) {   // its curb, the curb's top, and what it is paved with
    var n = 28, A = round(n, 0), B = round(n, 0.16), y = TOP * 64, h = y + 9.6, UP = 127 << 8, i; function at(p, y, k, w0, w1) { return vert([(p[0] - mx) * 64, y, (p[1] - mz) * 64, k * 256, w0, w1]); }
    var a = A.map(function (p) { var w = Math.round(p[2] * 127) & 255, v = Math.round(p[3] * 127) & 255; return [at(p, y, 2, w, v), at(p, h, 2, w, v), at(p, h, 2, UP, 0)]; }), b = B.map(function (p) { return [at(p, h, 2, UP, 0), at(p, h, 8, UP, 0)]; });
    for (i = 0; i < n; i++) { var j = (i + 1) % n; N.push(a[i][0], a[i][1], a[j][1], a[i][0], a[j][1], a[j][0], a[i][2], b[i][0], b[j][0], a[i][2], b[j][0], a[j][2]); if (i > 1) N.push(b[0][1], b[i][1], b[i - 1][1]); }
  }
  C.on('tile', ground);

  // the paint goes up too, in bits no longer than the ground takes to bend; and the bridge has its own: [kind, x, z, x, z, width]
  var LINES = O.LINES = [];
  function paint(t) {
    var g = t.marks && t.marks.geometry; if (!here(t) || !g || !g.index) return; var D = g.attributes.aP.data.array, X = g.index.array, V = [], ox = t.x0 + 128, oz = t.z0 + 128, i, k, any = false;
    // (the edges and arrows of the drive that lie on the loop: those of the drive's own lanes stay below)
    function loop(q) { var x = 0, z = 0; q.forEach(function (p) { x += p[0] / 256; z += p[1] / 256; }); var f = find(x + ox, z + oz); return !!f && !!f.bare; }
    function push(q, y) { var h = q.map(function (p) { return y == null ? O.at(p[0] / 64 + ox, p[1] / 64 + oz) : y; }), k; if (Math.max.apply(0, h) - Math.min.apply(0, h) > 1.2) return;   // (half over the edge)
      for (k = 0; k < 4; k++) V.push(q[k][0], q[k][1], q[k][2], q[k][3], q[k][4], q[k][5], q[k][6], Math.round(h[k] * 64)); }
    for (i = 0; i < X.length; i += 6) {
      var q = [X[i], X[i + 1], X[i + 2], X[i + 5]].map(function (v) { return Array.prototype.slice.call(D, v * 8, v * 8 + 8); }), x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; q.forEach(function (p) { var x = p[0] / 64 + ox, z = p[1] / 64 + oz; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
      if (x1 < box[0] || x0 > box[2] || z1 < box[1] || z0 > box[3]) { push(q, 0); continue; } any = true; if (loop(q)) continue;
      var n = Math.max(1, Math.ceil(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / 160)), mid = function (a, b, f) { return a.map(function (v, k) { return k < 4 ? Math.round(v + (b[k] - v) * f) : v; }); }; for (k = 0; k < n; k++) push([mid(q[0], q[1], k / n), mid(q[0], q[1], (k + 1) / n), mid(q[3], q[2], (k + 1) / n), mid(q[3], q[2], k / n)]);
    }
    if (!any) return;
    LINES.forEach(function (l) { if (C.at((l[1] + l[3]) / 2, (l[2] + l[4]) / 2) !== t) return; var A = [(l[1] - ox) * 64, (l[2] - oz) * 64, (l[3] - ox) * 64, (l[4] - oz) * 64], len = Math.hypot(A[2] - A[0], A[3] - A[1]), w = l[5] * 32, hw = Math.max(1, Math.round(w)), px = -(A[3] - A[1]) / len * w, pz = (A[2] - A[0]) / len * w, k = l[0] | hw << 8;
      push([[-1, 0], [-1, 1], [1, 1], [1, 0]].map(function (s) { return [Math.round((s[1] ? A[2] : A[0]) + px * s[0]), Math.round((s[1] ? A[3] : A[1]) + pz * s[0]), s[1] ? Math.round(len) : 0, s[0] * hw, k, 90 << 8, Math.round(len)]; }), TOP); });
    var m = V.length / 32, I = m * 4 > 65535 ? new Uint32Array(m * 6) : new Uint16Array(m * 6), buf = new Int16Array(V).buffer; for (i = 0; i < m; i++) I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    var bb = g.boundingBox.clone(); bb.max.y = Math.max(bb.max.y, TOP + 1); t.marks.geometry = RP.Ground.marks({ v: buf, i: I, n: m * 4 }, bb).geometry; g.dispose();
  }
  RP.sys.add('overpass', { order: 12.95, init: function () { C.on('tile', paint); } });   // (after streets.js and cuts.js, which lay the paint and take it away)

  // ------------------------------------------------------------------ what holds it up: walls of concrete with a pipe rail, and the bridge itself
  var st = L.style, WALL = 0.32, RAIL = 1.02, squares = {};
  st('liftWall', { kind: 0, tex: 'concrete', wall: '#9a8d78', jw: 6.1, rough: 0.92, grit: 1 }); st('liftDeck', { kind: 0, tex: 'concrete', wall: '#857b6c', jw: 6.1, rough: 0.92, grit: 1 }); st('liftRail', { kind: 0, tex: 'stucco', wall: '#5b2c24', rough: 0.5, grit: 0.6 });
  function edge(r, k) { return r.map(function (q, i) { return ends(r, i)[k]; }); }
  function flip(l) { return l.slice().reverse(); }
  var LOW = 5.5, RUNS = [   // [the line it follows, how far down it goes]
    [flip(edge(R.nw, 0)).concat([up(WEST[0])]), LOW], [flip(edge(R.ne, 0)).concat([up(EAST[0])]), LOW], [[up(WEST[5])].concat(edge(R.sw, 0)), LOW], [[up(EAST[5])].concat(edge(R.se, 0)), LOW], [[up(WEST[0]), up(EAST[0])], THICK], [[up(WEST[5]), up(EAST[5])], THICK],
    [flip(edge(R.ne, 1)).concat(RIVER.map(up), edge(R.se, 1)), LOW], [edge(R.houston, 0).concat(edge(R.nw, 1).slice(1)), LOW], [edge(R.houston, 1).slice(0, hn - 1).concat(edge(R.mangin, 1).slice(1)), LOW], [flip(edge(R.mangin, 0)).concat([ends(R.houston, hn)[1]], edge(R.sw, 1)), LOW]];
  function line(l) {   // stations at most 5 m apart, only where the ground is up
    var A = [], s = 0, i, k; for (i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 5)); if (d < 0.05) continue; for (k = A.length ? 1 : 0; k <= n; k++) A.push({ x: a[0] + (b[0] - a[0]) * k / n, y: a[2] + (b[2] - a[2]) * k / n, z: a[1] + (b[1] - a[1]) * k / n, s: s + d * k / n }); s += d; }
    A = A.filter(function (q) { return q.y > 0.22; }); A.forEach(function (q, i) { var a = A[Math.max(0, i - 1)], b = A[Math.min(A.length - 1, i + 1)], u = [q.x - a.x, q.z - a.z], v = [b.x - q.x, b.z - q.z], lu = Math.hypot(u[0], u[1]) || 1, lv = Math.hypot(v[0], v[1]) || 1, x = u[0] / lu + v[0] / lv, z = u[1] / lu + v[1] / lv, w = Math.hypot(x, z); q.tx = x / w; q.tz = z / w; q.yaw = Math.atan2(q.tx, q.tz); }); return A;
  }
  function square(x, z) { var i = Math.floor(x / 256), j = Math.floor(z / 256), k = i + '_' + j; return squares[k] || (squares[k] = { i: i, j: j, f: [] }); }
  RUNS.forEach(function (r) {
    var A = line(r[0]), from = 0, i; function done(a, b) { var B = A.slice(a, b + 1), q = square((A[a].x + A[a + 1].x) / 2, (A[a].z + A[a + 1].z) / 2); q.f.push(function (k) { wall(k, B, r[1], a === 0, b === A.length - 1); }); }
    for (i = 1; i < A.length - 1; i++) if (square((A[i].x + A[i + 1].x) / 2, (A[i].z + A[i + 1].z) / 2) !== square((A[i - 1].x + A[i].x) / 2, (A[i - 1].z + A[i].z) / 2)) { done(from, i); from = i; } done(from, A.length - 1);
  });
  function wall(k, A, deep, first, last) {
    var h = 0.2, i, q; k.sweep(A, [[-h, -deep], [-h, WALL], [h, WALL], [h, -deep]], 'liftWall');
    [[A[0], -1, first], [A[A.length - 1], 1, last]].forEach(function (e) { var q = e[0], m = e[1]; if (e[2]) k.poly([[q.x - q.tz * h, q.y - deep, q.z + q.tx * h], [q.x + q.tz * h, q.y - deep, q.z - q.tx * h], [q.x + q.tz * h, q.y + WALL, q.z - q.tx * h], [q.x - q.tz * h, q.y + WALL, q.z + q.tx * h]], 'liftWall', { n: [q.tx * m, 0, q.tz * m] }); });
    [0.66, RAIL].forEach(function (y) { k.tube(A.map(function (q) { return [q.x, q.y + y, q.z]; }), 0.035, 5, 'liftRail'); });
    for (i = 1; i < A.length; i++) {
      var a = A[i - 1], b = A[i], l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(l / 2.5)), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, yaw = Math.atan2(b.x - a.x, b.z - a.z), j;
      for (j = i > 1 ? 1 : 0; j <= n; j++) { var t = j / n, X = a.x + (b.x - a.x) * t, Y = a.y + (b.y - a.y) * t, Z = a.z + (b.z - a.z) * t; k.tube([[X, Y + WALL - 0.02, Z], [X, Y + RAIL, Z]], 0.035, 5, 'liftRail'); }
      var y1 = Math.max(a.y, b.y) + WALL, y0 = deep < 1 ? TOP - deep : -0.2; k.solids.push({ x: x, z: z, hx: h, hz: l / 2 + 0.1, y0: y0, y1: y1, yaw: yaw, mat: 'stone' }, { x: x, z: z, hx: 0.05, hz: l / 2, y0: y1, y1: y1 + RAIL - WALL, yaw: yaw, mat: 'metal', see: true, thru: true });
    }
  }
  function mid(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  square(2889, 3356).f.push(function (k) {
    [[0.95, 0.37], [0.77, 0.66], [0.48, 0.89]].forEach(function (q) { k.solids.push({ x: OVAL[0], z: OVAL[1], hx: OVAL[3] * q[1], hz: OVAL[2] * q[0], y0: TOP - 0.1, y1: TOP + 0.15, yaw: PI / 2 - OVAL[4], mat: 'stone', deck: true, kind: 'deck' }); });   // the island
    var un = TOP - THICK, i, a, b, c, d; k.poly(WEST.concat(flip(EAST)).map(function (p) { return [p[0], un, p[1]]; }), 'liftDeck', { n: [0, -1, 0] });
    for (i = 1; i < WEST.length; i++) {
      a = WEST[i - 1]; b = WEST[i]; c = EAST[i - 1]; d = EAST[i]; k.quad([b[0], 0, b[1]], [a[0], 0, a[1]], [a[0], un, a[1]], [b[0], un, b[1]], 'liftWall', { u: i * 9.5 }); k.quad([c[0], 0, c[1]], [d[0], 0, d[1]], [d[0], un, d[1]], [c[0], un, c[1]], 'liftWall', { u: i * 9.5 });
      var p = mid(a, b), q = mid(c, d), m = mid(p, q), l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); k.solids.push({ x: m[0], z: m[1], hx: Math.hypot(q[0] - p[0], q[1] - p[1]) / 2 + 0.9, hz: l / 2 + 0.3, y0: un, y1: TOP, yaw: yaw, mat: 'stone', deck: true, kind: 'deck' });
      [p, q].forEach(function (e, s) { k.solids.push({ x: e[0] - Math.cos(yaw) * (s ? -0.3 : 0.3), z: e[1] + Math.sin(yaw) * (s ? -0.3 : 0.3), hx: 0.3, hz: l / 2 + 0.1, y0: -0.2, y1: un, yaw: yaw, mat: 'stone' }); });
    }
  });
  Object.keys(squares).forEach(function (n) { var q = squares[n]; L.add('overpass_' + n, { x: (q.i + 0.5) * 256, z: (q.j + 0.5) * 256, near: 200, local: true, shell: function (k) { q.f.forEach(function (f) { f(k); }); } }); });

  // ------------------------------------------------------------------ under the bridge: none of the drive's tall lamps nor of the loop's things; lamps on its underside instead
  function under(l) { return O.slab(l[0], l[1]); }
  RP.Drive.lamps = RP.Drive.lamps.filter(function (l) { return !under(l); });
  L.before.push(function () {
    if (!RP.Props) return; for (var x = 2866; x < 2914; x += 3) for (var z = 3328; z < 3384; z += 3) if (O.slab(x, z)) RP.Props.clear.push([x, z, 2]);
    RP.Props.more.push(function (t) { if (C.at(2889, 3356) === t) [1, 3, 4].forEach(function (i) { [0.25, 0.75].forEach(function (f) { t.stLamps.push(WEST[i][0] + (EAST[i][0] - WEST[i][0]) * f, TOP - THICK - 0.15, WEST[i][1] + (EAST[i][1] - WEST[i][1]) * f, 3); }); }); });
  });
})();
