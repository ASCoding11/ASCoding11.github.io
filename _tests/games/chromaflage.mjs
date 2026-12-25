// Chromaflage
const walk = async (t, ms) => { if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x, y - 45, ms); } else await t.key('w', ms); };
const paint = async t => {   // a stroke across your own body in the paint studio, in teal
  if (t.touch) await t.press('#tPaint'); else await t.key('p'); await t.needs(() => __cf.G.studio, 500, 'the paint studio did not open'); await t.run(700); await t.press('#recent button');
  const [x, y] = await t.eval(() => { const v = __cf.me.pos.clone(); v.y += __cf.heightOf(__cf.me) * 0.45; v.project(__cf.camera); const r = document.querySelector('canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }); await t.drag(x - 6, y - 30, x + 6, y + 30, 300);
};
const painted = () => { const d = __cf.me.av.paint.d; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] > d[i] + 25 && d[i + 2] > d[i] + 20) n++; return n; };
const seek = async t => { await t.press('#pracSeek'); await t.run(1200); await t.eval(() => __cf.practiceReady()); await t.needs(() => __cf.G.rs.ph === 'seek' && !__cf.G.blind, 2000, 'the search did not begin'); };
// a hider bot in the open, on a side where nothing is in the way, with the sights on it (or over its head)
const aim = async (t, id, off = 0) => {
  const side = await t.eval(() => { const g = __cf, p = g.me.pos; for (let a = 0; a < 6.2; a += 0.52) { const x = Math.sin(a), z = Math.cos(a), free = (k, far) => [0.3, 1.2].every(y => !g.rayMap(p.x, p.y + y, p.z, x * k, 0, z * k, far, 'hard')); if (free(1, 4) && free(-1, 3.5)) return a; } return null; }); t.need(side !== null, 'no free side round the seeker');
  for (let i = 0; i < 4; i++) { await t.eval(([id, off, a]) => { const g = __cf, e = g.ents.get(id), m = g.me, c = g.camera.position; e.pos.set(m.pos.x + Math.sin(a) * 2.6, m.pos.y, m.pos.z + Math.cos(a) * 2.6); e.pose = 0; e.flat = 0; e.wall = 0; const dx = e.pos.x - c.x, dy = e.pos.y + g.heightOf(e) * 0.5 + off - c.y, dz = e.pos.z - c.z; g.camYaw = Math.atan2(-dx, -dz); g.camPitch = Math.atan2(dy, Math.hypot(dx, dz)); }, [id, off, side]); await t.run(50); }
};
const shoot = async (t, ms = 34) => { await t.page.mouse.down(); await t.run(ms); await t.page.mouse.up(); await t.run(120); };
const late = (t, s) => t.eval(s => { __cf.G.rs.t0 -= s * 1000; }, s);

export default {
  ready: () => window.__cf && __cf.MAP,
  start: t => t.press('#pracHide'),
  playing: () => __cf.G.mode === 'practice' && !__cf.G.paused && !__cf.G.studio && __cf.G.rs.ph !== 'end',
  now: () => [__cf.me.pos.x.toFixed(2), __cf.me.pos.z.toFixed(2), __cf.me.pose, __cf.G.paused || document.querySelector('#clock').textContent],
  play: async t => { await walk(t, 1000); await paint(t); t.check(await t.eval(painted) > 40, 'a stroke of the brush left no paint'); await t.fits('the paint studio'); await t.press('#studioDone'); if (t.touch) await t.press('#tPose1'); else await t.key('c'); t.check(await t.eval(() => __cf.me.pose) === 1, 'Crouch did nothing'); },
  pause: t => (t.touch ? t.press('#tMenu') : t.key('Escape')), paused: () => __cf.G.paused, resume: t => t.press('#resume'),
  more: async t => { if (t.touch) await t.press('#tPose1'); else await t.key('c'); await walk(t, 600); },
  // nobody finds you before the time is up, then Play again
  restart: async t => { await t.press('#readyBtn'); await t.run(300); await late(t, 149.5); await t.needs(() => !document.querySelector('#end').hidden, 3000, 'no results when the time was up'); await t.fits('the results'); await t.press('#again'); },
  fresh: () => __cf.G.rs.ph === 'hide' && !Object.keys(__cf.G.rs.fd).length,
  saves: ['chroma-paint', 'chroma-recent'], saved: () => [localStorage['chroma-paint'].length, localStorage['chroma-recent']],

  rules: {
    'the clock stands still behind the pause card': async t => {
      await t.press('#pracHide'); await t.run(1500); await t.key('Escape'); await t.run(100); const a = await t.text('#clock'); await t.run(8000); const b = await t.text('#clock'); t.check(a === b, `the clock said ${a}, and ${b} eight seconds into the pause`);
    },
    'a pause costs no time': async t => {
      const left = () => t.eval(() => { const [m, s] = document.querySelector('#clock').textContent.split(':'); return m * 60 + +s; }); await t.press('#pracHide'); await t.run(1500); const a = await left(); await t.key('Escape'); await t.run(8000); await t.press('#resume'); await t.run(100); const b = await left(); t.check(a > 5 && a - b >= 0 && a - b <= 1, `${a} s left before a pause of 8 s, ${b} s after it`);
    },
    'finding every hider wins the search': async t => {
      await seek(t); for (const id of ['b0', 'b1', 'b2', 'b3']) { await aim(t, id); await shoot(t); t.need(await t.eval(id => id in __cf.G.rs.fd, id), `a shot straight at ${id} did not find it`); }
      await t.needs(() => !document.querySelector('#end').hidden, 1500, 'everybody was found but the round went on'); t.same(await t.text('#endTitle'), 'Found them all!', 'the title'); t.check((await t.text('#endTable tr.me')).includes('Found 4+8'), `your line in the results: ${await t.text('#endTable tr.me')}`);
    },
    'a miss costs ink, a hit does not, and it comes back': async t => {
      await seek(t); await aim(t, 'b0'); await shoot(t); t.same(await t.eval(() => Math.round(__cf.G.ink * 10) / 10), 10, 'ink after a hit'); await aim(t, 'b1', 1.6); await shoot(t); t.check(await t.eval(() => __cf.G.ink > 8.9 && __cf.G.ink < 9.3), 'a miss should leave about 9 ink');
      await shoot(t, 2600); const dry = await t.eval(() => [__cf.G.ink, __cf.G.shotSeq]); t.check(dry[0] < 1, `ink left after holding the trigger: ${dry[0]}`); await shoot(t); t.same(await t.eval(() => __cf.G.shotSeq), dry[1], 'shots fired with no ink'); await t.run(2500); await shoot(t); t.same(await t.eval(() => __cf.G.shotSeq), dry[1] + 1, 'shots after waiting for ink');
    },
    'hiders win when the time is up': async t => {
      await seek(t); await aim(t, 'b0'); await shoot(t); await late(t, 179.5); await t.needs(() => !document.querySelector('#end').hidden, 3000, 'the time was up but the round went on'); t.same(await t.text('#endTitle'), "Time's up", 'the title'); t.same(await t.eval(() => [__cf.G.rs.res.win, __cf.G.rs.res.pts.me, __cf.G.rs.res.pts.b0, __cf.G.rs.res.pts.b1]), ['hiders', 2, 0, 3], 'who won, and the points of you, the one you found and one you missed');
    },
    'your paint job is still on you next time': async t => {
      await t.press('#pracHide'); await paint(t); const n = await t.eval(painted); await t.press('#studioDone'); await t.load(true); await t.press('#pracHide'); await t.run(600); const m = await t.eval(painted); t.check(n > 40 && Math.abs(m - n) < n * 0.35, `${n} spots of paint before, ${m} after opening the game again`);
    },
    'the seeker bot sees a white hider in the open': async t => {
      // the bot looks at small pictures of you: those are drawn, the screen still isn't
      await t.eval(() => { const R = __cf.renderer, f = R.render; R.render = function (...a) { const d = __clk.draw; __clk.draw = !!R.getRenderTarget(); f.apply(this, a); __clk.draw = d; }; }); await t.press('#pracHide'); await t.run(300); await t.eval(() => __cf.practiceReady()); await t.run(300); await t.eval(() => { const s = __cf.ents.get('ai'), m = __cf.me; m.pos.set(s.pos.x - Math.sin(s.yaw) * 3.5, 0, s.pos.z - Math.cos(s.yaw) * 3.5); }); await t.needs(() => !document.querySelector('#end').hidden, 20000, 'the seeker bot walked past an unpainted hider'); t.same(await t.text('#endTitle'), 'Spotted!', 'the title');
    },
  },
  online: {
    join: async (t, room, seat) => { await t.page.fill('#name', 'Tester' + seat); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __cf.G.mode === 'online' && __cf.Net.refs && __cf.Net.loaded, 8000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + [...__cf.Net.others.keys()].filter(k => __cf.Net.live(k)).length,
    // both ready: a round with one seeker, whose tag counts in both windows
    then: async (a, b, both) => {
      await a.press('#lobbyReady'); await b.press('#lobbyReady'); const ph = p => async () => (await a.eval(() => __cf.G.rs.ph)) === p && (await b.eval(() => __cf.G.rs.ph)) === p; a.need(await both(8000, ph('hide')), 'both were ready but no round started');
      const ra = await a.eval(() => __cf.roleOf(__cf.Net.uid)), rb = await b.eval(() => __cf.roleOf(__cf.Net.uid)); a.same([ra, rb].sort(), ['hider', 'seeker'], 'the two roles'); await a.eval(() => { __cf.setRS({ ...__cf.G.rs, dur: 100 }); }); a.need(await both(3000, ph('seek')), 'the search did not begin in both windows');
      const [s, h] = ra === 'seeker' ? [a, b] : [b, a], p = await s.eval(() => { const m = __cf.me; return [m.pos.x - Math.sin(m.yaw) * 2.6, m.pos.y, m.pos.z - Math.cos(m.yaw) * 2.6]; }); await h.eval(p => { __cf.me.pos.set(...p); }, p); await both(800);
      for (let i = 0; i < 4; i++) { await s.eval(id => { const g = __cf, e = g.ents.get(id), c = g.camera.position, dx = e.pos.x - c.x, dy = e.pos.y + g.heightOf(e) * 0.5 - c.y, dz = e.pos.z - c.z; g.camYaw = Math.atan2(-dx, -dz); g.camPitch = Math.atan2(dy, Math.hypot(dx, dz)); }, h.uid); await both(50); }
      await s.eval(() => __cf.shoot()); a.need(await both(3000, ph('end')), 'the hider was tagged but the round did not end in both windows'); for (const t of [a, b]) a.same(await t.eval(([s, h]) => [__cf.G.rs.res.win, __cf.G.rs.sc[s], __cf.G.rs.sc[h]], [s.uid, h.uid]), ['seekers', 2, 0], 'who won, and the points of the seeker and the hider');
    },
  },
  breaks: [
    { name: 'the clock runs on behind the pause card', find: 'G.paused&&pausedAt?pausedAt:', put: '', test: 'the clock stands still behind the pause card' },
    { name: 'time goes by during a pause', find: 'const d=now()-pausedAt;G.rs.t0+=d;G.nextTaunt', put: 'const d=0;G.rs.t0+=d;G.nextTaunt', test: 'a pause costs no time' },
    { name: 'finds are not counted', find: 'fd[target]=[by,Math.round((now()-rs.t0)/1000)];', put: '', test: 'finding every hider wins the search' },
    { name: 'a miss costs nothing', find: 'G.ink=Math.max(0,G.ink-1);', put: '', test: 'a miss costs ink, a hit does not, and it comes back' },
    { name: 'the search never ends', find: "else if(t>=rs.t0+rs.dur)endRound(rs,'hiders');", put: '', test: 'hiders win when the time is up' },
    { name: 'the paint is not put back on', find: "me.av.paint.load(sp.u,()=>{G.paintDirty=true});", put: '0;', test: 'your paint job is still on you next time' },
    { name: 'the bot sees nothing', find: 'function perceptionStep(e,t,dt,dist){', put: 'function perceptionStep(e,t,dt,dist){return;', test: 'the seeker bot sees a white hider in the open' },
    { name: 'the pause does not stop the round', find: 'pausedAt=now();G.paused=true;', put: 'pausedAt=now();' },
    { name: 'the brush paints nothing', find: 'function strokeTo(h){', put: 'function strokeTo(h){return;' },
    { name: 'a tag in a room does not count', find: 'function hostTag(by,target){', put: "function hostTag(by,target){if(G.mode==='online')return;", test: 'online' },
  ],
};
