// Every room with a street door can be walked into and out of, however it was reached: the city's own wall leaves its doorway free.   node tests/play.js tests/rooms-doors.js   (PART=law,bank: only those)
// Two things must be true of every front: no box of the city stands in it, and the wall one sees there was found and opened (r.walls, cut).
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const p = RP.G.player; if (p.vehicle) RP.Vehicles.exit(p); RP.Rooms.now = true; __RP__.sim(20); });
const only = await ev(() => (new URLSearchParams(location.search).get('part') || '').split(',').filter(Boolean)), ids = (await ev(() => Object.keys(RP.Rooms.all).filter(k => { const d = RP.Rooms.all[k].def; return !d.lift && !d.low && !d.landmark && !d.noWall; }))).filter(k => !only.length || only.includes(k));
for (const id of ids.slice(Math.max(0, ids.indexOf(process.env.FROM)))) {   // (FROM=grocer12: that one and all after it)
  const a = await ev(async id => {
    const W = RP.W, r = RP.Rooms.all[id], q = r.at(0, 0, 2); await RP.Game.go({ x: q.x, y: r.fl, z: q.z, yaw: 0 }); for (let i = 0; i < 600 && r.st !== 'in' && r.st !== 'none'; i++) { __RP__.step(1); await new Promise(f => setTimeout(f, 20)); } __RP__.sim(30); if (r.st === 'none') return null;
    const o = r.fronts.map(h => { const c = r.at(h.x, 0, h.z), l = [], y = r.yaw + h.yaw; W.near(c.x, c.z, 0.5, l); return l.slice(0, W.nearN).filter(b => b.kind === 'building' && !b.off && b.y0 < r.fl + 1 && b.y1 > r.fl + 1).filter(b => { const dx = c.x - b.x, dz = c.z - b.z, u = dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw), v = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw); return Math.abs(u) < b.hx - 0.05 && Math.abs(v) < b.hz + 0.35; }).length; });
    return { st: r.st, cut: r.fronts.map(h => r.walls.some(w => w.h === h && !!w.cut)), solid: o };
  }, id);
  if (!a) { log(id + ': a hand-made house stands there now, so no such shop (js/rooms.js)'); continue; }
  log(id, JSON.stringify(a)); ok(id + ': nothing of the city stands in its front', a.st === 'in' && a.solid.length && !a.solid.some(n => n)); ok(id + ': the wall one sees is open at every front', a.cut.every(Boolean));
}
