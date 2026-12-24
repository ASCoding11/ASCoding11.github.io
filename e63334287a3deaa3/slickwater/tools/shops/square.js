/*
 * Where Times Square's screens deal out the street floor (kind 'shops' of js/city/screens.js: advert after advert, whatever trade really stands there):
 * writes WORK/square.json, one { L: [x, z, …] left to right, y0, y1 } a wall, for square.py.
 *   node tools/shops/square.js WORK/square.json      (from the game's folder; a web server on the repo's root, port 8971)
 */
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/js\/city\/screens\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync('js/city/screens.js', 'utf8').replace('S.add = function (L, y0, y1, o) {', "S.add = function (L, y0, y1, o) { if (o && o.kind === 'shops') (window.__sq = window.__sq || []).push({ L: L.slice(), y0, y1, ads: o.ads, b: o.b });") }));
  await p.goto('http://127.0.0.1:8971/e63334287a3deaa3/slickwater/tests/fly.html?test=1&q=low&reach=300&h=12&x=0&y=1.7&z=0&yaw=0&pitch=80');
  await p.waitForFunction(() => window.__ready, null, { timeout: 90000, polling: 300 });
  const l = await p.evaluate(() => window.__sq); fs.writeFileSync(process.argv[2], JSON.stringify(l)); console.log(l && l.length); await b.close();
})();
