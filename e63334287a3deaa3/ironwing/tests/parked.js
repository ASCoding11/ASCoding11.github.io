#!/usr/bin/env node
/* WWII: Ironwing: does a mission need its player? Every mission on Recruit, Regular and Veteran is started and nothing is pressed:
   nobody takes off, nobody fires. None may end in a win. The two that defend something (Hold the Atoll, Fleet Shield) must be lost
   within ten minutes, Dawn Strike after four (it does not wait for somebody who stays on the deck), and a raid may not be called stopped while one of its bombs or torpedoes is still on the way. In Scramble,
   sitting on the deck beats no wave and ends with the ship. Nobody parked is told to finish anything off. Every mission is also begun
   at each of its checkpoints, in the air, hands off (the two that defend are lost from there as well), and the two are flown once in circles
   over the field or the ship, steering all the time but never firing (and never hurt): those are lost too. Where a failure starts you again in the air (def.again), that start is flown hands off as well, and so are the
   daily sorties of nine days in a row, which hold every kind there is: none may be won. With the site served from the repo root:

     node e63334287a3deaa3/ironwing/tests/parked.js                         every mission, all three difficulties, one run each
     node e63334287a3deaa3/ironwing/tests/parked.js atoll,scramble 01 3     only these, on Recruit and Regular, three runs of each

   BASE=http://... for another address. Prints one line a run: how it ended, when, what was left standing, how many raids or waves
   were called stopped. (fx.js only draws: its bursts and smoke are left out here, for speed.) */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765', ALL = ['school', 'dawnstrike', 'atoll', 'longreach', 'fleetshield', 'reefraid', 'blackwater', 'thunderhead', 'narrows', 'lastlight', 'scramble', 'daily'], AIR = ['dawnstrike', 'atoll', 'longreach', 'fleetshield', 'reefraid', 'blackwater'], DAYS = Array.from({ length: 9 }, (_, i) => '2026-12-' + (15 + i));
const ids = !process.argv[2] || process.argv[2] === 'all' ? ALL : process.argv[2].split(','), diffs = (process.argv[3] || '012').split('').map(Number), runs = +process.argv[4] || 1, LIMIT = 600, DEFEND = ['atoll', 'fleetshield', 'scramble'];
let bad = 0, n = 0; const NAME = ['Recruit', 'Regular', 'Veteran'];
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 480, height: 300 } });
  await c.addInitScript(() => { try { localStorage.setItem('ironwing:preview', '1'); localStorage.setItem('ironwing:terms', '1'); } catch (e) {} });
  for (const id of ids) for (const d of diffs) for (let run = 1; run <= runs; run++) for (const cp of id === 'atoll' || id === 'fleetshield' ? [0, 1, 2, 'circling', 'air'] : id === 'daily' ? DAYS : id === 'dawnstrike' || id === 'blackwater' ? [0, 1, 'air'] : id === 'school' || id === 'scramble' ? [0] : AIR.includes(id) ? [0, 1, 2, 'air'] : [0, 1, 2]) {
    const p = await c.newPage(), errs = []; p.setDefaultTimeout(240000); p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + '/e63334287a3deaa3/ironwing/?q=0&noclouds&test&unlock'); await p.waitForFunction(() => window.IW && IW.state && IW.state() === 'menu');
    await p.evaluate(([id, d, run, cp]) => {
      __IW__.pauseLoop(true); IW.save.diff = d; Math.random = IW.rng(run * 7919 + 13);
      for (const k of ['explode', 'debris', 'splash', 'foam', 'trail', 'firePuff', 'smokePuff', 'burn', 'spark']) if (IW.fx[k]) IW.fx[k] = () => {};
      // what is still on its way at the moment a raid is called stopped
      window.EARLY = []; window.SAID = []; const M = IW.mission, done = M.done, feed = IW.hud.feed; M.done = i => { const o = M.objs.find(o => o.id === i); if (/^wave/.test(i) && o && o.state === 'active' && IW.combat.bombs.length + IW.combat.torps.length) EARLY.push(i + ': ' + IW.combat.bombs.length + ' bombs'); return done(i); };
      IW.hud.feed = function (t) { SAID.push(t); return feed.apply(IW.hud, arguments); };
      if (id === 'daily') IW.daily.pick(cp); return __IW__.start(id, 0, cp === 'air' ? { air: true } : null);
    }, [id, d, run, cp]);
    await p.waitForFunction(() => IW.state() === 'play');
    if (cp === 'circling') await p.evaluate(() => {
      const P = IW.player, c = IW.units.byTag('carrier')[0], o = c ? c.pos : IW.units.byTag('base')[0].pos; __IW__.god(true); __IW__.teleport(o.x + 1500, o.y + 900, o.z, 0, 0, 1, 125);
      window.STEER = () => { const x = P.pos.x - o.x, z = P.pos.z - o.z, R = Math.hypot(x, z) || 1, k = IW.clamp((1500 - R) / 900, -1, 1); IW.camera.aim.set(-z / R + x / R * k, IW.clamp((900 - P.pos.y) / 600, -0.3, 0.3), x / R + z / R * k).normalize(); };
    });
    else if (cp > 0) { await p.evaluate(([id, cp]) => { IW.mission.cpData = { flags: {}, time: 0, stats: {}, dead: [] }; return __IW__.start(id, cp); }, [id, cp]); await p.waitForFunction(() => IW.state() === 'play'); }
    let r; do r = await p.evaluate(lim => {
      const M = IW.mission, U = IW.units; for (let i = 0; i < 1200 && !M.finished && !M.failed && M.time < lim; i++) { if (window.STEER) STEER(); __IW__.step(1); }
      const s = U.byTag('carrier')[0], base = U.byTag('base'), hp = L => Math.round(100 * L.reduce((a, e) => a + Math.max(0, e.hp), 0) / L.reduce((a, e) => a + e.maxHp, 0));
      return { over: M.finished || M.failed || M.time >= lim, won: M.finished, why: M.failReason, t: Math.round(M.time), left: s ? 'ship ' + hp([s]) + '%' : base.length ? 'base ' + hp(base) + '%' : '', waves: M.def.id === 'scramble' ? M.flags.beaten : M.objs.filter(o => /^wave/.test(o.id) && o.state === 'done').length, down: U.targets.length, early: EARLY, medal: (IW.save.missions[M.def.id] || {}).medal, score: M.score && M.score.total, off: M.objs.some(o => o.id === 'takeoff' && o.state === 'done'), air: M.flew, finish: SAID.filter(t => /finish it/.test(t)).length };
    }, LIMIT); while (!r.over);
    const defend = DEFEND.includes(id), end = r.won ? 'WON' + (r.medal ? ' (' + r.medal + ', ' + r.score + ' points)' : '') : r.why ? 'lost: ' + r.why : 'never won';
    const good = !r.won && !r.early.length && !errs.length && (!defend || !!r.why) && (id !== 'dawnstrike' || cp || r.why && r.t <= 245) && (cp !== 'air' || r.off) && (id !== 'scramble' || !r.waves && !r.score) && (r.air || !r.finish); n++; if (!good) bad++;
    console.log((good ? '  ok   ' : '  FAIL ') + id.padEnd(12) + NAME[d].padEnd(8) + (cp === 'circling' ? ' circling, never firing:' : cp === 'air' ? ' again, from the air:' : id === 'daily' ? ' of ' + cp + ':' : cp ? ' from checkpoint ' + cp + ':' : '') + ' ' + end + ' at ' + r.t + ' s' + (r.left ? ', ' + r.left : '') + (defend ? ', stopped: ' + r.waves : '') + (r.score && !r.won ? ', ' + r.score + ' points' : '') + (r.finish ? ', "finish it" ' + r.finish + ' times' : '') + (r.early.length ? ', called stopped with ' + r.early.join(', ') + ' in the air' : '') + (errs.length ? ' ' + errs[0] : ''));
    await p.close();
  }
  await b.close(); console.log(bad ? bad + ' of ' + n + ' runs failed' : 'all ' + n + ' runs ok'); process.exit(bad ? 1 : 0);
})();
