/* WWII: Frontline: The Crossroads while its second tank is still on the road. It takes over half a minute, and the two riflemen who come ahead
   of it were beaten in ten seconds, so there was nothing left to do but wait. Two more come once those two are down, and never on top of them.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/lull.js */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  for (const quick of [true, false]) {
    const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=crossroads'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; MO.R.render = () => {}; __mo.deploy(false); }); await p.waitForFunction(() => MO.mission.state !== 'title', null, { timeout: 60000 });
    const r = await p.evaluate((quick) => {
      const EN = MO.enemies, st = MO.mission.state_(), said = [], say = MO.mission.say; MO.mission.say = function (who, line) { said.push(line); return say.apply(this, arguments); };
      const down = () => EN.list.forEach((s) => { s.alive = false; });
      __mo.step(10); down(); EN.queue.length = 0; __mo.tp(-26, -40, 0); st.phase = 'hold'; st.t = 79.9;
      const out = { came: [], most: 0, park: 0 }; let seen = new Set(), t = 0;
      const tank = () => MO.level.targets[1];
      for (; t < 60; t += 0.25) {
        MO.player.hp = MO.player.cap; __mo.step(15); if (st.phase !== 'tank2') { down(); EN.queue.length = 0; if (t > 3) break; continue; }
        if (tank().tank.state !== 'drive' && st.t > 2) { out.park = +st.t.toFixed(1); break; }
        const men = EN.list.filter((s) => s.alive); for (const s of men) if (!seen.has(s)) { seen.add(s); s.born = st.t; out.came.push(+st.t.toFixed(1)); }
        out.most = Math.max(out.most, men.length + EN.queue.length);
        for (const s of men) if (quick) { if (st.t - s.born > 5) s.alive = false; } else s.hp = 999;      // (a quick player beats each man five seconds after he comes, a slow one never does)
      }
      out.said = said.filter((l) => /Two more in the west field/.test(l)).length; return out;
    }, quick);
    console.log(quick ? 'the first two are beaten' : 'the first two are still there', JSON.stringify(r));
    check(r.park > 25, 'the tank is on the road for more than 25 s', r.park);
    if (quick) {
      check(r.came.length === 4, 'four riflemen come ahead of it, two and two', r.came);
      check(r.came.length === 4 && r.came[2] > 10 && r.came[3] < 26, 'the second two set off in the middle of the wait', r.came.slice(2)); check(r.said === 1, 'and you are told, once', r.said);
    } else check(r.came.length === 2 && !r.said, 'nobody is sent on top of them', r.came);
    check(r.most <= 2, 'never more than two at a time', r.most); check(!errs.length, 'no errors', errs); await p.close();
  }
  await browser.close(); console.log(failed ? failed + ' FAILED' : 'all fine'); process.exit(failed ? 1 : 0);
})();
