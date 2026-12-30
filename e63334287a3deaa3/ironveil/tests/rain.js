/* WWII: Frontline: rain only ever adds light. The same moment is drawn with the rain and without it, on the two wettest maps: no part of the picture may be darker for
   the rain, and there must be rain to see. (Until 25 December 2026 every drop had a row of black dots down it.) A computer's window; a minute.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/rain.js [mission ...] */
const { chromium } = require('playwright');
const HOME = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/ironveil/?unlock&nocine&q=high&m=', want = process.argv.slice(2);
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  for (const id of want.length ? want : ['nightdrop', 'crossroads']) {
    const p = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 300)));
    await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); Element.prototype.requestPointerLock = () => {}; }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(HOME + id); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await p.evaluate(() => { window.requestAnimationFrame = () => 0; __mo.deploy(false); }); await p.waitForFunction(() => /intro|play/.test(MO.mission.state), null, { timeout: 60000, polling: 100 });
    const r = await p.evaluate(() => { const R = MO.R, k = MO.fx.rain.material.uniforms.uK, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), el = R.renderer.domElement; c.width = el.width; c.height = el.height; __mo.step(60);
      const shot = (on) => { k.value = on; R.render(MO.time, 0); x.drawImage(el, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; }, was = k.value, o1 = (shot(0), shot(0)), off = shot(0), on = shot(was); let dark = 0, lit = 0, worst = 0, self = 0;
      for (let i = 0; i < on.length; i += 4) { if (Math.abs(o1[i] + o1[i + 1] + o1[i + 2] - off[i] - off[i + 1] - off[i + 2]) > 12) self++; const d = on[i] + on[i + 1] + on[i + 2] - off[i] - off[i + 1] - off[i + 2]; if (d < -12) dark++; if (d > 12) lit++; worst = Math.min(worst, d); } return { dark: dark, lit: lit, worst: worst, self: self, of: on.length / 4 }; });
    check(r.self === 0, id + ': the same moment draws the same twice', r); check(r.dark === 0, id + ': the rain darkens nothing', r); check(r.lit > r.of * 0.001 && r.lit < r.of * 0.12, id + ': rain to see, and not a curtain: ' + (100 * r.lit / r.of).toFixed(1) + '% of the picture', r); check(!errs.length, id + ': no errors', errs); await p.close(); }
  await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log(e); process.exit(1); });
