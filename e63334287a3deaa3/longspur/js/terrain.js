/*
 * Longspur: drawing the ground, the far country and the river.
 *
 * THE GROUND is one draw call. A small square of 16 x 16 cells is drawn many times (instancing); each copy is told where
 * it lies and how big its cells are (2 m beside you, doubling with distance: 4, 8 ... 256 m). Which squares to draw
 * comes from walking a quadtree of the map each frame (select). The vertex shader reads the heights straight from a
 * picture of land.H, and as a square nears the end of its range its odd vertices slide onto their even neighbours, so
 * it turns into the coarser square before that one takes over: no popping. A short skirt round each square hides the
 * hairline gaps that are left.
 *
 * Its colour is worked out per pixel (lsGround) from: the land's normal, hollows, trails (tN, a 2 m picture), what
 * grows / wet banks / yards (tM, 4 m), the kind of country (tBio, 32 m, reaching far past the map) and gfx.noise at
 * three sizes. Steep ground turns to rock: banded sandstone in mesa country, granite in the hills.
 *
 * THE FAR COUNTRY is a ring of coarse mesh from the map's edge out 25 km, shaped by land.rough, coloured by the same
 * shader. THE RIVER is a ribbon along land.riverZ that mirrors the sky and lets the bed show through in the shallows.
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, MK = LS.MK, { clamp, lerp, smooth } = LS, gfx = LS.gfx, U = LS.U, land = LS.land;
const terr = LS.terrain = { patches: 0 };
const NC = 16, R0 = 132, LMAX = 7, MAXI = 3072;
const lin = (hex) => { const c = MK.rgb(hex); return 'vec3(' + c[0].toFixed(4) + ',' + c[1].toFixed(4) + ',' + c[2].toFixed(4) + ')'; };
// the land's colours (screen colours; turned into linear light for the shader)
const BIOME = { BASIN_A: '#b3956b', BASIN_B: '#9c7d57', PRAIRIE: '#a08a5c', DESERT: '#c9b08a', ALKALI: '#e9e0d0', MESA_SOIL: '#b9714a', MESA_SOIL2: '#a85f3c', UP_SOIL: '#857459',
  GRASS_DRY: '#b0a06c', GRASS_GREEN: '#7c8449', MESA_R1: '#b05a37', MESA_R2: '#cf9163', MESA_R3: '#dcb98f', MESA_R4: '#8a4631', GRAN_A: '#98938b', GRAN_B: '#75706a', BROWN_ROCK: '#927c63', ROAD: '#c6ac84', MUD: '#5a4936' };
terr.BIOME = BIOME;

const GROUND = Object.keys(BIOME).map((k) => 'const vec3 ' + k + ' = ' + lin(BIOME[k]) + ';').join('\n') + `
uniform sampler2D tN; uniform sampler2D tM; uniform sampler2D tBio; uniform sampler2D tNz;
varying vec3 vW;
#ifdef LS_FAR
varying vec3 vNw;
#endif
vec3 lsGround(vec3 w, float dist, out vec3 n, out float rough) {
  vec4 bio = texture2D(tBio, w.xz / 16384.0 + 0.5);
  vec4 n1 = texture2D(tNz, w.xz / 310.0), n2 = texture2D(tNz, w.xz / 41.0 + 0.37);
  vec4 n3 = mix(texture2D(tNz, w.xz / 3.1), texture2D(tNz, vec2(w.x * 0.8 + w.z * 0.6, w.z * 0.8 - w.x * 0.6) / 8.3 + 0.21), 0.5);   // two sizes at two angles, so the grain never lines up into a pattern
#ifdef LS_FAR
  n = normalize(vNw); float ao = 1.0, road = 0.0; vec4 mk = vec4(0.3 + 0.3 * bio.a + 0.2 * bio.g, 0.0, 0.0, 1.0);
#else
  vec4 nt = texture2D(tN, (w.xz + 2049.0) / 4098.0); vec2 e = nt.rg * 2.0 - 1.0; e *= abs(e);
  n = normalize(vec3(e.x, sqrt(max(1.0 - dot(e, e), 0.0004)), e.y)); float ao = nt.b, road = nt.a;
  vec4 mk = texture2D(tM, (w.xz + 2050.0) / 4100.0);
#endif
  float near = 1.0 - smoothstep(16.0, 64.0, dist), mid = 1.0 - smoothstep(110.0, 420.0, dist);
  float steep = 1.0 - n.y;
  float rock = smoothstep(0.2, 0.33, steep + (n2.g - 0.5) * 0.1 + (n3.b - 0.5) * 0.06 * near + bio.g * (0.075 + 0.07 * smoothstep(150.0, 330.0, w.y)));
  vec3 soil = mix(BASIN_A, BASIN_B, n1.r);
  soil = mix(soil, PRAIRIE, bio.a * 0.85);
  soil = mix(soil, mix(DESERT, ALKALI, smoothstep(0.5, 0.68, n1.g) * smoothstep(0.07, 0.015, steep) * smoothstep(24.0, 13.0, w.y)), bio.b * 0.9);
  soil = mix(soil, mix(MESA_SOIL, MESA_SOIL2, n1.g), bio.r * 0.88);
  soil = mix(soil, UP_SOIL, bio.g * 0.85);
  float green = clamp(mk.g * 1.3 + bio.a * 0.3 + bio.g * 0.35 + (n1.g - 0.5) * 0.6 - bio.b * 0.4, 0.0, 1.0);
  vec3 turf = mix(GRASS_DRY, GRASS_GREEN, green) * (0.62 + 0.36 * n2.r) * mix(1.0, 0.72 + 0.4 * n3.a, near);   // darker than the blades that stand on it close up; their average further off
  float cover = smoothstep(0.26, 0.6, mk.r + (n2.r - 0.5) * 0.45 + (n3.g - 0.5) * 0.3 * near) * (1.0 - rock);
  vec3 c = mix(soil, turf, cover * 0.88);
  float brush = smoothstep(0.6, 0.72, texture2D(tNz, w.xz / 14.0 + 0.13).g) * smoothstep(0.12, 0.4, mk.r) * smoothstep(60.0, 125.0, dist) * (1.0 - rock);
  c = mix(c, mix(GRASS_GREEN, soil, 0.35) * 0.52, brush * 0.6);                    // far off, where no tufts are drawn: the specks of brush
  float band = w.y * 0.085 + n1.g * 1.3 + n2.r * 0.35;
  vec4 b1 = texture2D(tNz, vec2(band * 0.11, 0.31)), b2 = texture2D(tNz, vec2(band * 0.37, 0.77));
  vec3 sand = mix(MESA_R1, MESA_R2, smoothstep(0.35, 0.65, b1.r)); sand = mix(sand, MESA_R3, smoothstep(0.55, 0.72, b2.g)); sand = mix(sand, MESA_R4, smoothstep(0.6, 0.74, b1.g) * 0.8);
  vec3 rk = mix(BROWN_ROCK, mix(GRAN_A, GRAN_B, n2.g), bio.g); rk = mix(rk, sand, max(bio.r, bio.b * 0.8));
  float streak = texture2D(tNz, vec2((w.x + w.z) * 0.09, w.y * 0.013)).a;
  rk *= (0.7 + 0.52 * streak) * (0.9 + 0.2 * n3.b * near);
  c = mix(c, rk, rock);
  float pack = max(road, mk.b * 0.85);
  c = mix(c, mix(ROAD, soil, 0.38) * (0.9 + 0.22 * n3.r * near + 0.1 * n2.g), pack * (1.0 - rock * 0.6));
  c = mix(c, MUD, mk.g * 0.75 * (1.0 - rock * 0.5));
  vec4 n4 = texture2D(tNz, w.xz / 0.83 + 0.6, -0.6); float close = 1.0 - smoothstep(5.0, 22.0, dist);
  c *= mix(1.0, 0.74 + 0.52 * n3.b, near * 0.9) * (0.88 + 0.24 * n1.b) * mix(1.0, 0.8 + 0.4 * n4.b - 0.22 * smoothstep(0.7, 0.82, n4.g), close);   // grit, then gravel close up
  c *= 1.0 - 0.3 * near * smoothstep(0.62, 0.8, n3.a) * (1.0 - cover) * (1.0 - pack);   // thin cracks and pebble shadows in bare ground
  c *= mix(1.0, ao, 0.85);
  rough = mix(0.96, 0.5, mk.g * 0.8);
  vec2 dn = (n3.rg - 0.5) * 0.42 * near + (n2.ba - 0.5) * 0.26 * mid * (0.4 + rock);
  n = normalize(n + vec3(dn.x, 0.0, dn.y) * (1.0 - pack * 0.6));
  return c;
}
`;
let tex = {};
function groundMat(far) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  if (far) m.defines = { LS_FAR: '' };
  m.onBeforeCompile = (s) => {
    gfx.inject(s); Object.assign(s.uniforms, { tH: { value: tex.h }, tN: { value: tex.n }, tM: { value: tex.m }, tBio: { value: tex.bio }, tNz: { value: gfx.noise } });
    s.vertexShader = (far ? 'varying vec3 vW; varying vec3 vNw;\n' : `
attribute vec4 iPatch; uniform sampler2D tH; varying vec3 vW;
float lsH(vec2 g) { return texelFetch(tH, clamp(ivec2(g + 0.5), ivec2(0), ivec2(2048)), 0).r; }
`) + s.vertexShader.replace('#include <begin_vertex>', far ? 'vec3 transformed = position; vW = position; vNw = normal;' : `
  vec2 lsG = position.xz, lsB = (iPatch.xy + 2048.0) * 0.5; float lsC = iPatch.z * 0.5;
  float lsH0 = lsH(lsB + lsG * lsC);
  vec3 lsP = vec3(iPatch.x + lsG.x * iPatch.z, lsH0, iPatch.y + lsG.y * iPatch.z);
  float lsK = clamp((distance(lsP, cameraPosition) - iPatch.w * 0.66) / (iPatch.w * 0.28), 0.0, 1.0);
  vec2 lsG2 = lsG - fract(lsG * 0.5) * 2.0 * lsK;
  float lsY = mix(lsH0, lsH(lsB + (lsG - fract(lsG * 0.5) * 2.0) * lsC), lsK) + position.y * iPatch.z;
  vec3 transformed = vec3(iPatch.x + lsG2.x * iPatch.z, lsY, iPatch.y + lsG2.y * iPatch.z); vW = transformed;`);
    s.fragmentShader = GROUND + s.fragmentShader
      .replace('#include <map_fragment>', 'vec3 lsN; float lsR; diffuseColor.rgb = lsGround(vW, length(vViewPosition), lsN, lsR);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = lsR;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize((viewMatrix * vec4(lsN, 0.0)).xyz);');
  };
  m.onBeforeCompile.ls = 1; m.customProgramCacheKey = () => 'ls-ground' + (far ? 'F' : 'N');
  return m;
}

// ---------- the pictures the shader reads ----------
async function makeTextures() {
  const G = land.G, H = land.H, RM = land.RM, tick = () => new Promise((r) => setTimeout(r, 0));
  const th = new T.DataTexture(H, G, G, T.RedFormat, T.FloatType); th.minFilter = th.magFilter = T.NearestFilter; th.generateMipmaps = false; th.needsUpdate = true; tex.h = th;
  const nd = new Uint8Array(G * G * 4), enc = (v) => Math.round((Math.sign(v) * Math.sqrt(Math.abs(v)) * 0.5 + 0.5) * 255);
  for (let j = 0; j < G; j++) { const j0 = Math.max(0, j - 1), j1 = Math.min(G - 1, j + 1), ja = Math.max(0, j - 4), jb = Math.min(G - 1, j + 4), jc = Math.max(0, j - 12), jd = Math.min(G - 1, j + 12);
    for (let i = 0; i < G; i++) { const i0 = Math.max(0, i - 1), i1 = Math.min(G - 1, i + 1), k = j * G + i, h = H[k];
      const sx = (H[j * G + i1] - H[j * G + i0]) / ((i1 - i0) * 2), sz = (H[j1 * G + i] - H[j0 * G + i]) / ((j1 - j0) * 2), l = 1 / Math.sqrt(sx * sx + sz * sz + 1);
      const ia = Math.max(0, i - 4), ib = Math.min(G - 1, i + 4), ic = Math.max(0, i - 12), id = Math.min(G - 1, i + 12);
      const c = h - ((H[j * G + ia] + H[j * G + ib] + H[ja * G + i] + H[jb * G + i]) * 0.125 + (H[j * G + ic] + H[j * G + id] + H[jc * G + i] + H[jd * G + i]) * 0.125);
      const o = k * 4; nd[o] = enc(-sx * l); nd[o + 1] = enc(-sz * l); nd[o + 2] = clamp(1 + Math.min(c, 0) * 0.085, 0.42, 1) * 255; nd[o + 3] = RM[k]; }
    if ((j & 255) === 0) await tick(); }
  const tn = new T.DataTexture(nd, G, G, T.RGBAFormat); tn.minFilter = T.LinearMipmapLinearFilter; tn.magFilter = T.LinearFilter; tn.generateMipmaps = true; tn.anisotropy = 8; tn.needsUpdate = true; tex.n = tn;
  const MG = 1025, md = new Uint8Array(MG * MG * 4), P = land.P, site = (p, x, z) => { const dx = x - p.x, dz = z - p.z, d = p.rx ? Math.hypot(dx / p.rx, dz / p.rz) * p.rx : Math.hypot(dx, dz), r = (p.rx || p.r) * 0.86; return 1 - smooth(r, r + 22, d); };
  for (let j = 0; j < MG; j++) { const z = j * 4 - 2048; for (let i = 0; i < MG; i++) { const x = i * 4 - 2048, o = (j * MG + i) * 4; md[o] = land.VG[j * MG + i];
      let wet = 0; if (z > -80 && z < 460) { const rd = land.riverDist(x, z), w = land.riverW(x); wet = smooth(w + 15, w + 1, rd); } md[o + 1] = wet * 255;
      let yard = 0; if (Math.abs(x) < 330 && Math.abs(z) < 240) yard = Math.max(land.street(x, z), 0.08 * site(P.town, x, z)); else if (Math.abs(x - P.ranch.x) < 200 && Math.abs(z - P.ranch.z) < 200) yard = site({ x: P.ranch.x, z: P.ranch.z, r: 46 }, x, z) * 0.8;
      md[o + 2] = yard * 255; md[o + 3] = 255; } }
  const tm = new T.DataTexture(md, MG, MG, T.RGBAFormat); tm.minFilter = T.LinearMipmapLinearFilter; tm.magFilter = T.LinearFilter; tm.generateMipmaps = true; tm.needsUpdate = true; tex.m = tm;
  const BN = 512, bd = new Uint8Array(BN * BN * 4), o = { mesa: 0, up: 0, desert: 0, prairie: 0 };
  for (let j = 0; j < BN; j++) for (let i = 0; i < BN; i++) { land.regions(-8192 + (i + 0.5) * 32, -8192 + (j + 0.5) * 32, o); const k = (j * BN + i) * 4; bd[k] = o.mesa * 255; bd[k + 1] = o.up * 255; bd[k + 2] = o.desert * 255; bd[k + 3] = o.prairie * 255; }
  const tb = new T.DataTexture(bd, BN, BN, T.RGBAFormat); tb.minFilter = tb.magFilter = T.LinearFilter; tb.needsUpdate = true; tex.bio = tb;
  terr.tex = tex;
}

// ---------- the square that is drawn many times ----------
let geo, inst, mesh;
function makePatch() {
  const n = NC + 1, pos = [], idx = [], at = (i, j) => j * n + i;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pos.push(i, 0, j);
  for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) idx.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1));
  const skirt = (list, flip) => { const base = pos.length / 3; for (const [i, j] of list) pos.push(i, -1, j); for (let k = 0; k < list.length - 1; k++) { const a = at(list[k][0], list[k][1]), b = at(list[k + 1][0], list[k + 1][1]), c = base + k, d = base + k + 1; if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); } };
  const run = (f) => { const l = []; for (let k = 0; k <= NC; k++) l.push(f(k)); return l; };
  skirt(run((k) => [k, 0]), false); skirt(run((k) => [k, NC]), true); skirt(run((k) => [0, k]), true); skirt(run((k) => [NC, k]), false);
  geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
  const nr = new Float32Array(pos.length); for (let i = 1; i < nr.length; i += 3) nr[i] = 1; geo.setAttribute('normal', new T.BufferAttribute(nr, 3));
  geo.setIndex(idx); inst = new T.InstancedBufferAttribute(new Float32Array(MAXI * 4), 4); inst.setUsage(T.DynamicDrawUsage); geo.setAttribute('iPatch', inst); geo.instanceCount = 0;
  mesh = new T.Mesh(geo, groundMat(false)); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.renderOrder = -5; gfx.scene.add(mesh); terr.mesh = mesh;
}
let SL = null;   // the steepest step of ground in every 64 m square and the squares above it (same shape as land.MM)
function makeSteep() {
  const G = land.G, H = land.H; let n = 64; const a = new Float32Array(n * n);
  for (let j = 0; j < G - 1; j++) for (let i = 0; i < G - 1; i++) { const k = j * G + i, s = Math.max(Math.abs(H[k + 1] - H[k]), Math.abs(H[k + G] - H[k])) * 0.5, q = (j >> 5) * n + (i >> 5); if (s > a[q]) a[q] = s; }
  SL = [a]; while (n > 1) { const p = SL[SL.length - 1], m = n / 2, b = new Float32Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = j * 2 * n + i * 2; b[j * m + i] = Math.max(p[k], p[k + 1], p[k + n], p[k + n + 1]); } SL.push(b); n = m; }
}
const fr = new T.Frustum(), pm = new T.Matrix4(), box = new T.Box3(), range = new Float32Array(LMAX + 1);
let count = 0, cx = 0, cy = 0, cz = 0;
function sel(L, i, j, far) {   // far: how far out this square's level reaches (its parent's reach, stretched if the parent held a cliff)
  const size = 32 << L, x0 = -2048 + i * size, z0 = -2048 + j * size, mm = land.MM[Math.max(0, L - 1)], k = L ? j * mm.n + i : (j >> 1) * mm.n + (i >> 1), lo = mm.lo[k], hi = mm.hi[k];
  box.min.set(x0, lo - 2, z0); box.max.set(x0 + size, hi + 2, z0 + size); if (!fr.intersectsBox(box)) return;
  if (L > 0) { const dx = Math.max(x0 - cx, 0, cx - x0 - size), dy = Math.max(lo - cy, 0, cy - hi), dz = Math.max(z0 - cz, 0, cz - z0 - size), r = Math.max(range[L - 1], SL[Math.max(0, L - 1)][k] > 1.25 ? Math.min(hi - lo - 4, size / NC * 1.5) * 64 * gfx.Q.terr : 0);   // a square with a cliff in it stays fine for as far as the cliff would show the difference
    if (dx * dx + dy * dy + dz * dz < r * r) { const a = i * 2, b = j * 2; sel(L - 1, a, b, r); sel(L - 1, a + 1, b, r); sel(L - 1, a, b + 1, r); sel(L - 1, a + 1, b + 1, r); return; } }
  if (count >= MAXI) return; const o = count * 4, A = inst.array; A[o] = x0; A[o + 1] = z0; A[o + 2] = size / NC; A[o + 3] = far; count++;
}
function select() {
  const cam = gfx.cam; cam.updateMatrixWorld(); pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
  cx = cam.position.x; cy = cam.position.y; cz = cam.position.z; for (let l = 0; l <= LMAX; l++) range[l] = R0 * gfx.Q.terr * (1 << l);
  count = 0; sel(LMAX, 0, 0, 1e6); geo.instanceCount = count; inst.needsUpdate = true; terr.patches = count;
}

// ---------- the far country ----------
function makeFar() {
  const NS = 128, rings = [2048]; while (rings[rings.length - 1] < 25000) rings.push(rings[rings.length - 1] * 1.19 + 20);
  const W = NS * 4, pos = [], nor = [], idx = [];
  for (let k = 0; k < rings.length; k++) { const s = rings[k], e = 24 + s * 0.012;
    for (let u = 0; u < W; u++) { const side = (u / NS) | 0, t = (u % NS) / NS * 2 - 1; let x, z; if (side === 0) { x = t * s; z = -s; } else if (side === 1) { x = s; z = t * s; } else if (side === 2) { x = -t * s; z = s; } else { x = -s; z = -t * s; }
      let y = k === 0 ? land.edge(x, z) : land.rough(x, z); const river = land.riverDist(x, z) < 26 + s * 0.012 && z > -400 && z < 800; if (river) y = Math.min(y, land.waterY(clamp(x, -2600, 2600)) - 2);
      const sx = (land.rough(x + e, z) - land.rough(x - e, z)) / (2 * e), sz = (land.rough(x, z + e) - land.rough(x, z - e)) / (2 * e), l = 1 / Math.sqrt(sx * sx + sz * sz + 1);
      pos.push(x, y, z); nor.push(-sx * l, l, -sz * l); } }
  for (let k = 0; k < rings.length - 1; k++) for (let u = 0; u < W; u++) { const a = k * W + u, b = k * W + (u + 1) % W, c = a + W, d = b + W; idx.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx);
  const m = new T.Mesh(g, groundMat(true)); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -4; gfx.scene.add(m); terr.far = m;
}

// ---------- the river ----------
function makeRiver() {
  const xs = []; for (let x = -15000; x < -2048; x += 420) xs.push(x); for (let x = -2048; x <= 2048; x += 12) xs.push(x); for (let x = 2468; x <= 15000; x += 420) xs.push(x);
  const AC = [-1, -0.5, 0, 0.5, 1], pos = [], ac = [], idx = [];
  for (let i = 0; i < xs.length; i++) { const x = xs[i], inside = Math.abs(x) <= 2048, xc = clamp(x, -2048, 2048), w = (inside ? land.riverW(x) + 10 : 60 + (Math.abs(x) - 2048) * 0.02), zc = land.riverZ(inside ? x : xc + (x - xc) * 0.2), d1 = inside ? (land.riverZ(x + 1) - land.riverZ(x - 1)) / 2 : 0, l = 1 / Math.hypot(1, d1), y = land.waterY(clamp(x, -2600, 2600));
    for (const a of AC) { pos.push(x - d1 * l * a * w, y, zc + l * a * w); ac.push(a, inside ? land.riverW(x) : w * 0.7); } }
  for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k, b = a + 5; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aAc', new T.BufferAttribute(new Float32Array(ac), 2)); g.setIndex(idx);
  const m = new T.ShaderMaterial({ uniforms: Object.assign({ tNz: { value: gfx.noise } }, U), transparent: true, depthWrite: false, defines: { USE_FOG: '' },
    vertexShader: 'attribute vec2 aAc; varying vec3 vW; varying vec2 vAc;\n#include <fog_pars_vertex>\n void main() { vW = position; vAc = aAc; vec4 mvPosition = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n }',
    fragmentShader: `
varying vec3 vW; varying vec2 vAc; uniform sampler2D tNz; uniform float uTime; uniform vec3 uKeyC; uniform vec3 uSkyC; uniform vec3 uZenC;
#include <fog_pars_fragment>
#include <ls_shade>
void main() {
  vec3 v = cameraPosition - vW; float dist = length(v); v /= dist;
  vec2 f = vec2(vW.x - uTime * 0.9, vW.z);
  vec4 a = texture2D(tNz, f / 11.0), b = texture2D(tNz, vec2(vW.x - uTime * 0.55, vW.z + uTime * 0.12) / 3.9 + 0.4), c2 = texture2D(tNz, f / 37.0 + 0.2);
  float calm = 1.0 - smoothstep(60.0, 600.0, dist) * 0.75;
  vec3 n = normalize(vec3(((a.r - 0.5) * 0.9 + (b.g - 0.5) * 0.5 + (c2.g - 0.5) * 0.6) * 0.34 * calm, 1.0, ((a.g - 0.5) * 0.9 + (b.r - 0.5) * 0.5 + (c2.r - 0.5) * 0.6) * 0.34 * calm));
  float fr = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
  vec3 r = reflect(-v, n); r.y = abs(r.y);
  vec3 sky = mix(uFogHz * 0.95, uZenC, pow(r.y, 0.46));
  float sun = lsShade(vW);
  sky += uKeyC * sun * (pow(max(dot(r, uSunK), 0.0), 520.0) * 9.0 + pow(max(dot(r, uSunK), 0.0), 60.0) * 0.12);
  float across = abs(vAc.x) * (vAc.y + 10.0) / max(vAc.y, 1.0), depth = max(0.0, 1.45 * (1.0 - 0.55 * across * across));
  vec3 body = vec3(0.060, 0.075, 0.052) * (uKeyC * sun * 0.5 * max(uSunK.y, 0.0) + uSkyC * 1.1);
  float op = 1.0 - exp(-depth * 1.9);
  float foam = smoothstep(0.78, 0.92, a.a * (0.6 + 0.4 * b.a)) * 0.1 * calm;
  vec3 col = mix(body, sky, fr) + foam * (uKeyC * sun * 0.5 + uSkyC);
  gl_FragColor = vec4(col, clamp(mix(op, 1.0, fr) + foam, 0.0, 1.0));
#include <fog_fragment>
}` });
  const w = new T.Mesh(g, m); w.frustumCulled = false; w.matrixAutoUpdate = false; w.renderOrder = 5; gfx.scene.add(w); terr.river = w;
}

LS.system({ name: 'terrain', order: 3,
  async init() { await makeTextures(); makeSteep(); makePatch(); makeFar(); makeRiver(); },
  frame() { if (geo) select(); }
});
})();
