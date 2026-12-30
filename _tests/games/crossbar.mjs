// Crossbar: nine squares, a player for each who fits its row and its column, three lives
import { football, name, mode, overOnPhone, KIT, NIGHT, midnight, nightBreak } from './_football.mjs';
import { seen, fourInARow, WON, LOST, counted, notCounted, untouched } from './_daily.mjs';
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
const write = async (t, n) => { await t.press('#pick input'); await t.run(400); await t.page.fill('#pick input', ''); await t.page.keyboard.type(n); await t.run(50); };      // types a name and leaves it there
const share = async (t, button) => { await t.eval(() => { navigator.clipboard.writeText = async s => { window.__copied = s; }; }); await t.press(button); return t.eval(() => window.__copied); };
const UNSURE = 'a player who may have been there, for all we know, costs no life', FULL = 'the ninth square ends it: a perfect grid', ANSWERS = 'when it is over every square tells who would have fitted', FREE = 'five squares are no win; Unlimited keeps its best run and a grid half done';
const TAP = 'a name goes into the square you tap, or else into the next empty one', WRITE = 'a name without its accents or a pick with the arrow keys will do, and a name nobody knows costs nothing', STATS = 'a day missed starts the streak again, and the stats and the leaderboards get what you did', DAILY = 'everyone has the same grid on the same day, and another one the next';
const LIST = 'every grid in the list can be filled with nine different players, and all it asks for has a name', FIRST = 'How to play opens on the first visit, and after that only when you ask for it', SHUT = 'the grid of the day is over for good, and what you share is that one, also with an unlimited grid open', MOUSE = 'a name can be picked with the mouse, and one already used is marked in the list and costs nothing', GREY = 'a name already used is greyed in the list, also at the top of it';
// a player who lost one of his six days, won the rest and has a day missing since
const gap = { flags: { ...seen('crossbar'), 'daily:crossbar': JSON.stringify({ v: 1, days: { 20261218: { done: true, win: true, score: 8, tries: 1, dist: '8' } }, played: 6, wins: 5, streak: 4, maxStreak: 4, last: '20261218', dist: { 4: 1, 6: 3, 8: 2 } }) } };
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
    [TAP]: async t => {
      const asked = () => t.eval(() => [...document.querySelectorAll('#where b')].map(b => b.textContent)), want = k => t.eval(k => { const [r, c] = __game.G[__game.S.i]; return [FBCAT.long(r[Math.floor(k / 3)]), FBCAT.long(c[k % 3])]; }, k), l = await nine(t), names = () => t.eval(() => __game.S.c.map(id => id === null ? '' : FBK.PL[id].name)), full = (...ks) => l.map((n, k) => ks.includes(k) ? n : '');
      t.same(await asked(), await want(0), 'the row and the column asked for at the start'); await t.press(cell(5)); t.same(await asked(), await want(5), 'the row and the column asked for after tapping square 6'); await name(t, l[5]); t.same([await names(), await asked()], [full(5), await want(0)], 'the squares after a name, and what is asked for next'); await name(t, l[0]); await name(t, l[1]); t.same(await names(), full(0, 1, 5), 'the squares after two more names without a tap');
      await miss(t, 7, 0); t.same(await asked(), await want(7), 'the row and the column asked for after a wrong name for square 8'); await name(t, l[7]); t.same(await names(), full(0, 1, 5, 7), 'the squares after the right one'); await put(t, 5, l[2]); t.same(await names(), full(0, 1, 2, 5, 7), 'the squares after a name with a full square tapped');
    },
    [WRITE]: async t => {
      // a square for somebody with an accent in the name and no other way to write it in the list
      const at = await t.eval(() => { const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), has = p => { const q = plain(p.name); return q !== p.name.toLowerCase() && /^[a-z ]+$/.test(q) && !p.aliases.some(a => plain(a) === q); }, l = FBK.PL.filter(has); for (const i of [__game.S.i, ...__game.G.keys()]) for (let k = 0; k < 9; k++) for (const p of l) { const [r, c] = __game.G[i]; if (FBCAT.test(p, r[Math.floor(k / 3)]) && FBCAT.test(p, c[k % 3])) return [i, k, plain(p.name), p.name]; } }); t.need(at, 'no grid has room for a name with an accent any more');
      const [i, k, q, who] = at, now = () => t.eval(() => [__game.S.c.filter(x => x !== null).length, __game.S.lives]); await t.eval(i => { __game.S.i = i; __game.select(0); }, i); await t.press(cell(k)); await name(t, 'Qqzx Nobody'); t.same(await now(), [0, 3], 'squares filled and lives after a name nobody has'); t.check(await t.text('#pick .pmsg'), 'nobody says that the name is not known'); await t.page.fill('#pick input', '');
      await name(t, q); t.same(await t.text(cell(k) + ' .nm'), who, `square ${k + 1} after typing “${q}”`);
      // the first letters of somebody who is not the first in the list for them, then down to the name and Enter
      for (let o = 0; o < 9; o++) if (o !== k) {
        await t.press(cell(o)); await t.run(400); for (const n of await fits(t, o)) {
          await t.page.fill('#pick input', ''); await t.page.keyboard.type(n.split(' ').pop().slice(0, 2)); await t.run(50); const j = await t.eval(n => [...document.querySelectorAll('#pick .sugg li')].findIndex(e => e.firstChild.textContent === n), n); if (j < 1) continue;
          for (let d = 0; d < j; d++) await t.key('ArrowDown'); await t.key('Enter'); await t.run(300); t.same([await t.text(cell(o) + ' .nm'), await now()], [n, [2, 3]], `square ${o + 1} after going ${j} down in the list, squares filled and lives`); return;
        }
      }
      t.need(false, 'nobody for these squares is further down in a list');
    },
    [STATS]: { spec: gap, test: async t => {
      const read = () => t.eval(() => [['fbP', 'fbW', 'fbS', 'fbM'].map(id => +document.getElementById(id).textContent), [...document.querySelectorAll('#fbD i')].map(e => +e.textContent), [...document.querySelectorAll('#fbD i')].flatMap((e, i) => e.className === 'me' ? [i] : [])]), P = 'played, won in a hundred, the streak and the best one; the days for 0 to 9 squares; today’s among them';
      await t.press('#fbStats'); t.same(await read(), [[6, 83, 0, 4], [0, 0, 0, 0, 1, 0, 3, 0, 2, 0], []], `before the game: ${P}`); const left = () => t.eval(() => { const [h, m, s] = document.querySelector('#fbCd').textContent.split(':').map(Number), d = new Date(); return Math.abs(h * 3600 + m * 60 + s - (86400 - d.getHours() * 3600 - d.getMinutes() * 60 - d.getSeconds())); }); await t.run(5000); t.check(await left() <= 1, `the next grid comes in ${await t.text('#fbCd')}, says the clock at 3 in the afternoon`); await t.press('#fbSt .x');
      await t.eval(() => { window.__sent = []; const S = BackRoomStats; for (const f of ['add', 'max']) { const was = S[f]; S[f] = (k, v) => { __sent.push([f, k, v]); return was(k, v); }; } }); const l = await nine(t); for (let k = 0; k < 8; k++) await put(t, k, l[k]); await t.press('#giveUp'); await t.needs(() => !document.querySelector('#fbSt').hidden, 4000, 'the stats do not open when the grid is over');
      const want = [[7, 86, 1, 4], [0, 0, 0, 0, 1, 0, 3, 0, 3, 0], [8]]; t.same(await read(), want, `after eight squares: ${P}`); t.same(await t.eval(() => __sent), [['add', 'wins', 1], ['max', 'streak', 1], ['max', 'cells', 8]], 'what the leaderboards get'); await t.load(true); await t.press('#fbStats'); t.same(await read(), want, `after opening the game again: ${P}`);
    } },
    [DAILY]: async t => {
      const grid = () => t.eval(() => JSON.stringify(__game.G[__game.S.i])), a = await grid(); await fill(t, 3);
      // somebody else, whose random numbers are not the same
      await t.page.addInitScript(() => { const was = Math.random; Math.random = () => (was() + 0.37) % 1; }); await t.eval(() => { localStorage.removeItem('crossbar:day:20261220'); }); await t.load(true); t.same([await grid(), await t.text('#score')], [a, '0 / 9 filled'], 'the grid of the day for somebody else, and the squares filled'); await fill(t, 3); await miss(t, 0, 0);
      const url = t.url, day = async d => { t.url = `${url}?day=202612${d}`; await t.load(); return [await grid(), await t.text('#score'), await hearts(t)]; }, b = await day(21); t.check(b[0] !== a, 'the next day has the same grid'); t.same(b.slice(1), ['0 / 9 filled', 3], 'squares filled and lives the next day, after a grid half done'); t.same(await t.eval(() => localStorage['daily:crossbar'] || null), null, 'a grid half done in the record'); t.same(await day(20), [a, '1 / 9 filled', 2], 'the grid of the day before, squares filled and lives');
      t.same(await t.eval(() => { const s = new Set(); for (let i = 0, d = FBK.today(); i < __game.G.length; i++, d = FBK.addDays(d, 1)) s.add(FBK.dailyIndex(__game.G.length, 'crossbar', d)); return s.size; }), await t.eval(() => __game.G.length), 'different grids in as many days as there are grids');
    },
    [LIST]: async t => {
      const bad = await t.eval(on => {
        const fit = (0, eval)('(' + on + ')'), S = __game.S, F = window.FOOTBALL, known = { c: F.CLUBS, n: F.NATIONS, l: F.LEAGUES }, few = [], stuck = [], unnamed = []; S.c = [];
        __game.G.forEach(([rows, cols], i) => {
          S.i = i; const l = []; for (let k = 0; k < 9; k++) l.push(fit([k, true])); if (l.some(a => a.length < 3)) few.push(i); const at = {};
          const give = (k, tried) => l[k].some(n => { if (tried.has(n)) return false; tried.add(n); if (at[n] != null && !give(at[n], tried)) return false; at[n] = k; return true; }); if (!l.every((_, k) => give(k, new Set()))) stuck.push(i);
          for (const id of [...rows, ...cols]) { const [c, v] = id.split(':'); if (known[c] && !known[c][v] || new Set([...rows, ...cols]).size < 6) unnamed.push(i + ' ' + id); }
        }); return { grids: __game.G.length > 50, few, stuck, unnamed, twice: __game.G.length - new Set(__game.G.map(g => JSON.stringify(g))).size };
      }, String(FITS)); t.same(bad, { grids: true, few: [], stuck: [], unnamed: [], twice: 0 }, 'more than fifty grids; those with fewer than three players for a square, those that can’t be filled, what has no name or is asked for twice, and grids there are two of');
    },
    [FIRST]: { spec: { flags: {} }, test: async t => {
      const open = () => t.seen('#fbHow .box'); t.same(await open(), true, 'open on the first visit'); await t.press('#fbHow .cta'); t.same(await open(), false, 'open after closing it'); const n = await fill(t, 0); await t.load(true); t.same([await open(), await t.text(cell(0) + ' .nm')], [false, n], 'open on the second visit, and the square that was filled');
      await t.press('#fbHelp'); t.same(await open(), true, 'open after asking for it'); await t.key('Escape'); t.same(await open(), false, 'open after Esc'); await t.press('#fbHelp'); await t.tapAt(6, 380); t.same(await open(), false, 'open after a click beside it'); await fill(t, 1);
    } },
    [SHUT]: async t => {
      const shut = async when => t.same([await t.text('#res .big'), await t.seen('#pick input'), await t.seen('#giveUp'), await t.eval(() => __game.S.lives)], ['3 / 9', false, false, 2], `${when}: squares filled, a box to name somebody, a button to finish, and lives`), close = () => t.press('#fbSt .x');
      await t.press('#fbStats'); t.same(await t.seen('#fbShare2'), false, 'something to share before the grid is over'); await close(); let l = await nine(t); for (const k of [0, 1, 2]) await put(t, k, l[k]); await miss(t, 3, 0); await t.press('#giveUp'); await t.run(2000); await close(); await shut('when it is over');
      await t.press('#unlB'); t.same([await t.text('#score'), await hearts(t)], ['0 / 9 filled', 3], 'the unlimited grid after it'); l = await nine(t); await put(t, 4, l[4]); await t.press('#fbStats'); const text = (await share(t, '#fbShare2')).split('\n'); t.same([text[0].match(/\d+/g), text.slice(1, 5)], [['50', '3', '9'], ['🟩🟩🟩', '⬛⬛⬛', '⬛⬛⬛', '❤️❤️🖤']], 'the number of the grid, the score, the squares and the lives in what is shared meanwhile'); await close();
      await t.press('#giveUp'); await t.press('#dailyB'); await shut('back from the unlimited one'); await t.load(true); await shut('after opening the game again'); await t.press(cell(5)); await shut('after a tap on an empty square');
    },
    [MOUSE]: async t => {
      const l = await nine(t), now = () => t.eval(() => [__game.S.c.map(id => id === null ? '' : FBK.PL[id].name).filter(Boolean), __game.S.lives]), at = n => t.eval(n => { const e = [...document.querySelectorAll('#pick .sugg li')], i = e.findIndex(x => x.firstChild.textContent === n); return i < 0 ? null : [i + 1, !!e[i].querySelector('small')]; }, n);
      await t.press(cell(0)); await write(t, l[0]); const a = await at(l[0]); t.need(a, `${l[0]} is not in the list after typing the name`); t.same(a[1], false, 'marked as used before it is'); await t.press(`#pick .sugg li:nth-child(${a[0]})`); await t.run(300); t.same([await now(), await t.page.inputValue('#pick input')], [[[l[0]], 3], ''], 'the squares and lives after a click on the name, and what is left in the box');
      await t.press(cell(1)); await write(t, l[0]); const b = await at(l[0]); t.need(b, `${l[0]} is not in the list any more`); t.same(b[1], true, 'marked as used'); await t.press(`#pick .sugg li:nth-child(${b[0]})`); await t.run(300); t.same(await now(), [[l[0]], 3], 'the squares and lives after a click on somebody already used'); t.check(await t.text('#pick .pmsg'), 'nobody says that the name was used already');
      await write(t, l[1]); await t.press('#pick form button'); await t.run(300); t.same(await now(), [[l[0], l[1]], 3], 'the squares and lives after a name and the button beside the box');
    },
    [GREY]: async t => {
      const n = await fill(t, 0); await t.press(cell(1)); await write(t, n); const o = await t.eval(n => { const e = document.querySelector('#pick .sugg li'); return e.firstChild.textContent === n ? [+getComputedStyle(e).opacity, getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)'] : null; }, n); t.need(o, `${n} is not at the top of the list`); t.check(o[0] < 0.9, `${n} is used already and not greyed at the top of the list (opacity ${o[0]})`); t.check(o[1], 'the name Enter would take is not marked as the one chosen');
    },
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
    { name: 'a tap chooses nothing', find: "sel=+b.getAttribute('data-k');render()", put: 'render()', test: TAP },
    { name: 'the column asked for is another one', find: "+'</b> and <b>'+esc(C.long(Cc[sel%3]))", put: "+'</b> and <b>'+esc(C.long(Cc[Math.floor(sel/3)]))", test: TAP },
    { name: 'a wrong name moves you on', find: 'S.lives--;K.toast(', put: 'S.lives--;sel=S.c.indexOf(null);K.toast(', test: TAP },
    { name: 'accents have to be typed', file: KIT, find: ".normalize('NFD')", put: '', test: WRITE },
    { name: 'the arrow keys choose nothing', file: KIT, find: 'hi = (hi + 1) % list.length;', put: 'hi = 0;', test: WRITE },
    { name: 'a name nobody has is somebody', file: KIT, find: 'if (list.length === 1) return choose(list[0]);', put: 'return choose(items[0]);', test: WRITE },
    { name: 'a day missed keeps the streak', file: KIT, find: 'o.last === addDays(t, 1) ? o.streak : 0; }', put: 'true ? o.streak : 0; }', test: STATS },
    { name: 'the stats light up another day', file: KIT, find: "(k === mine ? ' class=\"me\"' : '')", put: "(k === keys[0] ? ' class=\"me\"' : '')", test: STATS },
    { name: 'the leaderboards do not hear of the squares', find: "best:B=>{if(n>0)B.max('cells',n)}", put: 'best:null', test: STATS },
    { name: 'everyone has a grid of their own', file: KIT, find: "shuffle(a, mulberry32(hash('fb:' + salt)))", put: 'shuffle(a)', test: DAILY },
    { name: 'every day has the same grid', file: KIT, find: 'var d = dayNo(k) - 1;', put: 'var d = 0;', test: DAILY },
    { name: 'a grid nobody can fill', file: 'grids.js', find: '[["l:BRA","c:FCB","c:LIV"],["c:JUV","l:NED","l:MLS"]]', put: '[["n:BRA","c:FCB","c:LIV"],["n:FRA","l:NED","l:MLS"]]', test: LIST },
    { name: 'a grid asks for a club nobody knows', file: 'grids.js', find: '[["l:BRA","c:FCB","c:LIV"],["c:JUV","l:NED","l:MLS"]]', put: '[["l:BRA","c:FCB","c:LVP"],["c:JUV","l:NED","l:MLS"]]', test: LIST },
    { name: 'How to play opens every time', file: KIT, find: "store.set(c.slug + ':seen', true);", put: '', test: FIRST },
    { name: 'How to play never opens by itself', file: KIT, find: "store.set(c.slug + ':seen', true); openModal(how);", put: "store.set(c.slug + ':seen', true);", test: FIRST },
    { name: 'the grid that is open is the one shared', find: 'const st=K.store.get(dayKeyS(),null)||S;', put: 'const st=S;', test: SHUT },
    { name: 'a grid that is over begins again', find: 'S=sv&&sv.i===i?sv:newState(i)', put: 'S=sv&&!sv.done&&sv.i===i?sv:newState(i)', test: SHUT },
    { name: 'a click in the list does nothing', file: KIT, find: "if (li) choose(list[+li.getAttribute('data-i')]);", put: '', test: MOUSE },
    { name: 'a used name is only greyed further down', file: KIT, find: "(used ? 'used' : '')", put: "(used && i !== hi ? 'used' : '')", test: GREY },
    { name: 'the chosen name is not marked', file: KIT, find: "(i === hi ? 'on ' : '')", put: "''", test: GREY },
    { name: 'the list does not say who is used', file: KIT, find: 'var used = opts.used && opts.used(it);', put: 'var used = false;', test: MOUSE },
    { name: 'the grid of the day is not kept', find: "K.store.set(mode==='daily'?dayKeyS():SLUG+':unlcur',S)", put: '' },
    { name: 'unlimited counts for the day', find: "if(mode==='daily'){K.finish", put: 'if(true){K.finish' },
  ],
};
