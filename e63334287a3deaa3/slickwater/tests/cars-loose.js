// Bumpers and bonnets that hang and fall off (OUT=… node tests/play.js tests/cars-loose.js; KIND=saloon; Q=low)
const kind = process.env.KIND || 'saloon';
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Clock.set(13); // the middle lane of the widest avenue nearby: no parked cars beside it
  const e = RP.Roads.near(-40, 700, 420).map(o => o.e).filter(e => e.ok && e.L > 70 && e.f.length + e.r.length > 2 && e.kind === 'street').sort((a, b) => (b.f.length + b.r.length) - (a.f.length + a.r.length))[0], A = e.f.length > e.r.length ? e.f : e.r, off = A[A.length >> 1], q = RP.Roads.at(e, e.L / 2, off), t = RP.Roads.snap(q.x, q.z, null, 6); await __RP__.go(q.x - 3.2 * Math.cos(t.yaw), q.z + 3.2 * Math.sin(t.yaw), 0); window.S0q = { x: q.x, y: t.y, z: q.z, yaw: t.yaw }; __RP__.sim(40); });
await ev(kind => {
  const V = RP.Vehicles, s = window.S0q, c = Math.cos(s.yaw), n = Math.sin(s.yaw); RP.Traffic.density = 0; RP.Traffic.clear(); V.list.slice().forEach(v => { if (!v.keep && Math.hypot(v.pos.x - s.x, v.pos.z - s.z) < 60) V.remove(v); });
  window.S0 = s; window.eye = (dx, y, dz, ty, tz) => { window.E = [s.x + dx * c + dz * n, s.y + y, s.z - dx * n + dz * c, s.x + (tz || 0) * n, s.y + (ty || 0.6), s.z + (tz || 0) * c]; };
  RP.sys.add('eye', { order: 41.9, frame() { if (!window.E) return; const c = RP.R.camera; c.position.set(E[0], E[1], E[2]); c.lookAt(E[3], E[4], E[5]); c.fov = 40; c.updateProjectionMatrix(); } });
  window.go = n => { RP._noDraw = true; __RP__.step(Math.max(0, n - 2)); RP._noDraw = false; __RP__.step(2); };
  window.put = () => { const v = window.car && window.car.h ? window.car : V.spawn(kind, s.x, s.z, s.yaw, '#8d1b1c', s.y); v.keep = true; window.car = v; V.mend(v); V.place(v, s.x, s.y, s.z, s.yaw, 0); return v; }; put();
}, kind);
const step = n => ev(n => { go(n); }, n);
await ev(() => { eye(2.6, 1.7, 5.4, 0.6, 0.6); }); await step(20); await shot('loose_' + kind + '_whole');
// hanging: a bumper at one end, the bonnet up
let r = await ev(() => { const L = RP.Loose, v = car; L.off(v, 1, false, 1); L.off(v, 4, false, 1); go(60); return { n: L.list.length, a: L.list.map(o => [o.w, +o.a.toFixed(2)]), bits: v.bits >> 10 }; });
log(JSON.stringify(r)); ok('two parts hang on the car', r.n === 2 && r.bits === 5 && r.a.every(a => a[1] > 0.04)); await shot('loose_' + kind + '_hang');
r = await ev(() => { const L = RP.Loose; L.off(car, 1, true); L.off(car, 4, true); go(20); const up = L.list.map(o => +o.pos.y.toFixed(2)); return { up }; }); await shot('loose_' + kind + '_fly');
r = await ev(() => { const L = RP.Loose; go(240); return L.list.map(o => ({ w: o.w, y: +(o.pos.y - S0.y).toFixed(2), d: +Math.hypot(o.pos.x - car.pos.x, o.pos.z - car.pos.z).toFixed(1), nap: +o.nap.toFixed(1), v: +o.vel.length().toFixed(2) })); });
log(JSON.stringify(r)); ok('they lie still on the road', r.length === 2 && r.every(o => o.y > 0 && o.y < 0.6 && o.nap > 0.3)); await shot('loose_' + kind + '_gone');
await ev(() => { eye(-2.2, 2.3, 4.2, 0.6, 1.7); }); await step(3); await shot('loose_' + kind + '_engine');
await ev(() => { RP.Loose.off(car, 2, false, -1); eye(-2.6, 1.5, -5.6, 0.6, -0.6); }); await step(60); await shot('loose_' + kind + '_rear');
// a part in the road is knocked along by who drives over it; mended, the car is whole
r = await ev(() => { const L = RP.Loose, o = L.list.find(o => !o.v), v = car, V = RP.Vehicles; const y = Math.atan2(o.pos.x - v.pos.x, o.pos.z - v.pos.z); V.place(v, o.pos.x - Math.sin(S0.yaw) * 8, S0.y, o.pos.z - Math.cos(S0.yaw) * 8, S0.yaw, 12); const x = o.pos.x, z = o.pos.z; go(90); return +Math.hypot(o.pos.x - x, o.pos.z - z).toFixed(1); });
ok('a car knocks it along, ' + r + ' m', r > 1);
r = await ev(() => { RP.Vehicles.mend(car); return [RP.Loose.list.filter(o => o.v === car).length, car.bits]; }); ok('mended: nothing hangs, nothing missing', r[0] === 0 && r[1] === 0);
// real crashes: into a wall that does not give, at 30, 45, 65 and 90 km/h
r = await ev(() => { const V = RP.Vehicles, out = []; for (const k of [30, 45, 65, 90]) { RP.Loose.clear(); put(); const v = put(), w = RP.W.addBox({ x: S0.x + Math.sin(S0.yaw) * 12, z: S0.z + Math.cos(S0.yaw) * 12, hx: 5, hz: 0.5, yaw: S0.yaw, y0: S0.y - 1, y1: S0.y + 4, mat: 'stone', kind: 'test' }); V.place(v, S0.x, S0.y, S0.z, S0.yaw, k / 3.6); go(150); const L = RP.Loose.list; out.push([k, 'hp', Math.round(v.hp), 'gone', v.bits >> 10, 'hang', L.filter(o => o.v).map(o => o.w).join('+') || '-', 'loose', L.filter(o => !o.v).map(o => o.w).join('+') || '-'].join(' ')); RP.W.drop(w); } return out; });
log(r.join('\n')); ok('nothing at 30, something at 45 and more', /gone 0 /.test(r[0]) && r.slice(1).every(q => !/gone 0 /.test(q)));
await ev(() => { eye(3.6, 1.9, 13, 0.6, 7); }); await step(3); await shot('loose_' + kind + '_crash');
log(JSON.stringify(await ev(() => [car.num, car.h.num, car.h.lvl, RP.R.qname])));
ok('the pool gets its places back', await ev(() => { const n = RP.Cars.left(), k = RP.Loose.list.length; RP.Loose.clear(); return RP.Cars.left() === n + 2 * k; }));
