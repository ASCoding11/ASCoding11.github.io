// The Queensboro Bridge's two upper roads (node tests/play.js tests/ramps-check.js): up each of them from the street, on foot and in a car, to the fence before the steel bridge; and what goes under them
await ev(async () => { await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); RP.Yards.fast = true; });
const WAY = { south: [[1496.6, -1050], [1496.6, -1090], [1497, -1125], [1499, -1140], [1503.6, -1150.6], [1511, -1158.6], [1521, -1163.6], [1533, -1166.3], [1580, -1167], [1650, -1168], [1705, -1169.6], [1760, -1169], [1781, -1169]], north: [[1515.7, -1370], [1515.7, -1330], [1515.5, -1279], [1516, -1250], [1518.4, -1237.5], [1523.6, -1226], [1531.5, -1216.2], [1541.5, -1208.8], [1553, -1203.2], [1580, -1197.2], [1650, -1193.6], [1705, -1188.6], [1760, -1188], [1781, -1188]] };
for (const n of ['south', 'north']) {
  await ev(async p => { await RP.Game.go({ x: p[0], y: 0.3, z: p[1], yaw: 0 }); for (let k = 0; k < 20; k++) { __RP__.sim(4); await new Promise(r => setTimeout(r, 40)); } }, WAY[n][0]);
  // (the world round the player only is solid: they come along)
  const near = async q => { await ev(async q => { await RP.Game.go({ x: q[0], y: q[2] + 0.5, z: q[1], yaw: 0 }); for (let k = 0; k < 8; k++) { __RP__.sim(3); await new Promise(r => setTimeout(r, 30)); } }, q); };
  let q = [WAY[n][0][0], WAY[n][0][1], 0.2], drop = 0, reached = 1; const at = []; for (let i = 1; i < WAY[n].length; i++) {
    await near(q); const g = await ev(([a, P]) => { const W = RP.W, p = new THREE.Vector3(a[0], a[2], a[1]); let k = 0, drop = 0; for (; k < 2500; k++) { const dx = P[0] - p.x, dz = P[1] - p.z, d = Math.hypot(dx, dz), y = p.y; if (d < 0.6) break; W.move(p, dx / d * 0.1, dz / d * 0.1, 0.35, 1.8, 0.45); p.y = W.ground(p.x, p.z, y + 0.4).y; drop = Math.max(drop, y - p.y); } return [p.x, p.z, p.y, drop, k < 2500]; }, [q, WAY[n][i]]);
    q = g; drop = Math.max(drop, g[3]); at.push(+g[2].toFixed(1)); if (!g[4]) break; reached++;
  }
  let r = { reached, of: WAY[n].length, y: q[2], drop, at };
  log(n, JSON.stringify(r)); ok(n + ': on foot from the street to the top', r.reached === r.of && r.y > 25 && r.drop < 0.4);
  // the car, pushed along at 40 km/h: the last stretch from First Avenue on and the first from the street
  const D = [[0, 4], [WAY[n].length - 4, WAY[n].length - 1]]; r = []; for (const [a, b] of D) { const y0 = a ? at[a - 1] : 0.2; await near([WAY[n][a][0] + (a ? 0 : 7), WAY[n][a][1], y0]);
    r.push(await ev(([P, y0]) => { const v = RP.Vehicles.spawn('muscle', P[0][0], P[0][1], Math.atan2(P[1][0] - P[0][0], P[1][1] - P[0][1]), null, y0); v.keep = true; let i = 1, k = 0; for (; i < P.length && k < 500; k++) { const dx = P[i][0] - v.pos.x, dz = P[i][1] - v.pos.z, d = Math.hypot(dx, dz); if (d < 3) { i++; continue; } v.yaw = Math.atan2(dx, dz); v.vx = dx / d * 11; v.vz = dz / d * 11; v.v = 11; RP._noDraw = true; __RP__.step(3); RP._noDraw = false; } const y = v.pos.y; RP.Vehicles.remove(v); return [i === P.length, +y.toFixed(1)]; }, [WAY[n].slice(a, b), y0])); }
  log(n, 'car', JSON.stringify(r)); ok(n + ': a car gets up it', r[0][0] && r[0][1] > 4 && r[1][0] && r[1][1] > 20);
}
await ev(async () => { await RP.Game.go({ x: 1515, y: 0.3, z: -1200, yaw: 0 }); for (let k = 0; k < 10; k++) { __RP__.sim(3); await new Promise(r => setTimeout(r, 40)); } });
const u = await ev(() => { const o = {}; for (const [n, x, z] of [['59th', 1497.5, -1133], ['60th', 1536, -1212], ['61st', 1515.5, -1291]]) { let y = 0; for (y = 0.5; y < 12; y += 0.1) if (RP.W.near(x, z, 0.5, []).slice(0, RP.W.nearN).some(b => b.deck && b.y0 < y && b.y1 > y)) break; o[n] = +y.toFixed(1); } return o; }); log(JSON.stringify(u)); ok('trucks go under them (4 m and more)', Object.values(u).every(v => v >= 4));
