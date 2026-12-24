/*
 * The City's centre line of the FDR Drive wanders over its roadway by the United Nations (from its left third to the walk by the river). This lays the line of a piece of road in the middle
 * of its asphalt and divides that into lanes: node tools/city/middle.js [write]    (from the game's folder; needs assets/city/t, writes assets/city/roads.json and what assets/streets/paint.json says of the same pieces; can run twice)
 * [piece, its two ends' places (so that a list made anew is noticed), lanes from left to right, metres from the middle]
 */
// NARROW: alleys whose lanes brushed the houses on one side: [piece, its name, lanes one way, lanes the other], in the middle of what the walls leave (Shinbone Alley has room for one)
// SHUT: where a house really stands across the street: [piece, name] (29th Street under the mail sorting hall between Ninth and Tenth Avenue; the garage
// south of Rector Street, whose passage our own building of it hasn't got; an alley narrower than a car between two of our houses; the garage lane
// under Waterside Plaza's lowest deck, which the City draws a metre inside the building's wall)
const NARROW = [[156, 'Fletcher St', [2.4], []], [2101, 'Shinbone Alley', [-0.5], []], [7854, 'Great Jones Alley', [0.6], [-1.7]], [1054, 'Jones Alley', [0.9], [-1.7]], [158, 'Henderson Pl', [5.8], [3.2]], [5515, 'Patchin Pl', [0.3], [-2.1]], [9842, 'Morris St', [-1.2, 1.3], []], [1098, 'Jane St', [-1], []], [1529, 'Greenwich St', [], [4.9, 1.7]], [9874, 'FDR Drive', [], [5.2, 2.2, -0.8]], [9657, 'FDR Drive', [], [6.6, 3.4, 0.2]], [7510, 'Riverview Ter', [2.2], [-0.4]]], SHUT = [[10623, 'W 29 St'], [4001, 'Washington St'], [6144, 'Joseph P Ward St'], [7186, 'Exchange Alley'], [8709, 'FDR Drive'], [8733, 'FDR Drive']];
const fs = require('fs'), zlib = require('zlib'), WRITE = process.argv[2] === 'write', JOBS = [[9524, [1807, 484, 1885, -483], [-1.75, 1.75]], [9810, [1816, 246, 1842, -250], [-2.8, 0.1, 3]]];
global.self = global.window = global; global.importScripts = () => {}; global.document = { addEventListener() {} }; global.location = { search: '' }; global.localStorage = { getItem() { return null; } }; global.THREE = {};
global.fetch = f => Promise.resolve({ json: () => JSON.parse(fs.readFileSync(f.split('?')[0])) });
(0, eval)(fs.readFileSync('js/city/worker.js', 'utf8').replace("'use strict';", '')); ['core', 'sys', 'places', 'city/roads'].forEach(f => (0, eval)(fs.readFileSync('js/' + f + '.js', 'utf8')));
const T = {}; function road(x, z) { const n = Math.floor(x / 256) + '_' + Math.floor(z / 256); if (!T[n]) { const b = zlib.gunzipSync(fs.readFileSync('assets/city/t/' + n + '.bin')), t = unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); t.rim = []; t.flat = {}; T[n] = kinds(t); } return T[n][(Math.floor(z * 2) & 511) * 512 + (Math.floor(x * 2) & 511)] === 0; }
RP.Roads.load().then(() => {
  const D = JSON.parse(fs.readFileSync('assets/city/roads.json')), PA = JSON.parse(fs.readFileSync('assets/streets/paint.json'));
  // (paint.json has the last word on lanes in the game, and knows a piece by its middle)
  const painted = (i, B) => { const q = PA.R.find(r => r[0] === i); if (!q) return; const E = D.E[i], P = [[D.N[E[0] * 4], D.N[E[0] * 4 + 1]]]; for (let k = 0; k < E[18].length; k += 2) P.push([P[P.length - 1][0] + E[18][k], P[P.length - 1][1] + E[18][k + 1]]); P.push([D.N[E[1] * 4], D.N[E[1] * 4 + 1]]);
    let L = 0, h; for (let k = 1; k < P.length; k++) L += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); h = L / 2; for (let k = 1; k < P.length; k++) { const l = Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); if (h <= l) { q[1] = Math.round(P[k - 1][0] + (P[k][0] - P[k - 1][0]) * h / l); q[2] = Math.round(P[k - 1][1] + (P[k][1] - P[k - 1][1]) * h / l); break; } h -= l; }
    q[3] = E[16]; q[4] = E[17]; if (B) q[7] = B; };
  for (const [i, ends, lanes] of JOBS) {
    const e = RP.Roads.E[i], a = RP.Roads.N[e.a], b = RP.Roads.N[e.b]; if (Math.hypot(a.x - ends[0], a.z - ends[1]) > 3 || Math.hypot(b.x - ends[2], b.z - ends[3]) > 3) { console.error(i, 'is another road now'); continue; }
    const H = Math.max(...lanes) + 1.1, m0 = [...e.f, ...e.r].reduce((u, v) => u + v, 0) / (e.f.length + e.r.length), M = [], half = []; let last = m0;
    for (let s = 0; s <= e.L; s += 3) { const on = o => { const q = RP.Roads.at(e, s, o, {}); return road(q.x, q.z); }; let l = last, r = last; if (!on(last)) { M.push(null); continue; } while (l > last - 6.5 && on(l - 0.25)) l -= 0.25; while (r < last + 6.5 && on(r + 0.25)) r += 0.25; if (r - l > 12) { M.push(null); continue; } M.push((l + r) / 2); half.push((r - l) / 2); last = (l + r) / 2; }   // (null: a junction, wider than the road)
    for (let k = 0; k < M.length; k++) if (M[k] === null) { let u = k, v = k; while (u >= 0 && M[u] === null) u--; while (v < M.length && M[v] == null) v++; M[k] = u < 0 ? M[v] : v >= M.length ? M[u] : M[u] + (M[v] - M[u]) * (k - u) / (v - u); }
    const P = [], n = M.length; for (let k = 3; k < n - 3; k += 3) { let q = 0; for (let j = -2; j <= 2; j++) q += M[Math.max(0, Math.min(n - 1, k + j))] / 5; const s = k * 3, t = Math.min(1, s / 40, (e.L - s) / 40), p = RP.Roads.at(e, s, q * t, {}); P.push([Math.round(p.x * 10), Math.round(p.z * 10)]); }
    half.sort((u, v) => u - v); console.log(i, e.name, 'half the asphalt: least', half[0], 'middle', half[half.length >> 1], '| the lanes need', H, '| moved by up to', Math.max(...M.map(Math.abs)).toFixed(1));
    let x = Math.round(a.x * 10), z = Math.round(a.z * 10); const inner = []; for (const p of P) { inner.push(p[0] - x, p[1] - z); x = p[0]; z = p[1]; }
    const c = lanes.map(v => Math.round(v * 100)); D.E[i][18] = inner; if (e.f.length) D.E[i][16] = c; else D.E[i][17] = c.slice().reverse(); D.E[i][5] = D.E[i][6] = Math.round(half[half.length >> 1] * 100);
    // (its paint: a broken line between two lanes, a white one along each side, the darker track of the wheels in each)
    painted(i, lanes.slice(1).map((v, k) => [1, Math.round((v + lanes[k]) * 50), 13, 0]).concat([-1, 1].map(d => [0, d * Math.round((Math.max(...lanes) + 1.8) * 100), 12, 0]), c.map(v => [17, v, 192, 0])));
  }
  const same = (q, n) => { if (D.names[D.E[q][2]] === n) return true; console.error(q, 'is no longer', n); return false; }, cm = a => a.map(v => Math.round(v * 100));
  NARROW.forEach(q => { if (same(q[0], q[1])) { D.E[q[0]][16] = cm(q[2]); D.E[q[0]][17] = cm(q[3]); painted(q[0]); } }); SHUT.forEach(q => { if (same(q[0], q[1])) D.E[q[0]][4] = 0; });
  // JOIN: the drive's own lanes were cut at Houston Street, where they cross it, by East River Park and West Street by Gansevoort Street, by a few metres each time: everybody had to leave the drive by a ramp of one lane.
  // [piece, its name, which end (0 or 1), the junction it goes on to]: the piece keeps its way and reaches on to there. OPEN: pieces in between that were shut because they led nowhere
  if (D.E[8693][1] === 6409) {
    for (const [i, end, n, ctl, nm] of [[9692, 1, 6642, 1], [8759, 0, 6636, 0], [8693, 1, 6641, 0], [8802, 1, 6618, 0], [3431, 0, 6895, 0, 'West St']]) {
      const e = D.E[i], o = e[end], g = k => [D.N[k * 4], D.N[k * 4 + 1]], to = g(n), A = [g(e[0])]; for (let k = 0; k < e[18].length; k += 2) A.push([A[A.length - 1][0] + e[18][k], A[A.length - 1][1] + e[18][k + 1]]); A.push(g(e[1]));
      if (!end) A.reverse(); const back = (to[0] - A[A.length - 1][0]) * (A[A.length - 1][0] - A[A.length - 2][0]) + (to[1] - A[A.length - 1][1]) * (A[A.length - 1][1] - A[A.length - 2][1]) < 0;
      if (back) { while (A.length > 2 && Math.hypot(A[A.length - 2][0] - A[0][0], A[A.length - 2][1] - A[0][1]) > Math.hypot(to[0] - A[0][0], to[1] - A[0][1]) - 60) A.splice(A.length - 2, 1); A[A.length - 1] = to; if (!end) A.reverse(); } else if (!end && (A.reverse(), 0)) ; else if (Math.hypot(to[0] - g(o)[0], to[1] - g(o)[1]) < 40) A[end ? A.length - 1 : 0] = to; else if (end) A.push(to); else A.unshift(to);
      e[end] = n; e[18] = []; for (let k = 1; k < A.length - 1; k++) e[18].push(A[k][0] - A[k - 1][0], A[k][1] - A[k - 1][1]); if (ctl) e[9 + end] = ctl; if (i !== 8802 && i !== 3431) e[11 + end] = e[13 + end] = 420; if (!same(i, nm || 'FDR Drive')) return; painted(i);
    }
    D.E[9721][16] = [-55, 265, 585]; const q = PA.R.find(r => r[0] === 9721); if (q) { q[3] = D.E[9721][16]; q[7] = [[1, 105, 13, 0], [1, 425, 13, 0], [17, -55, 192, 1], [17, 265, 192, 1], [17, 585, 192, 1]]; }
    [9692, 8759, 8693, 9888, 8688, 9602, 8753, 8718, 9411, 8802, 3431, 10697, 10687, 10549].forEach(i => { D.E[i][4] = 1; });
  }
  // HOUSTON: the ramp that let uptown cars back to downtown across the drive is shut, so the drive's own lanes meet nobody there and need no light; the one crossing left (from Houston Street uptown) has both its lights in step
  [[9448, 'E Houston St'], [9463, 'E Houston St'], [6487, 'FDR Drive']].forEach(q => { if (same(...q)) D.E[q[0]][4] = 0; });
  [5438, 6636].forEach(n => { D.N[n * 4 + 3] = 0; D.E.forEach(e => { if (e[0] === n) e[9] = 0; if (e[1] === n) e[10] = 0; }); }); D.N[6642 * 4 + 3] = D.N[6641 * 4 + 3];
  // the ramp up to 96th Street crosses the drive's downtown lanes on the level, with nothing to say who goes first: both sides waited for good. It has a light, in step with the one behind it
  if (same(8276, 'FDR Drive') && same(8683, 'FDR Drive')) { D.N[6277 * 4 + 3] = D.N[6282 * 4 + 3]; D.E[8276][10] = 2; D.E[8683][9] = 1; }
  // NORTH: the drive goes on to where the map ends (E 111th Street), and traffic leaves the map there (js/traffic.js): with the drive shut at 96th Street all of it had to turn into that street and stood
  [9823, 9781, 8726, 8691, 9758].forEach(i => { if (same(i, 'FDR Drive')) D.E[i][4] = 1; });
  if (WRITE) { fs.writeFileSync('assets/city/roads.json', JSON.stringify(D)); fs.writeFileSync('assets/streets/paint.json', JSON.stringify(PA)); }
});
