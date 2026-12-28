/* WWII: Frontline: how your own men look after themselves and choose whom to shoot (js/squad.js), and what an enemy does
   when he is badly hurt or has no line to you (js/enemy.js). Campaign only. From this folder, with the site served:
     BASE=http://localhost:8765 node tests/squad.js        (CHROME=/path/to/chrome) */
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8765';
let bad = 0; const check = (ok, name, x) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + name + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); Element.prototype.requestPointerLock = () => {}; });
  await p.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=crossroads'); await p.waitForFunction(() => window.__ready && MO.mission.state === 'title', null, { timeout: 240000, polling: 200 });
  await p.evaluate(() => __mo.deploy(false)); await p.waitForFunction(() => MO.mission.state !== 'title', null, { timeout: 60000, polling: 100 });
  await p.evaluate(() => { for (let i = 0; i < 120 && MO.mission.state !== 'play'; i++) __mo.step(5); MO.player.god = true;
    const EN = MO.enemies, P = MO.player, ph = MO.phys;
    MO.mission.update = () => {};      // (no waves from the mission itself: each check sets out its own men)
    /* the widest open ground near where you start: each check builds its own walls on it */
    let best = null; for (let i = 0; i < 20000 && !(best && best.r >= 14); i++) { const x = (Math.random() - 0.5) * 170, z = (Math.random() - 0.5) * 170; let r = 14; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; let q = 0; while (q < 14 && ph.walkable(x + Math.sin(a) * q, z + Math.cos(a) * q)) q += 0.5; r = Math.min(r, q); } if (!best || r > best.r) best = { x: x, z: z, r: r }; }
    const walls = [], y0 = ph.floor(best.x, P.pos.y, best.z, 0.2);
    window.N = { at: best, y0: y0,
      /* a wall from (x0, z0) to (x1, z1), h high, all from the middle of the ground */
      wall(x0, x1, z0, z1, h) { const w = { minX: best.x + x0, maxX: best.x + x1, minZ: best.z + z0, maxZ: best.z + z1, minY: y0 - 0.1, maxY: y0 + h }; ph.add([w]); walls.push(w); },
      built() { ph.buildNav(); },
      clear() { EN.clear(); EN.queue.length = 0; MO.squad.clear(); MO.actions.reset(); walls.splice(0).forEach((w) => { w.dead = true; }); ph.buildNav(); },
      step(n, quiet) { for (let i = 0; i < n; i++) { if (quiet !== false) MO.squad.list.forEach((f) => { f.shootT = 99; }); EN.list.forEach((s) => { s.fireT = 99; }); __mo.step(1); } },
      you(x, z) { __mo.tp(best.x + x, best.z + z, 0); P.pitch = 0; P.vel.set(0, 0, 0); },
      man(k, x, z, o) { const s = EN.spawn(k, best.x + x, best.z + z, Object.assign({ face: 0, plain: true }, o)); s.nade = 0; return s; },
      fight(s) { s.state = 'combat'; s.first = false; s.seen = { x: P.pos.x, z: P.pos.z, t: MO.time }; },
      /* an enemy who stays where he is put: something to shoot at */
      post(k, x, z, o) { const s = N.man(k, x, z, o); N.step(2); N.fight(s); s.update = function () {}; return s; },
      ours(x, z) { return MO.squad.add('T' + MO.squad.list.length, best.x + x, best.z + z); },
      /* can a man at (x, z) here be seen from (ex, ez), kneeling */
      seen(a, ex, ez) { return ph.los(ex, y0 + 1.4, ez, a.x, a.y + 0.62, a.z); },
      rel(a) { return [+(a.x - best.x).toFixed(1), +(a.z - best.z).toFixed(1)]; } }; });
  console.log('open ground: ' + (await p.evaluate(() => N.at.r)) + ' m round');

  // ---- an enemy grenade by one of ours
  const g = await p.evaluate(() => { const o = { n: 0, clear: 0, hp: [], ran: [] }; for (let k = 0; k < 6; k++) { N.clear(); N.you(0, 6); const f = N.ours(-2, 9); N.post('r', 0, -11); N.step(30);
      const at = { x: f.x, z: f.z }, a = k * 1.047, gr = MO.actions.launch(f.x + Math.sin(a) * 1.5, f.y + 1, f.z + Math.cos(a) * 1.5, 0, 0, 0, 2.6, true); let t = 0; while (gr.on && t++ < 120) N.step(1); N.step(2);
      o.n++; if (f.alive && f.hp > 70) o.clear++; o.hp.push(Math.round(f.hp)); o.ran.push(+Math.hypot(f.x - at.x, f.z - at.z).toFixed(1)); } return o; });
  check(g.clear >= 5, 'grenade: one of ours runs from an enemy grenade by him (' + g.clear + ' of ' + g.n + ' got clear)', g);

  const g2 = await p.evaluate(() => { const o = { n: 0, ran: [], hp: [] }; for (let k = 0; k < 6; k++) { N.clear(); N.you(0, 6); const f = N.ours(-2, 9); N.post('r', 0, -11); N.step(30);
      const at = { x: f.x, z: f.z }, a = k * 1.047, L = [0, 0.9].map((b) => MO.actions.launch(f.x + Math.sin(a + b) * 1.6, f.y + 1, f.z + Math.cos(a + b) * 1.6, 0, 0, 0, 2.6, true)); let t = 0; while (L.some((q) => q.on) && t++ < 120) N.step(1); N.step(2);
      o.n++; o.ran.push(+Math.hypot(f.x - at.x, f.z - at.z).toFixed(1)); o.hp.push(f.alive ? Math.round(f.hp) : 0); } return o; });
  check(g2.ran.filter((r) => r > 3).length >= 5, 'grenade: two by him at once, and he still runs', g2);

  // ---- hurt: behind something, on one knee, then back to his place; and he does not stay when you move on
  const h = await p.evaluate(() => { const o = []; for (let k = 0; k < 3; k++) { N.clear(); N.wall(-6.5, -3, 7.8, 8.2, 1.1); N.built(); N.you(0, 6); const f = N.ours(-1.9, 8.8), e = N.post('r', 0, -10); N.step(40);
      const r = { open: N.seen(f, e.x, e.z) }; f.hp = 35; f.hurtT = 0; N.step(130); r.hid = !N.seen(f, e.x, e.z); r.knee = +f.crouch.toFixed(2); r.off = +Math.hypot(f.x - MO.player.pos.x, f.z - MO.player.pos.z).toFixed(1); r.at = N.rel(f);
      f.hp = 100; f.hurtT = 99; N.step(120); r.back = +Math.hypot(f.x - (N.at.x - 1.9), f.z - (N.at.z + 8.8)).toFixed(1);
      f.hp = 35; f.hurtT = 0; N.step(100); r.hid2 = !N.seen(f, e.x, e.z); N.you(9, 8); f.hurtT = 0; N.step(150); r.followed = +Math.hypot(f.x - MO.player.pos.x, f.z - MO.player.pos.z).toFixed(1); o.push(r); } return o; });
  check(h.every((r) => r.open && r.hid && r.knee > 0.6 && r.off < 9), 'hurt: he gets behind cover by his place and kneels, out of the enemy\'s sight', h);
  check(h.every((r) => r.hid && r.back < 2.2), 'hurt: better again, he comes back to his place', h);
  check(h.every((r) => r.hid2 && r.followed < 10.5), 'hurt: and he does not stay behind when you move on', h);
  // (hit a step from the end of a wall, half in the open, with his spot 0.35 m further in: he goes all the way, he does not
  //  stop because he is nearly there. And no spot is inside the wall itself)
  const edge = await p.evaluate(() => { const o = { n: 0, start: 0, seen: 0, far: 0, inwall: 0 }; for (let k = 0; k < 40; k++) { const d = (k % 10) * 0.1; N.clear(); N.wall(-6.5, -3, 7.8 - d, 8.2 - d, 1.1); N.built(); N.you(0, 6); const f = N.ours(-3.05, 8.75 - d), e = N.post('r', 0, -10); N.step(1); o.n++;
      f.x = N.at.x - 3.05; f.z = N.at.z + 8.75 - d; if (N.seen(f, e.x, e.z)) o.start++; f.hp = 35; f.hurtT = 0.5; f.covT = MO.time + 9; const c = { x: f.x - 0.35, z: f.z }; f.cov = { x: c.x, z: c.z, px: MO.player.pos.x, pz: MO.player.pos.z, way: [c] }; f.way = [c]; f.wi = 0; f.repathT = 1;
      N.step(45); if (N.seen(f, e.x, e.z)) o.seen++; if (Math.hypot(f.x - c.x, f.z - c.z) > 0.25) o.far++;
      f.cov = f.way = null; f.x = N.at.x - 1.9; f.z = N.at.z + 8.8; f.hurtT = 0; f.covT = 0; N.step(3); if (f.cov && MO.phys.blocked(f.cov.x, f.y, f.cov.z, 0.25, 0.6)) o.inwall++; } return o; });
  check(edge.start > 30 && edge.seen === 0 && edge.far === 0, 'hurt: a step from the end of a wall, he goes all the way behind it', edge);
  check(edge.inwall === 0, 'hurt: and no spot he picks is inside the wall', edge);

  // ---- whom he shoots
  const c = await p.evaluate(() => { const one = (set) => { N.clear(); N.you(0, 6); const f = N.ours(-2, 9), a = N.post('r', 1, -3), far = N.post('r', -3, -9, set); if (set && set.wind) far.windT = MO.time + 99; N.step(20); return f.target === far ? 'far' : f.target === a ? 'near' : 'none'; };
    const o = { plain: one(), mg: one({ mg: true }), wind: one({ wind: true }) };
    N.clear(); N.wall(-9, -3, -5, -4.6, 3); N.built(); N.you(0, 6); const f = N.ours(-2, 9), a = N.post('r', 3, -6), hid = N.post('r', -8, -10, { mg: true }); hid.windT = MO.time + 99; N.step(30); o.unseen = f.target === hid ? 'hidden' : f.target === a ? 'seen' : 'none'; return o; });
  check(c.plain === 'near', 'choice: of two like men he takes the nearer', c);
  check(c.mg === 'far', 'choice: a machine gunner before a nearer rifleman', c);
  check(c.wind === 'far', 'choice: a man winding up a grenade before a nearer one', c);
  check(c.unseen === 'seen', 'choice: never a man he cannot see, whatever that man is doing', c);
  const fl = await p.evaluate(() => { N.clear(); N.you(0, 6); const f = N.ours(-2, 9), a = N.post('r', 2, -6), bb = N.post('r', -4, -6.5); N.step(20); let was = f.target, n = 0; for (let i = 0; i < 180; i++) { if (i % 10 === 0) { const k = (i / 10) & 1; a.z = N.at.z - (k ? 5 : 8); bb.z = N.at.z - (k ? 8 : 5); } N.step(1); if (f.target !== was) { n++; was = f.target; } } return n; });
  check(fl <= 3, 'choice: he does not flick between two men as one and then the other is nearer (' + fl + ' changes in 6 s)', fl);
  const sp = await p.evaluate(() => { let apart = 0; for (let k = 0; k < 4; k++) { N.clear(); N.you(0, 6); const f = N.ours(-2, 9), g = N.ours(2, 9.5); N.post('r', -1, -6); N.post('r', 1.5, -8); N.step(75); if (f.target && g.target && f.target !== g.target) apart++; }
    N.clear(); N.you(0, 6); const f = N.ours(-2, 9), g = N.ours(2, 9.5), only = N.post('r', 0, -6); N.step(30); return { apart: apart, both: f.target === only && g.target === only }; });
  check(sp.apart === 4, 'spread: two of ours take two men (' + sp.apart + ' of 4)', sp);
  check(sp.both, 'spread: and both take the one there is', sp);

  // ---- an enemy without a line to you knows no more than he saw or heard
  const k = await p.evaluate(() => { const set = () => { N.clear(); N.wall(-7, 7, 1, 1.4, 3); N.built(); N.you(0, 7); const s = N.man('r', 0, -8), m = N.man('r', 3, -9); N.step(4); for (const e of [s, m]) { e.state = 'combat'; e.first = false; e.seen = { x: N.at.x + 11, z: N.at.z + 2, t: MO.time - 2 }; e.path = null; e.los = false; } return [s, m]; };
    const near = (a) => +Math.hypot(a.seen.x - MO.player.pos.x, a.seen.z - MO.player.pos.z).toFixed(1); let [s, m] = set(); s.hit(10, false, 0, -1); const o = { los: s.los, hit: near(s), mate: near(m) };
    [s, m] = set(); m.state = 'idle'; s.hit(500, false, 0, -1); o.death = near(m);      // (a mate not yet in the fight, who hears him go down)
    [s, m] = set(); const P = MO.player; s.cover = { x: s.x, z: s.z, px: P.pos.x, pz: P.pos.z, until: MO.time + 30, t: 9, up: true }; m.update = function () {}; N.step(50); const to = (x, z) => Math.abs(MO.angDiff(s.h, Math.atan2(x - s.x, z - s.z)));
    o.toSeen = +to(s.seen.x, s.seen.z).toFixed(2); o.toYou = +to(P.pos.x, P.pos.z).toFixed(2); return o; });
  check(!k.los && k.hit > 6 && k.mate > 6, 'knowledge: hit by a man of ours, neither he nor his mates learn where you are through a wall', k);
  check(k.death > 6, 'knowledge: nor when he falls', k);
  check(k.toSeen < 0.35 && k.toYou > 0.6, 'knowledge: in cover he faces where he last saw you, not where you are', k);
  const lk = await p.evaluate(() => { N.clear(); for (const [x, z] of [[-5, -8], [-2, -5], [2, -6], [5, -9], [-4, -11], [1, -10], [4, -4], [-7, -6], [7, -7], [0, -13]]) N.wall(x, x + 1.6, z, z + 0.5, 1.1); N.built(); N.you(0, 7); const s = N.man('r', 0, -8); N.step(2); s.update = function () {};
    s.seen = { x: N.at.x + 12, z: N.at.z - 8, t: MO.time }; s.los = false; const P = MO.player, o = { n: 0, hid: 0 }; for (let i = 0; i < 80; i++) { const c = s.findCover(P.pos.x, P.pos.z, P.pos.y + P.eye - 0.15); if (!c) continue; o.n++; if (!MO.phys.los(c.x, s.y + 0.62, c.z, s.seen.x, N.y0 + 1.45, s.seen.z)) o.hid++; }
    /* and not on top of a mate: put one on the spot he likes best */
    s.los = true; const pick = () => s.findCover(P.pos.x, P.pos.z, P.pos.y + P.eye - 0.15), L = []; for (let i = 0; i < 80; i++) { const c = pick(); if (c) L.push(c); }
    let top = null, tn = -1; for (const c of L) { const n = L.filter((d) => Math.hypot(c.x - d.x, c.z - d.z) < 1.6).length; if (n > tn) { tn = n; top = c; } }
    const count = () => { let n = 0; for (let i = 0; i < 200; i++) { const c = pick(); if (c && Math.hypot(c.x - top.x, c.z - top.z) < 1.6) n++; } return n; }; o.free = count(); const m = N.man('r', top.x - N.at.x, top.z - N.at.z); m.x = top.x; m.z = top.z; m.update = function () {}; o.taken = count(); return o; });
  check(lk.n > 20 && lk.hid === lk.n, 'last known place: without a line, his cover is from where he last saw you (' + lk.hid + ' of ' + lk.n + ')', lk);
  check(lk.free > 10 && lk.taken < lk.free * 0.5, 'cover: he leaves a spot a mate has', lk);

  // ---- badly hurt, a rifleman falls back, once
  const fb = await p.evaluate(() => { const run = (job, kind, set) => { N.clear(); for (const [x, z] of [[-7, -9], [-2.5, -10], [2, -9], [-5, -12], [1, -12]]) N.wall(x, x + 3.5, z, z + 0.5, 1.1); N.built(); N.you(0, 7); const s = N.man(kind, 0, -4); N.step(3); N.fight(s); if (job) s.job = job; if (set) set(s); s.strafeT = 99; N.step(6);
      const d = () => Math.hypot(s.x - MO.player.pos.x, s.z - MO.player.pos.z), r = { d0: +d().toFixed(1) }; s.hp = 30; let t = 0; while (t++ < 200 && !(s.cover && s.cover.back && Math.hypot(s.x - s.cover.x, s.z - s.cover.z) < 0.4)) { s.strafeT = 99; N.step(1); } r.back = !!(s.cover && s.cover.back); r.spent = !!s.fell; s.strafeT = 99; N.step(20);
      r.d1 = +d().toFixed(1); r.hid = !N.seen(s, MO.player.pos.x, MO.player.pos.z); r.at = N.rel(s); if (s.cover) s.cover.until = 0; r.again = false; for (let i = 0; i < 90; i++) { s.strafeT = 99; N.step(1); if (s.cover && s.cover.back) r.again = true; } return r; };
    return { r: [0, 1, 2].map(() => run('', 'r')), officer: run('officer', 'r'), old: run('', 'r', (s) => { s.rushT = MO.time - 5; s.dash = true; }), now: run('', 'r', (s) => { Object.defineProperty(s, 'rushT', { get: () => MO.time + 9, set() {} }); }) }; });
  check(fb.r.every((r) => r.back && r.d1 > r.d0 + 1.5 && r.hid), 'falls back: a badly hurt rifleman goes to cover further from you', fb.r);
  check(fb.r.every((r) => r.back && !r.again), 'falls back: once only', fb.r);
  // (one look has to be enough: by the next he has walked on towards you, and the walls behind him are out of reach)
  const look = await p.evaluate(() => { N.clear(); for (const [x, z] of [[-7, -9], [-2.5, -10], [2, -9], [-5, -12], [1, -12]]) N.wall(x, x + 3.5, z, z + 0.5, 1.1); N.built(); N.you(0, 7); const s = N.man('r', 0, -4); N.step(3); N.fight(s); s.los = true; s.x = N.at.x; s.z = N.at.z - 4;
    const P = MO.player; let none = 0; for (let i = 0; i < 400; i++) if (!s.findCover(P.pos.x, P.pos.z, P.pos.y + P.eye - 0.15, true)) none++; return none; });
  check(look <= 2, 'falls back: with walls behind him he finds one at the first look (400 looks)', look);
  // (the walking map is in squares, so the skin of a thin wall can count as ground: a spot in there is "hidden", and he ends up stood against your side of it.
  // The walls slide across the squares, a tenth of a metre at a time)
  const skin = await p.evaluate(() => { const P = MO.player, o = { back: 0, usual: 0, inBack: 0, inUsual: 0 };
    for (let k = 0; k < 10; k++) { N.clear(); for (const [x, z] of [[-7, -9], [-2.5, -10], [2, -9], [-5, -12], [1, -12]]) N.wall(x, x + 3.5, z - k * 0.1, z - k * 0.1 + 0.5, 1.1); N.built(); N.you(0, 7); const s = N.man('r', 0, -4); N.step(2); s.los = true;
      for (let i = 0; i < 120; i++) for (const back of [true, false]) { const c = s.findCover(P.pos.x, P.pos.z, P.pos.y + P.eye - 0.15, back); if (!c) continue; o[back ? 'back' : 'usual']++; if (MO.phys.blocked(c.x, s.y, c.z, 0.25, 0.6)) o[back ? 'inBack' : 'inUsual']++; } }
    return o; });
  check(skin.back > 900 && skin.usual > 100 && !skin.inBack && !skin.inUsual, 'cover: every place he picks is one he can stand in', skin);
  check(!fb.officer.back, 'falls back: not an officer', fb.officer);
  check(fb.old.back && !fb.now.spent, 'falls back: not in the middle of a charge, but a man whose charge or errand is over does', [fb.old, fb.now]);
  const cl = await p.evaluate(() => { N.clear(); for (const [x, z] of [[-7, -9], [-2.5, -10], [2, -9], [-5, -12], [1, -12]]) N.wall(x, x + 3.5, z, z + 0.5, 1.1); N.built(); N.you(0, 0); const s = N.man('r', 0, -4); N.step(3); N.fight(s); s.hp = 30; s.x = N.at.x; s.z = N.at.z - 4; N.step(3); const o = { los: s.los, near: +Math.hypot(s.x - MO.player.pos.x, s.z - MO.player.pos.z).toFixed(1), spent: !!s.fell };
    N.you(0, 9); let t = 0; while (t++ < 60 && !s.fell) { s.strafeT = 99; N.step(1); } o.later = !!s.fell; return o; });
  check(!cl.spent && cl.later, 'falls back: with you right on him he does not waste it', cl);
  const e = await p.evaluate(() => MO.errors.slice(0, 3)); check(!errs.length && !e.length, 'no script errors', errs.concat(e)); await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
