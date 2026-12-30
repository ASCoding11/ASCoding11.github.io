/* HUD check: node tests/hud-check.js [extra query, e.g. only=hud,stream,player]   (exit 1 on any failure)
   Serve the repo root first: python3 -m http.server 8816. BASE overrides the address; SHOTS=dir saves screenshots.
   Drives the HUD with fake state set from here (never inside game files). */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8816', SHOTS = process.env.SHOTS || '/tmp/hud-agent/shots';
const ONLY = process.argv[2] || 'only=hud';
const fs = require('fs'); fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0; const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };

async function open(b, opts, q) {
  const ctx = await b.newContext(opts); const p = await ctx.newPage(); const errs = [];
  p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|404|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('slickwater:preview', '1'); } catch (e) {} });
  await p.goto(BASE + '/e63334287a3deaa3/slickwater/?test&manual&' + (q || ONLY));
  await p.waitForFunction('window.__ready', null, { timeout: 60000 });
  await p.evaluate(() => __sw.step(1));
  return { p, ctx, errs };
}
const shot = async (p, n) => { await p.waitForTimeout(400); return p.screenshot({ path: SHOTS + '/' + n + '.png' }); };
const vis = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }, sel);

// fake game state, set from the test only
const FAKE = {
  foot: () => { const SW = window.SW; SW.player = { pos: { x: SW.city.start.x, y: 0, z: SW.city.start.z }, yaw: 0.6, camYaw: 0.4, mode: 'foot', vehicle: null, health: 100, cash: 250 }; },
  drive: () => { const SW = window.SW; const P = SW.player; P.mode = 'car'; P.vehicle = { type: 'pickup', spec: { name: 'Pickup' }, speed: 27.5, yaw: 0.5, pos: P.pos, driver: 'player' }; P.health = 62; },
  busy: () => {
    const SW = window.SW, P = SW.player, pl = SW.city.places;
    SW.heat = { level: 2, state: 'search', zone: { x: P.pos.x + 30, z: P.pos.z + 20, r: 140 }, timer: 4, bust: 0.5, seen: false,
      units: [{ pos: { x: P.pos.x + 40, z: P.pos.z + 30 }, yaw: 2, sees: true }, { pos: { x: P.pos.x - 50, z: P.pos.z }, yaw: 0 }] };
    SW.mission = { active: { id: 'first', title: 'Ice for the Diner' }, objective: { text: 'Take the van to The Brine Diner before the ice melts', x: pl.diner.x, z: pl.diner.z, r: 6 }, list: [] };
    SW.hud.prompt('Press E to get out'); SW.hud.toast('You lost them'); SW.hud.toast('Spotted by the Harbor Patrol');
    SW.hud.banner('Ice for the Diner', 'Job from Marta'); SW.hud.say('Marta', 'Ice first, questions later. The cooler in the back is already sweating.');
  }
};

async function layoutCheck(p, label, minFont) {
  await p.waitForTimeout(400);
  const r = await p.evaluate((minFont) => {
    const W = innerWidth, H = innerHeight, out = { boxes: [], overlaps: [], outside: [], small: [], font: [] };
    const els = Array.prototype.slice.call(document.querySelectorAll('#hud [data-box], #touch [data-box]'));
    const live = els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && e.closest('.sw-hud,.sw-tc') && getComputedStyle(e.closest('.sw-hud,.sw-tc')).visibility !== 'hidden'; });
    const bx = live.map((e) => { const r = e.getBoundingClientRect(); return { n: e.getAttribute('data-box'), x0: r.left, y0: r.top, x1: r.right, y1: r.bottom, w: r.width, h: r.height }; });
    out.boxes = bx.map((b) => b.n);
    for (let i = 0; i < bx.length; i++) {
      const a = bx[i]; if (a.x0 < -0.5 || a.y0 < -0.5 || a.x1 > W + 0.5 || a.y1 > H + 0.5) out.outside.push(a.n);
      if (a.n.indexOf('btn-') === 0 && (a.w < 48 || a.h < 48)) out.small.push(a.n + ' ' + a.w + 'x' + a.h);
      for (let j = i + 1; j < bx.length; j++) { const b = bx[j]; if (a.x0 < b.x1 - 0.5 && b.x0 < a.x1 - 0.5 && a.y0 < b.y1 - 0.5 && b.y0 < a.y1 - 0.5) out.overlaps.push(a.n + ' x ' + b.n); }
    }
    // every visible text node in the HUD at least minFont px
    const walk = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT);
    let t; while ((t = walk.nextNode())) {
      if (!t.nodeValue.trim()) continue; const e = t.parentElement; const r = e.getBoundingClientRect();
      if (!r.width || getComputedStyle(e).visibility === 'hidden' || !e.closest('.sw-hud,.sw-tc,.sw-screens')) continue;
      if (e.closest('[hidden]') || e.offsetParent === null && getComputedStyle(e).position !== 'fixed') continue;
      const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < minFont) out.font.push(t.nodeValue.trim().slice(0, 20) + ' ' + fs);
    }
    return out;
  }, minFont);
  ok(!r.overlaps.length, label + ': no HUD overlaps [' + r.boxes.join(', ') + ']' + (r.overlaps.length ? ' -> ' + r.overlaps.join('; ') : ''));
  ok(!r.outside.length, label + ': all inside viewport' + (r.outside.length ? ' -> ' + r.outside.join(', ') : ''));
  ok(!r.small.length, label + ': touch targets >= 48 px' + (r.small.length ? ' -> ' + r.small.join(', ') : ''));
  ok(!r.font.length, label + ': text >= ' + minFont + ' px' + (r.font.length ? ' -> ' + r.font.slice(0, 6).join('; ') : ''));
}

async function fullHud(p, name, minFont) {
  await p.evaluate(FAKE.foot); await p.evaluate(() => { __sw.start(); __sw.step(2); });
  await p.evaluate(FAKE.drive); await p.evaluate(FAKE.busy); await p.evaluate(() => __sw.step(8));
  await layoutCheck(p, name + ' driving + everything on', minFont);
  await shot(p, name + '-hud-drive');
  await p.evaluate(() => { const SW = window.SW; SW.player.mode = 'foot'; SW.player.vehicle = null; SW.heat.state = 'pursuit'; SW.heat.level = 3; SW.heat.bust = 0; SW.hud.prompt('Press E to drive'); __sw.step(8); });
  await layoutCheck(p, name + ' on foot', minFont);
  await shot(p, name + '-hud-foot');
}

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  // ---------------------------------------------------------------- desktop 1366x768: screens and behaviour
  {
    const { p, ctx, errs } = await open(b, { viewport: { width: 1366, height: 768 } });
    // contrast of the HUD's text pairs (plate drawn over pure white, the worst case)
    const con = await p.evaluate(() => { const P = SW.PAL, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
      const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const m = /rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(P.plate.replace(/\s/g, '')), al = +m[4], plate = [1, 2, 3].map((i) => +m[i] * al + 255 * (1 - al));
      const paper2 = rgb(P.paper).map((v, i) => v * 0.86 + plate[i] * 0.14);
      return { paperOnPlate: ratio(rgb(P.paper), plate), paper86OnPlate: ratio(paper2, plate), inkOnAccent: ratio(rgb(P.ink), rgb(P.accent)), inkOnDanger: ratio(rgb(P.ink), rgb(P.danger)), inkOnOk: ratio(rgb(P.ink), rgb(P.ok)) }; });
    for (const k in con) ok(con[k] >= 4.5, 'contrast ' + k + ' ' + con[k].toFixed(2) + ':1');
    ok(await p.evaluate(() => SW.state === 'title'), 'boots to title');
    ok(await vis(p, '.scr-title'), 'title screen shown');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-act') === 'play'), 'Play has focus on title');
    ok(await p.evaluate(() => /Preview build/.test(document.querySelector('.scr-title').textContent)), 'Preview build tag');
    await shot(p, 'title-1366');
    // how to play and settings from title, Esc closes
    await p.click('.scr-title [data-act=howto]'); ok(await vis(p, '.scr-howto'), 'how to play opens'); await shot(p, 'howto-1366');
    await p.keyboard.press('Escape'); ok(await vis(p, '.scr-title') && !(await vis(p, '.scr-howto')), 'Esc closes how to play');
    await p.click('.scr-title [data-act=settings]'); ok(await vis(p, '.scr-settings'), 'settings opens');
    await p.click('.seg-b[data-v=low]'); ok(await p.evaluate(() => SW.settings.quality === 'low' && JSON.parse(localStorage.getItem('slickwater:save')).settings.quality === 'low'), 'quality saved');
    ok(await vis(p, '.set-note'), 'reload note shows after quality change');
    await p.click('.tog[data-set=invertY]'); ok(await p.evaluate(() => SW.settings.invertY === true), 'invert Y toggles');
    await p.$eval('input[data-set=sens]', (e) => { e.value = 1.6; e.dispatchEvent(new Event('input', { bubbles: true })); });
    ok(await p.evaluate(() => SW.settings.sens === 1.6), 'sensitivity saved');
    await shot(p, 'settings-1366');
    await p.click('.seg-b[data-v=auto]'); await p.click('.tog[data-set=invertY]');
    await p.click('.scr-settings [data-act=back]'); ok(await vis(p, '.scr-title'), 'settings Done returns to title');
    // Play
    await p.evaluate(FAKE.foot);
    await p.click('.scr-title [data-act=play]'); await p.evaluate(() => __sw.step(2));
    ok(await p.evaluate(() => SW.state === 'play'), 'Play -> state play');
    ok(!(await vis(p, '.scr-title')), 'title hidden in play');
    ok(await vis(p, '.sw-cash'), 'cash shows in play');
    // minimap draws and changes when the player moves
    const hash = () => p.evaluate(() => { const c = document.querySelector('.mini-c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0, set = {}; for (let i = 0; i < d.length; i += 16) { h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) | 0; set[d[i] + ',' + d[i + 1] + ',' + d[i + 2]] = 1; } return { h, colours: Object.keys(set).length, w: c.width }; });
    const h1 = await hash(); ok(h1.w > 0 && h1.colours > 4, 'minimap non-blank (' + h1.colours + ' colours, ' + h1.w + ' px)');
    await p.evaluate(() => { SW.player.pos.x += 60; SW.player.pos.z += 25; __sw.step(8); });
    const h2 = await hash(); ok(h2.h !== h1.h, 'minimap changes when the player moves');
    // heat level 0 and every level that is built: one flag each, and no empty flags for levels that do not exist
    const built = await p.evaluate(() => SW.TUNING.heat.built); ok(await p.evaluate((n) => document.querySelectorAll('.sw-heat .chev').length === n, built), built + ' heat flags for ' + built + ' levels');
    for (let l = 0; l <= built; l++) {
      const r = await p.evaluate((l) => { SW.heat = { level: l, state: 'pursuit', zone: { x: 0, z: 0, r: 0 }, timer: 0, bust: 0, units: [] }; __sw.step(1);
        const h = document.querySelector('.sw-heat'); return { shown: !h.hidden, on: h.querySelectorAll('.chev.on').length }; }, l);
      ok(l === 0 ? !r.shown : (r.shown && r.on === l), 'heat level ' + l + ': ' + (r.shown ? r.on + ' chevrons filled' : 'hidden'));
    }
    await p.evaluate(() => { SW.heat.level = 2; SW.heat.state = 'search'; SW.heat.timer = 3; __sw.step(1); });
    ok(await vis(p, '.heat-bar'), 'search shows the timer bar');
    ok(!(await vis(p, '.sw-caught')), 'no CAUGHT bar at bust 0');
    await p.evaluate(() => { SW.heat.bust = 0.4; __sw.step(1); }); ok(await vis(p, '.sw-caught'), 'CAUGHT bar at bust 0.4');
    await p.evaluate(() => { SW.heat.bust = 0; SW.heat.level = 0; SW.emit('heat:lost'); __sw.step(1); });
    ok(await p.evaluate(() => /You lost them/.test(document.querySelector('.sw-toasts').textContent)), 'heat:lost toast');
    // prompt, toast, banner, say render and clear
    await p.evaluate(() => { SW.hud.prompt('Press E to drive'); __sw.step(1); }); ok(await vis(p, '.sw-prompt'), 'prompt shows');
    await p.evaluate(() => { SW.hud.prompt(null); __sw.step(1); }); ok(!(await vis(p, '.sw-prompt')), 'prompt(null) hides');
    await p.evaluate(() => { for (let i = 0; i < 5; i++) SW.hud.toast('Toast ' + i, 0.3); __sw.step(1); });
    ok(await p.evaluate(() => document.querySelectorAll('.sw-toast').length <= 3), 'at most 3 toasts');
    await p.evaluate(() => __sw.step(50)); ok(await p.evaluate(() => document.querySelectorAll('.sw-toast').length === 0), 'toasts clear');
    await p.evaluate(() => { SW.hud.banner('Ice for the Diner', 'Job from Marta', 0.4); __sw.step(1); }); ok(await vis(p, '.sw-banner'), 'banner shows');
    await p.evaluate(() => __sw.step(40)); ok(!(await vis(p, '.sw-banner')), 'banner clears');
    await p.evaluate(() => { SW.hud.say('Marta', 'Ice first.'); SW.hud.say('Marta', 'Second line.'); __sw.step(1); });
    ok(await p.evaluate(() => /Ice first/.test(document.querySelector('.sw-subs').textContent)), 'say shows the first line');
    await p.evaluate(() => __sw.step(150)); ok(await p.evaluate(() => /Second line/.test(document.querySelector('.sw-subs').textContent)), 'say queues the next line');
    await p.evaluate(() => __sw.step(160)); ok(!(await vis(p, '.sw-subs')), 'subtitles clear');
    // cash event
    await p.evaluate(() => { SW.player.cash = 750; SW.emit('cash', 500, 750); __sw.step(90); });
    ok(await p.evaluate(() => document.querySelector('.cash-n').textContent === '$750'), 'cash counts up to $750');
    // big map: M opens, Esc closes without pausing
    await p.keyboard.press('KeyM'); await p.evaluate(() => __sw.step(1)); ok(await vis(p, '.sw-bigmap'), 'M opens the big map');
    await shot(p, 'bigmap-1366');
    await p.keyboard.press('Escape'); await p.evaluate(() => __sw.step(1));
    ok(!(await vis(p, '.sw-bigmap')) && (await p.evaluate(() => SW.state === 'play')), 'Esc closes the map and does not pause');
    // mission events
    await p.evaluate(() => { SW.emit('mission:start', { id: 'x', title: 'Ice for the Diner', giver: 'Marta' }); __sw.step(1); });
    ok(await p.evaluate(() => /Ice for the Diner/.test(document.querySelector('.sw-banner').textContent)), 'mission:start banner');
    await p.evaluate(() => { SW.emit('mission:done', { id: 'x', title: 'Ice for the Diner', reward: 400 }); __sw.step(1); });
    ok(await vis(p, '.scr-result'), 'mission result card'); await shot(p, 'result-1366');
    await p.click('.scr-result [data-act=closeresult]'); ok(!(await vis(p, '.scr-result')), 'result card closes');
    // pause / resume
    await p.evaluate(() => { SW.game.pause(); __sw.step(1); });
    ok(await vis(p, '.scr-pause'), 'pause screen'); ok(await p.evaluate(() => document.activeElement.getAttribute('data-act') === 'resume'), 'Resume has focus');
    await shot(p, 'pause-1366');
    await p.click('.scr-pause [data-act=howto]'); await p.keyboard.press('Escape');
    ok(await vis(p, '.scr-pause') && (await p.evaluate(() => SW.state === 'pause')), 'Esc from how-to returns to pause');
    await p.click('.scr-pause [data-act=resume]'); ok(await p.evaluate(() => SW.state === 'play'), 'Resume -> play');
    // caught and down: Continue calls respawn
    await p.evaluate(() => { window.__resp = 0; const o = SW.game.respawn; SW.game.respawn = () => { window.__resp++; o(); }; });
    await p.evaluate(() => { SW.game.end('caught'); __sw.step(1); }); ok(await vis(p, '.scr-caught'), 'caught screen');
    await shot(p, 'caught-1366');
    await p.click('.scr-caught [data-act=respawn]'); ok(await p.evaluate(() => window.__resp === 1 && SW.state === 'play'), 'caught Continue -> respawn');
    await p.evaluate(() => { SW.game.end('down'); __sw.step(1); }); ok(await vis(p, '.scr-down'), 'down screen');
    await shot(p, 'down-1366');
    await p.keyboard.press('Enter'); await p.evaluate(() => __sw.step(1));
    ok(await p.evaluate(() => window.__resp === 2 && SW.state === 'play'), 'down Continue (keyboard) -> respawn');
    // quit
    await p.evaluate(() => { SW.game.pause(); }); await p.click('.scr-pause [data-act=quit]'); ok(await p.evaluate(() => SW.state === 'title') && (await vis(p, '.scr-title')), 'Quit -> title');
    await fullHud(p, 'd1366', 16);
    ok(!errs.length, 'no console errors (1366) ' + errs.join(' | '));
    await ctx.close();
  }
  // ---------------------------------------------------------------- desktop 1920x1080
  {
    const { p, ctx, errs } = await open(b, { viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
    await shot(p, 'title-1920');
    await fullHud(p, 'd1920', 16);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.chev.on')).animationName === 'none' && getComputedStyle(document.querySelector('.sw-flash')).display === 'none'), 'reduced motion: no pulse, no flash');
    await p.keyboard.press('KeyM'); await p.evaluate(() => __sw.step(1)); await shot(p, 'bigmap-1920');
    ok(!errs.length, 'no console errors (1920) ' + errs.join(' | '));
    await ctx.close();
  }
  // ---------------------------------------------------------------- phone landscape, touch
  {
    const { p, ctx, errs } = await open(b, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    ok(await p.evaluate(() => SW.touch), 'touch detected');
    await shot(p, 'title-phone');
    await p.click('.scr-title [data-act=howto]'); await shot(p, 'howto-phone'); await p.click('.scr-howto [data-act=back]');
    await p.click('.scr-title [data-act=settings]'); await shot(p, 'settings-phone'); await p.click('.scr-settings [data-act=back]');
    await fullHud(p, 'phone', 14);
    ok(await p.evaluate(() => !document.querySelector('.t-foot').hidden && document.querySelector('.t-car').hidden), 'on-foot touch buttons');
    // touch stick drives moveX/moveZ
    const box = await p.evaluate(() => { const r = document.querySelector('.stick').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const cdp = await ctx.newCDPSession(p);
    const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await tp('touchStart', box.x, box.y); await tp('touchMove', box.x, box.y - 40); await tp('touchMove', box.x + 5, box.y - 60);
    const ax = await p.evaluate(() => [SW.input.axis('moveX'), SW.input.axis('moveZ')]);
    ok(ax[1] > 0.5, 'stick up -> moveZ ' + ax[1].toFixed(2));
    await shot(p, 'phone-stick');
    await tp('touchEnd'); ok(await p.evaluate(() => SW.input.axis('moveZ') === 0), 'stick release -> 0');
    await p.evaluate(() => { const SW = window.SW; SW.player.mode = 'car'; SW.player.vehicle = { type: 'sedan', speed: 14, yaw: 0, pos: SW.player.pos }; __sw.step(2); });
    ok(await p.evaluate(() => document.querySelector('.t-foot').hidden && !document.querySelector('.t-car').hidden), 'driving touch buttons');
    await layoutCheck(p, 'phone car buttons', 14);
    const g = await p.evaluate(() => { const r = document.querySelector('.b-gas').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: g.x, y: g.y, id: 2 }] });
    ok(await p.evaluate(() => SW.input.axis('moveZ') === 1), 'GAS -> moveZ 1');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    ok(await p.evaluate(() => SW.input.axis('moveZ') === 0), 'GAS release -> 0');
    const hb = await p.evaluate(() => { const r = document.querySelector('.b-horn').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: hb.x, y: hb.y, id: 3 }] }); const hon = await p.evaluate(() => !!SW.input.held('horn'));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    ok(hon && !(await p.evaluate(() => !!SW.input.held('horn'))) && hb.w >= 44 && hb.h >= 44, 'HORN button sounds while held (' + Math.round(hb.w) + ' x ' + Math.round(hb.h) + ')');
    await p.evaluate(() => { SW.hud.prompt('Press Exit to get out'); __sw.step(1); });
    await shot(p, 'phone-hud-car');
    for (const [w, h] of [[667, 375], [640, 360]]) { await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => __sw.step(1)); await layoutCheck(p, 'phone car buttons ' + w + 'x' + h, 14); await shot(p, 'phone-car-' + w); }
    await p.setViewportSize({ width: 844, height: 390 }); await p.evaluate(() => __sw.step(1));
    await p.click('.b-pause'); ok(await p.evaluate(() => SW.state === 'pause'), 'PAUSE button pauses'); await shot(p, 'pause-phone');
    await p.click('.scr-pause [data-act=resume]');
    await p.click('.b-map'); await p.evaluate(() => __sw.step(1)); ok(await vis(p, '.sw-bigmap'), 'MAP button opens the map'); await shot(p, 'bigmap-phone');
    await p.click('.sw-bigmap'); ok(!(await vis(p, '.sw-bigmap')), 'tap closes the map');
    // the same with a finger: the lift that ends the opening tap must not close it
    const mb = await p.evaluate(() => { const r = document.querySelector('.b-map').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    for (const hold of [0, 150, 600]) {
      const tap = async (x, y, ms) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await p.waitForTimeout(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(700); };
      await tap(mb.x, mb.y, hold); const open = await vis(p, '.sw-bigmap'); await tap(422, 200, 40); ok(open && !(await vis(p, '.sw-bigmap')), 'a finger on MAP for ' + hold + ' ms opens it, the next tap closes it');
    }
    // a job started while the last one's card is up
    const left = await p.evaluate(() => { SW.emit('mission:fail', { id: 'x', title: 'Last one' }, 'Gone'); __sw.step(1); SW.hud.toast('old news', 9); const was = SW.hud.screen(); SW.emit('mission:start', { id: 'y', title: 'Next one' }); __sw.step(1); return [was, SW.hud.screen(), document.querySelectorAll('.sw-toast').length, document.querySelector('.sw-banner').textContent]; });
    ok(left[0] === 'result' && left[1] === null && left[2] === 0 && /Next one/i.test(left[3]), 'a new job clears the last one\'s card and notes ' + JSON.stringify(left));
    await p.evaluate(() => { SW.game.end('caught'); __sw.step(1); }); await shot(p, 'caught-phone');
    ok(!errs.length, 'no console errors (phone) ' + errs.join(' | '));
    // portrait: rotate card
    await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => __sw.step(1));
    ok(await vis(p, '.sw-rotate'), 'portrait phone shows the rotate card'); ok(await p.evaluate(() => { const a = document.querySelector('.sw-rotate a[href="/e63334287a3deaa3/"]'), r = a && a.getBoundingClientRect(); return !!a && a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }), 'with a way back to the Back Room'); await shot(p, 'phone-portrait');
    await ctx.close();
  }
  // ---------------------------------------------------------------- narrow portrait window without touch
  {
    const { p, ctx, errs } = await open(b, { viewport: { width: 390, height: 844 } });
    await shot(p, 'title-390');
    await fullHud(p, 'n390', 14);
    ok(!errs.length, 'no console errors (390) ' + errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'all passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
