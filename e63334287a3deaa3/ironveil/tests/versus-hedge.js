// Pressed against a hedge on The Crossroads, at a computer's size: real leaves fill the screen, not a black wall, and nobody tells you to slide while you push at it.
// CHROME=<chrome> NODE_PATH=$(npm root -g) BASE=http://localhost:8123 node versus-hedge.js   (SHOTS=<folder> keeps the pictures)
const { chromium } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8123', SHOTS = process.env.SHOTS;
let bad = 0; const check = (ok, what, got) => { console.log((ok ? '  ok    ' : '  FAIL  ') + what + (ok ? '' : '  got: ' + JSON.stringify(got))); if (!ok) bad++; };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } })).newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message.slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error' && /shader|THREE|line is missing/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.addInitScript(() => localStorage.setItem('ironveil:terms', '1'));
  await p.goto(BASE + '/e63334287a3deaa3/warzone/?map=crossroads'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await p.waitForTimeout(800); await p.click('#mp-go'); await p.waitForFunction(() => !document.getElementById('mp-room').hidden, null, { timeout: 30000 });
  await p.click('#mp-start'); await p.waitForFunction(() => MO.mp.state === 'match' && MO.player.alive && !MO.R.hideWeapon, null, { timeout: 60000 });
  await p.evaluate(() => { MO.player.damage = () => {}; });      // a stray shot would put up a hint of its own
  // put down at a spot facing a way, running flat out: nobody can hurt you, and no one is near enough to count as a fight
  const runAt = (x, z, yaw, s, back) => p.evaluate(async ([x, z, yaw, s, back]) => {
    const P = MO.player; P.pos.x = x; P.pos.z = z; P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0;
    MO.hud.resetHints(); MO.save.hintsSeen = {}; for (const id of ['hurt', 'cap', 'move', 'aim', 'reload', 'melee', 'stealth', 'nade', 'sprint', 'map', 'swap']) MO.save.hintsSeen[id] = 1; MO.hud.show(true);      // (every other tip is learnt already, so none stands in this one's way)
    const hint = document.getElementById('h-hint'), seen = []; let fast = 0, n = 0;
    for (const code of ['KeyW', 'ShiftLeft']) window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code === 'KeyW' ? 'w' : 'Shift', shiftKey: true }));
    const draw = MO.R.render; MO.R.render = () => {};      // (stepped on the game's own clock with the picture off: without a graphics card the page draws three a second)
    for (; n < s * 30; n++) {
      P.yaw = yaw; P.pitch = 0; P.hp = 100; if (back && Math.hypot(P.pos.x - x, P.pos.z - z) > back) { P.pos.x = x; P.pos.z = z; }
      for (const e of MO.enemies.list) { e.state = 'idle'; e.hp = 1e9; if (Math.hypot(e.x - P.pos.x, e.z - P.pos.z) < 30) { e.x = 60; e.z = -60; } }
      window.__mo.step(1); if (P.sprintK > 0.8) fast++; if (hint.classList.contains('on') && !seen.includes(hint.textContent)) seen.push(hint.textContent);
      if (n % 30 === 29) await new Promise((r) => setTimeout(r)); }
    MO.R.render = draw;
    const o = { seen, fast: +(fast / 30).toFixed(1), x: +P.pos.x.toFixed(2), z: +P.pos.z.toFixed(2) };
    for (const code of ['KeyW', 'ShiftLeft']) window.dispatchEvent(new KeyboardEvent('keyup', { code, key: code === 'KeyW' ? 'w' : 'Shift' }));
    return o;
  }, [x, z, yaw, s, back || 0]);
  // how dark the picture is beside the gun: its middle brightness, and the share of it that is as good as black (0 to 255).
  // It depends on which leaf is in front of you, so look from four places a step apart along the hedge: the blackest counts, and the brightest.
  const look = async (name) => { await p.waitForTimeout(600); if (SHOTS) await p.screenshot({ path: SHOTS + '/' + name + '.jpg', type: 'jpeg', quality: 75 });
    const png = (await p.screenshot({ clip: { x: 220, y: 130, width: 560, height: 360 } })).toString('base64');
    return p.evaluate(async (png) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data, l = []; for (let k = 0; k < d.length; k += 16) l.push(0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2]); l.sort((a, b) => a - b);
      return { mid: Math.round(l[l.length >> 1]), black: +(l.filter((v) => v < 24).length / l.length).toFixed(2), bright: Math.round(l[Math.floor(l.length * 0.95)]) }; }, png); };
  for (const [name, x, z, yaw] of [['west', -46, 20, 1.5708], ['south', -38, 49.5, 0]]) {
    const r = await runAt(x, z, yaw, 6), L = [];
    for (let i = 0; i < 4; i++) { await p.evaluate(([x, z, yaw]) => { clearInterval(window.__hold); window.__hold = setInterval(() => { const P = MO.player; P.pos.x = x; P.pos.z = z; P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.hp = 100; for (const e of MO.enemies.list) { e.x = 60; e.z = -60; } }, 20); }, [yaw ? r.x : r.x + i * 0.7, yaw ? r.z + i * 0.7 : r.z, yaw]);
      L.push(await look(name + i)); }
    await p.evaluate(() => clearInterval(window.__hold));
    const d = { black: Math.max(...L.map((q) => q.black)), bright: Math.max(...L.map((q) => q.bright)) }; console.log('        ' + name, JSON.stringify(r), JSON.stringify(L));
    check(Math.hypot(r.x - x, r.z - z) < 4.5 && r.fast > 2, 'you run at the hedge and it stops you (' + name + ')', r);
    check(!r.seen.some((t) => /slide/i.test(t)), 'pushing at it, nobody says you could slide (' + name + ')', r.seen);
    check(d.black < 0.5, 'what you see is leaves, not a black wall (' + name + ')', d);
    check(d.bright < 190, 'and they do not glare (' + name + ')', d); }
  // and the hint is still there for a real run, away from the hedge (put back every 4 m, so nothing gets in the way)
  const o = await runAt(-46, 20, -1.5708, 9, 4); console.log('        open', JSON.stringify(o));
  check(o.seen.some((t) => /slide/i.test(t)), 'running across the open, you are told you can slide', o);
  check(!errs.length, 'no errors on the page', errs); await b.close(); console.log(bad ? bad + ' wrong' : 'all fine'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(e.message.slice(0, 300)); process.exit(1); });
