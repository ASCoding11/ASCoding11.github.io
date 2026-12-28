// Stringwatch
const begin = async (t, n = 1) => { await t.eval(n => __sw.startNight(n), n); await t.run(100); await t.eval(() => { for (const k in __sw.TH) { __sw.TH[k].rate = 0; __sw.TH[k].m = 0; } }); };
const lost = () => __sw.S.mode === 'lost' && !document.querySelector('#res').hidden, won = () => __sw.S.mode === 'won' && !document.querySelector('#res').hidden;
// this puppet in its doorway (or the vent), about to come in
const atDoor = (t, id, wait = 1) => t.eval(([id, wait]) => { const h = __sw.TH[id]; h.i = h.route.length - 1; h.wait = wait; h.bell = 1; __sw.place(id); }, [id, wait]);
// from the note before a night to its morning
const toMorning = async t => { await t.press('#bClockIn'); await t.needs(() => __sw.S.mode === 'play', 3000, 'the night did not start'); await t.eval(() => { __sw.S.t = 269; }); await t.needs(won, 4000, 'no morning at six'); };
const ALONE = 'only one puppet at a time comes to a doorway, so a bang means it is clear', ENCORE = 'the fifth night opens the Encore, and an earlier night played again takes nothing away', BOX = 'when the box is empty the shutter on the side he drags himself to stops the Prompter, the other one does not', DAWN = 'six o’clock saves you in the dark too, though nothing works any more', HARDER = 'later nights and later hours are harder, and the crank makes everyone restless';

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
    [ENCORE]: { spec: { flags: { 'stringwatch-night': '5', 'stringwatch-best': '4' } }, test: async t => {
      const kept = () => t.eval(() => [localStorage['stringwatch-night'], localStorage['stringwatch-best']]), encore = () => t.seen('#nights button:nth-child(6)'); t.same(await encore(), false, 'the Encore on the menu before the fifth night is won'); await t.press('#bStart'); t.same(await t.eval(() => __sw.S.night), 5, 'the night that opens'); await toMorning(t); t.same(await kept(), ['6', '5'], 'nights open and furthest night after the fifth');
      await t.press('#bNext'); await toMorning(t); t.same([await t.eval(() => __sw.S.night), await t.seen('#bNext'), await kept()], [6, false, ['6', '6']], 'the night after the fifth, a button for the next one, and what is kept');
      await t.press('#bMenu'); await t.load(true); t.same(await encore(), true, 'the Encore on the menu after opening the game again'); await t.press('#nights button:nth-child(2)'); await t.press('#bStart'); await toMorning(t); t.same([await t.eval(() => __sw.S.night), await kept()], [2, ['6', '6']], 'the night picked, and what is kept after it'); await t.press('#bNext'); t.same(await t.eval(() => __sw.S.night), 3, 'the night after the second');
    } },
    [BOX]: { spec: { flags: { 'stringwatch-captions': '1' } }, test: async t => {
      // the box is empty and he sets off: says to which side, once the caption has said so too
      const off = async () => { await t.eval(() => { const p = __sw.TH.prom; p.st = 3; p.m = 9; __sw.place('prom'); }); await t.run(100); const [run, side, cue] = await t.eval(() => [__sw.TH.prom.run, __sw.TH.prom.side, document.querySelector('#cue').className.split(' ')]); t.need(run > 2, 'he never set off'); t.same(cue, ['on', side < 0 ? 'l' : 'r'], 'the side in the caption'); return side; };
      await begin(t, 3); const key = await off() < 0 ? 'q' : 'e', p = await t.eval(() => __sw.S.power); await t.key(key, 50); await t.run(4000); const [mode, st, q] = await t.eval(() => [__sw.S.mode, __sw.TH.prom.st, __sw.S.power]); t.same([mode, st], ['play', 0], 'the night, and the Prompter, after four seconds behind the right shutter'); t.check(p - q > 2 && p - q < 4, `his blows took ${(p - q).toFixed(1)}% of the battery`);
      await t.key(key, 50); await t.key(await off() < 0 ? 'e' : 'q', 50); await t.needs(lost, 9000, 'the wrong shutter was down and he never came in'); t.same(await t.eval(() => __sw.S.cause), 'prom', 'who caught you');
    } },
    [ALONE]: async t => {
      // the Prompter due ten times with somebody already waiting in one doorway: he always runs at the other
      for (const [id, side] of [['vell', -1], ['pir', 1]]) {
        await begin(t, 3); await atDoor(t, id, 60); const sides = [];
        for (let i = 0; i < 10; i++) { await t.eval(() => { const p = __sw.TH.prom; p.run = 0; p.st = 3; p.m = 9; }); await t.run(50); sides.push(await t.eval(() => __sw.TH.prom.run > 0 && __sw.TH.prom.side)); }
        t.same(sides, Array(10).fill(-side), `the sides he ran at with ${id} in a doorway`);
      }
      // somebody in both: he stays where he is
      await begin(t, 3); await atDoor(t, 'vell', 60); await atDoor(t, 'pir', 60); await t.eval(() => { const p = __sw.TH.prom; p.st = 3; p.m = 9; }); await t.run(100); t.same(await t.eval(() => __sw.TH.prom.run), 0, 'his run with both doorways taken');
      // he is on his way: the one in the near hall on that side waits until he has been
      await begin(t, 3); await t.eval(() => { const p = __sw.TH.prom; p.st = 3; p.m = 9; }); await t.run(50); const side = await t.eval(() => __sw.TH.prom.side), id = side < 0 ? 'vell' : 'pir'; await t.key(side < 0 ? 'q' : 'e', 50);
      await t.eval(id => { const h = __sw.TH[id]; h.i = h.route.length - 2; h.m = 9; __sw.place(id); }, id); const i = await t.eval(id => __sw.TH[id].i, id);
      await t.run(1500); t.same(await t.eval(id => [__sw.TH.prom.run > 0, __sw.TH[id].i], id), [true, i], `${id} while the Prompter runs`);
      await t.needs(() => !__sw.TH.prom.run, 4000, 'he never reached the shutter'); await t.eval(id => { __sw.TH[id].m = 9; }, id); await t.run(100); t.same(await t.eval(id => __sw.TH[id].i, id), i + 1, `${id} once he has gone`);
    },
    [DAWN]: async t => {
      await begin(t, 2); await t.key('q', 50); await t.eval(() => { __sw.S.power = 0.05; __sw.S.t = 264; }); await t.needs(() => __sw.S.out, 1500, 'the power never ran out'); for (const k of ['q', 'e', 'w', 's']) await t.key(k, 50); await t.page.keyboard.down('a'); await t.run(50); t.same(await t.eval(() => { const S = __sw.S; return [S.doorL, S.doorR, S.vent, S.cams, S.lightL]; }), [false, false, false, false, false], 'shutters, vent, cameras and light without power'); await t.page.keyboard.up('a');
      await t.needs(won, 8000, 'six o’clock came in the dark and the night went on'); t.check(/\b0%/.test(await t.text('#resTip')), 'the results do not say the battery is empty: ' + await t.text('#resTip')); t.same(await t.eval(() => localStorage['stringwatch-night']), '3', 'nights open');
    },
    [HARDER]: async t => {
      // how restless the four get in three seconds of this night, and what it takes from the battery
      const night = async (n, hour = 0, key) => { await t.eval(([n, hour]) => { __sw.startNight(n); __sw.S.t = hour * 45 + 1; __sw.S.power = 50; for (const k in __sw.TH) __sw.TH[k].need = 9; }, [n, hour]); if (key) await t.key(key, 3000); else await t.run(3000); return t.eval(hour => [['vell', 'pir', 'gully', 'prom'].map(k => +__sw.TH[k].m.toFixed(3)), (50 - __sw.S.power) / (__sw.S.t - hour * 45 - 1)], hour); };
      const all = []; for (let n = 1; n <= 6; n++) all.push(await night(n)); const list = JSON.stringify(all.map(a => a[0])); t.same(all.slice(0, 3).map(a => a[0].map(m => m > 0)), [[true, true, false, false], [true, true, true, false], [true, true, true, true]], 'who stirs on the first three nights');
      t.check(all.every((a, i) => !i || a[0].every((m, k) => m > all[i - 1][0][k] || (!m && i < 3))), 'a later night is not livelier than the one before: ' + list); t.check(all.every((a, i) => !i || a[1] > all[i - 1][1]), 'a later night does not take more from the battery, in % a second: ' + all.map(a => a[1].toFixed(3)));
      const [late] = await night(3, 5), [loud] = await night(3, 0, 'c'), calm = all[2][0]; t.check(late.every((m, k) => m > calm[k] * 1.2), `at five they are as restless as at midnight: ${late}, ${calm}`); t.check(loud.every((m, k) => m > calm[k] * 1.4), `the crank makes nobody restless: ${loud}, ${calm}`);
    },
  },
  breaks: [
    { name: 'the Encore never opens', find: 'if (n < 6 && n + 1 > unlocked)', put: 'if (n < 5 && n + 1 > unlocked)', test: ENCORE },
    { name: 'an earlier night lowers the furthest', find: 'if (n > best) {', put: 'if (true) {', test: ENCORE },
    { name: 'the night picked is not the one played', find: 'pick = k; buildNights();', put: 'buildNights();', test: ENCORE },
    { name: 'the Prompter runs at a doorway somebody is standing in', find: 'if (sideBusy(p.side = Math.random() < .5 ? -1 : 1) && sideBusy(p.side = -p.side)) p.need', put: 'if (sideBusy(p.side = Math.random() < .5 ? -1 : 1) && false) p.need', test: ALONE },
    { name: 'somebody walks up while the Prompter runs at that door', find: 'if (TH.prom.run && TH.prom.side === th.side', put: 'if (false && TH.prom.side === th.side', test: ALONE },
    { name: 'any shutter stops the Prompter', find: 'if (p.side < 0 ? S.doorL : S.doorR) {', put: 'if (S.doorL || S.doorR) {', test: BOX },
    { name: 'no shutter stops the Prompter', find: 'if (p.side < 0 ? S.doorL : S.doorR) {', put: 'if (false) {', test: BOX },
    { name: 'the caption names the wrong side', find: "cue('Dragging', p.side, p.run)", put: "cue('Dragging', -p.side, p.run)", test: BOX },
    { name: 'no morning in the dark', find: 'if (S.t >= HOUR * 6) {', put: 'if (!S.out && S.t >= HOUR * 6) {', test: DAWN },
    { name: 'the booth works without power', find: "return S.mode === 'play' && !S.out;", put: "return S.mode === 'play';", test: DAWN },
    { name: 'every night is like the first', find: 'var a = NIGHTS[S.night];', put: 'var a = NIGHTS[1];', test: HARDER },
    { name: 'every night takes as much power', find: 'usage() * DRAIN[S.night]', put: 'usage() * DRAIN[1]', test: HARDER },
    { name: 'the hours change nothing', find: 'ramp = 1 + .1 * hour;', put: 'ramp = 1;', test: HARDER },
    { name: 'nobody hears the crank', find: 'S.crank ? NOISE : 1', put: '1', test: HARDER },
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
