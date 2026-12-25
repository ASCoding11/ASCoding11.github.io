/*
 * Curb Club: the places, drawn. Needs three.js r187, autores.js, modelkit.js, scenery.js, core.js, levels.js and look.js.
 * CG.level(stage, builder) draws a level; CG.fx(stage) is the pool of sparks and dust.
 */
(function () {
'use strict';
const T = window.THREE, MK = window.MK, CC = window.CC, PI = Math.PI, TAU = PI * 2, { clamp, lerp, smooth } = MK;
const CG = window.CG, { INKS, U, ink, propMat, MATS, TINT, backdrop, skyDome } = CG, paint = CG.paintTex;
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
  S.B = B; // the skaters fall against the real level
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

// ---------- sparks, dust and speed marks: one pool of little quads ----------
CG.fx = function (S) {
  const N = S.low ? 120 : 260, geo = new T.PlaneGeometry(1, 1), mat = new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide }), m = new T.InstancedMesh(geo, mat, N), P = [], d = new T.Object3D(), c = new T.Color(); m.frustumCulled = false; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3); S.scene.add(m); let head = 0; for (let i = 0; i < N; i++) P.push({ l: 0 });
  return { mesh: m, add(x, y, z, vx, vy, vz, size, life, col, grav, spin) { const q = P[head]; head = (head + 1) % N; Object.assign(q, { x, y, z, vx, vy, vz, s: size, l: life, m: life, g: grav == null ? 9 : grav, r: Math.random() * 6, w: spin || 0, long: grav > 10 }); m.setColorAt(P.indexOf(q), c.set(col)); m.instanceColor.needsUpdate = true; },
    tick(dt) { for (let i = 0; i < N; i++) { const q = P[i]; if (q.l > 0) { q.l -= dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; d.position.set(q.x, q.y, q.z); d.quaternion.copy(S.cam.quaternion); q.r += q.w * dt; d.rotateZ(q.r); const s = q.s * Math.max(0, q.l / q.m); d.scale.set(s * (q.long ? 2.4 : 1), s * (q.long ? 0.6 : 1), 1); } else d.scale.set(0, 0, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); } m.instanceMatrix.needsUpdate = true; } };
};
})();
