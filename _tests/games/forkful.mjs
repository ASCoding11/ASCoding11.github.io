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
    { name: 'a wrong move stays on the board', find: 'G.busy = false; undoSlide(m, keep);', put: 'G.busy = false; G.ply++; G.pos = C.make(keep, m);' },
    { name: 'the slips of a puzzle in progress are not kept', find: 'function save() {', put: 'function save() { return;' },
  ],
};
