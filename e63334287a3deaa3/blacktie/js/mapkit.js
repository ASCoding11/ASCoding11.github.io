/*
 * Map kit (RP.Kit): the reusable builders every map shares, so a new city is one data file that calls these and
 * RP.maps.register (see maps/amalfi.js for the pattern):
 *
 *   land      K.makeLand: a heightfield from a base shape + flattened pads + road beds; K.occ*: a 2 m occupancy grid
 *   streets   roads.js: K.roads, K.parapet, K.retain, K.pave, K.tunnel, K.bridge; here K.stair, K.steps
 *   buildings K.house and K.archOver (houses.js), K.arcade, K.frontage (houses along a street), K.fillSlope (up a hillside)
 *   walls     K.wall, K.balustrade, K.railing
 *   props     K.lamp, K.wallLamp, K.crate, K.car, K.scooter, K.boat, K.umbrella, K.lounger, K.cafeTable, K.planter,
 *             K.bollard, K.bin, K.bench, K.nets, K.laundry, K.pergola, K.rocks
 *   plants    K.tree (pine, cypress, palm, lemon, olive, agave, scrub), K.shrub, K.hedge, K.climbers, K.overWall (the plants
 *             themselves are in flora.js)
 *
 * Everything that can stop a person or a bullet also adds a box to RP.W; the drawn meshes are never collided with.
 * Detail classes (see build.js): big shapes go in 'shell', small relief and props in 'detail', wall decals in 'flat',
 * and each building adds one plain box to 'far'.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, B = RP.B;
  var col = RP.col;
  var K = RP.Kit = {};
  var V3 = function (x, y, z) { return new T.Vector3(x, y, z); };
  var FH = K.FH = 3.2;   // storey height

  K.reset = function (bounds) {
    K.bounds = bounds; K.LAMPS = []; K.ROOMS = []; K.RUNS = []; K.MOUTHS = []; K.PAVE = []; K.OLD = []; K.WILD = []; K.BEDS = []; K.LINES = []; K.FLIGHTS = []; K.HUNG = []; K.STRINGS = []; K.CLIMB = []; K.HELD = []; K.STRIPS = []; K.land = null; K.houses = 0; K.H = [];
    K.occN = Math.ceil((bounds.x1 - bounds.x0) / OC) + 1;
    K.occ = new Uint16Array(K.occN * (Math.ceil((bounds.z1 - bounds.z0) / OC) + 1)); K.occId = 3;
    // the shared shapes are made on a private stream; 76 is what making them used to draw from the map's stream
    // (three.js ids), so adding or changing a shape never moves the town
    K.keepDraws(76, B.makeGeos);
  };
  // three.js gives every new geometry, mesh and material an id made with Math.random, and while a map is being built
  // Math.random is the map's own seeded stream (so the town is the same on every visit). Making a new shape inside a
  // builder would therefore shift every house, rock and tree placed after it. K.quiet(fn) runs fn with the browser's
  // own Math.random; builders that make shapes and need no variety of their own are wrapped in it (see the end of
  // this file), and K.tree gives each tree a private stream.
  K.quiet = function (fn) { var shared = Math.random; Math.random = RP._random || shared; try { return fn(); } finally { Math.random = shared; } };
  var _colCache = {};
  function C(hex) { return _colCache[hex] || (_colCache[hex] = col(hex)); }   // shared: never mutate the result
  function Cv(hex, k) { return col(hex).multiplyScalar(k); }
  K.C = C;

  // ------------------------------------------------------------------ the shape of the land
  function segD(px, pz, ax, az, bx, bz) {   // the distance alone (no object made: this one is asked every frame)
    var dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = L2 ? M.clamp(((px - ax) * dx + (pz - az) * dz) / L2, 0, 1) : 0;
    var qx = px - ax - dx * t, qz = pz - az - dz * t; return Math.sqrt(qx * qx + qz * qz);
  }
  function segDist(px, pz, ax, az, bx, bz) {
    var dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = L2 ? M.clamp(((px - ax) * dx + (pz - az) * dz) / L2, 0, 1) : 0;
    var qx = ax + dx * t, qz = az + dz * t; return { d: Math.hypot(px - qx, pz - qz), t: t };
  }
  K.segDist = segDist;
  // def: { bounds, cell, base(x, z) -> height, pads: [...], roads: [...] }
  //   pad:  { x0, z0, x1, z1, y, blend } | { cx, cz, r, y, blend } | { ..., cut: true } (only lowers; y may be a function (x, z))
  //   road: { w, mat, pts: [[x, z, y], ...], steps, blend (m of slope beside the bed, default 5), shoulder (m of level
  //           ground past the kerb, default 1.2), pave (extra paved width), bridge: [i0, i1] (segments that
  //           leave the ground alone), tunnels: [[i0, i1], ...] (segments cut as a narrow trench, roofed by K.tunnel) }
  K.makeLand = function (def) {
    var L = { def: def, pads: def.pads, roads: def.roads, bounds: def.bounds };
    def.roads.forEach(function (r) {
      var m = (r.blend == null ? 5 : r.blend) + r.w / 2 + 1;
      r.segs = [];
      for (var k = 0; k < r.pts.length - 1; k++) {
        var a = r.pts[k], b = r.pts[k + 1];
        r.segs.push({ a: a, b: b, x0: Math.min(a[0], b[0]) - m, x1: Math.max(a[0], b[0]) + m, z0: Math.min(a[1], b[1]) - m, z1: Math.max(a[1], b[1]) + m,
          bridge: !!(r.bridge && k >= r.bridge[0] && k < r.bridge[1]), tunnel: (r.tunnels || []).some(function (t) { return k >= t[0] && k < t[1]; }) });
      }
    });
    L.heightAt = function (x, z, noTunnel) {
      var h = def.base(x, z), P = def.pads, R = def.roads, i, m;
      for (i = 0; i < P.length; i++) {
        var p = P[i];
        if (p.cut) { if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) h = Math.min(h, p.y.call ? p.y(x, z) : p.y); continue; }
        if (p.r) { if (Math.abs(x - p.cx) > p.r + p.blend || Math.abs(z - p.cz) > p.r + p.blend) continue; var d = Math.hypot(x - p.cx, z - p.cz); m = M.smooth((p.r + p.blend - d) / p.blend); }
        else { var ex = Math.max(p.x0 - x, 0, x - p.x1), ez = Math.max(p.z0 - z, 0, z - p.z1); if (ex > p.blend || ez > p.blend) continue; m = M.smooth((p.blend - Math.hypot(ex, ez)) / p.blend); }
        if (m > 0) h = M.lerp(h, p.y, m);
      }
      for (i = 0; i < R.length; i++) {
        var r = R[i], best = 1e9, by = 0, S = r.segs, tun = false, bl = r.blend == null ? 5 : r.blend;
        for (var k = 0; k < S.length; k++) {
          var sg = S[k]; if (x < sg.x0 || x > sg.x1 || z < sg.z0 || z > sg.z1 || sg.bridge) continue;
          var s = segDist(x, z, sg.a[0], sg.a[1], sg.b[0], sg.b[1]);
          if (s.d < best) { best = s.d; by = sg.a[2] + (sg.b[2] - sg.a[2]) * s.t; tun = sg.tunnel; }
        }
        if (best > 1e8) continue;
        if (tun) { if (noTunnel) continue; bl = 1.6; }
        var mm = M.smooth((r.w / 2 + (tun ? 2.3 : r.shoulder == null ? 1.2 : r.shoulder) + bl - best) / bl);   // level a little past the kerb (a tunnel's trench wider still: its lining stands inside it)
        if (mm > 0) h = tun && h <= by && best > r.w / 2 + 0.4 ? h : M.lerp(h, by, mm);   // (under a tunnel's own lane the land is brought up to the road, too)
      }
      // a rectangular pad with `post: metres` is laid again after the roads, out to that far past its edge: a road's
      // levelling reaches 6 m beyond its kerb, and had raised a sloping bank over the first metres of the harbour quay
      // below the waterfront road (burying a crate that stood on it)
      for (i = 0; i < P.length; i++) {
        var q = P[i]; if (!q.post) continue;
        var qd = Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1));
        if (qd < q.post) h = M.lerp(h, q.y, M.smooth((q.post - qd) / q.post));
      }
      return h;
    };
    L.onRoad = function (x, z, extra, early) {   // early: only those there were when the town was laid out (see K.laidOut)
      var R = def.roads; extra = extra || 0;
      for (var i = 0; i < R.length; i++) {
        var r = R[i], S = r.segs, lim = r.w / 2 + extra; if (early && r.late) continue;
        for (var k = 0; k < S.length; k++) {
          var sg = S[k]; if (x < sg.x0 || x > sg.x1 || z < sg.z0 || z > sg.z1) continue;
          if (segD(x, z, sg.a[0], sg.a[1], sg.b[0], sg.b[1]) < lim) return r;
        }
      }
      return null;
    };
    // every stretch of road that comes within m metres of (x, z)
    L.stretches = function (x, z, m) {
      var out = [], R = def.roads, i, k; for (i = 0; i < R.length; i++) for (k = 0; k < R[i].segs.length; k++) { var sg = R[i].segs[k], w = R[i].w / 2; if (segD(x, z, sg.a[0], sg.a[1], sg.b[0], sg.b[1]) < w + m) out.push([sg, w]); }
      return out;
    };
    // The coarser terrain meshes sample the ground every 4 to 16 m, which would let a cutting's slope spill over the
    // road beside it. cap(x, z, margin) is the height such a vertex must stay under: the level of a road or pad that
    // lies within `margin` of it (Infinity where there is none).
    L.cap = function (x, z, margin) {
      var R = def.roads, P = def.pads, best = Infinity, i;
      for (i = 0; i < R.length; i++) {
        var r = R[i], S = r.segs, lim = r.w / 2 + margin;
        for (var k = 0; k < S.length; k++) {
          var sg = S[k]; if (x < sg.x0 - margin || x > sg.x1 + margin || z < sg.z0 - margin || z > sg.z1 + margin || sg.bridge || sg.tunnel) continue;
          var s = segDist(x, z, sg.a[0], sg.a[1], sg.b[0], sg.b[1]);
          if (s.d < lim) { var y = sg.a[2] + (sg.b[2] - sg.a[2]) * s.t - 0.1; if (y < best) best = y; }
        }
      }
      for (i = 0; i < L.floors.length; i++) {
        var f = L.floors[i], dx = x - f.x, dz = z - f.z; if (Math.abs(dx * f.c - dz * f.s) > f.hx + margin || Math.abs(dx * f.s + dz * f.c) > f.hz + margin) continue;
        best = Math.min(best, floorY(f, dx * f.s + dz * f.c, margin) - 0.12);
      }
      for (i = 0; i < P.length; i++) {
        var p = P[i]; if (p.cut) continue;
        var d = p.r ? Math.hypot(x - p.cx, z - p.cz) - p.r : Math.hypot(Math.max(p.x0 - x, 0, x - p.x1), Math.max(p.z0 - z, 0, z - p.z1));
        if (d < margin && p.y - 0.05 < best) best = p.y - 0.05;
      }
      return best;
    };
    var Bd = def.bounds, cell = def.cell || 2, nx = Math.round((Bd.x1 - Bd.x0) / cell) + 1, nz = Math.round((Bd.z1 - Bd.z0) / cell) + 1;
    var h = new Float32Array(nx * nz);
    for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) h[j * nx + i] = L.heightAt(Bd.x0 + i * cell, Bd.z0 + j * cell);
    L.hf = { x0: Bd.x0, z0: Bd.z0, cell: cell, nx: nx, nz: nz, h: h };
    // under a road the land is drawn 4 cm lower than it is, so the strip on it (roads.js) can lie almost on the ground and
    // shoes and wheels stand on it, not in it: one byte per point of the grid, in centimetres
    // L.lane, L.laneK: how far inside a street each point lies (a half on its edge, an eighth to the metre, as a byte) and
    // which stones it is laid with (landmat.js's kinds). The land under a street is drawn as the same paving, so a crease
    // of the ground that comes up through the strip isn't seen
    L.bed = new Uint8Array(nx * nz); L.lane = new Uint8Array(nx * nz); L.laneK = new Uint8Array(nx * nz);
    def.roads.forEach(function (r) {
      var lim = (r.w + (r.pave || 0)) / 2 + 1.7;
      r.segs.forEach(function (g) {
        if (g.bridge) return;
        for (var j = Math.max(0, Math.floor((g.z0 - 3 - Bd.z0) / cell)); j < nz && Bd.z0 + j * cell < g.z1 + 3; j++) for (var i = Math.max(0, Math.floor((g.x0 - 3 - Bd.x0) / cell)); i < nx && Bd.x0 + i * cell < g.x1 + 3; i++)
{ var sd = segD(Bd.x0 + i * cell, Bd.z0 + j * cell, g.a[0], g.a[1], g.b[0], g.b[1]), q = j * nx + i, v = M.clamp(127.5 + (lim - (r.mat === 'asphalt' ? 1.85 : 1.4) - sd) / 8 * 255, 0, 255); if (sd < lim) L.bed[q] = Math.max(L.bed[q], !r.steps && sd < lim - 2.6 ? 14 : 4); if (!r.steps && v > L.lane[q]) { L.lane[q] = v; L.laneK[q] = r.mat === 'asphalt' ? 9 : 7; } }   // (deeper under the middle of a street, where the ground's creases came up through it)
      });
    });
    L.floors = [];
    K.land = L;
    return L;
  };

  // The ground is a grid of points 2 m apart, and a road's levelling reaches 6 m past its kerb, so earth used to come up
  // through paved squares, promenades and steps (the second town's whole church square lay buried). Once the floors
  // stand, every ground point under one, or next to one, is lowered to just beneath it. more: areas to lower that have no
  // floor of their own, as boxes {x, z, hx, hz, c, s, y1}
  function floorY(b, lz, back) {   // a floor's height; under a stair, its height `back` metres further down, so no pit opens at its foot
    if (!b.ramp) return b.y1;
    return M.lerp(b.ramp[0], b.ramp[1], M.clamp((lz - (b.ramp[1] > b.ramp[0] ? back : -back) + b.hz) / (2 * b.hz), 0, 1));
  }
  K.onFloor = function (x, z, pad) {
    return K.onPaved(x, z, pad) || K.land.floors.some(function (f) { var dx = x - f.x, dz = z - f.z; return Math.abs(dx * f.c - dz * f.s) < f.hx + pad && Math.abs(dx * f.s + dz * f.c) < f.hz + pad; });
  };
  K.sinkLand = function (L, more) {
    var hf = L.hf, n = hf.cell;
    L.floors = W.boxes.filter(function (b) { return b.kind !== 'dock' && (b.kind === 'floor' || b.kind === 'mole' || b.deck || b.ramp); }).concat(more || []);
    L.floors.forEach(function (b) {
      var m = n * (Math.abs(b.c) + Math.abs(b.s)), r = Math.hypot(b.hx, b.hz) + 2 * m, i, j;
      for (j = Math.max(0, Math.ceil((b.z - r - hf.z0) / n)); j < hf.nz && hf.z0 + j * n < b.z + r; j++) for (i = Math.max(0, Math.ceil((b.x - r - hf.x0) / n)); i < hf.nx && hf.x0 + i * n < b.x + r; i++) {
        var dx = hf.x0 + i * n - b.x, dz = hf.z0 + j * n - b.z, lz = dx * b.s + dz * b.c, k = j * hf.nx + i;
        if (Math.abs(dx * b.c - dz * b.s) < b.hx + m && Math.abs(lz) < b.hz + m) hf.h[k] = Math.min(hf.h[k], floorY(b, lz, n) - 0.12);
      }
    });
  };

  // The rocks of the whole map come from one random stream, and so do its small plants, and how many numbers each spot uses
  // up depends on the ground there. So where a place is shaped anew (pads with `anew`), both are given out over the ground
  // as it was: this height field, which is L's own but for the piece b (bounds, even numbers) that holds all those pads.
  // The place gets its own rocks and plants afterwards. (more: as for K.sinkLand)
  K.before = function (L, b, more) {
    var d = L.def, hf = L.hf, h = new Float32Array(hf.h), segs = d.roads.map(function (r) { return r.segs; }), i, j;
    var old = K.makeLand({ bounds: b, cell: hf.cell, base: d.base, pads: d.pads.filter(function (p) { return !p.anew; }), roads: d.roads }), o = old.hf, i0 = (b.x0 - hf.x0) / hf.cell, j0 = (b.z0 - hf.z0) / hf.cell;
    K.sinkLand(old, more); K.land = L; d.roads.forEach(function (r, k) { r.segs = segs[k]; });
    for (j = 0; j < o.nz; j++) for (i = 0; i < o.nx; i++) h[(j0 + j) * hf.nx + i0 + i] = o.h[j * o.nx + i];
    return { x0: hf.x0, z0: hf.z0, cell: hf.cell, nx: hf.nx, nz: hf.nz, h: h };
  };

  // occupancy grid so houses don't overlap roads, squares or each other (2 m cells)
  var OC = 2;
  function occIdx(x, z) { var b = K.bounds; return Math.floor((M.clamp(z, b.z0, b.z1) - b.z0) / OC) * K.occN + Math.floor((M.clamp(x, b.x0, b.x1) - b.x0) / OC); }
  K.occAt = function (x, z) { return K.occ[occIdx(x, z)]; };
  // val 1 (default): a building or a square; 2: a road's own margin, which street frontage may build up to; 3 and up:
  // one row of a street's frontage (its houses stand wall to wall, so they must not block each other)
  K.occMark = function (x, z, w, d, yaw, pad, val) {
    var c = Math.cos(yaw || 0), s = Math.sin(yaw || 0), r = Math.hypot(w, d) / 2 + (pad || 0);
    for (var zz = z - r; zz <= z + r; zz += OC / 2) for (var xx = x - r; xx <= x + r; xx += OC / 2) {
      var dx = xx - x, dz = zz - z, lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) <= w / 2 + (pad || 0) && Math.abs(lz) <= d / 2 + (pad || 0)) { var oi = occIdx(xx, zz); if (val !== 2 || !K.occ[oi]) K.occ[oi] = val || 1; }
    }
  };
  K.occFree = function (x, z, w, d, yaw, pad, roadPad, row) {
    roadPad = roadPad == null ? 0.6 : roadPad;
    var c = Math.cos(yaw), s = Math.sin(yaw), r = Math.hypot(w, d) / 2 + pad, b = K.bounds;
    if (x - r < b.x0 + 2 || x + r > b.x1 - 2 || z - r < b.z0 + 2 || z + r > b.z1 - 2) return false;
    for (var zz = z - r; zz <= z + r; zz += OC / 2) for (var xx = x - r; xx <= x + r; xx += OC / 2) {
      var dx = xx - x, dz = zz - z, lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) <= w / 2 + pad && Math.abs(lz) <= d / 2 + pad) {
        if (K.land.onRoad(xx, zz, roadPad, true)) return false;
        var o = K.occ[occIdx(xx, zz)];
        if (o && !(row && (o === 2 || o === row))) return false;
      }
    }
    return true;
  };

  // ------------------------------------------------------------------ steps, stairs (the roads are in roads.js)
  // stone steps drawn over a sloped path (collision stays the smooth terrain or a ramp box)
  K.steps = function (x0, z0, y0, x1, z1, y1, width, opts) {
    opts = opts || {};
    var L = Math.hypot(x1 - x0, z1 - z0), rise = y1 - y0, n = Math.max(1, Math.round(Math.abs(rise) / (opts.riser || 0.17))), yaw = Math.atan2(x1 - x0, z1 - z0);
    var cc = C(opts.col || '#cfc6b6'), cd = C(opts.col2 || opts.col || '#c6bcab'), up = rise >= 0, hw = width / 2;
    var c = Math.cos(yaw), s = Math.sin(yaw), run = L / n, h = B.bucket(opts.mat || 'stone', (x0 + x1) / 2, (z0 + z1) / 2, opts.cls || 'detail'), dk = new T.Color(), lt = new T.Color(), bk = new T.Color(), E = B.lite ? [0.42, 0.78, 0.6] : [0.8, 1, 1];   // (the corners are darker on Low, which has no contact shading)
    function P(lx, y, lz) { return V3(x0 + lx * c + lz * s, y, z0 - lx * s + lz * c); }
    K.FLIGHTS.push({ x: x0, z: z0, y: y0, rise: rise, n: n, run: run, hw: hw, L: L, c: c, s: s });
    // each step is a tread and the riser on its downhill side (the sides are hidden by the ground or the stair's body)
    for (var i = 0; i < n; i++) {
      var za = run * i, zb = run * (i + 1), yy = y0 + rise * (up ? i + 1 : i) / n, col = i % 2 ? cc : cd, lo = yy - Math.abs(rise) / n - 0.02;
      B.quad(h, P(-hw, yy, za), P(-hw, yy, zb), P(hw, yy, zb), P(hw, yy, za), [0, za / 1.2, 0, zb / 1.2, width / 1.2, zb / 1.2, width / 1.2, za / 1.2], up ? col : bk.copy(col).multiplyScalar(E[2]), up ? bk.copy(col).multiplyScalar(E[2]) : col, up ? bk : col, up ? col : bk);
      dk.copy(col).multiplyScalar(E[0]); lt.copy(col).multiplyScalar(E[1]);
      if (up) B.quad(h, P(hw, lo, za), P(-hw, lo, za), P(-hw, yy, za), P(hw, yy, za), [0, 0, width / 1.2, 0, width / 1.2, 0.15, 0, 0.15], dk, dk, lt, lt);
      else B.quad(h, P(-hw, lo, zb), P(hw, lo, zb), P(hw, yy, zb), P(-hw, yy, zb), [0, 0, width / 1.2, 0, width / 1.2, 0.15, 0, 0.15], dk, dk, lt, lt);
    }
  };
  // Steps laid on a lane are walked on by way of the land under them. Where a square was levelled across the end of the lane
  // that land is gone, so those flights get a ramp of their own. Run it once everything stands
  K.holdSteps = function () {
    K.FLIGHTS.forEach(function (f) {
      var gap = 0, low = 1e9, yaw = Math.atan2(f.s, f.c);
      for (var k = 0; k < f.n; k++) for (var q = -1; q < 2; q++) {
        var lz = (k + 0.5) * f.run, lx = q * f.hw * 0.7, y = f.y + f.rise * (f.rise >= 0 ? k + 1 : k) / f.n, g = W.ground(f.x + lx * f.c + lz * f.s, f.z - lx * f.s + lz * f.c, y + 0.5, 0.05).y;
        gap = Math.max(gap, y - g); low = Math.min(low, g);
      }
      if (gap > 0.24) W.addBox({ x: f.x + f.s * f.L / 2, z: f.z + f.c * f.L / 2, y0: low - 0.3, y1: Math.max(f.y, f.y + f.rise), hx: f.hw, hz: f.L / 2, yaw: yaw, mat: 'stone', ramp: [f.y, f.y + f.rise], kind: 'stairs', deck: true });
    });
  };
  // The land's points are 2 m apart, and those round a stair were lowered with it (K.sinkLand): behind its top step the ground
  // lies in a dip, too deep to step out of again. A landing bridges it: a slab level with the top step, on a rubble footing.
  // yaw: the way on from the step
  K.landing = function (x, z, y, yaw, w, len) {
    var s = Math.sin(yaw), c = Math.cos(yaw), mx = x + s * len / 2, mz = z + c * len / 2, lo = y;
    for (var k = 0; k <= 4; k++) for (var q = -1; q < 2; q++) lo = Math.min(lo, W.terrainH(x + s * len * k / 4 + c * q * w / 2, z + c * len * k / 4 - s * q * w / 2));
    B.box('stone', mx, y - 0.14, mz, w, 0.14, len, yaw, { col: C('#cfc6b6'), uvs: 1.2, cls: 'shell', collide: 'stone', kind: 'floor', deck: true });
    if (y - lo > 0.12) B.box('rubble', mx, lo - 0.4, mz, w - 0.08, y - 0.14 - lo + 0.4, len - 0.04, yaw, { col: C('#bdb3a2'), uvs: 2, cls: 'shell', collide: 'stone', kind: 'floor' });
  };
  // The same where a flight leaves a round square between two curves of its wall: a band of slabs along the wall, r0..r1 from the
  // square's middle and from angle a0 to a1, cut off straight at the first step. cut: a point of that line and the way down
  K.apron = function (cx, cz, r0, r1, a0, a1, y, cut) {
    var n = Math.round((a1 - a0) * r1 / 1.1), h = B.bucket('stone', cx, cz, 'shell'), col = C('#cfc6b6'), dk = C('#a89f8f'), I = [], O = [], i, a, c, s, k, r, t = 1.2;
    for (i = 0; i <= n; i++) {
      a = a0 + (a1 - a0) * i / n; c = Math.cos(a); s = Math.sin(a); k = c * cut[2] + s * cut[3]; r = r1; if (k > 0.05) r = Math.min(r1, ((cut[0] - cx) * cut[2] + (cut[1] - cz) * cut[3]) / k);
      I.push([cx + c * r0, cz + s * r0, a * r1 / t, r0 / t]); O.push([cx + c * r, cz + s * r, a * r1 / t, r / t]);
    }
    for (i = 0; i < n; i++) {
      var p = I[i], q = I[i + 1], u = O[i + 1], v = O[i]; B.quad(h, V3(p[0], y, p[1]), V3(q[0], y, q[1]), V3(u[0], y, u[1]), V3(v[0], y, v[1]), [p[2], p[3], q[2], q[3], u[2], u[3], v[2], v[3]], col);
      B.quad(h, V3(q[0], y - 0.2, q[1]), V3(p[0], y - 0.2, p[1]), V3(p[0], y, p[1]), V3(q[0], y, q[1]), [q[2], 0, p[2], 0, p[2], 0.17, q[2], 0.17], dk);
      var ax = (p[0] + q[0]) / 2, az = (p[1] + q[1]) / 2, bx = (u[0] + v[0]) / 2, bz = (u[1] + v[1]) / 2, l = Math.hypot(bx - ax, bz - az);
      W.addBox({ x: (ax + bx) / 2, z: (az + bz) / 2, y0: y - 1.6, y1: y, hx: Math.hypot(u[0] - v[0], u[1] - v[1]) / 2 + 0.03, hz: l / 2, yaw: Math.atan2(bx - ax, bz - az), mat: 'stone', kind: 'floor', deck: true });
    }
    [0, n].forEach(function (i) { var p = i ? I[n] : O[0], q = i ? O[n] : I[0]; B.quad(h, V3(q[0], y - 0.2, q[1]), V3(p[0], y - 0.2, p[1]), V3(p[0], y, p[1]), V3(q[0], y, q[1]), [q[3], 0, p[3], 0, p[3], 0.17, q[3], 0.17], dk); });
  };
  // Two flights of a lane that meet at an angle leave a wedge open on the outside of the bend, a metre deep: a tread closes it
  function winder(a, b, c, w) {
    var ux = b[0] - a[0], uz = b[1] - a[1], l = Math.hypot(ux, uz), vx = c[0] - b[0], vz = c[1] - b[1], m = Math.hypot(vx, vz), y = b[2] + 0.06, hw = w / 2; ux /= l; uz /= l; vx /= m; vz /= m;
    var dot = ux * vx + uz * vz, sin = Math.abs(ux * vz - uz * vx); if (sin < 0.06 || dot < -0.2) return;
    function P(x, z, q) { return V3(b[0] + x * hw, y + (q || 0), b[1] + z * hw); }
    var ox = (dot * ux - vx) / sin, oz = (dot * uz - vz) / sin, px = (ux - dot * vx) / sin, pz = (uz - dot * vz) / sin, k = 1 / (1 + ox * px + oz * pz), mx = (ox + px) * k, mz = (oz + pz) * k;   // outward from either flight, and the corner between
    var F = [P(0, 0), P(ox, oz), P(mx, mz), P(px, pz)], up = (F[1].z - F[0].z) * (F[2].x - F[0].x) - (F[1].x - F[0].x) * (F[2].z - F[0].z) > 0; if (!up) F = [F[0], F[3], F[2], F[1]];
    B.quad(B.bucket('stone', b[0], b[1], 'detail'), F[0], F[1], F[2], F[3], [0, 0, hw / 1.2, 0, hw / 1.2, 0.4, 0, 0.4], C('#cfc6b6'));
    var g = Math.min(W.terrainH(b[0] + mx * hw, b[1] + mz * hw), W.terrainH(b[0], b[1])) - 0.5 - y, h = B.bucket('rubble', b[0], b[1], 'shell'), bc = C('#bdb3a2');
    [[F[1], F[2]], [F[2], F[3]]].forEach(function (e) { var p = e[0], q = e[1]; B.quad(h, V3(q.x, y + g, q.z), V3(p.x, y + g, p.z), V3(p.x, y - 0.02, p.z), V3(q.x, y - 0.02, q.z), [0, g / 2, 0.4, g / 2, 0.4, 0, 0, 0], bc); });
    W.addBox({ x: b[0] + (px - vx * sin) * hw / 2, z: b[1] + (pz - vz * sin) * hw / 2, y0: y + g, y1: y, hx: hw / 2, hz: hw * sin / 2, yaw: Math.atan2(vx, vz), mat: 'stone', kind: 'stairs', deck: true });
  }
  // wherever a stair's top needs a landing, or a bend in a stair lane its tread. Once everything stands
  K.landings = function () {
    function steep(r, k) { var a = r.pts[k], b = r.pts[k + 1]; return !r.segs[k].bridge && Math.abs(b[2] - a[2]) / Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.3; }
    K.land.roads.forEach(function (r) { if (r.steps) for (var k = 1; k < r.pts.length - 1; k++) if (steep(r, k - 1) && steep(r, k)) winder(r.pts[k - 1], r.pts[k], r.pts[k + 1], r.w); });
    W.boxes.filter(function (b) { return b.kind === 'stairs' && b.ramp && !b.off; }).forEach(function (b) {
      var up = b.ramp[1] > b.ramp[0] ? 1 : -1, top = Math.max(b.ramp[0], b.ramp[1]), yaw = b.yaw + (up > 0 ? 0 : Math.PI), s = Math.sin(yaw), c = Math.cos(yaw), x = b.x + s * b.hz, z = b.z + c * b.hz, len = 0, dip = 0, d, q, g, lo, hi;
      for (d = 0.05; d <= 3.01; d += d < 0.2 ? 0.05 : 0.2) {
        lo = 1e9; hi = -1e9; for (q = -1; q < 2; q++) { g = W.ground(x + s * d + c * q * b.hx * 0.7, z + c * d - s * q * b.hx * 0.7, top + 0.35, 0.1).y; lo = Math.min(lo, g); hi = Math.max(hi, g); }
        if (d < 1) dip = Math.max(dip, top - lo); if (lo > top - 0.2 || W.blocked(x + s * d, top + 0.3, z + c * d, 0.3, 1.4)) break; len = d;
      }
      if (dip > 0.3 && len > 0.04 && len < 2.9) K.landing(x, z, top, yaw, b.hx * 2, len + 0.15);
    });
  };
  // The land beside a flight was lowered with it (K.sinkLand), which left a slot up to a metre and a half deep between the steps and
  // the houses along a stair lane: their doorsteps hung over it, and whoever strayed off the steps fell in. A sloping pavement
  // closes it, from the edge of the steps to the wall (or the railing, or the bank). Once everything stands
  K.verges = function () {
    var col = C('#c4bbab'), bc = C('#bdb3a2');
    W.boxes.filter(function (b) { return b.kind === 'stairs' && b.ramp && !b.off; }).forEach(function (b) {
      var n = Math.max(2, Math.round(b.hz / 0.15)), i;
      function P(lx, y, lz) { return V3(b.x + lx * b.c + lz * b.s, y, b.z - lx * b.s + lz * b.c); }
      function side(sd, lz, y, at, far) { var e = P(sd * (b.hx + 0.02), 0, lz), h = W.ray(e.x, y + at, e.z, sd * b.c, 0, -sd * b.s, far, { noWater: true }); return h && { gap: h.t, open: !!h.box && (h.box.kind === 'railing' || h.box.kind === 'balustrade') }; }
      function under(sd, lz, y, d) { var q = P(sd * (b.hx + 0.02 + d), 0, lz); return W.ground(q.x, q.z, y + 0.1, 0.1).y; }
      [-1, 1].forEach(function (sd) {
        var S = [], from = -1;
        for (i = 0; i <= n; i++) {
          var lz = -b.hz + 2 * b.hz * i / n, y = W.topAt(b, lz), s = side(sd, lz, y, 0.75, 1.5) || side(sd, lz, y, 0.25, 1.5), k;
          if (!s) for (k = 0.4; k < 2 && !s; k += 0.2) if (under(sd, lz, y, k) > y - 0.25) s = { gap: k };   // (no wall, but the ground comes up again: a pit)
          if (s && s.gap > 0.06) for (s.g = y, k = 1; k < 5; k++) s.g = Math.min(s.g, under(sd, lz, y, s.gap * k / 5));
          S.push(s && s.g < y - 0.3 ? { lz: lz, y: y - 0.03, gap: s.gap, g: s.g, open: s.open } : null);
        }
        // up to the top step, also where the wall ends before it
        var up = b.ramp[1] > b.ramp[0] ? 1 : -1, end = up > 0 ? n : 0;
        for (i = end - up * 6; up > 0 ? i <= n : i >= 0; i += up) if (!S[i] && S[i - up]) { var pz = -b.hz + 2 * b.hz * i / n, py = W.topAt(b, pz), low = Math.min(under(sd, pz, py, 0.2), under(sd, pz, py, 0.45)); if (low < py - 0.3) S[i] = { lz: pz, y: py - 0.03, gap: S[i - up].gap, g: low, open: true }; }
        for (i = 1; i < n; i++) if (!S[i] && S[i - 1] && (S[i + 1] || S[i + 2])) { var a = S[i - 1], z = S[i + 1] || S[i + 2]; S[i] = { lz: -b.hz + 2 * b.hz * i / n, y: W.topAt(b, -b.hz + 2 * b.hz * i / n) - 0.03, gap: Math.max(a.gap, z.gap), g: Math.min(a.g, z.g), open: a.open }; }   // (across a drainpipe, a lamp)
        for (i = 0; i <= n + 1; i++) { if (S[i] && from < 0) from = i; else if (!S[i] && from >= 0) { if (i - from > 1) run(S.slice(from, i), sd); from = -1; } }
      });
      function run(R, sd) {
        var x0 = b.hx - 0.03, w = 0, lo = 1e9, m = R.length - 1, h = B.bucket('stone', b.x, b.z, 'shell'), r = B.bucket('rubble', b.x, b.z, 'shell'), j;
        R.forEach(function (s) { w = Math.max(w, s.gap); lo = Math.min(lo, s.g); });
        function face(p, q, s, t) { B.quad(r, V3(p.x, s - 0.5, p.z), V3(q.x, t - 0.5, q.z), q, p, [0, s / 2 - 0.25, p.distanceTo(q) / 2, t / 2 - 0.25, p.distanceTo(q) / 2, q.y / 2, 0, p.y / 2], bc); }
        for (j = 0; j < m; j++) {
          var s = R[j], t = R[j + 1], A = P(sd * x0, s.y, s.lz), D = P(sd * x0, t.y, t.lz), E = P(sd * (b.hx + s.gap + 0.05), s.y, s.lz), F = P(sd * (b.hx + t.gap + 0.05), t.y, t.lz), u0 = s.lz / 1.2, u1 = t.lz / 1.2, v0 = x0 / 1.2, vs = (b.hx + s.gap) / 1.2, vt = (b.hx + t.gap) / 1.2;
          if (sd > 0) B.quad(h, A, D, F, E, [u0, v0, u1, v0, u1, vt, u0, vs], col); else B.quad(h, D, A, E, F, [u1, v0, u0, v0, u0, vs, u1, vt], col);
          if (s.open || t.open) { if (sd > 0) face(F, E, t.g, s.g); else face(E, F, s.g, t.g); }
        }
        var a = R[0], z = R[m], i0 = P(sd * x0, a.y, a.lz), o0 = P(sd * (b.hx + a.gap), a.y, a.lz), i1 = P(sd * x0, z.y, z.lz), o1 = P(sd * (b.hx + z.gap), z.y, z.lz);
        if (sd > 0) { face(o0, i0, a.g, a.g); face(i1, o1, z.g, z.g); } else { face(i0, o0, a.g, a.g); face(o1, i1, z.g, z.g); }
        var c = P(sd * (b.hx + w / 2), 0, (a.lz + z.lz) / 2); W.addBox({ x: c.x, z: c.z, y0: lo - 0.5, y1: Math.max(a.y, z.y), hx: w / 2 + 0.03, hz: (z.lz - a.lz) / 2, yaw: b.yaw, mat: 'stone', ramp: [a.y, z.y], kind: 'stairs', deck: true });
      }
    });
  };
  // Where a pot stands: in the middle of the tread it is over when there are steps there, else on the ground (at y still, when
  // whatever it stands on has no collision yet). Doors on stair lanes are level with their house, not with the steps outside
  K.footing = function (x, y, z, door) {
    for (var i = 0; i < K.FLIGHTS.length; i++) {
      var f = K.FLIGHTS[i], dx = x - f.x, dz = z - f.z, lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c;
      if (Math.abs(lx) > f.hw || lz < 0 || lz >= f.L) continue;
      var k = Math.floor(lz / f.run), ty = f.y + f.rise * (f.rise >= 0 ? k + 1 : k) / f.n;
      if (ty > y + 1 || ty < y - 4) continue;
      lz = (k + 0.5) * f.run; return { x: f.x + lx * f.c + lz * f.s, y: ty, z: f.z - lx * f.s + lz * f.c, step: true };
    }
    var g = W.ground(x, z, y + 0.1, 0.3).y, lo = Math.min(g, W.ground(x + 0.18, z, y + 0.1, 0.3).y, W.ground(x - 0.18, z, y + 0.1, 0.3).y, W.ground(x, z + 0.18, y + 0.1, 0.3).y, W.ground(x, z - 0.18, y + 0.1, 0.3).y);
    return { x: x, y: y - g > 3 && !door ? y : Math.max(lo, g - 0.12), z: z };
  };
  // a free-standing stair: steps, a solid body under them, a ramp box to walk on, optional side walls
  K.stair = function (x0, z0, y0, x1, z1, y1, width, opts) {
    opts = opts || {};
    var L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, lo = Math.min(y0, y1), hi = Math.max(y0, y1);
    var base = opts.base != null ? opts.base : Math.min(lo, W.terrainH(x0, z0), W.terrainH(x1, z1)) - 0.5;
    K.steps(x0, z0, y0, x1, z1, y1, width, { col: opts.col, col2: opts.col2, mat: opts.mat, depth: 0.5, cls: opts.cls });
    // the body: a wedge under the steps (two side triangles and the underside are enough)
    var c = Math.cos(yaw), s = Math.sin(yaw), hw = width / 2, bc = C(opts.sideCol || '#bdb3a2'), h = B.bucket(opts.sideMat || 'rubble', cx, cz, 'shell');
    function P(lx, y, lz) { return V3(cx + lx * c + lz * s, y, cz - lx * s + lz * c); }
    var ya = y0 - 0.45, yb = y1 - 0.45;
    [-1, 1].forEach(function (sd) {
      var a = P(sd * hw, base, -L / 2), b = P(sd * hw, base, L / 2), cA = P(sd * hw, ya, -L / 2), cB = P(sd * hw, yb, L / 2);
      if (sd > 0) B.quad(h, b, a, cA, cB, [L / 2, base / 2, 0, base / 2, 0, ya / 2, L / 2, yb / 2], bc); else B.quad(h, a, b, cB, cA, [0, base / 2, L / 2, base / 2, L / 2, yb / 2, 0, ya / 2], bc);
    });
    var e0 = y0 > y1 ? -L / 2 : L / 2, ye = hi - 0.45;   // the tall end
    if (y0 > y1) B.quad(h, P(hw, base, e0), P(-hw, base, e0), P(-hw, ye, e0), P(hw, ye, e0), [0, base / 2, width / 2, base / 2, width / 2, ye / 2, 0, ye / 2], bc);
    else B.quad(h, P(-hw, base, e0), P(hw, base, e0), P(hw, ye, e0), P(-hw, ye, e0), [0, base / 2, width / 2, base / 2, width / 2, ye / 2, 0, ye / 2], bc);
    W.addBox({ x: cx, z: cz, y0: base, y1: hi, hx: hw, hz: L / 2, yaw: yaw, mat: 'stone', ramp: [y0, y1], kind: 'stairs', deck: true });
    if (opts.strings !== false) K.STRINGS.push({ P: [[x0, z0, y0], [x1, z1, y1]], w: width, sides: opts.walls === true ? [] : opts.walls === 'L' ? [1] : opts.walls === 'R' ? [-1] : null });
    if (opts.walls) [-1, 1].forEach(function (sd) {
      if (opts.walls === 'L' && sd > 0 || opts.walls === 'R' && sd < 0) return;
      var n = Math.max(1, Math.round(L / 3.2)), wh = opts.wallH || 1.0;
      for (var k = 0; k < n; k++) {
        var ta = (k + 0.5) / n, wy = y0 + (y1 - y0) * ta, lz = -L / 2 + L * ta, lx = sd * (hw + 0.2);
        var wl = Math.abs(y1 - y0) / n;
        B.box('stucco', cx + lx * c + lz * s, base, cz - lx * s + lz * c, 0.4, wy + wl / 2 + wh - base, L / n + 0.02, yaw, { col: C(opts.wallCol || '#e6dfd0'), uvs: 3, cls: 'shell', collide: 'plaster', cover: true, kind: 'wall' });
      }
    });
  };

  // ------------------------------------------------------------------ walls
  K.wall = function (x0, z0, x1, z1, y, h, t, hex, opts) {
    opts = opts || {};
    var L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2;
    var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    var gy = Math.min(W.terrainH(x0, z0), W.terrainH(x1, z1), W.terrainH(cx, cz));
    var yb = y == null ? gy : y, lo = Math.min(yb, gy) - 0.5;
    var b = B.box(opts.mat || 'aged', cx, lo, cz, L, yb + h - lo, t || 0.4, yaw, { col: C(hex || '#e9e1d0'), collide: opts.cmat || 'plaster', cover: !opts.noCover, kind: opts.kind || 'wall', uvs: opts.uvs || 3, cls: 'shell' });
    if (opts.cap) B.box('stone', cx, yb + h, cz, L + 0.1, 0.1, (t || 0.4) + 0.14, yaw, { col: C('#e4dccb'), ao: 0, cls: 'shell', uvs: 1.5 });
    return b;
  };
  // (bullets go through balustrades and railings by their `kind`: RP.Combat.through)
  // classical balustrade (terraces): rail, plinth and turned balusters. opts: h, col, noCover, noCol (no collision), noEnds
  K.balustrade = function (x0, z0, x1, z1, y, opts) {
    opts = opts || {};
    var L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    var h = opts.h || 1.0, cc = C(opts.col || '#e8e0d2');
    B.box('stone', cx, y + h - 0.12, cz, L, 0.14, 0.34, yaw, { col: cc, ao: 0, cls: 'shell', uvs: 1.5 });
    B.box('stone', cx, y, cz, L, 0.16, 0.38, yaw, { col: cc, ao: 0, cls: 'shell', uvs: 1.5 });
    var n = Math.floor(L / 0.34);
    for (var i = 0; i < n; i++) {
      var t = (i + 0.5) / n;
      B.geo('stone', B.geos.baluster, x0 + (x1 - x0) * t, y + 0.16, z0 + (z1 - z0) * t, 0, 0.16, h - 0.3, 0.16, cc, { uvs: 1, cls: 'detail' });
    }
    var np = Math.max(1, Math.round(L / 4));   // piers (noEnds: none at the two ends, where a crossing run has its own)
    for (i = opts.noEnds ? 1 : 0; i <= (opts.noEnds ? np - 1 : np); i++) { t = i / np; B.box('stone', x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, 0.36, h + 0.06, 0.36, yaw, { col: cc, ao: 0.1, cls: 'shell', uvs: 1.5 }); }
    if (!opts.noCol) W.addBox({ x: cx, z: cz, y0: y, y1: y + h, hx: L / 2, hz: 0.17, yaw: yaw, mat: 'stone', cover: !opts.noCover, kind: 'balustrade', see: true });
  };
  // a barrel vault along local z: w wide, rising h, d long, its texture at true size. o: uvs, cls, inside (a ceiling)
  K.vault = function (mat, x, y, z, yaw, w, h, d, col, o) {
    var q = { uvs: 3, cls: 'shell', uScale: Math.PI * Math.sqrt((w * w / 4 + h * h) / 2), vScale: d }; for (var k in o) q[k] = o[k];
    B.geo(mat, q.inside ? B.geos.vault : B.geos.roofVault, x, y, z, yaw, w, h * 2, d, col, q);
  };
  // an iron railing (see-through) with a solid handrail, and collision
  K.railing = function (x0, z0, y0, x1, z1, y1, opts) {
    opts = opts || {};
    var L = Math.hypot(x1 - x0, z1 - z0), h = opts.h || 1.0, bk = B.bucket('rail', (x0 + x1) / 2, (z0 + z1) / 2);
    B.quad(bk, V3(x0, y0, z0), V3(x1, y1, z1), V3(x1, y1 + h, z1), V3(x0, y0 + h, z0), [0, 0, L, 0, L, 1, 0, 1], C('#ffffff'));
    B.geo('metal', B.geos.beam, x0, y0 + h - 0.02, z0, Math.atan2(x1 - x0, z1 - z0), 0.05, 0.03, Math.hypot(L, y1 - y0), C('#242220'), { pitch: -Math.atan2(y1 - y0, L), cls: 'detail' });
    if (!opts.noCol) W.addBox({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, y0: Math.min(y0, y1), y1: Math.max(y0, y1) + h, hx: L / 2, hz: 0.06, yaw: Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2, mat: 'metal', see: true, kind: 'railing' });
  };

  // ------------------------------------------------------------------ plants
  // The plants themselves (models, pictures, drawing) are in flora.js; this file says where they stand, what of them is
  // solid, and gives them their pots and walls. Their variety comes from private random streams, and each still uses up
  // as many numbers of the map's one shared stream as the code it replaced (K.skip), so changing a plant never moves
  // the houses and rocks placed after it.
  var FL = RP.Flora;
  K.skip = function (n) { while (n-- > 0) Math.random(); };
  function tone(r, k) { var t = 1 + (r() - 0.5) * 2 * k, w = (r() - 0.5) * k; return [t * (1 + w), t, t * (1 - w)]; }   // a plant's own shade of its colour
  // a tapering branch from (x0,y0,z0) to (x1,y1,z1), r0 its diameter at the base
  function limb(x0, y0, z0, x1, y1, z1, r0, hex, cls) {
    var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.sqrt(dx * dx + dy * dy + dz * dz);
    B.geo('bark', B.geos.limb, x0, y0, z0, Math.atan2(dx, dz), r0, L, r0, C(hex), { pitch: Math.acos(M.clamp(dy / L, -1, 1)), cls: cls || 'detail', uvs: 1 });
  }
  K.limb = limb;
  // a clipped hedge, len along x, base at y0: a dark core with leafy patches laid over it, those along the top edges
  // leaning so that the corners come out rounded
  K.hedge = function (x, y0, z, len, h, d, yaw) {
    var c = Math.cos(yaw || 0), s = Math.sin(yaw || 0), r = M.rng(Math.floor(M.hash2(x, z) * 1e9)), nx = Math.max(1, Math.round(len / 0.95)), ny = Math.max(1, Math.round(h / 0.8)), w = len / nx, i, j;
    B.box('hedge', x, y0, z, len - 0.24, h - 0.12, d - 0.24, yaw || 0, { col: C('#141c0c'), cls: 'shell', ao: 0.4 });
    function put(lx, y, lz, ax, ay, az, pw, ph) { FL.patch('hedge', x + lx * c + lz * s, y, z - lx * s + lz * c, ax * c + az * s, ay, -ax * s + az * c, pw * (r() < 0.5 ? 1.12 : -1.12), ph * 1.12, 0.9 + r() * 0.4, tone(r, 0.12)); }
    for (i = 0; i < nx; i++) {
      var lx = -len / 2 + (i + 0.5) * w;
      for (j = -1; j <= 1; j += 2) {
        for (var k = 0; k < ny; k++) put(lx, y0 + (k + 0.5) * h / ny, j * (d / 2 - 0.12), 0, 0, j, w, h / ny);
        put(lx, y0 + h - 0.1, j * (d / 2 - 0.1), 0, 0.75, j * 0.65, w, 0.4);
      }
      put(lx, y0 + h - 0.1, 0, 0, 1, 0.02, w, d);
    }
    for (j = -1; j <= 1; j += 2) for (k = 0; k < ny; k++) put(j * (len / 2 - 0.12), y0 + (k + 0.5) * h / ny, 0, j, 0, 0, d, h / ny);
    W.addBox({ x: x, z: z, y0: y0, y1: y0 + h, hx: len / 2, hz: d / 2, yaw: yaw || 0, mat: 'cloth', cover: true, kind: 'hedge' });
  };
  // How many numbers of the shared stream each kind uses up (see the top of this section)
  var TREE_DRAWS = { pine: 61, cypress: 10, palm: 9, scrub: 6, lemon: 19, olive: 17, agave: 4 };
  // wild: nobody chose this spot, so it is only noted down; what stands there in the end (K.plantWild) depends on whether
  // it was built over or paved
  K.tree = function (kind, x, z, y, wild) {
    var seed = Math.floor(Math.random() * 4294967296); K.skip(TREE_DRAWS[kind] - 1); if (wild && K.onFloor(x, z, 0.7)) return;
    var late = K.land && K.land.onRoad(x, z, 0.6); if (late && late.late) return;
    if (wild) { K.WILD.push([kind, x, z, y == null ? W.terrainH(x, z) : y, seed]); return; }
    tree(kind, x, z, y == null ? W.terrainH(x, z) : y, M.rng(seed));
  };
  // The wild plants noted down, now that the towns stand. paved(x, z): how much of the ground there is paving (a half: its
  // edge). A tree in paving gets a kerbed bed; what would have been scrub there is a pot against the nearest wall, or nothing.
  var BED = { pine: 1, cypress: 0.72, olive: 0.9, lemon: 0.7 };
  K.plantWild = function (paved) {
    K.WILD.forEach(function (w) {
      var kind = w[0], x = w[1], z = w[2], y = w[3], r = M.rng(w[4]); if (paved(x, z) < 0.5) { tree(kind, x, z, y, r); return; }
      if (BED[kind]) { if (W.blocked(x, y + 0.4, z, BED[kind] + 0.55, 1.5) || (K.land.onRoad(x, z, BED[kind] + 0.3)) || K.BEDS.some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < q[2] + BED[kind] + 1.2; })) return; var e = K.treeBed(x, z, BED[kind]); if (e != null) tree(kind, x, z, e - 0.02, r); return; }
      if (r() < 0.45) return;
      var at = hug(x, z, y); if (at) K.keepDraws(0, function () { K.pot(at.x, at.y, at.z, r); }, r());
    });
    K.WILD = [];
  };
  // the nearest spot against a wall, within 4 m, that is clear of doors, beds and other pots
  function hug(x, z, y) {
    for (var d = 0.3; d < 4; d += 0.2) for (var k = 0; k < 20; k++) {
      var a = k / 20 * Math.PI * 2, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, py = W.terrainH(px, pz), b; if (Math.abs(py - y) > 1.5) continue;
      b = W.blocked(px, py + 0.35, pz, 0.62, 1); if (!b || b === true || b.y1 < py + 1.6 || b.kind !== 'house' || W.blocked(px, py + 0.35, pz, 0.47, 1)) continue;
      if (K.land.onRoad(px, pz, 0.15) || Math.abs(W.terrainH(px + 0.4, pz) - py) > 0.12 || Math.abs(W.terrainH(px, pz + 0.4) - py) > 0.12) continue;
      if (RP.Open.doors.some(function (q) { return Math.abs(q[1] - py) < 1.6 && Math.hypot(q[0] - px, q[2] - pz) < q[3] + 0.85; }) || K.BEDS.some(function (q) { return Math.hypot(q[0] - px, q[1] - pz) < q[2] + 1.1; })) continue;
      K.BEDS.push([px, pz, 0.45]); return { x: px, y: py, z: pz };
    }
    return null;
  }
  // a big terracotta pot with a small lemon tree, an oleander or an agave in it, or two ordinary ones side by side
  var BIGPOT = [[0, 0], [0.62, 0], [0.66, 0.04], [0.86, 0.6], [0.91, 0.62], [0.91, 0.68], [0.875, 0.7], [0.94, 0.88], [1.05, 0.9], [1.09, 0.95], [1.06, 1], [0.96, 1], [0.93, 0.92], [0, 0.9]], LOWPOT = [[0.64, 0], [0.9, 0.66], [1.08, 0.9], [1.06, 1], [0.93, 1], [0.9, 0.88], [0, 0.88]], BIGG = null;   // (the second for Low)
  function bigPot() {   // its last ring and its middle are the earth in it
    var g = BIGG = K.mason.lathe('bigpot', B.lite ? LOWPOT : BIGPOT, B.lite ? 14 : 18), n = g.parameters.points.length, k = g.attributes.position.count, c = new Float32Array(k * 3), i;
    for (i = 0; i < k; i++) { var e = i % n >= n - 2; c[i * 3] = e ? 0.3 : 1; c[i * 3 + 1] = e ? 0.42 : 1; c[i * 3 + 2] = e ? 0.42 : 1; } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g;
  }
  K.pot = function (x, y, z, r, what) {   // what: that plant, whatever the dice say
    var k = r(); if (what) k = { lemon: 0.1, oleander: 0.5, agave: 0.6 }[what]; var s = 0.9 + r() * 0.25, clay = tone(r, 0.12), col = C('#a9664a').clone(); col.r *= clay[0]; col.g *= clay[1]; col.b *= clay[2];
    if (k > 0.7) { K.planter(x, y, z, 0, { pot: true }); return; }
    B.geo('clay', BIGG || bigPot(), x, y - 0.02, z, r() * 6, 0.4 * s, 0.62 * s, 0.4 * s, col, { cls: 'detail', uScale: 2.4, vScale: 1.2, aoY: y, ao: 0.25 });
    if (k < 0.36) FL.plant('lemon', x, y + 0.5 * s, z, r() * 6, 0.44 * s, 1.05, tone(r, 0.1)); else if (k < 0.56) FL.plant('oleander', x, y + 0.5 * s, z, r() * 6, 0.6 * s, 1.1, tone(r, 0.1)); else FL.plant('agave', x, y + 0.56 * s, z, r() * 6, 0.62 * s, 1, tone(r, 0.1));
    B.shade(x, y, z, 0.78 * s); W.addBox({ x: x, z: z, y0: y - 0.5, y1: y + 0.6 * s, hx: 0.36 * s, hz: 0.36 * s, mat: 'stone', kind: 'pot' });
  };
  // how far a plant's foot is sunk where the ground slopes: half of what falls away under its radius
  function sink(x, z, rad) { W.terrainN(x, z, _tn); return Math.min(0.9, rad * 0.5 * Math.sqrt(Math.max(0, 1 - _tn.y * _tn.y)) / Math.max(0.35, _tn.y)); }
  var _tn = new T.Vector3();
  function tree(kind, x, z, y, r) {
    var yaw = 0, s;
    if (kind === 'pine') {   // umbrella pine, 9.5 to 15 m
      var h = 8.5 + r() * 5, cr = 3.1 + r() * 1.3; s = (cr / 3.9 * 0.3 + h / 10.4 * 0.7) * 1.06; cr = s * 3.9; yaw = r() * 6.28;
      FL.plant('pine', x, y - 0.1, z, yaw, s, h / 10.4 / s, tone(r, 0.14)); B.shade(x, y, z, cr * 1.25);
      W.addBox({ x: x, z: z, y0: y - 1, y1: y + h * 0.8, hx: 0.3, hz: 0.3, mat: 'wood', see: true });
    } else if (kind === 'cypress') {   // 8 to 14 m
      var hc = 8 + r() * 6, cw = 1.7 + r() * 0.7; s = cw / 2; yaw = r() * 6.28;
      FL.plant('cypress', x, y - 0.15, z, yaw, s, hc / 10.6 / s, tone(r, 0.12)); B.shade(x, y, z, cw * 0.9);
      W.addBox({ x: x, z: z, y0: y - 1, y1: y + hc, hx: 0.6, hz: 0.6, mat: 'wood', see: true });
    } else if (kind === 'palm') {   // Canary palm, 6 to 9 m to the crown
      var hp = 6 + r() * 3; s = (0.9 + r() * 0.2) * 0.4 + hp / 7.5 * 0.6; yaw = r() * 6.28;
      FL.plant('palm', x, y - 0.1, z, yaw, s, hp / 7.5 / s, tone(r, 0.1)); B.shade(x, y, z, 2.4);
      W.addBox({ x: x, z: z, y0: y - 1, y1: y + hp, hx: 0.25, hz: 0.25, mat: 'wood', see: true });
    } else if (kind === 'lemon') {
      s = 0.86 + r() * 0.26; yaw = r() * 6.28; FL.plant('lemon', x, y - 0.05, z, yaw, s, 0.92 + r() * 0.16, tone(r, 0.12)); B.shade(x, y, z, s * 1.6);
    } else if (kind === 'olive') {
      s = 0.86 + r() * 0.3; yaw = r() * 6.28; FL.plant('olive', x, y - 0.05, z, yaw, s, 0.92 + r() * 0.18, tone(r, 0.12)); B.shade(x, y, z, s * 2);
    } else if (kind === 'agave') {   // or its neighbour on these rocks, the prickly pear
      s = 0.85 + r() * 0.5; yaw = r() * 6.28; FL.plant(r() < 0.35 ? 'pricklypear' : 'agave', x, y - sink(x, z, 0.4), z, yaw, s, 1, tone(r, 0.15));
    } else K.shrub(x, z, y, r, 1);
  }
  // the scrub of these cliffs (macchia): one bush, often with a second leaning on it. big: size
  var SCRUB = [['lentisk', 0.42], ['arbutus', 0.6], ['rosemary', 0.76], ['cistus', 0.88], ['broom', 1]];
  K.shrub = function (x, z, y, r, big) {
    var n = r() < 0.55 ? 2 : 1, patch = M.noise2(x * 0.045 + 7, z * 0.045 - 3) * 0.7;   // (kinds grow in drifts, not evenly mixed)
    for (var i = 0; i < n; i++) {
      var k = (patch + r() * 0.42) % 1, q = 0; while (k > SCRUB[q][1]) q++;
      var s = (0.62 + r() * 0.6) * big * (i ? 0.72 : 1), a = r() * 6.28, d = i ? 0.95 * big : 0, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, py = i ? W.terrainH(px, pz) : y;
      FL.plant(SCRUB[q][0], px, py - sink(px, pz, s), pz, r() * 6.28, s, 0.85 + r() * 0.35, tone(r, 0.2));
    }
  };
  // Bougainvillea ('boug') or ivy on a wall face (F: a frame from faceFrame()), from the ground at y0 up to top: a stem,
  // then a mass that widens as it climbs, thin at its edges, with gaps
  K.climbers = function (F, len, y0, top, kind) {
    var n = 5 + Math.floor(Math.random() * 6), u0 = (Math.random() - 0.5) * len * 0.5, r = M.rng(Math.floor(M.hash2(F.x + F.nx * 3, F.z + F.nz * 3 + y0) * 1e9)); K.skip(n * 7);
    var set = { q: [], stem: null, root: null }, H = Math.min(top - y0 - 0.3, 2.6 + n * 0.55 + r() * 1.5), a = fp(F, 0, 0, 0), b = fp(F, 0, 0, 1), nx = b.x - a.x, nz = b.z - a.z, lim = len / 2 - 0.45, boug = kind === 'boug', q, u, y;
    u0 = M.clamp(u0, -lim, lim); a = fp(F, u0, y0, 0.08); b = fp(F, u0 + 0.12, y0 + Math.min(H - 0.4, 2.2), 0.1); set.stem = [a.x, a.y - 0.1, a.z, b.x, b.y, b.z]; set.nx = nx; set.nz = nz; set.root = fp(F, u0, y0 + (boug ? 1.5 : 0.35), 0.03); K.CLIMB.push(set);
    for (y = boug ? 1.5 : 0.35; y < H; y += 0.78) {
      var t = y / H, half = boug ? 0.5 + 1.6 * Math.sin(Math.min(1, t * 1.15) * 2.2) : 1.5 - 0.7 * t;
      for (u = -half; u <= half + 0.01; u += 0.8) {
        var e = Math.abs(u) / (half + 0.01); if (r() < 0.12 + 0.5 * e * e * e) continue;
        q = u0 + u + (r() - 0.5) * 0.35; if (Math.abs(q) > lim) continue;
        var p = fp(F, q, y0 + y + (r() - 0.5) * 0.35, 0.03), sz = 1.0 + r() * 0.35, tl = (r() - 0.5) * 0.4;
        set.q.push([boug ? 'boug' : 'ivy', p.x, p.y, p.z, nx - nz * tl, 0.12, nz + nx * tl, sz * (r() < 0.5 ? 1 : -1), sz, (boug ? 0.8 + 0.7 * t : 0.9) + r() * 0.4, tone(r, 0.12)]);
      }
    }
  };
  // once every window, door and shop is in its place: the climbers, cut back round them. What no longer hangs together with
  // the foot of its plant is gone, and so is a plant that would have to start in front of a door
  K.growClimbers = function () {
    var op = {}, c = 6;
    RP.Open.each(function (x, y, z, yaw, w, h) { var k = Math.floor(x / c) + '|' + Math.floor(z / c); (op[k] || (op[k] = [])).push([x, y, z, Math.sin(yaw), Math.cos(yaw), w / 2 + 0.36, h + 0.4]); });
    K.HUNG.forEach(function (q) { var k = Math.floor(q[0] / c) + '|' + Math.floor(q[2] / c); (op[k] || (op[k] = [])).push(q); });
    function free(p, nx, nz) {
      var i0 = Math.floor(p[1] / c), k0 = Math.floor(p[3] / c);
      for (var i = i0 - 1; i <= i0 + 1; i++) for (var k = k0 - 1; k <= k0 + 1; k++) { var l = op[i + '|' + k] || []; for (var j = 0; j < l.length; j++) { var o = l[j], dx = p[1] - o[0], dz = p[3] - o[2]; if (o[3] * nx + o[4] * nz > 0.8 && Math.abs(dx * nx + dz * nz) < 0.8 && Math.abs(dx * nz - dz * nx) < o[5] && p[2] > o[1] - 0.4 && p[2] < o[1] + o[6]) return false; } }
      return true;
    }
    K.CLIMB.forEach(function (s) {
      var left = s.q.filter(function (p) { return free(p, s.nx, s.nz); }), at = [[0, s.root.x, s.root.y, s.root.z]], kept = [], i;
      while (at.length) { var a = at.pop(); left = left.filter(function (p) { if (Math.hypot(p[1] - a[1], p[2] - a[2], p[3] - a[3]) > 1.25) return true; at.push(p); kept.push(p); return false; }); }
      if (kept.length < Math.min(3, s.q.length)) return;
      i = s.stem; limb(i[0], i[1], i[2], i[3], i[4], i[5], 0.09, '#6b5a48', 'detail'); kept.forEach(function (p) { FL.patch.apply(FL, p); });
    });
  };
  // plants hanging over a garden wall from (x0,z0) to (x1,z1), its top at y; (nx,nz) points to the street
  K.overWall = function (x0, z0, x1, z1, y, nx, nz, kind) {
    var L = Math.hypot(x1 - x0, z1 - z0), r = M.rng(Math.floor(M.hash2(x0 * 1.7, z0 * 1.3) * 1e9)), w = Math.min(L * 0.85, 2.6 + r() * 2.4), m = 0.5 + (r() - 0.5) * (1 - w / L), n = Math.max(2, Math.round(w / 0.85));
    for (var i = 0; i < n; i++) {
      var t = m + ((i + 0.5) / n - 0.5) * w / L, px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t, e = 1 - Math.abs((i + 0.5) / n - 0.5) * 2, c = tone(r, 0.12), dn = 1 + Math.floor(r() * 1.6 * (0.4 + e));
      FL.patch(kind, px, y + 0.04, pz, nx * 0.25, 1, nz * 0.25, 1.15, 0.85, 1.2 + e * 0.8, c);
      for (var k = 0; k < dn; k++) FL.patch(kind, px + nx * 0.24, y - 0.28 - k * 0.72, pz + nz * 0.24, nx, 0.15, nz, 1.05 + r() * 0.2, 1, 1.1 - k * 0.3, c);
    }
  };
  // A pot plant: a terracotta pot on the ground (pot: true) or a trough on a balcony. green: leaves only (a clipped ball
  // on a stem, trailing ivy or an agave), else geraniums
  var POT = null, POT2 = null;   // (POT2: a plain one for roofs, opts.far)
  K.planter = function (x, y, z, yaw, opts) {
    opts = opts || {}; K.skip(2);
    var r = M.rng(Math.floor(M.hash2(x * 1.31, z * 0.77 + y) * 1e9)), clay = tone(r, 0.1), col = C('#b0694a').clone(); col.r *= clay[0]; col.g *= clay[1]; col.b *= clay[2];
    if (opts.pot) {
      if (opts.far && !POT2) POT2 = K.mason.lathe('pot2', B.lite ? [[0.18, 0], [0.303, 0.46], [0.29, 0.515], [0, 0.47]] : [[0.18, 0], [0.262, 0.4], [0.303, 0.42], [0.303, 0.515], [0.25, 0.5], [0, 0.46]], 8);
      if (!POT) POT = K.mason.lathe('pot', B.lite ? [[0.175, 0], [0.262, 0.4], [0.303, 0.42], [0.303, 0.515], [0.25, 0.49], [0, 0.46]] : [[0, 0], [0.165, 0], [0.185, 0.03], [0.262, 0.39], [0.262, 0.405], [0.3, 0.415], [0.306, 0.5], [0.29, 0.515], [0.262, 0.51], [0.255, 0.46], [0, 0.455]], 14);
      var s = 0.9 + r() * 0.35, green = opts.green == null ? M.hash2(x, z) < 0.5 : opts.green, k = r(), ft = opts.far ? null : K.footing(x, y, z, opts.door);
      if (opts.door && !ft.step && y - ft.y > 0.6) return;   // (beside a door: not down in a gap between house and stair)
      if (ft) { x = ft.x; y = ft.y; z = ft.z; }
      B.geo('clay', opts.far ? POT2 : POT, x, y, z, r() * 6, s, s, s, col, { cls: 'detail', uScale: 1.7, vScale: 0.9, aoY: y, ao: 0.25 });
      if (green && k < 0.55) FL.plant('topiary', x, y + 0.46 * s, z, r() * 6, s * (0.85 + r() * 0.2), 1, tone(r, 0.1));
      else if (green && k < 0.8) FL.plant('potIvy', x, y + 0.48 * s, z, r() * 6, s * 0.95, 1, tone(r, 0.1));
      else if (green) FL.plant('agave', x, y + 0.45 * s, z, r() * 6, s * 0.62, 1, tone(r, 0.1));
      else FL.plant(k < 0.6 ? 'gerRed' : 'gerPink', x, y + 0.45 * s, z, r() * 6, s * 0.98, 0.9 + r() * 0.3, tone(r, 0.08));
      B.shade(x, y, z, 0.62 * s); if (!opts.far) W.addBox({ x: x, z: z, y0: y - 0.5, y1: y + 0.52 * s, hx: 0.25 * s, hz: 0.25 * s, mat: 'stone', kind: 'pot' });
    } else {
      B.box('clay', x, y, z, 0.62, 0.22, 0.24, yaw, { col: col, ao: 0.2, cls: 'detail' });
      var c = Math.cos(yaw || 0), sn = Math.sin(yaw || 0), g = M.hash2(x, z) < 0.5 ? 'gerPink' : 'gerRed';
      for (var i = -1; i <= 1; i += 2) FL.plant(r() < 0.18 ? 'potIvy' : g, x + c * i * 0.16, y + 0.17, z - sn * i * 0.16, r() * 6, 0.42 + r() * 0.14, 1, tone(r, 0.08));
    }
  };
  // Run fn on a private random stream, using up exactly n numbers of the shared one (what the code it replaced drew),
  // so changing how something is built never moves the houses, rocks and plants placed after it.
  // (n 0: nothing drawn; the private stream is seeded from seed, e.g. a hash of where the thing stands)
  K.keepDraws = function (n, fn, seed) {
    var shared = Math.random;
    seed = n > 0 ? Math.floor(shared() * 4294967296) : Math.floor((seed || 0.5) * 4294967296);
    for (var q = 1; q < n; q++) shared();
    Math.random = M.rng(seed);
    try { return fn(); } finally { Math.random = shared; }
  };
  // A pergola built like one: a post at every crossing of the grid (standing on the ground under it when follow is
  // set, so on a slope the frame follows the slope and stays head-high), main beams laid post-top to post-top along
  // its depth, cross pieces resting on the main beams every 70 cm and overhanging them, and vines along the cross
  // pieces and up some posts (lemons: fruit hanging under the leaves). x, z its centre; w across (local x), d along
  // (local z); y the ground (or floor) level; opts: h (clear height, default 2.5), cols/rows (spans across and along),
  // stone (plaster pillars, solid unless noCol), follow, collide (wooden posts solid too), vines: false, lemons, draws (shared random numbers to
  // use up: by default what the old builder drew), fill (0..1: how closely the leaves cover it, default 0.8). (Until December 2026 the beams and posts were laid on separate
  // grids at one fixed height, so on the terraces beams floated across the stair path at head height.)
  var _pg = { post: null };
  K.pergola = function (x, z, w, d, y, yaw, opts) {
    opts = opts || {};
    var nl = Math.round(w * d / 9), draws = opts.draws != null ? opts.draws : nl * (opts.lemons ? 6 : 4);
    return K.keepDraws(draws, function () { pergola(x, z, w, d, y, yaw, opts); }, M.hash2(x * 0.37, z * 0.41));
  };
  function pergola(x, z, w, d, y, yaw, opts) {
    var r = Math.random, c = Math.cos(yaw || 0), s = Math.sin(yaw || 0), h = opts.h || 2.5, i, j;
    var nx = opts.cols || Math.max(1, Math.round(w / 3.2)), nz = opts.rows || Math.max(1, Math.round(d / 3.2));
    var pc = opts.col || '#7a5f44', bc = C(pc), BT = 0.13, RT = 0.07;
    function wp(lx, lz) { return { x: x + lx * c + lz * s, z: z - lx * s + lz * c }; }
    // post tops (world): ground under the post (or the given level) + clear height
    var top = [];
    for (i = 0; i <= nx; i++) {
      top[i] = [];
      for (j = 0; j <= nz; j++) {
        var lx = -w / 2 + w * i / nx, lz = -d / 2 + d * j / nz, q = wp(lx, lz);
        var g = opts.follow ? W.terrainH(q.x, q.z) : y;
        if (opts.follow && Math.abs(g - y) > 2.2) g = y;
        top[i][j] = { x: q.x, z: q.z, g: g, y: g + h, lx: lx, lz: lz };
        if (opts.stone) B.box('stucco', q.x, g - 0.1, q.z, 0.4, h + 0.1, 0.4, yaw, { col: C('#efe9dc'), cls: 'shell', collide: opts.noCol ? null : 'plaster', kind: 'pillar', uvs: 3 });
        else {
          limb(q.x, g - 0.1, q.z, q.x, g + h, q.z, 0.15, pc, 'detail');
          if (opts.collide) W.addBox({ x: q.x, z: q.z, y0: g, y1: g + h, hx: 0.08, hz: 0.08, mat: 'wood', see: true, kind: 'post' });
        }
      }
    }
    // main beams: along the depth on each line of posts, from top to top, overhanging both ends by 0.25 m
    for (i = 0; i <= nx; i++) for (j = 0; j < nz; j++) {
      var a = top[i][j], e = top[i][j + 1], ex0 = j === 0 ? 0.25 : 0, ex1 = j === nz - 1 ? 0.25 : 0;
      beam(a.x, a.y, a.z, e.x, e.y, e.z, BT, BT, bc, ex0, ex1);
    }
    // cross pieces: every ~0.7 m along the depth, resting on the beams (height read off each beam where they cross)
    var nr = Math.max(2, Math.round(d / (B.lite ? 1.1 : 0.7)));
    for (var k = 0; k <= nr; k++) {
      var u = k / nr, jj = Math.min(nz - 1, Math.floor(u * nz)), f = u * nz - jj;
      var A = top[0], Z = top[nx];
      var ya = A[jj].y + (A[jj + 1].y - A[jj].y) * f + BT, yz = Z[jj].y + (Z[jj + 1].y - Z[jj].y) * f + BT;
      var pa = wp(-w / 2, -d / 2 + d * u), pz2 = wp(w / 2, -d / 2 + d * u);
      beam(pa.x, ya, pa.z, pz2.x, yz, pz2.z, RT, RT * 1.4, bc, 0.3, 0.3);
    }
    // the roof of leaves lies on the cross pieces, a metre square a piece, following the frame's slope, with holes for the
    // sun to fall through (lemons: fruit hanging under it)
    if (opts.vines !== false) {
      var roofAt = function (u, v) { var j = Math.min(nz - 1, Math.floor(v * nz)), f = v * nz - j, a = top[0][j].y + (top[0][j + 1].y - top[0][j].y) * f, b = top[nx][j].y + (top[nx][j + 1].y - top[nx][j].y) * f; return a + (b - a) * u + BT + RT * 1.4; };
      var cu = Math.max(1, Math.round(w / 0.98)), cv = Math.max(1, Math.round(d / 0.98)), fill = opts.fill || 0.8;
      for (i = 0; i < cu; i++) for (j = 0; j < cv; j++) {
        var u0 = (i + 0.5) / cu, v0 = (j + 0.5) / cv, q0 = wp((u0 - 0.5) * w, (v0 - 0.5) * d);
        if (r() * 0.5 + M.noise2(q0.x * 0.55, q0.z * 0.55) * 0.5 > fill * 0.86) continue;
        var ha = roofAt(u0, v0), gu = (roofAt(Math.min(1, u0 + 0.02), v0) - roofAt(Math.max(0, u0 - 0.02), v0)) / (0.04 * w), gv = (roofAt(u0, Math.min(1, v0 + 0.02)) - roofAt(u0, Math.max(0, v0 - 0.02))) / (0.04 * d);
        FL.patch(opts.lemons ? 'lemonroof' : 'vine', q0.x + (r() - 0.5) * 0.2, ha + 0.02, q0.z + (r() - 0.5) * 0.2, -gu * c - gv * s + s * 0.02, 1, gu * s - gv * c + c * 0.02, 1.02 * (r() < 0.5 ? 1 : -1), 1.02 * (r() < 0.5 ? 1 : -1), 0.85 + r() * 0.5, tone(r, 0.12));
      }
    }
    // a vine up some posts
    if (opts.vines !== false && !opts.stone) for (i = 0; i <= nx; i++) for (j = 0; j <= nz; j++) {
      if (r() < 0.55) continue;
      var pt = top[i][j];
      FL.plant('postvine', pt.x, pt.g, pt.z, r() * 6, 0.9 + r() * 0.3, h / (0.9 + r() * 0.3), tone(r, 0.12));
    }
  }
  // a beam (rectangular section ww x hh, laid on its underside) from point a to point b, extended past a by e0 and
  // past b by e1
  function beam(ax, ay, az, bx, by, bz, ww, hh, col, e0, e1) {
    var dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.sqrt(dx * dx + dy * dy + dz * dz), ux = dx / L, uy = dy / L, uz = dz / L;
    ax -= ux * (e0 || 0); ay -= uy * (e0 || 0); az -= uz * (e0 || 0); L += (e0 || 0) + (e1 || 0);
    B.geo('bark', B.geos.beam, ax, ay, az, Math.atan2(dx, dz), ww, hh, L, col, { pitch: -Math.asin(M.clamp(uy, -1, 1)), cls: 'detail', uvs: 1 });
  }
  K.beam = beam;

  // ------------------------------------------------------------------ buildings (the houses themselves are in houses.js)
  // a face frame: centre x,z; yaw; lx,lz the face's centre in house space; nx,nz its outward normal in house space
  function faceFrame(x, z, c, s, lx, lz, nx, nz) { return { x: x, z: z, c: c, s: s, lx: lx, lz: lz, nx: nx, nz: nz, tx: nz, tz: -nx, yaw: 0 }; }
  function fp(F, u, y, o) { var px = F.lx + F.tx * u + F.nx * o, pz = F.lz + F.tz * u + F.nz * o; return V3(F.x + px * F.c + pz * F.s, y, F.z - px * F.s + pz * F.c); }
  // a rectangle on a face from u0..u1 along it, y0..y1, pushed out by o
  function fq(mat, F, u0, u1, y0, y1, colr, o, uv, cls, c2) {
    var bk = B.bucket(mat, F.x, F.z, cls);
    B.quad(bk, fp(F, u0, y0, o), fp(F, u1, y0, o), fp(F, u1, y1, o), fp(F, u0, y1, o), uv || [u0, y0, u1, y0, u1, y1, u0, y1], colr, colr, c2 || colr, c2 || colr);
  }
  K.faceFrame = faceFrame; K.fq = fq; K.fp = fp;
  var hipCache = {};
  K.hipGeo = function (w, d, h) {
    var k = w.toFixed(1) + '|' + d.toFixed(1) + '|' + h.toFixed(1); if (hipCache[k]) return hipCache[k];
    var r = Math.min(w, d) / 2, hw = w / 2, hd = d / 2, rx = Math.max(0, hw - r), rz = Math.max(0, hd - r);
    var p = [-hw, 0, -hd, hw, 0, -hd, hw, 0, hd, -hw, 0, hd, -rx, h, -rz, rx, h, -rz, rx, h, rz, -rx, h, rz];
    var idx = [3, 2, 6, 3, 6, 7, 1, 0, 4, 1, 4, 5, 2, 1, 5, 2, 5, 6, 0, 3, 7, 0, 7, 4];
    var g = new T.BufferGeometry(), pos = [], uv = [];
    for (var i = 0; i < idx.length; i++) {
      var j = idx[i] * 3, f = Math.floor(i / 6), along = f < 2 ? p[j] : p[j + 2], up = Math.hypot(p[j + 1], (f < 2 ? Math.abs(p[j + 2]) - hd : Math.abs(p[j]) - hw));
      pos.push(p[j], p[j + 1], p[j + 2]); uv.push(along * 0.6, up * 0.6);
    }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    return (hipCache[k] = g);
  };

  // an arcade (portico) in front of a row of buildings: piers, round arches, a terrace on top.
  // from (x0,z0) to (x1,z1) along the building line; out: depth toward the open side (left of the direction a->b)
  K.arcade = function (x0, z0, x1, z1, y, out, opts) {
    opts = opts || {};
    var L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / (opts.bay || 3.6))), dx = (x1 - x0) / L, dz = (z1 - z0) / L, ox = dz, oz = -dx;
    var yaw = Math.atan2(dx, dz) + Math.PI / 2, h = opts.h || 3.4, wc = C(opts.col || '#efe6d3'), bw = L / n;
    for (var i = 0; i <= n; i++) {
      var px = x0 + dx * L * i / n + ox * (out - 0.3), pz = z0 + dz * L * i / n + oz * (out - 0.3);
      var gy = Math.min(y, W.terrainH(px, pz) - 0.05);   // (down to the ground where the row runs past the end of a square)
      B.box('stone', px, gy, pz, 0.62, h - 0.9 + y - gy, 0.62, yaw, { col: C('#e4dccd'), collide: 'stone', cover: true, kind: 'pillar', cls: 'shell', uvs: 1.5 });
      B.box('stone', px, y + h - 0.95, pz, 0.78, 0.14, 0.78, yaw, { col: C('#efe9dc'), ao: 0, cls: 'detail', uvs: 1.5 });
    }
    // the arch wall above the piers: each bay a real opening (a panel cut to the arch on both faces, the curved
    // underside between them), so you look through into the shade of the arcade
    var yo = Math.atan2(ox, oz), rise = Math.min(1.25, bw * 0.31), wd = Cv(opts.col || '#efe6d3', 0.8);
    for (i = 0; i < n; i++) {
      var mx0 = x0 + dx * L * (i + 0.5) / n + ox * (out - 0.3), mz0 = z0 + dz * L * (i + 0.5) / n + oz * (out - 0.3);
      B.geo('aged', K.archGeo(bw, 1.5, rise), mx0 + ox * 0.25, y + h - 0.9, mz0 + oz * 0.25, yo, 1, 1, 1, wc, { cls: 'shell', uvs: 3 });
      B.geo('aged', K.archGeo(bw, 1.5, rise), mx0 - ox * 0.25, y + h - 0.9, mz0 - oz * 0.25, yo + Math.PI, 1, 1, 1, wd, { cls: 'shell', uvs: 3 });
      B.geo('aged', K.archSoffit(bw, rise, 0.5), mx0, y + h - 0.9, mz0, yo, 1, 1, 1, wd, { cls: 'shell', uvs: 3 });
    }
    // the two end faces of the band
    [[x0 - dx * 0.31, z0 - dz * 0.31], [x1 + dx * 0.31, z1 + dz * 0.31]].forEach(function (e2) {
      B.box('aged', e2[0] + ox * (out - 0.3), y + h - 0.9, e2[1] + oz * (out - 0.3), 0.02, 1.5, 0.5, yaw, { col: wc, ao: 0.1, uvs: 3, cls: 'shell', noTop: true });
    });
    // roof slab (a terrace) and its ceiling
    var mx = (x0 + x1) / 2 + ox * out / 2, mz = (z0 + z1) / 2 + oz * out / 2;
    B.box('aged', mx, y + h + 0.6, mz, L + 0.6, 0.28, out + 0.3, yaw, { col: wc, uvs: 3, cls: 'shell', bottom: true, ao: 0.2, topMat: 'paving' });
    W.addBox({ x: mx, z: mz, y0: y + h + 0.5, y1: y + h + 0.9, hx: L / 2 + 0.3, hz: out / 2 + 0.15, yaw: yaw, mat: 'plaster', kind: 'roof' });
    if (opts.rail !== false) K.railing(x0 + ox * out, z0 + oz * out, y + h + 0.88, x1 + ox * out, z1 + oz * out, y + h + 0.88, { noCol: true });
  };
  // houses along both sides of a road (pts [[x,z,y],...], width w): tight frontage, shops on the ground floor
  // The ground a town was laid out on. When a street is graded anew the houses beside it must keep their places, and
  // their share of the map's random stream, so what decides those asks for the height as it was (the map sets this; the
  // houses themselves stand on the ground as it is)
  K.was = function (x, z) {
    for (var i = 0; i < K.OLD.length; i++) { var q = K.OLD[i], hf = W.hf, y; if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) continue; W.hf = q.hf; y = W.terrainH(x, z); W.hf = hf; return y; }
    return W.terrainH(x, z);
  };
  K.asWas = function (x, z, fn) { for (var i = 0; i < K.OLD.length; i++) { var q = K.OLD[i], hf = W.hf; if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) continue; W.hf = q.hf; fn(); W.hf = hf; return; } fn(); };
  // b: bounds (even numbers) of a piece of ground that has been shaped anew since; pads and roads as they were
  K.laidOut = function (b, pads, roads) { var now = K.land; K.OLD.push({ x0: b.x0 + 2, z0: b.z0 + 2, x1: b.x1 - 2, z1: b.z1 - 2, hf: K.makeLand({ bounds: b, cell: 2, base: now.def.base, pads: pads, roads: roads }).hf }); K.land = now; };
  K.frontage = function (pts, w, rnd, opts) {
    opts = opts || {};
    var placed = 0;
    for (var k = opts.from || 0; k < Math.min(pts.length - 1, opts.to == null ? 1e9 : opts.to); k++) {
      var a = pts[k], b = pts[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = Math.atan2(b[0] - a[0], b[1] - a[1]);
      var nx = Math.cos(dir), nz = -Math.sin(dir), u = 0, rowId = K.occId; K.occId += 3;
      while (u < L - 2) {
        var hwid = (opts.minW || 6) + rnd() * (opts.varW || 4), t = (u + hwid / 2) / L;
        for (var side = -1; side <= 1; side += 2) {
          if (opts.side && opts.side !== side) continue;
          var d = (opts.minD || 8) + rnd() * 3, off = w / 2 + 0.8 + d / 2;
          var x = a[0] + (b[0] - a[0]) * t + nx * off * side, z = a[1] + (b[1] - a[1]) * t + nz * off * side;
          var yaw = dir + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
          if (!K.occFree(x, z, hwid - 0.2, d, yaw, 0.1, 0.3, rowId + side)) {
            // no room for a house: a garden wall keeps the street closed in (unless a lane or a square opens here)
            if (opts.walls === false) continue;
            var wo = w / 2 + 0.75, t0 = u / L, t1 = Math.min(1, (u + hwid) / L), clear = true;
            var wx0 = a[0] + (b[0] - a[0]) * t0 + nx * wo * side, wz0 = a[1] + (b[1] - a[1]) * t0 + nz * wo * side, wx1 = a[0] + (b[0] - a[0]) * t1 + nx * wo * side, wz1 = a[1] + (b[1] - a[1]) * t1 + nz * wo * side;
            for (var q = 0; q <= 6 && clear; q++) {
              var qx = wx0 + (wx1 - wx0) * q / 6, qz = wz0 + (wz1 - wz0) * q / 6, qo = K.occ[occIdx(qx, qz)];
              if (K.land.onRoad(qx, qz, 0.5) || K.land.onRoad(qx + nx * side * 1.5, qz + nz * side * 1.5, 0.5) || (qo && qo !== 2)) clear = false;
            }
            if (clear && Math.hypot(wx1 - wx0, wz1 - wz0) > 1.5) {
              var wy = Math.min(a[2] + (b[2] - a[2]) * t0, a[2] + (b[2] - a[2]) * t1), wh = 2.3 + Math.abs(b[2] - a[2]) * (t1 - t0);
              K.wall(wx0, wz0, wx1, wz1, wy, wh, 0.45, rnd() < 0.5 ? '#e6dccb' : '#d9cdb6', { cap: true, mat: rnd() < 0.4 ? 'rubble' : 'aged', cmat: 'stone', uvs: 2.6 });
              if (rnd() < 0.6) { var bg = rnd() < 0.5; K.skip(4); K.overWall(wx0, wz0, wx1, wz1, wy + wh, -nx * side, -nz * side, bg ? 'boug' : 'ivy'); }
              if (rnd() < 0.3) K.tree(rnd() < 0.5 ? 'lemon' : 'olive', (wx0 + wx1) / 2 + nx * side * 2.6, (wz0 + wz1) / 2 + nz * side * 2.6);
            }
            continue;
          }
          var pal = opts.palette || K.WALLS;
          K.house(x, z, hwid - 0.15, d, yaw, { floors: (opts.minF || 3) + Math.floor(rnd() * (opts.varF || 3)), wall: pal[Math.floor(rnd() * pal.length)], shutter: K.SHUTTERS[Math.floor(rnd() * K.SHUTTERS.length)],
            roof: opts.roofs ? opts.roofs(rnd) : rnd() < 0.3 ? 'vault' : 'flat', shop: rnd() < (opts.shops == null ? 0.5 : opts.shops) ? true : null, arched: rnd() < 0.3, laundry: 0.35, balc: opts.balc, palette: pal,
            base: W.terrainH(x - nx * side * (d / 2 + 0.8), z - nz * side * (d / 2 + 0.8)), laid: K.was(x - nx * side * (d / 2 + 0.8), z - nz * side * (d / 2 + 0.8)) });
          K.occMark(x, z, hwid, d, yaw, 0.2, rowId + side); placed++;
        }
        u += hwid;
      }
    }
    return placed;
  };
  // houses scattered up a slope in rows along the contours, each facing downhill.
  // region: { x0, x1, z0, z1, ok(x, z, h) -> bool }, opts: rowStep, minW, palette, floors [min, var], roofs(rnd) -> kind
  K.fillSlope = function (reg, rnd, opts) {
    opts = opts || {};
    var n = 0, pal = opts.palette || K.WALLS, nrm = new T.Vector3();
    for (var z = reg.z1; z > reg.z0; z -= (opts.rowStep || 7.5)) {
      for (var x = reg.x0; x < reg.x1; x += (opts.minStep || 6.5) + rnd() * (opts.varStep || 4)) {
        var xx = x + (rnd() - 0.5) * 4, zz = z + (rnd() - 0.5) * 4, h0 = K.was(xx, zz);
        if (h0 < (opts.minH || 3) || h0 > (opts.maxH || 95)) continue;
        if (reg.ok && !reg.ok(xx, zz, h0)) continue;
        nrm.set(K.was(xx - 0.6, zz) - K.was(xx + 0.6, zz), 1.2, K.was(xx, zz - 0.6) - K.was(xx, zz + 0.6)).normalize();
        if (nrm.y < (opts.minNy || 0.42)) continue;
        var w2 = (opts.minW || 6) + rnd() * (opts.varW || 5), d2 = (opts.minD || 6) + rnd() * (opts.varD || 4);
        var yaw2 = Math.atan2(nrm.x, nrm.z);   // face downhill
        if (opts.faceTo) { var fa = Math.atan2(opts.faceTo[0] - xx, opts.faceTo[1] - zz); yaw2 = nrm.y > 0.97 ? fa : yaw2 + M.wrap(fa - yaw2) * (opts.facePull || 0.3); }
        yaw2 = Math.round(yaw2 / (Math.PI / 8)) * (Math.PI / 8);
        if (!K.occFree(xx, zz, w2, d2, yaw2, opts.gap == null ? 0.8 : opts.gap)) continue;
        if (opts.gaps !== false && M.noise2(xx * 0.04, zz * 0.04) < 0.22 && (!reg.core || !reg.core(xx, zz))) continue;   // gaps of garden and rock
        var fl = opts.floors || [2, 3];
        K.house(xx, zz, w2, d2, yaw2, { floors: fl[0] + Math.floor(rnd() * fl[1]), wall: pal[Math.floor(rnd() * pal.length)], shutter: K.SHUTTERS[Math.floor(rnd() * K.SHUTTERS.length)],
          roof: opts.roofs ? opts.roofs(rnd) : (rnd() < 0.35 ? 'vault' : (rnd() < 0.12 ? 'tile' : (rnd() < 0.04 ? 'dome' : 'flat'))), arched: rnd() < 0.25, balc: opts.balc, noPlinth: rnd() < 0.5, palette: pal });
        K.occMark(xx, zz, w2, d2, yaw2, opts.mark == null ? 0.6 : opts.mark); n++;
        if (rnd() < (opts.trees == null ? 0.35 : opts.trees)) {
          var tx = xx + (rnd() - 0.5) * 10 + Math.sin(yaw2) * (d2 / 2 + 2), tz = zz + Math.cos(yaw2) * (d2 / 2 + 2);
          if (!K.occAt(tx, tz) && !K.land.onRoad(tx, tz, 1, true)) K.tree(rnd() < 0.5 ? 'lemon' : 'olive', tx, tz);
        }
      }
    }
    return n;
  };

  // ------------------------------------------------------------------ street furniture and props
  // a cast-iron street lamp: a fluted foot, a slim tapering post with a collar, and a six-sided lantern that widens
  // upward under a pointed cap (it glows at dusk)
  var LG = null;
  function lampGeos() {
    if (LG) return LG;
    LG = { foot: new T.CylinderGeometry(0.085, 0.17, 0.62, B.lite ? 5 : 8, 1, B.lite).translate(0, 0.31, 0), post: new T.CylinderGeometry(0.04, 0.06, 2.95, B.lite ? 4 : 6, 1, B.lite).translate(0, 1.475, 0),
      glass: new T.CylinderGeometry(0.175, 0.105, 0.36, 6).translate(0, 0.18, 0), cap: new T.ConeGeometry(0.23, 0.2, 6).translate(0, 0.1, 0),
      ring: new T.CylinderGeometry(0.1, 0.1, 0.07, 8).translate(0, 0.035, 0), knob: new T.ConeGeometry(0.035, 0.16, 5).translate(0, 0.03, 0) };
    return LG;
  }
  // something that gives light after sunset (what each kind gives: RP.Lamps.KINDS, lamplight.js)
  K.light = function (x, y, z, kind, k) { var v = V3(x, y, z); v.kind = kind; v.k = k || 1; K.LAMPS.push(v); };
  K.lamp = function (x, z, y, opts) {
    y = y == null ? W.terrainH(x, z) : y;
    var dk = C('#1f1c1a'), G = lampGeos();
    B.geo('metal', G.foot, x, y, z, 0, 1, 1, 1, dk, { cls: 'detail' });
    B.geo('metal', G.post, x, y + 0.6, z, 0, 1, 1, 1, dk, { cls: 'shell' });
    if (!B.lite) B.geo('metal', G.ring, x, y + 3.5, z, 0, 1.25, 1, 1.25, dk, { cls: 'detail' });
    B.geo('lamp', G.glass, x, y + 3.57, z, 0.26, 1, 1, 1, C('#ffffff'), { cls: 'flat' });
    B.geo('metal', G.cap, x, y + 3.93, z, 0.26, 1, 1, 1, dk, { cls: 'detail' });
    if (!B.lite) B.geo('metal', G.knob, x, y + 4.15, z, 0, 1, 1, 1, dk, { cls: 'detail' });
    K.light(x, y + 3.75, z, 'street');
    B.shade(x, y, z, 0.42);
    W.addBox({ x: x, z: z, y0: y, y1: y + 3.8, hx: 0.09, hz: 0.09, mat: 'metal', see: true });
  };
  // small parts of a thing standing at (x, z) and turned by yaw: put(mat, lx, y, lz, w, h, d, col, opts) lays a box at (lx, lz) in its own frame
  function partsAt(x, z, yaw) {
    var c = Math.cos(yaw), s = Math.sin(yaw);
    return function (mat, lx, y, lz, w, h, d, col, o) { o = o || {}; o.col = col; o.cls = 'detail'; if (o.ao == null) o.ao = 0; B.box(mat, x + lx * c + lz * s, y, z - lx * s + lz * c, w, h, d, yaw, o); };
  }
  function turned(name, P, n) { return K.mason.lathe(name, P, n); }
  function shaded(hex, k) { var c = C(hex); return new T.Color(c.r * k, c.g * k, c.b * k); }
  // a packing case: boards inside a frame of battens, a brace across each side
  K.crate = function (x, z, yaw, h, hex, y) {
    y = y == null ? W.ground(x, z, W.terrainH(x, z) + 1).y : y; h = h || 1; yaw = yaw || 0; hex = hex || '#a98a63';
    var put = partsAt(x, z, yaw), c = Math.cos(yaw), s = Math.sin(yaw), fr = shaded(hex, 0.86), br = shaded(hex, 0.95), i, k, t = 0.026, a = 0.55, b = 0.09;
    put('wood', 0, y + 0.02, 0, 1.1 - 2 * t, h - 0.04, 1.1 - 2 * t, C(hex), { uvs: 0.9, ao: 0.25 });
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) { put('timber', q[0] * (a - b / 2), y, q[1] * (a - b / 2), b, h, b, fr, { uvs: 0.7 }); });
    for (i = 0; i < 4; i++) {
      var sx = [0, 1, 0, -1][i], sz = [1, 0, -1, 0][i], w = 1.1 - 2 * b;
      [0.012, h - b - 0.004].forEach(function (yy) { put('timber', sx * (a - t / 2), y + yy, sz * (a - t / 2), sx ? t : w, b, sx ? w : t, fr, { uvs: 0.7, bottom: true }); });
      // the brace: a flat board from one bottom corner to the other top corner
      var hw = w / 2, y0 = y + b, y1 = y + h - b, L = Math.hypot(2 * hw, y1 - y0), nx = -(y1 - y0) / L * b * 0.5, ny = 2 * hw / L * b * 0.5, hd = B.bucket('timber', x, z, 'detail'), f = i % 2 ? 1 : -1;
      var P = function (u, yy, o) { var lx = sx * (a - t + o) + sz * u, lz = sz * (a - t + o) - sx * u; return V3(x + lx * c + lz * s, yy, z - lx * s + lz * c); };
      var A = [[-hw * f, y0], [hw * f, y1]], q0 = [A[0][0] - nx * f, y0 - ny + b * 0.5], q1 = [A[1][0] - nx * f, y1 - ny - b * 0.5], q2 = [A[1][0] + nx * f, y1 + ny - b * 0.5], q3 = [A[0][0] + nx * f, y0 + ny + b * 0.5];
      var Q = f > 0 ? [q0, q1, q2, q3] : [q1, q0, q3, q2], u = L / 0.7; B.quad(hd, P(Q[0][0], Q[0][1], t), P(Q[1][0], Q[1][1], t), P(Q[2][0], Q[2][1], t), P(Q[3][0], Q[3][1], t), [0, 0, u, 0, u, 0.13, 0, 0.13], br, br, br, br);
      [[Q[0], Q[1]], [Q[2], Q[3]]].forEach(function (e) { B.quad(hd, P(e[0][0], e[0][1], 0), P(e[1][0], e[1][1], 0), P(e[1][0], e[1][1], t), P(e[0][0], e[0][1], t), [0, 0, u, 0, u, 0.04, 0, 0.04], fr, fr, fr, fr); });
    }
    for (k = -1; k <= 1; k += 2) put('timber', k * 0.3, y + h - 0.012, 0, b, 0.03, 1.02, fr, { uvs: 0.7 });
    W.addBox({ x: x, z: z, y0: y, y1: y + h, hx: 0.55, hz: 0.55, yaw: yaw, mat: 'wood', cover: true, kind: 'crate' });
  };
  // a long stone trough of flowers, tall enough to duck behind: len along its own x, plants: the kinds in it, in turn
  K.flowerBox = function (x, z, y, yaw, len, plants) {
    var c = Math.cos(yaw || 0), s = Math.sin(yaw || 0), n = Math.max(2, Math.round(len / 0.5)), i;
    B.box('stone', x, y, z, len, 0.92, 0.78, yaw || 0, { col: C('#cfc5b4'), collide: 'stone', cover: true, kind: 'planter', cls: 'shell', uvs: 1.5 });
    B.box('stone', x, y + 0.92, z, len + 0.12, 0.07, 0.9, yaw || 0, { col: C('#e4dccb'), cls: 'detail', ao: 0, uvs: 1.5 });
    for (i = 0; i < n; i++) { var u = (i - (n - 1) / 2) * 0.48, k = Math.round(Math.abs(u) / 0.48); RP.Flora.plant(plants[i % plants.length], x + c * u, y + 0.94, z - s * u, i * 1.7, 0.6 + 0.06 * (k & 1), 1); }
    K.occMark(x, z, len, 0.8, yaw || 0, 0.35);
  };
  // stacking boxes from the harbour and the lemon terraces (no cover: too low): slatted sides, the top one full of
  // lemons (yellow) or of fish on ice (blue), empty otherwise
  K.box = function (x, z, y, yaw, hex, n) {
    n = n || 1; var lemons = hex === '#e9c93a', fish = hex === '#6f9aa8', col = C(lemons || !hex ? '#b99a6e' : hex), edge = shaded(lemons || !hex ? '#b99a6e' : hex, 0.82), mt = fish ? 'paint' : 'timber', i, j, k;
    var ball = K.mason.ball = K.mason.ball || K.quiet(function () { return new T.SphereGeometry(1, B.lite ? 6 : 7, B.lite ? 4 : 5); });
    for (i = 0; i < n; i++) {
      var X = x + (M.hash2(x, i) - 0.5) * 0.08, r = (yaw || 0) + (M.hash2(z, i) - 0.5) * 0.3, put = partsAt(X, z, r), yy = y + i * 0.29, c = Math.cos(r), s = Math.sin(r);
      put(mt, 0, yy + 0.012, 0, 0.56, 0.012, 0.38, edge, { uvs: 0.6 });
      [-1, 1].forEach(function (q) {
        [0.02, 0.15].forEach(function (h) { put(mt, 0, yy + h, q * 0.2, 0.6, 0.105, 0.014, col, { uvs: 0.6, bottom: true }); put(mt, q * 0.293, yy + h, 0, 0.014, 0.105, 0.386, col, { uvs: 0.6, bottom: true }); });
        [-1, 1].forEach(function (p) { put(mt, q * 0.268, yy, p * 0.176, 0.036, 0.28, 0.034, edge, { uvs: 0.6 }); });
      });
      if (i < n - 1 || !(lemons || fish)) continue;
      if (fish) put('dressed', 0, yy + 0.03, 0, 0.55, 0.17, 0.37, C('#dce7ea'), { uvs: 0.4 });
      for (j = 0; j < (fish ? 6 : 5); j++) for (k = 0; k < (fish ? 1 : 3); k++) {
        var h1 = M.hash2(X * 7 + j, z * 5 + k), h2 = M.hash2(z * 9 + k, X * 3 + j), lx = fish ? (j - 2.5) * 0.085 : (j - 2) * 0.105 + (h1 - 0.5) * 0.03, lz = fish ? (h1 - 0.5) * 0.08 : (k - 1) * 0.115 + (h2 - 0.5) * 0.03;
        B.geo('paint', ball, X + lx * c + lz * s, yy + (fish ? 0.212 : 0.205 + h1 * 0.035), z - lx * s + lz * c, r + (fish ? 1.35 + h2 * 0.5 : h1 * 6), fish ? 0.135 : 0.058, fish ? 0.02 : 0.045, fish ? 0.032 : 0.046, fish ? C(j % 3 ? '#8fa3ad' : '#b0644e') : C(h2 < 0.2 ? '#c9c04a' : '#ecc62e'), { cls: 'detail', ao: 0 });
      }
    }
  };
  // a mooring post of cast iron, or a low stone post that keeps cars off a square
  K.bollard = function (x, z, y, kind) {
    y = y == null ? W.ground(x, z, W.terrainH(x, z) + 1).y : y; var iron = kind === 'iron';
    if (iron) B.geo('paint', turned('moor', [[0.27, 0], [0.27, 0.035], [0.185, 0.055], [0.14, 0.10], [0.122, 0.26], [0.13, 0.40], [0.175, 0.465], [0.215, 0.50], [0.222, 0.54], [0.19, 0.59], [0.10, 0.625], [0, 0.635]], 14), x, y, z, 0, 1, 1, 1, C('#2c2f31'), { cls: 'detail', ao: 0.2 });
    else B.geo('dressed', turned('post', [[0.20, 0], [0.20, 0.075], [0.165, 0.10], [0.152, 0.16], [0.130, 0.66], [0.150, 0.695], [0.155, 0.735], [0.135, 0.80], [0.075, 0.865], [0, 0.885]], 12), x, y, z, 0, 1, 1, 1, C('#e2d9c8'), { cls: 'detail', uvs: 1, ao: 0.25 });
    W.addBox({ x: x, z: z, y0: y, y1: y + (iron ? 0.64 : 0.9), hx: 0.18, hz: 0.18, mat: iron ? 'metal' : 'stone', see: true, kind: 'bollard' });
  };
  // a litter bin: a ribbed steel drum on a foot, open at the top
  K.bin = function (x, z, y, yaw) {
    y = y == null ? W.ground(x, z, W.terrainH(x, z) + 1).y : y; var g = C('#3c5a49'), i;
    B.geo('paint', turned('bin', [[0.17, 0], [0.17, 0.02], [0.05, 0.045], [0.045, 0.13], [0.19, 0.14], [0.205, 0.16], [0.222, 0.80], [0.246, 0.81], [0.250, 0.845], [0.232, 0.86], [0.212, 0.845], [0.208, 0.70]], 16), x, y, z, 0, 1, 1, 1, g, { cls: 'detail', ao: 0.25 });
    B.geo('paint', turned('bin-in', [[0.209, 0.75], [0.200, 0.52], [0, 0.52]], 12), x, y, z, 0, 1, 1, 1, C('#101312'), { cls: 'detail', ao: 0 });
    for (i = 0; i < 12; i++) { var a = (yaw || 0) + i / 12 * 2 * Math.PI, r = 0.218; B.box('paint', x + Math.sin(a) * r, y + 0.19, z + Math.cos(a) * r, 0.032, 0.58, 0.016, a, { col: g, cls: 'detail', ao: 0 }); }
    W.addBox({ x: x, z: z, y0: y, y1: y + 0.9, hx: 0.26, hz: 0.26, mat: 'metal', cover: false, kind: 'bin', see: true });
  };
  // a park bench: three seat slats and two back slats (leaning back) on cast-iron ends with arm rests
  var _slat = null;
  K.bench = function (x, z, y, yaw) {
    y = y == null ? W.ground(x, z, W.terrainH(x, z) + 1).y : y;
    yaw = yaw || 0;
    var c = Math.cos(yaw), s = Math.sin(yaw), wd = C('#8a6a48'), ir = C('#2a2725'), i;
    _slat = _slat || new T.BoxGeometry(1, 1, 1);
    function P(lx, lz) { return { x: x + lx * c + lz * s, z: z - lx * s + lz * c }; }
    for (i = 0; i < 3; i++) { var q = P(0, -0.13 + i * 0.145); B.geo('board', _slat, q.x, y + 0.44, q.z, yaw, 1.7, 0.035, 0.12, wd, { cls: 'detail', uvs: 0.6 }); }
    for (i = 0; i < 2; i++) { q = P(0, -0.25 - i * 0.045); B.geo('board', _slat, q.x, y + 0.62 + i * 0.17, q.z, yaw, 1.7, 0.13, 0.03, wd, { cls: 'detail', pitch: -0.22, uvs: 0.6 }); }
    [-0.8, 0.8].forEach(function (o) {
      var f = P(o, 0.19), k = P(o, -0.22), m = P(o, -0.02);
      B.box('metal', f.x, y, f.z, 0.05, 0.62, 0.05, yaw, { col: ir, cls: 'detail', ao: 0 });
      B.box('metal', k.x, y, k.z, 0.05, 0.9, 0.05, yaw, { col: ir, cls: 'detail', ao: 0 });
      B.box('metal', m.x, y + 0.6, m.z, 0.055, 0.035, 0.47, yaw, { col: ir, cls: 'detail', ao: 0 });
      B.box('metal', m.x, y + 0.39, m.z, 0.04, 0.04, 0.42, yaw, { col: ir, cls: 'detail', ao: 0 });
    });
    B.shade(x, y, z, 1.05, 0.5, yaw);
    W.addBox({ x: x, z: z, y0: y, y1: y + 0.5, hx: 0.85, hz: 0.25, yaw: yaw, mat: 'wood', kind: 'bench', see: true });
  };
  // a round bistro table on a pedestal with its chairs: each chair has four legs, a seat and a two-rail back
  var TG = null;
  K.cafeTable = function (x, z, y, opts) {
    opts = opts || {};
    y = y == null ? W.ground(x, z, W.terrainH(x, z) + 1).y : y;
    TG = TG || { top: K.mason.lathe('cafetop', B.lite ? [[0.375, -0.022], [0.4, 0.006], [0, 0.02]] : [[0.02, -0.022], [0.375, -0.022], [0.398, -0.012], [0.4, 0.006], [0.39, 0.018], [0, 0.02]], 24), cup: K.mason.lathe('cup', B.lite ? [[0.024, 0], [0.042, 0.062], [0, 0.045]] : [[0.018, 0.006], [0.036, 0.03], [0.042, 0.062], [0.037, 0.062], [0.032, 0.05], [0, 0.05]], 12), saucer: K.mason.lathe('saucer', [[0.03, 0], [0.072, 0.012], [0.07, 0.015], [0, 0.006]], 14), tumbler: K.mason.lathe('tumbler', B.lite ? [[0.026, 0], [0.034, 0.11], [0, 0.075]] : [[0, 0], [0.026, 0], [0.034, 0.11], [0.031, 0.11], [0.028, 0.07], [0, 0.07]], 12),
      stem: new T.CylinderGeometry(0.028, 0.034, 0.7, B.lite ? 5 : 6, 1, true).translate(0, 0.35, 0), foot: new T.CylinderGeometry(0.06, 0.23, 0.05, 8, 1, true).translate(0, 0.025, 0) };   // (nobody sees their ends)
    var ir = C('#2a2725'), cloth = C(opts.cloth || '#f6f1e6'), cc = C(opts.chair || '#3a3532');
    B.geo('metal', TG.foot, x, y, z, 0, 1, 1, 1, ir, { cls: 'detail' });
    B.geo('metal', TG.stem, x, y + 0.03, z, 0, 1, 1, 1, ir, { cls: 'detail' });
    B.geo('paint', TG.top, x, y + 0.75, z, 0, 1, 1, 1, cloth, { cls: 'detail' });
    var n = opts.chairs == null ? 2 : opts.chairs, a0 = M.hash2(x, z) * 6.28, rr = M.rng(Math.floor(M.hash2(x * 1.7, z * 2.3) * 1e9)), ty = y + 0.77;
    B.shade(x, y, z, 1.25);
    // what somebody left on it: a cup or two, a glass, the sugar, the menu
    for (var q = 0; q < Math.min(n, 1 + Math.floor(rr() * 2.6)); q++) {
      var qa = a0 + q * 6.283 / Math.max(1, n) + (rr() - 0.5) * 0.5, qx = x + Math.cos(qa) * 0.25, qz = z + Math.sin(qa) * 0.25, wh = C('#f3efe6');
      if (rr() < 0.7) { if (!B.lite) B.geo('paint', TG.saucer, qx, ty, qz, 0, 1, 1, 1, wh, { cls: 'detail' }); B.geo('paint', TG.cup, qx, ty + 0.004, qz, 0, 1, 1, 1, wh, { cls: 'detail' }); }
      else B.geo('paint', TG.tumbler, qx, ty, qz, 0, 1, 1, 1, C(rr() < 0.5 ? '#d9a441' : '#b9493a'), { cls: 'detail' });
    }
    if (rr() < 0.6) B.box('paint', x + (rr() - 0.5) * 0.16, ty, z + (rr() - 0.5) * 0.16, 0.09, 0.055, 0.06, a0, { col: C('#a33a2c'), cls: 'detail', ao: 0 });
    if (rr() < 0.55) { var ma = rr() * 6.28; B.box('paint', x + Math.cos(ma) * 0.17, ty, z + Math.sin(ma) * 0.17, 0.15, 0.006, 0.21, ma, { col: C('#efe7d2'), cls: 'detail', ao: 0 }); }
    for (var i = 0; i < n; i++) {
      var a = a0 + i * 6.283 / n, cx = x + Math.cos(a) * 0.74, cz = z + Math.sin(a) * 0.74, cy = Math.atan2(x - cx, z - cz) + (M.hash2(cx, cz) - 0.5) * 0.5;
      var ch = Math.cos(cy), sh = Math.sin(cy);
      [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(function (l) {   // legs; the back pair run up into the back's uprights
        var back = l[1] < 0;
        B.box('metal', cx + l[0] * ch + l[1] * sh, y, cz - l[0] * sh + l[1] * ch, 0.028, back ? 0.86 : 0.44, 0.028, cy, { col: ir, cls: 'detail', ao: 0, noTop: !back || B.lite });
      });
      B.box('paint', cx, y + 0.43, cz, 0.4, 0.035, 0.4, cy, { col: cc, cls: 'detail', ao: 0, bottom: true });
      B.box('paint', cx - sh * 0.17, y + 0.76, cz - ch * 0.17, 0.38, 0.09, 0.022, cy, { col: cc, cls: 'detail', ao: 0 });
      B.box('paint', cx - sh * 0.17, y + 0.6, cz - ch * 0.17, 0.36, 0.05, 0.02, cy, { col: cc, cls: 'detail', ao: 0 });
    }
  };
  // a market umbrella: eight panels of sailcloth, every other one white, taut between their ribs, with a hanging valance and a cap
  // over the vent; under it (you walk there) the ribs and struts that hold it open. variant: which colour. r: how wide it is
  var UG = null, SAIL = ['#b9502f', '#3f7350', '#2c4f7c', '#e2b23a'], UH = 0.58;
  function parasol(hex) {
    var P = [], N = [], C3 = [], I = [], lo = B.lite, S = lo ? [0, 1] : [0, 0.25, 0.5, 0.75, 1], R = lo ? [0, 1] : [0.05, 0.42, 0.76, 1], i, j, k, cols = [C(hex), C('#f1ead9')], a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3();
    // s: from one rib (0) to the next (1), t: from the middle (0) to the rim (1). The ribs bow a little, the cloth sinks in between them and its hem is cut inwards
    function at(o, i, s, t) {
      var u = i * Math.PI / 4, w = u + Math.PI / 4, d = lo ? 0 : Math.sin(Math.PI * s), q = t * (1 - 0.035 * d * t);
      return o.set((Math.cos(u) * (1 - s) + Math.cos(w) * s) * q, UH * (1 - t) + (lo ? 0 : 0.045 * Math.sin(Math.PI * t)) - 0.035 * d * t, (Math.sin(u) * (1 - s) + Math.sin(w) * s) * q);
    }
    function grid(nx, ny, put) { var o = P.length / 3, x, z; for (z = 0; z < ny; z++) for (x = 0; x < nx; x++) put(x, z); for (z = 0; z < ny - 1; z++) for (x = 0; x < nx - 1; x++) { k = o + z * nx + x; I.push(k, k + 1, k + nx, k + 1, k + nx + 1, k + nx); } }
    function vert(p, n, c, f) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); C3.push(c.r * f, c.g * f, c.b * f); }
    var p = new T.Vector3();
    for (i = 0; i < 8; i++) {
      var c = cols[i % 2];
      grid(S.length, R.length, function (x, z) {   // (paler where the sun has been at it, greyer along the seams and at the hem)
        var s = S[x], t = R[z]; at(p, i, s, t); at(a, i, Math.min(1, s + 0.05), Math.max(t, 0.1)).sub(at(n, i, Math.max(0, s - 0.05), Math.max(t, 0.1))); at(b, i, s, Math.min(1, t + 0.05)).sub(at(n, i, s, Math.max(0, t - 0.05)));
        vert(p, n.crossVectors(b, a).normalize().multiplyScalar(n.y < 0 ? -1 : 1), c, (lo ? 0.96 : s === 0 || s === 1 ? 0.86 : 1.02) * (t === 1 ? 0.93 : 1));
      });
      grid(S.length, 2, function (x, z) { var s = S[x]; at(p, i, s, 1); n.set(p.x, 0.12, p.z).normalize(); if (z) { p.y -= lo ? 0.17 : 0.145 + 0.04 * Math.abs(Math.sin(2 * Math.PI * s)); p.x *= 1.004; p.z *= 1.004; } vert(p, n, c, z ? 0.84 : 0.92); });
      if (!lo) { k = P.length / 3; [[0, 0.16, i], [0.21, 0, i], [0.21, 0, i + 1]].forEach(function (q) { p.set(Math.cos(q[2] * Math.PI / 4) * q[0], UH + 0.02 + q[1], Math.sin(q[2] * Math.PI / 4) * q[0]); n.set(Math.cos((i + 0.5) * Math.PI / 4) * 0.6, 0.8, Math.sin((i + 0.5) * Math.PI / 4) * 0.6); vert(p, n, cols[0], q[0] ? 0.9 : 1); }); I.push(k, k + 2, k + 1); }
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C3, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); return g;
  }
  K.umbrella = function (x, z, y, variant, opts) {
    opts = opts || {};
    y = y == null ? W.terrainH(x, z) : y;
    var r = opts.r || 2.5, rot = M.hash2(x, z), h = r / 2, top = 2.06, wood = C('#8d6a45'), i;
    UG = UG || K.quiet(function () { return { sail: SAIL.map(parasol), knob: new T.ConeGeometry(0.05, 0.14, 6) }; });
    B.geo('canvas', UG.sail[variant % 4], x, y + top, z, rot, h, 1, h, C('#ffffff'), { cls: 'shell' });
    B.geo('paint', B.geos.cyl6, x, y, z, 0, 0.056, top + UH, 0.056, wood, { cls: 'detail' });
    B.geo('concrete', B.geos.cyl8 || B.geos.cyl, x, y, z, 0, 0.56, 0.075, 0.56, C('#b7b1a4'), { cls: 'detail', uvs: 2 });
    if (!B.lite) {
      B.geo('concrete', B.geos.cyl8 || B.geos.cyl, x, y + 0.075, z, 0, 0.16, 0.2, 0.16, C('#a49e92'), { cls: 'detail', uvs: 2 });
      B.geo('paint', UG.knob, x, y + top + UH + 0.23, z, 0, 1, 1, 1, wood, { cls: 'detail' });
      for (i = 0; i < 8; i++) {   // the ribs under the seams, and the struts from the ring on the pole to the middle of them
        var a = i * Math.PI / 4, ca = Math.cos(a) * Math.cos(rot) + Math.sin(a) * Math.sin(rot), sa = Math.sin(a) * Math.cos(rot) - Math.cos(a) * Math.sin(rot);
        stick(x + ca * 0.05, y + top + UH - 0.045, z + sa * 0.05, x + ca * h * 0.98, y + top - 0.01, z + sa * h * 0.98, 0.022, wood);
        stick(x + ca * 0.05, y + top - 0.12, z + sa * 0.05, x + ca * h * 0.56, y + top + UH * 0.44 - 0.01, z + sa * h * 0.56, 0.017, wood);
      }
    }
    B.shade(x, y, z, r * 0.62);
  };
  // a thin stick from one point to another; near the camera it melts away like the cloth it holds
  var _sa = new T.Vector3(), _sm = new T.Matrix4(), _sq = new T.Quaternion(), _sz = new T.Vector3(0, 0, 1);
  function stick(x0, y0, z0, x1, y1, z1, w, col) {
    _sa.set(x1 - x0, y1 - y0, z1 - z0); var l = _sa.length(); _sq.setFromUnitVectors(_sz, _sa.multiplyScalar(1 / l)); _sm.compose(new T.Vector3(x0, y0, z0), _sq, new T.Vector3(w, w, l));
    B.geo('stick', B.geos.beam, x0, y0, z0, 0, 1, 1, 1, col, { cls: 'detail', matrix: _sm });
  }
  // a sun lounger: a low frame on four legs, a mattress, and a head end propped up
  var LNG = null;
  K.lounger = function (x, z, y, yaw, hex) {
    y = y == null ? W.terrainH(x, z) : y;
    yaw = yaw || 0;
    var c = Math.cos(yaw), s = Math.sin(yaw), fr = C('#d9d4c8'), mt = C(hex || '#f4f0e8');
    LNG = LNG || K.quiet(function () { return new T.BoxGeometry(1, 1, 1); });
    function P(lx, lz) { return { x: x + lx * c + lz * s, z: z - lx * s + lz * c }; }
    var q = P(0, 0.28); B.box('paint', q.x, y + 0.22, q.z, 0.62, 0.05, 1.3, yaw, { col: fr, ao: 0, cls: 'detail', bottom: true });   // frame under the legs and seat (the foot end is toward +z, the sea)
    B.box('fabric', q.x, y + 0.27, q.z, 0.58, 0.06, 1.26, yaw, { col: mt, ao: 0, cls: 'detail' });
    q = P(0, -0.62); B.geo('paint', LNG, q.x, y + 0.4, q.z, yaw, 0.62, 0.05, 0.62, fr, { cls: 'detail', pitch: 0.55 });                  // the raised back
    B.geo('fabric', LNG, q.x + s * 0.02, y + 0.44, q.z + c * 0.02, yaw, 0.58, 0.06, 0.6, mt, { cls: 'detail', pitch: 0.55 });
    B.shade(x, y, z, 0.55, 1.2, yaw);
    [[-0.27, 0.85], [0.27, 0.85], [-0.27, -0.25], [0.27, -0.25]].forEach(function (l) { q = P(l[0], l[1]); B.box('paint', q.x, y, q.z, 0.04, 0.22, 0.04, yaw, { col: fr, ao: 0.2, cls: 'detail', noTop: true }); });
  };
  // ---- parked vehicles (static cover; the ones you drive are in vehicles.js)
  // all of them, the boats and the nets are shapes of RP.Cars (cars.js, craft.js), drawn in full only near the camera
  var P = function () { return RP.Cars.park.apply(null, arguments); };
  function foot(x, z, y) { return y == null ? W.ground(x, z, W.terrainH(x, z) + 1).y : y; }
  // the lemon van (kind 'van') or a compact car (the Lucciola), parked as cover
  K.car = function (x, z, yaw, hex, kind, y) {
    y = foot(x, z, y); var c = Math.cos(yaw), s = Math.sin(yaw), van = kind === 'van', o = van ? 0.6 : 0;
    P(van ? 'van' : 'city', hex, x, y, z, yaw); B.shade(x - s * o, y, z - c * o, van ? 1.1 : 1.25, van ? 2.0 : 2.3, yaw);
    W.addBox({ x: x - s * o, z: z - c * o, y0: y, y1: y + (van ? 1.85 : 1.42), hx: van ? 0.72 : 0.84, hz: van ? 1.55 : 1.92, yaw: yaw, mat: 'car', cover: true, kind: 'car' });
  };
  K.scooter = function (x, z, yaw, hex, y) {
    y = foot(x, z, y); P('scooter', hex || '#c7d9d2', x, y, z, yaw); B.shade(x, y, z, 0.5, 1.15, yaw);
    W.addBox({ x: x, z: z, y0: y, y1: y + 1.05, hx: 0.3, hz: 0.9, yaw: yaw, mat: 'metal', cover: true, kind: 'scooter' });
  };
  // a small wooden boat (gozzo): afloat (no y) or hauled out on the sand (y given, tilt)
  var BOATS = {};
  K.boat = function (x, z, yaw, hex, len, y, tilt) {
    len = len || 6; var h = M.hash2(x, z), big = len > 5.4, on = y != null;
    if (!BOATS[len]) { BOATS[len] = 1; K.skip(44); }   // (what the old hulls' shapes drew from the map's random stream, once per length)
    P((big ? 'gozzo-' : 'row-') + (h < 0.5 ? 'blue' : h < 0.75 ? 'green' : 'red'), hex || '#f2efe8', x, on ? y : -0.2, z, yaw, { roll: tilt || 0, s: len / (big ? 6.5 : 5), bob: !on });
    if (on) W.addBox({ x: x, z: z, y0: y - 0.2, y1: y + 0.95, hx: 0.95, hz: len * 0.45, yaw: yaw, mat: 'wood', cover: true, kind: 'boat' });
    else W.addBox({ x: x, z: z, y0: -0.7, y1: 0.6, hx: 0.9 * len / (big ? 6.5 : 5), hz: len * 0.45, yaw: yaw, mat: 'wood', kind: 'moored' });
  };
  // a heap of fishing nets with floats
  K.nets = function (x, z, y, hex) { P('nets', hex || '#4f7d6a', x, foot(x, z, y), z, M.hash2(x, z) * 6, { s: 0.92 + M.hash2(z, x) * 0.3 }); };
  // boulders: a few lumps of rock (sea stacks at the foot of cliffs, rockfall by the road)
  K.rocks = function (x, z, y, r, n, opts) {
    opts = opts || {};
    for (var i = 0; i < (n || 3); i++) {
      var a = M.hash2(x + i, z) * 6.28, rr = i ? r * (0.5 + M.hash2(z, i) * 0.7) : 0, s = r * (i ? 0.45 + M.hash2(i, x) * 0.5 : 1);
      var px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr, py = (y == null ? W.terrainH(px, pz) : y) - s * 0.25;
      RP.Rocks.stone(px, py + s * 0.3, pz, s * 1.05, M.rng(Math.floor(px * 7 + pz * 13) + 9000), (opts.tall || 1.3) * 0.85);
      if (!opts.noCol && s > 0.5) W.addBox({ x: px, z: pz, y0: py - 1, y1: py + s * (opts.tall || 1.3) * 0.75, hx: s * 0.75, hz: s * 0.65, yaw: a, mat: 'stone', cover: s > 0.8, kind: 'rock' });
    }
  };

  // ------------------------------------------------------------------ arches
  // a wall panel w wide and h tall (bottom centre at the origin, facing +z) with an arched opening that springs from its
  // bottom edge and rises `rise`; pointed: a Gothic two-centred arch instead of a round/segmental one
  var archCache = {};
  function archPts(w, rise, pointed, n) {
    var pts = [], hw = w / 2;
    for (var i = 0; i <= n; i++) {
      var t = i / n, x = -hw + w * t, y;
      if (pointed) y = rise * (1 - Math.pow(Math.abs(x) / hw, 1.7));
      else y = rise * Math.sqrt(Math.max(0, 1 - (x / hw) * (x / hw)));
      pts.push([x, y]);
    }
    return pts;
  }
  function segs(w) { return w > 4.2 ? 24 : 12; }   // (24: the same as the vaults')
  K.archGeo = function (w, h, rise, pointed) {
    var k = 'p' + w.toFixed(2) + '|' + h + '|' + rise + '|' + !!pointed; if (archCache[k]) return archCache[k];
    var n = segs(w), a = archPts(w - 0.02, rise, pointed, n), pos = [], uv = [], idx = [];
    // a strip between the arch curve and the panel's top edge
    for (var i = 0; i <= n; i++) { pos.push(a[i][0], a[i][1], 0, a[i][0], h, 0); uv.push(a[i][0], a[i][1], a[i][0], h); }
    for (i = 0; i < n; i++) { var v = i * 2; idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return (archCache[k] = g);
  };
  // the curved underside of an arch of that span and rise, `depth` thick (centred on z = 0), facing down and in
  K.archSoffit = function (w, rise, depth, pointed) {
    var k = 's' + w.toFixed(2) + '|' + rise + '|' + depth + '|' + !!pointed; if (archCache[k]) return archCache[k];
    var n = segs(w), a = archPts(w - 0.02, rise, pointed, n), pos = [], uv = [], idx = [], hd = depth / 2, run = 0;
    for (var i = 0; i <= n; i++) {
      if (i) run += Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]);
      pos.push(a[i][0], a[i][1], hd, a[i][0], a[i][1], -hd); uv.push(run, 0, run, depth);
    }
    for (i = 0; i < n; i++) { var q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // make sure it faces the opening (down at the crown)
    var N = g.attributes.normal, mid = Math.floor(n / 2) * 2;
    if (N.getY(mid) > 0) { for (i = 0; i < idx.length; i += 3) { var t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
    return (archCache[k] = g);
  };
  // the ring of voussoirs round an arch of span w and the given rise, t thick
  K.archRing = function (w, rise, t, pointed) {
    var k = 'r' + w.toFixed(2) + '|' + rise + '|' + t + '|' + !!pointed; if (archCache[k]) return archCache[k];
    var n = segs(w), a = archPts(w, rise, pointed, n), b = archPts(w + t * 2, rise + t, pointed, n), pos = [], uv = [], idx = [];
    for (var i = 0; i <= n; i++) { pos.push(a[i][0], a[i][1], 0, b[i][0], b[i][1], 0); uv.push(i / n * w * 1.2, 0, i / n * w * 1.2, t); }
    for (i = 0; i < n; i++) { var v = i * 2; idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return (archCache[k] = g);
  };

  // the inside of something, for the light (sky.js): its middle, half its size, its turn, bottom and top, how much of the
  // sky's light there is away from the doors, and the doors as [x, y, z, how far their light reaches]
  // (lamp: a row of lamps down the middle of the ceiling, this far apart)
  K.room = function (x, z, hx, hz, yaw, y0, y1, dark, doors, lamp) { K.ROOMS.push({ x: x, z: z, hx: hx, hz: hz, c: Math.cos(yaw), s: Math.sin(yaw), y0: y0, y1: y1, dark: dark, doors: doors, lamp: lamp || 0 }); };


  // ------------------------------------------------------------------ the minimap's data (hud.js draws it)
  // -> { canvas: ground and sea at 1 px per m, x0, z0, w, h, roads: [{ path, w, main, x0, x1, z0, z1 }], squares,
  //      cell, cells: { 'i,j': { house, mark } } }. Roads and buildings stay shapes, in metres, so the map is sharp at any
  // size; buildings (from the collision boxes) are grouped in 48 m cells so only the ones in view are drawn.
  K.minimap = function (L, opts) {
    opts = opts || {};
    var Bd = L.bounds, w = Math.round(Bd.x1 - Bd.x0), h = Math.round(Bd.z1 - Bd.z0), c = document.createElement('canvas'), i, j; c.width = w; c.height = h;
    var x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data, H = new Float32Array(w * h);
    for (j = 0; j < h; j++) for (i = 0; i < w; i++) H[j * w + i] = W.terrainH(Bd.x0 + i, Bd.z0 + j);
    for (j = 0; j < h; j++) for (i = 0; i < w; i++) {
      var y = H[j * w + i], o = (j * w + i) * 4;
      if (y < 0) { var dp = Math.sqrt(M.clamp(-y / 14, 0, 1)); d[o] = 34 - dp * 14; d[o + 1] = 84 - dp * 36; d[o + 2] = 112 - dp * 38; }
      else {   // dark, so roads and markers stand out; lighter with height, shaded by the wide shape of the hill
        var e = (H[j * w + Math.min(w - 1, i + 7)] - H[j * w + Math.max(0, i - 7)]) / 14, sh = M.clamp(1 - e * 0.16, 0.82, 1.16), up = Math.min(1, y / 110);
        d[o] = (50 + up * 30) * sh; d[o + 1] = (60 + up * 26) * sh; d[o + 2] = (70 + up * 14) * sh;
      }
      d[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    var roads = L.roads.map(function (r) {
      var q = { path: new Path2D(), w: r.w, main: r.mat === 'asphalt', x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };
      r.pts.forEach(function (p, k) { if (k) q.path.lineTo(p[0], p[1]); else q.path.moveTo(p[0], p[1]); q.x0 = Math.min(q.x0, p[0] - r.w); q.x1 = Math.max(q.x1, p[0] + r.w); q.z0 = Math.min(q.z0, p[1] - r.w); q.z1 = Math.max(q.z1, p[1] + r.w); });
      return q;
    });
    var CELL = 48, cells = {};
    W.boxes.forEach(function (b) {
      if (b.y1 - b.y0 < 2.5 || b.kind === 'stairs' || b.kind === 'ramp' || b.kind === 'tunnel' || b.kind === 'bridge' || b.see) return;
      var k = b.kind === 'church' || b.kind === 'tower' ? 'mark' : 'house', cs = Math.cos(b.yaw), sn = Math.sin(b.yaw), done = {}, za = -b.hz, zb = b.hz;
      if (b.kind === 'terrace') {   // only its wall, along the lower side: the rest is ground
        var q0 = b.hz + 0.7, dn = W.terrainH(b.x + sn * q0, b.z + cs * q0) < W.terrainH(b.x - sn * q0, b.z - cs * q0) ? 1 : -1; za = dn * (b.hz - 0.9); zb = dn * b.hz;
      }
      // a building goes into every cell one of its corners is in
      var P = [[-b.hx, za], [b.hx, za], [b.hx, zb], [-b.hx, zb]].map(function (q) { return [b.x + q[0] * cs + q[1] * sn, b.z - q[0] * sn + q[1] * cs]; });
      P.concat([[b.x, b.z]]).forEach(function (q) {
        var id = Math.floor(q[0] / CELL) + ',' + Math.floor(q[1] / CELL); if (done[id]) return; done[id] = 1;
        var ce = cells[id] || (cells[id] = {}), pa = ce[k] || (ce[k] = new Path2D());
        pa.moveTo(P[0][0], P[0][1]); for (var n = 1; n < 4; n++) pa.lineTo(P[n][0], P[n][1]); pa.closePath();
      });
    });
    return { canvas: c, x0: Bd.x0, z0: Bd.z0, w: w, h: h, roads: roads, squares: opts.squares || [], cell: CELL, cells: cells };
  };
  // builders that make their own shapes and draw nothing from the map's random stream (see K.quiet)
  ['lamp', 'bench', 'cafeTable', 'umbrella', 'car', 'scooter', 'arcade'].forEach(function (n) {
    var f = K[n];
    K[n] = function () { var a = arguments, self = this; return K.quiet(function () { return f.apply(self, a); }); };
  });
})();
