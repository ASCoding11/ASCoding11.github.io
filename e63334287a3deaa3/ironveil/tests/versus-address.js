/* WWII Frontline: Crossroads by its address, for a plain visitor (no preview flag anywhere): ascoding11.com/warzone opens the game
   from the home page, and with a map or a room's code after it goes straight to the lobby; a room's code
   lets a second player in, an invite's code comes along, play is counted under Warzone's own name, and WWII: Frontline opens too. Online play is switched on here
   (online.js); versus-solo.js is what a visitor gets while it is off. On a stand-in database (fakedb.js).
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/versus-address.js      (SHOTS=<folder> also takes pictures) */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765', DB = require('./fakedb.js')();
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] }), errs = [], counted = [];
  const open = async (uid, path, size, touch) => {
    const p = await (await browser.newContext({ serviceWorkers: 'block', viewport: size, hasTouch: !!touch, isMobile: !!touch })).newPage(); p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 300))); p.on('request', (r) => { if (/\/stats\.js|\/analytics\//.test(r.url())) counted.push(r.url()); }); await DB.attach(p);
    await p.addInitScript(require('./online.js')); await p.addInitScript(([uid, db]) => { localStorage.setItem('ironveil:terms', '1'); if (!localStorage.getItem('ironveil:save')) localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { quality: 'low', vol: 0 }, missions: {}, hintsSeen: {}, seen: {} }));
      const auth = { currentUser: { uid: uid }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() }; window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; }, [uid, DB.script]);
    await p.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(BASE + path); return p; };
  const ready = (p) => p.waitForFunction(() => window.__ready, null, { timeout: 120000 }).then(() => true, () => false), until = (p, f, a) => p.waitForFunction(f, a, { timeout: 60000, polling: 100 }).then(() => true, () => false);
  const enter = (p, name, code) => p.evaluate(([n, c]) => { document.getElementById('mp-name').value = n; document.getElementById('mp-code').value = c; document.getElementById('mp-go').click(); }, [name, code]), shot = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/address-' + n + '.png' }); };
  console.log('WWII Frontline: Crossroads, by its address');
  const [a, b] = await Promise.all([open('ua', '/warzone/?map=crossroads', { width: 1280, height: 720 }), open('ub', '/warzone/?map=crossroads', { width: 844, height: 390 }, true)]);
  check((await Promise.all([ready(a), ready(b)])).every(Boolean), 'without the preview flag the game opens, on a computer and on a phone');
  check(await a.evaluate(() => !window.IV_LOCKED && !!document.querySelector('#mp-join:not([hidden])') && document.getElementById('mp-go').offsetWidth > 0 && document.querySelector('.mp-quick').hidden), 'it shows the lobby: a name, a room code, Enter the room, and no Quick match');
  check(await a.evaluate(() => localStorage.getItem('ironveil:preview') === null && sessionStorage.getItem('ironveil:preview') === null), 'and it hands out no preview flag');
  await shot(a, 'lobby'); await shot(b, 'lobby-phone');
  await enter(a, 'Alder', ''); check(await until(a, () => MO.mp.state === 'lobby'), 'a blank code opens a new room');
  const code = await a.evaluate(() => document.getElementById('mp-code-l').textContent.toLowerCase()); await enter(b, 'Birch', code);
  const both = await Promise.all([[a, 'Birch'], [b, 'Alder']].map(([p, n]) => until(p, (n) => MO.mp.state === 'lobby' && document.getElementById('mp-room').textContent.includes(n), n))); check(both.every(Boolean), 'a second player who types that code is in the same room', [code, both]); await shot(a, 'room');
  await a.evaluate(() => document.getElementById('mp-start').click()); check((await Promise.all([a, b].map((p) => until(p, () => MO.mp.state === 'match')))).every(Boolean), 'and the match starts for both');
  await Promise.all([a.context().close(), b.context().close()]);
  const c = await open('uc', '/warzone/?map=hamlet#mo-' + code, { width: 1280, height: 720 }); await ready(c);
  check(await c.evaluate((k) => document.getElementById('mp-code').value === k && /map=hamlet/.test(location.search), code), 'a room code and a map in the address come along'); await c.context().close();
  check(counted.some((u) => /stats\.js/.test(u)), 'play is counted, now that it is open', counted);
  const e = await (await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 720 } })).newPage(); e.on('pageerror', (x) => errs.push(String(x.stack || x).slice(0, 300)));
  await e.route((u) => !/^(localhost|127\.0\.0\.1)$/.test(u.hostname), (r) => r.abort()); await e.goto(BASE + '/warzone/');
  check(await e.waitForFunction(() => [...document.querySelectorAll('iframe')].some((f) => { const w = f.contentWindow; if (!/\/warzone\//.test(w.location.pathname) || !w.__ready) return false; const ok = w.document.getElementById('b-accept'); if (ok && ok.offsetWidth) ok.click(); return w.document.getElementById('mp-go').offsetWidth > 0; }), null, { timeout: 120000, polling: 200 }).then(() => true, () => false), 'the address by itself opens the game from the home page, and after the first-visit notice it is ready to play', e.url()); await e.context().close();
  const d = await open('ud', '/e63334287a3deaa3/ironveil/', { width: 1280, height: 720 }); await ready(d); check(await d.evaluate(() => !window.IV_LOCKED && !window.IV_MP && !!document.getElementById('app')), 'WWII: Frontline itself opens too, as the campaign'); await d.context().close();
  check(!errs.length, 'no errors', errs); await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})();
