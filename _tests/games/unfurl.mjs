// Unfurl: name the country from its flag, one more tile of it after every wrong guess
import { six, say, FAR } from './_six.mjs';
import { TODAY, EVE, fourInARow, untouched, mode } from './_daily.mjs';
const answer = t => t.eval(() => Geo.byId[__uf.st.answer].name), wrong = async t => { const a = await answer(t); return FAR.filter(n => n !== a); };
// what a player sees of the puzzle: the countries named, which tiles are lifted, and which flag is under them
const look = t => t.eval(() => [[...document.querySelectorAll('.g:not(.empty) .nm')].map(e => e.textContent), [...document.querySelectorAll('#tiles i')].flatMap((e, i) => (e.classList.contains('off') ? [i + 1] : [])), document.querySelector('#img').src.split('/').pop()]);
const theFlag = async (t, when) => t.same(await t.eval(() => [document.querySelector('#img').src.split('/').pop(), document.querySelector('#img').naturalWidth > 0]), [await t.eval(() => __uf.st.answer) + '.svg', true], `the flag ${when}, and whether it is drawn`);
// half a minute before midnight, by a player who won yesterday, four in a row. (Opening the page again puts its clock back to that moment)
const LATE = { ...fourInARow('unfurl'), date: '2026-12-20T23:59:30-05:00' };
const past = async t => { await t.needs(() => Geo.today() === '20261221', 40000, 'midnight never came'); await t.run(3000); };
// the right country typed before midnight, and Enter after it
const winLate = async t => { for (const c of await t.eval(n => Geo.norm(n), await answer(t))) await t.key(c); await past(t); await t.key('Enter'); await t.needs(() => __uf.st.done && __uf.st.win, 100, 'the right country was named, but it did not win'); };
const TILES = 'a lifted tile stays lifted, and the same ones are after opening the game again', NEXT = 'every unlimited flag is another one under its tiles, and a loss there leaves the half-done day alone', NIGHT = 'a flag named after midnight counts for its own day', KEEPS = 'midnight takes no guesses and no streak away';

export default six('unfurl', {
  after: async (t, wrong) => t.same(await t.eval(() => [document.querySelectorAll('#tiles .off').length, document.querySelector('#img').naturalWidth > 0]), [wrong + 1, true], 'tiles lifted, and the flag is there'),
  rules: {
    [TILES]: async t => {
      let was = (await look(t))[1]; t.same(was.length, 1, 'tiles lifted at the start');
      for (const n of (await wrong(t)).slice(0, 3)) { await say(t, n); const is = (await look(t))[1]; t.check(is.length === was.length + 1 && was.every(x => is.includes(x)), `after ${n} the tiles ${is} are lifted, before it ${was}`); was = is; }
      const all = await look(t); await t.load(true); t.same(await look(t), all, 'the countries, the lifted tiles and the flag after opening the game again');
    },
    [NEXT]: { spec: fourInARow('unfurl'), test: async t => {
      for (const n of (await wrong(t)).slice(0, 2)) await say(t, n); const day = await look(t); await theFlag(t, 'of the day');
      await untouched(t, 'unfurl', async () => {
        await mode(t, 'free'); const first = await look(t); t.same([first[0], first[1].length], [[], 1], 'countries named and tiles lifted on an unlimited flag'); await theFlag(t, 'of the first unlimited puzzle'); await say(t, await answer(t)); t.same((await look(t))[1].length, 6, 'tiles lifted after a win');
        await t.press('#endBox .ghost'); const next = await look(t); t.same([next[0], next[1].length, next[2] !== first[2]], [[], 1, true], 'countries named, tiles lifted and another flag on the next one'); await theFlag(t, 'of the next one');
        for (const n of (await wrong(t)).slice(0, 6)) await say(t, n); t.need(await t.eval(() => __uf.st.done && !__uf.st.win), 'six wrong countries did not lose');
      });
      await mode(t, 'daily'); t.same(await look(t), day, 'the puzzle of the day after two unlimited ones'); await t.load(true); t.same(await look(t), day, 'the puzzle of the day after opening the game again');
    } },
    [NIGHT]: { spec: LATE, test: async t => {
      const [w] = await wrong(t); await say(t, w); await winLate(t); const days = () => t.eval(() => { const o = JSON.parse(localStorage['daily:unfurl']); return [Object.keys(o.days).filter(d => o.days[d].win).sort(), o.played, o.wins, o.last]; }), want = [[EVE, TODAY], 7, 6, TODAY];
      t.same(await days(), want, 'the days won, played, wins and the last day'); await t.run(4000); await t.press('.modal .x'); await t.run(1500); t.same([await t.eval(() => [__uf.st.day, __uf.st.done, __uf.st.guesses.length]), await days()], [['20261221', false, 0], want], 'the new flag, and the record beside it');
    } },
    [KEEPS]: { spec: LATE, test: async t => {
      const [w] = await wrong(t); await say(t, w); await past(t); t.same((await look(t))[0], [w], 'the guesses left after midnight');
      await t.eval(() => localStorage.removeItem('unfurl:day')); await t.load(true); await winLate(t); t.same(await t.eval(() => JSON.parse(localStorage['daily:unfurl']).streak), 5, 'the streak after a win past midnight');
    } },
  },
  known: [
    { test: KEEPS, has: 'the guesses left after midnight', bug: 'at midnight a half-done flag of the day is swapped for the next one, and its guesses are gone (Outline and Hotspot too)' },
    { test: KEEPS, has: 'the streak after a win past midnight', bug: 'a daily flag named after midnight counts for its day, but the streak starts again at 1 (Outline and Hotspot too)' },
  ],
  breaks: [
    { name: 'a wrong guess lifts no tile', find: 'Math.min(6, 1 + info.wrong)', put: '1', test: 'a wrong country shows how far off it is, the right one wins' },
    { name: 'other tiles are lifted every time', find: "G.rng('unfurl-tiles-' + st.answer + st.day)", put: 'Math.random', test: TILES },
    { name: 'the next flag is the last one again', find: 'if (shownFor !== key) {', put: 'if (!shownFor) {', test: NEXT },
    { name: 'the tiles stay off after a win', find: 't.classList.toggle(\'off\', order.indexOf(i) < open)', put: "order.indexOf(i) < open && t.classList.add('off')", test: NEXT },
    { name: 'an unlimited flag is saved over the day', file: '../geo-data/six.js', find: "function save() { if (st.mode === 'daily')", put: 'function save() { if (true)', test: NEXT },
    { name: 'a flag counts for the day it is named on', file: '../geo-data/six.js', find: 'G.Daily.finish(SLUG, st.day,', put: 'G.Daily.finish(SLUG, G.today(),', test: NIGHT },
    { name: 'midnight takes away what you are typing', file: '../geo-data/six.js', find: '&& !box.input.value) start', put: ') start', test: NIGHT },
  ],
});
