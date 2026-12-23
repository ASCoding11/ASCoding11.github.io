// Nobody stands between the camera and you: a passer-by there turns see-through, one beside you or lying on the ground does not.   node tests/play.js tests/through-check.js   (SHOT=1: pictures)
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Clock.set(13); await __RP__.go(-40, 640, 0); __RP__.step(30); return 1; });
const heads = await ev(async () => { await RP.Chars.loadLate(); const bad = []; for (const n in RP.Chars.BODIES) { const t = RP.Chars.template(n); if (t) t.traverse(o => { if (o.isSkinnedMesh && (!o.skeleton.bones[RP.Through.HEAD] || o.skeleton.bones[RP.Through.HEAD].name !== 'Head')) bad.push(n + ' ' + o.name); }); } return bad; });
ok('the head has the same number in every body ' + heads.slice(0, 4).join(), !heads.length);
const r = await ev(async () => {
  const P = RP.G.player, out = {}, T = THREE, a = new RP.Chars.Actor('guest', { body: 'nym02' }); RP.R.scene.add(a.root); const cam = RP.R.camera.position, F = new T.Vector3(), H = new T.Vector3();
  const put = (k, side, name, lie) => {        // k: how far on the way from the camera to the player (0 to 1)
    const x = cam.x + (P.pos.x - cam.x) * k, z = cam.z + (P.pos.z - cam.z) * k, l = Math.hypot(P.pos.x - cam.x, P.pos.z - cam.z), nx = (P.pos.z - cam.z) / l, nz = -(P.pos.x - cam.x) / l;
    a.root.position.set(x + nx * side, P.pos.y, z + nz * side); a.root.rotation.set(lie ? -Math.PI / 2 : 0, 1, 0); a.update(1 / 60); a.root.updateMatrixWorld(true); a.update(1 / 60); H.setFromMatrixPosition(a.bones.Head.matrixWorld); out[name] = +RP.Through.seen(a.root.position, H).toFixed(2);
  };
  put(0.1, 0, 'before the camera'); put(0.5, 0, 'half way'); put(0.5, 1, 'half way, a metre aside'); put(1.4, 0, 'behind the player'); put(1, 0.6, 'beside the player'); put(0.5, 0, 'half way, lying', true);
  a.root.removeFromParent(); return out;
});
log(JSON.stringify(r));
ok('gone right before the camera', r['before the camera'] < 0.1); ok('thin between camera and player', r['half way'] < 0.5); ok('solid beside the way', r['half way, a metre aside'] > 0.95 && r['behind the player'] > 0.95 && r['beside the player'] > 0.95); ok('solid when lying on the ground', r['half way, lying'] > 0.95);
if (process.env.SHOT) {
  await ev(async () => { const P = RP.G.player, cam = RP.R.camera.position; RP.Cam.pitch = 0.05; __RP__.step(20); window.__a = [0.25, 0.6, 1.5].map((k, i) => { const a = new RP.Chars.Actor('guest', { body: ['nym02', 'nyf07', 'nym05'][i] }); RP.R.scene.add(a.root); a.root.position.set(cam.x + (P.pos.x - cam.x) * k + (i === 2 ? 0.8 : 0), P.pos.y, cam.z + (P.pos.z - cam.z) * k); a.root.rotation.y = i * 2; for (let n = 0; n < 30; n++) a.update(1 / 60); return a; }); for (let i = 0; i < 12; i++) { __RP__.step(1); await new Promise(f => setTimeout(f, 250)); } return 1; }); await shot('people');
  await ev(async () => { RP.Through.view = RP.Through.off; for (let i = 0; i < 6; i++) { __RP__.step(1); await new Promise(f => setTimeout(f, 250)); } return 1; }); await shot('people_without');
}
