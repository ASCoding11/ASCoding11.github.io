// 2048
const move = async (t, k) => { if (t.touch) { const [x, y] = await t.mid('canvas'), d = { ArrowLeft: [-90, 0], ArrowRight: [90, 0], ArrowUp: [0, -90], ArrowDown: [0, 90] }[k]; await t.drag(x, y, x + d[0], y + d[1], 100); await t.run(250); } else await t.key(k, 250); };
// a saved game with this board, opened as the page would open it
const put = async (t, b, s = 0) => { await t.eval(([b, s]) => { localStorage['g48:game'] = JSON.stringify({ v: 1, b, s, w: false, wp: false, u: null, a: false, m: 5 }); window.onbeforeunload = null; __g48.save = () => {}; }, [b, s]); await t.page.addInitScript(g => { if (!sessionStorage.__put) { sessionStorage.__put = 1; localStorage['g48:game'] = g; } }, JSON.stringify({ v: 1, b, s, w: false, wp: false, u: null, a: false, m: 5 })); await t.load(true); t.same(await t.eval(() => __g48.board), b, 'a saved game opens as it was'); };
const row = (...a) => [...a, ...Array(16 - a.length).fill(0)];
// a board where nothing touches its like once the first line is pushed to the wall; `pair`: only the last two tiles of the last line do. `turned`: rows for columns
const tight = (n, pair, turned) => { const at = (r, c) => 8 << (2 * r + c) % 5, line = i => Math.floor(i / n); return Array.from({ length: n * n }, (_, i) => { const [r, c] = turned ? [i % n, line(i)] : [line(i), i % n]; return r ? at(pair && r === n - 1 && c === n - 1 ? r - 1 : r, c) : c && at(0, c - 1); }); };
const WIN = 'the 2048 screen waits for an answer, also when the game is opened again, and comes only once', FULL = 'a full board goes on as long as one pair touches, side by side or one above the other, in Mega too';
const ASK = 'New game asks before it throws a game away, and Keep playing gives it back', DROP = 'each push adds one tile, a 2 and now and then a 4, and quick pushes all count';
const HANDS = 'W, A, S and D push as the arrows do, and so does the mouse: one drag, one push', BROKEN = 'a save the game can not use gives way to a new game, and the best stays', LOST = 'a lost game is still lost when it is opened again, and with Strict off Undo takes the last push back', SENT = 'every mode has a leaderboard of its own for the best and one for the biggest tile';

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
    [WIN]: async t => {
      const far = () => t.eval(() => __g48.setRand(() => 0.99)); await put(t, row(1024, 1024, 4), 500); await far(); await t.key('ArrowLeft', 900); const at = () => t.eval(() => [__g48.board, __g48.score]), won = await at(); t.check(await t.seen('#winOv'), 'nothing comes up at 2048'); await t.key('ArrowRight', 400); t.same(await at(), won, 'board and score after a push under the 2048 screen');
      await t.load(true); t.same([await t.seen('#winOv'), await at()], [true, won], 'is the 2048 screen there after opening the game again, and board and score'); await far(); await t.press('#keepBtn'); await t.key('ArrowRight', 900); t.same([await t.seen('#winOv'), await t.eval(() => [__g48.state, ...__g48.board.slice(2, 4)])], [false, ['active', 2048, 4]], 'the 2048 screen, the game and the end of the first row after Keep going and a push to the right');
      await t.eval(b => __g48.setBoard(b, __g48.score, __g48.won), row(2048, 1024, 1024)); await t.key('ArrowLeft', 900); t.same([await t.eval(() => __g48.board.slice(0, 2)), await t.seen('#winOv')], [[2048, 2048], false], 'a second 2048 in the same game, and whether the screen comes again'); await t.load(true); t.check(!await t.seen('#winOv'), 'the 2048 screen is back after opening the game again');
    },
    [FULL]: async t => {
      for (const [mode, n] of [['classic', 4], ['mega', 6]]) {
        if (n > 4) await t.press(`#modes [data-mode=${mode}]`);
        for (const [turned, fill, join, words] of [[false, 'ArrowLeft', 'ArrowUp', 'one above the other'], [true, 'ArrowUp', 'ArrowLeft', 'side by side']]) {
          const full = async pair => { await t.eval(b => __g48.setBoard(b, 0), tight(n, pair, turned)); await t.key(fill, 500); return t.eval(() => [__g48.board.filter(x => !x).length, __g48.state]); };
          t.same(await full(true), [0, 'active'], `${mode}: empty squares and the game with one pair left, ${words}`); await t.key(join, 500); t.check(await t.eval(() => __g48.score) > 0, `${mode}: the last pair, ${words}, does not join`); t.same(await full(false), [0, 'over'], `${mode}: empty squares and the game with no pair left`);
        }
      }
    },
    [ASK]: async t => {
      const at = () => t.eval(() => [__g48.board, __g48.score, __g48.moves]); await t.eval(b => __g48.setBoard(b, 300), row(2, 4, 8, 16)); const was = await at(); await t.press('#newBtn'); await t.run(400); t.same([await t.seen('#confirmOv'), await at()], [true, was], 'does it ask, and the game under the question'); await t.key('ArrowDown', 400); t.same(await at(), was, 'the game after a push under the question');
      await t.press('#noNewBtn'); await t.run(400); t.same([await t.seen('#confirmOv'), await at()], [false, was], 'the question and the game after Keep playing'); await t.key('ArrowDown', 400); t.same(await t.eval(() => __g48.board.slice(12)), [2, 4, 8, 16], 'the last row after a push down then'); await t.key('n'); await t.press('#yesNewBtn'); await t.run(400);
      const fresh = await at(); t.same([fresh[0].filter(x => x).length, fresh[1], fresh[2]], [2, 0, 0], 'tiles, score and pushes of the new game'); await t.key('n'); await t.run(400); t.check(!await t.seen('#confirmOv'), 'it asks about a game without a point'); t.same((await at())[1], 0, 'the score then');
    },
    [DROP]: async t => {
      await t.eval(b => { __g48.setBoard(b, 0); __g48.setRand(() => 0); }, row(0, 0, 0, 8)); const n = await t.eval(() => __g48.moves); for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowDown']) await t.page.keyboard.press(k); t.same(await t.eval(() => [__g48.board, __g48.moves]), [[2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 8, 2], n + 3], 'the board and the pushes after left, right and down at once (each new tile a 2 in the first empty square)'); await t.run(600); t.same(await t.eval(() => __g48.state), 'active', 'the game then');
      const [four, put] = await t.eval(() => { const put = [0, 0, 0, 0]; let four = 0; for (let i = 0; i < 3000; i++) { const b = Array(16).fill(8); b[1] = b[6] = b[15] = 0; __g48.spawnTile(b); put[[1, 6, 15].findIndex(k => b[k])]++; if ([b[1], b[6], b[15]].includes(4)) four++; if (b[1] + b[6] + b[15] > 4) put[3]++; } return [four / 3000, put]; }); t.check(four > 0.05 && four < 0.16, `${(four * 100).toFixed(1)}% of the new tiles are a 4, and not about 10%`); t.check(put[3] === 0 && put.slice(0, 3).every(k => k > 800), 'how often each of three empty squares gets the tile, of 3000, and how often more than one does: ' + put.join(', '));
    },
    [HANDS]: async t => {
      // one 8 in the middle of an empty board, pushed to each wall; every new tile is a 2 in the first empty square
      const start = () => t.eval(b => { __g48.setBoard(b, 0); __g48.setRand(() => 0); }, row(0, 0, 0, 0, 0, 8)), at = () => t.eval(() => [__g48.board.indexOf(8), __g48.board.filter(x => x).length]), wall = { up: 1, left: 4, right: 7, down: 13 }, [x, y] = await t.mid('canvas');
      for (const [k, way] of [['w', 'up'], ['a', 'left'], ['d', 'right'], ['s', 'down']]) { await start(); await t.key(k, 400); t.same(await at(), [wall[way], 2], `where the 8 is, and how many tiles there are, after ${k.toUpperCase()}`); }
      for (const [dx, dy, way] of [[0, -180, 'up'], [-180, 40, 'left'], [180, -40, 'right'], [40, 180, 'down']]) { await start(); await t.drag(x, y, x + dx, y + dy, 600); await t.run(400); t.same(await at(), [wall[way], 2], `where the 8 is, and how many tiles there are, after one long drag ${way}`); }
      await start(); await t.drag(x, y, x + 8, y + 3, 200); await t.run(400); t.same(await at(), [5, 1], 'the same after a nudge of 8 pixels');
    },
    [BROKEN]: async t => {
      const game = b => JSON.stringify({ v: 1, b, s: 900, w: false, wp: false, u: null, a: false, m: 5 });
      // (the page saves its own game as it closes, so what is broken goes in as the next one opens)
      await t.page.addInitScript(() => { const o = sessionStorage.__bad; if (o) { delete sessionStorage.__bad; localStorage['g48:game'] = o; localStorage['g48:best'] = '4321'; } });
      for (const [what, save] of [['of a bigger board', game([...Array(30).fill(0), 2, 4, 8, 16, 32, 64])], ['with a tile of 3', game(row(2, 3, 4))], ['with nothing on the board', game(row())], ['that was cut off', game(row(2, 4)).slice(0, 25)], ['that says nothing', 'null']]) {
        await t.eval(s => { sessionStorage.__bad = s; }, save); await t.load(true); const b = await t.eval(() => __g48.board);
        t.same([b.length, b.filter(x => x).length, b.every(x => x === 0 || x === 2 || x === 4)], [16, 2, true], `squares, tiles, and nothing above 4, after a save ${what}`); t.same([await t.text('#score'), await t.text('#best')], ['0', '4321'], `score and best after a save ${what}`);
      }
      await t.keys(['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp'], 250); const b = await t.eval(() => __g48.board); await t.load(true); t.same(await t.eval(() => [__g48.board, __g48.moves > 0]), [b, true], 'the new game after four pushes, opened again');
    },
    [LOST]: async t => {
      const stuck = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 64, 0, 8, 16, 32]; await put(t, stuck, 700); await t.key('ArrowLeft', 400); await t.needs(() => __g48.state === 'over', 3000, 'the board is full and nothing joins, but the game goes on'); const b = await t.eval(() => __g48.board);
      await t.load(true); t.same([await t.eval(() => [__g48.board, __g48.state]), await t.seen('#overOv'), await t.text('#ovScore')], [[b, 'over'], true, '700'], 'the board, the game, the lost screen and its score after opening the game again'); t.check(!await t.seen('#ovUndoBtn'), 'the lost screen offers Undo with Strict on');
      await t.press('#classicBtn'); await t.press('#ovUndoBtn'); t.same([await t.eval(() => [__g48.board, __g48.score, __g48.state]), await t.seen('#overOv')], [[stuck, 700, 'active'], false], 'the board, the score, the game and the lost screen after Undo'); await t.key('ArrowDown', 400); t.check(await t.eval(b => JSON.stringify(__g48.board) !== b, JSON.stringify(stuck)), 'after Undo a push does nothing');
    },
    [SENT]: async t => {
      await t.eval(() => { window.__sent = []; const S = BackRoomStats, f = S.max; S.max = (...a) => { window.__sent.push(a.join(' ')); return f.apply(S, a); }; }); const sent = () => t.eval(() => window.__sent.splice(0).sort());
      for (const [i, m] of ['classic', 'mega', 'college', 'dessert'].entries()) {
        if (i) await t.press(`#modes [data-mode=${m}]`); const n = await t.eval(() => Math.sqrt(__g48.board.length)), big = 128 << i, s = 1000 * (4 - i), of = i ? '-' + m : ''; await t.eval(b => __g48.setBoard(b, 0), Array.from({ length: n * n }, (_, k) => [big / 2, big / 2, 8][k] || 0)); await t.eval(s => { __g48.setBoard(__g48.board, s); window.__sent = []; }, s);
        await t.key('ArrowLeft', 400); t.same(await sent(), [`best${of} ${s + big}`, `tile${of} ${big}`], `what goes to the leaderboards after a push in ${m} that makes ${big}`);
      }
    },
  },
  breaks: [
    { name: 'W does nothing', find: "keys:['ArrowUp','KeyW']", put: "keys:['ArrowUp']", test: HANDS },
    { name: 'a drag pushes again and again', find: 'if(d){sw.done=true;input(d)}', put: 'if(d)input(d)', test: HANDS },
    { name: 'a save of another size is taken as it is', find: 'd.v!==1||!validBoard(d.b,mode.n)||', put: 'd.v!==1||', test: BROKEN },
    { name: 'any number is a tile', find: '&&(v&(v-1))===0)', put: ')', test: BROKEN },
    { name: 'a lost game goes on when it is opened again', find: 'else if(isOver(G.board))showOver(false);', put: '', test: LOST },
    { name: 'a lost game can not be undone', find: "if(G.state==='paused'||G.state==='won')return false;", put: "if(G.state==='paused'||G.state==='won'||G.state==='over')return false;", test: LOST },
    { name: 'every mode counts as Classic', find: "{best:'best-'+id,tile:'tile-'+id}", put: "{best:'best',tile:'tile'}", test: SENT },
    { name: 'the biggest tile is not sent', find: 'S.max(st.tile,m)', put: '0', test: SENT },
    { name: 'the 2048 screen comes at every push', find: 'if(!G.won&&maxTile(G.board)>=WIN)', put: 'if(maxTile(G.board)>=WIN)', test: WIN },
    { name: 'the 2048 screen is forgotten', find: 'G.winPending=G.won&&!!d.wp;', put: 'G.winPending=false;', test: WIN },
    { name: 'a pair one above the other does not count', find: 'if(i<N-n&&board[i+n]===v)return false;', put: '', test: FULL },
    { name: 'a pair side by side does not count', find: 'if(i%n<n-1&&board[i+1]===v)return false;', put: '', test: FULL },
    { name: 'the end of Mega is looked for in rows of four', find: 'const n=sizeOf(board),N=n*n;', put: 'const n=4,N=board.length;', test: FULL },
    { name: 'New game never asks', find: "if(G.state==='over'||G.state==='won'||G.score===0){newGame();return}", put: '{newGame();return}', test: ASK },
    { name: 'Keep playing leaves the game standing', find: "if(G.state==='paused'){G.state=G.paused||'active';G.paused=null}", put: '', test: ASK },
    { name: 'a quick push is lost', find: "if(G.state==='resolving'){if(G.pending)return false;finishAnim()}", put: "if(G.state==='resolving')return false;", test: DROP },
    { name: 'only twos come', find: 'const v=rand()<0.9?2:4;', put: 'const v=2;rand();', test: DROP },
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
