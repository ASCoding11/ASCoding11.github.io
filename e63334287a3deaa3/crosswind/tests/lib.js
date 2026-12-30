/* Crosswind tests: shared browser opener. Serve the repo root (python3 -m http.server 8107), then run a script in this folder with node.
   BASE=http://localhost:8107 by default. Every page collects console errors, page errors and failed requests in page.bad. */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8107';
const URL = BASE + '/e63334287a3deaa3/crosswind/?test';
const ALLOW = [/fonts\.g(oogleapis|static)\.com/, /GPU stall due to ReadPixels/, /Automatic fallback to software WebGL/, /GroupMarkerNotSet/];
async function open(opts = {}) {
  const browser = opts.browser || await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'] });
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1366, height: 768 } }, opts.context || {}));
  if (opts.init) await ctx.addInitScript(opts.init);
  const page = await ctx.newPage(); page.bad = [];
  const bad = s => { if (!ALLOW.some(r => r.test(s))) page.bad.push(s); };
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') bad(m.type() + ': ' + m.text() + ' @' + (m.location().url || '').split('/').pop()); });
  page.on('pageerror', e => bad('pageerror: ' + e.message));
  page.on('requestfailed', r => bad('requestfailed: ' + r.url()));
  page.on('response', r => { if (r.status() >= 400) bad('http ' + r.status() + ': ' + r.url()); });
  await page.goto(URL + (opts.query || ''), { waitUntil: 'load' });
  await page.waitForFunction(() => window.CW && CW.booted, null, { timeout: 120000 });
  return { browser, ctx, page };
}
let fails = 0; const out = [];
function check(ok, name, detail) { if (!ok) fails++; const s = (ok ? 'ok   ' : 'FAIL ') + name + (detail !== undefined ? '  [' + detail + ']' : ''); out.push(s); if (!ok || process.env.V) console.log(s); }
function done(title) { console.log(title + ': ' + (out.length - fails) + '/' + out.length + ' pass'); process.exitCode = fails ? 1 : 0; }
module.exports = { open, check, done, URL, BASE };
