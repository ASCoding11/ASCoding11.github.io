/* WWII: Frontline: the tank sees whoever stands in front of its gun, and its first shell at a place is a warning. It bursts near you, never on you, also with a wall at your back; the ones after it, if you stay, come closer.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/tank.js */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); });
  await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await p.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=crossroads'); await p.waitForFunction(() => window.__ready && MO.mission.state === 'title', null, { timeout: 300000 });
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; MO.R.render = () => {}; __mo.deploy(false); });
  await p.waitForFunction(() => { __mo.step(20); return __mo.state() === 'play'; }, null, { timeout: 60000 });
  /* nothing of the map between its hatch and you (its own boxes don't count) */
  await p.evaluate(() => { window.open = (tk, x, y, z) => { for (const b of tk.box) b.dead = true; const ok = MO.phys.los(tk.x, 2.69, tk.z, x, y + 1.02, z); for (const b of tk.box) b.dead = false; return ok; }; });
  /* you stand straight ahead of a parked tank, 6 to 40 m off: does it see you? */
  const front = await p.evaluate(() => { const tk = MO.tanks.list[0], out = []; MO.player.god = true; MO.enemies.clear(); MO.enemies.queue.length = 0; tk.place(); __mo.step(5);
    for (let r = 6; r <= 40; r += 4) { const x = tk.x + Math.sin(tk.h) * r, z = tk.z + Math.cos(tk.h) * r, y = MO.phys.floor(x, 1.5, z, 0.3); if (y > 1 || !open(tk, x, y, z)) continue;
      let n = 0; for (let i = 0; i < 40; i++) { __mo.tp(x, z, 0); __mo.step(1); if (tk.sees) n++; } out.push([r, n > 20]); } return out; });
  check(front.length >= 4 && front.every((q) => q[1]), 'it sees you in front of its gun (m, seen)', front);
  /* the tank parked in the lane, you at a place it can see. Its gun is loaded again and again; `keep` = you stay, else each shell counts as the first at a new place */
  const shots = (diff, keep, n) => p.evaluate(([diff, keep, n]) => {
    MO.settings.diff = diff; MO.applyDiff(); MO.enemies.clear(); MO.enemies.queue.length = 0; MO.player.god = true;
    const tk = MO.tanks.list[0], P = MO.player, out = []; let spots = 0; tk.place();
    window.cost = []; const hurt = window.hurt0 = window.hurt0 || P.damage; P.damage = (n, x, z, how) => { if (how === 'tank' && Math.hypot(tk.kx - P.pos.x, tk.kz - P.pos.z) < 0.3) cost.push(Math.round(n * MO.hurtK)); return hurt(n, x, z, how); };      // what each burst takes (not one still aimed at the last place you were put)
    for (let ring = 12; ring <= 40 && spots < 14; ring += 7) for (let k = 0; k < 24 && spots < 14; k++) {
      const a = k / 24 * Math.PI * 2, x = tk.x + Math.sin(a) * ring, z = tk.z + Math.cos(a) * ring, y = MO.phys.floor(x, 1.5, z, 0.3);
      if (y > 1 || MO.phys.blocked && MO.phys.blocked(x, z) || !open(tk, x, y, z)) continue;
      const at = []; tk.n = 0; tk.lx = tk.lz = 1e9; tk.shells.length = 0;
      tk.shells.push = (s) => { at.push(+Math.hypot(s.x - tk.kx, s.z - tk.kz).toFixed(2)); return Array.prototype.push.call(tk.shells, s); };      // noted as it is fired: up close it lands within the same step
      for (let i = 0; i < 900 && at.length < n; i++) { __mo.tp(x, z, 0); tk.reload = 0; tk.spot = 99; if (!keep) { tk.n = 0; } __mo.step(1); }
      delete tk.shells.push; if (at.length < n) continue; spots++; out.push(at); }
    return out; }, [diff, keep, n]);
  const mid = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
  const first = {};
  for (const diff of ['regular', 'veteran', 'recruit']) { const s = await shots(diff, false, 25), all = s.flat(), c = first[diff] = await p.evaluate(() => cost);
    console.log(diff + ': a first shell takes ' + mid(c) + ' of 100 health as a rule, ' + Math.max(...c) + ' at worst, ' + c.filter((n) => n > 60).length + ' of ' + c.length + ' over 60');
    check(s.length >= 5, diff + ': the tank fires at you at enough places', [s.length, all.length]);
    check(all.length && Math.min(...all) >= 2.55, diff + ': no first shell bursts on you (nearest, m)', all.length && Math.min(...all));
    check(all.length && mid(all) < 5.6 / (diff === 'recruit' ? 0.6 : 1), diff + ': but it still comes close (the middle shot, m; one that just misses can fly on past you)', all.length && mid(all)); }
  check(Math.max(...first.veteran) <= 66 && mid(first.veteran) <= mid(first.regular) + 6, 'on Veteran the warning is a warning too: it takes no more than on Regular (worst, middle, Regular\'s middle)', [Math.max(...first.veteran), mid(first.veteran), mid(first.regular)]);
  const st = await shots('regular', true, 5), late = st.flatMap((a) => [a[3], a[4]]);
  check(st.length >= 5 && mid(late) <= 1.1, 'stay where you are and the fourth and fifth land on you (the middle shot, m)', late.length && mid(late));
  check(!errs.length, 'no page errors', errs.slice(0, 3));
  console.log(failed ? failed + ' FAILED' : 'all good'); await browser.close(); process.exit(failed ? 1 : 0);
})();
