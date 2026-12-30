// Stackfall: falling blocks, and falling sand
const go = async (t, sand) => { await t.press(sand ? '#playS' : '#playC'); await t.needs(() => __sf.state() === 'active', 4000, 'the game did not begin'); };
const act = (t, a) => (t.touch ? t.press(`#touch [data-a=${a}]`) : t.key({ left: 'ArrowLeft', right: 'ArrowRight', cw: 'ArrowUp', hard: ' ', hold: 'c' }[a], 50));
// the well up to the row under the top with one hole on the right, and a piece that no longer fits above it
const topOut = async t => { await t.eval(() => { const g = __sf.game(); g.setRows(Array(19).fill('XXXXXXXXX.')); g.place(2, 0, 4, 1); }); await act(t, 'hard'); await t.needs(() => !document.querySelector('#over').hidden, 3000, 'the well is full to the top, but the game goes on'); };
const stand = t => t.eval(() => { const g = __sf.game(); return { score: g.score, lines: g.lines, level: g.level, left: [...g.board].filter(x => x === 8).length }; });
// a standing I dropped down the empty right-hand column, from row 2
const wellDrop = async (t, rows) => { await t.eval(r => { const g = __sf.game(); g.setRows(r); g.place(1, 1, 7, 2); }, rows); await t.key(' ', 50); await t.run(500); };

// a Mac shortcut, such as Cmd and a letter: the letter's own keyup never comes
const cmd = (t, code, key) => t.eval(([code, key]) => { const say = (type, code, key, metaKey) => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent(type, { code, key, metaKey, bubbles: true, cancelable: true })); say('keydown', 'MetaLeft', 'Meta', true); say('keydown', code, key, true); say('keyup', 'MetaLeft', 'Meta', false); }, [code, key]);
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
    'a T turned in under an overhang scores as a T-spin, dropped straight in as two rows': async t => {
      await go(t); await t.eval(() => { const g = __sf.game(); g.setRows(['.X........', 'X...XXXXXX', 'XX.XXXXXXX']); g.place(3, 1, 1, 4); }); await t.key('ArrowDown', 950); t.same(await t.eval(() => [__sf.game().r, __sf.game().y, __sf.game().score]), [1, 19, 15], 'the turn, the row and the score of a T brought down fifteen rows, a point each'); await t.key('ArrowUp', 50); await t.key(' ', 50); await t.run(500);
      t.same(await stand(t), { score: 15 + 1200, lines: 2, level: 1, left: 1 }, 'after turning it in'); await t.eval(() => { const g = __sf.game(); g.setRows(['X...XXXXXX', 'XX.XXXXXXX']); g.place(3, 2, 1, 4); }); await t.key(' ', 50); await t.run(500);
      // 300 for two rows, 50 for the second clear in a row, and 2 for each of the 15 rows dropped
      t.same(await stand(t), { score: 1215 + 380, lines: 4, level: 1, left: 0 }, 'after the same two rows with a T dropped straight in');
    },
    'at a higher level a row gives more, and the pieces fall faster': async t => {
      await go(t); const fall = async () => { await t.eval(() => { const g = __sf.game(); g.setRows([]); g.place(2, 0, 4, 2); }); await t.run(1100); return t.eval(() => __sf.game().y - 2); }; t.same(await fall(), 1, 'rows a piece falls in a second at level 1');
      await t.eval(() => { const g = __sf.game(); g.score = 0; g.lines = 89; g.level = 9; }); await wellDrop(t, ['XXXXXXXXX.']); t.same(await stand(t), { score: 900 + 32, lines: 90, level: 10, left: 0 }, 'after one row at level 9'); const n = await fall(); t.check(n >= 10, `at level 10 a piece falls ${n} rows in a second`);
    },
    'sand that falls in after a clear and links up counts double, with a bonus for the second colour': async t => {
      const sum = () => t.eval(() => [__sf.game().score, Math.round(__sf.game().grains)]); await go(t, true);
      await t.eval(() => { const g = __sf.game(); g.clearAll(); for (let y = g.GH - 40; y < g.GH; y++) for (let x = 0; x < 100; x++) if (x < 45 || x > 54) g.set(x, y, y < g.GH - 10 ? 2 : 1); Object.assign(g, { hasPiece: true, t: 1, r: 1, col: 1, x: 25, y: 40 }); }); await t.key(' ', 50); await t.run(100);
      t.same(await sum(), [832, 832], 'the score and the grains, 64 a block, once a bar joins up the red under the yellow'); await t.needs(() => __sf.game().clears === 2, 3000, 'the yellow never joined up after the red had gone'); const [s, n] = await sum(); t.check(n > 832 + 1500, `${n} grains are gone with both colours`); t.check(Math.abs(s - (832 + 2 * (n - 832) + 300)) <= 2, `${n - 832} yellow grains twice and 300 for a second colour on top of 832: the score is ${s}`);
      await t.needs(() => __sf.game().chain === 0 && !__sf.game().clearing, 3000, 'the sand is at rest and the chain never ended'); await t.eval(() => { const g = __sf.game(); for (let y = g.GH - 10; y < g.GH; y++) for (let x = 0; x < 80; x++) g.set(x, y, 1); Object.assign(g, { hasPiece: true, t: 2, r: 0, col: 1, x: 80, y: 40 }); }); await t.key(' ', 50); await t.run(300);
      const [s2, n2] = await sum(); t.check(n2 - n > 700 && Math.abs(s2 - s - (n2 - n)) <= 2, `a new link of ${n2 - n} grains after that gives ${s2 - s}`);
    },
    'Sand with five colours is remembered, and has a best of its own': async t => {
      const bests = async () => [await t.eval(() => document.querySelector('#segCol [aria-checked=true]').dataset.c), await t.text('#bestS')]; await t.press('#segCol [data-c="5"]'); await go(t, true); t.same(await t.eval(() => __sf.game().colours), 5, 'colours in the game');
      await t.eval(() => { const g = __sf.game(); g.score = 640; for (let y = 5; y < g.GH; y++) for (let x = 0; x < g.GW; x++) g.set(x, y, 1 + (Math.floor(x / 25) + Math.floor(y / 25)) % 4); g.hasPiece = false; }); await t.needs(() => !document.querySelector('#over').hidden, 5000, 'the sand is up to the top, but the game goes on');
      await t.load(true); t.same(await bests(), ['5', '640'], 'the colours chosen and the best of Sand when the game is opened again'); await t.press('#segCol [data-c="4"]'); t.same(await bests(), ['4', '0'], 'the same with four colours'); await t.press('#segCol [data-c="5"]'); t.same(await bests(), ['5', '640'], 'the same back at five');
    },
    'a best score is kept when you leave a game before it ends': async t => {
      const n = async () => +(await t.text('#bestC')).replace(/\D/g, ''), at = async s => { await go(t); await t.eval(s => { __sf.game().score = s; }, s); await t.run(200); };
      await at(5000); await t.key('p'); await t.press('#restartP'); await t.run(200); await t.key('p'); await t.press('#modesP'); t.same(await n(), 5000, 'the best on the menu after Restart at 5000 points'); await at(6000); await t.key('p'); await t.press('#modesP'); t.same(await n(), 6000, 'the best on the menu after Back to modes at 6000 points'); await at(7000); await t.load(true); t.same(await n(), 7000, 'the best on the menu after leaving the page at 7000 points');
    },
    'a better best saved in another tab is not lost when you leave a game': async t => {
      const kept = () => t.eval(() => localStorage.getItem('stackfall:best:classic')); await go(t); await t.eval(() => { __sf.game().score = 120; localStorage.setItem('stackfall:best:classic', '500'); }); await t.run(200);
      await t.key('p'); await t.press('#modesP'); t.same([await kept(), await t.text('#bestC')], ['500', '500'], 'the saved best and the menu after leaving at 120 points, with 500 saved in another tab');
    },
    'a Mac shortcut does not leave the piece sliding by itself': async t => {
      await go(t); await t.run(300); await cmd(t, 'ArrowLeft', 'ArrowLeft'); const x = () => t.eval(() => __sf.game().x), a = await x(); await t.run(500); t.same(await x(), a, 'the column of the piece half a second after Cmd and the left arrow');
    },
    'the pieces come in the order shown, and every seven are all seven kinds': async t => {
      // the first box of NEXT, as a number made of its picture: drawn alike for one kind, and only for that kind
      const box = async () => { await t.eval(() => { __clk.draw = true; return __clk.run(34); }); return t.eval(() => { const L = __sf.layout(), n = L.next; __clk.draw = false; let h = 7; for (const v of new Uint32Array(document.querySelector('canvas').getContext('2d').getImageData(n.x + 4, n.y + L.cell * 0.9, n.w - 8, n.slot).data.buffer)) h = Math.imul(h ^ v, 16777619); return h; }); };
      await go(t); const came = [], ahead = [], shown = [], kinds = l => [...l].sort((a, b) => a - b); for (let i = 0; i < 15; i++) { await t.eval(() => __sf.game().setRows([])); await t.run(600); came.push(await t.eval(() => __sf.game().t)); ahead.push(await t.eval(() => __sf.game().queue.slice(0, 5))); shown.push(await box()); await t.key(' ', 50); }
      t.same(ahead.slice(0, 10), came.slice(0, 10).map((_, i) => came.slice(i + 1, i + 6)), 'the five that were to come, piece by piece'); t.same([kinds(came.slice(0, 7)), kinds(came.slice(7, 14))], [[1, 2, 3, 4, 5, 6, 7], [1, 2, 3, 4, 5, 6, 7]], 'the first seven pieces and the next seven, sorted');
      const pics = shown.slice(0, 14), next = came.slice(1, 15); t.same([new Set(pics).size, new Set(pics.map((p, i) => p + ' ' + next[i])).size], [7, 7], 'pictures in the first box of NEXT, and pairs of a picture and the piece that came after it');
    },
    'an arrow held down carries a piece to the wall, and on the floor it can still be moved, but not for ever': async t => {
      const at = () => t.eval(() => __sf.game().x), pieces = () => t.eval(() => __sf.game().pieces), put = (x, y) => t.eval(([x, y]) => { const g = __sf.game(); g.setRows([]); g.place(3, 0, x, y); }, [x, y]); await go(t);
      await put(4, 4); await t.key('ArrowLeft', 50); t.same(await at(), 3, 'the column after one short press to the left'); await t.key('ArrowLeft', 900); t.same(await at(), 0, 'the column after holding it down'); await t.key('ArrowRight', 300); const x = await at(); t.check(x > 1 && x < 7, 'holding the right arrow a moment leads to column ' + x); await t.run(300); t.same(await at(), x, 'the column after letting go');
      // on the floor a piece is fixed after half a second, and a move starts that again, a limited number of times
      const n = await pieces(); await put(4, 20); await t.run(300); t.same(await pieces(), n, 'pieces so far, a moment after it touched the floor'); await t.run(400); t.same(await pieces(), n + 1, 'pieces so far, after leaving it there'); await put(4, 20); const nudge = i => t.key(i % 2 ? 'ArrowRight' : 'ArrowLeft', 50).then(() => t.run(230));
      for (let i = 0; i < 8; i++) await nudge(i); t.same(await pieces(), n + 1, 'pieces so far, after eight moves on the floor'); let more = 0; while (more < 40 && await pieces() === n + 1) await nudge(more++); t.check(more < 20, `a piece on the floor can be pushed about for ever (${8 + more} moves)`);
    },
    'a piece that clears nothing ends the combo, one row ends the back-to-back bonus, and the end card counts it all': async t => {
      const four = Array(4).fill('XXXXXXXXX.'), got = []; let was = 0; await go(t); for (const rows of [four, ['XXXXXXXXX.'], four, [], four]) { await wellDrop(t, rows); const s = (await stand(t)).score; got.push(s - was - 32); was = s; }
      t.same(got, [800, 100 + 50, 800 + 100, 0, 1200], 'four rows, one row, four rows, none, four rows, each without the 32 for the drop'); await topOut(t); t.same([await t.text('#oA'), await t.text('#oLevel'), (await t.text('#overSub')).match(/\d+/g).map(Number)], ['13', '2', [3, 0, 2]], 'on the end card: rows, level, and four at once, T-spins and the longest combo');
    },
    'in Sand the level goes up with the grains, and then they give more and the pieces fall faster': async t => {
      const fall = async () => { await t.eval(() => { const g = __sf.game(); g.clearAll(); Object.assign(g, { hasPiece: true, t: 2, r: 0, col: 2, x: 40, y: 10, fall: 0 }); }); await t.run(1000); return t.eval(() => __sf.game().y - 10); };
      const link = async () => { const was = await t.eval(() => __sf.game().score); await t.eval(() => { const g = __sf.game(); g.clearAll(); for (let y = g.GH - 10; y < g.GH; y++) for (let x = 0; x < 80; x++) g.set(x, y, 1); Object.assign(g, { hasPiece: true, t: 2, r: 0, col: 1, x: 80, y: 40 }); }); await t.key(' ', 50); await t.run(900); return t.eval(was => [__sf.game().score - was, __sf.game().level], was); };
      await go(t, true); const slow = await fall(); t.check(slow > 5, `a piece falls ${slow} grains in a second at level 1`); t.same(await link(), [768, 1], 'points for a link, and the level after it'); await t.eval(() => { __sf.game().grains = 11900; }); t.same(await link(), [768, 5], 'points for the link that brings the grains over 12,000, and the level after it');
      t.same(await link(), [1536, 5], 'points for the same link at level 5, and the level after it'); const fast = await fall(); t.check(fast > slow * 1.4, `a piece falls ${slow} grains in a second at level 1 and ${fast} at level 5`);
      await t.eval(() => { const g = __sf.game(); for (let y = 5; y < g.GH; y++) for (let x = 0; x < g.GW; x++) g.set(x, y, 1 + (Math.floor(x / 25) + Math.floor(y / 25)) % 4); g.hasPiece = false; }); await t.needs(() => !document.querySelector('#over').hidden, 5000, 'the sand is up to the top, but the game goes on'); t.same([await t.text('#oLevel'), (await t.text('#oA')).replace(/\D/g, ''), (await t.text('#oScore')).replace(/\D/g, '')], ['5', String(11900 + 2 * 768), String(2 * 768 + 1536)], 'on the end card: level, grains and score');
    },
  },
  breaks: [
    { name: 'a Mac shortcut leaves a key down', find: "if(e.key==='Meta'||/^(Meta|OS)/.test(e.code))", put: 'if(0)', test: 'a Mac shortcut does not leave the piece sliding by itself' },
    { name: 'a better best from another tab is lost', find: 'bestNow=Math.max(bestNow,readNum(bestKey));', put: '', test: 'a better best saved in another tab is not lost when you leave a game' },
    { name: 'Restart loses the best', find: 'if(!game)return;keepBest();', put: 'if(!game)return;', test: 'a best score is kept when you leave a game before it ends' },
    { name: 'Back to modes loses the best', find: 'function toModes(){\n  keepBest();', put: 'function toModes(){', test: 'a best score is kept when you leave a game before it ends' },
    { name: 'closing the page loses the best', find: "if(screen==='game'&&game&&game.score>0)finishScore()", put: "if(screen==='game'&&game&&game.score>0&&!document.hidden&&paused)finishScore()", test: 'a best score is kept when you leave a game before it ends' },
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
    { name: 'a T-spin counts as plain rows', find: 'if(g.t!==3||!g.lastRot)return 0;', put: 'return 0;', test: 'a T turned in under an overhang scores as a T-spin, dropped straight in as two rows' },
    { name: 'bringing a piece down gives nothing', find: 'if(soft)g.score+=1;', put: '', test: 'a T turned in under an overhang scores as a T-spin, dropped straight in as two rows' },
    { name: 'a piece on the floor is fixed at once', find: 'LOCK_MS=500', put: 'LOCK_MS=50', test: 'a T turned in under an overhang scores as a T-spin, dropped straight in as two rows' },
    { name: 'rows give the same at every level', find: 'let pts=Math.floor(base*L);', put: 'let pts=Math.floor(base);', test: 'at a higher level a row gives more, and the pieces fall faster' },
    { name: 'the pieces never fall faster', find: 'function gravityMs(L){', put: 'function gravityMs(L){L=1;', test: 'at a higher level a row gives more, and the pieces fall faster' },
    { name: 'a chain gives no more', find: 'Math.round(norm*g.chain*', put: 'Math.round(norm*', test: 'sand that falls in after a clear and links up counts double, with a bonus for the second colour' },
    { name: 'no bonus for a second colour', find: 'bonus=300*(k-1)*g.level', put: 'bonus=0', test: 'sand that falls in after a clear and links up counts double, with a bonus for the second colour' },
    { name: 'a chain never ends', find: "g.chain=0;g.mask=0;ev('chainEnd')", put: "ev('chainEnd')", test: 'sand that falls in after a clear and links up counts double, with a bonus for the second colour' },
    { name: 'Sand always has four colours', find: 'Sand({onEvent,B,colours:sandCols})', put: 'Sand({onEvent,B,colours:4})', test: 'Sand with five colours is remembered, and has a best of its own' },
    { name: 'the number of colours is forgotten', find: "store.set('stackfall:sandColours',sandCols);", put: '', test: 'Sand with five colours is remembered, and has a best of its own' },
    { name: 'NEXT shows the one after the next', find: 'const t=g.queue[i];drawMini(t,', put: 'const t=g.queue[i+1]||1;drawMini(t,', test: 'the pieces come in the order shown, and every seven are all seven kinds' },
    { name: 'the pieces are drawn by lot', find: 'for(let i=0;i<7;i++)out.push(b[i])', put: 'for(let i=0;i<7;i++)out.push(1+Math.floor(rnd()*7))', test: 'the pieces come in the order shown, and every seven are all seven kinds' },
    { name: 'an arrow held down moves a piece once', find: 'if(input.das<DAS)return;', put: 'return;', test: 'an arrow held down carries a piece to the wall, and on the floor it can still be moved, but not for ever' },
    { name: 'a piece on the floor can be pushed about for ever', find: 'MAX_RESETS=15', put: 'MAX_RESETS=1e9', test: 'an arrow held down carries a piece to the wall, and on the floor it can still be moved, but not for ever' },
    { name: 'moving a piece on the floor gives no more time', find: 'MAX_RESETS=15', put: 'MAX_RESETS=0', test: 'an arrow held down carries a piece to the wall, and on the floor it can still be moved, but not for ever' },
    { name: 'a combo never ends', find: 'g.combo++}else g.combo=-1;', put: 'g.combo++}', test: 'a piece that clears nothing ends the combo, one row ends the back-to-back bonus, and the end card counts it all' },
    { name: 'back to back never ends', find: 'g.b2b=hard;', put: 'g.b2b=g.b2b||hard;', test: 'a piece that clears nothing ends the combo, one row ends the back-to-back bonus, and the end card counts it all' },
    { name: 'Sand stays at level 1', find: 'GRAINS_PER_LEVEL=3000', put: 'GRAINS_PER_LEVEL=3e9', test: 'in Sand the level goes up with the grains, and then they give more and the pieces fall faster' },
    { name: 'sand gives the same at every level', find: '*(1+0.25*(g.level-1)))', put: ')', test: 'in Sand the level goes up with the grains, and then they give more and the pieces fall faster' },
    { name: 'sand never falls faster', find: 'function sandSpeed(L){', put: 'function sandSpeed(L){L=1;', test: 'in Sand the level goes up with the grains, and then they give more and the pieces fall faster' },
    { name: 'five colours write the best of four', find: "bestKey=BEST_KEY['sand'+sandCols]", put: 'bestKey=BEST_KEY.sand4', test: 'Sand with five colours is remembered, and has a best of its own' },
  ],
};
