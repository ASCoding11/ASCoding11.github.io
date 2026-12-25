// Abyssal: seven prompts, 25 seconds each, and the rarest answer sinks deepest. Its own script has no hook, but S (the dive) and PROMPTS can be read
const say = async (t, s) => { await t.page.fill('#answerInput', s); if (t.touch) await t.press('#diveBtn'); else await t.key('Enter'); };
const rare = (t, tier) => t.eval(tier => S.prompts[S.i].recs.find(r => r.tier === tier)?.display, tier), next = t => t.press('#nextBtn'), sunk = t => t.needs(() => !document.querySelector('#reveal').hidden, 4000, 'the answer was never shown');
const dive = async (t, n, tier) => { for (let i = 0; i < n; i++) { const a = await t.eval(tier => { const r = S.prompts[S.i].recs; return (r.find(r => r.tier === tier) || r[0]).display; }, tier); await say(t, a); t.need(await t.eval(() => S.answered), `“${a}” was turned down: ` + await t.text('#fb')); await sunk(t); await next(t); } };
const depth = async t => { await t.run(1600); return [await t.text('#finalDepth'), await t.text('#finalPts')]; }, prompts = t => t.eval(() => S.prompts.map(p => p.q)), go = async (t, where) => { await t.press('#markBtn'); await t.press(`.menu-list [data-go=${where}]`); };
const days = o => ({ flags: { 'abyssal:v2': JSON.stringify({ days: Object.fromEntries(Object.entries(o).map(([d, pts]) => [d, { pts, results: [] }])), packs: {} }) } });
const STREAK = 'the streak of the last days is on the menu before today\'s dive', NIGHT = 'a dive finished after midnight counts for the day it was started';
// something typed that is close to an answer, but not close enough to be put right by itself
const near = t => t.eval(() => { const p = S.prompts[S.i]; for (const r of p.recs) { const d = r.display; if (!/^[a-z]{6,8}$/i.test(d)) continue; for (let i = 1; i < d.length - 2; i++) { const s = d.slice(0, i) + d.slice(i + 2), l = lookup(p, s); if (!l.rec && l.suggest && l.suggest[0] === r) return [s, d, TIERS[r.tier].pts]; } } return null; });
const log = t => t.eval(() => [...document.querySelectorAll('#log li')].map(l => [l.querySelector('.a').textContent, l.querySelector('.t').firstChild.textContent]));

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
    'a small typing mistake still counts': async t => { await t.press('#startBtn'); const found = await t.eval(() => { for (const r of S.prompts[S.i].recs) { const d = r.display; if (/^[a-z]{9,}$/i.test(d)) { const s = d.slice(0, 5) + d.slice(6); if (lookup(S.prompts[S.i], s).rec === r) return [d, s]; } } return null; }); t.need(found, 'one letter missing in a long answer, and none is put right'); const [good, typo] = found; await say(t, typo); await sunk(t); t.same([(await t.text('#tierName')).split(' · ')[0], await t.text('#autoNote')], [good, `Autocorrected from “${typo}”`], `what “${typo}” was taken for`); },
    'the day counts once, and other dives change nothing': { spec: days({ '2026-12-18': 200, '2026-12-19': 300 }), test: async t => {
      await t.press('#startBtn'); t.same(await t.text('#roundLabel'), 'Prompt 1 of 7', 'the first dive of the day'); const q = await prompts(t); await dive(t, 7, 0); t.same(await t.text('#endLabel'), 'Daily Dive #79 complete', 'the words at the end'); const d = (await depth(t))[0]; await t.press('#homeBtn'); const menu = async () => [(await t.text('#todayDepth')).split(' m')[0] + 'm', await t.text('#todayStreak')]; t.same(await menu(), [d, 'Streak: 3 days'], 'the depth and the streak on the menu');
      await t.press('#startBtn'); t.same(await t.text('#roundLabel'), 'Unlimited 1 of 7', 'the second dive of the day'); await dive(t, 7, 5); await go(t, 'archive'); await t.press('#archiveList li:nth-child(3) button'); t.check(JSON.stringify(await prompts(t)) !== JSON.stringify(q), 'another day has the same prompts as today'); await dive(t, 7, 5); await t.load(true); t.same(await menu(), [d, 'Streak: 3 days'], 'the menu after an Unlimited and an Archive dive, opened again');
    } },
    [STREAK]: { spec: days({ '2026-12-17': 90, '2026-12-18': 200, '2026-12-19': 300 }), test: async t => { await t.press('#menuBtn'); t.same(await t.text('#navStreak'), 'Streak: 3 days', 'the streak in the menu after three days in a row, with today still to play'); } },
    [NIGHT]: { spec: { date: '2026-12-20T23:59:50-05:00' }, test: async t => { await t.press('#startBtn'); await dive(t, 7, 0); t.same(await t.eval(() => Object.keys(JSON.parse(localStorage['abyssal:v2']).days)), ['2026-12-20'], 'the day the dive was written down for'); } },
    'a themed pack asks its own seven prompts and keeps the deepest dive you made in it': async t => {
      const pack = async tier => { await t.press('#packList [data-pack=food]'); const r = await t.eval(() => [new Set(S.prompts).size, S.prompts.every(p => PACKS.food.prompts.includes(p))]); await dive(t, 7, tier); const d = (await depth(t))[0]; await go(t, 'packs'); return [d, r]; }, best = id => t.eval(id => (/Best: ([\d,]+)/.exec(document.querySelector(`[data-pack=${id}]`).parentElement.textContent) || [])[1] || null, id);
      await go(t, 'packs'); t.same(await best('food'), null, 'the best before a first dive in the pack'); const [low, mine] = await pack(2); t.same(mine, [7, true], 'different prompts in the dive, and whether all are from the pack'); t.same(await best('food') + 'm', low, 'the best after the first dive'); const [high] = await pack(5); t.same(await best('food') + 'm', high, 'the best after a deeper dive'); const [worse] = await pack(0); t.check(worse !== high && low !== high, `the three dives should differ: ${[low, high, worse]}`);
      t.same(await best('food') + 'm', high, 'the best after a worse dive'); await t.load(true); t.same(await t.eval(() => document.querySelector('#todayBox').hidden), true, 'today’s dive still to be made'); await go(t, 'packs'); t.same([await best('food') + 'm', await best('movies')], [high, null], 'the best of this pack and of another, the game opened again');
    },
    'a near miss asks what you meant, and Enter once more or a click takes it': async t => {
      await t.press('#startBtn');
      for (const how of ['Enter', 'click']) {
        let a = await near(t); for (let i = 0; i < 2 && !a; i++) { await dive(t, 1, 0); a = await near(t); } t.need(a, 'no near miss to be had in these prompts'); const [typed, meant, pts] = a, had = await t.eval(() => S.pts); await say(t, typed); t.same([await t.eval(() => [S.answered, S.pts]), await t.text('.sugg')], [[false, had], meant], `after typing “${typed}”: answered, points, and what the game asks about`);
        if (how === 'Enter') await t.key('Enter'); else await t.press('.sugg'); await sunk(t); t.same([(await t.text('#tierName')).split(' · ')[0], await t.eval(() => S.pts)], [meant, had + pts], `the answer taken with ${how}, and your points`); await next(t);
      }
    },
    'the end lists every answer with its points, also in the text to share, and can be looked at again all day': async t => {
      await t.press('#startBtn'); const want = [], marks = []; for (const tier of [5, 0, -1, 4, 3, 2, 0]) { if (tier < 0) { await t.run(25500); want.push(['No answer', '+0']); marks.push('❌'); await sunk(t); await next(t); continue; } const [a, p, e] = await t.eval(tier => { const r = S.prompts[S.i].recs, x = r.find(r => r.tier === tier) || r[0], T = TIERS[x.tier]; return [x.display, '+' + T.pts, T.emoji]; }, tier); want.push([a, p]); marks.push(e); await dive(t, 1, tier); }
      t.same(await log(t), want, 'the seven answers at the end'); const sum = want.reduce((s, [, p]) => s + +p, 0), d = (sum * 10).toLocaleString('en-US'); t.same(await depth(t), [d + 'm', `${sum} of 700 points`], 'depth and points at the end'); const text = () => t.eval(() => document.querySelector('#shareText').value), one = await text(); t.check(one.includes('#79') && one.includes(d + ' m') && one.endsWith(' ' + marks.join('')), `the text to share should have the number of the dive, ${d} m and ${marks.join('')}: ${one}`);
      await t.load(true); await t.press('#viewToday'); t.same([await log(t), await text()], [want, one], 'the answers and the text to share, looked at again later that day'); await t.press('#menuBtn'); await t.run(400); await t.press('.navlink[data-go=daily]'); t.same([await t.eval(() => S.playing), await log(t)], [false, want], 'whether today’s dive can be made twice, and what the menu shows instead');
    },
    'a past dive keeps its depth in the archive, and has the same prompts every time': async t => {
      const row = () => t.eval(() => { const l = document.querySelector('#archiveList li:nth-child(2)'); return [(/([\d,]+) m$/.exec(l.querySelector('.l span').textContent) || [])[1] || null, l.querySelector('button').textContent]; }), again = '#archiveList li:nth-child(2) button';
      await go(t, 'archive'); t.same(await row(), [null, 'Play'], 'a day before you dived it'); await t.press(again); const q = await prompts(t); await dive(t, 7, 4); const d = (await depth(t))[0].slice(0, -1); await t.load(true); t.same(await t.eval(() => document.querySelector('#todayBox').hidden), true, 'today’s dive still to be made'); await go(t, 'archive'); t.same(await row(), [d, 'Replay'], 'that day in the archive, the game opened again'); for (const n of ['second', 'third']) { await t.press(again); t.same(await prompts(t), q, `the prompts of that day the ${n} time`); await go(t, 'archive'); }
    },
  },
  breaks: [
    { name: 'a worse dive in a pack takes the best away', find: 'Math.max(prev||0,S.pts)', put: 'S.pts', test: 'a themed pack asks its own seven prompts and keeps the deepest dive you made in it' },
    { name: 'packs ask what every dive asks', find: 'map(i=>S.pack.prompts[i])', put: 'map(i=>PROMPTS[i])', test: 'a themed pack asks its own seven prompts and keeps the deepest dive you made in it' },
    { name: 'the second Enter only asks again', find: 'if(S.sug && S.sug.raw===raw) return acceptAnswer', put: 'if(false) return acceptAnswer', test: 'a near miss asks what you meant, and Enter once more or a click takes it' },
    { name: 'a suggestion cannot be clicked', find: 'if(S.sug && !S.answered) acceptAnswer(', put: 'if(false) acceptAnswer(', test: 'a near miss asks what you meant, and Enter once more or a click takes it' },
    { name: 'the text to share forgets a prompt without an answer', find: 'r.tier>=0?TIERS[r.tier].emoji:"❌"', put: 'r.tier>=0?TIERS[r.tier].emoji:""', test: 'the end lists every answer with its points, also in the text to share, and can be looked at again all day' },
    { name: 'today can be dived twice', find: 'if(today) renderEnd("daily",today.pts,today.results); else startDive("daily");', put: 'startDive("daily");', test: 'the end lists every answer with its points, also in the text to share, and can be looked at again all day' },
    { name: 'the archive forgets your dive', find: 'store.archive[S.date]={pts', put: 'store.archive[todayStr()]={pts', test: 'a past dive keeps its depth in the archive, and has the same prompts every time' },
    { name: 'past dives get other prompts each time', find: '(mode==="daily"||mode==="archive") ? mulberry32', put: '(mode==="daily") ? mulberry32', test: 'a past dive keeps its depth in the archive, and has the same prompts every time' },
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
