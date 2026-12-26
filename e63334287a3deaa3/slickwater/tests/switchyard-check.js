// The switchyard between 13th and 14th Street (node tests/play.js tests/switchyard-check.js; Q=low W=480 H=270): the old brick house is gone, nobody walks through the wall, the deck carries, nothing of the city stands in it
await ev(async () => { await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); await RP.Game.go({ x: 2322, y: 0.2, z: 2500, yaw: 1.57 }); for (let k = 0; k < 160; k++) { __RP__.sim(0.1); await new Promise(r => setTimeout(r, 12)); } });
const r = await ev(() => {
  const W = RP.W, S = RP.Sets.get('volts'), through = []; const go = (a, b) => { const p = new THREE.Vector3(a[0], 0.3, a[1]); for (let i = 0; i < 200; i++) { const dx = b[0] - p.x, dz = b[1] - p.z, d = Math.hypot(dx, dz); if (d < 0.4) break; W.move(p, dx / d * 0.15, dz / d * 0.15, 0.35, 1.8, 0.45); } return Math.hypot(b[0] - p.x, b[1] - p.z); };
  for (let x = 2334; x < 2532; x += 6.3) { if (go([x, 2468], [x, 2472.4]) < 1.2) through.push([x | 0, 'N']); if (go([x, 2536.6], [x, 2532]) < 1.2) through.push([x | 0, 'S']); } for (let z = 2476; z < 2532; z += 5) { if (go([2325.6, z], [2331, z]) < 1.2) through.push([z, 'W']); if (go([2537.4, z], [2532.4, z]) < 1.2) through.push([z, 'E']); }
  const low = []; for (const p of [[2366, 2498], [2430, 2505], [2490, 2508], [2348, 2525], [2512, 2525], [2445, 2479]]) { const y = W.ground(p[0], p[1], 9).y; if (Math.abs(y - 7.4) > 0.12) low.push([p, +y.toFixed(2)]); }
  const inn = []; for (const k in RP.City.tiles) { const t = RP.City.tiles[k]; for (const j in t.props) { const B = t.props[j]; for (let q = 0; q < B.length; q += 6) if (B[q] > 2330 && B[q] < 2533 && B[q + 2] > 2472 && B[q + 2] < 2532.6) inn.push(j); } }
  const b = RP.Landmarks.list.filter(o => o.rows && o.rows.some(r => r[0] === 'E 14 St 2446')), house = []; for (let x = 2331; x < 2532; x += 3) for (let z = 2473; z < 2532; z += 3) { const h = RP.City.height(x, z); if (h > 10) house.push([x, z, Math.round(h)]); }   // (its deck is 7.4 m high and its wall 9; three points at the corner are the building across the street; the old house may have left the City's own list as well)
  return { through, low, inn: inn.slice(0, 6), things: S.L ? S.L.B.length : 0, old: b.some(o => !o.taken || o.rows.length > 1), house: house.slice(0, 5), n: house.length };
});
log(JSON.stringify(r)); ok('the wall holds all the way round ' + JSON.stringify(r.through.slice(0, 5)), !r.through.length); ok('the deck carries ' + JSON.stringify(r.low), !r.low.length); ok('no tree and no car of the city in it ' + r.inn, !r.inn.length); ok('the set stands: ' + r.things, r.things > 60); ok('the old house is gone, and none stands in it: ' + r.n, r.n < 5 && !r.old);

// the red steel across the street: its wall holds, no house of the city is left inside, nothing of the street's in it
const q = await ev(async () => {
  await RP.Game.go({ x: 2322, y: 0.2, z: 2410, yaw: 1.57 }); for (let k = 0; k < 120; k++) { __RP__.sim(0.1); await new Promise(r => setTimeout(r, 12)); }
  const W = RP.W, through = [], go = (a, b) => { const p = new THREE.Vector3(a[0], 0.3, a[1]); for (let i = 0; i < 200; i++) { const dx = b[0] - p.x, dz = b[1] - p.z, d = Math.hypot(dx, dz); if (d < 0.4) break; W.move(p, dx / d * 0.15, dz / d * 0.15, 0.35, 1.8, 0.45); } return Math.hypot(b[0] - p.x, b[1] - p.z); };
  for (let x = 2331; x < 2396; x += 5) { if (go([x, 2442.6], [x, 2437]) < 1.2) through.push([x, 'S']); if (go([x, 2373.6], [x, 2379]) < 1.2) through.push([x, 'N']); } for (let z = 2380; z < 2437; z += 5) if (go([2325.4, z], [2331, z]) < 1.2) through.push([z, 'W']);
  const inn = []; for (const k in RP.City.tiles) { const t = RP.City.tiles[k]; for (const j in t.props) { const B = t.props[j]; for (let i = 0; i < B.length; i += 6) if (B[i + 1] < 3 && B[i] > 2330 && B[i] < 2396 && B[i + 2] > 2378 && B[i + 2] < 2438) inn.push(j); } }
  const house = []; for (let x = 2331; x < 2396; x += 3) for (let z = 2379; z < 2438; z += 3) { const h = RP.City.height(x, z); if (h > 1) house.push([x, z, Math.round(h)]); }
  return { through, inn: inn.slice(0, 5), house: house.slice(0, 4), n: house.length };
});
log(JSON.stringify(q)); ok('the red steel: its wall holds ' + JSON.stringify(q.through.slice(0, 5)), !q.through.length); ok('the red steel: nothing of the street in it', !q.inn.length); ok('the red steel: no house left inside ' + q.n, !q.n);
