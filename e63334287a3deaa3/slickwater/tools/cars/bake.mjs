/*
 * Makes assets/cars/<kind>.bin from the designs in fleet.mjs, and puts what the game must know about each into assets/cars/fleet.json.
 *   node tools/cars/bake.mjs saloon cab       (needs meshoptimizer: see README.md)        --fast: rough shade, for trying a shape out
 * A file is gzip of ten shapes: for each level (0 near ... 3 far) an opaque and a clear one, then the wheel at two levels. Each is a set of
 * lists, one number of every corner after another: x, y, z (1/4096 m) and the normal as steps in 16 bits, high bytes first then low bytes;
 * material, gap, shade and part as bytes; then the triangles' corners. fleet.json says how many of each; shapes() in js/cars.js reads them.
 */
import fs from 'fs'; import zlib from 'zlib'; import path from 'path';
import { MeshoptEncoder } from 'meshoptimizer'; import { KINDS } from './fleet.mjs'; import { Body } from './body.mjs'; import { Bag, place, onSurface } from './parts.mjs'; import { wheel, farWheel } from './wheels.mjs'; import { TABLE, ID, CLEAR } from './materials.mjs';
import { add, sub, cross, dot, unit, len, lerp, clamp, weld, simplify, compact, occlude, Outline, onto } from './kit.mjs';
import { fit, inside } from './fit.mjs';
await MeshoptEncoder.ready; const OUT = path.join(import.meta.dirname, '../../assets/cars/'), fast = process.argv.includes('--fast'), want = process.argv.slice(2).filter(a => a[0] !== '-');
const SWAP = { indL: 'indR', indR: 'indL', sirenred: 'sirenblue', sirenblue: 'sirenred' }, SW = { 3: 4, 5: 6, 7: 8 };
export function mirror(L) { const f = p => [-p[0], p[1], p[2]]; return L.concat(L.map(t => Object.assign({}, t, { p: [f(t.p[0]), f(t.p[2]), f(t.p[1])], n: [f(t.n[0]), f(t.n[2]), f(t.n[1])], s: t.s && [t.s[0], t.s[2], t.s[1]], m: SWAP[t.m] || t.m, w: SW[t.w] || t.w }))); }
const num = L => L.map(t => ({ p: t.p, n: t.n, m: ID[t.m], s: t.s || [1, 1, 1], w: t.w || 0 })), tris = M => { const o = []; for (let i = 0; i < M.i.length; i += 3) { const v = [0, 1, 2].map(k => M.v[M.i[i + k]]); o.push({ p: v.map(q => q.p), n: v.map(q => q.n), m: v[0].m, s: v.map(q => q.s), w: v[0].w }); } return o; };
const isClear = t => CLEAR.has(t.m);

function levels(sp, near, far, W3, W4) {   // near: { half, both } triangles with everything; far: what is worth keeping from a distance
  const out = [];
  const T = sp.tris || [24000, 6000, 1700, 260], E = [0.0013 * (sp.loose || 1), 0.008 * Math.sqrt(sp.loose || 1), 0.03, 0.20];   // (loose: big plain trucks can do with fewer triangles than a saloon's curves)
  for (let l = 0; l < 4; l++) {
    const src = l === 0 ? near : far; let half = src.half, both = src.both;
    if (l >= 2) {   // the skin before anything was sunk into it, with fewer kinds of stuff on it: nothing left to tear
      const F3 = { chrome: 'farglass', gloss: 'farglass', satin: 'hole', reflex: 'paint', under: 'clad', decal: 'paint', tailred: 'tailred' }, out = t => { let m = t.m; if (m === 'lens' || m === 'lensred' || t.lens) return []; if (t.wall && !(m === 'well' && l === 2)) { if (m !== 'well' || t.n[0][0] < 0.9) return []; } if (m === 'glass' || m === 'privacy') m = 'farglass'; if (m === 'bowl') m = 'farlamp'; if (l > 2 && t.q && F3[m]) m = F3[m]; return [Object.assign({}, t, { m, p: t.q || t.p, s: [1, 1, 1] })]; };
      half = half.filter(t => !t.inner).flatMap(out); both = both.filter(t => !t.inner).flatMap(out); if (l > 2) { half = half.filter(t => t.q || t.big); both = both.filter(t => t.q || t.big || t.m === 'plate'); }
    }
    const kept = L => L.filter(t => l < 2 ? t.keep : l < 3 && t.keep === 2); half = half.filter(t => !t.keep);   // (keep 2: letters so big that they are what you know it by from a street away)
     const letters = kept(both); both = both.filter(t => !t.keep); const go = (L, tgt) => { if (!L.length) return []; const M = weld(num(L)); return tris(simplify(M, Math.max(60, tgt), E[l], { normal: [0.012, 0.03, 0.03, 0.05][l], seam: [0.1, 0.1, 0, 0][l], corners: l === 2 ? 0.03 : 0, flags: l >= 2 ? ['Prune'] : [] })); };
    const tot = half.length * 2 + both.length, hO = half.filter(t => !isClear(t)), hC = half.filter(isClear), bO = both.filter(t => !isClear(t)), bC = both.filter(isClear); const k = Math.min(1, T[l] / tot);
    const O = back(mirror(name(go(hO, hO.length * k)))).concat(go(bO, bO.length * k), num(letters)), C = back(mirror(name(go(hC, hC.length * Math.min(1, k * 1.4))))).concat(bC.length ? go(bC, bC.length) : []);
    if (l >= 2) for (const a of sp.wheelAt || axles(sp)) for (const t of tris(l > 2 ? W4 : W3)) O.push(sp.air ? rotor(a, t) : Object.assign({}, t, { p: t.p.map(p => [a[0] < 0 ? a[0] - p[0] : a[0] + p[0], a[1] + p[1], a[0] < 0 ? a[2] - p[2] : a[2] + p[2]]), n: t.n.map(n => a[0] < 0 ? [-n[0], n[1], -n[2]] : n) }));
    out.push([weld(O), weld(C)]);
  }
  return out;
}
// a helicopter's rotor (scale a[3]) where it belongs: lying flat on the mast (a[4]), or upright on the tail
function rotor(a, t) { const f = p => a[4] ? [-p[1], p[0], p[2]] : p; return Object.assign({}, t, { p: t.p.map(p => { const q = f(p); return [a[0] + q[0] * a[3], a[1] + q[1] * a[3], a[2] + q[2] * a[3]]; }), n: t.n.map(f) }); }
// where the wheels are: [x, y, z] of each one's middle
function axles(sp) { const x = sp.track / 2, L = []; for (const z of sp.axles || [sp.wb / 2, -sp.wb / 2]) L.push([x, sp.R, z], [-x, sp.R, z]); return L; }
const NM = TABLE.map(t => t[0]), name = L => L.map(t => Object.assign(t, { m: NM[t.m] })), back = L => L.map(t => Object.assign(t, { m: ID[t.m] }));

// numbers are stored as steps from the one before, all high bytes then all low bytes: gzip then takes them to about half
function planes(A) { const n = A.length, b = Buffer.alloc(n * 2); let q = 0; for (let i = 0; i < n; i++) { let d = (A[i] - q) & 65535; q = A[i]; d = d & 32768 ? ((65535 - d) << 1 | 1) & 65535 : d << 1; b[i] = d >> 8; b[n + i] = d & 255; } return b; }
function pack(M) {
  const I0 = new Uint32Array(M.i), [remap, n] = MeshoptEncoder.reorderMesh(I0, true, true), V = new Array(n), c16 = x => clamp(Math.round(x), -32767, 32767); M.v.forEach((v, i) => { if (remap[i] < n) V[remap[i]] = v; });
  if (n > 65535) throw new Error('too many corners in one shape: ' + n);
  const L = []; for (let k = 0; k < 3; k++) L.push(planes(V.map(v => c16(v.p[k] * 4096)))); for (let k = 0; k < 3; k++) L.push(planes(V.map(v => Math.round(v.n[k] * 1023) * 32)));
  L.push(Buffer.from(V.map(v => v.m)), Buffer.from(V.map(v => clamp(Math.round(v.s * 31) * 8.226, 0, 255))), Buffer.from(V.map(v => clamp(Math.round((v.ao == null ? 1 : v.ao) * 85) * 3, 0, 255))), Buffer.from(V.map(v => v.w || 0)));
  const top = []; let hi = 0; for (const k of I0) { top.push((hi - k) & 65535); if (k === hi) hi++; } L.push(planes2(top)); return { bufs: L, n, i: I0.length };
}
function planes2(A) { const n = A.length, b = Buffer.alloc(n * 2); for (let i = 0; i < n; i++) { b[i] = A[i] >> 8; b[n + i] = A[i] & 255; } return b; }   // (corners: how far back from the newest one)
function write(kind, geos) { const L = [], meta = geos.map(M => { const p = pack(M); L.push(...p.bufs); return [p.n, p.i]; }), raw = Buffer.concat(L), z = zlib.gzipSync(raw, { level: 9 }); fs.writeFileSync(OUT + kind + '.bin', z); return { meta, kb: Math.round(z.length / 1024) }; }

const file = OUT + 'fleet.json'; fs.mkdirSync(OUT, { recursive: true });
const save = (k, o) => { let all = { mats: TABLE, kinds: {} }; try { all = JSON.parse(fs.readFileSync(file)); } catch (e) { } all.mats = TABLE; for (const q of ['door', 'belt', 'loose']) if (all.kinds[k] && all.kinds[k][q] && o[q] == null) o[q] = all.kinds[k][q]; /* (doors.mjs and loose.mjs wrote those) */ all.kinds[k] = o; const order = Object.keys(KINDS); all.kinds = Object.fromEntries(order.filter(x => all.kinds[x]).map(x => [x, all.kinds[x]])); fs.writeFileSync(file + process.pid, JSON.stringify(all)); fs.renameSync(file + process.pid, file); };
for (const kind of want.length ? want : Object.keys(KINDS)) {
  const t0 = Date.now(), sp = KINDS[kind], b = sp.built ? { tris: [] } : new Body(sp); if (!sp.built) { if (sp.draw) sp.draw(b); b.make((fast ? 0.02 : 0.014) * (sp.cell || 1)); } const t1 = Date.now();
  const w = Object.assign({ R: sp.R, w: sp.wide }, sp.wheel), rm = l => sp.rim ? sp.rim(l) : l ? farWheel(w, l === 3 ? 3 : undefined) : wheel(w), W = weld(num(rm(0))), W2 = sp.rim ? weld(num(rm(1))) : simplify(W, 800, 0.012, { normal: 0.008, flags: ['Prune'] }), W3 = weld(num(rm(2))); for (const q of [W, W2, W3]) occlude(q, q, { rays: fast ? 10 : 40, far: 0.35 });
  const near = fit(b, sp, 1), far = fit(b, sp, 0), L = levels(sp, near, far, W3, weld(num(rm(3)))), t2 = Date.now();
  // the shade every corner stands in, from the car itself and the road under it
  const FLAT = new Set(['decal', 'decalw', 'navy', 'ink', 'band', 'cream', 'pink', 'tagviolet', 'tagsilver', 'teal'].map(m => ID[m])), solidM = n => { const M = L[n][0], i = []; for (let k = 0; k < M.i.length; k += 3) if (!FLAT.has(M.v[M.i[k]].m)) i.push(M.i[k], M.i[k + 1], M.i[k + 2]); return compact({ v: M.v, i }); };   // (writing shades nothing)
  L.forEach((l, i) => { if (l[0].v.length) occlude(l[0], solidM(i), { rays: fast ? 12 : i ? 40 : 56, far: 1.3 }); if (l[1].v.length) l[1].v.forEach(v => { v.ao = 1; }); });
  const PN = new Set([ID.plateno, ID.platetaxi, ID.platecity]); for (const l of L) for (const e of [-1, 1]) { const Q = l[0].v.filter(v => PN.has(v.m) && v.p[2] * e > 0), y = Q.map(v => v.p[1]), lo = Math.min(...y), hi = Math.max(...y); Q.forEach(v => { v.ao = v.p[1] > (lo + hi) / 2 ? 1 : 0; }); }
  if (!sp.water && !sp.air) L.forEach((l, i) => { l[1] = under(l[1], sp, i); });
  const geos = [].concat(...L, [W, W2]), r = write(kind, geos);
  save(kind, { name: sp.name, color: sp.color, W: sp.W, H: sp.H, L: +(sp.wb + sp.nose + sp.tail).toFixed(3), oz: +((sp.nose - sp.tail) / 2).toFixed(3), wb: sp.wb, axles: sp.axles, R: sp.R, wide: sp.wide, track: sp.track, seat: sp.seat, wheelAt: sp.wheelAt || axles(sp), twin: sp.twin, any: sp.any, water: sp.water, air: sp.air, geo: r.meta, kb: r.kb, exhaust: sp.exhaustAt, box: sp.box });
  console.log(kind, 'carve', t1 - t0, 'simplify', t2 - t1, 'shade', Date.now() - t2, 'ms;', r.kb + ' KB; triangles', geos.map(g => g.i.length / 3).join(' '));
}
// a soft dark shape on the road under the car, part of the clear pass
function under(M, sp, l) {
  if (l > 2) { const z0 = -sp.wb / 2 - sp.tail, z1 = sp.wb / 2 + sp.nose, x = sp.W / 2, v = [[0, (z0 + z1) / 2, 1], [-x - 0.1, z0 - 0.1, 0.5], [x + 0.1, z0 - 0.1, 0.5], [x + 0.1, z1 + 0.1, 0.5], [-x - 0.1, z1 + 0.1, 0.5]].map(p => ({ p: [p[0], 0.012, p[1]], n: [0, 1, 0], m: ID.shade, s: 1, w: 0, ao: p[2] * 0.86 })); return { v, i: [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4] }; }
  const v = M.v.slice(), ix = M.i.slice(), n0 = v.length, z0 = -sp.wb / 2 - sp.tail, z1 = sp.wb / 2 + sp.nose, x1 = sp.W / 2, xs = [-x1 - 0.22, -x1 + 0.02, -x1 * 0.6, 0, x1 * 0.6, x1 - 0.02, x1 + 0.22], zs = [z0 - 0.25, z0 + 0.12, z0 + 0.7, 0, z1 - 0.7, z1 - 0.12, z1 + 0.25];
  zs.forEach((z, j) => xs.forEach((x, i) => { const e = i === 0 || i === 6 || j === 0 || j === 6, m = i === 1 || i === 5 || j === 1 || j === 5; v.push({ p: [x, 0.012, z], n: [0, 1, 0], m: ID.shade, s: 1, w: 0, ao: e ? 0 : m ? 0.50 : 0.86 }); }));
  for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const a = n0 + j * 7 + i; ix.push(a, a + 7, a + 1, a + 1, a + 7, a + 8); } return { v, i: ix };
}
