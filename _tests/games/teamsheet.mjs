// Teamsheet: a famous line-up with one player missing
import { guessGame, name, mode, KIT } from './_football.mjs';
import { seen, EVE, untouched } from './_daily.mjs';
const who = t => t.eval(() => __game.cur().p.name), others = async t => { const a = await who(t); return ['Zinedine Zidane', 'Wayne Rooney', 'Luka Modrić', 'Didier Drogba', 'Roberto Carlos', 'Manuel Neuer'].filter(n => n !== a); };
const guessed = t => t.eval(() => __game.S.g.map(i => FBK.PL[i].name)), lit = t => t.eval(() => { const e = document.querySelector('.sugg li.on'); return e && e.firstChild.textContent; });
// types in the box and leaves the list open; presses a Share button and gives back what was copied
const type = async (t, s) => { await t.press('#pick input'); await t.run(400); await t.page.keyboard.type(s); await t.run(50); };
const share = async (t, button) => { await t.eval(() => { navigator.clipboard.writeText = async s => { window.__copied = s; }; }); await t.press(button); return t.eval(() => window.__copied); };
const HINTS = 'the hints are true, and the other ten stand where they played', FREE = 'Unlimited has a streak of its own and keeps a teamsheet half done', STATS = 'the stats show how it has gone, and sharing gives no name away', ARROWS = 'a name can be chosen from the list with the arrow keys or a click', EXACT = 'the name lit up in the list is the one Enter takes, whatever was typed';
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
  },
  known: [{ test: EXACT, has: 'the name guessed with a full name typed', bug: 'with a whole name typed (“Ronaldo”), Enter takes the player of that name and not the one chosen with the arrow keys: it costs a guess, or a life in Crossbar (every football puzzle with a name box)' }],
  breaks: [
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
    { name: 'Enter takes the first name', file: KIT, find: 'if (!ul.hidden && hi >= 0 && list[hi]) return choose(list[hi]);', put: 'if (list[0]) return choose(list[0]);', test: ARROWS },
    { name: 'a click on a name does nothing', file: KIT, find: "if (li) choose(list[+li.getAttribute('data-i')]);", put: '', test: ARROWS },
  ],
});
