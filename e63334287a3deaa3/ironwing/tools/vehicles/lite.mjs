// Ironwing vehicles: the lighter copies that the Low quality level draws. Run it last, whenever any of the four model files
// has changed (js/art.js leaves out every list that no longer fits its model and draws the full model instead):
//   GT_MODULES=/path/to/node_modules node lite.mjs ../../assets
// It writes assets/lite.gz. A light copy has no points of its own: it is another list of triangles over the points already
// in the model file, so the paint, the pictures and the places of the moving parts are the model's. The levels say how far, in
// metres, a surface may move (pieces smaller than that go); art.js picks one so that it stays under a pixel or so.
// The file (gzip): a whole number (the length of the table), the table (JSON: { 'node|material': { v: points, i: indices of the
// full model, lv: [[indices, start, bytes], ...] } }; 0 in place of a level: no fewer triangles worth having, use the one before),
// then the lists, packed with meshoptimizer's index codec.
// needs: the same modules as pack.mjs
import path from 'path';
import fs from 'fs';
import zlib from 'zlib';
const M = process.env.GT_MODULES || path.resolve('node_modules');
const imp = (p) => import(path.join(M, p));
const { NodeIO } = await imp('@gltf-transform/core/dist/index.js');
const { ALL_EXTENSIONS } = await imp('@gltf-transform/extensions/dist/index.js');
const { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } = await imp('meshoptimizer/index.js');
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const dir = process.argv[2] || '../../assets';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

// metres of error for each level: near to far (js/art.js, LITE_AT, has the distances), and for the far copies
const SHIP = /^(carrier|destroyer|cruiser|tanker)/, AIR = /^(fighter|raider|bomber|torpedo|dive|jet|ejet|heron)_/, NOT = /^(palm|tree|bush|mun_)/;
const levels = (n) => (NOT.test(n) ? null : SHIP.test(n) ? (/_lod1/.test(n) ? [0.6] : [0.05, 0.25, 0.5]) : AIR.test(n) ? (/_lod1/.test(n) ? null : [0.012, 0.08]) : /lod1/.test(n) ? null : [0.06, 0.25]);
const TILT = 0.5, SLIDE = 0.004;      // how much a normal may turn and a picture may slide (as a share of its width) at the limit

const table = {}, chunks = []; let at = 0, full = 0, light = 0;
for (const f of ['aircraft', 'ships', 'ground', 'campaign']) {
  const doc = await io.read(path.join(dir, f + '.glb'));
  for (const node of doc.getRoot().listNodes()) {
    let named = node; while (!named.getName() && named.getParentNode()) named = named.getParentNode();      // (packing gives some pieces an unnamed node of their own)
    const mesh = node.getMesh(), name = named.getName(), lv = mesh && levels(name); if (!lv) continue;
    const scale = node.getWorldScale()[0];      // (the files keep positions as whole numbers)
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION'), nor = prim.getAttribute('NORMAL'), uv = prim.getAttribute('TEXCOORD_0'), n = pos.getCount(), idx = new Uint32Array(prim.getIndices().getArray()), v = [];
      if (idx.length < 600) continue;
      const P = new Float32Array(n * 3), A = new Float32Array(n * 5);
      for (let i = 0; i < n; i++) {
        pos.getElement(i, v); for (let c = 0; c < 3; c++) P[i * 3 + c] = v[c] * scale;
        if (nor) { nor.getElement(i, v); for (let c = 0; c < 3; c++) A[i * 5 + c] = v[c]; }
        if (uv) { uv.getElement(i, v); A[i * 5 + 3] = v[0]; A[i * 5 + 4] = v[1]; }
      }
      const e = { v: n, i: idx.length, lv: [] }; let last = idx;
      for (const err of lv) {
        const w = [err / TILT, err / TILT, err / TILT, err / SLIDE, err / SLIDE];
        let [out] = MeshoptSimplifier.simplifyWithAttributes(idx, P, 3, A, 5, w, null, 0, err, ['ErrorAbsolute', 'Prune']);
        if (out.length > last.length * 0.92) { e.lv.push(0); continue; } last = out;
        const size = n > 65535 ? 4 : 2, src = size === 4 ? new Uint32Array(out) : new Uint16Array(out);
        const b = out.length ? MeshoptEncoder.encodeIndexBuffer(new Uint8Array(src.buffer, src.byteOffset, src.byteLength), out.length, size) : new Uint8Array(0);
        e.lv.push([out.length, at, b.length]); chunks.push(Buffer.from(b)); at += b.length;
      }
      const mat = (prim.getMaterial() ? prim.getMaterial().getName() : 'paint').replace(/\.\d+$/, ''), key = name + '|' + mat;
      if (table[key]) throw new Error('two pieces called ' + key);
      full += e.i / 3; light += (e.lv[0] ? e.lv[0][0] : e.i) / 3; if (e.lv.some(Boolean)) table[key] = e;
    }
  }
}
const head = Buffer.from(JSON.stringify(table)), n = Buffer.alloc(4); n.writeUInt32LE(head.length);
const out = zlib.gzipSync(Buffer.concat([n, head, ...chunks]), { level: 9 }); fs.writeFileSync(path.join(dir, 'lite.gz'), out);
console.log(Object.keys(table).length + ' pieces, ' + Math.round(full) + ' triangles -> ' + Math.round(light) + ' at the nearest level; ' + Math.round(out.length / 1024) + ' KB');
