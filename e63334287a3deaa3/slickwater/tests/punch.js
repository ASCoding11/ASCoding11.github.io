/* Fists and the people in the street: a punch lands on whoever stands in front, the third puts him on the ground, the police hear of it once a blow,
 * and nobody a job or a shop put there is ever touched, nor anybody by a knife.   node tests/play.js tests/punch.js   (Q=, W=, H=, OUT=) */
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const p = RP.G.player; if (p.vehicle) RP.Vehicles.exit(p); });
const sim = n => ev(n => { RP._noDraw = true; for (let i = 0; i < n - 1; i++) __RP__.tick(); RP._noDraw = false; __RP__.step(1); }, n);
const settle = async () => { for (let i = 0; i < 60; i++) { if (await ev(() => { const t = RP.G.time; __RP__.sim(6); return RP.G.time > t + .05; })) break; await p.waitForTimeout(1000); } };
await ev(async () => { RP.Clock.set(14); RP.Weather.set('clear', 0); RP.Events.off = true; RP.Peds.off = true; window.CR = []; RP.on('crime', o => CR.push([o.kind, !!(o.victim && o.victim.ped)])); await __RP__.go(779, 2380, -0.36); });
await settle(); await sim(60);
// one person of our own in front of the player, the rest of the street sent away
const put = (o, w) => ev(({ o, w }) => {
  const P = RP.G.player; RP.Peds.list.slice().forEach(m => { if (m !== P && RP.Peds.remove) RP.Peds.remove(m); }); if (P.state !== 'move') RP.Player.setState(P, 'move'); RP.Player.equip(P, w || 'fists', true); P.melee = null; P.comboT = 0; P.combo = 0; CR.length = 0;
  if (window.HOME) P.pos.copy(HOME); else window.HOME = P.pos.clone(); RP.Police.level = 0;
  const a = P.yaw; window.V = RP.Peds.add({ x: P.pos.x + Math.sin(a) * 1.05, z: P.pos.z + Math.cos(a) * 1.05, yaw: a + Math.PI }, Object.assign({ bold: 0 }, o)); V.bold = 0; if (o.keep) V.keep = true; V.state = 'act'; V.until = 999; window.V0 = V.pos.clone(); __RP__.sim(6); return { st: V.state, d: +V.pos.distanceTo(P.pos).toFixed(2), w: RP.Player.def(P).id };
}, { o, w });
const hit = async n => { await ev(() => { __RP__.press('fire', true); __RP__.sim(2); __RP__.press('fire', false); }); await sim(n || 30); return ev(() => ({ st: V.state, hits: V.hits, fear: V.fear, crimes: CR.filter(c => c[1]).length, all: CR.length, d: +V.pos.distanceTo(RP.G.player.pos).toFixed(2), mv: +V.pos.distanceTo(V0).toFixed(2) })); };
log('there', JSON.stringify(await put({})));
await ev(() => { __RP__.press('fire', true); __RP__.sim(2); __RP__.press('fire', false); }); await sim(9); await shot('land');
await sim(20); let r = await ev(() => ({ hits: V.hits, fear: V.fear, crimes: CR.filter(c => c[1]).length, all: CR.length })); log('one punch', JSON.stringify(r));
ok('a punch lands on somebody in the street', r.hits >= 1 && r.fear > 0); ok('one blow is one crime, with him as its victim', r.crimes === 1 && r.all === 1);
await put({}); let down = false; for (let i = 0; i < 6 && !down; i++) { await ev(() => { const P = RP.G.player, a = Math.atan2(V.pos.x - P.pos.x, V.pos.z - P.pos.z); if (V.pos.distanceTo(P.pos) > 1) P.pos.set(V.pos.x - Math.sin(a) * .9, V.pos.y, V.pos.z - Math.cos(a) * .9); P.yaw = a; }); r = await hit(16); log('blow', i + 1, JSON.stringify(r)); down = r.st === 'down'; }
await sim(20); await shot('down'); ok('a few blows put him on the ground', down);
r = await hit(30); const c0 = r.all; r = await hit(30); ok('nothing more once he is down', r.all === c0);
await put({ keep: true }); r = await hit(30); log('kept', JSON.stringify(r)); ok('people a job or a shop put there are left alone', !r.hits && r.crimes === 0 && r.st !== 'down');
await ev(() => RP.Player.give(RP.G.player, 'knife', 0)); const w = await put({}, 'knife'); if (w.w === 'knife') { r = await hit(40); log('knife', JSON.stringify(r)); ok('a knife never touches the people in the street', !r.hits && r.st !== 'down'); } else log('no knife in the game', w.w);
