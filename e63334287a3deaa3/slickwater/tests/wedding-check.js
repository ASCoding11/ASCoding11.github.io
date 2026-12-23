// The wedding under Washington Square Arch (node tests/play.js tests/wedding-check.js): there for the mission, clear where it needs it to be, gone afterwards
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(584, 3090, 0); RP.Yards.fast = true; for (let i = 0; i < 200 && RP.Yards.busy; i++) { __RP__.sim(1); await new Promise(q => setTimeout(q, 15)); } });
ok('no wedding on an ordinary day', await ev(() => !RP.Wedding.on));
const steps = await ev(() => RP.missions.list['wedding-cake'].steps.map(s => s.id)); log(steps.join(' '));
let r = await ev(async () => { RP.Run.start('wedding-cake', 1); __RP__.sim(30); await new Promise(q => setTimeout(q, 50)); return { on: RP.Wedding.on, solid: !!(RP.Wedding.L && RP.Wedding.L.on), cake: !!RP.Wedding.cake, step: RP.Run.cur.step }; });
log(JSON.stringify(r)); ok('it is set up when the cake is carried in', r.on && r.solid && !r.cake && r.step === 1);
// every place the mission puts somebody is free, for a person 0.3 m round, and can be walked away from
r = await ev(() => { const A = RP.PLACES.washingtonArch, P = { door: [0, 0], cole: [0, 30], philippa: [1.4, 30], third: [2.8, 32], cake: [4, 34], guest: [5, 37], mara: [6, 20], mic: [-3, 28], lock: [3, 31] }, bad = []; for (let i = 0; i < 22; i++) P['g' + i] = [-9 + (i % 8) * 2.5, 38.4 + (i >> 3) * 1.4];
  for (const k in P) { const p = new THREE.Vector3(A.x + P[k][0], 0.17, A.z + P[k][1]), q = p.clone(); if (RP.W.blocked(p.x, 0.17, p.z, 0.3, 1.8)) bad.push(k); } return { bad, table: !!RP.W.blocked(A.x + 3.5, 0.17, A.z + 32.95, 0.3, 1.8) }; });
log(JSON.stringify(r)); ok('nobody stands in the furniture', !r.bad.length && r.table);
r = await ev(() => { RP.emit('mission', 'wedding-cake', 'step', 2); return !!RP.Wedding.cake; }); ok('the cake is on the table for the speech', r);
r = await ev(async () => { RP.Run.fail('test'); RP.Run.retry(); __RP__.sim(30); return { on: RP.Wedding.on, chairs: RP.Yard.lots.wedding != null }; }); log(JSON.stringify(r)); ok('a retry finds it as it was', r.on && r.chairs);
r = await ev(async () => { await __RP__.go(584, 3085, 0); __RP__.sim(30); RP.Run.quit(); __RP__.sim(60); const near = RP.Wedding.on; await __RP__.go(1746, 3500, 0); __RP__.sim(60); return { near, after: RP.Wedding.on, left: Object.keys(RP.Yard.lots).filter(k => /^wedding/.test(k)) }; });
log(JSON.stringify(r)); ok('it stays while you are there and is cleared away when you have gone', r.near && !r.after && !r.left.length);
