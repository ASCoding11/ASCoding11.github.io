/* player.js checks. Exit code 1 on any failure.
   node tests/player-check.js [query]       query defaults to only=player,actors; try only=player,stream,vehicle
   BASE defaults to http://localhost:8815 (serve the repo root: python3 -m http.server 8815).
   With ?only=player a fake SW.vehicles is installed; when the real vehicle.js is loaded its spawn() is used and its
   enter() is wrapped to count calls. Drawing is switched off during long runs (the software renderer is slow). */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 800, height: 500 } });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error' && !/fonts|ERR_|404/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(() => { try { localStorage.setItem('slickwater:preview', '1'); } catch (e) {} });
  const q = process.argv[2] || 'only=player,actors';
  await p.goto((process.env.BASE || 'http://localhost:8815') + '/e63334287a3deaa3/slickwater/?test&manual&' + q);
  await p.waitForFunction('window.__ready', null, { timeout: 30000 });
  await p.evaluate(require('./feet.js'));
  const res = await p.evaluate(() => {
    const SW = __sw.SW, P = SW.player, T = SW.TUNING.player, out = [], C = SW.city;
    const ok = (name, cond, info) => out.push({ name: name, pass: !!cond, info: info });
    const realDraw = SW.R.draw; SW.R.draw = () => {};
    const press = __sw.press, step = __sw.step;
    const release = () => { ['moveX', 'moveZ', 'sprint', 'use'].forEach((a) => press(a, 0)); };
    const spd = () => Math.hypot(P.vel.x, P.vel.z);
    const boxesNear = (x, z, r) => { const l = []; for (let j = Math.floor((z - r) / C.CH); j <= Math.floor((z + r) / C.CH); j++) for (let i = Math.floor((x - r) / C.CH); i <= Math.floor((x + r) / C.CH); i++) { const ch = C.chunk(i, j); if (ch) ch.boxes.forEach((bx) => l.push(bx)); } return l; };
    const inBox = (x, z, bx, m) => x > bx.x0 - m && x < bx.x1 + m && z > bx.z0 - m && z < bx.z1 + m;
    const boxDist = (x, z, bx) => Math.hypot(x - SW.clamp(x, bx.x0, bx.x1), z - SW.clamp(z, bx.z0, bx.z1)) * (inBox(x, z, bx, 0) ? -1 : 1);
    // a fake HUD to count prompt calls
    let prompts = []; if (!SW.hud) SW.hud = { prompt: (t) => prompts.push(t), toast() {}, banner() {} };
    const crimes = []; SW.on('crime', (c) => crimes.push(c));
    let steps = 0; SW.on('step', () => steps++);

    __sw.start(); step(5);
    const s0 = SW.city.start;
    ok('starts at SW.city.start on foot', Math.abs(P.pos.x - s0.x) < 0.5 && Math.abs(P.pos.z - s0.z) < 0.5 && P.mode === 'foot' && P.health === T.health, [P.pos.x, P.pos.z]);

    // ---- speeds (in the open: the middle of a crossroads)
    const open = C.nodes[3 + 3 * (C.N + 1)];
    __sw.tp(open.x, open.z, 0); P.camYaw = 0; P.vel.set(0, 0, 0);
    press('moveZ', 1); step(90);
    ok('walk speed reaches TUNING.player.walk', Math.abs(spd() - T.walk) < 0.05, spd());
    ok('walking moves the way the camera faces', P.vel.z > 2 && Math.abs(P.vel.x) < 0.1, [P.vel.x, P.vel.z]);
    press('sprint', 1); step(60);
    ok('run speed reaches TUNING.player.run', Math.abs(spd() - T.run) < 0.05, spd());
    ok('footstep events fire (one a stride)', steps >= 7 && steps <= 11, steps);
    release(); step(20);
    ok('quick stop (under 1/3 s)', spd() < 0.01, spd());
    ok('body turned to the direction of travel', Math.abs(SW.angDiff(P.yaw, 0)) < 0.05, P.yaw);
    // camera-relative strafe: camYaw = pi/2 faces +X, whose right-hand side is +Z (DESIGN: right = (-cos yaw, sin yaw))
    __sw.tp(open.x, open.z); P.camYaw = Math.PI / 2; press('moveX', 1); step(60);
    ok('moveX goes to the camera\'s right', P.vel.z > 2 && Math.abs(P.vel.x) < 0.1, [P.vel.x, P.vel.z]);
    release(); step(20);

    // ---- feet: a foot that is down stays where it is (tests/feet.js; the target is under 5 cm a step at a steady pace)
    const FEET = 0.05, KNEE = 0.2, fig = SW.R.scene.getObjectByName('player');
    const feet = (rig, root, go) => { const w = __feet(rig, root); go((n, count) => { for (let i = 0; i < n; i++) { step(1); w.see(count !== false); } }); return w; };
    const gait = (name, mz, run, most, go) => {
      __sw.tp(open.x, open.z - (run ? 45 : 18), 0); P.camYaw = 0; P.vel.set(0, 0, 0); release(); step(40); press('moveZ', mz); press('sprint', run);
      const w = feet(P.rig, fig, go || ((f) => { f(40, false); f(300); })), s = w.sum(); release(); step(10);
      ok(name + ': feet stay put (cm a step)', s.steps >= 10 && s.worst < most * 100, s);
      ok(name + ': no locked or popping knee, no sole in the ground', s.kneeMin > KNEE && s.kneeRate < 0.6 && s.low > -1, [s.kneeMin, s.kneeRate, s.low]);
    };
    gait('walk', 1, 0, FEET); gait('jog', 0.65, 1, FEET); gait('run', 1, 1, FEET);
    gait('walking in a circle', 1, 0, FEET, (f) => { f(40, false); for (let i = 0; i < 300; i++) { P.camYaw += 0.02; f(1); } });
    gait('running in a circle, over kerbs', 1, 1, FEET, (f) => { f(40, false); for (let i = 0; i < 300; i++) { P.camYaw += 0.02; f(1); } });
    gait('starting and stopping', 1, 1, FEET, (f) => { for (let i = 0; i < 10; i++) { press('moveZ', i % 2 ? 0 : 1); f(30 + i * 3); } });
    P.hold(new THREE.Mesh()); gait('carrying', 1, 0, FEET); P.hold(null);
    if (SW.actors) for (const look of ['guard', 'patrol']) {
      const a = SW.actors.guard({ look: look, path: [[open.x, open.z - 20, 0], [open.x, open.z, 1], [open.x + 12, open.z, 0]] }); __sw.tp(open.x + 20, open.z + 20, 0); step(60);
      const s = feet(a.fig, a.fig.g, (f) => f(500)).sum(); ok(look + ' on patrol: feet stay put (cm a step)', s.steps >= 10 && s.worst < FEET * 100 && s.kneeMin > KNEE, s); SW.actors.remove(a);
    }

    // ---- walking into a building for 5 s
    let bld = null; for (let k = 0; k < C.chunks.length && !bld; k++) { const ch = C.chunks[k]; if (ch.i >= 2 && ch.j >= 2) bld = ch.boxes.find((bx) => bx.kind !== 'container' && bx.x1 - bx.x0 > 8); }
    let worst = 99;
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach((d) => {
      const cx = (bld.x0 + bld.x1) / 2, cz = (bld.z0 + bld.z1) / 2;
      const sx = d[0] < 0 ? bld.x0 - 2 : d[0] > 0 ? bld.x1 + 2 : cx, sz = d[1] < 0 ? bld.z0 - 2 : d[1] > 0 ? bld.z1 + 2 : cz;
      __sw.tp(sx, sz); P.vel.set(0, 0, 0); P.camYaw = SW.yawTo(-d[0], -d[1]); press('moveZ', 1); press('sprint', 1); step(300);
      boxesNear(P.pos.x, P.pos.z, 20).forEach((bx) => { worst = Math.min(worst, boxDist(P.pos.x, P.pos.z, bx)); });
      release(); step(5);
    });
    ok('walking into a building for 5 s leaves the player outside every box (dist >= radius)', worst >= T.radius - 0.01, worst);

    // ---- world edge
    const W = C.W; let edgeOk = true; const edgeInfo = [];
    [[0.6, W / 2, -Math.PI / 2], [W - 0.6, W / 2, Math.PI / 2], [8, 0.6, Math.PI], [8, W - 0.6, 0], [0.6, 0.6, -2.4]].forEach((e) => {
      __sw.tp(e[0], e[1]); P.camYaw = e[2]; press('moveZ', 1); press('sprint', 1); step(180);
      const inside = P.pos.x >= T.radius - 0.01 && P.pos.z >= T.radius - 0.01 && P.pos.x <= W - T.radius + 0.01 && P.pos.z <= W - T.radius + 0.01;
      if (!inside) edgeOk = false; edgeInfo.push([+P.pos.x.toFixed(2), +P.pos.z.toFixed(2)]); release(); step(5);
    });
    ok('walking at the world edge stays inside', edgeOk, edgeInfo);

    // ---- camera hugging a wall while turning the view
    let camWorst = 99, camLow = 99;
    [[bld.x0 - T.radius - 0.02, (bld.z0 + bld.z1) / 2], [(bld.x0 + bld.x1) / 2, bld.z1 + T.radius + 0.02], [bld.x1 + T.radius + 0.01, bld.z0 + 0.5], [bld.x0 - 0.3, bld.z0 - 0.3]].forEach((pt) => {
      __sw.tp(pt[0], pt[1]); P.vel.set(0, 0, 0); step(10);
      for (let k = 0; k < 48; k++) {
        SW.input.addLook(Math.PI * 2 / 48 / (SW.TUNING.cam.sens * (SW.settings.sens || 1)), k % 12 < 6 ? 20 : -20); step(2);
        const c = SW.R.camera.position;
        boxesNear(c.x, c.z, 20).forEach((bx) => { camWorst = Math.min(camWorst, boxDist(c.x, c.z, bx)); });
        camLow = Math.min(camLow, c.y);
      }
    });
    ok('camera stays outside building boxes when hugging a wall and turning', camWorst > 0.1, camWorst);
    ok('camera stays above the ground', camLow >= 0.3, camLow);
    ok('camPitch stays in range', P.camPitch >= -0.351 && P.camPitch <= 1.101, P.camPitch);

    // ---- getting in: fake or real vehicles
    const real = !!(SW.vehicles && SW.vehicles.spawn);
    let enters = 0; const cars = [];
    if (!real) {
      SW.vehicles = { list: [], enter: (v) => { enters++; P.mode = 'car'; P.vehicle = v; v.driver = 'player'; SW.emit('player:enter', v); },
        exit: () => { const v = P.vehicle; P.mode = 'foot'; P.vehicle = null; if (v) { v.driver = null; P.pos.set(v.pos.x + 2.2, 0, v.pos.z); } SW.emit('player:exit', v); },
        nearest: (x, z, r) => { let best = null, bd = r * r; SW.vehicles.list.forEach((v) => { const d = SW.dist2(x, z, v.pos.x, v.pos.z); if (d < bd) { bd = d; best = v; } }); return best; } };
    } else { const e0 = SW.vehicles.enter; SW.vehicles.enter = function (v) { enters++; return e0.apply(this, arguments); }; }
    const V = SW.vehicles;
    const mkCar = (x, z, driver) => { if (real) { const v = V.spawn('sedan', x, z, 0, { driver: driver, sim: driver ? 'rail' : 'parked' }); cars.push(v); return v; }
      const v = { pos: new THREE.Vector3(x, 0, z), yaw: 0, vel: new THREE.Vector3(), speed: 0, length: 4.2, width: 1.8, radius: 2.3, driver: driver }; V.list.push(v); cars.push(v); return v; };
    const clearCars = () => { cars.forEach((v) => { if (real) V.remove(v); else V.list.splice(V.list.indexOf(v), 1); }); cars.length = 0; };
    const ex = open.x + 30, ez = open.z;   // along the east-west road
    __sw.tp(ex, ez + 2.4); P.vel.set(0, 0, 0); step(2);
    const car1 = mkCar(ex, ez, null); prompts = []; step(3);
    const pr = prompts.slice(); ok('prompt shown near a car (once)', pr.length === 1 && /drive|DRIVE/.test(pr[0] || ''), pr);
    press('use', 1); step(1); step(10); press('use', 0); step(5);
    ok('use near an empty car calls enter exactly once', enters === 1 && P.mode === 'car', [enters, P.mode]);
    ok('no carjack crime for an empty car', crimes.length === 0, crimes.slice());
    ok('figure hidden in a car', !SW.R.scene.getObjectByName('player').visible);
    if (P.mode === 'car') V.exit(); step(1);
    press('use', 1); step(1); press('use', 0); step(1);
    ok('use is ignored for 0.4 s after getting out', enters === 1 && P.mode === 'foot', [enters, P.mode]);
    clearCars(); step(30);
    // a car with a traffic driver: carjack
    __sw.tp(ex, ez + 2.4); P.vel.set(0, 0, 0);
    const car2 = mkCar(ex, ez, 'ai'); step(3);
    press('use', 1); step(1); press('use', 0); step(5);
    ok('taking an ai car enters once and emits crime carjack', enters === 2 && crimes.length === 1 && crimes[0].type === 'carjack' && crimes[0].severity === 1, [enters, crimes]);
    if (P.mode === 'car') V.exit(); step(30); clearCars(); step(2);
    // a patrol car with a driver: not taken
    __sw.tp(ex, ez + 2.4); P.vel.set(0, 0, 0); const car3 = mkCar(ex, ez, 'patrol'); step(3);
    press('use', 1); step(1); press('use', 0); step(5);
    ok('a driven patrol car is not taken', enters === 2 && P.mode === 'foot', [enters, P.mode]);
    // walking into a parked car does not go through it
    clearCars(); const car4 = mkCar(ex, ez, null); __sw.tp(ex, ez + 5); P.camYaw = Math.PI; press('moveZ', 1); step(180); release();
    const lz = Math.abs(P.pos.z - ez); ok('cannot walk through a car', lz >= car4.width / 2 + T.radius - 0.02, lz);
    clearCars(); step(5);
    // the camera never ends up inside a car body below its roof
    let van; if (real) { van = V.spawn('van', ex, ez, Math.PI / 2, { driver: null, sim: 'parked' }); cars.push(van); }
    else { van = mkCar(ex, ez, null); van.length = 5; van.width = 2; van.spec = { height: 2.3 }; van.yaw = Math.PI / 2; }
    const vh = (van.spec && van.spec.height) || 1.6; let inCar = 0;
    __sw.tp(ex, ez + van.width / 2 + T.radius + 0.05); P.vel.set(0, 0, 0); P.camPitch = -0.2; step(5);
    for (let k = 0; k < 48; k++) {
      SW.input.addLook(Math.PI * 2 / 48 / (SW.TUNING.cam.sens * (SW.settings.sens || 1)), 0); step(2);
      const c = SW.R.camera.position, s = Math.sin(van.yaw), co = Math.cos(van.yaw), dx = c.x - van.pos.x, dz = c.z - van.pos.z;
      if (Math.abs(dx * s + dz * co) < van.length / 2 && Math.abs(-dx * co + dz * s) < van.width / 2 && c.y < vh) inCar++;
    }
    ok('camera stays out of a car body when turning beside it', inCar === 0, inCar);
    clearCars(); step(5);

    // ---- a moving car hits the player
    __sw.tp(ex, ez); P.vel.set(0, 0, 0); step(2);
    const h0 = P.health;
    if (!real) { const v = mkCar(ex - 2.4, ez, 'ai'); v.yaw = Math.PI / 2; v.speed = 10; v.vel.set(10, 0, 0); step(1); V.list.length = 0; cars.length = 0; }
    else { const v = mkCar(ex - 2.4, ez, 'ai'); v.yaw = Math.PI / 2; v.speed = 10; if (v.vel) v.vel.set(10, 0, 0); step(1); clearCars(); }
    const hit = P.health < h0, tumbling = P.tumbling, hHit = P.health;
    ok('a car at 10 m/s knocks the player down and hurts', hit && tumbling, [h0, P.health, tumbling]);
    press('moveZ', 1); step(30); const movedWhileDown = Math.hypot(P.vel.x, P.vel.z); release();
    step(150);
    ok('gets up after the tumble', !P.tumbling, P.tumbling);
    step(60 * 6);
    ok('health regenerates after 6 s', P.health > hHit + 1, [hHit, P.health]);
    step(60 * 20);
    ok('health recovers to full', P.health === T.health, P.health);
    P.hurt(10, ex, ez); ok('hurt() lowers health', P.health === T.health - 10, P.health);

    // ---- knocked out
    P.hurt(1000); step(3);
    ok('health 0 leads to state down', SW.state === 'down' && P.health === 0, SW.state);
    SW.game.respawn(); step(3);
    ok('respawn restores health and puts the player on foot at the start', SW.state === 'play' && P.health === T.health && P.mode === 'foot' && Math.hypot(P.pos.x - s0.x, P.pos.z - s0.z) < 1 && !P.tumbling, [SW.state, P.health, P.mode, P.pos.x, P.pos.z]);

    // ---- 60 s of random input, with a few cars about
    const r = SW.rng(42); const rc = []; for (let k = 0; k < 4; k++) rc.push(mkCar(s0.x + 6 + k * 7, s0.z - 4, k % 2 ? 'ai' : null));
    let bad = null;
    for (let k = 0; k < 240; k++) {
      press('moveX', Math.round(r() * 2 - 1)); press('moveZ', Math.round(r() * 2 - 1)); press('sprint', r() < 0.5 ? 1 : 0); press('use', r() < 0.1 ? 1 : 0);
      SW.input.addLook((r() - 0.5) * 300, (r() - 0.5) * 200);
      if (r() < 0.05) P.hurt(5, P.pos.x + 1, P.pos.z);
      step(15);
      if (P.mode === 'car' && r() < 0.5) { V.exit(); }
      const c = SW.R.camera.position, vals = [P.pos.x, P.pos.z, P.vel.x, P.vel.z, P.yaw, P.camYaw, P.camPitch, P.health, c.x, c.y, c.z];
      if (vals.some((x) => !Number.isFinite(x))) { bad = vals; break; }
      if (SW.state !== 'play') SW.game.respawn();
    }
    release(); if (P.mode === 'car') V.exit(); clearCars();
    ok('no NaN after 60 s of random input', !bad, bad);
    ok('no system errors', SW.errors.length === 0, SW.errors);
    SW.R.draw = realDraw; step(1);
    return { out: out, real: real };
  });
  let fail = 0;
  res.out.forEach((r) => { if (!r.pass) fail++; console.log((r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.info !== undefined ? '  ' + JSON.stringify(r.info) : '')); });
  console.log('vehicles: ' + (res.real ? 'real vehicle.js' : 'fake'));
  if (errs.length) { console.log('page errors:', errs); fail++; }
  console.log(fail ? fail + ' FAILED' : 'ALL PASS');
  await b.close(); process.exit(fail ? 1 : 0);
})();
