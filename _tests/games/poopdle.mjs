// Poopdle: a word ladder down to POOP, one letter at a time
import { night, nightBreaks, ownBreaks, TAB, WEST } from './_daily.mjs';
const type = async (t, w) => { for (const c of w) { if (t.touch) await t.press(`#kb [data-k=${c}]`); else await t.key(c, 17); } if (t.touch) await t.press('#kb .go'); else await t.key('Enter', 17); await t.run(200); };
const quick = async (t, w) => { await t.eval(w => __pd.type(w), w); await t.run(100); }; // the same, by the hook
const path = t => t.eval(() => { const s = __pd.st; return __pd.L.path(s.words.at(-1), s.target).slice(1); });
// an everyday word one letter away that is not on the way
const aside = t => t.eval(() => { const s = __pd.st, w = s.words.at(-1), d = __pd.L.from(s.target).all; return __pd.L.neighbours(w).find(x => d[x] === d[w] && !s.words.includes(x)) || __pd.L.neighbours(w).find(x => d[x] > d[w] && !s.words.includes(x)); });
const finish = async t => { const p = await path(t); for (const w of p.slice(0, -1)) await quick(t, w); t.need(await t.eval(() => !__pd.st.done), 'it ended before the goal'); await type(t, p.at(-1)); };
const yesterday = async t => { await t.eval(() => { localStorage['daily:poopdle'] = JSON.stringify({ v: 1, days: { 20261219: { done: true, win: true, score: 0, tries: 5 } }, played: 3, wins: 3, streak: 3, maxStreak: 3, last: '20261219', dist: { 0: 3 } }); }); await t.load(true); };
const day = t => t.eval(() => { const o = JSON.parse(localStorage['daily:poopdle']), d = o.days[20261220]; return [o.played, o.wins, o.streak, d.win, d.score]; }), used = t => t.eval(() => [__pd.st.words.length - 1, __pd.st.moves]);

export default {
  still: true, flags: { 'poopdle:seen': '1' },
  ready: () => window.__pd && __pd.st,
  playing: () => !__pd.st.done && !document.querySelector('.modal'),
  now: () => [__pd.st.mode, __pd.st.start, __pd.st.words, __pd.st.moves, __pd.st.hints],
  play: async t => { await type(t, (await path(t))[0]); await type(t, await aside(t)); t.same(await used(t), [2, 2], 'words and moves after typing two'); },
  more: async t => { await t.press('#hintBtn'); await t.run(100); },
  restart: async t => { await finish(t); await t.run(300); await t.fits('the end card'); await t.needs(() => document.querySelector('.modal'), 4000, 'the statistics did not open after a win'); await t.fits('the statistics'); await t.press('.modal .x'); await t.press('#endBox .row button:nth-child(2)'); },
  fresh: () => __pd.st.mode === 'free' && __pd.st.words.length === 1 && __pd.st.moves === 0,
  toSave: async t => { await quick(t, (await path(t))[0]); await t.press('.seg button:nth-child(1)'); await t.run(200); }, saves: ['poopdle:day', 'poopdle:free', 'daily:poopdle'], saved: () => [document.querySelector('#ladder').textContent, localStorage['daily:poopdle'], JSON.parse(localStorage['poopdle:free'] || '{}').words],

  rules: {
    ...night('poopdle', { at: () => [__pd.st.day, !!__pd.st.done], did: () => [__pd.st.words, __pd.st.moves], part: async t => type(t, (await path(t))[0]), win: finish }),
    'the Ranked switch is in the statistics, and stays there': async t => {
      const mode = () => t.eval(() => localStorage['ranked:v1'] || '{}'); await t.press('#statsBtn'); await t.press('.modal #brlb-ranked button:nth-child(2)'); t.same(await mode(), '{"poopdle":0}', 'the choice after pressing Unranked in the statistics'); await t.press('.modal .x');
      t.check(!await t.seen('#brlb-open'), 'the Leaderboard row stayed on the screen after the statistics closed'); await t.press('#statsBtn'); await t.press('.modal #brlb-ranked button:nth-child(1)'); t.same(await mode(), '{}', 'the choice after pressing Ranked the second time the statistics are open');
    },
    'a ladder in par wins, and today counts once': async t => {
      await yesterday(t); const par = await t.eval(() => __pd.st.par); t.same((await path(t)).length, par, 'the steps of a shortest ladder'); await finish(t);
      t.same(await t.text('#endBox h2'), 'Par! Perfect ladder', 'the end card'); t.same(await day(t), [4, 4, 4, true, 0], 'the record after a ladder in par'); await t.load(true); t.same(await t.text('#endBox h2'), 'Par! Perfect ladder', 'the end card after opening the game again'); t.same(await day(t), [4, 4, 4, true, 0], 'the record after opening the game again');
    },
    'a step is a real word with one letter changed': async t => {
      const [s, far, two] = await t.eval(() => { const w = __pd.st.start, n = (a, b) => [...a].filter((c, i) => c !== b[i]).length; return [w, __pd.L.ALL.find(x => n(x, w) === 4), __pd.L.ALL.find(x => n(x, w) === 2)]; }), step = (await path(t))[0], not = s.slice(0, 3) + 'q';
      for (const [w, why] of [[not, "isn't in the word list"], [far, '4'], [two, '2'], [s, 'the word you']]) { await type(t, w); t.check((await t.text('#toast')).replace('’', "'").includes(why), `“${w}” after “${s}”: it said “${await t.text('#toast')}”`); t.same(await used(t), [0, 0], `words and moves after “${w}”`); await t.eval(() => { for (let i = 0; i < 4; i++) __pd.key('Backspace'); }); }
      await type(t, step); await type(t, s); t.same(await used(t), [1, 1], 'words and moves after going back to a word already used');
    },
    'undo goes back a word, but the move still counts': async t => { await type(t, await aside(t)); await t.press('#undoBtn'); t.same(await used(t), [0, 1], 'words and moves after undo'); await finish(t); t.same(await t.text('#endBox h2'), 'Made it, one over par', 'the end card'); t.same(await day(t), [1, 1, 1, true, 1], 'the record, one move over par'); },
    'giving up takes two presses, shows a ladder and ends the streak': async t => {
      await yesterday(t); const p = await path(t); await t.press('#giveBtn'); t.check(await t.eval(() => !__pd.st.done), 'one press gave up'); await t.press('#giveBtn'); await t.run(200); t.check((await t.text('#endBox')).toLowerCase().includes(p.join(' → ')), 'the way there is not shown'); t.same(await day(t), [4, 3, 0, false, null], 'the record after giving up');
    },
    'par is the fewest steps there can be, every day': async t => {
      const r = await t.eval(() => { const W = new Set(__pd.L.ALL), d = { poop: 0 }, q = ['poop'], bad = []; for (const w of q) for (let i = 0; i < 4; i++) for (const c of 'abcdefghijklmnopqrstuvwxyz') { const x = w.slice(0, i) + c + w.slice(i + 1); if (W.has(x) && !(x in d)) { d[x] = d[w] + 1; q.push(x); } }
        const l = []; for (let n = 50; n < 150; n++) { const s = __pd.L.daily(n); l.push(s); if (d[s] !== (__pd.L.path(s, 'poop') || []).length - 1 || d[s] !== __pd.L.from('poop').all[s] || d[s] < 4 || d[s] > 8) bad.push(s); } return [bad, new Set(l).size]; }); t.same(r, [[], 100], 'start words with a wrong par in 100 days, and how many differ');
    },
    'a hint names the letter to change, then gives the word, and both count': async t => {
      const row = () => t.eval(() => { const b = [...document.querySelectorAll('.rw.cur .t')]; return { word: b.map(x => x.textContent).join('').toLowerCase(), typed: b.filter(x => x.classList.contains('typed')).length, lit: b.map((x, i) => (x.classList.contains('cue') ? i + 1 : 0)).filter(Boolean).join() }; }), said = async () => (await t.text('#hintLine')).replace(/\D/g, '');
      const { start, par } = await t.eval(() => ({ start: __pd.st.start, par: __pd.st.par })); await t.press('#hintBtn'); const one = await row(); t.same([one.word, one.typed, one.lit.length], [start, 0, 1], 'the word on the row, letters filled in and letters lit after the first hint'); t.same(await said(), one.lit, 'the letter the hint names, and the one lit');
      await t.load(true); t.same([await row(), await said()], [one, one.lit], 'the hint after opening the game again'); await t.press('#hintBtn'); const two = await row(); t.same([...two.word].map((c, i) => (c !== start[i] ? i + 1 : 0)).filter(Boolean).join(), one.lit, `the letters changed in “${two.word}”, the word the second hint gives after “${start}”`);
      t.same(await used(t), [0, 0], 'words and moves before Enter'); await t.key('Enter', 17); t.same([await used(t), (await path(t)).length], [[1, 1], par - 1], 'words and moves after Enter, and the steps left on a shortest ladder'); await finish(t); await t.load(true); t.check((await t.text('#endBox')).includes('with 2 hints'), 'the end card after two hints says: ' + await t.text('#endBox'));
    },
    'Unlimited keeps a ladder of its own, and never counts as the day’s': async t => {
      const now = () => t.eval(() => [__pd.st.mode, __pd.st.start, __pd.st.words.length - 1, __pd.st.moves]), go = async n => { await t.press(`.seg button:nth-child(${n})`); await t.run(100); }, record = () => t.eval(() => localStorage['daily:poopdle'] || '');
      await yesterday(t); await type(t, (await path(t))[0]); const daily = await now(); await go(2); t.same((await now()).filter((_, i) => i !== 1), ['free', 0, 0], 'the mode, words and moves of a new Unlimited ladder'); await type(t, (await path(t))[0]); await type(t, (await path(t))[0]); const free = await now(); t.same(free.slice(2), [2, 2], 'words and moves in Unlimited after two steps');
      await go(1); t.same(await now(), daily, 'the day’s ladder after some Unlimited'); await go(2); t.same(await now(), free, 'the Unlimited ladder after going back to the day’s'); await t.load(true); t.same(await now(), daily, 'the day’s ladder after opening the game again'); await go(2); t.same(await now(), free, 'the Unlimited ladder after opening the game again');
      const had = await record(); await finish(t); await t.run(2500); t.same(await t.eval(() => [__pd.st.win, !!document.querySelector('.modal')]), [true, false], 'the Unlimited ladder won, and the day’s statistics opened for it'); t.same(await record(), had, 'the record of the days after winning in Unlimited'); await go(1); t.same(await now(), daily, 'the day’s ladder after winning in Unlimited');
    },
    'Unlimited can ask for any word as the goal, and that word wins': async t => {
      const drawn = () => t.eval(() => [...document.querySelectorAll('#ladder .rw:last-child .t')].map(x => x.textContent).join('').toLowerCase()), press = async n => { await t.press(`#endBox .acts button:nth-child(${n})`); await t.run(100); };
      const goals = async () => { const g = []; for (let i = 0; i < 6; i++) { g.push(await drawn()); await press(2); } return g; }, others = g => new Set(g.filter(w => w !== 'poop')).size;
      await t.press('.seg button:nth-child(2)'); let g = await goals(); t.same(g.join(' '), 'poop poop poop poop poop poop', 'the goals of six new words before choosing'); await press(1); g = await goals(); t.check(others(g) > 2, 'the goals of six new words with any word chosen: ' + g);
      for (let i = 0; i < 9 && await drawn() === 'poop'; i++) await press(2); const goal = await drawn(); t.need(goal !== 'poop', 'ten new words in a row all had POOP as their goal'); await finish(t); t.same(await t.eval(() => [__pd.st.done, __pd.st.win, __pd.st.words.at(-1)]), [true, true, goal], `the ladder over, won, and its last word, with “${goal}” as the goal`);
      await t.load(true); await t.press('.seg button:nth-child(2)'); g = await goals(); t.check(others(g) > 2, 'the goals of six new words after opening the game again: ' + g); await press(1); g = await goals(); t.same(others(g), 0, 'goals other than POOP after choosing POOP again: ' + g);
    },
    'Share shows a square for every move but no words, and the statistics add the day': async t => {
      const stats = async () => { const r = await t.eval(() => [[...document.querySelectorAll('.st4 b')].map(b => +b.textContent), [...document.querySelectorAll('.dist i')].map(b => +b.textContent), [...document.querySelectorAll('.dist i')].findIndex(b => b.classList.contains('me'))]); await t.press('.modal .x'); return r; };
      await yesterday(t); await t.press('#statsBtn'); const before = await stats(); t.same(before, [[3, 100, 3, 3], [3, 0, 0, 0, 0, 0, 0], -1], 'played, win %, streaks, the bars and the bar lit, before today');
      // the squares worked out from how far each word is from the goal: one beside the way, undo, then the way there
      const far = await t.eval(w => { const d = __pd.L.from(__pd.st.target).all; return [d[__pd.st.start], d[w]]; }, await aside(t)), steps = (await path(t)).length; await type(t, await aside(t)); await t.press('#undoBtn'); await finish(t); const words = await t.eval(() => __pd.st.words.slice(0, -1));
      await t.needs(() => document.querySelector('.modal'), 4000, 'the statistics did not open after a win'); t.same(await stats(), [[4, 100, 4, 4], [3, 1, 0, 0, 0, 0, 0], 1], 'played, win %, streaks, the bars and the bar lit, after a win one over par');
      await t.eval(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: x => { window.__copied = x; return Promise.resolve(); } } }); }); await t.press('#endBox .cta'); const text = await t.eval(() => window.__copied || ''), line = text.split('\n');
      t.same(line[1], (far[1] > far[0] ? '🟥' : '🟨') + '↩️' + '🟩'.repeat(steps - 1) + '💩', 'the squares copied by Share'); t.check(line[0].includes(String(steps + 1)), `${steps + 1} moves are not in “${line[0]}”`); t.same(words.filter(w => new RegExp('\\b' + w + '\\b', 'i').test(text)), [], 'words of the ladder given away in: ' + text);
    },
  },
  breaks: [
    ...nightBreaks(),
    ...ownBreaks('Daily.due(st.day, st.done, ', 'st.t0'),
    { name: 'an old tab saves over the new day\'s puzzle', find: 's.day > st.day && s.day <= today()) return;', put: 'false) return;', test: TAB },
    { name: 'today\'s puzzle is not kept after one from a day still to come', find: 's.day > st.day && s.day <= today()) return;', put: 's.day > st.day) return;', test: WEST },
    { name: 'the Ranked switch is nowhere to be found', find: "openModal.querySelector('.box').appendChild(lb); lb.hidden = false;", put: '', test: 'the Ranked switch is in the statistics, and stays there' },
    { name: 'the switch is lost once the statistics close', find: 'lb.hidden = true; document.body.appendChild(lb);', put: 'lb.hidden = true;', test: 'the Ranked switch is in the statistics, and stays there' },
    { name: 'a finished day starts again', find: 's.done = !!o.done; s.win = !!o.win;', put: '', test: 'a ladder in par wins, and today counts once' },
    { name: 'wins are not counted', find: 'if (res.win) o.wins++;', put: '', test: 'a ladder in par wins, and today counts once' },
    { name: 'any word goes', find: "if (!L.isWord(w)) {", put: 'if (false) {', test: 'a step is a real word with one letter changed' },
    { name: 'two letters may change', find: 'if (d !== 1) {', put: 'if (d > 2) {', test: 'a step is a real word with one letter changed' },
    { name: 'undo gives the move back', find: 'st.words.pop();', put: 'st.words.pop(); st.moves--;', test: 'undo goes back a word, but the move still counts' },
    { name: 'giving up keeps the streak', find: 'else o.streak = 0;', put: '', test: 'giving up takes two presses, shows a ladder and ends the streak' },
    { name: 'par is one too many', file: 'ladder.js', find: 'd[x] = d[w] + 1; q.push(x);', put: 'd[x] = d[w] + (w === t ? 2 : 1); q.push(x);', test: 'par is the fewest steps there can be, every day' },
    { name: 'a hint leads off the way', find: 'const best = nx[0];', put: 'const best = L.neighbours(c).find((w) => nx.indexOf(w) < 0);', test: 'a hint names the letter to change, then gives the word, and both count' },
    { name: 'the hint names another letter than the one to change', find: 'st.cue = { at: st.words.length, pos: pos,', put: 'st.cue = { at: st.words.length, pos: 3 - pos,', test: 'a hint names the letter to change, then gives the word, and both count' },
    { name: 'the hint is gone after opening the game again', find: 'o.cue.at === s.words.length ? o.cue : null;', put: 'false ? o.cue : null;', test: 'a hint names the letter to change, then gives the word, and both count' },
    { name: 'the first hint is free', find: "word: '' }; st.hints++;", put: "word: '' };", test: 'a hint names the letter to change, then gives the word, and both count' },
    { name: 'an Unlimited win counts as the day\'s', find: "  if (st.mode === 'daily') {\n    const over", put: '  if (true) {\n    const over', test: 'Unlimited keeps a ladder of its own, and never counts as the day’s' },
    { name: 'Unlimited starts again every time', find: 'if (!newOne && o && !o.done &&', put: 'if (false && o && !o.done &&', test: 'Unlimited keeps a ladder of its own, and never counts as the day’s' },
    { name: 'any word still means POOP', find: 'if (freeAny) p = L.randomPair(r);', put: 'if (false) p = L.randomPair(r);', test: 'Unlimited can ask for any word as the goal, and that word wins' },
    { name: 'only POOP can win', find: 'if (w === st.target) finish(true);', put: 'if (w === L.TARGET) finish(true);', test: 'Unlimited can ask for any word as the goal, and that word wins' },
    { name: 'the kind of goal is not kept', find: "store.set(SLUG + ':any', freeAny);", put: '', test: 'Unlimited can ask for any word as the goal, and that word wins' },
    { name: 'Share leaves out an undo', find: "st.log.push('u');", put: '', test: 'Share shows a square for every move but no words, and the statistics add the day' },
    { name: 'the statistics leave the day out of the bars', find: 'if (res.dist != null) o.dist[res.dist]', put: 'if (false) o.dist[res.dist]', test: 'Share shows a square for every move but no words, and the statistics add the day' },
    { name: 'the ladder is not kept', find: '  store.set(SLUG + \':\' + (st.mode', put: '  if (0) store.set(SLUG + \':\' + (st.mode' },
    { name: 'the keys on the phone do nothing', find: "b.addEventListener('click', () => key(", put: "b.addEventListener('click', () => (() => {})(", size: 'phone' },
  ],
};
