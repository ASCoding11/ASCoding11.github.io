/* Slickwater tests: shared harness for the heat checks. Launches headless Chromium on ?test&manual&only=<systems> and,
   when the real vehicle.js / player.js / peds.js are not loaded, installs small FAKES of them (test-only: simple
   kinematic cars driven from ctrl, a plain SW.player, an empty SW.peds). Also installs window.__ht: a scripted
   driver ("bot") and helpers. Nothing here is loaded by the game. */
const { chromium } = require('/opt/node-tools/node_modules/playwright');

function initScript() {
  try { localStorage.setItem('slickwater:preview', '1'); } catch (e) {}
  document.addEventListener('DOMContentLoaded', () => {
    const SW = window.SW; if (!SW) return;
    const C = SW.city, ht = window.__ht = { fakeVehicles: false, fakePlayer: false, fakePeds: false, spawns: [], events: [] };
    const NOFAKEPEDS = new URLSearchParams(location.search).has('nopeds');
    // ---------------------------------------------------------------- fake vehicles
    if (!SW.vehicles) {
      ht.fakeVehicles = true;
      /* the same numbers as the real handling table at the time of writing, so the fake drives about the same */
      const TYPES = { cruiser: { topSpeed: 36, accel: 8.2, brake: 15, grip: 11, steer: 0.6, steerV: 7.6, wheelbase: 2.8 }, coupe: { topSpeed: 38, accel: 9, brake: 15, grip: 10.5, steer: 0.6, steerV: 7.6, wheelbase: 2.6 }, sedan: { topSpeed: 32, accel: 6.2, brake: 13, grip: 9, steer: 0.58, steerV: 7, wheelbase: 2.7 } };
      const V = SW.vehicles = { TYPES: TYPES, list: [], fake: true };
      let id = 1; const geo = new THREE.BoxGeometry(1.9, 1.3, 4.4);
      V.spawn = (type, x, z, yaw, o) => {
        o = o || {};
        const v = { id: id++, type: type, spec: TYPES[type] || TYPES.sedan, pos: new THREE.Vector3(x, 0, z), yaw: yaw, vel: new THREE.Vector3(), speed: 0,
          ctrl: { throttle: 0, steer: 0, brake: 0, handbrake: false }, driver: o.driver || null, sim: o.sim || 'parked', radius: 2.4, length: 4.4, width: 1.9, health: 100, siren: false, parked: o.sim === 'parked', owner: o.owner || null, spin: 0 };
        v.mesh = new THREE.Mesh(geo, SW.R.mat(type === 'cruiser' ? 'patrolBand' : type === 'coupe' ? 'carA' : 'carE')); v.mesh.position.set(x, 0.75, z); v.mesh.rotation.y = yaw; SW.R.scene.add(v.mesh);
        V.list.push(v); return v;
      };
      V.remove = (v) => { const i = V.list.indexOf(v); if (i >= 0) V.list.splice(i, 1); if (v.mesh) SW.R.scene.remove(v.mesh); };
      V.enter = (v) => { const P = SW.player; P.mode = 'car'; P.vehicle = v; v.driver = 'player'; SW.emit('player:enter', v); };
      V.exit = () => { const P = SW.player, v = P.vehicle; if (!v) return; P.mode = 'foot'; P.vehicle = null; v.driver = null; P.pos.x = v.pos.x - Math.cos(v.yaw) * -2; P.pos.z = v.pos.z + Math.sin(v.yaw) * -2; SW.emit('player:exit', v); };
      V.nearest = () => null;
      const p = { x: 0, z: 0 };
      const stepCar = (v, dt) => {
        const c = v.ctrl, sp = v.spec; let s = v.speed;
        if (v.sim === 'full') {
          if (c.throttle > 0) s += (s < -0.5 ? sp.brake : sp.accel * Math.max(0, 1 - 0.55 * s / sp.topSpeed)) * c.throttle * dt;
          else if (c.throttle < 0) { if (s > 0.5) s = Math.max(0, s + sp.brake * c.throttle * dt); else s = Math.max(-9, s + sp.accel * 0.7 * c.throttle * dt); }
          s -= sp.accel * 0.45 / (sp.topSpeed * sp.topSpeed) * s * Math.abs(s) * dt;
          if (c.brake > 0 || c.handbrake) { const b = (sp.brake * c.brake + (c.handbrake ? 5 : 0)) * dt; s = s > 0 ? Math.max(0, s - b) : Math.min(0, s + b); }
          v.steerSm = v.steerSm || 0; v.steerSm += SW.clamp(c.steer - v.steerSm, -4.2 * dt, 7.5 * dt);
          const ang = SW.clamp(v.steerSm, -1, 1) * sp.steer / (1 + (s / sp.steerV) * (s / sp.steerV));
          let yr = s * Math.tan(ang) / sp.wheelbase; const lim = sp.grip / Math.max(2, Math.abs(s)); yr = SW.clamp(yr, -lim, lim);
          v.yaw -= (yr + v.spin) * dt; v.spin *= Math.exp(-3 * dt);
          v.speed = s;
          v.pos.x += Math.sin(v.yaw) * s * dt; v.pos.z += Math.cos(v.yaw) * s * dt;
          for (let k = -1; k <= 1; k += 2) {                               // two circles along the car against the city
            const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); p.x = v.pos.x + fx * 1.2 * k; p.z = v.pos.z + fz * 1.2 * k;
            const h = C.resolveCircle(p, 1.0);
            if (h) { const into = -(fx * h.nx + fz * h.nz) * Math.sign(v.speed || 1); v.pos.x = p.x - fx * 1.2 * k; v.pos.z = p.z - fz * 1.2 * k; if (into > 0) { if (Math.abs(v.speed) > 6) SW.emit('veh:crash', v, null, Math.abs(v.speed) * into); v.speed *= Math.max(0, 1 - into * 1.5); } }
          }
        }
        v.vel.x = Math.sin(v.yaw) * v.speed; v.vel.z = Math.cos(v.yaw) * v.speed;
        if (v.mesh) { v.mesh.position.set(v.pos.x, 0.75, v.pos.z); v.mesh.rotation.y = v.yaw; }
      };
      const collide = () => {
        const L = V.list;
        for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
          const a = L[i], b = L[j]; if (SW.dist2(a.pos.x, a.pos.z, b.pos.x, b.pos.z) > 36) continue;
          for (let ka = -1; ka <= 1; ka += 2) for (let kb = -1; kb <= 1; kb += 2) {
            const ax = a.pos.x + Math.sin(a.yaw) * 1.2 * ka, az = a.pos.z + Math.cos(a.yaw) * 1.2 * ka, bx = b.pos.x + Math.sin(b.yaw) * 1.2 * kb, bz = b.pos.z + Math.cos(b.yaw) * 1.2 * kb;
            let dx = bx - ax, dz = bz - az; const d = Math.sqrt(dx * dx + dz * dz); if (d >= 2.0 || d < 1e-4) continue;
            dx /= d; dz /= d; const pen = 2.0 - d, ma = a.sim === 'full' ? 0.5 : 0, mb = b.sim === 'full' ? 0.5 : 0, tot = (ma + mb) || 1;
            a.pos.x -= dx * pen * ma / tot; a.pos.z -= dz * pen * ma / tot; b.pos.x += dx * pen * mb / tot; b.pos.z += dz * pen * mb / tot;
            const vn = (a.vel.x - b.vel.x) * dx + (a.vel.z - b.vel.z) * dz;
            if (vn > 0) {                                                 // closing: share the closing speed, lose some, and kick the yaw of whoever is hit off-centre
              const fa = Math.sin(a.yaw) * dx + Math.cos(a.yaw) * dz, fb = Math.sin(b.yaw) * dx + Math.cos(b.yaw) * dz;
              if (ma) a.speed -= vn * 0.55 * fa; if (mb) b.speed += vn * 0.55 * fb;
              const ra = Math.sin(a.yaw) * dz - Math.cos(a.yaw) * dx, rb = Math.sin(b.yaw) * dz - Math.cos(b.yaw) * dx;
              if (ma) a.spin += SW.clamp(vn * 0.06 * ka * ra, -1.5, 1.5); if (mb) b.spin -= SW.clamp(vn * 0.06 * kb * rb, -1.5, 1.5);
              a.vel.x = Math.sin(a.yaw) * a.speed; a.vel.z = Math.cos(a.yaw) * a.speed; b.vel.x = Math.sin(b.yaw) * b.speed; b.vel.z = Math.cos(b.yaw) * b.speed;
              if (vn > 2) { SW.emit('veh:crash', a, b, vn); ht.crashes = (ht.crashes || 0) + 1; }
            }
          }
        }
      };
      SW.system({ name: 'fakeVehicles', order: 20, reset: () => { while (V.list.length) V.remove(V.list[0]); }, step: (dt) => { for (let i = 0; i < V.list.length; i++) stepCar(V.list[i], dt); collide(); } });
    }
    // ---------------------------------------------------------------- fake player
    if (!SW.player) {
      ht.fakePlayer = true;
      const P = SW.player = { pos: new THREE.Vector3(C.start.x, 0, C.start.z), yaw: 0, vel: new THREE.Vector3(), mode: 'foot', vehicle: null, health: 100, cash: 100, camYaw: 0, camPitch: 0, fake: true };
      SW.system({ name: 'fakePlayer', order: 25, reset: () => { P.mode = 'foot'; P.vehicle = null; P.vel.set(0, 0, 0); P.pos.set(C.start.x, 0, C.start.z); },
        step: () => { if (P.mode === 'car' && P.vehicle) { P.pos.x = P.vehicle.pos.x; P.pos.z = P.vehicle.pos.z; P.yaw = P.vehicle.yaw; P.vel.copy(P.vehicle.vel); } } });
    }
    if (!SW.peds && !NOFAKEPEDS) { ht.fakePeds = true; SW.peds = { list: [], nearby: (x, z, r, out) => out, witnesses: (x, z, r, out) => out, fake: true }; }

    // ---------------------------------------------------------------- helpers shared by the checks
    /* A chase camera like the game's: behind the player, looking the way they face. Tests call it every step so the
       "never spawn in view" rule has a real view to respect. ht.camMode 'chase' or 'free'. */
    ht.camMode = ht.fakeVehicles ? 'chase' : 'real'; ht.camYaw = null;      // with the real vehicle.js / player.js the game moves the camera itself
    const camSys = () => {
      if (ht.camMode !== 'chase') return;
      const P = SW.player, cam = SW.R.camera, yaw = (ht.camYaw !== null ? ht.camYaw : (P.mode === 'car' && P.vehicle ? P.vehicle.yaw : P.yaw)) + (ht.camOff || 0), d = P.mode === 'car' ? 7.4 : 4.6, h = P.mode === 'car' ? 2.7 : 1.9;
      cam.position.set(P.pos.x - Math.sin(yaw) * d, h, P.pos.z - Math.cos(yaw) * d); cam.lookAt(P.pos.x + Math.sin(yaw) * 6, 1, P.pos.z + Math.cos(yaw) * 6); cam.updateMatrixWorld();
    };
    SW.system({ name: 'testCam', order: 49, step: camSys });
    ht.cam = camSys;
    // every patrol spawn is recorded with what the rules need, measured independently of heat.js
    const wrap = () => {
      const V = SW.vehicles; if (!V || V.__wrapped) return; V.__wrapped = true; const real = V.spawn;
      V.spawn = function (type, x, z, yaw, o) {
        const v = real.apply(this, arguments);
        if (v && o && o.owner === 'heat') {
          const P = SW.player, cam = SW.R.camera; cam.updateMatrixWorld();
          let inView = false;
          for (const y of [0.1, 0.8, 1.6]) { const q = new THREE.Vector3(x, y, z).project(cam); if (q.z > -1 && q.z < 1 && Math.abs(q.x) <= 1 && Math.abs(q.y) <= 1) inView = true; }
          const lane = C.nearestEdge(x, z), e = lane.edge, toP = (P.pos.x - x) * Math.sin(yaw) + (P.pos.z - z) * Math.cos(yaw);
          const pd = P.mode === 'car' && P.vehicle ? P.vehicle.yaw : P.yaw, rel = ((x - P.pos.x) * Math.sin(pd) + (z - P.pos.z) * Math.cos(pd));
          ht.spawns.push({ t: SW.time, type: type, x: x, z: z, surface: C.surface(x, z), inView: inView, sees: C.sees(x, z, P.pos.x, P.pos.z), dist: Math.sqrt(SW.dist2(x, z, P.pos.x, P.pos.z)),
            towards: toP > 0, ahead: rel, laneOff: Math.abs((x - e.ax) * e.rx + (z - e.az) * e.rz - 2.5), opts: { driver: o.driver, sim: o.sim, owner: o.owner }, level: SW.heat.level });
        }
        return v;
      };
      const realRm = V.remove;                                            // and every patrol car taken away
      V.remove = function (v) {
        if (v && v.owner === 'heat' && !v.removed && V.list.indexOf(v) >= 0) {
          const P = SW.player, cam = SW.R.camera; cam.updateMatrixWorld(); let inView = false;
          for (const y of [0.1, 0.8, 1.6]) { const q = new THREE.Vector3(v.pos.x, y, v.pos.z).project(cam); if (q.z > -1 && q.z < 1 && Math.abs(q.x) <= 1 && Math.abs(q.y) <= 1) inView = true; }
          ht.removes.push({ t: SW.time, state: SW.state, level: SW.heat.level, dist: Math.sqrt(SW.dist2(v.pos.x, v.pos.z, P.pos.x, P.pos.z)), inView: inView, hidden: !C.sees(cam.position.x, cam.position.z, v.pos.x, v.pos.z), siren: !!v.siren });
        }
        return realRm.apply(this, arguments);
      };
    };
    ht.removes = [];
    wrap();
    ['heat:change', 'heat:lost', 'heat:spotted'].forEach((n) => SW.on(n, (a, b) => ht.events.push({ n: n, a: a, b: b, t: SW.time })));
    ht.inBox = (x, z) => { const ch = C.chunkAt(x, z); if (!ch) return true; for (const b of ch.boxes) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return true; return false; };

    /* The scripted driver. It drives the player's car round the road graph through ctrl only (pure pursuit on lane
       points), slows for corners, and turns at a crossroads with probability turnP. It does not look at the patrol.
       mode 'go' or 'stop'. Only used with the fake vehicles (the real player car is driven by input). */
    ht.bot = null;
    ht.startBot = (i, j, dir, seed, opts) => {
      opts = opts || {};
      const P = SW.player, V = SW.vehicles, n = C.nodes[i + j * (C.N + 1)], o = n.out.map((k) => C.edges[k]);
      const e = o[dir % o.length], q = C.lanePos(e, 30, {});
      if (P.vehicle) { const old = P.vehicle; V.remove(old); P.mode = 'foot'; P.vehicle = null; }
      const v = V.spawn(opts.type || 'coupe', q.x, q.z, e.yaw, { driver: 'player', sim: 'full' }); const v0 = opts.v0 === undefined ? 14 : opts.v0;
      V.enter(v); v.speed = v0; v.vel.set(Math.sin(e.yaw) * v0, 0, Math.cos(e.yaw) * v0); P.pos.x = q.x; P.pos.z = q.z; P.yaw = e.yaw; P.vel.set(Math.sin(e.yaw) * v.speed, 0, Math.cos(e.yaw) * v.speed);
      const rnd = SW.rng(seed || 1);
      const pick = (ed) => { const nx = C.nextEdges(ed), turns = nx.filter((k) => k.dx !== ed.dx || k.dz !== ed.dz), st = nx.filter((k) => k.dx === ed.dx && k.dz === ed.dz);
        if (st.length && (!turns.length || rnd() > (opts.turnP === undefined ? 0.6 : opts.turnP))) return st[0]; return turns[(rnd() * turns.length) | 0] || nx[0]; };
      ht.bot = { v: v, e: e, next: pick(e), pick: pick, mode: opts.mode || 'go', stuck: 0, rev: 0, cornerV: opts.cornerV || 9, top: opts.top || 99 };
      ht.cam();
      return v;
    };
    SW.system({ name: 'testBot', order: 19, step: (dt) => {
      const b = ht.bot; if (!b || SW.player.vehicle !== b.v) return;
      const v = b.v, c = v.ctrl, x = v.pos.x, z = v.pos.z, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = -fz, rz = fx, s = Math.abs(v.speed);
      /* out goes to ctrl (the fake reads it) and to SW.input (the real vehicle.js drives the player's car from input:
         moveZ is the throttle, and a negative one brakes) */
      const out = (thr, st, hb) => { c.throttle = thr; c.steer = st; c.brake = 0; c.handbrake = !!hb; SW.input.set('moveZ', thr); SW.input.set('moveX', st); SW.input.set('brake', hb ? 1 : 0); };
      if (b.mode === 'stop') { out(v.speed > 0.6 ? -1 : 0, 0, v.speed <= 0.6); return; }
      if (b.rev > 0) { b.rev -= dt; out(-1, b.revSteer, false); return; }
      let e = b.e, nb = C.nodes[e.b], t = (nb.x - x) * e.dx + (nb.z - z) * e.dz;
      if (t < 9) { b.e = e = b.next; b.next = b.pick(e); nb = C.nodes[e.b]; t = (nb.x - x) * e.dx + (nb.z - z) * e.dz; }
      const L = SW.clamp(6 + s * 0.45, 8, 20), n2 = b.next, sp = v.spec; let tx, tz, vd = b.top;
      if (t - L >= 8) { tx = nb.x - e.dx * (t - L) + e.rx * 2.5; tz = nb.z - e.dz * (t - L) + e.rz * 2.5; }
      else { const ov = 8 + L - (t - 8); tx = nb.x + n2.dx * ov + n2.rx * 2.5; tz = nb.z + n2.dz * ov + n2.rz * 2.5; }
      if (n2.dx !== e.dx || n2.dz !== e.dz) vd = Math.min(vd, Math.sqrt(b.cornerV * b.cornerV + 2 * 10 * Math.max(0, t - 15)));
      const lx = (tx - x) * rx + (tz - z) * rz, lf = (tx - x) * fx + (tz - z) * fz, d2 = lx * lx + lf * lf;
      const st = lf < 1 ? (lx >= 0 ? 1 : -1) : SW.clamp(Math.atan(sp.wheelbase * 2 * lx / Math.max(d2, 4)) * (1 + (s / sp.steerV) * (s / sp.steerV)) / sp.steer, -1, 1);
      const er = vd - v.speed; out(er > 0 ? 1 : er < -1 ? -1 : 0, st, false);
      if (s < 0.8) { b.stuck += dt; if (b.stuck > 1.5) { b.stuck = 0; b.rev = 1.2; b.revSteer = -st; } } else b.stuck = 0;
    } });
    /* Step the game n fixed steps without drawing (the software renderer is slow), calling each(dt) hook after each. */
    ht.run = (n, each) => { const draw = SW.R.draw; SW.R.draw = () => {}; try { for (let k = 0; k < n; k++) { __sw.step(1); if (each && each(k) === false) break; if (SW.state !== 'play') break; } } finally { SW.R.draw = draw; } };
  });
}

async function launch(query) {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  await page.addInitScript(initScript);
  await page.goto((process.env.BASE || 'http://localhost:8814') + '/e63334287a3deaa3/slickwater/?test&manual&' + (query || 'only=heat'));
  await page.waitForFunction('window.__ready', null, { timeout: 30000 });
  return { browser, page, errs: () => errs.filter((e) => !/fonts|ERR_|404|favicon/.test(e)) };
}
module.exports = { launch };
