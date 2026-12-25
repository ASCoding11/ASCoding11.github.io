// Under the raised roads (node tests/play.js tests/under-check.js; Q=low W=480 H=270): the bays between the legs are furnished, nothing of it stands in a lane or through the deck, and planning them is cheap. (By the Seaport half of them stay open: the promenade and the path for bikes)
await ev(async () => { await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); RP.Yards.fast = true; });
for (const p of [[1440, 5900], [1700, 5330], [2450, 4688], [-1385, -1570]]) {
  const r = await ev(async p => {
    await RP.Game.go({ x: p[0], y: 0.2, z: p[1], yaw: 0 }); for (let k = 0; k < 16; k++) { __RP__.sim(4); await new Promise(r => setTimeout(r, 30)); }
    let bays = 0, used = 0, lamps = 0, ms = 0, worst = 0; const lane = [], high = [], seen = {};
    for (const k in RP.City.tiles) { const t = RP.City.tiles[k], B = RP.Under.bays(t), o = RP.Yards.tiles[k]; if (!B.length) continue; lamps += (t.under || []).length / 4; if (o) worst = Math.max(worst, o.ms); B.forEach(b => { bays++; const f = RP.Yards.at(b.x, b.z); if (f) used++; });
      if (!o || !o.L.B) continue; o.L.B.forEach(b => { const f = RP.Yards.at(b.x, b.z); if (!f || !f.under) return; seen[f.under] = (seen[f.under] || 0) + 1; const d = RP.Roads.deck(b.x, b.z, 40); if (d != null && d > 2 && b.y1 > d - 1.4) high.push([b.x | 0, b.z | 0, +b.y1.toFixed(1), +d.toFixed(1)]); RP.Roads.near(b.x, b.z, 20).forEach(n => { if (!n.e.deck && n.d < n.e.w / 2 - 0.2) lane.push([b.x | 0, b.z | 0]); }); }); }
    return { bays, used, lamps, worst: +worst.toFixed(1), seen, high, lane };
  }, p);
  log(p.join(), JSON.stringify(r)); ok(p.join() + ': furnished', r.bays > 20 && r.used > r.bays * (p[0] === 1440 ? 0.48 : 0.6) && r.lamps > 10); ok(p.join() + ': clear of the deck and of every lane', r.high.length === 0 && r.lane.length === 0);
}
