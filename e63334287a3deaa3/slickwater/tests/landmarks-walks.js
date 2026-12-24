// The places with floors and walls of their own hold you: Roosevelt Island's tip, Lincoln Center (node tests/play.js tests/landmarks-walks.js)
const r = await ev(async () => {
  await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const W = RP.W, out = [];
  // [what, x, z, step x, step z, how many, then what must be true]
  for (const [id, x, z, dx, dz, n] of [['up the memorial stair', 2246, -399.5, 0, 0.1, 190], ['down the memorial lawn', 2235, -378, 0, 0.1, 1140], ['the ruin', 2255, -415, 0, -0.1, 260], ['the mound', 2256, -550, 0, -0.1, 280], ['the memorial room', 2226, -204, 0.1, -0.01, 200], ['the plaza stair', -560, -1488, -0.1, 0, 300], ['the bandshell stage', -770, -1413, -0.1, 0, 400], ['up the roof lawn', -713.7, -1595.5, 0, 0.1, 190], ['the pool', -665, -1562, -0.1, 0, 200]]) {
    await RP.Game.go({ x, y: 0, z, yaw: 0 }); for (let i = 0; i < 30; i++) { __RP__.sim(1); await new Promise(f => setTimeout(f, 60)); }
    const q = { x, y: W.ground(x, z, 5).y, z }, y = [q.y]; for (let i = 0; i < n; i++) { W.move(q, dx, dz, 0.35, 1.8); q.y = W.ground(q.x, q.z, q.y).y; y.push(q.y); }
    out.push({ id, x: +q.x.toFixed(1), z: +q.z.toFixed(1), y0: +y[0].toFixed(2), y: +q.y.toFixed(2), jump: +Math.max(...y.map((v, i) => i ? Math.abs(v - y[i - 1]) : 0)).toFixed(2) });
  } return out;
});
r.forEach(o => log(JSON.stringify(o)));
const by = {}; r.forEach(o => by[o.id] = o);
ok('the memorial: up the stair', by['up the memorial stair'].y > 3 && by['up the memorial stair'].jump < 0.5); ok('the memorial: down the lawn', by['down the memorial lawn'].y0 > 3 && by['down the memorial lawn'].y < 1.2 && by['down the memorial lawn'].jump < 0.5); ok('the memorial: walls round the room', by['the memorial room'].x < 2237);
ok('the ruin stops you', by['the ruin'].z > -431); ok('the mound carries you', by['the mound'].y > 4 && by['the mound'].jump < 0.5);
ok('Lincoln Center: up to the plaza', by['the plaza stair'].y > 0.8 && by['the plaza stair'].y < 1.1 && by['the plaza stair'].jump < 0.4); ok('Lincoln Center: the stage stops you or carries you', by['the bandshell stage'].x > -803); ok('Lincoln Center: onto the lawn on the roof', by['up the roof lawn'].y > 1.7);
