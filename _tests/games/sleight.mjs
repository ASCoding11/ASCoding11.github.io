// Sleight: one cryptic clue, five hints, the last of them the answer
import { seen, fourInARow, WON, LOST, counted, notCounted, help, letters, mode, night, ownBreaks } from './_daily.mjs';
const answer = t => t.eval(() => __sl.st.q.a.replace(/[^A-Z]/g, ''));
const write = async (t, w, key) => { if (await t.eval(() => __sl.st.typed.join(''))) await t.press('#clearBtn'); await letters(t, w, 1); if (key) await t.key(key); else await t.press('#goBtn'); await t.run(300); };
const other = w => (w[0] === 'Q' ? 'Z' : 'Q') + w.slice(1);

const SECRET = 'no clue gives its answer away before the last hint, and none of its hints reads “a the answer”';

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
    'everything can be reached on a phone when it is over': { size: 'phone', test: async t => { await write(t, await answer(t)); await t.run(4000); await t.press('.modal .x'); await t.fits('the end'); } },
    [SECRET]: async t => {
      const [told, odd] = await t.eval(() => { const S = __sl.st, was = S.q, out = [[], []]; __sl.C.forEach(q => { S.q = q; const p = document.createElement('p'); p.innerHTML = [1, 2, 3].map(__sl.hintText).join(' '); if (new RegExp('\\b' + q.a + '\\b', 'i').test(p.textContent)) out[0].push(q.a); if (/\b(an?|the|your|you) the answer|[.!?] the answer/i.test(p.textContent.replace(/ The answer/g, ' It'))) out[1].push(q.a); }); S.q = was; return out; });
      t.same(told, [], 'answers that are in one of the first three hints'); t.same(odd, [], 'answers whose hints have a word too many before “the answer”, or no capital');
    },
  },
  breaks: [
    { name: 'a clue names its answer in its explanation', file: 'clues.js', find: 'is a game (of football, say)', put: 'is a game (as in a football match)', test: SECRET },
    { name: 'the article stays before “the answer”', find: '(?:[Aa]n?|[Tt]he) )?', put: '(?:xx) )?', test: SECRET },
    ...ownBreaks('K.Daily.due(st.day, st.done, ', 'st.t0', 'K.Daily.put(SLUG, '),
    { name: 'hints are not scored', find: 'score: win ? st.hints : null', put: 'score: win ? 0 : null', test: 'the right answer wins, scored by the hints used' },
    { name: 'the first hint underlines nothing', find: 'if (showDef && q.d) {', put: 'if (false) {', test: 'the right answer wins, scored by the hints used' },
    { name: 'any answer wins', find: "if (st.typed.join('') === letters(st.q.a))", put: 'if (true)', test: 'wrong answers cost nothing' },
    { name: 'the third wrong answer ends it', find: '  st.wrong++;', put: '  if (++st.wrong > 2) return finish(false);', test: 'wrong answers cost nothing' },
    { name: 'showing the answer counts as solved', find: 'st.hints = 5; finish(false);', put: 'st.hints = 5; finish(true);', test: 'showing the answer is a loss' },
    { name: 'the clue in progress is not kept', find: 'K.Daily.put(SLUG, {', put: '(() => {})({' },
    { name: 'unlimited counts for the day', find: "if (st.mode !== 'daily') return;\n  K.Daily", put: 'st.day = K.today(); K.Daily' },
    { name: 'the keys on the phone type nothing', find: 'else type(ch.toUpperCase()); });', put: '});', size: 'phone' },
  ],
};
