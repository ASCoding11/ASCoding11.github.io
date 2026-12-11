/* Checks for js/traffic.js. Run: python3 -m http.server 8813 (repo root), then node tests/traffic-check.js
   Exit code 1 on any failure. FAKE=1 uses a stand-in for vehicle.js. SECS=180 is the simulated time per camera speed.

   1. Over SECS simulated seconds with the camera going round the roads at 0, 12 and 35 m/s:
      counts never pass the caps; nothing appears in view closer than spawnSeen, or out of view closer than
      spawnUnseen (the test's own projection of the point through the camera, not traffic.js's word for it); nothing
      is removed in view closer than despawnSeen, or sooner than `grace` s after it left the view; rail cars never
      overlap (oriented boxes); nobody passes a stop line on red; cars face along their lane; traffic keeps moving
      (mean speed, crossroads passed, nobody still for 30 s).
   2. Reactions: bumped, hit hard (physics for a second, then fleeing), a siren behind, a blocker in the lane, the
      player taking a car (with vehicle.js), clearNear, the Low cap. */
const { open } = require('./traffic-lib.js');
const SECS = +(process.env.SECS || 180);
const fails = [];
const ok = (cond, msg) => { console.log((cond ? '  ok   ' : '  FAIL ') + msg); if (!cond) fails.push(msg); };

function monitor() {                                    // runs in the page
  const SW = window.SW, C = SW.city, TT = SW.TUNING.traffic, TR = SW.traffic, v3 = new THREE.Vector3();
  const M = window.M = { on: true };
  M.reset = () => Object.assign(M, { spawns: 0, despawns: 0, why: {}, viol: [], maxCars: 0, maxParked: 0, minPair: 1e9, spSum: 0, spN: 0, maxStill: 0, stillCtx: '', turns: 0, lightWaits: 0, minSeenSpawn: 1e9, minUnseenSpawn: 1e9, minSeenGone: 1e9, minUnseenGone: 1e9, minOff: 1e9, last: new Map(), still: new Map(), prev: new Map() });
  M.reset();
  const bad = (s) => { if (M.viol.length < 40) M.viol.push(SW.time.toFixed(2) + ' ' + s); };
  M.inView = (x, z) => { const cam = SW.R.camera; cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); v3.set(x, 0.8, z).project(cam); return v3.z < 1 && v3.z > -1 && v3.x > -1 && v3.x < 1; };
  const camDist = (x, z) => Math.hypot(x - SW.R.camera.position.x, z - SW.R.camera.position.z);
  SW.on('traffic:spawn', (v, i) => {
    if (!M.on) return; M.spawns++;
    const d = camDist(v.pos.x, v.pos.z), seen = M.inView(v.pos.x, v.pos.z);
    if (seen) { M.minSeenSpawn = Math.min(M.minSeenSpawn, d); if (d < TT.spawnSeen - 0.01) bad('spawn in view at ' + d.toFixed(1) + ' m'); }
    else { M.minUnseenSpawn = Math.min(M.minUnseenSpawn, d); if (d < TT.spawnUnseen - 0.01) bad('spawn out of view at ' + d.toFixed(1) + ' m'); }
    const gap = i.parked ? 2.5 : 12;
    for (const o of SW.vehicles.list) if (o !== v && Math.hypot(o.pos.x - v.pos.x, o.pos.z - v.pos.z) < gap) bad('spawn ' + Math.hypot(o.pos.x - v.pos.x, o.pos.z - v.pos.z).toFixed(1) + ' m from another vehicle');
    M.last.set(v, SW.time);
  });
  SW.on('traffic:despawn', (v, i) => {
    if (!M.on) return; M.why[i.why] = (M.why[i.why] || 0) + 1;
    if (i.why === 'reset' || i.why === 'clear' || i.why === 'taken') return;
    M.despawns++;
    const d = camDist(v.pos.x, v.pos.z), seen = M.inView(v.pos.x, v.pos.z), off = SW.time - (M.last.has(v) ? M.last.get(v) : -99);
    if (seen) { M.minSeenGone = Math.min(M.minSeenGone, d); if (d < TT.despawnSeen - 0.01) bad('removed in view at ' + d.toFixed(1) + ' m (' + i.why + ')'); }
    else {
      M.minUnseenGone = Math.min(M.minUnseenGone, d); M.minOff = Math.min(M.minOff, off);
      if (d < (i.why === 'stuck' ? TT.spawnUnseen : TT.despawnUnseen) - 0.01) bad('removed out of view at ' + d.toFixed(1) + ' m (' + i.why + ')');
      if (off < TT.grace - 0.04) bad('removed ' + off.toFixed(2) + ' s after leaving view (' + i.why + ')');
    }
    M.last.delete(v); M.still.delete(v); M.prev.delete(v);
  });
  const corners = (v, out) => { const s = Math.sin(v.yaw), c = Math.cos(v.yaw), hl = v.length / 2 - 0.03, hw = v.width / 2 - 0.03; let k = 0; for (const a of [-1, 1]) for (const b of [-1, 1]) { out[k++] = v.pos.x + s * hl * a - c * hw * b; out[k++] = v.pos.z + c * hl * a + s * hw * b; } return out; };
  const ca = [], cb = [];
  const overlap = (a, b) => {                           // separating axes of two oriented boxes
    corners(a, ca); corners(b, cb);
    for (const v of [a, b]) for (const ax of [[Math.sin(v.yaw), Math.cos(v.yaw)], [-Math.cos(v.yaw), Math.sin(v.yaw)]]) {
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      for (let k = 0; k < 8; k += 2) { const p = ca[k] * ax[0] + ca[k + 1] * ax[1], q = cb[k] * ax[0] + cb[k + 1] * ax[1]; a0 = Math.min(a0, p); a1 = Math.max(a1, p); b0 = Math.min(b0, q); b1 = Math.max(b1, q); }
      if (a1 <= b0 || b1 <= a0) return false;
    }
    return true;
  };
  M.after = () => {                                      // call after every step
    const cap = SW.low ? SW.TUNING.budget.carsLow : SW.TUNING.budget.cars, L = SW.vehicles.list, rail = [];
    let amb = 0, park = 0;
    for (const v of L) {
      const c = v._tr; if (!c) continue;
      if (M.inView(v.pos.x, v.pos.z)) M.last.set(v, SW.time);
      if (c.parked) { park++; continue; }
      amb++;
      if (v.sim === 'rail') rail.push(v);
      M.spSum += Math.abs(v.speed); M.spN++;
      const st = Math.abs(v.speed) < 0.2 ? (M.still.get(v) || 0) + 1 / 60 : 0; M.still.set(v, st);
      if (st > M.maxStill) { M.maxStill = st; M.stillCtx = 'wait=' + c.wait + ' edge=' + c.e.id + ' s=' + c.s.toFixed(1) + ' turn=' + c.turn + ' st=' + c.st + ' at ' + v.pos.x.toFixed(0) + ',' + v.pos.z.toFixed(0); }
      if (c.wait === 1 && Math.abs(v.speed) < 0.2) M.lightWaits++;
      const p = M.prev.get(v), line = c.e.len - 9, front = c.turn ? 1e9 : c.s + c.hl;
      if (p && p.e === c.e && !p.turn && p.front <= line + 0.02 && front > line + 0.06 && c.fleeT <= 0 && C.light(c.e, SW.time) === 'red') bad('passed a red light, edge ' + c.e.id);
      if (p && p.turn && !c.turn) M.turns++;
      if (!p) M.prev.set(v, { e: c.e, turn: c.turn, front: front }); else { p.e = c.e; p.turn = c.turn; p.front = front; }
      if (v.sim === 'rail' && !c.turn && Math.abs(c.lat) < 0.02 && c.ox === 0 && c.oz === 0 && v.speed > 2 && c.s > 14 && Math.abs(SW.angDiff(v.yaw, c.e.yaw)) > 0.12) bad('car ' + v.id + ' is not facing along its lane: off by ' + SW.angDiff(v.yaw, c.e.yaw).toFixed(2));
      if (v.sim === 'rail' && !c.turn && c.ox === 0 && c.oz === 0 && C.surface(v.pos.x, v.pos.z) !== 'road') bad('car ' + v.id + ' is off the road');
    }
    M.maxCars = Math.max(M.maxCars, amb, TR.count); M.maxParked = Math.max(M.maxParked, park, TR.parked);
    if (amb > cap || TR.count > cap) bad('ambient cars ' + amb + ' over the cap ' + cap);
    if (park > 10) bad('parked cars ' + park + ' over 10');
    for (let i = 0; i < rail.length; i++) for (let j = i + 1; j < rail.length; j++) {
      const a = rail[i], b = rail[j], d = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
      if (d < M.minPair) M.minPair = d;
      if (d < 6 && overlap(a, b)) bad('cars ' + a.id + ' and ' + b.id + ' overlap, centres ' + d.toFixed(2) + ' m apart at ' + a.pos.x.toFixed(0) + ',' + a.pos.z.toFixed(0));
    }
  };
  M.run = (n) => { for (let k = 0; k < n; k++) { T.step(); M.after(); } };
  M.report = () => ({ spawns: M.spawns, despawns: M.despawns, why: M.why, viol: M.viol, maxCars: M.maxCars, maxParked: M.maxParked, minPair: M.minPair, meanSpeed: M.spSum / Math.max(1, M.spN), maxStill: M.maxStill, stillCtx: M.stillCtx, turns: M.turns, lightWaits: M.lightWaits,
    minSeenSpawn: M.minSeenSpawn, minUnseenSpawn: M.minUnseenSpawn, minSeenGone: M.minSeenGone, minUnseenGone: M.minUnseenGone, minOff: M.minOff, cars: TR.count, parked: TR.parked, errors: SW.errors.slice(), ms: T.stepMs });
}

(async () => {
  const { browser, page, errs, fake } = await open({});
  console.log('vehicle.js: ' + (fake ? 'FAKE stand-in' : 'real'));
  await page.evaluate(monitor);
  await page.evaluate(() => T.noDraw(true));

  // ---- 1. the long runs
  for (const speed of [0, 12, 35]) {
    await page.evaluate((sp) => { M.on = false; T.view(sp); __sw.start(); M.reset(); M.on = true; for (const k in T.stepMs) { T.stepMs[k].ms = 0; T.stepMs[k].n = 0; T.stepMs[k].max = 0; } }, speed);
    for (let done = 0; done < SECS * 60; done += 600) await page.evaluate((n) => M.run(n), Math.min(600, SECS * 60 - done));
    const r = await page.evaluate(() => M.report());
    const t = r.ms.traffic;
    console.log('\ncamera at ' + speed + ' m/s, ' + SECS + ' s: spawns ' + r.spawns + ', removals ' + r.despawns + ' ' + JSON.stringify(r.why) + ', most cars ' + r.maxCars + ', most parked ' + r.maxParked + ', now ' + r.cars + '+' + r.parked +
      '\n  nearest spawn in view ' + r.minSeenSpawn.toFixed(1) + ' m, out of view ' + r.minUnseenSpawn.toFixed(1) + ' m; nearest removal in view ' + r.minSeenGone.toFixed(1) + ' m, out of view ' + r.minUnseenGone.toFixed(1) + ' m; shortest time out of view before removal ' + r.minOff.toFixed(2) + ' s' +
      '\n  closest two rail cars ' + r.minPair.toFixed(2) + ' m; mean speed ' + r.meanSpeed.toFixed(2) + ' m/s; crossroads passed ' + r.turns + '; car-steps waiting at a light ' + r.lightWaits + '; longest still ' + r.maxStill.toFixed(1) + ' s (' + r.stillCtx + ')' +
      '\n  traffic step ' + (t.ms / t.n * 1000).toFixed(1) + ' us mean, ' + (t.max * 1000).toFixed(0) + ' us worst' + (r.ms.vehicles ? '; vehicles step ' + (r.ms.vehicles.ms / r.ms.vehicles.n * 1000).toFixed(1) + ' us mean' : ''));
    r.viol.forEach((v) => console.log('    ! ' + v));
    ok(r.viol.length === 0, speed + ' m/s: no rule broken (' + r.viol.length + ' violations)');
    ok(r.maxCars <= 18 && r.maxParked <= 10, speed + ' m/s: caps held (' + r.maxCars + ' cars, ' + r.maxParked + ' parked)');
    ok(r.maxCars >= 8, speed + ' m/s: the streets fill (' + r.maxCars + ' cars at most)');
    ok(r.spawns > 10 && (speed === 0 || r.despawns > 10), speed + ' m/s: cars come and go');
    ok(r.meanSpeed > 3, speed + ' m/s: traffic keeps moving (mean ' + r.meanSpeed.toFixed(2) + ' m/s)');
    ok(r.turns > (speed ? 4 : 30) * SECS / 180, speed + ' m/s: cars get through crossroads (' + r.turns + ')');
    ok(r.lightWaits > 60, speed + ' m/s: cars wait at red lights');
    ok(r.maxStill < 30, speed + ' m/s: no car still for 30 s (longest ' + r.maxStill.toFixed(1) + ' s)');
    ok(r.errors.length === 0, speed + ' m/s: no system errors ' + JSON.stringify(r.errors).slice(0, 300));
  }

  // ---- 2. reactions
  console.log('\nreactions');
  const setup = () => page.evaluate(() => { M.on = false; T.view(0); __sw.start(); M.reset(); for (let k = 0; k < 240; k++) T.step(); });
  /* a car in plain view, early on its lane, at speed, coming toward the camera (so it stays around) */
  const pickCar = `(() => { const cam = SW.R.camera.position; for (const c of SW.traffic.cars) { const v = c.veh, d = Math.hypot(v.pos.x - cam.x, v.pos.z - cam.z); if (c.turn || c.st !== 0 || c.s < 12 || c.s > 26 || v.speed < 6 || d > 110 || d < 25 || !M.inView(v.pos.x, v.pos.z) || (v.pos.x - cam.x) * c.e.dx + (v.pos.z - cam.z) * c.e.dz > 0) continue; return c; } return null; })()`;
  const until = (expr, steps) => page.evaluate(([e, n]) => { const f = new Function('return (' + e + ')'); for (let k = 0; k < n; k++) { if (f()) return k; T.step(); } return f() ? n : -1; }, [expr, steps]);

  await setup(); await until(pickCar, 1200);
  let r = await page.evaluate((pick) => {
    const c = eval(pick); if (!c) return null; const v = window.car = c.veh; window.rec = c;
    SW.emit('veh:crash', { pos: { x: 0, z: 0 }, yaw: 0, sim: 'full', driver: 'player' }, v, 3);
    let stopped = -1, again = -1;
    for (let k = 0; k < 600; k++) { T.step(); if (stopped < 0 && v.speed < 0.05) stopped = k; if (stopped >= 0 && again < 0 && v.speed > 4) again = k; }
    return { stopped, again, sim: v.sim };
  }, pickCar);
  ok(r && r.stopped >= 0 && r.stopped < 120 && r.again > r.stopped + 60, 'a bump stops the driver for a moment, then they drive on ' + JSON.stringify(r));

  await setup(); await until(pickCar, 1200);
  r = await page.evaluate((pick) => {
    const c = eval(pick); if (!c) return null; const v = c.veh, cruise = c.e.speed * c.pace;
    SW.emit('veh:crash', { pos: { x: 0, z: 0 }, yaw: 0, sim: 'full', driver: 'player' }, v, 11);
    const simAfter = v.sim, st = c.st; let backAt = -1, top = 0, fleeT = 0, jump = 0;
    for (let k = 0; k < 600; k++) { const x = v.pos.x, z = v.pos.z; T.step(); if (v.removed) break; jump = Math.max(jump, Math.hypot(v.pos.x - x, v.pos.z - z)); if (backAt < 0 && v.sim === 'rail') { backAt = k; fleeT = c.fleeT; } if (backAt >= 0) top = Math.max(top, v.speed); }
    return { simAfter, st, backAt, top, cruise, fleeT, jump, removed: !!v.removed };
  }, pickCar);
  ok(r && r.simAfter === 'full' && r.st === 2 && r.backAt >= 50 && r.backAt <= 70, 'a hard hit hands the car to physics for about a second ' + JSON.stringify(r));
  ok(r && r.fleeT > 14 && r.top > r.cruise * 1.3, 'then the driver flees fast (top ' + (r && r.top.toFixed(1)) + ' m/s against a cruise of ' + (r && r.cruise.toFixed(1)) + ')');
  ok(r && r.jump < 1, 'with no jump when the rails take over again (largest step ' + (r && r.jump.toFixed(2)) + ' m)');

  await setup(); await until(pickCar, 1200);
  r = await page.evaluate((pick) => {
    const c = eval(pick); if (!c) return null; const v = c.veh, before = v.speed;
    const pat = SW.vehicles.spawn('cruiser', v.pos.x - Math.sin(v.yaw) * 14, v.pos.z - Math.cos(v.yaw) * 14, v.yaw, { driver: 'patrol', sim: 'rail', owner: 'test' });
    pat.siren = true; let lat = 0, low = 99;
    for (let k = 0; k < 300; k++) { pat.pos.x = v.pos.x - Math.sin(v.yaw) * 14; pat.pos.z = v.pos.z - Math.cos(v.yaw) * 14; pat.yaw = v.yaw; pat.speed = 8; T.step(); if (c.turn || c.s > c.e.len - 32) break; lat = Math.max(lat, c.lat); low = Math.min(low, v.speed); }
    SW.vehicles.remove(pat);
    return { before, lat, low, surface: SW.city.surface(v.pos.x, v.pos.z) };
  }, pickCar);
  ok(r && r.lat > 1.2 && r.low < r.before * 0.6 && r.surface === 'road', 'a siren close behind: pulls to the right and slows ' + JSON.stringify(r));

  await setup(); await until(pickCar, 1200);
  r = await page.evaluate((pick) => {
    const c = eval(pick); if (!c) return null; const v = c.veh, e = c.e, bs = c.s + 26, p = SW.city.lanePos(e, bs, {});
    for (const o of SW.traffic.cars.slice()) if (o !== c && Math.hypot(o.veh.pos.x - p.x, o.veh.pos.z - p.z) < 12) SW.traffic.clearNear(o.veh.pos.x, o.veh.pos.z, 1);
    const blk = SW.vehicles.spawn('sedan', p.x, p.z, e.yaw, { driver: null, sim: 'parked', owner: 'test' });
    let stoppedAt = -1, minGap = 99, passedAt = -1, honk = false, maxLat = 0;
    for (let k = 0; k < 2400 && !v.removed; k++) {
      T.step();
      if (c.e === e && !c.turn) { minGap = Math.min(minGap, bs - c.s - v.length / 2 - blk.length / 2); maxLat = Math.min(maxLat, c.lat); }
      if (stoppedAt < 0 && v.speed < 0.05) stoppedAt = k;
      if (v.honk > 0) honk = true;
      if (c.e !== e || c.s > bs + 8) { passedAt = k; break; }
    }
    const res = { stoppedAt, minGap: Math.abs(maxLat) > 1 ? 'passing' : minGap, passedAt, honk, maxLat, removed: !!v.removed };
    SW.vehicles.remove(blk); return res;
  }, pickCar);
  ok(r && r.stoppedAt >= 0 && r.honk, 'a blocker in the lane: stops short of it and honks ' + JSON.stringify(r));
  ok(r && r.passedAt > 0 && r.maxLat < -2.5, 'then pulls round it (after ' + (r && (r.passedAt / 60).toFixed(1)) + ' s)');

  await setup();
  r = await page.evaluate(() => { const n = SW.traffic.count + SW.traffic.parked, c = SW.traffic.cars[0].veh; SW.traffic.clearNear(c.pos.x, c.pos.z, 30); return { before: n, after: SW.traffic.count + SW.traffic.parked, listed: SW.vehicles.list.filter((v) => v._tr).length }; });
  ok(r.after < r.before && r.after === r.listed, 'clearNear removes our cars near a point ' + JSON.stringify(r));

  if (!fake) {
    await setup(); await until(pickCar, 1200);
    r = await page.evaluate((pick) => {
      const c = eval(pick); if (!c || !SW.player) return null; const v = c.veh, n = SW.traffic.count, peds = SW.peds.list.length;
      T.playerFollows = false; SW.player.pos.x = v.pos.x + 2; SW.player.pos.z = v.pos.z + 2; SW.player.mode = 'foot';
      const entered = SW.vehicles.enter(v);
      const out = { entered, released: !v._tr, driver: v.driver, sim: v.sim, count: SW.traffic.count, before: n, pedsAdded: SW.peds.list.length - peds, pedState: SW.peds.list.length ? SW.peds.list[SW.peds.list.length - 1].state : null };
      SW.input.set('brake', 1); for (let k = 0; k < 240; k++) T.step(); SW.input.set('brake', 0);
      out.stillThere = SW.vehicles.list.indexOf(v) >= 0; out.errors = SW.errors.slice();
      out.exited = SW.vehicles.exit(); out.adopted = !!(v._tr && v._tr.abandoned);
      T.playerFollows = true; return out;
    }, pickCar);
    ok(r && r.entered && r.released && r.count === r.before - 1 && r.stillThere, 'the player takes a car: traffic lets go of it ' + JSON.stringify(r));
    ok(r && r.pedsAdded === 1 && r.pedState === 'flee', 'and its driver is thrown out and runs');
    ok(r && r.adopted, 'a car the player leaves is traffic\'s again to clear away');
  }
  await browser.close();

  // ---- the Low cap
  const low = await open({ low: true });
  await low.page.evaluate(monitor);
  r = await low.page.evaluate(() => { T.noDraw(true); T.view(12); __sw.start(); M.reset(); M.run(3600); return Object.assign(M.report(), { low: SW.low }); });
  ok(r.low && r.maxCars <= 10 && r.maxCars >= 5 && r.maxParked <= 5 && r.viol.length === 0, 'Low quality: at most 10 cars and 5 parked (saw ' + r.maxCars + ' and ' + r.maxParked + '), ' + r.viol.length + ' violations');
  r.viol.forEach((v) => console.log('    ! ' + v));
  await low.browser.close();

  const noise = errs.filter((e) => !/fonts|ERR_|404|favicon/.test(e));
  ok(noise.length === 0, 'no console errors ' + JSON.stringify(noise).slice(0, 400));
  console.log(fails.length ? '\nFAILED: ' + fails.length : '\nall traffic checks passed');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
