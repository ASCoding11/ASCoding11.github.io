// The site served from this checkout, and a browser that can reach nothing else.
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path';
const need = createRequire(import.meta.url), run = promisify(execFile);
export const { chromium, devices } = (() => { try { return need('playwright'); } catch { console.error('These tests need Playwright: npm install --no-save playwright && npx playwright install chromium'); process.exit(2); } })();
export const ROOT = path.resolve(import.meta.dirname, '../..'), BR = 'e63334287a3deaa3', TESTS = path.join(ROOT, '_tests');

// ---- every game: each Back Room folder with a page, and the two public ones (hivefix only sends people on to Patchwork Tower)
const NOT_GAMES = new Set(['hivefix', 'm', 'shop', 'news', 'replays', 'motionkit', 'motion-lab', 'd06440218d1813a3', 'daily']);
export const GAMES = fs.readdirSync(path.join(ROOT, BR), { withFileTypes: true })
  .filter(d => d.isDirectory() && !NOT_GAMES.has(d.name) && fs.existsSync(path.join(ROOT, BR, d.name, 'index.html'))).map(d => d.name).concat(['boxed', 'hype-cycle-exchange']).sort();
export const dirOf = g => (g === 'boxed' || g === 'hype-cycle-exchange' ? g : BR + '/' + g);

// ---- this checkout on a free port. `patches` ({ 'path/of/file.js': text => text }) serves a changed copy: nothing on disk changes
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', wasm: 'application/wasm', woff2: 'font/woff2', mp3: 'audio/mpeg', txt: 'text/plain' };
// The online games' relay is switched off in what the tests are served (its own off switch: a blank address), so they use the test's database.
const RELAY = BR + '/netrelay-config.js', noRelay = s => s.replace(/url:\s*'[^']*'/, "url: ''");
export async function serve(patches = {}) {
  const relay = patches[RELAY]; patches = { ...patches, [RELAY]: s => noRelay(relay ? relay(s) : s) };
  const server = http.createServer((q, r) => {
    const rel = path.normalize(decodeURIComponent(q.url.split('?')[0])); let p = path.join(ROOT, rel);
    if (!p.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    const patch = patches[path.relative(ROOT, p)], size = fs.statSync(p).size, head = { 'Content-Type': TYPES[path.extname(p).slice(1).toLowerCase()] || 'application/octet-stream' };
    if (patch) { r.writeHead(200, head); return r.end(patch(fs.readFileSync(p, 'utf8'))); }
    r.writeHead(200, { ...head, 'Content-Length': size }); fs.createReadStream(p).pipe(r);
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  return { base: 'http://localhost:' + server.address().port, close: () => { server.closeAllConnections(); server.close(); } };
}

// ---- code libraries (three.js and the like) come from their usual address once, then from a folder on this machine
const LIBS = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)\/.*\.(m?js|css|wasm)(\?|$)/, STORE = process.env.LIB_CACHE || path.join(os.homedir(), '.cache', 'ascoding-tests'), got = {};
const lib = url => got[url] ||= (async () => {
  fs.mkdirSync(STORE, { recursive: true }); const f = path.join(STORE, createHash('sha1').update(url).digest('hex'));
  if (!fs.existsSync(f)) { const tmp = f + '.' + process.pid + Object.keys(got).length; await run('curl', ['-sSfL', '--retry', '3', '--max-time', '60', '-o', tmp, url]); fs.renameSync(tmp, f); }
  return { path: f, contentType: /\.css/.test(url) ? 'text/css' : /\.wasm/.test(url) ? 'application/wasm' : 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } };
})();

// ---- the browser. No name outside this machine can even be looked up, so no test can reach the real database or a real player
// (and never more browsers at once than the machine has processors, however many runs are going: the others wait for a free place)
const PLACES = path.join(os.tmpdir(), 'ascoding-tests-places'), alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
async function place() {
  fs.mkdirSync(PLACES, { recursive: true });
  for (;;) {
    for (let i = 0; i < (+process.env.TEST_PLACES || os.cpus().length); i++) {
      const f = path.join(PLACES, String(i));
      try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); return () => { try { fs.unlinkSync(f); } catch {} }; } catch { try { const pid = +fs.readFileSync(f, 'utf8'); if (pid && !alive(pid)) fs.unlinkSync(f); } catch {} }
    }
    await new Promise(ok => setTimeout(ok, 200));
  }
}
export async function launch() { const free = await place(); try { const b = await start(); b.on('disconnected', free); return b; } catch (e) { free(); throw e; } }
const start = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost , EXCLUDE 127.0.0.1'] });
const { defaultBrowserType, ...iphone } = devices['iPhone 13'], { defaultBrowserType: _, ...wide } = devices['iPhone 13 landscape'];
export const SIZES = { computer: { viewport: { width: 1366, height: 768 } }, phone: { ...iphone, deviceScaleFactor: 1 }, sideways: { ...wide, deviceScaleFactor: 1 } };
const CLOCK = fs.readFileSync(path.join(import.meta.dirname, 'clock.js'), 'utf8');

export async function openContext(browser, base, size, o = {}) {
  const ctx = await browser.newContext({ ...SIZES[size], serviceWorkers: 'block', locale: 'en-US', timezoneId: 'America/New_York', colorScheme: 'light', ...(o.context || {}) });
  await ctx.route(u => u.origin !== base, async r => {
    const u = r.request().url();
    if (o.outside && await o.outside(r, u)) return;
    if (!LIBS.test(u)) return r.abort();
    try { await r.fulfill(await lib(u)); } catch { await r.abort().catch(() => {}); throw new Error('could not fetch ' + u); }
  });
  await ctx.addInitScript({ content: `window.__clkCfg=${JSON.stringify({ epoch: o.epoch, seed: o.seed, draw: o.draw })};${CLOCK}` });
  return ctx;
}
