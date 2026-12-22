// Wet Paint: does a round still work? Every painting on offer can be sketched, a guard who sees you misbehave comes after
// you and arrests you, the lock can be picked, and a finished job can be carried out. Steps the game by hand, no drawing.
//   python3 -m http.server 8123 (repo root), then NODE_PATH=$(npm root -g) node e63334287a3deaa3/wet-paint/tests/round.js
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8123';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 400, height: 240 } }), errors = []; let bad = 0;
  const ok = (v, name, x) => { console.log(v ? 'ok  ' : 'FAIL', name, v ? '' : JSON.stringify(x)); if (!v) bad++; };
  p.on('pageerror', e => errors.push(e.message)); await p.addInitScript(() => { delete Element.prototype.requestPointerLock; window.requestAnimationFrame = () => 0; });
  await p.goto(BASE + '/e63334287a3deaa3/wet-paint/'); await p.waitForFunction(() => window.WP && WP.museum, null, { timeout: 45000 });
  await p.evaluate(() => { AutoRes.off(); return Promise.all(Object.keys(WP.PAINTINGS).map(k => new Promise(r => { if (WP.ART.loaded(k)) r(); else { WP.ART.when(k, r); setTimeout(r, 20000); } }))); });
  const r = await p.evaluate(() => {
    const M = WP.museum, J = M.job, K = M.keys, out = { cant: [], chase: {} }, stand = q => M.crowd.floor.places.filter(s => s.work === q.id && !s.shut).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0], aside = () => J.guards.forEach(g => { M.crowd.take(g.p); g.p.x = 9; g.p.z = 3; });
    for (const q of J.fit) {
      J.list(); J.wanted[0].p = q; J.wanted[0].id = q.id; J.start(); J.wanted[1].step = J.wanted[2].step = 4; aside(); const s = stand(q); M.put(s.x, s.z); K.act = true;
      for (let i = 0; i < 60 && J.wanted[0].step < 1; i++) J.step(1 / 20); K.act = false; if (J.wanted[0].step < 1) out.cant.push(q.id);
    }
    out.fit = J.fit.length;
    for (const how of ['run', 'staff', 'walk']) {             // three metres in front of a guard in the middle of the Grand Gallery (or the staff corridor): running, trespassing, or just strolling
      J.list(); J.start(); aside(); const g = J.guards[0], staff = how === 'staff', x = staff ? 20 : 22.5, z = staff ? 5.6 : 23.4; g.p.x = x; g.p.z = z; g.p.yaw = Math.PI; if (staff) g.p.yaw = -Math.PI / 2;
      g.mode = 'look'; g.at = { x: x, z: z }; g.sus = 0.35; M.put(staff ? x - 3 : x, staff ? z : z - 3, 0); let s = 0; for (; s < 8 && g.mode !== 'chase'; s += 1 / 20) { if (how === 'run') { M.face(Math.sin(s * 3 + 0.01) > 0 ? Math.PI / 2 : -Math.PI / 2, 0.17); K.up = K.run = true; } M.step(1 / 20); } K.up = K.run = false; out.chase[how] = [g.mode, +s.toFixed(1)];
      if (how !== 'run') continue;
      const n = J.arrests; for (let i = 0; i < 600 && !(J.pen && J.state === 'on'); i++) M.step(1 / 20); out.caught = [J.arrests, n, J.pen, J.state]; M.put(21.3, 3.75, 0); K.act = true; for (let i = 0; i < 160 && J.pen; i++) M.step(1 / 20); K.act = false; out.free = !J.pen;
    }
    J.list(); J.start(); aside(); J.wanted.forEach(w => { w.copy = WP.easel.copy(w.id); WP.easel.auto(w.copy, 1, 0); w.step = 2; });
    J.wanted.forEach(w => { const s = stand(w.p); M.crowd.people.forEach(q => { if (!q.guard && Math.hypot(q.x - w.p.x, q.z - w.p.z) < 5) { M.crowd.take(q); q.x = 22.5; q.z = 33; } }); aside(); M.put(s.x, s.z); K.act = true; for (let i = 0; i < 120 && w.step < 3; i++) J.step(1 / 20); K.act = false; }); out.swapped = J.wanted.map(w => w.step);
    M.put(J.OUT[0].x, J.OUT[0].z); for (let i = 0; i < 200 && !J.card; i++) J.step(1 / 20); out.end = J.state; return out;
  });
  ok(r.fit >= 36 && !r.cant.length, r.fit + ' paintings on offer, every one can be sketched', r.cant); ok(r.chase.run[0] === 'chase', 'running past a guard gets you chased', r.chase); ok(r.chase.staff[0] === 'chase', 'so does being in a staff room', r.chase); ok(r.chase.walk[0] !== 'chase', 'a stroll does not', r.chase);
  ok(r.caught[0] === r.caught[1] - 1 && r.caught[2], 'caught: one arrest fewer, and locked in', r.caught); ok(r.free, 'the lock can be picked', r); ok(r.swapped.every(s => s === 3), 'all three can be swapped', r.swapped); ok(r.end === 'away', 'and carried out', r.end); ok(!errors.length, 'no errors', errors);
  console.log(JSON.stringify(r.chase)); console.log(bad ? bad + ' FAILED' : 'all passed'); await b.close(); process.exit(bad ? 1 : 0);
})();
