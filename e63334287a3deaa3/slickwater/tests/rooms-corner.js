// The everyday shops all over the island (js/rooms/corner.js): each comes in, its front is cut out of the wall, nothing stands in it, and you can walk from the street to the counter and the back room and out.   node tests/play.js tests/rooms-corner.js   (three of each kind; PART=0/2 and PART=1/2 before it: all of them in two halves, half a minute each)
const PART = (typeof process !== 'undefined' && process.env.PART || '').split('/').map(Number);
const ONLY = (typeof process !== 'undefined' && process.env.ONLY || '').split(',').filter(Boolean);   // ONLY=slice3,cafe2: just those
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const p = RP.G.player; if (p.vehicle) RP.Vehicles.exit(p); RP.Rooms.now = true; RP.Clock.set(13); __RP__.sim(20); });
const ids = (await ev(() => RP.Rooms.list.filter(r => r.def.corner).map(r => r.id))).filter((id, i) => PART[1] ? i % PART[1] === PART[0] : ONLY.length ? ONLY.includes(id) : /^[a-z]+[037]$/.test(id)); let bad = 0, gave = 0; log(ids.length + ' shops');
for (const id of ids) {
  const a = await ev(async id => {
    const W = RP.W, r = RP.Rooms.all[id], q = r.at(0, 0, -6.5), yaw = r.yaw; await RP.Game.go({ x: q.x, y: 0.15, z: q.z, yaw }); for (let i = 0; i < 600 && r.st !== 'none' && (r.st !== 'in' || i < 25); i++) { __RP__.step(i % 6 ? 0.03 : 1); await new Promise(f => setTimeout(f, 15)); } __RP__.sim(10);
    if (r.st === 'none') return { st: r.st, p: {}, by: Object.values(RP.Landmarks.by).some(o => Math.hypot(o.x - r.x, o.z - r.z) < 30) }; const h = r.fronts[0], c = r.at(h.x, 0, h.z), l = [], y = r.yaw + h.yaw; W.near(c.x, c.z, 4, l); const solid = l.slice(0, W.nearN).filter(b => b.kind === 'building' && !b.off && b.y0 < 1 && b.y1 > 1).filter(b => { const dx = c.x - b.x, dz = c.z - b.z, u = dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw), v = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw); return Math.abs(u) < b.hx - 0.05 && Math.abs(v) < b.hz + 0.35; }).length;
    const o = r.points.outside, p = {}; ['counter', 'backroom', 'box', 'till'].forEach(n => { const q = r.points[n], w = W.path(o.x, o.z, q.x, q.z, 6000, o.y, q.y), b = W.path(q.x, q.z, o.x, o.z, 6000, q.y, o.y); p[n] = w && b ? w.length : 0; });
    const pl = RP.G.player; pl.pos.set(q.x, 0.15, q.z); pl.yaw = yaw; if (RP.Cam.reset) RP.Cam.reset(pl); RP.Cam.yaw = yaw; __RP__.step(1); return { st: r.st, cut: r.walls.filter(w => w.cut).length, solid, p };
  }, id);
  if (a.st === 'none' && a.by) { gave++; log(id + ' gave way: a hand-made house stands there now (a new place: node tools/rooms/sites.js)'); await shot('co_' + id); continue; }   // (it has a front of its own; nothing is missing in the street)
  const good = a.st === 'in' && a.cut && !a.solid && Object.values(a.p).every(n => n); if (!good) { bad++; log('BAD ' + id + ' ' + JSON.stringify(a)); } await shot('co_' + id);
}
ok('all of them can be walked into', bad === 0); ok('hardly one gave way', gave <= Math.ceil(ids.length * 0.05), gave);
log(JSON.stringify(await ev(() => { const i = RP.R.renderer.info.render; return [i.calls, i.triangles]; })));
