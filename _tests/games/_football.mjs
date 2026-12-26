// What the daily football puzzles share (football-data/kit.js): the box to name a player in, the two windows, the daily and the unlimited puzzle
import { seen, fourInARow, WON, LOST, counted, notCounted } from './_daily.mjs';
export const DAY = '20261220';
// types a name in the box; on a computer Enter, on a phone a tap on the name in the list
export const name = async (t, n, box = '#pick') => {
  await t.press(box + ' input'); await t.run(400); await t.page.keyboard.type(n); await t.run(50);
  if (t.touch) await t.press(`${box} .sugg li:nth-child(${1 + await t.eval(([b, n]) => [...document.querySelectorAll(b + ' .sugg li')].findIndex(e => e.firstChild.textContent === n), [box, n])})`); else await t.key('Enter');
  await t.run(300);
};
export const mode = (t, m) => t.press(`#modes [data-m=${m}]`);
export const football = slug => ({
  still: true, flags: seen(slug),
  ready: () => window.__game && window.FBK,
  playing: () => !__game.S.done, now: () => __game.S,
  pause: t => t.press('#fbHelp'), paused: () => !document.querySelector('#fbHow').hidden, resume: t => t.press('#fbHow .cta'),
  toSave: t => mode(t, 'daily'),
  saves: [slug + ':day:' + DAY], saved: () => __game.S,
});
export const overOnPhone = play => ({ size: 'phone', test: async t => { await play(t); await t.run(4000); await t.press('#fbSt .x'); await t.fits('the end'); } });
export const KIT = '../football-data/kit.js';
// ten seconds before midnight, by a player who won yesterday, four in a row; and the record: the days in it, the streak and the last day
const late = slug => ({ ...fourInARow(slug), date: '2026-12-20T23:59:50-05:00' }), days = (t, slug) => t.eval(k => { const o = JSON.parse(localStorage[k] || '{}'); return [Object.keys(o.days || {}).filter(d => o.days[d].done).sort().join(' '), o.streak, o.last]; }, 'daily:' + slug), date = async t => (await t.text('#meta')).match(/Dec \d+/)?.[0];
// a puzzle begun before midnight and won after it waits while you look at Unlimited, counts for its own day, the streak goes on, and the new day has its own
export const NIGHT = 'a puzzle finished after midnight counts for its own day';
export const midnight = (slug, start, win) => ({ spec: late(slug), test: async t => {
  await start(t); await t.run(15000); t.same(await date(t), 'Dec 20', 'the date over the puzzle that was begun'); await win(t); await t.needs(() => __game.S.done, 100, 'the puzzle was not finished'); const want = ['20261219 20261220', 5, '20261220'];
  t.same(await days(t, slug), want, 'the days in the record, the streak and the last day'); await t.run(4000); await t.press('#fbSt .x'); t.same([await date(t), await t.eval(() => __game.S.done)], ['Dec 21', false], 'the puzzle after the stats, and whether it is finished'); t.same(await days(t, slug), want, 'the record with the new puzzle open');
} });
export const nightBreak = { name: 'midnight takes the day away', file: KIT, find: 'return puzzleDay || today();', put: 'return today();', test: NIGHT };
// the same game in a second tab, which knows it is the 21st already. `first`: that tab finishes its own puzzle before this one is done
export const tabs = (slug, start, win, first) => ({ spec: late(slug), test: async t => {
  await start(t); await t.run(5000); await t.page.evaluate(() => new Promise(ok => { const f = window.__tab = document.createElement('iframe'); f.onload = ok; f.src = location.pathname + '?day=20261221'; document.body.append(f); }));
  t.same(await t.eval(() => __tab.contentWindow.FBK.today()), '20261221', 'the day in the other tab'); if (first) await t.eval(() => { __tab.contentWindow.FBK.finish({ win: true, score: 1, tries: 1, dist: 1 }); }); await win(t); await t.needs(() => __game.S.done, 100, 'the puzzle was not finished');
  t.same(await days(t, slug), first ? ['20261219 20261220 20261221', 6, '20261221'] : ['20261219 20261220', 5, '20261220'], 'the days in the record, the streak and the last day');   // (6: only the 19th is in this record, but the other tab wrote down that it was the fourth in a row)
} });

const FAMOUS = ['Zinedine Zidane', 'Gianluigi Buffon', 'Wayne Rooney', 'Luka Modrić', 'Didier Drogba', 'Andrés Iniesta', 'Kylian Mbappé', 'Thierry Henry', 'Roberto Carlos', 'Manuel Neuer'];
// The games where one player has to be named: `max` guesses, `answer` his name (in the page), `hint(t, misses)` what a miss gives away, `end` the words over a win and a loss
export function guessGame(slug, { max, answer, hint, end, rules, breaks, known }) {
  const who = t => t.eval(answer), wrong = async t => { const a = await who(t); return FAMOUS.filter(n => n !== a); }, lost = `${max} wrong names lose, the same one twice does not count`, win = 'a wrong name helps, the right one wins';
  return {
    ...football(slug),
    play: async t => { for (const n of (await wrong(t)).slice(0, 2)) await name(t, n); },
    more: async t => name(t, (await wrong(t))[2]),
    restart: async t => { await mode(t, 'unl'); await name(t, await who(t)); await t.needs(() => __game.S.done && __game.S.win, 100, 'the right name did not win'); await notCounted(t, slug); await t.press('#nextB'); },
    fresh: () => !__game.S.g.length && !document.querySelector('#askCard').hidden && document.querySelector('[data-m=unl]').classList.contains('on'),
    rules: {
      [win]: { spec: fourInARow(slug), test: async t => {
        const a = await who(t), w = await wrong(t); await hint(t, 0); await name(t, w[0]); await hint(t, 1); await name(t, w[1]); await hint(t, 2); await name(t, a);
        t.same([await t.text('#res .lbl'), await t.text('#res .answer')], [end[0], a], 'the words at the end'); await counted(t, slug, { ...WON, score: 3, tries: 3, dist: { 3: 1 } }, () => __game.S.win && !document.querySelector('#res').hidden);
      } },
      [lost]: { spec: fourInARow(slug), test: async t => {
        const a = await who(t), w = await wrong(t); await name(t, w[0]); await name(t, w[0]); t.same([await t.text('#pick .pmsg'), await t.eval(() => __game.S.g.length)], [`You already used ${w[0]}.`, 1], 'the same name again'); await t.page.fill('#pick input', '');
        for (const n of w.slice(1, max - 1)) await name(t, n); t.need(await t.eval(() => !__game.S.done), 'it ended with a guess left'); await name(t, w[max - 1]);
        t.same([await t.text('#res .lbl'), await t.text('#res .answer')], [end[1], a], 'the words at the end'); await counted(t, slug, { ...LOST, score: null, tries: max, dist: { X: 1 } }, () => __game.S.done && !__game.S.win);
      } },
      'everything can be reached on a phone when it is over': overOnPhone(async t => name(t, await who(t))),
      [NIGHT]: midnight(slug, async t => name(t, (await wrong(t))[0]), async t => name(t, await who(t))),
      ...rules,
    },
    known,
    breaks: [
      { name: 'the streak starts again every day', file: KIT, find: 'o.streak = res.win ? o.streak + 1 : 0;', put: 'o.streak = res.win ? 1 : 0;', test: win },
      { name: 'a loss keeps the streak', file: KIT, find: 'o.streak = res.win ? o.streak + 1 : 0;', put: 'o.streak += res.win ? 1 : 0;', test: lost },
      { name: 'the same name counts twice', file: KIT, find: 'if (opts.used && opts.used(it)) {', put: 'if (false) {', test: lost },
      nightBreak,
      { name: 'the guesses of the day are not kept', find: "K.store.set(mode==='daily'?dayKeyS():SLUG+':unlcur',S)", put: '' },
      { name: 'unlimited counts for the day', find: "if(mode==='daily'){const n=S.g.length;", put: 'if(true){const n=S.g.length;' },
      ...breaks,
    ],
  };
}
