/*
 * Longspur: the picture. LS.gfx owns the three.js renderer, the scene and the camera, and turns a frame into pixels:
 *
 *   scene -> an HDR target (16-bit floats, anti-aliased on High) -> bloom (a small chain of half-size blurs) ->
 *   one last pass that sets exposure, maps to the screen with the ACES curve, grades, vignettes and dithers.
 *
 * It also edits three.js' shared shader text ONCE, for this page only, so every material gets the same air and sun:
 *   - fog: three's fog chunks are replaced by haze that is thicker low down and warms toward the sun (lsFog). The sky
 *     uses the same function, so far hills fade into exactly the colour of the sky behind them.
 *   - sun: every lit material multiplies the sun by lsShade(world position): the terrain's own long shadows (a
 *     "shadow height" picture made in sky.js) and the shadows of the clouds overhead.
 * The numbers these need are in LS.U (shared uniform objects). A material that has its own onBeforeCompile must be
 * passed through gfx.lit(material); plain three.js materials and MK.mat ones get the uniforms by themselves.
 * Only chunks that r187 has are touched (see /lib/three/README.md).
 *
 * Quality (gfx.Q): low for phones, med, high. "auto" starts high on a computer and steps down by itself if frames stay
 * slow after autores.js has already lowered the resolution.
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, MK = LS.MK, { clamp } = LS;
const QS = {
  low: { name: 'low', pr: 1, msaa: 0, bloom: 0, shadow: 1024, shadowR: 34, terr: 0.6, grass: 0.32, trees: 150, far: 1 },
  med: { name: 'med', pr: 1.25, msaa: 0, bloom: 1, shadow: 2048, shadowR: 52, terr: 0.85, grass: 0.65, trees: 240, far: 1 },
  high: { name: 'high', pr: 1.5, msaa: 4, bloom: 1, shadow: 2048, shadowR: 68, terr: 1, grass: 1, trees: 340, far: 1 }
};
const gfx = LS.gfx = { QS, Q: QS.high, U: {}, fx: { steady: 0, hurt: 0, fade: 1, flash: 0 }, exposure: 1, calls: 0, tris: 0 };
const U = LS.U = gfx.U;
const V3 = (x, y, z) => new T.Vector3(x, y, z), V4 = (x, y, z, w) => new T.Vector4(x, y, z, w);
Object.assign(U, {
  uSunDir: { value: V3(0.4, 0.8, 0.3) }, uSunK: { value: V3(0.4, 0.8, 0.3) },        // toward the sun (or the moon at night); two names for one vector
  uFogHz: { value: V3(0.6, 0.7, 0.85) }, uFogSun: { value: V3(0.3, 0.2, 0.1) },       // the haze's own colour; what the sun adds to it
  uFogP: { value: V4(0.00012, 0.0035, 5, 8) },                                       // thickness per metre at the river, how fast it thins with height, the river's height, how tight the sun's glow is
  uTS0: { value: null }, uTS1: { value: null }, uTSP: { value: V4(0, 0, 1.5, 0.25) },  // the two shadow-height pictures, then: blend, strength, softness (m), slack (m)
  uCl: { value: null }, uClP: { value: V4(0, 0, 1 / 9000, 0.7) }, uClQ: { value: V4(0.6, 1500, 0, 0) }, // cloud noise; drift x, z, 1 / size, how dark the shadow; threshold (lower = more cloud), height
  uKeyC: { value: V3(3, 2.8, 2.4) }, uSkyC: { value: V3(0.4, 0.5, 0.9) }, uGndC: { value: V3(0.3, 0.25, 0.2) }, uZenC: { value: V3(0.1, 0.27, 0.66) },  // the key light's colour, the fill from above and below, the top of the sky (for shaders that light themselves)
  uTime: { value: 0 }
});

// ---------- shader text shared by everything ----------
function patchChunks() {
  const C = T.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogV;\n#endif\n';
  C.fog_vertex = '#ifdef USE_FOG\n vFogV = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;\n#endif\n';   // eye -> point, in world axes
  C.ls_fog = `
#ifndef LS_FOG
#define LS_FOG
uniform vec3 uSunDir; uniform vec3 uFogHz; uniform vec3 uFogSun; uniform vec4 uFogP;
vec4 lsFog(vec3 v) {                      // the colour of the air along v (eye to point, metres) and how much of the view it takes
  float d = length(v); vec3 dir = v / max(d, 1e-4);
  float t = max(uFogP.y * dir.y * d, -30.0);
  float f = abs(t) > 1e-3 ? (1.0 - exp(-t)) / t : 1.0 - 0.5 * t;
  float od = uFogP.x * d * exp(-uFogP.y * max(cameraPosition.y - uFogP.z, -40.0)) * f;
  float s = max(dot(dir, uSunDir), 0.0);
  return vec4(uFogHz + uFogSun * (0.22 * s * s + 0.78 * pow(s, uFogP.w)), 1.0 - exp(-od));
}
#endif
`;
  C.fog_pars_fragment = '#ifdef USE_FOG\n varying vec3 vFogV;\n#include <ls_fog>\n#endif\n';
  C.fog_fragment = '#ifdef USE_FOG\n { vec4 lsF = lsFog(vFogV); gl_FragColor.rgb = mix(gl_FragColor.rgb, lsF.rgb, lsF.a); }\n#endif\n';
  C.ls_shade = `
#ifndef LS_SHADE
#define LS_SHADE
uniform vec3 uSunK; uniform sampler2D uTS0; uniform sampler2D uTS1; uniform vec4 uTSP; uniform sampler2D uCl; uniform vec4 uClP; uniform vec4 uClQ;
float lsCloud(vec2 p) {                   // how much cloud is over the point p (metres, on the cloud deck), 0..1
  vec2 u = p * uClP.z + uClP.xy;
  float n = texture2D(uCl, u).r * 0.6 + texture2D(uCl, u * 2.9 + uClP.yx * 0.6).g * 0.3 + texture2D(uCl, u * 8.3 - uClP.xy).b * 0.1;
  return smoothstep(uClQ.x, uClQ.x + 0.2, n);
}
float lsShade(vec3 w) {                   // how much of the sun reaches the world point w
  vec2 uv = w.xz * (1.0 / 4096.0) + 0.5;
  float sh = mix(texture2D(uTS0, uv).r, texture2D(uTS1, uv).r, uTSP.x);
  float inb = step(max(abs(w.x), abs(w.z)), 2040.0);
  float s = 1.0 - uTSP.y * inb * smoothstep(uTSP.w, uTSP.w + uTSP.z, sh - w.y);
  float c = lsCloud(w.xz + uSunK.xz * ((uClQ.y - w.y) / max(uSunK.y, 0.12)));
  return s * (1.0 - uClP.w * c);
}
#endif
`;
  C.lights_pars_begin += '\n#if NUM_DIR_LIGHTS > 0\n#include <ls_shade>\n#endif\n';
  const key = 'getDirectionalLightInfo( directionalLight, directLight );';
  if (C.lights_fragment_begin.indexOf(key) < 0) console.warn('Longspur: the sun patch found nothing to edit');
  C.lights_fragment_begin = '#if NUM_DIR_LIGHTS > 0\n float lsSun = lsShade(cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz);\n#endif\n' + C.lights_fragment_begin.replace(key, key + '\n directLight.color *= lsSun;');
  const inject = (s) => { for (const k in U) if (!s.uniforms[k]) s.uniforms[k] = U[k]; };
  gfx.inject = inject;
  T.Material.prototype.onBeforeCompile = function (s) { inject(s); };
  gfx.lit = (m) => { const f = m.onBeforeCompile; if (f && !f.ls) { m.onBeforeCompile = (s, r) => { f.call(m, s, r); inject(s); }; m.onBeforeCompile.ls = 1; } return m; };
  if (MK && MK.mat && !MK.mat.ls) { const mat = MK.mat; MK.mat = (o) => gfx.lit(mat(o)); MK.mat.ls = 1; }
}

// ---------- noise that repeats, as a picture (ground detail, clouds, water) ----------
function tileNoise(seed) {  // value noise with period `b` lattice squares
  const P = new Float32Array(4096), r = LS.rand(seed); for (let i = 0; i < 4096; i++) P[i] = r();
  return (x, y, b) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const i0 = ((i % b) + b) % b, j0 = ((j % b) + b) % b, i1 = (i0 + 1) % b, j1 = (j0 + 1) % b, h = (a, c) => P[(a * 53 + c * 97 + b * 7) & 4095];
    const p = h(i0, j0), q = h(i1, j0), s = h(i0, j1), w = h(i1, j1); return p + (q - p) * u + (s - p + (p - q - s + w) * u) * v; };
}
function makeNoise() {
  // R: soft fbm (4 lumps across), G: another, finer (8 across), B: fine grain, A: ridges (cracks, ripples)
  const N = 512, d = new Uint8Array(N * N * 4), a = tileNoise(11), b = tileNoise(23), c = tileNoise(37), e = tileNoise(41);
  const fbm = (f, x, y, base, oct) => { let s = 0, w = 0.5, n = 0, k = base; for (let o = 0; o < oct; o++) { s += w * f(x * k, y * k, k); n += w; w *= 0.5; k *= 2; } return s / n; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N, y = j / N, k = (j * N + i) * 4;
    d[k] = clamp(fbm(a, x, y, 4, 6) * 1.25 - 0.125, 0, 1) * 255; d[k + 1] = clamp(fbm(b, x, y, 8, 5) * 1.25 - 0.125, 0, 1) * 255; d[k + 2] = clamp(fbm(c, x, y, 32, 4) * 1.3 - 0.15, 0, 1) * 255;
    let r = 0, w = 0.5, n = 0, f = 6; for (let o = 0; o < 4; o++) { const v = 1 - Math.abs(e(x * f, y * f, f) * 2 - 1); r += w * v * v; n += w; w *= 0.5; f *= 2; } d[k + 3] = clamp(r / n * 1.2, 0, 1) * 255; }
  const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// a painted picture as a texture (signs, leaves, windows); colours are sRGB like any picture
gfx.pic = function (w, h, draw, o) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new T.CanvasTexture(c); o = o || {}; if (!o.data) t.encoding = T.sRGBEncoding; t.anisotropy = o.aniso || 8; if (o.repeat) t.wrapS = t.wrapT = T.RepeatWrapping; if (o.nearest) { t.magFilter = T.NearestFilter; } return t;
};

// ---------- the last passes ----------
const VERT = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (frag, uniforms, more) => new T.ShaderMaterial(Object.assign({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false }, more));
let tri, quadScene, quadCam, quad, rt = null, chain = [], mDown, mFirst, mUp, mFinal, direct = false;
function blit(mat, target) { quad.material = mat; gfx.r.setRenderTarget(target); gfx.r.render(quadScene, quadCam); }
function makePasses() {
  tri = new T.BufferGeometry(); tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  quad = new T.Mesh(tri, null); quad.frustumCulled = false; quadScene = new T.Scene(); quadScene.add(quad); quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // bright parts only, at half size (a soft knee so nothing pops as it crosses the line)
  mFirst = pass('varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float ex;\n void main() { vec3 c = vec3(0.0); c += texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb; c += texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb; c += texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb; c += texture2D(t, vUv + px * vec2(1.0, 1.0)).rgb; c *= 0.25 * ex; c = min(c, vec3(60.0));\n float l = max(c.r, max(c.g, c.b)), k = clamp(l - 0.75, 0.0, 0.7); float w = max(k * k / 1.4, l - 1.1) / max(l, 1e-4); gl_FragColor = vec4(c * w, 1.0); }', { t: { value: null }, px: { value: new T.Vector2() }, ex: { value: 1 } });
  mDown = pass('varying vec2 vUv; uniform sampler2D t; uniform vec2 px;\n void main() { vec3 c = texture2D(t, vUv).rgb * 4.0; c += texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, 1.0)).rgb; gl_FragColor = vec4(c / 8.0, 1.0); }', { t: { value: null }, px: { value: new T.Vector2() } });
  mUp = pass('varying vec2 vUv; uniform sampler2D t; uniform vec2 px;\n void main() { vec3 c = texture2D(t, vUv + px * vec2(-0.5, -0.5)).rgb + texture2D(t, vUv + px * vec2(0.5, -0.5)).rgb + texture2D(t, vUv + px * vec2(-0.5, 0.5)).rgb + texture2D(t, vUv + px * vec2(0.5, 0.5)).rgb; gl_FragColor = vec4(c * 0.25, 1.0); }', { t: { value: null }, px: { value: new T.Vector2() } }, { blending: T.AdditiveBlending, transparent: true });
  mFinal = pass(`varying vec2 vUv; uniform sampler2D t; uniform sampler2D tb; uniform float ex; uniform float bloom; uniform vec4 fx; uniform float time; uniform vec2 res;
vec3 fit(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec3 c = texture2D(t, vUv).rgb * ex;
  c += texture2D(tb, vUv).rgb * bloom;
  vec2 q = vUv - 0.5; float r2 = dot(q, q);
  c *= 1.0 - r2 * (0.42 + 0.5 * fx.x);                                           // vignette, deeper while Steady
  c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c / 0.6);
  c = fit(c); c = clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.06 - 0.5 * fx.x);                                        // a touch more colour; Steady drains it
  c = mix(c, vec3(l) * vec3(1.12, 0.98, 0.78), 0.3 * fx.x);                      // and tints what is left toward old paper
  c += vec3(0.5, 0.02, 0.0) * fx.y * smoothstep(0.08, 0.5, r2);                  // hurt: red at the edges
  c += fx.w;                                                                     // a flash
  c = mix(pow(c, vec3(1.0 / 2.4)) * 1.055 - 0.055, c * 12.92, step(c, vec3(0.0031308)));
  c += (hash(gl_FragCoord.xy + fract(time) * 61.0) - 0.5) / 255.0 * 1.6;         // dither, so the sky has no bands
  gl_FragColor = vec4(c * fx.z, 1.0);
}`, { t: { value: null }, tb: { value: null }, ex: { value: 1 }, bloom: { value: 0.085 }, fx: { value: V4(0, 0, 1, 0) }, time: { value: 0 }, res: { value: new T.Vector2() } });
}
function sizeTargets() {
  const r = gfx.r, s = r.getDrawingBufferSize(new T.Vector2()), w = Math.max(2, s.x | 0), h = Math.max(2, s.y | 0), Q = gfx.Q;
  if (rt && rt.width === w && rt.height === h && rt.samples === Q.msaa && (chain.length > 0) === !!Q.bloom) return;
  if (rt) rt.dispose(); for (const c of chain) c.dispose(); chain = [];
  rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: true, stencilBuffer: false, samples: Q.msaa });
  if (Q.bloom) { let cw = w >> 1, ch = h >> 1; for (let i = 0; i < 5 && cw > 8 && ch > 8; i++) { chain.push(new T.WebGLRenderTarget(cw, ch, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false })); cw >>= 1; ch >>= 1; } }
  gfx.rt = rt;
}
gfx.resize = function () {
  const r = gfx.r, c = r.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight;
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, gfx.Q.pr)); r.setSize(w, h, false);
  gfx.cam.aspect = w / h; gfx.cam.updateProjectionMatrix(); gfx.w = w; gfx.h = h; LS.emit('resize', w, h);
};
gfx.setQuality = function (name) {
  let q = name; if (q === 'auto' || !QS[q]) q = LS.COARSE ? 'low' : (gfx.soft ? 'low' : 'high');
  gfx.Q = QS[q]; gfx.auto = name === 'auto' || !QS[name];
  if (gfx.r) { gfx.r.shadowMap.enabled = true; gfx.resize(); LS.emit('quality', gfx.Q); }
};

function init() {
  const canvas = document.getElementById('view');
  const r = gfx.r = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
  r.setClearColor(0x000000, 1); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = false;
  const gl = r.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), who = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  gfx.soft = /swiftshader|llvmpipe|software/i.test(who) && !LS.TEST;               // no graphics card: start low
  direct = !(r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float')); gfx.direct = direct;
  if (direct) { r.toneMapping = T.ACESFilmicToneMapping; r.outputEncoding = T.sRGBEncoding; }
  if (MK) MK.linear = true;
  patchChunks();
  gfx.scene = new T.Scene(); gfx.scene.fog = new T.FogExp2(0x000000, 0.0001);      // only switches the fog code on; lsFog does the work
  gfx.cam = new T.PerspectiveCamera(LS.TUNING.cam.fov, 1, 0.22, 42000); gfx.cam.rotation.order = 'YXZ'; gfx.scene.add(gfx.cam);
  gfx.noise = makeNoise(); U.uCl.value = gfx.noise;
  const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, T.RGBAFormat); blank.needsUpdate = true; U.uTS0.value = U.uTS1.value = blank;
  makePasses(); gfx.setQuality(LS.save.set.gfx);
  addEventListener('resize', gfx.resize); if (LS.TEST && window.AutoRes) AutoRes.off();
}

// ---------- one frame ----------
let slow = 0, avg = 16;
function show(dt) {
  const r = gfx.r; if (!r) return;
  U.uTime.value = LS.time.real; r.info.reset();
  if (direct) { r.toneMappingExposure = gfx.exposure; r.setRenderTarget(null); r.render(gfx.scene, gfx.cam); gfx.calls = r.info.render.calls; gfx.tris = r.info.render.triangles; return; }
  sizeTargets();
  r.setRenderTarget(rt); r.render(gfx.scene, gfx.cam);
  gfx.calls = r.info.render.calls; gfx.tris = r.info.render.triangles;
  const sa = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;                 // the little passes below must not redo the shadows
  if (chain.length) {
    mFirst.uniforms.t.value = rt.texture; mFirst.uniforms.px.value.set(1 / rt.width, 1 / rt.height); mFirst.uniforms.ex.value = gfx.exposure; blit(mFirst, chain[0]);
    for (let i = 1; i < chain.length; i++) { mDown.uniforms.t.value = chain[i - 1].texture; mDown.uniforms.px.value.set(1 / chain[i - 1].width, 1 / chain[i - 1].height); blit(mDown, chain[i]); }
    r.autoClear = false;
    for (let i = chain.length - 2; i >= 0; i--) { mUp.uniforms.t.value = chain[i + 1].texture; mUp.uniforms.px.value.set(1 / chain[i + 1].width, 1 / chain[i + 1].height); blit(mUp, chain[i]); }
    r.autoClear = true;
  }
  const f = gfx.fx, u = mFinal.uniforms; u.t.value = rt.texture; u.tb.value = chain.length ? chain[0].texture : U.uTS0.value; u.bloom.value = chain.length ? 0.085 : 0; u.ex.value = gfx.exposure;
  u.fx.value.set(f.steady, f.hurt, f.fade, f.flash); u.time.value = LS.time.real; blit(mFinal, null);
  r.shadowMap.autoUpdate = sa;
  // "auto" quality: if frames stay slow even at autores.js' lowest resolution, drop a level (once per level)
  if (gfx.auto && dt > 0 && dt < 0.25 && LS.state === 'play' && !LS.TEST) { avg += (dt * 1000 - avg) * 0.03; if (avg > 30 && (!window.AutoRes || AutoRes.scale <= 0.61)) { slow += dt; if (slow > 5 && gfx.Q !== QS.low) { gfx.Q = gfx.Q === QS.high ? QS.med : QS.low; gfx.resize(); LS.emit('quality', gfx.Q); slow = 0; avg = 16; } } else slow = 0; }
}
LS.system({ name: 'render', order: 1, init });
LS.system({ name: 'show', order: 99, frame(dt) { if (!LS.skipDraw) show(dt); } });   // LS.skipDraw: a test running the game fast draws only the frames it looks at
})();
