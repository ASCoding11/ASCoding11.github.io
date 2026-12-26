// Where the City has land by the rivers, so that a park never hangs over the water:  node tools/parks/land.js outdir part parts park-id ...
// writes one file of 256 x 256 bits a tile (1 land). land.py makes outlines of them. Needs the web server (see tests/shot.js)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'); const [out, part, parts, ...ids] = process.argv.slice(2);
(async () => {
  const ix = JSON.parse(fs.readFileSync(path.join(__dirname, '../../assets/parks/index.json'))), T = {}; ids.forEach(id => { const b = ix[id]; for (let x = Math.floor(b[0] / 256); x * 256 < b[2]; x++) for (let z = Math.floor(b[1] / 256); z * 256 < b[3]; z++) T[x + '_' + z] = [x, z]; });
  const l = Object.values(T).filter((q, i) => i % parts == part && !fs.existsSync(out + '/' + q.join('_') + '.txt')), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 64, height: 40 } }); let on = false;
  for (const [x, z] of l) {
    const q = { x: x * 256 + 128, z: z * 256 + 128, y: 300 }; if (!on) { await p.goto('http://127.0.0.1:' + (process.env.PORT || 8971) + `/e63334287a3deaa3/slickwater/tests/fly.html?q=low&reach=30&far=0&with=base%20light%20city&x=${q.x}&z=${q.z}&y=300`); on = true; } await p.evaluate(o => window.__go(o), q);
    const L = await p.evaluate(([x, z]) => RP.City.listed(x, z), [q.x, q.z]); if (!L) { fs.writeFileSync(out + '/' + x + '_' + z + '.txt', ''); continue; } await p.waitForFunction(([x, z]) => RP.City.at(x, z), [q.x, q.z], { timeout: 60000 });
    fs.writeFileSync(out + '/' + x + '_' + z + '.txt', await p.evaluate(([x, z]) => { const t = RP.City.at(x, z); let s = ''; for (let j = 0; j < 256; j++) { for (let i = 0; i < 256; i += 4) { let v = 0; for (let k = 0; k < 4; k++) if (t.kinds[(j * 2 + 1) * 512 + (i + k) * 2 + 1] !== 255) v |= 1 << k; s += v.toString(16); } } return s; }, [q.x, q.z]));
  }
  console.log('part', part, l.length, 'tiles'); await b.close();
})();
