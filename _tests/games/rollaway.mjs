// Sloped (the folder keeps the name Rollaway)
const st = t => t.eval(() => __ra.state());
const over = () => __ra.G.over && !document.querySelector('#over').hidden;
const offTheEdge = async t => { if (t.touch) { const [x, y] = await t.mid('#view'); await t.finger('touchStart', [[x, y]]); await t.finger('touchMove', [[x + 90, y]]); await t.needs(over, 20000, 'steering hard to one side never ended the run'); await t.finger('touchEnd'); } else { await t.page.keyboard.down('ArrowRight'); await t.needs(over, 20000, 'steering hard to one side never ended the run'); await t.page.keyboard.up('ArrowRight'); } };
const save = (t, v) => t.page.addInitScript(v => { if (!sessionStorage.__put) { sessionStorage.__put = 1; localStorage['rollaway:save'] = v; } }, JSON.stringify(v)).then(() => t.load(true));

export default {
  ready: () => window.__ra && __ra.G.st,
  opened: async t => { if (await t.seen('#howGo')) { await t.fits('How to play'); await t.press('#howGo'); } },      // a new player gets the rules first
  start: t => t.press('#runBtn'),
  playing: () => __ra.G.mode === 'run' && !__ra.G.over,
  now: () => { const s = __ra.state(); return [s.d.toFixed(1), s.u.toFixed(2)]; },
  // steer for real to one side, and then the game's own bot keeps the ball on the track
  play: async t => { await t.run(300); const u = (await st(t)).u; if (t.touch) { const [x, y] = await t.mid('#view'); await t.drag(x, y, x + 60, y, 350); } else await t.key('ArrowRight', 350); const v = (await st(t)).u; t.check(v > u + .15, `steering right moved the ball from ${u.toFixed(2)} to ${v.toFixed(2)}`); await t.eval(() => __ra.bot(true)); await t.run(1500); },
  pause: t => (t.touch ? t.press('#tP') : t.key('Escape')), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  back: async t => { if (await t.eval(() => __ra.G.paused)) await t.press('#resume'); },
  more: t => t.run(700),
  restart: async t => { await (t.touch ? t.press('#tP') : t.key('Escape')); await t.press('#restartBtn'); }, fresh: () => __ra.state().d < 12 && __ra.state().score < 12,
  toSave: async t => { await offTheEdge(t); await t.fits('the end of a run'); },
  saves: ['rollaway:save'], saved: () => { const s = __ra.save; return [s.od, s.runs, s.gems, s.ball]; },

  rules: {
    'over the edge ends the run, and the best is kept': async t => {
      await t.press('#runBtn'); await offTheEdge(t); const s = await st(t), d = Math.floor(s.d); t.same(await t.text('#oCause'), 'Fell off the skyway', 'the end'); t.check(await t.seen('#oNew'), 'a first run is not a new best'); const m = +(await t.text('#oDist')).replace(/\D/g, ''); t.check(m > 20 && m <= d, `it says ${m} m`);
      await t.eval(() => { __ra.save.od.bestD += 500; }); await t.press('#again'); await offTheEdge(t); t.check(!await t.seen('#oNew'), 'a shorter run says it is a new best'); t.same(+(await t.text('#oBest')).replace(/\D/g, ''), m + 500, 'the best after a shorter run'); await t.load(true); t.same([await t.text('#runSub'), await t.text('#bRuns')], [`best ${m + 500} m`, '2'], 'the best and the runs on the menu after opening the game again');
    },
    'a pylon ends the run': async t => { await t.press('#runBtn'); await t.needs(over, 30000, 'rolling straight on never hit the first pylon'); t.same([await t.text('#oCause'), await t.text('#oTitle')], ['Hit a pylon', 'Run over'], 'the end'); },
    'shards and close calls raise what every metre is worth': async t => {
      await t.press('#runBtn'); const s0 = await st(t); t.same(s0.mult, 1, 'the multiplier at the start'); await t.eval(() => { const G = __ra.G, s = G.st.s + 30; for (let i = 0; i < 40; i++) { G.forceSteer = 0; } G.tr.gems = [0, 6, 12].map(k => ({ s: s + k, u: G.st.u, dy: .55, got: false })).concat(G.tr.gems.filter(g => g.s > s + 60)); });
      await t.needs(() => __ra.G.gemsRun === 3, 6000, 'the ball rolled through three shards and did not take them'); const a = await st(t); t.check(Math.abs(a.mult - 1.3) < .011, 'three shards make the multiplier ' + a.mult + ', not 1.3'); await t.run(200); const b = await st(t); t.check(Math.abs((b.score - a.score) / (b.d - a.d) - 1.3) < .03, 'a metre is worth ' + ((b.score - a.score) / (b.d - a.d)).toFixed(2)); t.same((await t.text('#mNum')).replace(/[^\d.]/g, ''), '1.3', 'the multiplier on screen');
    },
    'a 500 m run opens the Flare ball for good': async t => {
      t.check(await t.seen('#balls button.lock:nth-of-type(2)'), 'Flare is open before any run'); await t.press('#runBtn'); await t.eval(() => { __ra.G.startS -= 440; __ra.bot(true); }); await t.needs(() => __ra.G.over || __ra.state().d > 520, 20000, 'the ball never got to 520 m'); t.check((await st(t)).d > 520, 'the bot fell before 500 m'); await t.eval(() => { __ra.bot(false); __ra.steer(1); }); await t.needs(over, 20000, 'the run did not end'); t.check(/Flare/.test(await t.text('#oUnlock')), 'the end of the run says: ' + await t.text('#oUnlock'));
      await t.load(true); await t.press('#balls button:nth-of-type(2)'); t.same(await t.eval(() => __ra.save.ball), 'sunstone', 'the ball picked');
    },
    'the Daily drop is one course for the day, with its own best': async t => {
      await save(t, { v: 1, od: { best: 0, bestD: 9000 }, how: 1 }); await t.press('#dayBtn'); const a = await st(t); await offTheEdge(t); const m = +(await t.text('#oBest')).replace(/\D/g, ''); t.check(m > 20 && m < 2000, 'today’s best is ' + m); t.same(await t.text('#oTitle'), 'Daily drop over', 'the end'); await t.press('#again'); t.same((await st(t)).seed, a.seed, 'the course of the second go'); await t.load(true); t.same([await t.text('#daySub'), await t.text('#runSub')], [`today ${m} m`, 'best 9,000 m'], 'the bests on the menu');
    },
    'a close call is worth a quarter, and settles back after four seconds': async t => {
      // (the first pylon stands just beside the ball's way, and after it the course is clear)
      await t.press('#runBtn'); await t.eval(() => { const G = __ra.G, h = G.tr.haz.find(h => h.type === 'post'); h.u = G.st.u + h.r + __ra.RA.P.R + .3; G.tr.haz = [h]; G.tr.gems = []; __ra.steer(0); }); await t.needs(() => __ra.G.nearRun === 1 || __ra.G.over, 6000, 'the ball never passed the pylon'); const a = await st(t); t.same([a.over, a.mult], [false, 1.25], 'the end, and the multiplier after a close call'); t.same((await t.text('#pops')) !== '', true, 'a word about it on screen');
      await t.eval(() => { const G = __ra.G; G.tr.haz = []; G.tr.gems = []; G.forceSteer = null; __ra.bot(true); }); await t.run(3700); t.same((await st(t)).mult, 1.25, 'the multiplier 3.7 seconds later'); await t.run(1300); const b = await st(t); t.check(b.mult < 1.24 && b.mult > 1, 'five seconds after the close call the multiplier is ' + b.mult); await t.eval(() => { __ra.G.mult = 1.01; }); await t.run(300); t.same((await st(t)).mult, 1, 'where it settles');
    },
    'a long Daily drop opens balls for good too, and a closed one can not be picked': async t => {
      const ball = n => `#balls button:nth-of-type(${n})`; await t.press(ball(3)); t.same(await t.eval(() => __ra.save.ball), 'lapis', 'the ball after pressing a closed one'); t.check((await t.text('#ballNote')).includes('1,000 m'), 'the note under the balls: ' + await t.text('#ballNote'));
      await t.press('#dayBtn'); await t.eval(() => { __ra.G.startS -= 1100; }); await offTheEdge(t); await t.press('#oMenu'); t.check(!await t.seen(ball(3) + '.lock') && await t.seen(ball(4) + '.lock'), 'a Daily drop of 1,100 m should open the third ball and not the fourth'); await t.press(ball(3)); await t.load(true); t.same([await t.eval(() => __ra.save.ball), await t.eval(n => document.querySelector(n).getAttribute('aria-pressed'), ball(3))], ['glacier', 'true'], 'the ball after opening the game again');
    },
    'shards add up over runs, and the best score is its own': async t => {
      const run = async (n, score) => { await t.eval(n => { const G = __ra.G, s = G.st.s + 25; __ra.steer(0); G.tr.gems = Array.from({ length: n }, (_, k) => ({ s: s + k * 5, u: G.st.u, dy: .55, got: false })); }, n); await t.needs(n => __ra.G.gemsRun === n, 6000, `the ball did not take the ${n} shards`, n); await t.eval(score => { __ra.G.forceSteer = null; __ra.G.score += score; }, score); await offTheEdge(t); const s = Math.floor((await st(t)).score); t.same([await t.text('#oGems'), +(await t.text('#oScore')).replace(/\D/g, '')], [String(n), s], 'shards and score at the end'); return s; };
      await t.press('#runBtn'); const a = await run(2, 5000); await t.press('#again'); await run(3, 0); await t.press('#oMenu'); const menu = async () => [await t.text('#bGems'), +(await t.text('#bScore')).replace(/\D/g, ''), await t.text('#bRuns')]; t.same(await menu(), ['5', a, '2'], 'shards, best score and runs on the menu'); await t.load(true); t.same(await menu(), ['5', a, '2'], 'the same after opening the game again');
    },
    'R starts again at once, Space after the end, and Escape goes back to the title': async t => {
      await t.press('#runBtn'); await t.run(1200); const a = await st(t); t.check(a.d > 15, 'the ball is not rolling'); await t.key('r'); const b = await st(t); t.check(b.d < 5 && b.score < 5 && !b.over && b.seed !== a.seed, `after R the ball is at ${b.d.toFixed(1)} m, on ${b.seed === a.seed ? 'the same' : 'a new'} course`); await offTheEdge(t); await t.key(' '); const c = await st(t); t.check(c.d < 5 && !c.over && !await t.seen('#over'), 'Space after the end did not start a new run');
      await offTheEdge(t); await t.key('Escape'); t.same([(await st(t)).mode, await t.seen('#menu'), await t.text('#bRuns')], ['menu', true, '3'], 'the title after Escape, and the runs counted there');
    },
  },
  breaks: [
    { name: 'the best is not kept', find: 'if (d > save.od.bestD) { save.od.bestD = d; newBest = true; }', put: '', test: 'over the edge ends the run, and the best is kept' },
    { name: 'pylons do nothing', find: "post: 'Hit a pylon'", put: "post: 'Fell off the skyway'", test: 'a pylon ends the run' },
    { name: 'shards are worth nothing', find: 'bumpMult(0.1);', put: '', test: 'shards and close calls raise what every metre is worth' },
    { name: 'the multiplier does not count', find: 'G.score += (st.s - ds0) * G.mult;', put: 'G.score += (st.s - ds0);', test: 'shards and close calls raise what every metre is worth' },
    { name: 'balls never open', find: 'const ballOpen = b => topD() >= b.at;', put: 'const ballOpen = b => b.at === 0;', test: 'a 500 m run opens the Flare ball for good' },
    { name: 'the Daily drop is a new course every time', find: 'daily ? dailySeed(todayKey()) :', put: '', test: 'the Daily drop is one course for the day, with its own best' },
    { name: 'a close call is worth nothing', find: 'G.nearRun++; bumpMult(0.25);', put: 'G.nearRun++;', test: 'a close call is worth a quarter, and settles back after four seconds' },
    { name: 'the multiplier never settles', find: 'if (G.multT > 4 && G.mult > 1)', put: 'if (false)', test: 'a close call is worth a quarter, and settles back after four seconds' },
    { name: 'a Daily drop opens no balls', find: 'if (G.daily && d > save.od.bestD) save.od.bestD = d;', put: '', test: 'a long Daily drop opens balls for good too, and a closed one can not be picked' },
    { name: 'closed balls can be picked', find: 'if (!ballOpen(b)) { AU', put: 'if (false) { AU', test: 'a long Daily drop opens balls for good too, and a closed one can not be picked' },
    { name: 'shards are not kept', find: 'save.gems += G.gemsRun;', put: '', test: 'shards add up over runs, and the best score is its own' },
    { name: 'the last score becomes the best', find: 'if (sc > save.od.best) save.od.best = sc;', put: 'save.od.best = sc;', test: 'shards add up over runs, and the best score is its own' },
    { name: 'R does nothing', find: "if (G.mode === 'run' && !G.over && !G.paused && c === 'KeyR') { restart(); return; }", put: '', test: 'R starts again at once, Space after the end, and Escape goes back to the title' },
    { name: 'Escape after the end does nothing', find: "if (G.mode === 'run' && G.over) { toMenu(); return; }", put: '', test: 'R starts again at once, Space after the end, and Escape goes back to the title' },
    { name: 'the pause does not stop the ball', find: 'G.paused = true; AU.stopMusic();', put: 'AU.stopMusic();' },
    { name: 'the save is read as empty', find: "if (s && typeof s === 'object' && s.v === 1) {", put: 'if (false) {' },
  ],
};
