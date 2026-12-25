// Spire
const top = t => t.eval(() => { __tw.autopilot(true); __tw.advance(150); });
// the bot that climbs behind the menu climbs for you until this is true
const climb = async (t, until, words) => t.need(await t.eval(f => { const g = (0, eval)('(' + f + ')'); __tw.autopilot(true); for (let i = 0; i < 1200 && !g(); i++) __tw.advance(0.25); __tw.autopilot(false); return g(); }, until.toString()), words);
const toTop = async t => { await climb(t, () => __tw.G.finished, 'the top was not reached'); await t.needs(() => !document.querySelector('#results').hidden, 8000, 'no results at the top of the tower'); };
const saved = t => t.eval(() => JSON.parse(localStorage['spire:profile'])), quit = async t => { await t.key('Escape'); await t.press('#leave'); };
const tab = async (t, name) => { if (!await t.seen('#moreCard')) await t.press('#moreBtn'); await t.press(`#moreTabs [data-tab=${name}]`); };
// back on the landing of this checkpoint (0: at the foot), or how far from it
const backAt = async (t, cp, words) => { await t.run(1500); const [dy, d] = await t.eval(cp => { const c = cp ? __tw.G.W.cps[cp] : { x: 0, y: 0, z: 9.6 }; return [__tw.me.y - c.y, Math.hypot(__tw.me.x - c.x, __tw.me.z - c.z)]; }, cp); t.check(Math.abs(dy) < 1.5 && d < 4, `${words}: ${dy.toFixed(1)} above and ${d.toFixed(1)} beside ${cp ? 'landing ' + cp : 'the start'}`); };
const LANDING = 'a fall goes back to the last landing, or to the foot with checkpoints off', OBBY = 'the obby goes on from the stage you got to, and pays for a stage once', HATS = 'a hat comes with its level, and stays on after opening the game again', TALL = 'after the first tower Play is the tall one: it pays more, and a slower climb keeps the best time';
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
    [LANDING]: async t => {
      await t.press('#playBtn'); await climb(t, () => __tw.G.cp === 2, 'the second landing was not reached'); await t.key('r'); await backAt(t, 2, 'after R'); const time = await t.eval(() => __tw.G.t);
      await t.eval(() => { __tw.me.y -= 6; }); await backAt(t, 2, 'after dropping below the landing'); t.same([(await saved(t)).deaths, await t.eval(() => __tw.G.t) > time], [2, true], 'falls saved, and whether the clock runs on');
      await quit(t); await tab(t, 'modes'); await t.press('#cpSeg [data-v="0"]'); await t.load(true); await t.press('#playBtn'); await climb(t, () => __tw.G.secReached === 2, 'the second landing was not reached without checkpoints'); await t.key('r'); await backAt(t, 0, 'after R without checkpoints');
    },
    [OBBY]: async t => {
      const open = async () => { await tab(t, 'modes'); await t.press('#obbyBtn'); return t.eval(() => [...document.querySelectorAll('#worlds .stages button')].filter(b => !b.disabled).length); }, coins = async () => +(await t.text('#youCoins')).replace(/\D/g, '');
      t.same([await open(), await coins()], [1, 0], 'stages to pick from and coins at first'); await t.press('#obbyGo'); await climb(t, () => __tw.G.cp === 2, 'two stages were not cleared'); await t.key('r'); await backAt(t, 2, 'after R on the third stage'); await quit(t); const paid = await coins(); t.check(paid > 0, 'two stages paid no coins');
      await t.load(true); t.same([await open(), await coins()], [3, paid], 'stages to pick from and coins after opening the game again'); await t.press('#obbyGo'); t.same(await t.eval(() => __tw.G.cp), 2, 'the landing Continue starts on'); await backAt(t, 2, 'after Continue');
      await quit(t); await open(); await t.press('#worlds .stages button'); await climb(t, () => __tw.G.cp === 1, 'the first stage was not cleared again'); await quit(t); t.same([await coins(), await open()], [paid, 3], 'coins and stages after the first stage a second time');
    },
    [HATS]: { spec: { flags: { 'spire:profile': JSON.stringify({ xp: 99, hats: ['halo'] }) } }, test: async t => {
      // (one point short of the next level, and a hat bought while the shop was open)
      const hats = () => t.eval(() => [...document.querySelectorAll('#hats button')].map(b => (b.classList.contains('locked') ? 'locked' : b.getAttribute('aria-pressed') === 'true' ? 'on' : 'yours'))), hat = i => t.press(`#hats button:nth-child(${i + 1})`);
      await tab(t, 'you'); const was = await hats(), next = was.indexOf('locked'), late = was.indexOf('locked', next + 1), bought = was.lastIndexOf('yours'); t.need(next > 0 && late > next && bought > late, 'a hat of a later level can be worn already, or the hat bought with coins is lost: ' + was); await hat(next); t.same(await hats(), was, 'the hats after pressing one that is still locked');
      await t.press('#playBtn'); await toTop(t); await t.press('#resMenu'); await tab(t, 'you'); t.same([(await hats())[next], (await hats())[late]], ['yours', 'locked'], 'the hat of the new level, and one of a later level'); await hat(next);
      await t.load(true); await tab(t, 'you'); t.same((await hats())[next], 'on', 'the hat after opening the game again'); await hat(bought); t.same([(await hats())[bought], (await hats())[next]], ['on', 'yours'], 'the hat bought with coins, and the one from before');
    } },
    [TALL]: { spec: { flags: { 'spire:profile': JSON.stringify({ towers: 1, coins: 5, best: { tower: 1 } }) } }, test: async t => {
      const run = async () => { const a = (await saved(t)).coins, n = await t.eval(() => __tw.G.W.sections.length); await toTop(t); const got = await t.eval(() => __tw.coins.filter(c => c.got).length), pay = +(await t.text('#resGain')).match(/\d+/)[0], p = await saved(t); t.check(got > 0, 'no coin was picked up on the way'); t.same(p.coins - a, got + pay, `coins more after a tower with ${got} picked up and ${pay} for the top`); return [n, pay, p]; };
      await t.press('#playBtn'); const [n, pay, p] = await run(); t.same([p.best, p.towers], [{ tower: 1 }, 2], 'the best time after a slower climb, and the towers'); await t.press('#resAgain'); t.same(await t.eval(() => [__tw.G.W.sections.length, __tw.G.finished]), [n, false], 'sections of the next tower, and whether it is over already');
      await quit(t); await tab(t, 'modes'); await t.press('#easyTower'); const [m, less, q] = await run(); t.check(m < n && less < pay, `the easy tower has ${m} sections and pays ${less}, the tall one ${n} and ${pay}`); t.same([q.best.tower, q.best.easy > 5, q.towers], [1, true, 3], 'the best of the tall tower, one for the easy tower, and the towers');
      await t.load(true); t.same(+(await t.text('#youCoins')).replace(/\D/g, ''), q.coins, 'coins on the menu after opening the game again');
    } },
  },
  online: {
    join: async (t, room) => { await t.press('#friendsBtn'); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __tw.G.mode === 'online', 12000, 'could not get into the room'); },
    players: () => 1 + __tw.ents.size,
  },
  breaks: [
    { name: 'nothing is saved', find: "function saveProfile(){store.set('profile',profile)}", put: 'function saveProfile(){}', test: 'reaching the top wins, gives coins and keeps the best time' },
    { name: 'falling does nothing', find: "pl.dead=true;ev.push('die')", put: '', test: 'falling off puts you back at the start and counts' },
    { name: 'nobody comes back after a fall', find: 'if(G.respawnAt&&', put: 'if(false&&', test: 'falling off puts you back at the start and counts' },
    { name: 'a landing is no checkpoint', find: 'if(towerCpOn()&&G.cp>0&&W.cps[G.cp]){const c', put: 'if(false){const c', test: LANDING },
    { name: 'dropping out of a section is no fall', find: 'me.y<W.cps[G.cp].y-4', put: 'me.y<-4', test: LANDING },
    { name: 'the checkpoints switch is not kept', find: "store.set('cpOn',soloCp);", put: '', test: LANDING },
    { name: 'the obby forgets the stage', find: 'if(cp>profile.obbyBest){profile.obbyBest=cp;', put: 'if(cp>profile.obbyBest){', test: OBBY },
    { name: 'a stage pays every time', find: 'if(cp>profile.obbyBest){profile.obbyBest=cp;', put: '{profile.obbyBest=Math.max(cp,profile.obbyBest);', test: OBBY },
    { name: 'every stage can be picked', find: 'b.disabled=i>best;', put: '', test: OBBY },
    { name: 'every hat can be worn', find: 'levelOf(profile.xp).l>=h.lv', put: 'true', test: HATS },
    { name: 'the hat is not kept', find: "myHat=id;store.set('hat',id);", put: 'myHat=id;', test: HATS },
    { name: 'a bought hat is lost', find: 'h.coins?profile.hats.indexOf(h.id)>=0', put: 'h.coins?false', test: HATS },
    { name: 'a slower climb is the best time', find: 'pb=profile.best[k];const nb=!pb||tm<pb;', put: 'pb=profile.best[k];const nb=true;', test: TALL },
    { name: 'the coins on the way count for nothing', find: 'c.got=true;profile.coins++;', put: 'c.got=true;', test: TALL },
    { name: 'Play is always the easy tower', find: 'startSolo(firstTower())', put: 'startSolo(true)', test: TALL },
    { name: 'the easy tower shares its best time', find: "k=G.soloEasy?'easy':'tower'", put: "k='tower'", test: TALL },
    { name: 'the pause does not stop the clock', find: "G.paused=G.mode!=='online'", put: 'G.paused=false' },
    { name: 'a file is missing', find: 'e63334287a3deaa3/lang.js', put: 'e63334287a3deaa3/langs.js' },
  ],
};
