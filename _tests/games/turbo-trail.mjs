// Turbo Trail
const run = async (t, ms) => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x, y - 45, ms); } else await t.key('w', ms); };
// stand right in front of the portal at the end of the level, with this much on its clock, and run in
const portal = async (t, sec) => {
  await run(t, 60); await t.eval(sec => { const { G, me } = __sr, p = G.W.portal, x = Math.sin(p.pyaw), z = Math.cos(p.pyaw); Object.assign(me, { x: p.x + x * 2.6, y: p.y - 2.2, z: p.z + z * 2.6, vx: 0, vy: 0, vz: 0, yaw: p.pyaw }); G.camYaw = p.pyaw; if (sec) { G.lvT0 = G.t - sec; } }, sec);
  await run(t, 450);
};
const prog = t => t.eval(() => JSON.parse(localStorage['turbotrail:prog']));

export default {
  ready: () => window.__sr && __sr.G.W,
  start: t => t.press('#playBtn'),
  playing: () => __sr.G.mode !== 'menu' && !__sr.G.paused && !__sr.G.overlay,
  now: () => [__sr.G.t.toFixed(1), __sr.me.x.toFixed(1), __sr.me.y.toFixed(1), __sr.me.z.toFixed(1)],
  play: async t => { await run(t, 700); if (t.touch) await t.press('#tJump'); else await t.key(' ', 100); await run(t, 500); },
  pause: t => (t.touch ? t.press('#tPause') : t.key('Escape')), paused: () => __sr.G.paused, resume: t => t.press('#resume'),
  more: t => run(t, 400),
  // a full run from its last level: the results, then Run again
  restart: async t => { await t.eval(() => { __sr.startRun(); __sr.enterLevel(24); __sr.G.runSplits = Array.from({ length: 24 }, (_, i) => (i + 1) * 9); }); await portal(t); await t.needs(() => !document.querySelector('#results').hidden, 1500, 'no results after the last portal'); await t.fits('results'); await t.press('#resAgain'); },
  fresh: () => __sr.G.mode === 'run' && __sr.G.li === 0 && __sr.G.runT0 === null,
  saves: ['turbotrail:prog'], saved: () => [__sr.prog.run, __sr.prog.best, __sr.prog.runs],

  rules: {
    'a level can be run, and its time, medal and next level are kept': async t => {
      await t.press('#playBtn'); await t.eval(() => __sr.autopilot(true)); await t.needs(() => __sr.G.li === 1, 25000, 'the running bot never got through level 1-1'); const p = await prog(t), m = await t.eval(() => __sr.MEDALS[0]);
      t.check(p.best[0] > 3 && p.best[0] <= m[1], `the bot took ${p.best[0]} s, gold is ${m[0]} and silver ${m[1]}`); t.same([p.reached, p.clears], [1, 1], 'levels opened and cleared'); const stars = p.best[0] <= m[0] ? 3 : 2;
      await t.load(true); t.same(await t.text('#pStars'), String(stars), 'stars on the menu after opening the game again'); t.check((await t.text('#playSub')).startsWith('Level 1-2'), 'Play goes on at level 1-2'); await t.press('#playBtn'); t.same(await t.eval(() => __sr.G.li), 1, 'the level Play opens');
    },
    'only a faster time is a new best': async t => {
      const again = async sec => { await t.eval(() => __sr.startLevels(0)); await portal(t, sec); await t.needs(() => __sr.G.li === 1, 800, 'the portal did nothing'); return (await prog(t)).best[0]; };
      const a = await again(9); t.check(a > 9 && a < 9.6, `nine seconds saved as ${a}`); t.same(await again(12), a, 'the best after a slower run'); t.check((await t.text('#split')).startsWith('+'), `the split after a slower run says ${await t.text('#split')}`); const c = await again(7); t.check(c > 7 && c < 7.6, `the best after a faster run is ${c}`);
    },
    'a fall starts the level again with its clock at zero': async t => {
      await t.press('#playBtn'); await run(t, 800); await t.eval(() => { __sr.me.x += 60; }); await t.needs(() => __sr.G.respawnAt, 4000, 'falling into the sea did nothing'); await t.needs(() => !__sr.G.respawnAt, 1500, 'it never came back'); await t.run(100);
      const [far, clock, falls] = await t.eval(() => [Math.hypot(__sr.me.x - __sr.G.W.spawn.x, __sr.me.z - __sr.G.W.spawn.z), document.querySelector('#timer').textContent, __sr.prog.falls]); t.check(far < 1, `came back ${far.toFixed(1)} from the start`); t.check(+clock.replace(':', '') === 0, `the clock says ${clock}`); t.same(falls, 1, 'falls');
    },
    'a full run keeps its clock through a fall, and its best time': async t => {
      const full = async sec => { await t.press('#runBtn'); await run(t, 300); await t.eval(sec => { __sr.G.runT0 = __sr.G.t - sec; __sr.me.x += 60; }, sec); await t.needs(() => __sr.G.respawnAt, 4000, 'falling did nothing'); await t.run(500); t.check(await t.eval(() => __sr.G.t - __sr.G.runT0) > sec, 'the fall set the clock of the full run back');
        await t.eval(() => { __sr.enterLevel(24); __sr.G.runSplits = Array.from({ length: 24 }, (_, i) => (i + 1) * 8); }); await portal(t); await t.needs(() => !document.querySelector('#results').hidden, 1500, 'no results after the last portal'); const title = await t.text('#resTitle'); await t.press('#resMenu'); return [title, (await prog(t)).run.t]; };
      const [a, best] = await full(300); t.same(a, 'Run complete!', 'the title after the first run'); t.check(best > 300 && best < 306, `a run of a little over 300 s saved as ${best}`); t.same(await full(330), ['Run complete', best], 'after a slower run'); await t.load(true); t.check(/^5:0\d\.\d+$/.test(await t.text('#pRun')), `the best run on the menu says ${await t.text('#pRun')}`);
    },
  },
  online: {
    join: async (t, room, seat) => { await t.page.fill('#name', 'Tester' + seat); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __sr.G.mode === 'online' && __sr.Net.refs && __sr.Net.loaded, 8000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + [...__sr.Net.others.keys()].filter(k => __sr.Net.live(k)).length,
    // the same race for both, and the first to the last portal wins it in both windows
    then: async (a, b, both) => {
      a.need(await both(14000, async () => await a.eval(() => __sr.G.rs && __sr.G.t > 2.5 && __sr.G.t < 60) && await b.eval(() => __sr.G.rs && __sr.G.t > 2.5)), 'the race did not start in both windows'); const r = t => t.eval(() => [__sr.G.rs.id, __sr.G.rs.cs, __sr.G.li]); a.same(await r(b), await r(a), 'the race in the second window');
      await a.eval(() => { const G = __sr.G; G.ci = G.rs.cs.length - 1; __sr.enterLevel(G.rs.cs[G.ci]); });
      const least = 1 + await a.eval(() => __sr.G.rs.cs.reduce((t, c) => t + __sr.MEDALS[c][0] / 2, 0)); await both(least * 1000, () => a.eval(s => __sr.G.t > s, least));   // (a finish in under half the gold times doesn't count)
      await a.eval(() => { const { G, me } = __sr, p = G.W.portal; Object.assign(me, { x: p.x, y: p.y - 2.2, z: p.z, vx: 0, vy: 0, vz: 0 }); });
      await both(1500); for (const t of [a, b]) a.same(await t.eval(() => __sr.G.rs.fin.map(f => f[2])), ['Tester0'], `who has finished, in the ${t === a ? 'first' : 'second'} window`);
    },
  },
  breaks: [
    { name: 'the next level does not open', find: 'if(i+1<NL)prog.reached=Math.max(prog.reached,i+1);', put: '', test: 'a level can be run, and its time, medal and next level are kept' },
    { name: 'any time is a new best', find: 'if(lt>0&&(!prev||lt<prev)){', put: 'if(lt>0){', test: 'only a faster time is a new best' },
    { name: 'a fall does nothing', find: "G.respawnAt=performance.now()+(G.mode==='menu'?600:280);", put: "if(G.mode==='menu')G.respawnAt=performance.now()+600;else me.dead=false,me.y=9;", test: 'a fall starts the level again with its clock at zero' },
    { name: 'a fall does not stop the level clock', find: "G.lvT0=G.mode==='levels'?null:", put: "G.lvT0=G.mode==='levels'?G.lvT0:", test: 'a fall starts the level again with its clock at zero' },
    { name: 'a slower full run replaces the best', find: 'const prev=prog.run,pb=!prev||total<prev.t;', put: 'const prev=prog.run,pb=true;', test: 'a full run keeps its clock through a fall, and its best time' },
    { name: 'the pause does not stop the runner', find: "G.paused=G.mode!=='online';", put: 'G.paused=false;' },
    { name: 'progress is not saved', find: "function saveProg(){store.set('prog',prog)}", put: 'function saveProg(){}' },
    { name: 'finish claims are not read', find: 'claims.push([Net.uid,G.myFinMs])', put: '0', test: 'online' },
  ],
};
