// Teamsheet: a famous line-up with one player missing
import { guessGame, name, mode, KIT } from './_football.mjs';
import { fourInARow, seen, EVE, untouched } from './_daily.mjs';
const who = t => t.eval(() => __game.cur().p.name), others = async t => { const a = await who(t); return ['Zinedine Zidane', 'Wayne Rooney', 'Luka Modrić', 'Didier Drogba', 'Roberto Carlos', 'Manuel Neuer'].filter(n => n !== a); };
const guessed = t => t.eval(() => __game.S.g.map(i => FBK.PL[i].name)), lit = t => t.eval(() => { const e = document.querySelector('.sugg li.on'); return e && e.firstChild.textContent; });
// types in the box and leaves the list open; presses a Share button and gives back what was copied
const type = async (t, s) => { await t.press('#pick input'); await t.run(400); await t.page.keyboard.type(s); await t.run(50); };
const share = async (t, button) => { await t.eval(() => { navigator.clipboard.writeText = async s => { window.__copied = s; }; }); await t.press(button); return t.eval(() => window.__copied); };
const HINTS = 'the hints are true, and the other ten stand where they played', FREE = 'Unlimited has a streak of its own and keeps a teamsheet half done', STATS = 'the stats show how it has gone, and sharing gives no name away', ARROWS = 'a name can be chosen from the list with the arrow keys or a click', EXACT = 'the name lit up in the list is the one Enter takes, whatever was typed';
const MATCH = 'over every line-up stand its team and its final, and the eleven stand in the formation it names', DAILY = 'every gap comes round once before any comes again, and each day keeps its own guesses', LOSS = 'a loss shows the whole team, and the stats and what you share say that it was one', MORNING = 'a teamsheet left open overnight makes way for the new one, unless it was begun';
const TYPED = 'whoever is missing, his own name fills the gap, and so does a nickname or a surname alone', SENT = 'only a teamsheet of the day that is filled counts for the leaderboards, with the guesses to spare', OVER = 'the teamsheet of the day is over for good, and what you share is that one, also with an unlimited one half done', MISSES = 'your wrong names stand under the pitch and the right one after them, and they and the hints are there again when you come back';
// an Unlimited teamsheet with this one missing (`pick` is asked in the page about every gap: the player, all the players), begun but without a guess: gives back his name
const gap = async (t, pick) => { const n = await t.eval(f => { const ok = (0, eval)(f), k = __game.POOL.findIndex(([i, y, x]) => { const p = FBK.PL.find(p => p.name === __game.LU[i].rows[y][x]); return ok(p, FBK.PL); }); if (k < 0) return null; localStorage['teamsheet:unlcur'] = JSON.stringify({ k, g: [], done: false, win: false }); __game.setMode('unl'); return __game.cur().p.name; }, String(pick)); t.need(n, 'nobody like that is missing anywhere'); return n; };
export default guessGame('teamsheet', {
  max: 5, answer: () => __game.cur().p.name, end: ['Teamsheet complete', 'The missing starter was'],
  hint: async (t, n) => t.same(await t.eval(() => [document.querySelectorAll('#hints .tag').length, [...document.querySelectorAll('.pl span')].filter(e => e.textContent === '???').length, document.querySelectorAll('.pl').length, document.querySelector('#left').textContent]), [n, 1, 11, `· ${5 - n} guesses left`], `hints, gaps, players and guesses left after ${n} wrong names`),
  rules: {
    [HINTS]: async t => {
      await mode(t, 'unl');
      for (const club of [false, true]) {   // the line-up of a country tells his main club, that of a club his country
        const a = await t.eval(club => {
          const k = __game.POOL.findIndex(x => !!__game.LU[x[0]].club === club && x[1] === 2), [i, y, x] = __game.POOL[k], n = __game.LU[i].rows[y][x], p = FOOTBALL.players.find(p => p.name === n); Object.assign(__game.S, { k, g: [], done: false, win: false });
          return { name: n, hints: [String(p.born), club ? FOOTBALL.NATIONS[p.nat][0] : FOOTBALL.CLUBS[p.main][0], n.split(' ').map(w => w[0] + '.').join(' ')], pitch: __game.LU[i].rows.map(r => [...r].reverse()).reverse().flat() };   // (attack at the top, the right side of the team on the left)
        }, club), pitch = () => t.eval(() => [...document.querySelectorAll('.pl span')].map(e => e.textContent)), w = await others(t);
        for (let i = 0; i < 4; i++) { await name(t, w[i]); const tags = await t.eval(() => [...document.querySelectorAll('#hints .tag')].map(e => e.textContent)), want = a.hints.slice(0, i + 1); t.check(tags.length === want.length && want.every((h, j) => tags[j].includes(h)), `the hints for ${a.name} after ${i + 1} wrong names: ${tags.join(' | ')} instead of ${want.join(' | ')}`); }
        t.same(await pitch(), a.pitch.map(n => (n === a.name ? '???' : n)), 'the players on the pitch'); t.check(!(await t.text('main')).includes(a.name), `${a.name} can be read somewhere before he is named`); await name(t, a.name); t.same(await pitch(), a.pitch, 'the players on the pitch at the end'); await t.press('#nextB');
      }
    },
    [FREE]: { spec: { flags: seen('teamsheet') }, test: t => untouched(t, 'teamsheet', async () => {
      const streak = async () => +(await t.text('#meta span:last-child')).match(/\d+/)[0]; await mode(t, 'unl'); for (let i = 1; i < 3; i++) { await name(t, await who(t)); t.same(await streak(), i, `the streak after ${i} won`); await t.press('#nextB'); }
      const w = await others(t); for (const n of w.slice(0, 2)) await name(t, n); const half = await t.eval(() => __game.S); await mode(t, 'daily'); t.same(await guessed(t), [], 'the guesses in the teamsheet of the day'); await t.load(true); await mode(t, 'unl');
      t.same([await t.eval(() => __game.S), await t.eval(() => document.querySelectorAll('#hints .tag').length)], [half, 2], 'the teamsheet half done and its hints, after the daily one and opening the game again'); for (const n of w.slice(2, 5)) await name(t, n); t.need(await t.eval(() => __game.S.done), 'the fifth wrong name did not end it'); t.same(await streak(), 0, 'the streak after a loss');
    }) },
    [STATS]: { spec: { flags: { ...seen('teamsheet'), 'daily:teamsheet': JSON.stringify({ v: 1, days: { [EVE]: { done: true, win: true, score: 2, tries: 2 } }, played: 6, wins: 5, streak: 2, maxStreak: 3, last: EVE, dist: { 1: 1, 2: 3, 3: 1, X: 1 } }) } }, test: async t => {
      const a = await who(t), w = await others(t), shown = () => t.eval(() => [['#fbP', '#fbW', '#fbS', '#fbM'].map(s => +document.querySelector(s).textContent), [...document.querySelectorAll('#fbD i')].map(e => +e.textContent), [...document.querySelectorAll('#fbD i')].findIndex(e => e.classList.contains('me'))]);
      await t.press('#fbStats'); t.same(await shown(), [[6, 83, 2, 3], [1, 3, 1, 0, 0, 1], -1], 'played, won in 100, streak, best streak, the bars and the one lit up, before'); t.check(!await t.seen('#fbShare2'), 'there is something to share before it is over'); await t.press('#fbSt .x');
      for (const n of [w[0], w[1], a]) await name(t, n); await t.needs(() => !document.querySelector('#fbSt').hidden, 4000, 'the stats did not open by themselves'); const want = [[7, 86, 3, 3], [1, 3, 2, 0, 0, 1], 2]; t.same(await shown(), want, 'played, won in 100, streak, best streak, the bars and the one lit up, after');
      const text = await share(t, '#fbShare2'), l = text.split('\n'); t.same([l[0].match(/\d+/g), l[1]], [['50', '3', '5'], '🟥🟥🟩⬜⬜'], 'the number of the puzzle, the guesses and the squares in what is shared'); t.same([a, w[0], w[1]].filter(n => text.includes(n)), [], 'names given away'); await t.load(true); await t.press('#fbStats'); t.same(await shown(), want, 'the same after opening the game again');
    } },
    [ARROWS]: async t => {
      const list = async s => { await type(t, s); const l = await t.eval(() => [...document.querySelectorAll('.sugg li')].map(e => e.firstChild.textContent)); t.need(l.length > 2, `only ${l.length} names for “${s}”`); return l; };
      let l = await list('ron'); t.same(await lit(t), l[0], 'the name lit up first'); await t.keys(['ArrowDown', 'ArrowDown', 'ArrowUp']); t.same(await lit(t), l[1], 'the name lit up after two down and one up'); await t.key('Enter'); await t.run(300); t.same(await guessed(t), [l[1]], 'the name guessed with Enter');
      const first = l[1]; l = await list('rob'); await t.press('.sugg li:nth-child(3)'); await t.run(300); t.same([await guessed(t), await t.eval(() => document.querySelector('#pick input').value)], [[first, l[2]], ''], 'the names guessed after a click on the third, and what is left in the box');
    },
    [EXACT]: async t => { await type(t, 'Ronaldo'); await t.key('ArrowDown'); const n = await lit(t); t.need(n && n !== 'Cristiano Ronaldo', `the second name for “Ronaldo” is ${n}`); await t.key('Enter'); await t.run(300); t.same(await guessed(t), [n], 'the name guessed with a full name typed and another one lit up'); },
    [MATCH]: async t => {
      await mode(t, 'unl'); const [n, bad] = await t.eval(() => {
        const bad = [], text = s => document.querySelector(s).textContent, paint = c => { const e = document.createElement('i'); e.style.background = c; return e.style.backgroundColor; };
        __game.LU.forEach((l, i) => {
          const k = __game.POOL.findIndex(x => x[0] === i), who = `${l.team} ${l.year}: `; if (k < 0) return bad.push(who + 'nobody can be missing'); localStorage['teamsheet:unlcur'] = JSON.stringify({ k, g: [], done: false, win: false }); __game.load();
          const over = text('.match'), left = [l.team, l.vs, String(l.year), l.score].filter(w => !over.includes(w)); if (left.length) bad.push(`${who}“${over}” leaves out ${left}`); if (over.split(l.year).length > 2) bad.push(`${who}“${over}” says the year twice`);
          const lines = [...document.querySelectorAll('.pitch .line')].reverse().map(e => e.querySelectorAll('.pl').length), f = text('#form'); if (lines.join('-') !== '1-' + f || lines.reduce((a, b) => a + b) !== 11) bad.push(`${who}${lines.join('-')} on the pitch, and it says ${f}`);
          const shirt = paint(l.club ? FOOTBALL.CLUBS[l.club][2] : l.c[0]), odd = [...document.querySelectorAll('.pl:not(.q) .sh')].filter(e => e.style.backgroundColor !== shirt).length; if (odd) bad.push(`${who}${odd} shirts of another colour`);
        }); return [__game.LU.length, bad];
      }); t.need(n > 20, `only ${n} line-ups`); t.same(bad.slice(0, 3), [], 'line-ups that are not right');
    },
    [DAILY]: async t => {
      const url = t.url, day = async d => { t.url = `${url}?day=202612${d}`; await t.load(); return [await t.eval(() => __game.S.k), await guessed(t), +(await t.text('#meta')).match(/#(\d+)/)[1]]; }, [a, , no] = await day(20), w = (await others(t)).slice(0, 2); for (const n of w) await name(t, n);
      const b = await day(21); t.check(b[0] !== a, 'the next day has the same gap'); t.same(b.slice(1), [[], no + 1], 'the guesses and the number of the teamsheet the next day, after one half done'); const x = (await others(t))[3]; await name(t, x); t.same(await day(20), [a, w, no], 'the gap, the guesses and the number of the day before'); t.same(await day(21), [b[0], [x], no + 1], 'the same of the day after, opened again');
      const [again, first] = await t.eval(() => { const n = __game.POOL.length, l = Array.from({ length: n }, (_, i) => FBK.dailyIndex(n, 'teamsheet', FBK.addDays('20261220', i))); return [n - new Set(l).size, l.slice(0, 2)]; }); t.same(first, [a, b[0]], 'the gaps of these two days in the list'); t.same(again, 0, 'gaps that have to wait while others come twice');
    },
    [LOSS]: { spec: { flags: { ...seen('teamsheet'), 'daily:teamsheet': JSON.stringify({ v: 1, days: { 20261218: { done: true, win: true, score: 1, tries: 1 } }, played: 5, wins: 5, streak: 5, maxStreak: 5, last: '20261218', dist: { 1: 5 } }) } }, test: async t => {
      const a = await who(t), w = (await others(t)).slice(0, 5), stats = () => t.eval(() => { const b = [...document.querySelectorAll('#fbD i')]; return [['#fbP', '#fbW', '#fbS', '#fbM'].map(s => +document.querySelector(s).textContent), b.map(e => +e.textContent), b.findIndex(e => e.classList.contains('me'))]; }), WHAT = 'played, won in a hundred, streak, best streak; how often in 1 to 5 guesses and not at all; and today’s bar: ';
      await t.press('#fbStats'); t.same(await stats(), [[5, 100, 0, 5], [5, 0, 0, 0, 0, 0], -1], WHAT + 'after a day missed'); await t.press('#fbSt .x'); const team = await t.eval(() => [...document.querySelectorAll('.pl span')].map(e => e.textContent)); for (const n of w) await name(t, n);
      t.same(await t.eval(() => [...document.querySelectorAll('.pl span')].map(e => e.textContent)), team.map(n => (n === '???' ? a : n)), 'the players on the pitch after a loss'); t.same([...await t.text('#res .sq')].join(''), '🟥🟥🟥🟥🟥', 'the squares under his name'); await t.needs(() => !document.querySelector('#fbSt').hidden, 4000, 'the stats did not open by themselves'); const want = [[6, 83, 0, 5], [5, 0, 0, 0, 0, 1], 5]; t.same(await stats(), want, WHAT + 'after the loss');
      const text = await share(t, '#fbShare2'), l = text.split('\n'); t.check(/ X\/5$/.test(l[0]) && l[1] === '🟥🟥🟥🟥🟥', `a loss is shared as ${JSON.stringify(text)}`); t.same([a, ...w].filter(n => text.includes(n)), [], 'names given away'); await t.load(true); await t.press('#fbStats'); t.same(await stats(), want, WHAT + 'after opening the game again');
    } },
    [MORNING]: { spec: { flags: seen('teamsheet'), date: '2026-12-20T23:59:50-05:00' }, test: async t => {
      const night = async () => { await t.eval(() => { __clk.away(true); }); await t.run(15000); await t.eval(() => { __clk.away(false); }); await t.run(300); return [(await t.text('#meta')).match(/Dec \d+/)[0], await t.eval(() => __game.S.k), await guessed(t)]; }, a = await t.eval(() => __game.S.k);
      const w = (await others(t))[0], b = await night(); t.check(b[0] === 'Dec 21' && b[1] !== a, `after a night away nobody had begun it, and the teamsheet is ${b[1] === a ? 'still the old one' : 'another'}, of ${b[0]}`);
      await t.load(true); await name(t, w); t.same(await night(), ['Dec 20', a, [w]], 'the day, the gap and the guesses of a teamsheet that was begun, after a night away');
    } },
    [TYPED]: async t => {
      const [n, lost] = await t.eval(() => {      // every gap there is, one after the other: his name in the box, and Guess
        const lost = new Set(), box = document.querySelector('#pick input'), form = document.querySelector('#pick form'); __game.setMode('unl');
        __game.POOL.forEach(([i, y, x], k) => { localStorage['teamsheet:unlcur'] = JSON.stringify({ k, g: [], done: false, win: false }); __game.load(); const who = __game.LU[i].rows[y][x]; box.value = who; box.dispatchEvent(new Event('input')); form.requestSubmit(); if (!__game.S.win) lost.add(`${who}: ${__game.S.g.map(i => FBK.PL[i].name).join() || 'nobody'}`); box.value = ''; }); return [__game.POOL.length, [...lost]];
      }); t.check(n > 200, `there are only ${n} gaps`); t.same(lost.slice(0, 5), [], 'players whose own name fills the gap with somebody else or nobody');
      const fills = async (typed, a) => { await name(t, typed); t.same([await guessed(t), await t.eval(() => __game.S.win)], [[a], true], `who “${typed}” is taken for, and whether he fills the gap`); };
      // a nickname with nothing of his name in it; and a surname that others have as a first name, whom the box offers first
      const a = await gap(t, p => p.aliases.some(n => /^[A-Z][a-z]{3,}$/.test(n) && ![n.slice(0, 2), n.slice(-2)].some(x => p.key.includes(x.toLowerCase())))), nick = await t.eval(() => { const p = __game.cur().p; return p.aliases.find(n => /^[A-Z][a-z]{3,}$/.test(n) && ![n.slice(0, 2), n.slice(-2)].some(x => p.key.includes(x.toLowerCase()))).toLowerCase(); }); await fills(nick, a);
      const b = await gap(t, (p, all) => { const w = p.key.split(' '), l = w.pop(); return w.length && all.filter(q => q.key.split(' ').pop() === l).length === 1 && all.some(q => q.key.startsWith(l + ' ')) && !p.aliases.some(n => FBK.norm(n) === l); }), last = await t.eval(() => __game.cur().p.key.split(' ').pop()); await type(t, last); t.need(await lit(t) !== b, `the box offers ${b} first for “${last}”, so this shows nothing`); await t.page.fill('#pick input', ''); await fills(last, b);
      await gap(t, () => true); await name(t, 'zzqx wvut'); t.same([await guessed(t), await t.eval(() => document.querySelectorAll('#hints .tag').length)], [[], 0], 'the guesses and the hints after a name nobody has'); t.check(await t.text('#pick .pmsg'), 'nothing says that nobody has this name');
    },
    [SENT]: { spec: fourInARow('teamsheet'), test: async t => {
      await t.eval(() => { window.__sent = []; const S = BackRoomStats; for (const k of ['add', 'max', 'min']) { const f = S[k]; S[k] = (...a) => { window.__sent.push(a.join(' ')); return f.apply(S, a); }; } }); const sent = () => t.eval(() => window.__sent.splice(0).sort());
      await mode(t, 'unl'); await name(t, await who(t)); t.need(await t.eval(() => __game.S.win), 'the right name did not win'); await t.press('#dailyB'); t.same(await sent(), [], 'sent after a teamsheet filled in Unlimited'); await name(t, (await others(t))[0]); const left = parseInt((await t.text('#left')).match(/\d+/)); t.same(await sent(), [], 'sent before it is over'); await name(t, await who(t)); t.same(await sent(), ['spare ' + left, 'streak 5', 'wins 1'], `sent after filling it with ${left} guesses left`);
      await t.eval(() => { __fb.setToday('20261221'); __game.load(); }); for (const n of (await others(t)).slice(0, 5)) await name(t, n); t.need(await t.eval(() => __game.S.done && !__game.S.win), 'the fifth wrong name did not end it'); t.same(await sent(), [], 'sent after a day that was lost');
    } },
    [OVER]: { spec: fourInARow('teamsheet'), test: async t => {
      const a = await who(t), w = (await others(t)).slice(0, 5), closed = async when => t.same([await t.text('#res .answer'), await t.seen('#pick input'), await guessed(t), await t.eval(() => [...document.querySelectorAll('.pl span')].some(e => e.textContent === '???'))], [a, false, w, false], `his name, whether there is a box to guess in, your guesses, and whether somebody is still missing ${when}`);
      for (const n of w) await name(t, n); await closed('at the end'); const text = await share(t, '#shareB'); await t.run(4000); await t.press('#fbSt .x');
      // on to Unlimited from the end, and a guess there
      await t.press('#unlB'); t.same([await guessed(t), await t.seen('#pick input')], [[], true], 'guesses, and whether there is a box to guess in, in Unlimited'); await name(t, (await others(t))[0]); await t.eval(() => { window.__copied = null; }); await t.press('#fbStats'); t.same(await share(t, '#fbShare2'), text, 'what the stats share with an unlimited teamsheet half done'); await t.press('#fbSt .x'); await name(t, await who(t)); t.need(await t.eval(() => __game.S.win), 'the right name did not win in Unlimited'); t.check(!await t.seen('#shareB'), 'a teamsheet filled in Unlimited can be shared');
      await t.press('#dailyB'); await closed('when you come back'); await t.load(true); await closed('after opening the game again'); await mode(t, 'unl'); t.same([await guessed(t), await t.eval(() => __game.S.done)], [[], false], 'guesses in Unlimited after opening the game again, and whether it is over: the last one was filled');
    } },
    [MISSES]: async t => {
      const a = await who(t), w = (await others(t)).slice(0, 4), page = () => t.eval(() => [[...document.querySelectorAll('#guesses li')].map(e => [e.textContent.replace(/^\S+ /, ''), e.classList.contains('ok')]), [...document.querySelectorAll('#hints .tag')].map(e => e.textContent), document.querySelector('#left').textContent.match(/\d+/)?.[0]]), wrong = n => w.slice(0, n).map(x => [x, false]);
      for (let i = 1; i < 4; i++) { await name(t, w[i - 1]); const [l, h, left] = await page(); t.same([l, h.length, left], [wrong(i), i, String(5 - i)], `the names under the pitch, how many hints and how many guesses left after ${i} wrong`); t.check((await t.text('#toast')).includes(w[i - 1]), `nothing says that it is not ${w[i - 1]}`); }
      const half = await page(); await t.load(true); t.same(await page(), half, 'the names, the hints and the guesses left after opening the game again'); await name(t, w[3]); await name(t, a); t.same((await page())[0], [...wrong(4), [a, true]], 'the names under the pitch at the end, and which of them is right');
    },
  },
  breaks: [
    { name: 'only first names are known', file: KIT, find: 'var n = norm(p.name); p.key = n;', put: "var n = norm(p.name).split(' ')[0]; p.key = norm(p.name);", test: TYPED },
    { name: 'a surname alone takes the first name in the box', file: KIT, find: 'if (w.length > 1 && surnameCount[w[w.length - 1]] === 1) addExact(w[w.length - 1], p.id);', put: '', test: TYPED },
    { name: 'nicknames do not count', file: KIT, find: 'p.terms = [n].concat(p.aliases.map(norm));', put: 'p.terms = [n]; p.aliases.forEach(function (a) { delete exact[norm(a)]; });', test: TYPED },
    { name: 'the guesses that were used are sent', find: "B.max('spare',MAX-n+1)", put: "B.max('spare',n)", test: SENT },
    { name: 'a loss is sent as a win', file: KIT, find: "if (res.win) S.add('wins', 1);", put: "S.add('wins', 1);", test: SENT },
    { name: 'the teamsheet of the day can be tried again', find: 'S=sv&&sv.k===k?sv:newState(k)', put: 'S=sv&&sv.k===k&&!sv.done?sv:newState(k)', test: OVER },
    { name: 'what is shared is the teamsheet on the screen', find: "const st=K.store.get(dayKeyS(),null)||S;", put: 'const st=S;', test: OVER },
    { name: 'the last teamsheet of Unlimited comes back', find: 'S=sv&&!sv.done&&POOL[sv.k]?sv', put: 'S=sv&&POOL[sv.k]?sv', test: OVER },
    { name: 'only the last wrong name is shown', find: "$('guesses').innerHTML=S.g.map(", put: "$('guesses').innerHTML=S.g.slice(-1).map(", test: MISSES },
    { name: 'your guesses are gone when you come back', find: 'S=sv&&sv.k===k?sv:newState(k)', put: 'S=newState(k)', test: MISSES },
    { name: 'the right name looks like a wrong one', find: "(x===c.p.id?' class=\"ok\"':'')", put: "''", test: MISSES },
    { name: 'nothing says who it was not', find: "K.toast('Not '+K.PL[id].name+'.');", put: '', test: MISSES },
    { name: 'a final with the year in its name says it twice', find: "l.comp+(l.comp.includes(l.year)?'':' '+l.year)+' v '", put: "l.comp+' '+l.year+' v '", test: MATCH },
    { name: 'the arrow keys choose, and a whole name typed goes first', file: '../football-data/kit.js', find: 'if (moved && !ul.hidden', put: 'if (false', test: EXACT },
    { name: 'a miss gives no hint', find: "if(S.done||miss>=1)", put: 'if(S.done)', test: 'a wrong name helps, the right one wins' },
    { name: 'a sixth guess', find: 'S.g.length>=MAX', put: 'S.g.length>MAX', test: '5 wrong names lose, the same one twice does not count' },
    { name: 'a country line-up tells the country again', find: "(l.club?esc(K.nation(c.p.nat)):'Main club: '+esc(K.club(c.p.main)[0]))", put: 'esc(K.nation(c.p.nat))', test: HINTS },
    { name: 'the initials come too early', find: 'S.done||miss>=3', put: 'S.done||miss>=2', test: HINTS },
    { name: 'left is right on the pitch', find: '.map((n,j)=>({n,j})).reverse()', put: '.map((n,j)=>({n,j}))', test: HINTS },
    { name: 'a teamsheet half done is thrown away', find: 'S=sv&&!sv.done&&POOL[sv.k]?sv:newState', put: 'S=newState', test: FREE },
    { name: 'a loss in unlimited keeps the streak', file: KIT, find: 'else u.streak = 0; store.set(k, u);', put: 'store.set(k, u);', test: FREE },
    { name: 'won in 100 counts the lost', file: KIT, find: 'Math.round(100 * o.wins / o.played)', put: 'Math.round(100 * o.wins / Math.max(1, o.wins))', test: STATS },
    { name: 'the bar of the day is not lit up', file: KIT, find: "(k === mine ? ' class=\"me\"' : '')", put: "''", test: STATS },
    { name: 'the squares shared have no gaps', find: "+'⬜'.repeat(Math.max(0,MAX-st.g.length))", put: '', test: STATS },
    { name: 'Enter takes the first name', file: KIT, find: 'if (moved && !ul.hidden && list[hi]) return choose(list[hi]);', put: 'if (list[0]) return choose(list[0]);', test: ARROWS },
    { name: 'a click on a name does nothing', file: KIT, find: "if (li) choose(list[+li.getAttribute('data-i')]);", put: '', test: ARROWS },
    { name: 'the team is said to have played itself', find: "' v '+l.vs+", put: "' v '+l.team+", test: MATCH },
    { name: 'a formation that is not how they stand', file: 'lineups.js', find: "score: 'won 1–0', f: '3-4-2-1'", put: "score: 'won 1–0', f: '3-4-3'", test: MATCH },
    { name: 'clubs play in their second colour', find: '[K.club(l.club)[2],K.club(l.club)[3]]', put: '[K.club(l.club)[3],K.club(l.club)[2]]', test: MATCH },
    { name: 'gaps are drawn, not dealt out', file: KIT, find: 'return permCache[ck][((d % n) + n) % n];', put: 'return Math.floor(mulberry32(d)() * n);', test: DAILY },
    { name: 'there is room for one day only', find: "()=>SLUG+':day:'+K.day()", put: "()=>SLUG+':day:'", test: DAILY },
    { name: 'after a loss he is still missing', find: 'show=!hid||S.done', put: 'show=!hid||S.win', test: LOSS },
    { name: 'a loss counts as won in five', find: "dist:S.win?n:'X'", put: 'dist:n', test: LOSS },
    { name: 'a loss is shared as won in five', find: "(st.win?st.g.length:'X')+'/'+MAX", put: "st.g.length+'/'+MAX", test: LOSS },
    { name: 'a missed day keeps the streak', file: KIT, find: 'o.last === addDays(t, 1) ? o.streak : 0; }', put: 'true ? o.streak : 0; }', test: LOSS },
    { name: 'yesterday’s teamsheet stays', file: KIT, find: "document.addEventListener('visibilitychange', function () { if (!document.hidden) turnDay(); });", put: '', test: MORNING },
    { name: 'the morning takes a teamsheet that was begun', file: KIT, find: "(todayDone() || !store.get(cfg.slug + ':day:' + puzzleDay, null))", put: '(true)', test: MORNING },
  ],
});
