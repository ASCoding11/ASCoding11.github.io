/* Checks for js/peds.js. Run: python3 -m http.server 8813 (repo root), then node tests/peds-check.js
   Exit code 1 on any failure. SECS=60 is the simulated time per camera speed (three speeds: three minutes in all).
   ALL=1 loads every system (?test&manual) instead of ?test&manual&only=stream,vehicle,traffic,peds.
   SHOTS=dir writes two screenshots there (a busy Midtown street, a person calling a crime in) to look at.

   1. The viewer goes round the roads at 2, 12 and 30 m/s with a crime at its feet every 20 s: the count never passes
      the cap; nobody appears in view closer than spawnSeen or out of view closer than spawnUnseen (the test's own
      projection through the camera); nobody is removed in view closer than despawnSeen, or out of view closer than
      despawnUnseen or sooner than `grace` s after leaving the view; people walking, waiting or stepping aside are on
      the sidewalk, people crossing are on the sidewalk or the road, nobody is ever inside a building; nobody is on the
      ground for long; no crime ever has more than two people calling it in.
   2. Set scenes, with the streets emptied and people put where the test wants them: one or two reporters (the
      nearest with a line of sight), the marker, 'ped:report' once after reportTime, nothing when nobody can see,
      a hit or a scare cancels the call, 'veh:hitped' tumbles a person who then gets up and runs, a real car driven
      over a person by vehicle.js does the same, eject() at the cap. */
const fs = require('fs');
const { open } = require('./traffic-lib.js');
const SECS = +(process.env.SECS || 60), ALL = !!process.env.ALL, SHOTS = process.env.SHOTS || '';
const fails = [];
const ok = (cond, msg) => { console.log((cond ? '  ok   ' : '  FAIL ') + msg); if (!cond) fails.push(msg); };

function monitor() {                                    // runs in the page
  const SW = window.SW, C = SW.city, TP = SW.TUNING.peds, PD = SW.peds, v3 = new THREE.Vector3();
  const M = window.M = { on: true };
  M.reset = () => Object.assign(M, { spawns: 0, despawns: 0, why: {}, viol: [], max: 0, minSeenSpawn: 1e9, minUnseenSpawn: 1e9, minSeenGone: 1e9, minUnseenGone: 1e9, minOff: 1e9, last: new Map(), offNet: new Map(), ground: new Map(), crossT: new Map(),
    maxGround: 0, maxCross: 0, crossings: 0, reports: 0, crimes: 0, maxReporters: 0, walkSum: 0, walkN: 0, fled: 0, states: {} });
  M.reset();
  const bad = (s) => { if (M.viol.length < 40) M.viol.push(SW.time.toFixed(2) + ' ' + s); };
  M.inView = (x, z) => { const cam = SW.R.camera; cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); v3.set(x, 0.8, z).project(cam); return v3.z < 1 && v3.z > -1 && v3.x > -1 && v3.x < 1; };
  const camDist = (x, z) => Math.hypot(x - SW.R.camera.position.x, z - SW.R.camera.position.z);
  M.inBox = (x, z) => { const ch = C.chunkAt(x, z); if (!ch) return false; for (const b of ch.boxes) if (x > b.x0 + 0.05 && x < b.x1 - 0.05 && z > b.z0 + 0.05 && z < b.z1 - 0.05) return true; return false; };
  SW.on('peds:spawn', (p, i) => {
    if (!M.on) return;
    M.last.set(p, SW.time);
    if (i.why !== 'seen' && i.why !== 'unseen') return;                     // put there on purpose: add(), eject()
    M.spawns++;
    const d = camDist(p.pos.x, p.pos.z), seen = M.inView(p.pos.x, p.pos.z);
    if (seen) { M.minSeenSpawn = Math.min(M.minSeenSpawn, d); if (d < TP.spawnSeen - 0.01) bad('spawn in view at ' + d.toFixed(1) + ' m'); }
    else { M.minUnseenSpawn = Math.min(M.minUnseenSpawn, d); if (d < TP.spawnUnseen - 0.01) bad('spawn out of view at ' + d.toFixed(1) + ' m'); }
    if (C.surface(p.pos.x, p.pos.z) !== 'walk') bad('spawned on ' + C.surface(p.pos.x, p.pos.z));
  });
  SW.on('peds:despawn', (p, i) => {
    if (!M.on) return; M.why[i.why] = (M.why[i.why] || 0) + 1;
    const d = camDist(p.pos.x, p.pos.z), seen = M.inView(p.pos.x, p.pos.z), off = SW.time - (M.last.has(p) ? M.last.get(p) : -99);
    if (i.why === 'room') { if (seen) bad('made room by removing somebody in view'); }
    else {
      M.despawns++;
      if (seen) { M.minSeenGone = Math.min(M.minSeenGone, d); if (d < TP.despawnSeen - 0.01) bad('removed in view at ' + d.toFixed(1) + ' m (' + i.why + ')'); }
      else {
        M.minUnseenGone = Math.min(M.minUnseenGone, d); M.minOff = Math.min(M.minOff, off);
        if (d < TP.despawnUnseen - 0.01) bad('removed out of view at ' + d.toFixed(1) + ' m (' + i.why + ')');
        if (off < TP.grace - 0.04) bad('removed ' + off.toFixed(2) + ' s after leaving view (' + i.why + ')');
      }
    }
    M.last.delete(p); M.offNet.delete(p); M.ground.delete(p); M.crossT.delete(p);
  });
  SW.on('ped:report', () => { if (M.on) M.reports++; });
  const byCrime = new Map();
  M.after = () => {                                      // call after every step
    const cap = SW.low ? SW.TUNING.budget.pedsLow : SW.TUNING.budget.peds, L = PD.list;
    if (L.length > M.max) M.max = L.length;
    if (L.length > cap) bad('people ' + L.length + ' over the cap ' + cap);
    byCrime.clear();
    for (const p of L) {
      const x = p.pos.x, z = p.pos.z, st = p.state, s = C.surface(x, z);
      M.states[st] = (M.states[st] || 0) + 1;
      if (M.inView(x, z)) M.last.set(p, SW.time);
      if (!(x === x && z === z)) bad('person ' + p.id + ' has no position');
      if (M.inBox(x, z)) bad('person ' + p.id + ' (' + st + ') is inside a building at ' + x.toFixed(1) + ',' + z.toFixed(1));
      if (s === 'out') bad('person ' + p.id + ' is out of the world');
      const onNet = (st === 'walk' && !p.rejoin) || st === 'wait' || st === 'aside' || st === 'report';
      const wrong = (onNet && s !== 'walk') || (st === 'cross' && s !== 'walk' && s !== 'road');
      const t = wrong ? (M.offNet.get(p) || 0) + 1 / 60 : 0; M.offNet.set(p, t);
      if (wrong && t > 0.5 && t < 0.5 + 1 / 50) bad('person ' + p.id + ' (' + st + ') is on ' + s + ' at ' + x.toFixed(1) + ',' + z.toFixed(1));
      const lying = st === 'tumble' || st === 'down' || st === 'getup', g = lying ? (M.ground.get(p) || 0) + 1 / 60 : 0; M.ground.set(p, g);
      if (g > M.maxGround) M.maxGround = g;
      if (g > 6 && g < 6 + 1 / 50) bad('person ' + p.id + ' has been on the ground for 6 s');
      if (!lying && (p.y !== 0 || p.pitch !== 0)) bad('person ' + p.id + ' (' + st + ') is not upright on the ground: y ' + p.y + ', pitch ' + p.pitch);
      const ct = st === 'cross' ? (M.crossT.get(p) || 0) + 1 / 60 : 0;
      if (!ct && M.crossT.get(p) > 0) M.crossings++;
      M.crossT.set(p, ct); if (ct > M.maxCross) M.maxCross = ct;
      if (ct > 25 && ct < 25 + 1 / 50) bad('person ' + p.id + ' has been crossing for 25 s at ' + x.toFixed(1) + ',' + z.toFixed(1));
      if (st === 'walk' && !p.rejoin) { M.walkSum += Math.hypot(p.vel.x, p.vel.z); M.walkN++; }
      if (st === 'flee') M.fled++;
      const cr = p.crime || p.pending; if (cr) byCrime.set(cr, (byCrime.get(cr) || 0) + 1);
    }
    for (const n of byCrime.values()) { if (n > M.maxReporters) M.maxReporters = n; if (n > 2) bad(n + ' people are calling in one crime'); }
  };
  /* With every system loaded player.js moves the camera in frame(); the viewer puts it back before the checks, so
     the test looks through the same camera peds.js used in the step. */
  M.run = (n, crimeEvery) => { for (let k = 0; k < n; k++) { T.step(); T.place(); M.after(); if (crimeEvery && ++M.tick % crimeEvery === 0) { M.crimes++; SW.emit('crime', { type: 'reckless', x: T.x, z: T.z, severity: 1 }); } } };
  M.tick = 0;
  M.report = () => ({ spawns: M.spawns, despawns: M.despawns, why: M.why, viol: M.viol, max: M.max, now: PD.list.length, minSeenSpawn: M.minSeenSpawn, minUnseenSpawn: M.minUnseenSpawn, minSeenGone: M.minSeenGone, minUnseenGone: M.minUnseenGone, minOff: M.minOff,
    maxGround: M.maxGround, maxCross: M.maxCross, crossings: M.crossings, reports: M.reports, crimes: M.crimes, maxReporters: M.maxReporters, walk: M.walkSum / Math.max(1, M.walkN), fled: M.fled, states: M.states, errors: SW.errors.slice(), ms: T.stepMs });

  /* ---- set scenes. The streets are emptied (density 0) and the camera looks straight down from high up, so
     everybody the test places is "in view" and nobody is taken away. Lot (3, 3) is Midtown; its south sidewalk runs
     along z = 302.5 and its east one along x = 385.5. The crime is on the road beside it. */
  const S = window.S = { crime: { x: 350, z: 298.5 } };
  S.cam = (x, z) => { const c = SW.R.camera; c.position.set(x, 110, z); c.lookAt(x, 0, z + 0.01); };
  S.stage = () => {
    M.on = false; PD.density = 0; if (SW.traffic) SW.traffic.density = 0;
    __sw.start(); S.cam(360, 305);
    const P = SW.player; if (P && P.pos) { P.pos.x = 330; P.pos.z = 290; }
    __sw.step(12);
    if (SW.traffic && SW.traffic.clearNear) SW.traffic.clearNear(360, 300, 90);
    S.reports = []; S.hits = []; S.crimes = [];
  };
  S.step = (n) => { for (let k = 0; k < (n || 1); k++) { S.cam(360, 305); __sw.step(1); for (const p of PD.list) if (M.inBox(p.pos.x, p.pos.z)) S.inBox = true; } };
  SW.on('ped:report', (p, cr) => { if (S.reports) S.reports.push({ id: p.id, t: SW.time, x: cr.x, z: cr.z, src: cr.src, type: cr.type }); });
  SW.on('veh:hitped', (v, p, sp) => { if (S.hits) S.hits.push({ id: p.id, sp: sp, t: SW.time }); });
  SW.on('crime', (cr) => { if (S.crimes) S.crimes.push({ type: cr.type, t: SW.time }); });
  S.reporters = () => PD.list.filter((p) => p.state === 'report' || p.pending).map((p) => p.id);
  S.marker = () => {                                     // the reporters' markers: the unlit instanced mesh peds.js adds
    let m = null; SW.R.scene.traverse((o) => { if (o.isInstancedMesh && o.material && o.material.isMeshBasicMaterial && o.geometry && o.geometry.type === 'PlaneGeometry') m = o; });
    if (!m) return null;
    const acc = SW.lin(SW.PAL.accent), c = m.material.color, e = new THREE.Matrix4(), at = [];
    for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, e); at.push([e.elements[12], e.elements[13], e.elements[14]]); }
    return { count: m.visible ? m.count : 0, coral: Math.abs(c.r - acc.r) + Math.abs(c.g - acc.g) + Math.abs(c.b - acc.b) < 0.01, at: at };
  };
}

(async () => {
  const sysOpts = ALL ? { all: true } : { stream: true };
  const { browser, page, errs, fake, sys } = await open(sysOpts);
  console.log('systems: ' + (ALL ? 'all' : sys.join(',')) + (fake ? ' (FAKE vehicles)' : ''));
  await page.evaluate(monitor);
  await page.evaluate(() => T.noDraw(true));

  // ---- 1. the long runs
  let total = { ms: 0, n: 0, max: 0 };
  for (const speed of [2, 12, 30]) {
    await page.evaluate((sp) => { M.on = false; T.view(sp); __sw.start(); M.reset(); M.tick = 0; M.on = true; for (const k in T.stepMs) { T.stepMs[k].ms = 0; T.stepMs[k].n = 0; T.stepMs[k].max = 0; } }, speed);
    for (let done = 0; done < SECS * 60; done += 300) await page.evaluate((n) => M.run(n, 1200), Math.min(300, SECS * 60 - done));
    const r = await page.evaluate(() => M.report()), t = r.ms.peds;
    total.ms += t.ms; total.n += t.n; total.max = Math.max(total.max, t.max);
    console.log('\nviewer at ' + speed + ' m/s, ' + SECS + ' s: spawns ' + r.spawns + ', removals ' + r.despawns + ' ' + JSON.stringify(r.why) + ', most people ' + r.max + ', now ' + r.now +
      '\n  nearest spawn in view ' + r.minSeenSpawn.toFixed(1) + ' m, out of view ' + r.minUnseenSpawn.toFixed(1) + ' m; nearest removal in view ' + r.minSeenGone.toFixed(1) + ' m, out of view ' + r.minUnseenGone.toFixed(1) + ' m; shortest time out of view before removal ' + r.minOff.toFixed(2) + ' s' +
      '\n  mean walking speed ' + r.walk.toFixed(2) + ' m/s; crossings finished ' + r.crossings + ' (longest ' + r.maxCross.toFixed(1) + ' s); crimes ' + r.crimes + ', called in ' + r.reports + ', most reporters at once ' + r.maxReporters + '; longest on the ground ' + r.maxGround.toFixed(1) + ' s; person-steps by state ' + JSON.stringify(r.states) +
      '\n  peds step ' + (t.ms / t.n * 1000).toFixed(1) + ' us mean, ' + (t.max * 1000).toFixed(0) + ' us worst' + (r.ms.traffic ? '; traffic step ' + (r.ms.traffic.ms / r.ms.traffic.n * 1000).toFixed(1) + ' us mean' : ''));
    r.viol.forEach((v) => console.log('    ! ' + v));
    ok(r.viol.length === 0, speed + ' m/s: no rule broken (' + r.viol.length + ' violations)');
    ok(r.max <= 28, speed + ' m/s: the cap held (' + r.max + ' people at most)');
    ok(r.max >= 10, speed + ' m/s: the sidewalks fill (' + r.max + ' people at most)');
    ok(r.spawns > 10 && r.despawns > 5, speed + ' m/s: people come and go (' + r.spawns + ' in, ' + r.despawns + ' out)');
    ok(r.walk > 0.8 && r.walk < 3.5, speed + ' m/s: people on the sidewalk keep walking (mean ' + r.walk.toFixed(2) + ' m/s)');
    ok(r.maxReporters <= 2, speed + ' m/s: never more than two people calling in one crime (' + r.maxReporters + ')');
    ok(r.maxGround < 6, speed + ' m/s: nobody stays on the ground (longest ' + r.maxGround.toFixed(1) + ' s)');
    ok(r.errors.length === 0, speed + ' m/s: no system errors ' + JSON.stringify(r.errors).slice(0, 300));
  }
  const all = await page.evaluate(() => ({ crossings: M.crossings }));
  console.log('\npeds step over the three runs: ' + (total.ms / total.n * 1000).toFixed(1) + ' us mean, ' + (total.max * 1000).toFixed(0) + ' us worst');

  // ---- 2. set scenes
  console.log('\nset scenes');
  const RT = await page.evaluate(() => SW.TUNING.peds.reportTime);
  let r = await page.evaluate(() => {                    // three people who can see it: the nearest two call it in
    S.stage();
    const a = SW.peds.add(356, 302.5), b = SW.peds.add(366, 302.5), d = SW.peds.add(378, 302.5);
    S.step(30);
    const wit = SW.peds.witnesses(S.crime.x, S.crime.z, SW.TUNING.peds.witnessR, []).map((p) => p.id), src = { type: 'hitcar', x: S.crime.x, z: S.crime.z, severity: 1 }, t0 = SW.time;
    SW.emit('crime', src);
    const out = { ids: [a.id, b.id, d.id], wit, reporters: S.reporters(), dState: d.state };
    S.step(60);
    out.arm = [a.arm, b.arm, d.arm]; out.still = Math.hypot(a.vel.x, a.vel.z) + Math.hypot(b.vel.x, b.vel.z); out.marker = S.marker(); out.pos = [[a.pos.x, a.pos.z], [b.pos.x, b.pos.z]];
    out.early = S.reports.length;
    S.step(Math.round(SW.TUNING.peds.reportTime * 60) - 60 + 4);
    out.reports = S.reports.map((q) => ({ id: q.id, after: q.t - t0, same: q.src === src, x: q.x, z: q.z }));
    S.step(8); out.after = S.reporters(); out.states = [a.state, b.state, d.state]; out.markerAfter = S.marker().count;
    S.step(360); out.late = S.reports.length; out.inBox = !!S.inBox;
    return out;
  });
  ok(r.wit.length === 3 && r.reporters.length === 2 && r.reporters.indexOf(r.ids[0]) >= 0 && r.reporters.indexOf(r.ids[1]) >= 0 && r.dState !== 'report', 'three people can see a crime: the nearest two stop to call it in ' + JSON.stringify({ wit: r.wit, reporters: r.reporters }));
  ok(r.arm[0] > 0.9 && r.arm[1] > 0.9 && r.arm[2] < 0.1 && r.still < 0.01, 'they stand still with the phone arm up (' + r.arm.map((x) => x.toFixed(2)) + ')');
  ok(r.marker && r.marker.count === 2 && r.marker.coral && r.marker.at.every((m, i) => m[1] > 2 && m[1] < 2.5 && r.pos.some((p) => Math.hypot(p[0] - m[0], p[1] - m[2]) < 0.05)), 'each has a coral marker above the head ' + JSON.stringify(r.marker && { count: r.marker.count, coral: r.marker.coral, y: r.marker.at.map((m) => +m[1].toFixed(2)) }));
  ok(r.early === 0 && r.reports.length === 1 && Math.abs(r.reports[0].after - RT) < 0.06 && r.reports[0].same && r.reports[0].x === 350 && r.reporters.indexOf(r.reports[0].id) >= 0, "'ped:report' comes once, " + RT + ' s after the crime, with the crime ' + JSON.stringify(r.reports));
  ok(r.after.length === 0 && r.markerAfter === 0 && r.late === 1 && r.states.every((s) => s === 'walk'), 'then both walk on and nobody reports it twice ' + JSON.stringify(r.states));

  r = await page.evaluate(() => {                        // one person: one reporter
    S.stage(); const a = SW.peds.add(358, 302.5); S.step(20);
    SW.emit('crime', { type: 'carjack', x: S.crime.x, z: S.crime.z, severity: 1 });
    const out = { reporters: S.reporters(), id: a.id }; S.step(Math.round(SW.TUNING.peds.reportTime * 60) + 6); out.reports = S.reports.length; return out;
  });
  ok(r.reporters.length === 1 && r.reporters[0] === r.id && r.reports === 1, 'one person in sight: exactly one reporter, one report ' + JSON.stringify(r));

  r = await page.evaluate(() => {                        // somebody near, but round the corner behind a building
    S.stage(); const C = SW.city, R = SW.TUNING.peds.witnessR;
    let spot = null;
    for (let cx = 372; cx >= 330 && !spot; cx -= 3) for (let z = 309; z <= 330 && !spot; z += 1) {
      if (Math.hypot(385.5 - cx, z - 298.5) > R - 3) continue;
      let hidden = true; for (let dz = -7; dz <= 7; dz++) if (C.sees(385.5, z + dz, cx, 298.5)) hidden = false;
      if (hidden) spot = { cx: cx, z: z };
    }
    if (!spot) return null;
    const a = SW.peds.add(385.5, spot.z); S.step(20);
    const d0 = Math.hypot(a.pos.x - spot.cx, a.pos.z - 298.5), wit = SW.peds.witnesses(spot.cx, 298.5, R, []).length, near = SW.peds.nearby(spot.cx, 298.5, R, []).length;
    SW.emit('crime', { type: 'hitcar', x: spot.cx, z: 298.5, severity: 1 });
    const out = { spot, d0, wit, near, reporters: S.reporters().length };
    S.step(Math.round(SW.TUNING.peds.reportTime * 60) + 120);
    out.reports = S.reports.length; out.state = a.state; out.d1 = Math.hypot(a.pos.x - spot.cx, a.pos.z - 298.5); out.sees = C.sees(a.pos.x, a.pos.z, spot.cx, 298.5);
    return out;
  });
  ok(r && r.near === 1 && r.d0 < 40 && r.wit === 0 && r.reporters === 0 && r.reports === 0, 'somebody ' + (r && r.d0.toFixed(0)) + ' m away behind a building: no line of sight, no reporter, no report ' + (r ? JSON.stringify(r) : '(no hidden spot found)'));

  r = await page.evaluate(() => {                        // out of range, in plain sight
    S.stage(); const a = SW.peds.add(310, 302.5); S.step(10);
    SW.emit('crime', { type: 'hitcar', x: 372, z: 298.5, severity: 1 });
    const out = { d: Math.hypot(a.pos.x - 372, a.pos.z - 298.5), reporters: S.reporters().length }; S.step(300); out.reports = S.reports.length; return out;
  });
  ok(r.d > 40 && r.reporters === 0 && r.reports === 0, 'somebody ' + r.d.toFixed(0) + ' m away in plain sight is too far (witnessR 40 m) ' + JSON.stringify(r));

  r = await page.evaluate(() => {                        // hit the reporter: the call is never made
    S.stage(); const a = SW.peds.add(356, 302.5); S.step(20);
    SW.emit('crime', { type: 'hitcar', x: S.crime.x, z: S.crime.z, severity: 1 }); S.step(60);
    const out = { before: a.state };
    SW.emit('veh:hitped', { pos: { x: a.pos.x - 2, z: a.pos.z }, yaw: Math.PI / 2, speed: 8 }, a, 8);
    out.hit = a.state; out.crime = !!a.crime; S.step(Math.round(SW.TUNING.peds.reportTime * 60) + 240); out.reports = S.reports.length; out.end = a.state; out.marker = S.marker().count; return out;
  });
  ok(r.before === 'report' && r.hit === 'tumble' && !r.crime && r.reports === 0 && r.marker === 0, 'a reporter who is hit never makes the call ' + JSON.stringify(r));

  r = await page.evaluate(() => {                        // two reporters, one is hit: the other still gets through
    S.stage(); const a = SW.peds.add(356, 302.5), b = SW.peds.add(364, 302.5); S.step(20);
    SW.emit('crime', { type: 'hitcar', x: S.crime.x, z: S.crime.z, severity: 1 }); S.step(30);
    const n = S.reporters().length;
    SW.emit('veh:hitped', { pos: { x: a.pos.x - 2, z: a.pos.z }, yaw: Math.PI / 2, speed: 8 }, a, 8);
    S.step(Math.round(SW.TUNING.peds.reportTime * 60)); return { n, reports: S.reports.map((q) => q.id), b: b.id };
  });
  ok(r.n === 2 && r.reports.length === 1 && r.reports[0] === r.b, 'with two reporters, hitting one leaves the other to call it in ' + JSON.stringify(r));

  if (!fake) {
    r = await page.evaluate(() => {                      // the player's car close by at speed scares the reporter off
      S.stage(); const a = SW.peds.add(356, 302.5); S.step(20);
      SW.emit('crime', { type: 'hitcar', x: S.crime.x, z: S.crime.z, severity: 1 }); S.step(45);
      const out = { before: a.state };
      const car = SW.vehicles.spawn('sedan', a.pos.x - 14, a.pos.z - 3.4, Math.PI / 2, { driver: null, sim: 'parked', owner: 'test' });
      out.entered = SW.vehicles.enter(car); car.vel.set(9, 0, 0); car.speed = 9; SW.input.set('moveZ', 0.6);
      let min = 99, scaredAt = -1, sp = 0;
      for (let k = 0; k < 150; k++) { S.step(1); const d = Math.hypot(car.pos.x - a.pos.x, car.pos.z - a.pos.z); if (a.state === 'report') min = Math.min(min, d); else if (scaredAt < 0) { scaredAt = d; sp = car.speed; out.then = a.state; } }
      SW.input.set('moveZ', 0); out.min = min; out.scaredAt = scaredAt; out.carSpeed = sp; out.hits = S.hits.length;
      S.step(Math.round(SW.TUNING.peds.reportTime * 60)); out.reports = S.reports.length; out.end = a.state; out.onWalk = SW.city.surface(a.pos.x, a.pos.z);
      SW.vehicles.exit(); SW.vehicles.remove(car); return out;
    });
    ok(r.before === 'report' && r.entered && r.then === 'flee' && r.scaredAt <= 4.05 && r.min >= 3.5 && r.hits === 0 && r.reports === 0, "the player's car passing within 4 m at speed scares a reporter off: no report " + JSON.stringify(r));

    r = await page.evaluate(() => {                      // the player's car crawling past does not
      S.stage(); const a = SW.peds.add(356, 302.5); S.step(20);
      SW.emit('crime', { type: 'hitcar', x: S.crime.x, z: S.crime.z, severity: 1 }); S.step(20);
      const car = SW.vehicles.spawn('sedan', a.pos.x - 1, a.pos.z - 3.4, Math.PI / 2, { driver: null, sim: 'parked', owner: 'test' });
      SW.vehicles.enter(car); const d = Math.hypot(car.pos.x - a.pos.x, car.pos.z - a.pos.z);
      S.step(Math.round(SW.TUNING.peds.reportTime * 60)); const out = { d, reports: S.reports.length };
      SW.vehicles.exit(); SW.vehicles.remove(car); return out;
    });
    ok(r.d < 4 && r.reports === 1, "the player's car standing " + r.d.toFixed(1) + ' m away does not: the report is made');
  }

  r = await page.evaluate(() => {                        // 'veh:hitped': thrown, lies, gets up, runs, walks on
    S.stage(); const a = SW.peds.add(356, 302.5); S.step(30);
    const veh = { pos: new THREE.Vector3(a.pos.x - 3, 0, a.pos.z), yaw: Math.PI / 2, speed: 10 }, x0 = a.pos.x;
    SW.emit('veh:hitped', veh, a, 10);
    const out = { first: a.state, seq: [a.state], top: 0, fleeSpeed: 0, ground: 0, downPitch: 0, flat: false, listed: true };
    for (let k = 0; k < 1500; k++) {
      S.step(1); if (a.state !== out.seq[out.seq.length - 1]) out.seq.push(a.state);
      if (SW.peds.list.indexOf(a) < 0) { out.listed = false; break; }
      if (a.state === 'tumble' || a.state === 'down' || a.state === 'getup') out.ground++;
      if (a.state === 'tumble') out.top = Math.max(out.top, a.y);
      if (a.state === 'down') { out.downPitch = a.pitch; out.thrown = a.pos.x - x0; if (a.y === 0) out.flat = true; }
      if (a.state === 'flee') out.fleeSpeed = Math.max(out.fleeSpeed, Math.hypot(a.vel.x, a.vel.z));
      if (out.seq.length >= 5 && a.state === 'walk' && !a.rejoin) break;
    }
    out.ground /= 60; out.end = a.state; out.surface = SW.city.surface(a.pos.x, a.pos.z); out.y = a.y; out.pitch = a.pitch; out.inBox = !!S.inBox; out.fleeFrom = Math.hypot(a.pos.x - veh.pos.x, a.pos.z - veh.pos.z);
    return out;
  });
  ok(r.first === 'tumble' && r.seq.slice(0, 5).join('>') === 'tumble>down>getup>flee>walk' && r.top > 0.15 && r.thrown > 1 && Math.abs(r.downPitch + Math.PI / 2) < 0.01 && r.flat, "'veh:hitped': the person is thrown, lies flat, gets up and runs (" + r.seq.join(' > ') + ', thrown ' + r.thrown.toFixed(1) + ' m, ' + r.top.toFixed(2) + ' m up)');
  ok(r.ground < 5 && r.fleeSpeed > 3.5 && r.listed && r.end === 'walk' && r.surface === 'walk' && r.y === 0 && r.pitch === 0 && !r.inBox, 'on the ground ' + r.ground.toFixed(1) + ' s, runs at ' + r.fleeSpeed.toFixed(1) + ' m/s, ends up walking on the sidewalk, never in a building, still in the list');

  if (!fake) {
    r = await page.evaluate(() => {                      // a real car, driven by the player, straight over somebody
      S.stage(); const a = SW.peds.add(356, 302.5); S.step(30);
      const car = SW.vehicles.spawn('sedan', a.pos.x - 2.25 - 0.9, a.pos.z, Math.PI / 2, { driver: null, sim: 'parked', owner: 'test' });
      SW.vehicles.enter(car); car.vel.set(10, 0, 0); car.speed = 10; SW.input.set('moveZ', 1);
      const out = { seq: [a.state], ground: 0 };
      for (let k = 0; k < 900; k++) { if (k === 20) { SW.input.set('moveZ', 0); SW.input.set('brake', 1); } S.step(1); if (a.state !== out.seq[out.seq.length - 1]) out.seq.push(a.state); if (a.state === 'tumble' || a.state === 'down' || a.state === 'getup') out.ground++; if (SW.peds.list.indexOf(a) < 0) { out.gone = true; break; } }
      SW.input.set('brake', 0); out.hits = S.hits.filter((h) => h.id === a.id).length; out.crimes = S.crimes.filter((c) => c.type === 'hitped').length; out.ground /= 60; out.end = a.state; out.y = a.y; out.inBox = !!S.inBox;
      SW.vehicles.exit(); SW.vehicles.remove(car); return out;
    });
    ok(r.hits >= 1 && r.seq.indexOf('tumble') >= 0 && r.seq.indexOf('getup') >= 0 && r.seq.lastIndexOf('flee') > r.seq.indexOf('getup') && r.crimes >= 1, "a real car driven into somebody: vehicle.js emits 'veh:hitped' and a 'hitped' crime, the person tumbles, gets up and runs (" + r.seq.join(' > ') + ') ' + JSON.stringify({ hits: r.hits, crimes: r.crimes }));
    ok(r.ground < 6 && r.y === 0 && r.end !== 'down' && r.end !== 'tumble' && r.end !== 'getup' && !r.inBox, 'and is not left on the ground (' + r.ground.toFixed(1) + ' s down, ends ' + r.end + ')');
  }

  r = await page.evaluate(() => {                        // eject() with the streets full: the cap still holds
    S.stage(); const cap = SW.TUNING.budget.peds, P = SW.peds; let n = 0;
    for (let k = 0; k < 60 && P.list.length < cap; k++) { if (P.add(306 + (k % 26) * 3, k < 26 ? 302.5 : 289.5)) n++; }
    S.step(5); const full = P.list.length;
    const c = SW.R.camera; c.position.set(350, 3, 296); c.lookAt(250, 1, 296);            // look west: the people to the east are behind the camera
    __sw.step(1);
    const e = P.eject(340, 296), out = { full, cap, after: P.list.length, ejected: !!e, state: e && e.state, inList: e && P.list.indexOf(e) >= 0 };
    for (let k = 0; k < 420; k++) { __sw.step(1); }
    out.end = e && e.state; out.surface = e && SW.city.surface(e.pos.x, e.pos.z); out.max = P.list.length; return out;
  });
  ok(r.full === r.cap && r.ejected && r.after === r.cap && r.state === 'flee' && r.inList, 'eject() with the streets full: the driver appears running and the count stays at the cap ' + JSON.stringify(r));
  ok(r.end === 'walk' && r.surface === 'walk', 'and the thrown-out driver ends up walking on a sidewalk');

  // ---- the bodies (js/crowd.js): every look has its close shape, stands and walks on the ground and is the size of a person
  const crowd = await page.evaluate(() => {
    const K = SW.crowd, ks = Object.keys(K.LOOKS), out = { looks: ks.length, bad: [], tris: [0, 0] }, c = SW.R.camera; for (let i = 0; i < ks.length + 2; i++) { K.begin(1 / 60); K.end(); }
    const col = (k) => SW.lin(SW.PAL[k]), dress = (b, k) => { const L = K.LOOKS[k], type = L.type || 'local', long = type === 'local' ? L.sleeves : SW.PED_TYPES[type].sleeves === 1; for (let id = 1; id < 4000; id++) { const p = { id: id, type: type, cTop: col('clothA'), cLegs: col('clothF'), cSkin: col('skinB'), cHair: col('ink'), cArm: null }; p.cArm = long ? p.cTop : p.cSkin; K.dress(b, p); if (b.look.id === k) return true; } return false; };
    // where the shader puts every corner of a shape
    const box = (geo, b) => { const P = geo.attributes.position, I = geo.attributes.fBone, W = geo.attributes.fWeight, B = geo.attributes.fPart, d = K.data, r = b.row * K.COLS * 4, bits = d[r + 51 * 4], o = { lo: 9, hi: -9, wide: 0, nan: 0 };
      for (let i = 0; i < P.count; i++) { const m = B.getY(i); if (m && !(m & bits)) continue; let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (!w) continue; const q = r + I.getComponent(i, k) * 12, e = (a) => d[q + a * 4] * P.getX(i) + d[q + a * 4 + 1] * P.getY(i) + d[q + a * 4 + 2] * P.getZ(i) + d[q + a * 4 + 3]; x += w * e(0); y += w * e(1); z += w * e(2); }
        if (!(x === x && y === y && z === z)) o.nan++; o.lo = Math.min(o.lo, y); o.hi = Math.max(o.hi, y); o.wide = Math.max(o.wide, Math.hypot(x - b.x, z - b.z)); } return o; };
    const m = { x: 330, y: 0.04, z: 304, yaw: 0.7, pitch: 0, ph: 0, speed: 0, cycle: 1.4, arm: 0, state: 'walk', fall: 0, spin: 0 }, b = K.bodies[0];
    for (const k of ks) {
      if (!dress(b, k)) { out.bad.push(k + ' is never worn'); continue; } const L = K.LOOKS[k]; if (!L.geo) { out.bad.push(k + ' has no close shape'); continue; } if (L.geo.tris > 4200) out.bad.push(k + ' has ' + L.geo.tris + ' triangles'); out.tris = [Math.max(out.tris[0], L.geo.tris), K.plain.tris];
      const see = (what, lo, hi, wide) => { for (const g of [L.geo, K.plain]) { const q = box(g, b), n = k + (g === K.plain ? ' (plain) ' : ' ') + what; if (q.nan || q.lo < lo[0] || q.lo > lo[1] || q.hi < hi[0] || q.hi > hi[1] || q.wide > wide) out.bad.push(n + ' ' + JSON.stringify(q)); } };
      const go = (n, o) => { Object.assign(m, { speed: 0, arm: 0, state: 'walk', pitch: 0, fall: 0 }, o); for (let i = 0; i < n; i++) { m.ph += m.speed / 60 * Math.PI * 2 / m.cycle; m.x += Math.sin(m.yaw) * m.speed / 60; m.z += Math.cos(m.yaw) * m.speed / 60; K.begin(1 / 60); K.put(b, m); } };
      m.x = 330; m.z = 304; go(30, {}); see('standing', [0.0, 0.09], [1.6, 2.0], 0.62); for (let i = 0; i < 6; i++) { go(9, { speed: 1.3 }); see('walking', [-0.02, 0.11], [1.55, 2.0], 0.95); }
      go(40, { arm: 1, state: 'report' }); see('on the phone', [0.0, 0.09], [1.6, 2.0], 0.7); go(20, { state: 'down', pitch: -Math.PI / 2 }); see('lying down', [-0.06, 0.12], [0.3, 0.8], 1.6); for (let i = 1; i < 6; i++) { go(6, { state: 'getup', fall: 1 - i / 6, pitch: -Math.PI / 2 * (1 - i / 6) }); see('getting up', [-0.09, 0.12], [0.5, 2.0], 1.5); }
    }
    // close up from T.nearIn, never more than T.nearMax of them, and everybody in view is drawn exactly once
    K.begin(0); K.bodies.slice(0, 14).forEach((q, i) => { dress(q, ks[i % ks.length]); q.snap = true; }); c.position.set(330, 1.7, 300); c.lookAt(330, 1.2, 310); c.updateMatrixWorld(true); K.begin(0); K.bodies.slice(0, 14).forEach((q, i) => { Object.assign(m, { x: 327 + (i % 7), z: 305 + (i < 7 ? 0 : 25), speed: 0, state: 'walk', pitch: 0, arm: 0 }); K.put(q, m); }); K.end();
    out.lod = { near: K.stats.near, far: K.stats.far, first: K.bodies.slice(0, 7).filter((q) => q.near).length, max: K.TUNING.nearMax }; return out;
  });
  ok(crowd.looks >= 13 && crowd.bad.length === 0, crowd.looks + ' looks, each in its close shape (at most ' + crowd.tris[0] + ' triangles) and the plain one (' + crowd.tris[1] + '), stand, walk, phone and lie down on the ground ' + JSON.stringify(crowd.bad.slice(0, 4)));
  ok(crowd.lod.first === 7 && crowd.lod.near === 7 && crowd.lod.near + crowd.lod.far === 14, 'seven people close by wear the close shape, seven further off the plain one ' + JSON.stringify(crowd.lod));

  const e1 = await page.evaluate(() => SW.errors.slice());
  ok(e1.length === 0, 'no system errors ' + JSON.stringify(e1).slice(0, 300));
  await browser.close();

  // ---- Low quality: the smaller cap
  const low = await open(Object.assign({ low: true }, sysOpts));
  await low.page.evaluate(monitor);
  r = await low.page.evaluate(() => { T.noDraw(true); T.view(8); __sw.start(); M.reset(); M.run(1800, 600); return Object.assign(M.report(), { low: SW.low }); });
  ok(r.low && r.max <= 14 && r.max >= 5 && r.viol.length === 0, 'Low quality: at most 14 people (saw ' + r.max + '), ' + r.viol.length + ' violations');
  r.viol.forEach((v) => console.log('    ! ' + v));
  await low.browser.close();

  // ---- screenshots to look at
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const s = await open(Object.assign({ viewport: { width: 1280, height: 720 } }, sysOpts));
    await s.page.evaluate(monitor);
    await s.page.evaluate(() => { T.noDraw(true); T.view(0); __sw.start(); });
    for (let k = 0; k < 4; k++) await s.page.evaluate(() => { for (let i = 0; i < 300; i++) T.step(); });
    const look = (px, py, pz, tx, ty, tz) => s.page.evaluate(([px, py, pz, tx, ty, tz]) => {
      const c = SW.R.camera; T.noDraw(false);
      for (let k = 0; k < 40; k++) { c.position.set(px, py, pz); c.lookAt(tx, ty, tz); SW.R.follow(tx, tz); if (SW.stream && !SW.stream.pending && k > 2) break; SW.systems.forEach((q) => { if (q.frame) q.frame(1 / 60, 1); }); }
      c.position.set(px, py, pz); c.lookAt(tx, ty, tz); SW.systems.forEach((q) => { if (q.frame && (q.name === 'peds' || q.name === 'vehicles' || q.name === 'stream')) q.frame(1 / 60, 1); });
      c.position.set(px, py, pz); c.lookAt(tx, ty, tz); SW.R.draw(); T.noDraw(true);
      return { calls: SW.R.calls, tris: SW.R.tris, peds: SW.peds.list.length, cars: SW.vehicles.list.length };
    }, [px, py, pz, tx, ty, tz]);
    let info = await look(329, 3.4, 300.5, 392, 1.2, 297);
    await s.page.screenshot({ path: SHOTS + '/street.png' }); console.log('\nscreenshot ' + SHOTS + '/street.png ' + JSON.stringify(info));
    info = await look(352, 9, 281, 372, 0.5, 299);
    await s.page.screenshot({ path: SHOTS + '/street-high.png' }); console.log('screenshot ' + SHOTS + '/street-high.png ' + JSON.stringify(info));
    const rp = await s.page.evaluate(() => {             // the nearest person on the north sidewalk sees a crime on the road beside them
      let best = null, bd = 1e9; for (const p of SW.peds.list) { const d = Math.hypot(p.pos.x - 350, p.pos.z - 302.5); if ((p.state === 'walk' || p.state === 'wait') && d < bd) { bd = d; best = p; } }
      if (!best) return null;
      SW.emit('crime', { type: 'hitcar', x: best.pos.x + 2, z: best.pos.z - 5, severity: 1 });
      for (let k = 0; k < 70; k++) __sw.step(1);
      const q = SW.peds.list.filter((p) => p.state === 'report').sort((a, b) => Math.hypot(a.pos.x - best.pos.x, a.pos.z - best.pos.z) - Math.hypot(b.pos.x - best.pos.x, b.pos.z - best.pos.z))[0];
      return q ? { x: q.pos.x, z: q.pos.z, yaw: q.yaw, n: SW.peds.list.filter((p) => p.state === 'report').length } : null;
    });
    if (rp) {
      info = await look(rp.x + Math.sin(rp.yaw) * 3.6 + 1.2, 1.75, rp.z + Math.cos(rp.yaw) * 3.6, rp.x, 1.25, rp.z);
      await s.page.screenshot({ path: SHOTS + '/reporter.png' }); console.log('screenshot ' + SHOTS + '/reporter.png ' + JSON.stringify(Object.assign(info, rp)));
    } else console.log('no reporter to photograph');
    await s.browser.close();
  }

  const noise = errs.filter((e) => !/fonts|ERR_|404|favicon|GPU stall/.test(e));
  ok(noise.length === 0, 'no console errors ' + JSON.stringify(noise).slice(0, 400));
  console.log(fails.length ? '\nFAILED: ' + fails.length : '\nall peds checks passed');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
