// Sleight: one cryptic clue, five hints, the last of them the answer
import { seen, fourInARow, WON, LOST, counted, notCounted, help, letters, mode, night, ownBreaks } from './_daily.mjs';
const answer = t => t.eval(() => __sl.st.q.a.replace(/[^A-Z]/g, ''));
const write = async (t, w, key) => { if (await t.eval(() => __sl.st.typed.join(''))) await t.press('#clearBtn'); await letters(t, w, 1); if (key) await t.key(key); else await t.press('#goBtn'); await t.run(300); };
const share = async t => { await t.eval(() => { navigator.clipboard.writeText = async s => { window.__copied = s; }; }); await t.press('#endBox .cta'); return t.eval(() => window.__copied); }, count = (s, c) => s.split(c).length - 1;
// an unlimited clue of this kind (a function of the clue), instead of any
const clue = async (t, f) => { await t.eval(f => { const C = __sl.C, ok = (0, eval)('(' + f + ')'), i = C.findIndex((q, i) => i !== __sl.st.idx && ok(q)), r = Math.random; Math.random = () => { Math.random = r; return (i + 0.5) / C.length; }; }, f.toString()); await mode(t, 'free'); t.need(await t.eval(f => (0, eval)('(' + f + ')')(__sl.st.q), f.toString()), 'the clue asked for did not come'); };
const HINTS = 'the hints come one by one: the definition, the kind of wordplay, how it works, and a first letter that can not be wiped', TWO = 'an answer of two words is written across its gap, and a click, an arrow and Backspace put one letter right', SHARE = 'the end explains the clue, and what you share gives your hints but not the answer', SECRET = 'no clue gives its answer away before the last hint, and none of its hints reads “a the answer”';
const other = w => (w[0] === 'Q' ? 'Z' : 'Q') + w.slice(1);

export default {
  still: true, flags: seen('sleight'),
  ready: () => window.__sl,
  playing: () => !__sl.st.done, now: () => [__sl.st.hints, __sl.st.typed, __sl.st.wrong],
  play: async t => { await t.press('#hintBtn'); await write(t, other(await answer(t))); },
  ...help, more: async t => { await t.press('#hintBtn'); await t.press('#clearBtn'); await letters(t, (await answer(t)).slice(0, 2), 1); },
  restart: async t => { await mode(t, 'free'); await write(t, await answer(t)); await t.needs(() => __sl.st.done && __sl.st.win, 100, 'the right answer did not win'); await notCounted(t, 'sleight'); await t.press('#endBox .ghost'); },
  fresh: () => __sl.st.mode === 'free' && __sl.st.hints === 0 && !__sl.st.typed.join('') && !document.querySelector('.hint'),
  toSave: t => mode(t, 'daily'),
  saves: ['sleight:day'], saved: () => [__sl.st.hints, __sl.st.wrong, document.querySelector('#boxes').textContent, document.querySelector('#hints').textContent],

  rules: {
    ...night('sleight', { at: () => [__sl.st.day, !!__sl.st.done], did: () => [__sl.st.hints, __sl.st.typed, __sl.st.wrong], part: async t => { await t.press('#hintBtn'); await write(t, other(await answer(t))); }, win: async t => write(t, await answer(t)) }),
    'the right answer wins, scored by the hints used': { spec: fourInARow('sleight'), test: async t => {
      await t.press('#hintBtn'); t.same(await t.text('#clue mark'), await t.eval(() => __sl.st.q.d), 'the part of the clue underlined by the first hint'); await write(t, await answer(t), 'Enter');
      t.same(await t.text('#endBox h2'), 'Solved with 1 hint', 'the words at the end'); await counted(t, 'sleight', { ...WON, score: 1, tries: 1, dist: { 1: 1 } }, () => document.querySelector('#endBox h2').textContent === 'Solved with 1 hint');
    } },
    'wrong answers cost nothing': { spec: fourInARow('sleight'), test: async t => {
      const a = await answer(t); for (let i = 1; i < 4; i++) { await write(t, other(a), 'Enter'); t.need(await t.eval(() => !__sl.st.done), `wrong answer ${i} ended it`); } t.same(await t.text('#toast.on'), 'Still not it', 'what it says to the third'); await write(t, a, 'Enter');
      t.same(await t.text('#endBox h2'), 'Solved without a hint!', 'the words at the end'); await counted(t, 'sleight', { ...WON, score: 0, tries: 4, dist: { 0: 1 } }, () => __sl.st.done && __sl.st.win);
    } },
    'showing the answer is a loss': { spec: fourInARow('sleight'), test: async t => {
      const a = await answer(t); for (let i = 0; i < 4; i++) await t.press('#hintBtn'); t.same([await t.eval(() => document.querySelectorAll('.hint').length), await t.text('#boxes')], [4, a[0]], 'hints on screen after four, and the letter given'); await t.press('#hintBtn');
      t.same([await t.text('#endBox h2'), await t.text('#boxes')], ["Here's the answer", a], 'the words at the end, and the answer'); await counted(t, 'sleight', { ...LOST, score: null, tries: 0, dist: { X: 1 } }, () => __sl.st.done && !__sl.st.win);
    } },
    'Enter checks the answer, whatever was clicked before': async t => {
      await t.press('#helpBtn'); await t.press('.modal .x'); await write(t, other(await answer(t)), 'Enter'); t.check(!await t.seen('.modal'), 'after closing How to play, Enter opens it again');
      await t.load(true); await mode(t, 'free'); const q = await t.eval(() => __sl.st.idx); await write(t, await answer(t), 'Enter'); t.check(await t.eval(q => __sl.st.idx === q && __sl.st.win, q), 'after a click on Unlimited, Enter throws the clue away and starts another');
    },
    [HINTS]: { spec: fourInARow('sleight'), test: async t => {
      const a = await answer(t), q = await t.eval(() => __sl.st.q), last = () => t.text('.hint:last-child'), more = async n => { await t.press('#hintBtn'); t.same(await t.eval(() => document.querySelectorAll('.hint').length), n, 'hints on the screen'); return last(); };
      const one = await more(1), two = await more(2), three = await more(3); t.check(one.includes(q.d) && !one.includes(q.i), `the first hint, for the definition “${q.d}”, says “${one}”`); t.check(two.includes(q.i), `the second hint, for the words “${q.i}”, says “${two}”`); t.same([three.includes(a), await t.text('#boxes')], [false, ''], 'whether the third hint has the answer, and the letters given so far'); t.same(await t.text('#clue .ind'), q.i, 'the words of the clue marked by the third hint');
      await letters(t, a.slice(0, 2), 1); await t.press('#clearBtn'); await more(4); t.same(await t.text('#boxes'), a[0], 'the letters after the fourth hint'); await letters(t, 'zz', 1); for (let i = 0; i < 4; i++) await t.key('Backspace'); t.same(await t.text('#boxes'), a[0], 'the letters after two more and Backspace four times'); await letters(t, 'zz', 1); await t.press('#clearBtn'); t.same(await t.text('#boxes'), a[0], 'the letters after two more and Clear');
      await letters(t, a.slice(1), 1); t.same(await t.text('#boxes'), a, 'the letters after typing the rest'); await t.key('Enter'); await counted(t, 'sleight', { ...WON, score: 4, tries: 1, dist: { 4: 1 } }, () => __sl.st.done && __sl.st.win);
    } },
    [TWO]: async t => {
      await clue(t, q => / /.test(q.a) && !q.d); const [a, full] = await t.eval(() => [__sl.st.q.a, __sl.st.q.c]), w = a.replace(' ', ''), gap = a.indexOf(' '), box = i => `#boxes > :nth-child(${i + 1 + (i >= gap)})`;
      t.same(await t.eval(() => [...document.querySelector('#boxes').children].map(e => e.classList.contains('sp') ? ' ' : '_').join('')), a.replace(/\S/g, '_'), 'the boxes'); await t.press('#hintBtn'); t.same(await t.text('#clue mark'), full, 'what the first hint underlines, where the whole clue is the definition');
      // three letters wrong: the first after the gap, the one before it, and the last
      const bad = [...w]; for (const i of [gap - 1, gap, w.length - 1]) bad[i] = other(w[i]); await letters(t, bad.join(''), 1); await t.key('Enter'); t.need(await t.eval(() => !__sl.st.done), 'an answer with three letters wrong won');
      await t.key('Backspace'); t.same(await t.text('#boxes'), bad.slice(0, -1).join(''), 'the letters after Backspace'); await letters(t, w.at(-1), 1); await t.press(box(gap)); await letters(t, w[gap], 1); for (let i = 0; i < 2; i++) await t.key('ArrowLeft'); await letters(t, w[gap - 1], 1); t.same(await t.text('#boxes'), w, 'the letters after a click on the box behind the gap, and two arrows back from the next'); await t.key('Enter'); t.check(await t.eval(() => __sl.st.done && __sl.st.win), 'the right answer did not win');
    },
    [SHARE]: async t => {
      const no = (await t.text('.mode .seg button')).match(/#\d+/)[0], a = await answer(t); await t.press('#hintBtn'); await t.press('#hintBtn'); await write(t, a); const [d, i, p] = await t.eval(() => [__sl.st.q.d, __sl.st.q.i, __sl.st.q.p]), end = await t.text('#endBox');
      t.same([[a, d, p].map(s => end.includes(s)), await t.text('#clue mark'), await t.text('#clue .ind')], [[true, true, true], d, i], 'whether the end has the answer, the definition and how it works, and the two parts marked in the clue');
      const s = await share(t); t.same([count(s, '💡'), s.split('\n')[0].includes(no), s.toUpperCase().includes(a), s.includes(`(${a.length})`)], [2, true, false, true], 'the hints in what is shared, and whether it has the number of the puzzle, the answer and how long that is'); await t.run(2500); await t.press('.modal .x');
      await clue(t, q => q.a.length > 6); const b = await answer(t); for (let i = 0; i < 5; i++) await t.press('#hintBtn'); const l = await share(t); t.same([count(l, '💡'), count(l, '👀'), l.includes(no), l.toUpperCase().includes(b)], [4, 1, false, false], 'the hints in what is shared after giving up an unlimited one, the look at the answer, and whether it has the number of the day or the answer');
    },
    [SECRET]: async t => {
      const [told, odd] = await t.eval(() => { const S = __sl.st, was = S.q, out = [[], []]; __sl.C.forEach(q => { S.q = q; const p = document.createElement('p'); p.innerHTML = [1, 2, 3].map(__sl.hintText).join(' '); if (new RegExp('\\b' + q.a + '\\b', 'i').test(p.textContent)) out[0].push(q.a); if (/\b(an?|the|your|you) the answer|[.!?] the answer/i.test(p.textContent.replace(/ The answer/g, ' It'))) out[1].push(q.a); }); S.q = was; return out; });
      t.same(told, [], 'answers that are in one of the first three hints'); t.same(odd, [], 'answers whose hints have a word too many before “the answer”, or no capital');
    },
    'everything can be reached on a phone when it is over': { size: 'phone', test: async t => { await write(t, await answer(t)); await t.run(4000); await t.press('.modal .x'); await t.fits('the end'); } },
  },
  breaks: [
    ...ownBreaks('K.Daily.due(st.day, st.done, ', 'st.t0', 'K.Daily.put(SLUG, '),
    { name: 'hints are not scored', find: 'score: win ? st.hints : null', put: 'score: win ? 0 : null', test: 'the right answer wins, scored by the hints used' },
    { name: 'the first hint underlines nothing', find: 'if (showDef && q.d) {', put: 'if (false) {', test: 'the right answer wins, scored by the hints used' },
    { name: 'any answer wins', find: "if (st.typed.join('') === letters(st.q.a))", put: 'if (true)', test: 'wrong answers cost nothing' },
    { name: 'the third wrong answer ends it', find: '  st.wrong++;', put: '  if (++st.wrong > 2) return finish(false);', test: 'wrong answers cost nothing' },
    { name: 'showing the answer counts as solved', find: 'st.hints = 5; finish(false);', put: 'st.hints = 5; finish(true);', test: 'showing the answer is a loss' },
    { name: 'a clue names its answer in its explanation', file: 'clues.js', find: 'is a game (of football, say)', put: 'is a game (as in a football match)', test: SECRET },
    { name: 'the article stays before “the answer”', find: '(?:[Aa]n?|[Tt]he) )?', put: '(?:xx) )?', test: SECRET },
    { name: 'Clear wipes the letter you were given', find: 'if (st.done) return; const min = st.hints >= 4 ? 1 : 0;', put: 'if (st.done) return; const min = 0;', test: HINTS },
    { name: 'how it works gives the answer', find: 'return esc(q.p.replace(re, (m, at) =>', put: 'return esc(q.p.replace(/^$/, (m, at) =>', test: HINTS },
    { name: 'the gap counts as a letter', find: "st.typed.join('') === letters(st.q.a)", put: "st.typed.join('') === st.q.a", test: TWO },
    { name: 'a click on a box does nothing', find: 'st.cur = j; render();', put: '', test: TWO },
    { name: 'a clue that is all definition is not underlined', find: 'if (showDef && !q.d)', put: 'if (false)', test: TWO },
    { name: 'what is shared gives the answer', find: "+ enumOf(st.q.a), st.mode);", put: "+ st.q.a, st.mode);", test: SHARE },
    { name: 'the hints shared are not the ones used', find: "g += i < st.hints ?", put: 'g += i < 1 ?', test: SHARE },
    { name: 'the end does not say how it works', find: "h('dd', { html: esc(q.p) })", put: "h('dd')", test: SHARE },
    { name: 'the clue in progress is not kept', find: 'K.Daily.put(SLUG, {', put: '(() => {})({' },
    { name: 'unlimited counts for the day', find: "if (st.mode !== 'daily') return;\n  K.Daily", put: 'st.day = K.today(); K.Daily' },
    { name: 'the keys on the phone type nothing', find: 'else type(ch.toUpperCase()); });', put: '});', size: 'phone' },
  ],
};
