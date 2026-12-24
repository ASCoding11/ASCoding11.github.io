/*
 * Explore: light and lens (see explore/ in README.md).
 *
 * The sky, how it changes from first light to dusk, and what happens to the picture between the scene and the screen:
 * soft shade in corners, glow, shafts of sun, exposure and colour. The shaders began in the intro film (intro/film.js).
 *
 * EX.Light(world) keeps the sun; set(hours, day) moves it along its real path for the place and the day of the year.
 * EX.Screen(world) owns the buffers and draws a finished frame.
 */
(function (G) {
  'use strict';
  const EX = G.EX = G.EX || {};
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const FS_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const COMMON = 'float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }\n';
  const BLOOM_PRE = [
    'varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uExp, uThr;', COMMON,
    'void main(){ vec3 s = (texture2D(tSrc, vUv + uTexel * vec2(-0.5, -0.5)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.5, -0.5)).rgb + texture2D(tSrc, vUv + uTexel * vec2(-0.5, 0.5)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.5, 0.5)).rgb) * 0.25 * uExp;',
    '  s = min(s, vec3(40.0)); float l = max(s.r, max(s.g, s.b)), kn = uThr * 0.6, soft = clamp(l - uThr + kn, 0.0, 2.0 * kn); soft = soft * soft / (4.0 * kn + 1e-4);',
    '  gl_FragColor = vec4(s * max(soft, l - uThr) / max(l, 1e-4) + s * 0.012, 1.0); }'
  ].join('\n');
  const BLOOM_DOWN = 'varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; void main(){ vec3 s = texture2D(tSrc, vUv).rgb * 4.0 + texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb; gl_FragColor = vec4(s / 8.0, 1.0); }';
  const BLOOM_UP = 'varying vec2 vUv; uniform sampler2D tSrc, tAdd; uniform vec2 uTexel; uniform float uMix; void main(){ vec3 s = texture2D(tSrc, vUv + uTexel * vec2(-2.0, 0.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(2.0, 0.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.0, -2.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.0, 2.0)).rgb + (texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb) * 2.0; gl_FragColor = vec4(texture2D(tAdd, vUv).rgb + s / 12.0 * uMix, 1.0); }';
  const RAY_MASK = [
    'varying vec2 vUv; uniform sampler2D tSrc, tDepth; uniform vec2 uSun, uAsp; uniform float uExp;',
    'void main(){ float d = texture2D(tDepth, vUv).r; vec3 c = min(texture2D(tSrc, vUv).rgb * uExp, vec3(12.0)); vec2 dv = (vUv - uSun) * uAsp; float fall = exp(-dot(dv, dv) * 7.0);',
    '  gl_FragColor = vec4(c * step(0.999999, d) * fall, 1.0); }'
  ].join('\n');
  // toward the sun, from a start that differs from dot to dot, so the few steps don't show as edges in the sky
  const RAY_BLUR = 'varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uSun; uniform float uStep; void main(){ vec2 dl = (uSun - vUv) * uStep; float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec3 a = vec3(0.0); for (int i = 0; i < 8; i++) a += texture2D(tSrc, vUv + dl * (float(i) + j)).rgb; gl_FragColor = vec4(a / 8.0, 1.0); }';
  const AO_FRAG = [
    'varying vec2 vUv; uniform sampler2D tDepth; uniform vec2 uPx, uTan; uniform float uNear, uFar, uRad, uProj, uInt;',
    'float vz(vec2 uv){ float d = texture2D(tDepth, uv).r; return uNear * uFar / ((uFar - uNear) * d - uFar); }',
    'vec3 vp(vec2 uv){ float z = vz(uv); return vec3((uv * 2.0 - 1.0) * uTan * -z, z); }',
    'float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }',
    'void main(){',
    '  float d0 = texture2D(tDepth, vUv).r; if (d0 >= 0.999999) { gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0); return; }',
    '  vec3 p = vp(vUv), pr = vp(vUv + vec2(uPx.x, 0.0)), pl = vp(vUv - vec2(uPx.x, 0.0)), pu = vp(vUv + vec2(0.0, uPx.y)), pd = vp(vUv - vec2(0.0, uPx.y));',
    '  vec3 dx = abs(pr.z - p.z) < abs(p.z - pl.z) ? pr - p : p - pl, dy = abs(pu.z - p.z) < abs(p.z - pd.z) ? pu - p : p - pd;',
    '  vec3 n = normalize(cross(dx, dy));',
    '  float rad = uRad * clamp(-p.z * 0.06, 0.35, 2.2), rpx = clamp(rad * uProj / -p.z, 2.5, 60.0), rot = ign(gl_FragCoord.xy) * 6.2832, ao = 0.0, r2 = rad * rad;',
    '  for (int i = 0; i < 12; i++) { float a = (float(i) + 0.5) / 12.0, th = float(i) * 2.39996 + rot; vec3 q = vp(vUv + vec2(cos(th), sin(th)) * sqrt(a) * rpx * uPx) - p;',
    '    float vv = dot(q, q), f = max(r2 - vv, 0.0) / r2; ao += f * f * f * max(dot(q, n) - 0.012 * -p.z * 0.05 - 0.004, 0.0) / (sqrt(vv) + 0.004); }',
    '  gl_FragColor = vec4(clamp(1.0 - ao / 12.0 * uInt, 0.0, 1.0), -p.z, 0.0, 1.0); }'
  ].join('\n');
  const AO_BLUR = [
    'varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uDir;',
    'void main(){ vec2 c = texture2D(tSrc, vUv).rg; float s = c.r * 0.28, w = 0.28;',
    '  for (int i = 1; i <= 3; i++) { float g = i == 1 ? 0.22 : i == 2 ? 0.1 : 0.04; vec2 a = texture2D(tSrc, vUv + uDir * float(i)).rg, b = texture2D(tSrc, vUv - uDir * float(i)).rg;',
    '    float wa = g * max(0.0, 1.0 - abs(a.g - c.g) / (0.03 * c.g + 0.02)), wb = g * max(0.0, 1.0 - abs(b.g - c.g) / (0.03 * c.g + 0.02)); s += a.r * wa + b.r * wb; w += wa + wb; }',
    '  gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }'
  ].join('\n');
  const FINAL_FRAG = [
    'varying vec2 vUv; uniform sampler2D tScene, tBloom, tRays, tAO;',
    'uniform float uExp, uBloom, uRays, uAO, uFade, uVig, uGrain, uCA, uTime, uSat, uCon, uGamma; uniform vec3 uLift, uGain, uRayCol;', COMMON,
    'vec3 fit(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537, b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }',
    'vec3 film(vec3 c){ c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c; c = fit(c); return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0); }',
    'float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
    'vec3 scene(vec2 uv){ return texture2D(tScene, uv).rgb; }',
    'void main(){',
    '  vec2 c = vUv - 0.5; float r2 = dot(c, c);',
    '  vec3 col = scene(vUv);',
    '  if (uCA > 0.0) { col.r = scene(vUv - c * uCA * r2).r; col.b = scene(vUv + c * uCA * r2).b; }',
    '  if (uAO > 0.0) { float ao = texture2D(tAO, vUv).r; float l = luma(col) * uExp; ao = mix(ao, 1.0, smoothstep(0.5, 2.2, l) * 0.55); col *= mix(1.0, ao, uAO); }',
    '  col += texture2D(tBloom, vUv).rgb * uBloom / max(uExp, 1e-3);',
    '  if (uRays > 0.0) { vec2 rq = 5.0 * vec2(dFdx(vUv.x), dFdy(vUv.y)); vec3 ry = vec3(0.0); for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) ry += texture2D(tRays, vUv + rq * vec2(float(i), float(j))).rgb; col += ry / 9.0 * uRayCol * uRays / max(uExp, 1e-3); }',
    '  col *= uExp;',
    '  col *= 1.0 - uVig * smoothstep(0.12, 0.62, r2);',
    '  { float pk = max(col.r, max(col.g, col.b)); if (pk > 0.62) col *= (0.62 + (pk - 0.62) / (1.0 + (pk - 0.62) * 0.85)) / pk; }',   // bright stone keeps its grain and its colour
    '  col = film(col * 1.25);',
    '  col = pow(max(col, 0.0), vec3(uGamma)) * uGain + uLift * (1.0 - col);',
    '  float l2 = luma(col); col = mix(vec3(l2), col, uSat);',
    '  col = mix(col, col * col * (3.0 - 2.0 * col), uCon - 1.0);',
    '  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));',
    '  float g = hash(gl_FragCoord.xy + fract(uTime * 7.13) * 311.0) + hash(gl_FragCoord.yx * 1.31 + fract(uTime * 3.7) * 173.0) - 1.0;',
    '  col += g * uGrain * (0.35 + 0.65 * (1.0 - abs(l2 * 2.0 - 1.0)));',
    '  col *= uFade;',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');
  const SKY_FRAG = [
    'varying vec3 vDir; uniform vec3 uSunDir, uSunCol, uZen, uHor, uWarm, uGroundCol; uniform vec3 uHaze, uHazeSun; uniform float uGlow, uCloud, uDisc, uTime, uK, uStars; uniform sampler2D uNoise;',
    'float cl(vec2 p){ float n = texture2D(uNoise, p).r * 0.5 + texture2D(uNoise, p * 2.1 + 0.37).g * 0.28 + texture2D(uNoise, p * 4.6 + 0.71).b * 0.15 + texture2D(uNoise, p * 9.7).a * 0.07; return n; }',
    'void main(){',
    '  vec3 d = normalize(vDir); float y = d.y, h = pow(1.0 - clamp(y, 0.0, 1.0), 3.2);',
    '  vec3 col = mix(uZen, uHor, h);',
    '  float sd = max(dot(d, uSunDir), 0.0);',
    '  vec2 az = normalize(d.xz + 1e-5), saz = normalize(uSunDir.xz + 1e-5); float near = max(dot(az, saz), 0.0);',
    '  col += uWarm * pow(near, 5.0) * pow(h, 2.2) * 0.55;',   // the warm band low by the sun
    '  col += uSunCol * uGlow * (pow(sd, 8.0) * 0.07 + pow(sd, 64.0) * 0.32 + pow(sd, 700.0) * 1.6) * (0.35 + 0.65 * h);',
    '  if (y > 0.0 && uCloud > 0.0) {',
    '    vec2 p = d.xz / (y + 0.16) * 0.105 + uTime * vec2(0.0016, 0.0009);',
    '    float n = cl(p), c = smoothstep(1.0 - uCloud, 1.0 - uCloud + 0.3, n + (texture2D(uNoise, p * 19.0).g - 0.5) * 0.05);',
    '    float n2 = cl(p + uSunDir.xz * 0.02), lit = clamp(0.5 + (n - n2) * 9.0, 0.0, 1.0);',
    '    vec3 dark = mix(uZen, uHor, 0.5) * 0.62 + uHor * 0.16, bright = uHor * 0.9 + uSunCol * (0.5 + 2.2 * pow(sd, 3.0)) * mix(0.5, 1.0, h);',
    '    vec3 cc = mix(dark, bright, lit * (1.0 - c * 0.45)) + uWarm * pow(near, 3.0) * pow(h, 1.4) * 0.5 * lit;',
    '    col = mix(col, cc, c * smoothstep(0.0, 0.14, y) * 0.94);',
    '  }',
    '  if (uStars > 0.0 && y > 0.0) { vec3 q = d * 210.0, c3 = floor(q); float r = fract(sin(dot(c3, vec3(12.9898, 78.233, 37.719))) * 43758.5453); vec3 o = fract(q) - 0.5; col += vec3(0.9, 0.95, 1.0) * step(0.9965, r) * smoothstep(0.22, 0.0, length(o)) * uStars * smoothstep(0.02, 0.3, y) * (0.3 + 0.7 * fract(r * 913.0)); }',
    '  col += uSunCol * uDisc * 40.0 * smoothstep(0.99990, 0.99996, sd);',   // the sun itself
    '  { float hz = exp(-max(y, 0.0) * 22.0); vec3 hc = mix(uHaze, uHazeSun, pow(sd, 6.0) * 0.8 + pow(sd, 2.0) * 0.14); col = mix(col, hc, hz * 0.85); }',   // the haze over the land carries on up into the sky
    '  if (y < 0.0) col = mix(col, mix(uHaze, uGroundCol, smoothstep(-0.02, -0.25, y)), smoothstep(0.0, -0.01, y));',
    '  gl_FragColor = vec4(col * uK, 1.0);',
    '}'
  ].join('\n');
  /* ---------- the sun's day ---------- */
  // The look of the light at each height of the sun (degrees). Colours are linear light. sun: colour and strength;
  // sky: overhead, at the horizon, and the warm band low by the sun; fog: how thick, how fast it thins with height, its
  // colour and its colour towards the sun; lit: how many lamps are on indoors, and how bright they look.
  const DAY = [
    { el: -9, env: 1.4, sun: [0.30, 0.40, 0.62], k: 0.10, zen: [0.010, 0.020, 0.055], hor: [0.030, 0.050, 0.105], warm: [0.10, 0.040, 0.025], glow: 0.0, cloud: 0.36, ground: [0.006, 0.007, 0.009], fog: [0.0016, 0.05], fc: [0.022, 0.034, 0.066], fs: [0.03, 0.04, 0.07], reach: 0.2, exp: 3.4, lit: [0.85, 0.55, 1.0], rays: 0, bloom: 0.62, lift: [0, 0.003, 0.012], gain: [0.97, 1, 1.05], sat: 1.05, con: 1.08, stars: 1 },
    { el: -3.5, env: 1.5, sun: [0.42, 0.42, 0.62], k: 0.12, zen: [0.040, 0.075, 0.185], hor: [0.21, 0.19, 0.25], warm: [0.95, 0.34, 0.12], glow: 0.25, cloud: 0.44, ground: [0.02, 0.022, 0.026], fog: [0.0018, 0.05], fc: [0.13, 0.14, 0.21], fs: [0.42, 0.22, 0.16], reach: 0.6, exp: 1.9, lit: [0.75, 0.75, 1.0], rays: 0, bloom: 0.55, lift: [0.004, 0.003, 0.012], gain: [1.02, 1, 1.02], sat: 1.08, con: 1.08, stars: 0.15 },
    { el: 0.8, env: 1.6, sun: [1.0, 0.42, 0.16], k: 1.5, zen: [0.11, 0.17, 0.36], hor: [0.62, 0.45, 0.36], warm: [1.7, 0.62, 0.18], glow: 0.9, cloud: 0.48, ground: [0.06, 0.05, 0.04], fog: [0.0020, 0.05], fc: [0.34, 0.31, 0.35], fs: [1.15, 0.58, 0.28], reach: 0.8, exp: 1.18, lit: [0.6, 0.7, 0.9], rays: 0.45, bloom: 0.5, lift: [0.01, 0.004, 0.002], gain: [1.05, 1, 0.94], sat: 1.1, con: 1.09, stars: 0 },
    { el: 9, env: 2.1, sun: [1.0, 0.60, 0.30], k: 4.1, zen: [0.14, 0.24, 0.50], hor: [0.68, 0.61, 0.54], warm: [1.2, 0.52, 0.18], glow: 1.0, cloud: 0.46, ground: [0.10, 0.085, 0.05], fog: [0.0017, 0.055], fc: [0.52, 0.52, 0.56], fs: [1.2, 0.76, 0.42], reach: 0.8, exp: 1.1, lit: [0.36, 0.26, 0.30], rays: 0.45, bloom: 0.45, lift: [0.008, 0.004, 0.001], gain: [1.05, 1, 0.94], sat: 1.09, con: 1.1, stars: 0 },
    { el: 22, env: 1.9, sun: [1.0, 0.80, 0.58], k: 5.2, zen: [0.11, 0.23, 0.55], hor: [0.56, 0.62, 0.72], warm: [0.6, 0.36, 0.18], glow: 0.9, cloud: 0.42, ground: [0.10, 0.10, 0.07], fog: [0.0012, 0.05], fc: [0.50, 0.58, 0.72], fs: [1.0, 0.82, 0.62], reach: 0.7, exp: 1.0, lit: [0.2, 0.09, 0.08], rays: 0.2, bloom: 0.38, lift: [0.003, 0.004, 0.006], gain: [1.03, 1, 0.97], sat: 1.07, con: 1.1, stars: 0 },
    { el: 40, env: 1.6, sun: [1.0, 0.91, 0.79], k: 5.6, zen: [0.085, 0.20, 0.55], hor: [0.46, 0.58, 0.76], warm: [0.2, 0.15, 0.1], glow: 0.7, cloud: 0.40, ground: [0.10, 0.105, 0.075], fog: [0.0009, 0.045], fc: [0.46, 0.57, 0.76], fs: [0.8, 0.78, 0.72], reach: 0.5, exp: 0.9, lit: [0.12, 0.05, 0.04], rays: 0, bloom: 0.32, lift: [0.002, 0.004, 0.008], gain: [1.01, 1, 0.99], sat: 1.07, con: 1.1, stars: 0 }
  ];
  const mixv = (a, b, t) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : lerp(a, b, t);
  function lookAt(el) {
    if (el <= DAY[0].el) return DAY[0]; let i = 1; while (i < DAY.length - 1 && el > DAY[i].el) i++;
    const a = DAY[i - 1], b = DAY[i], t = clamp((el - a.el) / (b.el - a.el), 0, 1), o = {}; for (const k in a) o[k] = mixv(a[k], b[k], t); return o;
  }

  EX.Light = function (W) {
    const T = G.THREE, U = EX.surf.U, L = this;
    L.uni = { uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Vector3(1, 1, 1) }, uZen: { value: new T.Vector3() }, uHor: { value: new T.Vector3() }, uWarm: { value: new T.Vector3() }, uGroundCol: { value: new T.Vector3() }, uHaze: U.uFogCol, uHazeSun: U.uFogSun,
      uGlow: { value: 1 }, uCloud: { value: 0.4 }, uDisc: { value: 1 }, uTime: { value: 0 }, uK: { value: 1 }, uStars: { value: 0 }, uNoise: U.uNoise };
    const mat = new T.ShaderMaterial({ uniforms: L.uni, vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }', fragmentShader: SKY_FRAG, side: T.BackSide, depthWrite: false });
    L.sky = new T.Mesh(new T.SphereGeometry(1, 48, 24), mat); L.sky.frustumCulled = false; L.sky.renderOrder = 1000; L.sky.matrixAutoUpdate = false;
    L.sun = new T.DirectionalLight(0xffffff, 1); W.scene.add(L.sun, L.sun.target, L.sky);
    const pm = new T.PMREMGenerator(W.renderer), sc = new T.Scene(); L.env = null; L.dir = new T.Vector3();
    // where the sun stands: hours of the day by the sun (12 = highest), and how far it has swung north or south
    L.place = (hours, decl) => { const la = W.lat * Math.PI / 180, d = decl * Math.PI / 180, h = (hours - 12) * Math.PI / 12, se = Math.sin(la) * Math.sin(d) + Math.cos(la) * Math.cos(d) * Math.cos(h), e = -Math.cos(d) * Math.sin(h), n = Math.cos(la) * Math.sin(d) - Math.sin(la) * Math.cos(d) * Math.cos(h); const up = ((W.opts.place && W.opts.place.up) || 0) * Math.PI / 180; return { el: Math.asin(se) * 180 / Math.PI, e: e * Math.cos(up) - n * Math.sin(up), n: e * Math.sin(up) + n * Math.cos(up), u: se }; };   // up: which way the top of a turned map looks
    L.set = (hours, decl) => {
      const p = L.place(hours, decl), k = lookAt(p.el), q = L.uni; L.look = k; L.el = p.el; L.hours = hours;
      L.dir.set(p.e, p.u, -p.n).normalize(); q.uSunDir.value.copy(L.dir);
      q.uSunCol.value.fromArray(k.sun).multiplyScalar(k.k * 0.5); q.uZen.value.fromArray(k.zen); q.uHor.value.fromArray(k.hor); q.uWarm.value.fromArray(k.warm); q.uGroundCol.value.fromArray(k.ground); q.uGlow.value = k.glow; q.uCloud.value = k.cloud; q.uStars.value = k.stars * 0.5; q.uDisc.value = p.el > -1.2 ? 1 : 0;
      // after sunset what light is left comes from high in the west
      const s = U.uSunDir.value.copy(L.dir); if (p.el < 3) { const y = Math.max(s.y, lerp(0.75, 0.05, sstep(-3.4, 0.8, p.el))); s.y = y; s.normalize(); }
      U.uSunCol.value.setRGB(k.sun[0] * k.k, k.sun[1] * k.k, k.sun[2] * k.k); const hz = [].concat((W.opts.place && W.opts.place.haze) || 1); U.uFog.value.set(k.fog[0] * hz[0], k.fog[1] * (hz[1] || 1), W.fogBase || 0, k.reach); U.uFogCol.value.setRGB(...k.fc); U.uFogSun.value.setRGB(...k.fs); U.uLit.value.set(...k.lit);
      L.sun.color.setRGB(...k.sun); L.sun.intensity = k.k; L.sun.position.copy(s).multiplyScalar(500); L.sun.updateMatrixWorld(); L.dirty = true;
    };
    // the sky, blurred, is what lights everything the sun doesn't reach
    L.relight = () => {
      const old = L.env; W.scene.remove(L.sky); L.sky.position.set(0, 0, 0); L.sky.scale.setScalar(50); L.sky.updateMatrix(); L.uni.uDisc.value = 0; const st = L.uni.uStars.value, zen = L.uni.uZen.value, keep = zen.clone(), g = zen.x * 0.25 + zen.y * 0.6 + zen.z * 0.15; L.uni.uStars.value = 0; zen.lerp(new T.Vector3(g, g, g), 0.38); sc.add(L.sky);   // an eye allows for blue shade; a little of the blue is taken out
      L.env = pm.fromScene(sc, 0.02, 0.1, 100); zen.copy(keep); L.uni.uDisc.value = L.el > -1.2 ? 1 : 0; L.uni.uStars.value = st; W.scene.add(L.sky); W.scene.environment = L.env.texture; W.scene.environmentIntensity = L.look.env; if (old) old.dispose(); L.dirty = false;
    };
    L.follow = cam => { L.sky.position.copy(cam.position); L.sky.scale.setScalar(cam.far * 0.8); L.sky.updateMatrix(); };
  };

  /* ---------- the picture ---------- */
  EX.Screen = function (W) {
    const T = G.THREE, R = W.renderer, Q = W.quality, P = this, scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2), null); quad.frustumCulled = false; scene.add(quad);
    const mat = (frag, uniforms) => new T.ShaderMaterial({ uniforms, vertexShader: FS_VERT, fragmentShader: frag, depthTest: false, depthWrite: false }), v2 = () => ({ value: new T.Vector2() }), tx = () => ({ value: null }), n = v => ({ value: v });
    const M = P.m = {
      pre: mat(BLOOM_PRE, { tSrc: tx(), uTexel: v2(), uExp: n(1), uThr: n(1.9) }), down: mat(BLOOM_DOWN, { tSrc: tx(), uTexel: v2() }), up: mat(BLOOM_UP, { tSrc: tx(), tAdd: tx(), uTexel: v2(), uMix: n(1) }),
      rmask: mat(RAY_MASK, { tSrc: tx(), tDepth: tx(), uSun: v2(), uAsp: { value: new T.Vector2(1, 1) }, uExp: n(1) }), rblur: mat(RAY_BLUR, { tSrc: tx(), uSun: v2(), uStep: n(0.1) }),
      ao: mat(AO_FRAG, { tDepth: tx(), uPx: v2(), uTan: v2(), uNear: n(0.1), uFar: n(2400), uRad: n(0.9), uProj: n(500), uInt: n(1.25) }), aoblur: mat(AO_BLUR, { tSrc: tx(), uDir: v2() }),
      fin: mat(FINAL_FRAG, { tScene: tx(), tBloom: tx(), tRays: tx(), tAO: tx(), uExp: n(1), uBloom: n(0.5), uRays: n(0), uAO: n(0), uFade: n(1), uVig: n(0.34), uGrain: n(0.022), uCA: n(0.004), uTime: EX.surf.U.uTime, uSat: n(1), uCon: n(1), uGamma: n(1), uLift: { value: new T.Vector3() }, uGain: { value: new T.Vector3(1, 1, 1) }, uRayCol: { value: new T.Vector3(1, 0.8, 0.6) } })
    };
    const one = c => { const t = new T.DataTexture(new Uint8Array([c, c, c, 255]), 1, 1); t.needsUpdate = true; return t; }, black = one(0), white = one(255), v = new T.Vector3(), f = new T.Vector3();
    let rts = [];
    const rt = (w, h, o) => {
      o = o || {}; const t = new T.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: !!o.depth, samples: o.samples || 0, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false });
      if (o.depth) { t.depthTexture = new T.DepthTexture(Math.max(1, w), Math.max(1, h)); t.depthTexture.type = T.UnsignedIntType; t.depthTexture.minFilter = t.depthTexture.magFilter = T.NearestFilter; } rts.push(t); return t;
    };
    P.free = () => { rts.forEach(t => { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); }); rts = []; };
    P.resize = (w, h) => {
      P.free(); P.w = w; P.h = h; const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2);
      P.main = rt(w, h, { depth: true, samples: Math.min(W.msaa === undefined ? (Q > 0 ? 4 : 2) : W.msaa, R.capabilities.maxSamples || 4) }); P.bd = []; P.bu = []; const lv = Q > 0 ? 5 : 4; let a = hw, b = hh;
      for (let i = 0; i < lv; i++) { P.bd.push(rt(a, b)); if (i < lv - 1) P.bu.push(rt(a, b)); a = Math.ceil(a / 2); b = Math.ceil(b / 2); }
      P.ray = [rt(Math.ceil(w / 4), Math.ceil(h / 4)), rt(Math.ceil(w / 4), Math.ceil(h / 4))]; P.ao = Q > 0 ? [rt(hw, hh), rt(hw, hh)] : null;
    };
    const pass = (m, target) => { quad.material = m; R.setRenderTarget(target || null); R.render(scene, cam); };
    P.draw = camera => {
      const w = P.w, h = P.h, F = M.fin.uniforms, k = W.light.look; let i;
      R.setRenderTarget(P.main); R.clear(); R.render(W.scene, camera); P.calls = R.info.render.calls; P.tris = R.info.render.triangles;
      const src = P.main.texture, depth = P.main.depthTexture, ex = k.exp * (W.expo || 1);
      F.uExp.value = ex; F.uBloom.value = k.bloom; F.uLift.value.fromArray(k.lift); F.uGain.value.fromArray(k.gain); F.uSat.value = k.sat; F.uCon.value = k.con; F.uRayCol.value.fromArray(k.sun);
      M.pre.uniforms.tSrc.value = src; M.pre.uniforms.uTexel.value.set(1 / w, 1 / h); M.pre.uniforms.uExp.value = ex; pass(M.pre, P.bd[0]);
      for (i = 1; i < P.bd.length; i++) { M.down.uniforms.tSrc.value = P.bd[i - 1].texture; M.down.uniforms.uTexel.value.set(1 / P.bd[i - 1].width, 1 / P.bd[i - 1].height); pass(M.down, P.bd[i]); }
      let last = P.bd[P.bd.length - 1]; for (i = P.bu.length - 1; i >= 0; i--) { M.up.uniforms.tSrc.value = last.texture; M.up.uniforms.tAdd.value = P.bd[i].texture; M.up.uniforms.uTexel.value.set(0.5 / last.width, 0.5 / last.height); pass(M.up, P.bu[i]); last = P.bu[i]; } F.tBloom.value = last.texture;
      let rays = 0;
      if (k.rays > 0 && Q > 0) {
        v.copy(W.light.dir).multiplyScalar(1000).add(camera.position).project(camera); const face = f.set(0, 0, -1).transformDirection(camera.matrixWorld).dot(W.light.dir);
        if (face > 0.15 && Math.abs(v.x) < 1.6 && Math.abs(v.y) < 1.6) {
          const su = (v.x + 1) / 2, sv = (v.y + 1) / 2; M.rmask.uniforms.tSrc.value = src; M.rmask.uniforms.tDepth.value = depth; M.rmask.uniforms.uSun.value.set(su, sv); M.rmask.uniforms.uAsp.value.set(w / h, 1); M.rmask.uniforms.uExp.value = ex; pass(M.rmask, P.ray[0]);
          M.rblur.uniforms.uSun.value.set(su, sv); M.rblur.uniforms.tSrc.value = P.ray[0].texture; M.rblur.uniforms.uStep.value = 1 / 8; pass(M.rblur, P.ray[1]); M.rblur.uniforms.tSrc.value = P.ray[1].texture; M.rblur.uniforms.uStep.value = 1 / 64; pass(M.rblur, P.ray[0]); rays = k.rays * sstep(0.15, 0.5, face);
        }
      }
      F.tRays.value = rays > 0 ? P.ray[0].texture : black; F.uRays.value = rays;
      if (P.ao && !W.noao) {
        const th = Math.tan(camera.fov * Math.PI / 360), a = M.ao.uniforms; a.tDepth.value = depth; a.uPx.value.set(1 / P.ao[0].width, 1 / P.ao[0].height); a.uTan.value.set(th * camera.aspect, th); a.uNear.value = camera.near; a.uFar.value = camera.far; a.uProj.value = P.ao[0].height / (2 * th); pass(M.ao, P.ao[0]);
        M.aoblur.uniforms.tSrc.value = P.ao[0].texture; M.aoblur.uniforms.uDir.value.set(1 / P.ao[0].width, 0); pass(M.aoblur, P.ao[1]); M.aoblur.uniforms.tSrc.value = P.ao[1].texture; M.aoblur.uniforms.uDir.value.set(0, 1 / P.ao[0].height); pass(M.aoblur, P.ao[0]); F.tAO.value = P.ao[0].texture; F.uAO.value = 0.9;
      } else { F.tAO.value = white; F.uAO.value = 0; }
      F.tScene.value = src; pass(M.fin, W.shot || null);
    };
    P.dispose = () => { P.free(); for (const k in M) M[k].dispose(); quad.geometry.dispose(); black.dispose(); white.dispose(); };
  };
  EX.util = { clamp, lerp, sstep };
})(window);
