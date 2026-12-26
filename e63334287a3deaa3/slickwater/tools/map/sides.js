// The same place from eight sides, to choose a picture by eye:  K=chrysler:300:200:330:32,…  (key : height looked at : eye's height : how far off : lens)
//   OUT=/some/folder/ W=640 H=360 node tests/play.js tools/map/sides.js      A=key:side,… (side in eighths, 0 south, 2 east) takes only those, W=960 H=540
const want = process.env.K.split(',').map(q => q.split(':')), only = process.env.A ? process.env.A.split(',').map(q => q.split(':')) : null;
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await RP.Atlas.load(); RP.settings.hud = 'off'; window.EYE = null; RP.Clock.set(15.8); RP.Clock.rate = 0; if (RP.Weather && RP.Weather.set) RP.Weather.set('clear', true);
  RP.sys.add('shots', { order: 99, frame: () => { if (!EYE) return; const c = RP.R.camera; c.clearViewOffset(); c.fov = EYE.fov; c.updateProjectionMatrix(); c.position.set(EYE.x, EYE.y, EYE.z); c.lookAt(EYE.tx, EYE.ty, EYE.tz); c.updateMatrixWorld(true); RP.G.player.actor.root.visible = false; } }); });
await p.addStyleTag({ content: '#hud,#touch,#hint,#place{display:none!important}' });
for (const [key, ty, y, d, fov, dx, dz] of want) {
  await ev(async key => { EYE = null; const q = RP.Atlas.places.find(o => o.key === key), f = RP.Atlas.foot(q); await __RP__.go(f[0], f[1], 0); __RP__.sim(20); }, key);
  for (let i = 0; i < 8; i++) { if (only && !only.some(o => o[0] === key && +o[1] === i)) continue;
    await ev(a => { const q = RP.Atlas.places.find(o => o.key === a[0]), w = a[5] * Math.PI / 4, x = q.x + (+a[6] || 0), z = q.z + (+a[7] || 0); EYE = { x: x + Math.sin(w) * a[3], y: +a[2], z: z + Math.cos(w) * a[3], tx: x, ty: +a[1], tz: z, fov: +a[4] }; __RP__.sim(6); }, [key, ty, y, d, fov, i, dx, dz]);
    const file = only ? key : key + '_' + i, fs = process.getBuiltinModule('fs'); for (let n = 0; n < 5; n++) { await ev(() => new Promise(r => requestAnimationFrame(() => { __RP__.step(2); requestAnimationFrame(r); }))); await shot(file); if (fs.statSync(process.env.OUT + file + '.jpg').size > 14000) break; } }   // (now and then a frame comes out black)
  log(key);
}
