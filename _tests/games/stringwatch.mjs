// Stringwatch
const begin = async (t, n = 1) => { await t.eval(n => __sw.startNight(n), n); await t.run(100); await t.eval(() => { for (const k in __sw.TH) { __sw.TH[k].rate = 0; __sw.TH[k].m = 0; } }); };
const lost = () => __sw.S.mode === 'lost' && !document.querySelector('#res').hidden, won = () => __sw.S.mode === 'won' && !document.querySelector('#res').hidden;
// this puppet in its doorway (or the vent), about to come in
const atDoor = (t, id, wait = 1) => t.eval(([id, wait]) => { const h = __sw.TH[id]; h.i = h.route.length - 1; h.wait = wait; h.bell = 1; __sw.place(id); }, [id, wait]);

export default {
  ready: () => window.__sw && __sw.ready && !document.querySelector('#title').hidden,
  start: async t => { await t.press('#bStart'); await t.press('#bClockIn'); },
  playing: () => __sw.S.mode === 'play' && document.querySelector('#pause').hidden,
  now: () => [__sw.S.t.toFixed(1), __sw.S.power.toFixed(2), __sw.S.doorL, __sw.S.cams],
  play: async t => {
    const s = () => [__sw.S.doorL, __sw.S.doorR, __sw.S.vent, __sw.S.cams, __sw.S.cam]; if (t.touch) { await t.press('#bDL'); await t.press('#bV'); } else { await t.key('q', 50); await t.key('w', 50); } await t.run(300); t.same((await t.eval(s)).slice(0, 4), [true, false, true, false], 'left shutter, right shutter, vent and cameras');
    if (t.touch) { await t.press('#bDL'); await t.press('#bV'); await t.press('#bCams'); } else { await t.key('q', 50); await t.key('w', 50); await t.key('s', 50); await t.key('4', 50); } await t.run(500); t.same((await t.eval(s)).slice(0, 4), [false, false, false, true], 'and after the second press, with the cameras up'); await t.fits('the cameras'); if (t.touch) await t.press('#bCams'); else await t.key('s', 50);
  },
  pause: t => (t.touch ? t.press('#bPause') : t.key('Escape')), paused: () => __sw.S.mode === 'paused', resume: t => t.press('#bResume'),
  more: async t => { if (t.touch) { const [x, y] = await t.mid('#bLL'); await t.drag(x, y, x, y, 400); } else await t.key('a', 400); },
  // to six in the morning, and the next night
  restart: async t => { await t.eval(() => { __sw.S.t = 269; }); await t.needs(won, 4000, 'no morning at six'); await t.fits('the results'); await t.press('#bNext'); await t.press('#bClockIn'); },
  fresh: () => __sw.S.night === 2 && __sw.S.t < 2 && __sw.S.power > 99,
  saves: ['stringwatch-night', 'stringwatch-best'], saved: () => [localStorage['stringwatch-night'], localStorage['stringwatch-best']],

  rules: {
    'six o’clock ends the night and opens the next one': async t => {
      await t.press('#bStart'); t.same(await t.text('#introH'), 'Night 112 AM', 'the note before the night'); await t.press('#bClockIn'); await t.run(200); await t.eval(() => { __sw.S.t = 45 * 6 - 1; }); await t.needs(won, 4000, 'no morning at six'); t.same([await t.text('#resH'), await t.text('#resT')], ['Night 1 survived', '6 AM'], 'the results');
      await t.load(true); t.same([await t.text('#best'), await t.text('#bStart')], ['Furthest night survived: 1', 'Clock in · Night 2'], 'the menu afterwards'); t.same(await t.eval(() => [...document.querySelectorAll('#nights button')].map(b => b.disabled)), [false, false, true, true, true, true], 'which nights are shut');
    },
    'a shut shutter sends them back, an open one ends the night': async t => {
      await begin(t); await atDoor(t, 'vell'); await t.key('q', 50); await t.run(1300); t.same(await t.eval(() => [__sw.S.mode, __sw.TH.vell.i === 1 || __sw.TH.vell.i === 2]), ['play', true], 'after a wait behind the shut left shutter'); await atDoor(t, 'pir'); await t.run(1300); t.check(await t.eval(() => __sw.S.mode !== 'play'), 'she stood at the open right door and went away'); await t.needs(lost, 6000, 'no results after being caught');
      t.same([await t.text('#resH'), await t.text('#resP')], ['Caught', 'Pirouette danced in through the right door.'], 'the results'); t.same(await t.eval(() => [localStorage['stringwatch-night'] || null, localStorage['stringwatch-best'] || null]), [null, null], 'saved after a lost night'); await t.press('#bNext'); t.same(await t.text('#introH'), 'Night 112 AM', 'the night to try again');
    },
    'the vent cover keeps Gully out': async t => { await begin(t, 2); await atDoor(t, 'gully'); await t.key('w', 50); await t.run(1300); t.same(await t.eval(() => [__sw.S.mode, __sw.TH.gully.i]), ['play', 0], 'after a wait under the closed vent'); await t.key('w', 50); await atDoor(t, 'gully'); await t.needs(lost, 7000, 'he dropped out of the open vent and nothing happened'); t.same(await t.text('#resP'), 'Gully dropped out of the vent.', 'the words'); },
    'whoever is on the camera holds still': async t => {
      await begin(t); await t.eval(() => { __sw.TH.vell.rate = 0.55; }); await t.key('s', 50); await t.key('1', 50); await t.run(12000); t.same(await t.eval(() => [__sw.S.cam, __sw.TH.vell.i, __sw.TH.vell.m]), [1, 0, 0], 'the camera, where he stands and how restless he is after twelve seconds of watching'); await t.key('5', 50); await t.run(12000); const m = await t.eval(() => [__sw.TH.vell.i, __sw.TH.vell.m]); t.check(m[0] > 0 || m[1] > 0.7, `after twelve seconds on another camera he is at ${m}`);
    },
    'everything you switch on costs power, and none left ends the night': async t => {
      await begin(t); const used = async s => { const p = await t.eval(() => __sw.S.power); await t.run(s * 1000); return p - await t.eval(() => __sw.S.power); }; const near = (a, b) => Math.abs(a - b) < 0.02; let u = await used(5); t.check(near(u, 0.35), `five seconds with nothing on used ${u.toFixed(2)}%, not 0.35`); await t.key('q', 50); await t.key('e', 50); u = await used(5); t.check(near(u, 1.05), `with both shutters down ${u.toFixed(2)}%, not 1.05`);
      await t.key('q', 50); await t.key('e', 50); await t.eval(() => { __sw.S.power = 50; }); await t.key('c', 4000); const c = await t.eval(() => __sw.S.power); t.check(c > 53.9 && c < 54.8, `four seconds at the crank took the battery from 50 to ${c.toFixed(1)}`); await t.key('q', 50); await t.eval(() => { __sw.S.power = 0.05; }); await t.run(1500); t.same(await t.eval(() => [__sw.S.out, __sw.S.doorL]), [true, false], 'the power, and the left shutter, at 0%'); await t.needs(lost, 26000, 'in the dark for 26 seconds and nobody came'); t.same(await t.text('#resP'), 'The power ran out.', 'the words');
    },
    'Lights up sends the Prompter back into his box': async t => { await begin(t, 3); await t.eval(() => { __sw.TH.prom.st = 2; __sw.place('prom'); }); await t.key('s', 50); await t.key('8', 50); await t.run(200); const p = await t.eval(() => __sw.S.power); await t.press('#lightsUp'); await t.run(100); t.same(await t.eval(() => __sw.TH.prom.st), 0, 'how far out he is'); const q = p - await t.eval(() => __sw.S.power); t.check(q > 2.5 && q < 2.6, `it used ${q.toFixed(2)}% of the battery, not 2.5`); },
    'the pause stops the night': async t => { await begin(t); await t.key('Escape'); await t.needs(() => !document.querySelector('#pause').hidden, 500, 'no pause menu'); const a = await t.eval(() => [__sw.S.t, __sw.S.power]); await t.run(5000); t.same(await t.eval(() => [__sw.S.t, __sw.S.power]), a, 'the clock and the battery after five seconds of pause'); await t.press('#bResume'); await t.run(2000); t.check(await t.eval(a => __sw.S.t > a + 1.8, a[0]), 'the night did not go on after the pause'); },
  },
  breaks: [
    { name: 'one more game loop at every return', find: 'cancelAnimationFrame(raf); clearTimeout(soon);', put: '' },
    { name: 'the next night stays shut', find: "store.set('stringwatch-night', String(unlocked));", put: '', test: 'six o’clock ends the night and opens the next one' },
    { name: 'shutters stop nobody', find: 'if (th.side < 0 ? S.doorL : S.doorR) retreat(th, th.side); else {', put: '{', test: 'a shut shutter sends them back, an open one ends the night' },
    { name: 'nobody ever comes in', find: 'S.outCause = 0; caught(k);', put: 'retreat(th, th.side);', test: 'a shut shutter sends them back, an open one ends the night' },
    { name: 'the vent cover does nothing', find: "if (S.vent) retreat(g, 0); else {", put: '{', test: 'the vent cover keeps Gully out' },
    { name: 'watching does not help', find: 'if (S.cams && camOf(l) === S.cam) return;', put: '', test: 'whoever is on the camera holds still' },
    { name: 'the shutters use no power', find: 'return 1 + S.doorL + S.doorR', put: 'return 1', test: 'everything you switch on costs power, and none left ends the night' },
    { name: 'Lights up does nothing', find: 'if (p.st === 1 || p.st === 2) {', put: 'if (false) {', test: 'Lights up sends the Prompter back into his box' },
    { name: 'the pause does not stop the night', find: "S.mode = 'paused'; S.lightL", put: 'S.lightL', test: 'the pause stops the night' },
    { name: 'the furthest night is not kept', find: "store.set('stringwatch-best', String(best));", put: '', test: 'six o’clock ends the night and opens the next one' },
  ],
};
