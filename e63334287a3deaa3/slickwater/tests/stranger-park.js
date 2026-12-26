// Can Alma's car be parked by hand in Good Until Tuesday?   node tests/play.js tests/stranger-park.js
// Backs in the way everybody does it (beside the front car, wheel over, wheel back, straighten) from a few starting points and says which end up parked.
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(-690, -2655, 0); for (let i = 0; i < 6; i++) __RP__.sim(60); RP.Run.start('stranger-space', 1); for (let i = 0; i < 4; i++) __RP__.sim(60); });
const r = await ev(() => { const mm = RP.Run.cur, v = mm.cars.hers, S = RP.Strangers, out = []; mm.left = 1e6; RP.Vehicles.exit(RP.G.player); v.driven = true;
  const go = (thr, st, n) => { v.ctl = { throttle: thr, steer: st, brake: 0, hand: 0 }; __RP__.sim(n); };
  for (const f of [5.2, 6]) for (const a of [70, 90, 110]) for (const b of [60, 80, 100]) {
    const s = S.slot(mm), c = Math.cos(s.yaw), q = Math.sin(s.yaw); RP.Story.put(v, { x: s.x + q * f + c * 2.5, y: s.y, z: s.z + c * f - q * 2.5, yaw: s.yaw });
    go(-0.5, -1, a); go(-0.5, 1, b); v.ctl = { throttle: 0, steer: 0, brake: 1, hand: 0 }; __RP__.sim(30); const x = v.pos.x - s.x, z = v.pos.z - s.z; out.push([Math.abs(x * c - z * q), x * q + z * c, Math.sin(v.yaw - s.yaw), f, a, b]); }
  const bad = o => Math.max(0, o[0] - 0.7) + Math.max(0, Math.abs(o[1]) - 1.75) + Math.max(0, Math.abs(o[2]) - 0.17) * 3; out.sort((x, y) => bad(x) - bad(y)); return { in: out.filter(o => bad(o) === 0).length, of: out.length, best: out.slice(0, 4).map(o => o.map(n => +n.toFixed(2)).join(' ')) }; });
log(JSON.stringify(r)); ok('it can be parked by hand', r.in > 0);
