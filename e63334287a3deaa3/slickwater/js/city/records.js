/*
 * What the City's own lists say stands on the sidewalks (RP.Records): the kiosks with the screens where they are and no others, and the bus
 * shelters and newsstands the map lost. Where: assets/streets/records.json (tools/streets/records.py). props.js calls it for each tile.
 *
 *   RP.Records.tile(t, free)      before anything of a tile is placed: writes t.props[15] anew (x, y, z, yaw, 0, 0) and adds to [5] and [6];
 *                                 free(t, x, z, r) says whether nothing stands within r of a place
 */
(function () {
  'use strict';
  var U = RP.Records = { data: null }, by = null, TILE = 256;
  U.load = function () { return fetch('assets/streets/records.json?v=1').then(function (r) { if (!r.ok) throw new Error('records.json ' + r.status); return r.json(); }).then(function (d) { U.data = d; }, function (e) { console.warn('Records: ' + e.message + ', the map\'s own kiosks stay'); }); };
  function sort() { by = {}; ['k', 's', 'n'].forEach(function (n) { for (var A = U.data[n], i = 0; i < A.length; i += 2) { var k = Math.floor(A[i] / 10 / TILE) + '_' + Math.floor(A[i + 1] / 10 / TILE); by[k] = by[k] || { k: [], s: [], n: [] }; by[k][n].push(A[i] / 10, A[i + 1] / 10); } }); }
  // the place at the curb that belongs to a point: `back` metres behind it, up to 6 m along it if something is in the way
  function spot(t, x, z, back, r, free) {
    var c = RP.Flora.curb(x, z), i, a; for (i = 0; i < 24 && !c; i++) { a = i * Math.PI / 4; var d = 2.5 + (i >> 3) * 2.5; if (RP.City.kind(x + Math.sin(a) * d, z + Math.cos(a) * d) === 1 && (c = RP.Flora.curb(x + Math.sin(a) * d, z + Math.cos(a) * d))) { x += Math.sin(a) * d; z += Math.cos(a) * d; } } if (!c) return null;
    for (i = 0; i < 9; i++) {
      a = (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 1.5; var X = x + Math.cos(c.yaw) * a, Z = z - Math.sin(c.yaw) * a, q = RP.Flora.curb(X, Z); if (!q) continue; X += Math.sin(q.yaw) * (q.d - back); Z += Math.cos(q.yaw) * (q.d - back);
      if (X < t.x0 + 0.5 || Z < t.z0 + 0.5 || X > t.x0 + TILE - 0.5 || Z > t.z0 + TILE - 0.5 || X > -45 && X < -5 && Z > -158 && Z < -20) continue;   // (its own tile; the middle of Times Square stays clear)
      var s = Math.sin(q.yaw), e = Math.cos(q.yaw), ok = true; for (var u = -r; u <= r; u += r) for (var v = -back * 0.8; v <= back * 0.6; v += back * 0.7) { var g = RP.City.kind(X + e * u + s * v, Z - s * u + e * v); if (g !== 1 && g !== 6 || RP.City.height(X + e * u + s * v, Z - s * u + e * v) > 0.5) ok = false; }
      if (ok && free(t, X, Z, r)) return [X, 0.15, Z, q.yaw, 0, 0];
    } return null;
  }
  U.tile = function (t, free) {
    if (!U.data) return; if (!by) sort(); var L = by[t.x0 / TILE + '_' + t.z0 / TILE], T = t.props; T[15] = new Float32Array(0); if (!L) return;
    [['s', 6, 1.5, 2.4, 0], ['n', 5, 1.75, 2.2, Math.PI], ['k', 15, 0.95, 0.7, 0]].forEach(function (w) {
      var A = Array.prototype.slice.call(T[w[1]] || []), i, j, n = A.length; for (i = 0; i < L[w[0]].length; i += 2) { var x = L[w[0]][i], z = L[w[0]][i + 1], had = false; if (w[0] !== 'k') for (j = 0; j < n; j += 6) if (Math.hypot(A[j] - x, A[j + 2] - z) < 14) had = true; if (had) continue; var p = spot(t, x, z, w[2], w[3], free); if (p) { p[3] += w[4]; A.push.apply(A, p); T[w[1]] = new Float32Array(A); } }
    });
  };
})();
