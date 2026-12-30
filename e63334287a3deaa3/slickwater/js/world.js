/*
 * The gameplay world: collision boxes, the ground, character movement against walls, ray casts (bullets, sight lines), a
 * navigation grid with A* round the player, and cover points for the AI. In the city, js/city/collide.js supplies the ground
 * (W.base), the roofs (W.roofAt) and the boxes of the walls near the player; everybody adds and drops boxes of their own.
 *
 *   W.addBox(b) → b · W.drop(b or list) · W.shift(b, x, z, yaw, y0, y1) moves one      W.near(x, z, r, out)      W.blocked(x, y, z, r, height)
 *   W.ground(x, z, yFrom, step) → { y, box, mat, water }: the highest thing to stand on that is not more than a step above yFrom
 *   W.move(p, dx, dz, r, height, step)       a body with its feet at p.y slides along walls; W.lastHit says what it touched
 *   W.ray(ox, oy, oz, dx, dy, dz, max, { skip(box), noWater }) → { t, x, y, z, nx, ny, nz, mat, box, terrain, water } or null
 *   W.los(ax, ay, az, bx, by, bz)            a clear line between two points
 *   W.navFocus(x, z)                         keep the paths ready round here (160 m across); W.path(ax, az, bx, bz) inside it
 *   W.coverNear(x, z, r)                     places to take cover, from boxes with cover: true (all sides) or 'ends' (its two ends)
 *
 * Everything here comes from map data, never from what was rendered, so a lower quality preset can't change where
 * you can walk, what stops a bullet or where a guard takes cover.
 *
 * Box: { x, z, y0, y1, hx, hz, yaw, mat, cover, kind, ramp }  (centre x/z, bottom y0, top y1, half sizes in its own frame)
 *   prof: [z, h, z, h, …] a top with a profile along local z, back to front, h above y0 (a car: boot, roof, bonnet).
 *   ramp: [topAtBack, topAtFront] makes the top slope along the box's local z (stairs, ramps): y1 is then the max.
 *   mat: 'stone' | 'plaster' | 'metal' | 'wood' | 'glass' | 'dirt' | 'water' | 'car' | 'cloth' (impact effects + sound)
 *   cover: true to make AI cover points along its sides. kind: free text ('house', 'wall', 'crate', ...).
 *   deck: true for a bridge or pier deck: the navigation grid stands on it even where the ground is far below.
 *   see: true for things sight lines pass (railings, foliage). nocol: true for boxes that only stop bullets.
 *   face: true for a thin wall with a building behind it: whoever gets into it is pushed out on its street side (local -z).
 */
(function () {
  'use strict';
  var M = RP.M, TUN = RP.TUNING;
  var W = RP.W = {};
  var CELL = 8;   // m, broad-phase grid

  // The broad phase: 8 m cells, 32 by 32 of them to a block of 256 m (a tile of the city), blocks made when something stands in
  // them. A lookup is two array reads, and an empty part of the city costs nothing.
  var BLK = new Array(4096), empty = [];   // (empty: the lists of cells nothing stands in any more, for the next cell that needs one. Left where they were they became a hundred thousand on a tour of the city)
  function block(gx, gz) { var i = gx >> 5, j = gz >> 5; return i < -24 || i > 39 || j < -32 || j > 31 ? -1 : (j + 32) * 64 + i + 24; }
  function cellList(gx, gz) { var k = block(gx, gz), b = k < 0 ? undefined : BLK[k]; return b ? b[((gz & 31) << 5) | (gx & 31)] : undefined; }
  function cellMake(gx, gz) { var k = block(gx, gz); if (k < 0) return null; var b = BLK[k] || (BLK[k] = new Array(1024).fill(undefined)), i = ((gz & 31) << 5) | (gx & 31); return b[i] || (b[i] = empty.pop() || []); }
  W.reset = function (bounds) {
    W.boxes = []; W.bounds = bounds;   // {x0, z0, x1, z1}
    BLK = new Array(4096);
    W.hf = null; W.nav = null; W.water = -1e9; W.zones = [];
    W.base = null; W.roofAt = null; W.fine = null; W.surfaceMat = null;
    W._q = 0;
  };
  // set by collide.js: W.base(x, z) the height of the bare ground, W.roofAt(x, z) of the roof over it (0: open), W.fine(x, z)
  // whether the walls there are in as boxes (further away a ray stops at the roofs' height picture instead)
  var UID = 0, ROOF = { mat: 'stone', roof: true, hx: 0, hz: 0, yaw: 0, c: 1, s: 0, x: 0, z: 0, y0: 0, y1: 0 };

  // ------------------------------------------------------------------ boxes
  W.addBox = function (b) {
    b.c = Math.cos(b.yaw || 0); b.s = Math.sin(b.yaw || 0); b.yaw = b.yaw || 0;
    b.mat = b.mat || 'stone'; b.off = false; b.uid = ++UID;
    b.id = W.boxes.length;
    b.r = Math.sqrt(b.hx * b.hx + b.hz * b.hz);   // how far it reaches from its middle on the ground
    W.boxes.push(b); put(b);
    return b;
  };
  // which cells a box stands in: those its own rectangle comes within a metre and a half of (a long wall at an angle isn't in every cell its circle touches)
  function put(b) {
    var ax = Math.abs(b.c) * b.hx + Math.abs(b.s) * b.hz, az = Math.abs(b.s) * b.hx + Math.abs(b.c) * b.hz;
    var gx0 = Math.floor((b.x - ax) / CELL), gx1 = Math.floor((b.x + ax) / CELL), gz0 = Math.floor((b.z - az) / CELL), gz1 = Math.floor((b.z + az) / CELL), many = (gx1 - gx0) * (gz1 - gz0) > 2, H = CELL / 2, l;
    b._gx0 = gx0; b._gx1 = gx1; b._gz0 = gz0; b._gz1 = gz1;
    for (var gx = gx0; gx <= gx1; gx++) for (var gz = gz0; gz <= gz1; gz++) {
      if (many) { var dx = (gx + 0.5) * CELL - b.x, dz = (gz + 0.5) * CELL - b.z, e = H * (Math.abs(b.c) + Math.abs(b.s)); if (Math.abs(dx * b.c - dz * b.s) > b.hx + e || Math.abs(dx * b.s + dz * b.c) > b.hz + e) continue; }
      if ((l = cellMake(gx, gz))) l.push(b);
    }
  }
  function lift(b) {
    for (var gx = b._gx0; gx <= b._gx1; gx++) for (var gz = b._gz0; gz <= b._gz1; gz++) { var l = cellList(gx, gz), i = l ? l.indexOf(b) : -1; if (i >= 0) { l[i] = l[l.length - 1]; l.pop(); if (!l.length) { BLK[block(gx, gz)][((gz & 31) << 5) | (gx & 31)] = undefined; if (empty.length < 500) empty.push(l); } } }
  }
  // (the old way to move a box: W.grid['gx,gz'] reads and writes a cell's list. New code: W.shift)
  W.grid = new Proxy({}, {
    get: function (t, k) { var c = String(k).split(','); return c.length === 2 ? cellList(+c[0], +c[1]) : undefined; },
    set: function (t, k, v) { var c = String(k).split(','), l = cellMake(+c[0], +c[1]); if (l && l !== v) { l.length = 0; for (var i = 0; i < v.length; i++) l.push(v[i]); } return true; }
  });
  // take a box (or a list of them) away again
  W.drop = function (b) {
    if (Array.isArray(b)) { for (var q = 0; q < b.length; q++) W.drop(b[q]); return; }
    if (!b || W.boxes[b.id] !== b) return;
    b.off = true; lift(b); var e = W.boxes.pop(); if (e !== b) { W.boxes[b.id] = e; e.id = b.id; }
  };
  // move a box that is in the world (a car): cheap when it stays in the same cells
  W.shift = function (b, x, z, yaw, y0, y1) {
    b.x = x; b.z = z; if (yaw != null && yaw !== b.yaw) { b.yaw = yaw; b.c = Math.cos(yaw); b.s = Math.sin(yaw); } if (y0 != null) { b.y0 = y0; b.y1 = y1; }
    var ax = Math.abs(b.c) * b.hx + Math.abs(b.s) * b.hz, az = Math.abs(b.s) * b.hx + Math.abs(b.c) * b.hz;
    if (Math.floor((x - ax) / CELL) === b._gx0 && Math.floor((x + ax) / CELL) === b._gx1 && Math.floor((z - az) / CELL) === b._gz0 && Math.floor((z + az) / CELL) === b._gz1 && (b._gx1 - b._gx0) * (b._gz1 - b._gz0) <= 2) return;
    lift(b); put(b);
  };
  // local coordinates of a world point in box b
  function toLocal(b, x, z, out) { var dx = x - b.x, dz = z - b.z; out.x = dx * b.c - dz * b.s; out.z = dx * b.s + dz * b.c; return out; }
  function toWorldDir(b, lx, lz, out) { out.x = lx * b.c + lz * b.s; out.z = -lx * b.s + lz * b.c; return out; }
  W.toLocal = toLocal; W.toWorldDir = toWorldDir;
  // top surface height of a box at a local point (ramps slope along local z)
  function topAt(b, lz) {
    if (!b.ramp) {
      var q = b.prof; if (!q) return b.y1;
      for (var i = 2; i < q.length; i += 2) if (lz < q[i]) { var u = Math.max(0, (lz - q[i - 2]) / (q[i] - q[i - 2])); return b.y0 + q[i - 1] + (q[i + 1] - q[i - 1]) * u; }
      return b.y0 + q[q.length - 1];
    }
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
    if (W.base) return W.base(x, z);
    var hf = W.hf; if (!hf) return 0;
    var fx = (x - hf.x0) / hf.cell, fz = (z - hf.z0) / hf.cell;
    fx = M.clamp(fx, 0, hf.nx - 1.001); fz = M.clamp(fz, 0, hf.nz - 1.001);
    var i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, n = hf.nx, h = hf.h;
    var a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i], d = h[(j + 1) * n + i + 1];
    return (a + (b - a) * tx) * (1 - tz) + (c + (d - c) * tx) * tz;
  };
  W.terrainN = function (x, z, out) {
    if (W.base) return (out || new THREE.Vector3()).set(0, 1, 0);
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
    if (W.roofAt) { var rh = W.roofAt(x, z); if (rh > best && rh <= yRef + step) { best = rh; bb = ROOF; }
      // (beside a higher roof its height begins up to a metre before its wall stands: there you are still on the lower one, not falling through the house)
      else if (rh > yRef && yRef > 3) for (var q = 0; q < 4; q++) { rh = W.roofAt(x + (q === 0 ? 1 : q === 1 ? -1 : 0), z + (q === 2 ? 1 : q === 3 ? -1 : 0)); if (rh > best && rh <= yRef + step && rh > yRef - 1.2) { best = rh; bb = ROOF; } } }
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

  // ------------------------------------------------------------------ character movement
  // Moves a circle of radius r with feet at p.y and the given height by (dx, dz), sliding along walls. Boxes whose
  // top is within stepUp of the feet are not walls (they're stepped onto by the ground query). Returns the number of
  // contacts and fills W.lastHit with the most-blocking box and the wall normal.
  W.lastHit = { box: null, nx: 0, nz: 0, top: 0 };
  var _mb = []; _mb._raw = true;
  // A box can load in on top of somebody (a bin against a house front). Out of it by the nearest side with room to stand: the nearest
  // side alone could be the house wall behind it, and pushed them through. (W.blocked refills _mb: the caller starts its list again)
  var _o = { nx: 0, nz: 0 }, _ws = [0, 0, 0, 0];
  function wayOut(p, b, r, height) {
    var x = _l.x, z = _l.z, k, j, w, X, Z; _ws[0] = b.hx - x + r; _ws[1] = b.hx + x + r; _ws[2] = b.hz - z + r; _ws[3] = b.hz + z + r;
    for (j = 0; j < 4; j++) {
      k = 0; for (var i = 1; i < 4; i++) if (_ws[i] < _ws[k]) k = i;
      var d = _ws[k]; _ws[k] = 1e9; w = toWorldDir(b, k === 0 ? 1 : k === 1 ? -1 : 0, k === 2 ? 1 : k === 3 ? -1 : 0, _w); var wx = w.x, wz = w.z; X = p.x + wx * d; Z = p.z + wz * d;
      if (!W.blocked(X, p.y + 0.1, Z, r - 0.03, height - 0.1)) { p.x = X; p.z = Z; _o.nx = wx; _o.nz = wz; return true; }
    }
    return false;
  }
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
            if (b.face) { nx = 0; nz = -1; pen = _l.z + b.hz + r; }
            else { if (wayOut(p, b, r, height)) { hits++; pushed = true; W.lastHit.box = b; W.lastHit.nx = _o.nx; W.lastHit.nz = _o.nz; W.lastHit.top = top; break; } if (px < pz) { nx = Math.sign(_l.x) || 1; nz = 0; pen = px + r; } else { nx = 0; nz = Math.sign(_l.z) || 1; pen = pz + r; } }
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
      if (W.base) { if (steep) { p.x -= dx / steps; p.z -= dz / steps; if (dx && W.terrainH(p.x + dx / steps, p.z) <= p.y + step + 0.05) p.x += dx / steps; else if (dz && W.terrainH(p.x, p.z + dz / steps) <= p.y + step + 0.05) p.z += dz / steps; hits++; var bl = Math.hypot(dx, dz) || 1; W.lastHit.box = null; W.lastHit.nx = -dx / bl; W.lastHit.nz = -dz / bl; W.lastHit.top = gy; } continue; }   // (the city's ground is flat: a rise is a kerb of water or a pit)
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
    if (W.terrainH(x, z) > y + 0.3) return true;
    return null;
  };

  // ------------------------------------------------------------------ ray casts
  // W.ray(ox,oy,oz, dx,dy,dz (unit), maxT, opts) -> {t, x,y,z, nx,ny,nz, mat, box, terrain, water} or null
  // opts.skip(box) -> true to ignore a box; opts.noWater
  var _hit = {}, _nl0 = [0, 0, 0], _nlUp = [0, 1, 0];   // (_hit and its nl are used again by the next box: take what you need out at once)
  function rayBox(b, ox, oy, oz, dx, dy, dz, maxT) {
    // into the box's frame (rotation about Y only)
    var px = ox - b.x, pz = oz - b.z;
    var lx = px * b.c - pz * b.s, lz = px * b.s + pz * b.c;
    var ldx = dx * b.c - dz * b.s, ldz = dx * b.s + dz * b.c;
    var cy = (b.y0 + b.y1) / 2, hy = (b.y1 - b.y0) / 2, ly = oy - cy;
    var t0 = 0, t1 = maxT, n = 0, sgn = 0;
    // (a few thousand times a frame: no lists, they were a tenth of all the memory a frame uses up)
    for (var a = 0; a < 3; a++) {
      var o = a === 0 ? lx : a === 1 ? ly : lz, d = a === 0 ? ldx : a === 1 ? dy : ldz, h = a === 0 ? b.hx : a === 1 ? hy : b.hz;
      if (Math.abs(d) < 1e-9) { if (o < -h || o > h) return null; continue; }
      var inv = 1 / d, ta = (-h - o) * inv, tb = (h - o) * inv, s = -1;
      if (ta > tb) { var tt = ta; ta = tb; tb = tt; s = 1; }
      if (ta > t0) { t0 = ta; n = a; sgn = s; }
      if (tb < t1) t1 = tb;
      if (t0 > t1) return null;
    }
    if (t0 <= 0) return null;   // origin inside the box: ignore it (a muzzle poking into cover)
    if (b.prof) {
      if (oy + dy * t0 > topAt(b, lz + ldz * t0)) {   // it comes in over the lower part: find where it meets the top
        for (var pk = 1, pa = t0, pt = 0; pk <= 12 && !pt; pk++) { var pb = t0 + (t1 - t0) * pk / 12; if (oy + dy * pb <= topAt(b, lz + ldz * pb)) pt = pb; else pa = pb; }
        if (!pt) return null;
        for (pk = 0; pk < 4; pk++) { pb = (pa + pt) / 2; if (oy + dy * pb <= topAt(b, lz + ldz * pb)) pt = pb; else pa = pb; }
        _hit.t = pt; _hit.nl = _nlUp; return _hit;
      }
    } else if (b.ramp) {
      // sloped top: step along the hit span and find where the ray goes under the slope
      var tEnter = t0, steps = 12;
      for (var k = 0; k <= steps; k++) {
        var tt2 = tEnter + (t1 - tEnter) * k / steps, yy = oy + dy * tt2, zz = lz + ldz * tt2;
        if (yy <= topAt(b, zz)) { _hit.t = tt2; _hit.nl = _nlUp; return _hit; }
      }
      return null;
    }
    _hit.t = t0;
    _nl0[0] = _nl0[1] = _nl0[2] = 0; _nl0[n] = sgn; _hit.nl = _nl0;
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
    // the ground: an adaptive march, then bisection. In the city it is flat, and the same march meets the roofs: from above
    // everywhere, and from the side where the walls aren't in as boxes (W.fine)
    var tt0 = 0, prevT = 0, hitT = -1, roofT = -1, roofTop = false;
    if (W.base && W.roofAt) {
      var pH = W.roofAt(ox, oz), pin = pH > oy + 0.05, py = oy, pt = 0;
      while (tt0 < bt) {
        var yy = oy + dy * tt0, X = ox + dx * tt0, Z = oz + dz * tt0, H = W.roofAt(X, Z), hh = W.base(X, Z);
        if (yy < hh) { hitT = tt0; break; }
        // (a roof counts when the ray came from over it, or over a lower roof next to it; from the side only where the walls aren't in)
        if (H > yy) { if (!pin && tt0 > 0) { roofTop = py >= H - 0.05; if (roofTop || (pH > 0 && py >= pH - 0.05) || !W.fine || !W.fine(X, Z)) { roofT = tt0; break; } } pin = true; } else pin = false;
        pH = H; py = yy; pt = tt0; prevT = tt0; tt0 += yy > 420 ? Math.max(1, (yy - 420) * 0.6) : Math.max(0.4, Math.min(1, (yy - hh) * 0.6));
      }
      if (roofT >= 0) {
        for (var ri = 0, ra = pt, rc = roofT; ri < 7; ri++) { var rm = (ra + rc) / 2; if (W.roofAt(ox + dx * rm, oz + dz * rm) > oy + dy * rm) rc = rm; else ra = rm; }
        if (rc < bt) { bt = rc; bb = ROOF; bn = roofTop ? [0, 1, 0] : [-dx, 0, -dz]; }
      }
    } else while (tt0 < bt) {
      yy = oy + dy * tt0; hh = W.terrainH(ox + dx * tt0, oz + dz * tt0);
      if (yy < hh) { hitT = tt0; break; }
      prevT = tt0; tt0 += Math.max(0.4, (yy - hh) * 0.6);
    }
    var res = opts && opts.res || _res;   // (shared by every call: one who casts while another still reads theirs passes its own)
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
  var _res = {};
  // clear line between two points (sight lines)
  W.los = function (ax, ay, az, bx, by, bz) {
    var dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (L < 0.01) return true;
    var h = W.ray(ax, ay, az, dx / L, dy / L, dz / L, L - 0.05, LOS);
    return !h;
  };
  W.SHOT = { skip: function (b) { return b.thru; } };   // what a bullet and the aim ask with: chain link, railings and the bars of a gate (b.thru) don't stop them
  var LOS = { noWater: true, skip: skipSoft, res: {} };   // (its own result: a bullet's sound asks this while the bullet's hit is still being read)
  function skipSoft(b) { return b.see; }   // see-through boxes (railings, foliage) don't block sight

  // ------------------------------------------------------------------ navigation grid (1 m cells) + A*
  // The grid is 168 m square and follows the player (navFocus): it is made anew, over a few frames, when they have gone 30 m from its
  // middle or changed floor. It stands on the level the player is on: the street, a roof, a bridge deck, the storey of a building.
  var NAV_RISE = 0.72;   // m between neighbouring cells that can still be walked: stepped lanes and stairs climb about 0.6 per metre
  var NN = 168, spare = null, making = null, NAVV = 0, _nl = [];
  function navNew() { var n = NN * NN; return { cell: 1, nx: NN, nz: NN, h: new Float32Array(n), ok: new Uint8Array(n), boxy: new Uint8Array(n), ramp: new Int32Array(n), edge: new Uint8Array(n * 8), x0: 0, z0: 0, y: 0, v: 0, warmI: 0, row: 0 }; }
  function navBase(N, r0, r1) {
    for (var j = r0; j < r1; j++) for (var i = 0; i < NN; i++) {
      var x = N.x0 + i + 0.5, z = N.z0 + j + 0.5, c = j * NN + i, g = W.terrainH(x, z), r = W.roofAt ? W.roofAt(x, z) : 0;
      N.boxy[c] = 0; N.ramp[c] = 0; N.h[c] = g; N.ok[c] = g < W.water + 0.05 ? 0 : 1;
      if (r > g) { if (N.y > 2.5 && r < N.y + 2.6) N.h[c] = r; else N.ok[c] = 0; }
    }
  }
  function cellsUnder(N, b, m, fn) {
    var ax = Math.abs(b.c) * b.hx + Math.abs(b.s) * b.hz + m, az = Math.abs(b.s) * b.hx + Math.abs(b.c) * b.hz + m;
    var i0 = Math.max(0, Math.floor(b.x - ax - N.x0)), i1 = Math.min(NN - 1, Math.floor(b.x + ax - N.x0)), j0 = Math.max(0, Math.floor(b.z - az - N.z0)), j1 = Math.min(NN - 1, Math.floor(b.z + az - N.z0));
    var mx = m ? (b.hx < 0.5 ? 0.5 : 0.3) : 0, mz = m ? (b.hz < 0.5 ? 0.5 : 0.3) : 0;
    for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
      toLocal(b, N.x0 + i + 0.5, N.z0 + j + 0.5, _l);
      if (Math.abs(_l.x) <= b.hx + mx && Math.abs(_l.z) <= b.hz + mz) fn(N, j * NN + i, b, topAt(b, M.clamp(_l.z, -b.hz, b.hz)));
    }
  }
  function stand(N, c, b, top) { if (top > N.h[c] && ((b.deck || b.ramp) ? top <= N.y + 2.6 : top <= N.h[c] + 0.45)) { N.h[c] = top; N.ramp[c] = b.ramp ? b.uid : 0; N.ok[c] = 1; } N.boxy[c] = 1; }
  function stop(N, c, b, top) { N.boxy[c] = 1; if (top > N.h[c] + 0.45 && b.y0 < N.h[c] + 1.7) N.ok[c] = 0; }
  function* navBoxes(N) {      // (stops every millisecond and a half; what is put up meanwhile comes with the next one, W.navStale)
    var l = W.near(N.x0 + NN / 2, N.z0 + NN / 2, NN / 2, _nl).slice(0, W.nearN), f = [], i, b, end = performance.now() + 1.5;
    for (i = 0; i < l.length; i++) { b = l[i]; if (b.nocol || b.live) continue; if (b.deck || b.ramp || b.y1 - b.y0 < 0.6 || b.y1 < 1) f.push(b); }
    f.sort(function (p, q) { return p.y1 - q.y1; }); for (i = 0; i < f.length; i++) { cellsUnder(N, f[i], 0, stand); if (!(i & 7) && performance.now() > end) { yield 0; end = performance.now() + 1.5; } }
    for (i = 0; i < l.length; i++) { b = l[i]; if (!b.nocol && !b.live) cellsUnder(N, b, 0.5, stop); if (!(i & 7) && performance.now() > end) { yield 0; end = performance.now() + 1.5; } }
    N.edge.fill(0); N.warmI = 0; N.v = ++NAVV;
  }
  // all at once (loading, a jump to another place); `y`: the level to stand on
  W.buildNav = function (x, z, y) { var N = making || spare || navNew(); making = null; N.x0 = Math.floor(x) - NN / 2; N.z0 = Math.floor(z) - NN / 2; N.y = y || 0; navBase(N, 0, NN); for (var g = navBoxes(N); !g.next().done; ); spare = W.nav; W.nav = N; };
  // every frame: a bit at a time
  W.navStale = false;   // set it when something that stands still has changed (a door, a barrier)
  W.navFocus = function (x, z, y) {
    var N = W.nav; if (!N) { W.buildNav(x, z, y); return; }
    if (making) { N = making; if (N.row < NN) { for (var end = performance.now() + 1.5; N.row < NN && performance.now() < end; N.row += 4) navBase(N, N.row, Math.min(NN, N.row + 4)); N.go = null; } else { if (!N.go) N.go = navBoxes(N); if (N.go.next().done) { N.go = making = null; spare = W.nav; W.nav = N; } } return; }
    if (!W.navStale && Math.abs(x - N.x0 - NN / 2) < 30 && Math.abs(z - N.z0 - NN / 2) < 30 && Math.abs(y - N.y) < 1.4) return;
    W.navStale = false; making = spare || navNew(); spare = null; making.x0 = Math.floor(x) - NN / 2; making.z0 = Math.floor(z) - NN / 2; making.y = y; making.row = 0;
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
  var heap = [], gScore = null, came = null, closedS = null, stampA = 0;
  W.path = function (ax, az, bx, bz, maxNodes, ay) {
    var N = W.nav; if (!N) return null;
    var ex = N.nx * N.cell - 3, ez = N.nz * N.cell - 3, out = bx < N.x0 + 3 || bz < N.z0 + 3 || bx > N.x0 + ex || bz > N.z0 + ez;   // (somewhere beyond the grid: as far as its edge, that way)
    if (out) { var f = 1; if (bx < N.x0 + 3) f = Math.min(f, (N.x0 + 3 - ax) / (bx - ax)); if (bx > N.x0 + ex) f = Math.min(f, (N.x0 + ex - ax) / (bx - ax)); if (bz < N.z0 + 3) f = Math.min(f, (N.z0 + 3 - az) / (bz - az)); if (bz > N.z0 + ez) f = Math.min(f, (N.z0 + ez - az) / (bz - az)); if (!(f > 0.02)) return null; bx = ax + (bx - ax) * f; bz = az + (bz - az) * f; }
    var s = W.navSnap(ax, az, 4, ay), g = W.navSnap(bx, bz, out ? 24 : 8);
    if (s < 0 || g < 0) return null;
    var n = N.nx * N.nz;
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
        var nc = z * N.nx + x; if (!N.ok[nc] || closedS[nc] === stampA) continue;
        if (!riseOk(cur, nc) || !edgeOk(cur, nc, k)) continue;
        if (k >= 4 && (!N.ok[cz * N.nx + x] || !N.ok[z * N.nx + cx])) continue;   // no corner cutting
        var ng = gScore[cur] + DC[k] + Math.max(0, N.h[nc] - ch) * 0.5;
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
    out.snapped = s !== W.navCell(ax, az);   // the walker's own cell was too near a wall: walk to out[0] first (it was skipped, and the walk from where they stood to out[1] could cut through the end of a balustrade)
    return out;
  };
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
  // Along the sides of each cover box, every 1.3 m or so (of a building's wall only the corners: cover: 'ends', b.ends 1 its -x end, 2 its
  // +x end, 3 both): a point just outside the face, the direction it protects from (into the box), its height class (low: crouch behind,
  // high: stand) and whether it is at an edge (can peek round). Worked out when somebody first asks, again when the grid has moved.
  var FACES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function coverOf(b) {
    var old = b._cv, pts = [], id = 0;
    FACES.forEach(function (f) {
      var ends = b.cover === 'ends'; if (ends && f[1] !== -1) return;
      var half = f[0] ? b.hz : b.hx, n = Math.max(1, Math.floor(half * 2 / 1.3)), off = (f[0] ? b.hx : b.hz) + 0.45;
      for (var i = 0; i <= n; i++, id++) {
        if (ends && !(i === 0 && (b.ends & 1)) && !(i === n && (b.ends & 2))) continue;
        var u = -half + half * 2 * i / n; if (ends) u = i ? half - 0.25 : 0.25 - half;
        var lx = f[0] ? f[0] * off : u, lz = f[1] ? f[1] * off : u;
        var w = toWorldDir(b, lx, lz, { x: 0, z: 0 }), nd = toWorldDir(b, -f[0], -f[1], { x: 0, z: 0 }), x = b.x + w.x, z = b.z + w.z;
        if (!W.navOk(x, z)) continue;
        var gy = W.nav.h[W.navCell(x, z)], hgt = (b.ramp ? topAt(b, M.clamp(lz, -b.hz, b.hz)) : b.y1) - gy;
        if (hgt < 0.85 || b.y0 > gy + 0.6 || W.blocked(x, gy + 0.1, z, TUN.radius, 1.5)) continue;   // (too low, hanging above, or a bollard, post or crate stands on the spot)
        var was = null; if (old) for (var q = 0; q < old.length; q++) if (old[q].id === id) was = old[q].taken;
        pts.push({ x: x, z: z, y: gy, dx: nd.x, dz: nd.z, low: hgt < 1.5, edge: i === 0 || i === n, box: b, taken: was, id: id });
      }
    });
    b._cv = pts; b._cvn = W.nav.v; return pts;
  }
  var _cn = []; _cn._raw = true;
  W.coverNear = function (x, z, r, out) {
    out = out || []; out.length = 0; if (!W.nav) return out;
    var l = W.near(x, z, r + 1, _cn), n = W.nearN;
    for (var i = 0; i < n; i++) {
      var b = l[i]; if (!b.cover || b.live) continue; var pts = b._cv && b._cvn === W.nav.v ? b._cv : coverOf(b);
      for (var k = 0; k < pts.length; k++) { var p = pts[k], dx = p.x - x, dz = p.z - z; if (dx * dx + dz * dz < r * r) out.push(p); }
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
