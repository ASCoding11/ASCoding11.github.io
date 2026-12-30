// Trivium: ten questions a day, quick games, Survival, Blitz and live contests
const answer = async (t, ok = true) => { const i = await t.eval(ok => (__tv.solo.cur.right + (ok ? 0 : 1)) % 4, ok); if (t.touch) await t.press(`#soloAns .a${i}`); else await t.key('1234'[i]); };
const next = async t => { if (t.touch) await t.press('#soloNext'); else await t.key('Enter'); };
const both = async (t, ok) => { await answer(t, ok); await next(t); };
const stat = (t, n) => t.text(`#resBox .stats div:nth-child(${n}) b`);
const quick = async (t, diff, time) => { await t.press(`#quickDiff [data-v="${diff}"]`); await t.press(`#quickTime [data-v="${time}"]`); await t.press('#quickGo'); };

const MIDNIGHT = 'the daily ten finished after midnight keeps the streak', TEN = 'the daily ten counts when the tenth is answered';

export default {
  ready: () => window.__tv && document.querySelector('#dailyStatus').textContent,  still: true,
  start: t => t.press('#quickGo'), playing: () => __tv.solo && !document.querySelector('#solo').hidden,
  now: () => [__tv.solo.i, __tv.solo.score, document.querySelector('#soloTimer').textContent],
  pause: t => t.press('#soloPause'), paused: () => document.querySelector('#solo').classList.contains('paused'), resume: t => t.press('#soloResume'),
  play: async t => { await t.run(1200); await both(t); await t.run(600); await both(t, false); await t.run(500); },
  more: async t => { await both(t); await t.run(300); },
  restart: async t => { await t.press('#soloQuit'); await t.needs(() => !document.querySelector('#results').hidden, 500, 'no results after quitting'); await t.fits('results'); await t.press('#againBtn'); },
  fresh: () => __tv.solo.i === 0 && __tv.solo.score === 0,
  toSave: async t => { await t.press('#soloQuit'); await t.press('#dailyGo'); await t.run(800); await both(t); await both(t, false); await both(t); },
  saves: ['trivium.daily.2026-12-20', 'trivium.seen'], savedAt: t => t.press('#dailyGo'), saved: () => [__tv.solo.i, __tv.solo.score, document.querySelector('#soloQ').textContent, document.querySelector('#soloScore').textContent],

  rules: {
    'a pause stops the clock and covers the question': async t => {
      await quick(t, 'mix', '20'); await t.run(4000); const left = await t.text('#soloTimer');
      await t.press('#soloPause'); t.same([await t.seen('#soloAns'), await t.seen('#soloPaused')], [false, true], 'the question is covered');
      if (!t.touch) { await t.key('1'); await t.key('Enter'); t.need(!await t.eval(() => __tv.solo.answered), 'a key answered the covered question'); if (!await t.eval(() => __tv.solo.heldAt)) await t.press('#soloPause'); }
      await t.run(60000); t.need(!await t.eval(() => __tv.solo.answered), 'the time ran out during the pause');
      await t.press('#soloResume'); t.same([await t.text('#soloTimer'), await t.seen('#soloAns')], [left, true], 'the time left after the pause');
      await answer(t); t.same(await t.eval(() => __tv.solo.results.length), 1, 'questions answered');
      await t.press('#soloQuit'); await t.press('#menuBtn'); await quick(t, 'mix', '0'); t.need(!await t.seen('#soloPause'), 'a game without a clock has a Pause button');
    },
    'leaving the app pauses Blitz, and no question is skipped': async t => {
      await t.press('#blitzGo'); await t.run(5000); const left = await t.text('#soloTimer');
      await t.eval(() => __clk.away(true)); await t.run(90000); await t.eval(() => __clk.away(false)); await t.run(300);
      t.need(await t.seen('#soloPaused'), 'Blitz ran on while the app was away'); await t.press('#soloResume'); t.same(await t.text('#soloTimer'), left, 'the time left');
      await answer(t); await t.press('#soloPause'); await t.run(5000); await t.press('#soloResume'); await t.run(1500);
      t.same(await t.eval(() => [__tv.solo.results.length, __tv.solo.i, __tv.solo.answered]), [1, 1, false], 'answered, question number, answered already');
    },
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
    'Quick play asks only what you picked, and remembers it': async t => {
      await t.press('#quickCats [data-none]'); await t.press('#quickGo'); t.same([await t.seen('#solo'), !!await t.text('#quickMsg')], [false, true], 'started without a category, and told why not');
      const cats = await t.eval(() => [...document.querySelectorAll('#quickCats [data-id]')].slice(1, 3).map(b => b.dataset.id)); for (const c of cats) await t.press(`#quickCats [data-id=${c}]`); await t.press('#quickDiff [data-v="3"]'); await t.press('#quickLen [data-v="20"]'); await t.press('#quickTime [data-v="30"]'); await t.press('#quickGo');
      const asked = await t.eval(() => __tv.solo.items.map(x => { const c = TRIVIA.cats.find(c => x.id.startsWith(c.id + '-')); return { id: x.id, cat: c.id }; })); t.same([asked.length, new Set(asked.map(q => q.id)).size, [...new Set(asked.map(q => q.cat))].sort()], [20, 20, [...cats].sort()], 'questions, different ones, and their categories');
      const hard = []; for (let i = 0; i < 4; i++) { hard.push(await t.eval(() => __tv.solo.cur.q.d)); await both(t); } t.same(hard, [3, 3, 3, 3], 'how hard the first four are, with Hard picked'); t.same(await t.text('#soloProg'), 'Question 5 of 20', 'where you are'); t.check(await t.eval(() => +/\d+/.exec(document.querySelector('#soloTimer').textContent)[0]) >= 29, 'the 30 seconds for a question: ' + await t.text('#soloTimer'));
      await t.load(true); t.same(await t.eval(() => [...document.querySelectorAll('#quickCats .on, #quickDiff .on, #quickLen .on, #quickTime .on')].map(b => b.dataset.id || b.dataset.v)), [...cats, '3', '20', '30'], 'the choices after opening the game again');
    },
    'Survival gets harder every five right answers': async t => {
      await t.press('#survGo'); const seen = []; for (let i = 0; i < 6; i++) { seen.push(await t.eval(() => __tv.solo.cur.q.d)); await both(t, i !== 2); } t.same(seen, [1, 1, 1, 1, 1, 1], 'how hard the first six are, one of them answered wrong');
      const from = async n => { await t.eval(n => { __tv.solo.right = n - 1; }, n); await both(t); const l = []; for (let i = 0; i < 4; i++) { l.push(await t.eval(() => __tv.solo.cur.q.d)); await both(t); } return l; }; t.same(await from(10), [2, 2, 2, 2], 'how hard they are after ten right'); t.same(await from(20), [3, 3, 3, 3], 'how hard they are after twenty right');
    },
    'a contest ends on the podium after its last question, and starts again from nothing': async t => {
      await t.press('#hostPlays'); await t.page.fill('#hostName', 'Ann'); await t.press('#hostForm [type=submit]'); await t.needs(() => __tv.state && __tv.players.length === 1, 6000, 'no contest: ' + await t.text('#hostMsg'));
      const ask = async ok => { await t.press('#hostButtons .primary'); await t.needs(() => __tv.state.phase === 'question', 3000, 'no question'); const i = await t.eval(ok => { const c = __tv.state.current, q = TRIVIA.cats.flatMap(c => c.rows).find(r => r[1] === c.q), i = c.opts.indexOf(q[2]); return ok ? i : (i + 1) % 4; }, ok); await t.key('1234'[i]); await t.needs(() => __tv.state.phase === 'reveal', 5000, 'everybody answered and the answer did not come'); return t.eval(() => __tv.board()[0].pts); };
      const one = await ask(true); await t.eval(() => { firebase.firestore().collection('games').doc(__tv.state && document.querySelector('#codeLbl').textContent).update({ round: 8 }); }); await t.needs(() => __tv.state.round === 8, 2000, 'question 8 did not come'); t.same(await ask(false), one, 'the points after a wrong answer'); const two = await ask(true); t.check(two > one, `the points after another right one: ${two}, and ${one} before`); t.same(await t.text('#roundLbl'), 'Question 10 of 10', 'which question it is');
      await t.press('#hostButtons .primary'); await t.needs(() => __tv.state.phase === 'done', 2000, 'after the last question there is no podium but: ' + await t.text('#roundLbl')); const [name, line] = [await t.text('.podium .name'), await t.text('.podium .p')]; t.same([name, line], ['Ann', `${two.toLocaleString('en-US')} pts · 2 right`], 'the podium');
      await t.press('#hostButtons .primary'); await t.needs(() => __tv.state.phase === 'lobby', 2000, 'Play again with everyone did not go back to the lobby'); t.same(await t.eval(() => [__tv.state.round, __tv.board()[0].name, __tv.board()[0].pts]), [0, 'Ann', 0], 'the round, the player and the points in the new contest');
    },
    [MIDNIGHT]: { spec: { date: '2026-12-20T23:59:50-05:00', flags: { 'trivium.streak': '{"cur":3,"best":5,"last":"2026-12-19"}' } }, test: async t => {
      await t.press('#dailyGo'); await answer(t); await t.run(11000); t.same(await t.eval(() => new Date().getDate()), 21, 'the day it is by now'); await next(t); for (let i = 1; i < 10; i++) await both(t); t.same(await t.eval(() => JSON.parse(localStorage['trivium.daily.2026-12-20'] || '{}').done), true, 'the ten of the day before are done'); t.same(await stat(t, 3), '4', 'the streak on the results after four days in a row');
    } },
    [TEN]: { spec: { flags: { 'trivium.streak': '{"cur":3,"best":5,"last":"2026-12-19"}' } }, test: async t => {
      await t.press('#dailyGo'); for (let i = 0; i < 9; i++) await both(t); await answer(t); t.same(await t.eval(() => __tv.solo.results.length), 10, 'questions answered'); await t.load(true); t.same((/streak (\d+)/.exec(await t.text('#dailyStatus')) || [])[1], '4', 'the streak on the menu after');
    } },
    'a Survival best counts at the answer that makes it': async t => {
      await t.press('#survGo'); for (let i = 0; i < 4; i++) await both(t); await answer(t); await t.load(true); t.same(await t.text('#survBest'), 'Your best: 5 right', 'the best after closing the page at the fifth right answer');
    },
    'a streak that a missed day has ended is not on the menu': { spec: { flags: { 'trivium.streak': '{"cur":3,"best":5,"last":"2026-12-17"}' } }, test: async t => {
      t.check(!/streak/i.test(await t.text('#dailyStatus')), 'two days were missed, but the menu says: ' + await t.text('#dailyStatus'));
      await t.eval(() => localStorage.setItem('trivium.streak', '{"cur":3,"best":5,"last":"2026-12-19"}')); await t.load(true); t.check(/streak 3/i.test(await t.text('#dailyStatus')), 'played yesterday, but the menu says: ' + await t.text('#dailyStatus'));
      await t.eval(() => localStorage.setItem('trivium.streak', '{"cur":3,"best":5,"last":"2026-12-21"}')); await t.load(true); t.check(/streak 3/i.test(await t.text('#dailyStatus')), 'played on a date that is still tomorrow here, but the menu says: ' + await t.text('#dailyStatus'));
    } },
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
    { name: 'the streak goes by the day the ten were finished', find: 'st.last === dayBefore(s) ? st.cur +', put: 'st.last === dayBefore(todayStr()) ? st.cur +', test: MIDNIGHT },
    { name: 'the daily ten count only at the results', find: 'if (solo.i >= solo.items.length) countDay(); else ', put: '', test: TEN },
    { name: 'a best is kept only at the results', find: 'if (m === "survival" || m === "blitz") keepBest();', put: '', test: 'a Survival best counts at the answer that makes it' },
    { name: 'the menu shows a streak that is over', find: 'st.last === s || st.last === dayBefore(s) || (st.last && dayBefore(st.last) === s) ? st.cur : 0', put: 'st.cur', test: 'a streak that a missed day has ended is not on the menu' },
    { name: 'flying west hides the streak', find: ' || (st.last && dayBefore(st.last) === s) ? st.cur : 0', put: ' ? st.cur : 0', test: 'a streak that a missed day has ended is not on the menu' },
    { name: 'the clock runs on during a pause', find: 'solo.qStart += away;', put: '', test: 'a pause stops the clock and covers the question' },
    { name: 'a pause leaves the question in view', find: '#solo.paused .qcard{display:none}', put: '', test: 'a pause stops the clock and covers the question' },
    { name: 'a pause lets the keys answer', find: 'else if (solo.heldAt) return;', put: '', test: 'a pause stops the clock and covers the question' },
    { name: 'Blitz runs on during a pause', find: 'if (solo.endsAt) solo.endsAt += away;', put: '', test: 'leaving the app pauses Blitz, and no question is skipped' },
    { name: 'leaving the app is no pause', find: 'if (document.hidden && solo &&', put: 'if (false && solo &&', test: 'leaving the app pauses Blitz, and no question is skipped' },
    { name: 'a row of right answers adds nothing', find: 'const streakBonus = s => s >= 2 ?', put: 'const streakBonus = s => s >= 99 ?', test: 'without a timer a question is worth 1,000 to 1,500, and a row of right answers adds up to 500' },
    { name: 'being quick is worth nothing', find: 'const base = speed && limit ?', put: 'const base = false ?', test: 'a slow answer scores less, and no answer in time scores nothing' },
    { name: 'the daily is not marked as done', find: 'done: true, pts', put: 'done: false, pts', test: 'the daily ten counts once, with its streak' },
    { name: 'the streak starts over every day', find: 'st.last === dayBefore(s) ? st.cur + 1 : 1', put: '1', test: 'the daily ten counts once, with its streak' },
    { name: 'a wrong answer costs no life', find: 'if (m === "survival" && !ok) solo.lives--;', put: '', test: 'Survival ends at the third wrong answer and keeps the best' },
    { name: 'a worse game replaces the best', find: 'if (solo.right > getJSON(k, 0)) store.set(k,', put: 'store.set(k,', test: 'Survival ends at the third wrong answer and keeps the best' },
    { name: 'a wrong answer costs no time', find: 'solo.endsAt -= 3000', put: 'solo.endsAt -= 0', test: 'Blitz lasts a minute, less three seconds for a wrong answer' },
    { name: 'any category is asked', find: 'cats.includes(q.cat) && diffs.includes(q.d)', put: 'diffs.includes(q.d)', test: 'Quick play asks only what you picked, and remembers it' },
    { name: 'the difficulty picked does nothing', find: 'const diffs = diffsFor(quickDiff), n', put: 'const diffs = [1, 2, 3], n', test: 'Quick play asks only what you picked, and remembers it' },
    { name: 'the number of questions is not remembered', find: 'store.set("trivium.quickLen", v);', put: '', test: 'Quick play asks only what you picked, and remembers it' },
    { name: 'Survival stays easy', find: 'Math.floor(solo.right / 5)', put: 'Math.floor(solo.right / 500)', test: 'Survival gets harder every five right answers' },
    { name: 'Survival gets harder with every question', find: 'Math.floor(solo.right / 5)', put: 'Math.floor(solo.i / 5)', test: 'Survival gets harder every five right answers' },
    { name: 'a contest never ends', find: 'state.round >= state.total', put: 'false', test: 'a contest ends on the podium after its last question, and starts again from nothing' },
    { name: 'a new contest keeps the old points', find: 'used: [], scores: {}, reveal: null, endsAt: 0}, "Reset', put: 'used: [], reveal: null, endsAt: 0}, "Reset', test: 'a contest ends on the podium after its last question, and starts again from nothing' },
    { name: 'the host marks the wrong answer', find: 'if (a.v === right){', put: 'if (a.v !== right){', test: 'online' },
    { name: 'the day in progress is not kept', find: 'countDay(); else store.set("trivium.daily." + solo.date,', put: 'countDay(); else store.set("trivium.dayly." + solo.date,' },
    { name: 'the next question never comes', find: '$("soloNext").onclick = () => { if (solo && solo.answered) nextSolo(); };', put: '', size: 'phone' },
  ],
};
