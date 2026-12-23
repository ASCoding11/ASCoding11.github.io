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

// ---------- people watching: [x, z, the way they face, metres long, rows, height of the front row, kind] ----------
// kind: nothing for a stand on the ground, 'h' a walkway hung from the roof, 'b' a balcony on a wall
const STANDS = {
  school: [[-48.6, -4, EAST, 26, 3, 3.3], [48.6, -4, -EAST, 26, 3, 3.3], [6, -35.4, 0, 26, 3, 3.2]],
  plaza: [[-47.5, 0, EAST, 26, 1, 8.5, 'b'], [-6, -33.5, 0, 22, 1, 7.4, 'b'], [-20, 33.5, PI, 22, 1, 7.4, 'b'], [54.6, 0, -EAST, 28, 3, 3.6]],
  bay: [[11.5, 25.2, PI, 13, 1, 5.2, 'h'], [-34, -25.2, 0, 10, 1, 6.4, 'h'], [24.6, 25.2, PI, 11, 1, 5.2, 'h']],
  park: [[-55, 0, EAST, 30, 3, 2.6], [-20, 39, PI, 30, 3, 3.6], [55.4, -14, -EAST, 24, 3, 3.6]], lesson: []
};
const plain = (w, h, d) => new T.BoxGeometry(w, h, d); // 12 triangles: there are hundreds of these, all too far away for rounded edges to show
const boxes = () => { const L = []; return { L, box: (w, h, d, x, y, z, a, c, o) => L.push(MK.paint(MK.at(plain(w, h, d), x, y, z, 0, a), c, o)) }; };
// what turns a fan into a person when you fly up to them: eyes, a cap or hair, shins and shoes. Drawn only for a stand close by.
let bits = {}; const BEAT = 'float ex = clamp(uC * 1.5 - aWho.y * 0.5, 0.0, 1.0), beat = uT * (5.0 + 3.0 * aWho.y) + aWho.x * 6.2832;';
function details(mesh, uni, stand) {
  let g = bits[stand]; if (!g) {
    const L = [], add = (q, c, w) => { MK.paint(q, c); const n = q.attributes.position.count; q.setAttribute('who', new T.BufferAttribute(new Float32Array(n).fill(w), 1)); L.push(q); }; // who: 0 everyone, 1 caps, 2 long hair, 3 buns
    for (const s of [-1, 1]) { add(MK.at(MK.ball(0.0135, null, null, 5), s * 0.036, 0.705, 0.107), '#1a1230', 0); add(MK.at(MK.ball(0.02, null, null, 5), s * 0.1, 0.69, 0.005), '#a86f4a', 0); add(MK.at(plain(0.105, 0.075, 0.23), s * 0.085, stand ? -0.83 : -0.4, stand ? 0.05 : 0.44), '#fff6e0', 0); if (!stand) add(MK.tube([[s * 0.085, 0.05, 0.38], [s * 0.085, -0.37, 0.4]], 0.06, 5, { sub: 1 }), '#3a3560', 0); }
    add(MK.tube([[-0.034, 0.655, 0.1], [0, 0.64, 0.108], [0.034, 0.655, 0.1]], 0.006, 3, { sub: 1 }), '#7a2f3a', 0);
    add(MK.at(new T.SphereGeometry(0.119, 9, 3, 0, TAU, 0, PI / 2), 0, 0.752, -0.006), '#ffffff', 1); add(MK.at(plain(0.17, 0.018, 0.12), 0, 0.757, 0.135), '#ffffff', 1);
    add(MK.at(MK.ball(0.1, null, null, 7), 0, 0.64, -0.075), '#3a2230', 2); add(MK.at(MK.ball(0.085, null, null, 6), 0, 0.53, -0.1), '#3a2230', 2); add(MK.at(MK.ball(0.058, null, null, 6), 0, 0.875, -0.03), '#3a2230', 3);
    // joined by hand, as the extra number has to come along
    let n = 0; const J = L.map((q) => q.index ? q.toNonIndexed() : q); for (const q of J) n += q.attributes.position.count; const out = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3), who: new Float32Array(n) }; let v = 0; for (const q of J) { for (const k in out) out[k].set(q.attributes[k].array, v * (k === 'who' ? 1 : 3)); v += q.attributes.position.count; }
    g = bits[stand] = new T.BufferGeometry(); for (const k in out) g.setAttribute(k, new T.BufferAttribute(out[k], k === 'who' ? 1 : 3));
  }
  const G = g.clone(), src = mesh.geometry.attributes; G.setAttribute('aWho', src.aWho); G.setAttribute('aShirt', src.aShirt); const M = CG.ink(new T.MeshLambertMaterial({ vertexColors: true }), { nodots: 1, min: 0.35 }), f = M.onBeforeCompile;
  M.onBeforeCompile = (s) => { f(s); Object.assign(s.uniforms, uni); s.vertexShader = 'attribute float who; attribute vec2 aWho; attribute vec3 aShirt; uniform float uT, uC;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
 ${BEAT} float kind = aWho.x < 0.42 ? 1.0 : aWho.x < 0.72 ? 2.0 : aWho.x < 0.86 ? 3.0 : 9.0; if (who > 0.5 && abs(who - kind) > 0.1) transformed = vec3(0.0, 0.5, 0.0);
 transformed.y += ex * abs(sin(beat)) * 0.22 + 0.012 * sin(uT * 1.3 + aWho.x * 6.2832); transformed.x += 0.02 * sin(uT * 0.8 + aWho.x * 20.0) * step(0.2, transformed.y);`).replace('#include <color_vertex>', '#include <color_vertex>\n if (who > 0.5 && who < 1.5) vColor.rgb = aShirt.gbr; else if (who > 1.5) vColor.rgb *= 0.5 + 2.5 * aWho.y;'); };
  M.customProgramCacheKey = () => 'curbbits'; const m = new T.InstancedMesh(G, M, mesh.count); m.instanceMatrix = mesh.instanceMatrix; m.frustumCulled = false; return m;
}
function people(S, B, K, G) {
  const { L, box } = boxes(), r = CC.rng(31), bay = B.id === 'bay', crowds = [], shirts = ['#ff5a4f', '#ffc531', '#fff0d8', '#35c0c8', '#7a5ad0', '#ff9a3d', '#ff8ab0'], uni = { uT: { value: 0 }, uC: { value: 0 } };
  let si = 0; for (const [x, z, h, len, rows, y, kind] of STANDS[B.id] || []) {
    const seats = [], up = !!kind, at = (a, b) => [x + a * Math.cos(h) + b * Math.sin(h), z - a * Math.sin(h) + b * Math.cos(h)], rail = bay ? '#ffcf3f' : '#fff0d8';
    for (let k = 0; k < rows; k++) { const q = at(0, -k * 0.95), Y = y + k * 0.62; box(len, 0.16, 0.95, q[0], Y - 0.08, q[1], h, bay ? '#2e6f6f' : up ? '#6a4a90' : k % 2 ? K.mid : '#fff0d8'); if (!up) box(len, Y - 0.2, 0.12, q[0], (Y - 0.2) / 2, q[1], h, '#5b4a80'); for (let a = -len / 2 + 0.5; a < len / 2 - 0.3; a += 0.72) if (r() < 0.72) { const p = at(a + (r() - 0.5) * 0.2, -k * 0.95 - 0.12); seats.push({ x: p[0], y: Y + (up ? 0.95 : 0.04), z: p[1], ry: h + (r() - 0.5) * 0.3, s: 1.12 }); } }
    if (up) { for (const f of [0.45, 1.0]) { const q = at(0, 0.44); box(len, 0.05, 0.05, q[0], y + f, q[1], h, rail); } for (let i = 0; i <= 6; i++) { const a = (i / 6 - 0.5) * len, q = at(a, 0.44), t = at(a, 0); box(0.05, 1, 0.05, q[0], y + 0.5, q[1], h, rail); if (kind === 'h') box(0.06, 12.6 - y, 0.06, t[0], (12.6 + y) / 2, t[1], h, '#2e6f6f'); else box(0.14, 0.5, 0.8, t[0], y - 0.4, t[1], h, '#4a3470'); } }
    else { const a = at(0, 0.52), n = Math.floor(len / 1.4); for (let i = 0; i < n; i++) { const q = at((i - (n - 1) / 2) * 1.4, 0.54); box(1.3, 0.5, 0.05, q[0], y - 0.42, q[1], h, [K.top, '#ffc531', '#fff0d8', '#e84a5f'][i % 4]); } box(len, 0.06, 0.06, a[0], y - 0.12, a[1], h, '#fff6e0'); }
    // one stand, drawn three ways: small pictures far off, models nearer, and rounder people with faces close to
    const mid = at(0, -(rows - 1) * 0.47), ball = new T.Sphere(new T.Vector3(mid[0], y + 1, mid[1]), len / 2 + 2), seed = 40 + si++, o = () => ({ rand: CC.rng(seed), stand: up, shirts }), near = MK.crowd(seats, Object.assign(o(), { near: !S.low })), far = MK.crowd(seats, Object.assign(o(), { far: true })), M = near.mesh.material, f = M.onBeforeCompile;
    CG.ink(M, { nodots: 1, min: 0.35 }); const g = M.onBeforeCompile; M.onBeforeCompile = (s) => { f(s); g(s); Object.assign(s.uniforms, uni); }; M.customProgramCacheKey = () => 'curbcrowd'; const F = far.mesh.material, ff = F.onBeforeCompile; F.onBeforeCompile = (s) => { ff(s); Object.assign(s.uniforms, uni); }; F.customProgramCacheKey = () => 'curbfar'; F.color.set(K.sun).multiplyScalar(0.92);
    for (const k of ['aShirt', 'aSkin', 'aWho']) far.mesh.geometry.setAttribute(k, near.mesh.geometry.attributes[k]); const mx = new T.Matrix4(); for (let i = 0; i < seats.length; i++) { near.mesh.getMatrixAt(i, mx); const e = mx.elements, k = Math.hypot(e[0], e[1], e[2]), px = e[12], py = e[13], pz = e[14]; mx.makeScale(k, k, k).setPosition(px, py, pz); far.mesh.setMatrixAt(i, mx); } // the same people in the same shirts, so nobody changes as you ride up
    const face = details(near.mesh, uni, up ? 1 : 0); near.mesh.visible = face.visible = false; G.add(near.mesh, far.mesh, face); crowds.push({ ball, near: near.mesh, far: far.mesh, face });
  }
  if (!crowds.length) return null; const m = new T.Mesh(MK.join(L), CG.propMat()); m.receiveShadow = true; G.add(m);
  let want = 0; const fr = new T.Frustum(), pm = new T.Matrix4(), NEAR = S.low ? 14 : 24, MID = S.low ? 14 : 44;
  return { crowds, cheer: (k) => { want = Math.max(want, k); }, tick(dt) {
    uni.uT.value += dt; uni.uC.value += (Math.min(1, want) - uni.uC.value) * Math.min(1, dt * 5); want = Math.max(0, want - dt * 0.45); S.cam.updateMatrixWorld(); fr.setFromProjectionMatrix(pm.multiplyMatrices(S.cam.projectionMatrix, S.cam.matrixWorldInverse));
    for (const c of crowds) { const see = fr.intersectsSphere(c.ball), d = c.ball.center.distanceTo(S.cam.position) - c.ball.radius * 0.6; c.far.visible = see && d >= MID; c.near.visible = see && d < MID; c.face.visible = see && d < NEAR; }
  } };
}

// ---------- the street round Block Party: what sticks out of the painted walls ----------
// Each wall: [middle x, middle z, the way it faces, metres long, height, trim colour, fire escapes?]
const WALLS = [[-48, 0, EAST, 80, 26, '#8f9ae6', 0], [-20, -34, 0, 58, 18, '#d98ac0', 0], [29, -34, 0, 36, 24, '#e58a86', 1], [-20, 34, PI, 58, 22, '#e58a86', 1], [29, 34, PI, 36, 30, '#8f9ae6', 0]];
const SIGNS = [ // [words, paper, ink, x, y, z, faces, metres wide, high, upright?]
  ['NOODLES', '#ff4f6d', '#fff6e0', -33, 9.4, -33.2, 0, 1.5, 7, 1], ['ARCADE', '#35c0c8', '#2b1a45', 22, 11.5, -33.2, 0, 1.6, 7.4, 1], ['HOTEL', '#ffc531', '#2b1a45', -38, 12.5, 33.2, PI, 1.6, 7, 1], ['RECORDS', '#7a5ad0', '#ffc531', 18, 12, 33.2, PI, 1.6, 8.4, 1], ['LAUNDRY', '#fff6e0', '#e84a5f', -47.2, 13, -24, EAST, 1.6, 8, 1],
  ['CURB CLUB', '#ffc531', '#e84a5f', -24, 21.2, -35, 0, 15, 4.4, 0], ['BLOCK PARTY TONIGHT', '#ff4f6d', '#fff6e0', 30, 33.4, 35, PI, 19, 4.6, 0], ['ROLL ON', '#35c0c8', '#fff6e0', -49, 29.3, 14, EAST, 14, 4.6, 0]
];
function street(S, B, K, G) {
  if (B.id !== 'plaza') return; const { L, box } = boxes(), r = CC.rng(12), shop = ['#ff4f6d', '#ffc531', '#35c0c8', '#7a5ad0', '#ff9a3d'];
  for (const [x, z, h, len, H, c, esc] of WALLS) {
    const at = (a, b) => [x + a * Math.cos(h) + b * Math.sin(h), z - a * Math.sin(h) + b * Math.cos(h)], put = (a, b, y, w, t, d, q, o) => { const p = at(a, b); box(w, t, d, p[0], y, p[1], h, q, o); };
    put(0, 0.1, H + 0.25, len + 0.4, 0.5, 0.9, c); put(0, 0.05, H - 0.5, len + 0.1, 0.22, 0.5, c); put(0, 0.06, 4.75, len, 0.3, 0.34, c); // cornice, and a ledge over the shops
    for (let a = -len / 2 + 3.4, i = 0; a < len / 2 - 2.4; a += 5.8, i++) { const q = shop[(i * 2 + (len | 0)) % 5]; put(a, 0.04, 1.75, 4.6, 3, 0.14, '#2b1a45'); put(a - 0.65, 0.08, 1.8, 2.9, 2.3, 0.14, i % 3 ? '#ffe39a' : '#9fe0e8', { e: 0.55 }); put(a + 1.6, 0.08, 1.45, 1.05, 2.5, 0.14, q); put(a, 0.08, 4.0, 4.6, 0.7, 0.2, q); for (let k = 0; k < 6; k++) put(a - 1.9 + k * 0.76, 0.42, 3.38, 0.76, 0.1, 0.8, k % 2 ? '#fff6e0' : q); }
    const fl = 2.86; for (let y = 6.4; y < H - 3; y += fl * 2) for (let a = -len / 2 + 5; a < len / 2 - 4; a += 6.7) { if (r() < 0.5 || Math.abs(y - 8) < 2.4 && Math.abs(a) < 15) continue; put(a, 0.45, y, 2.7, 0.14, 0.9, c); put(a, 0.86, y + 0.9, 2.7, 0.07, 0.07, '#fff0d8'); for (let k = 0; k < (S.low ? 4 : 8); k++) put(a - 1.3 + k * 2.6 / (S.low ? 3 : 7), 0.86, y + 0.46, 0.05, 0.86, 0.05, '#fff0d8'); if (r() < 0.6) { const p = at(a - 0.8, 0.5); L.push(MK.at(MK.bush((r() * 40 | 0) + 3, { w: 0.8, h: 0.7, top: '#4fb58a', flowers: '#ff8ab0' }), p[0], y + 0.1, p[1])); } }
    if (esc) for (const a of [-len * 0.36, len * 0.4]) for (let y = 6, k = 0; y < H - 3; y += 2.86, k++) { put(a, 0.5, y, 3.6, 0.1, 1, '#43306a'); put(a, 0.97, y + 0.9, 3.6, 0.06, 0.06, '#43306a'); const p = at(a + (k % 2 ? 1.3 : -1.3), 0.6), q = at(a + (k % 2 ? -1.3 : 1.3), 0.6); L.push(MK.paint(MK.tube([[p[0], y, p[1]], [q[0], y + 2.86, q[1]]], 0.07, 4, { sub: 1 }), '#43306a')); }
    for (let k = 0; k < len / 14; k++) { const a = (r() - 0.5) * (len - 8), p = at(a, -5); if (k % 2) { L.push(MK.paint(MK.at(new T.CylinderGeometry(1.5, 1.5, 2.6, 14), p[0], H + 3, p[1]), '#c8785a'), MK.paint(MK.at(new T.ConeGeometry(1.75, 1.1, 14), p[0], H + 4.85, p[1]), '#5b4a80')); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.14, 1.8, 0.14, p[0] + i, H + 0.9, p[1] + j, 0, '#43306a'); } else { box(2.4, 1.4, 1.8, p[0], H + 0.8, p[1], h, '#b9a6d8'); L.push(MK.paint(MK.tube([[p[0] + 1.8, H, p[1]], [p[0] + 1.8, H + 5, p[1]]], 0.06, 5), '#43306a')); } }
  }
  for (const s of SIGNS) if (!s[9]) for (const k of [-0.36, 0.36]) box(0.24, s[8] + 2, 0.24, s[3] + k * s[7] * Math.cos(s[6]) - Math.sin(s[6]) * 0.3, s[4] - 1, s[5] - k * s[7] * Math.sin(s[6]) - Math.cos(s[6]) * 0.3, 0, '#43306a');
  const m = new T.Mesh(MK.join(L), CG.propMat()); m.receiveShadow = true; G.add(m);
  // the signs, all on one sheet
  const W = 1024, cell = 128, c = document.createElement('canvas'); c.width = W; c.height = cell * SIGNS.length; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
  const draw = () => { SIGNS.forEach((q, i) => { const y = i * cell; g.fillStyle = q[1]; g.fillRect(0, y, W, cell); g.strokeStyle = q[2]; g.lineWidth = 7; g.strokeRect(12, y + 10, W - 24, cell - 20); if (q[9]) { const n = q[0].length; for (let k = 0; k < n; k++) { g.save(); g.translate(70 + (k + 0.5) * (W - 140) / n, y + cell / 2 + 3); g.rotate(-PI / 2); g.scale(1, (W / q[8]) / (cell / q[7])); word(g, q[0][k], 0, 0, 74, q[2], 90); g.restore(); } } else word(g, q[0], W / 2, y + cell / 2 + 4, 76, q[2], W - 90); }); t.needsUpdate = true; }; draw();
  if (document.fonts && !document.fonts.check('40px "Bowlby One"')) document.fonts.load('40px "Bowlby One"', 'ABC').then(draw, () => 0);
  const P = [], U = [], n = SIGNS.length; SIGNS.forEach((q, i) => { const [, , , x, y, z, h, w, l, up] = q, cx = Math.cos(h), sx = -Math.sin(h), nx = Math.sin(h) * 0.02, nz = Math.cos(h) * 0.02, v0 = 1 - (i + 1) / n, v1 = 1 - i / n, V = (a, b) => [x + a * w / 2 * cx + nx, y + b * l / 2, z + a * w / 2 * sx + nz], C = up ? { '-1-1': [1, v0], '1-1': [1, v1], '11': [0, v1], '-11': [0, v0] } : { '-1-1': [0, v0], '1-1': [1, v0], '11': [1, v1], '-11': [0, v1] }; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(...V(a, b)); U.push(...C['' + a + b]); } });
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); sg.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); G.add(new T.Mesh(sg, new T.MeshBasicMaterial({ map: t, side: T.DoubleSide })));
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
      const v = s.speed(), go = s.st !== 'bail' && s.st !== 'air' && (s.hot || s.st === 'grind' || v > 10) ? clamp((v - 8) / 5, s.hot || s.st === 'grind' ? 0.6 : 0.2, 1) : 0; seen = lerp(seen, go, 1 - Math.exp(-dt * (go ? 8 : 22))); const L = H[0];
      if (L && Math.hypot(L[0] - p[0], L[1] - p[1], L[2] - p[2]) > 4) H.length = 0; H.unshift([p[0], p[1] + 0.07, p[2], go ? seen : 0, s.f[2], -s.f[0]]); if (H.length > N) H.pop(); c.value.set(s.hot ? '#ffc531' : s.st === 'grind' ? '#ffe08a' : '#fff6e0');
      let far = 0; const len = s.hot ? 2.4 : 1.7; // metres: short, and gone in the air, or from behind it reads as a pole under the skater
      for (let i = 0; i < N; i++) { const q = H[Math.min(i, H.length - 1)], b = H[Math.min(Math.max(i - 1, 0), H.length - 1)]; far += Math.hypot(q[0] - b[0], q[1] - b[1], q[2] - b[2]); const k = i === N - 1 ? 0 : clamp(1 - far / len, 0, 1), w = 0.085 * Math.pow(k, 1.8) * (s.hot ? 1.7 : 1); P[i * 6] = q[0] - q[4] * w; P[i * 6 + 1] = q[1]; P[i * 6 + 2] = q[2] - q[5] * w; P[i * 6 + 3] = q[0] + q[4] * w; P[i * 6 + 4] = q[1]; P[i * 6 + 5] = q[2] + q[5] * w; A[i * 2] = A[i * 2 + 1] = Math.min(q[3], seen) * k * k * (s.hot ? 0.9 : 0.55) * clamp((far - 0.3) * 4, 0, 1); }
      g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = true; m.visible = seen > 0.03 && H.length > 2; u.k.value = lerp(u.k.value, S.calmFx ? 0 : clamp((v - 10.6) / 5, 0, 1), 1 - Math.exp(-dt * 6)); sm.visible = u.k.value > 0.03;
    }
  };
}

CG.dress = function (S, B, K, G) {
  ground(S, B, G); street(S, B, K, G); const c = people(S, B, K, G); drift(S, B, G); birds(S, B, K, G); const f = S.speedFx || (S.speedFx = speed(S)); f.clear(); S.calmFx = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  S.art = { cheer: (k) => c && c.cheer(k), tick: (dt) => c && c.tick(dt), ride: f.ride, clear: f.clear };
};
})();
