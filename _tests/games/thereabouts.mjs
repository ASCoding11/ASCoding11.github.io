// Thereabouts: three estimates a day, scored by how many times out they are
import { night, ownBreaks, TYPING, late, midnight, TODAY, NEXT } from './_daily.mjs';
const lock = async (t, text) => { await t.press('#guess'); await t.page.keyboard.type(String(text)); await t.run(50); await t.press('#lockBtn'); await t.run(300); };
const want = t => t.eval(() => { const s = __tb.st; return __tb.list.find(q => q.id === s.ids[s.i]).a; });
const times = async (t, m) => { const a = await want(t); await lock(t, a * m); };
const calc = async (t, keys) => { await t.press('#keys [data-k=C]'); for (const k of keys) await t.press(`#keys [data-k="${k}"]`); await t.press('#keys [data-k="="]'); return t.text('#cout'); };
const day = t => t.eval(() => { const o = JSON.parse(localStorage['daily:thereabouts']), s = JSON.parse(localStorage['thereabouts:stats']); return [o.played, o.streak, o.days[20261220].score, s.games, s.nq, s.hi, s.lo]; });

export default {
  still: true, flags: { 'thereabouts:seen': '1' },
  ready: () => window.__tb && __tb.st,
  playing: () => __tb.st.i >= 0 && !document.querySelector('.modal'),
  now: () => [__tb.st.mode, __tb.st.i, __tb.st.g],
  play: async t => { t.same(await calc(t, ['7', '×', '6']), '= 42', '7 × 6 on the calculator'); await t.press('#useBtn'); await t.run(600); t.same(await t.eval(() => document.querySelector('#guess').value), '42', 'the guess after “Use this as my guess”'); await t.press('#lockBtn'); await t.run(400); },
  more: async t => { await t.press('#nextBtn'); await times(t, 2); },
  restart: async t => { await t.press('#nextBtn'); await times(t, 3); await t.fits('an answer'); await t.press('#nextBtn'); await t.run(200); await t.fits('the result'); await t.press('.card .row button:nth-child(3)'); },
  fresh: () => __tb.st.mode === 'free' && __tb.st.g.length === 1 && __tb.st.g[0] === null,
  toSave: t => t.press('.seg button:nth-child(1)'), saves: ['thereabouts:day', 'thereabouts:stats', 'daily:thereabouts'], saved: () => [__tb.st.g, (document.querySelector('.lines') || {}).textContent, localStorage['daily:thereabouts'], localStorage['thereabouts:stats']],

  rules: {
    ...night('thereabouts', {
      box: '#guess',
      at: () => [__tb.st.day, [0, 1, 2].every(i => __tb.st.g[i] > 0)], did: () => __tb.st.g,
      part: t => times(t, 1), win: async t => { for (let i = 0; i < 2; i++) { await t.press('#nextBtn'); await times(t, 1); } },
    }),
    'finishing yesterday\'s puzzle in an old tab counts once, and today\'s stays counted': { spec: late('thereabouts'), test: async t => {
      await times(t, 1); await midnight(t); const games = () => t.eval(() => { const s = JSON.parse(localStorage['thereabouts:stats']); return [s.games, s.last]; });
      // the newer tab: today's three are done there
      await t.eval(n => { localStorage['thereabouts:stats'] = JSON.stringify({ v: 1, games: 7, sum: 14, best: 1.5, bestDay: n, nq: 21, slog: 0, hi: 10, lo: 11, last: n }); localStorage['daily:thereabouts'] = JSON.stringify({ v: 1, days: { [n]: { done: true, win: true, score: 200 } }, played: 7, wins: 7, streak: 1, maxStreak: 3, last: n, dist: {} }); }, NEXT);
      for (let i = 0; i < 2; i++) { await t.press('#nextBtn'); await times(t, 1); } await t.press('#nextBtn'); await t.run(200); t.same(await games(), [8, NEXT], 'games and last day once yesterday\'s is finished');
      await t.load(true); await t.run(300); t.same([await t.eval(() => __tb.st.day), await games()], [TODAY, [8, NEXT]], 'games and last day with the game opened again where it is still yesterday');
    } },
    'How to play is all in Spanish when the game is': async t => {
      await t.eval(() => localStorage.setItem('lang:v1', 'es')); await t.load(true); await t.press('#helpBtn'); const foot = await t.text('.modal .foot');
      t.check(foot.startsWith('Un desafío nuevo cada día') && /Las respuestas se revisaron/.test(foot) && !/puzzle|midnight|Unlimited|Answers/.test(foot), `the note under How to play: ${foot}`);
    },
    'double and half are both 2×, and the day is the average of its three': async t => {
      await t.eval(() => { localStorage['daily:thereabouts'] = JSON.stringify({ v: 1, days: { 20261219: { done: true, win: true, score: 150 } }, played: 2, wins: 2, streak: 2, maxStreak: 2, last: '20261219', dist: {} }); }); await t.load(true);
      const got = []; for (const m of [2, 0.5, 1]) { await times(t, m); got.push(await t.text('.mult'), (await t.text('.vwords b')).split(' · ')[1] || ''); await t.press('#nextBtn'); await t.run(100); }
      t.same(got, ['2.00×', 'too high', '2.00×', 'too low', '1.00×', ''], 'the marks for twice the answer, half of it, and the answer'); t.same(await t.text('.total .mult'), '1.67×', 'the average'); t.same(await day(t), [3, 3, 167, 1, 3, 1, 1], 'days, streak, score, games, questions, high and low in the record');
      await t.load(true); t.same(await t.text('.total .mult'), '1.67×', 'the average after opening the game again'); t.same(await day(t), [3, 3, 167, 1, 3, 1, 1], 'the record after opening the game again');
    },
    'numbers are read the way people write them': async t => {
      const read = async s => { await t.page.fill('#guess', s); await t.run(30); return t.eval(() => (document.querySelector('#read b') || {}).textContent?.replace(/ .*/, '')); };
      t.same([await read('2.5 million'), await read('40k'), await read('3e6'), await read('1.2 x 10^9'), await read('1,250')], ['2,500,000', '40,000', '3,000,000', '1,200,000,000', '1,250'], 'how the numbers are read');
      for (const s of ['0', '-5', 'lots', '2,5']) { await t.page.fill('#guess', s); await t.press('#lockBtn'); t.need(await t.eval(() => __tb.st.g[0] === null && document.querySelector('#read').className.includes('err') && document.querySelector('#read').textContent.length > 15), `“${s}” was taken as a guess, or refused without a reason`); }
    },
    'the calculator multiplies before it adds': async t => {
      t.same([await calc(t, ['2', '+', '3', '×', '4']), await calc(t, ['(', '2', '+', '3', ')', '×', '4', '^', '2']), await calc(t, ['9', '−', '3', '−', '2']), await calc(t, ['1', '÷', '8'])], ['= 14', '= 80', '= 4', '= 0.125'], '2 + 3 × 4, (2 + 3) × 4 ^ 2, 9 − 3 − 2 and 1 ÷ 8'); t.check((await calc(t, ['5', '÷', '0'])).includes('divide by zero'), 'nothing is said about dividing by zero');
    },
    'no question comes twice in a round, and the three of a day are of different kinds': async t => {
      const r = await t.eval(() => { const L = __tb.list, D = Math.floor(L.length / 3), all = new Set(); let same = 0; for (let i = 0; i < D; i++) { const s = __tb.core.daySet(L, i); s.forEach(q => all.add(q)); if (new Set(s.map(q => L[q].c)).size < 3) same++; } return [all.size === D * 3, same <= 1, L.every(q => q.a > 0 && q.q && q.u && q.s.length >= 3 && (q.src.length || q.k === 'calculated'))]; });
      t.same(r, [true, true, true], 'every question once, days with two of a kind, and every question has an answer, a unit, its steps and (unless it is worked out) a source');
    },
  },
  breaks: [
    { name: 'midnight takes away what you are typing', find: " || $('guess') && $('guess').value)", put: ')', test: TYPING },
    ...ownBreaks('K.Daily.due(st.day, firstOpen() < 0, ', 'st.g.some(okGuess)', 'K.Daily.put(SLUG, '),
    { name: 'an older day is counted again', find: ' && !(had && had.done)', put: '', test: 'finishing yesterday\'s puzzle in an old tab counts once, and today\'s stays counted' },
    { name: 'an older day becomes the last one', find: 'if (!(s.last > st.day)) s.last = st.day;', put: 's.last = st.day;', test: 'finishing yesterday\'s puzzle in an old tab counts once, and today\'s stays counted' },
    { name: 'the note under How to play stays in English', find: "toString: () => ' <span>' + (DATA", put: "toString: () => ' ' + (DATA", test: 'How to play is all in Spanish when the game is' },
    { name: 'a guess that is too low scores under 1', file: 'core.js', find: 'return Math.max(g / a, a / g);', put: 'return g / a;', test: 'double and half are both 2×, and the day is the average of its three' },
    { name: 'the day is counted again each time', find: 'if (s.last !== st.day && !(had && had.done)) {', put: '{', test: 'double and half are both 2×, and the day is the average of its three' },
    { name: 'k means a million', file: 'core.js', find: 'mul = MULT[m[4]];', put: "mul = m[4] === 'k' ? 1e6 : MULT[m[4]];", test: 'numbers are read the way people write them' },
    { name: 'a guess of nothing is taken', file: 'core.js', find: "if (v === 0) return { err:", put: "if (v === 0) return { v: 1, no:", test: 'numbers are read the way people write them' },
    { name: 'the calculator goes from left to right', file: 'core.js', find: "if (c === '+') { i++; v += term(); }", put: "if (c === '+') { i++; v += unary(); ws(); if (s[i] === '*') { i++; v *= unary(); } }", test: 'the calculator multiplies before it adds' },
    { name: 'the same three for two days', file: 'core.js', find: 'return cycle(list, c)[i - c * D].slice();', put: 'return cycle(list, c)[(i - c * D) & ~1].slice();', test: 'no question comes twice in a round, and the three of a day are of different kinds' },
    { name: 'the guesses of the day are not kept', find: 'K.Daily.put(SLUG,', put: '(() => {})(SLUG,' },
    { name: 'the answer never shows after a guess', find: 'else if (okGuess(st.g[st.i])) qcol', put: 'else if (false) qcol' },
  ],
};
