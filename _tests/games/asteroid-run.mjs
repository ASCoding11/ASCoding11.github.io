// Asteroid Run
const shown = () => __ar.G.overlay === 'results';
// the last 90 m of level 1-1, with the third crystal, run by the game's own checking bot
const clear = async t => { await t.eval(() => { __ar.G.s.d = 250; __ar.G.hold = 0; __ar.autopilot(true, 6); __ar.advance(30); }); await t.needs(shown, 4000, 'the bot got to the gate, or fell, and there are no results'); await t.eval(() => __ar.autopilot(false)); };
const save = (t, v) => t.page.addInitScript(v => { if (!sessionStorage.__put) { sessionStorage.__put = 1; localStorage['asteroid-run:save'] = v; } }, JSON.stringify(v)).then(() => t.load(true));

export default {
  ready: () => window.__ar && __ar.G.s,
  start: t => t.press('#contBtn'),
  playing: () => __ar.G.mode === 'level' && !__ar.G.overlay,
  now: () => [__ar.G.s.d.toFixed(2), __ar.G.s.u.toFixed(2), __ar.G.tries],
  play: async t => { await t.run(800); if (t.touch) { const [x, y] = await t.mid('#tR'); await t.finger('touchStart', [[x, y]]); await t.run(300); await t.finger('touchEnd'); await t.press('#tJ'); await t.run(900); } else { await t.key('ArrowRight', 300); await t.key(' ', 250); await t.run(900); } },
  pause: t => (t.touch ? t.press('#tP') : t.key('Escape')), paused: () => __ar.G.overlay === 'pause', resume: t => t.press('#resume'),
  back: async t => { if (await t.eval(() => __ar.G.overlay === 'pause')) await t.press('#resume'); },
  more: t => t.run(700),
  restart: async t => { await (t.touch ? t.press('#tP') : t.key('Escape')); await t.press('#restartBtn'); }, fresh: () => __ar.G.s.d < 8 && __ar.G.s.got === 0,
  toSave: async t => { await clear(t); await t.fits('the results'); },
  saves: ['asteroid-run:save'], saved: () => __ar.save.lv,

  rules: {
    'the gate clears the level, keeps the best time and opens the next': async t => {
      await t.press('#contBtn'); await clear(t); const r = await t.eval(() => ({ lv: __ar.save.lv[0], t: __ar.G.s.t, title: document.querySelector('#resTitle').textContent, big: document.querySelector('#resBig').textContent, next: document.querySelector('#resBtns button').textContent, gems: document.querySelectorAll('#resGems i:not(.no)').length }));
      t.same(r.title, 'Level clear!', 'the results'); t.same(r.big, r.t.toFixed(2) + ' s', 'the time on the results'); t.same([r.lv.t, r.lv.n, r.lv.c.toString(2).replace(/0/g, '').length], [+r.t.toFixed(2), 1, r.gems], 'the time, clears and crystals that were saved'); t.check(/^Next: /.test(r.next), 'the first button is “' + r.next + '”, not the next level');
      await t.load(true); t.same(await t.text('#mapSub'), '1 of 57 cleared', 'the menu after opening the game again'); t.check(/^1-2/.test(await t.text('#contSub')), 'Continue goes to ' + await t.text('#contSub'));
    },
    'a slower time does not replace the best': async t => { await save(t, { v: 2, lv: { 0: { c: 0, t: 3.21, n: 4 } }, bank: 0, ch: 'pip', own: ['pip'] }); await t.press('#mapBtn'); await t.eval(() => __ar.openMap(0)); await t.press('#lvInfo .btn.lime'); await clear(t); t.same(await t.eval(() => [__ar.save.lv[0].t, __ar.save.lv[0].n]), [3.21, 5], 'the best time and the clears'); t.check(/Best 3\.21 s/.test(await t.text('#resFacts')), 'the best on the results: ' + await t.text('#resFacts')); },
    'a fall puts you back at the start and counts a try': async t => {
      await t.press('#contBtn'); const far = await t.eval(() => { let far = 0; const f = () => { if (__ar.G.dying) window.__far = __ar.G.s.d; if (__ar.G.tries < 2) requestAnimationFrame(f); }; f(); return far; }); await t.needs(() => __ar.G.tries === 2, 40000, 'running straight on over the holes never ended in a fall'); await t.run(300);
      t.check(await t.eval(() => window.__far > 10 && __ar.G.s.d < 12 && !__ar.G.s.dead), 'after a fall the runner is not back at the start'); t.check(/try 2$/.test(await t.text('#lvlLbl')), 'the try on screen: ' + await t.text('#lvlLbl')); t.same(await t.eval(() => Object.keys(__ar.save.lv).length), 0, 'levels cleared after a fall');
    },
    'Endless keeps the distance, and 15 crystals carry on once': async t => {
      await save(t, { v: 2, lv: {}, bank: 20, ch: 'pip', own: ['pip'], best: 5, bestBy: { pip: 5 } }); await t.press('#endBtn'); await t.needs(shown, 60000, 'running straight on in Endless never ended'); const d = await t.eval(() => Math.floor(__ar.G.s.d)), got = await t.eval(() => __ar.G.s.got + __ar.G.bonus);
      t.same([await t.text('#resTitle'), await t.text('#resBig')], ['New best for Pip!', d + ' m'], 'the results'); t.same(await t.eval(() => [__ar.save.best, __ar.wallet()]), [d, 20 + got], 'the best and the crystals'); await t.press('#resBtns .btn.cyan'); await t.run(300); t.same(await t.eval(() => [__ar.G.overlay, __ar.wallet(), Math.floor(__ar.G.s.d) >= Math.floor(__ar.G.s.d) - 1]), [null, 5, true], 'after paying to carry on: the crystals left');
      await t.needs(shown, 60000, 'the second part of the run never ended'); t.check(!await t.seen('#resBtns .btn.cyan'), 'it offers to carry on a second time'); const best = await t.eval(() => __ar.save.best); t.check(best >= d, `the best went from ${d} to ${best}`); await t.load(true); t.same(await t.text('#endSub'), 'best ' + best + ' m', 'the best on the menu after opening the game again');
    },
    'the daily run is the same tunnel all day, with its own best for today': async t => {
      const tube = () => { const w = __ar.G.W; return w.seed + ' ' + w.rows.slice(20, 90).map(r => [...r].join('')).join('/'); }, ends = async (ms, words) => { await t.needs(shown, ms, words); return t.eval(() => Math.floor(__ar.G.s.d)); };
      // yesterday was a long run
      await save(t, { v: 2, lv: {}, bank: 0, ch: 'pip', own: ['pip'], daily: { day: '20261219', best: 99999 } }); const none = await t.text('#daySub'); t.check(!none.includes('99'), 'the menu still has the best of yesterday: ' + none);
      await t.press('#dayBtn'); await t.run(400); const one = await t.eval(tube); await t.eval(() => { __ar.autopilot(true); __ar.advance(5); __ar.autopilot(false); }); const far = await ends(40000, 'the daily run never ended'); t.check(far > 60, `the bot ran for five seconds and the run ended at ${far} m`); t.same(await t.eval(() => __ar.save.daily.best), far, 'the best of today after the first run');
      await t.press('#resBtns .btn.big'); await t.run(400); t.same(await t.eval(tube), one, 'the tunnel when the daily run is run again'); const near = await ends(60000, 'the second daily run never ended'); t.check(near < far, `straight on over the holes went as far as the bot: ${near} m and ${far} m`); t.same(await t.eval(() => __ar.save.daily.best), far, `the best of today after a shorter run of ${near} m`);
      await t.load(true); t.check((await t.text('#daySub')).replace(/\D/g, '') === String(far), `the best of today on the menu after opening the game again: “${await t.text('#daySub')}”, it was ${far} m`); await t.press('#dayBtn'); await t.run(400); t.same(await t.eval(tube), one, 'the daily tunnel after opening the game again'); await ends(60000, 'the third daily run never ended'); await t.press('#resBtns .row2 .btn'); await t.press('#endBtn'); await t.run(400); t.check(await t.eval(tube) !== one, 'Endless is the tunnel of the daily run');
    },
    'the end of a side tunnel frees its runner, who can be picked and stays picked': async t => {
      const chars = () => t.eval(() => [...document.querySelectorAll('#chars button')].map(b => ({ n: b.querySelector('b').textContent, shut: b.classList.contains('locked'), on: b.getAttribute('aria-pressed') === 'true' }))), pick = n => t.press(`#chars button:nth-of-type(${n})`), lv = { c: 0, t: 9, n: 1 };
      await save(t, { v: 2, lv: { 5: lv, 6: lv, 7: lv, 8: lv }, bank: 500, ch: 'pip', own: ['pip'] }); const at = (await chars()).findIndex(c => c.n === 'Vex'), a = await chars(); t.check(at > 0 && a[at].shut && a.filter(c => !c.shut).length === 1, 'before it: ' + a.filter(c => !c.shut).map(c => c.n) + ' can be picked'); await pick(at + 1); t.same((await chars()).filter(c => c.on).map(c => c.n), ['Pip'], 'picked after a press on a locked runner');
      await t.press('#mapBtn'); await t.eval(() => __ar.openMap(9)); await t.press('#lvInfo .btn.lime'); await t.run(300); t.same(await t.eval(() => __ar.G.ch.id), 'pip', 'who runs before Vex is free');
      // from the last full stretch of floor, about 40 m or more before the end
      await t.eval(() => { const { G } = __ar, W = G.W, full = r => [...W.rows[r]].every(x => x === 1); let r = W.fin - 25; while (r > 0 && ![0, 1, 2, 3].every(k => full(r + k))) r--; G.s.d = (r + 1) * W.len / W.fin; G.hold = 0; __ar.autopilot(true); __ar.advance(60); });
      await t.needs(shown, 4000, 'the bot is not at the gate of the last level of the side tunnel'); await t.eval(() => __ar.autopilot(false)); t.check((await t.text('#resUnlock')).includes('Vex'), 'the results do not name the new runner: ' + await t.text('#resUnlock'));
      await t.eval(() => __ar.toMenu()); await t.run(200); await pick(at + 1); const b = await chars(); t.same([b.filter(c => !c.shut).map(c => c.n), b.filter(c => c.on).map(c => c.n)], [['Pip', 'Vex'], ['Vex']], 'who can be picked, and who is'); await t.load(true); t.same((await chars()).filter(c => c.on).map(c => c.n), ['Vex'], 'who is picked after opening the game again'); await t.press('#contBtn'); await t.run(300); t.same(await t.eval(() => __ar.G.ch.id), 'vex', 'who runs');
    },
    'a tap is a hop and a held jump goes all the way up, unless you set it to always full': async t => {
      const jump = async (who, held, again) => { await t.key('r'); await t.run(800); await t.eval(() => { window.__top = 0; const id = window.__id = (window.__id || 0) + 1, f = () => { __top = Math.max(__top, __ar.G.s.h); if (window.__id === id) requestAnimationFrame(f); }; f(); }); await t.key(' ', held); if (again) { await t.run(150); await t.key(' ', 300); } await t.run(900); t.check(await t.eval(() => !__ar.G.dying && __ar.G.s.g && __ar.G.s.d < 32), who + ' did not come down again on the first stretch of floor'); return +(await t.eval(() => __top)).toFixed(2); };
      await t.press('#contBtn'); const hop = await jump('a hop', 40), high = await jump('a high jump', 500), full = await t.eval(() => __ar.G.ch.jh); t.check(Math.abs(high - full) < 0.15, `a held jump went ${high} m up, Pip jumps ${full} m`); t.check(hop > 0.3 && hop < high * 0.6, `a tap went ${hop} m up, a held jump ${high} m`);
      await t.key('Escape'); await t.eval(() => __ar.toMenu()); await t.press('#menu details summary'); await t.press('#jumpSeg [data-v=fixed]'); await t.press('#contBtn'); const set = await jump('a tap, always full', 40); t.check(Math.abs(set - high) < 0.15, `set to always full, a tap went ${set} m up and not ${high} m`);
      await t.load(true); await t.press('#contBtn'); const kept = await jump('a tap after a reload', 40); t.check(Math.abs(kept - high) < 0.15, `after opening the game again a tap went ${kept} m up: Always full was forgotten`);
    },
    'crystals from several runs of a level add up, and none is paid for twice': async t => {
      const gems = () => t.eval(() => [...document.querySelectorAll('#resGems i')].map(i => !i.classList.contains('no'))), purse = () => t.eval(() => __ar.wallet());
      await save(t, { v: 2, lv: { 0: { c: 1, t: 99, n: 1 } }, bank: 7, ch: 'pip', own: ['pip'] }); t.same(await t.text('#pCr'), '8', 'the purse before'); await t.press('#mapBtn'); await t.eval(() => __ar.openMap(0)); await t.press('#lvInfo .btn.lime'); await clear(t);
      t.same([await t.eval(() => __ar.G.s.got), await gems()], [1, [true, false, true]], 'the crystal of this run, and the crystals of the level on the results'); t.same(await purse(), 9, 'the purse after one more crystal');
      await t.press('#resBtns .row2 .btn'); await clear(t); t.same([await t.eval(() => __ar.G.s.got), await gems(), await purse()], [1, [true, false, true], 9], 'after the same crystal again: this run, the level, the purse'); await t.load(true); t.same(await t.text('#pCr'), '9', 'the purse after opening the game again');
    },
  },
  breaks: [
    { name: 'a level is not saved', find: 'n:(e.n||0)+1};saveNow();', put: 'n:(e.n||0)+1};', test: 'the gate clears the level, keeps the best time and opens the next' },
    { name: 'the last time is the best', find: 'const newBest=!e.t||s.t<e.t;', put: 'const newBest=true;', test: 'a slower time does not replace the best' },
    { name: 'tries are not counted', find: "if(G.mode==='level'){G.tries++;startLevel(G.li,true);return}", put: "if(G.mode==='level'){startLevel(G.li);return}", test: 'a fall puts you back at the start and counts a try' },
    { name: 'the best distance is not kept', find: 'if(d>save.best)save.best=d;', put: '', test: 'Endless keeps the distance, and 15 crystals carry on once' },
    { name: 'carrying on is free', find: 'save.spent+=CONT_COST;', put: '', test: 'Endless keeps the distance, and 15 crystals carry on once' },
    { name: 'the pause does not stop the run', find: '}else if(!G.paused&&!G.freeze){', put: '}else{' },
    { name: 'saves of a level are read as nothing', find: "if(s.lv&&typeof s.lv==='object')", put: 'if(false)' },
    { name: 'the daily run is another tunnel each time', find: 'daily?dailySeed(G.daily):', put: '', test: 'the daily run is the same tunnel all day, with its own best for today' },
    { name: 'the last daily run is the best of the day', find: 'if(d>b){save.daily=', put: 'if(d>0){save.daily=', test: 'the daily run is the same tunnel all day, with its own best for today' },
    { name: 'the best of yesterday counts for today', find: 'save.daily&&save.daily.day===todayKey()?', put: 'save.daily?', test: 'the daily run is the same tunnel all day, with its own best for today' },
    { name: 'a side tunnel frees nobody', find: ':!!save.lv[ch.free.at])', put: ':false)', test: 'the end of a side tunnel frees its runner, who can be picked and stays picked' },
    { name: 'the runner you picked is not kept', find: 'save.ch=ch.id;saveNow();if(G.mode', put: 'save.ch=ch.id;if(G.mode', test: 'the end of a side tunnel frees its runner, who can be picked and stays picked' },
    { name: 'a tap goes as high as a held jump', find: 'const TAP=.4;', put: 'const TAP=.99;', test: 'a tap is a hop and a held jump goes all the way up, unless you set it to always full' },
    { name: 'always full does nothing', find: '(inp.j||s.fixed||s.boost)', put: '(inp.j||s.boost)', test: 'a tap is a hop and a held jump goes all the way up, unless you set it to always full' },
    { name: 'always full is forgotten', find: "set.fixed=b.dataset.v==='fixed';saveSet();", put: "set.fixed=b.dataset.v==='fixed';", test: 'a tap is a hop and a held jump goes all the way up, unless you set it to always full' },
    { name: 'only the crystals of the last run count', find: '(e.c|bitsGot)&7', put: 'bitsGot&7', test: 'crystals from several runs of a level add up, and none is paid for twice' },
  ],
};
