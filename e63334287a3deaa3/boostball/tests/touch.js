/* The controls on a phone, with real touches: node e63334287a3deaa3/boostball/tests/touch.js   (GAME=<folder> tests another copy)
   Every size a phone or tablet is held at: buttons on the screen, big enough, clear of each other and in reach of a thumb;
   then a hand on the stick and another on the buttons at the same time. About half a minute. */
'use strict';
const { start, check, done, SIZES } = require('./lib.js');
const TOUCH = { hasTouch: true, isMobile: true };
Object.assign(SIZES, { mini: Object.assign({ viewport: { width: 320, height: 568 } }, TOUCH), big: Object.assign({ viewport: { width: 932, height: 430 } }, TOUCH) });
const NOTCH = { side: { top: 0, left: 59, right: 59, bottom: 21 }, big: { top: 0, left: 59, right: 59, bottom: 21 }, phone: { top: 47, left: 0, right: 0, bottom: 34 } };
const NAMES = { tJump: 'Jump', tBoost: 'Boost', tDrift: 'Drift', tCam: 'Cam' };
(async () => {
  const s = await start(), rows = [];
  await Promise.all([['phone', 'mini', 'tablet'], ['side', 'big', 'small', 'short']].map(async (list) => {
    for (const size of list) for (const notch of NOTCH[size] ? [0, 1] : [0]) {
      const p = await s.open({ size }), cdp = await p.context().newCDPSession(p);
      if (notch) await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: NOTCH[size] }).catch(() => { });
      const r = await p.evaluate(() => {
        const B = __bb; B.manual(true); B.startLocal('practice', { size: 1, mates: [], foes: [{ d: 'easy' }] }); B.advance(.2); const o = {};
        for (const id of ['stick', 'tJump', 'tBoost', 'tDrift', 'tCam', 'pauseBtn', 'boost']) { const q = document.getElementById(id).getBoundingClientRect(); o[id] = { x: q.left + q.width / 2, y: q.top + q.height / 2, r: q.width / 2 }; }
        return { o, W: innerWidth, H: innerHeight };
      });
      rows.push(Object.assign(r, { size: size + (notch ? ' with a notch' : '') })); await p.context().close();
    }
  }));
  console.log('where the buttons are');
  const all = (what, f) => { const bad = []; for (const r of rows) { const b = f(r); if (b) bad.push(r.size + ': ' + b); } check(!bad.length, what, bad.length ? bad.join('; ') : rows.length + ' screens'); };
  const B4 = Object.keys(NAMES);
  all('every button is whole on the screen', (r) => B4.concat('stick').filter((k) => { const b = r.o[k]; return b.x - b.r < 0 || b.y - b.r < 0 || b.x + b.r > r.W || b.y + b.r > r.H; }).join());
  all('none lies over another, the stick or the boost dial', (r) => { const k = B4.concat('stick', 'boost'), out = []; for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = r.o[k[i]], b = r.o[k[j]]; if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + 4) out.push(k[i] + '/' + k[j]); } return out.join(); });
  all('each is at least 44 across', (r) => B4.filter((k) => r.o[k].r < 22).join());
  // a thumb with its base at the edge, about 60 px above the corner, comes 300 px (52 mm) across the glass without the hand moving
  all('a right thumb reaches all four', (r) => B4.filter((k) => Math.hypot(r.W - r.o[k].x, r.H - 60 - r.o[k].y) > 300).join());
  all('and a left thumb the whole stick', (r) => (Math.hypot(r.o.stick.x, r.H - 60 - r.o.stick.y) + r.o.stick.r > 260 ? 'stick' : ''));

  console.log('two hands at once');
  const p = await s.open({ size: 'side' }), cdp = await p.context().newCDPSession(p);
  await p.evaluate(() => { const B = __bb; B.manual(true); B.noRender = true; B.startLocal('free'); B.advance(.5); });
  const at = await p.evaluate(() => { const o = {}; for (const id of ['stick', 'tJump', 'tBoost', 'tDrift', 'tCam', 'pauseBtn']) { const q = document.getElementById(id).getBoundingClientRect(); o[id] = { x: q.left + q.width / 2, y: q.top + q.height / 2, r: q.width / 2 }; } return o; });
  const pts = (l) => l.map((q, i) => ({ x: Math.round(q.x), y: Math.round(q.y), id: q.id === undefined ? i : q.id }));
  // (touchStart: every finger that is down; touchEnd: the one that lets go)
  const ev = async (type, l) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts(l) }); };
  const inp = () => p.evaluate(() => { __bb.advance(1 / 60); const i = __bb.me.inp; return { thr: i.thr, steer: i.steer, jump: i.jump, boost: i.boost, slide: i.slide, cam: __bb.ballCam, paused: !document.getElementById('pause').hidden }; });
  const up = { x: at.stick.x + 4, y: at.stick.y - 56, id: 0 };
  await ev('touchStart', [up]); let i = await inp();
  check(i.thr === 1, 'the stick pushed up drives', i.thr); check(i.steer === 0, 'dead straight, with the thumb 4 px off the middle', 'steer ' + i.steer.toFixed(2));
  const cam0 = i.cam; await ev('touchStart', [up, { ...at.tCam, id: 1 }]); await ev('touchEnd', [{ ...at.tCam, id: 1 }]); i = await inp();
  check(i.cam !== cam0 && i.thr === 1, 'Cam switches the camera while the other thumb drives');
  for (const [id, k] of [['tJump', 'jump'], ['tBoost', 'boost'], ['tDrift', 'slide']]) { await ev('touchStart', [up, { ...at[id], id: 1 }]); i = await inp(); const on = i[k]; await ev('touchEnd', [{ ...at[id], id: 1 }]); i = await inp(); i = await inp(); check(on && !i[k], NAMES[id] + ' works while the other thumb drives, and lets go'); }
  await ev('touchStart', [up, { x: at.tJump.x + at.tJump.r + 4, y: at.tJump.y, id: 1 }]); i = await inp(); check(i.jump, 'a thumb that lands 4 px beside Jump still jumps'); await ev('touchEnd', [{ ...at.tJump, id: 1 }]); await inp(); await inp();
  await ev('touchStart', [up, { ...at.tBoost, id: 1 }]); const a = await inp(); await ev('touchMove', [up, { ...at.tJump, id: 1 }]); await inp(); const b = await inp(); await ev('touchEnd', [{ ...at.tJump, id: 1 }]); await inp(); const c = await inp();
  check(a.boost && !a.jump && b.jump && !b.boost && !c.jump, 'sliding from Boost to Jump lets go of one and presses the other', [a.boost, b.boost, b.jump, c.jump].join());
  await ev('touchStart', [up, { ...at.pauseBtn, id: 1 }]); await ev('touchEnd', [{ ...at.pauseBtn, id: 1 }]); i = await inp(); check(i.paused, 'Pause works while the other thumb drives');
  await ev('touchEnd', [up]);
  await p.evaluate(() => document.getElementById('resume').click()); await p.waitForTimeout(100); await p.touchscreen.tap(at.pauseBtn.x, at.pauseBtn.y); await p.waitForTimeout(400); i = await inp(); check(i.paused, 'and with one finger, once', i.paused);
  await p.evaluate(() => document.getElementById('resume').click()); await p.waitForTimeout(100);
  const c0 = (await inp()).cam; await p.touchscreen.tap(at.tCam.x, at.tCam.y); await p.waitForTimeout(400); check((await inp()).cam !== c0, 'a single tap on Cam switches it once');
  check(!p.errs.length, 'no errors on the page', p.errs.slice(0, 2));
  await s.stop(); done();
})();
