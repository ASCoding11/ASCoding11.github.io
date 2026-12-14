/* HUD with the real systems: node tests/hud-live.js [query]   (default: every system). Exit 1 on a HUD error.
   Starts a game, steps it, raises heat through SW.heat.add when heat.js is there, opens the map and pause, and saves
   screenshots to SHOTS (default /tmp/hud-agent/shots). Errors from other systems are listed but do not fail this. */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8816', SHOTS = process.env.SHOTS || '/tmp/hud-agent/shots';
require('fs').mkdirSync(SHOTS, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  for (const vp of [{ name: 'live-1366', o: { viewport: { width: 1366, height: 768 } } }, { name: 'live-phone', o: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } }]) {
    const ctx = await b.newContext(vp.o), p = await ctx.newPage(), errs = [];
    p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|404|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    p.on('pageerror', (e) => errs.push(String(e)));
    await p.addInitScript(() => { try { localStorage.setItem('slickwater:preview', '1'); } catch (e) {} });
    await p.goto(BASE + '/e63334287a3deaa3/slickwater/?test&manual&' + (process.argv[2] || ''));
    await p.waitForFunction('window.__ready', null, { timeout: 90000 });
    await p.evaluate(() => __sw.step(3)); await p.waitForTimeout(300); await p.screenshot({ path: SHOTS + '/' + vp.name + '-title.png' });
    await p.evaluate(() => { __sw.start(); __sw.step(40); });
    await p.waitForTimeout(300); await p.screenshot({ path: SHOTS + '/' + vp.name + '-play.png' });
    const heat = await p.evaluate(() => { if (!SW.heat || !SW.heat.add) return null; SW.heat.add(2, SW.player.pos.x, SW.player.pos.z); __sw.step(30); return [SW.heat.level, SW.heat.state, document.querySelectorAll('.chev.on').length, !document.querySelector('.sw-heat').hidden]; });
    if (heat) ok(heat[0] === 0 ? !heat[3] : heat[2] === heat[0] && heat[3], vp.name + ' heat meter matches SW.heat ' + JSON.stringify(heat));
    await p.waitForTimeout(300); await p.screenshot({ path: SHOTS + '/' + vp.name + '-heat.png' });
    await p.evaluate(() => { SW.hud.toggleMap(); __sw.step(2); }); await p.waitForTimeout(300); await p.screenshot({ path: SHOTS + '/' + vp.name + '-map.png' });
    await p.evaluate(() => { SW.hud.toggleMap(); SW.game.pause(); __sw.step(2); }); await p.waitForTimeout(300); await p.screenshot({ path: SHOTS + '/' + vp.name + '-pause.png' });
    const se = await p.evaluate(() => SW.errors.slice());
    const hudErr = se.filter((e) => /^hud\.|hud\.js/.test(e)).concat(errs.filter((e) => /hud\.js/.test(e)));
    ok(!hudErr.length, vp.name + ' no HUD errors ' + hudErr.join(' | '));
    if (se.length || errs.length) console.log('     other errors:', JSON.stringify(se.concat(errs)).slice(0, 600));
    await ctx.close();
  }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
