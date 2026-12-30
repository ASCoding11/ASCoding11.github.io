#!/usr/bin/env node
/* Crosswind: can a person do it? Easy, the trainer, real browser events only (no CW.test.input, no menu calls):
     keyboard: Tab/Enter through the menus, W S arrows A D Space to fly. No mouse.
     touch:    taps on the menus, the on-screen stick, power lever and brake, at 844x390. No keys, no mouse.
   Each: title -> Fly now -> take off and climb past 300 m above the field; then Flight school -> Landing (it starts on final) -> land, stop,
   read the report -> back to the title. The clock is the test's (CW.test.freeze + step), so it does not depend on this machine's frame rate;
   the keys and fingers still go through the page's own listeners.     node hands.js [keyboard|touch]   (through slot.sh) */
const { open, check, done } = require('./lib.js');
const DEG = Math.PI / 180, KT = 0.514444, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const tick = (page, s) => page.evaluate(s => { CW.test.step(s); const m = CW.test.sim, c = m.craft; if (!c) return { state: CW.state(), screen: CW.menus.cur }; const o = c.out, g = CW.nav.approach(c.pos, m.tuned, {}), ph = CW.flights.phase();
  return { state: CW.state(), screen: CW.menus.cur, t: m.t, ias: o.ias, vs: o.vs, agl: o.agl, pitch: o.pitch, bank: o.bank, hdg: o.hdg, track: o.track, gs: o.gs, ground: o.onGround, thr: c.controls.throttle, flaps: c.controls.flaps, park: c.controls.parkBrake,
    rwy: m.tuned.hdg, gsA: m.tuned.gs, across: g.across, high: g.high, toThr: g.toThr, crashed: m.dead ? m.dead.why : null, phase: ph ? ph.id : null, assist: c.assist, craft: c.id, result: m.result && CW.state() === 'report' ? { passed: m.result.passed, grade: m.result.grade, score: m.result.score, why: m.result.why } : null }; }, s);
const want = s => { // what the pilot wants this tenth of a second: { up, bank, power, brake, left } as -1, 0, 1 or values
  return s; };

// ---- keyboard
async function keyboard() {
  const { browser, page } = await open(); const kb = page.keyboard, held = new Set();
  const hold = async keys => { for (const k of [...held]) if (!keys.includes(k)) { await kb.up(k); held.delete(k); } for (const k of keys) if (!held.has(k)) { await kb.down(k); held.add(k); } };
  const focusOn = async k => { for (let i = 0; i < 80; i++) { if (await page.evaluate(k => { const a = document.activeElement; return !!a && a.dataset && a.dataset.k === k && !!a.closest('#screens'); }, k)) return true; await kb.press('Tab'); } return false; };
  const go = async k => { const ok = await focusOn(k); if (ok) { const vis = await page.evaluate(() => { const a = document.activeElement, o = getComputedStyle(a); return o.outlineStyle !== 'none' && parseFloat(o.outlineWidth) >= 2; }); check(vis, 'keyboard: focus ring shows on [' + k + ']'); await kb.press('Enter'); } return ok; };
  await page.evaluate(() => CW.test.freeze(true));
  check(await go('fly'), 'keyboard: Tab reaches Fly now and Enter starts it'); await page.waitForFunction(() => CW.state() === 'play', null, { timeout: 60000 });
  let s = await tick(page, 0.1); check(s.craft === 'primer' && s.assist === 'easy' && s.ground, 'keyboard: Fly now is the trainer on Easy on the ground', s.craft + ' ' + s.assist);
  let lift = null; const h0 = s.rwy;
  for (let i = 0; i < 1500 && s.state === 'play' && s.agl < 300; i++) { const k = []; if (s.park && i % 20 === 0) { await kb.press('KeyB'); } if (s.thr < 0.99) k.push('KeyW');
    if (s.ground) { const e = wrap(h0 - s.hdg); if (e > 0.012) k.push('KeyD'); else if (e < -0.012) k.push('KeyA'); if (s.ias > 55 * KT) k.push('ArrowDown'); }
    else { if (lift == null) lift = s.t; if (s.pitch < 6 * DEG) k.push('ArrowDown'); else if (s.pitch > 11 * DEG) k.push('ArrowUp'); if (s.bank > 4 * DEG) k.push('ArrowLeft'); else if (s.bank < -4 * DEG) k.push('ArrowRight'); }
    await hold(k); s = await tick(page, 0.1); }
  await hold([]); check(s.agl >= 300 && !s.crashed, 'keyboard: takes off and climbs past 300 m', 'agl ' + Math.round(s.agl) + ' crashed ' + s.crashed + ' t ' + Math.round(s.t) + 's'); check(lift != null && lift < 60, 'keyboard: wheels off within 60 s of Fly now', lift == null ? 'never' : Math.round(lift) + ' s');
  // pause with Esc, leave with the keys
  await kb.press('Escape'); s = await tick(page, 0); check(s.state === 'paused', 'keyboard: Esc pauses', s.state); check(await go('leave'), 'keyboard: Leave reached from the pause menu'); await page.waitForFunction(() => CW.state() === 'menu', null, { timeout: 30000 }).catch(() => 0);
  let cur = await page.evaluate(() => CW.menus.cur); if (cur !== 'title') { await kb.press('Escape'); cur = await page.evaluate(() => CW.menus.cur); } check(cur === 'title', 'keyboard: back at the title after Leave', cur);
  // the landing lesson
  check(await go('school'), 'keyboard: Flight school opens'); check(await go('landing'), 'keyboard: the Landing lesson opens'); check(await go('fly'), 'keyboard: the briefing starts the flight'); await page.waitForFunction(() => CW.state() === 'play', null, { timeout: 60000 });
  s = await tick(page, 0.1); let down = false;
  for (let i = 0; i < 3000 && s.state === 'play'; i++) { const k = [];
    if (s.ground && (down || s.t > 5)) { down = true; k.push('Space', 'KeyS'); const e = wrap(s.rwy - clamp(s.across * 0.03, -0.2, 0.2) - s.hdg); if (e > 0.012) k.push('KeyD'); else if (e < -0.012) k.push('KeyA'); }
    else { const hT = s.rwy - clamp(Math.atan(s.across / Math.max(150, Math.min(900, s.toThr * 0.35 + 150))), -0.5, 0.5), bT = clamp(1.3 * wrap(hT - s.track), -20 * DEG, 20 * DEG);
      if (s.bank < bT - 3 * DEG) k.push('ArrowRight'); else if (s.bank > bT + 3 * DEG) k.push('ArrowLeft');
      const flare = s.agl < 4, vsT = flare ? (s.agl > 1.2 ? -0.9 : -0.35) : clamp(-s.gs * Math.sin(s.gsA) - 0.3 * s.high, -5, 1.5);
      if (s.vs < vsT - 0.35) k.push('ArrowDown'); else if (s.vs > vsT + 0.35) k.push('ArrowUp');
      if (flare) k.push('KeyS'); else if (s.ias < 62 * KT) k.push('KeyW'); else if (s.ias > 68 * KT) k.push('KeyS'); }
    await hold(k); s = await tick(page, 0.1); }
  await hold([]); check(!!s.result && s.result.passed === true, 'keyboard: lands, stops and passes the Landing lesson', JSON.stringify(s.result) + ' crashed ' + s.crashed + ' phase ' + s.phase + ' t ' + Math.round(s.t || 0));
  check(s.screen === 'report', 'keyboard: the landing report shows', s.screen);
  const ok = await go('continue') || await go('leave'); for (let i = 0; i < 4 && await page.evaluate(() => CW.menus.cur) !== 'title'; i++) await kb.press('Escape');
  check(ok && await page.evaluate(() => CW.menus.cur === 'title' && CW.state() === 'menu'), 'keyboard: from the report back to the title', await page.evaluate(() => CW.menus.cur + ' ' + CW.state()));
  check(page.bad.length === 0, 'keyboard: clean console', page.bad.slice(0, 3).join(' | ')); await browser.close();
}

// ---- touch
async function touch() {
  const { browser, ctx, page } = await open({ context: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } }); const cdp = await ctx.newCDPSession(page), pts = new Map();
  const send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...pts.entries()].map(([id, p]) => ({ id, x: Math.round(p.x), y: Math.round(p.y) })) });
  const put = async (id, x, y) => { const had = pts.has(id); pts.set(id, { x, y }); await send(had ? 'touchMove' : 'touchStart'); }, lift = async id => { if (!pts.has(id)) return; pts.delete(id); await send(pts.size ? 'touchMove' : 'touchEnd'); if (pts.size) { /* the lifted finger ends; the others stay */ } };
  // lifting one finger of two: CDP wants a touchEnd that lists the fingers still down
  const liftOne = async id => { if (!pts.has(id)) return; pts.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [...pts.entries()].map(([i, p]) => ({ id: i, x: Math.round(p.x), y: Math.round(p.y) })) }); };
  const rect = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e || !e.offsetParent) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2, on: r.top >= 0 && r.bottom <= innerHeight }; }, sel);
  const tap = async sel => { let r = await rect(sel); for (let i = 0; r && !r.on && i < 8; i++) { await put(9, 220, 300); for (let y = 300; y >= 120; y -= 30) await put(9, 220, y); await liftOne(9); await page.waitForTimeout(250); r = await rect(sel); }   // a real swipe up the list
    if (!r || !r.on) return false; await put(9, r.cx, r.cy); await liftOne(9); await page.waitForTimeout(120); return true; };
  await page.evaluate(() => CW.test.freeze(true));
  check(await page.evaluate(() => CW.isTouch), 'touch: the page knows it is a touch screen');
  check(await tap('#screens [data-k=fly]'), 'touch: Fly now can be tapped'); await page.waitForFunction(() => CW.state() === 'play', null, { timeout: 60000 }); await page.waitForTimeout(300);
  let s = await tick(page, 0.1); const zone = await rect('#touch .tc-zone'), thr = await rect('#touch .tc-thr'), brake = await rect('#touch .tc-brake');
  check(!!zone && !!thr && !!brake, 'touch: stick, power lever and brake are on the screen'); if (!zone || !thr || !brake) { await browser.close(); return; }
  const stick = (x, y) => put(1, zone.cx + clamp(x, -1, 1) * 56, zone.cy + clamp(y, -1, 1) * 56), power = v => put(2, thr.cx, thr.y + thr.h - 12 - clamp(v, 0, 1) * (thr.h - 46));
  if (s.park) { await put(3, brake.cx, brake.cy); await liftOne(3); }
  await put(1, zone.cx, zone.cy); await power(0); for (let v = 0.2; v <= 1.001; v += 0.2) await power(v); await liftOne(2);
  let lifted = null; const h0 = s.rwy; let pi = 0;
  for (let i = 0; i < 1500 && s.state === 'play' && s.agl < 300; i++) {
    if (s.ground) await stick(clamp(4 * wrap(h0 - s.hdg), -0.6, 0.6), s.ias > 55 * KT ? 0.7 : 0);
    else { if (lifted == null) lifted = s.t; await stick(clamp(2.2 * (0 - s.bank), -1, 1), clamp(4 * (8 * DEG - s.pitch), -1, 1)); }
    s = await tick(page, 0.1); }
  await liftOne(1); check(s.agl >= 300 && !s.crashed, 'touch: takes off and climbs past 300 m', 'agl ' + Math.round(s.agl) + ' thr ' + (s.thr || 0).toFixed(2) + ' crashed ' + s.crashed + ' t ' + Math.round(s.t)); check(lifted != null && lifted < 60, 'touch: wheels off within 60 s of Fly now', lifted == null ? 'never' : Math.round(lifted) + ' s');
  check(await tap('#hud .tpause'), 'touch: the pause button can be tapped'); s = await tick(page, 0); check(s.state === 'paused', 'touch: it pauses', s.state);
  check(await tap('#screens [data-k=leave]'), 'touch: Leave can be tapped'); await page.waitForFunction(() => CW.state() === 'menu', null, { timeout: 30000 }).catch(() => 0);
  if (await page.evaluate(() => CW.menus.cur) !== 'title') await tap('#screens [data-k=back]'); check(await page.evaluate(() => CW.menus.cur === 'title'), 'touch: back at the title');
  check(await tap('#screens [data-k=school]'), 'touch: Flight school opens'); check(await tap('#screens [data-k=landing]'), 'touch: the Landing lesson is reached by swiping the list'); check(await tap('#screens [data-k=fly]'), 'touch: the briefing starts the flight');
  await page.waitForFunction(() => CW.state() === 'play', null, { timeout: 60000 }); await page.waitForTimeout(300); s = await tick(page, 0.1);
  let p = s.thr, down = false, lastIas = s.ias; await put(1, zone.cx, zone.cy); await power(p);
  for (let i = 0; i < 3000 && s.state === 'play'; i++) {
    if (s.ground && (down || s.t > 5)) { if (!down) { down = true; await liftOne(2); await put(3, brake.cx, brake.cy); } await stick(clamp(4 * wrap(s.rwy - clamp(s.across * 0.03, -0.2, 0.2) - s.hdg), -0.6, 0.6), 0); }
    else { const hT = s.rwy - clamp(Math.atan(s.across / Math.max(150, Math.min(900, s.toThr * 0.35 + 150))), -0.5, 0.5), bT = clamp(1.3 * wrap(hT - s.track), -20 * DEG, 20 * DEG), flare = s.agl < 4;
      const vsT = flare ? (s.agl > 1.2 ? -0.9 : -0.35) : clamp(-s.gs * Math.sin(s.gsA) - 0.3 * s.high, -5, 1.5); pi = clamp(pi + (vsT - s.vs) * 0.01, -0.4, 0.4);
      await stick(clamp(2.2 * (bT - s.bank), -1, 1), clamp(0.22 * (vsT - s.vs) + pi, -1, 1));
      p = flare ? 0 : clamp(p + 0.1 * (0.035 * (65 * KT - s.ias) - 0.09 * (s.ias - lastIas) / 0.1), 0, 1); lastIas = s.ias; if (i % 3 === 0 || flare) await power(p); }
    s = await tick(page, 0.1); }
  for (const id of [...pts.keys()]) await liftOne(id);
  check(!!s.result && s.result.passed === true, 'touch: lands, stops and passes the Landing lesson', JSON.stringify(s.result) + ' crashed ' + s.crashed + ' phase ' + s.phase + ' t ' + Math.round(s.t || 0));
  check(s.screen === 'report', 'touch: the landing report shows', s.screen);
  const ok = await tap('#screens [data-k=continue]') || await tap('#screens [data-k=leave]'); await page.waitForTimeout(400); for (let i = 0; i < 3 && await page.evaluate(() => CW.menus.cur) !== 'title'; i++) { await tap('#screens [data-k=back]'); await page.waitForTimeout(300); }
  check(ok && await page.evaluate(() => CW.menus.cur === 'title' && CW.state() === 'menu'), 'touch: from the report back to the title', await page.evaluate(() => CW.menus.cur + ' ' + CW.state()));
  check(page.bad.length === 0, 'touch: clean console', page.bad.slice(0, 3).join(' | ')); await browser.close();
}
(async () => { const which = process.argv[2]; if (which !== 'touch') await keyboard(); if (which !== 'keyboard') await touch(); done('hands'); })();
