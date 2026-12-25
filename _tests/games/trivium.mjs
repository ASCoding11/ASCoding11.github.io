// Trivium: ten questions a day, quick games, Survival, Blitz and live contests
const answer = async (t, ok = true) => { const i = await t.eval(ok => (__tv.solo.cur.right + (ok ? 0 : 1)) % 4, ok); if (t.touch) await t.press(`#soloAns .a${i}`); else await t.key('1234'[i]); };
const next = async t => { if (t.touch) await t.press('#soloNext'); else await t.key('Enter'); };
const both = async (t, ok) => { await answer(t, ok); await next(t); };
const stat = (t, n) => t.text(`#resBox .stats div:nth-child(${n}) b`);
const quick = async (t, diff, time) => { await t.press(`#quickDiff [data-v="${diff}"]`); await t.press(`#quickTime [data-v="${time}"]`); await t.press('#quickGo'); };

export default {
  ready: () => window.__tv && document.querySelector('#dailyStatus').textContent,  still: true,
  start: t => t.press('#quickGo'), playing: () => __tv.solo && !document.querySelector('#solo').hidden,
  now: () => [__tv.solo.i, __tv.solo.score, document.querySelector('#soloTimer').textContent],
  play: async t => { await t.run(1200); await both(t); await t.run(600); await both(t, false); await t.run(500); },
  more: async t => { await both(t); await t.run(300); },      // (nothing pauses it: after every answer it waits for Next anyway)
  restart: async t => { await t.press('#soloQuit'); await t.needs(() => !document.querySelector('#results').hidden, 500, 'no results after quitting'); await t.fits('results'); await t.press('#againBtn'); },
  fresh: () => __tv.solo.i === 0 && __tv.solo.score === 0,
  toSave: async t => { await t.press('#soloQuit'); await t.press('#dailyGo'); await t.run(800); await both(t); await both(t, false); await both(t); },
  saves: ['trivium.daily.2026-12-20', 'trivium.seen'], savedAt: t => t.press('#dailyGo'), saved: () => [__tv.solo.i, __tv.solo.score, document.querySelector('#soloQ').textContent, document.querySelector('#soloScore').textContent],

  rules: {
    'without a timer a question is worth 1,000 to 1,500, and a row of right answers adds up to 500': async t => {
      await quick(t, 1, 0); const gains = []; for (let i = 0; i < 8; i++) { const was = await t.eval(() => __tv.solo.score); await t.run(900); await both(t, i !== 6); gains.push(await t.eval(() => __tv.solo.score) - was); }
      t.same(gains, [1000, 1100, 1200, 1300, 1400, 1500, 0, 1000], 'points for six right, one wrong and one right, all Easy'); for (let i = 0; i < 2; i++) await both(t); t.same([await t.text('#resBox h2'), await stat(t, 1), await stat(t, 3)], ['9 of 10 right', '10,800', '6'], 'the results');
      await t.press('#menuBtn'); await quick(t, 3, 0); await both(t); t.same(await t.text('#soloScore'), '1,500', 'one Hard question');
    },
    'a slow answer scores less, and no answer in time scores nothing': async t => {
      await quick(t, 1, 20); await t.run(10000); await answer(t); const s = await t.eval(() => __tv.solo.score); t.check(s >= 740 && s <= 750, `an Easy question answered after 10 of 20 seconds gave ${s} points instead of 750`); await next(t);
      await t.run(19500); t.same(await t.eval(() => __tv.solo.answered), false, 'answered after 19.5 seconds'); await t.run(700); t.check((await t.text('#soloVerdict')).startsWith('Time\'s up.'), 'the time ran out and nothing said so'); t.same(await t.eval(() => [__tv.solo.score, __tv.solo.streak]), [s, 0], 'points and streak after no answer');
    },
    'the daily ten counts once, with its streak': async t => {
      await t.eval(() => { localStorage['trivium.streak'] = '{"cur":3,"best":5,"last":"2026-12-19"}'; }); await t.load(true); await t.press('#dailyGo'); const asked = await t.eval(() => __tv.solo.items.map(x => x.id)); t.same(new Set(asked).size, 10, 'different questions in the ten');
      for (let i = 0; i < 10; i++) { await t.run(500); await both(t, i % 5 !== 2); } const pts = await stat(t, 1); t.same([await t.text('.grid-emoji'), await stat(t, 2), await stat(t, 3), await stat(t, 4)], ['🟩🟩🟥🟩🟩🟩🟩🟥🟩🟩', '8/10', '4', '5'], 'the row of squares, right answers, streak and best streak');
      await t.load(true); t.check((await t.text('#dailyStatus')).endsWith(`streak 4 · you scored ${pts}`), 'the menu after opening the game again says: ' + await t.text('#dailyStatus')); await t.press('#dailyGo'); t.same([await t.seen('#results'), await stat(t, 1)], [true, pts], 'pressing it again shows the results, not a second go');
    },
    'Survival ends at the third wrong answer and keeps the best': async t => {
      const go = async n => { await t.press('#survGo'); for (let i = 0; i < n; i++) await both(t); for (let i = 0; i < 3; i++) { t.need(await t.eval(() => !document.querySelector('#solo').hidden), `it was over after ${i} wrong answers`); await both(t, false); } t.need(await t.seen('#results'), 'three wrong answers did not end it'); const r = [await t.text('#resBox h2'), await stat(t, 3)]; await t.press('#menuBtn'); return r; };
      t.same(await go(6), ['6 right — a new best!', '6'], 'the first game'); t.same(await go(2), ['2 right', '6'], 'a worse one'); await t.load(true); t.same(await t.text('#survBest'), 'Your best: 6 right', 'the best after opening the game again');
    },
    'Blitz lasts a minute, less three seconds for a wrong answer': async t => {
      await t.press('#blitzGo'); const t0 = await t.eval(() => __clk.now); for (let i = 0; i < 5; i++) { await answer(t); await t.run(500); } await answer(t, false); await t.run(1000); t.same(await t.eval(() => __tv.solo.results.length), 6, 'questions answered');
      await t.run(56500 - (await t.eval(() => __clk.now) - t0)); t.check(await t.seen('#solo'), 'it ended before 57 seconds'); await t.run(1000); t.need(await t.seen('#results'), 'it went on after 57 seconds'); t.same([await t.text('#resBox h2'), await t.eval(() => localStorage['trivium.best.blitz'])], ['5 right — a new best!', '5'], 'the end of the minute');
    },
  },
  online: {
    stays: Infinity,                         // a player who goes keeps their place in the contest
    join: async (t, room, seat) => {
      const name = t.uid.slice(0, 8); if (!seat) { await t.press('#hostPlays'); await t.page.fill('#hostName', name); await t.press('#hostForm [type=submit]'); await t.needs(() => __tv.state && __tv.players.length === 1, 6000, 'no contest: ' + await t.text('#hostMsg')); t.db.code = await t.text('#codeLbl'); }
      else { await t.page.fill('#joinCode', t.db.code); await t.page.fill('#joinName', name); await t.press('#joinForm [type=submit]'); await t.needs(() => __tv.state && __tv.players.length, 6000, 'could not get in: ' + await t.text('#joinMsg')); }
    },
    players: () => __tv.players.length,
    // one right and one wrong answer: the host's screen marks them, and both screens show the same points
    then: async (a, b, both) => {
      await a.press('#hostButtons .primary'); a.need(await both(3000, async () => await b.eval(() => __tv.state.phase === 'question')), 'the question did not come up in the other window'); a.same(await b.text('#stage h2'), await a.text('#stage h2'), 'the question in the other window');
      const right = await a.eval(() => { const c = __tv.state.current, q = TRIVIA.cats.flatMap(c => c.rows).find(r => r[1] === c.q); return c.opts.indexOf(q[2]); }); await both(1500); await b.key('1234'[right]); await both(300); await a.key('1234'[(right + 1) % 4]);
      a.need(await both(5000, async () => await b.eval(() => __tv.state.phase === 'reveal')), 'everybody answered and the answer did not come'); const rows = x => x.eval(() => __tv.board().map(r => [r.name, r.pts, r.right])), r = await rows(a);
      a.check(r[0][0] === 'tester02' && r[0][1] >= 850 && r[0][2] === 1, 'the right answer should lead the board: ' + JSON.stringify(r)); a.same(r[1], ['tester01', 0, 0], 'the wrong one'); a.same(await rows(b), r, 'the board in the other window'); a.check(/^Right! \+/.test(await b.text('.youbox b')) && await a.text('.youbox b') === 'Not this time', 'what the two players are told');
    },
  },
  breaks: [
    { name: 'a row of right answers adds nothing', find: 'const streakBonus = s => s >= 2 ?', put: 'const streakBonus = s => s >= 99 ?', test: 'without a timer a question is worth 1,000 to 1,500, and a row of right answers adds up to 500' },
    { name: 'being quick is worth nothing', find: 'const base = speed && limit ?', put: 'const base = false ?', test: 'a slow answer scores less, and no answer in time scores nothing' },
    { name: 'the daily is not marked as done', find: 'done: true, pts', put: 'done: false, pts', test: 'the daily ten counts once, with its streak' },
    { name: 'the streak starts over every day', find: 'st.last === ys ? st.cur + 1 : 1', put: '1', test: 'the daily ten counts once, with its streak' },
    { name: 'a wrong answer costs no life', find: 'if (m === "survival" && !ok) solo.lives--;', put: '', test: 'Survival ends at the third wrong answer and keeps the best' },
    { name: 'a worse game replaces the best', find: 'if (solo.newBest) store.set(k,', put: 'store.set(k,', test: 'Survival ends at the third wrong answer and keeps the best' },
    { name: 'a wrong answer costs no time', find: 'solo.endsAt -= 3000', put: 'solo.endsAt -= 0', test: 'Blitz lasts a minute, less three seconds for a wrong answer' },
    { name: 'the host marks the wrong answer', find: 'if (a.v === right){', put: 'if (a.v !== right){', test: 'online' },
    { name: 'the day in progress is not kept', find: 'if (m === "daily"){ store.set("trivium.daily." + solo.date,', put: 'if (m === "daily"){ store.set("trivium.dayly." + solo.date,' },
    { name: 'the next question never comes', find: '$("soloNext").onclick = () => { if (solo && solo.answered) nextSolo(); };', put: '', size: 'phone' },
  ],
};
