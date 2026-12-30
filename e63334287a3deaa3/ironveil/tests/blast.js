/* WWII: Frontline: what an explosion looks like (js/blast.js; the campaign only). A grenade's, a mortar bomb's and a fuel wagon's: the flash is short,
   earth goes up only from the ground, the smoke is gone in good time and starts at the ground, a barrage stays inside the pool, the puffs are drawn
   back to front, Softer flashes dims it, and the picture is bright, then smoky, then as it was.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/blast.js [mission ...] */
const { chromium } = require('playwright');
const HOME = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/ironveil/?unlock&nocine&q=' + (process.env.Q || 'low') + '&m=';
const want = process.argv.slice(2).length ? process.argv.slice(2) : ['bridge', 'radiomast'];
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  for (const id of want) { console.log(id);
    const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } }), p = await ctx.newPage(), errs = []; p.setDefaultTimeout(300000); p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 300)));
    await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(HOME + id); await p.waitForFunction(() => window.__ready); await p.evaluate(() => { window.requestAnimationFrame = () => 0; __mo.deploy(false); }); await p.waitForFunction(() => /intro|play/.test(MO.mission.state));
    const r = await p.evaluate(() => {
      const F = MO.fx, P = MO.player, EN = MO.enemies, ph = MO.phys, R = MO.R, G = F.puffs.geometry, at = (k) => G.attributes[k].array, out = {}; P.god = true;
      for (let i = 0; i < 120 && MO.mission.state !== 'play'; i++) __mo.step(5);
      // open ground, nobody about
      let B = null; for (let i = 0; i < 900; i++) { const x = P.pos.x + (Math.random() - 0.5) * 60, z = P.pos.z + (Math.random() - 0.5) * 60; let q = 12; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; let d = 0; while (d < 12 && ph.walkable(x + Math.sin(a) * d, z + Math.cos(a) * d)) d += 0.5; q = Math.min(q, d); } if (!B || q > B.q) B = { x: x, z: z, q: q }; }
      const still = () => { EN.clear(); EN.queue.length = 0; MO.squad.list.forEach((f) => { f.group.visible = false; f.alive = false; }); EN.extra.length = 0; __mo.tp(B.x, B.z + 5, 0); P.pitch = -0.04; P.vel.set(0, 0, 0); }; still(); __mo.step(60);
      const X = P.pos.x, Z = P.pos.z - 9, cv = document.createElement('canvas'); cv.width = 64; cv.height = 36; const c2 = cv.getContext('2d', { willReadFrequently: true });
      // the middle of the picture, as brightness
      const look = () => { R.render(MO.time, 0.033); c2.drawImage(document.getElementById('view'), 0, 0, 64, 36); const d = c2.getImageData(18, 6, 28, 16).data, o = []; for (let i = 0; i < d.length; i += 4) o.push(0.3 * d[i] + 0.6 * d[i + 1] + 0.1 * d[i + 2]); return o; };
      const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length, off = (a, b) => mean(a.map((v, i) => Math.abs(v - b[i])));
      const glow = () => { let m = 0; const A = at('iA'); for (let i = 0; i < F.puffN(); i++) m = Math.max(m, A[i * 4 + 3]); return m; };
      const lamp = () => { let m = 0; R.scene.traverse((o) => { if (o.isPointLight && o.userData.t > 0) m = Math.max(m, o.intensity); }); return m; };
      const jets = () => { let n = 0; const b = at('iB'); for (let i = 0; i < F.puffN(); i++) if (b[i * 4 + 3] > 0) n++; return n; };
      const one = (s, y) => { still(); __mo.step(5); const o = { s: s }, t0 = look(); F.explosion(X, y === undefined ? 0.3 : y, Z, s); __mo.step(1); const t1 = look(); o.puffs = F.puffN(); o.jets = jets(); o.lamp = +lamp().toFixed(1); o.flash = +(mean(t1) - mean(t0)).toFixed(1);
        let low = 9; const q = at('iPos'), A = at('iA'); for (let i = 0; i < F.puffN(); i++) low = Math.min(low, q[i * 3 + 1] - A[i * 4] / 2); o.foot = +low.toFixed(2);
        let t = 1 / 30; while (glow() > 0.3 && t < 9) { __mo.step(1); t += 1 / 30; } o.fire = +t.toFixed(2); while (t < 0.9) { __mo.step(1); t += 1 / 30; } o.lampOut = lamp() < 0.5 * o.lamp; o.smoke = +off(look(), t0).toFixed(1);
        while (F.puffN() && t < 30) { __mo.step(3); t += 0.1; } o.gone = +t.toFixed(1); return o; };
      out.nade = one(0.8); out.mortar = one(1); out.wagon = one(2.4); out.air = one(1, 7);
      MO.settings.flash = true; MO.applyFeel(); out.soft = one(0.8); MO.settings.flash = false; MO.applyFeel();
      // a barrage: fourteen at once
      for (let i = 0; i < 14; i++) F.explosion(X + (Math.random() - 0.5) * 14, 0.3, Z - Math.random() * 12, 0.8 + Math.random()); let most = 0, wrong = 0;
      for (let k = 0; k < 40; k++) { __mo.step(1); const n = F.puffN(), q = at('iPos'), m = R.camera.matrixWorldInverse.elements; most = Math.max(most, n); if (k % 8 === 3) { R.render(MO.time, 0.033); let was = -1e9; for (let i = 0; i < n; i++) { const d = m[2] * q[i * 3] + m[6] * q[i * 3 + 1] + m[10] * q[i * 3 + 2]; if (d < was - 0.75) wrong++; was = d; } } }
      out.barrage = { most: most, room: F.B.most[R.Q.name === 'low' ? 0 : 1], wrong: wrong, bad: [...at('iPos').subarray(0, F.puffN() * 3), ...at('iA').subarray(0, F.puffN() * 4)].filter((v) => !isFinite(v)).length }; out.errors = MO.errors; return out; });
    const n = r.nade, w = r.wagon;
    check(n.flash > 4 && n.fire < 0.3 && n.lampOut, 'a grenade: a flash, and the fire is out in under a third of a second', n);
    check(n.jets > 5 && n.foot < 0.4 && n.smoke > 1, 'earth thrown up in spikes, and smoke that starts at the ground'); check(n.gone > 2.5 && n.gone < 9, 'its smoke is gone in good time', n.gone);
    check(r.mortar.puffs >= n.puffs && r.mortar.fire < 0.4, 'a mortar bomb: the same, a little bigger', r.mortar);
    check(w.fire > 0.6 && w.fire < 2.6 && w.puffs > n.puffs && w.gone < 14, 'a fuel wagon: a fireball that burns for longer, and a column of smoke', w);
    check(r.air.jets === 0, 'up in the air: no earth', r.air); check(r.soft.lamp < 0.5 * n.lamp && r.soft.flash < 0.75 * n.flash, 'Softer flashes: it is dimmed', [r.soft.lamp, r.soft.flash]);
    check(r.barrage.most <= r.barrage.room && !r.barrage.bad && r.barrage.wrong === 0, 'fourteen at once: inside the pool, drawn back to front', r.barrage); check(!errs.length && !r.errors.length, 'no errors', errs.concat(r.errors)); await ctx.close(); }
  await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})();
