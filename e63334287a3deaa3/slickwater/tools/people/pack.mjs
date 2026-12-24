// Packs a person from build.py (raw.json, raw.bin, color.webp, normal.webp) into the GLB the game loads (after Agent 00X's
// tools/chars/pack.mjs): the body, the head with the shapes that move the face, the hair, and from `Far` two lower-detail copies that share the full one's vertices (only their triangle lists differ), small vertex formats and
// meshopt compression (EXT_meshopt_compression).    node pack.mjs <raw folder>/<kind> <out.glb>
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const req = createRequire(process.env.MESHOPT_DIR ? path.join(process.env.MESHOPT_DIR, 'x.js') : import.meta.url);
const { MeshoptEncoder: E, MeshoptSimplifier: S } = req('meshoptimizer'); await E.ready; await S.ready;
const dir = process.argv[2], out = process.argv[3], man = JSON.parse(fs.readFileSync(dir + '/raw.json')), raw = fs.readFileSync(dir + '/raw.bin');
const LODS = man.lite ? [[0.17, 0.02], [0.055, 0.08]] : [[0.26, 0.012], [0.07, 0.06]];
const at = (o, n, T) => new T(raw.buffer.slice(raw.byteOffset + o, raw.byteOffset + o + n * 4));
const chunks = []; let len = 0; const views = [], acc = [];
function push(b) { const p = (4 - len % 4) % 4; if (p) { chunks.push(Buffer.alloc(p)); len += p; } const o = len; chunks.push(Buffer.from(b.buffer, b.byteOffset, b.byteLength)); len += b.byteLength; return o; }
let fall = 0;
function view(src, count, stride, mode, filter, target) {
  const enc = E.encodeGltfBuffer(src, count, stride, mode); const o = push(enc); const v = { buffer: 1, byteOffset: fall, byteLength: count * stride, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: o, byteLength: enc.byteLength, byteStride: stride, count, mode } } };
  if (mode === 'ATTRIBUTES') v.byteStride = stride; if (target) v.target = target; if (filter) v.extensions.EXT_meshopt_compression.filter = filter;
  fall += Math.ceil(count * stride / 4) * 4; views.push(v); return views.length - 1;
}
// The brow ridge of a scanned head turns so sharply within a centimetre that the sun at noon draws a line across the forehead: the directions of the surface
// (not the surface) are evened out there, from under the brows to the hairline, over a centimetre and a half
function brow(n, pos, nrm, mat) {
  let ey = 0, c = 0; for (let i = 0; i < n; i++) if (mat[i * 4 + 2] > 0.5) { ey += pos[i * 3 + 1]; c++; } if (!c) return; ey /= c; let ez = -9; for (let i = 0; i < n; i++) if (mat[i * 4 + 2] > 0.5) ez = Math.max(ez, pos[i * 3 + 2]);
  const near = [], old = nrm.slice(); for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1] - ey; if (mat[i * 4 + 2] <= 0.5 && y > 0.006 && y < 0.105 && pos[i * 3 + 2] > ez - 0.06) near.push(i); }
  const s = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  for (const i of near) { const y = pos[i * 3 + 1] - ey, k = s(0.010, 0.022, y) * (1 - s(0.085, 0.10, y)); if (k <= 0) continue; const a = [0, 0, 0]; for (const j of near) { const d = Math.hypot(pos[i * 3] - pos[j * 3], pos[i * 3 + 1] - pos[j * 3 + 1], pos[i * 3 + 2] - pos[j * 3 + 2]); if (d > 0.03) continue; const w = Math.exp(-d * d / 0.00032); for (let q = 0; q < 3; q++) a[q] += old[j * 3 + q] * w; }
    const l = Math.hypot(...a) || 1; for (let q = 0; q < 3; q++) a[q] = old[i * 3 + q] * (1 - k) + a[q] / l * k; const m = Math.hypot(...a) || 1; for (let q = 0; q < 3; q++) nrm[i * 3 + q] = a[q] / m; }
}
// The new neck goes down into the chest of the body it stands on, two skins one through the other: where they lie close the neck takes the chest's normals, so
// the light doesn't draw a jagged line along the crossing. And the root of a pony tail that nyf19's body left standing out behind the neck goes back into its line
let CHEST = null;
function chest(ey) {
  if (!CHEST) { CHEST = []; const m = man.meshes.find(q => q.name === 'Body'), A = at, P = A(m.at.pos, m.n * 3, Float32Array), N = A(m.at.nrm, m.n * 3, Float32Array), M = A(m.at.mat, m.n * 4, Float32Array), I = A(m.at.idx, m.tris * 3, Uint32Array);
    for (let t = 0; t < I.length; t += 3) { const f = [I[t], I[t + 1], I[t + 2]]; if (f.some(i => M[i * 4] < 0.5 || P[i * 3 + 1] < ey - 0.34 || P[i * 3 + 1] > ey - 0.06 || Math.abs(P[i * 3]) > 0.2)) continue; const L = Math.max(...[0, 1, 2].map(a => Math.hypot(...[0, 1, 2].map(j => P[f[a] * 3 + j] - P[f[(a + 1) % 3] * 3 + j])))), k = Math.min(24, Math.max(1, Math.ceil(L / 0.004)));
      for (let a = 0; a <= k; a++) for (let b = 0; a + b <= k; b++) { const w = [a / k, b / k, 1 - (a + b) / k], g = X => [0, 1, 2].map(j => X[f[0] * 3 + j] * w[0] + X[f[1] * 3 + j] * w[1] + X[f[2] * 3 + j] * w[2]); CHEST.push([...g(P), ...g(N)]); } } }
}
function neck(n, pos, nrm, mat) {
  let ey = 0, c = 0; for (let i = 0; i < n; i++) if (mat[i * 4 + 2] > 0.5) { ey += pos[i * 3 + 1]; c++; } if (!c) return; ey /= c;
  const back = [9, 9]; for (let i = 0; i < n; i++) { const y = ey - pos[i * 3 + 1]; if (Math.abs(pos[i * 3]) < 0.05) for (const k of [0, 1]) if (Math.abs(y - (k ? 0.126 : 0.078)) < 0.006) back[k] = Math.min(back[k], pos[i * 3 + 2]); } let moved = 0;
  if (/nyf19\/?$/.test(dir) && back[0] < 9 && back[1] < 9) for (let i = 0; i < n; i++) { const y = ey - pos[i * 3 + 1]; if (y < 0.078 || y > 0.126 || Math.abs(pos[i * 3]) > 0.07) continue; const z = back[0] + (back[1] - back[0]) * (y - 0.078) / 0.048 - 0.008 * Math.sin(Math.PI * (y - 0.078) / 0.048) ** 0.5; if (pos[i * 3 + 2] < z - 0.003) { pos[i * 3 + 2] = z; const v = [pos[i * 3] * 9, 0.2, -1], l = Math.hypot(...v); for (let j = 0; j < 3; j++) nrm[i * 3 + j] = v[j] / l; moved++; } }
  chest(ey);
  let met = 0; if (CHEST.length) for (let i = 0; i < n; i++) { if (pos[i * 3 + 1] > ey - 0.10 || mat[i * 4] < 0.5) continue; let q = 0, d0 = 9; const v = [0, 0, 0]; for (const b of CHEST) { const d = Math.hypot(b[0] - pos[i * 3], b[1] - pos[i * 3 + 1], b[2] - pos[i * 3 + 2]); if (d > 0.03) continue; if (d < d0) d0 = d; }
    if (d0 > 0.026) continue; for (const b of CHEST) { const d = Math.hypot(b[0] - pos[i * 3], b[1] - pos[i * 3 + 1], b[2] - pos[i * 3 + 2]); if (d > d0 + 0.012) continue; const e = Math.exp(-(((d - d0) / 0.004) ** 2)); for (let j = 0; j < 3; j++) v[j] += b[3 + j] * e; q += e; }
    const l = Math.hypot(...v) || 1, t = Math.min(1, Math.max(0, (d0 - 0.007) / 0.019)), w = 1 - t * t * (3 - 2 * t); if ((v[0] * nrm[i * 3] + v[1] * nrm[i * 3 + 1] + v[2] * nrm[i * 3 + 2]) / l < -0.2) continue; const a = [0, 1, 2].map(j => nrm[i * 3 + j] * (1 - w) + v[j] / l * w), h = Math.hypot(...a) || 1; for (let j = 0; j < 3; j++) nrm[i * 3 + j] = a[j] / h; met++; }
  console.log('neck: drawn in', moved, 'meets the chest', met);
}
// Where neck and chest pass through each other both take their normals from one soft field, made from the two skins together: the light runs on over the crossing
let FIELD = null, NECKY = 0;
function meet(n, pos, nrm, mat) {
  if (!FIELD) { FIELD = { neck: [], chest: [] }; const read = nm => { const m = man.meshes.find(q => q.name === nm); return { n: m.n, P: at(m.at.pos, m.n * 3, Float32Array), N: at(m.at.nrm, m.n * 3, Float32Array), M: at(m.at.mat, m.n * 4, Float32Array) }; }, f = read('Face'); let c = 0;
    for (let i = 0; i < f.n; i++) if (f.M[i * 4 + 2] > 0.5) { NECKY += f.P[i * 3 + 1]; c++; } NECKY /= c || 1;
    for (let i = 0; i < f.n; i++) { const y = NECKY - f.P[i * 3 + 1]; if (y > 0.09 && y < 0.24 && f.M[i * 4] > 0.5) FIELD.neck.push([...f.P.slice(i * 3, i * 3 + 3), ...f.N.slice(i * 3, i * 3 + 3)]); }
    chest(NECKY); for (let i = 0; i < CHEST.length; i += 3) FIELD.chest.push(CHEST[i]); }
  if (!FIELD.chest.length || !FIELD.neck.length) return; const near = (L, x, y, z) => { let d = 9; for (const b of L) { const e = (b[0] - x) ** 2 + (b[1] - y) ** 2 + (b[2] - z) ** 2; if (e < d) d = e; } return Math.sqrt(d); }, s01 = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; let met = 0;
  for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], dy = NECKY - y; if (mat[i * 4] < 0.5 || dy < 0.095 || dy > 0.27 || Math.abs(x) > 0.2) continue;
    const w = s01(dy, 0.095, 0.125) * (1 - s01(near(FIELD.chest, x, y, z), 0.014, 0.036)) * (1 - s01(near(FIELD.neck, x, y, z), 0.022, 0.060)); if (w < 0.01) continue; const v = [0, 0, 0];
    for (const L of [FIELD.neck, FIELD.chest]) { const u = [0, 0, 0]; let q = 1e-9; for (const b of L) { const d = (b[0] - x) ** 2 + (b[1] - y) ** 2 + (b[2] - z) ** 2; if (d > 0.0025 || b[3] * nrm[i * 3] + b[4] * nrm[i * 3 + 1] + b[5] * nrm[i * 3 + 2] < -0.1) continue; const e = Math.exp(-d / 0.0004); q += e; for (let j = 0; j < 3; j++) u[j] += b[3 + j] * e; } const k = L === FIELD.chest ? 1 : 0.6; for (let j = 0; j < 3; j++) v[j] += u[j] / q * k * Math.min(1, q); }
    const l = Math.hypot(...v); if (l < 0.2) continue; const a = [0, 1, 2].map(j => nrm[i * 3 + j] * (1 - w) + v[j] / l * w), h = Math.hypot(...a) || 1; for (let j = 0; j < 3; j++) nrm[i * 3 + j] = a[j] / h; met++; }
  console.log('neck and chest lit as one', met);
}
// The fit to a photograph taken from the front can't see how far a nose stands out, and overshoots on some: measured on the middle line from the root to the
// upper lip, whatever is more than 18 mm (20 for a man) before the face is brought back by two thirds. The rest keep the nose they have
let told = 0;
function nose(n, pos, nrm, mat, fem) {
  let ey = 0, ez = -9, c = 0; for (let i = 0; i < n; i++) if (mat[i * 4 + 2] > 0.5) { ey += pos[i * 3 + 1]; ez = Math.max(ez, pos[i * 3 + 2]); c++; } if (!c) return; ey /= c; const B = 0.003, out = {};
  for (let i = 0; i < n; i++) { const y = Math.round((pos[i * 3 + 1] - ey) / B), z = pos[i * 3 + 2] - ez; if (mat[i * 4 + 2] <= 0.5 && Math.abs(pos[i * 3]) < 0.004 && y > -24 && y < 6 && z > -0.005) out[y] = Math.max(out[y] ?? -9, z); }
  for (let y = -23; y < 6; y++) if (out[y] == null) out[y] = out[y - 1] != null && out[y + 1] != null ? (out[y - 1] + out[y + 1]) / 2 : out[y - 1] ?? out[y + 1] ?? 0;
  let t = -7, r = -3, s; for (let y = -7; y >= -16; y--) if (out[y] > out[t]) t = y; for (let y = -3; y <= 4; y++) if (out[y] < out[r]) r = y; const lip = [out[-17], out[-18], out[-19]].sort((a, b) => a - b)[1]; for (s = t - 2; s > -18 && out[s] > lip + 0.002; s--);
  const base = y => y >= r ? out[r] : y <= s ? lip : lip + (out[r] - lip) * (y - s) / (r - s), D = out[t] - base(t), T = fem ? 0.018 : 0.020, k = D > T ? (T + (D - T) * 0.35) / D : 1; if (!told++) console.log('nose', (D * 1000).toFixed(1), k < 1 ? 'to ' + (D * k * 1000).toFixed(1) : 'as it is');
  const S3 = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  if (k < 1) for (let i = 0; i < n; i++) { const y = (pos[i * 3 + 1] - ey) / B, x = Math.abs(pos[i * 3]), z = pos[i * 3 + 2] - ez; if (mat[i * 4 + 2] > 0.5 || y > r || y < s - 2 || x > 0.026) continue; const b = base(y); if (z <= b) continue; const w = (1 - S3(0.016, 0.026, x)) * S3(s - 2, s, y), q = 1 - (1 - k) * w; pos[i * 3 + 2] = ez + b + (z - b) * q; const a = [nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2] / q], l = Math.hypot(...a) || 1; for (let j = 0; j < 3; j++) nrm[i * 3 + j] = a[j] / l; }
  // and the tip is a ball, not a beak: near the point the surface is averaged with what lies around it, further up and down than across
  let c0 = -1; for (let i = 0; i < n; i++) if (mat[i * 4 + 2] <= 0.5 && Math.abs(pos[i * 3]) < 0.006 && Math.abs((pos[i * 3 + 1] - ey) / B - t) < 3 && (c0 < 0 || pos[i * 3 + 2] > pos[c0 * 3 + 2])) c0 = i; if (c0 < 0) return;
  const C = [0, pos[c0 * 3 + 1], pos[c0 * 3 + 2]], near = []; for (let i = 0; i < n; i++) { const d = [0, 1, 2].map(j => pos[i * 3 + j] - C[j]); if (mat[i * 4 + 2] <= 0.5 && Math.hypot(...d) < 0.030 && nrm[i * 3 + 2] > -0.35) near.push({ i, p: [0, 1, 2].map(j => pos[i * 3 + j]), m: [0, 1, 2].map(j => nrm[i * 3 + j]), d: Math.hypot(...d) }); }
  for (const a of near) { let q = 0; for (const b of near) { const e = (a.p[0] - b.p[0]) ** 2 + (a.p[1] - b.p[1]) ** 2 + (a.p[2] - b.p[2]) ** 2; q += Math.exp(-e / (2 * 0.0015 ** 2)); } a.q = 1 / q; } // (so that where the points lie close they don't count for more)
  for (const a of near) { const w = 1 - S3(0.007, 0.017, a.d); if (w <= 0) continue; let q = 0; const P = [0, 0, 0], M = [0, 0, 0]; for (const b of near) { const e = b.q * Math.exp(-((a.p[0] - b.p[0]) ** 2 / (2 * 0.003 ** 2) + (a.p[1] - b.p[1]) ** 2 / (2 * 0.0048 ** 2) + (a.p[2] - b.p[2]) ** 2 / (2 * 0.006 ** 2))); q += e; for (let j = 0; j < 3; j++) { P[j] += b.p[j] * e; M[j] += b.m[j] * e; } }
    const l = Math.hypot(...M) || 1; for (let j = 1; j < 3; j++) pos[a.i * 3 + j] += (P[j] / q - a.p[j]) * w; const v = [0, 1, 2].map(j => a.m[j] * (1 - w) + M[j] / l * w), g = Math.hypot(...v) || 1; for (let j = 0; j < 3; j++) nrm[a.i * 3 + j] = v[j] / g; }
}
// For the lighter shapes: what lies wholly under other cloth (trousers under a jacket) is left out, or it comes through once both have fewer corners
function bare(n, pos, mat, idx) {
  const nt = idx.length / 3, V = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], T = [], G = new Map(), c = 0.05, FAR = 0.04;
  for (let t = 0; t < nt; t++) { const A = V(idx[t * 3]), e1 = sub(V(idx[t * 3 + 1]), A), e2 = sub(V(idx[t * 3 + 2]), A), N = X(e1, e2), l = Math.hypot(...N) || 1, P = [A, V(idx[t * 3 + 1]), V(idx[t * 3 + 2])]; T.push({ A, e1, e2, N: N.map(x => x / l), P }); if (l < 1e-9) continue;
    const lo = [0, 1, 2].map(j => Math.floor(Math.min(P[0][j], P[1][j], P[2][j]) / c)), hi = [0, 1, 2].map(j => Math.floor(Math.max(P[0][j], P[1][j], P[2][j]) / c)); for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = x + ',' + y + ',' + z; if (!G.has(k)) G.set(k, []); G.get(k).push(t); } }
  const covered = (p, d, me) => { const seen = new Set(); for (const s of [0, 0.5, 1]) { const k = p.map((v, j) => Math.floor((v + d[j] * FAR * s) / c)).join(','); if (seen.has(k)) continue; seen.add(k); for (const t of G.get(k) || []) { if (t === me) continue; const q = T[t]; if (dot(q.N, d) < 0.35) continue; const h = X(d, q.e2), a = dot(q.e1, h); if (Math.abs(a) < 1e-12) continue; const f = 1 / a, o = sub(p, q.A), u = f * dot(o, h); if (u < 0 || u > 1) continue; const r = X(o, q.e1), v = f * dot(d, r); if (v < 0 || u + v > 1) continue; const w = f * dot(q.e2, r); if (w > 0.0008 && w < FAR) return true; } } return false; };
  const out = []; let gone = 0; for (let t = 0; t < nt; t++) { const q = T[t], y = q.A[1], W = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [1 / 3, 1 / 3, 1 / 3]]; const hid = y > 0.25 && y < man.height - 0.33 && W.every(w => covered([0, 1, 2].map(j => q.P[0][j] * w[0] + q.P[1][j] * w[1] + q.P[2][j] * w[2]), q.N, t)); if (hid) { gone++; continue; } out.push(idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]); }
  console.log('under other cloth, left out', gone, 'of', nt); return new Uint32Array(out);
}
const u8 = a => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
const meshes = [], nodes = [], info = [];
for (const m of man.meshes) {
  const n = m.n, pos = at(m.at.pos, n * 3, Float32Array), nrm = at(m.at.nrm, n * 3, Float32Array), uv = at(m.at.uv, n * 2, Float32Array), mat = at(m.at.mat, n * 4, Float32Array), jnt = at(m.at.jnt, n * 4, Uint32Array), wgt = at(m.at.wgt, n * 4, Float32Array); let idx = at(m.at.idx, m.tris * 3, Uint32Array);
  if (m.name === 'Far' || m.name === 'Face') { neck(n, pos, nrm, mat); meet(n, pos, nrm, mat); nose(n, pos, nrm, mat, man.height < 1.76); /* (the women are 1.72 m here, the men 1.80) */ brow(n, pos, nrm, mat); }
  if (m.name === 'Body') meet(n, pos, nrm, mat);
  if (m.name === 'Far') idx = bare(n, pos, mat, idx);
  const lists = [idx];
  if (m.name === 'Far') {
    // simplify on position, normal and texture position together, so seams and lapels hold
    const attr = new Float32Array(n * 6); for (let i = 0; i < n; i++) { attr.set(nrm.subarray(i * 3, i * 3 + 3), i * 6); attr[i * 6 + 3] = uv[i * 2]; attr[i * 6 + 4] = uv[i * 2 + 1]; attr[i * 6 + 5] = mat[i * 4]; }
    // the first of the two is what a player sees most of all, people 2 to 15 m away, and there they look at the head: the whole body is thinned until the head has HEAD
    // triangles, then only the rest further (a thinning that treats all alike leaves the head 450, and cheeks and noses fall in)
    const HEAD = man.lite ? 1300 : 1700, hj = man.joints.findIndex(j => j.name === 'Head'), big = v => { let b = 0; for (let c = 1; c < 4; c++) if (wgt[v * 4 + c] > wgt[v * 4 + b]) b = c; return jnt[v * 4 + b]; }, isHead = new Uint8Array(n); for (let i = 0; i < n; i++) isHead[i] = big(i) === hj ? 1 : 0;
    const heads = l => { let c = 0; for (let i = 0; i < l.length; i += 3) c += isHead[l[i]]; return c; }, thin = (l, t, e, lock, uvw = 1.2) => new Uint32Array(S.simplifyWithAttributes(l, pos, 3, attr, 6, [uvw > 2 ? 0.2 : 0.35, uvw > 2 ? 0.2 : 0.35, uvw > 2 ? 0.2 : 0.35, uvw, uvw, 0.2], lock, Math.floor(t) * 3, e, ['Prune'])[0]);
    const until = (want, e, uvw, from = idx, lock = null) => { let a0 = 0.02, a1 = 1, some = from; for (let k = 0; k < 10; k++) { const a = (a0 + a1) / 2, l = thin(from, from.length / 3 * a, e, lock, uvw); if (heads(l) > want) { a1 = a; some = l; } else a0 = a; } return some; };
    // the eyeballs are thinned by themselves and the rims of the lids stay where they are: with the rest of the head the lids fell shut and took the iris with them
    const eye = [], isEye = new Uint8Array(n), rim = new Uint8Array(n), skin = [], eyes = []; for (let i = 0; i < n; i++) if (mat[i * 4 + 2] > 0.5) { isEye[i] = 1; eye.push(i); }
    for (let i = 0; i < n; i++) if (!isEye[i] && isHead[i]) for (const j of eye) if (Math.hypot(pos[i * 3] - pos[j * 3], pos[i * 3 + 1] - pos[j * 3 + 1], pos[i * 3 + 2] - pos[j * 3 + 2]) < 0.0022) { rim[i] = 1; break; }
    for (let i = 0; i < idx.length; i += 3) (isEye[idx[i]] ? eyes : skin).push(idx[i], idx[i + 1], idx[i + 2]);
    const ball = eyes.length ? thin(new Uint32Array(eyes), 110, 0.05, null, 3) : [], both = new Uint8Array(n); for (let i = 0; i < n; i++) both[i] = isHead[i] | rim[i];
    { const some = until(HEAD, 0.05, undefined, new Uint32Array(skin), rim), h = heads(some), rest = man.lite ? (idx.length / 3 - heads(idx)) * 0.27 : (idx.length / 3 - heads(idx)) * 0.4; lists.push(new Uint32Array([...thin(some, h + rest, 0.03, both), ...ball])); console.log('LOD1 head', h, 'eyes', ball.length / 3, 'all', lists.at(-1).length / 3); }
    const UVW = +(process.env.UVW || 5);      // (the picture held fast, or a triangle reaches from the dark of the eye's corner over the cheek)
    // the second stands 17 m away and further, js/crowd.js draws it too: 300 for the head, or eyes and nose run together
    { const some = until(300, 0.2, UVW), h = heads(some); lists.push(thin(some, h + (idx.length / 3 - heads(idx)) * LODS[1][0] * 2.2, 0.08, isHead)); console.log('LOD2 head', h, 'all', lists.at(-1).length / 3); }
  }
  if (m.name === 'Far') lists.shift();
  if (man.lite && m.name === 'Face') {
    // people in the crowd: a lighter head, with the detail kept where the face moves
    const attr = new Float32Array(n * 6); for (let i = 0; i < n; i++) { attr.set(nrm.subarray(i * 3, i * 3 + 3), i * 6); attr[i * 6 + 3] = uv[i * 2]; attr[i * 6 + 4] = uv[i * 2 + 1]; attr[i * 6 + 5] = mat[i * 4 + 2]; }
    const [r] = S.simplifyWithAttributes(idx, pos, 3, attr, 6, [1, 1, 1, 1, 1, 0.4], null, Math.floor(idx.length * 0.4 / 3) * 3, 0.02, []); lists[0] = new Uint32Array(r);
  }
  const [remap, uniq] = E.reorderMesh(lists[0], true, true); let next = uniq;
  for (let k = 1; k < lists.length; k++) { const l = lists[k]; for (let i = 0; i < l.length; i++) { if (remap[l[i]] === 0xffffffff) remap[l[i]] = next++; l[i] = remap[l[i]]; } }
  const N = next, P = new Float32Array(N * 3), Q = new Float32Array(N * 4), U = new Uint16Array(N * 2), M = new Uint8Array(N * 4), J = new Uint8Array(N * 4), W = new Uint8Array(N * 4); let lo = [9, 9, 9], hi = [-9, -9, -9];
  for (let i = 0; i < n; i++) {
    const r = remap[i]; if (r === 0xffffffff) continue;
    for (let c = 0; c < 3; c++) { P[r * 3 + c] = pos[i * 3 + c]; Q[r * 4 + c] = nrm[i * 3 + c]; lo[c] = Math.min(lo[c], pos[i * 3 + c]); hi[c] = Math.max(hi[c], pos[i * 3 + c]); }
    for (let c = 0; c < 2; c++) U[r * 2 + c] = Math.round(Math.min(1, Math.max(0, uv[i * 2 + c])) * 65535);
    let s = 0, big = 0; for (let c = 0; c < 4; c++) { M[r * 4 + c] = Math.round(mat[i * 4 + c] * 255); J[r * 4 + c] = jnt[i * 4 + c]; W[r * 4 + c] = Math.round(wgt[i * 4 + c] * 255); s += W[r * 4 + c]; if (W[r * 4 + c] > W[r * 4 + big]) big = c; } W[r * 4 + big] += 255 - s;
  }
  const A = (bv, ct, type, count, extra) => { acc.push(Object.assign({ bufferView: bv, componentType: ct, count, type }, extra)); return acc.length - 1; };
  const at2 = {
    POSITION: A(view(E.encodeFilterExp(P, N, 12, 15, 'SharedVector'), N, 12, 'ATTRIBUTES', 'EXPONENTIAL', 34962), 5126, 'VEC3', N, { min: lo, max: hi }),
    NORMAL: A(view(E.encodeFilterOct(Q, N, 4, 8), N, 4, 'ATTRIBUTES', 'OCTAHEDRAL', 34962), 5120, 'VEC3', N, { normalized: true }),
    TEXCOORD_0: A(view(u8(U), N, 4, 'ATTRIBUTES', null, 34962), 5123, 'VEC2', N, { normalized: true }),
    JOINTS_0: A(view(J, N, 4, 'ATTRIBUTES', null, 34962), 5121, 'VEC4', N), WEIGHTS_0: A(view(W, N, 4, 'ATTRIBUTES', null, 34962), 5121, 'VEC4', N, { normalized: true }),
    _MAT: A(view(M, N, 4, 'ATTRIBUTES', null, 34962), 5121, 'VEC4', N, { normalized: true })
  };
  // the face's shapes: how far each vertex goes (thousandths of a metre, finely) and how its normal turns; nearly all zeros, so they pack small
  const targets = m.morphs && m.morphs.map(t => { const dp = at(t.pos, n * 3, Float32Array), dn = at(t.nrm, n * 3, Float32Array), A3 = new Float32Array(N * 3), B4 = new Int8Array(N * 4); let l3 = [0, 0, 0], h3 = [0, 0, 0];
    for (let i = 0; i < n; i++) { const r = remap[i]; if (r === 0xffffffff) continue; for (let c = 0; c < 3; c++) { const v = Math.round(dp[i * 3 + c] * 16384) / 16384; A3[r * 3 + c] = v; l3[c] = Math.min(l3[c], v); h3[c] = Math.max(h3[c], v); B4[r * 4 + c] = Math.round(Math.max(-1, Math.min(1, dn[i * 3 + c])) * 127); } }
    return { POSITION: A(view(u8(A3), N, 12, 'ATTRIBUTES', null, 34962), 5126, 'VEC3', N, { min: l3, max: h3 }), NORMAL: A(view(u8(B4), N, 4, 'ATTRIBUTES', null, 34962), 5120, 'VEC3', N, { normalized: true }) }; });
  lists.forEach((l, k) => { const I = new Uint16Array(l); if (k) { const c = new Uint32Array(l); } meshes.push({ name: m.name === 'Far' ? 'LOD' + (k + 1) : m.name, ...(targets ? { weights: targets.map(() => 0), extras: { targetNames: m.morphs.map(t => t.name) } } : {}), primitives: [{ ...(targets ? { targets } : {}), attributes: at2, indices: A(view(u8(I), I.length, 2, 'TRIANGLES', null, 34963), 5123, 'SCALAR', I.length), material: 0 }] }); info.push(meshes.at(-1).name + ' ' + l.length / 3); });
}
// The root bone stands on the ground between the feet. (nyf10's stood 1.19 m under it with the hips that much further up: js/chars.js takes the length of the legs from the hips, and that one skated about, feet in the pavement)
{ const [ro, pe] = man.joints, d = ro.t.slice(); if (Math.hypot(...d) > 1e-4) { console.log('root bone put on the ground, it was', d); pe.t = [pe.t[0] + d[0], pe.t[1] - d[2], pe.t[2] + d[1]]; ro.t = [0, 0, 0]; ro.ibm = ro.ibm.slice(); ro.ibm[12] = ro.ibm[13] = ro.ibm[14] = 0; } if (!(pe.t[2] > 0.85 && pe.t[2] < 0.98)) throw new Error('hips at ' + pe.t[2] + ' m'); }
const ibm = new Float32Array(67 * 16); man.joints.forEach((j, i) => ibm.set(j.ibm, i * 16)); const bv0 = push(ibm); views.push({ buffer: 0, byteOffset: bv0, byteLength: ibm.byteLength }); acc.push({ bufferView: views.length - 1, componentType: 5126, count: 67, type: 'MAT4' }); const ibmA = acc.length - 1;
const images = ['color', 'normal'].map(f => { const b = fs.readFileSync(`${dir}/${f}.webp`); const o = push(b); views.push({ buffer: 0, byteOffset: o, byteLength: b.length }); return { bufferView: views.length - 1, mimeType: 'image/webp', name: f }; });
man.joints.forEach((j, i) => { const n = { name: j.name, translation: j.t, rotation: j.q }; const c = man.joints.map((k, q) => k.parent === i ? q : -1).filter(q => q >= 0); if (c.length) n.children = c; nodes.push(n); });
const top = [0]; meshes.forEach((m, i) => { nodes.push({ name: m.name, mesh: i, skin: 0 }); top.push(nodes.length - 1); }); nodes.push({ name: 'Armature', children: top, extras: { h: man.height, eyes: man.eyes, hair: man.hairU || undefined, fur: man.fur || undefined, coat: man.coat || undefined, tones: man.tones } });
while (len % 4) { chunks.push(Buffer.alloc(1)); len++; }
const hair = false;
const js = { asset: { version: '2.0', generator: 'Grand Burglary tools/people', copyright: 'Body (c) 2020 Microsoft, MIT License; head: MakeHuman, CC0; face: Synthetic Identity Faces, CC BY 4.0' }, scene: 0, scenes: [{ nodes: [nodes.length - 1] }], nodes, meshes,
  materials: [{ name: 'Body', pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.9 }, normalTexture: { index: 1 } }].concat(hair ? [{ name: 'Hair', alphaMode: 'MASK', alphaCutoff: 0.4, doubleSided: true, pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.8 } }] : []),
  textures: images.map((_, i) => ({ sampler: 0, extensions: { EXT_texture_webp: { source: i } } })), images, samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], skins: [{ joints: man.joints.map((_, i) => i), inverseBindMatrices: ibmA, skeleton: 0 }],
  accessors: acc, bufferViews: views, buffers: [{ byteLength: len }, { byteLength: fall, extensions: { EXT_meshopt_compression: { fallback: true } } }], extensionsUsed: ['EXT_meshopt_compression', 'EXT_texture_webp', 'KHR_mesh_quantization'], extensionsRequired: ['EXT_meshopt_compression', 'EXT_texture_webp', 'KHR_mesh_quantization'] };
let jb = Buffer.from(JSON.stringify(js)); jb = Buffer.concat([jb, Buffer.alloc((4 - jb.length % 4) % 4, 32)]); const bin = Buffer.concat(chunks), h = Buffer.alloc(20), h2 = Buffer.alloc(8);
h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + jb.length + bin.length, 8); h.writeUInt32LE(jb.length, 12); h.writeUInt32LE(0x4E4F534A, 16); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004E4942, 4);
fs.writeFileSync(out, Buffer.concat([h, jb, h2, bin])); console.log(path.basename(out), Math.round(fs.statSync(out).size / 1024) + ' KB', info.join(', '));
