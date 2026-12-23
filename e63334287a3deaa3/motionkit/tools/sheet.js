/* A picture of moves, frame by frame:
 *   node motionkit/tools/sheet.js out.png '{"rows":["jumpHigh legPush=36 armSwing=25","cross"],"cols":8,"view":"side","body":"brute"}'
 * A row is a recipe, or { move, sliders, body, props, looks, t0, t1, view }. Also: view side front back three close; w and h of each picture; t0 and t1 in
 * seconds to look closer; zoom, metres of height shown. Needs playwright and lib/three/r187 in a folder above motionkit */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), KIT = path.join(__dirname, '..');
let root = KIT; while (!fs.existsSync(path.join(root, 'lib/three/r187/three.min.js'))) { if (root === path.dirname(root)) throw new Error('lib/three/r187 is not in any folder above motionkit'); root = path.dirname(root); }
const T = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); } }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.type() === 'error' || /tris/.test(m.text())) console.log('console', m.text().slice(0, 400)); });
  await p.goto(`http://localhost:${srv.address().port}/${path.relative(root, __dirname).split(path.sep).join('/')}/sheet.html`); await p.evaluate(() => window.ready);
  for (let i = 2; i < process.argv.length; i += 2) { const o = JSON.parse(process.argv[i + 1]); console.log(process.argv[i], (await p.evaluate(o => window.sheet(o), o)).join(' | ')); const u = await p.evaluate(() => document.querySelector('canvas').toDataURL('image/png')); fs.writeFileSync(process.argv[i], Buffer.from(u.split(',')[1], 'base64')); }
  await b.close(); srv.close();
})();
