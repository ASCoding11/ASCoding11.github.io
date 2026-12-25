// Flood Crew
// stand at x, z and look at a point (ty metres above the ground there)
const face = (t, x, z, tx, tz, ty = 0) => t.eval(([x, z, tx, tz, ty]) => { const { pl, world } = __ew; pl.x = x; pl.z = z; pl.y = world.groundAt(x, z); pl.vy = 0; pl.ground = true; pl.yaw = Math.atan2(-(tx - x), -(tz - z)); pl.pitch = Math.atan2(world.groundAt(tx, tz) + ty - pl.y - 1.62, Math.hypot(tx - x, tz - z)); }, [x, z, tx, tz, ty]);
const click = async (t, ms = 40) => { await t.page.mouse.down(); await t.run(ms); await t.page.mouse.up(); await t.run(550); };
const save = (t, s) => t.eval(s => { localStorage['ebbwork:v1'] = JSON.stringify({ v: 1, coins: 0, gear: { rake: 1, bucket: 1, wrench: 1 }, load: ['rake', 'bucket', 'wrench'], tut: 1, seen: { storySaid: 1 }, set: { sens: 1, vol: 0.8, q: 'low', inv: 0 }, ...s }); }, s);
// push the leaves off the big drain; the water brings some back, so keep at it until the yard is all but dry
const rake = async t => { for (let i = 0; i < 40 && await t.eval(() => __ew.world.drains[0].clear <= 0.85); i++) { const a = i * 2.4; await face(t, 8 + 0.9 * Math.cos(a), 6.5 + 0.9 * Math.sin(a), 8, 6.5); await click(t); } t.need(await t.eval(() => __ew.world.drains[0].clear > 0.85), 'forty strokes of the rake left the leaves on the drain'); };
const drain = async t => { for (let i = 0; i < 16 && await t.eval(() => __ew.world.fraction() > 0.028); i++) { await t.key('1'); await rake(t); await t.eval(() => __ew.ff(8)); } };
const say = t => t.eval(() => (document.querySelector('#say').classList.contains('off') ? '' : document.querySelector('#say').textContent)), job = t => t.eval(() => __ew.state === 'play' && __ew.def.id);
// the yard with everything done: the leaves off the drains, nothing coming in, the water gone
const dryYard = async t => { await t.eval(() => { const w = __ew.world; __ew.pl.walked = 9; w.leaks.forEach(l => { l.on = false; l.fixed = true; }); w.debris.forEach(p => { p.x = 13; p.z = 12; }); w.S.d.fill(0.0005); }); await t.needs(() => __ew.state === 'result', 9000, 'a dry yard does not finish the job'); };
const YARD = { yard: { stars: 1, best: 200, n: 1, seen: 1 } };

export default {
  ready: () => window.__ew,
  start: t => t.press('#bStart'),
  playing: () => __ew.state === 'play', now: () => [__ew.world.t.toFixed(2), __ew.pl.x.toFixed(2), __ew.pl.z.toFixed(2), __ew.world.left.toFixed(3)],
  play: async t => { if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x, y - 40, 700); for (let i = 0; i < 3; i++) await t.press('#tUse', 500); } else { await t.page.mouse.click(683, 384); await t.key('w', 700); for (let i = 0; i < 3; i++) await click(t); } },
  pause: t => (t.touch ? t.press('#bPause') : t.key('p')), paused: () => __ew.state === 'pause' && !document.querySelector('#pause').hidden, resume: t => t.press('#bResume'),
  more: t => t.run(900),
  // finish the yard with the last puddles gone, and do it again
  restart: async t => { await dryYard(t); await t.fits('the results'); await t.press('#bAgain'); },
  fresh: () => __ew.def.id === 'yard' && __ew.world.t < 3 && __ew.world.fraction() > 0.95,
  saves: ['ebbwork:v1'], saved: () => { const s = JSON.parse(localStorage['ebbwork:v1']); return [s.coins, s.jobs, s.gear, s.load]; },

  rules: {
    'a save with a bad part in it still opens, and keeps the rest': async t => {
      const set = async v => { await t.eval(v => localStorage.setItem('ebbwork:v1', JSON.stringify(v)), v); await t.load(true); await t.press('#bStart'); await t.run(300); t.check(await t.eval(() => [__ew.pl.yaw, __ew.pl.pitch].every(Number.isFinite)), 'the view is broken'); await t.eval(() => __ew.save.tut = 1); return t.eval(() => __ew.save); };
      const jobs = { yard: { stars: 3, best: 80, n: 2, seen: 1 } };
      let p = await set({ v: 1, coins: 'x', gear: { rake: 1, bucket: 1, wrench: 1, rack: 1 }, load: 5, jobs: { ...jobs, chapel: null, kiln: [], metro: { stars: 'x', best: 40, n: 1 } }, set: { sens: { x: 1 }, vol: 'x', q: 7, inv: 1 } });
      t.same([p.coins, p.gear.rack, p.load, p.jobs.yard, 'chapel' in p.jobs, 'kiln' in p.jobs, p.jobs.metro.stars, p.jobs.metro.best], [0, 1, ['rake', 'bucket', 'wrench'], jobs.yard, false, false, 0, 40], 'the progress'); t.same([p.set.sens, p.set.vol, p.set.q, p.set.inv], [1, 0.8, 'auto', 1], 'the settings');
      p = await set({ v: 1, coins: 345, gear: { rake: 1, bucket: 1 }, load: ['rake', 'bucket'], jobs, set: { sens: 1.4, vol: 0, q: 'low', inv: 0 } }); t.same([p.coins, p.load, p.jobs.yard.stars, p.set.sens, p.set.vol, p.set.q], [345, ['rake', 'bucket'], 3, 1.4, 0, 'low'], 'a good save');
    },
    'Marlow Row: rake the drain, shut the tap, mend the joint, empty the puddle': { spec: { limit: 180 }, test: async t => {
      await t.press('#bStart'); t.same([await job(t), await t.eval(() => __ew.bar)], ['yard', ['rake']], 'a new player’s first job and tools'); t.check(/move/i.test(await say(t)), 'nobody says how to move: ' + await say(t)); await t.page.mouse.click(683, 384); await t.key('w', 1500); t.same(await say(t), 'Rake the leaves off the drain', 'after walking');
      await rake(t); await t.run(300); t.same(await say(t), 'Water is still coming in. Shut it off at the tap', 'after raking the drain');
      const f0 = await t.eval(() => __ew.world.fraction()); await t.eval(() => __ew.ff(8)); const f1 = await t.eval(() => __ew.world.fraction()); t.check(f1 < f0 - 0.02, `eight seconds with the drain clear: ${f0.toFixed(3)} to ${f1.toFixed(3)} of the water left`);
      await face(t, 18.4, 1.75, 17.02, 1.75, 0.95); await t.run(100); t.same(await t.text('#promptTx'), 'Hold E: shut the tap', 'the prompt at the tap'); await t.key('e', 1200); t.same([await t.eval(() => __ew.world.leaks[0].on), await say(t)], [false, 'Something is still dripping. Wrench: key 2'], 'the leak and the next line after the tap');
      await face(t, 11.25, 4.6, 11.25, 3.04, 0.95); await t.key('2'); await click(t, 1900); t.same([await t.eval(() => __ew.world.leaks[1].fixed), await say(t)], [true, 'One puddle has no way out. Bucket: key 3'], 'the joint and the next line after the wrench');
      await drain(t); t.same(await job(t), 'yard', 'the job before the last puddle is empty'); await t.key('3'); let got = 0;
      for (let i = 0; i < 24 && await job(t) === 'yard' && await say(t); i++) { const v = await t.eval(() => __ew.world.left); await face(t, 7, 12.9, 7, 14.2); await click(t); got += v - await t.eval(() => __ew.world.left); await face(t, 8, 8, 8, 6.7); await click(t); } t.check(got > 0.03, `the bucket took ${(got * 1000).toFixed(0)} litres`);
      await drain(t); await t.needs(() => __ew.state === 'result', 9000, 'the yard never came dry'); const [stars, secs] = await t.eval(() => [__ew.save.jobs.yard.stars, __ew.world.t]); t.same(stars, secs <= 150 ? 3 : secs <= 240 ? 2 : 1, `stars for ${secs.toFixed(0)} seconds`); const pay = Math.round(60 * (0.6 + 0.2 * stars));
      t.same([await t.text('#rTitle'), (await t.text('#rSum')).match(/(\d+) ◈/)[1], await t.eval(() => __ew.save.coins)], ['Marlow Row is dry', String(pay), pay], 'the results and the pay'); await t.press('#bBack'); t.same(await t.eval(() => __ew.def.id), 'depot', 'where Back to the depot goes');
    } },
    'a job pays once in full, then half, and opens the next': async t => {
      await t.press('#bStart'); await t.eval(() => { __ew.save.jobs.yard = { stars: 0, best: 0, n: 0 }; }); await dryYard(t); t.same(await t.eval(() => [__ew.save.jobs.yard.stars, __ew.save.coins]), [3, 72], 'stars and coins for a quick, dry yard'); await t.press('#bAgain'); await dryYard(t); t.same(await t.eval(() => __ew.save.coins), 108, 'coins after doing it again (36 more)');
      await t.load(true); await t.press('#bStart'); t.same(await t.eval(() => [__ew.def.id, __ew.save.coins, __ew.save.jobs.yard.n]), ['depot', 108, 2], 'after opening the game again'); await t.eval(() => __ew.open('board')); await t.run(100); t.same(await t.eval(() => [...document.querySelectorAll('#jobList .job')].map(b => !b.disabled)), [true, true, false, false, false, false], 'jobs that can be taken');
      await t.press('#jobList .job:nth-child(2)'); await t.press('#bTake'); t.same([await job(t), await t.eval(() => __ew.bar)], ['street', ['rake', 'bucket', 'wrench']], 'the job taken and the tools on the bar');
    },
    'a pump needs a hose that ends somewhere else, and a switch': async t => {
      await save(t, { gear: { rake: 1, bucket: 1, wrench: 1, pump: 1 }, load: ['rake', 'bucket', 'wrench', 'pump'], jobs: YARD }); await t.load(true); await t.eval(() => __ew.start('cellar')); await t.page.mouse.click(683, 384); await t.key('4'); await t.run(300);
      const P = () => t.eval(() => { const p = __ew.world.pumps[0]; return p ? [p.on, p.why] : 'none'; }), gone = secs => t.eval(secs => { const r = __ew.world.removed; __ew.ff(secs); return +(__ew.world.removed - r).toFixed(3); }, secs), FLOOR = [7, 9.2, 7, 7.5];
      await face(t, ...FLOOR); await click(t); t.same(await P(), [true, 'hose'], 'the pump on the floor by the socket'); await face(t, 7, 9.2, 8.8, 10.2); await click(t); t.same([await P(), await gone(3)], [[true, ''], 0], 'with the hose in the same cellar: running, and water that got away');
      await face(t, ...FLOOR); await click(t); await face(t, 10.5, 2.4, 10.5, 0.75); await click(t); const m = await gone(10); t.check(m > 0.5, `ten seconds with the hose in the gully took ${m} cubic metres away`); await face(t, 7, 9.2, 7, 7.5, 0.3); await t.run(100); await t.key('e'); t.same([await P(), await gone(3)], [[false, 'off'], 0], 'after switching it off');
    },
    'the gear bench takes the price and keeps the tool': async t => {
      await save(t, { coins: 100, jobs: { ...YARD, street: { stars: 1, best: 300, n: 1, seen: 1 } } }); await t.load(true); await t.press('#bStart'); await t.eval(() => __ew.open('shop')); await t.run(100); const can = () => t.eval(() => [...document.querySelectorAll('#gearList .gi')].map(d => d.querySelector('b').textContent + ' ' + (d.querySelector('button') ? (d.querySelector('button').disabled ? 'no' : 'yes') : 'owned')).slice(0, 4)); t.same(await can(), ['Squeegee yes', 'Shovel yes', 'Debris sack yes', 'Sandbags yes'], 'what 100 coins can buy');
      await t.press('#gearList .gi:nth-child(2) button'); t.same([await can(), await t.text('#shopCoins')], [['Squeegee no', 'Shovel owned', 'Debris sack no', 'Sandbags no'], '20 ◈'], 'the bench after buying the shovel for 80'); await t.load(true); await t.press('#bStart'); await t.eval(() => __ew.start('field')); t.same(await t.eval(() => [__ew.save.coins, __ew.bar]), [20, ['rake', 'bucket', 'wrench', 'shovel']], 'coins and tools after opening the game again');
      await t.page.mouse.click(683, 384); await t.key('4'); await t.run(700); const g = await t.eval(() => { const { pl, world: w } = __ew; pl.pitch = -0.9; return w.spoil; }); await click(t); t.check(await t.eval(() => __ew.world.spoil) > g, 'the shovel dug nothing up in the field');
    },
    'sandbags across the doorway hold the river back, and a row can be picked up again': async t => {
      await save(t, { gear: { rake: 1, bucket: 1, wrench: 1, sandbags: 1 }, load: ['rake', 'bucket', 'wrench', 'sandbags'], jobs: YARD }); await t.load(true); await t.eval(() => __ew.start('cellar')); await t.page.mouse.click(683, 384);
      // everything this side of the doorway to the light well baled out, and the dripping joint mended: what comes in now is the river
      const comes = () => t.eval(() => { const w = __ew.world, W = w.W; w.leaks.forEach(l => { l.on = false; l.fixed = true; }); for (let i = 0; i < w.S.d.length; i++) if (i % W < 23) w.S.d[i] = 0; __ew.ff(2); const a = w.fraction(); __ew.ff(8); return +(w.fraction() - a).toFixed(3); }), left = () => t.eval(() => __ew.inv.sandbags);
      const open = await comes(); t.check(open > 0.03, `eight seconds with the doorway open let in ${open} of the first flood`); const n = await left(); t.check(n > 1, 'rows of sandbags on the van: ' + n);
      await t.key(String(await t.eval(() => __ew.bar.indexOf('sandbags') + 1))); await t.run(300); await face(t, 9.6, 8.75, 11.75, 8.75); await t.key('r'); await t.key('r'); await click(t); t.same([await left(), await t.eval(() => __ew.world.barriers.length)], [n - 1, 1], 'rows left and rows laid after one click'); const shut = await comes(); t.check(shut < open * 0.1, `with a row across the doorway ${shut} came in, ${open} without`);
      await face(t, 9.6, 8.75, 11.75, 8.75); await t.page.mouse.down({ button: 'right' }); await t.run(60); await t.page.mouse.up({ button: 'right' }); await t.run(500); t.same([await left(), await t.eval(() => __ew.world.barriers.length)], [n, 0], 'rows left and rows laid after a right click on it'); const again = await comes(); t.check(again > open * 0.6, `after picking the row up ${again} came in, ${open} before it was laid`);
    },
    'another story opens after Marlow Row, tells itself once, and lends its tool for the job only': async t => {
      const tabs = () => t.eval(() => [...document.querySelectorAll('#storyTabs .tab')].map(b => (b.disabled ? 'shut' : b.getAttribute('aria-selected') === 'true' ? 'on' : 'open'))), board = async () => { await t.eval(() => __ew.open('board')); await t.run(100); };
      await t.press('#bStart'); await board(); const a = await tabs(); t.check(a.length > 1 && a[0] === 'on' && a.slice(1).every(x => x === 'shut'), 'the stories on the board before Marlow Row is dry: ' + a);
      await save(t, { jobs: YARD }); await t.load(true); await t.press('#bStart'); await board(); const b = await tabs(); t.check(b.every(x => x !== 'shut'), 'the stories after Marlow Row: ' + b); await t.press('#storyTabs .tab:nth-child(2)'); await t.press('#bTake'); t.check(await t.seen('#storyCard'), 'the first job of a new story starts without its card'); await t.press('#bScGo');
      const [id, lent, bar, story] = await t.eval(() => [__ew.def.id, __ew.def.lend, __ew.bar, __ew.def.story]); t.same(story, await t.eval(() => __ew.stories[1].id), 'the story of the job it goes to'); t.check(lent.length > 0, 'nothing is lent for the first job of this story'); t.same(bar, ['rake', 'bucket', 'wrench', ...lent], 'the tools on the bar');
      t.same(await t.eval(() => { __ew.start('street'); return __ew.bar; }), ['rake', 'bucket', 'wrench'], 'the tools on the next job of the first story'); await t.load(true); await t.press('#bStart'); await board(); t.same((await tabs())[1], 'on', 'the story on the board after opening the game again'); await t.press('#bTake'); t.same([await t.seen('#storyCard'), await job(t)], [false, id], 'the second time: the card, and the job');
    },
    'the van takes five kinds of tool, and you choose which': async t => {
      const all = ['rake', 'bucket', 'wrench', 'squeegee', 'shovel', 'sandbags', 'pump'], gear = Object.fromEntries(all.map(g => [g, 1])), five = all.slice(0, 5), name = g => t.eval(g => [...document.querySelectorAll('#loadList .gi')].findIndex(b => b.dataset.g === g || b.textContent.trim().toLowerCase().startsWith(g)) + 1, g);
      const on = () => t.eval(() => [...document.querySelectorAll('#loadList .gi')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.querySelector('b').textContent.toLowerCase())), pick = async g => { const n = await name(g); t.check(n > 0, 'the van does not list the ' + g); await t.press(`#loadList .gi:nth-child(${n})`); };
      await save(t, { gear, load: five, jobs: YARD }); await t.load(true); await t.press('#bStart'); await t.eval(() => __ew.open('board')); await t.press('#bTake'); await t.run(200); t.same(await t.eval(() => __ew.def.id), 'depot', 'with more tools than the van holds, taking a job goes'); await t.eval(() => __ew.open('van')); await t.run(100);
      await pick('sandbags'); t.same((await on()).length, 5, 'kinds in the van after a sixth'); await pick('bucket'); await pick('pump'); t.same((await on()).sort(), ['pump', 'rake', 'shovel', 'squeegee', 'wrench'], 'in the van after the bucket went out and a pump in'); await t.press('#bGo'); t.same(await t.eval(() => [__ew.def.id, [...__ew.bar].sort()]), ['street', ['pump', 'rake', 'shovel', 'squeegee', 'wrench']], 'the job and the tools on the bar');
      await t.load(true); await t.eval(() => __ew.start('street')); t.same(await t.eval(() => [...__ew.bar].sort()), ['pump', 'rake', 'shovel', 'squeegee', 'wrench'], 'the tools after opening the game again'); await save(t, { gear: { ...gear, rack: 1 }, load: five, jobs: YARD }); await t.load(true); await t.eval(() => __ew.start('street')); t.same(await t.eval(() => [...__ew.bar].sort()), [...all].sort(), 'the tools with a roof rack on the van');
    },
    'a slow job earns fewer stars and less pay, and never takes a good one away': async t => {
      const run = async k => { const [par, coins] = await t.eval(k => { __ew.world.t = __ew.def.par * k; return [__ew.def.par, __ew.save.coins]; }, k); await dryYard(t); return { par, stars: (await t.eval(() => document.querySelector('#rStars').firstChild.textContent)).length, pay: await t.eval(c => __ew.save.coins - c, coins), kept: await t.eval(() => { const y = __ew.save.jobs.yard; return [y.stars, y.best]; }) }; };
      const fresh = async k => { await save(t, {}); await t.load(true); await t.press('#bStart'); return run(k); }, slow = await fresh(1.8), mid = await fresh(1.3), quick = await fresh(0.5);
      t.same([slow.stars, mid.stars, quick.stars], [1, 2, 3], 'stars for a slow, a middling and a quick job'); t.check(slow.pay > 0 && slow.pay < mid.pay && mid.pay < quick.pay, `the pay for them: ${slow.pay}, ${mid.pay}, ${quick.pay}`);
      await t.press('#bAgain'); const worse = await run(1.8); t.same([worse.stars, worse.kept], [1, quick.kept], 'the stars of a slow run after a quick one, and the stars and best time that are kept'); await t.load(true); await t.press('#bStart'); await t.eval(() => __ew.open('board')); await t.run(100); t.same((await t.eval(() => document.querySelector('#jobList .job .st').firstChild.textContent)).length, 3, 'stars on the job board after opening the game again');
    },
  },
  breaks: [
    { file: 'game.js', name: 'a bad look speed in the save is kept', find: 'if(!ok(save.set.sens))save.set.sens=1;', put: '', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { file: 'game.js', name: 'a bad job in the save is kept', find: "if(!r||typeof r!=='object'||Array.isArray(r))delete save.jobs[id];else{", put: 'if(r){', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { file: 'game.js', name: 'a list for a job in the save is kept', find: '||Array.isArray(r))delete', put: ')delete', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'the rake moves nothing', file: 'game.js', find: 'var n=world.rake(px,pz,dx,dz,false);', put: 'var n=0;', test: 'Marlow Row: rake the drain, shut the tap, mend the joint, empty the puddle' },
    { name: 'the bucket never fills', file: 'game.js', find: 'var got=world.scoop(aim.x,aim.z,BUCKET-bucketVol);', put: 'var got=0;', test: 'Marlow Row: rake the drain, shut the tap, mend the joint, empty the puddle' },
    { name: 'a repeat pays in full', file: 'game.js', find: '*(again?0.5:1))', put: '*1)', test: 'a job pays once in full, then half, and opens the next' },
    { name: 'the next job stays locked', file: 'game.js', find: 'return i>0?starred(js[i-1].id)', put: 'return i>0?false', test: 'a job pays once in full, then half, and opens the next' },
    { name: 'the switch does nothing', file: 'core.js', find: "if(!p.on)p.why='off';else if", put: 'if', test: 'a pump needs a hose that ends somewhere else, and a switch' },
    { name: 'the gear bench charges nothing', file: 'game.js', find: 'save.coins-=g.price;save.gear', put: 'save.gear', test: 'the gear bench takes the price and keeps the tool' },
    { name: 'nothing is saved', file: 'game.js', find: 'try{localStorage.setItem(SAVE_KEY,JSON.stringify(save))}catch(e){}', put: '' },
    { name: 'the pause does not stop the water', file: 'game.js', find: "function pause(){if(state!=='play')return;state='pause';", put: "function pause(){if(state!=='play')return;" },
    { name: 'the results have no buttons', find: 'id="bAgain"', put: 'id="bAgain" hidden' },
    { name: 'sandbags hold nothing back', file: 'core.js', find: 'S.bar[cells[k]]=World.BARH;', put: 'S.bar[cells[k]]=0.001;', test: 'sandbags across the doorway hold the river back, and a row can be picked up again' },
    { name: 'a row that is picked up is lost', file: 'game.js', find: 'world.removeBarrier(bb);inv.sandbags++;', put: 'world.removeBarrier(bb);', test: 'sandbags across the doorway hold the river back, and a row can be picked up again' },
    { name: 'the client lends nothing', file: 'game.js', find: 'if(GEARBY[t]&&bar.indexOf(t)<0)bar.push(t)', put: '', test: 'another story opens after Marlow Row, tells itself once, and lends its tool for the job only' },
    { name: 'the other stories stay shut', file: 'game.js', find: ":starred('yard')}", put: ':false}', test: 'another story opens after Marlow Row, tells itself once, and lends its tool for the job only' },
    { name: 'the card of a story comes every time', file: 'game.js', find: "save.seen['st_'+st.id]=1;persist();", put: '', test: 'another story opens after Marlow Row, tells itself once, and lends its tool for the job only' },
    { name: 'the van takes everything', file: 'game.js', find: 'vanNeeded()?save.load.filter(function(t){return save.gear[t]}):own', put: 'own', test: 'the van takes five kinds of tool, and you choose which' },
    { name: 'a roof rack adds no room', file: 'game.js', find: 'return save.gear.rack?7:5', put: 'return 5', test: 'the van takes five kinds of tool, and you choose which' },
    { name: 'every job earns three stars', file: 'game.js', find: 'stars=1+(t<=def.par*1.6?1:0)+(t<=def.par&&fr<=0.015?1:0)', put: 'stars=3', test: 'a slow job earns fewer stars and less pay, and never takes a good one away' },
    { name: 'the last run is the best', file: 'game.js', find: 'r.stars=Math.max(r.stars,stars);', put: 'r.stars=stars;', test: 'a slow job earns fewer stars and less pay, and never takes a good one away' },
  ],
};
