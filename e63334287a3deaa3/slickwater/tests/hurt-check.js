// Somebody is hit: the body shows where it landed and where it came from, and a hit works whatever they are doing (startled, just up again). Q=low node tests/play.js tests/hurt-check.js
// PICS=1 with OUT=<folder>/ also draws somebody going down in the street, on a stoop and off a roof's edge. (Falls themselves are measured without a browser: node tests/rag-check.js)
const PICS = process.env.PICS;
await ev(async () => { const R = __RP__; await R.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Clock.set(13); const e = RP.Roads.near(20, 40, 90).map(o => o.e).filter(e => e.kind === 'street' && e.ok && e.L > 60)[0], a = RP.Roads.at(e, 16, e.wr + 1.6); await R.go(a.x, a.z, a.yaw); });
for (let i = 0; i < 40 && await ev(() => RP.Peds.list.filter(m => m.actor).length) < 3; i++) await ev(() => { __RP__.sim(6); return new Promise(r => setTimeout(r, 120)); });
const r = await ev(() => {
  const out = {}, V = (x, z) => new THREE.Vector3(x, 0, z), list = RP.Peds.list.filter(m => m.actor && m.actor.flinch), P = RP.G.player;
  const tryIt = (n, f) => { try { f(); out[n] = 'fine'; } catch (e) { out[n] = 'THROWS ' + e.message; } };
  out.people = list.length; const a = list[0].actor, b = list[1].actor;
  tryIt('hit', () => a.flinch(1, 0, 1)); __RP__.sim(30);
  a.startle({ x: a.root.position.x + 5, z: a.root.position.z }, 1); __RP__.sim(6); tryIt('hit while startled', () => a.flinch(1, 0, 1)); __RP__.sim(120); tryIt('hit after a fright', () => a.flinch(1, 0, 1));
  tryIt('the player hit', () => P.actor.flinch(1, 0, 1)); __RP__.sim(20);
  RP.Rag.start(b, V(3, 0), null); __RP__.sim(90); tryIt('getting up', () => RP.Rag.release(b)); __RP__.sim(90); tryIt('hit after a fall', () => b.flinch(1, 0, 1));
  P.takeDamage(12, { dir: V(1, 0), force: 6, explosion: true, from: null }); __RP__.sim(400); const h = P.hp; tryIt('the player hit after a fall', () => P.takeDamage(10, { dir: V(1, 0), region: 'torso' })); out.hurt = h > P.hp ? 'fine' : 'THROWS nothing: no harm done';
  return out;
});
for (const k in r) log(k + ': ' + r[k]); ok('a hit never throws', !Object.values(r).some(v => /THROWS/.test(v)));

// a guard standing still: how far each part has gone a tenth of a second after the hit, against the same guard not hit (metres, in the guard's own directions: + is forward, + is to the left)
const g = await ev(() => {
  const a = RP.Chars.spawn('sentry', {}), v = new THREE.Vector3(), P = RP.G.player.pos, out = {}; RP.R.scene.add(a.root); a.root.position.copy(P); a.root.rotation.y = 0;
  const up = n => { for (let i = 0; i < n; i++) a.update(1 / 60, { speed: 0, grounded: true }); a.root.updateMatrixWorld(true); }, read = () => { const o = {}; for (const b of ['head', 'pelvis', 'foot_l']) { (a.bones[b] || a.bones.Head).getWorldPosition(v); o[b] = [v.z - P.z, v.x - P.x, v.y - P.y]; } return o; };
  up(60); for (const [n, x, z, part, side] of [['face', 0, 1, 'head', 0], ['back of the head', 0, -1, 'head', 0], ['belly', 0, 1, 'torso', 0], ['back', 0, -1, 'torso', 0], ['left side', 1, 0, 'torso', 0], ['right side', -1, 0, 'torso', 0], ['leg', 0, 1, 'leg', 1]]) {
    up(90); const was = read(); a.flinch(x, z, 1, part, side ? new THREE.Vector3(P.x + side * 0.15, P.y + 0.5, P.z) : null); up(6); const is = read(); out[n] = {}; for (const b in is) out[n][b] = is[b].map((q, i) => +(q - was[b][i]).toFixed(3)); }
  RP.R.scene.remove(a.root); return out;
});
for (const k in g) log(k.padEnd(17) + ' head ' + g[k].head.join(' ') + '   hips ' + g[k].pelvis.join(' ') + '   foot ' + g[k].foot_l.join(' '));
ok('hit in the face the head goes back, from behind it goes forward', g.face.head[0] < -0.03 && g['back of the head'].head[0] > 0.03);
ok('hit in the belly the body folds, in the back it arches', g.belly.pelvis[0] < -0.02 && g.belly.head[0] - g.belly.pelvis[0] > 0.02 && g.back.head[0] - g.back.pelvis[0] < -0.02);
ok('from the left it goes right, from the right it goes left', g['left side'].head[1] < -0.02 && g['right side'].head[1] > 0.02);
ok('a hit leg gives', g.leg.pelvis[2] < -0.02);
ok('the feet stay where they are', Object.values(g).every(o => Math.hypot(o.foot_l[0], o.foot_l[1]) < 0.02 && Math.abs(o.foot_l[2]) < 0.02));

if (PICS) for (const [n, make] of [['street', 0], ['stoop', 1], ['edge', 2]]) {
  if (make === 1) { await ev(async () => { const s = RP.Roads.snap(-650, -2700); await __RP__.go(s.x, s.z, s.yaw || 0); __RP__.sim(300); }); }
  const got = await ev(async make => { if (window.__a) { RP.Rag.release(__a); RP.R.scene.remove(__a.root); } const W = RP.W, P = RP.G.player.pos, G = {}; let x = P.x, z = P.z, dx = 0, dz = 1;
    if (make === 1) { const b = W.near(x, z, 90, []).filter(b => b.ramp && b.kind === 'street' && b.hx > 0.5 && Math.abs(b.ramp[1] - b.ramp[0]) > 0.7).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0]; if (!b) return 'no stoop near'; x = b.x; z = b.z; const s = Math.sin(b.yaw), c = Math.cos(b.yaw), h = t => W.ground(x + s * t, z + c * t, b.y1 + 1).y, d = h(b.hz * 0.6) < h(-b.hz * 0.6) ? 1 : -1; dx = s * d; dz = c * d; x -= dx * b.hz * 0.7; z -= dz * b.hz * 0.7; G.top = b.y1; }
    const a = RP.Chars.spawn('sentry', {}); let y = W.ground(x, z, (G.top || P.y) + 0.6).y; window.__h = null;
    if (make === 2) { const yaw = Math.atan2(dx, dz), bx = x - dx * 0.6, bz = z - dz * 0.6, m = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 2), new THREE.MeshStandardMaterial({ color: 0x8a8580, roughness: 0.9 }));   // a block to be pushed off, drawn too
      W.addBox({ x: bx, z: bz, y0: y, y1: y + 2.6, hx: 1.6, hz: 1, yaw }); m.position.set(bx, y + 1.3, bz); m.rotation.y = yaw; RP.R.scene.add(m); window.__h = [y, y + 2.6]; y += 2.6; }
    RP.R.scene.add(a.root); a.root.position.set(x, y, z); a.root.rotation.y = Math.atan2(dx, dz); for (let i = 0; i < 40; i++) a.update(1 / 60, { speed: 0, grounded: true }); a.root.updateMatrixWorld(true);
    const v = make ? 2.2 : -2.6; RP.Rag.start(a, new THREE.Vector3(dx * v, 0.6, dz * v), a.root.position.clone().setY(y + 1.4), { dead: true });
    const c = RP.R.camera; document.body.classList.add('shot'); RP.Cam.update = () => { c.position.set(x + dz * 4.6 + dx * 1.2, y + 1.5, z - dx * 4.6 + dz * 1.2); c.lookAt(x + dx * 0.9, y + (make ? -0.3 : 0.6), z + dz * 0.9); c.fov = 44; c.updateProjectionMatrix(); c.updateMatrixWorld(true); }; window.__a = a; return ''; }, make);
  if (got) { log(n + ': ' + got); continue; }
  for (const [i, k] of [[0, 12], [1, 16], [2, 26], [3, 130]]) { await ev(k => { RP._noDraw = true; for (let i = 0; i < k; i++) { __RP__.sim(1); __a.update(1 / 60, { speed: 0, grounded: true }); } RP._noDraw = false; __RP__.sim(1); }, k); await shot(n + i); }
  const lie = await ev(() => { const v = new THREE.Vector3(), h = ['pelvis', 'spine_03'].map(k => __a.bones[k].getWorldPosition(v).y), q = __a.bones.pelvis.getWorldPosition(v), g = RP.W.ground(q.x, q.z, q.y + 0.1, 0.1).y; return { up: +(Math.max(...h) - g).toFixed(2), fell: __h ? +(__h[1] - q.y).toFixed(2) : 0 }; });
  ok(n + ': the body lies down', lie.up < 0.6); log(n + ' ' + JSON.stringify(lie)); if (make === 2) ok('pushed off an edge it falls to the bottom', lie.fell > 2);
}
const er = await ev(() => RP.sys.errors.slice(0, 3)); if (er.length) log(er.join(' | ')); ok('no errors', !er.length);
