/*
 * What stands wholly behind the houses near you.
 *
 * In a street you see little of the city, but the far skyline and most landmarks are drawn all the same. This looks round from where you are, over
 * the height map of the tiles, and keeps how high the houses stand in each of RAYS directions (as height over distance): once for houses within
 * 150 m, once for all within FAR. What is lower than that all the way across can't be seen:
 *
 *   RP.Hidden.behind(x, z, r, top)   nothing of what stands in this circle (m), up to this height, can be seen
 *   RP.Hidden.gen                    goes up when the answers may have changed
 *
 * It looks from six places at once, you and five round you (WIDE m away), and keeps the lowest: so a few steps in any direction uncover nothing
 * that isn't there yet. A look round takes some frames (BUDGET ms each, twice that in a car, and twice as far round you). When you have gone further than that before the next is done, or are
 * higher up, nothing counts as hidden: that costs time, but never leaves a hole.
 * Plain houses hide things (RP.City.height), and the bodies of the landmarks: what of them is solid from the street up (their boxes, landmarks.js), or in SoHo and the Villages, where
 * most houses are made by hand, hardly anything would. No tree or bridge. Used by landmarks.js (L.view) and facade.js (the skyline).
 */
'use strict';
(function () {
  var RP = window.RP, H = RP.Hidden = { gen: 0, on: true, ms: 0 }, RAYS = 600, SPOTS = 6, FAR = 416, WIDE = 5, UP = 1.6, BUDGET = 0.5, TAU = Math.PI * 2;
  var A = make(), B = make(), job = -1, stale = true, valid = false, px = 1e9, pz = 0, vx = 0, vz = 0, cs = new Float32Array(RAYS), sn = new Float32Array(RAYS), i;
  function make() { return { x: 1e9, y: 0, z: 0, w: WIDE, a: new Float32Array(RAYS), b: new Float32Array(RAYS) }; }
  for (i = 0; i < RAYS; i++) { cs[i] = Math.cos((i + 0.5) / RAYS * TAU); sn[i] = Math.sin((i + 0.5) / RAYS * TAU); }

  // how high the landmarks' solid bodies stand, a square metre each, by tile. A body counts from the first pass in which its square is there (RP.Landmarks.cells); thin things (fences, single walls) don't
  // (worked out a few boxes a frame; each stays within its cell's tile, so that a tile that goes takes all its own along)
  var REACH = 720, cx = 1e9, cz = 0, tick = 0, own = {}, had = new Set(), todo = [], at = 0, LIFT = 1.2, key = function (c) { return (c.x >> 8) + '_' + (c.z >> 8); };
  function changed(px, pz) {   // (after every 150 m as well: only what stands within REACH is kept, 128 KB a tile)
    var C = RP.Landmarks.cells.filter(function (c) { return Math.hypot(c.x - px, c.z - pz) < REACH; }), now = new Set(C), out = {}, any = false; cx = px; cz = pz; had.forEach(function (c) { if (!now.has(c)) { out[key(c)] = any = true; if (Math.hypot(c.x - px, c.z - pz) < FAR + 182) { A.x = 1e9; job = -1; } } });
    if (any) { had.forEach(function (c) { if (out[key(c)]) had.delete(c); }); for (var k in out) delete own[k]; todo = todo.filter(function (c) { return had.has(c); }); at = 0; stale = true; }
    C.forEach(function (c) { if (!had.has(c)) { had.add(c); todo.push(c); } }); at = 0;   // (nearest first)
    todo.forEach(function (c) { c.far = Math.hypot(c.x - px, c.z - pz); }); todo.sort(function (a, b) { return a.far - b.far; });
  }
  function box(b, tx, tz, h) {
    if (b.y0 > 0.6 || b.y1 < 5 || Math.min(b.hx, b.hz) < 1.6) return; var q = Math.cos(b.yaw || 0), n = Math.sin(b.yaw || 0), ex = Math.abs(q) * b.hx + Math.abs(n) * b.hz, ez = Math.abs(n) * b.hx + Math.abs(q) * b.hz, v = Math.min(65535, Math.floor((b.y1 - LIFT) * 64)), x, z, i;
    var X = tx * 256, Z = tz * 256, z1 = Math.min(Z + 256, b.z + ez), A = b.hx - 0.3, B = b.hz - 0.3;
    for (z = Math.max(Z, Math.ceil(b.z - ez)); z < z1; z++) {   // a row at a time: from where to where it is inside
      var dz = z + 0.5 - b.z, lo = -ex, hi = ex, u, w; if (Math.abs(q) > 1e-6) { u = (dz * n - A) / q; w = (dz * n + A) / q; lo = Math.max(lo, Math.min(u, w)); hi = Math.min(hi, Math.max(u, w)); } else if (Math.abs(dz * n) > A) continue;
      if (Math.abs(n) > 1e-6) { u = (-dz * q - B) / n; w = (-dz * q + B) / n; lo = Math.max(lo, Math.min(u, w)); hi = Math.min(hi, Math.max(u, w)); } else if (Math.abs(dz * q) > B) continue;
      i = Math.max(0, Math.ceil(b.x + lo - 0.5) - X); x = Math.min(255, Math.floor(b.x + hi - 0.5) - X); for (i += (z - Z) << 8, x += (z - Z) << 8; i <= x; i++) if (v > h[i]) h[i] = v;
    }
  }
  function bodies(till) { while (todo.length && (++tick & 15 || performance.now() < till)) { var c = todo[0], k = key(c), h = own[k] || (own[k] = new Uint16Array(65536)); if (at < c.b.length) box(c.b[at++], c.x >> 8, c.z >> 8, h); else { todo.shift(); at = 0; if (!todo.length || c.far <= 480 && todo[0].far > 480) stale = true; } } }
  H.bodies = function () { return own; };

  // how high the houses stand along one ray, from r0 to r1 in steps of st; m: the highest so far. Two in a row count (a corner that a ray just grazes hides nothing), and the house you are in yourself doesn't: it may have windows
  var last = 0, inside = false, seen = null, count = 0;
  function along(x, z, c, s, y, r0, r1, st, m) {
    var C = RP.City, t = null, tx = 1e9, tz = 0, h = null, w = null, was = last, r, X, Z, e, v, i; x += c * r0; z += s * r0; c *= st; s *= st;
    for (r = r0; r < r1 && m < 4; r += st, x += c, z += s) {
      X = Math.floor(x); Z = Math.floor(z); if (X >> 8 !== tx || Z >> 8 !== tz) { tx = X >> 8; tz = Z >> 8; t = C.at(X, Z); h = t && t.h; w = own[tx + '_' + tz]; }
      i = (Z & 255) << 8 | X & 255; v = h ? h[i] : 0; if (w && w[i] > v) v = w[i]; v = v / 64 - y; if (inside) { if (v > 0) v = -99; else inside = false; } e = (v < was ? v : was) / r; was = v; if (e > m) m = e;
    }
    last = was; return m;
  }
  function ray(n) {   // ray n of the look round: place n / RAYS, direction n % RAYS
    var p = Math.floor(n / RAYS), k = n % RAYS, x = B.x + (p ? Math.cos(p * TAU / (SPOTS - 1)) * B.w : 0), z = B.z + (p ? Math.sin(p * TAU / (SPOTS - 1)) * B.w : 0), m; if (B.b[k] <= 0) return;
    last = -99; inside = true; m = along(x, z, cs[k], sn[k], B.y, 1, 151, 2, -1); if (m < B.a[k]) B.a[k] = m; m = along(x, z, cs[k], sn[k], B.y, 151, FAR, 4, m); if (m < B.b[k]) B.b[k] = m;
  }
  H.behind = function (x, z, r, top) {
    if (!valid) return false; var dx = x - px, dz = z - pz, d = Math.hypot(dx, dz), n = d - r - A.w; if (n < 150 || top < A.y) return false;   // (what ends below your eyes would need its far side looked at)
    var L = n < FAR ? A.a : A.b, e = (top - A.y + UP) / n, a = Math.atan2(dz, dx) / TAU * RAYS, w = Math.asin(Math.min(1, (r + A.w) / d)) / TAU * RAYS + 1.5, i = Math.floor(a - w), to = Math.ceil(a + w);
    for (; i <= to; i++) if (L[(i % RAYS + RAYS) % RAYS] < e) return false; return true;
  };
  function begin(x, y, z, w) { B.w = w; B.x = x; B.y = y + UP; B.z = z; B.a.fill(1e9); B.b.fill(1e9); job = 0; stale = false; }
  function done() { var t = A; A = B; B = t; job = -1; H.gen++; }
  // before each picture (facade.js), with the camera's place
  H.frame = function (x, y, z, dt) {
    var now = performance.now(), all = RAYS * SPOTS, on = H.on && RP.City.count > 0, v, near = function (q) { return Math.hypot(x - q.x, z - q.z) < q.w && y < q.y; };
    var C = RP.Landmarks && RP.Landmarks.cells; if (C && (C !== seen || C.length !== count || Math.hypot(x - cx, z - cz) > 150)) { seen = C; count = C.length; changed(x, z); } if (todo.length) bodies(RP.CityLight.now ? Infinity : now + 0.5);
    if (px < 1e8) { var k = Math.min(1, dt * 6); vx += ((x - px) / dt - vx) * k; vz += ((z - pz) / dt - vz) * k; } px = x; pz = z; v = Math.hypot(vx, vz);
    if (on && (RP.CityLight.now ? stale || Math.hypot(x - A.x, z - A.z) > 0.01 || y + UP !== A.y : false)) { begin(x, y, z, WIDE); for (var n = 0; n < all; n++) ray(n); done(); }   // (all at once, for pictures)
    else if (on) {
      if (job >= 0 && !(Math.hypot(x - B.x, z - B.z) < B.w * 2.2 && y < B.y)) job = -1;   // (you have left where it looks from)
      if (job < 0 && (stale || Math.hypot(x - A.x, z - A.z) > 1.5 || y > A.y - UP * 0.5 || y < A.y - UP * 3)) { var w = v > 5 ? WIDE * 2 : WIDE, a = v > 60 ? 0 : Math.min(0.4, w * 0.9 / Math.max(0.01, v)); begin(x + vx * a, y, z + vz * a, w); }   // (where you will be when it is ready)
      if (job >= 0) { do { for (var j = 0; j < 24 && job < all; j++) ray(job++); } while (job < all && performance.now() - now < (v > 5 ? BUDGET * 2 : BUDGET)); if (job >= all) done(); }
    }
    var ok = on && near(A); if (ok !== valid) { valid = ok; H.gen++; } H.valid = valid; H.ms = performance.now() - now;
  };
  // a house that goes hides nothing any more
  RP.sys.add('hidden', { order: 12, init: function () { RP.City.on('tile', function () { stale = true; }); RP.City.on('drop', function (t) { stale = true; if (Math.hypot(t.x0 + 128 - px, t.z0 + 128 - pz) < FAR + 182) { A.x = 1e9; job = -1; } }); } });
})();
