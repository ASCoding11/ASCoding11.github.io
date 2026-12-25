// Stackfall: falling blocks, and falling sand
const go = async (t, sand) => { await t.press(sand ? '#playS' : '#playC'); await t.needs(() => __sf.state() === 'active', 4000, 'the game did not begin'); };
const act = (t, a) => (t.touch ? t.press(`#touch [data-a=${a}]`) : t.key({ left: 'ArrowLeft', right: 'ArrowRight', cw: 'ArrowUp', hard: ' ', hold: 'c' }[a], 50));
// the well up to the row under the top with one hole on the right, and a piece that no longer fits above it
const topOut = async t => { await t.eval(() => { const g = __sf.game(); g.setRows(Array(19).fill('XXXXXXXXX.')); g.place(2, 0, 4, 1); }); await act(t, 'hard'); await t.needs(() => !document.querySelector('#over').hidden, 3000, 'the well is full to the top, but the game goes on'); };
const stand = t => t.eval(() => { const g = __sf.game(); return { score: g.score, lines: g.lines, level: g.level, left: [...g.board].filter(x => x === 8).length }; });
// a standing I dropped down the empty right-hand column, from row 2
const wellDrop = async (t, rows) => { await t.eval(r => { const g = __sf.game(); g.setRows(r); g.place(1, 1, 7, 2); }, rows); await t.key(' ', 50); await t.run(500); };

export default {
  ready: () => window.__sf && !document.querySelector('#menu').hidden,
  start: t => t.press('#playC'),
  playing: () => __sf.state() === 'active' || __sf.state() === 'resolving',
  now: () => { const g = __sf.game(); return [g.pieces, g.t, g.x, g.y, g.r, g.score]; },
  play: async t => { for (const a of ['left', 'left', 'cw', 'hard', 'right', 'right', 'right', 'hard', 'hold', 'cw', 'hard']) { await act(t, a); await t.run(150); } t.check(await t.eval(() => __sf.game().pieces) >= 4, 'three pieces dropped, but no fourth one is in play'); await t.run(1200); },
  pause: t => (t.touch ? t.press('#pauseBtn') : t.key('p')), paused: () => __sf.state() === 'paused' && !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: async t => { await act(t, 'left'); await act(t, 'hard'); await t.run(500); },
  restart: async t => { await topOut(t); await t.fits('the end card'); await t.press('#restartO'); },
  fresh: () => { const g = __sf.game(); return g.score < 5 && g.lines === 0 && g.pieces < 2 && [...g.board].every(x => !x); },
  saves: ['stackfall:best:classic'], saved: () => localStorage['stackfall:best:classic'],

  rules: {
    'four rows at once go away and score 800, and again half as much more': async t => {
      const four = Array(4).fill('XXXXXXXXX.'); await go(t); await wellDrop(t, ['X.........', ...four]);
      // 800 and 2 for each of the 16 rows dropped; then 1200 back to back, 50 for the combo, and the drop
      t.same(await stand(t), { score: 832, lines: 4, level: 1, left: 1 }, 'after the first four rows'); t.check(await t.eval(() => __sf.game().board[21 * 10] === 8), 'the block above the four rows did not come down to the floor');
      await wellDrop(t, four); t.same(await stand(t), { score: 832 + 1282, lines: 8, level: 1, left: 0 }, 'after the next four rows');
      await wellDrop(t, ['X.........', 'XXXXXXXXX.', 'XXXXXXXXX.']); t.same(await stand(t), { score: 2114 + 300 + 100 + 32, lines: 10, level: 2, left: 1 }, 'after two rows more');
    },
    'a piece turns away from the wall, and hold swaps it once': async t => {
      await go(t); await t.eval(() => { const g = __sf.game(); g.setRows([]); g.place(1, 1, -2, 6); }); await t.key('ArrowUp', 50); t.same(await t.eval(() => { const g = __sf.game(); return [g.r, g.x]; }), [2, 0], 'a standing bar turned against the left wall: its turn and column');
      const a = await t.eval(() => { const g = __sf.game(); return [g.t, g.queue[0], g.queue[1]]; }); await t.key('c', 50); t.same(await t.eval(() => [__sf.game().hold, __sf.game().t]), [a[0], a[1]], 'the held piece and the one in play');
      await t.key('c', 50); t.same(await t.eval(() => [__sf.game().hold, __sf.game().t]), [a[0], a[1]], 'after holding twice in one turn'); await t.key(' ', 50); await t.key('c', 50); t.same(await t.eval(() => [__sf.game().hold, __sf.game().t]), [a[2], a[0]], 'after holding with the next piece');
    },
    'a full well ends the game, and only a better score is kept': async t => {
      await go(t); await t.eval(() => { __sf.game().score = 5000; }); await topOut(t); const s = await t.text('#oScore'); t.check(+s.replace(/\D/g, '') >= 5000, 'the end card shows ' + s + ' after a game of 5000'); t.same([await t.text('#overTitle'), await t.text('#oBest')], ['Topped out', s], 'the end card'); t.check((await t.text('#overSub')).includes('New best!'), 'it does not say it is a new best');
      await t.press('#restartO'); await t.needs(() => __sf.state() === 'active', 4000, 'it did not start over'); await topOut(t); t.same(await t.text('#oBest'), s, 'the best after a worse game'); await t.load(true); t.same(await t.text('#bestC'), s, 'the best on the menu after opening the game again');
    },
    'sand of one colour from wall to wall goes away, and counts its grains': async t => {
      await go(t, true); await t.eval(() => { const g = __sf.game(); g.clearAll(); for (let y = g.GH - 10; y < g.GH; y++) for (let x = 0; x < 80; x++) g.set(x, y, 1); g.t = 2; g.r = 0; g.col = 2; g.x = 80; g.y = 40; });
      await t.key(' ', 50); await t.run(700); t.same(await t.eval(() => [__sf.game().score, __sf.game().clears]), [0, 0], 'score and clears with another colour in the way');
      await t.eval(() => { const g = __sf.game(); g.clearAll(); for (let y = g.GH - 10; y < g.GH; y++) for (let x = 0; x < 80; x++) g.set(x, y, 1); g.t = 2; g.r = 0; g.col = 1; g.x = 80; g.y = 40; }); await t.key(' ', 50); await t.run(900);
      // 800 grains on the floor and 400 in the block, ten to a side: 64 points for each hundred
      t.same(await t.eval(() => [__sf.game().score, __sf.game().clears, __sf.game().count()]), [768, 1, 0], 'score, clears and grains left');
    },
    'sand up to the top ends the game, with a best of its own': async t => {
      await go(t, true); await t.eval(() => { const g = __sf.game(); g.score = 640; for (let y = 5; y < g.GH; y++) for (let x = 0; x < g.GW; x++) g.set(x, y, 1 + (Math.floor(x / 25) + Math.floor(y / 25)) % 4); g.hasPiece = false; });
      await t.needs(() => !document.querySelector('#over').hidden, 5000, 'the sand is up to the top, but the game goes on'); t.same([await t.text('#overTitle'), await t.text('#oScore')], ['Sand overflow', '640'], 'the end card'); await t.load(true); t.same([await t.text('#bestS'), await t.text('#bestC')], ['640', '0'], 'the bests of Sand and Classic on the menu');
    },
  },
  breaks: [
    { name: 'four rows give what three give', find: '[0,100,300,500,800][n]', put: '[0,100,300,500,500][n]', test: 'four rows at once go away and score 800, and again half as much more' },
    { name: 'full rows stay', find: 'if(g.rowFlag[y])continue;', put: '', test: 'four rows at once go away and score 800, and again half as much more' },
    { name: 'no kicks off the wall', find: 'for(let k=0;k<5;k++){\n      const nx', put: 'for(let k=0;k<1;k++){\n      const nx', test: 'a piece turns away from the wall, and hold swaps it once' },
    { name: 'hold as often as you like', find: "||g.holdUsed)return false;", put: ')return false;', test: 'a piece turns away from the wall, and hold swaps it once' },
    { name: 'a worse score takes the place of the best', find: 'if(g.score>bestNow){', put: '{', test: 'a full well ends the game, and only a better score is kept' },
    { name: 'the best is not kept', find: 'store.set(bestKey,', put: '(()=>{})(' , test: 'a full well ends the game, and only a better score is kept' },
    { name: 'sand never clears', find: 'if(findClear())startClear()', put: '', test: 'sand of one colour from wall to wall goes away, and counts its grains' },
    { name: 'any colours make a link', find: 'gr[n]===c&&f[n]===0', put: 'gr[n]&&f[n]===0', test: 'sand of one colour from wall to wall goes away, and counts its grains' },
    { name: 'sand can pile up for ever', find: "if(g.spawnWait>=SPAWN_WAIT_MS)over('overflow')", put: '', test: 'sand up to the top ends the game, with a best of its own' },
    { name: 'the pause does not stop the pieces', find: 'if(!paused){tickInput(dt);', put: '{tickInput(dt);' },
    { name: 'the touch buttons do nothing', find: "b.classList.add('on');try", put: "return;try", size: 'phone' },
  ],
};
