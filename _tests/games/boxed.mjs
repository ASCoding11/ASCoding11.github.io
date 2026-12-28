// Boxed: contest maths, a Daily five, Practice, and live games with a host. The problems' text lives on a wiki that no test reaches: one test makes up its page
const bub = async (t, l, pad = '#soloPad') => { if (t.touch || pad !== '#soloPad') await t.press(`${pad} [aria-label="Answer ${l}"]`); else await t.key(l.toLowerCase()); };
const next = t => t.press('#soloNext');
const skip = async (t, n) => { for (let i = 0; i < n; i++) { await t.press('#soloSkip'); await next(t); } };
const side = t => t.eval(() => [...document.querySelectorAll('#soloSide .stats b')].map(b => b.textContent));
const results = t => t.eval(() => [...document.querySelectorAll('#dailyDone .stats b')].map(b => b.textContent));
// the official answer, read from the page's own list of them
const answer = (t, c, n) => t.eval(([c, n]) => { const key = /const KEY = "(.+?)"/.exec([...document.scripts].map(s => s.textContent).join())[1], b = BANK.find(b => b[0] === c); return [...atob(b[2])].map((x, i) => String.fromCharCode(x.charCodeAt(0) ^ key.charCodeAt(i % key.length))).join('')[n - 1]; }, [c, n]);
const wrong = l => (l === 'A' ? 'B' : 'A');

export default {
  still: true, ready: () => !document.querySelector('#landing').hidden && document.querySelectorAll('#practiceTiers button').length === 6,
  start: t => t.press('#dailyGo'), playing: () => !document.querySelector('#solo').hidden, now: () => ['#soloTitle', '#soloFeedback', '#soloSide'].map(s => document.querySelector(s).textContent),
  play: async t => { await t.run(2000); await bub(t, 'C'); await t.press('#soloCheck'); await t.fits('an answered problem'); await t.run(300); },
  pause: t => t.press('#soloQuit'), paused: () => !document.querySelector('#landing').hidden, resume: t => t.press('#dailyGo'), runsOn: true,       // (no clock: leaving it for the menu and coming back)
  more: async t => { await bub(t, 'B'); await t.press('#soloCheck'); await next(t); },
  restart: async t => { while (await t.seen('#solo')) { if (await t.seen('#soloSkip')) await t.press('#soloSkip'); await next(t); } await t.fits('results'); await t.press('#toPractice'); }, fresh: () => document.querySelector('#soloTitle').textContent === 'Practice' && document.querySelector('#soloSide .stats b').textContent === '0/0',
  toSave: async t => { await t.press('#soloQuit'); await t.press('#practiceTopics button:nth-child(2)'); }, saves: ['boxed.daily.2026-12-20', 'boxed.streak', 'boxed.practiceTopics'],
  saved: () => [document.querySelector('#dailyStatus').textContent, document.querySelector('#dailyGo').textContent, ...[...document.querySelectorAll('#practiceTopics button')].map(b => b.getAttribute('aria-pressed'))],

  rules: {
    'right answers score by how hard the problem is, wrong ones and skips nothing': async t => {
      await t.press('#dailyGo'); await skip(t, 5); const ask = await t.eval(() => [...document.querySelectorAll('.res-list .row')].map(r => { const m = /^\d(.+?), Problem (\d+)/.exec(r.textContent); return [m[1], +m[2]]; }));      // the same five again
      await t.eval(() => localStorage.clear()); await t.load(true); await t.press('#dailyGo'); const seen = [];
      for (const [i, what] of ['right', 'wrong', 'right', 'skip', 'right'].entries()) { const a = await answer(t, ...ask[i]); if (what === 'skip') await t.press('#soloSkip'); else { await bub(t, what === 'right' ? a : wrong(a)); await t.press('#soloCheck'); } const f = await t.text('#soloFeedback b'); t.check((await t.text('#soloFeedback strong')) === `(${a})`, `problem ${i + 1}: the answer shown is not (${a})`); seen.push([f, (await side(t))[0]]); await next(t); }
      t.same(seen, [['Right. +100 points', '100'], ['Not this time', '100'], ['Right. +200 points', '300'], ['Skipped', '300'], ['Right. +400 points', '700']], 'what it said after each answer, and the points'); t.same(await results(t), ['700', '3/5', '1', '1'], 'points, right answers, streak and best on the results');
    },
    'the day counts once, with its streak': async t => {
      const go = async last => { await t.eval(last => { localStorage.clear(); localStorage['boxed.streak'] = JSON.stringify({ cur: 3, best: 5, last }); }, last); await t.load(true); await t.press('#dailyGo'); await skip(t, 5); return (await results(t)).slice(2); };
      t.same([await go('2026-12-18'), await go('2026-12-19')], [['1', '5'], ['4', '5']], 'streak and best after a missed day, and after playing yesterday'); await t.load(true); t.same([await t.text('#dailyStatus'), await t.text('#dailyGo')], ['Done for today: 0 of 5 right. Come back tomorrow. Streak: 4 days.', 'See today\'s results'], 'the menu after opening the game again');
      await t.press('#dailyGo'); t.same([await t.seen('#solo'), (await results(t)).slice(2)], [false, ['4', '5']], 'pressing it: the results again, no second go');
    },
    'Practice asks only what you picked': async t => {
      await t.press('#practiceTiers button:nth-child(6)'); for (const i of [1, 2]) await t.press(`#practiceTiers button:nth-child(${i})`); for (const i of [1, 3, 4]) await t.press(`#practiceTopics button:nth-child(${i})`); await t.press('#practiceGo');
      const got = new Set(); for (let i = 0; i < 12; i++) { got.add(await t.text('#soloTier')); if (i === 5) { await t.press('#soloPad [aria-label="Hundreds digit 1"]'); await t.press('#soloPad [aria-label="Ones digit 7"]'); await t.press('#soloCheck'); t.check(/^(Right|Not this time.*you put 107)/.test(await t.text('#soloFeedback')), 'the digits 1, nothing, 7 are not read as 107: ' + await t.text('#soloFeedback')); } else await t.press('#soloSkip'); await next(t); }
      t.same([...got], ['AIME #1–5 · Geometry · 500 pts'], 'twelve problems with only AIME and Geometry on');
    },
    'the menu shows what you picked during Practice': async t => {
      const on = s => t.eval(s => [...document.querySelectorAll(s + ' button')].map(b => b.getAttribute('aria-pressed')), s);
      await t.press('#practiceGo'); await t.press('#soloTopics button:nth-child(2)'); const want = await on('#soloTopics'); await t.press('#soloQuit'); t.same(await on('#practiceTopics'), want, 'the topics on the menu');
    },
    'the problem is read from the wiki’s page': async t => {
      const html = '<div class="mw-parser-output"><section>' + Array.from({ length: 25 }, (_, i) => `<h2><span class="mw-headline">Problem ${i + 1}</span></h2><p>What is ${i + 1} <script>alert(1)</script>plus one? <img src="https://elsewhere.invalid/x.png"></p><p><a href="/x">Solution</a></p>`).join('') + '<h2>See also</h2><p>Other contests</p></section></div>';
      await t.page.route(/artofproblemsolving\.com/, r => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify({ parse: { text: html } }) })); await t.press('#dailyGo'); const n = () => t.until(() => /What is/.test(document.querySelector('#soloSheet').textContent), 3000);
      for (let i = 0; i < 100 && !await n(); i++) await new Promise(r => setTimeout(r, 50)); const text = await t.text('#soloSheet'); t.same([/^What is \d+ plus one\?$/.test(text), await t.eval(() => document.querySelectorAll('#soloSheet script, #soloSheet img').length)], [true, 0], 'one problem, with nothing else from the page: ' + text);
      await t.press('#soloSkip'); t.same(+/Problem (\d+)/.exec(await t.text('#soloFeedback'))[1], +/\d+/.exec(text)[0], 'the problem asked and the problem shown');
    },
  },
  // the host on a computer, a player on a phone
  online: {
    stays: Infinity, size2: 'phone', players: () => (document.querySelector('#game').hidden ? 0 : 1 + document.querySelectorAll('#board .pts').length),
    join: async (t, room, seat) => {
      if (!seat) { await t.press('#hostForm button.primary'); await t.needs(() => !document.querySelector('#game').hidden, 5000, 'could not open a game: ' + await t.text('#hostMsg')); t.db.code = await t.text('#codeLbl'); return; }
      await t.page.fill('#joinCode', t.db.code.toLowerCase()); await t.page.fill('#joinName', 'Pat'); await t.press('#joinForm button'); await t.needs(() => !document.querySelector('#game').hidden, 5000, 'could not join: ' + await t.text('#joinMsg'));
    },
    then: async (a, b, both) => {
      const chip = (t, s) => t.eval(s => document.querySelector('#phaseChip').textContent === s, s), is = async (s, ms, text) => a.need(await both(ms, async () => await chip(a, s) && await chip(b, s)), text), go = async s => { await a.press('#hostButtons button'); await is(s, 3000, `it never came to “${s}” in both windows`); };
      const ask = async () => { const q = JSON.parse(a.db.at(`fs/games/${a.db.code}/__doc`)).current; return [q.tier === 1 ? 100 : 150, await answer(a, q.c, q.n)]; }, points = async () => [await a.text('#board .pts'), await b.text('#board .pts')].map(s => +s.split('+')[0].replace(',', ''));
      await a.fits('hosting'); await a.page.selectOption('#timeSel', '60'); await both(500); await go('Answering'); await b.fits('answering'); const [pts, right] = await ask(); await a.run(29000); await b.run(29000); await bub(b, right, '#livePad'); await b.press('#lockBtn'); await both(300);
      const said = await b.text('#lockMsg');   // (the problem closes as soon as everybody has answered)
      a.check([`Locked in (${right}).`, `Time. Your answer: (${right}).`].some(s => said.startsWith(s)), 'the player is not told that the answer is in: ' + said); await is('Time\'s up', 3000, 'it does not go on when everybody has answered'); await go('Answer'); const p = await points();       // half the time left: a quarter more, and half more for being first
      a.check(p[0] === p[1] && Math.abs(p[0] - pts * 1.75) <= pts * 0.02, `a right answer after half the time, first of all, should be worth ${pts * 1.75}: ${p}`); a.check((await b.text('#revealBox .feedback b')).startsWith('First right answer!'), 'the player is not told: ' + await b.text('#revealBox'));
      await go('Answering'); await b.load(true); await both(300); await bub(b, wrong((await ask())[1]), '#livePad'); await b.press('#lockBtn'); await is('Time\'s up', 6000, 'the player opened the page again, and the answer no longer counts'); await go('Answer'); a.same(await points(), p, 'the points after a wrong answer');
      await go('Answering'); await a.run(58000); await b.run(58000); await is('Time\'s up', 5000, 'nothing happens when the minute is over'); a.same(await b.seen('#lockBtn'), false, 'answers after the end'); await go('Answer'); await a.press('#hostButtons button:nth-child(2)'); await is('Final results', 3000, 'the game did not end'); a.check(/Pat.*1 right · 1× first/.test(await b.text('.podium')), 'the podium: ' + await b.text('.podium')); await go('Lobby'); a.same(await points(), [0, 0], 'the points for the next game');
    },
  },
  breaks: [
    { name: 'the menu keeps the old choice', find: 'soloPad.destroy(); practiceChips(); show', put: 'soloPad.destroy(); show', test: 'the menu shows what you picked during Practice' },
    { name: 'every answer is right', find: 'if (CBYID[c].type === "a") return String(v).toUpperCase() === a;', put: 'if (CBYID[c].type === "a") return true;', test: 'right answers score by how hard the problem is, wrong ones and skips nothing' },
    { name: 'the streak starts over every day', find: 'st.cur = st.last === ys ? st.cur + 1 : 1;', put: 'st.cur = 1;', test: 'the day counts once, with its streak' },
    { name: 'the topics do nothing', find: 'const want = okTopics(topics)', put: 'const want = TOPIC_IDS.slice()', test: 'Practice asks only what you picked' },
    { name: 'every problem shows the first', find: 'if (!map[n]) throw new Error("missing");\n    return map[n];', put: 'return map[1];', test: 'the problem is read from the wiki’s page' },
    { name: 'being quick is worth nothing', find: 'const bonus = state.speed ?', put: 'const bonus = false ?', test: 'online' },
    { name: 'the time runs out and nobody is told', find: 'if (isHost && !busy) closeNow();', put: 'if (false) closeNow();', test: 'online' },
    { name: 'the topics you picked are not kept', find: 'topicChips($("practiceTopics"), practiceTop, sel => store.set("boxed.practiceTopics", JSON.stringify(sel)));', put: 'topicChips($("practiceTopics"), practiceTop, sel => {});' },
    { name: 'Check does nothing', find: '$("soloCheck").onclick = () => soloAnswer(false);', put: '', size: 'phone' },
  ],
};
