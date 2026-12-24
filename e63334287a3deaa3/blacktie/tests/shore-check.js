/*
 * Agent 00X: guards and the sea. `node e63334287a3deaa3/blacktie/tests/shore-check.js`.
 * There is a way on foot from the quay to the harbour pier and back, the harbour's guard walks his round on it, those who come
 * for you there come along it, and nobody walks off a quay into the water even when they are given no way at all.
 */
const { ok, page, run } = require('./lib'), RATES = [60, 30, 15];
run({
  async way(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = __RP__, W = RP.W; t.start('free'); RP._noDraw = true; const far = (a, c) => { const w = W.path(a[0], a[1], c[0], c[1], 20000, a[2]); return w ? w.map(q => [Math.round(q.x), Math.round(q.z)]) : null; };
      // the step can be walked up by anyone, at any place along it
      const up = [32.4, 33.5, 35, 36.5].map(x => { const q = new THREE.Vector3(x, 1.6, 26.6); for (let i = 0; i < 40; i++) { W.move(q, 0, 0.08, RP.TUNING.radius, 1.7); q.y = W.ground(q.x, q.z, q.y + 0.05, 0.47).y; } return [x, +q.y.toFixed(1), +q.z.toFixed(1)]; });
      return { out: far([10, 24, 2.6], [34, 62]), back: far([34, 62, 2.2], [10, 24]), round: far([18, 30, 1.6], [34, 30]), up };
    });
    ok(r.out && r.back && r.round, 'there is a way on to the pier and off it', r); ok(r.up.every(u => u[1] === 2.2 && u[2] > 29), 'the step can be walked up', r.up);
  },
  async round(b) {
    const p = await page(b);
    for (const fps of RATES) {
      const r = await p.evaluate(dt => {
        const t = __RP__, G = RP.G, o = {}; RP._noDraw = true; t.start('free'); const g = G.guards.filter(g => g.patrol && g.patrol.some(q => q.z === 70))[0]; let low = 9, out = 0;
        G.player.pos.set(-150, 16.5, -22); G.player.godT = 1e9; for (let i = 0; i < 110 / dt; i++) { t.step(1, dt); low = Math.min(low, g.pos.y); out = Math.max(out, g.pos.z); } o.round = [low, out].map(v => +v.toFixed(1));
        // sent straight at the sea from the quay and from the pier, with no way to go by
        const path = RP.W.path; RP.W.path = () => null; o.off = [[24, 1.6, 31, 24, 70], [33, 2.2, 60, 10, 60]].map(q => { g.pos.set(q[0], q[1], q[2]); g.path = null; g.goal = null; let d = 9; for (let i = 0; i < 12 / dt; i++) { const m = RP.AI.goTo(g, q[3], q[4], dt); RP.AI.moveBody(g, m.dx, m.dz, 3.4, dt, true); d = Math.min(d, g.pos.y); } return +d.toFixed(1); }); RP.W.path = path;
        return o;
      }, 1 / fps);
      console.log('round', fps, JSON.stringify(r)); ok(r.round[0] > 1.2 && r.round[1] > 60, 'the harbour guard walks out along the pier and stays dry at ' + fps, r); ok(r.off.every(y => y > -0.35), 'nobody walks off into the sea at ' + fps, r);
    }
  },
  async siege(b) {
    // wait on the pier with the town after you: they come along it, none under water
    const p = await page(b);
    const r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, W = RP.W; RP._noDraw = true; t.start('job-cases'); const P = G.player; P.pos.set(34, 2.2, 66); P.fallStart = 2.2; P.godT = 1e9; let low = 9, at = null; const wet = G.guards.filter(g => g.pos.y < W.water).length; RP.Alert.set(3);
      for (let k = 0; k < 2; k++) { const g = RP.AI.spawnGuard('enforcer', { x: 10 + k * 2, z: 24, y: 2.6 }); RP.AI.alertGuard(g, P.pos, false); } for (let i = 0; i < 100 * 60; i++) { t.step(1); G.guards.forEach(g => { if (!g.alive) return; if (Math.hypot(g.pos.x - 34, g.pos.z - 45) < 25) low = Math.min(low, g.pos.y); }); }
      // and a man sent from the town to where you stand walks there (whether they rush you or shoot from the quay is up to them)
      const g = RP.AI.spawnGuard('enforcer', { x: 10, z: 24, y: 2.6 }); for (let i = 0; i < 60 * 60 && !at; i++) { const m = RP.AI.goTo(g, 34, 66, 1 / 60); RP.AI.moveBody(g, m.dx, m.dz, 3.4, 1 / 60, true); RP.G.time += 1 / 60; low = Math.min(low, g.pos.y); if (Math.hypot(g.pos.x - 34, g.pos.z - 66) < 1.5) at = [g.pos.x, g.pos.y, g.pos.z].map(Math.round); }
      return { wet, low: +low.toFixed(1), at };
    });
    console.log('siege', JSON.stringify(r)); ok(!r.wet, 'nobody starts under water', r); ok(r.low > 0.05, 'nobody wades out to you', r); ok(r.at && r.at[1] === 2, 'a man sent to you comes along the pier', r);
  }
});
