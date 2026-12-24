/* Idle Garage Tycoon's way finder: how to walk (or drive) from where you are to the place the arrow is about, round walls and fences.
   way = GH.Way(world);  way.go(x, z, to, car) each frame gives { pts, len, next, done }:
     pts   where you are, every corner still to come, then the place; len their length in metres; next the corner to head for now.
   When you can go straight there it is the straight line. Otherwise the town is a map of 1 m squares (made again when world.stamp
   changes) and A* looks for the way, a few thousandths of a second a frame (STEPS squares at least, SLICE ms at most), so it never
   holds the picture up on a school laptop; until it has one, the last way it found still counts, or the straight line. It looks again when the place or the town changes, and when you have
   left the way. A car keeps to the roads (GRASS: a metre off them costs that much more) and needs more room.
   No page needed: test.js walks the real town with it. */
(function (root) {
  'use strict';
  var GH = root.GH = root.GH || {};
  var X0 = -281, Z0 = -311, W = 592, H = 472, N = W * H, STEPS = 2500, SLICE = 5, GRASS = 2.2, WAIT = 0.6, KEEN = 1.12;   // KEEN: how much it prefers squares nearer the place; a little over 1 finds a way as good in a fraction of the squares
  var clock = root.performance && root.performance.now ? function () { return root.performance.now(); } : function () { return Date.now(); };
  var DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1], DL = [1, 1, 1, 1, 1.4143, 1.4143, 1.4143, 1.4143];

  GH.Way = function (world) {
    var body = world.L.BODY, maps = {}, g = new Float32Array(N), from = new Int32Array(N), seen = new Uint32Array(N), run = 0, road = null;
    function col(x) { return Math.max(0, Math.min(W - 1, Math.round(x - X0))); } function row(z) { return Math.max(0, Math.min(H - 1, Math.round(z - Z0))); }
    // the map: 0 blocked, 1 free, 2 free but off the road (only a car minds)
    function map(car) {
      var m = maps[car ? 'c' : 'w']; if (m && m.stamp === world.stamp) return m.a;
      var a = m ? m.a : new Uint8Array(N), s = world.solids(), r = car ? 1.35 : body + 0.2, i, x, z;
      if (car && !road) { road = new Uint8Array(N); for (z = 0; z < H; z++) for (x = 0; x < W; x++) road[z * W + x] = world.isRoad(x + X0, z + Z0) || world.onLot(x + X0, z + Z0) ? 1 : 2; }
      if (car) a.set(road); else a.fill(1);
      s.boxes.forEach(function (b) {
        var x0 = Math.max(0, Math.ceil(b.x0 - r - X0)), x1 = Math.min(W - 1, Math.floor(b.x1 + r - X0)), z0 = Math.max(0, Math.ceil(b.z0 - r - Z0)), z1 = Math.min(H - 1, Math.floor(b.z1 + r - Z0));
        for (var q = z0; q <= z1; q++) for (var p = x0; p <= x1; p++) a[q * W + p] = 0;
      });
      s.circles.forEach(function (c) {
        var R = c.r + r, x0 = Math.max(0, Math.ceil(c.x - R - X0)), x1 = Math.min(W - 1, Math.floor(c.x + R - X0)), z0 = Math.max(0, Math.ceil(c.z - R - Z0)), z1 = Math.min(H - 1, Math.floor(c.z + R - Z0));
        for (var q = z0; q <= z1; q++) for (var p = x0; p <= x1; p++) { var ex = p + X0 - c.x, ez = q + Z0 - c.z; if (ex * ex + ez * ez < R * R) a[q * W + p] = 0; }
      });
      maps[car ? 'c' : 'w'] = { a: a, stamp: world.stamp }; return a;
    }
    // what the straight line costs, or Infinity if something is in the way. The map keeps you a little further off a wall than your body
    // has to be, and you may be against one: in the first soft0 and last soft1 metres the wall itself decides. The last `in1` don't count
    // (someone behind a counter)
    function line(a, car, x0, z0, x1, z1, soft0, soft1, in1) {
      var d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d * 2.5)), cost = 0;
      for (var i = 0; i <= n; i++) {
        var px = x0 + (x1 - x0) * i / n, pz = z0 + (z1 - z0) * i / n, k = a[row(pz) * W + col(px)], at = d * i / n;
        if (!k) { if (d - at < in1 || at < 0.05 || ((at < soft0 || d - at < soft1) && !world.collide(px, pz, car ? 1 : body - 0.05).hit)) k = 1; else return Infinity; } cost += k === 2 ? GRASS : 1;
      }
      return cost / (n + 1) * d;
    }
    // how far into something solid a place itself is: { to, in1 }
    function depth(a, to, car) {
      if (!world.collide(to.x, to.z, car ? 1 : body - 0.05).hit) return 0;
      var i = nearest(a, to.x, to.z); return i < 0 ? 4 : Math.hypot(i % W + X0 - to.x, Math.floor(i / W) + Z0 - to.z) + 0.3;
    }
    // the free square nearest to a place, within 6 m
    function nearest(a, x, z) {
      var c = col(x), r = row(z), best = -1, bd = 1e9; if (a[r * W + c]) return r * W + c;
      for (var q = -6; q <= 6; q++) for (var p = -6; p <= 6; p++) { var u = c + p, v = r + q; if (u < 0 || v < 0 || u >= W || v >= H || !a[v * W + u]) continue; var e = Math.hypot(u + X0 - x, v + Z0 - z); if (e < bd) { bd = e; best = v * W + u; } }
      return best;
    }
    // ---- one search, a few thousand squares a frame: a heap of [cost so far + straight line left, square]
    var job = null, hk = new Float32Array(N), hi = new Int32Array(N), hn = 0;
    function push(k, i) { var c = hn++; while (c > 0) { var p = (c - 1) >> 1; if (hk[p] <= k) break; hk[c] = hk[p]; hi[c] = hi[p]; c = p; } hk[c] = k; hi[c] = i; }
    function pull() { var out = hi[0], k = hk[--hn], i = hi[hn], c = 0; for (;;) { var q = c * 2 + 1; if (q >= hn) break; if (q + 1 < hn && hk[q + 1] < hk[q]) q++; if (hk[q] >= k) break; hk[c] = hk[q]; hi[c] = hi[q]; c = q; } hk[c] = k; hi[c] = i; return out; }
    function left(i, t) { var dx = Math.abs(i % W - t % W), dz = Math.abs(Math.floor(i / W) - Math.floor(t / W)); return (Math.max(dx, dz) + 0.4143 * Math.min(dx, dz)) * KEEN; }
    function start(x, z, to, car) {
      var a = map(car), s = nearest(a, x, z), t = nearest(a, to.x, to.z); if (s < 0 || t < 0) { job = null; return; }
      run++; hn = 0; g[s] = 0; seen[s] = run * 2; from[s] = -1; push(left(s, t), s);
      job = { a: a, s: s, t: t, to: { x: to.x, z: to.z }, car: car, stamp: world.stamp };
    }
    // seen: run * 2 once a square has a cost, run * 2 + 1 once it is done
    function work(steps) {
      var a = job.a, t = job.t, open = run * 2, shut = open + 1;
      while (hn && steps-- > 0) {
        var i = pull(); if (seen[i] === shut) continue; seen[i] = shut; if (i === t) return true;
        var cx = i % W, cz = (i - cx) / W, gi = g[i];
        for (var k = 0; k < 8; k++) {
          var nx = cx + DX[k], nz = cz + DZ[k]; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
          var j = nz * W + nx, w = a[j]; if (!w || seen[j] === shut) continue;
          if (k > 3 && (!a[cz * W + nx] || !a[nz * W + cx])) continue;   // not across the corner of a wall
          var c = gi + DL[k] * (w === 2 ? GRASS : 1); if (seen[j] === open && g[j] <= c) continue;
          if (hn >= N - 1) return false;
          seen[j] = open; g[j] = c; from[j] = i; push(c + left(j, t), j);
        }
      }
      return hn ? null : false;
    }
    // the squares back from the place, then only the corners: from each point the furthest one a straight line reaches as cheaply
    function corners() {
      var sq = [], i = job.t, a = job.a; while (i >= 0) { sq.push(i); i = from[i]; } sq.reverse();
      var P = sq.map(function (q) { return { x: q % W + X0, z: Math.floor(q / W) + Z0, g: g[q] }; }), out = [], at = 0;
      while (at < P.length - 1) {
        var hop = at + 1;
        for (var step = 1; at + step < P.length; step = Math.min(step * 2, step + 24)) { if (line(a, job.car, P[at].x, P[at].z, P[at + step].x, P[at + step].z, 0, 0, 0) <= (P[at + step].g - P[at].g) * 1.01 + 0.05) hop = at + step; else break; }
        while (hop + 1 < P.length && line(a, job.car, P[at].x, P[at].z, P[hop + 1].x, P[hop + 1].z, 0, 0, 0) <= (P[hop + 1].g - P[at].g) * 1.01 + 0.05) hop++;
        out.push(P[hop]); at = hop;
      }
      var e = out[out.length - 1]; if (e && Math.hypot(e.x - job.to.x, e.z - job.to.z) < 1.2) out.pop(); out.push(job.to); return out;
    }
    var path = null, again = 0, deep = {}, api = { steps: STEPS, warm: function () { map(true); } };   // warm: draw the car's map ahead of time (the roads take a moment)
    function same(a, to, car) { return a && a.car === car && Math.abs(a.to.x - to.x) < 1.5 && Math.abs(a.to.z - to.z) < 1.5; }
    api.go = function (x, z, to, car, dt) {
      car = !!car; again -= dt == null ? 1 / 60 : dt;
      var a = map(car), d = Math.hypot(to.x - x, to.z - z), out = { pts: [{ x: x, z: z }, { x: to.x, z: to.z }], len: d, done: true };
      out.next = out.pts[1];
      if (deep.x !== to.x || deep.z !== to.z || deep.car !== car || deep.stamp !== world.stamp) deep = { x: to.x, z: to.z, car: car, stamp: world.stamp, v: depth(a, to, car) };
      var str = line(a, car, x, z, to.x, to.z, 1.5, 2, deep.v); if (d < 1.5 || str <= d * (car ? 1.15 : 1.0001)) { path = null; job = null; return out; }
      if (path && (!same(path, to, car))) path = null;
      if (job && (!same(job, to, car) || job.stamp !== world.stamp)) job = null;
      var lost = false;
      if (path) {   // on to the next corner once it can be seen
        while (path.c.length > 1 && line(a, car, x, z, path.c[1].x, path.c[1].z, 1.5, path.c.length === 2 ? 2 : 0, path.c.length === 2 ? deep.v : 0) <= (Math.hypot(path.c[0].x - x, path.c[0].z - z) + Math.hypot(path.c[1].x - path.c[0].x, path.c[1].z - path.c[0].z)) * (car ? 1.3 : 1.0001)) path.c.shift();
        while (path.c.length > 1 && Math.hypot(path.c[0].x - x, path.c[0].z - z) < (car ? 6 : 0.8)) path.c.shift();
        lost = path.stamp !== world.stamp || line(a, car, x, z, path.c[0].x, path.c[0].z, 1.5, path.c.length === 1 ? 2 : 0, path.c.length === 1 ? deep.v : 0) === Infinity;
      }
      if (!job && (!path || lost) && again <= 0) { again = WAIT; start(x, z, to, car); }
      if (job) { var r = null, till = clock() + SLICE; do r = work(api.steps); while (r === null && !api.slow && clock() < till); if (r) { path = { c: corners(), to: job.to, car: car, stamp: job.stamp }; job = null; } else if (r === false) { job = null; path = null; again = 5; } }
      if (!path) { out.done = false; return out; }
      out.pts = [out.pts[0]].concat(path.c); out.next = path.c[0]; out.len = 0; for (var i = 1; i < out.pts.length; i++) out.len += Math.hypot(out.pts[i].x - out.pts[i - 1].x, out.pts[i].z - out.pts[i - 1].z);
      return out;
    };
    return api;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = GH.Way;
})(typeof window !== 'undefined' ? window : globalThis);
