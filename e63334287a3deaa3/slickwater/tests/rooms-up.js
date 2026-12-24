// Can you walk up every room's stairs, and down again?   node tests/play.js tests/rooms-up.js      ONLY="law loan"
await ev(async () => { await __RP__.start('new'); RP.Rooms.now = true; if (RP.Run.cur) RP.Run.quit(); });
for (const id of process.env.ONLY ? process.env.ONLY.split(' ') : await ev(() => RP.Rooms.list.filter(r => r.def.stairs).map(r => r.id))) {
  const q = await ev(async id => {
    const r = RP.Rooms.all[id], R = __RP__, G = RP.G; await R.go(r.at(0, 0, -3).x, r.at(0, 0, -3).z, r.yaw, { fresh: true }); for (let i = 0; i < 1500 && r.st !== 'in'; i++) { R.step(1); await new Promise(k => setTimeout(k, 40)); } if (r.st !== 'in') return ['never came in: ' + r.st];
    r.partL.forEach(p => { if (p.kind === 'door') { p.locked = false; } }); const out = [];
    for (const down of [false, true]) {
      const L = r.stairs(down), p = G.player; if (!down) { p.pos.set(L[0].x, 0.15, L[0].z); p.vel.set(0, 0, 0); }
      for (const w of L) { let n = 0; for (; n < 240 && Math.hypot(w.x - p.pos.x, w.z - p.pos.z) > .35; n++) { RP.Cam.yaw = Math.atan2(w.x - p.pos.x, w.z - p.pos.z); R.move(0, .7); r.partL.forEach(d => { if (d.kind !== 'door' || d.want) return; const q = d.boxes[0][1], a = r.at(q.x, 0, q.z); if (Math.hypot(a.x - p.pos.x, a.z - p.pos.z) < 1.4) d.open(1, p.pos); }); RP._noDraw = true; R.step(4); r.partL.forEach(d => d.step(4 / 60)); }
        if (n >= 240) { const s = r.loc(p.pos.x, p.pos.z); out.push('stuck at ' + s.x.toFixed(2) + ' ' + (p.pos.y - .15).toFixed(2) + ' ' + s.z.toFixed(2)); break; } }
      R.move(0, 0); R.step(20); out.push((p.pos.y - .15).toFixed(2)); }
    return out; }, id);
  ok(id + ' ' + q.join(', '), q.length === 2 && +q[0] > 2.5 && +q[1] < .3);
}
