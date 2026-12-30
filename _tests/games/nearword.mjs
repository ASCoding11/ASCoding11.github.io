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
const names = t => t.eval(() => [...document.querySelectorAll('#list .nm')].map(e => e.textContent)), nums = s => (String(s).match(/\d+/g) || []).map(Number), mode = async (t, n) => { await t.press(`.seg button:nth-child(${n})`); await t.needs(() => __nw.P, 3000, 'the word did not load'); await t.run(100); };
const quit = async t => { await t.press('.acts button:nth-child(2)'); await t.press('.modal .coral'); await t.needs(() => document.querySelector('.end h2'), 1000, 'no end card after giving up'); }, shut = async t => { await t.needs(() => document.querySelector('.modal .dist'), 4000, 'the statistics did not open after the end'); await t.press('.modal .x'); };
const UNLIMITED = 'an unlimited word waits for you, is never the word of the day, and does not count', STATS = 'the statistics put a find in the row for its guesses, hints too, and light it', SHARE = 'Share says how it went, in how many guesses and hints, and never the word', CLOSEST = 'Closest words lists the hundred nearest in order, with yours lit and none the game hides', ON = 'Play unlimited, after the word of the day, goes on with the unlimited word you had begun';
G.rules[UNLIMITED] = async t => {
  const file = () => t.eval(() => __nw.st.file), record = () => t.eval(() => localStorage['daily:nearword'] || ''), w = await word(t, 80), day = await file(); await guess(t, w); const was = await record();
  await mode(t, 2); const one = await file(); t.same(await names(t), [], 'guesses in the list of the first unlimited word'); t.need(one !== day, 'Unlimited gives the word of the day away'); await guess(t, await word(t, 30)); await t.press('.acts button:nth-child(1)'); const mine = await names(t); t.same(mine.length, 2, 'words in the list after a guess and a hint');
  await mode(t, 1); t.same([await file(), await names(t)], [day, [w]], 'the word of the day and its guesses, back from Unlimited'); await mode(t, 2); t.same([await file(), await names(t)], [one, mine], 'the unlimited word and its guesses, back from the daily one'); await t.load(true); await mode(t, 2); t.same([await file(), await names(t)], [one, mine], 'the unlimited word and its guesses after opening the game again');
  await guess(t, await secret(t)); t.need(await t.seen('.end h2'), 'the word was found and there is no end card'); t.same(await record(), was, 'the record of the daily words after winning in Unlimited');
  await t.eval(([one, day]) => { const real = Math.random; let n = 0; Math.random = () => (n++ < 60 ? ((n % 2 ? one : day) + 0.5) / Sem.COUNT : real()); }, [one, day]);      // (chance picks the word just had, and the word of the day: both have to be refused)
  await t.press('.end .row button:nth-child(3)'); await t.needs(() => __nw.P, 3000, 'the next word did not load'); const two = await file(); t.check(two !== one && two !== day, `the word after file ${one} is file ${two}, and the word of the day is file ${day}`); await guess(t, await word(t, 50)); await quit(t); t.same(await record(), was, 'the record of the daily words after giving up in Unlimited');
};
G.rules[STATS] = async t => {
  const look = () => t.eval(() => ({ top: [...document.querySelectorAll('.modal .st4 b')].map(e => +e.textContent), rows: [...document.querySelectorAll('.modal .dist i')].map(e => +e.textContent), lit: [...document.querySelectorAll('.modal .dist i')].findIndex(e => e.classList.contains('me')) }));
  await t.press('#statsBtn'); const label = await t.text('.modal .dist > div span'), most = nums(label).pop(); await t.press('.modal .x'); t.need(most > 3, 'the first row of the statistics is called “' + label + '”');
  const old = { v: 1, days: { 20261219: { done: true, win: false } }, played: 3, wins: 1, streak: 0, maxStreak: 1, last: '20261219' };
  const go = async n => {      // a day that is won in n guesses, one of them a hint
    await t.eval(o => { localStorage.removeItem('nearword:day'); localStorage['daily:nearword'] = JSON.stringify({ ...o, dist: { X: 2 } }); }, old); await t.load(true);
    const l = await t.eval(n => { const P = __nw.P, l = []; for (let r = 90; l.length < n; r += 7) { const i = P.top(r - 1); if (!P.words.hidden[i]) l.push(P.words.list[i]); } return l; }, n - 2); await t.eval(l => { l.forEach(w => __nw.guess(w)); }, l); await t.press('.acts button:nth-child(1)'); t.same(nums(await t.text('.info')), [n - 1], 'guesses on the screen, the hint with them');
    await guess(t, await secret(t)); await t.needs(() => document.querySelector('.modal .dist'), 4000, 'the statistics did not open after the word was found'); return look();
  };
  const a = await go(most); t.same(a.top, [4, 50, 1, 1], 'played, wins in a hundred, streak and longest streak'); t.same([a.rows[0], a.rows[1], a.rows[a.rows.length - 1], a.lit], [1, 0, 2, 0], `${most} guesses: the first two rows, the last one and the row that is lit`);
  const b = await go(most + 1); t.same([b.rows[0], b.rows[1], b.rows[b.rows.length - 1], b.lit], [0, 1, 2, 1], `${most + 1} guesses: the first two rows, the last one and the row that is lit`); await t.load(true); await t.press('#statsBtn'); t.same((({ top, rows }) => [top, rows])(await look()), [b.top, b.rows], 'the statistics after opening the game again');
};
G.rules[SHARE] = async t => {
  const share = async () => { await t.eval(() => { window.__copied = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async s => { window.__copied = s; } } }); }); await t.press('.end .row button:nth-child(1)'); await t.needs(() => window.__copied, 1000, 'Share copied nothing'); return t.eval(() => window.__copied); };
  const colours = () => t.eval(() => ['near', 'mid', 'far'].map(k => [...document.querySelectorAll('#list .g:not(.win)')].filter(e => e.classList.contains(k)).length)), first = s => nums(s.split('\n')[0]).slice(1), told = s => s.split('\n').slice(1, 4).flatMap(nums), within = (s, w) => s.toLowerCase().split(/[^a-z]+/).includes(w);
  for (const [lo, hi] of [[2900, 9000], [9000, 30000], [1600, 2900]]) await guess(t, await outside(t, lo, hi)); await guess(t, await word(t, 400)); await guess(t, await word(t, 700)); await t.press('.acts button:nth-child(1)'); await t.load(true); const w = await secret(t); await guess(t, w); await shut(t);
  const a = await share(), c = await colours(); t.same(c.reduce((x, y) => x + y), 6, 'words with a colour in the list'); t.same(first(a), [7, 1], 'guesses and hints in “' + a.split('\n')[0] + '”, after the number of the day'); t.same(nums(await t.text('.end p')), [7, 1], 'guesses and hints on the end card'); t.same(told(a), c, 'green, yellow and red in what is copied, against the list'); t.check(!within(a, w), 'what is copied has the word in it');
  await t.eval(() => { localStorage.removeItem('nearword:day'); localStorage.removeItem('daily:nearword'); }); await t.load(true); await guess(t, await word(t, 300)); await guess(t, await word(t, 40)); const best = await t.eval(() => Math.min(...__nw.st.g.map(x => x.info.rank))); await quit(t); await shut(t);
  const b = await share(); t.same(first(b), [2], 'guesses in “' + b.split('\n')[0] + '”, after giving up'); t.same(nums(await t.text('.end p')).slice(0, 1), [best], 'the closest guess on the end card'); t.check(!within(b, w), 'giving up copies the word'); t.check(b.split('\n')[0].replace(/\d+/g, '') !== a.split('\n')[0].replace(/\d+/g, '').replace(/,.*/, ''), 'what is copied reads the same for a win and for giving up'); await t.load(true); t.need(await t.until(() => { const e = document.querySelector('.end h2'); return e && e.offsetHeight; }, 1000), 'a word that was given up is open again after opening the game again'); t.same(await share(), b, 'what Share copies after opening the game again');
};
G.rules[CLOSEST] = async t => {
  const f = await t.eval(async () => { for (let n = 0; n < Sem.COUNT; n++) { const P = await Sem.loadPuzzle(n); let k = 0; for (let i = 1; i < 60; i++) if (P.words.hidden[P.top(i)]) k++; if (k) return n; } return -1; }); t.need(f >= 0, 'no word has a hidden one near it: this test needs another way in'); await t.eval(n => { __nw.start('free', n); }, f); await t.needs(() => __nw.P, 3000, 'the word did not load');
  const mine = [await word(t, 60), await outside(t, 2000, 9000), await word(t, 4)], rank = await t.eval(l => l.map(w => __nw.P.info(__nw.P.words.num.get(w)).rank), mine); for (const w of mine) await guess(t, w); const w = await secret(t); await quit(t); await t.press('.end .row button:nth-child(2)'); await t.needs(() => document.querySelector('.modal .cw'), 1000, 'the list did not open');
  const l = await t.eval(() => [...document.querySelectorAll('.modal .cw')].map(e => { const w = e.querySelector('.w').textContent; return { r: +e.querySelector('.r').textContent.replace(/\D/g, ''), w, had: e.classList.contains('had'), hidden: !!__nw.P.words.hidden[__nw.P.words.num.get(w)] }; }));
  t.same(l.length, 100, 'words in the list'); t.same(l.filter(x => x.hidden).length, 0, 'words the game hides in the list'); t.check(l.every((x, i) => x.w !== w && x.r > (i ? l[i - 1].r : 1)), 'the list does not go from the nearest word down: ' + JSON.stringify(l.slice(0, 4))); t.same(l.filter(x => x.had).map(x => [x.w, x.r]), [[mine[2], rank[2]], [mine[0], rank[0]]], 'the words lit as yours, with their ranks');
};
G.rules[ON] = async t => {
  await mode(t, 2); await guess(t, await word(t, 90)); await guess(t, await word(t, 300)); const look = () => t.eval(() => [__nw.st.mode, __nw.st.file, [...document.querySelectorAll('#list .nm')].map(e => e.textContent)]), mine = await look(); await mode(t, 1); await guess(t, await secret(t)); await shut(t); await t.press('.end .row button:nth-child(3)'); await t.needs(() => __nw.P, 3000, 'Play unlimited loaded no word'); await t.run(100);
  t.same(await look(), mine, 'the unlimited word and its guesses after Play unlimited');
};
const LOST = 'a word that does not load keeps the guesses of the unlimited word', SEEN = 'an unlimited word that has become the word of the day you found is not opened again';
G.rules[LOST] = async t => {
  const look = () => t.eval(() => [__nw.st.mode, __nw.st.file, [...document.querySelectorAll('#list .nm')].map(e => e.textContent)]); await mode(t, 2); await guess(t, await word(t, 90)); await guess(t, await word(t, 300)); const mine = await look(); await mode(t, 1); await guess(t, await secret(t)); await shut(t); await t.load(true);
  await t.eval(() => { const real = window.fetch; window.__down = true; window.fetch = (u, o) => window.__down && /\/d\/\d+\.bin/.test(String(u && u.url || u)) ? Promise.reject(new TypeError('no connection')) : real(u, o); });
  await t.press('.end .row button:nth-child(3)'); await t.needs(() => document.querySelector('#list .hint button'), 3000, 'no Try again when the word does not load'); t.check(!await t.seen('.end'), 'the end card of the word of the day is still there while the unlimited word loads: a second press starts another word');
  await t.eval(() => { window.__down = false; }); await t.press('#list .hint button'); await t.needs(() => __nw.P, 3000, 'Try again loaded no word'); await t.run(100); t.same(await look(), mine, 'the unlimited word and its guesses after Try again');
};
G.rules[SEEN] = async t => {
  const day = await t.eval(() => __nw.st.file), w = await word(t, 80), own = () => t.eval(() => [__nw.st.mode, __nw.st.file]); await t.eval(([f, w]) => { localStorage['nearword:free'] = JSON.stringify({ day: '', file: f, g: [[w, 0]], done: false, win: false, t0: 1, t1: 0 }); }, [day, w]);
  await mode(t, 2); t.same(await own(), ['free', day], 'the unlimited word you had begun, before the word of the day is found'); await mode(t, 1); await guess(t, await secret(t)); await shut(t); await t.press('.end .row button:nth-child(3)'); await t.needs(() => __nw.P, 3000, 'Play unlimited loaded no word'); await t.run(100);
  const [m, f] = await own(); t.same(m, 'free', 'the mode after Play unlimited'); t.check(f !== day, 'Play unlimited opens the word you have just found');
};
G.breaks.push(
  { name: 'the furthest is on top', find: 'return a.info.rank - b.info.rank;', put: 'return b.info.rank - a.info.rank;', test: 'the nearest word is on top, with its rank and its colour' },
  { name: 'every word is green', find: "r <= 300 ? 'near'", put: "r <= 30000 ? 'near'", test: 'the nearest word is on top, with its rank and its colour' },
  { name: 'a word comes back within the month', file: '../sem-data/sem.js', find: '% COUNT];', put: '% 25];', test: 'every day has a word of its own' },
  { name: 'an unlimited word is lost when you look at the daily one', file: '../sem-data/sem.js', find: 'if (file == null && saved && saved.file >= 0', put: 'if (false && saved.file >= 0', test: UNLIMITED },
  { name: 'Unlimited counts as the word of the day', file: '../sem-data/sem.js', find: "if (st.mode === 'daily') {\n        Daily.finish(SLUG, st.day,", put: 'if (true) {\n        Daily.finish(SLUG, today(),', test: UNLIMITED },
  { name: 'Unlimited gives the word of the day', file: '../sem-data/sem.js', find: '(file === avoid || file === last)', put: '(file === last)', test: UNLIMITED },
  { name: 'the most guesses of a row count in the next one', file: '../sem-data/sem.js', find: 'n <= dist[i][2]', put: 'n < dist[i][2]', test: STATS },
  { name: 'hints do not count in the statistics', file: '../sem-data/sem.js', find: 'var n = nGuesses();', put: 'var n = nGuesses() - nHints();', test: STATS },
  { name: 'the row of today is not lit', file: '../sem-data/sem.js', find: "d[0] === meKey ? 'me' : ''", put: "''", test: STATS },
  { name: 'hints are not told', find: 'const n = st.g.length, k = st.g.filter(x => x.hint).length;\n    return (st.win', put: 'const n = st.g.length, k = 0;\n    return (st.win', test: SHARE },
  { name: 'the word counts as a green one', find: 'if (x.info.rank > 1) c[', put: 'c[', test: SHARE },
  { name: 'hints are guesses after opening the game again', file: '../sem-data/sem.js', find: 'x.hint ? 1 : 0', put: '0', test: SHARE },
  { name: 'the end is not kept', file: '../sem-data/sem.js', find: 'S.close(); finish(false); save(); render();', put: 'S.close(); finish(false); render();', test: SHARE },
  { name: 'hidden words are in the list', file: '../sem-data/sem.js', find: 'if (P.words.hidden[wn]) continue; shown++;', put: 'shown++;', test: CLOSEST },
  { name: 'Play unlimited throws your word away', file: '../sem-data/sem.js', find: "start('free', null, st.mode === 'free')", put: "start('free', null, true)", test: ON },
  { name: 'Try again starts the word over', file: '../sem-data/sem.js', find: 'start(mode, asked, fresh)', put: 'start(mode, file)', test: LOST },
  { name: 'the end card stays while the next word loads', file: '../sem-data/sem.js', find: 'endBox.hidden = true; ', put: '', test: LOST },
  { name: 'the word just found is opened again', file: '../sem-data/sem.js', find: 'saved.file !== found && ', put: '', test: SEEN },
  { name: 'Next word gives the old one', file: '../sem-data/sem.js', find: "start('free', null, st.mode === 'free')", put: "start('free', st.file)", test: UNLIMITED },
  { name: 'your words are not lit', file: '../sem-data/sem.js', find: "(used(wn) ? ' had' : '')", put: "''", test: CLOSEST });
export default G;
