/* WWII: Frontline: Resume pressed right after Esc catches the mouse again. For more than a second after the player's own Esc a browser refuses to
   give it back, and the game used to ask only once. A made-up Esc does not start that pause (only a real key does), so the refusal is acted here:
   the page's requestPointerLock says no, in the browser's own way, for as long as the test wants, and then asks the real one.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/mouse.js */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1');
    const real = Element.prototype.requestPointerLock; window.__no = 0; window.__asks = 0;
    Element.prototype.requestPointerLock = function (...a) { __asks++; if (performance.now() >= __no) return real.apply(this, a);
      setTimeout(() => document.dispatchEvent(new Event('pointerlockerror')), 5); return Promise.reject(new DOMException('Pointer lock cannot be acquired immediately after the user has exited the lock.', 'SecurityError')); }; });
  await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await p.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=bridge'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  await p.evaluate(() => { MO.R.render = () => {}; __mo.deploy(false); }); await p.waitForFunction(() => __mo.state() === 'play', null, { timeout: 60000 });
  await p.evaluate(() => { MO.enemies.clear(); MO.player.god = true; });
  const caught = () => p.evaluate(() => MO.input.locked && !!document.pointerLockElement);
  /* In play with the mouse caught, then Esc, then Resume, refused for `ms` from then on */
  const resume = async (ms) => { if (!(await caught())) { await p.mouse.click(700, 450); await p.waitForFunction(() => MO.input.locked, null, { timeout: 5000 }); }
    await p.keyboard.press('Escape'); await p.waitForFunction(() => __mo.state() === 'pause' && !document.pointerLockElement, null, { timeout: 8000 });
    await p.evaluate((n) => { __no = performance.now() + n; __asks = 0; }, ms); await p.click('#b-resume'); };

  await resume(0); await p.waitForTimeout(300); check(await caught(), 'Resume with no refusal catches the mouse at once'); check(await p.evaluate(() => __asks) === 1, 'and asks for it once', await p.evaluate(() => __asks));

  await resume(1300); await p.waitForTimeout(500); check(!(await caught()) && await p.evaluate(() => __mo.state()) === 'play', 'refused: you are back in play and the mouse is still loose');
  await p.waitForTimeout(1500); check(await caught(), 'and it is caught by itself as soon as the browser allows it', await p.evaluate(() => __asks));
  const s0 = await p.evaluate(() => MO.player.shots); await p.mouse.down(); await p.waitForTimeout(400); await p.mouse.up(); check(await p.evaluate(() => MO.player.shots) > s0, 'the first click after that is a shot');

  await resume(1300); await p.waitForTimeout(400); await p.keyboard.press('p'); await p.waitForFunction(() => __mo.state() === 'pause', null, { timeout: 5000 }); await p.waitForTimeout(1800);
  check(!(await p.evaluate(() => !!document.pointerLockElement)) && await p.evaluate(() => __mo.state()) === 'pause', 'paused again while it waits: the pause menu keeps its mouse');
  await p.evaluate(() => { __no = 0; }); await p.click('#b-resume'); await p.waitForTimeout(400);

  await resume(60000); await p.waitForTimeout(3200); const n = await p.evaluate(() => __asks); await p.waitForTimeout(1200);
  check(n > 3 && await p.evaluate(() => __asks) === n, 'a browser that never gives it is not asked for ever', n); check(await p.evaluate(() => __mo.state()) === 'play', 'and the game goes on');
  await p.evaluate(() => { __no = 0; }); await p.mouse.click(700, 450); await p.waitForTimeout(400); check(await caught(), 'then a click catches it, as before');

  check(!errs.length, 'no script errors', errs.length ? errs : undefined);
  await browser.close(); console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('  FAIL ' + String(e).slice(0, 300)); process.exit(1); });
