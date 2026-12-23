/*
 * Powder Flip: the look. One light for everything: every surface in the game (snow, trees, houses, the skier, the far peaks, the sky)
 * is drawn by the shaders here and reads the same few uniforms (PF.U), so when the time of day moves, all of it moves together.
 *
 *   PF.LIGHT      a palette for each place, in the order you ski them (sunrise to northern lights)
 *   PF.setLight   blends them into PF.U
 *   PF.propMat    trees, rocks, cabins, the skier     PF.snowMat  the ground     PF.sky, PF.peaks  what's far away
 *   PF.Post       glow and a gentle grade (High only: the colours are finished in each shader, so Low looks the same without it)
 */
(function () {
  'use strict';
  const PF = window.PF, T = window.THREE, MK = window.MK, { clamp, lerp, smooth, rng } = PF, PI = Math.PI, TAU = PI * 2;
  const lin = (h) => { const n = parseInt(h.slice(1), 16), f = (v) => Math.pow(v / 255, 2.2); return [f(n >> 16), f(n >> 8 & 255), f(n & 255)]; };
  PF.lin = lin;

  // sun: [turn from straight ahead (left is -), height] in degrees; sunC its light; zen, hor the sky; glow round the sun; shade the light in
  // the shadows; sea the clouds below; fog per metre; cloud how much of the sky is cloud; star, aur, lamp 0..1; snow falling 0..1
  const LIGHT = PF.LIGHT = [
    { id: 'ridge', sun: [-24, 11], sunC: '#ffc08a', sunK: 2.5, zen: '#3f6fb4', hor: '#ffc9a0', glow: '#ff9a4d', shade: '#6f8fd0', shK: 0.62, sea: '#f0b9a6', seaD: '#8c93c4', fog: 0.0010, cloud: 0.42, star: 0, aur: 0, lamp: 0, fall: 0.15, ex: 1 },
    { id: 'bowl', sun: [-50, 19], sunC: '#ffdcae', sunK: 2.3, zen: '#1c5cb8', hor: '#a9cff0', glow: '#ffd79a', shade: '#5a8cdc', shK: 0.56, sea: '#dfeaf6', seaD: '#86a9d6', fog: 0.0009, cloud: 0.27, star: 0, aur: 0, lamp: 0, fall: 0.2, ex: 0.82 },
    { id: 'pines', sun: [48, 15], sunC: '#ffd193', sunK: 2.55, zen: '#2467b8', hor: '#b7d6ea', glow: '#ffc67a', shade: '#5a8bd2', shK: 0.60, sea: '#dbe7f0', seaD: '#7fa3cc', fog: 0.0013, cloud: 0.3, star: 0, aur: 0, lamp: 0, fall: 0.4, ex: 0.88 },
    { id: 'lake', sun: [16, 9], sunC: '#ffb37c', sunK: 2.4, zen: '#4a6fb6', hor: '#ffc7a8', glow: '#ff9d66', shade: '#7c8fd2', shK: 0.62, sea: '#f3bfb4', seaD: '#8f8fc6', fog: 0.0013, cloud: 0.55, star: 0, aur: 0, lamp: 0.15, fall: 0.1, ex: 1 },
    { id: 'cave', sun: [6, 9], sunC: '#d6f4ff', sunK: 2.1, zen: '#08233f', hor: '#1d6488', glow: '#ff9c62', shade: '#2f7fc0', shK: 0.44, sea: '#5fb2cc', seaD: '#1d4f7c', fog: 0.0062, cloud: 0.3, star: 0, aur: 0, lamp: 0.3, fall: 0.05, ex: 1.06 },
    { id: 'village', sun: [-30, 4.5], sunC: '#ff9a78', sunK: 1.15, zen: '#26386f', hor: '#e79aa0', glow: '#ff7f55', shade: '#6673bd', shK: 0.62, sea: '#b58ab0', seaD: '#4c4f8c', fog: 0.0019, cloud: 0.5, star: 0.35, aur: 0, lamp: 1, fall: 0.6, ex: 1.05 },
    { id: 'night', sun: [28, 30], sunC: '#b9d2ff', sunK: 0.50, zen: '#050b22', hor: '#17405a', glow: '#8fb8ff', shade: '#33589a', shK: 0.30, sea: '#2c4c6e', seaD: '#0f1d3c', fog: 0.0013, cloud: 0.22, star: 1, aur: 1, lamp: 1, fall: 0.25, ex: 1.12 }
  ];
  for (const l of LIGHT) for (const k of ['sunC', 'zen', 'hor', 'glow', 'shade', 'sea', 'seaD']) l[k] = lin(l[k]);

  const v3 = () => ({ value: new T.Vector3() }), f1 = (v) => ({ value: v || 0 });
  const U = PF.U = { uSun: v3(), uSunC: v3(), uZen: v3(), uHor: v3(), uGlow: v3(), uShade: v3(), uSea: v3(), uSeaD: v3(), uFog: f1(0.001), uCloud: f1(), uStar: f1(), uAur: f1(), uLamp: f1(), uEx: f1(1), uT: f1(), uFar: f1(470),
    uCave: f1(), uNoise: { value: null }, uSnowN: { value: null }, uSkT: { value: null }, uSkM: { value: new T.Matrix4() }, uSkOn: f1(1) };
  PF.light = { el: 0.2, az: 0, fall: 0 };
  const mix3 = (u, a, b, t, k) => { u.value.set(lerp(a[0], b[0], t) * k, lerp(a[1], b[1], t) * k, lerp(a[2], b[2], t) * k); };
  PF.setLight = function (i, j, t) {
    const a = LIGHT[i], b = LIGHT[j], az = lerp(a.sun[0], b.sun[0], t) * PI / 180, el = lerp(a.sun[1], b.sun[1], t) * PI / 180, one = lerp(a.sunK, b.sunK, t);
    U.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); PF.light.el = el; PF.light.az = az; PF.light.fall = lerp(a.fall, b.fall, t);
    mix3(U.uSunC, a.sunC, b.sunC, t, one); mix3(U.uZen, a.zen, b.zen, t, 1); mix3(U.uHor, a.hor, b.hor, t, 1); mix3(U.uGlow, a.glow, b.glow, t, 1); mix3(U.uShade, a.shade, b.shade, t, lerp(a.shK, b.shK, t) * 1.5); mix3(U.uSea, a.sea, b.sea, t, 1); mix3(U.uSeaD, a.seaD, b.seaD, t, 1);
    for (const [k, n] of [['uFog', 'fog'], ['uCloud', 'cloud'], ['uStar', 'star'], ['uAur', 'aur'], ['uLamp', 'lamp'], ['uEx', 'ex']]) U[k].value = lerp(a[n], b[n], t);
    U.uCave.value = lerp(i === 4 ? 1 : 0, j === 4 ? 1 : 0, t);
  };

  // ---------- pictures made here: tiling noise, and the bumps in the snow ----------
  function tileNoise(n, cells, oct, seed) { // smooth noise that wraps, 0..1
    const out = new Float32Array(n * n); let amp = 1, sum = 0;
    for (let o = 0; o < oct; o++) {
      const c = cells << o, r = rng(seed + o * 17), g = new Float32Array(c * c); for (let i = 0; i < g.length; i++) g[i] = r();
      for (let y = 0; y < n; y++) { const fy = y / n * c, j = fy | 0, v0 = fy - j, v = v0 * v0 * (3 - 2 * v0), j1 = (j + 1) % c; for (let x = 0; x < n; x++) { const fx = x / n * c, i = fx | 0, u0 = fx - i, u = u0 * u0 * (3 - 2 * u0), i1 = (i + 1) % c; out[y * n + x] += amp * lerp(lerp(g[j * c + i], g[j * c + i1], u), lerp(g[j1 * c + i], g[j1 * c + i1], u), v); } }
      sum += amp; amp *= 0.5;
    }
    let lo = 9, hi = -9; for (let i = 0; i < out.length; i++) { lo = Math.min(lo, out[i]); hi = Math.max(hi, out[i]); } for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo); return out;
  }
  function tex(data, n, aniso) { const t = new T.DataTexture(data, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso || 1; t.needsUpdate = true; return t; }
  PF.makeTextures = function (aniso) {
    const n = 256, a = tileNoise(n, 4, 6, 3), b = tileNoise(n, 6, 5, 77), c = tileNoise(n, 16, 3, 9), r = rng(5), d = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = r() * 255; }
    U.uNoise.value = tex(d, n, aniso);
    // wind-carved snow: long ripples across the wind, soft lumps and grain
    const h = new Float32Array(n * n), w1 = tileNoise(n, 3, 3, 21), g = tileNoise(n, 32, 3, 31), l = tileNoise(n, 8, 3, 41);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, ph = (y / n * 9 + w1[i] * 2.6) * TAU, s = Math.sin(ph) * 0.5 + 0.5; h[i] = Math.pow(s, 1.7) * 0.34 * smooth(0.25, 0.75, l[i]) + l[i] * 0.55 + g[i] * 0.2; }
    const e = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x], k = 7; e[i * 4] = clamp(128 - dx * k * 127, 0, 255); e[i * 4 + 1] = clamp(128 - dy * k * 127, 0, 255); e[i * 4 + 2] = clamp(h[i] * 230, 0, 255); e[i * 4 + 3] = g[i] * 255; }
    U.uSnowN.value = tex(e, n, aniso);
  };

  // ---------- shared shader code ----------
  const COMMON = PF.GLSL = `
    uniform vec3 uSun, uSunC, uZen, uHor, uGlow, uShade, uSea, uSeaD; uniform float uFog, uEx, uFar, uCave, uLamp, uT, uAur;
    vec3 skyCol(vec3 d) {
      float y = d.y, s = max(dot(d, uSun), 0.0), up = max(y, 0.0);
      vec3 c = mix(uZen, uHor, exp(-up * 6.6) * 0.92 + 0.03);
      float n = exp(-abs(y - uSun.y * 0.4) * 3.4);
      #ifdef LOW
      float s2 = s * s, s4 = s2 * s2, s8 = s4 * s4; c += uGlow * (s4 * s * 0.34 * n + s8 * s8 * s8 * 0.32); // Low graphics: the same light, without the costly sums
      #else
      c += uGlow * (pow(s, 5.0) * 0.34 * n + pow(s, 26.0) * 0.30 + pow(s, 220.0) * 0.55);
      #endif
      return mix(c, mix(uSea, c, 0.25), smoothstep(0.02, -0.16, y));
    }
    vec3 haze(vec3 col, vec3 wp, float extra) {
      vec3 v = wp - cameraPosition; float l = length(v); vec3 d = v / l;
      float f = 1.0 - exp(-l * uFog - pow(l / uFar, 5.0) * 2.6); f = clamp(max(f, extra), 0.0, 1.0);
      return mix(col, skyCol(d), f);
    }
    vec3 finish(vec3 c) { c *= uEx * 0.82; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = clamp(c, 0.0, 1.0);
      #ifdef LOW
      return sqrt(c) * (0.94 + 0.06 * c); // near enough to the curve below
      #else
      return pow(c, vec3(1.0 / 2.2));
      #endif
    }
  `;
  const std = () => { const o = {}; for (const k of ['uSun', 'uSunC', 'uZen', 'uHor', 'uGlow', 'uShade', 'uSea', 'uSeaD', 'uFog', 'uEx', 'uFar', 'uCave', 'uLamp', 'uT', 'uAur']) o[k] = U[k]; return o; };
  PF.std = std; PF.low = false; const low = (d) => { if (PF.low) d.LOW = 1; return d; };

  // ---------- the snow ----------
  PF.snowMat = function (q, built) {
    const u = std(); u.uNoise = U.uNoise; u.uSnowN = U.uSnowN; u.uSkT = U.uSkT; u.uSkM = U.uSkM; u.uSkOn = U.uSkOn; u.tShade = { value: null }; u.uOrg = { value: new T.Vector3() }; // x: chunk's middle, y: 1/width, z: start
    return new T.ShaderMaterial({
      uniforms: u, defines: low({ HI: q > 1 ? 1 : 0, MED: q > 0 ? 1 : 0, BUILT: built ? 1 : 0 }), side: T.DoubleSide,
      vertexShader: `attribute vec4 aux; varying vec3 vW, vN; varying vec4 vA; varying vec2 vS; uniform vec3 uOrg;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; vA = aux; vS = vec2((w.x - uOrg.x) * uOrg.y + 0.5, (-w.z - uOrg.z) / 48.0); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: COMMON + `
        uniform sampler2D uNoise, uSnowN, tShade, uSkT; uniform mat4 uSkM; uniform float uSkOn; varying vec3 vW, vN; varying vec4 vA; varying vec2 vS;
        void main() {
          vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; vec3 N0 = normalize(vN); vec2 p = vec2(vW.x, mod(vW.z, 2048.0));
          float ice = vA.x, near = exp(-dist * 0.03), mid = exp(-dist * 0.009);
          vec4 n1 = texture2D(uSnowN, p * 0.115), n3 = texture2D(uNoise, p * 0.011);
          vec2 bump = (n1.xy - 0.5) * (0.42 * mid + 0.1);
          #if MED
          vec4 n2 = texture2D(uSnowN, p.yx * 0.47 + 0.3); bump += (n2.xy - 0.5) * 0.5 * near; bump += (texture2D(uSnowN, p * vec2(0.021, 0.029)).xy - 0.5) * 0.66;
          #endif
          bump *= (1.0 - ice * 0.86) * (0.7 + 0.9 * n3.g);
          #if BUILT
          bump *= 0.35; bump.x += sin(vA.w * 26.0) * 0.17 * near; // raked by hand: fine lines down a built jump
          #endif
          vec3 N = normalize(N0 + vec3(bump.x, 0.0, bump.y)); vec3 L = uSun;
          vec3 sh = vec3(1.0, 1.0, 0.0);
          #if !BUILT
          sh = texture2D(tShade, vS).rgb;
          #endif
          vec4 sp = uSkM * vec4(vW, 1.0); vec3 sc = sp.xyz * 0.5 + 0.5;
          if (uSkOn > 0.5 && sc.x > 0.02 && sc.x < 0.98 && sc.y > 0.02 && sc.y < 0.98) {
            float o = 0.003, k = texture2D(uSkT, sc.xy + vec2(o, o)).r + texture2D(uSkT, sc.xy + vec2(-o, o)).r + texture2D(uSkT, sc.xy + vec2(o, -o)).r + texture2D(uSkT, sc.xy - vec2(o, o)).r;
            sh.r *= 1.0 - 0.25 * k * smoothstep(1.02, 0.9, sc.z);
          }
          float nl = dot(N, L), nl0 = dot(N0, L), lit = clamp(nl * 1.22 + 0.10, 0.0, 1.0) * smoothstep(-0.10, 0.16, nl0);
          float cs = smoothstep(0.40, 0.62, texture2D(uNoise, p * 0.0021 + vec2(uT * 0.0016, uT * 0.0006)).r + (n3.r - 0.5) * 0.10); sh.r *= mix(1.0, 0.42 + 0.58 * cs, 1.0 - uCave); // cloud shadows crossing the slope
          vec3 snow = vec3(0.90, 0.925, 0.965) * (0.93 + 0.1 * n3.r);
          // rock where the sides are steep
          float rk = smoothstep(0.80, 0.62, N0.y + (n3.r - 0.5) * 0.24 + (n1.b - 0.5) * 0.16) * vA.y;
          vec3 rock = mix(vec3(0.105, 0.115, 0.15), vec3(0.24, 0.225, 0.235), n1.b) * (0.7 + 0.6 * n3.b);
          vec3 alb = mix(snow, rock, rk);
          vec3 amb = uShade * (0.40 + 0.42 * N.y) * mix(0.55, 1.0, sh.g);
          vec3 sunl = uSunC * lit * sh.r;
          vec3 c = alb * (amb + sunl * 0.60);
          c += snow * uSunC * vec3(1.0, 0.42, 0.26) * 0.085 * smoothstep(0.34, 0.02, abs(nl0 - 0.03)) * sh.r * (1.0 - rk) * (1.0 - ice); // light bleeding through the edge of a drift
          // glitter: broad sheen toward the sun, and single grains that catch it
          vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.0), back = pow(max(dot(-V, L), 0.0), 3.0);
          c += uSunC * sh.r * (1.0 - rk) * (pow(nh, 24.0) * 0.16 + back * 0.06 * smoothstep(0.0, 0.3, nl));
          #if MED
          { vec2 gp = p * 9.0; vec4 gr = texture2D(uNoise, gp / 256.0); vec2 r2 = texture2D(uNoise, gp / 256.0 * 0.5 + 0.37).ab; vec3 gn = normalize(N + vec3(gr.a - 0.5, 0.0, r2.x - 0.5) * 1.5);
            float g = pow(max(dot(gn, H), 0.0), 90.0) * smoothstep(0.80, 0.98, r2.x) * exp(-dist * 0.06) * smoothstep(4.0, 10.0, dist); c += (uSunC * sh.r * 5.0 + uShade * 0.6) * g * (1.0 - rk); }
          #endif
          // ice: dark and clear, the sky lying on it, white cracks inside
          if (ice > 0.02) {
            float f = pow(1.0 - max(dot(V, normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.8))), 0.0), 4.0); vec3 R = reflect(-V, normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.86))); R.y = abs(R.y);
            float cr = smoothstep(0.022, 0.0, abs(texture2D(uNoise, p * 0.0135).r - 0.5)) + 0.7 * smoothstep(0.03, 0.0, abs(texture2D(uNoise, p * 0.041 + 0.2).g - 0.5)); float fr = smoothstep(0.52, 0.8, n3.g + (n1.b - 0.5) * 0.25);
            vec3 deep = mix(vec3(0.025, 0.12, 0.19), vec3(0.09, 0.31, 0.38), n3.r) * (uShade * 1.2 + uSunC * 0.35 * sh.r);
            vec3 ic = deep + snow * (amb * 0.6 + sunl * 0.4) * clamp(cr * 0.42 * exp(-dist * 0.012), 0.0, 1.0); ic = mix(ic, skyCol(R) * 0.92, 0.14 + 0.8 * f); ic += uSunC * pow(max(dot(R, L), 0.0), 240.0) * 2.2 * sh.r;
            ic = mix(ic, c, clamp(fr * 0.85, 0.0, 1.0)); c = mix(c, ic, smoothstep(0.25, 0.8, ice));
          }
          #if BUILT
          c = mix(c, vec3(0.02, 0.16, 0.52) * (amb + sunl * 0.6), vA.z * 0.82);   // blue dye along the lip, so you can see the edge
          #else
          c = mix(c, vec3(0.03, 0.17, 0.28) * (uShade * 1.3 + 0.1), vA.z);        // down a crevasse
          c += alb * vec3(1.0, 0.50, 0.17) * uLamp * sh.b * 1.25;                 // lamplight lying on the snow
          if (uAur > 0.01) c += alb * mix(vec3(0.03, 0.30, 0.16), vec3(0.12, 0.07, 0.30), smoothstep(0.35, 0.65, texture2D(uNoise, p * 0.0032 + uT * 0.004).g)) * uAur * (0.12 + 0.3 * max(0.0, -N.z)); // and the aurora's
          #endif
          c = haze(c, vW, vA.y > 1.5 ? 1.0 : 0.0);
          if (dist > uFar * 0.86 && fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) < smoothstep(uFar * 0.86, uFar * 1.02, dist)) discard; // the far end melts into the cloud
          gl_FragColor = vec4(finish(c), 1.0);
        }`
    });
  };

  // ---------- everything standing on the snow ----------
  // o: cap (snow on top, 0..1), inst, skin, wrap, glass
  PF.propMat = function (o) {
    o = o || {}; const u = std(); u.uCap = f1(o.cap || 0); u.uNoise = U.uNoise; u.uRim = f1(o.rim == null ? 0.5 : o.rim); u.uAlpha = f1(1);
    return new T.ShaderMaterial({
      uniforms: u, side: o.side || T.FrontSide, defines: low({ ICE: o.ice ? 1 : 0, HERO: o.hero ? 1 : 0 }),
      vertexShader: `attribute vec3 color, surf; varying vec3 vW, vN, vC, vF; varying float vTint;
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
      fragmentShader: COMMON + `
        uniform sampler2D uNoise; uniform float uCap, uRim; varying vec3 vW, vN, vC, vF;
        #ifdef USE_INSTANCING
        varying vec4 vI;
        #endif
        void main() {
          float cd = distance(cameraPosition, vW);
          #if !HERO
          if (cd < 3.6 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(2.2, 3.6, cd)) discard;
          #endif
          vec3 N = normalize(vN), V = (cameraPosition - vW) / cd, L = uSun; if (!gl_FrontFacing) N = -N; vec3 col = vC; float occ = 1.0, sun = 1.0;
          #ifdef USE_INSTANCING
          col *= vI.xyz; sun = vI.w;
          #endif
          vec3 snow = vec3(0.90, 0.925, 0.965);
          float white = smoothstep(0.5, 0.8, min(vC.r, vC.b));
          if (uCap > 0.0) { float t = texture2D(uNoise, vW.xz * 0.21 + vW.y * 0.13).r; float cp = smoothstep(0.42, 0.62, N.y + (t - 0.5) * 0.45) * uCap; col = mix(col, snow, cp); white = max(white, cp); }
          float nl = dot(N, L), d = mix(smoothstep(-0.05, 1.0, nl), smoothstep(-0.45, 1.0, nl), 0.35 + 0.3 * white);
          vec3 amb = mix(uShade * 0.62 + uSunC * 0.075, uShade * 1.02, N.y * 0.5 + 0.5);
          #if HERO
          amb = amb * 1.18 + uAur * vec3(0.16, 0.24, 0.30) + uCave * vec3(0.10, 0.14, 0.16);
          #endif
          vec3 c = col * (amb + uSunC * d * 0.66 * sun);
          float nv = max(dot(N, V), 0.0), rim = pow(1.0 - nv, 3.0), back = pow(max(dot(-V, L), 0.0), 2.0);
          c += uRim * rim * (uShade * 0.35 + uSunC * back * 0.9 * sun) * (0.25 + 0.75 * white + 0.35 * col);
          vec3 H = normalize(L + V); float gl = 1.0 - vF.x; if (gl > 0.05) { c += uSunC * sun * pow(max(dot(N, H), 0.0), 8.0 + 260.0 * gl * gl) * gl * gl * 1.6; c += skyCol(reflect(-V, N)) * gl * gl * (0.10 + 0.9 * pow(1.0 - nv, 4.0)) * (vF.y > 0.5 ? 1.2 : 0.8); }
          #if ICE
          { float t = texture2D(uNoise, vW.xy * 0.09 + vW.zz * 0.05).r; vec3 deep = mix(vec3(0.03, 0.16, 0.34), vec3(0.34, 0.80, 0.90), clamp(t * 1.5 - 0.42 + N.y * 0.25, 0.0, 1.0)); c = deep * (uShade * 0.9 + uSunC * (0.16 + 0.42 * d)) + skyCol(reflect(-V, N)) * (0.10 + 0.7 * pow(1.0 - nv, 4.0)); c += vec3(0.10, 0.55, 0.75) * uSunC * back * 0.12; c += uSunC * pow(max(dot(N, H), 0.0), 60.0) * 0.8; if (gl_FrontFacing) c = mix(c, snow * (amb + uSunC * d * 0.6), smoothstep(0.55, 0.85, N.y) * 0.8 * (1.0 - uCave)); c *= mix(1.0, 0.62, uCave); }
          #endif
          c += vC * vF.z * mix(0.55, 2.6, uLamp);
          gl_FragColor = vec4(finish(haze(c, vW, 0.0)), 1.0);
        }`
    });
  };

  // ---------- the sky, with a sea of cloud below ----------
  PF.sky = function (q) {
    const u = std(); u.uNoise = U.uNoise; u.uCloud = U.uCloud; u.uStar = U.uStar; u.uAur = U.uAur; u.uDrift = f1(0); PF.skyU = u;
    const m = new T.Mesh(new T.SphereGeometry(4000, 40, 24), new T.ShaderMaterial({
      uniforms: u, side: T.BackSide, depthWrite: false, defines: low({ MED: q > 0 ? 1 : 0 }),
      vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = (projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0)).xyww; }',
      fragmentShader: COMMON + `
        uniform sampler2D uNoise; uniform float uCloud, uStar, uDrift; varying vec3 vD;
        float cl(vec2 p) {
          #ifdef LOW
          return texture2D(uNoise, p * 1.3).r;
          #else
          return texture2D(uNoise, p).r * 0.62 + texture2D(uNoise, p * 2.7 + 0.31).g * 0.38;
          #endif
        }
        void main() {
          vec3 d = normalize(vD); vec3 c = skyCol(d); float s = max(dot(d, uSun), 0.0), day = 1.0 - uStar;
          if (d.y > 0.0) {
            if (uStar > 0.01) {
              vec2 q = vec2(atan(d.x, -d.z) * 1.6, d.y * 3.2); vec2 g = q * 34.0, id = floor(g); vec4 r = texture2D(uNoise, (id + 0.5) / 256.0); vec2 o = g - id - 0.5 - (r.ar - 0.5) * 0.7; float tw = 0.65 + 0.35 * sin(uT * (1.0 + 3.0 * r.b) + r.a * 40.0);
              c += vec3(0.8, 0.9, 1.0) * smoothstep(0.13, 0.0, length(o)) * step(0.72, r.a) * tw * uStar * smoothstep(0.02, 0.3, d.y) * (0.3 + 1.6 * r.b);
              c += vec3(0.16, 0.2, 0.36) * uStar * smoothstep(0.35, 0.0, abs(d.x * 0.7 + d.y * 0.7 - 0.42)) * cl(d.xy * 0.6) * 0.42; // the Milky Way
            }
            if (uAur > 0.01) { // curtains: a wandering line across the sky, drawn upward
              float a = atan(d.x, -d.z), t = uT * 0.012; vec3 au = vec3(0.0);
              for (int i = 0; i < 3; i++) { float fi = float(i), base = 0.13 + 0.09 * fi + 0.16 * (texture2D(uNoise, vec2(a * 0.09 + t * (0.6 + fi * 0.2), 0.13 + fi * 0.3)).r - 0.5) + 0.05 * sin(a * 2.0 + t * 9.0 + fi); float h = d.y - base; float ray = texture2D(uNoise, vec2(a * 0.75 + t * 0.8 + fi * 0.21, 0.51 + fi * 0.2 + d.y * 0.03)).g; float I = smoothstep(-0.012, 0.03, h) * exp(-max(h, 0.0) * (5.2 + 7.0 * ray)) * (0.25 + 1.4 * ray * ray) * smoothstep(0.25, 0.7, texture2D(uNoise, vec2(a * 0.11 - t * 0.5, 0.8 + fi * 0.17)).r + 0.18);
                au += mix(vec3(0.10, 0.95, 0.50), vec3(0.42, 0.20, 0.95), smoothstep(0.02, 0.34, h)) * I * (1.0 - fi * 0.22); }
              c += au * uAur * 1.25;
            }
            vec2 p = d.xz / (d.y + 0.16) * 0.085 + vec2(uDrift, uDrift * 0.4); float n = cl(p), k = smoothstep(1.0 - uCloud, 1.32 - uCloud * 0.75, n + 0.16) * smoothstep(0.015, 0.16, d.y);
            #if MED
            float n2 = cl(p + normalize(uSun.xz + 0.001) * 0.012); float edge = clamp((n - n2) * 5.0 + 0.45, 0.0, 1.0);
            #else
            float edge = 0.55;
            #endif
            vec3 cc = mix(mix(uZen, uHor, 0.62) * 0.95 + uShade * 0.08, uHor * 0.75 + uSunC * 0.26 + uGlow * pow(s, 5.0) * 0.8, edge); c = mix(c, cc, k * 0.86);
          } else {
            vec2 p = d.xz / (-d.y + 0.035) * 0.05 + vec2(uDrift * 1.4, uDrift); float n = cl(p), n2 = cl(p + normalize(uSun.xz + 0.001) * 0.014), e = clamp((n - n2) * 6.0 + 0.5, 0.0, 1.0), f = smoothstep(-0.005, -0.09, d.y);
            vec3 sea = mix(uSeaD, uSea, clamp(e * 0.75 + n * 0.45 - 0.05, 0.0, 1.0)) + uGlow * pow(s, 7.0) * 0.35 * e; c = mix(c, sea, f * 0.9);
          }
          c += uSunC * (smoothstep(0.99925, 0.99965, s) * 2.6 * mix(1.0, 0.55, uStar)) * step(-0.02, d.y);
          gl_FragColor = vec4(finish(c), 1.0);
        }` }));
    m.renderOrder = 20; /* last of the solid things, at the far end of the depth range: only the sky you can see is drawn */ m.frustumCulled = false; return m;
  };

  // ---------- far peaks: three rings of mountains standing in the cloud ----------
  PF.peaks = function (seed, q) {
    const g = new T.Group(), R = rng(seed); const mats = [];
    [{ r: 3000, h: 760, w: 1500, n: 300, z: 0.60, b: -190, np: 26, R: 760 }, { r: 1900, h: 470, w: 1050, n: 280, z: 0.34, b: -170, np: 24, R: 520 }, { r: 1120, h: 235, w: 560, n: 240, z: 0.15, b: -165, np: 22, R: 300 }].forEach((l, li) => {
      const na = q > 0 ? l.n : l.n >> 1, nr = q > 0 ? 20 : 11, a0 = -PI * 0.56, a1 = PI * 0.56, P = [], I = [], nz = MK.noise(seed + li * 7), pk = [];
      for (let i = 0; i < l.np; i++) { const a = lerp(a0, a1, (i + 0.2 + R() * 0.6) / l.np), rr = l.r + (R() - 0.5) * l.w * 0.4, big = R(); pk.push({ x: Math.sin(a) * rr, z: -Math.cos(a) * rr, h: l.h * (0.42 + 0.58 * big * big) * (Math.abs(a) < 0.16 ? 0.62 : 1), R: l.R * (0.55 + 0.5 * big), p: R() * TAU, n: 3 + (R() * 3 | 0), k: 0.10 + R() * 0.14 }); }
      const hf = (x, z) => { // each peak is a pyramid with a few sharp ridges running down it; the tallest one wins
        const wx = nz(x / l.R * 1.7, 3, z / l.R * 1.7) * l.R * 0.16, wz = nz(x / l.R * 1.7, 9, z / l.R * 1.7) * l.R * 0.16; let m = 0; for (const k of pk) { const dx = x + wx - k.x, dz = z + wz - k.z, d = Math.hypot(dx, dz); if (d > k.R * 1.5) continue; const an = Math.atan2(dz, dx) * k.n + k.p, rg = Math.abs(Math.sin(an * 0.5)), t = d / (k.R * (1.18 - k.k * 2.4 * rg)); if (t < 1) m = Math.max(m, k.h * Math.pow(1 - t, 1.22)); }
        const f = l.R * 0.16, r1 = 1 - Math.abs(nz(x / f, 5, z / f)), r2 = 1 - Math.abs(nz(x / f * 2.3, 8, z / f * 2.3)); return m * (0.86 + 0.2 * r1 * r1) + (r1 * r1 * 0.09 + r2 * r2 * 0.045) * l.h * Math.min(1, m / l.h * 4 + 0.15); };
      for (let i = 0; i <= na; i++) for (let j = 0; j <= nr; j++) { const a = lerp(a0, a1, i / na), t = j / nr, rr = l.r + (t - 0.5) * l.w, x = Math.sin(a) * rr, z = -Math.cos(a) * rr; P.push(x, l.b + hf(x, z), z); if (i < na && j < nr) { const k = i * (nr + 1) + j; I.push(k, k + 1, k + nr + 1, k + 1, k + nr + 2, k + nr + 1); } }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
      const u = std(); u.uNoise = U.uNoise; u.uHaze = f1(l.z); u.uLift = f1(0); const m = new T.Mesh(geo, new T.ShaderMaterial({
        uniforms: u, side: T.DoubleSide, defines: low({}),
        vertexShader: 'varying vec3 vN, vP; uniform float uLift; void main() { vN = normal; vP = position; vP.y += uLift; vec4 w = modelMatrix * vec4(vP, 1.0); gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: COMMON + `uniform sampler2D uNoise; uniform float uHaze; varying vec3 vN, vP;
          void main() { vec3 N = normalize(vN); if (N.y < 0.0) N = -N; vec4 n = texture2D(uNoise, vP.xz * 0.0021 + vP.y * 0.0013), m = texture2D(uNoise, vec2(vP.x + vP.z, vP.y * 1.6) * 0.006); N = normalize(N + vec3(n.r - 0.5, 0.0, m.g - 0.5) * 0.7);
            float d = max(dot(N, uSun), 0.0), rk = smoothstep(0.70, 0.52, N.y + (m.r - 0.5) * 0.42 + (n.b - 0.5) * 0.16); vec3 alb = mix(vec3(0.88, 0.91, 0.96), vec3(0.16, 0.17, 0.22), rk * 0.9);
            vec3 c = alb * (uShade * 0.85 + uSunC * smoothstep(0.0, 0.75, d) * 0.62); vec3 dir = normalize(vP); float f = uHaze + (1.0 - uHaze) * smoothstep(70.0, -95.0, vP.y); f = mix(f, 1.0, smoothstep(-0.02, -0.085, dir.y));
            gl_FragColor = vec4(finish(mix(c, skyCol(dir) , clamp(f, 0.0, 1.0))), 1.0); }` })); m.frustumCulled = false; m.renderOrder = 12 - li; g.add(m); mats.push(u);
    });
    g.userData.u = mats; return g;
  };

  // ---------- glow and grade ----------
  PF.Post = class {
    constructor(r) {
      this.r = r; this.sc = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const vs = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
      const mk = (u, fs) => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 v; ' + fs, depthTest: false, depthWrite: false });
      this.bright = mk({ t: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t; uniform vec2 px; void main() { vec3 c = texture2D(t, v + px).rgb + texture2D(t, v - px).rgb + texture2D(t, v + vec2(px.x, -px.y)).rgb + texture2D(t, v - vec2(px.x, -px.y)).rgb; c *= 0.25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.86, 1.0, l), 1.0); }');
      this.blur = mk({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, v).rgb * 0.227; c += (texture2D(t, v + d * 1.385).rgb + texture2D(t, v - d * 1.385).rgb) * 0.316; c += (texture2D(t, v + d * 3.231).rgb + texture2D(t, v - d * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }');
      this.out = mk({ t: { value: null }, a: { value: null }, b: { value: null }, uS: f1(0), uT: U.uT, uK: f1(0.5) }, `uniform sampler2D t, a, b; uniform float uS, uT, uK;
        void main() { vec2 q = v - 0.5; vec3 c = texture2D(t, v).rgb;
          if (uS > 0.01) { vec3 s = c; for (int i = 1; i < 5; i++) s += texture2D(t, v - q * uS * 0.016 * float(i)).rgb; c = mix(c, s / 5.0, smoothstep(0.2, 0.62, length(q * vec2(1.0, 0.8)))); }
          vec3 g = texture2D(a, v).rgb * 0.55 + texture2D(b, v).rgb * 0.75; c = 1.0 - (1.0 - c) * (1.0 - g * uK);
          float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.09); c = mix(c, c * c * (3.0 - 2.0 * c), 0.22); c += (vec3(0.0, 0.008, 0.028) * (1.0 - l)); c *= 1.0 - 0.34 * smoothstep(0.35, 0.95, length(q * vec2(1.05, 0.95)));
          c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0; gl_FragColor = vec4(c, 1.0); }`);
      this.q = new T.Mesh(new T.PlaneGeometry(2, 2), this.out); this.q.frustumCulled = false; this.sc.add(this.q); this.w = 0;
    }
    size() { const v = this.r.getDrawingBufferSize(new T.Vector2()); if (v.x === this.w && v.y === this.h) return; this.w = v.x; this.h = v.y; this.free(); const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
      this.main = new T.WebGLRenderTarget(v.x, v.y, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, samples: 4 }); const mk = (k) => new T.WebGLRenderTarget(Math.max(2, v.x / k | 0), Math.max(2, v.y / k | 0), o); this.a1 = mk(4); this.a2 = mk(4); this.b1 = mk(12); this.b2 = mk(12); }
    free() { for (const k of ['main', 'a1', 'a2', 'b1', 'b2']) if (this[k]) { this[k].dispose(); this[k] = null; } }
    pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
    render(scene, cam, speed) {
      this.size(); const r = this.r; r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); const B = this.blur.uniforms;
      this.bright.uniforms.t.value = this.main.texture; this.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, this.a1);
      B.t.value = this.a1.texture; B.d.value.set(4 / this.w, 0); this.pass(this.blur, this.a2); B.t.value = this.a2.texture; B.d.value.set(0, 4 / this.h); this.pass(this.blur, this.a1);
      B.t.value = this.a1.texture; B.d.value.set(12 / this.w, 0); this.pass(this.blur, this.b2); B.t.value = this.b2.texture; B.d.value.set(0, 12 / this.h); this.pass(this.blur, this.b1);
      const o = this.out.uniforms; o.t.value = this.main.texture; o.a.value = this.a1.texture; o.b.value = this.b1.texture; o.uS.value = speed; this.pass(this.out, null);
    }
  };
})();
