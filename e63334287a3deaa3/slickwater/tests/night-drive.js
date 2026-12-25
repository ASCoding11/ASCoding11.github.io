// The street lamps' light keeps up with you at night although new blocks keep arriving (js/night.js; Q=low W=480 H=270 node tests/play.js tests/night-drive.js):
// 360 pictures, 30 a second, up First Avenue at 40 m/s; how far the middle of the light map falls behind.
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Events.off = true; RP.Peds.off = true; RP.Clock.set(23); const s = RP.Roads.snap(2300, 2600); await __RP__.go(s.x, s.z, s.yaw); __RP__.step(2); });
const r = { on: 0, first: null, worst: 0, sum: 0, n: 0, half: 0 }; let z0 = null;
for (let i = 0; i < 360; i += 6) {
  const q = await ev(async () => { let o; for (let k = 0; k < 6; k++) { const p = RP.G.player.pos, z = p.z - 40 / 30, s = RP.Roads.snap(p.x, z); p.x = s ? s.x : p.x; p.z = z; p.y = RP.W.ground(p.x, z, p.y + 2).y; __RP__.step(1, 1 / 30); await new Promise(f => setTimeout(f, 5)); const W = RP.Night.U.uNW.value; o = { on: W[3], z: p.z, d: W[3] ? Math.max(Math.abs(p.x - W[0] - 0.5 / W[2]), Math.abs(p.z - W[1] - 0.5 / W[2])) : 0, SP: 1 / W[2], half: Object.values(RP.City.tiles).some(t => t.told === false) }; } return o; });
  if (z0 === null) z0 = q.z; r.on = q.on; r.SP = q.SP; if (q.on && r.first === null && q.d < q.SP * 0.35) r.first = i; if (q.on && r.first !== null) {   // (before that it is still the map of where the jump began)
    r.worst = Math.max(r.worst, q.d); r.sum += q.d; r.n++; } if (q.half) r.half++; r.went = z0 - q.z;
}
log(JSON.stringify({ lit: r.on, firstAt: r.first, reach: Math.round(r.SP / 2), worst: Math.round(r.worst), mean: Math.round(r.sum / Math.max(1, r.n)), withHalfTold: r.half + '/60', went: Math.round(r.went) })); ok('there is light', r.on > 0 && r.first !== null && r.first < 60, r); ok('and it keeps up', r.n > 0 && r.worst < r.SP * 0.35, r);
