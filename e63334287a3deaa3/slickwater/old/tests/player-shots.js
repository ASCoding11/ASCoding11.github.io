/* Screenshots of the player figure: idle, walking, running and the tumble, from the game camera and from the side.
   node tests/player-shots.js [extra query, e.g. only=player,stream]   (BASE defaults to http://localhost:8815)
   Writes /tmp/player-agent/shot-*.png. A plain ground plane is added when stream.js is not loaded. */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 600 } });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('slickwater:preview', '1'); } catch (e) {} });
  await p.goto((process.env.BASE || 'http://localhost:8815') + '/e63334287a3deaa3/slickwater/?test&manual&' + (process.argv[2] || 'only=player'));
  await p.waitForFunction('window.__ready', null, { timeout: 30000 });
  await p.evaluate(() => {
    const SW = __sw.SW;
    if (!SW.stream) { const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), SW.R.mat('walk')); g.rotation.x = -Math.PI / 2; g.position.set(SW.city.start.x, 0, SW.city.start.z); g.receiveShadow = true; SW.R.scene.add(g); }
    __sw.start(); __sw.step(10);
  });
  const dir = '/tmp/player-agent/';
  const side = async (name, dist) => {
    await p.evaluate((d) => { const SW = __sw.SW, P = SW.player, c = SW.R.camera, rx = -Math.cos(P.yaw), rz = Math.sin(P.yaw);
      c.position.set(P.pos.x + rx * d, 1.0, P.pos.z + rz * d); c.lookAt(P.pos.x, 0.85, P.pos.z); SW.R.draw(); }, dist || 3.2);
    await p.screenshot({ path: dir + 'shot-' + name + '-side.png' });
  };
  const front = async (name) => {
    await p.evaluate(() => { const SW = __sw.SW, P = SW.player, c = SW.R.camera, fx = Math.sin(P.yaw + 0.5), fz = Math.cos(P.yaw + 0.5);
      c.position.set(P.pos.x + fx * 3, 1.3, P.pos.z + fz * 3); c.lookAt(P.pos.x, 0.95, P.pos.z); SW.R.draw(); });
    await p.screenshot({ path: dir + 'shot-' + name + '-front.png' });
  };
  // idle
  await p.evaluate(() => __sw.step(30)); await p.screenshot({ path: dir + 'shot-idle-game.png' }); await side('idle'); await front('idle');
  // walk
  await p.evaluate(() => { __sw.press('moveZ', 1); __sw.step(53); }); await p.screenshot({ path: dir + 'shot-walk-game.png' }); await side('walk');
  // run
  await p.evaluate(() => { __sw.press('sprint', 1); __sw.step(47); }); await p.screenshot({ path: dir + 'shot-run-game.png' }); await side('run');
  await p.evaluate(() => { __sw.step(9); }); await side('run2');
  // tumble
  await p.evaluate(() => { __sw.press('moveZ', 0); __sw.press('sprint', 0); __sw.step(30); __sw.SW.player.hurt(25, __sw.SW.player.pos.x + 1, __sw.SW.player.pos.z); __sw.step(18); });
  await side('air', 4);
  await p.evaluate(() => { __sw.step(30); }); await side('lie', 4); await p.screenshot({ path: dir + 'shot-lie-game.png' });
  // against a wall, turning the view (boxes drawn here when stream.js is not loaded)
  await p.evaluate(() => {
    const SW = __sw.SW, C = SW.city, ch = C.chunk(4, 3); const bx = ch.boxes[0]; window.__bx = bx;
    if (!SW.stream) C.chunks.forEach((c) => { if (Math.abs(c.i - 4) <= 1 && Math.abs(c.j - 3) <= 1) c.boxes.forEach((b) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.x1 - b.x0, b.h, b.z1 - b.z0), SW.R.mat('wallC')); m.position.set((b.x0 + b.x1) / 2, b.h / 2, (b.z0 + b.z1) / 2); m.castShadow = m.receiveShadow = true; SW.R.scene.add(m); }); });
    SW.game.respawn(); __sw.tp(bx.x0 - 0.36, (bx.z0 + bx.z1) / 2, -Math.PI / 2); SW.player.camYaw = Math.PI / 2; __sw.step(20);
  });
  for (const a of [0, 1, 2, 3]) {
    await p.evaluate((a) => { const SW = __sw.SW; SW.player.camYaw = Math.PI / 2 + a * 0.6; SW.player.camPitch = a === 3 ? -0.3 : 0.22; __sw.step(30); }, a);
    await p.screenshot({ path: dir + 'shot-wall-' + a + '.png' });
  }
  console.log(JSON.stringify(await p.evaluate(() => __sw.snapshot())), errs);
  await b.close();
})();
