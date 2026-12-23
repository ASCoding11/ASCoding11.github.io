/*
 * Curb Club: everything drawn in 3D. Needs three.js r187, autores.js, modelkit.js, scenery.js, core.js and levels.js.
 *
 * STYLE BRIEF
 * 1. Mood: loud, sunny, hand-printed. Every level is a gig poster: two or three inks and paper, printed slightly rough.
 * 2. Palette: INKS below, one set per level (sky, haze, sun, shade, line). Shade is always a colour, never grey or black.
 * 3. Shape language: chunky and square-cornered; people are long-limbed with big shoes.
 * 4. Light: one low sun with a hard shadow, printed as halftone dots where light turns to shade (ink() below).
 * 5. Realism: stylised. Real skatepark sizes, poster colours.
 * 6. Type: Bowlby One for shouting, Barlow Condensed for reading (index.html).
 *
 * CG.stage(canvas, quality) -> the renderer and scene;  CG.level(stage, builder) draws a level;  new CG.Rider(...) a skater.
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

// ---------- props, built from modelkit shapes into one mesh ----------
const P$ = (g, c, o) => MK.paint(g, c, o);
const bx = (w, h, d, x, y, z, c, r) => P$(MK.at(MK.box(w, h, d, r == null ? 0.03 : r, 1), x, y, z), c);
const PROPS = {
  tree: (p) => [MK.tree(Math.round(p.h * 13) + 5, { h: 8 * p.s, w: 6.4 * p.s, top: p.K.back === 'town' ? '#e0794a' : '#58b368', trunk: '#8a5a4a', lite: p.low })],
  palm: (p) => [MK.palm(Math.round(p.h * 7) + 3, { h: 6.6, top: '#4fb58a', trunk: '#a8745c', lite: p.low })],
  bush: (p) => [MK.bush(Math.round(p.h * 7) + 40, { w: 1.9, h: 0.9, top: '#5fa862', flowers: '#ffd9e8' })],
  lamp: (p) => { const c = p.neon ? '#7a6fd0' : '#5b4a80'; return [bx(0.34, 0.3, 0.34, 0, 0.15, 0, c), P$(MK.tube([[0, 0.2, 0], [0, 5.2, 0], [0, 5.9, 0.35], [0, 6.05, 1.3]], 0.07, 7), c), bx(0.42, 0.14, 0.8, 0, 6.0, 1.5, c), P$(MK.at(MK.box(0.34, 0.05, 0.68, 0.02, 1), 0, 5.92, 1.5), '#fff3c0', { e: 1 })]; },
  hoop: () => [P$(MK.tube([[0, 0, -0.5], [0, 2.9, -0.5], [0, 3.3, 0.2]], 0.09, 8), '#5b4a80'), bx(1.8, 1.1, 0.06, 0, 3.35, 0.32, '#fff6e0'), bx(0.6, 0.45, 0.02, 0, 3.2, 0.36, '#e84a5f', 0.01), P$(MK.at(new T.TorusGeometry(0.24, 0.025, 6, 16), 0, 3.02, 0.64, PI / 2), '#ff7a3d')],
  flag: () => [P$(MK.tube([[0, 0, 0], [0, 8.4, 0]], 0.05, 7), '#fff6e0'), P$(MK.at(MK.ball(0.12), 0, 8.45, 0), '#ffc531'), bx(1.8, 1.1, 0.03, 0.95, 7.7, 0, '#e84a5f', 0.01), bx(0.6, 0.6, 0.04, 0.95, 7.7, 0, '#fff6e0', 0.01)],
  school: () => { const L = []; for (let i = -7; i <= 7; i++) { if (Math.abs(i) < 1) continue; for (const y of [1.9, 5.6]) { const x = i * 3.9, lit = (i * 7 + y | 0) % 3 === 0; L.push(bx(2.5, 2.2, 0.12, x, y + 0.6, 0.06, '#fff6e0', 0.02)); for (const k of [-0.6, 0.6]) L.push(P$(MK.at(MK.box(1.06, 1.9, 0.05, 0.01, 1), x + k, y + 0.6, 0.14), lit ? '#ffe08a' : '#7a5aa8', { e: lit ? 0.5 : 0 })); L.push(bx(2.8, 0.18, 0.4, x, y - 0.6, 0.12, '#ffd9ae')); } }
    L.push(bx(6.4, 0.5, 2.6, 0, 3.7, 1.2, '#ffd9ae'), bx(0.4, 3.6, 0.4, -2.7, 1.8, 2.2, '#fff6e0'), bx(0.4, 3.6, 0.4, 2.7, 1.8, 2.2, '#fff6e0')); for (const k of [-1.05, 1.05]) L.push(bx(1.9, 3, 0.1, k, 1.5, 0.06, '#e84a5f'), P$(MK.at(MK.box(1.2, 1.2, 0.05, 0.01, 1), k, 2.1, 0.12), '#ffe08a', { e: 0.4 })); L.push(P$(MK.at(new T.CylinderGeometry(1.1, 1.1, 0.2, 24), 0, 6.6, 0.1, PI / 2), '#fff6e0'), bx(0.09, 0.7, 0.08, 0, 6.9, 0.24, '#2b1a45', 0.01), bx(0.5, 0.09, 0.08, 0.22, 6.6, 0.24, '#2b1a45', 0.01), bx(62, 0.5, 0.5, 0, 9.9, 0.1, '#ffd9ae')); return L; },
  bus: () => { const L = [bx(2.5, 0.3, 8.4, 0, 0.45, 0, '#2b1a45')]; for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) L.push(bx(0.04, 0.62, 1.0, s * 1.26, 1.78, -3.2 + i * 1.22, i === 2 ? '#ffe9b0' : '#6b5aa8', 0.01)); for (const z of [-2.7, 2.6]) L.push(P$(MK.at(new T.CylinderGeometry(0.48, 0.48, 0.3, 18), s * 1.18, 0.48, z, 0, 0, PI / 2), '#2b1a45'), P$(MK.at(new T.CylinderGeometry(0.22, 0.22, 0.34, 12), s * 1.18, 0.48, z, 0, 0, PI / 2), '#fff6e0')); } for (const z of [-4.22, 4.22]) L.push(bx(2.1, 0.8, 0.04, 0, 1.72, z, '#6b5aa8', 0.01), bx(0.3, 0.2, 0.05, -0.9, 0.9, z, '#e84a5f', 0.01), bx(0.3, 0.2, 0.05, 0.9, 0.9, z, '#e84a5f', 0.01)); return L; },
  taxi: () => { const L = [MK.at(P$(MK.box(1.6, 0.06, 2.0, 0.02, 1), '#ffc531'), 0, 1.26, -0.2), bx(0.7, 0.18, 0.28, 0, 1.38, -0.2, '#fff6e0')]; for (const s of [-1, 1]) { for (let k = 0; k < 9; k++) L.push(bx(0.02, 0.1, 0.2, s * 0.96, 0.66 + (k % 2) * 0.1, -1 + k * 0.24, '#2b1a45', 0.005)); L.push(bx(0.03, 0.34, 1.7, s * 0.955, 1.0, -0.1, '#5d4aa0', 0.01)); for (const z of [-1.45, 1.45]) L.push(P$(MK.at(new T.CylinderGeometry(0.34, 0.34, 0.24, 16), s * 0.9, 0.34, z, 0, 0, PI / 2), '#2b1a45'), P$(MK.at(new T.CylinderGeometry(0.17, 0.17, 0.27, 10), s * 0.9, 0.34, z, 0, 0, PI / 2), '#fff6e0')); L.push(P$(MK.at(MK.box(0.36, 0.16, 0.04, 0.01, 1), s * 0.62, 0.78, 2.31), '#fff3c0', { e: 1 }), P$(MK.at(MK.box(0.36, 0.16, 0.04, 0.01, 1), s * 0.62, 0.78, -2.31), '#ff4f6d', { e: 0.8 })); } return L; },
  sculpture: () => { const L = [], c = ['#ff4f6d', '#ffc531', '#35e0d0']; for (let i = 0; i < 3; i++) L.push(P$(MK.at(new T.TorusGeometry(1.15 - i * 0.12, 0.17, 10, 34), 0, 3.6 + i * 1.5, 0, 0.35 * i, i * 1.1, 0), c[i])); L.push(P$(MK.tube([[0, 2.4, 0], [0, 7.6, 0]], 0.09, 8), '#fff6e0')); return L; },
  forklift: () => { const L = [bx(1.3, 0.6, 1.9, 0, 0.65, -0.2, '#ffb02e', 0.08), bx(1.1, 0.5, 0.6, 0, 1.15, -0.85, '#43406a'), bx(0.6, 0.12, 0.6, 0, 1.0, -0.1, '#43406a')]; for (const s of [-1, 1]) { L.push(P$(MK.tube([[s * 0.55, 0.9, 0.6], [s * 0.55, 2.2, 0.35], [s * 0.55, 2.2, -0.7], [s * 0.55, 1.2, -0.9]], 0.045, 6), '#43406a'), bx(0.1, 2.7, 0.1, s * 0.4, 1.4, 0.98, '#43406a'), bx(0.16, 0.06, 1.2, s * 0.32, 0.12, 1.6, '#c8d0e0', 0.01)); for (const z of [-0.8, 0.55]) L.push(P$(MK.at(new T.CylinderGeometry(0.3, 0.3, 0.24, 14), s * 0.66, 0.3, z, 0, 0, PI / 2), '#23303f')); } return L; },
  crates: () => { const L = []; for (const [x, y, z, s, a] of [[1.2, 2.6, -3, 1.2, 0.2], [2.0, 2.6, 0.2, 1, -0.3]]) L.push(MK.at(P$(MK.box(s, s, s, 0.03, 1), '#eeb46a'), x, y + s / 2, z, 0, a)); return L; },
  shelves: () => { const L = [], cs = ['#ff7a4d', '#ffcf3f', '#7fd0c0', '#eeb46a', '#e84a5f']; let k = 0; for (const z of [-25.4]) for (let i = 0; i < 4; i++) { const x = 19 + i * 4.6; for (const y of [0.1, 2.4, 4.7, 7.0]) { L.push(bx(4.4, 0.12, 1.3, x, y, z, '#2e6f8f')); for (let j = 0; j < 3; j++) if ((k++ * 7) % 5) L.push(bx(1.1, 1 + (k % 3) * 0.3, 1.0, x - 1.4 + j * 1.4, y + 0.6 + (k % 3) * 0.15, z, cs[k % 5])); } for (const s of [-1, 1]) L.push(bx(0.12, 8.6, 1.3, x + s * 2.2, 4.3, z, '#ffb02e')); } return L; },
  trusses: () => { const L = []; for (let x = -32; x <= 32; x += 16) { L.push(bx(0.24, 0.24, 52, x, 11.8, 0, '#2e6f6f'), bx(0.18, 0.18, 52, x, 10.4, 0, '#2e6f6f')); for (let z = -24; z < 24; z += 4) L.push(P$(MK.tube([[x, 10.4, z], [x, 11.8, z + 2], [x, 10.4, z + 4]], 0.07, 4, { sub: 1 }), '#2e6f6f')); } for (const x of [-24, -8, 8, 24]) for (const z of [-12, 12]) L.push(P$(MK.tube([[x, 12.5, z], [x, 9.7, z]], 0.03, 4), '#0f2a33'), P$(MK.at(MK.turn([[0.12, 0.5], [0.3, 0.42], [0.85, 0]], 16), x, 9.2, z), '#ff7a4d'), P$(MK.at(new T.CylinderGeometry(0.55, 0.55, 0.08, 14), x, 9.22, z), '#fff6cf', { e: 1 })); return L; },
  cables: () => [P$(MK.tube([[-19, 4.3, 3], [-14, 11.6, 2]], 0.025, 4), '#0f2a33'), P$(MK.tube([[-8, 4.3, 0], [-8, 11.8, 0]], 0.025, 4), '#0f2a33'), P$(MK.tube([[8, 4.3, 0], [8, 11.8, 0]], 0.025, 4), '#0f2a33'), P$(MK.tube([[17.9, 3.4, 0], [17.9, 11.8, 0]], 0.025, 4), '#0f2a33')],
  kiosk: () => [bx(5.6, 0.25, 4.6, 0, 3.0, 0, '#ff5a36'), bx(3.2, 1.0, 0.1, 0, 1.7, 2.05, '#14305c'), bx(3.6, 0.14, 0.7, 0, 1.15, 2.3, '#fffbe0')], houses: () => [], skyline: () => [], bay: () => [], banner: () => []
};
const toMesh = (geo, mat) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; };
CG.ringMat = null;

// ---------- a level ----------
CG.level = function (S, B) {
  if (S.world) { S.scene.remove(S.world); S.world.traverse((o) => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); }); }
  const K = INKS[B.id], G = S.world = new T.Group(), tint = TINT[B.id] || {}; S.K = K; S.scene.add(G); S.dir.set(...K.dir).normalize(); S.scene.fog = new T.Fog(K.fog, K.near, K.far); S.scene.background = new T.Color(K.fog);
  U.shade.value.set(K.shade).lerp(new T.Color('#ffffff'), 0.14); U.sun.value.set(K.sun).multiplyScalar(1.06); U.dots.value = B.indoor ? 0.15 : 1; // dots on every ramp side were too busy indoors
  if (S.sky) S.scene.remove(S.sky); S.sky = null; if (K.disc) { S.sky = skyDome(K); S.scene.add(S.sky); } if (K.back) G.add(backdrop(K.back, K));
  const edges = [];
  for (const name in B.mesh) {
    const d = B.mesh[name], g = new T.BufferGeometry(), F = (a, k) => new T.BufferAttribute(new Float32Array(a), k); g.setAttribute('position', F(d.p, 3)); g.setAttribute('normal', F(d.n, 3)); g.setAttribute('uv', F(d.u, 2)); g.setAttribute('color', F(d.c, 3));
    if (name === 'mesh') { const t = paint('mesh', 64, (q) => { q.strokeStyle = '#ffffff'; q.lineWidth = 5; q.beginPath(); q.moveTo(0, 0); q.lineTo(64, 64); q.moveTo(64, 0); q.lineTo(0, 64); q.stroke(); }, 0.34); const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, color: K.line, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false })); m.renderOrder = 2; G.add(m); continue; }
    const M = MATS[name] || MATS.conc, tx = paint(name, !S.low && /^(glass2?|bricktower)$/.test(name) ? 1024 : 512, M[0], M[1]), m = ink(new T.MeshLambertMaterial({ map: tx, vertexColors: true, color: tint[name] || '#ffffff', side: name === 'edge' ? T.DoubleSide : T.FrontSide }), { calm: 1 }) /* flat ground prints solid, so ramps, rails and shadows stand out */; G.add(toMesh(g, m));
    if (!['rail', 'edge', 'coping', 'metal'].includes(name)) edges.push(g);
  }
  // ink lines round every hard edge
  if (!S.low) { const L = []; for (const g of edges) { const e = new T.EdgesGeometry(g, 32); L.push(...e.attributes.position.array); e.dispose(); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(L), 3)); G.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: K.line, transparent: true, opacity: 0.55 }))); }
  const L = []; for (const p of B.props) { const f = PROPS[p.t]; if (!f) continue; const l = f(Object.assign({ K, low: S.low, s: 1 }, p)); if (!l.length) continue; const g = MK.join(l); MK.at(g, p.x, p.y, p.z, 0, p.t === 'tree' || p.t === 'palm' || p.t === 'bush' ? 0 : p.h); L.push(g); }
  if (L.length) G.add(toMesh(MK.join(L), propMat()));
  if (B.w.court) { // painted court lines
    const pts = (cx, cz) => { const o = [], arc = []; for (let i = 0; i <= 24; i++) { const a = PI + i / 24 * PI; arc.push([cx + Math.cos(a) * 5, cz + 4.6 + Math.sin(a) * 5]); } o.push(arc, [[cx - 1.8, cz + 5.6], [cx - 1.8, cz + 1], [cx + 1.8, cz + 1], [cx + 1.8, cz + 5.6]]); return o; }, V = [];
    for (const [x, z] of B.w.court) for (const l of pts(x, z)) for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i], l[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], q = Math.hypot(dx, dz) || 1, nx = -dz / q * 0.06, nz = dx / q * 0.06, y = 0.012; V.push(a[0] + nx, y, a[1] + nz, b[0] + nx, y, b[1] + nz, b[0] - nx, y, b[1] - nz, a[0] + nx, y, a[1] + nz, b[0] - nx, y, b[1] - nz, a[0] - nx, y, a[1] - nz); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(V), 3)); g.computeVertexNormals(); const m = new T.Mesh(g, ink(new T.MeshLambertMaterial({ color: '#fff6e0', side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))); m.receiveShadow = true; G.add(m);
  }
  if (B.indoor) { const m = new T.Mesh(new T.PlaneGeometry(82, 54), new T.MeshBasicMaterial({ color: '#2a5558' })); m.rotation.x = PI / 2; m.position.y = 13; G.add(m); const v = document.createElement('canvas'); v.width = 64; v.height = 128; const g = v.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,241,194,.34)'); gr.addColorStop(1, 'rgba(255,241,194,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 128); const t = new T.CanvasTexture(v), bm = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.AdditiveBlending }); if (!S.low) for (const x of [-24, -8, 8, 24]) for (const z of [-12, 12]) { const c = new T.Mesh(new T.CylinderGeometry(0.6, 3, 8.6, 16, 1, true), bm); c.position.set(x, 4.9, z); c.renderOrder = 5; G.add(c); } }
  if (CG.dress) CG.dress(S, B, K, G); // art.js: painted ground, people, things in the air
  // things to pick up
  S.picks = {}; for (const q of B.w.pick) { const m = pickMesh(q); m.position.set(q.x, q.y, q.z); G.add(m); S.picks[q.id] = m; }
  S.scene.traverse((o) => { if (o.isMesh && o.material && o.material.fog === undefined) o.material.fog = true; });
  return G;
};
let _pm = null; function propMat() { if (_pm) return _pm; const m = new T.MeshLambertMaterial({ vertexColors: true }); ink(m, { near: 1 }); /* rails and props right in front of the lens dissolve into dots */ const f = m.onBeforeCompile; m.onBeforeCompile = (s) => { f(s); s.vertexShader = 'attribute vec3 surf; varying float vGlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = surf.z;'); s.fragmentShader = 'varying float vGlow;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.1, vGlow);\n#include <opaque_fragment>').replace('outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.1, vGlow);\n#include <opaque_fragment>', '#include <opaque_fragment>').replace('+ totalEmissiveRadiance;\n      #include', '+ totalEmissiveRadiance; outgoingLight = mix(outgoingLight, alb * 1.1, vGlow);\n      #include'); }; m.customProgramCacheKey = () => 'inkprop'; return (_pm = m); }
CG.propMat = propMat;
const pickCache = {};
function pickMesh(q) {
  const key = q.kind + (q.k === 'L' ? q.i : ''); let g = pickCache[key];
  if (!g) {
    const LT = { // block letters from bars: [x, y, w, h] on a 5 x 7 grid
      B: [[0, 0, 1.2, 7], [0, 0, 4, 1.2], [0, 2.9, 4, 1.2], [0, 5.8, 4, 1.2], [3.6, 0.7, 1.3, 2.4], [3.6, 3.9, 1.3, 2.4]], O: [[0, 0.6, 1.3, 5.8], [3.7, 0.6, 1.3, 5.8], [0.6, 0, 3.8, 1.2], [0.6, 5.8, 3.8, 1.2]], A: [[0, 0, 1.3, 6.3], [3.7, 0, 1.3, 6.3], [0.6, 5.8, 3.8, 1.2], [1, 2.6, 3, 1.2]], R: [[0, 0, 1.2, 7], [0, 5.8, 4, 1.2], [0, 2.9, 4, 1.2], [3.6, 3.9, 1.3, 2.4], [2.8, 1.5, 1.4, 1.6], [3.6, 0, 1.4, 1.8]], D: [[0, 0, 1.2, 7], [0, 0, 3.8, 1.2], [0, 5.8, 3.8, 1.2], [3.7, 0.8, 1.3, 5.4]] };
    const L = [], G = '#ffc531'; if (q.k === 'L') for (const b of LT['BOARD'[q.i]]) L.push(P$(MK.at(MK.box(b[2] * 0.17, b[3] * 0.17, 0.26, 0.03, 1), (b[0] + b[2] / 2 - 2.5) * 0.17, (b[1] + b[3] / 2 - 3.5) * 0.17, 0), G, { e: 0.75 }));
    else if (q.kind === 'wheel') L.push(P$(MK.at(new T.TorusGeometry(0.4, 0.2, 12, 26), 0, 0, 0), G, { e: 0.8 }), P$(MK.at(new T.CylinderGeometry(0.2, 0.2, 0.34, 14), 0, 0, 0, PI / 2), '#fff6e0', { e: 0.5 }));
    else if (q.kind === 'page') { L.push(bx(0.72, 0.95, 0.05, 0, 0, 0, '#fffdf0', 0.01)); for (let i = 0; i < 5; i++) L.push(bx(0.5, 0.05, 0.07, 0, 0.28 - i * 0.14, 0, '#5a7ad0', 0.005)); L.push(bx(0.2, 0.16, 0.08, 0.2, 0.36, 0, '#e84a5f', 0.005)); }
    else if (q.kind === 'poster') L.push(bx(0.8, 1.1, 0.05, 0, 0, 0, '#35e0d0', 0.01), bx(0.5, 0.5, 0.07, 0, 0.14, 0, '#ff4f6d', 0.005), bx(0.6, 0.1, 0.07, 0, -0.32, 0, '#fff6e0', 0.005));
    else if (q.kind === 'tool') L.push(bx(0.95, 0.46, 0.44, 0, -0.1, 0, '#ff4f3d', 0.05), bx(0.97, 0.06, 0.46, 0, 0.02, 0, '#fff6e0', 0.01), P$(MK.tube([[-0.24, 0.12, 0], [-0.2, 0.32, 0], [0.2, 0.32, 0], [0.24, 0.12, 0]], 0.04, 6), '#23303f'));
    else { L.push(P$(MK.slab([[0, 0.7], [0.45, 0.1], [0, -0.6], [-0.45, 0.1]], 0.05, 0.01), '#ff5a8a'), bx(0.05, 1.2, 0.08, 0, 0.05, 0, '#fffdf0', 0.005), P$(MK.tube([[0, -0.6, 0], [0.12, -0.85, 0], [-0.08, -1.1, 0], [0.08, -1.35, 0]], 0.025, 5), '#ffc531')); }
    g = pickCache[key] = MK.join(L); g.keep = true;
  }
  const m = toMesh(g, propMat()); m.receiveShadow = false; m.userData.q = q; return m;
}

// ---------- boards ----------
const DECKS = CG.DECKS = [
  { id: 'plain', n: 'First Board', need: 0, a: '#ff7a4d', b: '#fff6e0', art: 'stripe' }, { id: 'bolt', n: 'Bright Bolt', need: 2, a: '#3b3a93', b: '#ffc531', art: 'bolt' }, { id: 'eye', n: 'Watchful', need: 5, a: '#35c7b8', b: '#fff6e0', art: 'eye' }, { id: 'check', n: 'Checkout', need: 8, a: '#23223a', b: '#fff6e0', art: 'check' },
  { id: 'sun', n: 'Sunny Side', need: 12, a: '#ff4f6d', b: '#ffd166', art: 'sun' }, { id: 'wave', n: 'High Tide', need: 16, a: '#1f7ad6', b: '#c4f0e6', art: 'wave' }, { id: 'cat', n: 'Alley Cat', need: 20, a: '#ffb02e', b: '#23223a', art: 'cat' }, { id: 'drip', n: 'Paint Drip', need: 25, a: '#fff6e0', b: '#e0479c', art: 'drip' }, { id: 'moss', n: 'Mossy Log', need: 30, a: '#6f9a4a', b: '#a8745c', art: 'wood' }, { id: 'gold', n: 'Golden Board', need: 40, a: '#ffc531', b: '#fff3c0', art: 'star' }];
const deckTex = {};
function drawDeck(g, w, h, d) {
  g.fillStyle = d.a; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = d.b; const cx = w / 2, cy = h / 2, A = d.art; g.lineCap = 'round';
  if (A === 'stripe') for (let i = 0; i < 3; i++) g.fillRect(w * (0.2 + i * 0.24), 0, w * 0.12, h); if (A === 'bolt') { g.beginPath(); for (const [x, y] of [[0.62, 0.1], [0.2, 0.55], [0.48, 0.55], [0.36, 0.92], [0.82, 0.42], [0.54, 0.42]]) g.lineTo(x * w, y * h); g.fill(); }
  if (A === 'eye') { g.beginPath(); g.ellipse(cx, cy, w * 0.44, h * 0.13, 0, 0, TAU); g.fill(); g.fillStyle = '#ff4f6d'; g.beginPath(); g.arc(cx, cy, w * 0.24, 0, TAU); g.fill(); g.fillStyle = '#23223a'; g.beginPath(); g.arc(cx, cy, w * 0.11, 0, TAU); g.fill(); g.strokeStyle = d.b; g.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * w * 0.6, cy + Math.sin(a) * h * 0.2); g.lineTo(cx + Math.cos(a) * w * 0.6, cy + Math.sin(a) * h * 0.34); g.stroke(); } }
  if (A === 'check') for (let i = 0; i < 4; i++) for (let j = 0; j < 16; j++) if ((i + j) % 2) g.fillRect(i * w / 4, j * h / 16, w / 4, h / 16); if (A === 'sun') { g.beginPath(); g.arc(cx, cy, w * 0.27, 0, TAU); g.fill(); g.lineWidth = 9; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * w * 0.36, cy + Math.sin(a) * w * 0.36); g.lineTo(cx + Math.cos(a) * h, cy + Math.sin(a) * h); g.stroke(); } }
  if (A === 'wave') { g.lineWidth = 9; for (let j = 0; j < 12; j++) { g.beginPath(); for (let x = 0; x <= w; x += 6) g.lineTo(x, j * h / 11 + Math.sin(x / w * TAU + j) * 9); g.stroke(); } } if (A === 'cat') { g.beginPath(); g.arc(cx, cy, w * 0.33, 0, TAU); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * w * 0.32, cy - w * 0.1); g.lineTo(cx + s * w * 0.3, cy - w * 0.55); g.lineTo(cx + s * w * 0.04, cy - w * 0.3); g.fill(); } g.fillStyle = d.a; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * w * 0.14, cy - w * 0.04, w * 0.07, w * 0.1, 0, 0, TAU); g.fill(); } }
  if (A === 'drip') { g.fillRect(0, 0, w, h * 0.4); for (let i = 0; i < 6; i++) { const l = h * (0.45 + ((i * 37) % 10) / 24); g.fillRect(i * w / 6 + 3, 0, w / 6 - 8, l); g.beginPath(); g.arc(i * w / 6 + w / 12 - 1, l, w / 12 - 4, 0, TAU); g.fill(); } } if (A === 'wood') { g.lineWidth = 5; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(cx, cy, 8 + i * 11, 20 + i * 38, 0, 0, TAU); g.stroke(); } } if (A === 'star') for (const [y, s] of [[0.22, 0.6], [0.5, 1], [0.78, 0.6]]) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - PI / 2, r = w * 0.36 * s * (i % 2 ? 0.45 : 1); g.lineTo(cx + Math.cos(a) * r, y * h + Math.sin(a) * r); } g.fill(); }
}
CG.drawDeck = drawDeck;
function deckMap(d) { if (deckTex[d.id]) return deckTex[d.id]; const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d'); drawDeck(g, 128, 512, d); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return (deckTex[d.id] = t); }
let deckGeo = null, partsGeo = null;
const BL = 0.43, BW = 0.115; // half the length and width of a deck
CG.board = function (deck, wheels) {
  if (!deckGeo) {
    const nx = 6, nz = 20, pos = [], nor = [], uv = [], ix = [], kick = (z) => { const a = Math.max(0, Math.abs(z) - 0.27); return a * a * 3.2; }, wid = (z) => { const a = Math.max(0, Math.abs(z) - (BL - BW)) / BW; return BW * Math.sqrt(Math.max(0, 1 - a * a)); };
    for (const s of [1, -1]) { const b0 = pos.length / 3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const z = (j / nz * 2 - 1) * BL * 0.9995, u = i / nx * 2 - 1, x = u * wid(z); pos.push(x, kick(z) + u * u * 0.008 + (s > 0 ? 0.008 : -0.008), z); nor.push(0, s, 0); uv.push(x / BW * 0.5 + 0.5, j / nz); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = b0 + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (s > 0) ix.push(a, c, b, b, c, d); else ix.push(a, b, c, b, d, c); } }
    deckGeo = new T.BufferGeometry(); deckGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); deckGeo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); deckGeo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); deckGeo.setIndex(ix); const half = ix.length / 2; deckGeo.addGroup(0, half, 0); deckGeo.addGroup(half, half, 1); deckGeo.keep = true;
    const L = []; for (const z of [-0.24, 0.24]) { L.push(bx(0.06, 0.04, 0.09, 0, -0.03, z, '#c8ccdc', 0.01), bx(0.2, 0.026, 0.03, 0, -0.056, z, '#c8ccdc', 0.01)); for (const x of [-0.092, 0.092]) L.push(P$(MK.at(new T.CylinderGeometry(0.032, 0.032, 0.036, 12), x, -0.058, z, 0, 0, PI / 2), '#fff6e0')); } partsGeo = MK.join(L); partsGeo.keep = true;
  }
  const g = new T.Group(), grip = ink(new T.MeshLambertMaterial({ color: '#2f2a45' }), { nodots: 1 }), art = ink(new T.MeshLambertMaterial({ map: deckMap(deck || DECKS[0]) }), { nodots: 1, min: 0.45 }), m = new T.Mesh(deckGeo, [grip, art]); m.castShadow = true; const w = new T.Mesh(partsGeo, propMat()); w.castShadow = true; g.add(m, w); g.userData.deck = m; return g; // origin: the middle of the deck; wheels touch 0.09 below it
};
const RIDE = 0.09;

// Everyone is a plain white figure for now (an owner's call, December 2026): no clothes, hair, hats or outfits, only builds.
// Turn PLAIN off to get the old clothes back; what people have earned and chosen is still saved.
CG.PLAIN = true;
// ---------- the crew: eight skaters of our own, plus two you find ----------
// stats: speed, pop, spin, bal (1 = average). sig: which set of signature tricks. goofy: right foot forward (only drawn)
CG.CREW = [
  { id: 'nia', n: 'Nia', need: 0, line: 'Learned on her cousin\'s driveway. Never goes home before the street lights.', good: 'Jumps higher, spins faster', stats: { speed: 0.97, pop: 1.1, spin: 1.14, bal: 0.98 }, sig: 0, h: 1.68, skin: '#8d5a3c', hair: { style: 'afro', color: '#33204a' }, top: { kind: 'tee', c: '#ffc531', sleeve: '#e84a5f' }, bottom: { kind: 'pants', c: '#3b3a93' }, shoes: { c: '#fff6e0', sole: '#e84a5f' }, build: { shoulder: 0.9, chest: 0.9, hip: 1.02, waist: 0.92 } },
  { id: 'dex', n: 'Dex', need: 0, line: 'Goes fast first and works out the rest later.', good: 'Rolls faster, steadier on rails', stats: { speed: 1.08, pop: 0.98, spin: 0.92, bal: 1.22 }, sig: 1, goofy: 1, h: 1.8, skin: '#e8b48c', hair: { style: 'long', color: '#d9572f' }, top: { kind: 'long', c: '#35a89a', tuck: false }, bottom: { kind: 'shorts', c: '#2f2a45', len: 0.2 }, socks: { c: '#fff6e0', h: 0.6 }, shoes: { c: '#e84a5f', sole: '#fff6e0' }, build: { leg: 0.92, arm: 0.92 }, hat: 'beanie', hatC: '#ffc531' },
  { id: 'mori', n: 'Mori', need: 3, line: 'Plans every line on graph paper, then lands it.', stats: { speed: 0.97, pop: 0.97, spin: 1, bal: 1.14 }, sig: 2, h: 1.72, skin: '#f0c49c', hair: { style: 'short', color: '#23223a' }, top: { kind: 'long', c: '#fff6e0', sleeve: '#3b3a93' }, bottom: { kind: 'pants', c: '#2f7f78' }, shoes: { c: '#23223a', sole: '#fff6e0' }, hat: 'glasses' },
  { id: 'tula', n: 'Tula', need: 6, line: 'If there is a taller ramp, that is where she is.', stats: { speed: 1, pop: 1.08, spin: 1.03, bal: 0.92 }, sig: 0, h: 1.76, skin: '#c98d62', hair: { style: 'pony', color: '#5a2a5c' }, top: { kind: 'tank', c: '#e0479c', tuck: false }, bottom: { kind: 'pants', c: '#4f8a5c' }, shoes: { c: '#ffc531', sole: '#23223a' }, build: { shoulder: 0.92, chest: 0.9, waist: 0.9, hip: 1.03 }, hat: 'helmet', hatC: '#35c7b8' },
  { id: 'bo', n: 'Bo', need: 10, line: 'Built like a wardrobe, balances like a cat.', stats: { speed: 0.95, pop: 0.98, spin: 0.92, bal: 1.24 }, sig: 3, h: 1.88, skin: '#6f4530', hair: { style: 'buzz', color: '#23223a' }, face: { beard: 0.9 }, top: { kind: 'tee', c: '#e8653a', tuck: false }, bottom: { kind: 'shorts', c: '#3f6fb8', len: 0.21 }, socks: { c: '#ffc531', h: 0.5 }, shoes: { c: '#fff6e0', sole: '#3f6fb8' }, build: { shoulder: 1.16, chest: 1.2, waist: 1.26, hip: 1.12, arm: 1.16, leg: 1.12 } },
  { id: 'pip', n: 'Pip', need: 14, line: 'Smallest in the club. Spins until the rest of us feel sick.', stats: { speed: 0.98, pop: 1.02, spin: 1.2, bal: 0.96 }, sig: 1, h: 1.5, skin: '#f2cfae', hair: { style: 'bun', color: '#e8a33a' }, top: { kind: 'long', c: '#7a6fd0' }, bottom: { kind: 'pants', c: '#23223a' }, shoes: { c: '#35c7b8', sole: '#fff6e0' }, build: { head: 1.14, shoulder: 0.9, foot: 1.08 }, hat: 'cap', hatC: '#e84a5f' },
  { id: 'sol', n: 'Sol', need: 18, line: 'Has skated every ditch between here and the coast.', stats: { speed: 1.05, pop: 1.05, spin: 1.02, bal: 1 }, sig: 2, h: 1.82, skin: '#a86c46', hair: { style: 'locs', color: '#3a2430' }, top: { kind: 'tank', c: '#fff6e0', tuck: false }, bottom: { kind: 'pants', c: '#d9572f' }, shoes: { c: '#23223a', sole: '#ffc531' }, hat: 'band', hatC: '#35c7b8' },
  { id: 'fern', n: 'Fern', need: 23, line: 'Fixes the ramps by day. Breaks them in at night.', stats: { speed: 1.02, pop: 1.03, spin: 1.05, bal: 1.08 }, sig: 3, h: 1.74, skin: '#e2a67e', hair: { style: 'side', color: '#4fb58a' }, top: { kind: 'tee', c: '#23223a', sleeve: '#23223a' }, bottom: { kind: 'pants', c: '#e0a04a' }, shoes: { c: '#e84a5f', sole: '#fff6e0' }, build: { shoulder: 0.95 } },
  { id: 'rivet', n: 'Rivet', need: 30, line: 'A vending machine with a dream and four wheels.', stats: { speed: 1.08, pop: 1.04, spin: 1, bal: 1.1 }, sig: 3, h: 1.8, skin: '#9fb4d0', hair: { style: 'bald' }, top: { kind: 'long', c: '#7f96b8', sleeve: '#9fb4d0' }, bottom: { kind: 'tights', c: '#5f7596' }, shoes: { c: '#e84a5f', sole: '#23223a' }, gloves: '#e84a5f', build: { shoulder: 1.1, waist: 0.8, foot: 1.15 }, hat: 'robot' },
  { id: 'gourd', n: 'Gourdon', need: 38, line: 'Turned up one October and nobody has asked.', stats: { speed: 1.06, pop: 1.1, spin: 1.1, bal: 1.06 }, sig: 1, h: 1.78, skin: '#6f9a4a', hair: { style: 'bald' }, top: { kind: 'long', c: '#5d3a6e' }, bottom: { kind: 'pants', c: '#23223a' }, shoes: { c: '#ffb02e', sole: '#23223a' }, gloves: '#6f9a4a', hat: 'pumpkin' }
];
// outfits: a colour swap for the shirt, trousers and shoes; earned with goals, wearable by anyone
CG.FITS = [{ id: 'own', n: 'Their own', need: 0 }, { id: 'mint', n: 'Mint Condition', need: 4, c: ['#7fe0c0', '#fff6e0', '#e84a5f'] }, { id: 'dusk', n: 'Dusk Patrol', need: 9, c: ['#b0479c', '#2b2a78', '#ffd27a'] }, { id: 'cone', n: 'Traffic Cone', need: 13, c: ['#ff6a2b', '#fff6e0', '#ff6a2b'] }, { id: 'ink', n: 'Spilled Ink', need: 17, c: ['#23223a', '#23223a', '#fff6e0'] }, { id: 'lemon', n: 'Lemon Ice', need: 22, c: ['#fff07a', '#8adbe6', '#fff6e0'] }, { id: 'cherry', n: 'Cherry Cola', need: 27, c: ['#a8203f', '#4a1a2c', '#fff6e0'] }, { id: 'gold', n: 'Gold Leaf', need: 36, c: ['#ffc531', '#fff3c0', '#ffc531'] }];

function hatParts(o, add, J) {
  const y = J.head, k = o.h * J.headK, c = o.hatC || '#ffc531', H = o.hat, dome = (r, y0, col, sy) => P$(MK.at(MK.blob(16, 10, (d) => [d[0] * r, Math.max(-0.02, d[1]) * r * (sy || 1), d[2] * r * 1.08]), 0, y0, -0.004 * k), col);
  if (H === 'beanie') add(dome(0.071 * k, y + 0.026 * k, c, 1.1), 'head'), add(P$(MK.at(MK.turn([[0.071 * k, 0], [0.074 * k, 0.012 * k], [0.071 * k, 0.026 * k]], 16), 0, y + 0.02 * k, -0.004 * k, 0, 0, 0, 1, 1, 1.08), MK.mix ? '#e8a21f' : c), 'head');
  if (H === 'cap') { add(dome(0.07 * k, y + 0.012 * k, c, 0.98), 'head'); add(P$(MK.at(MK.box(0.09 * k, 0.008 * k, 0.075 * k, 0.003 * k, 1), 0, y + 0.016 * k, -0.095 * k, -0.12), '#fff6e0'), 'head'); }
  if (H === 'helmet') { add(dome(0.077 * k, y + 0.006 * k, c, 0.98), 'head'); add(P$(MK.at(MK.turn([[0.077 * k, 0], [0.08 * k, 0.005 * k], [0.077 * k, 0.012 * k]], 16), 0, y, -0.004 * k, 0, 0, 0, 1, 1, 1.08), '#fff6e0'), 'head'); }
  if (H === 'band') add(P$(MK.at(MK.turn([[0.0665 * k, 0], [0.069 * k, 0.009 * k], [0.0665 * k, 0.02 * k]], 18), 0, y + 0.012 * k, -0.002 * k, 0.05, 0, 0, 1, 1, 1.12), c), 'head');
  if (H === 'glasses') { for (const s of [-1, 1]) add(P$(MK.at(new T.TorusGeometry(0.0165 * k, 0.0034 * k, 6, 14), s * 0.0225 * k, y + 0.004 * k, 0.067 * k), '#e84a5f'), 'head'); add(P$(MK.at(MK.box(0.012 * k, 0.004 * k, 0.004 * k, 0.001, 1), 0, y + 0.006 * k, 0.069 * k), '#e84a5f'), 'head'); }
  if (H === 'robot') { add(P$(MK.at(MK.box(0.165 * k, 0.15 * k, 0.15 * k, 0.02 * k, 1), 0, y, 0), '#c8d4e8'), 'head'); add(P$(MK.at(MK.box(0.13 * k, 0.055 * k, 0.01 * k, 0.004 * k, 1), 0, y + 0.018 * k, 0.075 * k), '#23223a'), 'head'); for (const s of [-1, 1]) { add(P$(MK.at(MK.box(0.026 * k, 0.026 * k, 0.006 * k, 0.003 * k, 1), s * 0.03 * k, y + 0.018 * k, 0.082 * k), '#7ff0e0', { e: 1 }), 'head'); add(P$(MK.at(new T.CylinderGeometry(0.02 * k, 0.02 * k, 0.02 * k, 10), s * 0.09 * k, y, 0, 0, 0, PI / 2), '#e84a5f'), 'head'); } add(P$(MK.tube([[0, y + 0.07 * k, 0], [0, y + 0.125 * k, 0]], 0.004 * k, 5), '#5f7596'), 'head'); add(P$(MK.at(MK.ball(0.013 * k), 0, y + 0.13 * k, 0), '#e84a5f'), 'head'); add(P$(MK.at(MK.box(0.2 * k, 0.15 * k, 0.03 * k, 0.01 * k, 1), 0, 0.735 * o.h, 0.075 * o.h), '#e84a5f'), 'chest'); for (let i = 0; i < 6; i++) add(P$(MK.at(MK.box(0.03 * k, 0.03 * k, 0.012 * k, 0.004 * k, 1), (i % 3 - 1) * 0.05 * k, (0.755 - (i > 2 ? 0.045 : 0)) * o.h, 0.092 * o.h), ['#ffc531', '#7ff0e0', '#fff6e0'][i % 3], { e: 0.5 }), 'chest'); }
  if (H === 'pumpkin') { add(P$(MK.at(MK.blob(26, 12, (d) => { const a = Math.atan2(d[2], d[0]), r = 0.108 * k * (1 + 0.07 * Math.abs(Math.cos(a * 4))); return [d[0] * r, d[1] * r * 0.84, d[2] * r]; }), 0, y + 0.012 * k, 0), '#ff8a2b'), 'head'); add(P$(MK.tube([[0, y + 0.09 * k, 0], [0.01 * k, y + 0.125 * k, 0], [0.03 * k, y + 0.14 * k, 0]], 0.012 * k, 6), '#6f9a4a'), 'head'); for (const s of [-1, 1]) add(P$(MK.at(MK.slab([[-0.02 * k, -0.014 * k], [0.02 * k, -0.014 * k], [0, 0.02 * k]], 0.02 * k, 0.001), s * 0.04 * k, y + 0.028 * k, 0.1 * k), '#fff07a', { e: 1 }), 'head'); add(P$(MK.at(MK.slab([[-0.05 * k, 0.012 * k], [-0.025 * k, 0], [-0.01 * k, 0.008 * k], [0.01 * k, 0.008 * k], [0.025 * k, 0], [0.05 * k, 0.012 * k], [0.02 * k, -0.016 * k], [-0.02 * k, -0.016 * k]], 0.02 * k, 0.001), 0, y - 0.024 * k, 0.098 * k), '#fff07a', { e: 1 }), 'head'); }
}
let skinMat = null, hullMat = null;
function skaterMat() { if (skinMat) return skinMat; const m = new T.MeshLambertMaterial({ vertexColors: true }); ink(m, { nodots: 1, min: 0.22 }); const f = m.onBeforeCompile; m.onBeforeCompile = (s) => { f(s); s.vertexShader = 'attribute vec3 surf; varying float vGlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = surf.z;'); s.fragmentShader = 'varying float vGlow;\n' + s.fragmentShader.replace('+ totalEmissiveRadiance;\n      #include', '+ totalEmissiveRadiance; float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0); outgoingLight = mix(outgoingLight, uSun, rim * 0.35 * clamp(vWN.y + 0.6, 0.0, 1.0)); outgoingLight = mix(outgoingLight, alb * 1.1, vGlow);\n      #include'); }; m.customProgramCacheKey = () => 'inkskin'; return (skinMat = m); }
function outline() { if (hullMat) return hullMat; const m = new T.MeshBasicMaterial({ color: '#23183f', side: T.BackSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'transformed += normalize(objectNormal) * 0.0;\n#include <project_vertex>\n vec4 hp = projectionMatrix * modelViewMatrix * vec4(transformed + normalize(hullN) * 0.014, 1.0); gl_Position = hp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 hullN = normal;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef USE_SKINNING\n hullN = (skinMatrix2 * vec4(normal, 0.0)).xyz;\n#endif').replace('#include <skinbase_vertex>', '#include <skinbase_vertex>\n#ifdef USE_SKINNING\n mat4 skinMatrix2 = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW; skinMatrix2 = bindMatrixInverse * skinMatrix2 * bindMatrix;\n#endif'); }; m.customProgramCacheKey = () => 'inkhull'; return (hullMat = m); }

/*
 * A skater on screen. look: { crew: index, deck: index, fit: index }. draw(s, dt) poses it from a CC.Skater, or from any
 * object with the same fields (other players): p f n st sw spin flip grab gd man bal rev crouch v landT hard.
 */
// How each grab throws the whole skater about, as seen from behind: [nose up, twist, lean] in radians. This is what tells
// one grab from another at a glance, so keep them far apart.
const TWEAK = { Indy: [0.15, -0.75, -0.3], Melon: [0.1, 0.75, 0.35], Nosegrab: [-0.75, 0.35, 0.1], Tailgrab: [0.8, -0.3, -0.1], Mute: [-0.2, 1.15, 0.55], Stalefish: [0.1, -1.15, -0.6], Method: [0.35, 0.95, 0.95], Roastbeef: [0.35, -0.95, -0.95] };
class Rider {
  constructor(S, look, detail) {
    this.S = S; this.g = new T.Group(); this.tilt = new T.Group(); this.bodyG = new T.Group(); this.boardG = new T.Group(); this.g.add(this.tilt); this.tilt.add(this.bodyG, this.boardG); this.q = new T.Quaternion(); this.has = false; this.P = {}; this.k = {}; this.flail = 0; this.bq = new T.Quaternion(); this.t = 0; this.lift = 0; this.crouch = 0.3; this.detail = detail == null ? 1 : detail; this.setLook(look); S.scene.add(this.g);
  }
  setLook(l) {
    const c = CG.CREW[l.crew] || CG.CREW[0], f = CG.FITS[l.fit] || CG.FITS[0], key = [c.id, f.id, l.deck].join(); if (key === this.key) return; this.key = key; this.goofy = !!c.goofy; if (this.rig) { this.bodyG.remove(this.rig.g); this.rig.dispose(); this.boardG.clear(); }
    const o = CG.PLAIN ? { h: c.h, detail: 0, mat: skaterMat() } : Object.assign({ detail: this.detail, mat: skaterMat() }, c); if (f.c && !CG.PLAIN) { o.top = Object.assign({}, c.top, { c: f.c[0], sleeve: c.top.sleeve ? f.c[1] : undefined }); o.bottom = Object.assign({}, c.bottom, { c: f.c[1] }); o.shoes = { c: f.c[2], sole: '#fff6e0' }; }
    o.build = Object.assign({}, c.build, { foot: ((c.build || {}).foot || 1) * 1.16, hand: 1.1, head: ((c.build || {}).head || 1) * 1.08 }); if (CG.PLAIN) { const B0 = o.build; o.build = {}; for (const n in c.build || {}) o.build[n] = 1 + (B0[n] / (n === 'foot' ? 1.16 : n === 'head' ? 1.08 : 1) - 1) * 0.6; Object.assign(o.build, { hand: 1.02, foot: 1.08, head: 1.08 }); } else if (c.hat) o.extra = (add, J) => hatParts(Object.assign({}, c, { h: o.h }), add, J); this.rig = MK.human(o); if (CG.PLAIN) CC_BODY.dress(this.rig, o.build, this.S.low ? 0 : Math.min(2, this.detail)); this.rig.mesh.castShadow = true; this.rig.mesh.receiveShadow = false; this.bodyG.add(this.rig.g);
    if (!this.S.low) { const h = new T.SkinnedMesh(this.rig.mesh.geometry, outline()); h.bind(this.rig.mesh.skeleton, this.rig.mesh.bindMatrix); h.boundingSphere = this.rig.mesh.boundingSphere; this.rig.g.add(h); this.hull = h; }
    this.board = CG.board(DECKS[l.deck] || DECKS[0]); this.boardG.add(this.board);
  }
  dispose() { this.S.scene.remove(this.g); this.rig.dispose(); }
  draw(s, dt, pos) {
    this.sw = !!s.sw !== this.goofy; const P = this.P, r = this.rig, k = this.k; for (const n in P) P[n] = 0; r.B.ftL.rotation.set(0, 0, 0); r.B.ftR.rotation.set(0, 0, 0); this.t += dt; const sp = Math.hypot(s.v[0], s.v[1], s.v[2]), air = s.st === 'air', gr = s.st === 'grind', lip = s.st === 'lip', bail = s.st === 'bail';
    const p = pos || s.p; this.g.position.set(p[0], p[1], p[2]);
    // stand the skater up on the surface, easing so facets and landings never snap
    _z.set(...s.f); _y.set(...s.n); _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z); _q.setFromRotationMatrix(_m);
    if (!this.has || s.flipped || this.q.angleTo(_q) > 2.6) this.q.copy(_q); else this.q.slerp(_q, 1 - Math.exp(-dt * (air ? 12 : 22))); this.has = true; this.g.quaternion.copy(this.q); this.g.visible = true;
    const rev = s.rev > 0 ? PI * smooth(0, 1, s.rev / 0.32) * (s.revD || 1) : 0, g = s.gd, bal = s.bal || 0; let yaw = (s.spin || 0) + rev, by = 0, bp = 0, br = 0, bh = 0, roll = 0;
    const want = bail ? 0.4 : s.chgOn ? 1.2 : air ? (s.grab ? 1.1 : s.popped && s.air < 0.13 ? 0.12 : s.v[1] < -5.5 && !s.flip ? 0.6 : 1.0) : gr ? 0.72 : s.man ? 0.5 : s.landT < 0.3 ? 0.55 + (0.35 + (s.hard || 0) * 0.5) * (1 - s.landT / 0.3) : sp > 11 ? 0.6 : 0.42; this.crouch += (want - this.crouch) * (1 - Math.exp(-dt * 16)); const c = this.crouch;
    // the board
    let up = 0; if (s.flip) { const d = s.flip.d, t = clamp(s.flip.t / d.t, 0, 1), e = t < 1 ? 1 - Math.pow(1 - t, 1.5) : 1, dir = this.sw ? -1 : 1; br = (d.roll || 0) * TAU * e * dir; by = (d.yaw || 0) * TAU * e * dir; bp = (d.pitch || 0) * TAU * e; up = Math.sin(PI * t) * 0.5; }
    this.lift += (up - this.lift) * (1 - Math.exp(-dt * 30));
    if (gr && g) { by = g.yaw * TAU * (this.sw ? -1 : 1); bp = -g.pit; } if (lip) { yaw += PI / 2 * 0; bp = -0.1; by = s.lip && /Axle|Rock/.test(s.lip.d.n) ? PI / 2 * (s.lip.d.n[0] === 'A' ? 1 : 0) : 0; } if (s.man) { const w = s.man.nose ? 1 : -1; bp = w * (0.24 + bal * 0.16 * w); }
    if (air && !s.flip && s.air < 0.2 && s.popped) bp = -0.5 * Math.sin(PI * clamp(s.air / 0.2, 0, 1));
    const E = 1 - Math.exp(-dt * 20); k.by = lerpA(k.by, by, s.flip ? 1 : E); k.bp = s.flip ? bp : lerp(k.bp || 0, bp, E); k.br = s.flip ? br : 0; if (!s.flip) { k.by = Math.abs(by) < 0.01 && Math.abs(Math.abs(k.by) % PI) < 0.02 ? 0 : k.by; }
    this.tilt.rotation.set(0, yaw, 0); const bd = this.boardG; bd.position.set(0, RIDE, 0); bd.rotation.set(0, 0, 0); bd.rotation.order = 'YXZ'; bd.rotation.set(k.bp, k.by, k.br); if (s.man) bd.position.y += 0.05; if (this.lift > 0.02) bd.position.y -= this.lift * 0.22;
    // the body: sideways on the board, front foot leading
    let th = 0.95 * c, kn = 1.75 * c, ln = 0.12 + 0.55 * c; P.ll = th + 0.1; P.rl = th + 0.1; P.lk = kn + 0.06; P.rk = kn + 0.06; P.lz = P.rz = 0.2 + 0.1 * c; P.ly = 0.25; P.ry = 0.1; P.sx = ln * 0.55; P.cx = ln * 0.45; P.hx = ln * 0.25; P.lf = P.rf = -0.02; const fw = this.sw ? -1 : 1; P.cy = 0.35 * fw; P.ny = 0.75 * fw; P.nx = -ln * 0.7; // chest and eyes to the front, whichever foot leads
    const wob = Math.sin(this.t * 2.2) * 0.06; P.lo = 0.55 + 0.35 * c + wob; P.ro = 0.6 + 0.35 * c - wob; P.la = 0.15; P.ra = 0.1; P.le = 0.5; P.re = 0.55; const steer = clamp((s.I && s.I.x) || 0, -1, 1); if (s.st === 'ground') { roll = -steer * 0.16 * Math.min(1, sp / 8) * -1; P.cy += steer * -0.2; }
    // the feet are held to the deck except while a flip has the board, a handplant or a fall; `up` drops the hips to match
    { const on = !bail && !s.flip && !(lip && (by || s.lip.d.n === 'Handplant')); k.st = on ? lerp(k.st == null ? 1 : k.st, 1, 1 - Math.exp(-dt * 22)) : bail ? 0 : (k.st || 0) * Math.exp(-dt * 30); P.up = -(0.015 + 0.08 * c) * k.st; }
    const pw = this.pushPose(s, P, dt, k);
    if (s.chgOn) { P.la = -0.9; P.ra = -1.0; P.lo = 0.95; P.ro = 0.95; P.le = P.re = 0.25; P.sx += 0.22; }
    if (air) { const snap = s.popped && s.air < 0.16; P.lo = snap ? 2.3 : 1.65; P.ro = snap ? 2.2 : 1.7; P.la = 0.2; P.le = 0.25; P.re = 0.25; P.sx *= 0.8; if (s.om) P.cy = 0.35 * fw + clamp(s.om * 0.07, -0.6, 0.6); if (s.flip) { P.ll += 0.55; P.rl += 0.55; P.lk += 0.45; P.rk += 0.45; P.lz += 0.18; P.rz += 0.18; } if (s.vertOn) { P.sx += 0.2; } }
    if (gr) { P.lo = 1.35 - bal * 0.5; P.ro = 1.35 + bal * 0.5; roll = bal * 0.55; P.cz = -bal * 0.3; if (g && g.yaw) P.cy += 0.2 * fw; }
    if (s.man) { const w = s.man.nose ? 1 : -1; P.lo = 1.2 + bal * 0.4; P.ro = 1.2 - bal * 0.4; if (w < 0) { P.ll += 0.18; P.lk -= 0.1; P.rl -= 0.05; P.rk += 0.35; } else { P.rl += 0.18; P.lk += 0.35; } if (fw < 0) { [P.ll, P.rl] = [P.rl, P.ll]; [P.lk, P.rk] = [P.rk, P.lk]; } P.hz = w * -0.1 * fw; }
    let hand = 0; if (s.grab) { const d = s.grab.d.n, pz = s.grab.d.pose; P.ll = 1.55; P.rl = 1.55; P.lk = 2.0; P.rk = 2.0; P.sx = 0.5; P.cx = 0.4; hand = /Melon|Mute|Method|Nosegrab|Starfish/.test(d) ? 1 : 2; P.lo = hand === 1 ? 1.5 : 2.35; P.ro = hand === 1 ? 2.35 : 1.5; P.le = P.re = 0.2; if (d === 'Method') { P.ll = P.rl = 0.7; P.lk = P.rk = 2.1; P.sx = -0.2; } if (d === 'Nosegrab') P.rk = 1.4; if (d === 'Tailgrab') P.lk = 1.3; if (pz) { P.sx = 0.1; P.cx = 0; if (pz === 'star') { P.ll = 0.2; P.rl = 0.2; P.lz = P.rz = 0.9; P.lk = P.rk = 0.1; hand = 2; P.lo = 2.4; } if (pz === 'chair') { P.ll = P.rl = 1.5; P.lk = P.rk = 0.5; P.lo = P.ro = 1.6; } if (pz === 'glide') { P.ll = P.rl = -0.5; P.lk = P.rk = 0.5; P.sx = 0.9; P.lo = P.ro = 1.9; hand = 0; } if (pz === 'tower') { P.ll = P.rl = 0; P.lk = P.rk = 0; P.lo = 2.9; hand = 0; P.ro = 0.4; } } }
    if (lip) { const d = s.lip.d.n; roll = bal * 0.5; if (d === 'Handplant') { P.ll = P.rl = 1.2; P.lk = P.rk = 1.4; } P.lo = P.ro = 1.3; }
    // the twist and lean of the trick, about the skater's middle; a flip opens the body a little so the deck shows
    { const w = s.grab && TWEAK[s.grab.d.n], a = w && !bail ? clamp(s.grab.t * 7, 0, 1) : 0, f = air && s.flip ? 1 : 0, m = this.sw ? -1 : 1, K = 1 - Math.exp(-dt * 14), tw = this.tw || (this.tw = [0, 0, 0, 0, 0, 0]);
      tw[0] = lerp(tw[0], w ? -w[0] * a : f * -0.12, K); tw[1] = lerp(tw[1], w ? w[1] * a * m : f * 0.6 * m, K); tw[2] = lerp(tw[2], w ? w[2] * a * m : f * 0.12 * m, K); if (!air) for (let i = 0; i < 3; i++) tw[i] *= Math.exp(-dt * 16);
      const b = air && s.flip && s.flip.d.body, q = b ? smooth(0, 1, clamp(s.flip.t / s.flip.d.t, 0, 1)) * TAU : 0; for (let i = 0; i < 3; i++) tw[i + 3] = b ? b[i] * q * (i ? m : 1) : 0; /* a signature flip takes the whole skater round */ }
    this.bodyG.rotation.set(0, (this.sw ? PI / 2 : -PI / 2) + (gr && g ? g.yaw * TAU * (this.sw ? -1 : 1) : 0) + (lip ? 0 : 0), 0); this.bodyG.position.set(0, RIDE + 0.01 + this.lift * 0.62 + (s.man ? 0.05 : 0), 0); const vault = lip && s.lip.d.n === 'Handplant' ? 1 : 0; this.inv = lerp(this.inv || 0, vault, E * 0.6);
    this.g.rotateZ(-(this.roll = lerp(this.roll || 0, roll, E))); if (this.inv > 0.01) { this.tilt.rotation.order = 'XYZ'; this.tilt.position.set(0, 0, 0); this.tilt.rotation.x = -PI * 0.92 * this.inv; this.tilt.position.y = 1.5 * this.inv; } else { const w = this.tw; this.tilt.rotation.order = 'XZY'; this.tilt.rotation.set(w[0] + w[3], yaw + w[1] + w[4], w[2] + w[5]); _v.set(0, 0.75, 0).applyEuler(this.tilt.rotation); this.tilt.position.set(-_v.x, 0.75 - _v.y, -_v.z); }
    if (bail) { // a tumble: over the shoulder, then flat out, then up again
      const t = s.t, a = clamp(t / 0.5, 0, 1); this.bodyG.rotation.y = -PI / 2; this.g.quaternion.setFromAxisAngle(_y.set(0, 1, 0), Math.atan2(s.f[0], s.f[2])); this.bodyG.rotation.x = 0; this.tilt.rotation.set(-0 + a * PI * 0.5 + (1 - a) * t * 5, 0, 0); this.tilt.position.set(0, 0.16 + Math.sin(PI * a) * 0.5, 0); P.ll = Math.sin(t * 13) * 0.7 * (1 - a) + 0.3; P.rl = Math.cos(t * 11) * 0.7 * (1 - a); P.lk = 0.7; P.rk = 0.4; P.lo = 1.9; P.ro = 1.6; P.sx = 0.2; P.cx = 0.1; P.float = 1;
      bd.position.set(Math.min(1.6, t * 2.6), 0.1 + 0.7 * Math.abs(Math.sin(Math.min(PI, t * 5))) * (t < 0.65 ? 1 : 0), 0.4 + t * 0.6); bd.rotation.set(t < 0.65 ? t * 11 : PI, t * 3, 0); this.g.add(bd);
    } else if (bd.parent !== this.tilt) this.tilt.add(bd);
    if (pw > 0.001 && !bail) { const m = this.sw ? 1 : -1, o = k.po * pw; this.bodyG.rotation.y = m * lerp(PI / 2, 0.16, o); this.bodyG.position.x = m * 0.06 * o; this.bodyG.position.z = 0.06 * o; }
    MK.pose(r, P, 1 - Math.exp(-dt * 20));
    if (k.st > 0.01 && !bail) this.stand(k.st, gr); if (pw > 0.001 && !bail) this.pushLegs(s, pw);
    if (hand && !bail) { this.g.updateMatrixWorld(true); const d = s.grab.d.n; _v.set(d === 'Nosegrab' ? 0 : d === 'Tailgrab' ? 0 : hand === 1 ? -BW : BW, 0.01, /Nose|Mute|Star/.test(d) ? BL * 0.8 : /Tail|Stale|Deck/.test(d) ? -BL * 0.8 : 0); if (this.sw) _v.multiplyScalar(-1); this.board.localToWorld(_v); MK.reach(r, hand === 1, _v, clamp(s.grab.t * 9, 0, 1), 0.6); }
  }
  // Both feet flat on the deck, over the bolts, however the board is tipped.
  stand(w, turned) {
    const m = this.sw ? 1 : -1, b = this.boardG, A = this.rig.J.ankle * this.rig.H; this.g.updateMatrixWorld(true); _e.set(b.rotation.x, turned ? b.rotation.y : 0, b.rotation.z, 'YXZ'); this.bq.setFromEuler(_e);
    for (const e of [1, -1]) { _v.set(m * -0.05, 0.012 + A, e * 0.19).applyQuaternion(this.bq).add(b.position); this.leg(e > 0 ? !this.sw : !!this.sw, _v.x, _v.y, _v.z, m * 1.32, 0, w, this.bq); }
  }
  // The push (CC.pushing's 0 to 4). The front foot stays over the front bolts and turns to point the way you roll, hips and
  // shoulders open up, the front knee bends, and the back foot reaches forward, stands on the ground beside the board and is
  // left behind by it. Sets the body here and the two feet in pushLegs, which bends the legs to reach them.
  pushPose(s, P, dt, k) {
    const u = s.st === 'ground' ? s.pu || 0 : 0; k.pw = u ? Math.min(1, (k.pw || 0) + dt / (u < 1 ? 0.12 : 0.07)) : (k.pw || 0) * Math.exp(-dt * 16); if (k.pw < 0.02 && !u) { k.pw = k.po = 0; return 0; }
    const r = this.rig, H = r.H, L = r.thigh + r.shin, A = r.J.ankle * H, F = this.feet || (this.feet = { x: 0, y: 0, z: 0, yaw: 0, pit: 0, fy: 0 }), top = RIDE + 0.012 + A, Z0 = 0.46, Z1 = Z0 - CC.PH.reach, stance = 1.32;
    if (u) {
      const open = u < 1 ? smooth(0, 0.85, u) : u < 3 ? 1 : 1 - smooth(0.2, 1, u - 3), ball = 0.105 * H / 1.7; k.po = open; let bz, by, bx, pit, yaw = 0.1; // the ball of the foot, and how far its heel is up
      const off = 0.95; if (u < 1) { const q = smooth(0, 1, u); bz = lerp(-0.2, Z0, q); by = lerp(RIDE + 0.012, 0, smooth(0.55, 1, u)) + 0.07 * Math.sin(PI * q); bx = lerp(0.04, 0.25, smooth(0, 0.5, u)); pit = -0.12 * Math.sin(PI * q); yaw = lerp(stance, 0.1, smooth(0, 0.8, u)); }
      else if (u < 2) { const q = u - 1; bz = lerp(Z0, Z1, q); by = 0; bx = 0.25; pit = off * smooth(0.35, 1, q); }
      else if (u < 3) { const q = u - 2, e = q * q * (3 - 2 * q); bz = lerp(Z1, Z0, e) - 0.14 * Math.sin(PI * Math.min(1, q * 2.4)) * (q < 0.42 ? 1 : 0); by = 0.13 * Math.sin(PI * Math.min(1, q * 1.04)) ; bx = 0.25 - 0.03 * Math.sin(PI * q); pit = off * (1 - smooth(0.15, 0.7, q)) - 0.1 * Math.sin(PI * smooth(0.5, 1, q)); }
      else { const q = u - 3, e = smooth(0, 1, q); bz = lerp(Z1, -0.2, e); by = lerp(0, RIDE + 0.012, smooth(0, 0.75, q)) + 0.11 * Math.sin(PI * q); bx = lerp(0.25, 0.04, smooth(0.3, 0.95, q)); pit = off * (1 - smooth(0, 0.7, q)); yaw = lerp(0.1, stance, smooth(0.25, 1, q)); }
      // from the ball back to the ankle, along the foot as it points
      const c = Math.cos(pit), d = Math.sin(pit), back = ball * c - A * d; F.x = bx + back * -Math.sin(yaw); F.z = bz - back * Math.cos(yaw); F.y = by + A * c + ball * d; F.yaw = yaw; F.pit = pit; F.fy = lerp(stance, 0.14, open); F.fz = lerp(0.2, 0.13, open);
      const low = u < 1 ? smooth(0.2, 1, u) : u < 2 ? 1 : u < 3 ? 1 - 0.45 * Math.sin(PI * (u - 2)) : 1 - smooth(0, 1, u - 3); F.hip = top + L * lerp(0.93, 0.79, low); F.low = low;
    }
    const w = k.pw, o = k.po, lean = w * o, q = u >= 1 && u < 2 ? u - 1 : u >= 2 && u < 3 ? 1 - smooth(0, 1, u - 2) : u >= 3 ? (1 - smooth(0, 0.8, u - 3)) : 0, sg = this.sw ? -1 : 1, mix = (n, v) => { P[n] = lerp(P[n] || 0, v, lean); };
    P.float = 1; P.up = lerp(-0.06, F.hip - RIDE - 0.01 - r.hipY, w); mix('hx', 0.24 + 0.1 * F.low); mix('sx', 0.26 + 0.08 * q); mix('cx', 0.14); mix('nx', -0.42); mix('ny', 0); mix('cy', (0.22 - 0.44 * q) * sg); mix('hy', 0);
    const f = this.sw ? 'r' : 'l', b = this.sw ? 'l' : 'r'; mix(b + 'a', -0.15 + 1.55 * q); mix(f + 'a', 1.35 - 1.6 * q); mix(b + 'e', 0.55 + 0.5 * q); mix(f + 'e', 0.95 - 0.5 * q); mix(b + 'o', 0.38); mix(f + 'o', 0.42); return w;
  }
  pushLegs(s, w) {
    const F = this.feet, m = this.sw ? 1 : -1, r = this.rig; this.g.updateMatrixWorld(true);
    this.leg(!this.sw, m * lerp(-0.05, -0.005, this.k.po), RIDE + 0.012 + r.J.ankle * r.H, F.fz - 0.04, m * F.fy, 0, w); this.leg(!!this.sw, m * F.x, F.y, F.z, m * F.yaw, F.pit, w);
  }
  // Bend one leg so its ankle is at x y z in the board's own space, the foot turned by yaw with its heel up by pit.
  leg(left, x, y, z, yaw, pit, w, bq) {
    const r = this.rig, B = r.B, th = left ? B.thL : B.thR, kn = left ? B.knL : B.knR, ft = left ? B.ftL : B.ftR, l1 = r.thigh, l2 = r.shin;
    _m.copy(B.hips.matrixWorld).invert().multiply(this.tilt.matrixWorld); _q.setFromRotationMatrix(_m); // board space to hip space
    const t = _t1.set(x, y, z).applyMatrix4(_m).sub(th.position), d = clamp(t.length(), 0.2, l1 + l2 - 0.002), e = PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
    const pole = _t2.set(Math.sin(yaw * 0.6), 0.25, Math.cos(yaw * 0.6)).applyQuaternion(_q); span(_m1, _x.set(0, -l1 - l2 * Math.cos(e), -l2 * Math.sin(e)), _y.set(0, 0, 1)); span(_m2, _x.copy(t), pole); _q1.setFromRotationMatrix(_m2.multiply(_m1.transpose()));
    th.quaternion.slerp(_q1, w); kn.rotation.x = lerp(kn.rotation.x, e, w); // and the foot, flat to the board or the ground whatever the shin does
    _q2.setFromAxisAngle(_x.set(0, 1, 0), yaw); _q3.setFromAxisAngle(_x.set(1, 0, 0), pit); if (bq) _q2.premultiply(bq); _q2.premultiply(_q).multiply(_q3); _q3.setFromAxisAngle(_x.set(1, 0, 0), kn.rotation.x); _q1.copy(th.quaternion).multiply(_q3).invert().multiply(_q2); ft.quaternion.slerp(_q1, w);
  }
}
CG.Rider = Rider;
const _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3(), _v = new T.Vector3(), _m = new T.Matrix4(), _q = new T.Quaternion();
const _e = new T.Euler(), _t1 = new T.Vector3(), _t2 = new T.Vector3(), _t3 = new T.Vector3(), _m1 = new T.Matrix4(), _m2 = new T.Matrix4(), _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), _q3 = new T.Quaternion();
const span = (m, a, b) => { a.normalize(); b.addScaledVector(a, -a.dot(b)).normalize(); return m.makeBasis(a, b, _t3.crossVectors(a, b)); };
const lerpA = (a, b, k) => { a = a || 0; let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return k >= 1 ? b : a + d * k; };

// ---------- sparks, dust and speed marks: one pool of little quads ----------
CG.fx = function (S) {
  const N = S.low ? 120 : 260, geo = new T.PlaneGeometry(1, 1), mat = new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide }), m = new T.InstancedMesh(geo, mat, N), P = [], d = new T.Object3D(), c = new T.Color(); m.frustumCulled = false; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3); S.scene.add(m); let head = 0; for (let i = 0; i < N; i++) P.push({ l: 0 });
  return { mesh: m, add(x, y, z, vx, vy, vz, size, life, col, grav, spin) { const q = P[head]; head = (head + 1) % N; Object.assign(q, { x, y, z, vx, vy, vz, s: size, l: life, m: life, g: grav == null ? 9 : grav, r: Math.random() * 6, w: spin || 0, long: grav > 10 }); m.setColorAt(P.indexOf(q), c.set(col)); m.instanceColor.needsUpdate = true; },
    tick(dt) { for (let i = 0; i < N; i++) { const q = P[i]; if (q.l > 0) { q.l -= dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; d.position.set(q.x, q.y, q.z); d.quaternion.copy(S.cam.quaternion); q.r += q.w * dt; d.rotateZ(q.r); const s = q.s * Math.max(0, q.l / q.m); d.scale.set(s * (q.long ? 2.4 : 1), s * (q.long ? 0.6 : 1), 1); } else d.scale.set(0, 0, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); } m.instanceMatrix.needsUpdate = true; } };
};
})();
