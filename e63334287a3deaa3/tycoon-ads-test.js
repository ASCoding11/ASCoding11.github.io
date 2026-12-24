// The welcome-back card's ad button in the three tycoon games, in a real browser (tycoon-ads.js; needs Playwright):
//   node e63334287a3deaa3/tycoon-ads-test.js [heartwood|motherlode|gearhead] [words of a test's name]     (SHOTS=<folder> for pictures)
// It serves the repo itself, on a free port. No real ad and no call to Google: either the practice ad, or, for an ad that comes
// late, ADS.enabled is switched on inside the test, Google is blocked and the ad is handed over with TycoonAds._test.setPending.
'use strict';
const assert = require('assert'), fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), HUB = '/e63334287a3deaa3/', only = process.argv[2], part = process.argv[3];

// ---------- a save of each game with a crew that has earned something, five hours old
const SAVES = {
  heartwood() {
    const c = require('./heartwood/js/core.js')(), D = require('./heartwood/js/data.js'), s = c.S;
    ['trees1', 'forest', 'workshop', 'cashier', 'jack1', 'jack2', 'sawyer', 'pack', 'axe', 'saw', 'carry'].forEach(id => { assert.ok(D.PADS.some(p => p.id === id), id); s.pads[id] = { lv: 1, paid: 0 }; });
    s.tut = 6; s.tips |= 16; s.stats.sold = 1; s.run = s.life = 4000; c.load(JSON.parse(JSON.stringify(c.save()))); for (let i = 0; i < 1200; i++) c.step(0.1, null); return c.save();
  },
  motherlode() {
    const c = require('./motherlode/js/core.js').create(null), s = c.S; s.cash = 1e6; c.build(0);
    ['shaft', 'lift', 'yard'].forEach(k => assert.ok(c.hire(0, k, 0), k)); assert.ok(c.hire(0, 'shaft', 1)); return c.save();
  },
  gearhead() {
    const D = require('./gearhead/js/data.js'), c = require('./gearhead/js/core.js').makeCore(null);
    for (const p of D.PADS) { c.S.cash += c.padCost(p.id); if (p.lvl) c.S.rep = Math.max(c.S.rep, D.REP_LEVELS[p.lvl - 1]); c.buy(p.id); if (c.has('expand')) break; }
    c.S.cash = 1e5; for (const r of ['mechanic', 'cashier']) while (c.S.staff[r] < c.staffCap(r) && c.hire(r));
    for (let i = 0; i < 1200; i++) c.step(0.25); return c.S;
  }
};
const GAMES = {
  heartwood: { app: 'Heartwood', card: '#welcome', ok: '#wOk', ad: '#wAd', sum: '.bigm', cash: 'Heartwood.core.S.cash' },
  motherlode: { app: 'Motherlode', card: '#modal', ok: '#wGo', ad: '#wAd', sum: '#wAmt', cash: 'Motherlode.core.S.cash' },
  gearhead: { app: 'Gearhead', card: '#dlg', ok: '#wbOk', ad: '#wbAd', sum: '#wbN', cash: 'Gearhead.core.S.cash', play: '#play' }
};
const SIZES = [[1366, 768], [390, 844, 1], [844, 390, 1], [568, 320, 1]];

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); });
});
let browser, BASE, passed = 0, failed = 0;

// late: real ads are "on" and Google never answers by itself; full: today's boosts and free cash are used up
async function open(game, o) {
  const G = GAMES[game], raw = JSON.parse(JSON.stringify(SAVES[game]())); raw.lastSeen = Date.now() - 5 * 3600e3; if (raw.v == null) raw.v = 1;
  const ctx = await browser.newContext({ viewport: { width: o.vp[0], height: o.vp[1] }, hasTouch: !!o.vp[2], isMobile: !!o.vp[2] });
  await ctx.route(u => u.origin !== BASE, r => r.abort());                       // nothing leaves this machine
  await ctx.route('**/account/account.js', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
  const d = new Date(), today = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  await ctx.addInitScript(([key, raw, lang, used]) => {
    localStorage['tycoons:preview'] = '1'; localStorage['lang:v1'] = lang; if (!localStorage[key]) localStorage[key] = raw; if (used) localStorage['tycoonads:v1'] = used;
  }, [game + ':v2', JSON.stringify(raw), o.lang || 'en', o.full ? JSON.stringify({ day: today, n: { [game + ':boost']: 3, [game + ':cash']: 3 } }) : '']);
  if (o.late) await ctx.route('**/tycoon-ads.js', async r => { const t = fs.readFileSync(path.join(__dirname, 'tycoon-ads.js'), 'utf8'); assert.ok(t.includes('enabled: false,')); r.fulfill({ contentType: 'text/javascript', body: t.replace('enabled: false,', 'enabled: true,') }); });
  const page = await ctx.newPage(), errors = []; page.setDefaultTimeout(60000); page.on('pageerror', e => errors.push(String(e)));
  page.press = async sel => { const b = await page.locator(sel).boundingBox(); assert.ok(b, sel + ' is there'); const x = b.x + b.width / 2, y = b.y + b.height / 2; if (o.vp[2]) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
  await page.goto(BASE + HUB + game + '/' + (o.q || '')); await page.waitForFunction(g => window[g] && window[g].core && window.TycoonAds, G.app);
  if (G.play) { await page.locator(G.play).click(); }
  await page.waitForSelector(G.ok, { state: 'visible' }); await page.waitForTimeout(900);      // the card has popped in
  // where everything is, whether the ad can be seen, and what a finger on any spot of Collect would hit
  page.look = () => page.evaluate(([ok, ad]) => {
    const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, O = document.querySelector(ok), A = document.querySelector(ad), b = box(O), hit = [];
    for (let i = 0; i <= 10; i++) for (let j = 0; j <= 4; j++) { const t = document.elementFromPoint(b[0] + 3 + (b[2] - b[0] - 6) * i / 10, b[1] + 3 + (b[3] - b[1] - 6) * j / 4); if (t && A && A.contains(t)) hit.push(i + ',' + j); }
    const free = e => { const [l, t, r, m] = box(e); return [[(l + r) / 2, t + 3], [(l + r) / 2, m - 3], [l + 3, (t + m) / 2], [r - 3, (t + m) / 2]].every(p => { const x = document.elementFromPoint(p[0], p[1]); return !!x && e.contains(x); }); };
    return { ok: b, ad: A ? box(A) : null, shown: !!A && !A.hidden && getComputedStyle(A).visibility === 'visible' && A.offsetWidth > 0, hit, inside: !!A && free(A), okIn: free(O), big: b[2] - b[0] >= box(A)[2] - box(A)[0] };
  }, [G.ok, G.ad]);
  page.shot = async n => { if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, 'wb-' + game + '-' + o.vp[0] + (o.lang || 'en') + '-' + n + '.png') }); };
  return { page, errors, G, done: () => ctx.close() };
}
async function test(name, f) { if (part && !name.includes(part)) return; try { await f(); passed++; console.log('ok   ' + name); } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + (e.stack || e).toString().split('\n').slice(0, 6).join('\n     ')); } }
const num = s => { const m = /([\d.,]+)\s*([a-zA-Z]*)/.exec(s); return parseFloat(m[1].replace(/,/g, '')); };

(async () => {
  await new Promise(go => server.listen(+process.env.PORT || 0, '127.0.0.1', go)); BASE = 'http://localhost:' + server.address().port; browser = await chromium.launch();
  for (const game of Object.keys(GAMES)) {
    if (only && only !== game) continue;
    await test(game + ': a save opened five hours later has the ad on its card; it pays a quarter more, once, and is gone for good', async () => {
      const { page, errors, G, done } = await open(game, { vp: SIZES[0] }), a = await page.look(); await page.shot('ready');
      assert.ok(a.shown, 'the button is there'); assert.deepEqual(a.hit, []); assert.ok(a.big && a.okIn && a.inside);
      const s0 = num(await page.locator(G.sum).innerText()), c0 = await page.evaluate(G.cash);
      await page.press(G.ad); await page.press('.ta-ov [data-a="yes"]'); await page.waitForSelector('.ta-ov', { state: 'detached' }); await page.waitForTimeout(300);
      assert.ok(await page.evaluate(G.cash) > c0, 'paid'); assert.ok(Math.abs(num(await page.locator(G.sum).innerText()) / s0 - 1.25) < 0.02, 'a quarter more on the card');
      await page.evaluate(() => document.dispatchEvent(new CustomEvent('tycoon:adstate', { detail: {} })));      // the next ad is ready: not on this card
      const b = await page.look(); assert.ok(await page.evaluate(() => TycoonAds.ready('away'))); assert.ok(!b.shown, 'never twice on a card'); assert.deepEqual(b.ok, a.ok, 'and Collect stays where it is');
      await page.press(G.ok); await page.waitForFunction(s => document.querySelector(s).hidden, G.card); assert.deepEqual(errors, []); await done();
    });
    for (const vp of SIZES) for (const lang of ['en', 'es']) await test(game + ': an ad that is ready two seconds late shows up and moves nothing, ' + vp[0] + 'x' + vp[1] + ' ' + lang, async () => {
      const { page, errors, G, done } = await open(game, { vp, lang, late: true }), a = await page.look(); await page.shot('before');
      assert.ok(!a.shown, 'no ad yet'); assert.ok(a.okIn, 'all of Collect is on the screen');
      await page.waitForTimeout(2000); await page.evaluate(() => TycoonAds._test.setPending(() => {})); const b = await page.look(); await page.shot('late');
      assert.ok(b.shown, 'the button is there'); assert.deepEqual(b.ok, a.ok, 'Collect has not moved'); assert.deepEqual(b.hit, [], 'no spot of Collect became the ad'); assert.ok(b.inside, 'and all of the ad is on the screen: ' + b.ad);
      await page.evaluate(() => TycoonAds._test.setPending(null)); const c = await page.look(); assert.ok(!c.shown, 'gone when there is no ad'); assert.deepEqual(c.ok, a.ok);
      await page.press(G.ok); await page.waitForFunction(s => document.querySelector(s).hidden, G.card); assert.deepEqual(errors, []); await done();
    });
    await test(game + ': it comes late as well when the day\'s boosts and free cash are used up', async () => {
      const { page, errors, done } = await open(game, { vp: SIZES[0], late: true, full: true }); assert.ok(!(await page.look()).shown);
      await page.evaluate(() => { window.heard = []; document.addEventListener('tycoon:adstate', e => heard.push(e.detail.ready)); TycoonAds._test.setPending(() => {}); });
      assert.deepEqual(await page.evaluate(() => heard.map(r => [r.boost, r.away])), [[false, true]], 'the event says so'); assert.ok((await page.look()).shown); assert.deepEqual(errors, []); await done();
    });
    if (game !== 'gearhead') await test(game + ': nothing earned, no ad', async () => {      // the Garage has no card then
      const { page, errors, G, done } = await open(game, { vp: SIZES[0], q: '?dev=1' }); await page.press(G.ok);
      const r = { cash: 0, paid: 0, sec: 7200, away: 7200, real: 7200, cap: 10800, eff: 0.5, boost: 0 };
      await page.evaluate(r => window.Heartwood ? Heartwood.dev.showWelcome(r) : Motherlode.welcome(r), r); await page.evaluate(() => document.dispatchEvent(new CustomEvent('tycoon:adstate', { detail: {} })));
      assert.ok(await page.evaluate(() => TycoonAds.ready('away'))); await page.waitForSelector(G.ok, { state: 'visible' }); assert.ok(!(await page.look()).shown); assert.deepEqual(errors, []); await done();
    });
  }
  await browser.close(); server.close(); console.log(passed + ' passed, ' + failed + ' failed'); process.exitCode = failed ? 1 : 0;
})();
