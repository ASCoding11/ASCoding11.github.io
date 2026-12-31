/*
 * The tops of the landmarks (RP.Tops), for whoever flies. The city's own houses are in the height picture; the landmarks have only a few
 * boxes round their feet, so a helicopter went through every famous tower. This reads the landmarks' own shells, once, a little each frame,
 * into squares of 64 m with a cell for every 2 m: how high it is there, and, where it hangs over open air, how far down it reaches.
 *
 *   .on              true while the player flies, and until they are down in the street again (then W.roofAt knows the tops too)
 *   .top(x, z)       the height there, -99 for none      .solid(x, z, y)  is (x, y, z) inside a landmark?
 *   .left            how many shells are still to be read
 */
(function () {
  'use strict';
  var P = RP.Tops = { on: false, left: 0, tris: 0, ms: 0 }, Q = new Map(), seen = new WeakSet(), jobs = [], CELL = 2, N = 32, SIZE = 64, plain = null, mine = null;
  function sq(i, j, make) { var k = (i + 2048) * 4096 + j + 2048, q = Q.get(k); if (!q && make) { q = { t: new Float32Array(N * N).fill(-99), u: new Float32Array(N * N).fill(1e4) }; Q.set(k, q); } return q; }
  function put(ci, cj, y, under) { var q = sq(ci >> 5, cj >> 5, true), c = (cj & 31) * N + (ci & 31); if (under) { if (y < q.u[c]) q.u[c] = y; } else if (y > q.t[c]) q.t[c] = y; }
  P.top = function (x, z) { var i = Math.floor(x / CELL), j = Math.floor(z / CELL), q = sq(i >> 5, j >> 5); return q ? q.t[(j & 31) * N + (i & 31)] : -99; };
  P.solid = function (x, z, y) { var i = Math.floor(x / CELL), j = Math.floor(z / CELL), q = sq(i >> 5, j >> 5); if (!q) return false; var c = (j & 31) * N + (i & 31), u = q.u[c]; return y < q.t[c] && (u > 9e3 || y > u); };

  function tri(ax, ay, az, bx, by, bz, cx, cy, cz) {
    var top = Math.max(ay, by, cy); if (top < 3) return; var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, ny = uz * vx - ux * vz, nx = uy * vz - uz * vy, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-6) return; ny /= l;
    var x0 = Math.min(ax, bx, cx), x1 = Math.max(ax, bx, cx), z0 = Math.min(az, bz, cz), z1 = Math.max(az, bz, cz), under = ny < -0.2;
    if (x1 - x0 < 3 && z1 - z0 < 3) { put(Math.floor((ax + bx + cx) / 3 / CELL), Math.floor((az + bz + cz) / 3 / CELL), under ? Math.min(ay, by, cy) : top, under); }
    var d = ux * vz - uz * vx; if (Math.abs(d) < 0.02 || ny <= 0.001 && !under) return;
    for (var i = Math.ceil(x0 / CELL - 0.5); (i + 0.5) * CELL <= x1; i++) for (var j = Math.ceil(z0 / CELL - 0.5); (j + 0.5) * CELL <= z1; j++) {
      var px = (i + 0.5) * CELL - ax, pz = (j + 0.5) * CELL - az, s = (px * vz - pz * vx) / d, t = (ux * pz - uz * px) / d; if (s >= -1e-4 && t >= -1e-4 && s + t <= 1.0001) put(i, j, ay + s * uy + t * vy, under);
    }
  }
  function look() {   // shells that are new: the great ones at once, the local ones as their square comes
    var L = RP.Landmarks; if (!L || !L.root) return; L.root.children.forEach(function (m) { if (seen.has(m) || !/^landmarks/.test(m.name || '') || !m.geometry || !m.geometry.attributes.position) return; seen.add(m); jobs.push({ m: m, i: 0 }); }); P.left = jobs.length;
  }
  function work(ms) {
    var t0 = performance.now(), n = 0; while (jobs.length) {
      var J = jobs[0], g = J.m.geometry, p = g.attributes.position, ix = J.m.userData.thin ? new THREE.BufferAttribute(J.m.userData.thin.all, 1) : g.index /* (all of it, not only what is drawn from here) */, cnt = ix ? ix.count : p ? p.count : 0, P3 = J.P || (J.P = p && J.m.parent && RP.numbers(p)); if (!P3 || !p.count) { jobs.shift(); continue; }
      for (; J.i + 2 < cnt; J.i += 3) {
        if ((++n & 255) === 0 && performance.now() - t0 > ms) { P.ms += performance.now() - t0; return; }
        var a = ix ? ix.getX(J.i) : J.i, b = ix ? ix.getX(J.i + 1) : J.i + 1, c = ix ? ix.getX(J.i + 2) : J.i + 2; P.tris++; a *= 3; b *= 3; c *= 3; tri(P3[a], P3[a + 1], P3[a + 2], P3[b], P3[b + 1], P3[b + 2], P3[c], P3[c + 1], P3[c + 2]);
      } jobs.shift();
    } P.left = 0; P.ms += performance.now() - t0;
  }
  function roof(x, z) { var h = plain(x, z), t = P.top(x, z); return t > h ? t : h; }
  function set(on) { if (on === P.on) return; P.on = on; var W = RP.W; if (on) { plain = W.roofAt; if (plain) W.roofAt = mine = roof; } else { if (plain && W.roofAt === mine) W.roofAt = plain; plain = null; } }
  var wait = 0;
  RP.sys.add('tops', { order: 33, clear: function () { set(false); }, frame: function (dt) {
    var p = RP.G.player; if (!p) return; var fly = !!(p.vehicle && p.vehicle.ty.air); if (fly) set(true); else if (P.on && !p.vehicle && p.pos.y < RP.W.terrainH(p.pos.x, p.pos.z) + 2 || p.vehicle) set(false);
    if (!P.on) return; if ((wait -= dt) <= 0) { wait = 0.5; look(); } if (jobs.length) work(1.5);
  } });
})();
