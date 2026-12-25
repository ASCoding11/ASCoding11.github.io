// Back Four: sixteen players, four links of four, four mistakes
import { football, mode, overOnPhone, KIT, NIGHT, midnight, nightBreak } from './_football.mjs';
import { fourInARow, WON, LOST, counted, notCounted } from './_daily.mjs';
const groups = t => t.eval(() => __game.PZ[__game.S.i].map(g => g[1]));
const send = async (t, names, key) => {
  if (await t.eval(() => __game.S.sel.length)) await t.press('#desel');
  for (const n of names) await t.press(`.tile:nth-child(${1 + await t.eval(n => [...document.querySelectorAll('.tile')].findIndex(e => e.textContent === n), n)})`);
  if (key) await t.key(key); else await t.press('#sub'); await t.run(300);
};
const solve = async t => { for (const g of await groups(t)) await send(t, g); };
const wrong = (g, i) => [g[0][0], g[0][1], g[0][2], g[1][i]];
const left = t => t.eval(() => document.querySelectorAll('#dots i:not(.used)').length);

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
    'everything can be reached on a phone when it is over': overOnPhone(solve),
  },
  breaks: [
    nightBreak,
    { name: 'a win is not written down', file: KIT, find: "    store.set('daily:' + slug, o);\n    var S", put: '    var S', test: 'four links found win' },
    { name: 'three of a link are not told', find: "top===3?'One away…':'Not a group.'", put: "'Not a group.'", test: 'four links found win' },
    { name: 'the same four cost twice', find: "{K.toast('You already tried that four.');return}", put: '{}', test: 'the fourth mistake loses, and the same four twice are not one' },
    { name: 'mistakes never run out', find: 'if(S.mist>=MIST){', put: 'if(false){', test: 'the fourth mistake loses, and the same four twice are not one' },
    { name: 'the puzzle of the day is not kept', find: "K.store.set(mode==='daily'?dayKeyS():SLUG+':unlcur',S)", put: '' },
    { name: 'unlimited counts for the day', find: "if(mode==='daily'){K.finish", put: 'if(true){K.finish' },
  ],
};
