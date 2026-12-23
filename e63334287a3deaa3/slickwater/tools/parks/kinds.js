// What the City has on the ground inside a box, a byte a metre (RP.City.kind; 254: a building), for blocks.py:  node tools/parks/kinds.js x0 z0 x1 z1 out.bin
// Needs the web server (see tests/shot.js)
const { chromium } = require('playwright'), fs = require('fs'); const [x0, z0, x1, z1] = process.argv.slice(2, 6).map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 64, height: 40 } }), w = x1 - x0, A = Buffer.alloc(w * (z1 - z0), 255);
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 8971) + `/e63334287a3deaa3/slickwater/tests/fly.html?q=low&reach=200&far=0&with=base%20light%20city&x=${x0 + 100}&z=${z0 + 100}&y=300`);
  for (let z = z0; z < z1; z += 200) for (let x = x0; x < x1; x += 200) {
    await p.evaluate(o => window.__go(o), { x: x + 100, z: z + 100, y: 300 }); await p.waitForFunction(() => window.RP && RP.City && RP.City.count && !RP.City.missing && window.__ready, null, { timeout: 60000 });
    const W = Math.min(200, x1 - x), H = Math.min(200, z1 - z), r = await p.evaluate(([x, z, W, H]) => { const o = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) o.push(RP.City.building(x + i + 0.5, z + j + 0.5) ? 254 : RP.City.kind(x + i + 0.5, z + j + 0.5)); return o; }, [x, z, W, H]);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) A[(z - z0 + j) * w + x - x0 + i] = r[j * W + i];
  }
  fs.writeFileSync(process.argv[6], A); await b.close();
})();
