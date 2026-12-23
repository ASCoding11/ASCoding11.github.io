/* Slickwater: checks for js/heat.js (the crime-to-heat rule and the Harbor Patrol pursuit).
     node tests/heat-check.js            both passes
     node tests/heat-check.js fake       pass 1 only: heat.js alone, with the test fakes from heat-lib.js
     node tests/heat-check.js real       pass 2 only: with the real vehicle.js and player.js (and a smoke run of everything)
   Serve the repo root first: python3 -m http.server 8814   (or set BASE). Exits 1 on any failure.
   The escape rates it prints are measurements to tune by (target: level 1 roughly 40-80 %, level 2 roughly 20-60 %
   for a scripted driver at the coupe's pace); it fails only if nobody ever escapes at level 1 or a stopped car is
   not caught. */
const fs = require('fs'), path = require('path');
const { launch } = require('./heat-lib.js');
const only = process.argv[2] || 'both', SEEDS = +(process.env.SEEDS || 10);
let fails = 0;
const ok = (name, cond, detail) => { if (!cond) fails++; console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail !== undefined ? '   [' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) + ']' : '')); };
const real = (f) => { try { return fs.statSync(path.join(__dirname, '..', 'js', f)).size > 3000; } catch (e) { return false; } };

/* ---- scenarios that run the same way on the fakes and on the real files ---- */
async function chases(page, label, levels) {
  // several chases from different start points and headings; every spawn, every step's units and the zone are checked
  const r = await page.evaluate((levels) => {
    const SW = __sw.SW, ht = __ht, H = SW.heat, C = SW.city, B = SW.TUNING.budget.police; const out = { spawns: [], inBox: 0, over: 0, zoneBad: 0, maxUnits: [0, 0, 0], steps: 0, ms: 0, removes: [], errors: [], rmBad: 0 };
    const sys = SW.systems.find((s) => s.name === 'heat'), realStep = sys.step; let acc = 0, n = 0;
    sys.step = (dt) => { const t = performance.now(); realStep(dt); acc += performance.now() - t; n++; };
    const starts = [[2, 2, 0, 0], [7, 3, 1, 1.2], [4, 7, 2, -1.2], [8, 8, 3, 0], [5, 5, 0, 2.6], [1, 6, 1, 0], [6, 1, 2, 0.7], [3, 4, 3, -0.7]];
    starts.forEach((st, k) => {
      __sw.start(); ht.spawns.length = 0; ht.removes.length = 0; ht.camOff = ht.fakeVehicles ? st[3] : 0;
      ht.startBot(st[0], st[1], st[2], 100 + k, { turnP: 0.5 }); ht.run(40);
      const lvl = levels[k % levels.length]; H.add(lvl); let zx = H.zone.x, zz = H.zone.z, lv = H.level;
      ht.run(60 * 45, () => {
        let c = 0; for (const u of H._units) if (u.veh) { c++; if (ht.inBox(u.veh.pos.x, u.veh.pos.z)) out.inBox++; }
        if (c > B || c !== H.units.length) out.over++; if (c > out.maxUnits[H.level]) out.maxUnits[H.level] = c;
        if (H.level > 0 && lv > 0 && (H.zone.x !== zx || H.zone.z !== zz) && !H.seen) out.zoneBad++;        // the zone moved without a sighting
        zx = H.zone.x; zz = H.zone.z; lv = H.level; out.steps++;
      });
      H.clear(); ht.run(60 * 25);                                          // units leave and are taken away out of sight
      out.spawns.push(...ht.spawns.map((s) => Object.assign({ run: k }, s))); out.removes.push(...ht.removes);
      out.left = H._units.filter((u) => u.veh).length;
    });
    ht.camOff = 0; sys.step = realStep; out.ms = acc / n; out.errors = SW.errors.slice(); return out; }, levels);
  const S = r.spawns;
  ok(label + ': patrol cars spawned over 8 chases', S.length >= 16, S.length + ' spawns');
  ok(label + ': every spawn is on a road surface', S.every((s) => s.surface === 'road'), S.filter((s) => s.surface !== 'road').length + ' off road');
  ok(label + ': every spawn is on a lane centre', S.every((s) => s.laneOff < 0.05));
  ok(label + ': no spawn is inside the camera view', S.every((s) => !s.inView), S.filter((s) => s.inView).length + ' in view');
  ok(label + ': no spawn has line of sight to the player', S.every((s) => !s.sees), S.filter((s) => s.sees).length + ' with sight');
  ok(label + ': every spawn is 90-160 m from the player', S.every((s) => s.dist >= 90 && s.dist <= 160), 'min ' + Math.min(...S.map((s) => s.dist)).toFixed(1) + ' max ' + Math.max(...S.map((s) => s.dist)).toFixed(1));
  ok(label + ': spawned as cruiser, driver patrol, sim full, owner heat', S.every((s) => s.type === 'cruiser' && s.opts.driver === 'patrol' && s.opts.sim === 'full' && s.opts.owner === 'heat'));
  console.log('       spawns ahead of / beside the player (not behind): ' + S.filter((s) => s.ahead > -20).length + ' of ' + S.length);
  ok(label + ': never more units than TUNING.budget.police, SW.heat.units in step', r.over === 0, 'max by level ' + JSON.stringify(r.maxUnits));
  ok(label + ': level 1 fields at most 2 units, level 2 at most 4', r.maxUnits[1] <= 2 && r.maxUnits[2] <= 4, r.maxUnits);
  ok(label + ': no unit is ever inside a building box', r.inBox === 0, r.inBox + ' unit-steps inside, of ' + r.steps + ' steps');
  ok(label + ': the zone moves only while a unit sees the player', r.zoneBad === 0, r.zoneBad + ' moves unseen');
  const rm = r.removes.filter((x) => x.state === 'play');
  ok(label + ': units taken away in play were out of view (or hidden) and over 70 m off', rm.every((x) => (!x.inView || x.hidden) && x.dist > 70), rm.length + ' removals, ' + rm.filter((x) => !((!x.inView || x.hidden) && x.dist > 70)).length + ' bad');
  ok(label + ': units leaving had their sirens off', rm.filter((x) => x.level === 0).every((x) => !x.siren));
  ok(label + ': heat step averages under 0.5 ms', r.ms < 0.5, r.ms.toFixed(4) + ' ms');
  ok(label + ': no errors', r.errors.length === 0, r.errors.join(' | ').slice(0, 300));
}

async function caughtAndRespawn(page, label) {
  const r = await page.evaluate(() => {
    const SW = __sw.SW, ht = __ht, H = SW.heat, C = SW.city, P = SW.player, out = {};
    // in a car, stopped
    __sw.start(); ht.startBot(4, 4, 0, 1, { mode: 'stop', v0: 0 }); ht.run(30); H.add(1); const t0 = SW.time; let bustMax = 0, closest = 1e9;
    ht.run(60 * 90, () => { bustMax = Math.max(bustMax, H.bust); });
    out.car = { state: SW.state, t: SW.time - t0, bust: bustMax, level: H.level };
    P.cash = 100; const cash0 = P.cash;
    SW.game.respawn(); ht.run(5);
    const d = C.places.depot;
    out.respawn = { state: SW.state, level: H.level, hstate: H.state, units: H.units.length, live: H._units.filter((u) => u.veh).length, patrolCars: SW.vehicles.list.filter((v) => v.owner === 'heat').length, mode: P.mode, veh: !!P.vehicle,
      dDepot: Math.sqrt(SW.dist2(P.pos.x, P.pos.z, d.x, d.z + 4.2)), surface: C.surface(P.pos.x, P.pos.z), cash0: cash0, cash: P.cash, zoneR: H.zone.r, bust: H.bust };
    // stopped again at level 2
    __sw.start(); ht.startBot(6, 3, 1, 2, { mode: 'stop', v0: 0 }); ht.run(30); H.add(2); const t1 = SW.time;
    ht.run(60 * 90); out.car2 = { state: SW.state, t: SW.time - t1 };
    // 'down' leaves the player where player.js puts them: heat only clears
    __sw.start(); ht.startBot(3, 6, 2, 3, { mode: 'stop', v0: 0 }); ht.run(30); H.add(2); ht.run(60 * 6); const before = H._units.filter((u) => u.veh).length;
    SW.game.end('down'); const px = P.pos.x, pz = P.pos.z; SW.game.respawn(); ht.run(5);
    out.down = { before: before, level: H.level, live: H._units.filter((u) => u.veh).length, patrolCars: SW.vehicles.list.filter((v) => v.owner === 'heat').length, movedByHeat: ht.fakePlayer ? Math.sqrt(SW.dist2(px, pz, P.pos.x, P.pos.z)) : 0 };
    // on foot, standing still: units drive to the player and stop close, without running them down
    __sw.start(); if (P.vehicle) { const v = P.vehicle; SW.vehicles.remove(v); P.mode = 'foot'; P.vehicle = null; }
    const n = C.nodes[5 + 5 * 11]; P.pos.x = n.x + 30; P.pos.z = n.z + 6.5; if (P.vel) P.vel.set(0, 0, 0); ht.run(20); const fx = P.pos.x, fz = P.pos.z;
    H.add(1); const t2 = SW.time; let fast = 0;
    ht.run(60 * 90, () => { for (const u of H._units) if (u.veh) { const dd = Math.sqrt(SW.dist2(u.veh.pos.x, u.veh.pos.z, P.pos.x, P.pos.z)); if (dd < closest) closest = dd; if (dd < 3.2 && Math.abs(u.veh.speed) > 3) fast++; } });
    out.foot = { state: SW.state, t: SW.time - t2, closest: closest, fast: fast, mode: P.mode, moved: Math.sqrt(SW.dist2(fx, fz, P.pos.x, P.pos.z)) };
    SW.game.respawn(); ht.run(2); out.errors = SW.errors.slice(); return out; });
  ok(label + ': a stopped car at level 1 is reached and caught', r.car.state === 'caught', 'caught after ' + r.car.t.toFixed(1) + ' s');
  ok(label + ': ...within a sane time (under 40 s)', r.car.t < 40, r.car.t.toFixed(1) + ' s');
  ok(label + ': a stopped car at level 2 is caught', r.car2.state === 'caught' && r.car2.t < 40, r.car2.t.toFixed(1) + ' s');
  ok(label + ': SW.heat.bust reached 1', r.car.bust >= 0.99, r.car.bust);
  const p = r.respawn;
  ok(label + ': after respawn: level 0, state clear, no units, no patrol cars left', p.level === 0 && p.hstate === 'clear' && p.units === 0 && p.live === 0 && p.patrolCars === 0 && p.zoneR === 0 && p.bust === 0, p);
  ok(label + ': after being caught the player is on foot on the sidewalk outside the depot', p.state === 'play' && p.mode === 'foot' && !p.veh && p.dDepot < 1.5 && p.surface === 'walk', { mode: p.mode, d: +p.dDepot.toFixed(2), surface: p.surface });
  ok(label + ': a small fine was taken', p.cash < p.cash0 && p.cash >= p.cash0 - 60, p.cash0 + ' -> ' + p.cash);
  ok(label + ": after 'down': heat cleared and units removed", r.down.before > 0 && r.down.level === 0 && r.down.live === 0 && r.down.patrolCars === 0, r.down);
  ok(label + ": after 'down' heat.js does not place the player", r.down.movedByHeat < 0.01);
  ok(label + ': a player standing still on foot is reached and caught', r.foot.state === 'caught' && r.foot.t < 45, 'after ' + r.foot.t.toFixed(1) + ' s, closest ' + r.foot.closest.toFixed(1) + ' m');
  ok(label + ': ...and not run down', r.foot.fast === 0 && r.foot.closest > 1.6 && r.foot.moved < 0.6, { closest: +r.foot.closest.toFixed(2), fastSteps: r.foot.fast, moved: +r.foot.moved.toFixed(2) });
  ok(label + ': no errors', r.errors.length === 0, r.errors.join(' | ').slice(0, 300));
  return r;
}

async function escapes(page, label) {
  const rates = {};
  for (const lvl of [1, 2]) {
    const res = [];
    for (let seed = 1; seed <= SEEDS; seed++) res.push(await page.evaluate(({ seed, lvl }) => {
      const SW = __sw.SW, ht = __ht, H = SW.heat; __sw.start(); const rr = SW.rng(seed * 977);
      ht.startBot(2 + (rr() * 7 | 0), 2 + (rr() * 7 | 0), (rr() * 4) | 0, seed); ht.run(60); H.add(lvl);
      let out = 'timeout', seen = 0, lostSight = false, leftZone = false, top = lvl; const t0 = SW.time;
      ht.run(60 * 150, () => { if (H.seen) seen++; else if (seen) lostSight = true; if (H.level > top) top = H.level; if (H.level > 0 && SW.dist2(SW.player.pos.x, SW.player.pos.z, H.zone.x, H.zone.z) > H.zone.r * H.zone.r) leftZone = true; if (H.level === 0) { out = 'escaped'; return false; } });
      if (SW.state === 'caught') out = 'caught';
      return { out: out, t: SW.time - t0, seen: seen / 60, lostSight: lostSight, leftZone: leftZone, top: top, err: SW.errors.length }; }, { seed, lvl }));
    const esc = res.filter((r) => r.out === 'escaped'), cau = res.filter((r) => r.out === 'caught'), to = res.filter((r) => r.out === 'timeout'), earned = esc.filter((r) => r.seen > 0 && r.lostSight);
    rates[lvl] = esc.length / res.length;
    console.log('       ' + label + ' level ' + lvl + ': ' + esc.length + ' escaped, ' + cau.length + ' caught, ' + to.length + ' still chased after 150 s, of ' + res.length + '  (escape rate ' + Math.round(rates[lvl] * 100) + ' %)');
    console.log('         escapes took ' + (esc.length ? esc.map((r) => r.t.toFixed(0)).join(', ') + ' s' : '-') + '; ' + earned.length + ' of them after being seen and breaking line of sight; ' + res.filter((r) => r.top > lvl).length + ' runs rose a level (the driver hit a patrol car)');
    ok(label + ': level ' + lvl + ' escape runs had no errors', res.every((r) => r.err === 0));
    if (lvl === 1) { ok(label + ': level 1 can be escaped (at least once in ' + SEEDS + ')', esc.length >= 1, esc.length); ok(label + ': a level 1 escape is in a sane time', esc.length > 0 && Math.min(...esc.map((r) => r.t)) < 90); ok(label + ': level 1 is escaped by breaking line of sight and leaving the zone', esc.every((r) => r.leftZone) && earned.length >= 1, earned.length + ' earned'); }
    const band = lvl === 1 ? [0.4, 0.8] : [0.2, 0.6];
    console.log('         ' + (rates[lvl] >= band[0] && rates[lvl] <= band[1] ? 'inside' : 'OUTSIDE') + ' the target band ' + band[0] * 100 + '-' + band[1] * 100 + ' % (a measurement, not a pass/fail)');
  }
  return rates;
}

/* Fair chases: every rule that gives a chased player a way out, each on its own and set up by hand. */
async function fair(page) {
  const r = await page.evaluate(() => {
    const SW = __sw.SW, ht = __ht, H = SW.heat, P = SW.player, TH = SW.TUNING.heat, o = {}, stop = (i, j, lvl) => { __sw.start(); ht.startBot(i, j, 0, 1, { mode: 'stop', v0: 0 }); ht.run(30); H.add(lvl); };
    const crashes = []; SW.on('veh:crash', (a, b, v) => { const w = P.vehicle; if (w && b && (a === w || b === w) && (a.driver === 'patrol' || b.driver === 'patrol')) crashes.push(v); });
    // held for less than bustTime is not caught; once held for that long, it is; and the units stand off, without a shove
    for (const lvl of [1, 2]) {
      stop(4, 4, lvl); let first = -1, at = -1; crashes.length = 0; ht.run(60 * 60, () => { if (first < 0 && H.bust > 0) first = SW.time; }); at = SW.time;
      o['held' + lvl] = { state: SW.state, took: at - first, need: TH.bustTime, hit: Math.max(0, ...crashes), gap: Math.min(99, ...H._units.filter((u) => u.veh).map((u) => Math.hypot(u.veh.pos.x - P.pos.x, u.veh.pos.z - P.pos.z))) };
    }
    // a unit that arrives too close to a stopped car backs off to its gap
    stop(4, 4, 1); let u = null; ht.run(60 * 40, () => { u = H._units.find((q) => q.veh && q.dist < 9); return !u; });
    if (u) { const v = u.veh, w = P.vehicle; v.pos.x = P.pos.x - Math.sin(w.yaw) * 5; v.pos.z = P.pos.z - Math.cos(w.yaw) * 5; v.yaw = w.yaw; v.vel.set(0, 0, 0); v.speed = 0; ht.run(150); o.ease = { from: 5, to: Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z), state: SW.state }; }
    // nobody sees the player: the trail goes cold and the search ends, for one who has moved off from the last place, not for one still sitting there
    const see = TH.seeR, cold = (away) => { stop(4, 4, 1); H.zone.x = P.pos.x + away; TH.seeR = 0; const t = SW.time, z0 = H.zone.r; ht.run(60 * 60, () => H.level > 0); const z = { t: SW.time - t, level: H.level, inside: away < z0, r: H.zone.r }; TH.seeR = see; return z; };
    o.moved = cold(70); o.sat = cold(10);
    // the first job: one patrol car, level 1 whatever happens, longer to be caught
    __sw.start(); ht.startBot(4, 4, 0, 1, { mode: 'stop', v0: 0 }); H.easy = 1; ht.run(30); H.add(5); const l = H.level; let most = 0, f = -1; ht.run(60 * 60, () => { most = Math.max(most, H.units.length); if (f < 0 && H.bust > 0) f = SW.time; });
    o.easy = { level: l, most: most, took: SW.time - f, state: SW.state }; H.easy = 0; H.clear(); H.add(5); o.after = H.level;
    // level 2, driving straight on: a unit that has rammed drops back before the next try
    __sw.start(); ht.startBot(1, 5, 0, 3, { turnP: 0, top: 14 }); ht.run(60); H.add(2); let near = 0, long = 0, touched = false;
    ht.run(60 * 40, () => { const c = P.vehicle && P.vehicle.speed > 7 && H._units.some((q) => q.veh && q.dist < 4.8); if (c) touched = true; near = c ? near + 1 : 0; long = Math.max(long, near); });
    o.ram = { touched: touched, longest: long / 60 };
    // a pursuit that nobody has won eases off: the same car tails a player worse after a few minutes than at the start
    { const v0 = [], v1 = []; __sw.start(); ht.startBot(1, 5, 0, 3, { turnP: 0.2, top: 40 }); ht.run(60); H.add(2); const t0 = SW.time; TH.lose = 1e9;
      ht.run(60 * 230, () => { const t = SW.time - t0, m = Math.max(0, ...H._units.filter((q) => q.veh).map((q) => q.veh.speed)); if (t > 10 && t < 70) v0.push(m); if (t > 170) v1.push(m); if (SW.state !== 'play') return false; }); TH.lose = 6; const top = (a) => a.sort((x, y) => x - y)[Math.floor(a.length * 0.98)] || 0; o.tired = { early: +top(v0).toFixed(1), late: +top(v1).toFixed(1), n: v1.length }; }
    // pushing against something is not moving: a player on foot whose legs go but who gets nowhere is still being caught
    stop(4, 4, 1); if (P.vehicle) { const v = P.vehicle; SW.vehicles.remove(v); P.mode = 'foot'; P.vehicle = null; } const px = P.pos.x, pz = P.pos.z; ht.run(60 * 60, () => { P.pos.x = px; P.pos.z = pz; P.vel.set(2.5, 0, 0); }); o.push = SW.state; P.vel.set(0, 0, 0);
    o.errors = SW.errors.slice(); return o;
  });
  for (const k of [1, 2]) { const h = r['held' + k]; ok('fair: level ' + k + ': held for less than ' + h.need + ' s is not caught, held for longer is', h.state === 'caught' && h.took >= h.need - 0.05, h.took.toFixed(1) + ' s'); ok('fair: level ' + k + ': the units stand off a stopped car, and none rams it', h.gap > 5 && h.hit < 4, { nearest: +h.gap.toFixed(1), hardest: +h.hit.toFixed(1) }); }
  ok('fair: a unit too close to a stopped car backs off to leave room', r.ease && r.ease.to > 5.8, r.ease);
  ok('fair: unseen, and off the last place they knew: the zone closes and the search ends inside it, in under 25 s', r.moved.inside && r.moved.level === 0 && r.moved.t < 25, r.moved);
  ok('fair: unseen but still sitting there: the search goes on', r.sat.level === 1, r.sat);
  ok('fair: SW.heat.easy: level 1 at most, one car, longer to be caught; then back to normal', r.easy.level === 1 && r.easy.most === 1 && r.easy.state === 'caught' && r.easy.took > r.held1.need + 2 && r.after === 2, r.easy);
  ok('fair: a unit that has rammed drops back: never on the bumper for 3 s', r.ram.longest < 3, r.ram);
  ok('fair: a pursuit that has gone on for minutes eases off', r.tired.n > 600 && r.tired.late < r.tired.early * 0.85, r.tired);
  ok('fair: on foot, pushing at something and getting nowhere, is being caught', r.push === 'caught', r.push);
  ok('fair: no errors', r.errors.length === 0, r.errors.join(' | ').slice(0, 300));
}
async function givesWay(page) {
  const r = await page.evaluate(() => {
    const SW = __sw.SW, C = SW.city, P = SW.player, TR = SW.traffic, A = SW.TUNING.trafficAI, o = {}, step = () => __sw.step(1);
    const find = (f) => { for (let k = 0; k < 9000; k++) { for (const c of TR.cars) if (!c.turn && c.st === 0 && c.fleeT <= 0 && !c.route && f(c)) return c; step(); } return null; };
    const siren = (x, z, yaw, v) => { const p = SW.vehicles.spawn('cruiser', x, z, yaw, { driver: 'patrol', sim: 'rail', owner: 'test' }); p.siren = true; p.speed = v; p.vel.set(Math.sin(yaw) * v, 0, Math.cos(yaw) * v); return p; };
    const hold = (p, x, z, yaw, v) => { p.pos.x = x; p.pos.z = z; p.yaw = yaw; p.speed = v; p.vel.set(Math.sin(yaw) * v, 0, Math.cos(yaw) * v); };
    const by = (x, z) => { P.pos.x = x + 14; P.pos.z = z + 14; };      // the player near by: a car far from them and out of view may be taken away
    const alone = (c) => { for (const q of TR.cars.slice()) if (q !== c && Math.hypot(q.veh.pos.x - c.veh.pos.x, q.veh.pos.z - c.veh.pos.z) < 26) TR.clearNear(q.veh.pos.x, q.veh.pos.z, 1); };
    // ahead of the siren, going the same way and coming the other way
    for (const way of [1, -1]) {
      __sw.start(); const c = find((q) => q.s > 10 && q.s < 24 && q.veh.speed > 4); if (!c) { o['lat' + way] = null; continue; } alone(c);
      const v = c.veh, e = c.e, yaw = way > 0 ? e.yaw : e.yaw + Math.PI, D = 55, p = siren(v.pos.x - Math.sin(yaw) * D, v.pos.z - Math.cos(yaw) * D, yaw, 15); let lat = 0, off = false;
      for (let k = 0; k < 260 && !c.turn && c.e === e; k++) { hold(p, v.pos.x - Math.sin(yaw) * D, v.pos.z - Math.cos(yaw) * D, yaw, 15); by(v.pos.x, v.pos.z); step(); lat = Math.max(lat, c.lat); if (C.surface(v.pos.x, v.pos.z) !== 'road') off = true; }
      o['lat' + way] = { lat: lat, off: off, gone: !!v.removed }; SW.vehicles.remove(p);
    }
    // nobody sets out across its way, though the light is green
    __sw.start(); { const c = find((q) => q.wait === 1 && q.veh.speed === 0 && C.light(q.e, SW.time) === 'red' && C.light(q.e, SW.time + 3) === 'green');
      if (c) { alone(c); const e = c.e, n = C.nodes[e.b], yaw = e.yaw + Math.PI / 2, p = siren(n.x - Math.sin(yaw) * 45, n.z - Math.cos(yaw) * 45, yaw, 15); let into = false, green = 0; for (let k = 0; k < 420; k++) { hold(p, n.x - Math.sin(yaw) * 45, n.z - Math.cos(yaw) * 45, yaw, 15); by(c.veh.pos.x, c.veh.pos.z); step(); if (c.turn || c.e !== e) into = true; if (C.light(e, SW.time) === 'green') green++; }
        SW.vehicles.remove(p); let went = false; for (let k = 0; k < 2400 && !went; k++) { by(c.veh.pos.x, c.veh.pos.z); step(); went = c.turn || c.e !== e; } o.cross = { into: into, green: green / 60, wentAfter: went }; } }
    // bumped beside a chased player: gone, not stopping to look at the damage; with no siren it does stop
    for (const s of [true, false]) {
      __sw.start(); const c = find((q) => q.s > 14 && q.s < 40 && q.veh.speed > 4); if (!c) { o['bump' + s] = null; continue; } alone(c); const v = c.veh; P.pos.x = v.pos.x + 6; P.pos.z = v.pos.z + 6;
      const p = s ? siren(v.pos.x + 60, v.pos.z + 60, 0, 0) : null; SW.emit('veh:crash', { pos: { x: 0, z: 0 }, yaw: 0, sim: 'full', driver: 'player' }, v, 3); let t = 0; while (c.st === 1 && t < 300) { step(); t++; } o['bump' + s] = { stopped: t / 60, flees: c.fleeT > 0 }; if (p) SW.vehicles.remove(p);
    }
    o.errors = SW.errors.slice(); return o;
  });
  ok('gives way: a car 55 m ahead of a siren, going its way, moves aside, on the road and still there', r.lat1 && r.lat1.lat > 1.2 && !r.lat1.off && !r.lat1.gone, r.lat1);
  ok('gives way: so does one coming the other way', r['lat-1'] && r['lat-1'].lat > 1.2 && !r['lat-1'].off && !r['lat-1'].gone, r['lat-1']);
  ok('gives way: a car at the lights does not set out across a siren, even on green; it goes once the siren has', r.cross && !r.cross.into && r.cross.green > 2 && r.cross.wentAfter, r.cross);
  ok('gives way: a car bumped beside a chased player clears off', r.bumptrue && r.bumptrue.stopped < 0.8 && r.bumptrue.flees, r.bumptrue);
  ok('gives way: ...and with no siren about it stops for a moment, as before', r.bumpfalse && r.bumpfalse.stopped >= 1.1, r.bumpfalse);
  ok('gives way: no errors', r.errors.length === 0, r.errors.join(' | ').slice(0, 300));
}

(async () => {
  // ================================================================ pass 1: heat.js alone, on the fakes
  if (only !== 'real') {
    console.log('PASS 1: heat.js alone (?only=heat) with fake vehicles, player and peds');
    let L = await launch('only=heat'), page = L.page;
    const A = await page.evaluate(() => {
      const SW = __sw.SW, ht = __ht, H = SW.heat, P = SW.player, TH = SW.TUNING.heat, o = { fakes: [ht.fakeVehicles, ht.fakePlayer, ht.fakePeds] };
      const crime = (type, sev, dx) => ({ type: type, x: P.pos.x + (dx || 0), z: P.pos.z, severity: sev });
      // a crime nobody saw
      __sw.start(); ht.startBot(4, 4, 0, 1, { mode: 'stop', v0: 0 }); ht.run(10);
      const c1 = crime('hitcar', 1); SW.emit('crime', c1); let mx = 0; ht.run(60 * 30, () => { mx = Math.max(mx, H.level, H.units.length); });
      o.unseen = { max: mx, state: H.state, spawns: ht.spawns.length };
      // a witness calls it in
      ht.events.length = 0; SW.emit('ped:report', {}, c1); o.l1 = { level: H.level, state: H.state, r: H.zone.r, zx: H.zone.x - P.pos.x, zz: H.zone.z - P.pos.z, ev: ht.events.slice(), timer: H.timer };
      SW.emit('ped:report', {}, c1); SW.emit('ped:report', {}, { type: c1.type, x: c1.x, z: c1.z, severity: 1 }); o.dup = H.level;      // the same crime reported again (same object, and a copy as peds.js sends)
      // repeated crimes
      const seq = []; for (let k = 0; k < 8; k++) { ht.run(100); const c = crime('hitcar', 1, 20 + k); SW.emit('crime', c); SW.emit('ped:report', {}, c); seq.push(H.level); }
      o.seq = seq; H.add(5); o.afterAdd5 = H.level; o.r2 = H.zone.r; o.ev2 = ht.events.filter((e) => e.n === 'heat:change').map((e) => [e.a, e.b]);
      // one severe crime from nothing
      __sw.start(); ht.startBot(4, 4, 0, 1, { mode: 'stop', v0: 0 }); ht.run(10); const c2 = crime('hitped', 2); SW.emit('crime', c2); const pre = H.level; SW.emit('ped:report', {}, c2); o.severe = { pre: pre, level: H.level };
      // suppress
      __sw.start(); ht.startBot(4, 4, 0, 1, { mode: 'stop', v0: 0 }); ht.run(10); H.suppress(true);
      const c3 = crime('hitcar', 1); SW.emit('crime', c3); SW.emit('ped:report', {}, c3); const c4 = crime('hitped', 2, 30); SW.emit('ped:report', {}, c4); let m2 = 0; ht.run(300, () => { m2 = Math.max(m2, H.level, H.units.length); });
      H.suppress(false); SW.emit('ped:report', {}, c3); ht.run(10); const late = H.level;                                                // a crime from the suppressed moment, reported afterwards
      const c5 = crime('hitcar', 1, 60); SW.emit('crime', c5); SW.emit('ped:report', {}, c5); o.sup = { during: m2, late: late, after: H.level };
      // a patrol unit is a witness: with a unit watching, a crime counts at once (no report); out of its sight it does not
      __sw.start(); ht.startBot(4, 4, 0, 1, { mode: 'stop', v0: 0 }); ht.run(10); H.add(1); let u = null;
      ht.run(60 * 30, () => { u = H._units.find((q) => q.veh && q.sees); return !u; });
      const far = { type: 'hitcar', x: 60, z: 60, severity: 2 }; SW.emit('crime', far); const lf = H.level;
      const near = crime('hitcar', 2); SW.emit('crime', near); o.patrolWitness = { hadUnit: !!u, far: lf, near: H.level, state: H.state };
      // a changed car: units that would know the old car at 45 m need to be within 30 m (half of seeR) for the new one
      __sw.start(); const car = ht.startBot(4, 4, 0, 1, { mode: 'stop', v0: 0 }); ht.run(10); H.add(1); u = null;
      ht.run(60 * 30, () => { u = H._units.find((q) => q.veh); return !u || H._units.filter((q) => q.veh).length < 2; });
      const hold = (d) => { let k = 0; for (const q of H._units) if (q.veh) { const v = q.veh; v.pos.x = P.pos.x + (d + k * 6) * Math.sin(car.yaw); v.pos.z = P.pos.z + (d + k * 6) * Math.cos(car.yaw); v.yaw = car.yaw + Math.PI; v.vel.set(0, 0, 0); v.speed = 0; k++; } };
      const look = (d) => { let s = false; ht.run(40, () => { hold(d); if (H.seen) s = true; }); return s; };
      const hidden = () => { let k = 0; for (const q of H._units) if (q.veh) { const v = q.veh; v.pos.x = 100 + k * 8; v.pos.z = 100; v.vel.set(0, 0, 0); v.speed = 0; k++; } };
      const unsee = () => ht.run(30, () => { hidden(); });
      unsee(); const sameAt45 = look(45); unsee();
      const V = SW.vehicles, x = car.pos.x, z = car.pos.z, yaw = car.yaw; V.remove(car); P.mode = 'foot'; P.vehicle = null; const car2 = V.spawn('sedan', x, z, yaw, { driver: 'player', sim: 'full' }); V.enter(car2); ht.bot.v = car2;
      const newAt45 = look(45), newAt25 = look(25); unsee(); const knownAt45 = look(45);
      o.disguise = { sameAt45: sameAt45, newAt45: newAt45, newAt25: newAt25, knownAt45: knownAt45 };
      // wedged: a unit put nose-first against a wall backs out and still gets to the player
      __sw.start(); ht.startBot(4, 4, 0, 1, { mode: 'stop', v0: 0 }); ht.run(10); H.add(1); u = null;
      ht.run(60 * 20, () => { u = H._units.find((q) => q.veh); return !u; });
      const ch = SW.city.chunk(3, 3), b = ch.boxes[0], v = u.veh; v.pos.x = (b.x0 + b.x1) / 2; v.pos.z = b.z0 - 2.4; v.yaw = 0; v.vel.set(0, 0, 0); v.speed = 0; u.pathT = 5; u.pathN = 0; u.gx = v.pos.x; u.gz = b.z0 + 30;       // facing the wall, told to go through it
      let reversed = false, moved = 0; const sx = v.pos.x, sz = v.pos.z; ht.run(60 * 8, () => { if (u.revT > 0) reversed = true; if (u.veh) moved = Math.max(moved, Math.sqrt(SW.dist2(u.veh.pos.x, u.veh.pos.z, sx, sz))); });
      ht.run(60 * 60); o.wedge = { reversed: reversed, moved: moved, state: SW.state, t: SW.time };
      o.errors = SW.errors.slice(); o.built = TH.built; o.zoneR = TH.zoneR; o.levels = H.LEVELS; return o; });
    console.log('  fakes in use (vehicles, player, peds): ' + A.fakes.join(', '));
    ok('a crime with no witness and no unit near never raises heat (30 s)', A.unseen.max === 0 && A.unseen.state === 'clear' && A.unseen.spawns === 0, A.unseen);
    ok("a witness report ('ped:report') makes it level 1, state 'reported'", A.l1.level === 1 && A.l1.state === 'reported', A.l1.level + ' ' + A.l1.state);
    ok("'heat:change' (1, 0) was emitted", A.l1.ev.some((e) => e.n === 'heat:change' && e.a === 1 && e.b === 0));
    ok('the zone is centred on the player with radius zoneR[1]', A.l1.r === A.zoneR[1] && Math.abs(A.l1.zx) < 0.01 && Math.abs(A.l1.zz) < 0.01 && A.l1.timer > 0, A.l1.r);
    ok('the same crime reported again does not count twice', A.dup === 1);
    ok('repeated crimes reach level 2', A.seq.indexOf(2) > 0 && A.seq[0] === 1, A.seq.join(','));
    ok('heat never exceeds TUNING.heat.built, by crimes or by add(5)', Math.max(...A.seq) === A.built && A.afterAdd5 === A.built && A.r2 === A.zoneR[A.built], 'built ' + A.built);
    ok("'heat:change' events step 0>1>2 once each", JSON.stringify(A.ev2) === '[[1,0],[2,1]]', A.ev2);
    ok('one severe crime (severity 2), once reported, is level 2; unreported it is nothing', A.severe.pre === 0 && A.severe.level === 2, A.severe);
    ok('suppress(true) blocks crimes and reports', A.sup.during === 0, A.sup);
    ok('a crime from the suppressed moment does not count when reported later; new crimes do', A.sup.late === 0 && A.sup.after === 1, A.sup);
    ok('a patrol unit that sees a crime counts it at once; one out of its sight needs a witness', A.patrolWitness.hadUnit && A.patrolWitness.far === 1 && A.patrolWitness.near === 2, A.patrolWitness);
    ok('changed car: known car seen at 45 m, a different car not until within half of seeR', A.disguise.sameAt45 && !A.disguise.newAt45 && A.disguise.newAt25 && A.disguise.knownAt45, A.disguise);
    ok('a unit wedged nose-first against a wall backs up and gets away', A.wedge.reversed && A.wedge.moved > 8, { reversed: A.wedge.reversed, moved: +A.wedge.moved.toFixed(1) });
    ok('...and the stopped player is still caught afterwards', A.wedge.state === 'caught');
    ok('no errors', A.errors.length === 0 && L.errs().length === 0, A.errors.concat(L.errs()).join(' | ').slice(0, 300));
    console.log('  LEVELS: ' + JSON.stringify(A.levels));
    await L.browser.close();

    L = await launch('only=heat&nopeds'); page = L.page;
    const N = await page.evaluate(() => { const SW = __sw.SW, ht = __ht, H = SW.heat, P = SW.player; __sw.start(); ht.startBot(4, 4, 0, 1, { mode: 'stop', v0: 0 }); ht.run(10);
      SW.emit('crime', { type: 'hitcar', x: P.pos.x, z: P.pos.z, severity: 1 }); const a = H.level; SW.emit('crime', { type: 'hitcar', x: P.pos.x, z: P.pos.z, severity: 1 }); const b = H.level;     // the same crash again in the same instant: one crime
      H.suppress(true); SW.emit('crime', { type: 'hitped', x: P.pos.x + 40, z: P.pos.z, severity: 2 }); const c = H.level; H.suppress(false);
      return { peds: !!SW.peds, a: a, b: b, c: c, errors: SW.errors.slice() }; });
    ok('with no peds.js a crime counts at once', !N.peds && N.a === 1, N);
    ok('...one crash reported twice in the same moment is one crime; suppress still blocks', N.b === 1 && N.c === 1);
    await L.browser.close();

    L = await launch('only=heat'); page = L.page;
    await chases(page, 'fake', [1, 2]);
    await caughtAndRespawn(page, 'fake');
    await fair(page);
    await escapes(page, 'fake');
    ok('fake: no page errors', L.errs().length === 0, L.errs().join(' | ').slice(0, 300));
    await L.browser.close();
  }
  // ================================================================ pass 2: the real vehicle.js and player.js
  if (only !== 'fake') {
    if (!real('vehicle.js') || !real('player.js')) console.log('PASS 2 skipped: vehicle.js / player.js are still stubs');
    else {
      console.log('PASS 2: with the real vehicle.js and player.js (?only=heat,vehicle,player)');
      let L = await launch('only=heat,vehicle,player'), page = L.page;
      const f = await page.evaluate(() => [__ht.fakeVehicles, __ht.fakePlayer, !!__sw.SW.peds]);
      ok('real: the real SW.vehicles and SW.player are in use', !f[0] && !f[1], f);
      await chases(page, 'real', [1, 2]);
      await caughtAndRespawn(page, 'real');
      await escapes(page, 'real');
      ok('real: no page errors', L.errs().length === 0, L.errs().join(' | ').slice(0, 300));
      await L.browser.close();
      L = await launch('only=heat,vehicle,player,traffic'); await givesWay(L.page); ok('gives way: no page errors', L.errs().length === 0, L.errs().join(' | ').slice(0, 300)); await L.browser.close();
      // everything loaded: a smoke run with the real city, traffic and people around
      const all = ['stream', 'traffic', 'peds', 'mission', 'hud', 'audio'].filter((s) => real(s + '.js'));
      console.log('  smoke run with every real system: heat, vehicle, player, ' + all.join(', '));
      L = await launch('only=heat,vehicle,player,' + all.join(',')); page = L.page;
      const s = await page.evaluate(() => { const SW = __sw.SW, ht = __ht, H = SW.heat, P = SW.player; __sw.start(); ht.spawns.length = 0; ht.run(120);
        ht.startBot(4, 4, 0, 7, { turnP: 0.5, top: 20 }); ht.run(60); H.add(2); let inBox = 0, seen = 0, maxU = 0; const sys = SW.systems.find((q) => q.name === 'heat'), rs = sys.step; let acc = 0, n = 0; sys.step = (dt) => { const t = performance.now(); rs(dt); acc += performance.now() - t; n++; };
        ht.run(60 * 60, () => { if (H.seen) seen++; let c = 0; for (const u of H._units) if (u.veh) { c++; if (ht.inBox(u.veh.pos.x, u.veh.pos.z)) inBox++; } maxU = Math.max(maxU, c); });
        sys.step = rs; return { state: SW.state, level: H.level, seen: seen / 60, spawns: ht.spawns, inBox: inBox, maxU: maxU, ms: acc / Math.max(1, n), cars: SW.vehicles.list.length, peds: SW.peds && SW.peds.list.length, errors: SW.errors.slice() }; });
      ok('smoke: units spawned and found the player', s.spawns.length >= 2 && s.seen > 0, s.spawns.length + ' spawns, seen ' + s.seen.toFixed(1) + ' s, ended ' + s.state + ' level ' + s.level + ', ' + s.cars + ' cars, ' + s.peds + ' people');
      ok('smoke: spawns fair (road, out of view, no sight, 90-160 m)', s.spawns.every((q) => q.surface === 'road' && !q.inView && !q.sees && q.dist >= 90 && q.dist <= 160));
      ok('smoke: no unit inside a building, at most 4 units', s.inBox === 0 && s.maxU <= 4, { inBox: s.inBox, maxU: s.maxU });
      ok('smoke: heat step under 0.5 ms on average', s.ms < 0.5, s.ms.toFixed(4) + ' ms');
      ok('smoke: no errors from heat', s.errors.filter((e) => /heat/.test(e)).length === 0 && L.errs().filter((e) => /heat/.test(e)).length === 0, s.errors.concat(L.errs()).join(' | ').slice(0, 400));
      if (s.errors.length || L.errs().length) console.log('       (errors from other systems during the smoke run: ' + s.errors.concat(L.errs()).join(' | ').slice(0, 400) + ')');
      await L.browser.close();
    }
  }
  console.log(fails ? '\nFAILED: ' + fails + ' check(s)' : '\nAll heat checks passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
