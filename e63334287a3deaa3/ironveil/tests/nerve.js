/* WWII: Frontline: men duck from rounds that pass close by, and run from a grenade (js/nerve.js). From this folder, with the site served:
     BASE=http://localhost:8765 node tests/nerve.js        (CHROME=/path/to/chrome) */
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8765';
let bad = 0; const check = (ok, name, x) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + name + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); });
  await p.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=crossroads'); await p.waitForFunction(() => window.__ready && MO.mission.state === 'title', null, { timeout: 240000, polling: 200 });
  await p.evaluate(() => __mo.deploy(false)); await p.waitForFunction(() => MO.mission.state !== 'title', null, { timeout: 60000, polling: 100 });
  await p.evaluate(() => { for (let i = 0; i < 120 && MO.mission.state !== 'play'; i++) __mo.step(5); MO.player.god = true;
    const EN = MO.enemies, P = MO.player, ph = MO.phys;
    /* the widest open ground near where you start: every man walks in a clear circle about it */
    let best = null; for (let i = 0; i < 4000 && !(best && best.r >= 14); i++) { const x = P.pos.x + (Math.random() - 0.5) * 60, z = P.pos.z + (Math.random() - 0.5) * 60; let r = 14; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; let q = 0; while (q < 14 && ph.walkable(x + Math.sin(a) * q, z + Math.cos(a) * q)) q += 0.5; r = Math.min(r, q); } if (!best || r > best.r) best = { x: x, z: z, r: r }; }
    window.N = { at: best, clear() { EN.clear(); EN.queue.length = 0; MO.squad.list.forEach((f) => { f.shootT = 99; f.x = P.pos.x; }); MO.actions.reset(); },
      step(n) { for (let i = 0; i < n; i++) { MO.squad.list.forEach((f) => { f.shootT = 99; }); __mo.step(1); } },
      you(d) { __mo.tp(best.x, best.z + d, 0); P.pitch = 0; P.vel.set(0, 0, 0); },
      man(k, x, z, o) { const s = EN.spawn(k, x, z, Object.assign({ face: 0, plain: true }, o)); s.nade = 0; return s; },
      fight(s) { s.state = 'combat'; s.first = false; s.seen = { x: P.pos.x, z: P.pos.z, t: MO.time }; s.fireT = 99; },
      /* a round past him, m metres off his middle at the height of his head */
      past(s, m, gun) { const C = MO.R.camera.position, y = (s.hy || s.y + 1.6) - 0.1, dx = s.x + m - C.x, dy = y - C.y, dz = s.z - C.z, l = Math.hypot(dx, dy, dz); MO.nerve.crack(C.x, C.y, C.z, { x: dx / l, y: dy / l, z: dz / l }, 80, null, gun); } }; });
  const at = await p.evaluate(() => N.at); console.log('open ground: ' + at.r + ' m round');

  // ---- near misses
  const G = { auto: { auto: true }, clip: { clip: true }, bolt: { bolt: true } };
  for (const [gun, most] of [['auto', 6], ['clip', 3], ['bolt', 2]]) { const r = await p.evaluate(([g, most]) => { N.clear(); N.you(12); const s = N.man('r', N.at.x, N.at.z - 4); N.step(3); N.fight(s); N.step(12); const o = { aim0: +s.aim.toFixed(2), duck0: +s.duck.toFixed(2), n: 0, h0: s.hy };
      while (!s.pinT && o.n < 20) { N.past(s, 0.5, g); o.n++; if (!s.pinT) N.step(g.auto ? 3 : g.clip ? 7 : 40); } o.hp = s.hp; N.step(8); o.aim = +s.aim.toFixed(2); o.duck = +s.duck.toFixed(2); o.drop = +(o.h0 - s.hy).toFixed(2); o.moves = Math.hypot(s.vx, s.vz) > 1.5;
      /* and he holds out afterwards, however many come */
      const t0 = MO.time; while (s.pinT > MO.time) N.step(1); o.up = 0; const u = MO.time; while (!(s.pinT > MO.time) && MO.time - u < 9) { N.past(s, 0.5, g); N.step(1); } o.up = +(MO.time - u).toFixed(1); return o; }, [G[gun], most]);
    check(r.n >= (gun === 'bolt' ? 1 : 2) && r.n <= most && r.aim < 0.45 && (r.duck > 0.5 || r.moves) && r.hp === 80, gun + ': ' + r.n + ' rounds half a metre past him, and he ' + (r.moves ? 'runs for cover' : 'ducks'), r);
    check(r.up >= 2 && r.up < 6, gun + ': then he holds out for ' + r.up + ' s, whatever you do', r); }
  const w = await p.evaluate(() => { const one = (m, setup) => { N.clear(); N.you(12); const s = N.man('r', N.at.x, N.at.z - 4); N.step(3); N.fight(s); if (setup) setup(s); N.step(6); for (let i = 0; i < 4; i++) { N.past(s, m, { bolt: true }); N.step(4); } return s.pinT > MO.time; };
    const o = { wide: one(1.6), unaware: one(0.5, (s) => { s.state = 'idle'; s.focus = null; }) }; N.clear(); N.you(12); const s = N.man('r', N.at.x, N.at.z - 4); N.step(2); N.fight(s); const C = MO.R.camera.position; MO.nerve.crack(C.x, C.y, C.z, { x: 0, y: 0, z: -1 }, 6, null, { bolt: true }); MO.nerve.crack(C.x, C.y, C.z, { x: 0, y: 0, z: -1 }, 6, null, { bolt: true }); o.wall = !!(s.pinT > MO.time);
    MO.nerve.crack(C.x, C.y, C.z, { x: 0, y: 0, z: 1 }, 60, null, { bolt: true }); o.behind = !!(s.pinT > MO.time); return o; });
  check(!w.wide && !w.wall && !w.behind, 'not from one 1.6 m wide, one stopped by a wall well short of him, or one the other way', w);
  const mg = await p.evaluate(() => { N.clear(); N.you(12); const s = N.man('r', N.at.x, N.at.z - 4, { mg: true, face: 0 }); N.step(3); N.fight(s); N.step(20); const o = { duck0: s.duck, hy0: s.hy }; for (let i = 0; i < 3; i++) { N.past(s, 0.4, { bolt: true }); N.step(1); } N.step(8); o.duck = s.duck; o.hy = s.hy; o.gun = s.mg && s.hold; o.moved = Math.hypot(s.x - N.at.x, s.z - N.at.z + 4); return o; });
  check(mg.duck > 0.5 && mg.gun && mg.moved < 0.3 && mg.hy < mg.hy0 - 0.05, 'a man on a machine gun ducks behind it and keeps it', mg);
  const real = await p.evaluate(() => { let n = 0; const f = MO.nerve.crack; MO.nerve.crack = function (a, b, c, v, len) { n++; N.len = len; return f.apply(this, arguments); }; N.clear(); N.you(12); const s = N.man('r', N.at.x + 0.75, N.at.z - 4); N.step(3); N.fight(s); MO.input.fire = true; N.step(2); MO.input.fire = false; N.step(2); MO.nerve.crack = f; return { n: n, len: N.len }; });
  check(real.n > 0 && real.len > 5, 'your gun tells them where its rounds went', real);

  // ---- grenades: five men round one that is about to go off, forty times over
  const nade = (war, on) => p.evaluate(([war, on]) => { const o = { men: 0, dead: 0, fled: 0, hurt: 0, near: 0 }, tick = MO.nerve.tick; if (!on) MO.nerve.tick = () => false;
    for (let k = 0; k < 30; k++) { N.clear(); N.you(13); const L = []; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + k, r = 1.2 + 0.75 * i, s = N.man('r', N.at.x + Math.sin(a) * r, N.at.z + Math.cos(a) * r, { face: Math.random() * 6.283 }); L.push(s); } N.step(2); if (war) L.forEach(N.fight);
      const g = MO.actions.launch(N.at.x, 1.2, N.at.z, 0, 0, 0, 2.1, false); let t = 0; while (g.on && t++ < 90) { L.forEach((s) => { s.fireT = 99; }); N.step(1); if (g.t > 0.05 && g.t < 0.12) L.forEach((s) => { const d = Math.hypot(s.x - g.p.x, s.z - g.p.z); if (d > 6.5) o.fled++; if (d < 4.5) o.near++; }); }
      N.step(1); L.forEach((s) => { o.men++; if (!s.alive) o.dead++; else if (s.hp < 80) o.hurt++; }); }
    MO.nerve.tick = tick; return o; }, [war, on]);
  const was = await nade(true, false), now = await nade(true, true), quiet = await nade(false, true), pc = (o, k) => Math.round(o[k] / o.men * 100) + '%';
  console.log('  five men within 4.2 m: as it was ' + pc(was, 'dead') + ' killed; in a fight ' + pc(now, 'dead') + ' killed, ' + pc(now, 'hurt') + ' hurt; not knowing about you ' + pc(quiet, 'dead') + ' killed, ' + pc(quiet, 'hurt') + ' hurt');
  check(was.dead / was.men > 0.4, 'the measure itself: it kills half of those who take no notice of it', was);
  check(now.dead / now.men > 0.18 && now.dead < was.dead * 0.85, 'in a fight a grenade still kills a good share of those round it, and others get out of its way', now);
  check(quiet.dead > now.dead * 1.15, 'and more of those who did not know about you', quiet);
  const mgn = await p.evaluate(() => { N.clear(); N.you(13); const s = N.man('r', N.at.x, N.at.z, { mg: true }); N.step(2); N.fight(s); const g = MO.actions.launch(N.at.x + 1.5, 1.2, N.at.z, 0, 0, 0, 1.6, false); let t = 0; while (g.on && t++ < 60) N.step(1); N.step(1); return { dead: !s.alive }; }); check(mgn.dead, 'a man on a machine gun does not leave it for one', mgn);
  const after = await p.evaluate(() => { const o = { stuck: 0, n: 0 }; for (let k = 0; k < 40 && o.n < 6; k++) { N.clear(); N.you(13); const s = N.man('s', N.at.x, N.at.z + 3); N.step(2); N.fight(s); const g = MO.actions.launch(N.at.x, 1.2, N.at.z, 0, 0, 0, 2.1, false); let t = 0; while (g.on && t++ < 90) N.step(1); if (!s.alive) continue; o.n++; N.step(45); if (s.run || (s.quick || 1) !== 1 || s.downT < 0 && s.duck > 0.8 && !s.cover) o.stuck++; } return o; });
  check(after.n > 2 && !after.stuck, 'a second and a half later those who got away are back in the fight', after);
  const e = await p.evaluate(() => MO.errors.slice(0, 3)); check(!errs.length && !e.length, 'no script errors', errs.concat(e)); await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
