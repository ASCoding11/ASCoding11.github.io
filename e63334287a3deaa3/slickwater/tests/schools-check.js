// School yards and real ball courts (node tests/play.js tests/schools-check.js): the ground the flights show paved is no grass, every court lies where the City says, its baskets can be reached,
// a fence to the street has a way in, and none stands twice (Parks draws no lines where a real court is known)
await ev(async () => { await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); RP.Yards.fast = true; });
const go = (x, z) => ev(async ([x, z]) => { await RP.Game.go({ x, y: 0.2, z, yaw: 0 }); for (let k = 0; k < 300 && (k < 40 || RP.Yards.busy); k++) { __RP__.sim(0.3); await new Promise(r => setTimeout(r, 10)); } }, [x, z]);
const PLACES = [['Sixth Avenue', 347, 3560, 1], ['East 11th Street', 1545, 2705, 1], ['Henry Street', 2425, 4345, 1], ['Seward', 1970, 4240, 0], ['West 52nd Street', -815, -600, 1], ['Chambers Street', 236, 5072, 2]]; let n = 0;
for (const [name, x, z, k] of PLACES) {
  await go(x, z); const r = await ev(([x, z]) => {
    const o = { courts: 0, off: [], grass: 0, hoops: 0, fence: 0, gap: 0 }, L = []; for (const t in RP.Yards.tiles) L.push(...RP.Yards.tiles[t].plans.filter(Boolean)); const P = RP.City.at(x, z);
    L.filter(f => f.kind === 'ballcourt' && Math.hypot(f.x - x, f.z - z) < 80).forEach(f => { o.courts++; const k = RP.City.kind(f.x, f.z); if (k === 4 || k > 17) o.off.push([f.x, f.z, k]); });
    L.filter(f => f.kind === 'schoolfence').forEach(f => { o.fence++; if (f.way) o.gap++; }); L.filter(f => f.kind === 'schoolyard' && Math.hypot(f.x - x, f.z - z) < 80).forEach(f => { o.items = f.items.length; f.items.forEach(e => { if (RP.City.kind(e[1], e[2]) === 4) o.grass++; }); }); return o;
  }, [x, z]); log(name, JSON.stringify(r)); await shot('school' + n++); ok(name + ': on hard ground', r.courts + (r.items || 0) > 0 && !r.off.length && !r.grass); if (k === 1) ok(name + ': a painted yard behind a fence with a way in', r.items > 3 && r.gap > 0);
}
// in through every way in there
const w = await ev(async () => { await RP.Game.go({ x: 347, y: 0.2, z: 3560, yaw: 0 }); for (let k = 0; k < 300 && (k < 40 || RP.Yards.busy); k++) { __RP__.sim(0.3); await new Promise(r => setTimeout(r, 10)); }
  const out = []; for (const k in RP.Yards.tiles) RP.Yards.tiles[k].plans.filter(f => f && f.way).forEach(f => { const w = f.way; let open = 0; for (let u = 0; u < w[4]; u += 0.2) if (!RP.Yards.tiles[k].L.B.some(b => { const l = RP.W.toLocal(b, w[0] + w[2] * u, w[1] + w[3] * u, {}); return Math.abs(l.x) < b.hx + 0.3 && Math.abs(l.z) < b.hz + 0.3; })) open++; out.push(open); }); return out; });
log('ways in, steps of 0.2 m', JSON.stringify(w)); ok('the ways in are wide enough', w.length > 0 && w.every(v => v > 5));
// a car on a lift stays there, the one below is yours
const c = await ev(async () => { await RP.Game.go({ x: 1854, y: 0.2, z: 1472, yaw: 0 }); for (let k = 0; k < 300 && (k < 40 || RP.Yards.busy); k++) { __RP__.sim(0.3); await new Promise(r => setTimeout(r, 10)); }
  const A = RP.City.at(1854, 1472).props[3], o = { up: 0, down: 0, bad: 0, tall: 0 }; for (let i = 0; i < A.length; i += 6) if (Math.hypot(A[i] - 1854, A[i + 2] - 1472) < 40) { if (A[i + 1] > 1.5) o.up++; else o.down++; const c = RP.Parked.nearest(A[i], A[i + 2], 1.5); if (c && c.y > 1.5) o.bad++; }
  return o; }); log('lifts', JSON.stringify(c)); await shot('lifts'); ok('cars on lifts, only those below can be taken', c.up > 20 && c.down > 10 && !c.bad);
// the bus companies' yards hold buses, and a car on a pier's roof is one you can take there
const g = await ev(async () => { const o = {}; for (const [n, x, z] of [['a', -1197, 60], ['b', -874, 440]]) { await RP.Game.go({ x, y: 0.2, z, yaw: 0 }); for (let k = 0; k < 300 && (k < 60 || RP.Yards.busy); k++) { __RP__.sim(0.5); await new Promise(r => setTimeout(r, 10)); }
    const f = RP.Yards.at(x, z - (n === 'a' ? 27 : 16)); o[n] = 0; const seen = new Set(); if (f) for (let u = -f.w / 2; u < f.w / 2; u += 1) for (let v = -f.d / 2; v < f.d / 2; v += 1) { const c = RP.Parked.nearest(f.wx(u, v), f.wz(u, v), 1); if (c && (c.k === 'bus' || c.want === 'bus')) seen.add(c.id); } o[n] = seen.size; }
  await RP.Game.go({ x: -1400, y: 13.4, z: -408, yaw: 0 }); for (let k = 0; k < 60; k++) { __RP__.sim(0.5); await new Promise(r => setTimeout(r, 10)); } const c = RP.Parked.nearest(-1400, -406, 14); o.roof = c ? +c.y.toFixed(1) : null; const v = c && RP.Parked.wake(c); if (v) { __RP__.sim(60); o.car = +v.pos.y.toFixed(1); } return o; });
log('buses', JSON.stringify(g)); ok('buses in the bus yards', g.a > 20 && g.b > 4); ok('cars on the pier roof stand on it', g.roof > 13 && g.car > 12.5);
