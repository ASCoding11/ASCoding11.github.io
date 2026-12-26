// The railing along the rivers' walks (js/city/riverside.js, rails): node tests/play.js tests/railing-check.js
await ev(async () => { await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); });
for (const q of [[295, 6408], [780, 6700], [-86, 5515]]) {
  const r = await ev(async q => { await RP.Game.go({ x: q[0], y: 0.2, z: q[1], yaw: 0 }); for (let k = 0; k < 500 && (k < 60 || RP.Riverside.busy); k++) { __RP__.sim(1); await new Promise(r => setTimeout(r, 10)); }
    const R = [], P = RP.G.player, stuck = [], through = [], C = RP.City; let worst = 0, all = 0, bare = 0; for (const k in RP.Riverside.tiles) { const o = RP.Riverside.tiles[k]; worst = Math.max(worst, o.worst); o.put.forEach(p => { if (p[0] === 'rail' && p[4] > 2.5 && Math.hypot(p[1] - q[0], p[2] - q[1]) < 110) R.push(p); }); }
    const thin = RP.W.boxes.filter(b => b.y1 > 0.7 && b.y1 < 3.2 && Math.hypot(b.x - q[0], b.z - q[1]) < 160), near = (x, z, r) => thin.some(b => { const c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), u = x - b.x, v = z - b.z; return Math.abs(u * c - v * s) < b.hx + r && Math.abs(u * s + v * c) < b.hz + r; });
    for (let x = q[0] - 100; x < q[0] + 100; x++) for (let z = q[1] - 100; z < q[1] + 100; z++) { if (![1, 3, 5, 6, 7, 9, 17].includes(C.kind(x, z))) continue; let n = 0; for (let a = 0; a < 8; a++) if (C.kind(x + Math.sin(a * Math.PI / 4) * 1.2, z + Math.cos(a * Math.PI / 4) * 1.2) === 255) n++; if (!n) continue; all++; if (!near(x, z, 2.8)) bare++; }
    const go = (x, z, y, yaw, n, end) => { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.hp = 100; for (let i = 0; i < n; i++) { P.yaw = yaw; RP.Cam.reset(P); __RP__.move(0, 1); __RP__.sim(8); if (end()) break; } __RP__.move(0, 0); __RP__.sim(30); };
    for (const r of R) { let nx = Math.sin(r[3]), nz = Math.cos(r[3]); if (C.kind(r[1] + nx * 3, r[2] + nz * 3) !== 255) { nx = -nx; nz = -nz; } go(r[1] + nx * 3.2, r[2] + nz * 3.2, -2.6, Math.atan2(-nx, -nz), 70, () => P.pos.y > 0); if (P.pos.y < 0) stuck.push([r[1] | 0, r[2] | 0]); P.pos.set(q[0], 0.3, q[1]); P.vel.set(0, 0, 0); __RP__.sim(40);
      go(r[1] - nx * 1.2, r[2] - nz * 1.2, 0.2, Math.atan2(nx, nz), 14, () => false); if (P.pos.y < 0) through.push([r[1] | 0, r[2] | 0]); P.pos.set(q[0], 0.3, q[1]); P.vel.set(0, 0, 0); __RP__.sim(40); }
    return { n: R.length, stuck, through, worst: +worst.toFixed(1), bare, all }; }, q);
  log(q + ' ' + JSON.stringify(r)); ok(q + ': railed', r.bare < r.all * 0.08);   // (by us or by the park, js/city/parks.js)
  ok(q + ': a swimmer climbs out past it', !r.stuck.length); ok(q + ': a walker is kept in', !r.through.length);
}
// where the park has a railing of its own, right at the edge (the Battery)
{ const r = await ev(async () => { await RP.Game.go({ x: 285, y: 0.2, z: 6390, yaw: 0 }); for (let k = 0; k < 300 && (k < 60 || RP.Riverside.busy); k++) { __RP__.sim(1); await new Promise(r => setTimeout(r, 10)); }
    const P = RP.G.player, bad = []; for (const [x, z, a] of [[261, 6317], [264, 6329], [267, 6341], [279, 6377], [294, 6419, 0.82], [309, 6434], [324, 6449]]) { P.pos.set(x, -2.6, z); P.vel.set(0, 0, 0); P.hp = 100; for (let j = 0; j < 45 && P.pos.y < 0; j++) { P.yaw = a ? Math.PI - a : Math.PI / 2; RP.Cam.reset(P); __RP__.move(0, 1); __RP__.sim(8); } __RP__.move(0, 0); __RP__.sim(60); if (P.pos.y < 0) bad.push([x, z]); P.pos.set(290, 0.3, 6385); P.vel.set(0, 0, 0); __RP__.sim(20); } return bad; });
  log(JSON.stringify(r)); ok('the Battery: a swimmer climbs out', !r.length); }
