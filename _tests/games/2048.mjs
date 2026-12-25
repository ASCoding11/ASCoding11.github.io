// 2048
const move = async (t, k) => { if (t.touch) { const [x, y] = await t.mid('canvas'), d = { ArrowLeft: [-90, 0], ArrowRight: [90, 0], ArrowUp: [0, -90], ArrowDown: [0, 90] }[k]; await t.drag(x, y, x + d[0], y + d[1], 100); await t.run(250); } else await t.key(k, 250); };
// a saved game with this board, opened as the page would open it
const put = async (t, b, s = 0) => { await t.eval(([b, s]) => { localStorage['g48:game'] = JSON.stringify({ v: 1, b, s, w: false, wp: false, u: null, a: false, m: 5 }); window.onbeforeunload = null; __g48.save = () => {}; }, [b, s]); await t.page.addInitScript(g => { if (!sessionStorage.__put) { sessionStorage.__put = 1; localStorage['g48:game'] = g; } }, JSON.stringify({ v: 1, b, s, w: false, wp: false, u: null, a: false, m: 5 })); await t.load(true); t.same(await t.eval(() => __g48.board), b, 'a saved game opens as it was'); };
const row = (...a) => [...a, ...Array(16 - a.length).fill(0)];

export default {
  ready: () => window.__g48,
  playing: () => !__g48.menuOpen && __g48.state !== 'over',
  now: () => [__g48.board, __g48.moves],
  play: async t => { for (let i = 0; i < 12; i++) await move(t, ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowDown'][i % 4]); },
  pause: t => t.press('#helpBtn'), paused: () => __g48.menuOpen, resume: t => t.press('#resumeBtn'),
  more: async t => { for (const k of ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp']) await move(t, k); },
  restart: async t => { await t.press('#newBtn'); await t.run(300); if (await t.seen('#yesNewBtn')) await t.press('#yesNewBtn'); }, fresh: () => __g48.moves === 0 && __g48.score === 0,
  saves: ['g48:game'], saved: () => [__g48.board, __g48.score, __g48.best],

  rules: {
    'equal tiles join once and score their sum': async t => {
      await put(t, row(2, 2, 4, 8)); await t.key('ArrowLeft', 400);
      t.same(await t.eval(() => [__g48.board.slice(0, 3), __g48.score, __g48.board.filter(x => x).length]), [[4, 4, 8], 4, 4], '2 2 4 8 pushed left: the row, the score and how many tiles there are');
      await t.load(true); t.same(await t.eval(() => [__g48.score, __g48.best]), [4, 4], 'score and best after opening the game again');
    },
    'a push that moves nothing adds nothing': async t => { await put(t, row(2, 4, 8, 16)); await t.key('ArrowLeft', 400); t.same(await t.eval(() => __g48.board), row(2, 4, 8, 16), 'the board'); },
    '1024 and 1024 win': async t => {
      await put(t, row(1024, 1024), 20000); await t.key('ArrowLeft', 900); t.same(await t.eval(() => [__g48.board[0], __g48.score, __g48.winPending || __g48.won]), [2048, 22048, true], 'after joining the last two tiles'); await t.press('#keepBtn'); t.same(await t.eval(() => __g48.state), 'active', 'the game after Keep going');
    },
    'a full board with nothing to join is lost': async t => {
      await put(t, [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 64, 0, 8, 16, 32]); await t.key('ArrowLeft', 400); await t.needs(() => __g48.state === 'over', 3000, 'the board is full and nothing joins, but the game goes on');
      const before = await t.eval(() => __g48.board); await t.key('ArrowUp', 300); t.same(await t.eval(() => __g48.board), before, 'the board after a push when the game is over');
    },
    'the best outlives the game it was made in': async t => { await put(t, row(64, 64), 900); await t.key('ArrowLeft', 400); await t.press('#newBtn'); await t.press('#yesNewBtn'); await t.run(300); await t.load(true); t.same(await t.eval(() => [__g48.score, __g48.best]), [0, 1028], 'score and best after a new game'); },
  },
  breaks: [
    { name: 'joining gives no points', find: 'G.score+=r.gained;', put: '', test: 'equal tiles join once and score their sum' },
    { name: 'the best is not kept', find: 'store.set(keys.best,G.best)', put: '', test: 'the best outlives the game it was made in' },
    { name: 'a push that does nothing still adds a tile', find: 'if(!r.moved)return false;', put: '', test: 'a push that moves nothing adds nothing' },
    { name: '2048 is not noticed', find: "$('winOv').hidden=false;", put: '', test: '1024 and 1024 win' },
    { name: 'the game in progress is not kept', find: 'store.set(keys.game,', put: '(()=>{})(' },
    { name: 'the game never ends', find: "G.state='over';", put: '', test: 'a full board with nothing to join is lost' },
  ],
};
