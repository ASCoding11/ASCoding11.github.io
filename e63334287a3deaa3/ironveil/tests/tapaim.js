/* WWII: Frontline: "Press once to aim" in the settings. Off (as it comes): you aim for as long as the button is held. On: a press aims, the next
   one stops, and so does the sprint key, but not through a scope, where that key holds your breath. Both key sets, at a computer's size.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/tapaim.js [folder for pictures] */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/', SHOTS = process.argv[2];
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); });
  await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const open = async () => { await p.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=bridge'); await p.waitForFunction(() => window.__ready, null, { timeout: 40000 }); };
  const play = async () => { await p.evaluate(() => { Element.prototype.requestPointerLock = () => {}; MO.R.render = () => {}; __mo.deploy(false); }); await p.waitForFunction(() => __mo.state() === 'play', null, { timeout: 60000 });
    await p.evaluate(() => { MO.enemies.clear(); MO.enemies.queue.length = 0; MO.player.god = true; __mo.pause = true; MO.input.locked = true; }); };
  /* keys and mouse buttons go down and come up in the order named ('+KeyW', '-KeyW', '=KeyW' for a repeat; m2 is the right button), then the game runs a step */
  const send = (...list) => p.evaluate((list) => { const c = MO.R.renderer.domElement;
    for (const a of list) { const on = a[0] !== '-', k = a.slice(1);
      if (k[0] === 'm') (on ? c : window).dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: +k[1], bubbles: true, cancelable: true }));
      else dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k, repeat: a[0] === '=', bubbles: true, cancelable: true })); }
    const I = MO.input; __mo.step(1); return { aim: I.aim, sprint: I.sprint, walk: I.my }; }, list);
  const set = (id, v) => p.evaluate(([id, v]) => { const e = document.getElementById(id); if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, [id, v]);
  const words = () => p.evaluate(() => { const t = [...document.querySelectorAll('#ctl-list span')].find((e) => /^Aim down/.test(e.textContent)); return t ? t.previousElementSibling.textContent : 'no such line'; });
  let s;
  await open();
  check(await p.evaluate(() => MO.settings.aimTap === false && !document.getElementById('s-tap').checked && !document.getElementById('s-tap-row').hidden), 'the setting is there and comes off');
  await play();
  for (const [name, set1, key, run] of [['Mac keys', 'mac', 'ShiftLeft', 'ControlLeft'], ['Classic keys', 'classic', 'm2', 'ShiftLeft']]) {
    await set('s-keys', set1); await set('s-tap', false); const on = '+' + key, off = '-' + key;
    s = await send(on); check(s.aim, name + ', off: held, you aim'); s = await send(off); check(!s.aim, name + ', off: let go, you stop'); check(/hold/.test(await words()), name + ', off: the list says to hold it', await words());
    await set('s-tap', true); check(/^(Left Shift|Right click)$/.test(await words()), name + ', on: the list no longer says so', await words());
    s = await send(on, off); check(s.aim, name + ', on: a press aims'); s = await send(); check(s.aim, name + ', on: and it stays'); s = await send(on, off); check(!s.aim, name + ', on: the next press stops it');
    if (key[0] !== 'm') { await send(on); s = await send('=' + key, '=' + key, '=' + key); check(s.aim, name + ', on: a key held down does not flicker', s.aim); await send(off, on, off); }
    s = await send('+m2', '-m2'); check(s.aim, name + ', on: the right button too'); await send('+m2', '-m2');
    await send(on, off, '+KeyW'); s = await send('+' + run); check(!s.aim && s.sprint, name + ', on: the sprint key ends the aim and you run', s);
    s = await send(on, off); check(s.aim, name + ', on: aiming while that key is still down works', s); s = await send(on, off); check(!s.aim && s.sprint, name + ', on: and the run goes on after it', s); await send('-' + run);
    await send('-KeyW'); await send(on, off); await send('+KeyW', '-KeyW'); s = await send('+KeyW'); check(!s.aim && s.sprint, name + ', on: W twice ends the aim and you run', s); await send('-KeyW'); await send('+KeyW');
    await send(on, off); s = await p.evaluate((run) => { const W = MO.weapon, was = Object.getOwnPropertyDescriptor(W, 'scopeK'); Object.defineProperty(W, 'scopeK', { get: () => 1, set: () => {}, configurable: true });
      dispatchEvent(new KeyboardEvent('keydown', { code: run, bubbles: true })); __mo.step(1); const a = MO.input.aim; dispatchEvent(new KeyboardEvent('keyup', { code: run, bubbles: true })); Object.defineProperty(W, 'scopeK', was); return a; }, run);
    check(s, name + ', on: through a scope that key holds your breath, and you go on aiming'); s = await send('-KeyW'); check(s.aim, name + ', on: still aiming after it', s);
    s = await p.evaluate(() => { MO.input.drop(); __mo.step(1); return MO.input.aim; }); check(!s, name + ', on: when the game takes the buttons away you stop aiming');
    await send(on, off); s = await p.evaluate(() => { dispatchEvent(new Event('blur')); __mo.step(1); return MO.input.aim; }); check(!s, name + ', on: and when you go to another window');
    await p.evaluate(() => { MO.input.locked = true; });
  }
  await set('s-keys', 'mac'); await set('s-tap', true);
  await open(); check(await p.evaluate(() => MO.settings.aimTap === true && document.getElementById('s-tap').checked), 'it is kept for the next time');
  for (const lang of ['en', 'es']) { await p.evaluate((l) => localStorage.setItem('lang:v1', l), lang); await open();
    for (const [w, h] of [[1440, 900], [1280, 720]]) { await p.setViewportSize({ width: w, height: h });
      s = await p.evaluate(() => { const b = document.querySelector('#b-settings, #t-settings'); if (b) b.click(); const r = document.getElementById('s-tap-row'); r.scrollIntoView({ block: 'center' }); const a = r.getBoundingClientRect(), sp = r.querySelector('span'), i = r.querySelector('input').getBoundingClientRect();
        return { text: sp.textContent, seen: a.width > 0 && a.height > 0 && a.bottom <= innerHeight && a.top >= 0, cut: sp.scrollWidth > sp.clientWidth + 1 && sp.clientWidth > 0, over: sp.getBoundingClientRect().right > i.left }; });
      check(s.seen && !s.cut && !s.over && (lang === 'en') === (s.text === 'Press once to aim'), lang + ' ' + w + 'x' + h + ': the row fits', s); if (SHOTS) await p.screenshot({ path: SHOTS + '/tapaim_' + lang + w + '.png' }); } }
  check(!errs.length, 'no script errors', errs.length ? errs : undefined);
  await browser.close(); console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('  FAIL ' + String(e).slice(0, 300)); process.exit(1); });
