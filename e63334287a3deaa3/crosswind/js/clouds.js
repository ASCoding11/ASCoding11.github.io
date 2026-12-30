/* Crosswind clouds (adapted from Ironwing's): one layer of real volume between a base and a top, marched on the graphics
   card from a weather map and a block of noise; every surface takes the share of it that lies in front of itself
   (W.GLSL.over) and its shadow (W.GLSL.shadow). Rain past the camera and lightning in the cloud are here too. */
(function () {
  'use strict';
  const W = CW.World, CL = CW.Clouds = {}, V3 = THREE.Vector3, V4 = THREE.Vector4;
  const TILE = 38400;            // m, one repeat of the weather map
  const SHAPE = 5200;            // m, one repeat of the noise block for the shapes
  const DETAIL = 6.3;            // the block again, this many times smaller, for the edges
  const FAR = 60000;             // m, how far the layer is drawn
  let WN = 512, weather = null, wtex = null, ctex = null, NN = 64, noise = null, mat = null, soft = null, target = null, targetB = null, wx = 0, wz = 0;

  // ---------------------------------------------------------------- shader text shared with the rest of the picture
  W.GLSL.cloudU = `uniform sampler2D tWeather; uniform vec4 uCloudA, uCloudB, uCloudC;`;
  // uCloudA: base (m), top (m), 1 / weather tile, thickness (per metre at full density)
  // uCloudB: the layer's drift x, z (m), 1 / shape tile, how much the small noise eats
  // uCloudC: extra cover (-1..1), darkness of deep cloud (storms), rain, how much of the sky the layer covers (0 broken cloud .. 1 a deck)
  W.GLSL.shadow = W.GLSL.cloudU + `
    float cwCloudShadow(vec3 p){
      float base = uCloudA.x, top = uCloudA.y, yA = max(mix(base, top, 0.22), p.y);
      if (yA > mix(base, top, 0.8)) return 1.0;
      vec2 q = p.xz + uSunDir.xz * ((yA - p.y) / max(uSunDir.y, 0.06));
      vec4 w = textureLod(tWeather, (q - uCloudB.xy) * uCloudA.z + 0.5, 0.0);
      float c = clamp(w.r + uCloudC.x, 0.0, 1.0);
      return exp(-smoothstep(0.3, 0.85, c) * (0.9 + 1.6 * w.g) * (1.0 - smoothstep(mix(base, top, 0.3), mix(base, top, 0.8), p.y)));
    }`;
  /* The marched cloud, taken by whatever is drawn. The march wrote, for this pixel's ray, the cloud's light and how
     much shows through it (tCloud) and where along the ray it lies (tCloudI: the mean distance and the mean square,
     in km, weighted by what each part adds). cwCloudFront gives the part of it nearer than a surface dist metres
     away: nothing in front of the cloud, all of it behind, a smooth share inside. cwCloudOver lays that over a
     colour; it is right for solid surfaces and for ordinary see-through ones (light-adding ones take only .a). */
  W.GLSL.over = `
    uniform sampler2D tCloud, tCloudI; uniform vec4 uView;
    vec4 cwCloudFront(float dist){
      if (uView.z <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
      vec2 uv = gl_FragCoord.xy * uView.xy - uView.zw; vec4 c = texture2D(tCloud, uv);
      if (c.a > 0.996) return vec4(0.0, 0.0, 0.0, 1.0);
      vec4 i = texture2D(tCloudI, uv);
      float w = max(1.0 - c.a, 1e-3), m = i.x / w, s = sqrt(max(i.y / w - m * m, 0.0));
      float f = smoothstep(m - 1.6 * s - 0.03, m + 1.6 * s + 0.03, dist * 0.001);
      float T = exp(f * log(max(c.a, 1e-4)));
      return vec4(c.rgb * ((1.0 - T) / w), T);
    }
    vec3 cwCloudOver(vec3 col, float dist){ vec4 c = cwCloudFront(dist); return col * c.a + c.rgb; }`;
  const density = () => `
    precision highp sampler3D;
    uniform sampler3D tNoise;
    float cwRemap(float v, float a, float b){ return clamp((v - a) / (b - a), 0.0, 1.0); }
    vec3 cwNudge = vec3(0.5);      // set per pixel by the march
    // how the cloud is spread over the layer's height at a spot: a flat base, and a top that stands tall in the middle of a cloud (high cover) and low at its rim, so each one is a dome
    float cwProfile(float h, float type, float cov){ float top = mix(0.22, 1.0, type) * (0.3 + 0.7 * smoothstep(0.1, 1.0, cov)); return smoothstep(0.0, 0.04 + 0.04 * type, h) * (1.0 - smoothstep(top * 0.55, top, h)); }
    /* the weather map at a point. Near the camera (lod under 1) one texel of it is tens of pixels wide, and read the
       ordinary way every texel shows as a flat-sided column of cloud: there it is read as a smooth curve through
       the texels instead (a cubic B-spline: four taps), fading back to the ordinary read by lod 1 */
    vec4 cwWeather(vec2 uv, float lod, float smooth_){
      vec4 w = textureLod(tWeather, uv, lod);
      if (smooth_ < 0.5 || lod >= 1.0 || w.r + uCloudC.x < 0.02) return w;
      vec2 st = uv * ${WN}.0 - 0.5, i = floor(st), f = st - i, f2 = f * f, f3 = f2 * f;
      vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0, w3 = f3 / 6.0, g0 = w0 + w1, g1 = 1.0 - g0;
      vec2 h0 = (w1 / g0 - 0.5 + i) / ${WN}.0, h1 = (w3 / g1 + 1.5 + i) / ${WN}.0;
      vec4 a = textureLod(tWeather, h0, lod), b = textureLod(tWeather, vec2(h1.x, h0.y), lod), c = textureLod(tWeather, vec2(h0.x, h1.y), lod), d = textureLod(tWeather, h1, lod);
      return mix(mix(mix(d, c, g0.x), mix(b, a, g0.x), g0.y), w, lod);
    }
    /* how much cloud at p (0..1). span: the stretch of the ray this sample stands for (m): the maps are read at the
       level of detail that averages over it, so a long step sees the cloud's average, not one lucky or unlucky point.
       view: 1 = a sample along the view ray (the smooth reads), 0 = a cheap one (toward the sun, or feeling for an edge).
       erode: 1 = let the small noise eat into the surface (the cauliflower) */
    float cwCloud(vec3 p, float span, float view, float erode){
      float h = (p.y - uCloudA.x) / (uCloudA.y - uCloudA.x);
      if (h <= 0.0 || h >= 1.0) return 0.0;
      // broken cloud does not stand on one floor: its base is lifted by up to 110 m, differently from place to place
      if (uCloudC.w < 0.99) { float lift = textureLod(tNoise, vec3(p.x - uCloudB.x, 0.0, p.z - uCloudB.y) * (uCloudB.z * 2.3), 1.0).g;
        h -= (1.0 - uCloudC.w) * smoothstep(0.3, 0.75, lift) * (110.0 / (uCloudA.y - uCloudA.x)) * (1.0 - h); if (h <= 0.0) return 0.0; }
      vec4 w = cwWeather((p.xz - uCloudB.xy) * uCloudA.z + 0.5, log2(max(span * ${(WN / TILE).toFixed(6)}, 1.0)), view);
      float cov = clamp(w.r + uCloudC.x, 0.0, 1.0); if (cov < 0.02) return 0.0;
      float top = mix(0.22, 1.0, w.g) * (0.3 + 0.7 * smoothstep(0.1, 1.0, cov));
      if (h > top * 1.4) return 0.0;
      vec3 q = vec3(p.x - uCloudB.x * 1.25, p.y, p.z - uCloudB.y * 1.25) * uCloudB.z;      // the shapes drift a little faster than the weather, so they churn
      float lod = log2(max(span * ${(NN / SHAPE).toFixed(6)}, 1.0));
      /* a view sample reads the block from a spot nudged by up to half a texel each way, a different nudge for each
         pixel of the 4 x 4 pattern: averaged by the soften pass that is a smooth curve through the texels, where a
         plain read shows every layer of the block as a terrace round the cloud */
      if (view > 0.5) q += (cwNudge - 0.5) * (exp2(lod) / ${NN}.0);
      vec4 n = textureLod(tNoise, q, lod);
      float fbm = n.g * 0.625 + n.b * 0.25 + n.a * 0.125;
      top *= 0.55 + 0.85 * n.r;                                                              // lumpy tops
      float prof = smoothstep(0.0, mix(0.1, 0.04, uCloudC.w) + 0.05 * w.g, h) * (1.0 - smoothstep(top * 0.55, top, h)); if (prof < 0.01) return 0.0;
      float d = cwRemap(n.r, fbm - 1.0, 1.0);
      d = cwRemap(d * prof, 1.0 - cov * 0.84, 1.0) * cov;
      if (erode < 0.5 || d <= 0.0 || d > 0.6) return d;
      vec4 e = textureLod(tNoise, q * ${DETAIL.toFixed(1)}, log2(max(span * ${(DETAIL * NN / SHAPE).toFixed(6)}, 1.0)));
      float ef = e.g * 0.625 + e.b * 0.25 + e.a * 0.125;
      return cwRemap(d, mix(ef, 1.0 - ef, clamp(h * 5.0, 0.0, 1.0)) * uCloudB.w, 1.0);      // wispy at the base, billowing higher up
    }`;

  // ---------------------------------------------------------------- the noise block
  function makeNoise(N) {
    const d = new Uint8Array(N * N * N * 4), rnd = CW.rand(4242);
    const pts = c => { const p = new Float32Array(c * c * c * 3); for (let i = 0; i < p.length; i++) p[i] = rnd(); return p; };
    const grd = c => { const g = new Float32Array(c * c * c * 3); for (let i = 0; i < g.length; i += 3) { let x, y, z, l; do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; z = rnd() * 2 - 1; l = x * x + y * y + z * z; } while (l > 1 || l < 0.01); l = Math.sqrt(l); g[i] = x / l; g[i + 1] = y / l; g[i + 2] = z / l; } return g; };
    const P4 = pts(4), P8 = pts(8), P16 = pts(16), G4 = grd(4), G8 = grd(8), G16 = grd(16);
    const worley = (P, c, x, y, z) => {      // 1 - distance to the nearest of one random point per cell (c cells across the tile)
      const px = x * c, py = y * c, pz = z * c, ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz); let best = 9;
      for (let k = -1; k <= 1; k++) { const cz = iz + k, wz = ((cz % c) + c) % c;
        for (let j = -1; j <= 1; j++) { const cy = iy + j, wy = ((cy % c) + c) % c;
          for (let i = -1; i <= 1; i++) { const cx = ix + i, wxx = ((cx % c) + c) % c, o = ((wz * c + wy) * c + wxx) * 3;
            const dx = cx + P[o] - px, dy = cy + P[o + 1] - py, dz = cz + P[o + 2] - pz, q = dx * dx + dy * dy + dz * dz; if (q < best) best = q; } } }
      return 1 - Math.min(1, Math.sqrt(best));
    };
    const perlin = (G, c, x, y, z) => {
      const px = x * c, py = y * c, pz = z * c, ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz), fx = px - ix, fy = py - iy, fz = pz - iz;
      const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10), w = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
      const g = (i, j, k) => { const o = ((((iz + k) % c) * c + (iy + j) % c) * c + (ix + i) % c) * 3; return G[o] * (fx - i) + G[o + 1] * (fy - j) + G[o + 2] * (fz - k); };
      const a = g(0, 0, 0), b = g(1, 0, 0), cc = g(0, 1, 0), dd = g(1, 1, 0), e = g(0, 0, 1), f = g(1, 0, 1), gg = g(0, 1, 1), hh = g(1, 1, 1);
      const x0 = a + (b - a) * u, x1 = cc + (dd - cc) * u, x2 = e + (f - e) * u, x3 = gg + (hh - gg) * u, y0 = x0 + (x1 - x0) * v, y1 = x2 + (x3 - x2) * v;
      return y0 + (y1 - y0) * w;
    };
    let o = 0;
    for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) {
      const x = (i + 0.5) / N, y = (j + 0.5) / N, z = (k + 0.5) / N;
      const w4 = worley(P4, 4, x, y, z), w8 = worley(P8, 8, x, y, z), w16 = worley(P16, 16, x, y, z);
      const pf = CW.clamp(0.5 + (perlin(G4, 4, x, y, z) + perlin(G8, 8, x, y, z) * 0.5 + perlin(G16, 16, x, y, z) * 0.25) * 0.85, 0, 1);
      const wf = w4 * 0.625 + w8 * 0.25 + w16 * 0.125;
      d[o] = (wf + pf * (1 - wf)) * 255;                     // Perlin noise swollen by the cells: billows
      d[o + 1] = w4 * 255; d[o + 2] = w8 * 255; d[o + 3] = w16 * 255;
    }
    return d;
  }
  const tri = (D, N, x, y, z, c) => {      // the block at a point (tile coordinates), one channel, 0..1
    x = (x - Math.floor(x)) * N - 0.5; y = (y - Math.floor(y)) * N - 0.5; z = (z - Math.floor(z)) * N - 0.5;
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz, m = v => ((v % N) + N) % N;
    const x0 = m(ix), x1 = m(ix + 1), y0 = m(iy), y1 = m(iy + 1), z0 = m(iz), z1 = m(iz + 1), g = (a, b, cc) => D[((cc * N + b) * N + a) * 4 + c];
    const a = g(x0, y0, z0) + (g(x1, y0, z0) - g(x0, y0, z0)) * fx, b = g(x0, y1, z0) + (g(x1, y1, z0) - g(x0, y1, z0)) * fx;
    const e = g(x0, y0, z1) + (g(x1, y0, z1) - g(x0, y0, z1)) * fx, f = g(x0, y1, z1) + (g(x1, y1, z1) - g(x0, y1, z1)) * fx;
    const p = a + (b - a) * fy, q = e + (f - e) * fy; return (p + (q - p) * fz) / 255;
  };

  // ---------------------------------------------------------------- the weather map
  const pn = (x, y, P, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, h = (i, j) => W.hash(((i % P) + P) % P, ((j % P) + P) % P, s);
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), e = h(xi + 1, yi + 1); return a + (b - a) * ux + (c - a) * uy + (a - b - c + e) * ux * uy; };
  const pfbm = (u, v, P, s, oct) => { let n = 0, a = 0.5, t = 0; for (let o = 0; o < oct; o++) { n += a * pn(u * P, v * P, P, s + o * 17); t += a; a *= 0.5; P *= 2; } return n / t; };
  /* c: a mood's clouds { cover 0..1, type 0..1, seed, rain, cells: [{ x, z, r, cover, type, rain }] } (cells in world
     metres: inside r the map is pulled to the cell's own numbers, fading out over the last third) */
  let field = null, typeF = null, fieldSeed = -1; const NONE = [];
  function makeWeather(c) {
    const N = WN, seed = (c.seed || 1) * 131, fresh = !field || fieldSeed !== seed || field.length !== N * N; if (fresh) { field = new Float32Array(N * N); typeF = new Float32Array(N * N); fieldSeed = seed; } const f = field;
    const oct = N >= 1024 ? 5 : N >= 512 ? 4 : 3;      // nothing in the map finer than about nine texels: finer than that belongs to the noise block
    if (fresh) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N; f[y * N + x] = pfbm(u, v, 7, seed, oct) * 0.72 + pfbm(u, v, 3, seed + 7, 2) * 0.28; typeF[y * N + x] = 0.55 + pfbm(u, v, 5, seed + 31, 3); }
    // the cut that gives the cover asked for: the (1 - cover) point of the field's own spread
    const s = Array.from({ length: 4096 }, (_, i) => f[(i * 2654435761 >>> 0) % f.length]).sort((a, b) => a - b), th = s[Math.min(4095, Math.round((1 - c.cover) * 4095))];
    const d = weather && weather.length === N * N * 4 ? weather : (weather = new Uint8Array(N * N * 4)), soft = 0.05 + 0.1 * (1 - c.cover);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, n = f[y * N + x], o = (y * N + x) * 4;
      let cov = CW.smooth(th - soft * 0.4, th + soft, n) * (0.6 + 0.4 * CW.smooth(th, th + 0.2, n)) * (0.8 + 0.2 * c.cover);
      let type = CW.clamp(c.type * typeF[y * N + x], 0, 1);
      let rain = c.rain ? CW.smooth(th + 0.08, th + 0.2, n) * c.rain : 0;
      for (const k of NONE) {
        let dx = (u - 0.5) * TILE - k.x, dz = (v - 0.5) * TILE - k.z; dx -= Math.round(dx / TILE) * TILE; dz -= Math.round(dz / TILE) * TILE;
        const m = 1 - CW.smooth(k.r * 0.66, k.r, Math.hypot(dx, dz)); if (m <= 0) continue;
        const kc = k.cover == null ? cov : k.cover * (0.75 + 0.5 * pfbm(u * 3, v * 3, 9, seed + 53, 3));
        cov = CW.lerp(cov, CW.clamp(kc, 0, 1), m); if (k.type != null) type = CW.lerp(type, k.type, m); if (k.rain != null) rain = CW.lerp(rain, k.rain, m);
      }
      d[o] = cov * 255; d[o + 1] = type * 255; d[o + 2] = rain * 255; d[o + 3] = 255;
    }
    if (!wtex) { wtex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); wtex.wrapS = wtex.wrapT = THREE.RepeatWrapping; wtex.minFilter = THREE.LinearMipmapLinearFilter; wtex.magFilter = THREE.LinearFilter; wtex.generateMipmaps = true; W.U.tWeather.value = wtex; }
    else wtex.image.data = d;
    wtex.needsUpdate = true;
    makeCover();
  }
  /* The march's map of where cloud can be at all: the most cover and the tallest type in each patch of the weather
     map, at half its size, and then level after level each texel the most of the thirty-six below it (its own four and
     its neighbours'). A blurred read of it at the level that matches a stretch of ray therefore never says
     "empty" where a cloud is, so the march can cross clear air in long strides without stepping over one. */
  function makeCover() {
    const pool = (src, sn, a, b) => {
      const n = sn >> 1, dst = new Uint8Array(n * n * 4), m = sn - 1;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let r = 0, g = 0;
        for (let j = -2; j <= 3; j++) { const row = ((2 * y + j) & m) * sn; for (let i = -2; i <= 3; i++) { const o = (row + ((2 * x + i) & m)) * 4, p = src[o + a], q = src[o + b]; if (p > r) r = p; if (q > g) g = q; } }
        const o = (y * n + x) * 4; dst[o] = r; dst[o + 1] = g; dst[o + 3] = 255;
      }
      return dst;
    };
    const mips = []; let src = weather, n = WN;
    while (n > 1) { src = pool(src, n, 0, 1); n >>= 1; mips.push({ data: src, width: n, height: n }); }
    if (!ctex) { ctex = new THREE.DataTexture(mips[0].data, mips[0].width, mips[0].height, THREE.RGBAFormat); ctex.wrapS = ctex.wrapT = THREE.RepeatWrapping; ctex.minFilter = THREE.LinearMipmapLinearFilter; ctex.magFilter = THREE.LinearFilter; ctex.generateMipmaps = false; }
    else ctex.image.data = mips[0].data;
    ctex.mipmaps = mips; ctex.needsUpdate = true;
    if (mat) mat.uniforms.tCover.value = ctex;
  }
  const wAt = (x, z, c) => {      // the weather map at a world point, one channel, 0..1 (bilinear, wrapping)
    let u = ((x - wx) / TILE + 0.5), v = ((z - wz) / TILE + 0.5); u = (u - Math.floor(u)) * WN - 0.5; v = (v - Math.floor(v)) * WN - 0.5;
    const ix = Math.floor(u), iy = Math.floor(v), fx = u - ix, fy = v - iy, m = k => ((k % WN) + WN) % WN, x0 = m(ix), x1 = m(ix + 1), y0 = m(iy), y1 = m(iy + 1), g = (a, b) => weather[(b * WN + a) * 4 + c];
    const a = g(x0, y0) + (g(x1, y0) - g(x0, y0)) * fx, b = g(x0, y1) + (g(x1, y1) - g(x0, y1)) * fx; return (a + (b - a) * fy) / 255;
  };
  // ---------------------------------------------------------------- the same cloud, asked from JS
  const rm = (v, a, b) => CW.clamp((v - a) / (b - a), 0, 1);
  // how thick the cloud is at a point: 0 clear .. 1 the middle of one (the shapes without the smallest noise)
  W.cloudAt = function (p) {
    if (!weather) return 0; const A = W.U.uCloudA.value, h = (p.y - A.x) / (A.y - A.x); if (h <= 0 || h >= 1) return 0;
    const cov = CW.clamp(wAt(p.x, p.z, 0) + W.U.uCloudC.value.x, 0, 1); if (cov < 0.02) return 0;
    const type = wAt(p.x, p.z, 1); let top = (0.22 + 0.78 * type) * (0.3 + 0.7 * CW.smooth(0.1, 1, cov)); if (h > top * 1.4) return 0;
    const qx = (p.x - wx * 1.25) / SHAPE, qy = p.y / SHAPE, qz = (p.z - wz * 1.25) / SHAPE, nr = tri(noise, NN, qx, qy, qz, 0);
    top *= 0.55 + 0.85 * nr; const prof = CW.smooth(0, 0.04 + 0.04 * type, h) * (1 - CW.smooth(top * 0.55, top, h)); if (prof < 0.01) return 0;
    const fb = tri(noise, NN, qx, qy, qz, 1) * 0.625 + tri(noise, NN, qx, qy, qz, 2) * 0.25 + tri(noise, NN, qx, qy, qz, 3) * 0.125;
    return rm(rm(nr, fb - 1, 1) * prof, 1 - cov * 0.84, 1) * cov;
  };
  W.rainAt = (x, z) => weather ? wAt(x, z, 2) : 0;      // 0..1: is it raining on the sea here
  W.coverAt = (x, z) => weather ? wAt(x, z, 0) : 0;     // 0..1: how much cloud stands over this spot

  // ---------------------------------------------------------------- the march
  /* Each ray crosses the layer in two gaits. Through clear air it strides: one cheap look at the cover map says
     whether a long stretch ahead can hold cloud at all; if not it is crossed in one go, and if so the stretch is
     halved and looked at again until it is short. Where there is cloud it walks in short steps (a few per cent of the
     distance), so a cloud bank ten kilometres off still gets a dozen samples and keeps its billows. A count of what
     is left of the tier's budget lengthens both gaits just enough that the far end of the layer is always reached.
     Each pixel takes its sample at one of sixteen depths inside the step, laid out in a 4 x 4 pattern, and the pass
     after this one (soften) averages each 4 x 4 block: sixteen times finer than one pixel's march, for a four-tap blur. */
  function marchMat(q) {
    const c = q.cloud, FINE = c.steps >= 60 ? 0.035 : c.steps >= 40 ? 0.05 : 0.075, COARSE = 0.42;
    return new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, fog: false,
      uniforms: W.shared({ uCamR: { value: new V3() }, uCamU: { value: new V3() }, uCamF: { value: new V3() }, uCamPos: { value: new V3() },
        tCover: { value: ctex }, uMarch: { value: new V4(c.res < 0.3 ? 60 : 40, 0, FAR, 0) } }),
      vertexShader: 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `#define STEPS ${c.steps}
        #define LSTEPS ${c.light}
        #define FINE ${FINE.toFixed(3)}
        #define COARSE ${COARSE.toFixed(3)}
        layout(location = 0) out highp vec4 oCol; layout(location = 1) out highp vec4 oInfo;
        in vec2 vUv;
        uniform vec3 uCamR, uCamU, uCamF, uCamPos; uniform vec4 uMarch;      // uMarch: shortest step (m), -, how far (m), -
        uniform vec3 uCloudLit, uCloudTop, uCloudBot, uCloudUnder, uBoltCol; uniform vec4 uBolt; uniform float uTime;
        uniform sampler2D tCover;
        ${W.GLSL.atmo}
        ${W.GLSL.cloudU}
        ${density()}
        const float B4[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
        // can a stretch of the ray (centre p, len long, climbing ry per metre) hold any cloud?
        bool cwAny(vec3 p, float len, float ry){
          float H = uCloudA.y - uCloudA.x, h = (p.y - uCloudA.x) / H, hr = abs(ry) * len * 0.5 / H;
          if (h + hr <= 0.0 || h - hr >= 1.0) return false;
          vec4 m = textureLod(tCover, (p.xz - uCloudB.xy) * uCloudA.z + 0.5, log2(max(len * ${(WN / 2 / TILE).toFixed(6)}, 1.0)));
          return m.r + uCloudC.x > 0.03 && h - hr < mix(0.22, 1.0, m.g) * 1.4;
        }
        // how much cloud lies between p and the sun
        float sunOD(vec3 p){
          float od = 0.0, s = ${c.light < 3 ? '70.0' : '45.0'}, t = 0.0;
          for (int j = 0; j < LSTEPS; j++) { od += cwCloud(p + uSunDir * (t + 0.5 * s), s * 0.5, 0.0, j < 2 ? 1.0 : 0.0) * s; t += s; s *= ${c.light < 3 ? '2.6' : '2.1'}; }
          vec3 q = p + uSunDir * (t + 700.0); float h = (q.y - uCloudA.x) / (uCloudA.y - uCloudA.x);      // and, far off, the weather alone: a bank standing in front of a low sun
          if (h > 0.0 && h < 1.0) { vec4 w = textureLod(tWeather, (q.xz - uCloudB.xy) * uCloudA.z + 0.5, 3.0); float cv = clamp(w.r + uCloudC.x, 0.0, 1.0); od += max(0.0, cv - 0.4) * cwProfile(h, w.g, cv) * 900.0; }
          return od * uCloudA.w;
        }
        void main(){
          vec3 rd = normalize(uCamF + uCamR * (vUv.x * 2.0 - 1.0) + uCamU * (vUv.y * 2.0 - 1.0)), ro = uCamPos;
          oCol = vec4(0.0, 0.0, 0.0, 1.0); oInfo = vec4(0.0);
          float ry = abs(rd.y) < 1e-4 ? 1e-4 : rd.y, ta = (uCloudA.x - ro.y) / ry, tb = (uCloudA.y - ro.y) / ry;
          float t = max(max(min(ta, tb), 0.0), 30.0), t1 = min(max(ta, tb), uMarch.z);
          if (t1 <= t) return;
          float mu = dot(rd, uSunDir), m6 = pow(max(mu, 0.0), 6.0);
          float phA = 0.62 + 1.9 * m6 + 5.0 * m6 * m6 * m6 * m6 * m6, phB = 0.62 + 0.25 * max(mu, 0.0);      // toward the sun the edges light up (the silver lining)
          ivec2 px = ivec2(gl_FragCoord.xy) & 3; float bi = B4[px.y * 4 + px.x], jit = (bi + 0.5) / 16.0;
          cwNudge = fract(vec3(bi * 0.4375 + 0.03, bi * 0.6875 + 0.53, bi * 0.8125 + 0.28));      // three orders of the same sixteen steps
          vec3 L = vec3(0.0); float T = 1.0, wS = 0.0, dS = 0.0, d2S = 0.0, tau = 0.0, stride = COARSE, tc = t; int lit = 0, clear = 2, found = 0; bool inside = false;
          for (int i = 0; i < STEPS; i++) {
            if (t >= t1) break;
            float left = float(STEPS - i), need = exp(log(max(t1 / t, 1.0002)) / left) - 1.0;      // the step that would just reach the end with what is left
            if (clear >= 2) {
              float cs = min(max(uMarch.x * 2.0, t * max(stride, need)), t1 - t + 1.0);
              if (!cwAny(ro + rd * (t + 0.5 * cs), cs, rd.y)) { t += cs; tc = t; stride = min(COARSE, stride * 2.0); continue; }
              if (stride > FINE * 2.5 && cs > uMarch.x * 2.5 && left > 6.0 && need < stride) { stride *= 0.5; continue; }
              clear = 0;
            }
            float ds = min(max(uMarch.x, t * max(FINE, need)), t1 - t + 1.0), span = ds * 0.25, ts = t + jit * ds, fine = (span < 400.0 && T > 0.2) ? 1.0 : 0.0;
            float d = cwCloud(ro + rd * ts, span, 1.0, fine);
            if (d > 0.002 && !inside && found < 3) {
              /* coming into a cloud: find where it begins between the last clear spot and here (four halvings), and
                 start this step there. Every pixel then meets the cloud's face at the start of a step, so the
                 depth its sample is taken at depends only on its place in the 4 x 4 pattern, and the soften pass
                 averages the same sixteen depths everywhere: without this the steps show as rings round the cloud. */
              float a = tc, b = ts;
              for (int k = 0; k < 4; k++) { float m = 0.5 * (a + b); if (cwCloud(ro + rd * m, span, 0.0, fine) > 0.002) b = m; else a = m; }
              t = a; ts = t + jit * ds; d = cwCloud(ro + rd * ts, span, 1.0, fine); found++;
            }
            d *= 1.0 - smoothstep(uMarch.z * 0.72, uMarch.z, ts);                                 // the layer thins out before the march's far end, instead of stopping at a line
            if (d > 0.002) {
              float sig = d * uCloudA.w, Tr = exp(-sig * ds);
              // light it where the eye sees into this step: near its front when the step is thick, anywhere in it when it is thin
              float tl = t + min(ds, -log(1.0 - jit * (1.0 - Tr)) / sig);
              vec3 p = ro + rd * tl; float hh = clamp((p.y - uCloudA.x) / (uCloudA.y - uCloudA.x), 0.0, 1.0);
              ${c.light < 4 ? 'if ((lit & 1) == 0) tau = sunOD(p); lit++;' : 'tau = sunOD(p);'}
              vec3 S = uSunCol * uCloudLit * (exp(-tau) * phA + exp(-tau * 0.14) * 0.3 * phB);       // straight from the sun, and what found its way in by many paths
              vec3 amb = mix(uCloudBot, uCloudTop, hh) * (0.42 + 0.5 * exp(-d * 5.0)) * (0.8 + 0.2 * smoothstep(0.0, 0.5, hh));
              amb *= mix(1.0, 0.3 + 0.7 * hh, uCloudC.y);                                          // storms: a dark belly
              { // and darker under a tall cloud than under a thin one: the base of a tower is slate, the edge of the sheet pale
                vec4 wv = textureLod(tWeather, (p.xz - uCloudB.xy) * uCloudA.z + 0.5, 1.0); float cvv = clamp(wv.r + uCloudC.x, 0.0, 1.0);
                float above = max(mix(0.22, 1.0, wv.g) * (0.3 + 0.7 * smoothstep(0.1, 1.0, cvv)) - hh, 0.0);
                amb *= mix(1.0, exp(-above * 2.4), 0.18 + 0.82 * uCloudC.y);
                /* under a deck that covers the sky, its base is what lights the world below, so it reads about what a
                   white card on the ground does (uCloudUnder): and a storm's is never one flat grey, but pale where the
                   deck is thin and light leaks down and slate under the cores, in lobes a kilometre or so across */
                if (uCloudC.w > 0.01) { float lobe = textureLod(tNoise, vec3(p.x - uCloudB.x, 0.0, p.z - uCloudB.y) * (uCloudB.z * 1.7) + vec3(0.0, 0.37, 0.0), 1.0).r;
                  amb = mix(amb, uCloudUnder * mix(1.0, 0.36 + 1.6 * lobe * lobe * lobe, clamp(uCloudC.y * 1.7, 0.0, 1.0)), uCloudC.w * (1.0 - smoothstep(0.0, 0.3, hh))); } }
              S += amb;
              if (uBolt.w > 0.001) { vec3 b = p - uBolt.xyz; S += uBoltCol * (uBolt.w * 9.0e5 / (9.0e4 + dot(b, b))); }
              float w = T * (1.0 - Tr), tk = tl * 0.001;
              L += w * S; wS += w; dS += w * tk; d2S += w * tk * tk; T *= Tr;
              if (T < 0.02) { T = 0.0; break; }
              clear = 0; inside = true;
            } else { clear++; inside = false; tc = ts; }
            t += ds;
          }
          if (wS > 0.0005) {
            // the air between: the cloud fades into the haze like everything else, at its own distance
            float dm = dS / wS * 1000.0; float Ta = exp(-cwHazeOD(ro.y, rd.y, dm));
            L = L * Ta + cwHazeCol(rd) * (1.0 - Ta) * wS;
          }
          oCol = vec4(L, T); oInfo = vec4(dS, d2S, 0.0, 1.0);
        }`
    });
  }
  // the pass after the march: each 4 x 4 block averaged (four taps), less where the cloud is near and its steps were short
  function softenMat() {
    return new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, fog: false,
      uniforms: { tA: { value: null }, tB: { value: null }, uPx: { value: new THREE.Vector2() } },
      vertexShader: 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `layout(location = 0) out highp vec4 oCol; layout(location = 1) out highp vec4 oInfo;
        in vec2 vUv; uniform sampler2D tA, tB; uniform vec2 uPx;
        void main(){
          ivec2 c = ivec2(gl_FragCoord.xy), mx = textureSize(tA, 0) - 1; vec4 A = vec4(0.0), B = vec4(0.0);
          for (int j = -1; j <= 2; j++) for (int i = -1; i <= 2; i++) { ivec2 q = clamp(c + ivec2(i, j), ivec2(0), mx); A += texelFetch(tA, q, 0); B += texelFetch(tB, q, 0); }
          oCol = A / 16.0; oInfo = B / 16.0;
        }`
    });
  }
  CL.init = function () {
    const q = W.Q; WN = q.weather; NN = q.noise;
    noise = makeNoise(NN);
    const t3 = new THREE.Data3DTexture(noise, NN, NN, NN); t3.format = THREE.RGBAFormat; t3.type = THREE.UnsignedByteType; t3.wrapS = t3.wrapT = t3.wrapR = THREE.RepeatWrapping; t3.minFilter = THREE.LinearMipmapLinearFilter; t3.magFilter = THREE.LinearFilter; t3.generateMipmaps = true; t3.unpackAlignment = 1; t3.needsUpdate = true;
    W.U.tNoise.value = t3; W.U.uCloudB.value.z = 1 / SHAPE; W.U.uCloudA.value.z = 1 / TILE;
    mat = CL.mat = marchMat(q); soft = softenMat();
    CL.on = false;
  };
  let madeCover = -1, madeType = -1, madeRain = -1;
  CL.set = function (m) {
    const c = CL.spec = m.clouds, U = W.U;
    U.uCloudA.value.set(c.base, c.top, 1 / TILE, c.sigma || 0.045);
    U.uCloudB.value.w = 0.32; U.uCloudC.value.set(0, c.dark || 0, c.rain || 0, CW.clamp((c.cover - 0.45) * 1.8, 0, 0.95));
    U.uCloudUnder.value.copy(U.uAmb.value).multiplyScalar(0.85);
    U.uCloudLit.value.setRGB(1, 1, 1);
    CL.on = c.cover > 0.1 && !CW.params.has('noclouds');
    // the weather map is painted again only when what is in it changes
    if (Math.abs(c.cover - madeCover) > 0.02 || Math.abs(c.type - madeType) > 0.05 || Math.abs(c.rain - madeRain) > 0.1) { madeCover = c.cover; madeType = c.type; madeRain = c.rain; makeWeather({ cover: c.cover, type: c.type, rain: c.rain, seed: 5 }); }
  };
  // the layer drifts with the wind (stronger aloft)
  CL.frame = function (dt) {
    const w = CW.wx, v = 2 + w.wind * 1.5; wx -= Math.sin(w.from) * v * dt; wz += Math.cos(w.from) * v * dt; W.U.uCloudB.value.x = wx; W.U.uCloudB.value.y = wz;
  };
  /* draw the layer for this camera into its own small target, and soften it; returns the target the scene reads */
  const r = new V3(), u = new V3(), f = new V3(), OPT = { count: 2, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  CL.render = function (R, cam, w, h) {
    const cw = Math.max(8, Math.ceil(w * W.Q.cloud.res)), ch = Math.max(8, Math.ceil(h * W.Q.cloud.res));
    if (!target || target.width !== cw || target.height !== ch) {
      if (target) { target.dispose(); targetB.dispose(); }
      target = new THREE.WebGLRenderTarget(cw, ch, OPT); targetB = CL.target = new THREE.WebGLRenderTarget(cw, ch, OPT);
    }
    cam.updateMatrixWorld(); const U = mat.uniforms, t = Math.tan(cam.fov * CW.DEG / 2);
    r.setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(t * cam.aspect); u.setFromMatrixColumn(cam.matrixWorld, 1).multiplyScalar(t); f.setFromMatrixColumn(cam.matrixWorld, 2).negate();
    U.uCamR.value.copy(r); U.uCamU.value.copy(u); U.uCamF.value.copy(f); U.uCamPos.value.setFromMatrixPosition(cam.matrixWorld);
    R.blit(mat, target);
    soft.uniforms.tA.value = target.textures[0]; soft.uniforms.tB.value = target.textures[1]; soft.uniforms.uPx.value.set(1 / cw, 1 / ch);
    R.blit(soft, targetB);
    // the softened picture sits half a (cloud) pixel up and right of the true one: the scene reads it shifted back
    W.U.uView.value.z = 0.5 / cw; W.U.uView.value.w = 0.5 / ch;
    return targetB;
  };

  // ---------------------------------------------------------------- rain past the camera, and lightning inside the cloud
  let rain = null, next = 7, strike = -1;
  const BOX = new V3(70, 40, 70), off = new V3(), FALL = new V3(0, -9.5, 0), camVel = new V3(), camPrev = new V3(), tC = new THREE.Color(), at = new V3(), rnd = CW.rand(91);
  CL.weatherInit = function () {
    const N = [500, 1100, 1800][CW.S.quality | 0];
    const base = new THREE.PlaneGeometry(1, 1); base.translate(0, 0.5, 0);
    const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position);
    const seed = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) seed[i] = rnd();
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 3)); g.instanceCount = N;
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      uniforms: { uBox: { value: BOX }, uOff: { value: off }, uFall: { value: FALL }, uVel: { value: camVel }, uRain: { value: 0 }, uCol: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: `attribute vec3 aSeed; uniform vec3 uBox, uOff, uFall, uVel; uniform float uRain; varying float vA, vX;
        void main(){
          vec3 c = cameraPosition, p = c + (fract((aSeed * uBox + uOff - c) / uBox) - 0.5) * uBox;
          vec3 tail = (uFall - uVel) * 0.02;
          vec3 q = p - tail * position.y, view = normalize(q - c), side = normalize(cross(tail, view) + vec3(1e-5, 0.0, 0.0));
          float d = distance(c, q);
          q += side * position.x * max(0.015, d * 0.0015);
          vA = uRain * smoothstep(2.0, 7.0, d) * (1.0 - smoothstep(uBox.x * 0.36, uBox.x * 0.5, d)) * (0.45 + 0.55 * aSeed.y) * (1.0 - position.y * 0.6);
          vX = position.x * 2.0;
          gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
        }`,
      fragmentShader: `uniform vec3 uCol; varying float vA, vX; void main(){ float a = vA * (1.0 - vX * vX); if (a < 0.003) discard; gl_FragColor = vec4(uCol, a); }`
    });
    rain = new THREE.Mesh(g, m); rain.frustumCulled = false; rain.renderOrder = 950; rain.name = 'rain'; rain.visible = false; W.scene.add(rain); W.rainMesh = rain;
  };
  CL.weather = function (dt, cam) {
    if (!rain) return;
    const U = W.U, base = U.uCloudA.value.x, k = (CL.spec ? CL.spec.rain : 0) * (1 - CW.smooth(base - 40, base + 200, cam.y));
    if (dt > 0) { camVel.copy(cam).sub(camPrev).multiplyScalar(1 / dt); if (camVel.lengthSq() > 500 * 500) camVel.set(0, 0, 0); }
    camPrev.copy(cam);
    rain.visible = k > 0.02;
    if (rain.visible) {
      const w = CW.wx; FALL.set(-Math.sin(w.from) * w.wind, -9.5, Math.cos(w.from) * w.wind);
      off.addScaledVector(FALL, dt); off.x %= BOX.x; off.y %= BOX.y; off.z %= BOX.z;
      const u = rain.material.uniforms; u.uRain.value = k * 0.6;
      u.uCol.value.copy(U.uZen.value).multiplyScalar(0.7).add(tC.copy(U.uHor.value).multiplyScalar(0.8)).addScalar(0.02);
    }
    // lightning: a soft swell (0.4 s) and fade (0.8 s) in one part of the cloud, at least 6 s apart; never a flash of the whole screen
    if (CW.wx.storm && dt > 0 && CL.on) {
      next -= dt;
      if (next <= 0 && strike < 0) { next = 6 + rnd() * 9; strike = 0; const a = rnd() * CW.TAU, r = 2500 + rnd() * 7000; at.set(cam.x + Math.sin(a) * r, base + 500 + rnd() * 900, cam.z + Math.cos(a) * r); }
    }
    if (strike >= 0) { strike += dt; const i = strike < 0.4 ? CW.smooth(0, 0.4, strike) : 1 - CW.smooth(0.4, 1.2, strike); U.uBolt.value.set(at.x, at.y, at.z, i * 0.35); if (strike > 1.2) { strike = -1; U.uBolt.value.w = 0; } }
  };
})();
