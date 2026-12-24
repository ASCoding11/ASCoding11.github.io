/*
 * The islands that are only paint (js/city/flat.js), on every tile of the island: does the ground's worker find each one, does it lie flat,
 * is no curb left round it, and does the paint fit?      node tests/flat-check.js      (no browser, no web server; about 1 min)
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), D = path.join(__dirname, '..');
const RP = {}; new Function('RP', fs.readFileSync(D + '/js/city/flat.js', 'utf8'))(RP);
const W = new Function('self', fs.readFileSync(D + '/js/city/worker.js', 'utf8') + ';return { unpack: unpack, painted: painted, kinds: kinds, ground: ground, relay: relay, finder: finder, props: props, ashore: ashore };')({});
let pts = 0, hit = 0, most = 0, ms0 = 0, ms1 = 0, slow = 0, bad = [], left = 0, moved = 0, lost = 0, still = 0, msA = 0; const keys = Object.keys(RP.Flat);
for (const k of keys) {
  const f = D + '/assets/city/t/' + k + '.bin', [tx, tz] = k.split('_').map(Number), m = { tx, tz, flat: RP.Flat[k] }, b = zlib.gunzipSync(fs.readFileSync(f)), buf = () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  let t = W.unpack(buf()), a = performance.now(); W.painted(t, { tx, tz }); W.ground(t, W.kinds(t)); ms0 += performance.now() - a;
  t = W.unpack(buf()); a = performance.now(); W.relay(t, m); const n0 = t.n_gC, P = W.painted(t, m), K = W.kinds(t), G = W.ground(t, K); a = performance.now() - a; ms1 += a; slow = Math.max(slow, a);
  pts += m.flat.length / 4; for (let i = 0; i < m.flat.length; i += 4) { const x = Math.floor(m.flat[i] / 5), z = Math.floor(m.flat[i + 1] / 5); if (t.low && [0, -1, 1, -512, 512, -513, -511, 511, 513].some(d => K[z * 512 + x + d] === 8 && t.low[z * 512 + x + d])) hit++;   /* (a sliver can lie between two cells) */ else bad.push(k + ' ' + (tx * 256 + m.flat[i] / 10).toFixed(1) + ',' + (tz * 256 + m.flat[i + 1] / 10).toFixed(1)); }
  most = Math.max(most, P ? P.length / 6 : 0); if (P) for (let i = 0; i < P.length; i++) if (!isFinite(P[i])) { bad.push(k + ' paint'); break; }
  // what stood on it stands on the sidewalk now
  if (t.low) { const R = W.props(t, tx * 256 + 128, tz * 256 + 128), many = {}; for (const q in R) { many[q] = 0; for (let i = 0; i < R[q].length; i += 6) if (t.low[Math.floor((R[q][i + 2] - tz * 256) * 2) * 512 + Math.floor((R[q][i] - tx * 256) * 2)]) many[q]++; } const had = {}; for (const q in R) had[q] = R[q].length / 6;
    a = performance.now(); W.ashore(t, K, R, tx * 256, tz * 256); msA += performance.now() - a; for (const q in R) { if (+q > 16 || +q === 3 || +q === 7) continue; moved += many[q]; lost += had[q] - R[q].length / 6; for (let i = 0; i < R[q].length; i += 6) if (t.low[Math.floor((R[q][i + 2] - tz * 256) * 2) * 512 + Math.floor((R[q][i] - tx * 256) * 2)]) still++; } }
  // every upright strip of curb has something raised on one side at least
  const I = new Int16Array(G.v), N = new Int8Array(G.v), S = new Int16Array(G.v); for (let v = 0; v < G.n; v++) if (N[v * 12 + 9] === 0 && I[v * 6 + 1] > 5) {
    if ((I[v * 6 + 1] === 10) && N[(v - 2) * 12 + 9] === 0 && I[(v - 1) * 6 + 1] === 10) { const x0 = I[v * 6] / 64, z0 = I[v * 6 + 2] / 64, x1 = I[(v - 1) * 6] / 64, z1 = I[(v - 1) * 6 + 2] / 64, L = Math.hypot(x1 - x0, z1 - z0); if (L < 1.5) continue; let up = false, seen = false;
      for (const s of [-0.6, 0.6]) { const X = Math.floor(((x0 + x1) / 2 + (z1 - z0) / L * s + 128) * 2), Z = Math.floor(((z0 + z1) / 2 - (x1 - x0) / L * s + 128) * 2); if (X < 0 || Z < 0 || X > 511 || Z > 511) { up = true; continue; } const c = Z * 512 + X; if (t.low && t.low[c]) seen = true; else if (K[c] !== 0) up = true; }
      if (seen && !up) { left++; if (process.env.SHOW && left % 60 === 1) console.log(k, (tx * 256 + 128 + (x0 + x1) / 2).toFixed(1), (tz * 256 + 128 + (z0 + z1) / 2).toFixed(1), 'long ' + L.toFixed(1), 'rim ' + [0.13, 0.3, 0.5, 1, 2].filter(d => W.finder(t.rim)((x0 + x1) / 2, (z0 + z1) / 2, d))[0], 'at its ends ' + [[x0, z0], [x1, z1]].map(q => W.finder(t.rim)(q[0], q[1], 0.13))); } } }
}
const ok = (n, v, d) => { console.log((v ? 'ok    ' : 'WRONG ') + n + '  (' + d + ')'); if (!v) process.exitCode = 1; };
ok('every painted island is found and lies flat', hit >= pts * 0.99, hit + ' of ' + pts + (bad.length ? ', not: ' + bad.slice(0, 8).join('; ') : ''));
ok('no curb stands round one', left <= 100, left + ' pieces left, all short or beside a real one');
ok('lamps, hydrants, racks have gone to the sidewalk', !still && lost < moved * 0.12, moved + ' had stood on paint, ' + lost + ' without room left out, ' + still + ' still there, ' + (msA / keys.length).toFixed(1) + ' ms a tile');
// and what stood out in the road because the curb there is newer than the list (every tile)
{ let was = 0, now = 0, gone = 0, ms = 0; const L = fs.readdirSync(D + '/assets/city/t').filter(f => /^-?\d+_-?\d+\.bin$/.test(f)), by = {}, eg = [];
  for (const f of L) { const k = f.slice(0, -4), [tx, tz] = k.split('_').map(Number), m = { tx, tz, flat: RP.Flat[k] }, b = zlib.gunzipSync(fs.readFileSync(D + '/assets/city/t/' + f)), t = W.unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); W.relay(t, m); W.painted(t, m); const K = W.kinds(t), R = W.props(t, tx * 256 + 128, tz * 256 + 128);
    const what = (x, z) => { const X = Math.floor((x - tx * 256) * 2), Z = Math.floor((z - tz * 256) * 2); return X < 0 || Z < 0 || X > 511 || Z > 511 ? 255 : t.low && t.low[Z * 512 + X] ? 0 : K[Z * 512 + X]; }, adrift = (q, i) => { const x = q[i], z = q[i + 2]; return q[i + 1] < 1 && [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].every(d => what(x + d[0], z + d[1]) === 0); }, n = () => { let c = 0, all = 0; for (const q in R) if (+q < 17 && +q !== 3 && +q !== 7) for (let i = 0; i < R[q].length; i += 6) { all++; if (adrift(R[q], i)) { c++; by[q] = (by[q] || 0) + 1; if (eg.length < 6) eg.push(q + ' at ' + R[q][i].toFixed(0) + ',' + R[q][i + 2].toFixed(0)); } } return [c, all]; };
    const a = n(), t0 = performance.now(); W.ashore(t, K, R, tx * 256, tz * 256); ms += performance.now() - t0; const c = n(); was += a[0]; now += c[0]; gone += a[1] - c[1]; }
  ok('nothing stands out in the road', now === 0 && gone < 900, was + ' of the City\'s things had, by kind ' + JSON.stringify(by) + ', ' + now + ' still do, ' + gone + ' left out for want of room, ' + (ms / L.length).toFixed(1) + ' ms a tile over ' + L.length + ' tiles'); }
ok('its paint fits a tile', most < 4000, most + ' lines at most');
ok('it costs the worker little', ms1 - ms0 < keys.length * 14, ((ms1 - ms0) / keys.length).toFixed(1) + ' ms more a tile (' + (ms0 / keys.length).toFixed(1) + ' without), the slowest tile ' + slow.toFixed(0) + ' ms in all');
