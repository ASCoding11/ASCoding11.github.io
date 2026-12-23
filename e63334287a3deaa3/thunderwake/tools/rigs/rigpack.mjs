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
const u8 = a => new Uint8Array(a.buffer, a.byteOffset, a.byteLength); const meshes = [], info = [];
man.lods.forEach((m, li) => {
  const n0 = m.n, pos = at(m.at.pos, n0 * 3, Float32Array), nrm = at(m.at.nrm, n0 * 3, Float32Array), uv = at(m.at.uv, n0 * 2, Float32Array), zone = at(m.at.zone, n0, Uint32Array), edge = at(m.at.edge, n0, Float32Array), ao = at(m.at.ao, n0, Float32Array), plate = at(m.at.plate, n0, Uint32Array), idx = at(m.at.idx, m.tris * 3, Uint32Array);
  const [remap, N] = E.reorderMesh(idx, true, true); const P = new Float32Array(N * 3), Q = new Float32Array(N * 4), U = new Uint16Array(N * 2), M = new Uint8Array(N * 4), lo = [99, 99, 99], hi = [-99, -99, -99];
  for (let i = 0; i < n0; i++) { const r = remap[i]; if (r === 0xffffffff) continue;
    for (let c = 0; c < 3; c++) { P[r * 3 + c] = pos[i * 3 + c]; Q[r * 4 + c] = nrm[i * 3 + c]; lo[c] = Math.min(lo[c], pos[i * 3 + c]); hi[c] = Math.max(hi[c], pos[i * 3 + c]); }
    for (let c = 0; c < 2; c++) U[r * 2 + c] = Math.round((((uv[i * 2 + c] % 16) + 16) % 16) / 16 * 65535);
    M[r * 4] = zone[i]; M[r * 4 + 1] = Math.round(Math.min(1, Math.max(0, edge[i])) * 255); M[r * 4 + 2] = Math.round(ao[i] * 255); M[r * 4 + 3] = plate[i]; }
  const A = (bv, ct, type, count, extra) => { acc.push(Object.assign({ bufferView: bv, componentType: ct, count, type }, extra)); return acc.length - 1; };
  const big = N > 65535, I = big ? new Uint32Array(idx) : new Uint16Array(idx);
  meshes.push({ name: li ? 'LOD' + li : 'Body', primitives: [{ attributes: {
    POSITION: A(view(E.encodeFilterExp(P, N, 12, 15, 'SharedVector'), N, 12, 'ATTRIBUTES', 'EXPONENTIAL', 34962), 5126, 'VEC3', N, { min: lo, max: hi }),
    NORMAL: A(view(E.encodeFilterOct(Q, N, 8, 12), N, 8, 'ATTRIBUTES', 'OCTAHEDRAL', 34962), 5122, 'VEC3', N, { normalized: true }),
    TEXCOORD_0: A(view(u8(U), N, 4, 'ATTRIBUTES', null, 34962), 5123, 'VEC2', N, { normalized: true }), _MAT: A(view(M, N, 4, 'ATTRIBUTES', null, 34962), 5121, 'VEC4', N) },
    indices: A(view(u8(I), I.length, big ? 4 : 2, 'TRIANGLES', null, 34963), big ? 5125 : 5123, 'SCALAR', I.length) }] }); info.push(idx.length / 3);
});
const nodes = meshes.map((m, i) => ({ name: m.name, mesh: i })); nodes.push({ name: man.name, children: meshes.map((_, i) => i), extras: Object.assign({ plates: man.plates }, man.extra) });
while (len % 4) { chunks.push(Buffer.alloc(1)); len++; }
const js = { asset: { version: '2.0', generator: 'Thunderwake tools/rigs' }, scene: 0, scenes: [{ nodes: [nodes.length - 1] }], nodes, meshes, accessors: acc, bufferViews: views, buffers: [{ byteLength: len }, { byteLength: fall, extensions: { EXT_meshopt_compression: { fallback: true } } }], extensionsUsed: ['EXT_meshopt_compression', 'KHR_mesh_quantization'], extensionsRequired: ['EXT_meshopt_compression', 'KHR_mesh_quantization'] };
let jb = Buffer.from(JSON.stringify(js)); jb = Buffer.concat([jb, Buffer.alloc((4 - jb.length % 4) % 4, 32)]); const bin = Buffer.concat(chunks), h = Buffer.alloc(20), h2 = Buffer.alloc(8);
h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + jb.length + bin.length, 8); h.writeUInt32LE(jb.length, 12); h.writeUInt32LE(0x4E4F534A, 16); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004E4942, 4);
fs.writeFileSync(out, Buffer.concat([h, jb, h2, bin])); console.log(path.basename(out), Math.round(fs.statSync(out).size / 1024) + ' KB', info.join(' / ') + ' tris', man.plates.length + ' plates');
