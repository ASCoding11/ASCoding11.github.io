/*
 * Trees whose trunk stands inside a wall: a hand-made building fills its lot differently from the City's plan, or the park planter took a
 * building's yard for a lawn. Walks the whole island in tests/fly.html and writes js/city/notrees.js, which js/city/trees.js reads and leaves
 * those trees (and their pits) out. Run it again after buildings were added (about 10 minutes; a web server on the repo's root, port 8971):
 *
 *   node tools/streets/intrees.js
 */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } }); p.on('pageerror', e => console.log('PAGE', String(e).slice(0, 200)));
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 8971) + '/e63334287a3deaa3/slickwater/tests/fly.html?test=1&q=low&far=0&reach=330&x=580&y=1.7&z=320&yaw=0&pitch=80', { timeout: 120000 });
  await p.waitForFunction(() => window.RP && RP.City && RP.City.on && RP.Flora && RP.Flora.addTree && RP.Flora.no, null, { timeout: 120000 });
  await p.evaluate(() => { const F = RP.Flora, old = F.addTree; F.no = () => false; window.T = new Map(); F.addTree = function (S, k, x, y, z, yaw, H, d, w) { window.T.set(x.toFixed(1) + '_' + z.toFixed(1), [k, x, z, y, w || '']); return old.apply(this, arguments); }; });
  // inside a box that reaches from below its foot to over its first metre, one you bump into and bigger than its own trunk; or in one of the City's buildings
  await p.evaluate(() => { const bf = []; window.inside = (X, Z, y) => { const W = RP.W, l = W.near(X, Z, 0.4, bf), n = W.nearN; for (let i = 0; i < n; i++) { const b = l[i]; if (b.nocol || Math.max(b.hx, b.hz) < 0.7 || b.y0 > y + 0.6 || b.y1 < y + 1.4) continue; const c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), dx = X - b.x, dz = Z - b.z, u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) < b.hx + 0.15 && Math.abs(v) < b.hz + 0.15) return true; } return y < 1.5 && !!RP.City.building(X, Z); }; });
  const bad = new Map(), t0 = Date.now(); let n = 0;
  for (let z = -1150; z < 6800; z += 300) for (let x = -1500; x < 2900; x += 300) {
    if (await p.evaluate(([x, z]) => RP.Roads.over(x, z) > 0, [x, z])) continue;
    await p.evaluate(o => window.__go(o), { x, y: 1.7, z, yaw: 0, pitch: 80 });
    try { await p.waitForFunction(() => window.__ready, null, { timeout: 60000, polling: 250 }); } catch (e) { console.log('late', x, z); }
    const r = await p.evaluate(([x, z]) => { const o = []; for (const t of window.T.values()) if (Math.abs(t[1] - x) <= 155 && Math.abs(t[2] - z) <= 155 && window.inside(t[1], t[2], t[3])) o.push([t[0], t[1], t[2], t[3], t[4]]); return o; }, [x, z]);
    r.forEach(t => bad.set(Math.round(t[1]) + ',' + Math.round(t[2]), t)); if (++n % 20 === 0) console.log(n, 'places', bad.size, 'trees in walls', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  }
  const l = [...bad.keys()].sort((a, c) => a.split(',')[1] - c.split(',')[1] || a.split(',')[0] - c.split(',')[0]);
  fs.writeFileSync(path.join(__dirname, '../../js/city/notrees.js'), '// Trees that would stand inside a wall, by their place in whole metres (written by tools/streets/intrees.js; js/city/trees.js leaves them out)\nRP.Flora.NOT = {}; (\'' + l.join(' ') + '\').split(\' \').forEach(function (k) { RP.Flora.NOT[k] = 1; });\n');
  console.log('done', n, 'places', l.length, 'trees left out'); await b.close();
})();
