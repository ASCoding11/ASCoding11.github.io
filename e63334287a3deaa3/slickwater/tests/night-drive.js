// The street lamps' light keeps up with you at night although new blocks keep arriving (js/night.js; LIVE=1 Q=low W=480 H=270 node tests/play.js tests/night-drive.js):
// 40 s up First Avenue at 40 m/s by the clock; how far the middle of the light map falls behind. And no part of the city goes wrong when a park's file can't be had.
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Events.off = true; RP.Clock.set(23); const s = RP.Roads.snap(2300, 2600); await __RP__.go(s.x, s.z, s.yaw); });
const r = await ev(async () => {
  const P = RP.G.player, p = P.pos, t0 = performance.now(), x0 = p.x, z0 = p.z, W = RP.Night.U.uNW.value, SP = 1 / W[2]; let last = t0, z = p.z, worst = 0, sum = 0, n = 0, half = 0; RP.Peds.off = true;
  while (performance.now() - t0 < 40000) { await new Promise(f => requestAnimationFrame(f)); const t = performance.now(); z -= 40 * Math.min(0.2, (t - last) / 1000); last = t; const s = RP.Roads.snap(x0 + (z0 - z) * 0, z); p.x = s ? s.x : x0; p.z = z; p.y = RP.W.ground(p.x, p.z, p.y + 2).y; const d = Math.max(Math.abs(p.x - W[0] - SP / 2), Math.abs(p.z - W[1] - SP / 2)); if (W[3]) { worst = Math.max(worst, d); sum += d; n++; } for (const k in RP.City.tiles) if (RP.City.tiles[k].told === false) { half++; break; } }
  return { on: W[3], SP: Math.round(SP), worst: Math.round(worst), mean: Math.round(sum / n), pictures: n, withHalfTold: half, went: Math.round(z0 - z) };
}); log(JSON.stringify(r)); ok('the light map keeps up', r.on > 0 && r.worst < r.SP * 0.42, r);
