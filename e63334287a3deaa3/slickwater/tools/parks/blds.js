// The City's plain buildings inside a box (kiosks, comfort stations, bandstands), to know what a park must leave out:  node tools/parks/blds.js x0 z0 x1 z1 ...
// prints [middle x, middle z, width, depth, top, cells]. Needs the web server (see tests/shot.js)
const { chromium } = require('playwright'); const a = process.argv.slice(2).map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 64, height: 40 } });
  p.on('pageerror', e => console.log('PAGE', String(e).slice(0, 300)));
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 8971) + `/e63334287a3deaa3/slickwater/tests/fly.html?q=low&reach=200&far=0&with=base%20light%20city&x=${a[0]}&z=${a[1]}&y=300`);
  for (let i = 0; i + 3 < a.length; i += 4) {
    const q = a.slice(i, i + 4); console.log('box', q.join(' ')); const seen = {};
    for (let x = q[0]; x <= q[2] + 200; x += 250) for (let z = q[1]; z <= q[3] + 200; z += 250) {
      const cx = Math.min(x + 60, q[2]), cz = Math.min(z + 60, q[3]); await p.evaluate(o => { window.__go(o); }, { x: cx, z: cz, y: 300 }); await p.waitForFunction(() => window.RP && RP.City && RP.City.count && !RP.City.missing && window.__ready, null, { timeout: 60000 });
      const r = await p.evaluate(([q, cx, cz]) => { const o = {}; for (let x = Math.max(q[0], cx - 190); x < Math.min(q[2], cx + 190); x++) for (let z = Math.max(q[1], cz - 190); z < Math.min(q[3], cz + 190); z++) { if (!RP.City.at(x, z)) continue; const e = RP.City.building(x + 0.5, z + 0.5); if (!e) continue; const k = e.k + ':' + e.b, s = o[k] || (o[k] = [1e9, 1e9, -1e9, -1e9, e.top, 0]); s[0] = Math.min(s[0], x); s[1] = Math.min(s[1], z); s[2] = Math.max(s[2], x + 1); s[3] = Math.max(s[3], z + 1); s[5]++; } return o; }, [q, cx, cz]);
      for (const k in r) if (!seen[k] || r[k][5] > seen[k][5]) seen[k] = r[k];
    }
    for (const k in seen) { const s = seen[k]; console.log(k, [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2, s[2] - s[0], s[3] - s[1], +(+s[4]).toFixed(1), s[5]].join('  ')); }
  }
  await b.close();
})();
