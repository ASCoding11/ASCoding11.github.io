/* WWII: Frontline and Warzone: a gun kicks the same however many frames a second the computer draws. The real player and gun, stepped by hand.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/kick.js */
const { chromium } = require('playwright');
const URL = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=bridge';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] }), p = await (await browser.newContext({ viewport: { width: 320, height: 200 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await p.goto(URL); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  const out = await p.evaluate(() => { __mo.deploy(false); MO.R.render = () => {}; for (let i = 0; i < 60; i++) __mo.step(1); MO.mission.state = 'held'; const P = MO.player, W = MO.weapon, I = MO.input, cam = MO.R.camera; P.god = true;
    const view = (fps, shots) => { const dt = 1 / fps; P.kickP = P.kickY = P.kickR = P.fovT = 0; for (let i = 0; i < fps * 2; i++) P.update(dt); const y0 = cam.rotation.x; let n = 0, k = 0, f = 0; for (let i = 0; i * dt < 1.4; i++) { while (n < shots && i * dt + 1e-9 >= n * 0.1) { P.kickP += 0.1; P.fovT += 0.8; n++; } P.update(dt); k = Math.max(k, cam.rotation.x - y0); f = Math.max(f, P.fovK); } return [k, f]; };
    const rate = (fps) => { W.reset([0, 1]); MO.R.hideWeapon = false; MO.mission.state = 'play'; const dt = 1 / fps, s0 = P.shots; for (let i = 0; i < fps; i++) W.update(dt); I.fire = true; for (let i = 0; i < Math.round(fps * 1.5); i++) W.update(dt); I.fire = false; return P.shots - s0; };
    const F = [20, 30, 60, 144]; return { one: F.map((f) => view(f, 1)), ten: F.map((f) => view(f, 10)), rate: F.map(rate) }; });
  console.log('Kick at 20, 30, 60 and 144 frames a second'); const near = (l, q) => l.every((v) => Math.abs(v / l[2] - 1) < q), r3 = (l) => l.map((v) => +v.toFixed(4));
  for (const [k, n] of [['one', 'one shot'], ['ten', 'ten shots']]) { const a = r3(out[k].map((v) => v[0])), b = r3(out[k].map((v) => v[1])); check(near(a, 0.03), n + ': the view goes up as far: ' + a.join(', '), a); check(near([b[1], b[1], b[2], b[3]], 0.03) && Math.abs(b[0] / b[2] - 1) < 0.08, n + ': and the field of view opens as far: ' + b.join(', '), b); }      // (at 20 the top of so short a punch can fall between two frames)
  check(Math.max(...out.rate) - Math.min(...out.rate) <= 1 && out.rate[2] > 3, 'as many rounds in a second and a half: ' + out.rate.join(', '), out.rate);
  check(!errs.length, 'no errors', errs); await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log(e); process.exit(1); });
