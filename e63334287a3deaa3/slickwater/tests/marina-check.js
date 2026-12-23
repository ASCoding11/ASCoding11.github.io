// The waterfront's own sets (node tests/play.js tests/marina-check.js; Q=low W=480 H=270): every sign has its picture; the heliport is reached on foot from the street, two helicopters that fly stand on their pads; the cove's boats lie in water
const r = await ev(async () => {
  await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); const S = RP.Sets.get('heliport'), W = RP.W, go = async (x, z) => { await RP.Game.go({ x, y: 0.2, z, yaw: S.yaw + Math.PI / 2 }); for (let k = 0; k < 14; k++) { __RP__.sim(6); await new Promise(r => setTimeout(r, 20)); } };
  const start = RP.Sets.place(S, [-34, 6]); await go(start.x, start.z); const pics = RP.Sets.list.length, lost = []; void pics;
  const air = RP.Vehicles.list.filter(v => v.ty.air).map(v => [v.pos.x, v.pos.y, v.pos.z]), at = RP.Helis.AT.slice(-2), lot = RP.Yard.lots['set heliport'];
  // on foot: from the promenade by 3rd stop to stop, along the building's north side
  const p = new THREE.Vector3(1268, 0.3, 6418), way = [[1300, 6433], [1307, 6438], [start.x, start.z], RP.Sets.place(S, [-8, 6]), RP.Sets.place(S, [13, -20])].map(q => q.x == null ? q : [q.x, q.z]), left = [];
  for (const q of way) { for (let i = 0; i < 600; i++) { const dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz); if (d < 0.6) break; p.y = 1; W.move(p, dx / d * 0.2, dz / d * 0.2, 0.35, 1.8, 0.45); } left.push(+Math.hypot(q[0] - p.x, q[1] - p.z).toFixed(1)); }
  const C = RP.Sets.get('cove'), dry = []; await go(110, 5590); C.L.B.forEach(b => { for (let u = -1; u <= 1; u += 0.5) for (const s of [-0.8, 0.8]) { const c = Math.cos(b.yaw), n = Math.sin(b.yaw), x = b.x + s * b.hx * c + u * b.hz * n, z = b.z - s * b.hx * n + u * b.hz * c; if (RP.City.kind(x, z) !== 255) dry.push([x | 0, z | 0, RP.City.kind(x, z)]); } });
  return { pics: Object.keys(RP.Yard.picId).length, used: RP.Yard.sheetUsed, air, at, solids: lot.B.length, left, boats: C.L.B.length, dry };
});
log(JSON.stringify(r)); ok('all pictures fit on the sheet', r.used < 1 && !!(await ev(() => RP.Yard.picId.edgeline != null && RP.Yard.picId.washheight != null)));
ok('a helicopter on both pads', r.at.every(p => r.air.some(q => Math.hypot(q[0] - p[0], q[2] - p[1]) < 1))); ok('the pier is reached on foot', r.left.every(d => d < 1)); ok('boats lie in water', r.boats > 10 && r.dry.length === 0);
// nothing of the river's walk (trees, railing) on the heliport's deck
const deck = await ev(async () => { const o = RP.Sets.get('heliport'); await RP.Game.go({ x: 1375, y: 0.2, z: 6440, yaw: 0 }); for (let k = 0; k < 400 && (k < 90 || RP.Riverside.busy); k++) { __RP__.sim(0.5); await new Promise(r => setTimeout(r, 12)); } const c = Math.cos(o.yaw), s = Math.sin(o.yaw), l = []; for (const k in RP.Riverside.tiles) RP.Riverside.tiles[k].put.forEach(p => { const x = p[1] - o.x, z = p[2] - o.z, u = x * c - z * s, v = x * s + z * c; if (u > -44 && u < 59 && v > -90 && v < 32 && (v > 3 || u > -4 && u < 27)) l.push([p[0], u | 0, v | 0].join()); }); return l; });
ok('the heliport is kept clear of the walk\'s things ' + deck.slice(0, 4).join(' '), !deck.length);
