// Flip Rider: one button, the gas on the ground and a backflip in the air
const hold = async (t, ms) => { if (t.touch) await t.drag(195, 480, 195, 480, ms); else await t.key(' ', ms); };
const level1 = async t => { await t.press('#mLevels'); await t.press('#lvList .lv'); }, save = t => t.eval(() => JSON.parse(localStorage['flipline:save']));
// the bike as if it had ridden here: the game's own bot rides the level up to just before the finish
const nearFinish = async t => { await hold(t, 100); await t.eval(() => { const { FL, G } = __fl, r = FL.botRun(G.tr, { toX: G.tr.finish - 14 }); G.s = r.s; Object.assign(G.prev, { x: r.s.x, y: r.s.y, a: r.s.a, t: r.s.t }); G.toggles = r.toggles; }); };
const crash = async t => { await t.page.keyboard.down(' '); await t.needs(() => __fl.G.s.crash, 30000, 'holding the button all the way never crashed'); await t.page.keyboard.up(' '); };
// over the finish of this level: `late` seconds behind the bot, with `flips` landed on the way
const ride = async (t, late, flips) => {
  await nearFinish(t); await t.eval(([late, flips]) => { const s = __fl.G.s; s.t += late; s.st.flips = flips; }, [late, flips]); await t.page.keyboard.down(' '); await t.needs(() => __fl.G.s.done, 5000, 'the bike did not get over the finish'); await t.page.keyboard.up(' ');
  await t.needs(() => !document.querySelector('#results').hidden, 3000, 'no results at the finish'); return t.eval(() => __fl.G.s.t);
};
// thrown up at `up` m/s: hold, and let go in the frame the game's own physics says ends in this many flips and a landing that is clean, sloppy or (no word) either
const trick = async (t, up, flips, how) => {
  await t.eval(up => { __fl.G.s.vy = up; }, up); const was = await t.eval(() => __fl.G.s.st.landed); let go = false; await t.page.keyboard.down(' ');
  for (let i = 0; i < 400 && !go; i++) { await t.run(1000 / 60); go = await t.eval(([n, how]) => { const { FL, G } = __fl, s = FL.clone(G.s), a = { ...s.st }; s.ev = []; for (let i = 0; i < 2400 && !s.crash && s.st.landed === a.landed; i++) FL.step(G.tr, s, false, 0); return !s.crash && s.st.landed > a.landed && s.st.flips - a.flips === n && (!how || (s.st.sloppy === a.sloppy) === (how === 'clean')); }, [flips, how]); }
  await t.page.keyboard.up(' '); t.need(go, `no way to land ${flips} flips (${how || 'any landing'}) thrown up at ${up} m/s`); t.need(await t.until(was => __fl.G.s.st.landed > was || __fl.G.s.crash, 9000, was), 'the bike never landed'); t.need(!await t.eval(() => __fl.G.s.crash), 'the bike crashed: ' + await t.eval(() => __fl.G.s.crash));
};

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
    'a level keeps your best time and every medal, and your best run rides along': async t => {
      await level1(t); await ride(t, 0, 0); await t.press('#resBtns .teal'); const L = await t.eval(() => ({ ...__fl.G.L, i: __fl.G.lvIndex })), rec = async () => { const r = (await save(t)).lv[L.id]; return [r.m, r.t]; }; t.same(L.i, 1, 'the level after Next level (from 0)');
      const near = (a, b) => Math.abs(a - b) < 0.02, late = await ride(t, L.t, L.f); let [m, best] = await rec(); t.same(m, 3, 'medals (1 finish, 2 flips, 4 time) for all the flips, too late'); t.check(near(best, late), `the time saved is ${best}, the ride took ${late.toFixed(2)}`);
      await t.press('#resBtns .btn'); const quick = await ride(t, 0, 0); [m, best] = await rec(); t.check(quick < L.t, 'the bot was too late for the medal'); t.same(m, 7, 'medals after a quick ride without a flip'); t.check(near(best, quick), `the best time is ${best} after a quicker ride of ${quick.toFixed(2)}`);
      await t.press('#resBtns .btn'); await ride(t, L.t, 0); t.same(await rec(), [7, best], 'medals and best time after a slower ride');
      await t.load(true); await t.press('#mLevels'); t.same(await t.eval(() => document.querySelectorAll('#lvList .lv')[1].querySelectorAll('.medal.on').length), 3, 'medals lit on the list after opening the game again'); await t.eval(() => document.querySelectorAll('#lvList .lv')[1].scrollIntoView()); await t.press('#lvList .lv:nth-child(2)');
      await hold(t, 60); await t.run(3500); const g = await t.eval(() => { const { G } = __fl; return G.gs && [G.gs.x - G.tr.start, G.s.x - G.tr.start]; }); t.check(g && g[0] > g[1] + 20, 'your best run does not ride along: ' + (g ? `it is ${g[0].toFixed(0)} m on, you ${g[1].toFixed(0)}` : 'there is none'));
    },
    'the Daily run is one course all day, with a best of its own that starts again the next day': { spec: { flags: { 'flipline:save': JSON.stringify({ v: 1, best: { dist: 7, score: 7 }, daily: { d: '2026-12-19', dist: 9876, score: 9876, plays: 4 } }) } }, test: async t => {
      const course = () => t.eval(() => { const tr = __fl.G.tr; return JSON.stringify([tr.hz.slice(0, 6).map(h => [h.k, h.x0]), tr.lips.slice(0, 12), tr.coins.slice(0, 12)]); }), num = async s => +(await t.text(s)).replace(/\D/g, ''); t.check(!(await t.text('#mDailyS')).replace(/\D/g, '').includes('9876'), 'the menu shows yesterday\'s best as today\'s');
      await t.press('#mDaily'); const today = await course(); await crash(t); await t.needs(() => !document.querySelector('#results').hidden, 3000, 'no results after a crash'); const d = await t.eval(() => Math.floor(__fl.G.s.dist)), s = await save(t); t.check(d > 10, `rode ${d} m`); t.same([s.daily.dist, s.daily.plays, s.best.dist], [d, 1, 7], 'today\'s best, rides today, and the best in Endless'); t.same(await num('#resSub'), d, 'today\'s best on the results');
      await t.press('#resBtns .btn'); t.check(await course() === today, 'the second go has another course'); await hold(t, 200); await t.eval(() => { __fl.G.s.y -= 60; }); await t.needs(() => !document.querySelector('#results').hidden, 4000, 'no results after a fall'); t.same((await save(t)).daily.dist, d, 'today\'s best after a shorter ride');
      await t.load(true); t.same(await num('#mDailyS'), d, 'today\'s best on the menu after opening the game again'); await t.press('#mDaily'); t.check(await course() === today, 'after opening the game again it is another course'); await t.key('Escape'); await t.press('#pMenu'); await t.press('#mEndless'); t.check(await course() !== today, 'Endless is the same course as the Daily run');
    } },
    'four flips in one jump win a secret bike, and it is yours to ride from then on': async t => {
      const garage = async () => { await t.press('#mGarage'); return t.eval(() => __fl.VEH.map((v, i) => [v, document.querySelectorAll('#shop .item')[i]]).filter(([v]) => v.feat).map(([v, e]) => [v.feat, e.querySelector('button').disabled, e.classList.contains('sel')])); }; t.same(await garage(), [['quad', true, false], ['noflip', true, false], ['all', true, false]], 'the secret bikes (locked, ridden) at first'); await t.press('#garage [data-back]');
      await level1(t); await hold(t, 100); await trick(t, 28, 4); await crash(t); await t.needs(() => !document.querySelector('#results').hidden, 3000, 'no results after a crash'); await t.press('#resBtns .btn:last-child'); t.same(await garage(), [['quad', false, false], ['noflip', true, false], ['all', true, false]], 'the secret bikes after four flips');
      const n = await t.eval(() => __fl.VEH.findIndex(v => v.feat === 'quad') + 1); await t.press(`#shop .item:nth-child(${n}) button`); await t.load(true); t.same(await garage(), [['quad', true, true], ['noflip', true, false], ['all', true, false]], 'the secret bikes after choosing it and opening the game again'); t.same(await t.eval(() => __fl.VEH.find(v => v.id === __fl.save.veh).feat), 'quad', 'the bike you ride');
    },
    'a loop raises the multiplier for what comes after it, and a sloppy landing halves that': async t => {
      const now = () => t.eval(() => { const s = __fl.G.s; return { rm: s.rm, ts: s.ts, combo: s.combo, loops: s.loops, coins: s.coins, gems: s.gems, x: s.x }; });
      await level1(t); await hold(t, 100); await t.eval(() => { const { FL, G } = __fl; G.s = FL.botRun(G.tr, { toX: G.tr.loops[0].x0 - 6 }).s; G.s.rm = 1; Object.assign(G.prev, { x: G.s.x, y: G.s.y, a: G.s.a, t: G.s.t }); }); await t.page.keyboard.down(' '); await t.needs(() => __fl.G.s.loops, 6000, 'the bike did not get round the loop'); await t.page.keyboard.up(' '); await t.run(50); const a = await now(); t.check(a.rm > 1.2, `the multiplier after a loop is ${a.rm}`); t.check(a.gems > 3, `gems picked up in the loop: ${a.gems}`); t.same(await t.text('#hudMultV'), '×' + Math.round(a.rm * 10) / 10, 'the badge');
      // the same clean flip off the flat at the start, first at ×1 and then at what the loop left; then a sloppy one
      const spot = rm => t.eval(rm => { const { FL, G } = __fl, s = G.s; s.x = s.maxX = G.tr.start + 2; s.y = FL.gTop(G.tr, s.x) + 0.6; s.vx = 4; s.vy = s.w = s.a = s.rot = s.combo = s.mulT = s.stall = 0; s.pend = null; s.jump = false; s.rm = rm; }, rm), flip = async (rm, how) => { await spot(rm); await t.run(400); const a = await now(); await trick(t, 9, 1, how); const b = await now(); return { pts: b.ts - a.ts, from: a.rm, to: b.rm }; };
      const one = await flip(1, 'clean'), more = await flip(a.rm, 'clean'); t.check(one.pts > 0 && Math.abs(more.pts / one.pts - more.from) < 0.05, `the same flip gives ${one.pts} at ×1 and ${more.pts} at ×${more.from}`); t.check(more.to > more.from, `a clean flip left the multiplier at ×${more.to}, it was ×${more.from}`);
      const bad = await flip(3, 'sloppy'); t.check(Math.abs(bad.to - 2) < 0.02, `after a sloppy landing the multiplier is ×${bad.to}, it was ×${bad.from}`);
    },
  },
  breaks: [
    { name: 'flips are not counted', find: 's.st.flips+=n;', put: '', test: 'a backflip scores, and letting go too late crashes' },
    { name: 'a flip gives half', find: 'pts+=100*n*(n+1)/2', put: 'pts+=50*n*(n+1)/2', test: 'a backflip scores, and letting go too late crashes' },
    { name: 'medals are not kept', find: 'rec.m=m;medals=m;', put: 'medals=m;', test: 'finishing a level gives medals and coins and opens the next' },
    { name: 'a finish gives no coins', find: 'save.coins+=earned;', put: '', test: 'finishing a level gives medals and coins and opens the next' },
    { name: 'a shorter ride replaces the best', find: 'if(sum.dist>save.best.dist){', put: 'if(true){', test: 'Endless keeps the longest ride' },
    { name: 'a slower ride replaces the best time', find: 'if(!rec.t||s.t<rec.t||rec.gv!==4){', put: 'if(true){', test: 'a level keeps your best time and every medal, and your best run rides along' },
    { name: 'a ride takes away medals', find: 'let m=old|1;', put: 'let m=1;', test: 'a level keeps your best time and every medal, and your best run rides along' },
    { name: 'the best run is not kept', find: 'rec.g=G.toggles.slice(0,6000);', put: 'rec.g=[];', test: 'a level keeps your best time and every medal, and your best run rides along' },
    { name: 'yesterday\'s best stays', find: 'if(save.daily.d!==d)save.daily={d,dist:0,score:0,plays:0};', put: 'save.daily.d=d;', test: 'the Daily run is one course all day, with a best of its own that starts again the next day' },
    { name: 'every Daily run is another course', find: 'G.seed=FL.dailySeed();', put: 'G.seed=(Math.random()*1e9)>>>0;', test: 'the Daily run is one course all day, with a best of its own that starts again the next day' },
    { name: 'the Daily run counts as Endless', find: "if(G.mode==='endless'){if(sum.dist>save.best.dist)", put: "if(G.mode!=='level'){if(sum.dist>save.best.dist)", test: 'the Daily run is one course all day, with a best of its own that starts again the next day' },
    { name: 'four flips are not noticed', find: 'if(e.n>=4){save.feat.quad=1}', put: '', test: 'four flips in one jump win a secret bike, and it is yours to ride from then on' },
    { name: 'the bike you choose is not kept', find: "if(garTab==='veh')save.veh=it.id;", put: "if(garTab==='veh');", test: 'four flips in one jump win a secret bike, and it is yours to ride from then on' },
    { name: 'a loop does not raise the multiplier', find: 'rmAdd(s,P.RM_LOOP*(L.R>=5.5?2:1));', put: '', test: 'a loop raises the multiplier for what comes after it, and a sloppy landing halves that' },
    { name: 'tricks are not multiplied', find: 'pts=Math.round(pts*mult*(x2?2:1)*rm0);', put: 'pts=Math.round(pts*mult*(x2?2:1));', test: 'a loop raises the multiplier for what comes after it, and a sloppy landing halves that' },
    { name: 'a sloppy landing costs nothing', find: 's.rm=Math.round((1+(s.rm-1)*P.RM_SLOP)*100)/100', put: '', test: 'a loop raises the multiplier for what comes after it, and a sloppy landing halves that' },
    { name: 'the pause does not stop the bike', find: 'if(!G.paused&&G.s&&!G.manual){', put: 'if(G.s&&!G.manual){' },
    { name: 'nothing is saved', find: 'function persist(){store.set(SAVE_KEY,JSON.stringify(save))}', put: 'function persist(){}' },
    { name: 'the results are off the screen', find: '</head>', put: '<style>#resBtns{position:relative;left:900px}</style></head>', size: 'phone' },
  ],
};
