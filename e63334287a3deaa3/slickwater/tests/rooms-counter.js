// A barber and a bookshop, the everyday shops' way: what they sell, the tip jar, the box in the back, and a gun at the counter.   node tests/play.js tests/rooms-counter.js   (ONLY=slice0,cafe2: others)
const ids = ((typeof process !== 'undefined' && process.env.ONLY) || 'barber8,books6').split(',');
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const p = RP.G.player; if (p.vehicle) RP.Vehicles.exit(p); RP.Rooms.now = true; RP.Clock.set(13); });
for (const id of ids) {
  log(id, await ev(async id => { const r = RP.Rooms.all[id], a = r.at(0, 0, -4); await __RP__.go(a.x, a.z, r.yaw, { fresh: true }); for (let i = 0; i < 300 && r.st !== 'in'; i++) { __RP__.step(1); if (i % 5 === 0) await new Promise(q => setTimeout(q, 30)); } __RP__.sim(60); return r.st; }, id));
  const at = pt => ev(([id, pt]) => { const a = RP.Rooms.all[id].points[pt], p = RP.G.player; p.pos.set(a.x, .16, a.z); p.vel.set(0, 0, 0); p.yaw = a.yaw; p.ppos = null; RP.Cam.reset(p); __RP__.sim(12); return RP.Use.best && RP.Use.best.id; }, [id, pt]);
  const press = sec => ev(sec => { const c = RP.Cash.n; __RP__.press('interact', true); __RP__.sim(Math.max(2, Math.ceil(sec * 60) + 6)); __RP__.press('interact', false); __RP__.sim(3); return RP.Cash.n - c; }, sec);
  ok(id + ': somebody keeps it', await ev(id => RP.G.civilians.some(c => c.room === id), id)); await ev(() => { RP.save.cash = 100; RP.Police.forget('all'); });
  if (id.startsWith('barber')) {
    await ev(() => { const P = RP.G.player; RP.Police.report({ face: true, level: 1, x: P.pos.x + 200, z: P.pos.z }); }); const b = await at('chair'); await shot('chair'); const had = await ev(() => RP.Police.clues.some(c => c.kind === 'face')), n = await press(0), has = await ev(() => RP.Police.clues.some(c => c.kind === 'face')); ok('haircut ' + [b, n, had, has], b === id + '.chair' && n === -25 && had && !has); await ev(() => RP.Police.forget('all'));
  } else { await ev(() => { RP.G.player.hp = 40; }); const b = await at('counter'); await shot('counter_' + id); const n = await press(0), hp = await ev(() => RP.G.player.hp), up = await ev(id => RP.Rooms.all[id].def.rob.heal || 35, id); ok('buys something ' + [b, n, hp], b === `rob.${id}.snack` && n < 0 && hp >= Math.min(100, 40 + up) - 1); }
  let b = await at('box'), n = await press(1.6); ok('the box ' + [b, n], b === `rob.${id}.thing.box` && n >= 140);
  b = await at('tips'); n = await press(.7); ok('the tip jar ' + [b, n], b === `rob.${id}.thing.tips` && n >= 6);
  await at('counter'); await ev(id => { const p = RP.G.player, c = RP.G.civilians.find(c => c.room === id), gun = Object.keys(p.inv).find(k => !RP.Weapons.DEFS[k].melee); RP.Player.equip(p, gun, true); __RP__.sim(30); __RP__.press('aim', true); for (let i = 0; i < 8; i++) { const a = RP.Cam.aimRay(), d = Math.atan2(c.pos.x - a.o.x, c.pos.z - a.o.z) - Math.atan2(a.dir.x, a.dir.z); RP.Cam.yaw += Math.atan2(Math.sin(d), Math.cos(d)); __RP__.sim(20); } }, id);
  await shot('gun_' + id); const s = await ev(id => RP.Rob.state(id), id); n = await press(0); ok('gives the till ' + JSON.stringify(s) + ' ' + n, s.fear && n >= 40); await ev(() => __RP__.press('aim', false));
}
