/*
 * Longspur: the sky, the clock and the light. LS.sky keeps the hour and from it moves the sun and the moon, colours the
 * sky, the haze and the two lights (one key light with shadows: the sun by day, the moon by night; one sky-and-ground
 * fill), sets the exposure, and keeps the land's long shadows up to date.
 *
 *   LS.sky.hour        0..24 (a day is TUNING.day.length seconds; the night runs 2.2 times faster)
 *   LS.sky.e           how high the sun is (sine of its altitude), .night 0..1, .key the way to the key light
 *   LS.sky.set(hour)   jump the clock (tests, sleeping at a camp)
 *
 * The land's shadows: the sun is too far for a shadow map to reach the mesas, so for each 4 m square we keep the height
 * below which the sun is hidden there ("shadow height"), found by sweeping the height grid away from the sun: about
 * 10 ms, redone every few seconds of sun movement into a second picture and cross-faded. gfx.js' lsShade reads it for
 * everything that is lit. A 2048 shadow map around the player adds the near shadows of people, buildings and trees.
 *
 * KEYS below are the sky's own colours (linear light, not screen colours), blended by the sun's height.
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, { clamp, lerp, smooth } = LS, gfx = LS.gfx, U = LS.U, land = LS.land;
const sky = LS.sky = { hour: LS.TUNING.day.start, e: 0.5, night: 0, key: new T.Vector3(0.3, 0.8, 0.4), sunDir: new T.Vector3(), moonDir: new T.Vector3(), cover: 0.4, wind: [5.5, 2.2] };
LS.focus = LS.focus || new T.Vector3();
const KEYS = {
  //        zenith                horizon / haze         sky fill               ground fill            added to the haze toward the sun
  day:   { z: [0.105, 0.27, 0.66], h: [0.66, 0.78, 0.94], s: [0.43, 0.53, 0.76], g: [0.36, 0.28, 0.19], f: [0.30, 0.24, 0.16], ex: 0.44 },
  dusk:  { z: [0.10, 0.13, 0.33], h: [0.62, 0.36, 0.22], s: [0.24, 0.22, 0.36], g: [0.13, 0.085, 0.06], f: [1.25, 0.50, 0.13], ex: 0.72 },
  night: { z: [0.0035, 0.007, 0.019], h: [0.014, 0.022, 0.042], s: [0.030, 0.048, 0.105], g: [0.010, 0.013, 0.022], f: [0.012, 0.018, 0.032], ex: 2.2 }
};
const SUN_HI = [1.0, 0.90, 0.76], SUN_LO = [1.0, 0.38, 0.10], MOON = [0.42, 0.56, 0.95];
const A = [0, 0, 0], B3 = [0, 0, 0];
const mix3 = (o, a, b, t) => { o[0] = lerp(a[0], b[0], t); o[1] = lerp(a[1], b[1], t); o[2] = lerp(a[2], b[2], t); return o; };
function blend(k, D, W, N, o) { const d = KEYS.day[k], w = KEYS.dusk[k], n = KEYS.night[k]; for (let i = 0; i < 3; i++) o[i] = d[i] * D + w[i] * W + n[i] * N; return o; }

// ---------- the land's shadows ----------
const TN = 1024, S = new Float32Array(TN * TN), half = [new Uint16Array(TN * TN), new Uint16Array(TN * TN)], tex = [];
let hs = null, cur = 0, phase = 0, row = 0, sweptDir = new T.Vector3(0, 1, 0), fade = 0;
function sweep(dir) {
  const G = land.G, H = land.H; if (!hs) { hs = new Float32Array(TN * TN); for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { let m = 1e9; for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) { const v = H[clamp(j * 2 + b, 0, G - 1) * G + clamp(i * 2 + a, 0, G - 1)]; if (v < m) m = v; } hs[j * TN + i] = m; } }   // the lowest ground round each 4 m point, so open ground never shades itself
  const sx = dir.x, sz = dir.z, hl = Math.hypot(sx, sz); if (hl < 0.02) { S.set(hs); return; }
  const te = Math.max(dir.y, 0.045) / hl;
  if (Math.abs(sx) >= Math.abs(sz)) { const st = sx > 0 ? 1 : -1, k = sz / Math.abs(sx), drop = 4 * Math.sqrt(1 + k * k) * te;
    for (let n = 0; n < TN; n++) { const i = st > 0 ? TN - 1 - n : n, si = i + st;
      if (si < 0 || si >= TN) { for (let j = 0; j < TN; j++) S[j * TN + i] = hs[j * TN + i]; continue; }
      for (let j = 0; j < TN; j++) { const jf = clamp(j + k, 0, TN - 1.001), j0 = jf | 0, a = jf - j0, s = S[j0 * TN + si] * (1 - a) + S[(j0 + 1) * TN + si] * a - drop, h = hs[j * TN + i]; S[j * TN + i] = s > h ? s : h; } } }
  else { const st = sz > 0 ? 1 : -1, k = sx / Math.abs(sz), drop = 4 * Math.sqrt(1 + k * k) * te;
    for (let n = 0; n < TN; n++) { const j = st > 0 ? TN - 1 - n : n, sj = j + st;
      if (sj < 0 || sj >= TN) { for (let i = 0; i < TN; i++) S[j * TN + i] = hs[j * TN + i]; continue; }
      for (let i = 0; i < TN; i++) { const xf = clamp(i + k, 0, TN - 1.001), i0 = xf | 0, a = xf - i0, s = S[sj * TN + i0] * (1 - a) + S[sj * TN + i0 + 1] * a - drop, h = hs[j * TN + i]; S[j * TN + i] = s > h ? s : h; } } }
}
const toHalf = T.DataUtils.toHalfFloat;
function pack(into, j0, j1) { const o = half[into]; for (let k = j0 * TN, e = j1 * TN; k < e; k++) o[k] = toHalf(S[k]); }
function makeShadowTex() {
  for (let i = 0; i < 2; i++) { const t = new T.DataTexture(half[i], TN, TN, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.needsUpdate = true; tex.push(t); }
  U.uTS0.value = tex[0]; U.uTS1.value = tex[1];
}
function shadowsNow() { sweep(sky.key); pack(0, 0, TN); pack(1, 0, TN); tex[0].needsUpdate = tex[1].needsUpdate = true; sweptDir.copy(sky.key); phase = 0; fade = 0; U.uTSP.value.x = cur; }
function shadowsStep(dt) {       // a little each frame: sweep, pack over four frames, then fade across
  if (phase === 0) { if (sweptDir.dot(sky.key) < 0.99985 && fade <= 0) { sweep(sky.key); sweptDir.copy(sky.key); phase = 1; row = 0; } }
  else if (phase === 1) { pack(1 - cur, row, row + 256); row += 256; if (row >= TN) { tex[1 - cur].needsUpdate = true; phase = 0; cur = 1 - cur; fade = 1; } }
  if (fade > 0) { fade = Math.max(0, fade - dt / 1.6); U.uTSP.value.x = cur ? 1 - fade : fade; }
}

// ---------- the dome ----------
let dome, sun, hemi, uni;
function makeDome() {
  uni = Object.assign({ uZen: { value: new T.Vector3() }, uSunC: { value: new T.Vector3() }, uSunP: { value: new T.Vector3() }, uMoonP: { value: new T.Vector3() }, uMoonC: { value: new T.Vector3() }, uStars: { value: 0 }, uClLit: { value: new T.Vector3() }, uClDark: { value: new T.Vector3() } }, U);
  const m = new T.ShaderMaterial({ uniforms: uni, depthWrite: false, side: T.BackSide, fog: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `
varying vec3 vDir; uniform vec3 uZen; uniform vec3 uSunC; uniform vec3 uSunP; uniform vec3 uMoonP; uniform vec3 uMoonC; uniform float uStars; uniform vec3 uClLit; uniform vec3 uClDark; uniform float uTime;
#include <ls_fog>
#include <ls_shade>
float hash3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
void main() {
  vec3 d = normalize(vDir); float y = max(d.y, 0.0);
  vec3 c = mix(uFogHz * 0.92, uZen, pow(y, 0.46));
  float s = max(dot(d, uSunP), 0.0), m = max(dot(d, uMoonP), 0.0);
  c += uSunC * (pow(s, 380.0) * 0.5 + pow(s, 42.0) * 0.07);
  if (uStars > 0.003) { vec3 p = d * 210.0, ip = floor(p), fp = fract(p) - 0.5; float h = hash3(ip);
    float st = step(0.9962, h) * smoothstep(0.34, 0.0, length(fp)) * (0.55 + 0.45 * sin(uTime * (1.5 + 4.0 * fract(h * 91.0)) + h * 600.0));
    c += st * uStars * mix(vec3(1.0, 0.82, 0.66), vec3(0.72, 0.84, 1.0), fract(h * 37.0)) * (0.5 + 2.5 * fract(h * 13.0)) * smoothstep(0.0, 0.12, d.y); }
  float moon = smoothstep(0.99968, 0.99978, m);
  if (moon > 0.0) { vec3 q = normalize(d - uMoonP) ; float sea = texture2D(uCl, (d.xz - uMoonP.xz) * 9.0 + 0.3).g; vec3 mc = uMoonC * (0.62 + 0.38 * smoothstep(0.35, 0.6, sea)); c = mix(c, max(mc, c + mc * 0.22), moon); }   // never darker than the sky behind it: by day it is a pale disc
  c += uMoonC * pow(m, 900.0) * 0.06;
  vec3 sunDisc = uSunC * smoothstep(0.99990, 0.99996, s) * 70.0;
  if (d.y > 0.004) {
    float t = (uClQ.y - cameraPosition.y) / (d.y + 0.035); vec2 p = cameraPosition.xz + d.xz * t;
    float dn = lsCloud(p);
    if (dn > 0.002) { float dn2 = lsCloud(p + uSunK.xz * 420.0), lit = exp(-2.4 * dn2) * (0.55 + 0.45 * (1.0 - dn));
      vec3 cc = mix(uClDark, uClLit, lit) + uSunC * pow(max(dot(d, uSunK), 0.0), 10.0) * (1.0 - dn) * 0.35;
      float a = dn * smoothstep(0.004, 0.07, d.y); c = mix(c, cc, a * 0.96); sunDisc *= 1.0 - a; }
  }
  vec4 f = lsFog(d * 70000.0); c = mix(c, f.rgb, f.a); c += sunDisc * (1.0 - 0.9 * f.a);
  gl_FragColor = vec4(c, 1.0);
}` });
  dome = new T.Mesh(new T.IcosahedronGeometry(1, 3), m); dome.frustumCulled = false; dome.renderOrder = 50; dome.matrixAutoUpdate = false; gfx.scene.add(dome);
}

// ---------- the clock ----------
function place(hour) {
  const th = (hour - 6) / 24 * LS.TAU, ph = 0.62; sky.sunDir.set(Math.cos(th), Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph)).normalize();
  const tm = th + Math.PI - 0.45, pm = 0.4; sky.moonDir.set(Math.cos(tm), Math.sin(tm) * Math.cos(pm), -Math.sin(tm) * Math.sin(pm)).normalize();
  sky.e = sky.sunDir.y; const byDay = sky.e > -0.05; sky.byDay = byDay; sky.key.copy(byDay ? sky.sunDir : sky.moonDir); if (sky.key.y < 0.05) { sky.key.y = 0.05; sky.key.normalize(); }
}
const col = new T.Color(), up = new T.Vector3(0, 1, 0), right = new T.Vector3(), upv = new T.Vector3(), tgt = new T.Vector3();
function light() {
  const e = sky.e, D = smooth(-0.02, 0.3, e), N = 1 - smooth(-0.24, -0.06, e), W = Math.max(0, 1 - D - N); sky.night = N; sky.day = D;
  blend('z', D, W, N, A); uni.uZen.value.set(A[0], A[1], A[2]);
  blend('h', D, W, N, A); U.uFogHz.value.set(A[0], A[1], A[2]);
  const sunK = smooth(-0.045, 0.14, e), moonK = smooth(-0.05, -0.2, e) * smooth(0.0, 0.16, sky.moonDir.y);
  mix3(B3, SUN_LO, SUN_HI, smooth(0.0, 0.42, e)); const sI = 3.3 * sunK * (0.3 + 0.7 * smooth(-0.02, 0.3, e));
  blend('f', D, W, N, A); const fs = sky.byDay ? smooth(-0.1, 0.02, e) : moonK; U.uFogSun.value.set(A[0] * fs, A[1] * fs, A[2] * fs); U.uFogP.value.w = lerp(6, 14, D);
  uni.uSunC.value.set(B3[0], B3[1], B3[2]).multiplyScalar(smooth(-0.09, 0.02, e)); uni.uSunP.value.copy(sky.sunDir); uni.uMoonP.value.copy(sky.moonDir); uni.uMoonC.value.set(0.62, 0.66, 0.74).multiplyScalar(0.35 + 0.65 * N); uni.uStars.value = N * 1.6;
  if (sky.byDay) sun.color.setRGB(B3[0] * sI, B3[1] * sI, B3[2] * sI); else { const mI = 0.2 * moonK; sun.color.setRGB(MOON[0] * mI, MOON[1] * mI, MOON[2] * mI); }
  sky.sunPower = sky.byDay ? sI : 0.2 * moonK;
  blend('s', D, W, N, A); hemi.color.setRGB(A[0], A[1], A[2]); blend('g', D, W, N, A); hemi.groundColor.setRGB(A[0], A[1], A[2]);
  // clouds take the key light on top and the sky underneath
  const k = sky.byDay ? sI * 0.36 : 0.2 * moonK * 0.5, c = sky.byDay ? B3 : MOON; uni.uClLit.value.set(c[0] * k + hemi.color.r * 0.55, c[1] * k + hemi.color.g * 0.55, c[2] * k + hemi.color.b * 0.55); uni.uClDark.value.set(hemi.color.r * 0.5 + U.uFogHz.value.x * 0.12, hemi.color.g * 0.5 + U.uFogHz.value.y * 0.12, hemi.color.b * 0.52 + U.uFogHz.value.z * 0.12);
  U.uKeyC.value.set(sun.color.r, sun.color.g, sun.color.b); U.uSkyC.value.set(hemi.color.r, hemi.color.g, hemi.color.b); U.uGndC.value.set(hemi.groundColor.r, hemi.groundColor.g, hemi.groundColor.b); U.uZenC.value.copy(uni.uZen.value);
  gfx.exposure = KEYS.day.ex * D + KEYS.dusk.ex * W + KEYS.night.ex * N;
  U.uSunDir.value.copy(sky.key); U.uSunK.value.copy(sky.key); U.uTSP.value.y = 1;
  U.uClQ.value.x = lerp(0.68, 0.40, sky.cover); U.uClP.value.w = 0.72;
}
function aim() {      // the shadow map follows the player, moving a whole texel at a time so its edges do not crawl
  const R = gfx.Q.shadowR, c = sun.shadow.camera; if (c.right !== R) { c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = 1; c.far = 520; c.updateProjectionMatrix(); }
  if (sun.shadow.mapSize.x !== gfx.Q.shadow) { sun.shadow.mapSize.set(gfx.Q.shadow, gfx.Q.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  right.crossVectors(up, sky.key).normalize(); upv.crossVectors(sky.key, right).normalize();
  const tx = 2 * R / gfx.Q.shadow, f = LS.focus, a = Math.round(f.dot(right) / tx) * tx, b = Math.round(f.dot(upv) / tx) * tx, d = f.dot(sky.key);
  tgt.set(0, 0, 0).addScaledVector(right, a).addScaledVector(upv, b).addScaledVector(sky.key, d);
  sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(sky.key, 260); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
}
sky.set = function (h) { sky.hour = ((h % 24) + 24) % 24; place(sky.hour); if (sun) { light(); shadowsNow(); } };

LS.system({ name: 'sky', order: 2,
  init() {
    makeDome(); makeShadowTex();
    sun = sky.sun = new T.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.045; sun.shadow.radius = 1.6; gfx.scene.add(sun); gfx.scene.add(sun.target);
    hemi = sky.hemi = new T.HemisphereLight(0xffffff, 0x444444, 1); gfx.scene.add(hemi);
    const q = new URLSearchParams(location.search).get('hour'); sky.set(q != null && LS.TEST ? parseFloat(q) : LS.save.hour);
    LS.on('quality', () => aim());
  },
  reset() { sky.set(LS.save.hour); },
  step(dt) {
    sky.hour = (sky.hour + dt * 24 / LS.TUNING.day.length * (1 + 1.2 * sky.night)) % 24; if (sky.hour < dt) LS.save.days = (LS.save.days || 0) + 1;
    LS.save.hour = sky.hour; sky.cover = 0.5 + 0.25 * Math.sin(sky.hour * 0.55 + (LS.save.days || 0) * 1.9) + 0.1 * Math.sin(sky.hour * 1.7 + 1);
  },
  frame(dt) {
    const was = sky.byDay; place(sky.hour); light(); if (was !== sky.byDay) shadowsNow(); else shadowsStep(dt);
    U.uClP.value.x = (LS.time.t * sky.wind[0] / 9000) % 1; U.uClP.value.y = (LS.time.t * sky.wind[1] / 9000) % 1;
    aim(); dome.matrix.makeScale(1, 1, 1); dome.matrixWorld.copy(dome.matrix);
  }
});
})();
