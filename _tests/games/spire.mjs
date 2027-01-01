// Spire
const top = t => t.eval(() => { __tw.autopilot(true); __tw.advance(150); });
// the bot that climbs behind the menu climbs for you until this is true
const climb = async (t, until, words) => t.need(await t.eval(f => { const g = (0, eval)('(' + f + ')'); const { G } = __tw; __tw.autopilot(true, G.mode === 'obby' && G.W.cps[G.cp].route); for (let i = 0; i < 1200 && !g(); i++) __tw.advance(0.25); __tw.autopilot(false); return g(); }, until.toString()), words);
const toTop = async t => { await climb(t, () => __tw.G.finished, 'the top was not reached'); await t.needs(() => !document.querySelector('#results').hidden, 8000, 'no results at the top of the tower'); };
const saved = t => t.eval(() => JSON.parse(localStorage['spire:profile'])), quit = async t => { await t.key('Escape'); await t.press('#leave'); };
const tab = async (t, name) => { if (!await t.seen('#moreCard')) await t.press('#moreBtn'); await t.press(`#moreTabs [data-tab=${name}]`); };
// back on the landing of this checkpoint (0: at the foot), or how far from it
const backAt = async (t, cp, words) => { await t.run(1500); const [dy, d] = await t.eval(cp => { const c = cp ? __tw.G.W.cps[cp] : { x: 0, y: 0, z: 9.6 }; return [__tw.me.y - c.y, Math.hypot(__tw.me.x - c.x, __tw.me.z - c.z)]; }, cp); t.check(Math.abs(dy) < 1.5 && d < 4, `${words}: ${dy.toFixed(1)} above and ${d.toFixed(1)} beside ${cp ? 'landing ' + cp : 'the start'}`); };
// everything up to this stage cleared (without a number: all but the last), and the obby menu open. Gives the stage, from 0
const obbyAt = async (t, stage) => { const n = await t.eval(n => { n ??= __tw.OBBY_STAGES - 1; localStorage['spire:profile'] = JSON.stringify({ coins: 0, xp: 0, obbyBest: n, obbyCp: n }); return n; }, stage); await t.load(true); await tab(t, 'modes'); await t.press('#obbyBtn'); return n; };
// Practice from the menu: this section, at Easy (0), Normal (0.5) or Hard (1)
const practice = async (t, id, d) => { await tab(t, 'modes'); await t.press('#pracBtn'); await t.press(`#pracDiff [data-d="${d}"]`); await t.press(`#mods button:nth-child(${await t.eval(id => __tw.MODS.findIndex(m => m.id === id) + 1, id)})`); t.need(await t.eval(() => __tw.G.mode === 'practice'), 'the section did not open'); };
const PRAC = 'practice keeps the best time of a section for each difficulty, and puts you back for another go', END = 'the last stage ends the obby, and the end screen says what you got', PRIZES = 'the obby pays its prizes in full, and once: for a world, and for the end', PARTS = 'red sends you back, and a crumbling tile gives way under you and grows back', LOOK = 'you walk the way you look, and first person, Invert Y and the sensitivity are kept';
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
    'the hat shop sells its hats to everyone, takes the price once, and a hat you buy stays yours': { spec: { flags: { 'spire:profile': JSON.stringify({ xp: 99, coins: 0, hats: [] }) } }, test: async t => {
      const now = () => t.eval(() => { const p = JSON.parse(localStorage['spire:profile']); return [p.coins, p.hats.length, document.querySelectorAll('#hats .coin').length]; }), purse = async n => { await t.eval(n => { const p = JSON.parse(localStorage['spire:profile']); p.coins = n; localStorage['spire:profile'] = JSON.stringify(p); }, n); await t.load(true); await tab(t, 'you'); };
      const first = () => t.eval(() => { const b = document.querySelector('#hats button:has(.coin)'); b.id = 'want'; return +b.textContent; }); await t.eval(() => __captains.as(null)); await tab(t, 'you'); const n = (await now())[2], cost = await first(); t.same([n > 2, await t.eval(() => !document.querySelector('#hatShopHelp').hidden)], [true, true], 'more than two hats with a price, and the help about buying');
      await purse(cost - 1); await first(); await t.press('#want'); t.same([await t.seen('#hatBuy'), ...await now()], [false, cost - 1, 0, n], 'the Buy button, coins, hats and hats with a price, one coin short'); await purse(cost); await first(); await t.press('#want'); await t.press('#hatBuy'); t.same(await now(), [0, 1, n - 1], 'coins, hats and hats with a price after buying one');
      await t.load(true); await tab(t, 'you'); t.same([...await now(), await t.eval(() => document.querySelectorAll('#hats [aria-pressed=true]:not(.locked)').length)], [0, 1, n - 1, 1], 'the same after opening the game again, and the hat you wear');
    } },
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
    [PRAC]: async t => {
      const go = async (id, d, idle) => { await t.eval(s => { __tw.advance(s); }, idle); await climb(t, () => __tw.G.finished, 'the end of the section was not reached'); return [await t.eval(() => +(__tw.G.t - __tw.G.startT).toFixed(2)), (await saved(t)).prac[id + ':' + d]]; }, back = () => t.needs(() => !__tw.G.finished && Math.hypot(__tw.me.x, __tw.me.y, __tw.me.z - 8.6) < 1.5, 3000, 'it did not put you back at the start of the section');
      await practice(t, 'hops', 1); const [time, best] = await go('hops', 1, 4); t.check(best <= time && best > time - 0.3, `it took ${time} s, kept is ${best}`); await back(); const [slow, kept] = await go('hops', 1, 40); t.same([slow > best + 20, kept], [true, best], `the best after ${slow} s`); await back(); const [fast, less] = await go('hops', 1, 0); t.same([fast < best, less < best], [true, true], `a better time after ${fast} s, and the best kept after it`); await quit(t); t.same((await saved(t)).towers, 0, 'towers climbed after practice');
      await t.load(true); await tab(t, 'modes'); await t.press('#pracBtn'); const list = () => t.eval(() => [document.querySelector('#pracDiff [aria-pressed=true]').dataset.d, [...document.querySelectorAll('#mods button')].flatMap((b, i) => (/\d:\d/.test(b.querySelector('small').textContent) ? __tw.MODS[i].id : []))]);
      t.same(await list(), ['1', ['hops']], 'the difficulty, and the sections with a best time, after opening the game again'); await t.press('#pracDiff [data-d="0"]'); t.same(await list(), ['0', []], 'the same at Easy');
    },
    [END]: async t => {
      const last = await obbyAt(t); t.same(await t.eval(() => [...document.querySelectorAll('#worlds .stages button')].filter(b => b.disabled).length), 0, 'stages you can’t pick on the last one'); await t.press('#obbyGo'); t.same(await t.eval(() => __tw.G.cp), last, 'the landing the last stage starts on'); const a = await saved(t); await toTop(t);
      const [got, xp] = (await t.text('#resGain')).match(/\d+/g).map(Number), b = await saved(t); t.check(got > 0 && b.coins - a.coins >= got && b.coins - a.coins < got + 10 && b.xp - a.xp >= xp, `the end screen says ${got} coins and ${xp} XP, you got ${b.coins - a.coins} and ${b.xp - a.xp}`); t.same([b.obbyBest, b.towers], [last + 1, 0], 'stages cleared and towers climbed'); t.same(await t.seen('#resAgain'), false, 'a button for another tower after the obby');
      await t.press('#resMenu'); await t.load(true); await tab(t, 'modes'); await t.press('#obbyBtn'); await t.press('#obbyGo'); t.same(await t.eval(() => [__tw.G.mode, __tw.G.cp]), ['obby', last], 'where Continue goes once everything is cleared');
    },
    [PRIZES]: async t => {
      const end = await t.eval(() => __tw.WORLDS[0].mods.length), coins = async () => (await saved(t)).coins; await obbyAt(t, end - 1);
      const world = async () => { const a = await coins(); await t.press(`#worlds .world:first-child .stages button:nth-child(${end})`); await climb(t, () => __tw.G.cp >= __tw.WORLDS[0].mods.length, 'the last stage of the first world was not cleared'); await quit(t); await tab(t, 'modes'); await t.press('#obbyBtn'); return await coins() - a; }; const a = await world(), b = await world(); t.check(a > b, `the last stage of a world paid ${a} coins, then ${b}`); t.check(b === 0, `the prize for a world comes again: ${b} coins for its last stage a second time`);
      const top = async () => { await t.press('#obbyGo'); await toTop(t); const n = +(await t.text('#resGain')).match(/\d+/)[0]; await t.press('#resMenu'); await tab(t, 'modes'); await t.press('#obbyBtn'); return n; }; await obbyAt(t); const c = await top(), d = await top(); t.check(c > d, `the first time to the end paid ${c} coins, the second time ${d}`);
    },
    [PARTS]: async t => {
      // (put on the middle of a part, `up` above its top)
      const on = (find, up = 0.05) => t.eval(([find, up]) => { const p = __tw.G.W.parts.find((0, eval)(find)), m = __tw.me; m.x = p.x; m.y = p.y + p.hy + up; m.z = p.z; m.vx = m.vy = m.vz = 0; return p.y + p.hy; }, [find.toString(), up]), y = () => t.eval(() => __tw.me.y);
      await practice(t, 'lava', 0); await on(p => p.kill, 1); await t.needs(() => __tw.G.deaths === 1, 1500, 'standing in red did nothing'); await t.run(1200); t.same(await t.eval(() => [Math.hypot(__tw.me.x, __tw.me.y, __tw.me.z - 8.6) < 1.5, __tw.G.av.root.visible, __tw.me.dead]), [true, true, false], 'back at the start, to be seen, and still down after the red'); await quit(t); t.same((await saved(t)).deaths, 1, 'falls saved');
      await practice(t, 'crumble', 0); const top = await on(p => p.crumble); await t.run(400); t.check(Math.abs(await y() - top) < 0.1, `the tile did not hold for a moment: ${(await y()).toFixed(1)}, its top is ${top.toFixed(1)}`); await t.run(1100); t.check(await y() < top - 0.7, 'the tile never gave way'); await on(p => p.crumble); await t.run(400); t.check(await y() < top - 0.3, 'the tile was back at once'); await t.run(5000); await on(p => p.crumble); await t.run(400); t.check(Math.abs(await y() - top) < 0.1, 'the tile never grew back'); t.same(await t.eval(() => __tw.G.deaths), 0, 'falls after dropping on the grass');
    },
    [LOOK]: async t => {
      // (on open grass: the first block of a section stands somewhere else every time)
      const walk = async () => { const a = await t.eval(() => { const m = __tw.me, high = __tw.G.W.parts.filter(p => p.y + p.hy > 0.05); m.x = 0; m.z = 8.6; while (m.z < 60 && high.some(p => Math.hypot(p.x, p.z - m.z) < 4 + Math.hypot(p.hx, p.hz))) m.z++; return [m.x, m.z]; }); await t.key('w', 400); const b = await t.eval(() => [__tw.me.x, __tw.me.z]); return [b[0] - a[0], b[1] - a[1]]; };
      // how far the view turns, sideways and down, when the mouse goes this far
      const look = async (dx, dy) => { const at = () => t.eval(() => [__tw.G.camYaw, __tw.G.camPitch]); await t.page.mouse.move(683, 384); await t.run(34); await t.eval(() => { __tw.G.camPitch = 0.3; }); const a = await at(); await t.drag(683, 384, 683 + dx, 384 + dy, 340); const b = await at(); return [b[0] - a[0], b[1] - a[1]]; };
      await practice(t, 'hops', 0); let [x, z] = await walk(); t.check(z < -1 && Math.abs(x) < 0.3, `W went ${x.toFixed(1)} to the side and ${(-z).toFixed(1)} ahead`); await t.key('r'); await t.run(1200); const [turn] = await look(290, 0); t.check(turn < -0.3, `the mouse to the right turned the view by ${turn.toFixed(2)}`);
      [x, z] = await walk(); const yaw = await t.eval(() => __tw.G.camYaw); t.check(x > 0.8 && Math.abs(Math.atan2(-x, -z) - yaw) < 0.2, `after a turn to the right (to ${yaw.toFixed(2)}) W went ${x.toFixed(1)} to the side and ${(-z).toFixed(1)} ahead`); const [across, down] = await look(60, 60); await t.key('v'); t.same(await t.eval(() => __tw.fpOn()), true, 'first person after V');
      await quit(t); await tab(t, 'set'); await t.press('#invY [data-v="1"]'); await t.page.focus('#sens'); await t.key('End'); await t.load(true); await practice(t, 'hops', 0); t.same(await t.eval(() => __tw.fpOn()), true, 'first person after opening the game again');
      const [far, up] = await look(60, 60); t.check(down * up < 0, `the mouse down turned the view by ${down.toFixed(2)}, with Invert Y by ${up.toFixed(2)}`); t.check(far / across > 1.6, `the same movement turns the view by ${across.toFixed(2)}, with the highest sensitivity by ${far.toFixed(2)}`);
    },
  },
  online: {
    join: async (t, room) => { await t.press('#friendsBtn'); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __tw.G.mode === 'online', 12000, 'could not get into the room'); },
    players: () => 1 + __tw.ents.size,
  },
  breaks: [
    { name: 'the first time to the end is nothing special', find: 'const coins=first?100:10,xp=first?300:40;', put: 'const coins=10,xp=40;', test: PRIZES },
    { name: 'the last checkpoint already counts as the end', find: 'if(fresh&&cp<OBBY_STAGES){', put: 'if(fresh){', test: PRIZES },
    { name: 'a world pays every time', find: 'if(fresh)addCoins(20,', put: 'if(cp>=profile.obbyBest)addCoins(20,', test: PRIZES },
    { name: 'the hat shop is shut', find: 'const HAT_SHOP_OPEN=true;', put: 'const HAT_SHOP_OPEN=false;', test: 'the hat shop sells its hats to everyone, takes the price once, and a hat you buy stays yours' },
    { name: 'a hat costs nothing', find: 'profile.coins-=h.coins;profile.hats.push(h.id);', put: 'profile.hats.push(h.id);', test: 'the hat shop sells its hats to everyone, takes the price once, and a hat you buy stays yours' },
    { name: 'nothing is saved', find: "function saveProfile(){store.set('profile',profile)}", put: 'function saveProfile(){}', test: 'reaching the top wins, gives coins and keeps the best time' },
    { name: 'falling does nothing', find: "pl.dead=true;ev.push('die')", put: '', test: 'falling off puts you back at the start and counts' },
    { name: 'nobody comes back after a fall', find: 'if(G.respawnAt&&', put: 'if(false&&', test: 'falling off puts you back at the start and counts' },
    { name: 'a landing is no checkpoint', find: 'if(towerCpOn()&&G.cp>0&&W.cps[G.cp]){const c', put: 'if(false){const c', test: LANDING },
    { name: 'dropping out of a section is no fall', find: 'me.y<W.cps[G.cp].y-4', put: 'me.y<-4', test: LANDING },
    { name: 'the checkpoints switch is not kept', find: "store.set('cpOn',soloCp);", put: '', test: LANDING },
    { name: 'the obby forgets the stage', find: 'if(fresh&&cp<OBBY_STAGES){profile.obbyBest=cp;', put: 'if(fresh&&cp<OBBY_STAGES){', test: OBBY },
    { name: 'a stage pays every time', find: 'if(fresh&&cp<OBBY_STAGES){profile.obbyBest=cp;', put: 'if(cp<OBBY_STAGES){profile.obbyBest=Math.max(cp,profile.obbyBest);', test: OBBY },
    { name: 'every stage can be picked', find: 'b.disabled=i>best;', put: '', test: OBBY },
    { name: 'every hat can be worn', find: 'levelOf(profile.xp).l>=h.lv', put: 'true', test: HATS },
    { name: 'the hat is not kept', find: "myHat=id;store.set('hat',id);", put: 'myHat=id;', test: HATS },
    { name: 'a bought hat is lost', find: 'h.coins?profile.hats.indexOf(h.id)>=0', put: 'h.coins?false', test: HATS },
    { name: 'a slower climb is the best time', find: 'pb=profile.best[k];const nb=!pb||tm<pb;', put: 'pb=profile.best[k];const nb=true;', test: TALL },
    { name: 'the coins on the way count for nothing', find: 'c.got=true;profile.coins++;', put: 'c.got=true;', test: TALL },
    { name: 'Play is always the easy tower', find: 'startSolo(firstTower())', put: 'startSolo(true)', test: TALL },
    { name: 'the easy tower shares its best time', find: "k=G.soloEasy?'easy':'tower'", put: "k='tower'", test: TALL },
    { name: 'a slower practice replaces the best', find: "nb=!pb||tm<pb;if(nb)profile.prac[key]=r2(tm)", put: "nb=true;if(nb)profile.prac[key]=r2(tm)", test: PRAC },
    { name: 'practice has one best for all difficulties', find: "profile.prac[m.id+':'+G.pracD]", put: "profile.prac[m.id+':1']", test: PRAC },
    { name: 'practice ends after one go', find: "if(G.mode==='practice'&&G.W===W){respawnMe();", put: "if(false){respawnMe();", test: PRAC },
    { name: 'the end of the obby pays nothing', find: 'addCoins(coins);addXp(xp);\n    showResults(\'Obby', put: 'addXp(xp);\n    showResults(\'Obby', test: END },
    { name: 'the obby has no end', find: "}else if(G.mode==='obby'){\n    const first", put: "}else if(false){\n    const first", test: END },
    { name: 'Continue starts at the first stage', find: 'G.cp=clamp(stage|0,0,OBBY_STAGES-1);', put: 'G.cp=0;', test: END },
    { name: 'red does nothing', find: 'if(p.kill){if(!killNow(p,t))continue;', put: 'if(p.kill){continue;', test: PARTS },
    { name: 'crumbling tiles hold', find: 'if(p.crumble&&p.touch>=0){', put: 'if(false){', test: PARTS },
    { name: 'a crumbled tile stays away', find: 'if(e>=PHYS.CRUMBLE&&e<PHYS.CRUMBLE+PHYS.CRUMBLE_BACK)return false;', put: 'if(e>=PHYS.CRUMBLE)return false;', test: PARTS },
    { name: 'you walk north wherever you look', find: 'const s=Math.sin(G.camYaw),c=Math.cos(G.camYaw);', put: 'const s=0,c=1;', test: LOOK },
    { name: 'first person is not kept', find: "G.view=v;store.set('view',v);", put: 'G.view=v;', test: LOOK },
    { name: 'Invert Y does nothing', find: '(invY?-dy:dy)', put: '(dy)', test: LOOK },
    { name: 'the sensitivity is not kept', find: "store.set('sens',sens);", put: '', test: LOOK },
    { name: 'the pause does not stop the clock', find: "G.paused=G.mode!=='online'", put: 'G.paused=false' },
    { name: 'a file is missing', find: 'e63334287a3deaa3/lang.js', put: 'e63334287a3deaa3/langs.js' },
  ],
};
