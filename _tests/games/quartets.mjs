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
const words = t => t.eval(() => [...document.querySelectorAll('.tile')].map(e => e.textContent)), picked = t => t.eval(() => [...document.querySelectorAll('.tile.on')].map(e => e.textContent).sort());
const share = async (t, button) => { await t.eval(() => { navigator.clipboard.writeText = async s => { window.__copied = s; }; }); await t.press(button); return t.eval(() => { const s = window.__copied; window.__copied = ''; return s; }); };
const SHARE = 'the end and what you share show the colours of every guess in turn, and none of the words', NONE = 'a puzzle without a mistake counts as none, and the statistics open with it', MIX = 'Shuffle moves only the words: what you picked stays picked, a found group stays on top, and the order is kept', WAITS = 'the half-done puzzle of the day waits while you play unlimited ones';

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
    [SHARE]: async t => {
      const g = await groups(t), all = await words(t), no = (await t.text('.mode .seg button')).match(/#\d+/)[0]; await send(t, wrong(g, 0)); for (const i of [2, 0, 3, 1]) await send(t, g[i]);
      const want = ['🟨🟨🟨🟩', '🟦🟦🟦🟦', '🟨🟨🟨🟨', '🟪🟪🟪🟪', '🟩🟩🟩🟩']; t.same((await t.text('#endBox .grid')).split(' '), want, 'the guesses at the end');
      const s = await share(t, '#endBox .cta'); t.same(s.split('\n').filter(l => /[🟨🟩🟦🟪]/u.test(l)), want, 'the guesses in what is shared'); t.check(s.split('\n')[0].includes(no), `the puzzle is ${no}, what is shared says “${s.split('\n')[0]}”`); t.same(all.filter(w => s.includes(w)), [], 'words of the puzzle in what is shared');
      await t.needs(() => document.querySelector('.modal'), 4000, 'the statistics never opened'); t.same(await share(t, '.modal .cta'), s, 'what the statistics share, against the end');
    },
    [NONE]: { spec: fourInARow('quartets'), test: async t => {
      await solve(t); await t.run(2000); t.same(await t.eval(() => [...document.querySelectorAll('.modal .st4 b')].map(e => e.textContent)), ['7', '86', '5', '5'], 'played, won in a hundred, the streak and the longest');
      t.same(await t.eval(() => [...document.querySelectorAll('.modal .dist i')].map(e => e.textContent + (e.classList.contains('me') ? ' now' : ''))), ['1 now', '0', '0', '0', '0'], 'puzzles won with no mistake, one, two and three, and lost'); await counted(t, 'quartets', { ...WON, score: 0, tries: 4, dist: { 0: 1 } }, () => __qt.st.done && __qt.st.win);
    } },
    [MIX]: async t => {
      const g = await groups(t), two = [g[0][0], g[3][1]].sort(); await send(t, g[1]); await pick(t, two); const a = await words(t); await t.press('#shuffleBtn'); await t.run(500); const b = await words(t);
      t.check(a.join() !== b.join(), 'the words are where they were'); t.same([...b].sort(), [...a].sort(), 'the words after Shuffle'); t.same(await picked(t), two, 'the words that are picked after Shuffle'); const top = () => t.eval(() => [...document.querySelector('#board').children].findIndex(e => e.classList.contains('bar'))); t.same(await top(), 0, 'the place of the group you found');
      await t.load(true); t.same([await words(t), await top()], [b, 0], 'the words, and the place of the group, after opening the game again');
    },
    [WAITS]: async t => {
      const now = () => t.eval(() => [__qt.st.idx, __qt.st.guesses, __qt.st.solved, document.querySelector('#board').textContent, document.querySelectorAll('#lives i:not(.gone)').length]), g = await groups(t); await send(t, wrong(g, 0)); await send(t, g[2]); const a = await now();
      await mode(t, 'free'); const b = await now(); t.check(b[0] !== a[0], 'unlimited gives you the puzzle of the day'); t.same([b[1], b[4]], [[], 4], 'guesses and mistakes left in a new unlimited puzzle'); await send(t, wrong(await groups(t), 1)); await solve(t); await t.press('#endBox .ghost'); const c = await now(); t.check(c[0] !== b[0], 'the next unlimited puzzle is the same one'); t.same(c[1], [], 'guesses in the next one');
      await mode(t, 'daily'); t.same(await now(), a, 'the puzzle of the day after two unlimited ones');
    },
    'everything can be reached on a phone when it is over': { size: 'phone', test: async t => { await solve(t); await t.run(4000); await t.press('.modal .x'); await t.fits('the end'); } },
  },
  breaks: [
    ...ownBreaks('K.Daily.due(st.day, st.done, ', 'st.t0', 'K.Daily.put(SLUG, '),
    { name: 'a clicked button keeps the focus, and Enter', file: '../wordplay/kit.js', find: "bar.addEventListener('mousedown', function (e) { e.preventDefault(); });", put: '', test: 'Enter submits, whatever was clicked before' },
    { name: 'the page does not scroll to the Leaderboard', find: 'overflow-y:auto;background', put: 'background', size: 'phone', test: 'everything can be reached on a phone when it is over' },
    { name: 'a win is not counted', file: '../wordplay/kit.js', find: "store.set('daily:' + slug, o);\n      try", put: 'try', test: 'four groups found win, and count for the day and the streak' },
    { name: 'the streak starts again every day', file: '../wordplay/kit.js', find: 'o.streak > 0) o.streak++;', put: 'o.streak > 0) o.streak = 1;', test: 'four groups found win, and count for the day and the streak' },
    { name: 'a repeated guess costs a mistake', find: "{ S.toast('Already guessed!'); return; }", put: '{}', test: 'the fourth mistake loses, and a repeated guess is not one' },
    { name: 'unlimited counts for the day', find: "if (st.mode !== 'daily') return;\n  const m", put: 'st.day = K.today(); const m', test: 'an unlimited puzzle does not count for the day' },
    { name: 'what is shared gives the words away', find: 'gs.map(w => EMO[groupOf(p, w)])', put: 'gs', test: SHARE },
    { name: 'the last guess comes first', find: 'st.guesses.push(sel);', put: 'st.guesses.unshift(sel);', test: SHARE },
    { name: 'a puzzle without a mistake has no score', find: 'score: win ? m : null', put: 'score: win && m || null', test: NONE },
    { name: 'the statistics count wins without a mistake as nothing', file: '../wordplay/kit.js', find: 'if (res.dist != null)', put: 'if (+res.dist)', test: NONE },
    { name: 'the shuffled order is not kept', find: 'st.order = K.shuffle(st.order, Math.random); save();', put: 'st.order = K.shuffle(st.order, Math.random);', test: MIX },
    { name: 'Shuffle drops what you picked', find: 'st.order = K.shuffle(st.order, Math.random);', put: 'st.sel = []; st.order = K.shuffle(st.order, Math.random);', test: MIX },
    { name: 'coming back from unlimited starts the day again', find: "saved = K.store.get(SLUG + ':day', null);", put: "saved = st ? null : K.store.get(SLUG + ':day', null);", test: WAITS },
    { name: 'unlimited saves over the puzzle of the day', find: "if (st.mode !== 'daily') return;\n  K.Daily.put(SLUG, { day: st.day,", put: 'K.Daily.put(SLUG, { day: st.day || K.today(),', test: WAITS },
    { name: 'the puzzle in progress is not kept', find: 'K.Daily.put(SLUG, {', put: '(() => {})({' },
    { name: 'Submit is under the edge of a phone', find: '</head>', put: '<style>#submitBtn{position:fixed;top:900px}</style></head>', size: 'phone' },
  ],
};
