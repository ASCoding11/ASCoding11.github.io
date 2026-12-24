// triangles and errors of the landmarks whose id begins with one of IDS
const r = await ev((ids) => { const L = RP.Landmarks; return L.list.filter((o) => ids.split(' ').some((i) => o.id && o.id.indexOf(i) === 0)).map((o) => { const w = L.weigh(o); return [o.id, Math.round(w.shell), Math.round(w.detail || 0), (w.solids || []).length, w.error || ''].join(' '); }); }, process.env.IDS || 'brooklynBridge williamsburgBridge manhattanBridge queensboroBridge');
r.forEach((l) => log(l));
const n = await ev(() => { const L = RP.Landmarks; return [L.tris, (RP.Lace && RP.Lace.list || []).length]; }); log('all shells ' + JSON.stringify(n));
