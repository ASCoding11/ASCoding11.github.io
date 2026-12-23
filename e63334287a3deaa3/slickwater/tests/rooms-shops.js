// What you can do in the shops that aren't for robbing.   node tests/play.js tests/rooms-shops.js
await ev(async () => { await __RP__.start('new'); RP.Rooms.now = true; });
const go = (id, pt) => ev(async ([id, pt]) => { const r = RP.Rooms.all[id], a = r.points[pt]; await __RP__.go(a.x, a.z, 0, { fresh: true }); for (let i = 0; i < 300 && r.st !== 'in'; i++) { __RP__.step(1); if (i % 10 === 0) await new Promise(q => setTimeout(q, 30)); } RP.G.player.pos.set(a.x, a.y == null ? .15 : a.y, a.z); __RP__.step(12); return [r.st, RP.Use.best ? RP.Use.best.id : null]; }, [id, pt]);
if (!process.env.ONLY || process.env.ONLY === 'tailor') {
log(await go('tailor', 'chair'));
const cut = await ev(() => { RP.save.cash = 100; const P = RP.G.player; RP.Police.report({ face: true, level: 1, x: P.pos.x + 200, z: P.pos.z }); const had = RP.Police.clues.some(c => c.kind === 'face'); const u = RP.Use.all['tailor.chair']; if (!u) return ['no use', Object.keys(RP.Use)]; const w = u.when(); u.fn(); return [had, w, RP.save.cash, RP.Police.clues.some(c => c.kind === 'face'), u.when()]; });
ok('chair ' + JSON.stringify(cut), cut[0] === true && cut[1] && cut[2] === 70 && cut[3] === false && !cut[4]);
const poor = await ev(() => { RP.save.cash = 5; RP.G.time += 100; const u = RP.Use.all['tailor.chair']; u.fn(); return RP.save.cash; }); ok('chair, no money: ' + poor, poor === 5);
await ev(() => { RP.Police.forget('all'); RP.emit('x'); }); log(await go('tailor', 'fitting'));
const m = await ev(() => { const u = RP.Use.all['tailor.mirror']; const w = u.when(); u.fn(); return [w, !!RP.Locker.on || !!RP.Locker.isOpen || !!RP.G.paused || [...document.querySelectorAll('[id*=lock],[class*=lock]')].filter(e => e.offsetParent).length]; }); ok('mirror ' + JSON.stringify(m), m[0] && m[1]); await shot('mirror');
const sp = await ev(() => ['shop.clever', 'shop.tailor'].map(n => !!RP.Rooms.spot(n))); ok('names ' + sp, sp.every(Boolean));
}
if (!process.env.ONLY || process.env.ONLY === 'hardware') {   // the hardware shop: each thing on sale is really had, once, and paid for
await go('hardware', 'hammer');
const buy = await ev(() => { const P = RP.G.player, o = {}; RP.save.cash = 2000; RP.Player.give(P, 'corsa', 0); RP.Player.equip(P, 'corsa', true); for (const k of ['hammer', 'crowbar', 'volt', 'smoke', 'mod', 'ammo']) { const u = RP.Use.all['hardware.' + k], c = RP.save.cash, w = u.when(P); u.fn(P); o[k] = [w, c - RP.save.cash]; } const e = P.inv; return [o, !!e.hammer, !!e.crowbar, !!e.volt, e.smoke && e.smoke.reserve, e.corsa.mods, e.corsa.reserve, RP.Use.all['hardware.hammer'].when(P), RP.Use.all['hardware.mod'].when(P)]; });
ok('goods ' + JSON.stringify(buy), Object.values(buy[0]).every(q => q[0] && q[1] > 0) && buy[1] && buy[2] && buy[3] && buy[4] > 0 && buy[5].suppressor && buy[6] > 0 && !buy[7] && !buy[8]);
log(await ev(() => !!RP.Rooms.spot('shop.quiet')));
}
if (!process.env.ONLY || process.env.ONLY === 'body') {
// the body shop: a car really drives in from the street, by its own engine; the shutter goes up for it
const car = await ev(async () => { const r = RP.Rooms.all.bodyshop, m = r.at(2.7, 0, -13); await __RP__.go(m.x, m.z, r.yaw, { fresh: true }); for (let i = 0; i < 300 && r.st !== 'in'; i++) { __RP__.step(1); if (i % 10 === 0) await new Promise(q => setTimeout(q, 30)); }
  const v = RP.Vehicles.spawn('van', r.at(2.7, 0, -8).x, r.at(2.7, 0, -8).z, r.yaw, '#2f5a3c'); v.hp = 40; v.locked = false; const P = RP.G.player; P.state = 'move'; P.st = 1; RP.Vehicles.enter(P, v); __RP__.sim(150); RP.save.cash = 400; return [r.st, RP.G.player.vehicle === v, r.parts.roll0.want]; }); log(car);
const drove = await ev(() => { const r = RP.Rooms.all.bodyshop, v = RP.G.player.vehicle, c = Math.cos(r.yaw), s = Math.sin(r.yaw), loc = () => { const dx = v.pos.x - r.def.at.x, dz = v.pos.z - r.def.at.z; return [dx * c - dz * s, dx * s + dz * c].map(q => +q.toFixed(1)); }, tr = [loc()]; for (let i = 0; i < 60 && loc()[1] < 5.6; i++) { __RP__.move(0, Math.hypot(v.vx, v.vz) > 3.5 ? 0 : 1); __RP__.sim(10); tr.push(loc()); } __RP__.move(0, -1); for (let i = 0; i < 40 && Math.hypot(v.vx, v.vz) > .5; i++) __RP__.sim(3); __RP__.move(0, 0); __RP__.sim(60); return [tr.filter((q, i) => i % 6 === 0), loc(), r.parts.roll0.t, RP.Use.best && RP.Use.best.id, v.pos.y]; });
ok('drives in ' + JSON.stringify(drove), drove[1][1] > 4 && drove[3] === 'bodyshop.paint'); await shot('in');
const painted = await ev(async () => { const v = RP.G.player.vehicle, u = RP.Use.all['bodyshop.paint'], h = v.hex; RP.Police.report({ car: { kind: 'van', color: h }, level: 1, x: v.pos.x + 300, z: v.pos.z }); u.fn(); __RP__.sim(100); const shut = RP.Rooms.all.bodyshop.parts.roll0.want; __RP__.sim(150); return [h, v.hex, v.hp, RP.save.cash, shut, RP.Rooms.all.bodyshop.parts.roll0.want, RP.Police.clues.some(c => c.kind === 'car')]; });
ok('painted ' + JSON.stringify(painted), painted[0] !== painted[1] && painted[2] === 100 && painted[3] === 150 && painted[4] === 0 && painted[5] === 1 && !painted[6]); await shot('painted');
}
