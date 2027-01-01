// Ferry landings and old pilings (node tests/play.js tests/landings-check.js; Q=low W=480 H=270): boards have their pictures, the gate is shut to people, the barge floats clear of the quay and carries you, pilings stand in water, lamps light the deck
await ev(async () => { await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); });
for (const n of ['ferryWall', 'ferryCove', 'ferry39']) {
  const r = await ev(async n => {
    const S = RP.Sets.get(n), W = RP.W, P = q => RP.Sets.place(S, q), go = P([0, -7]); await RP.Game.go({ x: go.x, y: 0.2, z: go.z, yaw: S.yaw }); for (let k = 0; k < 20; k++) { __RP__.sim(6); await new Promise(r => setTimeout(r, 30)); }
    const walk = (a, b, y) => { const s = P(a), e = P(b), p = new THREE.Vector3(s.x, y, s.z); for (let i = 0; i < 400; i++) { const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz); if (d < 0.3) break; W.move(p, dx / d * 0.15, dz / d * 0.15, 0.35, 1.8, 0.45); const f = W.floor ? W.floor(p.x, p.z, p.y + 0.5) : null; if (f != null && isFinite(f)) p.y = f; } return +Math.hypot(e.x - p.x, e.z - p.z).toFixed(1); };
    let wet = 0, all = 0; for (let u = -14; u <= 14; u += 2) for (let v = 13; v <= 26; v += 2) { const q = P([u, v]); all++; if (RP.City.kind(q.x, q.z) === 255) wet++; }
    const T = RP.City.tileAt ? RP.City.tileAt(P([7, 16.6]).x, P([7, 16.6]).z) : null, q = P([7, 16.6]); let lit = 0; for (const k in RP.City.tiles) { const l = RP.City.tiles[k].stLamps || []; for (let i = 0; i < l.length; i += 4) if (Math.hypot(l[i] - q.x, l[i + 2] - q.z) < 1) lit++; } void T;
    const land = []; for (let v = -9; v <= -3; v += 1) { const q = P([0, v]); land.push(RP.City.kind(q.x, q.z)); }
    return { pic: RP.Yard.picId[n] != null, B: S.L ? S.L.B.length : 0, gate: walk([0, -5], [0, 1.5], 0.3), wet, all, lit, land: land.join() };
  }, n);
  log(n, JSON.stringify(r)); ok(n + ': its board', r.pic); ok(n + ': the gate is shut', r.gate > 1.5); ok(n + ': afloat', r.wet === r.all); ok(n + ': lit', r.lit === 1); ok(n + ': on the quay', !/(^|,)(254|255|0)(,|$)/.test(r.land));
}
const posts = await ev(async () => { const o = []; for (let i = 0; i < 6; i++) { const S = RP.Sets.get('posts' + i), g = RP.Sets.place(S, [0, -10]); await RP.Game.go({ x: g.x, y: 0.2, z: g.z, yaw: S.yaw }); for (let k = 0; k < 16; k++) { __RP__.sim(6); await new Promise(r => setTimeout(r, 30)); } let dry = 0; const w = S.area; void w; for (let u = -8; u <= 8; u += 2) for (let v = 3; v < 42; v += 3) { const q = RP.Sets.place(S, [u, v]); if (RP.City.kind(q.x, q.z) !== 255) dry++; } o.push([i, dry, !!S.L]); } return o; });
log(JSON.stringify(posts)); ok("pilings stand in water", posts.every(a => a[1] === 0 && a[2]));

// the two wide barges the map has as land: [name, the gangway's x, the barge's middle]
for (const [n, g, bx, bz] of [['ferryHook', 1.8, 2.4, 31.2], ['ferry20', -2.6, -3.3, 57.3]]) {
  const r = await ev(async ([n, g, bx, bz]) => {
    const W = RP.W, S = RP.Sets.get(n), at = q => RP.Sets.place(S, q), go = (a, b) => { const s = at(a), e = at(b), v = new THREE.Vector3(s.x, 0.3, s.z); for (let i = 0; i < 600; i++) { const dx = e.x - v.x, dz = e.z - v.z, d = Math.hypot(dx, dz); if (d < 0.4) break; W.move(v, dx / d * 0.15, dz / d * 0.15, 0.35, 1.8, 0.45); } return +Math.hypot(e.x - v.x, e.z - v.z).toFixed(1); };
    await RP.Game.go({ x: at([g, -8]).x, y: 0.2, z: at([g, -8]).z, yaw: S.yaw }); for (let k = 0; k < 120; k++) { __RP__.sim(0.1); await new Promise(r => setTimeout(r, 12)); }
    const deck = [[g, 6], [g, bz - 9], [bx, bz], [bx - 12, bz - 3], [bx + 12, bz + 3]].map(q => +W.ground(at(q).x, at(q).z, 3).y.toFixed(2)), l = at([bx + 7, bz]); let lit = 0, tree = 0;
    for (const k in RP.City.tiles) { const t = RP.City.tiles[k], a = t.stLamps || []; for (let i = 0; i < a.length; i += 4) if (Math.hypot(a[i] - l.x, a[i + 2] - l.z) < 1) lit++; } let wet = 0; for (let u = -12; u <= 12; u += 3) { const q = at([bx + 2.6 + u, bz + 10.4]); if (RP.City.kind(q.x, q.z) === 255) wet++; }
    return { pic: RP.Yard.picId[n] != null, gate: go([g, -5], [g, 2]), way: go([g, 3], [bx, bz - 3.2]), deck, lit, wet, tree };
  }, [n, g, bx, bz]);
  log(n, JSON.stringify(r)); ok(n + ': its board, its gate shut', r.pic && r.gate > 1.5); ok(n + ': gangway and barge carry you', r.way < 1 && r.deck.every(y => Math.abs(y - 0.18) < 0.06)); ok(n + ': lit, its boat afloat', r.lit === 1 && r.wet === 9);
}
