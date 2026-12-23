// Do cars go straight on where a street's lanes shift, end or begin? Follows the traffic at five such places and counts cars that swing round
// faster than a car can, or step sideways: node tests/play.js tests/joints.js      OUT=folder/ for pictures from above and from the kerb
const HOUR = +(process.env.HOUR || 13); await ev(async h => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Clock.set(h); }, HOUR);
const P = [['West St', 1, 4760], ['Columbus Circle', -226, -1114], ['10 Av', -765, 2838], ['FDR Drive', 1939, -1059], ['South St', 1700, 5290]];
await ev(() => { RP.sys.add('testwatch', { order: 41.8, step() { if (window.__watch) window.__watch(); } }); RP.sys.add('testcam', { order: 41.9, frame() { const a = window.__at; if (a) { const c = RP.R.camera; c.position.set(a[0], a[1], a[2]); c.lookAt(a[3], a[4], a[5]); c.updateMatrixWorld(); } } }); });
for (const [name, x, z] of P) {
  const r = await ev(async ([x, z]) => {
    const near = RP.Roads.near(x, z, 60).filter(h => h.e.ok)[0], q = RP.Roads.at(near.e, near.s, near.e.wr + 2.2), px = q.x, pz = q.z; await __RP__.go(px, pz, 0); const py = RP.G.player.pos.y; const T = RP.Traffic, o = new Map(), R = { n: 0, spin: 0, side: 0, worst: 0 }; let i = 0;
    window.__watch = () => { i++; const p = RP.G.player.pos; p.x = px; p.y = py; p.z = pz; RP.G.player.hp = 100; for (const c of T.cars) { if (Math.hypot(c.x - x, c.z - z) > 90 || c.st) continue; const w = o.get(c); if (w && w.i === i - 1) { R.n++; const y = Math.abs(RP.M.wrap(c.v.yaw - w.y)) * 60, s = Math.abs((c.x - w.x) * c.fz - (c.z - w.z) * c.fx) * 60; R.worst = Math.max(R.worst, y); if (y > 1.9) R.spin++; if (s > 3) R.side++; } o.set(c, { i, x: c.x, z: c.z, y: c.v.yaw }); } };
    for (let k = 0; k < 40; k++) { __RP__.sim(30); await new Promise(r => setTimeout(r, 0)); } window.__watch = null; R.worst = +R.worst.toFixed(2); R.cars = T.cars.length; R.at = [px | 0, pz | 0, RP.G.focus.x | 0, RP.G.focus.z | 0]; return R;
  }, [x, z]);
  log(name, JSON.stringify(r)); ok(name + ': cars don\'t swing or step sideways', r.n > 200 && r.spin / r.n < 0.004 && r.side / r.n < 0.004);
  if (process.env.OUT) { await ev(([x, z]) => { window.__at = [x + 8, 46, z + 30, x, 0, z]; __RP__.step(4); }, [x, z]); await shot(name.replace(/ /g, '')); }
}
const e = await ev(() => RP.sys.errors); ok('no errors ' + JSON.stringify(e), !e.length);
