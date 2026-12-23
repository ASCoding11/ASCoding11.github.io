/* Slickwater: heat and the Harbor Patrol. The crime-to-heat rule, the search zone, and the patrol cars' driving.
   (DESIGN.md, "Crime, witnesses and heat".) The Harbor Patrol is this game's own invented force.

     SW.heat.level      0..5 (this milestone builds TUNING.heat.built = 2)
     SW.heat.state      'clear'     no heat
                        'reported'  heat is on and units are on their way, but none has seen the player yet
                        'pursuit'   at least one unit can see the player right now
                        'search'    they had the player and lost sight: units comb the zone
     SW.heat.zone       { x, z, r } the search circle. It is centred where the player was when heat started and
                        re-centres ONLY while a unit sees the player; r is TUNING.heat.zoneR[level], 0 when clear
     SW.heat.seen       a unit can see the player right now
     SW.heat.easy       not 0: heat stays at level 1 with this many patrol cars (a mission sets it, and puts it back to 0)
     SW.heat.units      the live patrol vehicles (SW.vehicles objects), for the minimap
     SW.heat.timer      s left until heat clears (counts down only outside the zone and unseen), for the HUD
     SW.heat.bust       0..1, how close the player is to being caught, for the HUD
     SW.heat.suppress(on)   while on, crimes and witness reports are ignored (missions, scripted moments)
     SW.heat.add(n, x, z)   raise heat by n levels as if the player had been seen at x, z (default: where they are)
     SW.heat.add(n, x, z, true)   the same, phoned in: units comb x, z, nobody tells them where the player went,
                                  and they only half know the car, so one must be within half of seeR to be sure of it
                                  (a number instead of true: the caller goes on seeing them for that many seconds)
     SW.heat.clear()        drop to 0; units switch their sirens off and drive away

   HOW A CRIME BECOMES HEAT. A 'crime' counts only when somebody saw it:
     (a) a patrol unit within TUNING.heat.seeR with a clear line to it: at once;
     (b) otherwise a person: peds.js picks the witnesses and emits 'ped:report' when one has called it in;
     (c) with no peds.js loaded, every crime counts at once.
   Each counted crime adds weight to a rolling sum (severity 1 adds 1, severity 2 or more adds TUNING.patrol.heavy);
   the level is the highest LEVELS row whose 'sev' the sum has reached. The sum fades slowly but never below the
   current level's own threshold while heat is on. So one bump is level 1; a severe crime, or two more crimes while
   already at level 1, is level 2.

   A CHANGED CAR HELPS. Units remember what the player was in when last seen (or when the crime was called in). If
   the player is now in a different vehicle, a unit must be within half of seeR to recognise them. Getting out and
   walking does not count as a disguise.

   THE DRIVING. Each unit steers its own 'full' vehicle through veh.ctrl and nothing else, in four layers:
     perceive  a few times a second: can I see the player (range, SW.city.sees)?
     decide    a role from the level's row: 'chase' follows directly, 'flank' goes round by a parallel street to the
               crossroads ahead of the player, 'block' gets further ahead on the player's road and stops across it
     path      A* over the SW.city road graph (state = node + arrival direction, so turns cost), at most twice a
               second per unit, staggered
     steer     pure pursuit of a lane point ahead; slow for the corner; brake for walls (SW.city.raycast feelers),
               ambient cars and people; back up and re-aim after 2 s wedged
   Within TUNING.patrol.directR with a clear line a unit leaves the lanes and drives at the player: level 1 ('box')
   matches speed and closes gently, level 2 ('ram') aims at the rear quarter at full throttle. There is no
   rubber-banding: a unit has only what the 'cruiser' row of the handling table gives it. */
(function () {
  'use strict';
  const SW = window.SW, C = SW.city, TH = SW.TUNING.heat, LANE = SW.TUNING.world.lane;

  const TP = SW.TUNING.patrol = {
    heavy: 3,            // weight of a crime of severity 2 or more in the rolling sum (severity 1 weighs 1)
    sevDecay: 0.03,      // weight a second that the rolling sum fades by
    crimeGap: 1.2,       // s: crimes of one type this close in time and within crimeNear count once (one crash, many contacts)
    crimeNear: 12,       // m
    respond: 1.0,        // s from heat starting to the first unit being sent
    spawnGap: 1.2,       // s between one unit being sent and the next
    spawnMin: 90, spawnMax: 160,   // m from the player a unit may appear
    spawnLead: 4,        // s: a unit is placed and pointed for where the player's speed will have taken them this much later
    spawnV: 14,          // m/s a unit is already doing when it appears
    viewMargin: 0.14,    // extra tangent added to each side of the camera's view when deciding "in view"
    lookT: 0.2,          // s between a unit's sight checks
    pathT: 0.5,          // s between a unit's path plans
    roleT: 1,            // s between role hand-outs
    directR: 25, directOut: 34,    // m: inside directR with a clear line a unit leaves the lanes; it returns to them beyond directOut
    /* What a unit knows about its car comes from the 'cruiser' row of the handling table (veh.spec: topSpeed, brake,
       grip, steer, steerV, wheelbase). The next six are only used when a row does not give one. */
    top: 30, brake: 12, grip: 9,      // m/s, m/s2, m/s2
    wheelbase: 2.7, steer: 0.58, steerV: 7,   // m, rad of lock at a standstill, m/s where the lock has halved
    topEdge: 1.05,       // a patrol car's top speed is at least this x the fastest other car in the handling table (see patrolSpec)
    brakeUse: 0.6,       // share of the car's braking a unit plans with (the rest is margin)
    gripUse: 0.8,        // share of its grip it plans to corner with
    turnV: 9.5, uturnV: 4.5,   // m/s through a 90 degree turn, and when turning round
    searchV: 18, leaveV: 11, // m/s when combing the zone, and when driving away
    gapCar: 7, gapFoot: 3.4,     // m, centre to centre, where a unit stops by a stopped car (about 2.4 m clear of it: room to steer out) or a person
    bustR: 8.5,          // m: a unit this close to a slow player is catching them
    bustFoot: 3,         // s to be caught on foot (bustTime is for a car, which has to be turned round)
    easyBust: 8,         // s to be caught instead of bustTime while SW.heat.easy is set
    easeV: 2,            // m/s: how fast a unit nearer than gapCar to a stopped car backs off
    slowT: 1.5,          // s over which a car's movement is averaged when it is being caught, so that rocking to and fro is not getting away ...
    turnShare: 0.5,      // ... but fills the CAUGHT bar at only this share of the speed: time to turn the car round
    tireT: 80, tireFor: 80, tireV: 0.3, tireSee: 0.35,   // s of heat after which the patrol begins to ease off, s until it has; shares of its top speed and of its sight it has then given up
    easyTire: 3,         // the same, this many times sooner while SW.heat.easy is set
    ramV: 6,             // m/s: a car slower than this is hemmed in, not rammed
    ramRest: 4, ramBack: 20,   // s, m: a unit that has rammed drops back this far for this long before it tries again
    stuckV: 0.8, stuckT: 2, revT: 1.4,   // m/s, s, s: slower than stuckV for stuckT while wanting to move = wedged; back up for revT
    blockT: 2.6,         // s a blocking unit holds its stop across the road
    despawnR: 70,        // m: a leaving unit is removed beyond this once out of view
    strayR: 170, strayT: 3,   // m, s: a working unit this far away and out of view for this long is recalled (another is sent)
    avoidCost: 260, turnCost: 22, uturnCost: 140,   // m of extra path cost: the node a flanker keeps off, a 90 degree turn, a turn round
    tipT: 10,            // s after heat starts that callers keep the patrol told where the player is; after that, with no sighting, units only have the last place they were told
    fine: 40             // cash taken when caught
  };

  /* One row per heat level. units: cars fielded (never more than TUNING.budget.police). tactic: 'box' closes gently
     and stops the player, 'ram' hits the rear quarter. roles: handed out in this order, the nearest unit always
     taking the first. vmax, see, corner: m/s they go at most, and shares of seeR and of turnV: at level 1 they are not
     trying very hard, so a player in a slow car of their own can shake them by turning off a few times.
     Level 2 had four cars until December 2026, then three; later that month they also stopped going flat out (28 m/s,
     sight and corners a little under full) and stopped ramming without a break (ramRest), because a player in traffic
     got away in 1 chase in 5. tests/esc.js measures it.
     sev: the rolling crime weight that reaches the level. The zone radius is TUNING.heat.zoneR[i].
     Levels above TUNING.heat.built are not built: add rows 3 to 5 here (new tactics go in directTarget()). */
  const LEVELS = [
    { sev: 0, units: 0, tactic: 'none', vmax: 99, see: 1, corner: 1, roles: [] },
    { sev: 1, units: 2, tactic: 'box', vmax: 24, see: 0.85, corner: 0.75, roles: ['chase', 'flank'] },
    { sev: 3, units: 3, tactic: 'ram', vmax: 28, see: 0.9, corner: 0.78, roles: ['chase', 'flank', 'block'] }
  ];

  const H = SW.heat = { level: 0, state: 'clear', zone: { x: 0, z: 0, r: 0 }, seen: false, units: [], timer: 0, bust: 0, easy: 0, LEVELS: LEVELS };
  const MAXU = SW.TUNING.budget.police;
  const U = [];                                   // the unit records, a fixed pool
  for (let i = 0; i < MAXU; i++) U.push({ i: i, veh: null, role: 'chase', leave: false, sees: false, los: false, dist: 0, direct: false,
    lookT: 0, pathT: 0, path: new Int16Array(48), pdir: new Int8Array(48), pathN: 0, pathI: 0, gx: 0, gz: 0, goalNode: -1, vbase: 0,
    phase: 0, stuckT: 0, stuckN: 0, revT: 0, revSteer: 0, holdT: 0, holdSteer: 1, strayT: 0, restT: 0, pedT: 0, pedF: 1e9, pedR: 0, age: 0 });
  U.forEach((u) => { u.out = false; u.braking = false; });      // officer.js: the officer is out of this car; it is stopping for them to get out
  H._units = U;                                   // for tests and debugging only

  let suppressed = false, sev = 0, outT = 0, coldT = 0, avx = 0, avz = 0, atX = 0, atZ = 0, hotT = 0, bustT = 0, spawnT = 0, roleT = 0, everSeen = false, knownVeh = null;
  let repT = 0, tipped = false, phoned = false, kx = 0, kz = 0;       // when heat started; units are being told where the player is; phoned in, and nobody has seen them since; the last place they were known to be
  let lastDx = 0, lastDz = 1, ahead1 = -1, ahead2 = -1, behind = -1, rnd = SW.rng(4051);
  const pl = { ok: false, x: 0, z: 0, vx: 0, vz: 0, speed: 0, dx: 0, dz: 1, car: null };
  const NN = C.N + 1, DX = [1, -1, 0, 0], DZ = [0, 0, 1, -1];
  const tmp = { x: 0, z: 0 }, T = { x: 0, z: 0, vmax: 0 }, SPAWN_OPTS = { driver: 'patrol', sim: 'full', owner: 'heat' }, pedOut = [];
  /* SW.city.nearestEdge, kept off the one corner it cannot answer for (the crossroads at the far corner of the map,
     where there is no road onward in either direction): there the point is read as on the road just short of it. */
  const EDGE_MAX = C.N * C.CH - 0.01;
  const edgeAt = (x, z) => C.nearestEdge(x, x >= EDGE_MAX && z >= EDGE_MAX ? EDGE_MAX : z);
  const dirIx = (dx, dz) => (dx > 0 ? 0 : dx < 0 ? 1 : dz > 0 ? 2 : 3);

  function readPlayer() {
    const P = SW.player;
    if (!P || !P.pos) { pl.ok = false; pl.car = null; return; }
    pl.ok = true; pl.x = P.pos.x; pl.z = P.pos.z;
    const car = P.mode === 'car' && P.vehicle ? P.vehicle : null, v = car ? car.vel : P.vel;
    pl.car = car; pl.vx = v ? v.x : 0; pl.vz = v ? v.z : 0;
    pl.speed = Math.sqrt(pl.vx * pl.vx + pl.vz * pl.vz);
    if (pl.speed > 1) { pl.dx = pl.vx / pl.speed; pl.dz = pl.vz / pl.speed; }
    else { const yaw = car ? car.yaw : (P.yaw || 0); pl.dx = Math.sin(yaw); pl.dz = Math.cos(yaw); }
  }

  // ---- the camera's view. True when the point (a car's height above the ground) is inside the view, with a margin.
  function inView(x, z) {
    const cam = SW.R && SW.R.camera; if (!cam) return false;
    cam.updateMatrixWorld();
    const e = cam.matrixWorldInverse.elements, y = 0.8;
    const vx = e[0] * x + e[4] * y + e[8] * z + e[12], vy = e[1] * x + e[5] * y + e[9] * z + e[13], d = -(e[2] * x + e[6] * y + e[10] * z + e[14]);
    if (d < -4) return false;
    const tv = Math.tan(cam.fov * Math.PI / 360) + TP.viewMargin, th = Math.tan(cam.fov * Math.PI / 360) * cam.aspect + TP.viewMargin, dd = Math.max(d, 0);
    return Math.abs(vx) <= dd * th + 4 && Math.abs(vy) <= dd * tv + 4;
  }
  H._inView = inView;
  /* In view and not hidden behind a building from where the camera is. */
  function visible(x, z) { const cam = SW.R && SW.R.camera; return !!cam && inView(x, z) && C.sees(cam.position.x, cam.position.z, x, z); }

  // ---- crimes
  const ring = [];
  for (let i = 0; i < 12; i++) ring.push({ type: '', x: 0, z: 0, t: -1e9, counted: false });
  let ringI = 0;
  function remember(c, counted) { const r = ring[ringI]; ringI = (ringI + 1) % ring.length; r.type = c.type; r.x = c.x; r.z = c.z; r.t = SW.time; r.counted = counted; return r; }
  function recall(c, within) {
    let best = null;
    for (let i = 0; i < ring.length; i++) { const r = ring[i]; if (r.type === c.type && SW.time - r.t <= within && SW.dist2(r.x, r.z, c.x, c.z) <= TP.crimeNear * TP.crimeNear && (!best || r.t > best.t)) best = r; }
    return best;
  }
  function unitSeesPoint(x, z) {
    for (let i = 0; i < MAXU; i++) { const u = U[i]; if (!u.veh) continue; const p = u.veh.pos; if (SW.dist2(p.x, p.z, x, z) <= TH.seeR * TH.seeR && C.sees(p.x, p.z, x, z)) return true; }
    return false;
  }
  function count(c) {
    const cap = LEVELS[Math.min(TH.built, LEVELS.length - 1)].sev;
    sev = Math.min(cap, sev + ((c.severity | 0) >= 2 ? TP.heavy : 1));
    let want = 0;
    for (let l = 1; l < LEVELS.length && l <= TH.built; l++) if (sev >= LEVELS[l].sev) want = l;
    outT = 0;
    if (want > H.level) setLevel(want, c.x, c.z, false);
  }
  SW.on('crime', (c) => {
    if (!c) return;
    if (suppressed) { remember(c, true); return; }                     // a later report of it is ignored too
    if (recall(c, TP.crimeGap)) return;
    if (!SW.peds || unitSeesPoint(c.x, c.z)) { remember(c, true); count(c); } else remember(c, false);
  });
  SW.on('ped:report', (ped, c) => {
    if (!c || suppressed) return;
    const r = recall(c, 60);
    if (r) { if (r.counted) return; r.counted = true; } else remember(c, true);
    count(c);
  });

  /* x, z: where the zone goes when heat starts (the player's own position when they are known). force: re-centre
     even when heat was already on (SW.heat.add). */
  function setLevel(n, x, z, force, quiet) {
    const old = H.level; n = SW.clamp(n | 0, 0, H.easy ? 1 : Math.min(TH.built, LEVELS.length - 1));
    if (n === 0) { H.clear(); return; }
    H.level = n; H.zone.r = TH.zoneR[n]; coldT = 0;
    if (sev < LEVELS[n].sev) sev = LEVELS[n].sev;
    if (n > old) hotT = 0;
    if (old === 0 || force) {
      readPlayer();
      if (force || !pl.ok) { H.zone.x = x; H.zone.z = z; } else { H.zone.x = pl.x; H.zone.z = pl.z; }
      outT = 0;
      if (old === 0) {
        avx = avz = 0; atX = pl.x; atZ = pl.z; H.state = 'reported'; H.seen = false; everSeen = false; phoned = !!quiet; knownVeh = quiet ? null : pl.car; repT = quiet ? (quiet === true ? -1e9 : SW.time - TP.tipT + quiet) : SW.time; kx = H.zone.x; kz = H.zone.z; lastDx = pl.dx; lastDz = pl.dz; bustT = 0; H.bust = 0; spawnT = TP.respond; roleT = 0; ahead1 = ahead2 = behind = -1;
        for (let i = 0; i < MAXU; i++) { const u = U[i]; if (u.veh) { u.leave = false; u.phase = 0; u.pathT = 0; u.goalNode = -1; } }      // cars still driving away turn back
      }
    }
    H.timer = TH.lose;
    if (n !== old) SW.emit('heat:change', n, old);
  }
  H.suppress = (on) => { suppressed = !!on; };
  H.add = (n, x, z, quiet) => {
    readPlayer();
    if (x === undefined || z === undefined) { x = pl.ok ? pl.x : H.zone.x; z = pl.ok ? pl.z : H.zone.z; }
    const want = Math.min(Math.min(TH.built, LEVELS.length - 1), H.level + Math.max(1, n | 0));
    setLevel(want, x, z, true, quiet);
  };
  H.clear = () => {
    const old = H.level;
    H.level = 0; H.state = 'clear'; H.seen = false; H.zone.r = 0; H.timer = 0; H.bust = 0; sev = 0; outT = 0; bustT = 0; tipped = phoned = false;
    for (let i = 0; i < MAXU; i++) { const u = U[i]; if (!u.veh) continue; u.leave = true; u.sees = false; u.direct = false; u.holdT = 0; u.goalNode = -1; u.pathT = 0; u.veh.siren = false; }
    if (old !== 0) SW.emit('heat:change', 0, old);
  };

  // ---- units coming and going
  /* THE ONE EDGE. The design gives patrol cars a modest top-speed edge and nothing else. That edge belongs in the
     'cruiser' row of the handling table (vehicle.js). Until that row has it, a patrol unit drives a copy of the row
     with topSpeed raised to topEdge x the fastest other car's (acceleration, grip and brakes untouched). When the
     row is already that fast this returns the row itself and does nothing. */
  let pSpec = null, pSpecOf = null;
  function patrolSpec(row) {
    if (!row || !row.topSpeed || !SW.vehicles || !SW.vehicles.TYPES) return row;
    if (pSpecOf === row) return pSpec;
    let fastest = 0; const TY = SW.vehicles.TYPES;
    for (const id in TY) if (TY[id] !== row && TY[id].topSpeed > fastest) fastest = TY[id].topSpeed;
    pSpecOf = row; pSpec = row;
    if (row.topSpeed < fastest * TP.topEdge) {
      pSpec = Object.create(row); pSpec.topSpeed = fastest * TP.topEdge;
      if (row.dragK) pSpec.dragK = row.dragK * (row.topSpeed * row.topSpeed) / (pSpec.topSpeed * pSpec.topSpeed);       // drag balances the same engine at the new top speed
    }
    return pSpec;
  }
  function syncUnits() { let n = 0; for (let i = 0; i < MAXU; i++) if (U[i].veh) H.units[n++] = U[i].veh; H.units.length = n; }
  function release(u, remove) {
    const v = u.veh; if (!v) return;
    v.siren = false;
    if (remove && SW.vehicles && SW.vehicles.remove) SW.vehicles.remove(v);
    u.veh = null; u.sees = false; u.los = false; u.direct = false; u.leave = false; u.out = u.braking = false; syncUnits();
  }
  function removeAll() { for (let i = 0; i < MAXU; i++) release(U[i], true); }

  /* SPAWNING FAIRLY. A unit appears on a lane centre, spawnMin..spawnMax from the player, outside the camera's view
     (with a margin), with a building between it and the player, on a lane that runs toward the player, and clear of
     other cars. Among such spots the ones ahead of or beside the player's travel are preferred, and ones away from
     the other units. When there is no such spot nothing spawns and the search is tried again shortly. */
  function trySpawn() {
    if (!SW.vehicles || !SW.vehicles.spawn || !pl.ok) return false;
    let slot = null; for (let i = 0; i < MAXU; i++) if (!U[i].veh) { slot = U[i]; break; }
    if (!slot) return false;
    const pi = Math.round((pl.x - 8) / C.CH), pj = Math.round((pl.z - 8) / C.CH), list = SW.vehicles.list;
    let best = -1e9, bx = 0, bz = 0, byaw = 0;
    const lead = pl.car ? Math.min(pl.speed, 26) * TP.spawnLead : 0, qx = phoned ? kx : SW.clamp(pl.x + pl.dx * lead, 0, C.W), qz = phoned ? kz : SW.clamp(pl.z + pl.dz * lead, 0, C.W);    // where they will be when the unit gets going (phoned in: where they were said to be)
    for (let j = pj - 2; j <= pj + 2; j++) for (let i = pi - 2; i <= pi + 2; i++) {
      if (i < 0 || j < 0 || i > C.N || j > C.N) continue;
      const out = C.nodes[i + j * NN].out;
      for (let k = 0; k < out.length; k++) {
        const e = C.edges[out[k]];
        for (let q = 0; q < 3; q++) {
          C.lanePos(e, 16 + q * 28 + rnd() * 12, tmp);
          const x = tmp.x, z = tmp.z, ddx = pl.x - x, ddz = pl.z - z, d = Math.sqrt(ddx * ddx + ddz * ddz);
          if (d < TP.spawnMin + 2 || d > TP.spawnMax - 2) continue;
          const tqx = qx - x, tqz = qz - z, dq = Math.abs(tqx) + Math.abs(tqz);
          if (tqx * e.dx + tqz * e.dz < 0.2 * Math.sqrt(tqx * tqx + tqz * tqz)) continue;      // the lane must run toward the player (toward where they are heading, when they are moving)
          if (C.surface(x, z) !== 'road') continue;
          if (inView(x, z)) continue;
          if (C.sees(x, z, pl.x, pl.z)) continue;
          let clear = true, crowd = 0;
          if (list) for (let m = 0; m < list.length; m++) { const o = list[m].pos, d2 = SW.dist2(o.x, o.z, x, z); if (d2 < 100) { clear = false; break; } if (d2 < 1600 && list[m].driver === 'patrol') crowd++; }
          if (!clear) continue;
          const score = (phoned ? 30 : -30) * (ddx * pl.dx + ddz * pl.dz) / d - dq * 0.25 - crowd * 40 + rnd() * 12;
          if (score > best) { best = score; bx = x; bz = z; byaw = e.yaw; }
        }
      }
    }
    if (best === -1e9) return false;
    const v = SW.vehicles.spawn('cruiser', bx, bz, byaw, SPAWN_OPTS);
    if (!v) return false;
    if (v.sim !== 'full') { SW.vehicles.remove(v); return false; }     // no full-physics slot free just now (TUNING.budget.fullSim): try again shortly
    v.siren = true; v.spec = patrolSpec(v.spec);
    if (typeof v.speed === 'number' && v.vel) { v.speed = TP.spawnV; v.vel.x = Math.sin(byaw) * TP.spawnV; v.vel.z = Math.cos(byaw) * TP.spawnV; }      // already rolling: it was on its way
    const u = slot;
    u.veh = v; u.leave = false; u.sees = false; u.los = false; u.direct = false; u.role = 'chase'; u.phase = 0; u.goalNode = -1;
    u.lookT = u.i * 0.05; u.pathT = 0; u.pathN = 0; u.pathI = 0; u.stuckT = 0; u.stuckN = 0; u.revT = 0; u.holdT = 0; u.strayT = 0; u.restT = 0; u.pedT = 0; u.pedF = 1e9; u.age = 0;
    u.dist = Math.sqrt(SW.dist2(bx, bz, pl.x, pl.z));
    syncUnits(); roleT = 0;
    return true;
  }

  // ---- roles, and the crossroads ahead of the player that flankers and blockers make for
  function assignRoles() {
    const roles = LEVELS[H.level].roles; let near = null;
    for (let i = 0; i < MAXU; i++) { const u = U[i]; if (u.veh && !u.leave && (!near || u.dist < near.dist)) near = u; }
    let k = 1;
    for (let i = 0; i < MAXU; i++) { const u = U[i]; if (!u.veh || u.leave) continue; if (u === near) u.role = roles[0] || 'chase'; else { u.role = roles[Math.min(k, roles.length - 1)] || 'chase'; k++; } }
    if (!H.seen && !tipped) return;
    const ne = edgeAt(pl.x, pl.z); let e = ne.edge, s = ne.s;
    if (pl.dx * e.dx + pl.dz * e.dz < 0) { e = C.edge(e.b, e.a); s = e.len - s; }
    behind = e.a; ahead1 = e.b;
    if (e.len - s < 25 + pl.speed) { const n = C.nodes[e.b], o = C.edge(e.b, (n.i + e.dx) + (n.j + e.dz) * NN); if (o && n.i + e.dx >= 0 && n.i + e.dx <= C.N) { ahead1 = o.b; behind = e.b; } }
    const n1 = C.nodes[ahead1], i2 = n1.i + e.dx, j2 = n1.j + e.dz;
    ahead2 = i2 >= 0 && j2 >= 0 && i2 <= C.N && j2 <= C.N ? i2 + j2 * NN : ahead1;
  }

  // ---- path: A* over (node, arrival direction). All buffers are fixed.
  const NS = NN * NN * 4, gS = new Float32Array(NS), fS = new Float32Array(NS), from = new Int16Array(NS), mark = new Uint16Array(NS), open = new Int16Array(NS);
  let cornerA = 7;                                // m/s2, the braking the unit being driven plans with (set in drive)
  let gen = 0, no = 0, pA = null, pB = null, pca = 0, pcb = 0;
  /* mark[st] === gen: open in this search; gen + 1: closed in this search (gen moves on by 2 a search) */
  function push(st, g, par) {
    if (mark[st] === gen + 1) return;
    if (mark[st] === gen && gS[st] <= g) return;
    const n = C.nodes[st >> 2]; let h = Math.abs(n.x - pA.x) + Math.abs(n.z - pA.z) + pca;
    if (pB) { const h2 = Math.abs(n.x - pB.x) + Math.abs(n.z - pB.z) + pcb; if (h2 < h) h = h2; }
    if (mark[st] !== gen) { open[no++] = st; mark[st] = gen; }
    gS[st] = g; fS[st] = g + h; from[st] = par;
  }
  /* Plans from the unit's place and heading to a goal that is either a node (gb < 0) or a point on the edge between
     nodes ga and gb, ca and cb metres from each. avoid is a node to keep off (or -1). Returns false if no path. */
  function plan(u, ga, ca, gb, cb, avoid) {
    const v = u.veh, x = v.pos.x, z = v.pos.z, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    const ne = edgeAt(x, z); let e = ne.edge, s = ne.s;
    if (fx * e.dx + fz * e.dz < 0) { e = C.edge(e.b, e.a); s = e.len - s; }
    u.pathN = 0; u.pathI = 0;
    if (gb >= 0 && ((e.a === ga && e.b === gb) || (e.a === gb && e.b === ga))) return true;       // same stretch of road: straight to the point
    if (++gen > 65000) { gen = 1; mark.fill(0); }
    pA = C.nodes[ga]; pB = gb >= 0 ? C.nodes[gb] : null; pca = ca; pcb = cb; no = 0;
    let found = -1;
    const d0 = dirIx(e.dx, e.dz);
    push(e.b * 4 + d0, e.len - s, -1);
    push(e.a * 4 + (d0 ^ 1), s + TP.uturnCost + Math.abs(v.speed || 0) * 4, -1);
    while (no > 0) {
      let bi = 0; for (let k = 1; k < no; k++) if (fS[open[k]] < fS[open[bi]]) bi = k;
      const st = open[bi]; open[bi] = open[--no]; mark[st] = gen + 1;
      const node = st >> 2, dir = st & 3;
      if (node === ga || node === gb) { found = st; break; }
      const o = C.nodes[node].out;
      for (let k = 0; k < o.length; k++) {
        const ed = C.edges[o[k]], nd = dirIx(ed.dx, ed.dz);
        const turn = nd === dir ? 0 : nd === (dir ^ 1) ? TP.uturnCost : TP.turnCost;
        push(ed.b * 4 + nd, gS[st] + ed.len + turn + (ed.b === avoid ? TP.avoidCost : 0), st);
      }
    }
    gen++;                                                              // so the next search's gen is clear of this one's "closed"
    if (found < 0) return false;
    let n = 0; for (let st = found; st >= 0; st = from[st]) n++;
    if (n > u.path.length) return false;
    u.pathN = n; for (let st = found, k = n - 1; st >= 0; st = from[st], k--) { u.path[k] = st >> 2; u.pdir[k] = st & 3; }
    return true;
  }
  function planPoint(u, x, z) {
    const ne = edgeAt(x, z), e = ne.edge; u.gx = x; u.gz = z;
    return plan(u, e.a, ne.s, e.b, e.len - ne.s, -1);
  }
  function planNode(u, node, avoid) { const n = C.nodes[node]; u.gx = n.x; u.gz = n.z; return plan(u, node, 0, -1, 0, avoid); }
  function nodeNear(x, z) { return SW.clamp(Math.round((x - 8) / C.CH), 0, C.N) + SW.clamp(Math.round((z - 8) / C.CH), 0, C.N) * NN; }

  /* Decide where this unit is going and plan the way there. */
  function replan(u) {
    const v = u.veh, x = v.pos.x, z = v.pos.z;
    if (u.leave) {                                                      // away from the player, to be removed out of sight
      if (u.goalNode < 0 || SW.dist2(x, z, u.gx, u.gz) < 400) {
        let ax = x - pl.x, az = z - pl.z; const l = Math.sqrt(ax * ax + az * az) || 1; ax /= l; az /= l;
        u.goalNode = nodeNear(x + ax * 260 + (rnd() - 0.5) * 120, z + az * 260 + (rnd() - 0.5) * 120);
      }
      planNode(u, u.goalNode, -1); u.vbase = TP.leaveV; return;
    }
    if (H.state === 'pursuit' || tipped) {                              // somebody has eyes on the player (or callers do): everyone knows where they are
      u.phase = 0; u.vbase = 99;
      /* A moving car is cut off, not followed: every unit that is not already behind the player makes for the
         crossroads ahead of them (the blocker for the one beyond), flankers keeping off the player's own road. */
      if (pl.car && pl.speed > 4 && ahead1 >= 0 && (u.role !== 'chase' || (x - pl.x) * pl.dx + (z - pl.z) * pl.dz > -15)) {
        const node = u.role === 'block' ? ahead2 : ahead1, n = C.nodes[node];
        if (SW.dist2(x, z, n.x, n.z) > 484) { planNode(u, node, u.role === 'chase' ? -1 : behind); return; }
      }
      planPoint(u, pl.x, pl.z); return;
    }
    /* lost (or never found): first to the last place the player was known to be (flankers to the crossroads beyond
       it), then on along the way they were heading, then round the zone's crossroads at random */
    if (u.phase > 0 && SW.dist2(x, z, u.gx, u.gz) < 324) { u.phase++; u.goalNode = -1; }
    if (u.phase === 0) {
      u.vbase = 99;
      if (SW.dist2(x, z, kx, kz) < 400) { u.phase = 1; u.goalNode = -1; }
      else if (u.role !== 'chase' && ahead1 >= 0) { u.phase = 1; u.goalNode = u.role === 'block' ? ahead2 : ahead1; }
      else { planPoint(u, kx, kz); return; }
    }
    u.vbase = u.phase === 1 ? 99 : TP.searchV;
    if (u.goalNode < 0) {
      if (u.phase === 1) u.goalNode = nodeNear(kx + lastDx * 80, kz + lastDz * 80);
      else {
        for (let k = 0; k < 6; k++) {
          const a = rnd() * 6.283, r = Math.sqrt(rnd()) * H.zone.r, nd = nodeNear(H.zone.x + Math.sin(a) * r, H.zone.z + Math.cos(a) * r), n = C.nodes[nd];
          u.goalNode = nd; if (SW.dist2(x, z, n.x, n.z) > 3600) break;
        }
      }
    }
    planNode(u, u.goalNode, -1);
  }

  /* The lane point a look-ahead distance along the unit's path, and the speed the next corner allows: into T. */
  function follow(u, x, z, speed) {
    const L = SW.clamp(7 + speed * 0.5, 9, 22);
    let n = null, dx = 0, dz = 0, t = 0;
    while (u.pathI < u.pathN) {
      n = C.nodes[u.path[u.pathI]]; dx = DX[u.pdir[u.pathI]]; dz = DZ[u.pdir[u.pathI]];
      t = (n.x - x) * dx + (n.z - z) * dz;
      if (t < 9) { u.pathI++; continue; }                               // into the crossroads: on to the next leg
      break;
    }
    T.vmax = 99;
    if (u.pathI >= u.pathN) { T.x = u.gx; T.z = u.gz; return; }
    let ex, ez;                                                         // the direction after this node
    if (u.pathI + 1 < u.pathN) { ex = DX[u.pdir[u.pathI + 1]]; ez = DZ[u.pdir[u.pathI + 1]]; }
    else { const gx = u.gx - n.x, gz = u.gz - n.z; if (Math.abs(gx) < 6 && Math.abs(gz) < 6) { ex = dx; ez = dz; } else if (Math.abs(gx) > Math.abs(gz)) { ex = Math.sign(gx); ez = 0; } else { ex = 0; ez = Math.sign(gz); } }
    if (t - L >= 8) { T.x = n.x - dx * (t - L) - dz * LANE; T.z = n.z - dz * (t - L) + dx * LANE; }
    else { const over = 8 + L - (t - 8); T.x = n.x + ex * over - ez * LANE; T.z = n.z + ez * over + ex * LANE; }
    const dot = dx * ex + dz * ez;
    if (dot < 0.5) { const vc = dot < -0.5 ? TP.uturnV : TP.turnV * LEVELS[H.level].corner; T.vmax = Math.sqrt(vc * vc + 2 * cornerA * Math.max(0, t - 15)); }
  }

  /* Distance along a ray to the first wall or the world edge; len when it is clear. */
  function feel(x, z, dx, dz, len) {
    let ex = x + dx * len, ez = z + dz * len, f = 1; const W = C.W, m = 1.5;
    if (ex < m && dx < 0) f = Math.min(f, (x - m) / (x - ex)); if (ex > W - m && dx > 0) f = Math.min(f, (W - m - x) / (ex - x));
    if (ez < m && dz < 0) f = Math.min(f, (z - m) / (z - ez)); if (ez > W - m && dz > 0) f = Math.min(f, (W - m - z) / (ez - z));
    if (f < 0) f = 0;
    ex = x + dx * len * f; ez = z + dz * len * f;
    return len * f * C.raycast(x, z, ex, ez);
  }

  /* Within directR with a clear line: where to aim and how fast, by the level's tactic. Sets T.x, T.z, T.vmax and
     returns true when the unit means to be standing still (so standing is not mistaken for being wedged). */
  function directTarget(u, x, z, fx, fz, speed, dist, top) {
    const tl = SW.clamp(dist / Math.max(6, Math.abs(speed)), 0, 1), ix = pl.x + pl.vx * tl, iz = pl.z + pl.vz * tl;       // lead the target
    const prx = -pl.dz, prz = pl.dx, tactic = LEVELS[H.level].tactic;
    if (pl.car && tactic === 'ram' && pl.speed > TP.ramV) {             // level 2: the rear quarter, to spin them
      if (u.restT <= 0 && dist < 4.8) u.restT = TP.ramRest;
      if (u.restT > 0) { T.x = ix; T.z = iz; T.vmax = Math.min(top, Math.max(0, pl.speed + (dist - TP.ramBack) * 0.8)); return false; }
      const side = ((x - pl.x) * prx + (z - pl.z) * prz) >= 0 ? 1 : -1;
      T.x = ix - pl.dx * 1.3 + prx * side * 0.8; T.z = iz - pl.dz * 1.3 + prz * side * 0.8; T.vmax = top; return false;
    }
    const gap = pl.car ? TP.gapCar : TP.gapFoot, along = pl.vx * fx + pl.vz * fz;
    if (pl.car && u.role !== 'chase' && pl.speed > 5) {                 // boxing in: draw level, pull ahead, then ease across their nose and slow
      const a = (x - pl.x) * pl.dx + (z - pl.z) * pl.dz, side = ((x - pl.x) * prx + (z - pl.z) * prz) >= 0 ? 1 : -1;
      if (a < 7) { T.x = ix + pl.dx * 11 + prx * side * 3; T.z = iz + pl.dz * 11 + prz * side * 3; T.vmax = Math.min(top, pl.speed + SW.clamp((7 - a) * 0.8, 1, 8)); }
      else { T.x = ix + pl.dx * (a + 6) + prx * side * 0.6; T.z = iz + pl.dz * (a + 6) + prz * side * 0.6; T.vmax = Math.max(0, pl.speed - 4); }
      return false;
    }
    T.x = pl.speed > 3 ? ix : pl.x; T.z = pl.speed > 3 ? iz : pl.z;
    if (pl.car && along < -2) {                                         // they are coming at me: pull across into their path, slow, and stand in the way
      T.x = pl.x + pl.dx * dist * 0.55; T.z = pl.z + pl.dz * dist * 0.55; T.vmax = SW.clamp((dist - 12) * 0.5, 0, 8); return T.vmax < 0.5;
    }
    if (dist <= gap + 0.4 && pl.speed < 2) { T.vmax = 0; return true; }
    const room = Math.max(0, dist - gap);                               // close at a speed it can still stop from
    T.vmax = Math.min(top, Math.max(0, along) + Math.min(room * 1.4, Math.sqrt(2 * cornerA * room)));
    return false;
  }

  const tired = () => SW.sat((hotT - TP.tireT) / TP.tireFor);          // 0 a fresh chase .. 1 one that has gone on for too long
  function roomFor(v, x, z) { const L = SW.vehicles.list; for (let i = 0; i < L.length; i++) if (L[i] !== v && SW.dist2(L[i].pos.x, L[i].pos.z, x, z) < 9) return false; return true; }

  function drive(u, dt) {
    const v = u.veh, c = v.ctrl; if (!c) return;
    const x = v.pos.x, z = v.pos.z, yaw = v.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx;
    const speed = v.speed || 0, as = Math.abs(speed), sp = v.spec || TP, top = Math.min(sp.topSpeed || TP.top, LEVELS[H.level].vmax * (1 - TP.tireV * tired()));
    const brakeA = (sp.brake || TP.brake) * TP.brakeUse, latA = (sp.grip || TP.grip) * TP.gripUse, wb = sp.wheelbase || TP.wheelbase, lock0 = sp.steer || TP.steer, sV = sp.steerV || TP.steerV;
    cornerA = brakeA;
    const dxp = pl.x - x, dzp = pl.z - z, dist = pl.ok ? Math.sqrt(dxp * dxp + dzp * dzp) : 1e9;
    u.dist = dist; u.age += dt; if (u.restT > 0) u.restT -= dt; c.handbrake = false;
    if (u.out) { c.throttle = c.steer = 0; c.brake = 1; c.handbrake = true; u.stuckT = 0; u.pathT = 0; return; }      // nobody at the wheel
    if (u.revT > 0) {                                                   // backing out of a wedge
      u.revT -= dt; c.steer = u.revSteer;
      if (speed > 1.5) { c.throttle = 0; c.brake = 1; } else { c.throttle = -1; c.brake = 0; }
      const back = feel(x - fx * 2, z - fz * 2, -fx, -fz, 4);
      if (back < 1.6) u.revT = 0;
      if (u.revT <= 0) { u.pathT = 0; u.stuckT = 0; }
      return;
    }
    const chasing = !u.leave && H.state === 'pursuit' && pl.ok;
    if (u.holdT > 0) {                                                  // a block: stopped across the road
      u.holdT -= dt;
      if (!chasing || dist > 50) u.holdT = 0;
      else { c.throttle = 0; c.brake = 1; c.steer = as > 1 ? u.holdSteer : 0; c.handbrake = as < 9; u.stuckT = 0; return; }
    }
    if (chasing && u.role === 'block' && u.los && pl.car && pl.speed > 5 && u.age > 2) {
      const a = -(dxp * pl.dx + dzp * pl.dz), l = -(dxp * (-pl.dz) + dzp * pl.dx);
      if (a > 10 && a < 18 + pl.speed * 1.5 && Math.abs(l) < 7 && fx * pl.dx + fz * pl.dz < 0.3) {
        const qx = pl.x + pl.dx * a - x, qz = pl.z + pl.dz * a - z;
        u.holdT = TP.blockT; u.holdSteer = qx * rx + qz * rz >= 0 ? 1 : -1; u.role = 'chase';
      }
    }
    let hold = false, vdes;
    u.direct = chasing && u.los && dist < (u.direct ? TP.directOut : TP.directR);
    if (u.direct && !pl.car && SW.officer && SW.officer.stop(u)) { c.throttle = c.steer = 0; c.brake = 1; c.handbrake = as < 9; u.stuckT = 0; return; }
    if (u.direct) { hold = directTarget(u, x, z, fx, fz, speed, dist, top); vdes = T.vmax; }
    else {
      u.pathT -= dt;
      if (u.pathT <= 0) {
        let inBox = false;                                              // do not change your mind in the middle of a crossroads
        if (u.pathI < u.pathN && u.pathI > 0) { const n = C.nodes[u.path[u.pathI - 1]]; inBox = Math.abs(n.x - x) < 10 && Math.abs(n.z - z) < 10 && as > 3; }
        if (!inBox) { replan(u); u.pathT = TP.pathT; }
      }
      follow(u, x, z, as);
      vdes = Math.min(u.vbase, T.vmax, top);
      if (u.pathI >= u.pathN) {                                         // the last stretch, to the goal itself
        const d = Math.sqrt(SW.dist2(x, z, T.x, T.z));
        if (chasing || (u.phase === 0 && !u.leave)) { if (d < 5) { vdes = 0; hold = true; } else vdes = Math.min(vdes, (tipped || chasing ? pl.speed : 0) + Math.sqrt(2 * brakeA * (d - 5))); }
        else vdes = Math.min(vdes, Math.max(TP.turnV, d * 0.6));
      }
    }
    if (hold && u.direct && pl.car && dist < TP.gapCar - 1) {           // too close to a stopped car: give it room
      const s = dxp * fx + dzp * fz > 0 ? -1 : 1;
      if (feel(x + fx * s * 2, z + fz * s * 2, fx * s, fz * s, 4) > 1.6 && roomFor(v, x + fx * s * 4.5, z + fz * s * 4.5)) {
        c.steer = 0; c.brake = speed * s < -0.5 ? 1 : 0; c.throttle = c.brake || speed * s > TP.easeV ? 0 : s * 0.6; u.stuckT = 0; return;
      }
    }
    const want = vdes;
    // steer: pure pursuit
    const lx = (T.x - x) * rx + (T.z - z) * rz, lf = (T.x - x) * fx + (T.z - z) * fz, d2 = lx * lx + lf * lf;
    let steer;
    let spinRound = false;
    if (lf < 1 && d2 > 9) { steer = lx >= 0 ? 1 : -1; vdes = Math.min(vdes, TP.uturnV); spinRound = speed > 6 && lf < -4; }       // it is behind me: turn round (on the handbrake if I am moving)
    else {
      /* the curve through the target -> the front-wheel angle it needs -> a share of the lock the car has at this
         speed (the lock shrinks with speed). Go no faster than the grip, and the lock, allow for that curve. */
      const curv = 2 * lx / Math.max(d2, 4), ang = Math.atan(wb * curv), aa = Math.abs(ang), r = as / sV;
      steer = SW.clamp(ang * (1 + r * r) / lock0, -1, 1);
      vdes = Math.min(vdes, Math.max(TP.uturnV, Math.sqrt(latA / Math.max(Math.abs(curv), 1e-4))));
      if (aa > 0.02) vdes = Math.min(vdes, Math.max(TP.uturnV, aa < lock0 * 0.9 ? sV * Math.sqrt(lock0 * 0.9 / aa - 1) : 0));
    }
    // walls: two rays from the front corners brake, two angled ones nudge the steering
    if (as > 1 || vdes > 1) {
      const len = 5 + speed * speed / (2 * brakeA) + as * 0.2, ox = x + fx * 2, oz = z + fz * 2;
      const dC = Math.min(feel(ox + rx * 0.9, oz + rz * 0.9, fx, fz, len), feel(ox - rx * 0.9, oz - rz * 0.9, fx, fz, len));
      if (dC < len) vdes = Math.min(vdes, Math.sqrt(2 * brakeA * Math.max(0, dC - 2.5)));
      const ca = 0.825, sa = 0.565, sl = 9;                             // cos and sin of the 0.6 rad feeler angle
      const dR = feel(ox, oz, fx * ca + rx * sa, fz * ca + rz * sa, sl), dL = feel(ox, oz, fx * ca - rx * sa, fz * ca - rz * sa, sl);
      steer += ((1 - dL / sl) - (1 - dR / sl)) * 1.2;
    }
    // other cars: go round them, and do not drive into the back of one
    const list = SW.vehicles && SW.vehicles.list, lookV = 8 + as;
    if (list) for (let m = 0; m < list.length; m++) {
      const o = list[m]; if (o === v || o === pl.car) continue;
      const ox = o.pos.x - x, oz = o.pos.z - z, f = ox * fx + oz * fz; if (f < 0.5 || f > lookV) continue;
      const r = ox * rx + oz * rz, wide = 1.5 + (o.width ? o.width * 0.5 : 1);
      if (Math.abs(r) > wide + 0.8) continue;
      steer += (r >= 0 ? -1 : 1) * (1 - f / lookV) * 1.3;
      if (Math.abs(r) < wide) { const of = o.vel ? o.vel.x * fx + o.vel.z * fz : 0; vdes = Math.min(vdes, Math.max(0, of) + Math.max(0, f - 6.5) * 0.9); }
    }
    // people: looked up a few times a second
    if (SW.peds && SW.peds.nearby) {
      u.pedT -= dt;
      if (u.pedT <= 0) {
        u.pedT = 0.1; u.pedF = 1e9; pedOut.length = 0;
        const res = SW.peds.nearby(x + fx * 8, z + fz * 8, 14, pedOut), arr = Array.isArray(res) ? res : pedOut;
        for (let m = 0; m < arr.length; m++) { const q = arr[m] && (arr[m].pos || arr[m]); if (!q) continue; const f = (q.x - x) * fx + (q.z - z) * fz, r = (q.x - x) * rx + (q.z - z) * rz; if (f > 0 && f < u.pedF && Math.abs(r) < 1.8) { u.pedF = f; u.pedR = r; } }
        pedOut.length = 0;
      } else u.pedF -= as * dt;
      if (u.pedF < 6 + as * as / (2 * brakeA) + as * 0.3) { steer += (u.pedR >= 0 ? -1 : 1) * 0.8; vdes = Math.min(vdes, Math.sqrt(2 * brakeA * Math.max(0, u.pedF - 4))); }
    }
    if (!pl.car && pl.ok && !u.direct) {                                // never run the player down on foot
      const f = dxp * fx + dzp * fz, r = dxp * rx + dzp * rz; if (f > 0 && Math.abs(r) < 2) vdes = Math.min(vdes, Math.sqrt(2 * brakeA * Math.max(0, f - 4.5)));
    }
    const of = SW.officer;                                              // nor the officer who is out of another car
    if (of && of.state !== 'in') { const ox = of.x - x, oz = of.z - z, f = ox * fx + oz * fz, r = ox * rx + oz * rz; if (f > 0 && f < 30 && Math.abs(r) < 1.9) { vdes = Math.min(vdes, Math.sqrt(2 * brakeA * Math.max(0, f - 4))); steer += (r >= 0 ? -1 : 1) * 0.5; } }
    c.steer = SW.clamp(steer, -1, 1);
    if (spinRound) { c.steer = lx >= 0 ? 1 : -1; c.throttle = 0; c.brake = 0; c.handbrake = true; u.stuckT = 0; return; }
    // throttle and brake
    if (vdes < 0.3 && speed < 1.5) { c.throttle = speed < -0.5 ? 0.5 : 0; c.brake = 1; }
    else {
      const e = vdes - speed;
      if (e > 0) { c.throttle = SW.clamp(e * 0.6 + 0.15, 0, 1); c.brake = 0; }
      else if (e > -1.5) { c.throttle = 0; c.brake = 0; }
      else { c.throttle = 0; c.brake = SW.clamp(-e * 0.25, 0.1, 1); }
    }
    // wedged? (wanting to move and not moving for stuckT.) Back up with the wheels the other way, then plan again.
    if (!hold && want > 2 && as < TP.stuckV) {
      u.stuckT += dt;
      if (u.stuckT >= TP.stuckT) { u.stuckT = 0; u.stuckN++; u.revT = TP.revT * (u.stuckN % 3 === 0 ? 1.6 : 1); u.revSteer = (u.stuckN & 1 ? -1 : 1) * (lx >= 0 ? 1 : -1); }
    } else u.stuckT = Math.max(0, u.stuckT - dt * 2);
  }

  function step(dt) {
    readPlayer();
    // units that were taken from us (the player got in one, or somebody removed it)
    const list = SW.vehicles && SW.vehicles.list;
    for (let i = 0; i < MAXU; i++) { const u = U[i]; if (u.veh && (u.veh.driver !== 'patrol' || (list && list.indexOf(u.veh) < 0))) release(u, false); }

    if (H.level > 0) {
      hotT += dt * (H.easy ? TP.easyTire : 1);
      if (sev > LEVELS[H.level].sev) sev = Math.max(LEVELS[H.level].sev, sev - TP.sevDecay * dt);
      if (pl.ok) {
        // perceive
        /* A changed car helps: in a vehicle other than the one last seen, the player is recognised only within half of seeR. */
        const R = TH.seeR * LEVELS[H.level].see * (1 - TP.tireSee * tired()) * (pl.car && pl.car !== knownVeh ? 0.5 : 1);
        /* Before the first sighting the patrol is working from phone calls: for tipT seconds units are told where the
           player is (so they turn up), but the zone stays on the report and only a unit's own eyes start a pursuit. */
        tipped = H.state === 'reported' && SW.time - repT < TP.tipT;
        if (tipped) { kx = pl.x; kz = pl.z; lastDx = pl.dx; lastDz = pl.dz; }
        let seen = false;
        for (let i = 0; i < MAXU; i++) {
          const u = U[i]; if (!u.veh || u.leave) continue;
          u.lookT -= dt;
          if (u.lookT <= 0) {
            u.lookT = TP.lookT;
            const p = u.veh.pos, d2 = SW.dist2(p.x, p.z, pl.x, pl.z);
            if (u.out && SW.officer) u.los = u.sees = SW.officer.eyes(R);
            else { u.los = d2 < 8100 && C.sees(p.x, p.z, pl.x, pl.z); u.sees = u.los && d2 <= R * R; }
          }
          if (u.sees) seen = true;
        }
        H.seen = seen;
        if (seen) {
          H.zone.x = kx = pl.x; H.zone.z = kz = pl.z; lastDx = pl.dx; lastDz = pl.dz; knownVeh = pl.car; everSeen = true; phoned = false; outT = coldT = 0; H.timer = TH.lose; H.zone.r = TH.zoneR[H.level];
          if (H.state !== 'pursuit') { H.state = 'pursuit'; roleT = 0; SW.emit('heat:spotted'); }
        } else {
          if (H.state === 'pursuit') { H.state = 'search'; for (let i = 0; i < MAXU; i++) { U[i].phase = 0; U[i].goalNode = -1; U[i].pathT = Math.min(U[i].pathT, 0.1 * i); } }
          coldT += dt; if (coldT > TH.coldT) H.zone.r = Math.max(TH.coldR, H.zone.r - TH.coldV * dt);      // the trail goes cold: they look closer and closer to the last place
          if (SW.dist2(pl.x, pl.z, H.zone.x, H.zone.z) > H.zone.r * H.zone.r) outT += dt; else outT = 0;
          H.timer = Math.max(0, TH.lose - outT);
          if (outT >= TH.lose) { SW.emit('heat:lost'); H.clear(); }
        }
      }
    }
    if (H.level > 0 && pl.ok) {
      // send units, one at a time
      spawnT -= dt;
      if (spawnT <= 0) {
        let n = 0; for (let i = 0; i < MAXU; i++) if (U[i].veh) n++;
        if (n < Math.min(MAXU, H.easy || LEVELS[H.level].units)) spawnT = trySpawn() ? TP.spawnGap : 0.4; else spawnT = 0.5;
      }
      roleT -= dt; if (roleT <= 0) { roleT = TP.roleT; assignRoles(); }
      // getting caught
      let near = false;
      for (let i = 0; i < MAXU; i++) { const u = U[i]; if (u.veh && !u.leave && !u.out && SW.dist2(u.veh.pos.x, u.veh.pos.z, pl.x, pl.z) <= TP.bustR * TP.bustR) { near = true; break; } }
      const k = Math.min(1, dt / TP.slowT); avx += ((pl.x - atX) / dt - avx) * k; avz += ((pl.z - atZ) / dt - avz) * k; atX = pl.x; atZ = pl.z;      // from where they are, not their speed: pushing at a car is not moving
      if (near && pl.speed < TH.bustSpeed) bustT += dt;
      else if (SW.officer && SW.officer.holding) bustT += pl.speed < TH.bustSpeed ? dt : dt * SW.TUNING.officer.moving; else if (near && avx * avx + avz * avz < TH.bustSpeed * TH.bustSpeed) bustT += dt * TP.turnShare; else bustT = Math.max(0, bustT - dt * 1.5);
      const full = H.easy ? TP.easyBust : pl.car ? TH.bustTime : TP.bustFoot;
      H.bust = SW.sat(bustT / full);
      if (bustT >= full) { bustT = full; if (SW.game && SW.game.end) SW.game.end('caught'); }
    }
    // drive, and take away the cars that have left or strayed
    for (let i = 0; i < MAXU; i++) {
      const u = U[i]; if (!u.veh) continue;
      u.veh.siren = !u.leave && H.level > 0;
      drive(u, dt);
      if (!pl.ok || u.out) continue;
      const far = u.leave ? u.dist > TP.despawnR : (u.dist > TP.strayR && !H.seen);
      if (!far) { u.strayT = 0; continue; }
      u.strayT += dt;
      if (u.strayT >= (u.leave ? 0.5 : TP.strayT)) { if (visible(u.veh.pos.x, u.veh.pos.z)) u.strayT = 0; else release(u, true); }
    }
  }

  function reset() {
    removeAll();
    const old = H.level;
    H.level = 0; H.state = 'clear'; H.seen = false; H.zone.x = H.zone.z = H.zone.r = 0; H.timer = 0; H.bust = 0;
    sev = 0; outT = 0; bustT = 0; spawnT = 0; tipped = phoned = false; suppressed = false; everSeen = false; knownVeh = null; rnd = SW.rng(4051);
    for (let i = 0; i < ring.length; i++) ring[i].t = -1e9;
    if (old !== 0) SW.emit('heat:change', 0, old);
  }
  /* After being caught or knocked out: no heat, no units. Caught: the player starts again on foot on the sidewalk
     outside the Harbor Patrol Depot, lighter by a small fine. Knocked out ('down'): player.js places them. */
  SW.on('respawn', (why) => {
    const wasSup = suppressed; reset(); suppressed = wasSup;
    if (why !== 'caught') return;
    const P = SW.player, d = C.places && C.places.depot; if (!P || !P.pos || !d) return;
    if (P.mode === 'car') { if (SW.vehicles && SW.vehicles.exit) { try { SW.vehicles.exit(); } catch (e) {} } if (P.mode === 'car') { if (P.vehicle && P.vehicle.driver === 'player') P.vehicle.driver = null; P.mode = 'foot'; P.vehicle = null; } }
    P.pos.x = d.x; P.pos.z = d.z + 4.2; P.yaw = Math.PI;                 // on the sidewalk, facing the street
    if (P.vel) { P.vel.x = 0; P.vel.z = 0; }
    if (typeof P.camYaw === 'number') P.camYaw = Math.PI;
    if (P.place) P.place(d.x, d.z + 4.2, Math.PI);                       // (if player.js offers one: it also snaps its camera)
    if (SW.stream && SW.stream.prime) SW.stream.prime(d.x, d.z);
    if (typeof P.cash === 'number' && P.cash > 0) { const take = Math.min(P.cash, TP.fine); P.cash -= take; if (SW.save) { SW.save.cash = P.cash; if (SW.store) SW.store(); } SW.emit('cash', -take, P.cash); }
  });

  SW.system({ name: 'heat', order: 50, init: reset, reset: reset, step: step });
})();
