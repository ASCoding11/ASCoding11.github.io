/*
 * Agent 00X's missions: `node e63334287a3deaa3/blacktie/tests/mission-check.js [part]`. Each part is a fault that was found
 * by playing and must not come back.
 *   checkpoint  a checkpoint belongs to one run of one mission, and a retry keeps the time, kills and "seen" it had
 *   road        cars arrive on the viaduct (not under it), climb the coast road at speed, and the tunnel floors are whole
 *   stealth     somebody sneaking up behind a guard can take them down; walking up normally is noticed
 */
const { ok, page, run } = require('./lib');
run({
  async checkpoint(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = window.__RP__, R = RP.Run, o = {}, at = (x, y, z) => { const P = RP.G.player; P.pos.set(x, y, z); P.fallStart = y; };
      t.start('villa'); t.sim(120); at(-171, 20.4, 8); t.step(4); o.garden = [RP.G.mission.step, R.cp];
      t.start('piazza'); o.fresh = [R.cp, R.cpPos]; t.start('piazza', R.cp || 0); const q = RP.G.player.pos; o.where = [q.x, q.z, RP.G.mission.step];
      t.start('villa'); t.sim(120); at(-171, 20.4, 8); t.step(4); t.start('free'); t.start('free', R.cp || 0); t.step(30); o.free = [RP.G.mission.step, !!RP.G.objPos, RP.G.mission.def.steps.length];
      // results stay true through a retry
      t.start('villa'); RP.G.player.kills = 3; RP.G.player.shots = 10; RP.G.player.hits = 4; R.stats.takedowns = 2; RP.G.mission.unseen = false; RP.G.time = 100; at(-171, 20.4, 8); t.step(4); o.cp = R.cp;
      t.sim(60); t.start('villa', R.cp); const P = RP.G.player; o.kept = [Math.round(RP.G.time), P.kills, P.shots, P.hits, R.stats.takedowns, RP.G.mission.unseen];
      RP.save.done = {}; RP.G.mission.hasLedger = true; t.step(2); at(-178, 3, 84); t.step(4); o.over = RP.G.over; o.rec = RP.save.done.villa;
      t.start('villa', 0); o.again = [Math.round(RP.G.time), RP.G.player.kills, RP.G.mission.unseen, R.cp]; return o;
    });
    ok(r.garden[0] === 1 && r.garden[1] === 1, 'the garden is a checkpoint', r.garden); ok(r.fresh[0] === 0 && !r.fresh[1], 'a new mission forgets the last one’s checkpoint', r.fresh);
    ok(Math.hypot(r.where[0] - 0.5, r.where[1] - 11) < 1 && r.where[2] === 0, 'restarting Saint’s Square starts in the square', r.where); ok(r.free[0] === 0 && r.free[1], 'free roam keeps its objective', r.free);
    ok(JSON.stringify(r.kept) === '[100,3,10,4,2,false]', 'a retry keeps time, kills, shots, hits, takedowns and seen', r.kept);
    ok(r.over && r.rec && r.rec.best >= 100 && !r.rec.ghost, 'no false best time or Ghost after a retry', [r.over, r.rec]); ok(JSON.stringify(r.again) === '[0,0,true,0]', 'a fresh start is fresh', r.again);
  },
  async road(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = window.__RP__, W = RP.W, o = { hills: [] }; t.start('chase');
      const L = RP.map.driveLine, road = x => { for (let i = 1; i < L.length; i++) if (L[i][0] >= x && L[i - 1][0] < x) { const k = (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]), m = j => L[i - 1][j] + (L[i][j] - L[i - 1][j]) * k; return { x, z: m(1), y: m(2), yaw: Math.atan2(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]) }; } };
      // the retry after the viaduct, and a chaser arriving on it
      const s = road(880), P = RP.G.player; P.pos.set(s.x, s.y, s.z); RP.Run.cp = 3; RP.Run.cpPos = P.pos.clone(); RP.Run.cpYaw = 0; t.start('chase', 3);
      const v = RP.Vehicles.list.filter(v => v.type === 'spider' && !v.traffic).sort((a, c) => Math.abs(a.pos.x - 880) - Math.abs(c.pos.x - 880))[0]; o.via = [v.pos.x, v.pos.y, s.y]; const c = RP.Vehicles.chaser(30); o.chaser = [c.pos.x, c.pos.y, road(c.pos.x).y];
      // up the hill at x 72 and 98, on the road, foot down
      [[62, 76], [90, 104]].forEach(h => { t.start('chase'); RP.Traffic.clear(); const a = road(h[0]), P = RP.G.player; P.pos.set(a.x, a.y, a.z); const c = RP.Vehicles.spawn('spider', a.x, a.z, a.yaw, '#8f1d22', a.y);
        t.sim(30); P.pos.copy(c.pos); RP.Vehicles.enter(P, c); t.sim(30); c.pos.set(a.x, a.y, a.z); c.yaw = a.yaw; c.v = 19; let slow = 99, n = 0; RP._noDraw = true; t.move(0, 1);
        for (; n < 150 && c.pos.x < h[1]; n++) { const w = road(c.pos.x + 9); let e = Math.atan2(w.x - c.pos.x, w.z - c.pos.z) - c.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); t.move(Math.max(-1, Math.min(1, -e * 3)), 1); t.step(1); slow = Math.min(slow, c.v); }
        RP._noDraw = false; o.hills.push([h[0], +c.pos.x.toFixed(1), +slow.toFixed(1), +c.hp.toFixed(1), n, P.vehicle === c]); t.move(0, 0); });
      // no holes in either lane, tunnels included (the bridge is a deck, not land)
      let worst = [0]; for (let x = 60; x < 1370; x += 0.5) { const a = road(x); if (!a) continue; for (const l of [-2.6, 0, 2.6]) { const X = x + Math.cos(a.yaw) * l, Z = a.z - Math.sin(a.yaw) * l, g = W.ground(X, Z, a.y + 1).y, d = a.y - g; if (d > worst[0]) worst = [+d.toFixed(2), +X.toFixed(1), +Z.toFixed(1)]; } } o.worst = worst; return o;
    });
    ok(Math.abs(r.via[1] - r.via[2]) < 1.5, 'after the viaduct the car waits on the road', r.via); ok(Math.abs(r.chaser[1] - r.chaser[2]) < 1.5, 'a chaser arrives on the road', r.chaser);
    r.hills.forEach(h => ok(h[1] > h[0] + 11 && h[2] > 13 && h[3] > 99, 'uphill at x ' + h[0] + ' without stopping or damage', h)); ok(r.worst[0] < 0.8, 'the road has no holes', r.worst);
  },
  async stealth(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = window.__RP__, go = (sneak, i, front) => {
        if (!i) { t.start('piazza'); } RP.G.guards.forEach(g => { g.alive = false; g.ghost = true; g.actor.root.visible = false; }); t.step(130); const P = RP.G.player, a = i * 0.785;
        const g = RP.AI.spawnGuard('sentry', { x: -8, z: 18, yaw: a }); g.yaw = a; const f = front ? -1 : 1; P.pos.set(-8 - Math.sin(a) * 4 * f, 2.6, 18 - Math.cos(a) * 4 * f); P.yaw = a; P.stealth = sneak; RP.Cam.reset(P); RP.Cam.yaw = a; let seen = 0, td = false;
        for (let n = 0, ready = -1; n < 420 && !td; n++) { RP.Cam.yaw = P.yaw = Math.atan2(g.pos.x - P.pos.x, g.pos.z - P.pos.z); g.yaw = a; t.move(0, g.pos.distanceTo(P.pos) > 1.25 ? 1 : 0); t.step(1); if (RP.Player.takedownTarget(P)) { if (ready < 0) ready = n; } if (ready >= 0 && n - ready >= 15) t.press('fire', true); if (P.state === 'takedown') td = true; if (g.aware > 0.7) { seen = 1; if (!sneak) break; } }
        t.press('fire', false); t.move(0, 0); return [td, seen, +g.pos.distanceTo(P.pos).toFixed(2)]; };
      const o = { sneak: [], walk: [], front: [] }; RP._noDraw = true; for (let i = 0; i < 8; i++) o.sneak.push(go(true, i)); for (let i = 0; i < 4; i++) o.walk.push(go(false, i)); for (let i = 0; i < 4; i++) o.front.push(go(true, i, true)); return o;
    });
    const n = r.sneak.filter(x => x[0]).length; ok(n >= 7, 'a quarter of a second late is still in time, sneaking up from behind: ' + n + ' of 8', r.sneak); ok(r.walk.every(x => x[1] && !x[0]), 'walking up without sneaking is noticed', r.walk); ok(r.front.every(x => x[1] && !x[0]), 'sneaking up from the front is seen', r.front);
  }
});
