/*
 * What is downloaded before the title and after it, with nothing in the cache, in the game as players get it (no ?test):  node tests/cars-load.js [low|medium|high]
 * Then: every kind of car arrives, and no car is ever without a shape.
 */
const { chromium } = require('playwright'), q = process.argv[2] || 'medium';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 480, height: 270 } }), c = await p.context().newCDPSession(p), size = {}, url = {}; let ready = false; const sum = { before: {}, after: {} }, err = [];
  await c.send('Network.enable'); await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  c.on('Network.responseReceived', e => { url[e.requestId] = e.response.url; }); c.on('Network.loadingFinished', e => { const u = url[e.requestId] || '', k = /\/assets\/([^/?]+)/.test(u) ? RegExp.$1 : 'other', o = sum[ready ? 'after' : 'before']; o[k] = (o[k] || 0) + e.encodedDataLength; });
  p.on('pageerror', e => err.push(String(e))); p.on('console', m => { if (m.type() === 'error') err.push(m.text().slice(0, 300)); });
  await p.goto(`http://localhost:${process.env.PORT || 8971}/e63334287a3deaa3/slickwater/?q=${q}`); await p.waitForFunction(() => window.__ready, null, { timeout: 200000 }); ready = true;
  const show = (n, o) => console.log(n, (Object.values(o).reduce((a, b) => a + b, 0) / 1e6).toFixed(1) + ' MB:', Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / 1e6).toFixed(2)).join(', ')); show('before the title', sum.before);
  console.log('kinds at the title:', await p.evaluate(() => Object.keys(RP.Cars.kinds).filter(RP.Cars.has).join(' '))); const t = Date.now(); let hole = 0;
  for (;;) { const s = await p.evaluate(() => ({ n: Object.keys(RP.Cars.kinds).filter(k => !RP.Cars.has(k)).length, hole: RP.Vehicles.list.filter(v => !v.h && !v.ty.air && !v.ty.water).map(v => v.type) })); if (s.hole.length) { hole++; console.log('no shape:', s.hole.join()); } if (!s.n || Date.now() - t > 240000) { console.log('kinds still missing after', ((Date.now() - t) / 1000).toFixed(0) + ' s:', s.n); break; } await p.waitForTimeout(1500); }
  show('after it', sum.after); console.log('slowest car jobs, ms:', await p.evaluate(() => Object.values(RP.sys.late).filter(j => /^car:/.test(j.name)).sort((a, b) => b.ms - a.ms).slice(0, 4).map(j => j.name + ' ' + Math.round(j.ms)).join(', ')), '| late in the look of another:', await p.evaluate(() => RP.Vehicles.list.filter(v => v.h && v.h.want).length)); if (err.length) console.log('ERRORS', [...new Set(err)].slice(0, 5).join('\n')); await b.close(); process.exit(err.length || hole ? 1 : 0);
})();
