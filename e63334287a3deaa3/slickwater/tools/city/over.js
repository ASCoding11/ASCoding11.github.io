/*
 * A building belongs to the tile its middle is in, but many reach over its edge. This writes assets/city/over.bin: the roofs of other
 * tiles' buildings that lie in each tile, for its height picture (sun shadows, roofs to stand on). Run it whenever the tiles change:
 *   node tools/city/over.js
 * The file, gzipped: for each tile { i8 x, i8 z, u32 bytes that follow, u16 number of roofs, roofs }, a roof { i8 x, i8 z: its own tile, from
 * this one, u16 its building's number there, i16 x, i16 z: the building's middle in 1/8 m from the middle of this tile, u16 height in 1/64 m,
 * u16 number of spans, spans { u8 z, u8 x, u8 length - 1 } }
 */
const fs = require('fs'), zlib = require('zlib'), path = require('path'), R = path.join(__dirname, '../..'), dir = path.join(R, 'assets/city/t'), Q = 1 / 64, P = 160;
global.self = global; global.importScripts = () => {}; global.onmessage = null; (0, eval)(fs.readFileSync(path.join(R, 'js/city/worker.js'), 'utf8').replace("'use strict';", ''));
const out = new Map();
for (const f of fs.readdirSync(dir)) {
  const b = zlib.gunzipSync(fs.readFileSync(path.join(dir, f))), t = unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), [tx, tz] = f.replace('.bin', '').split('_').map(Number); let rv = 0, ri = 0, r = 0, at = 0;
  for (let h = 0; h < t.n_bI; h++) {
    const nw = t.bC[h * 2]; let mx = 0, mz = 0; for (let i = at; i < at + nw; i++) { mx += t.wX[i * 4]; mz += t.wX[i * 4 + 1]; } at += nw; mx = nw ? mx / nw * Q : 0; mz = nw ? mz / nw * Q : 0;
    for (let e = 0; e < t.bC[h * 2 + 1]; e++, r++) {
      const n = t.rC[r * 2], m = t.rC[r * 2 + 1], y = t.rY[r]; let far = false; for (let j = 0; j < n; j++) if (Math.abs(t.rX[(rv + j) * 2]) > 8192 || Math.abs(t.rX[(rv + j) * 2 + 1]) > 8192) far = true;
      const cells = new Map();
      if (far) for (let j = 0; j < m; j += 3) {
        const p = [0, 1, 2].map(k => { const a = (rv + t.rI[ri + j + k]) * 2; return [t.rX[a] * Q + 127.5, t.rX[a + 1] * Q + 127.5]; });
        for (let z = Math.max(-P, Math.ceil(Math.min(p[0][1], p[1][1], p[2][1]))); z <= Math.min(255 + P, Math.floor(Math.max(p[0][1], p[1][1], p[2][1]))); z++) {
          let lo = 1e9, hi = -1e9; for (let q = 0; q < 3; q++) { const [px, pz] = p[q], [qx, qz] = p[(q + 1) % 3]; if ((pz <= z && qz >= z) || (qz <= z && pz >= z)) { if (Math.abs(qz - pz) < 1e-6) { lo = Math.min(lo, px, qx); hi = Math.max(hi, px, qx); } else { const k = px + (qx - px) * (z - pz) / (qz - pz); lo = Math.min(lo, k); hi = Math.max(hi, k); } } }
          for (let x = Math.max(-P, Math.ceil(lo)); x <= Math.min(255 + P, hi); x++) {
            if (x >= 0 && x < 256 && z >= 0 && z < 256) continue; const k = (tx + Math.floor(x / 256)) + '_' + (tz + Math.floor(z / 256)); let c = cells.get(k); if (!c) cells.set(k, c = new Set()); c.add((z & 255) * 256 + (x & 255));
          }
        }
      }
      for (const [k, c] of cells) {
        const [ux, uz] = k.split('_').map(Number), l = [...c].sort((a, b) => a - b), s = []; for (let i = 0; i < l.length;) { let j = i + 1; while (j < l.length && l[j] === l[j - 1] + 1 && (l[j] & 255)) j++; s.push([l[i] >> 8, l[i] & 255, j - i - 1]); i = j; }
        let g = out.get(k); if (!g) out.set(k, g = []); g.push({ dx: tx - ux, dz: tz - uz, b: h, x: mx + (tx - ux) * 256, z: mz + (tz - uz) * 256, y, s });
      }
      rv += n; ri += m;
    }
  }
}
const parts = []; let nt = 0, nr = 0;
for (const [k, g] of [...out].sort()) {
  if (!fs.existsSync(path.join(dir, k + '.bin'))) continue; nt++; nr += g.length; const [tx, tz] = k.split('_').map(Number), size = 2 + g.reduce((a, q) => a + 12 + q.s.length * 3, 0), b = Buffer.alloc(6 + size); let o = 6;
  b.writeInt8(tx, 0); b.writeInt8(tz, 1); b.writeUInt32LE(size, 2); b.writeUInt16LE(g.length, o); o += 2;
  for (const q of g) { b.writeInt8(q.dx, o); b.writeInt8(q.dz, o + 1); b.writeUInt16LE(q.b, o + 2); b.writeInt16LE(Math.round(q.x * 8), o + 4); b.writeInt16LE(Math.round(q.z * 8), o + 6); b.writeUInt16LE(q.y, o + 8); b.writeUInt16LE(q.s.length, o + 10); o += 12; for (const s of q.s) { b[o++] = s[0]; b[o++] = s[1]; b[o++] = s[2]; } }
  parts.push(b);
}
const z = zlib.gzipSync(Buffer.concat(parts), { level: 9 }); fs.writeFileSync(path.join(R, 'assets/city/over.bin'), z); console.log(nt, 'tiles', nr, 'roofs', (z.length / 1024).toFixed(0) + ' kB');
