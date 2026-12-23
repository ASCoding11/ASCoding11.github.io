/* Slickwater: ambient traffic and parked cars. SW.traffic = { count, parked, density, clearNear(x, z, r), cars }.

   What this file does, in order of importance:
   1. Spawning and removing, after the published account of how the early 3D open-city games did it: a car is put
      on a lane about TUNING.traffic.spawnSeen metres away when that spot is inside the camera's view cone, or
      spawnUnseen metres away when it is not (and then only behind the camera or behind a building). A car goes when
      it is in view and farther than despawnSeen, or out of view for `grace` seconds and farther than despawnUnseen.
      Nothing appears or vanishes in view up close, and nothing vanishes the moment the camera turns away.
   2. Driving on rails. Every ambient car is veh.sim = 'rail': this file sets pos, yaw and speed each step. A car
      follows its lane, keeps a gap, stops at the line for red lights, takes the crossroads on a true arc, and only
      enters a crossroads it has reserved (one approach at a time) and can leave.
   3. A short list of reactions: brake for whatever is in the path; honk at a blocker, then pull round it; stop when
      bumped; after a hard hit hand the car to vehicle.js physics for a second, then flee; pull right for a siren.
   4. Parked cars in the city's parking spots, the same ones every visit, under their own small cap.

   Events for tests and tools: 'traffic:spawn' and 'traffic:despawn' (veh, info) where info is a shared
   { dist, seen, off, why, parked } object (distance from the camera, in the view cone, seconds out of view).
   Everything needs SW.vehicles (vehicle.js); without it this system idles. */
(function () {
  'use strict';
  const SW = window.SW, C = SW.city, TT = SW.TUNING.traffic, B = SW.TUNING.budget, WT = SW.TUNING.world;
  const A = SW.TUNING.trafficAI = {
    accel: 2.6, decel: 4, brakeMax: 9,           // m/s2: pulling away, planned braking, hardest braking
    latG: 3.2,                                   // m/s2 sideways a driver accepts in a turn (sets the turn speed)
    stopLine: 9,                                 // m before the crossroads centre where the front bumper stops
    minGap: 3,                                   // m bumper to bumper when queued (TUNING.traffic.gap is the gap at cruise)
    platoon: 3,                                  // cars from one approach that may share a crossroads
    viewMargin: 0.14,                            // radians added to the camera's half angle for "in view"
    spawnGap: 12, spawnBand: 22, spawnEvery: 0.1, spawnTries: 3, fill: 260,   // m clear of other vehicles, m depth of the spawn ring, s between attempts, tries an attempt, tries at reset
    parkedCap: 10, parkedCapLow: 5, parkedFill: 0.25, parkedFillLow: 0.12, parkedGap: 2.6, parkedRange: 2,   // cars, cars, share of spots, share, m, chunks
    abandonedFar: 80,                            // m: a car the player left is cleared beyond this, out of view
    honkAfter: 2, honkEvery: 3.5, passAfter: 4.5, passLat: 3.1, passClear: 60, latRate: 1.4,   // s, s, s, m to the left, m of empty road needed, m/s sideways
    passMin: 24, passHurry: 3, passPerson: 9, passCreep: 1.6, passSide: 0.45,   // m of empty road a driver settles for in the end; m given up per s of waiting; s before going round a person; m/s pulling out; m/s sideways at least
    claimAfter: 1.5, claimHold: 0.5, kick: 0.45, // s waiting for a crossroads before an approach claims the next turn; s a claim lasts unrenewed; share of the closing speed a hard hit gives the car
    hitStop: 1.2, hitStopVar: 1.4, hardHit: 6, stun: 1, fleeTime: 15, fleeMul: 1.75,       // s, s, m/s closing speed, s, s, times cruise
    /* Giving way. A car ahead of a patrol car with its siren on (within sirenR m, and sirenW m to each side of its way,
       when it is doing more than sirenV m/s) moves sirenLat m to the right and slows to a share sirenSlow, until
       sirenHold s after it has gone by; in a queue it moves up at sirenCreep m/s to get aside. With a siren about, a
       car within sirenClear m of the player does not stay: bumped, it stops for sirenHalt s and flees; blocked for
       sirenBack s, it backs up. */
    sirenR: 70, sirenW: 16, sirenV: 3, sirenLat: 1.5, sirenSlow: 0.35, sirenHold: 2.5, sirenCreep: 1.6, sirenClear: 16, sirenHalt: 0.6, sirenBack: 1.5,
    stuckOff: 20, stuckOn: 12, reverse: 1.6, reverseSpeed: 1.8,   // s still out of view before removal; s still in view before trying something; s; m/s
    blendK: 0.15, yawK: 10, maxBlend: 14         // 1/m: how fast a shoved car eases back to its lane; 1/s; m: farther off the road than this and the driver walks
  };
  const TR = SW.traffic = { count: 0, parked: 0, density: 1, cars: [], parkedList: [] };
  const HB = WT.road / 2, LANE = WT.lane, N = C.N, CH = C.CH;
  const DRIVE = 0, HALT = 1, STUN = 2;
  const W_NONE = 0, W_LIGHT = 1, W_NODE = 2, W_EXIT = 3, W_QUEUE = 4, W_BLOCK = 5;
  const cars = TR.cars, parked = TR.parkedList, pool = [];
  const rnd = SW.rng(0x51c4a7);
  const tmp = { x: 0, z: 0 }, tp = { x: 0, z: 0, hx: 0, hz: 1 };
  const info = { dist: 0, seen: false, off: 0, why: '', parked: false };
  const spawnOpts = { driver: 'ai', sim: 'rail', colour: null, color: null, owner: 'traffic' };
  const hornOpts = { x: 0, z: 0, vol: 0.6 };
  const DEF_COLS = ['carA', 'carB', 'carC', 'carD', 'carE', 'carF'];
  const resvEdge = new Int16Array(C.nodes.length).fill(-1), resvCnt = new Uint8Array(C.nodes.length), resvOpp = new Uint8Array(C.nodes.length), resvX = new Uint8Array(C.nodes.length);
  const claimEdge = new Int16Array(C.nodes.length).fill(-1), claimT = new Float64Array(C.nodes.length).fill(-9);
  const spotUsed = new Map();
  let spawnT = 0, houseT = 0, pc = 0, ps = 0;

  function rec() {
    return { veh: null, parked: false, abandoned: false, key: -1, e: null, n: null, s: 0, turn: false, u: 0, kind: 0, R: 0, L: 16, sg: 1, cx: 0, cz: 0, vt: 99,
      lat: 0, v: 0, pace: 1, st: DRIVE, t: 0, fleeT: 0, fleeAfter: false, hold: -1, offT: 0, stillT: 0, blockT: 0, honkT: 0, pass: false, passT: 0, passCool: 0,
      route: null, held: false, arrived: false, stopAt: 0,      // a scripted car (TR.scripted)
      ox: 0, oz: 0, hitCool: 0, nodeT: 0, giveT: 0, behind: false, holdE: -1, holdX: false, rev: 0, wait: W_NONE, hl: 2.1, hw: 0.9, oi: -1 };
  }

  // ---- the camera's view and the point traffic is centred on
  const view = { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: -1, rx: 1, ry: 0, rz: 0, hx: 0, hz: 1, tan: 1, tanIn: 1, cos: 0, wide: false, px: 0, pz: 0, vx: 0, vz: 0, sp: 0, lx: 0, lz: 0, has: false };
  function updateView(dt) {
    const cam = SW.R.camera, q = cam.quaternion, half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect);
    view.x = cam.position.x; view.y = cam.position.y; view.z = cam.position.z;
    view.fx = -2 * (q.x * q.z + q.w * q.y); view.fy = -2 * (q.y * q.z - q.w * q.x); view.fz = -(1 - 2 * (q.x * q.x + q.y * q.y));     // the way the camera looks
    view.rx = 1 - 2 * (q.y * q.y + q.z * q.z); view.ry = 2 * (q.x * q.y + q.w * q.z); view.rz = 2 * (q.x * q.z - q.w * q.y);          // and its right
    view.tan = Math.tan(Math.min(1.5, half + A.viewMargin)); view.tanIn = Math.tan(Math.max(0.05, half - A.viewMargin * 0.5));
    const hl = Math.sqrt(view.fx * view.fx + view.fz * view.fz); view.wide = hl < 0.05;      // looking straight down: no telling what is ahead
    view.hx = view.wide ? 0 : view.fx / hl; view.hz = view.wide ? 1 : view.fz / hl;
    view.cos = Math.cos(Math.min(3.1, half + A.viewMargin));
    if (view.has && dt > 0) {
      const dx = view.x - view.lx, dz = view.z - view.lz;
      if (dx * dx + dz * dz < 9) { view.vx = SW.damp(view.vx, dx / dt, 5, dt); view.vz = SW.damp(view.vz, dz / dt, 5, dt); }
    }
    view.lx = view.x; view.lz = view.z; view.has = true;
    const P = SW.player;
    view.px = view.x; view.pz = view.z;
    if (P && P.pos) {
      view.px = P.pos.x; view.pz = P.pos.z;
      const vel = (P.mode === 'car' && P.vehicle && P.vehicle.vel) || P.vel;
      if (vel) { view.vx = vel.x; view.vz = vel.z; }
    }
    view.sp = Math.sqrt(view.vx * view.vx + view.vz * view.vz);
  }
  /* Is the point (at about waist height) between the left and right edges of the screen? The edges are widened by
     viewMargin; inside === true narrows them instead, for "certainly on screen". */
  function inView(x, z, inside) {
    const dx = x - view.x, dy = 0.8 - view.y, dz = z - view.z, depth = dx * view.fx + dy * view.fy + dz * view.fz;
    if (depth <= 0.01) return false;
    const side = dx * view.rx + dy * view.ry + dz * view.rz;
    return (side < 0 ? -side : side) <= depth * (inside ? view.tanIn : view.tan);
  }
  /* May something appear at (x, z)? 0 no, 1 yes in view (far), 2 yes out of view (near, and hidden). */
  function spotOk(x, z) {
    const dx = x - view.x, dz = z - view.z, d = Math.sqrt(dx * dx + dz * dz);
    if (SW.dist2(x, z, view.px, view.pz) < TT.spawnUnseen * TT.spawnUnseen) return 0;
    if (inView(x, z)) return d >= TT.spawnSeen ? 1 : 0;
    if (d < TT.spawnUnseen) return 0;
    if (d >= TT.spawnSeen) return 2;
    if (dx * view.fx + dz * view.fz < 0) return 2;                      // behind the camera
    return C.sees(view.x, view.z, x, z) ? 0 : 2;                       // beside it: only behind a building
  }

  // ---- obstacles this step: every vehicle, the player on foot, people
  const OB = 128, obX = new Float32Array(OB), obZ = new Float32Array(OB), obFx = new Float32Array(OB), obFz = new Float32Array(OB),
    obHl = new Float32Array(OB), obHw = new Float32Array(OB), obSp = new Float32Array(OB), obRef = new Array(OB).fill(null);
  let obN = 0, obVeh = 0;
  const sirens = new Int16Array(8); let sirenN = 0;
  function cacheObstacles() {
    const L = SW.vehicles.list; obN = 0; sirenN = 0;
    for (let i = 0; i < L.length && obN < OB - 40; i++) {
      const o = L[i], k = obN++;
      obX[k] = o.pos.x; obZ[k] = o.pos.z; obFx[k] = Math.sin(o.yaw); obFz[k] = Math.cos(o.yaw);
      obHl[k] = (o.length || 4.2) / 2; obHw[k] = (o.width || 1.8) / 2; obSp[k] = +o.speed || 0; obRef[k] = o;
      if (o._tr) o._tr.oi = k;
      if (o.siren && sirenN < 8) sirens[sirenN++] = k;
    }
    obVeh = obN;
    const P = SW.player;
    if (P && P.pos && P.mode !== 'car') { const k = obN++; obX[k] = P.pos.x; obZ[k] = P.pos.z; obFx[k] = 0; obFz[k] = 1; obHl[k] = obHw[k] = 0.4; obSp[k] = 0; obRef[k] = P; }
    const of = SW.officer; if (of && of.state !== 'in') { const k = obN++; obX[k] = of.x; obZ[k] = of.z; obFx[k] = 0; obFz[k] = 1; obHl[k] = obHw[k] = 0.4; obSp[k] = 0; obRef[k] = of; }
    const pl = SW.peds && SW.peds.list;
    if (pl) for (let i = 0; i < pl.length && obN < OB; i++) {
      const p = pl[i]; if (!p.pos) continue;
      const k = obN++; obX[k] = p.pos.x; obZ[k] = p.pos.z; obFx[k] = 0; obFz[k] = 1; obHl[k] = obHw[k] = 0.4; obSp[k] = 0; obRef[k] = p;
    }
  }

  // ---- the path: lane, then the arc through the crossroads, then the next lane
  function setNext(c, n) {
    const e = c.e, nd = C.nodes[e.b], dot = e.dx * n.dx + e.dz * n.dz;
    c.n = n;
    if (dot > 0.5) { c.kind = 0; c.R = 0; c.L = 2 * HB; c.vt = 99; return; }
    if (dot < -0.5) { c.kind = 3; c.R = LANE; c.sg = 1; c.cx = nd.x - HB * e.dx; c.cz = nd.z - HB * e.dz; c.L = Math.PI * c.R; }
    else if (n.dx === e.rx && n.dz === e.rz) { c.kind = 1; c.R = HB - LANE; c.sg = -1; c.cx = nd.x - HB * e.dx + HB * e.rx; c.cz = nd.z - HB * e.dz + HB * e.rz; c.L = Math.PI / 2 * c.R; }
    else { c.kind = 2; c.R = HB + LANE; c.sg = 1; c.cx = nd.x - HB * e.dx - HB * e.rx; c.cz = nd.z - HB * e.dz - HB * e.rz; c.L = Math.PI / 2 * c.R; }
    c.vt = Math.sqrt(A.latG * c.R);
  }
  function pickNext(c, avoid) {
    const e = c.e, o = C.nodes[e.b].out; let n = 0, pick = null;
    if (c.route) {                                       // a scripted car takes the next road on its list, or heads for the end of it
      const r = c.route, k = r.indexOf(e.b), goal = C.nodes[r[r.length - 1]]; let best = 1e12;
      if (k >= 0 && k < r.length - 1) pick = C.edge(e.b, r[k + 1]);
      else for (let q = 0; q < o.length; q++) { const x = C.edges[o[q]], to = C.nodes[x.b], d = SW.dist2(to.x, to.z, goal.x, goal.z); if (x.b !== e.a && d < best) { best = d; pick = x; } }
      if (pick) { setNext(c, pick); return; }
    }
    for (let k = 0; k < o.length; k++) { const x = C.edges[o[k]]; if (x.b === e.a || x === avoid) continue; n++; if (rnd() * n < 1) pick = x; }
    if (!pick) { for (let k = 0; k < o.length; k++) { const x = C.edges[o[k]]; if (x.b !== e.a) pick = x; } }
    setNext(c, pick || C.edge(e.b, e.a));
  }
  function turnPos(c, u, out) {
    const e = c.e;
    if (c.kind === 0) { const nd = C.nodes[e.b]; out.x = nd.x + e.dx * (u - HB) + e.rx * LANE; out.z = nd.z + e.dz * (u - HB) + e.rz * LANE; out.hx = e.dx; out.hz = e.dz; return out; }
    const a = u / c.R, cs = Math.cos(a), sn = Math.sin(a);
    out.x = c.cx + c.R * (c.sg * cs * e.rx + sn * e.dx); out.z = c.cz + c.R * (c.sg * cs * e.rz + sn * e.dz);
    out.hx = -c.sg * sn * e.rx + cs * e.dx; out.hz = -c.sg * sn * e.rz + cs * e.dz; return out;
  }
  function railPos(c, out) {
    if (c.turn) return turnPos(c, c.u, out);
    const e = c.e; C.lanePos(e, c.s, out); out.x += e.rx * c.lat; out.z += e.rz * c.lat; out.hx = e.dx; out.hz = e.dz; return out;
  }

  /* The nearest thing in car c's path, as the free distance in metres from its front bumper (range when the path is
     clear). lat is the sideways offset to test on the lane; back > 0 also counts things up to that far behind the
     car's centre (they give 0). Sets sRef (the thing) and sLead (its speed along the path). */
  let sRef = null, sLead = 0, sBest = 0;
  function consider(c, k, al, lt, hx, hz, back) {
    if (al < -back || al > sBest + 8) return;
    const d = obFx[k] * hx + obFz[k] * hz, cd = d < 0 ? -d : d, sd = Math.sqrt(1 - Math.min(1, cd * cd));
    if ((lt < 0 ? -lt : lt) >= c.hw + sd * obHl[k] + cd * obHw[k] + 0.25) return;
    if (al <= 0) { if (back > 0 && sBest > 0) { sBest = 0; sRef = obRef[k]; sLead = 0; } return; }
    const gap = al - (cd * obHl[k] + sd * obHw[k]) - c.hl;
    if (gap < sBest) { sBest = gap; sRef = obRef[k]; sLead = Math.max(0, obSp[k] * d); }
  }
  function scanPath(c, lat, range, back) {
    const e = c.e, n = c.n, v = c.veh, far = (range + 10) * (range + 10), end = e.len - HB;
    sBest = range; sRef = null; sLead = 0;
    for (let k = 0; k < obN; k++) {
      if (obRef[k] === v) continue;
      const ox = obX[k], oz = obZ[k], qx = ox - v.pos.x, qz = oz - v.pos.z;
      if (qx * qx + qz * qz > far) continue;
      const ex = ox - e.ax, ez = oz - e.az, along = ex * e.dx + ez * e.dz, side = ex * e.rx + ez * e.rz - LANE;
      if (c.kind === 0) { consider(c, k, along - (c.turn ? end + c.u : c.s), side - (c.turn ? 0 : lat), e.dx, e.dz, back); continue; }
      const toArc = c.turn ? -c.u : end - c.s;
      if (!c.turn && along <= end) { consider(c, k, along - c.s, side - lat, e.dx, e.dz, back); continue; }
      const wx = ox - c.cx, wz = oz - c.cz, rho = Math.sqrt(wx * wx + wz * wz);
      if (rho > 0.01) {
        const phi = Math.atan2((wx * e.dx + wz * e.dz), c.sg * (wx * e.rx + wz * e.rz)), top = c.L / c.R;
        if (phi > -0.2 && phi < top + 0.05) { const cs = Math.cos(phi), sn = Math.sin(phi); consider(c, k, toArc + c.R * phi, rho - c.R, -c.sg * sn * e.rx + cs * e.dx, -c.sg * sn * e.rz + cs * e.dz, back); }
      }
      const nx = ox - n.ax, nz = oz - n.az, al2 = nx * n.dx + nz * n.dz - HB;
      if (al2 >= 0) consider(c, k, toArc + c.L + al2, nx * n.rx + nz * n.rz - LANE, n.dx, n.dz, back);
    }
    return sBest;
  }
  /* Is there room on the far side of the crossroads? A car may not enter a box it cannot leave. */
  function exitClear(c) {
    const n = c.n, v = c.veh;
    for (let k = 0; k < obVeh; k++) {
      if (obRef[k] === v) continue;
      const nx = obX[k] - n.ax, nz = obZ[k] - n.az, al = nx * n.dx + nz * n.dz;
      if (al < 2 || al > HB + 13) continue;
      const lt = nx * n.rx + nz * n.rz - LANE;
      if (lt > -2.2 && lt < 2.2 && obSp[k] < 2.5) return false;
    }
    return true;
  }
  /* Who may be in a crossroads. One approach at a time, up to A.platoon cars of it, and with them the approach
     facing it as long as nobody in the box is turning left or round (straight on and right turns from the two never
     cross). An approach kept waiting claims the next go (claimEdge), so a busy one cannot starve the one facing it. */
  function grant(c) {
    const nd = c.e.b, cl = claimEdge[nd], x = c.kind >= 2;
    if (cl >= 0 && cl !== c.e.id && SW.time - claimT[nd] < A.claimHold && SW.time >= claimT[nd]) return false;     // another approach has waited its turn
    let opp = false;
    if (resvCnt[nd] > 0) {
      const pe = C.edges[resvEdge[nd]];
      if (pe.id === c.e.id) { if (resvCnt[nd] - resvOpp[nd] >= A.platoon || (x && resvOpp[nd] > 0)) return false; }
      else if (pe.dx === -c.e.dx && pe.dz === -c.e.dz) { if (x || resvX[nd] > 0 || resvOpp[nd] >= A.platoon) return false; opp = true; }
      else return false;
    } else resvEdge[nd] = c.e.id;
    resvCnt[nd]++; if (opp) resvOpp[nd]++; if (x) resvX[nd]++;
    c.hold = nd; c.holdE = c.e.id; c.holdX = x; c.nodeT = 0; if (cl === c.e.id) claimEdge[nd] = -1;
    return true;
  }
  function release(c) {
    if (c.hold < 0) return;
    const nd = c.hold;
    if (resvCnt[nd] > 0) { resvCnt[nd]--; if (c.holdE !== resvEdge[nd] && resvOpp[nd] > 0) resvOpp[nd]--; if (c.holdX && resvX[nd] > 0) resvX[nd]--; }
    if (resvCnt[nd] === 0) { resvEdge[nd] = -1; resvOpp[nd] = 0; resvX[nd] = 0; }
    c.hold = -1;
  }
  function recount() {                                   // a safety net: rebuild the reservations from the cars that hold them
    resvCnt.fill(0); resvOpp.fill(0); resvX.fill(0); resvEdge.fill(-1);
    for (let i = 0; i < cars.length; i++) { const c = cars[i]; if (c.hold >= 0) { if (resvCnt[c.hold]++ === 0) resvEdge[c.hold] = c.holdE; if (c.holdX) resvX[c.hold]++; } }
    for (let i = 0; i < cars.length; i++) { const c = cars[i]; if (c.hold >= 0 && c.holdE !== resvEdge[c.hold]) resvOpp[c.hold]++; }
  }

  function amberLeft(e) {                                // s of amber left for the approach along e (the cycle is in city.js, C.light)
    const n = C.nodes[e.b]; let p = (SW.time + n.phase) % 24; if (e.dz === 0) p = (p + 12) % 24;
    return 11 - p;
  }
  /* A siren coming this way, along this road or across it: anything ahead of it gives way, whichever way it is going,
     so a car being chased meets traffic at the kerb and not across both lanes. 0 none, 1 from behind, 2 any other way. */
  function yieldTo(c) {
    if (c.oi < 0) return 0;
    const x = obX[c.oi], z = obZ[c.oi]; let r = 0;
    for (let i = 0; i < sirenN; i++) {
      const k = sirens[i]; if (k === c.oi || obSp[k] < A.sirenV) continue;
      const dx = x - obX[k], dz = z - obZ[k], f = dx * obFx[k] + dz * obFz[k], l = dx * obFz[k] - dz * obFx[k];
      if (f > -4 && f < A.sirenR && l > -A.sirenW && l < A.sirenW) { if (obFx[k] * obFx[c.oi] + obFz[k] * obFz[c.oi] > 0.7) return 1; r = 2; }
    }
    return r;
  }
  function clearBehind(c) {
    const v = c.veh, fx = obFx[c.oi], fz = obFz[c.oi], bx = v.pos.x - fx * (c.hl + 2.2), bz = v.pos.z - fz * (c.hl + 2.2);
    for (let k = 0; k < obN; k++) { if (obRef[k] === v) continue; const dx = obX[k] - bx, dz = obZ[k] - bz, r = 2.4 + obHl[k]; if (dx * dx + dz * dz < r * r) return false; }
    return true;
  }
  function honk(c) {
    const v = c.veh; v.honk = SW.time; hornOpts.x = v.pos.x; hornOpts.z = v.pos.z;
    if (SW.audio && SW.audio.play) SW.audio.play('horn', hornOpts);
  }

  // ---- one ambient car, one step
  function drive(c, dt) {
    const v = c.veh;
    if (c.hitCool > 0) c.hitCool -= dt;
    if (c.passCool > 0) c.passCool -= dt;
    if (v.bumped > 0) { const sp = v.bumped; v.bumped = 0; onHit(c, sp, null); }   // vehicle.js leaves the closing speed (m/s) when a physics car touches a rail car; this file clears it
    if (c.st === STUN) {                                 // vehicle.js physics has the car; the driver has let go
      const k = v.ctrl; if (k) { k.throttle = 0; k.steer = 0; k.brake = 0; k.handbrake = false; }
      c.t -= dt; c.stillT = 0;
      if (c.t <= 0 || v.sim !== 'full') endStun(c);     // time is up, or vehicle.js needed the physics slot back ('veh:sim')
      return;
    }
    let e = c.e, vmax = e.speed * c.pace, latT = 0, wait = W_NONE;
    const flee = c.fleeT > 0;
    if (flee) { c.fleeT -= dt; vmax *= A.fleeMul; }
    if (c.st === HALT) { c.t -= dt; vmax = 0; if (c.t <= 0) { c.st = DRIVE; if (c.fleeAfter) { c.fleeAfter = false; c.fleeT = A.fleeTime; } } }
    const hurry = sirenN > 0 && !c.route && !!SW.player && SW.dist2(v.pos.x, v.pos.z, SW.player.pos.x, SW.player.pos.z) < A.sirenClear * A.sirenClear;
    if (hurry && c.st === HALT && c.t > A.sirenHalt) { c.t = A.sirenHalt; c.fleeAfter = true; }
    if (c.giveT > 0) c.giveT -= dt;
    if (sirenN) { const y = yieldTo(c); if (y) { c.giveT = A.sirenHold; c.behind = y === 1; } }
    const give = c.giveT > 0 && !flee && !c.route;
    if (give && !c.turn) { latT = A.sirenLat; c.pass = false; vmax *= c.lat > A.sirenLat * 0.6 ? A.sirenSlow : 0.7; }      // aside first, then slow: braking in the lane would only block it

    if (c.route) {
      const r = c.route;
      if (c.held) vmax = 0;
      if (!c.turn && e.a === r[r.length - 2] && e.b === r[r.length - 1]) {       // on its last road: pull over and stop at the place
        const left = c.stopAt - c.s; vmax = left < 0.2 ? 0 : Math.min(vmax, Math.sqrt(2 * 2.2 * left)); if (left < 24) latT = 1.6;
        if (left < 0.6 && c.v < 0.3) c.arrived = true;
      }
    }
    const end = e.len - HB, stopS = e.len - A.stopLine - c.hl;
    if (!c.turn) {
      const dStop = stopS - c.s;
      if (c.kind !== 0) vmax = Math.min(vmax, Math.sqrt(c.vt * c.vt + 2 * A.decel * Math.max(0, end - c.s)));
      const light = flee || (give && c.behind) ? 'green' : C.light(e, SW.time);
      const late = light === 'amber' && dStop > c.v * (amberLeft(e) - 0.15);      // will not reach the line before the red
      if (c.hold >= 0 && ((light === 'red' && dStop > 0 && dStop > c.v * c.v / (2 * A.brakeMax)) || (light === 'amber' && (dStop > Math.max(0.3, c.v * c.v / (2 * A.decel) - 1) || (late && dStop > c.v * c.v / (2 * A.brakeMax)))))) release(c);   // the light changed and there is room to stop
      if (c.hold < 0 && dStop < 16 + c.v) {
        if (give && !c.behind) wait = W_LIGHT;            // nobody sets out across a siren's way; with one behind them they clear the crossroads as soon as it is free
        else if (!(light === 'green' || (light === 'amber' && !late && dStop < c.v * c.v / (2 * A.decel) - 1))) wait = W_LIGHT;
        else if (!exitClear(c)) wait = W_EXIT;
        else if (!grant(c)) {
          wait = W_NODE; c.nodeT += dt;
          const nd = e.b;                                  // opposing approaches share a green: the one kept waiting claims the next go
          if (c.nodeT > A.claimAfter && (claimEdge[nd] < 0 || claimEdge[nd] === e.id || SW.time - claimT[nd] >= A.claimHold || SW.time < claimT[nd])) { claimEdge[nd] = e.id; claimT[nd] = SW.time; }
        }
      }
      if (c.hold < 0) vmax = Math.min(vmax, dStop <= 0.1 ? 0 : Math.sqrt(2 * A.decel * dStop));
      if (c.s > e.len - 30) { c.pass = false; if (latT > 0 && !give) latT = 0; }
    } else if (c.kind !== 0) vmax = Math.min(vmax, c.vt);

    // reversing out of a jam
    if (c.rev > 0) {
      c.rev -= dt;
      if (c.turn || c.s < HB + 5 || !clearBehind(c)) c.rev = 0;
      else {
        c.v = -A.reverseSpeed; c.s += c.v * dt; c.pass = false; c.stillT = 0;
        c.lat += SW.clamp(-c.lat, -0.5 * dt, 0.5 * dt);
        place(c, dt, c.v * dt); c.wait = W_BLOCK; return;
      }
    }

    // whatever is in the path
    const range = 10 + c.v * 2.2, g = scanPath(c, c.lat, range, 0), lead = sLead, ref = sRef;
    if (g < range) {
      const want = A.minGap + (TT.gap - A.minGap) * SW.sat(c.v / TT.cruise);
      vmax = Math.min(vmax, Math.max(0, lead + (g - want) * 0.9), Math.sqrt(lead * lead + 2 * A.decel * Math.max(0, g - A.minGap * 0.6)));
      if (give && c.lat < A.sirenLat - 0.1 && g > 1.2) vmax = Math.max(vmax, Math.min(A.sirenCreep, e.speed));
    }
    if (g < 5 && c.v < 0.4 && lead < 0.4 && c.st === DRIVE) {
      const q = ref && ref._tr;
      if (q && !q.parked && q.st === DRIVE && !(q.wait === W_BLOCK && q.blockT > A.passAfter)) { wait = W_QUEUE; c.blockT = 0; }   // a queue: the car ahead is waiting for something sensible
      else {
        wait = W_BLOCK; c.blockT += dt; c.honkT -= dt;
        if (c.blockT > A.honkAfter && c.honkT <= 0) { honk(c); c.honkT = A.honkEvery; }
        if (c.blockT > (ref && ref.spec !== undefined ? A.passAfter : A.passPerson) && !c.pass && !c.turn && c.passCool <= 0 && ref && ref.pos && c.s > HB + 4 && c.s < e.len - 40) {
          const need = Math.max(A.passMin, A.passClear - (c.blockT - A.passAfter) * A.passHurry);       // the longer the wait, the smaller the gap a driver takes
          if (scanPath(c, -A.passLat, need, 3) >= need) { c.pass = true; c.passT = 0; } else c.passCool = 1;
        }
      }
    } else if (c.v > 3) { c.blockT = 0; c.honkT = 0; }
    if (c.pass) {
      latT = -A.passLat; c.passT += dt;
      if (c.lat > -A.passLat + 0.4 && g > 1.2 && c.st === DRIVE) vmax = Math.max(vmax, Math.min(A.passCreep, e.speed));   // nose out while steering round
      if (c.passT > 1.5 && scanPath(c, 0, 10, c.hl * 2 + 3) >= 10) { c.pass = false; c.passCool = 4; c.blockT = 0; }
      else if (c.passT > 6 && c.v < 0.3) { c.pass = false; c.passCool = 6; c.rev = A.reverse; }     // met someone coming the other way: back off
    }
    if (hurry && wait === W_BLOCK && !c.turn && c.stillT > A.sirenBack && clearBehind(c)) c.rev = A.reverse;
    if (c.stillT > A.stuckOn && c.st === DRIVE) {        // in view and going nowhere: try something
      if (wait === W_EXIT || wait === W_NODE) { if (c.hold < 0) pickNext(c, c.n); c.stillT = A.stuckOn - 5; }
      else if (wait === W_BLOCK && !c.turn) { c.rev = A.reverse; c.stillT = A.stuckOn - 5; }
    }
    c.wait = wait;

    // sideways, speed, distance
    if (!c.turn && latT !== c.lat) {
      const out = c.pass || c.lat < -0.05, lr = (out || give ? Math.max(A.passSide, Math.min(A.latRate, 0.9 * c.v)) : Math.min(A.latRate, 0.4 * c.v)) * dt, to = c.lat + SW.clamp(latT - c.lat, -lr, lr);
      if (!out || scanPath(c, to, 3, c.hl + 2.5) > 0.5) c.lat = to;       // out of its lane a car only moves across into room that is empty alongside
    }
    if (c.v < 0) c.v = 0;
    if (c.v < vmax) c.v = Math.min(vmax, c.v + A.accel * (flee ? 1.6 : 1) * dt); else c.v = Math.max(vmax, c.v - A.brakeMax * dt);
    let ds = c.v * dt;
    if (g < range) { const room = Math.max(0, g - 0.7); if (ds > room) { ds = room; c.v = ds / dt; } }
    if (!c.turn) {
      c.s += ds;
      if (c.hold < 0 && c.s > stopS && c.s - ds <= stopS) { c.s = stopS; c.v = 0; }
      if (c.s >= end) { if (c.hold < 0) { c.s = end; c.v = 0; } else { c.turn = true; c.u = c.s - end; c.ox += e.rx * c.lat; c.oz += e.rz * c.lat; c.lat = 0; } }
    } else c.u += ds;
    if (c.turn && c.u >= c.L) {
      const over = c.u - c.L; c.e = c.n; c.s = HB + over; c.turn = false; c.u = 0; pickNext(c, null);
    }
    if (!c.turn && c.hold >= 0 && c.hold === c.e.a && c.s >= HB + c.hl + 0.5) release(c);
    place(c, dt, ds);
  }
  function place(c, dt, ds) {
    const v = c.veh; railPos(c, tp);
    const ad = ds < 0 ? -ds : ds;
    if (c.ox !== 0 || c.oz !== 0) { const k = Math.exp(-A.blendK * ad); c.ox *= k; c.oz *= k; if (c.ox * c.ox + c.oz * c.oz < 1e-4) c.ox = c.oz = 0; }
    const x = tp.x + c.ox, z = tp.z + c.oz, dx = x - v.pos.x, dz = z - v.pos.z;
    if (ad > 1e-4 && dx * dx + dz * dz > 1e-9) {
      v.yaw = SW.dampAng(v.yaw, ds < 0 ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz), A.yawK, dt);
      if (v.yaw > Math.PI) v.yaw -= 2 * Math.PI; else if (v.yaw < -Math.PI) v.yaw += 2 * Math.PI;
    }
    v.pos.x = x; v.pos.z = z; v.speed = c.v;
    if (v.vel) { v.vel.x = Math.sin(v.yaw) * c.v; v.vel.z = Math.cos(v.yaw) * c.v; }
    if (c.v > 0.3 || c.v < -0.3) c.stillT = 0; else c.stillT += dt;
  }

  // ---- being hit
  function fullOk() {
    const V = SW.vehicles; let n = 0;
    if (typeof V.fullCount === 'function') n = V.fullCount(); else if (typeof V.fullCount === 'number') n = V.fullCount;
    else for (let i = 0; i < V.list.length; i++) if (V.list[i].sim === 'full') n++;
    return n < B.fullSim;
  }
  /* sp is the closing speed in m/s; by is the vehicle that did it when that is known. A light touch: the driver
     stops for a moment. A hard one: the car is vehicle.js's for A.stun seconds (when there is a physics slot left),
     knocked the way it was hit, and after that the driver flees. */
  function onHit(c, sp, by) {
    if (c.parked || c.hitCool > 0 || c.st === STUN) return;
    const v = c.veh; c.hitCool = 0.8; c.pass = false; c.rev = 0;
    if (sp >= A.hardHit) {
      release(c);
      if (v.sim === 'rail' && v.vel && v.ctrl && fullOk()) {
        v.sim = 'full'; v.driver = 'ai'; c.st = STUN; c.t = A.stun; c.fleeAfter = false;
        const k = v.ctrl; k.throttle = 0; k.steer = 0; k.brake = 0; k.handbrake = false;
        v.vel.x = Math.sin(v.yaw) * c.v; v.vel.z = Math.cos(v.yaw) * c.v;
        if (by && by.pos) { const dx = v.pos.x - by.pos.x, dz = v.pos.z - by.pos.z, d = Math.sqrt(dx * dx + dz * dz); if (d > 0.1) { const j = Math.min(sp, 20) * A.kick / d; v.vel.x += dx * j; v.vel.z += dz * j; } }
      } else { c.st = HALT; c.t = A.stun; c.fleeAfter = true; }
    } else if (c.st !== HALT) { c.st = HALT; c.t = A.hitStop + rnd() * A.hitStopVar; }
  }
  function endStun(c) {
    if (c.st !== STUN) return;
    reanchor(c);
    if (c.st === STUN) { c.st = DRIVE; c.t = 0; if (!c.parked) c.fleeT = A.fleeTime; }
  }
  function nearest(x, z) {                               // C.nearestEdge, kept away from the one corner where it has no road to give
    x = SW.clamp(x, 0, C.W - 0.01); z = SW.clamp(z, 0, C.W - 0.01);
    if (x >= N * CH && z >= N * CH) { if (x - N * CH > z - N * CH) z = N * CH - 0.5; else x = N * CH - 0.5; }
    return C.nearestEdge(x, z);
  }
  /* Back onto the rails after vehicle.js physics has had the car: pick the lane that suits where it points, and keep
     the difference as an offset that fades as the car drives, so there is no jump. */
  function reanchor(c) {
    const v = c.veh, ne = nearest(v.pos.x, v.pos.z); let e = ne.edge, s = ne.s;
    if (Math.sin(v.yaw) * e.dx + Math.cos(v.yaw) * e.dz < 0) { const r = C.edge(e.b, e.a); if (r) { e = r; s = e.len - s; } }
    s = SW.clamp(s, HB + 1, e.len - A.stopLine - c.hl - 0.5);
    C.lanePos(e, s, tmp);
    const ox = v.pos.x - tmp.x, oz = v.pos.z - tmp.z;
    if (ox * ox + oz * oz > A.maxBlend * A.maxBlend || !C.sees(v.pos.x, v.pos.z, tmp.x, tmp.z)) {   // shoved well off the road, or round a corner from it: the driver gets out and runs
      v.driver = null; if (v.sim !== 'parked') v.sim = 'parked'; v.speed = 0; if (v.vel) { v.vel.x = 0; v.vel.z = 0; }
      take(cars, c); c.parked = true; c.abandoned = true; c.key = -1; c.offT = 0; parked.push(c);
      if (SW.peds && SW.peds.eject) SW.peds.eject(v.pos.x + Math.cos(v.yaw) * 1.7, v.pos.z - Math.sin(v.yaw) * 1.7);
      return;
    }
    v.sim = 'rail'; v.driver = 'ai';
    c.e = e; c.s = s; c.turn = false; c.u = 0; c.lat = 0; c.ox = ox; c.oz = oz; c.v = SW.clamp(+v.speed || 0, 0, 6); c.wait = W_NONE; c.blockT = 0;
    pickNext(c, null);
  }

  // ---- adding and removing
  function take(arr, c) { const i = arr.indexOf(c); if (i >= 0) { arr[i] = arr[arr.length - 1]; arr.pop(); } }
  function note(name, c, why) {
    const v = c.veh, dx = v.pos.x - view.x, dz = v.pos.z - view.z;
    info.dist = Math.sqrt(dx * dx + dz * dz); info.seen = inView(v.pos.x, v.pos.z); info.off = c.offT; info.why = why; info.parked = c.parked;
    SW.emit(name, v, info);
  }
  function drop(c, why, gone) {                          // gone: the vehicle was already removed by somebody else
    const v = c.veh;
    if (!gone) { note('traffic:despawn', c, why); }
    release(c);
    if (c.key >= 0 && why !== 'taken') spotUsed.delete(c.key);
    take(c.parked ? parked : cars, c);
    v._tr = null; c.veh = null;
    if (!gone && why !== 'taken') SW.vehicles.remove(v);
    if (c.route) c.route = null; else pool.push(c);      // whoever scripted a car may still be holding its record: never hand that one out again
  }
  function pickType(mix, r) {
    const TY = SW.vehicles.TYPES || {}; let sum = 0;
    for (const k in mix) if (TY[k]) sum += mix[k];
    if (sum <= 0) return null;
    r *= sum;
    for (const k in mix) if (TY[k]) { r -= mix[k]; if (r <= 0) return k; }
    return null;
  }
  function pickColour(type, r) {
    const sp = SW.vehicles.TYPES[type], cols = (sp && (sp.colours || sp.colors || sp.cols)) || DEF_COLS;
    return cols.length ? cols[Math.min(cols.length - 1, (r * cols.length) | 0)] : null;
  }
  function tooClose(x, z, gap) {
    const L = SW.vehicles.list, g2 = gap * gap;
    for (let i = 0; i < L.length; i++) { const dx = L[i].pos.x - x, dz = L[i].pos.z - z; if (dx * dx + dz * dz < g2) return true; }
    return false;
  }
  function make(type, x, z, yaw, r, sim, driver) {
    if (!pool.length) return null;
    spawnOpts.sim = sim; spawnOpts.driver = driver; spawnOpts.colour = spawnOpts.color = pickColour(type, r);
    const v = SW.vehicles.spawn(type, x, z, yaw, spawnOpts);
    if (!v) return null;
    if (v.mesh && v.mesh.visible === false) v.mesh.visible = true;       // vehicle.js hands out a body it has just built still hidden (its pool only shows the ones it reuses)
    const c = pool.pop();
    c.veh = v; v._tr = c; c.hl = (v.length || 4.2) / 2; c.hw = (v.width || 1.8) / 2;
    c.parked = sim === 'parked'; c.abandoned = false; c.key = -1; c.offT = 0; c.stillT = 0; c.hold = -1; c.st = DRIVE; c.t = 0; c.fleeT = 0; c.fleeAfter = false;
    c.blockT = 0; c.honkT = 0; c.pass = false; c.passT = 0; c.passCool = 0; c.ox = c.oz = 0; c.hitCool = 0; c.nodeT = 0; v.bumped = 0; c.rev = 0; c.wait = W_NONE; c.lat = 0; c.turn = false; c.u = 0; c.oi = -1;
    return c;
  }
  function target() {
    const ch = C.chunkAt(SW.clamp(view.px, 0, C.W - 1), SW.clamp(view.pz, 0, C.W - 1)), D = ch && SW.DISTRICTS[ch.district];
    return Math.min(SW.low ? B.carsLow : B.cars, Math.round((SW.low ? B.carsLow : B.cars) * (D ? D.cars : 1) * SW.sat(TR.density)));
  }
  function trySpawn() {
    const sp = view.sp; let ang;
    if (sp > 3 && rnd() < 0.85) ang = Math.atan2(view.vx, view.vz) + (rnd() + rnd() - 1) * 0.9;      // mostly ahead of where the player is going
    else ang = rnd() * Math.PI * 2;
    const ax = Math.sin(ang), az = Math.cos(ang), seen = view.wide || ax * view.hx + az * view.hz >= view.cos;
    const d = (seen ? TT.spawnSeen + Math.min(30, sp * 0.6) : TT.spawnUnseen) + 2 + rnd() * A.spawnBand;
    const x = view.x + ax * d, z = view.z + az * d;
    if (!C.inWorld(x, z, 2)) return false;
    const ne = nearest(x, z), e = ne.edge; if (!e) return false;
    const s = SW.clamp(ne.s, HB + 6, e.len - A.stopLine - 10);
    C.lanePos(e, s, tmp);
    const ok = spotOk(tmp.x, tmp.z); if (!ok) return false;
    if (ok === 1 && sp < 15 && rnd() < 0.6 && (tmp.x - view.x) * e.dx + (tmp.z - view.z) * e.dz > 0.5 * d) return false;   // in view and driving away: it would only leave again
    if (tooClose(tmp.x, tmp.z, A.spawnGap)) return false;
    const ch = C.chunkAt(tmp.x, tmp.z), D = ch && SW.DISTRICTS[ch.district]; if (!D) return false;
    const type = pickType(D.carMix, rnd()); if (!type) return false;
    const c = make(type, tmp.x, tmp.z, e.yaw, rnd(), 'rail', 'ai'); if (!c) return false;
    c.e = e; c.s = s; c.pace = 0.85 + rnd() * 0.3; c.v = e.speed * c.pace * 0.9;
    c.veh.speed = c.v; pickNext(c, null); cars.push(c);
    note('traffic:spawn', c, ok === 1 ? 'seen' : 'unseen');
    return true;
  }
  function parkedCap() { return SW.low ? A.parkedCapLow : A.parkedCap; }
  function tryPark() {                                   // look at a few parking spots a step, going round the chunks near the camera
    const span = A.parkedRange * 2 + 1, ci = Math.floor(view.x / CH), cj = Math.floor(view.z / CH), fill = SW.low ? A.parkedFillLow : A.parkedFill;
    for (let tries = 0; tries < 6; tries++) {
      if (pc >= span * span) pc = 0;
      const ch = C.chunk(ci - A.parkedRange + (pc % span), cj - A.parkedRange + ((pc / span) | 0));
      if (!ch || ps >= ch.parking.length) { pc++; ps = 0; continue; }
      const idx = ps++, key = (ch.i + ch.j * (N + 1)) * 1024 + idx;
      if (spotUsed.has(key) || SW.hash2(key, 77) >= fill) continue;
      const p = ch.parking[idx], ok = spotOk(p.x, p.z);
      if (!ok || tooClose(p.x, p.z, A.parkedGap)) continue;
      const type = pickType(SW.DISTRICTS[ch.district].carMix, SW.hash2(key, 78)); if (!type) return;
      const c = make(type, p.x, p.z, p.yaw, SW.hash2(key, 79), 'parked', null); if (!c) return;
      c.key = key; spotUsed.set(key, c); c.v = 0; parked.push(c);
      note('traffic:spawn', c, ok === 1 ? 'seen' : 'unseen');
      return;
    }
  }
  function cull(arr, dt) {
    const mine = SW.player && SW.player.vehicle;
    for (let i = arr.length - 1; i >= 0; i--) {
      const c = arr[i], v = c.veh, dx = v.pos.x - view.x, dz = v.pos.z - view.z, d2 = dx * dx + dz * dz, seen = inView(v.pos.x, v.pos.z);
      if (seen) c.offT = 0; else c.offT += dt;
      if (v === mine || c.route) continue;
      if (seen) { if (d2 > TT.despawnSeen * TT.despawnSeen && inView(v.pos.x, v.pos.z, true)) drop(c, 'far'); continue; }
      if (c.offT < TT.grace) continue;
      const far = c.abandoned ? A.abandonedFar : TT.despawnUnseen;
      if (d2 > far * far) drop(c, 'unseen');
      else if (!c.parked && c.stillT > A.stuckOff && d2 > TT.spawnUnseen * TT.spawnUnseen) drop(c, 'stuck');
    }
  }
  function housekeeping() {                              // somebody else may have removed one of our cars
    const L = SW.vehicles.list;
    for (let i = cars.length - 1; i >= 0; i--) if (cars[i].veh.removed || L.indexOf(cars[i].veh) < 0) drop(cars[i], 'gone', true);
    for (let i = parked.length - 1; i >= 0; i--) if (parked[i].veh.removed || L.indexOf(parked[i].veh) < 0) drop(parked[i], 'gone', true);
    recount();
  }

  TR.clearNear = (x, z, r) => {
    if (!SW.vehicles) return;
    const mine = SW.player && SW.player.vehicle;
    for (let a = 0; a < 2; a++) { const arr = a ? parked : cars; for (let i = arr.length - 1; i >= 0; i--) { const v = arr[i].veh; if (v !== mine && !arr[i].route && SW.dist2(v.pos.x, v.pos.z, x, z) < r * r) drop(arr[i], 'clear'); } }
    TR.count = cars.length; TR.parked = parked.length;
  };

  /* A car a job needs: it drives by every rule above (lights, gaps, reactions) but along a list of crossroads, is never
     cleared away, and pulls over at the end. nodes: node numbers, the first two are the road it starts on.
     o { s: m along that road, stopAt: m along the last one, pace, held: true to wait until rec.held = false }.
     Returns its record { veh, held, arrived }; veh is null once the car is gone. unscript(rec) makes it ordinary again. */
  TR.scripted = (type, colour, nodes, o) => {
    if (!SW.vehicles || !pool.length || nodes.length < 2) return null;
    const e = C.edge(nodes[0], nodes[1]); if (!e) return null;
    C.lanePos(e, o.s, tmp); const x = tmp.x, z = tmp.z; TR.clearNear(x, z, 12);
    const c = make(type, x, z, e.yaw, 0, 'rail', 'ai'); if (!c) return null; pool.push(rec());      // this record leaves the pool for good
    c.veh.colour = colour; if (c.veh.mesh) c.veh.mesh.userData.paint.material = SW.R.paint(colour);
    c.route = nodes.slice(); c.held = !!o.held; c.arrived = false; c.stopAt = o.stopAt; c.e = e; c.s = o.s; c.pace = o.pace || 1; c.v = 0; c.lat = o.held ? 1.6 : 0; c.veh.owner = 'mission';
    pickNext(c, null); cars.push(c); C.lanePos(e, o.s, tmp); return c;
  };
  TR.unscript = (c) => {
    if (!c || !c.veh || !c.route) return; const v = c.veh; c.held = false; v.owner = 'traffic';
    if (c.arrived) { release(c); v.driver = null; v.sim = 'parked'; v.speed = 0; if (v.vel) { v.vel.x = 0; v.vel.z = 0; } take(cars, c); c.parked = true; c.abandoned = true; c.key = -1; c.offT = 0; parked.push(c); }
    c.route = null;
  };

  SW.on('veh:crash', (a, b, sp) => {
    const ca = a && a._tr, cb = b && b._tr;
    if (ca && cb && !ca.parked && !cb.parked && a.sim === 'rail' && b.sim === 'rail') return;      // two of ours brushing: not a crash
    if (ca) onHit(ca, +sp || 0, b); if (cb) onHit(cb, +sp || 0, a);
  });
  SW.on('veh:sim', (v, sim) => { const c = v && v._tr; if (c && !c.parked && sim === 'rail') endStun(c); });      // vehicle.js took the physics slot back
  SW.on('player:enter', (v) => {                         // the player takes one of ours: let go of it
    const c = v && v._tr; if (!c) return;
    const hadDriver = !c.parked;
    drop(c, 'taken');
    v.owner = 'traffic';
    if (hadDriver && SW.peds && SW.peds.eject) SW.peds.eject(v.pos.x + Math.cos(v.yaw) * 1.7, v.pos.z - Math.sin(v.yaw) * 1.7);   // out of the driver's door, on the left
    TR.count = cars.length; TR.parked = parked.length;
  });
  SW.on('player:exit', (v) => {                          // and a car of ours the player leaves is ours to clear away later
    if (!v || v._tr || v.owner !== 'traffic' || !pool.length || !SW.vehicles || SW.vehicles.list.indexOf(v) < 0) return;
    const c = pool.pop(); c.veh = v; v._tr = c; c.parked = true; c.abandoned = true; c.key = -1; c.offT = 0; c.stillT = 0; c.hold = -1; c.st = DRIVE; parked.push(c);
  });

  function reset() {
    if (SW.vehicles) {
      const L = SW.vehicles.list;
      for (let a = 0; a < 2; a++) { const arr = a ? parked : cars; for (let i = arr.length - 1; i >= 0; i--) { const c = arr[i]; drop(c, 'reset', L.indexOf(c.veh) < 0); } }
    }
    resvCnt.fill(0); resvOpp.fill(0); resvX.fill(0); resvEdge.fill(-1); claimEdge.fill(-1); claimT.fill(-9); spotUsed.clear(); spawnT = 0; houseT = 0; pc = ps = 0; view.has = false; view.vx = view.vz = 0;
    TR.count = 0; TR.parked = 0; filled = false; age = 0;
  }
  let filled = false, age = 0;
  function step(dt) {
    if (!SW.vehicles || !SW.vehicles.list || !SW.R || !SW.R.camera) return;
    updateView(dt);
    cacheObstacles();
    for (let i = cars.length - 1; i >= 0; i--) drive(cars[i], dt);
    cull(cars, dt); cull(parked, dt);
    if (++age < (SW.player ? 8 : 1)) return;             // the camera is not where it will be until the first frame is drawn
    const want = target();
    if (!filled) {                                       // the first step of a game: fill the streets at once, by the same rules
      filled = true;
      for (let k = 0; k < A.fill && cars.length < want; k++) trySpawn();
      for (let k = 0; k < A.fill && parked.length < parkedCap(); k++) tryPark();
    }
    spawnT -= dt;
    if (spawnT <= 0 && cars.length < want) { spawnT = A.spawnEvery; for (let k = 0; k < A.spawnTries; k++) if (trySpawn()) break; }
    if (parked.length < parkedCap()) tryPark();
    houseT -= dt; if (houseT <= 0) { houseT = 1; housekeeping(); }
    TR.count = cars.length; TR.parked = parked.length;
  }
  function init() { for (let i = 0; i < B.cars + A.parkedCap + 8; i++) pool.push(rec()); }

  SW.system({ name: 'traffic', order: 30, init: init, reset: reset, step: step });
})();
