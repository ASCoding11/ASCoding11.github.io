// Flickerwood
const G = (t, f, a) => t.eval(f, a), KEY = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }, SWIPE = { left: [-60, 0], right: [60, 0], up: [0, -60], down: [0, 60] };
const turn = (t, d) => (t.touch ? t.drag(195, 260, 195 + SWIPE[d][0], 260 + SWIPE[d][1], 60) : t.key(KEY[d], 30)), dash = t => (t.touch ? t.press('#dashR') : t.key(' '));
const begin = async t => { await (t.touch ? t.press('#c') : t.key('Enter')); await t.needs(() => __fw.g.state === 'play', 4000, 'the glade never started'); };
// the bottom path of the first glade is one long corridor (columns 1 to 19 of row 21); the critters stay in their stump unless a test takes them out
const quiet = t => G(t, () => { __fw.g.ch.forEach(e => { e.mode = 'pen'; e.home = false; e.wait = 0; e.daz = false; }); }), put = (t, c, dir, row = 21) => G(t, ([c, dir, r]) => { Object.assign(__fw.g.p, { c, r, dir, off: 0, lx: 0, ly: 0, want: -1 }); }, [c, dir, row]);
const only = (t, spots) => G(t, spots => { const g = __fw.g; g.pol.fill(0); spots.forEach(([c, v]) => { g.pol[21 * __fw.COLS + c] = v; }); g.pol[1] = 1; g.left = spots.length + 1; }, spots), touch = (t, ...who) => G(t, who => { const g = __fw.g, p = g.p; who.forEach(k => Object.assign(g.ch[k], { mode: 'out', c: p.c, r: p.r, dir: p.dir, off: p.off })); }, who);
const die = async t => { await quiet(t); await G(t, () => { __fw.g.lives = 1; }); await touch(t, 0); await t.needs(() => __fw.g.state === 'over', 4000, 'the game never ended'); await t.run(1100); };
// all four out of the stump, each in a place of its own: [column, row, way]
const out = (t, places) => G(t, l => { l.forEach(([c, r, dir], k) => Object.assign(__fw.g.ch[k], { mode: 'out', c, r, dir, off: 0, daz: false, home: false, wait: 0 })); }, places), mood = (t, mode, waveT) => G(t, ([mode, waveT]) => { Object.assign(__fw.g, { mode, waveT, dazT: 0 }); }, [mode, waveT]);
const FOUR = 'four critters on one moonbloom pay 100, 250, 500 and 1,000, and the next moonbloom begins at 100 again', EARLY = 'a turn pressed early is taken at the next gap, with the arrows and with WASD', MOODS = 'the critters all turn round when they stop hunting, go to a corner each, and then come for you again', WORSE = 'a worse game leaves your best score and furthest glade as they were', LEAVE = 'a new best is kept when you leave in the pause', CLOSE = 'closing the page in the middle of a game keeps your best, and never over a better one from another tab';

export default {
  ready: () => window.__fw && __fw.g.state === 'title',
  start: begin,
  playing: () => /ready|play|dying/.test(__fw.g.state) && !__fw.paused, now: () => { const g = __fw.g; return [g.tick.toFixed(2), g.p.x.toFixed(1), g.p.y.toFixed(1), g.ch[0].x.toFixed(1), g.score]; },
  play: async t => { for (const d of ['left', 'down', 'left', 'up']) { await turn(t, d); await t.run(700); } await dash(t); await t.run(300); },
  pause: t => (t.touch ? t.press('#bPause') : t.key('p')), paused: () => __fw.paused, resume: t => (t.touch ? t.press('#bPause') : t.key('p')),
  more: async t => { await turn(t, 'right'); await t.run(400); },
  // there is no restart button: the last life ends the game, and a press starts the next one
  restart: async t => { await die(t); await begin(t); }, fresh: () => { const g = __fw.g; return g.score < 30 && g.lives === 3 && g.level === 1; },
  toSave: async t => { await t.run(700); await (t.touch ? t.press('#bMute') : t.key('m')); await die(t); },
  saves: ['flickerwood-best', 'flickerwood-mute'], saved: () => [__fw.best, localStorage['flickerwood-mute'], document.querySelector('#bMute').textContent],

  rules: {
    'pollen pays 5 once, and more in an unbroken chain': { sizes: ['computer', 'phone'], test: async t => {
      await begin(t); await quiet(t); await G(t, () => { __fw.g.score = 0; __fw.g.eaten = __fw.g.chain = 0; }); await put(t, 19, 0); await t.run(300); t.same(await G(t, () => __fw.g.eaten), 0, 'specks eaten while standing against the hedge'); await turn(t, 'left'); await t.needs(() => __fw.g.eaten === 8, 4000, 'turning left ate nothing'); t.same(await G(t, () => __fw.g.score), 40, 'points for eight specks'); await turn(t, 'right'); await t.run(1300); t.same(await G(t, () => [__fw.g.eaten, __fw.g.score, __fw.g.chain]), [8, 40, 0], 'specks, points and the chain after going back over them');
      await G(t, () => { __fw.g.chain = 11; __fw.g.chainT = 1; }); await put(t, 10, 2); await t.needs(() => __fw.g.eaten === 9, 1500, 'nothing eaten'); t.same(await G(t, () => __fw.g.score), 50, 'points after the twelfth speck of a chain (twice 5)');
    } },
    'a moonbloom makes critters worth 100, then 250; without it one costs a life': async t => {
      await begin(t); await quiet(t); await only(t, [[10, 2]]); await put(t, 12, 2); await G(t, () => { const g = __fw.g; g.score = 0; g.ch.slice(0, 2).forEach((e, i) => Object.assign(e, { mode: 'out', c: 2 + i, r: 21, dir: 0, off: 0 })); }); await t.needs(() => __fw.g.dazT > 0, 2000, 'the moonbloom did nothing'); t.same(await G(t, () => [__fw.g.score, __fw.g.ch.map(e => e.mode === 'out' && e.daz)]), [30, [true, true, false, false]], 'points, and who is dazzled');
      await touch(t, 0); await t.run(500); await touch(t, 1); await t.run(500); t.same(await G(t, () => [__fw.g.score, __fw.g.lives, __fw.g.ch.slice(0, 2).map(e => e.mode)]), [380, 3, ['wisp', 'wisp']], 'points, lives, and the two on their way home'); await G(t, () => { __fw.g.dazT = 0.01; }); await t.run(100); await touch(t, 0); await t.run(100); t.same(await G(t, () => [__fw.g.lives, __fw.g.state]), [2, 'dying'], 'lives after a touch without the dazzle'); await t.needs(() => __fw.g.state === 'play', 6000, 'the glade never went on');
    },
    'the last speck clears the glade, pays a bonus and opens the next': async t => {
      await begin(t); await quiet(t); await only(t, [[9, 1]]); await G(t, () => { __fw.g.left = 1; __fw.g.score = 1000; __fw.g.chain = 0; }); await put(t, 11, 2); await t.needs(() => __fw.g.state === 'clear', 2000, 'the glade isn’t cleared'); t.same(await G(t, () => __fw.g.score), 1405, 'points: the speck, 100 for glade 1 and 300 for losing no life'); await t.needs(() => __fw.g.state === 'play', 8000, 'the next glade never came'); t.same(await G(t, () => [__fw.g.level, __fw.g.lives, __fw.g.left === __fw.g.M.total]), [2, 3, true], 'the glade, lives, and whether its pollen is all there'); await t.load(true); t.same(await G(t, () => __fw.best), 1405, 'the best score after opening the game again');
    },
    'the last life ends the game, and 6,000 points give one more': async t => {
      await begin(t); await quiet(t); await only(t, [[9, 1]]); await G(t, () => { __fw.g.score = 5995; __fw.g.chain = 0; }); await put(t, 11, 2); await t.needs(() => __fw.g.score >= 6000, 2000, 'no points'); t.same(await G(t, () => __fw.g.lives), 4, 'lives at 6,000 points'); await die(t); t.same(await G(t, () => [__fw.g.score, __fw.best]), [6000, 6000], 'the score and the best'); await begin(t); t.check(await G(t, () => __fw.g.score < 30 && __fw.g.lives === 3), 'the next game doesn’t start from nothing');
    },
    'a dash is twice as fast, then has to recharge': async t => {
      await begin(t); await quiet(t); await only(t, []); const go = async f => { await put(t, 18, 2); await t.run(50); const x = await G(t, () => __fw.g.p.x); if (f) await f(); await t.run(300); return x - await G(t, () => __fw.g.p.x); }; const slow = await go(), fast = await go(() => dash(t)); t.check(fast > slow * 1.7, `a dash went ${fast.toFixed(1)} pixels, walking goes ${slow.toFixed(1)}`); await t.run(300); const again = await go(() => dash(t)); t.check(again < slow * 1.3, `a second dash straight away went ${again.toFixed(1)}`); await G(t, () => { __fw.g.p.dashCd = 0.02; }); await t.run(100); t.check(await go(() => dash(t)) > slow * 1.7, 'no dash after it recharged');
    },
    'a find lies under the stump at 35% and at 70% of the glade, pays, and is gone after nine seconds': async t => {
      const eat = async part => { await only(t, [[11, 1]]); await G(t, part => { const g = __fw.g; g.score = 0; g.chain = 0; g.eaten = Math.floor(g.M.total * part) - 1; }, part); await put(t, 12, 2); await t.needs(() => __fw.g.pol[21 * __fw.COLS + 11] === 0, 1000, 'nothing eaten'); await t.run(50); }, there = () => G(t, () => !!__fw.g.find);
      await begin(t); await quiet(t); await eat(0.2); t.same(await there(), false, 'a find at a fifth of the glade'); await eat(0.35); t.same(await there(), true, 'a find at 35% of the glade'); await put(t, 12, 2, 13); await t.needs(() => !__fw.g.find, 1500, 'you walked over the find and it is still there'); t.same(await G(t, () => [__fw.g.score, __fw.g.finds]), [205, 1], 'points for a speck and the find of glade 1, and finds on the score bar');
      await eat(0.5); t.same(await there(), false, 'a second find at half the glade'); await eat(0.7); await t.run(8500); t.same(await there(), true, 'the second find after eight and a half seconds'); await t.run(700); t.same([await there(), await G(t, () => __fw.g.score)], [false, 5], 'the second find after nine seconds, and the points without taking it'); await eat(0.9); t.same(await there(), false, 'a third find');
    },
    'the critters leave the stump one by one, sooner when you eat, and a caught one comes back': async t => {
      const inside = () => G(t, () => __fw.g.ch.map(e => e.mode === 'pen')), back = k => G(t, k => Object.assign(__fw.g.ch[k], { mode: 'pen', home: false, wait: 0 }), k);
      await begin(t); await only(t, [[11, 1]]); await put(t, 19, 0); t.same(await inside(), [false, true, true, true], 'who is in the stump at the start'); await back(0); await t.run(2700); t.same(await inside(), [true, true, true, true], 'the stump just before three seconds'); await t.run(500); t.same(await inside(), [true, false, true, true], 'the stump just after three seconds'); await back(1); await t.run(8300); t.same(await inside(), [true, true, true, true], 'the stump just before twelve seconds'); await t.run(800); t.same(await inside(), [true, true, false, true], 'the stump just after twelve seconds');
      await back(2); await G(t, () => { __fw.g.relN = 88; __fw.g.left = 9; }); await put(t, 12, 2); await t.run(400); t.same(await G(t, () => [__fw.g.relN, __fw.g.ch[3].mode]), [89, 'pen'], 'specks eaten, and where the last one is'); await G(t, () => { __fw.g.pol[21 * __fw.COLS + 6] = 1; }); await put(t, 7, 2); await t.run(400); t.same(await G(t, () => [__fw.g.relN, __fw.g.ch[3].mode]), [90, 'leave'], 'specks eaten, and what the last one does'); await quiet(t);
      await put(t, 19, 0); await G(t, () => { __fw.g.dazT = 5; __fw.g.ch[1].daz = true; }); await touch(t, 1); await t.run(100); t.same(await G(t, () => [__fw.g.ch[1].mode, __fw.g.lives]), ['wisp', 3], 'the caught one, and your lives'); await t.needs(() => __fw.g.ch[1].mode === 'pen', 6000, 'the caught one never got home'); await t.run(1000); t.same(await G(t, () => __fw.g.ch[1].mode), 'pen', 'the caught one a second after it got home'); await t.needs(() => __fw.g.ch[1].mode === 'out', 2500, 'the caught one never came back out'); await touch(t, 1); await t.run(100); t.same(await G(t, () => [__fw.g.lives, __fw.g.state]), [2, 'dying'], 'your lives after it caught you');
    },
    'a lost life leaves the glade as it was but costs the clean bonus, and the next glade is another, faster one': async t => {
      const clear = async () => { await quiet(t); await G(t, () => { const g = __fw.g, C = __fw.COLS, k = [...g.pol.keys()].find(k => k % C < C - 1 && g.M.t[k] === 1 && g.M.t[k + 1] === 1); g.left = 1; g.score = g.chain = 0; g.pol[k] = 1; Object.assign(g.p, { c: k % C + 1, r: Math.floor(k / C), dir: 2, off: 0, lx: 0, ly: 0, want: -1 }); }); await t.needs(() => __fw.g.state === 'clear', 1500, 'the glade isn’t cleared'); return G(t, () => __fw.g.score); };
      await begin(t); await quiet(t); await put(t, 12, 2); await t.needs(() => __fw.g.eaten === 6, 3000, 'six specks were not eaten'); const was = await G(t, () => [__fw.g.score, __fw.g.left, [...__fw.g.pol].join('')]), tuned = () => G(t, () => [__fw.g.M.name, __fw.g.T.cs, -__fw.g.T.daz, __fw.g.T.find]), one = await tuned(); await touch(t, 0); await t.needs(() => __fw.g.state === 'dying', 500, 'a critter did nothing to you'); await t.needs(() => __fw.g.state === 'play', 6000, 'the glade never went on');
      t.same(await G(t, () => [__fw.g.score, __fw.g.left, [...__fw.g.pol].join('')]), was, 'points and pollen after losing a life'); t.same(await G(t, () => [__fw.g.lives, Math.abs(__fw.g.p.r - __fw.g.M.P[1]) + Math.abs(__fw.g.p.c - __fw.g.M.P[0]) < 2]), [2, true], 'lives, and whether you are back at the start'); t.same(await clear(), 105, 'points for the last speck of glade 1 with a life lost'); await t.needs(() => __fw.g.state === 'play', 8000, 'the next glade never came');
      const two = await tuned(); t.check(two[0] !== one[0], 'glade 2 is the same maze as glade 1'); t.check([1, 2, 3].every(k => two[k] > one[k]), `critters, dazzle and find in glade 1 ${one.slice(1)}, in glade 2 ${two.slice(1)}`); t.same(await clear(), 505, 'points for the last speck of glade 2 without losing a life'); await t.needs(() => __fw.g.state === 'play', 8000, 'the third glade never came'); await die(t); await t.load(true); t.same(await G(t, () => __fw.bestGlade), 3, 'the furthest glade after opening the game again');
    },
    'a tunnel takes you to the other side, and critters crawl in it': async t => {
      const crawl = async (c, dir, row) => { await G(t, ([c, dir, r]) => { Object.assign(__fw.g.ch[0], { mode: 'out', c, r, dir, off: 0, daz: false }); }, [c, dir, row]); await t.run(20); const x = await G(t, () => __fw.g.ch[0].x); await t.run(200); return Math.abs(x - await G(t, () => __fw.g.ch[0].x)); };
      await begin(t); await quiet(t); await only(t, []); await put(t, 1, 2, 11); await t.run(700); t.same(await G(t, () => [__fw.g.p.r, __fw.g.p.c > 15, __fw.g.lives]), [11, true, 3], 'your row, whether you came out on the right, and your lives, after going out on the left'); await turn(t, 'right'); await t.run(800); t.check(await G(t, () => __fw.g.p.c < 5), 'turning round in the tunnel did not take you back to the left');
      await put(t, 1, 2); const inn = await crawl(20, 0, 11), out = await crawl(8, 0, 21); t.check(inn > 3 && inn < out * 0.7, `a critter went ${inn.toFixed(1)} pixels in the tunnel, and ${out.toFixed(1)} on a path`);
    },
    [FOUR]: async t => {
      const bloom = async far => { await only(t, [[10, 2]]); await out(t, far.map(c => [c, 21, 0])); await G(t, () => { __fw.g.dazT = 0; }); await put(t, 12, 2); await t.needs(() => __fw.g.dazT > 0, 2000, 'the moonbloom did nothing'); await put(t, 19, 0); }, pays = async k => { const was = await G(t, () => __fw.g.score); await touch(t, k); await t.run(400); t.same(await G(t, k => __fw.g.ch[k].mode, k), 'wisp', 'the critter you touched'); return await G(t, () => __fw.g.score) - was; };
      await begin(t); await quiet(t); await bloom([2, 3, 4, 5]); const l = []; for (const k of [2, 0, 3, 1]) l.push(await pays(k)); t.same(l, [100, 250, 500, 1000], 'points for the four on one moonbloom'); await bloom([2]); t.same([await pays(0), await G(t, () => __fw.g.lives)], [100, 3], 'points for the first on the next moonbloom, and your lives');
    },
    [EARLY]: async t => {
      // (over the bottom path the hedge is open at columns 13 and 17 only, on this side)
      await begin(t); await quiet(t); for (const k of ['ArrowUp', 'w']) { await put(t, 16, 2); await t.run(50); await t.key(k, 30); await t.run(200); t.same(await G(t, () => [__fw.g.p.r, __fw.g.p.dir]), [21, 2], `your row and way with ${k} pressed and hedge above you`); await t.needs(() => __fw.g.p.r < 20, 1500, `${k} pressed three tiles before the gap was forgotten`); t.same(await G(t, () => __fw.g.p.c), 13, `the column you went up in with ${k}`); }
    },
    [MOODS]: async t => {
      const ways = () => G(t, () => __fw.g.ch.map(e => e.dir)), near = () => G(t, () => __fw.g.ch.map(e => { const d = __fw.CORNER.map(([c, r]) => Math.hypot(e.c - c, e.r - r)); return d.indexOf(Math.min(...d)); }));
      await begin(t); await quiet(t); await only(t, []); await put(t, 10, 1, 17); await out(t, [[16, 21, 0], [6, 21, 2], [12, 21, 0], [9, 21, 2]]); await mood(t, 'hunt', 0.05); await t.run(100); t.same([await G(t, () => __fw.g.mode), await ways()], ['roost', [2, 0, 2, 0]], 'their mood, and the ways they go just after it changed (two were going right and two left)');
      await mood(t, 'roost', 99); await t.run(9000); for (let i = 0; i < 3; i++) { await t.run(1000); t.same(await near(), [0, 1, 2, 3], `the corner each of them is nearest to after ${10 + i} seconds`); } t.same(await G(t, () => [__fw.g.state, __fw.g.lives]), ['play', 3], 'whether they left you alone meanwhile');
      await mood(t, 'roost', 0.05); await t.needs(() => __fw.g.state === 'dying', 15000, 'you stood still, and none of them came');
    },
    [WORSE]: { spec: { flags: { 'flickerwood-best': '2000', 'flickerwood-glade': '4' } }, test: async t => {
      const best = () => G(t, () => [__fw.best, __fw.bestGlade]), game = async (score, level) => { await begin(t); await G(t, ([s, l]) => { Object.assign(__fw.g, { score: s, level: l }); }, [score, level]); await die(t); };
      await game(500, 2); t.same(await best(), [2000, 4], 'the best score and glade after a worse game'); await t.load(true); t.same(await best(), [2000, 4], 'the best after that, the game opened again'); await game(900, 5); t.same(await best(), [2000, 5], 'the best after fewer points in a further glade'); await game(2600, 1); t.same(await best(), [2600, 5], 'the best after more points in the first glade'); await t.load(true); t.same(await best(), [2600, 5], 'the best of both, the game opened again');
    } },
    [LEAVE]: { spec: { flags: { 'flickerwood-best': '20' } }, test: async t => {
      await begin(t); await quiet(t); await put(t, 18, 2); await t.needs(() => __fw.g.eaten === 8, 3000, 'eight specks were not eaten'); await t.key('p'); const n = await G(t, () => (__fw.paused ? __fw.g.score : 0)); t.need(n > 20, 'it did not pause with more points than the best'); t.same(await t.eval(() => +localStorage['flickerwood-best']), n, 'the best that is kept as soon as it is paused'); await t.load(true); const b = await G(t, () => __fw.best); t.check(b === n, `left in the pause with ${n} points, and the best is ${b}`);
    } },
    [CLOSE]: { spec: { flags: { 'flickerwood-best': '20', 'flickerwood-glade': '1' } }, test: async t => {
      const best = () => G(t, () => [__fw.best, __fw.bestGlade]), other = (s, l) => t.eval(([s, l]) => { localStorage['flickerwood-best'] = s; localStorage['flickerwood-glade'] = l; }, [s, l]), at = (s, l) => G(t, ([s, l]) => { Object.assign(__fw.g, { score: s, level: l }); return __fw.paused; }, [s, l]);
      await begin(t); await quiet(t); t.same(await at(90, 2), false, 'whether it is paused'); await t.load(true); t.same(await best(), [90, 2], 'the best score and glade after closing the page in the middle of a game'); await begin(t); await quiet(t); await at(150, 3); await other(5000, 7); await t.load(true); t.same(await best(), [5000, 7], 'the same after another tab did better and this one was closed');
      await t.run(500); await t.load(true); t.same(await best(), [5000, 7], 'the same after opening and closing the game without playing');
    } },
  },
  breaks: [
    { name: 'a pause saves nothing', find: "if(v)saveBest();", put: '', test: LEAVE },
    { name: 'closing the page saves nothing', find: "addEventListener('pagehide',()=>{if(inPlay())saveBest()});", put: '', test: CLOSE },
    { name: 'a tab left open puts its old best back', find: "best=Math.max(best,+store.get('flickerwood-best',0)||0);", put: '', test: CLOSE },
    { name: 'the next moonbloom goes on where the last one stopped', find: 'g.dazT=g.T.daz;g.catchN=0;', put: 'g.dazT=g.T.daz;', test: FOUR },
    { name: 'the third and fourth pay no more than the second', find: 'CATCH=[100,250,500,1000]', put: 'CATCH=[100,250,250,250]', test: FOUR },
    { name: 'a turn is only taken at a gap', find: "if(g.state==='ready'||g.state==='play')g.p.want=d;", put: "if((g.state==='ready'||g.state==='play')&&open(g.M,g.p.c,g.p.r,d))g.p.want=d;", test: EARLY },
    { name: 'W, A, S and D do nothing', find: "keys:['ArrowUp','KeyW']", put: "keys:['ArrowUp']", test: EARLY },
    { name: 'nobody turns round', find: "for(const e of g.ch)if(e.mode==='out'&&!e.daz)flip(e);", put: '', test: MOODS },
    { name: 'the hunt never stops', find: "if(g.mode==='roost'&&!(e.k===0&&bold(g)>1))return CORNER[e.k];", put: '', test: MOODS },
    { name: 'they stay in their corners', find: "if(g.mode==='roost'){g.mode='hunt';", put: "if(g.mode==='roost'){", test: MOODS },
    { name: 'the last score is the best', find: 'if(G.score>best){', put: 'if(true){', test: WORSE },
    { name: 'the last glade is the furthest', find: 'if(G.level>bestGlade){', put: 'if(true){', test: WORSE },
    { name: 'finds pay nothing', find: 'addScore(g,T.find);g.finds++;', put: 'g.finds++;', test: 'a find lies under the stump at 35% and at 70% of the glade, pays, and is gone after nine seconds' },
    { name: 'a find stays for ever', find: 'g.find.t-=dt;', put: '', test: 'a find lies under the stump at 35% and at 70% of the glade, pays, and is gone after nine seconds' },
    { name: 'the critters all leave at once', find: 'relT:[0,3,12,28]', put: 'relT:[0,3,3,3]', test: 'the critters leave the stump one by one, sooner when you eat, and a caught one comes back' },
    { name: 'a caught critter stays in the stump', find: 'if(e.wait<=0)leave(g,e)', put: '', test: 'the critters leave the stump one by one, sooner when you eat, and a caught one comes back' },
    { name: 'a lost life grows the pollen back', find: 'else{resetActors(g);g.state=', put: 'else{setupLevel(g);g.state=', test: 'a lost life leaves the glade as it was but costs the clean bonus, and the next glade is another, faster one' },
    { name: 'every glade is the first maze', find: 'compile((g.level-1)%MAZES.length)', put: 'compile(0)', test: 'a lost life leaves the glade as it was but costs the clean bonus, and the next glade is another, faster one' },
    { name: 'the furthest glade is not kept', find: "store.set('flickerwood-glade',String(bestGlade))", put: '', test: 'a lost life leaves the glade as it was but costs the clean bonus, and the next glade is another, faster one' },
    { name: 'critters race through tunnels', find: 'M.tun[k]?T.tunV:', put: '', test: 'a tunnel takes you to the other side, and critters crawl in it' },
    { name: 'the chain is worth nothing', find: 'addScore(g,SPECK*m);', put: 'addScore(g,SPECK);', test: 'pollen pays 5 once, and more in an unbroken chain' },
    { name: 'swipes do nothing', find: 'go(Math.abs(dx)>Math.abs(dy)?(dx<0?2:0):(dy<0?3:1));', put: '', test: 'pollen pays 5 once, and more in an unbroken chain', size: 'phone' },
    { name: 'a moonbloom dazzles nobody', find: 'e.daz=true;', put: '', test: 'a moonbloom makes critters worth 100, then 250; without it one costs a life' },
    { name: 'the next glade never comes', find: 'g.level++;setupLevel(g);', put: 'setupLevel(g);', test: 'the last speck clears the glade, pays a bonus and opens the next' },
    { name: 'the best is not kept', find: "store.set('flickerwood-best',String(best))", put: '0', test: 'the last speck clears the glade, pays a bonus and opens the next' },
    { name: 'no extra life', find: 'g.lives++;', put: '', test: 'the last life ends the game, and 6,000 points give one more' },
    { name: 'the dash never runs out', find: 'p.dashT=DASH_T;p.dashCd=DASH_CD;', put: 'p.dashT=DASH_T;', test: 'a dash is twice as fast, then has to recharge' },
    { name: 'the pause button does nothing', find: "$('bPause').addEventListener('click',()=>{wake();setPaused(!paused)});", put: '', size: 'phone' },
  ],
};
