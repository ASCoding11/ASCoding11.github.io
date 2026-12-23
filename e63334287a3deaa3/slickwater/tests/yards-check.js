/*
 * Yards (kit.js, sets, yards.js): do they stand, open, break and come back?     node tests/play.js tests/yards-check.js
 * The pound on Pier 36: the first mission's car stands free in it, the gate shuts when the engine starts, a car goes through the fence, the
 * gate and the booth, everything stands again on a new start, and a person on foot is stopped by the fence.
 */
await ev(() => { window.broke = []; RP.on('broke', b => broke.push(b.kind + (b.set ? '' : '?'))); window.PO = () => RP.Sets.get('pound'); window.at = (x, z, y) => RP.Sets.place(PO(), [x, z, y || 0]); return __RP__.start('new'); });
await ev(() => __RP__.sim(20)); await shot('start');
let r = await ev(() => { const S = PO(), l = S.L.H.filter(h => h.w < 0).length, c = RP.G.player.vehicle || RP.Vehicles.list[0], b = c && RP.W.near(c.pos.x, c.pos.z, 3.5, []).filter(b => b.kind === 'yard' && Math.hypot(b.x - c.pos.x, b.z - c.pos.z) < 2.2).length; return { gate: S.gate, lost: l, things: S.L.H.length, boxes: S.L.B.length, solid: !!S.L.on, near: b, car: c && [c.pos.x, c.pos.z].map(Math.round) }; }); log(JSON.stringify(r));
ok('the pound stands, the gate is open, nothing on top of the car', r.gate === 1 && r.solid && !r.lost && !r.near);
r = await ev(async () => { RP.emit('scene', 'engine'); __RP__.sim(300); const a = PO().gate; __RP__.sim(480); return [a, PO().gate]; }); log(JSON.stringify(r)); ok('the engine shuts it, slowly', r[0] > 0.3 && r[0] < 0.8 && r[1] === 0);
await ev(() => { if (RP.Missions && RP.Missions.quit) RP.Missions.quit(); window.hold = null; window.go = (v, sp) => { v.v = sp; v.vx = Math.sin(v.yaw) * sp; v.vz = Math.cos(v.yaw) * sp; v.w = 0; v.asleep = false; v.still = 0; }; RP.sys.add('hold', { order: 1, step: () => { if (hold && hold.n-- > 0 && hold.v.v < hold.s * 0.8) go(hold.v, hold.s * 0.8); } }); });
const drive = (from, speed, n) => ev(a => {
  const p = at(...a.from), v = window.V || (window.V = RP.G.player.vehicle); v.pos.set(p.x, RP.City.floor(p.x, p.z), p.z); v.yaw = p.yaw; v.slip = 0; go(v, a.speed); broke.length = 0; hold = { v, n: 40, s: a.speed };
  __RP__.sim(a.n); const l = RP.Sets.local(PO(), v.pos.x, v.pos.z); return { at: l.map(x => +x.toFixed(1)), v: +v.v.toFixed(1), broke: broke.slice(), hp: Math.round(v.hp) };
}, { from, speed, n });
r = await drive([40, -11.6, Math.PI], 14, 60); log('fence at 14 m/s', JSON.stringify(r)); ok('a car goes through the fence', r.broke.includes('fence') && r.at[1] < -18); await shot('fence');
r = await drive([18, -10, Math.PI], 14, 60); log('gate at 14 m/s', JSON.stringify(r)); ok('and through the shut gate', r.broke.includes('gate') && r.at[1] < -18); await shot('gate');
r = await drive([21, -13, -Math.PI / 2], 14, 60); log('booth at 16 m/s', JSON.stringify(r)); ok('and takes the booth along', r.broke.includes('booth')); await ev(() => { V.hp = 100; V.dead = false; });
r = await drive([48, -12.5, Math.PI], 3, 60); log('fence at 3 m/s', JSON.stringify(r)); ok('but not at walking pace', !r.broke.includes('fence') && r.at[1] > -16);
r = await ev(() => { go(V, 0); RP.Vehicles.exit(RP.G.player); __RP__.sim(90); const p = at(30, -14.5, Math.PI), q = RP.G.player; q.pos.set(p.x, .2, p.z); q.yaw = p.yaw; RP.Cam.reset(q); __RP__.move(0, 1); __RP__.sim(90); __RP__.move(0, 0); return RP.Sets.local(PO(), q.pos.x, q.pos.z); }); log(JSON.stringify(r)); ok('a person on foot is stopped by it', r[1] > -16.1);
r = await ev(async () => { await __RP__.start('new'); __RP__.sim(20); const S = PO(); return { gone: S.L.B.filter(b => b.gone).length, bent: S.L.H.filter(h => h.a[h.w + 8] > 2000).length, gate: S.gate, off: !!S.off }; }); log(JSON.stringify(r)); ok('a new start finds it whole', !r.gone && !r.bent && r.gate === 1 && !r.off);
