/*
 * Explore: trees, shrubs and grass (see explore/ in README.md).
 *
 * The survey says where every tree stands, how tall it is and how wide its crown is. Each is drawn as one of a few
 * kinds, stretched to its own size: in full close by, simpler further off, and beyond that as a picture of itself taken
 * from eight sides when the place loads. The kinds are grown by the kit (kit.js, K.tree) in a Web Worker.
 */
(function (G) {
  'use strict';
  const EX = G.EX = G.EX || {};
  const F = EX.flora = {};
  const TAU = Math.PI * 2;
  // near-white tints: the colour of the season is laid over them, tree by tree
  const T0 = [[1, 1, 1], [1.0, 0.92, 0.78], [0.9, 1.0, 0.95], [1, 0.97, 0.86]];
  const broad = o => Object.assign({ levels: 4, kids: [5, 3, 3, 3], ratio: 0.73, taper: 0.6, up: 0.13, tints: T0, leaf: 'leaf' }, o);
  // sheet: which picture of leaves it wears (0 elm, 1 maple, 3 oak, 4 needles, 5 blossom in spring and elm the rest of the year)
  F.KINDS = [
    { id: 'maple', sheet: 1, sp: broad({ h: 17, trunk: 0.29, fork: 0.27, spread: [0.5, 0.6, 0.75, 0.9], up: 0.14, droop: 0.12, ratio: 0.72, leaves: 5.0, card: 1.4 }) },
    { id: 'elm', sheet: 0, sp: broad({ h: 24, trunk: 0.4, fork: 0.3, spread: [0.4, 0.52, 0.72, 0.85], droop: 0.2, leaves: 4.6, card: 1.55 }) },
    { id: 'oak', sheet: 3, sp: broad({ h: 21, trunk: 0.4, fork: 0.26, spread: [0.6, 0.62, 0.78, 0.9], up: 0.1, droop: 0.1, ratio: 0.74, leaves: 4.6, card: 1.5, taper: 0.62 }) },
    { id: 'small', sheet: 5, sp: broad({ h: 7, trunk: 0.13, fork: 0.2, spread: [0.75, 0.7, 0.8], levels: 3, kids: [6, 4, 3], ratio: 0.68, droop: 0.05, leaves: 7, card: 0.85 }) },
    { id: 'pine', sheet: 4, fir: { h: 17, r: 3.4 } }
  ];
  // kinds only some places have: place.js names all the kinds it wants, in order (kinds: ['palm', ...])
  F.MORE = [{ id: 'palm', sheet: 6, palm: { h: 11, r: 3.6 } }, { id: 'cypress', sheet: 4, fir: { h: 5.4, r: 0.56, slim: true } },
    { id: 'neem', sheet: 0, sp: broad({ h: 13, trunk: 0.24, fork: 0.2, spread: [0.6, 0.66, 0.8, 0.9], up: 0.12, droop: 0.12, ratio: 0.73, leaves: 6.2, card: 1.15, taper: 0.62 }) },
    { id: 'umbrella', sheet: 4, umb: { h: 15, r: 6.2 } }, { id: 'holm', sheet: 0, sp: broad({ h: 10, trunk: 0.2, fork: 0.22, spread: [0.55, 0.66, 0.8, 0.9], up: 0.1, droop: 0.08, ratio: 0.72, leaves: 7.4, card: 0.95, taper: 0.62 }) }];
  F.use = ids => { const all = F.KINDS.concat(F.MORE); if (ids) F.KINDS = ids.map(id => all.find(k => k.id === id)); };
  F.lone = k => !!(F.KINDS[k].fir || F.KINDS[k].palm || F.KINDS[k].umb);      // keeps its own shape however wide the survey says it is, and drops no leaves
  // the colours of a kind in a season: [colour, share]
  F.SEASONS = {
    autumn: { umbrella: [[[0.085, 0.125, 0.045], 2], [[0.105, 0.14, 0.05], 1]], holm: [[[0.06, 0.085, 0.035], 2], [[0.08, 0.10, 0.045], 1]],
      cypress: [[[0.045, 0.085, 0.04], 1], [[0.06, 0.10, 0.045], 1]], neem: [[[0.085, 0.135, 0.035], 3], [[0.115, 0.155, 0.045], 2], [[0.15, 0.16, 0.05], 1]],
      palm: [[[0.10, 0.125, 0.05], 2], [[0.13, 0.14, 0.06], 1]],
      maple: [[[0.50, 0.17, 0.02], 3], [[0.56, 0.26, 0.03], 3], [[0.42, 0.07, 0.02], 2], [[0.50, 0.34, 0.05], 2], [[0.17, 0.21, 0.04], 1]],
      elm: [[[0.48, 0.34, 0.06], 4], [[0.38, 0.33, 0.07], 3], [[0.17, 0.23, 0.05], 3], [[0.42, 0.24, 0.05], 1]],
      oak: [[[0.30, 0.14, 0.04], 3], [[0.36, 0.20, 0.05], 3], [[0.15, 0.19, 0.045], 3], [[0.38, 0.11, 0.035], 1]],
      cherry: [[[0.50, 0.22, 0.04], 3], [[0.46, 0.12, 0.04], 2], [[0.52, 0.32, 0.06], 2]],
      small: [[[0.44, 0.09, 0.03], 2], [[0.50, 0.28, 0.05], 2], [[0.16, 0.22, 0.05], 3], [[0.35, 0.17, 0.06], 1]],
      pine: [[[0.055, 0.095, 0.045], 1], [[0.07, 0.11, 0.05], 1]], grass: [1.0, 0.8, 0.86], leafy: 1
    },
    summer: { umbrella: [[[0.085, 0.13, 0.045], 2], [[0.105, 0.145, 0.05], 1]], holm: [[[0.065, 0.09, 0.038], 2], [[0.085, 0.108, 0.048], 1]],
      cypress: [[[0.05, 0.09, 0.04], 1], [[0.065, 0.105, 0.045], 1]], neem: [[[0.095, 0.15, 0.035], 3], [[0.13, 0.17, 0.045], 2]],
      palm: [[[0.10, 0.125, 0.05], 2], [[0.13, 0.14, 0.06], 1]],
      maple: [[[0.10, 0.18, 0.03], 3], [[0.13, 0.21, 0.035], 2], [[0.17, 0.045, 0.04], 0.25]], elm: [[[0.12, 0.20, 0.04], 1], [[0.10, 0.17, 0.035], 1]], oak: [[[0.085, 0.15, 0.03], 1], [[0.11, 0.18, 0.035], 1]],
      cherry: [[[0.11, 0.19, 0.04], 3], [[0.09, 0.155, 0.035], 2]],
      small: [[[0.13, 0.21, 0.045], 3], [[0.10, 0.16, 0.04], 2], [[0.2, 0.06, 0.06], 0.4]], pine: [[[0.055, 0.10, 0.045], 1], [[0.07, 0.115, 0.05], 1]], grass: [0.84, 0.86, 0.8], leafy: 0
    },
    spring: { umbrella: [[[0.095, 0.145, 0.045], 2], [[0.12, 0.16, 0.055], 1]], holm: [[[0.075, 0.105, 0.04], 2], [[0.12, 0.14, 0.05], 1]],
      cypress: [[[0.045, 0.095, 0.04], 1], [[0.06, 0.11, 0.045], 1]], neem: [[[0.08, 0.16, 0.03], 3], [[0.11, 0.18, 0.04], 2], [[0.15, 0.20, 0.05], 1]],
      palm: [[[0.10, 0.125, 0.05], 2], [[0.13, 0.14, 0.06], 1]],
      maple: [[[0.20, 0.27, 0.05], 3], [[0.24, 0.26, 0.06], 2]], elm: [[[0.19, 0.27, 0.06], 1], [[0.16, 0.25, 0.05], 1]], oak: [[[0.21, 0.24, 0.07], 1], [[0.17, 0.23, 0.05], 1]],
      cherry: [[[0.66, 0.53, 0.55], 4], [[0.68, 0.59, 0.59], 4], [[0.61, 0.41, 0.46], 2]],
      small: [[[0.58, 0.37, 0.41], 3], [[0.64, 0.57, 0.55], 3], [[0.58, 0.28, 0.38], 1]], pine: [[[0.06, 0.105, 0.045], 1], [[0.075, 0.12, 0.05], 1]], grass: [0.9, 0.95, 0.8], leafy: 0
    }
  };

  /* ---------- growing (in the worker) ---------- */
  function card(b, x, y, z, s, nx, ny, nz, R, cells, t) {
    let fx = nx + (R() - 0.5) * 0.9, fy = ny + (R() - 0.5) * 0.9, fz = nz + (R() - 0.5) * 0.9; const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    let rx = -fz, ry = 0, rz = fx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl; const tx = fy * rz - fz * ry, ty = fz * rx - fx * rz, tz = fx * ry - fy * rx;
    const a = R() * TAU, c = Math.cos(a) * s / 2, d = Math.sin(a) * s / 2, ax = rx * c + tx * d, ay = ry * c + ty * d, az = rz * c + tz * d, bx = -rx * d + tx * c, by = -ry * d + ty * c, bz = -rz * d + tz * c;
    const k = Math.floor(R() * cells), u = (k % 2) * 0.5, v = Math.floor(k / 2) * 0.5; b.tint(t[0], t[1], t[2]);
    b.vert(x - ax - bx, y - ay - by, z - az - bz, nx, ny, nz, u, v); b.vert(x + ax - bx, y + ay - by, z + az - bz, nx, ny, nz, u + 0.5, v); b.vert(x + ax + bx, y + ay + by, z + az + bz, nx, ny, nz, u + 0.5, v + 0.5);
    b.vert(x - ax - bx, y - ay - by, z - az - bz, nx, ny, nz, u, v); b.vert(x + ax + bx, y + ay + by, z + az + bz, nx, ny, nz, u + 0.5, v + 0.5); b.vert(x - ax + bx, y - ay + by, z - az + bz, nx, ny, nz, u, v + 0.5);
  }
  // one flat spray of needles: it starts d along the bearing a0 at height y and runs l along the bearing a, w wide, dipping
  function spray(b, R, d, y, a0, a, l, w, dip, tl, dark, light) {
    const c = Math.cos(a), s = Math.sin(a), ox = Math.cos(a0) * d, oz = Math.sin(a0) * d, ux = -s * Math.cos(tl), uy = Math.sin(tl), uz = c * Math.cos(tl), y1 = y - l * dip, cell = Math.floor(R() * 4), cu = (cell % 2) * 0.5, cv = Math.floor(cell / 2) * 0.5;
    const p = (e, g, h) => [ox + c * e + ux * g, h + uy * g, oz + s * e + uz * g], nr = q => { const x = ox * 0.5 + c * q, z = oz * 0.5 + s * q, L = Math.hypot(x, 0.75, z); return [x / L, 0.75 / L, z / L]; }, n0 = nr(0.2), n1 = nr(1.1), A = p(0, -w * 0.4, y), B = p(0, w * 0.4, y), C = p(l, w, y1), D = p(l, -w, y1);
    b.tint(dark, dark, dark); b.vert(...A, ...n0, cu, cv); b.vert(...B, ...n0, cu + 0.5, cv); b.tint(light, light, light); b.vert(...C, ...n1, cu + 0.5, cv + 0.5); b.tint(dark, dark, dark); b.vert(...A, ...n0, cu, cv); b.tint(light, light, light); b.vert(...C, ...n1, cu + 0.5, cv + 0.5); b.vert(...D, ...n1, cu, cv + 0.5);
  }
  // an evergreen: a straight trunk with tiers of boughs that dip towards their tips
  function fir(K, b, o, seed, lod) {
    const R = K.RNG(seed), H = o.h, rings = []; for (let i = 0; i <= 6; i++) rings.push({ p: [Math.sin(i * 1.7) * 0.05, i / 6 * H * 0.97, Math.cos(i * 1.3) * 0.05], r: 0.24 * (1 - i / 6.4) * (i ? 1 : 1.4) }); b.set('bark'); b.tint(0.8); b.loft(rings, lod ? 6 : 10, { capEnd: true }); b.set('leaf');
    const tiers = lod > 1 ? 9 : lod ? 22 : 34;
    for (let i = 0; i < tiers; i++) {
      const f = (i + R() * 0.6) / tiers, y = H * (0.1 + 0.88 * f), r = o.r * Math.pow(1 - f, 0.8) * (0.85 + R() * 0.3) + 0.25, n = lod > 1 ? 4 : lod ? 7 : Math.round(9 - 3 * f);
      for (let k = 0; k < n; k++) {
        const a = k / n * TAU + i * 2.4 + R() * 0.5, dip = 0.16 + 0.26 * (1 - f), l = r * (0.8 + R() * 0.35), sh = 0.62 + 0.38 * R();
        if (lod) { spray(b, R, 0.05, y, 0, a, l, l * 0.42 * 1.2, dip, (R() - 0.5) * 0.6, 0.5 * sh, sh); continue; }
        // near by, a bough is several sprays set along its stem, turned left and right, the last one its tip
        const m = l > 1.6 ? 5 : l > 0.8 ? 3 : 2; for (let q = 0; q < m; q++) { const u = q / m, sd = q === m - 1 ? 0 : (q % 2 ? 1 : -1) * (0.55 + R() * 0.3), d = l * (0.08 + 0.74 * u), sl = Math.min(l, l * (0.5 - 0.16 * u) + 0.25); spray(b, R, d, y - d * dip * (0.8 + 0.2 * u), a, a + sd, sl, sl * 0.36, dip + 0.1 + 0.12 * R(), (R() - 0.5) * 0.9, (0.42 + 0.3 * u) * sh, (0.75 + 0.25 * u) * sh); }
      }
    }
    b.tint(1);
  }
  // a cypress: a spindle of short sprays that all point up and a little out, thick enough that no light comes through
  function cypress(K, b, o, seed, lod) {
    const R = K.RNG(seed), H = o.h, wide = f => o.r * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * f)), 0.75) * (1 - 0.42 * f) * (f > 0.55 ? 1 - 0.8 * Math.pow((f - 0.55) / 0.45, 2) : 1), rings = []; for (let i = 0; i <= 3; i++) rings.push({ p: [0, i / 3 * H * 0.9, 0], r: 0.075 * (1 - i / 3.4) }); b.set('bark'); b.tint(0.75); b.loft(rings, lod ? 5 : 8, { capEnd: true }); b.set('leaf');
    const n = lod > 1 ? 130 : lod ? 620 : 2900, k = lod > 1 ? 2.1 : lod ? 1.1 : 0.62;
    for (let i = 0; i < n; i++) {
      const f = Math.pow((i + R()) / n, 0.86) * 0.95, a = i * 2.39996 + R() * 0.4, r = wide(f), y = H * (0.045 + 0.90 * f), l = (0.40 + 0.22 * R()) * k * (1 - 0.25 * f), w = 0.115 * k * (1 - 0.55 * f * f * f), lean = 0.34 + 0.25 * R() - 0.2 * f, c = Math.cos(a), s = Math.sin(a), r0 = r * (0.60 + 0.30 * R()), sh = (0.50 + 0.50 * R()) * (0.80 + 0.20 * Math.sin(a * 2 + Math.sin(f * 11 + seed) * 1.6)), cell = Math.floor(R() * 4), cu = (cell % 2) * 0.5, cv = Math.floor(cell / 2) * 0.5, t = (R() - 0.5) * 0.9;
      const r1 = r0 + Math.sin(lean) * l, y1 = y + Math.cos(lean) * l, x0 = c * r0, z0 = s * r0, x1 = c * r1 - s * t * 0.1, z1 = s * r1 + c * t * 0.1, ux = -s * w, uz = c * w, nr = [c * 0.86, 0.42, s * 0.86], P = (q, x, yy, z, u, v) => b.vert(x + ux * q, yy, z + uz * q, nr[0] - s * q * 0.35, nr[1], nr[2] + c * q * 0.35, cu + u, cv + v);
      b.tint(0.42 * sh); P(-0.8, x0, y, z0, 0, 0); P(0.8, x0, y, z0, 0.5, 0); b.tint(sh); P(0.6, x1, y1, z1, 0.5, 0.5); b.tint(0.42 * sh); P(-0.8, x0, y, z0, 0, 0); b.tint(sh); P(0.6, x1, y1, z1, 0.5, 0.5); P(-0.6, x1, y1, z1, 0, 0.5);
    }
    b.tint(1);
  }
  // an umbrella pine: a long bare trunk that leans a little, a handful of limbs that spread like ribs, and a wide flat-bottomed cloud of needles on top
  function umbrella(K, b, o, seed, lod) {
    const R = K.RNG(seed), H = o.h, lean = R() * TAU, lx = Math.cos(lean) * 0.7, lz = Math.sin(lean) * 0.7, fork = H * 0.60, at = f => [lx * f * f + 0.12 * Math.sin(f * 5 + seed), H * f, lz * f * f + 0.12 * Math.cos(f * 4 + seed)], rings = [], m = lod > 1 ? 3 : 8; for (let i = 0; i <= m; i++) { const f = i / m * 0.62; rings.push({ p: at(f), r: 0.33 - 0.17 * i / m + (i ? 0 : 0.09) }); }
    b.set('bark'); b.tint(1.06, 0.80, 0.64); b.loft(rings, lod > 1 ? 5 : lod ? 7 : 12, {}); const top = at(0.62), puffs = [], n = lod > 1 ? 34 : 62;
    // the puffs of needles: set in a spiral over a shallow dome, the outer ones lower
    for (let i = 0; i < n; i++) { const f = Math.sqrt((i + 0.5) / n), a = i * 2.39996 + R() * 0.5, r = o.r * 0.90 * f * (0.9 + 0.2 * R()), y = H * (0.955 - 0.185 * Math.pow(f, 2.2)) + (R() - 0.5) * 0.5; puffs.push([top[0] + Math.cos(a) * r, y, top[2] + Math.sin(a) * r, 0.95 + 0.5 * R() - 0.25 * f, a, f]); }
    // the limbs: from the fork out to under every fourth puff, branching once
    if (lod < 2) for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU + R() * 0.5, r = o.r * (0.55 + 0.28 * R()), y1 = H * 0.80, p0 = [top[0], fork + H * 0.02 * (i % 3), top[2]], c = Math.cos(a), s = Math.sin(a), q = f => [p0[0] + c * r * Math.pow(f, 1.15), p0[1] + (y1 - p0[1]) * Math.pow(f, 0.8), p0[2] + s * r * Math.pow(f, 1.15)], L = []; for (let k = 0; k <= 4; k++) L.push({ p: q(k / 4), r: 0.13 * (1 - k / 5.2) }); b.set('bark'); b.tint(0.92, 0.72, 0.60); b.loft(L, lod ? 4 : 7, {});
      if (!lod) for (const t of [-1, 1]) { const w = q(0.5), a2 = a + t * (0.5 + 0.3 * R()), e = [w[0] + Math.cos(a2) * r * 0.55, H * 0.83, w[2] + Math.sin(a2) * r * 0.55]; b.loft([{ p: w, r: 0.075 }, { p: [(w[0] + e[0]) / 2, (w[1] + e[1]) / 2 + 0.2, (w[2] + e[2]) / 2], r: 0.05 }, { p: e, r: 0.03 }], 5, {}); }
    }
    b.set('leaf'); const each = lod > 1 ? 7 : lod ? 15 : 46, big = lod > 1 ? 1.9 : lod ? 1.25 : 0.74;
    puffs.forEach(p => { for (let k = 0; k < each; k++) {
      const v = 1 - (k + 0.5) / each * 1.45, h = Math.sqrt(Math.max(0, 1 - v * v)), a = k * 2.39996 + R() * 0.6, d = [Math.cos(a) * h, v * 0.72 + 0.10, Math.sin(a) * h], l = Math.hypot(...d), ux = d[0] / l, uy = d[1] / l, uz = d[2] / l, r0 = p[3] * (0.34 + 0.3 * R()), len = p[3] * (0.62 + 0.3 * R()) * (lod ? 1.25 : 1), w = 0.30 * big, x0 = p[0] + ux * r0, y0 = p[1] + uy * r0 * 0.75, z0 = p[2] + uz * r0, x1 = x0 + ux * len, y1 = y0 + uy * len, z1 = z0 + uz * len;
      let sx = -uz, sz = ux; const sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl; const tw = R() * Math.PI, ct = Math.cos(tw), st = Math.sin(tw), vx = uy * sz, vy = uz * sx - ux * sz, vz = -uy * sx, ax = (sx * ct + vx * st) * w, ay = vy * st * w, az = (sz * ct + vz * st) * w, cell = Math.floor(R() * 4), cu = (cell % 2) * 0.5, cv = Math.floor(cell / 2) * 0.5, up = 0.55 + 0.45 * Math.max(0, uy), sh = (0.55 + 0.45 * R()) * (0.62 + 0.38 * Math.max(0, uy * 0.8 + 0.2)), N = [ux * 0.75, Math.max(0.15, uy) * 0.9 + 0.25, uz * 0.75], nl = Math.hypot(...N); N[0] /= nl; N[1] /= nl; N[2] /= nl;
      const V = (q, x, y, z, u, t) => b.vert(x + ax * q, y + ay * q, z + az * q, N[0], N[1], N[2], cu + u, cv + t); b.tint(0.45 * sh * up); V(-1, x0, y0, z0, 0, 0); V(1, x0, y0, z0, 0.5, 0); b.tint(sh); V(1, x1, y1, z1, 0.5, 0.5); b.tint(0.45 * sh * up); V(-1, x0, y0, z0, 0, 0); b.tint(sh); V(1, x1, y1, z1, 0.5, 0.5); V(-1, x1, y1, z1, 0, 0.5);
    } });
    b.tint(1);
  }
  // a clipped or loose shrub about one metre across
  function shrub(K, b, seed, lod) {
    const R = K.RNG(seed), n = lod ? 26 : 110; b.set('leaf');
    for (let i = 0; i < n; i++) { const a = R() * TAU, y = 1 - R() * 0.95, r = Math.sqrt(1 - y * y * 0.9), d = 0.62 + 0.38 * Math.sqrt(R()), x = Math.cos(a) * r * d * 0.5, z = Math.sin(a) * r * d * 0.5, h = (0.12 + y * 0.8) * (0.55 + 0.45 * d), nl = Math.hypot(x, h * 0.6 + 0.15, z), s = (0.45 + 0.6 * d) * (0.8 + 0.4 * R()) * (0.45 + 0.55 * h); card(b, x, h, z, lod ? 0.55 : 0.3, x / nl, (h * 0.6 + 0.15) / nl, z / nl, R, 4, [s, s, s]); }
    b.tint(1);
  }
  // a date palm: a rough straight trunk, a head of long fronds that arch over, the oldest hanging dry against it
  function palm(K, b, o, seed, lod) {
    const R = K.RNG(seed), H = o.h, bend = (R() - 0.5) * 0.9, at = f => [bend * f * f, H * f, bend * 0.6 * Math.sin(f * 2)], rings = [], m = lod > 1 ? 3 : lod ? 7 : 26; for (let i = 0; i <= m; i++) { const f = i / m; rings.push({ p: at(f), r: (0.21 + 0.10 * Math.pow(1 - f, 6) + (f > 0.9 ? 0.07 : 0)) * (lod ? 1 : i % 2 ? 1.1 : 0.93) }); } b.set('bark'); b.tint(0.92, 0.82, 0.68); b.loft(rings, lod > 1 ? 5 : lod ? 7 : 11, { capEnd: true });
    b.set('leaf'); const [cx, cy, cz] = at(1), n = lod > 1 ? 18 : lod ? 30 : 46, S = lod > 1 ? 3 : lod ? 4 : 7;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, a = i * 2.39996 + R() * 0.3, el = 1.42 - 1.75 * Math.pow(f, 1.15) + (R() - 0.5) * 0.16, L = o.r * (0.82 + 0.3 * R()) * (f < 0.12 ? 0.8 : 1), dry = f > 0.86, sag = (dry ? 0.5 : 0.95) + 0.5 * R(), w = 0.46 + 0.10 * R(), c = Math.cos(a), s = Math.sin(a), cell = dry ? 3 : Math.floor(R() * 3), cu = (cell % 2) * 0.5, cv = Math.floor(cell / 2) * 0.5, tw = (R() - 0.5) * 0.7, k = dry ? [2.3, 1.45, 0.7] : [0.78 + 0.35 * R(), 0.80 + 0.35 * R(), 0.8];
      let x = 0.12, y = 0, P = []; for (let j = 0; j <= S; j++) { const e = el - sag * Math.pow(j / S, 1.5); P.push([x, y, e]); x += Math.cos(e) * L / S; y += Math.sin(e) * L / S; }
      const pt = (j, q) => { const [r, h, e] = P[j], u = q * w * (1 + 0.25 * Math.sin(j / S * 3)), up = -Math.abs(q) * 0.13, tz = Math.cos(tw) * u, ty = Math.sin(tw) * u + up * Math.cos(e), rr = r - up * Math.sin(e); return [cx + c * rr - s * tz, cy + h + ty, cz + s * rr + c * tz]; };
      for (let j = 0; j < S; j++) { const v0 = cv + 0.5 * j / S, v1 = cv + 0.5 * (j + 1) / S, sh = 0.62 + 0.38 * (j / S); for (const q of [-1, 1]) { const A = pt(j, 0), B = pt(j, q), C = pt(j + 1, q), D = pt(j + 1, 0), e = P[j][2], nx = -Math.sin(e) * c - s * q * 0.35, ny = Math.cos(e) + 0.35, nz = -Math.sin(e) * s + c * q * 0.35, l = Math.hypot(nx, ny, nz), N = [nx / l, ny / l, nz / l], um = cu + 0.25, uq = cu + 0.25 + q * 0.25; b.tint(k[0] * sh, k[1] * sh, k[2] * sh); [[A, um, v0], [B, uq, v0], [C, uq, v1], [A, um, v0], [C, uq, v1], [D, um, v1]].forEach(t => b.vert(...t[0], ...N, t[1], t[2])); } }
    }
    b.tint(1);
  }
  F.grow = function (K, detail) {
    const out = [], transfer = [], pack = (b, name, o) => { const f = K.finish(b), q = f.buckets; out.push(Object.assign({ name, bark: q.bark, leaf: q.leaf || q.leafX }, o)); transfer.push(...f.transfer); };
    F.KINDS.forEach((kd, ki) => {
      for (let v = 0; v < 2; v++) for (let lod = 0; lod < 3; lod++) {
        const b = new K.Builder(lod === 0 ? Math.min(2, detail + 1) : 0); let r = 0;
        if (kd.fir) (kd.fir.slim ? cypress : fir)(K, b, kd.fir, 40 + v * 9, lod); else if (kd.palm) palm(K, b, kd.palm, 60 + v * 9, lod); else if (kd.umb) umbrella(K, b, kd.umb, 80 + v * 9, lod);
        else {
          const sp = Object.assign({}, kd.sp);
          if (lod === 0 && detail < 2) { sp.leaves *= 0.8; sp.card *= 1.12; }
          if (lod === 1) { sp.levels = 3; sp.leaves = sp.leaves * (kd.id === 'small' ? 1.3 : 1.25); sp.card *= 1.75; sp.barkTo = 2; }
          if (lod === 2) { sp.levels = 3; sp.leaves = sp.leaves * 0.42; sp.card *= 2.7; sp.barkTo = 0; }
          if (kd.id === 'small' && lod) sp.levels = 3;
          r = K.tree(b, sp, 300 + ki * 31 + v * 7).r;
        }
        // its real height and reach, so it can be stretched to a surveyed tree's
        let h = 0, w = 0; Object.keys(b.bufs).forEach(k => { const B = b.bufs[k]; for (let i = 0; i < B.n; i++) { h = Math.max(h, B.p[i * 3 + 1]); w = Math.max(w, Math.hypot(B.p[i * 3], B.p[i * 3 + 2])); } });
        pack(b, kd.id + v, { kind: ki, v, lod, h, w, r });
      }
    });
    for (let lod = 0; lod < 2; lod++) { const b = new K.Builder(1); shrub(K, b, 77, lod); pack(b, 'shrub', { kind: -1, v: 0, lod, h: 1, w: 0.6 }); }
    return { trees: out, transfer };
  };

  // which kind a surveyed tree is drawn as: small ones ornamental, narrow tall ones often evergreen, the rest in clumps
  F.kindOf = (x, y, h, r) => {
    const n = EX.kit.vnoise(x * 0.018 + 7, y * 0.018 + 3), u = EX.kit.vnoise(x * 3.1 + 0.5, y * 3.1 + 0.5);
    if (h < 8.5) return u < 0.1 ? 4 : 3;
    if (r / h < 0.16 && u < 0.42 || u < 0.03) return 4;
    const k = n * 0.62 + u * 0.38; return h > 22 ? (k < 0.5 ? 1 : 2) : k < 0.4 ? 0 : k < 0.62 ? 2 : k < 0.75 ? 1 : 0;
  };
})(typeof self !== 'undefined' ? self : this);
