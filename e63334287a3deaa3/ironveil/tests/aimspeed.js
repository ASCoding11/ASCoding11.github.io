/* WWII: Frontline and Warzone: "Aiming speed" in the settings. 1 as it comes: the mouse turns you exactly as far as it did before there was such a
   setting. Moved, it changes how far the mouse turns you while you aim and nothing else, through a scope too, and it is kept. At a computer's size.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/aimspeed.js [folder for pictures] */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/', SHOTS = process.argv[2];
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
const near = (a, b) => Math.abs(a - b) < 0.004 * Math.abs(b);
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); });
  await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const open = async () => { await p.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=bridge'); await p.waitForFunction(() => window.__ready, null, { timeout: 40000 }); };
  const slide = (v) => p.evaluate((v) => { const e = document.getElementById('s-asens'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return MO.settings.aimSens; }, v);
  /* how far 100 points of mouse turn you, in radians, right and up: standing with the gun low, or aiming (scope: as if behind a glass of that power) */
  const turn = (aim, scope) => p.evaluate(([aim, scope]) => { const P = MO.player, I = MO.input, W = MO.weapon, c = MO.R.renderer.domElement;
    const press = (on) => (on ? c : window).dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: 2, bubbles: true, cancelable: true }));
    if (aim) press(true); __mo.step(90);
    if (scope) MO.weapon = Object.create(W, { scope: { value: scope }, scopeK: { get: () => 1, set: () => {} } });
    P.pitch = 0; const y = P.yaw; dispatchEvent(new MouseEvent('mousemove', { movementX: -100, movementY: -40, bubbles: true })); document.dispatchEvent(new MouseEvent('mousemove', { movementX: 0, movementY: 0, bubbles: true })); __mo.step(1);
    const out = { right: +(P.yaw - y).toFixed(5), up: +P.pitch.toFixed(5), aimK: +P.aimK.toFixed(2) };
    MO.weapon = W; if (aim) press(false); __mo.step(90); return out; }, [aim, scope || 0]);
  await open();
  check(await p.evaluate(() => MO.settings.aimSens === 1 && document.getElementById('s-asens').value === '1'), 'it comes at 1, in the middle');
  await p.evaluate(() => { Element.prototype.requestPointerLock = () => {}; MO.R.render = () => {}; __mo.deploy(false); }); await p.waitForFunction(() => __mo.state() === 'play', null, { timeout: 60000 });
  await p.evaluate(() => { MO.enemies.clear(); MO.enemies.queue.length = 0; MO.player.god = true; __mo.pause = true; MO.input.locked = true; });
  const hip = await turn(false), aim = await turn(true), glass = await turn(true, 4);
  check(near(hip.right, 0.21) && near(hip.up, 0.084), 'gun low: 100 points of mouse turn you 0.21, as always', hip);
  check(aim.aimK === 1 && aim.right < hip.right * 0.8 && aim.right > hip.right * 0.4, 'aiming: less, by the narrower view', aim); check(near(glass.right, 0.21 * 0.2), 'behind a glass of four: a fifth', glass);
  for (const v of [0.4, 0.7, 1.6]) { await slide(v); const h = await turn(false), a = await turn(true), g = await turn(true, 4);
    check(near(h.right, hip.right) && near(h.up, hip.up), v + ': gun low, nothing changes', h.right); check(near(a.right, aim.right * v) && near(a.up, aim.up * v), v + ': aiming, exactly that much of it', a.right); check(near(g.right, glass.right * v), v + ': behind a glass too', g.right); }
  const kept = await slide(0.7); check(kept === 0.7, 'the slider sets it'); await p.evaluate(() => MO.store());
  await open(); check(await p.evaluate(() => MO.settings.aimSens === 0.7 && document.getElementById('s-asens').value === '0.7'), 'and it is kept for the next time');
  for (const [bad, want] of [['"fast"', 1], ['99', 1.6], ['', 1]]) {      // '' is a save from before there was one
    await p.evaluate((bad) => { const j = JSON.parse(localStorage.getItem('ironveil:save')); delete j.settings.aimSens; j.settings.sens = 1.3; if (bad) j.settings.aimSens = JSON.parse(bad); localStorage.setItem('ironveil:save', JSON.stringify(j)); MO.store = () => {}; }, bad);
    await open(); const s = await p.evaluate(() => [MO.settings.aimSens, MO.settings.sens]); check(s[0] === want && s[1] === 1.3, 'a save with ' + (bad || 'none') + ' in it: ' + want + ', and the look speed stays', s); }
  for (const [url, name] of [['ironveil/?q=low&unlock&nocine&m=bridge', 'WWII Frontline'], ['warzone/?q=low', 'Warzone']]) for (const lang of ['en', 'es']) {
    await p.evaluate((l) => localStorage.setItem('lang:v1', l), lang); await p.goto(BASE + url); await p.waitForFunction(() => window.__ready, null, { timeout: 40000 });
    for (const [w, h] of [[1440, 900], [1280, 720]]) { await p.setViewportSize({ width: w, height: h });
      const s = await p.evaluate(() => { for (const e of document.querySelectorAll('.screen.on')) e.classList.remove('on'); const i = document.getElementById('s-asens'); i.closest('.screen').classList.add('on'); i.scrollIntoView({ block: 'center' });
        const sp = i.closest('.row').querySelector('span'), a = i.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(sp); const t = r.getBoundingClientRect();
        return { text: sp.textContent, seen: a.width > 0 && a.top >= 0 && a.bottom <= innerHeight, clear: t.right <= a.left && t.height < 40, top: document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2) === i }; });
      check(s.seen && s.clear && s.top && s.text === (lang === 'en' ? 'Aiming speed' : 'Velocidad al apuntar'), name + ' ' + lang + ' ' + w + 'x' + h + ': the row fits', s); if (SHOTS) await p.screenshot({ path: SHOTS + '/aimspeed_' + name[0] + lang + w + '.png' }); } }
  check(!errs.length, 'no errors', errs); await browser.close(); console.log(failed ? failed + ' FAILED' : 'all good'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('  FAIL ' + e.message.slice(0, 300)); process.exit(1); });
