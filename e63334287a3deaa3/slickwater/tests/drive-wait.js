// Driving in the ordinary way never makes the game stop for a street (LIVE=1 Q=low W=480 H=270 node tests/play.js tests/drive-wait.js): 60 s up First Avenue at 45 m/s, faster than a car gets there, by the clock
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Events.off = true; RP.waits = true; const s = RP.Roads.snap(2300, 2600); await __RP__.go(s.x, s.z, s.yaw); });
const r = await ev(async () => { const P = RP.G.player, p = P.pos, C = RP.City, t0 = performance.now(), x0 = p.x, z0 = p.z; let last = t0, z = p.z; RP.Peds.off = true;
  while (performance.now() - t0 < 60000) { const t = performance.now(), dt = Math.min(0.25, (t - last) / 1000); last = t; if (!RP.G.loading) { z -= 45 * dt; p.set(x0, 1.5, z); P.vel.set(0, 0, -45); P.fallStart = 1; } await new Promise(f => setTimeout(f, 40)); }
  return { went: Math.round(z0 - z), waits: RP.lost.waits || 0, tiles: C.count, missing: C.nearMissing }; });
log(JSON.stringify(r)); ok('it never had to wait', r.waits === 0 && r.went > 400);
