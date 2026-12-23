// People find their way up and down stairs in rooms (js/inside.js): to every place upstairs from the door and back, and a partner who follows you.   node tests/play.js tests/rooms-upstairs.js
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const p = RP.G.player; if (p.vehicle) RP.Vehicles.exit(p); RP.Rooms.now = true; __RP__.sim(20); });
for (const id of ['auction', 'law', 'loan', 'precinct', 'records']) {
  const a = await ev(async id => {
    const W = RP.W, r = RP.Rooms.all[id], q = r.at(0, 0, 2); await RP.Game.go({ x: q.x, y: r.fl, z: q.z, yaw: 0 }); for (let i = 0; i < 600 && r.st !== 'in'; i++) { __RP__.step(1); await new Promise(f => setTimeout(f, 20)); } r.partL.forEach(d => d.kind === 'door' && d.locked && d.lock(false)); __RP__.sim(5);
    const t0 = performance.now(), g = RP.Inside.grid(r), ms = Math.round(performance.now() - t0); g.up = g.levels[1]; if (!g.up) return { ms, up: null };
    // walks a way with a body of its own, through doors, and says where it ends up
    const go = P => { const e = { pos: new THREE.Vector3(P[0].x, P[0].y == null ? r.fl : P[0].y, P[0].z) }; let k = 1, n = 0; r.partL.forEach(d => d.kind === 'door' && d.boxes.forEach(b => { b[0].off = true; })); for (; k < P.length && n < 6000; n++) { const dx = P[k].x - e.pos.x, dz = P[k].z - e.pos.z, d = Math.hypot(dx, dz); if (d < 0.3) { k++; continue; } W.move(e.pos, dx / d * 0.05, dz / d * 0.05, RP.TUNING.radius, 1.7); e.pos.y = W.ground(e.pos.x, e.pos.z, e.pos.y + 0.05, 0.47).y; } r.partL.forEach(d => d.kind === 'door' && d.boxes.forEach(b => { b[0].off = false; })); return [e.pos, k === P.length]; };
    const from = r.at(0, 0, 1.6), bad = []; let n = 0;
    for (const k in r.points) { const c = r.points[k], y = W.ground(c.x, c.z, c.y + 0.3, 0.1).y; if (Math.abs(y - g.up.y) > 0.2 || /^(lift|lever|window)$/.test(k)) continue;   // (in an elevator, or out on the fire escape)
      n++; const up = W.path(from.x, from.z, c.x, c.z, 6000, r.fl, y), dn = W.path(c.x, c.z, from.x, from.z, 6000, y, r.fl); if (!up || !dn) { bad.push(k + ' no way ' + !!up + !!dn); continue; } const u = go(up), d = go(dn); if (!u[1] || Math.abs(u[0].y - y) > 0.2) bad.push(k + ' up ends at ' + JSON.stringify(r.loc(u[0].x, u[0].z)) + ' ' + u[0].y.toFixed(1)); if (!d[1] || Math.abs(d[0].y - r.fl) > 0.3) bad.push(k + ' down ends at ' + JSON.stringify(r.loc(d[0].x, d[0].z)) + ' ' + d[0].y.toFixed(1)); }
    return { ms, up: +g.up.y.toFixed(2), free: g.up.ok.reduce((s, v) => s + (v > 0), 0) / 16 | 0, doors: [g.doors.length, g.up.doors.length], cover: [g.pts.length, g.up.pts.length], n, bad };
  }, id);
  log(id, JSON.stringify(a)); ok(id + ': every place upstairs, there and back', a.up && a.n && !a.bad.length);
}
// a companion comes up behind you and down again, by the same means as the story's (K.along)
const m = await ev(async () => {
  const W = RP.W, r = RP.Rooms.all.records, p = RP.G.player, L = r.stairs(), U = RP.Inside.grid(r).levels[1].y, f = r.at(0, 0, 2), top = L[L.length - 1], out = []; p.pos.set(f.x, r.fl, f.z);
  const c = RP.AI.spawnCiv({ x: f.x + 0.8, y: r.fl, z: f.z, yaw: 0 }, { kind: 'guest', wander: 0 }); c.scare = function () {}; const follow = n => { for (let i = 0; i < n; i++) { c.wait = 9; c.pace = 3.6; const P = W.path(c.pos.x, c.pos.z, p.pos.x, p.pos.z, 2500, c.pos.y); c.path = P && P.length > 1 ? P : null; c.pathI = 1; __RP__.sim(20); if (Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z) < 1.4 && Math.abs(c.pos.y - p.pos.y) < 0.6) break; } return +(c.pos.y - r.fl).toFixed(2); };
  p.pos.set(top.x, U, top.z); __RP__.sim(6); out.push(follow(70)); p.pos.set(f.x, r.fl, f.z); __RP__.sim(6); out.push(follow(70)); return { out, up: +(U - r.fl).toFixed(2) };
}); log(JSON.stringify(m)); ok('a companion follows you up, and down again', Math.abs(m.out[0] - m.up) < 0.4 && Math.abs(m.out[1]) < 0.4);
