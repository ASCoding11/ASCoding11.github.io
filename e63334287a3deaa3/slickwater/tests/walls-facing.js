// node tests/walls-facing.js [q] [far]: facade.js draws only the walls that can face you. The same views with and without that must be the same picture, but for one dot in a thousand (slivers at corners, where the back of a wall showed through a crack).
const { chromium } = require('playwright');
(async () => {
  const q = process.argv[2] || 'low', PORT = process.env.PORT || 8971, V = [[881.5, 1.7, 4294.5, 195, 6], [0, 1.7, 60, 180, 12], [0, 1.7, 60, 20, 5], [330, 1.7, 5600, 330, 15], [0, 60, 60, 140, -25], [-420, 24, 3300, 240, -20], [600, 260, 2500, 200, -30], [-1100, 3.5, 2300, 75, 2]], FAR = [[1900, 3, 5600, 270, 6], [1900, 30, 4300, 300, 2], [-1500, 3, 4300, 60, 6], [0, 150, 60, 180, -8], [0, 380, 60, 180, -14], [881, 90, 4294, 0, -4], [300, 420, 5600, 0, -12], [-1200, 250, 1200, 140, -10]];
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }); let bad = 0;
  p.on('pageerror', e => { if (bad++ < 4) console.log('PAGE ' + e); }); p.on('console', m => { if (m.type() === 'error') { if (bad++ < 4) console.log(m.text().slice(0, 400)); } });
  for (const [x, y, z, yaw, pitch] of process.argv[3] === 'far' ? FAR : V) {
    await p.goto(`http://127.0.0.1:${PORT}/e63334287a3deaa3/slickwater/tests/fly.html?test=1&q=${q}&reach=300&h=15&x=${x}&y=${y}&z=${z}&yaw=${yaw}&pitch=${pitch}`); await p.waitForFunction('window.__ready', null, { timeout: 120000 });
    const o = await p.evaluate(() => {
      const R = RP.R, r = R.renderer, gl = r.getContext(), F = RP.Facade, rt = new THREE.WebGLRenderTarget(640, 360), shot = on => { F.facing = RP.Landmarks.cull = RP.Hidden.on = on; r.info.reset(); const auto = r.info.autoReset; r.info.autoReset = false; r.setRenderTarget(rt); r.clear(); r.render(R.scene, R.camera); r.info.autoReset = auto; const px = new Uint8Array(640 * 360 * 4), t = r.info.render.triangles; r.readRenderTargetPixels(rt, 0, 0, 640, 360, px); r.setRenderTarget(null); return [px, t]; };
      R.draw(0.016); const a = shot(true), a2 = shot(true), c = shot(false); F.facing = RP.Landmarks.cull = RP.Hidden.on = true; const diff = (u, v) => { let n = 0; for (let i = 0; i < u.length; i += 4) if (Math.max(Math.abs(u[i] - v[i]), Math.abs(u[i + 1] - v[i + 1]), Math.abs(u[i + 2] - v[i + 2])) > 3) n++; return n; };
      return { dots: diff(a[0], c[0]), noise: diff(a[0], a2[0]), tri: a[1], was: c[1] };
    });
    const ok = o.dots <= o.noise + 230; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', [x, y, z, yaw, pitch].join('/').padEnd(26), 'dots that differ', o.dots, `(same picture twice: ${o.noise})`, 'triangles', Math.round(o.was / 1000) + 'k ->', Math.round(o.tri / 1000) + 'k');
  }
  await b.close(); console.log(bad ? bad + ' FAILURES' : 'all good'); process.exit(bad ? 1 : 0);
})();
