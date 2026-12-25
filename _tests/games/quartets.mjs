// Quartets: sixteen words, four groups of four, four mistakes
import { seen, fourInARow, WON, LOST, counted, untouched, help, mode, night, ownBreaks } from './_daily.mjs';
const groups = t => t.eval(() => __qt.groups().map(g => g[1]));
const pick = async (t, words) => {
  if (await t.eval(() => __qt.st.sel.length)) await t.press('#clearBtn');
  for (const w of words) await t.press(`#board > :nth-child(${1 + await t.eval(w => [...document.querySelector('#board').children].findIndex(e => e.textContent === w), w)})`);
};
const send = async (t, words, key) => { await pick(t, words); if (key) await t.key(key); else await t.press('#submitBtn'); await t.run(1100); };
const solve = async t => { for (const g of await groups(t)) await send(t, g); };
const wrong = (g, i) => [g[0][0], g[0][1], g[0][2], g[1][i]];
const left = t => t.eval(() => document.querySelectorAll('#lives i:not(.gone)').length);

export default {
  still: true, flags: seen('quartets'),
  ready: () => window.__qt,
  playing: () => !__qt.st.done, now: () => [__qt.st.guesses, __qt.st.solved, __qt.st.sel],
  play: async t => { const g = await groups(t); await send(t, wrong(g, 0)); await send(t, g[0]); },
  ...help, more: async t => send(t, (await groups(t))[2]),
  restart: async t => { await mode(t, 'free'); await solve(t); await t.needs(() => __qt.st.done && __qt.st.win, 100, 'four groups found did not win'); await t.press('#endBox .ghost'); },
  fresh: () => __qt.st.mode === 'free' && !__qt.st.guesses.length && document.querySelectorAll('.tile').length === 16,
  toSave: t => mode(t, 'daily'),
  saves: ['quartets:day'], saved: () => [__qt.st.guesses.length, __qt.st.solved, __qt.st.mistakes, document.querySelector('#board').textContent, document.querySelectorAll('#lives i:not(.gone)').length],

  rules: {
    ...night('quartets', { at: () => [__qt.st.day, !!__qt.st.done], did: () => [__qt.st.guesses, __qt.st.solved], part: async t => send(t, (await groups(t))[0]), win: async t => { for (const g of (await groups(t)).slice(1)) await send(t, g); } }),
    'four groups found win, and count for the day and the streak': { spec: fourInARow('quartets'), test: async t => {
      const g = await groups(t); await send(t, wrong(g, 0), 'Enter'); t.same(await t.text('#toast.on'), 'One away…', 'three of a group and one other'); t.same(await left(t), 3, 'mistakes left on screen');
      for (const x of g) { t.need(await t.eval(() => !__qt.st.done), 'it ended before the last group'); await send(t, x, 'Enter'); }
      t.same(await t.text('#endBox h2'), 'Great work!', 'the words at the end'); await counted(t, 'quartets', { ...WON, score: 1, tries: 5, dist: { 1: 1 } }, () => document.querySelector('#endBox h2').textContent === 'Great work!');
    } },
    'the fourth mistake loses, and a repeated guess is not one': { spec: fourInARow('quartets'), test: async t => {
      const g = await groups(t); await send(t, wrong(g, 0)); await send(t, wrong(g, 0)); t.same(await t.text('#toast.on'), 'Already guessed!', 'the same four words again'); await send(t, wrong(g, 1)); await send(t, wrong(g, 2));
      t.same(await t.eval(() => [__qt.st.done, __qt.st.mistakes]), [false, 3], 'after three different mistakes'); await send(t, wrong(g, 3)); await t.run(4500);
      t.same([await t.text('#endBox h2'), await t.eval(() => document.querySelectorAll('#board .bar').length)], ['Out of mistakes', 4], 'the words at the end, and how many groups are shown');
      await counted(t, 'quartets', { ...LOST, score: null, tries: 4, dist: { X: 1 } }, () => document.querySelector('#endBox h2').textContent === 'Out of mistakes');
    } },
    'an unlimited puzzle does not count for the day': { spec: fourInARow('quartets'), test: t => untouched(t, 'quartets', async () => { await mode(t, 'free'); await solve(t); t.check(await t.eval(() => __qt.st.win), 'four groups found did not win'); await t.run(2000); }) },
    'Enter submits, whatever was clicked before': async t => {
      const g = await groups(t); await t.press('#helpBtn'); await t.press('.modal .x'); await send(t, g[0], 'Enter'); t.check(!await t.seen('.modal'), 'after closing How to play, Enter opens it again');
      await t.load(true); await mode(t, 'free'); const q = await t.eval(() => __qt.st.idx); await send(t, (await groups(t))[0], 'Enter'); t.check(await t.eval(q => __qt.st.idx === q, q), 'after a click on Unlimited, Enter throws the puzzle away and starts another');
    },
    'everything can be reached on a phone when it is over': { size: 'phone', test: async t => { await solve(t); await t.run(4000); await t.press('.modal .x'); await t.fits('the end'); } },
  },
  breaks: [
    ...ownBreaks('K.Daily.due(st.day, st.done, ', 'st.t0', 'K.Daily.put(SLUG, '),
    { name: 'a clicked button keeps the focus, and Enter', file: '../wordplay/kit.js', find: "bar.addEventListener('mousedown', function (e) { e.preventDefault(); });", put: '', test: 'Enter submits, whatever was clicked before' },
    { name: 'the page does not scroll to the Leaderboard', find: 'overflow-y:auto;background', put: 'background', size: 'phone', test: 'everything can be reached on a phone when it is over' },
    { name: 'a win is not counted', file: '../wordplay/kit.js', find: "store.set('daily:' + slug, o);\n      try", put: 'try', test: 'four groups found win, and count for the day and the streak' },
    { name: 'the streak starts again every day', file: '../wordplay/kit.js', find: 'o.streak > 0) ? o.streak + 1 : 1', put: 'o.streak > 0) ? 1 : 1', test: 'four groups found win, and count for the day and the streak' },
    { name: 'a repeated guess costs a mistake', find: "{ S.toast('Already guessed!'); return; }", put: '{}', test: 'the fourth mistake loses, and a repeated guess is not one' },
    { name: 'unlimited counts for the day', find: "if (st.mode !== 'daily') return;\n  const m", put: 'st.day = K.today(); const m', test: 'an unlimited puzzle does not count for the day' },
    { name: 'the puzzle in progress is not kept', find: 'K.Daily.put(SLUG, {', put: '(() => {})({' },
    { name: 'Submit is under the edge of a phone', find: '</head>', put: '<style>#submitBtn{position:fixed;top:900px}</style></head>', size: 'phone' },
  ],
};
