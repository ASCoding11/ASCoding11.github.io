// what the cars cost in a picture: triangles really drawn (after what is out of view is left out), and cars by level.  Q=low node tests/play.js tests/cars-cost.js
// Seventh Avenue at 38th Street and a Village street, on foot, looking both ways along the street
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Clock.set(13); });
const spots = [0, 557];
for (const [n, x, z] of [['Seventh and 38th', spots[0], spots[1]], ['Village', -100, 3070], ['the fight test street', -883, 1912]]) {
  const at = await ev(async ([x, z]) => { const e = RP.Roads.near(x, z, 90).map(o => o.e).filter(e => e.kind === 'street' && e.ok && e.L > 60)[0], a = RP.Roads.at(e, e.L / 2, e.wr + 1.6); await __RP__.go(a.x, a.z, a.yaw); for (let k = 0; k < 150 && RP.G.loading; k++) { await new Promise(r => setTimeout(r, 200)); __RP__.sim(1); } __RP__.sim(120); return a.yaw; }, [x, z]);
  for (const turn of [0, Math.PI]) { const r = await ev(yaw => { RP.Cam.yaw = yaw; __RP__.sim(2); RP.Cam.yaw = yaw; __RP__.sim(1); const C = RP.Cars, sum = m => { let t = 0; if (m) for (let i = 0; i < m._multiDrawCount; i++) t += m._multiDrawCounts[i] / 3; return Math.round(t); }, L = {}, cam = RP.R.camera.position; let S = null; RP.R.scene.traverse(o => { if (o.name === 'cars shade') S = o; });
    const by = {}; const ids = C.O._multiDrawCounts; for (let i = 0; i < C.O._multiDrawCount; i++) { const n = ids[i] / 3, k = n < 260 ? 'shell' : n < 1500 ? 'wheel/L3/person' : n < 4000 ? 'L2' : n < 13000 ? 'L1' : 'L0'; by[k] = by[k] || [0, 0]; by[k][0]++; by[k][1] += n; }
    return { body: sum(C.O), glass: sum(C.G), shade: sum(S), by, parked: RP.Parked.shown, driving: RP.Vehicles.list.length, all: __RP__.state().tris }; }, at + turn); log(n, String(await ev(() => RP.Roads.corner(RP.G.player.pos.x, RP.G.player.pos.z))), turn ? 'back' : 'ahead', 'CARS', r.body + r.glass + r.shade, JSON.stringify(r)); await shot(n.replace(/ /g, '') + (turn ? 'b' : 'a')); }
}
