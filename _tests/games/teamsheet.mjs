// Teamsheet: a famous line-up with one player missing
import { guessGame } from './_football.mjs';
export default guessGame('teamsheet', {
  max: 5, answer: () => __game.cur().p.name, end: ['Teamsheet complete', 'The missing starter was'],
  hint: async (t, n) => t.same(await t.eval(() => [document.querySelectorAll('#hints .tag').length, [...document.querySelectorAll('.pl span')].filter(e => e.textContent === '???').length, document.querySelectorAll('.pl').length, document.querySelector('#left').textContent]), [n, 1, 11, `· ${5 - n} guesses left`], `hints, gaps, players and guesses left after ${n} wrong names`),
  breaks: [
    { name: 'a miss gives no hint', find: "if(S.done||miss>=1)", put: 'if(S.done)', test: 'a wrong name helps, the right one wins' },
    { name: 'a sixth guess', find: 'S.g.length>=MAX', put: 'S.g.length>MAX', test: '5 wrong names lose, the same one twice does not count' },
  ],
});
