// A room that is the ground floor of a famous building (def.landmark) opens that building's front, near and far (node tests/play.js tests/fronts-open.js; pictures front-*): else you look at a wall where the door is
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Events.off = true; RP.Clock.set(13); RP.Weather.set('clear', 0); window._w = []; const w = console.warn; console.warn = (...a) => { _w.push(a.join(' ')); w(...a); }; });
for (const id of await ev(() => RP.Rooms.list.filter(r => r.def.landmark).map(r => r.id))) {
  const r = await ev(async id => { const r = RP.Rooms.all[id], a = r.def.at || { x: r.x, z: r.z, yaw: 0 }; await __RP__.go(a.x + Math.sin(a.yaw) * 7, a.z + Math.cos(a.yaw) * 7, a.yaw + Math.PI); for (let i = 0; i < 150 && r.st !== 'in'; i++) { __RP__.step(2); await new Promise(f => setTimeout(f, 30)); }
    for (let i = 0; i < 20; i++) { __RP__.step(2); await new Promise(f => setTimeout(f, 20)); } const o = RP.Landmarks.by[r.def.landmark]; return { st: r.st, lm: r.def.landmark, want: (o.home ? 1 : 0) + (o.mesh ? 1 : 0), folds: (r.folds || []).map(f => f.L.length), shut: _w.splice(0).filter(s => /shut/.test(s)).length }; }, id);
  log(id, JSON.stringify(r)); await shot('front-' + id); ok(id + ': the front opens', r.st === 'in' && r.folds.length === r.want && !r.shut);
}
