// Warmer: Nearword's page, with a temperature for every guess
import { semGame, guess, word, outside } from './nearword.mjs';

const G = semGame('warmer', '__wm');
G.rules['the warmest word is on top, with its score and its temperature'] = async t => {
  const l = [await outside(t, 10500, 90000), await word(t, 5), await word(t, 60), await word(t, 700), await outside(t, 1100, 2900)]; for (const w of l) await guess(t, w);
  const [rank, sim] = await t.eval(l => [l.map(w => __wm.P.info(__wm.P.words.num.get(w)).rank), l.map(w => (100 * __wm.P.info(__wm.P.words.num.get(w)).sim).toFixed(2))], l);
  const near = i => String(1001 - rank[i]);   // how near, out of 1000: 999 is the nearest there is
  t.same(await t.eval(() => [...document.querySelectorAll('#list .g')].map(e => ['.n', '.nm', '.temp'].map(s => e.querySelector(s).textContent.replace(/\s+/g, ' ')))), [['2', l[1], '🔥 ' + near(1)], ['3', l[2], '♨️ ' + near(2)], ['4', l[3], '🌤️ ' + near(3)], ['5', l[4], '🌥️ Cool'], ['1', l[0], '🧊 Freezing']], 'the list from the top: number, word and temperature');
  const s = await t.eval(() => [...document.querySelectorAll('#list .sc')].map(e => +e.textContent)); t.same(s.slice(0, 3), [1, 2, 3].map(i => +sim[i]), 'the scores of the three nearest'); t.check(s.every((x, i) => !i || x <= s[i - 1]), 'the scores do not go down the list: ' + s);
};
G.breaks.push(
  { name: 'the coldest is on top', find: 'return b.info.sim - a.info.sim;', put: 'return a.info.sim - b.info.sim;', test: 'the warmest word is on top, with its score and its temperature' },
  { name: 'freezing is called cold', find: "[10000, 'cold'", put: "[99999, 'cold'", test: 'the warmest word is on top, with its score and its temperature' });
export default G;
