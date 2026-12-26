// Gridpop: pieces dragged onto an 8 by 8 board
const place = async (t, slot, r, c) => { const [a, b] = await t.eval(([s, r, c, f]) => [__gp.slotCenter(s), __gp.dropPoint(s, r, c, f)], [slot, r, c, t.touch]); await t.drag(a.x, a.y, b.x, b.y, 200); await t.run(700); };
// the first piece of the tray that fits somewhere, put there
const any = async t => { const m = await t.eval(() => { const s = __gp.st; for (let i = 0; i < 3; i++) if (s.tray[i]) for (let r = 7; r >= 0; r--) for (let c = 0; c < 8; c++) if (__gp.canPlace(s.board, __gp.BY_ID[s.tray[i].s], r, c)) return [i, r, c]; }); await place(t, ...m); };
// a game with these squares taken (a test of row and column) and these pieces in the tray
const put = (t, taken, tray, o = {}) => t.eval(([f, tray, o]) => { const f2 = (0, eval)('(' + f + ')'), board = []; for (let i = 0; i < 64; i++) board.push(f2(i >> 3, i & 7) ? 1 + i % 3 : 0); __gp.load({ board, tray: tray.map(s => s && { s, c: 5 }), score: 0, combo: 0, miss: 0, moves: 9, ...o }); }, [taken.toString(), tray, o]);
const board = t => t.eval(() => __gp.st.board.flatMap((x, i) => (x ? [i] : [])));
// two holes in every row and column, none beside another: once one is filled nothing but a single square fits
const holes = (r, c) => c !== r && c !== (r + 4) % 8, lose = async t => { await put(t, holes, ['dot', 'sq2', null], { score: 400 }); await place(t, 0, 0, 0); await t.needs(() => !document.querySelector('#overOv').hidden, 4000, 'nothing fits any more, but the game goes on'); };

export default {
  ready: () => window.__gp && __gp.st,
  start: t => t.press('#helpGo'),
  playing: () => __gp.state === 'active' && [...document.querySelectorAll('.ov')].every(e => e.hidden),
  now: () => [__gp.st.board, __gp.st.moves],
  play: async t => { for (let i = 0; i < 5; i++) await any(t); t.same(await t.eval(() => __gp.st.moves), 5, 'pieces on the board after dragging five there'); },
  pause: t => (t.touch ? t.press('#pauseBtn') : t.key('Escape')), paused: () => __gp.state === 'paused', resume: t => t.press('#resumeBtn'),
  more: any,
  restart: async t => { await lose(t); await t.fits('the end card'); await t.press('#againBtn'); }, fresh: () => __gp.st.score === 0 && __gp.st.moves === 0 && __gp.st.board.every(x => !x),
  toSave: async t => { await any(t); await any(t); },
  saves: ['gridpop:save', 'gridpop:best'], saved: () => [__gp.st.board, __gp.st.tray, __gp.st.score, __gp.best], passing: [/^gridpop:seen/],

  rules: {
    'a full row and column go together, and a second clear soon after counts double': async t => {
      await put(t, (r, c) => (r === 0) !== (c === 0) || (r === 4 && c < 7) || (r === 5 && c === 5), ['dot', 'dot', 'dot']);
      await place(t, 0, 0, 0); t.same([await board(t), await t.eval(() => __gp.st.score)], [[33, 34, 35, 36, 37, 38, 45], 31], 'squares left, and points for one square and two lines');
      await place(t, 1, 4, 0); await place(t, 2, 4, 7); await t.run(1500); t.same([await board(t), await t.text('#score')], [[45], '53'], 'squares left, and the score on screen after a line at double'); t.same(await t.text('#comboPill'), 'Combo ×2', 'the combo on screen');
    },
    'three pieces without a clear end the combo': async t => {
      await put(t, (r, c) => (r === 0 && c < 7) || (r === 7 && c < 7), ['dot', 'dot', 'dot'], { combo: 1 }); await t.eval(() => __gp.seed(5)); await place(t, 0, 2, 2); await place(t, 1, 3, 5); await t.eval(() => { __gp.load({ ...__gp.st, tray: [{ s: 'dot', c: 1 }, { s: 'dot', c: 2 }, null] }); });
      await place(t, 0, 5, 1); await place(t, 1, 0, 7); t.same(await t.eval(() => __gp.st.score), 3 + 11, 'three squares, then a line that starts again at one');
    },
    'a piece dropped where it does not fit goes back': async t => { await put(t, (r, c) => c < 7 && r < 6, ['sq2', 'sq3', 'dot']); const was = await board(t); await place(t, 0, 1, 2); t.same([await board(t), await t.eval(() => [__gp.st.tray[0]?.s, __gp.st.score])], [was, ['sq2', 0]], 'the board, the piece and the score'); },
    'when nothing left fits it is over, and the best is kept': async t => {
      await t.eval(() => localStorage.setItem('gridpop:best', '90')); await t.load(true); await lose(t); t.same([await t.text('#finScore'), await t.text('#finBest'), await t.seen('#newBest')], ['401', '401', true], 'score, best and “new best” on the end card');
      await t.load(true); t.same([await t.text('#score'), await t.text('#best')], ['0', '401'], 'score and best after opening the game again');
    },
    'the Leaderboard buttons never lie over the key hint, and the board opens from the end card': async t => {
      const shut = async () => { await t.needs(() => document.querySelector('.lbd-modal')?.getClientRects().length, 4000, 'the Leaderboard did not open'); await t.press('.lbd-modal .lbd-top > button:last-child'); };
      if (await t.seen('#helpGo')) await t.press('#helpGo'); await t.run(9000); // they used to come back to the corner after 8 quiet seconds
      t.same(await t.eval(() => { const box = e => e.getBoundingClientRect(), on = [...document.querySelectorAll('[id^="brlb"]')].map(box).filter(r => r.width); return ['kbhint', 'bar', 'scorebox'].filter(id => { const a = box(document.getElementById(id)); return on.some(b => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom); }); }), [], 'covered by the Leaderboard buttons');
      if (!t.touch) { await t.press('#lbBtn'); await shut(); }
      await t.press('#pauseBtn'); await t.press('#pauseOv #brlb-ranked button:nth-child(2)'); t.same(await t.eval(() => localStorage['ranked:v1']), '{"gridpop":0}', 'the choice after pressing Unranked in the pause card'); await t.press('#pauseOv #brlb-ranked button:nth-child(1)'); await t.press('#resumeBtn');
      await lose(t); await t.press('#overBoard'); await shut(); t.check(await t.seen('#againBtn'), 'the end card is gone after closing the Leaderboard');
    },
    'with the keys: a piece moves to the edge and no further, Enter puts it down only where it fits, Escape puts it back': async t => {
      await put(t, (r, c) => r === 7 && c < 6, ['dot', 'sq2', null]); await t.key('2'); await t.keys([...Array(6).fill('ArrowRight'), ...Array(5).fill('ArrowDown')]); await t.key('Enter'); const at = () => t.eval(() => [__gp.st.board.flatMap((x, i) => (x ? [i] : [])), __gp.st.score, __gp.st.tray.map(p => p && p.s)]);
      t.same(await at(), [[54, 55], 14, ['dot', null, null]], 'the board, the score and the tray after a square of four in the bottom right corner filled the last row'); await t.run(700);
      await t.key('Enter'); t.same(await at(), [[54, 55], 14, ['dot', null, null]], 'the same after Enter with the next piece on a taken square'); await t.key('Escape'); t.same(await t.eval(() => [__gp.kb.sel, __gp.state]), [-1, 'active'], 'the piece in hand and the game after Escape'); await t.key('Escape'); t.same(await t.eval(() => __gp.state), 'paused', 'the game after Escape with nothing in hand');
    },
    'Restart asks first, and wipes the board but not the best': async t => {
      const now = () => t.eval(() => [__gp.st.score, __gp.st.board.filter(x => x).length, +document.querySelector('#best').textContent, __gp.state]);
      await put(t, (r, c) => r === 7 && c < 6, ['dot', 'dot', 'dot'], { score: 250 }); await place(t, 0, 0, 0); t.same(await now(), [251, 7, 251, 'active'], 'score, squares taken, best and the game before Restart'); await t.key('r'); await t.press('#confNo'); t.same(await now(), [251, 7, 251, 'active'], 'the same after Restart and “Keep playing”');
      await t.key('r'); await t.press('#confYes'); await t.run(300); t.same([await now(), await t.text('#score'), await t.eval(() => __gp.st.tray.filter(p => p).length)], [[0, 0, 251, 'active'], '0', 3], 'the same, the score on screen and the pieces after Restart and “Start over”'); await t.load(true); t.same(await t.eval(() => [__gp.st.score, __gp.st.board.filter(x => x).length, __gp.best]), [0, 0, 251], 'score, squares taken and best when the game is opened again');
    },
    'three new pieces come once all three are placed, and not before': async t => {
      const tray = () => t.eval(() => __gp.st.tray.map(p => p && p.s)); await put(t, () => false, ['dot', 'i2h', 'sq2']); await place(t, 1, 0, 0); t.same(await tray(), ['dot', null, 'sq2'], 'the tray after one piece'); await place(t, 0, 2, 0); t.same(await tray(), [null, null, 'sq2'], 'the tray after two');
      await t.load(true); t.same(await tray(), [null, null, 'sq2'], 'the tray when the game is opened again'); await place(t, 2, 5, 5); t.same((await tray()).filter(x => x).length, 3, 'pieces in the tray after the third');
    },
    'a combo goes on when the game is opened again': async t => {
      await put(t, (r, c) => (r === 0 || r === 7) && c < 7, ['dot', 'dot', 'dot']); await place(t, 0, 0, 7); await place(t, 1, 3, 3); t.same(await t.eval(() => __gp.st.score), 12, 'the score after one line and a piece more');
      await t.load(true); await place(t, 2, 7, 7); await t.run(600); t.same([await t.eval(() => __gp.st.score), await t.seen('#comboPill')], [12 + 1 + 20, true], 'the score, and whether the combo is on screen, after a second line, the game opened again in between');
    },
    'the end is judged once full lines are gone, and what they paid is in the final score': async t => {
      const row = (r, c) => (r ? c !== r && c !== (r + 4) % 8 : c > 0), now = () => t.eval(() => [__gp.st.score, __gp.state]); // one hole left in the top row; no two holes side by side anywhere, so a piece of three only fits where a row has just gone
      await put(t, row, ['dot', 'i3h', 'sq2'], { score: 400 }); await place(t, 0, 0, 0); await t.run(1500); t.same(await now(), [411, 'active'], 'the score and the game when the last piece only fits because a row went'); await place(t, 1, 0, 0); await t.needs(() => !document.querySelector('#overOv').hidden, 4000, 'nothing fits any more, but the game goes on'); t.same(await t.text('#finScore'), '414', 'the score on the end card');
      await put(t, row, ['dot', 'sq2', null], { score: 500 }); await place(t, 0, 0, 0); await t.needs(() => !document.querySelector('#overOv').hidden, 4000, 'the last piece fits nowhere after a row went, but the game goes on'); t.same([await t.text('#finScore'), await t.text('#finBest')], ['511', '511'], 'score and best on the end card after a last piece that filled a row');
    },
    'a piece let go beside its place drops on the nearest free square, and Escape in mid-drag drops it nowhere': async t => {
      await put(t, (r, c) => c < 4 && r < 7, ['dot', 'dot', 'dot']); const was = await board(t), to = (i, r, c, dx, dy) => t.eval(([i, r, c, dx, dy]) => { const a = __gp.slotCenter(i), b = __gp.dropPoint(i, r, c), w = __gp.dropPoint(i, r, c + 1).x - b.x; return [a.x, a.y, b.x + dx * w, b.y + dy * w]; }, [i, r, c, dx, dy]), added = async () => (await board(t)).filter(x => !was.includes(x));
      await t.drag(...await to(0, 5, 6, 0.3, -0.3)); await t.run(300); t.same(await added(), [46], 'the square taken when let go three tenths off it'); await t.drag(...await to(1, 2, 3, 0, 0)); await t.run(300); t.same(await added(), [46], 'the same after letting go right on a taken square'); await t.drag(...await to(1, 2, 3, 0.3, 0)); await t.run(300); t.same(await added(), [20, 46], 'the same after letting go on a taken square, but near a free one');
      const [x0, y0, x1, y1] = await to(2, 6, 6, 0, 0); await t.page.mouse.move(x0, y0); await t.page.mouse.down(); await t.page.mouse.move(x1, y1); await t.run(100); t.check(await t.eval(() => __gp.drag && __gp.drag.valid), 'the piece in the hand does not show where it will drop'); await t.key('Escape'); await t.page.mouse.up(); await t.run(400); t.same([await added(), await t.eval(() => [__gp.st.tray.map(p => p && p.s), __gp.state])], [[20, 46], [[null, null, 'dot'], 'active']], 'the board, the tray and the game after Escape with a piece in the hand');
    },
    'a game from an earlier visit opens as it was left, and a damaged one makes way for a new game but not for a new best': { spec: { flags: { 'gridpop:seen': '1', 'gridpop:save': JSON.stringify({ v: 1, b: '1230456'.padEnd(56, '0') + '01234567', t: [['i3h', 4], 0, ['sq2', 7]], s: 640, cb: 3, ms: 1, mv: 31, best: 900 }) } }, test: async t => {
      const now = () => t.eval(() => [__gp.st.score, __gp.best, __gp.st.moves, __gp.st.board.filter(x => x).length, __gp.st.tray.map(p => p && p.s + p.c), __gp.st.combo]); t.same(await now(), [640, 900, 31, 13, ['i3h4', null, 'sq27'], 3], 'score, best, moves, squares taken, pieces and combo'); t.same([await t.text('#score'), await t.text('#best'), await t.seen('#comboPill')], ['640', '900', true], 'the score, the best and the combo on screen');
      await place(t, 0, 2, 2); t.same((await now()).slice(0, 4), [643, 900, 32, 16], 'score, best, moves and squares taken after one more piece');
      await t.page.addInitScript(() => { localStorage['gridpop:save'] = JSON.stringify({ v: 1, b: '11111111'.padEnd(64, '0'), t: [['dot', 1], ['dot', 2], ['dot', 3]], s: 77777, cb: 0, ms: 0, mv: 5, best: 0 }); }); await t.load(true); const n = await now(); t.same([n.slice(0, 4), n[4].every(p => p), n[5]], [[0, 900, 0, 0], true, 0], 'score, best, moves and squares taken, three pieces and the combo after a save that can’t be right');
    } },
    'the dots beside the combo say how many pieces are left to keep it going': async t => {
      const dots = () => t.eval(() => { const p = document.querySelector('#comboPill'); return p.hidden ? 'gone' : [p.querySelector('span').textContent.replace(/\D/g, ''), p.querySelectorAll('i:not(.used)').length].join(' and '); });
      await put(t, (r, c) => (r === 0 || r === 7) && c < 7, ['dot', 'dot', 'dot'], { combo: 1 }); await place(t, 0, 0, 7); t.same(await dots(), '2 and 3', 'the combo and its dots after a second line'); await place(t, 1, 2, 2); t.same(await dots(), '2 and 2', 'the same after a piece that fills nothing'); await place(t, 2, 4, 5); t.same(await dots(), '2 and 1', 'the same after another');
      await t.eval(() => __gp.load({ ...__gp.st, tray: [{ s: 'dot', c: 1 }, { s: 'dot', c: 2 }, { s: 'dot', c: 3 }] })); await place(t, 0, 7, 7); t.same(await dots(), '3 and 3', 'the same after a line with the last piece there was'); for (const [i, r, c] of [[1, 2, 5], [2, 4, 2]]) await place(t, i, r, c); await t.eval(() => __gp.load({ ...__gp.st, tray: [{ s: 'dot', c: 1 }, { s: 'dot', c: 2 }, null] })); await place(t, 0, 5, 5); t.same(await dots(), 'gone', 'the same after three that fill nothing');
    },
  },
  breaks: [
    { name: 'lines give half', find: 'n>0?5*n*(n+1):0', put: 'n>0?5*n:0', test: 'a full row and column go together, and a second clear soon after counts double' },
    { name: 'columns are never full', find: 'if(f)cols.push(c)', put: '', test: 'a full row and column go together, and a second clear soon after counts double' },
    { name: 'the combo never ends', find: 'if(st.miss>2){st.combo=0;st.miss=0}', put: 'if(st.miss>2)st.miss=2', test: 'three pieces without a clear end the combo' },
    { name: 'pieces go on top of others', find: 'if(board[(r+k[i])*N+c+k[i+1]])return false;', put: '', test: 'a piece dropped where it does not fit goes back' },
    { name: 'the game never ends', find: 'const over=!anyFits(st);', put: 'const over=false;', test: 'when nothing left fits it is over, and the best is kept' },
    { name: 'the best is not kept', find: 'function writeBest(){', put: 'function writeBest(){return;', test: 'when nothing left fits it is over, and the best is kept' },
    { name: 'the Leaderboard buttons float in the corner', find: ' data-board-in="#pauseOv .panel"', put: '', test: 'the Leaderboard buttons never lie over the key hint, and the board opens from the end card' },
    { name: 'the end card cannot open the board', find: "tap(id,()=>{const b=board();if(b)b.click()});", put: '', test: 'the Leaderboard buttons never lie over the key hint, and the board opens from the end card' },
    { name: 'the game in progress is not kept', find: "function save(){", put: 'function save(){return;' },
    { name: 'a finger picks nothing up', find: 'if(drag||!playing()||anyOverlay())return;', put: "if(e.pointerType==='touch'||drag||!playing()||anyOverlay())return;", size: 'phone' },
    { name: 'the arrows push a piece off the board', find: 'kb.c=Math.max(0,Math.min(N-sh.w,kb.c))', put: '', test: 'with the keys: a piece moves to the edge and no further, Enter puts it down only where it fits, Escape puts it back' },
    { name: 'Escape pauses with a piece in hand', find: 'if(kb.sel>=0){kb.sel=-1;prevAny=false;dirty=true;return}', put: '', test: 'with the keys: a piece moves to the edge and no further, Enter puts it down only where it fits, Escape puts it back' },
    { name: 'Restart does not ask', find: 'if(!st||st.moves===0){newGame();return}', put: '{newGame();return}', test: 'Restart asks first, and wipes the board but not the best' },
    { name: '“Keep playing” starts over', find: "tap('confNo',()=>{$('confirmOv').hidden=true;resume()})", put: "tap('confNo',()=>{$('confirmOv').hidden=true;newGame()})", test: 'Restart asks first, and wipes the board but not the best' },
    { name: 'a new game forgets the best', find: 'bestAtStart=best;lastReportedScore=0;', put: 'bestAtStart=best=0;lastReportedScore=0;writeBest();', test: 'Restart asks first, and wipes the board but not the best' },
    { name: 'new pieces after every piece', find: 'if(!st.tray[0]&&!st.tray[1]&&!st.tray[2])', put: 'if(!st.tray[slot])', test: 'three new pieces come once all three are placed, and not before' },
    { name: 'the combo is not kept with the game', find: 'combo:o.cb', put: 'combo:0', test: 'a combo goes on when the game is opened again' },
    { name: 'the end is judged before the lines go', find: 'const over=!anyFits(st);', put: 'const over=!anyFits(lines?{tray:st.tray,board:st.board.map((v,i)=>cleared.includes(i)?1:v)}:st);', test: 'the end is judged once full lines are gone, and what they paid is in the final score' },
    { name: 'a game whose last piece fills a row never ends', find: 'if(overPending)toOver(now);else{', put: '{', test: 'the end is judged once full lines are gone, and what they paid is in the final score' },
    { name: 'a piece on a taken square goes back though a free one is near', find: 'REACH=0.85', put: 'REACH=0.6', test: 'a piece let go beside its place drops on the nearest free square, and Escape in mid-drag drops it nowhere' },
    { name: 'Escape in mid-drag pauses the game', find: 'if(drag){cancelDrag();return}', put: '', test: 'a piece let go beside its place drops on the nearest free square, and Escape in mid-drag drops it nowhere' },
    { name: 'the best in the saved game is forgotten', find: 'if(got.best>best){best=got.best;writeBest()}', put: '', test: 'a game from an earlier visit opens as it was left, and a damaged one makes way for a new game but not for a new best' },
    { name: 'a board that can’t be right is opened', find: 'if(fl.rows.length||fl.cols.length)return null;', put: '', test: 'a game from an earlier visit opens as it was left, and a damaged one makes way for a new game but not for a new best' },
    { name: 'the combo dots never go out', find: "i>=3-st.miss)", put: 'false)', test: 'the dots beside the combo say how many pieces are left to keep it going' },
  ],
};
