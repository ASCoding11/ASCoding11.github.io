// Crosslet: a mini crossword against the clock
import { seen, fourInARow, WON, LOST, counted, notCounted, letters, mode, night, nightBreaks, ownBreaks } from './_daily.mjs';
const across = t => t.eval(() => __cl.Z.slots.filter(s => s.dir === 'a').map(s => s.cells.map(k => __cl.Z.cells[k].ans).join('')));
const solve = async t => { for (const w of await across(t)) await letters(t, w); };

export default {
  still: true, flags: seen('crosslet'),
  ready: () => window.__cl,
  playing: () => !__cl.st.done && document.querySelector('#paused').hidden, now: () => [__cl.st.L.join(), __cl.st.t],
  play: async t => { await letters(t, (await across(t))[0]); await t.run(1500); },
  pause: t => t.press('#pauseBtn'), paused: () => !document.querySelector('#paused').hidden, resume: t => t.press('#paused button'),
  more: async t => letters(t, (await across(t))[1]),
  restart: async t => { await mode(t, 'free'); await solve(t); await t.needs(() => __cl.st.done && __cl.st.win, 100, 'the full grid did not win'); await notCounted(t, 'crosslet'); await t.press('#endBox .ghost'); },
  fresh: () => __cl.st.mode === 'free' && !__cl.st.L.join('') && document.querySelector('#timer').textContent === '0:00',
  toSave: async t => { await mode(t, 'daily'); t.same(await t.eval(() => __cl.st.L.join('').length), (await across(t)).slice(0, 2).join('').length, 'letters in the daily grid after an unlimited one'); },
  saves: ['crosslet:day'], saved: () => [...document.querySelectorAll('#grid .l')].map(e => e.textContent || '.').join(''),

  rules: {
    ...night('crosslet', { at: () => [__cl.st.day, !!__cl.st.done], did: () => __cl.st.L.join(), part: async t => letters(t, (await across(t))[0]), win: async t => { for (const w of (await across(t)).slice(1)) await letters(t, w); } }),
    'a full, right grid wins, and its time counts': { spec: fourInARow('crosslet'), test: async t => {
      const w = (await across(t)).join(''), at = await t.eval(() => __clk.now); await letters(t, w[0]); await t.run(9000); await letters(t, w.slice(1, -1)); t.need(await t.eval(() => !__cl.st.done), 'it ended one letter early'); await letters(t, w.slice(-1));
      const secs = await t.eval(() => __cl.st.t), real = await t.eval(at => (__clk.now - at) / 1000, at); t.check(Math.abs(secs - real) < 1.5, `the clock says ${secs} s after ${real.toFixed(1)} s of play`);
      t.same(await t.text('#endBox h2'), `Solved in 0:${String(secs).padStart(2, '0')}!`, 'the words at the end'); await counted(t, 'crosslet', { ...WON, score: secs, tries: 0, dist: { 0: 1 } }, () => __cl.st.done && __cl.st.win);
      t.same(await t.eval(() => (JSON.parse(localStorage['crosslet:best'] || '{}')).t), secs, 'the best time saved');
    } },
    'one wrong letter does not win, and Check finds it': async t => {
      const w = (await across(t)).join(''), last = w.slice(-1); await letters(t, w.slice(0, -1) + (last === 'X' ? 'Y' : 'X')); t.need(await t.eval(() => !__cl.st.done), 'a grid with a wrong letter won'); t.check(/^Not quite/.test(await t.text('#toast.on')), 'it does not say that something is wrong');
      await t.press('#checkBtn'); await t.press('#checkBtn .menu button:nth-child(3)'); t.same(await t.eval(() => [...document.querySelectorAll('#grid .bad .l')].map(e => e.textContent)), [last === 'X' ? 'Y' : 'X'], 'the letters marked wrong');
      await letters(t, last); t.same([await t.eval(() => __cl.st.win), await t.text('#endBox p')], [true, 'A clean solve, with 1 check.'], 'after putting it right');
    },
    'Reveal finishes the grid but it is no win': { spec: fourInARow('crosslet'), test: async t => {
      await t.press('#revealBtn'); await t.press('#revealBtn .menu button:nth-child(3)'); t.same(await t.text('#endBox h2'), 'Grid complete', 'the words at the end');
      await counted(t, 'crosslet', { ...LOST, score: null, dist: { R: 1 } }, () => __cl.st.done && !__cl.st.win); t.check(await t.eval(() => !localStorage['crosslet:best']), 'a revealed grid set a best time');
    } },
    'Enter goes to the next clue, whatever was clicked before': async t => {
      const w = await across(t); await t.press('#helpBtn'); await t.press('.modal .x'); await letters(t, w[0][0]); await t.key('Enter'); t.check(!await t.seen('.modal'), 'after closing How to play, Enter opens it again');
      await t.load(true); await mode(t, 'free'); await letters(t, 'a'); await t.key('Enter'); t.same(await t.eval(() => __cl.st.L.join('')), 'A', 'after a click on Unlimited, a letter and Enter, the grid');
    },
    'on a phone on its side nothing is under the bar at the top or the Leaderboard row': { size: 'sideways', test: async t => {
      const [bar, switches, keys, row] = await t.eval(() => [document.querySelector('#top').getBoundingClientRect().bottom, document.querySelector('.mode').getBoundingClientRect().top, document.querySelector('.kb').getBoundingClientRect().bottom, Math.min(...[...document.querySelectorAll('button')].filter(b => /Leaderboard|Ranked/.test(b.textContent)).map(b => b.getBoundingClientRect().top))].map(Math.round));
      t.check(row > 0 && switches >= bar && keys <= row, `the bar ends at ${bar}, Daily / Unlimited starts at ${switches}, the keys end at ${keys}, the Leaderboard row starts at ${row}`);
    } },
    'on a phone the grid leaves the clue and the keys free': { size: 'phone', test: async t => {
      const [bar, grid, keys] = await t.eval(() => ['#clueBar', '#grid', '.kb'].map(s => { const b = document.querySelector(s).getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; })); t.check(grid[0] >= bar[1] && grid[1] <= keys[0], `the grid (${grid}) is over the clue (${bar}) or the keys (${keys})`);
    } },
    'everything can be reached on a phone when it is over': { size: 'phone', test: async t => { await solve(t); await t.run(4000); await t.press('.modal .x'); await t.fits('the end'); } },
  },
  breaks: [
    ...nightBreaks('../wordplay/kit.js'),
    ...ownBreaks('K.Daily.due(st.day, st.done, ', 'st.started', 'K.Daily.put(SLUG, '),
    { name: 'sideways the switch slips under the bar', find: 'justify-content:safe center;gap:5px', put: 'justify-content:center', size: 'sideways', test: 'on a phone on its side nothing is under the bar at the top or the Leaderboard row' },
    { name: 'the grid is not measured again', find: "new ResizeObserver(layout).observe($('gridBox'))", put: '0', size: 'phone', test: 'on a phone the grid leaves the clue and the keys free' },
    { name: 'a full grid is never looked at', find: 'if (correct()) win();', put: '', test: 'a full, right grid wins, and its time counts' },
    { name: 'the best time is not kept', find: "K.store.set(SLUG + ':best',", put: '(() => {})(', test: 'a full, right grid wins, and its time counts' },
    { name: 'any full grid wins', find: 'x.blk || st.L[k] === x.ans', put: 'x.blk || st.L[k]', test: 'one wrong letter does not win, and Check finds it' },
    { name: 'Check marks nothing', find: 'else { st.chk[k] = 2; wrong++; }', put: '', test: 'one wrong letter does not win, and Check finds it' },
    { name: 'a revealed grid is a win', find: 'if (n) st.revealed = true;', put: '', test: 'Reveal finishes the grid but it is no win' },
    { name: 'the clock runs on while paused', find: '!st.done && !paused && !modalOpen', put: '!st.done && !modalOpen' },
    { name: 'the grid in progress is not kept', find: 'K.Daily.put(SLUG, {', put: '(() => {})({' },
    { name: 'unlimited counts for the day', find: "if (st.mode === 'daily') {\n    const secs", put: "{ st.day = K.today(); const secs" },
  ],
};
