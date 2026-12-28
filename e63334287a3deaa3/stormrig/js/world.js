/*
 * (From Agent 00X, blacktie/js/world.js. New for Stormrig, at the end: caves, solid shapes given as distances (arches, sea
 * stacks), and how a flying body meets all of it.)
 *
 * The gameplay world: collision boxes, the terrain heightfield, ground queries, character movement against walls,
 * ray casts (bullets, sight lines), a navigation grid with A*, and cover points for the AI.
 *
 * Everything here comes from map data, never from what was rendered, so a lower quality preset can't change where
 * you can walk, what stops a bullet or where a guard takes cover.
 *
 * Box: { x, z, y0, y1, hx, hz, yaw, mat, cover, kind, ramp }  (centre x/z, bottom y0, top y1, half sizes in its own frame)
 *   ramp: [topAtBack, topAtFront] makes the top slope along the box's local z (stairs, ramps): y1 is then the max.
 *   mat: 'stone' | 'plaster' | 'metal' | 'wood' | 'glass' | 'dirt' | 'water' | 'car' | 'cloth' (impact effects + sound)
 *   cover: true to make AI cover points along its sides. kind: free text ('house', 'wall', 'crate', ...).
 *   deck: true for a bridge or pier deck: the navigation grid stands on it even where the ground is far below.
 *   see: true for things sight lines pass (railings, foliage). nocol: true for boxes that only stop bullets.
 */
(function () {
  'use strict';
  var M = SR.M, TUN = SR.TUNING;
  var W = SR.W = {};
  var CELL = 8;   // m, broad-phase grid

  // The broad phase is a flat array of lists, one per 8 m cell over the map bounds (plus a margin), so a lookup is an
  // index, not a string key: the long coast map makes a million of them while it builds its navigation grid.
  var GX0 = 0, GZ0 = 0, GW = 1, GH = 1, GRID = [];
  function cellList(gx, gz) { return gx < GX0 || gz < GZ0 || gx >= GX0 + GW || gz >= GZ0 + GH ? null : GRID[(gz - GZ0) * GW + (gx - GX0)]; }
  function keyIdx(k) {
    if (typeof k !== 'string') return -1;
    var c = k.indexOf(','); if (c < 0) return -1;
    var gx = +k.slice(0, c), gz = +k.slice(c + 1);
    return gx >= GX0 && gz >= GZ0 && gx < GX0 + GW && gz < GZ0 + GH ? (gz - GZ0) * GW + (gx - GX0) : -1;
  }
  W.reset = function (bounds) {
    W.boxes = []; W.deep = null; W.road = false; W.bounds = bounds;   // {x0, z0, x1, z1}
    GX0 = Math.floor(bounds.x0 / CELL) - 2; GZ0 = Math.floor(bounds.z0 / CELL) - 2;
    GW = Math.ceil(bounds.x1 / CELL) + 2 - GX0; GH = Math.ceil(bounds.z1 / CELL) + 2 - GZ0;
    GRID = new Array(GW * GH);
    // W.grid['gx,gz'] still reads and writes a cell's list (vehicles move their box through it this way)
    W.grid = new Proxy({}, {
      get: function (t, k) { var i = keyIdx(k); return i < 0 ? undefined : GRID[i]; },
      set: function (t, k, v) { var i = keyIdx(k); if (i >= 0) GRID[i] = v; return true; }
    });
    W.hf = null; W.coverPts = []; W.coverGrid = {}; W.nav = null; W.water = -1e9; W.zones = []; W.floors = null;
    W._q = 0; W.cave = null; W.vols = []; W.skin = null;
  };

  // ------------------------------------------------------------------ boxes
  W.addBox = function (b) {
    b.c = Math.cos(b.yaw || 0); b.s = Math.sin(b.yaw || 0); b.yaw = b.yaw || 0;
    b.mat = b.mat || 'stone';
    b.id = W.boxes.length;
    // world-space bounding radius on the ground plane
    b.r = Math.sqrt(b.hx * b.hx + b.hz * b.hz);
    W.boxes.push(b);
    var gx0 = Math.floor((b.x - b.r) / CELL), gx1 = Math.floor((b.x + b.r) / CELL);
    var gz0 = Math.floor((b.z - b.r) / CELL), gz1 = Math.floor((b.z + b.r) / CELL);
    gx0 = Math.max(gx0, GX0); gz0 = Math.max(gz0, GZ0); gx1 = Math.min(gx1, GX0 + GW - 1); gz1 = Math.min(gz1, GZ0 + GH - 1);
    for (var gx = gx0; gx <= gx1; gx++) for (var gz = gz0; gz <= gz1; gz++) {
      var k = (gz - GZ0) * GW + (gx - GX0); (GRID[k] = GRID[k] || []).push(b);
    }
    return b;
  };
  // local coordinates of a world point in box b
  function toLocal(b, x, z, out) { var dx = x - b.x, dz = z - b.z; out.x = dx * b.c - dz * b.s; out.z = dx * b.s + dz * b.c; return out; }
  function toWorldDir(b, lx, lz, out) { out.x = lx * b.c + lz * b.s; out.z = -lx * b.s + lz * b.c; return out; }
  W.toLocal = toLocal; W.toWorldDir = toWorldDir;
  // top surface height of a box at a local point (ramps slope along local z)
  function topAt(b, lz) {
    if (!b.ramp) return b.y1;
    var t = M.clamp((lz + b.hz) / (2 * b.hz), 0, 1);
    return b.ramp[0] + (b.ramp[1] - b.ramp[0]) * t;
  }
  W.topAt = topAt;
  var _stamp = 1;
  // The boxes near a point, written into `out`; W.nearN is how many. A list marked `_raw` (the scratch lists of the
  // hot queries below) is never shortened: setting an array's length to 0 makes the engine drop its storage, and the
  // next push allocates it again, which was thousands of allocations a frame. Read those with W.nearN, not .length.
  W.nearN = 0;
  W.near = function (x, z, r, out) {
    out = out || []; var n = 0; _stamp++;
    var gx0 = Math.floor((x - r) / CELL), gx1 = Math.floor((x + r) / CELL), gz0 = Math.floor((z - r) / CELL), gz1 = Math.floor((z + r) / CELL);
    for (var gx = gx0; gx <= gx1; gx++) for (var gz = gz0; gz <= gz1; gz++) {
      var l = cellList(gx, gz); if (!l) continue;
      for (var i = 0; i < l.length; i++) { var b = l[i]; if (b._st === _stamp || b.off) continue; b._st = _stamp; out[n++] = b; }
    }
    if (!out._raw && out.length !== n) out.length = n;
    W.nearN = n;
    return out;
  };

  // ------------------------------------------------------------------ terrain heightfield
  // Cobbles that are drawn over ground which is lower than they are (the coast's height map is coarse and is kept down round the
  // streets, and the boxes under them leave wedges): the drawn triangles themselves are floor. `t` is nine numbers a triangle.
  var FC = 4, FL = function (i, k) { return (i + 8192) * 16384 + k + 8192; };
  W.setFloors = function (t, land) {
    W.floors = null; if (!t || !t.length) return; var g = new Map(), a, v, rock = t.length;
    if (land) {   // the drawn hill, where it stands clear of the height map: anywhere else that already holds you
      var keep = [], B = W.bounds; for (a = 0; a < land.length; a += 9) if (land[a] > B.x0 && land[a] < B.x1 && land[a + 2] > B.z0 && land[a + 2] < B.z1) for (v = a; v < a + 9; v += 3) if (land[v + 1] > W.terrainH(land[v], land[v + 2]) + .35) { for (v = a; v < a + 9; v++) keep.push(land[v]); break; }
      var all = new Float32Array(rock + keep.length); all.set(t); all.set(keep, rock); t = all;
    }
    for (a = 0; a < t.length; a += 9) for (var i = Math.floor(Math.min(t[a], t[a + 3], t[a + 6]) / FC); i <= Math.floor(Math.max(t[a], t[a + 3], t[a + 6]) / FC); i++) for (var k = Math.floor(Math.min(t[a + 2], t[a + 5], t[a + 8]) / FC); k <= Math.floor(Math.max(t[a + 2], t[a + 5], t[a + 8]) / FC); k++) { var key = FL(i, k), l = g.get(key); if (!l) g.set(key, l = []); l.push(a); }
    W.floors = { t: t, g: g, rock: rock, hit: 0 };   // (the cobbles first, the rock from `rock` on; `hit`: where the last answer was)
  };
  function floorAt(x, z, top) {   // the highest of them at (x, z) that is not above `top`
    var F = W.floors, l = F.g.get(FL(Math.floor(x / FC), Math.floor(z / FC))), best = -1e9; if (!l) return best;
    for (var n = 0; n < l.length; n++) {
      var t = F.t, a = l[n], d = (t[a + 5] - t[a + 8]) * (t[a] - t[a + 6]) + (t[a + 6] - t[a + 3]) * (t[a + 2] - t[a + 8]); if (!d) continue;
      var p = ((t[a + 5] - t[a + 8]) * (x - t[a + 6]) + (t[a + 6] - t[a + 3]) * (z - t[a + 8])) / d, q = ((t[a + 8] - t[a + 2]) * (x - t[a + 6]) + (t[a] - t[a + 6]) * (z - t[a + 8])) / d, r = 1 - p - q; if (p < -1e-4 || q < -1e-4 || r < -1e-4) continue;
      var y = p * t[a + 1] + q * t[a + 4] + r * t[a + 7]; if (y > best && y <= top) { best = y; F.hit = a; }
    }
    return best;
  }
  W.setTerrain = function (hf) { W.hf = hf; };   // {x0, z0, cell, nx, nz, h: Float32Array}
  W.terrainH = function (x, z) {
    var hf = W.hf; if (!hf) return 0;
    var fx = (x - hf.x0) / hf.cell, fz = (z - hf.z0) / hf.cell;
    fx = M.clamp(fx, 0, hf.nx - 1.001); fz = M.clamp(fz, 0, hf.nz - 1.001);
    var i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, n = hf.nx, h = hf.h;
    var a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i], d = h[(j + 1) * n + i + 1];
    return (a + (b - a) * tx) * (1 - tz) + (c + (d - c) * tx) * tz;
  };
  W.terrainN = function (x, z, out) {
    var e = 0.6, hx = W.terrainH(x + e, z) - W.terrainH(x - e, z), hz = W.terrainH(x, z + e) - W.terrainH(x, z - e);
    out = out || new THREE.Vector3(); out.set(-hx, 2 * e, -hz).normalize(); return out;
  };

  // highest walkable surface under (x,z) that is not above yRef + step. Returns {y, box, mat}
  // The result is one of a ring of 64 reused objects unless the caller passes its own `out` (this is asked thousands
  // of times a second: a new object each time was most of the game's garbage). So read it before asking 64 more
  // questions, and never keep it. Its `mat` is worked out only if somebody reads it (on open ground that is a search
  // of the map's roads).
  function GroundHit() { this.y = 0; this.box = null; this.water = false; this._x = 0; this._z = 0; this._m = null; }
  Object.defineProperty(GroundHit.prototype, 'mat', {
    get: function () { return this._m || (this._m = this.box ? this.box.mat : (W.surfaceMat ? W.surfaceMat(this._x, this._z) : 'dirt')); },
    set: function (v) { this._m = v; }
  });
  var _gRing = [], _gI = 0;
  for (var _gk = 0; _gk < 64; _gk++) _gRing.push(new GroundHit());
  var _nb = [], _l = { x: 0, z: 0 }, _w = { x: 0, z: 0 }; _nb._raw = true;
  // the raised paving round the harbour square is drawn but is not in what stops you: a man there is drawn that much higher (foes.js, chars.js);
  // where he is, what he collides with and how he aims are as before. [x0, x1, z0, z1, rise]
  var PAVED = [[414.92, 416.3, 730.52, 752.1, .13], [455.72, 457.1, 730.02, 752.1, .13], [414.92, 430.2, 750.72, 752.1, .13], [435.82, 457.1, 750.72, 752.1, .13], [377, 415, 717.05, 718.6, .1], [457, 486, 717.05, 718.6, .1]];
  W.paved = function (x, z, y) { if (y < 3.1 || y > 3.32) return 0; for (var i = 0; i < PAVED.length; i++) { var q = PAVED[i]; if (x >= q[0] && x <= q[1] && z >= q[2] && z <= q[3]) return q[4]; } return 0; };
  // How far up (or down) to draw something whose soles are at (x, y, z), so that it stands on what is drawn there: the raised paving,
  // and the rock of the hills, which is a finer shape than what stops you (W.skin, mat.js: the drawn rock's own height) and lies as much
  // as 40 cm over it or under it. All of the difference at the ground and just over it, none 60 cm up, so nothing coming down jumps.
  // Where he is, what he collides with and what hits him stay as they were. `stands` for somebody's own feet: on a slope what stops
  // him can hold him a hand's breadth clear of the ground, and he is drawn down onto it too (a joint of a fallen man is not).
  W.rise = function (x, y, z, stands) {
    var r = 0, i, q, d;
    if (y >= 3.1 && y <= 3.85) { for (i = 0; i < PAVED.length; i++) { q = PAVED[i]; d = Math.hypot(Math.max(q[0] - x, 0, x - q[1]), Math.max(q[2] - z, 0, z - q[3])); if (d < .2) r = Math.max(r, q[4] * (1 - d / .2)); } r *= M.sat(1 - (y - 3.25) / .6); }
    if (!W.skin) return r;
    var g = W.ground(x, z, y + .3, .25), gy = g.y, box = g.box || g.floor, k = M.sat(1 - (y - gy - .2) / .4); if (!k || y < gy - .7) return r;
    var t = W.skin(x, z, gy - .9, gy + .9); if (t === null) return r;
    d = t - (stands ? y : gy); if (box && d < 0) return r;   // (on a floor, rock under it is nothing to him)
    d *= k * M.sat((.85 - Math.abs(d)) / .3); return Math.abs(d) > Math.abs(r) ? d : r;
  };
  // (the drawn rock has ledges that what you stand on does not: a figure walking over one takes it in a few frames, not at once)
  W.riseTo = function (was, x, y, z, dt) { var r = W.rise(x, y, z, true); return was == null || Math.abs(r - was) > .6 ? r : M.damp(was, r, 18, dt); };
  W.ground = function (x, z, yRef, step, out) {
    if (!out) { out = _gRing[_gI]; _gI = (_gI + 1) & 63; }
    step = step == null ? TUN.stepUp : step;
    var th = W.terrainH(x, z), best = th, bb = null;
    var l = W.near(x, z, 0.1, _nb), ln = W.nearN;
    for (var i = 0; i < ln; i++) {
      var b = l[i]; toLocal(b, x, z, _l);
      if (Math.abs(_l.x) > b.hx || Math.abs(_l.z) > b.hz) continue;
      var top = topAt(b, _l.z);
      if (top <= yRef + step && top > best) { best = top; bb = b; }
    }
    var onF = false; if (W.floors) { var fy = floorAt(x, z, yRef + step); if (fy > best) { best = fy; bb = null; onF = true; } }
    // the top of a carved rock is ground too
    var vm = null, y0 = Math.min(yRef + step, 110), vh = W.vols.length && y0 > best + 0.25 ? volRay(x, y0, z, 0, -1, 0, y0 - best) : null;
    if (vh) { best = y0 - vh.t; bb = null; vm = vh.ny > 0.8 && best > 7 ? 'grass' : 'stone'; onF = false; }
    if (onF) vm = W.floors.hit < W.floors.rock ? 'stone' : best > 7 ? 'grass' : 'stone';
    out.y = best; out.box = bb; out.floor = onF; out.water = best < W.water;
    if (out instanceof GroundHit) { out._x = x; out._z = z; out._m = vm; }
    else out.mat = vm || (bb ? bb.mat : (W.surfaceMat ? W.surfaceMat(x, z) : 'dirt'));
    return out;
  };

  // ------------------------------------------------------------------ character movement
  // Moves a circle of radius r with feet at p.y and the given height by (dx, dz), sliding along walls. Boxes whose
  // top is within stepUp of the feet are not walls (they're stepped onto by the ground query). Returns the number of
  // contacts and fills W.lastHit with the most-blocking box and the wall normal.
  W.lastHit = { box: null, nx: 0, nz: 0, top: 0 };
  var _mb = []; _mb._raw = true;
  W.move = function (p, dx, dz, r, height, step) {
    step = step == null ? TUN.stepUp : step;
    var steps = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dz * dz) / (r * 0.8)));
    var hits = 0; W.lastHit.box = null;
    for (var s = 0; s < steps; s++) {
      p.x += dx / steps; p.z += dz / steps;
      for (var it = 0; it < 3; it++) {
        var l = W.near(p.x, p.z, r + 0.2, _mb), ln = W.nearN, pushed = false;
        for (var i = 0; i < ln; i++) {
          var b = l[i];
          if (b.y0 >= p.y + height || b.nocol) continue;
          toLocal(b, p.x, p.z, _l);
          var cx = M.clamp(_l.x, -b.hx, b.hx), cz = M.clamp(_l.z, -b.hz, b.hz);
          var top = topAt(b, cz);
          if (top <= p.y + step) continue;
          var ex = _l.x - cx, ez = _l.z - cz, d2 = ex * ex + ez * ez;
          if (d2 >= r * r) continue;
          var nx, nz, pen;
          if (d2 > 1e-8) { var d = Math.sqrt(d2); nx = ex / d; nz = ez / d; pen = r - d; }
          else {
            // centre inside the box: push out along the shallowest axis
            var px = b.hx - Math.abs(_l.x), pz = b.hz - Math.abs(_l.z);
            if (px < pz) { nx = Math.sign(_l.x) || 1; nz = 0; pen = px + r; } else { nx = 0; nz = Math.sign(_l.z) || 1; pen = pz + r; }
          }
          var w = toWorldDir(b, nx, nz, _w);
          p.x += w.x * pen; p.z += w.z * pen; pushed = true; hits++;
          W.lastHit.box = b; W.lastHit.nx = w.x; W.lastHit.nz = w.z; W.lastHit.top = top;
        }
        if (!pushed) break;
      }
      if (W.cave) { if (caveSlide(p, r)) hits++; continue; }
      // terrain too steep to walk up: slide back. Too steep is a rise of more than a step in this one move, or ground
      // that carries on up (over 0.95 m higher 0.6 m further on, about 58 degrees). The first test alone let any
      // slope through taken a little at a time, so pushing against a cliff walked you straight up it.
      var gy = W.terrainH(p.x, p.z), steep = gy > p.y + step + 0.05;
      if (!steep && gy > p.y - 0.2) { var ml = Math.sqrt(dx * dx + dz * dz); steep = ml > 1e-6 && W.terrainH(p.x + dx / ml * 0.6, p.z + dz / ml * 0.6) > p.y + 0.95; }
      if (steep) {
        var n = W.terrainN(p.x, p.z);
        var hl = Math.sqrt(n.x * n.x + n.z * n.z) || 1;
        p.x -= dx / steps; p.z -= dz / steps;
        // keep the part of the move along the slope's contour
        var tx = -n.z / hl, tz = n.x / hl, dot = (dx / steps) * tx + (dz / steps) * tz;
        p.x += tx * dot; p.z += tz * dot;
        if (W.terrainH(p.x, p.z) > p.y + step + 0.05) { p.x -= tx * dot; p.z -= tz * dot; }
        hits++; W.lastHit.box = null; W.lastHit.nx = n.x / hl; W.lastHit.nz = n.z / hl; W.lastHit.top = gy;
      }
    }
    // stay inside the map
    var B = W.bounds;
    p.x = M.clamp(p.x, B.x0 + 2, B.x1 - 2); p.z = M.clamp(p.z, B.z0 + 2, B.z1 - 2);
    return hits;
  };

  // is a body of radius r overlapping any wall at feet y (used for vault/climb landing checks)
  W.blocked = function (x, y, z, r, height) {
    var l = W.near(x, z, r + 0.2, _mb), ln = W.nearN;
    for (var i = 0; i < ln; i++) {
      var b = l[i]; if (b.y0 >= y + height || b.nocol) continue;
      toLocal(b, x, z, _l);
      var cx = M.clamp(_l.x, -b.hx, b.hx), cz = M.clamp(_l.z, -b.hz, b.hz);
      if (topAt(b, cz) <= y + 0.05) continue;
      var ex = _l.x - cx, ez = _l.z - cz;
      if (ex * ex + ez * ez < r * r) return b;
    }
    if (W.cave ? W.caveD(x, z) < r : W.terrainH(x, z) > y + 0.3) return true;
    return null;
  };

  // ------------------------------------------------------------------ ray casts
  // W.ray(ox,oy,oz, dx,dy,dz (unit), maxT, opts) -> {t, x,y,z, nx,ny,nz, mat, box, terrain, water} or null
  // opts.skip(box) -> true to ignore a box; opts.noWater
  var _hit = {};
  function rayBox(b, ox, oy, oz, dx, dy, dz, maxT) {
    // into the box's frame (rotation about Y only)
    var px = ox - b.x, pz = oz - b.z;
    var lx = px * b.c - pz * b.s, lz = px * b.s + pz * b.c;
    var ldx = dx * b.c - dz * b.s, ldz = dx * b.s + dz * b.c;
    var cy = (b.y0 + b.y1) / 2, hy = (b.y1 - b.y0) / 2, ly = oy - cy;
    var t0 = 0, t1 = maxT, n = 0, sgn = 0;
    var o = [lx, ly, lz], d = [ldx, dy, ldz], h = [b.hx, hy, b.hz];
    for (var a = 0; a < 3; a++) {
      if (Math.abs(d[a]) < 1e-9) { if (o[a] < -h[a] || o[a] > h[a]) return null; continue; }
      var inv = 1 / d[a], ta = (-h[a] - o[a]) * inv, tb = (h[a] - o[a]) * inv, s = -1;
      if (ta > tb) { var tt = ta; ta = tb; tb = tt; s = 1; }
      if (ta > t0) { t0 = ta; n = a; sgn = s; }
      if (tb < t1) t1 = tb;
      if (t0 > t1) return null;
    }
    if (t0 <= 0) return null;   // origin inside the box: ignore it (a muzzle poking into cover)
    if (b.ramp) {
      // sloped top: step along the hit span and find where the ray goes under the slope
      var tEnter = t0, steps = 12;
      for (var k = 0; k <= steps; k++) {
        var tt2 = tEnter + (t1 - tEnter) * k / steps, yy = oy + dy * tt2, zz = lz + ldz * tt2;
        if (yy <= topAt(b, zz)) { _hit.t = tt2; _hit.nl = [0, 1, 0]; return _hit; }
      }
      return null;
    }
    _hit.t = t0;
    var nl = [0, 0, 0]; nl[n] = sgn; _hit.nl = nl;
    return _hit;
  }
  W.ray = function (ox, oy, oz, dx, dy, dz, maxT, opts) {
    var best = null, bt = maxT, bn = null, bb = null;
    // broad phase: walk the grid cells along the ray
    _stamp++;
    var x = ox, z = oz, stepL = CELL * 0.5, n = Math.ceil(maxT / stepL) + 1;
    for (var i = 0; i <= n; i++) {
      var tt = Math.min(i * stepL, maxT);
      if (tt > bt + CELL) break;
      var cx = Math.floor((ox + dx * tt) / CELL), cz = Math.floor((oz + dz * tt) / CELL);
      for (var gx = cx - 1; gx <= cx + 1; gx++) for (var gz = cz - 1; gz <= cz + 1; gz++) {
        var l = cellList(gx, gz); if (!l) continue;
        for (var k = 0; k < l.length; k++) {
          var b = l[k]; if (b._st === _stamp || b.off) continue; b._st = _stamp;
          if (opts && opts.skip && opts.skip(b)) continue;
          var h = rayBox(b, ox, oy, oz, dx, dy, dz, bt);
          if (h && h.t < bt && h.t >= 0) { bt = h.t; bb = b; bn = h.nl.slice(); }
        }
      }
    }
    // terrain: adaptive march, then bisection
    var tt0 = 0, prevT = 0, hitT = -1, ch = null;
    if (W.cave) { ch = caveRay(ox, oy, oz, dx, dy, dz, bt, opts && opts.into || 0); if (ch) { bt = ch.t; bb = null; } }
    else while (tt0 < bt) {
      var yy = oy + dy * tt0, hh = W.terrainH(ox + dx * tt0, oz + dz * tt0);
      if (yy < hh) { hitT = tt0; break; }
      prevT = tt0; tt0 += Math.max(0.4, (yy - hh) * 0.6);
    }
    if (W.vols.length) { var vh = volRay(ox, oy, oz, dx, dy, dz, hitT >= 0 ? Math.min(bt, hitT) : bt); if (vh) { ch = vh; bt = vh.t; bb = null; hitT = -1; } }
    var res = _res;
    if (ch) { res.t = ch.t; res.box = null; res.terrain = true; res.nx = ch.nx; res.ny = ch.ny; res.nz = ch.nz; res.mat = 'stone'; hitT = ch.t; }
    else     if (hitT >= 0) {
      var a = prevT, c = hitT;
      for (var it = 0; it < 8; it++) { var m = (a + c) / 2; if (oy + dy * m < W.terrainH(ox + dx * m, oz + dz * m)) c = m; else a = m; }
      res.t = c; res.box = null; res.terrain = true;
      var nn = W.terrainN(ox + dx * c, oz + dz * c); res.nx = nn.x; res.ny = nn.y; res.nz = nn.z;
      res.mat = W.surfaceMat ? W.surfaceMat(ox + dx * c, oz + dz * c) : 'dirt';
    } else if (bb) {
      res.t = bt; res.box = bb; res.terrain = false; res.mat = bb.mat;
      var w = toWorldDir(bb, bn[0], bn[2], { x: 0, z: 0 }); res.nx = w.x; res.ny = bn[1]; res.nz = w.z;
    } else {
      res.t = maxT; res.box = null; res.terrain = false; res.mat = null;
    }
    // the sea surface
    res.water = false;
    if (!(opts && opts.noWater) && dy < 0 && oy > W.water) {
      var tw = (W.water - oy) / dy;
      if (tw < res.t) { res.t = tw; res.box = null; res.terrain = false; res.mat = 'water'; res.water = true; res.nx = 0; res.ny = 1; res.nz = 0; hitT = 0; }
    }
    if (hitT < 0 && !bb && !res.water) return null;
    res.x = ox + dx * res.t; res.y = oy + dy * res.t; res.z = oz + dz * res.t;
    return res;
  };
  var _res = {};
  // clear line between two points (sight lines)
  W.los = function (ax, ay, az, bx, by, bz) {
    var dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (L < 0.01) return true;
    var h = W.ray(ax, ay, az, dx / L, dy / L, dz / L, L - 0.05, { noWater: true, skip: skipSoft });
    return !h;
  };
  function skipSoft(b) { return b.see || b.lattice; }   // see-through boxes (railings, foliage, the ironwork of the storm masts) don't block sight

  // ------------------------------------------------------------------ navigation grid (1 m cells) + A*
  var NAV_RISE = 0.72;   // m between neighbouring cells that can still be walked: stepped lanes and stairs climb about 0.6 per metre
  W.buildNav = function (cell, area) {   // area: only this part of a big map
    cell = cell || 1;
    var B = area || W.bounds, nx = Math.ceil((B.x1 - B.x0) / cell), nz = Math.ceil((B.z1 - B.z0) / cell);
    var h = new Float32Array(nx * nz), ok = new Uint8Array(nx * nz), boxy = new Uint8Array(nx * nz), ramp = new Int32Array(nx * nz);
    for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
      var x = B.x0 + (i + 0.5) * cell, z = B.z0 + (j + 0.5) * cell;
      var th = W.terrainH(x, z), g = th, wall = false; if (W.cave && W.caveD(x, z) < 0.42) { h[j * nx + i] = g; ok[j * nx + i] = 0; continue; }
      var l = W.near(x, z, 0.4 + cell * 0.25, _nb), ln = W.nearN;
      if (!ln) {   // nothing built here: open ground or open sea
        h[j * nx + i] = g; ok[j * nx + i] = g < W.water + 0.05 ? 0 : 1; continue;
      }
      boxy[j * nx + i] = 1;
      // stand on the highest surface reachable from the terrain (or from a box top we step onto); a bridge or pier
      // deck (b.deck) is stood on however far below it the ground is
      for (var pass = 0; pass < 2; pass++) {
        for (var k = 0; k < ln; k++) {
          var b = l[k]; if (b.nocol) continue;
          toLocal(b, x, z, _l);
          if (Math.abs(_l.x) > b.hx + 0.3 || Math.abs(_l.z) > b.hz + 0.3) continue;
          var inside = Math.abs(_l.x) <= b.hx && Math.abs(_l.z) <= b.hz;
          var top = topAt(b, M.clamp(_l.z, -b.hz, b.hz));
          if (inside && top > g && (top <= g + 0.45 || b.deck)) { g = top; ramp[j * nx + i] = b.ramp ? b.id + 1 : 0; }
        }
      }
      for (k = 0; k < ln; k++) {
        b = l[k]; if (b.nocol) continue;
        toLocal(b, x, z, _l);
        // 0.3 m clearance round walls; across a thin wall, half a cell, so a wall that runs along a cell boundary
        // (both cell centres 0.5 m from it) still blocks (a balustrade on a whole-metre line used to be invisible)
        if (Math.abs(_l.x) > b.hx + (b.hx < 0.5 ? cell * 0.5 : 0.3) || Math.abs(_l.z) > b.hz + (b.hz < 0.5 ? cell * 0.5 : 0.3)) continue;
        top = topAt(b, M.clamp(_l.z, -b.hz, b.hz));
        if (top > g + 0.45 && b.y0 < g + 1.7) { wall = true; break; }
      }
      h[j * nx + i] = g;
      ok[j * nx + i] = wall || g < W.water + 0.05 ? 0 : 1;
    }
    W.nav = { cell: cell, nx: nx, nz: nz, h: h, ok: ok, x0: B.x0, z0: B.z0, edge: new Uint8Array(nx * nz * 8), boxy: boxy, ramp: ramp };
    W.nav.warmI = 0;
  };
  // check ledge-like edges a little at a time (from main.js, ~1.5 ms a frame) so path searches rarely meet an unchecked
  // one; any they do meet are checked on the spot (edgeOk)
  var WDX = [1, -1, 0, 0, 1, 1, -1, -1], WDZ = [0, 0, 1, -1, 1, -1, 1, -1];
  W.navWarm = function (ms) {
    var N = W.nav; if (!N || N.warmI >= N.nx * N.nz) return;
    var t0 = performance.now(), n = N.nx * N.nz;
    while (N.warmI < n) {
      var c = N.warmI++;
      if (N.ok[c] && N.boxy[c]) {
        var i = c % N.nx, j = (c / N.nx) | 0;
        for (var k = 0; k < 8; k++) {
          var xi = i + WDX[k], zj = j + WDZ[k]; if (xi < 0 || zj < 0 || xi >= N.nx || zj >= N.nz) continue;
          var nc = zj * N.nx + xi; if (N.ok[nc] && riseOk(c, nc)) edgeOk(c, nc, k);
        }
      }
      if ((c & 63) === 0 && performance.now() - t0 > ms) return;
    }
  };
  W.navCell = function (x, z) {
    var N = W.nav, i = Math.floor((x - N.x0) / N.cell), j = Math.floor((z - N.z0) / N.cell);
    if (i < 0 || j < 0 || i >= N.nx || j >= N.nz) return -1;
    return j * N.nx + i;
  };
  W.navOk = function (x, z) { var c = W.navCell(x, z); return c >= 0 && W.nav.ok[c] === 1; };
  // nearest walkable cell (spiral search)
  // With `y` (the walker's height), only a cell it can walk straight to counts: someone standing in a terrace's corner,
  // too near the balustrade for their own cell to count, used to be given the cell on the far side of it and walked
  // into the balustrade for good.
  function reachable(x, z, y, c) {
    var b = cellPt(c), n = Math.max(1, Math.ceil(Math.hypot(b.x - x, b.z - z) / 0.25));
    for (var i = 1; i <= n; i++) if (W.blocked(x + (b.x - x) * i / n, y + 0.3, z + (b.z - z) * i / n, 0.22, 1.2)) return false;
    return true;
  }
  W.navSnap = function (x, z, maxR, y) {
    var N = W.nav, c = W.navCell(x, z);
    if (c >= 0 && N.ok[c]) return c;
    var ci = Math.floor((x - N.x0) / N.cell), cj = Math.floor((z - N.z0) / N.cell);
    for (var r = 1; r <= (maxR || 6); r++) for (var dj = -r; dj <= r; dj++) for (var di = -r; di <= r; di++) {
      if (Math.abs(di) !== r && Math.abs(dj) !== r) continue;
      var i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= N.nx || j >= N.nz) continue;
      if (N.ok[j * N.nx + i] && (y == null || reachable(x, z, y, j * N.nx + i))) return j * N.nx + i;
    }
    return y == null ? -1 : W.navSnap(x, z, maxR);
  };
  // A* on the grid; returns [{x,z,y}, ...] smoothed with line-of-walk checks, or null
  var hf = new Float64Array(4096), hc = new Int32Array(4096), hn = 0, gScore = null, came = null, closedS = null, seenS = null, stampA = 0;
  function push(c, f) { if (hn === hf.length) { var a = hf, b = hc; hf = new Float64Array(hn * 2); hf.set(a); hc = new Int32Array(hn * 2); hc.set(b); } var i = hn++; while (i > 0) { var p = (i - 1) >> 1; if (hf[p] <= f) break; hf[i] = hf[p]; hc[i] = hc[p]; i = p; } hf[i] = f; hc[i] = c; }
  function pop() { var top = hc[0], f = hf[--hn], c = hc[hn], i = 0; for (;;) { var m = 2 * i + 1; if (m >= hn) break; if (m + 1 < hn && hf[m + 1] < hf[m]) m++; if (hf[m] >= f) break; hf[i] = hf[m]; hc[i] = hc[m]; i = m; } hf[i] = f; hc[i] = c; return top; }
  var DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1], DC = [1, 1, 1, 1, 1.414, 1.414, 1.414, 1.414];
  // wide (metres): keep that far from walls, edges and water where there is room for it. The way shown to the player is asked for like that; the people know their way
  W.path = function (ax, az, bx, bz, maxNodes, ay, wide) {
    var N = W.nav; if (!N) return null; var room = wide ? N.room || (N.room = elbow(N)) : null;
    var s = W.navSnap(ax, az, 4, ay), g = W.navSnap(bx, bz, 8);
    if (s < 0 || g < 0) return null;
    var n = N.nx * N.nz;
    if (!gScore || gScore.length !== n) { gScore = new Float32Array(n); came = new Int32Array(n); closedS = new Uint32Array(n); seenS = new Uint32Array(n); stampA = 0; }
    stampA++;
    var gx = g % N.nx, gz = (g / N.nx) | 0;
    hn = 0;
    function hfun(c) { var x = c % N.nx, z = (c / N.nx) | 0, dx = Math.abs(x - gx), dz = Math.abs(z - gz); return (dx + dz) + (1.414 - 2) * Math.min(dx, dz); }
    gScore[s] = 0; seenS[s] = stampA; came[s] = -1; push(s, hfun(s));
    var expanded = 0, found = false, max = maxNodes || 9000;
    while (hn && expanded < max) {
      var cur = pop();
      if (closedS[cur] === stampA) continue;
      closedS[cur] = stampA; expanded++;
      if (cur === g) { found = true; break; }
      var cx = cur % N.nx, cz = (cur / N.nx) | 0, ch = N.h[cur];
      for (var k = 0; k < 8; k++) {
        var x = cx + DX[k], z = cz + DZ[k]; if (x < 0 || z < 0 || x >= N.nx || z >= N.nz) continue;
        var nc = z * N.nx + x; if (!N.ok[nc] || closedS[nc] === stampA) continue;
        if (!riseOk(cur, nc) || !edgeOk(cur, nc, k)) continue;
        if (k >= 4 && (!N.ok[cz * N.nx + x] || !N.ok[z * N.nx + cx])) continue;   // no corner cutting
        var ng = gScore[cur] + DC[k] * (room && room[nc] < wide ? 1 + 3 * (1 - room[nc] / wide) : 1) + Math.max(0, N.h[nc] - ch) * 0.5;
        if (seenS[nc] === stampA && ng >= gScore[nc]) continue;
        seenS[nc] = stampA; gScore[nc] = ng; came[nc] = cur; push(nc, ng + hfun(nc) * 1.05);
      }
    }
    if (!found) return null;
    var cells = []; for (var c = g; c !== -1; c = came[c]) cells.push(c);
    cells.reverse();
    // string pulling: keep a cell only if the straight walk from the last kept one is blocked
    var out = [], last = 0;
    out.push(cellPt(cells[0]));
    for (var i = 2; i < cells.length; i++) {
      if (!walkLine(cells[last], cells[i]) || room && !roomy(cells, last, i, room, wide)) { last = i - 1; out.push(cellPt(cells[last])); }
    }
    out.push(cellPt(cells[cells.length - 1]));
    out.snapped = s !== W.navCell(ax, az);   // the walker's own cell was too near a wall: walk to out[0] first (it was skipped, and the walk from where they stood to out[1] could cut through the end of a balustrade)
    return out;
  };
  // How far it is from the middle of every cell to the nearest place nobody can stand on, or to a ledge: metres, up to three
  function elbow(N) {
    var nx = N.nx, nz = N.nz, r = new Float32Array(nx * nz), s = N.cell, d = s * 1.414, i, j, c; for (c = 0; c < r.length; c++) r[c] = N.ok[c] ? 3 : 0;
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { c = j * nx + i; if (!N.ok[c]) continue; if (i + 1 < nx && N.ok[c + 1] && !riseOk(c, c + 1)) r[c] = r[c + 1] = Math.min(r[c], s * .5); if (j + 1 < nz && N.ok[c + nx] && !riseOk(c, c + nx)) { r[c] = Math.min(r[c], s * .5); r[c + nx] = s * .5; } }
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { c = j * nx + i; if (i) r[c] = Math.min(r[c], r[c - 1] + s); if (j) { r[c] = Math.min(r[c], r[c - nx] + s); if (i) r[c] = Math.min(r[c], r[c - nx - 1] + d); if (i + 1 < nx) r[c] = Math.min(r[c], r[c - nx + 1] + d); } }
    for (j = nz - 1; j >= 0; j--) for (i = nx - 1; i >= 0; i--) { c = j * nx + i; if (i + 1 < nx) r[c] = Math.min(r[c], r[c + 1] + s); if (j + 1 < nz) { r[c] = Math.min(r[c], r[c + nx] + s); if (i) r[c] = Math.min(r[c], r[c + nx - 1] + d); if (i + 1 < nx) r[c] = Math.min(r[c], r[c + nx + 1] + d); } }
    return r;
  }
  // a straight cut from one cell of a way to a later one may not be any tighter than the way itself was in between
  function roomy(cells, a, b, room, wide) {
    var N = W.nav, least = wide, i; for (i = a; i <= b; i++) least = Math.min(least, room[cells[i]]); var p = cells[a], q = cells[b], x0 = p % N.nx, z0 = (p / N.nx) | 0, x1 = q % N.nx, z1 = (q / N.nx) | 0, n = Math.max(1, Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)) * 2);
    for (i = 1; i < n; i++) if (room[Math.round(z0 + (z1 - z0) * i / n) * N.nx + Math.round(x0 + (x1 - x0) * i / n)] < least - .01) return false; return true;
  }
  // a rise between neighbouring cells is fine on stairs (several small steps in a metre) but not at a ledge the walker
  // can't step onto (a slab edge on rising ground reads as a gentle slope in the cell heights): such edges are walked
  // once with the real mover (W.move, the player's radius and step) and the answer is cached per edge
  var _ep = new THREE.Vector3();
  function edgeOk(a, b, k) {
    var N = W.nav, dh = N.h[b] - N.h[a]; if (Math.abs(dh) <= 0.3 || !(N.boxy[a] || N.boxy[b])) return true;   // (bare hillside: the mover climbs whatever the grid allows)
    var e = N.edge[a * 8 + k]; if (e) return e === 1;
    var pa = cellPt(a), pb = cellPt(b), p = _ep.set(pa.x, pa.y, pa.z), ok = false;
    for (var i = 0; i < 16; i++) {
      var dx = pb.x - p.x, dz = pb.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.12) { ok = Math.abs(p.y - pb.y) < 0.5; break; }
      var st = Math.min(d, 0.2); W.move(p, dx / d * st, dz / d * st, TUN.radius, 1.7);
      var g = W.ground(p.x, p.z, p.y + 0.05).y; if (p.y - g > 1.3) break; p.y = g;
    }
    N.edge[a * 8 + k] = ok ? 1 : 2;
    return ok;
  }
  // neighbouring cells connect if the rise between them is walkable, or if both are on the same flight of stairs (the
  // villa's cliff steps fall 1.3 m per metre, steeper than any lane, and the walker goes down them all the same)
  function riseOk(a, b) { var N = W.nav; return Math.abs(N.h[b] - N.h[a]) <= NAV_RISE || (N.ramp[a] !== 0 && N.ramp[a] === N.ramp[b]); }
  function cellPt(c) { var N = W.nav; return { x: N.x0 + ((c % N.nx) + 0.5) * N.cell, z: N.z0 + (((c / N.nx) | 0) + 0.5) * N.cell, y: N.h[c] }; }
  // can a walker go straight from cell a's centre to cell b's? The line is swept with the walker's width (every
  // cell under a 0.7-cell square at quarter-cell steps), so a shortcut never grazes a wall the cells only just clear
  function walkLine(a, b) {
    var N = W.nav, ax = a % N.nx + 0.5, az = ((a / N.nx) | 0) + 0.5, bx = b % N.nx + 0.5, bz = ((b / N.nx) | 0) + 0.5;
    var n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(bz - az)) * 4)), ph = N.h[a], R = 0.35;
    for (var i = 1; i <= n; i++) {
      var px = ax + (bx - ax) * i / n, pz = az + (bz - az) * i / n;
      for (var cz = Math.floor(pz - R); cz <= Math.floor(pz + R); cz++) for (var cx = Math.floor(px - R); cx <= Math.floor(px + R); cx++) {
        if (cx < 0 || cz < 0 || cx >= N.nx || cz >= N.nz) return false;
        var c = cz * N.nx + cx;
        if (!N.ok[c] || Math.abs(N.h[c] - ph) > 0.45) return false;   // (height changes keep their waypoints: stairs and ledges are checked edge by edge)
      }
      ph = N.h[Math.floor(pz) * N.nx + Math.floor(px)];
    }
    return true;
  }

  // ------------------------------------------------------------------ cover points for the AI
  // Along every side of each cover box, every ~1.3 m: a point just outside the face, the direction it protects from
  // (into the box), its height class (low: crouch behind, high: stand) and whether it is at an edge (can peek round).
  W.buildCover = function () {
    W.coverPts = []; W.coverGrid = {};
    W.boxes.forEach(function (b) {
      if (!b.cover) return;
      var faces = [[1, 0, b.hz], [-1, 0, b.hz], [0, 1, b.hx], [0, -1, b.hx]];
      faces.forEach(function (f) {
        var half = f[2], n = Math.max(1, Math.floor(half * 2 / 1.3)), off = (f[0] ? b.hx : b.hz) + 0.45;
        for (var i = 0; i <= n; i++) {
          var u = -half + (half * 2) * (n ? i / n : 0.5);
          var lx = f[0] ? f[0] * off : u, lz = f[1] ? f[1] * off : u;
          var w = toWorldDir(b, lx, lz, { x: 0, z: 0 }), nd = toWorldDir(b, -f[0], -f[1], { x: 0, z: 0 });
          var x = b.x + w.x, z = b.z + w.z;
          if (!W.navOk(x, z)) continue;
          var gy = W.nav.h[W.navCell(x, z)];
          var hgt = b.y1 - gy;
          if (hgt < 0.85) continue;
          if (W.blocked(x, gy + 0.1, z, TUN.radius, 1.5)) continue;   // a bollard, post or crate stands on the spot
          var p = { x: x, z: z, y: gy, dx: nd.x, dz: nd.z, low: hgt < 1.5, edge: i === 0 || i === n, box: b, taken: null };
          W.coverPts.push(p);
          var k = Math.floor(x / 16) + ',' + Math.floor(z / 16); (W.coverGrid[k] = W.coverGrid[k] || []).push(p);
        }
      });
    });
  };
  W.coverNear = function (x, z, r, out) {
    out = out || []; out.length = 0;
    var g0 = Math.floor((x - r) / 16), g1 = Math.floor((x + r) / 16), h0 = Math.floor((z - r) / 16), h1 = Math.floor((z + r) / 16);
    for (var gx = g0; gx <= g1; gx++) for (var gz = h0; gz <= h1; gz++) {
      var l = W.coverGrid[gx + ',' + gz]; if (!l) continue;
      for (var i = 0; i < l.length; i++) { var p = l[i], dx = p.x - x, dz = p.z - z; if (dx * dx + dz * dz < r * r) out.push(p); }
    }
    return out;
  };

  // ------------------------------------------------------------------ indoor zones (reverb, light) and named areas
  W.addZone = function (z) { W.zones.push(z); return z; };   // {x0,z0,x1,z1,y0,y1, indoor:true, name}
  W.indoor = function (x, y, z) {
    for (var i = 0; i < W.zones.length; i++) { var q = W.zones[i]; if (q.indoor && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && y > q.y0 && y < q.y1) return q; }
    return null;
  };

  // ------------------------------------------------------------------ caves: one storey of tunnel
  // W.cave = { x0, z0, cell, nx, nz, d: metres to the nearest wall (negative in the rock), c: ceiling height }; the floor is W.hf
  function grid(a, c, x, z) {
    var fx = M.clamp((x - c.x0) / c.cell, 0, c.nx - 1.001), fz = M.clamp((z - c.z0) / c.cell, 0, c.nz - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * c.nx + i;
    return (a[k] + (a[k + 1] - a[k]) * u) * (1 - v) + (a[k + c.nx] + (a[k + c.nx + 1] - a[k + c.nx]) * u) * v;
  }
  W.caveD = function (x, z) { return W.cave ? grid(W.cave.d, W.cave, x, z) : 99; };
  W.ceiling = function (x, z) { return W.cave ? grid(W.cave.c, W.cave, x, z) : 1e9; };
  function caveSlide(p, r) {
    var hit = false;
    for (var k = 0; k < 3; k++) {
      var d = W.caveD(p.x, p.z); if (d >= r) break;
      var e = 0.2, gx = W.caveD(p.x + e, p.z) - W.caveD(p.x - e, p.z), gz = W.caveD(p.x, p.z + e) - W.caveD(p.x, p.z - e), l = Math.hypot(gx, gz) || 1e-6;
      p.x += gx / l * (r - d); p.z += gz / l * (r - d); W.lastHit.box = null; W.lastHit.nx = gx / l; W.lastHit.nz = gz / l; W.lastHit.top = 99; hit = true;
    }
    return hit;
  }
  var _ch = { t: 0, nx: 0, ny: 0, nz: 0 };
  // into: so many metres it may go on in the rock of a wall (the eye's way back in a tall hall: rock is only seen from inside). Not out into the next tunnel, though: there the way to the wall grows longer again
  function caveRay(ox, oy, oz, dx, dy, dz, maxT, into) {
    var t = 0, hl = Math.hypot(dx, dz), h = _ch, deep = 0;
    for (var k = 0; k < 140 && t < maxT; k++) {
      var x = ox + dx * t, y = oy + dy * t, z = oz + dz * t, d = W.caveD(x, z), f = y - W.terrainH(x, z), c = into && d < .3 ? 99 : W.ceiling(x, z) - y, m; if (d < 0 && into) { if (d > deep + .1) into = -d; else deep = Math.min(deep, d); } d += into; m = Math.min(d, f, c);
      if (m < 0.02) {
        if (t <= 0.001) return null;
        h.t = t; h.nx = h.ny = h.nz = 0; if (m === f) h.ny = 1; else if (m === c) h.ny = -1; else { var gx = W.caveD(x + 0.2, z) - W.caveD(x - 0.2, z), gz = W.caveD(x, z + 0.2) - W.caveD(x, z - 0.2), l = Math.hypot(gx, gz) || 1; h.nx = gx / l; h.nz = gz / l; } return h;
      }
      // the walls close at the ray's speed over the ground, the floor and ceiling at its climb (slopes: taken a little short)
      var s = hl > 1e-5 ? d / hl : 1e9; if (dy < -1e-5) s = Math.min(s, f / (-dy + 0.35 * hl)); else if (dy > 1e-5) s = Math.min(s, c / (dy + 0.5 * hl)); else s = Math.min(s, Math.min(f, c) / (0.35 * hl + 1e-5));
      t += Math.max(0.05, s * 0.95);
    }
    return null;
  }

  // ------------------------------------------------------------------ solid shapes as distance grids (sea stacks, arches, hulls)
  // { x0, y0, z0, cell, nx, ny, nz, d: Int8Array, k: metres per unit, yaw, cx, cz (centre it turns about) }
  W.addVol = function (v) { v.c = Math.cos(v.yaw || 0); v.s = Math.sin(v.yaw || 0); v.r = Math.hypot(v.nx, v.nz) * v.cell / 2 + 2; W.vols.push(v); return v; };
  function volAt(v, x, y, z) {
    if (v.yaw) { var ax = x - v.cx, az = z - v.cz; x = v.cx + ax * v.c - az * v.s; z = v.cz + ax * v.s + az * v.c; }
    var fx = (x - v.x0) / v.cell, fy = (y - v.y0) / v.cell, fz = (z - v.z0) / v.cell; if (fx < 0 || fy < 0 || fz < 0 || fx >= v.nx - 1 || fy >= v.ny - 1 || fz >= v.nz - 1) return 1e3;
    var i = fx | 0, j = fy | 0, k = fz | 0, a = fx - i, b = fy - j, c = fz - k, d = v.d, sx = 1, sy = v.nx, sz = v.nx * v.ny, o = k * sz + j * sy + i;
    var p = d[o] + (d[o + sx] - d[o]) * a, q = d[o + sy] + (d[o + sy + sx] - d[o + sy]) * a, r = d[o + sz] + (d[o + sz + sx] - d[o + sz]) * a, s = d[o + sz + sy] + (d[o + sz + sy + sx] - d[o + sz + sy]) * a;
    return ((p + (q - p) * b) * (1 - c) + (r + (s - r) * b) * c) * v.k;
  }
  W.volD = function (x, y, z) { var m = 1e3; for (var i = 0; i < W.vols.length; i++) { var v = W.vols[i], dx = x - v.cx, dz = z - v.cz; if (dx * dx + dz * dz > v.r * v.r) continue; var d = volAt(v, x, y, z); if (d < m) m = d; } return m; };
  W.volN = function (x, y, z, out) { var e = 0.7; out.x = W.volD(x + e, y, z) - W.volD(x - e, y, z); out.y = W.volD(x, y + e, z) - W.volD(x, y - e, z); out.z = W.volD(x, y, z + e) - W.volD(x, y, z - e); var l = Math.hypot(out.x, out.y, out.z) || 1; if (l > 100) { out.x = 0; out.y = 1; out.z = 0; } else { out.x /= l; out.y /= l; out.z /= l; } return out; };
  var _vh = { t: 0, nx: 0, ny: 0, nz: 0 }, _vn = { x: 0, y: 0, z: 0 };
  function volRay(ox, oy, oz, dx, dy, dz, maxT) {
    var best = maxT, hit = false;
    for (var i = 0; i < W.vols.length; i++) {
      var v = W.vols[i], px = v.cx - ox, pz = v.cz - oz, hl2 = dx * dx + dz * dz, tc = hl2 > 1e-8 ? (px * dx + pz * dz) / hl2 : 0, qx = px - dx * tc, qz = pz - dz * tc, m2 = v.r * v.r - qx * qx - qz * qz; if (m2 <= 0) continue;
      var half = hl2 > 1e-8 ? Math.sqrt(m2 / hl2) : 1e6, t = Math.max(0, tc - half), end = Math.min(best, tc + half);
      for (var k = 0; k < 120 && t < end; k++) { var d = volAt(v, ox + dx * t, oy + dy * t, oz + dz * t); if (d > 900) { t += v.cell * 1.5; continue; } if (d < 0.05) { if (t > 0.01) { best = t; hit = true; } break; } t += Math.max(0.15, d * 0.85); }
    }
    if (!hit) return null; W.volN(ox + dx * best, oy + dy * best, oz + dz * best, _vn); _vh.t = best; _vh.nx = _vn.x; _vh.ny = _vn.y; _vh.nz = _vn.z; return _vh;
  }

  // ------------------------------------------------------------------ a body in the air
  // W.touch(p, r, out): pushes the ball at p (radius r) out of everything solid; out = { n: how many contacts, x, y, z: the
  // direction it was pushed, box, mat, depth }. Used with a few short steps a frame, so nothing fast goes through a wall.
  var _tb = [], _tn = new THREE.Vector3(); _tb._raw = true;
  W.touch = function (p, r, out) {
    out.n = 0; out.x = out.y = out.z = 0; out.box = null; out.mat = null; out.depth = 0;
    function push(nx, ny, nz, d, box, mat) { p.x += nx * d; p.y += ny * d; p.z += nz * d; out.x += nx * d; out.y += ny * d; out.z += nz * d; out.n++; if (d > out.depth) { out.depth = d; out.box = box; out.mat = mat; } }
    for (var it = 0; it < 2; it++) {
      var l = W.near(p.x, p.z, r + 0.2, _tb), ln = W.nearN, any = false;
      for (var i = 0; i < ln; i++) {
        var b = l[i]; if (b.nocol || b.soft) continue; if (p.y - r > b.y1 || p.y + r < b.y0) continue;
        toLocal(b, p.x, p.z, _l); var cx = M.clamp(_l.x, -b.hx, b.hx), cz = M.clamp(_l.z, -b.hz, b.hz), top = topAt(b, cz), cy = M.clamp(p.y, b.y0, top), ex = _l.x - cx, ey = p.y - cy, ez = _l.z - cz, d2 = ex * ex + ey * ey + ez * ez; if (d2 >= r * r) continue;
        any = true; var w;
        if (d2 > 1e-8) { var d = Math.sqrt(d2); w = toWorldDir(b, ex / d, ez / d, _w); push(w.x, ey / d, w.z, r - d, b, b.mat); }
        else { var px = b.hx - Math.abs(_l.x), pz = b.hz - Math.abs(_l.z), py = top - p.y, pb = p.y - b.y0, m = Math.min(px, pz, py, pb); if (m === py) push(0, 1, 0, py + r, b, b.mat); else if (m === pb) push(0, -1, 0, pb + r, b, b.mat); else if (m === px) { w = toWorldDir(b, Math.sign(_l.x) || 1, 0, _w); push(w.x, 0, w.z, px + r, b, b.mat); } else { w = toWorldDir(b, 0, Math.sign(_l.z) || 1, _w); push(w.x, 0, w.z, pz + r, b, b.mat); } }
      }
      if (W.vols.length) { var vd = W.volD(p.x, p.y, p.z); if (vd < r) { W.volN(p.x, p.y, p.z, _vn); push(_vn.x, _vn.y, _vn.z, r - vd, null, 'stone'); any = true; } }
      if (W.cave) {
        var cd = W.caveD(p.x, p.z); if (cd < r) { var q = { x: p.x, z: p.z }; caveSlide(q, r); push(q.x - p.x ? (q.x - p.x) / (Math.hypot(q.x - p.x, q.z - p.z) || 1) : 0, 0, (q.z - p.z) / (Math.hypot(q.x - p.x, q.z - p.z) || 1), Math.hypot(q.x - p.x, q.z - p.z), null, 'stone'); any = true; }
        var cl = W.ceiling(p.x, p.z) - p.y; if (cl < r) { push(0, -1, 0, r - cl, null, 'stone'); any = true; }
      }
      var th = W.terrainH(p.x, p.z), g = p.y - th;
      if (g < r * 1.6) { W.terrainN(p.x, p.z, _tn); var td = g * _tn.y; if (td < r) { push(_tn.x, _tn.y, _tn.z, r - td, null, W.surfaceMat ? W.surfaceMat(p.x, p.z) : 'dirt'); any = true; } }
      if (!any) break;
    }
    if (W.bounds) { p.x = M.clamp(p.x, W.bounds.x0 + 4, W.bounds.x1 - 4); p.z = M.clamp(p.z, W.bounds.z0 + 4, W.bounds.z1 - 4); }
    var L = Math.hypot(out.x, out.y, out.z); if (L > 1e-9) { out.x /= L; out.y /= L; out.z /= L; } return out;
  };
  // the height of whatever is under a point: roof, quay, rock or (told apart by .water) the sea
  var _fg = {};
  W.floor = function (x, y, z, out) { out = out || _fg; W.ground(x, z, y, 0.3, out); if (W.vols.length && y > out.y + 1) { var h = volRay(x, y + 0.2, z, 0, -1, 0, y - out.y); if (h) { out.y = y + 0.2 - h.t; out.box = null; out.mat = 'stone'; } } var s = SR.Water && SR.Water.on ? SR.Water.height(x, z) : -1e9; out.water = out.y < s; if (out.water) { out.y = s; out.mat = 'water'; } return out; };
})();
