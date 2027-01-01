// Opens every owner tool in a real browser, on a made-up name that isn't localhost, the way a visitor to the live site would.
//   node _tests/owner-tools.mjs            a visitor sees "Not available yet" and nothing of the tool runs; a captain, the flag and the admin page get in
//   node _tests/owner-tools.mjs --prove    takes the lock out of each page first: every page must then be reported
// The quick version, with no browser, is owner-tools.test.js.
import fs from 'node:fs'; import path from 'node:path';
import { chromium, serve, ROOT, BR } from './lib/site.mjs';
const HOST = 'tools.test', LOCK = `<script src="/${BR}/tools-gate.js"></script>`, prove = process.argv.includes('--prove');
const walk = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => /^[._]|^node_modules$/.test(e.name) ? [] : e.isDirectory() ? walk(d + e.name + '/') : e.name.endsWith('.html') ? [d + e.name] : []);
const pages = walk('').filter(p => fs.readFileSync(path.join(ROOT, p), 'utf8').includes(LOCK));
const bad = [], say = (ok, what) => { if (!ok) bad.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what); };
const patches = prove ? Object.fromEntries(pages.map(p => [p, s => s.replace(LOCK, '')])) : {};
const { base, close } = await serve(patches), port = new URL(base).port, live = `http://${HOST}:${port}/`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', `--host-resolver-rules=MAP ${HOST} 127.0.0.1 , MAP * ~NOTFOUND , EXCLUDE localhost , EXCLUDE 127.0.0.1`] });
const context = o => browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block', locale: 'en-US', ...o });

// What a visitor gets: the message, and none of the page's own elements, styles or scripts.
async function visitor(ctx, p) {
  const page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(live + p, { waitUntil: 'load', timeout: 30000 }).catch(e => errors.push(e.message)); await page.waitForTimeout(400);
  const r = await page.evaluate(() => { const b = document.getElementById('tool-locked'), box = b && b.getBoundingClientRect();
    return { shown: !!b && box.width === innerWidth && box.height === innerHeight && document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest('#tool-locked') === b, text: b ? b.innerText : '',
      title: document.title, own: [...document.body.children].filter(e => e !== b).map(e => e.tagName), scripts: [...document.scripts].map(s => s.getAttribute('src') || 'inline') }; });
  await page.close(); return { ...r, errors };
}
const mine = new RegExp(`^/${BR}/(tools-gate|captains|miles)\\.js`);
const ctx = await context();
for (const p of pages) {
  const r = await visitor(ctx, p), ran = r.scripts.filter(s => !mine.test(s));
  say(r.shown && /Not available yet/.test(r.text) && r.title === 'Not available yet' && !r.own.length && !ran.length && !r.errors.length,
    `${p} is closed to a visitor` + (r.shown && !r.own.length && !ran.length && !r.errors.length ? '' : ' ' + JSON.stringify({ shown: r.shown, own: r.own.slice(0, 4), ran: ran.slice(0, 3), errors: r.errors.slice(0, 2) })));
}
await ctx.close();

if (!prove) {
  const ml = BR + '/motion-lab/', opened = page => page.waitForFunction(() => !window.TOOL_LOCKED && !document.getElementById('tool-locked') && document.querySelector('canvas'), null, { timeout: 60000 }).then(() => true, () => false);
  const es = await context({ locale: 'es-MX' }), r = await visitor(es, ml); say(/Todavía no está disponible/.test(r.text), 'the message is in Spanish for a Spanish browser'); await es.close();

  // a captain, signed in: captains.js's own stand-in account, with the first name on miles.js's owners list
  const c = await context(), page = await c.newPage(), uid = fs.readFileSync(path.join(ROOT, BR, 'miles.js'), 'utf8').match(/var OWNERS = \[[\s\S]*?'([^']+)'/)[1];
  await page.goto(live + ml); await page.waitForFunction(() => window.__captains);
  await page.evaluate(() => window.__captains.as('somebody-else')); await page.waitForTimeout(500);
  say(await page.evaluate(() => window.TOOL_LOCKED === true), 'a signed-in player who is no captain stays out');
  await page.evaluate(u => { window.__captains.as(u); }, uid); say(await opened(page), 'a signed-in captain gets in'); await c.close();

  // the admin page's Motion Lab tab sets the flag and opens the lab in a frame; its "Open on its own" link is a new tab
  const a = await context(), admin = await a.newPage(), fn = fs.readFileSync(path.join(ROOT, BR, 'd06440218d1813a3/index.html'), 'utf8').match(/function loadMotion\(\)\{[\s\S]*?\n  \}/)[0];
  await admin.goto(live + 'robots.txt'); await admin.setContent('<div id="p-motion"></div>');
  await admin.evaluate(f => { const $ = id => document.getElementById(id); eval('(' + f + ')()'); }, fn);
  const frame = await (await admin.waitForSelector('iframe.ml')).contentFrame(); await frame.waitForURL('**/motion-lab/');
  say(await opened(frame), 'the admin page\'s Motion Lab tab opens it');
  const tab = await a.newPage(); await tab.goto(live + ml); say(await opened(tab), 'so does "Open on its own"'); await a.close();

  // where we work: localhost, and a file on disk
  const d = await context(), here = await d.newPage(); await here.goto(base + '/' + ml); say(await opened(here), 'localhost is open');
  await here.goto('file://' + path.join(ROOT, BR, 'slickwater/tools/tex/marks.html')); say(await here.evaluate(() => !window.TOOL_LOCKED && !document.getElementById('tool-locked')), 'a file on disk is open'); await d.close();
}
await browser.close(); close();
if (prove) { const all = bad.length === pages.length; console.log(all ? `proved: with the lock out, all ${pages.length} pages are reported` : `NOT proved: ${bad.length} of ${pages.length} reported`); process.exit(all ? 0 : 1); }
console.log(bad.length ? `${bad.length} failed` : `all ${pages.length} tools are closed`); process.exit(bad.length || pages.length < 16 ? 1 : 0);
