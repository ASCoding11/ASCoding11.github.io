// The steps of the Library on Fifth and of St Patrick's carry you up to the doors and stop you there (node tests/play.js tests/landmarks-steps.js)
const r = await ev(async () => {
  await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const W = RP.W, out = [];
  for (const [id, x, z, dx] of [['library', 556, 320.9, -0.1], ['stPatricks', 596, -444.7, 0.1]]) {
    const o = RP.Landmarks.by[id]; await RP.Game.go({ x, y: 0, z, yaw: 0 }); for (let i = 0; i < 300 && (!o.near_in || i < 16); i++) { __RP__.sim(2); await new Promise(f => setTimeout(f, 15)); }
    const q = { x, y: W.ground(x, z, 2).y, z }, y = [q.y]; for (let i = 0; i < 180; i++) { W.move(q, dx, 0, 0.35, 1.8); q.y = W.ground(q.x, q.z, q.y).y; y.push(q.y); }
    out.push({ id, there: !!o.near_in, x: +q.x.toFixed(1), y: +q.y.toFixed(2), jump: +Math.max(...y.map((v, i) => i ? Math.abs(v - y[i - 1]) : 0)).toFixed(2) });
  } return out;
});
log(JSON.stringify(r));
r.forEach((o, i) => { ok(o.id + ': up the steps', o.there && o.y > [1.6, 1.1][i] && o.y < [2, 1.4][i] && o.jump < 0.45); ok(o.id + ': the doors stop you', i ? o.x < 607 : o.x > 541); });
