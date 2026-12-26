/* WWII: Frontline: who a grenade can hurt. A soldier upstairs is killed by the one that lands beside him and not touched by the one in the street under him; lying down behind something low keeps it off you, standing up behind it doesn't.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/cover.js */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
/* where men stand up high: x, z, how high */
const UP = { clocktower: [[0.4, -9.6, 13]], chateau: [[-10.8, -15, 4.4], [10.8, -15, 4.4], [40, -27, 3]] };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const errs = [];
  for (const m of ['clocktower', 'chateau', 'crossroads']) {
    const p = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); });
    await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=' + m); await p.waitForFunction(() => window.__ready && MO.mission.state === 'title', null, { timeout: 300000 });
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; MO.R.render = () => {}; __mo.deploy(false); });
    await p.waitForFunction(() => { __mo.step(20); return __mo.state() === 'play'; }, null, { timeout: 60000 });
    await p.evaluate(() => { MO.enemies.clear(); MO.enemies.queue.length = 0; MO.actions.reset(); MO.squad && MO.squad.list.forEach((f) => { f.x += 500; });
      window.bang = (x, y, z, foe) => { MO.actions.launch(x, y, z, 0, 0, 0, 0.03, !!foe); __mo.step(2); }; });
    for (const [x, z, y] of UP[m] || []) {
      const r = await p.evaluate(([x, z, y]) => { const go = (gy) => { MO.enemies.clear(); const s = MO.enemies.spawn('r', x, z, { face: 0, perch: y }), h = s.hp; bang(x + 1.2, gy + 0.1, z); return [h, Math.round(s.hp), s.alive]; }; const out = { on: go(y), under: go(0) }; MO.enemies.clear(); return out; }, [x, z, y]);
      check(!r.on[2], m + ': a man ' + y + ' m up is killed by one at his feet', r.on);
      check(r.under[2] && r.under[1] === r.under[0], m + ': and not touched by one on the ground under him', r.under);
    }
    if (m !== 'crossroads') { await p.close(); continue; }
    /* everything that hides you when you lie down but not your chest when you stand: you on one side of it, the grenade 2 m off on the other */
    const r = await p.evaluate(() => { const F = MO.phys, P = MO.player, n = { places: 0, stand: 0, lie: 0, seen: 0 }, D = P.damage; let hurt = 0; P.damage = () => { hurt++; };
      for (const b of F.boxes.slice()) { if (b.dead || b.thin || b.soft || b.minY > 0.1 || b.maxY < 0.45 || b.maxY > 1.05) continue; const wx = b.maxX - b.minX, wz = b.maxZ - b.minZ; if (Math.max(wx, wz) < 1) continue;
        const X = wx < wz, cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2, h = Math.min(wx, wz) / 2;
        for (const s of [1, -1]) { const at = (d) => X ? [cx + s * d, cz] : [cx, cz + s * d], me = at(h + 0.5), it = at(-h - 2); if (!F.walkable(me[0], me[1]) || !F.walkable(it[0], it[1]) || n.places >= 24) continue;
          if (F.los(it[0], 0.55, it[1], me[0], 0.42, me[1]) || !F.los(it[0], 0.55, it[1], me[0], 1, me[1])) continue; n.places++;
          for (const lie of [0, 1]) { P.pos.set(me[0], 0, me[1]); hurt = 0; P.proneK = lie; P.crouchK = 0; Object.defineProperty(P, 'proneK', { get: () => lie, set: () => {}, configurable: true }); bang(it[0], 0.1, it[1], true); delete P.proneK; P.proneK = 0; if (hurt) n[lie ? 'lie' : 'stand']++; } } }
      /* and with nothing between you, lying down is no help */
      P.pos.set(0, 0, 30); hurt = 0; Object.defineProperty(P, 'proneK', { get: () => 1, set: () => {}, configurable: true }); for (const a of [0, 1.57, 3.14, 4.71]) { const x = P.pos.x + Math.sin(a) * 2, z = P.pos.z + Math.cos(a) * 2; if (F.los(x, 0.55, z, P.pos.x, 0.42, P.pos.z)) { n.open = (n.open || 0) + 1; bang(x, 0.1, z, true); } } n.openHurt = hurt; delete P.proneK; P.proneK = 0; P.damage = D; return n; });
    check(r.places >= 8, 'low things to lie behind', r.places);
    check(r.lie === 0, 'lying behind them, a grenade on the other side never reaches you', r.lie + ' of ' + r.places);
    check(r.stand >= r.places - 2, 'standing up behind them, it does', r.stand + ' of ' + r.places);
    check(r.open >= 2 && r.openHurt === r.open, 'lying in the open, every one does', r.openHurt + ' of ' + r.open);
    await p.close();
  }
  check(!errs.length, 'no errors', errs); await browser.close(); console.log(failed ? failed + ' FAILED' : 'all fine'); process.exit(failed ? 1 : 0);
})();
