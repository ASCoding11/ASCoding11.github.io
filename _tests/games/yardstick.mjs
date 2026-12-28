// Yardstick: stretch one shape until it is the right size beside another
import { night, ownBreaks } from './_daily.mjs';
const st = t => t.eval(() => ({ phase: __ys.st.phase, i: __ys.st.i, g: __ys.st.g, n: __ys.st.rounds.length }));
const lock = async t => { await t.press('#lockBtn'); await t.run(700); }, next = async t => { await t.press('#nextBtn'); await t.run(300); };
// the real size (its top or bottom end where the real thing has a range) times this, locked in
const times = async (t, m, end = 'lo') => { await t.eval(([m, end]) => { const o = __ys.st.tgt; __ys.setG((o[end] ?? o.m) * m); }, [m, end]); await lock(t); };
const points = async t => parseInt(await t.text('#result .pts'), 10);
const day = t => t.eval(() => { const o = JSON.parse(localStorage['daily:yardstick']), d = o.days[20261220]; return [o.played, o.streak, d.score, d.r]; });

export default {
  still: true, flags: { 'yardstick:seen': '1' },
  ready: () => window.__ys && __ys.st,
  playing: () => __ys.st.phase === 'play' && !document.querySelector('.modal'),
  now: () => [__ys.st.mode, __ys.st.i, __ys.st.g, __ys.st.rounds],
  play: async t => {
    const a = await st(t), v = await t.eval(() => __ys.st.tgt.axis === 'v'), [x, y] = await t.mid('#handle .k'); await t.drag(x, y, x + (v ? 0 : 30), y - (v ? 30 : 0), 200); await t.run(500); const b = await st(t); t.check(b.g > a.g * 1.03, `pulling the handle out did not make the shape bigger: ${a.g} to ${b.g}`);
    await t.press('#minus'); await t.run(300); const c = await st(t); t.check(c.g < b.g && c.g > b.g * 0.9, `the − button took ${b.g} to ${c.g}`); if (!t.touch) { await t.key('ArrowUp', 34); t.check((await st(t)).g > c.g, 'the up arrow did not make the shape bigger'); }
  },
  more: async t => { await lock(t); await t.fits('the real size'); await next(t); await t.press('#plus'); await t.run(300); },
  restart: async t => { for (let i = (await st(t)).i; i < 5; i++) { await lock(t); await next(t); } await t.run(600); await t.fits('the result'); await t.press('#summary .acts button:nth-child(2)'); },
  fresh: () => __ys.st.mode === 'free' && !__ys.st.rounds.length && __ys.st.phase === 'play',
  toSave: async t => { await t.press('.seg button:nth-child(1)'); await t.run(500); }, saves: ['yardstick:day', 'daily:yardstick'], saved: () => [__ys.st.rounds, document.querySelector('#rows').textContent, localStorage['daily:yardstick']],

  rules: {
    ...night('yardstick', {
      at: () => [__ys.st.day, __ys.st.phase === 'done'], did: () => __ys.st.rounds,
      part: t => times(t, 1), win: async t => { await next(t); for (let i = 0; i < 4; i++) { await times(t, 1); await next(t); } },
    }),
    'twice too big scores the same as half the size': async t => {
      t.same(await t.eval(() => [1, 1.03, 1.1, 1.25, 1.5, 2, 3, 6].map(__ys.scoreOf)), [100, 100, 92, 72, 46, 20, 5, 0], 'points for 1, 1.03, 1.1, 1.25, 1.5, 2, 3 and 6 times out');
      await t.press('.seg button:nth-child(2)'); const one = range => t.eval(range => { const p = __ys.PAIRS.find(p => (__ys.BY[p[1]].lo != null) === range); return __ys.play(p[0], p[1]); }, range), got = [];
      for (const m of [1, 2, 0.5]) { await one(false); await t.run(100); await times(t, m); got.push(await points(t), (await t.text('#result .cmp')).split(': ').pop()); } t.same(got, [100, 'within 3%.', 20, '2 times too big.', 20, '2 times too small.'], 'the right size, twice it and half of it');
      const ends = []; for (const [end, m] of [['lo', 1], ['hi', 1], ['hi', 2]]) { await one(true); await t.run(100); await times(t, m, end); ends.push(await points(t)); } t.same(ends, [100, 100, 20], 'the smallest and the biggest real size of a thing that has a range, and twice the biggest');
    },
    'the fact says nothing twice, and a size stays with its unit': async t => {
      await t.press('.seg button:nth-child(2)'); const fact = async id => { await t.eval(id => { const p = __ys.PAIRS.find(p => p[1] === id); __ys.play(p[0], p[1]); }, id); await t.run(100); await times(t, 1); return t.text('#result .fact'); };
      const box = await fact('phone-box'), wheel = await fact('london-eye'); t.check(!box.includes('8 ft 3 in'), `the height is there twice: ${box}`); t.check(wheel.includes('(The wheel itself is 120 m across.)'), `the note is gone: ${wheel}`);
      const split = q => t.eval(q => [...document.querySelectorAll(q)].flatMap(b => { const n = b.firstChild, out = []; for (const m of n.textContent.matchAll(/[\d.,]+\s(mm|cm|m|km|ft|in|mi)\b/g)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); if (new Set([...r.getClientRects()].map(c => Math.round(c.top))).size > 1) out.push(m[0]); } return out; }), q);
      for (const id of ['phone-box', 'titanic', 'saturn-v', 'boeing-747', 'big-ben']) for (const m of [0.3, 1.5, 2.2]) { await t.eval(id => { const p = __ys.PAIRS.find(p => p[1] === id); __ys.play(p[0], p[1]); }, id); await t.run(60); await times(t, m); t.same(await split('#result .cmp b'), [], 'sizes after a round that are cut from their unit by the end of a line'); }
      await t.press('.seg button:nth-child(1)'); for (let i = 0; i < 5; i++) { await times(t, 1.5); await next(t); } await t.run(400); t.same(await split('#rows .gv b'), [], 'sizes in the results that are cut from their unit');
    },
    'the five rounds add up and the day counts once': async t => {
      await t.eval(() => { localStorage['daily:yardstick'] = JSON.stringify({ v: 1, days: { 20261219: { done: true, win: true, score: 300 } }, played: 2, wins: 2, streak: 2, maxStreak: 2, last: '20261219', dist: {} }); }); await t.load(true);
      for (const [m, end] of [[1, 'lo'], [2, 'hi'], [0.5, 'lo'], [1, 'hi'], [1, 'lo']]) { await times(t, m, end); await next(t); }
      t.same(await t.text('#summary .tot'), '340 / 500', 'the total'); t.same(await day(t), [3, 3, 340, [100, 20, 20, 100, 100]], 'days, streak, score and rounds in the record'); await t.load(true); t.same(await t.text('#summary .tot'), '340 / 500', 'the total after opening the game again'); t.same(await day(t), [3, 3, 340, [100, 20, 20, 100, 100]], 'the record after opening the game again');
    },
    'both shapes are drawn to one scale': async t => {
      await t.press('.seg button:nth-child(2)'); const n = await t.eval(() => __ys.PAIRS.length);
      for (let k = 0; k < 6; k++) {
        const name = await t.eval(i => { const [a, b] = __ys.PAIRS[i]; __ys.play(a, b); __ys.setG(__ys.st.tgt.m); return a + ' and ' + b; }, Math.floor(k * n / 6)); await t.run(1200);
        const off = await t.eval(() => { const s = __ys.st, px = (id, o) => { const b = document.querySelector(id).getBoundingClientRect(); return (o.axis === 'v' ? b.height : b.width) / o.m; }; return px('#tgtG', s.tgt) / px('#refG', s.ref); }); t.check(Math.abs(off - 1) < 0.03, `${name}: at its real size the yellow shape is drawn ${off.toFixed(3)} times too big`);
      }
    },
    'the real size is not shown before locking in': async t => {
      const real = () => t.eval(() => [document.querySelector('#tgtSize').textContent, document.querySelector('#truth').style.display !== 'none']); const a = await real(); t.same([/\d/.test(a[0]), a[1]], [false, false], `a number (“${a[0]}”) or the green outline before locking in`); await lock(t); const b = await real(); t.same([/\d/.test(b[0]), b[1]], [true, true], `the size (“${b[0]}”) and the green outline after locking in`);
      const g = (await st(t)).g; await t.eval(() => __ys.setG(__ys.st.g * 2)); t.same((await st(t)).g, g, 'the size after trying to change it once locked in');
    },
    'everybody gets the same five at the same starting sizes, and the next day has others': async t => {
      // what comes up in the five rounds of the day, for somebody with other luck who has not played yet
      const five = async day => {
        await t.eval(day => { localStorage.removeItem('yardstick:day'); localStorage.removeItem('daily:yardstick'); __kit.setToday(day); for (let i = 0; i < 7; i++) Math.random(); }, day); await t.press('.seg button:nth-child(1)'); const out = [];
        for (let i = 0; i < 5; i++) { out.push(await t.eval(() => [__ys.st.ref.id, __ys.st.tgt.id, +__ys.st.g.toPrecision(5)])); await lock(t); await next(t); } return out;
      };
      const a = await five('20261220'); t.same(new Set(a.map(r => r[1])).size, 5, 'different things in the five rounds'); t.same(await five('20261220'), a, 'the five for somebody else on the same day');
      const b = await five('20261221'); t.same(b.filter(r => a.some(q => q[1] === r[1])).map(r => r[1]), [], 'things of today that come back the next day');
    },
    'practice keeps to the kind you pick, and leaves the day as it was': async t => {
      for (const m of [1, 2]) { await times(t, m, 'hi'); await next(t); } const day = () => t.eval(() => localStorage['yardstick:day']), was = await day();
      await t.press('.seg button:nth-child(2)'); await t.page.selectOption('#catSel', 'animals'); await t.run(300); const kinds = [];
      for (const m of [1, 2, 1, 2, 1, 2]) { kinds.push(await t.eval(() => __ys.st.tgt.cat)); await times(t, m, 'hi'); await next(t); t.same((await st(t)).phase, 'play', `practice after ${kinds.length} rounds`); } t.same([...new Set(kinds)], ['animals'], 'kinds of things in six rounds of animals');
      t.same((await t.text('#freeInfo')).match(/\d+/g), ['60', '6'], 'the average of three times 100 and three times 20, and the rounds'); t.same([await day(), await t.eval(() => localStorage['daily:yardstick'] || null)], [was, null], 'the half-done day, and the daily record');
      await t.load(true); t.same(await t.eval(() => [__ys.st.mode, __ys.st.i, __ys.st.rounds.map(r => r.s)]), ['daily', 2, [100, 20]], 'the day after opening the game again'); await t.press('.seg button:nth-child(2)'); t.same(await t.eval(() => [document.querySelector('#catSel').value, __ys.st.tgt.cat]), ['animals', 'animals'], 'the kind that is picked in practice after that, and the thing that comes');
    },
    'zooming never changes the answer, the keys and the slider do': async t => {
      const g = async () => (await st(t)).g, blue = () => t.eval(() => { const b = document.querySelector('#refG').getBoundingClientRect(); return Math.hypot(b.width, b.height); }); await t.run(600); const g0 = await g(), b0 = await blue();
      await t.press('#zIn'); await t.press('#zIn'); await t.run(800); const b1 = await blue(); t.check(b1 > b0 * 1.5, `two taps on + drew the blue shape ${(b1 / b0).toFixed(2)} times as big`); const [x, y] = await t.mid('#stage'); await t.page.mouse.move(x, y); await t.page.mouse.wheel(0, 300); await t.run(900); t.check(await blue() < b1 * 0.8, 'the scroll wheel did not zoom out');
      await t.key('0'); await t.run(900); t.check(Math.abs(await blue() / b0 - 1) < 0.02, 'the 0 key did not bring the view back'); t.same(await g(), g0, 'the answer after zooming');
      for (const [k, by] of [['ArrowUp', 1.01], ['Shift+ArrowUp', 1.002], ['PageUp', 1.1], ['ArrowDown', 1 / 1.01], ['PageDown', 1 / 1.1]]) { const a = await g(); await t.page.keyboard.press(k); await t.run(50); t.check(Math.abs(await g() / a / by - 1) < 1e-6, `${k} made the shape ${(await g() / a).toFixed(4)} times as big, not ${by.toFixed(4)}`); }
      const to = async v => { await t.page.fill('#size', String(v)); await t.run(100); return t.eval(() => __ys.st.g / __ys.st.ref.m); }, l = [await to(250), await to(500), await to(750)]; t.check(Math.abs(l[1] - 1) < 0.01 && l[0] < 0.2 && l[2] > 5, `the slider a quarter, half and three quarters along: ${l.map(v => v.toFixed(2))} times the blue one`);
      await t.eval(() => document.activeElement.blur()); await t.key('Enter'); await t.run(300); t.same((await st(t)).phase, 'reveal', 'the round after Enter'); await t.key('Enter'); await t.run(300); t.same([(await st(t)).phase, (await st(t)).i], ['play', 1], 'the round after Enter once more');
    },
    'the results list every round, the share text has them, and the statistics give the average': async t => {
      await t.eval(() => { localStorage['daily:yardstick'] = JSON.stringify({ v: 1, days: { 20261219: { done: true, win: true, score: 300 } }, played: 1, wins: 1, streak: 1, maxStreak: 1, last: '20261219', dist: { 3: 1 } }); }); await t.load(true); const names = [];
      for (const [m, end] of [[1, 'lo'], [2, 'hi'], [0.5, 'lo'], [1, 'hi'], [1, 'lo']]) { names.push(await t.text('#tgtName')); await times(t, m, end); await next(t); }
      const rows = await t.eval(() => [...document.querySelectorAll('#rows .row5')].map(r => [r.querySelector('.nm').firstChild.textContent, +r.querySelector('.sc').textContent, r.querySelector('.bar i').style.width])); t.same(rows, names.map((n, i) => [n, [100, 20, 20, 100, 100][i], [100, 20, 20, 100, 100][i] + '%']), 'names, points and bars of the five rounds');
      const sizes = await t.eval(() => [...document.querySelectorAll('#rows .gv')].map((r, i) => [r.querySelector('b').textContent.replace(/\u00a0/g, ' ') === __ys.metric(__ys.st.rounds[i].g), r.textContent.includes('2 times too big'), r.textContent.includes('2 times too small')])); t.same(sizes, [[true, false, false], [true, true, false], [true, false, true], [true, false, false], [true, false, false]], 'your size, twice too big and half the size in the five rows');
      await t.eval(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async s => { window.__copied = s; } } }); }); await t.press('#summary .acts .cta'); const s = await t.eval(() => window.__copied) || ''; t.check(s.includes('340/500') && s.includes('100 · 20 · 20 · 100 · 100') && s.split('🎯').length === 4, `the share text: ${s}`);
      await t.press('#statsBtn'); t.same(await t.eval(() => [[...document.querySelectorAll('.modal .st4 b')].map(b => b.textContent), document.querySelector('.modal .st4 > :nth-child(2) small').textContent, [...document.querySelectorAll('.modal .dist i')].map(i => i.textContent)]), [['2', '320', '2', '2'], 'Average score', ['0', '0', '1', '1', '0', '0']], 'days, average, streak and best streak, the words by the average, and the days in each band');
    },
  },
  breaks: [
    ...ownBreaks("K.Daily.due(st.day, st.phase === 'done', ", 'st.t0', 'K.Daily.put(SLUG, '),
    { name: 'the height is said twice', find: "/.test(o.note || '') ? '' : OB(o, 'note');", put: "/.test(o.note || '') ? OB(o, 'note') : OB(o, 'note');", test: 'the fact says nothing twice, and a size stays with its unit' },
    { name: 'the unit drops to a line of its own', find: "'$1\\u00a0')", put: "'$1 ')", test: 'the fact says nothing twice, and a size stays with its unit', size: 'phone' },
    { name: 'half the size scores in full', find: 'return Math.max(g / a, a / g); }', put: 'return g / a; }', test: 'twice too big scores the same as half the size' },
    { name: 'a range counts only in its middle', find: 'function nearest(o, g) { return', put: 'function nearest(o, g) { return o.m; return', test: 'twice too big scores the same as half the size' },
    { name: 'only the last round counts', find: 'const total = () => st.rounds.reduce((a, r) => a + r.s, 0);', put: 'const total = () => st.rounds[st.rounds.length - 1].s;', test: 'the five rounds add up and the day counts once' },
    { name: 'the yellow shape is drawn too big', find: 'kt = g / 1000;', put: 'kt = g / 900;', test: 'both shapes are drawn to one scale' },
    { name: 'the size is given away', find: "shown = st.phase !== 'play';", put: 'shown = true;', test: 'the real size is not shown before locking in' },
    { name: 'the rounds of the day are not kept', find: 'function save() {', put: 'function save() { return;' },
    { name: 'the handle does nothing', find: "handle.addEventListener('pointerdown', e => { down(e, 'handle');", put: "handle.addEventListener('pointerdown', e => {", size: 'phone' },
    { name: 'everybody starts at another size', find: "r = K.rng(SLUG + '-start-' + st.day + '-' + st.i);", put: 'r = Math.random;', test: 'everybody gets the same five at the same starting sizes, and the next day has others' },
    { name: 'the same five every day', find: 'return DAYS[((n % L) + L) % L].slice();', put: 'return DAYS[0].slice();', test: 'everybody gets the same five at the same starting sizes, and the next day has others' },
    { name: 'practice shows everything', find: 'if (!c || BY[p[1]].cat === c) pool.push(i);', put: 'pool.push(i);', test: 'practice keeps to the kind you pick, and leaves the day as it was' },
    { name: 'the kind you picked is forgotten', find: "K.store.set(SLUG + ':cat', catSel.value);", put: '', test: 'practice keeps to the kind you pick, and leaves the day as it was' },
    { name: 'a half-done day starts at its first round again', find: 'st.i = st.rounds.length;', put: 'st.i = 0;', test: 'practice keeps to the kind you pick, and leaves the day as it was' },
    { name: 'the average counts one round too many', find: 'Math.round(st.sum / st.n)', put: 'Math.round(st.sum / (st.n + 1))', test: 'practice keeps to the kind you pick, and leaves the day as it was' },
    { name: 'zooming resizes the answer', find: 'view.zoom = Math.min(8, Math.max(0.3, z));', put: 'if (st) setG(st.g * z / view.zoom); view.zoom = Math.min(8, Math.max(0.3, z));', test: 'zooming never changes the answer, the keys and the slider do' },
    { name: 'Shift no longer gives tiny steps', find: 'const amt = e.shiftKey ? 0.2 : 1;', put: 'const amt = 1;', test: 'zooming never changes the answer, the keys and the slider do' },
    { name: 'the slider does nothing', find: "sizeEl.addEventListener('input',", put: "sizeEl.addEventListener('none',", test: 'zooming never changes the answer, the keys and the slider do' },
    { name: 'every row of the results shows the first round', find: 'rd: st.rounds[i] }));', put: 'rd: st.rounds[0] }));', test: 'the results list every round, the share text has them, and the statistics give the average' },
    { name: 'the share text has no rounds', find: "+ '\\n' + st.rounds.map(r => r.s).join(' · ')", put: '', test: 'the results list every round, the share text has them, and the statistics give the average' },
    { name: 'the statistics say Win % again', find: "const box = document.querySelector('.modal .st4'); if (!box) return;", put: 'return;', test: 'the results list every round, the share text has them, and the statistics give the average' },
  ],
};
