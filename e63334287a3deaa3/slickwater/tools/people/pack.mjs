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
const u8 = a => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
const meshes = [], nodes = [], info = [];
for (const m of man.meshes) {
  const n = m.n, pos = at(m.at.pos, n * 3, Float32Array), nrm = at(m.at.nrm, n * 3, Float32Array), uv = at(m.at.uv, n * 2, Float32Array), mat = at(m.at.mat, n * 4, Float32Array), jnt = at(m.at.jnt, n * 4, Uint32Array), wgt = at(m.at.wgt, n * 4, Float32Array), idx = at(m.at.idx, m.tris * 3, Uint32Array);
  if (m.name === 'Far' || m.name === 'Face') brow(n, pos, nrm, mat);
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
const ibm = new Float32Array(67 * 16); man.joints.forEach((j, i) => ibm.set(j.ibm, i * 16)); const bv0 = push(ibm); views.push({ buffer: 0, byteOffset: bv0, byteLength: ibm.byteLength }); acc.push({ bufferView: views.length - 1, componentType: 5126, count: 67, type: 'MAT4' }); const ibmA = acc.length - 1;
const images = ['color', 'normal'].map(f => { const b = fs.readFileSync(`${dir}/${f}.webp`); const o = push(b); views.push({ buffer: 0, byteOffset: o, byteLength: b.length }); return { bufferView: views.length - 1, mimeType: 'image/webp', name: f }; });
man.joints.forEach((j, i) => { const n = { name: j.name, translation: j.t, rotation: j.q }; const c = man.joints.map((k, q) => k.parent === i ? q : -1).filter(q => q >= 0); if (c.length) n.children = c; nodes.push(n); });
const top = [0]; meshes.forEach((m, i) => { nodes.push({ name: m.name, mesh: i, skin: 0 }); top.push(nodes.length - 1); }); nodes.push({ name: 'Armature', children: top, extras: { h: man.height, eyes: man.eyes, hair: man.hairU || undefined, fur: man.fur || undefined, coat: man.coat || undefined } });
while (len % 4) { chunks.push(Buffer.alloc(1)); len++; }
const hair = false;
const js = { asset: { version: '2.0', generator: 'Grand Burglary tools/people', copyright: 'Body (c) 2020 Microsoft, MIT License; head: MakeHuman, CC0; face: Synthetic Identity Faces, CC BY 4.0' }, scene: 0, scenes: [{ nodes: [nodes.length - 1] }], nodes, meshes,
  materials: [{ name: 'Body', pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.9 }, normalTexture: { index: 1 } }].concat(hair ? [{ name: 'Hair', alphaMode: 'MASK', alphaCutoff: 0.4, doubleSided: true, pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.8 } }] : []),
  textures: images.map((_, i) => ({ sampler: 0, extensions: { EXT_texture_webp: { source: i } } })), images, samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], skins: [{ joints: man.joints.map((_, i) => i), inverseBindMatrices: ibmA, skeleton: 0 }],
  accessors: acc, bufferViews: views, buffers: [{ byteLength: len }, { byteLength: fall, extensions: { EXT_meshopt_compression: { fallback: true } } }], extensionsUsed: ['EXT_meshopt_compression', 'EXT_texture_webp', 'KHR_mesh_quantization'], extensionsRequired: ['EXT_meshopt_compression', 'EXT_texture_webp', 'KHR_mesh_quantization'] };
let jb = Buffer.from(JSON.stringify(js)); jb = Buffer.concat([jb, Buffer.alloc((4 - jb.length % 4) % 4, 32)]); const bin = Buffer.concat(chunks), h = Buffer.alloc(20), h2 = Buffer.alloc(8);
h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + jb.length + bin.length, 8); h.writeUInt32LE(jb.length, 12); h.writeUInt32LE(0x4E4F534A, 16); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004E4942, 4);
fs.writeFileSync(out, Buffer.concat([h, jb, h2, bin])); console.log(path.basename(out), Math.round(fs.statSync(out).size / 1024) + ' KB', info.join(', '));
