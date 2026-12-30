// Getting about (node tests/play.js tests/ledge-check.js): curbs, over a car's bonnet and onto its roof, off the quay into the river and out, a scene's lock, a heavy bag
const r = await ev(async () => {
  const G = RP.G, W = RP.W, C = RP.Cam, R = __RP__, V = RP.Vehicles, f1 = n => Math.round(n * 100) / 100, out = {};
  await R.start('new'); if (RP.Run.cur) RP.Run.quit(); let p = G.player;
  const run = (x, y, n, fn) => { R.move(x, y); RP._noDraw = true; let i = 0; for (; i < n; i++) { R.step(1); if (fn && fn(i) === false) break; } RP._noDraw = false; return i; };
  const put = (x, z, yaw) => { p.pos.set(x, W.ground(x, z, 1).y, z); p.ppos = null; p.yaw = C.yaw = yaw; p.speed = 0; p.state = 'move'; run(0, 0, 10); };
  // a curb: across a street, sidewalk to sidewalk. The feet go down and up; the picture must not jolt
  const e = RP.Roads.E.filter(e => e.kind === 'street' && e.L > 200 && e.w > 9 && !e.Y).sort((a, b) => Math.hypot(a.P[0] + 700, a.P[1] - 1900) - Math.hypot(b.P[0] + 700, b.P[1] - 1900))[0], q = {}; RP.Roads.at(e, 40, 0, q);
  await R.go(q.x, q.z, q.yaw); V.list.slice().forEach(v => V.remove && V.remove(v)); p = G.player; put(q.x, q.z, q.yaw + Math.PI / 2);
  // (between two parked cars, wherever there is a gap)
  for (let s0 = 40; s0 < 150; s0 += 1.5) { RP.Roads.at(e, s0, 0, q); const c = Math.sin(q.yaw + Math.PI / 2), d = Math.cos(q.yaw + Math.PI / 2); let free = true; for (let k = 0; k < 9 && free; k += 0.5) if (W.blocked(q.x + c * k, W.ground(q.x + c * k, q.z + d * k, 1).y + 0.3, q.z + d * k, 0.45, 1.2)) free = false; if (free) { put(q.x, q.z, q.yaw + Math.PI / 2); out.gap = s0; break; } }
  let lc = null, jolt = 0, ys = []; run(0, 1, 100, () => { const y = RP.R.camera.position.y; if (lc != null) jolt = Math.max(jolt, Math.abs(y - lc)); lc = y; ys.push(p.pos.y); }); out.curb = f1(Math.max(...ys) - Math.min(...ys)); out.curbJolt = Math.round(jolt * 1000) / 1000;
  // a car: over the bonnet from the side, up on the roof from its middle
  put(q.x, q.z, q.yaw); const v = V.spawn(V.TYPES.saloon ? 'saloon' : Object.keys(V.TYPES)[0], q.x + Math.sin(q.yaw) * 6, q.z + Math.cos(q.yaw) * 6, q.yaw); run(0, 0, 3);
  const at = (lz, side) => [v.pos.x + Math.sin(v.yaw) * lz + Math.cos(v.yaw) * side, v.pos.z + Math.cos(v.yaw) * lz - Math.sin(v.yaw) * side], loc = () => W.toLocal(v.box, p.pos.x, p.pos.z, {});
  let a = at(1.6, 1.5); put(a[0], a[1], v.yaw - Math.PI / 2); R.press('jump', true); run(0, 1, 3); R.press('jump', false); out.bonnetState = p.state; run(0, 1, 3); run(0, 0, 75); out.bonnetX = f1(loc().x);
  a = at(-0.2, 1.4); put(a[0], a[1], v.yaw - Math.PI / 2); R.press('jump', true); run(0, 1, 3); R.press('jump', false); run(0, 0, 80); out.roofY = f1(p.pos.y - v.pos.y);
  // from the roof down the windscreen onto the bonnet: the feet follow the car
  p.yaw = C.yaw = v.yaw; run(0, 1, 34, () => loc().z < 1.5); run(0, 0, 20); out.hoodY = f1(p.pos.y - v.pos.y);
  // shots: over the bonnet, into the cabin
  const ray = lz => { const s = at(lz, 3), d = [-Math.cos(v.yaw), Math.sin(v.yaw)], h = W.ray(s[0], v.pos.y + 1.2, s[1], d[0], 0, d[1], 6); return h && h.box === v.box; }; out.shotOverBonnet = !ray(1.7); out.shotCabin = ray(-0.2);
  // a scene's lock, then a bag of 14 kg
  put(q.x, q.z, q.yaw + Math.PI); p.locked = true; const b = p.pos.clone(); run(0, 1, 30); out.locked = f1(p.pos.distanceTo(b)); p.locked = false; p.load = 14; run(0, 1, 60); out.loadSpeed = f1(p.speed); p.load = 0;
  // the river: from the quay at Pier 36, in, and out again. Look for deep water near
  await R.go(2667, 4641, Math.PI / 2); p = G.player; let quay = null;
  for (let d = 5; d < 400 && !quay; d += 1) for (const yw of [Math.PI / 2, 1.2, 1.9, 0.8]) { const x = 2667 + Math.sin(yw) * d, z = 4641 + Math.cos(yw) * d; if (W.terrainH(x, z) < W.water - 1.5 && RP.City.at(x, z)) { quay = { x: 2667 + Math.sin(yw) * (d - 3), z: 4641 + Math.cos(yw) * (d - 3), yaw: yw }; break; } }
  out.quay = quay && { x: f1(quay.x), z: f1(quay.z), yaw: quay.yaw }; if (!quay) return out; await R.go(quay.x, quay.z, quay.yaw); p = G.player; put(quay.x, quay.z, quay.yaw); out.quayTop = f1(p.pos.y - W.water);
  out.intoWater = run(0, 1, 400, () => p.state !== 'swim'); out.swims = p.state === 'swim'; run(0, 1, 60); p.yaw = C.yaw = quay.yaw + Math.PI; out.toQuay = run(0, 1, 700, () => p.state === 'swim'); out.outState = p.state; run(0, 0, 45); G.snap = 1; return out;
});
log(JSON.stringify(r)); await shot('climb');
const r2 = await ev(() => { const p = RP.G.player; __RP__.sim(80); return { state: p.state, y: p.pos.y, cam: RP.R.camera.position.distanceTo(p.pos) }; }); log(JSON.stringify(r2)); await shot('out');
ok('a curb goes by without a jolt', r.curb >= 0.1 && r.curbJolt < 0.04); ok('over the bonnet', r.bonnetState === 'vault' && r.bonnetX < -0.9); ok('onto the roof', r.roofY > 1.3); ok('down onto the bonnet', r.hoodY > 0.7 && r.hoodY < 1.1);
ok('shots pass over the bonnet, not through the cabin', r.shotOverBonnet && r.shotCabin); ok('a scene holds the player', r.locked === 0); ok('a heavy bag slows', r.loadSpeed > 2.4 && r.loadSpeed < 3.4);
ok('into the river', r.swims); ok('and out of it', r2.state === 'move' && r2.y > -0.5);
