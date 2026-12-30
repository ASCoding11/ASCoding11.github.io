// Which lots stand under a building that Landmarks has made by hand (its own walls, not the City's, so tools/yards/find.js can't know):
//   Q=low node tests/play.js tools/yards/built.js     (three minutes)
// prints them between LOTS and the end of the line, [tile, the lot's number, 1: nothing of ours there | x, z, radius, ... where a wall is]; `| python3 tools/yards/built.py` writes assets/yards/built.json from it.
// Run it when Landmarks has put up new houses, and whenever lots.json changes.
await ev(async () => { await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); });
const r = await ev(async () => {
  const L = RP.Landmarks, K = L.Kit, D = await (await fetch('assets/yards/lots.json')).json(), G = await (await fetch('assets/yards/green.json')).json(), H = {}, out = []; let n = 0, err = 0, why = '', houses = 0;
  const put = b => { if (b.y0 > 2 || b.y1 - b.y0 < 2.4 || Math.max(b.hx, b.hz) < 1) return; n++; const R = Math.hypot(b.hx, b.hz); for (let i = Math.floor((b.x - R) / 32); i <= Math.floor((b.x + R) / 32); i++) for (let j = Math.floor((b.z - R) / 32); j <= Math.floor((b.z + R) / 32); j++) (H[i + '_' + j] = H[i + '_' + j] || []).push(b); };
  for (const o of L.list) {
    let B = o.on && o.boxes; if (!B) { const k = new K(o, 0), was = [o.boxes, o.i]; k.i = o.i = 0; k.solids = o.boxes = []; k.take = () => { }; k.at(); k.far(false); k.seed = 7; k.ones = []; k.inOne = 0; try { o.shell(k); } catch (e) { err++; why = o.id + ' ' + e; } B = o.boxes; o.boxes = was[0]; o.i = was[1]; }
    houses++; B.forEach(put); if (houses % 50 === 0) await new Promise(r => setTimeout(r));
  }
  const inside = (x, z) => (H[Math.floor(x / 32) + '_' + Math.floor(z / 32)] || []).some(b => { const c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), dx = x - b.x, dz = z - b.z; return Math.abs(dx * c - dz * s) < b.hx && Math.abs(dx * s + dz * c) < b.hz; });
  for (const key in D) { const m = key.split('_'); if (m.length !== 2) continue; for (let i = 0, A = D[key]; i < A.length; i += 7) { const x = m[0] * 256 + A[i + 1] / 4, z = m[1] * 256 + A[i + 2] / 4, w = A[i + 3] / 500, c = Math.cos(w), s = Math.sin(w), hx = A[i + 4] / 4, hz = A[i + 5] / 4; let t = 0; const P = [], q = Math.max(1.2, Math.round(Math.max(hx, hz) / 3.5 * 7.5) / 10);
    for (let a = -3; a < 4; a++) for (let b = -3; b < 4; b++) { const u = a / 3.5 * hx, v = b / 3.5 * hz; if (inside(x + u * c + v * s, z - u * s + v * c)) { t++; P.push(Math.round(x + u * c + v * s), Math.round(z - u * s + v * c), q); } }
    if (t > 1) out.push([key, i / 7, t > 24 ? 1 : P]); } }
  return { n, err, why, houses, out };
});
log(r.houses, 'landmarks,', r.n, 'walls,', r.err, 'not made', r.why, ';', r.out.length, 'lots built over'); for (let i = 0; i < r.out.length; i += 40) log('LOTS ' + JSON.stringify(r.out.slice(i, i + 40))); ok('looked', r.houses > 100 && r.err < 20);
