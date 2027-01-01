// Getting into and out of cars (js/board.js). Run: node tests/play.js tests/board-check.js
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Events.off = true; await __RP__.go(-549, 3164, 0); __RP__.sim(30); });
await p.waitForTimeout(3000);
const go = (kind, side, gas) => ev(([kind, side, gas]) => {
  const P = RP.G.player, s = RP.Roads.snap(P.pos.x, P.pos.z), V = RP.Vehicles; RP.Parked.clearAt(s.x, s.z, 16); const v = V.spawn(kind, s.x, s.z, s.yaw, '#7d2a24', P.pos.y); v.keep = true; __RP__.sim(20);
  const d = V.door(v, new THREE.Vector3(), side); P.pos.set(d.x, v.pos.y, d.z); P.yaw = v.yaw; P.st = 1; __RP__.sim(20); RP.Player.equip(P, 'corsa', true); __RP__.sim(10);
  // the hips as drawn, from frame to frame, in the car's own frame while in it
  const a = P.actor, h = new THREE.Vector3(), last = new THREE.Vector3(); let jump = 0, under = 0, busy = 0, door = 0, first = true;
  const look = (n) => { RP._noDraw = true; for (let i = 0; i < n; i++) { __RP__.step(1, 1 / 60); if (RP.Board.busy(a)) busy++; const D = RP.Board.door(v); if (D) door = Math.max(door, D.open); a.bones.pelvis.getWorldPosition(h); const q = v.rpos || v.pos; h.x -= q.x; h.z -= q.z; h.y -= q.y; if (!first) jump = Math.max(jump, h.distanceTo(last)); first = false; last.copy(h); ['l', 'r'].forEach(f => { const y = a.bones['ball_' + f].getWorldPosition(new THREE.Vector3()).y - q.y; under = Math.min(under, y); }); } RP._noDraw = false; };
  look(2); const got = V.enter(P, v); if (gas) __RP__.move(0, 1); look(80); __RP__.move(0, 0); const inn = { got, state: P.state, jump: +jump.toFixed(3), under: +under.toFixed(3), busy, door: +door.toFixed(2), v: +v.v.toFixed(1), left: RP.Board.list.length };
  v.vx = v.vz = 0; v.v = 0; __RP__.sim(90); jump = 0; under = 0; busy = 0; first = true; look(2); V.exit(P); look(60); const out = { state: P.state, jump: +jump.toFixed(3), under: +under.toFixed(3), busy, left: RP.Board.list.length, gun: !a.held || a.held.visible }; V.remove(v); __RP__.sim(20); return { inn, out };
}, [kind, side, gas]);
for (const [k, side, gas] of [['saloon', 1], ['saloon', -1], ['saloon', 1, 1], ['suv', 1], ['garbage', 1], ['motorbike', 1]]) {
  const r = await go(k, side, gas), n = k + (side < 0 ? ', other side' : '') + (gas ? ', driving off at once' : ''); log(n, JSON.stringify(r)); const two = k === 'motorbike';
  ok(n + ': in and out', r.inn.got && r.inn.state === 'drive' && r.out.state === 'move' && !r.inn.left && !r.out.left && r.out.gun);
  if (two) ok(n + ': left alone', !r.inn.busy && !r.out.busy); else { ok(n + ': the body goes there, it does not jump', r.inn.busy > 15 && r.inn.jump < 0.12 && r.out.jump < 0.12); ok(n + ': no foot in the road', r.inn.under > -0.06 && r.out.under > -0.06); ok(n + ': the door is told to open', r.inn.door > 0.9); }
}
