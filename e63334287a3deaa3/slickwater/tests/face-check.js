// Faces of people who are hit, frightened or angry: the pain is there at once and goes, the fear stays a while, and a body
// that goes to somebody else starts calm (js/faces.js, js/motion.js). OUT=dir node tests/play.js tests/face-check.js
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Events.off = true; RP.Clock.day = 3; RP.Clock.set(13); const s = RP.Roads.snap(0, 0); await __RP__.go(s.x, s.z, s.yaw); __RP__.sim(120); });
await ev(async () => {
  await RP.Chars.fetch('nym10'); const a = RP.Chars.spawn('guest', { body: 'nym10', tint: 'none', plain: true }), P = RP.G.player; RP.R.scene.add(a.root); a.root.position.copy(P.pos); a.root.position.x += Math.sin(P.yaw) * 3; a.root.position.z += Math.cos(P.yaw) * 3; a.root.rotation.y = P.yaw + Math.PI;
  const V = new THREE.Vector3(), W = window.__face = { a, run(n) { for (let i = 0; i < n; i++) a.update(1 / 60); return W.now(); }, now() { const f = RP.Faces.of(a), o = {}; if (!f) return null; for (const k of ['blink', 'squint', 'browDown', 'browSad', 'wide', 'browUp']) o[k] = +(f.m.morphTargetInfluences[f.ix[k]] || 0).toFixed(2); return o; } };
  document.body.classList.add('shot'); RP.Cam.update = () => { RP.Through.off(); const C = RP.R.camera, y = a.root.rotation.y; a.bones.Head.getWorldPosition(V); C.position.set(V.x + Math.sin(y + 0.35) * 0.85, V.y + 0.08, V.z + Math.cos(y + 0.35) * 0.85); C.lookAt(V.x, V.y + 0.05, V.z); C.fov = 38; C.near = 0.05; C.updateProjectionMatrix(); C.updateMatrixWorld(true); };
});
const run = n => ev(n => __face.run(n), n), calm = o => o.browDown < 0.2 && o.browSad < 0.25 && o.wide < 0.2 && o.squint < 0.35, seen = async n => { await ev(() => __RP__.step(1)); await shot(n); };
const c = await run(60); log('calm ' + JSON.stringify(c)); ok('a face to move', !!c && calm(c), c); await seen('calm');
await ev(() => { const a = __face.a, y = a.root.rotation.y; a.flinch(-Math.sin(y), -Math.cos(y), 1, 'chest'); });
const h = await run(8); log('hit ' + JSON.stringify(h)); ok('hit: the eyes shut and the face screws up at once', h.blink > 0.6 && h.squint > 0.5 && h.browDown > 0.4, h); await seen('hit');
const h2 = await run(37); log('later ' + JSON.stringify(h2)); ok('the eyes open again while it still hurts', h2.blink < h.blink - 0.2 && h2.squint > 0.3, h2); await seen('hurt');
const h3 = await run(150); log('over ' + JSON.stringify(h3)); ok('and then it is over', calm(h3), h3);
await ev(() => __face.a.feel('afraid', 1)); const f = await run(40); log('afraid ' + JSON.stringify(f)); ok('afraid: wide eyes, brows up', f.wide > 0.4 && f.browSad > 0.35, f); await seen('afraid');
await ev(() => { const a = __face.a; a.flinch(0, 1, 0.6, 'head'); }); await run(20); const f2 = await run(20); ok('hit while afraid', f2.squint > 0.2, f2);
const f3 = await run(200); log('calmed ' + JSON.stringify(f3)); ok('and calm again by itself', calm(f3), f3);
await ev(() => __face.a.feel('angry', 5)); const g = await run(40); log('angry ' + JSON.stringify(g)); ok('angry: brows down', g.browDown > 0.6 && g.wide < 0.2, g); await seen('angry');
await ev(() => { const a = __face.a; a.flinch(0, 1, 1, 'chest'); a.feel(null); }); const n = await run(30); log('new ' + JSON.stringify(n)); ok('a body for somebody else is calm soon', calm(n), n);
// people in the street run from a shot, and their faces show it
const s = await ev(() => { __RP__.sim(240); const P = RP.G.player.pos; RP.Peds.scare(P.x, P.z, 60, 3, 'shot'); __RP__.sim(48); let n = 0, m = 0; for (const p of RP.Peds.list) if (p.actor && (p.state === 'flee' || p.state === 'cower')) { n++; if (p.actor._felt === 'afraid') m++; } return { n, m }; });
log('street ' + JSON.stringify(s)); ok('those who run are afraid', s.n > 0 && s.m === s.n, s);
