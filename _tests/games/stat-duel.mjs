// Stat Duel: has the second player a higher or a lower number? Ten calls a day, one miss ends it
import { football, mode, overOnPhone, DAY, NIGHT, midnight, nightBreak } from './_football.mjs';
import { fourInARow, WON, LOST, counted, notCounted } from './_daily.mjs';
const call = async (t, right) => { const up = await t.eval(() => { const s = __game.S.steps[__game.S.at]; return FBK.PL[s.b][s.s] > FBK.PL[s.a][s.s]; }); await t.press(`[data-hl=${up === right ? 'h' : 'l'}]`); await t.run(1400); };
const calls = async (t, n) => { for (let i = 0; i < n; i++) { t.need(await t.eval(() => !__game.S.done), `the run ended after ${i} right calls`); await call(t, true); } };
const SWITCH = 'a miss in Unlimited does not end the daily run';

export default {
  ...football('stat-duel'),
  playing: () => !__game.S.done && !!document.querySelector('[data-hl]'),
  play: t => calls(t, 2), more: t => calls(t, 1),
  restart: async t => { await mode(t, 'unl'); await calls(t, 1); await call(t, false); await t.needs(() => __game.S.done, 100, 'a wrong call did not end the streak'); await notCounted(t, 'stat-duel'); await t.press('#nextB'); },
  fresh: () => __game.S.unl && !__game.S.res.length && document.querySelector('#streak b').textContent === '0',
  saves: ['stat-duel:day:' + DAY, 'stat-duel:unl'],

  rules: {
    [NIGHT]: midnight('stat-duel', t => calls(t, 1), t => calls(t, 9)),
    'ten right calls are a perfect run': { spec: fourInARow('stat-duel'), test: async t => {
      await calls(t, 10); t.same([await t.text('#res .lbl'), await t.text('#res .big')], ['Perfect run', '10 / 10 right'], 'the words at the end'); await counted(t, 'stat-duel', { ...WON, score: 10, tries: 10, dist: { 10: 1 } }, () => __game.S.done && !document.querySelector('#res').hidden);
    } },
    'a wrong call ends the run, and four right are no win': { spec: fourInARow('stat-duel'), test: async t => {
      await calls(t, 4); await call(t, false); t.same([await t.text('#res .lbl'), await t.text('#res .big')], ['Run over', '4 / 10 right'], 'the words at the end'); await counted(t, 'stat-duel', { ...LOST, score: 4, tries: 5, dist: { 4: 1 } }, () => __game.S.done && !document.querySelector('[data-hl]'));
    } },
    'five right calls are a win': { spec: fourInARow('stat-duel'), test: async t => { await calls(t, 5); await call(t, false); await counted(t, 'stat-duel', { ...WON, score: 5, tries: 6, dist: { 5: 1 } }, () => __game.S.done); } },
    'the best streak in Unlimited is kept': async t => { await mode(t, 'unl'); await calls(t, 3); await call(t, false); await t.load(true); await mode(t, 'unl'); await call(t, false); t.same(await t.text('#meta span:last-child'), 'Best streak 3', 'the best streak after a worse one'); },
    [SWITCH]: async t => { await mode(t, 'unl'); await t.press(`[data-hl=${await t.eval(() => { const s = __game.S.steps[0]; return FBK.PL[s.b][s.s] > FBK.PL[s.a][s.s]; }) ? 'l' : 'h'}]`); await mode(t, 'daily'); await t.run(2000); t.check(await t.eval(() => !__game.S.done && !localStorage['daily:stat-duel']), 'the daily run is over without a single call'); t.same(await t.eval(() => JSON.parse(localStorage['stat-duel:unl']).played), 1, 'unlimited runs that ended'); },
    'a miss in the daily run counts when Unlimited is pressed right after it': { spec: fourInARow('stat-duel'), test: async t => {
      await calls(t, 2); await t.press(`[data-hl=${await t.eval(() => { const s = __game.S.steps[2]; return FBK.PL[s.b][s.s] > FBK.PL[s.a][s.s]; }) ? 'l' : 'h'}]`); await mode(t, 'unl'); await t.run(2000); t.check(await t.eval(() => __game.S.unl && !__game.S.done && !__game.S.res.length), 'the unlimited run is over without a single call'); await t.press('#fbSt .x'); await mode(t, 'daily');
      await counted(t, 'stat-duel', { ...LOST, score: 2, tries: 3, dist: { 2: 1 } }, () => __game.S.done);
    } },
    'everything can be reached on a phone when it is over': overOnPhone(t => call(t, false)),
  },
  breaks: [
    nightBreak,
    { name: 'the last call lands in the other run', find: 'if(settle)settle();', put: '', test: SWITCH },
    { name: 'lower counts as higher', find: "(hl==='h'?b>a:b<a)", put: 'b>a', test: 'ten right calls are a perfect run' },
    { name: 'a wrong call does not end the run', find: "if(!ok){S.done=true}\n    else if(mode==='daily')", put: "if(mode==='daily')", test: 'a wrong call ends the run, and four right are no win' },
    { name: 'four right are a win', find: 'PASS=5', put: 'PASS=4', test: 'a wrong call ends the run, and four right are no win' },
    { name: 'five right are no win', find: 'PASS=5', put: 'PASS=6', test: 'five right calls are a win' },
    { name: 'the best streak is the last one', find: 'u.best=Math.max(u.best,n)', put: 'u.best=n', test: 'the best streak in Unlimited is kept' },
    { name: 'the run of the day is not kept', find: "if(mode==='daily')K.store.set(dayKeyS(),S)", put: '' },
    { name: 'unlimited counts for the day', find: "if(mode==='daily'){K.finish", put: 'if(true){K.finish' },
  ],
};
