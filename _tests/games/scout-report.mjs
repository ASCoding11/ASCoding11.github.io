// Scout Report: a mystery player, compared on six things with every guess
import { guessGame, name, mode } from './_football.mjs';
import { fourInARow, untouched } from './_daily.mjs';
const who = t => t.eval(() => FBK.PL[__game.S.id].name);
// so many names that are not his and were not said yet
const others = (t, n) => t.eval(n => FBK.PL.filter(p => p.id !== __game.S.id && !__game.S.g.includes(p.id) && FBK.resolvePlayer(p.name) === p).slice(0, n).map(p => p.name), n);
// the rows on the screen, the newest first: the name and its six tiles as they would be shared
const rows = t => t.eval(() => [...document.querySelectorAll('.grow')].map(r => [r.querySelector('.nm').firstChild.textContent.replace(' ✓', ''), [...r.querySelectorAll('.t')].map(e => (e.classList.contains('g') ? '🟩' : e.classList.contains('y') ? '🟨' : '⬛')).join('')]));
const share = async (t, button) => { await t.eval(() => { navigator.clipboard.writeText = async s => { window.__copied = s; }; }); await t.press(button); return t.eval(() => { const s = window.__copied; window.__copied = null; return s; }); };
const SHARE = 'what you share are the colours of every guess, and nothing that gives him away', FREE = 'Unlimited has a streak of its own and keeps a player half found', CLOSE = 'two years or two numbers off are close, three are not, and so is a club he once played for', SECRET = 'nothing on the page tells who he is before the end';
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
  } },
  breaks: [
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
  ],
});
