// the player's own cars: owning, wearing, saving, horns, giving up (js/garage.js)
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(1009, 1669, 1.57); });
const r = await ev(() => { const G = RP.Garage, V = RP.Vehicles, p = RP.G.player, q = {}, row = () => RP.Cars.dressed(); G.cars().forEach(() => G.let(0));
  const a = V.spawn('saloon', p.pos.x + 4, p.pos.z, 0, '#223a5e'), b = V.spawn('sports', p.pos.x + 9, p.pos.z, 0, '#17181b'); a.locked = b.locked = false; __RP__.sim(20);
  q.own = G.own(a) && G.own(b) && !G.own(a) && G.cars().length === 2; q.no = G.wear(0, 'livery', 1) === false; const may = G.may; G.may = () => true; q.bad = !G.wear(0, 'paint', 9) && !G.wear(0, 'hat', 1) && !G.wear(7, 'paint', 1);
  q.wear = G.wear(0, 'livery', 1) && G.wear(1, 'paint', 4) && G.wear(1, 'horn', 5); q.saved = JSON.stringify(RP.save.cars.owned); __RP__.step(3); q.near = row() === a.h.i;
  G.may = may; G.again(); __RP__.step(3); q.hidden = row() === -1; G.may = () => true; G.again();
  V.enter(p, b); __RP__.step(30); q.driven = row() === b.h.i; let tone = 0; const o = RP.Audio.ctx && RP.Audio.ctx.createOscillator; if (o) RP.Audio.ctx.createOscillator = function () { tone++; return o.call(this); }; RP.Audio.horn(b.pos, 0.4); q.horn = o ? tone : 'no sound here'; if (o) RP.Audio.ctx.createOscillator = o;
  G.try(a, { livery: 3 }); __RP__.step(3); q.trial = row() === a.h.i; G.try(null); __RP__.step(3); q.back = row() === b.h.i; return q; });
log(JSON.stringify(r)); ok('two cars of your own, no third time', r.own); ok('nothing is worn without leave', r.no && r.hidden); ok('nonsense is refused', r.bad); ok('worn and saved', r.wear && /"livery":1/.test(r.saved) && /"paint":4,"horn":5/.test(r.saved)); ok('the right car is dressed', r.near && r.driven && r.trial && r.back); ok('its own horn', r.horn === 'no sound here' || r.horn > 4);
await shot('own');
const s = await ev(() => { const G = RP.Garage, V = RP.Vehicles; const n = V.list.length, v = G.bring(1, RP.G.player.pos.x + 7, RP.G.player.pos.z, 0); const L = G.let(0), left = G.cars(); return { v: !!v && v.type, L, left, mine: v && v.mine }; });
log(JSON.stringify(s)); ok('brought to you, and one given up', s.v === 'sports' && s.L && s.left.length === 1 && s.left[0].paint === 4 && s.mine === 1);
