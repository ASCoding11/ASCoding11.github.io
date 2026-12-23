/*
 * Curb Club: the dressing on top of a level. Painted ground, stands of people, things in the air, and the trail and streaks
 * that show speed. Nothing here can be touched: it adds pictures only, so the skating is the same with or without it.
 * All of it is drawn in code. CG.dress(S, B, K, G) is called by CG.level; S.art then has tick(dt, cam), cheer(0..1) and ride().
 */
(function () {
'use strict';
const T = window.THREE, MK = window.MK, CC = window.CC, CG = window.CG, PI = Math.PI, TAU = PI * 2, { clamp, lerp } = MK;

// ---------- painted ground ----------
// Each picture: [pixels wide, pixels high, how to draw it]. They are worn afterwards, so they look rolled over for years.
const poly = (g, p, c) => { g.fillStyle = c; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); };
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const word = (g, s, x, y, h, c, max) => { g.fillStyle = c; g.font = `${h}px "Bowlby One", "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, max); };
const PAINT = {
  sun: [1024, 1024, (g) => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = a + TAU / 32; poly(g, [[512 + Math.cos(a) * 280, 512 + Math.sin(a) * 280], [512 + Math.cos(a - 0.03) * 500, 512 + Math.sin(a - 0.03) * 500], [512 + Math.cos(b + 0.03) * 500, 512 + Math.sin(b + 0.03) * 500], [512 + Math.cos(b) * 280, 512 + Math.sin(b) * 280]], i % 2 ? '#ff7a4d' : '#ffc531'); } disc(g, 512, 512, 262, '#fff0cf'); disc(g, 512, 512, 232, '#e84a5f'); word(g, 'CURB', 512, 440, 150, '#fff0cf', 400); word(g, 'CLUB', 512, 600, 150, '#ffc531', 400); }],
  rings: [1024, 1024, (g) => { ['#6d4a9c', '#fff0cf', '#e84a5f', '#fff0cf', '#ffc531'].forEach((c, i) => disc(g, 512, 512, 500 - i * 92, c)); poly(g, [[560, 330], [400, 545], [505, 545], [455, 715], [635, 470], [525, 470]], '#6d4a9c'); }],
  hop: [256, 1024, (g) => { g.strokeStyle = '#fff6e0'; g.lineWidth = 12; const b = (x, y, c, n) => { g.fillStyle = c; g.fillRect(x, y, 112, 112); g.strokeRect(x, y, 112, 112); word(g, String(n), x + 56, y + 60, 60, '#fff6e0'); }; let n = 1, y = 890; for (const k of [1, 1, 2, 1, 2, 1]) { if (k === 1) b(72, y, '#7a5aa8', n++); else { b(12, y, '#e84a5f', n++); b(132, y, '#ff9a3d', n++); } y -= 130; } g.fillStyle = '#ffc531'; g.beginPath(); g.arc(128, 232, 100, PI, 0); g.fill(); g.stroke(); }],
  swirl: [1024, 1024, (g) => { const c = ['#ff4f6d', '#ffc531', '#35c0c8', '#fff0e0']; for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; g.fillStyle = c[k % 4]; g.beginPath(); for (let i = 0; i <= 14; i++) { const r = 330 + i * 12, t = a + i * 0.022; g[i ? 'lineTo' : 'moveTo'](512 + Math.cos(t) * r, 512 + Math.sin(t) * r); } for (let i = 14; i >= 0; i--) { const r = 330 + i * 12, t = a + TAU / 24 * 0.82 + i * 0.022; g.lineTo(512 + Math.cos(t) * r, 512 + Math.sin(t) * r); } g.fill(); } }],
  zebra: [512, 256, (g) => { g.fillStyle = '#fff0e0'; for (let i = 0; i < 6; i++) g.fillRect(14 + i * 86, 0, 52, 256); }],
  dash: [64, 1024, (g) => { g.fillStyle = '#ffc531'; for (let i = 0; i < 5; i++) g.fillRect(16, 30 + i * 204, 32, 120); }],
  checks: [1024, 512, (g) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + 64, y = j * 128 + 64, c = ['#ff4f6d', '#35c0c8', '#ffc531', '#7a5ad0'][(i + j * 3) % 4]; if ((i + j) % 2) poly(g, [[x, y - 62], [x + 62, y], [x, y + 62], [x - 62, y]], c); else { g.strokeStyle = c; g.lineWidth = 20; g.beginPath(); g.arc(x - 64, y + 64, 92, -PI / 2, 0); g.stroke(); } } }],
  hazard: [1024, 128, (g) => { g.fillStyle = '#ffcf3f'; g.fillRect(0, 0, 1024, 128); for (let i = -1; i < 10; i++) poly(g, [[i * 114, 128], [i * 114 + 57, 128], [i * 114 + 121, 0], [i * 114 + 64, 0]], '#23404a'); }],
  bay4: [1024, 1024, (g) => { disc(g, 512, 512, 490, '#ff6a3d'); disc(g, 512, 512, 440, '#fff1d0'); disc(g, 512, 512, 412, '#ff6a3d'); word(g, '4', 512, 500, 560, '#fff1d0'); word(g, 'LOADING BAY', 512, 850, 78, '#fff1d0', 500); }],
  arrow: [256, 512, (g) => { poly(g, [[128, 10], [240, 190], [170, 190], [170, 330], [86, 330], [86, 190], [16, 190]], '#fff1d0'); poly(g, [[86, 360], [170, 360], [170, 410], [86, 410]], '#fff1d0'); poly(g, [[86, 440], [170, 440], [170, 470], [86, 470]], '#fff1d0'); }],
  park: [1024, 512, (g) => { g.strokeStyle = '#fff1d0'; g.lineWidth = 16; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(20 + i * 196, 20); g.lineTo(20 + i * 196, 490); g.stroke(); } g.beginPath(); g.moveTo(12, 490); g.lineTo(1012, 490); g.stroke(); }],
  pool: [512, 512, (g) => { for (let i = -18; i <= 18; i++) for (let j = -18; j <= 18; j++) { const x = 256 + (i + (j & 1) * 0.5) * 14, y = 256 + j * 13, d = Math.hypot(x - 256, y - 256) / 250; if (d < 1) disc(g, x, y, 11.5 * Math.min(1, (1 - d) * 2.1), '#fff6d8'); } }],
  fish: [1024, 512, (g) => { poly(g, [[250, 256], [40, 70], [110, 256], [40, 442]], '#ff7a4d'); g.fillStyle = '#ff5a36'; g.beginPath(); g.ellipse(560, 256, 390, 190, 0, 0, TAU); g.fill(); g.save(); g.clip(); g.fillStyle = '#ffd166'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(300 + i * 92, 256, 200, -0.9, 0.9); g.arc(262 + i * 92, 256, 200, 0.9, -0.9, true); g.fill(); } g.restore(); poly(g, [[470, 82], [640, 10], [690, 90]], '#ff7a4d'); poly(g, [[500, 432], [620, 502], [660, 424]], '#ff7a4d'); disc(g, 812, 210, 46, '#fffbe0'); disc(g, 822, 212, 24, '#14305c'); }],
  waves: [1024, 512, (g) => { ['#1f9ad6', '#fffbe0', '#35c0b8', '#fffbe0', '#1f9ad6'].forEach((c, k) => { g.strokeStyle = c; g.lineWidth = 44; g.lineCap = 'round'; g.beginPath(); for (let x = 40; x <= 984; x += 8) g[x === 40 ? 'moveTo' : 'lineTo'](x, 90 + k * 82 + Math.sin(x / 1024 * TAU * 3 + k * 0.9) * 34); g.stroke(); }); }],
  flower: [512, 512, (g) => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.fillStyle = i % 2 ? '#ff5a8a' : '#ff9ab8'; g.beginPath(); g.ellipse(256 + Math.cos(a) * 140, 256 + Math.sin(a) * 140, 106, 62, a, 0, TAU); g.fill(); } disc(g, 256, 256, 78, '#ffd166'); }]
};
// Where they go: [picture, x, z, metres wide, metres long, heading it is read in, floor height]. A piece with no flat floor under it is left out,
// so a picture can run right up to a bowl.
const EAST = PI / 2;
const GROUND = {
  school: [['sun', -21, -5, 13, 13, EAST], ['rings', 24, -5, 11, 11, EAST], ['hop', -34, 10, 1.9, 7.6, PI], ['hop', 34, 5, 1.9, 7.6, 0], ['checks', 0, -13.6, 15, 4.6, 0], ['rings', -32, -18, 7, 7, 0]],
  plaza: [['swirl', 0, 0, 27.4, 27.4, 0], ['zebra', 38, -2, 13, 4.6, 0], ['zebra', 38, 21, 13, 4.6, 0], ['dash', 38, -18, 0.8, 22, 0], ['dash', 38, 10, 0.8, 14, 0], ['checks', -17.5, 0, 12, 6, EAST], ['checks', 25.4, 0, 12, 5, EAST]],
  bay: [['bay4', 5.5, -4, 11, 11, EAST], ['hazard', -21.5, 0, 12, 1.3, EAST], ['arrow', -18.6, 8, 2, 4, EAST], ['arrow', -18.6, -9, 2, 4, EAST], ['park', 24, 17, 12, 6, PI], ['hazard', 24.5, -20, 11, 1.1, 0], ['pool', -24, -12, 9, 9, 0], ['pool', -8, -12, 9, 9, 0], ['pool', 8, -12, 9, 9, 0], ['pool', 24, -12, 9, 9, 0], ['pool', -24, 12, 9, 9, 0], ['pool', -8, 12, 9, 9, 0], ['pool', 8, 12, 9, 9, 0], ['pool', 24, 12, 9, 9, 0]],
  park: [['fish', 25, 3, 12, 6, EAST], ['waves', -24, -14.6, 22, 6, 0], ['waves', -24, 16.4, 22, 6, 0], ['waves', 4, -13, 17, 6, 0], ['flower', -5, 14, 5, 5, 0], ['flower', 16, 16.5, 4.4, 4.4, 0], ['flower', 25, -9, 5, 5, 0], ['fish', -44, 9, 11, 5.5, PI], ['flower', 42, -20, 6, 6, 0], ['flower', -44, -14, 5, 5, 0]],
  lesson: [['waves', -6, 6, 16, 6, 0], ['flower', 14, -8, 5, 5, 0]]
};
const texs = {};
function picture(k, low) {
  if (texs[k]) return texs[k]; const [w, h, fn] = PAINT[k], c = document.createElement('canvas'), q = low ? 0.5 : 1; c.width = w * q; c.height = h * q; const g = c.getContext('2d');
  const draw = () => { const r = CC.rng(k.length * 91 + 7); g.setTransform(q, 0, 0, q, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); fn(g);
  if (k !== 'pool') { g.globalCompositeOperation = 'destination-out'; const n = w * h / 1500; for (let i = 0; i < n; i++) { g.globalAlpha = 0.25 + r() * 0.6; g.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 4); } g.lineCap = 'round'; for (let i = 0; i < n / 14; i++) { g.globalAlpha = 0.15 + r() * 0.3; g.lineWidth = 1 + r() * 4; const x = r() * w, y = r() * h, a = r() * TAU, l = 40 + r() * 160; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 14, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } } }; draw();
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; if (/word\(/.test(fn) && document.fonts && !document.fonts.check('40px "Bowlby One"')) document.fonts.load('40px "Bowlby One"', 'CURB4').then(() => { draw(); t.needsUpdate = true; }, () => 0); // the words again, once their font is in
  return texs[k] = t;
}
function ground(S, B, G) {
  const by = {};
  for (const [k, x, z, w, l, h, y0] of GROUND[B.id] || []) {
    const o = by[k] || (by[k] = { p: [], n: [], u: [] }), st = S.low ? 1 : 0.5, nx = Math.ceil(w / st), nz = Math.ceil(l / st), y = y0 || 0, c = Math.cos(h), s = Math.sin(h);
    // local +z is the way it is read, so the top of the picture is the far end; +x is the reader's right
    const P = (i, j) => { const a = -(i / nx - 0.5) * w, b = (j / nz - 0.5) * l; return [x + a * c + b * s, z - a * s + b * c]; }, ok = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const q = P(i, j), u = B.w.under(q[0], y + 0.3, q[1], 0.6); ok.push(!!u && Math.abs(u.y - y) < 0.02 && u.n[1] > 0.99); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const m = j * (nx + 1) + i; if (!ok[m] || !ok[m + 1] || !ok[m + nx + 1] || !ok[m + nx + 2]) continue; for (const [e, f] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const q = P(i + e, j + f); o.p.push(q[0], y + 0.008, q[1]); o.n.push(0, 1, 0); o.u.push((i + e) / nx, (j + f) / nz); } }
  }
  for (const k in by) { const o = by[k], g = new T.BufferGeometry(); for (const [n, a, q] of [['position', o.p, 3], ['normal', o.n, 3], ['uv', o.u, 2]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), q)); const m = new T.Mesh(g, CG.ink(new T.MeshLambertMaterial({ map: picture(k, S.low), transparent: true, opacity: k === 'pool' ? 0.5 : B.id === 'plaza' ? 0.72 : 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), { nodots: 1 })); m.receiveShadow = true; m.renderOrder = 1; G.add(m); }
}

// ---------- people watching: [x, z, the way they face, metres long, rows, height of the front row] ----------
const STANDS = {
  school: [[-48.6, -4, EAST, 26, 3, 3.3], [48.6, -4, -EAST, 26, 3, 3.3], [6, -35.4, 0, 26, 3, 3.2]],
  plaza: [[-50.6, 0, EAST, 30, 3, 5.6], [4, -37.4, 0, 28, 3, 3.6], [54.6, 0, -EAST, 28, 3, 3.6]],
  bay: [[11.5, 25.2, PI, 13, 1, 5.2], [-34, -25.2, 0, 10, 1, 6.4], [24.6, 25.2, PI, 11, 1, 5.2]],
  park: [[-55, 0, EAST, 30, 3, 2.6], [-20, 39, PI, 30, 3, 3.6], [55.4, -14, -EAST, 24, 3, 3.6]], lesson: []
};
function people(S, B, K, G) {
  const seats = [], L = [], r = CC.rng(31), box = (w, h, d, x, y, z, a, c) => L.push(MK.paint(MK.at(MK.box(w, h, d, 0.02, 1), x, y, z, 0, a), c)), bay = B.id === 'bay';
  for (const [x, z, h, len, rows, y] of STANDS[B.id] || []) {
    const at = (a, b) => [x + a * Math.cos(h) + b * Math.sin(h), z - a * Math.sin(h) + b * Math.cos(h)];
    for (let k = 0; k < rows; k++) { const q = at(0, -k * 0.95), Y = y + k * 0.62; box(len, 0.16, 0.95, q[0], Y - 0.08, q[1], h, bay ? '#2e6f6f' : k % 2 ? K.mid : '#fff0d8'); if (!bay) box(len, Y - 0.2, 0.12, q[0], (Y - 0.2) / 2, q[1], h, '#5b4a80'); for (let a = -len / 2 + 0.5; a < len / 2 - 0.3; a += 0.72) if (r() < 0.72) { const p = at(a + (r() - 0.5) * 0.2, -k * 0.95 - 0.12); seats.push({ x: p[0], y: Y + (bay ? 0.86 : 0.04), z: p[1], ry: h, s: 1.12 }); } }
    if (bay) { for (const f of [0.45, 1.0]) { const q = at(0, 0.44); box(len, 0.05, 0.05, q[0], y + f, q[1], h, '#ffcf3f'); } for (let a = -len / 2; a <= len / 2 + 0.01; a += len / 6) { const q = at(a, 0.44), t = at(a, 0); box(0.05, 1, 0.05, q[0], y + 0.5, q[1], h, '#ffcf3f'); box(0.06, 12.6 - y, 0.06, t[0], (12.6 + y) / 2, t[1], h, '#2e6f6f'); } }
    else { const a = at(0, 0.52), n = Math.floor(len / 1.4); for (let i = 0; i < n; i++) { const q = at((i - (n - 1) / 2) * 1.4, 0.54); box(1.3, 0.5, 0.05, q[0], y - 0.42, q[1], h, [K.top, '#ffc531', '#fff0d8', '#e84a5f'][i % 4]); } box(len, 0.06, 0.06, a[0], y - 0.12, a[1], h, '#fff6e0'); }
  }
  if (!seats.length) return null; const m = new T.Mesh(MK.join(L), CG.propMat()); m.receiveShadow = true; G.add(m);
  const c = MK.crowd(seats, { rand: r, far: S.low, stand: bay, shirts: ['#ff5a4f', '#ffc531', '#fff0d8', '#35c0c8', '#7a5ad0', '#ff9a3d', '#ff8ab0'] }), M = c.mesh.material;
  if (!S.low) { const f = M.onBeforeCompile; CG.ink(M, { nodots: 1, min: 0.35 }); const g = M.onBeforeCompile; M.onBeforeCompile = (s) => { f(s); g(s); }; M.customProgramCacheKey = () => 'curbcrowd'; }
  G.add(c.mesh); return c;
}

// ---------- things in the air, wrapped in a box round the camera so there are always some about ----------
const AIR = { school: { n: 46, c: ['#e8603c', '#ffb02e', '#c8482f'], s: 0.13, fall: 0.8, wind: [1.1, 0.35] }, plaza: { n: 34, c: ['#ffd27a', '#ff8ab0', '#8fe0e8'], s: 0.07, fall: 0.35, wind: [0.5, 0.6] }, bay: { n: 60, c: ['#fff1c2'], s: 0.035, fall: 0.06, wind: [0.12, 0.08] }, park: { n: 34, c: ['#ffffff', '#ffd9e8'], s: 0.075, fall: 0.3, wind: [1.5, 0.5] } };
function drift(S, B, G) {
  const A = AIR[B.id]; if (!A) return null; const n = S.low ? A.n >> 1 : A.n, r = CC.rng(5), g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 0.62); g.index = q.index; g.setAttribute('position', q.attributes.position); const a = new Float32Array(n * 4), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a.set([r(), r(), r(), r()], i * 4); c.set(new T.Color(A.c[r() * A.c.length | 0]).toArray(), i * 3); } g.setAttribute('a', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('c', new T.InstancedBufferAttribute(c, 3)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: CG.U.time, w: { value: new T.Vector4(A.wind[0], A.fall, A.wind[1], A.s) } },
    vertexShader: `attribute vec4 a; attribute vec3 c; uniform float t; uniform vec4 w; varying vec3 vc; void main(){ vec3 B = vec3(34.0, 11.0, 34.0); float k = 0.7 + a.w * 0.6;
      vec3 p = a.xyz * B + vec3(w.x, -w.y, w.z) * t * k + vec3(sin(t * 0.9 + a.w * 40.0), 0.0, cos(t * 0.7 + a.x * 40.0)) * 0.5; vec3 o = cameraPosition - vec3(17.0, 4.5, 17.0); p = mod(p - o, B) + o;
      float r = t * (1.2 + a.w * 2.0) + a.x * 30.0, s = sin(r), d = cos(r); vec3 v = vec3(position.x * d, position.x * s * 0.7 + position.y * 0.5, position.y * d + position.x * s) * w.w * (0.7 + a.y * 0.8);
      vec4 e = viewMatrix * vec4(p + v, 1.0); if (e.z > -1.4) e.xyz = vec3(0.0, 0.0, 9.0); vc = c; gl_Position = projectionMatrix * e; }`, fragmentShader: 'varying vec3 vc; void main(){ gl_FragColor = vec4(vc, 1.0);\n#include <encodings_fragment>\n}' }));
  m.frustumCulled = false; G.add(m); return m;
}
function birds(S, B, K, G) {
  if (B.indoor || B.id === 'lesson') return; const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0.35, -1, 0, -0.25, 0, 0, -0.18, 0, 0, 0.35, 0, 0, -0.18, 1, 0, -0.25]), 3)); const a = new Float32Array(9 * 4), r = CC.rng(9); for (let i = 0; i < 9; i++) a.set([r(), r(), r(), r()], i * 4); g.setAttribute('a', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = 9;
  const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: CG.U.time, c: { value: new T.Color(B.id === 'park' ? '#ffffff' : K.line) } }, vertexShader: `attribute vec4 a; uniform float t; void main(){ float w = t * (0.09 + a.x * 0.05) + a.y * 6.28, R = 34.0 + a.z * 34.0; vec3 p = position * (0.8 + a.w * 0.5); p.y += abs(p.x) * (0.15 + 0.55 * sin(t * (5.0 + a.w * 3.0) + a.x * 20.0) * step(0.1, sin(t * 0.5 + a.y * 9.0)));
      float c = cos(w), s = sin(w); vec3 q = vec3(c * R, 15.0 + a.x * 13.0, s * R) + vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }`, fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0);\n#include <encodings_fragment>\n}' })); m.frustumCulled = false; G.add(m);
}

// ---------- speed: a painted trail off the board, and streaks at the edge of the view ----------
const N = 20;
function speed(S) {
  const g = new T.BufferGeometry(), P = new Float32Array(N * 6), A = new Float32Array(N * 2), I = []; for (let i = 0; i < N - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('a', new T.BufferAttribute(A, 1));
  const c = { value: new T.Color('#fff6e0') }, m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c }, vertexShader: 'attribute float a; varying float v; void main(){ v = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float v; uniform vec3 c; void main(){ if (v < 0.01) discard; gl_FragColor = vec4(c, min(0.75, v));\n#include <encodings_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 3; S.scene.add(m);
  // streaks: thin wedges on a ring, fixed to the camera, flickering in turn
  const sg = new T.BufferGeometry(), sp = [], sa = [], r = CC.rng(3); for (let i = 0; i < 46; i++) { const a = (i + r() * 0.8) / 46 * TAU, w = 0.004 + r() * 0.007, q = 0.74 + r() * 0.22; sp.push(Math.cos(a) * q, Math.sin(a) * q, 0, Math.cos(a - w) * 1.7, Math.sin(a - w) * 1.7, 0, Math.cos(a + w) * 1.7, Math.sin(a + w) * 1.7, 0); const f = r(); sa.push(f, f, f); } sg.setAttribute('position', new T.BufferAttribute(new Float32Array(sp), 3)); sg.setAttribute('a', new T.BufferAttribute(new Float32Array(sa), 1));
  const u = { k: { value: 0 }, t: CG.U.time }, sm = new T.Mesh(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: u, vertexShader: 'attribute float a; uniform float t; varying float v; void main(){ v = step(0.45, fract(a * 7.0 + floor(t * 14.0) * 0.37)); gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float k; varying float v; void main(){ gl_FragColor = vec4(1.0, 0.98, 0.9, k * v * 0.5); }' })); sm.frustumCulled = false; sm.renderOrder = 50; sm.visible = false; S.scene.add(sm);
  const H = []; let seen = 0;
  return {
    clear() { H.length = 0; m.visible = sm.visible = false; u.k.value = 0; },
    ride(s, p, dt) { // p: where the board is drawn
      const v = s.speed(), go = s.st !== 'bail' && (s.hot || s.st === 'grind' || v > 10) ? clamp((v - 8) / 5, s.hot || s.st === 'grind' ? 0.6 : 0.2, 1) : 0; seen = lerp(seen, go, 1 - Math.exp(-dt * 8)); const L = H[0];
      if (L && Math.hypot(L[0] - p[0], L[1] - p[1], L[2] - p[2]) > 4) H.length = 0; H.unshift([p[0], p[1] + 0.07, p[2], seen, s.f[2], -s.f[0]]); if (H.length > N) H.pop(); c.value.set(s.hot ? '#ffc531' : s.st === 'grind' ? '#ffe08a' : '#fff6e0');
      for (let i = 0; i < N; i++) { const q = H[Math.min(i, H.length - 1)], k = 1 - i / (N - 1), w = 0.085 * Math.pow(k, 1.8) * (s.hot ? 1.7 : 1); P[i * 6] = q[0] - q[4] * w; P[i * 6 + 1] = q[1]; P[i * 6 + 2] = q[2] - q[5] * w; P[i * 6 + 3] = q[0] + q[4] * w; P[i * 6 + 4] = q[1]; P[i * 6 + 5] = q[2] + q[5] * w; A[i * 2] = A[i * 2 + 1] = q[3] * k * k * k * (s.hot ? 0.9 : 0.6) * (i < 1 ? 0 : 1); }
      g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = true; m.visible = seen > 0.03 && H.length > 2; u.k.value = lerp(u.k.value, S.calmFx ? 0 : clamp((v - 10.6) / 5, 0, 1), 1 - Math.exp(-dt * 6)); sm.visible = u.k.value > 0.03;
    }
  };
}

CG.dress = function (S, B, K, G) {
  ground(S, B, G); const c = people(S, B, K, G); drift(S, B, G); birds(S, B, K, G); const f = S.speedFx || (S.speedFx = speed(S)); f.clear(); S.calmFx = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  S.art = { cheer: (k) => c && c.cheer(k), tick: (dt) => c && c.tick(dt), ride: f.ride, clear: f.clear };
};
})();
