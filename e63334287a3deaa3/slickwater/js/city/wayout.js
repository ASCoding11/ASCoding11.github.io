/*
 * The way out of a back yard. Behind Manhattan's houses lie yards with walls all round: whoever jumps down there from a roof could never leave.
 * While you stand on open ground this looks, a little each step, whether the street can be reached from there on foot (over fences, not over houses). If
 * it can't, one of the houses round the yard gets a back door, and through it you come out at that house's front.
 *   RP.WayOut.door   { x, z, yaw, out: { x, z, yaw } } while there is one, else null.   .look(x, z) works it out at once: 'free', 'shut' or null (unknown)
 */
(function () {
  'use strict';
  var Y = RP.Yard, C = RP.City, mk = Y.make, box = mk.box, bar = mk.bar, sc = mk.sc, O = RP.WayOut = { door: null, cells: 0 }, MOST = 5200, lot = null, job = null, from = null, wait = 0, _w = [0, 0, 0, 0];
  var STEEL = Y.rgb('#50605a'), FRAME = Y.rgb('#3a4340');
  mk.def('backdoor', [function (g) {
    box(g, 0, 1.09, 0.05, 1.02, 2.1, 0.06, STEEL, 'paint'); [-0.58, 0.58].forEach(function (x) { box(g, x, 1.12, 0.07, 0.13, 2.24, 0.14, FRAME, 'paint'); }); box(g, 0, 2.2, 0.07, 1.29, 0.13, 0.14, FRAME, 'paint'); box(g, 0, 0.03, 0.22, 1.35, 0.1, 0.44, sc(mk.GALV, 0.75), 'concrete');
    [0.62, 1.5].forEach(function (y) { box(g, 0, y, 0.085, 0.74, y > 1 ? 0.8 : 0.66, 0.02, sc(STEEL, 0.86), 'paint'); }); box(g, 0, 0.2, 0.1, 0.94, 0.26, 0.012, mk.GALV, 'galv'); box(g, 0.4, 1.06, 0.12, 0.05, 0.2, 0.05, mk.GALV, 'galv'); bar(g, [0.4, 1.06, 0.13], [0.28, 1.06, 0.13], 0.014, 5, mk.GALV, 'galv');
  }], [90], { rad: 1.3, cy: 1.1, cast: 0 });

  function high(x, z) { var t = C.at(x, z); if (!t || !t.h) return true; return t.h[Math.floor(z - t.z0) * 256 + Math.floor(x - t.x0)] > 2.6 * 64 || !!RP.W.blocked(x, 2.45, z, 0.3, 0.4); }
  function street(x, z) { var k = C.kind(x, z); return k === 0 || k === 1 || k === 2; }
  // a flood over the metres round a place. Gives back what is left to do, or the answer in .is
  function begin(x, z) { var X = Math.floor(x) + 0.5, Z = Math.floor(z) + 0.5; return { x: x, z: z, Q: [X, Z], h: 0, seen: new Set([X * 65536 + Z]), is: null }; }
  function go(j, n) {
    for (; n > 0 && j.h < j.Q.length; n--) {
      var x = j.Q[j.h++], z = j.Q[j.h++], i; if (street(x, z) || j.h > MOST * 2) { j.is = 'free'; return j; }
      for (i = 0; i < 4; i++) { var a = x + (i === 0) - (i === 1), b = z + (i === 2) - (i === 3), k = a * 65536 + b; if (j.seen.has(k)) continue; j.seen.add(k); if (!high(a, b)) j.Q.push(a, b); }
    }
    if (j.h >= j.Q.length) j.is = 'shut'; O.cells = j.h / 2; return j;
  }
  // straight through a house from (x, z) along (dx, dz): the first sidewalk behind it
  function front(x, z, dx, dz) { for (var d = 3; d < 85; d++) { var X = x + dx * d, Z = z + dz * d; if (C.kind(X, Z) === 1 && !high(X, Z) && !RP.W.blocked(X + dx * 0.6, 0.2, Z + dz * 0.6, 0.4, 1.7)) return { x: X + dx * 0.6, z: Z + dz * 0.6, d: d, yaw: Math.atan2(dx, dz) }; } return null; }
  // the best place for the door: a wall at the yard with a street behind it, near, and not across somebody's shed
  function place(j) {
    var best = null, bs = 1e9, near = 60;
    function wall(x0, z0, dx, dz, L) {   // from (x0, z0) along (dx, dz), L long; outside is (dz, -dx)
      if (L < 1.5) return; var nx = dz, nz = -dx, m = Math.max(1, Math.round((L - 1.4) / 1.2)); for (var q = 0; q <= m; q++) {
        var u = L < 1.8 ? L / 2 : 0.75 + (L - 1.5) * q / m, X = x0 + dx * u, Z = z0 + dz * u, fx = Math.floor(X + nx * 1.1) + 0.5, fz = Math.floor(Z + nz * 1.1) + 0.5, s = Math.hypot(X - j.x, Z - j.z); if (s >= bs || !j.seen.has(fx * 65536 + fz) || high(fx, fz) || RP.W.blocked(X + nx * 0.75, 0.25, Z + nz * 0.75, 0.4, 1.6)) continue;
        var f = front(X, Z, -nx, -nz); if (f && s + f.d * 0.15 < bs) { bs = s + f.d * 0.15; best = { x: X, z: Z, yaw: Math.atan2(nx, nz), y: C.floor(X + nx, Z + nz), out: f }; }
      }
    }
    for (var tx = -1; tx < 2; tx++) for (var tz = -1; tz < 2; tz++) {
      var t = C.at(j.x + tx * near, j.z + tz * near); if (!t || !t.wallBuf || t.outSeen === j) continue; t.outSeen = j; var V = new DataView(t.wallBuf.buffer || t.wallBuf, t.wallBuf.byteOffset || 0), n = Math.floor(V.byteLength / 32), cx = t.x0 + 128, cz = t.z0 + 128;
      for (var i = 0; i < n; i++) {
        var p = i * 32, x0 = V.getInt16(p, true) / 64 + cx, z0 = V.getInt16(p + 2, true) / 64 + cz; if (Math.abs(x0 - j.x) > near || Math.abs(z0 - j.z) > near || V.getUint16(p + 8, true) > 40 || V.getUint16(p + 10, true) < 170) continue;
        var dx = V.getInt16(p + 4, true) / 64 + cx - x0, dz = V.getInt16(p + 6, true) / 64 + cz - z0, L = Math.hypot(dx, dz); if (L) wall(x0, z0, dx / L, dz / L, L);
      }
    }
    var H = RP.Landmarks && RP.Landmarks.housesBy ? RP.Landmarks.housesBy(j.x, j.z, near) : []; H.forEach(function (h) { (h.boxes || []).forEach(function (b) {
      if (b.y0 > 0.8 || b.y1 < 2.7 || Math.hypot(b.x - j.x, b.z - j.z) > near + b.hx + b.hz) return; var c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (e) {
        var nx = e[0] * c + e[1] * s, nz = -e[0] * s + e[1] * c, d = e[0] ? b.hx : b.hz, l = e[0] ? b.hz : b.hx, dx = -nz, dz = nx; wall(b.x + nx * d - dx * l, b.z + nz * d - dz * l, dx, dz, l * 2); });
    }); }); return best;
  }
  function drop() { if (lot) lot.drop(); lot = null; O.door = null; RP.Use.del('wayout'); }
  function build(d) {
    drop(); O.door = d; lot = Y.lot('way out', { x: d.x, z: d.z, y: 0, passing: true }); lot.frame(d.x, d.z, d.yaw); lot.add('backdoor', 0, 0.01, 0, { solid: false }); lot.add('walllamp', 0, 0.02, 0, { y: 2.55, solid: false }); lot.done(); lot.near(true);
    RP.Use.add({ id: 'wayout', at: { x: d.x + Math.sin(d.yaw) * 0.6, y: d.y, z: d.z + Math.cos(d.yaw) * 0.6 }, r: 1.7, get label() { return RP.t('Through the house to the street'); }, when: function (p) { return !p.vehicle; }, fn: function () {
      RP.HUD.fade(function () { var p = RP.G.player, q = d.out, y = C.floor(q.x, q.z); p.pos.set(q.x, y, q.z); p.vel.set(0, 0, 0); p.yaw = q.yaw; p.ppos = null; p.onGround = true; p.fallStart = y; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = q.yaw; from = null; RP.emit('wayout'); });
    } });
  }
  O.look = function (x, z) { var j = begin(x, z); if (high(x, z)) return null; go(j, 1e9); if (j.is === 'shut') { var d = place(j); if (d) build(d); O.none = !d; } return j.is; };
  RP.sys.add('wayout', { order: 43, clear: function () { drop(); job = from = null; }, start: function () { drop(); job = from = null; },
    step: function (dt) {
      var p = RP.G.player, k; if (O.door && Math.hypot(p.pos.x - O.door.x, p.pos.z - O.door.z) > 75) drop();
      if (job) { go(job, 90); if (job.is) { if (job.is === 'shut' && !O.door) { var d = place(job); if (d) build(d); } job = null; } return; }
      if ((wait -= dt) > 0) return; wait = 0.5; if (p.vehicle || O.door || !p.onGround) return; k = C.kind(p.pos.x, p.pos.z); if (k < 3 || k > 17 || RP.RailCut && RP.RailCut.at(p.pos.x, p.pos.z) || p.pos.y > C.floor(p.pos.x, p.pos.z) + 1) return;
      if (from && Math.hypot(p.pos.x - from.x, p.pos.z - from.z) < 7) return; from = { x: p.pos.x, z: p.pos.z }; if (!high(p.pos.x, p.pos.z)) job = begin(p.pos.x, p.pos.z);
    } });
})();
