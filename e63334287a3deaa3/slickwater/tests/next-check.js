// "Next" in a scene (js/talk.js) moves the talk along and does nothing else: it opens no car door, and the press on the last line isn't used again
// once you are free. And whoever sits in a car during a scene, or the count before a race, doesn't drive off (js/vehicles.js, stepDriver).
// W=480 H=270 Q=low TOUCH=1 node tests/play.js tests/next-check.js
const st = () => ev(() => { const p = RP.G.player, T = RP.Talk; return { car: !!p.vehicle, v: p.vehicle ? Math.abs(p.vehicle.v) : 0, x: p.pos.x, z: p.pos.z, locked: !!p.locked, scene: T.scene(), line: T.now && T.now.t > 0.36 ? T.now.i + ' ' + T.now.t.toFixed(2) : '', run: !!T.run, n: window.__skip || 0 }; });
const tap = (dt, key) => ev(([dt, key]) => { RP.In.lastDevice = 'touch'; __RP__.press(key, true); __RP__.step(1, dt); __RP__.press(key, false); __RP__.step(1, dt); }, [dt, key || 'interact']);
await ev(() => { RP.R.renderer.setPixelRatio(0.4); const s = RP.Talk.skip; RP.Talk.skip = function () { window.__skip = (window.__skip || 0) + 1; return s.apply(this, arguments); }; });
// the first scene of the game, at 30 pictures a second (two steps in each)
await ev(async () => { await __RP__.start('new'); RP.Events.off = true; }); for (let i = 0; i < 40 && !(await st()).scene; i++) await ev(() => __RP__.step(10, 1 / 30));
let a = await st(); log(JSON.stringify(a)); ok('a scene holds you in the car', a.scene && a.car && a.locked);
if (await ev(() => RP.touch)) { const s = await ev(() => { const q = RP.G.player.pos; RP.Story.shot({ x: q.x + 4, y: q.y + 2, z: q.z + 4 }, { x: q.x, y: q.y + 1, z: q.z }, 50); __RP__.step(2); const c = n => getComputedStyle(document.getElementById(n)).visibility, r = [document.body.classList.contains('shot'), c('tUse'), c('tStick'), document.getElementById('tUse').textContent]; RP.Story.shot(null); return r; }); log(JSON.stringify(s)); ok('a filmed scene keeps the Next button', s[0] && s[1] === 'visible' && s[2] === 'hidden' && !!s[3]); }
let n = 0; for (let i = 0; i < 30; i++) { await ev(() => __RP__.step(14, 1 / 30)); a = await st(); if (!a.scene) break; await tap(1 / 30); n++; a = await st(); if (!a.car) break; }
a = await st(); log(n + ' presses, ' + a.n + ' lines skipped'); ok('Next moved it along', a.n > 1); ok('and you are still in the car', a.car);
// the wheel and the way out are dead while it holds you
await ev(() => { if (RP.Run.cur) RP.Run.quit(); RP.Story.lock(false); }); await ev(async () => { const s = RP.Roads.snap(455, 3150); await __RP__.go(s.x, s.z, s.yaw || 0); const v = RP.Vehicles.spawn('coupe', s.x, s.z, s.yaw || 0); RP.Vehicles.seatIn ? RP.Vehicles.seatIn(RP.G.player, v) : RP.Story.sit(v); __RP__.step(20); RP.Story.lock(true); });
a = await st(); ok('in a car again', a.car); await ev(() => { __RP__.move(0, 1); __RP__.step(90); }); let b = await st(); log('moved ' + Math.hypot(b.x - a.x, b.z - a.z).toFixed(2) + ' m'); ok('held: it stands still', Math.hypot(b.x - a.x, b.z - a.z) < 0.5);
await tap(1 / 30, 'enter'); await tap(1 / 30); ok('held: nobody gets out', (await st()).car);
await ev(() => { RP.Story.lock(false); __RP__.step(90); }); b = await st(); log('free: moved ' + Math.hypot(b.x - a.x, b.z - a.z).toFixed(2) + ' m'); ok('free: it drives', Math.hypot(b.x - a.x, b.z - a.z) > 3); await ev(() => { __RP__.move(0, 0); __RP__.step(60); });
await ev(() => { for (let i = 0; i < 200 && RP.G.player.vehicle.v > 0.5; i++) { __RP__.move(0, -1); __RP__.step(2); } __RP__.move(0, 0); __RP__.step(30); }); await tap(1 / 60, 'enter'); await ev(() => __RP__.step(30)); ok('free: out you get', !(await st()).car);
// on foot beside a car: the press on the last line, which sets you free, must not get you into it
const near = await ev(() => { const p = RP.G.player, K = RP.Story, T = RP.Talk; T.hush(); K.lock(true); window.__free = 0; T.play('borrowed-time/wash', { do: { wash: function () {} }, then: function () { window.__free = 1; K.lock(false); } }); return !!RP.Vehicles.near(p); }); ok('a car stands beside you', near);
for (let i = 0; i < 40; i++) { await ev(() => __RP__.step(12, 1 / 30)); if (await ev(() => window.__free)) break; await tap(1 / 30); if (await ev(() => window.__free)) break; }
await ev(() => __RP__.step(4, 1 / 30)); a = await st(); ok('the scene is over', await ev(() => !!window.__free) && !a.locked); ok('and you are still on foot', !a.car);
await tap(1 / 30); await ev(() => __RP__.step(30)); ok('the next press does get you in', (await st()).car);
// in a silence of the scene Next goes on to the next line as well (the button is lit then too)
await ev(() => { const p = RP.G.player; if (p.vehicle) RP.Vehicles.exit(p); __RP__.step(60); RP.Talk.hush(); RP.Story.lock(true); RP.Talk.play('lunch-rush/after', {}); });
let q = null; for (let i = 0; i < 60; i++) { q = await ev(() => { const T = RP.Talk; __RP__.sim(2); return { hold: T.hold, now: !!T.now, run: !!T.run }; }); if (!q.now && q.hold > 0.6) break; } log(JSON.stringify(q)); ok('a silence', q.run && !q.now && q.hold > 0.6);
await tap(1 / 60); q = await ev(() => ({ hold: RP.Talk.hold, now: !!RP.Talk.now })); log(JSON.stringify(q)); ok('Next ends it', q.now || q.hold < 0.1 || q.hold > 1.2); await ev(() => { RP.Talk.hush(); RP.Story.lock(false); });
