// every hand-made building of the Villages that stands in for an ordinary one must stop you: from each building's middle a wall in all 16 directions
//   node tests/play.js tests/villages-solid.js
const r = await ev(async () => {
  await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const L = RP.Landmarks, V = RP.Villages, bad = []; let n = 0, boxes = 0, most = 0;
  const hit = (b, x, z, dx, dz) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), px = (x - b.x) * c - (z - b.z) * s, pz = (x - b.x) * s + (z - b.z) * c, ux = dx * c - dz * s, uz = dx * s + dz * c; let t0 = 0, t1 = 250; for (const [p, u, h] of [[px, ux, b.hx], [pz, uz, b.hz]]) { if (Math.abs(u) < 1e-9) { if (Math.abs(p) > h) return false; continue; } const a = (-h - p) / u, d = (h - p) / u; t0 = Math.max(t0, Math.min(a, d)); t1 = Math.min(t1, Math.max(a, d)); } return t0 <= t1; };
  L.list.slice(V.first).filter(o => o.cut && o.cut.length && V.mine(o)).forEach(o => {
    const w = L.weigh(o), B = (o.hit || []).filter(b => b.y0 < 0.6 && b.y1 > 2); boxes += B.length; most = Math.max(most, B.length); if (o.id === 'theRow3' || o.id === 'rowWest7') B.push(...(L.by.squareBacks.hit || (L.weigh(L.by.squareBacks), L.by.squareBacks.hit)));   // (their back wings are one of their own)
    if (w.error) bad.push(o.id + ' ' + w.error);
    // (the middle of a bent building can lie outside it: any point within 3 m that is shut in on all 16 sides will do)
    const shut = (x, z) => { for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; if (!B.some(b => hit(b, x, z, Math.cos(a), Math.sin(a)))) return false; } return true; };
    if (o.id === 'standard') { n += o.cut.length; return; }   // (stands on legs over the High Line: you walk under it)
    const g = /^(rows|lofts|vblock)(\d+)$/.exec(o.id), mid = P => { let a = 0, x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length, q = P[i] * P[j + 1] - P[j] * P[i + 1]; a += q; x += (P[i] + P[j]) * q; z += (P[i + 1] + P[j + 1]) * q; } return [x / 3 / a, z / 3 / a]; };
    (g ? ({ rows: V.ROWS, lofts: V.CHLOFTS, vblock: V.BLOCKS }[g[1]])[g[2]].map(r => mid(r[3])) : o.cut).forEach(c => { n++; if (Math.hypot(c[0] - 1001.2, c[1] - 4199.5) < 1) c = [978, 4195];   // (the tiles name a point 20 m off this one, on Grand Street)
      if (shut(c[0], c[1])) return; for (let d = 0.75; d <= 3; d += 0.75) for (let i = 0; i < 8; i++) if (shut(c[0] + d * Math.cos(i * Math.PI / 4), c[1] + d * Math.sin(i * Math.PI / 4))) return; bad.push(o.id + ' ' + c.slice(0, 2).map(v => v.toFixed(1)) + ' is open: ' + B.map(b => [b.x, b.z, b.hx, b.hz].map(v => v.toFixed(1)).join('/')).slice(0, 6).join(' ')); });
  }); return { n, boxes, most, bad };
});
log(r.n, 'buildings,', r.boxes, 'boxes, at most', r.most, 'for one landmark'); log(r.bad.slice(0, 40).join('\n')); ok('every one of them is solid', r.n > 2000 && !r.bad.length);
