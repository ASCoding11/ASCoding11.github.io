/* WWII: Frontline: down to your last magazine, the box of ammunition shows itself: its marker lights up and a notice says once how far it is; with nothing left in
   either gun the click says so too. With full pouches it is as faint as before, with no box about nothing is said, and Warzone has none of it.
   About 20 seconds, at a computer's size.   BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/ammo.js [picture.jpg] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/ironveil/'; let failed = 0;
const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  // every mission's box is marked as one
  const dir = path.join(__dirname, '../js/maps'), boxes = fs.readdirSync(dir).map((f) => [f, (fs.readFileSync(path.join(dir, f), 'utf8').match(/label: MO\.T\('Ammunition'\)[^}]{0,60}/g) || [])]).filter((b) => b[1].length);
  check(boxes.length >= 6 && boxes.every((b) => b[1].every((m) => /ammo: true/.test(m))), 'every box of ammunition in the missions is one the game can point at', boxes.map((b) => b[0]));
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.setDefaultTimeout(240000); p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.goto(BASE + '?q=' + (process.argv[2] ? 'high' : 'low') + '&unlock&nocine&m=bridge&guns=0,1');
  await p.waitForFunction(() => window.__ready, null, { polling: 300 }); await p.evaluate(() => { window.requestAnimationFrame = () => 0; __mo.deploy(false); }); await p.waitForFunction(() => /intro|play/.test(MO.mission.state), null, { polling: 100 });
  const r = await p.evaluate(() => {
    for (let i = 0; i < 120 && MO.mission.state !== 'play'; i++) __mo.step(5); const W = MO.weapon, P = MO.player, st = MO.mission.state_(), o = {}, says = []; P.god = true; MO.enemies.clear(); MO.mission.update = () => {};
    const msg = MO.hud.msg; MO.hud.msg = (t) => { says.push(t); msg(t); };
    const box = MO.missions.current.marks(MO.mission).find((m) => m.ammo), at = (d) => { __mo.tp(box.x - 1, box.z + d, 0); }, mark = () => { const e = [...document.querySelectorAll('.h-mark')].find((q) => q.firstChild.textContent === MO.T('Ammunition')); return { want: e.classList.contains('want'), op: +e.style.opacity, on: e.style.display !== 'none', col: getComputedStyle(e).color }; };
    const run = (phase, am, res, d, n) => { st.phase = phase; at(d); W.ammo = am; W.reserve = res; says.length = 0; __mo.step(n || 30); return { m: mark(), says: says.slice() }; };
    __mo.step(120); o.far = Math.round(Math.hypot(1, 12)); o.full = run(1, 30, 150, 12); o.low = run(1, 20, 0, 12); o.again = run(1, 9, 0, 12, 150); o.none = run(0, 9, 0, 12); o.filled = run(1, 30, 150, 12); __mo.step(100); o.second = run(1, 5, 10, 12);
    // both guns dry, and the trigger pulled
    const dry = (phase) => { __mo.step(100); for (const k of [1, 0]) { W.swap(k); __mo.step(40); W.ammo = 0; W.reserve = 0; } st.phase = phase; at(12); says.length = 0; for (let i = 0; i < 4; i++) { MO.input.fire = true; W.update(1 / 60); MO.input.fire = false; W.update(1 / 60); } return says.slice(); };
    o.dry = dry(1); __mo.step(150); o.dryNone = dry(0);
    st.phase = 1; W.ammo = 14; W.reserve = 0; at(9); __mo.step(8); MO.R.render(MO.time, 0.033); o.errs = MO.errors.slice(0, 3); return o; });
  if (process.argv[2]) await p.screenshot({ path: process.argv[2], type: 'jpeg', quality: 90 });
  check(!r.full.m.want && r.full.m.on && !r.full.says.length, 'full pouches: the box is as faint as before and nothing is said', r.full);
  check(r.low.m.want && r.low.m.op > r.full.m.op && r.low.m.col !== r.full.m.col && r.low.says.length === 1 && r.low.says[0].includes(' ' + r.far + ' m'), 'down to the last magazine: its marker lights up, and a notice says how far it is', r.low);
  check(r.again.m.want && !r.again.says.length, 'and only once', r.again.says); check(!r.none.m.want && !r.none.says.length, 'no box about: nothing', r.none);
  check(!r.filled.m.want && r.second.m.want && r.second.says.length === 1, 'filled up, it is faint again, and the next time it says so again', r.second.says);
  check(r.dry.length === 1 && /box/.test(r.dry[0]) && r.dry[0].includes(' ' + r.far + ' m'), 'nothing in either gun: the click says where the box is', r.dry); check(r.dryNone.length === 1 && /fallen/.test(r.dryNone[0]), 'and where there is none, that the fallen leave some', r.dryNone);
  const es = await p.evaluate(() => { BackRoomLang.set('es'); return ['Low on ammunition. There is a box {n} m away.', 'Out of ammunition. There is a box {n} m away.'].map((t) => MO.T(t, { n: 7 })); }); check(es.every((t) => /caja a 7 m/.test(t)), 'in Spanish too', es);
  check(!errs.length && !r.errs.length, 'no errors', [...errs, ...r.errs]); await b.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('  FAIL ' + e.message); process.exit(1); });
