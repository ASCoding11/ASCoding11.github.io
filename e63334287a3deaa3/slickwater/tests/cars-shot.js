/*
 * Pictures of cars on the turntable (tests/cars.html). Needs a web server on the repo's root:  python3 -m http.server 8971
 *   W=1120 H=630 node tests/cars-shot.js "q=high&show=cab" /tmp/shots/a_ "front:30,8,6.5" "side:90,3,8" "lamp:20,10,2,0.6,0.7,2"
 * Each view is name:turn,up,dist[,x,y,z[,fov]]: turn 0 looks at the nose, 90 at the car's left side, 180 at the tail; up is how high the
 * camera is, in degrees; x, y, z the point it looks at (0, 0.7, 0). It prints draw calls and triangles.
 */
const { chromium } = require('playwright'); const [q, out, ...views] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +(process.env.W || 1120), height: +(process.env.H || 630) }, deviceScaleFactor: 1 }), errs = [];
  p.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 1500)); }); p.on('pageerror', e => errs.push('PAGE ' + String(e.stack || e).slice(0, 800)));
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 8971) + '/e63334287a3deaa3/slickwater/tests/cars.html?test=1&' + q);
  for (const v of views) {
    const i = v.indexOf(':'), a = v.slice(i + 1).split(',').map(Number), o = { turn: a[0], up: a[1], dist: a[2], at: [a[3] || 0, a[4] == null ? 0.7 : a[4], a[5] || 0], fov: a[6] || 40 };
    try { await p.waitForFunction(() => window.__stats, null, { timeout: 60000 }); await p.evaluate(x => window.__go(x), o); await p.waitForFunction(() => window.__ready, null, { timeout: 60000, polling: 100 }); } catch (e) { errs.push('timeout ' + v); break; }
    await p.screenshot({ path: out + v.slice(0, i) + '.jpg', quality: 90, type: 'jpeg', timeout: 90000 }); console.log(v, JSON.stringify(await p.evaluate(() => window.__stats)));
  }
  if (errs.length) console.log('ERRORS\n' + [...new Set(errs)].slice(0, 8).join('\n---\n')); await b.close();
})();
