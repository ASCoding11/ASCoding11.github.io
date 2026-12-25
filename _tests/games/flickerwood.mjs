// Flickerwood
const G = (t, f, a) => t.eval(f, a), KEY = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }, SWIPE = { left: [-60, 0], right: [60, 0], up: [0, -60], down: [0, 60] };
const turn = (t, d) => (t.touch ? t.drag(195, 260, 195 + SWIPE[d][0], 260 + SWIPE[d][1], 60) : t.key(KEY[d], 30)), dash = t => (t.touch ? t.press('#dashR') : t.key(' '));
const begin = async t => { await (t.touch ? t.press('#c') : t.key('Enter')); await t.needs(() => __fw.g.state === 'play', 4000, 'the glade never started'); };
// the bottom path of the first glade is one long corridor (columns 1 to 19 of row 21); the critters stay in their stump unless a test takes them out
const quiet = t => G(t, () => { __fw.g.ch.forEach(e => { e.mode = 'pen'; e.home = false; e.wait = 0; e.daz = false; }); }), put = (t, c, dir, row = 21) => G(t, ([c, dir, r]) => { Object.assign(__fw.g.p, { c, r, dir, off: 0, lx: 0, ly: 0, want: -1 }); }, [c, dir, row]);
const only = (t, spots) => G(t, spots => { const g = __fw.g; g.pol.fill(0); spots.forEach(([c, v]) => { g.pol[21 * __fw.COLS + c] = v; }); g.pol[1] = 1; g.left = spots.length + 1; }, spots), touch = (t, ...who) => G(t, who => { const g = __fw.g, p = g.p; who.forEach(k => Object.assign(g.ch[k], { mode: 'out', c: p.c, r: p.r, dir: p.dir, off: p.off })); }, who);
const die = async t => { await quiet(t); await G(t, () => { __fw.g.lives = 1; }); await touch(t, 0); await t.needs(() => __fw.g.state === 'over', 4000, 'the game never ended'); await t.run(1100); };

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
  },
  breaks: [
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
