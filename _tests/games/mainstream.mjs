// Mainstream: ten prompts, 30 seconds each, and the most common answer is worth the most
import { seen, fourInARow, WON, LOST, counted, untouched, notCounted, help, mode, night, ownBreaks, late, midnight, TODAY, NEXT } from './_daily.mjs';
const asking = () => __ms.st.phase === 'ask', board = t => t.eval(() => __ms.st.picks[__ms.st.k].board);
const say = async (t, s) => { await t.page.keyboard.press('Control+A'); await t.page.keyboard.type(s); if (t.touch) await t.press('#f .cta'); else await t.key('Enter'); await t.run(100); };
const next = async t => { await t.run(400); await t.press('#next'); };
const run = async (t, n, how) => { for (let i = 0; i < n; i++) { if (how == null) await t.press('#pass'); else await say(t, (await board(t))[how]); t.need(await t.eval(() => __ms.st.phase === 'reveal'), `prompt ${i + 1}: the answer was not taken: ` + await t.text('#msg')); await next(t); } };
const said = t => t.eval(() => [document.querySelector('.verdict b').textContent, document.querySelector('.verdict em').textContent]);
const end = t => t.eval(() => [document.querySelector('.end h2').textContent, document.querySelector('.end .big b').textContent]);
const open = [seen('mainstream'), fourInARow('mainstream')];

export default {
  still: true, flags: open[0], ready: () => window.__ms && document.querySelector('#stage .card, #stage .end'),
  start: t => t.press('#go'), playing: asking, now: () => [__ms.st.k, __ms.st.phase, __ms.total(), Math.round(__ms.T.left)],
  play: async t => { await t.run(2000); await say(t, 'qqqq'); await say(t, (await board(t))[1]); await t.fits('the board'); await next(t); },
  ...help, more: async t => { await t.press('#pass'); await next(t); },
  restart: async t => { await mode(t, 'free'); await t.press('#go'); await run(t, 10); await t.fits('the result'); await notCounted(t, 'mainstream'); await t.press('.end .ghost'); await t.press('#go'); }, fresh: () => __ms.st.mode === 'free' && __ms.st.k === 0 && !__ms.st.res.length,
  toSave: async t => { await mode(t, 'daily'); await t.press('#go'); await t.run(3000); },
  saves: ['mainstream:day'], saved: () => [__ms.st.picks.map(p => p.q), __ms.st.res.map(r => r.r), __ms.total()],

  rules: {
    // (every prompt has half a minute, so it is midnight with the first answer on the screen)
    ...night('mainstream', {
      at: () => [__ms.st.day, __ms.st.phase === 'done'], did: () => [__ms.st.res.length, __ms.total()],
      part: async t => { await t.press('#go'); await say(t, (await board(t))[0]); }, win: async t => { await next(t); await run(t, 9, 0); },
    }),
    'a run left half-way stays after midnight, on its Carry on card': { spec: late('mainstream'), test: async t => {
      await t.press('#go'); await say(t, (await board(t))[0]); await next(t); await t.run(2000); await t.load(true); t.same(await t.text('#go'), 'Carry on', 'the button'); await midnight(t);
      t.same(await t.eval(() => [__ms.st.day, __ms.total()]), [TODAY, 100], 'the run after midnight'); await t.press('#go'); await run(t, 9, 0); t.same((await end(t))[1], '2,000', 'the result');
    } },
    'the final score stays for a minute after it shows': { spec: late('mainstream'), test: async t => {
      await t.press('#go'); await run(t, 9, 0); await say(t, (await board(t))[0]); await midnight(t); await t.run(90000); await next(t); await t.run(20000); t.same(await t.eval(() => [__ms.st.day, __ms.st.phase]), [TODAY, 'done'], 'twenty seconds after the final score');
      await t.page.keyboard.press('Escape'); await t.run(62000); t.same(await t.eval(() => __ms.st.day), NEXT, 'the run after that');
    } },
    'the labels stand clear of the river, and the board and Next fit on the screen': async t => {
      await t.press('#go'); const at = await t.eval(() => { const b = q => document.querySelector(q).getBoundingClientRect(); return [b('#reach').top - b('#river').bottom, parseFloat(getComputedStyle(document.querySelector('#reach b')).fontSize)]; });
      t.check(at[0] >= 0, `the ×1 ×2 ×3 labels start ${-at[0]} px up inside the river`); t.check(at[1] >= (t.touch ? 12 : 15), `the ×1 ×2 ×3 labels are ${at[1]} px`);
      await say(t, (await board(t))[1]); await t.run(500); if (!t.touch) { const [low, more] = await t.eval(() => { const w = document.querySelector('#wrap'); return [innerHeight - document.querySelector('#next').getBoundingClientRect().bottom, w.scrollHeight - w.clientHeight]; }); t.check(low >= 0 && more < 2, `with the board up there are ${more} px to scroll and Next is ${low} px from the bottom`); }
    },
    'the more common the answer the more it scores, and later prompts count double and triple': async t => {
      await t.press('#go'); const b = await board(t); await say(t, b[0].toLowerCase()); t.same(await said(t), ['Top answer', '+100'], 'the top answer to prompt 1'); await next(t);
      await say(t, 'xzxzxz'); t.check(await t.eval(asking) && /isn't an answer/.test(await t.text('#msg')), 'an answer that is not one should be turned down, with another try: ' + await t.text('#msg')); await say(t, (await board(t))[9]); t.same(await said(t), ['#10 on the board', '+16'], 'the tenth answer to prompt 2'); await next(t); await t.press('#pass'); t.same(await said(t), ['Passed', '+0'], 'passing prompt 3'); await next(t);
      const off = await t.eval(() => { const p = __ms.st.picks[3]; for (const e of p.map.values()) if (__ms.judge(p, e.raw).r === 0) return e.raw; }); await say(t, off); t.same(await said(t), ['Accepted, but not on the board', '+20'], `“${off}” to prompt 4 (double)`); await next(t); await run(t, 3, 0); await say(t, (await board(t))[1]); t.same(await said(t), ['#2 on the board', '+252'], 'the second answer to prompt 8 (triple)'); t.same(await t.text('.nx b'), '988', 'the total so far');
    },
    'a perfect day keeps the streak, and counts once': { spec: open[1], test: async t => { await t.press('#go'); await run(t, 10, 0); t.same(await end(t), ['Pure mainstream', '2,000'], 'the result'); await counted(t, 'mainstream', { ...WON, score: 2000, tries: 10, dist: { 0: 1 } }, () => __ms.st.phase === 'done' && __ms.total() === 2000); } },
    'a poor day ends the streak, and practice changes nothing': { spec: open[1], test: async t => { await t.press('#go'); await run(t, 4, 0); await run(t, 6); t.same(await end(t), ['Backwater', '500'], 'the result'); await counted(t, 'mainstream', { ...LOST, score: 500, tries: 4, dist: { 4: 1 } }, () => __ms.st.phase === 'done'); await mode(t, 'free'); await t.press('#go'); await untouched(t, 'mainstream', () => run(t, 10, 0)); } },
    'the clock runs out, and an answer left in the box still counts': async t => {
      await t.press('#go'); await t.run(29500); t.need(await t.eval(asking), 'the prompt was over before the 30 seconds were'); await t.run(1500); t.same(await said(t), ['Out of time', '+0'], 'after 31 seconds'); await next(t); await t.page.keyboard.type((await board(t))[0]); await t.run(31500); t.same(await said(t), ['Top answer', '+100'], 'with the top answer typed and not sent');
    },
    'opening the game again gives no extra time': async t => {
      await t.press('#go'); await t.run(20000); const q = await t.text('.q'); await t.load(true); const left = +(/with (\d+) seconds/.exec(await t.text('.intro')) || [0, 30])[1]; t.check(left >= 8 && left <= 11, `about 10 seconds were left, it says ${left}`); await t.press('#go'); t.same(await t.text('.q'), q, 'the prompt'); await t.run(12000); t.same((await said(t))[0], 'Out of time', '32 seconds in all after the start');
    },
  },
  breaks: [
    ...ownBreaks("K.Daily.due(st.day, st.phase === 'done', ", "st.phase !== 'intro' || st.res.length > 0 || st.left != null", 'K.Daily.put(SLUG, '),
    { name: 'the Carry on card goes at midnight', find: " || st.res.length > 0 || st.left != null))", put: '))', test: 'a run left half-way stays after midnight, on its Carry on card' },
    { name: 'the minute starts at the last answer', file: '../wordplay/kit.js', find: 'if (!done) endedAt = Date.now();', put: '', test: 'the final score stays for a minute after it shows' },
    { name: 'the labels sit on the river again', find: '#reach{display:flex;gap:3px;margin-top:2px;', put: '#reach{display:flex;gap:3px;margin-top:-4px;', test: 'the labels stand clear of the river, and the board and Next fit on the screen' },
    { name: 'the board needs a scroll on a computer', find: ',(min-width:900px) and (min-height:640px) and (max-height:859px){', put: '{', test: 'the labels stand clear of the river, and the board and Next fit on the screen' },
    { name: 'the last prompts count double, not triple', find: 'const MULT = [1, 1, 1, 2, 2, 2, 2, 3, 3, 3];', put: 'const MULT = [1, 1, 1, 2, 2, 2, 2, 2, 2, 2];', test: 'the more common the answer the more it scores, and later prompts count double and triple' },
    { name: 'the day is not written down', find: 'K.Daily.finish(SLUG, st.day, {', put: '(() => {})(SLUG, st.day, {', test: 'a perfect day keeps the streak, and counts once' },
    { name: 'any score keeps the streak', find: '{ win: t >= PASS, score', put: '{ win: true, score', test: 'a poor day ends the streak, and practice changes nothing' },
    { name: 'practice counts for the day', find: "if (st.mode !== 'daily') return;\n  const t", put: 'st.day = K.addDays(K.today(), 1); const t', test: 'a poor day ends the streak, and practice changes nothing' },
    { name: 'the answer in the box is forgotten', find: 'if (hit) lock(hit.r, hit.r >= 1 ? st.picks[st.k].board', put: 'if (false) lock(hit.r, hit.r >= 1 ? st.picks[st.k].board', test: 'the clock runs out, and an answer left in the box still counts' },
    { name: 'the time left is not kept', find: "left: st.phase === 'ask' ? Math.max(0, Math.round(T.left)) : null", put: 'left: null', test: 'opening the game again gives no extra time' },
    { name: 'the clock goes on under How to play', find: 'return document.hidden || S.isOpen();', put: 'return document.hidden;' },
    { name: 'the run is not kept', find: 'K.Daily.put(SLUG, {', put: '(() => {})({' },
  ],
};
