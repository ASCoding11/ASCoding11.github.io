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
  },
  breaks: [
    { name: 'a level is not saved', find: 'n:(e.n||0)+1};saveNow();', put: 'n:(e.n||0)+1};', test: 'the gate clears the level, keeps the best time and opens the next' },
    { name: 'the last time is the best', find: 'const newBest=!e.t||s.t<e.t;', put: 'const newBest=true;', test: 'a slower time does not replace the best' },
    { name: 'tries are not counted', find: "if(G.mode==='level'){G.tries++;startLevel(G.li,true);return}", put: "if(G.mode==='level'){startLevel(G.li);return}", test: 'a fall puts you back at the start and counts a try' },
    { name: 'the best distance is not kept', find: 'if(d>save.best)save.best=d;', put: '', test: 'Endless keeps the distance, and 15 crystals carry on once' },
    { name: 'carrying on is free', find: 'save.spent+=CONT_COST;', put: '', test: 'Endless keeps the distance, and 15 crystals carry on once' },
    { name: 'the pause does not stop the run', find: '}else if(!G.paused&&!G.freeze){', put: '}else{' },
    { name: 'saves of a level are read as nothing', find: "if(s.lv&&typeof s.lv==='object')", put: 'if(false)' },
  ],
};
