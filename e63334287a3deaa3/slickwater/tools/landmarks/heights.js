// The city as we built it, seen from straight above: how high every hand-made building is at every square metre, to lay beside the laser scan (tools/photos/compare.py).
//   OUT=/tmp/heights Q=low node tests/play.js tools/landmarks/heights.js        (needs a server on the repo's root: PORT=8971)
// OUT.bin (gzip): 4400 x 8500 cells of 1 m from x -1500, z -1300: uint16 height in 1/50 m (0: nothing of ours), then as many uint16: 1 + number of the landmark in OUT.json,
// a list of [id, x, z, the cuts it makes in the City's houses, local, triangles]
const r = await ev(async () => {
  const L = RP.Landmarks, X0 = -1500, Z0 = -1300, W = 4400, H = 8500, top = new Uint16Array(W * H), who = new Uint16Array(W * H), out = [], bad = []; let tris = 0;
  function lay(k, n, from) {
    const P = k.P, X = k.X; let c = 0;
    for (let i = from || 0; i < X.length; i += 3) {
      const a = X[i] * 3, b = X[i + 1] * 3, d = X[i + 2] * 3, ax = P[a] - X0 - 0.5, az = P[a + 2] - Z0 - 0.5, bx = P[b] - X0 - 0.5, bz = P[b + 2] - Z0 - 0.5, dx = P[d] - X0 - 0.5, dz = P[d + 2] - Z0 - 0.5, A = (bx - ax) * (dz - az) - (dx - ax) * (bz - az); c++;
      if (Math.abs(A) < 1e-3) continue; const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx))), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, dx))), z0 = Math.max(0, Math.ceil(Math.min(az, bz, dz))), z1 = Math.min(H - 1, Math.floor(Math.max(az, bz, dz)));
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const u = ((bx - x) * (dz - z) - (dx - x) * (bz - z)) / A, v = ((dx - x) * (az - z) - (ax - x) * (dz - z)) / A, w = 1 - u - v; if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
        const y = Math.min(65535, Math.round((u * P[a + 1] + v * P[b + 1] + w * P[d + 1]) * 50)), q = z * W + x; if (y > top[q]) { top[q] = y; who[q] = n + 1; }
      }
    }
    tris += c; return c;
  }
  for (let n = 0; n < L.list.length; n++) {
    const o = L.list[n]; let t = 0;
    for (const part of ['shell', 'detail']) if (o[part]) { const k = new L.Kit(o, 0); for (const fn of [].concat(o[part])) try { k.at(); k.flood = null; fn.call(o, k); } catch (e) { bad.push(o.id + ' ' + part + ' ' + e.message); } t += lay(k, n); }
    out.push([o.id, +(o.x || 0).toFixed(1), +(o.z || 0).toFixed(1), (o.cut || []).map(c => c.map(v => +v.toFixed(2))), o.local ? 1 : 0, t]); if (n % 200 === 0) await new Promise(s => setTimeout(s, 0));
  }
  const all = new Blob([top, who]).stream().pipeThrough(new CompressionStream('gzip')), buf = new Uint8Array(await new Response(all).arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode.apply(null, buf.subarray(i, i + 32768));
  return { b: btoa(s), out, bad, tris };
});
const fs = await import('fs'), o = process.env.OUT || '/tmp/heights'; fs.writeFileSync(o + '.bin', Buffer.from(r.b, 'base64')); fs.writeFileSync(o + '.json', JSON.stringify(r.out));
log(r.out.length + ' landmarks, ' + Math.round(r.tris / 1000) + 'k triangles, ' + Math.round(r.b.length * 0.75 / 1024) + ' KB; could not draw: ' + r.bad.join(', ')); ok('heights written', r.out.length > 1000);
