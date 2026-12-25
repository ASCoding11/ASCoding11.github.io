/*
 * Curb Club: light, surfaces, sky and the camera's picture. Loaded before gfx.js and rider.js; makes window.CG.
 */
(function () {
'use strict';
const T = window.THREE, MK = window.MK, CC = window.CC, PI = Math.PI, TAU = PI * 2, { clamp, lerp, smooth } = MK;
const CG = window.CG = {};
const INKS = CG.INKS = {
  school: { top: '#ff7a4d', mid: '#ffb457', low: '#ffe3a1', fog: '#ffcf8c', sun: '#fff0c4', shade: '#6d4a9c', line: '#2b1a45', dir: [-0.62, 0.52, -0.58], disc: '#fff3cf', near: 45, far: 170, back: 'town' },
  plaza: { top: '#2b2a78', mid: '#b0479c', low: '#ff8f7a', fog: '#c8608f', sun: '#ffd9b8', shade: '#3b3a93', line: '#16123d', dir: [0.66, 0.5, 0.42], disc: '#ffd27a', near: 50, far: 170, back: 'city' },
  bay: { top: '#2f5d62', mid: '#3f7f7d', low: '#7fb8a4', fog: '#4d8580', sun: '#fff1c2', shade: '#24535f', line: '#0f2a33', dir: [0.36, 0.86, -0.3], disc: null, near: 40, far: 150, back: null },
  park: { top: '#1f9ad6', mid: '#6fcbe8', low: '#e8f6e2', fog: '#c4e8e6', sun: '#fffbe0', shade: '#3f6fb8', line: '#14305c', dir: [-0.5, 0.7, 0.46], disc: '#fffdf0', near: 60, far: 210, back: 'bay' }
};
INKS.lesson = Object.assign({}, INKS.park, { back: 'town' });

// ---------- the ink: lit colour is replaced with paper or shade, with printed dots in between ----------
const U = CG.U = { shade: { value: new T.Color(1, 1, 1) }, sun: { value: new T.Color(1, 1, 1) }, dots: { value: 1 }, time: { value: 0 } };
function ink(m, o) {
  o = o || {}; m.onBeforeCompile = (s) => {
    s.uniforms.uShade = U.shade; s.uniforms.uSun = U.sun; s.uniforms.uDots = o.nodots ? { value: 0 } : U.dots; s.uniforms.uTime = U.time;
    s.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wpq = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n wpq = instanceMatrix * wpq;\n#endif\n vWP = (modelMatrix * wpq).xyz; vWN = mat3(modelMatrix) * objectNormal;');
    s.fragmentShader = 'uniform vec3 uShade, uSun; uniform float uDots, uTime; varying vec3 vWP; varying vec3 vWN;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `${o.near ? 'if (length(fract(gl_FragCoord.xy / 7.0) - 0.5) < smoothstep(2.5, 1.3, distance(vWP, cameraPosition)) * 0.75) discard;' : ''}
      vec3 alb = diffuseColor.rgb; float lum = dot(reflectedLight.directDiffuse, vec3(0.3333)) / max(0.004, dot(alb, vec3(0.3333)));
      vec3 an = abs(vWN); vec2 q = an.y > 0.6 ? vWP.xz : an.x > an.z ? vWP.zy : vWP.xy; q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * q * ${(o.pitch || 7.5).toFixed(1)};
      float fw = max(fwidth(q.x), fwidth(q.y)), dotf = uDots * (1.0 - smoothstep(0.22, 0.55, fw)); ${o.calm ? 'dotf *= 1.0 - 0.9 * smoothstep(0.8, 0.95, vWN.y);' : ''} vec2 c = fract(q) - 0.5; float d = 1.0 - length(c) * 1.6;
      float lit = smoothstep(0.34, 0.52, lum); lit = mix(lit, smoothstep(-0.12, 0.12, lum * 1.55 - d - 0.08), dotf * 0.85 * (1.0 - smoothstep(0.62, 0.9, lum)));
      ${o.min ? 'lit = max(lit, ' + o.min.toFixed(2) + ');' : ''}
      outgoingLight = alb * mix(uShade * (0.86 + 0.2 * clamp(vWN.y, 0.0, 1.0)), uSun, lit) + totalEmissiveRadiance;
      #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'ink' + JSON.stringify(o); return m;
}
CG.ink = ink;

// ---------- printed surfaces, painted once on small canvases ----------
const texCache = {};
function paint(name, size, fn, rep, alpha) {
  if (texCache[name]) return texCache[name]; const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), r = CC.rng(name.length * 7919 + name.charCodeAt(0) * 31); fn(g, size, r);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 8; const k = 1 / (rep || 4); t.repeat.set(k, k); return (texCache[name] = t);
}
const fill = (g, s, c) => { g.fillStyle = c; g.fillRect(0, 0, s, s); };
const speck = (g, s, r, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.globalAlpha = 0.25 + r() * 0.5; const q = a + r() * (b - a); g.fillRect(r() * s, r() * s, q, q); } g.globalAlpha = 1; };
const scuffs = (g, s, r, n, col) => { g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < n; i++) { g.globalAlpha = 0.12 + r() * 0.2; g.lineWidth = 1 + r() * 3; const x = r() * s, y = r() * s, a = r() * 6.3, l = 20 + r() * s * 0.25; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + r() * 14, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } g.globalAlpha = 1; };
const slab = (base, line, n, dirt) => (g, s, r) => { const q = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = base[(r() * base.length) | 0]; g.fillRect(i * q, j * q, q, q); } speck(g, s, r, 170, [dirt, '#ffffff'], 1, 3); scuffs(g, s, r, 14, dirt); g.strokeStyle = line; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * q, 0); g.lineTo(i * q, s); g.moveTo(0, i * q); g.lineTo(s, i * q); g.stroke(); } };
const bricks = (a, line, rows) => (g, s, r) => { fill(g, s, line); const h = s / rows, w = h * 2.4, n = Math.round(s / w), W = s / n; for (let j = 0; j < rows; j++) for (let i = -1; i <= n; i++) { g.fillStyle = a[(r() * a.length) | 0]; g.fillRect(i * W + (j % 2 ? W / 2 : 0) + 2, j * h + 2, W - 4, h - 4); } };
const planks = (cols, line, n, screws) => (g, s, r) => { const h = s / n; for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.fillRect(0, i * h, s, h); g.strokeStyle = line; g.globalAlpha = 0.16; g.lineWidth = 1.5; for (let k = 0; k < 9; k++) { const y = i * h + r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + r() * 9 - 4, s * 0.6, y + r() * 9 - 4, s, y); g.stroke(); } g.globalAlpha = 1; } g.strokeStyle = line; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(0, i * h); g.lineTo(s, i * h); g.stroke(); } if (screws) { g.beginPath(); g.moveTo(1, 0); g.lineTo(1, s); g.stroke(); g.fillStyle = line; for (let i = 0; i < n; i++) for (let x = 0; x < 6; x++) for (const y of [0.08, 0.92]) g.fillRect((x + 0.5) * s / 6 - 2, (i + y) * h - 2, 4, 4); } scuffs(g, s, r, 16, '#ffffff'); };
const towers = (wall, win, lit, cols, rows, trim) => (g, s, r) => { // a whole block of flats: framed windows with blinds, curtains, plants and the odd neighbour
  fill(g, s, wall); const w = s / cols, h = s / rows, R = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); }; for (let j = 0; j < rows; j++) R(trim, 0, (j + 1) * h - h * 0.07, s, h * 0.05);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = i * w + w * 0.17, y = j * h + h * 0.15, a = w * 0.66, b = h * 0.62, on = r() < 0.36, c = on ? lit[(r() * lit.length) | 0] : win, k = r(), f = w * 0.035; R(trim, x - f, y - f, a + f * 2, b + f * 2); R(c, x, y, a, b); g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip();
    if (on && k < 0.28) { g.fillStyle = '#2b1a45'; const p = x + a * (0.3 + r() * 0.4); g.beginPath(); g.arc(p, y + b * 0.5, w * 0.075, 0, TAU); g.fill(); g.beginPath(); g.ellipse(p, y + b * 1.02, w * 0.15, b * 0.4, 0, 0, TAU); g.fill(); }
    else if (k < 0.5) { g.globalAlpha = 0.6; const n = 2 + (r() * 5 | 0); for (let q = 0; q < n; q++) R(on ? '#fff6e0' : trim, x, y + q * b * 0.115, a, b * 0.07); }
    else if (k < 0.72) { g.globalAlpha = 0.75; const q = ['#ff7a8a', '#ffd166', '#7fd0c8'][r() * 3 | 0]; R(q, x, y, a * 0.24, b); R(q, x + a * 0.76, y, a * 0.24, b); }
    else if (!on) { g.globalAlpha = 0.3; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x + a * 0.2, y + b); g.lineTo(x + a * 0.6, y); g.lineTo(x + a * 0.82, y); g.lineTo(x + a * 0.42, y + b); g.fill(); }
    g.restore(); g.globalAlpha = 1; R(trim, x + a / 2 - f / 2, y, f, b); R(trim, x, y + b * 0.36, a, f); R(trim, x - f * 2.4, y + b + f, a + f * 4.8, h * 0.035);
    if (r() < 0.24) { R('#d9604a', x + a * 0.12, y + b - h * 0.05, a * 0.76, h * 0.08); for (let q = 0; q < 6; q++) { g.fillStyle = q % 2 ? '#4fb58a' : '#ff8ab0'; g.beginPath(); g.arc(x + a * (0.18 + q * 0.128), y + b - h * 0.065, w * 0.05, 0, TAU); g.fill(); } }
  } };
const tiles = (cols, line, n) => (g, s, r) => { fill(g, s, line); const q = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.fillRect(i * q + 1.5, j * q + 1.5, q - 3, q - 3); } };
const MATS = { // name: [paint function, metres one picture covers, options]
  asphalt: [(g, s, r) => { fill(g, s, '#c9a9a0'); speck(g, s, r, 900, ['#b79a9a', '#d8bbae'], 1, 3); scuffs(g, s, r, 22, '#7d6278'); }, 9],
  conc: [slab(['#ead9c3', '#e4d2bc', '#efdfca'], '#b79f95', 2, '#a08a86'), 6], tile: [slab(['#f0d2b8', '#e9c6ac', '#f4dcc6'], '#b98f86', 4, '#b08a80'), 6], slab: [slab(['#e9dcc4', '#e2d4bb', '#f0e4ce'], '#a79c8c', 2, '#948b80'), 9],
  ply: [planks(['#f2c078', '#eeb86c', '#f6c986'], '#a4683c', 2, 1), 4.88], ply2: [planks(['#d99a58', '#d08f50'], '#8a5534', 4), 3], wood: [planks(['#f08a4b', '#e87f42', '#f59658'], '#8f4a30', 4), 1.4],
  marble: [(g, s, r) => { fill(g, s, '#fbf0e4'); scuffs(g, s, r, 40, '#c9a7a8'); }, 3], marble2: [(g, s, r) => { fill(g, s, '#e8c3c8'); scuffs(g, s, r, 34, '#a87a96'); }, 3],
  brick: [bricks(['#e2604a', '#d95642', '#ea6c52', '#cf4d40'], '#ffd9ae', 12), 2.6], bricktower: [towers('#b8485e', '#5a2a5c', ['#ffd27a', '#ffb35c'], 6, 7, '#e58a86'), 20], glass: [towers('#4a53a8', '#6f7fd0', ['#ffe39a', '#9fe0e8', '#ffc26b'], 7, 8, '#8f9ae6'), 24], glass2: [towers('#a34a8a', '#5d2f77', ['#ffe39a', '#ffa07a'], 6, 7, '#d98ac0'), 20],
  corr: [(g, s) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#5fa79a' : '#76bcab'; g.fillRect(i * s / 16, 0, s / 16, s); } g.fillStyle = '#3f7f7d'; g.fillRect(0, 0, s, 5); }, 3.2], roof: [(g, s, r) => { fill(g, s, '#a8708a'); speck(g, s, r, 700, ['#8d5a78', '#c48a9a'], 1, 4); }, 6],
  steel: [(g, s, r) => { fill(g, s, '#bfd0e8'); scuffs(g, s, r, 46, '#8398c4'); g.strokeStyle = '#6f82b4'; g.lineWidth = 3; g.strokeRect(0, 0, s, s); g.fillStyle = '#6f82b4'; for (let i = 0; i < 8; i++) for (const y of [10, s - 14]) g.fillRect((i + 0.5) * s / 8, y, 5, 5); }, 4],
  pool: [tiles(['#58c7d0', '#4bb9c6', '#66d2d8', '#3fa9bd'], '#dff5ee', 16), 3.2], poolb: [slab(['#7fd3e0', '#76cbda', '#8adbe6'], '#4a9fc0', 2, '#5aa6c4'), 7], poolc: [slab(['#ffd166', '#fbc957', '#ffd97a'], '#d99a3a', 2, '#d9a044'), 7],
  crate: [planks(['#e6a75c', '#dc9c50', '#eeb46a'], '#80502e', 6), 1.3], soil: [(g, s, r) => { fill(g, s, '#7a4a4f'); speck(g, s, r, 900, ['#5d3444', '#96605a', '#5f9a58'], 2, 6); }, 2], buspaint: [(g, s) => { fill(g, s, '#ffc531'); g.fillStyle = '#2b1a45'; g.fillRect(0, s * 0.62, s, s * 0.05); g.fillRect(0, s * 0.72, s, s * 0.03); }, 2.6],
  taxi: [(g, s) => fill(g, s, '#ffc531'), 2], stall: [(g, s) => { fill(g, s, '#e84a5f'); g.fillStyle = '#fbf0e4'; g.fillRect(0, s * 0.3, s, s * 0.34); }, 2.6], awning: [(g, s) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fbf0e4' : '#e84a5f'; g.fillRect(i * s / 4, 0, s / 4, s); } }, 2],
  metal: [(g, s) => fill(g, s, '#6a6aa0'), 1], rail: [(g, s) => fill(g, s, '#ff4f6d'), 1], edge: [(g, s) => fill(g, s, '#fff6e0'), 1], coping: [(g, s) => fill(g, s, '#fdfdf5'), 1], dark: [(g, s) => fill(g, s, '#43406a'), 1]
};
// each level prints its shared surfaces in its own colours
const TINT = { school: {}, plaza: { asphalt: '#b0a4e0', conc: '#e8c8e0', tile: '#f0c6d4', rail: '#35e0d0' }, bay: { rail: '#ffcf3f', ply: '#ffe9c0', corr: '#ffffff' }, park: { conc: '#eef4ec', asphalt: '#d8e4f0', rail: '#ff5a36' }, lesson: { conc: '#eef4ec' } };

// ---------- the stage ----------
CG.stage = function (canvas, q) {
  const low = q === 'low', R = new T.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' }); R.outputEncoding = T.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = low ? T.BasicShadowMap : T.PCFShadowMap; R.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, 0.12, 420), sun = new T.DirectionalLight(0xffffff, 1); scene.add(sun, sun.target); sun.castShadow = true; const ms = low ? 1024 : 2048; sun.shadow.mapSize.set(ms, ms); const e = low ? 26 : 34; Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 1, far: 150 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05;
  const S = { R, scene, cam, sun, low, e, ms, dir: new T.Vector3(0, 1, 0), world: null, frame: 0 };
  S.size = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 2)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const right = new T.Vector3(), up = new T.Vector3(), c = new T.Vector3();
  S.render = (focus) => {
    // the shadow map follows the skater in whole texels, so edges never crawl
    c.copy(focus || cam.position); right.set(0, 1, 0).cross(S.dir).normalize(); up.copy(S.dir).cross(right); const tx = 2 * e / ms, a = Math.round(c.dot(right) / tx) * tx, b = Math.round(c.dot(up) / tx) * tx, d = c.dot(S.dir);
    c.copy(right).multiplyScalar(a).addScaledVector(up, b).addScaledVector(S.dir, d); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(S.dir, 70); sun.target.updateMatrixWorld();
    if (!low || S.frame % 2 === 0) R.shadowMap.needsUpdate = true; S.frame++; if (S.sky) S.sky.position.copy(cam.position); R.render(scene, cam);
  };
  S.size(); return S;
};

// ---------- backdrops: painted once on a long strip and wrapped round the level ----------
function backdrop(kind, K) {
  const c = document.createElement('canvas'); c.width = 4096; c.height = 512; const g = c.getContext('2d'), r = CC.rng(77), mix = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString(), H = 512;
  const row = (col, y0, fn) => { g.fillStyle = col; fn(y0); };
  const hills = (col, y, amp, f) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= 4096; x += 8) g.lineTo(x, y - amp * (0.5 + 0.5 * Math.sin(x / 4096 * TAU * f)) - amp * 0.45 * Math.sin(x / 4096 * TAU * (f * 2 + 1) + 1)); g.lineTo(4096, H); g.fill(); };
  const blocks = (col, win, y, wmin, wmax, hmin, hmax, lit) => { let x = 0; while (x < 4096) { const w = wmin + r() * (wmax - wmin), h = hmin + r() * (hmax - hmin); g.fillStyle = col; g.fillRect(x, y - h, w, H); if (r() < 0.4) g.fillRect(x + w * 0.4, y - h - 24, w * 0.12, 24); if (win) { g.fillStyle = win; for (let i = x + 8; i < x + w - 10; i += 14) for (let j = y - h + 12; j < y; j += 18) if (r() < lit) g.fillRect(i, j, 6, 9); } x += w + (r() < 0.3 ? 6 : 0); } };
  if (kind === 'town') { hills(mix(K.low, K.shade, 0.28), 400, 90, 3); hills(mix(K.low, K.shade, 0.45), 440, 60, 5); g.fillStyle = mix(K.mid, K.shade, 0.72); let x = 0; while (x < 4096) { const w = 90 + r() * 80, h = 40 + r() * 26; g.fillRect(x, H - h - 20, w, H); g.beginPath(); g.moveTo(x - 8, H - h - 20); g.lineTo(x + w / 2, H - h - 62); g.lineTo(x + w + 8, H - h - 20); g.fill(); if (r() < 0.6) { g.beginPath(); g.arc(x + w + 24, H - 58, 30, 0, TAU); g.fill(); } x += w + 26 + r() * 46; } }
  if (kind === 'city') { blocks(mix(K.low, K.shade, 0.42), null, 470, 50, 120, 60, 260, 0); blocks(mix(K.mid, K.shade, 0.7), '#ffd27a', 500, 70, 150, 40, 190, 0.35); }
  if (kind === 'bay') { hills(mix(K.low, K.shade, 0.35), 392, 60, 4); g.fillStyle = mix(K.mid, K.shade, 0.3); g.fillRect(0, 400, 4096, H); g.fillStyle = '#ffffff'; g.globalAlpha = 0.45; for (let i = 0; i < 260; i++) g.fillRect(r() * 4096, 410 + r() * 96, 14 + r() * 60, 2); g.globalAlpha = 1; g.strokeStyle = '#ff5a36'; g.fillStyle = '#ff5a36'; for (const bx of [500, 2500]) { g.fillRect(bx, 386, 900, 9); for (const t of [210, 690]) g.fillRect(bx + t - 8, 250, 16, 160); g.lineWidth = 4; g.beginPath(); g.moveTo(bx, 384); g.quadraticCurveTo(bx + 120, 370, bx + 210, 254); g.quadraticCurveTo(bx + 450, 480, bx + 690, 254); g.quadraticCurveTo(bx + 780, 370, bx + 900, 384); g.stroke(); g.lineWidth = 1.5; for (let i = 0; i < 44; i++) { const x = bx + 215 + i * 11, u = (x - bx - 210) / 480, y = 254 + 113 * 4 * u * (1 - u); g.beginPath(); g.moveTo(x, y); g.lineTo(x, 386); g.stroke(); } } g.fillStyle = '#fffdf0'; for (let i = 0; i < 14; i++) { const x = r() * 4096, y = 418 + r() * 50, s = 12 + r() * 16; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - s * 2); g.lineTo(x + s, y); g.fill(); } }
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = T.RepeatWrapping; t.anisotropy = 4; const m = new T.Mesh(new T.CylinderGeometry(190, 190, 60, 48, 1, true), new T.MeshBasicMaterial({ map: t, transparent: true, side: T.BackSide, fog: false, depthWrite: false })); m.position.y = kind === 'city' ? 22 : 17; m.renderOrder = -9; return m;
}
function skyDome(K) {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color(K.top) }, b: { value: new T.Color(K.mid) }, c: { value: new T.Color(K.low) }, d: { value: new T.Vector3(...K.dir).normalize() }, s: { value: new T.Color(K.disc || K.low) }, on: { value: K.disc ? 1 : 0 } },
    vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 v; uniform vec3 a, b, c, d, s; uniform float on;
      void main(){ vec3 n = normalize(v); float h = clamp(n.y, 0.0, 1.0); vec2 q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * vec2(atan(n.z, n.x) * 34.0, asin(n.y) * 34.0); float dt = length(fract(q) - 0.5) * 1.5;
        float t = h * 2.6; vec3 col = mix(c, b, smoothstep(dt * 0.62, dt * 0.62 + 0.10, t)); col = mix(col, a, smoothstep(dt * 0.9, dt * 0.9 + 0.10, (h - 0.30) * 2.1));
        vec3 e = normalize(vec3(d.x, max(0.16, d.y * 0.36), d.z)); float k = acos(clamp(dot(n, e), -1.0, 1.0)); float ray = step(0.5, fract(atan(dot(n, vec3(0, 1, 0)) - e.y, dot(n, normalize(vec3(-e.z, 0.0, e.x)))) * 3.8197)); col = mix(col, s, on * (ray * 0.20 * smoothstep(1.15, 0.2, k) + smoothstep(0.158, 0.153, k)));
        gl_FragColor = vec4(col, 1.0); }` });
  const g = new T.Mesh(new T.SphereGeometry(300, 40, 20), m); g.renderOrder = 6; /* after everything solid, so it is only painted where it shows */ g.frustumCulled = false; return g;
}

let _pm = null; function propMat() { if (_pm) return _pm; const m = new T.MeshLambertMaterial({ vertexColors: true }); ink(m, { near: 1 }); /* rails and props right in front of the lens dissolve into dots */ const f = m.onBeforeCompile; m.onBeforeCompile = (s) => { f(s); s.vertexShader = 'attribute vec3 surf; varying float vGlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = surf.z;'); s.fragmentShader = 'varying float vGlow;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.1, vGlow);\n#include <opaque_fragment>').replace('outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.1, vGlow);\n#include <opaque_fragment>', '#include <opaque_fragment>').replace('+ totalEmissiveRadiance;\n      #include', '+ totalEmissiveRadiance; outgoingLight = mix(outgoingLight, alb * 1.1, vGlow);\n      #include'); }; m.customProgramCacheKey = () => 'inkprop'; return (_pm = m); }
CG.propMat = propMat; CG.paintTex = paint; CG.MATS = MATS; CG.TINT = TINT; CG.backdrop = backdrop; CG.skyDome = skyDome;
})();
