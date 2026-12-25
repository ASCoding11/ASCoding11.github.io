// Deadline Day: who made this transfer?
import { guessGame, name } from './_football.mjs';
import { seen, TODAY } from './_daily.mjs';
const NIGHT = 'a puzzle finished after midnight counts for the day it was started';
export default guessGame('deadline-day', {
  max: 6, answer: () => __game.cur().p.name, end: ['Got him', 'Out of guesses'],
  hint: async (t, n) => t.same(await t.eval(() => [document.querySelectorAll('.hint.on').length, document.querySelector('#left').textContent]), [n, String(6 - n)], `hints open and guesses left after ${n} wrong names`),
  rules: { [NIGHT]: { spec: { flags: seen('deadline-day'), date: '2026-12-20T23:59:50-05:00' }, test: async t => {
    const a = await t.eval(() => __game.cur().p.name); await name(t, a === 'Wayne Rooney' ? 'Thierry Henry' : 'Wayne Rooney'); await t.run(15000); await name(t, a); t.need(await t.eval(() => __game.S.win), 'the right name did not win');
    t.same(await t.eval(() => Object.keys(JSON.parse(localStorage['daily:deadline-day']).days)), [TODAY], 'the day the win was written down for');
  } } },
  known: [{ test: NIGHT, has: 'the day the win was written down for', bug: 'a daily puzzle finished after midnight counts for the new day, whose own puzzle then does not count (all eight football puzzles)' }],
  breaks: [
    { name: 'a miss opens no hint', find: 'S.done||miss>i', put: 'S.done', test: 'a wrong name helps, the right one wins' },
    { name: 'a seventh guess', find: 'S.g.length>=MAX', put: 'S.g.length>MAX', test: '6 wrong names lose, the same one twice does not count' },
  ],
});
