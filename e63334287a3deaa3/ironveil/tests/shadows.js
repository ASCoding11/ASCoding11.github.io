/* WWII: Frontline and Warzone: the shadows' shaders are all built behind the loading screen, for both ways the picture is drawn: with your gun in it, and
   without (behind the scope, in a film, shot down in Warzone), which has one light fewer and so needs a set of its own. A computer-size window. Everything
   on the map is shown at once, the picture is drawn with the gun and without it, and nothing may be built then. Q=medium or low for the other presets.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/shadows.js [mission ... | warzone] */
const { chromium } = require('playwright');
const ROOT = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/', Q = process.env.Q || 'high', want = process.argv.slice(2);
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  for (const id of want.length ? want : ['clocktower', 'warzone']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), p = await ctx.newPage(), errs = []; p.setDefaultTimeout(120000); p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 300)));
    await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    console.log(id + ' (' + Q + ')'); await p.goto(id === 'warzone' ? ROOT + 'warzone/?q=' + Q : ROOT + 'ironveil/?unlock&nocine&q=' + Q + '&m=' + id); await p.waitForFunction(() => window.__ready);
    // the drawing itself is only wanted below, so the game's own is left out while the mission starts
    if (id !== 'warzone') {
      await p.evaluate(() => { const R = MO.R; window.__draw = R.render; R.render = () => {}; __mo.deploy(false); });
      await p.waitForFunction(() => MO.mission.state === 'play' || MO.mission.state === 'intro'); await p.evaluate(() => { __mo.step(30); MO.mission.state = 'pause'; });
    }
    const got = await p.evaluate(() => {
      const R = MO.R, draw = window.__draw || R.render, of = () => R.renderer.info.programs, depth = () => of().filter((x) => /depth/i.test(x.name + x.cacheKey.slice(0, 12))).length; R.render = () => {};
      R.scene.traverse((o) => { o.visible = true; o.frustumCulled = false; }); const had = depth(), late = {};
      for (const gun of [true, false]) { const was = new Set(of()); R.hideWeapon = !gun; for (let i = 0; i < 2; i++) { R.frame = 0; draw.call(R, MO.time, 0.016); } late[gun ? 'gun' : 'bare'] = of().filter((x) => !was.has(x)).map((x) => x.name + ' ' + x.cacheKey.split(',')[0].slice(0, 20)); }
      return { had, late }; });
    check(got.had > 2, 'the shadows have shaders at all', got.had);
    check(!got.late.gun.length, 'nothing is built for the picture with the gun', got.late.gun);
    check(!got.late.bare.length, 'nothing is built for the picture without it', got.late.bare);
    check(!errs.length, 'no page errors', errs); await ctx.close();
  }
  await browser.close(); console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0);
})();
