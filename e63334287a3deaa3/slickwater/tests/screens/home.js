// Wherever you go down, you wake up on this side of the shut bridges, with a way to the next job; and a save that is over there comes home.   node tests/play.js tests/screens/home.js
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); __RP__.sim(5); });
const at = () => ev(() => { const p = RP.G.player; return { x: Math.round(p.pos.x), z: Math.round(p.pos.z), over: RP.Roads.over(p.pos.x, p.pos.z) > 0, zone: RP.Gps.zone(p.pos.x, p.pos.z) }; });
for (const [n, x, z] of [['the pound', 2690, 4600], ['East River Park', 2560, 3700], ['the UN', 1450, 350]]) {
  await ev(async ([x, z]) => { await __RP__.go(x, z, 0); __RP__.sim(20); RP.G.player.takeDamage(999, {}); for (let i = 0; i < 14; i++) __RP__.sim(15); }, [x, z]); await p.waitForFunction(() => !RP.G.loading && RP.G.player && RP.G.player.alive, null, { timeout: 60000 });
  await ev(() => { for (let i = 0; i < 30; i++) __RP__.sim(15); }); const q = await at(); q.way = await ev(() => !!RP.Gps.path); log(n + ' ' + JSON.stringify(q)); ok('knocked out at ' + n + ': awake on this side, with a way', !q.over && q.way); }
await ev(async () => { Object.assign(RP.part('you', {}), { x: 3408, z: 5507, y: 0 }); await __RP__.start('load'); __RP__.sim(20); }); const h = await at(); log(JSON.stringify(h)); ok('a save from over there wakes up at home', !h.over);
