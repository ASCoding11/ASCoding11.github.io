// Walks over what the parks built: stairs, bridges, rocks, an arcade (node tests/play.js tests/parks-check.js).  ONLY=bow,rock  just those
// each: from x, z toward yaw (0 downtown, 1.57 east) for so many steps of 1/60 s; what must be true of the way: { max, end: highest and last y; d: metres gone }
const AX = 0.225, B = (a, b) => [203.4 + a * Math.cos(AX) + b * Math.sin(AX), -2197 - a * Math.sin(AX) + b * Math.cos(AX)];
const WAYS = {
  stairs: [...B(-20.6, 34), AX, 400, r => r.max > 4.8 && r.d > 20], arcade: [...B(-1.4, 45), AX, 260, r => r.max < 0.6 && r.d > 8], mall: [300, -1760, AX + Math.PI, 420, r => r.d > 20 && r.max < 0.5],
  bow: [30.6, -2313.8, 1.05, 900, r => r.max > 1.7 && r.end < 0.6 && r.d > 40], gapstow: [371.2, -1344.7, Math.PI - 0.6, 520, r => r.max > 2.3 && r.d > 20],
  // (nobody gets into the memorial's pools)
  pool: [424, 5538, 0, 420, r => r.end > 0 && r.d < 10],
  rock: [-30, -1452, 0, 900, r => r.max > 1.6 && r.d > 15], rink: [283, -1405, 1.57, 700, r => r.d < 32 && r.max < 0.5], bandshell: [262, -2026.5, 1.35, 300, r => r.d < 16]
};
const only = process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(WAYS);
await ev(async () => { await __RP__.start('new'); __RP__.sim(30); if (RP.Run.cur) RP.Run.quit(); });
for (const n of only) {
  const [x, z, yaw, steps, good] = WAYS[n];
  const r = await ev(async ([x, z, yaw, steps]) => {
    await __RP__.go(x, z, yaw); for (let i = 0; i < 90 && (RP.Parks.busy || i < 12); i++) { __RP__.sim(2); await new Promise(f => setTimeout(f, 15)); }
    const p = RP.G.player, a = [p.pos.x, p.pos.z]; let max = -9; __RP__.move(0, 1); for (let i = 0; i < steps; i += 10) { __RP__.sim(10); max = Math.max(max, p.pos.y); } __RP__.move(0, 0);
    return { max: +max.toFixed(2), end: +p.pos.y.toFixed(2), d: +Math.hypot(p.pos.x - a[0], p.pos.z - a[1]).toFixed(1), at: [p.pos.x.toFixed(1), p.pos.z.toFixed(1)], state: p.state };
  }, [x, z, yaw, steps]);
  log(n, JSON.stringify(r)); ok(n, good(r)); if (process.env.OUT) await shot('p_' + n);
}
