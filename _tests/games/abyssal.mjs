// Abyssal: seven prompts, 25 seconds each, and the rarest answer sinks deepest. Its own script has no hook, but S (the dive) and PROMPTS can be read
const say = async (t, s) => { await t.page.fill('#answerInput', s); if (t.touch) await t.press('#diveBtn'); else await t.key('Enter'); };
const rare = (t, tier) => t.eval(tier => S.prompts[S.i].recs.find(r => r.tier === tier)?.display, tier), next = t => t.press('#nextBtn'), sunk = t => t.needs(() => !document.querySelector('#reveal').hidden, 4000, 'the answer was never shown');
const dive = async (t, n, tier) => { for (let i = 0; i < n; i++) { const a = await t.eval(tier => { const r = S.prompts[S.i].recs; return (r.find(r => r.tier === tier) || r[0]).display; }, tier); await say(t, a); t.need(await t.eval(() => S.answered), `“${a}” was turned down: ` + await t.text('#fb')); await sunk(t); await next(t); } };
const depth = async t => { await t.run(1600); return [await t.text('#finalDepth'), await t.text('#finalPts')]; }, prompts = t => t.eval(() => S.prompts.map(p => p.q)), go = async (t, where) => { await t.press('#markBtn'); await t.press(`.menu-list [data-go=${where}]`); };
const days = o => ({ flags: { 'abyssal:v2': JSON.stringify({ days: Object.fromEntries(Object.entries(o).map(([d, pts]) => [d, { pts, results: [] }])), packs: {} }) } });
const STREAK = 'the streak of the last days is on the menu before today\'s dive', NIGHT = 'a dive finished after midnight counts for the day it was started';

export default {
  ready: () => typeof S === 'object' && !document.querySelector('#home').hidden,
  start: t => t.press('#startBtn'), playing: () => S.playing && !document.querySelector('#play').hidden, now: () => [S.i, S.pts, document.querySelector('#timeNum').textContent],
  play: async t => { await t.run(2500); await say(t, 'qqqq'); t.check(await t.eval(() => !S.answered) && /isn't on the list/.test(await t.text('#fb')), 'a wrong answer should leave you another try'); await dive(t, 1, 2); },
  noPause: ['computer', 'phone'],
  restart: async t => { await dive(t, 6, 0); await t.fits('the end'); await t.press('#againBtn'); }, fresh: () => S.mode === 'practice' && S.i === 0 && S.pts === 0 && document.querySelector('#roundLabel').textContent === 'Unlimited 1 of 7',
  toSave: t => t.press('#markBtn'), saves: ['abyssal:v2'], saved: () => ['#todayDepth', '#todayStreak', '#startSub'].map(s => document.querySelector(s).textContent),

  rules: {
    'the rarer the answer, the deeper it takes you': async t => {
      await t.press('#startBtn'); const pts = [10, 15, 30, 60, 85, 100], order = [], seen = []; let sum = 0;
      for (let i = 0; i < 6; i++) { const have = await t.eval(() => [0, 1, 2, 3, 4, 5].filter(k => S.prompts[S.i].byTier[k].length)); const tier = have.find(k => !order.includes(k)) ?? have.at(-1); order.push(tier); sum += pts[tier]; await say(t, await rare(t, tier)); await sunk(t); seen.push(+/^\+(\d+) pts/.exec(await t.text('#tierNote'))[1]); await next(t); }
      t.same(seen, order.map(k => pts[k]), `points for answers of the kinds ${order}`); t.check(new Set(order).size === 6, 'not every kind of answer came up: ' + order); await t.run(23500); t.need(await t.eval(() => !S.answered), 'the prompt was over before the 25 seconds were'); await t.run(2500); t.same(await t.text('#tierName'), 'Time\'s up', 'after 26 seconds'); await next(t); t.same(await depth(t), [(sum * 10).toLocaleString('en-US') + 'm', `${sum} of 700 points`], 'the depth at the end');
    },
    'a small typing mistake still counts': async t => { await t.press('#startBtn'); const [good, typo] = await t.eval(() => { for (const r of S.prompts[S.i].recs) { const d = r.display; if (/^[a-z]{9,}$/i.test(d)) { const s = d.slice(0, 5) + d.slice(6); if (lookup(S.prompts[S.i], s).rec === r) return [d, s]; } } }); await say(t, typo); await sunk(t); t.same([(await t.text('#tierName')).split(' · ')[0], await t.text('#autoNote')], [good, `Autocorrected from “${typo}”`], `what “${typo}” was taken for`); },
    'the day counts once, and other dives change nothing': { spec: days({ '2026-12-18': 200, '2026-12-19': 300 }), test: async t => {
      await t.press('#startBtn'); t.same(await t.text('#roundLabel'), 'Prompt 1 of 7', 'the first dive of the day'); const q = await prompts(t); await dive(t, 7, 0); t.same(await t.text('#endLabel'), 'Daily Dive #79 complete', 'the words at the end'); const d = (await depth(t))[0]; await t.press('#homeBtn'); const menu = async () => [(await t.text('#todayDepth')).split(' m')[0] + 'm', await t.text('#todayStreak')]; t.same(await menu(), [d, 'Streak: 3 days'], 'the depth and the streak on the menu');
      await t.press('#startBtn'); t.same(await t.text('#roundLabel'), 'Unlimited 1 of 7', 'the second dive of the day'); await dive(t, 7, 5); await go(t, 'archive'); await t.press('#archiveList li:nth-child(3) button'); t.check(JSON.stringify(await prompts(t)) !== JSON.stringify(q), 'another day has the same prompts as today'); await dive(t, 7, 5); await t.load(true); t.same(await menu(), [d, 'Streak: 3 days'], 'the menu after an Unlimited and an Archive dive, opened again');
    } },
    [STREAK]: { spec: days({ '2026-12-17': 90, '2026-12-18': 200, '2026-12-19': 300 }), test: async t => { await t.press('#menuBtn'); t.same(await t.text('#navStreak'), 'Streak: 3 days', 'the streak in the menu after three days in a row, with today still to play'); } },
    [NIGHT]: { spec: { date: '2026-12-20T23:59:50-05:00' }, test: async t => { await t.press('#startBtn'); await dive(t, 7, 0); t.same(await t.eval(() => Object.keys(JSON.parse(localStorage['abyssal:v2']).days)), ['2026-12-20'], 'the day the dive was written down for'); } },
  },
  breaks: [
    { name: 'midnight takes the day away', find: 'store.days[S.date]={pts', put: 'store.days[todayStr()]={pts', test: NIGHT },
    { name: 'the streak is over until you dive', find: 'if(!store.days[todayStr(d)]) d.setDate', put: 'if(false) d.setDate', test: STREAK },
    { name: 'every answer is worth the same', find: 'tier:rec.tier, pts:TIERS[rec.tier].pts', put: 'tier:rec.tier, pts:30', test: 'the rarer the answer, the deeper it takes you' },
    { name: 'the clock runs out and nothing happens', find: 'if(left<=0) timeUp();', put: '', test: 'the rarer the answer, the deeper it takes you' },
    { name: 'typing mistakes are not put right', find: 'if(best.bd<=best.lim && best.recs.length===1) return {rec:best.recs[0], corrected:true};', put: '', test: 'a small typing mistake still counts' },
    { name: 'an Unlimited dive counts for the day', find: 'else if(S.mode==="daily"){ store.days', put: 'else if(S.mode!=="archive"){ store.days', test: 'the day counts once, and other dives change nothing' },
    { name: 'every day has the same prompts', find: 'mulberry32(hashStr("abyssal-"+S.date))', put: 'mulberry32(7)', test: 'the day counts once, and other dives change nothing' },
    { name: 'the day is not saved', find: 'store.days[S.date]={pts:S.pts,results:S.results}; saveStore(store);', put: '' },
    { name: 'the Dive button does nothing', find: '$("answerForm").addEventListener("submit",submitAnswer);', put: '$("answerForm").addEventListener("submit",e=>e.preventDefault());', size: 'phone' },
  ],
};
