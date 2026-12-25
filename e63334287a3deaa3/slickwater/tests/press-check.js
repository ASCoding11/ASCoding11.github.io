// One press is one press, however many pictures a second there are. The simulation runs in steps of 1/60 s, so a phone at 30 has two in each picture, one at 15 four: a press
// is for the first of them only (js/main.js, tick). Before, one press got you into a car and straight out again, sneaking went on and off, cover was taken and left. And by touch,
// Fire pressed close to somebody brings the sights onto them at any rate (js/camera.js, assist).
// Q=low W=256 H=144 node tests/play.js tests/press-check.js
await ev(async () => {
  const R = __RP__, G = RP.G; await R.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Events.off = true; RP.settings.camShake = false; RP.settings.holdSneak = false; const s = RP.Roads.snap(455, 3150); await R.go(s.x, s.z, s.yaw || 0); R.step(30); RP._noDraw = true;
  const v = RP.Vehicles.spawn('coupe', s.x, s.z, s.yaw || 0); RP.Story.sit(v); R.step(30); RP.Vehicles.exit(G.player, true); R.step(40);
  window.tap = (a, dt) => { RP.In.lastDevice = 'touch'; R.press(a, true); R.step(1, dt); R.press(a, false); R.step(1, dt); };
});
for (const hz of [60, 30, 15]) {
  const r = await ev(hz => { const p = RP.G.player, dt = 1 / hz, o = {}, S = p.stealth; tap('stealth', dt); o.sneak = p.stealth !== S; __RP__.step(10); tap('stealth', dt); o.up = p.stealth === S; __RP__.step(30);
    o.near = !!RP.Vehicles.near(p); tap('interact', dt); __RP__.step(40); o.in = !!p.vehicle; if (!p.vehicle) RP.Vehicles.enter(p, RP.Vehicles.near(p)); __RP__.step(40); tap('interact', dt); __RP__.step(40); o.out = !p.vehicle; if (p.vehicle) RP.Vehicles.exit(p); __RP__.step(40);
    const n = RP.Phone && RP.Phone.up; tap('phone', dt); __RP__.step(20); o.phone = !n && RP.Phone.up; tap('phone', dt); __RP__.step(20); o.away = !RP.Phone.up; return o; }, hz);
  log(hz + ' ' + JSON.stringify(r)); ok(hz + ' a second: one press sneaks, the next stands up', r.sneak && r.up); ok(hz + ' a second: one press gets you in, the next out', r.near && r.in && r.out); ok(hz + ' a second: the phone comes up and goes away', r.phone && r.away);
}
const a = await ev(async () => {
  const R = __RP__, G = RP.G, C = RP.Cam, p = G.player, D = 180 / Math.PI, o = {}; RP.W.los = () => true; RP.AI.step = () => {}; RP.AI.frame = d => { g.actor.root.position.copy(g.pos); g.actor.update(d); }; const g = RP.AI.spawnGuard('sentry', { x: p.pos.x, z: p.pos.z + 8, yaw: 3.1 }, { passive: true });
  g.takeDamage = () => {}; p.takeDamage = () => {}; C.kick = () => {}; C.jolt = () => {}; RP.Player.give(p, 'corsa', 500); RP.Player.equip(p, 'corsa', true); RP.settings.targeting = 'assistPartial'; R.step(60);
  const err = () => { const r = C.aimRay(), f = c => { c.sub(r.o).normalize(); return Math.acos(Math.min(1, c.dot(r.dir))) * D; }; return Math.min(f(g.actor.chest(new THREE.Vector3())), f(g.actor.head(new THREE.Vector3()))); };   // (behind a parked car the head is what it goes for)
  for (const hz of [60, 30]) { const dt = 1 / hz; RP.settings.targeting = 'free'; R.press('fire', false); R.step(60); g.pos.set(p.pos.x + Math.sin(C.yaw) * 8, p.pos.y, p.pos.z + Math.cos(C.yaw) * 8); for (let i = 0; i < 12; i++) { const c = g.actor.chest(new THREE.Vector3()), q = RP.R.camera.position; C.yaw = Math.atan2(c.x - q.x, c.z - q.z) - 5 / D; C.pitch = Math.atan2(c.y - q.y, Math.hypot(c.x - q.x, c.z - q.z)); R.step(2); }
    RP.settings.targeting = 'assistPartial'; C.lock = C.snapT = null; g._aaLeft = 0; RP.In.lastDevice = 'touch'; const e0 = err(); R.press('fire', true); let got = false; for (let i = 0; i < hz * 0.2; i++) { R.step(1, dt); got = got || !!C.snapT; } R.press('fire', false); o[hz] = [+e0.toFixed(1), +err().toFixed(1), got]; } return o; });
log(JSON.stringify(a)); for (const hz of [60, 30]) ok(hz + ' a second: Fire pressed close to somebody brings the sights on', a[hz][2] && a[hz][1] < a[hz][0] * 0.6);
