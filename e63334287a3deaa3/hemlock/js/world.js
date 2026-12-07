/*
 * Hemlock: the arena. One height function builds the land (the same in every browser), then trees, rocks, bushes,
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
    const e = smooth(293, 336, d);
    return h + e * e * 50;
  }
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
  // that is no more than a step above its feet.
  W.support = function (x, z, feetY) {
    let h = W.h(x, z);
    const i = cellIdx(x, z), cell = grid[i], pc = pgrid[i], step = HK.TUNING.STEP_UP;
    if (cell) for (let k = 0; k < cell.length; k++) {
      const c = cell[k];
      if (!c.top || c.y1 < h || feetY < c.y1 - step) continue;
      const dx = x - c.x, dz = z - c.z, rr = c.r * 0.96;
      if (dx * dx + dz * dz < rr * rr) h = c.y1;
    }
    if (pc) for (let k = 0; k < pc.length; k++) {
      const p = pc[k];
      if (p.y < h || feetY < p.y - 0.45) continue;
      const dx = x - p.x, dz = z - p.z;
      if (dx * dx + dz * dz < p.r * p.r) h = p.y;
    }
    return h;
  };
  // Distance along a line to the first solid thing (ground, trunk, rock, stone), or maxD. World.rayKind says what it hit.
  W.rayKind = ''; W.rayRef = null;
  W.ray = function (ox, oy, oz, dx, dy, dz, maxD, pad, step, noTrees) {
    pad = pad || 0; step = step || 0.3;
    W.rayKind = ''; W.rayRef = null;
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
        if (ex * ex + ez * ez < rr * rr) { W.rayKind = c.kind; W.rayRef = c; return Math.max(0, t - step * 0.5); }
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
    addCollider({ x: 0, z: 0, r: 1.05, y0: ch, y1: ch + 9.6, top: false, kind: 'stone' });
    W.pillars = [];
    const ph = [1.4, 3.3, 2.2, 0.9, 2.8];
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.5, x = Math.cos(a) * 4.9, z = Math.sin(a) * 4.9;
      W.pillars.push({ x, z, h: ph[i] });
      addCollider({ x, z, r: 0.52, y0: ch, y1: ch + 0.5 + ph[i], top: false, kind: 'stone' });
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
    if (spire) { spire.kind = 'spire'; spire.name = 'The Spire'; lm.push(spire); addCollider({ x: spire.x, z: spire.z, r: 2.3, y0: spire.y - 3, y1: spire.y + 15, top: false, kind: 'rock' }); }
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
      if (d < 47 || d > 322 || nearLandmark(x, z, 8.5)) continue;
      const f = W.forest(x, z);
      if (pick > f * 0.56 + 0.012) continue;
      const h = W.h(x, z);
      if (h < 0.75) continue;
      if (W.normal(x, z, n).y < 0.78) continue;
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
    cSand = col(0x9c8c62), cMud = col(0x4d5642), cRock = col(0x7e7b73), cBark = col(0x5a4332), cBarkPale = col(0xd9d6cc),
    cLeafD = col(0x2f5a26), cLeafL = col(0x5f9a3c), cPineD = col(0x1f4226), cPineL = col(0x3d6b38), cBirchD = col(0x6f9a3a), cBirchL = col(0xa8c452),
    cStone = col(0x8b877d), cStoneD = col(0x625f58), cMoss = col(0x55703a);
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
    out.lerp(cRock, clamp(smooth(0.87, 0.7, ny) + smooth(27, 37, h) * 0.85, 0, 1));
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
    'vec4 hkWater(vec3 body, vec3 glint, float depth, vec3 n, vec3 m, vec3 v, vec3 up, float dist) {',
    '  float d = max(depth - 0.04, 0.0), edge = smoothstep(0.0, 0.1, d);',
    '  vec3 nr = normalize(mix(m, n, 0.3 * (1.0 - smoothstep(10.0, 60.0, dist))));',
    '  float cv = clamp(dot(nr, v), 0.0, 1.0), ci = clamp(dot(up, v), 0.0, 1.0);',
    '  float cr = sqrt(1.0 - (1.0 - ci * ci) * 0.565), T = exp(-1.0 * d * (1.0 + 1.0 / cr));',
    '  float F = (0.02 + 0.98 * pow(1.0 - cv, 5.0)) * edge;',
    '  float ry = max(dot(reflect(-v, nr), up), 0.0);',
    '  vec3 sky = mix(mix(uSkyHor, uSkyTop, sqrt(ry)), uSkyGnd, 0.6 * (1.0 - smoothstep(0.0, 0.3, ry)));',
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
      Object.assign(sh.uniforms, u, W.skyU);
      sh.vertexShader = 'varying vec3 vWPos;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform sampler2D uDepth; uniform vec4 uDepthMap; varying vec3 vWPos;\n' + sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + W.WATER_GLSL)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + W.WATER_FINE)
        .replace('#include <opaque_fragment>', [
          'float wd = texture2D(uDepth, vWPos.xz * uDepthMap.xy + uDepthMap.zw).r * 4.0 - 1.0;',
          'vec3 wUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);',
          'gl_FragColor = hkWater(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, reflectedLight.directSpecular, wd, normal, nonPerturbedNormal, normalize(vViewPosition), wUp, length(vViewPosition));'].join('\n'));
    };
    m.customProgramCacheKey = () => 'hk-water';
    return m;
  }
  // The same chunk at half detail for the distance. Where it meets a full-detail neighbour the edges don't quite line up,
  // so a short skirt hangs down from its rim to cover the gap.
  function terrainChunkFar(cx, cz, CH) {
    const st = 2, n = CH / st + 1, P = [], Nn = [], Cc = [], U = [], idx = [];
    const push = (gi, gj, drop) => {
      const x = -HALF + gi * CELL, z = -HALF + gj * CELL, k = gi + gj * N;
      P.push(x, H[k] - drop, z); Nn.push(NRM[k * 3], NRM[k * 3 + 1], NRM[k * 3 + 2]);
      groundColor(x, z, H[k], NRM[k * 3 + 1], _c); Cc.push(_c.r, _c.g, _c.b); U.push(x / 7, z / 7);
      return P.length / 3 - 1;
    };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) push(cx * CH + i * st, cz * CH + j * st, 0);
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = i + j * n, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
    const edge = (list, flip) => {
      for (let k = 0; k < list.length - 1; k++) {
        const a = list[k], b = list[k + 1], a2 = push(a[0], a[1], 2.2), b2 = push(b[0], b[1], 2.2), ia = a[2], ib = b[2];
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
      pos[o] = x; pos[o + 1] = H[k]; pos[o + 2] = z;
      nor[o] = NRM[k * 3]; nor[o + 1] = NRM[k * 3 + 1]; nor[o + 2] = NRM[k * 3 + 2];
      groundColor(x, z, H[k], NRM[k * 3 + 1], _c);
      colr[o] = _c.r; colr[o + 1] = _c.g; colr[o + 2] = _c.b;
      uv[(i + j * n) * 2] = x / 7; uv[(i + j * n) * 2 + 1] = z / 7;
    }
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
      const a = i + j * n, b = a + 1, c = a + n, d = c + 1;
      idx.push(a, c, b, b, c, d);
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
    return g;
  }
  const bark = (base) => (x, y, z, nx, ny, nz, o) => { o.copy(base).multiplyScalar(0.78 + 0.3 * (HK.vnoise(y * 2.1, Math.atan2(z, x) * 2.4, 5) * 0.5 + 0.5)); };
  function branches(parts, y, n, len, r0, paintFn, tilt) {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + 0.4 + i * 0.13;
      const g = G.cyl(r0 * 0.6, r0, len, 5, true);
      G.place(g, 0, len / 2 + 0.1, 0);                         // base at the trunk
      G.place(g, 0, 0, 0, 0, 0, -(Math.PI / 2 - (tilt || 0.16)));   // lay it over, pointing along +X and slightly up
      G.place(g, 0, y, 0, 0, a, 0);
      parts.push(G.paint(g, paintFn));
    }
  }
  // the codes for each part, in order: the trunk's (n of them), 0 for the branches, then `leaves` for the rest (the crown)
  const codes = (p, trunk, n, leaves, from) => p.map((g, i) => i < n ? trunk : i >= from ? leaves : 0);
  function oakGeo(far) {
    const p = [], bk = bark(cBark), lf = leaf(cLeafD, cLeafL, 1);
    if (far) {
      p.push(G.paint(G.place(G.cyl(0.3, 0.46, 8, 4, true), 0, 4, 0), cBark));
      p.push(G.paint(G.place(G.ball(1, 0), 0, 9.8, 0, 0, 0, 0, 4.5, 3.5, 4.5), lf));
      return withBark(p, [0, 5]);
    }
    p.push(G.paint(G.place(G.cyl(0.3, 0.5, 7.8, 9, true), 0, 3.75, 0), bk));
    p.push(G.paint(G.place(G.cyl(0.13, 0.3, 3.6, 6, true), 0, 9.3, 0), bk));
    branches(p, 5.12, 5, 2.2, 0.15, bk);
    const from = p.length, blobs = [[0, 10.5, 0, 3.4], [2.2, 9.3, 0.6, 2.7], [-1.9, 9.5, 1.5, 2.8], [-0.6, 9.1, -2.3, 2.7], [1.2, 11.7, -0.8, 2.3]];
    blobs.forEach((b, i) => p.push(G.paint(G.place(G.lump(G.ball(1, 1), 0.2, 1.5, i * 3.7 + 1), b[0], b[1], b[2], 0, i, 0, b[3], b[3] * 0.8, b[3]), lf)));
    return withBark(p, codes(p, 1, 2, 5, from));
  }
  // a tier of a pine's branches: a cone whose rim is not a clean circle but a ring of drooping branch tips, the rim
  // between them drawn up and in
  function tier(r, h, n, notch) {
    const g = new THREE.ConeGeometry(r, h, n * 2, 1, true), pos = g.attributes.position;
    for (let x = 1; x < n * 2; x += 2) { const i = n * 2 + 1 + x; pos.setXYZ(i, pos.getX(i) * 0.8, pos.getY(i) + h * notch, pos.getZ(i) * 0.8); }
    return g;
  }
  function pineGeo(far) {
    const p = [], bk = bark(cBark);
    const lf = (x, y, z, nx, ny, nz, o) => { o.copy(cPineD).lerp(cPineL, clamp(0.35 + ny * 0.5 + HK.vnoise(x * 0.5, z * 0.5, 4) * 0.1, 0, 1)); };
    if (far) {
      p.push(G.paint(G.place(G.cyl(0.14, 0.36, 9, 4, true), 0, 4.5, 0), cBark));
      p.push(G.paint(G.place(tier(3, 7, 5, 0.14), 0, 8, 0), lf));
      p.push(G.paint(G.place(tier(2, 7, 5, 0.14), 0, 13.2, 0, 0, 0.6, 0), lf));
      return withBark(p, [0, 7, 7]);
    }
    p.push(G.paint(G.place(G.cyl(0.1, 0.4, 16.6, 8, true), 0, 8.2, 0), bk));
    branches(p, 6.2, 5, 1.7, 0.11, bk, 0.05);
    const from = p.length;
    for (let i = 0; i < 5; i++) {
      const rr = lerp(3.2, 1.15, i / 4), hh = 4.1, y0 = 6.7 + i * 2.35;
      p.push(G.paint(G.place(G.lump(tier(rr, hh, 9, 0.2), 0.07, 1.1, i), 0, y0 + hh / 2, 0, 0, i * 0.7, 0), lf));
    }
    return withBark(p, codes(p, 4, 1, 7, from));
  }
  function birchGeo(far) {
    const p = [], lf = leaf(cBirchD, cBirchL, 5);
    const bk = (x, y, z, nx, ny, nz, o) => { const f = HK.vnoise(y * 3.3, Math.atan2(z, x) * 1.5, 12); o.copy(cBarkPale).multiplyScalar(f > 0.45 ? 0.35 : 0.9 + f * 0.1); };
    if (far) {
      p.push(G.paint(G.place(G.cyl(0.14, 0.25, 7.5, 4, true), 0, 3.75, 0), cBarkPale));
      p.push(G.paint(G.place(G.ball(1, 0), 0, 8.6, 0, 0, 0, 0, 2.7, 3, 2.7), lf));
      return withBark(p, [0, 6]);
    }
    p.push(G.paint(G.place(G.cyl(0.12, 0.26, 9.4, 7, true), 0, 4.6, 0), (x, y, z, nx, ny, nz, o) => { o.copy(cBarkPale).multiplyScalar(0.93 + 0.05 * HK.vnoise(y * 0.8, Math.atan2(z, x), 12)); }));
    branches(p, 4.55, 4, 1.5, 0.09, bk, 0.3);
    const from = p.length, blobs = [[0, 9.3, 0, 2.3], [1.1, 8, 0.5, 1.9], [-1, 8.3, -0.7, 2]];
    blobs.forEach((b, i) => p.push(G.paint(G.place(G.lump(G.ball(1, 1), 0.2, 1.7, i * 5.1 + 9), b[0], b[1], b[2], 0, i, 0, b[3], b[3] * 0.95, b[3]), lf)));
    return withBark(p, codes(p, 2, 1, 6, from));
  }
  // the unseen stand-in that casts a near tree's shadow: a pine's far shape, and for an oak or a birch the far shape's
  // trunk with a round ball for the crown, the far shape's ellipsoid made a little bigger. shadeMat eats it back to a
  // leafy outline no further out than 0.9 of that ellipsoid; seen from any side, the lumpy ball's outline is never less
  // than 0.896 of its size, so at 1.016 times the ellipsoid its sides always lie outside the leaves.
  function shadeGeo(type) {
    if (type === 'pine') return pineGeo(true);
    const oak = type === 'oak', p = [], k = 1.016;
    p.push(G.paint(G.place(G.cyl(oak ? 0.3 : 0.14, oak ? 0.46 : 0.25, oak ? 8 : 7.5, 4, true), 0, oak ? 4 : 3.75, 0), cBark));
    p.push(G.paint(G.place(G.lump(G.ball(1, 1), 0.04, 1.4, oak ? 3 : 7), 0, oak ? 9.8 : 8.6, 0, 0, 0, 0, (oak ? 4.5 : 2.7) * k, (oak ? 3.5 : 3) * k, (oak ? 4.5 : 2.7) * k), cBark));
    return withBark(p, [0, oak ? 5 : 6]);
  }
  function rockGeo(seed) {
    const g = G.lump(G.ball(1, 1), 0.24, 1.25, seed);
    return withBark([G.paint(g, (x, y, z, nx, ny, nz, o) => {
      o.copy(cStoneD).lerp(cStone, clamp(0.5 + ny * 0.5 + HK.vnoise(x * 2, z * 2 + y, seed) * 0.3, 0, 1));
      o.lerp(cMoss, smooth(0.45, 0.95, ny) * 0.45);
    })]);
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
  const BARK_GLSL = ['uniform float uBarkOn;', 'varying float vBark;', 'varying vec3 vBarkP;',
    'float bkHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    // value noise that repeats every P across x, so a pattern can go all the way round a trunk without a seam
    'float bkNoise(vec2 p, float P) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  float x0 = mod(i.x, P), x1 = mod(i.x + 1.0, P);',
    '  return mix(mix(bkHash(vec2(x0, i.y)), bkHash(vec2(x1, i.y)), f.x), mix(bkHash(vec2(x0, i.y + 1.0)), bkHash(vec2(x1, i.y + 1.0)), f.x), f.y); }',
    'float barkTone(float kind, vec3 p, float dist) {',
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
    '    float t = (0.8 + 0.36 * smoothstep(0.0, 0.5, e)) * (0.86 + 0.26 * st) * (mix(0.9, 0.82, pine) + mix(0.2, 0.36, pine) * plate) * mix(1.0, 0.28, max(line, cut * 0.55)) * 1.12;',
    '    return mix(1.0, t, 1.0 - smoothstep(18.0, 48.0, dist));',
    '  }',
    // birch: thin dark dashes across the trunk, of any length, in rows that don't line up; dark patches; a dark rough foot
    '  float row = floor(y * 7.0), ly = fract(y * 7.0);',
    '  float qx = a * 12.0 + bkHash(vec2(row, 2.0)) * 12.0, cx = mod(floor(qx), 12.0), lx = fract(qx);',
    '  vec2 ci = vec2(cx, row);',
    '  float r = bkHash(ci + vec2(3.0, 0.0)), L = 0.12 + 0.32 * bkHash(ci + vec2(1.0, 8.0)), c0 = L + (1.0 - 2.0 * L) * bkHash(ci + vec2(6.0, 2.0));',
    '  float th = 0.05 + 0.06 * bkHash(ci + vec2(4.0, 9.0)), cy = 0.25 + 0.5 * bkHash(ci + vec2(9.0, 4.0));',
    '  float dash = step(0.42, r) * (1.0 - smoothstep(th * 0.55, th, abs(ly - cy))) * (1.0 - smoothstep(L - 0.05, L, abs(lx - c0)));',
    '  float pk = smoothstep(0.76, 0.81, bkNoise(vec2(a * 8.0, y * 2.4), 8.0));',
    '  float foot = (1.0 - smoothstep(0.25, 1.5, y + 0.6 * bkNoise(vec2(a * 9.0, 0.5), 9.0))) * (0.6 + 0.35 * bkNoise(vec2(a * 30.0, y * 5.0), 30.0));',
    '  float t = mix(1.06, 0.1, max(max(dash * (1.0 - smoothstep(10.0, 30.0, dist)), pk * 0.8), foot));',
    '  return mix(1.0, t, 1.0 - smoothstep(20.0, 52.0, dist));',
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
  W.treeDetail = function (on) { barkU.value = on ? 1 : 0; if (on && !leafU.value) leafU.value = leafCells(); };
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
  function windy(m) {
    m.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, galeU);
      sh.uniforms.uBarkOn = barkU; sh.uniforms.uLeafTex = leafU;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + BARK_GLSL + '\n' + LEAF_GLSL)
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          // (the slopes of things across the screen are taken here, outside any branch, where they are always right)
          'vec3 lfPx = dFdx(vBarkP), lfPy = dFdy(vBarkP), lfSx = dFdx(-vViewPosition), lfSy = dFdy(-vViewPosition), lfG = vec3(0.0);',
          'bool lfOn = vBark > 4.5;',
          'if (vBark > 0.5 && !lfOn && uBarkOn > 0.5) diffuseColor.rgb *= barkTone(vBark, vBarkP, length(vViewPosition));',
          'if (lfOn && uBarkOn > 0.5) diffuseColor.rgb *= lfTone(vBark, vBarkP, max(length(lfPx), length(lfPy)), lfG);'].join('\n'))
        // tilt the normal over each clump (bump mapping from the height's slope across the screen)
        .replace('#include <normal_fragment_maps>', [
          '#include <normal_fragment_maps>',
          'if (lfOn && uBarkOn > 0.5) {',
          '  vec3 lfR1 = cross(lfSy, normal), lfR2 = cross(normal, lfSx); float lfDet = dot(lfSx, lfR1);',
          '  normal = normalize(abs(lfDet) * normal - sign(lfDet) * (dot(lfG, lfPx) * lfR1 + dot(lfG, lfPy) * lfR2));',
          '}'].join('\n'))
        .replace('#include <lights_fragment_end>', [
          '#include <lights_fragment_end>',
          // (the sun's light through the leaves, strongest looking toward it; and the sky's, on the undersides)
          'if (lfOn) {',
          '  vec3 lfT = BRDF_Lambert(diffuseColor.rgb * vec3(1.2, 1.3, 0.55));',
          '  #if NUM_DIR_LIGHTS > 0',
          '    vec3 lfL = directionalLights[0].direction;',
          '    reflectedLight.directDiffuse += directionalLights[0].color * lfT * max(-dot(normal, lfL), 0.0) * (0.6 + 1.1 * pow(max(-dot(normalize(vViewPosition), lfL), 0.0), 4.0));',
          '  #endif',
          '  #if NUM_HEMI_LIGHTS > 0',
          '    reflectedLight.indirectDiffuse += hemisphereLights[0].skyColor * lfT * max(-dot(normal, hemisphereLights[0].direction), 0.0);',
          '  #endif',
          '}'].join('\n'));
      sh.vertexShader = W.GALE_GLSL + '\nattribute float bark;\nvarying float vBark;\nvarying vec3 vBarkP;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        'vBark = bark; vBarkP = abs(bark - 3.0) < 0.5 ? position.yxz : position;',
        '#ifdef USE_INSTANCING',
        '  if (bark > 4.5) { vBarkP *= length(instanceMatrix[0].xyz); vBarkP.xz += fract(instanceMatrix[3].xz * vec2(0.0731, 0.0617)) * 41.0; }',
        '#endif',
        GALE_BEND].join('\n'));
    };
    m.customProgramCacheKey = () => 'windy';
    return m;
  }
  W.setBurn = function (slot, x, z, r, front, ux, uz) { burnU.uBurnA.value[slot].set(x, z, r, front); burnU.uBurnD.value[slot].set(ux, uz); };
  const tintOf = {}, charred = new Set(), charredB = new Set(), _tint = new THREE.Color();
  // k: 0 as it grew .. 1 burnt black (trunk, branches and what is left of the leaves)
  W.charTree = function (t, k) {
    const c = tintOf[t.i], f = 1 - 0.88 * k;
    if (!c || !t.ref) return;
    for (let i = 0; i < t.ref.length; i += 2) { const im = t.ref[i]; im.setColorAt(t.ref[i + 1], _tint.setRGB(c[0] * f, c[1] * f * (1 - 0.12 * k), c[2] * f)); im.instanceColor.needsUpdate = true; }
    t.charK = k;
    if (k > 0) charred.add(t); else charred.delete(t);
  };
  W.charBush = function (b, k) {
    const c = b.tint, f = 1 - 0.9 * k;
    if (!c || !b.ref) return;
    b.ref[0].setColorAt(b.ref[1], _tint.setRGB(c[0] * f, c[1] * f * (1 - 0.12 * k), c[2] * f)); b.ref[0].instanceColor.needsUpdate = true;
    b.charK = k;
    if (k > 0) charredB.add(b); else charredB.delete(b);
  };
  // a new match: everything grows back
  W.clearBurn = function () {
    for (const t of Array.from(charred)) W.charTree(t, 0);
    for (const b of Array.from(charredB)) W.charBush(b, 0);
    for (let i = 0; i < 2; i++) W.setBurn(i, 0, 0, 0, -1e4, 1, 0);
  };
  // ------------------------------------------------------------------ trees a gale brings down (arena.js drives it)
  // A tree is tipped about its foot toward (ux, uz) by ang radians from upright, all three of its drawn copies (full,
  // simple, and the shadow stand-in). Once it is down its trunk stops being a trunk (nothing to climb, hide behind or
  // perch in) and lies along the ground as a row of low logs: step over the thin end, jump the thick one. A new match
  // stands them all up again.
  const felled = new Set(), _fm = new THREE.Matrix4(), _fq = new THREE.Quaternion(), _fq2 = new THREE.Quaternion(), _fe = new THREE.Euler(), _fv = new THREE.Vector3(), _fs = new THREE.Vector3(), _fa = new THREE.Vector3();
  W.tipTree = function (t, ux, uz, ang) {
    if (!t.mref) return;
    _fe.set(0, t.yaw, 0); _fq.setFromEuler(_fe);
    if (ang) { _fa.set(uz, 0, -ux).normalize(); _fq.premultiply(_fq2.setFromAxisAngle(_fa, ang)); }
    _fm.compose(_fv.set(t.x, t.y - 0.2, t.z), _fq, _fs.set(t.s, t.s, t.s));
    for (let i = 0; i < t.mref.length; i += 2) { const im = t.mref[i]; im.setMatrixAt(t.mref[i + 1], _fm); im.instanceMatrix.needsUpdate = true; }
    t.tipA = ang;
  };
  // the trunk goes (as it starts to fall: anyone in its branches drops with it)
  W.unroot = function (t) {
    if (t.col) { t.col.y0 = t.col.y1 = -1e4; t.col.kind = 'felled'; }
    if (t.plat) t.plat.y = -1e4;
    t.falling = true;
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
    for (let i = 0; i < t.mref.length; i += 2) t.mref[i].computeBoundingSphere();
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
      for (let i = 0; i < t.mref.length; i += 2) t.mref[i].computeBoundingSphere();
    }
    felled.clear();
  };
  W.felledCount = () => felled.size;

  // the ground: black where a fire has been, with embers still glowing in it for a while and a bright line at the front
  function burnable(m) {
    m.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, burnU);
      sh.vertexShader = 'varying vec2 vBurnP; varying float vGroundY;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n  { vec4 wp = modelMatrix * vec4(transformed, 1.0); vBurnP = wp.xz; vGroundY = wp.y; }');
      sh.fragmentShader = 'varying vec2 vBurnP; varying float vGroundY;\n' + W.BURN_GLSL + '\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', [
        '#include <emissivemap_fragment>',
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
        '  }'].join('\n'));
    };
    m.customProgramCacheKey = () => 'burnable';
    return m;
  }

  const chunks = [];
  W.shadows = true;
  W.lodNear = 100;          // trees nearer than this are drawn in full; main.js sets it from the graphics setting
  W.build = function (scene) {
    const CH = 32, NC = (N - 1) / CH;
    const terrMat = burnable(new THREE.MeshLambertMaterial({ vertexColors: true, map: grainTexture() }));
    const terrMatFar = burnable(new THREE.MeshLambertMaterial({ vertexColors: true, map: terrMat.map, side: THREE.DoubleSide }));
    const leafMat = windy(new THREE.MeshLambertMaterial({ vertexColors: true }));
    const shadowMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const root = W.root = new THREE.Group();
    scene.add(root);
    const geos = {
      oak: [oakGeo(false), oakGeo(true), shadeGeo('oak')], pine: [pineGeo(false), pineGeo(true), shadeGeo('pine')], birch: [birchGeo(false), birchGeo(true), shadeGeo('birch')]
    };
    const shades = { oak: shadeMat('oak'), pine: shadeMat('pine'), birch: shadeMat('birch') };
    const rockG = [rockGeo(1), rockGeo(2), rockGeo(3)];
    const bushG = withBark([G.paint(G.place(G.lump(G.ball(1, 1), 0.26, 1.7, 4), 0, 0, 0, 0, 0, 0, 1, 0.72, 1), leaf(col(0x2c4f24), col(0x58853a), 3))], [8]);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), tint = new THREE.Color();
    const rt = HK.rng(SEED + 40);
    trees.forEach(t => { tintOf[t.i] = [0.86 + rt() * 0.24, 0.88 + rt() * 0.2, 0.84 + rt() * 0.2]; t.ref = []; t.mref = []; });
    for (let cz = 0; cz < NC; cz++) for (let cx = 0; cx < NC; cx++) {
      const x0 = -HALF + cx * CH * CELL, z0 = -HALF + cz * CH * CELL, x1 = x0 + CH * CELL, z1 = z0 + CH * CELL;
      const ck = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, near: [], far: [], prox: [], all: [] };
      const tm = new THREE.Mesh(terrainChunk(cx, cz, CH), terrMat);
      tm.receiveShadow = true; tm.matrixAutoUpdate = false;
      root.add(tm);
      const tf = new THREE.Mesh(terrainChunkFar(cx, cz, CH), terrMatFar);
      tf.matrixAutoUpdate = false; tf.visible = false;
      root.add(tf);
      // The ground is drawn after the other solid things (three.js otherwise draws its material first, as the oldest),
      // so the trees, rocks and people standing on it have already filled the depth buffer and the ground behind them
      // isn't shaded only to be covered; then the sky (sky.js). Everything flat on the ground either writes depth
      // (blood) or is see-through and drawn after both, so the picture is the same.
      tm.renderOrder = tf.renderOrder = 1;
      ck.land = tm; ck.landFar = tf;
      const inside = o => o.x >= x0 && o.x < x1 && o.z >= z0 && o.z < z1;
      for (const type of ['oak', 'pine', 'birch']) {
        const list = trees.filter(t => t.type === type && inside(t));
        if (!list.length) continue;
        // three meshes per kind of tree: the full shape (near), the simple shape (far), and an unseen stand-in that casts
        // the near trees' shadows (shadeGeo, drawn into the shadow map by shadeMat; full shapes in the shadow pass would
        // double the work)
        for (let lod = 0; lod < 3; lod++) {
          const im = new THREE.InstancedMesh(geos[type][lod], lod === 2 ? shadowMat : leafMat, list.length);
          if (lod === 2) im.customDepthMaterial = shades[type];
          list.forEach((t, i) => {
            e.set(0, t.yaw, 0); q.setFromEuler(e); v.set(t.x, t.y - 0.2, t.z); s.set(t.s, t.s, t.s);
            im.setMatrixAt(i, m4.compose(v, q, s));
            const c = tintOf[t.i]; im.setColorAt(i, tint.setRGB(c[0], c[1], c[2]));
            if (lod < 2) t.ref.push(im, i);
            t.mref.push(im, i);
          });
          im.castShadow = lod === 2; im.matrixAutoUpdate = false;
          if (lod) im.visible = false;
          root.add(im); (lod === 2 ? ck.prox : lod ? ck.far : ck.near).push(im); ck.all.push(im);
        }
      }
      for (let vi = 0; vi < 1; vi++) {
        // one mesh of rocks per chunk (they differ by turn and squash, not by shape: fewer draw calls)
        const list = rocks.filter(inside);
        if (!list.length) continue;
        const im = new THREE.InstancedMesh(rockG[0], leafMat, list.length);
        list.forEach((k, i) => {
          e.set(0, k.yaw, 0); q.setFromEuler(e); v.set(k.x, k.y + k.s * k.sy * 0.2, k.z); s.set(k.s, k.s * k.sy, k.s * 1.08);
          im.setMatrixAt(i, m4.compose(v, q, s));
        });
        im.castShadow = true; im.receiveShadow = true; im.matrixAutoUpdate = false;
        root.add(im); ck.all.push(im);
      }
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
        root.add(im); ck.all.push(im); ck.bush = im;
      }
      chunks.push(ck);
    }
    // the stone ring in the middle: a dais with a standing stone and broken pillars, and twelve starting stones
    const parts = [], ch = W.CENTER_H;
    parts.push(G.paint(G.place(G.cyl(6.2, 6.75, 0.7, 30), 0, ch + 0.15, 0), stonePaint(1)));
    parts.push(G.paint(G.place(G.box(1.75, 9.3, 1.25), 0, ch + 0.5 + 4.55, 0, 0.03, 0.5, -0.02), stonePaint(2)));
    W.pillars.forEach((p, i) => parts.push(G.paint(G.place(G.cyl(0.4, 0.5, p.h + 0.3, 9), p.x, ch + 0.35 + p.h / 2, p.z, 0, i, 0), stonePaint(3 + i))));
    marks.forEach((m, i) => parts.push(G.paint(G.place(G.cyl(0.85, 0.98, 0.3, 16), m.x, m.y - 0.07, m.z), stonePaint(10 + i))));
    for (const l of W.landmarks) {
      if (l.kind === 'spire') {
        parts.push(G.paint(G.place(G.lump(G.cyl(0.8, 2.5, 16, 10), 0.2, 0.45, 3), l.x, l.y + 7.2, l.z, 0.03, 0.7, -0.04), stonePaint(21)));
        parts.push(G.paint(G.place(G.lump(G.ball(1, 1), 0.25, 1.1, 5), l.x + 2.4, l.y + 0.5, l.z + 1.1, 0, 1, 0, 1.6, 1.1, 1.4), stonePaint(22)));
      } else if (l.kind === 'arch') {
        const cx = Math.cos(l.yaw), sx = Math.sin(l.yaw);
        for (let sd = -1; sd <= 1; sd += 2) parts.push(G.paint(G.place(G.lump(G.cyl(0.58, 0.7, 5.4, 9), 0.08, 0.9, 6 + sd), l.x + cx * 2.3 * sd, l.y + 2.5, l.z - sx * 2.3 * sd), stonePaint(23 + sd)));
        parts.push(G.paint(G.place(G.box(6.4, 0.85, 1.25), l.x, l.y + 5.5, l.z, 0, l.yaw, 0.02), stonePaint(25)));
        parts.push(G.paint(G.place(G.box(1.5, 0.7, 1.0), l.x + sx * 2.6 + cx * 1.2, l.y + 0.3, l.z + cx * 2.6 - sx * 1.2, 0.2, l.yaw + 0.7, 0.1), stonePaint(26)));
      } else if (l.kind === 'stones') {
        l.list.forEach((q, i) => parts.push(G.paint(G.place(G.lump(G.ball(1, 1), 0.16, 1.2, 30 + i), q.x, W.WATER_Y - 0.02, q.z, 0, i, 0, 0.95, 0.3, 0.9), stonePaint(30 + i))));
      }
    }
    const cairn = new THREE.Mesh(withBark(parts), leafMat);
    cairn.castShadow = true; cairn.receiveShadow = true; cairn.matrixAutoUpdate = false;
    root.add(cairn);
    // fallen logs at the caches
    if (caches.length) {
      const lg = withBark([G.paint(G.place(G.cyl(0.27, 0.33, 3.7, 9), 0, 0, 0, 0, 0, Math.PI / 2), (x, y, z, nx, ny, nz, o) => {
        if (Math.abs(nx) > 0.9) o.copy(col(0xb59a6a)); else bark(cBark)(x, y, z, nx, ny, nz, o);
      })], [3]);
      { const bk = lg.attributes.bark.array, nr = lg.attributes.normal.array; for (let i = 0; i < bk.length; i++) if (Math.abs(nr[i * 3]) > 0.9) bk[i] = 0; }
      const im = new THREE.InstancedMesh(lg, leafMat, caches.length);
      caches.forEach((c, i) => { e.set(0, c.yaw, 0); q.setFromEuler(e); v.set(c.x, c.y + 0.22, c.z); s.set(1, 1, 1); im.setMatrixAt(i, m4.compose(v, q, s)); });
      im.castShadow = true; im.receiveShadow = true; im.matrixAutoUpdate = false;
      root.add(im);
    }
    // water: one sheet at water level; the land hides it everywhere except the ponds
    const ripple = W.ripple = rippleTexture();
    const water = W.water = new THREE.Mesh(new THREE.PlaneGeometry(SIZE + 80, SIZE + 80), waterMaterial());
    water.rotation.x = -Math.PI / 2; water.position.y = W.WATER_Y; water.renderOrder = 2;
    root.add(water);
  };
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
  W.update = function (cam, far, t) {
    if (W.ripple && t != null) { W.ripple.offset.x = t * 0.012; W.ripple.offset.y = t * 0.007; }
    // what the water reflects: the sky's colours, and the ground's for the far bank
    const S = HK.Sky;
    if (S && S.domeMat) { const su = S.domeMat.uniforms, k = W.skyU; k.uSkyTop.value.copy(su.top.value); k.uSkyHor.value.copy(su.hor.value); k.uSkyGnd.value.copy(S.hemi.groundColor).multiplyScalar(S.hemi.intensity); }
    if (t != null) W.skyU.uRip2.value.set(-t * 0.071, t * 0.043);
    if (S && S.sun) shadeU.uTsSun.value.copy(S.sun.position).sub(S.sun.target.position).normalize();
    if (t != null) shadeU.uTsT.value = t % 1000;
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i], d = Math.hypot(c.x - cam.x, c.z - cam.z), near = d < W.lodNear, vis = d < far + 70;
      const landFar = d > 175;
      c.land.visible = !landFar; c.landFar.visible = landFar && vis;
      for (let k = 0; k < c.near.length; k++) c.near[k].visible = near;
      for (let k = 0; k < c.far.length; k++) c.far[k].visible = !near && vis;
      for (let k = 0; k < c.prox.length; k++) c.prox[k].visible = near && W.shadows && d < 150;
      if (c.bush) c.bush.visible = d < 190;
    }
  };
})();
