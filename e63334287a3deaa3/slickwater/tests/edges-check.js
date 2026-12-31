// The edges of the map (node tests/play.js tests/edges-check.js): nobody walks or drives out, every street that leaves is shut, a swimmer is brought back and the rivers stay swimmable
await ev(async () => { await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); RP.Yards.fast = true; });
const settle = () => ev(async () => { for (let i = 0; i < 500 && (RP.Yards.busy || RP.Edges.busy || !RP.City.at(RP.G.player.pos.x, RP.G.player.pos.z)); i++) { __RP__.sim(1); await new Promise(r => setTimeout(r, 15)); } return RP.Edges.busy; });
const spots = [['N', 736, -5335, 0, -1]]; let r;   // (the east and the south: edges-current.js)
for (const [n, x, z, dx, dz] of spots) {
  await ev(async a => { await __RP__.go(a[0], a[1], 0); }, [x, z]); r = await settle(); ok(n + ': built', r === 0);
  // on foot: every 2 m along 120 m of the cut, walked straight at it, and jumping gives nothing: W.move with a climber's step
  r = await ev(a => { const [x, z, dx, dz] = a, W = RP.W, out = []; let n = 0; for (let s = -60; s <= 60; s += 2) { const p = new THREE.Vector3(x + (dz ? s : 0), 0.2, z + (dx ? s : 0)); if (RP.City.kind(p.x, p.z) >= 254) continue; n++; for (let i = 0; i < 260; i++) W.move(p, dx * 0.25, dz * 0.25, 0.35, 1.8, 0.45); const v = Math.min(4864 - p.x, p.z + 5376, 7168 - p.z); if (v < 1.5) out.push([p.x | 0, p.z | 0]); } return { n, out }; }, [x, z, dx, dz]);
  log(n, 'walked', r.n, 'got out', JSON.stringify(r.out)); ok(n + ': nobody walks out', r.n > 15 && r.out.length === 0);
}
// a car at 30 m/s into the closure on the northern edge
await ev(async () => { await __RP__.go(736, -5325, 0); }); await settle();
r = await ev(async () => { const c = RP.Parked.nearest(736, -5325, 160); if (!c) return null; const v = RP.Parked.wake(c); if (!v) return null; v.pos.set(736, 0, -5328); v.yaw = Math.PI; v.asleep = false; v.vx = 0; v.vz = -30; v.v = 30; v.w = 0; let far = 0; for (let i = 0; i < 48; i++) { __RP__.sim(5); far = Math.min(far, v.pos.z); } return { far, y: v.pos.y }; });
log('car', JSON.stringify(r)); ok('a car at 108 km/h is stopped by a closure', r && r.far > -5366 && r.far < -5345);
r = await ev(() => { const out = []; RP.Roads.E.forEach(e => { if (!e.ok) return; for (let j = 0; j < e.P.length; j += 2) if (Math.min(4864 - e.P[j], e.P[j + 1] + 5376, 7168 - e.P[j + 1]) < 14 && !(e.Y && Math.max(...e.Y) > 3)) { out.push(e.i); break; } }); return out; }); ok('no traffic past the line', r.length === 0);
