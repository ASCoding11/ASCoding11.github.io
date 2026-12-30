// Packs a rig, machine or prop set from hs.save() (<name>.raw.json, <name>.raw.bin) into the GLB the game loads: 12-bit
// normals (the armour is glossy, 8 bits show), one byte each for paint zone, edge wear, openness and plate, texture
// position in metres, meshopt compression. Plate list and extras ride in the root node.   node rigpack.mjs <raw dir>/<name> <out.glb>
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const req = createRequire(process.env.MESHOPT_DIR ? path.join(process.env.MESHOPT_DIR, 'x.js') : import.meta.url);
const { MeshoptEncoder: E } = req('meshoptimizer'); await E.ready;
const src = process.argv[2], out = process.argv[3], man = JSON.parse(fs.readFileSync(src + '.raw.json')), raw = fs.readFileSync(src + '.raw.bin');
const at = (o, n, T) => new T(raw.buffer.slice(raw.byteOffset + o, raw.byteOffset + o + n * 4));
const chunks = []; let len = 0; const views = [], acc = []; let fall = 0;
function push(b) { const p = (4 - len % 4) % 4; if (p) { chunks.push(Buffer.alloc(p)); len += p; } const o = len; chunks.push(Buffer.from(b.buffer, b.byteOffset, b.byteLength)); len += b.byteLength; return o; }
function view(srcA, count, stride, mode, filter, target) {
  const enc = E.encodeGltfBuffer(srcA, count, stride, mode); const o = push(enc); const v = { buffer: 1, byteOffset: fall, byteLength: count * stride, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: o, byteLength: enc.byteLength, byteStride: stride, count, mode } } };
  if (mode === 'ATTRIBUTES') v.byteStride = stride; if (target) v.target = target; if (filter) v.extensions.EXT_meshopt_compression.filter = filter; fall += Math.ceil(count * stride / 4) * 4; views.push(v); return views.length - 1;
}
// Wear, rust and scratches are drawn to one scale (k: texture units a metre), so a flat stretch of surface has to carry the texture flat: not pulled
// long, as on the walls of a plate, and not run round the middle, as on the end of a drum. The surface is cut into nearly flat stretches, from the
// biggest triangle down; one whose texture is not a plain picture of it at about the right size is laid out again in its own plane.
const SMALL = .04, DARK = .35;      // metres across (for k = 1), openness
function lay(m, k) {
  const { pos, uv, idx, plate, ao } = m, nt = idx.length / 3, n0 = pos.length / 3, pt = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const N = [], area = new Float64Array(nt), edge = new Map(), next = Array.from({ length: nt }, () => []), part = new Int32Array(nt).fill(-1), src = [], nuv = [], I = Uint32Array.from(idx); let all = 0, off = 0;
  // neighbours by where they are, not by point number: the slices of a disc each have a middle of their own
  const spot = new Map(), at = Int32Array.from({ length: n0 }, (_, i) => { const key = plate[i] + ' ' + pt(i).map(x => Math.round(x * 2e4)); if (!spot.has(key)) spot.set(key, i); return spot.get(key); });
  for (let t = 0; t < nt; t++) {
    const [a, b, c] = idx.subarray(t * 3, t * 3 + 3), n = cross(less(pt(b), pt(a)), less(pt(c), pt(a))); all += area[t] = Math.hypot(...n) / 2; N.push(unit(n));
    for (const [i, j] of [[at[a], at[b]], [at[b], at[c]], [at[c], at[a]]]) if (i !== j) { const key = Math.min(i, j) * n0 + Math.max(i, j), l = edge.get(key); if (!l) edge.set(key, [t]); else { for (const o of l) { next[o].push(t); next[t].push(o); } l.push(t); } }
  }
  const order = Array.from({ length: nt }, (_, t) => t).sort((a, b) => area[b] - area[a] || a - b);
  for (const seed of order) if (part[seed] < 0) {
    const l = [seed], h = N[seed]; part[seed] = seed; for (let q = 0; q < l.length; q++) for (const o of next[l[q]]) if (part[o] < 0 && (dot(N[o], h) > .97 || area[o] < 1e-10)) { part[o] = seed; l.push(o); }
    if (l.reduce((s, t) => s + area[t], 0) < (SMALL / k) ** 2 || !l.some(t => [0, 1, 2].some(c => ao[idx[t * 3 + c]] > DARK))) continue;      // nobody will ever see it, and every piece costs points
    // the best plain picture of it that the texture positions make: how far off are they, and is it the right size?
    const u = unit(cross(Math.abs(h[1]) > .9 ? [0, 0, 1] : [0, 1, 0], h)), v = cross(h, u), pts = [...new Set(l.flatMap(t => [...idx.subarray(t * 3, t * 3 + 3)]))].map(i => [dot(pt(i), u), dot(pt(i), v), uv[i * 2], uv[i * 2 + 1]]), mid = [0, 1, 2, 3].map(c => pts.reduce((s, p) => s + p[c], 0) / pts.length);
    let aa = 0, ab = 0, bb = 0; const s = [0, 0, 0, 0]; for (const p of pts) { const [a, b, c, d] = p.map((x, q) => x - mid[q]); aa += a * a; ab += a * b; bb += b * b; s[0] += a * c; s[1] += b * c; s[2] += a * d; s[3] += b * d; }
    const det = aa * bb - ab * ab; let ok = det > 1e-12 * (aa + bb) ** 2;
    if (ok) { const J = [(s[0] * bb - s[1] * ab) / det, (s[1] * aa - s[0] * ab) / det, (s[2] * bb - s[3] * ab) / det, (s[3] * aa - s[2] * ab) / det], E = J[0] ** 2 + J[2] ** 2, G = J[1] ** 2 + J[3] ** 2, F = J[0] * J[1] + J[2] * J[3], q = Math.sqrt(((E - G) / 2) ** 2 + F * F); let miss = 0; for (const p of pts) { const [a, b, c, d] = p.map((x, q) => x - mid[q]); miss += (J[0] * a + J[1] * b - c) ** 2 + (J[2] * a + J[3] * b - d) ** 2; } ok = (E + G) / 2 + q < 3 * k * k && (E + G) / 2 - q > k * k / 3 && miss < .02 * (aa + bb) * k * k; }
    if (ok) continue; const made = new Map();
    for (const t of l) { off += area[t]; for (let c = 0; c < 3; c++) { const i = idx[t * 3 + c]; let j = made.get(i); if (j === undefined) { made.set(i, j = n0 + src.length); src.push(i); nuv.push(dot(pt(i), u) * k, dot(pt(i), v) * k); } I[t * 3 + c] = j; } }
  }
  const more = (a, w) => { const o = new a.constructor(a.length + src.length * w); o.set(a); src.forEach((i, j) => { for (let c = 0; c < w; c++) o[a.length + j * w + c] = a[i * w + c]; }); return o; };
  for (const [key, w] of [['pos', 3], ['nrm', 3], ['zone', 1], ['edge', 1], ['ao', 1], ['plate', 1]]) m[key] = more(m[key], w); const U = more(uv, 2); U.set(nuv, uv.length); m.uv = U; m.idx = I; m.n = n0 + src.length; return off / all;
}
// texture positions are kept as 0 .. 16: every connected piece is moved into that range whole. (Wrapped point by point, a piece lying across
// the edge of the range has a corner at each end of it, and the whole texture is squeezed in between: streaks like marble.)
function whole(uv, idx, n) {
  const own = Int32Array.from({ length: n }, (_, i) => i), top = i => { while (own[i] !== i) i = own[i] = own[own[i]]; return i; };
  for (let t = 0; t < idx.length; t += 3) for (let k = 1; k < 3; k++) { const a = top(idx[t]), b = top(idx[t + k]); if (a !== b) own[Math.max(a, b)] = Math.min(a, b); }
  const box = new Map(); for (let i = 0; i < n; i++) { const r = top(i); let b = box.get(r); if (!b) box.set(r, b = [1e9, 1e9, -1e9, -1e9]); for (let c = 0; c < 2; c++) { b[c] = Math.min(b[c], uv[i * 2 + c]); b[c + 2] = Math.max(b[c + 2], uv[i * 2 + c]); } }
  let far = 0, k = 0; for (const b of box.values()) { k++; for (let c = 0; c < 2; c++) { const w = b[c + 2] - b[c], m = ((b[c] % 16) + 16) % 16; if (w > 16) far++; b[c + 2] = (m + w <= 16 ? m : (16 - w) * ((k * (c ? .7549 : .5698)) % 1)) - b[c]; } }
  if (far) throw new Error(far + ' pieces are too long for the texture range: use a smaller uvk');
  for (let i = 0; i < n; i++) { const b = box.get(top(i)); uv[i * 2] += b[2]; uv[i * 2 + 1] += b[3]; }
}
const u8 = a => new Uint8Array(a.buffer, a.byteOffset, a.byteLength); const meshes = [], info = [], redone = [], verts = [];
man.lods.forEach((m, li) => {
  const g = { n: m.n }; for (const [k, w, T] of [['pos', 3, Float32Array], ['nrm', 3, Float32Array], ['uv', 2, Float32Array], ['zone', 1, Uint32Array], ['edge', 1, Float32Array], ['ao', 1, Float32Array], ['plate', 1, Uint32Array]]) g[k] = at(m.at[k], m.n * w, T); g.idx = at(m.at.idx, m.tris * 3, Uint32Array);
  redone.push(Math.round(lay(g, man.uvk) * 100) + '%'); const { n: n0, pos, nrm, uv, zone, edge, ao, plate, idx } = g;
  whole(uv, idx, n0); const [remap, N] = E.reorderMesh(idx, true, true);  // (renumbers idx in place: everything that reads the old numbers comes first)
  const P = new Float32Array(N * 3), Q = new Float32Array(N * 4), U = new Uint16Array(N * 2), M = new Uint8Array(N * 4), lo = [99, 99, 99], hi = [-99, -99, -99];
  for (let i = 0; i < n0; i++) { const r = remap[i]; if (r === 0xffffffff) continue;
    for (let c = 0; c < 3; c++) { P[r * 3 + c] = pos[i * 3 + c]; Q[r * 4 + c] = nrm[i * 3 + c]; lo[c] = Math.min(lo[c], pos[i * 3 + c]); hi[c] = Math.max(hi[c], pos[i * 3 + c]); }
    for (let c = 0; c < 2; c++) U[r * 2 + c] = Math.round(uv[i * 2 + c] / 16 * 65535);
    M[r * 4] = zone[i]; M[r * 4 + 1] = Math.round(Math.min(1, Math.max(0, edge[i])) * 255); M[r * 4 + 2] = Math.round(ao[i] * 255); M[r * 4 + 3] = plate[i]; }
  const A = (bv, ct, type, count, extra) => { acc.push(Object.assign({ bufferView: bv, componentType: ct, count, type }, extra)); return acc.length - 1; };
  const big = N > 65535, I = big ? new Uint32Array(idx) : new Uint16Array(idx);
  meshes.push({ name: li ? 'LOD' + li : 'Body', primitives: [{ attributes: {
    POSITION: A(view(E.encodeFilterExp(P, N, 12, 15, 'SharedVector'), N, 12, 'ATTRIBUTES', 'EXPONENTIAL', 34962), 5126, 'VEC3', N, { min: lo, max: hi }),
    NORMAL: A(view(E.encodeFilterOct(Q, N, 8, 12), N, 8, 'ATTRIBUTES', 'OCTAHEDRAL', 34962), 5122, 'VEC3', N, { normalized: true }),
    TEXCOORD_0: A(view(u8(U), N, 4, 'ATTRIBUTES', null, 34962), 5123, 'VEC2', N, { normalized: true }), _MAT: A(view(M, N, 4, 'ATTRIBUTES', null, 34962), 5121, 'VEC4', N) },
    indices: A(view(u8(I), I.length, big ? 4 : 2, 'TRIANGLES', null, 34963), big ? 5125 : 5123, 'SCALAR', I.length) }] }); info.push(idx.length / 3); verts.push(N + ' (' + m.n + ')');
});
const nodes = meshes.map((m, i) => ({ name: m.name, mesh: i })); nodes.push({ name: man.name, children: meshes.map((_, i) => i), extras: Object.assign({ plates: man.plates }, man.extra) });
while (len % 4) { chunks.push(Buffer.alloc(1)); len++; }
const js = { asset: { version: '2.0', generator: 'Stormrig tools/rigs' }, scene: 0, scenes: [{ nodes: [nodes.length - 1] }], nodes, meshes, accessors: acc, bufferViews: views, buffers: [{ byteLength: len }, { byteLength: fall, extensions: { EXT_meshopt_compression: { fallback: true } } }], extensionsUsed: ['EXT_meshopt_compression', 'KHR_mesh_quantization'], extensionsRequired: ['EXT_meshopt_compression', 'KHR_mesh_quantization'] };
let jb = Buffer.from(JSON.stringify(js)); jb = Buffer.concat([jb, Buffer.alloc((4 - jb.length % 4) % 4, 32)]); const bin = Buffer.concat(chunks), h = Buffer.alloc(20), h2 = Buffer.alloc(8);
h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + jb.length + bin.length, 8); h.writeUInt32LE(jb.length, 12); h.writeUInt32LE(0x4E4F534A, 16); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004E4942, 4);
fs.writeFileSync(out, Buffer.concat([h, jb, h2, bin])); console.log(path.basename(out), Math.round(fs.statSync(out).size / 1024) + ' KB', info.join(' / ') + ' tris', man.plates.length + ' plates, texture laid out again on ' + redone.join(' / ') + ', points ' + verts.join(' / '));
