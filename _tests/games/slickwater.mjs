// Grand Burglary (the folder is slickwater): an admin-only preview, held sideways on a phone
const play = t => t.press('.scr-title [data-act=play]');
const save = o => ({ 'slickwater:save': JSON.stringify({ v: 1, settings: {}, cash: 0, missions: {}, hints: { move: 1, jobs: 1, heat: 1, search: 1, drive: 1, map: 1, camera: 1, wreck: 1 }, ...o }) });
// stands beside the coupe of the first job and gets in, the way a player does
const steal = async t => {
  await t.eval(() => SW.player.place(SW.city.places.pier.x - 9, SW.city.places.pier.z, Math.PI / 2)); await t.key('w', 3200); await t.needs(() => SW.mission.active && SW.mission.active.id === 'borrowed-time', 3000, 'standing in the ring at the pier did not start the first job');
  await t.eval(() => { const v = SW.mission.ctx.state.coupe; SW.player.place(v.pos.x + Math.cos(v.yaw) * (v.width / 2 + 0.7), v.pos.z - Math.sin(v.yaw) * (v.width / 2 + 0.7), 0); }); await t.run(600); await t.key('e', 100);
  await t.needs(() => SW.player.mode === 'car' && SW.player.vehicle === SW.mission.ctx.state.coupe, 3000, 'E beside the coupe did not get you in');
};

export default {
  sizes: ['computer', 'sideways'], flags: { 'slickwater:preview': '1' },
  ready: () => window.__ready && !document.querySelector('#ls'),
  start: play, playing: () => SW.state === 'play',
  now: () => [SW.time.toFixed(1), SW.player.pos.x.toFixed(1), SW.player.pos.z.toFixed(1)],
  // on foot along the pier, then a look round
  play: async t => {
    const p = await t.eval(() => [SW.player.pos.x, SW.player.pos.z]);
    if (t.touch) { await t.drag(150, 250, 150, 190, 1800); await t.drag(560, 120, 640, 120, 500); } else { await t.key('w', 1800); await t.tapAt(683, 300); await t.page.mouse.move(800, 300); await t.run(500); }
    const q = await t.eval(() => [SW.player.pos.x, SW.player.pos.z]); t.check(Math.hypot(p[0] - q[0], p[1] - q[1]) > 2, 'the player did not walk');
  },
  pause: t => (t.touch ? t.press('.b-pause') : t.key('Escape')), paused: () => SW.state === 'pause', resume: t => t.press('.scr-pause [data-act=resume]'),
  more: t => (t.touch ? t.drag(150, 250, 190, 210, 900) : t.key('d', 900)),
  restart: async t => { await (t.touch ? t.press('.b-pause') : t.key('Escape')); await t.press('.scr-pause [data-act=quit]'); await t.fits('the title'); await play(t); },
  fresh: () => SW.time < 2 && Math.hypot(SW.player.pos.x - SW.city.start.x, SW.player.pos.z - SW.city.start.z) < 1,
  toSave: async t => { await t.eval(() => { SW.mission.start('borrowed-time'); SW.mission.ctx.done(); }); await t.run(6000); },
  saves: ['slickwater:save'], saved: () => [SW.save.cash, SW.save.missions, SW.save.garage],

  rules: {
    'bringing the coupe home pays $400 and gives you a car': async t => {
      await play(t); await steal(t); await t.key('w', 4500); t.same(await t.eval(() => [SW.heat.level, SW.mission.phase]), [1, 'lose'], 'the heat and the job after driving off');
      const home = () => { const v = SW.player.vehicle, g = SW.city.places.garage; v.pos.x = g.x; v.pos.z = g.z; v.vel.set(0, 0, 0); };
      await t.eval(home); await t.run(300); t.check(await t.eval(() => !!SW.mission.active), 'the garage took the car with the Patrol still behind you');
      await t.eval(() => SW.heat.clear()); await t.eval(home); await t.needs(() => !document.querySelector('.scr-result').hidden, 3000, 'the coupe is at the garage and the job is not over');
      t.same([await t.text('.scr-result .kicker'), await t.text('.scr-result h2')], ['Job done', 'Borrowed Time'], 'the card'); const cash = await t.eval(() => SW.save.cash), prize = await t.eval(() => SW.mission.prize(SW.missions.get('borrowed-time')));
      t.same([cash, prize], [500, 100], 'cash: $400 and the first gold prize'); await t.load(true); await play(t); await t.run(300);
      t.same(await t.eval(() => [SW.player.cash, SW.garage.own && SW.garage.own.type, SW.mission.available().map(d => d.id).includes('lunch-rush'), SW.mission.available().map(d => d.id).includes('borrowed-time')]), [500, 'hatch', true, false], 'cash, your own car, the next job and the old one after opening the game again');
    },
    'caught: a fine, back at the depot, and the job from its start': { spec: { flags: { 'slickwater:preview': '1', ...save({ cash: 100 }) } }, test: async t => {
      await play(t); await steal(t); await t.key('w', 4500); await t.key('e', 100); await t.needs(() => SW.state === 'caught', 60000, 'a minute standing still with the Patrol called, and nobody came'); await t.fits('the caught screen');
      t.check((await t.text('.scr-caught .lost-note')).includes('Borrowed Time'), 'the screen does not name the job you lost'); await t.press('.scr-caught [data-act=again]'); await t.run(300);
      t.same(await t.eval(() => [SW.state, SW.mission.active && SW.mission.active.id, SW.mission.phase, SW.heat.level, SW.save.cash]), ['play', 'borrowed-time', 'walk', 0, 60], 'the game, the job, its step, the heat and the cash after Try again');
    } },
    'the garage sells once, and only what you can pay for': { spec: { flags: { 'slickwater:preview': '1', ...save({ cash: 400, missions: { 'borrowed-time': { done: true, best: 200 } }, garage: { owned: { car: [1] }, worn: { car: 1 } } }) } }, test: async t => {
      await play(t); await t.run(300); await t.eval(() => { const b = SW.garage.bay(); SW.player.place(b.x + 7, b.z, 0); }); await t.run(200); await t.eval(() => { const b = SW.garage.bay(); SW.player.place(b.x, b.z, 0); }); await t.press('.scr-garage [data-slot=paint]'); await t.fits('the garage');
      const buy = async n => { await t.press(`.gar-it[data-item="${n}"]`); if (await t.text(`.gar-it[data-item="${n}"] .num`) === 'Press again to buy') await t.press(`.gar-it[data-item="${n}"]`); return t.eval(() => [SW.save.cash, SW.garage.owned('paint', 6), SW.garage.owned('paint', 8), SW.garage.worn('paint')]); };
      t.same(await buy(8), [400, false, false, 0], 'after pressing a $600 respray with $400'); t.same(await buy(6), [100, true, false, 6], 'after buying a $300 respray'); await buy(0); t.same(await buy(6), [100, true, false, 6], 'after putting it on again');
      await t.load(true); t.same(await t.eval(() => [SW.save.cash, SW.garage.owned('paint', 6), SW.garage.worn('paint')]), [100, true, 6], 'cash and the respray after opening the game again');
    } },
    'a phone held upright is asked to turn': { size: 'phone', test: async t => { await t.fits('the turn card'); t.check(await t.seen('.sw-rotate') && (await t.text('.sw-rotate h2')) === 'Turn your phone sideways', 'no card'); await t.eval(() => SW.game.start()); await t.run(500); t.same(await t.eval(() => SW.state), 'pause', 'the game behind the card'); } },
  },
  breaks: [
    { name: 'a job pays nothing', file: 'js/mission.js', find: 'SW.save.cash = (SW.save.cash | 0) + sum;', put: '', test: 'bringing the coupe home pays $400 and gives you a car' },
    { name: 'the garage takes the car with the Patrol behind it', file: 'js/missions/first.js', find: 'if (heatLevel() > 0) {', put: 'if (false) {', test: 'bringing the coupe home pays $400 and gives you a car' },
    { name: 'the Patrol never catches anybody', file: 'js/heat.js', find: 'if (bustT >= full)', put: 'if (false)', test: 'caught: a fine, back at the depot, and the job from its start' },
    { name: 'no fine', file: 'js/heat.js', find: 'P.cash -= take;', put: '', test: 'caught: a fine, back at the depot, and the job from its start' },
    { name: 'things you cannot pay for are sold', file: 'js/garage.js', find: "if (cash < it.cost) return 'cash';", put: '', test: 'the garage sells once, and only what you can pay for' },
    { name: 'the game goes on behind the turn card', file: 'js/hud.js', find: 'H.covered = () => !!SW.touch && PORTRAIT.matches;', put: 'H.covered = () => false;', size: 'phone', test: 'a phone held upright is asked to turn' },
    { name: 'the pause does not stop the town', file: 'js/main.js', find: "if (SW.state === 'play' && !(SW.hud", put: "if (SW.state !== 'title' && !(SW.hud" },
    { name: 'nothing is saved', file: 'js/core.js', find: 'localStorage.setItem(KEY, JSON.stringify(S));', put: '' },
    { name: 'the thumb stick does nothing', file: 'js/hud.js', find: "if (!tc.car) I.set('moveZ', z);", put: '', size: 'sideways' },
  ],
};
