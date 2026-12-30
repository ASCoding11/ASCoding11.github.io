/*
 * Where the front door of each kind is, for the door that opens (js/doors.js): its outline from the side, [z, y] in metres, taken from the same lines that
 * draw its gaps and windows. Writes `door` into assets/cars/fleet.json (nothing else in there changes).        node tools/cars/doors.mjs [--list]
 */
import fs from 'fs'; import path from 'path'; import { KINDS } from './fleet.mjs'; import { Body } from './body.mjs';
const file = path.join(import.meta.dirname, '../../assets/cars/fleet.json'), all = JSON.parse(fs.readFileSync(file)), r3 = x => +x.toFixed(3);
const has = (P, z, y) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && z < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) k = !k; return k; };
const area = P => Math.abs(P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
// how high outline G is at z (its upper side)
const top = (G, z) => { let y = -1; G.forEach((p, i) => { const q = G[(i + 1) % G.length]; if ((p[0] - z) * (q[0] - z) <= 0 && p[0] !== q[0]) y = Math.max(y, p[1] + (q[1] - p[1]) * (z - p[0]) / (q[0] - p[0])); }); return y; };
for (const [k, sp] of Object.entries(KINDS)) {
  const K = all.kinds[k]; if (!K) continue; delete K.door; if (sp.built || !sp.draw || sp.water || sp.air) continue;
  const b = new Body(sp), glass = [], seams = [], side = b.side, seam = b.seam, reg = b.region; let last = null;
  b.side = o => { const v = side.call(b, o); v.raw = o.raw; last = v; return v; }; b.seam = v => { if (v.raw) seams.push(v.raw); return seam.call(b, v); }; b.region = q => { if (q.v && q.v.raw && /gloss|chrome|satin|glass/.test(q.m) && area(q.v.raw) > 0.15) glass.push(q.v.raw); return reg.call(b, q); };
  sp.draw(b); const z0 = sp.seat[2] + 0.30, y0 = sp.seat[1] + 0.22, S = seams.filter(P => has(P, z0, y0)).sort((a, c) => area(a) - area(c))[0]; if (!S) { console.log(k, 'no door'); continue; }
  const lo = Math.min(...S.map(p => p[0])), hi = Math.max(...S.map(p => p[0])), up = Math.max(...S.map(p => p[1])), G = glass.filter(P => P.some(p => p[0] > lo) && Math.min(...P.map(p => p[0])) < hi - 0.1 && top(P, z0) > y0).sort((a, c) => area(c) - area(a))[0]; let D = S.map(p => [p[0], p[1]]);
  if (up > sp.H - 0.05 && G) {   // the gap runs on up over the roof there: the door ends at its window's frame
    const low = D.filter(p => p[1] < sp.H - 0.05), rear = low.filter(p => p[0] < (lo + hi) / 2), z1 = Math.min(...rear.map(p => p[0])), F = 0.035, cut = [z1, top(G, z1) + F], g = G.map(p => [p[0], p[1]]), i0 = g.reduce((m, p, i) => p[0] > g[m][0] ? i : m, 0), arc = [];
    for (let i = 0; i < g.length; i++) { const p = g[(i0 + i) % g.length]; if (p[0] <= z1 + 0.05 || i && p[1] < y0 + 0.25 && p[1] < g[i0][1]) break; arc.push(i ? [p[0] + F * 0.6, p[1] + F] : [p[0] + 0.03, p[1]]); }
    const front = low.filter(p => p[0] >= (lo + hi) / 2).sort((a, c) => a[1] - c[1]), back = rear.sort((a, c) => c[1] - a[1]); D = [...front.filter(p => p[1] < arc[0][1] - 0.01), ...arc, cut, ...back];
  }
  const front = sp.wb / 2 + sp.nose - 0.60; D = D.map(p => [Math.min(p[0], front), p[1]]);   // (short noses: not the lamps too)
  K.door = D.map(p => [r3(p[0]), r3(p[1])]); delete K.belt;
  if (G) { const zm = lo + (hi - lo) * 0.35, ys = []; G.forEach((p, i) => { const q = G[(i + 1) % G.length]; if ((p[0] - zm) * (q[0] - zm) <= 0 && p[0] !== q[0]) ys.push(p[1] + (q[1] - p[1]) * (zm - p[0]) / (q[0] - p[0])); }); if (ys.length) K.belt = r3(Math.min(...ys)); }   // (where its window begins)
  console.log(k, K.belt, JSON.stringify(K.door));
}
if (!process.argv.includes('--list')) fs.writeFileSync(file, JSON.stringify(all));
