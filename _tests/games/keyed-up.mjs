// Keyed Up: a typing race. Type the passage to drive your keycap car; first to the end wins, and everyone sees their words a minute
const BAD = '§';   // a key no passage ever asks for
// the menu's own buttons: how many computer racers, how good, what text, how long, and the handicap box
const setup = async (t, o = {}) => {
  await t.page.fill('#name', 'Tester');
  await t.press(`#pNum [data-v="${o.bots || 1}"]`); await t.press(`#pLevel [data-v="${o.level || 'easy'}"]`); await t.press(`#pKind [data-v="${o.kind || 's'}"]`); await t.press(`#pLen [data-v="${o.len || 'short'}"]`);
  if (!!o.hc !== await t.eval(() => document.querySelector('#pHc').checked)) await t.press('#pHc');
  await t.press('#practice'); await t.needs(() => __ku.G.screen === 'race' && __ku.G.rs && __ku.G.rs.ph === 'count', 3000, 'Practice did not start a countdown');
};
const go = async t => { await t.needs(() => __ku.G.rs && __ku.G.rs.ph === 'race' && __ku.now() >= __ku.G.rs.t0, 9000, 'the race never began after the countdown'); await t.run(100); };   // (a key in the very millisecond of GO is still the countdown's)
const since = t => t.eval(() => __ku.now() - __ku.G.rs.t0);                                   // ms on the race's clock since GO
const at = async (t, ms) => { const s = await since(t); if (ms > s) await t.run(ms - s); };   // lets the race's clock reach that
const type = (t, s) => t.eval(s => __ku.type(s), s);                                           // through the text box, one letter at a time
const back = (t, n = 1) => t.eval(n => { for (let i = 0; i < n; i++) __ku.back(); }, n);
const rest = t => t.eval(() => __ku.rest());
const me = t => t.eval(() => { const y = __ku.typer; return y && { pos: y.pos, wrong: y.wrong.length, right: y.right, all: y.all, start: y.start, len: y.text.length }; });
const wpm = (letters, ms) => Math.round(letters / 5 / (ms / 60000) * 10) / 10;                 // the brief's sum, to one decimal like the results
const secs = ms => (ms < 60000 ? (ms / 1000).toFixed(1) : Math.floor(ms / 60000) + ':' + ('0' + Math.floor(ms / 1000 % 60)).slice(-2));
// types what is left so that the last letter lands `ms` after GO. Gives back how many letters that was and the clock at the last one
const finish = async (t, ms) => { const r = await rest(t); await type(t, r.slice(0, -1)); await at(t, ms); const s = await since(t); await type(t, r.slice(-1)); return { n: r.length, ms: Math.round(s) }; };
const over = async (t, ms = 9000) => { if (!await t.until(() => __ku.G.rs && __ku.G.rs.ph === 'over' && !document.querySelector('#results').hidden && !!document.querySelector('#resCard h2'), ms)) t.need(false, 'the results never came: ' + await t.eval(() => { const rs = __ku.G.rs || {}; return `race ${rs.id} is in “${rs.ph}” ${Math.round(__ku.now() - rs.t0)} ms after GO with ${__ku.rest().length} letters left, ${rs.res && rs.res.length} of ${rs.pl && rs.pl.length} home`; })); };
const result = t => t.eval(() => { const c = document.querySelector('#resCard'), id = __ku.G.mode === 'practice' ? 'me' : __ku.Net.uid, rs = __ku.G.rs; return {
  title: c.querySelector('h2').textContent, figs: [...c.querySelectorAll('.figs .fig b')].map(b => b.textContent), pills: [...c.querySelectorAll('.pill')].map(p => p.textContent),
  rows: [...c.querySelectorAll('table tr')].slice(1).map(r => [...r.children].map(d => d.textContent)), mine: rs.res.find(x => x.id === id), res: rs.res, wins: rs.wins }; });
const saved = (t, k) => t.eval(k => { try { return JSON.parse(localStorage.getItem('keyedup:' + k)); } catch (e) { return 'unreadable'; } }, k);
const toMenu = async t => { await t.press('#resQuit'); await t.needs(() => __ku.G.screen === 'menu', 2000, 'Menu on the results did not go to the menu'); };
const HC = (w, s, n) => ({ 'keyedup:hc': JSON.stringify({ v: 1, w, s, n, t: 1, r: 0 }) });

export default {
  ready: () => !!window.__ku && __ku.G.screen === 'menu' && !!window.KUText,
  start: async t => { await setup(t); await go(t); },
  playing: () => __ku.G.screen === 'race' && !!__ku.G.rs && (__ku.G.rs.ph === 'count' || __ku.G.rs.ph === 'race') && !__ku.G.pausedAt,
  now: () => [__ku.typer && __ku.typer.pos, Math.floor((__ku.now() - __ku.G.rs.t0) / 250), document.querySelector('#v4').textContent],
  // real keys (a tap on the passage first on a phone: that is what opens its keyboard)
  play: async t => { if (t.touch) await t.tapAt(...await t.mid('#pass')); const r = await rest(t); for (const c of r.slice(0, 20)) { await t.page.keyboard.type(c); await t.run(100); } t.same((await me(t)).pos, 20, 'letters done after twenty real key presses'); },
  pause: async t => { if (t.touch) await t.press('#pauseBtn'); else await t.key('Escape'); }, paused: () => !!__ku.G.pausedAt && !document.querySelector('#pause').hidden, resume: async t => { await t.press('#resume'); },
  more: async t => { const r = await rest(t); for (const c of r.slice(0, 10)) { await t.page.keyboard.type(c); await t.run(100); } },
  // finish the passage (at a speed a person could type), then Race again
  restart: async t => { await finish(t, 30000); await over(t); await t.fits('results'); await t.press('#again'); await t.run(300); },
  fresh: () => __ku.typer.pos === 0 && __ku.G.race.finMs === 0 && __ku.G.rs.id === 2 && __ku.G.rs.res.length === 0,
  saves: ['keyedup:name', 'keyedup:best', 'keyedup:recent', 'keyedup:set'],
  saved: () => [document.querySelector('#name').value, localStorage.getItem('keyedup:best'), localStorage.getItem('keyedup:recent'), [...document.querySelectorAll('#pLevel [aria-pressed="true"],#pNum [aria-pressed="true"]')].map(b => b.dataset.v).join()],

  rules: {
    'words a minute are the right letters over five over the minutes since GO, and accuracy is right presses over all presses': async t => {
      await setup(t); await go(t); const L = (await rest(t)).length; t.check(L >= 100 && L <= 150, `a short passage has ${L} letters`);
      await at(t, 6000); const half = Math.floor(L / 2); await type(t, (await rest(t)).slice(0, half)); await t.run(100); const s = await since(t);
      t.same([await t.text('#v2'), await t.text('#v3')], [String(Math.round(half / 5 / (s / 60000))), '100%'], `the speed and accuracy shown with ${half} letters done ${Math.round(s)} ms after GO`);
      for (let i = 0; i < 12; i++) { await type(t, BAD); await back(t); } t.same(await me(t), { pos: half, wrong: 0, right: half, all: half + 12, start: 0, len: L }, 'after twelve wrong keys, each rubbed out');
      const f = await finish(t, 30000); t.check(Math.abs(f.ms - 30000) < 40, `the last letter was typed ${f.ms} ms after GO, not 30000`); await over(t); const r = await result(t), acc = L / (L + 12) * 100;
      t.same([r.mine.ms, r.mine.w, r.mine.ac, r.mine.ch], [f.ms, wpm(L, f.ms), Math.round(acc * 10) / 10, L], 'your line of the results: time, words a minute, accuracy, letters');
      t.same(r.figs, [String(Math.round(wpm(L, f.ms))), Math.floor(acc) + '%', secs(f.ms)], 'the three big numbers'); t.same([await t.text('#v2'), await t.text('#v3'), await t.text('#v4')], r.figs, 'the row under the track at the end');
    },
    'a wrong letter turns red and blocks until it is rubbed out, six at most pile up, and a finished word stays finished': async t => {
      await setup(t); await t.run(1500); const text = await rest(t); await type(t, text.slice(0, 5)); t.same([(await me(t)).pos, await t.eval(() => document.querySelector('#type').value)], [0, ''], 'letters done, and what is in the box, after typing during the countdown');
      await go(t); await type(t, text[0]); await type(t, BAD); await type(t, text[1]); t.same(await me(t), { pos: 1, wrong: 2, right: 1, all: 3, start: 0, len: text.length }, 'after one right letter, a wrong one, and the next right one');
      await type(t, text.slice(1, 9)); await t.run(100); const m = await me(t); t.same([m.pos, m.wrong, await t.eval(() => document.querySelectorAll('#text i.bad').length), await t.text('#hint')], [1, 6, 6, 'Backspace to fix'], 'letters done, wrong letters piled up, red letters, and the hint, after ten keys behind a mistake');
      await back(t, 6); t.same([(await me(t)).pos, (await me(t)).wrong], [1, 0], 'after six backspaces'); const sp = text.indexOf(' ') + 1; await type(t, text.slice(1, sp)); t.same((await me(t)).pos, sp, 'letters done after the first word and its space');
      await back(t, 3); t.same((await me(t)).pos, sp, 'letters done after backspacing into a finished word'); await type(t, text.slice(sp, sp + 2)); await back(t); t.same((await me(t)).pos, sp + 1, 'letters done after two letters of the next word and one backspace');
      await t.run(100); t.same(await t.eval(() => document.querySelectorAll('#text i.ok').length), sp + 1, 'letters shown as done');
    },
    'the bar under the passage shows this word as it was typed, wrong letters and all, and empties after each finished word': async t => {
      const bar = () => t.eval(() => { const c = document.querySelector('#echo').children; return [c[0].textContent, c[1].textContent, document.querySelector('#echo').classList.contains('bad')]; });
      await setup(t); await go(t); const text = await rest(t), w = text.indexOf(' '); t.same(await bar(), ['', '', false], 'the bar before the first letter');
      await type(t, text[0] + BAD + 'x'); t.same(await bar(), [text[0], BAD + 'x', true], 'the bar after one right letter and two wrong ones'); await back(t, 2); await type(t, text.slice(1, w)); t.same(await bar(), [text.slice(0, w), '', false], 'the bar after fixing it and finishing the letters of the word');
      await type(t, ' '); t.same(await bar(), ['', '', false], 'the bar after the space'); await t.fits('race with the bar');
    },
    'the first to finish wins, a slower finish comes behind, and running out of time says so': async t => {
      const even = (r, L) => r.rows.forEach(w => { if (/^[\d.:]+$/.test(w[4])) { const p = w[4].split(':'), ms = p.length > 1 ? (+p[0] * 60 + +p[1]) * 1000 : +w[4] * 1000; t.check(Math.abs(+w[2] - L / 5 / (ms / 60000)) <= 1.5, `${w[1]} is listed with ${w[2]} words a minute for ${L} letters in ${w[4]}`); } });
      await setup(t, { level: 'easy' }); await go(t); let f = await finish(t, 20000); await over(t); let r = await result(t);            // about 20 words a minute against 60 or more
      t.same([r.title, r.rows[0][0], r.rows[0][1], r.rows[0][4]], ['You win!', '1', 'Tester (you)', secs(f.ms)], 'the results after finishing first'); t.check(+r.rows[1][2] > 5 && +r.rows[1][2] < 30 && (!r.res[1].ms || r.res[1].ms > f.ms), `the easy computer racer behind you is listed with ${r.rows[1][2]} words a minute and ${r.rows[1][4]}`); even(r, f.n);
      await toMenu(t); await setup(t, { level: 'pro' }); await go(t); f = await finish(t, 45000); await over(t); r = await result(t);                    // about 95 words a minute: done in under half a minute
      t.same([r.title, r.rows[0][0], r.rows[1][1], r.rows[1][4]], ['You came 2nd', '1', 'Tester (you)', secs(f.ms)], 'the results after finishing behind a fast computer racer'); t.check(r.res[0].ms > 5000 && r.res[0].ms < f.ms, `the winner took ${r.res[0].ms} ms, you ${f.ms}`); even(r, f.n);
      await toMenu(t); await setup(t, { level: 'pro' }); await go(t); await at(t, 3000); await type(t, (await rest(t)).slice(0, 10)); const L = (await me(t)).len; await over(t, 610000); r = await result(t); const end = await since(t);
      t.same([r.title, r.rows[1][1], r.rows[1][4], r.figs[2], r.mine.ch, r.mine.ms], ["Didn't finish", 'Tester (you)', "Didn't finish", '10', 10, 0], 'the results after ten letters and no more'); t.check(end >= 600000 && end < 602500, `the race was called off ${Math.round(end)} ms after GO, not at ten minutes`);
      t.same(r.mine.w, wpm(10, 600000), 'words a minute for ten letters by the time the race was called off'); t.check(L > 10, 'the passage was that short');
    },
    'a finished race keeps your best and your last speeds, a slower one keeps the best, and a speed over 260 is shown and never kept': async t => {
      await setup(t); await go(t); let f = await finish(t, 30000); await over(t); const w1 = wpm(f.n, f.ms); t.same([await saved(t, 'best'), await saved(t, 'recent'), await saved(t, 'hc')], [{ 's:short': w1 }, [w1], null], 'best, last speeds and handicap after the first race');
      t.check(!(await result(t)).pills.length, 'a first result is called a new best'); await t.load(true); t.same([await saved(t, 'best'), await saved(t, 'recent')], [{ 's:short': w1 }, [w1]], 'the same after opening the page again');
      await setup(t); await go(t); t.same(await t.eval(() => [__ku.G.race.best, [...document.querySelectorAll('#tags *')].some(e => e.textContent === 'Your best')]), [w1, true], 'your best as a ghost car in the next race'); f = await finish(t, 60000); await over(t); const w2 = wpm(f.n, f.ms);
      t.same([await saved(t, 'best'), await saved(t, 'recent')], [{ 's:short': w1 }, [w1, w2]], 'after a slower race'); await t.press('#again'); await go(t); f = await finish(t, 3000); await over(t); const r = await result(t);
      t.check(r.mine.w > 260 && r.figs[0] === String(Math.round(wpm(f.n, f.ms))), `${f.n} letters in ${f.ms} ms are shown as ${r.figs[0]} words a minute`); t.same([await saved(t, 'best'), await saved(t, 'recent')], [{ 's:short': w1 }, [w1, w2]], 'best and last speeds after a race at over 260');
      await t.press('#again'); await go(t); f = await finish(t, 15000); await over(t); const w4 = wpm(f.n, f.ms), hc = await saved(t, 'hc'), mean = (w1 + w2 + w4) / 3;   // the three races that counted, all on sentences: common words go 5 % faster, numbers & symbols at 60 %
      t.same([await saved(t, 'best'), (await result(t)).pills, hc && [hc.v, hc.w, hc.s, hc.n]], [{ 's:short': w4 }, ['New best for this text!'], [1, Math.round(mean * 1.05), Math.round(mean), Math.round(mean * 0.6)]], 'after a faster third race: the best, what the results say, and a handicap made from the three');
    },
    'the saved handicap moves 40 % of the way up when you beat it and 10 % of the way down when you do not': { spec: { flags: HC(50, 50, 50) }, test: async t => {
      t.same(await t.text('#hcLine'), 'Your typing handicap: 50 WPM', 'the menu with a saved handicap'); await setup(t); await go(t); let f = await finish(t, 20000); await over(t); const w1 = wpm(f.n, f.ms), s1 = Math.round((50 + (w1 - 50) * 0.4) * 10) / 10; t.check(w1 > 50, 'the first race was not faster than 50');
      let h = await saved(t, 'hc'); t.same([h.w, h.s, h.n, h.r], [50, s1, 50, 1], `the handicap after ${w1} words a minute on sentences`); await t.press('#again'); await go(t); f = await finish(t, 60000); await over(t); const w2 = wpm(f.n, f.ms), s2 = Math.round((s1 + (w2 - s1) * 0.1) * 10) / 10;
      h = await saved(t, 'hc'); t.same([h.w, h.s, h.n, h.r], [50, s2, 50, 2], `the handicap after ${w2} words a minute`); await toMenu(t); t.same(await t.text('#hcLine'), `Your typing handicap: ${Math.round((2 * s2 + 100) / 4)} WPM`, 'the menu afterwards');
    } },
    'a handicap race starts the slower typist further along, at the start of a word, and counts only the letters typed': { spec: { flags: HC(30, 30, 30) }, test: async t => {
      await setup(t, { level: 'hard', hc: true }); await t.run(600); const s = await t.eval(() => { const rs = __ku.G.rs, text = __ku.typer.text; return { me: rs.pl[0], bot: rs.pl[1], L: text.length, before: text[rs.pl[0].s - 1], racers: __ku.G.race && document.querySelectorAll('#tags > *').length }; }), m = await me(t);
      t.same([s.me.b, s.bot.s, m.pos, m.start, s.before], [30, 0, s.me.s, s.me.s, ' '], 'your usual speed, where the faster racer starts, where you start, and what is just before it'); const want = s.L * (1 - 30 / s.bot.b);
      t.check(s.bot.b > 55 && s.bot.b < 75 && Math.abs(s.me.s - want) <= 12, `at 30 against ${s.bot.b} words a minute you start at letter ${s.me.s} of ${s.L}: ${Math.round(want)} would make it even`);
      t.check(Math.abs((s.L - s.me.s) / 30 - s.L / s.bot.b) / (s.L / s.bot.b) < 0.15, `at their usual speeds the two would not finish together (${s.L - s.me.s} letters at 30, ${s.L} at ${s.bot.b})`);
      const pct = `Head start: ${Math.round(s.me.s / s.L * 100)} %`; t.same([await t.text('#banner'), await t.eval(() => document.querySelectorAll('#text i.skip').length)], [pct, s.me.s], 'the line above the track before GO, and the letters you are let off');
      await go(t); const f = await finish(t, 20000); t.same(f.n, s.L - s.me.s, 'letters you had to type'); await over(t); const r = await result(t), w = wpm(f.n, f.ms);
      t.same([r.mine.w, r.mine.ch, r.pills], [w, s.L, [pct, `${w >= 30 ? '+' : ''}${Math.round(w - 30)} WPM on your usual`]], 'your words a minute, letters, and what the results say about the head start');
      t.same([await saved(t, 'best'), (await saved(t, 'hc')).s], [null, f.n >= 25 ? Math.round((30 + (w - 30) * (w > 30 ? 0.4 : 0.1)) * 10) / 10 : 30], 'no best is kept from a head start, and the handicap still learns from 25 typed letters or more');
    } },
    'the typing test is three rounds of twenty seconds, gives a handicap and saves it, and leaving half-way keeps the old one': async t => {
      const round = async (i, n) => {
        await t.needs(i => __ku.G.test && __ku.G.test.round === i && __ku.G.test.phase === 'count', 2000, `round ${i + 1} did not begin with a countdown`, i); await t.run(1000); await type(t, (await rest(t)).slice(0, 4)); t.same((await me(t)).pos, 0, `letters done before GO in round ${i + 1}`);
        await t.needs(() => __ku.G.test.phase === 'run', 3000, 'no GO after the countdown'); const t0 = await t.eval(() => Date.now()); t.check(new RegExp(`round ${i + 1} of 3`).test(await t.text('#testTitle')), 'the heading says: ' + await t.text('#testTitle'));
        await t.run(2000); await type(t, (await rest(t)).slice(0, n)); await t.needs(i => !__ku.G.test || __ku.G.test.round > i || __ku.G.test.phase === 'done', 25000, `round ${i + 1} never ended`, i); const took = await t.eval(() => Date.now()) - t0; t.check(Math.abs(took - 20000) < 60, `round ${i + 1} took ${took} ms`);
      };
      t.same(await t.text('#hcLine'), 'No handicap yet. One minute tells you your speed.', 'the menu before any test'); await t.press('#testBtn'); await round(0, 50); await round(1, 100); await round(2, 25);
      await t.needs(() => !document.querySelector('#results').hidden, 2000, 'no result after the third round'); const c = await t.eval(() => { const c = document.querySelector('#resCard'); return [c.querySelector('h2').textContent, ...[...c.querySelectorAll('.figs .fig b')].map(b => b.textContent)]; });
      t.same(c, ['Your typing handicap', '44', '30', '60', '15'], 'the result: the handicap, then common words, sentences, numbers & symbols'); let h = await saved(t, 'hc'); t.same(h && [h.v, h.w, h.s, h.n, h.r], [1, 30, 60, 24, 0], 'the saved handicap (no round counts for less than 40 % of the best one: 15 becomes 24)'); await t.fits('typing test result');
      await t.press('#testUse'); t.same([await t.eval(() => __ku.G.screen), await t.text('#hcLine'), await t.eval(() => document.querySelector('#pHc').checked)], ['menu', 'Your typing handicap: 44 WPM', true], 'after Race with it: the screen, the menu line and the Handicap race box');
      await t.press('#testBtn'); await round(0, 90); await t.needs(() => __ku.G.test.round === 1 && __ku.G.test.phase === 'run', 5000, 'the second round did not begin'); await type(t, (await rest(t)).slice(0, 30)); await t.press('#testQuit');
      h = await saved(t, 'hc'); t.same([await t.eval(() => __ku.G.screen), [h.w, h.s, h.n]], ['menu', [30, 60, 24]], 'the screen and the saved handicap after leaving in the second round'); await t.load(true); t.same(await t.text('#hcLine'), 'Your typing handicap: 44 WPM', 'the menu after opening the page again');
    },
    'a pause, or leaving the tab, leaves the time away out of the race': async t => {
      await setup(t); await go(t); await at(t, 5000); await type(t, (await rest(t)).slice(0, 20)); const bot = () => t.eval(() => { const rs = __ku.G.rs; return __ku.KU.botChars(rs.bots[0], __ku.now() - rs.t0, __ku.typer.text.length, 0); });
      const a = [await since(t), await bot()]; await t.key('Escape'); await t.needs(() => !!__ku.G.pausedAt && !document.querySelector('#pause').hidden, 1000, 'Esc did not pause'); await t.run(20000); await type(t, (await rest(t)).slice(0, 5));
      t.same([await since(t), await bot(), (await me(t)).pos], [...a, 20], 'the race clock, the computer racer and your letters after twenty seconds of pause and five keys'); await t.press('#resume'); await t.run(500); const b = await since(t); t.check(b - a[0] > 400 && b - a[0] < 700, `half a second after Resume the race clock had moved ${Math.round(b - a[0])} ms`);
      await t.eval(() => __clk.away(true)); await t.run(10000); await t.eval(() => __clk.away(false)); await t.run(200); t.check(await t.eval(() => !!__ku.G.pausedAt), 'leaving the tab did not pause'); const c = await since(t); t.check(c - b < 100, `ten seconds in another tab moved the race clock ${Math.round(c - b)} ms`);
      await t.key('Escape'); await t.needs(() => !__ku.G.pausedAt, 1000, 'Esc did not resume'); const f = await finish(t, 30000); await over(t); const r = await result(t); t.check(Math.abs(f.ms - 30000) < 40, `the last letter came ${f.ms} ms into the race`);
      t.same([r.mine.ms, r.mine.w, r.figs[2]], [f.ms, wpm(f.n + 20, f.ms), secs(f.ms)], 'time and words a minute, with half a minute away left out');
    },
    'pasted text is refused': async t => {
      await setup(t); await go(t); const text = await rest(t); const r = await t.eval(text => { const b = document.querySelector('#type'), e = new Event('paste', { cancelable: true, bubbles: true }); b.dispatchEvent(e);
        const bi = new InputEvent('beforeinput', { inputType: 'insertFromPaste', data: text, cancelable: true, bubbles: true }); b.dispatchEvent(bi); b.value = text.slice(0, 40); b.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: text.slice(0, 40) }));
        return [e.defaultPrevented, bi.defaultPrevented, __ku.typer.pos, b.value, document.querySelector('#toast').textContent]; }, text);
      t.same(r, [true, true, 0, '', 'Pasting is switched off'], 'paste stopped, paste as input stopped, letters done after forty at once, the box, and what it says'); await type(t, text.slice(0, 3)); t.same((await me(t)).pos, 3, 'letters done after three typed ones');
    },
    'saves from an older or broken copy do not stop the game': { spec: { flags: { 'keyedup:hc': '{"v":0,"w":"fast","s":999}', 'keyedup:best': '"nope"', 'keyedup:recent': '{"a":1}', 'keyedup:set': '{"kind":"zz","len":7,"num":99,"level":"god","hc":"yes"}', 'keyedup:color': '"red"', 'keyedup:mute': '{', 'keyedup:room': '{"x":1}', 'keyedup:name': '<b>Tester</b>' } }, test: async t => {
      t.same([await t.text('#hcLine'), await t.eval(() => document.querySelector('#name').value), await t.eval(() => document.querySelector('#room').value)], ['No handicap yet. One minute tells you your speed.', 'bTester/b', ''], 'the menu line, the name and the room box'); await t.fits('menu with broken saves');
      await t.press('#practice'); await go(t); const f = await finish(t, 30000); await over(t); const w = wpm(f.n, f.ms); t.same([await saved(t, 'best'), await saved(t, 'recent')], [{ 's:short': w }, [w]], 'a best and a last speed are kept afterwards');
      t.same((await result(t)).mine.w, w, 'words a minute');
    } },
    'Practice pressed while it is still connecting calls the join off, whether it would have got in or failed': async t => {
      const inRooms = () => Object.entries(t.db.tree.rooms || {}).reduce((n, [k, r]) => n + (/^ku-/.test(k) ? Object.keys((r && r.players) || {}).length : 0), 0), state = () => t.eval(() => [__ku.G.mode, __ku.G.screen, !!__ku.Net.refs, document.querySelector('#netMsg').textContent, document.querySelector('#create').disabled]);
      await t.page.fill('#name', 'Tester'); await t.page.click('#create'); t.same((await state()).slice(3), ['Connecting…', true], 'the menu right after Create a room'); await t.page.click('#practice'); await t.run(8000);
      t.same([await state(), inRooms()], [['practice', 'race', false, '', false], 0], 'eight seconds after Practice was pressed during Connecting: mode, screen, in a room, the message, Create switched off; and players left in any room');
      let f = await finish(t, 30000); await over(t); t.same((await result(t)).mine.w, wpm(f.n, f.ms), 'words a minute in that practice race'); await toMenu(t);
      // the join got as far as the room (this window is in it for a second) before Practice was pressed
      await t.eval(() => { const join = __ku.Net.join; __ku.Net.join = async function (...a) { await join.apply(this, a); await new Promise(ok => setTimeout(ok, 1000)); }; }); await t.page.click('#create'); t.need(await t.until(() => !!__ku.Net.refs, 6000), 'Create a room never got as far as the room'); t.same([inRooms(), (await state())[1]], [1, 'menu'], 'players in the room, and the screen, while the join is finishing');
      await t.page.click('#practice'); await t.run(8000); t.same([await state(), inRooms()], [['practice', 'race', false, '', false], 0], 'eight seconds after Practice was pressed with the join nearly done; and players left in any room'); await t.press('#pauseBtn'); await t.press('#pauseQuit');
      await t.eval(() => { __ku.Net.ready = false; __ku.Net.init = () => new Promise((ok, no) => setTimeout(() => no(new Error(__ku.Net.BLOCKED)), 2000)); }); await t.page.click('#joinRoom'); await t.run(100); if (!/Connecting/.test((await state())[3])) { await t.page.fill('#room', '4321'); await t.page.click('#joinRoom'); }
      t.same((await state()).slice(3), ['Connecting…', true], 'the menu right after Join'); await t.page.click('#practice'); await t.run(8000); t.same(await state(), ['practice', 'race', false, '', false], 'eight seconds after Practice was pressed while a join that fails was on its way');
      f = await finish(t, 30000); await over(t); t.same((await result(t)).mine.w, wpm(f.n, f.ms), 'words a minute in the practice race after it'); await toMenu(t); t.same(await state(), [null, 'menu', false, '', false], 'back on the menu');
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __ku.G.screen === 'lobby' && !!__ku.Net.refs, 9000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => (__ku.Net.refs ? __ku.Net.liveIds().length : 0),
    then: async (a, b, both) => {
      const ph = (x, p) => x.eval(p => !!__ku.G.rs && __ku.G.rs.ph === p && (p !== 'race' || __ku.now() >= __ku.G.rs.t0), p), begun = async () => await ph(a, 'race') && await ph(b, 'race'), ended = async () => await ph(a, 'over') && await ph(b, 'over') && !await a.eval(() => document.querySelector('#results').hidden) && !await b.eval(() => document.querySelector('#results').hidden);
      const until = async ms => { for (let s; (s = await since(a)) < ms;) await both(Math.min(1000, ms - s)); };
      a.need(await both(6000, () => a.eval(() => __ku.G.host && !document.querySelector('#startRace').hidden && !document.querySelector('#startRace').disabled)), 'the first one in cannot start the race'); a.same(await b.eval(() => [__ku.G.host, document.querySelector('#startRace').hidden]), [false, true], 'the second one in: host, and Start hidden');
      a.same(await a.eval(() => document.querySelectorAll('#lbList li').length), 2, 'racers listed in the lobby'); await a.press('#startRace'); a.need(await both(9000, begun), 'the race did not begin in both windows');
      a.same(await b.eval(() => __ku.typer.text), await a.eval(() => __ku.typer.text), 'the passage in the second window'); const L = (await me(a)).len;
      // the guest types a third, the host everything: each sees how far the other is
      await until(5000); await type(b, (await rest(b)).slice(0, 40)); await type(a, (await rest(a)).slice(0, 60)); await both(1500); const seen = async (x, id) => x.eval(id => __ku.G.race.seen[id] && __ku.G.race.seen[id].ch, id);
      a.same([await seen(a, b.uid), await seen(b, a.uid)], [40, 60], 'how far each window shows the other, a second and a half later'); a.same([await a.text('#v1'), await b.text('#v1')], ['1st/2', '2nd/2'], 'the place each window shows');
      await type(a, (await rest(a)).slice(0, -1)); await until(20000); const fa = Math.round(await since(a)); await type(a, await rest(a)); await both(1500);
      a.same([await ph(a, 'race'), await seen(b, a.uid), await a.text('#banner')], [true, L, 'Finished! Waiting for the others…'], 'the race waits for the second player, who sees the first at the end');
      await type(b, (await rest(b)).slice(0, -1)); await until(40000); const fb = Math.round(await since(b)); await type(b, await rest(b)); a.need(await both(6000, ended), 'the race did not end in both windows after both had finished');
      const ra = await result(a), rb = await result(b); a.same(rb.res, ra.res, 'the results in the second window'); a.same(ra.res.map(x => [x.id, x.ms, x.w, x.ch]), [[a.uid, fa, wpm(L, fa), L], [b.uid, fb, wpm(L, fb), L]], 'the order, with times, words a minute and letters');
      a.same([ra.title, rb.title, ra.wins, rb.wins], ['You win!', 'You came 2nd', { [a.uid]: 1 }, { [a.uid]: 1 }], 'the titles and the wins'); a.same(rb.rows.map(r => r.slice(2)), ra.rows.map(r => r.slice(2)), 'the table in the second window, name column apart');
      a.same([ra.figs[0], rb.figs[0], ra.figs[2], rb.figs[2]], [String(Math.round(wpm(L, fa))), String(Math.round(wpm(L, fb))), secs(fa), secs(fb)], 'the big numbers: words a minute and time in each window');
      a.check(Math.abs(fb - fa - 20000) < 80 && Math.abs(fa - 20000) < 80, `the two finished ${fa} and ${fb} ms after GO, not 20 and 40 seconds`);
      // the guest asks for another race, the host starts it, and the guest leaves in the middle
      await b.press('#again'); a.need(await both(3000, async () => /wants to race again/.test(await a.text('#rmMsg') || '')), 'the host is not told that the other player wants another race'); await a.press('#again'); a.need(await both(9000, begun), 'the second race did not begin in both windows');
      a.same(await a.eval(() => __ku.G.rs.id), 2, 'the number of the second race'); await until(3000); await type(b, (await rest(b)).slice(0, 30)); await both(1000); await b.press('#leave'); await both(1500); a.same(await a.eval(() => __ku.Net.liveIds().length), 1, 'players the host sees after the other pressed Leave');
      await type(a, (await rest(a)).slice(0, -1)); await until(12000); const fc = { ms: Math.round(await since(a)) }; await type(a, await rest(a));   /* both clocks move together, also when one window is on the menu */ a.need(await both(4000, () => ph(a, 'over')), 'the race waits for somebody who left'); await both(1000); const rc = await result(a);
      a.same([rc.title, rc.res.map(x => [x.id, x.ms, x.ch]), rc.rows[1][4], rc.wins], ['You win!', [[a.uid, fc.ms, L2(rc)], [b.uid, 0, 30]], "Didn't finish", { [a.uid]: 2 }], 'the results after the other left 30 letters in');
      // back in the room for the test's own last look: the window closes, and the host has to notice
      await b.page.fill('#room', await a.eval(() => __ku.Net.room.slice(3))); await b.press('#joinRoom'); a.need(await both(9000, async () => await b.eval(() => __ku.G.screen === 'lobby') && await a.eval(() => __ku.Net.liveIds().length === 2)), 'the player who left could not come back into the room');
      // a host that lies: what a page keeps comes from its own typing and clock, never from the results the host sends
      const forge = (ms, w) => a.eval(([uid, ms, w]) => { const rs = __ku.G.rs, L = __ku.typer.text.length; __ku.setRS(Object.assign({}, rs, { ph: 'over', res: [{ id: uid, ms, ch: L, ac: 100, w }, { id: __ku.Net.uid, ms: 0, ch: 0, ac: 100, w: 0 }] })); }, [b.uid, ms, w]);
      await a.press('#again'); a.need(await both(9000, begun), 'the third race did not begin in both windows: ' + JSON.stringify([await a.eval(() => [__ku.G.rs.ph, __ku.G.rs.id, __ku.G.host, __ku.G.screen, __ku.Net.liveIds().length, document.querySelector('#results').hidden]), await b.eval(() => [__ku.G.rs && __ku.G.rs.ph, __ku.G.rs && __ku.G.rs.id, __ku.G.host, __ku.G.screen, !!__ku.G.race])])); const L3 = (await me(b)).len; await type(b, (await rest(b)).slice(0, -1)); await until(30000); const f3 = Math.round(await since(b)); await type(b, await rest(b)); await forge(3000, 250);
      a.need(await both(3000, async () => await ph(b, 'over') && !await b.eval(() => document.querySelector('#results').hidden)), 'the forged results never reached the other window'); const w3 = wpm(L3, f3), kept = [await saved(b, 'best'), await saved(b, 'recent'), await saved(b, 'hc')];
      a.same([(await b.eval(() => __ku.G.rs.res[0])).w, kept[0], kept[1].slice(-1), (await result(b)).figs[0]], [250, { 's:short': Math.max(w3, wpm(L, fb)) }, [w3], String(Math.round(w3))], `the host said 250 words a minute for ${L3} letters really typed in ${f3} ms: what the host sent, then the best, the last speed and the big number on that page`);
      await a.press('#again'); a.need(await both(9000, begun), 'the fourth race did not begin in both windows'); await until(3000); await type(b, (await rest(b)).slice(0, 30)); await forge(4000, 230); a.need(await both(3000, () => ph(b, 'over')), 'the second forged results never reached the other window'); await both(1500);
      a.same([await saved(b, 'best'), await saved(b, 'recent'), await saved(b, 'hc')], kept, 'best, last speeds and handicap after the host called a race of 30 typed letters a finish at 230 words a minute');
    },
  },
  breaks: [
    { name: 'words a minute count from the countdown, not from GO', file: 'main.js', find: 'R.finMs = Math.max(1, Math.round(t - G.rs.t0));', put: 'R.finMs = Math.max(1, Math.round(t - G.rs.t0 + KU.COUNT_MS));', test: 'words a minute are the right letters over five over the minutes since GO, and accuracy is right presses over all presses' },
    { name: 'a word is six letters', file: 'core.js', find: '(chars / 5) / (ms / 60000)', put: '(chars / 6) / (ms / 60000)', test: 'words a minute are the right letters over five over the minutes since GO, and accuracy is right presses over all presses' },
    { name: 'wrong keys are not counted', file: 'core.js', find: "if (this.done || !ch) return '';\n    this.all++;", put: "if (this.done || !ch) return '';\n    if (ch === this.text.charAt(this.pos)) this.all++;", test: 'words a minute are the right letters over five over the minutes since GO, and accuracy is right presses over all presses' },
    { name: 'a right letter behind a mistake counts', file: 'core.js', find: 'if (!this.wrong && ch === want) {', put: 'if (ch === want) {', test: 'a wrong letter turns red and blocks until it is rubbed out, six at most pile up, and a finished word stays finished' },
    { name: 'any number of wrong letters pile up', file: 'core.js', find: 'if (this.wrong.length < MAX_WRONG) this.wrong += ch;', put: 'this.wrong += ch;', test: 'a wrong letter turns red and blocks until it is rubbed out, six at most pile up, and a finished word stays finished' },
    { name: 'backspace goes back into finished words', file: 'core.js', find: "return Math.max(this.start, this.pos ? this.text.lastIndexOf(' ', this.pos - 1) + 1 : 0);", put: 'return this.start;', test: 'a wrong letter turns red and blocks until it is rubbed out, six at most pile up, and a finished word stays finished' },
    { name: 'keys count during the countdown', file: 'main.js', find: "(rs.ph === 'count' || rs.ph === 'race') && t >= rs.t0 && t <= rs.dl + 200", put: "(rs.ph === 'count' || rs.ph === 'race') && t <= rs.dl + 200", test: 'a wrong letter turns red and blocks until it is rubbed out, six at most pile up, and a finished word stays finished' },
    { name: 'the slowest finisher comes first', file: 'core.js', find: 'if (a.ms && a.ms !== b.ms) return a.ms - b.ms;', put: 'if (a.ms && a.ms !== b.ms) return b.ms - a.ms;', test: 'the first to finish wins, a slower finish comes behind, and running out of time says so' },
    { name: 'the race never gives up on a racer', file: 'core.js', find: 'MAX_RACE_MS = 600000', put: 'MAX_RACE_MS = 1500000', test: 'the first to finish wins, a slower finish comes behind, and running out of time says so' },
    { name: 'the best is not kept', file: 'main.js', find: "store.set('best', b);", put: '', test: 'a finished race keeps your best and your last speeds, a slower one keeps the best, and a speed over 260 is shown and never kept' },
    { name: 'a slower race replaces the best', file: 'main.js', find: 'if (!typer.start && !(b[key] >= w)) {', put: 'if (!typer.start) {', test: 'a finished race keeps your best and your last speeds, a slower one keeps the best, and a speed over 260 is shown and never kept' },
    { name: 'a speed nobody can type is kept', file: 'core.js', find: 'board: w > 0 && w <= TOP_WPM && run.typed >= 100', put: 'board: w > 0 && run.typed >= 100', test: 'a finished race keeps your best and your last speeds, a slower one keeps the best, and a speed over 260 is shown and never kept' },
    { name: 'the saves are lost', file: 'main.js', find: "localStorage.setItem('keyedup:' + k, JSON.stringify(v));", put: '' },
    { name: 'the handicap never moves', file: 'main.js', find: 'hc[kind] = Math.round(KU.moveBase(hc[kind], w) * 10) / 10;', put: '', test: 'the saved handicap moves 40 % of the way up when you beat it and 10 % of the way down when you do not' },
    { name: 'the handicap drops as fast as it rises', file: 'core.js', find: '(result > base ? 0.4 : 0.1)', put: '0.4', test: 'the saved handicap moves 40 % of the way up when you beat it and 10 % of the way down when you do not' },
    { name: 'nobody gets a head start', file: 'main.js', find: 'pl.forEach(function (r) { r.s = KU.handicapStart(text, r.b, max); });', put: '', test: 'a handicap race starts the slower typist further along, at the start of a word, and counts only the letters typed' },
    { name: 'the head start counts as typed', file: 'main.js', find: 'w: Math.round(KU.wpm(ch - r.s, ms || elapsed) * 10) / 10', put: 'w: Math.round(KU.wpm(ch, ms || elapsed) * 10) / 10', test: 'a handicap race starts the slower typist further along, at the start of a word, and counts only the letters typed' },
    { name: 'a head start begins in the middle of a word', file: 'core.js', find: 'return after > 0 && after <= latest && after - want < want - before ? after : before;', put: "return Math.max(1, text.lastIndexOf(' ', want));", test: 'a handicap race starts the slower typist further along, at the start of a word, and counts only the letters typed' },
    { name: 'the typing test saves nothing', file: 'main.js', find: "if (ok) { store.set('hc', hc); sendHC(); }", put: '', test: 'the typing test is three rounds of twenty seconds, gives a handicap and saves it, and leaving half-way keeps the old one' },
    { name: 'a round of the test lasts half a minute', file: 'main.js', find: 'ROUND_MS = 20000', put: 'ROUND_MS = 30000', test: 'the typing test is three rounds of twenty seconds, gives a handicap and saves it, and leaving half-way keeps the old one' },
    { name: 'every kind of text weighs the same', file: 'core.js', find: '(o.s * 2 + o.w + o.n) / 4', put: '(o.s + o.w + o.n) / 3', test: 'the typing test is three rounds of twenty seconds, gives a handicap and saves it, and leaving half-way keeps the old one' },
    { name: 'the clock runs on in a pause', file: 'main.js', find: 'G.pausedMs += Date.now() - G.pausedAt;', put: '', test: 'a pause, or leaving the tab, leaves the time away out of the race' },
    { name: 'leaving the tab does not pause', file: 'main.js', find: 'if (G.hidden) { pause();', put: 'if (G.hidden) {', test: 'a pause, or leaving the tab, leaves the time away out of the race' },
    { name: 'a pasted passage counts', file: 'main.js', find: "if (ins.length > 30 && !composing) { clearBox(); toast(T('Pasting is switched off')); return; }", put: '', test: 'pasted text is refused' },
    { name: 'the bar hides the mistakes', file: 'main.js', find: 'setText(c[1], bad);', put: '', test: 'the bar under the passage shows this word as it was typed, wrong letters and all, and empties after each finished word' },
    { name: 'a broken saved handicap is believed', file: 'core.js', find: "if (!isObj(o) || o.v !== 1 || !KINDS.every(function (k) { return typeof o[k] === 'number' && o[k] >= HC_MIN && o[k] <= HC_MAX; })) return null;", put: 'if (!isObj(o)) return null;', test: 'saves from an older or broken copy do not stop the game' },
    { name: 'Practice does not call a join off', file: 'main.js', find: 'if (off()) { Net.leave(); return; }', put: '', test: 'Practice pressed while it is still connecting calls the join off, whether it would have got in or failed' },
    { name: 'a page keeps what the host says about it', file: 'main.js', find: 'var kept = KU.keep({ local: R.racing && R.local, typed: typed, ms: R.finMs,', put: 'var kept = KU.keep({ local: R.racing && !!mine && !!mine.ms, typed: mine && mine.ms ? mine.ch : typed, ms: mine && mine.ms ? mine.ms : R.finMs,', test: 'online' },
    { name: 'progress is never sent', file: 'main.js', find: 'G.lastP = s; G.lastPT = performance.now(); Net.upd({ p: s });', put: 'G.lastP = s; G.lastPT = performance.now();', test: 'online' },
    { name: 'the race waits for somebody who left', file: 'main.js', find: 'else { if (present(r.id)) waiting = true; return; }', put: 'else { waiting = true; return; }', test: 'online' },
    { name: 'the rematch request never arrives', file: 'main.js', find: 'if (o.rm === rs.id && Net.live(k)) asked.push(o.n);', put: '', test: 'online' },
  ],
};
function L2(r) { return r.res[0].ch; }
