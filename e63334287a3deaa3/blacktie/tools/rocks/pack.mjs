/* Step 2 of 2: thins the rocks read.py wrote to four levels of detail and packs them into one small file for js/rocks.js.

     MESHOPT_DIR=<folder with node_modules/meshoptimizer> node pack.mjs <work folder> <blacktie/assets/rocks.bin>

   The file: 4 bytes, the length of a JSON header; the header; then the arrays. For every rock and level: positions
   (three signed 16-bit numbers, times `s`), then normals (three signed bytes), then two bytes: how open the hollow is, and
   how light the stone is (128: average), then 16-bit indices. An open face gets walls running back from its edge into the
   hill, so it reads as solid stone from any side. */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { MeshoptSimplifier } = createRequire(path.join(process.env.MESHOPT_DIR, 'x.js'))('meshoptimizer');
await MeshoptSimplifier.ready;
const [work, out] = process.argv.slice(2), index = JSON.parse(fs.readFileSync(path.join(work, 'index.json')));
const TRIS = { face: [4200, 1300, 380, 110], stone: [1100, 420, 150, 48] };
const rd = (f, C) => { const b = fs.readFileSync(path.join(work, f)); return new C(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const head = [], parts = []; let at = 0;
const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = at; parts.push(b); at += b.length; if (at & 3) { parts.push(Buffer.alloc(4 - (at & 3))); at += 4 - (at & 3); } return o; };
for (const r of index) {
  const P = rd(r.name + '.pos', Float32Array), I = rd(r.name + '.idx', Uint32Array), V = rd(r.name + '.val', Float32Array), n = P.length / 3;
  // normals of the full scan, by area
  const N = new Float32Array(n * 3);
  for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { N[q] += x; N[q + 1] += y; N[q + 2] += z; } }
  const lods = [];
  let src = I;
  for (const want of TRIS[r.kind]) {
    const [idx, err] = MeshoptSimplifier.simplify(src, P, 3, want * 3, 1); src = idx;
    // every full-size vertex gives its light and shade to the nearest vertex that is left, so a coarse level keeps the
    // average of what it stands for and not one grain of it
    const left = [...new Set(idx)], id = new Map(left.map((v, i) => [v, i])), m = left.length, cell = 24 / Math.sqrt(m), grid = new Map(), key = (x, y, z) => Math.floor(x / cell) * 73856093 ^ Math.floor(y / cell) * 19349663 ^ Math.floor(z / cell) * 83492791;
    left.forEach((v, i) => { const k = key(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); grid.has(k) ? grid.get(k).push(i) : grid.set(k, [i]); });
    const nn = new Float64Array(m * 3), ao = new Float64Array(m), lu = new Float64Array(m), w = new Float64Array(m), skip = Math.max(1, Math.floor(n / 90000));
    for (let v = 0; v < n; v += skip) {
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let best = -1, bd = 1e9;
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const g = grid.get(key(x + i * cell, y + j * cell, z + k * cell)); if (g) for (const q of g) { const o = left[q] * 3, d = (P[o] - x) ** 2 + (P[o + 1] - y) ** 2 + (P[o + 2] - z) ** 2; if (d < bd) { bd = d; best = q; } } }
      if (best < 0) continue; const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; nn[best * 3] += N[v * 3] / l; nn[best * 3 + 1] += N[v * 3 + 1] / l; nn[best * 3 + 2] += N[v * 3 + 2] / l; ao[best] += V[v * 2]; lu[best] += V[v * 2 + 1]; w[best]++;
    }
    const pos = [], nrm = [], val = [], ix = [...idx].map(v => id.get(v));
    left.forEach((v, i) => { pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); const own = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], ol = Math.hypot(...own) || 1, k = w[i] ? 1 : 0; nrm.push(nn[i * 3] / (w[i] || 1) + own[0] / ol * (k ? .25 : 1), nn[i * 3 + 1] / (w[i] || 1) + own[1] / ol * (k ? .25 : 1), nn[i * 3 + 2] / (w[i] || 1) + own[2] / ol * (k ? .25 : 1)); val.push(w[i] ? ao[i] / w[i] : V[v * 2], w[i] ? lu[i] / w[i] : V[v * 2 + 1]); });
    let walls = 0;
    if (r.kind === 'face') {   // the walls: from every open edge back into the hill
      const seen = new Map(); for (let i = 0; i < ix.length; i += 3) for (const [a, b] of [[ix[i], ix[i + 1]], [ix[i + 1], ix[i + 2]], [ix[i + 2], ix[i]]]) { const k = a < b ? a + '_' + b : b + '_' + a; seen.has(k) ? seen.set(k, null) : seen.set(k, [a, b]); }
      for (const e of seen.values()) { if (!e) continue; const [a, b] = e, A = pos.slice(a * 3, a * 3 + 3), B = pos.slice(b * 3, b * 3 + 3); let ex = B[1] - A[1], ey = A[0] - B[0]; const l = Math.hypot(ex, ey); if (l < 1e-4) continue; ex /= l; ey /= l; const o = pos.length / 3;
        for (const [q, back] of [[A, 0], [B, 0], [B, 1], [A, 1]]) { pos.push(q[0] - (back ? ex * .5 : 0), q[1] - (back ? ey * .5 : 0), back ? Math.min(q[2] - 1.2, -3.2) : q[2]); nrm.push(ex, ey, back ? 0 : .35); val.push(back ? .4 : .8, 1); }
        ix.push(o + 1, o, o + 3, o + 1, o + 3, o + 2); walls += 2; }
    }
    const top = Math.max(...pos.map(Math.abs)), s = top / 32767, L = pos.length / 3; if (L > 65535) throw new Error('too many');
    lods.push({ n: L, i: ix.length, s, p: put(Int16Array.from(pos, v => Math.round(v / s))), q: put(Int8Array.from(nrm.flatMap((v, i) => i % 3 ? [] : [nrm[i], nrm[i + 1], nrm[i + 2]].map((c, _, a) => Math.round(c / (Math.hypot(...a) || 1) * 127))))), v: put(Uint8Array.from(val, (v, i) => i % 2 ? Math.max(0, Math.min(255, v * 128)) : Math.max(0, Math.min(255, v * 255)))), x: put(Uint16Array.from(ix)) });
    console.log(r.name, 'level', lods.length - 1, idx.length / 3, '+', walls, 'triangles,', L, 'vertices, off by', (err * 100).toFixed(1) + '%');
  }
  head.push({ name: r.name, kind: r.kind, lods });
}
let H = Buffer.from(JSON.stringify(head)); while ((H.length + 4) & 3) H = Buffer.concat([H, Buffer.from(' ')]);
const len = Buffer.alloc(4); len.writeUInt32LE(H.length); fs.writeFileSync(out, Buffer.concat([len, H, ...parts])); console.log((fs.statSync(out).size / 1024).toFixed(0), 'KB');
