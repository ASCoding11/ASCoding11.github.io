/*
 * The same places at many hours and in any weather, in one go (for the Light part). Needs a web server on the repo's root (see shot.js).
 *
 *   W=800 H=450 node tests/light-shot.js "q=medium&reach=250" /tmp/shots/n_ "vill,air" "6,12,19.5,20.8,23,23:rain"
 *
 * Places by name (below) or as x/y/z/yaw/pitch. An hour may carry a weather after a colon. Pictures: n_vill_19.5.jpg. EVAL=code runs in the
 * page before the pictures; SETTLE=n frames are drawn before each one.
 */
const { chromium } = require('playwright'); const [q, out, places, hours] = process.argv.slice(2);
const P = { vill: [-549, 1.7, 3164, -129, 4], soho: [58, 1.7, 4088, -21, 4], fidi: [500, 1.7, 5908, -90, 4], ts: [0, 1.7, 20, 0, 6], uws: [-900, 1.7, -2997, -90, 4], ev: [1400, 1.7, 3314, 90, 4], les: [1542, 1.7, 4295, -7, 4], dumbo: [2531, 1.7, 5451, 151, 4], fifth: [300, 1.7, -723, -90, 4], chel: [-700, 1.7, 1916, -90, 4], chelw: [-330, 1.7, 1916, -90, 3], air: [300, 420, 1500, -10, -14], top: [240, 330, 1290, 0, -60], sky: [-549, 1.7, 3164, -90, 30], roof: [900, 60, 3400, -20, 0], west: [900, 90, 3400, -90, 12], north: [1400, 60, 3314, 20, 30], south: [900, 90, 3400, 170, 10] };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +(process.env.W || 800), height: +(process.env.H || 450) }, deviceScaleFactor: 1 }), t0 = Date.now(), errs = [];
  p.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 1800)); }); p.on('pageerror', e => errs.push('PAGE ' + String(e.stack || e).slice(0, 800)));
  const names = places.split(','), at = n => P[n] || n.split('/').map(Number), f = at(names[0]);
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 8971) + '/e63334287a3deaa3/slickwater/tests/fly.html?test=1&' + q + `&x=${f[0]}&y=${f[1]}&z=${f[2]}&yaw=${f[3]}&pitch=${f[4]}`);
  await p.waitForFunction(() => window.RP && RP.City && RP.City.count > 0, null, { timeout: 40000 }).catch(e => { console.log('no city:', [...new Set(errs)].slice(0, 4).join('\n')); process.exit(1); }); await p.addStyleTag({ content: '#i{display:none}' });
  for (const n of names) for (const hw of hours.split(',')) {
    const [h, w] = hw.split(':'), a = at(n);
    await p.evaluate(([a, h, w, ev]) => { RP.Clock.set(h); if (RP.Weather.name !== (w || 'clear')) RP.Weather.set(w || 'clear', 0); if (ev && !window.__ev) { window.__ev = 1; (0, eval)(ev); } window.__go({ x: a[0], y: a[1], z: a[2], yaw: a[3], pitch: a[4] }); }, [a, +h, w, process.env.EVAL]);
    try { await p.waitForFunction(() => window.__ready, null, { timeout: 90000, polling: 100 }); } catch (e) { errs.push('timeout ' + n); }
    if (process.env.SETTLE) await p.evaluate(k => new Promise(r => { (function f() { if (k-- < 0) r(); else requestAnimationFrame(f); })(); }), +process.env.SETTLE);
    await p.screenshot({ path: out + n.replace(/\//g, '_') + '_' + hw.replace(':', '-') + '.jpg', quality: 88, type: 'jpeg', timeout: 90000 });
    console.log(n, hw, ((Date.now() - t0) / 1000).toFixed(1) + 's', await p.evaluate(() => 'el ' + RP.Sky.elev.toFixed(1) + ' X ' + RP.Sky.X.toFixed(1) + ' lamp ' + RP.Sky.lampK.toFixed(3) + ' sun ' + RP.R.sun.intensity.toFixed(2) + ' ' + RP.R.sun.color.toArray().map(x => x.toFixed(2)) + ' up ' + RP.R.hemi.color.toArray().map(x => x.toFixed(3)) + ' calls ' + RP.R.stats.calls));
  }
  if (errs.length) console.log('ERRORS\n' + [...new Set(errs)].slice(0, 8).join('\n---\n')); await b.close();
})();
