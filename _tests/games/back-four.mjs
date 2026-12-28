// Back Four: sixteen players, four links of four, four mistakes
import { football, mode, overOnPhone, KIT, NIGHT, midnight, nightBreak } from './_football.mjs';
import { seen, fourInARow, WON, LOST, counted, notCounted, untouched, late } from './_daily.mjs';
const groups = t => t.eval(() => __game.PZ[__game.S.i].map(g => g[1]));
const tile = async (t, n) => t.press(`.tile:nth-child(${1 + await t.eval(n => [...document.querySelectorAll('.tile')].findIndex(e => e.textContent === n), n)})`);
const send = async (t, names, key) => {
  if (await t.eval(() => __game.S.sel.length)) await t.press('#desel');
  for (const n of names) await tile(t, n);
  if (key) await t.key(key); else await t.press('#sub'); await t.run(300);
};
const solve = async t => { for (const g of await groups(t)) await send(t, g); };
const wrong = (g, i) => [g[0][0], g[0][1], g[0][2], g[1][i]];
const left = t => t.eval(() => document.querySelectorAll('#dots i:not(.used)').length);
// presses a Share button and gives back what was copied
const share = async (t, button) => { await t.eval(() => { navigator.clipboard.writeText = async s => { window.__copied = s; }; }); await t.press(button); return t.eval(() => { const s = window.__copied; window.__copied = null; return s; }); };
const names = (t, on = '') => t.eval(on => [...document.querySelectorAll('.tile' + on)].map(e => e.textContent), on);
const SHARE = 'what you share shows every try in the colours of its links', PICKS = 'four names at most are picked, and shuffling or opening the game again keeps them', FREE = 'Unlimited has a streak of its own and keeps a puzzle half done', LAPSED = 'a day missed ends the streak, but not the best one', ENTER = 'Enter on a button does what the button says';
const SAME = 'everybody gets the same puzzle, laid out the same way, and every day another one', PERFECT = 'a win without a mistake is in the stats window and on the leaderboard, and one in Unlimited is not', FOUND = 'a link you find leaves the board with its four names, and after a loss yours are shown first', FIRST = 'a new player gets the rules first and only once, and Enter sends nothing behind an open window';
const FAIR = 'every puzzle in the list has sixteen names, and each name fits one link only', TURN = 'back at the page on a later day the next puzzle is there, unless you are in the middle of one', HINT = 'only three of a link are “one away”, and the same four in another order cost nothing', DAYS = 'three days in a row, one without a mistake, one with one and one lost, each have their own ending, text to share and place in the stats';
// the links shown above the board: [colour, names]
const links = t => t.eval(() => [...document.querySelectorAll('.grp')].map(e => [+e.className.match(/g(\d)/)[1], e.querySelector('span').textContent]));

export default {
  ...football('back-four'),
  play: async t => { const g = await groups(t); await send(t, wrong(g, 0)); await send(t, g[0]); }, more: async t => send(t, (await groups(t))[2]),
  restart: async t => { await mode(t, 'unl'); await solve(t); await t.needs(() => __game.S.done && __game.S.win, 100, 'four links found did not win'); await notCounted(t, 'back-four'); await t.press('#nextB'); },
  fresh: () => !__game.S.hist.length && document.querySelectorAll('.tile').length === 16 && document.querySelector('[data-m=unl]').classList.contains('on'),

  rules: {
    [NIGHT]: midnight('back-four', async t => send(t, wrong(await groups(t), 0)), solve),
    'four links found win': { spec: fourInARow('back-four'), test: async t => {
      const g = await groups(t); await send(t, wrong(g, 0), 'Enter'); t.same([await t.text('#toast.on'), await left(t)], ['One away…', 3], 'after three of a link and one other'); for (const x of g) { t.need(await t.eval(() => !__game.S.done), 'it ended before the last link'); await send(t, x, 'Enter'); }
      t.same([await t.text('#res .lbl'), await t.text('#res .big')], ['Solved', 'All four links'], 'the words at the end'); await counted(t, 'back-four', { ...WON, score: 3, tries: 5, dist: { 1: 1 } }, () => __game.S.win && document.querySelectorAll('.grp').length === 4);
    } },
    'the fourth mistake loses, and the same four twice are not one': { spec: fourInARow('back-four'), test: async t => {
      const g = await groups(t); await send(t, wrong(g, 0)); await send(t, wrong(g, 0)); t.same([await t.text('#toast.on'), await left(t)], ['You already tried that four.', 3], 'the same four again'); await send(t, wrong(g, 1)); await send(t, wrong(g, 2)); t.need(await t.eval(() => !__game.S.done), 'three mistakes ended it'); await send(t, wrong(g, 3));
      t.same([await t.text('#res .lbl'), await t.eval(() => document.querySelectorAll('.grp').length)], ['Out of mistakes', 4], 'the words at the end, and how many links are shown'); await counted(t, 'back-four', { ...LOST, score: 0, tries: 4, dist: { X: 1 } }, () => __game.S.done && !__game.S.win);
    } },
    [SHARE]: { spec: fourInARow('back-four'), test: async t => {
      const g = await groups(t); await send(t, wrong(g, 0)); await t.press('#fbStats'); t.check(!await t.seen('#fbShare2'), 'there is something to share before the puzzle is over'); await t.press('#fbSt .x');
      for (const x of [g[2], wrong(g, 1), g[3], g[0], g[1]]) await send(t, x);
      const text = await share(t, '#shareB'), l = text.split('\n'); t.same(l.slice(1, 7), ['🟨🟨🟨🟩', '🟦🟦🟦🟦', '🟨🟨🟨🟩', '🟪🟪🟪🟪', '🟨🟨🟨🟨', '🟩🟩🟩🟩'], 'the tries'); t.same(l[0].match(/\d+/g), ['50', '2'], 'the number of the puzzle and the mistakes');
      t.same(g.flat().filter(n => text.includes(n)), [], 'names that are given away'); await t.run(4000); t.same(await share(t, '#fbShare2'), text, 'what the stats window shares'); await t.load(true); t.same(await share(t, '#shareB'), text, 'what is shared after opening the game again');
    } },
    [PICKS]: async t => {
      const all = await names(t), [a, b, c, d, e] = all, ready = () => t.eval(() => !document.querySelector('#sub').disabled), on = async () => (await names(t, '.on')).sort(), want = [b, c, d, e].sort();
      for (const n of [a, b, c]) await tile(t, n); t.same(await ready(), false, 'three names can be sent'); await tile(t, d); t.same(await ready(), true, 'four names can be sent'); await tile(t, e); t.same(await on(), [a, b, c, d].sort(), 'the names picked after a fifth');
      await tile(t, a); await tile(t, e); t.same(await on(), want, 'the names picked after letting one go for another');
      await t.press('#shuf'); const mixed = await names(t); t.check(mixed.join() !== all.join(), 'Shuffle changed nothing'); t.same([[...mixed].sort(), await on()], [[...all].sort(), want], 'the names, and those picked, after Shuffle');
      await t.load(true); t.same([await names(t), await on()], [mixed, want], 'the names, and those picked, after opening the game again'); await t.press('#desel'); t.same([await on(), await ready(), await left(t)], [[], false, 4], 'the names picked, whether they can be sent, and the mistakes left after Deselect');
    },
    [FREE]: { spec: fourInARow('back-four'), test: t => untouched(t, 'back-four', async () => {
      const streak = async () => +(await t.text('#meta span:last-child')).match(/\d+/)[0]; await mode(t, 'unl'); t.same(await streak(), 0, 'the streak before the first'); for (let i = 1; i < 3; i++) { await solve(t); t.same(await streak(), i, `the streak after ${i} won`); await t.press('#nextB'); }
      const g = await groups(t); await send(t, wrong(g, 0)); const half = await t.eval(() => __game.S); await mode(t, 'daily'); t.same([await left(t), await t.eval(() => __game.S.hist.length)], [4, 0], 'the mistakes left and the tries of the daily puzzle');
      await t.load(true); await mode(t, 'unl'); t.same(await t.eval(() => __game.S), half, 'the puzzle half done, after the daily one and opening the game again');
      for (let i = 1; i < 4; i++) await send(t, wrong(g, i)); t.need(await t.eval(() => __game.S.done), 'the fourth mistake did not end it'); t.same(await streak(), 0, 'the streak after a loss');
    }) },
    [LAPSED]: { spec: { flags: { ...seen('back-four'), 'daily:back-four': JSON.stringify({ v: 1, days: { 20261218: { done: true, win: true, score: 4, tries: 4 } }, played: 6, wins: 5, streak: 4, maxStreak: 4, last: '20261218', dist: { 0: 5, X: 1 } }) } }, test: async t => {
      const shown = () => t.eval(() => ['#fbP', '#fbS', '#fbM'].map(s => +document.querySelector(s).textContent)); await t.press('#fbStats'); t.same(await shown(), [6, 0, 4], 'played, streak and best streak two days after the last win'); await t.press('#fbSt .x');
      await solve(t); await t.run(4000); t.same(await shown(), [7, 1, 4], 'played, streak and best streak after winning again'); await t.load(true); await t.press('#fbStats'); t.same(await shown(), [7, 1, 4], 'the same after opening the game again');
    } },
    [ENTER]: async t => {
      const g = await groups(t), press = async id => { for (let i = 0; i < 80 && await t.eval(() => document.activeElement.id) !== id; i++) await t.page.keyboard.press('Tab'); t.need(await t.eval(id => document.activeElement.id === id, id), `Tab never came to #${id}`); await t.key('Enter'); };
      for (const n of wrong(g, 0)) await tile(t, n); await press('desel'); t.same([await names(t, '.on'), await left(t)], [[], 4], 'Enter on Deselect: the names picked and the mistakes left');
      const had = await left(t); for (const n of wrong(g, 1)) await tile(t, n); await press('sub'); t.same([await t.text('#toast.on'), await left(t)], ['One away…', had - 1], 'Enter on Submit: the words and the mistakes left');
      if (!t.touch) { const g2 = await groups(t); await t.press('#desel'); for (const n of wrong(g2, 2)) await tile(t, n); await t.press('#shuf'); const m = await left(t); await t.key('Enter'); await t.run(100); t.same(await left(t), m - 1, 'Enter after a click on Shuffle: the mistakes left'); }
    },
    [SAME]: async t => {
      const all = await names(t), id = () => t.eval(() => __game.S.i), one = await id(); await t.press('#shuf'); await tile(t, all[3]); await t.eval(() => { localStorage.removeItem('back-four:day:20261220'); }); await mode(t, 'unl'); await t.press('#shuf'); await mode(t, 'daily');
      t.same([await id(), await names(t)], [one, all], 'the puzzle and its names, as somebody else gets them who played something else first');
      const seenOn = {}; for (let d = 0; d < 21; d++) { await t.eval(d => { __fb.setToday(FBK.addDays('20261220', d)); }, d); await mode(t, 'unl'); await mode(t, 'daily'); const i = await id(); t.check(seenOn[i] === undefined, `the puzzle ${d} days on was there ${seenOn[i]} days on already`); seenOn[i] = d; }
    },
    [PERFECT]: { spec: fourInARow('back-four'), test: async t => {
      await t.eval(() => { window.__sent = []; const S = BackRoomStats; for (const f of ['add', 'max']) { const was = S[f]; S[f] = (k, v) => { __sent.push([f, k, v].join(' ')); return was(k, v); }; } }); const sent = () => t.eval(() => __sent.slice().sort()), bars = () => t.eval(() => [...document.querySelectorAll('#fbD i')].map(e => +e.textContent)), pct = () => t.eval(() => +document.querySelector('#fbW').textContent);
      await t.press('#fbStats'); t.same([await pct(), await bars()], [83, [0, 0, 0, 0, 0]], 'the share of wins (5 of 6) and the wins by mistakes, before'); await t.press('#fbSt .x'); await solve(t); await t.run(4000); t.same([await pct(), await bars()], [86, [1, 0, 0, 0, 0]], 'the share of wins (6 of 7) and the wins by mistakes, after one without a mistake');
      t.same(await t.eval(() => [...document.querySelectorAll('#fbD i')].map(e => e.className === 'me')), [true, false, false, false, false], 'which bar is marked as today\'s'); const l = ['add wins 1', 'max clean 4', 'max streak 5']; t.same(await sent(), l, 'what the leaderboard is told'); await t.press('#fbSt .x'); await mode(t, 'unl'); await solve(t); t.need(await t.eval(() => __game.S.win), 'the unlimited puzzle was not won'); t.same(await sent(), l, 'the same after a win in Unlimited');
    } },
    [FOUND]: async t => {
      const g = await groups(t), on = async l => { const n = await names(t); t.same([n.length, n.filter(x => l.some(i => g[i].includes(x)))], [16 - 4 * l.length, []], `how many names are left, and which of them were in the ${l.length} found`); t.same(await links(t), l.map(i => [i, g[i].join(', ')]), 'the links shown'); };
      await send(t, g[2]); await on([2]); await send(t, g[0]); await on([2, 0]); await t.load(true); await on([2, 0]); for (let i = 0; i < 4; i++) { t.need(await t.eval(() => !__game.S.done), 'it ended before the fourth mistake'); await send(t, [...g[3].slice(0, 3), g[1][i]]); }
      const end = [2, 0, 1, 3].map(i => [i, g[i].join(', ')]); t.same([await links(t), (await names(t)).length], [end, 0], 'the links after a loss, those you found first, and the names left on the board'); t.same((await t.text('#res .big')).match(/\d/g), ['2', '4'], 'how many of how many it says you found'); await t.load(true); t.same(await links(t), end, 'the links after opening the game again');
    },
    [FIRST]: { spec: { flags: {} }, test: async t => {
      t.check(await t.seen('#fbHow'), 'a new player is not shown the rules'); await t.press('#fbHow .cta'); t.check(!await t.seen('#fbHow'), 'the rules do not go away'); await t.load(true); t.check(!await t.seen('#fbHow'), 'the rules come again the second time');
      const g = await groups(t), tries = () => t.eval(() => __game.S.hist.length); for (const n of wrong(g, 0)) await tile(t, n); for (const [b, h] of [['#fbHelp', '#fbHowT'], ['#fbStats', '#fbStT']]) { await t.press(b); await t.press(h); await t.key('Enter'); t.same([await tries(), await left(t)], [0, 4], `tries and mistakes left after Enter behind ${h}`); await t.key('Escape'); t.check(!await t.seen(h), `Escape does not close ${h}`); }
      t.same((await names(t, '.on')).length, 4, 'names still picked'); await t.press('#sub'); t.same([await tries(), await left(t)], [1, 3], 'tries and mistakes left after Submit');
    } },
    [FAIR]: async t => {
      const r = await t.eval(() => { const by = new Map(FOOTBALL.players.map(p => [p.name, p])), T = FBCAT.test, bad = [], say = (i, w) => bad.push(`puzzle ${i + 1}: ${w}`); __game.PZ.forEach((z, i) => {
        const l = z.flatMap(g => g[1]); if (z.length !== 4 || z.some(g => g[1].length !== 4) || new Set(l).size !== 16) say(i, 'not four times four different names'); for (const [id] of z) { const w = FBCAT.long(id), v = id.split(':')[1]; if (!w || /:|undefined/.test(w) || (v !== 'MLS' && /^[A-Z]+$/.test(v) && [`Played for ${v}`, `Played in ${v}`, `${v} internationals`, v].includes(w))) say(i, `a link is called “${w}”`); }
        z.forEach((g, k) => g[1].forEach(n => { const p = by.get(n); if (!p) return say(i, `nobody is called ${n}`); z.forEach(([id], j) => { if (T(p, id) !== (j === k)) say(i, `${n} ${j === k ? 'does not fit' : 'also fits'} “${FBCAT.long(id)}”`); }); })); }); return [__game.PZ.length > 100, bad.length, bad.slice(0, 3)]; });
      t.same(r, [true, 0, []], 'whether there are puzzles enough, how many faults they have, and the first of them'); const g = await t.eval(() => __game.PZ[__game.S.i].map(g => FBCAT.long(g[0]))); await solve(t); t.same(await t.eval(() => [...document.querySelectorAll('.grp b')].map(e => e.textContent)), g, 'what the links found are called');
    },
    [TURN]: { spec: late('back-four'), test: async t => {
      const away = async ms => { await t.eval(() => __clk.away(true)); await t.run(ms); await t.eval(() => __clk.away(false)); await t.run(300); }, at = async () => [(await t.text('#meta')).match(/Dec \d+/)?.[0], await t.eval(() => [__game.S.hist.length, __game.S.done])];
      await away(5000); t.same(await at(), ['Dec 20', [0, false]], 'the date, the tries and whether it is over, back at the page on the same day'); await away(60000); t.same(await at(), ['Dec 21', [0, false]], 'the same, back after midnight with nothing played');
      await t.load(true); t.same(await at(), ['Dec 20', [0, false]], 'the same, the page opened again (which puts the clock back before midnight)'); await send(t, wrong(await groups(t), 0)); await away(60000); t.same(await at(), ['Dec 20', [1, false]], 'the same, back after midnight in the middle of the puzzle'); await solve(t); t.same(await at(), ['Dec 20', [5, true]], 'the same, once it is solved');
      await away(60000); t.same(await at(), ['Dec 21', [0, false]], 'the same, back once more after that'); if (await t.seen('#fbSt')) await t.press('#fbSt .x'); await send(t, wrong(await groups(t), 1)); t.same([await at(), await left(t)], [['Dec 21', [1, false]], 3], 'the next puzzle after a try, and the mistakes left');
    } },
    [HINT]: async t => {
      const [a, b, c, d] = await groups(t), words = [], tries = () => t.eval(() => __game.S.hist.length), go = async four => { await send(t, four); words.push(await t.text('#toast.on')); };
      await go([a[0], a[1], b[0], b[1]]); await go([a[0], a[1], c[0], d[0]]); await go([c[0], c[1], d[1], c[2]]); t.same([words[1] === words[0], words[2] === words[0]], [true, false], `whether two of a link are told apart from two and two, and three from two (it says ${words.join(' | ')})`); t.same([await tries(), await left(t)], [3, 1], 'the tries and the mistakes left');
      await t.press('#shuf'); await t.load(true); for (const four of [[c[2], d[1], c[1], c[0]], [b[1], a[1], b[0], a[0]]]) { await go(four); t.same([await tries(), await left(t), await t.eval(() => __game.S.done)], [3, 1, false], 'the tries, the mistakes left and whether it is over after the same four in another order, the game opened again'); } t.check(!words.slice(0, 3).includes(words[3]), `it does not say that you had them already: ${words[3]}`);
    },
    [DAYS]: { spec: fourInARow('back-four'), test: async t => {
      const out = [], stats = () => t.eval(() => [['#fbP', '#fbS', '#fbM'].map(s => +document.querySelector(s).textContent), [...document.querySelectorAll('#fbD i')].map(e => +e.textContent)]);
      for (const [i, bad] of [0, 1, 4].entries()) {
        if (i) { await t.eval(d => __fb.setToday(d), 20261220 + i + ''); await mode(t, 'unl'); await mode(t, 'daily'); } t.same(await t.eval(() => [__game.S.hist.length, __game.S.done]), [0, false], `the tries on day ${i + 1}, and whether it is over`); const g = await groups(t); for (let k = 0; k < bad; k++) await send(t, wrong(g, k)); if (bad < 4) await solve(t);
        const s = await share(t, '#shareB'), [, n, how] = /#(\d+) (\d+|X)/.exec(s.split('\n')[0]) || []; out.push({ n: +n, how, rows: s.split('\n').filter(x => /^\p{So}+$/u.test(x)).length, end: await t.text('#res .lbl') }); await t.run(4000); t.same((await stats())[1], [0, 1, 4].map((m, k) => k <= i ? 1 : 0).flatMap((v, k) => k === 2 ? [0, 0, v] : [v]), `the bars in the stats after day ${i + 1}: no mistake, one, two, three, lost`); await t.press('#fbSt .x');
      }
      const n = out[0].n; t.same(out.map(o => [o.n, o.how, o.rows]), [[n, '0', 4], [n + 1, '1', 5], [n + 2, 'X', 4]], 'the number of the puzzle, the mistakes and the tries in the texts to share'); t.same(new Set(out.map(o => o.end)).size, 3, 'different words at the end of the three: ' + out.map(o => o.end).join(' | '));
      await t.press('#fbStats'); t.same((await stats())[0], [9, 0, 6], 'played, streak and best streak after the three days'); t.same(await t.eval(() => { const o = JSON.parse(localStorage['daily:back-four']); return ['20261220', '20261221', '20261222'].map(d => [o.days[d].win, o.days[d].tries]); }), [[true, 4], [true, 5], [false, 4]], 'the three days in the record');
    } },
    'everything can be reached on a phone when it is over': overOnPhone(solve),
  },
  breaks: [
    { name: 'Enter on a button sends the four as well', find: "&&!(e.target.closest&&e.target.closest('button,a'))", put: '', test: ENTER },
    { name: 'Enter after a click on Shuffle shuffles again', find: 'if(b)b.blur()', put: '', test: ENTER },
    nightBreak,
    { name: 'a link takes in more than it says', file: '../football-data/cats.js', find: "case 'y': return p.born === +v;", put: "case 'y': return Math.abs(p.born - v) < 2;", test: FAIR },
    { name: 'a link has no name', file: '../football-data/cats.js', find: "case 'wy': return 'Won the ' + v + ' World Cup';", put: '', test: FAIR },
    { name: 'the old puzzle is still there the next day', file: KIT, find: 'if (!document.hidden) turnDay();', put: '', test: TURN },
    { name: 'the next day takes the puzzle you are in', file: KIT, find: "(todayDone() || !store.get(cfg.slug + ':day:' + puzzleDay, null))", put: 'true', test: TURN },
    { name: 'the same four in another order are four others', find: "S.sel.slice().sort().join('|')", put: "S.sel.slice().join('|')", test: HINT },
    { name: 'two of a link are one away too', find: "top===3?'One away…'", put: "top>=2?'One away…'", test: HINT },
    { name: 'a loss is shared like a win', find: '(st.win?(st.mist+', put: '(true?(st.mist+', test: DAYS },
    { name: 'without a mistake is nothing special', find: "(S.mist?'Solved':'Perfect')", put: "'Solved'", test: DAYS },
    { name: 'every day has the number of the first', file: KIT, find: 'keyDate(k || day()) - LAUNCH', put: "keyDate(k || '20261220') - LAUNCH", test: DAYS },
    { name: 'everybody gets another puzzle', find: 'const i=K.dailyIndex(PZ.length,SLUG)', put: 'const i=Math.floor(Math.random()*PZ.length)', test: SAME },
    { name: 'everybody has the names in other places', find: 'newState(i,K.hash(K.today()))', put: 'newState(i,Math.random()*1e9)', test: SAME },
    { name: 'the puzzle of the day never changes', find: 'const i=K.dailyIndex(PZ.length,SLUG)', put: "const i=K.dailyIndex(PZ.length,SLUG,'20261220')", test: SAME },
    { name: 'the leaderboard gets the mistakes for the clean score', find: "B.max('clean',MIST-S.mist)", put: "B.max('clean',S.mist)", test: PERFECT },
    { name: 'the wins go by tries, not by mistakes', find: "dist:S.win?S.mist:'X'", put: "dist:S.win?S.hist.length:'X'", test: PERFECT },
    { name: 'the stats window shows wins for the share of wins', file: KIT, find: 'Math.round(100 * o.wins / o.played)', put: 'o.wins', test: PERFECT },
    { name: 'a link found stays on the board', find: 'S.order.filter(n=>S.solved.indexOf(groupOf(n))<0)', put: 'S.order.slice()', test: FOUND },
    { name: 'the links at the end are in the order of the colours', find: 'return (ia<0?9+a:ia)-(ib<0?9+b:ib)', put: 'return a-b', test: FOUND },
    { name: 'the rules come every time', file: KIT, find: "store.set(c.slug + ':seen', true); openModal(how);", put: 'openModal(how);', test: FIRST },
    { name: 'a new player is not told the rules', file: KIT, find: "store.set(c.slug + ':seen', true); openModal(how);", put: "store.set(c.slug + ':seen', true);", test: FIRST },
    { name: 'Enter sends behind an open window', find: "&&!document.querySelector('.modal:not([hidden])')", put: '', test: FIRST },
    { name: 'a win is not written down', file: KIT, find: "    store.set('daily:' + slug, o);\n    var S", put: '    var S', test: 'four links found win' },
    { name: 'three of a link are not told', find: "top===3?'One away…':'Not a group.'", put: "'Not a group.'", test: 'four links found win' },
    { name: 'the same four cost twice', find: "{K.toast('You already tried that four.');return}", put: '{}', test: 'the fourth mistake loses, and the same four twice are not one' },
    { name: 'mistakes never run out', find: 'if(S.mist>=MIST){', put: 'if(false){', test: 'the fourth mistake loses, and the same four twice are not one' },
    { name: 'the colours are shared the wrong way round', find: 'h.g.map(g=>EM[g])', put: 'h.g.map(g=>EM[3-g])', test: SHARE },
    { name: 'the mistakes shared are the tries', find: "(st.mist+' mistake'", put: "(st.hist.length+' mistake'", test: SHARE },
    { name: 'a fifth name can be picked', find: 'else if(S.sel.length<4)S.sel.push(n);', put: 'else S.sel.push(n);', test: PICKS },
    { name: 'Shuffle lets the names go', find: 'K.shuffle(S.order);save()', put: 'K.shuffle(S.order);S.sel=[];save()', test: PICKS },
    { name: 'Shuffle is forgotten', find: 'K.shuffle(S.order);save()', put: 'K.shuffle(S.order)', test: PICKS },
    { name: 'an unlimited puzzle half done is thrown away', find: 'S=sv&&!sv.done&&PZ[sv.i]?sv:newState', put: 'S=newState', test: FREE },
    { name: 'a loss in unlimited keeps the streak', find: 'else K.unlimited(S.win)', put: 'else K.unlimited(true)', test: FREE },
    { name: 'a day missed keeps the streak', file: KIT, find: 'o.last === addDays(t, 1) ? o.streak : 0', put: 'true ? o.streak : 0', test: LAPSED },
    { name: 'the best streak goes with the streak', file: KIT, find: 'o.maxStreak = Math.max(o.maxStreak, o.streak);', put: 'o.maxStreak = o.streak;', test: LAPSED },
    { name: 'the puzzle of the day is not kept', find: "K.store.set(mode==='daily'?dayKeyS():SLUG+':unlcur',S)", put: '' },
    { name: 'unlimited counts for the day', find: "if(mode==='daily'){K.finish", put: 'if(true){K.finish' },
  ],
};
