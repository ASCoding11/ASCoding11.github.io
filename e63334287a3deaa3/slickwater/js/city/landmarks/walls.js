/*
 * Makes the walls of every landmark solid. A landmark that cuts the plain building out of the city takes that building's walls away too, and what
 * its own file forgets to make solid (k.solid) you could walk through: 1,200 of them, row houses mostly. So when a shell has been built, each wall
 * you can see at chest height, and at 3 m (over a basement, at the top of a stoop), with nothing solid behind it gets a thin box from its foot to its top. (3 m first, and down to the
 * ground unless you can walk under it: a basement's wall with a box of its own is something the player vaults over, into the house.)
 * Loads after all the landmarks. o.walls: false in L.add leaves one alone; bridges and landmarks that cut nothing are left alone anyway.
 * tests/landmarks-solid.js lists what is still open.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, DEEP = [0.25, 0.7, 1.2];
  function behind(B, x, z, Y) {
    for (var i = 0; i < B.length; i++) {
      var b = B[i]; if (b.y0 > Y || b.y1 < Y) continue; var s = Math.sin(b.yaw || 0), c = Math.cos(b.yaw || 0), dx = x - b.x, dz = z - b.z;
      if (Math.abs(dx * c - dz * s) < b.hx + 0.05 && Math.abs(dx * s + dz * c) < b.hz + 0.05) return true;
    }
    return false;
  }
  // the triangles from number t on: where they cross the height Y, gathered into lines { nx, nz, d: how far out, s: [from, to, foot, top] along it }
  L.lines = function (k, t, Y) {
    var by = {}, l = [], X = k.X, P = k.P, N = k.N;
    for (; t < X.length; t += 3) {
      var a = X[t], b = X[t + 1], c = X[t + 2], ya = P[a * 3 + 1], yb = P[b * 3 + 1], yc = P[c * 3 + 1], top = Math.max(ya, yb, yc), foot = Math.min(ya, yb, yc); if (top < Y + 0.2 || foot >= Y || Math.abs(N[a * 4 + 1]) > 25) continue;
      var nx = N[a * 4], nz = N[a * 4 + 2], q = Math.hypot(nx, nz); if (q < 1) continue; nx /= q; nz /= q;
      var u = [], e = [a, b, c]; for (var i = 0; i < 3; i++) { var p = e[i], r = e[(i + 1) % 3], y0 = P[p * 3 + 1] - Y, y1 = P[r * 3 + 1] - Y; if (y0 * y1 >= 0) continue; var f = y0 / (y0 - y1); u.push([P[p * 3] + (P[r * 3] - P[p * 3]) * f, P[p * 3 + 2] + (P[r * 3 + 2] - P[p * 3 + 2]) * f]); }
      if (u.length < 2) continue; var d = u[0][0] * nx + u[0][1] * nz, s0 = u[0][0] * nz - u[0][1] * nx, s1 = u[1][0] * nz - u[1][1] * nx, key = Math.round(Math.atan2(nx, nz) * 40) + '_' + Math.round(d * 5);
      if (!by[key]) l.push(by[key] = { nx: nx, nz: nz, d: d, s: [] }); by[key].s.push([Math.min(s0, s1), Math.max(s0, s1), foot, top]);
    }
    return l;
  };
  function mend(k, t, Y) {
    L.lines(k, t, Y).forEach(function (w) {
      var S = w.s.sort(function (a, b) { return a[0] - b[0]; }), R = [], i, j; for (i = 0; i < S.length; i++) { var r = R[R.length - 1]; if (r && S[i][0] < r[1] + 0.05 && Math.abs(S[i][2] - r[2]) < 0.3) { r[1] = Math.max(r[1], S[i][1]); r[3] = Math.max(r[3], S[i][3]); } else R.push(S[i].slice()); }
      R.forEach(function (r) {
        var l = r[1] - r[0], n = Math.ceil(l), at = -1; if (l < 0.6) return;
        for (j = 0; j <= n; j++) {
          var open = false; if (j < n) { var s = r[0] + (j + 0.5) * l / n, x = w.nx * w.d + w.nz * s, z = w.nz * w.d - w.nx * s; open = !DEEP.some(function (h) { return behind(k.solids, x - w.nx * h, z - w.nz * h, Y); }); }
          if (open && at < 0) at = j; if (open || at < 0) continue;
          var a = r[0] + at * l / n, b = r[0] + j * l / n, m = (a + b) / 2, D = w.d - 0.12; at = -1; T.push([w.nx * D + w.nz * m, w.nz * D - w.nx * m, (b - a) / 2, r[2] < 2.1 ? -1 : r[2], r[3], Math.atan2(-w.nx, -w.nz)]);
        }
      });
    });
    // (only now, so that one wall's box does not stand in for the wall round the corner)
    T.forEach(function (b) { k.solid(b[0], b[1], b[2], 0.12, b[3], b[4], b[5]); k.solids[k.solids.length - 1].face = true; }); L.mended = (L.mended || 0) + T.length; T.length = 0;
  }
  var T = [];
  (L.before = L.before || []).push(function () {
    L.list.forEach(function (o) {
      if (!o.cut || !o.cut.length || o.walls === false || /Bridge|^viaduct|^highLine/.test(o.id)) return;
      var f = o.shell; o.shell = function (k) { var t = k.X.length; f.call(o, k); try { mend(k, t, 3); mend(k, t, 1.2); } catch (e) { console.error('walls of ' + o.id, e); } };
    });
  });
})();
