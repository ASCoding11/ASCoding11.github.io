// Journeyman: whose career is this?
import { guessGame, name, tabs } from './_football.mjs';
const shown = t => t.eval(() => [document.querySelectorAll('.stop:not(.hid)').length, document.querySelector('#left').textContent]);
export default guessGame('journeyman', {
  max: 6, answer: () => __game.ans().name, end: ['Correct', 'Out of guesses'],
  hint: async (t, n) => t.same(await shown(t), [1 + n, `${6 - n} guesses left`], `clubs shown and guesses left after ${n} wrong names`),
  rules: {
    'a second tab after midnight does not end the streak': tabs('journeyman', t => t.press('#skip'), async t => name(t, await t.eval(() => __game.ans().name))),
    'a win that comes after the next one joins the two up': tabs('journeyman', t => t.press('#skip'), async t => name(t, await t.eval(() => __game.ans().name)), true),
    'showing the next club costs a guess': async t => { for (let i = 1; i < 3; i++) { await t.press('#skip'); t.same(await shown(t), [1 + i, `${6 - i} guesses left`], `clubs shown and guesses left after asking ${i} times`); } },
  },
  known: ['a second tab after midnight does not end the streak', 'a win that comes after the next one joins the two up'].map(test => ({ test, has: 'the days in the record, the streak', bug: 'the same puzzle open in a second tab after midnight ends the streak, though yesterday’s puzzle is won in the first (all eight football puzzles)' })),
  breaks: [
    { name: 'a miss shows no club', find: 'Math.min(p.spells.length,1+misses())', put: '1', test: 'a wrong name helps, the right one wins' },
    { name: 'a seventh guess', find: 'S.g.length>=MAX', put: 'S.g.length>MAX', test: '6 wrong names lose, the same one twice does not count' },
    { name: 'the next club is free', find: "()=>guess(-1)", put: "()=>{document.querySelector('.stop.hid').classList.remove('hid')}", test: 'showing the next club costs a guess' },
  ],
});
