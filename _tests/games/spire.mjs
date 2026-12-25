// Spire
const top = t => t.eval(() => { __tw.autopilot(true); __tw.advance(150); });
export default {
  ready: () => window.__tw && __tw.G.W,
  start: t => t.press('#playBtn'),
  playing: () => __tw.G.mode === 'solo' && !__tw.G.paused && !__tw.G.finished,
  now: () => [__tw.G.t.toFixed(1), __tw.me.x.toFixed(1), __tw.me.z.toFixed(1)],
  play: async t => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x, y - 45, 900); await t.press('#tJump'); await t.run(700); } else { await t.key('w', 900); await t.key(' ', 700); } },
  pause: t => (t.touch ? t.press('#tPause') : t.key('Escape')), paused: () => __tw.G.paused, resume: t => t.press('#resume'),
  more: t => t.run(600),
  restart: async t => { await top(t); await t.needs(() => !document.querySelector('#results').hidden, 8000, 'no results at the top of the tower'); await t.fits('results'); await t.press('#resAgain'); await t.eval(() => __tw.autopilot(false)); },
  fresh: () => __tw.G.t < 3 && __tw.G.deaths === 0,
  saves: ['spire:profile'], saved: () => [JSON.parse(localStorage['spire:profile']).towers, JSON.parse(localStorage['spire:profile']).best],

  rules: {
    'reaching the top wins, gives coins and keeps the best time': async t => {
      await t.press('#playBtn'); await top(t); await t.needs(() => !document.querySelector('#results').hidden, 8000, 'no results at the top of the tower');
      const [time, p, sub] = await t.eval(() => [__tw.G.t, JSON.parse(localStorage['spire:profile']), document.querySelector('#resSub').textContent]); t.same([p.towers, p.coins > 0, p.xp > 0], [1, true, true], 'towers, coins and experience after one tower'); t.check(p.best.easy > 5 && p.best.easy < time + 0.1, `the best time saved is ${p.best.easy}, the climb took ${time} (${sub})`);
      await t.load(true); t.same(+(await t.text('#youCoins')).replace(/\D/g, ''), p.coins, 'coins on the menu after opening the game again');
    },
    'falling off puts you back at the start and counts': async t => {
      await t.press('#playBtn'); await t.run(1000); const y = await t.eval(() => { const m = __tw.me, y = m.y; m.y = -50; return y; }); await t.needs(() => __tw.G.deaths === 1, 3000, 'falling out of the tower did nothing'); await t.run(2500);
      const [y2, x, z, n] = await t.eval(() => [__tw.me.y, __tw.me.x, __tw.me.z, JSON.parse(localStorage['spire:profile']).deaths]); t.check(Math.abs(y2 - y) < 3 && Math.hypot(x, z) < 45, `came back at height ${y2.toFixed(1)}, not at the start (${y.toFixed(1)})`); t.same(n, 1, 'falls saved');
    },
  },
  online: {
    join: async (t, room) => { await t.press('#friendsBtn'); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __tw.G.mode === 'online', 12000, 'could not get into the room'); },
    players: () => 1 + __tw.ents.size,
  },
  breaks: [
    { name: 'nothing is saved', find: "function saveProfile(){store.set('profile',profile)}", put: 'function saveProfile(){}', test: 'reaching the top wins, gives coins and keeps the best time' },
    { name: 'falling does nothing', find: "pl.dead=true;ev.push('die')", put: '', test: 'falling off puts you back at the start and counts' },
    { name: 'nobody comes back after a fall', find: 'if(G.respawnAt&&', put: 'if(false&&', test: 'falling off puts you back at the start and counts' },
    { name: 'the pause does not stop the clock', find: "G.paused=G.mode!=='online'", put: 'G.paused=false' },
    { name: 'a file is missing', find: 'e63334287a3deaa3/lang.js', put: 'e63334287a3deaa3/langs.js' },
  ],
};
