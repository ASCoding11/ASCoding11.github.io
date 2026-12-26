// Road Rascals (a preview, open on this machine)
const G = (t, f, a) => t.eval(f, a), KEYS = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'], SWIPE = [[0, -60], [60, 0], [0, 60], [-60, 0]];
const press = async (t, d) => { if (!t.touch) return t.key(KEYS[d], 30); if (!d) return t.tapAt(195, 330); await t.drag(195, 330, 195 + SWIPE[d][0], 330 + SWIPE[d][1], 60); };
// hops to this row with real presses; which way to go next comes from the search the game's own bots use
const hopTo = async (t, row) => {
  for (let i = 0; i < 160; i++) {
    const d = await G(t, row => { const g = __rh.G, p = g.me, R = __rh.R; if (g.res || !p.alive) return 'out'; if (p.hop || p.q.length) return -1; if (p.best >= row) return 'there'; let a = 1; while (a < 9 && (g.Rn.C.lane(p.r + a).k !== 'grass' || g.Rn.C.lane(p.r + a).up)) a++; return R.plan(g.Rn.C, p, g.Rn.t, { ahead: a, cd: 0.13, mar: 0.12, max: 420 }).moves[0] ?? -1; }, row);
    if (d === 'there') return; t.need(d !== 'out', `knocked out on the way to row ${row}`); if (d < 0) await t.run(50); else { await press(t, d); await t.run(100); }
  } t.need(false, `never got to row ${row}`);
};
// puts you on the first road at or after this row, and waits for a car
const hit = async (t, from) => { const r = await G(t, from => { const g = __rh.G, p = g.me; let r = from; while (g.Rn.C.lane(r).k !== 'road') r++; p.r = p.best = r; p.x = 0; p.hop = 0; p.q.length = 0; return r; }, from); await t.needs(() => !__rh.G.me.alive, 15000, 'no car ever came'); t.same(await G(t, () => __rh.G.me.dk), 'car', 'what knocked you out'); return r; };
// you on open grass in front of the first lane from this row on that `want` says yes to, straight behind it, and nothing can hit you
const before = (t, from, want) => t.eval(([from, want]) => { const g = __rh.G, C = g.Rn.C, f = (0, eval)('(' + want + ')'), free = (l, x) => !(l.b || [])[x + 6]; for (let r = from; r < 600; r++) { const l = C.lane(r), p = C.lane(r - 1); if (!f(l) || p.k !== 'grass' || p.up) continue; const x = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5].find(x => free(p, x) && free(l, x)); if (x === undefined) continue; Object.assign(g.me, { r: r - 1, best: r - 1, x, hop: 0, ride: -1, inv: 1e9 }); g.me.q.length = 0; return r; } return 0; }, [from, String(want)]);
const saved = t => t.eval(() => JSON.parse(localStorage['roadhop:save'])), go = t => t.needs(() => __rh.G.go && __rh.G.Rn.t >= __rh.G.go, 5000, 'the round never started'), menu = async t => { await (t.touch ? t.press('#pause') : t.key('Escape')); await t.press('#pMenu'); };

export default {
  ready: () => window.__rh && __rh.G.Rn && __rh.G.mode === 'menu',
  start: t => t.press('#bPlay'),
  playing: () => __rh.G.mode === 'endless' && !__rh.G.res && !__rh.G.paused, now: () => { const g = __rh.G; return [g.Rn.t.toFixed(2), g.me.x.toFixed(2), g.me.r, g.me.best]; },
  play: t => hopTo(t, 6),
  pause: t => (t.touch ? t.press('#pause') : t.key('Escape')), paused: () => __rh.G.paused && !document.querySelector('#ovPause').hidden, resume: t => t.press('#pGo'),
  more: t => hopTo(t, 9),
  restart: async t => { await menu(t); await t.press('#bPlay'); }, fresh: () => __rh.G.me.best === 0 && __rh.G.me.coins === 0 && document.querySelector('#score b').textContent === '0',
  toSave: async t => { await hopTo(t, 7); await menu(t); },
  saves: ['roadhop:save'], saved: () => { const s = __rh.sv; return [s.best, s.runs, s.rows, s.coins, s.own, s.ch]; },

  rules: {
    'each new row is a point, a car ends the run, and the best is kept': { sizes: ['computer', 'phone'], test: async t => {
      await t.press('#bPlay'); await hopTo(t, 5); const score = () => t.eval(() => [__rh.G.me.best, +document.querySelector('#score b').textContent]); t.same(await score(), [5, 5], 'the row and the score'); await t.needs(() => !__rh.G.me.hop, 2000, 'still in the air'); await G(t, () => { const p = __rh.G.me; let r = 2; while (__rh.G.Rn.C.lane(r).k !== 'grass' || __rh.G.Rn.C.lane(r - 1).k !== 'grass') r++; p.r = p.best = r; p.x = [0, 1, -1, 2, -2, 3, -3].find(x => !(__rh.G.Rn.C.lane(r).b || [])[x + 6] && !(__rh.G.Rn.C.lane(r - 1).b || [])[x + 6]); });
      const top = await G(t, () => __rh.G.me.best); await press(t, 2); await t.run(250); t.same(await G(t, () => [__rh.G.me.r, __rh.G.me.best]), [top - 1, top], 'the row and the score after hopping back'); await press(t, 0); await t.run(250); t.same(await G(t, () => [__rh.G.me.r, __rh.G.me.best]), [top, top], 'after hopping forward again');
      const row = await hit(t, 12); await t.needs(() => !document.querySelector('#res').hidden, 3000, 'no results'); await t.run(300); await t.fits('the results'); t.same([await t.text('#resN'), await t.text('#resT'), (await saved(t)).best, (await saved(t)).runs], [String(row), 'New best!', row, 1], 'the results, the best and the runs');
      await t.press('#rAgain'); t.same(await t.eval(() => [__rh.G.me.best, __rh.G.me.alive, document.querySelector('#score small').textContent]), [0, 1, 'best ' + row], 'the next run');
    } },
    'coins you hop onto are yours, and buy a character once': async t => {
      await t.press('#bPlay'); await t.eval(() => { __rh.sv.mis.forEach(m => { m.t = 3; }); const g = __rh.G, C = g.Rn.C; for (let r = 2; r < 200; r++) { const l = C.lane(r), c = l.k === 'grass' && l.coins[0]; if (c && !l.up && C.lane(r - 1).k === 'grass' && !(C.lane(r - 1).b || [])[c.c + 6]) { Object.assign(g.me, { r: r - 1, best: r - 1, x: c.c, hop: 0 }); window.worth = c.v; return; } } });
      const worth = await t.eval(() => window.worth); t.need(worth > 0, 'no coin was found'); await t.run(50); await press(t, 0); await t.run(300); t.same([await G(t, () => __rh.G.me.coins), await t.text('#coinN')], [worth, String(worth)], 'coins after hopping onto one'); await menu(t); t.same((await saved(t)).coins, worth, 'coins kept after the run');
      await t.eval(() => { __rh.sv.coins = 100; __rh.hud(true); }); await t.press('#bCast'); const [id, cost] = await t.eval(() => { const c = RHCast.LIST.find(c => c.cost > 60 && c.cost < 100); return [c.id, c.cost]; }), dear = await t.eval(() => RHCast.LIST.find(c => c.cost > 100).id); await t.press(`.ch[data-id=${dear}]`); if (await t.seen('#buyCh')) await t.eval(() => document.querySelector('#buyCh').click()); t.same(await G(t, () => [__rh.sv.coins, __rh.sv.own.length]), [100, 1], 'coins and characters after trying one that costs more');
      await t.press(`.ch[data-id=${id}]`); await t.press('#buyCh'); await t.load(true); t.same(await G(t, () => [__rh.sv.coins, __rh.sv.own, __rh.sv.ch]), [100 - cost, ['basil', id], id], 'coins, characters and who you are after opening the game again');
    },
    'in a race a car sends you back, and the first over the line gets paid': async t => {
      await t.press('#bRace'); await t.press('#segMode [data-v=race]'); await t.press('#segLvl [data-v="1"]'); await t.press('#raceGo'); await t.run(500); await press(t, 0); await t.run(300); t.same(await G(t, () => [__rh.G.Rn.ps.length, __rh.G.me.best]), [6, 0], 'racers, and your row when you hop before the start'); await go(t); await hopTo(t, 1); const safe = await G(t, () => __rh.G.me.sr);
      await hit(t, 4); await t.needs(() => __rh.G.me.alive, 3000, 'you never came back'); t.same(await G(t, () => [__rh.G.me.r, __rh.G.res]), [safe, false], 'the row you came back on, and whether it is over'); await G(t, () => { const p = __rh.G.me; Object.assign(p, { r: 59, best: 59, x: [0, 1, -1, 2, -2].find(x => !(__rh.G.Rn.C.lane(60).b || [])[x + 6]), hop: 0, inv: 1e9, ride: -1 }); }); const had = (await saved(t)).coins;
      await press(t, 0); await t.needs(() => !document.querySelector('#res').hidden, 4000, 'the race never ended'); t.same([await t.text('#resN'), await t.text('#resT')], ['1st', 'First over the line!'], 'the results'); const s = await saved(t); t.same([s.wins, s.coins - had - await G(t, () => __rh.G.me.coins)], [1, 25], 'rounds won, and the prize for first against Normal bots');
    },
    'last one standing: one life each, and the last one left wins': async t => {
      await t.press('#bRace'); await t.press('#segMode [data-v=stand]'); await t.press('#segLvl [data-v="0"]'); await t.press('#raceGo'); await go(t); await G(t, () => { __rh.G.bots.length = 0; }); await hit(t, 4); await t.needs(() => !document.querySelector('#res').hidden, 3000, 'the round goes on after you are out'); t.same([await t.text('#resN'), (await saved(t)).wins], ['6th', 0], 'your place when you are the first one out, and rounds won');
      await t.press('#rAgain'); await go(t); await G(t, () => { const g = __rh.G; g.bots.length = 0; g.Rn.ps.slice(1).forEach((p, i) => { p.r = p.best = 1; p.alive = 0; p.dt = g.Rn.t - i * 0.01; }); }); await t.needs(() => !document.querySelector('#res').hidden, 3000, 'the round goes on with one left'); t.same([await t.text('#resN'), await t.text('#resT'), (await saved(t)).wins], ['1st', 'Last one standing!', 1], 'the results, and rounds won');
    },
    'the daily course is the same all day, and keeps today’s best': async t => {
      const course = () => G(t, () => { const C = __rh.G.Rn.C; return Array.from({ length: 30 }, (_, r) => { const l = C.lane(r); return [l.k, l.w, l.v, (l.cars || []).map(c => c.x)]; }); });
      await t.press('#bDaily'); const one = await course(), had = (await saved(t)).coins; t.same([(await saved(t)).streak, had], [1, 20], 'days in a row, and the coins for the first'); await hopTo(t, 6); await G(t, () => { __rh.G.me.r = 3; }); await t.needs(() => !document.querySelector('#res').hidden, 25000, 'nothing ended the run'); const best = await G(t, () => __rh.G.me.best); t.same([(await saved(t)).day.d, (await saved(t)).day.s], [20261220, best], 'the day and its best');
      await t.load(true); t.same(await t.text('#dailySub'), `Your best today: ${best}`, 'the menu'); await t.press('#bDaily'); t.same(await course(), one, 'the course the second time'); t.check(await G(t, () => !!__rh.G.ghost), 'your best run isn’t there to chase'); t.same([(await saved(t)).coins >= had, (await saved(t)).streak], [true, 1], 'coins kept, and days in a row after playing twice');
    },
    'with two on one keyboard the one left wins the round, and three rounds win the match': async t => {
      const rows = () => G(t, () => __rh.G.Rn.ps.map(p => p.r)), tally = () => t.text('#score small'), out = async () => { await go(t); await G(t, () => { const g = __rh.G, C = g.Rn.C; let r = 6; while (C.lane(r).k !== 'grass' || C.lane(r).b[6]) r++; Object.assign(g.Rn.ps[1], { r, best: r, x: 0, hop: 0 }); }); await hit(t, 4); await t.needs(() => !document.querySelector('#res').hidden, 3000, 'the round goes on with one left'); return [await t.text('#resN'), (await t.text('#resT')).includes('2')]; };
      await t.press('#bDuo'); await t.press('#duoGo'); await go(t); await t.key('w', 30); await t.run(250); const a = await rows(); await t.key('ArrowUp', 30); await t.run(250); t.same([a, await rows()], [[1, 0], [1, 1]], 'the rows of the two after W, and after the up arrow too');
      t.same(await out(), ['0–1', true], 'the rounds each has won once a car has hit the first player, and whether it names the second'); await t.press('#rAgain'); t.same(await tally(), '0–1', 'the rounds won so far in the next round'); await G(t, () => { __rh.G.duo[1] = 2; }); t.same([await out(), await G(t, () => !!__rh.G.duoWon)], [['0–3', true], true], 'the third round won, and whether that is the match'); await t.press('#rAgain'); t.same(await tally(), '0–0', 'the rounds won in the rematch');
    },
    'a mission pays once, the moment it is done, and a new world pays too': async t => {
      const pay = +(await G(t, () => { const i = __rh.sv.mis.findIndex(m => m.k === 'row'); return document.querySelectorAll('.misBox')[0].children[i].querySelector('b').textContent; })), coins = async () => +(await t.text('#coinN')).replace(/\D/g, ''), list = () => G(t, () => __rh.sv.mis.map(m => m.k + m.t)), had = await list(); t.need(pay > 0 && had.includes('row0'), 'no mission to reach a row at the start: ' + had);
      const world = async () => { await t.press('#bPlay'); const c = await coins(); t.need(await before(t, 25, l => l.gate), 'no second world'); await press(t, 0); await t.run(300); return [await coins() - c, await G(t, () => __rh.G.bonus)]; }, [got, bonus] = await world(); t.check(bonus > 0, 'a new world pays nothing'); t.same(got, pay + bonus, 'coins for the first row of the second world, with a mission for it'); await menu(t);
      const now = await list(); t.same([now.length, now.includes('row0'), now.filter(m => had.includes(m)).length], [3, false, 2], 'how many missions there are after that, whether the done one is still there, and how many of the others are'); const c = await coins(); await t.load(true); t.same([await list(), await coins()], [now, c], 'missions and coins after opening the game again'); t.same((await world())[0], bonus, 'coins for the same row in the next run');
    },
    'a boat carries you along, and beside it is the water': async t => {
      const wet = l => l.k === 'water', boat = on => t.needs(on => { const g = __rh.G, R = __rh.R, l = g.Rn.C.lane(g.me.r + 1), n = l.cars.filter((c, i) => Math.abs(R.carX(l, i, g.Rn.t + R.HOP) - g.me.x) < c.n / 2 + (on ? -0.4 : 1)).length; return on ? n > 0 : !n; }, 20000, on ? 'no boat ever came' : 'there is no gap between the boats', on); await t.press('#bPlay'); t.need(await before(t, 5, wet), 'no river'); await boat(true); await press(t, 0); await t.run(200); const at = () => G(t, () => [__rh.G.me.alive, __rh.G.me.x, __rh.G.me.r]), v = await G(t, () => { const l = __rh.G.Rn.C.lane(__rh.G.me.r); return l.v * l.dir; }), a = await at(); await t.run(500); const b = await at(); t.same([a[0], b[0], b[2] - a[2]], [1, 1, 0], 'alive on the boat, still so after half a second, and rows moved'); t.check(Math.abs(b[1] - a[1] - v / 2) < 0.1, `in half a second a boat that goes ${v.toFixed(2)} a second took you ${(b[1] - a[1]).toFixed(2)}`);
      await t.needs(() => !__rh.G.me.alive, 15000, 'the boat never took you out of town'); t.same(await G(t, () => [__rh.G.me.dk, Math.abs(__rh.G.me.x) > 6.5]), ['swept', true], 'how it ended on the boat, and whether that was at the edge'); await t.press('#rAgain'); t.need(await before(t, 5, wet), 'no river in the second run'); await boat(false); await press(t, 0); await t.needs(() => !document.querySelector('#res').hidden, 3000, 'the run goes on in the water'); t.same(await G(t, () => __rh.G.me.dk), 'splash', 'how it ended beside the boats');
    },
    'today’s best is kept when you leave the daily course before it ends': async t => {
      await t.press('#bDaily'); await hopTo(t, 6); const n = await G(t, () => __rh.G.me.best); await menu(t); t.check((await t.text('#dailySub')).includes(n), `you left the daily course on row ${n}, and the menu says: ${await t.text('#dailySub')}`);
    },
  },
  online: {
    join: async (t, room, seat, both) => { await t.press('#bOnline'); await t.page.fill('#name', 'tester' + seat); await t.page.fill('#room', room); await t.press('#joinRoom'); t.need(await both(12000, () => t.eval(() => __rh.N.on && !document.querySelector('#lobby').hidden)), 'could not get into the room'); },
    players: () => __rh.N.humans().length,
    then: async (a, b, both) => {
      await a.press('#netStart'); const on = t => t.eval(() => __rh.G.mode === 'online' && __rh.G.Rn.t >= __rh.G.go); a.need(await both(9000, async () => await on(a) && await on(b)), 'the round did not start for both'); a.same(await a.eval(() => __rh.G.Rn.C.seed), await b.eval(() => __rh.G.Rn.C.seed), 'the course'); const row = t => t.eval(() => __rh.G.Rn.ps.find(p => p.nid && p !== __rh.G.me && !p.bot).r);
      let me = 0, seen = 0; for (let i = 0; i < 10 && !(me > 0 && seen === me); i++) { await a.key('ArrowUp', 30); await both(700); me = await a.eval(() => __rh.G.me.r); seen = await row(b); } a.check(me > 0 && seen === me, `the first player is on row ${me}, the second window shows them on row ${seen}`);
    },
  },
  breaks: [
    { name: 'a hop counts a row too many', file: 'core.js', find: "p.best = p.r; say(p, 'row', p.r);", put: "p.best = p.r + 1; say(p, 'row', p.r);", test: 'each new row is a point, a car ends the run, and the best is kept' },
    { name: 'cars never hit you', file: 'core.js', find: "function die(p, k, t, v) { if (!p.alive) return;", put: "function die(p, k, t, v) { if (!p.alive || k === 'car') return;", test: 'each new row is a point, a car ends the run, and the best is kept' },
    { name: 'swipes do nothing', file: 'game.js', find: 'press(Math.abs(dx) > Math.abs(dy) ?', put: '0 && press(Math.abs(dx) > Math.abs(dy) ?', test: 'each new row is a point, a car ends the run, and the best is kept', size: 'phone' },
    { name: 'characters are free', file: 'game.js', find: 'sv.coins -= c.cost; sv.own.push(look);', put: 'sv.own.push(look);', test: 'coins you hop onto are yours, and buy a character once' },
    { name: 'a race ends when a car hits you', file: 'core.js', find: "if (Rn.mode === 'race' && !p.alive && Rn.t > p.dt + 1.3 && !p.fin) respawn(Rn.C, p, Rn.t);", put: '', test: 'in a race a car sends you back, and the first over the line gets paid' },
    { name: 'the last one left wins nothing', file: 'game.js', find: "if (at === 1) { sv.wins++; count('win', 1);", put: 'if (at === 1) {', test: 'last one standing: one life each, and the last one left wins' },
    { name: 'the daily course changes', file: 'game.js', find: "seed: R.hash('road-rascals-' + d)", put: "seed: R.hash('road-rascals-' + d + sv.coins)", test: 'the daily course is the same all day, and keeps today’s best' },
    { name: 'one player hops with both sets of keys', file: 'game.js', find: "var p = G.mode === 'duo' ? G.Rn.ps[who] : G.me;", put: 'var p = G.me;', test: 'with two on one keyboard the one left wins the round, and three rounds win the match' },
    { name: 'every round starts the match again', file: 'game.js', find: 'startDuo(!G.duoWon)', put: 'startDuo()', test: 'with two on one keyboard the one left wins the round, and three rounds win the match' },
    { name: 'a match never ends', file: 'game.js', find: 'var won = G.duo[i] >= 3;', put: 'var won = false;', test: 'with two on one keyboard the one left wins the round, and three rounds win the match' },
    { name: 'a mission pays nothing', file: 'game.js', find: 'sv.done[m.k] = m.t + 1; sv.coins += misPay(m);', put: 'sv.done[m.k] = m.t + 1;', test: 'a mission pays once, the moment it is done, and a new world pays too' },
    { name: 'a mission can be done again', file: 'game.js', find: 'm.ok = 1; sv.done[m.k] = m.t + 1;', put: 'm.ok = 1;', test: 'a mission pays once, the moment it is done, and a new world pays too' },
    { name: 'a new world pays nothing', file: 'game.js', find: 'G.bonus += 10; sv.coins += 10;', put: 'G.bonus += 10;', test: 'a mission pays once, the moment it is done, and a new world pays too' },
    { name: 'the boat floats off without you', file: 'core.js', find: 'if (p.ride >= 0) p.x = carX(l, p.ride, t) + p.off;', put: '', test: 'a boat carries you along, and beside it is the water' },
    { name: 'you can stand on the water', file: 'core.js', find: "say(p, 'log'); }\n      else { die(p, 'splash', t); return; }", put: "say(p, 'log'); }", test: 'a boat carries you along, and beside it is the water' },
    { name: 'nobody sees your hops', file: 'net.js', find: "this.a.push([this.s].concat(e));", put: '', test: 'online' },
    { name: 'the pause does not stop the traffic', file: 'game.js', find: 'else if (!G.paused) { G.acc += dt;', put: 'else { G.acc += dt;' },
    { name: 'nothing is saved', file: 'game.js', find: "try { localStorage.setItem('roadhop:save', JSON.stringify(sv)); } catch (e) {}", put: '' },
  ],
  known: [{ test: 'today’s best is kept when you leave the daily course before it ends', has: 'you left the daily course on row', bug: 'your best on today’s course is lost when you leave the run with Menu, or close the page, before it ends' }],
};
