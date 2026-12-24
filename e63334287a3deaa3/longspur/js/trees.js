/*
 * Longspur: trees, cactus and boulders, the plants and stones you can walk into. Where each one stands is worked out
 * once from the land (scatter rules below: cottonwoods along the Cinder, pines in the hills, junipers on the mesas,
 * oaks on the prairie, pillar cactus in the desert, boulders under steep ground), and each gets a circle in LS.col.
 *
 * Drawing: every kind has two or three shapes built here in code (a trunk and limbs of tubes, foliage as painted cards
 * whose normals point out of the crown so it shades like a ball of leaves). Close to the camera (gfx.Q.trees metres,
 * less in thick forest) a tree is drawn as that shape, instanced. Further off it is two crossed cards showing a small
 * picture of the same shape, taken once at start-up (bake), all of them in a few static meshes.
 *
 *   LS.trees.list   every tree and boulder: { x, y, z, s (size), rot, v (which shape), r (trunk radius) }
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, MK = LS.MK, { clamp, lerp, smooth } = LS, gfx = LS.gfx, land = LS.land;
const trees = LS.trees = { list: [] };
const rgb = (h) => MK.rgb(h);

// ---------- foliage and bark, painted ----------
function sheet() {
  return gfx.pic(512, 512, (g) => {
    const r = LS.rand(909), R = (a, b) => a + (b - a) * r();
    const cell = (k, f) => { g.save(); g.translate((k % 2) * 256, (k >> 1) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); f(); g.restore(); };
    cell(0, () => { for (let i = 0; i < 1500; i++) { const a = R(0, 6.283), d = Math.pow(r(), 0.5) * (104 + 14 * Math.sin(a * 4 + 1)), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.94, t = i / 1500, v = 70 + 170 * t * (0.7 + 0.3 * (1 - y / 256)) + R(-14, 14); g.fillStyle = 'rgb(' + Math.round(v * R(0.86, 1)) + ',' + Math.round(v) + ',' + Math.round(v * R(0.62, 0.82)) + ')'; g.beginPath(); g.ellipse(x, y, R(3.2, 5.6), R(2, 3.4), R(0, 3.14), 0, 7); g.fill(); } });
    cell(1, () => { g.strokeStyle = 'rgb(120,96,74)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 128); g.lineTo(250, 132); g.stroke(); g.lineCap = 'round';
      for (let i = 0; i < 900; i++) { const x = R(4, 250), side = r() < 0.5 ? -1 : 1, len = R(26, 78) * (0.45 + 0.55 * Math.sin(Math.min(1, x / 215) * 2.2)), v = R(120, 250), y0 = 128 + R(-5, 5) + (x / 250) * 4; g.strokeStyle = 'rgb(' + Math.round(v * 0.9) + ',' + Math.round(v) + ',' + Math.round(v * 0.82) + ')'; g.lineWidth = R(1.5, 2.6); g.beginPath(); g.moveTo(x, y0); g.lineTo(x + R(6, 26), y0 + side * len); g.stroke(); } });
    cell(2, () => { for (let i = 0; i < 1500; i++) { const a = R(0, 6.283), d = Math.pow(r(), 0.5) * (96 + 20 * Math.sin(a * 5)), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, v = R(96, 250) * (0.72 + 0.28 * (1 - y / 256)); g.fillStyle = 'rgb(' + Math.round(v * 0.9) + ',' + Math.round(v) + ',' + Math.round(v * 0.86) + ')'; g.beginPath(); g.arc(x, y, R(2.4, 5), 0, 7); g.fill(); } });
    cell(3, () => { g.fillStyle = 'rgb(206,200,192)'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 300; i++) { const x = R(0, 128), v = R(120, 250); g.strokeStyle = 'rgba(' + Math.round(v) + ',' + Math.round(v * 0.97) + ',' + Math.round(v * 0.93) + ',0.6)'; g.lineWidth = R(1, 4); g.beginPath(); g.moveTo(x, R(-20, 256)); g.lineTo(x + R(-5, 5), R(0, 276)); g.stroke(); }
      for (let i = 0; i < 700; i++) { const v = R(180, 255); g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.35)'; g.fillRect(R(130, 256), R(0, 256), R(2, 7), R(2, 7)); } });
  });
}
const UV = (k, u, v) => [((k % 2) + 0.02 + u * 0.96) / 2, 1 - ((k >> 1) + 0.02 + (1 - v) * 0.96) / 2];
const BARK = (u, v) => [(0.02 + (u % 1) * 0.46) / 2, 1 - (1 + 0.02 + (1 - (v % 1)) * 0.96) / 2], PLAIN = (u, v) => [(0.54 + (u % 1) * 0.44) / 2, 1 - (1 + 0.02 + (1 - (v % 1)) * 0.96) / 2];

// ---------- building shapes ----------
function B() { return { p: [], n: [], c: [], u: [], i: [], maxR: 0, maxY: 0 }; }
function push(b, x, y, z, nx, ny, nz, col, uv) { b.p.push(x, y, z); b.n.push(nx, ny, nz); b.c.push(col[0], col[1], col[2]); b.u.push(uv[0], uv[1]); b.maxR = Math.max(b.maxR, Math.hypot(x, z)); b.maxY = Math.max(b.maxY, y); return b.p.length / 3 - 1; }
// a tube through pts [[x, y, z, radius], ...]; ribs > 0 pleats it (cactus)
function tube(b, pts, sides, col, uvf, ribs) {
  const base = b.p.length / 3, n = pts.length;
  for (let k = 0; k < n; k++) { const p = pts[k], q = pts[Math.min(n - 1, k + 1)], o = pts[Math.max(0, k - 1)]; let tx = q[0] - o[0], ty = q[1] - o[1], tz = q[2] - o[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    let ax = Math.abs(ty) > 0.9 ? 1 : 0, ay = Math.abs(ty) > 0.9 ? 0 : 1, az = 0, ux = ay * tz - az * ty, uy = az * tx - ax * tz, uz = ax * ty - ay * tx; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
    for (let s = 0; s <= sides; s++) { const a = s / sides * LS.TAU, ca = Math.cos(a), sa = Math.sin(a), rr = p[3] * (ribs ? 1 - 0.13 * (0.5 + 0.5 * Math.cos(a * ribs)) : 1), nx = ux * ca + vx * sa, ny = uy * ca + vy * sa, nz = uz * ca + vz * sa, sh = ribs ? 0.78 + 0.22 * (0.5 - 0.5 * Math.cos(a * ribs)) : 1;
      push(b, p[0] + nx * rr, p[1] + ny * rr, p[2] + nz * rr, nx, ny, nz, [col[0] * sh, col[1] * sh, col[2] * sh], uvf(s / sides * 2, k * 0.5)); } }
  for (let k = 0; k < n - 1; k++) for (let s = 0; s < sides; s++) { const a = base + k * (sides + 1) + s, c = a + sides + 1; b.i.push(a, a + 1, c, a + 1, c + 1, c); }
}
// a card: centre, half-width vector, half-height vector, normal
function card(b, c, w, h, nrm, col, k) {
  const i0 = push(b, c[0] - w[0] - h[0], c[1] - w[1] - h[1], c[2] - w[2] - h[2], nrm[0], nrm[1], nrm[2], col, UV(k, 0, 0)); push(b, c[0] + w[0] - h[0], c[1] + w[1] - h[1], c[2] + w[2] - h[2], nrm[0], nrm[1], nrm[2], col, UV(k, 1, 0));
  push(b, c[0] + w[0] + h[0], c[1] + w[1] + h[1], c[2] + w[2] + h[2], nrm[0], nrm[1], nrm[2], col, UV(k, 1, 1)); push(b, c[0] - w[0] + h[0], c[1] - w[1] + h[1], c[2] - w[2] + h[2], nrm[0], nrm[1], nrm[2], col, UV(k, 0, 1)); b.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
}
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
function puff(b, c, size, centre, col, k, r, n) {   // a few cards at random angles round c, shaded as part of a ball round `centre`
  const out = norm([c[0] - centre[0], (c[1] - centre[1]) * 0.9 + size * 0.5, c[2] - centre[2]]);
  for (let q = 0; q < n; q++) { const a = r() * LS.TAU, t = (r() - 0.5) * 1.1, w = [Math.cos(a) * size, 0, Math.sin(a) * size], h = [-Math.sin(a) * Math.sin(t) * size, Math.cos(t) * size, Math.cos(a) * Math.sin(t) * size], sh = 0.72 + 0.4 * r(); card(b, c, w, h, out, [col[0] * sh, col[1] * sh, col[2] * sh], k); }
}
function limb(b, r, from, to, r0, r1, col, bend) {  // a wandering branch; returns its end
  const pts = []; for (let k = 0; k <= 3; k++) { const t = k / 3, w = Math.sin(t * Math.PI) * bend; pts.push([lerp(from[0], to[0], t) + (r() - 0.5) * w, lerp(from[1], to[1], t) + (r() - 0.3) * w, lerp(from[2], to[2], t) + (r() - 0.5) * w, lerp(r0, r1, t)]); } tube(b, pts, 5, col, BARK); return pts[3];
}
function broadleaf(seed, o) {
  const r = LS.rand(seed), b = B(), bark = rgb(o.bark), leaf = rgb(o.leaf), H = o.h, top = [(r() - 0.5) * H * 0.12, H * o.fork, (r() - 0.5) * H * 0.12];
  tube(b, [[0, -0.4, 0, o.tr * 1.25], [0, 0.5, 0, o.tr], [top[0] * 0.5, top[1] * 0.55, top[2] * 0.5, o.tr * 0.85], [top[0], top[1], top[2], o.tr * 0.7]], 8, bark, BARK);
  const cc = [top[0], H * 0.72, top[2]], nb = o.limbs;
  for (let i = 0; i < nb; i++) { const a = i / nb * LS.TAU + r() * 0.8, rad = o.spread * (0.55 + 0.45 * r()), end = [top[0] + Math.cos(a) * rad, H * (0.62 + 0.3 * r()), top[2] + Math.sin(a) * rad], e = limb(b, r, top, end, o.tr * 0.5, o.tr * 0.14, bark, H * 0.12);
    for (let k = 0; k < o.puffs; k++) { const t = 0.35 + 0.65 * r(), c = [lerp(top[0], e[0], t) + (r() - 0.5) * o.ps * 1.6, lerp(top[1], e[1], t) + (r() - 0.2) * o.ps * 1.5, lerp(top[2], e[2], t) + (r() - 0.5) * o.ps * 1.6]; puff(b, c, o.ps * (0.8 + 0.5 * r()), cc, leaf, 0, r, 2); } }
  for (let k = 0; k < o.puffs * 2; k++) puff(b, [cc[0] + (r() - 0.5) * o.spread, H * (0.78 + 0.2 * r()), cc[2] + (r() - 0.5) * o.spread], o.ps * (0.9 + 0.4 * r()), cc, leaf, 0, r, 2);
  b.tr = o.tr; return b;
}
function pine(seed, o) {
  const r = LS.rand(seed), b = B(), bark = rgb(o.bark), leaf = rgb(o.leaf), H = o.h, lx = (r() - 0.5) * 0.5, lz = (r() - 0.5) * 0.5;
  tube(b, [[0, -0.4, 0, o.tr * 1.2], [0, 0.6, 0, o.tr], [lx * 0.5, H * 0.5, lz * 0.5, o.tr * 0.6], [lx, H * 0.97, lz, o.tr * 0.12]], 7, bark, BARK);
  const tiers = o.tiers; for (let t = 0; t < tiers; t++) { const f = t / (tiers - 1), y = H * (o.skirt + (0.99 - o.skirt) * f), rad = o.spread * (1 - f * 0.86) * (0.85 + 0.3 * r()), n = Math.max(3, Math.round(7 - f * 3)), off = r() * 6;
    for (let k = 0; k < n; k++) { const a = off + k / n * LS.TAU + (r() - 0.5) * 0.5, ca = Math.cos(a), sa = Math.sin(a), droop = 0.34 + 0.25 * r(), cx = lx * f + ca * rad * 0.5, cz = lz * f + sa * rad * 0.5, cy = y - rad * droop * 0.5;
      const w = [ca * rad * 0.52, -rad * droop * 0.52, sa * rad * 0.52], hh = [-sa * rad * 0.42, 0, ca * rad * 0.42], sh = (0.6 + 0.4 * f) * (0.8 + 0.4 * r()); card(b, [cx, cy, cz], w, hh, norm([ca * 0.7, 0.75, sa * 0.7]), [leaf[0] * sh, leaf[1] * sh, leaf[2] * sh], 1); } }
  b.tr = o.tr; return b;
}
function juniper(seed, o) {
  const r = LS.rand(seed), b = B(), bark = rgb(o.bark), leaf = rgb(o.leaf), H = o.h, cc = [0, H * 0.6, 0];
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(), e = [Math.cos(a) * H * 0.22, H * (0.45 + 0.2 * r()), Math.sin(a) * H * 0.22]; limb(b, r, [0, -0.3, 0], e, o.tr * (i ? 0.6 : 1), o.tr * 0.3, bark, H * 0.2); }
  for (let k = 0; k < o.puffs; k++) { const a = r() * LS.TAU, e = Math.acos(1 - r() * 1.25), rad = o.spread * (0.55 + 0.45 * r()), c = [Math.sin(e) * Math.cos(a) * rad, H * 0.6 + Math.cos(e) * H * 0.36, Math.sin(e) * Math.sin(a) * rad]; puff(b, c, o.ps * (0.8 + 0.5 * r()), cc, leaf, 2, r, 2); }
  b.tr = o.tr; return b;
}
function cactus(seed, o) {
  const r = LS.rand(seed), b = B(), g = rgb(o.col), H = o.h, col = (p) => { const n = p.length; return p.map((q, i) => [q[0], q[1], q[2], q[3] * (i === n - 1 ? 0.35 : i === n - 2 ? 0.82 : 1)]); };
  tube(b, col([[0, -0.3, 0, o.tr * 0.9], [0, H * 0.3, 0, o.tr], [0, H * 0.7, 0, o.tr], [0, H * 0.95, 0, o.tr], [0, H, 0, o.tr]]), 14, g, PLAIN, 7);
  for (let i = 0; i < o.arms; i++) { const a = r() * LS.TAU, y = H * (0.32 + 0.3 * r()), out = o.tr * (2.3 + r()), top = y + H * (0.22 + 0.25 * r()), ca = Math.cos(a), sa = Math.sin(a), ar = o.tr * 0.68;
    tube(b, col([[ca * o.tr * 0.5, y, sa * o.tr * 0.5, ar], [ca * out * 0.8, y + 0.1, sa * out * 0.8, ar], [ca * out, y + ar * 1.6, sa * out, ar], [ca * out, top - 0.2, sa * out, ar], [ca * out, top, sa * out, ar]]), 12, g, PLAIN, 6); }
  b.tr = o.tr; return b;
}
function snag(seed, o) {
  const r = LS.rand(seed), b = B(), bark = rgb(o.bark), H = o.h, top = [(r() - 0.5) * 0.8, H * 0.6, (r() - 0.5) * 0.8];
  tube(b, [[0, -0.3, 0, o.tr * 1.2], [0, 0.4, 0, o.tr], [top[0] * 0.5, H * 0.35, top[2] * 0.5, o.tr * 0.8], [top[0], top[1], top[2], o.tr * 0.55]], 7, bark, BARK);
  for (let i = 0; i < 5; i++) { const a = i * 1.4 + r(), e = limb(b, r, [top[0] * (0.5 + i * 0.1), H * (0.3 + i * 0.07), top[2] * (0.5 + i * 0.1)], [Math.cos(a) * H * 0.34, H * (0.62 + 0.36 * r()), Math.sin(a) * H * 0.34], o.tr * 0.42, o.tr * 0.08, bark, H * 0.16); if (r() < 0.7) limb(b, r, e, [e[0] + (r() - 0.5) * 1.6, e[1] + 0.5 + r(), e[2] + (r() - 0.5) * 1.6], o.tr * 0.1, o.tr * 0.03, bark, 0.5); }
  b.tr = o.tr; return b;
}
function boulder(seed, o) {
  const r = LS.rand(seed), b = B(), N = LS.noise(seed), g = new T.IcosahedronGeometry(1, 3), P = g.attributes.position, col = [0.86, 0.84, 0.82], sx = 0.8 + 0.5 * r(), sy = 0.55 + 0.3 * r(), sz = 0.8 + 0.5 * r();
  const idx = {}, tmp = []; for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const k = Math.round(x * 500) + ',' + Math.round(y * 500) + ',' + Math.round(z * 500); if (idx[k] == null) { const d = 0.72 + 0.5 * N.fbm(x * 1.3 + 5, y * 1.3 + z * 1.7 + 3, 3) + 0.1 * N.vn(x * 5 + 2, z * 5 + y * 4); let py = y * d * sy; if (py < -0.25) py = -0.25 + (py + 0.25) * 0.3; idx[k] = tmp.length; tmp.push([x * d * sx, py + 0.18, z * d * sz, 0, 0, 0]); } b.i.push(idx[k]); }
  for (let t = 0; t < b.i.length; t += 3) { const A = tmp[b.i[t]], Bv = tmp[b.i[t + 1]], C = tmp[b.i[t + 2]], ux = Bv[0] - A[0], uy = Bv[1] - A[1], uz = Bv[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [A, Bv, C]) { q[3] += nx; q[4] += ny; q[5] += nz; } }
  for (const q of tmp) { const n = norm([q[3], q[4], q[5]]), sh = 0.8 + 0.35 * N.vn(q[0] * 3 + 9, q[2] * 3 + q[1] * 2) - (q[1] < 0.1 ? 0.18 : 0); push(b, q[0], q[1], q[2], n[0], n[1], n[2], [col[0] * sh, col[1] * sh, col[2] * sh], PLAIN(q[0] * 0.4 + q[1] * 0.3, q[2] * 0.4 + q[1] * 0.2)); }
  g.dispose(); b.tr = 0.8 * Math.min(sx, sz); b.rock = 1; return b;
}
// kinds: what, how many shapes, options. hard: 'wood' | 'plant' | 'rock' (the sound and dust of a bullet); solid: stops you
const KINDS = [
  { id: 'cottonwood', n: 3, make: (s) => broadleaf(s, { h: 12.5, fork: 0.36, spread: 5.4, limbs: 6, puffs: 7, ps: 1.55, tr: 0.36, bark: '#8a7c6c', leaf: '#77843f' }), hard: 'wood', tall: 4 },
  { id: 'pine', n: 3, make: (s) => pine(s, { h: 15, skirt: 0.24, spread: 3.3, tiers: 11, tr: 0.3, bark: '#6e4f3a', leaf: '#4f6a40' }), hard: 'wood', tall: 5 },
  { id: 'juniper', n: 2, make: (s) => juniper(s, { h: 3.9, spread: 2.0, puffs: 26, ps: 0.95, tr: 0.2, bark: '#8a7a6a', leaf: '#5a6e48' }), hard: 'wood', tall: 2.4 },
  { id: 'oak', n: 2, make: (s) => broadleaf(s, { h: 8.5, fork: 0.3, spread: 5.8, limbs: 7, puffs: 7, ps: 1.5, tr: 0.42, bark: '#6c5c4c', leaf: '#5e6c38' }), hard: 'wood', tall: 3 },
  { id: 'cactus', n: 3, make: (s, i) => cactus(s, { h: 4.2 + i * 1.1, arms: i + 1, tr: 0.27, col: '#6f8a54' }), hard: 'plant', tall: 4 },
  { id: 'snag', n: 2, make: (s) => snag(s, { h: 6.5, tr: 0.24, bark: '#a59c8e' }), hard: 'wood', tall: 4 },
  { id: 'boulder', n: 3, make: (s) => boulder(s, {}), hard: 'rock', tall: 1 }
];
const shapes = [];   // every shape of every kind: { kind, geo, w, h, tr, cell }
function toGeo(b) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(b.n), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(b.c), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(b.u), 2)); g.setIndex(b.i); return g; }

// ---------- where things stand ----------
function scatter() {
  const P = land.P, N = LS.noise(77), o = { mesa: 0, up: 0, desert: 0, prairie: 0 }, list = trees.list, first = {}; let at = 0; for (const k of KINDS) { first[k.id] = at; at += k.n; }
  const clear = (x, z) => { if (land.road(x, z) > 0.04 || land.depth(x, z) > 0) return false; if (Math.hypot(x / 250, z / 160) < 1) return false; for (const k in P) { const p = P[k]; if (p === P.town || !p.r) continue; if (Math.hypot(x - p.x, z - p.z) < (p === P.ranch ? 70 : p.r + 6)) return false; } return true; };
  const run = (id, step, seed, chance, size) => { const r = LS.rand(seed), kd = KINDS.find((k) => k.id === id);
    for (let z = -1990; z < 1990; z += step) for (let x = -1990; x < 1990; x += step) { const px = x + r() * step, pz = z + r() * step, a = r(), b = r(), c = r(), d = r(); land.regions(px, pz, o); const sl = land.slope(px, pz), p = chance(px, pz, o, sl);
      if (a >= p || (id !== 'boulder' && sl > 0.7) || !clear(px, pz)) continue; const s = size[0] + (size[1] - size[0]) * b, v = first[id] + Math.floor(c * kd.n) % kd.n;
      list.push({ x: px, z: pz, y: land.h(px, pz), s, rot: d * LS.TAU, v, r: shapes[v].tr * s, kind: kd }); } };
  const patch = (x, z, f, lo, hi) => smooth(lo, hi, N.fbm(x / f + 3, z / f + 7, 3));
  run('cottonwood', 13, 11, (x, z) => { const rd = land.riverDist(x, z), w = land.riverW(x); return rd < w + 3 ? 0 : 0.6 * Math.exp(-((rd - w - 16) * (rd - w - 16)) / (26 * 26)) * (0.25 + 0.75 * patch(x, z, 140, 0.4, 0.6)); }, [0.75, 1.3]);
  run('pine', 10.5, 12, (x, z, g) => g.up * (0.25 + 0.75 * land.veg(x, z)) * patch(x, z, 230, 0.42, 0.58) * 0.8, [0.7, 1.35]);
  run('juniper', 21, 13, (x, z, g) => { const basin = Math.max(0, 1 - g.mesa - g.up - g.desert - g.prairie); return (g.mesa * 0.42 + basin * 0.2 + g.desert * 0.05 + g.up * 0.12) * (0.35 + land.veg(x, z)); }, [0.7, 1.4]);
  run('oak', 30, 14, (x, z, g) => { const basin = Math.max(0, 1 - g.mesa - g.up - g.desert - g.prairie); return g.prairie * 0.5 * patch(x, z, 300, 0.45, 0.62) + basin * 0.07 + g.prairie * 0.04; }, [0.8, 1.3]);
  run('cactus', 25, 15, (x, z, g) => g.desert * 0.5 + g.mesa * 0.05, [0.75, 1.3]);
  run('snag', 58, 16, (x, z, g) => 0.1 * (g.desert + g.mesa) + 0.025, [0.7, 1.2]);
  run('boulder', 17, 17, (x, z, g, sl) => 0.02 + 0.45 * smooth(0.28, 0.6, sl) * (sl < 1.3 ? 1 : 0) + g.up * 0.05 + g.mesa * 0.03, [0.5, 2.3]);
  const tint = new T.Color();
  for (const t of list) { const k = t.kind; LS.col.circle(t.x, t.z, Math.max(0.16, t.r * (k.hard === 'rock' ? 1.05 : 1)), t.y - 1, t.y + k.tall * t.s, k.hard);
    if (k.hard === 'rock') { land.regions(t.x, t.z, o); const c = MK.mix(MK.mix('#93806a', '#8f8a84', o.up), '#b06a48', Math.max(o.mesa, o.desert * 0.7)), j = 0.85 + 0.3 * LS.hash2(t.x * 7, t.z * 7); t.tint = [c[0] * j, c[1] * j, c[2] * j]; }
    else { const j = 0.82 + 0.36 * LS.hash2(t.x * 3, t.z * 5), w = 0.94 + 0.12 * LS.hash2(t.z * 3, t.x * 5); t.tint = [j * w, j, j * (2 - w) * 0.96]; } }
}

// ---------- a small picture of each shape, for far away ----------
let far = null, sheetTex = null, mat = null, depthMat = null;
function bake() {
  const CW = 128, CH = 256, cols = 6, rows = Math.ceil(shapes.length / cols), rt = new T.WebGLRenderTarget(CW * cols, CH * rows, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true });
  const sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100), m = new T.MeshLambertMaterial({ map: sheetTex, alphaTest: 0.35, vertexColors: true, side: T.DoubleSide, fog: false });
  sc.add(new T.HemisphereLight(0xffffff, 0x5a5a5a, 1)); const r = gfx.r, mesh = new T.Mesh(shapes[0].geo, m); sc.add(mesh);
  r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.setScissorTest(true);
  shapes.forEach((s, i) => { const x = (i % cols) * CW, y = ((i / cols) | 0) * CH; mesh.geometry = s.geo; cam.left = -s.w; cam.right = s.w; cam.bottom = 0; cam.top = s.h; cam.position.set(0, 0, 40); cam.lookAt(0, 0, 0); cam.position.set(0, 0, 40); cam.rotation.set(0, 0, 0); cam.updateProjectionMatrix(); r.setViewport(x, y, CW, CH); r.setScissor(x, y, CW, CH); r.render(sc, cam); s.cell = [x / rt.width, y / rt.height, CW / rt.width, CH / rt.height]; });
  r.setScissorTest(false); r.setRenderTarget(null); r.setClearColor(0x000000, 1); m.dispose(); far = rt; trees.far = rt;
}
function farMeshes() {
  const m = new T.MeshLambertMaterial({ map: far.texture, alphaTest: 0.4, vertexColors: true, side: T.DoubleSide });
  m.onBeforeCompile = (s) => { gfx.inject(s); s.uniforms.uNear = uNear;
    s.vertexShader = 'attribute vec3 aB; uniform float uNear;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = distance(aB.xz, cameraPosition.xz) < uNear * aB.y ? vec3(aB.x, position.y - 400.0, aB.z) : position;');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); };
  m.onBeforeCompile.ls = 1; m.customProgramCacheKey = () => 'ls-treefar';
  const CH = 8, size = 4096 / CH, buckets = []; for (const t of trees.list) { const k = clamp(Math.floor((t.z + 2048) / size), 0, CH - 1) * CH + clamp(Math.floor((t.x + 2048) / size), 0, CH - 1); (buckets[k] = buckets[k] || []).push(t); }
  for (const L of buckets) { if (!L) continue; const n = L.length, pos = new Float32Array(n * 24), nor = new Float32Array(n * 24), colr = new Float32Array(n * 24), uv = new Float32Array(n * 16), ab = new Float32Array(n * 24), idx = new Uint32Array(n * 12);
    L.forEach((t, q) => { const s = shapes[t.v], w = s.w * t.s, h = s.h * t.s, c = s.cell, ca = Math.cos(t.rot), sa = Math.sin(t.rot), near = s.kind.id === 'boulder' ? 0.55 : s.kind.id === 'pine' ? 0.62 : 1;
      for (let f = 0; f < 2; f++) { const dx = f ? -sa : ca, dz = f ? ca : sa; for (let v = 0; v < 4; v++) { const k = q * 8 + f * 4 + v, sx = v === 0 || v === 3 ? -1 : 1, top = v >= 2;
          pos[k * 3] = t.x + dx * w * sx; pos[k * 3 + 1] = t.y + (top ? h : -0.2 * t.s); pos[k * 3 + 2] = t.z + dz * w * sx; nor[k * 3] = dx * sx * 0.35; nor[k * 3 + 1] = 0.94; nor[k * 3 + 2] = dz * sx * 0.35;
          colr[k * 3] = t.tint[0]; colr[k * 3 + 1] = t.tint[1]; colr[k * 3 + 2] = t.tint[2]; uv[k * 2] = c[0] + (sx > 0 ? c[2] : 0); uv[k * 2 + 1] = c[1] + (top ? c[3] : 0); ab[k * 3] = t.x; ab[k * 3 + 1] = near; ab[k * 3 + 2] = t.z; }
        const o = q * 8 + f * 4, i = q * 12 + f * 6; idx[i] = o; idx[i + 1] = o + 1; idx[i + 2] = o + 2; idx[i + 3] = o; idx[i + 4] = o + 2; idx[i + 5] = o + 3; } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(colr, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('aB', new T.BufferAttribute(ab, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeBoundingSphere();
    const mesh = new T.Mesh(g, m); mesh.matrixAutoUpdate = false; mesh.receiveShadow = false; gfx.scene.add(mesh); }
}

// ---------- the ones close by ----------
const uNear = { value: 200 }, CG = 128, CN = 32, grid = [], dummy = new T.Object3D(), tintC = new T.Color();
let inst = [], lastX = 1e9, lastZ = 1e9;
function nearMeshes() {
  mat = new T.MeshLambertMaterial({ map: sheetTex, alphaTest: 0.35, vertexColors: true, side: T.DoubleSide });
  mat.onBeforeCompile = (s) => { gfx.inject(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); }; mat.onBeforeCompile.ls = 1; mat.customProgramCacheKey = () => 'ls-tree';
  depthMat = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: sheetTex, alphaTest: 0.35, side: T.DoubleSide });
  inst = shapes.map((s) => { const cap = s.kind.id === 'pine' ? 260 : s.kind.id === 'boulder' ? 200 : 140, m = new T.InstancedMesh(s.geo, mat, cap); m.customDepthMaterial = depthMat; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.cap = cap; m.setColorAt(0, tintC.setRGB(1, 1, 1)); gfx.scene.add(m); return m; });
  for (const t of trees.list) { const k = clamp(Math.floor((t.z + 2048) / CG), 0, CN - 1) * CN + clamp(Math.floor((t.x + 2048) / CG), 0, CN - 1); (grid[k] = grid[k] || []).push(t); }
}
function refill(cx, cz) {
  const R = gfx.Q.trees; uNear.value = R; for (const m of inst) m.count = 0;
  const i0 = clamp(Math.floor((cx - R + 2048) / CG), 0, CN - 1), i1 = clamp(Math.floor((cx + R + 2048) / CG), 0, CN - 1), j0 = clamp(Math.floor((cz - R + 2048) / CG), 0, CN - 1), j1 = clamp(Math.floor((cz + R + 2048) / CG), 0, CN - 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const L = grid[j * CN + i]; if (!L) continue; for (const t of L) { const s = shapes[t.v], near = (s.kind.id === 'boulder' ? 0.55 : s.kind.id === 'pine' ? 0.62 : 1) * R + 14, d = Math.hypot(t.x - cx, t.z - cz); if (d > near) continue; const m = inst[t.v]; if (m.count >= m.cap) continue;
        dummy.position.set(t.x, t.y, t.z); dummy.rotation.set(0, -t.rot, 0); dummy.scale.setScalar(t.s); dummy.updateMatrix(); m.setMatrixAt(m.count, dummy.matrix); m.setColorAt(m.count, tintC.setRGB(t.tint[0], t.tint[1], t.tint[2])); m.count++; } }
  for (const m of inst) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  uNear.value = R - 14; lastX = cx; lastZ = cz;
}
LS.system({ name: 'trees', order: 5,
  init() {
    sheetTex = sheet(); let seed = 500;
    for (const k of KINDS) for (let i = 0; i < k.n; i++) { const b = k.make(seed++, i), geo = toGeo(b); shapes.push({ kind: k, geo, w: b.maxR * 1.02, h: b.maxY * 1.02, tr: b.tr }); }
    trees.shapes = shapes; scatter(); bake(); farMeshes(); nearMeshes(); LS.on('quality', () => { lastX = 1e9; });
  },
  frame() { const f = LS.focus; if (Math.hypot(f.x - lastX, f.z - lastZ) > 10) refill(f.x, f.z); }
});
})();
