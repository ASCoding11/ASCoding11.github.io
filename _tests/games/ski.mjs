// Powder Flip
const go = async (t, label) => { await t.needs(l => { const b = [...document.querySelectorAll('#ui button')].find(b => !b.disabled && b.textContent.trim().startsWith(l)); document.querySelectorAll('[data-t]').forEach(x => x.removeAttribute('data-t')); if (b) b.setAttribute('data-t', '1'); return !!b; }, 5000, `no button “${label}”`, label); await t.press('[data-t]'); };
const ride = async (t, label = 'Ride') => { await go(t, label); await t.needs(() => __pf.mode === 'play' && __pf.S.t > 0, 5000, 'the run never started'); };
// 300 m down on the safe line, about to land from a jump, turned this far (whole turns)
const jump = (t, flip, spin = 0) => t.eval(([flip, spin]) => { __pf.jump(300 + (__pf.at = (__pf.at || 0) + 40)); const S = __pf.S, M = __pf.M; S.vx = 0; S.vd = 18; S.vh = 18; S.vy = -1; S.y = M.surface(S.x, S.d) + 1.5; Object.assign(S, { g: false, rail: null, air: 1, hi: 2, y0: S.y, flip: flip * Math.PI * 2, spin: spin * Math.PI * 2, ws: 0, wf: 0, grab: null, grabT: 0, grabs: {}, swIn: 0, sw: 0, wob: 0, ix: 0, iy: 0, kx: 0, ky: 0 }); }, [flip, spin]);
const landed = async t => { await t.needs(() => __pf.S.g || __pf.S.over, 3000, 'the skier never came down'); await t.run(60); };
const fall = async t => { await jump(t, -.6); await t.needs(() => __pf.mode === 'over', 6000, 'landing on your head does not end the run'); };
const digits = s => +s.replace(/\D/g, '');

export default {
  ready: () => window.__pf && __pf.mode === 'title',
  start: t => go(t, 'Ride'), playing: () => __pf.mode === 'play' && !__pf.S.over,
  now: () => [__pf.S.d.toFixed(2), __pf.S.x.toFixed(2)],
  play: async t => { await t.run(500); const x = await t.eval(() => __pf.S.x); if (t.touch) await t.drag(90, 500, 150, 500, 700); else await t.key('ArrowRight', 700); const y = await t.eval(() => __pf.S.x); t.check(y > x + .1, `carving right went from ${x.toFixed(2)} to ${y.toFixed(2)}`); await t.run(500); },
  pause: t => (t.touch ? t.press('#pauseb') : t.key('Escape')), paused: () => __pf.mode === 'pause', resume: t => go(t, 'Keep riding'),
  more: t => t.run(600),
  restart: async t => { await (t.touch ? t.press('#pauseb') : t.key('Escape')); await go(t, 'Start again'); }, fresh: () => __pf.S.t < .5 && __pf.S.score < 20,
  toSave: async t => { await fall(t); await t.fits('the end of a run'); },
  saves: ['powderflip:v1'], saved: () => [__pf.save.best, __pf.save.runs, __pf.save.done],

  rules: {
    'a trick landed straight scores and raises the multiplier; the same again is worth less': async t => {
      await ride(t); const pts = async () => { await jump(t, -1); await landed(t); return +(/\+([\d,]+)/.exec(await t.text('#trick')) || [0, '0'])[1].replace(/,/g, ''); }, one = await pts(); t.check(/^Backflip ?Stomped/.test(await t.text('#trick')), 'landing a backflip says: ' + await t.text('#trick')); t.check(one > 600 && one < 760, 'a stomped backflip (450 and the air, a quarter more for the landing) is worth ' + one); t.same(await t.eval(() => __pf.S.mult), 2, 'the multiplier after one trick');
      const two = await pts(); t.check(Math.abs(two / one - 1.4) < .1, `the same again at ×2 is worth ${two}, not 0.7 × 2 of ${one}`); await t.run(9000); t.same(await t.eval(() => __pf.S.over || __pf.S.mult), 1, 'the multiplier some seconds later');
    },
    'a fall ends the run, and the best is kept': async t => {
      await ride(t); await t.eval(() => { __pf.S.score = 2500; }); await fall(t); const a = digits(await t.text('#ui .big')); t.same(await t.text('#ui .why'), 'Not enough flip', 'the end'); t.check(a >= 2500 && a < 3000, 'the score at the end is ' + a); await ride(t, 'Ride again'); await fall(t); const b = digits(await t.text('#ui .big')); t.check(b < a, 'the second run started with points'); t.same(await t.text('#ui .note'), 'Best ' + (await t.eval(n => (window.BackRoomLang ? BackRoomLang.num(n) : String(n)), a)), 'the best after a worse run');
      await t.load(true); await ride(t); await fall(t); t.same(digits(await t.text('#ui .note')), a, 'the best after opening the game again'); t.same(await t.eval(() => __pf.save.runs), 3, 'runs counted');
    },
    'three goals unlock new skis, for good': async t => {
      await go(t, 'Skier'); await go(t, 'Skis'); t.check(await t.eval(() => document.querySelector('#ui .items button:nth-child(2)').disabled), 'the second skis are open from the start'); await go(t, 'Ride'); await t.run(400); await jump(t, 0, 1); await landed(t); await jump(t, -1); await landed(t); t.same(await t.eval(() => Object.keys(__pf.save.done).sort()), ['back1', 'spin360'], 'the goals done after a 360 and a backflip'); await t.eval(() => { __pf.jump(700); __pf.S.dist = 700; }); await t.run(400); await fall(t);
      t.check(/Unlocked: /.test(await t.text('#ui .panel')), 'the end of the run does not say what was unlocked'); await t.load(true); await go(t, 'Skier'); await go(t, 'Skis'); await t.press('#ui .items button:nth-child(2)'); await t.load(true); t.same(await t.eval(() => __pf.save.kit.s), 1, 'the skis picked, after opening the game again');
    },
    'the Daily mountain is the same all day, with its own best': async t => {
      await go(t, 'Daily mountain'); await ride(t, 'Ride today'); const shape = () => t.eval(() => { __pf.M.ensure(500); return [100, 250, 400].map(d => [__pf.M.at(__pf.M.L, d).toFixed(3), __pf.M.surface(0, d).toFixed(3)]); }), a = await shape(); await t.eval(() => { __pf.S.score = 1500; }); await fall(t); const n = digits(await t.text('#ui .big')); await ride(t, 'Ride again'); t.same(await shape(), a, 'the mountain of the second go'); await t.load(true); t.same(digits(await t.text('#ui .act .b2')), n, 'today’s best on the menu');
    },
  },
  breaks: [
    { name: 'the same trick is worth as much every time', file: 'js/core.js', find: '[1, 0.7, 0.5, 0.35, 0.25]', put: '[1, 1, 1, 1, 1]', test: 'a trick landed straight scores and raises the multiplier; the same again is worth less' },
    { name: 'landing on your head is fine', file: 'js/core.js', find: 'if (big && (fe > P.CRASH_F', put: 'if (big && (false', test: 'a fall ends the run, and the best is kept' },
    { name: 'any run is the best', file: 'js/game.js', find: 'if (run.newS) save.best.s = s;', put: 'save.best.s = s;', test: 'a fall ends the run, and the best is kept' },
    { name: 'goals are not kept', file: 'js/game.js', find: 'save.done[g.id] = 1; run.did.push(g.id);', put: 'run.did.push(g.id);', test: 'three goals unlock new skis, for good' },
    { name: 'the Daily mountain is a new one every time', file: 'js/game.js', find: 'daily ? PF.Board.seed(daily) :', put: '', test: 'the Daily mountain is the same all day, with its own best' },
    { name: 'the pause does not stop the run', file: 'js/game.js', find: "mode = 'pause'; A.hold(true);", put: "A.hold(true);" },
    { name: 'the save is read as empty', file: 'js/game.js', find: 'if (o && o.v === 1)', put: 'if (false)' },
  ],
};
