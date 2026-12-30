// Rockefeller Plaza: the way down to the rink and round it can be walked, nobody swims there or climbs out over the edge (node tests/play.js tests/landmarks-plaza.js)
const r = await ev(async () => {
  await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const W = RP.W; await RP.Game.go({ x: 504, y: 0, z: -364.7, yaw: 0 }); for (let i = 0; i < 200 && (RP.Parks.busy || !RP.Parks.by.rockPlaza.live || i < 16); i++) { __RP__.sim(2); await new Promise(f => setTimeout(f, 15)); }
  const walk = (x, z, dx, dz, n) => { const q = { x, y: W.ground(x, z, 3).y, z }, y = []; for (let i = 0; i < n; i++) { W.move(q, dx, dz, 0.35, 1.8); q.y = W.ground(q.x, q.z, q.y).y; y.push(+q.y.toFixed(2)); } return { x: +q.x.toFixed(1), z: +q.z.toFixed(1), y: y[y.length - 1], jump: Math.max(...y.map((v, i) => i ? Math.abs(v - y[i - 1]) : 0)), wet: W.ground(q.x, q.z, q.y).water }; };
  return { down: walk(504, -364.7, -0.1, 0, 200), ice: walk(495, -363.6, -0.1, 0, 60), out: walk(495, -363, 0.1, 0, 90), edge: walk(495, -350, 0.1, 0, 90), top: walk(505, -350, -0.1, 0, 90), sea: W.water };
});
log(JSON.stringify(r));
ok('the steps lead down', r.down.y < -1.5 && r.down.jump < 0.45); ok('dry feet', !r.down.wet && !r.ice.wet); ok('and up again', r.out.y > 0.1); ok('no climbing over the edge', r.edge.x < 501 && r.edge.y < -1.5 && r.top.x > 501.5);
