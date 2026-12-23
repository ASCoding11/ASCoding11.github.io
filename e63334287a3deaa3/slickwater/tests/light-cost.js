/*
 * What a frame's pixels cost, place by place. There is no graphics card here, so the pixels are shaded by the processor: the times mean
 * nothing for a real computer, but twice the time is about twice the shading. Run it alone, or the times are worthless.
 *   node tests/light-cost.js medium "soho,ts,air" 14 ["code run in the page before the second round, to compare with the first"]
 */
const { chromium } = require('playwright'), [q, places, h, ev] = process.argv.slice(2);
const P = { soho: [58, 1.7, 4088, -21, 4], ts: [0, 1.7, 20, 0, 6], uws: [-900, 1.7, -2997, -90, 4], fidi: [500, 1.7, 5908, -90, 4], fifth: [300, 1.7, -723, -90, 4], air: [300, 160, 900, 0, -18] };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } });
  p.on('pageerror', e => console.log('PAGE ' + e)); p.on('console', m => { if (m.type() === 'error') console.log(m.text().slice(0, 900)); });
  const a = places.split(',').map(n => [n, P[n] || n.split('/').map(Number)]), f = a[0][1];
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8971}/e63334287a3deaa3/slickwater/tests/fly.html?test=1&far=0&q=${q}&reach=400&h=${h}&x=${f[0]}&y=${f[1]}&z=${f[2]}&yaw=${f[3]}&pitch=${f[4]}`);
  for (const [n, c] of a) {
    await p.evaluate(c => window.__go({ x: c[0], y: c[1], z: c[2], yaw: c[3], pitch: c[4] }), c); await p.waitForFunction(() => window.__ready, null, { timeout: 90000 });
    const time = () => p.evaluate(() => { const gl = RP.R.renderer.getContext(), px = new Uint8Array(4), t = []; for (let i = 0; i < 9; i++) { const s = performance.now(); RP.R.draw(0.016); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - s); } return t.sort((x, y) => x - y)[4]; });
    const one = await time(); let two = null; if (ev) { await p.evaluate(ev + ';window.__on && window.__on(true)'); await time(); two = await time(); await p.evaluate('window.__on && window.__on(false)'); }
    console.log(q, n, one.toFixed(0) + ' ms', two == null ? '' : 'then ' + two.toFixed(0) + ' ms', 'calls', await p.evaluate(() => RP.R.stats.calls));
  }
  await b.close();
})();
