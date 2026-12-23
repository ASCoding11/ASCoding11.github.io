/*
 * What a room costs on the main thread when you walk up to it in the middle of a game:  node tests/rooms-cost.js [garage diner ...]
 * Needs a web server on the repo's root (python3 -m http.server 8971). Script time only (there is no graphics card here): every job by name, slowest
 * first, then the worst frame of the whole system while the room comes, while it stands there, while the hour changes, and on leaving.
 */
const { chromium } = require('playwright'), names = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.on('pageerror', e => console.log(String(e.stack || e).slice(0, 400)));
  for (const id of names.length ? names : ['garage', 'diner']) {
    await p.goto(`http://127.0.0.1:${process.env.PORT || 8971}/e63334287a3deaa3/slickwater/tests/rooms.html?test=1&q=${process.env.Q || 'medium'}&reach=60&room=${id}&x=0&y=1.6&z=-4`);
    await p.waitForFunction(i => window.RP && RP.Rooms && RP.Rooms.all[i] && RP.Rooms.all[i].st === 'in' && window.__ready, id, { timeout: 100000 });
    const o = await p.evaluate(async id => {
      const X = RP.Rooms, r = X.all[id], S = RP.sys.get('rooms'), f = RP.G.focus, keep = { focus: f }, out = {}, wait = ms => new Promise(k => setTimeout(k, ms)), run = () => { const t = performance.now(); S.frame(.016, .016, false); return performance.now() - t; };
      const real = RP.sys.run; RP.sys.run = () => {}; RP.R.draw = () => {}; X.now = false; RP.G.loading = false; RP.G.focus = { x: f.x + 400, y: 0, z: f.z }; let m = 0; for (let i = 0; i < 40; i++) m = Math.max(m, run()); out.leaving = m; if (r.st !== 'far') out.odd = r.st; await wait(300);
      for (const pass of ['first', 'again']) { RP.G.focus = f; X.log = []; m = 0; let n = 0, t0 = performance.now(); while (r.st !== 'in' && performance.now() - t0 < 30000) { m = Math.max(m, run()); n++; await wait(8); } out[pass] = { worst: m, frames: n, took: performance.now() - t0, jobs: X.log.sort((a, b) => b[1] - a[1]).slice(0, 7).map(q => q[0] + ' ' + q[1].toFixed(1)).join(', ') }; m = 0; for (let i = 0; i < 60; i++) m = Math.max(m, run()); out[pass].there = m; if (pass === 'first') { RP.G.focus = { x: f.x + 400, y: 0, z: f.z }; for (let i = 0; i < 40; i++) run(); await wait(200); } }
      const day = RP.CityLight.U.uSkyC.value.slice ? RP.CityLight.U.uSkyC.value : null; const L = []; if (day) for (let i = 0; i < 20; i++) { day[0] *= .97; day[1] *= .97; day[2] *= .97; L.push(run()); } out.hour = Math.max(...L, 0); return out;
    }, id);
    const q = v => (+v).toFixed(1); console.log(id, 'leaving', q(o.leaving), 'ms · hour changing', q(o.hour), o.odd || ''); for (const k of ['first', 'again']) console.log('  ' + k, 'worst frame', q(o[k].worst), 'in', o[k].frames, 'frames,', (o[k].took / 1000).toFixed(1), 's · standing there', q(o[k].there), '·', o[k].jobs);
  }
  await b.close();
})();
