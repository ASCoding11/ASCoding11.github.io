/*
 * Greenroom: the look. One light for everything: water, foam, spray, sky, land, surfer and board are all drawn by shaders that read
 * the same few uniforms (SF.U), so when the time of day moves, all of it moves together.
 *
 *   SF.LIGHT      a palette for each place, in the order you surf them
 *   SF.setLight   (i, j, t, dir) blends two of them into SF.U; dir is which way the wave peels, so the sun stays on the same side of it
 *   SF.propMat    anything that isn't water      SF.sky  the sky      SF.Post  glow and a gentle grade (High only)
 * Every colour is finished in its own shader, so Low looks the same with no post-processing.
 */
(function () {
  'use strict';
  const SF = window.SF, T = window.THREE, { lerp, smooth, rng } = SF, PI = Math.PI, TAU = PI * 2, clamp = SF.clamp;
  const lin = SF.lin = (h) => { const n = parseInt(h.slice(1), 16), f = (v) => Math.pow(v / 255, 2.2); return [f(n >> 16), f(n >> 8 & 255), f(n & 255)]; };

  // sun: [turn from straight down the line, + is out to sea behind the wave, - is the beach; height] in degrees; sunC its light; zen, hor the sky; glow round
  // the sun; shade the light in the shadows; far the haze over the sea; deep and thin the water, thick and with light coming through; bed what shows through
  // calm water; fog per metre; cloud how much of the sky; star, lamp, plank (glowing plankton) 0..1; wind how much spray blows off the lip
  const LIGHT = SF.LIGHT = [
    { id: 'dawn', sun: [34, 13], sunC: '#ffc489', sunK: 2.7, zen: '#4f7fbd', hor: '#ffd3a8', glow: '#ff9f4f', shade: '#7f9ccf', shK: 0.62, far: '#f0c3a4', deep: '#0a3a48', thin: '#3fae9c', bed: '#3a7f80', fog: 0.00085, cloud: 0.42, star: 0, lamp: 0, plank: 0, wind: 0.75, ex: 1.0 },
    { id: 'reef', sun: [-52, 47], sunC: '#fff0d2', sunK: 2.9, zen: '#1a5fc0', hor: '#aee0f4', glow: '#ffe2ae', shade: '#6da2dc', shK: 0.66, far: '#b9e2ee', deep: '#035a78', thin: '#33d6c4', bed: '#2fb7b8', fog: 0.0006, cloud: 0.33, star: 0, lamp: 0, plank: 0, wind: 0.6, ex: 0.80 },
    { id: 'cove', sun: [22, 30], sunC: '#dfe8ea', sunK: 1.05, zen: '#7f95a3', hor: '#c9d3d4', glow: '#e9ecea', shade: '#93a7b2', shK: 0.86, far: '#bcc8ca', deep: '#0d3436', thin: '#4d9c80', bed: '#2c5a55', fog: 0.0024, cloud: 0.92, star: 0, lamp: 0.25, plank: 0, wind: 0.45, ex: 0.98 },
    { id: 'dusk', sun: [30, 6.5], sunC: '#ff9355', sunK: 2.5, zen: '#33407f', hor: '#ff9d72', glow: '#ff6a35', shade: '#7a78b8', shK: 0.60, far: '#e88f7c', deep: '#10294a', thin: '#4d9a94', bed: '#2d4d6a', fog: 0.0011, cloud: 0.58, star: 0.12, lamp: 0.75, plank: 0, wind: 0.8, ex: 1.04 },
    { id: 'night', sun: [30, 24], sunC: '#bcd4ff', sunK: 1.05, zen: '#091433', hor: '#234c74', glow: '#8fb4ff', shade: '#4a70ac', shK: 0.50, far: '#1f4365', deep: '#06202e', thin: '#2b8598', bed: '#0d3444', fog: 0.0012, cloud: 0.26, star: 1, lamp: 1, plank: 1, wind: 0.5, ex: 1.6 }
  ];
  const COLS = ['sunC', 'zen', 'hor', 'glow', 'shade', 'far', 'deep', 'thin', 'bed'];
  for (const l of LIGHT) for (const k of COLS) l[k] = lin(l[k]);

  const v3 = () => ({ value: new T.Vector3() }), f1 = (v) => ({ value: v || 0 });
  const U = SF.U = { uSun: v3(), uSunC: v3(), uZen: v3(), uHor: v3(), uGlow: v3(), uShade: v3(), uFarC: v3(), uDeep: v3(), uThin: v3(), uBed: v3(), uFog: f1(0.001), uCloud: f1(), uStar: f1(), uLamp: f1(), uPlank: f1(), uEx: f1(1), uT: f1(),
    uIn: f1(), uNoise: { value: null }, uFoamT: { value: null }, uRip: { value: null }, uSkT: { value: null }, uSkM: { value: new T.Matrix4() }, uSkOn: f1(1), uPx: f1(700) };
  SF.light = { el: 0.2, az: 0, wind: 0 };
  const mix3 = (u, a, b, t, k) => { u.value.set(lerp(a[0], b[0], t) * k, lerp(a[1], b[1], t) * k, lerp(a[2], b[2], t) * k); };
  SF.setLight = function (i, j, t, dir) {
    const a = LIGHT[i], b = LIGHT[j == null ? i : j], D = dir || 1, az = lerp(a.sun[0], b.sun[0], t = t || 0) * D * PI / 180, el = lerp(a.sun[1], b.sun[1], t) * PI / 180;
    U.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); SF.light.el = el; SF.light.az = az; SF.light.wind = lerp(a.wind, b.wind, t);
    mix3(U.uSunC, a.sunC, b.sunC, t, lerp(a.sunK, b.sunK, t)); mix3(U.uShade, a.shade, b.shade, t, lerp(a.shK, b.shK, t) * 1.5);
    for (const [u, k] of [['uZen', 'zen'], ['uHor', 'hor'], ['uGlow', 'glow'], ['uFarC', 'far'], ['uDeep', 'deep'], ['uThin', 'thin'], ['uBed', 'bed']]) mix3(U[u], a[k], b[k], t, 1);
    for (const [u, k] of [['uFog', 'fog'], ['uCloud', 'cloud'], ['uStar', 'star'], ['uLamp', 'lamp'], ['uPlank', 'plank'], ['uEx', 'ex']]) U[u].value = lerp(a[k], b[k], t);
  };

  // ---------- pictures made here: tiling noise, foam lace and ripples ----------
  function tileNoise(n, cells, oct, seed) { // smooth noise that wraps, 0..1
    const out = new Float32Array(n * n); let amp = 1;
    for (let o = 0; o < oct; o++) {
      const c = cells << o, r = rng(seed + o * 17), g = new Float32Array(c * c); for (let i = 0; i < g.length; i++) g[i] = r();
      for (let y = 0; y < n; y++) { const fy = y / n * c, j = fy | 0, v0 = fy - j, v = v0 * v0 * (3 - 2 * v0), j1 = (j + 1) % c; for (let x = 0; x < n; x++) { const fx = x / n * c, i = fx | 0, u0 = fx - i, u = u0 * u0 * (3 - 2 * u0), i1 = (i + 1) % c; out[y * n + x] += amp * lerp(lerp(g[j * c + i], g[j * c + i1], u), lerp(g[j1 * c + i], g[j1 * c + i1], u), v); } }
      amp *= 0.5;
    }
    return norm(out);
  }
  function norm(o) { let lo = 1e9, hi = -1e9; for (const v of o) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < o.length; i++) o[i] = (o[i] - lo) / (hi - lo); return o; }
  function cells(n, c, seed) { // how far to the two nearest of a scatter of points, wrapping: bubbles and foam lace
    const r = rng(seed), P = []; for (let i = 0; i < c * c; i++) P.push(r(), r()); const a = new Float32Array(n * n), b = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * c, v = y / n * c, i = u | 0, j = v | 0; let d1 = 9, d2 = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const k = (((j + q + c) % c) * c + (i + p + c) % c) * 2, dx = i + p + P[k] - u, dy = j + q + P[k + 1] - v, d = Math.sqrt(dx * dx + dy * dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } a[y * n + x] = d1; b[y * n + x] = d2 - d1; }
    return [a, b];
  }
  function tex(data, n, aniso) { const t = new T.DataTexture(data, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso || 1; t.needsUpdate = true; return t; }
  SF.makeTextures = function (aniso) {
    const n = 256, a = tileNoise(n, 4, 6, 3), b = tileNoise(n, 6, 5, 77), c = tileNoise(n, 16, 3, 9), r = rng(5), d = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = r() * 255; }
    U.uNoise.value = tex(d, n, aniso);
    // foam: r the lace (thin walls between big cells, torn by noise), g small bubbles, b broad patches, a fine froth
    const w = tileNoise(n, 5, 4, 51), w2 = tileNoise(n, 5, 4, 52), [, l0] = cells(n, 7, 61), [, l1] = cells(n, 15, 62), [f0] = cells(n, 34, 63), e = new Uint8Array(n * n * 4), at = (A, x, y) => A[((y % n + n) % n) * n + (x % n + n) % n];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, qx = Math.round(x + (w[i] - 0.5) * 34), qy = Math.round(y + (w2[i] - 0.5) * 34), k0 = 1 - smooth(0.02, 0.26, at(l0, qx, qy)), k1 = 1 - smooth(0.02, 0.30, at(l1, qx, qy)), z = clamp(Math.max(k0, k1 * 0.72) * (0.55 + 0.7 * a[i]), 0, 1); e[i * 4] = z * 255; e[i * 4 + 1] = clamp(1 - f0[i] * 1.5, 0, 1) * 255; e[i * 4 + 2] = b[i] * 255; e[i * 4 + 3] = c[i] * 255; }
    U.uFoamT.value = tex(e, n, aniso);
    // ripples: which way small waves lean (rg), and their height (b)
    const h = new Float32Array(n * n), q1 = tileNoise(n, 7, 4, 71), q2 = tileNoise(n, 11, 4, 72), R = rng(73), Wv = []; for (let i = 0; i < 22; i++) { const m = 2 + (R() * 13 | 0), an = (R() - 0.5) * 2.1; Wv.push([Math.round(m * Math.cos(an)), Math.round(m * Math.sin(an)), R() * TAU, 1 / Math.pow(m, 0.9)]); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; let s = 0; const px = x / n + (q1[i] - 0.5) * 0.05, py = y / n + (q2[i] - 0.5) * 0.05; for (const k of Wv) { const z = Math.sin((px * k[0] + py * k[1]) * TAU + k[2]); s += (1 - Math.abs(z)) * k[3]; } h[i] = s; }
    norm(h); const f = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = at(h, x + 1, y) - at(h, x - 1, y), dy = at(h, x, y + 1) - at(h, x, y - 1); f[i * 4] = clamp(128 - dx * 5 * 127, 0, 255); f[i * 4 + 1] = clamp(128 - dy * 5 * 127, 0, 255); f[i * 4 + 2] = h[i] * 255; f[i * 4 + 3] = q1[i] * 255; }
    U.uRip.value = tex(f, n, aniso);
  };

  // ---------- shared shader code ----------
  SF.GLSL = `
    uniform vec3 uSun, uSunC, uZen, uHor, uGlow, uShade, uFarC, uDeep, uThin, uBed; uniform float uFog, uEx, uLamp, uT, uIn;
    vec3 skyCol(vec3 d) { // the sky without its clouds: what water mirrors and what distance fades into
      float y = d.y, s = max(dot(d, uSun), 0.0), up = max(y, 0.0);
      vec3 c = mix(uZen, uHor, exp(-up * 5.4) * 0.94 + 0.03);
      float n = exp(-abs(y - uSun.y * 0.4) * 3.0);
      #ifdef LOW
      float s2 = s * s, s4 = s2 * s2, s8 = s4 * s4; c += uGlow * (s4 * s * 0.34 * n + s8 * s8 * s8 * 0.32);
      #else
      c += uGlow * (pow(s, 5.0) * 0.36 * n + pow(s, 26.0) * 0.30 + pow(s, 220.0) * 0.55);
      #endif
      return mix(c, mix(uFarC, c, 0.45), smoothstep(0.05, -0.04, y));
    }
    vec3 haze(vec3 col, vec3 wp, float extra) {
      vec3 v = wp - cameraPosition; float l = length(v); vec3 d = v / l; d.y = max(d.y, 0.0);
      float f = clamp(max(1.0 - exp(-l * uFog), extra), 0.0, 1.0);
      return mix(col, skyCol(d), f);
    }
    vec3 finish(vec3 c) { c *= uEx * 0.82; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = clamp(c, 0.0, 1.0);
      #ifdef LOW
      return sqrt(c) * (0.94 + 0.06 * c);
      #else
      return pow(c, vec3(1.0 / 2.2));
      #endif
    }
  `;
  const KEYS = ['uSun', 'uSunC', 'uZen', 'uHor', 'uGlow', 'uShade', 'uFarC', 'uDeep', 'uThin', 'uBed', 'uFog', 'uEx', 'uLamp', 'uT', 'uIn'];
  const std = SF.std = () => { const o = {}; for (const k of KEYS) o[k] = U[k]; return o; };
  SF.low = false; const low = SF.lowDef = (d) => { d = d || {}; if (SF.low) d.LOW = 1; return d; };

  // ---------- everything that isn't water ----------
  // geometry from ../modelkit.js: attributes color (linear) and surf (roughness, metalness, glow). o: hero (the surfer), rim, side, wet (0..1: darker and
  // shinier, for a wetsuit, a board or a rock at the waterline), inst (instanced, with iTint: rgb colour, a how much sun it gets), leaf (light comes through)
  SF.propMat = function (o) {
    o = o || {}; const u = std(); u.uNoise = U.uNoise; u.uRim = f1(o.rim == null ? 0.5 : o.rim); u.uWet = f1(o.wet || 0); u.uPlank = U.uPlank;
    return new T.ShaderMaterial({
      uniforms: u, side: o.side || T.FrontSide, defines: low({ HERO: o.hero ? 1 : 0, LEAF: o.leaf ? 1 : 0 }),
      vertexShader: `attribute vec3 color, surf; varying vec3 vW, vN, vC, vF;
        #include <skinning_pars_vertex>
        #ifdef USE_INSTANCING
        attribute vec4 iTint; varying vec4 vI;
        #endif
        void main() {
          vec3 transformed = position, objectNormal = normal;
          #include <skinbase_vertex>
          #include <skinnormal_vertex>
          #include <skinning_vertex>
          vec4 w = vec4(transformed, 1.0); vec3 n = objectNormal;
          #ifdef USE_INSTANCING
          w = instanceMatrix * w; n = mat3(instanceMatrix) * n; vI = iTint;
          #endif
          w = modelMatrix * w; vN = mat3(modelMatrix) * n; vW = w.xyz; vC = color; vF = surf; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: SF.GLSL + `
        uniform sampler2D uNoise; uniform float uRim, uWet, uPlank; varying vec3 vW, vN, vC, vF;
        #ifdef USE_INSTANCING
        varying vec4 vI;
        #endif
        void main() {
          float cd = distance(cameraPosition, vW);
          vec3 N = normalize(vN), V = (cameraPosition - vW) / cd, L = uSun; if (!gl_FrontFacing) N = -N; vec3 col = vC; float sun = 1.0, ro = vF.x;
          #ifdef USE_INSTANCING
          col *= vI.xyz; sun = vI.w;
          #endif
          col *= 1.0 - 0.45 * uWet * (1.0 - vF.y); ro = mix(ro, 0.30, uWet * 0.8);
          float nl = dot(N, L), d = mix(smoothstep(-0.05, 1.0, nl), smoothstep(-0.45, 1.0, nl), 0.3);
          vec3 amb = mix(uShade * 0.50 + uThin * 0.16 * (uShade + uSunC * 0.2), uShade * 1.02, N.y * 0.5 + 0.5); // sky from above, light off the water from below
          #if HERO
          amb *= 1.16; sun *= 1.0 - 0.75 * uIn; amb += uThin * uIn * 0.30 * (uSunC + uShade);                     // green light inside the barrel
          #endif
          vec3 c = col * (amb + uSunC * d * 0.70 * sun);
          float nv = max(dot(N, V), 0.0), rim = pow(1.0 - nv, 3.0), back = pow(max(dot(-V, L), 0.0), 2.0);
          #if LEAF
          c += col * uSunC * vec3(0.9, 1.0, 0.35) * pow(max(dot(-V, L), 0.0), 3.0) * 0.5 * sun;
          #endif
          c += uRim * rim * (uShade * 0.35 + uSunC * back * 0.9 * sun) * (0.3 + 0.6 * col);
          vec3 H = normalize(L + V); float gl = 1.0 - ro; if (gl > 0.05) { c += uSunC * sun * pow(max(dot(N, H), 0.0), 8.0 + 260.0 * gl * gl) * gl * gl * 1.6; vec3 R = reflect(-V, N); c += skyCol(vec3(R.x, abs(R.y), R.z)) * gl * gl * (0.10 + 0.9 * pow(1.0 - nv, 4.0)) * (vF.y > 0.5 ? 1.2 : 0.7); }
          c += vC * vF.z * mix(0.55, 2.6, uLamp);
          gl_FragColor = vec4(finish(haze(c, vW, 0.0)), 1.0);
        }`
    });
  };

  // ---------- the sky ----------
  SF.sky = function (q) {
    const u = std(); u.uNoise = U.uNoise; u.uCloud = U.uCloud; u.uStar = U.uStar; u.uDrift = f1(0); SF.skyU = u;
    const m = new T.Mesh(new T.SphereGeometry(4000, 40, 24), new T.ShaderMaterial({
      uniforms: u, side: T.BackSide, depthWrite: false, defines: low({ MED: q > 0 ? 1 : 0 }),
      vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = (projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0)).xyww; }',
      fragmentShader: SF.GLSL + `
        uniform sampler2D uNoise; uniform float uCloud, uStar, uDrift; varying vec3 vD;
        float cl(vec2 p) {
          #ifdef LOW
          return texture2D(uNoise, p * 1.3).r;
          #else
          return texture2D(uNoise, p).r * 0.62 + texture2D(uNoise, p * 2.7 + 0.31).g * 0.26 + texture2D(uNoise, p * 7.1 + 0.7).b * 0.12;
          #endif
        }
        void main() {
          vec3 d = normalize(vD); vec3 c = skyCol(d); float s = max(dot(d, uSun), 0.0);
          if (uStar > 0.01) {
            // each cell of the sky may hold one star, anywhere in it: a sum of sines, not a texture, so neighbours have nothing in common
            vec3 sd = d * 46.0; vec2 cu = abs(d.y) > 0.72 ? sd.xz : abs(d.x) > abs(d.z) ? sd.zy : sd.xy; float fs = abs(d.y) > 0.72 ? 17.0 : abs(d.x) > abs(d.z) ? 5.0 : 0.0; vec2 ce = floor(cu); vec3 r = fract(sin(vec3(dot(ce, vec2(127.1, 311.7)) + fs, dot(ce, vec2(269.5, 183.3)) + fs, dot(ce, vec2(419.2, 371.9)) + fs)) * 43758.5453); vec2 o = cu - ce - 0.12 - 0.76 * r.yz;
            float mg = fract(r.x * 91.7), tw = 0.75 + 0.25 * sin(uT * (2.0 + 5.0 * mg) + r.y * 40.0);
            c += mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.92, 0.80), fract(r.z * 37.0)) * smoothstep(mix(0.055, 0.12, mg * mg * mg), 0.0, length(o)) * step(0.62, r.x) * tw * uStar * smoothstep(0.02, 0.3, d.y) * (0.25 + 2.1 * mg * mg * mg) * (1.0 - smoothstep(0.90, 0.99, s));
            c += vec3(0.15, 0.2, 0.36) * uStar * smoothstep(0.35, 0.0, abs(d.x * 0.7 - d.y * 0.7 + 0.42)) * cl(d.xy * 0.6) * 0.42;
          }
          vec2 p = d.xz / (max(d.y, 0.0) + 0.13) * 0.075 + vec2(uDrift, uDrift * 0.4); float n = cl(p), k = smoothstep(1.0 - uCloud, 1.32 - uCloud * 0.75, n + 0.16) * smoothstep(0.0, 0.10, d.y);
          #if MED
          float n2 = cl(p + normalize(uSun.xz + 0.001) * 0.012), edge = clamp((n - n2) * 5.0 + 0.45, 0.0, 1.0);
          #else
          float edge = 0.55;
          #endif
          vec3 cc = mix(mix(uZen, uHor, 0.62) * 0.92 + uShade * 0.08, uHor * 0.75 + uSunC * 0.26 + uGlow * pow(s, 5.0) * 0.8, edge); c = mix(c, cc, k * 0.86);
          float moon = step(0.5, uStar), disc = mix(smoothstep(0.99972, 0.99990, s), smoothstep(0.99925, 0.99940, s), moon), face = mix(1.0, 0.62 + 0.55 * texture2D(uNoise, d.xy * 5.0).r, moon);
          c += uSunC * (disc * face * mix(5.0, 1.5, moon) + (0.55 * pow(s, 2600.0) + 0.20 * pow(s, 420.0) + 0.09 * pow(s, 70.0)) * mix(1.0, 0.35, moon)) * (1.0 - k * 0.7) * (1.0 - smoothstep(0.7, 0.95, uCloud)) * step(-0.01, d.y);
          gl_FragColor = vec4(finish(c), 1.0);
        }` }));
    m.renderOrder = 20; m.frustumCulled = false; return m; // last of the solid things: only the sky you can see is drawn
  };

  // ---------- glow and grade ----------
  SF.Post = class {
    constructor(r) {
      this.r = r; this.sc = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const vs = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
      const mk = (u, fs) => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 v; ' + fs, depthTest: false, depthWrite: false });
      this.bright = mk({ t: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t; uniform vec2 px; void main() { vec3 c = texture2D(t, v + px).rgb + texture2D(t, v - px).rgb + texture2D(t, v + vec2(px.x, -px.y)).rgb + texture2D(t, v - vec2(px.x, -px.y)).rgb; c *= 0.25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.88, 1.0, l), 1.0); }');
      this.blur = mk({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, v).rgb * 0.227; c += (texture2D(t, v + d * 1.385).rgb + texture2D(t, v - d * 1.385).rgb) * 0.316; c += (texture2D(t, v + d * 3.231).rgb + texture2D(t, v - d * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }');
      // uS: speed blur at the edges; uW: water running down the lens (0..1); uD: under water after a fall (0..1)
      this.out = mk({ t: { value: null }, a: { value: null }, b: { value: null }, n: U.uRip, uS: f1(0), uT: U.uT, uK: f1(0.42), uW: f1(0), uD: f1(0), uDeep: U.uDeep, uThin: U.uThin }, `uniform sampler2D t, a, b, n; uniform float uS, uT, uK, uW, uD; uniform vec3 uDeep, uThin;
        void main() { vec2 q = v - 0.5, u = v; float wet = 0.0;
          if (uW > 0.01) { vec2 a1 = vec2(v.x * 0.55, v.y * 0.22 + uT * 0.05), a2 = vec2(v.x * 0.9 + 0.3, v.y * 0.3 + uT * 0.11); vec4 w = textureLod(n, a1, 4.0), w2 = textureLod(n, a2, 4.0); wet = uW * smoothstep(0.22, 0.62, length(q * vec2(1.0, 0.85))) * smoothstep(0.35, 0.65, w.a + (w2.a - 0.5) * 0.5); u += ((w.xy - 0.5) * 0.045 + (w2.xy - 0.5) * 0.03) * wet; /* smooth sheets, and only toward the edges: never over the surfer */ }
          if (uD > 0.01) u += (textureLod(n, v * 0.3 + uT * 0.04, 4.0).xy - 0.5) * 0.05 * uD;
          vec3 c = texture2D(t, u).rgb;
          if (uS > 0.01) { vec3 s = c; for (int i = 1; i < 5; i++) s += texture2D(t, u - q * uS * 0.014 * float(i)).rgb; c = mix(c, s / 5.0, smoothstep(0.25, 0.65, length(q * vec2(1.0, 0.8)))); }
          vec3 g = texture2D(a, u).rgb * 0.55 + texture2D(b, u).rgb * 0.75; c = 1.0 - (1.0 - c) * (1.0 - g * uK * (1.0 + wet * 0.8));
          float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.08); c = mix(c, c * c * (3.0 - 2.0 * c), 0.20); c += vec3(0.0, 0.010, 0.020) * (1.0 - l); c *= 1.0 - 0.28 * smoothstep(0.38, 0.95, length(q * vec2(1.05, 0.95)));
          c = mix(c, pow(mix(uDeep, uThin, 0.25 + 0.5 * v.y), vec3(0.4545)) * (0.45 + 0.7 * l), uD * 0.85);
          c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0; gl_FragColor = vec4(c, 1.0); }`);
      this.q = new T.Mesh(new T.PlaneGeometry(2, 2), this.out); this.q.frustumCulled = false; this.sc.add(this.q); this.w = 0;
    }
    size() { const v = this.r.getDrawingBufferSize(new T.Vector2()); if (v.x === this.w && v.y === this.h) return; this.w = v.x; this.h = v.y; this.free(); const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
      this.main = new T.WebGLRenderTarget(v.x, v.y, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, samples: 4 }); const mk = (k) => new T.WebGLRenderTarget(Math.max(2, v.x / k | 0), Math.max(2, v.y / k | 0), o); this.a1 = mk(4); this.a2 = mk(4); this.b1 = mk(12); this.b2 = mk(12); }
    free() { for (const k of ['main', 'a1', 'a2', 'b1', 'b2']) if (this[k]) { this[k].dispose(); this[k] = null; } }
    pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
    render(scene, cam, speed, wet, down) {
      this.size(); const r = this.r; r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); const B = this.blur.uniforms;
      this.bright.uniforms.t.value = this.main.texture; this.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, this.a1);
      B.t.value = this.a1.texture; B.d.value.set(4 / this.w, 0); this.pass(this.blur, this.a2); B.t.value = this.a2.texture; B.d.value.set(0, 4 / this.h); this.pass(this.blur, this.a1);
      B.t.value = this.a1.texture; B.d.value.set(12 / this.w, 0); this.pass(this.blur, this.b2); B.t.value = this.b2.texture; B.d.value.set(0, 12 / this.h); this.pass(this.blur, this.b1);
      const o = this.out.uniforms; o.t.value = this.main.texture; o.a.value = this.a1.texture; o.b.value = this.b1.texture; o.uS.value = speed || 0; o.uW.value = wet || 0; o.uD.value = down || 0; this.pass(this.out, null);
    }
  };
})();
