// all views of tests/tour.json as single pictures, to go on where it stopped:  OUT=<folder> PORT= Q=medium W=960 H=600 H24=14 FROM= TO= STEP= node walkall.js [index …]
const { chromium } = require('playwright'), fs = require('fs'), E = process.env, W = +(E.W || 960), H = +(E.H || 600), OUT = E.OUT, ROOT = E.TOUR || '/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/tests/tour.json';
const all = JSON.parse(fs.readFileSync(ROOT, 'utf8')).filter(v => v.at), pick = process.argv.slice(2).map(Number); let list = all.map((v, i) => i); if (pick.length) list = pick; else list = list.filter(i => i >= +(E.FROM || 0) && i < +(E.TO || 9999) && i % +(E.STEP || 1) === +(E.OFF || 0));
(async () => {
  let b, p, n = 0, bad = 0;
  async function open() { if (b) await b.close(); b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', e => { bad++; console.log('ERROR', String(e).slice(0, 300)); }); p.on('console', m => { if (m.type() === 'error') { bad++; console.log('error', m.text().slice(0, 300)); } }); n = 0; }
  for (const i of list) {
    const f = `${OUT}/v${i}.jpg`; if (fs.existsSync(f)) continue; const v = all[i], a = v.at, t = Date.now();
    try {
      if (!b || n >= +(E.EACH || 40)) await open();
      if (!n++) await p.goto(`http://localhost:${E.PORT || 8971}/e63334287a3deaa3/slickwater/tests/fly.html?q=${E.Q || 'medium'}&x=${a[0]}&y=${a[1]}&z=${a[2]}&yaw=${a[3] || 0}&pitch=${a[4] || 0}&h=${E.H24 || 14}${E.MORE || ''}`, { timeout: 180000 });
      else await p.evaluate(o => window.__go(o), { x: a[0], y: a[1], z: a[2], yaw: a[3] || 0, pitch: a[4] || 0 });
      await p.evaluate(f => { const c = window.RP && RP.R && RP.R.camera; if (c) { c.fov = f; c.updateProjectionMatrix(); } }, a[5] || 62);
      await p.waitForFunction('window.__ready', null, { timeout: 240000 }).catch(() => { bad++; console.log('never ready: ' + v.name); });
      await p.waitForFunction(() => { const L = window.RP && RP.Landmarks; if (!L || !L.list) return true; L.now = true; return !L.list.some(o => o.on && o.detail && !o.mesh && o.d < o.near); }, null, { timeout: 60000 }).catch(() => {});
      await p.evaluate(f => { const c = RP.R.camera; if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } }, a[5] || 62); await p.waitForTimeout(300);
      await p.evaluate(() => { const e = document.getElementById('i'); if (e) e.style.opacity = 0; });
      await p.screenshot({ path: f, quality: 86, type: 'jpeg', timeout: 180000 }); const c = await p.evaluate(() => (document.getElementById('i') || {}).textContent || ''); const inside = a[1] < 4 && await p.evaluate(q => { if (RP.City.kind(q[0], q[2]) === 254) return true; const B = RP.W && RP.W.boxes || []; for (const b of B) { if (!b || b.y0 > 2.2 || b.y1 < 1.4) continue; const dx = q[0] - b.x, dz = q[2] - b.z; if (Math.abs(dx) > 90 || Math.abs(dz) > 90) continue; const s = Math.sin(b.yaw || 0), c = Math.cos(b.yaw || 0), u = dx * c - dz * s, w = dx * s + dz * c; if (Math.abs(u) < b.hx && Math.abs(w) < b.hz) return true; } return false; }, a);
      console.log(i, v.name, '|', ((Date.now() - t) / 1000).toFixed(0) + ' s', (c.match(/calls \d+ tris \d+k/) || [''])[0], inside ? 'STANDS INSIDE' : '');
    } catch (e) { bad++; console.log(i, 'FAILED', String(e).slice(0, 160)); n = 999; }
  }
  if (b) await b.close(); console.log(bad ? bad + ' problems' : 'all taken'); process.exit(0);
})();
