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
  ],
};
