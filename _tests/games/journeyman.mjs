// Journeyman: whose career is this?
import { guessGame, name, mode, tabs, KIT } from './_football.mjs';
import { fourInARow, seen, EVE } from './_daily.mjs';
const shown = t => t.eval(() => [document.querySelectorAll('.stop:not(.hid)').length, document.querySelector('#left').textContent]), who = t => t.eval(() => __game.ans().name), wrong = async t => (await who(t) === 'Wayne Rooney' ? 'Thierry Henry' : 'Wayne Rooney'), skip = async (t, n) => { for (let i = 0; i < n; i++) await t.press('#skip'); };
// an Unlimited career with these clubs (`pick` is asked in the page), begun but without a guess: gives back who it is
const career = async (t, pick) => { const p = await t.eval(f => { const p = __game.POOL.find((0, eval)(f)); if (p) localStorage['journeyman:unlcur'] = JSON.stringify({ id: p.id, g: [], done: false, win: false }); return p && { name: p.name, nat: FBK.nation(p.nat), pos: FBK.POS[p.pos], clubs: p.spells.map(s => [FBK.club(s.c)[0], String(s.from), String(s.to ?? ''), !!s.loan]) }; }, String(pick)); t.need(p, 'no such career in the list'); await mode(t, 'unl'); t.same(await t.eval(() => [__game.ans().name, __game.S.g.length]), [p.name, 0], 'the career in Unlimited'); return p; };
const HINTS = 'when the clubs run out, a miss gives away his country, and the next one his position', GAPS = 'a club still to come is only a gap, and the ones you see have their years and say when it was a loan', HALF = 'a half-guessed Unlimited career waits for you, and the daily one is not touched by it',
  STREAK = 'Unlimited counts a streak of its own, which a loss ends', SHARE = 'the text to share has a square for every guess and does not give the name away';
const NAMES = 'a nickname or a surname alone is enough, and a name nobody has costs no guess', DAYS = 'every day has another career, and nobody comes twice before everyone has been', SENT = 'only a daily win counts for the leaderboards, with the guesses that were left', BARS = 'the stats have a bar for every number of guesses and one for losing, and offer Share once today is done';
export default guessGame('journeyman', {
  max: 6, answer: () => __game.ans().name, end: ['Correct', 'Out of guesses'],
  hint: async (t, n) => t.same(await shown(t), [1 + n, `${6 - n} guesses left`], `clubs shown and guesses left after ${n} wrong names`),
  rules: {
    'a second tab after midnight does not end the streak': tabs('journeyman', t => t.press('#skip'), async t => name(t, await t.eval(() => __game.ans().name))),
    'a win that comes after the next one joins the two up': tabs('journeyman', t => t.press('#skip'), async t => name(t, await t.eval(() => __game.ans().name)), true),
    'showing the next club costs a guess': async t => { for (let i = 1; i < 3; i++) { await t.press('#skip'); t.same(await shown(t), [1 + i, `${6 - i} guesses left`], `clubs shown and guesses left after asking ${i} times`); } },
    [HINTS]: async t => {
      const p = await career(t, p => p.spells.length === 4), tags = () => t.eval(() => [...document.querySelectorAll('#extra .tag')].map(e => e.textContent));
      await skip(t, 3); t.same([await shown(t), await tags()], [[4, '3 guesses left'], []], 'clubs, guesses left and what else you know with all four clubs shown'); await skip(t, 1); t.same(await tags(), [p.nat], 'what else you know a miss later'); await skip(t, 1); t.same(await tags(), [p.nat, p.pos], 'what else you know with one guess left');
      await name(t, p.name); t.same([await t.eval(() => [__game.S.done, __game.S.win]), await tags()], [[true, true], [p.nat, p.pos]], 'whether the last guess won, and what is there at the end');
    },
    [GAPS]: async t => {
      const p = await career(t, p => p.spells.length > 4 && p.spells.slice(1, 3).some(s => s.loan) && !p.spells[0].loan), stops = () => t.eval(() => [...document.querySelectorAll('.stop')].map(e => e.textContent));
      const right = async (n, when) => { const l = await stops(); t.same(l.length, p.clubs.length, 'places in the career ' + when); p.clubs.forEach(([club, from, to, loan], i) => { if (i < n) t.check(l[i].includes(club) && l[i].includes(from) && l[i].includes(to) && /loan$/.test(l[i]) === loan, `club ${i + 1} ${when} should be ${club}, ${from} to ${to || 'now'}${loan ? ', a loan' : ''}: ${l[i]}`); else t.check(!l[i].includes(club) && !l[i].includes(from), `club ${i + 1} is still to come ${when}, but says ${l[i]}`); }); };
      await right(1, 'at the start'); await skip(t, 2); await right(3, 'after two misses'); await name(t, p.name); await right(p.clubs.length, 'when it is over');
    },
    [HALF]: async t => {
      const now = () => t.eval(() => [__game.S.id, __game.S.g]), names = () => t.eval(() => [...document.querySelectorAll('#guesses li')].map(e => e.textContent)); await skip(t, 1); const daily = await now();
      await mode(t, 'unl'); const other = await wrong(t); await name(t, other); await skip(t, 1); const unl = await now(), said = await names(); t.same([unl[1].length, said.length, said[0].includes(other)], [2, 2, true], 'guesses in Unlimited, the ones on the screen, and whether the first is the name you typed');
      await mode(t, 'daily'); t.same(await now(), daily, 'the daily career after two guesses in Unlimited'); await mode(t, 'unl'); t.same(await now(), unl, 'the Unlimited career when you come back to it'); await t.load(true); t.same(await now(), daily, 'the daily career, the game opened again'); await mode(t, 'unl'); t.same([await now(), await names()], [unl, said], 'the Unlimited career and its guesses, the game opened again');
    },
    [STREAK]: async t => {
      const streak = async () => +/Streak (\d+)/.exec(await t.text('#meta'))[1], win = async () => { await name(t, await who(t)); t.need(await t.eval(() => __game.S.win), 'the right name did not win'); };
      await mode(t, 'unl'); t.same(await streak(), 0, 'the streak at first'); await win(); t.same(await streak(), 1, 'the streak after a win'); await t.press('#nextB'); await win(); t.same(await streak(), 2, 'the streak after two'); await t.load(true); await mode(t, 'unl'); t.same([await streak(), await t.eval(() => __game.S.g.length)], [2, 0], 'the streak, the game opened again, and the guesses in the next career');
      await skip(t, 6); t.same([await t.eval(() => [__game.S.done, __game.S.win]), await streak()], [[true, false], 0], 'the end without his name, and the streak'); await t.press('#nextB'); await win(); t.same(await streak(), 1, 'the streak after the next win'); t.same(await t.eval(() => localStorage['daily:journeyman'] || null), null, 'the record of the daily puzzle');
    },
    [SHARE]: async t => {
      const share = async () => { await t.eval(() => { window.__fbLastShare = null; }); await t.press('#shareB'); return t.eval(() => window.__fbLastShare); };
      const right = async (count, squares, when) => { const s = await share(), no = /#\d+/.exec(await t.text('#meta'))[0], a = await who(t); t.check(!!s && s.includes(no) && s.includes(count + '/6') && s.split('\n').includes(squares), `the text to share ${when} should have ${no}, ${count}/6 and ${squares}: ${s}`); t.check(![a, ...a.split(' ').slice(-1).filter(w => w.length > 3)].some(w => s.includes(w)), `the text to share ${when} gives ${a} away: ${s}`); t.same(await t.text('#res .sq'), squares, 'the squares on the page ' + when); return s; };
      await name(t, await wrong(t)); await skip(t, 1); await name(t, await who(t)); const s = await right(3, '🟥⬛🟩⬜⬜⬜', 'after a win'); await t.load(true); t.same(await share(), s, 'the text to share, the game opened again');
      await t.eval(() => { __fb.setToday('20261221'); __game.load(); }); await skip(t, 6); t.need(await t.eval(() => __game.S.done), 'six misses and it is not over'); t.check(await right('X', '⬛⬛⬛⬛⬛⬛', 'after a loss') !== s, 'the next day has the same text');
    },
    [NAMES]: async t => {
      const now = () => t.eval(() => [__game.S.g.length, __game.S.done, __game.S.win]);
      // somebody with a nickname that has nothing of his name in it
      const a = await career(t, p => p.aliases.some(n => /^[A-Z][a-z]{3,}$/.test(n) && !p.name.toLowerCase().includes(n.slice(0, 3).toLowerCase()))), nick = await t.eval(() => { const p = __game.ans(); return p.aliases.find(n => /^[A-Z][a-z]{3,}$/.test(n) && !p.name.toLowerCase().includes(n.slice(0, 3).toLowerCase())).toLowerCase(); });
      await name(t, 'qwxz vkqj'); t.same([await now(), await shown(t)], [[0, false, false], [1, '6 guesses left']], 'guesses, and what is shown, after a name nobody has'); t.check(await t.text('#pick .pmsg'), 'nothing says that nobody has this name');
      await t.page.fill('#pick input', ''); await name(t, nick); t.same(await now(), [1, true, true], `guesses, over and won, after “${nick}” for ${a.name}`); await mode(t, 'daily');
      // somebody whose surname is somebody else's first name, whom the box offers first
      const b = await career(t, p => { const w = p.key.split(' '), l = w.pop(); return w.length && FBK.PL.filter(q => q.key.split(' ').pop() === l).length === 1 && FBK.PL.some(q => q.key.startsWith(l + ' ')) && !p.aliases.some(n => FBK.norm(n) === l); }), last = await t.eval(() => __game.ans().key.split(' ').pop());
      await t.page.fill('#pick input', last); await t.run(50); t.check(await t.eval(() => document.querySelector('#pick .sugg li').firstChild.textContent !== __game.ans().name), `the box offers ${b.name} first, so this shows nothing`); await t.page.fill('#pick input', ''); await name(t, last); t.same(await now(), [1, true, true], `guesses, over and won, after “${last}” for ${b.name}`);
    },
    [DAYS]: async t => {
      const [n, got, least] = await t.eval(() => { const n = __game.POOL.length, got = []; let least = 99; for (let d = 0; d < n + 20; d++) { __fb.setToday(FBK.addDays('20261220', d)); __game.setMode('daily'); got.push(__game.ans().name); least = Math.min(least, document.querySelectorAll('.stop').length); } return [n, got, least]; });
      t.same(new Set(got.slice(0, n)).size, n, `different players in ${n} days`); t.same(got.slice(n), got.slice(0, 20), 'the players after that'); t.check(least >= 4, `a career has only ${least} stops`);
      await t.load(true); t.same(await who(t), got[0], 'the player of the day after opening the game again');
    },
    [SENT]: { spec: fourInARow('journeyman'), test: async t => {
      await t.eval(() => { window.__sent = []; const S = BackRoomStats; for (const k of ['add', 'max', 'min']) { const f = S[k]; S[k] = (...a) => { window.__sent.push(a.join(' ')); return f.apply(S, a); }; } }); const sent = () => t.eval(() => window.__sent.splice(0).sort());
      await name(t, await wrong(t)); await skip(t, 1); const left = parseInt(await t.text('#left')); t.same(await sent(), [], 'sent before it is over'); await name(t, await who(t)); t.same(await sent(), ['spare ' + left, 'streak 5', 'wins 1'], `sent after a win with ${left} guesses left`); await t.run(2000); await t.press('#fbSt .x');
      await mode(t, 'unl'); await name(t, await who(t)); t.need(await t.eval(() => __game.S.win), 'the right name did not win'); await mode(t, 'daily'); t.same(await sent(), [], 'sent after a win in Unlimited, and a look at the daily one');
      await t.eval(() => { __fb.setToday('20261221'); __game.load(); }); await skip(t, 6); t.need(await t.eval(() => __game.S.done && !__game.S.win), 'six misses and it is not lost'); t.same(await sent(), [], 'sent after a loss');
    } },
    [BARS]: { spec: { flags: { ...seen('journeyman'), 'daily:journeyman': JSON.stringify({ v: 1, days: { [EVE]: { done: true, win: true, score: 2, tries: 2, time: null, dist: '2' } }, played: 6, wins: 5, streak: 4, maxStreak: 4, last: EVE, dist: { 2: 3, 3: 2, X: 1 } }) } }, test: async t => {
      // the bars from top to bottom, with a * at the one of today, and whether there is a Share button
      const look = async () => { await t.press('#fbStats'); const o = [await t.eval(() => [...document.querySelectorAll('#fbD i')].map(e => e.textContent + (e.classList.contains('me') ? '*' : ''))), await t.seen('#fbShare2')]; return o; }, shut = () => t.press('#fbSt .x');
      t.same(await look(), [['0', '3', '2', '0', '0', '0', '1'], false], 'the bars and Share before today is done'); await shut(); await skip(t, 2); await name(t, await who(t)); await t.run(2000); await shut();
      t.same(await look(), [['0', '3', '3*', '0', '0', '0', '1'], true], 'the bars and Share after a win at the third guess'); await t.eval(() => { window.__fbLastShare = null; }); await t.press('#fbShare2'); const s = await t.eval(() => window.__fbLastShare); t.check(!!s && s.includes('3/6') && s.includes('⬛⬛🟩'), 'Share in the stats gives: ' + s); await shut();
      await t.eval(() => { __fb.setToday('20261221'); __game.load(); }); t.same(await look(), [['0', '3', '3', '0', '0', '0', '1'], false], 'the bars and Share the next day'); await shut(); await skip(t, 6); await t.run(2000); await shut(); t.same(await look(), [['0', '3', '3', '0', '0', '0', '2*'], true], 'the bars and Share after a loss');
    } },
  },
  breaks: [
    { name: 'a miss shows no club', find: 'Math.min(p.spells.length,1+misses())', put: '1', test: 'a wrong name helps, the right one wins' },
    { name: 'a seventh guess', find: 'S.g.length>=MAX', put: 'S.g.length>MAX', test: '6 wrong names lose, the same one twice does not count' },
    { name: 'the next club is free', find: "()=>guess(-1)", put: "()=>{document.querySelector('.stop.hid').classList.remove('hid')}", test: 'showing the next club costs a guess' },
    { name: 'nothing comes after the last club', find: 'if(S.done||over>=1)', put: 'if(S.done)', test: HINTS },
    { name: 'the position comes with the country', find: 'if(S.done||over>=2)', put: 'if(S.done||over>=1)', test: HINTS },
    { name: 'the clubs to come are named', find: "(on?esc(k[0]):'Club '+(i+1))", put: 'esc(k[0])', test: GAPS },
    { name: 'nothing says it was a loan', find: "(s.loan?'<em>loan</em>':'')", put: "''", test: GAPS },
    { name: 'Unlimited always begins a new career', find: 'S=sv&&!sv.done&&POOL.some(', put: 'S=sv&&sv.done&&POOL.some(', test: HALF },
    { name: 'the two careers are kept in one place', find: "K.store.set(mode==='daily'?dayKeyS():SLUG+':unlcur',S)", put: 'K.store.set(dayKeyS(),S)', test: HALF },
    { name: 'a loss does not end the Unlimited streak', file: KIT, find: 'else u.streak = 0; store.set(k, u);', put: 'store.set(k, u);', test: STREAK },
    { name: 'the Unlimited streak is not kept', file: KIT, find: 'else u.streak = 0; store.set(k, u);', put: 'else u.streak = 0;', test: STREAK },
    { name: 'asking for a club looks like a wrong name', find: "x===-1?'⬛':'🟥'", put: "'🟥'", test: SHARE },
    { name: 'a loss is shared as a win', find: "(st.win?st.g.length:'X')", put: 'st.g.length', test: SHARE },
    { name: 'capital letters have to be typed', file: KIT, find: "s = String(s == null ? '' : s).toLowerCase()", put: "s = String(s == null ? '' : s)", test: NAMES },
    { name: 'a surname alone takes the first name in the box', file: KIT, find: 'if (w.length > 1 && surnameCount[w[w.length - 1]] === 1) addExact(w[w.length - 1], p.id);', put: '', test: NAMES },
    { name: 'a name nobody has is taken for somebody', file: KIT, find: 'else if (q.length >= 3 && t.indexOf(q) >= 0) best = Math.max(best, 30);', put: 'else best = Math.max(best, 1);', test: NAMES },
    { name: 'the same seven players come every week', file: KIT, find: 'permCache[ck][((d % n) + n) % n]', put: 'permCache[ck][d % 7]', test: DAYS },
    { name: 'the career of the day comes at random', find: 'POOL[K.dailyIndex(POOL.length,SLUG)].id', put: 'POOL[Math.floor(Math.random()*POOL.length)].id', test: DAYS },
    { name: 'careers of one club are in it', find: 'p.spells.length>=4&&p.clubs.length>=3&&', put: '', test: DAYS },
    { name: 'the guesses that were used are sent', find: "B.max('spare',MAX-n+1)", put: "B.max('spare',n)", test: SENT },
    { name: 'a loss is sent as a win', file: KIT, find: "if (res.win) S.add('wins', 1);", put: "S.add('wins', 1);", test: SENT },
    { name: 'a loss looks like a win at the last guess', find: "dist:S.win?n:'X'", put: 'dist:n', test: BARS },
    { name: 'the stats offer Share before it is over', file: KIT, find: "$('fbShare2').hidden = !done || !cfg.shareText;", put: "$('fbShare2').hidden = false;", test: BARS },
    { name: 'a streak that ended is not written down', file: KIT, find: 'o.was = { n: o.streak, last: o.last };', put: '', test: 'a win that comes after the next one joins the two up' },
    { name: 'only the days that are kept count', file: KIT, find: 'if (d === was.last) all', put: 'if (false) all', test: 'a win that comes after the next one joins the two up' },
  ],
});
