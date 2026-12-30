// Scout Report: a mystery player, compared on six things with every guess
import { guessGame, name, mode, KIT } from './_football.mjs';
import { fourInARow, seen, untouched } from './_daily.mjs';
const who = t => t.eval(() => FBK.PL[__game.S.id].name);
// so many names that are not his and were not said yet
const others = (t, n) => t.eval(n => FBK.PL.filter(p => p.id !== __game.S.id && !__game.S.g.includes(p.id) && FBK.resolvePlayer(p.name) === p).slice(0, n).map(p => p.name), n);
// the rows on the screen, the newest first: the name and its six tiles as they would be shared
const rows = t => t.eval(() => [...document.querySelectorAll('.grow')].map(r => [r.querySelector('.nm').firstChild.textContent.replace(' ✓', ''), [...r.querySelectorAll('.t')].map(e => (e.classList.contains('g') ? '🟩' : e.classList.contains('y') ? '🟨' : '⬛')).join('')]));
const share = async (t, button) => { await t.eval(() => { navigator.clipboard.writeText = async s => { window.__copied = s; }; }); await t.press(button); return t.eval(() => { const s = window.__copied; window.__copied = null; return s; }); };
const SHARE = 'what you share are the colours of every guess, and nothing that gives him away', FREE = 'Unlimited has a streak of its own and keeps a player half found', CLOSE = 'two years or two numbers off are close, three are not, and so is a club he once played for', SECRET = 'nothing on the page tells who he is before the end';
const TILES = 'the tiles say what the player you guessed is, and the end what the one you looked for is', DAILY = 'every player comes round once before any comes again, and each day keeps its own guesses', TYPED = 'a name will do with or without accents, in capitals or as a nickname, and one nobody knows costs nothing', STATS = 'a missed day ends the streak but not the best one, and a loss counts and is shared as one';
const NAMED = 'whoever is the mystery player, his own name typed in full finds him', SENT = 'only a player of the day who is found counts for the leaderboards, with the guesses to spare', OVER = 'the player of the day is found for good, and what you share is him, also with an unlimited one half found', MORNING = 'left open overnight, the new player of the day is there, but nobody is taken out of Unlimited';
export default guessGame('scout-report', {
  max: 8, answer: () => FBK.PL[__game.S.id].name, end: ['Scouted!', 'The mystery player was'],
  hint: async (t, n) => t.same([await t.text('#left'), await t.eval(() => document.querySelectorAll('.grow').length)], [`${8 - n} guesses left`, n], `guesses left and rows after ${n} wrong names`),
  rules: { 'the colours and arrows of a guess are right': async t => {
    for (const n of ['Zinedine Zidane', 'Wayne Rooney', 'Kylian Mbappé', 'Gianluigi Buffon']) {
      await name(t, n); const [got, want] = await t.eval(n => {
        const g = FBK.PL.find(p => p.name === n), m = FBK.PL[__game.S.id], near = d => (d === 0 ? 'green' : Math.abs(d) <= 2 ? 'yellow ' + (d > 0 ? '↑' : '↓') : d > 0 ? '↑' : '↓'), part = c => FOOTBALL.NATIONS[c][1];
        const row = [...document.querySelector('.grow').querySelectorAll('.t')].map(e => ((e.classList.contains('g') ? 'green ' : e.classList.contains('y') ? 'yellow ' : '') + ((e.textContent.match(/[↑↓]/) || [''])[0])).trim());
        return [row, [g.nat === m.nat ? 'green' : part(g.nat) === part(m.nat) ? 'yellow' : '', FOOTBALL.CLUBS[g.main][1] === FOOTBALL.CLUBS[m.main][1] ? 'green' : '', g.main === m.main ? 'green' : m.clubs.includes(g.main) ? 'yellow' : '', g.pos === m.pos ? 'green' : '', near(m.born - g.born), near(m.no - g.no)]];
      }, n); t.same(got, want, `${n} against ${await t.eval(() => FBK.PL[__game.S.id].name)}: nation, league, club, position, born, shirt`);
    }
  },
  [SHARE]: { spec: fourInARow('scout-report'), test: async t => {
    const said = [...await others(t, 2), await who(t)]; for (const n of said.slice(0, 2)) await name(t, n); await t.press('#fbStats'); t.check(!await t.seen('#fbShare2'), 'there is something to share before he is found'); await t.press('#fbSt .x'); await name(t, said[2]);
    const text = await share(t, '#shareB'), l = text.split('\n'), seen = (await rows(t)).reverse(); t.same(seen.map(r => r[0]), said, 'the names on the page, the first one first'); t.same(l.slice(1, 4), seen.map(r => r[1]), 'the colours shared, against the ones on the page'); t.same(l[3], '🟩'.repeat(6), 'the colours of the right name');
    t.same(l[0].match(/\d+/g), ['50', '3', '8'], 'the number of the puzzle, the guesses and how many there are'); t.same(said.filter(n => text.includes(n)), [], 'names that are given away'); await t.run(4000); t.same(await share(t, '#fbShare2'), text, 'what the stats window shares'); await t.load(true); t.same(await share(t, '#shareB'), text, 'what is shared after opening the game again');
  } },
  [FREE]: { spec: fourInARow('scout-report'), test: t => untouched(t, 'scout-report', async () => {
    const streak = async () => +(await t.text('#meta span:last-child')).match(/\d+/)[0]; await mode(t, 'unl'); t.same(await streak(), 0, 'the streak before the first'); for (let i = 1; i < 3; i++) { await name(t, await who(t)); t.same(await streak(), i, `the streak after ${i} found`); await t.press('#nextB'); }
    for (const n of await others(t, 2)) await name(t, n); const half = await t.eval(() => __game.S), page = await rows(t); await mode(t, 'daily'); t.same([await t.text('#left'), (await rows(t)).length], ['8 guesses left', 0], 'guesses left and rows of the daily player');
    await t.load(true); await mode(t, 'unl'); t.same([await t.eval(() => __game.S), await rows(t)], [half, page], 'the player half found, after the daily one and opening the game again');
    for (const n of await others(t, 6)) await name(t, n); t.need(await t.eval(() => __game.S.done && !__game.S.win), 'the eighth wrong name did not end it'); t.same(await streak(), 0, 'the streak after a loss');
  }) },
  [CLOSE]: async t => {
    const tile = n => t.eval(n => { const e = document.querySelector('.grow').querySelectorAll('.t')[n]; return (e.classList.contains('g') ? 'green' : e.classList.contains('y') ? 'yellow' : '') + (e.textContent.match(/[↑↓–]/) || [''])[0]; }, n);
    for (const [key, col, what] of [['born', 4, 'year'], ['no', 5, 'number']]) {
      // a player to find who has somebody two and three above and below him; and the one case that is left: a club that is only his main one for the other, or a number nobody knows
      const m = await t.eval(key => {
        const all = FBK.PL.filter(p => p[key] && FBK.resolvePlayer(p.name) === p);
        for (const m of __game.POOL) { const l = [2, -2, 3, -3].map(d => all.find(p => p[key] === m[key] + d)).concat(FBK.PL.find(p => (key === 'born' ? p.main !== m.main && m.clubs.includes(p.main) : !p.no) && FBK.resolvePlayer(p.name) === p)); if (l.every(Boolean) && new Set(l).size === 5) return { id: m.id, names: l.map(p => p.name) }; }
      }, key); t.need(m, `no player has somebody two and three ${what}s off any more`); await mode(t, 'daily'); await t.eval(id => { localStorage['scout-report:unlcur'] = JSON.stringify({ id, g: [], done: false, win: false }); }, m.id); await mode(t, 'unl'); t.same(await t.eval(() => __game.S.id), m.id, 'the player to find');
      for (const [i, want] of ['yellow↓', 'yellow↑', '↓', '↑'].entries()) { await name(t, m.names[i]); t.same(await tile(col), want, `the ${what} of a guess ${[2, -2, 3, -3][i]} off`); }
      await name(t, m.names[4]); if (key === 'born') t.same(await tile(2), 'yellow', 'the club of a guess where he once played too'); else t.same(await tile(5), '–', 'the shirt of a guess whose number nobody knows');
    }
  },
  [SECRET]: async t => {
    const a = await who(t), told = () => t.eval(a => [document.body.innerHTML.replace(/<script[\s\S]*?<\/script>/g, '').includes(a), document.querySelector('#shirtQ').textContent], a), said = await others(t, 3); for (const n of said) { t.same(await told(), [false, '?'], 'whether his name is on the page, and the number on the shirt'); await name(t, n); }
    t.same((await rows(t)).map(r => r[0]), [...said].reverse(), 'the names guessed, the newest first'); const page = await rows(t); await t.load(true); t.same([await rows(t), await t.text('#left'), await told()], [page, '5 guesses left', [false, '?']], 'the rows, the guesses left and what is given away after opening the game again');
    await name(t, a); t.same(await told(), [true, await t.eval(() => String(FBK.PL[__game.S.id].no))], 'his name and number at the end');
  },
  [TILES]: async t => {
    await mode(t, 'unl'); const a = await who(t), l = ['George Weah', 'Petr Čech', 'Cafu', 'Thierry Henry'].filter(n => n !== a).slice(0, 3); for (const n of l) await name(t, n);
    // (each tile is looked for under its own heading, so the two rows can't slip apart)
    const seen = await t.eval(() => { const at = [/nation/i, /league/i, /club/i, /pos/i, /born/i, /shirt/i].map(r => [...document.querySelectorAll('.heads span')].findIndex(e => r.test(e.textContent))); return [...document.querySelectorAll('.grow')].reverse().map(r => at.map(i => (r.querySelectorAll('.t')[i] || r).textContent.replace(/[↑↓]/, ''))); });
    const facts = await t.eval(l => l.map(n => { const p = FBK.PL.find(p => p.name === n), F = FOOTBALL; return [F.NATIONS[p.nat][0], F.LEAGUES[F.CLUBS[p.main][1]], F.CLUBS[p.main][0], p.pos, String(p.born), String(p.no)]; }), l); l.forEach((n, i) => t.same(seen[i], facts[i], `nation, league, club, position, year and number of ${n} while looking for ${a}`));
    await name(t, a); const [end, want] = await t.eval(() => { const m = FBK.PL[__game.S.id], F = FOOTBALL; return [document.querySelector('#res').textContent, [m.name, F.NATIONS[m.nat][0], F.CLUBS[m.main][0], String(m.no)]]; }); t.same(want.filter(w => !end.includes(w)), [], `what the end leaves out of the player who was found (it says “${end.slice(0, 90)}”)`);
  },
  [DAILY]: async t => {
    const url = t.url, day = async d => { t.url = `${url}?day=202612${d}`; await t.load(); return t.eval(() => [__game.S.id, document.querySelectorAll('.grow').length, +document.querySelector('#meta').textContent.match(/#(\d+)/)[1]]); }, [a, , no] = await day(20); for (const n of await others(t, 2)) await name(t, n);
    const b = await day(21); t.check(b[0] !== a, 'the next day has the same player'); t.same(b.slice(1), [0, no + 1], 'rows and number of the puzzle the next day, after one half done'); await name(t, (await others(t, 1))[0]); t.same(await day(20), [a, 2, no], 'the player, the rows and the number of the day before'); t.same(await day(21), [b[0], 1, no + 1], 'the same of the day after, opened again');
    // the days from here until everybody has been: the list is theirs, and the two days above have to be in it
    const [all, first] = await t.eval(() => { const n = __game.POOL.length, l = Array.from({ length: n }, (_, i) => __game.POOL[FBK.dailyIndex(n, 'scout-report', FBK.addDays('20261220', i))].id); return [n - new Set(l).size, l.slice(0, 2)]; }); t.same(first, [a, b[0]], 'the players of these two days in the list'); t.same(all, 0, 'players who have to wait while others come twice');
  },
  [TYPED]: async t => {
    const a = await who(t), l = [['KYLIAN MBAPPE', 'Kylian Mbappé'], ['zinédine zidane', 'Zinedine Zidane'], ['ngolo kante', "N'Golo Kanté"], ['titi', 'Thierry Henry'], ['SCHMEICHEL', 'Peter Schmeichel']].filter(x => x[1] !== a).slice(0, 4), said = [];
    for (const [typed, n] of l) { await name(t, typed); said.push(n); t.same(await t.eval(() => __game.S.g.map(i => FBK.PL[i].name)), said, `the guesses after typing “${typed}”`); }
    await name(t, 'zzqx wvut'); t.same([await t.text('#left'), (await rows(t)).length], [`${8 - said.length} guesses left`, said.length], 'guesses left and rows after a name nobody knows'); t.check(await t.text('#pick .pmsg'), 'nothing says that nobody knows this name'); await t.page.fill('#pick input', ''); await name(t, a); t.check(await t.eval(() => __game.S.win), 'the right name after one nobody knows does not win');
  },
  [STATS]: { spec: { flags: { 'scout-report:seen': '1', 'daily:scout-report': JSON.stringify({ v: 1, days: { 20261218: { done: true, win: true, score: 2, tries: 2 } }, played: 6, wins: 5, streak: 4, maxStreak: 4, last: '20261218', dist: { 2: 4, 3: 1, X: 1 } }) } }, test: async t => {
    const shown = () => t.eval(() => { const b = [...document.querySelectorAll('#fbD i')]; return [['#fbP', '#fbW', '#fbS', '#fbM'].map(s => +document.querySelector(s).textContent), b.map(e => +e.textContent), b.findIndex(e => e.classList.contains('me'))]; }), WHAT = 'played, won in a hundred, streak, best streak; how often in 1 to 8 guesses and not at all; and today’s bar: ', opens = () => t.needs(() => !document.querySelector('#fbSt').hidden, 4000, 'the stats did not open by themselves');
    await t.press('#fbStats'); t.same(await shown(), [[6, 83, 0, 4], [0, 4, 1, 0, 0, 0, 0, 0, 1], -1], WHAT + 'after a day missed'); await t.press('#fbSt .x'); await name(t, (await others(t, 1))[0]); await name(t, await who(t)); await opens(); t.same(await shown(), [[7, 86, 1, 4], [0, 5, 1, 0, 0, 0, 0, 0, 1], 1], WHAT + 'after finding him in two');
    t.url += '?day=20261221'; await t.load(); const a = await who(t), l = await others(t, 8); for (const n of l) await name(t, n); await opens(); t.same(await shown(), [[8, 75, 0, 4], [0, 5, 1, 0, 0, 0, 0, 0, 2], 8], WHAT + 'after a loss the day after');
    const text = await share(t, '#fbShare2'), s = text.split('\n'); t.check(/ X\/8$/.test(s[0]), `the first line of a loss that is shared is “${s[0]}”`); t.same(s.slice(1, 9), (await rows(t)).reverse().map(r => r[1]), 'the colours shared, against the ones on the page'); t.same([a, ...l].filter(n => text.includes(n)), [], 'names that are given away');
  } },
  [NAMED]: async t => {
    const [n, lost] = await t.eval(() => {      // everybody who can come, one after the other: his name in the box, and Guess
      const lost = [], box = document.querySelector('#pick input'), form = document.querySelector('#pick form'); __game.setMode('unl');
      for (const p of __game.POOL) { localStorage['scout-report:unlcur'] = JSON.stringify({ id: p.id, g: [], done: false, win: false }); __game.load(); const who = FBK.PL[__game.S.id].name; box.value = who; box.dispatchEvent(new Event('input')); form.requestSubmit(); if (who !== p.name || !__game.S.win) lost.push(`${p.name}: ${__game.S.g.map(i => FBK.PL[i].name).join() || 'nobody'}`); box.value = ''; }
      return [__game.POOL.length, lost];
    }); t.check(n > 200, `there are only ${n} players to find`); t.same(lost.slice(0, 5), [], 'players whose own name finds somebody else or nobody');
    // and the longest of them all, on the keyboard
    const long = await t.eval(() => { const p = [...__game.POOL].sort((a, b) => b.name.length - a.name.length)[0]; localStorage['scout-report:unlcur'] = JSON.stringify({ id: p.id, g: [], done: false, win: false }); __game.load(); return p.name; }); await t.press('#pick input'); await t.page.keyboard.type(long); await t.run(50); t.same(await t.eval(() => document.querySelector('#pick input').value), long, 'the longest name, as it stands in the box'); await t.key('Enter'); await t.run(300); t.same(await t.text('#res .answer'), long, 'the player found with it');
  },
  [SENT]: { spec: fourInARow('scout-report'), test: async t => {
    await t.eval(() => { window.__sent = []; const S = BackRoomStats; for (const k of ['add', 'max', 'min']) { const f = S[k]; S[k] = (...a) => { window.__sent.push(a.join(' ')); return f.apply(S, a); }; } }); const sent = () => t.eval(() => window.__sent.splice(0).sort());
    await mode(t, 'unl'); await name(t, await who(t)); t.need(await t.eval(() => __game.S.win), 'the right name did not win'); await t.press('#dailyB'); t.same(await sent(), [], 'sent after a player found in Unlimited'); for (const n of await others(t, 3)) await name(t, n); const left = parseInt(await t.text('#left')); t.same(await sent(), [], 'sent before he is found'); await name(t, await who(t)); t.same(await sent(), ['spare ' + left, 'streak 5', 'wins 1'], `sent after finding him with ${left} guesses left`);
    await t.eval(() => { __fb.setToday('20261221'); __game.load(); }); for (const n of await others(t, 8)) await name(t, n); t.need(await t.eval(() => __game.S.done && !__game.S.win), 'the eighth wrong name did not end it'); t.same(await sent(), [], 'sent after a day he was not found');
  } },
  [OVER]: { spec: fourInARow('scout-report'), test: async t => {
    const a = await who(t), said = await others(t, 1), closed = async when => t.same([await t.text('#left'), await t.text('#res .answer'), await t.seen('#pick input'), (await rows(t)).map(r => r[0])], [end, a, false, [a, ...said]], `the words on top, his name, whether there is a box to guess in, and the rows ${when}`);
    await name(t, said[0]); await name(t, a); const end = await t.text('#left'), text = await share(t, '#shareB'); t.check(/\b2\b/.test(end), `after two guesses it says “${end}”`); await closed('at the end'); await t.run(4000); await t.press('#fbSt .x');
    // on to Unlimited from the end, and a few guesses there
    await t.press('#unlB'); t.same([(await rows(t)).length, await t.seen('#pick input')], [0, true], 'rows, and whether there is a box to guess in, in Unlimited'); for (const n of await others(t, 4)) await name(t, n); await t.press('#fbStats'); t.same(await share(t, '#fbShare2'), text, 'what the stats share with an unlimited player half found'); await t.press('#fbSt .x'); await name(t, await who(t)); t.need(await t.eval(() => __game.S.win), 'the right name did not win in Unlimited'); t.check(!await t.seen('#shareB'), 'a player found in Unlimited can be shared');
    await t.press('#dailyB'); await closed('when you come back'); await t.load(true); await closed('after opening the game again'); await mode(t, 'unl'); t.same(await t.eval(() => [__game.S.g.length, __game.S.done]), [0, false], 'guesses in Unlimited after opening the game again, and whether it is over: the last one was found');
  } },
  [MORNING]: { spec: { flags: seen('scout-report'), date: '2026-12-20T23:59:50-05:00' }, test: async t => {
    const night = async () => { await t.eval(() => { __clk.away(true); }); await t.run(15000); await t.eval(() => { __clk.away(false); }); await t.run(300); }, now = async () => [(await t.text('#meta')).match(/Dec \d+/)?.[0], await t.eval(() => [__game.S.id, __game.S.g, __game.S.done])], [d, [a]] = await now(); t.same(d, 'Dec 20', 'the day at the start');
    // nobody guessed yet: the next one. Found: the next one too. (Opening the page again puts its clock back to the evening before)
    await night(); const [e, [b, ...none]] = await now(); t.same([e, none], ['Dec 21', [[], false]], 'the day, the guesses and whether it is over, after a night away without a guess'); t.check(b !== a, 'the player is still the one of the day before');
    await t.load(true); await name(t, await who(t)); await t.run(3000); await t.press('#fbSt .x'); await night(); t.same(await now(), ['Dec 21', [b, [], false]], 'the day, the player, the guesses and whether it is over, a night after he was found');
    await t.load(true); await mode(t, 'unl'); for (const n of await others(t, 2)) await name(t, n); const half = await now(); await night(); t.same(await now(), half, 'the unlimited player half found, after a night away'); await mode(t, 'daily'); t.same(await now(), ['Dec 21', [b, [], false]], 'the day, the player, the guesses and whether it is over, back at the daily one');
  } } },
  breaks: [
    { name: 'only first names are known', file: KIT, find: 'var n = norm(p.name); p.key = n;', put: "var n = norm(p.name).split(' ')[0]; p.key = n;", test: NAMED },
    { name: 'a long name does not fit in the box', file: KIT, find: 'maxlength="40"', put: 'maxlength="12"', test: NAMED },
    { name: 'the guesses that were used are sent', find: "B.max('spare',MAX-n+1)", put: "B.max('spare',n)", test: SENT },
    { name: 'a loss is sent as a win', file: KIT, find: "if (res.win) S.add('wins', 1);", put: "S.add('wins', 1);", test: SENT },
    { name: 'the player of the day can be guessed again', find: 'S=sv&&sv.id===id?sv:newState(id)', put: 'S=sv&&sv.id===id&&!sv.done?sv:newState(id)', test: OVER },
    { name: 'what is shared is the player on the screen', find: "const st=K.store.get(dayKeyS(),null)||S;", put: 'const st=S;', test: OVER },
    { name: 'the last player of Unlimited comes back', find: 'S=sv&&!sv.done&&POOL.some(', put: 'S=sv&&POOL.some(', test: OVER },
    { name: 'the new day waits until the page is opened again', find: "newDay:()=>{if(mode==='daily')setMode('daily')}", put: 'newDay:()=>{}', test: MORNING },
    { name: 'the morning ends an unlimited player', find: "newDay:()=>{if(mode==='daily')setMode('daily')}", put: "newDay:()=>setMode('daily')", test: MORNING },
    { name: 'a wrong guess is thrown away', find: "  S.g.push(id);\n  if(id===S.id)", put: '  if(id!==S.id)return;S.g.push(id);\n  if(id===S.id)', test: 'a wrong name helps, the right one wins' },
    { name: 'a ninth guess', find: 'S.g.length>=MAX', put: 'S.g.length>MAX', test: '8 wrong names lose, the same one twice does not count' },
    { name: 'the arrows point the wrong way', find: "(db>0?'↑':'↓')", put: "(db>0?'↓':'↑')", test: 'the colours and arrows of a guess are right' },
    { name: 'the guesses are shared backwards', find: "const grid=st=>st.g.map(", put: "const grid=st=>st.g.slice().reverse().map(", test: SHARE },
    { name: 'the names are shared as well', find: "+'/'+MAX+'\\n'+grid(st)", put: "+'/'+MAX+'\\n'+st.g.map(id=>K.PL[id].name)+grid(st)", test: SHARE },
    { name: 'a player half found in unlimited is thrown away', find: 'S=sv&&!sv.done&&POOL.some(p=>p.id===sv.id)?sv:newState', put: 'S=newState', test: FREE },
    { name: 'a loss in unlimited keeps the streak', find: 'else K.unlimited(S.win)', put: 'else K.unlimited(true)', test: FREE },
    { name: 'three years off are close', find: "Math.abs(db)<=2", put: 'Math.abs(db)<=3', test: CLOSE },
    { name: 'two numbers off are not close', find: "Math.abs(dn)<=2", put: 'Math.abs(dn)<2', test: CLOSE },
    { name: 'a club he once played for is no help', find: "m.clubs.indexOf(g.main)>=0", put: 'false', test: CLOSE },
    { name: 'the shirt tells his number at once', find: "S.done?m.no:'?'", put: 'm.no', test: SECRET },
    { name: 'the newest guess is at the bottom', find: 'S.g.slice().reverse().map((id,i)', put: 'S.g.slice().map((id,i)', test: SECRET },
    { name: 'the tiles give his year away', find: "'<big>'+g.born+'</big>'", put: "'<big>'+m.born+'</big>'", test: TILES },
    { name: 'the club is one he only once played for', find: "const k=K.club(g.main);", put: "const k=K.club(g.clubs[0]===g.main?g.clubs[1]:g.clubs[0]);", test: TILES },
    { name: 'the end tells about the first guess', find: "const m=K.PL[S.id];\n  $('res')", put: "const m=K.PL[S.g[0]];\n  $('res')", test: TILES },
    { name: 'players are drawn, not dealt out', file: KIT, find: 'return permCache[ck][((d % n) + n) % n];', put: 'return Math.floor(mulberry32(d)() * n);', test: DAILY },
    { name: 'there is room for one day only', find: "()=>SLUG+':day:'+K.day()", put: "()=>SLUG+':day:'", test: DAILY },
    { name: 'an accent too many and he is not found', file: KIT, find: ".normalize('NFD')", put: '', test: TYPED },
    { name: 'a name nobody knows is taken for somebody', file: KIT, find: 'if (list.length === 1) return choose(list[0]);', put: 'return choose(list[0] || items[0]);', test: TYPED },
    { name: 'a missed day keeps the streak', file: KIT, find: 'o.last === addDays(t, 1) ? o.streak : 0; }', put: 'true ? o.streak : 0; }', test: STATS },
    { name: 'the best streak goes with the streak', file: KIT, find: 'o.maxStreak = Math.max(o.maxStreak, o.streak);', put: 'o.maxStreak = o.streak;', test: STATS },
    { name: 'a loss is shared as found in eight', find: "(st.win?st.g.length:'X')+'/'+MAX", put: "st.g.length+'/'+MAX", test: STATS },
  ],
});
