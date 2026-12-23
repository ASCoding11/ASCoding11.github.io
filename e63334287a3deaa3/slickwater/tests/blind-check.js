// The strips and lots along the streets that nobody has built on (js/city/yards.js, blind and boarded): node tests/play.js tests/blind-check.js. Boarded lots are there, none of ours shuts off
// a house's entrance or stands on a street of the graph, and one can walk in at the gate
await ev(async () => { await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); RP.Yards.fast = true; });
let all = 0, wide = 0, shut = [], road = [];
for (const p of [[1438, 3675], [2300, 2964], [1983, 4900], [-677, 1450]]) {
  const r = await ev(async p => {
    await RP.Game.go({ x: p[0], y: 0.2, z: p[1], yaw: 0 }); for (let k = 0; k < 400 && (k < 70 || RP.Yards.busy); k++) { __RP__.sim(0.2); await new Promise(r => setTimeout(r, 15)); }
    const L = RP.Yards.list('boarded', p[0], p[1], 500), shut = [], road = []; let wide = 0;
    L.forEach(f => {
      for (const n of RP.Roads.near(f.x, f.z, 20)) if (!n.e.deck && n.d < n.e.w / 2 - 0.3 && !f.roofed(0, 0)) road.push([f.x | 0, f.z | 0]);
      if (f.w > 9) { const gx = (f.seed < 0.5 ? 0.25 : 0.75) * f.w - f.w / 2, X = f.wx(gx - 0.3, f.d / 2 - 0.2), Z = f.wz(gx - 0.3, f.d / 2 - 0.2); let hit = 0; for (const b of RP.W.boxes) { if (!b || b.y1 < 0.6 || b.y0 > 1.7 || b.mat !== 'wood') continue; const u = X - b.x, v = Z - b.z, c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0); if (Math.abs(u * c - v * s) < b.hx + 0.3 && Math.abs(u * s + v * c) < b.hz + 0.3) hit++; } if (!hit) wide++; else shut.push([f.x | 0, f.z | 0]); }
    }); return { n: L.length, big: L.filter(f => f.w > 9).length, wide, shut, road };
  }, p);
  log(p.join(), JSON.stringify(r)); all += r.n; wide += r.wide; shut = shut.concat(r.shut); road = road.concat(r.road);
}
ok('boarded lots: ' + all, all > 8); ok('their gates stand open ' + shut.slice(0, 4).join(' | '), wide > 4 && !shut.length); ok('none on a street ' + road.slice(0, 4).join(' | '), !road.length);
