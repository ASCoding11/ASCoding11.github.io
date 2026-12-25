// Halfsky
// runs on to x with the two real keys: a runner jumps at the last moment that still carries it over what is coming
const bot = async (t, to) => {
  for (let i = 0; i < 200; i++) {
    const go = () => { const { G, HS } = __hs, none = { b: [], s: [], g: [], p: [], r: [] }, far = (li, at) => { const s = { ...G.S, r: G.S.r.map(p => ({ ...p })), ev: [] }, L = { ...G.L, lanes: G.L.lanes.map((l, k) => (k === li ? l : none)) }; let n = 0; for (; n < 280 && !s.over; n++) HS.step(s, L, [0, 1].map(k => ({ press: k === li && n === at, held: k === li && n >= at && n < at + 8 }))); return s.won ? 280 : n; };
      return [0, 1].findIndex(li => { if (!G.S.r[li].gr) return false; const no = far(li, 999); if (no === 280) return false; const now = far(li, 0); return now > no + 40 && far(li, 12) < now - 40; }); };
    await t.page.evaluate(f => { window.__go = (0, eval)('(' + f + ')'); }, go.toString());
    await t.until(to => __hs.G.S.over || __hs.G.S.x >= to || __go() >= 0, 30000, to); const li = await t.eval(to => (__hs.G.S.over || __hs.G.S.x >= to ? -1 : __go()), to);
    if (li < 0) return t.need(await t.eval(() => !__hs.G.S.over || __hs.G.S.won), 'jumping at the right moments did not get through'); await t.key(li ? 'w' : 's', 34);
  }
};
const level = t => t.press('#levels .lv'), crash = async t => { await t.needs(() => __hs.G.S.over, 15000, 'nobody jumped and nobody crashed'); }, save = t => t.eval(() => JSON.parse(localStorage['halfsky:save']));
const lastBit = t => t.eval(() => { const l = __hs.G.L.cps; __hs.jumpTo(l[l.length - 1]); });

export default {
  ready: () => window.__hs,
  start: level,
  playing: () => __hs.G.mode === 'play', now: () => [__hs.G.att, __hs.G.S.x],
  play: async t => { for (let i = 0; i < 5; i++) { if (t.touch) await t.tapAt(195, i % 2 ? 250 : 550); else await t.key(i % 2 ? 'w' : 's', 60); await t.run(700); } },
  pause: t => (t.touch ? t.press('#pauseBtn') : t.key('Escape')), paused: () => __hs.G.mode === 'paused' && !document.querySelector('#pauseOv').hidden, resume: t => t.press('#resumeBtn'),
  more: t => t.run(900),
  restart: async t => { await t.eval(() => __hs.jumpTo(__hs.G.L.len - 2)); await t.needs(() => !document.querySelector('#doneOv').hidden, 4000, 'no results at the gate'); await t.fits('the results'); await t.press('#againBtn'); },
  fresh: () => __hs.G.S.x < 4 && __hs.G.att === 1,
  saves: ['halfsky:save'], saved: () => localStorage['halfsky:save'],

  rules: {
    'each runner has its own button': { sizes: ['computer', 'phone'], test: async t => {
      await level(t); await t.run(300); const y = () => t.eval(() => __hs.G.S.r.map(r => r.y > 0.8));
      if (t.touch) await t.tapAt(195, 250); else await t.key('w'); await t.run(150); t.same(await y(), [false, true], 'in the air after the moon’s button: sun, moon'); await t.run(900);
      if (t.touch) await t.tapAt(195, 600); else await t.key('s'); await t.run(150); t.same(await y(), [true, false], 'in the air after the sun’s button: sun, moon'); await t.run(700); t.same(await t.eval(() => __hs.G.S.r.map(r => r.y)), [0, 0], 'heights a moment later');
    } },
    'one runner crashing starts both again and keeps the best': async t => {
      await level(t); await bot(t, 45); await crash(t); const pct = await t.eval(() => Math.floor(__hs.G.S.x / __hs.G.L.len * 100)); t.check(pct > 5, `crashed at ${pct}%`); await t.run(800);
      t.same(await t.eval(() => [__hs.G.att, __hs.G.S.x < 4, __hs.G.S.r.some(r => r.dead)]), [2, true, false], 'the next attempt: number, at the start, anyone still out'); const s = await save(t); t.same([s.best[0], s.clr[0], s.att[0]], [pct, 0, 2], 'best percent, clears and attempts saved');
      await t.key('Escape'); await t.press('#pMenu'); t.same(await t.text('.lv .pc'), pct + '%', 'the best on the menu'); await t.load(true); t.same(await t.text('.lv .pc'), pct + '%', 'the best after opening the game again');
    },
    'the gate at the end clears the level for good': async t => {
      await level(t); await lastBit(t); await bot(t, 1e9); await t.needs(() => !document.querySelector('#doneOv').hidden, 4000, 'no results at the gate'); t.same([await t.text('#doneT'), await t.seen('#doneBest')], ['Level complete!', true], 'the results'); await t.press('#nextBtn');
      t.same(await t.text('#pLabel'), 'Low Tide · 0%', 'the level after Next level'); await t.load(true); t.same(await t.eval(() => [...document.querySelectorAll('.lv .pc')].map(e => e.textContent)), ['✓ 100%', '', '', '', '', ''], 'the levels on the menu after opening the game again');
    },
    'practice goes on from the checkpoint and records nothing': async t => {
      await t.page.check('#pracSw'); await level(t); await bot(t, 45); await crash(t); const [x, cp] = await t.eval(() => [__hs.G.S.x, Math.max(...__hs.G.L.cps.filter(c => c <= __hs.G.S.x - 1))]); t.check(cp > 5 && cp < x, `crashed at ${x}, the last checkpoint is ${cp}`); await t.run(720);
      const at = await t.eval(() => __hs.G.S.x); t.check(at >= cp && at < cp + 3, `the checkpoint is at ${cp}, the next try started at ${at}`); t.same(await t.eval(() => localStorage['halfsky:save'] || null), null, 'what practice saved');
    },
    'Endless keeps the longest run': async t => {
      await t.press('#endlessBtn'); await t.eval(() => __hs.G.L.lanes.forEach(l => { for (const k in l) l[k] = l[k].filter(o => o.x > 60); })); await crash(t); const m = await t.eval(() => Math.floor(__hs.G.S.x)); t.check(m >= 58, `crashed at ${m}`); t.same((await save(t)).end, m, 'metres saved');
      await t.run(800); await crash(t); const m2 = await t.eval(() => Math.floor(__hs.G.S.x)); t.check(m2 < m, `the second run got to ${m2}`); await t.load(true); t.same(await t.text('#endBest'), `Best ${m} m`, 'the longest run on the menu after a shorter one');
    },
  },
  breaks: [
    { name: 'the buttons are swapped', find: "if (m) press(1, ", put: 'if (m) press(0, ', test: 'each runner has its own button' },
    { name: 'the whole screen is the sun’s', find: 'function laneAt(y) { return y < LAY.seam ? 1 : 0; }', put: 'function laneAt(y) { return 0; }', test: 'each runner has its own button', size: 'phone' },
    { name: 'the best percent is not kept', find: 'if (pct > save.best[G.lvl]) { save.best[G.lvl] = pct; store();', put: 'if (pct > save.best[G.lvl]) {', test: 'one runner crashing starts both again and keeps the best' },
    { name: 'a clear is not kept', find: 'save.best[G.lvl] = 100; save.clr[G.lvl] = 1; store();', put: '', test: 'the gate at the end clears the level for good' },
    { name: 'practice starts at the beginning again', find: 'if (G.L.cps[i] <= G.S.x - 1) x = G.L.cps[i];', put: 'x = 0;', test: 'practice goes on from the checkpoint and records nothing' },
    { name: 'a shorter run replaces the best', find: 'if (m > save.end) {', put: 'if (true) {', test: 'Endless keeps the longest run' },
    { name: 'the pause does not stop the run', find: "G.mode = 'paused'; G.pauseAt", put: 'G.pauseAt' },
    { name: 'saves cannot be read', find: 'if (raw && raw.v === 1) {', put: 'if (raw && raw.v === 2) {', test: 'the gate at the end clears the level for good' },
    { name: 'nothing is saved', find: 'try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}', put: '' },
  ],
};
