// Stat Duel: has the second player a higher or a lower number? Ten calls a day, one miss ends it
import { football, mode, overOnPhone, DAY, NIGHT, midnight, nightBreak } from './_football.mjs';
import { fourInARow, WON, LOST, counted, notCounted } from './_daily.mjs';
const call = async (t, right) => { const up = await t.eval(() => { const s = __game.S.steps[__game.S.at]; return FBK.PL[s.b][s.s] > FBK.PL[s.a][s.s]; }); await t.press(`[data-hl=${up === right ? 'h' : 'l'}]`); await t.run(1400); };
const calls = async (t, n) => { for (let i = 0; i < n; i++) { t.need(await t.eval(() => !__game.S.done), `the run ended after ${i} right calls`); await call(t, true); } };
const SWITCH = 'a miss in Unlimited does not end the daily run', SAME = 'everybody gets the same ten calls on a day, and the next day others', KEYS = 'the arrow keys call too, once for each pair, and not under an open window';
const TIE = 'two players with the same number are right either way', SHARE = 'what you share is the run of the day, also after a run in Unlimited';
const LEFT = 'a best streak in Unlimited is kept when you leave before a miss', AGAIN = 'a call is still made when the page is opened again right after it', TAB = 'what another tab saved stays when an Unlimited run here is left or ends';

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
    [LEFT]: async t => {
      const best = async () => +(await t.text('#meta span:last-child')).replace(/\D/g, ''), kept = () => t.eval(() => { const u = JSON.parse(localStorage['stat-duel:unl'] || '{}'); return [u.best, u.played]; });
      await mode(t, 'unl'); await calls(t, 2); await mode(t, 'daily'); await mode(t, 'unl'); t.same(await best(), 2, 'the best streak after two right calls and a look at the daily run'); await calls(t, 3); await t.load(true); await mode(t, 'unl'); t.same(await best(), 3, 'the best streak after closing the page at three');
      await calls(t, 4); await t.eval(() => __clk.away(true)); t.same(await kept(), [4, 0], 'the best streak, and runs that ended, while the page is put away at four'); await t.eval(() => __clk.away(false)); await calls(t, 1); await call(t, false); t.same([await kept(), await t.eval(() => __game.S.res.length)], [[5, 1], 6], 'the same after coming back for one more and a miss, and the calls of that run');
      await t.press('#nextB'); await calls(t, 1); await mode(t, 'daily'); t.same(await kept(), [5, 1], 'the same after leaving with less');
    },
    [TAB]: async t => {
      const other = best => t.eval(best => { localStorage['stat-duel:unl'] = JSON.stringify({ played: 7, wins: 0, streak: 2, best }); }, best), kept = async (want, words) => t.same(await t.eval(() => { const u = JSON.parse(localStorage['stat-duel:unl']); return [u.played, u.streak, u.best]; }), want, 'runs that ended, the last one and the best streak after ' + words);
      await mode(t, 'unl'); await calls(t, 2); await other(9); await t.load(true); await kept([7, 2, 9], 'closing a page that was open all along'); await mode(t, 'unl'); await calls(t, 3); await other(1); await t.eval(() => __clk.away(true)); await kept([7, 2, 3], 'putting the page away at three'); await t.load(true); await kept([7, 2, 3], 'closing it after that');
      await mode(t, 'unl'); await calls(t, 1); await other(9); await call(t, false); await kept([8, 1, 9], 'a miss');
    },
    [AGAIN]: { spec: fourInARow('stat-duel'), test: async t => {
      const now = () => t.eval(() => [__game.S.res, __game.S.at, __game.S.done]), press = async right => { const up = await t.eval(() => { const s = __game.S.steps[__game.S.at]; return FBK.PL[s.b][s.s] > FBK.PL[s.a][s.s]; }); await t.press(`[data-hl=${up === right ? 'h' : 'l'}]`); };
      await press(true); await t.load(true); t.same(await now(), [[true], 1, false], 'the calls, the pair it is at and whether the run is over, after a right call and opening the page again at once'); await press(false); await t.load(true); t.same(await now(), [[true, false], 1, true], 'the same after a miss'); await counted(t, 'stat-duel', { ...LOST, score: 1, tries: 2, dist: { 1: 1 } }, () => __game.S.done);
    } },
    'everything can be reached on a phone when it is over': overOnPhone(t => call(t, false)),
  },
  breaks: [
    nightBreak,
    { name: 'the last call lands in the other run', find: 'if(!ok){S.done=true}', put: 'if(!ok){setTimeout(()=>{S.done=true;end()},1300)}', test: SWITCH },
    { name: 'the Daily run button loses the best streak', find: 'if(settle)settle();leave();', put: 'if(settle)settle();', test: LEFT },
    { name: 'closing the page loses the best streak', find: "addEventListener('pagehide',leave);", put: '', test: LEFT },
    { name: 'putting the page away loses the best streak', find: 'if(document.hidden)leave()', put: '', test: LEFT },
    { name: 'leaving with less takes the best of another tab away', find: 'if(over||n>u.best){u.best=Math.max(u.best,n);', put: 'if(true){u.best=n;', test: TAB },
    { name: 'a run that is only left counts as ended', find: 'if(over){u.played++', put: 'if(true){u.played++', test: LEFT },
    { name: 'a miss is forgotten when Unlimited is pressed', find: 'save();if(S.done)end();', put: 'const was=S;setTimeout(()=>{if(was===S){save();if(S.done)end()}},1000);', test: 'a miss in the daily run counts when Unlimited is pressed right after it' },
    { name: 'a call is only saved when the next pair comes', find: 'save();if(S.done)end();', put: 'setTimeout(()=>{save();if(S.done)end()},1000);', test: AGAIN },
    { name: 'lower counts as higher', find: "(hl==='h'?b>a:b<a)", put: 'b>a', test: 'ten right calls are a perfect run' },
    { name: 'a wrong call does not end the run', find: "if(!ok){S.done=true}\n  else if(mode==='daily')", put: "if(mode==='daily')", test: 'a wrong call ends the run, and four right are no win' },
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
