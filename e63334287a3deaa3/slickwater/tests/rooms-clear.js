/*
 * Is every room of the game still open to walk into? A house rebuilt by hand brings its own solid walls, and can fill a room that was there first.
 *   node tests/play.js tests/rooms-clear.js            ONLY=records,bank   some of them; PART=0/6 ... 5/6   a sixth at a time (all of them in one go take longer than the 1500 s a script gets)
 * Goes to each room's door, waits for the room, opens its doors and looks for walls of the city in it (higher than 12 m: the room's own are lower): how many of its spots (points) are blocked.
 */
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean), PART = (process.env.PART || '').split('/').map(Number);
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Rooms.now = true; });
const ids = (await ev(() => Object.keys(RP.Rooms.all))).filter((i, k) => PART[1] ? k % PART[1] === PART[0] : !ONLY.length || ONLY.includes(i)), bad = [], none = [];
for (const id of ids) {
  const at = await ev(id => { const r = RP.Rooms.all[id], q = r.def.lazy ? null : r.at(0, 0, -2.2); return q && [q.x, q.z]; }, id); if (!at) { none.push(id); continue; }
  await ev(async a => { await Promise.race([__RP__.go(a[0], a[1], 0), new Promise(r => setTimeout(r, 20000))]); }, at); let st = '';
  for (let i = 0; i < 25; i++) { st = await ev(id => { __RP__.sim(4); return RP.Rooms.all[id].st; }, id); if (st === 'in' || st === 'none' || st === 'broken') break; await new Promise(r => setTimeout(r, 400)); }
  if (st !== 'in') { none.push(id + ':' + st); continue; }
  const r = await ev(id => {
    const r = RP.Rooms.all[id], b = r.bbox, up = r.at(0, 0, 0).y || r.y || 0, out = { n: 0, hit: 0, box: '' }; r.partL.forEach(d => { if (d.kind === 'door' && !d.locked && d.open) d.open(1, RP.G.player.pos); }); __RP__.sim(40);
    for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) { const x = b.min.x + (b.max.x - b.min.x) * i / 6, z = Math.max(0.6, b.min.z) + (b.max.z - Math.max(0.6, b.min.z)) * j / 6; if (!RP.Rooms.inside(r, x, z, 0.3)) continue; const q = r.at(x, 0, z); out.n++; const w = RP.W.blocked(q.x, up + 1.2, q.z, 0.2, 0.8); if (w && w.y1 - w.y0 > 12) { out.hit++; out.box = [w.mat, w.x.toFixed(1), w.z.toFixed(1), (w.hx || 0).toFixed(1), (w.hz || 0).toFixed(1), w.y1 - w.y0].join(' '); } }
    return out;
  }, id);
  if (r.hit) { bad.push(id); log('BLOCKED ' + id + ' at ' + at.map(Math.round) + ': ' + r.hit + ' of ' + r.n + ' · ' + r.box); }
}
log('rooms looked at: ' + (ids.length - none.length) + ' of ' + ids.length + (none.length ? ' · not: ' + none.join(' ') : '')); ok('no room is filled with a wall', !bad.length);
