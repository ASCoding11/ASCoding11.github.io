// node tests/play.js tests/puff-check.js: run out of breath and the player bends over with a hand or both on the knees while standing still, and only then
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const p = RP.G.player; if (p.vehicle) RP.Vehicles.exit(p); const s = RP.Roads.snap(0, 0, 0, 400); RP.Game.go({ x: s.x, z: s.z, yaw: s.yaw }); });
// the game stands still until the street is there, longer with other browsers running: without this she never gets to sprint
for (let i = 0, t0 = await ev(() => RP.G.time); i < 60; i++) { await p.waitForTimeout(1000); await ev(() => __RP__.step(6)); if (await ev(() => RP.G.time) > t0 + .3) break; }
const st = () => ev(() => { const q = RP.G.player; return { ask: q.actor._idleAsk || '', puff: !!q.puffed, sta: +q.stamina.toFixed(2), w: +(q.actor._ovs.reduce((m, o) => Math.max(m, o.w || 0), 0)).toFixed(2), gun: q.id || '' }; });
const step = n => ev(n => { RP._noDraw = true; try { __RP__.step(n - 1); } finally { RP._noDraw = false; } __RP__.step(1); }, n), bent = s => /^breathe/.test(s.ask);
const sprint = async () => { await ev(() => { RP.G.player.stamina = .5; __RP__.move(0, 1); __RP__.press('sprint', true); }); await step(150); await ev(() => { __RP__.move(0, 0); __RP__.press('sprint', false); }); };
await step(60);
await p.evaluate(() => { const c = new THREE.Vector3(); RP.Cam.update = () => { const q = RP.G.player, P = q.pos, y = q.yaw + .8; RP.Through.off(); RP.R.camera.position.set(P.x + Math.sin(y) * 2.6, P.y + 1.2, P.z + Math.cos(y) * 2.6); RP.R.camera.lookAt(P.x, P.y + .85, P.z); }; document.body.classList.add('shot'); });
await sprint(); await step(150); let s = await st(); log('a pistol', JSON.stringify(s)); await shot('puff-pistol');
ok('bends over once out of breath, the pistol hanging', s.ask === 'breatheGun' && s.w > .95);
await ev(() => __RP__.move(0, 1)); await step(12); ok('a step ends it', !bent(await st()));
await ev(() => __RP__.move(0, 0)); await step(60); ok('and it comes back when they stop', bent(await st()));
await ev(() => { RP.G.player.stealth = true; }); await step(5); ok('not while sneaking', !bent(await st()));
await ev(() => { RP.G.player.stealth = false; }); await step(60); ok('after sneaking again', bent(await st()));
await ev(() => { RP.G.player.locked = true; }); await step(5); ok('not in a scene', !bent(await st()));
await ev(() => { RP.G.player.locked = false; }); await step(60 * 10); s = await st(); ok('until the breath is back', !bent(s) && !s.puff);
await ev(() => { RP.Player.equip(RP.G.player, 'fists', true); }); await sprint(); await step(150); s = await st(); log('fists', JSON.stringify(s)); await shot('puff-fists');
ok('with nothing in hand, both hands on the knees', s.ask === 'breathe' && s.w > .95);
