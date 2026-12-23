// Pictures of every screen, with a check of each:  OUT=/tmp/t_ W=1366 H=768 PART=1 node tests/play.js tests/screens/tour.js   (part 1 driving, 2 on foot, 3 maps and menus: run them side by side)
// At 1920x1080 and 1366x768, and with TOUCH=1 at 844x390 and 390x844, in English and LANG=es
const wait = ms => p.waitForTimeout(ms), snap = async n => { await ev(() => { document.querySelectorAll('#hud *').forEach(e => { e.getAnimations().forEach(a => { try { a.finish(); } catch (x) {} }); }); }); await shot(n); }, part = await ev(() => +(new URLSearchParams(location.search).get('part') || 0)), at = async n => !part || part === n; await ev(() => document.fonts.ready);
if (await at(1)) {
await ev(() => { __RP__.step(4); }); await wait(500); await shot('0title');
await ev(async () => {
  await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(1010, 1700, 0); const G = RP.G, V = RP.Vehicles, p = G.player, at = RP.Roads.snap(p.pos.x, p.pos.z), T = Object.keys(V.TYPES); __RP__.sim(20);
  const v = V.spawn(T[0], at.x, at.z, at.yaw, '#8a2f2b'), s = Math.sin(v.yaw), c = Math.cos(v.yaw), w = v.ty.wid / 2 + 0.7; p.pos.set(v.pos.x + c * w, v.pos.y, v.pos.z - s * w); __RP__.sim(20); __RP__.press('enter', true); __RP__.sim(2); __RP__.press('enter', false); __RP__.sim(90);
  RP.HUD.objective('Get the car to the garage', 'Odell is waiting by the door'); RP.Marks.add({ id: 'goal', x: 1420, z: 2700, icon: 'goal', name: 'The garage', edge: true, goal: true }); RP.Marks.add({ id: 'shop1', x: 1080, z: 1790, icon: 'diner', name: 'Diner' }); __RP__.move(0, 1); __RP__.sim(170); });
await snap('1drive'); const way = await ev(() => ({ way: !!RP.Gps.way, L: RP.Gps.way && Math.round(RP.Gps.way.L), turns: RP.Gps.way && RP.Gps.way.turns.map(t => t.dir + ' ' + t.name), next: RP.Gps.next && Math.round(RP.Gps.next.d), street: RP.Gps.street, zone: RP.Gps.district })); log(JSON.stringify(way)); ok('a way there', way.way);
await ev(() => { __RP__.sim(150); RP.Police = RP.Police || {}; RP.Police.level = 2; RP.Police.seen = false; RP.Police.clues = [{ kind: 'car', color: '#8a2f2b', sure: true }, { kind: 'clothes', color: '#33506b', sure: false }]; RP.Police.area = { x: 1010, z: 1900, r: 120 }; RP.emit('heat', 2, 0); RP.Cash.add(1250, 'test');
  RP.HUD.meter('Time left', 0.62); RP.HUD.meter('The van', 0.2, true); RP.G.player.hp = 46; RP.G.player.armour = 60; RP.emit('line', { who: 'odell', name: 'Odell', text: 'Left on Canal, then all the way down. And keep it under thirty, would you?', via: 'phone', dur: 9 }); __RP__.move(0, 0); __RP__.sim(20); });
await snap('2busy');
await ev(() => { RP.emit('line', null); RP.Talk.choice = { opts: [], L: [], left: 5, time: 8 }; RP.emit('choice', { opts: [RP.t('Tell the truth'), RP.t('Say nothing'), RP.t('Leave')], left: 5, time: 8 }); __RP__.sim(3); }); await snap('3choice');
}
if (await at(2)) {
if (!await ev(() => RP.G.running)) await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(1217, 4239, 0); __RP__.sim(20); });
await ev(async () => { RP.emit('choice', null); RP.Talk.choice = null; if (RP.Police) { RP.Police.level = 0; RP.Police.clues = []; RP.Police.area = null; } RP.HUD.meter(null); await __RP__.go(1217, 4239, 0, { fresh: true }); RP.HUD.card('Mission 1', 'Borrowed Time', '', 5); const p = RP.G.player; __RP__.press('aim', true); __RP__.sim(45); RP.HUD.interact = 'x'; }); await snap('4foot');
await ev(() => { __RP__.press('aim', false); __RP__.sim(400); RP.G.player.stamina = 0.5; __RP__.sim(2); }); await snap('5quiet');
await ev(() => { __RP__.press('wheel', true); __RP__.sim(4); }); await wait(200); await snap('6wheel'); await ev(() => { __RP__.press('wheel', false); __RP__.sim(4); if (RP.HUD.wheelOn) RP.HUD.closeWheel(false); });
}
if (await at(3)) {
if (!await ev(() => RP.G.running)) await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(1217, 4239, 0); __RP__.sim(20); });
await ev(() => { RP.Marks.add({ id: 'goal', x: 1420, z: 2700, icon: 'goal', name: 'The garage', edge: true, goal: true }); __RP__.sim(30); __RP__.press('map', true); __RP__.step(1); __RP__.press('map', false); __RP__.step(2); }); await wait(900); await shot('7map'); ok('the map is open', await ev(() => RP.Map.shown()));
await ev(() => { const v = RP.Map.view; RP.Map.go(200, 1000, 0.2); __RP__.step(1); }); await wait(300); await shot('8mapfar'); log('labels', (await ev(() => RP.Map.labels)).length);
await ev(() => { RP.Map.go(1217, 4239, 2.2); RP.Map.pin(1240, 4300); __RP__.step(1); }); await wait(300); await shot('9mapnear');
await ev(() => { document.getElementById('mapBack').click(); __RP__.step(1); RP.Game.pause(true); }); await wait(200); await snap('10pause');
await ev(() => document.getElementById('pSettings').click()); await wait(200); await snap('11settings'); await ev(() => { document.getElementById('setBack').click(); document.getElementById('pControls').click(); }); await wait(200); await snap('12controls');
}

