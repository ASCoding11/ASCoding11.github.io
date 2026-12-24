/*
 * Agent 00X: one press does one thing, however slow the machine. `node e63334287a3deaa3/blacktie/tests/press-check.js [part]`.
 * The simulation runs in steps of 1/60 s, so at 30 frames a second every frame runs two. A press must be seen by one of them only.
 *   seen    every action, at 60 down to 12 frames a second: one press is seen by exactly one step
 *   does    what comes of it: Sneak goes on, then off; the car is got into, then out of; the last weapon comes back
 *   touch   the same with a finger on the real buttons
 *   short   a press that starts and ends between two frames still counts, on keys, mouse and fingers; so does one that follows at once
 *   ctrl    sneaking on Ctrl doesn't set off the browser's own shortcuts, and leaving the page then asks first
 */
const { ok, page, run } = require('./lib'), RATES = [60, 45, 40, 30, 24, 20, 15, 12];
const DOES = () => {
  const t = __RP__, G = RP.G; t.start('free'); RP._noDraw = true; RP.AI.step = RP.AI.stepCivs = () => {}; G.player.hp = 1e9;
  window.once = (press, fps) => { const s = x => t.step(Math.max(1, Math.round(x * fps)), 1 / fps); press(true); s(0.1); press(false); s(0.35); };
  // twenty presses: how often it was not what it should be
  window.sneak = (press, fps) => { let bad = 0; for (let i = 0; i < 20; i++) { const was = G.player.stealth; once(press, fps); if (G.player.stealth === was) bad++; } return bad; };
  window.car = (press, fps) => {
    const P = G.player, v = RP.Vehicles.list.filter(v => !v.dead && !v.ty.water && !v.ai && !v.traffic)[0]; let bad = 0;
    for (let i = 0; i < 5; i++) { P.pos.set(v.pos.x + 2.4, v.pos.y, v.pos.z); P.vehicle = null; t.step(20); if (RP.Vehicles.near(P) !== v) return 'no car beside him';
      once(press, fps); t.step(90); if (P.vehicle !== v) { bad++; continue; } once(press, fps); t.step(90); if (P.vehicle) { bad++; RP.Vehicles.exit && RP.Vehicles.exit(P); } }
    return bad;
  };
};
run({
  async seen(b) {
    const p = await page(b), r = await p.evaluate(rates => {
      const t = __RP__, bad = []; t.start('free'); RP._noDraw = true; RP.AI.step = RP.AI.stepCivs = () => {}; RP.G.player.hp = 1e9; let act = '', seen = 0, steps = 0; const st = RP.Player.step;
      RP.Player.step = function () { steps++; if (RP.In.pressed(act)) seen++; return st.apply(this, arguments); };
      for (const fps of rates) for (act of ['stealth', 'enter', 'interact', 'prev', 'drop', 'jump', 'cover', 'throw', 'melee', 'reload', 'fire', 'sprint', 'aim']) for (let i = 0; i < 4; i++) {
        seen = 0; t.press(act, true); t.step(2 + i, 1 / fps); t.press(act, false); t.step(Math.ceil(0.3 * fps), 1 / fps); if (seen !== 1) bad.push(act + ' at ' + fps + ': ' + seen); }
      // a frame that runs no step (144 Hz) keeps the press for the next one
      for (let i = 0; i < 12; i++) { act = 'stealth'; seen = 0; t.press(act, true); t.step(1, 1 / 144); t.press(act, false); t.step(8, 1 / 144); if (seen !== 1) bad.push('144 Hz: ' + seen); }
      return { bad, steps }; }, RATES);
    ok(!r.bad.length, 'every press is seen by exactly one step', [r.bad.length, r.bad.slice(0, 12)]); ok(r.steps > 3000, 'and steps were run', r.steps);
  },
  async does(b) {
    const p = await page(b); await p.evaluate(DOES);
    for (const fps of RATES) {
      const r = await p.evaluate(fps => { const t = __RP__, P = RP.G.player, k = a => on => t.press(a, on), out = { sneak: sneak(k('stealth'), fps) }; if (P.stealth) once(k('stealth'), 60);
        let bad = 0; for (let i = 0; i < 6; i++) { const w = P.cur; once(k('prev'), fps); t.step(60); if (P.cur === w) bad++; } out.weapon = bad;
        out.car = car(k('enter'), fps); return out; }, fps);
      for (const k in r) ok(r[k] === 0, k + ' at ' + fps + ' frames a second', r[k]);
    }
  },
  async touch(b) {
    const p = await page(b, { touch: true, w: 844, h: 390 }); await p.evaluate(DOES);
    for (const fps of [60, 30, 20]) {
      const r = await p.evaluate(fps => {
        const finger = act => { const el = document.querySelector('#touch [data-act="' + act + '"]'); return on => { const q = el.getBoundingClientRect(), T = new Touch({ identifier: 7, target: el, clientX: q.x + q.width / 2, clientY: q.y + q.height / 2 });
          el.dispatchEvent(new TouchEvent(on ? 'touchstart' : 'touchend', { bubbles: true, cancelable: true, touches: on ? [T] : [], targetTouches: on ? [T] : [], changedTouches: [T] })); }; };
        return sneak(finger('stealth'), fps); }, fps);
      ok(r === 0, 'the Sneak button at ' + fps + ' frames a second', r);
    }
  },
  async short(b) {
    const p = await page(b, { touch: true, w: 844, h: 390 }), r = await p.evaluate(() => {
      const t = __RP__, bad = []; t.start('free'); RP._noDraw = true; RP.AI.step = RP.AI.stepCivs = () => {}; RP.G.player.hp = 1e9; let act = '', seen = 0; const st = RP.Player.step;
      RP.Player.step = function () { if (RP.In.pressed(act)) seen++; return st.apply(this, arguments); };
      const key = code => on => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true }));
      const mouse = button => on => (on ? RP.In.canvas : window).dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button, bubbles: true }));
      const finger = a => { const el = document.querySelector('#touch [data-act="' + a + '"]'); return on => { const T = new Touch({ identifier: 7, target: el, clientX: 700, clientY: 200 });
        el.dispatchEvent(new TouchEvent(on ? 'touchstart' : 'touchend', { bubbles: true, cancelable: true, touches: on ? [T] : [], targetTouches: on ? [T] : [], changedTouches: [T] })); }; };
      const all = [['reload', key('KeyR')], ['throw', key('KeyG')], ['cover', key('KeyQ')], ['melee', key('KeyT')], ['fire', mouse(0)], ['reload', finger('reload')], ['throw', finger('throw')], ['cover', finger('cover')], ['jump', finger('jump')], ['fire', finger('fire')]];
      let n = 0; for (const fps of [60, 20, 12]) for (const [a, press] of all) {
        act = a; seen = 0; n++; press(true); press(false); t.step(Math.ceil(fps / 2), 1 / fps); if (seen !== 1) bad.push(a + ' at ' + fps + ', down and up between frames: ' + seen);
        seen = 0; press(true); t.step(3, 1 / fps); press(false); press(true); t.step(3, 1 / fps); press(false); t.step(Math.ceil(fps / 2), 1 / fps); if (seen !== 2) bad.push(a + ' at ' + fps + ', up and down again between frames: ' + seen); }
      return { bad, n }; });
    ok(r.n === 30 && !r.bad.length, 'a press shorter than a frame is a press', [r.n, r.bad.slice(0, 12)]);
  },
  async ctrl(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = __RP__, key = (type, code, ctrl) => { const e = new KeyboardEvent(type, { code, ctrlKey: ctrl, bubbles: true, cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; };
      const leave = () => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; }; t.start('villa'); RP._noDraw = true; t.step(5); const o = {};
      o.plain = leave(); key('keydown', 'KeyC', false); o.c = leave(); key('keyup', 'KeyC', false); key('keydown', 'ControlLeft', true);
      o.keys = ['KeyS', 'KeyD', 'KeyF', 'KeyR'].map(k => { const s = key('keydown', k, true); key('keyup', k, true); return s; }); o.held = leave(); key('keyup', 'ControlLeft', false); o.after = leave();
      o.free = key('keydown', 'KeyS', false); key('keyup', 'KeyS', false); key('keydown', 'ControlLeft', true); RP.G.paused = true; o.paused = leave(); o.pausedKey = key('keydown', 'KeyR', true); return o; });
    ok(r.keys.every(Boolean), 'Ctrl+S, D, F and R are the game’s while playing', r.keys); ok(r.held, 'leaving with Ctrl held asks first', r); ok(!r.plain && !r.c && !r.after && !r.paused, 'and never otherwise', r); ok(!r.pausedKey, 'paused, the browser has its keys back', r);
    ok(await p.evaluate(() => /\bC to sneak/.test(RP.missions.list.villa.steps[0].sub.keys)), 'the first hint teaches C');
  }
});
