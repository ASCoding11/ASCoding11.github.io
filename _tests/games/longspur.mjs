// Longspur: an admin-only preview. window.__ls is the game, there because the browser is driven by a script
const gone = () => !document.querySelector('.scr') && !document.querySelector('#screens .veil.on');
const fresh = async t => { await t.press('.menu .btn.go'); await t.needs(() => __ls.state === 'play', 3000, 'New game did not start'); await t.run(300); };
const stand = (t, x, z, a = 0) => t.eval(([x, z, a]) => { const p = __ls.player; if (p.a.mount) p.a.off(); p.a.place(x, z, a); }, [x, z, a]);
const use = async (t, words) => { await t.run(200); const lb = await t.eval(() => { const u = __ls.player.use; return u && (typeof u.label === 'function' ? u.label() : u.label); }); t.same(lb, words, 'what E would do here'); await t.key('e'); await t.run(200); };
const sheriff = async t => { const q = await t.eval(() => __ls.town.spots.sheriff[0]); await stand(t, q.x, q.z + 1.5); };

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
    'a small push of the stick walks, a full one runs': { size: 'phone', test: async t => {
      await fresh(t); const speed = async dy => { await t.finger('touchStart', [[90, 560]]); await t.finger('touchMove', [[90, 560 - dy]]); await t.run(1200); const v = await t.eval(() => __ls.player.a.sp); await t.finger('touchEnd'); await t.run(900); return v; };
      const a = await speed(20), b = await speed(56); t.check(b > 2, `a full push goes ${b.toFixed(2)} m a second`); t.check(a < b * 0.8 && a > 0.2, `a third of the way out goes ${a.toFixed(2)} m a second, all the way ${b.toFixed(2)}`);
    } },
  },

  breaks: [
    { name: 'a small push runs', file: 'js/player.js', find: 'v *= mag < 0.5 && !sprint ? Math.max(0.47, mag * 1.6) : 1;', put: '', test: 'a small push of the stick walks, a full one runs', size: 'phone' },
    { name: 'the job pays nothing', file: 'js/story.js', find: 'if (j.reward) pay(j.reward);', put: '', test: 'the first job: a horse, six bottles and $20' },
    { name: 'a job done is not counted', file: 'js/story.js', find: 'JOBS[s.story].id === j.id) { s.story++;', put: 'JOBS[s.story].id === j.id) {', test: 'the first job: a horse, six bottles and $20' },
    { name: 'going down is free', file: 'js/story.js', find: 'S().cash -= lost;', put: '', test: 'going down costs a tenth of your cash, and the job starts over' },
    { name: 'the shop takes no money', file: 'js/story.js', find: 's.cash -= price;', put: '', test: 'the gunsmith sells only what you can pay for' },
    { name: 'the stick does nothing', file: 'js/hud.js', find: 'I.tx = dx / R; I.tz = -dy / R;', put: '', size: 'phone' },
    { name: 'the save is not written', file: 'js/core.js', find: 'localStorage.setItem(KEY, JSON.stringify(LS.save));', put: '' },
    { name: 'the world goes on while paused', file: 'js/core.js', find: "(LS.state === 'play' || s.always)", put: '(1)' },
  ],
};
