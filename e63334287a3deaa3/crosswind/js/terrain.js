/* Crosswind land. One height function (CW.roughHeight plus ridges, rolls, cliffs and the river bed) sampled on a 32 m grid:
   the grid is what is drawn and what ground() answers. It is drawn as one instanced draw of 32 x 32 patches whose size grows
   with distance (they morph into each other, so nothing pops). What grows on it is decided in the shader: irregular fields
   with hedges and tractor lines, forest with crowns, streets in the towns, roads, moor, rock, scree, snow and beaches.
   The fields are worked out the same way here in JS, so hedgerow trees and farms stand where the picture draws them.
   No THREE is touched until build(), so tests can load this in Node for the height alone. */
(function () {
  'use strict';
  const W = CW.World || (CW.World = {}), T = CW.Terrain = {}, L = CW.LAND, { clamp, smooth, lerp } = CW;
  const G = T.G = 32, N = T.N = 1537, X0 = T.X0 = -24576, Z0 = T.Z0 = -23808, SPAN = (N - 1) * G;

  // ---------------------------------------------------------------- noise
  const hash = T.hash = (i, j, s) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = T.noise = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy; };
  const fbm = T.fbm = (x, y, s, oct) => { let t = 0, a = 0.5, n = 0; for (let o = 0; o < oct; o++) { t += a * noise(x, y, s + o * 31); n += a; a *= 0.5; x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; } return t / n; };
  const ridged = (x, y, s, oct) => { let t = 0, a = 0.5, w = 1, n = 0; for (let o = 0; o < oct; o++) { let v = 1 - Math.abs(noise(x, y, s + o * 29) * 2 - 1); v *= v * w; w = clamp(v * 1.8, 0, 1); t += v * a; n += a; a *= 0.52; x = x * 2.07 + 3.1; y = y * 2.07 + 7.9; } return t / n; };

  // ---------------------------------------------------------------- the height
  const ends = []; for (const id of CW.FIELD_IDS) for (const e of CW.FIELDS[id].ends) ends.push(e);
  const lakeNear = (x, z) => { let k = 1; for (const q of L.lakes) { const c = Math.cos(q.rot), s = Math.sin(q.rot), a = ((x - q.x) * c + (z - q.z) * s) / q.rx, b = (-(x - q.x) * s + (z - q.z) * c) / q.rz; k *= smooth(1.0, 1.7, Math.sqrt(a * a + b * b)); } return k; };
  const pq = {};
  T.height = function (x, z) {
    // a pad's plane is carried one grid cell past its edge: the mesh's triangles that reach over the edge then lie in it too
    for (let i = 0; i < 4; i++) { const f = CW.FIELDS[CW.FIELD_IDS[i]]; if (Math.abs(x - f.x) > 2100 || Math.abs(z - f.z) > 2100) continue; f.uv(x, z, pq); if (Math.abs(pq.u) < f.pad.u + 46 && Math.abs(pq.v) < f.pad.v + 46) return f.elev + (f.rise ? f.rise * pq.u / f.len : 0); }
    let h = CW.roughHeight(x, z);
    const s = CW.shore(x, z); if (s < 0) return h;
    if (s < 45) return lerp(-0.6, h, s / 45);
    let pad = 1; for (let i = 0; i < 4; i++) { const w = CW.padAt(CW.FIELDS[CW.FIELD_IDS[i]], x, z); if (w > 0) pad *= 1 - w; }
    let near = 1e9; for (let i = 0; i < ends.length; i++) { const d = (x - ends[i].x) * (x - ends[i].x) + (z - ends[i].z) * (z - ends[i].z); if (d < near) near = d; } near = Math.sqrt(near);
    if (pad > 0) {
      const v = CW.along(L.valley, x, z), vk = 0.12 + 0.88 * smooth(v.b * 0.8, v.b + 800, v.d), mount = smooth(120, 800, h);
      let d = 0;
      if (mount > 0) d += mount * ((ridged(x / 1700, z / 1700, 3, 4) - 0.42) * 300 + (ridged(x / 430, z / 430, 17, 3) - 0.45) * 75);
      if (mount < 1) d += (1 - mount) * ((fbm(x / 700, z / 700, 41, 3) - 0.5) * 14 + (fbm(x / 170, z / 170, 43, 2) - 0.5) * 2.4);
      d *= pad * vk * smooth(0, 450, s) * lakeNear(x, z);
      const r = CW.along(L.river, x, z); if (r.d < r.b + 220) d *= smooth(r.b + 30, r.b + 220, r.d);
      d = Math.min(d, lerp(3, 1e3, smooth(2000, 3400, near)));
      h += d;
      // headlands: rock standing up out of the sea
      if (s < 600 && h < 70 && near > 2600) {
        const cl = smooth(0.52, 0.64, fbm(x / 2600, z / 2600, 57, 2)) * pad * smooth(2600, 3400, near);
        if (cl > 0) h = Math.max(h, lerp(h, (20 + 38 * noise(x / 420, z / 420, 59) + 5 * noise(x / 60, z / 60, 61)) * smooth(0, 55 + 40 * noise(x / 90, z / 90, 63), s) * (1 - 0.8 * smooth(220, 600, s)), cl));
      }
    }
    const r = CW.along(L.river, x, z); if (r.d < r.b + 40) h = Math.min(h, r.a - 1.6 + 6 * smooth(r.b + 6, r.b + 40, r.d));
    return h;
  };

  // ---------------------------------------------------------------- fields: the same sums as the shader's
  const TAB = 64, tab = T.tab = new Uint8Array(TAB * TAB * 4);
  { const r = CW.rand(9137); for (let i = 0; i < tab.length; i++) tab[i] = r() * 256; }
  const rnd = (a, b, c) => tab[((((b + 4096) & 63) * 64 + ((a + 4096) & 63)) * 4) + c] / 255;
  const BL = 1350, SW = 185, SL = 330;
  const fo = T.fieldOut = { edge: 0, type: 0, shade: 0, bx: 0, bz: 0, ang: 0, sx: 0, sz: 0, seedX: 0, seedZ: 0 };
  T.warpX = (x, z) => x + 55 * (Math.sin(z / 420) + Math.sin((x + z) / 910 + 1.7));
  T.warpZ = (x, z) => z + 55 * (Math.sin(x / 390 + 0.6) + Math.sin((x - z) / 1030));
  T.field = function (x, z) {
    const qx = T.warpX(x, z), qz = T.warpZ(x, z), ix = Math.floor(qx / BL), iz = Math.floor(qz / BL);
    let d1 = 1e9, d2 = 1e9, bx = 0, bz = 0, sx = 0, sz = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = ix + i, cz = iz + j, px = (cx + 0.12 + 0.76 * rnd(cx, cz, 0)) * BL, pz = (cz + 0.12 + 0.76 * rnd(cx, cz, 1)) * BL, d = Math.hypot(qx - px, qz - pz); if (d < d1) { d2 = d1; d1 = d; bx = cx; bz = cz; sx = px; sz = pz; } else if (d < d2) d2 = d; }
    const ang = (rnd(bx, bz, 2) - 0.5) * 1.5 + 0.35, c = Math.cos(ang), s = Math.sin(ang), lx = (qx - sx) * c + (qz - sz) * s, lz = -(qx - sx) * s + (qz - sz) * c;
    const fx = lx / SW, kb = bx * 17 + bz * 29; let k = Math.floor(fx); if (fx < k + (rnd(k, kb, 0) - 0.5) * 0.7) k--; else if (fx >= k + 1 + (rnd(k + 1, kb, 0) - 0.5) * 0.7) k++;
    const x0 = k + (rnd(k, kb, 0) - 0.5) * 0.7, x1 = k + 1 + (rnd(k + 1, kb, 0) - 0.5) * 0.7;
    const fz = lz / SL + rnd(k + 7, kb + 3, 1), mb = k * 13 + kb; let m = Math.floor(fz); if (fz < m + (rnd(m, mb, 2) - 0.5) * 0.7) m--; else if (fz >= m + 1 + (rnd(m + 1, mb, 2) - 0.5) * 0.7) m++;
    const z0 = m + (rnd(m, mb, 2) - 0.5) * 0.7, z1 = m + 1 + (rnd(m + 1, mb, 2) - 0.5) * 0.7;
    fo.edge = Math.min((fx - x0) * SW, (x1 - fx) * SW, (fz - z0) * SL, (z1 - fz) * SL, (d2 - d1) * 0.5);
    const ex = Math.min(fx - x0, x1 - fx) * SW, ez = Math.min(fz - z0, z1 - fz) * SL, eb = (d2 - d1) * 0.5;
    fo.hedge = rnd(ex < ez ? k : m + 3, ex < ez ? kb + 9 : mb + 9, 0) <= 0.62 || eb < Math.min(ex, ez);
    fo.type = rnd(m + 23, mb + 11, 3); fo.shade = rnd(m + 5, mb + 41, 1); fo.ang = ang; fo.seedX = sx; fo.seedZ = sz;
    return fo;
  };

  // ---------------------------------------------------------------- towns: a street grid turned to each town, a little bent
  T.TOWN = L.towns.map((t, i) => ({ t, ang: [0.32, -0.5, 0.9, 0.1, -0.2][i] || 0 }));
  T.BLOCK_A = 104; T.BLOCK_B = 68;

  // ---------------------------------------------------------------- roads, as segments the shader finds by cell
  const segs = T.segs = [];
  for (const r of L.roads) for (let i = 1; i < r.pts.length; i++) segs.push({ ax: r.pts[i - 1][0], az: r.pts[i - 1][1], bx: r.pts[i][0], bz: r.pts[i][1], w: r.w });
  T.roadDist = (x, z) => { let best = 1e9; for (let i = 0; i < segs.length; i++) { const s = segs[i], ex = s.bx - s.ax, ez = s.bz - s.az, t = clamp(((x - s.ax) * ex + (z - s.az) * ez) / (ex * ex + ez * ez), 0, 1), d = Math.hypot(x - s.ax - ex * t, z - s.az - ez * t) - s.w / 2; if (d < best) best = d; } return best; };

  // ---------------------------------------------------------------- where things grow (0..1 each), before the fine pattern
  const corridor = (x, z) => { let k = 1; for (const id of CW.FIELD_IDS) { const f = CW.FIELDS[id]; const q = f.uv(x, z, cq); const du = Math.max(0, Math.abs(q.u) - f.len / 2 - (id === 'highstone' ? 200 : 2600)), dv = Math.max(0, Math.abs(q.v) - (id === 'highstone' ? 60 : 170 + Math.max(0, Math.abs(q.u) - f.len / 2) * 0.09)); k *= smooth(0, 90, Math.hypot(du, dv)); } return k; };
  const cq = {};
  T.corridor = corridor;
  const land = { farm: 0, forest: 0, urban: 0, shore: 0 };
  T.landAt = function (x, z, h, slope) {
    const s = CW.shore(x, z); land.shore = s; land.farm = land.forest = land.urban = 0; if (s < 0) return land;
    const n1 = fbm(x / 900, z / 900, 71, 3), n2 = fbm(x / 2600, z / 2600, 73, 3);
    for (const t of L.towns) { const d = Math.hypot(x - t.x, z - t.z) / t.r + (n1 - 0.5) * 0.7; land.urban = Math.max(land.urban, 1 - smooth(0.82, 1.08, d)); }
    let woods = 0; for (const w of L.woods) woods = Math.max(woods, 1 - smooth(0.55, 1.1, Math.hypot(x - w.x, z - w.z) / w.r + (n1 - 0.5) * 0.8));
    let farms = 0; for (const f of L.farms) farms = Math.max(farms, 1 - smooth(0.85, 1.15, Math.hypot(x - f.x, z - f.z) / f.r + (n1 - 0.5) * 0.3));
    const upland = smooth(170, 330, h) * (1 - smooth(L.tree - 130, L.tree + 40, h + (n1 - 0.5) * 260));
    let forest = Math.max(woods * smooth(0.36, 0.5, n1 + 0.08), upland * smooth(0.4, 0.52, n2 * 0.5 + n1 * 0.5));
    forest = Math.max(forest, smooth(0.6, 0.66, fbm(x / 480, z / 480, 79, 3)) * (1 - 0.7 * farms));
    forest *= (1 - smooth(0.75, 1.05, slope)) * smooth(60, 220, s) * (1 - smooth(L.tree - 80, L.tree + 30, h));
    let farm = Math.max(farms, 1 - smooth(150 + 120 * n2, 300 + 120 * n2, h)) * (1 - smooth(0.2, 0.34, slope)) * smooth(90, 260, s);
    const clear = corridor(x, z);
    land.forest = forest * clear * (1 - land.urban); land.farm = farm * (1 - land.forest);
    let pad = 0; for (const id of CW.FIELD_IDS) pad = Math.max(pad, CW.padAt(CW.FIELDS[id], x, z));
    if (pad > 0.97) { land.farm = 0; land.urban = 0; }
    return land;
  };

  // ---------------------------------------------------------------- the grid
  let H = null;
  // the drawn height: the grid's own two triangles in each square
  T.at = function (x, z) {
    const fx = (x - X0) / G, fz = (z - Z0) / G; if (!H || fx < 0 || fz < 0 || fx >= N - 1 || fz >= N - 1) return T.height(x, z);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, o = j * N + i;
    return u + v <= 1 ? H[o] + (H[o + 1] - H[o]) * u + (H[o + N] - H[o]) * v : H[o + N + 1] + (H[o + N] - H[o + N + 1]) * (1 - u) + (H[o + 1] - H[o + N + 1]) * (1 - v);
  };
  W.height = T.at;

  const RD = 192, noiseSize = 512;
  let chunkAttr = null, mesh = null, uni = null;
  const tick = () => new Promise(r => setTimeout(r, 0));

  // tileable pictures the shader reads: patchiness at any scale, and tree crowns seen from above
  function noiseTex() {
    const M = noiseSize, d = new Uint8Array(M * M * 4);
    const pn = (x, y, P, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), h = (i, j) => hash(i % P, j % P, s), a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), e = h(xi + 1, yi + 1); return a + (b - a) * ux + (c - a) * uy + (a - b - c + e) * ux * uy; };
    const f = (x, y, P, s, oct) => { let t = 0, a = 0.5, n = 0; for (let o = 0; o < oct; o++) { const p = P << o; t += a * pn(x * p, y * p, p, s + o * 7); n += a; a *= 0.6; } return t / n; };
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const u = x / M, v = y / M, o = (y * M + x) * 4; d[o] = clamp((f(u, v, 6, 5, 6) - 0.5) * 1.7 + 0.5, 0, 1) * 255; d[o + 1] = clamp((f(u, v, 6, 105, 6) - 0.5) * 1.7 + 0.5, 0, 1) * 255; d[o + 2] = clamp((f(u, v, 12, 205, 5) - 0.5) * 1.8 + 0.5, 0, 1) * 255; d[o + 3] = hash(x, y, 9) * 255; }
    return dataTex(d, M);
  }
  function crownTex() {
    const M = 256, C = 18, hgt = new Float32Array(M * M), tint = new Float32Array(M * M), d = new Uint8Array(M * M * 4), cell = M / C;
    for (let cy = 0; cy < C; cy++) for (let cx = 0; cx < C; cx++) {
      const px = (cx + 0.15 + 0.7 * hash(cx, cy, 201)) * cell, py = (cy + 0.15 + 0.7 * hash(cx, cy, 202)) * cell, r = cell * (0.55 + 0.35 * hash(cx, cy, 203)), top = 0.6 + 0.4 * hash(cx, cy, 204), tn = hash(cx, cy, 205);
      for (let y = Math.floor(py - r); y <= py + r; y++) for (let x = Math.floor(px - r); x <= px + r; x++) { const q = ((x - px) ** 2 + (y - py) ** 2) / (r * r); if (q >= 1) continue; const i = (y + M) % M * M + (x + M) % M, h = Math.sqrt(1 - q) * top * (0.82 + 0.36 * noise(x * 0.35, y * 0.35, 207)); if (h > hgt[i]) { hgt[i] = h; tint[i] = tn; } }
    }
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const i = y * M + x, o = i * 4, dx = hgt[y * M + (x + 1) % M] - hgt[y * M + (x + M - 1) % M], dy = hgt[(y + 1) % M * M + x] - hgt[(y + M - 1) % M * M + x]; d[o] = clamp(0.5 - dx * 1.6, 0, 1) * 255; d[o + 1] = clamp(0.5 - dy * 1.6, 0, 1) * 255; d[o + 2] = hgt[i] * 255; d[o + 3] = tint[i] * 255; }
    return dataTex(d, M);
  }
  function dataTex(d, M) { const t = new THREE.DataTexture(d, M, M, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = [2, 4, 8][CW.S.quality]; t.needsUpdate = true; return t; }
  function plain(d, w, h, type, format, filter) { const t = new THREE.DataTexture(d, w, h, format || THREE.RGBAFormat, type || THREE.UnsignedByteType); t.minFilter = t.magFilter = filter || THREE.NearestFilter; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true; return t; }

  function roadTex() {
    const data = new Float32Array(segs.length * 2 * 4);
    segs.forEach((s, i) => { data.set([s.ax, s.az, s.bx, s.bz], i * 4); data.set([s.w / 2, 0, 0, 0], (segs.length + i) * 4); });
    const cell = SPAN / RD, idx = new Uint8Array(RD * RD * 4).fill(255);
    for (let j = 0; j < RD; j++) for (let i = 0; i < RD; i++) {
      const x = X0 + (i + 0.5) * cell, z = Z0 + (j + 0.5) * cell; let n = 0;
      for (let k = 0; k < segs.length && n < 4; k++) { const s = segs[k], ex = s.bx - s.ax, ez = s.bz - s.az, t = clamp(((x - s.ax) * ex + (z - s.az) * ez) / (ex * ex + ez * ez), 0, 1); if (Math.hypot(x - s.ax - ex * t, z - s.az - ez * t) < cell * 0.71 + s.w / 2 + 12) idx[(j * RD + i) * 4 + n++] = k; }
    }
    return { seg: plain(data, segs.length, 2, THREE.FloatType), cell: plain(idx, RD, RD) };
  }

  T.build = async function (part) {
    H = T.H = new Float32Array(N * N);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) H[j * N + i] = T.height(X0 + i * G, Z0 + j * G);
      if ((j & 127) === 127) { part(0.6 * j / N); await tick(); }
    }
    // normals, and how far each spot lies below its neighbourhood (gullies are darker)
    const nd = new Uint8Array(N * N * 4), cl = v => clamp(v, 0, N - 1) | 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const o = j * N + i, dx = (H[j * N + cl(i + 1)] - H[j * N + cl(i - 1)]) / (2 * G), dz = (H[cl(j + 1) * N + i] - H[cl(j - 1) * N + i]) / (2 * G), l = Math.sqrt(dx * dx + 1 + dz * dz);
      const av = (H[j * N + cl(i + 4)] + H[j * N + cl(i - 4)] + H[cl(j + 4) * N + i] + H[cl(j - 4) * N + i]) / 4;
      nd[o * 4] = (-dx / l * 0.5 + 0.5) * 255; nd[o * 4 + 1] = (-dz / l * 0.5 + 0.5) * 255; nd[o * 4 + 2] = clamp(0.5 + (H[o] - av) / 40, 0, 1) * 255; nd[o * 4 + 3] = 255;
    }
    part(0.65); await tick();
    const M = 1024, cell = SPAN / M, ld = new Uint8Array(M * M * 4);
    for (let j = 0; j < M; j++) {
      for (let i = 0; i < M; i++) {
        const x = X0 + (i + 0.5) * cell, z = Z0 + (j + 0.5) * cell, h = T.at(x, z), sl = Math.hypot(T.at(x + 24, z) - T.at(x - 24, z), T.at(x, z + 24) - T.at(x, z - 24)) / 48, q = T.landAt(x, z, h, sl), o = (j * M + i) * 4;
        ld[o] = q.farm * 255; ld[o + 1] = q.forest * 255; ld[o + 2] = q.urban * 255; ld[o + 3] = clamp(q.shore / 2 + 20, 0, 255);
      }
      if ((j & 127) === 127) { part(0.65 + 0.3 * j / M); await tick(); }
    }
    T.land = ld; T.LM = M;
    const hTex = plain(H, N, N, THREE.FloatType, THREE.RedFormat);
    W.U.tHeight.value = hTex; W.U.uDom.value.set(X0, Z0, 1 / G, N);
    const nTex = plain(nd, N, N, THREE.UnsignedByteType, THREE.RGBAFormat, THREE.LinearFilter); nTex.generateMipmaps = true; nTex.minFilter = THREE.LinearMipmapLinearFilter; nTex.anisotropy = 4;
    const lTex = plain(ld, M, M, THREE.UnsignedByteType, THREE.RGBAFormat, THREE.LinearFilter); lTex.generateMipmaps = true; lTex.minFilter = THREE.LinearMipmapLinearFilter;
    nTex.needsUpdate = lTex.needsUpdate = true;
    makeMesh(nTex, lTex);
    makeTree();
  };

  // ---------------------------------------------------------------- the patches
  const QUADS = 32, TOP = 4, MAXC = 700;
  let tree = null, K = 1.5, nSel = 0;
  function makeTree() {
    tree = [];
    for (let l = 0; l <= TOP; l++) {
      const n = 48 >> l, size = QUADS * G << l, lo = new Float32Array(n * n), hi = new Float32Array(n * n);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        let a = 1e9, b = -1e9;
        if (l === 0) { for (let y = 0; y <= QUADS; y++) for (let x = 0; x <= QUADS; x++) { const h = H[(j * QUADS + y) * N + i * QUADS + x]; if (h < a) a = h; if (h > b) b = h; } }
        else { const p = tree[l - 1]; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const o = (j * 2 + y) * p.n + i * 2 + x; a = Math.min(a, p.lo[o]); b = Math.max(b, p.hi[o]); } }
        lo[j * n + i] = a; hi[j * n + i] = b;
      }
      tree.push({ n, size, lo, hi });
    }
  }
  const frustum = { f: null, m: null, box: null };
  let camX = 0, camZ = 0, alt = 0;
  function pick(l, i, j) {
    const t = tree[l], o = j * t.n + i, x = X0 + i * t.size, z = Z0 + j * t.size;
    if (t.hi[o] < -20) return;      // all sea bed: the water covers it
    frustum.box.min.set(x, t.lo[o] - t.size * 0.04 - 4, z); frustum.box.max.set(x + t.size, t.hi[o] + 4, z + t.size);
    const dx = Math.max(x - camX, 0, camX - x - t.size), dz = Math.max(z - camZ, 0, camZ - z - t.size);
    if (l > 0 && dx * dx + dz * dz + alt * alt < t.size * t.size * K * K) { for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) pick(l - 1, i * 2 + a, j * 2 + b); return; }
    if (!frustum.f.intersectsBox(frustum.box) || nSel >= MAXC) return;
    const a = chunkAttr.array; a[nSel * 4] = x; a[nSel * 4 + 1] = z; a[nSel * 4 + 2] = t.size; a[nSel * 4 + 3] = l === TOP ? 0 : 1; nSel++;
  }
  T.update = function (cam) {
    if (!mesh) return;
    camX = cam.position.x; camZ = cam.position.z; alt = Math.max(0, cam.position.y - Math.max(0, T.at(camX, camZ)));
    frustum.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.f.setFromProjectionMatrix(frustum.m);
    nSel = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) pick(TOP, i, j);
    mesh.geometry.instanceCount = nSel; chunkAttr.needsUpdate = true; uni.uLod.value.set(camX, camZ, alt, K);
  };

  const C = hex => ({ value: CW.lin(hex) });
  function makeMesh(nTex, lTex) {
    frustum.f = new THREE.Frustum(); frustum.m = new THREE.Matrix4(); frustum.box = new THREE.Box3();
    K = [1.0, 1.3, 1.6][CW.S.quality];
    const pos = [], idx = [], n = QUADS + 1;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pos.push(i, 0, j);
    for (let j = 0; j < QUADS; j++) for (let i = 0; i < QUADS; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
    // a skirt round the edge hides any crack between patches
    const edge = []; for (let i = 0; i < QUADS; i++) edge.push(i); for (let j = 0; j < QUADS; j++) edge.push(j * n + QUADS); for (let i = QUADS; i > 0; i--) edge.push(QUADS * n + i); for (let j = QUADS; j > 0; j--) edge.push(j * n);
    const base = pos.length / 3; for (const v of edge) pos.push(pos[v * 3], -1, pos[v * 3 + 2]);
    for (let i = 0; i < edge.length; i++) { const k = (i + 1) % edge.length; idx.push(edge[i], edge[k], base + i, edge[k], base + k, base + i); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((v, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
    chunkAttr = new THREE.InstancedBufferAttribute(new Float32Array(MAXC * 4), 4); chunkAttr.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aChunk', chunkAttr); g.instanceCount = 0;

    const road = roadTex(), tabTex = plain(tab, TAB, TAB);
    const pads = CW.FIELD_IDS.map(id => { const f = CW.FIELDS[id]; return new THREE.Vector4(f.x, f.z, f.dir.x, f.dir.z); }), padH = CW.FIELD_IDS.map(id => { const f = CW.FIELDS[id]; return new THREE.Vector4(f.len / 2, f.wid / 2, f.pad.u, f.pad.v); });
    const towns = T.TOWN.map(q => new THREE.Vector4(q.t.x, q.t.z, q.t.r, q.ang));
    uni = {
      tHeight: W.U.tHeight, uDom: W.U.uDom, tNorm: { value: nTex }, tLand: { value: lTex }, tNz: { value: noiseTex() }, tCrown: { value: crownTex() }, tTab: { value: tabTex }, tSeg: { value: road.seg }, tCell: { value: road.cell },
      uLod: { value: new THREE.Vector4() }, uPad: { value: pads }, uPadH: { value: padH }, uTown: { value: towns }, uWet: W.U.uWet, uNight: W.U.uNight, uEmis: W.U.uEmis,
      cPasture: C('#68773f'), cMeadow: C('#767f46'), cWheat: C('#768647'), cBarley: C('#a0985e'), cPlough: C('#6B5440'), cRape: C('#b3a53e'), cHedge: C('#3f5429'), cLane: C('#9a8a6b'),
      cLeaf: C('#4b602f'), cFir: C('#354b33'), cMoor: C('#7A7048'), cRock: C('#77736C'), cRock2: C('#5c554d'), cScree: C('#8E887D'), cSnow: C('#E9EEF3'), cSand: C('#C9B78F'), cWetSand: C('#8C7B5E'),
      cRoad: C('#56585a'), cPaint: C('#cfd0c6'), cStreet: C('#6c6c6a'), cYard: C('#8c8578'), cGarden: C('#66753f'), cRiver: C('#4b4a3a')
    };
    const m = new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0 });
    m.envMapIntensity = 0.85;
    m.onBeforeCompile = function (sh) {
      THREE.Material.prototype.onBeforeCompile.call(this, sh); Object.assign(sh.uniforms, uni);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VS_PARS).replace('#include <begin_vertex>', VS_MAIN);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FS_PARS)
        .replace('#include <map_fragment>', FS_COLOR).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tRough;')
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(tN, 0.0)).xyz);')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += tGlow;');
    };
    m.customProgramCacheKey = () => 'cw-terrain';
    mesh = new THREE.Mesh(g, m); mesh.name = 'terrain'; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.renderOrder = -5; W.scene.add(mesh); T.mesh = mesh;
  }

  const VS_PARS = `
    attribute vec4 aChunk; uniform sampler2D tHeight; uniform vec4 uDom, uLod; varying vec3 vP;
    float tH(ivec2 i){ return texelFetch(tHeight, clamp(i, ivec2(0), ivec2(int(uDom.w) - 1)), 0).r; }`;
  const VS_MAIN = `
    float step_ = aChunk.z / ${QUADS}.0; vec2 gp = position.xz, w = aChunk.xy + gp * step_;
    float d = length(vec3(w.x - uLod.x, uLod.z, w.y - uLod.y)), mo = smoothstep(aChunk.z * uLod.w * 1.5, aChunk.z * uLod.w * 1.95, d) * aChunk.w;
    w -= mod(gp, 2.0) * mo * step_;
    vec2 g = (w - uDom.xy) * uDom.z; ivec2 i = ivec2(floor(g)); vec2 f = g - vec2(i);
    float h = mix(mix(tH(i), tH(i + ivec2(1, 0)), f.x), mix(tH(i + ivec2(0, 1)), tH(i + ivec2(1, 1)), f.x), f.y);
    vec3 transformed = vec3(w.x, h + position.y * (aChunk.z * 0.03 + 3.0), w.y);
    vP = transformed;`;

  const FS_PARS = `
    varying vec3 vP;
    uniform sampler2D tNorm, tLand, tNz, tCrown, tTab, tSeg, tCell; uniform vec4 uDom, uPad[4], uPadH[4], uTown[5]; uniform float uWet, uNight, uEmis;
    uniform vec3 cPasture, cMeadow, cWheat, cBarley, cPlough, cRape, cHedge, cLane, cLeaf, cFir, cMoor, cRock, cRock2, cScree, cSnow, cSand, cWetSand, cRoad, cPaint, cStreet, cYard, cGarden, cRiver;
    float tRough = 0.93; vec3 tN, tGlow = vec3(0.0);
    vec4 rnd(ivec2 c){ return texelFetch(tTab, (c + 4096) & 63, 0); }
    // how much of a line this pixel holds: d from its middle, half its width, fw the pixel's size on the ground
    float line(float d, float half_, float fw){ return clamp((half_ + fw * 0.5 - d) / fw, 0.0, 1.0) * clamp(2.0 * half_ / fw + 0.25, 0.0, 1.0); }
    void field(vec2 p, float fw, float farm, out vec3 col, out float hedge){
      vec2 q = p + 55.0 * vec2(sin(p.y / 420.0) + sin((p.x + p.y) / 910.0 + 1.7), sin(p.x / 390.0 + 0.6) + sin((p.x - p.y) / 1030.0));
      ivec2 ib = ivec2(floor(q / ${BL}.0)), b = ib; float d1 = 1e9, d2 = 1e9; vec2 sd = vec2(0.0);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { ivec2 c = ib + ivec2(i, j); vec2 s = (vec2(c) + 0.12 + 0.76 * rnd(c).xy) * ${BL}.0; float d = distance(q, s); if (d < d1) { d2 = d1; d1 = d; b = c; sd = s; } else if (d < d2) d2 = d; }
      float ang = (rnd(b).z - 0.5) * 1.5 + 0.35; vec2 cs = vec2(cos(ang), sin(ang)), r = q - sd, l = vec2(dot(r, cs), dot(r, vec2(-cs.y, cs.x)));
      float fx = l.x / ${SW}.0; int kb = b.x * 17 + b.y * 29, k = int(floor(fx)); if (fx < float(k) + (rnd(ivec2(k, kb)).x - 0.5) * 0.7) k--; else if (fx >= float(k + 1) + (rnd(ivec2(k + 1, kb)).x - 0.5) * 0.7) k++;
      float x0 = float(k) + (rnd(ivec2(k, kb)).x - 0.5) * 0.7, x1 = float(k + 1) + (rnd(ivec2(k + 1, kb)).x - 0.5) * 0.7;
      float fz = l.y / ${SL}.0 + rnd(ivec2(k + 7, kb + 3)).y; int mb = k * 13 + kb, m = int(floor(fz)); if (fz < float(m) + (rnd(ivec2(m, mb)).z - 0.5) * 0.7) m--; else if (fz >= float(m + 1) + (rnd(ivec2(m + 1, mb)).z - 0.5) * 0.7) m++;
      float z0 = float(m) + (rnd(ivec2(m, mb)).z - 0.5) * 0.7, z1 = float(m + 1) + (rnd(ivec2(m + 1, mb)).z - 0.5) * 0.7;
      float ex = min(fx - x0, x1 - fx) * ${SW}.0, ez = min(fz - z0, z1 - fz) * ${SL}.0, eb = (d2 - d1) * 0.5, e = min(min(ex, ez), eb);
      float ty = rnd(ivec2(m + 23, mb + 11)).w, sh = rnd(ivec2(m + 5, mb + 41)).y;
      col = ty < 0.3 ? cPasture : ty < 0.45 ? cMeadow : ty < 0.65 ? cWheat : ty < 0.82 ? cBarley : ty < 0.965 ? cPlough : cRape;
      col *= 0.84 + 0.34 * sh;
      // drilled rows and tractor lines along the long side
      float crop = step(0.45, ty), t24 = abs(fract(l.x / 24.0) - 0.5) * 24.0, fwx = fw;
      col *= 1.0 - crop * 0.2 * line(abs(t24 - 1.0), 0.35, fwx) ;
      float rows = sin(l.x * 6.2831853 / (crop > 0.5 ? 6.0 : 11.0)); col *= 1.0 + 0.055 * rows * clamp(1.5 - fw * 0.45, 0.0, 1.0);
      // the margin: hedge on most edges, a paler headland on the rest, a lane along some block edges
      float hasH = step(rnd(ivec2(ex < ez ? k : m + 3, ex < ez ? kb + 9 : mb + 9)).x, 0.62);
      col = mix(col, cPasture * 0.9, line(e, 7.0, fw) * 0.5);
      hedge = line(e, 1.4, fw) * max(hasH, step(eb, min(ex, ez)));
      if (rnd(b + ivec2(31, 7)).w > 0.55) col = mix(col, cLane, line(eb, 2.2, fw));
    }
    vec3 road(vec2 p, float fw, vec3 col, inout float rough){
      vec2 g = (p - uDom.xy) / ((uDom.w - 1.0) / uDom.z); if (g.x < 0.0 || g.y < 0.0 || g.x >= 1.0 || g.y >= 1.0) return col;
      vec4 c = texelFetch(tCell, ivec2(g * ${RD}.0), 0) * 255.0;
      for (int n = 0; n < 4; n++) {
        int i = int(c[n] + 0.5); if (i > 254) break;
        vec4 s = texelFetch(tSeg, ivec2(i, 0), 0); float hw = texelFetch(tSeg, ivec2(i, 1), 0).r;
        vec2 e = s.zw - s.xy, r = p - s.xy; float len = length(e), t = clamp(dot(r, e) / (len * len), 0.0, 1.0), d = length(r - e * t), along = t * len;
        if (d > hw + 9.0 + fw) continue;
        col = mix(col, cLane * 0.8, line(d, hw + 3.0, fw) * 0.8);                                   // verges
        float on = line(d, hw, fw); vec3 tar = cRoad;
        float dash = step(fract(along / 12.0), 0.45);
        if (hw > 9.0) { tar = mix(tar, cGarden * 0.8, line(d, 1.1, fw)); tar = mix(tar, cPaint, line(abs(d - hw + 1.0), 0.18, fw)); tar = mix(tar, cPaint, line(abs(d - 6.0), 0.14, fw) * dash); }
        else { tar = mix(tar, cPaint, line(d, 0.14, fw) * dash); tar = mix(tar, cPaint, line(abs(d - hw + 0.4), 0.1, fw)); }
        col = mix(col, tar, on); rough = mix(rough, 0.82, on);
        if (uNight > 0.01 && hw > 6.0) { float lamp = line(length(vec2(mod(along, 46.0) - 23.0, d - hw - 1.0)), 1.6, fw); tGlow += vec3(1.0, 0.55, 0.18) * (lamp * uNight * 2.2 + on * uNight * 0.02); }
      }
      return col;
    }`;

  const FS_COLOR = `
    {
      vec2 p = vP.xz; float h = vP.y, dist = distance(vP, cameraPosition);
      float fw = max(length(fwidth(p)) * 0.6, 0.02);
      vec2 uv = ((p - uDom.xy) * uDom.z + 0.5) / uDom.w;
      vec3 nt = texture2D(tNorm, uv).xyz; vec2 nxz = nt.xy * 2.0 - 1.0; vec3 n = vec3(nxz.x, sqrt(max(0.04, 1.0 - dot(nxz, nxz))), nxz.y);
      vec4 n3 = texture2D(tNz, p / 6100.0), n2 = texture2D(tNz, p / 830.0 + 0.37), n1 = texture2D(tNz, p / 97.0 + 0.11), n0 = texture2D(tNz, p / 11.0);
      vec2 jit = (vec2(n1.r, n1.g) - 0.5) * 70.0 + (vec2(n2.b, n2.r) - 0.5) * 90.0;
      vec4 lnd = texture2D(tLand, ((p + jit) - uDom.xy) * uDom.z / (uDom.w - 1.0));
      float shore = (texture2D(tLand, uv).a * 255.0 - 20.0) * 2.0;
      float slope = 1.0 - n.y;                                  // 0.13 is 30 degrees, 0.21 38 degrees
      // grass and moor underneath everything
      vec3 col = mix(cPasture, cMeadow, smoothstep(0.35, 0.65, n2.g));
      col = mix(col, cMoor, smoothstep(330.0, 760.0, h + (n2.r - 0.5) * 420.0));
      col *= 0.82 + 0.36 * n1.b;
      col = mix(col, cBarley * 0.8, smoothstep(0.62, 0.8, n2.r) * 0.35);
      vec2 bump = vec2(n0.r - 0.5, n0.g - 0.5) * 0.14 * clamp(1.6 - fw, 0.0, 1.0);
      // farmland
      float farm = smoothstep(0.35, 0.65, lnd.r), hedge = 0.0;
      if (farm > 0.001) { vec3 fc; float hg; field(p, fw, farm, fc, hg); col = mix(col, fc * (0.9 + 0.2 * n1.r), farm); hedge = hg * farm; }
      col = mix(col, cHedge * (0.7 + 0.7 * n0.b), hedge * (0.35 + 0.65 * smoothstep(0.3, 0.6, n0.r * 0.5 + n1.g * 0.5)));      // thick here, thin there
      // the towns: streets, yards, gardens
      // the edge of a town is frayed: streets run out into the fields and fields reach in
      float fray = ((n1.r - 0.5) * 0.8 + (n2.g - 0.5) * 0.9) * step(0.02, lnd.b) * (1.0 - smoothstep(0.7, 0.98, lnd.b));
      float urban = smoothstep(0.3, 0.6, lnd.b + fray);
      if (urban > 0.001) {
        for (int i = 0; i < 5; i++) {
          vec4 t = uTown[i]; vec2 r = p - t.xy; if (dot(r, r) > t.z * t.z * 1.9) continue;
          vec2 cs = vec2(cos(t.w), sin(t.w)), l = vec2(dot(r, cs), dot(r, vec2(-cs.y, cs.x))); l += vec2(14.0 * sin(l.y / 170.0), 10.0 * sin(l.x / 210.0));
          vec2 c = floor(l / vec2(${T.BLOCK_A}.0, ${T.BLOCK_B}.0)), f = l - c * vec2(${T.BLOCK_A}.0, ${T.BLOCK_B}.0);
          float sx = min(f.x, ${T.BLOCK_A}.0 - f.x), sz = min(f.y, ${T.BLOCK_B}.0 - f.y), sd = min(sx, sz);
          vec2 lot = floor(f / vec2(13.0, 17.0)); vec4 rr = rnd(ivec2(c * 7.0 + lot));
          vec3 yard = rr.x < 0.55 ? cGarden * (0.75 + 0.5 * rr.y) : cYard * (0.7 + 0.6 * rr.z);
          yard = mix(yard, mix(cGarden, cYard, 0.45), clamp(fw / 9.0 - 0.3, 0.0, 1.0));
          float core = 1.0 - smoothstep(0.25, 0.45, length(r) / t.z);
          yard = mix(yard, cStreet * (1.15 + 0.3 * rr.y), core * 0.75);
          float st = line(sd, 5.0, fw), pave = line(sd, 8.0, fw);
          vec3 u = mix(yard, cYard * 1.1, pave); u = mix(u, cStreet * 0.8, st); u = mix(u, cPaint * 0.8, line(sd, 0.12, fw) * step(8.0, max(sx, sz)) * step(0.5, fract((f.x + f.y) / 8.0)));
          col = mix(col, u * (0.9 + 0.2 * n1.g), urban);
          if (uNight > 0.01) {
            float along = sx < sz ? f.y : f.x, lamp = line(length(vec2(mod(along, 31.0) - 15.5, sd - 5.5)), 1.3, fw);
            float wide = st * 0.05 + lamp * 1.9; tGlow += urban * uNight * (vec3(1.0, 0.56, 0.2) * wide + vec3(1.0, 0.8, 0.55) * line(length(f - vec2(30.0, 24.0) - rr.xy * 30.0), 2.0, fw) * step(0.6, rr.w) * 0.8);
          }
          break;
        }
      }
      // forest: crowns with their own light and shade, ragged edges
      float wood = smoothstep(0.42, 0.56, lnd.g + (n1.g - 0.5) * 0.5 + (n0.r - 0.5) * 0.16);
      if (wood > 0.001) {
        vec4 cr = texture2D(tCrown, p / 148.0), cr2 = texture2D(tCrown, p / 61.0 + 0.3);
        float fir = smoothstep(340.0, 560.0, h + (n2.g - 0.5) * 500.0); fir = max(fir, smoothstep(0.62, 0.72, n3.g));
        vec3 leaf = mix(cLeaf, cFir, fir) * (0.66 + 0.62 * cr.a) * (0.85 + 0.3 * n1.r) * (0.5 + 0.7 * smoothstep(0.0, 0.75, cr.b));
        leaf = mix(leaf, mix(cLeaf, cFir, fir) * 0.92, clamp(fw / 9.0 - 0.25, 0.0, 0.75));
        leaf = mix(leaf, cGarden * 0.8, smoothstep(0.7, 0.76, n1.b) * step(0.5, n2.g) * 0.8);       // clearings
        col = mix(col, leaf, wood);
        bump = mix(bump, ((cr.rg - 0.5) * 2.6 + (cr2.rg - 0.5) * 0.9) * clamp(1.4 - fw / 12.0, 0.15, 1.0), wood);
      }
      // the mountain: rock on the steep, scree below it, snow above the line
      float rock = smoothstep(0.17, 0.26, slope + (n1.r - 0.5) * 0.14 + (n0.g - 0.5) * 0.05) ;
      rock = max(rock, smoothstep(1180.0, 1420.0, h + (n2.r - 0.5) * 500.0) * 0.8);
      float scree = smoothstep(0.1, 0.17, slope + (n2.g - 0.5) * 0.12) * smoothstep(420.0, 800.0, h + (n1.g - 0.5) * 300.0) * (1.0 - wood * 0.85);
      if (scree > 0.001) col = mix(col, cScree * (0.75 + 0.5 * n1.b) * (0.85 + 0.3 * n0.r), scree * (1.0 - rock) * smoothstep(0.3, 0.6, n1.g));
      if (rock > 0.001) {
        // strata that stay level on the face, and cracks down it
        vec4 s1 = texture2D(tNz, vec2((p.x + p.y) / 210.0, h / 46.0)), s2 = texture2D(tNz, vec2((p.x - p.y) / 33.0, h / 140.0));
        vec3 rc = mix(cRock, cRock2, smoothstep(0.35, 0.65, s1.r)) * (0.72 + 0.56 * s2.g) * (0.85 + 0.3 * n1.b);
        col = mix(col, rc, rock); bump = mix(bump, (vec2(s2.r, s1.g) - 0.5) * 1.1 * clamp(1.5 - fw / 14.0, 0.2, 1.0), rock);
      }
      float north = smoothstep(0.0, 0.35, -n.z), line_ = mix(${L.snow}.0, ${L.snowNorth}.0, north) + (n2.b - 0.5) * 340.0 + (n1.r - 0.5) * 130.0 + (nt.z - 0.5) * 320.0;
      float snow = smoothstep(line_ - 35.0, line_ + 60.0, h) * (1.0 - smoothstep(0.24, 0.34, slope + (n1.g - 0.5) * 0.14));
      col = mix(col, cSnow * (0.92 + 0.12 * n1.b), snow); bump *= 1.0 - 0.8 * snow;
      // gullies darker, spurs lighter: it gives the hills their shape in flat light
      col *= 1.0 + (nt.z - 0.5) * 0.9 * smoothstep(100.0, 500.0, h);
      // the shore: wet sand, dry sand, rock under cliffs
      float beach = (1.0 - smoothstep(12.0, 48.0, shore + (n1.r - 0.5) * 50.0 + (n2.g - 0.5) * 60.0)) * (1.0 - smoothstep(4.5, 7.0, h));
      if (h < 9.0 && beach > 0.001) col = mix(col, mix(cWetSand, cSand * (0.9 + 0.2 * n0.b), smoothstep(0.35, 1.5, h + (n1.g - 0.5))), beach);
      if (h < -0.3) col = cWetSand * 0.7;
      col = road(p, fw, col, tRough);
      // the fields round the runways: mown in strips beside them
      for (int i = 0; i < 4; i++) {
        vec4 f = uPad[i], s = uPadH[i]; vec2 r = p - f.xy; float u = dot(r, f.zw), v = dot(r, vec2(-f.w, f.z));
        float du = abs(u) - s.z, dv = abs(v) - s.w, out_ = max(du, dv);
        if (out_ > 30.0) continue;
        float in_ = 1.0 - smoothstep(-12.0, 8.0, out_ + (n1.g - 0.5) * 30.0);
        vec3 gr = (i == 2 ? mix(cMoor, cMeadow, 0.55) : i == 3 ? mix(cPasture, cMoor, 0.35) : cPasture) * (0.82 + 0.3 * n1.b) * (0.9 + 0.2 * n0.r) * mix(1.0, 0.9 + 0.2 * n2.r, 0.8);
        float mown = 1.0 - smoothstep(s.y + 34.0, s.y + 38.0, abs(v)); mown *= 1.0 - smoothstep(s.x + 60.0, s.x + 66.0, abs(u));
        if (i != 2) gr = mix(gr, mix(cMeadow, cBarley, 0.3) * (0.93 + 0.14 * step(0.5, fract(v / 9.0 + 0.25)) * clamp(2.0 - fw / 3.0, 0.0, 1.0)) * (0.9 + 0.2 * n0.g), mown);
        if (i == 2) gr = mix(gr, cLane * (0.8 + 0.4 * n0.b), (1.0 - smoothstep(s.y + 2.0, s.y + 9.0, abs(v) + (n1.r - 0.5) * 8.0)) * (1.0 - smoothstep(s.x, s.x + 30.0, abs(u))) * 0.75);
        col = mix(col, gr, in_);
      }
      col *= (0.9 + 0.2 * n3.r) * (0.93 + 0.14 * n0.b);
      // wet ground: darker and shinier
      col *= 1.0 - 0.28 * uWet * (1.0 - snow); tRough = mix(tRough, 0.55, uWet * (1.0 - wood) * (1.0 - rock) * 0.6);
      diffuseColor.rgb = col;
      tN = normalize(n + vec3(bump.x, 0.0, bump.y));
      tGlow *= uEmis / 2.6;
    }`;

  // ---------------------------------------------------------------- what is under a wheel
  T.ground = function (x, z, out) {
    const fx = (x - X0) / G, fz = (z - Z0) / G, h = T.at(x, z), w = CW.waterAt(x, z, h);
    out.h = h;
    if (w > h) { out.h = w; out.nx = out.nz = 0; out.ny = 1; out.surface = 'water'; return out; }
    let dx, dz;
    if (H && fx >= 0 && fz >= 0 && fx < N - 1 && fz < N - 1) { const i = fx | 0, j = fz | 0, o = j * N + i; if (fx - i + fz - j <= 1) { dx = (H[o + 1] - H[o]) / G; dz = (H[o + N] - H[o]) / G; } else { dx = (H[o + N + 1] - H[o + N]) / G; dz = (H[o + N + 1] - H[o + 1]) / G; } }
    else { dx = (T.at(x + 8, z) - T.at(x - 8, z)) / 16; dz = (T.at(x, z + 8) - T.at(x, z - 8)) / 16; }
    const l = Math.sqrt(dx * dx + 1 + dz * dz); out.nx = -dx / l; out.ny = 1 / l; out.nz = -dz / l;
    let s = CW.fieldSurface(x, z);
    if (!s) { const sl = Math.hypot(dx, dz); s = h > CW.LAND.snow ? 'snow' : sl > 0.7 || h > 1300 ? 'rock' : h < 4.5 && CW.shore(x, z) < 70 ? 'sand' : T.roadDist(x, z) < 0 ? 'asphalt' : 'grass'; }
    out.surface = s; return out;
  };
})();
