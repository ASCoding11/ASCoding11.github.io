// Does every room's street front really open in the real game? A landmark may have taken its building.   node tests/play.js tests/rooms-fronts.js
// tests/room.html has no landmarks, so rooms-check.js can't tell. Prints the landmarks' cuts with CUTS=1.
await ev(async () => { await __RP__.start('new'); RP.Rooms.now = true; });
if (process.env.CUTS) log('CUTS' + JSON.stringify(await ev(() => RP.City.cuts)));
for (const id of process.env.ONLY ? process.env.ONLY.split(/[ ,]/) : await ev(() => RP.Rooms.list.filter(r => !r.noWall).map(r => r.id))) {   // ONLY="bank loan"
  const q = await ev(async id => { const r = RP.Rooms.all[id]; await __RP__.go(r.at(0, 0, -3).x, r.at(0, 0, -3).z, r.yaw, { fresh: true }); for (let i = 0; i < 300 && r.st !== 'none' && !(r.st === 'in' && r.found === r.fronts.length); i++) { __RP__.step(1); if (i % 12 === 0) __RP__.sim(1); await new Promise(k => setTimeout(k, 40)); }
    if (r.st === 'none') return null; if (!r.fronts) return ['never built: ' + r.st, 0, 1, [0], [], 0, []];
    const g = r.fronts.map(h => { const a = r.at(h.x, 0, h.z), f = r.yaw + (h.yaw || 0), s = Math.sin(f), c = Math.cos(f); let n = 0; for (let u = -h.w / 2 + .3; u < h.w / 2; u += .25) { const x = a.x + c * u, z = a.z - s * u; if (RP.W.near(x, z, .1, []).slice(0, RP.W.nearN).some(b => { if (b.room || b.live || b.y0 > 1.5 || b.y1 < 3) return false; const C = Math.cos(b.yaw || 0), S = Math.sin(b.yaw || 0), dx = x - b.x, dz = z - b.z; return Math.abs(dx * C - dz * S) < b.hx && Math.abs(dx * S + dz * C) < b.hz; })) n++; } return n; }); 
    // nothing of the city's may stand on the room's own floor (air shafts, the backs of its neighbours)
    const lo = r.bbox.min, hi = r.bbox.max, bad = []; for (let x = lo.x + .5; x < hi.x - .4; x += .5) for (let z = 1; z < hi.z - .4; z += .5) { if (!RP.Rooms.inside(r, x, z, .4)) continue; const a = r.at(x, 0, z); if (RP.W.near(a.x, a.z, .1, []).slice(0, RP.W.nearN).some(b => { if (b.room || b.live || b.y0 > hi.y || b.y1 < .5) return false; const C = Math.cos(b.yaw || 0), S = Math.sin(b.yaw || 0), dx = a.x - b.x, dz = a.z - b.z; return Math.abs(dx * C - dz * S) < b.hx && Math.abs(dx * S + dz * C) < b.hz; })) bad.push(x.toFixed(1) + ' ' + z.toFixed(1)); }
    return [r.st, r.found, r.fronts.length, g, r.walls.filter(w => w.inner).map(w => w.h.w.toFixed(1) + (w.cut ? '' : ' no box')), bad.length, bad.slice(0, 4)]; }, id);
  if (!q) { log(id + ': a hand-made house stands there now, so no such shop (js/rooms.js)'); continue; }
  ok(id + ' ' + JSON.stringify(q), q[0] === 'in' && q[1] === q[2] && q[3].every(n => n < 2) && !q[5]); await shot(id);
}
