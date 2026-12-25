/* What Boostball's tests share: a small web server for a copy of the site, a browser, and a page with the game open and
   nothing live touched (no Firebase, no relay, no fonts, no ads). GAME=<folder> tests another copy of the site (a
   check-out of an older commit, for before and after). A test drives time itself through window.__bb (see the end of
   ../index.html), so results don't depend on how fast this machine draws. */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const HERE = path.join(__dirname, '../../..'), G = '/e63334287a3deaa3/boostball/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const serve = (root) => new Promise((res) => {
  const s = http.createServer((q, r) => {
    let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
    if (f.endsWith('/')) f += 'index.html';
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); });
  });
  s.listen(0, '127.0.0.1', () => res(s));
});
const SIZES = {
  laptop: { viewport: { width: 1366, height: 768 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  side: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true },
  small: { viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true },
  short: { viewport: { width: 568, height: 320 }, hasTouch: true, isMobile: true },
  tablet: { viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }
};
const HUSH = /\/(party|social|elo|gamechat|leaderboard|miles|account|account-nudge|stats|adrefresh|netrelay-config|loadscreen)\.js/;
async function start(root) {
  const server = await serve(path.resolve(root || process.env.GAME || HERE)), base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  return {
    browser, base,
    // o: size (SIZES), query, hash, store (localStorage before the page opens), firebase (fakenet.js's page script), uid, scale
    async open(o) {
      o = o || {};
      const ctx = await browser.newContext(Object.assign({ deviceScaleFactor: o.scale || 1 }, SIZES[o.size || 'laptop']));
      const page = await ctx.newPage(); page.errs = [];
      page.on('pageerror', (e) => page.errs.push(e.stack || String(e)));
      page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_|404/.test(m.text())) page.errs.push(m.text()); });
      await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
      await page.route(HUSH, (r) => r.fulfill({ contentType: 'text/javascript', body: /netrelay-config/.test(r.request().url()) ? 'window.RELAY_ROOMS=()=>false;' : '' }));
      if (o.store) await page.addInitScript((s) => { for (const k in s) try { if (localStorage.getItem('boostball-' + k) === null) localStorage.setItem('boostball-' + k, s[k]); } catch (e) { } }, o.store);
      if (o.net) await o.net.attach(page, o.uid || 'u' + Math.random().toString(36).slice(2, 8));
      await page.goto(base + G + (o.query || '') + (o.hash || ''));
      try { await page.waitForFunction(() => window.__bb && window.__bb.state === 'menu', null, { timeout: 60000 }); } catch (e) { throw new Error('the game did not start: ' + (page.errs[0] || e.message)); }
      return page;
    },
    async stop() { await browser.close(); server.close(); }
  };
}
let bad = 0;
const check = (ok, what, got) => { console.log((ok ? '  ok   ' : '  FAIL ') + what + (got === undefined ? '' : '  (' + (typeof got === 'string' ? got : JSON.stringify(got)) + ')')); if (!ok) bad++; return ok; };
const done = () => { console.log(bad ? bad + ' failed' : 'all good'); process.exitCode = bad ? 1 : 0; };
module.exports = { start, check, done, SIZES, HERE };
