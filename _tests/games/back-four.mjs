// Back Four: sixteen players, four links of four, four mistakes
import { football, mode, overOnPhone, KIT, NIGHT, midnight, nightBreak } from './_football.mjs';
import { seen, fourInARow, WON, LOST, counted, notCounted, untouched } from './_daily.mjs';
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
    'everything can be reached on a phone when it is over': overOnPhone(solve),
  },
  breaks: [
    { name: 'Enter on a button sends the four as well', find: "&&!(e.target.closest&&e.target.closest('button,a'))", put: '', test: ENTER },
    { name: 'Enter after a click on Shuffle shuffles again', find: 'if(b)b.blur()', put: '', test: ENTER },
    nightBreak,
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
