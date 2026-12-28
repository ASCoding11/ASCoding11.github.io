// Forkful: a chess puzzle a day, and practice
import { night, ownBreaks, late, midnight, NEXT } from './_daily.mjs';
const tap = async (t, sq) => { const p = await t.eval(s => __fk.sqCenter(__fk.C.sqOf(s)), sq); await t.tapAt(p.x, p.y); await t.run(60); };
const move = async (t, uci) => { await tap(t, uci.slice(0, 2)); await tap(t, uci.slice(2, 4)); if (uci[4]) await t.press(`[data-promo=${uci[4]}]`); };
const ready = t => t.needs(() => !__fk.G.busy, 8000, 'the reply to the move never came');
const best = t => t.eval(() => __fk.G.pz.moves[__fk.G.ply]);
// a legal move that is not the answer and not a mate
const poor = t => t.eval(() => { const { G, C } = __fk; return C.uci(C.legal(G.pos).find(m => !m.promo && C.uci(m) !== G.pz.moves[G.ply] && C.status(C.make(G.pos, m)) !== 'mate')); });
const solve = async t => { for (let i = 0; i < 6 && !(await t.eval(() => __fk.G.done)); i++) { await move(t, await best(t)); await t.run(300); await ready(t); } t.need(await t.eval(() => __fk.G.done && __fk.G.win), 'the right moves did not solve the puzzle'); };
const open = async (t, id) => { await t.eval(id => __fk.load(id), id); await t.run(100); await ready(t); };
const yesterday = async t => { await t.eval(() => { localStorage['daily:forkful'] = JSON.stringify({ v: 1, days: { 20261219: { done: true, win: true, score: 1, tries: 2 } }, played: 3, wins: 3, streak: 3, maxStreak: 3, last: '20261219', dist: { 1: 3 } }); }); await t.load(true); await t.run(100); await ready(t); };
const day = t => t.eval(() => { const o = JSON.parse(localStorage['daily:forkful']), d = o.days[20261220]; return [o.played, o.wins, o.streak, d.win, d.score, d.tries]; });
const rating = t => t.eval(() => __fk.prac.r);
// the squares with a hint on them, and what the board shows: every piece by the square it is drawn on
const hinted = t => t.eval(() => [...document.querySelectorAll('#squares .hint')].map(e => __fk.C.sqName(+e.dataset.sq)).sort());
const shown = t => t.eval(() => { const b = Array(64).fill('.'), sq = [...document.querySelectorAll('#squares .sq')].map(e => +e.dataset.sq); for (const e of document.querySelectorAll('#pieces .pc:not(.gone)')) { const m = e.style.transform.match(/^translate\((\d+)%, (\d+)%\)$/); if (!m) return 'a piece hangs between the squares'; b[sq[m[2] / 100 * 8 + m[1] / 100]] = e.dataset.p; } return b.join(''); });
const stands = t => t.eval(() => __fk.G.pos.b.map(p => p || '.').join(''));
const drag = async (t, a, b) => { const [p, q] = await t.eval(l => l.map(n => { const r = document.querySelector(`#squares [data-sq="${__fk.C.sqOf(n)}"]`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), [a, b]); await t.drag(...p, ...q, 200); await t.run(50); };
const shared = async t => { await t.eval(() => { window.__copied = ''; navigator.clipboard.writeText = async s => { window.__copied = s; }; }); await t.press('#shareBtn'); return t.eval(() => window.__copied); };
const practice = async t => { await t.press('.mode .seg button:nth-child(2)'); await t.run(100); await ready(t); };

export default {
  still: true, flags: { 'forkful:seen': '1' },
  ready: () => window.__fk && __fk.G.pz,
  playing: () => !__fk.G.busy && !__fk.G.done && !document.querySelector('.modal'),
  now: () => [__fk.G.mode, __fk.G.pz.id, __fk.G.ply, __fk.G.mist, __fk.G.hints],
  play: async t => { await move(t, await poor(t)); await t.run(200); await ready(t); t.same(await t.eval(() => [__fk.G.mist, __fk.G.ply]), [1, 1], 'slips and moves after a wrong move, which is taken back'); await t.press('#hintBtn'); await t.run(100); },
  more: async t => { await t.press('#hintBtn'); await t.run(100); },
  restart: async t => { await solve(t); await t.run(400); await t.fits('the result'); await t.press('#pracBtn'); await t.run(100); await ready(t); },
  fresh: () => __fk.G.mode === 'free' && __fk.G.ply === 1 && !__fk.G.mist && !__fk.G.hints,
  toSave: async t => { await move(t, await poor(t)); await t.run(200); await ready(t); }, saves: ['forkful:day', 'daily:forkful', 'forkful:prac'], saved: () => [__fk.G.mode, __fk.G.pz.id, __fk.G.ply, __fk.G.mist, localStorage['daily:forkful']],

  rules: {
    ...night('forkful', { at: () => [__fk.G.day, !!__fk.G.done], did: () => [__fk.G.ply, __fk.G.mist, __fk.G.hints], part: async t => { await ready(t); await t.press('#hintBtn'); await t.run(100); }, win: solve }),
    'a daily that came up by itself at midnight is timed from when the player is back': { spec: late('forkful'), test: async t => {
      await midnight(t); await t.run(600000); t.same(await t.eval(() => __fk.G.day), NEXT, 'the puzzle after midnight'); await ready(t); await solve(t);
      const s = await t.eval(d => JSON.parse(localStorage['daily:forkful']).days[d].time, NEXT); t.check(s !== null && s >= 0 && s < 60, `solved in seconds, ten minutes after midnight, it says ${s} seconds`);
    } },
    'the daily solved without a slip counts once, with its streak': async t => {
      await yesterday(t); await solve(t); t.same([await t.text('#resH'), await t.text('#resLine b')], ['Spotless!', 'Spotless'], 'the result'); t.same(await day(t), [4, 4, 4, true, 0, 1], 'the record after a win with no slips'); await t.load(true); await t.run(300); t.same(await t.text('#resH'), 'Spotless!', 'the result after opening the game again'); t.same(await day(t), [4, 4, 4, true, 0, 1], 'the record after opening the game again');
    },
    'showing the solution is not a win, and ends the streak': async t => { await yesterday(t); await t.press('#giveBtn'); await t.needs(() => __fk.G.done, 15000, 'the solution did not play to its end'); t.same(await t.text('#resH'), 'Solution shown', 'the result'); t.same(await day(t), [4, 3, 0, false, null, null], 'the record after the solution was shown'); },
    'practice: a clean win gains rating, a slip loses it': async t => {
      const r = await t.eval(() => __fk.POOL.find(p => p.id === '7J58Y').rating), up = Math.round(40 * (1 - 1 / (1 + 10 ** ((r - 1000) / 400)))); await open(t, '7J58Y'); await solve(t); t.same(await rating(t), 1000 + up, `the rating after a clean win at ${r}`);
      await t.press('#retryBtn'); await t.run(100); await ready(t); await solve(t); t.same(await rating(t), 1000 + up, 'the rating after the same puzzle again'); const down = Math.round(40 / (1 + 10 ** ((r - 1000 - up) / 400)));
      await open(t, '7J58Y'); await move(t, await poor(t)); await t.run(200); await ready(t); t.check((await t.text('#msg')).includes('Not this one'), 'nothing is said about a wrong move'); await solve(t); t.same([await t.text('#resH'), await t.text('#resLine b'), await rating(t)], ['Solved', '1 slip', 1000 + up - down], 'after a win with one slip'); await t.load(true); t.same(await rating(t), 1000 + up - down, 'the rating after opening the game again');
    },
    'any mate will do, and a pawn becomes the piece you pick': async t => {
      await open(t, '1vCJG'); await move(t, 'e1c1'); await t.run(300); t.same([await best(t), await t.eval(() => __fk.G.win)], [null, true], 'a mate that is not the listed move'); await open(t, '5KNj0'); await move(t, 'f7f8n'); await t.run(300); t.same(await t.eval(() => [__fk.G.win, __fk.G.pos.b[__fk.C.sqOf('f8')].toLowerCase()]), [true, 'n'], 'a pawn made into a knight, with mate');
    },
    'a hint marks the piece, then its square; hints and wrong moves are slips, and what you share shows them': { spec: { date: '2026-12-22T15:00:00-05:00' }, test: async t => {
      await ready(t); const n = await t.eval(() => __fk.G.pz.moves.length / 2); t.need(n >= 3, `the puzzle of this day has ${n} moves to find, and this rule needs three`); const m = await best(t); t.same(await hinted(t), [], 'the marked squares before a hint'); await t.press('#hintBtn'); t.same(await hinted(t), [m.slice(0, 2)], 'the marked squares after a hint'); await t.press('#hintBtn'); t.same(await hinted(t), [m.slice(0, 2), m.slice(2, 4)].sort(), 'the marked squares after another'); t.check(await t.eval(() => document.querySelector('#hintBtn').disabled), 'there is a third hint for one move');
      await move(t, m); await t.run(300); await ready(t); t.same([await hinted(t), await t.eval(() => __fk.G.ply)], [[], 3], 'the marked squares once it is played, and the moves on the board'); await move(t, await poor(t)); await t.run(200); await ready(t); await solve(t); const signs = '💡🟨' + '🟩'.repeat(n - 2), lines = async () => (await shared(t)).split('\n');
      t.same(await t.eval(() => { const d = JSON.parse(localStorage['daily:forkful']).days[__fk.G.day]; return [d.win, d.score, d.tries]; }), [true, 3, 4], 'the record (won, slips, tries) after two hints and a wrong move'); const said = await lines(); t.check(said.includes(signs), `a move with a hint, one with a slip and the rest clean, and it shares “${said.join(' / ')}”`); t.check(/ 3\b/.test(said[0]), 'three slips, and it shares “' + said[0] + '”'); await t.load(true); await t.run(300); t.same(await lines(), said, 'what is shared after opening the game again');
    } },
    'a hint stays on the board after a wrong move, until the right one is played': { spec: { date: '2026-12-22T15:00:00-05:00' }, test: async t => {
      await ready(t); const m = await best(t), from = [m.slice(0, 2)], both = [m.slice(0, 2), m.slice(2, 4)].sort(), wrong = async () => { await move(t, await poor(t)); await t.run(200); await ready(t); return hinted(t); };
      await t.press('#hintBtn'); t.same(await wrong(), from, 'the marked squares after a hint and a wrong move'); await t.press('#hintBtn'); t.same(await hinted(t), both, 'the marked squares after another hint'); t.same(await wrong(), both, 'the marked squares after another wrong move'); t.same(await t.eval(() => [__fk.G.hints, __fk.G.mist]), [2, 2], 'hints and wrong moves');
      await move(t, m); await t.run(300); await ready(t); t.same([await hinted(t), await t.eval(() => __fk.G.ply)], [[], 3], 'the marked squares once the right move is played, and the moves on the board');
    } },
    'pieces can be dragged, your own side is at the bottom, and what is not a move costs nothing': async t => {
      const bottom = () => t.eval(() => [...document.querySelectorAll('#squares .sq')].slice(56).map(e => __fk.C.sqName(+e.dataset.sq)).join(' ')), at = () => t.eval(() => [__fk.G.ply, __fk.G.mist, __fk.G.done]), fits = async when => t.same(await shown(t), await stands(t), 'the pieces on the board ' + when);
      await open(t, '50CBp'); t.same(await bottom(), 'h8 g8 f8 e8 d8 c8 b8 a8', 'the squares nearest to us when we are black'); await fits('at first'); const was = await stands(t); await drag(t, 'f5', 'c2'); await fits('after a pawn is dropped where it can’t go'); await drag(t, 'g3', 'g2'); t.same([await stands(t), await at()], [was, [1, 0, false]], 'the position, moves, slips and end after a move that isn’t one, and one with their king');
      await drag(t, 'f5', 'f4'); await t.run(300); await ready(t); t.same(await at(), [3, 0, false], 'moves, slips and end after the right move is dragged, and their answer'); await fits('after a move and the answer'); await drag(t, 'f4', 'e3'); await t.run(300); t.same(await at(), [4, 0, true], 'moves, slips and end after the last move is dragged');
      await open(t, '5KNj0'); t.same(await bottom(), 'a1 b1 c1 d1 e1 f1 g1 h1', 'the squares nearest to us when we are white'); const before = await stands(t); await drag(t, 'f7', 'f8'); t.check(await t.seen('#promo'), 'a pawn gets to the end, and nobody asks what it becomes'); await t.key('Escape'); t.check(!await t.seen('#promo'), 'Escape does not shut the question'); await t.run(300); t.same([await stands(t), await at()], [before, [1, 0, false]], 'the position, moves, slips and end after Escape'); await fits('after Escape'); await drag(t, 'f7', 'f8'); await t.press('[data-promo=n]'); await t.run(300); t.same(await at(), [2, 0, true], 'moves, slips and end once it is played after all');
    },
    'practice picks a new puzzle near your rating, and one you leave waits for you with its slips': async t => {
      // (played already: every puzzle near this rating but six)
      const left = await t.eval(() => { const near = __fk.POOL.filter(p => Math.abs(p.rating - 1025) <= 60).map(p => p.id), six = near.splice(40, 6); localStorage['forkful:prac'] = JSON.stringify({ r: 1000, n: 5, solved: 3, streak: 2, best: 2, peak: 1000, recent: near, cur: null }); return six; }), on = () => t.eval(() => [__fk.G.mode, __fk.G.pz.id, __fk.G.mist]), daily = () => t.eval(() => localStorage['daily:forkful'] || 'nothing');
      await t.load(true); await t.run(100); const none = await daily(); await practice(t); const [, id] = await on(); t.check(left.includes(id), `six puzzles near a rating of 1000 are new, and it gives ${id}, at ${await t.eval(() => __fk.G.pz.rating)}`); await move(t, await poor(t)); await t.run(200); await ready(t); t.same(await on(), ['free', id, 1], 'the mode, the puzzle and the slips after a wrong move');
      await t.press('.mode .seg button:nth-child(1)'); await t.run(100); await ready(t); t.same([(await on())[0], (await on())[1] !== id], ['daily', true], 'the mode, and whether it is another puzzle, back at the daily one'); await practice(t); t.same(await on(), ['free', id, 1], 'the mode, the puzzle and the slips back in practice'); await t.load(true); await t.run(100); await ready(t); await practice(t); t.same(await on(), ['free', id, 1], 'the mode, the puzzle and the slips after opening the game again');
      await t.press('#giveBtn'); await t.needs(() => __fk.G.done, 15000, 'the solution did not play to its end'); const p = await t.eval(() => { const { r, n, solved, streak, best } = __fk.prac; return { r, more: [n, solved, streak, best] }; }); t.check(p.r < 1000, `the solution was shown, and the rating went from 1000 to ${p.r}`); t.same(p.more, [6, 3, 0, 2], 'puzzles, solved, streak and best streak after the solution was shown'); t.same(await daily(), none, 'the record of the daily puzzle after one in practice');
      await t.press('#nextBtn'); await t.run(100); await ready(t); const n = await t.eval(() => ({ id: __fk.G.pz.id, off: Math.abs(__fk.G.pz.rating - __fk.prac.r - 25), had: __fk.prac.recent.includes(__fk.G.pz.id), slips: __fk.G.mist })); t.check(!n.had && n.id !== id, `the next puzzle, ${n.id}, is one we had`); t.check(n.off <= 60, `the next puzzle is ${n.off} away from our rating`); t.same(n.slips, 0, 'the slips in the next puzzle');
    },
    'every weekday has its own puzzles, easy on Monday and hard on Sunday, and none comes twice in years': async t => {
      const w = await t.eval(() => { const { F, G, dailyFor } = __fk, K = window.Kit, first = '20261102', weeks = Math.min(...F.daily.map(l => l.split('\n').length)) - 1, days = Array.from({ length: weeks * 7 }, (_, i) => dailyFor(K.addDays(first, i))), of = d => days.filter((p, i) => i % 7 === d).map(p => p.rating); return { weeks, days: days.length, ids: new Set(days.map(p => p.id)).size, hard: [0, 1, 2, 3, 4, 5, 6].map(d => Math.round(of(d).reduce((a, r) => a + r, 0) / weeks)), again: days.every((p, i) => dailyFor(K.addDays(first, i)).id === p.id), now: [G.pz.id, dailyFor('20261220').id] }; });
      t.check(w.weeks > 100, `there are puzzles for ${w.weeks} weeks`); t.same(w.ids, w.days, `different puzzles in the ${w.days} days from 2 November 2026`); t.check(w.hard.every((r, i) => !i || r > w.hard[i - 1] + 50), 'the ratings from Monday to Sunday: ' + w.hard.join(', ')); t.check(w.again, 'the same day has another puzzle the second time it is asked for'); t.same(w.now[0], w.now[1], 'the puzzle on the board, Sunday 20 December 2026'); t.check((await t.text('#tag')).includes('Sunday'), 'it is Sunday, and it says “' + await t.text('#tag') + '”');
    },
    'the moves are the moves of chess': async t => {
      const got = await t.eval(l => l.map(([fen, d]) => __fk.C.perft(__fk.C.parseFen(fen), d)), [['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 3], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 2], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 3], ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 2]]);
      t.same(got, [8902, 2039, 2812, 1486], 'the published move counts of four test positions (castling, en passant, pins and promotion)');
    },
  },
  breaks: [
    ...ownBreaks('K.Daily.due(G.day, G.done, ', 'G.ply > 1 || G.mist || G.hints', 'K.Daily.put(SLUG, '),
    { name: 'the streak starts again every day', file: '../wordplay/kit.js', find: 'o.streak > 0) o.streak++;', put: 'o.streak > 0) o.streak = 1;', test: 'the daily solved without a slip counts once, with its streak' },
    { name: 'the time counts from midnight', find: 'openDaily(true);', put: 'openDaily();', test: 'a daily that came up by itself at midnight is timed from when the player is back' },
    { name: 'a puzzle that came up by itself has no time', find: 'asleep = itself === true;', put: 'asleep = false; if (itself) return setup(p);', test: 'a daily that came up by itself at midnight is timed from when the player is back' },
    { name: 'a solution shown counts as solved', find: 'G.busy = false; finish(false); return;', put: 'G.busy = false; finish(true); return;', test: 'showing the solution is not a win, and ends the streak' },
    { name: 'a slip does not lose rating', find: 'const s = win && G.clean ? 1 : 0', put: 'const s = win ? 1 : 0', test: 'practice: a clean win gains rating, a slip loses it' },
    { name: 'another mate is refused', find: 'if (C.uci(m) === want || mates) {', put: 'if (C.uci(m) === want) {', test: 'any mate will do, and a pawn becomes the piece you pick' },
    { name: 'a pawn always becomes a queen', find: 'm = ms.find(x => x.promo === letter);', put: "m = ms.find(x => x.promo.toLowerCase() === 'q');", test: 'any mate will do, and a pawn becomes the piece you pick' },
    { name: 'a hint is free', find: 'G.hintLvl++; G.hints++; G.clean = false;', put: 'G.hintLvl++;', test: 'a hint marks the piece, then its square; hints and wrong moves are slips, and what you share shows them' },
    { name: 'the second hint says no more than the first', find: 'G.hintSq = [m.from, m.to];', put: 'G.hintSq = [m.from];', test: 'a hint marks the piece, then its square; hints and wrong moves are slips, and what you share shows them' },
    { name: 'a hint is shared as a clean move', find: "x === 'h' ? '💡'", put: "x === 'h' ? '🟩'", test: 'a hint marks the piece, then its square; hints and wrong moves are slips, and what you share shows them' },
    { name: 'a wrong move takes the hint away', find: '  clearSel();\n  const want = G.pz.moves[G.ply]', put: '  clearSel(); G.hintSq = [];\n  const want = G.pz.moves[G.ply]', test: 'a hint stays on the board after a wrong move, until the right one is played' },
    { name: 'the hint stays when the move is played', find: "G.hintLvl = 0; G.hintSq = [];\n", put: 'G.hintLvl = 0;\n', test: 'a hint stays on the board after a wrong move, until the right one is played' },
    { name: 'black plays from the top', find: "G.flip = G.solver === 'b';", put: 'G.flip = false;', test: 'pieces can be dragged, your own side is at the bottom, and what is not a move costs nothing' },
    { name: 'a piece stays where you drop it', find: 'else if (d.el) { d.el.style.transform = xy(d.from); }', put: '', test: 'pieces can be dragged, your own side is at the bottom, and what is not a move costs nothing' },
    { name: 'a dragged piece never moves', find: 'attempt(d.from, sq);', put: '', test: 'pieces can be dragged, your own side is at the bottom, and what is not a move costs nothing' },
    { name: 'Escape makes the pawn a queen', find: "if (e.key === 'Escape' && $('promo')) { closePromo(); render(); }", put: "if (e.key === 'Escape' && $('promo')) $('promo').querySelector('button').click();", test: 'pieces can be dragged, your own side is at the bottom, and what is not a move costs nothing' },
    { name: 'practice gives puzzles you had', find: ' && !recent.has(p.id)', put: '', test: 'practice picks a new puzzle near your rating, and one you leave waits for you with its slips' },
    { name: 'a puzzle you leave is gone', find: 'if (prac.cur && BY_ID[prac.cur.id] != null) startPuzzle(', put: 'if (false) startPuzzle(', test: 'practice picks a new puzzle near your rating, and one you leave waits for you with its slips' },
    { name: 'practice counts as the daily puzzle', find: "function openPractice() {\n  G.mode = 'free';", put: "function openPractice() {\n  G.mode = 'daily';", test: 'practice picks a new puzzle near your rating, and one you leave waits for you with its slips' },
    { name: 'the week starts on Sunday', find: 'return (d.getDay() + 6) % 7; }', put: 'return d.getDay(); }', test: 'every weekday has its own puzzles, easy on Monday and hard on Sunday, and none comes twice in years' },
    { name: 'a puzzle comes back after some weeks', find: 'order[wk - cyc * L]', put: 'order[wk % 50]', test: 'every weekday has its own puzzles, easy on Monday and hard on Sunday, and none comes twice in years' },
    { name: 'a wrong move stays on the board', find: 'G.busy = false; undoSlide(m, keep);', put: 'G.busy = false; G.ply++; G.pos = C.make(keep, m);' },
    { name: 'the slips of a puzzle in progress are not kept', find: 'function save() {', put: 'function save() { return;' },
  ],
};
