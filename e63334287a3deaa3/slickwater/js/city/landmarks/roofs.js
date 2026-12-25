/*
 * No solid box stands up in the air over a lower roof. Most files make a building with setbacks solid with one box as high as its tower, and on the roof of
 * the lower part one walked into nothing (131 of them). So when a shell has been built, each large box is held against the roofs drawn inside it: where they lie
 * more than 1.5 m under its top it is cut into a low box over everything and narrower ones on top, along the roofs' own edges. What is open above
 * (no roof drawn) keeps its height. o.roofs: false in L.add leaves one alone. tests/landmarks-air.js lists what is still wrong.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, GAP = 1.5, LEVELS = 6;
  function lines(q, h) {   // the edges found along one axis of the box; too many (a round tower): even steps
    // (the next one is always the lowest that is half a metre further on; to look for it 22 times is quicker than to sort tens of thousands)
    q = Float64Array.from(q); var o = [-h], i, v, at = -h, best; for (;;) { best = h - 0.5; for (i = 0; i < q.length; i++) { v = q[i]; if (v < best && v - at > 0.5) best = v; } if (best === h - 0.5 || o.push(at = best) > 22) break; }
    if (o.length > 22) { var n = Math.min(22, Math.ceil(h)); o = []; for (i = 0; i < n; i++) o.push(-h + 2 * h * i / n); } o.push(h); return o;
  }
  function split(k, b, t0, out) {
    var X = k.X, P = k.P, N = k.N, s = Math.sin(b.yaw || 0), c = Math.cos(b.yaw || 0), R = [], U = [], V = [], t, i, j;
    if (!k.roofs) {   // (the roofs of the whole shell, once: three corners and the box round them)
      var F = []; for (t = t0; t < X.length; t += 3) {
        var A = X[t], B = X[t + 1], C = X[t + 2]; if (N[A * 4 + 1] < 30) continue; A *= 3; B *= 3; C *= 3; if (P[A + 1] < 3 && P[B + 1] < 3 && P[C + 1] < 3) continue;
        F.push(P[A], P[A + 2], P[A + 1], P[B], P[B + 2], P[B + 1], P[C], P[C + 2], P[C + 1], Math.min(P[A], P[B], P[C]), Math.max(P[A], P[B], P[C]), Math.min(P[A + 2], P[B + 2], P[C + 2]), Math.max(P[A + 2], P[B + 2], P[C + 2]));
      } k.roofs = Float64Array.from(F);
    }
    var bx = Math.abs(c) * b.hx + Math.abs(s) * b.hz, bz = Math.abs(s) * b.hx + Math.abs(c) * b.hz, T = k.roofs, lowest = 1e9, ax = b.x - bx, ex = b.x + bx, az = b.z - bz, ez = b.z + bz, w0; for (t = 0; t < T.length; t += 13) if (T[t + 9] < ex && T[t + 10] > ax && T[t + 11] < ez && T[t + 12] > az) lowest = Math.min(lowest, T[t + 2], T[t + 5], T[t + 8]);
    if (lowest > b.y1 - GAP) return false;
    for (w0 = 0; w0 < T.length; w0 += 13) {
      if (T[w0 + 9] > ex || T[w0 + 10] < ax || T[w0 + 11] > ez || T[w0 + 12] < az) continue; var q = [], u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (i = 0; i < 9; i += 3) { var dx = T[w0 + i] - b.x, dz = T[w0 + i + 1] - b.z, u = dx * c - dz * s, v = dx * s + dz * c; q.push(u, v, T[w0 + i + 2]); if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
      if (u0 > b.hx || u1 < -b.hx || v0 > b.hz || v1 < -b.hz) continue; var D = (q[4] - q[7]) * (q[0] - q[6]) + (q[6] - q[3]) * (q[1] - q[7]); if (Math.abs(D) < 0.02) continue; var du = (u1 - u0) * 0.003, dv = (v1 - v0) * 0.003; q.push(D, u0 - du, u1 + du, v0 - dv, v1 + dv); R.push(q); if (u1 - u0 > 1.5 && v1 - v0 > 1.5) { U.push(q[0], q[3], q[6]); V.push(q[1], q[4], q[7]); }
    }
    if (!R.length) return false; U = lines(U, b.hx); V = lines(V, b.hz); var m = U.length - 1, n = V.length - 1, H = [], low = 0, all = 0;
    // the highest roof over the middle of each square: every triangle looks only at the squares it can lie over (each square at every triangle took up to 100 ms for one tower)
    var X0 = [], Z0 = [], top = new Float64Array(m * n).fill(-1); for (i = 0; i < m; i++) X0.push((U[i] + U[i + 1]) / 2); for (j = 0; j < n; j++) Z0.push((V[j] + V[j + 1]) / 2);
    for (t = 0; t < R.length; t++) {
      var r = R[t]; for (j = 0; j < n; j++) { var z = Z0[j]; if (z < r[12]) continue; if (z > r[13]) break; for (i = 0; i < m; i++) {
        var x = X0[i]; if (x < r[10]) continue; if (x > r[11]) break; var e = ((r[4] - r[7]) * (x - r[6]) + (r[6] - r[3]) * (z - r[7])) / r[9], f = ((r[7] - r[1]) * (x - r[6]) + (r[0] - r[6]) * (z - r[7])) / r[9]; if (e < -0.001 || f < -0.001 || e + f > 1.001) continue; var y = e * r[2] + f * r[5] + (1 - e - f) * r[8]; if (y > top[j * m + i]) top[j * m + i] = y;
      } }
    }
    for (j = 0; j < n; j++) for (i = 0; i < m; i++) {
      y = top[j * m + i]; var a = (U[i + 1] - U[i]) * (V[j + 1] - V[j]); all += a; if (y > 3 && y < b.y1 - GAP) low += a; else y = b.y1; H.push(y);
    }
    if (low < 12 || low < all * 0.03) return false;
    var Y = [], w = H.slice().sort(function (a, b) { return a - b; }), g = GAP; do { Y = []; w.forEach(function (y) { if (!Y.length || y - Y[Y.length - 1] > g) Y.push(y); }); g *= 1.6; } while (Y.length > LEVELS);   // (each level is the lowest roof of its kind)
    var add = function (u0, u1, v0, v1, y0, y1) { var u = (u0 + u1) / 2, v = (v0 + v1) / 2, q = Object.assign({}, b); q.x = b.x + u * c + v * s; q.z = b.z - u * s + v * c; q.hx = (u1 - u0) / 2; q.hz = (v1 - v0) / 2; q.y0 = y0; q.y1 = y1; out.push(q); };
    add(-b.hx, b.hx, -b.hz, b.hz, b.y0, Y[0]);
    for (var l = 1; l < Y.length; l++) {
      var on = H.map(function (y) { return y >= Y[l] - 0.01; }), I, J; for (j = 0; j < n; j++) for (i = 0; i < m; i++) { if (!on[j * m + i]) continue; for (I = i; I + 1 < m && on[j * m + I + 1];) I++; J = j; more: while (J + 1 < n) { for (t = i; t <= I; t++) if (!on[(J + 1) * m + t]) break more; J++; } for (var a2 = j; a2 <= J; a2++) for (t = i; t <= I; t++) on[a2 * m + t] = false; add(U[i], U[I + 1], V[j], V[J + 1], Y[l - 1], Y[l]); }
    }
    return true;
  }
  (L.before = L.before || []).push(function () {
    L.list.forEach(function (o) {
      if (o.roofs === false || /Bridge|^viaduct|^highLine/.test(o.id)) return;
      var f = o.shell; o.shell = function (k) {
        var t = k.X.length, n = k.solids.length, out = [], i, b; f.call(o, k); k.roofs = null;
        try { for (i = k.solids.length - 1; i >= n; i--) { b = k.solids[i]; if (b.face || b.hx * b.hz < 6 || b.y1 - b.y0 < 4 || b.y1 < 3 + GAP || !split(k, b, t, out)) continue; k.solids.splice(i, 1); L.trimmed = (L.trimmed || 0) + 1; } } catch (e) { console.error('roofs of ' + o.id, e); }
        k.roofs = null; for (i = 0; i < out.length; i++) k.solids.push(out[i]);
      };
    });
  });
})();
