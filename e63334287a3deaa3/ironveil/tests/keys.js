/* WWII: Frontline: a key let go while Cmd is down does not stay stuck. A Mac never tells a page that a letter came up while Cmd was held, so the
   events are sent here as a Mac sends them: W down, Cmd down, (W comes up: nothing), Cmd up. A key that is still held goes on repeating.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/keys.js */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); });
  await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await p.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=bridge'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  await p.evaluate(() => { MO.R.render = () => {}; MO.settings.keys = 'mac'; __mo.deploy(false); }); await p.waitForFunction(() => __mo.state() === 'play', null, { timeout: 60000 });
  await p.evaluate(() => { MO.enemies.clear(); MO.player.god = true; __mo.pause = true; });
  /* down/up/again (a repeat) with the keys named; `cmd` = Cmd is held at the time. Then one step of the game, and what it takes from the keyboard */
  const send = (list) => p.evaluate((list) => { for (const [type, code, cmd] of list) dispatchEvent(new KeyboardEvent(type === 'up' ? 'keyup' : 'keydown', { code, metaKey: !!cmd, repeat: type === 'again', bubbles: true, cancelable: true }));
    const I = MO.input, f = { crouch: I.crouch, melee: I.meleeP, reload: I.reloadP, slot: I.slotP, map: I.mapP }; __mo.step(1); return Object.assign(f, { walk: I.my, side: I.mx, sprint: I.sprint, aim: I.aim, fire: I.fire }); }, list);
  const up = (...c) => send(c.map((k) => ['up', k]));
  let s;
  s = await send([['down', 'KeyW']]); check(s.walk === 1, 'W walks'); s = await up('KeyW'); check(s.walk === 0, 'and stops when it comes up');

  s = await send([['down', 'KeyW'], ['down', 'MetaLeft', 1]]); check(s.walk === 1, 'W held and Cmd pressed: you go on walking');
  s = await send([['up', 'MetaLeft']]); check(s.walk === 0, 'W came up while Cmd was down: you stop when Cmd comes up', s.walk); await up('KeyW');

  s = await send([['down', 'KeyD'], ['down', 'MetaRight', 1], ['up', 'MetaRight']]); check(s.side === 0, 'the right Cmd key too', s.side); await up('KeyD');

  await send([['down', 'KeyW'], ['down', 'MetaLeft', 1], ['up', 'MetaLeft']]); s = await send([['again', 'KeyW']]); check(s.walk === 1, 'W still held after Cmd: it repeats, and you walk on', s.walk); s = await up('KeyW'); check(s.walk === 0, 'until it comes up');

  s = await send([['down', 'ControlLeft'], ['down', 'KeyW'], ['down', 'MetaLeft', 1], ['up', 'MetaLeft'], ['again', 'KeyW']]); check(s.sprint && s.walk === 1, 'Control and Shift do say that they came up, so a sprint that is held stays'); await up('KeyW', 'ControlLeft');

  s = await send([['down', 'Enter'], ['down', 'MetaLeft', 1], ['up', 'MetaLeft']]); check(!s.fire, 'Enter does not fire by itself either', s.fire); await up('Enter');

  await send([['down', 'MetaLeft', 1]]); s = await send([['down', 'KeyC', 1], ['down', 'KeyF', 1], ['down', 'KeyR', 1], ['down', 'Digit1', 1], ['down', 'KeyM', 1], ['down', 'KeyD', 1]]);
  check(!s.crouch && !s.melee && !s.reload && !s.slot && !s.map, 'Cmd and a letter is for the browser: no crouch, knife, reload, gun or map', s); s = await send([['up', 'MetaLeft']]); check(s.side === 0, 'and nothing of it stays behind', s.side);
  s = await send([['down', 'KeyF']]); check(s.melee, 'F alone still strikes');

  await send([['down', 'MetaLeft', 1], ['down', 'KeyW', 1], ['up', 'MetaLeft']]); s = await send([['again', 'KeyW']]); check(s.walk === 1, 'W pressed with a thumb still on Cmd counts as soon as Cmd is up', s.walk); await up('KeyW');
  check(await p.evaluate(() => !dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowLeft', metaKey: true, bubbles: true, cancelable: true }))), 'Cmd and an arrow does not take you back a page');
  await p.evaluate(() => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); dispatchEvent(new Event('blur')); }); s = await send([['again', 'KeyW']]); check(s.walk === 0, 'and leaving the window lets go of everything, as before', s.walk);

  /* The browser's own keys, in both layouts: what it would still do with a key is what is not stopped. Then Control and W, which no page can stop: it asks first */
  const left = (list) => p.evaluate((list) => list.filter(([code, ctrl, repeat]) => dispatchEvent(new KeyboardEvent('keydown', { code, ctrlKey: !!ctrl, repeat: !!repeat, bubbles: true, cancelable: true }))).map((k) => k.join(' ')), list);
  for (const keys of ['mac', 'classic']) {
    await p.evaluate((k) => { MO.settings.keys = k; dispatchEvent(new Event('blur')); }, keys);
    s = await left([['Tab'], ['Tab', 0, 1], ['Space', 0, 1], ['ArrowDown', 0, 1], ['KeyR', 1], ['KeyR', 1, 1], ['KeyF', 1], ['KeyD', 1, 1], ['KeyG', 1]]); check(!s.length, keys + ': a held Tab, Space or arrow, and Control with a letter, stay in the game', s.length ? s : undefined);
  }
  await p.evaluate(() => { dispatchEvent(new Event('blur')); MO.input.active = false; }); s = await left([['Tab'], ['KeyR', 1]]); check(s.length === 2, 'in a menu they are the browser\'s again', s); await p.evaluate(() => { MO.input.active = true; dispatchEvent(new Event('blur')); });
  /* The mouse the same way: the thumb buttons (3 and 4) leave the page, Control and the wheel zoom it, two fingers sideways go back on a Mac */
  const mouse = (on) => p.evaluate((on) => { MO.input.active = on; const free = [], c = document.querySelector('canvas'), go = (name, e) => { if (c.dispatchEvent(e)) free.push(name); }, o = { bubbles: true, cancelable: true };
    for (const button of [3, 4]) for (const type of ['mousedown', 'mouseup']) go(type + button, new MouseEvent(type, { ...o, button }));
    go('wheel ctrl', new WheelEvent('wheel', { ...o, deltaY: 120, ctrlKey: true })); go('wheel sideways', new WheelEvent('wheel', { ...o, deltaX: -200 })); go('pinch', new Event('gesturestart', o)); MO.input.active = true; return free; }, on);
  s = await mouse(true); check(!s.length, 'the thumb buttons and the wheel stay in the game', s.length ? s : undefined); s = await mouse(false); check(s.length === 7, 'in a menu they are the browser\'s again', s.length === 7 ? undefined : s);
  let asked = 0; p.on('dialog', (d) => { if (d.type() === 'beforeunload') asked++; d.dismiss().catch(() => {}); });
  const close = async () => { asked = 0; await p.close({ runBeforeUnload: true }); await new Promise((r) => setTimeout(r, 1200)); return asked; };
  await p.mouse.click(700, 450); await p.waitForTimeout(700);      // (longer than a double tap of W, which runs)
  await p.keyboard.down('Control'); await p.keyboard.down('KeyW'); await send([]); s = await send([]); check(s.crouch && s.walk === 1, 'classic: Control crouches and W walks', s);
  check(await close() === 1 && !p.isClosed(), 'and closing the tab with it asks first'); s = p.isClosed() ? {} : await send([]); check(s.walk === 0, 'you stay: nothing goes on by itself', s.walk);
  check(await close() === 0 && p.isClosed(), 'with Control up the tab just closes');

  check(!errs.length, 'no script errors', errs.length ? errs : undefined);
  await browser.close(); console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('  FAIL ' + String(e).slice(0, 300)); process.exit(1); });
