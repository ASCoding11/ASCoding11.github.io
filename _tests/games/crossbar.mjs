// Crossbar: nine squares, a player for each who fits its row and its column, three lives
import { football, name, mode, overOnPhone, KIT, NIGHT, midnight, nightBreak } from './_football.mjs';
import { fourInARow, WON, LOST, counted, notCounted, untouched } from './_daily.mjs';
// who fits square k, worked out here and not by the game; `both` false: fits the row and surely not the column
const FITS = ([k, both]) => {
  const has = (p, id) => { const [c, v] = id.split(':'); return { c: () => p.clubs.includes(v), n: () => p.nat === v, l: () => p.leagues.includes(v), wc: () => p.wc.length > 0, wy: () => p.wc.includes(+v), bdo: () => p.bdo.length > 0, d: () => Math.floor(p.born / 10) * 10 === +v, y: () => p.born === +v, p: () => p.pos === v }[c](); };
  const [rows, cols] = __game.G[__game.S.i], used = __game.S.c; return FBK.PL.filter(p => !used.includes(p.id) && has(p, rows[Math.floor(k / 3)]) && (both ? has(p, cols[k % 3]) : !p.partial && !has(p, cols[k % 3]))).map(p => p.name);
}, fits = (t, k, both = true) => t.eval(FITS, [k, both]);
const cell = k => `.cell[data-k="${k}"]`;
const fill = async (t, k) => { await t.press(cell(k)); const n = (await fits(t, k))[0]; await name(t, n); t.same(await t.text(cell(k) + ' .nm'), n, `square ${k + 1}`); return n; };
const miss = async (t, k, i) => { await t.press(cell(k)); await name(t, (await fits(t, k, false))[i]); };
// everyone who fits square k, and nine different players for the nine squares
const everyone = (t, k) => t.eval(([k, on]) => { const was = __game.S.c; __game.S.c = []; const l = (0, eval)('(' + on + ')')([k, true]); __game.S.c = was; return l; }, [k, String(FITS)]);
const nine = async t => {
  const l = []; for (let k = 0; k < 9; k++) l.push(await everyone(t, k)); const seen = {};   // (a square may have to give its player to another one and take the next)
  const give = (k, tried) => l[k].some(n => { if (tried.has(n)) return false; tried.add(n); if (seen[n] != null && !give(seen[n], tried)) return false; seen[n] = k; return true; });
  l.forEach((_, k) => give(k, new Set())); return l.map((_, k) => Object.keys(seen).find(n => seen[n] === k));
};
const put = async (t, k, n) => { await t.press(cell(k)); await name(t, n); };
const share = async (t, button) => { await t.eval(() => { navigator.clipboard.writeText = async s => { window.__copied = s; }; }); await t.press(button); return t.eval(() => window.__copied); };
const UNSURE = 'a player who may have been there, for all we know, costs no life', FULL = 'the ninth square ends it: a perfect grid', ANSWERS = 'when it is over every square tells who would have fitted', FREE = 'five squares are no win; Unlimited keeps its best run and a grid half done';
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
    [UNSURE]: async t => {
      // a grid with a square where such a player fits one side for sure and may fit the other, a club or a league; and one with the other side a thing we do know, and he does not fit
      const at = await t.eval(() => {
        const may = id => /^[cl]:/.test(id), has = (p, id) => (id[0] === 'c' ? p.clubs : p.leagues).includes(id.slice(2)), some = FBK.PL.filter(p => p.partial);
        for (const i of [__game.S.i, ...__game.G.keys()]) {
          const [rows, cols] = __game.G[i], r = {}; rows.forEach((a, y) => cols.forEach((b, x) => { if (!may(a)) return; for (const p of some) if (has(p, a)) { if (may(b) && !has(p, b)) r.may ||= [y * 3 + x, p.name]; if (/^n:/.test(b) && p.nat !== b.slice(2)) r.no ||= [y * 3 + x, p.name]; } })); if (r.may && r.no) return { i, ...r };
        }
      }); t.need(at, 'no grid has such a player any more');
      await t.eval(i => { __game.S.i = i; __game.select(0); }, at.i); await put(t, ...at.may); t.same([await hearts(t), await t.eval(() => __game.S.c.filter(x => x !== null).length)], [3, 0], `lives and squares filled after ${at.may[1]}, who may have been there`);
      await put(t, ...at.no); t.same([await hearts(t), await t.eval(() => __game.S.c.filter(x => x !== null).length)], [2, 0], `lives and squares filled after ${at.no[1]}, who is from another country`);
    },
    [FULL]: { spec: fourInARow('crossbar'), test: async t => {
      const l = await nine(t); await miss(t, 0, 0); for (let k = 0; k < 9; k++) { t.need(await t.eval(() => !__game.S.done), `it ended with ${k} squares filled`); await put(t, k, l[k]); } t.need(await t.eval(() => __game.S.done), 'nine squares filled did not end it'); t.same(await t.text('#res .big'), '9 / 9', 'the score at the end');
      const text = (await share(t, '#shareB')).split('\n'); t.same([text[0].match(/\d+/g), text.slice(1, 5)], [['50', '9', '9'], ['🟩🟩🟩', '🟩🟩🟩', '🟩🟩🟩', '❤️❤️🖤']], 'the number of the grid, the score, the squares and the lives in what is shared'); await counted(t, 'crossbar', { ...WON, score: 9, tries: 1, dist: { 9: 1 } }, () => __game.S.done && document.querySelectorAll('.cell.ok').length === 9);
    } },
    [ANSWERS]: async t => {
      const l = await nine(t); for (const k of [0, 4, 5]) await put(t, k, l[k]);
      await t.eval(() => { window.__yes = window.confirm; window.confirm = () => false; }); await t.press('#giveUp'); t.need(await t.eval(() => !__game.S.done), '“Finish now” did not wait for a yes'); await t.eval(() => { window.confirm = window.__yes; }); await t.press('#giveUp');
      t.same(await t.text('#res .sq'), '🟩⬛⬛ ⬛🟩🟩 ⬛⬛⬛', 'the squares at the end'); await t.run(2000); await t.press('#fbSt .x');
      for (const k of [1, 4, 8]) {
        await t.press(cell(k)); const all = await everyone(t, k), got = await t.eval(() => { const e = document.querySelector('.answers').cloneNode(true); e.querySelector('.lbl').remove(); return [e.textContent.split(', ').sort(), [...e.querySelectorAll('b')].map(b => b.textContent)]; });
        t.same(got[0], [...all].sort(), `everyone for square ${k + 1}`); t.same(got[1], k === 4 ? [l[4]] : [], `your own player among them, square ${k + 1}`); if (k === 4) t.same((await t.text(cell(k) + ' small')).match(/\d+/g), ['1', String(all.length)], 'how many could have gone into square 5');
      }
    },
    [FREE]: { spec: fourInARow('crossbar'), test: t => untouched(t, 'crossbar', async () => {
      const best = async () => +(await t.text('#meta span:last-child')).match(/\d+/)[0], kept = () => t.eval(() => { const u = JSON.parse(localStorage['crossbar:unl']); return [u.played, u.wins, u.streak]; }); await mode(t, 'unl'); let l = await nine(t); for (let k = 0; k < 6; k++) await put(t, k, l[k]); await t.press('#giveUp'); t.same([await best(), await kept()], [1, [1, 1, 1]], 'the best run, and what was played, won and the run after six squares');
      await t.press('#nextB'); l = await nine(t); await put(t, 7, l[7]); await miss(t, 0, 0); const half = await t.eval(() => __game.S); await mode(t, 'daily'); t.same([await t.text('#score'), await hearts(t)], ['0 / 9 filled', 3], 'the grid of the day meanwhile'); await t.load(true); await mode(t, 'unl'); t.same(await t.eval(() => __game.S), half, 'the grid half done, after the daily one and opening the game again');
      for (const k of [0, 3, 4, 8]) await put(t, k, l[k]); t.same(await t.text('#score'), '5 / 9 filled', 'the squares filled'); await t.press('#giveUp'); t.same([await best(), await kept()], [1, [2, 1, 0]], 'the best run, and what was played, won and the run after five squares');
    }) },
    'everything can be reached on a phone when it is over': overOnPhone(async t => { await fill(t, 0); await t.press('#giveUp'); }),
  },
  breaks: [
    nightBreak,
    { name: 'six squares are not enough', find: 'PASS=6', put: 'PASS=7', test: 'six squares filled are a win' },
    { name: 'one player fills two squares', file: KIT, find: 'if (opts.used && opts.used(it)) {', put: 'if (false) {', test: 'six squares filled are a win' },
    { name: 'only the row is looked at', find: '&&C.test(p,colsOf()[k%3])', put: '', test: 'a player who fits only the row costs a life, and the third ends it' },
    { name: 'lives never run out', find: 'filled()===9||S.lives<=0', put: 'filled()===9', test: 'a player who fits only the row costs a life, and the third ends it' },
    { name: 'a career with gaps costs a life', find: 'C.test(p,c)||C.unsure(p,c)', put: 'C.test(p,c)', test: UNSURE },
    { name: 'a career with gaps hides everything', file: '../football-data/cats.js', find: "return p.partial && (t === 'c' || t === 'l');", put: 'return p.partial;', test: UNSURE },
    { name: 'the last square does not end it', find: 'filled()===9||S.lives<=0', put: 'S.lives<=0', test: FULL },
    { name: 'the lives are shared the wrong way round', find: "'❤️'.repeat(st.lives)+'🖤'.repeat(LIVES-st.lives)", put: "'❤️'.repeat(LIVES-st.lives)+'🖤'.repeat(st.lives)", test: FULL },
    { name: 'the answers are those for the row', find: 'const valid=k=>K.PL.filter(p=>fits(p,k))', put: 'const valid=k=>K.PL.filter(p=>C.test(p,rowsOf()[Math.floor(k/3)]))', test: ANSWERS },
    { name: 'Finish now does not ask', find: "if(!confirm('Finish with '+filled()+' of 9 filled?'))return;", put: '', test: ANSWERS },
    { name: 'five squares are enough', find: 'PASS=6', put: 'PASS=5', test: FREE },
    { name: 'the best run is the last one', file: KIT, find: 'u.best = Math.max(u.best, u.streak); } else u.streak = 0;', put: '} else u.streak = 0; u.best = u.streak;', test: FREE },
    { name: 'an unlimited grid half done is thrown away', find: 'S=sv&&!sv.done&&G[sv.i]?sv:newState', put: 'S=newState', test: FREE },
    { name: 'the grid of the day is not kept', find: "K.store.set(mode==='daily'?dayKeyS():SLUG+':unlcur',S)", put: '' },
    { name: 'unlimited counts for the day', find: "if(mode==='daily'){K.finish", put: 'if(true){K.finish' },
  ],
};
