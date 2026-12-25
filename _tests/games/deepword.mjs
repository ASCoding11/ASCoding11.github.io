// Deepword: eight questions a day, the rarer the answer the deeper you go; and Blowfish Brawl with friends
const asked = t => t.needs(() => __dw.G.scene === 'dive' && __dw.D.state === 'typing', 9000, 'the question never came up');
const send = async (t, w, box = '#ans', go = '#submit') => { if (t.touch) { await t.press(box); await t.page.keyboard.type(w); await t.press(go); } else { await t.page.keyboard.type(w); await t.key('Enter'); } };
// the answer at this place of what people say most (1 = most said), 'gem' the day's best find, 'deep' another of the hand-picked rare ones
const word = (t, place) => t.eval(place => { const d = __dw, p = d.P[d.D.picks[d.D.i]], g = d.seafloorFind(p, d.D.seed); const e = place === 'gem' ? g : place === 'deep' ? d.gemPool(p).find(e => e !== g) : d.said(p)[place - 1]; return e ? e.raw : null; }, place);
const answer = async (t, place) => { await asked(t); await send(t, await word(t, place)); await t.needs(() => __dw.D.state === 'reveal', 9000, 'a right answer was not taken'); };
const next = async t => { await t.run(500); await t.press('#next'); };
const rest = async (t, place) => { for (let i = await t.eval(() => __dw.D.i); i < 8; i++) { await answer(t, place); await next(t); } await t.needs(() => __dw.G.scene === 'results', 3000, 'no results after eight questions'); };

export default {
  ready: () => window.__dw && __dw.P.length > 900,
  start: async t => { await t.press('#practice'); await asked(t); },
  playing: () => __dw.G.scene === 'dive' && __dw.D.on && !__dw.G.paused,
  now: () => [__dw.D.i, __dw.D.total, document.querySelector('#airN').textContent],
  play: async t => { for (const place of [1, 4]) { await answer(t, place); await next(t); } },
  noPause: ['phone'],                        // only Esc opens it: see the bug list
  pause: async t => { t.air = +await t.text('#airN'); await t.key('Escape'); }, paused: () => __dw.G.paused,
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
    'a small slip in a well-known answer still counts': async t => {
      await t.press('#practice'); await answer(t, 1); await t.eval(() => { __dw.D.picks[1] = __dw.P.findIndex(p => p.q === 'Name a country in Africa'); }); await next(t); await asked(t);
      await send(t, 'Nigerja'); await t.needs(() => __dw.D.state === 'reveal', 6000, '“Nigerja” was refused'); t.same(await t.text('#rAns'), 'Nigeria', 'what “Nigerja” was read as'); t.check(await t.eval(() => __dw.D.pts[1]) >= 10, 'it gave no points');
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
    { name: 'every answer is worth the same', find: 'function pointsFor(R){return Math.max(10,Math.round(R))}', put: 'function pointsFor(R){return 50}', test: 'the rarer the answer, the more it scores and the deeper you go' },
    { name: 'a point is 10 m', find: 'const M_PER_PT=15;', put: 'const M_PER_PT=10;', test: 'the rarer the answer, the more it scores and the deeper you go' },
    { name: 'the day is not saved', find: "store.set('days',days);", put: '', test: 'today’s dive counts once, with its streak and best depth' },
    { name: 'the air never runs out', find: 'if(left<=0)submitDive(true);', put: '', test: 'a wrong answer costs nothing, no answer in 30 seconds scores nothing' },
    { name: 'spelling has to be perfect', find: 'function guess(', put: 'function guess(){return null}function guess0(', test: 'a small slip in a well-known answer still counts' },
    { name: 'the same answer counts twice', find: "if(first[e.n]){res[s.u]={a:e.raw,w:'dup'};continue}", put: '', test: 'online' },
    { name: 'the dive in progress is not kept', find: "if(D.daily)store.set('today',", put: "if(D.daily)store.set('todayy'," },
    { name: 'the pause does not stop the air', find: 'D.deadline=performance.now()+D.left;', put: '' },
  ],
};
