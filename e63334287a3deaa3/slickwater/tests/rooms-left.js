// node tests/play.js tests/rooms-left.js: a room you have left holds nothing of its walls, pictures and grids any more. There are 198 of them: two megabytes each would fill a phone.
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); __RP__.sim(20); });
// what every room that isn't there holds in packed lists (MB) and in objects, by the name it hangs on; whatever the game itself keeps (its scene, its shared materials) isn't counted
const held = () => ev(() => {
  const out = {}; let mb = 0;
  for (const r of RP.Rooms.list) { if (r.st === 'in') continue; for (const k in r) {
    if (k === 'def') continue; const seen = new Set(), st = [r[k]]; let n = 0, c = 0;
    while (st.length && c < 60000) { const o = st.pop(); if (!o || typeof o !== 'object' || seen.has(o) || o === r || o === RP || o.isScene || o.isMaterial && !(r.mats || []).includes(o) || o instanceof Node) continue; seen.add(o); c++; if (ArrayBuffer.isView(o) || o instanceof ArrayBuffer) { n += o.byteLength; continue; } for (const q in o) if (q !== 'parent') { try { st.push(o[q]); } catch (e) {} } }
    n /= 1048576; mb += n; if (n > 0.02 || c > 3000) { const e = out[k] = out[k] || { mb: 0, objects: 0, rooms: 0 }; e.mb = +(e.mb + n).toFixed(2); e.objects += c; e.rooms++; }
  } }
  return { mb: +mb.toFixed(2), out };
});
const a = await held(); log('at first', JSON.stringify(a)); let been = 0;
for (const id of ['library', 'diner', 'stacks', 'daisys', 'bank', 'tower', 'auction', 'monarch']) {
  const r = await ev(async id => { const r = RP.Rooms.all[id]; if (!r) return null; await __RP__.go(r.x + 14, r.z + 14, 0); for (let i = 0; i < 80 && r.st !== 'in'; i++) { __RP__.sim(10); await new Promise(f => setTimeout(f, 100)); } __RP__.step(2); return r.st; }, id); if (r === 'in') been++; else log(id, r);
}
const st = await ev(async () => { await __RP__.go(1801, -1183, 0); for (let i = 0; i < 40; i++) { __RP__.sim(20); await new Promise(f => setTimeout(f, 50)); } return RP.Rooms.list.filter(r => r.st !== 'far').length; });
const b = await held(); log('been in ' + been + ', ' + st + ' not left yet:', JSON.stringify(b)); ok('they came', been > 5); ok('what was left is let go: ' + (b.mb - a.mb).toFixed(2) + ' MB', b.mb - a.mb < 0.2 * been);
// and it comes back whole
const back = await ev(async () => { const r = RP.Rooms.all.diner; await __RP__.go(r.x + 14, r.z + 14, 0); for (let i = 0; i < 80 && r.st !== 'in'; i++) { __RP__.sim(10); await new Promise(f => setTimeout(f, 100)); } __RP__.step(3); return { st: r.st, meshes: r.meshes && r.meshes.length, boxes: r.boxes.length, light: !!r.envT }; });
log(JSON.stringify(back)); ok('and comes back whole', back.st === 'in' && back.meshes > 5 && back.boxes > 5 && back.light);
