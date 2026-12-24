// The FDR Drive from 54th to 63rd Street put on its real roadway: in the City's street lines both directions ran along one line there, with three lanes each on top of
// each other, and the downtown side had a lane more than its roadway is wide. Every piece gets the middle between the two directions as its line, read off the
// tiles' own ground every 10 m, and two lanes on each side of it.   node tools/streets/fdr.js [write]   (writes roads.json and paint.json: raise VERSION in
// js/city/roads.js and ?v= in js/city/paint.js). It always starts from the ground, so it can run again.
const fs = require('fs'), zlib = require('zlib'), D = __dirname + '/../..', RP = {}; new Function('RP', fs.readFileSync(D + '/js/city/flat.js', 'utf8'))(RP);
const W = new Function('self', fs.readFileSync(D + '/js/city/worker.js', 'utf8') + ';return { unpack, relay, painted, kinds };')({}), T = {};
function kind(x, z) {
  const tx = Math.floor(x / 256), tz = Math.floor(z / 256), k = tx + '_' + tz;
  if (!(k in T)) { const b = zlib.gunzipSync(fs.readFileSync(D + '/assets/city/t/' + k + '.bin')), t = W.unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), m = { tx, tz, flat: RP.Flat[k] }; W.relay(t, m); W.painted(t, m); T[k] = W.kinds(t); }
  return T[k][Math.floor((z - tz * 256) * 2) * 512 + Math.floor((x - tx * 256) * 2)];
}
const R = JSON.parse(fs.readFileSync(D + '/assets/city/roads.json')), P = JSON.parse(fs.readFileSync(D + '/assets/streets/paint.json'));
// the stretches of road across the drive at z, from x a to b
function runs(z) { const out = []; let a = null; for (let x = 1885; x < 1960; x += 0.5) { const r = kind(x, z) === 0; if (r && a === null) a = x; if (!r && a !== null) { if (x - a > 4) out.push([a, x]); a = null; } } return out; }
const has = (z, x) => runs(z).find(r => r[0] <= x && r[1] >= x);
// the drive's own line, roughly: where to look for each roadway (z, downtown side, uptown side)
const LOOK = [[-1293, 1942, 1942], [-1090, 1942, 1942], [-1054, 1941, 1941], [-1010, 1939, 1939], [-970, 1936, 1936], [-900, 1932, 1941], [-868, 1932, 1941], [-836, 1929, 1939], [-804, 1921.5, 1933], [-772, 1912, 1924.5], [-740, 1903.7, 1915.2], [-709, 1893, 1905]];
const at = (z, i) => { let n = 0; while (n + 2 < LOOK.length && z > LOOK[n + 1][0]) n++; const a = LOOK[n], b = LOOK[n + 1]; return a[i] + (b[i] - a[i]) * (z - a[0]) / (b[0] - a[0]); };
// at z: [the line between the directions for the downtown side, for the uptown side, how wide a lane can be]
function cut(z) {
  const s = has(z, at(z, 1)), n = has(z, at(z, 2)); if (!s || !n) return null;
  if (s[0] !== n[0]) { const w = Math.min(3.5, (n[1] - n[0]) / 2, (s[1] - s[0]) / 2); return [(s[0] + s[1]) / 2 + 3.5, (n[0] + n[1]) / 2 - 3.5, w]; }
  const e = z > -1232 && z < -1195 ? Math.min(s[1], 1947.8) : s[1], w = Math.max(s[0], e - 15), m = (w + e) / 2; return [m, m, (e - w) / 4];
}
function line(z0, z1, i) { const o = []; for (let z = z0; z < z1; z += 10) { let x = 0, n = 0; for (let d = -8; d <= 8; d += 4) { const c = cut(z + d); if (c) { x += c[i]; n++; } } if (n) o.push([x / n, z]); } return o; }
const S = [9912], N = [9592], BOTH = [[9894, 8728], [9716, 8801], [8708, 9740], [8798, 8778], [9768, 8791], [9855, 8710], [8845, 9631], [9751, 8864], [8748, 8800], [8776, 8752]];
const was = R.N[6430 * 4];
const node = (n, x) => { console.log('node', n, R.N[n * 4] / 10, '->', x.toFixed(1)); R.N[n * 4] = Math.round(x * 10); };
[...new Set([].concat(...BOTH.map(b => [R.E[b[0]][0], R.E[b[0]][1]])))].forEach(n => { const z = R.N[n * 4 + 1] / 10, l = line(z, z + 1, 0); node(n, l[0][0]); });
const cm = v => Math.round(v * 100), bands = [];
function put(id, L, lanes, side, wide) {   // side 1: uptown (f), -1: downtown (r); L: the points from uptown to downtown
  const e = R.E[id], a = [R.N[e[0] * 4], R.N[e[0] * 4 + 1]], b = [R.N[e[1] * 4], R.N[e[1] * 4 + 1]], up = a[1] > b[1]; let Q = L.map(p => [Math.round(p[0] * 10), Math.round(p[1] * 10)]).filter(p => p[1] > Math.min(a[1], b[1]) + 60 && p[1] < Math.max(a[1], b[1]) - 60); if (up) Q.reverse();
  // a point is only kept where the line bends
  Q = Q.filter((p, i) => { const u = i ? Q[i - 1] : a, v = i + 1 < Q.length ? Q[i + 1] : b, t = (p[1] - u[1]) / (v[1] - u[1]); return Math.abs(u[0] + (v[0] - u[0]) * t - p[0]) >= 1; });
  const d = []; let x = a[0], z = a[1]; Q.forEach(p => { d.push(p[0] - x, p[1] - z); x = p[0]; z = p[1]; }); e[18] = d;
  // which side is right: from a to b uptown east is right (positive), and the pieces here all run uptown
  if (!up) throw new Error('piece ' + id + ' runs downtown'); const l = lanes.map(v => cm(v * side)); e[16] = side > 0 ? l : []; e[17] = side > 0 ? [] : l; e[5] = e[6] = cm(wide);
  const pts = [a, ...Q, b], s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const h = s[s.length - 1] / 2, i = s.findIndex(v => v >= h), t = (h - s[i - 1]) / (s[i] - s[i - 1]), m = [0, 1].map(k => Math.round(pts[i - 1][k] + (pts[i][k] - pts[i - 1][k]) * t)), w = lanes[1] - lanes[0];
  const B = [[1, cm(side * (lanes[0] + lanes[1]) / 2), 13, 0], [0, cm(side * (lanes[1] + w / 2 - 0.05)), 12, 0], [0, cm(side * (lanes[0] - w / 2 + 0.25)), 12, 0], ...l.map(v => [17, v, 170, side])]; P.R = P.R.filter(q => q[0] !== id); P.R.push([id, m[0], m[1], e[16], e[17], 0, 0, B]);
  console.log(id, side > 0 ? 'uptown  ' : 'downtown', (s[s.length - 1] / 10).toFixed(0) + ' m', 'lanes', l.join(' '), 'points', d.length / 2);
}
BOTH.forEach(b => { const e = R.E[b[0]], z0 = R.N[e[1] * 4 + 1] / 10, z1 = R.N[e[0] * 4 + 1] / 10; let w = 3.5; for (let z = z0; z <= z1; z += 2) { const c = cut(z); if (c) w = Math.min(w, c[2]); } w = Math.max(2.5, w); const L = line(Math.ceil(z0 / 10) * 10, z1, 0), l = [w * 0.5 + 0.1, w * 0.5 + 0.1 + Math.max(2.7, w - 0.1)]; put(b[0], L, l, -1, w * 2); put(b[1], L, l, 1, w * 2); });
put(9912, line(-960, -709, 0), [1.75, 5.2], -1, 7); put(9592, line(-960, -697, 1), [1.75, 5.2], 1, 7);
// uptown of 61st Street they part: both start from the node that has moved. The downtown side moves along with it, the uptown side's line stays where it was
R.E[8795][18][0] -= R.N[6430 * 4] - was; R.E[8795][16] = [30, 270]; R.E[8727][17] = [-90, -390];
console.log('middle', JSON.stringify(line(-1290, -900, 0).filter((p, i) => i % 2 === 0).map(p => [p[1], +p[0].toFixed(1)])));
if (process.argv[2] === 'write') { P.R.sort((a, b) => a[0] - b[0]); fs.writeFileSync(D + '/assets/city/roads.json', JSON.stringify(R)); fs.writeFileSync(D + '/assets/streets/paint.json', JSON.stringify(P)); console.log('written'); }
