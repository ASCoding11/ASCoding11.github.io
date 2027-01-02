// Shared by the checks in this folder: serves the repo itself, opens the game with ?test, counts passes and failures.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), G = '/e63334287a3deaa3/blacktie/', TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm' };
let bad = 0, good = 0, base = '';
const ok = (c, what, extra) => { if (c) good++; else { bad++; console.log('FAIL', what, extra === undefined ? '' : JSON.stringify(extra)); } };
const server = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); } if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
async function page(b, o = {}) {
  const c = await b.newContext({ viewport: { width: o.w || 480, height: o.h || 300 }, hasTouch: !!o.touch, isMobile: !!o.touch, serviceWorkers: o.direct ? 'block' : 'allow' }), p = await c.newPage();   // (direct: without the site's offline copy, which would hand over files a part holds back)
  p.on('pageerror', e => ok(false, 'page error', e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::/.test(m.text())) ok(false, 'console error', m.text().slice(0, 400)); });
  await p.route(u => !u.href.startsWith(base), r => r.abort()); if (o.init) await c.addInitScript(o.init, o.arg);
  await p.goto(base + G + '?test&q=' + (o.q || 'low') + (o.query || '')); await p.waitForFunction('window.__ready', null, { timeout: 90000 }); return p;
}
// run(parts): every part at the same time, each in its own browser (or only the one named on the command line)
async function run(PARTS) {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + server.address().port;
  const names = process.argv[2] ? [process.argv[2]] : Object.keys(PARTS), t0 = Date.now(), todo = names.slice();
  const work = async () => { let n; while ((n = todo.shift())) { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }); try { await PARTS[n](b); } catch (e) { ok(false, n + ' stopped', String(e.stack || e).slice(0, 700)); } await b.close(); console.log(n + ' done, ' + Math.round((Date.now() - t0) / 1000) + ' s'); } };
  await Promise.all([work(), work(), work()]); server.close(); console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
}
module.exports = { ok, page, run };
