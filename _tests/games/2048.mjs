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
    'the pair nearest the wall you push at joins first, and a joined tile does not join again': async t => {
      // four lines, each written from the wall inwards: 2 2 2 / 2 2 4 / 4 4 4 4 / 0 0 8
      const lines = [[2, 2, 2, 0], [2, 2, 4, 0], [4, 4, 4, 4], [0, 0, 8, 0]], cell = { ArrowLeft: (k, j) => k * 4 + j, ArrowRight: (k, j) => k * 4 + 3 - j, ArrowUp: (k, j) => j * 4 + k, ArrowDown: (k, j) => (3 - j) * 4 + k };
      for (const [key, at] of Object.entries(cell)) {
        const b = Array(16).fill(0); lines.forEach((l, k) => l.forEach((v, j) => { b[at(k, j)] = v; })); await t.eval(b => __g48.setBoard(b, 0), b); await t.key(key, 400);
        t.same(await t.eval(at => [...at.map(i => __g48.board[i]), __g48.score], [at(0, 0), at(0, 1), at(1, 0), at(1, 1), at(2, 0), at(2, 1), at(3, 0)]), [4, 2, 4, 4, 8, 8, 8, 24], `${key}: the first two tiles of each line from the wall, and the score`);
      }
    },
    'with Strict off, Undo takes back the last push, only that one, and the game stops counting for the leaderboard': async t => {
      const sent = () => t.eval(() => window.__sent.length); await t.eval(() => { window.__sent = []; const S = BackRoomStats, max = S.max; S.max = (k, v) => { window.__sent.push([k, v]); return max(k, v); }; });
      await t.eval(b => __g48.setBoard(b, 100), row(2, 2, 4, 8)); await t.key('ArrowLeft', 400); await t.key('z'); t.same([await t.seen('#undoBtn'), await t.eval(() => __g48.score)], [false, 104], 'with Strict on: is there an Undo button, and the score after pressing Z'); t.check(await sent() > 0, 'a push that scores sends nothing to the leaderboard');
      await t.press('#classicBtn'); const first = await t.eval(() => __g48.board); await t.key('ArrowRight', 400); await t.press('#undoBtn'); t.same(await t.eval(() => [__g48.board, __g48.score]), [first, 104], 'board and score after Undo'); await t.key('z'); t.same(await t.eval(() => [__g48.board, __g48.score]), [first, 104], 'board and score after a second Undo'); const before = await sent();
      await t.eval(b => __g48.setBoard(b, 104), row(64, 64)); await t.key('ArrowLeft', 400); t.same([await t.eval(() => __g48.score), await sent() - before], [232, 0], 'the score after 64 and 64, and scores sent after Undo'); await t.load(true); t.check(await t.seen('#undoBtn'), 'Strict was off, and opened again it is on');
    },
    'every mode keeps its own game and best, and Mega has six rows of six': async t => {
      const mode = m => t.press(`#modes [data-mode="${m}"]`), at = () => t.eval(() => [__g48.mode, __g48.board, __g48.score, __g48.best]); await t.eval(b => __g48.setBoard(b, 300), row(2, 4, 8, 16, 32)); const classic = await at();
      await mode('mega'); t.same(await t.eval(() => [__g48.board.length, __g48.board.filter(x => x).length, __g48.score, __g48.best]), [36, 2, 0, 0], 'squares, tiles, score and best in a first game of Mega'); await t.eval(() => __g48.setBoard([...Array(30).fill(0), 0, 0, 0, 0, 0, 64], 1000)); await t.key('ArrowUp', 400); t.same(await t.eval(() => __g48.board[5]), 64, 'the last column after a push up'); await t.key('ArrowLeft', 400); const mega = await at();
      await mode('college'); t.same(await t.eval(() => [__g48.board.length, __g48.score, __g48.best]), [16, 0, 0], 'squares, score and best in a first game of College'); await mode('classic'); t.same(await at(), classic, 'Classic after the other modes'); await mode('mega'); await t.load(true); t.same(await at(), mega, 'Mega, the last one played, once the game is opened again');
    },
    'the lost screen shows the score and the best, and Restart deals two new tiles': async t => {
      const stuck = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 64, 0, 8, 16, 32], end = async () => { await t.key('ArrowLeft', 400); await t.needs(() => __g48.state === 'over', 3000, 'the board is full and nothing joins, but the game goes on'); return [await t.seen('#overOv'), await t.text('#ovScore'), await t.text('#ovBest')]; };
      await put(t, stuck, 700); t.same(await end(), [true, '700', '700'], 'the lost screen, its score and its best'); const best = await t.text('#ovMsg'); await t.press('#restartBtn'); await t.run(300); t.same(await t.eval(() => [__g48.state, __g48.score, __g48.best, __g48.board.filter(x => x).length, __g48.board.every(x => x <= 4)]), ['ready', 0, 700, 2, true], 'state, score, best, tiles, and nothing above 4, after Restart'); t.check(!await t.seen('#overOv'), 'the lost screen is still there after Restart');
      await t.eval(b => __g48.setBoard(b, 90), stuck); t.same(await end(), [true, '90', '700'], 'the lost screen of a worse game'); t.check(await t.text('#ovMsg') !== best, 'a worse game says what a best one says: “' + best + '”');
    },
  },
  breaks: [
    { name: 'joining gives no points', find: 'G.score+=r.gained;', put: '', test: 'equal tiles join once and score their sum' },
    { name: 'the best is not kept', find: 'store.set(keys.best,G.best)', put: '', test: 'the best outlives the game it was made in' },
    { name: 'a push that does nothing still adds a tile', find: 'if(!r.moved)return false;', put: '', test: 'a push that moves nothing adds nothing' },
    { name: '2048 is not noticed', find: "$('winOv').hidden=false;", put: '', test: '1024 and 1024 win' },
    { name: 'the game in progress is not kept', find: 'store.set(keys.game,', put: '(()=>{})(' },
    { name: 'the game never ends', find: "G.state='over';", put: '', test: 'a full board with nothing to join is lost' },
    { name: 'a joined tile joins again', find: 'gained+=v*2;open=false;', put: 'gained+=v*2;', test: 'the pair nearest the wall you push at joins first, and a joined tile does not join again' },
    { name: 'pushing down goes up', find: 'L.down.push(d);', put: 'L.down.push(u);', test: 'the pair nearest the wall you push at joins first, and a joined tile does not join again' },
    { name: 'Undo does not give the points back', find: 'G.score=u.s;G.won=u.w;', put: 'G.won=u.w;', test: 'with Strict off, Undo takes back the last push, only that one, and the game stops counting for the leaderboard' },
    { name: 'a game with Undo still counts', find: 'if(!S||G.assisted)return;', put: 'if(!S)return;', test: 'with Strict off, Undo takes back the last push, only that one, and the game stops counting for the leaderboard' },
    { name: 'Undo works in Strict too', find: 'if(opts.classic||!G.undo)return false;', put: 'if(!G.undo)return false;', test: 'with Strict off, Undo takes back the last push, only that one, and the game stops counting for the leaderboard' },
    { name: 'all modes share one best', find: "best:'g48:best:'+id}", put: "best:'g48:best'}", test: 'every mode keeps its own game and best, and Mega has six rows of six' },
    { name: 'Mega is four by four', find: "mega:{id:'mega',n:6", put: "mega:{id:'mega',n:4", test: 'every mode keeps its own game and best, and Mega has six rows of six' },
    { name: 'a new game keeps the old score', find: 'G.score=0;G.won=false;', put: 'G.won=false;', test: 'the lost screen shows the score and the best, and Restart deals two new tiles' },
    { name: 'the lost screen shows the best as the score', find: "$('ovScore').textContent=G.score;", put: "$('ovScore').textContent=G.best;", test: 'the lost screen shows the score and the best, and Restart deals two new tiles' },
  ],
};
