// Sudoku (its folder and saves are still called ninefold)
import { night, BEGUN, FRESH, TAB, LONG, MISSED, WEST } from './_daily.mjs';
const fill = async (t, i, d) => { await t.press(`#board [data-i="${i}"]`); if (t.touch) await t.press(`#pad button:nth-child(${d})`); else await t.key(String(d)); };
const empty = (t, n = 1) => t.eval(n => __nf.st.v.flatMap((v, i) => (v ? [] : [[i, __nf.st.sol[i]]])).slice(0, n), n);
const right = async (t, n) => { for (const [i, d] of await empty(t, n)) await fill(t, i, d); };
// everything but one number, then that one as a player would
const solve = async t => { await t.eval(() => __nf.fillAll(1)); await right(t, 1); };
const day = t => t.eval(() => { const o = JSON.parse(localStorage['daily:ninefold']); return { played: o.played, wins: o.wins, streak: o.streak, max: o.maxStreak, levels: Object.keys((o.days['20261220'] || {}).lv || {}) }; });

const UNLIMITED = 'an unlimited puzzle waits for you, the next is another one, and none counts for the day', TIMES = 'the best time is the fastest without a hint, and the average is of every puzzle', AGAIN = 'each level comes back as you left it: notes, clock, mistakes, hints and Undo', QUIET = 'with Show mistakes off a wrong number is not given away, until a hint takes it out';
const ready = async t => { await t.needs(() => document.querySelector('#busy').hidden && !__nf.paused, 6000, 'the puzzle was not made'); await t.run(100); }, mode = async (t, n) => { await t.press(`#modeRow .seg button:nth-of-type(${n})`); await ready(t); }, level = async (t, n) => { await t.press(`#lvRow .seg button:nth-of-type(${n})`); await ready(t); };
const board = t => t.eval(() => [...document.querySelectorAll('#board [data-i]')].map(e => { const n = [...e.querySelectorAll('.n span')].map(x => x.textContent).join(''); return n ? `(${n})` : e.textContent || '.'; }).join('')), secs = s => { const m = /(?:(\d+):)?(\d+):(\d\d)/.exec(s || ''); return m ? (+m[1] || 0) * 3600 + m[2] * 60 + +m[3] : null; };

export default {
  still: true, flags: { 'ninefold:seen': '1', 'ninefold:renamed': '1' },
  ready: () => window.__nf && __nf.st,
  playing: () => __nf.st && !__nf.st.done && !__nf.paused && document.querySelector('#busy').hidden,
  now: () => [__nf.st.v.join(''), document.querySelector('#timer').textContent],
  play: async t => { await right(t, 3); await t.run(2200); },
  pause: t => (t.touch ? t.press('#clock') : t.key('p')), paused: () => __nf.paused && !document.querySelector('#pauseCover').hidden, resume: t => t.press('#pauseCover button'),
  more: t => right(t, 2),
  restart: async t => { await solve(t); await t.needs(() => !document.querySelector('#endBox').hidden, 1000, 'the last right number did not finish the puzzle'); await t.run(800); await t.fits('solved'); await t.press('#endBox .row button:nth-child(2)'); },
  fresh: () => __nf.st.lv === 'medium' && !__nf.st.u.length && __nf.st.v.every((v, i) => !v || __nf.st.given[i]),
  toSave: t => right(t, 2), saves: ['ninefold:day:easy', 'ninefold:day:medium', 'ninefold:levels', 'daily:ninefold'],
  saved: () => [__nf.st.lv, __nf.st.v.join(''), document.querySelector('#board').textContent.replace(/\s/g, ''), localStorage['daily:ninefold'], localStorage['ninefold:levels']],

  rules: {
    ...night('ninefold', { flags: { 'ninefold:renamed': '1' }, key: 'ninefold:day:easy', at: () => [__nf.st.day, !!__nf.st.done], did: () => [...__nf.st.v], part: t => right(t, 3), win: solve }),
    'the Ranked switch is in the statistics, and stays there': async t => {
      const mode = () => t.eval(() => localStorage['ranked:v1'] || '{}'); await t.press('#statsBtn'); await t.press('.modal #brlb-ranked button:nth-child(2)'); t.same(await mode(), '{"ninefold":0}', 'the choice after pressing Unranked in the statistics'); await t.press('.modal .x');
      t.check(!await t.seen('#brlb-open'), 'the Leaderboard row stayed on the screen after the statistics closed'); await t.press('#statsBtn'); await t.press('.modal #brlb-ranked button:nth-child(1)'); t.same(await mode(), '{}', 'the choice after pressing Ranked the second time the statistics are open');
    },
    'the last right number wins, and the day counts once': async t => {
      await t.eval(() => { localStorage['daily:ninefold'] = JSON.stringify({ v: 1, days: { 20261219: { done: true, win: true, score: 1, lv: { easy: 300 } } }, played: 4, wins: 4, streak: 4, maxStreak: 6, last: '20261219', dist: { 1: 4 } }); }); await t.load(true); await t.run(3000);
      await solve(t); t.check(/^Solved in 0:0[3-9]!$/.test(await t.text('#endBox h2')), 'the finish card says ' + await t.text('#endBox h2')); t.same(await day(t), { played: 5, wins: 5, streak: 5, max: 6, levels: ['easy'] }, 'the record after one puzzle');
      t.check((await t.text('#endBox .facts')).includes('Streak: 5 days'), 'the finish card does not say the streak is 5 days'); await t.press('#endBox .row button:nth-child(2)'); await t.needs(() => __nf.st.lv === 'medium' && !__nf.st.done, 3000, 'Play Medium did nothing'); await solve(t); t.same(await day(t), { played: 5, wins: 5, streak: 5, max: 6, levels: ['easy', 'medium'] }, 'the record after two puzzles on one day');
      await t.load(true); t.check(await t.eval(() => __nf.st.done) && await t.seen('#endBox'), 'the solved puzzle was gone after opening the game again'); t.same((await day(t)).wins, 5, 'wins after opening the game again');
    },
    'a wrong number is red, counts as a mistake and does not win': async t => {
      await t.eval(() => __nf.fillAll(1)); const [[i, d]] = await empty(t); await fill(t, i, d % 9 + 1); t.same(await t.eval(i => [document.querySelector(`#board [data-i="${i}"]`).classList.contains('bad'), __nf.st.miss, __nf.st.done], i), [true, 1, false], 'red, mistakes and solved'); t.same(await t.text('#toast'), 'Nearly! Fix the red numbers', 'what it says');
      await t.press('#undoBtn'); t.same(await t.eval(i => __nf.st.v[i], i), 0, 'the cell after Undo'); await fill(t, i, d); t.check(await t.eval(() => __nf.st.done), 'the right number did not win'); t.check((await t.text('#endBox .facts')).includes('1 mistake'), 'the finish card forgot the mistake');
    },
    'a hint fills in a right number, says why, and gives no best time': async t => {
      const n = (await empty(t, 81)).length; await t.press('#hintBtn'); const s = await t.eval(() => { const s = __nf.st, i = s.hi.indexOf(true); return [s.hints, i >= 0 && s.v[i] === s.sol[i], s.v.filter(v => !v).length]; }); t.same(s, [1, true, n - 1], 'hints used, the number is right, and cells left'); t.check((await t.text('#hintBox p')).length > 20, 'the hint does not say why');
      await t.press('#hintBox button'); await solve(t); t.same(await t.eval(() => { const l = JSON.parse(localStorage['ninefold:levels']).easy; return [l.n, l.best]; }), [1, 0], 'puzzles solved, and the best time, after one with a hint');
    },
    'notes go away when their number is placed beside them': async t => {
      const [a, b, d] = await t.eval(() => { const s = __nf.st; for (let i = 0; i < 81; i++) if (!s.v[i]) for (const p of __nf.SU.PEERS[i]) if (!s.v[p]) return [i, p, s.sol[i]]; }); await t.press('#notesBtn'); await fill(t, b, d); if (t.touch) await t.press(`#pad button:nth-child(${d % 9 + 1})`); else await t.key(String(d % 9 + 1)); await t.press('#notesBtn');
      const seen = () => t.eval(b => document.querySelector(`#board [data-i="${b}"]`).textContent, b), both = [d, d % 9 + 1].sort().join(''); t.same(await seen(), both, 'the notes in the cell'); await fill(t, a, d); t.same(await seen(), String(d % 9 + 1), 'the notes after placing one of them beside it'); await t.press('#undoBtn'); t.same(await seen(), both, 'the notes after Undo');
    },
    'a cell with a lit note can still be picked': async t => {
      const [b, d] = await t.eval(() => { const s = __nf.st, i = s.v.indexOf(0); return [i, s.sol[i]]; }), cell = `#board [data-i="${b}"]`; await t.press('#notesBtn'); await fill(t, b, d); t.need(await t.seen(cell + ' .hl'), 'the note just made is not lit up'); await t.press(cell);
      t.check(await t.eval(c => document.querySelector(c).classList.contains('sel'), cell), 'tapping a cell whose note is lit up does not pick it: the next number goes nowhere');
    },
    'the three puzzles of a day are the same for everyone, with one answer each': async t => {
      const r = await t.eval(() => ['easy', 'medium', 'hard'].map(l => { const p = __nf.dailyPuzzle('20261224', l), g = __nf.SU.fromStr(p), clues = g.filter(x => x).length; localStorage.removeItem('ninefold:cache'); return [l, __nf.SU.countSolutions(g, 2), clues >= __nf.SU.FLOOR[l] && clues < 60, __nf.SU.rate(g, 3).tier, __nf.dailyPuzzle('20261224', l) === p]; }));
      t.same(r, [['easy', 1, true, 1, true], ['medium', 1, true, 2, true], ['hard', 1, true, 3, true]], 'level, answers, enough numbers given, how hard, and the same again');
    },
    [UNLIMITED]: async t => {
      const p = () => t.eval(() => __nf.st.p), record = () => t.eval(() => localStorage['daily:ninefold'] || ''); await right(t, 2); const day = [await p(), await board(t)], was = await record(); await mode(t, 2); const one = await p(); t.check(one !== day[0], 'Unlimited gives the puzzle of the day'); await right(t, 3); const mine = await board(t);
      await mode(t, 1); t.same([await p(), await board(t)], day, 'the puzzle of the day, back from Unlimited'); await mode(t, 2); t.same(await board(t), mine, 'the unlimited puzzle, back from the daily one'); await t.load(true); await mode(t, 2); t.same(await board(t), mine, 'the unlimited puzzle after opening the game again');
      await t.press('#lvRow .newb'); await ready(t); const two = await p(); t.check(two !== one && two !== day[0], 'New puzzle gives the same puzzle again'); await solve(t); t.need(await t.seen('#endBox'), 'the last right number did not finish the puzzle'); await t.press('#endBox .row button:nth-child(2)'); await ready(t); const three = await p(); t.check(three !== two && !(await t.eval(() => __nf.st.done)), 'New puzzle on the finish card gives the solved one again');
      t.same(await record(), was, 'the record of the daily puzzles after an unlimited one was solved'); await t.press('#statsBtn'); t.same(await t.text('.modal .lvt tr:nth-child(2) td:nth-child(2)'), '1', 'easy puzzles solved, in the statistics');
    },
    [TIMES]: async t => {
      const took = [], badge = [], best = [], one = async (sec, hint) => { await t.run(sec * 1000); if (hint) { await t.press('#hintBtn'); await t.press('#hintBox button'); } await solve(t); took.push(secs(await t.text('#endBox h2'))); badge.push(await t.seen('#endBox .nb')); await t.press('#statsBtn'); best.push(secs(await t.text('.modal .lvt tr:nth-child(2) td:nth-child(3)'))); };
      const next = async () => { await t.press('.modal .x'); await t.press('#endBox .row button:nth-child(2)'); await ready(t); }; await t.press('#modeRow .seg button:nth-of-type(2)'); await ready(t); await one(25); await next(); await one(14); await next(); await one(38); await next(); await one(9, true);
      t.need(took[1] < took[0] && took[0] < took[2] && took[3] < took[1], 'the times on the finish cards: ' + took); t.same(best, [took[0], took[1], took[1], took[1]], `the best time in the statistics after puzzles of ${took} seconds, the last one with a hint`); t.same(badge, [true, true, false, false], 'the finish card says it is a new best time');
      const rows = await t.eval(() => [...document.querySelectorAll('.modal .lvt tr')].slice(1).map(r => [...r.querySelectorAll('td')].slice(1).map(e => e.textContent))); t.same(rows[0][0], '4', 'easy puzzles solved'); t.same(secs(rows[0][2]), Math.floor(took.reduce((a, b) => a + b) / 4), 'the average of ' + took + ' seconds'); t.same(rows.slice(1).map(r => r[0]), ['0', '0'], 'medium and hard puzzles solved');
    },
    [AGAIN]: async t => {
      const clean = await board(t), all = async () => ({ board: await board(t), red: await t.eval(() => document.querySelectorAll('#board .bad').length), 'hints and mistakes': await t.text('#meta') }), clock = async () => secs(await t.text('#timer'));
      await right(t, 1); await t.press('#hintBtn'); await t.press('#hintBox button'); const l = await empty(t, 2); await fill(t, l[0][0], l[0][1] % 9 + 1); await t.press('#notesBtn'); await fill(t, l[1][0], l[1][1]); await fill(t, l[1][0], l[1][1] % 9 + 1); await t.press('#notesBtn'); await t.run(9000); const easy = await all(), at = await clock(); t.need(easy.red === 1 && easy.board.includes('(') && easy['hints and mistakes'] === '11' && at >= 9, 'the board before leaving it: ' + JSON.stringify([easy, at]));
      await level(t, 2); t.check((await clock()) < 3, 'the clock of a medium puzzle just begun is at ' + await clock() + ' seconds'); await right(t, 2); const medium = await all(); await t.load(true); t.same(await all(), medium, 'the medium puzzle after opening the game again'); await level(t, 1); t.same(await all(), easy, 'the easy puzzle after opening the game again'); const now = await clock(); t.check(now >= at && now <= at + 2, `the clock was at ${at} seconds and comes back at ${now}`);
      let n = 0; while (n < 9 && await t.eval(() => !document.querySelector('#undoBtn').disabled)) { await t.press('#undoBtn'); n++; } t.same([n, await board(t)], [5, clean], 'how often Undo goes back after opening the game again, and the board after that');
    },
    [QUIET]: async t => {
      const off = async () => { await t.press('#setBtn'); const v = await t.eval(() => document.querySelector('#set-check').getAttribute('aria-checked')); return v; }, red = () => t.eval(() => document.querySelectorAll('#board .bad').length); t.same(await off(), 'true', 'Show mistakes at first'); await t.press('#set-check'); await t.press('.modal .x');
      await t.eval(() => __nf.fillAll(2)); const [[a, x], [b, y]] = await empty(t, 2); await fill(t, a, x % 9 + 1); t.same([await red(), await t.text('#meta')], [0, ''], 'red numbers, and the count of mistakes, with Show mistakes off'); await fill(t, b, y); t.same([await t.eval(() => __nf.st.done), await red()], [false, 0], 'solved, and red numbers, with every cell full and one wrong'); t.check(await t.eval(() => document.querySelector('#toast').classList.contains('on')), 'a full grid that is wrong says nothing');
      await t.load(true); t.same(await red(), 0, 'red numbers after opening the game again'); t.same(await off(), 'false', 'Show mistakes after opening the game again'); await t.press('.modal .x'); await t.press('#hintBtn'); t.same(await t.eval(([a, b]) => [__nf.st.v[a], __nf.st.v[b]], [a, b]), [0, y], 'the wrong number and the right one after a hint'); await t.press('#hintBox button'); await fill(t, a, x); t.check(await t.eval(() => __nf.st.done) && await t.seen('#endBox'), 'the right number did not win'); t.check(!/mistake/i.test(await t.text('#endBox .facts')), 'the finish card tells the mistakes');
    },
  },
  breaks: [
    { name: 'a half-done puzzle is swapped at midnight', find: ': !st.began)) {', put: ': true)) {', test: BEGUN },
    { name: 'the ending goes at once after midnight', find: "Date.now() - endedAt > 60000 && !document.querySelector('.modal')", put: 'true', test: BEGUN },
    { name: 'yesterday\'s puzzle stays when it was not begun', find: 'st.day && st.day !== today() && (st.done', put: 'false && (st.done', test: FRESH },
    { name: 'an ended streak still shows', find: 'o.last !== addDays(t, 1)) o.streak = 0;', put: 'o.last !== addDays(t, 1)) ;', test: MISSED },
    { name: 'the streak starts again after midnight', find: 'const o = Daily.read();', put: 'const o = Daily.load();', test: BEGUN },
    { name: 'a win in an old tab takes the newer day off the streak', find: 'late = o.last > k && o.last <= addDays(today(), 1);', put: 'late = false;', test: TAB },
    { name: 'a streak that ended is not written down', find: 'o.was = { n: o.streak, last: o.last };', put: '', test: MISSED },
    { name: 'only the days that are kept count', find: 'if (d === was.last) all', put: 'if (false) all', test: LONG },
    { name: 'an old tab saves over the new day\'s puzzle', find: 's.day > st.day && s.day <= today()) return;', put: 'false) return;', test: TAB },
    { name: 'today\'s puzzle is not kept after one from a day still to come', find: 's.day > st.day && s.day <= today()) return;', put: 's.day > st.day) return;', test: WEST },
    { name: 'the Ranked switch is nowhere to be found', find: 'body.appendChild(lb); lb.hidden = false;', put: '', test: 'the Ranked switch is in the statistics, and stays there' },
    { name: 'the switch is lost once the statistics close', find: 'lb.hidden = true; document.body.appendChild(lb);', put: 'lb.hidden = true;', test: 'the Ranked switch is in the statistics, and stays there' },
    { name: 'tapping a note does not pick its cell', find: "}, true);   // before the cell's own listener", put: "});   // before the cell's own listener", test: 'a cell with a lit note can still be picked' },
    { name: 'the streak starts again every day', find: 'o.last === k)) o.streak++;', put: 'o.last === k)) o.streak = 1;', test: 'the last right number wins, and the day counts once' },
    { name: 'every level of a day is a win', find: 'if (!d.done) {', put: '{', test: 'the last right number wins, and the day counts once' },
    { name: 'a full grid wins, right or wrong', find: 'if (st.v[i] !== st.sol[i]) { toast', put: 'if (false) { toast', test: 'a wrong number is red, counts as a mistake and does not win' },
    { name: 'mistakes are not counted', find: 'st.miss++;', put: ';', test: 'a wrong number is red, counts as a mistake and does not win' },
    { name: 'hints give a best time', find: 'if (!hints) { x.clean++;', put: '{ x.clean++;', test: 'a hint fills in a right number, says why, and gives no best time' },
    { name: 'notes stay', find: 'if (d && settings.autoNotes) {', put: 'if (false) {', test: 'notes go away when their number is placed beside them' },
    { name: 'the hard puzzle is an easy one', file: 'sudoku.js', find: 'if (countSolutions(g, 2) === 1 && rate(g, tier).solved)', put: 'if (clues > 30)', test: 'the three puzzles of a day are the same for everyone, with one answer each' },
    { name: 'an unlimited puzzle is lost when you look at the daily one', find: '} else if (!newOne && saved &&', put: '} else if (false && saved &&', test: UNLIMITED },
    { name: 'New puzzle gives the same one', find: '} else if (!newOne && saved &&', put: '} else if (saved &&', test: UNLIMITED },
    { name: 'unlimited puzzles count for the day', find: "if (st.mode === 'daily') Daily.solved(st.day,", put: 'Daily.solved(today(),', test: UNLIMITED },
    { name: 'the last time is the best', find: 'if (!x.best || secs < x.best) {', put: '{', test: TIMES },
    { name: 'a puzzle with a hint is not in the average', find: 'x.n++; x.sum += Math.round(secs);', put: 'x.n++; if (!hints) x.sum += Math.round(secs);', test: TIMES },
    { name: 'every time is a new best one', find: 'lastBest = recordLevel(st.lv, st.t, st.hints);', put: 'recordLevel(st.lv, st.t, st.hints); lastBest = true;', test: TIMES },
    { name: 'every puzzle counts as a hard one', find: 'const o = lvStats(), x = o[lv];', put: 'const o = lvStats(), x = o.hard;', test: TIMES },
    { name: 'the notes are not kept', find: 's.n = saved.n.map((x) => (+x || 0) & 511);', put: ';', test: AGAIN },
    { name: 'the clock starts again', find: 's.t = +saved.t || 0;', put: '', test: AGAIN },
    { name: 'the mistakes are forgotten', find: 's.miss = +saved.miss || 0;', put: '', test: AGAIN },
    { name: 'Undo is empty after opening the game again', find: 'if (Array.isArray(saved.u)) s.u = saved.u;', put: '', test: AGAIN },
    { name: 'wrong numbers are red all the same', find: 'const bad = v && !given && settings.check &&', put: 'const bad = v && !given &&', test: QUIET },
    { name: 'the choice is not kept', find: "const saveSettings = () => store.set(SLUG + ':set', settings);", put: 'const saveSettings = () => {};', test: QUIET },
    { name: 'a hint leaves a wrong number', find: 'const d = st.v[i];\n    change([[i, 0, 0, 0]]);', put: 'const d = st.v[i];', test: QUIET },
    { name: 'the game in progress is not kept', find: "function save() {\n  if (!st) return;", put: 'function save() {\n  return;' },
    { name: 'the pause does not stop the clock', find: 'return st && !st.done && !paused &&', put: 'return st && !st.done &&' },
  ],
};
