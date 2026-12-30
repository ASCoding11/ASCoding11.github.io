// Deepword: eight questions a day, the rarer the answer the deeper you go; and Blowfish Brawl with friends
const asked = t => t.needs(() => __dw.G.scene === 'dive' && __dw.D.state === 'typing', 9000, 'the question never came up');
const send = async (t, w, box = '#ans', go = '#submit') => { if (t.touch) { await t.press(box); await t.page.keyboard.type(w); await t.press(go); } else { await t.page.keyboard.type(w); await t.key('Enter'); } };
// the answer at this place of what people say most (1 = most said), 'gem' the day's best find, 'deep' another of the hand-picked rare ones
const word = (t, place) => t.eval(place => { const d = __dw, p = d.P[d.D.picks[d.D.i]], g = d.seafloorFind(p, d.D.seed); const e = place === 'gem' ? g : place === 'deep' ? d.gemPool(p).find(e => e !== g) : d.said(p)[place - 1]; return e ? e.raw : null; }, place);
const answer = async (t, place) => { await asked(t); await send(t, await word(t, place)); await t.needs(() => __dw.D.state === 'reveal', 9000, 'a right answer was not taken'); };
const next = async t => { await t.run(500); await t.press('#next'); };
const rest = async (t, place) => { for (let i = await t.eval(() => __dw.D.i); i < 8; i++) { await answer(t, place); await next(t); } await t.needs(() => __dw.G.scene === 'results', 3000, 'no results after eight questions'); };

const NIGHT = 'a dive finished after midnight counts for its own day, streak and all', TAB = 'finishing yesterday\'s dive in an old tab leaves today\'s half-done one alone',
  AHEAD = 'a dive saved while the clock was wrong does not stop today\'s from being kept', DONE = 'finishing yesterday\'s dive in an old tab leaves the answers of today\'s finished one alone';
const late = { date: '2026-12-20T23:59:40-05:00', flags: { 'deepword:days': '{"20261218":600,"20261219":300}', 'deepword:best': '600', 'deepword:dives': '2' } }, midnight = t => t.needs(() => new Date().getDate() === 21, 40000, 'midnight never came');

export default {
  ready: () => window.__dw && __dw.P.length > 900,
  start: async t => { await t.press('#practice'); await asked(t); },
  playing: () => __dw.G.scene === 'dive' && __dw.D.on && !__dw.G.paused,
  now: () => [__dw.D.i, __dw.D.total, document.querySelector('#airN').textContent],
  play: async t => { for (const place of [1, 4]) { await answer(t, place); await next(t); } },
  pause: async t => { t.air = +await t.text('#airN'); await t.press('#pauseBtn'); }, paused: () => __dw.G.paused,
  resume: async t => { await t.run(4000); await t.press('#resume'); await t.run(50); const n = +await t.text('#airN'); t.check(n >= t.air - 1, `the air went on during the pause, from ${t.air} to ${n} seconds`); },
  more: async t => { await answer(t, 11); await next(t); },
  restart: async t => { await rest(t, 1); await t.fits('results'); await t.press('#rAgain'); await asked(t); },
  fresh: () => __dw.D.i === 0 && __dw.D.total === 0 && document.querySelector('#dPts').textContent === '0',
  toSave: async t => { await t.press('#quit'); await t.press('#daily'); for (const place of [4, 11]) { await answer(t, place); await next(t); } },
  saves: ['deepword:today'], savedAt: async t => { await t.press('#daily'); await asked(t); }, saved: () => [__dw.D.i, __dw.D.ans, __dw.D.total, document.querySelector('#pq').textContent],

  rules: {
    'the rarer the answer, the more it scores and the deeper you go': async t => {
      await t.press('#daily'); let sum = 0;   // (the third question that day is about words, which have bands of their own)
      for (const [place, pts, tier] of [[1, 10, 'Shallows'], [4, 30, 'Reef'], [1, 10, 'Shallows'], [11, 50, 'Drop-off'], [31, 70, 'Deep water'], ['deep', 90, 'Abyss'], ['gem', 100, 'Seafloor']]) {
        await answer(t, place); sum += pts; t.same([await t.text('#rTier'), await t.text('#rPts'), await t.text('#dPts')], [tier, `+${pts} pts · ${(pts * 15).toLocaleString('en-US')} m deeper`, String(sum)], `the answer said ${typeof place === 'number' ? 'at place ' + place : 'by hardly anyone (' + place + ')'}: its tier, points and the total`); await next(t);
      }
      await rest(t, 1); t.same([await t.text('#rDepth'), await t.text('#rTot')], ['5,550 m', '370 pts'], 'the depth and points on the results');
    },
    'today’s dive counts once, with its streak and best depth': async t => {
      await t.eval(() => { localStorage['deepword:days'] = '{"20261217":900,"20261218":600,"20261219":300}'; localStorage['deepword:best'] = '900'; localStorage['deepword:dives'] = '3'; }); await t.load(true);
      const menu = async () => [await t.text('#mStreak'), await t.text('#mBest'), await t.text('#mDives'), await t.text('#daily')];
      t.same(await menu(), ['3', '900 m', '3', 'Daily Dive'], 'the menu before the dive'); await t.press('#daily'); await rest(t, 1); t.same([await t.text('#rDepth'), await t.text('#rStreak'), await t.text('#rBest')], ['1,200 m', '4', '1,200 m'], 'depth, streak and best on the results');
      await t.load(true); t.same(await menu(), ['4', '1,200 m', '4', 'Today\'s results'], 'the menu after opening the game again'); await t.press('#daily'); t.same([await t.eval(() => __dw.G.scene), await t.text('#rDepth')], ['results', '1,200 m'], 'pressing it again shows the results, not a second dive');
    },
    'a wrong answer costs nothing, no answer in 30 seconds scores nothing': async t => {
      await t.press('#practice'); await asked(t); const t0 = await t.eval(() => __clk.now); await send(t, 'zzzqqq'); await t.run(1500); t.same(await t.eval(() => [__dw.D.state, __dw.D.i, __dw.D.ans.length]), ['typing', 0, 0], 'after an answer that is not on the list'); t.check(/isn't on the list/.test(await t.text('#ansHint')), 'nothing says that the answer is wrong');
      await t.run(1000); for (let i = 0; i < 6; i++) await t.key('Backspace'); await t.needs(() => __dw.D.state === 'reveal', 40000, 'the air never ran out');
      const s = Math.round((await t.eval(() => __clk.now) - t0) / 1000); t.check(s >= 29 && s <= 31, `the air lasted ${s} seconds, not 30`); await t.run(300);
      t.same([await t.text('#rAns'), await t.text('#rPts'), await t.eval(() => __dw.D.total)], ['Out of air', '+0', 0], 'after the air ran out'); await next(t); await asked(t); t.same(await t.text('#dProg'), '2 / 8', 'the next question');
    },
    [NIGHT]: { spec: late, test: async t => {
      await t.press('#daily'); await answer(t, 1); await midnight(t); await next(t); await rest(t, 1); t.same([await t.text('#rDepth'), await t.text('#rStreak')], ['1,200 m', '3'], 'the depth and the streak on the results');
      t.same(await t.eval(() => JSON.parse(localStorage['deepword:days'])), { 20261218: 600, 20261219: 300, 20261220: 1200 }, 'the days in the save');
    } },
    // the other tab is three questions into the new day
    [TAB]: { spec: late, test: async t => {
      await t.press('#daily'); await answer(t, 1); await midnight(t); const newer = await t.eval(() => localStorage['deepword:today'] = JSON.stringify({ ...JSON.parse(localStorage['deepword:today']), day: '20261221', ans: ['a', 'b', 'c'], pts: [10, 10, 10] }));
      await next(t); await rest(t, 1); t.same(await t.eval(() => localStorage['deepword:today']), newer, 'the half-done dive of the new day, once the old one is finished');
    } },
    [DONE]: { spec: late, test: async t => {
      await t.press('#daily'); await answer(t, 1); await midnight(t); await next(t); const newer = await t.eval(() => { localStorage.removeItem('deepword:today'); return localStorage['deepword:last'] = JSON.stringify({ day: '20261221', picks: __dw.D.picks, ans: Array(8).fill('a'), pts: Array(8).fill(10), rs: Array(8).fill(10), ks: [], ns: [] }); });
      await rest(t, 1); t.same(await t.eval(() => localStorage['deepword:last']), newer, 'the answers of today, once the old dive is finished'); t.same(await t.eval(() => Object.keys(JSON.parse(localStorage['deepword:days'])).sort()), ['20261218', '20261219', '20261220'], 'days with a dive');
    } },
    [AHEAD]: { spec: { flags: { 'deepword:today': '{"day":"20270105","picks":[],"ans":[],"pts":[]}' } }, test: async t => {
      await t.press('#daily'); await answer(t, 1); await t.load(true); t.same(await t.eval(() => { const s = JSON.parse(localStorage['deepword:today']); return [s.day, s.ans.length]; }), ['20261220', 1], 'the day of the dive that is kept, and its answers');
    } },
    'a small slip in a well-known answer still counts': async t => {
      await t.press('#practice'); await answer(t, 1); await t.eval(() => { __dw.D.picks[1] = __dw.P.findIndex(p => p.q === 'Name a country in Africa'); }); await next(t); await asked(t);
      await send(t, 'Nigerja'); await t.needs(() => __dw.D.state === 'reveal', 6000, '“Nigerja” was refused'); t.same(await t.text('#rAns'), 'Nigeria', 'what “Nigerja” was read as'); t.check(await t.eval(() => __dw.D.pts[1]) >= 10, 'it gave no points');
    },
    '“a cat” counts as “cat”, and the reveal doesn’t say it was read as something else': async t => {
      await t.press('#practice'); await answer(t, 1); await t.eval(() => { __dw.D.picks[1] = __dw.P.findIndex(p => p.q === 'Name a nocturnal animal'); }); await next(t); await asked(t);
      await send(t, 'A Bat'); await t.needs(() => __dw.D.state === 'reveal', 6000, '“A Bat” was refused'); t.same((await t.text('#rAns')).toLowerCase(), 'bat', 'what “A Bat” was read as'); t.check(await t.eval(() => __dw.D.pts[1]) >= 10, 'it gave no points'); t.check(!/read as/.test(await t.eval(() => document.body.innerText)), 'the reveal says what it was read as')
    },
    'a past dive asks that day’s questions and counts for nothing, and a missed day ends the streak': { spec: { flags: { 'deepword:days': '{"20261216":900,"20261217":600,"20261219":300}', 'deepword:best': '900', 'deepword:dives': '3' } }, test: async t => {
      const menu = async () => [await t.text('#mStreak'), await t.text('#mBest'), await t.text('#mDives'), await t.text('#daily')], kept = () => t.eval(() => ['days', 'best', 'dives', 'last', 'today'].map(k => localStorage.getItem('deepword:' + k)));
      const was = await menu(), had = await kept(); t.same(was, ['1', '900 m', '3', 'Daily Dive'], 'the menu, with the 18th missed'); await t.press('#pastBox summary'); await t.press('#pastList li:nth-child(1) button'); await asked(t);
      t.same(await t.eval(() => __dw.D.picks), await t.eval(() => __dw.picksFor('20261219')), 'the questions of yesterday’s dive'); t.check(await t.eval(() => __dw.D.picks.join() !== __dw.picksFor('20261220').join()), 'yesterday’s dive asks today’s questions'); await rest(t, 1);
      t.same([await t.text('#rDepth'), await t.text('#rStreak'), await t.text('#rBest')], ['1,200 m', '1', '900 m'], 'depth, streak and best on the results'); t.same(await kept(), had, 'what is saved after it'); await t.press('#rMenu'); await t.run(200); t.same(await menu(), was, 'the menu after it');
    } },
    'a practice topic asks only that topic, eight different questions, and the next dive too': async t => {
      const asks = () => t.eval(() => { const l = __dw.D.picks.map(i => __dw.P[i]); return [l.length, new Set(l).size, [...new Set(l.map(p => p.cat))].sort().join()]; }); await t.press('#practice'); await asked(t); t.same((await asks())[2].split(',').length, 8, 'topics in a dive on any topic'); await t.press('#quit');
      await t.page.selectOption('#pTopic', 'animals'); await t.press('#practice'); await asked(t); t.same([await asks(), await t.text('#pcat')], [[8, 8, 'animals'], 'Animals'], 'the questions, how many different ones, their topics, and the topic on the card'); await answer(t, 1); await t.eval(() => { __dw.D.i = 6; }); await next(t); await rest(t, 1); await t.press('#rAgain'); await asked(t); t.same(await asks(), [8, 8, 'animals'], 'the same of the next dive');
    },
    'a practice dive pauses with its button, with Esc and by itself when you leave; the Daily never does': async t => {
      const air = async () => +await t.text('#airN'), held = async (why, go) => { const a = await air(); await go(); t.check(await t.eval(() => __dw.G.paused), `${why} does not pause`); await t.press('#resume'); await t.run(50); const b = await air(); t.check(b >= a - 1, `${why}: the air went from ${a} to ${b}`); };
      const leave = async () => { await t.eval(() => __clk.away(true)); await t.run(20000); await t.eval(() => __clk.away(false)); await t.run(300); };
      await t.press('#practice'); await asked(t); await held('the Pause button', async () => { await t.press('#pauseBtn'); await t.run(9000); }); if (!t.touch) await held('Esc', async () => { await t.key('Escape'); await t.run(9000); }); await held('leaving the app', leave);
      await t.press('#helpBtn'); await held('leaving the app with How to play open', leave); t.same([await t.seen('#help'), await t.seen('#helpBtn')], [false, true], 'How to play and its button after that');
      await answer(t, 1); await leave(); t.check(await t.eval(() => !__dw.G.paused && __dw.D.state === 'reveal'), 'leaving with the answer up pauses, though no air is used');
      await t.press('#quit'); await t.press('#daily'); await asked(t); t.check(!await t.seen('#pauseBtn'), 'the Daily has a Pause button'); await t.eval(() => __clk.away(true)); await t.run(5000); await t.eval(() => __clk.away(false)); await t.run(300); t.check(await t.eval(() => !__dw.G.paused), 'the Daily paused');
    },
    'a near miss offers what you may have meant, and pressing it gives the full points': async t => {
      await t.press('#practice'); await answer(t, 1); await t.eval(() => { const d = __dw, i = d.P.findIndex(p => p.q === 'Name a country in Africa'); d.D.picks[1] = d.D.picks[2] = i; }); await next(t); await asked(t); await send(t, 'Lesotho'); await t.needs(() => __dw.D.state === 'reveal', 6000, '“Lesotho” was not taken'); const full = await t.eval(() => __dw.D.pts[1]); t.check(full > 10, `“Lesotho” is worth ${full}`); await next(t); await asked(t);
      await send(t, 'Resotho'); await t.run(1500); t.same([await t.eval(() => [__dw.D.state, __dw.D.ans.length]), await t.text('#ansHint .sugg')], [['typing', 2], 'Lesotho'], 'after “Resotho”: still asking, two answers given, and the button'); await t.press('#ansHint .sugg'); await t.needs(() => __dw.D.state === 'reveal', 3000, 'pressing what you meant does nothing'); t.same([await t.text('#rAns'), await t.eval(() => __dw.D.pts[2])], ['Lesotho', full], 'the answer and its points');
    },
    'with bots: silence is a puff, three pop you, but never everyone at once; the last one swimming wins': async t => {
      // the waits between rounds and the rounds nobody answers, cut short
      const hurry = async (ph, words) => { await t.needs(ph => { const { B } = __dw; if (B.ph !== ph && B.rs) B.rs.dur = Math.min(B.rs.dur, 300); return B.ph === ph; }, 9000, words, ph); }, judged = async () => { await hurry('reveal', 'the round was never judged'); return t.eval(() => [__dw.B.rs.pl.map(u => __dw.B.rs.pf[u] || 0).sort().join(''), document.querySelector('#bAlive').textContent]); };
      const quiet = async puffs => { await hurry('round', 'no question came'); await t.eval(puffs => { const { B } = __dw; for (const u in B.bots) B.bots[u] = { a: '', t: 0, done: true }; if (puffs) for (const u of B.rs.pl) B.rs.pf[u] = puffs; }, puffs); };
      await t.page.fill('#name', 'Wren'); await t.page.fill('#room', 'solo'); await t.press('#joinRoom'); await t.needs(() => __dw.G.scene === 'lobby' && __dw.B.host, 12000, 'could not get into a room of your own'); await t.press('#startBrawl'); await quiet(); t.same(await judged(), ['1111', '4 swimming'], 'the puffs of all four, and how many are left, after a round nobody answers');
      await quiet(2); t.same(await judged(), ['2222', '4 swimming'], 'the same when all four would pop at once'); await quiet();
      await send(t, await t.eval(() => __dw.entriesOf(__dw.makePrompt(__dw.B.rs.pr))[0].raw), '#bAns', '#bSend'); t.same(await judged(), ['2333', '1 swimming'], 'the same when only you answer'); await hurry('over', 'one is left and the match goes on'); t.same([await t.text('#oTitle'), await t.text('#oList li:first-child .a'), await t.eval(() => document.querySelectorAll('#oList li').length)], ['You win!', 'Wren', 4], 'the results: title, first name, how many');
      await t.press('#rematch'); await quiet(); t.same(await t.eval(() => [__dw.B.rs.rn, __dw.B.rs.pl.length, __dw.B.rs.out.length, Object.keys(__dw.B.rs.pf).length]), [1, 4, 0, 0], 'the rematch: round, players, popped, puffed');
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __dw.G.scene === 'lobby', 9000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => (__dw.Net.refs ? 1 + [...__dw.Net.others.keys()].filter(k => __dw.Net.live(k)).length : 0),
    // the same answer twice: whoever was first is safe, the other puffs up, and the third puff is out
    then: async (a, b, both) => {
      a.need(await both(6000, () => a.eval(() => __dw.B.host)), 'nobody became the host'); await a.press('#botsChk'); await both(500); await a.press('#startBrawl'); a.need(await both(9000, async () => await a.eval(() => __dw.B.ph === 'round') && await b.eval(() => __dw.B.ph === 'round')), 'the match did not start in both windows');
      a.same(await b.text('#bq'), await a.text('#bq'), 'the question in the other window'); await a.eval(() => { const g = __dw.B.rs; g.pf[g.pl.find(u => u !== __dw.Net.uid)] = 2; });
      const w = await a.eval(() => __dw.entriesOf(__dw.makePrompt(__dw.B.rs.pr))[0].raw); await send(a, w, '#bAns', '#bSend'); await both(400); await send(b, w, '#bAns', '#bSend');
      a.need(await both(9000, async () => await b.eval(() => __dw.B.ph === 'reveal')), 'the round was never judged'); const said = await b.text('#bReveal'); a.check(/tester01.*safe/.test(said) && /tester02.*already said · puff · POP!/.test(said), 'the second to send the same answer should pop: ' + said);
      a.need(await both(9000, async () => await b.eval(() => __dw.G.scene === 'over')), 'the match did not end with one left'); a.same([await a.text('#oTitle'), await b.text('#oTitle')], ['You win!', 'tester01 wins!'], 'who won, in the two windows');
    },
  },
  breaks: [
    { name: 'an older dive deletes the one of today', find: "if(!newer('today'))store.del('today');", put: "store.del('today');", test: TAB },
    { name: 'an older dive writes over the one of today', find: "if(D.daily&&!newer('today'))store.set(", put: "if(D.daily)store.set(", test: TAB },
    { name: 'a dive from a day to come blocks the one of today', find: '&&s.day<=dayKey()}', put: '}', test: AHEAD },
    { name: 'an older dive takes the place of the finished one', find: "if(!newer('last'))store.set(", put: "store.set(", test: DONE },
    { name: 'after midnight the dive counts for the new day', find: 'if(!days[D.day]){days[D.day]=depth;', put: 'if(!days[dayKey()]){days[dayKey()]=depth;', test: NIGHT },
    { name: 'every answer is worth the same', find: 'function pointsFor(R){return Math.max(10,Math.round(R))}', put: 'function pointsFor(R){return 50}', test: 'the rarer the answer, the more it scores and the deeper you go' },
    { name: 'a point is 10 m', find: 'const M_PER_PT=15;', put: 'const M_PER_PT=10;', test: 'the rarer the answer, the more it scores and the deeper you go' },
    { name: 'the day is not saved', find: "store.set('days',days);", put: '', test: 'today’s dive counts once, with its streak and best depth' },
    { name: 'the air never runs out', find: 'if(left<=0)submitDive(true);', put: '', test: 'a wrong answer costs nothing, no answer in 30 seconds scores nothing' },
    { name: 'spelling has to be perfect', find: 'function guess(', put: 'function guess(){return null}function guess0(', test: 'a small slip in a well-known answer still counts' },
    { name: 'the same answer counts twice', find: "if(first[e.n]){res[s.u]={a:e.raw,w:'dup'};continue}", put: '', test: 'online' },
    { name: 'a past dive counts as today’s', find: 'if(D.daily){\n    const days=', put: 'if(true){\n    const days=', test: 'a past dive asks that day’s questions and counts for nothing, and a missed day ends the streak' },
    { name: 'a missed day keeps the streak', find: 'while(days[dayKey(d)]){n++;', put: 'while(n<Object.keys(days).length){n++;', test: 'a past dive asks that day’s questions and counts for nothing, and a missed day ends the streak' },
    { name: 'a past dive asks today’s questions', find: 'opts.day?picksFor(opts.day)', put: 'opts.day?picksFor(day)', test: 'a past dive asks that day’s questions and counts for nothing, and a missed day ends the streak' },
    { name: 'the next dive forgets the topic', find: 'startDive(false,{cat:D.cat})', put: 'startDive(false)', test: 'a practice topic asks only that topic, eight different questions, and the next dive too' },
    { name: 'the topic is not asked for', find: "startDive(false,{cat:$('pTopic').value})", put: 'startDive(false)', test: 'a practice topic asks only that topic, eight different questions, and the next dive too' },
    { name: 'a suggestion you press is only typed in', find: "$('ans').value=e.raw;submitDive(false,e)", put: "$('ans').value=e.raw", test: 'a near miss offers what you may have meant, and pressing it gives the full points' },
    { name: 'everyone can pop at once', find: 'if(popped.length===alive.length&&alive.length>1)', put: 'if(false)', test: 'with bots: silence is a puff, three pop you, but never everyone at once; the last one swimming wins' },
    { name: 'silence costs nothing', find: "if(res[u].w!=='ok'){pf[u]", put: "if(res[u].w!=='ok'&&res[u].w!=='none'){pf[u]", test: 'with bots: silence is a puff, three pop you, but never everyone at once; the last one swimming wins' },
    { name: 'the dive in progress is not kept', find: "if(D.daily&&!newer('today'))store.set('today',", put: "if(D.daily)store.set('todayy'," },
    { name: 'the pause does not stop the air', find: 'D.deadline=performance.now()+D.left;', put: '' },
    { name: 'the Pause button does nothing', find: "$('pauseBtn').addEventListener('click',pauseDive);", put: '', test: 'a practice dive pauses with its button, with Esc and by itself when you leave; the Daily never does' },
    { name: 'the Daily gets a Pause button', find: "name!=='dive'||G.mode!=='practice';", put: "name!=='dive';", test: 'a practice dive pauses with its button, with Esc and by itself when you leave; the Daily never does' },
    { name: 'leaving the app is no pause', find: "document.addEventListener('visibilitychange',pauseAway);", put: '', test: 'a practice dive pauses with its button, with Esc and by itself when you leave; the Daily never does' },
    { name: 'leaving with How to play open loses its button', find: "if(!$('help').hidden)closeHelp();pauseDive()", put: 'pauseDive()', test: 'a practice dive pauses with its button, with Esc and by itself when you leave; the Daily never does' },
    { name: 'leaving pauses with the answer up', find: "||D.state==='reveal')return;", put: ')return;', test: 'a practice dive pauses with its button, with Esc and by itself when you leave; the Daily never does' },
  ],
};
