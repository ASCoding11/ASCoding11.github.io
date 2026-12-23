// The walks along the rivers (js/city/riverside.js): node tests/play.js tests/river-check.js. Benches, lamps, bins and trees stand on paving by the water, none
// in a wall, on a bicycle path or in each other, some can be sat on, one can walk along the railing, and the work stays small
await ev(async () => { await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); });
let all = {}, total = 0;
for (const [n, x, z] of [['W 47th', -1430, 300], ['W 30th', -1418, 1240], ['W 24th', -1330, 1790], ['E 20s', 2745, 2500], ['Stuyvesant', 2960, 3300], ['Seaport', 1500, 5750]]) {
  const r = await ev(async p => {
    await RP.Game.go({ x: p[0], y: 0.2, z: p[1], yaw: 0 }); const U = RP.Riverside; let o = null;
    for (let k = 0; k < 400; k++) { __RP__.sim(0.1); await new Promise(r => setTimeout(r, 12)); const t = RP.City.at(p[0], p[1]); o = t && U.tiles[t.k]; if (o && o.done) break; }
    if (!o || !o.done) return { done: false, parks: o && o.parks && o.parks.map(q => q.id + q.state).join() }; const c = {}, bad = [];
    for (const a of o.put) { c[a[0]] = (c[a[0]] || 0) + 1; const k = RP.City.kind(a[1], a[2]), q = RP.Parks.at(a[1], a[2]), m = q && q.mat(a[1], a[2]); if (![3, 5, 6, 9].includes(k) || /asph|yline|lawn|bed/.test(m || '')) bad.push(a.join() + ' on ' + k + m); }
    for (let i = 0; i < o.put.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(o.put[i][1] - o.put[j][1], o.put[i][2] - o.put[j][2]) < 0.65) bad.push('two: ' + o.put[i].join() + ' ' + o.put[j].join());
    return { done: true, c, bad, spots: o.spots, ms: +o.ms.toFixed(1), worst: +o.worst.toFixed(1) };
  }, [x, z]);
  log(n, JSON.stringify(r)); ok(n + ': furnished', r.done); if (!r.done) continue; ok(n + ': everything on paving of its own ' + r.bad.slice(0, 3).join(' | '), !r.bad.length); for (const k in r.c) { all[k] = (all[k] || 0) + r.c[k]; total += r.c[k]; }
}
log(JSON.stringify(all)); ok('enough of it: ' + total, total > 60); for (const k of ['lamp', 'bench', 'tree', 'bin', 'planter', 'ring', 'viewer']) ok(k + ' somewhere', all[k] > 0);
// the heliport near W 30th: two helicopters on it, and one can go in by its gate to the pads
const h = await ev(async () => {
  const o = RP.Sets.get('westpads'), a = RP.Sets.place(o, [13, 42]); await RP.Game.go({ x: a.x, y: 0.2, z: a.z, yaw: 0 }); for (let k = 0; k < 160; k++) { __RP__.sim(0.1); await new Promise(r => setTimeout(r, 12)); }
  const near = RP.Vehicles.list.filter(v => v.ty.air && Math.hypot(v.pos.x - o.x, v.pos.z - o.z) < 60).map(v => [Math.round(v.pos.x), +v.pos.y.toFixed(2), Math.round(v.pos.z)]);
  // the way in: [local x, z] from the walk through the gate, past the terminal's front, to the middle pad: no box in it
  const hit = [], way = [[13, 42], [7.6, 42], [7.6, 30], [4, 26], [-1.6, 11]]; for (let i = 1; i < way.length; i++) for (let s = 0; s <= 1; s += 0.05) { const p = RP.Sets.place(o, [way[i - 1][0] + (way[i][0] - way[i - 1][0]) * s, way[i - 1][1] + (way[i][1] - way[i - 1][1]) * s]);
    for (const b of RP.W.boxes) { if (!b || b.y1 < 0.6 || b.y0 > 1.8) continue; const u = p.x - b.x, v = p.z - b.z, c = Math.cos(b.yaw || 0), n = Math.sin(b.yaw || 0); if (Math.abs(u * c - v * n) < b.hx + 0.35 && Math.abs(u * n + v * c) < b.hz + 0.35) hit.push([i, +s.toFixed(2), b.kind, b.mat].join()); } }
  return { near, hit, on: o.on !== false };
});
log(JSON.stringify(h)); ok('two helicopters at the W 30th St heliport', h.near.length === 2 && h.near.every(a => a[1] > 0 && a[1] < 1.5)); ok('the way in is free ' + h.hit.slice(0, 3).join(' | '), !h.hit.length);
