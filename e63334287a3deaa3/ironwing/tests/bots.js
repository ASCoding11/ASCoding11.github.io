#!/usr/bin/env node
/* WWII: Ironwing: computer fighters and hills (clearHills and skim in js/units.js). Serve the repo root, then:
     BASE=http://localhost:8765 node e63334287a3deaa3/ironwing/tests/bots.js
   Each scene puts one fighter over made-up ground far out at sea and steps only the units, 20 seeds each. */
'use strict';
function scene(name, seed) {      // runs in the page
  const IW = window.IW, U = IW.units, P = IW.player, V = window.THREE.Vector3, rnd = IW.rng(seed * 101 + 7), R = (a, b) => a + (b - a) * rnd(), rand0 = Math.random, land0 = IW.world.landAt, O = -20000;
  const cone = (z, r, h) => (x, y) => Math.max(-20, h * (1 - Math.hypot(x - O, y - O - z) / r)), at = (x, y, z) => new V(O + x, y, O + z);
  const S = {      // [the ground, where he starts, his nose, seconds, the least height over it, where you are]
    slope: [cone(4500, 2500, 600), at(R(-200, 200), R(250, 350), 0), new V(0, 0, 1), 45, 12, at(0, 300, 9000)],      // seen in time: he climbs over and never needs the floor
    wall: [cone(900, 300, 700), at(R(-60, 60), R(250, 350), 0), new V(0, 0, 1), 15, 9, at(0, 300, 6000)],             // too late for that: over it all the same
    join: [() => 12, at(R(-200, 200), R(150, 350), -700), new V(0, R(-0.6, -0.2), 1).normalize(), 25, 9, at(0, 14, 0)]      // a wingman coming down to you on the runway
  }[name];
  Math.random = IW.rng(seed * 7919 + 13); IW.world.landAt = S[0]; let low = 1e9;
  try {
    U.remove(); IW.mission.diff = 1; IW.mission.wards = []; P.pos.copy(S[5]); P.q.identity(); P.alive = true; P.safe = false; P.grounded = name === 'join'; P.speed = name === 'join' ? 0 : 100; P.vel.set(0, 0, P.speed);
    const red = name !== 'join', e = U.spawnPlane({ kind: red ? 'raider' : 'fighter', role: 'fighter', team: red ? 'red' : 'blue', pos: S[1], dir: S[2] }); if (!red) { e.leader = P; e.slot = [30, 5, -40]; }
    for (let i = 0; i < S[3] * 60 && e.alive; i++) { IW.time += 1 / 60; U.step(1 / 60); IW.combat.bullets.length = 0; if (red) P.pos.z += 100 / 60; low = Math.min(low, e.pos.y - Math.max(0, S[0](e.pos.x, e.pos.z))); }
  } finally { Math.random = rand0; IW.world.landAt = land0; }
  return { ok: low >= S[4], low };
}
(async () => {
  const { chromium } = require('playwright'), b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 480, height: 300 } })).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('ironwing:preview', '1'); localStorage.setItem('ironwing:terms', '1'); });
  await p.goto((process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/ironwing/?q=0&noclouds&test&unlock'); await p.waitForFunction(() => window.__IW__ && __IW__.state() === 'menu', null, { timeout: 120000 });
  await p.evaluate(() => { __IW__.pauseLoop(true); __IW__.start('dawnstrike', 0); }); await p.waitForFunction(() => __IW__.state() === 'play', null, { timeout: 120000 });
  await p.addScriptTag({ content: scene.toString() }); let bad = errs.length;
  for (const name of ['slope', 'wall', 'join']) {
    const L = []; for (let s = 1; s <= 20; s++) L.push(await p.evaluate(([n, s]) => scene(n, s), [name, s]));
    const n = L.filter(r => r.ok).length; if (n < 20) bad++; console.log((n < 20 ? 'FAIL ' : 'ok   ') + name.padEnd(6) + n + '/20, lowest ' + Math.min(...L.map(r => r.low)).toFixed(0) + ' m over the ground');
  }
  if (errs.length) console.log('FAIL page errors: ' + errs.join(' | ')); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
