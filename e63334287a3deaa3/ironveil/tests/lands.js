/* WWII: Frontline: a grenade lands in the same place on every screen, however often it is redrawn (js/actions.js, NADE), and a soldier's lands near you, not on you
   (js/enemy.js, lob). From this folder, with the site served:
     BASE=http://localhost:8765 node tests/lands.js        (CHROME=/path/to/chrome) */
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8765';
let bad = 0; const check = (ok, name, x) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + name + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 1000, height: 640 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); });
  await p.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=crossroads'); await p.waitForFunction(() => window.__ready && MO.mission.state === 'title', null, { timeout: 240000, polling: 200 });
  await p.evaluate(() => { MO.R.render = () => {}; __mo.deploy(false); }); await p.waitForFunction(() => { if (MO.mission.state !== 'play') __mo.step(20); return MO.mission.state === 'play'; }, null, { timeout: 120000 });
  await p.evaluate(() => { const A = MO.actions, ph = MO.phys, P = MO.player; __mo.pause(true); P.god = true; MO.enemies.clear(); MO.enemies.queue.length = 0; A.reset();
    /* the longest clear lane on the flat ground, 45 m at most */
    let best = null; for (let x = -60; x <= 60; x += 4) for (let z = -60; z <= 60; z += 4) { if (!ph.walkable(x, z) || ph.floor(x, 1, z, 0.2) > 0.01) continue;
      for (let a = 0; a < 6.28; a += 0.39) { const h = {}, l = ph.ray(x, 0.15, z, Math.sin(a), 0, Math.cos(a), 45, h, true) ? Math.hypot(h.x - x, h.z - z) : 45; if (!best || l > best.l) best = { x: x, z: z, a: a, l: l }; } }
    const run = (n, fps, s) => { for (let t = 0; t < s; t += 1 / fps) A.update(1 / fps); const o = { x: n.p.x, y: n.p.y, z: n.p.z, v: n.v.length() }; n.on = false; n.g.visible = false; return o; };
    window.L = { at: best, run,
      /* your own throw (release()), looking up by `up`: how far off it comes to rest */
      you(fps, up) { const c = Math.cos(up) * 13, n = A.launch(best.x, 1.6, best.z, Math.sin(best.a) * c, 13 * (Math.sin(up) + 0.28), Math.cos(best.a) * c, 99, false), o = run(n, fps, 5); o.d = Math.hypot(o.x - best.x, o.z - best.z); return o; } }; });
  const at = await p.evaluate(() => L.at); console.log('clear lane: ' + at.l.toFixed(0) + ' m'); const RATES = [30, 60, 75, 120, 144, 240], UP = [0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.12, 0.14, 0.16, 0.18, 0.2];

  const far = await p.evaluate(([R, U]) => R.map((f) => U.map((u) => +L.you(f, u).d.toFixed(2))), [RATES, UP]);
  const apart = Math.max(...UP.map((_, i) => Math.max(...far.map((r) => r[i])) - Math.min(...far.map((r) => r[i]))));
  check(apart < 0.15, 'the same throw at 30 to 240 pictures a second lands at most ' + apart.toFixed(2) + ' m apart', far);
  const step = far.map((r) => r.slice(1).map((d, i) => d - r[i])).flat(); check(Math.min(...step) > -0.1 && Math.max(...step) < 1, 'aim a touch higher and it goes a touch further, never metres (' + Math.min(...step).toFixed(2) + ' to ' + Math.max(...step).toFixed(2) + ' m)', far);
  check(far[1][0] > 16 && far[1][10] < 26, 'a level throw comes to rest ' + far[1][0].toFixed(0) + ' m off, a raised one ' + far[1][10].toFixed(0) + ' m');
  const rest = await p.evaluate(() => { const o = L.you(60, 0.1); return { v: +o.v.toFixed(2), y: +o.y.toFixed(3) }; }); check(rest.v < 0.1 && rest.y > 0.02 && rest.y < 0.09, 'and it lies still on the ground', rest);

  // ---- against a wall: back off it, and never through
  const wall = await p.evaluate((R) => { const ph = MO.phys, h = {}; let w = null;
    for (let x = -60; x <= 60 && !w; x += 3) for (let z = -60; z <= 60 && !w; z += 3) { if (!ph.walkable(x, z) || ph.floor(x, 1, z, 0.2) > 0.01) continue;
      for (const a of [0, 1.5708, 3.1416, -1.5708]) { const dx = Math.sin(a), dz = Math.cos(a); let ok = true; for (const y of [0.1, 0.5, 1, 1.6, 2.2, 2.8]) { if (!ph.ray(x, y, z, dx, 0, dz, 8, h, true) || Math.abs(Math.hypot(h.x - x, h.z - z) - 6) > 1.5 || Math.abs(h.nx * dx + h.nz * dz) < 0.99) { ok = false; break; } } if (ok) { w = { x, z, dx, dz, d: Math.hypot(h.x - x, h.z - z) }; break; } } }
    if (!w) return null; const o = { d: w.d, off: [] }; for (const f of R) { const n = MO.actions.launch(w.x, 1.6, w.z, w.dx * 13, 3.6, w.dz * 13, 99, false), q = L.run(n, f, 5); o.off.push(+((q.x - w.x) * w.dx + (q.z - w.z) * w.dz).toFixed(2)); } return o; }, RATES);
  check(wall && wall.off.every((d) => d < wall.d && d > wall.d - 6) && Math.max(...wall.off) - Math.min(...wall.off) < 0.15, 'thrown at a wall ' + (wall ? wall.d.toFixed(1) : '?') + ' m off it drops back in front of it, the same on every screen', wall);

  // ---- a soldier's: near enough to shift you, not on your boots
  const his = await p.evaluate(() => { const at = L.at, P = MO.player, o = []; for (const d of [12, 16, 20, 24]) for (let k = 0; k < 40; k++) { MO.enemies.clear(); MO.actions.reset(); const s = MO.enemies.spawn('r', at.x, at.z, { face: at.a, plain: true }); s.nade = 1;
      const x = at.x + Math.sin(at.a) * d, z = at.z + Math.cos(at.a) * d; __mo.tp(x, z, 0); s.windT = MO.time - 0.01; if (!s.lob(x, z)) { o.push(null); continue; } const n = MO.actions.nades.find((q) => q.on && q.foe); const q = L.run(n, [30, 60, 144][k % 3], 3.3); o.push(Math.hypot(q.x - x, q.z - z)); } MO.enemies.clear(); return o; });
  const hit = his.filter((d) => d !== null), hurt = hit.reduce((a, d) => a + 95 * Math.max(0, 1 - d / 6), 0) / hit.length, on = hit.filter((d) => d < 1.5).length / hit.length;
  check(hit.length > 120, 'soldiers throw when the way is clear', hit.length); check(hurt > 18 && hurt < 40, 'stand still and his grenade costs you ' + hurt.toFixed(0) + ' of 100 on average'); check(on < 0.15, Math.round(on * 100) + '% of them stop within a metre and a half of you');
  const e = await p.evaluate(() => MO.errors.slice(0, 3)); check(!errs.length && !e.length, 'no script errors', errs.concat(e)); await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
