// Can Alma's car be parked by hand in Good Until Tuesday?   node tests/play.js tests/stranger-park.js
// Backs in the way everybody does it (beside the front car, wheel over, wheel back, straighten) from a few starting points and says which end up parked.
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(-690, -2655, 0); for (let i = 0; i < 6; i++) __RP__.sim(60); RP.Run.start('stranger-space', 1); for (let i = 0; i < 4; i++) __RP__.sim(60); });
const r = await ev(() => { const mm = RP.Run.cur, v = mm.cars.hers, S = RP.Strangers, out = [], keys = RP.In; mm.left = 1e6; let tried = 0;
  const go = (thr, st, n) => { for (let i = 0; i < n; i++) { v.ctl = { throttle: thr, steer: st, brake: 0, hand: 0 }; v.driven = true; __RP__.sim(1); } };
  for (const f of [4.6, 5.2, 5.8, 6.4]) for (const a of [50, 65, 80, 95]) for (const b of [45, 60, 75, 90]) { tried++;
    const s = S.slot(mm), c = Math.cos(s.yaw), q = Math.sin(s.yaw); RP.Story.put(v, { x: s.x + q * f + c * 2.5, y: s.y, z: s.z + c * f - q * 2.5, yaw: s.yaw });
    go(-0.5, 1, a); go(-0.5, -1, b); go(0, 0, 40); const x = v.pos.x - s.x, z = v.pos.z - s.z; out.push([Math.abs(x * c - z * q), x * q + z * c, Math.sin(v.yaw - s.yaw), f, a, b]); if (RP.Run.cur !== mm || mm.step !== 1) return { tried, done: [f, a, b], out: [] }; }
  out.sort((x, y) => x[0] + Math.abs(x[2]) * 3 + Math.abs(x[1]) * 0.3 - y[0] - Math.abs(y[2]) * 3 - Math.abs(y[1]) * 0.3); return { tried, best: out.slice(0, 5).map(o => o.map(n => +n.toFixed(2)).join(' ')) }; });
log(JSON.stringify(r)); ok('it can be parked by hand', !!r.done);
