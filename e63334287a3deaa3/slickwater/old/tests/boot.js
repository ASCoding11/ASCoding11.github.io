const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage(); const errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('slickwater:preview', '1'); } catch (e) {} });
  await p.goto((process.env.BASE || 'http://localhost:8801') + '/e63334287a3deaa3/slickwater/?test&manual&' + (process.argv[2] || ''));
  await p.waitForFunction('window.__ready', null, { timeout: 30000 });
  const s = await p.evaluate(() => { __sw.start(); __sw.step(30); return __sw.snapshot(); }); console.log(JSON.stringify(s), errs.filter((e) => !/fonts|ERR_|404/.test(e)));
  await p.screenshot({ path: '/tmp/boot.png' }); await b.close(); })();
