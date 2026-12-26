/*
 * What a player downloads before the title, with nothing kept from before; and that nobody is missing afterwards.
 *   node tests/load-check.js        Needs a web server on the repo's root: python3 -m http.server 8971
 * MB are counted as the files are on disk (the web server may squeeze scripts further).
 */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: 640, height: 400 } }), p = await c.newPage(), got = [], bad = [];
  if (process.env.SAVE) await p.addInitScript(s => { if (!localStorage.getItem('slickwater:save')) Object.entries(JSON.parse(s)).forEach(([k, v]) => localStorage.setItem(k, v)); }, process.env.SAVE);
  p.on('response', r => { const u = new URL(r.url()).pathname, n = +(r.headers()['content-length'] || 0); got.push([u, n]); if (r.status() >= 400) bad.push(r.status() + ' ' + u); }); p.on('pageerror', e => bad.push(String(e.stack)));
  const t0 = Date.now(); await p.goto(`http://localhost:${process.env.PORT || 8971}/e63334287a3deaa3/slickwater/?q=${process.env.Q || 'medium'}`); await p.waitForFunction('window.__ready', null, { timeout: 180000 });
  const sum = L => (L.reduce((s, x) => s + x[1], 0) / 1e6).toFixed(1), at = got.length, now = got.slice(), mine = now.filter(x => /assets\/people|blacktie\/assets/.test(x[0]));
  console.log('title after', ((Date.now() - t0) / 1000).toFixed(1), 's,', sum(now), 'MB in', at, 'files; people', sum(mine), 'MB:', mine.map(x => x[0].split('/').pop()).join(' '));
  const by = {}; now.forEach(x => { const k = x[0].replace(/^.*slickwater\//, '').split('/').slice(0, 2).join('/'); by[k] = (by[k] || 0) + x[1]; }); console.log(Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 14).map(x => x[0] + ' ' + (x[1] / 1e6).toFixed(2)).join(' · '));
  if (process.env.THEN) { const r = await p.evaluate(process.env.THEN); console.log(JSON.stringify(r)); }
  if (bad.length) console.log(bad.slice(0, 8).join('\n')); await b.close();
})();
