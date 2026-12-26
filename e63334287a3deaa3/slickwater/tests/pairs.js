// The game from where the open street photos of tools/photos/pairs.json were taken, in their shape and with their lens: node tests/pairs.js <folder> [n ...]
// (Q, PORT, H24 = the hour, REACH; an entry's own hour is hr, its weather wx). Then python3 -B tools/photos/pairs.py join|tone <folder>. The photos: pairs.py fetch.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), E = process.env, [dir, ...ids] = process.argv.slice(2); if (!dir) { console.log('node tests/pairs.js <folder> [n ...]'); process.exit(1); }
const L = JSON.parse(fs.readFileSync(path.join(__dirname, '../tools/photos/pairs.json'), 'utf8')).filter(r => ids.length ? ids.includes(String(r.n)) : r.placed); fs.mkdirSync(dir, { recursive: true });
(async () => {
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), t0 = Date.now(); let p = null, was = null;
for (const r of L) {
  const k = 900 / Math.max(r.w, r.h), size = { width: Math.round(r.w * k), height: Math.round(r.h * k) }, hour = E.H24 || r.hr || '', wx = r.wx || '';
  if (!p || hour + wx !== was) {   // (another hour or other weather needs a new page)
    if (p) await p.close(); was = hour + wx;
    p = await b.newPage({ viewport: size }); p.on('pageerror', e => console.log('ERROR', String(e).slice(0, 400))); p.on('console', m => { if (m.type() === 'error') console.log('error', m.text().slice(0, 600)); });
    await p.goto(`http://localhost:${E.PORT || 8971}/e63334287a3deaa3/slickwater/tests/fly.html?q=${E.Q || 'medium'}&x=${r.x}&y=${r.y}&z=${r.z}&yaw=${r.yaw}&pitch=${r.pitch}${hour ? '&h=' + hour : ''}${wx ? '&weather=' + wx : ''}${E.REACH ? '&reach=' + E.REACH : ''}`);
  } else { await p.setViewportSize(size); await p.evaluate(o => window.__go(o), { x: r.x, y: r.y, z: r.z, yaw: r.yaw, pitch: r.pitch }); }
  await p.waitForFunction('window.__ready', null, { timeout: 240000 }).catch(() => console.log('never ready', r.n));
  await p.evaluate(f => { const c = RP.R.camera; c.fov = f; c.updateProjectionMatrix(); }, r.fov); await p.waitForTimeout(1200); await p.waitForFunction('window.__ready', null, { timeout: 100000 }).catch(() => 0);
  await p.screenshot({ path: `${dir}/g${r.n}.jpg`, quality: 90, type: 'jpeg', timeout: 180000 }); console.log(r.n, r.at, ((Date.now() - t0) / 1000).toFixed(0) + ' s');
}
await b.close();
})();
