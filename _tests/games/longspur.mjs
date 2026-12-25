// Longspur: an admin-only preview. window.__ls is the game, there because the browser is driven by a script
const gone = () => !document.querySelector('.scr') && !document.querySelector('#screens .veil.on');
const fresh = async t => { await t.press('.menu .btn.go'); await t.needs(() => __ls.state === 'play', 3000, 'New game did not start'); await t.run(300); };
const stand = (t, x, z, a = 0) => t.eval(([x, z, a]) => { const p = __ls.player; if (p.a.mount) p.a.off(); p.a.place(x, z, a); }, [x, z, a]);
const use = async (t, words) => { await t.run(200); const lb = await t.eval(() => { const u = __ls.player.use; return u && (typeof u.label === 'function' ? u.label() : u.label); }); t.same(lb, words, 'what E would do here'); await t.key('e'); await t.run(200); };
const sheriff = async t => { const q = await t.eval(() => __ls.town.spots.sheriff[0]); await stand(t, q.x, q.z + 1.5); };
// a saved game, gone on with from the title
const from = async (t, o) => { await t.eval(o => { const s = __ls.fresh(); for (const k in o) s[k] = s[k] && typeof o[k] === 'object' ? Object.assign(s[k], o[k]) : o[k]; localStorage['longspur:v1'] = JSON.stringify(s); }, o); await t.load(true); t.same(await t.text('.menu .btn.go'), 'Continue', 'the first button'); await fresh(t); };
const later = async t => { await t.load(true); await fresh(t); };
// buys something in a shop by its name; back comes its price as the game says it, and whether it could be had
const buy = async (t, id, name) => {
  const it = await t.eval(([id, name]) => { if (__ls.hud.open !== 'shop') __ls.emit('shop', id); const i = __ls.story.shop(id).items.find(i => i.name.includes(name)), e = [...document.querySelectorAll('.item')].find(e => e.textContent.includes(name)); if (!i || !e) return null; e.querySelector('.btn').dataset.buy = name; return { price: i.price, can: !e.querySelector('.btn').disabled }; }, [id, name]);
  if (!it) throw new Error(`${name} is not in the ${id}`); if (it.can) { await t.press(`[data-buy="${name}"]`); await t.run(100); } return it;
};
const leave = async t => { await t.press('.scr .btn.go'); await t.run(200); };
const win = t => t.eval(() => { for (const g of __ls.life.gangs) for (const a of g) if (!a.dead) a.hurt(9999, __ls.player.a); });

export default {
  limit: 300,
  flags: { 'longspur:preview': '1' },
  ready: () => window.__lsReady && !document.querySelector('#ls'),
  start: t => t.press('.menu .btn.go'),
  playing: () => __ls.state === 'play' && !document.querySelector('.scr'),
  now: () => [__ls.sky.hour.toFixed(3), __ls.player.a.x.toFixed(1), __ls.player.a.z.toFixed(1)],
  // a walk up the street and a look round
  play: async t => {
    const p = await t.eval(() => [__ls.player.a.x, __ls.player.a.z, __ls.player.yaw]);
    if (t.touch) { await t.drag(90, 560, 90, 500, 1500); await t.drag(300, 420, 350, 420, 300); } else { await t.key('w', 1500); await t.eval(() => { __ls.input.lx += 120; }); await t.run(300); }
    const q = await t.eval(() => [__ls.player.a.x, __ls.player.a.z, __ls.player.yaw]); t.check(Math.hypot(p[0] - q[0], p[1] - q[1]) > 2, 'you did not walk'); t.check(Math.abs(p[2] - q[2]) > 0.05, 'the view did not turn');
  },
  pause: t => (t.touch ? t.press('.tb.pause') : t.key('Escape')), paused: () => __ls.state === 'pause' && __ls.hud.open === 'pause', resume: t => t.press('.scr .btn.go'),
  more: t => (t.touch ? t.drag(90, 560, 130, 520, 700) : t.key('d', 700)),
  // out to the title, and a new game over the old one: it asks first
  restart: async t => {
    await (t.touch ? t.press('.tb.pause') : t.key('Escape')); await t.press('.scr .menu .btn:nth-child(5)'); await t.needs(() => __ls.state === 'title', 3000, 'Save and leave did not lead to the title'); await t.run(400); await t.fits('the title with a saved game');
    await t.press('.menu .btn:nth-child(2)'); t.check(await t.eval(() => __ls.state === 'title'), 'New game threw the saved game away without asking'); await t.press('.menu .btn.warn');
  },
  fresh: () => { const q = __ls.town.spots.start[0], a = __ls.player.a; return __ls.save.story === 0 && __ls.save.cash === 12 && Math.hypot(a.x - q.x, a.z - q.z) < 2; },
  toSave: async t => { await t.run(300); await t.eval(() => __ls.emit('shop', 'store')); await t.fits('the shop'); await t.press('.item .btn.buy'); await t.press('.scr .btn.go'); },
  saves: ['longspur:v1'], saved: () => [__ls.save.cash, __ls.save.bag.tonic, __ls.save.at.x, __ls.save.at.z],

  rules: {
    'the first job: a horse, six bottles and $20': async t => {
      await fresh(t); await sheriff(t); await use(t, 'Talk to the Sheriff'); const h = await t.eval(() => [__ls.player.horse.x, __ls.player.horse.z]); await stand(t, h[0] + 1.3, h[1]); await use(t, 'Mount up'); t.check(await t.eval(() => !!__ls.player.a.mount), 'you are not on the horse');
      await stand(t, 167, 34, Math.PI / 2); await t.run(500); t.same(await t.eval(() => __ls.story.bottles.filter(b => !b.dead).length), 6, 'bottles on the fence'); await t.page.mouse.move(683, 384); await t.page.mouse.down({ button: 'right' }); await t.run(500);
      for (let i = 0; i < 6; i++) {
        for (let k = 0; k < 6; k++) { await t.eval(i => { const b = __ls.story.bottles[i], c = __ls.gfx.cam.position, dx = b.x - c.x, dy = b.y - c.y, dz = b.z - c.z; __ls.player.yaw = Math.atan2(-dx, -dz); __ls.player.pitch = Math.atan2(dy, Math.hypot(dx, dz)); }, i); await t.run(130); }
        await t.page.mouse.down(); await t.run(34); await t.page.mouse.up(); await t.run(500); if (i === 4) t.same(await t.eval(() => [__ls.story.job.goal, __ls.story.job.n]), ['Shoot the six bottles off the fence', 5], 'the goal and the count after five shots at five bottles');
      }
      await t.page.mouse.up({ button: 'right' }); await t.needs(() => __ls.story.job.goal === 'Ride back and tell the Sheriff', 1000, 'six bottles shot, and the job did not go on'); await sheriff(t); await use(t, 'Talk to the Sheriff');
      const now = () => t.eval(() => [__ls.save.cash, __ls.save.story, __ls.save.done, __ls.save.horse && __ls.save.horse.coat]); t.same(await now(), [32, 1, { hat: 1 }, 'bay'], 'cash, jobs done and your horse after it');
      await t.load(true); t.same(await t.text('.menu .btn.go'), 'Continue', 'the first button'); await fresh(t); t.same(await now(), [32, 1, { hat: 1 }, 'bay'], 'the same after opening the game again'); await sheriff(t); await use(t, 'Ask the Sheriff for work'); t.same(await t.eval(() => __ls.story.job.id), 'brands', 'the next job');
    },
    'going down costs a tenth of your cash, and the job starts over': async t => {
      await fresh(t); await sheriff(t); await use(t, 'Talk to the Sheriff'); await t.eval(() => { __ls.save.cash = 50; const a = __ls.player.a; a.place(-400, 300, 0); a.hp = 12; __ls.life.gang([{ x: -400, z: 312, a: Math.PI }, { x: -396, z: 312, a: Math.PI }], { alert: true, skill: 1 }); });
      await t.needs(() => __ls.player.a.dead, 30000, 'half a minute in front of two outlaws and nobody hit you'); await t.needs(() => __ls.hud.open === 'down', 5000, 'you went down and nothing came of it'); await t.fits('the screen after going down'); await t.press('.scr .btn.go'); await t.needs(() => __ls.save.cash !== 50 && __ls.state === 'play', 3000, 'Get up did nothing');
      t.same(await t.eval(() => { const a = __ls.player.a, d = __ls.town.shops.find(x => x.id === 'doctor'); return [__ls.save.cash, a.dead, a.hp >= 60, Math.hypot(a.x - d.x, a.z - d.z) < 8, __ls.story.job.goal, JSON.parse(localStorage['longspur:v1']).cash]; }), [45, false, true, true, 'Find Sheriff Brandt at her office on Main Street', 45], 'cash, down, mended, at the doctor’s, the goal and the cash saved');
    },
    'the gunsmith sells only what you can pay for': async t => {
      await fresh(t); await t.eval(() => { __ls.save.cash = 63; __ls.emit('shop', 'guns'); }); await t.press('.item .btn.buy'); t.same(await t.eval(() => [__ls.save.cash, __ls.save.guns, __ls.player.mag.rifle]), [3, { revolver: 1, rifle: 1 }, 12], 'cash, guns and rounds after buying the repeater');
      t.check(await t.eval(() => [...document.querySelectorAll('.item')].find(e => e.textContent.includes('Shotgun')).querySelector('.btn').disabled), 'a $75 shotgun can be bought with $3'); await t.load(true); await fresh(t); t.same(await t.eval(() => [__ls.save.cash, __ls.save.guns]), [3, { revolver: 1, rifle: 1 }], 'after opening the game again');
    },
    'a horse and its shoes, once paid for, stay yours': async t => {
      await from(t, { cash: 90, story: 1, done: { hat: 1 }, horse: { coat: 'bay' } }); const coat = () => t.eval(() => [__ls.save.horse.coat, __ls.player.horse.coat]); t.same(await coat(), ['bay', 'bay'], 'the horse in the save and the one beside you');
      const ride = async () => { const h = await t.eval(() => [__ls.player.horse.x, __ls.player.horse.z]); await stand(t, h[0] + 1.3, h[1]); await use(t, 'Mount up'); await t.eval(() => { const h = __ls.player.horse; h.place(167, 60, Math.PI / 2); h.stam = 40; }); await t.page.keyboard.down('Shift'); await t.page.keyboard.down('w'); await t.run(4000); const s = await t.eval(() => 40 - __ls.player.horse.stam); await t.page.keyboard.up('w'); await t.page.keyboard.up('Shift'); await t.run(300); await stand(t, 160, 40); return s; };
      const bare = await ride(), grey = await buy(t, 'livery', 'grey'); t.check(grey.price > 0, 'the grey costs nothing'); t.same([...await coat(), await t.eval(() => __ls.save.cash)], ['grey', 'grey', 90 - grey.price], 'the horse, and the cash left'); t.check(!(await buy(t, 'livery', 'black')).can, `a black horse can be had for $${90 - grey.price}`); await leave(t);
      const shoes = await buy(t, 'smith', 'shoes'); t.check(shoes.can, 'the smith has no shoes for the horse'); await leave(t); await later(t); t.same([...await coat(), await t.eval(() => __ls.save.cash)], ['grey', 'grey', 90 - grey.price - shoes.price], 'the horse and the cash after opening the game again'); t.check(!(await buy(t, 'smith', 'shoes')).can, 'the smith sells a second set'); await leave(t);
      const shod = await ride(); t.check(bare > 5 && shod < bare * 0.8, `a gallop takes ${bare.toFixed(1)} of the horse’s wind without shoes and ${shod.toFixed(1)} with them`);
    },
    'the pay coach: lost, no pay and it can be tried again; brought in, pay and a shotgun': async t => {
      await from(t, { cash: 20, story: 2, done: { hat: 1, brands: 1 }, horse: { coat: 'bay' } }); const now = () => t.eval(() => { const s = JSON.parse(localStorage['longspur:v1']); return [__ls.save.cash, __ls.save.story, !!__ls.save.guns.shot, s.cash, s.story]; });
      const go = async () => { await sheriff(t); await use(t, 'Ask the Sheriff for work'); t.same(await t.eval(() => __ls.story.job.id), 'pay', 'the job'); const c = await t.eval(() => [__ls.story.coach.x, __ls.story.coach.z]); await stand(t, c[0] + 3, c[1]); await use(t, 'Tell the driver you are ready'); await t.eval(() => { __ls.player.a.safe = true; }); };
      const beside = k => t.eval(k => { const c = __ls.story.coach; if (k) c.u = c.total * k; const i = c.len.findIndex(l => l >= c.u), q = c.path[Math.max(0, i)]; __ls.player.a.place(q.x + 5, q.z, 0); }, k);
      await go(); await beside(0.23); await t.needs(() => __ls.life.gangs.some(g => g.some(a => !a.dead)), 3000, 'nobody waits for the coach'); await t.eval(() => { const c = __ls.story.coach; c.hp = 4; for (const g of __ls.life.gangs) g.forEach((a, i) => a.place(c.x + 8 + i, c.z + 8, 0)); }); await t.needs(() => !__ls.story.job, 9000, 'three outlaws beside a coach on its last legs, and it is not lost'); t.same((await now()).slice(0, 3), [20, 2, false], 'cash, jobs done and the shotgun after losing the coach');
      await go(); for (const k of [0.23, 0.51, 0.77]) { await beside(k); await t.needs(() => __ls.life.gangs.some(g => g.some(a => !a.dead)), 4000, `nobody waits at ${k} of the way`); t.check(await t.eval(() => __ls.story.job && __ls.story.job.goal.includes('guard')), 'the coach is in before the last of them'); await win(t); await t.run(300); }
      await beside(0.995); await t.needs(() => __ls.story.job.goal.includes('foreman'), 6000, 'the coach is at the mine, and nothing happens'); const q = await t.eval(() => __ls.town.spots.pay[0]); await stand(t, q.x, q.z + 1.5); await t.eval(() => { __ls.on('jobDone', (n, r) => { window.__paid = r; }); }); await use(t, 'Hand over the pay box'); const r = await t.eval(() => window.__paid || 0); t.check(r > 0, 'the job pays nothing'); t.same(await now(), [20 + r, 3, true, 20 + r, 3], 'cash, jobs done and the shotgun, and what is saved');
    },
    'after the last job there are posters, one after another, and each pays': async t => {
      await from(t, { cash: 20, story: 5, done: { hat: 1, brands: 1, pay: 1, rock: 1, kell: 1 }, horse: { coat: 'bay' } }); await t.eval(() => { window.__paid = 0; __ls.on('jobDone', (n, r) => { __paid += r; }); });
      for (let i = 1; i < 3; i++) { await sheriff(t); await use(t, 'Take a poster from the board'); const m = await t.eval(() => __ls.story.job.mark); await stand(t, m.x + 40, m.z); await t.run(300); t.check(await t.eval(() => __ls.life.gangs.flat().filter(a => !a.dead).length > 1), 'nobody is at the camp'); await win(t); await t.needs(() => __ls.story.job.goal.includes('Sheriff'), 2000, 'all of them down, and the job did not go on'); await sheriff(t); await use(t, 'Collect the bounty'); t.same(await t.eval(() => [__paid > 0, __ls.save.cash - 20 === __paid, __ls.save.story, __ls.save.best.bounties]), [true, true, 5, i], `paid, the cash, the jobs done and the bounties after poster ${i}`); }
      const cash = await t.eval(() => __ls.save.cash); await later(t); t.same(await t.eval(() => [__ls.save.cash, __ls.save.best.bounties]), [cash, 2], 'the cash and the bounties after opening the game again'); await sheriff(t); await t.run(200); t.check(await t.eval(() => /poster/.test(__ls.player.use.label())), 'no third poster');
    },
    'pelts sell once, and a tonic mends once': async t => {
      await from(t, { cash: 0, story: 1, done: { hat: 1 }, bag: { tonic: 0, pelt: 4, meat: 2 } }); const now = () => t.eval(() => [__ls.save.cash, __ls.save.bag.pelt, __ls.save.bag.meat, __ls.save.bag.tonic]); t.check(!(await buy(t, 'store', 'Tonic')).can, 'a tonic can be had for nothing');
      const gain = await t.eval(() => __ls.story.shop('store').items.find(i => i.gain).gain); t.check(gain > 0, 'four pelts are worth nothing'); await buy(t, 'store', 'pelts'); t.same(await now(), [gain, 0, 0, 0], 'cash, pelts, meat and tonics after selling'); t.check(!(await buy(t, 'store', 'pelts')).can, 'the same pelts can be sold again');
      const { price } = await buy(t, 'store', 'Tonic'); await leave(t); t.same(await now(), [gain - price, 0, 0, 1], 'cash, pelts, meat and tonics after buying one'); await t.eval(() => { __ls.player.a.hp = 10; }); await t.key('f'); await t.run(200); const hp = await t.eval(() => __ls.player.a.hp); t.check(hp > 50 && hp < 100, `a tonic mended you from 10 to ${hp}`); t.same((await now())[3], 0, 'tonics left'); await t.key('f'); await t.run(200); t.check(await t.eval(h => __ls.player.a.hp < h + 5, hp), 'a tonic you do not have mended you');
    },
    'a small push of the stick walks, a full one runs': { size: 'phone', test: async t => {
      await fresh(t); const speed = async dy => { await t.finger('touchStart', [[90, 560]]); await t.finger('touchMove', [[90, 560 - dy]]); await t.run(1200); const v = await t.eval(() => __ls.player.a.sp); await t.finger('touchEnd'); await t.run(900); return v; };
      const a = await speed(20), b = await speed(56); t.check(b > 2, `a full push goes ${b.toFixed(2)} m a second`); t.check(a < b * 0.8 && a > 0.2, `a third of the way out goes ${a.toFixed(2)} m a second, all the way ${b.toFixed(2)}`);
    } },
    'a save with a bad part in it still opens, and keeps the rest': async t => {
      const open = async o => { await t.eval(o => { __ls.state = 'menu'; localStorage['longspur:v1'] = JSON.stringify(Object.assign({ v: 1, cash: 77, hp: 80, story: 1, hour: 9, days: 2 }, o)); }, o); await t.load(true); await t.press('.menu .btn.go'); await t.needs(() => __ls.state === 'play', 5000, 'Continue did not start'); await t.run(300); return t.eval(() => { const s = __ls.save, a = __ls.player.a; return [s.cash, s.story, Number.isFinite(a.x + a.z), s.set.vol, s.set.music, s.set.shake, s.bag.tonic, s.ammo.rifle, s.horse && s.horse.coat]; }); };
      t.same(await open({ set: { vol: 'x', music: null, shake: 0 }, bag: null, ammo: { rifle: 40, revolver: {} }, at: { x: 'x', z: 1, a: 0 }, horse: { coat: 'grey', x: null, z: 'x' } }), [77, 1, true, 0.8, 0.6, 0, 1, 40, 'grey'], 'cash, jobs, a place to stand, volume, music, shake, tonics, rifle rounds and horse');
      t.same(await open({ set: [], bag: [1], at: [1, 2], horse: 7, best: 'x', told: null }), [77, 1, true, 0.8, 0.6, 1, 1, 0, null], 'the same with lists and numbers where there should be parts'); t.check(await t.eval(() => { __ls.save.bag.pelt = 3; __ls.store(); return JSON.parse(localStorage['longspur:v1']).bag.pelt === 3; }), 'what is in the bag after that is not saved');
    },
  },

  breaks: [
    { name: 'a bad volume in the save is kept', file: 'js/core.js', find: ": num(o[k][j])) S[k][j]", put: ": true) S[k][j]", test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a bad place in the save is kept', file: 'js/core.js', find: "if (!obj(S.at) || ![S.at.x, S.at.z, S.at.a].every(num)) S.at = null;", put: '', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'one bad part in the save wipes its good neighbours', file: 'js/core.js', find: "S[k] = f[k]; if (obj(o[k])) for", put: "S[k] = f[k]; if (obj(o[k]) && Object.values(o[k]).every(num)) for", test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a small push runs', file: 'js/player.js', find: 'v *= mag < 0.5 && !sprint ? Math.max(0.47, mag * 1.6) : 1;', put: '', test: 'a small push of the stick walks, a full one runs', size: 'phone' },
    { name: 'the job pays nothing', file: 'js/story.js', find: 'if (j.reward) pay(j.reward);', put: '', test: 'the first job: a horse, six bottles and $20' },
    { name: 'a job done is not counted', file: 'js/story.js', find: 'JOBS[s.story].id === j.id) { s.story++;', put: 'JOBS[s.story].id === j.id) {', test: 'the first job: a horse, six bottles and $20' },
    { name: 'going down is free', file: 'js/story.js', find: 'S().cash -= lost;', put: '', test: 'going down costs a tenth of your cash, and the job starts over' },
    { name: 'the shop takes no money', file: 'js/story.js', find: 's.cash -= price;', put: '', test: 'the gunsmith sells only what you can pay for' },
    { name: 'a new horse is forgotten', file: 'js/story.js', find: '() => { s.horse = { coat }; pl.giveHorse(coat', put: '() => { pl.giveHorse(coat', test: 'a horse and its shoes, once paid for, stay yours' },
    { name: 'shoes change nothing', file: 'js/folk.js', find: 'LS.save.took.shoes ? 0.66 : 1', put: '0 ? 0.66 : 1', test: 'a horse and its shoes, once paid for, stay yours' },
    { name: 'the coach cannot be lost', file: 'js/story.js', find: 'c.hp -= threat * 1.0 * dt;', put: '', test: 'the pay coach: lost, no pay and it can be tried again; brought in, pay and a shotgun' },
    { name: 'a lost job counts as done', file: 'js/story.js', find: 'function fail(why) { const j = cur;', put: 'function fail(why) { const j = cur; S().story++;', test: 'the pay coach: lost, no pay and it can be tried again; brought in, pay and a shotgun' },
    { name: 'the coach is in before the last of them', file: 'js/story.js', find: "if (st.wave < 3 && frac > [0.22, 0.5, 0.76][st.wave] && alive === 0)", put: 'if (st.wave < 2 && frac > [0.22, 0.5, 0.76][st.wave] && alive === 0)', test: 'the pay coach: lost, no pay and it can be tried again; brought in, pay and a shotgun' },
    { name: 'no posters after the story', file: 'js/story.js', find: 'else if (s.story >= JOBS.length) add(', put: 'else if (0) add(', test: 'after the last job there are posters, one after another, and each pays' },
    { name: 'a poster pays nothing', file: 'js/story.js', find: 'reward: 28 + men * 9,', put: 'reward: 0,', test: 'after the last job there are posters, one after another, and each pays' },
    { name: 'pelts can be sold for ever', file: 'js/story.js', find: 's.bag.pelt = 0; s.bag.meat = 0;', put: '', test: 'pelts sell once, and a tonic mends once' },
    { name: 'a tonic is never used up', file: 'js/player.js', find: 'S.bag.tonic--; a.hp', put: 'a.hp', test: 'pelts sell once, and a tonic mends once' },
    { name: 'the stick does nothing', file: 'js/hud.js', find: 'I.tx = dx / R; I.tz = -dy / R;', put: '', size: 'phone' },
    { name: 'the save is not written', file: 'js/core.js', find: 'localStorage.setItem(KEY, JSON.stringify(LS.save));', put: '' },
    { name: 'the world goes on while paused', file: 'js/core.js', find: "(LS.state === 'play' || s.always)", put: '(1)' },
  ],
};
