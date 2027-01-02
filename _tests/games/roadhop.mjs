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

const BETTER = 'the ranking keeps the better of your rows, unless it can’t be played back any more, and a best is sent once';
const OLDTAB = 'a tab left open leaves alone the best of today from another tab or device';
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
    'a best of today that did not get through is sent again': async t => {
      const at = () => t.db.at(`rooms/cr-d20261220/players/${t.uid}/s`); await t.page.addInitScript(() => { window.__rhNet = 1; }); await t.load(true);
      await G(t, () => { __rh.N.postDay = () => new Promise(() => {}); }); await t.press('#bDaily'); await hopTo(t, 6); const n = await G(t, () => __rh.G.me.best); await menu(t); await t.run(500); t.same(at(), null, 'the ranking while nothing gets through');
      await t.load(true); await t.run(4000); t.same(at(), n, 'the row on the ranking after opening the game again'); await t.needs(() => JSON.parse(localStorage['roadhop:save']).day.sent === 1, 3000, 'it does not know that it was sent');
    },
    'today’s best is kept when you leave the daily course before it ends': async t => {
      await t.press('#bDaily'); await hopTo(t, 6); const n = await G(t, () => __rh.G.me.best); await menu(t); t.check((await t.text('#dailySub')).includes(n), `you left the daily course on row ${n}, and the menu says: ${await t.text('#dailySub')}`);
      await t.press('#bDaily'); await hopTo(t, 2); await menu(t); t.check((await t.text('#dailySub')).includes(n), `after a shorter go the menu says: ${await t.text('#dailySub')}, not ${n}`);
      await t.press('#bDaily'); await hopTo(t, n + 2); const m = await G(t, () => __rh.G.me.best); await t.load(true); t.check((await t.text('#dailySub')).includes(m), `the page was closed on row ${m}, and the menu says: ${await t.text('#dailySub')}`);
    },
    [OLDTAB]: async t => {
      const row = d => `rooms/cr-d${d}/players/${t.uid}`, me = { n: 'Guest', c: '#fff', x: 0, z: 0, h: 0, ts: 1, ch: 0, rp: 'x' }, today = 20261220, day = async () => { const s = await saved(t); return [s.best, s.day.d, s.day.s]; }; await t.page.addInitScript(() => { window.__rhNet = 1; }); await t.load(true);
      const other = async (d, s) => { await t.eval(([d, s]) => { const o = JSON.parse(localStorage['roadhop:save']); o.best = Math.max(o.best, s); o.day = { d, s, rp: 'x', sent: 1 }; localStorage['roadhop:save'] = JSON.stringify(o); localStorage['roadhop:posted'] = d; }, [d, s]); await t.db.write([[row(d), { ...me, s }]], null); };
      await t.press('#bDaily'); await hopTo(t, 2); await other(today, 40); await menu(t); await t.run(1000); t.same([await day(), t.db.at(row(today) + '/s')], [[40, today, 40], 40], 'best, day and best of the day in the save, and on the ranking, after leaving a short run here');
      await t.press('#bDaily'); await hopTo(t, 2); await G(t, () => { __rh.G.day = 20261219; }); await menu(t); await t.run(1000); t.same([await day(), t.db.at(row(today) + '/s'), t.db.at(row(20261219) + '/s')], [[40, today, 40], 40, null], 'the same, and the ranking of yesterday, after leaving a run begun yesterday');
    },
    [BETTER]: async t => {
      const row = `rooms/cr-d20261220/players/${t.uid}`, at = () => t.db.at(row + '/s'), local = o => t.eval(o => { const s = JSON.parse(localStorage['roadhop:save']); Object.assign(s.day, o); localStorage['roadhop:save'] = JSON.stringify(s); }, o); await t.page.addInitScript(() => { window.__rhNet = 1; }); await t.load(true);
      await t.press('#bDaily'); await hopTo(t, 6); await menu(t); await t.run(1500); const mine = (await saved(t)).day, n = mine.s; t.same([at(), mine.sent], [n, 1], 'your row on the ranking, and whether it is known to be there'); await local({ s: 2, rp: 'x', sent: 0 }); await t.load(true); await t.run(4000); t.same([at(), (await saved(t)).day.sent], [n, 1], `the ranking, where another device put ${n}, after this one sent its 2, and whether that is settled`);
      await t.db.write([[row, { n: 'Guest', c: '#fff', x: 0, z: 0, h: 0, ts: 1, ch: 0, rp: 'x', s: 90 }]], null); await local({ s: n, rp: mine.rp, sent: 0 }); await t.load(true); await t.run(4000); t.same(at(), n, 'the ranking after a row that can’t be played back any more, and yours sent again');
      await local({ sent: 0 }); await t.load(true); let posts = 0; await G(t, () => { const N = __rh.N; window.__posts = 0; N.postDay = () => { window.__posts++; return new Promise(() => {}); }; }); await t.run(4000); for (let i = 0; i < 2; i++) { await t.press('#bDaily'); await hopTo(t, 1); await menu(t); } posts = await t.eval(() => window.__posts); t.same(posts, 1, 'times your best was sent while the first was still on its way');
    },
    'on a new day the best of yesterday is not the best of today': async t => {
      await t.eval(() => { const o = JSON.parse(localStorage['roadhop:save'] || '{}'); Object.assign(o, { best: 40, lastDay: 20261219, streak: 1, day: { d: 20261219, s: 40, rp: 'x', sent: 1 } }); localStorage['roadhop:save'] = JSON.stringify(o); }); await t.load(true); await t.press('#bDaily'); await t.run(500); const sign = () => t.eval(() => /daily · best (\d+)/.exec(document.body.textContent)?.[1]);
      t.same([await sign(), (await saved(t)).streak], ['0', 2], 'today’s best on the sign in the first run of the day, and days in a row'); await hopTo(t, 3); const n = await G(t, () => __rh.G.me.best); await menu(t); const s = await saved(t); t.same([s.day.d, s.day.s, s.best], [20261220, n, 40], 'the day in the save, its best, and the best of all');
    },
    'the ranking finds the real runs under hundreds of rows that do not play back to what they say': async t => {
      await t.eval(() => { window.__rhNet = 1; }); await t.press('#bDaily'); await hopTo(t, 6); await menu(t); await t.run(1500); const mine = (await saved(t)).day, day = await t.eval(() => __rh.N.day()), at = 'rooms/cr-d' + day + '/players/';
      const tapes = await t.eval(() => { const R = __rh.R, d = R.rng(5), a = []; for (let i = 0; i < 700; i++) { const q = new R.Tape(); let s = 300; for (let j = 0; j < 30; j++) q.add(d() * 4 | 0, s += 20 + d() * 60 | 0); a.push(q.s); } return a; });
      await t.db.write(tapes.map((rp, i) => [at + 'row' + i, { n: 'Guest', c: '#fff', x: 0, z: 0, h: 0, ts: 1, ch: 0, rp, s: 60 }]), null);
      await t.eval(() => { const N = __rh.N, R = __rh.R, d = N.day(); window.__list = null; let n = 0; const go = () => N.listDay(d, rp => { n++; return R.verify({ seed: R.hash('road-rascals-' + d), world: Math.floor(Date.UTC(Math.floor(d / 10000), Math.floor(d / 100) % 100 - 1, d % 100) / 864e5) % 5, rules: d < 20261224 ? 1 : 2 }, rp); }).then(r => { window.__list = [r.list.map(e => e.s), r.all, n]; }); window.__go = go; go(); });
      await t.needs(() => !!window.__list, 20000, 'the ranking never came'); t.same(await t.eval(() => window.__list.slice(0, 2)), [[mine.s], 1], 'rows shown, and how many played today');
      await t.eval(() => { window.__was = window.__list[2]; window.__list = null; window.__go(); }); await t.needs(() => !!window.__list, 20000, 'the ranking never came again'); t.same(await t.eval(() => window.__list[2] - window.__was), 0, 'runs played back again when it opens a second time');
    },
    'a save from a day that has not come yet does not stand in the way of today': async t => {
      await t.eval(() => { const o = JSON.parse(localStorage['roadhop:save'] || '{}'); o.day = { d: 20270301, s: 90, rp: 'x', sent: 0 }; localStorage['roadhop:save'] = JSON.stringify(o); }); await t.load(true); await t.press('#bDaily'); await hopTo(t, 3); const n = await G(t, () => __rh.G.me.best); await menu(t); const s = await saved(t); t.same([s.day.d, s.day.s], [20261220, n], 'the day in the save, and its best');
    },
    'a round played back from its presses ends the same, and a changed one does not count': async t => {
      const r = await t.eval(() => {
        const R = __rh.R, out = [];
        for (let seed = 1; seed <= 6; seed++) for (const mode of ['race', 'stand']) {
          const o = { seed: seed * 7919, world: seed % 4, mode, finish: mode === 'race' ? 60 : 0, one: mode === 'race', rules: 1 }, Rn = R.newRun(o), p = Rn.ps[0], b = R.newBot(seed, 0.5), tape = new R.Tape(), dice = R.rng(seed), done = () => p.fin || (mode === 'stand' && !p.alive); let end = null, shoved = 0; p.ev = null; b.next = 3;
          for (let i = 0; i < 9600 && end === null; i++) {
            if (Rn.t >= 3) { const n = p.q.length; R.stepBot(Rn, p, b); if (p.q.length > n) tape.add(p.q[p.q.length - 1], Rn.i); if (mode === 'stand' && dice() < 0.01) { const d = dice() * 4 | 0; tape.add(4 + d, Rn.i); if (R.shove(Rn.C, p, d, Rn.t)) shoved++; } }
            R.stepRun(Rn); if (done()) end = Rn.i;
          }
          const up = end === null ? Rn.i : end, judge = (s, u, now) => { const J = new R.Judge(o, 0, 360); J.feed(s, u, now === undefined ? u : now); J.to(J.up); return J; }, J = judge(tape.s, up), same = J => !J.bad && (J.p.fin || null) === (p.fin || null) && J.p.best === p.best && J.out() === (mode === 'stand' && !p.alive ? p.dt : null);
          const early = new R.Tape(); early.add(0, 20); const pushed = new R.Tape(); pushed.add(4, 400); const late = new R.Judge(o, 0, 360); late.feed('', 1200, 1200); late.feed(tape.s, up, up); const other = new R.Judge(o, 0, 360); other.feed(tape.s, up, up); const two = new R.Tape(); two.s = (tape.s[0] === 'A' ? 'B' : 'A') + tape.s.slice(1); two.li = tape.li; two.add(0, up + 50); other.feed(two.s, up + 300, up + 300);
          out.push([same(J), judge(tape.s, up, up - 600).up === 0, judge(early.s, 600).bad, judge(pushed.s, 600).bad === (mode === 'race'), late.bad, other.bad, mode === 'race' || shoved > 0].map(Number).join(''));
        }
        return out;
      });
      t.same(r.filter(x => x !== '1111111').length, 0, 'rounds where something was off (same end, ahead of the clock, before the start, pushes, filled in later, changed): ' + r.join(' '));
    },
    'a hop online goes one row at a time, after the start and no faster than legs allow': async t => {
      const r = await t.eval(() => {
        const C = __rh.R.newRun({ seed: 7919, world: 0, mode: 'race', finish: 60, one: true }).C, m = new __rh.N.Remote(0, 0), ok = e => m.fair(C, e, 10), hop = (n, at, r0, r1) => [n, at, 'h', 0, r0, 0, r1, 0, 0.125, -1, 0, 0];
        const a = [ok(hop(1, 3.5, 30, 31)), ok(hop(1, 3.5, 0, 2)), ok(hop(1, 1, 0, 1)), ok(hop(1, 3.5, 0, 1))]; m.p.r = 1; return a.concat([ok(hop(2, 3.52, 1, 2)), ok(hop(2, 4, 'x', 2))]).map(Number).join('');
      });
      t.same(r, '000100', 'from 30 rows ahead, two rows, before the start, a good one, too soon, no row');
    },
  },
  online: {
    join: async (t, room, seat, both) => { await t.press('#bOnline'); await t.page.fill('#name', 'tester' + seat); await t.page.fill('#room', room); await t.press('#joinRoom'); t.need(await both(12000, () => t.eval(() => __rh.N.on && !document.querySelector('#lobby').hidden)), 'could not get into the room'); },
    players: () => __rh.N.humans().length,
    then: async (a, b, both) => {
      await a.press('#netStart'); const on = t => t.eval(() => __rh.G.mode === 'online' && __rh.G.Rn.t >= __rh.G.go); a.need(await both(9000, async () => await on(a) && await on(b)), 'the round did not start for both'); a.same(await a.eval(() => __rh.G.Rn.C.seed), await b.eval(() => __rh.G.Rn.C.seed), 'the course'); const row = t => t.eval(() => __rh.G.Rn.ps.find(p => p.nid && p !== __rh.G.me && !p.bot).r);
      let me = 0, seen = 0; for (let i = 0; i < 10 && !(me > 0 && seen === me); i++) { await a.key('ArrowUp', 30); await both(700); me = await a.eval(() => __rh.G.me.r); seen = await row(b); } a.check(me > 0 && seen === me, `the first player is on row ${me}, the second window shows them on row ${seen}`);
      // one of them has no signal for 12 s: the other one plays the bots, and when the signal is back both see the same race
      const path = await a.eval(() => 'rooms/' + __rh.N.room + '/players'), st = t => t.eval(() => ({ host: __rh.N.amHost, mine: __rh.G.bots.length, on: __rh.G.mode === 'online', bots: __rh.G.Rn.ps.filter(p => p.bot).map(p => p.best) }));
      const same = async (who, host) => { const [x, y] = [await st(a), await st(b)]; a.same([x.on, y.on, x.host, y.host, x.mine > 0, y.mine > 0], [true, true, host === a, host === b, host === a, host === b], who + ': both in the race, who is host, and who plays the bots'); a.check(x.bots.every((r, i) => Math.abs(r - y.bots[i]) < 6), `${who}: the bots are at ${x.bots} for one and ${y.bots} for the other`); };
      await b.db.cut(b.page); await both(12000); b.same((await st(b)).host, false, 'whether who lost the signal thinks they are host'); await b.db.back(b.page, path); await both(3000); await same('the guest is back', a);
      await a.db.cut(a.page); await both(12000); b.same((await st(b)).host, true, 'whether the other one is host by now'); await a.db.back(a.page, path); await both(3000); await same('the host is back', b);
      // loading the page again is leaving the round: you wait for the next one
      const now = t => t.eval(() => __clk.now); await a.load(true); await a.run(Math.max(0, await now(b) - await now(a))); await a.press('#joinRoom'); a.need(await both(9000, () => a.eval(() => __rh.N.on && !!__rh.N.hs)), 'not back in the room after a reload'); await both(1500);
      a.same((await st(a)).on, false, 'whether you are in the same round again from row 0 after a reload');
      // ... and for the others you are out of it. When the last one in the round goes too, it is over: nobody waits for it
      await b.eval(() => { __rh.G.Rn.ps.forEach(p => { p.gone = 0; }); }); await both(1000); b.same(await b.eval(() => __rh.G.Rn.ps.some(p => p.nid && !p.bot && p !== __rh.G.me && p.gone > 0)), true, 'whether somebody who loaded the page again is out of the round');
      await b.db.cut(b.page); a.need(await both(20000, () => a.eval(() => __rh.N.amHost && __rh.N.hs.ph !== 'run')), 'a round that nobody is in any more goes on');
    },
  },
  breaks: [
    { name: 'a best that got lost on the way is never sent', file: 'game.js', find: 'if (sv.day && !sv.day.sent && sv.day !== posting && sv.day.d === N.day()) postDay();', put: '', test: 'a best of today that did not get through is sent again' },
    { name: 'leaving the daily course loses the best', file: 'game.js', find: "|| G.mode === 'daily') keepBest();", put: ') keepBest();', test: 'today’s best is kept when you leave the daily course before it ends' },
    { name: 'an old tab does not look at the save', file: 'game.js', find: 'if (TR) return; var o = load()', put: 'return; var o = load()', test: OLDTAB },
    { name: 'a run of yesterday takes today off the ranking', file: 'net.js', find: '&& +old > day && +old <= N.day()) return;', put: '&& false) return;', test: OLDTAB },
    { name: 'the ranking gives up after 400 rows', file: 'net.js', find: 'n < 3000', put: 'n < 400', test: 'the ranking finds the real runs under hundreds of rows that do not play back to what they say' },
    { name: 'every run is played back again each time', file: 'net.js', find: 'if (!(q in played)) ', put: '', test: 'the ranking finds the real runs under hundreds of rows that do not play back to what they say' },
    { name: 'a worse best goes over a better one on the ranking', file: 'net.js', find: 'if (v && v.s > o.s && check(', put: 'if (false && check(', test: BETTER },
    { name: 'a row that is no good any more stays', file: 'net.js', find: " && check(String(v.rp || '')) >= v.s", put: '', test: BETTER },
    { name: 'every go sends the best again', file: 'game.js', find: ' && sv.day !== posting', put: '', test: BETTER },
    { name: 'yesterday comes back as today', file: 'game.js', find: 'd.d === N.day() &&', put: 'd.d <= N.day() &&', test: 'on a new day the best of yesterday is not the best of today' },
    { name: 'a day to come counts', file: 'game.js', find: 'd.d === N.day() &&', put: 'd.d >= N.day() &&', test: 'a save from a day that has not come yet does not stand in the way of today' },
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
    { name: 'without signal you are host of everybody’s bots', file: 'net.js', find: 'if (N.cut) { if (N.onTick) N.onTick(false); return; }', put: '', test: 'online' },
    { name: 'back again, and still playing the bots of the new host', file: 'game.js', find: '&& G.bots.length) handBack();', put: '&& false) handBack();', test: 'online' },
    { name: 'a reload is a new life', file: 'game.js', find: "O.done = sessionStorage.getItem('roadhop:round') || '';", put: '', test: 'online' },
    { name: 'a tape can be changed afterwards', file: 'core.js', find: 's.slice(0, this.s.length) !== this.s || ', put: '', test: 'a round played back from its presses ends the same, and a changed one does not count' },
    { name: 'a press counts before the start', file: 'core.js', find: ' || at < this.from', put: '', test: 'a round played back from its presses ends the same, and a changed one does not count' },
    { name: 'a push is left out of a round played back', file: 'core.js', find: ' else shove(Rn.C, p, e[0] - 4, Rn.t); }', put: ' }', test: 'a round played back from its presses ends the same, and a changed one does not count' },
    { name: 'a hop can start far ahead', file: 'net.js', find: ' || e[4] - r0 > reach) return false;', put: ') return false;', test: 'a hop online goes one row at a time, after the start and no faster than legs allow' },
    { name: 'a hop counts before the start', file: 'net.js', find: " || t < 2.9) return false;", put: ') return false;', test: 'a hop online goes one row at a time, after the start and no faster than legs allow' },
    { name: 'who loads the page again still counts as racing', file: 'game.js', find: ' && (o.rd === h.id || t < 8) && t - J.up * R.STEP < 9', put: '', test: 'online' },
    { name: 'a round that nobody is in goes on', file: 'game.js', find: '(!N.cut && now > h.t0 + 8000 && ', put: '(false && ', test: 'online' },
    { name: 'nobody sees your hops', file: 'net.js', find: "this.a.push([this.s].concat(e));", put: '', test: 'online' },
    { name: 'the pause does not stop the traffic', file: 'game.js', find: 'else if (!G.paused) { G.acc += dt;', put: 'else { G.acc += dt;' },
    { name: 'nothing is saved', file: 'game.js', find: "try { localStorage.setItem('roadhop:save', JSON.stringify(sv)); } catch (e) {}", put: '' },
  ],
};
