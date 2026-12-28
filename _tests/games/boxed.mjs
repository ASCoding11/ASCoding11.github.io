// Boxed: contest maths, a Daily five, Practice, and live games with a host. The problems' text lives on a wiki that no test reaches: one test makes up its page
import { Play } from '../lib/play.mjs';

const bub = async (t, l, pad = '#soloPad') => { if (t.touch || pad !== '#soloPad') await t.press(`${pad} [aria-label="Answer ${l}"]`); else await t.key(l.toLowerCase()); };
const next = t => t.press('#soloNext');
const skip = async (t, n) => { for (let i = 0; i < n; i++) { await t.press('#soloSkip'); await next(t); } };
const side = t => t.eval(() => [...document.querySelectorAll('#soloSide .stats b')].map(b => b.textContent));
const results = t => t.eval(() => [...document.querySelectorAll('#dailyDone .stats b')].map(b => b.textContent));
// the official answer, read from the page's own list of them
const answer = (t, c, n) => t.eval(([c, n]) => { const key = /const KEY = "(.+?)"/.exec([...document.scripts].map(s => s.textContent).join())[1], b = BANK.find(b => b[0] === c); const all = [...atob(b[2])].map((x, i) => String.fromCharCode(x.charCodeAt(0) ^ key.charCodeAt(i % key.length))).join(''); return b[1] === 'a' ? all[n - 1] : +all.split(',')[n - 1]; }, [c, n]);
// the problem on the screen: its link to the wiki says which one it is ([contest, number]); its points and its topic
const asked = t => t.eval(() => { const m = /([^/]+)_Problems\/Problem_(\d+)$/.exec(document.querySelector('#soloSheet a[href*="_Problems/Problem_"]').href); return [decodeURIComponent(m[1]).replace(/_/g, ' '), +m[2]]; });
const worth = async t => +/(\d+) pts$/.exec(await t.text('#soloTier'))[1], topic = t => t.text('#soloTier .topic-tag');
const give = async (t, what) => { const a = await answer(t, ...await asked(t)); if (what === 'skip') await t.press('#soloSkip'); else { await bub(t, what === 'right' ? a : wrong(a)); await t.press('#soloCheck'); } };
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
    'a Daily five left halfway goes on where it was': async t => {
      const bars = () => t.eval(() => [...document.querySelectorAll('#soloSide .progress i')].map(i => i.className)), at = async () => [+/problem (\d)/.exec(await t.text('#soloTitle'))[1], await bars(), await side(t), await asked(t)];
      await t.press('#dailyGo'); const first = await asked(t); await give(t, 'wrong'); await next(t); const pts = await worth(t); await give(t, 'right'); await next(t);
      const was = await at(); t.same(was.slice(0, 3), [3, ['w', 'r', 'cur', '', ''], [String(pts), '1']], 'problem, marks, points and right answers after a wrong and a right answer'); await t.press('#soloQuit'); t.same((await t.text('#dailyStatus')).match(/\d+/g), ['2', '5'], 'how many are answered, on the menu'); await t.press('#dailyGo'); t.same(await at(), was, 'after going to the menu and back');
      await give(t, 'wrong'); await t.load(true); await t.press('#dailyGo'); const now = await at(); t.same(now.slice(0, 3), [4, ['w', 'r', 'w', 'cur', ''], [String(pts), '1']], 'after the third answer, with the game opened again'); t.check(![first, was[3]].some(p => String(p) === String(now[3])), 'a problem that was answered already is asked again: ' + now[3]);
      await give(t, 'skip'); await next(t); const last = await worth(t); await give(t, 'right'); await next(t); t.same((await results(t)).slice(0, 2), [String(pts + last), '2/5'], 'points and right answers on the results');
    },
    'the five are the same for everyone, and others the next day': async t => {
      // the five of the day in a window with other random numbers of its own
      const five = async (t, seed) => { await t.eval(seed => { localStorage.clear(); __clk.seed(seed); }, seed); const l = []; await t.press('#dailyGo'); for (let i = 0; i < 5; i++) { l.push([await worth(t), ...await asked(t)]); await skip(t, 1); } return l; };
      const one = await five(t, 1); t.check(one.every((p, i) => !i || p[0] > one[i - 1][0]), 'the points do not go up: ' + one.map(p => p[0])); t.same(await t.eval(() => [...document.querySelectorAll('.res-list .row')].map(r => /^\d(.+?), Problem (\d+)/.exec(r.textContent)).map(m => [m[1], +m[2]])), one.map(p => p.slice(1)), 'the problems listed on the results');
      const n = await t.text('#dailyDone h2'); await t.load(true); t.same(await five(t, 2), one, 'the five in another window');
      const u = await new Play(t.game, t.size, { ...t.spec, date: '2026-12-21T15:00:00-05:00' }).open(t.page.context().browser(), t.site); try { const two = await five(u, 1); t.check(two.filter((p, i) => String(p) === String(one[i])).length < 3, `the next day asks ${two.map(p => p.slice(1).join(' '))} again`); t.same(+/\d+/.exec(await u.text('#dailyDone h2'))[0], +/\d+/.exec(n)[0] + 1, 'the number of the next day'); } finally { u.why.forEach(w => t.bad('the next day: ' + w)); await u.close(); }
    },
    'Practice counts right answers, points and topics, and leaves the day alone': async t => {
      const menu = async () => [await t.text('#dailyStatus'), await t.text('#dailyGo'), await t.eval(() => Object.keys(localStorage).filter(k => /daily|streak/.test(k)))], was = await menu(), by = {}; let pts = 0, right = 0;
      await t.press('#practiceGo'); for (const [i, what] of ['right', 'wrong', 'right', 'skip', 'right', 'wrong'].entries()) {
        const p = await worth(t), k = await topic(t); by[k] ||= [0, 0]; by[k][1]++; if (what === 'right') { pts += p; right++; by[k][0]++; } await give(t, what);
        t.same([await side(t), await t.eval(() => Object.fromEntries([...document.querySelectorAll('#soloSide .topic-stats div')].map(d => [d.children[0].textContent, d.children[1].textContent.split('/').map(Number)]))).then(o => Object.entries(o).sort())], [[`${right}/${i + 1}`, String(pts)], Object.entries(by).sort()], `right answers, points and topics after answer ${i + 1} (${what})`); await next(t);
      }
      const p = await worth(t); await t.press('#soloTiers button:nth-child(5)'); for (const n of [1, 2]) await t.press(`#soloTiers button:nth-child(${n})`); t.same(await worth(t), p, 'the problem on the screen, once another difficulty is picked'); for (let i = 0; i < 4; i++) { await skip(t, 1); t.same(await worth(t), 400, 'points of the next problem with only the hardest five picked'); }
      await t.press('#soloQuit'); t.same(await menu(), was, 'the Daily on the menu, and what is kept of it, after Practice'); await t.press('#practiceGo'); t.same(await side(t), ['0/0', '0'], 'a new Practice');
    },
    'an AIME answer can be typed, with or without its zeros': async t => {
      await t.press('#practiceTiers button:nth-child(6)'); for (const i of [1, 2]) await t.press(`#practiceTiers button:nth-child(${i})`); await t.press('#practiceGo'); const pad = n => String(n).padStart(3, '0');
      // goes on to a problem with an answer of two digits
      const small = async () => { for (let i = 0; i < 60; i++) { const a = await answer(t, ...await asked(t)); if (a > 9 && a < 99) return a; await skip(t, 1); } return t.need(false, 'no problem with an answer of two digits in sixty'); };
      const type = async s => { await t.press('#soloPad input'); await t.page.keyboard.type(s); await t.run(50); const on = await t.eval(() => [...document.querySelectorAll('#soloPad .digit')].map(d => d.textContent).join('')); await t.press('#soloCheck'); return [on, (await t.text('#soloFeedback b')).split('.')[0], await t.text('#soloFeedback strong')]; };
      let a = await small(); t.same(await type(String(a)), [String(a), 'Right', pad(a)], `the digits marked, what it said and the answer, after typing ${a}`); await next(t);
      a = await small(); t.same(await type(pad(a)), [pad(a), 'Right', pad(a)], `the digits marked, what it said and the answer, after typing ${pad(a)}`); t.same(await side(t), [(await side(t))[0].replace(/^\d+/, '2'), String(2 * await worth(t))], 'right answers and points for two'); await next(t);
      a = await small(); await type(String(a + 1)); const f = await t.text('#soloFeedback'); t.check(!f.startsWith('Right') && f.includes(`you put ${pad(a + 1)}`), `after typing ${a + 1} for ${a} it says “${f}”`);
    },
    'the result can be shared as a picture and as text': async t => {
      await t.press('#dailyGo'); let pts = 0; for (const what of ['right', 'wrong', 'skip', 'right', 'skip']) { if (what === 'right') pts += await worth(t); await give(t, what); await next(t); }
      const day = /\d+/.exec(await t.text('#dailyDone h2'))[0], max = /[\d,]+/.exec(await t.text('#dailyDone .stats span'))[0]; await t.press('#shareBtn'); const drawn = () => t.until(() => { const i = document.querySelector('#sharePrev img'); return !!i && i.complete && i.naturalWidth > 0; }, 200);
      for (let i = 0; i < 200 && !await drawn(); i++) await new Promise(r => setTimeout(r, 50)); t.need(await drawn(), 'no picture: ' + await t.text('#shareSheet')); await t.fits('sharing');
      const pic = await t.eval(() => { const i = document.querySelector('#sharePrev img'), a = document.querySelector('#shareSave'); return { size: [i.naturalWidth, i.naturalHeight], says: i.alt, save: a.href === i.src && /\.png$/.test(a.download) }; }); t.same([pic.size[0] >= 1000 && pic.size[1] > pic.size[0], pic.save], [true, true], `a large, upright picture (${pic.size}), and Save picture saves it`);
      t.same(pic.says.match(/[\d,]*\d/g), [day, String(pts), max, '2', '5'], `the numbers on the picture (“${pic.says}”)`);
      const copy = async ok => { await t.eval(ok => { window.__copied = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async s => { if (!ok) throw new Error('no'); window.__copied = s; } } }); }, ok); await t.press('#shareCopy'); return t.eval(() => [window.__copied, document.querySelector('#shareText').hidden ? null : document.querySelector('#shareText').value]); };
      const [text, box] = await copy(true); t.same([box, text && text.split('\n').slice(0, 2).map((l, i) => (i ? l : l.match(/\d+/g))), /https:\/\/\S+\/boxed\/$/.test(text)], [null, [[day, '2', '5', String(pts)], '🟩🟥⬜🟩⬜'], true], `the copied text (“${text}”)`); t.same(await copy(false), [null, text], 'the text to copy by hand when the browser does not let it copy');
      await t.key('Escape'); t.same([await t.seen('#shareSheet'), await t.seen('#dailyDone')], [false, true], 'the sheet and the results after Escape');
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
    { name: 'opening the game again starts the five over', find: 'i: rec.results.length, results', put: 'i: 0, results', test: 'a Daily five left halfway goes on where it was' },
    { name: 'an answer is only kept at the end', find: 'store.set("boxed.daily." + solo.date, JSON.stringify({results: solo.results}));', put: 'if (solo.i >= 4) store.set("boxed.daily." + solo.date, JSON.stringify({results: solo.results}));', test: 'a Daily five left halfway goes on where it was' },
    { name: 'everybody gets other problems', find: 'const r = seeded("boxed:" + s)', put: 'const r = Math.random', test: 'the five are the same for everyone, and others the next day' },
    { name: 'the same five every day', find: 'const r = seeded("boxed:" + s)', put: 'const r = seeded("boxed:")', test: 'the five are the same for everyone, and others the next day' },
    { name: 'Practice counts for the streak', find: '} else $("soloNext").textContent = "Next problem";', put: '} else { $("soloNext").textContent = "Next problem"; solo.date = todayStr(); finishDaily(); }', test: 'Practice counts right answers, points and topics, and leaves the day alone' },
    { name: 'the topics only count right answers', find: 'by[tp][1]++; if (r.ok) by[tp][0]++;', put: 'if (r.ok) { by[tp][1]++; by[tp][0]++; }', test: 'Practice counts right answers, points and topics, and leaves the day alone' },
    { name: 'an AIME answer needs all its zeros', find: 'const p = s.padStart(3, "#");', put: 'const p = s.padEnd(3, "#");', test: 'an AIME answer can be typed, with or without its zeros' },
    { name: 'an AIME answer is compared as text', find: 'return Number(v) === a;', put: 'return String(v).padStart(3, "0") === String(a);', test: 'an AIME answer can be typed, with or without its zeros' },
    { name: 'a skip is shared as a wrong answer', find: 'const grid = res.map(r => r.ok ? "🟩" : r.v == null ? "⬜" : "🟥")', put: 'const grid = res.map(r => r.ok ? "🟩" : "🟥")', test: 'the result can be shared as a picture and as text' },
    { name: 'the picture is not drawn', find: 'try { if (r.blob) shareNow.url = URL.createObjectURL(r.blob); } catch(e){}', put: '', test: 'the result can be shared as a picture and as text' },
    { name: 'being quick is worth nothing', find: 'const bonus = state.speed ?', put: 'const bonus = false ?', test: 'online' },
    { name: 'the time runs out and nobody is told', find: 'if (isHost && !busy) closeNow();', put: 'if (false) closeNow();', test: 'online' },
    { name: 'the topics you picked are not kept', find: 'topicChips($("practiceTopics"), practiceTop, sel => store.set("boxed.practiceTopics", JSON.stringify(sel)));', put: 'topicChips($("practiceTopics"), practiceTop, sel => {});' },
    { name: 'Check does nothing', find: '$("soloCheck").onclick = () => soloAnswer(false);', put: '', size: 'phone' },
  ],
};
