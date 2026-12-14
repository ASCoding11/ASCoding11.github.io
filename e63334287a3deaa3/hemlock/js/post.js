/*
 * Hemlock: the picture (Balanced and Pretty). Drawn the way Midnight Ops draws (ironveil/js/render.js): the scene goes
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
  P.EXPOSURE = 1.02;      // was renderer.toneMappingExposure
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
  const posted = P.posted = [];
  P.define = function (m) { posted.push(m); if (P.on) { m.defines = m.defines || {}; m.defines.HK_POST = ''; m.needsUpdate = true; } return m; };
  // things that should glow: their colour is multiplied by this while the picture is on (sparks, P.glow)
  const glows = [];
  P.glow = function (m, k) { glows.push([m, m.color.clone(), k]); if (P.on) m.color.multiplyScalar(k); return m; };

  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false });
  let R, hdr = null, bl = [], fs, mPre, mDown, mUp, mFinal, W = 0, H = 0, Q = null;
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
    mFinal = pass(ACES_GLSL + `
      uniform sampler2D tA; uniform sampler2D tB; uniform float uBloom; uniform float uTime; uniform float uSat; uniform float uVig; uniform float uGrain; uniform float uNight;
      float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){
        vec3 c = texture2D(tA, vUv).rgb + texture2D(tB, vUv).rgb * uBloom;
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
        gl_FragColor = vec4(t, 1.0); }`, { tA: { value: null }, tB: { value: null }, uBloom: { value: 0.07 }, uTime: { value: 0 }, uSat: { value: 0.95 }, uVig: { value: 0.28 }, uGrain: { value: 0.012 }, uNight: { value: 0 } });
  }

  function targets(w, h) {
    if (hdr) { hdr.dispose(); bl.forEach(t => t.dispose()); }
    hdr = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: Q.msaa, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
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
    if (on && (!Q || q.msaa !== Q.msaa || q.bloom !== Q.bloom)) { Q = q; W = H = 0; }
    if (on === P.on) return;
    P.on = on;
    // straight to the screen, three does the curve; through the picture, the last pass does
    R.toneMapping = on ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; R.toneMappingExposure = P.EXPOSURE;
    for (const m of posted) { m.defines = m.defines || {}; if (on) m.defines.HK_POST = ''; else delete m.defines.HK_POST; m.needsUpdate = true; }
    for (const [m, c0, k] of glows) m.color.copy(c0).multiplyScalar(on ? k : 1);
    if (!on) { P.fog[3] = 0; P.zone[3] = 0; }
    if (!on && hdr) { hdr.dispose(); bl.forEach(t => t.dispose()); hdr = null; bl = []; W = H = 0; }
  };

  P.render = function (scene, camera, time) {
    if (!P.on) { R.render(scene, camera); return; }
    const f = scene.fog; if (f) { P.untone(f.color.r, f.color.g, f.color.b, P.fog); P.fog[3] = 1; }
    const z = HK.zoneCol; P.untone(z[0], z[1], z[2], P.zone); P.zone[3] = 1;
    R.getDrawingBufferSize(size);
    const w = Math.max(2, Math.floor(size.x)), h = Math.max(2, Math.floor(size.y));
    if (w !== W || h !== H) targets(w, h);      // (autores.js changes the drawing size on its own)
    R.setRenderTarget(hdr); R.clear(true, true, false);
    R.render(scene, camera);
    const ri = R.info.render; P.stats.calls = ri.calls; P.stats.triangles = ri.triangles; P.stats.points = ri.points; P.stats.lines = ri.lines; P.stats.frame = ri.frame;      // (the scene's own, for the test hooks)
    mPre.uniforms.tA.value = hdr.texture; mPre.uniforms.uPx.value.set(1 / w, 1 / h); blit(mPre, bl[0]);
    for (let i = 1; i < bl.length; i++) { mDown.uniforms.tA.value = bl[i - 1].texture; mDown.uniforms.uPx.value.set(1 / bl[i - 1].width, 1 / bl[i - 1].height); blit(mDown, bl[i]); }
    const ac = R.autoClear; R.autoClear = false;
    for (let i = bl.length - 1; i > 0; i--) { mUp.uniforms.tA.value = bl[i].texture; mUp.uniforms.uPx.value.set(1 / bl[i].width, 1 / bl[i].height); blit(mUp, bl[i - 1]); }
    R.autoClear = ac;
    const u = mFinal.uniforms;
    u.tA.value = hdr.texture; u.tB.value = bl[0].texture; u.uTime.value = time; u.uNight.value = HK.Sky ? HK.Sky.night : 0;
    blit(mFinal, null);
  };
})();
