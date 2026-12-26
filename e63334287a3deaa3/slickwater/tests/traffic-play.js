// Traffic in the real game (node tests/play.js tests/traffic-play.js): cars come, drive, stop for you, get hit, get taken, and leave nothing behind
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(-14, 30, Math.PI); if (RP.Clock && RP.Clock.set) RP.Clock.set(13); });
const say = () => ev(() => { const T = RP.Traffic.cars, s = __RP__.state(); return { cars: T.length, moving: T.filter(c => c.sp > 1).length, kmh: +(T.reduce((a, c) => a + c.sp, 0) / Math.max(1, T.length) * 3.6).toFixed(0), calls: s.calls, tris: Math.round(s.tris / 1000) + 'k', list: RP.Vehicles.list.length, kinds: T.reduce((o, c) => (o[c.v.type] = (o[c.v.type] || 0) + 1, o), {}) }; });
await ev(() => __RP__.sim(120)); let a = await say(); log(JSON.stringify(a)); ok('cars come (' + a.cars + ')', a.cars >= 8); ok('and drive (' + a.moving + ')', a.moving >= 3); await shot('t1');
await ev(() => { for (let i = 0; i < 6; i++) __RP__.sim(300); }); a = await say(); log('30 s on ' + JSON.stringify(a)); await shot('t2');
// stand in front of one
let r = await ev(() => {
  const G = RP.G, p = G.player; let best = null; for (let t = 0; t < 40 && !best; t++) { for (const c of RP.Traffic.cars) if (c.p.kind === 0 && c.sp > 5 && c.p.stop - c.s > 45 && !c.task && c.v.ty.len < 6) if (!best || c.near < best.near) best = c; if (!best) __RP__.sim(30); } if (!best) return 'none';   // (there may be none at this very moment)
  const v = best.v, on = RP.Traffic._.at(best.p, best.s + 22, {}), x = on.x - Math.cos(on.yaw) * best.lat, z = on.z + Math.sin(on.yaw) * best.lat;   // (on its way, which may bend)
  p.pos.set(x, v.pos.y, z); const hp = p.hp; for (let i = 0; i < 36 && best.sp > 0.2; i++) __RP__.sim(10); window.__c = best; return { street: best.p.e && best.p.e.name, at: [x | 0, z | 0], me: [p.pos.x | 0, p.pos.z | 0], hp: p.hp - hp, sp: best.sp, d: Math.hypot(v.pos.x - p.pos.x, v.pos.z - p.pos.z), why: best.why, block: best.block };
}); log(JSON.stringify(r)); ok('one stops for somebody on the road', r !== 'none' && r.hp === 0 && r.d > 2 && r.sp < 2); await shot('t3stop');
// take it
r = await ev(() => {
  const G = RP.G, p = G.player, v = __c.v, was = new Set(RP.Peds.list), w = v.ty.wid / 2 + 0.7, s = Math.sin(v.yaw), c = Math.cos(v.yaw); p.pos.set(v.pos.x + c * w, v.pos.y, v.pos.z - s * w); __RP__.sim(6); __RP__.press('enter', true); __RP__.sim(2); __RP__.press('enter', false); __RP__.sim(200); window.__v = v;
  return { inIt: p.vehicle === v, traffic: !!v.traffic, people: RP.Peds.list.filter(m => !was.has(m) && Math.hypot(m.pos.x - v.pos.x, m.pos.z - v.pos.z) < 30).length };
}); log(JSON.stringify(r)); ok('its car can be taken, driver out', r.inIt && !r.traffic && r.people >= 1); await shot('t4taken');
// ram another
r = await ev(() => {
  let best = null; for (const c of RP.Traffic.cars) if (c.p.kind === 0 && !c.st && c.v !== __v && c.v.ty.len < 6 && c.s > 26) if (!best || c.near < best.near) best = c; if (!best) return 'none'; const v = __v, t = best.v, s = Math.sin(t.yaw), k = Math.cos(t.yaw);
  v.pos.set(t.pos.x - s * 14, t.pos.y, t.pos.z - k * 14); v.yaw = t.yaw; v.v = 19; v.vx = s * 19; v.vz = k * 19; __RP__.move(0, 1); const o = []; for (let i = 0; i < 20; i++) { __RP__.sim(6); o.push(best.st); } __RP__.move(0, 0); __RP__.sim(120); const st = best.st; __RP__.sim(900);
  return { st: o.join(''), then: st, now: best.st, gone: RP.Traffic.cars.indexOf(best) < 0, sp: best.sp, hp: t.hp };
}); log(JSON.stringify(r)); ok('a rammed car is thrown and gets over it', r !== 'none' && /1/.test(r.st)); await shot('t5ram');
// nothing left behind
r = await ev(async () => { const n = RP.Traffic.cars.length; RP.sys.run('clear'); const left = RP.Vehicles.list.filter(v => v.traffic).length, k = RP.Traffic.cars.length; await __RP__.start('load'); __RP__.sim(60); return { n, left, k, after: RP.Traffic.cars.length }; }); log(JSON.stringify(r)); ok('clear leaves nothing, start brings them back', r.left === 0 && r.k === 0 && r.after > 5);
