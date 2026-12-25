// Hunch: a five-letter word in six guesses
const wrong = ['crane', 'moist', 'bulky', 'fudge', 'vapid', 'whelp', 'jumbo'];
const type = async (t, w) => { for (const c of [...w, 'Enter']) { if (t.touch) await t.press(c === 'Enter' ? '#kb [data-k=enter]' : `#kb [data-k=${c}]`); else await t.key(c); } await t.run(2500); };
const others = t => t.eval(w => w.filter(x => x !== __wg.G.ans[0] && __wg.VALID.has(x)), wrong);

export default {
  still: true, flags: { 'hunch:seen': '1' },
  ready: () => window.__wg,
  playing: () => !__wg.G.done, now: () => [__wg.G.guesses, __wg.G.cur],
  start: t => t.press('#mFree'),
  play: async t => { for (const w of (await others(t)).slice(0, 2)) await type(t, w); },
  more: async t => type(t, (await others(t))[2]),
  restart: async t => { await type(t, await t.eval(() => __wg.G.ans[0])); await t.needs(() => __wg.G.done && __wg.G.win, 100, 'the right word did not win'); await t.press('#playFree'); await t.needs(() => !__wg.G.done, 500, 'New word did not start one'); },
  fresh: () => __wg.G.guesses.length === 0,
  toSave: async t => { for (const w of (await others(t)).slice(0, 2)) await type(t, w); },
  saves: ['hunch:free'], saved: () => JSON.parse(localStorage['hunch:free']).g.concat(document.querySelector('#boards').textContent.replace(/\s/g, '')),

  rules: {
    'letters are marked right, repeats included': async t => {
      const m = (g, a) => t.eval(([g, a]) => __wg.score(g, a).map(x => x[0]).join(''), [g, a]);
      for (const [g, a, want] of [['crane', 'crane', 'hhhhh'], ['speed', 'abide', 'mmnmn'], ['allot', 'llama', 'nhnmm'], ['geese', 'elegy', 'nnhmm'], ['moist', 'bulky', 'mmmmm']]) t.same(await m(g, a), want, `“${g}” when the word is “${a}”`);
    },
    'winning today counts once, with its streak': async t => {
      const w = await others(t), ans = await t.eval(() => __wg.G.ans[0]); await type(t, w[0]); t.need(await t.eval(() => !__wg.G.done), 'one wrong guess ended the game'); await type(t, ans);
      t.check(await t.eval(() => __wg.G.done && __wg.G.win), 'the right word did not win'); const day = () => t.eval(() => { const o = JSON.parse(localStorage['daily:hunch']); return [o.played, o.wins, o.streak, o.days[o.last].win, o.days[o.last].tries]; });
      t.same(await day(), [1, 1, 1, true, 2], 'the record after a win in two'); await t.load(true); t.check(await t.eval(() => __wg.G.done && __wg.G.win), 'the win was gone after opening the game again'); t.same(await day(), [1, 1, 1, true, 2], 'the record after opening the game again');
    },
    'six wrong words lose, and end the streak': async t => {
      await t.eval(() => { localStorage['daily:hunch'] = JSON.stringify({ v: 1, days: { 20261219: { done: true, win: true, score: 3, tries: 3 } }, played: 1, wins: 1, streak: 4, maxStreak: 4, last: '20261219', dist: { 3: 1 } }); }); await t.load(true);
      const w = await others(t); for (const x of w.slice(0, 5)) await type(t, x); t.need(await t.eval(() => !__wg.G.done), 'five wrong guesses ended the game'); await type(t, w[5]);
      t.same(await t.eval(() => [__wg.G.done, __wg.G.win]), [true, false], 'after six wrong words'); t.same(await t.eval(() => { const o = JSON.parse(localStorage['daily:hunch']); return [o.played, o.wins, o.streak, o.maxStreak]; }), [2, 1, 0, 4], 'the record after a loss');
      t.check((await t.text('#toast') + await t.text('#result')).toLowerCase().includes(await t.eval(() => __wg.G.ans[0])), 'the answer is not shown after losing');
    },
    'a word that is not in the list costs nothing': async t => { await type(t, 'zzzzz'); t.same(await t.eval(() => __wg.G.guesses.length), 0, 'guesses used'); },
  },
  breaks: [
    { name: 'repeats are marked twice', find: "res[i]='near';left[guess[i]]--", put: "res[i]='near'", test: 'letters are marked right, repeats included' },
    { name: 'wins are not counted', find: 'if(G.win){o.wins++;', put: 'if(G.win){', test: 'winning today counts once, with its streak' },
    { name: 'a loss keeps the streak', find: 'else o.streak=0;', put: '', test: 'six wrong words lose, and end the streak' },
    { name: 'any word goes', find: 'VALID.has(', put: 'VALID.size&&!!(', test: 'a word that is not in the list costs nothing' },
    { name: 'the game in progress is not kept', find: 'function saveProgress(){', put: 'function saveProgress(){return;' },
  ],
};
