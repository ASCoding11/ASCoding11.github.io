// Fourcast: four five-letter words at once, in nine guesses
const wrong = ['crane', 'moist', 'bulky', 'fudge', 'vapid', 'whelp', 'jumbo', 'tryst', 'zonal', 'epoxy', 'quirk', 'sheen', 'abbey', 'cocoa'];
const type = async (t, w) => { for (const c of [...w, 'Enter']) { if (t.touch) await t.press(c === 'Enter' ? '#kb [data-k=enter]' : `#kb [data-k=${c}]`); else await t.key(c); } await t.run(2500); };
const quick = async (t, w) => { await t.eval(w => __wg.type(w), w); await t.run(2500); }; // the same, by the hook
const others = t => t.eval(w => w.filter(x => !__wg.G.ans.includes(x) && !__wg.G.guesses.includes(x) && __wg.VALID.has(x)), wrong), answers = t => t.eval(() => __wg.G.ans);
const over = t => t.eval(() => [__wg.G.done, !!__wg.G.win]), day = t => t.eval(() => { const o = JSON.parse(localStorage['daily:fourcast']), d = o.days[20261220]; return [o.played, o.wins, o.streak, o.maxStreak, d.win, d.boards]; });
const yesterday = async t => { await t.eval(() => { localStorage['daily:fourcast'] = JSON.stringify({ v: 1, days: { 20261219: { done: true, win: true, score: 8, tries: 8, boards: 4 } }, played: 4, wins: 4, streak: 4, maxStreak: 4, last: '20261219', dist: { 8: 4 } }); }); await t.load(true); };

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
  },
  breaks: [
    { name: 'repeats are marked twice', find: "res[i]='near';left[guess[i]]--", put: "res[i]='near'", test: 'letters are marked right, repeats included' },
    { name: 'wins are not counted', find: 'if(G.win){o.wins++;', put: 'if(G.win){', test: 'all four words win, and today counts once' },
    { name: 'one word is enough', find: 'boards: 4, rows: 9, offset: 777, minWin: 4', put: 'boards: 1, rows: 9, offset: 777, minWin: 1', test: 'all four words win, and today counts once' },
    { name: 'a loss keeps the streak', find: 'else o.streak=0;', put: '', test: 'nine guesses without all four lose, and end the streak' },
    { name: 'any word goes', find: 'VALID.has(', put: 'VALID.size&&!!(', test: 'a word that is not in the list costs nothing' },
    { name: 'the game in progress is not kept', find: 'function saveProgress(){', put: 'function saveProgress(){return;' },
  ],
};
