/* WWII: Frontline: the red "Enemy attack" marker while you hold The Bridge and The Crossroads. It is there only while an attack is on, it has
   no distance, and every man of the attack comes in on that side. On a computer's size; the attacks are started by hand and stepped.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/attacks.js */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
/* each part of a hold: what it is called, how it is set up, where you stand, which way the marker should be (compass degrees), or null for none */
const PARTS = {
  bridge: [
    ['between attacks', (st) => { st.phase = 1; st.beaten = 0; st.waveOn = false; st.lull = 1e9; st.a = st.b = true; }, [11.6, 1.2], null],
    ['the first attack', (st) => { st.lull = 0; }, [11.6, 1.2], 270],
    ['once it is beaten', (st) => { MO.enemies.queue.length = 0; MO.enemies.list.forEach((s) => { s.alive = false; }); }, [11.6, 1.2], null],
    ['the second attack', (st) => { st.lull = 0; }, [11.6, 1.2], 270]],
  crossroads: [
    ['on the way to the barricade', (st) => { st.t = 0; }, [0, -6], null],
    ['the first attack', (st) => { st.t = 46; }, [0, 8.5], 180],
    ['the breath before the second', (st) => { MO.enemies.queue.length = 0; st.phase = 'w2'; st.sent = 0; st.t = 0; }, [0, 8.5], null],
    ['the second attack', (st) => { st.t = 9; }, [0, 8.5], 90],
    ['falling back to the farm', (st) => { MO.enemies.queue.length = 0; st.phase = 'fall'; }, [0, -10], null],
    ['the attack on the farm', (st) => { MO.enemies.queue.length = 0; }, [-26, -30], 293]] };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  for (const id of Object.keys(PARTS)) {
    const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=' + id); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
    await p.evaluate(() => { MO.R.render = () => {}; __mo.deploy(false); }); await p.waitForFunction(() => MO.mission.state !== 'title', null, { timeout: 60000 });
    console.log(id);
    for (const [name, set, at, want] of PARTS[id]) {
      const r = await p.evaluate(({ f, at, want }) => {
        const st = MO.mission.state_(), P = MO.player, EN = MO.enemies, yaw = ((want === null ? 0 : want) * Math.PI) / 180, came = [];
        const bearing = (x, z) => (Math.atan2(x - at[0], -(z - at[1])) * 180 / Math.PI + 360) % 360, off = (a, b) => Math.abs((a - b + 540) % 360 - 180);
        __mo.tp(at[0], at[1], -yaw); (0, eval)('(' + f + ')')(st); const was = new Set(EN.list);
        for (let i = 0; i < (want === null ? 6 : 1500); i++) { P.hp = 100; __mo.step(1); for (const s of EN.list) if (!was.has(s)) { was.add(s); came.push(Math.round(bearing(s.x, s.z))); }
          if (i === 5) __mo.tp(at[0], at[1], -yaw); if (want !== null && i > 20 && !EN.queue.length) break; }
        P.hp = 100; __mo.tp(at[0], at[1], -yaw); __mo.step(2);
        const on = [...document.querySelectorAll('.h-mark.foe')].filter((d) => getComputedStyle(d).display !== 'none').map((d) => { const b = d.getBoundingClientRect(); return { t: d.querySelector('b').textContent, d: d.querySelector('span').textContent, x: Math.round(b.x + b.width / 2) }; });
        return { on: on, came: came, off: want === null ? 0 : came.map((a) => Math.round(off(a, want))), phase: st.phase };
      }, { f: set.toString(), at, want });
      if (want === null) { check(r.on.length === 0, name + ': no marker', r.on.length ? r : undefined); continue; }
      check(r.on.length === 1 && r.on[0].t === 'Enemy attack' && r.on[0].d === '', name + ': one marker, with no distance', r.on);
      check(r.on.length === 1 && Math.abs(r.on[0].x - 720) < 130, '  it is on the side you were told');
      check(r.came.length > 0 && Math.max(...r.off) <= 62, '  every man comes in on that side (degrees off)', r.off);
    }
    check(!errs.length, 'no page errors', errs.length ? errs : undefined); await p.close();
  }
  await browser.close(); console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0);
})();
