/*
 * Where the land is cut off (north z -5376, east x 4864, south z 7168): what shuts it, and the houses across the way.   node tools/yards/edge.js [cache folder]
 * Writes assets/yards/edge.json for js/city/edges.js:
 *   lots: { "tx_tz": [c, x, z, yaw, hx, hz, sides ...] }  as in lots.json. The line runs IN metres inside the cut. c 200: open ground (a fence), 201: a street (closed for a reason);
 *         202: a street that lies along the cut (stays open: its far kerb is walled off). z+ looks back into the city
 *   houses: { N, E, S: [u, w, d, h (1/4 m), donor ...] }  along the cut, u from its start; donors: [style, tint, seed, flags, floor, ground floor, floors, roof, front's wall flags]
 *   block: the streets' pieces that reach past the line: no traffic there
 */
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), G = path.join(__dirname, '../..'), g = require('./ground')(process.argv[2]), IN = 14;
const LINES = { N: { n: 6656, at: (u, v) => [-1792 + u, -5376 + v], yaw: 0 }, E: { n: 12544, at: (u, v) => [4864 - v, -5376 + u], yaw: -Math.PI / 2 }, S: { n: 6656, at: (u, v) => [-1792 + u, 7168 - v], yaw: Math.PI } };
// ---- the real buildings near the cut
const ctx = { self: {}, console, TextDecoder }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(G + '/js/city/worker.js', 'utf8').replace("'use strict';", ''), ctx);
const near = { N: [], E: [], S: [] }, donors = [], donorAt = new Map(), hist = {};
for (const f of fs.readdirSync(G + '/assets/city/t')) {
  const m = f.match(/^(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const tx = +m[1], tz = +m[2], sides = []; if (tz < -19) sides.push('N'); if (tx > 16) sides.push('E'); if (tz > 25) sides.push('S'); if (!sides.length) continue;
  const b = zlib.gunzipSync(fs.readFileSync(G + '/assets/city/t/' + f)), t = ctx.unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); let at = 0;
  for (let i = 0; i < t.n_bI; i++) {
    const n = t.bC[i * 2]; let best = null, x = 0, z = 0; for (let w = at; w < at + n; w++) { const L = Math.hypot(t.wX[w * 4 + 2] - t.wX[w * 4], t.wX[w * 4 + 3] - t.wX[w * 4 + 1]) / 64; x += t.wX[w * 4] / 64; z += t.wX[w * 4 + 1] / 64; const F = t.wF[w]; hist[F] = (hist[F] || 0) + 1; if ((F & 1) && (!best || L > best.L)) best = { L, F }; } at += n; if (!n || !best || best.L < 4.5 || best.L > 46) continue;
    const h = t.bH[i * 2 + 1] / 64; if (h < 5 || h > 45) continue; const I = [...t.bI.slice(i * 8, i * 8 + 8), best.F]; for (const s of sides) near[s].push({ x: x / n + tx * 256 + 128, z: z / n + tz * 256 + 128, w: best.L, h, I });
  }
}
console.log('wall flags', JSON.stringify(hist), 'donors', near.N.length, near.E.length, near.S.length);
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, houses = {}, lots = {}, tally = { 200: 0, 201: 0, 202: 0 };
for (const s in LINES) {
  const L = LINES[s], open = u => { for (const v of [1, 6, IN, 30]) { const c = g.at(...L.at(u + 0.5, v + 0.5)); if (c !== 255) return true; } return false; }, H = houses[s] = [];
  // the houses: wherever there is land inside
  for (let u = 0; u < L.n;) {
    if (!open(u)) { u += 4; continue; } const [x, z] = L.at(u, 0), P = near[s].map(q => [Math.hypot(q.x - x, q.z - z), q]).sort((a, b) => a[0] - b[0]).slice(0, 14), q = P[Math.floor(rnd() * P.length)][1], w = Math.round(Math.max(5, Math.min(44, q.w)) * 4) / 4, k = q.I.join(); if (!donorAt.has(k)) { donorAt.set(k, donors.length); donors.push(q.I); }
    H.push(+u.toFixed(2), w, 11 + Math.round(rnd() * 5), Math.round(q.h * 4), donorAt.get(k)); u += w; if (rnd() < 0.05) u += 3;   // (an alley now and then)
  }
  // the line: runs of open ground, streets apart
  let run = null; const end = u => { if (!run) return; const len = u - run.a, c = run.c === 201 && u - run.a > 34 ? 202 : run.c; if (len >= 1) { const n = c === 201 ? 1 : Math.ceil(len / 48); for (let i = 0; i < n; i++) { const a = run.a + len * i / n, b = run.a + len * (i + 1) / n, hd = c === 201 ? 9 : c === 202 ? 6 : 1, [x, z] = L.at((a + b) / 2, IN + hd), tx = Math.floor(x / 256), tz = Math.floor(z / 256), k = tx + '_' + tz; (lots[k] = lots[k] || []).push(c, Math.round((x - tx * 256) * 4), Math.round((z - tz * 256) * 4), Math.round(L.yaw * 500), Math.round((b - a) * 2), hd * 4, 64); tally[c]++; } } run = null; };
  const cls = u => { const c = g.at(...L.at(u + 0.5, IN + 0.5)); return c === 254 || c === 255 ? 0 : c === 0 || c === 2 || c === 8 ? 201 : 200; };
  let K = []; for (let u = 0; u < L.n; u++) K.push(cls(u));
  for (let u = 0; u < L.n; u++) if (K[u] === 201) { let e = u; while (K[e] === 201) e++; if (e - u < 4) for (let i = u; i < e; i++) K[i] = 200; u = e; }   // (a sliver of curb is no street)
  for (let u = 0; u <= L.n; u++) { const c = u < L.n ? K[u] : 0; if (run && run.c !== c) end(u); if (!run && c) run = { c, a: u }; if (run && c === 200) { const [x, z] = L.at(u, IN + 1); if ((s === 'E' ? z : x) % 256 === 0 && u > run.a) { end(u); run = { c, a: u }; } } }
}
// ---- the pieces of street that reach past the line
const D = JSON.parse(fs.readFileSync(G + '/assets/city/roads.json')), c2 = { RP: { sys: { add() {} }, G: {}, M: { wrap: a => a, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), lerp: (a, b, t) => a + (b - a) * t } }, console, fetch: () => Promise.resolve({ json: () => D }) }; c2.window = c2; vm.createContext(c2); vm.runInContext(fs.readFileSync(G + '/js/city/roads.js', 'utf8'), c2);
c2.RP.Roads.load().then(() => {
  const block = []; let was = 0; for (const e of c2.RP.Roads.E) { let out = false; for (let j = 0; j < e.P.length; j += 2) if (e.P[j] > 4864 - IN - 8 || e.P[j + 1] < -5376 + IN + 8 || e.P[j + 1] > 7168 - IN - 8) out = true; if (out && !(e.Y && Math.max(...e.Y) > 3)) { block.push(e.i); if (e.ok) was++; } }
  fs.writeFileSync(G + '/assets/yards/edge.json', JSON.stringify({ in: IN, lots, houses, donors, block })); console.log('fences', tally[200], 'streets', tally[201], 'along', tally[202], 'houses', Object.values(houses).map(h => h.length / 5).join(' '), 'donors', donors.length, 'blocked pieces', block.length, 'with traffic', was, (fs.statSync(G + '/assets/yards/edge.json').size / 1024 | 0) + ' kB');
});
