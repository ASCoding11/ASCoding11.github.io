// Is there a building's wall across a lane (street furniture and ramps don't count)? Every 2 m of every lane near the places where the map has a building over a road (node tests/play.js tests/cars-lanes.js; Q=low; AT=x,z;x,z for other places)
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Yards.fast = true; });
const at = process.env.AT ? process.env.AT.split(';').map(p => p.split(',').map(Number)) : [[1834, -200], [1822, 165], [1912, -732], [1937, -853], [1976, -1411], [2015, -1570], [2048, -1700], [2061, -1857], [2081, -2074], [2102, -2377], [1960, 1539], [-292, 323], [-615, 1277], [-1430, -2740], [-1205, -881], [553, 6100], [165, 4849], [-829, 2332], [-17, 1434], [1408, 5861], [309, 5737], [1053, -1813], [2570, 2465], [1037, 3431], [-778, 2754], [193, 1039], [1508, 2214], [668, 5919], [903, -56], [-741, -1608], [-956, -4063], [823, 1666], [738, 5827], [2184, -3022], [1960, 1431], [1816, 986], [2039, -3339], [215, 2781], [1961, 1479], [-1026, 1970], [-736, 2369], [1937, -1037], [1507, 2209]];
let bad = 0;
for (const p of at) {
  const r = await ev(async p => {
    const s = RP.Roads.snap(p[0], p[1], null, 60, 0) || { x: p[0], z: p[1] }; await __RP__.go(s.x, s.z, 0); for (let i = 0; i < 4; i++) { __RP__.sim(20); await new Promise(r => setTimeout(r, 250)); }   // (hand-made houses replace plain ones a little later)
    const W = RP.W, near = [], seen = new Map(); near._raw = true;
    for (const e of RP.Roads.E) { if (!e.ok) continue; for (const L of [e.f, e.r]) for (const off of L) for (let d = 1; d < e.L; d += 2) { const q = RP.Roads.at(e, d, off, {}); if (Math.hypot(q.x - p[0], q.z - p[1]) > 190) continue; const y = q.y || 0; W.near(q.x, q.z, 2, near);
      for (let i = 0; i < W.nearN; i++) { const b = near[i]; if (b.veh || b.parked || b.nocol || b.off || b.kind && b.kind !== 'building' || b.y1 - b.y0 < 3 || b.y0 > y + 2.2 || b.y1 < y + 0.6) continue; const l = W.toLocal(b, q.x, q.z, {}); if (Math.abs(l.x) > b.hx + 0.5 || Math.abs(l.z) > b.hz + 0.5) continue; const k = e.name + ' ' + e.kind + ' | ' + (b.kind || '') + ' ' + (b.id || '') + ' ' + (b.mat || ''); const o = seen.get(k) || { n: 0, x: q.x | 0, z: q.z | 0, y: [b.y0.toFixed(1), b.y1.toFixed(1)].join('..'), wall: Math.max(b.hx, b.hz) * 2 }; o.n++; seen.set(k, o); } } }
    return [...seen].map(([k, o]) => k + ' at ' + o.x + ',' + o.z + ' y ' + o.y + ' ' + o.wall.toFixed(1) + ' m wide, ' + o.n + ' lane points');
  }, p);
  if (r.length) { bad++; log(p.join() + '\n   ' + r.slice(0, 6).join('\n   ')); }
}
ok('no wall across a lane, ' + bad + ' of ' + at.length + ' places have one', !bad);
