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
const LAST = 'a pause just after the end of a level does not lose the results';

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
  },
  breaks: [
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
