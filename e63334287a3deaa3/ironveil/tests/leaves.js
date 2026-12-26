/* WWII: Frontline: leaves with the moon behind them are dark against the sky, not paler than it (25 December 2026; js/tex.js, `shine`). Facing the moon on
   Night Drop and at The Chateau: the picture with the trees' and hedges' leaves and without them; of what the leaves cover, how much is paler than what is behind.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/leaves.js */
const { chromium } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765'; let bad = 0;
const check = (ok, what, got) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + what + (ok ? '' : ': ' + JSON.stringify(got))); };
(async () => { const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] }), errs = [];
  const look = async (m) => { const p = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (c) => { if (c.type() === 'error' && /THREE|shader/i.test(c.text())) errs.push(c.text().slice(0, 300)); });
    await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); Element.prototype.requestPointerLock = () => {}; });
    await p.goto(BASE + '/e63334287a3deaa3/ironveil/?q=high&unlock&nocine&m=' + m); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; __mo.deploy(false); }); await p.waitForFunction(() => /intro|play/.test(MO.mission.state), null, { timeout: 60000, polling: 100 });
    const r = await p.evaluate(() => { const P = MO.player, R = MO.R, el = R.renderer.domElement, L = MO.sky.light, T = L.target ? L.target.position : { x: 0, z: 0 }; for (let i = 0; i < 600 && MO.mission.state !== 'play'; i++) __mo.step(1); MO.mission.update = () => {}; P.god = true; MO.enemies.clear(); MO.enemies.queue.length = 0; R.hideWeapon = true;
      const to = Math.atan2(-(L.position.x - T.x), -(L.position.z - T.z)), mats = ['leafcard', 'leaves', 'hedge', 'needlecard'].map((n) => MO.mat(n)), was = mats.map((q) => q.userData.u.uShine.value), c = document.createElement('canvas'); c.width = el.width; c.height = el.height; const x = c.getContext('2d', { willReadFrequently: true });
      const grab = () => { for (let i = 0; i < 2; i++) R.render(MO.time, 0.0001); x.drawImage(el, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; }, sum = (d, i) => d[i] + d[i + 1] + d[i + 2], o = { now: [0, 0], full: [0, 0], was };
      for (const y of [-0.5]) { P.yaw = to + y; P.pitch = 0.12; for (let i = 0; i < 3; i++) { __mo.step(1); R.render(MO.time, 0.033); }
        mats.forEach((q) => { q.visible = false; }); const back = grab(); mats.forEach((q) => { q.visible = true; }); const now = grab(); mats.forEach((q) => { q.userData.u.uShine.value = 1; }); const full = grab(); mats.forEach((q, i) => { q.userData.u.uShine.value = was[i]; });
        for (let i = 0; i < now.length; i += 4) for (const [k, d] of [['now', now], ['full', full]]) { const df = sum(d, i) - sum(back, i); if (Math.abs(df) > 30) { o[k][0]++; if (df > 30) o[k][1]++; } } }
      o.pale = +(100 * o.now[1] / o.now[0]).toFixed(1); o.old = +(100 * o.full[1] / o.full[0]).toFixed(1); return o; }); await p.close(); return r; };
  console.log('Leaves against the moon'); const [n, c] = await Promise.all([look('nightdrop'), look('chateau')]);
  for (const [m, r] of [['Night Drop', n], ['The Chateau', c]]) check(r.now[0] > 1500 && r.pale < 5 && r.pale < r.old * 0.5, m + ': ' + r.pale + '% of what the leaves cover is paler than what is behind them (with all their shine ' + r.old + '%)', r);
  check(!errs.length, 'no errors, and every shader compiles', errs); await browser.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0); })().catch((e) => { console.log('FAIL', e); process.exit(1); });
