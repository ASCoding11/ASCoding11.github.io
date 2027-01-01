/*
 * The exact outlines of the city's pools and running tracks, out of the tiles.   node tools/yards/play.js
 * Writes assets/yards/play.json for js/city/play.js:
 *   pools: [{ x, z (middle, m), yaw (of its long side), a (area), swim: 1 for a public pool, 0 for a basin, rim: [x, z ...] round it, metres from the middle, the water on the left }]
 *   tracks: [{ x, z, lanes: [[x, z ...] ...] closed loops from the inside out, 1.22 m apart (a break: null, null), start: [x, z, yaw, across] }]
 */
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), G = path.join(__dirname, '../..'), LANE = 1.22;
// which are for swimming (the rest are ornamental water): Frederick Douglass Houses' pool, the two on Roosevelt Island's shore, the one in Greenpoint
const SWIM = [[-656, -5219], [2382, -2449], [2449, -2783], [4196, 2379]];
const c = { self: {}, console, TextDecoder }; vm.createContext(c); vm.runInContext(fs.readFileSync(G + '/js/city/worker.js', 'utf8').replace("'use strict';", ''), c);
const E = { 14: [], 16: [] }, TRI = { 14: [], 16: [] };
for (const f of fs.readdirSync(G + '/assets/city/t')) {
  const m = f.match(/^(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const ox = m[1] * 256 + 128, oz = m[2] * 256 + 128, b = zlib.gunzipSync(fs.readFileSync(G + '/assets/city/t/' + f)), t = c.unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); let rv = 0, ri = 0;
  for (let r = 0; r < t.n_gC; r++) {
    const n = t.gC[r * 2], q = t.gC[r * 2 + 1], k = t.gK[r * 2];
    if (E[k]) { const p = i => [t.gX[(rv + i) * 2] / 64 + ox, t.gX[(rv + i) * 2 + 1] / 64 + oz], seen = new Map(); for (let j = 0; j < q; j += 3) { const v = [0, 1, 2].map(i => t.gI[ri + j + i]), P = v.map(p); if ((P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]) < 0) { v.reverse(); P.reverse(); } TRI[k].push(P); for (let i = 0; i < 3; i++) { const a = v[i], d = v[(i + 1) % 3], key = Math.min(a, d) + '_' + Math.max(a, d); if (seen.has(key)) seen.set(key, null); else seen.set(key, [p(a), p(d)]); } }
      for (const e of seen.values()) if (e && !(Math.abs(Math.abs(e[0][0] - ox) - 128) < 0.05 && Math.abs(e[0][0] - e[1][0]) < 0.05) && !(Math.abs(Math.abs(e[0][1] - oz) - 128) < 0.05 && Math.abs(e[0][1] - e[1][1]) < 0.05)) E[k].push(e); }
    rv += n; ri += q;
  }
}
function loops(L) { const out = [], left = L.slice(); while (left.length) { const l = left.pop().slice(); for (;;) { const e = l[l.length - 1]; let bi = -1, bd = 4; for (let i = 0; i < left.length; i++) { const d = Math.hypot(left[i][0][0] - e[0], left[i][0][1] - e[1]); if (d < bd) { bd = d; bi = i; } } if (bi < 0 || Math.hypot(l[0][0] - e[0], l[0][1] - e[1]) < 0.02 && l.length > 3) break; l.push(left.splice(bi, 1)[0][1]); } if (Math.hypot(l[0][0] - l[l.length - 1][0], l[0][1] - l[l.length - 1][1]) < 4) { l.pop(); if (l.length > 2) out.push(l); } } return out; }
const area = l => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, mid = l => { const A = area(l); let x = 0, z = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length], w = p[0] * q[1] - q[0] * p[1]; x += (p[0] + q[0]) * w; z += (p[1] + q[1]) * w; }); return [x / 6 / A, z / 6 / A]; };
const inside = (T, x, z) => T.some(P => { for (let i = 0; i < 3; i++) { const a = P[i], b = P[(i + 1) % 3]; if ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) < -1e-6) return false; } return true; });
const even = (l, st) => { const out = []; let L = 0; const d = l.map((p, i) => { const q = l[(i + 1) % l.length], h = Math.hypot(q[0] - p[0], q[1] - p[1]); L += h; return h; }), n = Math.round(L / st); let i = 0, s = 0; for (let k = 0; k < n; k++) { const w = k * L / n; while (i < d.length - 1 && s + d[i] < w) s += d[i++]; const f = (w - s) / (d[i] || 1), p = l[i], q = l[(i + 1) % l.length]; out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); } return out; };
const r2 = v => Math.round(v * 100) / 100, pools = [], tracks = [];
for (const l of loops(E[14])) { const A = Math.abs(area(l)); if (A < 30 || A > 1500) continue; const [x, z] = mid(l); let best = 0, yaw = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length], h = Math.hypot(q[0] - p[0], q[1] - p[1]); if (h > best) { best = h; yaw = Math.atan2(q[0] - p[0], q[1] - p[1]); } }); if (area(l) < 0) l.reverse(); pools.push({ x: r2(x), z: r2(z), yaw: r2(yaw), a: Math.round(A), swim: SWIM.some(s => Math.hypot(s[0] - x, s[1] - z) < 12) ? 1 : 0, rim: l.flatMap(p => [r2(p[0] - x), r2(p[1] - z)]) }); }
for (const l0 of loops(E[16])) {
  const A = Math.abs(area(l0)); if (A < 3500) continue; let l = even(area(l0) < 0 ? l0.slice().reverse() : l0, 1.6); const [x, z] = mid(l), T = TRI[16].filter(P => Math.hypot(P[0][0] - x, P[0][1] - z) < 160); const n = l.length;
  // the inner edge: track just outside it, none just inside
  const nrm = l.map((p, i) => { const a = l[(i + n - 3) % n], b = l[(i + 3) % n], h = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / h, -(b[0] - a[0]) / h]; }); let out = 0; l.forEach((p, i) => { if (inside(T, p[0] + nrm[i][0], p[1] + nrm[i][1])) out++; }); if (out < n * 0.7) continue;
  const lanes = []; for (let k = 0; k < 9; k++) { const d = 0.08 + k * LANE; let on = 0; const q = l.map((p, i) => { const e = [p[0] + nrm[i][0] * d, p[1] + nrm[i][1] * d]; if (inside(T, e[0], e[1])) { on++; return e; } return null; }); if (on < n * 0.6) break; lanes.push(q.concat([q[0]]).flatMap(p => p ? [r2(p[0] - x), r2(p[1] - z)] : [null, null])); }
  let bi = 0, bs = 1e9; for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < 40; j++) { const a = nrm[(i + j) % n], b = nrm[i]; s += 1 - a[0] * b[0] - a[1] * b[1]; } if (s < bs) { bs = s; bi = i; } } const s = l[(bi + 6) % n], m = nrm[(bi + 6) % n]; tracks.push({ x: r2(x), z: r2(z), lanes, start: [r2(s[0] - x), r2(s[1] - z), r2(Math.atan2(m[0], m[1])), r2((lanes.length - 1) * LANE)] });
}
fs.writeFileSync(G + '/assets/yards/play.json', JSON.stringify({ pools, tracks })); console.log(pools.map(p => [p.x, p.z, p.a, p.swim, p.rim.length / 2].join(' ')).join('\n')); console.log(tracks.map(t => [t.x, t.z, 'lanes', t.lanes.length - 1, 'points', t.lanes[0].length / 2, t.start.join()].join(' ')).join('\n'), (fs.statSync(G + '/assets/yards/play.json').size / 1024 | 0) + ' kB');
