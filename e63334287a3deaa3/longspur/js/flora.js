/*
 * Longspur: what covers the ground. Grass, weeds, sagebrush, reeds, flowers and dry scrub, as painted cards (two crossed
 * quads each) that are never stored per place: each layer is ONE mesh of tufts scattered over a square, and the vertex
 * shader slides every tuft by whole squares so the square always sits round the camera. A tuft therefore keeps its spot
 * in the world as you move, and what it is allowed to be there (its height from the height picture, whether anything
 * grows, wet bank, trail, kind of country) is read on the graphics card from terrain.js' pictures.
 *
 *   near layer: a 60 m square, small tufts, fading out by 30 m      far layer: a 250 m square of bigger clumps and brush
 *
 * Trees, cactus and boulders (things you can walk into) are in trees.js.
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, MK = LS.MK, gfx = LS.gfx, U = LS.U, land = LS.land;
const flora = LS.flora = {};
const lin = (hex) => { const c = MK.rgb(hex); return 'vec3(' + c[0].toFixed(4) + ',' + c[1].toFixed(4) + ',' + c[2].toFixed(4) + ')'; };

// ---------- the painted cards: 8 pictures, 256 px each, on one sheet ----------
function sheet() {
  return gfx.pic(1024, 512, (g) => {
    const r = LS.rand(4242), R = (a, b) => a + (b - a) * r();
    const cell = (k, f) => { g.save(); g.translate((k % 4) * 256, (k >> 2) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); f(); g.restore(); };
    const grey = (v, y) => 'rgb(' + Math.round(v) + ',' + Math.round(v * (y || 0.98)) + ',' + Math.round(v * 0.9) + ')';
    const blade = (x, y, len, lean, w, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w / 2 + lean * 0.2, y - len * 0.6, x + lean, y - len); g.quadraticCurveTo(x + w / 2 + lean * 0.35, y - len * 0.55, x + w / 2, y); g.fill(); };
    const tuft = (n, spread, lo, hi, lean, w0, w1) => { for (let i = 0; i < n; i++) { const t = i / n, x = 128 + R(-spread, spread) * (0.35 + 0.65 * r()), v = 120 + 120 * t + R(-22, 22), warm = R(0.9, 1.0); blade(x, 258, R(lo, hi) * (0.6 + 0.4 * t), R(-lean, lean) * (0.3 + 0.7 * r()), R(w0, w1), 'rgb(' + Math.round(v) + ',' + Math.round(v * warm) + ',' + Math.round(v * R(0.72, 0.9)) + ')'); } };
    cell(0, () => tuft(260, 104, 110, 244, 80, 1.8, 3.6));
    cell(1, () => tuft(340, 118, 50, 150, 66, 1.8, 3.8));
    cell(2, () => { tuft(170, 104, 60, 150, 60, 1.8, 3.4); for (let i = 0; i < 30; i++) { const x = 128 + R(-92, 92), len = R(150, 240), lean = R(-46, 46), v = R(200, 250); blade(x, 258, len, lean, R(1.6, 2.6), grey(v, 0.95)); g.fillStyle = grey(v + 5, 0.92); for (let q = 0; q < 6; q++) { g.beginPath(); g.ellipse(x + lean * (1 - q * 0.02) + R(-3, 3), 258 - len + 4 + q * 5, 2.2, 4.4, R(-0.6, 0.6), 0, 7); g.fill(); } } });
    cell(3, () => { for (let i = 0; i < 420; i++) { const a = R(-1.35, 1.35), d = Math.sqrt(r()) * 112, x = 128 + Math.sin(a) * d * 1.02, y = 246 - Math.cos(a) * d * 0.98 - 4, v = 110 + 130 * (d / 112) * (0.6 + 0.4 * r()); g.strokeStyle = grey(v, 1.0); g.lineWidth = R(3, 5.5); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * R(6, 15) + R(-4, 4), y - Math.cos(a) * R(6, 15) - R(0, 5)); g.stroke(); }
      g.strokeStyle = 'rgb(96,84,70)'; g.lineWidth = 5; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(128 + R(-10, 10), 258); g.lineTo(128 + R(-45, 45), 200 + R(-10, 10)); g.stroke(); } });
    cell(4, () => { for (let i = 0; i < 34; i++) { const x = 128 + R(-62, 62), len = R(170, 246), lean = R(-22, 22), v = R(170, 250); blade(x, 258, len, lean, R(5, 8), grey(v)); if (r() < 0.3) { g.fillStyle = 'rgb(92,66,44)'; g.beginPath(); g.ellipse(x + lean * 0.9, 258 - len + 26, 6, 22, lean * 0.004, 0, 7); g.fill(); } } });
    cell(5, () => { const pal = ['#f0c53a', '#f4dd72', '#d9d3ee', '#b08ad0', '#f6f1e4', '#e9a23b']; for (let i = 0; i < 22; i++) { const x = 128 + R(-92, 92), len = R(60, 200), lean = R(-30, 30); blade(x, 258, len, lean, 3.4, 'rgb(' + Math.round(R(96, 122)) + ',' + Math.round(R(118, 140)) + ',70)'); const c = pal[(r() * pal.length) | 0], n = 5 + ((r() * 3) | 0), rad = R(7, 11); g.fillStyle = c; for (let p = 0; p < n; p++) { const a = p / n * 6.283; g.beginPath(); g.ellipse(x + lean + Math.cos(a) * rad * 0.7, 258 - len + Math.sin(a) * rad * 0.7, rad * 0.6, rad * 0.36, a, 0, 7); g.fill(); } g.fillStyle = '#7a5a20'; g.beginPath(); g.arc(x + lean, 258 - len, rad * 0.32, 0, 7); g.fill(); }
      for (let i = 0; i < 40; i++) blade(128 + R(-95, 95), 258, R(40, 110), R(-40, 40), R(4, 7), 'rgb(' + Math.round(R(120, 150)) + ',' + Math.round(R(132, 160)) + ',84)'); });
    cell(6, () => { const twig = (x, y, a, len, w, d) => { const x2 = x + Math.sin(a) * len, y2 = y - Math.cos(a) * len; g.strokeStyle = 'rgb(' + Math.round(R(118, 150)) + ',' + Math.round(R(100, 126)) + ',' + Math.round(R(82, 100)) + ')'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (d > 0) { const n = 2 + ((r() * 2) | 0); for (let i = 0; i < n; i++) twig(x + (x2 - x) * R(0.45, 1), y + (y2 - y) * R(0.45, 1), a + R(-0.9, 0.9), len * R(0.5, 0.75), Math.max(1.6, w * 0.62), d - 1); } }; for (let i = 0; i < 7; i++) twig(128 + R(-22, 22), 258, R(-0.8, 0.8), R(60, 95), 5, 3); });
    cell(7, () => { const pad = (x, y, a, s, d) => { g.save(); g.translate(x, y); g.rotate(a); const v = R(0.82, 1.12); g.fillStyle = 'rgb(' + Math.round(104 * v) + ',' + Math.round(132 * v) + ',' + Math.round(84 * v) + ')'; g.beginPath(); g.ellipse(0, -s, s * 0.68, s, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(40,60,34,0.32)'; g.beginPath(); g.ellipse(s * 0.14, -s * 0.9, s * 0.5, s * 0.84, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(236,230,190,0.8)'; for (let i = 0; i < 9; i++) g.fillRect(R(-s * 0.45, s * 0.45), -s + R(-s * 0.7, s * 0.7), 2, 2); if (d > 0) { const n = 1 + ((r() * 2.2) | 0); for (let i = 0; i < n; i++) pad(R(-s * 0.3, s * 0.3), -s * 1.75, R(-0.9, 0.9), s * R(0.66, 0.86), d - 1); } else if (r() < 0.4) { g.fillStyle = '#b13a4c'; g.beginPath(); g.ellipse(0, -s * 2.05, s * 0.2, s * 0.3, 0, 0, 7); g.fill(); } g.restore(); }; for (let i = 0; i < 4; i++) pad(128 + (i - 1.5) * 42 + R(-8, 8), 258, R(-0.5, 0.5), R(30, 40), 2); });
  });
}

// ---------- one layer ----------
// kinds: [kind, share, width m, height m]
const NEAR = [[0, 0.34, 1.0, 0.56], [1, 0.36, 1.1, 0.36], [2, 0.1, 1.0, 0.8], [3, 0.03, 0.9, 0.62], [4, 0.07, 1.0, 1.4], [5, 0.04, 0.8, 0.44], [6, 0.035, 0.8, 0.6], [7, 0.025, 0.7, 0.5]];
const FAR = [[0, 0.3, 2.4, 0.74], [1, 0.26, 2.8, 0.52], [2, 0.08, 2.2, 0.95], [3, 0.2, 1.5, 0.95], [4, 0.06, 1.6, 1.5], [6, 0.06, 1.2, 0.85], [7, 0.04, 1.1, 0.75]];
const HEAD = `
attribute vec4 aC; uniform sampler2D tH; uniform sampler2D tN; uniform sampler2D tM; uniform sampler2D tBio; uniform vec4 uGr; uniform float uTime; varying vec4 vGr;
const vec3 GDRY = ${lin(LS.terrain.BIOME.GRASS_DRY)}; const vec3 GGREEN = ${lin(LS.terrain.BIOME.GRASS_GREEN)}; const vec3 SAGE = ${lin('#a3a48a')}; const vec3 REED = ${lin('#83904e')}; const vec3 STRAW = ${lin('#c9b57a')};
float lsHh(ivec2 q) { return texelFetch(tH, clamp(q, ivec2(0), ivec2(2048)), 0).r; }
`;
const BODY = `
  vec2 lsC = aC.xy + floor((cameraPosition.xz - aC.xy) / uGr.x + 0.5) * uGr.x;          // this tuft's place in the world
  float lsD = distance(lsC, cameraPosition.xz), lsR = fract(aC.z * 7.31), lsR2 = fract(aC.z * 23.7), lsKind = aC.w;
  vec2 lsQ = (lsC + 2048.0) * 0.5, lsF = fract(lsQ); ivec2 lsI = ivec2(lsQ);
  float lsY = mix(mix(lsHh(lsI), lsHh(lsI + ivec2(1, 0)), lsF.x), mix(lsHh(lsI + ivec2(0, 1)), lsHh(lsI + ivec2(1, 1)), lsF.x), lsF.y);
  vec4 lsNt = textureLod(tN, (lsC + 2049.0) / 4098.0, 0.0), lsMk = textureLod(tM, (lsC + 2050.0) / 4100.0, 0.0), lsBio = textureLod(tBio, lsC / 16384.0 + 0.5, 0.0);
  vec2 lsE = lsNt.rg * 2.0 - 1.0; lsE *= abs(lsE); float lsNy = sqrt(max(1.0 - dot(lsE, lsE), 0.0));
  float veg = lsMk.r, wet = lsMk.g, ok;
  if (lsKind < 1.5) ok = step(lsR, veg * 1.55 - 0.14) * step(wet, 0.93);
  else if (lsKind < 2.5) ok = step(lsR, veg * 1.2 - 0.1) * step(wet, 0.8);
  else if (lsKind < 3.5) ok = step(lsR, 1.0 - abs(veg - 0.36) * 2.4) * step(wet, 0.3) * step(lsBio.g + lsBio.a * 0.7, 0.55);
  else if (lsKind < 4.5) ok = step(0.5, wet) * step(lsR, 0.85);
  else if (lsKind < 5.5) ok = step(lsR, (lsBio.a + lsBio.g * 0.8 + 0.12) * veg * 1.25) * step(wet, 0.8);
  else if (lsKind < 6.5) ok = step(lsR, 0.62 - veg) * step(wet, 0.3);
  else ok = step(lsR, (lsBio.b + lsBio.r * 0.5) * 0.9 - veg * 0.4) * step(wet, 0.2);
  ok *= step(lsNt.a + lsMk.b * 0.9, 0.22) * step(0.88, lsNy) * step(max(abs(lsC.x), abs(lsC.y)), 2040.0);
  float lsS = ok * (1.0 - smoothstep(uGr.z, uGr.w, lsD)) * smoothstep(uGr.y - 7.0, uGr.y, lsD) * (0.7 + 0.6 * lsR2);
  float lsA = aC.z * 6.2832, lsCa = cos(lsA), lsSa = sin(lsA);
  vec3 lsP = vec3(position.x * lsCa + position.z * lsSa, position.y, position.z * lsCa - position.x * lsSa) * lsS;
  float lsW = position.y * lsS, lsG = sin(uTime * 1.7 + lsC.x * 0.31 + lsC.y * 0.23) * 0.5 + sin(uTime * 0.63 + lsC.x * 0.047 - lsC.y * 0.061) * 0.8;
  lsP.xz += vec2(0.11, 0.05) * lsG * lsW * (lsKind > 5.5 ? 0.2 : 1.0);
  // seen from above, a card is only a line: tip the tops away from the eye as the view steepens, so a tuft stays a tuft
  lsP.xz += (lsC - cameraPosition.xz) / max(lsD, 0.5) * lsW * 0.85 * clamp((cameraPosition.y - lsY - 2.2) / (lsD + 2.0), 0.0, 1.0);
  // the ground tilts: lean the tuft with it
  vec3 lsPos = vec3(lsC.x + lsP.x, lsY + lsP.y - 0.03 - (1.0 - lsNy) * 0.5, lsC.y + lsP.z);
  vec3 lsG3 = mix(GDRY, GGREEN, clamp(wet * 1.3 + lsBio.a * 0.3 + lsBio.g * 0.35 + (lsR2 - 0.5) * 0.6 - lsBio.b * 0.4, 0.0, 1.0));
  vec3 lsT = lsKind < 1.5 ? lsG3 * (0.86 + 0.4 * lsR2) : lsKind < 2.5 ? mix(lsG3, STRAW, 0.6) : lsKind < 3.5 ? SAGE * (0.8 + 0.4 * lsR2) : lsKind < 4.5 ? REED * (0.85 + 0.3 * lsR2) : vec3(0.82 + 0.3 * lsR2);
  vGr = vec4(lsT, position.y > 0.01 ? 1.0 : 0.0);
`;
function layer(kinds, S, N, near, fadeA, fadeB, map) {
  const n = Math.max(2, Math.ceil(Math.sqrt(N))), cell = S / n, tot = n * n, r = LS.rand(S * 13 + 7);
  const pos = new Float32Array(tot * 8 * 3), uv = new Float32Array(tot * 8 * 2), ac = new Float32Array(tot * 8 * 4), idx = new Uint32Array(tot * 12);
  let sum = 0; for (const k of kinds) sum += k[1];
  for (let t = 0; t < tot; t++) { let pick = r() * sum, kd = kinds[0]; for (const k of kinds) { pick -= k[1]; if (pick <= 0) { kd = k; break; } }
    const cx = ((t % n) + r()) * cell, cz = (((t / n) | 0) + r()) * cell, seed = r(), w = kd[2] * 0.5, h = kd[3], u0 = (kd[0] % 4) / 4 + 0.004, u1 = (kd[0] % 4 + 1) / 4 - 0.004, v0 = 1 - ((kd[0] >> 2) + 1) / 2 + 0.006, v1 = 1 - (kd[0] >> 2) / 2 - 0.004;
    for (let q = 0; q < 2; q++) { const o = (t * 8 + q * 4), dx = q ? 0 : 1, dz = q ? 1 : 0, P = [[-w, 0], [w, 0], [w, h], [-w, h]];
      for (let v = 0; v < 4; v++) { const k = o + v; const ln = v > 1 ? (q ? -0.26 : 0.26) * h : 0; pos[k * 3] = P[v][0] * dx + ln * dz; pos[k * 3 + 1] = P[v][1]; pos[k * 3 + 2] = P[v][0] * dz + ln * dx; uv[k * 2] = v === 0 || v === 3 ? u0 : u1; uv[k * 2 + 1] = v < 2 ? v0 : v1; ac[k * 4] = cx; ac[k * 4 + 1] = cz; ac[k * 4 + 2] = seed; ac[k * 4 + 3] = kd[0]; }
      const i = t * 12 + q * 6; idx[i] = o; idx[i + 1] = o + 1; idx[i + 2] = o + 2; idx[i + 3] = o; idx[i + 4] = o + 2; idx[i + 5] = o + 3; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); const nr = new Float32Array(tot * 24); for (let i = 1; i < nr.length; i += 3) nr[i] = 1; g.setAttribute('normal', new T.BufferAttribute(nr, 3)); g.setAttribute('aC', new T.BufferAttribute(ac, 4)); g.setIndex(new T.BufferAttribute(idx, 1));
  const m = new T.MeshLambertMaterial({ map, alphaTest: 0.3, side: T.DoubleSide }), tx = LS.terrain.tex;
  m.onBeforeCompile = (s) => { gfx.inject(s); Object.assign(s.uniforms, { tH: { value: tx.h }, tN: { value: tx.n }, tM: { value: tx.m }, tBio: { value: tx.bio }, uGr: { value: new T.Vector4(S, near, fadeA, fadeB) } });
    s.vertexShader = HEAD + s.vertexShader.replace('#include <beginnormal_vertex>', BODY + '\n vec3 objectNormal = normalize(vec3(lsE.x, lsNy + 0.6, lsE.y));').replace('#include <begin_vertex>', 'vec3 transformed = lsPos;');
    s.fragmentShader = 'varying vec4 vGr;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= vGr.rgb * mix(0.62, 1.16, vGr.a);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); };
  m.onBeforeCompile.ls = 1; m.customProgramCacheKey = () => 'ls-grass';
  const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.renderOrder = 2; gfx.scene.add(mesh); return mesh;
}
let map = null, meshes = [];
function build() {
  for (const m of meshes) { gfx.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } meshes = [];
  const k = gfx.Q.grass; if (!map) map = sheet();
  meshes.push(layer(NEAR, 60, 21000 * k, -100, 21, 30, map), layer(FAR, 250, 26000 * k, 20, 92, 124, map)); flora.meshes = meshes;
}
LS.system({ name: 'flora', order: 4, init() { build(); LS.on('quality', build); } });
})();
