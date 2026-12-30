// The quick check (node tests/play.js tests/smoke.js): start, walk, run, aim, shoot, take a car, drive, save, go on
const S = o => o && o.state ? `${o.state} (${o.pos}) ${o.speed} m/s ${o.weapon} ${o.mag}/${o.reserve} ${o.car || 'on foot'} ${o.kmh} km/h, ${o.calls} calls ${Math.round(o.tris / 1000)}k tris` : JSON.stringify(o);
let a = await ev(async () => { await __RP__.start('new'); return __RP__.sim(90); }), b; log(S(a)); ok('started' + (a.mission ? ', in ' + a.mission + ' / ' + a.step : ''), a.state && a.hp === 100); await shot('1start');
a = await ev(async () => { if (RP.Run.cur) RP.Run.quit(); await __RP__.go(2686, 5354, 0); return __RP__.sim(30); });
const to = (o, d) => Math.hypot(o.pos[0] - d.pos[0], o.pos[2] - d.pos[2]);
b = await ev(() => { __RP__.move(0, 1); return __RP__.sim(120); }); log(S(b)); ok('walks', to(a, b) > 3);
a = await ev(() => { __RP__.press('sprint', true); const s = __RP__.sim(150); __RP__.press('sprint', false); __RP__.move(0, 0); __RP__.sim(30); return s; }); log(S(a)); ok('runs', to(a, b) > 8); await shot('2run');
b = await ev(() => { RP.Player.equip(RP.G.player, 'corsa', true); __RP__.press('aim', true); __RP__.sim(40); return __RP__.state(); }); await shot('3aim');
a = await ev(() => { for (let i = 0; i < 3; i++) { __RP__.press('fire', true); __RP__.sim(3); __RP__.press('fire', false); __RP__.sim(14); } __RP__.press('aim', false); return __RP__.sim(20); }); log(S(a)); ok('shoots', a.mag < b.mag);
// (the street is cleared first: a car put down on top of moving traffic was knocked away one time in four)
b = await ev(async () => {
  RP.Traffic.density = 0; await __RP__.go(1010, 1700, 0); RP.Traffic.clear(); const G = RP.G, V = RP.Vehicles, p = G.player, at = RP.Roads.snap(p.pos.x, p.pos.z), T = Object.keys(V.TYPES); __RP__.sim(20);
  const v = V.spawn(T[0], at.x, at.z, at.yaw, '#8a2f2b'), s = Math.sin(v.yaw), c = Math.cos(v.yaw), w = v.ty.wid / 2 + 0.7; p.pos.set(v.pos.x + c * w, v.pos.y, v.pos.z - s * w); __RP__.sim(20); __RP__.press('enter', true); __RP__.sim(2); __RP__.press('enter', false); return __RP__.sim(90);
}); log(S(b)); ok('gets into a car', !!b.car); await shot('4in');
a = await ev(() => { __RP__.move(0, 1); const s = __RP__.sim(240); return s; }); log(S(a)); ok('drives', a.kmh > 25 && to(a, b) > 15); await shot('5drive');
a = await ev(() => { __RP__.move(0, -1); __RP__.sim(150); __RP__.move(0, 0); __RP__.press('enter', true); __RP__.sim(2); __RP__.press('enter', false); __RP__.sim(120); RP.Game.keep(); return __RP__.state(); }); log(S(a)); ok('gets out', !a.car);
b = await ev(async () => { RP.Game.title(); await __RP__.start('load'); return __RP__.sim(20); }); log(S(b)); ok('goes on where you were', b.state && to(a, b) < 12); await shot('6on');
