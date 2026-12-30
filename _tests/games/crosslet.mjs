// Crosslet: a mini crossword against the clock
import { seen, fourInARow, WON, LOST, counted, notCounted, letters, mode, night, nightBreaks, ownBreaks } from './_daily.mjs';
const across = t => t.eval(() => __cl.Z.slots.filter(s => s.dir === 'a').map(s => s.cells.map(k => __cl.Z.cells[k].ans).join('')));
const solve = async t => { for (const w of await across(t)) await letters(t, w); };
// where you are: the square, and the clue over the grid
const at = t => t.eval(() => [+document.querySelector('#grid .sel').dataset.k, document.querySelector('#clueTxt b').textContent]), press = async (t, l) => { for (const k of l) await (/\+/.test(k) ? t.page.keyboard.press(k) : t.key(k)); return at(t); };
const cell = (t, k) => t.press(`#grid [data-k="${k}"]`), marks = (t, c) => t.eval(c => [...document.querySelectorAll('#grid .' + c)].map(e => +e.dataset.k), c), menu = async (t, b, n) => { await t.press(b); await t.press(`${b} .menu button:nth-child(${n})`); };
const share = async t => { await t.eval(() => { navigator.clipboard.writeText = async s => { window.__copied = s; }; }); await t.press('#endBox .cta'); return t.eval(() => window.__copied); };
const secs = s => { const [, m, n] = /(\d+):(\d\d)/.exec(s) || []; return m * 60 + +n; };
const MOVE = 'the keys move you as How to play says, and full squares are skipped', HELP = 'Check of a word keeps its right letters fast, and one square revealed costs the clean solve and shows in what you share', BEST = 'the best time only ever goes down, and is on the screen and on the leaderboard', CLOCK = 'the clock starts with your first letter, stands still behind a window and in another tab, and goes on when you open the game again';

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
    [MOVE]: async t => {
      const [A, D] = await t.eval(() => [__cl.Z.A, __cl.Z.D].map(l => l.map(s => [s.num + s.dir.toUpperCase(), s.cells]))), a = A[0][1], down = k => D.find(d => d[1].includes(k)), d = down(a[0]), x = d[1].indexOf(a[0]);
      t.same(await at(t), [a[0], A[0][0]], 'where you begin'); t.same(await press(t, ['ArrowDown']), [a[0], d[0]], 'after the first arrow down, which only turns you'); t.same(await press(t, ['ArrowDown']), [d[1][x + 1], d[0]], 'after the second'); t.same(await press(t, ['ArrowUp']), [a[0], d[0]], 'after an arrow up'); t.same(await press(t, ['ArrowRight']), [a[0], A[0][0]], 'after an arrow to the right, which only turns you'); t.same(await press(t, ['ArrowRight']), [a[1], A[0][0]], 'after another'); t.same(await press(t, ['ArrowLeft']), [a[0], A[0][0]], 'after an arrow to the left');
      t.same(await press(t, [' ']), [a[0], d[0]], 'after Space'); await cell(t, a[0]); t.same(await at(t), [a[0], A[0][0]], 'after a click on the square you are in'); await cell(t, a[1]); t.same(await at(t), [a[1], A[0][0]], 'after a click on the next square'); t.same(await press(t, ['Tab']), [A[1][1][0], A[1][0]], 'after Tab'); t.same(await press(t, ['Shift+Tab']), [a[0], A[0][0]], 'after Shift and Tab');
      const L = () => t.eval(() => __cl.st.L.map((l, k) => l && k + l).filter(Boolean)); await cell(t, a[1]); await letters(t, 'q'); await cell(t, a[0]); t.same(await press(t, ['w']), [a[2], A[0][0]], 'after a letter in front of a square that is full'); t.same([await press(t, ['Backspace']), await L()], [[a[1], A[0][0]], [a[0] + 'W']], 'after Backspace in an empty square, and the letters left'); await letters(t, 'q'); await cell(t, a[0]); t.same([await press(t, ['Backspace']), await L()], [[a[0], A[0][0]], [a[1] + 'Q']], 'after Backspace in a full square, and the letters left');
      const w = await across(t); await cell(t, a[1]); await t.key('Backspace'); await cell(t, a[0]); await letters(t, w[0]); t.same(await at(t), [A[1][1][0], A[1][0]], 'after the last letter of the first word'); await letters(t, w[1]); await cell(t, a[0]); t.same(await press(t, ['Tab']), [A[2][1][0], A[2][0]], 'after Tab from the first clue with the first two filled in');
    },
    [HELP]: { spec: fourInARow('crosslet'), test: async t => {
      const [A, ans, n] = await t.eval(() => [__cl.Z.A.map(s => s.cells), __cl.Z.cells.map(c => c.blk ? '' : c.ans), __cl.Z.n]), other = c => c === 'X' ? 'Y' : 'X', [one, two] = A, at = k => t.eval(k => __cl.st.L[k], k); for (const k of one) await letters(t, k === one[1] ? other(ans[k]) : ans[k]); await letters(t, other(ans[two[0]]));
      await cell(t, one[0]); if ((await t.text('#clueTxt b')).endsWith('D')) await t.key(' '); await menu(t, '#checkBtn', 2); t.same([await marks(t, 'bad'), await marks(t, 'ok')], [[one[1]], one.filter(k => k !== one[1])], 'the squares marked wrong and right after a check of the first word');
      await cell(t, one[2]); await letters(t, other(ans[one[2]])); await cell(t, one[2]); await t.key('Backspace'); t.same(await at(one[2]), ans[one[2]], 'a letter that was found right, after another was typed over it and after Backspace'); await cell(t, one[1]); await letters(t, ans[one[1]]); t.same([await at(one[1]), await marks(t, 'bad')], [ans[one[1]], []], 'the wrong one after typing over it, and what is still marked wrong');
      const k = two[1]; await cell(t, k); await menu(t, '#revealBtn', 1); t.same([await marks(t, 'rev'), await at(k), await t.eval(() => __cl.st.L.filter(Boolean).length)], [[k], ans[k], one.length + 2], 'the square revealed, its letter, and how many squares are full'); for (const q of A.slice(1).flat()) if (q !== k) { await cell(t, q); await letters(t, ans[q]); }
      const shape = Array.from({ length: n }, (_, r) => ans.slice(r * n, r * n + n).map((c, i) => !c ? '⬛' : r * n + i === k ? '🟥' : '🟩').join('')), end = async when => { const s = await share(t), l = s.split('\n'); t.same(l.slice(1, 1 + n), shape, `the grid in the text to share ${when}`); t.check(/#50\b/.test(l[0]) && l[0].includes(await t.text('#timer')), `the first line to share ${when} should have the number and the time: ${l[0]}`); return s; };
      const s = await end('at the end'); await counted(t, 'crosslet', { ...LOST, score: null, tries: 1, dist: { R: 1 } }, () => __cl.st.done && !__cl.st.win); t.same(await end('after opening the game again'), s, 'the whole text, compared with before');
    } },
    [BEST]: { spec: fourInARow('crosslet'), test: async t => {
      await t.eval(() => { window.__sent = []; const was = BackRoomStats.min; BackRoomStats.min = (k, v) => { __sent.push(v); return was(k, v); }; }); const shown = [], said = [], best = () => t.eval(() => /\d+:\d\d/.exec(document.querySelector('.modal .foot').textContent)?.[0] || null); await t.press('#statsBtn'); t.same(await best(), null, 'the best time before the first'); await t.press('.modal .x');
      for (const [i, wait] of [20000, 40000, 8000].entries()) {
        if (i) { await mode(t, 'free'); await t.eval(d => __kit.setToday(d), 20261220 + i + ''); await mode(t, 'daily'); } t.same(await t.eval(() => [__cl.st.done, __cl.st.t]), [false, 0], `whether the puzzle of day ${i + 1} is done already, and its time`); const w = (await across(t)).join(''); await letters(t, w[0]); await t.run(wait); await letters(t, w.slice(1));
        shown.push(secs(await t.text('#endBox h2'))); said.push(await t.text('#endBox p')); await t.run(3000); t.same(secs(await best() || ''), Math.min(...shown), `the best time in the statistics after ${shown.join(', ')} seconds`); await t.press('.modal .x');
      }
      t.check(shown[0] < shown[1] && shown[2] < shown[0], `the three times should differ: ${shown}`); t.same(await t.eval(() => __sent), shown, 'the times the leaderboard is told'); t.check(said[2] !== said[1] && said[2].startsWith(said[1]), `a new best is not told, or the worse time is called one: ${said.join(' | ')}`); await t.load(true); await t.press('#statsBtn'); t.same(secs(await best() || ''), shown[2], 'the best time after opening the game again');
      t.same(await t.eval(() => { const o = JSON.parse(localStorage['daily:crosslet']); return [o.streak, ...['20261220', '20261221', '20261222'].map(d => o.days[d].time)]; }), [7, ...shown], 'the streak and the times of the three days in the record');
    } },
    [CLOCK]: async t => {
      const time = async () => secs(await t.text('#timer')), about = async (want, when) => { const s = await time(); t.check(Math.abs(s - want) <= 1, `${when} the clock says ${s} seconds, not about ${want}`); }, w = (await across(t))[0];
      await t.run(9000); t.same(await time(), 0, 'the clock after nine seconds without a letter'); await letters(t, w[0]); await t.run(10000); await about(10, 'ten seconds after the first letter'); await t.press('#helpBtn'); await t.run(20000); await t.press('.modal .x'); await about(10, 'after twenty seconds of How to play'); await t.press('#statsBtn'); await t.run(20000); await t.press('.modal .x'); await about(10, 'after twenty seconds of statistics');
      await t.eval(() => __clk.away(true)); await t.run(30000); await t.eval(() => __clk.away(false)); await t.run(300); await about(10.5, 'after half a minute in another tab'); await t.run(7000); await about(17.5, 'after seven seconds more of play'); await t.load(true); t.same(await t.eval(() => __cl.st.L.join('')), w[0], 'the letters after opening the game again'); await about(18, 'after opening the game again'); await t.run(6000); await about(24, 'six seconds later');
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
    { name: 'an arrow moves you at once', find: 'if (st.dir !== want && Z.cells[st.cur][want] >= 0) { st.dir = want; render(); return; }', put: '', test: MOVE },
    { name: 'full squares are not skipped', find: 'gap = after.find(j => !st.L[j]);', put: 'gap = after[0];', test: MOVE },
    { name: 'Backspace only steps back', find: "if (!locked(j)) { st.L[j] = ''; st.chk[j] = 0; }", put: '', test: MOVE },
    { name: 'a click on your square does not turn you', find: 'if (k === st.cur) toggleDir(); else select(k);', put: 'select(k);', test: MOVE },
    { name: 'Tab stops at clues that are filled in', find: 'if (t.cells.some(k => !st.L[k])) return goSlot(t.i);', put: 'return goSlot(t.i);', test: MOVE },
    { name: 'Check of a word checks everything', find: "what === 'word' ? curSlot().cells.slice() :", put: '', test: HELP },
    { name: 'right letters can be typed over', find: 'function locked(k) { return !!st.rev[k] || st.chk[k] === 1; }', put: 'function locked(k) { return !!st.rev[k]; }', test: HELP },
    { name: 'what was revealed is not shared', find: "st.rev[k] ? '🟥' : '🟩'", put: "'🟩'", test: HELP },
    { name: 'what was revealed is forgotten', find: 'L: st.L, rev: st.rev,', put: 'L: st.L,', test: HELP },
    { name: 'a slower time takes the best away', find: 'if (!b || !b.t || secs < b.t) {', put: 'if (true) {', test: BEST },
    { name: 'the first time stays the best', find: 'if (!b || !b.t || secs < b.t) {', put: 'if (!b || !b.t) {', test: BEST },
    { name: 'the leaderboard is not told the time', find: "BackRoomStats.min('fastest', secs)", put: '0', test: BEST },
    { name: 'the clock runs before you begin', find: 't: 0, started: false,', put: 't: 0, started: true,', test: CLOCK },
    { name: 'the clock runs on behind a window', find: '!paused && !modalOpen && !document.hidden) {', put: '!paused && !document.hidden) {', test: CLOCK },
    { name: 'opening the game again puts the clock back', find: 'st.t = +saved.t || 0;', put: '', test: CLOCK },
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
