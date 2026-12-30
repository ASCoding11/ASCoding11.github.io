/* WWII: Frontline and Warzone: aimed, the M1's own sights meet the point where the round goes, and you see through its ring; the Thompson's stand lower, as before.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/sights.js      (SHOTS=<folder> keeps pictures) */
const { chromium } = require('playwright');
const URL = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=crossroads&guns=';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  /* the bright edge along a bevel is one line: a corner worn in one of its triangles is worn in the next (until 25 December 2026 it came and went, and the
     scope's rings looked stitched). Of the triangles that lie on an edge, how many have a corner left dark that is bright in another such triangle */
  const seams = (p) => p.evaluate(() => { let n = 0, gaps = 0; MO.weapon.model.root.traverse((o) => { const u = o.isMesh && o.material && o.material.userData; if (!u || !u.gun || !o.geometry.attributes.color) return;
    const P = o.geometry.attributes.position.array, N = o.geometry.attributes.normal.array, C = o.geometry.attributes.color.array, hi = new Map(), key = (i) => [0, 1, 2].map((k) => Math.round(P[i * 3 + k] * 4000)).concat([0, 1, 2].map((k) => Math.round(N[i * 3 + k] * 6))).join();
    for (let t = 0; t < P.length / 3; t += 3) if (Math.max(C[t * 3 + 1], C[t * 3 + 4], C[t * 3 + 7]) > 0.6) for (let i = t; i < t + 3; i++) { const k = key(i); hi.set(k, Math.max(hi.get(k) || 0, C[i * 3 + 1])); }
    for (let t = 0; t < P.length / 3; t += 3) if (Math.max(C[t * 3 + 1], C[t * 3 + 4], C[t * 3 + 7]) > 0.6) { n++; for (let i = t; i < t + 3; i++) if (C[i * 3 + 1] < 0.3 && hi.get(key(i)) > 0.6) { gaps++; break; } } }); return { gun: MO.weapon.name, n, share: +(gaps / n).toFixed(3) }; });
  const whole = (r) => check(r.n > 200 && r.share < 0.02, r.gun + ': the worn edges are whole lines (' + r.n + ' triangles, ' + (r.share * 100).toFixed(1) + '% broken)', r);
  { const p = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage(); await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(URL + '2,1'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await p.evaluate(() => __mo.deploy(false)); await p.waitForFunction(() => /intro|play/.test(MO.mission.state), null, { timeout: 60000 }); whole(await seams(p)); await p.context().close(); }
  for (const [w, h, touch] of [[1366, 768, false], [844, 390, true]]) for (const [slot, name] of [[0, 'M1'], [1, 'Thompson']]) {
    const p = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e)));
    await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(URL + (slot ? '0,1' : '1,0')); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
    await p.evaluate(() => __mo.deploy(false)); await p.waitForFunction(() => /intro|play/.test(MO.mission.state), null, { timeout: 60000 });
    await p.evaluate(() => { for (let i = 0; i < 80 && MO.mission.state !== 'play'; i++) __mo.step(5); MO.enemies.clear(); MO.player.god = true; const poll = MO.input.poll; MO.input.poll = (dt) => { poll(dt); MO.input.aim = true; }; });
    for (const fov of [60, 95]) {
      const r = await p.evaluate(([slot, fov]) => {
        const W = MO.weapon, R = MO.R; MO.settings.fov = fov; for (let i = 0; i < 80 && (i < 10 || MO.player.aimK < 0.999); i++) __mo.step(10); __mo.step(60);
        const M = W.model, root = M.root; R.scene.updateMatrixWorld(true); const at = (y, z) => { const v = root.localToWorld(new THREE.Vector3(0, y, z)).project(R.wcam); return [Math.round(v.x * innerWidth / 2), Math.round(-v.y * innerHeight / 2)]; };
        // what of the gun stands within 0.6 m in the way of rays a little beside the point (inside the ring)
        const ray = new THREE.Raycaster(); ray.layers.enableAll(); let shut = 0; const px = innerHeight / 768; for (const [x, y] of [[8, 5], [-8, 5], [8, -5], [-8, -5], [0, 10]]) { ray.setFromCamera(new THREE.Vector2(x * px * 2 / innerWidth, y * px * 2 / innerHeight), R.wcam); ray.far = 0.6; if (ray.intersectObject(root, true).length) shut++; }
        return { gun: W.name, rear: at(M.sight.y, M.sight.z), tip: at(M.sight.y, -0.623), shut, aim: MO.player.aimK };
      }, [slot, fov]);
      const say = w + ' x ' + h + ', field of view ' + fov + ', ' + name + ': ', k = h / 768;
      if (!slot) { check(r.gun === 'M1 RIFLE' && r.aim > 0.98 && Math.abs(r.tip[0]) <= 4 && Math.abs(r.tip[1]) <= 5, say + 'the tip of the front post is where the round goes', r); check(Math.abs(r.rear[0]) <= 4 && Math.abs(r.rear[1]) <= 6 && !r.shut, say + 'the ring is round it, and open', r); }
      else check(/THOMPSON/.test(r.gun) && r.rear[1] > 180 * k, say + 'stands below the point, as before', r);
      if (process.env.SHOTS) { await p.waitForTimeout(1200); await p.screenshot({ path: process.env.SHOTS + '/sights-' + w + '-' + fov + '-' + slot + '.png' }); }
    }
    if (!touch) whole(await seams(p));
    check(!errs.length, 'no errors', errs); await p.context().close();
  }
  await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log(e); process.exit(1); });
