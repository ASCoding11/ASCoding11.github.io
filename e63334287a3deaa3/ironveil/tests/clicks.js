/* WWII: Frontline: every click of the mouse fires its round (and Enter's): two quick ones with the M1, one while you run, one inside a slow
   frame, one just before the bolt is closed. Real mouse and key events on a computer's size, the real player and gun, stepped by hand.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/clicks.js */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await p.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=bridge'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  await p.evaluate(() => { MO.R.render = () => {}; __mo.deploy(false); }); await p.waitForFunction(() => MO.mission.state !== 'title', null, { timeout: 60000 });
  const o = await p.evaluate(() => {
    const out = {}, P = MO.player, W = MO.weapon, I = MO.input, can = MO.R.renderer ? MO.R.renderer.domElement : document.querySelector('canvas');
    const down = () => can.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })), up = () => window.dispatchEvent(new MouseEvent('mouseup', { button: 0 }));
    const key = (c, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c }));
    // the intro: a click there is not a shot
    out.state0 = __mo.state(); let s0 = P.shots; for (let i = 0; i < 6 && __mo.state() === 'intro'; i++) { I.locked = true; down(); if (i % 2) up(); __mo.step(1); up(); __mo.step(2); } out.intro = P.shots - s0;
    for (let i = 0; i < 600 && __mo.state() !== 'play'; i++) __mo.step(1); out.state2 = __mo.state(); MO.enemies.clear(); P.god = true; const at = P.pos.clone();
    /* frames of the player and the gun; `todo` is [when, what] in seconds. Gives the time of every round */
    const run = (gun, secs, todo, fps) => { const dt = 1 / (fps || 60), T = [], A = todo.slice().sort((a, b) => a[0] - b[0]); let n = P.shots; I.reset(); I.locked = true; up(); W.reset([gun]); MO.R.hideWeapon = false; MO.settings.autoReload = false;
      for (let t = -1; t < secs; t += dt) { while (A.length && A[0][0] <= t) A.shift()[1](); I.poll(dt); P.pos.copy(at); P.update(dt); W.update(dt); I.endFrame(); if (P.shots > n) { for (let i = n; i < P.shots; i++) T.push(+t.toFixed(3)); n = P.shots; } }
      up(); for (const c of ['KeyW', 'ShiftLeft', 'Enter']) key(c, false); I.reset(); return T; };
    const click = (t, hold) => [[t, down], [t + (hold || 0.05), up]], clicks = (n, gap) => [].concat(...Array.from({ length: n }, (_, i) => click(i * gap)));
    const sprint = [[-0.9, () => { key('KeyW', true); key('ShiftLeft', true); }]];
    out.two = run(1, 1, clicks(2, 0.13)); out.fast = run(1, 2.5, clicks(8, 0.17)); out.slow = run(1, 3, clicks(6, 0.3)); out.held = run(1, 2, click(0, 1.8)); out.none = run(1, 1, []);
    out.run = run(1, 1, sprint.concat(click(0))); out.runT = run(0, 1, sprint.concat(click(0, 0.6))); out.runs = (() => { let k = 0; run(1, 1.6, sprint.concat(click(0), [[-0.02, () => { k = P.sprintK; }], [1.5, () => { out.again = P.sprintK; }]])); return k; })();
    out.scoot = (() => { let k = 0; run(1, 1, [[-0.5, () => key('KeyW', true)]].concat(click(0), [[0.1, () => key('ShiftLeft', true)], [0.5, () => { k = P.sprintK; }]])); return k; })();
    out.oneframe = run(1, 1, [[0, () => { down(); up(); }]], 15); out.enter = run(1, 1, [[0, () => { key('Enter', true); }], [0.05, () => { key('Enter', false); }], [0.13, () => { key('Enter', true); }], [0.18, () => { key('Enter', false); }]]);
    const free = run(2, 4, click(0).concat(...Array.from({ length: 30 }, (_, i) => click(0.5 + i * 0.1)))); out.bolt = +(free[1] - free[0]).toFixed(2);
    out.late = run(2, 2.5, click(0).concat(click(out.bolt - 0.2))); out.early = run(2, 2.5, click(0).concat(click(out.bolt - 0.6))); out.tap = run(0, 1, click(0)); out.auto = run(0, 1.5, click(0, 1)).length;
    /* a button still down when no round can come: the Thompson runs dry and is reloaded, the M1 has fired its one round. You run on.
       A click on an empty gun (reloading left to you) does stop the run, and reloads */
    const at2 = (g, t) => { let k = 0, b = ''; run(g, t + 0.1, sprint.concat(click(0, t + 0.05), [[0, () => { MO.settings.autoReload = true; }], [t, () => { k = P.sprintK; b = W.reloading ? 'reloading' : ''; }]])); return [+k.toFixed(2), b]; };
    out.dry = at2(0, 3.4); out.heldM1 = at2(1, 1.4);
    out.empty = (() => { let b = 0, r = 0; run(0, 0.7, sprint.concat(click(0), [[-0.95, () => { MO.settings.autoReload = false; W.ammo = 0; }], [-0.03, () => { b = P.sprintK > 0.9 && !W.reloading; }], [0.6, () => { r = W.reloading; }]])); MO.settings.autoReload = true; return [b, r]; })();
    // the mission is over: a click then is not a shot; nor is one on the way out of the pause
    run(1, 0.5, []); s0 = P.shots; MO.mission.state = 'done'; I.locked = true; down(); up(); __mo.step(1); out.done = P.shots - s0; MO.mission.state = 'play';
    return out; });
  console.log('A click, a round (computer)'); const gaps = (a) => a.slice(1).map((v, i) => v - a[i]);
  check(o.state0 === 'intro' && o.state2 === 'play' && o.none.length === 0 && o.intro === 0 && o.done === 0, 'no click, no round; none in the intro or once the mission is over', [o.state0, o.state2, o.intro, o.done]);
  check(o.two.length === 2, 'M1: two clicks 0.13 s apart, two rounds', o.two); check(o.fast.length >= 7, 'M1: eight clicks, six a second: as fast as it fires, not half as fast', o.fast); check(o.slow.length === 6, 'M1: six slower clicks, six rounds', o.slow);
  check(Math.min(...gaps(o.fast), ...gaps(o.two), ...gaps(o.slow)) > 0.18, 'never faster than its five rounds a second'); check(o.held.length === 1, 'M1: held, one round', o.held);
  check(o.runs > 0.9 && o.run.length === 1 && o.run[0] < 0.2, 'a click while you run stops the run and fires', o.run); check(o.again > 0.9, 'and you run on by yourself', o.again); check(o.runT.length >= 4 && o.runT[0] < 0.2, 'the Thompson too', o.runT);
  check(o.dry[0] > 0.9 && o.dry[1] === 'reloading', 'the button still down in a reload: you run', o.dry); check(o.heldM1[0] > 0.9, 'and with the M1, its one round gone', o.heldM1); check(o.empty[0] && o.empty[1], 'a click on an empty gun while you run reloads it', o.empty);
  check(o.scoot > 0.5, 'Shift after a shot: you run within half a second', o.scoot);
  check(o.oneframe.length === 1, 'down and up within one slow frame, a round', o.oneframe); check(o.enter.length === 2, 'Enter is the same', o.enter);
  check(o.late.length === 2 && o.early.length === 1, 'bolt rifle: a click 0.2 s before it is ready is kept, one 0.6 s before is not', [o.bolt, o.late, o.early]);
  check(o.tap.length === 1 && o.auto >= 11 && o.auto <= 13, 'Thompson: a quick click is one round, held it is 700 a minute', [o.tap, o.auto]);
  check(!errs.length, 'no errors', errs); await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log(e); process.exit(1); });
