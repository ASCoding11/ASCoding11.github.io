// Geometry Run
// plays on to x with the real key: the game's own solver says when to press (it starts from where you are, one frame at a time)
const bot = async (t, to, disc) => {
  await t.until(() => __bv.GAME.S.n > 0, 1000); const list = await t.eval(([to, disc]) => { const { BV, GAME: { L, S } } = __bv, p = BV.solve({ ...L, endX: Math.min(L.endX, to) }, { from: S, every: 4, keys: !!disc, accept: disc && (s => s.keys & disc) }); return p.ok && p.inputs; }, [to, disc]);
  t.need(list, `no way through to ${to}`); for (const [n, down] of list) { await t.until(n => __bv.GAME.S.n >= n, 30000, n); await t.page.keyboard[down ? 'down' : 'up'](' '); }
  await t.until(to => __bv.GAME.S.x >= to || __bv.GAME.S.dead || __bv.GAME.won, 30000, to); await t.page.keyboard.up(' '); t.need(await t.eval(() => !__bv.GAME.S.dead), 'jumping at the right moments did not get through');
};
const play = t => t.press('.lv .acts .btn'), save = t => t.eval(() => JSON.parse(localStorage['beatvault:save']).lv['first-fold'] || {});
// on level 1, this far from the end, as if you had run there
const nearEnd = async (t, d) => { await t.eval(d => { const G = __bv.GAME; __bv.ED.L = G.L; G.S = __bv.stateAt(G.L, G.L.endX - d); G.t0 = performance.now() - G.S.n / __bv.BV.HZ * 1000; }, d); await t.run(100); };
// a level somebody shared in December 2026: codes that are out there have to keep opening
const CODE = 'BV1-eyJ2IjoxLCJuYW1lIjoiVGVzdCBzdGVwcyIsInRyYWNrIjoiZm9sZCIsInN0YXJ0Ijp7ImYiOiJob3AiLCJzcCI6MX0sIm8iOltbInoiLDQwLjUsMCwwLjVdLFsieiIsNTYuNSwwLDAuNV0sWyJ6Iiw2OC41LDAsMC41XSxbInoiLDc2LjUsMCwwLjVdLFsieiIsODQuNSwwLDAuNV0sWyJ6Iiw5Mi41LDAsMC41XV0sImJ5IjoieCIsInZmIjoxfQ-1093w7j';
const put = (t, all) => t.page.addInitScript(all => { if (!sessionStorage.__put) { sessionStorage.__put = 1; for (const k in all) localStorage[k] = JSON.stringify(all[k]); } }, all).then(() => t.load(true));
const near = (t, got, want, by, words) => t.check(Math.abs(got - want) <= by, `${words}: ${(+got).toFixed(2)}, and not about ${(+want).toFixed(2)}`);
const results = t => t.needs(() => !document.querySelector('#results').hidden, 4000, 'no results at the end of the level');
const LAST = 'a pause just after the end of a level does not lose the results', ALL = 'all six levels can be finished', DISCS = 'all three gold discs of every level can be taken in one run', PARTS = 'a pad throws you by itself, a ring only at a press, and gates change your speed, your size and which way you fall';
const BLOCKS = 'a block carries you, its side and a hole end the attempt, and the results count attempts, jumps and time', SETTINGS = 'the volumes, the delay and Reduced effects stay as you set them', LEFT = 'a best counts when you leave mid-run, from the pause card or by closing the page';
// runs on: is the attempt still going past x?
const over = async (t, x) => { await t.until(x => __bv.GAME.S.dead || __bv.GAME.S.x > x, 9000, x); return t.eval(() => !__bv.GAME.S.dead); };
const HOLE = 'a hole nobody jumps ends the attempt', SIDES = 'a wall too high for a hop ends the attempt';
// a level of these pieces on First Fold's song, opened under Made here
const built = async (t, o) => { await put(t, { 'beatvault:edit': { v: 1, lv: [{ id: 'mt', name: 'Parts', track: 'fold', start: { f: 'hop', sp: 1 }, o, at: 1 }] } }); await t.press('#tabMine'); await t.press('.myl .btn'); await t.until(() => __bv.GAME.S.n > 0, 1000); };
const at = async (t, x, words) => { await t.until(x => __bv.GAME.S.x >= x || __bv.GAME.S.dead, 15000, x); t.need(await t.eval(x => __bv.GAME.S.x >= x, x), `the attempt ended ${words}`); };

export default {
  ready: () => window.__bv,
  start: play,
  playing: () => __bv.GAME.state === 'play', now: () => [__bv.GAME.att, __bv.GAME.S.n],
  play: async t => { for (let i = 0; i < 5; i++) { if (t.touch) await t.tapAt(195, 500); else await t.key(' ', 60); await t.run(700); } },
  pause: t => (t.touch ? t.press('#pauseBtn') : t.key('Escape')), paused: () => __bv.GAME.state === 'paused' && !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => t.run(900),
  restart: async t => { await nearEnd(t, 1.5); await t.needs(() => !document.querySelector('#results').hidden, 6000, 'no results at the end of the level'); await t.fits('the results'); await t.run(500); await t.press('#resAgain'); },
  fresh: () => __bv.GAME.S.x < 8 && __bv.GAME.att === 1,
  saves: ['beatvault:save'], saved: () => localStorage['beatvault:save'],

  rules: {
    'a spark ends the attempt, a jump carries you over it': async t => {
      await play(t); await t.needs(() => __bv.GAME.S.dead, 12000, 'running into the first spark did nothing'); const [x, pct] = await t.eval(() => [__bv.GAME.S.x, __bv.BV.progress(__bv.GAME.L, __bv.GAME.S)]); t.check(Math.abs(x - 40) < 2, `the first spark is at 40, the run ended at ${x.toFixed(1)}`);
      t.same([(await save(t)).a, (await save(t)).b, (await save(t)).c], [1, pct, 0], 'attempts, best percent and clears saved after one crash'); t.check(pct > 0, 'the best percent is 0');
      await t.run(500); t.same(await t.eval(() => [__bv.GAME.att, __bv.GAME.S.dead, __bv.GAME.S.x < 6]), [2, 0, true], 'half a second later: attempt, crashed, back at the start'); await bot(t, 72); t.check((await save(t)).b === pct, 'the best changed before the attempt was over');
    },
    'the end of a level clears it, with its disc, for good': async t => {
      await play(t); await nearEnd(t, 152); await bot(t, 9999, 4); await t.needs(() => !document.querySelector('#results').hidden, 4000, 'no results at the end of the level'); t.same(await t.text('#rKeys'), '1/3', 'discs on the results');
      const s = await save(t); t.same([s.a, s.b, s.c, s.k], [1, 100, 1, 4], 'attempts, best percent, clears and discs saved'); t.check(s.t > 60 && s.t < 68, `level 1 lasts 1:04, the time saved is ${s.t}`);
      await t.press('#resMenu'); const card = () => t.text('.lv .pc'); t.same(await card(), 'Cleared ×1', 'the level on the menu'); await t.load(true); t.same(await card(), 'Cleared ×1', 'the level on the menu after opening the game again'); t.same(await save(t), s, 'the save after opening the game again');
    },
    'practice goes on from the last checkpoint and is kept apart': async t => {
      await t.press('.lv .acts .btn.alt'); await bot(t, 62); await t.needs(() => __bv.GAME.S.dead, 6000, 'no crash without jumping'); const at = await t.eval(() => __bv.GAME.cps[__bv.GAME.cps.length - 1].x); t.check(at > 40, `the last checkpoint is at ${at}`); await t.run(400);
      const x = await t.eval(() => __bv.GAME.S.x); t.check(x >= at - 1 && x < at + 6, `the checkpoint is at ${at}, the next try started at ${x}`); const s = await save(t); t.same([s.a, s.b, s.pb > 8], [0, 0, true], 'real attempts, real best and a practice best');
    },
    'a level code opens, plays and is kept': async t => {
      await t.press('#tabMine'); await t.press('#impBtn'); await t.page.fill('#codeTxt', CODE.slice(0, 60) + CODE.slice(61)); await t.press('#codeOk'); t.check(await t.seen('#codeErr'), 'a damaged code was taken'); await t.page.fill('#codeTxt', CODE); await t.press('#codeOk');
      t.same(await t.text('.myl .n'), 'Test steps', 'the new level in the list'); await t.load(true); await t.press('#tabMine'); t.same([await t.text('.myl .n'), await t.text('.myl .vf')], ['Test steps', 'Verified'], 'the level after opening the game again');
      await t.press('.myl .btn'); await bot(t, 72); t.same(await t.eval(() => [__bv.GAME.meta.name, __bv.GAME.meta.d.o.length]), ['Test steps', 6], 'the level it plays');
    },
    'a level you build: pieces where you click, Undo, and a code only for what you have cleared': async t => {
      const click = async (x, y) => { const [px, py] = await t.eval(([x, y]) => { const c = document.querySelector('canvas'), r = c.getBoundingClientRect(), k = c.width / r.width; return [r.left + GeoLooks.sx(x + 0.5) / k, r.top + GeoLooks.sy(y + 0.5) / k]; }, [x, y]); await t.page.mouse.click(px, py); await t.run(60); };
      const made = () => t.eval(() => __bv.ED.cur.o.map(p => [p[0], p[1]])), ok = () => t.eval(() => !document.querySelector('#edVf').classList.contains('no')), code = async () => { await t.press('#edShare'); const c = await t.eval(() => { const e = document.querySelector('#codeTxt'); return e.offsetParent ? e.value : ''; }); await t.press('#codeClose'); return c; };
      await t.press('#tabMine'); await t.press('#newLv'); await t.run(100); await t.press('#edTools [data-t=burr]'); await click(9, 0); await click(14, 0); t.same(await made(), [['z', 9.5], ['z', 14.5]], 'the pieces after two clicks'); await t.press('#edUndo'); t.same(await made(), [['z', 9.5]], 'the pieces after Undo'); t.same([await ok(), await code()], [false, ''], 'cleared, and the code, before anybody has played it');
      await t.press('#edVerify'); await t.needs(() => __bv.GAME.S.dead, 9000, 'the spark that was put there does nothing'); near(t, await t.eval(() => __bv.GAME.S.x), 9.5, 1.5, 'where the attempt ended'); await t.run(700); await nearEnd(t, 3); await results(t); await t.press('#resNext'); const shared = await code(); t.check(await ok() && /^BV1-/.test(shared), `after clearing it: ${await t.text('#edVf')}, the code: “${shared.slice(0, 12)}”`);
      await click(17, 0); t.same([(await made()).length, await ok(), await code()], [2, false, ''], 'pieces, cleared, and the code after one more spark'); await t.press('#edBack'); await t.load(true); await t.press('#tabMine'); t.check(await t.eval(() => document.querySelector('.myl .vf').classList.contains('no')), 'the list calls the changed level verified'); await t.press('.myl .btn'); t.same(await t.eval(() => __bv.GAME.meta.d.o.map(p => p[1])), [9.5, 17.5], 'the pieces it plays after opening the game again');
    },
    'Float, Flip, Zigzag and Pogo each answer the button in their own way': async t => {
      const forms = ['glide', 'flip', 'dart', 'spring']; await put(t, { 'beatvault:edit': { v: 1, lv: forms.map(f => ({ id: 'm' + f, name: f, track: 'fold', start: { f, sp: 1 }, o: [['c', 0, 200, 9]], at: 1 })) } }); const S = () => t.eval(() => { const s = __bv.GAME.S; return { x: s.x, y: s.y, up: s.gs < 0, dead: s.dead, g: s.grounded }; });
      const go = async f => { await t.press('#tabMine'); await t.press(`.myl:nth-child(${forms.indexOf(f) + 1}) .btn`); await t.until(() => __bv.GAME.S.n > 0, 1000); t.same(await t.eval(() => __bv.GAME.S.f), f, 'the form of the level'); }, held = async ms => { await t.page.keyboard.down(' '); await t.run(ms); const s = await S(); await t.page.keyboard.up(' '); return s; }, out = async () => { t.check(!(await S()).dead, 'the attempt ended in an empty level'); await t.key('Escape'); await t.press('#quit'); };
      await go('glide'); let a = await S(), b = await held(500); await t.run(900); let c = await S(); t.check(b.y > a.y + 0.8 && c.y < b.y - 1, `Float: from ${a.y.toFixed(1)} up to ${b.y.toFixed(1)} while held, ${c.y.toFixed(1)} after letting go`); await out();
      await go('flip'); a = await S(); await t.key(' ', 60); await t.run(1300); b = await S(); await t.run(400); c = await S(); await t.key(' ', 60); await t.run(1300); const d = await S(); t.check(a.g && !a.up && a.y < 1 && b.up && b.g && b.y > 8 && c.y === b.y && !d.up && d.g && d.y < 1, `Flip: at ${a.y.toFixed(1)}, ${b.y.toFixed(1)} after a press, ${c.y.toFixed(1)} a while later, ${d.y.toFixed(1)} after the next press (the ceiling is at 9)`); await out();
      await go('dart'); await t.run(700); a = await S(); b = await held(500); await t.run(200); c = await S(); near(t, (b.y - a.y) / (b.x - a.x), 1, 0.25, 'Zigzag: how steep it climbs while held'); near(t, (c.y - b.y) / (c.x - b.x), -1, 0.3, 'Zigzag: how steep it dives after letting go'); await out();
      await go('spring'); await t.eval(() => { window.__top = 0; const f = () => { __top = Math.max(__top, __bv.GAME.S.y); requestAnimationFrame(f); }; f(); }); const top = async ms => { await t.needs(() => __bv.GAME.S.grounded, 2000, 'Pogo never came down'); await t.eval(() => { __top = 0; }); await held(ms); await t.run(1200); return t.eval(() => __top); }; const low = await top(50), high = await top(700); t.check(low > 0.8 && high > low * 1.6, `Pogo: a tap goes to ${low.toFixed(1)}, a long press to ${high.toFixed(1)}`); await out();
    },
    'discs of several runs add up, a later crash takes nothing away, and Next level goes on': async t => {
      await put(t, { 'beatvault:save': { v: 1, lv: { 'first-fold': { a: 3, b: 100, pb: 0, c: 1, k: 1, t: 12.5 } } } }); await play(t); await nearEnd(t, 152); await bot(t, 9999, 4); await results(t); const s = await save(t); t.same([s.a, s.b, s.c, s.k, s.t], [4, 100, 2, 5, 12.5], 'attempts, best percent, clears, discs and best time after a second, slower clear with another disc');
      const second = await t.eval(() => __bv.BV.LEVELS[1].id); await t.press('#resNext'); await t.run(300); t.same(await t.eval(() => [__bv.GAME.meta.id, __bv.GAME.mode, __bv.GAME.att]), [second, 'play', 1], 'the level after Next level'); await t.key('Escape'); await t.press('#quit');
      await play(t); await t.needs(() => __bv.GAME.S.dead, 12000, 'running into the first spark did nothing'); await t.run(200); await t.key('Escape'); if (await t.seen('#quit')) await t.press('#quit'); const e = await save(t); t.same([e.a, e.b, e.c, e.k, e.t], [5, 100, 2, 5, 12.5], 'the same after a crash near the start'); await t.load(true); t.same(await t.text('.lv .pc'), 'Cleared ×2', 'the level on the menu after opening the game again');
    },
    'in practice Z puts a checkpoint and X takes it back, and the end of it is not a clear': async t => {
      const n = () => t.eval(() => __bv.GAME.cps.length), crash = async () => { await t.needs(() => __bv.GAME.S.dead, 9000, 'no crash without jumping'); await t.until(() => !__bv.GAME.S.dead, 2000); return t.eval(() => __bv.GAME.S.x); };
      await t.press('.lv .acts .btn.alt'); await t.needs(() => __bv.GAME.S.x > 36, 12000, 'the run does not go on'); const auto = await n(); await t.key('z', 30); const [x, k] = await t.eval(() => [__bv.GAME.cps[__bv.GAME.cps.length - 1].x, __bv.GAME.cps.length]); t.same(k, auto + 1, 'checkpoints after Z'); near(t, x, 36.5, 1.5, 'where Z put it'); const back = await crash(); near(t, back, x, 1.5, 'where the next try starts');
      await t.eval(() => { __bv.GAME.cps = __bv.GAME.cps.slice(-2); }); await t.key('x', 30); const left = await t.eval(() => __bv.GAME.cps.map(c => c.x)); t.check(left.length === 1 && left[0] < x - 1, 'the checkpoints after X: ' + left.map(x => x.toFixed(1))); near(t, await crash(), left[0], 1.5, 'where the try after X starts');
      await nearEnd(t, 1.5); await results(t); const s = await save(t); t.same([s.a, s.b, s.c, s.k, s.t, s.pb], [0, 0, 0, 0, 0, 100], 'attempts, best, clears, discs, best time and practice best after finishing in practice'); await t.press('#resMenu'); t.check(!/Cleared/.test(await t.text('.lv .pc')), 'the menu calls the level cleared: ' + await t.text('.lv .pc'));
    },
    [LAST]: async t => {
      await play(t); await nearEnd(t, 1.5); await t.needs(() => __bv.GAME.won, 4000, 'the end of the level is not the end'); await t.run(200); await t.key('Escape'); await t.run(1200); if (await t.eval(() => !document.querySelector('#pause').hidden)) await t.press('#resume'); await t.needs(() => !document.querySelector('#results').hidden, 6000, 'no results after going on from a pause at the end');
    },
    [ALL]: async t => {
      const n = await t.eval(() => __bv.BV.LEVELS.length); t.check(n > 5, `there are only ${n} levels`);   // the game's own solver looks for a way, and that way is then played: on a miss it looks again, wider
      for (let i = 0; i < n; i++) { const [far, won] = await t.eval(i => { const { BV } = __bv, L = BV.compile(BV.LEVELS[i]), way = [80, 500].reduce((p, cap) => (p && p.ok ? p : BV.solve(L, { every: 16, cap })), null); return [way.ok ? 100 : Math.floor(way.bestX / L.endX * 100), way.ok && __bv.runFake(i, way.inputs, 60).won]; }, i); t.need(won, `level ${i + 1}: ${far < 100 ? `no way past ${far}%` : 'the way through it does not end it'}`); }
      await t.load(true); t.same(await t.eval(() => [...document.querySelectorAll('.lv .bar i')].map(e => e.style.width)), Array(n).fill('100%'), 'how far each level is on the menu');
    },
    [DISCS]: async t => {
      const n = await t.eval(() => __bv.BV.LEVELS.length);   // the same solver, giving up on a way as soon as it has gone past a disc without it
      for (let i = 0; i < n; i++) { const [x, all, got] = await t.eval(i => { const { BV } = __bv, L = BV.compile(BV.LEVELS[i]), way = BV.solve(L, { every: 16, cap: 500, keys: true, prune: S => L.keys.some((k, j) => S.x > k.x + 2 && !(S.keys >> j & 1)) }), run = way.ok && __bv.runFake(i, way.inputs, 60); return [Math.round(way.bestX), L.keys.length, run && run.won ? run.keys : -1]; }, i); t.same(all, 3, `how many discs level ${i + 1} has`); t.need(got === 7, `level ${i + 1}: ${got < 0 ? `no way with every disc past ${x}` : `the way with every disc took only ${got} of 7`}`); }
    },
    [PARTS]: async t => {
      await built(t, [['c', 0, 300, 9], ['p', 20.5, 0, 0, 1], ['p', 44.5, 0, 0, 1], ['r', 47.5, 3.4, 0], ['p', 68.5, 0, 0, 1], ['r', 71.5, 3.4, 0], ['g', 92, 's', 2], ['g', 108, 's', 1], ['g', 116, 'z', 1], ['g', 132, 'z', 0], ['g', 140, 'g', -1], ['g', 156, 'g', 1]]);
      await t.eval(() => { window.__way = []; const f = () => { const { x, y, n } = __bv.GAME.S; __way.push([x, y, n]); requestAnimationFrame(f); }; f(); }); for (const x of [6, 70.8, 118]) { await at(t, x, 'in a level with nothing to run into'); await t.key(' ', 50); } await at(t, 170, 'in a level with nothing to run into');
      const top = (a, b) => t.eval(([a, b]) => Math.max(...__way.filter(p => p[0] > a && p[0] < b).map(p => p[1])), [a, b]), speed = (a, b) => t.eval(([a, b]) => { const w = __way.filter(p => p[0] > a && p[0] < b), z = w[w.length - 1]; return (z[0] - w[0][0]) / (z[2] - w[0][2]); }, [a, b]), hop = await top(5, 12), pad = await top(19, 27);
      t.check(pad > hop + 0.8, `a hop goes to ${hop.toFixed(1)}, a pad without a press to ${pad.toFixed(1)}`); near(t, await top(44, 56), pad, 0.1, 'how high it goes past a ring without a press'); t.check(await top(68, 82) > pad + 1.2, `past a ring with a press it goes to ${(await top(68, 82)).toFixed(1)}, without one to ${pad.toFixed(1)}`);
      near(t, await speed(94, 106) / await speed(80, 90), await t.eval(() => __bv.BV.SPEEDS[2] / __bv.BV.SPEEDS[1]), 0.03, 'how many times as fast it is after the gate for Fast'); near(t, await speed(110, 130), await speed(80, 90), 0.001, 'the speed after the gate back to Normal'); t.check(await top(117, 125) < hop - 0.5, `small, a hop goes to ${(await top(117, 125)).toFixed(1)}, full size to ${hop.toFixed(1)}`);
      t.check(await top(148, 155) > 8 && await top(164, 170) < 1, `upside down it is at ${(await top(148, 155)).toFixed(1)} (the ceiling is at 9), the right way up again at ${(await top(164, 170)).toFixed(1)}`);
    },
    [BLOCKS]: async t => {
      await built(t, [['b', 24, 0, 6, 1], ['h', 44, 4.4]]); const S = () => t.eval(() => [__bv.GAME.S.x, __bv.GAME.S.y, __bv.GAME.S.grounded]), dead = async words => { await t.needs(() => __bv.GAME.S.dead, 9000, words); const [x] = await S(); await t.until(() => !__bv.GAME.S.dead, 1000); return x; }, up = async x => { await at(t, x, 'on the way to the next jump'); await t.key(' ', 50); };
      near(t, await dead('running into the side of a block did nothing'), 23.6, 0.5, 'where the block ended the first attempt'); await up(21.5); await at(t, 27, 'on top of the block'); const [, y, on] = await S(); t.check(on && y > 1 && y < 1.6, `on a block one high it is at ${y.toFixed(1)}`); const x = await dead('the hole did nothing'); t.check(x > 44 && x < 49, `the hole is from 44 to 48.4, the second attempt ended at ${x.toFixed(1)}`);
      await up(21.5); await up(44.1); await at(t, 52, 'in the hole it had jumped over'); await nearEnd(t, 24); await t.key(' ', 50); await t.run(900); await t.key(' ', 50); await results(t); const secs = await t.eval(() => Math.floor(__bv.GAME.S.n / __bv.BV.HZ)); t.check(secs > 55, `the level took ${secs} s`); t.same([await t.text('#rAtt'), await t.text('#rJumps'), await t.text('#rTime')], ['3', '2', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`], 'attempts, jumps (since the last attempt was moved near the end) and time on the results');
    },
    [SETTINGS]: async t => {
      const all = () => t.eval(() => [...['sMv', 'sSv', 'sLat'].map(id => +document.getElementById(id).value), ...['sFx', 'sHb'].map(id => document.querySelector(`#${id} [aria-pressed=true]`).dataset.v), document.body.classList.contains('calm')]), opened = async () => { await t.press('#setBtn'); return all(); };
      const was = await opened(), want = [was[0] - 40, was[1] - 30, was[2] - 85, '1', '0', true]; t.same([was[3], was[5]], ['0', false], 'Reduced effects before anything was set'); for (const [id, v] of [['sMv', want[0]], ['sSv', want[1]], ['sLat', want[2]]]) await t.page.fill('#' + id, String(v)); await t.press('#sFx [data-v="1"]'); await t.press('#sHb [data-v="0"]'); await t.press('#setDone');
      await t.load(true); t.same(await opened(), want, 'music, effects, delay, Reduced effects, hit boxes and still lights after opening the game again'); await t.press('#setDone'); await play(t); await t.run(300); await t.key('Escape'); t.same(await t.eval(() => +document.getElementById('pMv').value), want[0], 'the music in the pause card'); await t.page.fill('#pMv', '12'); await t.load(true); want[0] = 12; t.same(await opened(), want, 'the same after the music was changed in the pause card');
    },
    [LEFT]: async t => {
      const pct = () => t.eval(() => __bv.BV.progress(__bv.GAME.L, __bv.GAME.S)), got = async () => { const l = await t.eval(() => (JSON.parse(localStorage['beatvault:save'] || '{"lv":{}}').lv['first-fold'] || {})); return [l.b || 0, l.a || 0]; };
      let n = 0, p = 0, far = 60; const out = async () => { const was = p; await play(t); await bot(t, far); far += 12; p = await pct(); t.need(p > was, `it got to ${p}%, no further than the ${was}% before`); };
      for (const [btn, words] of [['#quit', 'Back to levels'], ['#restartBtn', 'Restart'], ['#pracBtn', 'Practice']]) { if (btn !== '#quit') await t.load(); await out(); n++; await t.key('Escape'); await t.press(btn); await t.run(200); t.same(await got(), [p, n], `the best percent and the attempts after ${words} in the pause card`); }
      await t.load(); await out(); await t.eval(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; }); t.same(await got(), [p, n], 'the best percent and the attempts with the page put away');
      await t.load(); await out(); await t.eval(() => dispatchEvent(new Event('pagehide'))); t.same(await got(), [p, n], 'the best percent and the attempts with the page closed');
      await t.key('r'); await t.run(100); t.same(await got(), [p, n + 1], 'the best percent and the attempts after the page came back and the same run ended');
    },
    [HOLE]: async t => {
      await play(t); const [x, w, end] = await t.eval(() => [...__bv.GAME.meta.d.o.find(a => a[0] === 'h').slice(1), __bv.GAME.L.endX]); await nearEnd(t, end - x + 4); t.check(!await over(t, x + w + 1), 'First Fold goes on past its first hole without a jump');
    },
    [SIDES]: async t => { await built(t, [['b', 24, 0, 6, 4]]); await at(t, 21.5, 'on an empty floor'); await t.key(' ', 50); t.check(!await over(t, 26), `a hop into the side of a wall four high ends on top of it, at ${await t.eval(() => __bv.GAME.S.y.toFixed(1))}`); },
  },
  breaks: [
    { name: 'leaving from the pause card forgets the best', find: 'if (more) r[k] = pct;', put: '', test: LEFT },
    { name: 'closing the page forgets the best', find: "addEventListener('pagehide', function () { keepRun(false); });", put: '', test: LEFT },
    { name: 'putting the page away counts an attempt', find: 'if (document.hidden) { keepRun(false);', put: 'if (document.hidden) { keepRun(true);', test: LEFT },
    { name: 'you roll over a hole', find: 'if (s.floor && pt > 0.25) continue;', put: 'if (s.floor) { S.y = s.y1 + hs; S.vy = 0; S.grounded = true; continue; }', test: HOLE },
    { name: 'a hop into the side of a wall lifts you on top', find: "if (px + hs <= s.x0 && Math.min(pt, pb) > Math.max(0.25, hs)) { die(S, 'wall'); return; }   // met", put: '// met', test: SIDES },
    { name: 'a disc over a wall too high to clear with it', find: '................\n................\n.k..............\n................\n.....#..........\n.....#..........\n..p..#', put: '................\n.k..............\n................\n.....#..........\n.....#..........\n.....#..........\n..p..#', test: DISCS },
    { name: 'rings do nothing', find: 'if (fresh && s.id !== S.lastRing', put: 'if (false && s.id !== S.lastRing', test: ALL },
    { name: 'the end of a level comes too late', find: 'if (S.x >= L.endX) S.won = 1;', put: 'if (S.x >= L.endX + 1e4) S.won = 1;', test: ALL },
    { name: 'pads do nothing', find: 'else { S.vy = s.up * k.padV; if', put: 'else { if', test: PARTS },
    { name: 'rings need no press', find: 'if (fresh && s.id !== S.lastRing', put: 'if (s.id !== S.lastRing', test: PARTS },
    { name: 'speed gates do nothing', find: 'S.sp = G.val; S.vx = UPB * SPEEDS[G.val] * L.bps;', put: 'S.sp = G.val;', test: PARTS },
    { name: 'gravity gates do nothing', find: 'if (S.gs !== G.val) { S.gs = G.val;', put: 'if (S.gs !== G.val) {', test: PARTS },
    { name: 'size gates do nothing', find: 'setForm(L, S, S.f, G.val ? 1 : 0);', put: '{}', test: PARTS },
    { name: 'the side of a block is soft', find: "{ die(S, 'wall'); return; }", put: '{}', test: BLOCKS },
    { name: 'holes are only drawn', find: 'L.holes.push([a[1], a[1] + a[2]]);', put: '{}', test: BLOCKS },
    { name: 'the results always say one attempt', find: "$('rAtt').textContent = info.att;", put: "$('rAtt').textContent = 1;", test: BLOCKS },
    { name: 'the settings are forgotten', find: "var SET = load('beatvault:set', ", put: "var SET = (function (k, d) { return d; })('beatvault:set', ", test: SETTINGS },
    { name: 'the music in the pause card is not kept', find: "+$(id).value; setVolumes(); store('beatvault:set', SET); }); });\n", put: '+$(id).value; setVolumes(); }); });\n', test: SETTINGS },
    { name: 'a pause between the end and the results', find: "if (GAME.state !== 'play' || GAME.won) return;   //", put: "if (GAME.state !== 'play') return;   //", test: LAST },
    { name: 'sparks do nothing', find: "s.r * 0.78)) { die(S, 'burr'); return; } }", put: 's.r * 0.78)) { } }', test: 'a spark ends the attempt, a jump carries you over it' },
    { name: 'jumps are too low', find: 'S.vy = gs * k.v0; S.grounded = false; S.coy = 0; S.pressUsed = true; S.jumps++; }\n      S.vy -= gs * k.g * DT;\n    } else if (f === \'spring\')', put: 'S.vy = gs * k.v0 * 0.4; S.grounded = false; S.coy = 0; S.pressUsed = true; S.jumps++; }\n      S.vy -= gs * k.g * DT;\n    } else if (f === \'spring\')', test: 'a spark ends the attempt, a jump carries you over it' },
    { name: 'clears are not counted', find: 'r.c = (r.c || 0) + 1;', put: '', test: 'the end of a level clears it, with its disc, for good' },
    { name: 'discs are not kept', find: 'r.k = (r.k || 0) | S.keys;', put: '', test: 'the end of a level clears it, with its disc, for good' },
    { name: 'practice starts at the beginning again', find: 'if (GAME.cps.length) return BV.clone', put: 'if (false) return BV.clone', test: 'practice goes on from the last checkpoint and is kept apart' },
    { name: 'levels made here are not kept', find: "function storeEdit() { store('beatvault:edit', EDIT); }", put: 'function storeEdit() {}', test: 'a level code opens, plays and is kept' },
    { name: 'the pause does not stop the run', find: "GAME.state = 'paused'; musicStop();", put: 'musicStop();' },
    { name: 'nothing is saved', find: "function saveAll() { store('beatvault:save', SAVE); }", put: 'function saveAll() {}' },
    { name: 'Undo does nothing', find: 'ED.cur.o = JSON.parse(ED.undo.pop()); edChanged();', put: 'ED.undo.pop(); edChanged();', test: 'a level you build: pieces where you click, Undo, and a code only for what you have cleared' },
    { name: 'a changed level stays verified', find: 'return e.vf && e.vf === contentHash(e);', put: 'return !!e.vf;', test: 'a level you build: pieces where you click, Undo, and a code only for what you have cleared' },
    { name: 'a level has a code before it was cleared', find: 'if (!verified(e)) { $(', put: 'if (false) { $(', test: 'a level you build: pieces where you click, Undo, and a code only for what you have cleared' },
    { name: 'Float goes down while held', find: 'S.vy += (S.held ? gs : -gs) * k.acc * DT;', put: 'S.vy += (S.held ? -gs : gs) * k.acc * DT;', test: 'Float, Flip, Zigzag and Pogo each answer the button in their own way' },
    { name: 'Flip only hops', find: 'if (canJump && fresh) { S.gs = -gs; gs = S.gs; S.vy', put: 'if (canJump && fresh) { S.vy', test: 'Float, Flip, Zigzag and Pogo each answer the button in their own way' },
    { name: 'Pogo jumps the same however long you hold', find: '(S.jh ? k.gHold : k.g)', put: 'k.g', test: 'Float, Flip, Zigzag and Pogo each answer the button in their own way' },
    { name: 'the discs of the last run replace the others', find: '(r.k || 0) | S.keys;', put: 'S.keys;', test: 'discs of several runs add up, a later crash takes nothing away, and Next level goes on' },
    { name: 'the last attempt is the best', find: 'if (pct > r.b) { r.b = pct;', put: 'if (pct) { r.b = pct;', test: 'discs of several runs add up, a later crash takes nothing away, and Next level goes on' },
    { name: 'Next level plays the same one', find: 'startLevel(levelMeta(GAME.meta.i + 1));', put: 'startLevel(levelMeta(GAME.meta.i));', test: 'discs of several runs add up, a later crash takes nothing away, and Next level goes on' },
    { name: 'X does not take the checkpoint back', find: 'GAME.cps.pop(); sfx', put: 'sfx', test: 'in practice Z puts a checkpoint and X takes it back, and the end of it is not a clear' },
    { name: 'finishing in practice is a clear', find: "if (GAME.mode === 'play') {\n      r.a = (r.a || 0) + 1; r.b = 100;", put: "if (GAME.mode !== 'verify') {\n      r.a = (r.a || 0) + 1; r.b = 100;", test: 'in practice Z puts a checkpoint and X takes it back, and the end of it is not a clear' },
  ],
};
