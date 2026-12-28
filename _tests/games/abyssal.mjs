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
// the time of this prompt runs out (its first twenty seconds are taken off)
const late = async t => { await t.eval(() => { S.tStart -= 20000; }); await t.run(5500); };
const HOW = 'a word from the question, a first name, one s too many or an accent does not make an answer wrong', CLOCK = 'every prompt has its own full time: a wrong answer takes nothing off it, and reading the last answer costs none', HANDS = 'a whole dive can be made with the keyboard alone, and one Enter too many skips nothing',
  MISSED = 'a missed day ends the streak, and making its dive later in the Archive does not mend it', THE = 'a name with “the musical” or “the show” after it is taken, and with “musical” or “show” alone';
// the streak in the menu at the side
const streak = async t => { await t.press('#menuBtn'); const s = await t.text('#navStreak'); await t.key('Escape'); t.check(!await t.seen('#drawer'), 'Escape does not close the menu'); return +(/\d+/.exec(s) || [0])[0]; };
// every prompt with a word that may come along: [the prompt, the word, how many answers are not taken with it, one of them]
const along = t => t.eval(() => [...PROMPTS, ...Object.values(PACKS).flatMap(p => p.prompts)].flatMap(p => (p.strip || []).filter(w => !/^the ./.test(w)).map(w => { const no = p.recs.filter(r => !r.display.toLowerCase().split(/[^a-z]+/).includes(w) && lookup(p, r.display + ' ' + w).rec !== r); return [p.q, w, no.length, no[0]?.display]; })));
const LEFT = 'a dive left halfway counts for nothing, and the next one begins at the surface', ALIAS = 'another name for the same thing counts as that answer, in capitals and with “the” in front too', SINK = 'you sink with every answer and not with a miss, and each stretch of the sea has its own name', PICKS = 'after every prompt you see what most people say and what hardly anyone says';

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
    [LEFT]: async t => {
      const menu = () => t.eval(() => [document.querySelector('#todayBox').hidden, document.querySelector('#startSub').textContent]), was = await menu(), at = async () => [await t.text('#roundLabel'), await t.eval(() => [S.pts, document.querySelector('#reveal').hidden])];
      await t.press('#startBtn'); const q = await prompts(t), first = await at(); await dive(t, 2, 5); await say(t, await rare(t, 0)); await t.run(300); t.need(await t.eval(() => S.pts > 100 && document.querySelector('#reveal').hidden), 'the third answer should still be on its way down');
      await t.press('#markBtn'); t.same(await menu(), was, 'the menu after leaving in the middle of the third answer'); await t.press('#startBtn'); await t.run(4000); t.same(await at(), first, 'which prompt you are at, your points, and whether no answer is shown, four seconds into the next dive'); t.check(JSON.stringify(await prompts(t)) === JSON.stringify(q), 'today’s dive has other prompts the second time');
      await dive(t, 7, 0); t.same(await t.eval(() => S.results.length), 7, 'answers in the dive'); const sum = (await log(t)).reduce((s, [, p]) => s + +p, 0); t.same(await depth(t), [(sum * 10).toLocaleString('en-US') + 'm', `${sum} of 700 points`], 'the depth at the end, against the seven answers of this dive');
    },
    [ALIAS]: async t => {
      // (from the list as it is written, "Name/Other name|Next": the other name must be no typing mistake of the first)
      const find = () => t.eval(() => { const p = S.prompts[S.i], all = p.t.flatMap(g => String(g || '').split('|')).filter(e => !e.trim().endsWith('?')).map(e => e.split('/').map(a => a.trim())), n = k => canon(norm(k)); for (const [a, b] of all) if (b && /^[a-z .]{5,}$/i.test(b) && !p.keepArticle && !p.strip && dlev(n(a), n(b), 9) > 4 && all.flat().filter(o => n(o) === n(b)).length === 1) return [a, b]; return null; });
      await t.press('#startBtn'); let a = await find(); for (let i = 0; i < 5 && !a; i++) { await dive(t, 1, 0); a = await find(); } t.need(a, 'no answer with another name in these prompts'); const [first, other] = a, had = await t.eval(() => S.pts), pts = await t.eval(a => TIERS[S.prompts[S.i].recs.find(r => r.display === a).tier].pts, first);
      await say(t, 'The ' + other.toUpperCase()); t.same(await t.eval(() => [S.answered, S.pts]), [true, had + pts], `whether “The ${other.toUpperCase()}” is taken, and your points`); await sunk(t); t.same([(await t.text('#tierName')).split(' · ')[0], await t.seen('#autoNote')], [first, false], 'what it was taken for, and whether it was called a mistake');
    },
    [SINK]: async t => {
      const seen = [], look = async () => [await t.text('#depthRead'), await t.text('#zoneRead'), await t.eval(() => parseFloat(document.querySelector('#marker').style.top))], m = n => n.toLocaleString('en-US') + ' m', note = async when => { await t.run(1000); const d = await t.eval(() => S.pts * 10), [read, zone, mark] = await look(); t.same([read, Math.abs(mark - d / 70) < 0.1], [m(d), true], `the depth on the screen ${when}, and whether the mark on the scale is there`); seen.push([d, zone]); };
      await t.press('#startBtn'); await note('at the start'); for (const tier of [0, 2, 5, 5]) { await say(t, await t.eval(k => { const l = S.prompts[S.i].recs; return (l.find(r => r.tier === k) || l.find(r => r.tier === 4)).display; }, tier)); await sunk(t); await note(`after answer ${seen.length}`); await next(t); }
      const deep = await look(); await late(t); await sunk(t); await t.run(400); t.same(await look(), deep, 'the depth after a prompt without an answer'); await next(t); for (let i = 0; i < 2; i++) { await dive(t, 1, 5); await note(`after answer ${5 + i}`); }
      const part = d => [200, 1000, 4000, 6000].filter(b => d >= b).length; for (const [d, z] of seen) for (const [e, y] of seen) t.check((part(d) === part(e)) === (z === y), `at ${m(d)} you are in the ${z}, and at ${m(e)} in the ${y}`); t.check(new Set(seen.map(x => x[1])).size > 3, 'the dive went through too few parts of the sea: ' + seen.join(' | ')); t.same(await t.text('#finalZone'), seen.at(-1)[1], 'the part of the sea at the end');
    },
    [PICKS]: async t => {
      // the names in the line, each of which must be an answer of that kind, and what is left over
      const picks = () => t.eval(() => ['#popPicks', '#deepPicks'].map((id, i) => { const p = S.prompts[S.i], kind = i ? (p.byTier[5].length ? 5 : 4) : 0, l = p.recs.filter(r => r.tier === kind).map(r => r.display).sort((a, b) => b.length - a.length); let s = document.querySelector(id).textContent, n = 0; for (const d of l) if (s.includes(d)) { s = s.replace(d, ''); n++; } return [n, s.replace(/[, ]/g, '')]; })), good = [[3, ''], [3, '']];
      await t.press('#startBtn'); t.same(await t.seen('#popPicks'), false, 'whether the picks are there before you answer'); await say(t, await rare(t, 0)); await sunk(t); t.same([await t.seen('#popPicks'), await picks()], [true, good], 'popular picks and deep cuts after an answer: how many, and names that do not belong there'); await next(t); t.same(await t.seen('#popPicks'), false, 'whether they are gone with the next prompt'); await late(t); await sunk(t); t.same([await t.seen('#popPicks'), await picks()], [true, good], 'popular picks and deep cuts when the time was up');
    },
    [HOW]: async t => {
      const r = await t.eval(() => { const all = [...PROMPTS, ...Object.values(PACKS).flatMap(p => p.prompts)], no = all.flatMap(p => p.recs.filter(r => { const l = lookup(p, r.display); return l.rec !== r || l.corrected; }).map(r => `${r.display} (${p.q})`)); return [all.length > 50, no.slice(0, 3)]; }); t.same(r, [true, []], 'answers that are turned down, or taken for another, just as the game itself writes them');
      const words = await along(t); t.check(words.length > 20, 'hardly any prompt lets a word come along: ' + words.length); for (const [q, w, n, one] of words) t.check(!n, `“${one} ${w}” and ${n - 1} more are not taken where you have to name ${q}`);
      // one of each, typed: prompts that have such an answer take the places of the first four
      await t.press('#startBtn'); const ways = await t.eval(() => {
        const l = [[p => p.strip && !/ /.test(p.strip[0]), r => /^[a-z]{5,}$/i.test(r), (r, p) => `${r} ${p.strip[0]}`], [p => p.last, r => /^[a-z]{5,}$/i.test(r), r => 'Old ' + r], [p => !p.strip && !p.last, r => /^[a-z]{4,}[bdgklmnprt]$/i.test(r), r => r + 's'], [p => !p.strip && !p.last, r => /^[b-df-hj-np-tv-z]+e[a-z]{4,}$/i.test(r), r => r.replace('e', 'é')]], used = [];
        return l.map(([p, r, how], i) => { for (const q of PROMPTS) { const a = p(q) && !used.includes(q) && q.recs.find(x => r(x.display)); if (a) { used.push(q); S.prompts[i] = q; return [how(a.display, q), a.display, TIERS[a.tier].pts]; } } return null; });
      }); t.need(ways.every(Boolean), 'no prompt to try one of these on: ' + JSON.stringify(ways)); await t.eval(() => showPrompt());
      for (const [typed, meant, pts] of ways) { const had = await t.eval(() => S.pts); await say(t, typed); t.need(await t.eval(() => S.answered), `“${typed}” is turned down: ` + await t.text('#fb')); await sunk(t); t.same([(await t.text('#tierName')).split(' · ')[0], await t.eval(() => S.pts) - had, await t.seen('#autoNote')], [meant, pts, false], `what “${typed}” was taken for, its points, and whether it was called a mistake`); await next(t); }
    },
    [THE]: async t => {
      const l = await t.eval(() => [...PROMPTS, ...Object.values(PACKS).flatMap(p => p.prompts)].flatMap(p => (p.strip || []).filter(w => /^the ./.test(w)).flatMap(w => [w, w.slice(4)].map(w => { const no = p.recs.filter(r => { const l = lookup(p, r.display + ' ' + w); return l.rec !== r || l.corrected; }); return [p.q, w, p.recs.length, no.length, no[0]?.display]; })))); t.check(l.length > 1, 'no prompt lets “the” and a word come along');
      for (const [q, w, all, n, one] of l) t.check(!n, `${n} of ${all} names are not taken, or called a mistake, with “${w}” after them where you have to name ${q}: ${one} ${w}`);
    },
    [CLOCK]: async t => {
      const left = async () => +(await t.text('#timeNum')), full = await t.eval(() => ROUND_SECONDS), about = async (want, when) => { const s = await left(); t.check(Math.abs(s - want) <= 1, `${when} the clock says ${s}, not about ${want}`); };
      await t.press('#startBtn'); await about(full, 'at the first prompt'); await t.run(8000); await about(full - 8, 'after 8 seconds'); for (let i = 0; i < 3; i++) { await say(t, 'qqqq' + i); t.need(await t.eval(() => !S.answered), 'a wrong answer ended the prompt'); } await about(full - 8, 'after three wrong answers'); await t.run(8000); await about(full - 16, 'after 16 seconds');
      await say(t, await rare(t, 0)); await sunk(t); const pts = await t.eval(() => S.pts); await t.run(60000); t.same(await t.eval(() => [S.i, S.pts, S.results.length]), [0, pts, 1], 'the prompt you are at, your points and your answers after a minute with the first answer on the screen');
      await next(t); await about(full, 'at the second prompt'); await t.run((full - 2) * 1000); t.need(await t.eval(() => !S.answered), 'the second prompt was over before its time was'); await t.run(3000); t.same([await t.eval(() => S.answered), await t.text('#tierName'), await t.eval(() => S.pts)], [true, 'Time\'s up', pts], 'after its time: whether it is over, the words, and your points'); await next(t); await about(full, 'at the third prompt');
    },
    [HANDS]: async t => {
      const typed = async s => { await t.page.keyboard.type(s); await t.run(100); }, at = () => t.eval(() => [S.i, S.results.length, document.querySelector('#end').hidden]);
      for (let i = 0; i < 40 && await t.eval(() => document.activeElement.id) !== 'startBtn'; i++) await t.page.keyboard.press('Tab'); await t.key('Enter'); t.need(await t.eval(() => S.playing), 'Tab and Enter do not start the dive');
      for (let i = 0; i < 7; i++) {
        t.same(await at(), [i, i, true], `at prompt ${i + 1}: how many are behind you, how many answers you gave, and that it is not over`); await t.key('Enter'); t.same(await at(), [i, i, true], 'the same after Enter with nothing typed');
        const a = await rare(t, 0); await typed(a); t.need(await t.eval(() => document.querySelector('#answerInput').value) === a, `at prompt ${i + 1} what you type does not land in the box`); await t.key('Enter'); await t.key('Enter'); t.same(await at(), [i, i + 1, true], 'the same after an answer and one Enter too many'); await sunk(t); await t.key('Enter'); if (i < 6) t.need((await at())[0] === i + 1, `Enter does not go on after answer ${i + 1}`);
      }
      t.same([await at(), (await log(t)).length], [[6, 7, false], 7], 'at the end: the last prompt, seven answers, the end page, and how many it lists');
    },
    [MISSED]: { spec: days({ '2026-12-16': 200, '2026-12-17': 200, '2026-12-19': 300 }), test: async t => {
      const row = n => t.eval(n => { const l = document.querySelector(`#archiveList li:nth-child(${n})`); return [l.querySelector('button').dataset.date, (/([\d,]+) m$/.exec(l.querySelector('.l span').textContent) || [])[1] || null]; }, n), again = async (n, tier) => { await go(t, 'archive'); await t.press(`#archiveList li:nth-child(${n}) button`); await dive(t, 7, tier); await go(t, 'archive'); };
      t.same(await streak(t), 1, 'the streak with a day missed before yesterday'); await go(t, 'archive'); t.same([await row(1), await row(2)], [['2026-12-19', '3,000'], ['2026-12-18', null]], 'yesterday and the missed day in the Archive'); await again(2, 5); const made = (await row(2))[1]; t.check(made, 'the dive of the missed day is not in the Archive'); t.same(await streak(t), 1, 'the streak after making the dive of the missed day');
      await again(1, 0); t.same(await row(1), ['2026-12-19', '3,000'], 'yesterday in the Archive after diving it once more, less deep'); await t.press('#markBtn'); await t.press('#startBtn'); t.same(await t.eval(() => S.mode), 'daily', 'what Start dive begins after two dives from the Archive'); await dive(t, 7, 0); t.same(await streak(t), 2, 'the streak after today’s dive'); await t.load(true); t.same([await streak(t), await t.text('#todayStreak')], [2, 'Streak: 2 days'], 'the streak in both menus, the game opened again'); await go(t, 'archive'); t.same((await row(2))[1], made, 'the missed day in the Archive, the game opened again');
    } },
  },
  breaks: [
    { name: 'the word from the question makes it wrong', find: 'if(strip){ const c=n.replace(strip', put: 'if(false){ const c=n.replace(strip', test: HOW },
    { name: 'a first name makes it wrong', find: 'if(p.last){ const w=n.split', put: 'if(false){ const w=n.split', test: HOW },
    { name: 'one s too many is a mistake', find: 'if(k.endsWith("s")) v.push(k.slice(0,-1));', put: '', test: HOW },
    { name: 'an accent makes it wrong', find: '.normalize("NFD")', put: '', test: HOW },
    { name: 'only the word is dropped and “the” stays', find: '"\\\\b(the )?("', put: '"\\\\b("', test: THE },
    { name: 'the word counts only with “the” before it', find: 'p.strip.map(w=>norm(w)).join', put: 'p.strip.map(w=>norm(w,true)).join', test: THE },
    { name: 'the clock of the first prompt runs through all of them', find: 'S.playing=true; S.tStart=performance.now();', put: 'S.playing=true; if(!S.i) S.tStart=performance.now();', test: CLOCK },
    { name: 'a wrong answer winds the clock up again', find: 'f.classList.add("shake");', put: 'f.classList.add("shake"); S.tStart=performance.now();', test: CLOCK },
    { name: 'a wrong answer costs five seconds', find: 'f.classList.add("shake");', put: 'f.classList.add("shake"); S.tStart-=5000;', test: CLOCK },
    { name: 'you have to click the box before you type', find: 'inp.focus({preventScroll:true});', put: '', test: HANDS },
    { name: 'you have to click for the next prompt', find: '$("nextBtn").focus({preventScroll:true});', put: '', test: HANDS },
    { name: 'a missed day does not end the streak', find: 'while(store.days[todayStr(d)]){ n++;', put: 'n=Object.keys(store.days).length; while(false){', test: MISSED },
    { name: 'a dive from the Archive counts as made on its day', find: 'store.archive[S.date]={pts:S.pts,results:S.results};', put: 'store.days[S.date]={pts:S.pts,results:S.results};', test: MISSED },
    { name: 'the points of the dive you left come along', find: 'S.i=0; S.results=[]; S.pts=0;', put: 'S.i=0; S.results=[];', test: LEFT },
    { name: 'the answer you left behind still comes up', find: 'clearTimeout(S.revealTimer);', put: '', test: LEFT },
    { name: 'only the first name counts', find: 'const keys=aliases.map(key).filter(Boolean);', put: 'const keys=aliases.slice(0,1).map(key).filter(Boolean);', test: ALIAS },
    { name: '“the” in front is a mistake', find: 'return keep ? n : n.replace(/^(the|a|an) /,"");', put: 'return n;', test: ALIAS },
    { name: 'you stay at the surface', find: '  setTarget(S.pts*10);', put: '', test: SINK },
    { name: 'the sea has no name for the deep part', find: 'm<4000?"Midnight Zone":', put: 'm<7000?"Midnight Zone":', test: SINK },
    { name: 'the deep cuts are what everyone says', find: 'const deep = p.byTier[5].length ? p.byTier[5] : p.byTier[4];', put: 'const deep = p.byTier[0];', test: PICKS },
    { name: 'the picks of the first prompt stay', find: '$("popPicks").textContent = p.byTier', put: '$("popPicks").textContent = S.prompts[0].byTier', test: PICKS },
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
