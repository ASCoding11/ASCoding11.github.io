/* Shared by tests/traffic-check.js and tests/peds-check.js: open the game in headless Chromium and drive a camera
   round the roads. Serve the repo root first (python3 -m http.server 8813) or set BASE.
   FAKE=1 swaps vehicle.js for a tiny stand-in (boxes) so traffic.js can be tested by itself. */
const fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8813';
const JS = path.join(__dirname, '..', 'js');
const real = (name) => { try { return fs.statSync(path.join(JS, name + '.js')).size > 4000; } catch (e) { return false; } };

async function open(opts) {
  opts = opts || {};
  const fake = !!process.env.FAKE || !real('vehicle');
  const sys = (opts.systems || ['traffic', 'peds']).concat(fake ? [] : ['vehicle']).concat(opts.stream && real('stream') ? ['stream'] : []);
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: opts.viewport || { width: 480, height: 300 } });
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  page.setDefaultTimeout(300000);
  await page.addInitScript(() => { try { localStorage.setItem('slickwater:preview', '1'); } catch (e) {} });
  await page.goto(BASE + '/e63334287a3deaa3/slickwater/?test&manual' + (opts.all ? '' : '&only=' + sys.join(',')) + (opts.low ? '&low' : ''));      // opts.all: every system, as the game runs
  await page.waitForFunction('window.__ready', null, { timeout: 30000 });
  await page.evaluate((fake) => {
    const SW = window.SW, C = SW.city;
    if (fake || !SW.vehicles) {                           // the stand-in: spawn, remove, list, box meshes
      const TYPES = {}, V = SW.vehicles = { TYPES: TYPES, list: [], fake: true };
      [['hatch', 3.7, 1.7], ['sedan', 4.5, 1.8], ['coupe', 4.3, 1.85], ['pickup', 5.2, 1.95], ['van', 5, 2], ['cruiser', 4.7, 1.85]].forEach((t) => { TYPES[t[0]] = { id: t[0], length: t[1], width: t[2], colours: ['carA', 'carB', 'carC', 'carD', 'carE', 'carF'] }; });
      Object.defineProperty(V, 'fullCount', { get: () => V.list.filter((v) => v.sim === 'full').length });
      let id = 1;
      V.spawn = (type, x, z, yaw, o) => {
        const sp = TYPES[type] || TYPES.sedan, mesh = new THREE.Mesh(new THREE.BoxGeometry(sp.width, 1.3, sp.length), SW.R.mat(o.colour || 'carC'));
        mesh.position.y = 0.75; SW.R.scene.add(mesh);
        const v = { id: id++, type: sp.id, spec: sp, pos: new THREE.Vector3(x, 0, z), yaw: yaw, vel: new THREE.Vector3(), speed: 0, ctrl: { throttle: 0, steer: 0, brake: 0, handbrake: false },
          driver: o.driver === undefined ? null : o.driver, sim: o.sim || 'parked', mesh: mesh, radius: sp.length / 2, length: sp.length, width: sp.width, health: 100, siren: false, parked: o.sim === 'parked', owner: o.owner || null, bumped: -99, removed: false };
        V.list.push(v); return v;
      };
      V.remove = (v) => { const i = V.list.indexOf(v); if (i < 0) return; V.list.splice(i, 1); v.removed = true; SW.R.scene.remove(v.mesh); };
      SW.system({ name: 'fakeveh', order: 20, frame: () => { for (const v of V.list) { v.mesh.position.x = v.pos.x; v.mesh.position.z = v.pos.z; v.mesh.rotation.y = v.yaw; } } });
    }
    /* The viewer: a point that goes round a loop of road centre lines at a set speed, with the camera on it looking
       the way it goes. T.view(speed) restarts; T.advance(dt) moves it. Nodes are (i, j) crossroads. */
    const T = window.T = { speed: 0, leg: 0, s: 0, x: 0, z: 0, yaw: 0, loop: [[3, 3], [6, 3], [6, 6], [3, 6]], stepMs: {}, drawOff: false };
    const nodeXZ = (n) => [n[0] * C.CH + 8, n[1] * C.CH + 8];
    T.place = () => {
      const a = nodeXZ(T.loop[T.leg]), b = nodeXZ(T.loop[(T.leg + 1) % T.loop.length]), len = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
      T.x = a[0] + dx * T.s; T.z = a[1] + dz * T.s; T.dx = dx; T.dz = dz;
      T.yaw = SW.dampAng(T.yaw, Math.atan2(dx, dz), 3, 1 / 60);
      const cam = SW.R.camera, fx = Math.sin(T.yaw), fz = Math.cos(T.yaw);
      cam.position.set(T.x - fx * 7, 3.2, T.z - fz * 7); cam.lookAt(T.x + fx * 10, 1, T.z + fz * 10);
      const P = SW.player;
      if (P && P.pos && T.playerFollows !== false) { P.pos.x = T.x; P.pos.z = T.z; P.yaw = T.yaw; if (P.vel) { P.vel.x = dx * T.speed; P.vel.z = dz * T.speed; } }
    };
    T.advance = (dt) => {
      T.s += T.speed * dt;
      for (;;) { const a = nodeXZ(T.loop[T.leg]), b = nodeXZ(T.loop[(T.leg + 1) % T.loop.length]), len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (T.s < len) break; T.s -= len; T.leg = (T.leg + 1) % T.loop.length; }
      T.place();
    };
    T.view = (speed, loop, s) => { T.speed = speed; if (loop) T.loop = loop; T.leg = 0; T.s = s || 40; const a = nodeXZ(T.loop[0]), b = nodeXZ(T.loop[1]); T.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); T.place(); };
    // time each system's step
    SW.systems.forEach((s) => { if (!s.step || s.__timed) return; const f = s.step, m = T.stepMs[s.name] = { ms: 0, n: 0, max: 0 }; s.__timed = 1; s.step = (dt) => { const t = performance.now(); f(dt); const e = performance.now() - t; m.ms += e; m.n++; if (e > m.max) m.max = e; }; });
    const draw = SW.R.draw; T.noDraw = (off) => { SW.R.draw = off ? () => {} : draw; };
    /* One simulated step with the viewer moved first. */
    T.step = () => { T.advance(1 / 60); __sw.step(1); };
  }, fake);
  return { browser, page, errs, fake, sys };
}
module.exports = { open, real, BASE };
