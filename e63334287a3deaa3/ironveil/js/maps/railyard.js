/* WWII: Frontline, mission 3: Rail Yard. The next night, 7 June 1944, a rail yard on the edge of a town inland. Eight tracks
   run east to west between a wall on the south (the road and the town behind it) and a wall on the north, the rows of
   parked wagons making lanes three metres wide. On the fourth track stands a fuel train with steam up: six tank wagons
   behind a locomotive, bound for the panzer divisions. An engine shed and a water tower are in the north-west corner.
   You come in from the town's back gardens: through a bomb gap in the south wall, or the guarded gate.
   The job: three satchel charges on three of the tank wagons, all on one fuse. Setting the first one starts it burning
   (3:00), so the other two have to go on fast and you have to be well clear. A machine gun at the engine's end of the
   train looks straight down the lane the charges are in; the wagons and stacks along it are the cover. The truck that
   gets you out waits behind the engine shed, so the way out is through the shed (or round it), with the clock running
   and the yard awake. All three set, you climb the coal stage by the north gate and watch the train go up (the checkpoint);
   it takes the floodlights with it, men come running to the fire, and the truck is at the far end of the dark yard: past
   them low and quiet, or shooting, which brings more.
   The beats, as intended intensity from 0 to 1: gardens 0.1 (quiet) > getting into the yard 0.4 > the lanes 0.5 > the
   charges under the gun 0.8 > the clock and the run 0.9 > the coal stage
   and the blast 0.2 > the dark yard 0.7 > the truck 0.2.
   Coordinates: x east, z south, metres. */
(function () {
  'use strict';
  const MO = window.MO, PR = MO.props;
  const WHO = 'Cpl. Dunning', DRV = 'Marcel', FUSE_T = 180, WS = 24, WN = -52;
  const TR = [-26, -20, -14, -8, -2, 4, 10, 16], FT = -8;      // the tracks' centre lines, north to south; the fuel train's
  const SHED = [-58, -45, -24, -33], TRUCK = { x: -55, z: -48.5 }, MG1 = { x: 60, z: -5, face: -Math.PI / 2 }, MG2 = { x: 27, z: 19.6, face: 0 };
  const TANKS = [-12.75, -4.0, 4.75, 13.5, 22.25, 31.0], LOCO = 50.3;      // the fuel train: its tank wagons (west to east) and the engine
  const SET = [1, 3, 5];      // the tank wagons the charges go on (A, B, C)
  const CS = { x0: 53, x1: 59.4, z0: -42.5, z1: -38.5, top: 4.5, foot: { x: 50.3, z: -43.3 } };      // the coal stage: its deck, and the foot of its stair (up the north side, out of sight of the yard)
  /* where the men who come running end up once they have been to the fire: spread over the north yard, between you and the truck.
     They stare at the fire: whoever goes behind them low is noticed late */
  const HUNT = [[-16, -30.5, 0.4], [27, -36.8, 0.3], [-6, -36.5, 0.2], [11, -30, 0.1], [17, -36, 0.1], [3, -31, 0.2]];
  /* and the three who do not run to it: one walks the passage between the shed and the north wall, one the shed's south aisle (the cold
     engine is between him and whoever takes the north one), one goes round the truck. Each walks away from you half the time. */
  const KEEP = [['r', [[-32, -49.2], [-45, -49.2]]], ['r', [[-28, -35.6], [-49, -35.6]]], ['s', [[-47, -47.4], [-60.5, -47.2]]]];
  const GLARE = 11;      // s after the last wagon has gone when nobody who is not already fighting sees further than a few metres: they have been looking into the blaze
  const FROM = [[-31, 27], [27, 28], [-31, 30], [29, 30], [-60, 20]];      // the breach, the gate, the west end
  let sent = [], shells = [], godByMe = false;      // not part of the saved state
  const inRect = (x, z, x0, z0, x1, z1, f) => Math.min(MO.smooth(x0 - f, x0, x), MO.smooth(x1 + f, x1, x), MO.smooth(z0 - f, z0, z), MO.smooth(z1 + f, z1, z));
  const PUDDLES = [[-40, 7, 2.2], [-18, 1, 2.6], [6, 7, 2.0], [22, 1.2, 2.4], [40, 7, 2.2], [-50, -11, 2.4], [-8, -11, 2.0], [18, -17, 2.6], [44, -11, 2.0], [-36, -23, 2.2],
    [-2, -23, 2.4], [30, -23, 2.0], [-6, -38, 2.6], [12, -46, 2.2], [36, -40, 2.4], [-30, 20.5, 2.0], [8, 20.5, 2.4], [44, 20.5, 2.0], [-20, 29, 1.8], [12, 29.5, 2.2],
    [40, 29, 2.0], [-40, -48, 2.2], [-36, 58, 2.0], [10, 60, 2.4]];
  function paint(x, z) {
    const n = MO.fbm(x * 0.13 + 7, z * 0.13 + 19, 4), n2 = MO.fbm(x * 0.5 + 3, z * 0.5 + 8, 3);
    const yard = inRect(x, z, -70, WN + 0.3, 70, WS - 0.3, 0.6), road = (1 - MO.smooth(2.6, 3.4, Math.abs(z - 29) + (n2 - 0.5) * 0.6)) * (1 - yard);
    const north = (1 - MO.smooth(2.4, 3.2, Math.abs(z + 62) + (n2 - 0.5) * 0.6)) * MO.smooth(-62, -58, z);
    let cob = Math.max(road, north, inRect(x, z, -24, -46, -6, -32, 0.8) * MO.smooth(0.3, 0.45, n + 0.12), inRect(x, z, 22, 17, 32, 24, 0.6), inRect(x, z, 42, -52, 52, -44, 0.6), inRect(x, z, -36, 26, -32, 60, 0.4) * 0.8);
    cob *= 1 - 0.6 * MO.smooth(0.62, 0.72, n2) * yard;
    const gardens = MO.smooth(33, 36, z) * (1 - cob), grass = MO.sat(gardens * MO.smooth(0.3, 0.42, n + 0.15) + (1 - yard) * MO.smooth(0.58, 0.7, n) * 0.6 - road);
    let low = 0.5 + (n - 0.5) * 0.22 + (n2 - 0.5) * 0.06;
    for (const p of PUDDLES) { const d = Math.hypot(x - p[0], z - p[1]) / p[2]; if (d < 1) { const f = 1 - d * d; low -= 0.3 * f * f * (0.7 + 0.6 * n2); } }
    for (const t of TR) { const d = Math.abs(z - t); if (d > 1.9 && d < 3.1) low -= 0.05 * (0.4 + n2); }      // water stands along the ballast's edges
    return [low, 1 - cob, grass, 0];
  }
  /* the fuel train's tank wagons and the satchels' places */
  const tankX = (i) => TANKS[i], chargeX = (i) => TANKS[SET[i]] + 0.9;

  /* the blast: every tank wagon with a charge on it (or, if the fuse ran down early, the ones that had one) goes up, the
     next one catching from it; what stands near is killed, the wagons burn */
  function blast(M, st, all) {
    const L = MO.level, P = MO.player, A = MO.audio; st.blown = true; MO.hud.clock('');
    const ids = all ? TANKS.map((_, i) => i) : SET.filter((_, i) => L.targets[i].planted);
    ids.forEach((i, k) => shells.push({ x: tankX(i), z: FT, t: 0.05 + k * 0.22, boom: true }));
    scorch(true, ids); A.play('explosion_far', { vol: 1, delay: 0.3 }); if (all) setFloods(false); MO.fx.shake = Math.max(MO.fx.shake, 0.5);      // you feel it wherever you are
    MO.enemies.shout(P.pos.x, P.pos.z, 400, P.pos.x, P.pos.z);
  }
  /* the coal stage: a stone bunker with a timber deck, coal along its front, a chute on its south face; eighteen steps up the north side */
  function coalStage(b) {
    const w = CS.x1 - CS.x0, d = CS.z1 - CS.z0, cx = (CS.x0 + CS.x1) / 2, cz = (CS.z0 + CS.z1) / 2, T = CS.top, R = T / 18, TD = 0.36, sz = CS.z0 - 0.8, xs = CS.foot.x + 0.7;
    b.box('stone', w, T - 0.12, d, cx, (T - 0.12) / 2, cz, { ch: 0.05 }); b.box('planks_dark', w + 0.2, 0.12, d + 0.2, cx, T - 0.06, cz, { ch: 0.01 }); b.col(cx, T / 2, cz, w, T, d, 'stone');
    for (let i = 0; i < 18; i++) { const x = xs + (i + 0.5) * TD, t = (i + 1) * R; b.box('planks', TD + 0.02, 0.07, 1.5, x, t - 0.035, sz, { ch: 0.01, col: 0.75 }); b.col(x, t / 2, sz, TD, t, 1.6, 'wood'); }
    const xl = xs + 18 * TD, lw = CS.x1 - xl;      // the landing at the top, level with the deck
    b.box('planks', lw, 0.1, 1.6, xl + lw / 2, T - 0.05, sz, { ch: 0.01, col: 0.75 }); b.col(xl + lw / 2, T / 2, sz, lw, T, 1.6, 'wood');
    b.box('stone', 18 * TD * 0.5 + lw, T * 0.5, 1.3, CS.x1 - (18 * TD * 0.5 + lw) / 2, T * 0.25, sz, { ch: 0.04, col: 0.85 });      // built up under the upper half
    for (const [x0, x1, z0, z1] of [[CS.x0, CS.x1, CS.z1 - 0.14, CS.z1], [CS.x0, CS.x0 + 0.14, CS.z0, CS.z1], [CS.x1 - 0.14, CS.x1, CS.z0 - 1.6, CS.z1], [CS.x0, xl, CS.z0, CS.z0 + 0.14], [xl, CS.x1, CS.z0 - 1.6, CS.z0 - 1.46]]) {      // boards to crouch behind; open where the stair comes up
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; for (const y of [0.25, 0.62, 0.95]) b.box('planks_dark', x1 - x0, 0.28, z1 - z0, mx, T + y, mz, { ch: 0.01, col: 0.7 + y * 0.2 }); b.col(mx, T + 0.55, mz, x1 - x0, 1.1, z1 - z0, 'wood'); }
    b.box('steel_dark', 1.3, 0.1, 1.9, cx - 1.2, T - 1.2, CS.z1 + 0.75, { rx: 0.6, ch: 0.01 }); for (const s of [-0.65, 0.65]) b.box('steel_dark', 0.06, 0.4, 1.9, cx - 1.2 + s, T - 1.0, CS.z1 + 0.75, { rx: 0.6, ch: 0 });
    PR.lamp(b, CS.foot.x - 0.6, CS.z0 - 2.0, -Math.PI / 2, 3.6);
  }
  /* after the blast: the lights are out, everybody still standing goes to the fire, and more run in from the town side. They
     look round it, then spread out over the north yard. In the dark a man kept low is noticed later (drowsy) */
  function toTheFire(M, st) {
    const EN = MO.enemies, P = MO.player, go = (s, i) => { s.state = 'alert'; s.aware = 0; s.path = null; s.cover = null; s.seen.x = tankX(i % 6); s.seen.z = FT + (s.z > FT ? 3 : -3); s.searchT = 11 + (i % 5) * 2.5; s.dash = true; };
    EN.queue.length = 0; EN.glareT = MO.time + GLARE; let k = 0; const kept = [];
    for (const s of EN.list) if (s.alive && s.mg) { s.state = 'idle'; s.aware = 0; }
    for (const [kind, way] of KEEP) { const [x, z] = way[0], at = (s) => Math.hypot(s.x - x, s.z - z); if (at(P.pos) < 20) continue;      // (one who is there anyway, else a new man)
      let s = EN.list.filter((q) => q.alive && !q.mg && q.kind === kind && !(q.downT >= 0) && kept.indexOf(q) < 0 && at(q) < 16).sort((a, c) => at(a) - at(c))[0] || EN.spawn(kind, x, z, { path: way, plain: true });
      s.post.drowsy = 0.35; s.sharp = true; s.route = way; s.ri = 1; s.wait = 0; s.state = 'patrol'; s.aware = 0; s.path = null; s.cover = null; s.dash = false; kept.push(s); }
    for (const s of EN.list) if (s.alive && !s.mg && kept.indexOf(s) < 0) { s.post.drowsy = 0.55; if (Math.hypot(s.x - P.pos.x, s.z - P.pos.z) > 6) go(s, k++); }
    for (let i = 0; i < HUNT.length && EN.alive() < 12; i++) { const f = FROM[i % FROM.length], h = HUNT[i], s = EN.spawn(i % 4 === 3 ? 's' : 'r', f[0] + (i % 3) - 1, f[1] + (i % 2), { face: h[2], drowsy: 0.55 }); s.post.x = h[0]; s.post.z = h[1]; go(s, i); }
    EN.alerted = false; EN.inCombat = 0; for (const f of MO.squad.list) { f.target = null; f.scanT = 0.5; }      // (and ours hold their fire again until you are seen)
  }
  /* the checkpoint comes with the blast itself, wherever you stand, so nobody lays the third charge twice. Somewhere bad to come back in
     (near the fire or an enemy, in the lanes, off the ground) it is the foot of the coal stage instead */
  function safe(M, st) {
    const p = MO.player.pos, deck = p.y > CS.top - 0.3 && p.x > CS.x0, ok = deck || p.y < 0.3 && p.z < -29 && MO.phys.walkable(p.x, p.z) && !MO.enemies.list.some((s) => s.alive && Math.hypot(s.x - p.x, s.z - p.z) < 16);
    MO.weapon.refill();      // (dying gives full ammunition, so living through it does too: Hale hands his over)
    M.checkpoint(ok ? { x: p.x, y: deck ? CS.top : 0, z: p.z, yaw: MO.player.yaw } : { x: CS.foot.x, z: CS.foot.z, yaw: 1.4 });
  }
  /* waiting on the coal stage has an end: two men are sent to its foot, then climb it (both called out first). Shoot them and two more
     are sent. Come down while they are on the stair and they turn round. enemy.js's `climb` walks them where the path grid has nothing */
  const nearStage = (p) => p.x > CS.x0 - 9 && p.z < CS.z1 + 3 && p.z > WN;
  const STAIR = [[CS.foot.x, CS.foot.z], [58.4, CS.foot.z], [58.2, -41.4]];
  function comeUp(M, st, dt) {
    const P = MO.player, up = P.pos.y > CS.top - 1, w = st.wait || 0, still = up || nearStage(P.pos), at = (t) => w < t && st.wait >= t, off = (q) => Math.hypot(q.x - CS.foot.x, q.z - CS.foot.z); if (still) st.wait = w + dt;
    if (still && at(30) && !st.seen) M.say(WHO, 'We cannot stay here. Go to the truck, behind the engine shed. Keep low.', 4.5);
    if (still && at(90)) { sent = MO.enemies.list.filter((q) => q.alive && !q.mg && q.perch === undefined && !(q.downT >= 0)).sort((a, c) => off(a) - off(c)).slice(0, 2);
      sent.forEach((q, i) => { q.state = 'alert'; q.path = null; q.cover = null; q.aware = 0; q.dash = true; q.seen.x = CS.foot.x - 1.5 - i; q.seen.z = CS.foot.z + (i ? 1.5 : -1.5); q.searchT = 200; }); if (sent.length) M.say('Pvt. Hale', 'Two of them are coming this way.', 3.5); }
    if (still && at(126) && up && sent.some((q) => q.alive)) { M.say('Pvt. Hale', 'They are coming up the stair!', 3.5); MO.audio.play('whistle', { x: CS.foot.x, y: 1.5, z: CS.foot.z, vol: 0.7 }); }
    if (st.wait >= 130 && up) for (const q of sent) if (q.alive && !q.climb && !(q.downT >= 0) && off(q) < 9) { q.climb = true; q.perch = CS.top; q.nade = 0; q.dash = false; q.path = null; q.cover = null; }
    for (const q of sent) if (q.alive && q.climb && !q.path && (!q.los || !up)) {      // the rest of the stair, up to you or back down
      const k = q.y < 0.1 && q.x < CS.foot.x + 0.6 ? 0 : q.x < 57.8 ? 1 : 2;
      if (up) { if (k < 2 || Math.hypot(q.x - STAIR[2][0], q.z - STAIR[2][1]) > 0.6) { q.path = STAIR.slice(k).map((a) => ({ x: a[0], z: a[1] })); q.pi = 0; } }
      else if (k) { q.path = STAIR.slice(0, k).reverse().map((a) => ({ x: a[0], z: a[1] })); q.pi = 0; } else { q.climb = false; q.perch = undefined; q.searchT = 0; } }
    if (st.wait >= 130 && !sent.some((q) => q.alive)) st.wait = 60;
  }
  /* the burnt-out train: each wagon that went up burns on top and in the fuel that ran out beside it, with its own
     firelight (on: false puts it all back, for a checkpoint from before the blast) */
  function scorch(on, ids) {
    const L = MO.level, W = MO.weather; for (const f of L.fuelFires) { if (W && W.fires.indexOf(f) >= 0) W.unfire(f); else { const i = PR.fires.indexOf(f); if (i >= 0) PR.fires.splice(i, 1); } } L.fuelFires.length = 0;
    for (const q of L.fuelLights) { q.off = true; const i = PR.lights.indexOf(q); if (i >= 0) PR.lights.splice(i, 1); } L.fuelLights.length = 0;
    L.fuel.traverse((o) => { if (o.isMesh && (o.userData.m0 || o.material.isMeshStandardMaterial)) { if (!o.userData.m0) o.userData.m0 = o.material; o.material = on ? MO.mat('charred') : o.userData.m0; } });      // burnt paint is dull
    if (!on) { PR.undarken(L.fuel); L.relight(); return; }
    PR.darken(L.fuel, 0.45);
    for (const i of ids) { const x = tankX(i);
      // (December 2026: the wrecks' fire, weather.js, with its column of black smoke over each wagon; the firelight is the one below)
      for (const f of [{ x: x, y: 3.2, z: FT, s: 2.4 }, { x: x + (i % 2 ? 1.8 : -1.8), y: 0.15, z: FT + 1.7, s: 1.1 }]) {
        if (W && W.fire) L.fuelFires.push(W.fire(f.x, f.y, f.z, f.s * (f.s > 2 ? 0.9 : 1), { light: false, smoke: f.s > 2 ? 1.3 : 0.6 })); else { PR.fires.push(f); L.fuelFires.push(f); } }
      const q = { x: x, y: 2.2, z: FT + 3.2, c: [1, 0.45, 0.12], i: 3.5, d: 22, flicker: true }; PR.lights.push(q); L.fuelLights.push(q); }      // (low in the lane: it lights the ground and the wagons more than the tank tops)
    L.relight();
  }
  /* one tank wagon going up: the blast, then a fireball that climbs and rolls, and burning fuel thrown out */
  function fireball(x, z) {
    const F = MO.fx, r = (v) => (Math.random() - 0.5) * 2 * v;
    F.explosion(x, 2.2, z, 2.4); F.explosion(x + r(2.5), 3.4, z + r(0.6), 1.4);
    for (let i = 0; i < 26; i++) F.add.add({ x: x + r(2.2), y: 2.8 + Math.random() * 1.5, z: z + r(1.2), vx: r(2.5), vy: 5 + Math.random() * 7, vz: r(2.5), life: 1.1 + Math.random() * 1.1,
      size: 2.2 + Math.random() * 2.4, grow: 1.6, r: 6, g: 2.3, b: 0.55, a: 1, drag: 1.4, fade: 1 });
    for (let i = 0; i < 14; i++) F.smoke.add({ x: x + r(2), y: 5 + Math.random() * 3, z: z + r(1), vx: 0.6 + r(1), vy: 3 + Math.random() * 3, vz: r(1), life: 8 + Math.random() * 5,
      size: 2.6 + Math.random() * 1.6, grow: 1.1, r: 0.035, g: 0.032, b: 0.03, a: 0.75, drag: 0.35, spin: r(0.3), fade: 1 });
  }
  function setFloods(on) { const L = MO.level; for (const q of L.floods) q.off = !on; L.floodGlow.visible = on; L.relight(); }

  MO.missions.register({
    id: 'railyard', num: 3, light: 'fire', seed: 7212, title: 'Rail Yard', place: 'Normandy, 7 June 1944', stamp: 'Normandy, France. 7 June 1944, 01:20',
    line: 'A fuel train with steam up, bound for their tanks. Three charges on one fuse: the first one you set starts it burning. Then get to the truck.',
    views: [[-21, 1.7, -4.6, 40, 2.6, -6.8], [61, 1.9, 2.5, 47, 3.0, -8], [-27, 1.75, -35.5, -52, 2.2, -41]],
    press: () => { const st = MO.mission.state_(), P = MO.player.pos; return st.phase === 'out' && !st.go && Math.hypot(TRUCK.x + 3.9 - P.x, TRUCK.z - P.z) < 16; },      // (at the truck they come for you: flank.js. It does not leave with men about, so hanging back would let it go)
    paint: paint, flow: [0, 0], get exitLabel() { return MO.mission.state_().phase === 'out' ? 'Truck' : 'Coal stage'; }, get exitTitle() { const st = MO.mission.state_(); return st.phase === 'out' ? 'Get to the truck behind the engine shed' : st.foot && !st.blown ? 'Climb the stair' : 'Climb the coal stage by the north gate'; }, exitHold: true, par: [540, 720],
    via: [[-35, 26], [27, 24], [-26, -8], [-24, -39], [-44, -45]],
    mapNotes: [[-41, -39, 'Engine shed'], [TRUCK.x, TRUCK.z, 'Truck'], [56, -10, 'Fuel train'], [-46, 20.6, 'Signal box'], [27, 25.5, 'Gate'], [-31, 25.5, 'Breach'], [-18, -43.5, 'Water tower'], [47, -54, 'North gate'], [56, -36.5, 'Coal stage'], [-35, 67, 'Start']],
    build: (b, L, rnd) => {
      // --- the tracks: eight through the yard, and the shed's road into the engine shed to a buffer stop
      for (const z of TR) PR.track(b, -72, z, 72, z);
      PR.track(b, -57, -39, -14, -39); PR.bufferStop(b, -14.6, -39, Math.PI);
      // --- the wagons parked on the other seven: rakes with gaps between them, the lanes and the ways across
      const rakes = [[-60, -2, 'bbb'], [-26, -2, 'bo'], [1, -2, 'b'], [19, -2, 'o'], [36, -2, 'bb'],
        [-61, 4, 'tbb'], [-27, 4, 'eb'], [-2, 4, 'bfb'], [33, 4, 'bb'],
        [-55, 10, 'bo'], [-30, 10, 'bbt'], [5, 10, 'cb'], [30, 10, 'bbo'],
        [-40, 16, 'bb'], [-14, 16, 'rb'], [12, 16, 'bbe'], [46, 16, 'b'],
        [-58, -14, 'bbb'], [-22, -14, 'tbo'], [12, -14, 'bb'], [38, -14, 'fb'],
        [-52, -20, 'bt'], [-20, -20, 'bbc'], [15, -20, 'bob'], [49, -20, 'b'],
        [-58, -26, 'bb'], [-18, -26, 'oob'], [16, -26, 'bbt']];
      for (const r of rakes) PR.rake(b, r[0], r[1], r[2]);
      // --- the fuel train: its engine (static) and the colliders of its tank wagons (the wagons themselves are drawn apart: see after)
      L.steam = PR.loco(b, LOCO, FT, { fire: true });
      for (const x of TANKS) PR.tankerBox(b, x, FT);
      // cover along the charges' lane, each just east of a charge: a stack of sleepers, a barrow of crates, a stack of drums
      PR.sleeperPile(b, chargeX(0) + 2.5, FT + 1.88, 0, 6); PR.sleeperPile(b, chargeX(1) + 2.5, FT + 1.88, 0, 7); PR.jerry(b, chargeX(1) + 4.1, FT + 1.7, 0.4); PR.sleeperPile(b, chargeX(2) + 2.5, FT + 1.88, 0, 6);
      // a railwayman's hand lamp left on the ground by the first of them: that wagon stands furthest from the yard's lamps, and on Low it was black from 2 m away
      { const x = chargeX(0) + 0.95, z = FT + 1.7; b.box('paint_dark', 0.17, 0.2, 0.15, x, 0.13, z, { ch: 0.02, ry: 0.5 }); b.cyl('paint_dark', 0.05, 0.075, 0.09, x, 0.27, z, { seg: 8 }); b.box('steel_dark', 0.16, 0.015, 0.015, x, 0.38, z, { ry: 0.5, ch: 0 }); b.sph('glow_warm', 0.05, x - 0.05, 0.14, z + 0.075, { seg: 8, seg2: 6 });
        PR.lights.push({ x: x - 0.15, y: 0.6, z: z + 0.45, c: [1, 0.6, 0.25], i: 1.6, d: 8 }); }
      for (let i = 0; i < 3; i++) PR.barrel(b, 40.8 + i * 0.66, FT - 2.3, i === 1 ? 'paint_red' : 'paint_dark');
      // --- the walls: south (a bomb gap and the gate), north (the gate to the road) and the ends of the town
      PR.wall(b, -70, WS, -33.5, WS, 2.6, 0.55); PR.wall(b, -28.5, WS, 23.6, WS, 2.6, 0.55); PR.wall(b, 30.4, WS, 70, WS, 2.6, 0.55);
      for (let i = 0; i < 9; i++) b.blob('stone', 0.35 + rnd() * 0.4, -33.6 + rnd() * 5.2, 0.1, WS + (rnd() - 0.5) * 2.2, { i: i, sy: 0.6, col: 0.7 + rnd() * 0.3 });      // the rubble of the gap
      b.box('stone', 0.6, 1.1, 0.55, -33.2, 0.55, WS, { ch: 0.06, rz: 0.2 }); b.box('stone', 0.5, 1.4, 0.55, -28.8, 0.7, WS, { ch: 0.06, rz: -0.15 });
      PR.wall(b, -70, WN, 43.6, WN, 2.6, 0.55); PR.wall(b, 50.4, WN, 70, WN, 2.6, 0.55);
      for (const gx of [23.3, 30.7]) { b.box('stone', 0.8, 3.2, 0.8, gx, 1.6, WS, { ch: 0.05 }); b.col(gx, 1.6, WS, 0.8, 3.2, 0.8); }
      for (const gx of [43.3, 50.7]) { b.box('stone', 0.8, 3.2, 0.8, gx, 1.6, WN, { ch: 0.05 }); b.col(gx, 1.6, WN, 0.8, 3.2, 0.8); }
      b.box('planks_dark', 0.12, 2.2, 3.3, 22.9, 1.1, WS + 1.7, { ch: 0.02, col: 0.7, ry: 0.15 }); b.box('planks_dark', 0.12, 2.2, 3.3, 31.1, 1.1, WS + 1.7, { ch: 0.02, col: 0.7, ry: -0.15 });      // the gate's leaves, open outward
      b.at(33.2, 0, WS + 1.6, 0.1); b.box('planks', 1.2, 2.3, 1.2, 0, 1.15, 0, { ch: 0.02 }); b.box('paint_dark', 1.5, 0.1, 1.5, 0, 2.38, 0, { ch: 0.02 }); b.box('void', 0.8, 1.7, 0.04, -0.2, 1.1, 0.61, { ch: 0 }); b.col(0, 1.2, 0, 1.2, 2.4, 1.2, 'wood'); b.at();
      PR.mgNest(b, MG2.x, MG2.z, MG2.face); PR.mgNest(b, MG1.x, MG1.z, MG1.face);
      PR.lamp(b, 23.6, WS - 0.8, -Math.PI / 2, 3.6); PR.lamp(b, 43.6, WN + 0.8, -Math.PI / 2, 3.6);
      // --- the south lane: the signal box, the brazier, stores
      PR.signalBox(b, -46, 20.6, Math.PI, { lit: true });
      PR.lamp(b, -38.5, 21.8, Math.PI, 5.0); PR.crates(b, -20, 21.5, 0.1, 4); PR.sleeperStack(b, 2, 21, 0.2, 5); PR.barrel(b, 14, 22.5); PR.barrel(b, 14.6, 22.0, 'paint_red'); PR.jerry(b, 15.2, 22.8, 0.6);
      PR.brazier(b, -12, 7);
      PR.lamp(b, 4, 7.2, 0, 5.2); PR.lamp(b, 40, 1.2, 0, 5.2); PR.lamp(b, -36, -10.8, Math.PI, 5.2); PR.lamp(b, 22, -17.2, 0, 5.2); PR.lamp(b, 50.5, -11.5, Math.PI, 5.2);
      // --- the north side: water tower, engine shed, coal, the foreman's hut, two piles of sleepers (a parked truck until 23 December 2026: it was taken for THE truck)
      PR.waterTower(b, -18, -43.5, Math.PI);
      PR.shed(b, SHED[0], SHED[1], SHED[2], SHED[3], 6.6, [['e', -39, 4.6, 5.2], ['n', -44, 2, 2.4], ['s', -48, 2, 2.4]], [[-30, -39], [-41, -39], [-52, -39]]);
      for (let i = 0; i < 3; i++) PR.table(b, -33 - i * 7, -43.6, 0);
      PR.crates(b, -55.5, -35, 0.2, 4); PR.barrel(b, -26.6, -44); PR.barrel(b, -27.3, -43.6, 'paint_red'); PR.sleeperStack(b, -30.5, -35.2, 0, 4);
      PR.loco(b, -42, -39, {});      // a cold engine in for repairs: the shed's two aisles run either side of it
      PR.coalHeap(b, 2, -40, 2.6); PR.coalHeap(b, 9, -41, 2.2); PR.coalHeap(b, 15.5, -40.5, 2.4);
      PR.hut(b, 30, -41, 0, 7, 4.5, [0]); PR.sleeperStack(b, 37, -46.4, 0.12, 6); PR.sleeperStack(b, 40, -46.2, -0.2, 4); PR.sleeperStack(b, 22, -33, 0.3, 6); PR.crates(b, 44, -36, 0.4, 5);
      PR.lamp(b, -21, -33.2, 0, 4.0); PR.lamp(b, 8.5, -35.5, Math.PI, 5.2);
      coalStage(b);
      // --- floodlights round the yard: dark until the alarm
      L.floods = [PR.flood(b, -20, 21.2, Math.PI, 6.5), PR.flood(b, 40, 21.2, Math.PI + 0.3, 6.5), PR.flood(b, -38, -29.2, 0.2, 6.5), PR.flood(b, 24, -29.2, -0.2, 6.5)];
      // --- the way out: the truck behind the engine shed, and the driver's blue lamp
      PR.truck(b, TRUCK.x, TRUCK.z, -Math.PI / 2, 'paint_olive', { open: true });
      b.box('stone', 0.6, 0.5, 0.6, TRUCK.x + 4.4, 0.25, TRUCK.z + 1.6, { ch: 0.06 }); b.sph('glow_blue', 0.05, TRUCK.x + 4.4, 0.6, TRUCK.z + 1.6, { seg: 6, seg2: 4 });
      PR.lights.push({ x: TRUCK.x + 4.4, y: 0.9, z: TRUCK.z + 1.4, c: [0.25, 0.5, 1], i: 2.0, d: 9 });
      // --- the town south of the road: a row of houses with an alley and the gate street, gardens behind with low walls
      for (const h of [[-54, 12, [1]], [-42, 10, []], [-27, 12, [3]], [-14, 12, []], [-1, 12, [0, 6]], [12, 12, []], [42, 10, [2]], [54, 12, []]])
        PR.house(b, h[0], 40, Math.PI, h[1], 7, { mat: h[0] % 3 ? 'stone' : 'plaster', lit: h[2], shutter: h[0] > 0 ? 'paint_blue' : 'paint_red', chimneys: 1 });
      for (const x of [-61, -47.5, -37, -21, -8, 5, 18, 37, 47.5, 60]) PR.wall(b, x, 44, x, 76, 1.3);
      PR.wall(b, -61, 76, 61, 76, 1.3);
      for (const t of [[-52, 56], [-44, 66], [-24, 52], [-15, 64], [-2, 56], [10, 68], [24, 52], [30, 64], [42, 58], [54, 70], [-56, 70], [-28, 72]]) PR.tree(b, t[0], t[1], 0.75 + rnd() * 0.3, false, t[0] % 2 ? 'apple' : 'field');
      for (const p of [[-42, 54], [-17, 58], [8, 52], [33, 56]]) PR.haystack(b, p[0], p[1], 2);
      PR.cart(b, -30, 31.5, 1.4); PR.barrel(b, -38, 33); PR.barrel(b, 19, 33.5); PR.lamp(b, -6, 33.2, Math.PI, 3.6); PR.lamp(b, 36, 33.2, Math.PI, 3.6);
      // --- telegraph poles along the road
      let prev = null;
      for (let x = -62; x <= 62; x += 15.5) { PR.pole(b, x, 33.6, Math.PI / 2); if (prev) for (const s of [-0.75, 0.75]) PR.wire(b, prev, 7.66, 33.6 + s, x, 7.66, 33.6 + s, 0.9); prev = x; }

      L.exit = { x: TRUCK.x + 3.9, z: TRUCK.z };
      const sat = { kind: 'satchel', instant: true, verb: 'Hold to set the charge', doneMsg: 'Charge set', reach: 2.6, z: FT + 1.02, ry: 0 };
      L.targets = ['A', 'B', 'C'].map((id, i) => Object.assign({ id: id, label: id, x: chargeX(i), cp: { x: chargeX(i) - 0.4, z: -1.2, yaw: i === 2 ? 1.57 : 0 } }, sat));
      L.spawn = { x: -35, z: 67, yaw: 0 };
      L.posts = [
        { k: 'r', x: -10, z: 28.6, path: [[-10, 28.6], [-48, 28.6], [-10, 28.6], [16, 28.6]] }, { k: 'r', x: 25.2, z: 26.6, face: 0.2 }, { k: 's', x: 30.4, z: 27.2, face: -0.3 },
        { k: 'r', x: MG2.x, z: MG2.z - 0.1, face: MG2.face, mg: true },
        { k: 'r', x: -36, z: 20.8, path: [[-36, 20.8], [-2, 20.8]] }, { k: 'r', x: -41.2, z: 20.4, face: 3.6 },
        { k: 'r', x: -13.4, z: 7.5, face: 1.2 }, { k: 'r', x: -10.6, z: 6.6, face: -1.9 },
        { k: 'r', x: 20, z: 7, path: [[20, 7], [-30, 7], [20, 7], [50, 7]] }, { k: 's', x: 40, z: 1, path: [[40, 1], [-20, 1]] },
        { k: 'r', x: 36, z: -5, path: [[36, -5], [-14, -5]] }, { k: 'r', x: 53, z: -4.9, face: -2.2 }, { k: 'r', x: 46, z: -11.1, face: 1.2 },
        { k: 'r', x: MG1.x, z: MG1.z, face: MG1.face, mg: true },
        { k: 'r', x: 50, z: -17, path: [[50, -17], [-15, -17]] }, { k: 's', x: -10, z: -11, path: [[-10, -11], [40, -11]] },
        { k: 'r', x: -26, z: -23, face: 0.3 }, { k: 'r', x: -16.5, z: -36.5, face: 2.2 },
        { k: 'r', x: -27.6, z: -36, face: -1.4 }, { k: 's', x: -40, z: -42.6, face: 0.6 }, { k: 'r', x: -52, z: -36, face: 1.6 },
        { k: 'r', x: -36, z: -48.6, path: [[-36, -48.6], [-20, -48.6]] }, { k: 'r', x: 45.5, z: -49.6, face: Math.PI }, { k: 'r', x: 28, z: -36.4, face: -0.5 }
      ];
      L.gates = [{ x: 47, z: -66 }, { x: 58, z: 31 }, { x: 59, z: -30 }];
      // --- December 2026: an air raid hit the town side last night: a lorry still burning on the road outside the wall,
      //     shell holes in the gardens, rubble by the gap (a stream of its own: PR.apart; clear of the way in by the gap)
      PR.apart(7213, () => {
        PR.wreckTruck(b, 8, 31, Math.PI / 2 + 0.05, { fire: true, fs: 1.6 }); PR.rubble(b, -38, 27.5, 0.9, { h: 0.7 });
        for (const [cx, cz, r] of [[-50, 64, 1.4], [-10, 50, 1.3], [24, 58.5, 1.3], [34, 70, 1.4], [-55, 47, 1.2], [50, 49, 1.3]]) PR.crater(b, cx, cz, r);
        PR.litter(b, -2, 29, 6, 14); PR.litter(b, 40, 29, 5, 12); PR.timber(b, 20, 30.5, 0.05, 2);
      });
      // --- second pass (December 2026): more to get behind and less to see down. The gardens: rubble where the raid hit,
      //     a cart overturned; the road: a car burnt out on its edge; the south lane: a stack of sleepers and crates against
      //     the wagons; the north yard: a car burnt out by the coal, sleepers, rubble. Clear of the way in from the start to
      //     the gap (x -35), the posts, the patrols' lanes, the gaps in the rakes, the charges' lane and the guns' arcs
      PR.apart(7214, () => {
        for (const [x, z, r] of [[-27, 61, 1.0], [-13, 48.5, 0.9], [12, 60, 0.9], [-54, 58, 1.0], [42, 66, 0.9], [28, 48, 1.0], [-43, 72, 0.8]]) PR.rubble(b, x, z, r, { h: 0.75 });
        PR.cart(b, -25, 46.5, 0.7); PR.brokenWall(b, 6, 47, 6, 53, 1.4, { t: 0.4 });
        PR.wreckCar(b, -20, 31.8, Math.PI / 2 + 0.08, { mat: 'wreck_olive' });
        PR.sleeperStack(b, -52, 19.4, 0.05, 5); PR.crates(b, -6, 18.7, 0.1, 3); PR.sleeperPile(b, 52, 19.6, 0, 6);
        PR.wreckCar(b, 20, -47.5, 0.3); PR.sleeperStack(b, -4, -33.5, 0.1, 5); PR.rubble(b, 6, -47, 0.9, { h: 0.7 }); PR.timber(b, -8, -46, 0.4, 3);
      });
    },
    after: (L, S) => {
      // the fuel train's tank wagons, drawn apart from the map so the blast can scorch them
      const fb = new MO.Builder(); TANKS.forEach((x, i) => PR.tanker(fb, x, FT, { noCol: true, hut: i === 0, mat: i % 3 === 2 ? 'tank_grey' : 'loco_black' }));
      L.fuel = new THREE.Group(); fb.build(L.fuel, { dynamic: false }); S.add(L.fuel); L.fuelFires = []; L.fuelLights = [];
      L.mg = [MG1, MG2].map((n) => { const g = PR.mgGun(); g.position.set(n.x + Math.sin(n.face) * 0.85, 0.77, n.z + Math.cos(n.face) * 0.85); g.rotation.y = n.face; S.add(g); return { g: g, s: null, x: n.x, z: n.z }; });
      const g = new MO.Builder(); for (const q of L.floods) g.sph('glow_warm', 0.13, q.gx, q.gy, q.gz, { seg: 8, seg2: 6 });
      L.floodGlow = new THREE.Group(); g.build(L.floodGlow, { ao: false, cast: false }); S.add(L.floodGlow);
    },
    objective: (M) => (M.done < 3 ? { title: 'Set the charges on the fuel train', count: 'Charges', done: M.done, total: 3 } : { title: 'Get to the truck behind the engine shed' }),
    intro: (M) => { M.say(WHO, 'Three charges on three tank wagons, all on one fuse. The moment you set the first, it is burning: three minutes for the other two, and for you to get clear.', 7);
      M.say(WHO, 'The truck is waiting behind the engine shed. Hale and Marsh are with you. In through the gap in the wall, if it is still quiet.', 6); },
    skipPost: (p, st) => !!st.blown && !p.mg,      // back after the blast: the yard's first guards are behind you, and the men who run to the fire are the ones that count
    onBegin: (M, st) => {
      const L = MO.level, P = MO.player; shells.length = 0; sent = []; if (godByMe) { P.god = false; godByMe = false; }
      for (const n of L.mg) n.s = MO.enemies.list.find((s) => s.mg && Math.hypot(s.x - n.x, s.z - n.z) < 1.5) || null;
      ['Hale', 'Marsh'].forEach((n, i) => MO.squad.add(n, P.pos.x + 1.6 + i * 1.4, P.pos.z + 1.6));
      st.blown = !!st.blown && M.done >= 3; scorch(st.blown, TANKS.map((_, i) => i)); st.go = 0; st.failT = 0; st.cut = false; st.eyes = false; st.busy = 0; st.calm = 0; st.seen = false; st.wait = 0; st.outT = st.blown ? 0.1 : 0; st.phase = st.blown ? 'out' : 'set'; st.foot = false; L.exit = st.blown ? { x: TRUCK.x + 3.9, z: TRUCK.z } : { x: 56.6, z: -40.4, y: CS.top, foot: CS.foot };      // (the way out is up on the deck; its foot is what the path grid knows)
     
      if (st.clockOn && !st.blown) st.clock = Math.max(st.clock || 0, 90);      // back from a checkpoint with the fuse burning: a fair minimum
      setFloods(!!st.alarm && !st.blown); MO.hud.clock('');
    },
    onBlow: (M, t, st) => {
      if (!st.clockOn && !st.blown) { st.clockOn = true; st.clock = FUSE_T; MO.audio.play('fuse', { x: t.x, y: 1.2, z: t.z, vol: 0.9 });
        M.say(WHO, 'That is the fuse lit. Three minutes. Two more charges.', 4.5); return; }
      if (M.done === 2) { MO.enemies.wave(2, 1, MO.level.gates); M.say(WHO, 'Two set. One more, then run.', 3.5); return; }
      if (M.done >= 3) { M.openExit(); MO.enemies.wave(3, 2, MO.level.gates); MO.hud.wave(MO.T('Reinforcements')); MO.audio.play('objective', { vol: 0.7 });
        M.say(WHO, 'All three are set. Now get clear of it: up on the coal stage by the north gate, all of you. Go!', 5); }
    },
    update: (M, dt, st) => {
      const L = MO.level, P = MO.player, A = MO.audio, EN = MO.enemies;
      for (const n of L.mg) if (n.s && n.s.alive && n.s.mg) n.g.rotation.y = n.s.h;
      // --- in through the wall unseen: a checkpoint
      if (!st.cpIn && !st.alarm && !M.done && P.pos.z < WS - 2.5 && P.pos.z > TR[7] - 2 && !EN.list.some((s) => s.alive && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 10)) {
        st.cpIn = true; M.checkpoint({ x: P.pos.x, z: P.pos.z, yaw: P.yaw }); }
      // --- the alarm: floodlights, the whistle, and the first of the help from outside
      if (!st.alarm && EN.alerted && !st.blown) {      // (not once the train has gone up: that put the lights out, and who sees you after it is another matter, below)
        st.alarm = true; setFloods(true); A.play('alarm', { x: 40, y: 5, z: -30, vol: 0.8 }); A.play('whistle', { x: P.pos.x + 20, y: 3, z: P.pos.z - 10, vol: 0.8, delay: 0.6 });
        MO.hud.msg(MO.T('Floodlights!')); EN.fetch(L.gates, () => EN.wave(2, 1, L.gates)); MO.hud.quiet(); M.say(WHO, 'They know you are in the yard. Keep the wagons between you and them.', 4.5); }
      // --- the fuse
      if (st.clockOn && !st.blown) { st.clock -= dt; const s = Math.max(0, Math.ceil(st.clock)), mm = Math.floor(s / 60), ss = s % 60;
        if (!st.go) MO.hud.clock(MO.T('Fuse: {t}', { t: mm + ':' + (ss < 10 ? '0' : '') + ss }));
        if (st.clock <= 0) { const all = M.done >= 3; blast(M, st, all); if (!all) { st.failT = 1.6; }
          else { MO.hud.quiet(); M.say('Pvt. Hale', 'There she goes!', 3); st.phase = 'boom'; st.outT = 4.5; safe(M, st); } } }
      // --- at the foot of the coal stage and not climbing: said again, and what to do comes up
      if (M.done >= 3 && !st.up && !st.blown && P.alive) { const near = Math.hypot(P.pos.x - CS.foot.x, P.pos.z - CS.foot.z) < 6 || nearStage(P.pos) && P.pos.y > 0.3; if (near !== !!st.foot) { st.foot = near; M.objective(); } const w = st.footT || 0; if (near) st.footT = w + dt;
        if (near && (w < 3 && st.footT >= 3 || w < 15 && st.footT >= 15 || w < 35 && st.footT >= 35)) M.say(WHO, 'Climb the stair! Up on the deck, all of you.', 3.5); }
      // --- all three set and up on the coal stage: a moment to turn round and watch
      if (M.done >= 3 && !st.up && !st.blown && P.alive && P.pos.y > CS.top - 0.3 && P.pos.x > CS.x0 - 1 && P.pos.z < CS.z1 + 1) { st.up = true; MO.hud.quiet(); st.clock = Math.min(st.clock, 5);
        M.say(WHO, 'Heads down and look south. Any second now.', 3.5); }
      // --- the last wagon has gone: the lights are out, and the truck is at the other end of the yard
      if (st.outT > 0) { st.outT -= dt; if (st.outT <= 0) { st.phase = 'out'; st.wait = 0; L.exit = { x: TRUCK.x + 3.9, z: TRUCK.z }; if (st.alarm) MO.hud.msg(MO.T('The floodlights are out')); toTheFire(M, st); M.objective(); MO.hud.quiet();
        M.say(WHO, 'They are looking into the fire: for a few seconds they cannot see you. Down the stair and go! The truck is behind the engine shed.', 6.5); } }
      if (st.phase === 'out' && !st.eyes && EN.glareT && MO.time > EN.glareT) { st.eyes = true; if (!EN.alerted) M.say(WHO, 'They can see in the dark again. Keep low, and wait till a man turns his back.', 4.5); }
      if (st.phase === 'out' && !st.seen && EN.alerted) { st.seen = true; EN.wave(2, 1, [{ x: -58.6, z: -30.6, r: 0.7 }]); EN.wave(1, 0, [{ x: -31, z: 27 }]);      // (round the shed's west end, to the truck; one from the town)
        MO.hud.wave(MO.T('Reinforcements')); M.say(WHO, Math.hypot(P.pos.x - TRUCK.x, P.pos.z - TRUCK.z) < 50 ? 'They have seen you! Get behind something and shoot the men by the truck!' : 'They have seen you! Get behind something!', 4.5); }
      if (st.failT > 0) { st.failT -= dt; if (st.failT <= 0) M.fail('The fuse burned down before all three charges were set.'); }
      // --- somebody who stays up there: a word after 40 s; after 90 two of them are sent to look; 40 s later those two come up
      if (st.phase === 'out' && P.alive) comeUp(M, st, dt);
      // --- the truck: reach it and it goes, the yard burning behind you
      const there = st.phase === 'out' && P.alive && !st.go && Math.hypot(L.exit.x - P.pos.x, L.exit.z - P.pos.z) < 2.8;
      /* not with men shooting at it: whoever is fighting within 14 m of it, or within 30 m and has just had you in sight, holds it up (for 45 s in all at most) */
      const busy = there && st.busy < 45 && EN.list.some((s) => { const d = Math.hypot(s.x - L.exit.x, s.z - L.exit.z); return s.alive && s.state === 'combat' && !s.mg && !(s.downT >= 0) && (d < 14 || d < 30 && MO.time - s.seen.t < 2.5); });
      if (busy) { if (!st.busy) M.say(DRV, 'I cannot drive with them shooting at us! Stop them first!', 3.5);
        /* whoever is close by with the truck between you comes round it (23 December 2026: two of them stood behind it firing at Hale and Marsh till the wait was over, and you got well again beside it) */
        if (Math.floor(st.busy / 2.5) !== Math.floor((st.busy + dt) / 2.5)) for (const s of EN.list) if (s.alive && s.state === 'combat' && !s.mg && !s.los && !(s.downT >= 0) && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 16) { s.cover = null; s.dash = false; s.seen.x = P.pos.x; s.seen.z = P.pos.z; s.seen.t = MO.time; s.onto = MO.time + 2.7; s.goTo(P.pos.x, P.pos.z); }
        if (st.busy < 9 && st.busy + dt >= 9) EN.wave(2, 1, [{ x: -58.6, z: -30.6, r: 0.7 }]);      // (standing there and leaving the shooting to the others does not get you away: two more)
        st.busy += dt; st.calm = 3; } else if (there && st.calm > 0) st.calm -= dt;      // (and once there has been shooting, three quiet seconds before it goes)
      if (there && !busy && !(st.calm > 0)) {
        st.go = 6.2; if (!P.god) { P.god = true; godByMe = true; } MO.hud.clock(''); M.say(DRV, 'In! Get in, go!', 2.5); }
      /* the way out (December 2026): the last thing you see is the yard from above its north side, burning, drawing away */
      if (st.go > 0 || st.cut) { const u = 6.2 - Math.max(0, st.go), f = document.getElementById('fade'), k = MO.sat((u - 1.7) / 4.5), c = MO.R.camera; f.classList.toggle('on', u > 0.9 && u < 1.8);
        if (u > 1.7) { if (!st.cut) { st.cut = true; MO.hud.show(false); MO.hud.quiet(); } MO.R.hideWeapon = true; c.position.set(-10 - 8 * k, 7.5 + 4.5 * k, -33 - 13 * k); c.lookAt(13, 4 + k, FT); if (c.fov !== 56) { c.fov = 56; c.updateProjectionMatrix(); } if (MO.fx.shake > 0.25) MO.fx.shake = 0.25; } }
      if (st.go > 0) { st.go -= dt; if (st.go <= 0) { if (godByMe) { P.god = false; godByMe = false; } M.complete(); } }
      // --- the blast's bombs, one after another along the train
      for (let i = shells.length - 1; i >= 0; i--) { const q = shells[i]; q.t -= dt; if (q.t > 0) continue; shells.splice(i, 1);
        fireball(q.x, q.z); A.play('explosion', { x: q.x, y: 2, z: q.z, vol: 1 });
        const d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z); if (d < 15) P.damage(230 * (1 - d / 15), q.x, q.z, 'blast');
        for (const s of EN.list) { const ds = Math.hypot(s.x - q.x, s.z - q.z); if (s.alive && ds < 11) s.hit(300, false, s.x - q.x, s.z - q.z, false, { x: q.x, y: 1, z: q.z, f: 6 + 5 * (1 - ds / 11), kind: 'blast' }); } }
    },
    ambient: (M, dt, st) => {      // the engine idles with steam up: smoke from the chimney, wisps at the cylinders, now and then a hiss
      const L = MO.level, s = L.steam, P = MO.player; if (!s) return;
      st.puffT = (st.puffT || 0) - dt; st.hissT = (st.hissT || 0) - dt;
      if (st.puffT <= 0 && Math.hypot(s.chimney.x - P.pos.x, s.chimney.z - P.pos.z) < 90) { st.puffT = 0.22;
        MO.fx.smoke.add({ x: s.chimney.x + (Math.random() - 0.5) * 0.3, y: s.chimney.y, z: s.chimney.z + (Math.random() - 0.5) * 0.3, vx: 0.5 + Math.random() * 0.3, vy: 1.3 + Math.random() * 0.6, vz: 0.2 + (Math.random() - 0.5) * 0.4,
          life: 5 + Math.random() * 3, size: 0.6, grow: 0.9, r: 0.09, g: 0.09, b: 0.095, a: 0.5, drag: 0.25, spin: (Math.random() - 0.5) * 0.4, fade: 1 });
        if (Math.random() < 0.3) { const c = s.cyl[Math.random() < 0.5 ? 0 : 1];
          MO.fx.smoke.add({ x: c.x, y: c.y, z: c.z, vx: (Math.random() - 0.5) * 0.6, vy: 0.4 + Math.random() * 0.4, vz: (c.z - FT) * 0.8, life: 2 + Math.random() * 1.5, size: 0.35, grow: 0.8, r: 0.16, g: 0.17, b: 0.18, a: 0.32, drag: 0.8, spin: (Math.random() - 0.5) * 0.6, fade: 1 }); } }
      if (st.hissT <= 0) { st.hissT = 5 + Math.random() * 5; if (!st.blown) MO.audio.play('fuse', { x: s.cyl[0].x, y: 1, z: s.cyl[0].z, vol: 0.45, pitch: 0.55 }); }
      const g = L.mg[0].s; if (g && g.alive && g.mg && !st.mgSaid && !st.blown && g.state === 'combat') { st.mgSaid = true; M.say(WHO, 'Machine gun at the engine end, right down that lane! Use the sleeper piles and the gaps.', 4.5); }
    },
    get cpHint() { return MO.mission.state_().blown ? 'Keep low along the north wall: they look the wrong way half the time.' : ''; },      // (from the second fall after the blast on: shooting your way out is the hard way, and nobody who doesn't know that should be stuck here)
    get cpLine() { const M = MO.mission; return M.done >= 3 && M.state_().blown ? 'You come back in just after the blast.' : M.done ? 'You go back in from your last charge.' : 'You go back in from inside the wall.'; }, startLine: 'You go back in from the gardens.',
    doneLine: 'The fuel train burned until morning. Whatever tanks were waiting for it are going nowhere.'
  });
})();
