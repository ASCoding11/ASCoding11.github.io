// Flip Rider: one button, the gas on the ground and a backflip in the air
const hold = async (t, ms) => { if (t.touch) await t.drag(195, 480, 195, 480, ms); else await t.key(' ', ms); };
const level1 = async t => { await t.press('#mLevels'); await t.press('#lvList .lv'); }, save = t => t.eval(() => JSON.parse(localStorage['flipline:save']));
// the bike as if it had ridden here: the game's own bot rides the level up to just before the finish
const nearFinish = async t => { await hold(t, 100); await t.eval(() => { const { FL, G } = __fl, r = FL.botRun(G.tr, { toX: G.tr.finish - 14 }); G.s = r.s; Object.assign(G.prev, { x: r.s.x, y: r.s.y, a: r.s.a, t: r.s.t }); G.toggles = r.toggles; }); };
const crash = async t => { await t.page.keyboard.down(' '); await t.needs(() => __fl.G.s.crash, 30000, 'holding the button all the way never crashed'); await t.page.keyboard.up(' '); };

export default {
  ready: () => window.__fl,
  start: level1,
  playing: () => /level|endless/.test(__fl.G.mode) && !__fl.G.paused && !__fl.G.shown && !__fl.G.s.crash, now: () => [__fl.G.s.x.toFixed(2), __fl.G.phase],
  play: async t => { await hold(t, 450); await t.run(500); await hold(t, 200); await t.run(500); },
  pause: t => (t.touch ? t.press('#pauseBtn') : t.key('Escape')), paused: () => __fl.G.paused && !document.querySelector('#pause').hidden, resume: t => t.press('#pResume'),
  more: async t => { await hold(t, 200); await t.run(300); },
  restart: async t => { await t.eval(() => { __fl.G.s.y -= 60; }); await t.needs(() => !document.querySelector('#results').hidden, 4000, 'no results after a crash'); await t.fits('the results'); await t.press('#resBtns .btn'); },
  fresh: () => __fl.G.phase === 'ready' && __fl.G.s.st.flips === 0 && __fl.G.s.score === 0,
  saves: ['flipline:save'], saved: () => { const s = JSON.parse(localStorage['flipline:save']); return [s.coins, s.tot, s.lv, s.best]; },

  rules: {
    'a backflip scores, and letting go too late crashes': async t => {
      await level1(t); await hold(t, 300);
      // up in the air: hold, and let go in the frame the game's own physics says ends in one clean flip
      await t.eval(() => { __fl.G.s.y += 9; }); const ts = await t.eval(() => __fl.G.s.ts); await t.page.keyboard.down(' '); let go = false;
      for (let i = 0; i < 100 && !go; i++) { await t.run(1000 / 60); go = await t.eval(() => { const { FL, G } = __fl, s = FL.clone(G.s); s.ev = []; for (let i = 0; i < 900 && !s.crash && !s.st.flips; i++) FL.step(G.tr, s, false, 0); return s.st.cleanFlips === 1; }); }
      await t.page.keyboard.up(' '); t.need(go, 'no way to land one clean flip from 9 m up'); await t.until(() => __fl.G.s.st.flips || __fl.G.s.crash, 3000); const r = await t.eval(() => { const s = __fl.G.s; return { crash: s.crash, flips: s.st.flips, pts: s.ts, air: s.st.maxAir }; });
      t.same([!!r.crash, r.flips], [false, 1], 'crashed, flips'); t.same(r.pts - ts, 250 + Math.round(40 * Math.max(0, r.air - 1)), 'points for one clean flip (100, and 150 for the clean landing, more for long air)');
      await t.eval(() => { __fl.G.s.y += 4; }); await t.page.keyboard.down(' '); await t.needs(() => __fl.G.s.crash, 3000, 'landing upside down did not crash'); await t.page.keyboard.up(' '); await t.needs(() => !document.querySelector('#results').hidden, 3000, 'no results after a crash');
    },
    'finishing a level gives medals and coins and opens the next': async t => {
      await t.press('#mLevels'); t.same(await t.eval(() => [...document.querySelectorAll('#lvList .lv')].slice(0, 3).map(b => b.disabled)), [false, true, true], 'which of the first levels are locked at first'); await t.press('#lvList .lv'); await nearFinish(t); await t.page.keyboard.down(' ');
      await t.needs(() => __fl.G.s.done, 5000, 'the bike did not get over the finish'); await t.page.keyboard.up(' '); await t.needs(() => !document.querySelector('#results').hidden, 3000, 'no results at the finish'); t.same(await t.text('#resTitle'), 'Finished!', 'the results');
      const s = await save(t), id = await t.eval(() => [__fl.G.L.id, __fl.G.L.f, __fl.G.L.t, __fl.G.s.st.flips, __fl.G.s.t]), m = s.lv[id[0]].m; t.same(m, 1 + (id[3] >= id[1] ? 2 : 0) + (id[4] <= id[2] ? 4 : 0), `medals for ${id[3]} flips of ${id[1]} in ${id[4].toFixed(1)} s of ${id[2]}`); t.check(Math.abs(s.lv[id[0]].t - id[4]) < 0.02, 'the time saved'); const more = (await t.text('#resMore')).replace(/,/g, ''), run = +more.match(/[^(]\+(\d+) coins/)[1], done = [...more.matchAll(/Challenge done.*?\(\+(\d+) coins/g)].reduce((n, c) => n + +c[1], 0); t.check(run >= 30, `a first finish with two new medals paid ${run} coins`); t.same(s.coins, run + done, 'coins kept: what the results say, and the challenges');
      await t.load(true); t.same(+(await t.text('#menuCoins')), s.coins, 'coins on the menu after opening the game again'); await t.press('#mLevels'); t.same(await t.eval(() => [...document.querySelectorAll('#lvList .lv')].slice(0, 3).map(b => b.disabled)), [false, false, true], 'which of the first levels are locked after the first one');
    },
    'Endless keeps the longest ride': async t => {
      await t.press('#mEndless'); await crash(t); await t.needs(() => !document.querySelector('#results').hidden, 3000, 'no results after a crash'); const d = await t.eval(() => Math.floor(__fl.G.s.dist)); t.check(d > 10, `rode ${d} m`); t.same((await save(t)).best.dist, d, 'metres saved'); t.same(await t.text('#resSub'), `Endless · best ${d} m`, 'the best on the results');
      await t.press('#resBtns .btn'); await hold(t, 200); await t.eval(() => { __fl.G.s.y -= 60; }); await t.needs(() => !document.querySelector('#results').hidden, 4000, 'no results after a fall'); t.check(await t.eval(d => __fl.G.s.dist < d, d), 'the second ride went further'); await t.load(true); t.same(await t.text('#mEndlessS'), `best ${d} m`, 'the best on the menu after a shorter ride');
    },
  },
  breaks: [
    { name: 'flips are not counted', find: 's.st.flips+=n;', put: '', test: 'a backflip scores, and letting go too late crashes' },
    { name: 'a flip gives half', find: 'pts+=100*n*(n+1)/2', put: 'pts+=50*n*(n+1)/2', test: 'a backflip scores, and letting go too late crashes' },
    { name: 'medals are not kept', find: 'rec.m=m;medals=m;', put: 'medals=m;', test: 'finishing a level gives medals and coins and opens the next' },
    { name: 'a finish gives no coins', find: 'save.coins+=earned;', put: '', test: 'finishing a level gives medals and coins and opens the next' },
    { name: 'a shorter ride replaces the best', find: 'if(sum.dist>save.best.dist){', put: 'if(true){', test: 'Endless keeps the longest ride' },
    { name: 'the pause does not stop the bike', find: 'if(!G.paused&&G.s&&!G.manual){', put: 'if(G.s&&!G.manual){' },
    { name: 'nothing is saved', find: 'function persist(){store.set(SAVE_KEY,JSON.stringify(save))}', put: 'function persist(){}' },
    { name: 'the results are off the screen', find: '</head>', put: '<style>#resBtns{position:relative;left:900px}</style></head>', size: 'phone' },
  ],
};
