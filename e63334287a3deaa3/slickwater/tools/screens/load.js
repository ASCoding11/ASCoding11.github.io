// What the loading bar needs to know: how much is fetched before the city is laid out, for each quality, sent the way the site sends it
// (text packed, the rest as it is), and whether the bar tells the truth on a slow line.
//   node tools/screens/load.js [quality,quality] [Mbit/s] [WxH] [touch]     node tools/screens/load.js low,medium,high      node tools/screens/load.js medium 8
// Put the KB into kb in index.html (a few per cent less: the bar jumps the rest). Needs Playwright.
const { chromium } = require('playwright'), http = require('http'), zlib = require('zlib'), fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../../../..'), mem = {};
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => {
  let f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (f.endsWith('/')) f += 'index.html'; const e = path.extname(f), z = /^\.(html|js|mjs|css|json|svg)$/.test(e);
  try { const b = mem[f] || (mem[f] = z ? zlib.gzipSync(fs.readFileSync(f)) : fs.readFileSync(f)); r.writeHead(200, Object.assign({ 'Content-Type': TYPE[e] || 'application/octet-stream', 'Content-Length': b.length }, z ? { 'Content-Encoding': 'gzip' } : {})); r.end(b); } catch (x) { r.writeHead(404); r.end(); }
}).listen(0, '127.0.0.1', async () => {
  const [qs, mbit, size, touch] = process.argv.slice(2), [w, h] = (size || '1366x768').split('x').map(Number);
  for (const q of (qs || 'low,medium,high').split(',')) {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), x = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch }), p = await x.newPage(), c = await x.newCDPSession(p);
    await c.send('Network.enable'); if (+mbit) await c.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: mbit * 125000, uploadThroughput: 1e6 });
    await p.addInitScript(q => { performance.setResourceTimingBufferSize(3000); try { localStorage.setItem('slickwater:settings', JSON.stringify({ quality: q })); } catch (e) {} window._log = []; let last = '';
      setInterval(() => { const e = document.querySelector('#ls .ls-say'); if (!e) return; const s = [...document.querySelectorAll('#ls .ls-bar i')].map(i => Math.round(100 * (+i.style.getPropertyValue('--k') || 0))).join('/'); if (s !== last) { last = s; _log.push([Math.round(performance.now()), s]); } }, 50); }, q);
    await p.goto(`http://127.0.0.1:${srv.address().port}/e63334287a3deaa3/slickwater/`, { waitUntil: 'commit' });
    await p.waitForFunction(() => window.RP && RP.loadMs, null, { timeout: 110000, polling: 500 });
    const o = await p.evaluate(() => { const R = performance.getEntriesByType('resource').filter(r => r.responseEnd <= RP.loadMs), full = _log.find(l => /^100/.test(l[1])); return { kb: Math.round(R.reduce((a, r) => a + r.encodedBodySize, 0) / 1024), files: R.length, last: Math.round(Math.max(...R.map(r => r.responseEnd))), done: Math.round(RP.loadMs), full: full && full[0], at: _log.filter(l => l[0] < RP.loadMs).filter((l, i, a) => i % Math.ceil(a.length / 12) === 0 || i === a.length - 1).map(l => (l[0] / 1000).toFixed(1) + 's ' + l[1].split('/')[0] + '%').join('  ') }; });
    console.log(`${q}: ${o.kb} KB in ${o.files} files; all there after ${o.done} ms, bar full after ${o.full || 'that'}\n  ${o.at}`); await b.close();
  }
  srv.close(); process.exit(0);
});
