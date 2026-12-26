// Stat Duel: has the second player a higher or a lower number? Ten calls a day, one miss ends it
import { football, mode, overOnPhone, DAY, NIGHT, midnight, nightBreak } from './_football.mjs';
import { fourInARow, WON, LOST, counted, notCounted } from './_daily.mjs';
const call = async (t, right) => { const up = await t.eval(() => { const s = __game.S.steps[__game.S.at]; return FBK.PL[s.b][s.s] > FBK.PL[s.a][s.s]; }); await t.press(`[data-hl=${up === right ? 'h' : 'l'}]`); await t.run(1400); };
const calls = async (t, n) => { for (let i = 0; i < n; i++) { t.need(await t.eval(() => !__game.S.done), `the run ended after ${i} right calls`); await call(t, true); } };
const SWITCH = 'a miss in Unlimited does not end the daily run', SAME = 'everybody gets the same ten calls on a day, and the next day others', KEYS = 'the arrow keys call too, once for each pair, and not under an open window';
const TIE = 'two players with the same number are right either way', SHARE = 'what you share is the run of the day, also after a run in Unlimited';
const LEFT = 'a streak in Unlimited counts when you leave it for the daily run', AGAIN = 'a miss is still a miss when the page is opened again right after it';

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
    [SAME]: async t => {
      const run = async () => { await mode(t, 'unl'); await mode(t, 'daily'); return t.eval(() => __game.S.steps.map(s => [s.a, s.b, s.s].join())); }, first = await run();
      t.same([first.length, new Set(first.flatMap(s => s.split(',').slice(0, 2))).size], [10, 11], 'calls in the run of the day, and players in it'); await t.eval(() => __clk.seed(4711)); t.same(await run(), first, 'the calls of the same day, with other random numbers');
      await t.eval(() => __fb.setToday('20261221')); const next = await run(); t.check(next.length === 10 && !next.some(s => first.includes(s)), 'the next day has calls of the day before: ' + next.join(' '));
    },
    [KEYS]: async t => {
      const right = () => t.eval(() => { const s = __game.S.steps[__game.S.at]; return FBK.PL[s.b][s.s] > FBK.PL[s.a][s.s] ? ['ArrowUp', 'ArrowDown'] : ['ArrowDown', 'ArrowUp']; }), made = () => t.eval(() => __game.S.res);
      let [yes, no] = await right(); await t.press('#fbHelp'); await t.key(yes); t.same(await made(), [], 'the calls after a key with How to play open'); await t.press('#fbHow .cta'); await t.key(yes); await t.key(yes); await t.key(no); t.same(await made(), [true], 'the calls after the right key and two more while its answer is on the screen');
      await t.run(1400); t.same(await t.eval(() => [__game.S.at, __game.S.res, __game.S.done]), [1, [true], false], 'the pair it is at, the calls and whether the run is over'); [yes, no] = await right(); await t.key(no); await t.run(1400); t.same([await made(), await t.eval(() => __game.S.done)], [[true, false], true], 'the calls after the wrong key, and whether the run is over');
    },
    [TIE]: async t => {
      await mode(t, 'unl'); await t.eval(day => { const of = {}, P = __game.POOL.filter(p => p.caps != null); P.forEach(p => (of[p.caps] ||= []).push(p.id)); const [a, b, c] = Object.values(of).find(l => l.length > 2), steps = __game.makeRun(FBK.rng(1), 10); steps[0] = { a, b, s: 'caps' }; steps[1] = { a: b, b: c, s: 'caps' }; localStorage['stat-duel:day:' + day] = JSON.stringify({ steps, at: 0, res: [], done: false }); }, DAY); await mode(t, 'daily');
      const shown = () => t.eval(() => [...document.querySelectorAll('.duel .val')].map(e => e.textContent)); await t.press('[data-hl=h]'); const [a, b] = await shown(); t.check(/^\d+$/.test(a) && a === b, `the two numbers are not the same: ${a} and ${b}`); t.same(await t.eval(() => __game.S.res), [true], 'Higher'); await t.run(1400); await t.press('[data-hl=l]'); t.same(await t.eval(() => __game.S.res), [true, true], 'Higher, and then Lower');
    },
    [SHARE]: async t => {
      const shared = async () => { await t.eval(() => { window.__fbLastShare = ''; }); await t.press('#fbShare2'); return t.eval(() => __fbLastShare); }; await calls(t, 3); await t.press('#fbStats'); t.check(!await t.seen('#fbShare2'), 'a run that is not over can be shared'); await t.press('#fbSt .x'); await call(t, false); await t.needs(() => !document.querySelector('#fbSt').hidden, 4000, 'the stats never came up'); const day = await shared();
      t.check(/(^|\D)3\/10\D/.test(day) && day.includes('✅✅✅❌') && !day.includes('✅✅✅✅'), 'three right calls and a miss are shared as: ' + day); await t.press('#fbSt .x'); await mode(t, 'unl'); await calls(t, 1); await t.press('#fbStats'); t.same(await shared(), day, 'what is shared after a call in Unlimited');
    },
    [LEFT]: async t => { await mode(t, 'unl'); await calls(t, 3); await mode(t, 'daily'); await mode(t, 'unl'); t.same((await t.text('#meta span:last-child')).replace(/\D/g, ''), '3', 'the best streak after three right calls and a look at the daily run'); },
    [AGAIN]: async t => { await calls(t, 1); await t.press(`[data-hl=${await t.eval(() => { const s = __game.S.steps[1]; return FBK.PL[s.b][s.s] > FBK.PL[s.a][s.s]; }) ? 'l' : 'h'}]`); t.same(await t.eval(() => __game.S.res), [true, false], 'the calls after a right one and a wrong one'); await t.load(true); t.same(await t.eval(() => __game.S.res), [true, false], 'the same calls after opening the page again'); },
    'everything can be reached on a phone when it is over': overOnPhone(t => call(t, false)),
  },
  known: [
    { test: LEFT, has: 'the best streak after three right calls and a look at the daily run', bug: 'a best streak in Unlimited is lost when you press Daily run or close the page before you miss' },
    { test: AGAIN, has: 'the same calls after opening the page again', bug: 'open the page again within about a second of a miss in the daily run, and the miss never happened: the same call is asked again' },
  ],
  breaks: [
    nightBreak,
    { name: 'the last call lands in the other run', find: 'if(settle)settle();', put: '', test: SWITCH },
    { name: 'lower counts as higher', find: "(hl==='h'?b>a:b<a)", put: 'b>a', test: 'ten right calls are a perfect run' },
    { name: 'a wrong call does not end the run', find: "if(!ok){S.done=true}\n    else if(mode==='daily')", put: "if(mode==='daily')", test: 'a wrong call ends the run, and four right are no win' },
    { name: 'four right are a win', find: 'PASS=5', put: 'PASS=4', test: 'a wrong call ends the run, and four right are no win' },
    { name: 'five right are no win', find: 'PASS=5', put: 'PASS=6', test: 'five right calls are a win' },
    { name: 'the best streak is the last one', find: 'u.best=Math.max(u.best,n)', put: 'u.best=n', test: 'the best streak in Unlimited is kept' },
    { name: 'the run of the day is not kept', find: "if(mode==='daily')K.store.set(dayKeyS(),S)", put: '' },
    { name: 'the run of the day is a random one', find: "K.rng(K.hash('stat-duel:'+K.today()))", put: 'Math.random', test: SAME },
    { name: 'the same run every day', find: "K.hash('stat-duel:'+K.today())", put: "K.hash('stat-duel:')", test: SAME },
    { name: 'a key counts again while the answer is on the screen', find: 'if(busy||S.done)return;', put: 'if(S.done)return;', test: KEYS },
    { name: 'the keys call under an open window', find: "if(document.querySelector('.modal:not([hidden])'))return;", put: '', test: KEYS },
    { name: 'a tie is a miss', find: 'const ok=b===a||(', put: 'const ok=(', test: TIE },
    { name: 'Unlimited is shared as the run of the day', find: 'const st=K.store.get(dayKeyS(),null)||S;', put: 'const st=S;', test: SHARE },
    { name: 'unlimited counts for the day', find: "if(mode==='daily'){K.finish", put: 'if(true){K.finish' },
  ],
};
