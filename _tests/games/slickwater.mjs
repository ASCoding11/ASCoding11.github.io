// Grand Burglary (the folder is slickwater): open to everyone since January 2027. The game's own checks (slickwater/tests/) go much deeper; these are the site's.
const flags = o => ({ 'slickwater:preview': '1', 'slickwater:note': '2', 'slickwater:settings': '{"quality":"low"}', ...o });
const save = o => ({ 'slickwater:save': JSON.stringify({ v: 1, done: {}, cash: 0, ...o }) });
const free = () => RP.G.running && !RP.G.paused && !RP.G.over && !RP.G.loading && !document.querySelector('.screen:not([hidden])');
// from the title into the first job, past any scene that holds you
const skip = async t => { for (let i = 0; i < 12 && await t.eval(() => !!(RP.Talk.scene() || RP.Talk.slide())); i++) { await t.key(' ', 60); await t.run(900); } };
const play = async t => { await t.press('#btnPlay'); if (await t.eval(() => !RP.G.running)) await t.press('#btnPlay'); await t.needs(free, 60000, 'New game did not start'); await t.run(1500); await skip(t); };

export default {
  limit: 900, // (without a graphics card its first picture takes half a minute, more on a busy machine)
  sizes: ['computer', 'sideways'], flags: flags(),
  ready: () => window.__ready && !document.querySelector('#ls'),
  start: play, playing: free,
  now: () => [RP.G.time.toFixed(1), RP.G.player.pos.x.toFixed(1), RP.G.player.pos.z.toFixed(1)],
  play: async t => {
    const at = () => t.eval(() => [RP.G.player.pos.x, RP.G.player.pos.z]), p = await at();
    if (t.touch) await t.drag(150, 250, 150, 190, 2500); else await t.key('w', 2500);
    const q = await at(); t.check(Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.5, 'the player did not move'); await skip(t);
  },
  pause: t => (t.touch ? t.press('#tPause') : t.key('Escape')), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#pResume'),
  more: t => (t.touch ? t.drag(150, 250, 190, 210, 1200) : t.key('s', 1200)),
  restart: async t => { await (t.touch ? t.press('#tPause') : t.key('Escape')); await t.press('#pQuit'); await t.fits('the title'); await play(t); },
  fresh: () => !!RP.Run.cur && RP.Run.cur.id === 'borrowed-time' && RP.Run.cur.step === 0,
  saves: ['slickwater:save'], saved: () => [RP.save.cash || 0, Object.keys((RP.save.story || {}).done || {})],

  rules: {
    'a scene that holds you: the start says who is who by itself and Space goes on; later Space shows the important part on a slide, and Space again leaves the scene': async t => {
      const clock = () => t.eval(() => RP.G.time), slide = () => RP.Talk.slide(), gone = () => !RP.Talk.slide() && !RP.Story.locked;
      const reads = async what => { t.check((await t.text('#slide section')).length > 20, what + ' says nothing'); await t.fits(what); const a = await clock(); await t.run(2000); t.same(await clock(), a, 'the clock of the world during ' + what); };
      // the first scene: its slide comes by itself, then the scene is watched as usual, and may be left
      await t.press('#btnPlay'); await t.needs(free, 60000, 'New game did not start'); await t.needs(slide, 30000, 'the start does not say who is who'); const step = await t.eval(() => RP.Run.cur.step); await reads('the slide at the start');
      await t.key(' ', 60); await t.needs(() => !RP.Talk.slide(), 1500, 'Space did not close the slide at the start'); await t.run(800); t.check(await t.eval(() => !!RP.Talk.scene()), 'the first scene did not go on after its slide');
      await t.key(' ', 60); await t.needs(gone, 8000, 'Space did not leave the first scene'); t.check(await t.eval(k => RP.Run.cur && RP.Run.cur.id === 'borrowed-time' && RP.Run.cur.step >= k, step), 'the skip went back in the job');
      // the job's last scene has none by itself: Space brings it, and what the scene does is still done
      await t.eval(() => RP.Run.start('borrowed-time', RP.missions.list['borrowed-time'].steps.length - 1)); await t.needs(() => !!RP.Talk.scene(), 60000, 'the last scene does not hold you'); await t.run(1500); t.check(!await t.eval(slide), 'a slide nobody asked for');
      await t.key(' ', 60); await t.needs(slide, 1500, 'Space in a scene brought no slide'); await t.run(400); await reads('the slide');
      await t.key(' ', 60); await t.needs(() => !!RP.Talk.choice, 8000, 'the skip did not stop at the question'); await t.run(600); await t.key('1', 60); await t.needs(() => !RP.Talk.choice, 2000, '1 did not answer'); await t.run(300);
      await t.key(' ', 60); await t.needs(slide, 1500, 'the rest of the scene has no slide'); await t.run(400); await t.key(' ', 60); await t.needs(() => !!RP.save.story.done['borrowed-time'], 30000, 'the job was not done after the skip');
    },
    'a save of the first version opens, and nothing in it is lost': { spec: { flags: flags(save({ cash: 730, missions: { 'borrowed-time': { done: true, best: 88 } }, orders: 3, gold: { 'borrowed-time': 1 }, garage: { owned: { car: [1, 3] }, worn: { car: 3 } } })) }, test: async t => {
      await play(t); await t.key('w', 1500); await t.key('Escape'); await t.needs(() => !document.querySelector('#pause').hidden, 3000, 'it did not pause'); const s = JSON.parse((await t.store())['slickwater:save']);
      t.same([s.missions, s.orders, s.gold, s.garage.owned, s.garage.worn], [{ 'borrowed-time': { done: true, best: 88 } }, 3, { 'borrowed-time': 1 }, { car: [1, 3] }, { car: 3 }], 'what the first version had saved');
    } },
    'a job that goes wrong: the reason is on the screen, and Try again puts you back in it, alive': async t => {
      await play(t); const was = await t.eval(() => [RP.Run.cur.id, RP.Run.cp.step]); await t.eval(() => { RP.G.player.hp = 12; RP.Run.fail('They saw you'); }); await t.needs(() => !document.querySelector('#results').hidden, 5000, 'no screen after the job went wrong');
      t.check((await t.text('#resName')).length > 3, 'it does not say why'); await t.fits('the lost job'); await t.press('#resRetry'); await t.needs(free, 60000, 'Try again did not start'); await t.run(500); t.same(await t.eval(() => [RP.Run.cur && RP.Run.cur.id, RP.Run.cur && RP.Run.cur.step]), was, 'the job and its step'); t.check(await t.eval(() => RP.G.player.alive && RP.G.player.hp >= 60), 'you came back hurt');
    },
    'a job done pays, opens the next one, and all of it is there after the page is opened again': async t => {
      await play(t); const pay = await t.eval(() => { const L = RP.missions.list['borrowed-time'], n = L.steps.length - 1, c0 = RP.save.cash || 0; RP.Run.start('borrowed-time', n); const s = L.steps[n], old = s.check; s.check = () => { s.check = old; return true; }; return [c0, L.pay]; });
      await t.needs(() => !!RP.save.story.done['borrowed-time'], 30000, 'the job is not done'); await t.run(800); t.same(await t.eval(() => RP.save.cash), pay[0] + pay[1], 'the money after the job'); t.check(await t.eval(() => RP.Run.open(RP.missions.order[1])), 'the next job is still shut');
      await t.load(true); t.same(await t.eval(() => [RP.save.cash, Object.keys(RP.save.story.done)]), [pay[0] + pay[1], ['borrowed-time']], 'the money and the job after opening the page again');
    },
    'the page closed in the middle of a job: Continue goes on there, with your money': { spec: { flags: flags(save({ cash: 500 })) }, test: async t => {
      await play(t); await t.eval(() => RP.Run.start('borrowed-time', 1)); await t.run(500); const was = await t.eval(() => { RP.Game.keep(); return [RP.Run.cur.id, RP.Run.cur.step, RP.save.cash]; }); t.same(was, ['borrowed-time', 1, 500], 'the job before the page is closed'); await t.load(true);   // (its second step: the first one looks the same as a job begun anew)
      t.check(await t.seen('#btnGoOn'), 'no Continue on the title'); await t.press('#btnGoOn'); await t.needs(free, 60000, 'Continue did not start'); await t.run(500); t.same(await t.eval(() => [RP.Run.cur && RP.Run.cur.id, RP.Run.cur && RP.Run.cur.step, RP.save.cash]), was, 'the job, its step and the money');
    } }
  },
  breaks: [
    { name: 'Space does nothing in a scene', file: 'js/story/skip.js', find: 'T.short = function', put: 'T.short = function () { return false; }; T.short0 = function', test: 'a scene that holds you: the start says who is who by itself and Space goes on; later Space shows the important part on a slide, and Space again leaves the scene' },
    { name: 'Try again begins somewhere else', file: 'js/missions.js', find: 'step: c ? c.step : 0, cp: c', put: 'step: (c ? c.step : 0) + 1, cp: c', test: 'a job that goes wrong: the reason is on the screen, and Try again puts you back in it, alive' },
    { name: 'a job pays nothing', file: 'js/missions.js', find: 'if (pay) RP.Cash.add(pay, d.title);', put: '', test: 'a job done pays, opens the next one, and all of it is there after the page is opened again' },
    { name: 'nothing is saved', file: 'js/core.js', find: 'RP.writeSave = function () { try', put: 'RP.writeSave = function () { return; try', test: 'the page closed in the middle of a job: Continue goes on there, with your money' }
  ]
};
