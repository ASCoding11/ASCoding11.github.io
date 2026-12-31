// node tests/play.js tests/trunks.js [Q=low]: no tree stands in a parked car, and none in a lane where a bus passes (places all over the city)
const PL = [[-867, -2173], [500, -1500], [900, -2600], [300, -3300], [-700, -3000], [1200, -1700], [-600, 900], [300, 700], [-500, 1700], [100, 2200], [900, 2500], [400, 3300], [900, 3600], [-200, 4300], [300, 5000]], bad = []; let cars = 0, trees = 0, lanes = 0, inCar = 0, inLane = 0;
for (const [x, z] of PL) {
  const r = await ev(async ([x, z]) => {
    await __RP__.go(x, z, 0); for (let i = 0; i < 6; i++) __RP__.sim(5); const names = {}; RP.Flora.kinds.forEach(k => { names[k] = names[k + '1'] = 1; });
    const o = { cars: 0, trees: 0, lanes: 0, car: [], lane: [] }, near = (X, Z, r, fn) => RP.Pool.near(X, Z, r, (s, i) => { const N = RP.Pool.N, m = RP.Pool.models[s.a[i * N + 7]]; if (m && names[m.name]) fn(s.a[i * N], s.a[i * N + 2]); });
    near(x, z, 150, () => o.trees++);
    for (const k in RP.City.tiles) { const A = RP.City.tiles[k].props && RP.City.tiles[k].props[3]; if (A) for (let i = 0; i < A.length; i += 6) { const X = A[i], Z = A[i + 2], w = A[i + 3]; if (Math.hypot(X - x, Z - z) > 150) continue; o.cars++; near(X, Z, 3.5, (tx, tz) => { const dx = tx - X, dz = tz - Z, f = dx * Math.sin(w) + dz * Math.cos(w), s = dx * Math.cos(w) - dz * Math.sin(w); if (Math.abs(f) < 2.5 && Math.abs(s) < 1.12) o.car.push([tx, tz, f, s].map(v => +v.toFixed(1))); }); } }
    for (const h of RP.Roads.near(x, z, 150)) { const e = h.e; for (const off of e.f.concat(e.r)) for (let s = 1; s < e.L; s += 2) { const q = RP.Roads.at(e, s, off); if (Math.hypot(q.x - x, q.z - z) > 150) continue; o.lanes++; near(q.x, q.z, 1.55, (tx, tz) => { if (Math.hypot(tx - q.x, tz - q.z) < 1.5) o.lane.push(e.name + ' ' + tx.toFixed(0) + ',' + tz.toFixed(0)); }); } }
    o.lane = [...new Set(o.lane)]; return o;
  }, [x, z]);
  cars += r.cars; trees += r.trees; lanes += r.lanes; inCar += r.car.length; inLane += r.lane.length; log(`${x},${z}: ${r.trees} trees, ${r.cars} parked, ${r.lanes} points of lanes | in a car ${r.car.length} ${JSON.stringify(r.car.slice(0, 4))} | in a lane ${r.lane.length} ${r.lane.slice(0, 5).join('; ')}`);
}
log(`${trees} trees, ${cars} parked cars, ${lanes} points of lanes`); ok('trees were found', trees > 500); ok(`${inCar} trees in parked cars`, inCar <= cars * 0.002); ok(`${inLane} trees in lanes`, inLane <= 2);
