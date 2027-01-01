/*
 * Starving Trials: the picture (Balanced and Pretty). Drawn the way WWII: Frontline draws (ironveil/js/render.js): the scene goes
 * into a high-precision (half-float) target with its own anti-aliasing, so light brighter than white is kept; bloom is
 * built from that by a chain of smaller copies; and one last pass does the exposure, the same filmic curve as before
 * (three's ACES, so the picture keeps its colours), then a grade: a little less saturated, cool in the shadows and warm
 * in the light, a soft vignette and a fine film grain. Fast draws straight to the screen as it always has.
 *
 * Custom shaders that never went through the filmic curve (rain, the stormfront's walls, lightning, the closing fog's
 * wall, glowing ground marks) wrote their colour straight to the screen. Here everything goes through the curve, so
 * they take their colour through HK.Post.UNTONE_GLSL: hkUntone(c) gives the light that the curve turns into c on
 * the screen, worked out exactly, so they look as they did. They compile it in only when HK_POST is defined
 * (HK.Post.define(material)).
 */
(function () {
  'use strict';
  const HK = window.HK, P = HK.Post = { on: false, stats: {} };

  // three's ACES (tonemapping_pars_fragment in r187), and its exact inverse for HK_POST shaders
  const ACES_IN = [0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777];      // columns, as GLSL mat3
  const ACES_OUT = [1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602];
  const inv = (a) => { const m = new THREE.Matrix3(); m.elements = a.slice(); return Array.from(m.invert().elements); };      // (Matrix3.elements is column-major too)
  const mat3 = (a) => 'mat3(' + a.map(v => v.toFixed(7)).join(', ') + ')';
  P.EXPOSURE = 1.02;      // (was renderer.toneMappingExposure)
  P.SHAFTS = 0.6;         // how strong the sun shafts are
  P.AO = 0.75;            // how much ambient occlusion darkens (Pretty)
  P.GLOW = 1;             // how much far land in the fog takes on the sky's glow round the sun
  const ACES_GLSL = [
    'vec3 hkRRT(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }',
    'vec3 hkACES(vec3 c){ c *= ' + (P.EXPOSURE / 0.6).toFixed(7) + '; c = ' + mat3(ACES_IN) + ' * c; c = hkRRT(c); c = ' + mat3(ACES_OUT) + ' * c; return clamp(c, 0.0, 1.0); }'].join('\n');
  P.UNTONE_GLSL = ['#ifndef HK_UNTONE', '#define HK_UNTONE',
    // the light that hkACES then sRGB turn into the screen colour d (d as written straight to the screen before)
    'vec3 hkRRTinv(vec3 y){ y = clamp(y, 0.0, 0.995); vec3 A = 0.983729 * y - 1.0, B = 0.432951 * y - 0.0245786, C = 0.238081 * y + 0.000090537;',
    '  return (-B - sqrt(max(B * B - 4.0 * A * C, 0.0))) / (2.0 * A); }',
    'vec3 hkUntone(vec3 d){ d = clamp(d, 0.0, 1.0); vec3 l = mix(pow((d + 0.055) / 1.055, vec3(2.4)), d / 12.92, vec3(lessThanEqual(d, vec3(0.04045))));',
    '  vec3 y = ' + mat3(inv(ACES_OUT)) + ' * l; vec3 x = hkRRTinv(max(y, 0.0)); return max(' + mat3(inv(ACES_IN)) + ' * x, 0.0) * ' + (0.6 / P.EXPOSURE).toFixed(7) + '; }', '#endif'].join('\n');
  // the same in JS, for the fog's colours (below)
  const IOUT = inv(ACES_OUT), IIN = inv(ACES_IN);
  const mv = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
  const rrtInv = (y) => { y = Math.min(Math.max(y, 0), 0.995); const A = 0.983729 * y - 1, B = 0.432951 * y - 0.0245786, C = 0.238081 * y + 0.000090537; return (-B - Math.sqrt(Math.max(B * B - 4 * A * C, 0))) / (2 * A); };
  P.untone = function (r, g, b, out) {
    const l = [r, g, b].map(d => { d = Math.min(Math.max(d, 0), 1); return d <= 0.04045 ? d / 12.92 : Math.pow((d + 0.055) / 1.055, 2.4); });
    const x = mv(IOUT, l).map(v => rrtInv(Math.max(v, 0))), c = mv(IIN, x), k = 0.6 / P.EXPOSURE;
    out[0] = Math.max(c[0], 0) * k; out[1] = Math.max(c[1], 0) * k; out[2] = Math.max(c[2], 0) * k; return out;
  };
  /* Fog. three mixes the fog in after its curve, so the fog's colour (and the closing fog's, HK.zoneCol) is a colour on
     the screen. Through the picture the curve comes after, so every fog shader gets, alongside, the light that the
     curve turns into that colour, worked out here each frame: hkPostFog and hkPostZone (rgb, and w = 1 while the
     picture is on). Shared by reference, like HK.zoneFog (core.js). */
  P.fog = new Float32Array(4); P.zone = new Float32Array(4);
  const pu = () => ({ hkPostFog: { value: P.fog }, hkPostZone: { value: P.zone } });
  Object.assign(THREE.UniformsLib.fog, pu());
  for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u && u.fogColor) Object.assign(u, pu()); }
  (function () {
    const C = THREE.ShaderChunk;
    C.fog_pars_fragment = C.fog_pars_fragment.replace('  uniform vec3 hkZoneCol;', '  uniform vec3 hkZoneCol; uniform vec4 hkPostFog; uniform vec4 hkPostZone;');
    const a = '  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', b = '  gl_FragColor.rgb = mix( gl_FragColor.rgb, hkZoneCol, vHkZone );';
    if (C.fog_fragment.indexOf(a) < 0 || C.fog_fragment.indexOf(b) < 0) throw new Error('post.js: fog chunk not as expected');
    C.fog_fragment = C.fog_fragment.replace(a, '  gl_FragColor.rgb = mix( gl_FragColor.rgb, hkPostFog.w > 0.5 ? hkPostFog.rgb : fogColor, fogFactor );')
      .replace(b, '  gl_FragColor.rgb = mix( gl_FragColor.rgb, hkPostZone.w > 0.5 ? hkPostZone.rgb : hkZoneCol, vHkZone );');
  })();
  // a material that writes screen colours: compiled with HK_POST while the picture is on (see P.set)
  P.pre = [];      // functions (renderer, scene, camera, width, height) that draw what the scene needs before it is drawn
  const posted = P.posted = [];
  P.define = function (m) { posted.push(m); if (P.on) { m.defines = m.defines || {}; m.defines.HK_POST = ''; m.needsUpdate = true; } return m; };
  // things that should glow: their colour is multiplied by this while the picture is on (sparks, P.glow)
  const glows = [];
  P.glow = function (m, k) { glows.push([m, m.color.clone(), k]); if (P.on) m.color.multiplyScalar(k); return m; };

  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false });
  let R, hdr = null, bl = [], sh = [], ao = [], fs, mPre, mDown, mUp, mFinal, mShM, mShB, mAO, mAOB, W = 0, H = 0, Q = null;
  const _sun = new THREE.Vector3(), _fw = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1);
  const size = new THREE.Vector2();

  function build() {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false;
    fs = { scene: new THREE.Scene(), cam: new THREE.Camera(), quad: q }; fs.scene.add(q);
    // bright parts only (a Karis average of four, so single bright pixels don't flicker)
    mPre = pass(`uniform sampler2D tA; uniform vec2 uPx;
      vec3 s(vec2 o){ return min(texture2D(tA, vUv + o * uPx).rgb, vec3(40.0)); }
      float kw(vec3 c){ return 1.0 / (1.0 + max(c.r, max(c.g, c.b))); }
      void main(){ vec3 a = s(vec2(-1.0, -1.0)), b = s(vec2(1.0, -1.0)), c = s(vec2(-1.0, 1.0)), d = s(vec2(1.0, 1.0));
        float wa = kw(a), wb = kw(b), wc = kw(c), wd = kw(d); vec3 col = (a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd);
        float l = max(col.r, max(col.g, col.b)); col *= smoothstep(0.85, 2.4, l); gl_FragColor = vec4(col, 1.0); }`, { tA: { value: null }, uPx: { value: new THREE.Vector2() } });
    mDown = pass(`uniform sampler2D tA; uniform vec2 uPx;
      void main(){ vec3 c = texture2D(tA, vUv).rgb * 4.0;
        c += texture2D(tA, vUv + vec2(-1.0, -1.0) * uPx).rgb + texture2D(tA, vUv + vec2(1.0, -1.0) * uPx).rgb + texture2D(tA, vUv + vec2(-1.0, 1.0) * uPx).rgb + texture2D(tA, vUv + vec2(1.0, 1.0) * uPx).rgb;
        gl_FragColor = vec4(c / 8.0, 1.0); }`, { tA: { value: null }, uPx: { value: new THREE.Vector2() } });
    // each smaller copy is added into the one above it (additive blending onto what is there)
    mUp = pass(`uniform sampler2D tA; uniform vec2 uPx;
      void main(){ vec3 c = texture2D(tA, vUv + vec2(-1.0, 0.0) * uPx).rgb + texture2D(tA, vUv + vec2(1.0, 0.0) * uPx).rgb + texture2D(tA, vUv + vec2(0.0, -1.0) * uPx).rgb + texture2D(tA, vUv + vec2(0.0, 1.0) * uPx).rgb;
        c = c * 0.125 + texture2D(tA, vUv).rgb * 0.5; gl_FragColor = vec4(c * 0.85, 1.0); }`, { tA: { value: null }, uPx: { value: new THREE.Vector2() } });
    mUp.blending = THREE.AdditiveBlending; mUp.transparent = true;
    /* Sun shafts: where the sky shows near the sun (the depth says sky: the dome is drawn at the far plane), its light
       is smeared toward the sun's place on the screen, twice (the second pass with steps 1/16 as long, so 16 x 16
       samples along each line); what stands in front, trunks and crowns, leaves dark lines through it. At a quarter
       of the size, so it is cheap. */
    mShM = pass(`uniform sampler2D tA; uniform sampler2D tD; uniform vec2 uSun; uniform float uAsp;
      void main(){ float sky = step(0.99999, texture2D(tD, vUv).r); vec2 d = (vUv - uSun) * vec2(uAsp, 1.0);
        float l = dot(min(texture2D(tA, vUv).rgb, vec3(4.0)), vec3(0.3333));
        vec3 c = vec3(sky * (0.5 + 0.5 * smoothstep(0.4, 1.5, l)) * pow(1.0 - smoothstep(0.0, 0.7, length(d)), 2.0));      // the sky round the sun (clouds a little less)
        gl_FragColor = vec4(c, 1.0); }`, { tA: { value: null }, tD: { value: null }, uSun: { value: new THREE.Vector2() }, uAsp: { value: 1 } });
    mShB = pass(`uniform sampler2D tA; uniform vec2 uSun; uniform float uLen;
      void main(){ vec2 st = (uSun - vUv) * uLen / 16.0; vec2 p = vUv; vec3 acc = vec3(0.0); float w = 1.0, ws = 0.0;
        for (int i = 0; i < 16; i++) { acc += texture2D(tA, p).rgb * w; ws += w; w *= 0.93; p += st; }
        gl_FragColor = vec4(acc / ws, 1.0); }`, { tA: { value: null }, uSun: { value: new THREE.Vector2() }, uLen: { value: 1 } });
    /* Ambient occlusion (Pretty): where the scene's depth says the surface round a point closes in on it (in a crown,
       under a rock or a log, where feet meet the ground, between a body's arms and sides), the light that comes from
       all round is partly shut out. Worked out from the depth alone at half size (12 samples on a spiral within
       uRad metres, turned a little from pixel to pixel), then blurred in two passes that stop at edges, and the
       final pass darkens the picture by it. Its reach grows with distance (0.7 m near, up to 2.5 m at 70 m), and it fades out by 100 m. */
    const DEPTH = `uniform sampler2D tD; uniform float uNear; uniform float uFar; uniform vec2 uPj;
      float hkZ(vec2 uv){ float d = texture2D(tD, uv).r; return uNear * uFar / ((uFar - uNear) * d - uFar); }
      vec3 hkVP(vec2 uv, float z){ return vec3((uv * 2.0 - 1.0) / uPj * -z, z); }`;
    const du = () => ({ tD: { value: null }, uNear: { value: 0.1 }, uFar: { value: 900 }, uPj: { value: new THREE.Vector2(1, 1) } });
    mAO = pass(DEPTH + `
      uniform float uRad; uniform vec2 uPx;
      float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
      void main(){
        if (texture2D(tD, vUv).r > 0.99999) { gl_FragColor = vec4(1.0); return; }
        float z = hkZ(vUv); vec3 P = hkVP(vUv, z);
        // the surface's facing, from the nearer neighbour on each side (so an edge does not bend it)
        vec2 ox = vec2(uPx.x, 0.0), oy = vec2(0.0, uPx.y);
        vec3 r = hkVP(vUv + ox, hkZ(vUv + ox)) - P, l = P - hkVP(vUv - ox, hkZ(vUv - ox));
        vec3 u = hkVP(vUv + oy, hkZ(vUv + oy)) - P, d = P - hkVP(vUv - oy, hkZ(vUv - oy));
        vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
        float R = clamp(-z * 0.035, uRad, 2.5);      // (wider farther off, so a crown or a trunk's foot still shows it)
        float rs = R * uPj.y * 0.5 / -z, a0 = h21(gl_FragCoord.xy) * 6.2832, ao = 0.0;
        rs = min(rs, 0.12);
        for (int i = 0; i < 12; i++) {
          float t = (float(i) + 0.5) / 12.0, a = a0 + float(i) * 2.39996;
          vec2 q = vUv + vec2(cos(a), sin(a)) * t * rs * vec2(uPj.x / uPj.y, 1.0);
          vec3 v = hkVP(q, hkZ(q)) - P; float vv = dot(v, v);
          float f = max(R * R - vv, 0.0) / (R * R);
          ao += f * f * max(dot(v, N) - 0.002 * -z, 0.0) / (vv / R + 0.02 * R) / R * min(R, 1.0);
        }
        ao = clamp(1.0 - ao * 2.0 / 12.0, 0.0, 1.0);
        ao = mix(ao, 1.0, smoothstep(60.0, 100.0, -z));
        gl_FragColor = vec4(ao, -z, 0.0, 1.0); }`, Object.assign(du(), { uRad: { value: 0.7 }, uPx: { value: new THREE.Vector2() } }));
    mAOB = pass(`uniform sampler2D tA; uniform vec2 uDir;
      void main(){ vec2 c = texture2D(tA, vUv).rg; float s = c.r, w = 1.0;
        for (int i = -4; i <= 4; i++) { if (i == 0) continue; vec2 o = texture2D(tA, vUv + uDir * float(i)).rg;
          float k = exp(-float(i * i) * 0.12) * max(0.0, 1.0 - abs(o.g - c.g) / (0.03 * c.g + 0.05)); s += o.r * k; w += k; }
        gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }`, { tA: { value: null }, uDir: { value: new THREE.Vector2() } });
    mFinal = pass(ACES_GLSL + DEPTH + `
      uniform vec3 uGlow; uniform vec3 uSunV; uniform vec2 uFogNF;
      uniform sampler2D tA; uniform sampler2D tB; uniform sampler2D tS; uniform sampler2D tO; uniform float uAO; uniform vec3 uShaft; uniform float uBloom; uniform float uTime; uniform float uSat; uniform float uVig; uniform float uGrain; uniform float uNight;
      float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){
        if (uAO > 1.5) { gl_FragColor = vec4(vec3(texture2D(tO, vUv).r), 1.0); return; }      // (P.AO = 2: the occlusion alone, for testing)
        vec3 c = texture2D(tA, vUv).rgb;
        if (uAO > 0.0) c *= mix(1.0, texture2D(tO, vUv).r, uAO);
        // the air toward the sun: far land takes on the glow the sky has round the sun (sky.js), as much as it is in the
        // fog, so hills and trees fade into the bright haze behind them instead of standing out dark against it
        if (uGlow.r + uGlow.g + uGlow.b > 0.0 && texture2D(tD, vUv).r < 0.99999) {
          float z = hkZ(vUv); float s = max(dot(normalize(hkVP(vUv, z)), uSunV), 0.0);
          c += uGlow * (pow(s, 9.0) * 0.22 + pow(s, 90.0) * 0.5 + pow(s, 3.0) * 0.05) * smoothstep(uFogNF.x, uFogNF.y, -z);
        }
        c += texture2D(tB, vUv).rgb * uBloom + texture2D(tS, vUv).rgb * uShaft;
        vec3 t = hkACES(c);
        float l = dot(t, vec3(0.2126, 0.7152, 0.0722));
        t = mix(vec3(l), t, uSat);                                                         // a little less saturated
        t = mix(t, t * t * (3.0 - 2.0 * t), 0.14);                                          // a touch more contrast (a gentle S)
        t *= mix(vec3(1.0), vec3(0.95, 0.985, 1.07), (1.0 - smoothstep(0.0, 0.3, l)) * (0.6 + 0.4 * uNight));   // cool shadows (multiplied, so black stays black)
        t *= mix(vec3(1.0), vec3(1.035, 1.0, 0.95), smoothstep(0.45, 1.0, l));             // warm light
        vec2 d = vUv - 0.5; t *= 1.0 - uVig * smoothstep(0.2, 0.75, dot(d, d) * 2.2);       // vignette
        t = mix(t * 12.92, pow(max(t, 0.0), vec3(0.41666)) * 1.055 - 0.055, step(0.0031308, t));     // to the screen (sRGB)
        float g = hash(vUv * vec2(1931.0, 1087.0) + fract(uTime * 7.31) * 91.7) - 0.5;      // grain, more in the dark
        t += g * uGrain * (1.4 - l);
        gl_FragColor = vec4(t, 1.0); }`, Object.assign({ tA: { value: null }, tB: { value: null }, tS: { value: null }, tO: { value: null }, uAO: { value: 0 }, uShaft: { value: new THREE.Vector3() }, uBloom: { value: 0.07 }, uTime: { value: 0 }, uSat: { value: 0.95 }, uVig: { value: 0.28 }, uGrain: { value: 0.012 }, uNight: { value: 0 }, uGlow: { value: new THREE.Vector3() }, uSunV: { value: new THREE.Vector3() }, uFogNF: { value: new THREE.Vector2(90, 420) } }, du()));
  }

  function targets(w, h) {
    if (hdr) { hdr.depthTexture.dispose(); hdr.dispose(); bl.forEach(t => t.dispose()); sh.forEach(t => t.dispose()); ao.forEach(t => t.dispose()); }
    hdr = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: Q.msaa, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthTexture: new THREE.DepthTexture(w, h) });
    ao = Q.ao ? [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(2, w >> 1), Math.max(2, h >> 1), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })) : [];
    sh = [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
    bl = [];
    let bw = Math.max(2, w >> 1), bh = Math.max(2, h >> 1);
    for (let i = 0; i < Q.bloom; i++) {
      bl.push(new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
      bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1);
    }
    W = w; H = h;
  }
  function blit(m, t) { fs.quad.material = m; R.setRenderTarget(t); R.render(fs.scene, fs.cam); }

  // q: null (Fast: draw straight to the screen) or { msaa, bloom } (how many smaller copies)
  P.set = function (renderer, q) {
    R = renderer;
    const on = !!q;
    if (on && !fs) build();
    if (on && (!Q || q.msaa !== Q.msaa || q.bloom !== Q.bloom || !q.ao !== !Q.ao)) { Q = q; W = H = 0; }
    if (on === P.on) return;
    P.on = on;
    // straight to the screen, three does the curve; through the picture, the last pass does
    R.toneMapping = on ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; R.toneMappingExposure = P.EXPOSURE;
    for (const m of posted) { m.defines = m.defines || {}; if (on) m.defines.HK_POST = ''; else delete m.defines.HK_POST; m.needsUpdate = true; }
    for (const [m, c0, k] of glows) m.color.copy(c0).multiplyScalar(on ? k : 1);
    if (!on) { P.fog[3] = 0; P.zone[3] = 0; }
    if (!on && hdr) { hdr.depthTexture.dispose(); hdr.dispose(); bl.forEach(t => t.dispose()); sh.forEach(t => t.dispose()); ao.forEach(t => t.dispose()); hdr = null; bl = []; sh = []; ao = []; W = H = 0; }
  };

  P.render = function (scene, camera, time) {
    if (!P.on) { R.render(scene, camera); return; }
    const f = scene.fog; if (f) { P.untone(f.color.r, f.color.g, f.color.b, P.fog); P.fog[3] = 1; }
    const z = HK.zoneCol; P.untone(z[0], z[1], z[2], P.zone); P.zone[3] = 1;
    R.getDrawingBufferSize(size);
    const w = Math.max(2, Math.floor(size.x)), h = Math.max(2, Math.floor(size.y));
    if (w !== W || h !== H) targets(w, h);      // (autores.js changes the drawing size on its own)
    for (let i = 0; i < P.pre.length; i++) P.pre[i](R, scene, camera, w, h);      // (drawn first: the ponds' mirror, W.reflect)
    R.setRenderTarget(hdr); R.clear(true, true, false);
    R.render(scene, camera);
    const ri = R.info.render; P.stats.calls = ri.calls; P.stats.triangles = ri.triangles; P.stats.points = ri.points; P.stats.lines = ri.lines; P.stats.frame = ri.frame;      // (the scene's own, for the test hooks)
    if (Q.ao) {
      const a = mAO.uniforms, pm = camera.projectionMatrix.elements;
      a.tD.value = hdr.depthTexture; a.uNear.value = camera.near; a.uFar.value = camera.far; a.uPj.value.set(pm[0], pm[5]); a.uPx.value.set(1 / ao[0].width, 1 / ao[0].height);
      blit(mAO, ao[0]);
      mAOB.uniforms.tA.value = ao[0].texture; mAOB.uniforms.uDir.value.set(1 / ao[0].width, 0); blit(mAOB, ao[1]);
      mAOB.uniforms.tA.value = ao[1].texture; mAOB.uniforms.uDir.value.set(0, 1 / ao[0].height); blit(mAOB, ao[0]);
    }
    mPre.uniforms.tA.value = hdr.texture; mPre.uniforms.uPx.value.set(1 / w, 1 / h); blit(mPre, bl[0]);
    for (let i = 1; i < bl.length; i++) { mDown.uniforms.tA.value = bl[i - 1].texture; mDown.uniforms.uPx.value.set(1 / bl[i - 1].width, 1 / bl[i - 1].height); blit(mDown, bl[i]); }
    const ac = R.autoClear; R.autoClear = false;
    for (let i = bl.length - 1; i > 0; i--) { mUp.uniforms.tA.value = bl[i].texture; mUp.uniforms.uPx.value.set(1 / bl[i].width, 1 / bl[i].height); blit(mUp, bl[i - 1]); }
    R.autoClear = ac;
    // sun shafts: only while the sun (or the moon) is up and roughly ahead, fading in as it comes into view
    const S = HK.Sky, u = mFinal.uniforms;
    let k = 0;
    if (S && S.sun) {
      _sun.copy(S.sunDir).multiplyScalar(500).add(camera.position); camera.getWorldDirection(_fw);
      const face = _fw.dot(S.sunDir); _sun.project(camera);
      const sx = _sun.x * 0.5 + 0.5, sy = _sun.y * 0.5 + 0.5, off = Math.max(Math.abs(_sun.x), Math.abs(_sun.y));
      k = face > 0 ? Math.min(1, face * 3) * (1 - Math.min(1, Math.max(0, (off - 1) / 0.8))) * Math.min(1, S.sunDir.y * 8) * S.sun.intensity : 0;
      if (k > 0.003) {
        mShM.uniforms.tA.value = hdr.texture; mShM.uniforms.tD.value = hdr.depthTexture; mShM.uniforms.uSun.value.set(sx, sy); mShM.uniforms.uAsp.value = w / h; blit(mShM, sh[0]);
        mShB.uniforms.uSun.value.set(sx, sy);
        mShB.uniforms.tA.value = sh[0].texture; mShB.uniforms.uLen.value = 1; blit(mShB, sh[1]);
        mShB.uniforms.tA.value = sh[1].texture; mShB.uniforms.uLen.value = 1 / 16; blit(mShB, sh[0]);
      }
    }
    u.tS.value = sh[0].texture; u.uShaft.value.set(S.sun.color.r, S.sun.color.g, S.sun.color.b).lerp(_one, 0.45).multiplyScalar(k * P.SHAFTS);      // (paler than the sun: it is the air that is lit)
    u.tO.value = Q.ao ? ao[0].texture : null; u.uAO.value = Q.ao ? P.AO : 0;
    // the glow of the air round the sun (the sky's own, sky.js), toward it, in the fog
    const pm = camera.projectionMatrix.elements, sc = S && S.domeMat ? S.domeMat.uniforms.sunCol.value : null;
    u.tD.value = hdr.depthTexture; u.uNear.value = camera.near; u.uFar.value = camera.far; u.uPj.value.set(pm[0], pm[5]);
    if (sc && f) { u.uGlow.value.set(sc.r, sc.g, sc.b).multiplyScalar(P.GLOW); u.uSunV.value.copy(S.sunDir).transformDirection(camera.matrixWorldInverse); u.uFogNF.value.set(f.near, f.far); }
    else u.uGlow.value.set(0, 0, 0);
    u.tA.value = hdr.texture; u.tB.value = bl[0].texture; u.uTime.value = time; u.uNight.value = HK.Sky ? HK.Sky.night : 0;
    blit(mFinal, null);
  };
})();
