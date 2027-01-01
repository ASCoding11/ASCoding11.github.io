/*
 * Starving Trials: the arena. One height function builds the land (the same in every browser), then trees, rocks, bushes,
 * ponds and the stone ring in the middle are placed on it from a fixed seed.
 *
 * Gameplay never reads the drawn meshes: movement, climbing, arrows and the camera all use the data made here
 * (World.h, World.support, World.collide, World.ray, World.trees ...), so a visual upgrade can't change how it plays.
 *
 *   World.init()               make the data (heights, trees, colliders)
 *   World.build(scene)         make the meshes
 *   World.h(x, z)              ground height            World.normal(x, z, out)
 *   World.support(x, z, y)     what a body whose feet are at y stands on there (ground, a rock top, a tree perch)
 *   World.collide(p, r, y0, y1) push a body out of trunks, rocks and stones
 *   World.ray(...)             distance to the first solid thing along a line
 */
(function () {
  'use strict';
  const HK = window.HK, G = HK.Geo, clamp = HK.clamp, lerp = HK.lerp, smooth = HK.smooth, fbm = HK.fbm, col = HK.col;
  const W = HK.World = {};
  const SIZE = 640, HALF = 320, N = 257, CELL = SIZE / (N - 1);
  const SEED = 4217;
  W.SIZE = SIZE; W.HALF = HALF; W.WATER_Y = 0; W.PLAY_R = 300; W.CENTER_H = 6; W.MARK_R = 24;
  let H = null, NRM = null;
  const ponds = W.ponds = [], trees = W.trees = [], rocks = W.rocks = [], bushes = W.bushes = [], caches = W.caches = [], marks = W.marks = [];
  const colliders = W.colliders = [], platforms = W.platforms = [];
  const GC = 8, GN = SIZE / GC;
  const grid = new Array(GN * GN), pgrid = new Array(GN * GN), bgrid = new Array(GN * GN);
  const TREE = W.TREE = {
    oak: { r: 0.44, h: 13.5, perch: 5.3, perchR: 1.4 },
    pine: { r: 0.36, h: 17, perch: 6.4, perchR: 1.15 },
    birch: { r: 0.25, h: 11, perch: 4.7, perchR: 1.05 }
  };

  // ------------------------------------------------------------------ the land
  function softplus(x, s) { return x > 12 * s ? x : Math.log(1 + Math.exp(x / s)) * s; }
  function natural(x, z) {
    let h = 10 + fbm(x / 230, z / 230, 4, SEED) * 19 + fbm(x / 60, z / 60, 3, SEED + 7) * 3.2 + fbm(x / 16, z / 16, 2, SEED + 13) * 0.5;
    h += 8 * smooth(150, 40, Math.hypot(x + 175, z - 150));     // a rocky highland in one corner
    return 1.7 + softplus(h - 1.7, 1.6);
  }
  function pickPonds() {
    const r = HK.rng(SEED + 99), cands = [];
    for (let x = -250; x <= 250; x += 20) for (let z = -250; z <= 250; z += 20) {
      const d = Math.hypot(x, z);
      if (d < 85 || d > 250) continue;
      cands.push({ x, z, h: (natural(x, z) + natural(x + 14, z) + natural(x - 14, z) + natural(x, z + 14) + natural(x, z - 14)) / 5 });
    }
    cands.sort((a, b) => a.h - b.h);
    for (const c of cands) {
      if (ponds.length >= 6) break;
      if (ponds.every(p => Math.hypot(p.x - c.x, p.z - c.z) > 125))
        ponds.push({ x: c.x + r.range(-6, 6), z: c.z + r.range(-6, 6), r: r.range(14, 27), depth: r.range(1.9, 2.7) });
    }
  }
  function height(x, z) {
    let h = natural(x, z);
    const d = Math.hypot(x, z);
    h = lerp(h, W.CENTER_H + fbm(x / 9, z / 9, 2, SEED + 31) * 0.07, smooth(98, 42, d));
    for (let i = 0; i < ponds.length; i++) {
      const p = ponds[i], dd = Math.hypot(x - p.x, z - p.z) / p.r;
      if (dd < 2.7) {
        const prof = dd < 1 ? -p.depth * (1 - dd * dd) : 0.15 + (dd - 1) * 1.25;
        h = lerp(h, W.WATER_Y + prof, smooth(2.7, 1.25, dd));
      }
    }
    return h + rim(x, z, d);
  }
  // The hills that wall the arena in. Up to the play area's edge (306 m) the ground only starts to rise; past it the
  // rise breaks up: spurs and gullies (its contours pushed in and out), and up it tiers of cliff with ledges between
  // (the height held back, then made up in a steep step), tall and sheer in some stretches, small and broken in others
  // (a slow drift round the arena, `cl`), up to a crest that wanders in and out, rising into crags and dipping into
  // saddles; behind the crest a shelf, and farther out, lost in the haze, higher hills. The ground's square ends at
  // 320 m, so a ring of its own carries the hills on from 314 m (rimRing), and past 316 m the square sinks under it.
  W.RIM_IN = 314;
  // (how far out the crest is, here)
  const rimCrest = (x, z) => 356 + 8 * fbm(x / 90, z / 90, 2, SEED + 62);
  const RIM_W = 0.2;
  // (0 at u <= 0 to 1 at u >= 1 + RIM_W: a straight slope, rounded into the flat at both ends)
  const rimRamp = u => { const q = v => v <= 0 ? 0 : v < RIM_W ? v * v / (2 * RIM_W) : v - RIM_W / 2; return q(u) - q(u - 1); };
  function rim(x, z, d) {
    if (d <= 297) return 0;
    const k = smooth(300, 318, d);
    const rc = rimCrest(x, z), cl = clamp(0.5 + 1.1 * fbm(x / 120, z / 120, 2, SEED + 69), 0, 1);
    const dd = d - k * (9 * fbm(x / 30, z / 30, 3, SEED + 61) + 3.5 * fbm(x / 11, z / 11, 2, SEED + 70));
    const hc = 50 + 9 * fbm(x / 70, z / 70, 3, SEED + 63) + 12 * Math.max(0, fbm(x / 26, z / 26, 2, SEED + 64));
    let h;
    if (dd < rc) {
      h = hc * rimRamp((dd - 297) / (rc - 297) * (1 + RIM_W));
      // the tiers: each `st` of height is a ledge (the first 55% of it, nearly flat) and then a cliff
      const st = lerp(7, 13, cl), q = h / st, fq = q - Math.floor(q);
      h = lerp(h, (Math.floor(q) + smooth(0.55, 1, fq)) * st, lerp(0.3, 0.92, cl) * k * (1 - smooth(rc - 10, rc, dd)));
    } else h = hc - 7 * smooth(rc, rc + 34, dd);
    return h + 60 * smooth(400, 485, d) * (0.6 + 0.4 * fbm(x / 150, z / 150, 2, SEED + 65));
  }
  W.heightAt = (x, z) => height(x, z);    // (the ground's shape itself, between and beyond the grid's corners: for tests)
  W.h = function (x, z) {
    let gx = (x + HALF) / CELL, gz = (z + HALF) / CELL;
    gx = gx < 0 ? 0 : gx > N - 1.001 ? N - 1.001 : gx; gz = gz < 0 ? 0 : gz > N - 1.001 ? N - 1.001 : gz;
    const i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, k = i + j * N;
    const h00 = H[k], h10 = H[k + 1], h01 = H[k + N], h11 = H[k + N + 1];
    return (u + v <= 1) ? h00 + u * (h10 - h00) + v * (h01 - h00) : h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11);
  };
  W.normal = function (x, z, out) {
    const e = 0.9;
    out.set(W.h(x - e, z) - W.h(x + e, z), 2 * e, W.h(x, z - e) - W.h(x, z + e));
    return out.normalize();
  };
  // The water's surface: the ponds' level (WATER_Y), or higher inside a flash flood (arena.js sets W.flood to
  // { x, z, r2, y, dip, e2, c0 } while one has the water up: everywhere within that circle, the water is at y)
  W.flood = null;
  W.levelAt = (x, z) => {
    const f = W.flood;
    if (!f || f.y <= W.WATER_Y) return W.WATER_Y;
    const dx = x - f.x, dz = z - f.z, d2 = dx * dx + dz * dz;
    // (and where a whirlpool is spinning, sunk into its funnel: deepest at the eye, e2 its radius squared)
    return d2 >= f.r2 ? W.WATER_Y : f.dip > 0 ? f.y - f.dip * (f.e2 / (d2 + f.e2) - f.c0) / (1 - f.c0) : f.y;
  };
  W.waterDepth = (x, z) => Math.max(0, W.levelAt(x, z) - W.h(x, z));
  // how wooded a spot is, 0 (meadow) to 1 (deep forest)
  W.forest = function (x, z) {
    const d = Math.hypot(x, z);
    return smooth(-0.28, 0.3, fbm(x / 110, z / 110, 3, SEED + 51)) * smooth(46, 72, d);
  };

  // ------------------------------------------------------------------ solid things
  function cellIdx(x, z) {
    const cx = clamp(((x + HALF) / GC) | 0, 0, GN - 1), cz = clamp(((z + HALF) / GC) | 0, 0, GN - 1);
    return cx + cz * GN;
  }
  function addToGrid(g, o, r) {
    const x0 = clamp(((o.x - r + HALF) / GC) | 0, 0, GN - 1), x1 = clamp(((o.x + r + HALF) / GC) | 0, 0, GN - 1);
    const z0 = clamp(((o.z - r + HALF) / GC) | 0, 0, GN - 1), z1 = clamp(((o.z + r + HALF) / GC) | 0, 0, GN - 1);
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) { const i = cx + cz * GN; (g[i] = g[i] || []).push(o); }
  }
  function addCollider(c) { colliders.push(c); addToGrid(grid, c, c.r + 0.6); return c; }
  function dropCollider(c) {
    const r = c.r + 0.6, x0 = clamp(((c.x - r + HALF) / GC) | 0, 0, GN - 1), x1 = clamp(((c.x + r + HALF) / GC) | 0, 0, GN - 1);
    const z0 = clamp(((c.z - r + HALF) / GC) | 0, 0, GN - 1), z1 = clamp(((c.z + r + HALF) / GC) | 0, 0, GN - 1);
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) { const l = grid[cx + cz * GN], k = l ? l.indexOf(c) : -1; if (k >= 0) l.splice(k, 1); }
    const k = colliders.indexOf(c);
    if (k >= 0) colliders.splice(k, 1);
  }
  function addPlatform(p) { platforms.push(p); addToGrid(pgrid, p, p.r + 0.4); return p; }
  // something solid put down (or taken away) during a match: a supply crate (arena.js)
  W.addProp = addCollider; W.dropProp = dropCollider;

  // Push a body (circle of radius rad at p, from y0 up to y1) out of anything solid. Returns what it touched, or null.
  W.collide = function (p, rad, y0, y1) {
    let hit = null;
    const x0 = clamp(((p.x - rad + HALF) / GC) | 0, 0, GN - 1), x1 = clamp(((p.x + rad + HALF) / GC) | 0, 0, GN - 1);
    const z0 = clamp(((p.z - rad + HALF) / GC) | 0, 0, GN - 1), z1 = clamp(((p.z + rad + HALF) / GC) | 0, 0, GN - 1);
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      const cell = grid[cx + cz * GN];
      if (!cell) continue;
      for (let i = 0; i < cell.length; i++) {
        const c = cell[i];
        if (y1 < c.y0 || y0 > c.y1 - (c.top ? HK.TUNING.STEP_UP : 0)) continue;
        const dx = p.x - c.x, dz = p.z - c.z, rr = rad + c.r, d2 = dx * dx + dz * dz;
        if (d2 < rr * rr) {
          const d = Math.sqrt(d2) || 1e-4, push = rr - d;
          p.x += dx / d * push; p.z += dz / d * push; hit = c;
        }
      }
    }
    // the edge of the arena
    const d = Math.hypot(p.x, p.z);
    if (d > W.PLAY_R + 6) { p.x *= (W.PLAY_R + 6) / d; p.z *= (W.PLAY_R + 6) / d; }
    return hit;
  };
  // What a body whose feet are at feetY stands on at (x, z): the ground, or a rock top, the stone dais or a tree perch
  // that is no more than a step above its feet (not a perch, with noPerch: a dead body comes down out of a tree,
  // entity.js P.fall).
  W.support = function (x, z, feetY, noPerch) {
    let h = W.h(x, z);
    const i = cellIdx(x, z), cell = grid[i], pc = pgrid[i], step = HK.TUNING.STEP_UP;
    if (cell) for (let k = 0; k < cell.length; k++) {
      const c = cell[k];
      if (!c.top || c.y1 < h || feetY < c.y1 - step) continue;
      const dx = x - c.x, dz = z - c.z, rr = c.r * 0.96;
      if (dx * dx + dz * dz < rr * rr) h = c.y1;
    }
    if (pc && !noPerch) for (let k = 0; k < pc.length; k++) {
      const p = pc[k];
      if (p.y < h || feetY < p.y - 0.45) continue;
      const dx = x - p.x, dz = z - p.z;
      if (dx * dx + dz * dz < p.r * p.r) h = p.y;
    }
    return h;
  };
  // The tree whose perch someone at (x, y, z) is on, or just over (up to up metres above it, in a jump), or null.
  W.perchOf = function (x, z, y, up) {
    const pc = pgrid[cellIdx(x, z)];
    if (pc) for (let k = 0; k < pc.length; k++) {
      const p = pc[k], dx = x - p.x, dz = z - p.z;
      if (y > p.y - 0.3 && y < p.y + (up || 0.3) && dx * dx + dz * dz < p.r * p.r) return p.ref;
    }
    return null;
  };
  // Distance along a line to the first solid thing (ground, trunk, rock, stone), or maxD. World.rayKind says what it hit.
  W.rayKind = ''; W.rayRef = null;
  W.ray = function (ox, oy, oz, dx, dy, dz, maxD, pad, step, noTrees) {
    pad = pad || 0; step = step || 0.3;
    W.rayKind = ''; W.rayRef = null; W.raySee = null;      // (noTrees 2, the camera's boom: through the tall stones too, saying which: W.seeThrough)
    let t = 0;
    while (t < maxD) {
      t = Math.min(maxD, t + step);
      const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
      if (y < W.h(x, z) + pad) { W.rayKind = 'ground'; return Math.max(0, t - step * 0.5); }
      const cell = grid[cellIdx(x, z)];
      if (cell) for (let k = 0; k < cell.length; k++) {
        const c = cell[k];
        if (y < c.y0 || y > c.y1 || (noTrees && c.kind === 'tree')) continue;
        const ex = x - c.x, ez = z - c.z, rr = c.r + pad;
        if (ex * ex + ez * ez < rr * rr) { if (noTrees === 2 && c.see != null) { W.raySee = W.raySee || c; continue; } W.rayKind = c.kind; W.rayRef = c; return Math.max(0, t - step * 0.5); }
      }
    }
    return maxD;
  };
  // The closest tree trunk within maxD of a point (measured to the bark), for climbing.
  // Bushes (no collision: you walk into them). The one whose leaves cover (x, z), at least minS in size (a bush of
  // size 1 is about a metre high and two across), or null; and the nearest such bush within maxD.
  const BUSH_IN = 0.8;
  W.HIDE_S = 1.15;              // a bush this big or bigger (about 1.2 m high) hides someone crouched in the middle of it
  W.HIDE_IN = 0.55;             // how near the middle, as a share of its size
  W.bushAt = function (x, z, minS) {
    const cell = bgrid[cellIdx(x, z)];
    if (!cell) return null;
    for (let i = 0; i < cell.length; i++) {
      const b = cell[i], dx = x - b.x, dz = z - b.z, rr = b.s * BUSH_IN;
      if (b.s >= (minS || 0) && dx * dx + dz * dz < rr * rr) return b;
    }
    return null;
  };
  W.bushNear = function (x, z, maxD, minS) {
    let best = null, bd = maxD * maxD;
    const x0 = clamp(((x - maxD - 2 + HALF) / GC) | 0, 0, GN - 1), x1 = clamp(((x + maxD + 2 + HALF) / GC) | 0, 0, GN - 1);
    const z0 = clamp(((z - maxD - 2 + HALF) / GC) | 0, 0, GN - 1), z1 = clamp(((z + maxD + 2 + HALF) / GC) | 0, 0, GN - 1);
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      const cell = bgrid[cx + cz * GN];
      if (!cell) continue;
      for (let i = 0; i < cell.length; i++) {
        const b = cell[i], d = (x - b.x) * (x - b.x) + (z - b.z) * (z - b.z);
        if (b.s >= (minS || 0) && d < bd) { bd = d; best = b; }
      }
    }
    return best;
  };
  // Someone pushing through a bush shakes it: its instance is turned a little back and forth, then put back as it was.
  const shaking = new Map(), _se = new THREE.Euler(), _sq = new THREE.Quaternion(), _sv = new THREE.Vector3(), _ss = new THREE.Vector3(), _sm = new THREE.Matrix4();
  function bushMatrix(b, ax, az) {
    _se.set(ax, b.yaw, az); _sq.setFromEuler(_se); _sv.set(b.x, b.y + 0.34 * b.s, b.z); _ss.set(b.s, b.s, b.s);
    return _sm.compose(_sv, _sq, _ss);
  }
  W.shakeBush = function (b, k) { if (b && b.ref) shaking.set(b, Math.min(1, (shaking.get(b) || 0) + k)); };
  W.stepBushes = function (dt, t) {
    for (const [b, k] of shaking) {
      const nk = k - dt * 1.5, im = b.ref[0];
      if (nk <= 0) { im.setMatrixAt(b.ref[1], bushMatrix(b, 0, 0)); shaking.delete(b); }
      else { im.setMatrixAt(b.ref[1], bushMatrix(b, 0.12 * nk * Math.sin(t * 17 + b.x), 0.1 * nk * Math.sin(t * 13.3 + b.z))); shaking.set(b, nk); }
      im.instanceMatrix.needsUpdate = true;
    }
  };
  W.nearestTree = function (x, z, maxD) {
    let best = null, bd = maxD;
    const x0 = clamp(((x - maxD - 1 + HALF) / GC) | 0, 0, GN - 1), x1 = clamp(((x + maxD + 1 + HALF) / GC) | 0, 0, GN - 1);
    const z0 = clamp(((z - maxD - 1 + HALF) / GC) | 0, 0, GN - 1), z1 = clamp(((z + maxD + 1 + HALF) / GC) | 0, 0, GN - 1);
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      const cell = grid[cx + cz * GN];
      if (!cell) continue;
      for (let i = 0; i < cell.length; i++) {
        const c = cell[i];
        if (c.kind !== 'tree') continue;
        const d = Math.hypot(x - c.x, z - c.z) - c.r;
        if (d < bd) { bd = d; best = c.ref; }
      }
    }
    return best;
  };
  // How far out the bark of tree t is from the middle of its trunk at height y, as drawn (oakGeo, pineGeo, birchGeo:
  // each kind's trunk narrows going up; the collider is one size all the way up), for a climber's hands and feet
  const BARK_OAK = [[-0.15, 0.5], [3.75, 0.405], [7.65, 0.3], [9.4, 0.2], [11.1, 0.12]];
  W.barkR = function (t, y) {
    const v = (y - t.y + 0.2) / t.s;      // (its height in the tree's own shape: drawn 0.2 below its foot, and scaled)
    if (t.type === 'pine') return t.s * (0.4 - 0.3 * clamp((v + 0.1) / 16.6, 0, 1));
    if (t.type === 'birch') return t.s * (0.26 - 0.14 * clamp((v + 0.1) / 9.4, 0, 1));
    const P = BARK_OAK;
    if (v <= P[0][0]) return t.s * P[0][1];
    for (let i = 1; i < P.length; i++) if (v < P[i][0]) return t.s * (P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (v - P[i - 1][0]) / (P[i][0] - P[i - 1][0]));
    return t.s * P[P.length - 1][1];
  };
  // Is the straight line between two points clear of ground, trunks and rocks? (for bots and animals seeing things)
  const _v = new THREE.Vector3();
  W.clear = function (a, b, pad) {
    _v.subVectors(b, a);
    const d = _v.length();
    if (d < 0.01) return true;
    _v.multiplyScalar(1 / d);
    return W.ray(a.x, a.y, a.z, _v.x, _v.y, _v.z, d, pad || 0, 0.6) >= d - 0.01;
  };

  // ------------------------------------------------------------------ making the data
  W.init = function () {
    if (H) return;
    pickPonds();
    H = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[i + j * N] = height(-HALF + i * CELL, -HALF + j * CELL);
    NRM = new Float32Array(N * N * 3);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const l = H[Math.max(0, i - 1) + j * N], r = H[Math.min(N - 1, i + 1) + j * N], u = H[i + Math.max(0, j - 1) * N], d = H[i + Math.min(N - 1, j + 1) * N];
      let nx = l - r, ny = 2 * CELL, nz = u - d;
      const k = 1 / Math.hypot(nx, ny, nz), o = (i + j * N) * 3;
      NRM[o] = nx * k; NRM[o + 1] = ny * k; NRM[o + 2] = nz * k;
    }
    const n = new THREE.Vector3();
    // the stone ring in the middle
    const ch = W.CENTER_H;
    addCollider({ x: 0, z: 0, r: 6.2, y0: ch - 2, y1: ch + 0.5, top: true, kind: 'stone' });
    addCollider({ x: 0, z: 0, r: 1.05, y0: ch, y1: ch + 9.6, top: false, kind: 'stone', see: ch + 0.54 });      // (see: a tall stone the camera goes through, drawn as a haze of dots from this height up)
    W.pillars = [];
    const ph = [1.4, 3.3, 2.2, 0.9, 2.8];
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.5, x = Math.cos(a) * 4.9, z = Math.sin(a) * 4.9;
      W.pillars.push({ x, z, h: ph[i] });
      addCollider({ x, z, r: 0.52, y0: ch, y1: ch + 0.5 + ph[i], top: false, kind: 'stone', see: ch + 0.54 });
    }
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, x = Math.sin(a) * W.MARK_R, z = Math.cos(a) * W.MARK_R;
      marks.push({ x, z, y: W.h(x, z), yaw: Math.atan2(-x, -z) });
    }
    // Landmarks: a few things that can be seen from far off and steered by, each with something worth the walk.
    const lm = W.landmarks = [];
    const find = (test, score) => {
      let best = null, bs = -1e9;
      for (let x = -255; x <= 255; x += 10) for (let z = -255; z <= 255; z += 10) {
        const d = Math.hypot(x, z);
        if (d < 95 || d > 258) continue;
        const h = W.h(x, z);
        if (h < 1.6 || W.normal(x, z, n).y < 0.9 || lm.some(l => Math.hypot(l.x - x, l.z - z) < 140) || !test(x, z, h)) continue;
        const sc = score(x, z, h);
        if (sc > bs) { bs = sc; best = { x, z, y: h }; }
      }
      return best;
    };
    const spire = find(() => true, (x, z, h) => h);
    if (spire) { spire.kind = 'spire'; spire.name = 'The Spire'; lm.push(spire); addCollider({ x: spire.x, z: spire.z, r: 2.3, y0: spire.y - 3, y1: spire.y + 15, top: false, kind: 'rock', see: -99 }); }
    const elder = find((x, z) => W.forest(x, z) > 0.5, (x, z) => W.forest(x, z) * 10 - Math.abs(Math.hypot(x, z) - 165) * 0.03);
    if (elder) { elder.kind = 'elder'; elder.name = 'Elder Oak'; lm.push(elder); }
    const arch = find((x, z) => W.forest(x, z) < 0.45, (x, z) => -Math.abs(Math.hypot(x, z) - 150));
    if (arch) {
      arch.kind = 'arch'; arch.name = 'Old Arch'; arch.yaw = Math.atan2(arch.x, arch.z); lm.push(arch);
      for (let sd = -1; sd <= 1; sd += 2) addCollider({ x: arch.x + Math.cos(arch.yaw) * 2.3 * sd, z: arch.z - Math.sin(arch.yaw) * 2.3 * sd, r: 0.75, y0: arch.y - 2, y1: arch.y + 5.2, top: false, kind: 'stone' });
    }
    if (ponds.length) {
      // stepping stones out into the widest pond
      const p = ponds.slice().sort((a, b) => b.r - a.r)[0], a = Math.atan2(-p.z, -p.x);
      const st = { x: p.x + Math.cos(a) * p.r * 0.75, z: p.z + Math.sin(a) * p.r * 0.75, y: W.WATER_Y, kind: 'stones', name: 'Stepping Stones', list: [] };
      for (let k = 0; k < 7; k++) {
        const d = p.r * (1.02 - k * 0.16), x = p.x + Math.cos(a + k * 0.13) * d, z = p.z + Math.sin(a + k * 0.13) * d;
        st.list.push({ x, z });
        addCollider({ x, z, r: 0.82, y0: -4, y1: W.WATER_Y + 0.28, top: true, kind: 'rock' });
      }
      lm.push(st);
    }
    const nearLandmark = (x, z, d) => lm.some(l => l.kind !== 'stones' && Math.hypot(l.x - x, l.z - z) < d);
    // trees
    let r = HK.rng(SEED + 5);
    if (elder) {
      const s = 2.3, base = TREE.oak, t = { i: trees.length, x: elder.x, z: elder.z, y: elder.y, type: 'oak', s, yaw: 1, r: base.r * s, h: base.h * s, perchY: elder.y + base.perch * s, perchR: 3.1, elder: true };
      trees.push(t); elder.tree = t;
      t.col = addCollider({ x: t.x, z: t.z, r: t.r, y0: t.y - 1, y1: t.y + t.h * 0.8, top: false, kind: 'tree', ref: t });
      t.plat = addPlatform({ x: t.x, z: t.z, r: t.perchR, y: t.perchY, kind: 'perch', ref: t });
    }
    const STEP = 5.6;
    for (let gx = -HALF + 6; gx < HALF - 6; gx += STEP) for (let gz = -HALF + 6; gz < HALF - 6; gz += STEP) {
      const x = gx + r.range(0, STEP * 0.85), z = gz + r.range(0, STEP * 0.85), pick = r(), tp = r(), tb = r(), sc = r(), yw = r();
      const d = Math.hypot(x, z);
      if (d < 47 || d > 312 || nearLandmark(x, z, 8.5)) continue;
      const f = W.forest(x, z);
      if (pick > f * 0.56 + 0.012) continue;
      const h = W.h(x, z);
      if (h < 0.75) continue;
      if (W.normal(x, z, n).y < 0.78) continue;
      // (nor at the foot of the hills' cliffs, with the rock rising right behind where the crown would be)
      if (d > 290 && W.h(x * (d + 4) / d, z * (d + 4) / d) - h > 3.5) continue;
      const pineAmt = smooth(9, 24, h) * 0.6 + smooth(-0.15, 0.4, fbm(x / 90, z / 90, 2, SEED + 77)) * 0.55;
      const type = tp < pineAmt ? 'pine' : tb < 0.24 ? 'birch' : 'oak', s = 0.82 + sc * 0.43, base = TREE[type];
      const t = { i: trees.length, x, z, y: h, type, s, yaw: yw * 6.283, r: base.r * s, h: base.h * s, perchY: h + base.perch * s, perchR: base.perchR };
      trees.push(t);
      t.col = addCollider({ x, z, r: t.r, y0: h - 1, y1: h + t.h * 0.8, top: false, kind: 'tree', ref: t });
      t.plat = addPlatform({ x, z, r: t.perchR, y: t.perchY, kind: 'perch', ref: t });
    }
    // rocks
    r = HK.rng(SEED + 6);
    for (let i = 0; i < 950; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * 312, x = Math.cos(a) * d, z = Math.sin(a) * d, keep = r(), big = r(), sz = r(), sy = r.range(0.6, 0.95), yaw = r() * 6.283, v = r.int(0, 2);
      if (d < 34) continue;
      const h = W.h(x, z);
      if (h < 0.2) continue;
      const rocky = smooth(-0.1, 0.5, fbm(x / 70, z / 70, 2, SEED + 88)) * 0.7 + smooth(14, 30, h) * 0.5;
      if (keep > 0.18 + rocky * 0.8) continue;
      const s = big < 0.13 ? 1.8 + sz * 1.7 : 0.45 + sz * 1.05;
      if ((s > 0.7 && W.nearestTree(x, z, s + 0.4)) || nearLandmark(x, z, 6)) continue;
      const k = { x, z, y: h, s, sy, yaw, v };
      rocks.push(k);
      if (s >= 0.7) addCollider({ x, z, r: s * 0.8, y0: h - 2, y1: h + s * sy * 0.82, top: true, kind: 'rock', ref: k });
    }
    // bushes (no collision: cover, and where berries grow)
    r = HK.rng(SEED + 8);
    for (let i = 0; i < 1500; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * 305, x = Math.cos(a) * d, z = Math.sin(a) * d, keep = r(), s = r.range(0.7, 1.5), yaw = r() * 6.283;
      if (d < 40) continue;
      const h = W.h(x, z);
      if (h < 0.5 || W.normal(x, z, n).y < 0.8) continue;
      const f = W.forest(x, z);
      if (keep > 0.2 + (1 - Math.abs(f - 0.45) * 2) * 0.6) continue;
      const b = { x, z, y: h, s, yaw };
      bushes.push(b); addToGrid(bgrid, b, s);
    }
    // loot caches: a fallen log with things lying around it
    r = HK.rng(SEED + 9);
    for (let tries = 0; tries < 900 && caches.length < 34; tries++) {
      const a = r() * 6.283, d = 62 + Math.sqrt(r()) * 225, x = Math.cos(a) * d, z = Math.sin(a) * d, yaw = r() * 6.283;
      const h = W.h(x, z);
      if (h < 1 || W.normal(x, z, n).y < 0.9) continue;
      if (caches.some(c => Math.hypot(c.x - x, c.z - z) < 44)) continue;
      if (W.nearestTree(x, z, 2.2)) continue;
      caches.push({ x, z, y: h, yaw });
    }
  };

  // ------------------------------------------------------------------ making the meshes
  const cGrassA = col(0x4e7a37), cGrassB = col(0x6f9340), cDry = col(0x9a9550), cForest = col(0x3e5a2d), cDirt = col(0x7a6646),
    cSand = col(0x9c8c62), cMud = col(0x4d5642), cRock = col(0x7e7b73), cBark = col(0x655340), cBarkPale = col(0xd9d6cc),
    cLeafD = col(0x2f5a26), cLeafL = col(0x5f9a3c), cPineD = col(0x1f4226), cPineL = col(0x3d6b38), cBirchD = col(0x6f9a3a), cBirchL = col(0xa8c452),
    cStone = col(0x8b877d), cStoneD = col(0x625f58), cMoss = col(0x55703a), cScrub = col(0x4f5c35);
  const _c = new THREE.Color();
  function groundColor(x, z, h, ny, out) {
    const n1 = fbm(x / 34, z / 34, 3, SEED + 21) * 0.5 + 0.5, n2 = HK.vnoise(x / 3.3, z / 3.3, SEED + 22) * 0.5 + 0.5;
    const f = W.forest(x, z), d = Math.hypot(x, z);
    out.copy(cGrassA).lerp(cGrassB, n1);
    out.lerp(cDry, smooth(0.5, 0.9, n1) * (1 - f) * 0.55);
    out.lerp(cForest, f * 0.78);
    out.lerp(cDirt, smooth(34, 28, d) * smooth(9, 17, d) * 0.5 + smooth(9, 6.6, d) * 0.4);
    out.lerp(cSand, smooth(1.5, 0.3, h));
    out.lerp(cMud, smooth(0.1, -1.3, h));
    // (on the hills round the arena, rock only where it is steep: the ledges and the shelf behind the crest are scrub)
    const rk = smooth(296, 312, d);
    out.lerp(cScrub, rk * 0.55);
    out.lerp(cRock, clamp(smooth(0.87, 0.7, ny) + smooth(27, 37, h) * 0.85 * (1 - rk), 0, 1));
    out.multiplyScalar(0.88 + n2 * 0.24);
  }
  W.groundColor = groundColor;
  function grainTexture() {
    const S = 256, cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(S, S), r = HK.rng(77);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      // tiles without seams: noise sampled on a wrapped lattice
      const a = HK.vnoise(x / 9, y / 9, 3) * 0.5 + HK.vnoise(x / 3, y / 3, 4) * 0.3;
      const v = clamp(214 + a * 46 + (r() - 0.5) * 34, 0, 255), o = (x + y * S) * 4;
      img.data[o] = v; img.data[o + 1] = v; img.data[o + 2] = v * 0.97; img.data[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }
  // ------------------------------------------------------------------ the meadow floor
  // The open ground between the grass tufts (cover.js) used to be a smooth lawn colour. Two more small pictures are
  // painted, like the leaves: the turf from right above (blades lying every way in tufts, the deeper ones darker, with
  // soil and the odd pebble showing between them), which the ground's own colour is multiplied by with the picture's
  // average taken out, so it adds only detail and the meadow keeps its greens and dry patches; and what grows in it,
  // clover and small flowers, which have ranks like the leaves and show where a drift of the shared noise says they grow
  // thick. The flowers are painted white (with a few yellow ones) and tinted by another drift, so one patch is daisies,
  // the next buttercups or violets.
  const MD_TILE = { grass: 1.2, bloom: 1.6 };
  function meadowPaint(kind) {
    const S = 512, P = S / MD_TILE[kind], r = HK.rng(kind === 'grass' ? 331 : 332), TAU = Math.PI * 2;
    const mk = () => { const cv = document.createElement('canvas'); cv.width = cv.height = S; return cv.getContext('2d', { willReadFrequently: true }); };
    const c = mk(), q = kind === 'bloom' ? mk() : null;
    const css = (h, k, a) => 'rgba(' + Math.min(255, ((h >> 16) & 255) * (k == null ? 1 : k) | 0) + ',' + Math.min(255, ((h >> 8) & 255) * (k == null ? 1 : k) | 0) + ',' + Math.min(255, (h & 255) * (k == null ? 1 : k) | 0) + ',' + (a == null ? 1 : a) + ')';
    const grey = v => { const g = Math.round(v * 255); return 'rgb(' + g + ',' + g + ',' + g + ')'; };
    const pick = a => a[Math.floor(r() * a.length)];
    // each shape is drawn again across any edge it overlaps, so the picture tiles
    const wrap = (x, y, rad, f) => {
      for (let oy = -S; oy <= S; oy += S) for (let ox = -S; ox <= S; ox += S) {
        const X = x + ox, Y = y + oy;
        if (X + rad >= 0 && X - rad <= S && Y + rad >= 0 && Y - rad <= S) f(X, Y);
      }
    };
    // (painted a step at a time, so that no one step holds up the page for long: litterStart runs them in turn)
    const steps = [];
    if (kind === 'grass') {
      // soil, dark between the blades, with crumbs and the odd pebble
      steps.push(() => {
        c.fillStyle = css(0x2c3d1f); c.fillRect(0, 0, S, S);
        for (let i = 0; i < 1500; i++) {
          const s = 0.8 + r() * 2.2;
          c.fillStyle = css(pick([0x4a3b29, 0x3e3122, 0x5a4831, 0x33291d, 0x2f4420]), 0.7 + r() * 0.6, 0.35 + r() * 0.5);
          c.fillRect(r() * S, r() * S, s, s * (0.5 + r() * 0.8));
        }
        for (let i = 0; i < 7; i++) {
          const x = r() * S, y = r() * S, a = (0.004 + r() * 0.004) * P, b = a * (0.6 + r() * 0.3), ang = r() * TAU, tone = pick([0x8a8478, 0x77716a, 0x968c7c, 0x7d6f60]);
          wrap(x, y, a + 3, (X, Y) => {
            c.beginPath(); c.ellipse(X + 1, Y + 1.4, a, b, ang, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.4)'; c.fill();
            const g = c.createLinearGradient(X - a, Y - a, X + a, Y + a);
            g.addColorStop(0, css(tone, 1.2)); g.addColorStop(1, css(tone, 0.75));
            c.beginPath(); c.ellipse(X, Y, a, b, ang, 0, TAU); c.fillStyle = g; c.fill();
          });
        }
      });
      // a blade seen from above, from t0 to t1 of its length: curving a little, narrowing to a point
      const bladePath = (b, t0, t1, X, Y) => {
        for (let side = 0; side < 2; side++) for (let i = 0; i <= 3; i++) {
          const t = side ? t1 - (t1 - t0) * i / 3 : t0 + (t1 - t0) * i / 3, a = b.a + b.bend * t, hw = b.w * 0.5 * Math.pow(1 - t, 0.6) + 0.12;
          const px = b.bend ? b.len / b.bend * (Math.sin(a) - Math.sin(b.a)) : Math.cos(a) * b.len * t;
          const py = b.bend ? -b.len / b.bend * (Math.cos(a) - Math.cos(b.a)) : Math.sin(a) * b.len * t;
          const s = side ? -hw : hw, x = X + px - Math.sin(a) * s, y = Y + py + Math.cos(a) * s;
          if (!side && !i) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.closePath();
      };
      const midPath = (b, X, Y) => {
        for (let i = 0; i <= 3; i++) {
          const t = 0.12 + 0.6 * i / 3, a = b.a + b.bend * t;
          const px = b.bend ? b.len / b.bend * (Math.sin(a) - Math.sin(b.a)) : Math.cos(a) * b.len * t;
          const py = b.bend ? -b.len / b.bend * (Math.cos(a) - Math.cos(b.a)) : Math.sin(a) * b.len * t;
          if (i) c.lineTo(X + px, Y + py); else c.moveTo(X + px, Y + py);
        }
      };
      // The blades, in three layers: short dark ones deep down, then tufts, then the tallest on top and lightest, with a
      // few dead ones gone the colour of straw. Each layer casts a soft shadow on the ones below, and each blade is darker
      // at its base, in the shade of the rest, than at its tip. (Drawn in batches, a path per colour: thousands of blades
      // one at a time would be slow to paint.)
      const STRAW = [0xa39a5c, 0xb3a768, 0x998d52, 0xbfb27a];
      const layer = (tufts, per, loose, len, wid, pal, straw, shade, rib) => {
        const cols = pal.concat(STRAW), bl = [];
        const add = (x, y, a) => {
          const bend = (r() - 0.5) * 1.3;
          bl.push({ x, y, a, bend: Math.abs(bend) < 0.01 ? 0.01 : bend, len: (len[0] + r() * (len[1] - len[0])) * P, w: wid[0] + r() * (wid[1] - wid[0]),
            c: r() < straw ? pal.length + Math.floor(r() * STRAW.length) : Math.floor(r() * pal.length) });
        };
        // a tuft: most lean over one way, in a fan, and some spread all round
        for (let t = 0; t < tufts; t++) {
          const x = r() * S, y = r() * S, n = per[0] + Math.floor(r() * (per[1] - per[0] + 1)), a0 = r() * TAU, fan = r() < 0.3 ? TAU : 1.4 + r() * 1.4;
          for (let i = 0; i < n; i++) {
            const a = fan === TAU ? a0 + (i + r() * 0.8) * TAU / n : a0 + ((i + r()) / n - 0.5) * fan, o = r() * 0.006 * P;
            add(x + Math.cos(a) * o, y + Math.sin(a) * o, a);
          }
        }
        for (let i = 0; i < loose; i++) add(r() * S, r() * S, r() * TAU);
        return [0, 1, 2, 3].map(k => () => {
          const B = bl.filter((b, i) => i % 4 === k);
          if (shade) {
            c.beginPath(); for (const b of B) wrap(b.x, b.y, b.len + 3, (X, Y) => bladePath(b, 0, 1, X + 1, Y + 1.4));
            c.fillStyle = 'rgba(0,0,0,' + shade + ')'; c.fill();
          }
          for (let ci = 0; ci < cols.length; ci++) {
            const C = B.filter(b => b.c === ci);
            if (!C.length) continue;
            for (const [t0, t1, kk] of [[0, 0.42, 0.7], [0.38, 0.74, 0.88], [0.7, 1, 1.0]]) {
              c.beginPath(); for (const b of C) wrap(b.x, b.y, b.len + 2, (X, Y) => bladePath(b, t0, t1, X, Y));
              c.fillStyle = css(cols[ci], kk); c.fill();
            }
            if (rib) {
              c.beginPath(); for (const b of C) wrap(b.x, b.y, b.len + 2, (X, Y) => midPath(b, X, Y));
              c.strokeStyle = css(cols[ci], 1.25, 0.3); c.lineWidth = 0.6; c.stroke();
            }
          }
        });
      };
      for (const L of [
        [0, 0, 5200, [0.018, 0.042], [1.3, 2.0], [0x3d5528, 0x38502a, 0x44602e, 0x334a24, 0x4a6430], 0.04, 0, false],
        [260, [5, 11], 500, [0.026, 0.06], [1.5, 2.3], [0x4a6a2e, 0x52742f, 0x47642a, 0x577834, 0x4c6c36, 0x54753b], 0.06, 0.26, true],
        [150, [4, 9], 260, [0.034, 0.075], [1.6, 2.5], [0x5c823a, 0x648a3c, 0x6b8e42, 0x5a7e3c, 0x70924a, 0x62883f], 0.08, 0.24, true]]) {
        let batch = null;
        for (let k = 0; k < 4; k++) steps.push(() => { if (!batch) batch = layer(...L); batch[k](); });
      }
    } else {
      steps.push(() => {
        // what the shader never shows (rank 1), coloured like the turf so the edges blend into it
        c.fillStyle = css(0x46652e); c.fillRect(0, 0, S, S);
        q.fillStyle = '#fff'; q.fillRect(0, 0, S, S);
        const items = [], rank = () => 0.02 + r() * 0.9;
        const disc = (ctx, X, Y, s) => { ctx.beginPath(); ctx.arc(X, Y, s, 0, TAU); };
        // clover: leaves of three, each leaflet with a pale band, in clusters, now and then with a round head of flowers
        const trefoil = (x, y, s, ang, tone, rank) => ({ x, y, rad: s * 2.3 + 2, rank, draw(ctx, X, Y, rk) {
          for (let j = 0; j < 3; j++) {
            const a = ang + j * TAU / 3, lx = X + Math.cos(a) * s * 0.95, ly = Y + Math.sin(a) * s * 0.95;
            ctx.beginPath(); ctx.ellipse(lx, ly, s, s * 0.82, a, 0, TAU);
            if (rk) { ctx.fillStyle = ctx.strokeStyle = grey(rank); ctx.lineWidth = 1.4; ctx.fill(); ctx.stroke(); continue; }
            ctx.fillStyle = css(tone, 0.88 + 0.12 * j); ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(18,28,10,0.55)'; ctx.stroke();
            ctx.beginPath(); ctx.arc(lx - Math.cos(a) * s * 0.35, ly - Math.sin(a) * s * 0.35, s * 0.55, a - 1.1, a + 1.1);
            ctx.strokeStyle = css(tone, 1.6, 0.55); ctx.lineWidth = 0.7; ctx.stroke();
          }
        } });
        const head = (x, y, s, rank) => {
          const fl = []; for (let i = 0; i < 9; i++) { const a = r() * TAU, d = Math.sqrt(r()) * s * 0.7; fl.push(Math.cos(a) * d, Math.sin(a) * d, r() < 0.5); }
          return { x, y, rad: s + 2, rank, draw(ctx, X, Y, rk) {
            disc(ctx, X, Y, s + (rk ? 0.7 : 0.4));
            if (rk) { ctx.fillStyle = grey(rank); ctx.fill(); return; }
            ctx.fillStyle = 'rgba(30,36,18,0.6)'; ctx.fill();
            disc(ctx, X, Y, s); ctx.fillStyle = css(0xd8cfc4); ctx.fill();
            for (let i = 0; i < fl.length; i += 3) { disc(ctx, X + fl[i], Y + fl[i + 1], Math.max(0.6, s * 0.22)); ctx.fillStyle = fl[i + 2] ? css(0xf4eeea) : css(0xb7a9a4); ctx.fill(); }
          } };
        };
        // a small white flower with a yellow eye (the shader tints these, patch by patch)
        const daisy = (x, y, s, rank) => {
          const n = 9 + Math.floor(r() * 4), a0 = r() * TAU;
          return { x, y, rad: s + 2, rank, draw(ctx, X, Y, rk) {
            disc(ctx, X, Y, s + (rk ? 0.7 : 0.4));
            if (rk) { ctx.fillStyle = grey(rank); ctx.fill(); return; }
            ctx.fillStyle = 'rgba(28,38,16,0.55)'; ctx.fill();
            ctx.beginPath();
            for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; ctx.moveTo(X + Math.cos(a) * s * 0.3, Y + Math.sin(a) * s * 0.3); ctx.lineTo(X + Math.cos(a) * s * 0.86, Y + Math.sin(a) * s * 0.86); }
            ctx.lineCap = 'round'; ctx.lineWidth = Math.max(0.9, s * 0.34); ctx.strokeStyle = css(0xf6f3ea); ctx.stroke();
            disc(ctx, X, Y, s * 0.3); ctx.fillStyle = css(0xe2a81e); ctx.fill();
          } };
        };
        // a buttercup: five round, glossy yellow petals
        const cup = (x, y, s, rank) => {
          const a0 = r() * TAU;
          return { x, y, rad: s + 2, rank, draw(ctx, X, Y, rk) {
            disc(ctx, X, Y, s + (rk ? 0.7 : 0.4));
            if (rk) { ctx.fillStyle = grey(rank); ctx.fill(); return; }
            ctx.fillStyle = 'rgba(28,38,16,0.55)'; ctx.fill();
            for (let i = 0; i < 5; i++) { const a = a0 + i * TAU / 5; disc(ctx, X + Math.cos(a) * s * 0.45, Y + Math.sin(a) * s * 0.45, s * 0.5); ctx.fillStyle = css(0xf2c21c, 0.88 + 0.06 * ((i * 3) % 5)); ctx.fill(); }
            disc(ctx, X, Y, s * 0.25); ctx.fillStyle = css(0x9a8a1a); ctx.fill();
            disc(ctx, X - s * 0.25, Y - s * 0.3, s * 0.2); ctx.fillStyle = 'rgba(255,255,230,0.55)'; ctx.fill();
          } };
        };
        for (let k = 0; k < 28; k++) {
          const cx = r() * S, cy = r() * S, R = (0.04 + r() * 0.05) * P, n = 5 + Math.floor(r() * 12), rk0 = 0.02 + r() * 0.78;
          const tone = pick([0x4f7a44, 0x5a8450, 0x46703c, 0x618a52, 0x527c48]);
          for (let i = 0; i < n; i++) {
            const a = r() * TAU, d = Math.sqrt(r()) * R;
            items.push(trefoil(cx + Math.cos(a) * d, cy + Math.sin(a) * d, (0.0068 + r() * 0.0035) * P, r() * TAU, tone, Math.min(0.92, rk0 + r() * 0.12)));
          }
          if (r() < 0.45) for (let i = 0, m = 1 + Math.floor(r() * 3); i < m; i++) {
            const a = r() * TAU, d = Math.sqrt(r()) * R * 0.8;
            items.push(head(cx + Math.cos(a) * d, cy + Math.sin(a) * d, (0.0075 + r() * 0.0025) * P, Math.min(0.92, rk0 + 0.04 + r() * 0.1)));
          }
        }
        for (let i = 0; i < 110; i++) items.push(daisy(r() * S, r() * S, (0.009 + r() * 0.005) * P, rank()));
        for (let i = 0; i < 45; i++) items.push(cup(r() * S, r() * S, (0.008 + r() * 0.004) * P, rank()));
        // highest rank first, at the bottom
        items.sort((a, b) => b.rank - a.rank);
        for (const it of items) wrap(it.x, it.y, it.rad, (X, Y) => { it.draw(c, X, Y, false); it.draw(q, X, Y, true); });
      });
    }
    steps.push(() => {
      const a = c.getImageData(0, 0, S, S).data, b = q ? q.getImageData(0, 0, S, S).data : null, d = new Uint8Array(S * S * 4);
      const LT = new Float32Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; LT[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
      // its average colour (linear, as the shader sees it); for the flowers, how much of the ground they cover at a quarter,
      // half, three quarters and full thickness, and their average colour, split into the part the shader tints and the rest
      const avg = [0, 0, 0], tU = [0, 0, 0], tT = [0, 0, 0], fr = [0, 0, 0, 0];
      let nf = 0;
      for (let i = 0; i < S * S; i++) {
        const o = i * 4, R = LT[a[o]], Gc = LT[a[o + 1]], B = LT[a[o + 2]];
        d[o] = a[o]; d[o + 1] = a[o + 1]; d[o + 2] = a[o + 2]; d[o + 3] = b ? b[o] : 255;
        avg[0] += R; avg[1] += Gc; avg[2] += B;
        if (!b) continue;
        const k = b[o] / 255;
        for (let j = 0; j < 4; j++) if (k < (j + 1) * 0.25) fr[j]++;
        if (k < 0.95) {
          const m = Math.min(R, B), w = m <= 0.25 ? 0 : m >= 0.5 ? 1 : (m - 0.25) / 0.25, ws = w * w * (3 - 2 * w);
          tU[0] += R * (1 - ws); tU[1] += Gc * (1 - ws); tU[2] += B * (1 - ws); tT[0] += R * ws; tT[1] += Gc * ws; tT[2] += B * ws; nf++;
        }
      }
      const n = S * S, rd = v => +v.toFixed(5);
      // The turf is kept as what it does to the ground's colour: each colour over the picture's average, a quarter scale
      // (so 0 to 4 times), straight (not as an sRGB colour, which is slower to read in software rendering). It averages to
      // a quarter, 1 once the shader multiplies it back up.
      if (!b) for (let i = 0; i < n * 4; i += 4) for (let k = 0; k < 3; k++) d[i + k] = Math.round(Math.min(1, LT[a[i + k]] / (avg[k] / n) / 4) * 255);
      const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat, THREE.UnsignedByteType);
      if (b) t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
      t.needsUpdate = true;
      return { tex: t, avg: avg.map(v => rd(v / n)), frac: fr.map(v => rd(v / n)), colU: tU.map(v => rd(v / Math.max(1, nf))), colT: tT.map(v => rd(v / Math.max(1, nf))) };
    });
    return steps;
  }
  // how much of the ground at (x, z) is grass, for the meadow floor: none on sand, mud or rock, and a little less on the
  // trodden ring round the middle and under the trees, where (the shader takes it more steeply for these) few flowers grow
  function grassAt(x, z, h, ny) {
    const dd = Math.hypot(x, z), f = W.forest(x, z);
    const dirt = smooth(34, 28, dd) * smooth(9, 17, dd) * 0.5 + smooth(9, 6.6, dd) * 0.4;
    const bare = Math.max(smooth(1.5, 0.3, h), smooth(0.1, -1.3, h), clamp(smooth(0.87, 0.7, ny) + smooth(27, 37, h) * 0.85, 0, 1));
    return (1 - bare) * (1 - 0.6 * dirt) * (1 - 0.3 * f);
  }
  // What the flowers and clover look like from afar (see LIT_FAR): used until the pictures are painted. (If the painting
  // changes, copy the new numbers in here from World.mdStats once it's done.)
  const MD_FAR = { frac: [0.01541, 0.0492, 0.08337, 0.11332], colU: [0.10822, 0.15414, 0.04587], colT: [0.08512, 0.08252, 0.07197] };
  // The shader's part, run before the leaves go on (so they lie on top of it). Near the eye the turf picture multiplies
  // the ground's colour, wherever it is grassy (the litter map's alpha, from grassAt); it averages to 1, so where it
  // blurs out with distance it changes nothing and can stop. The flowers and clover work like the leaves: their colour
  // from afar mixed in by how much of the ground they cover, and near the eye the picture itself, showing what is ranked
  // below how thick they grow there. How thick that is, and which flowers, come from two drifts of the shared noise.
  // Grass seen at a slant shows mostly the lit upper parts of its blades, so it looks lighter and a little yellower than
  // from above, where you see down between them; that also makes the open ground past the tufts (cover.js) match them.
  // And gusts go over the meadow, laying the grass over in lighter bands that run across the wind and travel with it
  // (the same way and as fast as the tufts' sway, about 4 m/s): the shared noise's smooth channel, read 83 m to a
  // repeat across the wind and 33 m along it (bands a few metres wide), sliding along it (uMdWind, from World.update) and
  // slowly changing as it goes. Both change over metres, so they are worked out at the ground's corners (vMdSh: how slanting, how gusty) and
  // cost the pixels one multiply.
  // (W.GUST_GLSL: how gusty it is at p, 0 to 1; needs W.litU's uLitN and uMdWind. cover.js uses it for the tufts too, so
  // they lighten and lean over as a gust goes through them.)
  W.GUST_GLSL = 'uniform highp sampler3D uLitN; uniform vec3 uMdWind;\nfloat hkGust(vec2 p) { return smoothstep(0.42, 0.85, texture(uLitN, vec3(dot(p, vec2(0.79, 0.61)) * 0.03 + uMdWind.x, dot(p, vec2(-0.61, 0.79)) * 0.012, uMdWind.z)).g); }';
  const MD_VERT_PARS = W.GUST_GLSL + '\nvarying vec2 vMdSh;';
  const MD_VERT = '  vMdSh = vec2(smoothstep(0.75, 0.99, 1.0 - abs(dot(normalize(cameraPosition - wp.xyz), vGroundN))), hkGust(wp.xz));';
  const MD_GLSL = 'uniform sampler2D uMdG; uniform sampler2D uMdB; uniform vec3 uMdC[2]; uniform vec4 uMdF; varying vec2 vMdSh;';
  function mdFrag() {
    const [MG, OG] = litMat(0.7, MD_TILE.grass, 0.21, 0.43), [MC, OC] = litMat(2.6, MD_TILE.grass * 4.3, 0.66, 0.3), [MB, OB] = litMat(2.2, MD_TILE.bloom, 0.57, 0.12);
    return [
      '    if (uLitDet > 0.5 && lit.a > 0.01 && lw < 0.15) {',
      '      vec2 mn = texture(uLitN, vec3(vBurnP * 0.061, 0.71)).rg;',
      '      float mk = clamp((mn.r - 0.4) * 2.0, 0.0, 0.95) * smoothstep(0.55, 1.0, lit.a);',
      // the flowers' colour in this patch: daisies, buttercups, violets, or daisies again
      '      vec3 mt = mix(vec3(1.0), vec3(1.0, 0.78, 0.12), smoothstep(0.38, 0.43, mn.g));',
      '      mt = mix(mt, vec3(0.55, 0.32, 0.9), smoothstep(0.5, 0.55, mn.g));',
      '      mt = mix(mt, vec3(1.0), smoothstep(0.62, 0.67, mn.g));',
      '      vec3 gc = diffuseColor.rgb;',
      '      float gnear = 1.0 - smoothstep(0.012, 0.03, lw), gmid = (1.0 - gnear) * (1.0 - smoothstep(0.07, 0.15, lw)) * 0.6;',
      '      if (gnear > 0.001) {',
      '        vec4 gs = textureGrad(uMdG, ' + MG + ' * vBurnP + ' + OG + ', ' + MG + ' * lpx, ' + MG + ' * lpy);',
      '        gc *= mix(vec3(1.0), gs.rgb * 4.0, gnear * lit.a);',
      '      }',
      // (farther off, the same turf at four times the size: longer grass, in clumps, which is all that shows from there)
      '      if (gmid > 0.001) {',
      '        vec4 gs = textureGrad(uMdG, ' + MC + ' * vBurnP + ' + OC + ', ' + MC + ' * lpx, ' + MC + ' * lpy);',
      '        gc *= mix(vec3(1.0), gs.rgb * 4.0, gmid * lit.a);',
      '      }',
      '      if (mk > 0.01) {',
      '        vec3 mf = mix(gc, (uMdC[0] + uMdC[1] * mt) * lg, litFr(uMdF, mk) * (1.0 - smoothstep(0.1, 0.15, lw)));',
      '        float mnear = 1.0 - smoothstep(0.02, 0.055, lw);',
      '        if (mnear > 0.001) {',
      '          vec4 ms = textureGrad(uMdB, ' + MB + ' * vBurnP + ' + OB + ', ' + MB + ' * lpx, ' + MB + ' * lpy);',
      '          vec3 mc = mix(gc, ms.rgb * mix(vec3(1.0), mt, smoothstep(0.25, 0.5, min(ms.r, ms.b))) * lg, smoothstep(ms.a - 0.03, ms.a + 0.03, mk));',
      '          mf = mix(mf, mc, mnear);',
      '        }',
      '        gc = mf;',
      '      }',
      '      diffuseColor.rgb = gc;',
      '    }'].join('\n');
  }
  // ------------------------------------------------------------------ the forest floor
  // Fallen leaves and needles under the trees, drawn by the ground's own shader (no extra triangles). Three small
  // pictures are painted here once, each tiling without a seam: oak leaves (with a few twigs and acorns), birch leaves,
  // and pine needles in their pairs (with cones), all lying on dark leaf mould. Every leaf, clump of needles, twig or cone
  // also gets a rank, kept in the picture's alpha: where the litter is thin only the things ranked below how thick it
  // is there show, so towards the edge of a tree's spread the leaves thin out one by one onto the grass rather than
  // fading. The low ranks are painted last, on top, so a leaf only ever lies on things that disappear before it does,
  // and its baked shadow only ever falls on something that is showing. The mould between them has rank 1: it shows only
  // where the litter is thickest.
  const LIT_TILE = { oak: 1.35, birch: 0.85, pine: 0.75 };        // metres of ground each picture covers
  const LIT_PAL = {
    oak: [0x6b5238, 0x5c4630, 0x76593a, 0x4f3c2a, 0x846a4a, 0x66503a, 0x5a4a32, 0x725438, 0x47362a, 0x6a6340, 0x7d5c3c],
    birch: [0x8f7b44, 0x806c3c, 0x998347, 0x735f38, 0xa48c4b, 0x82683f, 0x665534, 0x8f7442, 0x9c8a49, 0x6c5a37],
    pine: [0x76563a, 0x664a32, 0x806444, 0x5a422e, 0x8a7050, 0x6e5c48, 0x785640],
    duff: { oak: 0x33271c, birch: 0x3a2e1f, pine: 0x35261b }
  };
  function litterPaint(kind) {
    const S = 512, P = S / LIT_TILE[kind], r = HK.rng({ oak: 311, birch: 312, pine: 313 }[kind]), TAU = Math.PI * 2;
    // (painted on the processor: it is read straight back, which from a canvas the graphics card draws is slow)
    const mk = () => { const cv = document.createElement('canvas'); cv.width = cv.height = S; return cv.getContext('2d', { willReadFrequently: true }); };
    const c = mk(), q = mk();
    const css = (h, k, a) => 'rgba(' + Math.min(255, ((h >> 16) & 255) * k | 0) + ',' + Math.min(255, ((h >> 8) & 255) * k | 0) + ',' + Math.min(255, (h & 255) * k | 0) + ',' + (a == null ? 1 : a) + ')';
    const grey = v => { const g = Math.round(v * 255); return 'rgb(' + g + ',' + g + ',' + g + ')'; };
    const pal = LIT_PAL[kind], pick = () => pal[Math.floor(r() * pal.length)], duff = LIT_PAL.duff[kind];
    // (painted a step at a time, so that no one step holds up the page for long: litterStart runs them in turn)
    const steps = [], items = [];
    // the mould: dark, with specks and crumbs of older leaves
    steps.push(() => {
      c.fillStyle = css(duff, 1); c.fillRect(0, 0, S, S);
      q.fillStyle = '#fff'; q.fillRect(0, 0, S, S);
      for (let i = 0; i < 3200; i++) {
        const x = r() * S, y = r() * S, s = 0.8 + r() * 2.4;
        c.fillStyle = css(r() < 0.55 ? duff : pick(), 0.55 + r() * 0.9, 0.22 + r() * 0.4);
        c.fillRect(x, y, s, s * (0.4 + r()));
      }
    });
    // a path through points given in the thing's own frame (u along it, v across, in pixels), centred on X, Y
    const path = (ctx, pts, X, Y, ca, sa) => {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 2) { const u = pts[i], v = pts[i + 1], x = X + u * ca - v * sa, y = Y + u * sa + v * ca; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.closePath();
    };
    const lines = (ctx, segs, X, Y, ca, sa) => {
      ctx.beginPath();
      for (let i = 0; i < segs.length; i += 4) {
        ctx.moveTo(X + segs[i] * ca - segs[i + 1] * sa, Y + segs[i] * sa + segs[i + 1] * ca);
        ctx.lineTo(X + segs[i + 2] * ca - segs[i + 3] * sa, Y + segs[i + 2] * sa + segs[i + 3] * ca);
      }
    };
    // a leaf: its outline from base to tip and back (u from -len/2 to len/2), a stem, and veins
    const leaf = (len, wd, oak) => {
      const out = [], veins = [], n = oak ? 46 : 36, lobes = 3.6 + r() * 1.4, ph = [r(), r()], teeth = 11 + r() * 4;
      const hw = (t, s) => {
        if (oak) {
          const env = Math.pow(Math.sin(Math.PI * Math.pow(t, 1.35)), 0.8);
          return env * (0.52 + 0.48 * Math.pow(Math.abs(Math.cos(Math.PI * (lobes * t + ph[s]))), 0.6));
        }
        const f = (t * teeth) % 1;
        return Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.85) * (1 - 0.12 * t) * (0.95 + 0.07 * (f < 0.7 ? f / 0.7 : (1 - f) / 0.3));
      };
      for (let i = 0; i <= n; i++) { const t = i / n; out.push((t - 0.5) * len, -hw(t, 0) * wd * len); }
      for (let i = n - 1; i > 0; i--) { const t = i / n; out.push((t - 0.5) * len, hw(t, 1) * wd * len); }
      if (oak) {
        // a vein out to every lobe
        for (let s = 0; s < 2; s++) for (let m = 1; m < 6; m++) {
          const t = (m - ph[s]) / lobes;
          if (t > 0.12 && t < 0.88) veins.push((t - 0.58) * len, 0, (t - 0.5) * len, (s ? 1 : -1) * hw(t, s) * wd * len * 0.82);
        }
      } else {
        for (let s = 0; s < 2; s++) for (let m = 0; m < 6; m++) { const t = 0.12 + m * 0.13; veins.push((t - 0.5) * len, 0, (t - 0.38) * len, (s ? 1 : -1) * hw(t + 0.12, s) * wd * len * 0.85); }
      }
      return { out, veins, stem: [(-0.5 - (oak ? 0.1 : 0.32)) * len, 0, 0.45 * len, 0] };
    };
    const leafItem = (x, y, ang, len, wd, oak, colr, rank) => {
      const L = leaf(len, wd, oak), spots = [];
      if (oak && r() < 0.3) for (let i = 0, n = 2 + r() * 4; i < n; i++) spots.push((r() - 0.5) * len * 0.6, (r() - 0.5) * len * wd * 0.8, 0.6 + r() * 1.4);
      const midK = oak ? 0.7 : 1.18, side = r() < 0.5 ? 1 : -1;
      return { x, y, rad: len * 0.75, rank, draw(ctx, X, Y, rk) {
        const ca = Math.cos(ang), sa = Math.sin(ang);
        if (rk) {
          ctx.fillStyle = ctx.strokeStyle = grey(rank);
          path(ctx, L.out, X, Y, ca, sa); ctx.lineWidth = 1; ctx.fill(); ctx.stroke();
          lines(ctx, L.stem, X, Y, ca, sa); ctx.lineWidth = 1.2; ctx.stroke();
          return;
        }
        // its shadow on whatever it lies on
        path(ctx, L.out, X + 1.1, Y + 1.5, ca, sa); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
        lines(ctx, L.stem, X + 1, Y + 1.3, ca, sa); ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.2; ctx.stroke();
        // lit more on one side than the other, as if it curls
        const h = len * wd * side, g = ctx.createLinearGradient(X + sa * h, Y - ca * h, X - sa * h, Y + ca * h);
        g.addColorStop(0, css(colr, 1.2)); g.addColorStop(1, css(colr, 0.78));
        path(ctx, L.out, X, Y, ca, sa); ctx.fillStyle = g; ctx.fill();
        ctx.lineWidth = 0.9; ctx.strokeStyle = css(colr, 0.55, 0.55); ctx.stroke();
        for (let i = 0; i < spots.length; i += 3) {
          const u = spots[i], v = spots[i + 1];
          ctx.beginPath(); ctx.arc(X + u * ca - v * sa, Y + u * sa + v * ca, spots[i + 2], 0, TAU); ctx.fillStyle = css(colr, 0.45, 0.6); ctx.fill();
        }
        lines(ctx, L.stem, X, Y, ca, sa); ctx.strokeStyle = css(colr, midK, 0.7); ctx.lineWidth = oak ? 1.1 : 0.9; ctx.stroke();
        lines(ctx, L.veins, X, Y, ca, sa); ctx.strokeStyle = css(colr, midK, 0.38); ctx.lineWidth = 0.65; ctx.stroke();
      } };
    };
    // a twig: a crooked stick with a side shoot or two
    const twigItem = (x, y, ang, len, w, rank) => {
      const segs = [], k = 4;
      let u = -len / 2, v = 0, a = 0;
      for (let i = 0; i < k; i++) {
        const nu = u + Math.cos(a) * len / k, nv = v + Math.sin(a) * len / k;
        segs.push(u, v, nu, nv);
        if (i && r() < 0.45) { const b = a + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.5), l = len * (0.12 + r() * 0.15); segs.push(u, v, u + Math.cos(b) * l, v + Math.sin(b) * l); }
        u = nu; v = nv; a += (r() - 0.5) * 0.5;
      }
      const tone = 0x5d4c3c;
      return { x, y, rad: len * 0.6, rank, draw(ctx, X, Y, rk) {
        const ca = Math.cos(ang), sa = Math.sin(ang);
        ctx.lineCap = 'round';
        if (rk) { lines(ctx, segs, X, Y, ca, sa); ctx.strokeStyle = grey(rank); ctx.lineWidth = w; ctx.stroke(); return; }
        lines(ctx, segs, X + 1, Y + 1.4, ca, sa); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = w; ctx.stroke();
        lines(ctx, segs, X, Y, ca, sa); ctx.strokeStyle = css(tone, 0.85); ctx.stroke();
        lines(ctx, segs, X - sa * w * 0.2, Y + ca * w * 0.2, ca, sa); ctx.strokeStyle = css(tone, 1.35, 0.6); ctx.lineWidth = w * 0.35; ctx.stroke();
      } };
    };
    // an acorn (oak) or a cone (pine): a small oval with a cup, or with rows of scales
    const nutItem = (x, y, ang, len, cone, rank) => ({ x, y, rad: len * 0.7, rank, draw(ctx, X, Y, rk) {
      const w = len * (cone ? 0.32 : 0.36);
      const oval = (x0, y0) => { ctx.save(); ctx.translate(x0, y0); ctx.rotate(ang); ctx.beginPath(); ctx.ellipse(0, 0, len / 2, w, 0, 0, TAU); ctx.restore(); };
      if (rk) { oval(X, Y); ctx.fillStyle = grey(rank); ctx.fill(); return; }
      oval(X + 1.2, Y + 1.6); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
      ctx.save(); ctx.translate(X, Y); ctx.rotate(ang);
      ctx.beginPath(); ctx.ellipse(0, 0, len / 2, w, 0, 0, TAU);
      const g = ctx.createLinearGradient(0, -w, 0, w);
      if (cone) {
        g.addColorStop(0, css(0x7d5634, 1.1)); g.addColorStop(1, css(0x4a2f1c, 0.9));
        ctx.fillStyle = g; ctx.fill();
        // the scales: rows of little tips, lighter at their edges
        for (let i = 0; i < 7; i++) for (let j = -2; j <= 2; j++) {
          const u = -len * 0.42 + i * len * 0.135, v = (j + (i % 2) * 0.5) * w * 0.38, s = len * 0.07 * (1 - Math.abs(u) / len);
          if (Math.abs(v) > w * 0.85 * Math.sqrt(Math.max(0, 1 - (2 * u / len) * (2 * u / len)))) continue;
          ctx.beginPath(); ctx.arc(u, v, s, -1.2, 1.2); ctx.strokeStyle = css(0x9a7448, 1, 0.75); ctx.lineWidth = 0.8; ctx.stroke();
        }
      } else {
        g.addColorStop(0, css(0x9c7a3c, 1.15)); g.addColorStop(1, css(0x6e5228, 0.9));
        ctx.fillStyle = g; ctx.fill();
        ctx.beginPath(); ctx.ellipse(-len * 0.3, 0, len * 0.22, w * 1.05, 0, 0, TAU); ctx.fillStyle = css(0x5e4a2c, 0.9); ctx.fill();
        ctx.beginPath(); ctx.arc(len * 0.08, -w * 0.35, len * 0.1, 0, TAU); ctx.fillStyle = 'rgba(255,240,200,0.18)'; ctx.fill();
      }
      ctx.restore();
    } });
    // a clump of fallen needles, in their pairs, mostly lying the same way, with a soft shadow under it (each pair is its
    // own small stroke: much quicker to paint than one long path of overlapping ones)
    const clumpItem = (x, y, rank, colr) => {
      const vs = [], n = 26 + (r() * 14 | 0), th = r() * TAU, loose = r() < 0.45 ? TAU : 1.3, R = 0.045 * P;
      const tones = [css(colr, 0.82), css(colr, 0.98), css(colr, 1.14)];
      for (let i = 0; i < n; i++) {
        const a = th + (r() - 0.5) * loose, l = (0.032 + r() * 0.02) * P, ox = (r() - 0.5) * 2 * R, oy = (r() - 0.5) * 2 * R, s1 = 0.05 + r() * 0.07, s2 = 0.05 + r() * 0.07;
        vs.push(ox + Math.cos(a - s1) * l, oy + Math.sin(a - s1) * l, ox, oy, ox + Math.cos(a + s2) * l, oy + Math.sin(a + s2) * l, r() * 3 | 0);
      }
      return { x, y, rad: R + 0.055 * P, rank, draw(ctx, X, Y, rk) {
        if (!rk) {
          const g = ctx.createRadialGradient(X + 1, Y + 1.4, 0, X + 1, Y + 1.4, R * 1.6);
          g.addColorStop(0, 'rgba(0,0,0,0.24)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.fillRect(X + 1 - R * 1.6, Y + 1.4 - R * 1.6, R * 3.2, R * 3.2);
        }
        ctx.lineCap = 'butt'; ctx.lineJoin = 'bevel'; ctx.lineWidth = 1.05;
        if (rk) ctx.strokeStyle = grey(rank);
        for (let i = 0; i < vs.length; i += 7) {
          if (!rk) ctx.strokeStyle = tones[vs[i + 6]];
          ctx.beginPath(); ctx.moveTo(X + vs[i], Y + vs[i + 1]); ctx.lineTo(X + vs[i + 2], Y + vs[i + 3]); ctx.lineTo(X + vs[i + 4], Y + vs[i + 5]); ctx.stroke();
        }
      } };
    };
    const rank = () => 0.02 + r() * 0.9;
    steps.push(() => {
      if (kind === 'oak') {
        for (let i = 0; i < 4; i++) items.push(twigItem(r() * S, r() * S, r() * TAU, (0.16 + r() * 0.2) * P, 1.8 + r() * 1.4, rank()));
        for (let i = 0; i < 8; i++) items.push(nutItem(r() * S, r() * S, r() * TAU, 0.022 * P, false, rank()));
        for (let i = 0; i < 700; i++) items.push(leafItem(r() * S, r() * S, r() * TAU, (0.085 + r() * 0.05) * P, 0.32 + r() * 0.08, true, pick(), rank()));
      } else if (kind === 'birch') {
        for (let i = 0; i < 2; i++) items.push(twigItem(r() * S, r() * S, r() * TAU, (0.12 + r() * 0.12) * P, 1.2 + r() * 0.8, rank()));
        for (let i = 0; i < 800; i++) items.push(leafItem(r() * S, r() * S, r() * TAU, (0.042 + r() * 0.022) * P, 0.36 + r() * 0.08, false, pick(), rank()));
      } else {
        for (let i = 0; i < 3; i++) items.push(twigItem(r() * S, r() * S, r() * TAU, (0.14 + r() * 0.16) * P, 1.8 + r() * 1.2, rank()));
        for (let i = 0; i < 3; i++) items.push(nutItem(r() * S, r() * S, r() * TAU, (0.055 + r() * 0.025) * P, true, rank()));
        for (let i = 0; i < 340; i++) items.push(clumpItem(r() * S, r() * S, rank(), pick()));
      }
      // highest rank first, at the bottom
      items.sort((a, b) => b.rank - a.rank);
    });
    // then drawn an eighth at a time, each drawn again across any edge it overlaps, so the picture tiles
    for (let k = 0; k < 8; k++) steps.push(() => {
      for (let i = Math.round(items.length * k / 8), i1 = Math.round(items.length * (k + 1) / 8); i < i1; i++) {
        const it = items[i];
        for (let oy = -S; oy <= S; oy += S) for (let ox = -S; ox <= S; ox += S) {
          const X = it.x + ox, Y = it.y + oy;
          if (X + it.rad < 0 || X - it.rad > S || Y + it.rad < 0 || Y - it.rad > S) continue;
          it.draw(c, X, Y, false); it.draw(q, X, Y, true);
        }
      }
    });
    steps.push(() => {
      const a = c.getImageData(0, 0, S, S).data, b = q.getImageData(0, 0, S, S).data, d = new Uint8Array(S * S * 4);
      // what it looks like from far off, where the picture is too fine to draw: how much of the ground it covers once the
      // litter is a quarter, half, three quarters and fully thick, and its colour (linear, as the shader sees it) with
      // and without the mould
      const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      const LT = new Float32Array(256); for (let i = 0; i < 256; i++) LT[i] = lin(i);
      const fr = [0, 0, 0, 0], cl = [0, 0, 0], ca = [0, 0, 0];
      let nl = 0;
      for (let i = 0; i < S * S; i++) {
        const o = i * 4, rk = b[o];
        d[o] = a[o]; d[o + 1] = a[o + 1]; d[o + 2] = a[o + 2]; d[o + 3] = rk;
        const R = LT[a[o]], Gc = LT[a[o + 1]], B = LT[a[o + 2]], k = rk / 255;
        ca[0] += R; ca[1] += Gc; ca[2] += B;
        if (k < 0.95) { cl[0] += R; cl[1] += Gc; cl[2] += B; nl++; }
        for (let j = 0; j < 4; j++) if (k < (j + 1) * 0.25) fr[j]++;
      }
      const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat, THREE.UnsignedByteType);
      t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
      t.needsUpdate = true;
      const n = S * S;
      return { tex: t, frac: fr.map(v => v / n), leafCol: cl.map(v => v / Math.max(1, nl)), allCol: ca.map(v => v / n) };
    });
    return steps;
  }
  // how thick the fallen litter lies at each corner of the height grid, and of which kind (oak, birch, pine): full under
  // a crown, thinning out to nothing a little past its edge, and blown a little to the east
  let LIT = null;
  function litterMap() {
    LIT = new Float32Array(N * N * 3);
    const RAD = { oak: 4.6, birch: 2.8, pine: 3.3 }, KI = { oak: 0, birch: 1, pine: 2 };
    for (const t of trees) {
      const R = RAD[t.type] * t.s, cx = t.x + R * 0.12, cz = t.z + R * 0.05, R1 = R * 1.7, R0 = R * 0.45, ki = KI[t.type];
      const i0 = Math.max(0, Math.floor((cx - R1 + HALF) / CELL)), i1 = Math.min(N - 1, Math.ceil((cx + R1 + HALF) / CELL));
      const j0 = Math.max(0, Math.floor((cz - R1 + HALF) / CELL)), j1 = Math.min(N - 1, Math.ceil((cz + R1 + HALF) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const dd = Math.hypot(-HALF + i * CELL - cx, -HALF + j * CELL - cz);
        if (dd < R1) LIT[(i + j * N) * 3 + ki] += smooth(R1, R0, dd);
      }
    }
    const d = new Uint8Array(N * N * 4);
    for (let k = 0; k < N * N; k++) {
      for (let c = 0; c < 3; c++) d[k * 4 + c] = Math.round(clamp(LIT[k * 3 + c], 0, 1) * 255);
      // (and in its alpha, how much of the ground is grass, for the meadow floor: none where the leaves lie thick enough
      // to smother it, which also spares the shader the turf there, where the leaves would hide nearly all of it)
      const g = grassAt(-HALF + (k % N) * CELL, -HALF + Math.floor(k / N) * CELL, H[k], NRM[k * 3 + 1]);
      d[k * 4 + 3] = Math.round(g * (1 - smooth(0.45, 1, LIT[k * 3] + LIT[k * 3 + 1] + LIT[k * 3 + 2])) * 255);
    }
    const tex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    return tex;
  }
  // how thick the litter is at (x, z), all kinds together, 0..1 (cover.js thins the grass with it)
  W.litterAt = function (x, z) {
    if (!LIT) return 0;
    const gx = clamp((x + HALF) / CELL, 0, N - 1.001), gz = clamp((z + HALF) / CELL, 0, N - 1.001), i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j;
    const at = k => Math.min(1, LIT[k * 3] + LIT[k * 3 + 1] + LIT[k * 3 + 2]), k = i + j * N;
    return lerp(lerp(at(k), at(k + 1), fx), lerp(at(k + N), at(k + N + 1), fx), fz);
  };
  const litU = W.litU = {
    uLitM: { value: null }, uLitMap: { value: new THREE.Vector4() }, uLitO: { value: null }, uLitB: { value: null }, uLitP: { value: null },
    uLitDet: { value: 1 }, uLitN: { value: null },
    uLitC: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3()) }, uLitF: { value: [0, 1, 2].map(() => new THREE.Vector4()) },
    // the meadow floor's (see meadowPaint)
    uMdG: { value: null }, uMdB: { value: null }, uMdC: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uMdF: { value: new THREE.Vector4() },
    uMdWind: { value: new THREE.Vector3() }
  };
  // What each kind looks like from afar, as litterPaint measures it: used until the pictures are painted, and on Fast,
  // where they never are. (If the painting changes, copy the new numbers in here from World.litStats once it's done.)
  const LIT_FAR = {
    oak: { frac: [0.41677, 0.67801, 0.83674, 0.89725], leafCol: [0.1174, 0.07092, 0.0329], allCol: [0.10818, 0.06538, 0.03056] },
    birch: { frac: [0.35472, 0.60842, 0.75976, 0.84327], leafCol: [0.22249, 0.15451, 0.04652], allCol: [0.19271, 0.13351, 0.04106] },
    pine: { frac: [0.37469, 0.71645, 0.88537, 0.97728], leafCol: [0.10293, 0.05899, 0.02994], allCol: [0.09973, 0.05717, 0.02905] }
  };
  const LIT_KINDS = ['oak', 'birch', 'pine'];
  const litFar = (i, L) => { litU.uLitC.value[i * 2].fromArray(L.leafCol); litU.uLitC.value[i * 2 + 1].fromArray(L.allCol); litU.uLitF.value[i].fromArray(L.frac); };
  const mdFar = L => { litU.uMdC.value[0].fromArray(L.colU); litU.uMdC.value[1].fromArray(L.colT); litU.uMdF.value.fromArray(L.frac); };
  let litState = 0, litWant = 0;     // the pictures: 0 not started, 1 being painted, 2 ready; how much detail is wanted
  function litterSetup() {
    litU.uLitM.value = litterMap();
    const s = 1 / (CELL * N), o = (HALF / CELL + 0.5) / N;
    litU.uLitMap.value.set(s, s, o, o);
    litU.uLitN.value = HK.noise3(true);
    LIT_KINDS.forEach((k, i) => litFar(i, LIT_FAR[k]));
    mdFar(MD_FAR);
  }
  // The pictures take a moment to paint, so it is done after loading, one at a time with a pause between (it never holds
  // up the start), and only once they're wanted (not on Fast); until then the ground has the colours from afar.
  function litterStart() {
    if (litState) return;
    litState = 1;
    // Each picture is made when its turn comes, painted a step at a time with a pause between (so the page and the menu
    // keep moving), and put to use with what its last step gives. The meadow's first: it is what you see at the start.
    const jobs = [
      [() => meadowPaint('grass'), L => { litU.uMdG.value = L.tex; W.mdStats = { grassAvg: L.avg }; }],
      [() => meadowPaint('bloom'), L => { litU.uMdB.value = L.tex; mdFar(L); W.mdStats.bloom = { frac: L.frac, colU: L.colU, colT: L.colT }; }]
    ].concat(LIT_KINDS.map((k, i) => [() => litterPaint(k), L => {
      litU[['uLitO', 'uLitB', 'uLitP'][i]].value = L.tex; litFar(i, L);
      W.litStats = W.litStats || {}; W.litStats[k] = { frac: L.frac, leafCol: L.leafCol, allCol: L.allCol };
    }]));
    let j = 0, steps = null, i = 0;
    const step = () => {
      if (!steps) { steps = jobs[j][0](); i = 0; }
      const out = steps[i++]();
      if (i === steps.length) { jobs[j++][1](out); steps = null; }
      if (j < jobs.length) setTimeout(step, 20);
      else { litState = 2; litU.uLitDet.value = litWant; litAniso(); }
    };
    setTimeout(step, 60);
  }
  W.litterReady = () => litState === 2;
  // how much of it to draw: 0 only the colours from afar (Fast), 1 one layer of each kind's picture (Balanced), 2 two
  // (the pictures are filtered for slanting views only on Pretty: in software rendering that alone doubles the cost)
  const litAniso = () => { for (const k of ['uLitO', 'uLitB', 'uLitP', 'uMdG', 'uMdB']) { const t = litU[k].value, a = litWant > 1 ? 4 : 1; if (t && t.anisotropy !== a) { t.anisotropy = a; t.needsUpdate = true; } } };
  W.litterDetail = function (level) { litWant = level; litU.uLitDet.value = litState === 2 ? level : 0; litAniso(); if (level) litterStart(); };
  // The shader's part, run on the ground's colour before it is lit (so the burnt ground and wet shores still go over
  // it). Near the eye the pictures are laid down at two turns and sizes, the second one sparser and on top, so their
  // repeats don't line up; pine first, then birch, then oak on top. Farther off, where a leaf would be a pixel or two,
  // the average colour each kind has from afar is mixed in instead, by how much of the ground it covers there: it is
  // what the pictures blur into, so the change can't be seen. How thick the litter is wanders in drifts (the shared
  // noise), so it is patchy even under a crown. Off on Fast (W.litterDetail), which keeps only the colours from afar.
  const litMat = (ang, tile, ox, oy) => {
    const c = Math.cos(ang) / tile, s = Math.sin(ang) / tile;
    return ['mat2(' + [c, s, -s, c].map(v => v.toFixed(5)).join(', ') + ')', 'vec2(' + ox.toFixed(3) + ', ' + oy.toFixed(3) + ')'];
  };
  const LIT_LAYERS = [
    ['uLitP', 'b', 1, litMat(0.4, LIT_TILE.pine, 0.11, 0.53)],
    ['uLitB', 'g', 1, litMat(1.1, LIT_TILE.birch, 0.27, 0.06)], ['uLitB', 'g', 0.5, litMat(2.9, LIT_TILE.birch * 1.19, 0.61, 0.38)],
    ['uLitO', 'r', 1, litMat(0.3, LIT_TILE.oak, 0.0, 0.0)], ['uLitO', 'r', 0.5, litMat(2.4, LIT_TILE.oak * 1.21, 0.37, 0.71)]
  ];
  // (the second, sparser layer of each kind is only drawn on Pretty: uLitDet 2)
  const LIT_GLSL = [
    'uniform sampler2D uLitM; uniform vec4 uLitMap; uniform sampler2D uLitO; uniform sampler2D uLitB; uniform sampler2D uLitP;',
    'uniform float uLitDet; uniform highp sampler3D uLitN; uniform vec3 uLitC[6]; uniform vec4 uLitF[3];',
    MD_GLSL,
    // how much of the ground a kind covers once its litter is k thick (straight lines between the four measured points)
    'float litFr(vec4 L, float k) {',
    '  float x = clamp(k, 0.0, 1.0) * 4.0, i = min(floor(x), 3.0);',
    '  float lo = i < 0.5 ? 0.0 : i < 1.5 ? L.x : i < 2.5 ? L.y : L.z, hi = i < 0.5 ? L.x : i < 1.5 ? L.y : i < 2.5 ? L.z : L.w;',
    // (and past full, the mould fills the last gaps)
    '  return mix(lo, hi, x - i) + (1.0 - L.w) * smoothstep(0.97, 1.03, k);',
    '}',
    // one layer: the things ranked below k show
    // (On Balanced the pictures aren't filtered for slanting views, so each would blur by the longer of its two slopes,
    // the stretch along the view; and blurred together, the ranks of neighbouring leaves run into one another, so a
    // few metres off thin litter turned into dark blotches with ragged edges. There the longer slope is cut to one and a
    // half times the shorter, which keeps the leaves apart for no extra reads of the picture, and the cut-off between
    // showing and not is softened as the picture shrinks, which smooths their edges.)
    'void litLay(inout vec3 c, sampler2D t, vec2 uv, vec2 gx, vec2 gy, float k, float g) {',
    '  float w = 0.03;',
    '  if (uLitDet < 1.5) {',
    '    float lx = dot(gx, gx), ly = dot(gy, gy);',
    '    if (ly > 2.25 * lx) gy *= sqrt(2.25 * lx / ly); else if (lx > 2.25 * ly) gx *= sqrt(2.25 * ly / lx);',
    '    w += 0.07 * smoothstep(1.0, 3.0, 0.5 * log2(max(max(dot(gx, gx), dot(gy, gy)) * 262144.0, 1e-12)));',
    '  }',
    '  vec4 s = textureGrad(t, uv, gx, gy);',
    '  c = mix(c, s.rgb * g, smoothstep(s.a - w, s.a + w, k));',
    '}'].join('\n');
  const LIT_FRAG = [
    '  {',
    // (the slopes are taken out here, where every pixel runs, so the pictures are blurred right inside the branches)
    '    vec2 lpx = dFdx(vBurnP), lpy = dFdy(vBurnP);',
    // (the map stops at the square's edge, so out on the hills, where nothing lies or grows anyway, it is let go, and
    // past where it is all gone none of this is worked out)
    '    if (dot(vBurnP, vBurnP) < ' + ((W.RIM_IN + 8) * (W.RIM_IN + 8)) + '.0) {',
    '    vec4 lit = texture(uLitM, vBurnP * uLitMap.xy + uLitMap.zw) * (1.0 - smoothstep(' + (W.RIM_IN + 2) + '.0, ' + (W.RIM_IN + 8) + '.0, length(vBurnP))) * (1.0 - 0.9 * hkSteep);',
    // how much ground one pixel covers, allowing for the stretch along a slanting view that filtering takes care of
    // (on Pretty, where the pictures are filtered for slanting views, uLitDet 2; on Balanced they blur sooner, so stop sooner)
    '    float lx = length(lpx), ly = length(lpy), lw = max(min(lx, ly), max(lx, ly) * (uLitDet > 1.5 ? 0.25 : 0.6));',
    '    float lg = 1.0;',
    '    #ifdef USE_MAP',
    '      lg = sampledDiffuseColor.r;',
    '    #endif',
    // the meadow floor (see meadowPaint)
    mdFrag(),
    // the meadow seen at a slant, lighter and a little yellower, more so where a gust lays it over (see MD_VERT)
    '    if (lit.a > 0.01) diffuseColor.rgb *= 1.0 + lit.a * (0.07 * vMdSh.x + 0.17 * vMdSh.y * (0.5 + 0.5 * vMdSh.x)) * vec3(1.0, 1.02, 0.8);',
    '    if (lit.r + lit.g + lit.b > 0.004) {',
    '      vec3 lk = lit.rgb * (0.3 + 1.2 * texture(uLitN, vec3(vBurnP * 0.083, 0.37)).r);',
    // where it lies thin, out in the sun at the edge of a tree's spread, it is dry and lighter (and the leaves don't make
    // dark blotches on the open ground); where it lies thick it stays damp and dark. Birch leaves, already pale, the least.
    '      vec3 ld = lg * (1.0 + vec3(0.8, 0.2, 0.6) * (1.0 - smoothstep(0.35, 0.95, lk)));',
    '      vec3 lc = diffuseColor.rgb, lf = lc;',
    '      lf = mix(lf, mix(uLitC[4], uLitC[5], smoothstep(0.97, 1.03, lk.b)) * ld.b, litFr(uLitF[2], lk.b));',
    '      lf = mix(lf, mix(uLitC[2], uLitC[3], smoothstep(0.97, 1.03, lk.g)) * ld.g, litFr(uLitF[1], lk.g));',
    '      lf = mix(lf, mix(uLitC[0], uLitC[1], smoothstep(0.97, 1.03, lk.r)) * ld.r, litFr(uLitF[0], lk.r));',
    '      float lnear = min(uLitDet, 1.0) * (1.0 - smoothstep(0.02, 0.055, lw));',
    '      if (lnear > 0.001) {'
  ].concat(LIT_LAYERS.map(([tx, ch, kk, [M, O]]) =>
    '        if (lk.' + ch + ' > 0.01' + (kk !== 1 ? ' && uLitDet > 1.5' : '') + ') litLay(lc, ' + tx + ', ' + M + ' * vBurnP + ' + O + ', ' + M + ' * lpx, ' + M + ' * lpy, lk.' + ch + (kk !== 1 ? ' * ' + kk.toFixed(2) : '') + ', ld.' + ch + ');'
  ), [
    '        lf = mix(lf, lc, lnear);',
    '      }',
    '      diffuseColor.rgb = lf;',
    '    }',
    '    }',
    '  }']).join('\n');

  // small waves as a normal map: a sum of sines, so it tiles without seams; the texture drifts to animate it
  function rippleTexture() {
    const S = 128, cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(S, S), T = Math.PI * 2;
    const hgt = (u, v) => Math.sin(T * (3 * u + v)) * 0.7 + Math.sin(T * (2 * u - 4 * v) + 1.3) * 0.7 + Math.sin(T * (-4 * u - 3 * v) + 2.1) * 0.6 + Math.sin(T * (-7 * u + 6 * v) + 0.4) * 0.35 + Math.sin(T * (9 * u + 2 * v) + 3.3) * 0.25 + Math.sin(T * (u - 8 * v) + 5.1) * 0.25;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S, e = 1 / S;
      let nx = (hgt(u - e, v) - hgt(u + e, v)) * 3.2, ny = (hgt(u, v - e) - hgt(u, v + e)) * 3.2, nz = 1;
      const l = Math.hypot(nx, ny, nz), o = (x + y * S) * 4;
      img.data[o] = (nx / l * 0.5 + 0.5) * 255; img.data[o + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[o + 2] = (nz / l * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(64, 64);
    return t;
  }
  // The water's look, shared by the ponds and the flood (arena.js). Looking into water you see the bed fading into the
  // water's own colour the deeper it is: light goes down to the bed and back up, the way up longer at a slant (Beer's
  // law over that path, the ray bent as it enters). On top of that the surface reflects what is above it, hardly at
  // all straight down and more and more the flatter it is seen (Schlick's Fresnel term): the sky's colours from sky.js,
  // and near the horizon, where a real pond would show its far bank, the ground's colour. Then the sun's glint. The
  // ground under the water is already drawn, so the result is a colour and how much of it to lay over it. All of it
  // thins out to nothing a few centimetres short of the shore, so the water has no hard edge (the depth the shader
  // sees is smoothed a little differently from the ground's triangles, so it stops just short of them).
  // The ripples are two layers of the same normal map, the second three times finer, turned and drifting another way
  // (WATER_FINE, added after three.js has applied the first), so the sun's glints sparkle rather than blob; it fades
  // out by 25 m, where its waves would line up into streaks running away from the eye, and is off on Fast. The ripples tilt the
  // reflection only a third as much as the light, and less and less with distance, or a slanting view flickers
  // between sky and bank in coarse blotches.
  //   body: the water's own colour as lit; glint: the sun's highlight; depth in metres; n the surface with its ripples,
  //   m without them, v towards the eye and up, all in view space; dist from the eye
  W.skyU = { uSkyTop: { value: new THREE.Color() }, uSkyHor: { value: new THREE.Color() }, uSkyGnd: { value: new THREE.Color() }, uRip2: { value: new THREE.Vector2() }, uRipFine: { value: 1 } };
  W.waterDetail = on => { W.skyU.uRipFine.value = on ? 1 : 0; };   // the finer ripples: not on Fast
  W.WATER_FINE = [
    'if (uRipFine > 0.5) {',
    '  vec3 rn = texture2D(normalMap, mat2(0.8, 0.6, -0.6, 0.8) * vNormalMapUv * 3.1 + uRip2).xyz * 2.0 - 1.0;',
    '  rn.xy *= normalScale * 0.9;',
    '  normal = normalize(normal + (normalize(tbn * rn) - nonPerturbedNormal) * (1.0 - smoothstep(6.0, 26.0, length(vViewPosition))));',
    '}'].join('\n');
  W.WATER_GLSL = [
    'uniform vec3 uSkyTop; uniform vec3 uSkyHor; uniform vec3 uSkyGnd; uniform vec2 uRip2; uniform float uRipFine;',
    '#ifdef HK_REFL', '  uniform sampler2D uRefl; uniform mat4 uReflM; uniform float uReflOn; vec4 hkReflC = vec4(0.0);', '#endif',
    'vec4 hkWater(vec3 body, vec3 glint, float depth, vec3 n, vec3 m, vec3 v, vec3 up, float dist) {',
    '  float d = max(depth - 0.04, 0.0), edge = smoothstep(0.0, 0.1, d);',
    '  vec3 nr = normalize(mix(m, n, 0.3 * (1.0 - smoothstep(10.0, 60.0, dist))));',
    '  float cv = clamp(dot(nr, v), 0.0, 1.0), ci = clamp(dot(up, v), 0.0, 1.0);',
    '  float cr = sqrt(1.0 - (1.0 - ci * ci) * 0.565), T = exp(-1.0 * d * (1.0 + 1.0 / cr));',
    '  float F = (0.02 + 0.98 * pow(1.0 - cv, 5.0)) * edge;',
    '  float ry = max(dot(reflect(-v, nr), up), 0.0);',
    '  vec3 sky = mix(mix(uSkyHor, uSkyTop, sqrt(ry)), uSkyGnd, 0.6 * (1.0 - smoothstep(0.0, 0.3, ry)));',
    '#ifdef HK_REFL', '  sky = mix(sky, hkReflC.rgb, hkReflC.a);', '#endif',
    '  float a = 1.0 - T * (1.0 - F);',
    '  vec3 c = body * (1.0 - T) * (1.0 - F) + sky * F + glint * edge;',
    '  return vec4(min(c / max(a, 0.002), vec3(6.0)), a);',
    '}'].join('\n');
  W.waterCol = col(0x2c6470);
  // the ponds' water: how deep it is comes from the height grid, baked into a small texture (0 at 1 m above the water
  // level, 1 at 3 m below) and read where each pixel is
  function waterMaterial() {
    const d = new Uint8Array(N * N);
    for (let k = 0; k < N * N; k++) d[k] = clamp(Math.round((W.WATER_Y - H[k] + 1) / 4 * 255), 0, 255);
    const tex = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.UnsignedByteType);
    tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.unpackAlignment = 1; tex.needsUpdate = true;
    const s = 1 / (CELL * N), o = (HALF / CELL + 0.5) / N;
    const u = W.waterU = { uDepth: { value: tex }, uDepthMap: { value: new THREE.Vector4(s, s, o, o) } };
    const m = new THREE.MeshPhongMaterial({ color: W.waterCol, specular: col(0xcfe0e8), shininess: 110, transparent: true, depthWrite: false, normalMap: W.ripple, normalScale: new THREE.Vector2(0.2, 0.2) });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u, W.skyU, W.reflU);
      sh.vertexShader = 'varying vec3 vWPos;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform sampler2D uDepth; uniform vec4 uDepthMap; varying vec3 vWPos;\n' + sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + W.WATER_GLSL)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + W.WATER_FINE)
        .replace('#include <opaque_fragment>', [
          'float wd = texture2D(uDepth, vWPos.xz * uDepthMap.xy + uDepthMap.zw).r * 4.0 - 1.0;',
          // (the mirrored scene, W.reflect: where this point is in it, nudged by the ripples, fading out far off)
          '#ifdef HK_REFL',
          '  if (uReflOn > 0.5) { vec4 rp = uReflM * vec4(vWPos, 1.0); vec2 ruv = rp.xy / rp.w + (normal - nonPerturbedNormal).xy * 0.022 * (1.0 - 0.7 * smoothstep(8.0, 50.0, length(vViewPosition)));',
          '    hkReflC = vec4(texture2D(uRefl, ruv).rgb, 1.0 - smoothstep(110.0, 170.0, length(vViewPosition))); }',
          '#endif',
          'vec3 wUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);',
          'gl_FragColor = hkWater(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, reflectedLight.directSpecular, wd, normal, nonPerturbedNormal, normalize(vViewPosition), wUp, length(vViewPosition));'].join('\n'));
    };
    m.customProgramCacheKey = () => 'hk-water';
    m.defines = { HK_ZONE_PX: '', HK_REFL: '' };       // (the closing fog at each pixel, not each corner: see HK.zoneFog in core.js; HK_REFL: W.reflect)
    return m;
  }
  // (past 316 m the square's ground is under the ring of hills, rimRing: it sinks away a few metres beneath it)
  const rimSink = (x, z) => 5 * smooth(W.RIM_IN + 2, W.RIM_IN + 7, Math.hypot(x, z));
  // (and a square of it whose corners are all that far out is left out: the ring covers it)
  const under = (P, ...vs) => vs.every(v => Math.hypot(P[v * 3], P[v * 3 + 2]) > W.RIM_IN + 7);
  // The same chunk at half detail for the distance. Where it meets a full-detail neighbour the edges don't quite line up,
  // so a short skirt hangs down from its rim to cover the gap.
  function terrainChunkFar(cx, cz, CH) {
    const st = 2, n = CH / st + 1, P = [], Nn = [], Cc = [], U = [], idx = [];
    const push = (gi, gj, drop) => {
      const x = -HALF + gi * CELL, z = -HALF + gj * CELL, k = gi + gj * N;
      P.push(x, H[k] - drop - rimSink(x, z), z); Nn.push(NRM[k * 3], NRM[k * 3 + 1], NRM[k * 3 + 2]);
      groundColor(x, z, H[k], NRM[k * 3 + 1], _c); Cc.push(_c.r, _c.g, _c.b); U.push(x / 7, z / 7);
      return P.length / 3 - 1;
    };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) push(cx * CH + i * st, cz * CH + j * st, 0);
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      const a = i + j * n, b = a + 1, c = a + n, d = c + 1;
      if (!under(P, a, b, c, d)) idx.push(a, c, b, b, c, d);
    }
    const edge = (list, flip) => {
      for (let k = 0; k < list.length - 1; k++) {
        const a = list[k], b = list[k + 1];
        if (under(P, a[2], b[2])) continue;
        const a2 = push(a[0], a[1], 2.2), b2 = push(b[0], b[1], 2.2), ia = a[2], ib = b[2];
        if (flip) idx.push(ia, a2, ib, ib, a2, b2); else idx.push(ia, ib, a2, ib, b2, a2);
      }
    };
    const row = (j) => { const l = []; for (let i = 0; i < n; i++) l.push([cx * CH + i * st, cz * CH + j * st, i + j * n]); return l; };
    const colm = (i) => { const l = []; for (let j = 0; j < n; j++) l.push([cx * CH + i * st, cz * CH + j * st, i + j * n]); return l; };
    edge(row(0), false); edge(row(n - 1), true); edge(colm(0), true); edge(colm(n - 1), false);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(Nn), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Cc), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }
  function terrainChunk(cx, cz, CH) {
    const n = CH + 1, pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), colr = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), idx = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const gi = cx * CH + i, gj = cz * CH + j, x = -HALF + gi * CELL, z = -HALF + gj * CELL, k = gi + gj * N, o = (i + j * n) * 3;
      pos[o] = x; pos[o + 1] = H[k] - rimSink(x, z); pos[o + 2] = z;
      nor[o] = NRM[k * 3]; nor[o + 1] = NRM[k * 3 + 1]; nor[o + 2] = NRM[k * 3 + 2];
      groundColor(x, z, H[k], NRM[k * 3 + 1], _c);
      colr[o] = _c.r; colr[o + 1] = _c.g; colr[o + 2] = _c.b;
      uv[(i + j * n) * 2] = x / 7; uv[(i + j * n) * 2 + 1] = z / 7;
    }
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
      const a = i + j * n, b = a + 1, c = a + n, d = c + 1;
      if (!under(pos, a, b, c, d)) idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }

  // ------------------------------------------------------------------ the hills round the arena
  // The ground's square ends at 320 m, so from W.RIM_IN (314 m) the hills are a ring of their own, out to 535 m: fine
  // where the cliffs are (a row every 1.8 m out to 368 m, 640 corners round) and coarser past them (320 round, the rows
  // further apart the farther out). Its first metres lie a little under the square's ground, which past 316 m sinks away
  // under it (rimSink), and where the square is all under it, it isn't drawn at all (under). It is one set of corners,
  // shaded from all its triangles at once, drawn in ten slices that each have their own bounds, so the slices
  // behind the camera are skipped and the slices still meet without a seam. Its colours and shader are the ground's.
  const RING = { NA: 640, NB: 320, R1: 368, rows: [], out: [374, 381, 389, 398, 408, 420, 434, 450, 468, 488, 510, 535], pos: null };
  function rimRing() {
    const { NA, NB, R1 } = RING, r0 = W.RIM_IN, TAU = Math.PI * 2, rows = RING.rows;
    for (let i = 0; i <= 30; i++) rows.push(r0 + (R1 - r0) * i / 30);
    const nIn = rows.length, nOut = RING.out.length, total = nIn * NA + nOut * NB;
    const pos = RING.pos = new Float32Array(total * 3);
    let o = 0;
    for (let i = 0; i < nIn; i++) for (let k = 0; k < NA; k++, o += 3) {
      const a = k / NA * TAU, r = rows[i], x = Math.sin(a) * r, z = Math.cos(a) * r;
      pos[o] = x; pos[o + 1] = height(x, z) - 1.5 * smooth(r0 + 3, r0, r); pos[o + 2] = z;
    }
    // (the last of these rows meets the coarser ones: its in-between corners go on the straight line between their
    // neighbours, so no crack opens along it)
    const last = (nIn - 1) * NA;
    for (let k = 1; k < NA; k += 2) for (let c = 0; c < 3; c++) pos[(last + k) * 3 + c] = (pos[(last + k - 1) * 3 + c] + pos[(last + (k + 1) % NA) * 3 + c]) / 2;
    for (let i = 0; i < nOut; i++) for (let k = 0; k < NB; k++, o += 3) {
      const a = k / NB * TAU, r = RING.out[i], x = Math.sin(a) * r, z = Math.cos(a) * r;
      pos[o] = x; pos[o + 1] = height(x, z); pos[o + 2] = z;
    }
    const inner = (i, k) => i * NA + k % NA, outer = (i, k) => i < 0 ? last + (2 * k) % NA : nIn * NA + i * NB + k % NB;
    // the triangles, slice by slice: a corner, the next one out and the next one round (so the top faces up)
    const SL = 10, slices = [];
    for (let sl = 0; sl < SL; sl++) {
      const idx = [];
      for (let i = 0; i < nIn - 1; i++) for (let k = sl * NA / SL; k < (sl + 1) * NA / SL; k++) {
        const a = inner(i, k), b = inner(i + 1, k), c = inner(i, k + 1), d = inner(i + 1, k + 1);
        idx.push(a, b, c, c, b, d);
      }
      for (let i = -1; i < nOut - 1; i++) for (let k = sl * NB / SL; k < (sl + 1) * NB / SL; k++) {
        const a = outer(i, k), b = outer(i + 1, k), c = outer(i, k + 1), d = outer(i + 1, k + 1);
        idx.push(a, b, c, c, b, d);
      }
      slices.push(idx);
    }
    // each corner's slope: the triangles round it, the bigger counting for more
    const nor = new Float32Array(total * 3), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
    for (const idx of slices) for (let t = 0; t < idx.length; t += 3) {
      const A = idx[t] * 3, B = idx[t + 1] * 3, C = idx[t + 2] * 3;
      _a.set(pos[B] - pos[A], pos[B + 1] - pos[A + 1], pos[B + 2] - pos[A + 2]);
      _b.set(pos[C] - pos[A], pos[C + 1] - pos[A + 1], pos[C + 2] - pos[A + 2]);
      _n.crossVectors(_a, _b);
      for (const v of [A, B, C]) { nor[v] += _n.x; nor[v + 1] += _n.y; nor[v + 2] += _n.z; }
    }
    const colr = new Float32Array(total * 3), uv = new Float32Array(total * 2);
    for (let v = 0; v < total; v++) {
      const q = v * 3, l = Math.hypot(nor[q], nor[q + 1], nor[q + 2]) || 1;
      nor[q] /= l; nor[q + 1] /= l; nor[q + 2] /= l;
      groundColor(pos[q], pos[q + 2], pos[q + 1], nor[q + 1], _c);
      colr[q] = _c.r; colr[q + 1] = _c.g; colr[q + 2] = _c.b;
      uv[v * 2] = pos[q] / 7; uv[v * 2 + 1] = pos[q + 2] / 7;
    }
    // and a coarser version of each slice for when it lies wholly in the fog, where only its outline against the sky
    // shows (W.update): the cliffs with every other corner each way, a quarter of the triangles. The far hills' rows,
    // which make most of the outline, stay as they are, and so do the cliffs' corners along the slice's two edges, so it
    // still meets its neighbours, coarse or not, without a crack (a strip down each edge joins them to the coarse ones)
    const coarse = [];
    for (let sl = 0; sl < SL; sl++) {
      const idx = [], k0 = sl * NA / SL, k1 = (sl + 1) * NA / SL;
      for (let i = 0; i < nIn - 1; i += 2) {
        const L0 = inner(i, k0), L1 = inner(i + 1, k0), L2 = inner(i + 2, k0), R0 = inner(i, k0 + 2), R2 = inner(i + 2, k0 + 2);
        idx.push(L0, L1, R0, R0, L1, R2, L1, L2, R2);
        for (let k = k0 + 2; k < k1 - 2; k += 2) {
          const a = inner(i, k), b = inner(i + 2, k), c = inner(i, k + 2), d = inner(i + 2, k + 2);
          idx.push(a, b, c, c, b, d);
        }
        const C0 = inner(i, k1 - 2), C2 = inner(i + 2, k1 - 2), F0 = inner(i, k1), F1 = inner(i + 1, k1), F2 = inner(i + 2, k1);
        idx.push(C0, C2, F1, C0, F1, F0, C2, F2, F1);
      }
      for (let i = -1; i < nOut - 1; i++) for (let k = sl * NB / SL; k < (sl + 1) * NB / SL; k++) {
        const a = outer(i, k), b = outer(i + 1, k), c = outer(i, k + 1), d = outer(i + 1, k + 1);
        idx.push(a, b, c, c, b, d);
      }
      coarse.push(idx);
    }
    const at = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, 3), color: new THREE.BufferAttribute(colr, 3), uv: new THREE.BufferAttribute(uv, 2) };
    return slices.map((idx, sl) => {
      const g = new THREE.BufferGeometry(), pts = [];
      for (const k in at) g.setAttribute(k, at[k]);
      // (both versions in one index: the fine one first, the coarse after it; W.update picks one with the draw range)
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx.concat(coarse[sl])), 1));
      g.userData.lod = [idx.length, coarse[sl].length];
      g.setDrawRange(0, idx.length);
      for (let t = 0; t < idx.length; t += 7) pts.push(new THREE.Vector3(pos[idx[t] * 3], pos[idx[t] * 3 + 1], pos[idx[t] * 3 + 2]));
      // (its bounds from its own corners, not the whole ring's; every 7th of them is plenty, with a margin)
      g.boundingSphere = new THREE.Sphere().setFromPoints(pts);
      g.boundingSphere.radius += 12;
      return g;
    });
  }
  // the ring's surface at (x, z), as drawn (between its corners), for the trees on the crest
  function ringH(x, z) {
    const { NA, NB, R1, rows, out, pos } = RING, TAU = Math.PI * 2, r = Math.hypot(x, z);
    let a = Math.atan2(x, z) / TAU; if (a < 0) a += 1;
    let i, v, nr, base, n, r0, r1;
    if (r < R1) {
      i = clamp(Math.floor((r - rows[0]) / (rows[1] - rows[0])), 0, rows.length - 2); r0 = rows[i]; r1 = rows[i + 1];
      n = NA; base = (ii, k) => ii * NA + k % NA;
    } else {
      i = -1; while (i < out.length - 2 && r >= out[i + 1]) i++;
      r0 = i < 0 ? R1 : out[i]; r1 = out[i + 1];
      const last = (rows.length - 1) * NA;
      n = NB; base = (ii, k) => ii < 0 ? last + (2 * k) % NA : rows.length * NA + ii * NB + k % NB;
    }
    v = clamp((r - r0) / (r1 - r0), 0, 1);
    const fk = a * n, k = Math.floor(fk) % n, u = fk - Math.floor(fk);
    const h = (ii, kk) => pos[base(ii, kk) * 3 + 1];
    const ha = h(i, k), hb = h(i + 1, k), hc = h(i, k + 1), hd = h(i + 1, k + 1);
    return u + v <= 1 ? ha + v * (hb - ha) + u * (hc - ha) : hd + (1 - v) * (hc - hd) + (1 - u) * (hb - hd);
  }
  // The trees on the hills: thick along the crest (from just in front of it to a little behind, so they stand on the
  // skyline), in clumps, and the odd one on a ledge of the cliffs below; only where the ground is gentle enough. Mostly
  // pines, with stands of oaks. Nobody can get up there, so they're only ever seen from afar and always drawn in their
  // far shapes, without shadows.
  function crestTrees() {
    const list = [], rr = HK.rng(SEED + 67), st = 5;
    for (let gx = -405; gx <= 405; gx += st) for (let gz = -405; gz <= 405; gz += st) {
      const x = gx + rr.range(-2.2, 2.2), z = gz + rr.range(-2.2, 2.2), r = Math.hypot(x, z), roll = rr(), s = rr(), yaw = rr();
      if (r < 320 || r > 400) continue;
      const rc = rimCrest(x, z), clump = fbm(x / 38, z / 38, 2, SEED + 66);
      const p = r > rc - 3 && r < rc + 13 ? (clump > -0.2 ? 0.85 : 0.1) : r < rc ? 0.05 : (clump > 0.15 ? 0.3 : 0.02);
      if (roll > p) continue;
      const e = 1.6, hx = height(x + e, z) - height(x - e, z), hz = height(x, z + e) - height(x, z - e);
      if (2 * e / Math.hypot(hx, 2 * e, hz) < 0.8) continue;
      // (and room for the crown: no cliff rising right behind)
      const h0 = height(x, z), ox = x / r, oz = z / r;
      if (height(x + ox * 3, z + oz * 3) - h0 > 3.5 || height(x + ox * 6, z + oz * 6) - h0 > 7) continue;
      list.push({ x, z, y: ringH(x, z), s: 0.85 + 0.45 * s * s, yaw: yaw * Math.PI * 2, type: fbm(x / 70, z / 70, 2, SEED + 68) > 0.3 ? 'oak' : 'pine' });
    }
    return list;
  }

  const leaf = (dark, light, seed) => (x, y, z, nx, ny, nz, o) => {
    const k = clamp(ny * 0.5 + 0.5 + HK.vnoise(x * 0.35 + seed, z * 0.35 + y * 0.3, 9) * 0.1, 0, 1);
    o.copy(dark).lerp(light, k);
  };
  // merge the parts of something drawn with the tree material, marking which corners are bark and of what kind (see
  // barkU); everything drawn with that material needs the attribute, even if it is all 0
  function withBark(parts, kinds) {
    const g = G.merge(parts), a = new Float32Array(g.attributes.position.count);
    let o = 0;
    parts.forEach((q, i) => { const n = q.attributes.position.count; if (kinds && kinds[i]) a.fill(kinds[i], o, o + n); o += n; });
    g.setAttribute('bark', new THREE.BufferAttribute(a, 1));
    return G.weld(g);
  }
  const bark = (base) => (x, y, z, nx, ny, nz, o) => { o.copy(base).multiplyScalar(0.78 + 0.3 * (HK.vnoise(y * 2.1, Math.atan2(z, x) * 2.4, 5) * 0.5 + 0.5)); };
  // A tree's limbs. Each leaves the trunk a little below where a climber stands on the perch and rises gently out
  // under their feet (TREE.perch: the top of the limb is about underfoot `d1` out from the middle), then curves on up
  // and out into the crown, steeper as it goes, thinning, and ends inside a mass of leaves (each of the crown's low
  // masses sits on one). Each has its own way round the trunk, height, reach and a little sideways sweep, so a wood's
  // limbs never line up like the arms of telegraph poles. A row of L: [angle round the trunk, height at the trunk, how
  // far out and how high its tip is, sweep]; beta: how steep it is at the tip.
  const LIMB_A = 25 * Math.PI / 180;
  function limbs(parts, L, r0, sides, paintFn, d1, beta) {
    for (const [a, y0, tipD, tipY, sw] of L) {
      const y1 = y0 + 0.3 * d1, X = tipD - d1, Y = tipY - y1, det = Math.sin(beta - LIMB_A);
      // the curve: leaving the first stretch at LIMB_A, arriving at the tip at beta (where they cross is its middle point)
      let ka = (X * Math.sin(beta) - Y * Math.cos(beta)) / det, kb = (Y * Math.cos(LIMB_A) - X * Math.sin(LIMB_A)) / det, cx, cy;
      if (ka > 0.05 && kb > 0.05) { cx = d1 + ka * Math.cos(LIMB_A); cy = y1 + ka * Math.sin(LIMB_A); } else { cx = (d1 + tipD) / 2 + 0.1; cy = (y1 + tipY) / 2; }
      const prof = [[0.12, y0, 1.12], [d1, y1, 0.9]];
      for (const u of [1 / 3, 2 / 3, 1]) {
        const v = 1 - u;
        prof.push([v * v * d1 + 2 * v * u * cx + u * u * tipD, v * v * y1 + 2 * v * u * cy + u * u * tipY, 0.9 - 0.6 * u]);
      }
      const pts = prof.map(([d, y]) => { const b = a + sw * (d / tipD) * (d / tipD); return new THREE.Vector3(Math.cos(b) * d, y, Math.sin(b) * d); });
      parts.push(G.paint(G.tube(pts, prof.map(q => q[2] * r0), sides), paintFn));
    }
  }
  // a pine's dead lower twigs: thin, drooping toward their points, at odd heights (the top ones underfoot on the perch).
  // A row: [angle round the trunk, height at the trunk, length, how far the point droops, thickness at the trunk].
  function twigs(parts, L, paintFn) {
    for (const [a, y, len, droop, r0] of L) {
      const prof = [[0.08, y, 1.1], [len * 0.45, y - droop * 0.15, 0.72], [len, y - droop, 0.12]];
      const pts = prof.map(([d, h]) => new THREE.Vector3(Math.cos(a) * d, h, Math.sin(a) * d));
      parts.push(G.paint(G.tube(pts, prof.map(q => q[2] * r0), 4), paintFn));
    }
  }
  // the limbs of an oak (three from under the perch out to the crown's three low masses, and two from higher up into the
  // middle one) and of a birch (two under the perch, two higher), and a pine's dead twigs (the first four just under the
  // perch): see limbs and twigs above
  const OAK_LIMBS = [[0.27, 5.05, 2.3, 7.7, 0.12], [2.47, 5.1, 2.4, 7.85, -0.15], [4.45, 5.0, 2.3, 7.55, 0.1], [5.5, 7.25, 1.9, 9.4, -0.1], [3.46, 7.35, 1.85, 9.5, 0.12]];
  const BIRCH_LIMBS = [[0.43, 4.51, 1.4, 6.85, 0.15], [3.75, 4.55, 1.4, 7.05, -0.12], [2.1, 6.5, 1.1, 8.2, 0.1], [5.4, 6.65, 1.05, 8.3, -0.1]];
  // (the trees stand 0.2 m into the ground, so the first four sit that much above the perch's own height, and their tops
  // come under the feet where a climber stands on them, a little out from the trunk)
  const PINE_TWIGS = [[0.5, 6.62, 1.55, 0.22, 0.07], [1.85, 6.6, 1.3, 0.3, 0.065], [3.3, 6.64, 1.6, 0.18, 0.07], [4.75, 6.6, 1.45, 0.26, 0.068],
    [1.1, 5.85, 0.9, 0.3, 0.05], [3.95, 5.55, 0.75, 0.32, 0.045], [5.6, 6.05, 1.0, 0.28, 0.05]];
  // What is underfoot on each kind's perch, as [angle round the trunk in the tree's own frame, sideways sweep, how far
  // out the tip is]. A climber coming up steps off onto the nearest (W.limbAt), so they stand on a branch rather than on
  // the air between two.
  const UNDER = { oak: OAK_LIMBS.slice(0, 3).map(l => [l[0], l[4], l[2]]), birch: BIRCH_LIMBS.slice(0, 2).map(l => [l[0], l[4], l[2]]), pine: PINE_TWIGS.slice(0, 4).map(l => [l[0], 0, l[2]]) };
  // the world angle round tree t (as entity.js measures it: atan2(z, x) from the trunk) of the limb under its perch
  // nearest to ang, at d metres out; given as ang plus the shortest turn to it, so it never jumps a whole turn
  W.limbAt = function (t, ang, d) {
    const L = UNDER[t.type];
    if (!L) return ang;
    let best = 0, bd = Infinity;
    for (const [a, sw, tip] of L) {
      const k = Math.min(1, d / (t.s * tip)), w = a + sw * k * k - t.yaw;      // (a tree is turned by yaw: local angle b is b - yaw)
      const dd = Math.atan2(Math.sin(w - ang), Math.cos(w - ang));
      if (Math.abs(dd) < Math.abs(bd)) { bd = dd; best = dd; }
    }
    return ang + best;
  };
  // the codes for each part, in order: the trunk's (n of them), 0 for the branches, then `leaves` for the rest (the crown)
  const codes = (p, trunk, n, leaves, from) => p.map((g, i) => i < n ? trunk : i >= from ? leaves : 0);
  // The foot of a trunk: its lowest metre spreads into roots, some further out than others.
  function flare(g, y1, out, lobes, turn) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), k = 1 - smooth(-0.1, y1, y);
      if (k <= 0) continue;
      const x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z) || 1, a = Math.atan2(z, x), w = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.cos(a * lobes + turn), 1.6), d = out * k * k * w;
      p.setXYZ(i, x + x / l * d, y, z + z / l * d);
    }
    g.computeVertexNormals();
    return g;
  }
  // Each kind of broad-leaved tree near by: its trunk and limbs, a darker middle for each mass of its crown (all but
  // hidden, but it keeps the sky from showing through where the sprays leave gaps) and leaves all over the outside of it
  // (flora.js). lite: fewer, bigger sprays, for Fast. Far off: a plain trunk, one ball and a dozen big sprays.
  const OAK_CROWN = [[0, 10.2, 0, 2.9, 0.82], [2.75, 8.9, 0.75, 1.95, 0.78], [-2.45, 9.1, 2.0, 2.05, 0.78], [-0.75, 8.7, -2.9, 2.0, 0.78], [0.6, 9.3, 3.0, 1.6, 0.8], [-3.2, 9.5, -0.9, 1.6, 0.8],
    [2.2, 10.1, -2.2, 1.8, 0.8], [1.3, 12.0, 0.9, 1.75, 0.85], [-1.4, 12.1, -0.5, 1.8, 0.85], [0.25, 13.1, -0.2, 1.2, 0.9]];
  const BIRCH_CROWN = [[0, 8.5, 0, 1.75, 1.1], [1.25, 7.6, 0.55, 1.3, 1.15], [-1.2, 7.8, -0.75, 1.35, 1.15], [-0.45, 7.3, 1.3, 1.15, 1.1], [0.35, 7.5, -1.35, 1.1, 1.15], [0.3, 10.0, -0.2, 1.3, 1.15], [-0.25, 11.0, 0.15, 0.8, 1.2]];
  const core = (b, i, seed, fr, lf, k) => G.paint(G.place(G.lump(G.ball(1, 1), 0.2, fr, i * seed + 1), b[0], b[1], b[2], 0, i, 0, b[3] * k, b[3] * b[4] * k, b[3] * k), lf);
  const shadeOf = (lf, k) => (x, y, z, nx, ny, nz, o) => { lf(x, y, z, nx, ny, nz, o); o.multiplyScalar(k); };
  function oakGeo(far, lite) {
    const p = [], bk = bark(cBark), lf = shadeOf(leaf(cLeafD, cLeafL, 1), 0.5), cards = new HK.Flora.Cards(), look = { code: 9, tile: 'oak', dark: cLeafD, light: cLeafL, mid: [5.2, 14] };
    if (far) {
      p.push(G.paint(G.place(G.cyl(0.3, 0.46, 8, 4, true), 0, 4, 0), cBark));
      p.push(G.paint(G.place(G.ball(1, 0), 0, 9.8, 0, 0, 0, 0, lite ? 3.3 : 3.7, lite ? 2.6 : 2.9, lite ? 3.3 : 3.7), shadeOf(leaf(cLeafD, cLeafL, 1), 0.72)));
      HK.Flora.crown(cards, [[0, 9.8, 0, 4.3, 0.8]], { n: lite ? 0.66 : 0.76, size: 4.1, core: 0.8, seed: 21, ...look });
      return cards.addTo(withBark(p, [0, 5]));
    }
    // the trunk, in one piece up into the crown (two cylinders left a ragged rim where the thinner top began)
    p.push(G.paint(flare(G.tube([-0.2, 0.05, 0.3, 0.65, 1.2, 3.75, 7.65, 9.4, 11.1].map(y => new THREE.Vector3(0, y, 0)), [0.52, 0.49, 0.475, 0.465, 0.455, 0.405, 0.3, 0.2, 0.12], lite ? 9 : 14), 1.1, 0.26, 5, 0.7), bk));
    // three limbs from under the perch out to the crown's three low masses, and two from higher up into the middle one
    limbs(p, OAK_LIMBS, 0.15, lite ? 5 : 7, bk, 0.9, 70 * Math.PI / 180);
    const from = p.length;
    OAK_CROWN.forEach((b, i) => p.push(core(b, i, 3.7, 1.5, lf, lite ? 0.27 : 0.42)));
    HK.Flora.crown(cards, OAK_CROWN, { n: lite ? 2.2 : 5.4, size: lite ? 2.6 : 1.75, seed: 11, ...look });
    HK.Flora.crown(cards, OAK_CROWN, { n: lite ? 0.9 : 1.8, size: lite ? 2.7 : 1.9, core: 0.6, shade: 0.66, seed: 12, ...look });
    return cards.addTo(withBark(p, codes(p, 1, 1, 5, from)));
  }
  // a tier of a pine's branches: a cone whose rim is not a clean circle but a ring of drooping branch tips, the rim
  // between them drawn up and in
  function tier(r, h, n, notch) {
    const g = new THREE.ConeGeometry(r, h, n * 2, 1, true), pos = g.attributes.position;
    for (let x = 1; x < n * 2; x += 2) { const i = n * 2 + 1 + x; pos.setXYZ(i, pos.getX(i) * 0.8, pos.getY(i) + h * notch, pos.getZ(i) * 0.8); }
    return g;
  }
  // and its underside: the same rim drawn in to the trunk a little higher up, facing down. A tier alone is an open cone,
  // and looking up at a pine from close by you see into it from below, where only its outside is drawn: all that
  // showed was a thin edge round the rim. Seen from above, or from inside (a climber's camera), the underside faces away
  // and isn't drawn, so the view out of a pine is as open as before.
  function tierUnder(cone, n, h) {
    const cp = cone.attributes.position, m = n * 2, pos = [0, -h / 2 + h * 0.35, 0], idx = [];
    for (let x = 0; x <= m; x++) { const i = m + 1 + x; pos.push(cp.getX(i), cp.getY(i), cp.getZ(i)); }
    for (let x = 0; x < m; x++) idx.push(0, x + 2, x + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  function pineGeo(far, lite) {
    const p = [], bk = bark(cBark), cards = new HK.Flora.Cards(), D = new THREE.Color();
    const lf = (x, y, z, nx, ny, nz, o) => { o.copy(cPineD).lerp(cPineL, clamp(0.35 + ny * 0.5 + HK.vnoise(x * 0.5, z * 0.5, 4) * 0.1, 0, 1)).multiplyScalar(0.5); };
    // (the undersides: painted about as the tops are, and left to the light from below to darken)
    const lfU = (x, y, z, nx, ny, nz, o) => lf(x, y, z, nx, 0.25, nz, o);
    if (far) {
      // a slim dark middle, and the whole tree's outline on three cards standing through it
      p.push(G.paint(G.place(G.cyl(0.14, 0.36, 9, 4, true), 0, 4.5, 0), cBark));
      p.push(G.paint(G.place(tier(lite ? 1.75 : 1.6, 10.5, 5, 0.1), 0, 10.2, 0), lf));
      const C0 = D.clone().copy(cPineD).multiplyScalar(0.95), C1 = D.clone().copy(cPineD).lerp(cPineL, 0.75), T = HK.Flora.rect('pine', 0);
      const nc = lite ? 2 : 3;
      for (let i = 0; i < nc; i++) {
        const a = i / nc * Math.PI, sx = Math.cos(a), sz = Math.sin(a);
        cards.strip([[0, 3.0, 0], [0, 18.4, 0]], [7.6, 7.6], [sx, 0, sz], [[-sz * 0.3, 0.55, sx * 0.3], [-sz * 0.3, 0.75, sx * 0.3]], [C0, C1], 9, T);
      }
      return cards.addTo(withBark(p, [0, 7]));
    }
    p.push(G.paint(flare(G.tube([-0.2, 0.05, 0.3, 0.65, 1.2, 4, 8, 13, 18.1].map(y => new THREE.Vector3(0, y, 0)), [0.42, 0.405, 0.395, 0.39, 0.38, 0.33, 0.255, 0.15, 0.03], lite ? 8 : 12), 0.9, 0.2, 5, 1.9), bk));
    twigs(p, PINE_TWIGS, bk);
    const from = p.length;
    for (let i = 0; i < 5; i++) {
      const rr = lerp(1.9, 0.5, i / 4), hh = 3.4 - i * 0.25, y0 = 6.95 + i * 2.05, g = G.lump(tier(rr, hh, 7, 0.2), 0.07, 1.1, i), u = tierUnder(g, 7, hh);
      p.push(G.paint(G.place(g, 0, y0 + hh / 2, 0, 0, i * 0.7, 0), lf), G.paint(G.place(u, 0, y0 + hh / 2, 0, 0, i * 0.7, 0), lfU));
    }
    HK.Flora.boughs(cards, { y0: 7.5, y1: 17.7, r0: 3.55, r1: 0.42, tiers: lite ? 9 : 15, per: lite ? 8 : 11, seg: lite ? 1 : 2, wide: lite ? 0.78 : 0.6, dark: cPineD, light: cPineL, code: 9.2, seed: 31 });
    return cards.addTo(withBark(p, codes(p, 4, 1, 7, from)));
  }
  function birchGeo(far, lite) {
    const p = [], lf = shadeOf(leaf(cBirchD, cBirchL, 5), 0.5), cards = new HK.Flora.Cards(), look = { code: 9, tile: 'birch', dark: cBirchD, light: cBirchL, mid: [5, 12] };
    const bk = (x, y, z, nx, ny, nz, o) => { const f = HK.vnoise(y * 3.3, Math.atan2(z, x) * 1.5, 12); o.copy(cBarkPale).multiplyScalar(f > 0.45 ? 0.35 : 0.9 + f * 0.1); };
    if (far) {
      p.push(G.paint(G.place(G.cyl(0.14, 0.25, 7.5, 4, true), 0, 3.75, 0), cBarkPale));
      p.push(G.paint(G.place(G.ball(1, 0), 0, 8.6, 0, 0, 0, 0, lite ? 1.9 : 2.15, lite ? 2.1 : 2.4, lite ? 1.9 : 2.15), shadeOf(leaf(cBirchD, cBirchL, 5), 0.72)));
      HK.Flora.crown(cards, [[0, 8.7, 0, 2.6, 1.1]], { n: lite ? 1.3 : 1.5, size: 2.9, core: 0.8, seed: 23, ...look });
      return cards.addTo(withBark(p, [0, 6]));
    }
    p.push(G.paint(flare(G.tube([-0.2, 0.05, 0.3, 0.65, 1.2, 4, 7, 9.6].map(y => new THREE.Vector3(0, y, 0)), [0.275, 0.265, 0.258, 0.253, 0.248, 0.205, 0.16, 0.1], lite ? 7 : 11), 0.8, 0.12, 4, 0.4), (x, y, z, nx, ny, nz, o) => { o.copy(cBarkPale).multiplyScalar(0.93 + 0.05 * HK.vnoise(y * 0.8, Math.atan2(z, x), 12)); }));
    limbs(p, BIRCH_LIMBS, 0.085, lite ? 5 : 6, bk, 0.7, 78 * Math.PI / 180);
    const from = p.length;
    BIRCH_CROWN.forEach((b, i) => p.push(core(b, i, 5.1, 1.7, lf, lite ? 0.27 : 0.42)));
    HK.Flora.crown(cards, BIRCH_CROWN, { n: lite ? 4.2 : 9.5, size: lite ? 1.85 : 1.22, seed: 13, ...look });
    HK.Flora.crown(cards, BIRCH_CROWN, { n: lite ? 1.6 : 3.4, size: lite ? 1.9 : 1.3, core: 0.6, shade: 0.7, seed: 14, ...look });
    return cards.addTo(withBark(p, codes(p, 2, 1, 6, from)));
  }
  // a fallen log, 3.7 m long and 0.27 to 0.33 m thick, lying along x: bark with a sag and knots in it, the stubs of
  // three limbs, one end sawn (rings and a crack in the pale wood), the other snapped off, and moss along its back
  // (lite: far fewer corners, for Fast)
  function logGeo(lite) {
    const p = [], c = [], bk = bark(cBark), nx0 = lite ? 7 : 26, na = lite ? 9 : 16, moss = col(0x445a2a), wood = col(0xa98a5c), dark = col(0x5d4327);
    const R = (x, a) => (lerp(0.33, 0.27, (x + 1.85) / 3.7) + 0.05 * smooth(-1.35, -1.85, x)) * (1 + 0.045 * Math.sin(a * 3 + x * 1.3) + 0.05 * (HK.vnoise(x * 2.6 + 9, Math.sin(a) * 1.3 + Math.cos(a) * 2.1, 5) - 0.5));
    const side = new THREE.BufferGeometry(), pos = [], ix = [];
    for (let i = 0; i <= nx0; i++) for (let k = 0; k < na; k++) {
      const a = k / na * Math.PI * 2, t = i / nx0, x = -1.85 + 3.7 * t + (i === nx0 ? 0.16 * (HK.hash(k, 3, 7) - 0.6) : 0), r = R(x, a);
      pos.push(x, Math.sin(a) * r + 0.02 * Math.sin(t * 5), Math.cos(a) * r);
      if (i < nx0) { const b = i * na + k, d = i * na + (k + 1) % na; ix.push(b, b + na, d, d, b + na, d + na); }
    }
    side.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); side.setIndex(ix); side.computeVertexNormals();
    p.push(G.paint(side, (x, y, z, nx, ny, nz, o) => { bk(x, y, z, nx, ny, nz, o); o.lerp(moss, 0.75 * smooth(0.45, 0.95, ny + 0.9 * (HK.vnoise(x * 2.6, z * 6, 3) - 0.5))); })); c.push(3);
    // the ends: [where, which way it faces, how far the middle sinks in]
    for (const [x0, s, sink] of [[-1.85, -1, 0], [1.85, 1, 0.12]]) {
      const g = new THREE.BufferGeometry(), v = [], id = [], n = lite ? 2 : 5, row = s < 0 ? 0 : nx0;
      for (let j = 0; j <= n; j++) for (let k = 0; k < na; k++) {
        const o = (row * na + k) * 3, f = 1 - j / n, jag = s > 0 ? 0.1 * (HK.hash(k, j, 11) - 0.5) * (j > 0 ? 1 : 0) : 0;
        v.push(lerp(x0 - s * sink, pos[o], f) + jag, pos[o + 1] * f, pos[o + 2] * f);
        if (j < n) { const b = j * na + k, d = j * na + (k + 1) % na; if (s < 0) id.push(b, d, b + na, d, d + na, b + na); else id.push(b, b + na, d, d, b + na, d + na); }
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); g.computeVertexNormals();
      p.push(G.paint(g, (x, y, z, nx, ny, nz, o) => { const r = Math.hypot(y, z); o.copy(wood).lerp(dark, s > 0 ? 0.25 + 0.5 * HK.vnoise(y * 14, z * 14, 2) : 0.12 + 0.3 * (0.5 + 0.5 * Math.sin(r * 95)) + 0.6 * smooth(0.28, 0.33, r)); })); c.push(0);
    }
    for (const [x, a, l, r] of [[-0.7, 1.0, 0.34, 0.07], [0.55, 2.35, 0.24, 0.06], [1.25, 0.5, 0.3, 0.05]]) {
      const d = R(x, a) * 0.8, y = Math.sin(a), z = Math.cos(a), P = [0, 0.5, 1].map(t => new THREE.Vector3(x + 0.12 * t * t, y * (d + l * t), z * (d + l * t)));
      p.push(G.paint(G.tube(P, [r * 1.35, r, r * 0.8], lite ? 5 : 7), bk)); c.push(0);
      p.push(G.paint(G.place(G.ball(r * 0.8, lite ? 0 : 1), P[2].x, P[2].y, P[2].z, 0, 0, 0, 1, 0.6, 0.6), wood)); c.push(0);
    }
    return withBark(p, c);
  }
  // a thick bush, about 1 m high and 2 m across at size 1: the same way, down to the ground
  function bushGeo(lite) {
    const D = col(0x2c4f24), L = col(0x58853a), cards = new HK.Flora.Cards();
    const g = withBark([G.paint(G.place(G.lump(G.ball(1, 1), 0.26, 1.7, 4), 0, 0, 0, 0, 0, 0, 0.66, 0.47, 0.66), shadeOf(leaf(D, L, 3), 0.42))], [8]);
    HK.Flora.crown(cards, [[0, 0.0, 0, 0.98, 0.7]], { n: lite ? 9 : 14, size: lite ? 0.95 : 0.85, core: 0.6, shade: 0.62, code: 10, tile: 'bush', dark: D, light: L, mid: [-1.6, 0.6], seed: 6 });
    HK.Flora.crown(cards, [[0, 0.02, 0, 0.98, 0.72], [0.42, -0.02, 0.3, 0.62, 0.9], [-0.4, 0, -0.28, 0.64, 0.95]], { n: lite ? 26 : 74, size: lite ? 0.92 : 0.6, core: 0.86, code: 10, tile: 'bush', dark: D, light: L, mid: [-1.6, 0.75], sky: 0.5, seed: 17 });
    return cards.addTo(g);
  }
  // the unseen stand-in that casts a near tree's shadow: a pine's far shape, and for an oak or a birch the far shape's
  // trunk with a round ball for the crown, the far shape's ellipsoid made a little bigger. shadeMat eats it back to a
  // leafy outline no further out than 0.9 of that ellipsoid; seen from any side, the lumpy ball's outline is never less
  // than 0.896 of its size, so at 1.016 times the ellipsoid its sides always lie outside the leaves.
  function shadeGeo(type) {
    if (type === 'pine') {
      const lf = cPineD;
      return withBark([G.paint(G.place(G.cyl(0.14, 0.36, 9, 4, true), 0, 4.5, 0), cBark), G.paint(G.place(tier(3, 7, 5, 0.14), 0, 8, 0), lf), G.paint(G.place(tier(2, 7, 5, 0.14), 0, 13.2, 0, 0, 0.6, 0), lf)], [0, 7, 7]);
    }
    const oak = type === 'oak', p = [], k = 1.016;
    p.push(G.paint(G.place(G.cyl(oak ? 0.3 : 0.14, oak ? 0.46 : 0.25, oak ? 8 : 7.5, 4, true), 0, oak ? 4 : 3.75, 0), cBark));
    p.push(G.paint(G.place(G.lump(G.ball(1, 1), 0.04, 1.4, oak ? 3 : 7), 0, oak ? 9.8 : 8.6, 0, 0, 0, 0, (oak ? 4.5 : 2.7) * k, (oak ? 3.5 : 3) * k, (oak ? 4.5 : 2.7) * k), cBark));
    return withBark(p, [0, oak ? 5 : 6]);
  }
  function rockGeo(seed, lite) {
    return withBark([G.paint(HK.Stones.rock(seed, lite), (x, y, z, nx, ny, nz, o) => {
      o.copy(cStoneD).lerp(cStone, clamp(0.5 + ny * 0.5 + HK.vnoise(x * 2, z * 2 + y, seed) * 0.3, 0, 1));
      // (a little darker than the ring's stones: their steep sides catch more sun, and clothes must stand out against them)
      o.lerp(cMoss, smooth(0.45, 0.95, ny) * 0.45).multiplyScalar(0.72);
    })], [-1]);
  }
  function stonePaint(seed) {
    return (x, y, z, nx, ny, nz, o) => { o.copy(cStoneD).lerp(cStone, clamp(0.55 + HK.vnoise(x * 1.4 + seed, z * 1.4 + y * 2, 31) * 0.5 + ny * 0.2, 0, 1)); };
  }

  // ------------------------------------------------------------------ what a wildfire leaves behind (arena.js drives it)
  // Up to two burnt patches: (centre x, centre z, radius, how far across it the fire has got) and the way each fire is
  // travelling. The ground and the ground cover read these in their shaders; trees and bushes are darkened one by one.
  const burnU = W.burnU = {
    uBurnA: { value: [new THREE.Vector4(0, 0, 0, -1e4), new THREE.Vector4(0, 0, 0, -1e4)] },
    uBurnD: { value: [new THREE.Vector2(1, 0), new THREE.Vector2(1, 0)] },
    uBurnT: { value: 0 }
  };
  // x: how burnt the ground is here (0..1), y: how hot it still is, z: the line of fire itself
  W.BURN_GLSL = [
    'uniform vec4 uBurnA[2];', 'uniform vec2 uBurnD[2];', 'uniform float uBurnT;',
    'vec3 burnAt(vec2 p) {',
    '  vec3 k = vec3(0.0);',
    // (the wobble moves an edge by at most 2.15 m, so a point that far past both fires' edges, or past where they have
    // got to, is untouched: nearly all the ground, nearly all the time; an unlit slot has got to -10 km)
    '  vec2 d0 = p - uBurnA[0].xy, d1 = p - uBurnA[1].xy;',
    '  if ((length(d0) > uBurnA[0].z + 2.2 || dot(d0, uBurnD[0]) > uBurnA[0].w + 2.7) && (length(d1) > uBurnA[1].z + 2.2 || dot(d1, uBurnD[1]) > uBurnA[1].w + 2.7)) return k;',
    '  float wob = sin(p.x * 0.9) * 0.9 + sin(p.y * 1.3 + 2.0) * 0.9 + sin((p.x + p.y) * 2.9) * 0.35;',
    '  for (int i = 0; i < 2; i++) {',
    '    vec2 d = p - uBurnA[i].xy;',
    '    float q = dot(d, uBurnD[i]) + wob, s = uBurnA[i].w;',
    '    float b = (1.0 - smoothstep(uBurnA[i].z - 2.0, uBurnA[i].z, length(d) + wob)) * (1.0 - smoothstep(s - 1.5, s + 0.5, q));',
    '    k = max(k, vec3(b, b * smoothstep(s - 18.0, s - 1.0, q), b * smoothstep(s - 3.6, s - 1.4, q)));',
    '  }',
    '  return k;',
    '}'].join('\n');
  // A gale (arena.js): trees, bushes and grass inside it lean and stream away from the wind, in gusts. uGale is the
  // patch (x, z, radius, strength 0..1), uGaleD the way it blows. Done in the vertex shaders, so it costs no work here.
  const galeU = W.galeU = { uGale: { value: new THREE.Vector4(0, 0, 0, 0) }, uGaleD: { value: new THREE.Vector2(1, 0) }, uGaleT: { value: 0 } };
  W.GALE_GLSL = ['uniform vec4 uGale;', 'uniform vec2 uGaleD;', 'uniform float uGaleT;',
    'float galeAt(vec2 p) {',
    '  float g = uGale.w * (1.0 - smoothstep(uGale.z - 8.0, uGale.z + 16.0, distance(p, uGale.xy)));',
    // gusts roll through with the wind
    '  return g * (0.6 + 0.4 * sin(uGaleT * 2.1 - dot(p, uGaleD) * 0.16 + sin(dot(p, vec2(0.07, 0.11))) * 2.0));',
    '}'].join('\n');
  // trees, bushes and rocks: bend with height above their foot (the crown sways most); a tree lying down does not
  // Bark, drawn by the tree shader rather than modelled or painted on the corners: ridges and furrows that wander up oaks,
  // pines and logs, with plates of slightly different shades between them, and the dark dashes, patches and rough foot of
  // a birch. Only on the near trees' trunks (the `bark` attribute: 0 none, 1 oak, 2 birch, 3 a log lying along x, 4 pine),
  // worked out round the trunk's own axis, so it is seamless and turns and bends with the tree. It fades out with distance
  // into the plain colour the far trees have, keeps the same overall brightness, and is off on Fast (W.treeDetail).
  const barkU = W.barkU = { value: 1 };
  // (see birchCol below: the white the birch is scaled by, and how much of it the lenticels and the dashes cover)
  const BIRCH_W = 1.17, BIRCH_LEN = 0.024, BIRCH_DASH = 0.024;
  const BARK_GLSL = ['uniform float uBarkOn;', 'varying float vBark;', 'varying vec3 vBarkP;',
    'float bkHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    // value noise that repeats every P across x, so a pattern can go all the way round a trunk without a seam
    'float bkNoise(vec2 p, float P) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  float x0 = mod(i.x, P), x1 = mod(i.x + 1.0, P);',
    '  return mix(mix(bkHash(vec2(x0, i.y)), bkHash(vec2(x1, i.y)), f.x), mix(bkHash(vec2(x0, i.y + 1.0)), bkHash(vec2(x1, i.y + 1.0)), f.x), f.y); }',
    'float barkTone(float kind, vec3 p, float dist) {',  // (oak, pine and logs)
    '  vec2 cs = normalize(p.xz + vec2(1e-4, 0.0));',
    '  float a = atan(cs.y, cs.x) * 0.1591549 + 0.5, y = p.y;',
    '  if (abs(kind - 2.0) > 0.5) {',
    // ridges round the trunk that wander as they go up, with furrows between them that open, close and break off; fine
    // streaks along the ridges; on a pine the ridges are cut across into plates
    '    float pine = step(3.5, kind), N = mix(10.0, 8.0, pine), w = bkNoise(vec2(a * 3.0, y * mix(0.45, 0.7, pine)), 3.0);',
    '    float u = a * N + (w - 0.5) * mix(1.8, 2.6, pine), fu = fract(u), e = min(fu, 1.0 - fu);',
    '    float idx = mod(floor(u + 0.5), N), cell = mod(floor(u), N);',
    '    float op = bkNoise(vec2(idx * 3.7, y * 1.1), 1e4), wd = mix(0.05, 0.2, op);',
    '    float line = (1.0 - smoothstep(wd * 0.45, wd, e)) * smoothstep(0.12, 0.3, op);',
    '    float st = bkNoise(vec2(a * 48.0 + w * 8.0, y * 0.8), 48.0);',
    '    float yb = y * 1.25 + bkHash(vec2(cell, 5.0)) * 2.0, plate = bkHash(vec2(cell, floor(yb)));',
    '    float cut = pine * smoothstep(0.455, 0.49, abs(fract(yb) - 0.5)) * step(0.35, bkHash(vec2(cell, floor(yb + 0.5) + 0.5)));',
    '    float t = (0.8 + 0.36 * smoothstep(0.0, 0.5, e)) * (0.86 + 0.26 * st) * (mix(0.9, 0.82, pine) + mix(0.2, 0.36, pine) * plate) * mix(1.0, 0.42, max(line, cut * 0.5)) * 1.06;',
    '    return mix(1.0, t, 1.0 - smoothstep(18.0, 48.0, dist));',
    '  }',
    '  return 1.0;',
    '}',
    // Birch (2) has its own (birchCol): chalky white with greyer and creamier patches in it; fine dark lenticels across it,
    // a few mm tall and a few cm long, and bolder black dashes, both tapering to points; rough dark patches; black eyes, a
    // drooping chevron over a knot where a branch once was; strips where the papery outer bark has peeled back from the tan
    // beneath, with the curled lip catching the light over a thin shadow; and a dark foot split by fissures. h is a height
    // (metres) for the light. Each part fades as it nears a few pixels across (fw: metres of bark a pixel covers), the
    // lenticels and dashes into the shade they average to (BIRCH_LEN, BIRCH_DASH, measured from the pattern), and the
    // bumps before the colours (nothing narrower than about three pixels may catch the light). The whole is scaled by
    // BIRCH_W, so that above the foot it averages out to the plain colour the far birches have (also measured).
    'vec3 birchCol(vec3 p, float fw, float dist, out float h) {',
    '  h = 0.0;',
    '  float far = 1.0 - smoothstep(20.0, 52.0, dist);',
    '  if (far <= 0.0) return vec3(1.0);',
    '  vec2 cs = normalize(p.xz + vec2(1e-4, 0.0));',
    '  float a = atan(cs.y, cs.x) * 0.1591549 + 0.5, y = p.y, C = 6.2832 * length(p.xz), trunk = 1.0 - smoothstep(0.3, 0.42, length(p.xz));',
    // (the finer mottling, a few cm across, fades into its mean before it is a few pixels, and is then not worked out)
    '  float m1 = bkNoise(vec2(a * 6.0, y * 1.6), 6.0), k2 = 1.0 - smoothstep(0.025, 0.06, fw), m2 = 0.5;',
    '  if (k2 > 0.0) m2 = mix(0.5, bkNoise(vec2(a * 16.0, y * 9.0), 16.0), k2);',
    '  vec3 t = mix(vec3(0.86, 0.88, 0.92), vec3(1.02, 1.01, 0.97), smoothstep(0.2, 0.8, m1)) * (0.94 + 0.12 * m2);',
    // lenticels
    '  float kL = 1.0 - smoothstep(0.0018, 0.0045, fw), le = 0.0;',
    '  if (kL > 0.0) {',
    '    float r = floor(y * 26.0), q = a * 24.0 + bkHash(vec2(r, 7.0)) * 24.0;',
    '    vec2 ci = vec2(mod(floor(q), 24.0), r);',
    '    float L = 0.15 + 0.3 * bkHash(ci + vec2(2.0, 5.0)), dx = (fract(q) - L - (1.0 - 2.0 * L) * bkHash(ci + vec2(8.0, 1.0))) / L;',
    '    float th = (0.05 + 0.04 * bkHash(ci + vec2(3.0, 3.0))) * sqrt(max(1.0 - dx * dx, 0.0));',
    '    le = step(0.5, bkHash(ci + vec2(5.0, 9.0))) * (1.0 - smoothstep(th * 0.5, th, abs(fract(y * 26.0) - 0.3 - 0.4 * bkHash(ci + vec2(1.0, 4.0)))));',
    '    h += 0.0007 * le * (1.0 - smoothstep(0.0007, 0.0016, fw));',
    '  }',
    '  t *= mix(vec3(1.0) - ' + BIRCH_LEN.toFixed(4) + ' * vec3(0.58, 0.63, 0.65), mix(vec3(1.0), vec3(0.42, 0.37, 0.35), le), kL);',
    // dashes
    '  float kD = 1.0 - smoothstep(0.016, 0.04, fw), da = 0.0, dk = 0.2;',
    '  if (kD > 0.0) {',
    '    float r = floor(y * 7.0), q = a * 12.0 + bkHash(vec2(r, 2.0)) * 12.0;',
    '    vec2 ci = vec2(mod(floor(q), 12.0), r);',
    '    float L = 0.12 + 0.3 * bkHash(ci + vec2(1.0, 8.0)), dx = (fract(q) - L - (1.0 - 2.0 * L) * bkHash(ci + vec2(6.0, 2.0))) / L;',
    '    float th = (0.045 + 0.045 * bkHash(ci + vec2(4.0, 9.0))) * pow(max(1.0 - dx * dx, 0.0), 0.35);',
    '    da = step(0.45, bkHash(ci + vec2(3.0, 0.0))) * (1.0 - smoothstep(th * 0.6, th, abs(fract(y * 7.0) - 0.25 - 0.5 * bkHash(ci + vec2(9.0, 4.0)))));',
    '    dk = 0.1 + 0.2 * bkHash(ci + vec2(7.0, 7.0));',
    '    h += 0.0012 * da * (1.0 - smoothstep(0.0025, 0.006, fw));',
    '  }',
    '  t *= mix(vec3(1.0) - ' + BIRCH_DASH.toFixed(4) + ' * vec3(0.8, 0.81, 0.82), mix(vec3(1.0), vec3(dk, dk * 0.95, dk * 0.92), da), kD);',
    // rough dark patches, wider than tall
    '  float rg = 1.0 - smoothstep(0.008, 0.02, fw), pn = bkNoise(vec2(a * 7.0, y * 5.0), 7.0);',
    '  if (rg > 0.0) pn += 0.12 * rg * (bkNoise(vec2(a * 44.0, y * 32.0), 44.0) - 0.5);',
    '  float pk = smoothstep(0.81, 0.81 + mix(0.05, 0.012, rg), pn);',
    '  t *= mix(vec3(1.0), vec3(0.24, 0.22, 0.21) * (0.75 + 0.5 * m2), pk);',
    // eyes
    '  float kE = (1.0 - smoothstep(0.025, 0.07, fw)) * trunk;',
    '  if (kE > 0.0) {',
    '    float r = floor(y * 1.25), q = a * 3.0 + bkHash(vec2(r, 11.0)) * 3.0;',
    '    vec2 ci = vec2(mod(floor(q), 3.0), r);',
    '    if (bkHash(ci + vec2(9.0, 1.0)) > 0.55) {',
    '      float W = (0.08 + 0.08 * bkHash(ci + vec2(2.0, 8.0))) * clamp(C / 1.3, 0.6, 1.0), s = 0.22 + 0.3 * bkHash(ci + vec2(6.0, 6.0));',
    '      float dx = (fract(q) - 0.3 - 0.4 * bkHash(ci + vec2(4.0, 2.0))) * C / 3.0, dy = y - (r + 0.25 + 0.5 * bkHash(ci + vec2(1.0, 3.0))) / 1.25;',
    '      float ax = abs(dx), w = 0.006 + 0.02 * max(1.0 - ax / W, 0.0);',
    '      float eye = (1.0 - smoothstep(w * 0.6, w, abs(dy + s * ax + 2.0 * ax * ax) * inversesqrt(1.0 + s * s))) * (1.0 - smoothstep(W * 0.7, W, ax));',
    '      eye = max(eye, 1.0 - smoothstep(0.7, 1.0, length(vec2(dx / 0.02, (dy + 0.045) / 0.013))));',
    '      t *= mix(vec3(1.0), vec3(0.14, 0.13, 0.12), eye * kE);',
    '    }',
    '  }',
    // peeling strips
    '  float kP = (1.0 - smoothstep(0.012, 0.035, fw)) * trunk;',
    '  if (kP > 0.0) {',
    '    float r = floor(y * 3.0), q = a * 5.0 + bkHash(vec2(r, 13.0)) * 5.0;',
    '    vec2 ci = vec2(mod(floor(q), 5.0), r);',
    '    if (bkHash(ci + vec2(1.0, 7.0)) > 0.55) {',
    '      float hh = 0.012 + 0.022 * bkHash(ci + vec2(5.0, 1.0)), dy = y - (r + 0.25 + 0.5 * bkHash(ci + vec2(2.0, 2.0))) / 3.0;',
    '      float Lh = (0.2 + 0.25 * bkHash(ci + vec2(8.0, 3.0))) * C / 5.0, dx = (fract(q) - 0.5) * C / 5.0;',
    '      float rag = 0.25 * (bkNoise(vec2(y * 70.0, ci.x * 7.0 + ci.y * 3.0), 1e4) - 0.5);',
    '      float on = 1.0 - smoothstep(Lh * (0.8 + rag), Lh * (1.0 + rag), abs(dx)), kLp = 1.0 - smoothstep(0.002, 0.005, fw);',
    '      float band = on * smoothstep(-hh - 0.003, -hh + 0.001, dy) * (1.0 - smoothstep(-0.001, 0.001, dy));',
    '      float lip = on * (1.0 - smoothstep(0.001, 0.003, abs(dy - 0.002))), shd = on * (1.0 - smoothstep(0.0, 0.004, -dy)) * step(dy, 0.0);',
    '      t = mix(t, mix(vec3(0.98, 0.82, 0.68), vec3(0.8, 0.6, 0.5), clamp(-dy / hh, 0.0, 1.0)), band * kP);',
    '      t *= 1.0 - 0.4 * shd * kP * kLp;',
    '      t = mix(t, vec3(1.1, 1.08, 1.04), lip * kP * kLp);',
    '      h += (0.0016 * lip - 0.0006 * band) * kP * (1.0 - smoothstep(0.0012, 0.003, fw));',
    '    }',
    '  }',
    // the foot
    '  float foot = 0.0;',
    '  if (y < 1.3) foot = 1.0 - smoothstep(0.2, 1.3, y + 0.6 * bkNoise(vec2(a * 9.0, 0.5), 9.0));',
    '  if (foot > 0.0) {',
    '    float fis = smoothstep(0.5, 0.75, bkNoise(vec2(a * 26.0, y * 1.3), 26.0)) * smoothstep(0.0, 0.4, foot);',
    '    vec3 fc = vec3(0.34, 0.31, 0.29) * (0.75 + 0.5 * bkNoise(vec2(a * 40.0, y * 7.0), 40.0)) * (1.0 - 0.6 * fis);',
    '    t = mix(t, fc, smoothstep(0.0, 0.6, foot));',
    '    h -= 0.005 * fis * (1.0 - smoothstep(0.004, 0.012, fw));',
    '  }',
    '  h *= far;',
    '  return mix(vec3(1.0), t * ' + BIRCH_W.toFixed(4) + ', far);',
    '}'].join('\n');
  // Leaves, drawn by the same shader: every crown and bush (`bark` 5 oak, 6 birch, 7 pine, 8 bush) is covered in clumps
  // of leaves, each clump a low dome lit on its sunny side and shaded on the other, with darker gaps between, and up close
  // the single leaves in each clump, each turned its own way so they catch the sun differently. Pine needles hang in long
  // narrow clumps. It is worked out in the crown's own space, scaled to the tree's size (a leaf is as big on the elder oak
  // as anywhere) and moved along a bit for each tree so no two match, so it sways and falls with the tree. Each layer
  // fades out where it would be only a few pixels across, so it never shimmers and a distant crown is its plain colour;
  // the gaps' darkness is divided back out, so a crown is as bright as before at any distance. Off on Fast, like the bark.
  // Light also comes through leaves (in every setting: it is only a few sums): the side of a crown away from the sun
  // glows a little, and a lot when you look up through it toward the sun, and undersides take some of the sky's light,
  // so crowns are no longer black underneath.
  //
  // The scatter of points the pattern is built round is worked out once, the first time the detail is switched on,
  // rather than for every pixel: a cube of 48 x 48 x 48 texels holding 6 x 6 x 6 cells (it repeats after that), one
  // point somewhere in each cell. Each texel holds the way from the nearest point to it (rgb) and how far that is (a).
  // Read with smoothing, the way is exact inside each point's patch (it changes evenly there) and only blurred along the
  // lines between patches, where the gaps between clumps and leaves are anyway.
  const leafU = { value: null };
  function leafCells() {
    const N = 48, M = 6, K = N / M, pts = new Float32Array(M * M * M * 3), rnd = HK.rng(1789);
    for (let i = 0; i < pts.length; i++) pts[i] = 0.5 + (rnd() - 0.5) * 0.7;
    const wrap = [M - 1]; for (let c = 0; c <= M; c++) wrap.push(c % M);
    const data = new Uint8Array(N * N * N * 4), enc = v => Math.max(0, Math.min(255, Math.round((v * 0.5 + 0.5) * 255)));
    for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const qx = (i + 0.5) / K, qy = (j + 0.5) / K, qz = (k + 0.5) / K, cx = Math.floor(qx), cy = Math.floor(qy), cz = Math.floor(qz);
      let best = 1e9, rx = 0, ry = 0, rz = 0;
      for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = cx + dx, Y = cy + dy, Z = cz + dz, o = (wrap[X + 1] + wrap[Y + 1] * M + wrap[Z + 1] * M * M) * 3;
        const ex = qx - X - pts[o], ey = qy - Y - pts[o + 1], ez = qz - Z - pts[o + 2], d = ex * ex + ey * ey + ez * ez;
        if (d < best) { best = d; rx = ex; ry = ey; rz = ez; }
      }
      const o = (i + j * N + k * N * N) * 4;
      data[o] = enc(rx); data[o + 1] = enc(ry); data[o + 2] = enc(rz); data[o + 3] = Math.min(255, Math.round(Math.sqrt(best) / 1.2 * 255));
    }
    const t = new THREE.Data3DTexture(data, N, N, N);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.needsUpdate = true;
    return t;
  }
  // the bark and the leaves on or off (off on Fast); the leaves' points are worked out the first time they are needed
  // (soft: whether the picture has several samples to a pixel for a leaf's edge to be shared out between; and Fast draws
  // the near trees and bushes with fewer, bigger sprays, and boulders and logs with fewer corners, made the first time
  // they are wanted)
  let leafMat = null; const nearGeo = [];
  W.treeDetail = function (on, soft) {
    barkU.value = on ? 1 : 0; if (on && !leafU.value) leafU.value = leafCells();
    HK.Flora.softU.value = soft ? 1 : 0; HK.Flora.sharp(on ? 4 : 1); leafMat.alphaToCoverage = !!soft; leafMat.needsUpdate = true;
    for (const N of nearGeo) { const g = N[on ? 0 : 1] || (N[1] = N[2]()); for (const im of N[3]) im.geometry = g; }
  };
  const LEAF_GLSL = [
    'uniform highp sampler3D uLeafTex;',
    'vec3 lfHash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }',
    // the nearest of a scatter of points, about one in each unit cell: xyz = p less that point, w = how far that is;
    // hc = that point's own random numbers (from its cell, so they don't repeat when the scatter does)
    'vec4 lfCell(vec3 p, out vec3 hc) {',
    '  vec4 t = texture(uLeafTex, p / 6.0);',
    '  vec3 r = t.xyz * 2.0 - 1.0;',
    '  hc = lfHash(floor(p - r));',
    '  return vec4(r, t.w * 1.2);',
    '}',
    // what the leaves do to the colour; g gets the slope of the clumps (per unit of crown space) for the lighting.
    // fp is how much crown space one pixel covers.
    'vec3 lfTone(float kind, vec3 p, float fp, out vec3 g) {',
    '  g = vec3(0.0);',
    '  float S = kind < 5.5 ? 1.05 : kind < 6.5 ? 0.78 : kind < 7.5 ? 0.6 : 0.5;',
    '  vec3 st = abs(kind - 7.0) < 0.5 ? vec3(1.0, 0.45, 1.0) : vec3(1.0);',
    '  float w1 = 1.0 - smoothstep(S * 0.08, S * 0.25, fp);',
    '  if (w1 <= 0.0) return vec3(1.0);',
    '  vec3 hc; vec4 c = lfCell(p * st / S, hc);',
    '  g = -1.0 * c.xyz * st * w1;',
    '  vec3 t = (1.0 - 0.34 * smoothstep(0.45, 0.78, c.w)) / 0.908 * (0.88 + 0.24 * hc.x) * mix(vec3(0.94, 1.0, 1.07), vec3(1.08, 1.02, 0.86), hc.y);',
    // single leaves: a pointed oval in each small cell, lying its own way and tilted its own way (so each catches the
    // sun differently), darker in the gaps between them
    '  float S2 = S * 0.2, w2 = 1.0 - smoothstep(S2 * 0.1, S2 * 0.22, fp);',
    '  if (w2 > 0.0) {',
    '    vec3 h2; vec4 c2 = lfCell(p * st / S2, h2);',
    '    float q = dot(c2.xyz, normalize(h2 - 0.499)), lf = 1.0 - smoothstep(0.46, 0.56, sqrt(max(c2.w * c2.w - 0.82 * q * q, 0.0)));',
    '    g += (h2.zxy - 0.5) * lf * w2;',
    '    t *= mix(1.0, mix(0.78, 0.88 + 0.26 * h2.x, lf) / 0.947, w2);',
    '  }',
    '  return mix(vec3(1.0), t, w1);',
    '}'].join('\n');
  // Stone, drawn by the same shader: the boulders, the stone ring, the Spire, the Old Arch and the Stepping Stones (`bark`
  // -1). Broad mottling, warmer and cooler; a grain with dark and pale specks in it; round crusts of lichen in clusters,
  // a few big ones among many small, mostly pale grey-green and now and then mustard yellow, on whatever doesn't face down
  // and less on flat tops that get walked on (one in each of some of the cells of the leaves' scatter of points: lfCell);
  // moss worked into the green tops; a few thin cracks wandering over it, where the lichen isn't; dark streaks
  // down the steep sides where rain runs off; and a dark, greenish band where it stands in the ponds. Worked out in the
  // world's own space (a 3D noise), so it runs round any shape without a seam; the light catches the lumps and the grain.
  // Each part fades where it would be only a few pixels across, the lichen into its average colour. Off on Fast.
  // (how much of the stone the lichen covers on average, which it fades into with distance: measured from the pattern)
  const STONE_LICHEN = 0.048;
  const STONE_GLSL = [
    'float stH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }',
    'float stN(vec3 p) {',
    '  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  vec2 e = vec2(1.0, 0.0);',
    '  return mix(mix(mix(stH(i), stH(i + e.xyy), f.x), mix(stH(i + e.yxy), stH(i + e.xxy), f.x), f.y),',
    '    mix(mix(stH(i + e.yyx), stH(i + e.xyx), f.x), mix(stH(i + e.yxx), stH(i + e.xxx), f.x), f.y), f.z);',
    '}',
    // c: the colour; p: where (metres); wn: the way the surface faces; fw: how much stone a pixel covers; h: a height for the light
    'vec3 stoneCol(vec3 c, vec3 p, vec3 wn, float fw, out float h) {',
    '  float kF = 1.0 - smoothstep(0.012, 0.035, fw), kM = 1.0 - smoothstep(0.05, 0.16, fw), kB = 1.0 - smoothstep(0.3, 0.9, fw);',
    '  h = 0.0;',
    '  if (kB <= 0.0) return c;',
    '  float mo = stN(p * 1.1 + 3.7), mo2 = stN(p * 0.45 + 9.1);',
    '  vec3 t = mix(vec3(1.0), (0.84 + 0.32 * mo) * mix(vec3(0.95, 0.97, 1.04), vec3(1.06, 1.02, 0.92), mo2), kB);',
    '  h = 0.05 * mo * kM;',
    '  float gr = 0.5;',
    '  if (kF > 0.0) {',
    '    gr = stN(p * 23.0);',
    '    t *= mix(1.0, 0.88 + 0.24 * gr, kF);',
    '    float fl = stN(p * 57.0 + 3.1);',
    '    t *= mix(1.0, 1.0 - 0.3 * smoothstep(0.72, 0.86, fl) + 0.15 * smoothstep(0.26, 0.12, fl), kF * (1.0 - smoothstep(0.004, 0.01, fw)));',
    '    h += 0.004 * gr * (1.0 - smoothstep(0.006, 0.016, fw));',
    '    float mossy = clamp((c.g - c.r) * 12.0, 0.0, 1.0);',
    '    if (mossy > 0.0) t *= mix(1.0, 0.75 + 0.5 * stN(p * 14.0 + 5.0), mossy * kF);',
    '  }',
    '  float steep = 1.0 - smoothstep(0.3, 0.8, abs(wn.y));',
    '  if (steep > 0.0) t *= 1.0 - 0.22 * steep * mix(0.12, smoothstep(0.58, 0.8, stN(vec3(p.x * 4.0, p.y * 0.3, p.z * 4.0) + 2.0)), kM) * kB;',
    '  float wl = 1.0 - smoothstep(0.0, 0.25, p.y - ' + W.WATER_Y.toFixed(2) + ' - 0.06 + 0.06 * (mo - 0.5));',
    '  t *= mix(vec3(1.0), vec3(0.62, 0.68, 0.6), wl);',
    '  float up = smoothstep(-0.4, 0.3, wn.y) * (1.0 - 0.75 * smoothstep(0.82, 0.97, wn.y)) * (1.0 - wl), lic = 0.0, yel = 0.2;',
    '  if (kM > 0.0) {',
    '    float cn = stN(p * vec3(1.3, 0.9, 1.3) + 21.0), cw = max(fwidth(cn), 1e-5);',
    '    t *= 1.0 - 0.5 * kM * (1.0 - smoothstep(0.0, max(0.025, cw), abs(cn - 0.5))) * min(0.025 / cw, 1.0) * (1.0 - smoothstep(0.36, 0.5, mo2));',
    '    vec3 hc; vec4 lc = lfCell(p * 3.3 + 17.0, hc);',
    '    lic = step(hc.y, 0.55) * smoothstep(0.44, 0.62, mo2) * (1.0 - smoothstep(-0.05, 0.05, lc.w - 0.12 - 0.55 * hc.x * hc.x - 0.1 * (gr - 0.5)));',
    '    yel = step(0.8, hc.z);',
    '  }',
    '  c *= t;',
    '  vec3 lcol = mix(c * vec3(1.45, 1.6, 1.25), c * vec3(2.0, 1.45, 0.45), yel);',
    '  return mix(c, lcol, 0.6 * mix(' + STONE_LICHEN.toFixed(3) + ', lic, kM) * up * kB);',
    '}'].join('\n');
  // a tree leaning in a gale (the stand-ins that cast the shadows lean with it)
  const GALE_BEND = ['#ifdef USE_INSTANCING',
    '  if (uGale.w > 0.001) {',
    '    mat3 gm = mat3(instanceMatrix);',
    '    float gs2 = dot(gm[0], gm[0]), gs = sqrt(gs2);',
    '    float gh = max(position.y, 0.0) * gs;',
    '    float gk = galeAt(instanceMatrix[3].xz) * max(gm[1].y / gs, 0.0) * 0.0045 * gh * gh;',
    '    transformed += transpose(gm) * vec3(uGaleD.x * gk, 0.0, uGaleD.y * gk) / gs2;',
    '  }',
    '#endif'].join('\n');
  // ---- the near trees' shadows: leafy ----
  // The near trees' shadows come from unseen stand-ins (shadeGeo), which made shadows on open ground with a
  // polyhedron's straight sides. They are drawn into the sun's shadow map by a depth material of their own that eats
  // into the crown: its edge, as the sun sees it, comes out lobed and ragged, and there are gaps the sun comes through,
  // more toward the edge (the middle is left solid, which saves looking at the noise there). An oak's or birch's crown
  // is taken as the far shape's ellipsoid (so how far out a point is, seen from the sun, is exact, and the edge is round
  // whatever the mesh), a pine's as a cone round its trunk (how far round to the side). Which bits are eaten comes from
  // HK.noise3 laid through the world, so the shadows keep still as you move; they stir a little, as leaves do, and lean
  // in a gale with the trees. Trunks stay solid.
  const shadeU = W.shadeU = { uTsSun: { value: new THREE.Vector3(0, 1, 0) }, uTsT: { value: 0 } };
  function shadeMat(type) {
    const m = new THREE.MeshDepthMaterial(), pine = type === 'pine';
    // (how far out each point is: for a round crown, its place in the ellipsoid scaled to a ball (vTsU) and the sun's
    // direction scaled the same way (vTsLu), both worked out per corner; for a pine, its place round the trunk and the
    // sun's direction across the ground)
    const C = type === 'oak' ? 'vec3(0.0, 9.8, 0.0)' : 'vec3(0.0, 8.6, 0.0)', R = type === 'oak' ? 'vec3(4.5, 3.5, 4.5)' : 'vec3(2.7, 3.0, 2.7)';
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, galeU, shadeU); sh.uniforms.uTsN = { value: HK.noise3(true) };
      sh.vertexShader = W.GALE_GLSL + '\nattribute float bark;\nuniform vec3 uTsSun;\nuniform float uTsT;\nvarying vec3 vTsU;\nvarying vec3 vTsLu;\nvarying vec3 vTsQ;\nvarying float vTsB;\n' + sh.vertexShader.replace('#include <begin_vertex>', ['#include <begin_vertex>', GALE_BEND,
        'vec3 tsW = (modelMatrix * vec4(transformed, 1.0)).xyz, tsL = uTsSun;',
        '#ifdef USE_INSTANCING',
        '  tsW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; tsL = normalize(transpose(mat3(instanceMatrix)) * uTsSun);',
        '#endif',
        pine ? 'vTsU = position; vTsLu = vec3(normalize(tsL.xz + 1e-4), 0.0);'
          : 'vTsU = (position - ' + C + ') / ' + R + '; vTsLu = normalize(tsL / ' + R + ');',
        // (the leaves stir: where the noise is looked up wobbles a little)
        'vTsQ = (tsW + 0.05 * vec3(sin(uTsT * 1.7 + tsW.y * 1.3 + tsW.x * 0.4), 0.0, cos(uTsT * 1.3 + tsW.y * 1.1 + tsW.z * 0.4))) * 0.42; vTsB = bark;'].join('\n'));
      sh.fragmentShader = 'uniform highp sampler3D uTsN;\nvarying vec3 vTsU;\nvarying vec3 vTsLu;\nvarying vec3 vTsQ;\nvarying float vTsB;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', ['#include <clipping_planes_fragment>',
        'if (vTsB > 4.5) {',
        pine ? '  vec2 rh = normalize(vTsU.xz + 1e-4); float rho = abs(rh.x * vTsLu.y - rh.y * vTsLu.x);' : '  float rho = length(vTsU - dot(vTsU, vTsLu) * vTsLu);',
        // (past 0.9 is always eaten and inside 0.4 always kept, so only the ring between looks at the noise)
        '  if (rho > 0.9) discard;',
        '  if (rho > 0.4) {',
        '    float n = texture(uTsN, vTsQ).r;',
        '    if (rho > 0.6 + 0.3 * n || n < 0.1 + 0.25 * smoothstep(0.4, 1.0, rho)) discard;',
        '  }',
        '}'].join('\n'));
    };
    m.customProgramCacheKey = () => 'hk-tshade-' + type;
    return m;
  }
  // (how the leaves move, and who the lens is following: x, y, z, and 1 if anyone; main.js sets it through W.watch)
  const FL = HK.Flora, lookU = { uLfT: { value: 0 }, uLfWatch: { value: new THREE.Vector4(0, 0, 0, 0) }, uSee: { value: new THREE.Vector4(0, 0, 0, 0) }, uSeeY: { value: 0 } };
  // the tall stone (a collider with `see`) between the lens and whoever it follows: k 0 as solid as ever, 1 nearly gone
  W.seeing = () => lookU.uSee.value.w;
  W.seeThrough = function (c, k) { if (c) { lookU.uSee.value.set(c.x, c.z, c.r * 1.7, k); lookU.uSeeY.value = c.see; } else lookU.uSee.value.w = 0; };
  W.watch = function (p) { if (p) lookU.uLfWatch.value.set(p.x, p.y, p.z, 1); else lookU.uLfWatch.value.w = 0; };
  function windy(m) {
    m.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, galeU, lookU);
      sh.uniforms.uBarkOn = barkU; sh.uniforms.uLeafTex = leafU; sh.uniforms.uCards = FL.sheetU; sh.uniforms.uCardPx = FL.sizeU; sh.uniforms.uCardSoft = FL.softU;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFootY;\nvarying vec2 vCuv; varying vec3 vCardW; varying vec2 vCardK; uniform vec4 uLfWatch; uniform vec4 uSee; uniform float uSeeY;\n' + BARK_GLSL + '\n' + LEAF_GLSL + '\n' + STONE_GLSL + '\n' + FL.CARD_GLSL)
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          // (the slopes of things across the screen are taken here, outside any branch, where they are always right)
          'vec3 lfPx = dFdx(vBarkP), lfPy = dFdy(vBarkP), lfSx = dFdx(-vViewPosition), lfSy = dFdy(-vViewPosition), lfG = vec3(0.0);',
          'bool lfOn = vBark > 4.5, cdOn = vBark > 8.5;',
          // a spray of leaves (flora.js): which of the pixel is leaf, and its colour. It is not drawn right in front of the
          // lens, nor between the lens and whoever it is following (uLfWatch), so nobody up a tree or walking under one is
          // lost behind its leaves; and as a tree burns its leaves go, first here and there and then nearly all of them.
          // a tall stone the lens looks through (W.seeThrough)
          'if (vBark < -0.5 && uSee.w > 0.01 && vBarkP.y > uSeeY && distance(vBarkP.xz, uSee.xy) < uSee.z && cardDots(gl_FragCoord.xy) < uSee.w * 0.975) discard;',
          'vec3 cdT = texture2D(uCards, vCuv).rgb; float cdA = cardCut(cdT, vCuv);',
          'if (cdOn) {',
          // (first the gaps between the leaves, which are most of a card: nothing more is worked out for them)
          '  if (cdA < mix(0.5, 0.04, uCardSoft)) discard;',
          // (a spray on a crown seen nearly edge on is only a spike sticking out of it)
          '  if (vBark < 9.1 && abs(dot(normalize(cross(lfSx, lfSy)), normalize(vViewPosition))) < 0.17) discard;',
          '  vec3 cdQ = vCardW - cameraPosition, cdS = uLfWatch.xyz - cameraPosition;',
          '  float gone = max(vCardK.y, 1.0 - smoothstep(1.1, 2.4, length(cdQ)));',
          '  if (uLfWatch.w > 0.5 && vBark < 9.5) gone = max(gone, 1.0 - smoothstep(0.65, 1.05, length(cdQ - cdS * clamp(dot(cdQ, cdS) / max(dot(cdS, cdS), 0.01), 0.0, 1.0))));',
          '  if (cardDots(gl_FragCoord.xy) < gone || lfHash(vec3(floor(vCuv * 44.0), 1.0)).x < vCardK.x * 0.94) discard;',
          '  diffuseColor.rgb = cardTone(diffuseColor.rgb, cdT);',
          '  diffuseColor.a = mix(1.0, cdA, uCardSoft);',
          '} else if (lfOn && (vBark > 7.5 && cardDots(gl_FragCoord.xy) < max(vCardK.y, 1.0 - smoothstep(1.1, 2.4, length(vViewPosition))) || vCardK.x > 0.3 && lfHash(floor(vBarkP * 2.6)).x < vCardK.x * 0.86)) discard;',
          'float bkH = 0.0;',
          'if (vBark > 0.5 && !lfOn && uBarkOn > 0.5) {',
          '  if (abs(vBark - 2.0) < 0.5) diffuseColor.rgb *= birchCol(vBarkP, max(length(lfPx), length(lfPy)), length(vViewPosition), bkH);',
          '  else diffuseColor.rgb *= barkTone(vBark, vBarkP, length(vViewPosition));',
          '}',
          'if (lfOn && !cdOn && uBarkOn > 0.5) diffuseColor.rgb *= lfTone(vBark, vBarkP, max(length(lfPx), length(lfPy)), lfG);',
          // darker toward the foot, where it meets the ground and sees less of the sky (csPaint darkens the ground's side
          // of it): a trunk over its lowest metre, a boulder (a lump sunk a fifth of the way into the ground: vFootY is
          // its own height, -0.2 where it goes in), and a bush near the ground (it sits a third sunk). It fades out from
          // 28 to 40 m away, before the trees there can change to their simple far shapes, which don't have it.
          'float ftK = vBark < -0.5 ? smoothstep(-0.2, 0.32, vFootY) : vBark > 0.5 && vBark < 4.5 && abs(vBark - 3.0) > 0.5 ? smoothstep(-0.1, 1.1, vFootY)',
          '  : abs(vBark - 8.0) < 0.5 || vBark > 9.5 ? smoothstep(-0.34, 0.2, vFootY) : 1.0;',
          'diffuseColor.rgb *= mix(0.61, 1.0, max(ftK, smoothstep(28.0, 40.0, length(vViewPosition))));'].join('\n'))
        // tilt the normal over each clump (bump mapping from the height's slope across the screen)
        .replace('#include <normal_fragment_maps>', [
          '#include <normal_fragment_maps>',
          // birch bark (birchCol): its height's slopes are taken here, outside any branch, then the light bent by them
          'vec2 bkD = vec2(dFdx(bkH), dFdy(bkH));',
          'if (abs(vBark - 2.0) < 0.5 && uBarkOn > 0.5) {',
          '  vec3 bkR1 = cross(lfSy, normal), bkR2 = cross(normal, lfSx); float bkDet = dot(lfSx, bkR1);',
          '  normal = normalize(abs(bkDet) * normal - sign(bkDet) * (bkD.x * bkR1 + bkD.y * bkR2));',
          '}',
          'if (lfOn && !cdOn && uBarkOn > 0.5) {',
          '  vec3 lfR1 = cross(lfSy, normal), lfR2 = cross(normal, lfSx); float lfDet = dot(lfSx, lfR1);',
          '  normal = normalize(abs(lfDet) * normal - sign(lfDet) * (dot(lfG, lfPx) * lfR1 + dot(lfG, lfPy) * lfR2));',
          '}',
          // stone (see STONE_GLSL): its colour, and the light bent by its lumps and grain
          'if (vBark < -0.5 && uBarkOn > 0.5) {',
          '  float stHt;',
          '  diffuseColor.rgb = stoneCol(diffuseColor.rgb, vBarkP, inverseTransformDirection(normal, viewMatrix), max(length(lfPx), length(lfPy)), stHt);',
          '  vec3 stR1 = cross(lfSy, normal), stR2 = cross(normal, lfSx); float stDet = dot(lfSx, stR1);',
          '  normal = normalize(abs(stDet) * normal - sign(stDet) * (dFdx(stHt) * stR1 + dFdy(stHt) * stR2));',
          '}'].join('\n'))
        .replace('#include <lights_fragment_end>', [
          '#include <lights_fragment_end>',
          // (the sun's light through the leaves, strongest looking toward it; and the sky's, on the undersides)
          'if (lfOn) {',
          '  vec3 lfT = BRDF_Lambert(diffuseColor.rgb * vec3(1.2, 1.3, 0.55)) * (cdOn ? 1.55 : 1.0);',
          '  #if NUM_DIR_LIGHTS > 0',
          '    vec3 lfL = directionalLights[0].direction;',
          '    reflectedLight.directDiffuse += directionalLights[0].color * lfT * max(-dot(normal, lfL), 0.0) * (0.6 + 1.1 * pow(max(-dot(normalize(vViewPosition), lfL), 0.0), 4.0));',
          '  #endif',
          '  #if NUM_HEMI_LIGHTS > 0',
          '    reflectedLight.indirectDiffuse += hemisphereLights[0].skyColor * lfT * max(-dot(normal, hemisphereLights[0].direction), 0.0);',
          '  #endif',
          '}'].join('\n'));
      sh.vertexShader = W.GALE_GLSL + '\nattribute float bark;\nvarying float vBark;\nvarying vec3 vBarkP;\nvarying float vFootY;\nattribute vec2 cuv; varying vec2 vCuv; varying vec3 vCardW; varying vec2 vCardK; uniform float uLfT;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        'vBark = bark; vBarkP = abs(bark - 3.0) < 0.5 ? position.yxz : position; vFootY = position.y;',
        '#ifdef USE_INSTANCING',
        '  if (bark > 4.5) { vBarkP *= length(instanceMatrix[0].xyz); vBarkP.xz += fract(instanceMatrix[3].xz * vec2(0.0731, 0.0617)) * 41.0; }',
        '  if (bark < -0.5) vBarkP = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;',
        '#else',
        '  if (bark < -0.5) vBarkP = (modelMatrix * vec4(position, 1.0)).xyz;',
        // (the stone ring, the landmarks and the hills' trees are built where they stand, so their heights are the world's)
        '  vFootY = 9.0;',
        '#endif',
        // (vCardK: how burnt it is, by how black its own tint has gone; and, for a bush, whether the lens is inside it)
        // (a tree's own tint is for its leaves: its wood only takes how light or dark it is)
        '#if defined(USE_INSTANCING_COLOR) && defined(USE_COLOR)',
        '  if (bark < 4.5) vColor.rgb = color.rgb * dot(instanceColor.rgb, vec3(0.34));',
        '#endif',
        'vCuv = cuv; vCardK = vec2(0.0); vCardW = vec3(0.0);',
        '#ifdef USE_INSTANCING_COLOR',
        '  vCardK.x = 1.0 - smoothstep(0.2, 0.62, max(instanceColor.r, instanceColor.g));',
        '#endif',
        'if (bark > 8.5) {',
        '  vec4 cdW = vec4(transformed, 1.0);',
        '  #ifdef USE_INSTANCING',
        '    cdW = instanceMatrix * cdW;',
        '    if (bark > 9.5 || abs(bark - 8.0) < 0.1) vCardK.y = 1.0 - smoothstep(1.0, 1.4, distance(cameraPosition, instanceMatrix[3].xyz) / length(instanceMatrix[0].xyz));',
        '  #endif',
        '  vCardW = (modelMatrix * cdW).xyz;',
        // (the leaves stir, each spray in its own time)
        '  transformed += 0.03 * vec3(sin(uLfT * 1.7 + vCardW.x * 1.9 + vCardW.y * 1.3), 0.7 * sin(uLfT * 2.3 + vCardW.z * 1.7 + vCardW.x), cos(uLfT * 1.5 + vCardW.z * 2.1 + vCardW.y * 1.1));',
        '}',
        GALE_BEND].join('\n'));
    };
    m.customProgramCacheKey = () => 'windy';
    return m;
  }
  W.setBurn = function (slot, x, z, r, front, ux, uz) { burnU.uBurnA.value[slot].set(x, z, r, front); burnU.uBurnD.value[slot].set(ux, uz); };
  // ------------------------------------------------------------------ what a flash flood leaves behind (arena.js drives it)
  // The newest two floods, like the burns. A: the flood's circle (x, z, radius) and its high-water mark (y). B: the ground
  // is still wet below `line` (shading off over the top 60 cm of it, so it dries from the high-water mark down, and the
  // humps before the hollows), how wet (`str`, 0 to 1), how big the puddles left in the flat low spots are (`pud`, 0 none
  // to 1 the biggest), and how plain the line of debris washed up at the high-water mark is (`strand`), which stays for
  // the rest of the match, with pale silt below it once the ground has dried and the grass laid flat. The ground's shader
  // and the ground cover's (cover.js) read them.
  const wetU = W.wetU = {
    uWetA: { value: [new THREE.Vector4(), new THREE.Vector4()] },
    uWetB: { value: [new THREE.Vector4(-1e4, 0, 0, 0), new THREE.Vector4(-1e4, 0, 0, 0)] }
  };
  W.WET_GLSL = 'uniform vec4 uWetA[2]; uniform vec4 uWetB[2];';
  W.setWet = function (slot, x, z, r, hw, line, str, pud, strand) { wetU.uWetA.value[slot].set(x, z, r, hw); wetU.uWetB.value[slot].set(line, str, pud, strand); };
  // how wet the ground at (x, z) still is after a flood, 0 to 1 (rig.js: muddy boots)
  W.wetAt = function (x, z) {
    let k = 0;
    for (let i = 0; i < 2; i++) {
      const a = wetU.uWetA.value[i], b = wetU.uWetB.value[i];
      if (a.z <= 0 || b.y <= 0 || (x - a.x) * (x - a.x) + (z - a.y) * (z - a.y) > a.z * a.z) continue;
      k = Math.max(k, b.y * (1 - smooth(b.x - 0.6, b.x, W.h(x, z))));
    }
    return k;
  };
  // what a footstep at (x, z) sounds like: a splash in the shallows, a squelch on ground a flood has just left
  W.stepSound = (x, z) => W.waterDepth(x, z) > 0.06 ? 'splash' : W.wetAt(x, z) > 0.35 ? 'squelch' : 'step';
  // The ground shader's part, after the leaves and before the ponds' wet shores and the burns. Below the high-water mark
  // the silt shows (pale, and only once dry); along it, a ragged line of dark soaked twigs and leaves with pale bits of
  // dried froth; where it is still wet, the ground is darker and (hkPud, for after the lighting) has a sheen at a slant;
  // and in the flat low spots the puddles are water, reflecting the sky like the ponds (W.WATER_GLSL), with the sun's glint.
  const WET_FNS = [W.WET_GLSL,
    'float hkH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
    'float hkVN(vec2 p) {',
    '  vec2 i = floor(p), f = fract(p);',
    '  f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hkH(i), hkH(i + vec2(1.0, 0.0)), f.x), mix(hkH(i + vec2(0.0, 1.0)), hkH(i + vec2(1.0, 1.0)), f.x), f.y);',
    '}'].join('\n');
  const WET_FRAG = [
    '  float hkPud = 0.0;',
    '  if (uWetA[0].z + uWetA[1].z > 0.0) {',
    '    vec3 wUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);',
    '    float wFlat = smoothstep(0.97, 0.995, dot(normal, wUp));',
    '    float wob = 0.11 * sin(vBurnP.x * 0.83 + sin(vBurnP.y * 0.61) * 2.0) + 0.07 * sin(vBurnP.y * 1.9 + vBurnP.x * 0.47) + 0.035 * sin(vBurnP.x * 4.3 - vBurnP.y * 3.1);',
    '    for (int i = 0; i < 2; i++) {',
    '      vec4 wa = uWetA[i], wb = uWetB[i];',
    '      vec2 wd = vBurnP - wa.xy;',
    '      if (wa.z <= 0.0 || dot(wd, wd) > wa.z * wa.z) continue;',
    '      float rim = 1.0 - smoothstep(wa.z - 5.0, wa.z, length(wd)), sb = vGroundY - wa.w + wob * 0.6;',
    '      float wk = wb.y * rim * (1.0 - smoothstep(wb.x - 0.6, wb.x, vGroundY + wob));',
    '      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.115, 0.085), wb.w * rim * (1.0 - smoothstep(-0.2, 0.02, sb)) * (0.16 + 0.14 * hkVN(vBurnP * 0.7)) * (1.0 - wk));',
    // (in clumps along the line, wider in places: soaked leaves and twigs, dark and mid brown, with bleached bits)
    '      float bw = 0.75 + 0.8 * hkVN(vBurnP * 0.9 + 2.3), band = wb.w * rim * (1.0 - smoothstep(0.03 * bw, 0.17 * bw, abs(sb + 0.03)));',
    '      if (band > 0.003) {',
    '        float n1 = hkVN(vBurnP * 4.7), n2 = hkVN(vBurnP * 15.0 + 3.7), n3 = hkVN(vBurnP * 12.0 + 9.1);',
    '        vec3 deb = mix(vec3(0.02, 0.016, 0.011), vec3(0.085, 0.064, 0.04), n2 * n2);',
    '        deb = mix(deb, vec3(0.3, 0.27, 0.2), 0.9 * smoothstep(0.68, 0.74, n3));',
    '        diffuseColor.rgb = mix(diffuseColor.rgb, deb, smoothstep(0.34, 0.56, band * (0.5 * n1 + 0.5 * n2 + 0.3)));',
    '      }',
    // (wet: darker, and a little richer in colour, with a sheen)
    '      diffuseColor.rgb *= 1.0 - wk * vec3(0.36, 0.4, 0.46);',
    '      hkPud = max(hkPud, 0.22 * wk * wk);',
    '      if (wb.z > 0.001 && wFlat > 0.0) {',
    '        float pn = 0.62 * hkVN(vBurnP * 0.29 + 5.1) + 0.38 * hkVN(vBurnP * 1.07 + 1.7), thr = mix(0.93, 0.6, wb.z);',
    '        float pk = smoothstep(thr, thr + 0.04, pn) * wFlat * rim * (1.0 - smoothstep(wa.w - 1.5, wa.w - 0.5, vGroundY));',
    '        diffuseColor.rgb *= 1.0 - 0.4 * pk;',
    '        hkPud = max(hkPud, pk);',
    '      }',
    '    }',
    '  }'].join('\n');
  const WET_OUT = [
    '  if (hkPud > 0.002) {',
    '    vec3 pv = normalize(vViewPosition), pu = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), pg = vec3(0.0);',
    '    #if NUM_DIR_LIGHTS > 0',
    '      pg = directionalLights[0].color * pow(max(dot(reflect(-pv, pu), directionalLights[0].direction), 0.0), 900.0) * 3.0 * smoothstep(0.003, 0.03, dot(reflectedLight.directDiffuse, vec3(0.333)));',
    '    #endif',
    '    vec4 pw = hkWater(outgoingLight * 0.4, pg, 0.04 + 0.1 * hkPud, pu, pu, pv, pu, length(vViewPosition));',
    '    outgoingLight = mix(outgoingLight, pw.rgb, pw.a);',
    '  }',
    '#include <opaque_fragment>'].join('\n');
  const tintOf = {}, charred = new Set(), charredB = new Set(), _tint = new THREE.Color();
  // ------------------------------------------------------------------ the trees, drawn tree by tree (see W.build)
  // Each kind has its full, simple and shadow meshes (K.m), and for each the trees in its places in order (K.l). Every
  // tree keeps its own picture (t.mx: where it stands and how it is tipped; t.cl: its tint, burnt or not) and which place
  // it has in each mesh (t.sl, -1 for none). A tree joins a mesh at the end; one leaving it gives its place to the
  // last. The changed run of places is sent to the graphics card once a frame (treeSend, slotSend).
  const treeKinds = [];
  const rockKinds = [];
  function treeMat(t) {
    _fe.set(0, t.yaw, 0); _fq.setFromEuler(_fe);
    if (t.tipA) { _fa.set(t.tipZ, 0, -t.tipX).normalize(); _fq.premultiply(_fq2.setFromAxisAngle(_fa, t.tipA)); }
    _fm.compose(_fv.set(t.x, t.y - 0.2, t.z), _fq, _fs.set(t.s, t.s, t.s)).toArray(t.mx);
  }
  function treeCol(t) {
    const c = tintOf[t.i], k = t.charK || 0, f = 1 - 0.88 * k;
    t.cl[0] = c[0] * f; t.cl[1] = c[1] * f * (1 - 0.12 * k); t.cl[2] = c[2] * f;
  }
  const slotDirty = (K, k, s) => { if (s < K.lo[k]) K.lo[k] = s; if (s > K.hi[k]) K.hi[k] = s; };
  function slotIn(K, k, t) {
    const im = K.m[k], s = im.count;
    K.l[k][s] = t; t.sl[k] = s; im.count = s + 1;
    im.instanceMatrix.array.set(t.mx, s * 16);
    if (im.instanceColor) im.instanceColor.array.set(t.cl, s * 3);
    slotDirty(K, k, s);
  }
  function slotOut(K, k, t) {
    const im = K.m[k], l = K.l[k], s = t.sl[k], e = im.count - 1;
    t.sl[k] = -1; im.count = e;
    if (s !== e) {
      const u = l[e]; l[s] = u; u.sl[k] = s;
      im.instanceMatrix.array.copyWithin(s * 16, e * 16, e * 16 + 16);
      if (im.instanceColor) im.instanceColor.array.copyWithin(s * 3, e * 3, e * 3 + 3);
      slotDirty(K, k, s);
    }
    l[e] = null;
  }
  function slotSend(K) {
    for (let k = 0; k < K.m.length; k++) {
      const im = K.m[k];
      im.visible = im.count > 0;
      if (K.hi[k] < K.lo[k]) continue;
      const a = K.lo[k], n = K.hi[k] - a + 1;
      im.instanceMatrix.addUpdateRange(a * 16, n * 16); im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) { im.instanceColor.addUpdateRange(a * 3, n * 3); im.instanceColor.needsUpdate = true; }
      K.lo[k] = 1e9; K.hi[k] = -1;
    }
  }
  // The trees nearest first, so the leaves in front are drawn before the ones behind them, which are then skipped instead
  // of being painted over. One pass a frame, from the far end: the order hardly changes from one frame to the next, and
  // two trees about as far as each other are left as they are.
  function nearFirst(K, k) {
    const l = K.l[k], im = K.m[k], M = im.instanceMatrix.array, C = im.instanceColor.array;
    for (let i = im.count - 1; i > 0; i--) {
      const a = l[i - 1], b = l[i];
      if (b.d2 * 1.08 + 1 > a.d2) continue;
      l[i - 1] = b; l[i] = a; b.sl[k] = i - 1; a.sl[k] = i;
      M.set(b.mx, (i - 1) * 16); M.set(a.mx, i * 16); C.set(b.cl, (i - 1) * 3); C.set(a.cl, i * 3);
      slotDirty(K, k, i - 1); slotDirty(K, k, i);
    }
  }
  // a tree's picture changed (burnt, tipped): into the places it has
  function treeSend(t) {
    const K = t.K;
    for (let k = 0; k < 3; k++) {
      const s = t.sl[k];
      if (s < 0) continue;
      const im = K.m[k];
      im.instanceMatrix.array.set(t.mx, s * 16);
      if (im.instanceColor) im.instanceColor.array.set(t.cl, s * 3);
      slotDirty(K, k, s);
    }
  }
  // Which trees are drawn how this frame. Full within W.lodNear of the camera (main.js sets it from the graphics setting;
  // once in, a tree stays full until it is 3 m further, so one standing right on the line doesn't flicker between the
  // two), simple beyond. Neither when its ball is out of the camera's view or wholly past the far end of the fog (as the
  // fog measures it: straight ahead of the camera), where it would come out the fog's colour anyway. The shadow
  // stand-ins of all the full ones, in view or not, when there are shadows. About three thousand trees: a few dot
  // products each.
  const _tfr = new THREE.Frustum(), _tpm = new THREE.Matrix4(), _tpl = new Float32Array(24);
  function treeLod(cam, far, fw, camObj) {
    let P = null;
    if (camObj) {
      camObj.updateMatrixWorld();
      _tfr.setFromProjectionMatrix(_tpm.multiplyMatrices(camObj.projectionMatrix, camObj.matrixWorldInverse));
      for (let i = 0; i < 6; i++) { const p = _tfr.planes[i]; _tpl[i * 4] = p.normal.x; _tpl[i * 4 + 1] = p.normal.y; _tpl[i * 4 + 2] = p.normal.z; _tpl[i * 4 + 3] = p.constant; }
      P = _tpl;
    }
    const R = W.lodNear, rIn = R * R, rOut = (R + 3) * (R + 3), sh = W.shadows, cx = cam.x, cy = cam.y, cz = cam.z, fx = fw.x, fy = fw.y, fz = fw.z, ff = far + 1;
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i], K = t.K;
      if (!K) continue;
      const dx = t.x - cx, dz = t.z - cz, d2 = dx * dx + dz * dz, inR = d2 < (t.nr ? rOut : rIn);
      t.nr = inR; t.d2 = d2;
      const by = t.tipA ? t.y : t.y + t.bc, br = t.tipA ? t.bt : t.br;
      let vis = dx * fx + (by - cy) * fy + dz * fz - br < ff;
      if (vis && P) for (let j = 0; j < 24; j += 4) if (P[j] * t.x + P[j + 1] * by + P[j + 2] * t.z + P[j + 3] < -br) { vis = false; break; }
      const w0 = vis && inR, w1 = vis && !inR, w2 = sh && inR;
      if (w0 !== (t.sl[0] >= 0)) { if (w0) slotIn(K, 0, t); else slotOut(K, 0, t); }
      if (w1 !== (t.sl[1] >= 0)) { if (w1) slotIn(K, 1, t); else slotOut(K, 1, t); }
      if (w2 !== (t.sl[2] >= 0)) { if (w2) slotIn(K, 2, t); else slotOut(K, 2, t); }
    }
    for (let i = 0; i < treeKinds.length; i++) { nearFirst(treeKinds[i], 0); nearFirst(treeKinds[i], 1); slotSend(treeKinds[i]); }
    // the rocks likewise, in a mesh for each shape: those in view, and (with shadows) any near enough to cast one into it
    if (rockKinds.length) {
      const sr = 70 * 70;
      for (let i = 0; i < rocks.length; i++) {
        const k = rocks[i], dx = k.x - cx, dz = k.z - cz;
        let vis = dx * fx + (k.by - cy) * fy + dz * fz - k.br < ff;
        if (vis && P) for (let j = 0; j < 24; j += 4) if (P[j] * k.x + P[j + 1] * k.by + P[j + 2] * k.z + P[j + 3] < -k.br) { vis = false; break; }
        const w = vis || (sh && dx * dx + dz * dz < sr);
        if (w !== (k.sl[0] >= 0)) { if (w) slotIn(k.K, 0, k); else slotOut(k.K, 0, k); }
      }
      for (const K of rockKinds) slotSend(K);
    }
  }
  // k: 0 as it grew .. 1 burnt black (trunk, branches and what is left of the leaves)
  W.charTree = function (t, k) {
    if (!tintOf[t.i] || !t.K) return;
    t.charK = k; treeCol(t); treeSend(t);
    if (k > 0) charred.add(t); else charred.delete(t);
  };
  W.charBush = function (b, k) {
    const c = b.tint, f = 1 - 0.9 * k;
    if (!c || !b.ref) return;
    b.ref[0].setColorAt(b.ref[1], _tint.setRGB(c[0] * f, c[1] * f * (1 - 0.12 * k), c[2] * f)); b.ref[0].instanceColor.needsUpdate = true;
    b.charK = k;
    if (k > 0) charredB.add(b); else charredB.delete(b);
  };
  // a new match: everything grows back, and dries out
  W.clearBurn = function () {
    for (const t of Array.from(charred)) W.charTree(t, 0);
    for (const b of Array.from(charredB)) W.charBush(b, 0);
    for (let i = 0; i < 2; i++) { W.setBurn(i, 0, 0, 0, -1e4, 1, 0); W.setWet(i, 0, 0, 0, 0, -1e4, 0, 0, 0); }
  };
  // ------------------------------------------------------------------ trees a gale brings down (arena.js drives it)
  // A tree is tipped about its foot toward (ux, uz) by ang radians from upright, all three of its drawn copies (full,
  // simple, and the shadow stand-in). Once it is down its trunk stops being a trunk (nothing to climb, hide behind or
  // perch in) and lies along the ground as a row of low logs: step over the thin end, jump the thick one. A new match
  // stands them all up again.
  const felled = new Set(), _fm = new THREE.Matrix4(), _fq = new THREE.Quaternion(), _fq2 = new THREE.Quaternion(), _fe = new THREE.Euler(), _fv = new THREE.Vector3(), _fs = new THREE.Vector3(), _fa = new THREE.Vector3();
  W.tipTree = function (t, ux, uz, ang) {
    if (!t.K) return;
    t.tipA = ang; t.tipX = ux; t.tipZ = uz;
    treeMat(t); treeSend(t);
  };
  // the trunk goes (as it starts to fall: anyone in its branches drops with it)
  W.unroot = function (t) {
    if (t.col) { t.col.y0 = t.col.y1 = -1e4; t.col.kind = 'felled'; }
    if (t.plat) t.plat.y = -1e4;
    t.falling = true;
    csDirty();
  };
  // ... and it lands, lying toward (ux, uz)
  W.fellTree = function (t, ux, uz, ang) {
    W.unroot(t);
    W.tipTree(t, ux, uz, ang);
    if (t.down) return;
    t.down = true; t.fx = ux; t.fz = uz; t.fa = ang;
    felled.add(t);
    const len = t.h * 0.66, logs = t.logs = [];
    for (let d = 0.55; d < len; d += 0.8) {
      const k = d / len, r = t.r * (1.08 - 0.5 * k), x = t.x + ux * d, z = t.z + uz * d, g = W.h(x, z);
      logs.push(addCollider({ x, z, r, y0: g - 1, y1: g + Math.min(r * 1.8, 0.85), top: true, kind: 'log', ref: t }));
    }
  };
  W.isFelled = t => !!(t && (t.down || t.falling));
  W.standTrees = function () {
    for (const t of felled) {
      for (const c of t.logs || []) dropCollider(c);
      t.logs = null; t.down = false;
    }
    for (const t of trees) {
      if (!t.falling && !t.tipA) continue;
      t.falling = false;
      if (t.col) { t.col.y0 = t.y - 1; t.col.y1 = t.y + t.h * 0.8; t.col.kind = 'tree'; }
      if (t.plat) t.plat.y = t.perchY;
      W.tipTree(t, 1, 0, 0);
    }
    felled.clear();
    csDirty();
  };
  W.felledCount = () => felled.size;

  // ------------------------------------------------------------------ rock
  // Where the ground is rock (steep, or the high ground in the arena: groundColor's rule), its shader adds what a grid of
  // corners 2.5 m apart can't. Beds of stone, warped and tilted, of uneven thickness (about 1 to 5 m), each a slightly
  // different shade, with a seam under each that is bold in places and fades out along it in others; joints down
  // through the beds (the edges of a cell pattern on the ground plan, which on a steep face run up and down it), only
  // here and there; broad patches of warmer and greyer stone; dark streaks down the faces where water runs off; and
  // lichen on whatever faces up. The light catches the beds' rounded tops, the seams and the joints: the slope is bent
  // by how that relief changes from one pixel to the next (the surface gradient). Each part fades where a pixel takes in
  // too much ground for it (and where the fog has all but swallowed it), so nothing flickers in the distance, and the
  // seams and joints are never drawn thinner than a pixel, only fainter. On Fast only the beds' shades and seams
  // (uRockDet 1).
  const rockU = { uRockDet: { value: 2 } };
  W.rockDetail = (level) => { rockU.uRockDet.value = level; };
  // (a hash and a value noise without sines, which are slow to work out where there is no graphics card to do it)
  const ROCK_NOISE = [
    'float hkRH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
    'float hkRN(vec2 p) {',
    '  vec2 i = floor(p), f = fract(p);',
    '  f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hkRH(i), hkRH(i + vec2(1.0, 0.0)), f.x), mix(hkRH(i + vec2(0.0, 1.0)), hkRH(i + vec2(1.0, 1.0)), f.x), f.y);',
    '}'].join('\n');
  // the rock's broad drifts, which change over metres, worked out at the ground's corners and blended between them,
  // not at every pixel: how the beds are warped, the warm and grey patches, and two fields for where the seams come and go
  const ROCK_VERT = 'vRockV = vec4(2.6 * hkRN(wp.xz * 0.021) + 0.9 * hkRN(wp.xz * 0.093 + 4.1), hkRN(wp.xz * 0.047 + vec2(0.0, wp.y * 0.03)), ' +
    'hkRN(wp.xz * 0.11 + vec2(0.0, wp.y * 0.05)), hkRN(wp.xz * 0.11 + vec2(7.7, wp.y * 0.05 + 3.1)));';
  const ROCK_GLSL = [
    'uniform float uRockDet; varying vec3 vGroundN; varying vec4 vRockV;',
    ROCK_NOISE,
    // (a scatter of points, one in each unit square: how far the nearest two are, and which squares they are in)
    'vec2 hkCell(vec2 p, out vec2 id, out vec2 id2) {',
    '  vec2 i = floor(p), f = fract(p);',
    '  float d1 = 9.0, d2 = 9.0;',
    '  id = i; id2 = i;',
    '  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {',
    '    vec2 g = vec2(float(x), float(y)), q = i + g;',
    '    vec3 h3 = fract(vec3(q.xyx) * vec3(0.1031, 0.1030, 0.0973));',
    '    h3 += dot(h3, h3.yzx + 33.33);',
    '    vec2 r = g + 0.15 + 0.7 * fract((h3.xx + h3.yz) * h3.zy) - f;',
    '    float d = dot(r, r);',
    '    if (d < d1) { d2 = d1; id2 = id; d1 = d; id = q; } else if (d < d2) { d2 = d; id2 = q; }',
    '  }',
    '  return sqrt(vec2(d1, d2));',
    '}'].join('\n');
  const ROCK_FRAG = [
    // (how steep it is is kept for the leaves and the meadow, which don't lie on a cliff; and how far into the fog,
    // since rock that is all but fog by the time it is seen needn't be drawn in detail)
    '  float hkSteep = 1.0 - smoothstep(0.7, 0.87, normalize(vGroundN).y), hkFogK = 0.0;',
    '  #if defined(USE_FOG) && !defined(FOG_EXP2)',
    '    hkFogK = smoothstep(fogNear, fogFar, vFogDepth);',
    '  #endif',
    '  {',
    '    vec3 rn = normalize(vGroundN);',
    '    float rw = clamp(hkSteep + smoothstep(27.0, 37.0, vGroundY) * 0.85 * (1.0 - smoothstep(296.0, 312.0, length(vBurnP))), 0.0, 1.0);',
    '    if (rw > 0.01 && uRockDet > 0.5 && hkFogK < 0.95) {',
    '      vec3 rp = vec3(vBurnP.x, vGroundY, vBurnP.y), rdx = dFdx(rp), rdy = dFdy(rp);',
    '      float rpx = max(length(rdx), length(rdy));',
    '      float kFar = 1.0 - smoothstep(1.5, 4.0, rpx), kNear = 1.0 - smoothstep(0.5, 1.3, rpx);',
    // the beds: the height warped by two drifts across the ground plan (tilt and sag), then unevenly into beds
    '      float yw = vGroundY + vRockV.x;',
    '      float sy = yw / 2.2 + 0.18 * sin(yw * 1.13) + 0.07 * sin(yw * 2.71 + 1.3);',
    '      float bed = floor(sy), sf = fract(sy), bedT = hkRH(vec2(bed, 7.3)), fs = max(fwidth(sy), 1e-4);',
    // (each bed's shade, and broad patches: warmer where iron stains it, greyer elsewhere)
    '      float pat = vRockV.y;',
    '      vec3 rc = diffuseColor.rgb * mix(vec3(1.0), (0.86 + 0.26 * bedT) * mix(vec3(0.92, 0.97, 1.04), vec3(1.1, 0.98, 0.84), pat), kFar);',
    // the seam under each bed: bold in some beds, faint in others, and coming and going along it; a line along the edge,
    // its sides eased over a pixel, never thinner than a pixel but fainter instead (8 cm of height, in beds: how fast sy
    // climbs with the height there)
    // (each bed takes one of the two fields, or one of them turned over, so the seams of beds one above another come
    // and go in their own places)
    '      float sv = fract(bedT * 7.13), sn = sv < 0.5 ? vRockV.z : vRockV.w;',
    '      if (fract(sv * 2.0) < 0.5) sn = 1.0 - sn;',
    '      float seamK = (0.25 + 0.75 * hkRH(vec2(bed, 2.9))) * smoothstep(0.2, 0.55, sn);',
    '      float seamW = 0.08 * (0.4545 + 0.2034 * cos(yw * 1.13) + 0.1897 * cos(yw * 2.71 + 1.3)), hw = 0.5 * max(seamW, fs);',
    '      float seam = (1.0 - smoothstep(hw - 0.5 * fs, hw + 0.5 * fs, min(sf, 1.0 - sf))) * min(seamW / fs, 1.0) * seamK;',
    // (each bed's face: out from the seam, then leaning back to the next, so the relief has no jump at the seams. The
    // step out from the seam is never narrower than three pixels: narrower, and the change from one pixel to the next,
    // which bends the light, is caught in some pixels and missed in others, which dots the seams with dark specks. For
    // the same reason the beds stand out only while each is more than about eight pixels tall)
    '      float bedEnv = smoothstep(0.0, max(0.12, 3.0 * fs), sf) * (1.0 - smoothstep(0.4, 1.0, sf));',
    '      float relief = (0.05 + 0.1 * seamK) * bedEnv * (1.0 - smoothstep(0.06, 0.13, fs));',
    '      if (uRockDet > 1.5) {',
    // dark streaks down the faces (seen side on to x or to z, so the faces running either way get them)
    '        float sx = abs(rn.z), sz = abs(rn.x);',
    '        float stk = (hkRN(vec2(rp.x * 0.8, rp.y * 0.05)) * sx + hkRN(vec2(rp.z * 0.8 + 7.0, rp.y * 0.05)) * sz) / max(sx + sz, 0.1);',
    '        rc *= 1.0 - 0.25 * smoothstep(0.6, 0.85, stk) * (1.0 - abs(rn.y)) * kFar;',
    // moss and lichen on what faces up: dull green patches
    '        float lch = hkRN(vBurnP * 0.83 + bed) * smoothstep(0.45, 0.9, rn.y + 0.15 * bedT);',
    '        rc = mix(rc, vec3(0.16, 0.19, 0.11) * (0.85 + 0.3 * bedT), 0.5 * smoothstep(0.62, 0.75, lch) * kFar);',
    // the joints, and the blocks between them, where a pixel is small enough to show them: edges of a cell pattern on
    // the ground plan (shifted for each bed), only some of them (whether two cells have a joint between them is the same
    // seen from either: a hash of both), fading in and out along them
    '        float kJ = 1.0 - smoothstep(0.6, 1.0, rpx);',
    '        if (kJ > 0.0) {',
    '          vec2 cid, cid2; vec2 cd = hkCell(vBurnP / 4.3 + vec2(bedT * 7.31, bedT * 3.77), cid, cid2);',
    '          float jd = (cd.y - cd.x) * 0.5 * 4.3, bt = hkRH(cid + bed * 1.31);',
    // (the line's width in pixels from how much ground a pixel covers: jd itself dips to nothing on the line, so how
    // fast it changes there says nothing, and taking that broke the line into dots)
    '          vec2 jfw = fwidth(vBurnP);',
    '          float jw = 0.05, jf = max(jw, max(jfw.x, jfw.y) * 1.2);',
    '          float jk = step(0.45, hkRH(cid + cid2 + bed * 1.31)) * smoothstep(0.3, 0.6, hkRN(rp.xz * 0.37 + rp.y * 0.21 + bed));',
    '          float crack = (1.0 - smoothstep(0.0, jf, jd)) * min(jw / jf, 1.0) * jk * kJ;',
    '          rc *= mix(1.0, 0.94 + 0.12 * bt, kJ) * (1.0 - 0.35 * crack);',
    // (and each block stands out from the face by its own amount, back to the face at the joints and the seams. The
    // crack itself is only drawn dark, not cut into the relief: a groove a pixel or two wide is too narrow for a bump
    // worked out from one pixel to the next. Nor does the relief know which joints are drawn: which neighbour is the
    // second nearest jumps across lines near where three blocks meet, and anything in the relief that jumps breaks the
    // light up into dots along the jump.)
    '          relief += 0.07 * kJ * (bt - 0.5) * smoothstep(0.0, max(0.5, 3.0 * max(jfw.x, jfw.y)), jd) * bedEnv;',
    '        }',
    // the light: bend the slope by how the relief changes across the pixel (until a pixel takes in too much of it)
    '        if (kNear > 0.01) {',
    '          vec3 r1 = cross(rdy, rn), r2 = cross(rn, rdx);',
    '          float det = dot(rdx, r1);',
    '          if (abs(det) > 1e-9) {',
    '            vec3 sg = (dFdx(relief) * r1 + dFdy(relief) * r2) / det;',
    '            normal = normalize(normal - faceDirection * mat3(viewMatrix) * (sg * 1.5 * kNear * rw));',
    '          }',
    '        }',
    '      }',
    '      rc *= 1.0 - 0.5 * seam * kFar;',
    '      diffuseColor.rgb = mix(diffuseColor.rgb, rc, rw);',
    '    }',
    '  }'].join('\n');
  // ------------------------------------------------------------------ contact shade
  // Where a trunk, a stone or a bush stands on the ground, the ground round its foot sees less of the sky (and the litter
  // lies damp against it), so it is darker there; without that they look stood on the ground rather than in it. A small
  // one-byte picture of it, 64 m across round the camera (512 x 512, 12.5 cm a texel), is painted from the standing trees,
  // the stones and the bushes in it whenever the camera has gone 6 m from its middle, or a tree comes down or is stood up
  // again (about 0.4 ms in thick forest), and the ground's shader darkens by it out to 26 m from the camera, fading from
  // 20 m, so the picture's edge is never seen. Each foot gets a soft ring: darkest at the bark or the stone, falling off
  // as the square of the way out to about three trunk widths (for a stone, a little more than its own size; a bush's is
  // fainter). Not on Fast. (The things' own feet are darkened by the tree material's shader: see windy.)
  const CS_N = 512, CS_W = 64, CS_T = CS_W / CS_N;
  const csU = W.csU = { uCsT: { value: null }, uCs: { value: new THREE.Vector4(0, 0, 1 / CS_W, 0) } };
  let csB = null, csX = 1e9, csZ = 1e9, csOn = true;
  W.contactShade = function (on) { csOn = on; csX = 1e9; if (!on) csU.uCs.value.w = 0; };
  const csDirty = () => { csX = 1e9; };
  function csRing(x, z, r0, R, k) {
    const ox = csX - CS_W / 2, oz = csZ - CS_W / 2;
    const i0 = Math.max(0, Math.floor((x - R - ox) / CS_T)), i1 = Math.min(CS_N - 1, Math.ceil((x + R - ox) / CS_T));
    const j0 = Math.max(0, Math.floor((z - R - oz) / CS_T)), j1 = Math.min(CS_N - 1, Math.ceil((z + R - oz) / CS_T));
    const R2 = R * R, ir = 1 / (R - r0);
    for (let j = j0; j <= j1; j++) {
      const dz = oz + (j + 0.5) * CS_T - z, dz2 = dz * dz, row = j * CS_N;
      if (dz2 >= R2) continue;
      for (let i = i0; i <= i1; i++) {
        const dx = ox + (i + 0.5) * CS_T - x, d2 = dx * dx + dz2;
        if (d2 >= R2) continue;
        const d = Math.sqrt(d2), f = d <= r0 ? 1 : (R - d) * ir;
        csB[row + i] = csB[row + i] * (1 - k * f * f) + 0.5;     // (rounded: a Uint8Array keeps the whole part)
      }
    }
  }
  function csPaint(cx, cz) {
    csX = cx; csZ = cz;
    if (!csB) {
      csB = new Uint8Array(CS_N * CS_N);
      const t = csU.uCsT.value = new THREE.DataTexture(csB, CS_N, CS_N, THREE.RedFormat, THREE.UnsignedByteType);
      t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    }
    csB.fill(255);
    const m = CS_W / 2 + 3;
    for (const t of trees) {
      if (t.down || t.falling || Math.abs(t.x - cx) > m || Math.abs(t.z - cz) > m) continue;
      csRing(t.x, t.z, t.r * 0.9, t.r * 3.6 + 0.6, 0.6);
    }
    for (const k of rocks) {
      if (Math.abs(k.x - cx) > m || Math.abs(k.z - cz) > m) continue;
      csRing(k.x, k.z, k.s * 0.7, k.s * 1.75 + 0.45, 0.5);
    }
    for (const k of bushes) {
      if (Math.abs(k.x - cx) > m || Math.abs(k.z - cz) > m) continue;
      csRing(k.x, k.z, k.s * 0.6, k.s * 1.35 + 0.3, 0.35);
    }
    csU.uCsT.value.needsUpdate = true;
    csU.uCs.value.set(cx, cz, 1 / CS_W, 1);
  }
  const CS_FRAG = [
    '  if (uCs.w > 0.0) {',
    '    float csd = length(vBurnP - cameraPosition.xz);',
    '    if (csd < 26.0) diffuseColor.rgb *= mix(1.0, texture(uCsT, (vBurnP - uCs.xy) * uCs.z + 0.5).r, 1.0 - smoothstep(20.0, 26.0, csd));',
    '  }'].join('\n');
  // the ground: leaf litter under the trees; black where a fire has been, with embers still glowing in it for a while and
  // a bright line at the front
  function burnable(m) {
    m.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, burnU, litU, wetU, W.skyU, rockU, csU);
      sh.vertexShader = 'varying vec2 vBurnP; varying float vGroundY; varying vec3 vGroundN; varying vec4 vRockV;\n' + MD_VERT_PARS + '\n' + ROCK_NOISE + '\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n  { vec4 wp = modelMatrix * vec4(transformed, 1.0); vBurnP = wp.xz; vGroundY = wp.y; vGroundN = normalize(mat3(modelMatrix) * objectNormal); ' + ROCK_VERT + '\n' + MD_VERT + ' }');
      sh.fragmentShader = 'varying vec2 vBurnP; varying float vGroundY;\nuniform sampler2D uCsT; uniform vec4 uCs;\n' + W.BURN_GLSL + '\n' + LIT_GLSL + '\n' + W.WATER_GLSL + '\n' + WET_FNS + '\n' + ROCK_GLSL + '\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', [
        '#include <emissivemap_fragment>',
        // rock (see ROCK_GLSL), under the leaves
        ROCK_FRAG,
        // fallen leaves and needles under the trees (see litterPaint)
        LIT_FRAG,
        // where a flood has been (see W.setWet)
        WET_FRAG,
        // darker round the feet of trunks and stones (see csPaint)
        CS_FRAG,
        // wet ground at the ponds' edges: darker for a hand's breadth above the water (with a ragged top) and under it
        // (only the ponds' shores are this low; the rest of the ground skips it)
        '  if (vGroundY < ' + (W.WATER_Y + 0.4).toFixed(2) + ') {',
        '    float wetK = 1.0 - smoothstep(0.03, 0.3, vGroundY - ' + W.WATER_Y.toFixed(2) + ' + 0.05 * sin(vBurnP.x * 1.3 + sin(vBurnP.y * 0.9) * 2.0) + 0.04 * sin(vBurnP.y * 2.1 + vBurnP.x * 0.4));',
        '    diffuseColor.rgb *= 1.0 - 0.3 * wetK;',
        '  }',
        '  vec3 burnK = burnAt(vBurnP);',
        '  if (burnK.x > 0.002) {',
        '    vec2 bc = vBurnP * 4.0;',
        '    float bh = fract(sin(dot(floor(bc), vec2(12.9898, 78.233))) * 43758.5453);',
        '    float ash = 0.5 + 0.25 * sin(vBurnP.x * 0.7 + sin(vBurnP.y * 0.45) * 2.0) + 0.25 * sin(vBurnP.y * 0.9 + 1.3);',
        '    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.018, 0.017) + vec3(0.04, 0.037, 0.034) * ash, burnK.x * 0.95);',
        '    vec2 bo = vec2(fract(bh * 7.13), fract(bh * 13.71)) * 0.6 + 0.2;',
        '    float ember = step(0.86, bh) * smoothstep(0.2, 0.05, length(fract(bc) - bo)) * (0.5 + 0.5 * sin(uBurnT * 3.0 + bh * 50.0));',
        '    totalEmissiveRadiance += vec3(1.0, 0.2, 0.02) * (ember * burnK.y * 2.6 + burnK.z * 0.8);',
        '  }'].join('\n')).replace('#include <opaque_fragment>', WET_OUT);
    };
    m.customProgramCacheKey = () => 'burnable';
    return m;
  }

  const chunks = [];
  W.shadows = true;
  W.lodNear = 100;          // trees nearer than this are drawn in full; main.js sets it from the graphics setting
  W.build = function (scene) {
    const CH = 32, NC = (N - 1) / CH;
    litterSetup();
    const terrMat = burnable(new THREE.MeshLambertMaterial({ vertexColors: true, map: grainTexture() }));
    const terrMatFar = burnable(new THREE.MeshLambertMaterial({ vertexColors: true, map: terrMat.map, side: THREE.DoubleSide }));
    leafMat = windy(new THREE.MeshLambertMaterial({ vertexColors: true })); nearGeo.length = 0;
    const shadowMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const root = W.root = new THREE.Group();
    scene.add(root);
    HK.Flora.sheet();
    const geos = {
      oak: [oakGeo(false), oakGeo(true), shadeGeo('oak')], pine: [pineGeo(false), pineGeo(true), shadeGeo('pine')], birch: [birchGeo(false), birchGeo(true), shadeGeo('birch')]
    };
    const shades = { oak: shadeMat('oak'), pine: shadeMat('pine'), birch: shadeMat('birch') };
    const rockG = [rockGeo(1), rockGeo(2), rockGeo(3)];
    const bushG = bushGeo(false), bushIM = [], lite = { oak: oakGeo, pine: pineGeo, birch: birchGeo };
    nearGeo.push([bushG, null, () => bushGeo(true), bushIM]);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), tint = new THREE.Color();
    const rt = HK.rng(SEED + 40);
    trees.forEach(t => { const a = rt(), b = rt(), c = rt(); tintOf[t.i] = [0.8 + a * 0.5, 0.88 + b * 0.24, 0.72 + c * 0.4]; });
    // The trees: three meshes for each kind over the whole arena, the full shape, the simple far shape, and an unseen
    // stand-in that casts the full ones' shadows (shadeGeo, drawn into the shadow map by shadeMat; full shapes in the
    // shadow pass would double the work). Each draws only its first few places, and W.update (treeLod) moves every tree
    // into the places it should be drawn in each frame: full when it is near, simple when it is further, and not at all
    // when it is out of sight or lost in the fog. One draw call for each, where a mesh for each kind on each 80 m square
    // of ground came to eighty or more looking across the arena, and only the trees near enough and in view are full.
    for (const type of ['oak', 'pine', 'birch']) {
      const list = trees.filter(t => t.type === type);
      if (!list.length) continue;
      const g0 = geos[type][0]; g0.computeBoundingSphere();
      const bs = g0.boundingSphere, K = { m: [], l: [[], [], []], lo: [1e9, 1e9, 1e9], hi: [-1, -1, -1] };
      for (let lod = 0; lod < 3; lod++) {
        const im = new THREE.InstancedMesh(geos[type][lod], lod === 2 ? shadowMat : leafMat, list.length);
        if (lod === 2) im.customDepthMaterial = shades[type];
        else im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        if (im.instanceColor) im.instanceColor.setUsage(THREE.DynamicDrawUsage);
        im.count = 0; im.visible = false; im.frustumCulled = false;
        im.castShadow = lod === 2; im.matrixAutoUpdate = false;
        root.add(im); K.m.push(im);
      }
      for (const far of [false, true]) nearGeo.push([geos[type][far ? 1 : 0], null, () => lite[type](far, true), [K.m[far ? 1 : 0]]]);
      for (const t of list) {
        t.K = K; t.sl = [-1, -1, -1]; t.nr = false; t.mx = new Float32Array(16); t.cl = new Float32Array(3);
        // (the ball round it, for whether it is in view: how high its middle is over the foot, and how big it is, standing
        // and tipped over any way about its foot)
        t.bc = bs.center.y * t.s - 0.2; t.br = (bs.radius + Math.hypot(bs.center.x, bs.center.z)) * t.s; t.bt = (bs.radius + bs.center.length()) * t.s;
        treeMat(t); treeCol(t);
      }
      treeKinds.push(K);
    }
    // the rocks the same way, a mesh for each of their three shapes
    rockG.forEach((g0, v0) => {
      const list = rocks.filter(k => k.v === v0);
      if (!list.length) return;
      g0.computeBoundingSphere();
      const im = new THREE.InstancedMesh(g0, leafMat, list.length), rr = g0.boundingSphere.radius + g0.boundingSphere.center.length();
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.count = 0; im.visible = false; im.frustumCulled = false;
      im.castShadow = true; im.receiveShadow = true; im.matrixAutoUpdate = false;
      root.add(im);
      const K = { m: [im], l: [[]], lo: [1e9], hi: [-1] };
      rockKinds.push(K); nearGeo.push([g0, null, () => rockGeo(v0 + 1, true), [im]]);
      for (const k of list) {
        e.set(0, k.yaw, 0); q.setFromEuler(e); v.set(k.x, k.y + k.s * k.sy * 0.2, k.z); s.set(k.s, k.s * k.sy, k.s * 1.08);
        k.mx = m4.compose(v, q, s).toArray(new Float32Array(16)); k.sl = [-1]; k.K = K;
        k.by = v.y; k.br = rr * k.s * Math.max(1.08, k.sy);
      }
    });
    for (let cz = 0; cz < NC; cz++) for (let cx = 0; cx < NC; cx++) {
      const x0 = -HALF + cx * CH * CELL, z0 = -HALF + cz * CH * CELL, x1 = x0 + CH * CELL, z1 = z0 + CH * CELL;
      const ck = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, all: [] };
      // (a chunk out in the corners, all under the hills' ring, has no ground of its own)
      const tg = terrainChunk(cx, cz, CH);
      if (tg.index.count) {
        const tm = new THREE.Mesh(tg, terrMat);
        tm.receiveShadow = true; tm.matrixAutoUpdate = false;
        root.add(tm);
        const tf = new THREE.Mesh(terrainChunkFar(cx, cz, CH), terrMatFar);
        tf.matrixAutoUpdate = false; tf.visible = false;
        root.add(tf);
        // The ground is drawn after the other solid things (three.js otherwise draws its material first, as the oldest),
        // so the trees, rocks and people standing on it have already filled the depth buffer and the ground behind them
        // isn't shaded only to be covered; then the sky (sky.js). Everything flat on the ground (scorch marks, the shade
        // under people) is see-through and drawn after both, so the picture is the same.
        tm.renderOrder = tf.renderOrder = 1;
        ck.land = tm; ck.landFar = tf;
      }
      const inside = o => o.x >= x0 && o.x < x1 && o.z >= z0 && o.z < z1;
      const bl = bushes.filter(inside);
      if (bl.length) {
        const im = new THREE.InstancedMesh(bushG, leafMat, bl.length);
        bl.forEach((b, i) => {
          e.set(0, b.yaw, 0); q.setFromEuler(e); v.set(b.x, b.y + 0.34 * b.s, b.z); s.set(b.s, b.s, b.s);
          im.setMatrixAt(i, m4.compose(v, q, s));
          b.tint = [0.85 + rt() * 0.25, 0.88 + rt() * 0.2, 0.85 + rt() * 0.2]; b.ref = [im, i];
          im.setColorAt(i, tint.setRGB(b.tint[0], b.tint[1], b.tint[2]));
        });
        im.castShadow = false; im.matrixAutoUpdate = false;
        root.add(im); ck.all.push(im); ck.bush = im; bushIM.push(im);
      }
      chunks.push(ck);
    }
    // the hills round the arena (drawn with the ground, and like it after the other solid things), and their trees
    W.rimMeshes = [];      // (the ring's slices and the trees', for tests)
    // (each slice keeps the corners of a block it lies wholly inside: round the slice from a0 to a1 out from the middle,
    // r0 to r1 out and y0 to y1 up. Where all of that is past the far end of the fog, so is everything in it, and it
    // would come out the fog's colour pixel for pixel whatever it was drawn with; W.update then draws it plain.)
    rimFog = new THREE.MeshBasicMaterial();
    const hull = (a0, a1, r0, r1, y0, y1) => {
      const am = (a0 + a1) / 2, ro = r1 / Math.cos((a1 - a0) / 2), h = [];
      for (const [a, r] of [[a0, r0], [a1, r0], [a1, r1], [am, ro], [a0, r1]]) h.push(Math.sin(a) * r, y0, Math.cos(a) * r, Math.sin(a) * r, y1, Math.cos(a) * r);
      return h;
    };
    const yRange = g => { g.computeBoundingBox(); return [g.boundingBox.min.y - 1, g.boundingBox.max.y + 1]; };
    rimRing().forEach((g, sl, all) => {
      const m = new THREE.Mesh(g, terrMat), a0 = sl / all.length * Math.PI * 2, a1 = (sl + 1) / all.length * Math.PI * 2;
      m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = 1;
      m.userData.mat = terrMat; m.userData.hull = hull(a0, a1, W.RIM_IN - 1, RING.out[RING.out.length - 1] + 1, ...yRange(g));
      root.add(m); W.rimMeshes.push(m);
    });
    // (the trees up there never move or change, so each slice's are baked into one mesh: one draw call a slice, tinted
    // each its own way in their colours)
    {
      const ct = crestTrees(), SL = 10, per = [...Array(SL)].map(() => []), nm = new THREE.Matrix3(), pv = new THREE.Vector3();
      for (const t of ct) per[Math.floor(((Math.atan2(t.x, t.z) / (Math.PI * 2) + 1) % 1) * SL) % SL].push(t);
      per.forEach((list, sl) => {
        if (!list.length) return;
        let nv = 0, ni = 0;
        for (const t of list) { const g = geos[t.type][1]; nv += g.attributes.position.count; ni += g.index.count; }
        const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), C = new Float32Array(nv * 3), B = new Float32Array(nv), CU = new Float32Array(nv * 2), I = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni);
        let ov = 0, oi = 0;
        for (const t of list) {
          const g = geos[t.type][1], ga = g.attributes, gi = g.index.array, n = ga.position.count;
          e.set(0, t.yaw, 0); q.setFromEuler(e); v.set(t.x, t.y - 0.3, t.z); s.set(t.s, t.s, t.s); m4.compose(v, q, s); nm.getNormalMatrix(m4);
          tint.setRGB(0.84 + rt() * 0.24, 0.86 + rt() * 0.2, 0.82 + rt() * 0.2);
          for (let k = 0; k < n; k++) {
            const o = (ov + k) * 3;
            pv.fromBufferAttribute(ga.position, k).applyMatrix4(m4); P[o] = pv.x; P[o + 1] = pv.y; P[o + 2] = pv.z;
            pv.fromBufferAttribute(ga.normal, k).applyMatrix3(nm).normalize(); Nn[o] = pv.x; Nn[o + 1] = pv.y; Nn[o + 2] = pv.z;
            C[o] = ga.color.getX(k) * tint.r; C[o + 1] = ga.color.getY(k) * tint.g; C[o + 2] = ga.color.getZ(k) * tint.b;
            B[ov + k] = ga.bark.getX(k); CU[(ov + k) * 2] = ga.cuv.getX(k); CU[(ov + k) * 2 + 1] = ga.cuv.getY(k);
          }
          for (let k = 0; k < gi.length; k++) I[oi + k] = gi[k] + ov;
          ov += n; oi += gi.length;
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
        g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('bark', new THREE.BufferAttribute(B, 1)); g.setAttribute('cuv', new THREE.BufferAttribute(CU, 2));
        g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
        const m = new THREE.Mesh(g, leafMat);
        m.matrixAutoUpdate = false;
        // (the block round its trees: how far round either side of the slice's middle and how far out their corners go)
        const am = (sl + 0.5) / SL * Math.PI * 2;
        let d0 = 0, d1 = 0, r0 = Infinity, r1 = 0;
        for (let k = 0; k < nv; k++) {
          const x = P[k * 3], z = P[k * 3 + 2], r = Math.hypot(x, z), da = Math.atan2(Math.sin(Math.atan2(x, z) - am), Math.cos(Math.atan2(x, z) - am));
          d0 = Math.min(d0, da); d1 = Math.max(d1, da); r0 = Math.min(r0, r); r1 = Math.max(r1, r);
        }
        m.userData.mat = leafMat; m.userData.hull = hull(am + d0 - 0.002, am + d1 + 0.002, r0 - 1, r1 + 1, ...yRange(g));
        root.add(m); W.rimMeshes.push(m);
      });
      W.crestCount = ct.length;
    }
    // the stone ring in the middle: a dais with a standing stone and broken pillars, and twelve starting stones
    const parts = [], ch = W.CENTER_H;
    // (the shapes are stones.js's; the base under the paving is darker, so the joints show)
    const ST = HK.Stones, dais = ST.dais(6.25, ch + 0.5), dark = (fn, k) => (x, y, z, nx, ny, nz, o) => { fn(x, y, z, nx, ny, nz, o); o.multiplyScalar(k); };
    dais.forEach((g, i) => { const sh = 0.88 + 0.2 * HK.hash(i, 7, 3); parts.push(G.paint(g, dark(stonePaint(1 + i % 5), i === 0 ? 0.42 : sh))); });
    parts.push(G.paint(G.place(ST.menhir(1.8, 9.4, 1.3), 0, ch + 0.5 + 4.6, 0, 0.03, 0.5, -0.02), stonePaint(2)));
    W.pillars.forEach((p, i) => ST.column(p.h, i + 1).forEach(g => parts.push(G.paint(G.place(g, p.x, ch + 0.49, p.z, 0, i, 0), stonePaint(3 + i)))));
    marks.forEach((m, i) => parts.push(G.paint(G.place(ST.mark(i), m.x, m.y, m.z, 0, Math.PI / 2 - Math.atan2(m.x, m.z) + Math.PI, 0), stonePaint(10 + i))));
    for (const l of W.landmarks) {
      if (l.kind === 'spire') {
        parts.push(G.paint(G.place(ST.needle(16.4, 2.6, 0.85), l.x, l.y + 7.2, l.z, 0.03, 0.7, -0.04), stonePaint(21)));
        parts.push(G.paint(G.place(ST.rock(5), l.x + 2.4, l.y + 0.35, l.z + 1.1, 0, 1, 0, 1.6, 1.3, 1.4), stonePaint(22)));
      } else if (l.kind === 'arch') {
        const cx = Math.cos(l.yaw), sx = Math.sin(l.yaw);
        for (let sd = -1; sd <= 1; sd += 2) {
          // each leg four courses of rough blocks, each set down a little out of line with the last
          for (let j = 0; j < 4; j++) { const w = 1.24 - j * 0.045, k = HK.hash(j, sd + 5, 11) - 0.5, dp = j ? 0 : 1.2; parts.push(G.paint(G.place(ST.block(w, 1.38 + dp, w * 0.94, { b: 0.11, n: [2, 2, 2], rough: 0.045, chip: 0.8, seed: 30 + j * 3 + sd }), l.x + cx * 2.3 * sd + k * 0.06, l.y + 0.15 + j * 1.375 - dp / 2, l.z - sx * 2.3 * sd - k * 0.05, 0, l.yaw + k * 0.16, 0), dark(stonePaint(23 + sd + j), 0.92 + 0.16 * HK.hash(j, sd, 5)))); }
        }
        parts.push(G.paint(G.place(ST.block(6.5, 0.9, 1.3, { b: 0.12, n: [9, 2, 2], rough: 0.05, chip: 0.9, seed: 41 }), l.x, l.y + 5.56, l.z, 0, l.yaw, 0.02), stonePaint(25)));
        parts.push(G.paint(G.place(ST.block(1.5, 0.75, 1.05, { b: 0.1, rough: 0.04, chip: 0.9, seed: 43 }), l.x + sx * 2.6 + cx * 1.2, l.y + 0.3, l.z + cx * 2.6 - sx * 1.2, 0.2, l.yaw + 0.7, 0.1), stonePaint(26)));
      } else if (l.kind === 'stones') {
        l.list.forEach((q, i) => parts.push(G.paint(G.place(ST.slab(30 + i), q.x, W.WATER_Y - 0.02, q.z, 0, i, 0, 0.9, 0.3, 0.86), stonePaint(30 + i))));
      }
    }
    const cairn = new THREE.Mesh(withBark(parts, parts.map(() => -1)), leafMat);
    cairn.castShadow = true; cairn.receiveShadow = true; cairn.matrixAutoUpdate = false;
    root.add(cairn);
    // fallen logs at the caches
    if (caches.length) {
      const lg = logGeo();
      const im = new THREE.InstancedMesh(lg, leafMat, caches.length);
      caches.forEach((c, i) => { e.set(0, c.yaw, 0); q.setFromEuler(e); v.set(c.x, c.y + 0.22, c.z); s.set(1, 1, 1); im.setMatrixAt(i, m4.compose(v, q, s)); });
      im.castShadow = true; im.receiveShadow = true; im.matrixAutoUpdate = false;
      root.add(im); nearGeo.push([lg, null, () => logGeo(true), [im]]);
    }
    // water: one sheet at water level; the land hides it everywhere except the ponds
    const ripple = W.ripple = rippleTexture();
    const water = W.water = new THREE.Mesh(new THREE.PlaneGeometry(SIZE + 80, SIZE + 80), waterMaterial());
    water.rotation.x = -Math.PI / 2; water.position.y = W.WATER_Y; water.renderOrder = 2;
    root.add(water);
  };
  // Reflections in the ponds (Pretty, W.setReflections): before the scene is drawn (HK.Post.pre), it is drawn once more
  // at half size from under the water, as a mirror would show it (the camera reflected in the water's level, its near
  // plane tilted to lie on the water so nothing below it gets in), into W.refl.rt. The water then shows that, at its own
  // place in the mirrored picture nudged by the ripples, in place of the sky's colours (W.WATER_GLSL), so trees, hills,
  // clouds and contenders stand upside down in the ponds. Only while a pond is within 170 m and in view, and the eye is
  // above the water; the shadows are not worked out again for it.
  const refl = W.refl = { on: false, rt: null, cam: new THREE.PerspectiveCamera(), m: new THREE.Matrix4(), fr: new THREE.Frustum(), pm: new THREE.Matrix4(), sp: new THREE.Sphere(), v: new THREE.Vector3(), t: new THREE.Vector3(), up: new THREE.Vector3(), rot: new THREE.Matrix4(), pl: new THREE.Plane(), q: new THREE.Vector4(), c: new THREE.Vector4(), n: new THREE.Vector3(0, 1, 0), hide: [], vis: [] };
  W.reflU = { uRefl: { value: null }, uReflM: { value: refl.m }, uReflOn: { value: 0 } };
  W.setReflections = function (on) {
    refl.on = !!on; if (!on) { W.reflU.uReflOn.value = 0; if (refl.rt) { refl.rt.dispose(); refl.rt = null; } }
  };
  W.reflect = function (R, scene, camera, w, h) {
    const u = W.reflU; u.uReflOn.value = 0;
    if (!refl.on || !W.water) return;
    const Y = W.WATER_Y, cp = camera.position;
    if (cp.y < Y + 0.05) return;
    refl.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); refl.fr.setFromProjectionMatrix(refl.pm);
    let any = false;
    for (const p of ponds) { if (Math.hypot(p.x - cp.x, p.z - cp.z) - p.r > 170) continue; refl.sp.center.set(p.x, Y, p.z); refl.sp.radius = p.r; if (refl.fr.intersectsSphere(refl.sp)) { any = true; break; } }
    if (!any) return;
    const rw = Math.max(2, w >> 1), rh = Math.max(2, h >> 1);
    if (!refl.rt || refl.rt.width !== rw || refl.rt.height !== rh) {
      if (refl.rt) refl.rt.dispose();
      refl.rt = new THREE.WebGLRenderTarget(rw, rh, { type: THREE.HalfFloatType, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    }
    // the mirror camera (as three's Reflector works it out), for a level mirror at Y right under the eye
    const vc = refl.cam, n = refl.n, at = refl.t.set(cp.x, Y, cp.z);
    refl.rot.extractRotation(camera.matrixWorld);
    const look = refl.v.set(0, 0, -1).applyMatrix4(refl.rot).add(cp);
    vc.position.set(cp.x, 2 * Y - cp.y, cp.z);
    look.y = 2 * Y - look.y;
    vc.up.set(0, 1, 0).applyMatrix4(refl.rot); vc.up.y = -vc.up.y;
    vc.lookAt(look); vc.far = camera.far; vc.near = camera.near; vc.updateMatrixWorld(); vc.matrixWorldInverse.copy(vc.matrixWorld).invert();
    vc.projectionMatrix.copy(camera.projectionMatrix); vc.layers.mask = camera.layers.mask;
    refl.m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    // tilt the near plane onto the water (an oblique near plane), so what is under the water is left out
    refl.pl.setFromNormalAndCoplanarPoint(n, at).applyMatrix4(vc.matrixWorldInverse);
    const c = refl.c.set(refl.pl.normal.x, refl.pl.normal.y, refl.pl.normal.z, refl.pl.constant), e = vc.projectionMatrix.elements, q = refl.q;
    q.x = (Math.sign(c.x) + e[8]) / e[0]; q.y = (Math.sign(c.y) + e[9]) / e[5]; q.z = -1; q.w = (1 + e[10]) / e[14];
    c.multiplyScalar(2 / c.dot(q));
    e[2] = c.x; e[6] = c.y; e[10] = c.z + 1 - 0.003; e[14] = c.w;
    vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
    // (left out: the water itself, and the grass, flowers and ferns, which cost as much as the rest and hardly show)
    const hide = refl.hide; hide.length = 0; hide.push(W.water); if (HK.Cover && HK.Cover.meshes) hide.push(...HK.Cover.meshes());
    const vis = refl.vis; for (let i = 0; i < hide.length; i++) { vis[i] = hide[i].visible; hide[i].visible = false; }
    const su = R.shadowMap.autoUpdate, sn = R.shadowMap.needsUpdate; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false;
    R.setRenderTarget(refl.rt); R.clear(true, true, false); R.render(scene, vc);
    for (let i = 0; i < hide.length; i++) hide[i].visible = vis[i];
    R.shadowMap.autoUpdate = su; R.shadowMap.needsUpdate = sn;
    u.uRefl.value = refl.rt.texture; u.uReflOn.value = 1;
  };
  if (HK.Post) HK.Post.pre.push(W.reflect);
  // A small picture of the whole arena (north up) for the map: water, meadow, forest, high ground, the rim.
  W.mapImage = function (size) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(size, size), d = img.data;
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const x = -HALF + (i + 0.5) / size * SIZE, z = -HALF + (j + 0.5) / size * SIZE, h = W.h(x, z), f = W.forest(x, z), r = Math.hypot(x, z), o = (i + j * size) * 4;
      let R, Gc, B;
      if (h < 0) { R = 58; Gc = 122; B = 150; }
      else {
        const hill = clamp((h - 4) / 26, 0, 1);
        R = 118 - 50 * f + 40 * hill; Gc = 150 - 42 * f + 10 * hill; B = 84 - 34 * f + 30 * hill;
        const shade = clamp((W.h(x - 3, z - 3) - W.h(x + 3, z + 3)) * 0.06, -0.25, 0.25);   // light from the north-west
        R *= 1 + shade; Gc *= 1 + shade; B *= 1 + shade;
      }
      if (r > W.PLAY_R) { R = R * 0.45 + 40; Gc = Gc * 0.45 + 40; B = B * 0.45 + 44; }
      d[o] = R; d[o + 1] = Gc; d[o + 2] = B; d[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  };
  // swap whole chunks of trees to their simple far shapes (and hide the far ones in fog)
  let rimFog = null;
  const _fw = new THREE.Vector3();
  W.update = function (cam, far, t, camQ, camObj) {
    if (csOn && (Math.abs(cam.x - csX) > 6 || Math.abs(cam.z - csZ) > 6)) csPaint(Math.round(cam.x), Math.round(cam.z));
    if (W.ripple && t != null) { W.ripple.offset.x = t * 0.012; W.ripple.offset.y = t * 0.007; }
    // what the water reflects: the sky's colours, and the ground's for the far bank
    const S = HK.Sky;
    if (S && S.domeMat) { const su = S.domeMat.uniforms, k = W.skyU; k.uSkyTop.value.copy(su.top.value); k.uSkyHor.value.copy(su.hor.value); k.uSkyGnd.value.copy(S.hemi.groundColor).multiplyScalar(S.hemi.intensity); }
    if (t != null) W.skyU.uRip2.value.set(-t * 0.071, t * 0.043);
    // the gusts over the meadow (see MD_VERT): 4 m/s toward -x, -z (as the tufts sway), slowly changing as they go
    if (t != null) litU.uMdWind.value.set((t * 4 * 0.03) % 1, 0, (t * 0.003) % 1);
    if (S && S.sun) shadeU.uTsSun.value.copy(S.sun.position).sub(S.sun.target.position).normalize();
    if (t != null) { shadeU.uTsT.value = t % 1000; lookU.uLfT.value = t % 1000; }
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i], d = Math.hypot(c.x - cam.x, c.z - cam.z), vis = d < far + 70;
      const landFar = d > 175;
      if (c.land) { c.land.visible = !landFar; c.landFar.visible = landFar && vis; }
      if (c.bush) c.bush.visible = d < 190;
    }
    if (camQ) _fw.set(0, 0, -1).applyQuaternion(camQ); else _fw.set(0, 0, -1);
    treeLod(cam, far, _fw, camObj);
    // the hills' slices wholly past the far end of the fog (as the fog measures it: straight ahead of the camera, not
    // out from it) are drawn plain in its colour, which is how they would come out anyway (see W.build), and the
    // ring's with its coarser cliffs (see rimRing)
    if (camQ && rimFog) {
      for (const m of W.rimMeshes) {
        const h = m.userData.hull;
        let near = Infinity;
        for (let i = 0; i < h.length; i += 3) near = Math.min(near, (h[i] - cam.x) * _fw.x + (h[i + 1] - cam.y) * _fw.y + (h[i + 2] - cam.z) * _fw.z);
        const plain = near > far + 0.5, lod = m.geometry.userData.lod;
        m.material = plain ? rimFog : m.userData.mat;
        if (lod) m.geometry.setDrawRange(plain ? lod[0] : 0, lod[plain ? 1 : 0]);
      }
    }
  };
})();
