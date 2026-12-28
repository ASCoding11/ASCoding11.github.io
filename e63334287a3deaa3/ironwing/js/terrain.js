/* WWII: Ironwing islands. An island is a height field: a shape function (by type: 'isle' the rounded tropical island,
   'atoll' a ring of reef and sand round a lagoon, 'volcano' a cone with a crater, 'range' ridged mountains that a
   fjord can be cut through) evaluated ONCE into a grid when the mission loads. Everything then reads that grid:
   W.landAt (crashes, bombs, where a structure stands), the drawn mesh, the textures baked from it (normals, what
   grows where, the shade in its folds, the shadow its own hills cast under this mission's sun) and the sea's depth
   round its shore. So what you hit is what you see, and a height costs one lookup instead of layers of noise.
   A spec: { x, z, r (m), h (m), seed, type, flats: [{ x, z, hx, hz, rot, y, blend }] (levelled ground: airfields),
   fjord: { pts: [[x, z], ...], w, floor } (a channel cut through, below sea level so the sea fills it),
   sand / grass / jungle / rock (colours), snow (m: the snow line; an island with one grows no palms),
   palms: false for none anyway, veg: false for bare rock }. */
(function () {
  'use strict';
  const W = IW.world, T = IW.terrain = {}, lin = IW.lin, V3 = THREE.Vector3;
  W.islands = []; W.vegChunks = [];
  W.landAt = function (x, z) {   // terrain height (can be below 0 under the sea), -50 where there is no island
    let h = -50; for (const I of W.islands) { const v = I.height(x, z); if (v > h) h = v; }
    return h;
  };
  W.groundAt = (x, z) => Math.max(W.landAt(x, z), W.waveAt(x, z));
  T.reset = function () { W.islands = []; W.vegChunks = []; IW.ocean.clearIslands(); if (stand) { stand.cache.clear(); stand.key = ''; stand.mesh.visible = false; } };

  // ---------------------------------------------------------------- shapes
  const fbm = IW.fbm, sstep = IW.sstep, lerp = IW.lerp, clamp = IW.clamp;
  // ridged noise: sharp crests where plain noise crosses its middle (0..1), each finer layer weighted by the one above
  // it, so ridges carry detail and valleys stay smooth (the look of ground cut by water)
  function ridged(x, z, s, oct) { let t = 0, a = 0.5, w = 1, n = 0; for (let o = 0; o < oct; o++) { let v = 1 - Math.abs(IW.noise(x, z, s + o * 29) * 2 - 1); v *= v * w; w = clamp(v * 1.7, 0, 1); t += v * a; n += a; a *= 0.5; x *= 2.03; z *= 2.03; } return t / n; }
  function flatten(spec, x, z, h) {
    for (const f of (spec.flats || [])) {
      const c = Math.cos(f.rot || 0), s = Math.sin(f.rot || 0), lx = (x - f.x) * c - (z - f.z) * s, lz = (x - f.x) * s + (z - f.z) * c;
      const k = 1 - sstep(0, f.blend || 60, Math.max(Math.abs(lx) - f.hx, Math.abs(lz) - f.hz, 0));
      if (k > 0) h = lerp(h, f.y, k);
    }
    return h;
  }
  // is a spot on an airfield's cleared ground: the flat itself and a margin, or the lanes off both ends of its long side (the approaches)
  const cleared = (spec, x, z) => (spec.flats || []).some(f => { const c = Math.cos(f.rot || 0), s = Math.sin(f.rot || 0), lx = Math.abs((x - f.x) * c - (z - f.z) * s), lz = Math.abs((x - f.x) * s + (z - f.z) * c);
    return (lx < f.hx + 45 && lz < f.hz + 45) || (f.hz > f.hx ? lx < 120 && lz < f.hz + 700 : lz < 120 && lx < f.hx + 700); });
  const flatAt = (spec, x, z, pad) => (spec.flats || []).reduce((m, f) => { const c = Math.cos(f.rot || 0), s = Math.sin(f.rot || 0), lx = (x - f.x) * c - (z - f.z) * s, lz = (x - f.x) * s + (z - f.z) * c; return Math.max(m, 1 - sstep(0, pad, Math.max(Math.abs(lx) - f.hx, Math.abs(lz) - f.hz, 0))); }, 0);
  function segDist(px, pz, pts) { let best = 1e9; for (let i = 0; i < pts.length - 1; i++) { const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0] - ax, bz = pts[i + 1][1] - az, t = clamp(((px - ax) * bx + (pz - az) * bz) / (bx * bx + bz * bz), 0, 1), d = Math.hypot(px - ax - bx * t, pz - az - bz * t); if (d < best) best = d; } return best; }
  const SHAPES = {
    // the rounded tropical island: a beach all round, hills that sharpen into ridges toward the middle
    isle(spec) {
      const { x: X, z: Z, r, h: H, seed } = spec;
      return (x, z) => {
        const dx = x - X, dz = z - Z, d = Math.hypot(dx, dz), warp = 0.72 + 0.55 * fbm(dx / r * 1.6 + 7, dz / r * 1.6, seed, 3);
        const e = 1 - d / (r * warp); let h;
        if (e > 0) {
          const hills = 0.5 + 0.62 * fbm(x / 420, z / 420, seed + 3, 4), rd = ridged(x / 520 + 3, z / 520, seed + 11, 4);
          h = Math.pow(e, 1.25) * H * (hills * 0.78 + rd * 0.75 * sstep(0.12, 0.6, e));
          h += (fbm(x / 64, z / 64, seed + 17, 3) - 0.5) * 9 * sstep(5, 40, h);
          h += (5 + 9 * fbm(x / 260 + 9, z / 260, seed + 23, 2)) * sstep(0.015, 0.075, e);      // the land steps up behind a narrow beach
        } else h = e * 160;
        return h + e * 18 - 6;
      };
    },
    // a ring of reef round a lagoon: low sand islets where the ring rises, shallow turquoise inside, a steep drop outside
    atoll(spec) {
      const { x: X, z: Z, r, h: H, seed } = spec;
      return (x, z) => {
        const dx = x - X, dz = z - Z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx), ring = r * (0.66 + 0.1 * fbm(Math.cos(a) * 1.3 + 5, Math.sin(a) * 1.3, seed, 3));
        const w = r * (0.13 + 0.2 * fbm(Math.cos(a) * 2.1, Math.sin(a) * 2.1 + 9, seed + 5, 3)), k = Math.abs(d - ring) / w;      // the ring is wide in places, a thread in others
        const land = sstep(0.42, 0.62, fbm(Math.cos(a) * 2.6 + 2, Math.sin(a) * 2.6, seed + 9, 2));                      // and breaks the surface only along parts of it
        let h = d < ring ? -5 - 5 * fbm(x / 300, z / 300, seed + 13, 3) : -6 - (d - ring) * 0.2;                              // lagoon floor; the open sea side falls away
        const top = (H * (0.35 + 0.65 * fbm(x / 240, z / 240, seed + 21, 3)) * land + 1.5 * land - 2.2 * (1 - land));
        h = lerp(top, h, sstep(0.25, 1, k));
        return h;
      };
    },
    // a volcano: a cone cut by gullies, a crater in its top
    volcano(spec) {
      const { x: X, z: Z, r, h: H, seed } = spec;
      return (x, z) => {
        const dx = x - X, dz = z - Z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx), warp = 0.8 + 0.4 * fbm(dx / r * 1.4 + 3, dz / r * 1.4, seed, 3), e = 1 - d / (r * warp); let h;
        if (e > 0) {
          const gully = ridged(Math.cos(a) * 3.2 + 11, Math.sin(a) * 3.2 + d / r * 1.2, seed + 7, 3);
          h = H * Math.pow(e, 1.7) * (0.8 + 0.4 * gully) + H * 0.12 * e * fbm(x / 300, z / 300, seed + 3, 4);
          const cr = r * 0.11; if (d < cr * 2) h -= H * 0.3 * (1 - sstep(cr * 0.5, cr * 2, d));
        } else h = e * 180;
        return h + e * 20 - 6;
      };
    },
    // ridged mountains rising straight from the sea
    range(spec) {
      const { x: X, z: Z, r, h: H, seed } = spec, ax = spec.stretch || 1, rot = spec.rot || 0, c = Math.cos(rot), s = Math.sin(rot);
      return (x, z) => {
        const dx0 = x - X, dz0 = z - Z, dx = (dx0 * c - dz0 * s) / ax, dz = dx0 * s + dz0 * c, d = Math.hypot(dx, dz), warp = 0.75 + 0.5 * fbm(dx0 / r * 1.5 + 7, dz0 / r * 1.5, seed, 3), e = 1 - d / (r * warp); let h;
        if (e > 0) {
          const rd = ridged(x / 900 + 5, z / 900, seed + 11, 5), big = fbm(x / 1500, z / 1500, seed + 3, 3);
          h = H * Math.pow(sstep(0, 0.5, e), 0.8) * (0.2 + 0.95 * rd * (0.45 + 0.75 * big)) + (fbm(x / 90, z / 90, seed + 17, 3) - 0.5) * 22 * sstep(0.05, 0.3, e);
        } else h = e * 220;
        return h + e * 30 - 8;
      };
    }
  };
  function shape(spec) {
    const base = (SHAPES[spec.type] || SHAPES.isle)(spec), fj = spec.fjord;
    return (x, z) => {
      let h = base(x, z);
      if (fj) {      // a channel with steep sides: the floor near its middle, the land's own height beyond its banks
        const d = segDist(x, z, fj.pts), w = fj.w * (0.8 + 0.4 * fbm(x / 500, z / 500, spec.seed + 41, 2));
        if (d < w * 1.6) h = Math.min(h, lerp(fj.floor - 4 * (1 - d / (w * 1.6)), h, Math.pow(sstep(w * 0.42, w * 1.6, d), 1.6)));
      }
      return flatten(spec, x, z, h);
    };
  }

  // ---------------------------------------------------------------- an island
  W.addIsland = function (spec) {
    const q = W.Q, r = spec.r, size = r * (spec.size || 2.5), N = q.field, x0 = spec.x - size / 2, z0 = spec.z - size / 2, cell = size / (N - 1);
    const fn = shape(spec), H = new Float32Array(N * N); let hmax = -1e9;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = fn(x0 + i * cell, z0 + j * cell); H[j * N + i] = h; if (h > hmax) hmax = h; }
    const I = { x: spec.x, z: spec.z, r, size, N, H, x0, z0, cell, hmax, spec };
    I.height = function (x, z) {
      const u = (x - x0) / cell, v = (z - z0) / cell; if (u < 0 || v < 0 || u >= N - 1 || v >= N - 1) return -50;
      const i = u | 0, j = v | 0, fx = u - i, fy = v - j, o = j * N + i, a = H[o], b = H[o + 1], c = H[o + N], d = H[o + N + 1];
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    };
    I.slope = function (x, z, e) { e = e || cell; return Math.hypot(I.height(x + e, z) - I.height(x - e, z), I.height(x, z + e) - I.height(x, z - e)) / (2 * e); };
    I.cover = cover(I);
    W.islands.push(I);
    IW.ocean.setIsland(W.islands.length - 1, spec.x, spec.z, size, I.height);
    T.bake(I); T.build(I);
    if (spec.veg !== false) vegetate(I);
    return I;
  };

  // ---------------------------------------------------------------- what covers the ground
  /* cover(x, z) -> [sand, grass, forest, rock] (shares that sum to 1 at most; what is left over is bare earth: the
     cleared ground of an airfield). One rule for the textures and for where trees are planted. */
  function cover(I) {
    const spec = I.spec, type = spec.type || 'isle', seed = spec.seed || 1, out = [0, 0, 0, 0];
    const wood = spec.forest == null ? (type === 'isle' ? 0.52 : type === 'volcano' ? 0.4 : type === 'atoll' ? 0.3 : 0.22) : spec.forest;
    const tree = spec.tree == null ? (type === 'range' ? 260 : type === 'volcano' ? I.hmax * 0.5 : 1e9) : spec.tree;      // the height trees stop at
    return function (x, z) {
      const h = I.height(x, z), sl = I.slope(x, z, I.cell), n1 = IW.noise(x / 55, z / 55, seed + 4), n2 = fbm(x / 230, z / 230, seed + 51, 3), fl = flatAt(spec, x, z, 130);
      const beach = 1 - sstep(1.6 + n1 * 1.6, 3.6 + n1 * 2.6, h);
      let rock = sstep(0.5, 0.85, sl + (n1 - 0.5) * 0.25); if (h > tree) rock = Math.max(rock, sstep(tree, tree * 1.35 + 40, h + (n2 - 0.5) * 120));
      if (type === 'volcano') rock = Math.max(rock, sstep(I.hmax * 0.45, I.hmax * 0.8, h + (n2 - 0.5) * 60));
      rock *= 1 - beach * 0.7;
      let forest = sstep(1 - wood - 0.12, 1 - wood + 0.12, n2 * 0.75 + n1 * 0.25 + 0.12) * sstep(4, 9, h) * (1 - sstep(tree * 0.75, tree, h)) * (1 - sstep(0.45, 0.75, sl));
      let sand = beach, grass = 1;
      const land = 1 - sand; rock = Math.min(rock, 1) * land; forest *= land * (1 - rock); grass = Math.max(0, land - rock - forest);
      if (cleared(spec, x, z)) { grass += forest * 0.85; forest *= 0.15; }      // the approaches are kept cut
      const clear = 1 - sstep(0, 0.75, fl), fk = sstep(0.55, 1, fl); out[0] = sand * (1 - fk * 0.6); out[1] = (grass + rock * (1 - clear)) * (1 - fk * 0.55); out[2] = forest * clear; out[3] = rock * clear;
      return out;
    };
  }

  // ---------------------------------------------------------------- the island's own textures
  /* Two small pictures of the whole island, worked out once from its height field (T.bake):
       macro  r g the ground's normal (x, z), b how open to the sky a spot is (the shade in folds and gullies),
              a the shadow the island's own hills cast under this mission's sun (soft-edged)
       splat  what covers the ground: r sand, g grass, b forest, a rock
     and two tiling detail pictures shared by every island (detail): grain, blotches, a forest canopy seen from above
     (crowns with dark gaps between them, and their slopes for the light) and cracked rock. */
  let DET = null;
  function detail() {
    if (DET) return DET;
    const N = 256, a = new Uint8Array(N * N * 4), b = new Uint8Array(N * N * 4), rnd = IW.rng(909);
    const pn = (x, y, P, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, h = (i, j) => IW.hash(((i % P) + P) % P, ((j % P) + P) % P, s);
      const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), p = h(xi, yi), q = h(xi + 1, yi), c = h(xi, yi + 1), e = h(xi + 1, yi + 1); return p + (q - p) * ux + (c - p) * uy + (p - q - c + e) * ux * uy; };
    const pf = (u, v, P, s, oct) => { let n = 0, w = 0.5, t = 0; for (let o = 0; o < oct; o++) { n += w * pn(u * P, v * P, P, s + o * 17); t += w; w *= 0.5; P *= 2; } return n / t; };
    // tree crowns: one dome per cell of a jittered grid, each its own size and height; the tallest at a point shows
    const C = 6, cx = new Float32Array(C * C), cy = new Float32Array(C * C), cr = new Float32Array(C * C), chh = new Float32Array(C * C);
    for (let i = 0; i < C * C; i++) { cx[i] = 0.15 + 0.7 * rnd(); cy[i] = 0.15 + 0.7 * rnd(); cr[i] = 0.62 + 0.4 * rnd(); chh[i] = 0.6 + 0.4 * rnd(); }
    const canopy = (u, v) => { const px = u * C, py = v * C, ix = Math.floor(px), iy = Math.floor(py); let best = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const gx = ix + i, gy = iy + j, k = (((gy % C) + C) % C) * C + ((gx % C) + C) % C, dx = gx + cx[k] - px, dy = gy + cy[k] - py, d2 = (dx * dx + dy * dy) / (cr[k] * cr[k]);
        if (d2 < 1) best = Math.max(best, Math.pow(1 - d2, 0.55) * chh[k]); }
      return IW.clamp(best * (0.82 + 0.36 * pf(u, v, 24, 301, 2)), 0, 1); };
    const rockH = (u, v) => { let t = 0, w = 0.5, n = 0, P = 5; for (let o = 0; o < 4; o++) { let r = 1 - Math.abs(pn(u * P, v * P, P, 401 + o * 13) * 2 - 1); t += r * r * w; n += w; w *= 0.5; P *= 2; } return t / n; };
    const ch = new Float32Array(N * N), rh = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { ch[y * N + x] = canopy(x / N, y / N); rh[y * N + x] = rockH(x / N, y / N); }
    const at = (f, x, y) => f[(((y % N) + N) % N) * N + ((x % N) + N) % N];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4, u = x / N, v = y / N;
      a[i] = pf(u, v, 32, 101, 3) * 255; a[i + 1] = pf(u, v, 4, 151, 4) * 255; a[i + 2] = ch[y * N + x] * 255; a[i + 3] = rh[y * N + x] * 255;
      b[i] = IW.clamp(0.5 - (at(ch, x + 1, y) - at(ch, x - 1, y)) * 2.2, 0, 1) * 255; b[i + 1] = IW.clamp(0.5 - (at(ch, x, y + 1) - at(ch, x, y - 1)) * 2.2, 0, 1) * 255;
      b[i + 2] = IW.clamp(0.5 - (at(rh, x + 1, y) - at(rh, x - 1, y)) * 4, 0, 1) * 255; b[i + 3] = IW.clamp(0.5 - (at(rh, x, y + 1) - at(rh, x, y - 1)) * 4, 0, 1) * 255;
    }
    const tex = d => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = W.Q.name === 'low' ? 2 : 8; t.needsUpdate = true; return t; };
    return DET = { a: tex(a), b: tex(b) };
  }
  T.bake = function (I) {
    const N = W.Q.tex, size = I.size, st = size / (N - 1), macro = new Uint8Array(N * N * 4), splat = new Uint8Array(N * N * 4), sun = W.sunDir || new V3(0.4, 0.8, 0.4);
    const sh = Math.hypot(sun.x, sun.z) || 1e-6, sx = sun.x / sh, sz = sun.z / sh, rise = sun.y / sh;      // per metre along the ground toward the sun, the ray climbs `rise`
    const DIRS = [[1, 0], [0.707, 0.707], [0, 1], [-0.707, 0.707], [-1, 0], [-0.707, -0.707], [0, -1], [0.707, -0.707]];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = I.x0 + i * st, z = I.z0 + j * st, o = (j * N + i) * 4, h = I.height(Math.min(x, I.x0 + size - 0.01), Math.min(z, I.z0 + size - 0.01));
      const e = Math.max(st, I.cell), gx = (I.height(x + e, z) - I.height(x - e, z)) / (2 * e), gz = (I.height(x, z + e) - I.height(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz);
      macro[o] = IW.clamp(0.5 - gx / l * 0.5, 0, 1) * 255; macro[o + 1] = IW.clamp(0.5 - gz / l * 0.5, 0, 1) * 255;
      let ao = 1, shd = 1;
      if (h > -3) {
        // how open to the sky: the steepest rise toward higher ground nearby, in eight directions
        let occ = 0; for (const d of DIRS) { let m = 0; for (const rr of [18, 55, 150]) { const hh = I.height(x + d[0] * rr, z + d[1] * rr); if (hh > -40) m = Math.max(m, (hh - h) / rr); } occ += Math.min(1, m * 1.4); }
        ao = 1 - occ / 8 * 0.85;
        // the island's own shadow: walk toward the sun; if ground stands above the ray, this spot is in shade
        if (sun.y > 0.02) { let t = Math.max(6, st * 0.8), step = Math.max(6, st * 0.8), k = 1;
          for (let n = 0; n < 90 && k > 0.01; n++) { const y = h + 1.2 + t * rise; if (y > I.hmax) break; const g = I.height(x + sx * t, z + sz * t); if (g < -49) break;
            k = Math.min(k, (y - g) / (t * 0.05 + 2)); t += step; step *= 1.07; }
          shd = IW.clamp(k, 0, 1); }
      }
      macro[o + 2] = ao * 255; macro[o + 3] = shd * 255;
      const c = I.cover(x, z); splat[o] = c[0] * 255; splat[o + 1] = c[1] * 255; splat[o + 2] = c[2] * 255; splat[o + 3] = c[3] * 255;
    }
    const tex = d => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
    I.macro = tex(macro); I.splat = tex(splat); I.splatData = splat; I.splatN = N;
  };

  // ---------------------------------------------------------------- the drawn island
  T.build = function (I) {
    const n = W.Q.mesh, size = I.size, pos = new Float32Array((n + 1) * (n + 1) * 3), nor = new Float32Array((n + 1) * (n + 1) * 3), idx = [];
    const st = size / n;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const k = j * (n + 1) + i, x = I.x0 + i * st, z = I.z0 + j * st, h = I.height(Math.min(x, I.x0 + size - 0.01), Math.min(z, I.z0 + size - 0.01));
      pos[k * 3] = x - I.x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z - I.z;
      const e = st, gx = (I.height(x + e, z) - I.height(x - e, z)) / (2 * e), gz = (I.height(x, z + e) - I.height(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz);
      nor[k * 3] = -gx / l; nor[k * 3 + 1] = 1 / l; nor[k * 3 + 2] = -gz / l;
    }
    // only what can show: triangles wholly under the deepest trough are left out (the sea is drawn over them anyway)
    const low = -5;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
      if (pos[a * 3 + 1] < low && pos[b * 3 + 1] < low && pos[c * 3 + 1] < low && pos[d * 3 + 1] < low) continue;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(idx); g.computeBoundingSphere(); g.computeBoundingBox();
    const mesh = new THREE.Mesh(g, T.material(I)); mesh.position.set(I.x, 0, I.z); mesh.receiveShadow = true;
    mesh.userData.dispose = () => { I.macro.dispose(); I.splat.dispose(); if (I.worn) I.worn.dispose(); mesh.material.dispose(); };
    I.mesh = mesh; W.world.add(mesh);
  };
  /* three's own standard material (so the island takes the sun, the sky's light, shadows, haze and cloud exactly as the
     ships and aircraft do), with its colour, roughness and normal worked out from the island's textures instead of
     fixed numbers. */
  const TER_PARS = `
    uniform sampler2D tSplat, tMacro, tDetA, tDetB, tWorn; uniform vec4 uIslP, uTer, uWornP; uniform vec3 uSand, uGrass, uJungle, uRock, uDirt, uWorn;
    vec3 iwNw; float iwAo, iwRough;
    // rock on one plane: .xy its slopes, .z how high it stands. A big tile for the breaks that show from afar and, close by, a small
    // one (the big one is turned, so their repeats never line up). lod: how small to look it up, worked out once by the caller, so it
    // can be asked for inside an if (looking it up by its gradients there cost half as much again as all the rest of the ground)
    vec3 iwRock(vec2 p, float lod, float farK) {
      vec2 q = vec2(p.x * 0.00477 - p.y * 0.00386, p.x * 0.00386 + p.y * 0.00477) + 0.31;      // (163 m)
      vec3 r = vec3((textureLod(tDetB, q, lod - 2.1).ba - 0.5) * 1.25, textureLod(tDetA, q, lod - 2.1).a);
      if (farK < 0.98) r.xy += (textureLod(tDetB, p / 37.0, lod).ba - 0.5) * 0.9 * (1.0 - farK);
      return r;
    }`;
  const TER_COLOR = `
    {
      vec2 iuv = (vIwW.xz - uIslP.xy) * uIslP.z + 0.5, wq = vIwW.xz;
      vec4 sp = texture2D(tSplat, iuv), mc = texture2D(tMacro, iuv);
      float dist = distance(cameraPosition, vIwW), nearK = 1.0 - smoothstep(250.0, 1500.0, dist);
      vec4 d1 = texture2D(tDetA, wq / 11.0), d2 = texture2D(tDetA, wq / 73.0), d3 = texture2D(tDetA, wq / 470.0);
      // the canopy: two layers of crowns at different sizes and angles, the taller showing, so the tile's repeats never line up
      vec2 cq = wq / 41.0 + (d2.gr - 0.5) * 0.1, cq2 = vec2(wq.x * 0.829 - wq.y * 0.559, wq.x * 0.559 + wq.y * 0.829) / 59.0 + 0.37;
      vec4 cA = texture2D(tDetA, cq), cB = texture2D(tDetA, cq2), cN = mix(texture2D(tDetB, cq2), texture2D(tDetB, cq), step(cB.b * 0.92, cA.b));
      vec3 nw = vec3(mc.r * 2.0 - 1.0, 0.0, mc.g * 2.0 - 1.0); nw.y = sqrt(max(0.04, 1.0 - dot(nw.xz, nw.xz)));
      // rock: laid on from above where the ground is flat and from the side where it is a cliff (from above only, a steep face drew
      // the picture out into long streaks, and the mountains of the Narrows looked woven). Only the planes that show are looked up
      vec3 gx = dFdx(vIwW), gy = dFdy(vIwW); float lodR = 0.25 * log2(dot(gx, gx) * dot(gy, gy) + 1e-9) + 2.5;      // (a 37 m tile of 256 dots)
      vec3 rB = vec3(0.0), rW = pow(abs(nw), vec3(6.0)); float rA = 0.35;
      if (sp.a > 0.01) {
        rW = max(rW / (rW.x + rW.y + rW.z) - 0.12, 0.0); rW /= rW.x + rW.y + rW.z; rA = 0.0; vec3 t; float farK = smoothstep(FAR0, FAR1, dist);
        if (rW.y > 0.0) { t = iwRock(wq, lodR, farK) * rW.y; rB.xz += t.xy; rA += t.z; }
        if (rW.x > 0.0) { t = iwRock(vIwW.zy, lodR, farK) * rW.x; rB.zy += t.xy; rA += t.z; }
        if (rW.z > 0.0) { t = iwRock(vIwW.xy, lodR, farK) * rW.z; rB.xy += t.xy; rA += t.z; }
        rA = rA * 0.6 + d3.a * 0.4;
      }
      float dirtW = max(0.0, 1.0 - sp.r - sp.g - sp.b - sp.a), crown = max(cA.b, cB.b * 0.92) * (0.62 + 0.76 * d2.g);
      vec3 sand = uSand * (0.84 + 0.3 * (d1.r - 0.5) * nearK + 0.2 * (d3.g - 0.5));
      vec3 grass = mix(uGrass, uGrass * vec3(1.3, 1.14, 0.66), smoothstep(0.38, 0.72, d3.g)) * (0.78 + 0.4 * d2.g + 0.3 * (d1.r - 0.5) * nearK);
      vec3 forest = mix(uJungle, uJungle * vec3(1.5, 1.3, 0.8), smoothstep(0.42, 0.7, d3.g) * 0.7) * (0.36 + 1.05 * crown) * (0.75 + 0.5 * d2.r);
      // in layers, tilted a little, thick ones and thin ones (evenly spaced lines read as cloth), each its own shade of the rock
      float along = wq.x * 0.62 + wq.y * 0.78, lay = vIwW.y + along * 0.07 + (rA - 0.35) * 46.0;
      float band = texture2D(tDetA, vec2(lay / 420.0, along / 5200.0)).g, strata = 0.44 + 0.76 * band;
      #ifdef FINE
      strata += 0.42 * (texture2D(tDetA, vec2(lay / 97.0 + 0.4, along / 1700.0)).g - 0.5) * (1.0 - smoothstep(900.0, 4000.0, dist));
      #endif
      vec3 rock = uRock * mix(vec3(0.9, 0.97, 1.05), vec3(1.03, 1.0, 0.94), smoothstep(0.35, 0.65, band)) * (0.32 + 1.45 * rA) * strata * (1.0 + 0.3 * (d1.a - 0.5) * nearK);
      // grass and moss on what faces up, below the snow
      rock = mix(rock, uGrass * (0.55 + 0.5 * d2.g), uTer.y * smoothstep(0.02, 0.3, rB.y + (d3.g - 0.5) * 0.5) * (1.0 - smoothstep(uTer.x * 0.35, uTer.x * 0.85, vIwW.y)));
      vec3 dirt = uDirt * (0.78 + 0.4 * d2.g + 0.3 * (d1.r - 0.5) * nearK);
      vec3 al = sand * sp.r + grass * sp.g + forest * sp.b + rock * sp.a + dirt * dirtW;
      al = mix(al, uWorn * (0.8 + 0.34 * d2.g + 0.3 * (d1.r - 0.5) * nearK), texture2D(tWorn, (wq - uWornP.xy) * uWornP.zw).r);      // trodden bare round the guns and stores (T.worn)
      // snow above the line, where the ground is not too steep to hold it. From near by it lies in the hollows of the rock and ends in a clear
      // edge (nothing in it was finer than 73 m, and close up it hung on the slopes like a cobweb); from far off it is as soft as before
      float snow = 0.0;
      if (uTer.x > 0.0) {
        float low = (0.5 - rA) * nearK, soft = mix(0.14, 0.055, nearK), lie = nw.y + (d2.a - 0.5) * 0.25 + low * 0.85 + (rB.y * 0.1 + (d1.a - 0.5) * 0.06) * nearK;
        snow = smoothstep(uTer.x - 40.0, uTer.x + 60.0, vIwW.y + (d3.g - 0.5) * 160.0 + low * 120.0) * smoothstep(0.64 - soft, 0.64 + soft, lie);
      }
      al = mix(al, vec3(0.84, 0.88, 0.93), snow);
      // wet sand where the sea has just been
      float wet = (1.0 - smoothstep(0.3, 1.7, vIwW.y)) * sp.r;
      diffuseColor.rgb = al * (1.0 - 0.42 * wet);
      iwRough = mix(mix(0.95, 0.62, snow), 0.22, wet);
      vec2 bump = (cN.rg - 0.5) * 2.4 * sp.b;
      iwNw = normalize(nw + (vec3(bump.x, 0.0, bump.y) + rB * 1.5 * sp.a * (1.0 - snow * 0.7)) * (1.0 - smoothstep(1800.0, 6000.0, dist)));
      iwAo = mix(1.0, mc.b, 0.9) * (1.0 - 0.4 * sp.b * (1.0 - crown));      // and the gaps between the crowns are dark
      iwSunK = mc.a * (1.0 - 0.5 * sp.b * (1.0 - smoothstep(0.1, 0.5, crown)));
    }`;
  let blank = null; const none = () => blank || (blank = one(new Uint8Array(4), 2));
  function one(d, N) { const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.unpackAlignment = 1; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
  /* the ground round a base's guns, mast, huts and stores is trodden down to pale bare earth, as it was on a real one, so a dark gun
     pit on dark grass can be found from the height you attack from. One small picture per island that has a base, over the
     levelled ground only (finer than the island's own textures, which are 8 to 17 m to the dot); worked out once when the
     mission has put its structures up. Big or pale things (hangars, tanks, the tower,
     concrete) keep the grass they stand out from. */
  const WORN = { aa: 11, flak: 11, radar: 9, depot: 9, barracks: 8 };      // m past the walls
  T.worn = function (list) {
    for (const I of W.islands) {
      const L = list.filter(s => WORN[s.kind] && flatAt(I.spec, s.pos.x, s.pos.z, 60) > 0); if (!L.length || I.worn) continue;
      const xs = L.map(s => s.pos.x), zs = L.map(s => s.pos.z), M = 40, x0 = Math.min(...xs) - M, z0 = Math.min(...zs) - M, w = Math.max(...xs) + M - x0, d = Math.max(...zs) + M - z0, N = 512, px = new Uint8Array(N * N), p = new V3();
      for (const s of L) {
        const R = WORN[s.kind], r = Math.hypot(s.hx, s.hz) + R * 1.5, i0 = Math.max(1, Math.floor((s.pos.x - r - x0) / w * N)), i1 = Math.min(N - 2, Math.ceil((s.pos.x + r - x0) / w * N)), j0 = Math.max(1, Math.floor((s.pos.z - r - z0) / d * N)), j1 = Math.min(N - 2, Math.ceil((s.pos.z + r - z0) / d * N));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = x0 + (i + 0.5) / N * w, z = z0 + (j + 0.5) / N * d, q = s.toLocal(p.set(x, 0, z)), round = Math.max(0, Math.hypot(q.x, q.z) - Math.min(s.hx, s.hz)), box = Math.hypot(Math.max(0, Math.abs(q.x) - s.hx), Math.max(0, Math.abs(q.z) - s.hz)), e = s.hz > s.hx * 1.5 ? box : round;
          const n = IW.noise(x / 5, z / 5, 77) * 0.45 + IW.noise(x / 13, z / 13, 78) * 0.55, g = IW.noise(x / 3, z / 3, 79);      // a ragged edge, and tufts of grass left standing
          px[j * N + i] = Math.max(px[j * N + i], 255 * (1 - sstep(R * (0.2 + 0.9 * n), R * (0.75 + 0.9 * n), e)) * (0.78 + 0.22 * g));
        }
      }
      I.worn = one(px, N); I.U.tWorn.value = I.worn; I.U.uWornP.value.set(x0, z0, 1 / w, 1 / d);
    }
  };
  T.material = function (I) {
    const spec = I.spec, D = detail(), type = spec.type || 'isle';
    const U = { tSplat: { value: I.splat }, tMacro: { value: I.macro }, tDetA: { value: D.a }, tDetB: { value: D.b }, uIslP: { value: new THREE.Vector4(I.x, I.z, 1 / I.size, 0) },
      uTer: { value: new THREE.Vector4(spec.snow || 0, spec.snow ? 0.6 : 0, 0, 0) }, tWorn: { value: none() }, uWornP: { value: new THREE.Vector4() }, uWorn: { value: lin(spec.worn || (type === 'volcano' ? '#9a8b74' : type === 'range' ? '#988c76' : '#b89f70')) },
      uSand: { value: lin(spec.sand || (type === 'volcano' ? '#57514a' : type === 'range' ? '#8d8878' : '#d8c9a2')) }, uGrass: { value: lin(spec.grass || (type === 'range' ? '#59683f' : '#58703c')) },
      uJungle: { value: lin(spec.jungle || (type === 'range' ? '#2c4530' : '#2f4b2a')) }, uRock: { value: lin(spec.rock || (type === 'volcano' ? '#4a4541' : '#77736a')) }, uDirt: { value: lin(spec.dirt || '#8b7a58') } };
    I.U = U; const m = new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0, envMapIntensity: 0.55 }); m.userData.linear = true; const fine = W.Q.name !== 'low'; m.defines = Object.assign({}, m.defines, fine ? { FINE: '', FAR0: '120.0', FAR1: '900.0' } : { FAR0: '60.0', FAR1: '420.0' });
    m.onBeforeCompile = function (sh) {
      THREE.Material.prototype.onBeforeCompile.call(this, sh); Object.assign(sh.uniforms, U);
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_pars_begin>', '#include <lights_pars_begin>\n' + TER_PARS)
        .replace('#include <map_fragment>', TER_COLOR)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = iwRough;')
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(iwNw, 0.0)).xyz);')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= iwAo; reflectedLight.indirectSpecular *= iwAo;');
    };
    m.customProgramCacheKey = () => 'iw-terrain';
    return m;
  };

  // ---------------------------------------------------------------- trees
  /* palms near the shore and on the flats' edges, broadleaf trees and bushes inland. Instances are grouped in 900 m
     chunks, each with one variant per kind (so a chunk is at most six instanced draws), and a chunk is hidden past
     the quality's draw distance, where a 10 m tree would be a couple of pixels. */
  const palms = spec => spec.palms !== false && !spec.snow;   // no palms under a snow line (the northern islands): their shores stay bare
  function vegetate(I) {
    const V = IW.art.veg && IW.art.veg(); if (!V) return;
    standInit(V);
    const spec = I.spec, rnd = IW.rng(spec.seed * 7 + 3), q = W.Q.veg, r = I.r, k = (r / 1200) * (spec.vegK || 1), half = I.size / 2 - 5;
    const inFlat = (x, z) => flatAt(spec, x, z, 25) > 0.01;
    const want = { palm: palms(spec) ? Math.round(220 * q * k) : 0, tree: Math.round(200 * q * k), bush: Math.round(150 * q * k) };
    const variants = {}; for (const v of V) (variants[v.kind] = variants[v.kind] || []).includes(v.name) || variants[v.kind].push(v.name);
    const C = 900, chunks = new Map(), o = new THREE.Object3D(), M4 = new THREE.Matrix4();
    for (const kind of ['palm', 'tree', 'bush']) {
      const names = variants[kind]; let n = 0; if (!names) continue;
      for (let t = 0; t < want[kind] * 8 && n < want[kind]; t++) {
        const x = I.x + (rnd() * 2 - 1) * Math.min(r * 1.15, half), z = I.z + (rnd() * 2 - 1) * Math.min(r * 1.15, half), h = I.height(x, z);
        if (h < 2.5 || inFlat(x, z) || cleared(spec, x, z) || I.slope(x, z, 6) > 0.75) continue;
        const cv = I.cover(x, z);
        if (kind === 'palm' ? (h > 26 || cv[3] > 0.3 || (cv[0] < 0.08 && cv[2] < 0.5 && rnd() > 0.25)) : (cv[2] < (kind === 'bush' ? 0.25 : 0.55))) continue;
        const cx = Math.floor(x / C), cz = Math.floor(z / C), key = kind + ':' + cx + ':' + cz;
        // the chunk's variant comes from its cell, so neighbouring chunks differ but each chunk is one draw per material
        if (!chunks.has(key)) chunks.set(key, { name: names[Math.abs(cx * 7 + cz * 13 + spec.seed) % names.length], list: [] });
        chunks.get(key).list.push([x, h - 0.2, z, (kind === 'bush' ? 0.8 : 0.85) + rnd() * 0.45, rnd() * 6.28]); n++;
      }
    }
    for (const { name, list } of chunks.values()) {
      let cx = 0, cz = 0, cy = 0; for (const p of list) { cx += p[0]; cz += p[2]; cy += p[1]; } cx /= list.length; cz /= list.length; cy /= list.length;
      const grp = new THREE.Group(); grp.position.set(cx, cy, cz);
      for (const v of V) {
        if (v.name !== name) continue;
        // a geometry that shares the template's buffers but has bounds covering this chunk's instances
        const g = new THREE.BufferGeometry(); g.setIndex(v.geometry.index); for (const a in v.geometry.attributes) g.setAttribute(a, v.geometry.attributes[a]);
        g.boundingSphere = new THREE.Sphere(new V3(0, 0, 0), 9000);      // in the geometry's own packed units: far bigger than any chunk, so it is the chunk's distance test that hides it (the wrapper is thrown away with the mission; the buffers it borrows are simply sent again when next drawn)
        const im = new THREE.InstancedMesh(g, v.material, list.length);
        list.forEach((p, i) => { o.position.set(p[0] - cx, p[1] - cy, p[2] - cz); o.rotation.set(0, p[4], 0); o.scale.setScalar(p[3]); o.updateMatrix(); im.setMatrixAt(i, M4.multiplyMatrices(o.matrix, v.matrix)); });
        im.castShadow = !!W.Q.vegShadow; im.receiveShadow = false; im.userData.n = list.length; grp.add(im);
      }
      W.world.add(grp); W.vegChunks.push(grp);
    }
  }
  const VEG_FAR = [2200, 3000, 3600];
  // instances are in random order, so drawing only the first part of the list thins a far chunk evenly
  T.frame = function (dt, cam) {
    const far = VEG_FAR[W.QUALITY.indexOf(W.Q)] || 3400, f2 = (far + 450) * (far + 450), sh = !!W.Q.vegShadow;
    for (const g of W.vegChunks) {
      const dx = g.position.x - cam.x, dz = g.position.z - cam.z, d2 = dx * dx + dz * dz;
      g.visible = d2 < f2; if (!g.visible) continue;
      const frac = d2 < 1100 * 1100 ? 1 : d2 < 2000 * 2000 ? 0.4 : 0.15;
      if (g.userData.frac === frac) continue; g.userData.frac = frac;
      for (const im of g.children) { im.count = Math.max(1, Math.ceil(im.userData.n * frac)); im.castShadow = sh && frac === 1; }
    }
    standFrame(cam);
  };

  // ---------------------------------------------------------------- the woods up close
  /* From the air a forest is its canopy, and the ground texture carries that. Down at tree-top height it has to
     stand up: so round the camera every wooded spot gets a tree, thousands of them, each drawn as three flat cards
     (two crossed upright ones and one lying at crown height for the view from above) cut from pictures of the real
     tree models taken once at start-up. The trees come from a fixed grid over the world (one candidate per 14 m
     cell, kept or not by the island's cover picture: woods get broadleaf trees, sand and low ground palms, grass
     the odd bush), so the same tree stands in the same place whenever the camera comes back. The grid is worked
     out in 112 m blocks as the camera nears them; the nearest blocks fill one instanced mesh: one draw call. */
  const STAND = { cell: 14, n: 8, R: [300, 460, 640], cap: [2600, 5200, 9000], top: 1500 }, EMPTY = new Float32Array(0), SNAMES = ['tree0', 'tree1', 'tree2', 'palm0', 'palm1', 'bush0'];
  let stand = null;
  T.repaint = () => { if (stand) stand.paint(); };
  function standInit(V) {
    if (stand || !IW.R || !IW.R.ok) return;
    const R = IW.R.renderer, CW = W.Q.name === 'low' ? 128 : 256, NV = SNAMES.length;
    const rt = new THREE.WebGLRenderTarget(CW * NV, CW * 2, { depthBuffer: true, samples: 4, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
    const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400), sz = [], box = new THREE.Box3(), bb = new THREE.Box3();
    // the pictures: each model's own colours with a little shape shading (lighter above, darker below), stored as square roots so dark greens keep their steps
    const uY = new THREE.Vector2(0, 1), imp = (col, vc, lf) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: vc, defines: lf ? { LEAF: 1 } : {}, uniforms: { uC: { value: col }, uY: { value: uY }, tM: { value: lf && lf.map }, tA: { value: lf && lf.alphaMap } },
      vertexShader: 'uniform vec2 uY; varying vec3 vN, vC; varying float vH; varying vec2 vU; void main(){ vU = uv; vN = normalize(mat3(modelMatrix) * normal); vC = vec3(1.0);\n#ifdef USE_COLOR\n vC = color.rgb;\n#endif\n vec4 wp = modelMatrix * vec4(position, 1.0); vH = (wp.y - uY.x) / uY.y; gl_Position = projectionMatrix * viewMatrix * wp; }',
      // lit mostly by how high up the tree a spot is (soft, hides the models' flat facets), a little by which way it faces; greens pulled toward the ground texture's
      fragmentShader: 'uniform vec3 uC; varying vec3 vN, vC; varying float vH; varying vec2 vU; uniform sampler2D tM, tA; void main(){ vec3 n = normalize(vN), c = uC * vC;\n#ifdef LEAF\n if (texture2D(tA, vU).g < 0.38) discard; c *= texture2D(tM, vU).rgb;\n#endif\n c = mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 0.72) * 0.62; gl_FragColor = vec4(sqrt(c * (0.5 + 0.34 * clamp(vH, 0.0, 1.0) + 0.16 * (n.y * 0.5 + 0.5)) * (0.94 + 0.06 * n.x)), 1.0); }' });
    const paint = () => {      // (drawn once; again if the graphics card is reset, world.js)
    const oldT = R.getRenderTarget(), oldC = new THREE.Color(), oldA = R.getClearAlpha(); R.getClearColor(oldC);
    rt.scissorTest = true; sz.length = 0;
    SNAMES.forEach((name, i) => {
      const grp = new THREE.Group(), leaf = new THREE.Color(0.045, 0.1, 0.03); box.makeEmpty();
      for (const v of V) if (v.name === name) {
        const m = new THREE.Mesh(v.geometry, imp(v.material.color, !!v.geometry.attributes.color, v.material.alphaMap ? v.material : null)); m.matrixAutoUpdate = false; m.matrix.copy(v.matrix); grp.add(m);
        if (!v.geometry.boundingBox) v.geometry.computeBoundingBox(); box.union(bb.copy(v.geometry.boundingBox).applyMatrix4(v.matrix));
      }
      scene.add(grp); grp.updateMatrixWorld(true);
      const w = Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z) * 2.08, y0 = box.min.y, h = (box.max.y - y0) * 1.03, kind = name.startsWith('palm') ? 0.9 : name.startsWith('bush') ? 0.62 : 0.7;
      sz.push(new THREE.Vector4(w, h, y0, kind)); uY.set(y0, h);
      R.setClearColor(leaf.clone().set(Math.sqrt(leaf.r), Math.sqrt(leaf.g), Math.sqrt(leaf.b)), 0);
      // from the side
      cam.left = -w / 2; cam.right = w / 2; cam.bottom = -h / 2; cam.top = h / 2; cam.up.set(0, 1, 0); cam.position.set(0, y0 + h / 2, 200); cam.lookAt(0, y0 + h / 2, 0); cam.updateProjectionMatrix();
      rt.viewport.set(i * CW, 0, CW, CW); rt.scissor.set(i * CW, 0, CW, CW); R.setRenderTarget(rt); R.clear(); R.render(scene, cam);
      // from above
      cam.bottom = -w / 2; cam.top = w / 2; cam.up.set(0, 0, -1); cam.position.set(0, y0 + h + 100, 0); cam.lookAt(0, y0, 0); cam.updateProjectionMatrix();
      rt.viewport.set(i * CW, CW, CW, CW); rt.scissor.set(i * CW, CW, CW, CW); R.setRenderTarget(rt); R.clear(); R.render(scene, cam);
      scene.remove(grp); grp.children.forEach(m => m.material.dispose());
    });
    R.setRenderTarget(oldT); R.setClearColor(oldC, oldA);
    }; paint();
    // the cards: x across (-0.5..0.5), y up (0..1), z which card (0, 1 upright; 2 lying flat, y then runs across it too)
    const g = new THREE.InstancedBufferGeometry(), P = [], UV = [], IX = [];
    for (let c = 0; c < 3; c++) { const o = c * 4; P.push(-0.5, 0, c, 0.5, 0, c, 0.5, 1, c, -0.5, 1, c); UV.push(0, 0, 1, 0, 1, 1, 0, 1); IX.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(IX);
    const cap = STAND.cap[STAND.cap.length - 1], aP = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), aQ = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    aP.setUsage(THREE.DynamicDrawUsage); aQ.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', aP); g.setAttribute('aQ', aQ); g.instanceCount = 0;
    const msaa = W.Q.msaa > 0;
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, fog: true, alphaToCoverage: msaa,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
      vertexShader: `attribute vec4 aP; attribute vec3 aQ; uniform vec4 uSz[${NV}]; uniform vec2 uStand; uniform vec3 uSunDir;
        varying vec2 vUv; varying vec3 vK;
        #include <fog_pars_vertex>
        ${W.GLSL.shadow}
        void main(){
          int v = int(aQ.x + 0.5); vec4 sz = uSz[v]; float sc = aP.w, a = aQ.y; vec3 lp; float shade;
          if (position.z < 1.5) {
            float q = a + position.z * 1.5708; vec2 dir = vec2(cos(q), sin(q));
            lp = vec3(dir.x * position.x * sz.x, sz.z + position.y * sz.y, dir.y * position.x * sz.x);
            vUv = vec2((aQ.x + uv.x) / ${NV}.0, uv.y * 0.5);
            shade = mix(0.7, 1.06, position.y) * (1.0 + 0.5 * dot(normalize(uSunDir.xz + 1e-4), dir) * position.x * (1.0 - uSunDir.y));      // darker at the foot; the sunward half lighter
          } else {
            vec2 c = vec2(position.x, position.y - 0.5) * sz.x * 0.96, r = vec2(cos(a), sin(a));
            lp = vec3(c.x * r.x - c.y * r.y, sz.z + sz.y * sz.w, c.x * r.y + c.y * r.x);
            vUv = vec2((aQ.x + uv.x) / ${NV}.0, 0.5 + uv.y * 0.5);
            shade = 1.1;
          }
          float d = distance(aP.xz, cameraPosition.xz), k = 1.0 - smoothstep(uStand.x * 0.78, uStand.x, d);      // far ones sink into the canopy instead of popping
          vec3 wp = aP.xyz + lp * sc * vec3(1.0, k, 1.0);
          vK = vec3(shade * aQ.z, iwCloudShadow(aP.xyz + vec3(0.0, 6.0, 0.0)), k);
          vec4 mvPosition = viewMatrix * vec4(wp, 1.0); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D tAtlas; varying vec2 vUv; varying vec3 vK;
        #include <fog_pars_fragment>
        uniform vec3 uAmb;
        void main(){
          vec4 t = texture2D(tAtlas, vUv); if (vK.z < 0.02) discard;
          float al = clamp((t.a - 0.42) / max(fwidth(t.a), 0.0001) + 0.5, 0.0, 1.0); if (al < 0.5 ${msaa ? '&& t.a < 0.25' : ''}) discard;
          // lit like the canopy they stand in: the sun by its height, and the whole sky's light on a surface facing up
          vec3 light = uSunCol * ((max(uSunDir.y, 0.0) * 0.8 + 0.06) * vK.y) + uAmb;
          gl_FragColor = vec4(t.rgb * t.rgb * (1.2 * vK.x) * light + uAmb * 0.02, al);      // (the last: leaves shine a little with the sky, so a wood in poor light is dark green, not a black cut-out)
          #include <fog_fragment>
        }`
    });
    mat.uniforms.tAtlas = { value: rt.texture }; mat.uniforms.uSz = { value: sz }; mat.uniforms.uStand = { value: new THREE.Vector2(600, 0) };
    mat.userData.linear = true;
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.userData.warm = true; W.scene.add(mesh);
    const order = []; for (let dz = -8; dz <= 8; dz++) for (let dx = -8; dx <= 8; dx++) order.push([dx, dz, Math.hypot(dx, dz)]); order.sort((a, b) => a[2] - b[2]);
    stand = { mesh, aP, aQ, cache: new Map(), key: '', order, rt, paint };
  }
  function standChunk(cx, cz) {
    const n = STAND.n, C = STAND.cell, S = C * n, mx = cx * S + S / 2, mz = cz * S + S / 2; let I = null;
    for (const k of W.islands) if (k.splatData && Math.abs(mx - k.x) < k.size / 2 + S && Math.abs(mz - k.z) < k.size / 2 + S) { I = k; break; }
    if (!I) return EMPTY;
    const out = [], N = I.splatN, st = I.size / (N - 1), sp = I.splatData, spec = I.spec;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const gx = cx * n + i, gz = cz * n + j, x = (gx + 0.15 + 0.7 * IW.hash(gx, gz, 71)) * C, z = (gz + 0.15 + 0.7 * IW.hash(gx, gz, 72)) * C;
      const u = Math.round((x - I.x0) / st), v = Math.round((z - I.z0) / st); if (u < 0 || v < 0 || u >= N || v >= N) continue;
      const o = (v * N + u) * 4, sand = sp[o] / 255, grass = sp[o + 1] / 255, forest = sp[o + 2] / 255, rock = sp[o + 3] / 255, r = IW.hash(gx, gz, 73);
      const wood = forest * forest * 1.15, palm = sand * 0.5 + 0.06 * grass, bush = 0.08 * grass + 0.05 * forest;
      if (r > wood + palm + bush || rock > 0.5) continue;
      const h = I.height(x, z); if (h < 2.4 || cleared(spec, x, z)) continue;
      let kind;
      if (r < wood) kind = (IW.hash(gx, gz, 74) * 3) | 0; else if (r < wood + palm) { if (h > 24 || !palms(spec)) continue; kind = 3 + ((IW.hash(gx, gz, 74) * 2) | 0); } else kind = 5;
      out.push(x, h - 0.25, z, 0.8 + 0.6 * IW.hash(gx, gz, 75), kind, IW.hash(gx, gz, 76) * 6.283, 0.8 + 0.4 * IW.hash(gx, gz, 77));
    }
    return out.length ? new Float32Array(out) : EMPTY;
  }
  function standFrame(cam) {
    const s = stand; if (!s) return;
    if (!W.islands.length || cam.y > STAND.top) { s.mesh.visible = false; s.key = ''; return; }
    const qi = Math.max(0, W.QUALITY.indexOf(W.Q)), R = STAND.R[qi], cap = STAND.cap[qi], S = STAND.cell * STAND.n, ccx = Math.floor(cam.x / S), ccz = Math.floor(cam.z / S), key = ccx + ':' + ccz;
    if (key === s.key) return; s.key = key;
    const A = s.aP.array, B = s.aQ.array, lim = R / S + 0.75; let n = 0;
    for (const [dx, dz, d] of s.order) {
      if (d > lim) break;
      const k = (ccx + dx) + ':' + (ccz + dz); let c = s.cache.get(k); if (c === undefined) { c = standChunk(ccx + dx, ccz + dz); s.cache.set(k, c); }
      for (let i = 0; i < c.length && n < cap; i += 7, n++) { A[n * 4] = c[i]; A[n * 4 + 1] = c[i + 1]; A[n * 4 + 2] = c[i + 2]; A[n * 4 + 3] = c[i + 3]; B[n * 3] = c[i + 4]; B[n * 3 + 1] = c[i + 5]; B[n * 3 + 2] = c[i + 6]; }
      if (n >= cap) break;
    }
    s.mesh.geometry.instanceCount = n; s.mesh.visible = n > 0; s.aP.needsUpdate = true; s.aQ.needsUpdate = true; s.mesh.material.uniforms.uStand.value.x = R;
    if (s.cache.size > 1400) for (const k of s.cache.keys()) { const [x, z] = k.split(':'); if (Math.abs(x - ccx) > 16 || Math.abs(z - ccz) > 16) s.cache.delete(k); }
  }
})();
