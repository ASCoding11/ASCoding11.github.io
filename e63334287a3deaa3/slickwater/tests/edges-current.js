// The current at the ends of the rivers (node tests/play.js tests/edges-current.js): a swimmer is brought back, and the rivers between the shores stay still
await ev(async () => { await __RP__.start('new'); if (RP.Run && RP.Run.cur) RP.Run.quit(); }); let r;
// the current: at the end of the Hudson, and none in the East River
r = await ev(() => { const E = RP.Edges, C = RP.City, bad = []; let far = 0, n = 0; for (let a = 0; a < 40; a++) { let z = -5000 + a * 290, x = -2400; while (x < 0 && E.outer(x, z)) x += 16; x -= 300; let i = 0; const d0 = E.outer(x, z); for (; i < 60 * 240; i += 6) { const f = E.pull(x, z); if (!f.v) break; x += f.x * f.v * 0.1; z += f.z * f.v * 0.1; } n++; if (E.pull(x, z).v > 2.8) bad.push([x | 0, z | 0, d0]); } const er = [[2700, 0], [2560, 1300], [2700, 2000], [3400, 3300], [2900, 4950]].map(p => E.pull(p[0], p[1]).v); return { n, bad, er }; });
log('current', JSON.stringify(r)); ok('the current lets go in the rivers', r.bad.length === 0); ok('no current across the East River', r.er.every(v => v === 0));
r = await ev(async () => { await __RP__.go(-1650, 700, 0); const p = RP.G.player; let x = -1700, z = 700; while (!RP.Edges.outer(x - 40, z)) x -= 10; p.pos.set(x, -3, z); RP.Player.startSwim(p); const x0 = p.pos.x, s0 = p.state; for (let i = 0; i < 20; i++) __RP__.sim(30); return { s0, s1: p.state, x0, x1: p.pos.x }; }); log('swimmer', JSON.stringify(r)); ok('a swimmer is carried back', r.s0 === 'swim' && r.x1 > r.x0 + 10);
// the eastern and the southern cut, on foot (the northern: edges-check.js)
await ev(() => { RP.Yards.fast = true; });
const settle = () => ev(async () => { for (let i = 0; i < 500 && (RP.Yards.busy || RP.Edges.busy || !RP.City.at(RP.G.player.pos.x, RP.G.player.pos.z)); i++) { __RP__.sim(1); await new Promise(r => setTimeout(r, 15)); } return RP.Edges.busy; });
const spots = [['E', 4820, -3140, 1, 0], ['S', 3681, 7130, 0, 1]];
for (const [n, x, z, dx, dz] of spots) {
  await ev(async a => { await __RP__.go(a[0], a[1], 0); }, [x, z]); r = await settle(); ok(n + ': built', r === 0);
  // on foot: every 2 m along 120 m of the cut, walked straight at it, and jumping gives nothing: W.move with a climber's step
  r = await ev(a => { const [x, z, dx, dz] = a, W = RP.W, out = []; let n = 0; for (let s = -60; s <= 60; s += 2) { const p = new THREE.Vector3(x + (dz ? s : 0), 0.2, z + (dx ? s : 0)); if (RP.City.kind(p.x, p.z) >= 254) continue; n++; for (let i = 0; i < 260; i++) W.move(p, dx * 0.25, dz * 0.25, 0.35, 1.8, 0.45); const v = Math.min(4864 - p.x, p.z + 5376, 7168 - p.z); if (v < 1.5) out.push([p.x | 0, p.z | 0]); } return { n, out }; }, [x, z, dx, dz]);
  log(n, 'walked', r.n, 'got out', JSON.stringify(r.out)); ok(n + ': nobody walks out', r.n > 15 && r.out.length === 0);
}
