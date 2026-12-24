/*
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
  var M = RP.M, TUN = RP.TUNING;
  var W = RP.W = {};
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
    W.boxes = []; W.bounds = bounds;   // {x0, z0, x1, z1}
    GX0 = Math.floor(bounds.x0 / CELL) - 2; GZ0 = Math.floor(bounds.z0 / CELL) - 2;
    GW = Math.ceil(bounds.x1 / CELL) + 2 - GX0; GH = Math.ceil(bounds.z1 / CELL) + 2 - GZ0;
    GRID = new Array(GW * GH);
    // W.grid['gx,gz'] still reads and writes a cell's list (vehicles move their box through it this way)
    W.grid = new Proxy({}, {
      get: function (t, k) { var i = keyIdx(k); return i < 0 ? undefined : GRID[i]; },
      set: function (t, k, v) { var i = keyIdx(k); if (i >= 0) GRID[i] = v; return true; }
    });
    W.hf = null; W.coverPts = []; W.coverGrid = {}; W.nav = null; W.water = -1e9; W.zones = [];
    W._q = 0;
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
    out.y = best; out.box = bb; out.water = best < W.water;
    if (out instanceof GroundHit) { out._x = x; out._z = z; out._m = null; }
    else out.mat = bb ? bb.mat : (W.surfaceMat ? W.surfaceMat(x, z) : 'dirt');
    return out;
  };
  // The ground under a foot or a wheel at height y: W.ground, but a crack between two floors that a foot spans is stepped
  // over (a flight that began 5 cm short of its square let guards, and you, drop into the hollow under the steps)
  var SPANS = [[0.13, 0], [0, 0.13], [0.09, 0.09], [0.09, -0.09]];
  W.tread = function (x, z, y, up, step, out) {
    var g = W.ground(x, z, y + up, step, out); if (y - g.y < 0.45) return g;
    for (var i = 0; i < 4; i++) {
      var dx = SPANS[i][0], dz = SPANS[i][1];
      if (y - W.ground(x + dx, z + dz, y + up, step).y < 0.45 && y - W.ground(x - dx, z - dz, y + up, step).y < 0.45) return W.ground(x + dx, z + dz, y + up, step, out);
    }
    return g;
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

  // the last w metres before the map ends: out.k = how far into them a point is (0 none, 1 at the very edge), (out.x, out.z) = the way back
  W.edge = function (x, z, w, out) {
    var B = W.bounds, ex = Math.max(0, B.x0 + w - x) - Math.max(0, x - B.x1 + w), ez = Math.max(0, B.z0 + w - z) - Math.max(0, z - B.z1 + w), l = Math.hypot(ex, ez);
    out.k = Math.min(1, l / w); out.x = l ? ex / l : 0; out.z = l ? ez / l : 0; return out;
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
    if (W.terrainH(x, z) > y + 0.3) return true;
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
    var tt0 = 0, prevT = 0, hitT = -1;
    while (tt0 < bt) {
      var yy = oy + dy * tt0, hh = W.terrainH(ox + dx * tt0, oz + dz * tt0);
      if (yy < hh) { hitT = tt0; break; }
      prevT = tt0; tt0 += Math.max(0.4, (yy - hh) * 0.6);
    }
    var res = _res[_ri = (_ri + 1) & 63];
    if (hitT >= 0) {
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
  // (64 results in turn: whoever holds one may cast more rays before they are done with it. With a single one, a round that struck
  // a car was forgotten whenever its own dust or sound looked for the sun or a wall in between)
  var _res = [], _ri = 0; for (var _r = 0; _r < 64; _r++) _res.push({});
  // clear line between two points (sight lines)
  W.los = function (ax, ay, az, bx, by, bz) {
    var dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (L < 0.01) return true;
    var h = W.ray(ax, ay, az, dx / L, dy / L, dz / L, L - 0.05, { noWater: true, skip: skipSoft });
    return !h;
  };
  function skipSoft(b) { return b.see; }   // see-through boxes (railings, foliage) don't block sight

  // ------------------------------------------------------------------ navigation grid (1 m cells) + A*
  var NAV_RISE = 0.72;   // m between neighbouring cells that can still be walked: stepped lanes and stairs climb about 0.6 per metre
  W.buildNav = function (cell) {
    cell = cell || 1;
    var B = W.bounds, nx = Math.ceil((B.x1 - B.x0) / cell), nz = Math.ceil((B.z1 - B.z0) / cell);
    var h = new Float32Array(nx * nz), ok = new Uint8Array(nx * nz), boxy = new Uint8Array(nx * nz), ramp = new Int32Array(nx * nz);
    for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
      var x = B.x0 + (i + 0.5) * cell, z = B.z0 + (j + 0.5) * cell;
      var th = W.terrainH(x, z), g = th, wall = false;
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
          // a paved floor laid over a hollow is stood on too, when there is no room for a person under it (the inner end of the
          // Porta della Marina read as a wall, so nobody could be sent through the gate)
          // (a hedge is never a floor: where a bank rises to its top a guard's way led over it, and he walked against it)
          if (inside && top > g && b.kind !== 'hedge' && (top <= g + 0.45 || b.deck || b.kind === 'floor' && b.y0 < g + 1.7)) { g = top; ramp[j * nx + i] = b.ramp ? b.id + 1 : 0; }
        }
      }
      for (k = 0; k < ln; k++) {
        b = l[k]; if (b.nocol) continue;
        toLocal(b, x, z, _l);
        // 0.3 m clearance round walls; across a thin wall, half a cell, so a wall that runs along a cell boundary
        // (both cell centres 0.5 m from it) still blocks (a balustrade on a whole-metre line used to be invisible)
        if (Math.abs(_l.x) > b.hx + (b.hx < 0.5 ? cell * 0.5 : 0.3) || Math.abs(_l.z) > b.hz + (b.hz < 0.5 ? cell * 0.5 : 0.3)) continue;
        top = topAt(b, M.clamp(_l.z, -b.hz, b.hz));
        if (top > g + (b.kind === 'hedge' ? 0.1 : 0.45) && b.y0 < g + 1.7) { wall = true; break; }
      }
      h[j * nx + i] = g;
      ok[j * nx + i] = wall || g < W.water + 0.05 ? 0 : 1;
    }
    // cells at the brink of a drop: ways keep off them where there is room beside (along the open side of a flight a man who strayed
    // a hand's breadth was down in the gap beside it, and stayed there)
    var rim = new Uint8Array(nx * nz);
    for (j = 1; j < nz - 1; j++) for (i = 1; i < nx - 1; i++) {
      var q = j * nx + i; if (!boxy[q] || !ok[q]) continue;
      for (k = 0; k < 8; k++) { var u = q + [1, -1, nx, -nx, nx + 1, 1 - nx, nx - 1, -nx - 1][k]; if (h[u] < h[q] - 0.5 && !(ramp[u] && ramp[u] === ramp[q])) { rim[q] = 1; break; } }
    }
    W.nav = { cell: cell, nx: nx, nz: nz, h: h, ok: ok, x0: B.x0, z0: B.z0, edge: new Uint8Array(nx * nz * 8), boxy: boxy, ramp: ramp, rim: rim };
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
  W.navSnap = function (x, z, maxR, y, strict) {
    var N = W.nav, c = W.navCell(x, z);
    if (c >= 0 && N.ok[c]) return c;
    var ci = Math.floor((x - N.x0) / N.cell), cj = Math.floor((z - N.z0) / N.cell);
    for (var r = 1; r <= (maxR || 6); r++) for (var dj = -r; dj <= r; dj++) for (var di = -r; di <= r; di++) {
      if (Math.abs(di) !== r && Math.abs(dj) !== r) continue;
      var i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= N.nx || j >= N.nz) continue;
      if (N.ok[j * N.nx + i] && (y == null || reachable(x, z, y, j * N.nx + i))) return j * N.nx + i;
    }
    return y == null || strict ? -1 : W.navSnap(x, z, maxR);
  };
  // Where someone can stand at x, z although its cell doesn't count as walkable (close beside a hedge, a wall or a
  // planter, which is exactly where cover is): the height there and the walkable cell a straight step away, or null
  W.standAt = function (x, z) {
    var N = W.nav, c = W.navSnap(x, z, 2); if (c < 0) return null;
    var y = W.ground(x, z, N.h[c] + 0.6, 0.7).y; if (!(Math.abs(y - N.h[c]) < 0.5) || W.blocked(x, y + 0.1, z, TUN.radius, 1.5)) return null;
    c = W.navSnap(x, z, 2, y, true); return c < 0 ? null : { y: y, cell: c };
  };
  // A* on the grid; returns [{x,z,y}, ...] smoothed with line-of-walk checks, or null
  var heap = [], gScore = null, came = null, closedS = null, stampA = 0;
  W.path = function (ax, az, bx, bz, maxNodes, ay) {
    var N = W.nav; if (!N) return null;
    var s = W.navSnap(ax, az, 4, ay), g = W.navCell(bx, bz), end = null;
    if (g < 0 || !N.ok[g]) { end = W.standAt(bx, bz); g = end ? end.cell : W.navSnap(bx, bz, 8); }
    if (s < 0 || g < 0) return null;
    var n = N.nx * N.nz; markCars();
    if (!gScore || gScore.length !== n) { gScore = new Float32Array(n); came = new Int32Array(n); closedS = new Uint32Array(n); }
    stampA++;
    var gx = g % N.nx, gz = (g / N.nx) | 0;
    heap.length = 0;
    function hfun(c) { var x = c % N.nx, z = (c / N.nx) | 0, dx = Math.abs(x - gx), dz = Math.abs(z - gz); return (dx + dz) + (1.414 - 2) * Math.min(dx, dz); }
    function push(c, f) { heap.push([f, c]); var i = heap.length - 1; while (i > 0) { var p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; var t = heap[p]; heap[p] = heap[i]; heap[i] = t; i = p; } }
    function pop() { var top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; var i = 0; for (;;) { var l = 2 * i + 1, r = l + 1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; var t = heap[m]; heap[m] = heap[i]; heap[i] = t; i = m; } } return top; }
    var visit = new Map();
    gScore[s] = 0; visit.set(s, stampA); came[s] = -1; push(s, hfun(s));
    var expanded = 0, found = false, max = maxNodes || 9000;
    var DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1], DC = [1, 1, 1, 1, 1.414, 1.414, 1.414, 1.414];
    while (heap.length && expanded < max) {
      var cur = pop()[1];
      if (closedS[cur] === stampA) continue;
      closedS[cur] = stampA; expanded++;
      if (cur === g) { found = true; break; }
      var cx = cur % N.nx, cz = (cur / N.nx) | 0, ch = N.h[cur];
      for (var k = 0; k < 8; k++) {
        var x = cx + DX[k], z = cz + DZ[k]; if (x < 0 || z < 0 || x >= N.nx || z >= N.nz) continue;
        var nc = z * N.nx + x; if (!N.ok[nc] || closedS[nc] === stampA || busy[nc] === busyK && nc !== g) continue;
        if (!riseOk(cur, nc) || k >= 4 && (!N.ok[cz * N.nx + x] || !N.ok[z * N.nx + cx]) || !slantOk(cur, nc, k)) continue;   // no corner cutting
        var ng = gScore[cur] + DC[k] + Math.max(0, N.h[nc] - ch) * 0.5 + N.rim[nc] * 0.4;
        if (visit.get(nc) === stampA && ng >= gScore[nc]) continue;
        visit.set(nc, stampA); gScore[nc] = ng; came[nc] = cur; push(nc, ng + hfun(nc) * 1.05);
      }
    }
    if (!found) return null;
    var cells = []; for (var c = g; c !== -1; c = came[c]) cells.push(c);
    cells.reverse();
    // string pulling: keep a cell only if the straight walk from the last kept one is blocked
    var out = [], last = 0;
    out.push(cellPt(cells[0]));
    for (var i = 2; i < cells.length; i++) {
      if (!walkLine(cells[last], cells[i])) { last = i - 1; out.push(cellPt(cells[last])); }
    }
    out.push(cellPt(cells[cells.length - 1]));
    if (end) out.push({ x: bx, z: bz, y: end.y });   // (from the middle of the last cell straight to the spot beside the wall)
    out.snapped = s !== W.navCell(ax, az);   // the walker's own cell was too near a wall: walk to out[0] first (it was skipped, and the walk from where they stood to out[1] could cut through the end of a balustrade)
    return out;
  };
  // a rise between neighbouring cells is fine on stairs (several small steps in a metre) but not at a ledge the walker
  // can't step onto (a slab edge on rising ground reads as a gentle slope in the cell heights): such edges are walked
  // once with the real mover (W.move, the player's radius and step) and the answer is cached per edge
  var _ep = new THREE.Vector3();
  function edgeOk(a, b, k) {
    var N = W.nav, dh = N.h[b] - N.h[a]; if (Math.abs(dh) <= 0.3 || !(N.boxy[a] || N.boxy[b])) return true;   // (bare hillside: the mover climbs whatever the grid allows)
    var e = N.edge[a * 8 + k] & 3; if (e) return e === 1;
    var ok = tryStep(a, b, 0, 0); N.edge[a * 8 + k] |= ok ? 1 : 2; return ok;
  }
  // one step from cell to cell, walked with the real mover ox, oz beside the cells' middles
  function tryStep(a, b, ox, oz) {
    var pa = cellPt(a), pb = cellPt(b), p = _ep.set(pa.x + ox, pa.y, pa.z + oz), tx = pb.x + ox, tz = pb.z + oz;
    for (var i = 0; i < 16; i++) {
      var dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d < 0.12) return Math.abs(p.y - pb.y) < 0.5;
      var st = Math.min(d, 0.2); W.move(p, dx / d * st, dz / d * st, TUN.radius, 1.7);
      var g = W.ground(p.x, p.z, p.y + 0.05).y; if (p.y - g > 1.3) return false; p.y = g;
    }
    return false;
  }
  // and slantwise only where the way straight on and the way sideways are open too: the corner between them may be the side of
  // a flight of steps, level with the ground at its foot and a wall a metre further up
  function stepOk(a, b, k) {
    if (!edgeOk(a, b, k)) return false; if (k < 4) return true;
    var s = a + WDX[k], t = a + WDZ[k] * W.nav.nx, ks = WDX[k] > 0 ? 0 : 1, kt = WDZ[k] > 0 ? 2 : 3; return edgeOk(a, s, ks) && edgeOk(s, b, kt) && edgeOk(a, t, kt) && edgeOk(t, b, ks);
  }
  // A slanting step past such a corner is still a way if it can be walked: down the middle and a little to either side of it
  // (the walker goes to the middle of both cells then, and cuts nothing: see walkLine and W.passed)
  function slantOk(a, b, k) {
    if (stepOk(a, b, k)) return true; if (k < 4 || !edgeOk(a, b, k)) return false;
    var N = W.nav, e = N.edge[a * 8 + k] & 12; if (e) return e === 4;
    var ox = WDZ[k] * 0.16, oz = -WDX[k] * 0.16, c = cellPt(a), ok = tryStep(a, b, 0, 0);
    for (var s = -1; s < 2 && ok; s += 2) if (!W.blocked(c.x + ox * s, c.y + 0.45, c.z + oz * s, TUN.radius, 1.2)) ok = tryStep(a, b, ox * s, oz * s);
    N.edge[a * 8 + k] |= ok ? 4 : 8; return ok;
  }
  // Cars standing about aren't in the grid (they come and go): the cells they stand on, marked afresh when somebody asks for a way
  // (a man sent past a parked car used to walk against its nose until he gave up)
  var busy = null, busyK = 0, busyT = -1;
  function markCars() {
    var N = W.nav, L = RP.Vehicles && RP.Vehicles.list; if (!busy || busy.length !== N.ok.length) busy = new Uint32Array(N.ok.length);
    if (RP.G && RP.G.time === busyT) return; busyT = RP.G ? RP.G.time : -1; busyK++; if (!L) return;
    for (var q = 0; q < L.length; q++) {
      var v = L[q], b = v.box, r; if (!b || b.off || v.ty.water || Math.abs(v.v) > 1.5) continue; r = Math.hypot(b.hx, b.hz) + 0.4;
      for (var j = Math.floor((b.z - r - N.z0) / N.cell); j <= (b.z + r - N.z0) / N.cell; j++) for (var i = Math.floor((b.x - r - N.x0) / N.cell); i <= (b.x + r - N.x0) / N.cell; i++) {
        if (i < 0 || j < 0 || i >= N.nx || j >= N.nz) continue; toLocal(b, N.x0 + (i + 0.5) * N.cell, N.z0 + (j + 0.5) * N.cell, _l); var c = j * N.nx + i;
        if (Math.abs(_l.x) < b.hx + 0.35 && Math.abs(_l.z) < b.hz + 0.35 && N.h[c] < b.y1 && N.h[c] > b.y0 - 1) busy[c] = busyK;
      }
    }
  }
  function dirOf(ei, ej) { return ej ? ei ? (ei > 0 ? ej > 0 ? 4 : 5 : ej > 0 ? 6 : 7) : ej > 0 ? 2 : 3 : ei > 0 ? 0 : 1; }   // (its place in WDX, WDZ)
  // Has a walker at p come near enough to point i of their way to make for the next one? Within r of it, once the way on is
  // open from where they are; else right on it (a corner cut too early led them past the foot of a flight and against its side)
  W.passed = function (p, way, i, r) {
    var N = W.nav, a = way[i], b = way[i + 1], d = Math.hypot(a.x - p.x, a.z - p.z); if (!b || d > r) return false; if (d < 0.14) return true;
    var c = W.navCell(p.x, p.z), e = W.navCell(b.x, b.z); if (c === e) return true; if (c < 0 || e < 0 || !N.ok[c] || !N.ok[e] || Math.abs(p.y - N.h[c]) > 0.3) return false;   // (in the cell, but on the ground beside the flight that fills it)
    var ei = e % N.nx - c % N.nx, ej = ((e / N.nx) | 0) - ((c / N.nx) | 0);
    return Math.abs(ei) < 2 && Math.abs(ej) < 2 ? riseOk(c, e) && stepOk(c, e, dirOf(ei, ej)) : walkLine(c, e);
  };
  // neighbouring cells connect if the rise between them is walkable, or if both are on the same flight of stairs (the
  // villa's cliff steps fall 1.3 m per metre, steeper than any lane, and the walker goes down them all the same)
  function riseOk(a, b) { var N = W.nav; return Math.abs(N.h[b] - N.h[a]) <= NAV_RISE || (N.ramp[a] !== 0 && N.ramp[a] === N.ramp[b]); }
  W.navPt = cellPt;   // (the middle of a cell that W.navSnap found)
  function cellPt(c) { var N = W.nav; return { x: N.x0 + ((c % N.nx) + 0.5) * N.cell, z: N.z0 + (((c / N.nx) | 0) + 0.5) * N.cell, y: N.h[c] }; }
  // can a walker go straight from cell a's centre to cell b's? The line is swept with the walker's width (every
  // cell under a 0.7-cell square at quarter-cell steps), so a shortcut never grazes a wall the cells only just clear
  function walkLine(a, b) {
    var N = W.nav, ax = a % N.nx + 0.5, az = ((a / N.nx) | 0) + 0.5, bx = b % N.nx + 0.5, bz = ((b / N.nx) | 0) + 0.5;
    var n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(bz - az)) * 4)), ph = N.h[a], R = 0.35, pc = a;
    for (var i = 1; i <= n; i++) {
      var px = ax + (bx - ax) * i / n, pz = az + (bz - az) * i / n, mc = Math.floor(pz) * N.nx + Math.floor(px);
      // (nor across an edge the search itself may not cross: a shortcut led guards against the side of a flight of steps, and there they stayed)
      if (mc !== pc) { var ei = mc % N.nx - pc % N.nx, ej = ((mc / N.nx) | 0) - ((pc / N.nx) | 0); if (!stepOk(pc, mc, dirOf(ei, ej))) return false; pc = mc; }
      for (var cz = Math.floor(pz - R); cz <= Math.floor(pz + R); cz++) for (var cx = Math.floor(px - R); cx <= Math.floor(px + R); cx++) {
        if (cx < 0 || cz < 0 || cx >= N.nx || cz >= N.nz) return false;
        var c = cz * N.nx + cx;
        if (!N.ok[c] || busy && busy[c] === busyK && c !== a && c !== b || Math.abs(N.h[c] - ph) > 0.45) return false;   // (height changes keep their waypoints: stairs and ledges are checked edge by edge)
      }
      ph = N.h[mc];
    }
    return true;
  }

  // ------------------------------------------------------------------ cover points for the AI
  // Along every side of each cover box, every ~1.3 m: a point just outside the face, the direction it protects from
  // (into the box), its height class (low: crouch behind, high: stand) and whether it is at an edge (can peek round).
  W.buildCover = function () { W.coverPts = []; W.coverGrid = {}; W.boxes.forEach(function (b) { if (b.cover) coverFor(b); }); };
  // the places round one box (W.coverFor: for one that came later, a car parked across the road; W.coverDrop: it is gone, or moved)
  W.coverFor = coverFor;
  W.coverDrop = function (b) {
    W.coverPts = W.coverPts.filter(function (p) { if (p.box !== b) return true; var k = Math.floor(p.x / 16) + ',' + Math.floor(p.z / 16), l = W.coverGrid[k], i = l ? l.indexOf(p) : -1; if (i >= 0) l.splice(i, 1); p.bad = 1e9; return false; });
  };
  // take one box out of the world
  W.dropBox = function (b) {
    b.off = true; for (var gx = Math.floor((b.x - b.r) / CELL); gx <= Math.floor((b.x + b.r) / CELL); gx++) for (var gz = Math.floor((b.z - b.r) / CELL); gz <= Math.floor((b.z + b.r) / CELL); gz++) { var l = W.grid[gx + ',' + gz], i = l ? l.indexOf(b) : -1; if (i >= 0) l.splice(i, 1); }
    var n = W.boxes.indexOf(b); if (n >= 0) W.boxes.splice(n, 1);
  };
  function coverFor(b) {
      var faces = [[1, 0, b.hz], [-1, 0, b.hz], [0, 1, b.hx], [0, -1, b.hx]];
      faces.forEach(function (f) {
        var half = f[2], n = Math.max(1, Math.floor(half * 2 / 1.3)), off = (f[0] ? b.hx : b.hz) + 0.45;
        for (var i = 0; i <= n; i++) {
          var u = -half + (half * 2) * (n ? i / n : 0.5);
          var lx = f[0] ? f[0] * off : u, lz = f[1] ? f[1] * off : u;
          var w = toWorldDir(b, lx, lz, { x: 0, z: 0 }), nd = toWorldDir(b, -f[0], -f[1], { x: 0, z: 0 });
          var x = b.x + w.x, z = b.z + w.z;
          var gy, st = null; if (W.navOk(x, z)) gy = W.nav.h[W.navCell(x, z)]; else { st = W.standAt(x, z); if (!st) continue; gy = st.y; }
          var hgt = (b.ramp ? W.topAt(b, M.clamp(lz, -b.hz, b.hz)) : b.y1) - gy;
          if (hgt < 0.85) continue;
          if (W.blocked(x, gy + 0.1, z, TUN.radius, 1.5)) continue;   // a bollard, post or crate stands on the spot
          var p = { x: x, z: z, y: gy, dx: nd.x, dz: nd.z, low: hgt < 1.5, edge: i === 0 || i === n, box: b, taken: null };
          W.coverPts.push(p);
          var k = Math.floor(x / 16) + ',' + Math.floor(z / 16); (W.coverGrid[k] = W.coverGrid[k] || []).push(p);
        }
      });
  }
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
})();
