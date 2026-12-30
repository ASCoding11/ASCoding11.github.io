// The way out of closed back yards (js/city/wayout.js): node tests/play.js tests/wayout-check.js. Every yard that has no way to the street gets a door one can walk to,
// it leads to a sidewalk, places at the street get none, and the search is spread over the steps
await ev(async () => { await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); });
const Y = [[-104, 2940], [1525, 2892.5], [-733, 2029], [1359.5, 927], [2035, 3259]]; let i = 0;
for (const q of Y) {
  const r = await ev(async q => {
    const p = RP.G.player, X = q[0], Z = q[1]; await RP.Game.go({ x: X, y: 0.2, z: Z, yaw: 0 }); for (let k = 0; k < 250 && (k < 60 || RP.Yards.busy); k++) { __RP__.sim(0.2); await new Promise(r => setTimeout(r, 10)); }
    let w = 0; for (; w < 60 && !RP.WayOut.door; w++) __RP__.sim(6); const d = RP.WayOut.door; if (!d) return { none: 1, y: p.pos.y }; const o = { after: w * 6 / 60, far: Math.hypot(d.x - X, d.z - Z), deep: d.out.d };
    p.pos.set(d.x + Math.sin(d.yaw) * 2.6, 0.2, d.z + Math.cos(d.yaw) * 2.6); p.yaw = d.yaw + Math.PI; RP.Cam.reset(p); __RP__.sim(5); __RP__.move(0, 1); for (let k = 0; k < 40 && !(RP.Use.best && RP.Use.best.id === 'wayout'); k++) __RP__.sim(3); __RP__.move(0, 0); o.prompt = RP.Use.best && RP.Use.best.label; return o;
  }, q); log(q.join(), JSON.stringify(r)); if (i++ < 3) await shot('wayout' + i);
  ok(q + ': a door, in reach', !r.none && r.prompt === 'Through the house to the street');
  const e = await ev(async () => { __RP__.press('interact', true); __RP__.sim(3); __RP__.press('interact', false); await new Promise(r => setTimeout(r, 700)); __RP__.sim(30); const p = RP.G.player; return { kind: RP.City.kind(p.pos.x, p.pos.z), y: +p.pos.y.toFixed(2), hp: p.hp, free: RP.WayOut.look(p.pos.x, p.pos.z), at: [p.pos.x | 0, p.pos.z | 0] }; }); log(JSON.stringify(e)); ok('out on the sidewalk', e.kind === 1 && e.free === 'free' && Math.abs(e.y - 0.15) < 0.2);
}
const s = await ev(async () => { const o = []; for (const q of [[1492, 2935], [-945, 940], [474, -1430], [-641, 1951]]) { await RP.Game.go({ x: q[0], y: 0.2, z: q[1], yaw: 0 }); for (let k = 0; k < 120; k++) { __RP__.sim(3); await new Promise(r => setTimeout(r, 5)); } o.push(q + ' ' + !!RP.WayOut.door); } return o; }); log(s.join(' | ')); ok('none where the street is open', s.slice(0, 3).every(v => /false/.test(v)));
