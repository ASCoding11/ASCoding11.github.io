/* WWII: Frontline: the officers, grenadiers and runners (js/jobs.js). From this folder, with the site served:
     BASE=http://localhost:8765 node tests/jobs.js        (CHROME=/path/to/chrome, SHOTS=folder for pictures) */
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8765';
let bad = 0; const check = (ok, name, x) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + name + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 1000, height: 562 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); });
  const go = async (m) => { await p.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=' + m); await p.waitForFunction(() => window.__ready && MO.mission.state === 'title', null, { timeout: 240000 }); await p.evaluate(() => __mo.deploy(false)); await p.waitForFunction(() => MO.mission.state === 'intro', null, { timeout: 240000 });
    await p.evaluate(() => { for (let i = 0; i < 60 && MO.mission.state !== 'play'; i++) __mo.step(5); MO.player.god = true; }); };
  const SHOT = async (n) => { if (process.env.SHOTS) { await p.waitForTimeout(500); await p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' }); } };
  await go('crossroads');
  const mix = await p.evaluate(() => { const EN = MO.enemies, P = MO.player, o = { hp: [] }; EN.clear(); for (let i = 0; i < 12; i++) { EN.spawn('r', P.pos.x + 30, P.pos.z + i); EN.spawn('s', P.pos.x + 32, P.pos.z + i); }
    const by = (j) => EN.list.filter((s) => s.job === j); o.nade = by('nade').length; o.officer = by('officer').length; o.throwers = EN.list.filter((s) => s.nade > 0 && s.job !== 'nade').length; o.caps = EN.list.filter((s) => !!s.capM !== (s.job === 'officer')).length;
    const plain = EN.list.find((s) => s.kind === 'r' && !s.job), pl2 = EN.list.find((s) => s.kind === 's' && !s.job); o.hp = [by('nade')[0].hp === plain.hp, by('officer')[0].hp === pl2.hp]; const mg = EN.spawn('r', P.pos.x + 30, P.pos.z, { mg: true }); o.mg = mg.job; return o; });
  check(mix.nade === 2 && mix.officer === 1, 'at most two grenadiers and one officer alive at once', mix); check(mix.throwers === 0, 'nobody else carries a grenade'); check(mix.caps === 0, 'the officer has a cap and nobody else has'); check(mix.hp[0] && mix.hp[1] && !mix.mg, 'they are no harder to bring down, and a machine-gunner has no job', mix);
  const f = await p.evaluate(() => { const EN = MO.enemies, P = MO.player, o = {}; EN.clear(); MO.hud.setMarks([]); const at = (k, a, d) => { const s = EN.spawn(k, P.pos.x - Math.sin(P.yaw + a) * d, P.pos.z - Math.cos(P.yaw + a) * d, { face: P.yaw }); s.think = 1e9; s.job = ''; s.nade = 0; return s; };
    const r = at('r', 0.2, 6), n = at('r', 0.02, 6), c = at('s', -0.24, 6); n.job = 'nade'; n.nade = 2; n.seen = { x: P.pos.x, z: P.pos.z, t: MO.time }; if (!c.capM) MO.jobs.cap(c); c.job = 'officer'; o.first = MO.jobs.wind(n); window.J = [r, n, c]; __mo.step(25); o.up = n.windT > 0 && n.nadeM.visible; return o; });
  await SHOT('jobs-three'); check(f.first === false && f.up, 'the grenadier holds it up before he throws', f);
  const d = await p.evaluate(() => { const [r, n, c] = J, o = {}; const live = () => MO.actions.nades.filter((q) => q.on && q.foe); const was = live().length; n.hit(999, true, 0, 1, true, {}); o.drop = live().length - was; const g = live().pop(); o.far = g ? Math.hypot(g.p.x - n.x, g.p.z - n.z) : 9; r.state = 'combat'; c.hit(999, true, 0, 1, true, {}); o.daze = r.dazeT - MO.time; __mo.step(30); o.duck = r.crouch > 0.9 && r.aim < 0.2; return o; });
  check(d.drop === 1 && d.far < 1, 'hit while he holds it, he drops it at his feet', d); check(d.daze > 3 && d.daze < 6 && d.duck, 'the officer down, the men near him duck and hold their fire', d);
  for (const m of ['railyard', 'battery', 'chateau']) for (const stop of [false, true]) { await go(m);
    const o = await p.evaluate((stop) => { const EN = MO.enemies, P = MO.player, near = EN.list.filter((s) => s.alive && !s.mg).sort((a, c) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(c.x - P.pos.x, c.z - P.pos.z))[0]; EN.shout(near.x, near.z, 3, P.pos.x, P.pos.z); __mo.step(4);
      const r = MO.jobs.running(), o = { run: !!r, before: EN.queue.length, shots: 0 }; if (!r) return o; if (stop) { r.hit(999, true, 0, 1, true, {}); __mo.step(300); } else { let t = 0; while (MO.jobs.running() && t < 3000) { __mo.step(20); t += 20; } o.secs = t / 60; } o.after = EN.queue.length + EN.list.filter((s) => s.alive && s.state === 'combat').length; o.queue = EN.queue.length; return o; }, stop);
    if (stop) check(o.run && o.before === 0 && o.queue === 0, m + ': the runner stopped, no help comes', o); else check(o.run && o.before === 0 && o.after >= 3 && o.secs < 46, m + ': he gets there, and help comes after he does (' + o.secs + ' s)', o); }
  check(!errs.length, 'no script errors', errs); await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
