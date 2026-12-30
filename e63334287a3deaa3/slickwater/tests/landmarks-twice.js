// Does any hand-made building stand inside another? Compares the roofs (2 m squares, 5 m up or more), and finds pieces flung far from their building (node tests/play.js tests/landmarks-twice.js)
const r = await ev(async () => {
  await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const L = RP.Landmarks, all = {}, two = {}, size = {}, stray = [], skip = /^governorsIsland$|bridge|viaduct|highline|^rails|^tram$/i, meant = ['stNicholas libertyPark', 'portAuthority passage41', 'fdrDeck3 mpSn45', 'fdrDeck2 mpSn45', 'fdrDeck2 mpSn25b'];   // (two houses of Sutton Place South stand on the FDR Drive's deck; an island is 1,400 m long; the church stands on the park's deck, 41st Street runs under the bus terminal; cps200 is only the balconies of a house in midwest-towers.js, whose number changes)
  L.list.forEach(o => {
    if (skip.test(o.id)) return; const k = new L.Kit(o, 0); try { k.at(); o.shell(k); } catch (e) { return; } const P = k.P, X = k.X, set = new Set(), far = new Set();
    for (let i = 0; i < X.length; i += 3) {
      const a = X[i] * 3, b = X[i + 1] * 3, c = X[i + 2] * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2], y = Math.min(P[a + 1], P[b + 1], P[c + 1]); if (Math.abs(ax - o.x) + Math.abs(az - o.z) > 500) far.add(Math.round(ax) + ',' + Math.round(az));
      const D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(D) < 0.5 || y < 5) continue;   // walls have no area from above
      for (let x = Math.ceil(Math.min(ax, bx, cx) / 2) * 2; x <= Math.max(ax, bx, cx); x += 2) for (let z = Math.ceil(Math.min(az, bz, cz) / 2) * 2; z <= Math.max(az, bz, cz); z += 2) { const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / D, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / D; if (u >= 0 && v >= 0 && u + v <= 1) set.add(x + ',' + z); }
    }
    size[o.id] = set.size; if (far.size) stray.push(o.id + ' (' + o.file + '): ' + [...far].slice(0, 2).join(' '));
    set.forEach(q => { (all[q] = all[q] || []).forEach(p => { const n = p + ' ' + o.id; two[n] = (two[n] || 0) + 1; (two['@' + n] = two['@' + n] || q); }); all[q].push(o.id); });
  });
  return { stray, two: Object.keys(two).filter(n => n[0] !== '@').map(n => { const [a, b] = n.split(' '); return { a, b, fa: L.by[a].file, fb: L.by[b].file, m2: two[n] * 4, part: two[n] / Math.min(size[a], size[b]), at: two['@' + n] }; }).filter(q => meant.indexOf(q.a + ' ' + q.b) < 0).filter(q => !(q.a === 'cps200' && q.fb === 'midwest10')).filter(q => RP.Landmarks.by[q.b].half !== (RP.Landmarks.by[q.a].half || q.a)).filter(q => q.m2 > 90 && (q.part > 0.25 || q.m2 > 300)).sort((a, b) => b.m2 - a.m2) };
});
r.two.forEach(q => log(`${q.a} (${q.fa}) and ${q.b} (${q.fb}): ${q.m2} m2, ${Math.round(q.part * 100)}% of the smaller, at ${q.at}`));
r.stray.forEach(q => log('far from home: ' + q));
ok('no building stands inside another', !r.two.length); ok('nothing lies far from its building', !r.stray.length);
