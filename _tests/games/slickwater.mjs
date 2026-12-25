// Grand Burglary (the folder is slickwater): an admin-only preview, held sideways on a phone
const play = t => t.press('.scr-title [data-act=play]');
const save = o => ({ 'slickwater:save': JSON.stringify({ v: 1, settings: {}, cash: 0, missions: {}, hints: { move: 1, jobs: 1, heat: 1, search: 1, drive: 1, map: 1, camera: 1, wreck: 1 }, ...o }) });
// stands beside the coupe of the first job and gets in, the way a player does
const steal = async t => {
  await t.eval(() => SW.player.place(SW.city.places.pier.x - 9, SW.city.places.pier.z, Math.PI / 2)); await t.key('w', 3200); await t.needs(() => SW.mission.active && SW.mission.active.id === 'borrowed-time', 3000, 'standing in the ring at the pier did not start the first job');
  await t.eval(() => { const v = SW.mission.ctx.state.coupe; SW.player.place(v.pos.x + Math.cos(v.yaw) * (v.width / 2 + 0.7), v.pos.z - Math.sin(v.yaw) * (v.width / 2 + 0.7), 0); }); await t.run(600); await t.key('e', 100);
  await t.needs(() => SW.player.mode === 'car' && SW.player.vehicle === SW.mission.ctx.state.coupe, 3000, 'E beside the coupe did not get you in');
};
// into the ring where a job starts, from outside
const ring = async (t, id) => {
  const at = dx => t.eval(([id, dx]) => { const p = SW.city.places[SW.missions.get(id).start]; SW.player.place(p.x + dx, p.z, 0); }, [id, dx]);
  await at(-9); await t.run(300); await at(0); await t.needs(id => SW.mission.active && SW.mission.active.id === id, 3000, 'standing in its ring did not start ' + id, id);
};
// a job from the list on the pause screen
const again = async (t, id) => { await t.key('Escape'); await t.press('.scr-pause [data-act=jobs]'); await t.press(`.scr-jobs [data-job=${id}]:not([data-hot])`); await t.needs(id => SW.state === 'play' && SW.mission.active && SW.mission.active.id === id, 2000, 'the Jobs list did not start ' + id, id); };
const over = async (t, words) => { await t.needs(() => !SW.mission.active, 3000, words); return t.eval(() => SW.save.cash); };
// a save with a car of your own and more
const had = o => ({ 'slickwater:preview': '1', ...save({ garage: { owned: { car: [1] }, worn: { car: 1 } }, ...o }) });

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
    'the gull: seen before you have it, it is over; unseen pays a bonus; seen after, none': { spec: { flags: had({ missions: { 'borrowed-time': { done: true, best: 900 }, 'lunch-rush': { done: true, best: 900 }, 'slow-tail': { done: true, best: 900 } } }) }, test: async t => {
      const id = 'golden-gull', seen = async () => { for (let i = 0; i < 30 && await t.eval(() => !!SW.mission.active && !SW.actors.alarmed); i++) { await t.eval(() => { const g = SW.actors.list.find(a => a.guard); SW.player.place(g.x + Math.sin(g.look) * 4, g.z + Math.cos(g.look) * 4, 0); }); await t.run(150); } };
      const lift = async () => { t.need(await t.until(() => { const g = SW.sites.lookout.gull; return SW.actors.list.filter(a => a.guard).every(a => Math.hypot(a.x - g.x, a.z - g.z) > 18); }, 90000), 'the guards never leave the gull'); await t.eval(() => { const g = SW.sites.lookout.gull; SW.player.place(g.x, g.z + 1.3, Math.PI); }); await t.needs(() => SW.mission.phase === 'out', 3000, 'standing still at the gull did not lift it'); };
      const away = async () => { await t.eval(() => { const z = SW.sites.lookout.zone, b = SW.sites.lookout.out.back; SW.player.place(b.x, z.z1 + 5, 0); }); await t.needs(() => SW.mission.phase === 'away', 1000, 'over the wall with the gull and the job does not see it'); }, hand = async () => { await t.eval(() => { const p = SW.city.places.pier; SW.player.place(p.x, p.z, 0); }); return over(t, 'the gull is at the pier and the job is not over'); };
      await play(t); await ring(t, id); await seen(); t.same([await over(t, 'four metres in front of a guard, and the job goes on'), await t.eval(() => [SW.mission.phase, SW.mission.status(SW.missions.get('golden-gull'))])], [0, ['failed', 'open']], 'cash and the job after a guard saw you on the way in');
      await again(t, id); await lift(); await away(); await t.eval(() => { SW.mission.ctx.time += 9999; }); const d = await t.eval(() => { const d = SW.missions.get('golden-gull'); return { reward: d.reward, unseen: d.unseen, again: SW.mission.againPay(d) }; }), one = await hand(); t.check(d.unseen > 0 && d.again < d.reward, 'pay: ' + JSON.stringify(d)); t.same(one, d.reward + d.unseen, 'cash after bringing it without being seen');
      await again(t, id); await lift(); await seen(); t.same(await t.eval(() => [SW.mission.phase, SW.heat.level > 0]), ['out', true], 'the job and the Patrol after a guard saw you with the gull'); await away(); await t.eval(() => { const p = SW.city.places.pier; SW.player.place(p.x, p.z, 0); }); await t.run(400); t.check(await t.eval(() => !!SW.mission.active), 'the gull was handed over with the Patrol still behind you'); await t.eval(() => { SW.heat.clear(); SW.mission.ctx.time += 9999; }); t.same(await hand() - one, d.again, 'cash for bringing it again, seen');
    } },
    'a job played again pays less, keeps the best time, and its first gold pays once': { spec: { flags: had({ missions: { 'borrowed-time': { done: true, best: 900 } } }) }, test: async t => {
      const id = 'borrowed-time', go = async late => {
        const was = await t.eval(() => SW.save.cash); await again(t, id); await t.eval(late => { const v = SW.mission.ctx.state.coupe; SW.mission.ctx.time += late; SW.player.place(v.pos.x + Math.cos(v.yaw) * (v.width / 2 + 0.7), v.pos.z - Math.sin(v.yaw) * (v.width / 2 + 0.7), 0); }, late); await t.run(600); await t.key('e', 100); await t.needs(() => SW.player.mode === 'car' && SW.player.vehicle === SW.mission.ctx.state.coupe, 3000, 'E beside the coupe did not get you in'); await t.key('w', 4500);
        await t.eval(() => { SW.heat.clear(); const v = SW.player.vehicle, g = SW.city.places.garage; v.pos.x = g.x; v.pos.z = g.z; v.vel.set(0, 0, 0); }); const cash = await over(t, 'the coupe is at the garage and the job is not over'), time = await t.text('.scr-result .res-t'); await t.run(1000); return [cash - was, await t.eval(() => SW.mission.best(SW.missions.get('borrowed-time'))), time];
      };
      await play(t); await t.run(3000); const d = await t.eval(() => { const d = SW.missions.get('borrowed-time'); return { reward: d.reward, half: SW.mission.againPay(d), prize: SW.mission.prize(d), gold: d.medals[0] }; }); t.check(d.half > 0 && d.half < d.reward && d.prize > 0, 'pay: ' + JSON.stringify(d));
      const [slow, best] = await go(2000); t.same([slow, best], [d.half, 900], 'pay and best time after a slower run'); const [quick, fast] = await go(0); t.check(fast > 3 && fast < d.gold, `the best time after a quick run is ${fast}`); t.same(quick, d.half + d.prize, 'pay for the first gold'); const [more, still, card] = await go(20); t.same([more, still], [d.half, fast], 'pay and best time after another gold, slower'); t.check(card.length > 5, 'no time on the card');
      await t.load(true); t.same(await t.eval(() => [SW.mission.best(SW.missions.get('borrowed-time')), SW.mission.held(SW.missions.get('borrowed-time')), SW.save.cash]), [fast, 3, d.half * 3 + d.prize], 'best time, medal and cash after opening the game again');
    } },
    'a lunch that is late pays part of its share and costs the bonus, and the job goes on': { spec: { flags: had({ missions: { 'borrowed-time': { done: true, best: 900 } } }) }, test: async t => {
      const id = 'lunch-rush', round = async late => {
        const was = await t.eval(() => SW.save.cash); await t.eval(() => { SW.mission.ctx.time += 9999; });
        for (let i = 0; i < 3; i++) { t.same(await t.eval(() => SW.mission.active && SW.mission.ctx.state.n), i, 'lunches delivered'); if (i === late) { await t.eval(() => { SW.mission.clock.left = 0.5; }); await t.run(1000); t.check(await t.eval(() => !!SW.mission.active), 'the job is over because one lunch is late'); } await t.eval(() => { const s = SW.mission.ctx.state, d = s.drops[s.n]; SW.player.place(d.x, d.z, 0); }); await t.run(200); }
        return await over(t, 'three lunches delivered and the job is not over') - was;
      };
      await play(t); await ring(t, id); const cold = await round(1), full = await t.eval(() => SW.missions.get('lunch-rush').reward), half = await t.eval(() => SW.mission.againPay(SW.missions.get('lunch-rush'))); t.check(cold < full && cold > full * 2 / 3, `one lunch late paid ${cold} of ${full}`);
      await again(t, id); const hot = await round(-1); t.check(hot > half, `all three in time, again, paid ${hot}, no more than the ${half} without a bonus`); await again(t, id); const one = await round(0); t.check(one < half, `one lunch late, again, paid ${one} of ${half}`);
    } },
    'a job cut short by closing the page is offered again, once': { spec: { flags: { 'slickwater:preview': '1', ...save({ cash: 70 }) } }, test: async t => {
      const offer = async () => [await t.seen('.scr-title [data-act=left]'), (await t.text('.left-note')).includes(await t.eval(() => SW.missions.get('borrowed-time').title))]; t.same(await t.seen('.scr-title [data-act=left]'), false, 'a job offered before any was begun');
      await play(t); await ring(t, 'borrowed-time'); await t.load(true); t.same(await offer(), [true, true], 'the offer and its name after closing the page in the middle of a job'); await t.press('.scr-title [data-act=left]'); await t.run(300); t.same(await t.eval(() => [SW.state, SW.mission.active && SW.mission.active.id, SW.mission.phase, SW.save.cash]), ['play', 'borrowed-time', 'walk', 70], 'the game, the job, its step and the cash after taking it');
      await t.load(true); await play(t); await t.run(300); t.same(await t.eval(() => !!SW.mission.active), false, 'a job going on after pressing Play instead'); await t.load(true); t.same(await t.seen('.scr-title [data-act=left]'), false, 'the job offered again after Play was pressed instead');
    } },
    'a phone held upright is asked to turn': { size: 'phone', test: async t => { await t.fits('the turn card'); t.check(await t.seen('.sw-rotate') && (await t.text('.sw-rotate h2')) === 'Turn your phone sideways', 'no card'); await t.eval(() => SW.game.start()); await t.run(500); t.same(await t.eval(() => SW.state), 'pause', 'the game behind the card'); } },
  },
  breaks: [
    { name: 'a job pays nothing', file: 'js/mission.js', find: 'SW.save.cash = (SW.save.cash | 0) + sum;', put: '', test: 'bringing the coupe home pays $400 and gives you a car' },
    { name: 'the garage takes the car with the Patrol behind it', file: 'js/missions/first.js', find: 'if (heatLevel() > 0) {', put: 'if (false) {', test: 'bringing the coupe home pays $400 and gives you a car' },
    { name: 'the Patrol never catches anybody', file: 'js/heat.js', find: 'if (bustT >= full)', put: 'if (false)', test: 'caught: a fine, back at the depot, and the job from its start' },
    { name: 'no fine', file: 'js/heat.js', find: 'P.cash -= take;', put: '', test: 'caught: a fine, back at the depot, and the job from its start' },
    { name: 'things you cannot pay for are sold', file: 'js/garage.js', find: "if (cash < it.cost) return 'cash';", put: '', test: 'the garage sells once, and only what you can pay for' },
    { name: 'being seen on the way in does nothing', file: 'js/missions/burglary.js', find: "if (!s.taken) { ctx.fail(SW.T('A guard saw you')); return; }", put: 'if (!s.taken) return;', test: 'the gull: seen before you have it, it is over; unseen pays a bonus; seen after, none' },
    { name: 'the bonus for the unseen goes to everybody', file: 'js/missions/burglary.js', find: 'ctx.done(s.seen ? 0 : o.unseen);', put: 'ctx.done(o.unseen);', test: 'the gull: seen before you have it, it is over; unseen pays a bonus; seen after, none' },
    { name: 'the guards see nobody', file: 'js/actors.js', find: 'sees = A.canSee(a, p.pos.x, p.pos.z) ||', put: 'sees = false &&', test: 'the gull: seen before you have it, it is over; unseen pays a bonus; seen after, none' },
    { name: 'a job again pays in full', file: 'js/mission.js', find: '(M.replaying && !M.hot ? M.againPay(def) : def.reward | 0)', put: '(def.reward | 0)', test: 'a job played again pays less, keeps the best time, and its first gold pays once' },
    { name: 'the last time is the best', file: 'js/mission.js', find: 'best = was ? Math.min(was, time) : time;', put: 'best = time;', test: 'a job played again pays less, keeps the best time, and its first gold pays once' },
    { name: 'every gold pays the prize', file: 'js/mission.js', find: 'if (prize) pay(def);', put: '', test: 'a job played again pays less, keeps the best time, and its first gold pays once' },
    { name: 'a late lunch pays in full', file: 'js/missions/first.js', find: 's.late = true; s.cold++;', put: 's.late = true;', test: 'a lunch that is late pays part of its share and costs the bonus, and the job goes on' },
    { name: 'a late lunch ends the job', file: 'js/missions/first.js', find: 's.late = true; s.cold++;', put: "ctx.fail('Late'); return;", test: 'a lunch that is late pays part of its share and costs the bonus, and the job goes on' },
    { name: 'no bonus for three in time', file: 'js/missions/first.js', find: 'const bonus = s.crashes || s.cold ? 0 : T.bonus,', put: 'const bonus = 0,', test: 'a lunch that is late pays part of its share and costs the bonus, and the job goes on' },
    { name: 'a job cut short is forgotten', file: 'js/mission.js', find: 'if (M.active === def) leave({ id: def.id, hot: M.hot });', put: '', test: 'a job cut short by closing the page is offered again, once' },
    { name: 'a job cut short is offered for ever', file: 'js/mission.js', find: "SW.on('game:start', () => leave(null));", put: '', test: 'a job cut short by closing the page is offered again, once' },
    { name: 'the game goes on behind the turn card', file: 'js/hud.js', find: 'H.covered = () => !!SW.touch && PORTRAIT.matches;', put: 'H.covered = () => false;', size: 'phone', test: 'a phone held upright is asked to turn' },
    { name: 'the pause does not stop the town', file: 'js/main.js', find: "if (SW.state === 'play' && !(SW.hud", put: "if (SW.state !== 'title' && !(SW.hud" },
    { name: 'nothing is saved', file: 'js/core.js', find: 'localStorage.setItem(KEY, JSON.stringify(S));', put: '' },
    { name: 'the thumb stick does nothing', file: 'js/hud.js', find: "if (!tc.car) I.set('moveZ', z);", put: '', size: 'sideways' },
  ],
};
