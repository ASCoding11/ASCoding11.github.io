/* WWII: Frontline: what each shot throws out, as you see it: the case that belongs to the gun, in brass and not black, the M1's empty clip after its last
   round, gone again after a while; smoke at the muzzle; and how far each gun is shoved back in your hands. The real gun, stepped by hand.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/shot.js */
const { chromium } = require('playwright');
const URL = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=crossroads';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] }), p = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 300)));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); Element.prototype.requestPointerLock = () => {}; }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await p.goto(URL); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; __mo.deploy(false); }); await p.waitForFunction(() => /intro|play/.test(MO.mission.state), null, { timeout: 60000, polling: 100 });
  const out = await p.evaluate(() => { MO.R.render = () => {}; for (let i = 0; i < 600 && MO.mission.state !== 'play'; i++) __mo.step(1);
    const P = MO.player, W = MO.weapon, I = MO.input, F = MO.fx, black = [], o = { guns: [] }; P.god = true; MO.mission.update = () => {}; MO.enemies.list.slice().forEach((s) => s.remove()); MO.enemies.list.length = 0; MO.enemies.queue.length = 0;
    // a model drawn in its own colours that has none is black
    MO.R.scene.traverse((m) => { if (m.geometry) for (const t of [].concat(m.material || [])) if (t.vertexColors && !m.geometry.attributes.color) black.push(m.name || m.type); }); o.black = black;
    o.shade = F.shells.map((m) => { const c = m.geometry.attributes.color, l = c ? [...c.array] : [0]; return [Math.max(...l), Math.min(...l)]; });
    const flying = () => F.shells.map((m) => m.userData.s.filter((s) => s.life > 0).length), puffs = () => F.gunSmoke.live, still = () => { I.fire = false; for (let i = 0; i < 260; i++) __mo.step(1); };
    for (let g = 0; g < 3; g++) { W.reset([g, g ? 0 : 1]); still(); const a = flying(), z = W.model.root.position.z, s0 = puffs(); I.fire = true; __mo.step(1); I.fire = false; const back = (W.model.root.position.z - z) * 100, smoke = puffs() - s0; if (g === 1) o.grey = +Math.max(...F.gunSmoke.col.slice(0, 3 * puffs())).toFixed(3); for (let i = 0; i < 30; i++) __mo.step(1);      // (a second: the bolt has been worked)
      o.guns.push({ first: a, after: flying(), shown: F.shells.map((m) => m.visible), back: +back.toFixed(1), smoke: smoke }); }
    W.reset([1, 0]); still(); for (let i = 0; i < 8; i++) { I.fire = true; __mo.step(1); I.fire = false; __mo.step(9); } o.clip = flying(); still(); o.end = flying(); o.gone = F.shells.map((m) => m.visible); return o; });
  console.log('What a shot throws out'); const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), G = out.guns;
  check(!out.black.length, 'nothing is drawn black for want of colours', out.black);
  check(out.shade.every((s) => s[0] === 1) && out.shade[0][1] < 0.1 && out.shade[1][1] < 0.1, 'the cases are brass, dark down the mouth', out.shade);
  check(G.every((g) => same(g.first, [0, 0, 0])), 'none about before a shot', G); check(same(G[0].after, [1, 0, 0]), 'the Thompson throws a short case', G[0]); check(same(G[1].after, [0, 1, 0]), 'the M1 a long one', G[1]); check(same(G[2].after, [0, 1, 0]), 'the M1903 a long one, when the bolt is worked', G[2]);
  check(out.clip[1] === 8 && out.clip[2] === 1, 'eight rounds from the M1: eight cases and the empty clip', out.clip); check(same(out.end, [0, 0, 0]) && !out.gone.includes(true), 'all gone after a while', [out.end, out.gone]);
  check(G.every((g) => g.smoke > 0) && G[1].smoke > G[0].smoke, 'smoke at the muzzle, more from a rifle: ' + G.map((g) => g.smoke).join(', '), G);
  check(G[0].back > 2 && G[1].back > G[0].back && G[2].back > G[0].back, 'every gun is shoved back, a rifle further: ' + G.map((g) => g.back + ' cm').join(', '), G);
  // Night Drop as you start, facing the moon: the picture with the gun and without it; what the gun covers may not be white
  await p.goto(URL.replace('q=low', 'q=high').replace('crossroads', 'nightdrop')); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await p.evaluate(() => { window.requestAnimationFrame = () => 0; __mo.deploy(false); }); await p.waitForFunction(() => /intro|play/.test(MO.mission.state), null, { timeout: 60000, polling: 100 });
  const w = await p.evaluate(() => { const R = MO.R, W = MO.weapon, el = R.renderer.domElement, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), P = MO.player; c.width = el.width; c.height = el.height; for (let i = 0; i < 600 && MO.mission.state !== 'play'; i++) __mo.step(1);
    P.pitch = 0; __mo.step(40); MO.fx.rain.material.uniforms.uK.value = 0; const o = [], F = MO.fx; F.shotSmoke(0, 0, 0, 0, 0, 1, 5); window.nightGrey = +Math.max(...F.gunSmoke.col.slice(0, 3 * F.gunSmoke.live)).toFixed(3); F.gunSmoke.live = 0;
    for (const g of [0, 1, 2]) { W.reset([g, g ? 0 : 1]); __mo.step(30); const shot = (on) => { W.model.root.visible = on; R.render(MO.time, 0); x.drawImage(el, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; }; shot(true); const a = shot(true), b = shot(false); let gun = 0, white = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) { gun++; if (a[i] > 235 && a[i + 1] > 235 && a[i + 2] > 235) white++; } o.push([gun, white]); } return o; });
  check(w.every((g) => g[0] > 40000 && g[1] < g[0] * 0.006), 'no gun is a white slab toward the moon: ' + w.map((g) => (100 * g[1] / g[0]).toFixed(2) + '%').join(', ') + ' of it white', w);
  const night = await p.evaluate(() => window.nightGrey); check(out.grey > 0.3 && night > 0.05 && night < out.grey * 0.7, 'the smoke is dark at night: ' + out.grey + ' by day, ' + night + ' in Night Drop', [out.grey, night]);
  check(!errs.length, 'no errors', errs); await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log(e); process.exit(1); });
