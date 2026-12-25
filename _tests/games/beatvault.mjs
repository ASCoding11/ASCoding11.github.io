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
  },
  breaks: [
    { name: 'sparks do nothing', find: "s.r * 0.78)) { die(S, 'burr'); return; } }", put: 's.r * 0.78)) { } }', test: 'a spark ends the attempt, a jump carries you over it' },
    { name: 'jumps are too low', find: 'S.vy = gs * k.v0; S.grounded = false; S.coy = 0; S.pressUsed = true; S.jumps++; }\n      S.vy -= gs * k.g * DT;\n    } else if (f === \'spring\')', put: 'S.vy = gs * k.v0 * 0.4; S.grounded = false; S.coy = 0; S.pressUsed = true; S.jumps++; }\n      S.vy -= gs * k.g * DT;\n    } else if (f === \'spring\')', test: 'a spark ends the attempt, a jump carries you over it' },
    { name: 'clears are not counted', find: 'r.c = (r.c || 0) + 1;', put: '', test: 'the end of a level clears it, with its disc, for good' },
    { name: 'discs are not kept', find: 'r.k = (r.k || 0) | S.keys;', put: '', test: 'the end of a level clears it, with its disc, for good' },
    { name: 'practice starts at the beginning again', find: 'if (GAME.cps.length) return BV.clone', put: 'if (false) return BV.clone', test: 'practice goes on from the last checkpoint and is kept apart' },
    { name: 'levels made here are not kept', find: "function storeEdit() { store('beatvault:edit', EDIT); }", put: 'function storeEdit() {}', test: 'a level code opens, plays and is kept' },
    { name: 'the pause does not stop the run', find: "GAME.state = 'paused'; musicStop();", put: 'musicStop();' },
    { name: 'nothing is saved', find: "function saveAll() { store('beatvault:save', SAVE); }", put: 'function saveAll() {}' },
  ],
};
