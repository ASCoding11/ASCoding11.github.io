#!/usr/bin/env node
/* WWII Frontline: Crossroads: the letters over the three places in Strongpoints are never printed over each other, at a computer's size, on both maps; and the red
   arcs that say where a hit came from don't play again when you come back.
   Run with the site served:

     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/versus-marks.js

   One headless browser and ./fakedb.js for the room. The player is put where two or three places are in line, and all over the map. SHOTS=<folder> also takes pictures. */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const BASE = process.env.BASE || 'http://localhost:8765', DB = require('./fakedb.js')();
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  console.log('WWII Frontline: Crossroads, the letters over the places');
  for (const map of ['hamlet', 'crossroads']) { const p = await (await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } })).newPage(); p.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 200))); await DB.attach(p);
    await p.addInitScript(require('./online.js')); await p.addInitScript(([db]) => { try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { quality: 'low', vol: 0 }, missions: {}, hintsSeen: { hold: 1 }, seen: {} })); } catch (e) {}
      const auth = { currentUser: { uid: 'ua' }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() };
      window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; }, [DB.script]);
    await p.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(BASE + '/e63334287a3deaa3/warzone/?map=' + map); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await p.evaluate(() => { const draw = MO.R.render; window.__draw = draw.bind(MO.R); MO.R.render = () => {}; MO.mp._.TV.afk = 1e9; });
    await p.fill('#mp-name', 'Parker'); await p.fill('#mp-code', map === 'hamlet' ? '7431' : '7432'); await p.click('#mp-go'); await p.waitForFunction(() => MO.mp.state === 'lobby', null, { timeout: 60000 });
    await p.click('#mp-mode'); await p.click('#mp-start'); await p.waitForFunction(() => MO.mp.state === 'match' && MO.mission.state === 'play' && MO.mp.hold.on() && document.querySelectorAll('.h-mark').length >= 3, null, { timeout: 90000 }); await p.evaluate(() => { MO.mp.bots.hold = true; MO.player.god = true; });
    /* from a place, looking along a line: the letters in the picture, which of them lie over each other, and how high each stands over where its place is */
    const from = (list, pitch) => p.evaluate(([list, pitch]) => { const res = []; for (const [x, z, tx, tz, what] of list) { const P = MO.player; __mo.tp(x, z, Math.atan2(-(tx - x), -(tz - z))); P.pitch = pitch || 0; __mo.step(45); P.pitch = pitch || 0; __mo.step(1);
        const seen = [...document.querySelectorAll('.h-mark')].filter((e) => e.style.display !== 'none').map((e) => { const r = [...e.children].map((c) => c.getBoundingClientRect()).filter((r) => r.width); return { t: e.textContent, d: parseInt(e.querySelector('span').textContent, 10), l: Math.min(...r.map((q) => q.left)), r: Math.max(...r.map((q) => q.right)), t0: Math.min(...r.map((q) => q.top)), b: Math.max(...r.map((q) => q.bottom)), whole: getComputedStyle(e.querySelector('b')).visibility !== 'hidden' }; }).sort((a, b) => a.d - b.d);
        const over = []; for (let i = 0; i < seen.length; i++) for (let j = 0; j < i; j++) { const a = seen[i], b = seen[j]; if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t0, b.t0) > 1) over.push(a.t + ' on ' + b.t); }
        res.push({ what, x: Math.round(x), z: Math.round(z), n: seen.length, over, hid: seen.filter((s) => !s.whole).length, tops: seen.map((s) => Math.round(s.t0)), lined: seen.length > 1 && seen.some((a, i) => seen.some((b, j) => j < i && Math.abs((a.l + a.r) - (b.l + b.r)) / 2 < 30)) }); } return res; }, [list, pitch]);
    const pts = await p.evaluate(() => MO.mp.hold.pts.map((q) => [q.x, q.z])), rows = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) { const [ax, az] = pts[i], [bx, bz] = pts[j], d = Math.hypot(bx - ax, bz - az); for (const back of [6, 14]) rows.push([ax - (bx - ax) / d * back, az - (bz - az) / d * back, bx, bz, 'ABC'[i] + ' before ' + 'ABC'[j]]); }
    const line = await from(rows), bad = line.filter((r) => r.over.length), two = line.filter((r) => r.lined);
    check(two.length >= 6, map + ': the letters do come into line here (' + two.length + ' of ' + line.length + ' places)', line); check(!bad.length, map + ': two in line are not printed over each other', bad.map((r) => [r.what, r.over]));
    check(line.every((r, i) => Math.abs(r.tops[0] - line[i % 2].tops[0]) <= 3), map + ': the nearest one stays on its place, only one behind it moves', line.map((r) => [r.what, r.tops])); check(line.every((r) => !r.hid), map + ': every letter keeps its name and distance');
    const up = await from(rows.slice(0, 6), -0.42); check(up.every((r) => !r.over.length), map + ': nor looking down at the ground, with them up by the compass', up.filter((r) => r.over.length).map((r) => [r.what, r.over, r.tops]));
    const all = []; for (let a = 0; a < 40; a++) { const i = a % 3, j = (a + 1 + (a >> 1) % 2) % 3, g = a * 2.4, R = 8 + (a % 5) * 7; all.push([pts[i][0] + Math.cos(g) * R, pts[i][1] + Math.sin(g) * R, pts[j][0], pts[j][1], 'spot ' + a]); }
    const any = await from(all), off = any.filter((r) => r.over.length); check(!off.length, map + ': nor from 40 places all over the map', off.map((r) => [r.what, r.x, r.z, r.over]));
    if (process.env.SHOTS && two.length) { const r = rows[line.indexOf(two[0])]; await from([r]); await p.evaluate(() => window.__draw && window.__draw()); await p.screenshot({ path: process.env.SHOTS + '/marks-' + map + '.png', timeout: 90000 }); }
    /* the red arcs that say where a hit came from: gone while you are down, and an old one doesn't play again when you are back */
    const arcs = () => p.evaluate(() => [...document.querySelectorAll('.h-dmg i')].map((e) => { const c = getComputedStyle(e); return c.visibility === 'hidden' || !e.offsetParent ? 0 : +c.opacity; })), dead = (on) => p.evaluate((on) => document.getElementById('mp-dead').classList.toggle('on', on), on);
    await p.evaluate(() => { for (let i = 0; i < 3; i++) MO.emit('hurt', 20, i * 9, 9); }); const hit = await arcs(); await dead(true); const down = await arcs(); await p.waitForTimeout(1400); await dead(false); const back = await arcs();
    check(hit.every((o) => o > .3) && down.every((o) => !o) && back.every((o) => !o), map + ': the red arcs of the hit that killed you are not shown while you are down, nor again when you are back', { hit, down, back });
    await p.context().close(); }
  check(!errs.length, 'no errors on the page', errs); await browser.close(); console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
