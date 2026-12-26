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
// a lane of the level that is on, with only this in it: the sun's, or the moon's. From x = 16 on
const lay = (t, sun, moon) => t.eval(([sun, moon]) => { const none = { b: [], s: [], g: [], p: [], r: [] }; [sun, moon].forEach((l, i) => { __hs.G.L.lanes[i] = { ...none, ...l }; }); __hs.jumpTo(16); }, [sun || {}, moon || {}]);
const heights = t => t.eval(() => __hs.G.S.r.map(r => r.y)), past = (t, x) => t.until(x => __hs.G.S.over || __hs.G.S.x > x, 4000, x);
// the stretches between checkpoints no jumps get through, each lane by itself: every moment to jump is tried (in the page)
const stuck = () => {
  const { HS } = __hs, none = { b: [], s: [], g: [], p: [], r: [] };
  const through = (L, li, from, to) => {
    const near = {}, seen = new Set(), S = HS.newRun(L, from); for (const k in none) near[k] = L.lanes[li][k].filter(o => o.x < to + 2 && o.x + (o.w || 1) > from - 2); const M = { v: S.v, len: Infinity, lanes: [near, none] };
    const go = s => { for (;;) {
      if (s.x >= to) return true;
      if (s.r[0].gr && s.t % 6 === 0) { const k = s.t + '|' + s.r[0].y.toFixed(1); if (seen.has(k)) return false; seen.add(k); const c = { ...s, ev: [], r: s.r.map(r => ({ ...r })) }; HS.step(c, M, [{ press: true }, null]); while (!c.r[0].gr && !c.over) HS.step(c, M); if (!c.over && go(c)) return true; }
      HS.step(s, M); if (s.over) return false;
    } }; return go(S);
  };
  const far = seed => { const L = HS.endless(seed), S = HS.newRun(L, 0); while (L.made < 1500) { S.x = L.made - 70; S.over = 0; S.r.forEach(r => Object.assign(r, { dead: 0, y: 0, vy: 0 })); HS.step(S, L); } return L; };
  const all = [...HS.LEVELS.map(d => [d.name, HS.build(d)]), ...[1, 2, 3].map(n => ['Endless', far(n)])], out = []; let n = 0;
  for (const [name, L] of all) L.cps.forEach((x, i) => { for (const li of [0, 1]) { n++; if (!through(L, li, x, L.cps[i + 1] || L.made || L.len)) out.push(`${name} at ${x}, the ${li ? 'moon' : 'sun'}`); } }); return [n, out];
};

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
    'every level keeps its own best, and a later one goes faster': async t => {
      const run = async i => { await t.press(`#levels .lv:nth-child(${i})`); const x0 = await t.eval(() => __hs.G.S.x); await t.run(1000); const v = await t.eval(() => __hs.G.S.x) - x0; await crash(t); const pct = await t.eval(() => Math.floor(__hs.G.S.x / __hs.G.L.len * 100)); await t.key('Escape'); await t.press('#pMenu'); return [v, pct]; };
      const [v1, a] = await run(1), [v6, b] = await run(6); t.check(a > 0 && b > 0, `crashed at ${a}% of the first level and ${b}% of the last`); t.check(v6 > v1 * 1.2, `in a second the first level goes ${v1} and the last ${v6}`); const s = await save(t); t.same([s.best, s.att], [[a, 0, 0, 0, 0, b], [1, 0, 0, 0, 0, 1]], 'best percents and attempts saved');
      await t.load(true); t.same(await t.eval(() => [...document.querySelectorAll('.lv .pc')].map(e => e.textContent)), [a + '%', '', '', '', '', b + '%'], 'the levels on the menu after opening the game again');
    },
    'a pad throws a runner over a high block, and hanging crystals hurt only a runner who jumps, as long as the button is held': async t => {
      await level(t); const go = () => t.eval(() => { const { G } = __hs; G.L.lanes[0] = { b: [{ x: 22.5, w: 2, h: 3, y: 0 }], s: [], g: [], p: [{ x: 20, y: 0 }], r: [] }; G.L.lanes[1] = { b: [], s: [], g: [], p: [], r: [{ x: 23, w: 5, y: 1.25 }] }; __hs.jumpTo(16); }), out = () => t.eval(() => [__hs.G.S.x > 28, ...__hs.G.S.r.map(r => !!r.dead)]);
      await go(); await t.run(700); const up = await t.eval(() => __hs.G.S.r.map(r => r.y > 2.5)); t.same(up, [true, false], 'who is high up after the pad: sun, moon'); await t.run(900); t.same(await out(), [true, false, false], 'past both with no button pressed, the sun out, the moon out');
      await go(); await t.key('w', 1300); t.same(await out(), [false, false, true], 'the same with the moon’s button held');
    },
    'practice to the gate is no clear, and the results count the attempts of a real one': async t => {
      const gate = async () => { await lastBit(t); await bot(t, 1e9); await t.needs(() => !document.querySelector('#doneOv').hidden, 4000, 'no results at the gate'); }; await t.page.check('#pracSw'); await level(t); await gate(); t.same([await t.seen('#doneBest'), await t.eval(() => localStorage['halfsky:save'] || null)], [false, null], 'whether practice says first clear, and what it saved'); await t.press('#dMenu'); t.same(await t.text('.lv .pc'), '', 'the level on the menu');
      await t.page.uncheck('#pracSw'); await level(t); await crash(t); await t.run(800); await gate(); t.check(/\b2\b/.test(await t.text('#doneAtt')), 'crashed once, then through the gate; the results say: ' + await t.text('#doneAtt')); t.check(await t.seen('#doneBest'), 'the results do not say it is the first clear'); const s = await save(t); t.same([s.clr[0], s.best[0], s.att[0]], [1, 100, 2], 'cleared, best percent and attempts saved');
    },
    'Endless goes faster and gets busier the further you are, and is never the same twice': async t => {
      const way = () => t.eval(() => JSON.stringify(__hs.G.L.lanes)), pace = async x => { await t.eval(x => { __hs.G.L.lanes.forEach(l => { for (const k in l) l[k] = []; }); __hs.G.L.made = 1e6; __hs.jumpTo(x); }, x); await t.run(500); return t.eval(x => __hs.G.S.x - x, x); }; await t.press('#endlessBtn'); const first = await way(); await crash(t); await t.run(800); t.same(await t.eval(() => __hs.G.att), 2, 'the attempt after a crash'); t.check(first !== await way(), 'the second run has just the same obstacles as the first');
      const busy = await t.eval(() => { const both = L => { let n = 0; for (let i = 1; i < L.cps.length; i++) { const on = l => Object.values(l).some(a => a.some(o => o.x >= L.cps[i - 1] && o.x < L.cps[i])); if (L.lanes.every(on)) n++; } return n / (L.cps.length - 1); }, near = __hs.HS.endless(7), far = __hs.HS.endless(7); far.cps = []; far.lanes.forEach(l => { for (const k in l) l[k] = []; }); far.made = 1200; const S = __hs.HS.newRun(far, 1200); for (let i = 0; i < 40; i++) { S.x = far.made - 70; S.over = 0; S.r.forEach(r => { r.dead = 0; r.y = 0; r.vy = 0; }); __hs.HS.step(S, far); } return [both(near), both(far)]; }); t.check(busy[0] === 0 && busy[1] > 0.4, `both runners have something in the way at once in ${busy[0]} of the first stretches and in ${busy[1]} of those after 1200 m`);
      const a = await pace(0), b = await pace(800); t.check(b > a * 1.2, `half a second takes you ${a} m at the start and ${b} m after 800 m`);
    },
    'falling into a gap and running into the side of a block end the run for both, landing on top of a block does not': async t => {
      const end = () => t.eval(() => [__hs.G.S.over, ...__hs.G.S.r.map(r => r.dead), Math.round(__hs.G.S.x)]), again = async () => { await t.run(800); t.same(await t.eval(() => [__hs.G.S.over, __hs.G.S.x < 4]), [0, true], 'whether the next try is on, from the start'); };
      await level(t); await lay(t, { g: [{ x: 22, w: 3 }] }); await past(t, 40); t.same((await end()).slice(0, 3), [1, 1, 0], 'nobody jumped, a gap for the sun: over, the sun out, the moon out'); const x = await t.eval(() => __hs.G.S.x); t.check(x > 22 && x < 25.5, `the gap is at 22 to 25, the run ended at ${x}`); await again();
      await lay(t, null, { g: [{ x: 22, w: 3 }] }); await past(t, 40); t.same((await end()).slice(0, 3), [1, 0, 1], 'the same with the gap for the moon'); await again();
      const wall = { b: [{ x: 22, w: 5, h: 1, y: 0 }] }; await lay(t, wall); await past(t, 40); t.same(await end(), [1, 1, 0, 21], 'the same with a block for the sun, and where it ended'); await again();
      await lay(t, wall); await past(t, 20.2); await t.key('s'); await past(t, 25.5); t.same([...await end(), (await heights(t))[0]], [0, 0, 0, 26, 1], 'after a jump onto the block: over, sun, moon, how far, and how high the sun is'); await past(t, 30); t.same([...(await end()).slice(0, 3), ...await heights(t)], [0, 0, 0, 0, 0], 'the same past the block, and how high both are');
    },
    'a jump pressed a moment before landing, or a moment after the edge, still counts, one pressed long before does not': async t => {
      await level(t); const twice = async wait => { await lay(t); await t.key('s'); await t.run(wait); const up = (await heights(t))[0]; await t.key('s'); await t.run(620 - 102 - wait); const y = await heights(t); await t.run(150); return [up > 0.2, y[0] < 1 && y[1] === 0, (await heights(t))[0] > 1]; };
      t.same(await twice(400), [true, true, true], 'pressed again a tenth of a second before landing: still in the air then, down in between, up again after'); t.same(await twice(200), [true, true, false], 'the same, pressed three tenths before');
      await lay(t, { g: [{ x: 24, w: 3 }] }); await past(t, 24.1); t.same(await t.eval(() => __hs.G.S.r[0].gr), false, 'the sun still has ground under it past the edge of the gap'); await t.key('s'); await past(t, 30); t.same(await t.eval(() => [__hs.G.S.over, __hs.G.S.r[0].dead]), [0, 0], 'pressed just past the edge: over, the sun out');
    },
    'every stretch of every level, and of Endless for a kilometre and a half, can be got through': async t => {
      const [n, no] = await t.eval(stuck); t.check(n > 300, `only ${n} stretches were looked at`); t.check(!no.length, `no jumps get through ${no.length} of ${n} stretches: ${no.slice(0, 4).join('; ')}`);
    },
    'a worse try later takes nothing away: a cleared level stays cleared': async t => {
      await level(t); await crash(t); const low = await t.eval(() => Math.floor(__hs.G.S.x / __hs.G.L.len * 100)); await t.run(800); await lastBit(t); await bot(t, 1e9); await t.press('#dMenu'); await level(t); await crash(t); const s = await save(t); t.check(low < 50 && await t.eval(() => __hs.G.S.x < 60), 'the crash was not near the start'); t.same([s.best[0], s.clr[0]], [100, 1], `best percent and clears after crashing at ${low}% again`);
      await t.key('Escape'); await t.press('#pMenu'); const at = await t.text('.lv .pc'); t.check(/100/.test(at), 'the level on the menu says ' + at); await t.press('#levels .lv:nth-child(2)'); await crash(t); await t.load(true); t.same([await t.text('.lv .pc'), await t.eval(() => document.querySelectorAll('.lv.done').length)], [at, 1], 'the level on the menu, and how many are marked as cleared, after a crash on the next level and opening the game again');
    },
    'the mouse plays too: a click above the horizon is the moon’s, one below it the sun’s': async t => {
      await level(t); await lay(t); await t.run(100); const up = async y => { await t.tapAt(900, y); await t.run(150); const h = (await heights(t)).map(y => y > 0.8); await t.run(700); return h; };
      t.same(await up(230), [false, true], 'in the air after a click in the upper half: sun, moon'); t.same(await up(560), [true, false], 'the same after one in the lower half'); t.same(await heights(t), [0, 0], 'heights a moment later, with the button up');
      await t.page.mouse.move(900, 560); await t.page.mouse.down(); let n = 0, was = false; for (let i = 0; i < 30; i++) { await t.run(50); const on = (await heights(t))[0] > 0.8; if (on && !was) n++; was = on; } await t.page.mouse.up(); t.check(n >= 2, `held for a second and a half the sun jumped ${n} times`);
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
    { name: 'every level writes the best of the first', find: 'save.best[G.lvl] = pct; store();', put: 'save.best[0] = pct; store();', test: 'every level keeps its own best, and a later one goes faster' },
    { name: 'all levels go at one speed', find: 'len: 0, v: def.v,', put: 'len: 0, v: 8,', test: 'every level keeps its own best, and a later one goes faster' },
    { name: 'a pad is no more than a jump', find: 'p.vy = PV;', put: 'p.vy = JV;', test: 'a pad throws a runner over a high block, and hanging crystals hurt only a runner who jumps, as long as the button is held' },
    { name: 'hanging crystals hurt on the ground', find: 'p.y + R > c.y + 0.12', put: 'true', test: 'a pad throws a runner over a high block, and hanging crystals hurt only a runner who jumps, as long as the button is held' },
    { name: 'a held button jumps once', find: '(p.buf >= 0 || p.held)', put: '(p.buf >= 0)', test: 'a pad throws a runner over a high block, and hanging crystals hurt only a runner who jumps, as long as the button is held' },
    { name: 'practice counts as a clear', find: 'if (G.prac) return;\n', put: '', test: 'practice to the gate is no clear, and the results count the attempts of a real one' },
    { name: 'the results always say the first attempt', find: 'G.att++;', put: 'G.att = 1;', test: 'practice to the gate is no clear, and the results count the attempts of a real one' },
    { name: 'Endless never goes faster', find: 'v: Math.min(11.5, 7.5 + x / 320)', put: 'v: 7.5', test: 'Endless goes faster and gets busier the further you are, and is never the same twice' },
    { name: 'Endless never gets busier', find: 'Math.min(0.75, x / 1500)', put: '0', test: 'Endless goes faster and gets busier the further you are, and is never the same twice' },
    { name: 'every Endless run is the same', find: 'HS.endless((Date.now() & 0xffff) + 1)', put: 'HS.endless(5)', test: 'Endless goes faster and gets busier the further you are, and is never the same twice' },
    { name: 'gaps can be walked over', find: '{ p.y = 0; p.vy = 0; p.gr = true; }', put: '{ p.y = 0; p.vy = 0; p.gr = true; }\n    if (p.y < 0) { p.y = 0; p.vy = 0; p.gr = true; }', test: 'falling into a gap and running into the side of a block end the run for both, landing on top of a block does not' },
    { name: 'the side of a block hurts nobody', find: "p.dead = 1; S.ev.push(['die', li, 'b']); return;", put: '', test: 'falling into a gap and running into the side of a block end the run for both, landing on top of a block does not' },
    { name: 'the top of a block hurts too', find: '(py >= top - 0.02 || top - p.y <= SNAP)', put: 'false', test: 'falling into a gap and running into the side of a block end the run for both, landing on top of a block does not' },
    { name: 'a press before landing is lost', find: 'BUF = 0.14 * HZ', put: 'BUF = 0', test: 'a jump pressed a moment before landing, or a moment after the edge, still counts, one pressed long before does not' },
    { name: 'a press past the edge is lost', find: 'COY = 0.1 * HZ', put: 'COY = 0', test: 'a jump pressed a moment before landing, or a moment after the edge, still counts, one pressed long before does not' },
    { name: 'a gap nobody can jump', find: "gap3:    { t: 2, len: 3, o: [['g', 0, 3]] }", put: "gap3:    { t: 2, len: 3, o: [['g', 0, 6]] }", test: 'every stretch of every level, and of Endless for a kilometre and a half, can be got through' },
    { name: 'jumps are lower', find: 'JV = 16', put: 'JV = 11', test: 'every stretch of every level, and of Endless for a kilometre and a half, can be got through' },
    { name: 'the last try is the best', find: 'if (pct > save.best[G.lvl]) {', put: 'if (true) {', test: 'a worse try later takes nothing away: a cleared level stays cleared' },
    { name: 'the mouse’s halves are swapped', find: 'function laneAt(y) { return y < LAY.seam ? 1 : 0; }', put: 'function laneAt(y) { return y < LAY.seam ? 0 : 1; }', test: 'the mouse plays too: a click above the horizon is the moon’s, one below it the sun’s' },
  ],
};
