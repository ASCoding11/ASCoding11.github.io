// Ironwing vehicles: move the pictures that only Medium and High draw (normal, and occlusion-roughness-metal) out of a packed
// model file into one of their own beside it, x.glb -> x.glb + x-maps.bin, so that Low, which draws neither, never fetches them.
// Nothing is packed again: every picture and every point keeps its bytes. The loader fetches the second file by itself, as an
// ordinary glTF buffer, when a material asks for one of those pictures (js/art.js takes the asking out on Low).
// pack.mjs does this to every file it writes; on its own:   node split.mjs file.glb ...
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
export function split(file) {
  const src = fs.readFileSync(file), n = src.readUInt32LE(12), J = JSON.parse(src.subarray(20, 20 + n)), bin = src.subarray(28 + n);
  if (J.buffers.some(b => b.uri)) return 0;
  const pic = t => { const T = J.textures[t.index], x = T.extensions && T.extensions.EXT_texture_webp; return J.images[x ? x.source : T.source].bufferView; }, drawn = new Set(), maps = new Set();
  for (const m of J.materials) {
    const p = m.pbrMetallicRoughness || {}; for (const t of [p.baseColorTexture, m.emissiveTexture]) if (t) drawn.add(pic(t));
    for (const t of [m.normalTexture, m.occlusionTexture, p.metallicRoughnessTexture]) if (t) maps.add(pic(t));
  }
  const out = [[], []], at = [0, 0], uri = path.basename(file, '.glb') + '-maps.bin';
  J.bufferViews.forEach((v, i) => {
    const e = (v.extensions && v.extensions.EXT_meshopt_compression) || v, k = maps.has(i) && !drawn.has(i) ? 1 : 0, o = e.byteOffset || 0, pad = -at[k] & 7;
    if (e.buffer !== 0) throw new Error(file + ': piece ' + i + ' is not in the file itself');
    out[k].push(Buffer.alloc(pad), bin.subarray(o, o + e.byteLength)); e.byteOffset = at[k] + pad; at[k] += pad + e.byteLength; if (k) e.buffer = J.buffers.length;
  });
  if (!at[1]) return 0;
  J.buffers[0].byteLength = at[0]; J.buffers.push({ uri, byteLength: at[1] });
  const js = Buffer.from(JSON.stringify(J)), a = Buffer.concat([js, Buffer.alloc(-js.length & 3, 32)]), b = Buffer.concat([...out[0], Buffer.alloc(-at[0] & 3)]), u = (...x) => { const h = Buffer.alloc(x.length * 4); x.forEach((v, i) => h.writeUInt32LE(v, i * 4)); return h; };
  fs.writeFileSync(file, Buffer.concat([u(0x46546c67, 2, 28 + a.length + b.length, a.length, 0x4e4f534a), a, u(b.length, 0x004e4942), b])); fs.writeFileSync(path.join(path.dirname(file), uri), Buffer.concat(out[1]));
  return at[1];
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) for (const f of process.argv.slice(2)) console.log(f, Math.round(split(f) / 1024) + ' KB moved out');
