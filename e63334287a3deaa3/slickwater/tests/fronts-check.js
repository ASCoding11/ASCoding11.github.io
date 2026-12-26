// What lies between the houses and the sidewalk is paved (js/city/yards.js, fronts): node tests/play.js tests/fronts-check.js
await ev(async () => { await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); });
let bare = 0, paved = 0, used = 0;
for (const q of [[1492, 2935], [90, 2950], [-945, 900], [900, 1000], [1400, 5200], [1900, 1500], [600, -300], [2300, 3000], [700, 4000], [-500, 1900]]) {
  const r = await ev(async q => { await RP.Game.go({ x: q[0], y: 0.2, z: q[1], yaw: 0 }); for (let k = 0; k < 400 && (k < 60 || RP.Yards.busy); k++) { __RP__.sim(1); await new Promise(r => setTimeout(r, 10)); }
    const o = { bare: 0, paved: 0, used: 0, n: 0, ms: 0, on: 0, wrong: 0 }; Object.values(RP.Yards.tiles).filter(t => t.laid && Math.hypot(t.t.x0 + 128 - q[0], t.t.z0 + 128 - q[1]) < 420).forEach(t => { o.bare += t.bare; o.paved += t.paved; o.used += t.used; o.n += t.strips.length; o.ms = Math.max(o.ms, t.bms); t.strips.forEach(s => { o.on++; const k = RP.City.kind(s[0], s[1]); if (k === 0 || k === 7 || k === 255) o.wrong++; }); }); return o; }, q);
  bare += r.bare; paved += r.paved; used += r.used; log(q + ' ' + JSON.stringify(r, (k, v) => typeof v === 'number' ? +v.toFixed(1) : v)); ok(q + ': none on a road, a car park or water', r.on > 0 && r.wrong <= r.on * 0.01);
}
log(`fronts with a lot before them ${bare | 0} m, paved ${paved | 0}, with a use of their own ${used | 0}`); ok('nearly every front is paved up to', paved + used > bare * 0.99 && paved > bare * 0.6);
