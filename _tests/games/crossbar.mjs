// Crossbar: nine squares, a player for each who fits its row and its column, three lives
import { football, name, mode, overOnPhone, KIT, NIGHT, midnight, nightBreak } from './_football.mjs';
import { fourInARow, WON, LOST, counted, notCounted } from './_daily.mjs';
// who fits square k, worked out here and not by the game; `both` false: fits the row and surely not the column
const fits = (t, k, both = true) => t.eval(([k, both]) => {
  const has = (p, id) => { const [c, v] = id.split(':'); return { c: () => p.clubs.includes(v), n: () => p.nat === v, l: () => p.leagues.includes(v), wc: () => p.wc.length > 0, wy: () => p.wc.includes(+v), bdo: () => p.bdo.length > 0, d: () => Math.floor(p.born / 10) * 10 === +v, y: () => p.born === +v, p: () => p.pos === v }[c](); };
  const [rows, cols] = __game.G[__game.S.i], used = __game.S.c; return FBK.PL.filter(p => !used.includes(p.id) && has(p, rows[Math.floor(k / 3)]) && (both ? has(p, cols[k % 3]) : !p.partial && !has(p, cols[k % 3]))).map(p => p.name);
}, [k, both]);
const cell = k => `.cell[data-k="${k}"]`;
const fill = async (t, k) => { await t.press(cell(k)); const n = (await fits(t, k))[0]; await name(t, n); t.same(await t.text(cell(k) + ' .nm'), n, `square ${k + 1}`); return n; };
const miss = async (t, k, i) => { await t.press(cell(k)); await name(t, (await fits(t, k, false))[i]); };
const hearts = t => t.eval(() => [...document.querySelector('#lives').textContent].filter(c => c === '❤').length);

export default {
  ...football('crossbar'),
  play: async t => { await fill(t, 0); await miss(t, 1, 0); }, more: t => fill(t, 4),
  restart: async t => { await mode(t, 'unl'); for (let i = 0; i < 3; i++) await miss(t, 0, i); await t.needs(() => __game.S.done, 100, 'three wrong names did not end it'); await notCounted(t, 'crossbar'); await t.press('#nextB'); },
  fresh: () => __game.S.lives === 3 && __game.S.c.every(x => x === null) && document.querySelector('[data-m=unl]').classList.contains('on'),

  rules: {
    [NIGHT]: midnight('crossbar', t => fill(t, 0), async t => { for (const k of [1, 2, 3, 4, 5]) await fill(t, k); await t.press('#giveUp'); }),
    'six squares filled are a win': { spec: fourInARow('crossbar'), test: async t => {
      const first = await fill(t, 0); await t.press(cell(1)); await name(t, first); t.same([await t.text('#pick .pmsg'), await t.text('#score'), await hearts(t)], [`You already used ${first}.`, '1 / 9 filled', 3], 'the same player in a second square'); await t.page.fill('#pick input', '');
      for (const k of [1, 2, 3, 4, 5]) await fill(t, k); await t.press('#giveUp'); t.same(await t.text('#res .big'), '6 / 9', 'the score at the end');
      await counted(t, 'crossbar', { ...WON, score: 6, tries: 0, dist: { 6: 1 } }, () => __game.S.done && document.querySelectorAll('.cell.ok').length === 6);
    } },
    'a player who fits only the row costs a life, and the third ends it': { spec: fourInARow('crossbar'), test: async t => {
      await fill(t, 4); for (let i = 0; i < 3; i++) { t.same([await hearts(t), await t.eval(() => __game.S.done)], [3 - i, false], `lives after ${i} wrong names`); await miss(t, 0, i); }
      t.same(await t.text('#res .big'), '1 / 9', 'the score at the end'); await counted(t, 'crossbar', { ...LOST, score: 1, tries: 3, dist: { 1: 1 } }, () => __game.S.done && __game.S.lives === 0);
    } },
    'everything can be reached on a phone when it is over': overOnPhone(async t => { await fill(t, 0); await t.press('#giveUp'); }),
  },
  breaks: [
    nightBreak,
    { name: 'six squares are not enough', find: 'PASS=6', put: 'PASS=7', test: 'six squares filled are a win' },
    { name: 'one player fills two squares', file: KIT, find: 'if (opts.used && opts.used(it)) {', put: 'if (false) {', test: 'six squares filled are a win' },
    { name: 'only the row is looked at', find: '&&C.test(p,colsOf()[k%3])', put: '', test: 'a player who fits only the row costs a life, and the third ends it' },
    { name: 'lives never run out', find: 'filled()===9||S.lives<=0', put: 'filled()===9', test: 'a player who fits only the row costs a life, and the third ends it' },
    { name: 'the grid of the day is not kept', find: "K.store.set(mode==='daily'?dayKeyS():SLUG+':unlcur',S)", put: '' },
    { name: 'unlimited counts for the day', find: "if(mode==='daily'){K.finish", put: 'if(true){K.finish' },
  ],
};
