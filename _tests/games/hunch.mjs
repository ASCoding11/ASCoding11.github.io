// Hunch: a five-letter word in six guesses. (Fourcast runs on the same engine and takes its Unlimited and midnight rules from here)
import { TODAY, EVE, fourInARow, untouched, night, BEGUN, FRESH, TAB, LONG, MISSED, WEST } from './_daily.mjs';
const wrong = ['crane', 'moist', 'bulky', 'fudge', 'vapid', 'whelp', 'jumbo'];
const type = async (t, w) => { for (const c of [...w, 'Enter']) { if (t.touch) await t.press(c === 'Enter' ? '#kb [data-k=enter]' : `#kb [data-k=${c}]`); else await t.key(c); } await t.run(2500); };
const others = t => t.eval(w => w.filter(x => x !== __wg.G.ans[0] && __wg.VALID.has(x)), wrong);
const answers = t => t.eval(() => [...__wg.G.ans]), guesses = t => t.eval(() => __wg.G.guesses), over = t => t.eval(() => [__wg.G.done, !!__wg.G.win]), clear = async t => { for (let i = 0; i < 5; i++) await t.key('Backspace'); };
const close = t => t.press('.modal:not([hidden]) .x'), hardOn = t => t.eval(() => document.querySelector('#hardSw').getAttribute('aria-checked'));
// what the Statistics window says: played, win %, streak, best streak, then wins by guesses with today's row marked, then the text that Share copies
export const stats = t => t.eval(() => ({ top: ['sPlayed', 'sPct', 'sStreak', 'sMax'].map(i => +document.getElementById(i).textContent), bars: [...document.querySelectorAll('#dist .dr')].map(r => +r.querySelector('i').textContent), mine: [...document.querySelectorAll('#dist .dr')].findIndex(r => r.classList.contains('me')) }));
export const shared = async t => { await t.eval(() => { navigator.clipboard.writeText = s => { window.__copied = s; return Promise.resolve(); }; }); await t.press('#share'); return (await t.eval(() => window.__copied || '')).split('\n'); };
export const FREE = 'an Unlimited loss leaves the half-done puzzle of the day and the streak alone', STROKE = 'the last word on the stroke of midnight counts for its own day, and the streak goes on', KEEPS = 'a puzzle half done at midnight can still be finished', AGAIN = 'Unlimited has a new puzzle once the last one is over';
// half a minute before midnight, by a player who won yesterday, four in a row
const late = slug => ({ ...fourInARow(slug), date: '2026-12-20T23:59:30-05:00' }), record = (t, slug) => t.eval(k => { const o = JSON.parse(localStorage[k]); return [Object.keys(o.days).filter(d => o.days[d].win).sort(), o.played, o.wins, o.streak, o.last]; }, 'daily:' + slug), SAYS = 'the days won, played, wins, the streak and the last day';
export const engine = (slug, rows, others) => ({
  ...night(slug, {
    field: 'd', at: () => [__wg.G.day, !!__wg.G.done], did: () => __wg.G.guesses,
    part: async t => type(t, (await others(t))[0]), win: async t => { for (const w of await answers(t)) await type(t, w); },
  }),
  [FREE]: { spec: fourInARow(slug), test: async t => {
    const [w] = await others(t); await type(t, w); const day = await answers(t);
    await untouched(t, slug, async () => { await t.press('#mFree'); t.same(await guesses(t), [], 'the guesses on an Unlimited puzzle'); for (const x of (await others(t)).slice(0, rows)) await type(t, x); t.same(await over(t), [true, false], 'over and won after only wrong words'); });
    const was = await answers(t); await t.press('#playFree'); t.same([await over(t), await guesses(t)], [[false, false], []], 'over and won, and the guesses, after asking for new words'); t.check(JSON.stringify(await answers(t)) !== JSON.stringify(was), 'the new Unlimited puzzle is the one that was just lost');
    await t.press('#mDaily'); t.same([await answers(t), await guesses(t)], [day, [w]], 'the puzzle of the day after an Unlimited one'); await t.load(true); t.same([await answers(t), await guesses(t)], [day, [w]], 'the puzzle of the day after opening the game again');
  } },
  [STROKE]: { spec: late(slug), test: async t => {
    const a = await answers(t), last = a.pop(); for (const w of a) await type(t, w); for (const c of last) await t.key(c); await t.needs(() => Date.now() % 60000 > 59500, 40000, 'midnight never came near'); await t.key('Enter'); await t.run(6000);
    t.same(await record(t, slug), [[EVE, TODAY], 7, 6, 5, TODAY], SAYS); if (await t.seen('.modal:not([hidden]) .x')) await close(t); await t.needs(() => __wg.G.day === '20261221' && !__wg.G.done && !__wg.G.guesses.length, 65000, 'the next puzzle did not come');
    for (const w of await answers(t)) await type(t, w); t.same(await record(t, slug), [[EVE, TODAY, '20261221'], 8, 7, 6, '20261221'], SAYS + ', after the next puzzle');
  } },
  [KEEPS]: { spec: late(slug), test: async t => {
    const [w] = await others(t); await type(t, w); await t.needs(() => new Date().getDate() === 21, 40000, 'midnight never came'); await t.run(3000);
    if (!t.same(await guesses(t), [w], 'the guesses left after midnight')) return; for (const x of await answers(t)) await type(t, x); t.same(await record(t, slug), [[EVE, TODAY], 7, 6, 5, TODAY], SAYS);
  } },
  [AGAIN]: async t => { await t.press('#mFree'); for (const w of await answers(t)) await type(t, w); t.need((await over(t))[1], 'the right words did not win'); await close(t); await t.press('#mDaily'); await t.press('#mFree'); await t.run(1000); t.same(await over(t), [false, false], 'over and won on coming back to Unlimited');
    const [w] = await others(t), a = await answers(t); await type(t, w); await t.press('#mDaily'); await t.press('#mFree'); t.same([await answers(t), await guesses(t)], [a, [w]], 'a half-done Unlimited puzzle on coming back');
  },
});
export const engineBreaks = [
  { name: 'a half-done puzzle is swapped at midnight', find: ':!G.guesses.length&&!G.cur)', put: ':true)', test: BEGUN },
  { name: 'the ending goes at once after midnight', find: 'Date.now()-endedAt>60000&&!anyModal()', put: 'true', test: BEGUN },
  { name: 'yesterday\'s puzzle stays when it was not begun', find: 'G.day&&G.day!==todayKey()&&!G.busy', put: 'false', test: FRESH },
  { name: 'an ended streak still shows', find: '(o.last===t||o.last===keyAdd(t,-1))&&r&&r.win?o.streak:0', put: 'o.streak', test: MISSED },
  { name: 'a win in an old tab takes the newer day off the streak', find: 'late=o.last>d&&o.last<=keyAdd(todayKey(),1);', put: 'late=false;', test: TAB },
  { name: 'a streak that ended is not written down', find: 'o.was={n:o.streak,last:o.last};', put: '', test: MISSED },
  { name: 'only the days that are kept count', find: 'if(d===was.last)all', put: 'if(false)all', test: LONG },
  { name: 'an old tab saves over the new day\'s puzzle', find: 'if(p&&p.d>G.day&&p.d<=todayKey())return;', put: '', test: TAB },
  { name: 'today\'s puzzle is not kept after one from a day still to come', find: 'if(p&&p.d>G.day&&p.d<=todayKey())return;', put: 'if(p&&p.d>G.day)return;', test: WEST },
  { name: 'Unlimited brings the finished puzzle back', find: 'if(p&&!over&&', put: 'if(p&&', test: AGAIN },
  { name: 'Unlimited throws a half-done puzzle away', find: 'if(p&&!over&&', put: 'if(false&&', test: AGAIN },
  { name: 'an Unlimited puzzle is saved over the day', find: "if(G.mode==='daily'){const p=ls.get(SLUG+':day',null);", put: "if(true){const p=ls.get(SLUG+':day',null);", test: FREE },
  { name: 'an Unlimited loss counts for the day', find: "if(G.mode==='daily')recordDaily();", put: 'recordDaily();', test: FREE },
  { name: 'the same Unlimited puzzle comes back', find: 'const w=ANSWERS[Math.floor(Math.random()*ANSWERS.length)]', put: 'const w=ANSWERS[a.length]', test: FREE },
  { name: 'a puzzle counts for the day it is finished on', find: 'const o=loadRec(),d=G.day;', put: 'const o=loadRec(),d=todayKey();', test: STROKE },
  { name: 'the next puzzle only comes when the page is opened again', find: "closeModals();startDaily();toast('A new puzzle is ready',2000)", put: '', test: STROKE },
];
const HARD = 'hard mode makes you use what you found, and cannot be switched in the middle of a word', NUMBERS = 'the Statistics window and the text to share have the right numbers', SWITCH = 'hard mode can be switched on and off again once the word is over';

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
    [HARD]: async t => {
      // a first word with a letter in its place and one that belongs elsewhere; one that moves the first; one that leaves the second out; and one that keeps to both
      const words = await t.eval(() => {
        const a = __wg.G.ans[0], l = [...__wg.VALID].filter(w => w !== a && new Set(w).size === 5), at = w => [0, 1, 2, 3, 4].filter(i => w[i] === a[i]), off = w => [0, 1, 2, 3, 4].filter(i => w[i] !== a[i] && a.includes(w[i]));
        for (const first of l) { const g = at(first), y = off(first); if (g.length !== 1 || y.length !== 1) continue; const stays = w => w[g[0]] === a[g[0]], has = w => w.includes(first[y[0]]), r = [w => !stays(w) && w.includes(a[g[0]]) && has(w), w => stays(w) && !has(w), w => stays(w) && has(w) && w !== first].map(f => l.find(f)); if (r.every(Boolean)) return [first, ...r]; }
      }); t.need(words, 'no words to try hard mode with');
      await t.press('#setBtn'); await t.press('#hardSw'); t.same(await hardOn(t), 'true', 'the hard mode switch'); await close(t); await type(t, words[0]); t.same(await guesses(t), [words[0]], 'the guesses after the first word');
      for (const [w, why] of [[words[1], 'moves the letter that was right'], [words[2], 'leaves out a letter that was found']]) { await type(t, w); t.same(await guesses(t), [words[0]], `the guesses after a word that ${why} (${w})`); await clear(t); } await type(t, words[3]); t.same((await guesses(t)).length, 2, `the guesses after ${words[3]}, which uses both`);
      await t.press('#setBtn'); t.same(await t.eval(() => document.querySelector('#hardSw').disabled), true, 'whether the switch is locked in the middle of a word'); await close(t); await type(t, (await answers(t))[0]); t.same(await t.eval(k => [__wg.G.win, JSON.parse(localStorage['daily:hunch']).days[k].hard], TODAY), [true, true], 'won, and on hard mode');
      await t.load(true); await close(t); await t.press('#mFree'); await t.press('#setBtn'); t.same(await hardOn(t), 'true', 'the hard mode switch on a new word, after opening the game again');
    },
    [NUMBERS]: async t => {
      await t.eval(([k, d]) => { localStorage[k] = JSON.stringify({ v: 1, days: { [d]: { done: true, win: true, score: 2, tries: 2 } }, played: 9, wins: 6, streak: 4, maxStreak: 7, last: d, dist: { 2: 1, 3: 5, x: 3 } }); }, ['daily:hunch', EVE]); await t.load(true);
      for (const w of [...(await others(t)).slice(0, 2), ...await answers(t)]) await type(t, w); await t.needs(() => !document.querySelector('#stats').hidden, 3000, 'the Statistics window did not open by itself');
      t.same(await stats(t), { top: [10, 70, 5, 7], bars: [0, 1, 6, 0, 0, 0, 3], mine: 2 }, 'played, win %, streak, best streak, the wins by guesses and which is today’s'); t.check(/\b3\/6/.test(await t.text('#result')), 'the result does not say 3/6: ' + await t.text('#result')); t.check(/^0?8:5\d:\d\d$/.test(await t.text('#cd')), 'the time to the next puzzle at three in the afternoon: ' + await t.text('#cd'));
      const [head, ...rows] = await shared(t), board = await t.eval(() => [...document.querySelectorAll('#boards .row')].slice(0, 3).map(r => [...r.children].map(e => (e.classList.contains('hit') ? '🟩' : e.classList.contains('near') ? '🟨' : '⬛')).join(''))); t.same(rows.slice(0, 3), board, 'the squares to share'); t.same(board[2], '🟩🟩🟩🟩🟩', 'the last row'); t.check(/#\d+ 3\/6$/.test(head), 'the first line to share: ' + head);
    },
    ...engine('hunch', 6, others),
    [SWITCH]: async t => { await type(t, (await answers(t))[0]); await close(t); await t.press('#setBtn'); for (const want of ['true', 'false']) { await t.press('#hardSw'); t.same(await hardOn(t), want, 'the hard mode switch after pressing it with the word over'); } },
  },
  breaks: [
    { name: 'repeats are marked twice', find: "res[i]='near';left[guess[i]]--", put: "res[i]='near'", test: 'letters are marked right, repeats included' },
    { name: 'wins are not counted', find: 'if(G.win)o.wins++;', put: '', test: 'winning today counts once, with its streak' },
    { name: 'a loss keeps the streak', find: 'else o.streak=0;', put: '', test: 'six wrong words lose, and end the streak' },
    { name: 'any word goes', find: 'VALID.has(', put: 'VALID.size&&!!(', test: 'a word that is not in the list costs nothing' },
    { name: 'hard mode checks nothing', find: 'if(BOARDS===1&&G.hard){', put: 'if(false){', test: HARD },
    { name: 'hard mode lets you move a letter that was right', find: "if(s[i]==='hit'&&guess[i]!==g[i])return", put: 'if(false)return', test: HARD },
    { name: 'hard mode forgets the letters that were elsewhere', find: "if(have<need[c])return 'Guess", put: "if(false)return 'Guess", test: HARD },
    { name: 'hard mode can be switched halfway', find: 'hs.disabled=G.guesses.length>0&&!G.done;', put: 'hs.disabled=false;', test: HARD },
    { name: 'hard mode is not kept', find: "S.hard=!(G.done?S.hard:G.hard);ls.set(SLUG+':settings',S);", put: 'S.hard=!G.hard;', test: HARD },
    { name: 'the win % counts the losses as wins', find: 'Math.round(100*o.wins/o.played)', put: 'Math.round(100*(o.wins+(o.dist.x||0))/o.played)', test: NUMBERS },
    { name: 'the best streak is the one you are on', find: "$('sMax').textContent=o.maxStreak;", put: "$('sMax').textContent=o.streak;", test: NUMBERS },
    { name: 'the bars count one guess too many', find: 'const dk=G.win?String(tries)', put: 'const dk=G.win?String(tries+1)', test: NUMBERS },
    { name: 'the squares to share leave out the last row', find: 'body=G.guesses.map(', put: 'body=G.guesses.slice(0,-1).map(', test: NUMBERS },
    { name: 'the hard mode switch shows the word that is over', find: 'String(G.done?S.hard:G.hard)', put: 'String(G.hard)', test: SWITCH },
    { name: 'hard mode cannot be switched off once the word is over', find: 'S.hard=!(G.done?S.hard:G.hard)', put: 'S.hard=!G.hard', test: SWITCH },
    ...engineBreaks,
    { name: 'the game in progress is not kept', find: 'function saveProgress(){', put: 'function saveProgress(){return;' },
  ],
};
