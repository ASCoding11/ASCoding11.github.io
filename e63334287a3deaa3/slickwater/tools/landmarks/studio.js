// node studio.js <folder with the scans, see ads.md> <out folder> [id,id]: takes the product pictures for ads.html (needs a web server on the repo's root, port 8971)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), [, , PH, OUT, only] = process.argv;
const SH = JSON.parse(fs.readFileSync(path.join(__dirname, 'shots.json')));
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 200)));
  await p.route('**/ph/**', r => { const f = path.join(PH, path.normalize(decodeURIComponent(new URL(r.request().url()).pathname.slice(4)))); f.startsWith(path.resolve(PH)) && fs.existsSync(f) ? r.fulfill({ path: f }) : r.abort(); });
  await p.goto('http://127.0.0.1:8971/e63334287a3deaa3/slickwater/tools/landmarks/studio.html'); await p.evaluate(() => ready());
  for (const s of SH) { if (only && !only.split(',').includes(s.as || s.id)) continue; const u = await p.evaluate(o => shoot(o).catch(e => 'ERR ' + e.message), s); if (u.startsWith('ERR')) console.log(s.id, u); else fs.writeFileSync(path.join(OUT, (s.as || s.id) + '.png'), Buffer.from(u.split(',')[1], 'base64')); } await b.close(); })();
