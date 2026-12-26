/*
 * Takes the pictures of the far trees (assets/streets/far.webp): every kind from sixteen sides, colour, direction and cut-out one above the
 * other. Run it whenever a tree (js/city/trees.js), its leaves or its bark change:
 *   python3 -m http.server 8971      in the repo's folder, then
 *   node tools/streets/far.js && python3 -I tools/streets/far.py
 * Needs Playwright with Chromium, Python 3 with numpy and Pillow.
 */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } });
  p.on('pageerror', e => console.log('PAGE', e.stack)); await p.addInitScript(() => { const t = setInterval(() => { if (window.RP && RP.Pool) { RP.Pool.noFar = true; clearInterval(t); } }, 0); });
  await p.goto((process.env.URL || 'http://127.0.0.1:8971') + '/e63334287a3deaa3/slickwater/tests/fly.html?q=medium&reach=60&x=1400&y=1.7&z=3314'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const X = 4, n = await p.evaluate(X => { const P = RP.Pool, N = RP.Flora.treeNames; window.__px = P.bake(N, 1, X); return N.length; }, X), dir = path.join(require('os').tmpdir(), 'gb-far'); fs.mkdirSync(dir, { recursive: true });
  for (let k = 0; k < 2; k++) { const f = fs.openSync(path.join(dir, k + '.rgba'), 'w'), L = await p.evaluate(k => __px[k].length, k), S = 6e6; for (let o = 0; o < L; o += S) fs.writeSync(f, Buffer.from(await p.evaluate(([k, o, S]) => { const a = __px[k].subarray(o, o + S); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); }, [k, o, S]), 'base64')); fs.closeSync(f); }
  fs.writeFileSync(path.join(dir, 'size'), [96, X, n].join(' ')); console.log(n + ' kinds in ' + dir); await b.close();
})();
