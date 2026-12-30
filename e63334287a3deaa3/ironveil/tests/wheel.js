/* WWII: Frontline: the wheel swaps guns, once for each swipe or spin: a two-finger swipe on a Mac's trackpad glides on for a second or more and must not bring the first
   gun back. Wheel events as a trackpad and a mouse send them, on a computer's size, the real gun code stepped by hand. In Warzone the old rule stands.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/wheel.js */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await p.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=bridge'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  await p.evaluate(() => { MO.R.render = () => {}; __mo.deploy(false); }); await p.waitForFunction(() => MO.mission.state !== 'title', null, { timeout: 60000 });
  // a real wheel event from the browser, the game running by itself (first, since the made-up events below carry their own later times)
  await p.evaluate(() => { for (let i = 0; i < 600 && __mo.state() !== 'play'; i++) __mo.step(1); MO.enemies.clear(); MO.player.god = true; });
  const mag = () => p.evaluate(() => MO.weapon.mag); await p.evaluate(() => { MO.input.reset(); MO.input.active = true; MO.input.locked = true; MO.weapon.reset([0, 1]); }); const m0 = await mag();
  await p.mouse.move(700, 450); await p.mouse.wheel(0, 120); const turned = await p.waitForFunction((m) => MO.weapon.mag !== m, m0, { timeout: 60000 }).then(() => true, () => false);
  check(turned, 'a wheel event from the browser itself changes the gun', [m0, await mag()]);
  const o = await p.evaluate(() => {
    const out = {}, P = MO.player, W = MO.weapon, I = MO.input; let day = 1e7;
    for (let i = 0; i < 600 && __mo.state() !== 'play'; i++) __mo.step(1); MO.enemies.clear(); P.god = true; const at = P.pos.clone();
    /* `ev` is [when in ms, how far, more]. Gives the times the gun in your hands changed, in seconds */
    const run = (ev, x) => { x = x || {}; const dt = 1 / 60, q = ev.slice(), got = []; I.reset(); I.active = true; I.locked = true; W.reset([0, 1]); let gun = W.mag; day += 1e4; const end = q[q.length - 1][0] / 1000 + 2.5;
      for (let t = -0.5; t < end; t += dt) { I.locked = !(x.free && t < x.free); if (x.mp) MO.mp = {};
        while (q.length && q[0][0] <= t * 1000) { const [w, y, m] = q.shift(), e = new WheelEvent('wheel', Object.assign({ deltaY: y }, m)); Object.defineProperty(e, 'timeStamp', { value: day + w }); performance.now = () => day + w; window.dispatchEvent(e); }
        P.pos.copy(at); W.update(dt); if (x.mp) MO.mp = null; I.endFrame(); if (W.mag !== gun) { gun = W.mag; got.push(+t.toFixed(2)); } }
      return got; };
    // a swipe from `t0`: the finger's part, then the glide, dying away by a factor e every 325 ms, until `cut`
    const swipe = (peak, t0, o2) => { o2 = o2 || {}; const e = [], rise = o2.rise || [0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1, 1]; let t = t0 || 0; for (const k of rise) { e.push([t, peak * k]); t += 16; }
      for (let v = Math.abs(peak); v > 1 && t < (o2.cut || 1e9); t += 16) { v *= Math.exp(-16 / 325); e.push([t, Math.sign(peak) * Math.max(1, Math.round(v))]); } return e; };
    out.one = {}; for (const k of [40, 90, 160, 220, 400, 700]) out.one[k] = run(swipe(k)); out.up = run(swipe(-300)); out.graze = run(swipe(14));
    out.wobble = run(swipe(260, 0, { rise: [0.1, 0.4, 0.9, 1, 0.6, 0.3, 0.25, 0.5, 0.8, 1, 0.9] })); out.slow = run(swipe(200, 0, { rise: [0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.15, 0.2, 0.3, 0.5, 0.7, 1] }));
    /* the page stalls during the glide: what comes meanwhile arrives as one event */
    out.stall = [60, 120, 250].map((ms) => { const e = swipe(300), a = [], from = 800; let sum = 0; for (const [t, y] of e) { if (t < from || t > from + ms) a.push([t, y]); else { sum += y; if (t + 16 > from + ms) a.push([t, sum]); } } return run(a); });
    const two = (a, b, t) => swipe(a, 0, { cut: t - 60 }).concat(swipe(b, t)).sort((m, n) => m[0] - n[0]);
    out.again = { same: run(two(220, 220, 800)), softer: run(two(300, 120, 900)), back: run(two(220, -220, 800)), later: run(two(90, 90, 2500)), three: run(swipe(200, 0, { cut: 740 }).concat(swipe(200, 800, { cut: 1540 }), swipe(200, 1600))) };
    const spin = (n, gap, y, t0) => Array.from({ length: n }, (_, i) => [(t0 || 0) + i * gap, y]);
    out.mouse = { click: run([[0, 120]]), three: run([[0, 120], [900, 120], [1800, -120]]), steady: run(spin(4, 700, 100)), spin: run(spin(20, 60, 120)), fast: run(spin(60, 16, 100)), spinBack: run(spin(8, 50, 120).concat(spin(8, 50, -120, 800))), mac: run([[0, 4], [16, 9], [32, 26], [48, 12]]), shift: run([[0, 0, { deltaX: 120, shiftKey: true }]]), side: run([[0, 0, { deltaX: 120 }]]) };
    out.menu = run(swipe(300), { free: 0.5 }); out.menuThen = run(swipe(300).concat(swipe(90, 2600)), { free: 0.5 });
    out.mp = { hard: run(swipe(220), { mp: true }), click: run([[0, 120]], { mp: true }) };
    delete performance.now; return out; });
  const once = (a) => a.length === 1, n = (a, k) => a.length === k;
  for (const k in o.one) check(once(o.one[k]), 'a swipe ' + k + ' strong changes the gun once', o.one[k]);
  check(once(o.up), 'and one the other way', o.up); check(n(o.graze, 0), 'fingers resting on the pad do nothing', o.graze);
  check(once(o.wobble), 'an unsteady swipe is still one', o.wobble); check(once(o.slow), 'so is one that starts slowly', o.slow);
  o.stall.forEach((a, i) => check(once(a), 'the page stalls for ' + [60, 120, 250][i] + ' ms while it glides: still one', a));
  check(n(o.again.same, 2), 'a second swipe while the first still glides changes it back', o.again.same); check(n(o.again.softer, 2), 'a softer second one too', o.again.softer);
  check(n(o.again.back, 2), 'and one the other way', o.again.back); check(n(o.again.later, 2), 'and one after a pause', o.again.later); check(n(o.again.three, 3), 'three swipes in a row change it three times', o.again.three);
  check(once(o.mouse.click), 'a mouse: one click of the wheel changes it once', o.mouse.click); check(n(o.mouse.three, 3), 'three clicks, three times', o.mouse.three); check(n(o.mouse.steady, 4), 'one click every 0.7 s, every time', o.mouse.steady);
  check(once(o.mouse.spin), 'spinning the wheel is one change', o.mouse.spin); check(once(o.mouse.fast), 'a fast spin too', o.mouse.fast); check(n(o.mouse.spinBack, 2), 'spinning it back changes it back', o.mouse.spinBack);
  check(once(o.mouse.mac), 'a slow click on a Mac, which counts up, is one', o.mouse.mac); check(once(o.mouse.shift), 'with Shift held, when the wheel counts as sideways, it still works', o.mouse.shift); check(n(o.mouse.side, 0), 'a sideways swipe does nothing', o.mouse.side);
  check(n(o.menu, 0), 'a glide begun in the menu changes nothing in the fight', o.menu); check(once(o.menuThen), 'and the next swipe works', o.menuThen);
  check(n(o.mp.hard, 2) && once(o.mp.click), 'Warzone: as before', o.mp);
  check(!errs.length, 'no page errors', errs); console.log(failed ? failed + ' FAILED' : 'all passed'); await browser.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('stopped:', e.message); process.exit(1); });
