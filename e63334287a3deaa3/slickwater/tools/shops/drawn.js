/*
 * What stands in the game, for match.py: every shop as it is drawn (the iron fronts, old houses, hand-made blocks and the windows of OWN in shops.js included), all over Manhattan below 60th Street.
 *   PROBE: opens tests/fly.html on a web server at the repo's root (port 8971), goes from place to place and writes [[x, z, nx, nz, kind, width], …]
 *   node tools/shops/drawn.js WORK/drawn.json
 */
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 160, height: 100 } }), all = new Map();
  await p.goto('http://127.0.0.1:8971/e63334287a3deaa3/slickwater/tests/fly.html?test=1&q=low&reach=700&h=12&x=0&y=1.7&z=0&yaw=0&pitch=80');
  for (let z = -900; z <= 5700; z += 900) for (let x = -900; x <= 2300; x += 800) {
    await p.evaluate(o => window.__go && window.RP && RP.Roads && RP.Roads.N.length && window.__go(o), { x, y: 1.7, z, yaw: 0, pitch: 80 });
    try { await p.waitForFunction(() => window.__ready, null, { timeout: 60000, polling: 300 }); } catch (e) { console.log('not everything there', x, z); }
    const l = await p.evaluate(() => { const S = RP.Shopfront, o = []; Object.values(RP.City.tiles).forEach(t => S.of(t).forEach(f => f.shops.forEach((s, i) => { const u = (s.at + s.c / 2) * f.cw, r = v => Math.round(v * 10) / 10; o.push([r(t.x0 + 128 + f.x + f.dx * u), r(t.z0 + 128 + f.z + f.dz * u), r(f.nx), r(f.nz), s.K ? s.K.name : 'none', r(s.c * f.cw)]); }))); return o; });
    if (z === 5700 - 300 && x === 2300) (await p.evaluate(() => { const o = [], r = v => Math.round(v * 10) / 10; RP.Shops.OWN.forEach(q => { const L = Math.hypot(q[2] - q[0], q[3] - q[1]), dx = (q[2] - q[0]) / L, dz = (q[3] - q[1]) / L, K = q[12].split(' '); K.forEach((k, i) => { const u = (i + 0.5) / K.length * L; o.push([r(q[0] + dx * u), r(q[1] + dz * u), r(-dz), r(dx), k, r(L / K.length)]); }); }); return o; })).forEach(s => l.push(s));   // goods behind the windows of hand-made buildings
    l.forEach(s => all.set(s[0] + ',' + s[1], s)); console.log(x, z, all.size);
  }
  fs.writeFileSync(process.argv[2], JSON.stringify([...all.values()])); await b.close();
})();
