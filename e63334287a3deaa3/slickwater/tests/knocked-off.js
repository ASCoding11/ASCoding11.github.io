// a delivery rider hit by a car: they fly the way they were pushed, the bike falls over to that side and lies there, and stands up again when you get on it.
// node tests/play.js tests/knocked-off.js (OUT= for pictures)
await ev(async () => {
  await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const p = RP.G.player; if (p.vehicle) RP.Vehicles.exit(p); RP.Clock.set(13); RP.Weather.set('clear', 0);
  for (let i = 0; i < 240 && !(RP.Cars.has('ebike') && RP.Cars.has('saloon')); i++) { if (!i) { RP.sys.need('car:ebike'); RP.sys.need('car:saloon'); } await new Promise(r => setTimeout(r, 250)); __RP__.sim(1); }
  const see = { frame() { const v = window.__at; if (!v) return; const c = RP.R.camera; c.position.set(v[0], v[1], v[2]); c.fov = 45; c.updateProjectionMatrix(); c.lookAt(v[3], v[4], v[5]); c.updateMatrixWorld(); } };
  [3, 28, 41.5].forEach((o, i) => RP.sys.add('see' + i, { order: o, frame: see.frame })); await __RP__.go(-330, 400, 0);
  const down = RP.Peds.down; RP.Peds.down = function (m) { window.__m = m; return down.apply(this, arguments); };
});
// (the game's clock stands still until the streets around the player are there)
const ready = async () => { for (let i = 0, t0 = await ev(() => RP.G.time); i < 60; i++) { await ev(() => __RP__.step(6)); if (await ev(() => RP.G.time) > t0 + 0.05) break; await p.waitForTimeout(1000); } };
await ready();
let last = null;
for (const [name, side, speed] of [['from the left', -1, 6], ['from the right', 1, 6], ['from behind', 0, 11]]) {
  // (up to four riders are looked at: when nobody comes by with room for the car beside them, there is nothing to hit yet and the player goes to the next one)
  let got = null;
  for (let go = 0; go < 4 && !got; go++) {
  const near = await ev(() => {
    const C = RP.Couriers, P = RP.G.player; let r = null; const seen = window.__seen = window.__seen || new Set(); for (let i = 0; i < 80 && !(r = C.list.find(r => r.sp > 3.5 && !r.link && !r.why && !seen.has(r)) || C.list.find(r => r.sp > 3.5 && !r.link && !r.why)); i++) __RP__.sim(15); if (!r) return false; seen.add(r);
    P.pos.set(r.v.pos.x - Math.sin(r.v.yaw) * 6, r.v.pos.y, r.v.pos.z - Math.cos(r.v.yaw) * 6); return true;
  }); if (near) await ready();
  // the car starts beside the rider and keeps up with them on its way in, with nobody at the wheel; the player stands close by (people far from the player are taken off the street)
  got = await ev(([side, speed]) => {
    const C = RP.Couriers, V = RP.Vehicles, P = RP.G.player.pos, W = RP.W, near = [];
    // (nothing may stand where the car starts, a parked car above all: that would shove it round before it gets to the rider)
    const room = v => { if (!side) return true; const c = Math.cos(v.yaw) * side, s = -Math.sin(v.yaw) * side, tr = RP.Parcels.list.find(o => o.v === v); for (let m = 1.4; m < 6; m += 0.6) { const x = v.pos.x + c * m, z = v.pos.z + s * m; W.near(x, z, 1.3, near); for (let i = 0; i < W.nearN; i++) { const b = near[i], q = W.toLocal(b, x, z, { x: 0, z: 0 }); if (b !== v.box && !(tr && b === tr.box) && !b.nocol && b.y1 > v.pos.y + 0.35 && b.y0 < v.pos.y + 1.4 && Math.abs(q.x) < b.hx + 1.1 && Math.abs(q.z) < b.hz + 1.1) return false; } } return true; };
    let r = null; for (let i = 0; i < 120 && !(r = C.list.find(r => r.sp > 3.5 && !r.link && !r.why && Math.hypot(r.v.pos.x - P.x, r.v.pos.z - P.z) < 45 && room(r.v))); i++) __RP__.sim(15); if (!r) return null;
    const v = r.v, y = v.yaw, s = Math.sin(y), c = Math.cos(y), a = side ? 3.3 : 5, along = side ? r.sp : 0, yaw = side ? y - side * Math.PI / 2 : y;
    const x = v.pos.x + side * c * a - (side ? 0 : s * a), z = v.pos.z - side * s * a - (side ? 0 : c * a); V.list.slice().forEach(o => { if (o !== v && !o.rail && Math.hypot(o.pos.x - v.pos.x, o.pos.z - v.pos.z) < 14) V.remove(o); });
    const k = V.spawn('saloon', x, z, yaw, '#5a6470', v.pos.y), push = () => { k.vx = Math.sin(yaw) * speed + s * along; k.vz = Math.cos(yaw) * speed + c * along; }; push(); k.keep = true; window.__k = k; window.__b = v; window.__m = null;
    window.__at = [v.pos.x + s * 9 - c * 3, v.pos.y + 2.6, v.pos.z + c * 9 + s * 3, v.pos.x + s * 1.5, v.pos.y + 0.6, v.pos.z + c * 1.5]; let hit = 0, rode = null;
    for (let i = 0; i < 90 && !v.empty; i++) { push(); rode = RP.Saddle.who(v); RP._noDraw = true; __RP__.step(1); RP._noDraw = false; hit++; }
    const m = window.__m; window.__where = () => { const m = window.__m, g = m && m.actor && m.actor.rag; return g ? [g.p.pelvis.x, g.p.pelvis.z, g.p.pelvis.y] : [m.pos.x, m.pos.z, m.pos.y]; }; if (m) window.__p0 = window.__where(); __RP__.step(1); return { hit, off: v.empty, rode, now: m && m.actor && [m.actor.body, m.h && m.h.tint], same: !rode || !!(m && m.actor && m.h) && m.actor.body === rode && !m.h.tint, who: !!m, down: m && m.state, y, bike: [v.vx, v.vz], sp: r.sp };
  }, [side, speed]);
  }
  if (!got || !got.off) { ok(name + ': the rider was hit', false); log(JSON.stringify(got)); continue; }
  const tag = name.split(' ').pop(); await shot(tag + '0'); const out = [];
  for (const n of [15, 25, 80]) { out.push(await ev(n => { __RP__.sim(n); const m = window.__m, v = window.__b, A = m && m.actor, h = A && A.root ? A.root.position : m && m.pos; return { roll: +v.roll.toFixed(2), v: +Math.hypot(v.vx, v.vz).toFixed(1), at: m && [m.pos.x, m.pos.z], st: m && m.state }; }, n)); await shot(tag + (out.length)); }
  // (measured along the way the bike went before the hit: the car can spin it right round)
  const r = await ev(yaw => { const m = window.__m, v = window.__b, c = Math.cos(yaw), s = Math.sin(yaw), p0 = window.__p0, w = window.__where(), dx = w[0] - p0[0], dz = w[1] - p0[1]; return { side: +(dx * c - dz * s).toFixed(2), on: +(dx * s + dz * c).toFixed(2), roll: +v.roll.toFixed(2), wid: v.ty.wid, h: v.ty.h, y: +(v.pos.y).toFixed(2), spun: +(v.yaw - yaw).toFixed(2) }; }, got.y);
  log(name, JSON.stringify(got), JSON.stringify(out.map(o => [o.roll, o.v, o.st])), JSON.stringify(r));
  ok(name + ': they keep the clothes they rode in', got.same); ok(name + ': the rider goes away from the car', side ? r.side * -side > 0.3 : r.on > 0.3); ok(name + ': the bike lies on its side', Math.abs(r.roll) > 1 && Math.abs(r.roll) < 1.5); if (side) ok(name + ': it falls away from the car', Math.sign(r.roll) === side);
  last = true; await ev(() => { window.__at = null; RP.Vehicles.remove(window.__k); });
}
if (last) {
  const s = await ev(() => { const P = RP.G.player, v = window.__b; P.pos.set(v.pos.x - Math.cos(v.yaw) * 1.2, v.pos.y, v.pos.z + Math.sin(v.yaw) * 1.2); RP.Vehicles.enter(P, v); RP.Cam.yaw = v.yaw + 0.8; const a = v.roll; __RP__.sim(60); return { a, on: P.vehicle === v, roll: v.roll, fallen: v.fallen }; });
  await shot('ride'); ok('you get on it and it stands up', s.on && !s.fallen && Math.abs(s.roll) < 0.2); log(JSON.stringify(s));
}
