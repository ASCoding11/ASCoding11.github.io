/* WWII: Frontline: nobody appears in front of your eyes. Reinforcements come in by a gate; this stands you at open spots with long views, sends
   24 men and counts those who appear where you could see them: a clear line from your eye to head or chest, no farther than the fog lets you see.
   It also checks that all 24 still come, on a wave with any gate and on one with gates of its own, even when every one of its gates is in view.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/arrive.js */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/';
const SPOTS = { radiomast: [[8, -20], [-20, 20]], crossroads: [[0, -3], [0, -8]], bridge: [[12, 0]] };
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  for (const m of Object.keys(SPOTS)) {
    const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    await p.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=' + m); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; MO.R.render = () => {}; __mo.deploy(false); }); await p.waitForFunction(() => MO.mission.state !== 'title', null, { timeout: 60000, polling: 200 });
    const r = await p.evaluate((spots) => {
      const EN = MO.enemies, out = []; MO.mission.update = () => {};      // (the mission's own waves would mix with these)
      const seen = (s) => { const e = MO.R.camera.position; return Math.hypot(s.x - e.x, s.z - e.z) < 1.5 / MO.R.scene.fog.density && [1.65, 1].some((h) => MO.phys.los(e.x, e.y, e.z, s.x, h, s.z)); };
      const run = (x, z, gates) => { EN.list.length = 0; EN.queue.length = 0; __mo.tp(x, z, 0); __mo.step(5); const spawn = EN.spawn, o = { at: x + ',' + z, came: 0, inView: 0, near: 999 };
        EN.spawn = (k, a, b, w) => { const s = spawn(k, a, b, w); o.came++; if (seen(s)) o.inView++; o.near = Math.min(o.near, Math.round(Math.hypot(a - MO.player.pos.x, b - MO.player.pos.z))); return s; };
        for (let w = 0; w < 6; w++) { EN.wave(3, 1, gates); for (let t = 0; t < 40 && EN.queue.length; t++) { MO.player.hp = MO.player.cap; __mo.step(6); EN.list.length = 0; } } EN.spawn = spawn; return o; };
      for (const s of spots) out.push(run(s[0], s[1]));
      const g = MO.level.gates[0]; let own = null;      // a wave whose only gate you are looking at, in the open and nearer than 38 m
      for (let d = 12; d < 36 && !own; d += 3) for (let a = 0; a < 6.28 && !own; a += 0.4) { const x = g.x + Math.sin(a) * d, z = g.z + Math.cos(a) * d; if (MO.phys.walkable(x, z) && MO.phys.los(x, 1.6, z, g.x, 1.5, g.z)) own = run(x, z, [g]); }
      return { out, own };
    }, SPOTS[m]);
    console.log(m, JSON.stringify(r));
    for (const o of r.out) { check(o.came === 24, 'all 24 come', o.came); check(o.inView === 0, 'nobody appears in view from ' + o.at, o.inView); check(o.near > 34, 'and not close by', o.near); }
    check(r.own && r.own.came === 24, 'a wave whose only gate is in view still comes', r.own && r.own.came); check(!errs.length, 'no errors', errs.length ? errs : undefined);
    await p.context().close();
  }
  await browser.close(); console.log(failed ? failed + ' failed' : 'all good'); process.exit(failed ? 1 : 0);
})();
