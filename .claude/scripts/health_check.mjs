// Opens every game at computer and phone size and reports the ones that don't load or show errors. Only looks: changes nothing.
//   node .claude/scripts/health_check.mjs                 every game (about 10 minutes on a cloud machine; run it in the background)
//   node .claude/scripts/health_check.mjs spire coil      only these
//   PART=1/3 node .claude/scripts/health_check.mjs        one third of them, to split the run
//   N=3  games open at once (default 2: cloud machines have no graphics card, and more makes 3D games time out)
//   OUT=file.json  also saves the results;  SHOTS=folder  saves a picture of every problem
// It serves this checkout itself, so nothing here counts as a visit to the real site. Outside servers (ads, sign-in, Firebase)
// are cut off, apart from the code libraries, so it can't tell you whether online play works.
// A game with a problem is opened a second time on its own before it is reported. Exit code: 0 all fine, 1 problems, 2 the check broke.
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(import.meta.dirname, '../..'), BR = 'e63334287a3deaa3', run = promisify(execFile);
const LIBS = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)\/.*\.(m?js|css|wasm)(\?|$)/;
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', wasm: 'application/wasm', woff2: 'font/woff2' };

// ---- the games: every Back Room folder with a page (cards, daily puzzles, archived and previews), and the two public ones
// (hivefix is only the old address of Patchwork Tower: it sends people on)
const NOT_GAMES = new Set(['hivefix', 'm', 'shop', 'news', 'replays', 'motionkit', 'motion-lab', 'd06440218d1813a3']);
const games = fs.readdirSync(path.join(ROOT, BR), { withFileTypes: true })
  .filter(d => d.isDirectory() && !NOT_GAMES.has(d.name) && fs.existsSync(path.join(ROOT, BR, d.name, 'index.html')))
  .map(d => [d.name, `/${BR}/${d.name}/`]).concat([['boxed', '/boxed/'], ['hype-cycle-exchange', '/hype-cycle-exchange/']]);
const only = process.argv.slice(2), unknown = only.filter(n => !games.some(g => g[0] === n));
if (unknown.length) { console.error('No such game folder: ' + unknown.join(', ')); process.exit(2); }
const [part, parts] = (process.env.PART || '1/1').split('/').map(Number);
const list = games.filter(g => !only.length || only.includes(g[0])).filter((_, i) => i % parts === part - 1);

// ---- this checkout, served on a free port
const server = http.createServer((q, r) => {
  let p = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0])));
  if (!p.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(p).slice(1).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const BASE = 'http://localhost:' + server.address().port;

const got = {}, noLib = new Set(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'health-'));
const lib = url => got[url] ||= (async () => {
  const f = path.join(dir, String(Object.keys(got).length)); await run('curl', ['-sSfL', '--max-time', '40', '-o', f, url]);
  return { path: f, contentType: /\.css/.test(url) ? 'text/css' : /\.wasm/.test(url) ? 'application/wasm' : 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } };
})();
const { defaultBrowserType, ...phone } = devices['iPhone 13'];
const SIZES = { computer: { viewport: { width: 1366, height: 768 } }, phone: { ...phone, deviceScaleFactor: 1 } };

async function look(browser, [name, url], size, wait) {
  const ctx = await browser.newContext({ ...SIZES[size], serviceWorkers: 'block' }), why = new Set();
  try {
    await ctx.route(u => u.origin !== BASE, async r => {
      const u = r.request().url(); if (!LIBS.test(u)) return r.abort();
      try { await r.fulfill(await lib(u)); } catch { noLib.add(u); await r.abort().catch(() => {}); }
    });
    const page = await ctx.newPage();
    page.on('pageerror', e => why.add('error: ' + String(e.message || e).split('\n')[0].slice(0, 200)));
    page.on('response', r => { const u = new URL(r.url()); if (u.origin === BASE && r.status() >= 400 && !/^\/(api\/|cdn-cgi\/|favicon)/.test(u.pathname)) why.add('missing file: ' + u.pathname); });
    page.on('crash', () => why.add('the page crashed'));
    await page.goto(BASE + url, { waitUntil: 'load', timeout: wait });
    await page.waitForTimeout(4000);
    const s = await page.evaluate(() => {
      const seen = e => { const b = e.getBoundingClientRect(), c = getComputedStyle(e); return b.width > 4 && b.height > 4 && c.visibility !== 'hidden' && +c.opacity > 0; };
      return { at: location.pathname, bare: !document.body || (!document.body.innerText.trim() && ![...document.querySelectorAll('canvas,img,svg')].some(seen)),
        wide: document.documentElement.scrollWidth - innerWidth, clip: /hidden|clip/.test(getComputedStyle(document.documentElement).overflowX + getComputedStyle(document.body).overflowX) };
    });
    if (s.at !== url) why.add('it went to ' + s.at + ' instead of opening');
    if (s.bare) why.add('nothing on screen');
    if (size === 'phone' && s.wide > 4 && !s.clip) why.add('wider than a phone screen by ' + s.wide + ' px');
    if (why.size && process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await page.screenshot({ path: path.join(process.env.SHOTS, `${name}-${size}.jpg`), type: 'jpeg', quality: 60, timeout: 15000 }).catch(() => {}); }
  } catch (e) { why.add('did not open: ' + String(e.message || e).split('\n')[0].slice(0, 160)); }
  await ctx.close().catch(() => {});
  return [...why];
}

const launch = () => chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--mute-audio'] });
const jobs = list.flatMap(g => Object.keys(SIZES).map(size => ({ g, size }))), queue = [...jobs], again = [], problems = [];
await Promise.all(Array.from({ length: +process.env.N || 2 }, async () => {
  let b = await launch();
  for (let j; (j = queue.shift());) { if (!b.isConnected()) b = await launch(); if ((await look(b, j.g, j.size, 45000)).length) again.push(j); }
  await b.close().catch(() => {});
}));
for (const j of again) {   // a second look, alone and with longer to load, so a busy machine is not reported as a broken game
  const b = await launch(), why = await look(b, j.g, j.size, 90000); await b.close().catch(() => {});
  if (why.length) problems.push({ game: j.g[0], size: j.size, problems: why });
}
server.close(); fs.rmSync(dir, { recursive: true, force: true });
problems.sort((a, b) => a.game.localeCompare(b.game));
for (const p of problems) console.log(`PROBLEM ${p.game} (${p.size}): ${p.problems.join('; ')}`);
if (noLib.size) console.log('Could not fetch these libraries, so games that need them are not really tested: ' + [...noLib].join(', '));
const bad = new Set(problems.map(p => p.game)).size;
console.log(`${list.length} games checked at two sizes: ${list.length - bad} fine, ${bad} with problems.`);
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify({ games: list.length, problems, missingLibraries: [...noLib] }, null, 1));
process.exit(problems.length ? 1 : noLib.size ? 2 : 0);
