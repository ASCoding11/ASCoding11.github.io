// Wet Paint: everything that opens on a phone opens with a real tap, and shuts again with a real tap on something that is still in sight (a tap goes to
// whatever lies on top there, as a finger does). Nothing here is opened or shut by calling the page.
//   python3 -m http.server 8123 (repo root), then NODE_PATH=$(npm root -g) node e63334287a3deaa3/wet-paint/tests/taps.js     SHOTS=<folder>: a picture of each
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8123', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0; const ok = (v, t, x) => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + t + (x === undefined ? '' : '   ' + JSON.stringify(x))); };
  for (const [w, h] of [[390, 844], [844, 390], [568, 320]]) for (const lang of ['en', 'es']) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), p = await c.newPage(), name = w + 'x' + h + ' ' + lang + ': '; p.on('pageerror', e => ok(false, name + 'page error', e.message));
    await p.route(/firebase|gstatic|googleapis\.com\/identity/, r => r.abort()); await p.addInitScript(l => { localStorage.setItem('lang:v1', l); localStorage.setItem('wetpaint:levels', '{"thief":[9,9,9,9],"guard":[9,9,9,9]}'); }, lang);
    await p.goto(BASE + '/e63334287a3deaa3/wet-paint/?locker=1', { timeout: 120000 }); await p.waitForFunction(() => window.WP && WP.museum && !document.getElementById('ls'), null, { polling: 100, timeout: 120000 });
    // is it in sight, inside the screen, and on top where a finger would land?
    const spot = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) return { why: 'missing' }; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2; if (!q.width || getComputedStyle(e).visibility === 'hidden') return { why: 'not shown' }; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return { why: 'off the screen' }; const t = document.elementFromPoint(x, y); return e.contains(t) ? { x, y } : { why: 'under ' + (t && (t.id || t.className || t.tagName)) }; }, s);
    const tap = async s => { const q = await spot(s); if (q.why) return s + ' ' + q.why; await p.touchscreen.tap(q.x, q.y); await p.waitForTimeout(500); return ''; };
    const shown = s => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden'; }, s);
    const pair = async (what, open, box, shut) => { let e = await tap(open), up = !e && await shown(box); if (SHOTS) await p.screenshot({ path: SHOTS + '/tap-' + w + lang + '-' + what.replace(/ /g, '-') + '.png' }); const e2 = up ? await tap(shut) : '', gone = up && !e2 && !await shown(box); ok(up && gone, name + what + ' opens and shuts by tapping', { e, up, e2, gone }); };
    await pair('With friends', '#friends', '#netCard', '#netBack'); await pair('the locker', '#lkOpen', '#locker', '#locker .lkX');
    ok(!(await tap('#sideGuard')) && await p.evaluate(() => WP.museum.job.side() === 'guard') && !(await tap('#sideThief')), name + 'the two sides change by tapping'); ok(!(await tap('#go')) && !(await shown('#jobCard')), name + 'Play shuts the card');
    await pair('the map', '#mini', '#mapview', '#mapClose');
    await p.evaluate(async () => { const M = WP.museum, J = M.job; J.guards.forEach(g => { g.p.gone = true; }); await Promise.all(J.wanted.map(v => new Promise(q => WP.ART.when(v.id, q)))); J.wanted.forEach(v => { v.step = 1; }); J.hud(); M.put(22.5, 29, 0); }); await p.waitForTimeout(600);
    await pair('the paintings page', '#doBtn', '#easel', '#eShut'); await tap('#mini'); ok(!(await tap('#newJob')) && !(await tap('#newJob')) && await shown('#jobCard') && !(await shown('#mapview')), name + 'giving up from the map leads back to the list');
    // Change character is a page of its own (cast.html): pick somebody, close their card, and back to the museum
    const e = await tap('#looks'); await p.waitForURL(/cast\.html/, { timeout: 20000 }).catch(() => {}); await p.waitForSelector('#tags .tagn', { state: 'attached', timeout: 60000 }); await p.waitForTimeout(1500);
    await p.touchscreen.tap(w / 2, h * 0.55); await p.waitForTimeout(700); const card = await shown('#card'); if (SHOTS) await p.screenshot({ path: SHOTS + '/tap-' + w + lang + '-character.png' }); const e2 = card ? await tap('#back') : 'nobody was picked', off = !(await shown('#card')); const e3 = await tap('#top a'); await p.waitForFunction(() => !/cast/.test(location.pathname) && window.WP && WP.museum, null, { timeout: 60000 }).catch(() => {});
    ok(!e && card && !e2 && off && !e3 && !/cast/.test(p.url()), name + 'Change character opens, a character opens and shuts, and the way back works', { e, card, e2, off, e3 }); await c.close();
  }
  await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})();
