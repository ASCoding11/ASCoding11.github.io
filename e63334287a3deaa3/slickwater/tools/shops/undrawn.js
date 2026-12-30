/*
 * How the hand-made buildings' walls stand where shops are missing (undrawn.py lists them): adds to every front of WORK/undrawn.json
 *   lm   the landmark that stands there       n    [nx, nz] the way it looks (x0 is its right end)
 *   o    how far the skin stands out from the City's line, in metres (null: nothing from 2 m before it to 2.5 m behind), a row for each of 0.6, 1.4, 2.2, 3.0, 3.6 m, a number every half metre
 *   node tools/shops/undrawn.js WORK/undrawn.json      (a web server on the repo's root, port 8971)
 */
const { chromium } = require('playwright'), fs = require('fs'), file = process.argv[2], F = JSON.parse(fs.readFileSync(file));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 160, height: 100 } }), cell = {};
  F.forEach(f => { const k = Math.round((f.x0 + f.x1) / 180) * 90 + ',' + Math.round((f.z0 + f.z1) / 180) * 90; (cell[k] = cell[k] || []).push(f); });
  let n = 0; const K = Object.keys(cell).map(k => k.split(',').map(Number)).sort((a, c) => Math.floor(a[1] / 400) - Math.floor(c[1] / 400) || a[0] - c[0]), a0 = K[0];
  await p.addInitScript(() => { const t = setInterval(() => { if (window.RP && RP.upOnly) { clearInterval(t); RP.upOnly = g => g; } }, 1); });   // (the game lets go of what the graphics card has: here it is still needed)
  await p.goto(`http://127.0.0.1:8971/e63334287a3deaa3/slickwater/tests/fly.html?test=1&q=medium&reach=160&h=12&x=${a0[0]}&y=1.7&z=${a0[1]}&yaw=0&pitch=80`);
  for (const [x, z] of K) {
    if (cell[x + ',' + z].every(f => 'lm' in f)) continue;   // measured before: a run that was stopped goes on where it was
    await p.evaluate(o => window.__go && window.RP && RP.Roads && RP.Roads.N.length && window.__go(o), { x, y: 1.7, z, yaw: 0, pitch: 80 });
    try { await p.waitForFunction(() => window.__ready, null, { timeout: 60000, polling: 250 }); } catch (e) { console.log('not everything there', x, z); }
    const R = await p.evaluate(([l, x, z]) => {
      const T = [], S = []; RP.Landmarks.root.children.forEach(m => { const g = m.geometry; if (!g || !g.index || !g.index.array || !m.visible) return; const P = g.attributes.position.array, I = g.index.array; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if (P[a + 1] > 3.7 && P[b + 1] > 3.7 && P[c + 1] > 3.7 || P[a + 1] < 0.5 && P[b + 1] < 0.5 && P[c + 1] < 0.5) continue; const t = [P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]], x0 = Math.min(t[0], t[3], t[6]), x1 = Math.max(t[0], t[3], t[6]), z0 = Math.min(t[2], t[5], t[8]), z1 = Math.max(t[2], t[5], t[8]); if (x1 > x - 160 && x0 < x + 160 && z1 > z - 160 && z0 < z + 160) T.push([t, x0, x1, z0, z1]); } });
      const LM = []; RP.Landmarks.list.forEach(o => (o.cut || []).forEach(c => LM.push([c[0], c[1], o.id])));
      return l.map(f => {
        let dx = (f.x1 - f.x0) / f.L, dz = (f.z1 - f.z0) / f.L, l2 = Math.hypot(dx, dz); dx /= l2; dz /= l2; const mx = (f.x0 + f.x1) / 2, mz = (f.z0 + f.z1) / 2, nx = dz, nz = -dx;
        const X0 = Math.min(f.x0, f.x1) - 3, X1 = Math.max(f.x0, f.x1) + 3, Z0 = Math.min(f.z0, f.z1) - 3, Z1 = Math.max(f.z0, f.z1) + 3, Q = T.filter(t => t[2] > X0 && t[1] < X1 && t[4] > Z0 && t[3] < Z1).map(t => { const v = t[0], q = []; for (let i = 0; i < 9; i += 3) q.push((v[i] - f.x0) * dx + (v[i + 2] - f.z0) * dz, v[i + 1], (v[i] - f.x0) * nx + (v[i + 2] - f.z0) * nz); return q; });
        const o = [0.6, 1.4, 2.2, 3.0, 3.6].map(y => { const r = []; for (let u = 0.25; u < f.L; u += 0.5) { let best = null; for (const q of Q) { const D = (q[4] - q[7]) * (q[0] - q[6]) + (q[6] - q[3]) * (q[1] - q[7]); if (Math.abs(D) < 1e-7) continue; const A = ((q[4] - q[7]) * (u - q[6]) + (q[6] - q[3]) * (y - q[7])) / D, B = ((q[7] - q[1]) * (u - q[6]) + (q[0] - q[6]) * (y - q[7])) / D, C = 1 - A - B; if (A < 0 || B < 0 || C < 0) continue; const w = A * q[2] + B * q[5] + C * q[8]; if (w < 2 && w > -2.5 && (best === null || w > best)) best = w; } r.push(best === null ? null : Math.round(best * 100) / 100); } return r; });
        let lm = null, bd = 80; LM.forEach(c => { const d = Math.hypot(c[0] - (mx - nx * 8), c[1] - (mz - nz * 8)); if (d < bd) { bd = d; lm = c[2]; } }); return { lm, n: [nx, nz], o };
      });
    }, [cell[x + ',' + z], x, z]);
    R.forEach((r, i) => Object.assign(cell[x + ',' + z][i], r)); if (++n % 40 === 0) { console.log(n, 'of', K.length); fs.writeFileSync(file, JSON.stringify(F)); }
  }
  fs.writeFileSync(file, JSON.stringify(F)); await b.close();
})();
