// Nearword, and what Warmer (warmer.mjs) shares with it: the same page (sem-data/sem.js) with another way to say how near a word is
import { night, nightBreaks, ownBreaks, TYPING } from './_daily.mjs';
const ROWS = ['qwertyuiop', 'asdfghjkl', '-zxcvbnm'];
export const guess = async (t, w) => {
  for (const c of w) { if (t.touch) { const r = ROWS.findIndex(x => x.includes(c)); await t.press(`.kb div:nth-child(${r + 1}) button:nth-child(${ROWS[r].indexOf(c) + 1})`); } else await t.key(c, 17); }
  if (t.touch) await t.press('.inrow .cta'); else await t.key('Enter', 17); await t.run(200);
};
export const word = (t, rank) => t.eval(r => { const g = window.__nw || window.__wm, P = g.P; while (P.words.hidden[P.top(r - 1)]) r++; return P.words.list[P.top(r - 1)]; }, rank);   // the word at this rank (or the next one the game shows)
export const outside = (t, lo, hi) => t.eval(([lo, hi]) => { const P = (window.__nw || window.__wm).P; return P.words.list.find((w, i) => { const f = P.info(i); return !f.exact && f.rank > lo && f.rank < hi && w.length < 7 && !P.words.hidden[i]; }); }, [lo, hi]);
const secret = t => t.eval(() => (window.__nw || window.__wm).P.word);
const yesterday = (t, slug, streak) => t.eval(([slug, n]) => { localStorage['daily:' + slug] = JSON.stringify({ v: 1, days: { 20261219: { done: true, win: true, score: 9, tries: 9 } }, played: 9, wins: 8, streak: n, maxStreak: 6, last: '20261219', dist: {} }); }, [slug, streak]);

export const semGame = (slug, hook) => {
  const js = f => (0, eval)(`(${f.toString().replaceAll('HOOK', hook).replaceAll('SLUG', slug)})`), day = t => t.eval(slug => { const o = JSON.parse(localStorage['daily:' + slug]), d = o.days[20261220] || {}; return [o.played, o.wins, o.streak, o.maxStreak, d.done, d.win, d.tries]; }, slug);
  return {
    still: true, flags: { [slug + ':seen']: '1' },
    ready: js(() => window.HOOK && HOOK.P),
    playing: js(() => HOOK.P && !HOOK.st.done && !document.querySelector('.modal')),
    now: js(() => [HOOK.st.mode, HOOK.st.g.map(x => x.w)]),
    play: async t => { await guess(t, await outside(t, 2000, 9000)); await guess(t, await word(t, 400)); await t.press('.acts button:nth-child(1)'); t.same(await t.eval(() => document.querySelectorAll('#list .g').length), 3, 'words in the list after two guesses and a hint'); await t.run(300); },
    more: async t => guess(t, await word(t, 90)),
    restart: async t => { await guess(t, await secret(t)); await t.fits('found'); await t.needs(() => document.querySelector('.modal'), 4000, 'the statistics did not open after the word was found'); await t.fits('statistics'); await t.press('.modal .x'); await t.press('.end .row button:nth-child(3)'); },
    fresh: js(() => HOOK.st.mode === 'free' && !HOOK.st.g.length && !document.querySelectorAll('#list .g').length),
    toSave: async t => { await guess(t, await word(t, 300)); await guess(t, await word(t, 700)); }, saves: [slug + ':day', slug + ':free', 'daily:' + slug],
    // the unlimited game in progress, and the daily one that was won
    saved: js(() => [HOOK.st.mode, document.querySelector('#list').textContent, localStorage['daily:SLUG']]), savedAt: async t => { t.check(await t.eval(js(() => HOOK.st.mode === 'daily' && HOOK.st.win)), 'the word of the day found before is not there any more'); await t.press('.seg button:nth-child(2)'); await t.needs(js(() => HOOK.P), 3000, 'Unlimited did not open'); await t.run(100); },

    rules: {
      ...night(slug, { box: 'input[enterkeyhint=go]', at: js(() => [HOOK.st.day, !!HOOK.st.done]), did: js(() => HOOK.st.g.map(x => x.w)), part: async t => guess(t, await outside(t, 2000, 9000)), win: async t => guess(t, await secret(t)) }),
      'finding the word counts once, with its streak': async t => {
        await yesterday(t, slug, 3); await t.load(true); await guess(t, await word(t, 40)); t.need(await t.eval(js(() => !HOOK.st.done)), 'a wrong word ended the game'); const w = await secret(t); await guess(t, w);
        t.same(await t.text('.end h2'), 'You found it: ' + w, 'the end card'); t.same(await day(t), [10, 9, 4, 6, true, true, 2], 'the record after finding it in two'); await t.load(true); t.same(await t.text('.end h2'), 'You found it: ' + w, 'the end card after opening the game again'); t.same(await day(t), [10, 9, 4, 6, true, true, 2], 'the record after opening the game again');
      },
      'giving up shows the word and ends the streak': async t => {
        await yesterday(t, slug, 3); await t.load(true); await guess(t, await word(t, 40)); await t.press('.acts button:nth-child(2)'); await t.press('.modal .ghost'); t.check(await t.eval(js(() => !HOOK.st.done)), 'Keep going gave up'); await t.press('.acts button:nth-child(2)'); await t.press('.modal .coral');
        t.same(await t.text('.end h2'), 'The word was ' + await secret(t), 'the end card'); t.same(await day(t), [10, 8, 0, 6, true, false, 1], 'the record after giving up');
      },
      'a hint is nearer than the best guess, and never the word itself': async t => {
        await guess(t, await word(t, 200)); let best = 200; for (let i = 0; i < 9; i++) { await t.press('.acts button:nth-child(1)'); const r = await t.eval(js(() => { const x = HOOK.st.g[HOOK.st.g.length - 1]; return [x.hint, x.info.rank, HOOK.st.done]; })); if (i < 5) t.check(r[1] < best, `hint ${i + 1} is at ${r[1]}, the best guess at ${best}`); t.need(r[0] && r[1] > 1 && !r[2], `hint ${i + 1} gave the word away`); best = Math.min(best, r[1]); }
      },
      'a word it does not know, or one you had, costs nothing': async t => {
        const w = await word(t, 60), n = () => t.eval(js(() => HOOK.st.g.length)); await guess(t, w); await guess(t, w); t.same([await n(), await t.text('#toast')], [1, 'You already guessed ' + w], 'guesses after the same word twice'); await guess(t, 'zzzqx'); t.same([await n(), await t.text('#toast')], [1, 'I don\'t know that word'], 'guesses after a word it does not know');
      },
    },
    breaks: [
      ...nightBreaks('../sem-data/sem.js'),
      { name: 'midnight takes away what you are typing', find: '&& !box.input.value) start', put: ') start', file: '../sem-data/sem.js', test: TYPING },
      ...ownBreaks('Daily.due(st.day, st.done, ', 'st.t0', 'Daily.put(SLUG, ', '../sem-data/sem.js'),
      { name: 'wins are not counted', file: '../sem-data/sem.js', find: 'if (res.win) o.wins++;', put: '', test: 'finding the word counts once, with its streak' },
      { name: 'giving up keeps the streak', file: '../sem-data/sem.js', find: 'else o.streak = 0;\n', put: '\n', test: 'giving up shows the word and ends the streak' },
      { name: 'a hint is the word itself', file: '../sem-data/sem.js', find: 'var wn = P.top(r - 1);', put: 'var wn = P.secret;', test: 'a hint is nearer than the best guess, and never the word itself' },
      { name: 'a word guessed twice counts twice', file: '../sem-data/sem.js', find: 'if (had) {', put: 'if (false) {', test: 'a word it does not know, or one you had, costs nothing' },
      { name: 'the game in progress is not kept', file: '../sem-data/sem.js', find: 'function save() {', put: 'function save() { return;' },
      { name: 'the keys on the phone do nothing', file: '../sem-data/sem.js', find: 'else if (input.value.length < 24) input.value += ch;', put: '', size: 'phone' },
    ],
  };
};

const G = semGame('nearword', '__nw');
G.rules['the nearest word is on top, with its rank and its colour'] = async t => {
  const a = await outside(t, 2000, 9000), b = await word(t, 400), c = await word(t, 50), r = await t.eval(l => l.map(w => __nw.P.info(__nw.P.words.num.get(w)).rank), [a, b, c]); await guess(t, b); await guess(t, a); await guess(t, c);
  t.same(await t.eval(() => [...document.querySelectorAll('#list .g')].map(e => [e.querySelector('.nm').textContent, e.querySelector('.rk').textContent.replace(',', ''), ['near', 'mid', 'far'].find(k => e.classList.contains(k))])), [[c, String(r[2]), 'near'], [b, String(r[1]), 'mid'], [a, '~' + r[0], 'far']], 'the list from the top'); t.same(await t.text('.info'), '3 guesses', 'guesses on screen');
};
G.rules['every day has a word of its own'] = async t => {
  const r = await t.eval(async () => { const S = Sem, n = new Set(), w = new Set(); for (let i = 0, k = S.today(); i < 60; i++, k = S.addDays(k, 1)) { const f = S.fileFor('nearword', k), P = await S.loadPuzzle(f); n.add(f); w.add(P.word); if (P.info(P.secret).rank !== 1 || f === S.fileFor('warmer', k)) return [k, P.word]; } return [n.size, w.size]; }); t.same(r, [60, 60], 'different files and words in the next 60 days');
};
G.breaks.push(
  { name: 'the furthest is on top', find: 'return a.info.rank - b.info.rank;', put: 'return b.info.rank - a.info.rank;', test: 'the nearest word is on top, with its rank and its colour' },
  { name: 'every word is green', find: "r <= 300 ? 'near'", put: "r <= 30000 ? 'near'", test: 'the nearest word is on top, with its rank and its colour' },
  { name: 'a word comes back within the month', file: '../sem-data/sem.js', find: '% COUNT];', put: '% 25];', test: 'every day has a word of its own' });
export default G;
