// Thereabouts: three estimates a day, scored by how many times out they are
import { night, ownBreaks, TYPING, late, midnight, TODAY, NEXT, EVE, seen, mode, untouched, fourInARow } from './_daily.mjs';
const lock = async (t, text) => { await t.press('#guess'); await t.page.keyboard.type(String(text)); await t.run(50); await t.press('#lockBtn'); await t.run(300); };
const want = t => t.eval(() => { const s = __tb.st; return __tb.list.find(q => q.id === s.ids[s.i]).a; });
const times = async (t, m) => { const a = await want(t); await lock(t, a * m); };
const calc = async (t, keys) => { await t.press('#keys [data-k=C]'); for (const k of keys) await t.press(`#keys [data-k="${k}"]`); await t.press('#keys [data-k="="]'); return t.text('#cout'); };
const day = t => t.eval(() => { const o = JSON.parse(localStorage['daily:thereabouts']), s = JSON.parse(localStorage['thereabouts:stats']); return [o.played, o.streak, o.days[20261220].score, s.games, s.nq, s.hi, s.lo]; });
const PAST = 'a past day can be played later and is kept, and leaves today and your statistics as they were', FREE = 'Unlimited asks nothing from today or the days to come and nothing you just had, and counts only for itself', STATS = 'the statistics have your average, your best day, whether you guess high or low, and a bar for today', SHARE = 'the result and what you share say how far out each guess was and which way, and what you share gives no answer away';
// what this browser has of the daily game, and the state of the one on the screen
const kept = t => t.eval(() => ['daily:thereabouts', 'thereabouts:stats', 'thereabouts:day'].map(k => localStorage[k] || null)), now = t => t.eval(() => [__tb.st.mode, __tb.st.ids, __tb.st.g, __tb.st.i]), next = t => t.press('#nextBtn');
// a player who has been here before: days in the record, and this game's own numbers (`slog`: high guesses less low ones, in powers of ten)
const before = (rec, own) => ({ flags: { ...seen('thereabouts'), 'daily:thereabouts': JSON.stringify({ v: 1, days: { [EVE]: { done: true, win: true, score: 150 } }, played: 3, wins: 3, streak: 3, maxStreak: 3, last: EVE, dist: {}, ...rec }), 'thereabouts:stats': JSON.stringify({ v: 1, games: 3, sum: 6, best: 1.2, bestDay: '20261217', nq: 9, slog: 0, hi: 0, lo: 0, last: EVE, ...own }) } });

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
    [PAST]: { spec: before(), test: async t => {
      const rows = async () => { await t.press('#archBtn'); return t.eval(() => [...document.querySelectorAll('.arch button')].map(b => { const e = b.querySelector('em'); return [+b.textContent.match(/#(\d+)/)[1], (e.textContent.match(/[\d.]+×/) || [''])[0], e.classList.contains('done'), e.textContent]; })); }, says = r => r.slice(0, 3);
      await times(t, 2); const today = await now(t), was = await kept(t); let l = await rows(); t.same([l.length, l.every((r, i) => r[0] === 49 - i)], [49, true], 'how many days there are to go back to, and whether they go down to the first one'); t.same([says(l[0]), says(l[1])], [[49, '1.50×', true], [48, '', false]], 'the day you played and the one you missed: number, average, whether it is done'); const never = l[1][3];
      await t.press('.arch button:nth-child(2)'); const want = await t.eval(() => __tb.idsFor('20261218')); t.same(await now(t), ['arch', want, [null, null, null], 0], 'the day you missed, opened'); t.same(want.filter(q => today[1].includes(q)), [], 'questions of today in it'); await times(t, 4); const half = await now(t);
      await mode(t, 'daily'); t.same(await now(t), [...today.slice(0, 3), 1], 'today’s questions and guesses after one of the past day'); await t.load(true); l = await rows(); t.check(!l[1][1] && !l[1][2] && l[1][3] !== never, `a past day with one of three answered is listed as “${l[1][3]}”`); await t.press('.arch button:nth-child(2)'); t.same(await now(t), [...half.slice(0, 3), 1], 'the past day half done, after opening the game again');
      await times(t, 0.5); await next(t); await times(t, 1); await next(t); await t.run(100); t.same(await t.text('.total .mult'), '2.33×', 'the average of 4×, 2× and 1×'); t.same(await kept(t), was, 'the record, the statistics and today’s guesses after a past day'); await t.load(true); t.same(says((await rows())[1]), [48, '2.33×', true], 'the past day in the list once it is done'); t.same((await now(t)).slice(0, 3), today.slice(0, 3), 'today’s questions and guesses at the end');
    } },
    [FREE]: { spec: fourInARow('thereabouts'), test: t => untouched(t, 'thereabouts', async () => {
      const was = await kept(t), says = async () => (await t.text('.mode .info')).match(/[\d.]+/g), ids = () => t.eval(() => __tb.st.ids[0]); await mode(t, 'free'); const asked = [await ids()]; t.same(await says(), null, 'numbers beside the switch before the first guess');
      await times(t, 2); t.same(await says(), ['1', '2.00'], 'how many you answered, and the average, after 2×'); await next(t); asked.push(await ids()); await times(t, 0.25); t.same(await says(), ['2', '3.00'], 'the same after 2× and 4×'); t.same(await kept(t), was, 'the record, the statistics and today’s guesses after two questions of Unlimited');
      // many more, a new one each time, and some after opening the game again
      const more = n => t.eval(n => Array.from({ length: n }, () => { __tb.start('free'); return __tb.st.ids[0]; }), n); asked.push(...await more(60)); await t.load(true); await mode(t, 'free'); asked.push(await ids(), ...await more(25));
      const soon = await t.eval(() => [0, 1, 2, 3, 4, 5, 6].flatMap(n => __tb.idsFor(Kit.addDays(Kit.today(), n)))); t.same([...new Set(asked.filter(q => soon.includes(q)))], [], 'questions of today and the next six days'); t.same(asked.filter((q, i) => asked.slice(Math.max(0, i - 30), i).includes(q)), [], 'questions that came again within thirty');
    }) },
    [STATS]: { spec: before({ dist: { b: 2, d: 1 } }, { slog: 0.3, hi: 5, lo: 3 }), test: async t => {
      const shown = () => t.eval(() => { const b = [...document.querySelectorAll('.modal .dist i')]; return { top: [...document.querySelectorAll('.modal .st4 b')].map(e => e.textContent), lean: document.querySelector('.leancap span:nth-child(2)').textContent.match(/\d+/g).map(Number), high: parseFloat(document.querySelector('.leanbar i').style.left) > 50, bars: b.map(e => +e.textContent), today: b.findIndex(e => e.classList.contains('me')) }; });
      const right = async (want, when) => { const s = await shown(); t.same(s.top, want[0], `played, average, best day and days in a row ${when}`); t.same([s.lean, s.high], want[1], `low, high and spot on, and whether the mark is on the high side, ${when}`); t.same([s.bars, s.today], want[2], `how many days in each bar, and which one is lit up, ${when}`); };
      await t.press('#statsBtn'); await right([['3', '2.00×', '1.20×', '3'], [[3, 5, 1], true], [[0, 2, 0, 1, 0, 0], -1]], 'before today'); await t.press('.modal .x');
      await times(t, 0.25); await next(t); await times(t, 0.5); await next(t); await times(t, 1); await next(t); await t.run(100); await t.press('.card .row button:nth-child(2)'); const after = [['4', '2.08×', '1.20×', '4'], [[5, 5, 2], false], [[0, 2, 0, 2, 0, 0], 3]]; await right(after, 'after 4× and 2× too low and one right'); await t.load(true); await t.press('#statsBtn'); await right(after, 'after opening the game again');
    } },
    [SHARE]: async t => {
      const share = async b => { await t.eval(() => { window.__copied = null; navigator.clipboard.writeText = async s => { window.__copied = s; }; }); await t.press(b); return t.eval(() => window.__copied); }; for (const m of [4, 0.5, 1]) { await times(t, m); await next(t); } await t.run(100);
      const facts = await t.eval(() => __tb.st.ids.map((id, i) => { const q = __tb.list.find(q => q.id === id), f = [__tb.core.fmtNum(__tb.st.g[i]), __tb.core.fmtNum(q.a)]; return [q.q, ...f, ...[__tb.st.g[i], q.a].map(__tb.core.fmtFull)]; })), marks = ['▲ 4.00×', '▼ 2.00×', '1.00×'], lines = await t.eval(() => [...document.querySelectorAll('.lines .line')].map(e => [e.querySelector('b').textContent, e.querySelector('em').textContent, e.querySelector('strong').textContent]));
      lines.forEach((l, i) => t.check(l[0] === facts[i][0] && l[1].includes(facts[i][1]) && l[1].includes(facts[i][2]) && l[2] === marks[i], `line ${i + 1} of the result should have ${facts[i].slice(0, 3).join(' / ')} / ${marks[i]}: ${l.join(' / ')}`));
      const s = await share('#shareBtn'); t.need(s, 'Share copies nothing'); t.same(s.match(/[▲▼●] [\d.,]+×/g), ['▲ 4.00×', '▼ 2.00×', '● 1.00×'], 'the marks in what is shared'); t.check(/#50\b/.test(s) && s.includes('2.33×'), `the number of the day and the average are not in what is shared: ${s}`); const rest = s.replace(/[\d.,]+×/g, '').replace('#50', ''); t.same(facts.flat().filter(f => new RegExp(`(^|[^\\d.,])${f.replace(/[^\w ]/g, '\\$&')}($|[^\\d.,])`).test(rest)), [], 'questions, guesses and answers in what is shared');
      for (const [i, m] of ['4.00×', '2.00×', '1.00×'].entries()) { await t.press(`.lines .line:nth-child(${i + 1})`); t.same([await t.text('.qtext'), await t.text('.mult'), await t.seen('#guess')], [facts[i][0], m, false], `question, mark and whether it can be answered again, after a click on line ${i + 1}`); await t.press('.dot.sum'); } await t.load(true); t.same(await share('#shareBtn'), s, 'what is shared after opening the game again');
    },
  },
  breaks: [
    { name: 'a past day counts for the statistics', find: "const end = st.mode === 'daily' && firstOpen() < 0;", put: 'const end = firstOpen() < 0;', test: PAST },
    { name: 'a past day is not kept', find: 'K.store.set(SLUG + \':arch\', a);', put: '', test: PAST },
    { name: 'past days have the questions of today', find: 'ids: sv ? sv.ids : idsFor(day)', put: 'ids: sv ? sv.ids : idsFor(K.today())', test: PAST },
    { name: 'Unlimited asks what comes tomorrow', find: 'for (let d = 0; d < 7; d++) idsFor(', put: 'for (let d = 0; d < 1; d++) idsFor(', test: FREE },
    { name: 'Unlimited forgets what it just asked', find: 'recent.push(id); K.store.set(', put: '(() => {})(', test: FREE },
    { name: 'the average of Unlimited is the last guess', find: 'st.sum += C.score(v, q(i).a);', put: 'st.sum = C.score(v, q(i).a);', test: FREE },
    { name: 'the average is not carried on', find: 's.games++; s.sum += avg;', put: 's.games++; s.sum = avg;', test: STATS },
    { name: 'the best day is the worst', find: '!s.best || avg < s.best', put: '!s.best || avg > s.best', test: STATS },
    { name: 'too low counts as too high', find: "else if (lg < -0.0022) s.lo++;", put: 'else if (lg < -0.0022) s.hi++;', test: STATS },
    { name: 'the bar of today is not lit up', find: "class: d[1] === mine ? 'me' : ''", put: "class: ''", test: STATS },
    { name: 'the arrows shared point the other way', find: "st.g[i] > q(i).a ? '▲ ' : '▼ '", put: "st.g[i] > q(i).a ? '▼ ' : '▲ '", test: SHARE },
    { name: 'the answers are shared as well', find: "'▼ ') + C.fmtMult(ms[i])).join('   ')", put: "'▼ ') + C.fmtMult(ms[i]) + ' ' + C.fmtNum(q(i).a)).join('   ')", test: SHARE },
    { name: 'every line of the result opens the first question', find: "onclick: () => { st.i = i; render(true); } },\n        [h('i'", put: "onclick: () => { st.i = 0; render(true); } },\n        [h('i'", test: SHARE },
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
