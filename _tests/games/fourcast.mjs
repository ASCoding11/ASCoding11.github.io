// Fourcast: four five-letter words at once, in nine guesses
import { EVE } from './_daily.mjs';
import { engine, engineKnown, engineBreaks, stats, shared } from './hunch.mjs';
const wrong = ['crane', 'moist', 'bulky', 'fudge', 'vapid', 'whelp', 'jumbo', 'tryst', 'zonal', 'epoxy', 'quirk', 'sheen', 'abbey', 'cocoa'];
const type = async (t, w) => { for (const c of [...w, 'Enter']) { if (t.touch) await t.press(c === 'Enter' ? '#kb [data-k=enter]' : `#kb [data-k=${c}]`); else await t.key(c); } await t.run(2500); };
const quick = async (t, w) => { await t.eval(w => __wg.type(w), w); await t.run(2500); }; // the same, by the hook
const others = t => t.eval(w => w.filter(x => !__wg.G.ans.includes(x) && !__wg.G.guesses.includes(x) && __wg.VALID.has(x)), wrong), answers = t => t.eval(() => __wg.G.ans);
const over = t => t.eval(() => [__wg.G.done, !!__wg.G.win]), day = t => t.eval(() => { const o = JSON.parse(localStorage['daily:fourcast']), d = o.days[20261220]; return [o.played, o.wins, o.streak, o.maxStreak, d.win, d.boards]; });
const yesterday = async t => { await t.eval(() => { localStorage['daily:fourcast'] = JSON.stringify({ v: 1, days: { 20261219: { done: true, win: true, score: 8, tries: 8, boards: 4 } }, played: 4, wins: 4, streak: 4, maxStreak: 4, last: '20261219', dist: { 8: 4 } }); }); await t.load(true); };
const BOARDS = 'a word you have found stops its board, the others go on, and the same word again costs nothing', NUMBERS = 'the Statistics window and the text to share have the right numbers';

export default {
  still: true, flags: { 'fourcast:seen': '1' },
  ready: () => window.__wg,
  playing: () => !__wg.G.done, now: () => [__wg.G.guesses, __wg.G.cur],
  start: t => t.press('#mFree'),
  play: async t => { for (const w of (await others(t)).slice(0, 2)) await type(t, w); },
  more: async t => type(t, (await others(t))[0]),
  restart: async t => { for (const w of await answers(t)) await quick(t, w); t.same(await over(t), [true, true], 'over and won after all four words'); await t.fits('the result'); await t.press('#playFree'); await t.needs(() => !__wg.G.done, 500, 'Unlimited did not start a new one'); },
  fresh: () => __wg.G.guesses.length === 0,
  toSave: async t => { for (const w of (await others(t)).slice(0, 2)) await quick(t, w); },
  saves: ['fourcast:free'], saved: () => (JSON.parse(localStorage['fourcast:free'] || '{}').g || []).concat(document.querySelector('#boards').textContent.replace(/\s/g, '')),

  rules: {
    'letters are marked right, repeats included': async t => {
      for (const [g, a, want] of [['crane', 'crane', 'hhhhh'], ['speed', 'abide', 'mmnmn'], ['allot', 'llama', 'nhnmm'], ['geese', 'elegy', 'nnhmm']]) t.same(await t.eval(([g, a]) => __wg.score(g, a).map(x => x[0]).join(''), [g, a]), want, `“${g}” when the word is “${a}”`);
    },
    'all four words win, and today counts once': async t => {
      await yesterday(t); const a = await answers(t); t.same([a.length, new Set(a).size], [4, 4], 'words, all different'); await type(t, (await others(t))[0]); for (const w of a.slice(0, 3)) await quick(t, w); t.same(await over(t), [false, false], 'over and won with three of the four words'); await type(t, a[3]);
      t.same(await over(t), [true, true], 'over and won with all four words'); t.same(await day(t), [5, 5, 5, 5, true, 4], 'the record after a win'); await t.load(true); t.same(await over(t), [true, true], 'over and won after opening the game again'); t.same(await day(t), [5, 5, 5, 5, true, 4], 'the record after opening the game again');
    },
    'nine guesses without all four lose, and end the streak': async t => {
      await yesterday(t); const a = await answers(t), w = await others(t); for (const x of [a[0], a[1], ...w.slice(0, 6)]) await quick(t, x); t.same(await over(t), [false, false], 'over and won after eight guesses'); await type(t, w[6]);
      t.same(await over(t), [true, false], 'over and won after nine guesses, two of them right'); t.same(await day(t), [5, 4, 0, 4, false, 2], 'the record after a loss');
    },
    'a word that is not in the list costs nothing': async t => { await type(t, 'zzzzz'); t.same(await t.eval(() => __wg.G.guesses.length), 0, 'guesses used'); },
    [BOARDS]: async t => {
      // every board marks a word against its own answer (counted out here for words without repeated letters), and so does each key, in its four corners
      const a = await answers(t), [w, w2] = await t.eval(() => [...__wg.VALID].filter(w => !__wg.G.ans.includes(w) && new Set(w).size === 5 && __wg.G.ans.every(a => [...w].some(c => a.includes(c))))), kind = (c, i, ans) => (ans[i] === c ? 'hit' : ans.includes(c) ? 'near' : 'miss');
      const rows = () => t.eval(() => [...document.querySelectorAll('.board')].map(b => [...b.querySelectorAll('.row')].filter(r => r.querySelector('.hit,.near,.miss')).map(r => [...r.children].map(e => ['hit', 'near', 'miss'].find(k => e.classList.contains(k))).join(' ')))), marks = x => a.map(ans => [...x].map((c, i) => kind(c, i, ans)).join(' '));
      await type(t, w); t.same(await rows(), marks(w).map(m => [m]), `the four boards after ${w}`); t.same(await t.eval(c => [...document.querySelectorAll(`#kb [data-k=${c}] .q i`)].map(e => e.className), w[0]), a.map(ans => kind(w[0], 0, ans)), `the four corners of the key ${w[0]}`);
      await type(t, a[1]); await type(t, w2); const now = await rows(); t.same(now.map(r => r.length), [3, 2, 3, 3], `words on each board after the second one was found, and ${w2}`); t.same(now[1][1], 'hit hit hit hit hit', 'the word that was found'); t.same(now.map(r => r[2]), marks(w2).map((m, b) => (b === 1 ? undefined : m)), `the marks of ${w2}`); t.same(await over(t), [false, false], 'over and won after one word of four');
      await type(t, w2); t.same(await t.eval(() => __wg.G.guesses.length), 3, 'guesses used after the same word again');
    },
    [NUMBERS]: async t => {
      await t.eval(([k, d]) => { localStorage[k] = JSON.stringify({ v: 1, days: { [d]: { done: true, win: true, score: 8, tries: 8, boards: 4 } }, played: 9, wins: 6, streak: 4, maxStreak: 7, last: d, dist: { 5: 1, 8: 5, x: 3 } }); }, ['daily:fourcast', EVE]); await t.load(true);
      // the words out of order: the first board falls on the fifth guess, the second on the second, the third on the sixth and the fourth on the third
      const a = await answers(t), [w, w2] = await others(t); for (const x of [w, a[1], a[3], w2, a[0]]) await quick(t, x); await type(t, a[2]); await t.needs(() => !document.querySelector('#stats').hidden, 3000, 'the Statistics window did not open by itself');
      t.same(await stats(t), { top: [10, 70, 5, 7], bars: [0, 1, 1, 0, 5, 0, 3], mine: 2 }, 'played, win %, streak, best streak, the wins by guesses and which is today’s'); const [head, ...rows] = await shared(t); t.check(/#\d+ 6\/9$/.test(head), 'the first line to share: ' + head); t.same(rows.slice(0, 2).map(r => r.match(/\d/g)), [['5', '2'], ['6', '3']], 'the guess each word fell on, in the text to share');
      await t.press('#playFree'); const b = await answers(t); for (const x of [b[2], ...(await others(t)).slice(0, 8)]) await quick(t, x); await t.needs(() => !document.querySelector('#stats').hidden, 3000, 'the Statistics window did not open after losing'); t.same((await t.eval(() => [...document.querySelectorAll('#result .word')].map(e => e.textContent))), b, 'the words, after losing'); const lost = await shared(t); t.check(/ X\/9$/.test(lost[0]), 'the first line to share after losing: ' + lost[0]); t.same(lost.slice(1, 3), ['🟥🟥', '1️⃣🟥'], 'the four boards to share after losing');
    },
    ...engine('fourcast', 9, others),
  },
  known: engineKnown,
  breaks: [
    { name: 'repeats are marked twice', find: "res[i]='near';left[guess[i]]--", put: "res[i]='near'", test: 'letters are marked right, repeats included' },
    { name: 'wins are not counted', find: 'if(G.win){o.wins++;', put: 'if(G.win){', test: 'all four words win, and today counts once' },
    { name: 'one word is enough', find: 'boards: 4, rows: 9, offset: 777, minWin: 4', put: 'boards: 1, rows: 9, offset: 777, minWin: 1', test: 'all four words win, and today counts once' },
    { name: 'a loss keeps the streak', find: 'else o.streak=0;', put: '', test: 'nine guesses without all four lose, and end the streak' },
    { name: 'any word goes', find: 'VALID.has(', put: 'VALID.size&&!!(', test: 'a word that is not in the list costs nothing' },
    { name: 'a found word does not stop its board', find: 'const s=solvedAt(b);return s>=0?s+1:ROWS}', put: 'return ROWS}', test: BOARDS },
    { name: 'the same word again costs a guess', find: 'if(G.guesses.indexOf(w)>=0&&BOARDS>1){', put: 'if(false){', test: BOARDS },
    { name: 'every board is marked against the first word', find: 'paintRow(b,r,G.guesses[r],score(G.guesses[r],G.ans[b]))', put: 'paintRow(b,r,G.guesses[r],score(G.guesses[r],G.ans[0]))', test: BOARDS },
    { name: 'the corners of a key all show the first word', find: 'const s=st[b][ch];', put: 'const s=st[0][ch];', test: BOARDS },
    { name: 'the text to share has the boards the wrong way round', find: "body=cell(0)+cell(1)+'\\n'+cell(2)+cell(3);", put: "body=cell(0)+cell(2)+'\\n'+cell(1)+cell(3);", test: NUMBERS },
    { name: 'the text to share counts from nought', find: 'num[s+1]', put: 'num[s]', test: NUMBERS },
    { name: 'the bars count one guess too many', find: 'const dk=G.win?String(tries)', put: 'const dk=G.win?String(tries+1)', test: NUMBERS },
    ...engineBreaks,
    { name: 'the game in progress is not kept', find: 'function saveProgress(){', put: 'function saveProgress(){return;' },
  ],
};
