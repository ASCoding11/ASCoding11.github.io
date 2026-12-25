// Top Bins: name as much of a list as you can in three minutes
import { football, name, mode, overOnPhone, NIGHT, midnight, nightBreak } from './_football.mjs';
import { fourInARow, WON, LOST, counted, notCounted } from './_daily.mjs';
const list = t => t.eval(() => __game.L[__game.S.i].e.map(e => e[1])), half = l => Math.ceil(l.length / 2);
const outside = t => t.eval(() => { const l = __game.L[__game.S.i], on = l.e.map(e => e[1]); return { player: ['Wayne Hennessey', 'Gianluigi Buffon', 'Manuel Neuer'], club: ['Wrexham', 'Hull City', 'Fulham'], nation: ['Peru', 'Wales', 'Japan'] }[l.type].concat(__game.ITEMS[l.type].map(i => i.label)).find(n => __game.ITEMS[l.type].some(i => i.label === n) && !on.includes(n)); });

export default {
  ...football('top-bins'),
  start: t => t.press('#start'),
  playing: () => __game.S.t0 > 0 && !__game.S.done, now: () => [__game.S.f, document.querySelector('#clock').textContent],
  runsOn: true,                              // the three minutes go on under How to play, as they do when the page is closed
  play: async t => { const l = await list(t); await name(t, l[0]); await name(t, await outside(t)); await name(t, l[1]); },
  more: async t => name(t, (await list(t))[2]),
  restart: async t => { await mode(t, 'unl'); await t.press('#start'); for (const n of new Set(await list(t))) if (await t.eval(() => !__game.S.done)) await name(t, n); await t.needs(() => __game.S.done && document.querySelector('#res .lbl').textContent === 'Top bins!', 100, 'the whole list did not end it'); await notCounted(t, 'top-bins'); await t.press('#nextB'); await t.press('#start'); },
  fresh: () => !__game.S.f.length && document.querySelector('[data-m=unl]').classList.contains('on'),
  saved: () => [__game.S.f, document.querySelector('#slots').textContent],

  rules: {
    [NIGHT]: midnight('top-bins', t => t.press('#start'), async t => { const l = await list(t); for (const x of l.slice(0, half(l))) await name(t, x); await t.press('#giveUp'); }),
    'half of the list is a win, and only names on it count': { spec: fourInARow('top-bins'), test: async t => {
      const l = await list(t), n = half(l); await t.press('#start'); await name(t, await outside(t)); t.same(await t.text('#found'), `0 of ${l.length} found`, 'after a name that is not on the list'); await name(t, l[0]); await name(t, l[0]); t.same(await t.text('#found'), `1 of ${l.length} found`, 'after the same name twice');
      for (const x of l.slice(1, n)) await name(t, x); t.same(await t.eval(() => [...document.querySelectorAll('.slots .ok .nm')].map(e => e.textContent)), l.slice(0, n), 'the names in their places'); await t.press('#giveUp');
      t.same(await t.text('#res .big'), `${n} / ${l.length}`, 'the score at the end'); await counted(t, 'top-bins', { ...WON, score: n, dist: { [Math.min(10, n)]: 1 } }, () => __game.S.done && !document.querySelector('#res').hidden);
    } },
    'after three minutes it is over, and less than half is a loss': { spec: fourInARow('top-bins'), test: async t => {
      const l = await list(t), n = half(l) - 1; await t.press('#start'); const at = await t.eval(() => __clk.now); for (const x of l.slice(0, n)) await name(t, x); await t.run(178000 - await t.eval(at => __clk.now - at, at)); t.need(await t.eval(() => !__game.S.done), 'it ended before the three minutes were over'); t.check(/^0:0[12]$/.test(await t.text('#clock')), 'the clock near the end: ' + await t.text('#clock'));
      await t.run(3000); t.same([await t.text('#res .lbl'), await t.text('#res .big')], ["Time's up", `${n} / ${l.length}`], 'the words at the end'); await counted(t, 'top-bins', { ...LOST, score: n, dist: { [n]: 1 } }, () => __game.S.done);
    } },
    'everything can be reached on a phone when it is over': overOnPhone(async t => { await t.press('#start'); await t.press('#giveUp'); }),
  },
  breaks: [
    nightBreak,
    { name: 'the same name counts twice', find: 'if(!free.length){', put: 'if(!free.length){S.f.push(hit);render();', test: 'half of the list is a win, and only names on it count' },
    { name: 'half is not enough', find: 'n>=Math.ceil(l.e.length/2)', put: 'n>Math.ceil(l.e.length/2)', test: 'half of the list is a win, and only names on it count' },
    { name: 'the clock never ends it', find: 'function onTick(){if(remaining()<=0){finishNow();return}', put: 'function onTick(){', test: 'after three minutes it is over, and less than half is a loss' },
    { name: 'any score is a win', find: 'pass=n>=Math.ceil(l.e.length/2)', put: 'pass=true', test: 'after three minutes it is over, and less than half is a loss' },
    { name: 'the names found are not kept', find: "if(mode==='daily')K.store.set(dayKeyS(),S)", put: '' },
    { name: 'unlimited counts for the day', find: "if(mode==='daily'){K.finish", put: 'if(true){K.finish' },
  ],
};
