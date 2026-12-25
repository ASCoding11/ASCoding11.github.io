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
    await t.run(3000); t.same([await t.text('#fbCdL'), await t.text('#fbCd'), await t.text('#fbS')], ['Next puzzle', 'Out now', '1'], 'the stats after a win past midnight');
    await t.press('#fbSt .x'); t.same(await t.eval(() => [__game.S.done, /Dec 21/.test(document.querySelector('#meta').textContent)]), [false, true], 'the new day’s puzzle after the stats');
    await name(t, await t.eval(() => __game.cur().p.name)); t.same(await t.eval(() => { const o = JSON.parse(localStorage['daily:deadline-day']); return [Object.keys(o.days), o.streak, o.wins]; }), [[TODAY, '20261221'], 2, 2], 'both days, the streak and the wins');
  } }, 'a puzzle left open overnight makes way for the new one, unless it was begun': { spec: { flags: seen('deadline-day'), date: '2026-12-20T23:59:50-05:00' }, test: async t => {
    const away = async () => { await t.eval(() => __clk.away(true)); await t.run(15000); await t.eval(() => __clk.away(false)); await t.run(300); }, date = () => t.eval(() => document.querySelector('#meta').textContent.match(/Dec \d+/)[0]);
    t.same(await date(), 'Dec 20', 'the day before midnight'); await away(); t.same(await date(), 'Dec 21', 'the day after a night away');
  } }, 'a puzzle begun before midnight is still there in the morning': { spec: { flags: seen('deadline-day'), date: '2026-12-20T23:59:50-05:00' }, test: async t => {
    const a = await t.eval(() => __game.cur().p.name); await name(t, a === 'Wayne Rooney' ? 'Thierry Henry' : 'Wayne Rooney'); await t.eval(() => __clk.away(true)); await t.run(15000); await t.eval(() => __clk.away(false)); await t.run(300);
    t.same(await t.eval(() => [__game.S.g.length, document.querySelector('#meta').textContent.match(/Dec \d+/)[0], localStorage['deadline-day:day:20261221'] || null]), [1, 'Dec 20', null], 'the guess made, the day, and what the new day holds');
  } } },
  breaks: [
    { name: 'a late win counts for the new day', file: '../football-data/kit.js', find: 'return puzzleDay || today();', put: 'return today();', test: NIGHT },
    { name: 'a miss opens no hint', find: 'S.done||miss>i', put: 'S.done', test: 'a wrong name helps, the right one wins' },
    { name: 'a seventh guess', find: 'S.g.length>=MAX', put: 'S.g.length>MAX', test: '6 wrong names lose, the same one twice does not count' },
  ],
});
