#!/usr/bin/env node
/* WWII Frontline: Crossroads: every click of the mouse fires its round there too, and no gun fires any faster for it. Run with the site served:

     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/versus-clicks.js

   One headless browser of a computer's size and ./fakedb.js for the room; real mouse and key events, the real player and gun, stepped by hand in
   a match with bots off. The campaign's own test is clicks.js. */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const BASE = process.env.BASE || 'http://localhost:8765', URL = BASE + '/e63334287a3deaa3/warzone/', DB = require('./fakedb.js')();
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 200))); await DB.attach(p);
  await p.addInitScript(require('./online.js')); await p.addInitScript((db) => { try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { quality: 'low', vol: 0 }, missions: {}, hintsSeen: {}, seen: {} })); } catch (e) {}
    const auth = { currentUser: { uid: 'ua' }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() };
    window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; }, DB.script);
  await p.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await p.goto(URL + '?map=hamlet'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await p.evaluate(() => { MO.R.render = () => {}; MO.mp._.TV.afk = 1e9; });
  await p.fill('#mp-name', 'Alder'); await p.click('#mp-go'); await p.waitForFunction(() => MO.mp.state === 'lobby', null, { timeout: 60000 });
  await p.click('#mp-start'); await p.waitForFunction(() => MO.mp.state === 'match' && MO.mission.state === 'play', null, { timeout: 60000 });
  const o = await p.evaluate(() => {
    MO.mp.bots.hold = true; for (const b of MO.mp.bots.list) { b.lookT = b.wait = b.pathT = b.backT = 1e9; b.foe = ''; b.path = [{ x: b.x, z: b.z }]; b.safeT = 0; }
    const out = {}, P = MO.player, W = MO.weapon, I = MO.input, can = MO.R.renderer ? MO.R.renderer.domElement : document.querySelector('canvas');
    const down = () => can.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })), up = () => window.dispatchEvent(new MouseEvent('mouseup', { button: 0 }));
    const key = (c, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c })), press = (t, c) => [[t, () => key(c, true)], [t + 0.05, () => key(c, false)]];
    P.god = true; const at = P.pos.clone();
    /* frames of the player and the gun; `todo` is [when, what] in seconds. Gives the time of every round */
    const run = (gun, secs, todo, fps, first) => { const dt = 1 / (fps || 60), T = [], A = todo.slice().sort((a, b) => a[0] - b[0]); let n = P.shots; I.reset(); I.locked = true; up(); W.reset([gun]); if (first) first(); MO.R.hideWeapon = false; MO.settings.autoReload = false;
      for (let t = -1; t < secs; t += dt) { while (A.length && A[0][0] <= t) A.shift()[1](); I.poll(dt); P.pos.copy(at); P.update(dt); W.update(dt); I.endFrame(); if (P.shots > n) { for (let i = n; i < P.shots; i++) T.push(+t.toFixed(3)); n = P.shots; } }
      up(); for (const c of ['KeyW', 'ShiftLeft', 'Enter']) key(c, false); I.reset(); return T; };
    const click = (t, hold) => [[t, down], [t + (hold || 0.05), up]], clicks = (n, gap) => [].concat(...Array.from({ length: n }, (_, i) => click(i * gap)));
    const sprint = [[-0.9, () => { key('KeyW', true); key('ShiftLeft', true); }]];
    out.two = run(1, 1, clicks(2, 0.13)); out.fast = run(1, 2.5, clicks(8, 0.17)); out.slow = run(1, 3, clicks(6, 0.3)); out.held = run(1, 2, click(0, 1.8)); out.none = run(1, 1, []);
    out.run = run(1, 1, sprint.concat(click(0))); out.runT = run(0, 1, sprint.concat(click(0, 0.6)));
    out.runs = (() => { let k = 0; run(1, 1.6, sprint.concat(click(0), [[-0.02, () => { k = P.sprintK; }], [1.5, () => { out.again = P.sprintK; }]])); return k; })();
    /* a button still down when no round can come: the Thompson runs dry and is reloaded, the M1 has fired its one round. You run on */
    const at2 = (g, t) => { let k = 0, b = ''; run(g, t + 0.1, sprint.concat(click(0, t + 0.05), [[0, () => { MO.settings.autoReload = true; }], [t, () => { k = P.sprintK; b = W.reloading ? 'reloading' : ''; }]])); return [+k.toFixed(2), b]; };
    out.dry = at2(0, 3.4); out.heldM1 = at2(1, 1.4);
    /* reloading left to you: a click on the empty gun while you run stops the run and reloads */
    out.empty = (() => { let b = 0, r = 0; run(0, 0.7, sprint.concat(click(0), [[-0.95, () => { MO.settings.autoReload = false; W.ammo = 0; }], [-0.03, () => { b = P.sprintK > 0.9 && !W.reloading; }], [0.6, () => { r = W.reloading; }]])); MO.settings.autoReload = true; return [b, r]; })();
    /* the match ends just after an early click */
    out.over = (() => { const st = MO.mp.state, T = run(1, 1, click(0).concat(click(0.1), [[0.16, () => { MO.mp.state = 'over'; }]])); MO.mp.state = st; return T; })();
    out.oneframe = run(1, 1, [[0, () => { down(); up(); }]], 15);
    const free = run(2, 4, click(0).concat(...Array.from({ length: 30 }, (_, i) => click(0.5 + i * 0.1)))); out.bolt = +(free[1] - free[0]).toFixed(2);
    out.late = run(2, 2.5, click(0).concat(click(out.bolt - 0.2))); out.early = run(2, 2.5, click(0).concat(click(out.bolt - 0.6))); out.tap = run(0, 1, click(0)); out.auto = run(0, 1.5, click(0, 1)).length;
    /* R, F and G while the hands are busy: R while the bolt is worked, F in the middle of a reload */
    out.r = (() => { let y = 0; run(2, 1.6, click(0).concat(press(0.3, 'KeyR'), [[1.5, () => { y = W.reloading ? 1 : 0; }]])); return y; })();
    return out; });
  console.log('Warzone: a click, a round (computer)'); const gaps = (a) => a.slice(1).map((v, i) => v - a[i]);
  check(o.none.length === 0, 'no click, no round');
  check(o.two.length === 2, 'M1: two clicks 0.13 s apart, two rounds', o.two); check(o.fast.length >= 7, 'M1: eight clicks, six a second: as fast as it fires, not half as fast', o.fast); check(o.slow.length === 6, 'M1: six slower clicks, six rounds', o.slow);
  check(Math.min(...gaps(o.fast), ...gaps(o.two), ...gaps(o.slow)) > 0.18, 'never faster than its five rounds a second'); check(o.held.length === 1, 'M1: held, one round', o.held);
  check(o.runs > 0.9 && o.run.length === 1 && o.run[0] < 0.2, 'a click while you run stops the run and fires', o.run); check(o.again > 0.9, 'and you run on by yourself', o.again); check(o.dry[0] > 0.9 && o.dry[1] === 'reloading', 'the button still down in a reload: you run', o.dry); check(o.heldM1[0] > 0.9, 'and with the M1, its one round gone', o.heldM1); check(o.empty[0] && o.empty[1], 'a click on an empty gun while you run reloads it', o.empty); check(o.over.length === 1, 'a click kept as the match ends fires nothing', o.over); check(o.runT.length >= 4 && o.runT[0] < 0.2, 'the Thompson too', o.runT);
  check(o.oneframe.length === 1, 'a click inside one slow frame fires', o.oneframe);
  check(o.late.length === 2, 'sniper: a click 0.2 s before the bolt is closed fires when it is', [o.bolt, o.late]); check(o.early.length === 1, 'one 0.6 s before does not', o.early); check(o.tap.length >= 1 && o.tap.length <= 2, 'Thompson: a tap, a round or two', o.tap); check(o.auto > 9 && o.auto < 14, 'Thompson: held for a second, its 700 a minute', o.auto);
  console.log('  R while the bolt is worked is kept: ' + o.r);
  check(errs.length === 0, 'no errors on the page', errs.slice(0, 3));
  await browser.close(); console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('  FAIL ' + (e.stack || e)); process.exit(1); });
