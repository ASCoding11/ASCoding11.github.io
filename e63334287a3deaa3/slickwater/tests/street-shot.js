// Pictures of streets from the sidewalk, looking along them (PLACES="times,village" HOUR=13 OUT=… Q=… node tests/play.js tests/street-shot.js), with what they cost
const ALL = { times: [20, 40], fifth: [560, 420], village: [-100, 3070], ues: [980, -1700], china: [1190, 4560], wall: [880, 5900], brooklyn: [2850, 5400], bridge: [1037, 5238], harlem: [600, -4300], soho: [560, 4000] }, env = process.env, SEC = +(env.SEC || 4);
await ev(async h => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Clock.set(h); }, +(env.HOUR || 13));
for (const n of (env.PLACES || 'times,village,ues').split(',')) {
  await ev(async ([x, z, side]) => {
    const e = RP.Roads.near(x, z, 90).map(o => o.e).filter(e => e.kind === 'street' && e.ok && e.L > 60)[0], a = RP.Roads.at(e, 16, side ? -(e.wl + 1.6) : e.wr + 1.6); await __RP__.go(a.x, a.z, a.yaw); }, [...ALL[n], +(env.SIDE || 0)]);
  for (let i = 0; i < SEC; i++) await ev(() => __RP__.sim(60)); await ev(() => { const h = document.getElementById('hud'); if (h) h.style.opacity = 0; });
  const s = await ev(() => { const s = __RP__.state(); return `${RP.Roads.corner(s.pos[0], s.pos[2])}: ${s.calls} calls, ${Math.round(s.tris / 1000)}k tris, ${RP.Traffic.cars.length} cars, parked ${RP.Parked ? RP.Parked.shown : ''}, people ${RP.Peds ? RP.Peds.n() : RP.G.civilians.length}`; }); log(n, s); await shot(n);
}
