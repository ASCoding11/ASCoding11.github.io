// Robs the corner shop three ways:  node tests/play.js tests/rooms-rob.js    (see tests/play.js; rooms/rob.js has the rules)
// 1 · quietly: the staff door, the fuse box, the safe by ear, out again, no bell. 2 · a gun at the clerk, the money, the bell. 3 · a bullet for the glass and one for a camera.
await ev(async () => { await __RP__.start('new'); const r = RP.Rooms.all.deli, a = r.at(0, 0, -5); RP.Rooms.now = true; await __RP__.go(a.x, a.z, r.yaw, { fresh: true }); });
await ev(async () => { for (let i = 0; i < 200 && RP.Rooms.all.deli.st !== 'in'; i++) { __RP__.step(1); await new Promise(k => setTimeout(k, 60)); } RP.Rooms.now = false; });
const put = (x, z, yaw) => ev(([x, z, yaw]) => { const r = RP.Rooms.all.deli, a = r.at(x, 0, z), p = RP.G.player; p.pos.set(a.x, .16, a.z); p.vel.set(0, 0, 0); p.yaw = yaw + r.yaw; p.ppos = null; RP.Cam.reset(p); __RP__.sim(20); }, [x, z, yaw]);
const use = (id, sec) => ev(([id, sec]) => { __RP__.sim(5); const b = RP.Use.best && RP.Use.best.id; if (b !== id) return 'the prompt is ' + b; __RP__.press('interact', true); __RP__.sim(Math.max(2, Math.ceil(sec * 60) + 6)); __RP__.press('interact', false); __RP__.sim(3); return ''; }, [id, sec]);
const st = () => ev(() => RP.Rob.state('deli')), cash = () => ev(() => RP.Cash.n);
ok('the shop is there', await ev(() => RP.Rooms.all.deli.st === 'in')); await ev(() => __RP__.sim(60)); ok('somebody keeps it', await ev(() => RP.G.civilians.some(c => c.room === 'deli')));
await put(-2.2, 1.9, -1.4); await shot('counter'); log('at the counter', JSON.stringify(await st())); ok('the clerk sees a customer', (await st()).eye === 'clerk');
// quietly
await put(4.2, 5.9, .2); let m0 = await cash(); ok('nobody sees the stock room', (await st()).eye !== 'clerk'); log('stock room', JSON.stringify(await st()));
await put(4.3, 8.65, 1.6); let w = await use('rob.deli.fuse', 1); ok('the power goes ' + w, !w && !(await st()).power);
await put(4.2, 7.42, -1.57); w = await use('rob.deli.safe', 0); ok('the dial opens ' + w, !w && await ev(() => !!RP.Rob.on)); await ev(() => __RP__.sim(30)); await shot('dial');
if (await ev(() => RP.touch)) {   // (on a phone the way out is a button: with the player held, the others are gone)   TOUCH=1 W=844 H=390
  const b = await ev(() => { const e = document.getElementById('tUse'), r = e.getBoundingClientRect(), c = getComputedStyle(e); return { t: e.textContent, x: r.left + r.width / 2, y: r.top + r.height / 2, on: c.visibility === 'visible' && +c.opacity > 0.5 && r.width > 40, top: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === e }; }); log(JSON.stringify(b)); ok('a button leaves the dial', b.on && b.top && /Leave|Salir/.test(b.t));
  await p.touchscreen.tap(b.x, b.y); await ev(() => __RP__.step(4)); ok('and does', await ev(() => !RP.Rob.on && !RP.G.player.locked)); await ev(() => __RP__.sim(60)); w = await use('rob.deli.safe', 0); ok('it opens again ' + w, !w && await ev(() => !!RP.Rob.on)); await ev(() => __RP__.sim(30));
}
const won = await ev(() => { let n = 0; const q = RP.Rob.on; const S = RP.sys.get('rob'); while (RP.Rob.on && n++ < 6000) { if (q.n < 3) { const d = ((q.T[q.n] - q.v) % 50 + 75) % 50 - 25; RP.In.move.x = Math.abs(d) < .5 + Math.abs(q.s) * .03 ? 0 : Math.sign(d) * (Math.abs(d) < 4 ? .3 : 1); } S.step(1 / 60); } RP.In.move.x = 0; __RP__.sim(60); return { n, open: RP.Rooms.all.deli.parts.safe.t, locked: RP.G.player.locked }; }); log('safe', JSON.stringify(won)); ok('the safe opens by ear', won.open > .9 && !won.locked);
w = await use('rob.deli.loot', .8); await shot('safe'); let m1 = await cash(), s = await st(); ok('money, and nobody knows ' + w + ' ' + (m1 - m0) + ' ' + JSON.stringify(s), !w && m1 - m0 >= 900 && !s.alarm && !s.seen && s.bell == null);
ok('the safe is empty now', await use('rob.deli.loot', .8) !== '');
// loudly
await put(4.3, 8.65, 1.6); w = await use('rob.deli.fuse', 1); ok('power back ' + w, (await st()).power); await put(-2.2, 1.9, -1.55);
await ev(() => { const p = RP.G.player; window.__c = []; RP.on('crime', o => __c.push(o.kind)); const c = RP.G.civilians.find(c => c.room === 'deli'), gun = Object.keys(p.inv).find(k => !RP.Weapons.DEFS[k].melee); RP.Player.equip(p, gun, true); __RP__.sim(30); __RP__.press('aim', true); for (let i = 0; i < 8; i++) { const a = RP.Cam.aimRay(), dx = c.pos.x - a.o.x, dz = c.pos.z - a.o.z, want = Math.atan2(dx, dz), is = Math.atan2(a.dir.x, a.dir.z); let d = Math.atan2(Math.sin(want - is), Math.cos(want - is)); RP.Cam.yaw += d; __RP__.sim(2); } });
await shot('gun'); s = await st(); log('gun', JSON.stringify(s)); ok('the clerk gives in', s.fear); w = await use('rob.deli.give', 0); m0 = m1; m1 = await cash(); ok('takes the till ' + w + ' ' + (m1 - m0), !w && m1 > m0);
await ev(() => { __RP__.press('aim', false); __RP__.sim(60 * 9); }); s = await st(); ok('then somebody rings ' + JSON.stringify(s) + ' ' + await ev(() => __c.join()), s.alarm);
// a bullet each
const hit = await ev(() => { const r = RP.Rooms.all.deli, p = RP.G.player, V = THREE.Vector3, f = (a, b) => { const o = new V(a.x, a.y, a.z), d = new V(b.x - a.x, b.y - a.y, b.z - a.z).normalize(); RP.Combat.fire(p, o, d, RP.Weapons.DEFS[p.cur], {}); }, q = r.parts.case.boxes[0][0], a = r.at(-2, 1.55, 5.6); f(a, { x: q.x, y: (q.y0 + q.y1) / 2, z: q.z }); const k = r.parts.cam0.q, c = r.at(k.at[0] + .25, k.at[1] + .1, k.at[2]), b = r.at(-2, 1.55, 5.6); f(b, c); __RP__.sim(20); return { glass: !!r.parts.case.broken, cams: r.rob.cams.map(c => c.dead) }; }); log(JSON.stringify(hit)); ok('glass breaks, a camera goes blind', hit.glass && hit.cams.some(Boolean));
await put(-1.4, 5.2, -1); await shot('glass');
// start again next to it: the doors still work
ok('prompts after a new start', await ev(() => { __RP__.sim(5); RP.sys.run('clear'); RP.Use.clear(); RP.sys.run('start', 'load'); return !!RP.Use.all['room.deli.street'] && !!RP.Use.all['rob.deli.safe'] || Object.keys(RP.Use.all).join(); }) === true);
