/*
 * Hunger Trials' touch buttons and pause screen, checked in a real browser:
 * `node e63334287a3deaa3/hemlock/tests/phone-check.js` from the repo root (it serves the folder itself; needs
 * Playwright). Three parts; name one to run it alone:
 *   labels  in English and Spanish, on a phone upright, sideways and a small one sideways: every word is inside its round
 *           button (its corners too), no two buttons touch, and the buttons are the size they always were. The page's
 *           fonts are blocked, so the words are as wide as they get.
 *   start   the words under the countdown, in both languages at the same sizes, touch no button and stay on the screen,
 *           and are at most two lines on a phone held sideways
 *   pause   the words across the middle (the countdown, a banner) are not seen on the pause screen, and carry on from
 *           where they were afterwards
 * SHOTS=<folder> keeps pictures of the screen.
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), G = '/e63334287a3deaa3/hemlock/', TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
let bad = 0, good = 0, base = '';
const ok = (c, what, extra) => { if (c) good++; else { bad++; console.log('FAIL', what, extra === undefined ? '' : JSON.stringify(extra)); } };
const server = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); } if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
const shot = (p, name) => process.env.SHOTS ? p.screenshot({ path: path.join(process.env.SHOTS, name + '.png') }) : null;
async function page(b, w, h, touch) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }), p = await c.newPage();
  p.on('pageerror', e => ok(false, 'page error', e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::/.test(m.text())) ok(false, 'console error', m.text().slice(0, 400)); });
  await p.route(u => !u.href.startsWith(base), r => r.abort());
  await p.goto(base + G + '?test&solo&seed=3'); await p.waitForFunction('window.__HK__ && HK.Match.phase !== "menu" && document.getElementById("loading").hidden', null, { timeout: 120000 }); return p;
}
const SIZES = { tRun: 52, tCr: 52, tAtk: 84, tBlk: 68, tJmp: 60, tUse: 60, tMenu: 46, tPack: 46, tLog: 46, tMap: 46, tEat: 46, tSleep: 46, tThrow: 46 };
const buttons = p => p.evaluate(() => [...document.querySelectorAll('#touch .tb')].map(e => {
  const r = e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e); const t = g.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
  return { id: e.id, w: r.width, h: r.height, x: cx, y: cy, word: e.textContent, px: parseFloat(getComputedStyle(e).fontSize), far: Math.max(...[t.left, t.right].flatMap(x => [t.top, t.bottom].map(y => Math.hypot(x - cx, y - cy)))), on: r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
}));
const PARTS = {
  async labels(b) {
    for (const [w, h] of [[390, 844], [844, 390], [667, 320]]) {
      const p = await page(b, w, h, true), at = {};
      for (const lang of ['en', 'es']) {
        await p.evaluate(l => BackRoomLang.set(l), lang);
        const B = await buttons(p), say = lang + ' ' + w + 'x' + h;
        ok(B.length === 13, say + ': every button is there', B.length); at[lang] = B;
        for (const q of B) {
          ok(q.far < q.w / 2, say + ': ' + q.word + ' is inside its circle', [q.far, q.w / 2]);
          ok(q.w === SIZES[q.id] && q.h === SIZES[q.id] && q.on, say + ': ' + q.word + ' is its usual size and on the screen', q);
          ok(q.px >= 7, say + ': ' + q.word + ' can still be read', q.px);
        }
        const touching = [];
        B.forEach((q, i) => B.slice(i + 1).forEach(o => { if (Math.hypot(q.x - o.x, q.y - o.y) < q.w / 2 + o.w / 2 + 2) touching.push(q.word + ' and ' + o.word); }));
        ok(!touching.length, say + ': no two buttons touch', touching);
        await shot(p, 'labels-' + w + 'x' + h + '-' + lang);
      }
      ok(at.en.every((q, i) => q.x === at.es[i].x && q.y === at.es[i].y), w + 'x' + h + ': the buttons are in the same places in both languages');
      ok(at.en.find(q => q.id === 'tPack').word === 'Pack' && at.es.every((q, i) => q.id === 'tMenu' || q.word !== at.en[i].word), w + 'x' + h + ': the words are in the language chosen');
      await p.context().close();
    }
  },
  async start(b) {
    for (const [w, h] of [[667, 320], [844, 390], [390, 844]]) {
      const p = await page(b, w, h, true);
      for (const lang of ['en', 'es']) {
        await p.evaluate(l => BackRoomLang.set(l), lang); const say = lang + ' ' + w + 'x' + h;
        await p.evaluate(() => { HK.Match.t0 = HK.now() + 6500; }); await p.waitForFunction(s => { const e = document.querySelector('#big small'); return e && e.textContent === HK.t(s); }, 'You start with nothing. Pick what you will run for.');
        const m = await p.evaluate(() => {
          const s = document.querySelector('#big small'), g = document.createRange(); g.selectNodeContents(s); const L = [...g.getClientRects()].filter(q => q.width), n = document.getElementById('big'), d = document.createRange(); d.selectNodeContents(n.firstChild);
          const N = d.getBoundingClientRect(), all = [{ left: N.left, right: N.right, top: N.top + N.height * 0.12, bottom: N.bottom - N.height * 0.12 }, ...L], hit = [];
          for (const e of document.querySelectorAll('#touch .tb')) { const q = e.getBoundingClientRect(), cx = q.x + q.width / 2, cy = q.y + q.height / 2; for (const l of all) { const dx = Math.max(l.left - cx, 0, cx - l.right), dy = Math.max(l.top - cy, 0, cy - l.bottom); if (Math.hypot(dx, dy) < q.width / 2 + 2) { hit.push(e.textContent); break; } } }
          return { text: s.textContent, lines: new Set(L.map(l => Math.round(l.top))).size, hit, on: all.every(l => l.left >= 0 && l.right <= innerWidth && l.top >= 0 && l.bottom <= innerHeight) };
        });
        ok(!m.hit.length, say + ': the start message touches no button', m); ok(m.on, say + ': the start message is on the screen', m); if (w > h) ok(m.lines <= 2, say + ': the start message is at most two lines', m);
        await shot(p, 'start-' + w + 'x' + h + '-' + lang);
      }
      await p.context().close();
    }
  },
  async pause(b) {
    for (const touch of [true, false]) {
      const p = touch ? await page(b, 390, 844, true) : await page(b, 960, 600, false), say = touch ? 'phone: ' : 'computer: ';
      const big = () => p.evaluate(() => { const e = document.getElementById('big'); return { text: e.textContent, seen: !!e.textContent && getComputedStyle(e).visibility === 'visible' && e.getClientRects().length > 0, screen: HK.UI.screen, phase: HK.Match.phase, t: HK.Match.time() }; });
      const pause = () => touch ? p.tap('#tMenu') : p.evaluate(() => HK.Game.pause(true)), back = () => touch ? p.tap('#btnResume') : p.click('#btnResume');
      await p.evaluate(() => { HK.Match.t0 = HK.now() + 6500; }); await p.waitForFunction(() => /^[1-6]/.test(document.getElementById('big').textContent));
      ok((await big()).seen, say + 'the countdown shows'); await shot(p, 'pause-before-' + (touch ? 'phone' : 'computer'));
      await pause(); await p.waitForFunction('HK.UI.screen === "pause"'); const a = await big(); await shot(p, 'pause-during-' + (touch ? 'phone' : 'computer'));
      ok(!a.seen, say + 'no countdown on the pause screen', a); await p.waitForTimeout(1600); const c = await big();
      ok(!c.seen && c.t === a.t && c.phase === 'count', say + 'it waits, still out of sight', [a, c]);
      await back(); await p.waitForFunction('!HK.UI.screen'); const d = await big();
      ok(d.seen && parseInt(d.text) <= parseInt(a.text) && parseInt(d.text) >= parseInt(a.text) - 1, say + 'it comes back where it was', [a.text, d.text]); await shot(p, 'pause-after-' + (touch ? 'phone' : 'computer'));
      const n = parseInt(d.text); await p.waitForFunction(n => parseInt(document.getElementById('big').textContent) < n || HK.Match.phase === 'play', n, { timeout: 60000 }); ok(true, say + 'and goes on counting');
      // a banner with time left on it: kept for afterwards, then gone as usual
      await p.waitForFunction('HK.Match.phase === "play"', null, { timeout: 60000 });
      await p.evaluate(() => { HK.UI.big('<small>Test banner</small>', 1); HK.Game.pause(true); }); await p.waitForTimeout(1800);
      let e = await big(); ok(!e.seen && e.text === 'Test banner', say + 'a banner waits behind the pause screen', e);
      await p.evaluate(() => HK.Game.pause(false)); e = await big(); ok(e.seen && e.text === 'Test banner', say + 'and is there afterwards', e);
      await p.waitForFunction(() => document.getElementById('big').textContent !== 'Test banner', null, { timeout: 30000 }); ok(true, say + 'then goes');
      // left from the pause screen: the next match's countdown shows
      await pause(); const press = id => touch ? p.tap(id) : p.click(id); await press('#btnQuit'); await p.waitForFunction('HK.UI.screen === "menu"'); ok(!(await big()).seen, say + 'no banner on the menu'); await press('#btnSolo'); await p.waitForFunction(() => /^\d/.test(document.getElementById('big').textContent)); ok((await big()).seen, say + 'the next match counts down in sight');
      await p.context().close();
    }
  }
};
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + server.address().port;
  const names = process.argv[2] ? [process.argv[2]] : Object.keys(PARTS), t0 = Date.now(), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const n of names) { try { await PARTS[n](b); } catch (e) { ok(false, n + ' stopped', String(e.stack || e).slice(0, 700)); } console.log(n + ' done, ' + Math.round((Date.now() - t0) / 1000) + ' s'); }
  await b.close(); server.close(); console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
