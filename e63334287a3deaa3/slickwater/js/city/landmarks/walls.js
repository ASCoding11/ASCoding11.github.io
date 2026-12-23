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
  // (how far behind it counts: at chest height a hand, or you stand with one shoulder in a shop window; over a basement 1.2 m)
  var L = RP.Landmarks, DEEP = [0.25, 0.7, 1.2], NEAR = [0.1, 0.22];
  // the solid boxes that cross the height Y, by squares of 6 m (a point only asks its own square: Stuyvesant Town took 67 ms without, 1.3 with)
  function grid(B, Y) {
    var G = new Map(); B.forEach(function (b) {
      if (b.y0 > Y || b.y1 < Y) return; var s = Math.sin(b.yaw || 0), c = Math.cos(b.yaw || 0), ax = Math.abs(c) * (b.hx + 0.05) + Math.abs(s) * (b.hz + 0.05), az = Math.abs(s) * (b.hx + 0.05) + Math.abs(c) * (b.hz + 0.05), q = [b.x, b.z, s, c, b.hx + 0.05, b.hz + 0.05];
      for (var i = Math.floor((b.x - ax) / 6), I = Math.floor((b.x + ax) / 6); i <= I; i++) for (var j = Math.floor((b.z - az) / 6), J = Math.floor((b.z + az) / 6); j <= J; j++) { var k = i * 65536 + j, l = G.get(k); if (l) l.push(q); else G.set(k, [q]); }
    }); return G;
  }
  function behind(G, x, z) {
    var B = G.get(Math.floor(x / 6) * 65536 + Math.floor(z / 6)); if (!B) return false;
    for (var i = 0; i < B.length; i++) { var b = B[i], dx = x - b[0], dz = z - b[1]; if (Math.abs(dx * b[3] - dz * b[2]) < b[4] && Math.abs(dx * b[2] + dz * b[3]) < b[5]) return true; }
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
  function mend(k, t, Y, deep) {
    var G = grid(k.solids, Y);
    L.lines(k, t, Y).forEach(function (w) {
      var S = w.s.sort(function (a, b) { return a[0] - b[0]; }), R = [], i, j; for (i = 0; i < S.length; i++) { var r = R[R.length - 1]; if (r && S[i][0] < r[1] + 0.05 && Math.abs(S[i][2] - r[2]) < 0.3) { r[1] = Math.max(r[1], S[i][1]); r[3] = Math.max(r[3], S[i][3]); } else R.push(S[i].slice()); }
      R.forEach(function (r) {
        var l = r[1] - r[0], n = Math.ceil(l), at = -1; if (l < 0.6) return;
        for (j = 0; j <= n; j++) {
          var open = false; if (j < n) { var s = r[0] + (j + 0.5) * l / n, x = w.nx * w.d + w.nz * s, z = w.nz * w.d - w.nx * s; open = !deep.some(function (h) { return behind(G, x - w.nx * h, z - w.nz * h); }); }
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
      var f = o.shell; o.shell = function (k) { var t = k.X.length; f.call(o, k); try { mend(k, t, 3, DEEP); mend(k, t, 1.2, NEAR); } catch (e) { console.error('walls of ' + o.id, e); } };
    });
  });
})();
