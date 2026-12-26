// The raised garden of Washington Square Village: up the steps from either side, over the lawn and the court, not through the fountain's rim or the wall (node tests/play.js tests/villages-garden.js)
const r = await ev(async () => {
  await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const W = RP.W, o = RP.Landmarks.by.squareGarden; await RP.Game.go({ x: 700, y: 0, z: 3371, yaw: 0 }); for (let i = 0; i < 300 && i < 150; i++) { __RP__.sim(2); await new Promise(f => setTimeout(f, 15)); }
  const walk = (x, z, dx, dz, n, y0) => { const q = { x, y: W.ground(x, z, y0 || 1).y, z }, y = [q.y]; for (let i = 0; i < n; i++) { W.move(q, dx, dz, 0.35, 1.8); q.y = W.ground(q.x, q.z, q.y).y; y.push(+q.y.toFixed(2)); } return { x: +q.x.toFixed(1), z: +q.z.toFixed(1), y: y[y.length - 1], jump: +Math.max(...y.map((v, i) => i ? Math.abs(v - y[i - 1]) : 0)).toFixed(2) }; };
  const m = ['bush', 'bedPink', 'bedWhite', 'bedYellow', 'ivybed', 'pkhydrangea', 'pkhosta', 'pklow', 'fern'].filter(n => RP.Pool.id[n] == null);
  return { west: walk(706, 3370.6, 0.1, 0.007, 290), east: walk(778, 3373.9, -0.1, 0, 290), lawn: walk(716, 3390, 0, 0.1, 200, 3), rim: walk(731, 3393, 0.1, 0, 60, 3), wall: walk(700, 3390, 0.1, 0, 120), noModel: m };
});
log(JSON.stringify(r));
ok('up from the west', r.west.y > 2 && r.west.x > 730 && r.west.jump < 0.45); ok('up from the east', r.east.y > 2 && r.east.x < 752 && r.east.jump < 0.45); ok('over the lawn', r.lawn.y > 2.1 && r.lawn.z > 3405);
ok('the rim stops you or is a step', r.rim.jump < 0.6); ok('the wall stops you', r.wall.x < 708 && r.wall.y < 1); ok('every plant is there', !r.noModel.length);
