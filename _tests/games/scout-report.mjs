// Scout Report: a mystery player, compared on six things with every guess
import { guessGame, name } from './_football.mjs';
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
  } },
  breaks: [
    { name: 'a wrong guess is thrown away', find: "  S.g.push(id);\n  if(id===S.id)", put: '  if(id!==S.id)return;S.g.push(id);\n  if(id===S.id)', test: 'a wrong name helps, the right one wins' },
    { name: 'a ninth guess', find: 'S.g.length>=MAX', put: 'S.g.length>MAX', test: '8 wrong names lose, the same one twice does not count' },
    { name: 'the arrows point the wrong way', find: "(db>0?'↑':'↓')", put: "(db>0?'↓':'↑')", test: 'the colours and arrows of a guess are right' },
  ],
});
