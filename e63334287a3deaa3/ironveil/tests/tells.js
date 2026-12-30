/* WWII: Frontline: what a man's body says: he looks before he knows, starts, points, and has something to do while he waits (js/tells.js). From this folder, with the site served:
     BASE=http://localhost:8765 node tests/tells.js        (CHROME=/path/to/chrome) */
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8765';
let bad = 0; const check = (ok, name, x) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + name + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); Element.prototype.requestPointerLock = () => {}; });      // (a browser without a screen that holds the pointer sends itself mouse moves without end)
  await p.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=crossroads'); await p.waitForFunction(() => window.__ready && MO.mission.state === 'title', null, { timeout: 240000, polling: 200 });
  await p.evaluate(() => __mo.deploy(false)); await p.waitForFunction(() => MO.mission.state !== 'title', null, { timeout: 60000, polling: 100 });
  await p.evaluate(() => { for (let i = 0; i < 120 && MO.mission.state !== 'play'; i++) __mo.step(5); MO.player.god = true;
    const EN = MO.enemies, P = MO.player, ph = MO.phys, V = THREE.Vector3;
    let best = null; for (let i = 0; i < 4000 && !(best && best.r >= 14); i++) { const x = P.pos.x + (Math.random() - 0.5) * 60, z = P.pos.z + (Math.random() - 0.5) * 60; let r = 14; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; let q = 0; while (q < 14 && ph.walkable(x + Math.sin(a) * q, z + Math.cos(a) * q)) q += 0.5; r = Math.min(r, q); } if (!best || r > best.r) best = { x, z, r }; }
    MO.mission.update = () => {};      // (the mission sends men of its own, who raise the alarm)
    window.N = { at: best, clear() { EN.clear(); EN.queue.length = 0; MO.squad.list.forEach((f) => { f.shootT = 99; f.x = P.pos.x; }); MO.actions.reset(); },
      step(n) { for (let i = 0; i < n; i++) { MO.squad.list.forEach((f) => { f.shootT = 99; }); __mo.step(1); } },
      you(x, z, low) { __mo.tp(best.x + x, best.z + z, 0); P.pitch = 0; P.vel.set(0, 0, 0); P.crouchK = low ? 1 : 0; },
      man(k, x, z, face) { const s = EN.spawn(k, best.x + x, best.z + z, { face: face || 0, plain: true }); s.nade = 0; return s; },
      /* how far from looking straight at you his head is (radians) */
      off(s) { s.group.updateMatrixWorld(true); const a = new V(0, 0, 1).transformDirection(s.b.head.matrixWorld); return Math.abs(MO.angDiff(Math.atan2(a.x, a.z), Math.atan2(P.pos.x - s.x, P.pos.z - s.z))); } }; });

  // ---- he looks before he knows, and looks away when you are gone
  const see = await p.evaluate(() => { const R = []; for (let k = 0; k < 8; k++) { N.clear(); N.you(9 * (k % 2 ? 1 : -1), 9, true); const s = N.man('r', 0, -4, 0); let far = N.off(s), t = 0, t1 = 0; while (s.state !== 'combat' && t++ < 400) { MO.player.crouchK = 1; N.step(1); if (!t1 && N.off(s) < 0.3) t1 = t; } R.push({ far: +far.toFixed(2), first: t1 ? +((t - t1) / 30).toFixed(2) : 0, seen: t < 400 }); } return R; });
  check(see.every((r) => r.seen && r.far > 0.4 && r.first > 0.1), 'his head is on you before he is sure: ' + see.map((r) => r.first).join(', ') + ' s before', see);
  const away = await p.evaluate(() => { N.clear(); N.you(9, 9, true); const s = N.man('r', 0, -4, 0); s.think = 9; s.seen = { x: MO.player.pos.x, z: MO.player.pos.z, t: MO.time }; s.aware = 0.6; for (let i = 0; i < 15; i++) { s.think = 9; N.step(1); } const on = N.off(s); s.aware = 0; for (let i = 0; i < 60; i++) { s.think = 9; if (s.tl) s.tl.next = 1e9; N.step(1); } return { on: +on.toFixed(2), then: s.tl ? +s.tl.w.toFixed(2) : 0, state: s.state }; });
  check(away.on < 0.3 && away.then < 0.05 && away.state === 'idle', 'out of his sight again, he looks away', away);

  // ---- he starts, and points if there is somebody to tell
  const st = await p.evaluate(() => { const o = []; for (const mates of [0, 2]) for (let k = 0; k < 6; k++) { N.clear(); N.you(0, 9); const s = N.man('r', 0, -4, 0), M = []; for (let i = 0; i < mates; i++) M.push(N.man('r', 3 + i * 2, -7, Math.PI)); N.step(2); M.forEach((m) => { m.think = 9; }); let t = 0; const shots = []; for (const f of ['shoot', 'shootAt']) { const g = s[f]; s[f] = function (a, b) { shots.push(MO.time); return g.call(this, a, b); }; }
      while (s.state !== 'combat' && t++ < 200) { M.forEach((m) => { m.think = 9; }); N.step(1); } const t0 = MO.time; let back = 0, arm = 0, up = 0, moved = 0; const x = s.x, z = s.z;
      for (let i = 0; i < 100 && !shots.length; i++) { N.step(1); back = Math.min(back, s.rx[0]); if (!up && s.aim > 0.5) up = MO.time - t0; if (s.tl.act && s.tl.name === 'point' && s.tl.u > 0.3 && s.tl.u < 0.7) { s.group.updateMatrixWorld(true); const h = new THREE.Vector3().setFromMatrixPosition(s.b.lHa.matrixWorld), c = new THREE.Vector3().setFromMatrixPosition(s.b.lUp.matrixWorld), a = Math.atan2(h.x - c.x, h.z - c.z); arm = Math.max(arm, Math.hypot(h.x - c.x, h.z - c.z)); moved = Math.abs(MO.angDiff(a, Math.atan2(MO.player.pos.x - s.x, MO.player.pos.z - s.z))); } }
      o.push({ mates, back: +back.toFixed(2), up: +up.toFixed(2), arm: +arm.toFixed(2), off: +moved.toFixed(2), shot: shots.length ? +(shots[0] - t0).toFixed(2) : 9, told: M.every((m) => m.state === 'combat') }); } return o; });
  const alone = st.filter((q) => !q.mates), many = st.filter((q) => q.mates);
  check(st.every((q) => q.back < -0.12), 'the moment he knows he jerks back', st.map((q) => q.back)); check(alone.every((q) => !q.arm && q.up > 0.15 && q.shot > 0.5 && q.shot < 1.9), 'alone he points at nobody, and shoots when he always did: after ' + alone.map((q) => q.shot).join(', ') + ' s', alone);
  check(many.every((q) => q.told && q.arm > 0.38 && q.off < 0.35 && q.up > 0.7), 'with others about he throws an arm out at you before his weapon comes up', many);

  // ---- six men with nothing to do, and one of your own by himself
  const w = await p.evaluate(() => { N.clear(); N.you(0, 40); const L = []; for (let i = 0; i < 6; i++) { const s = N.man(i % 2 ? 's' : 'r', (i - 3) * 2, 0, i); L.push(s); } const o = { acts: {}, n: L.map(() => 0), near: 9, reach: 0, most: 0 }, was = L.map(() => null), V = THREE.Vector3;
    for (let i = 0; i < 30 * 45; i++) { for (const s of L) s.think = 9; N.step(1); let busy = 0; L.forEach((s, j) => { const t = s.tl, a = t && t.act; if (a) busy++; if (a && a !== was[j]) { o.acts[t.name] = (o.acts[t.name] || 0) + 1; o.n[j]++; } if (s.dr && !s.wasD) { o.acts.bolt = (o.acts.bolt || 0) + 1; o.n[j]++; } s.wasD = !!s.dr; was[j] = a;
        if (a && a.L && t.u > 0.33 && t.u < 0.6) { s.group.updateMatrixWorld(true); const h = new V(-0.026, -0.072, 0).applyMatrix4(s.b.lHa.matrixWorld), k = t.name === 'strap' ? new V(0.115, 0.1, 0.17).applyMatrix4(s.b.chest.matrixWorld) : new V(0.04, 0.1, 0.13).applyMatrix4(s.b.head.matrixWorld), c = new V(0, 0.09, 0.01).applyMatrix4(s.b.head.matrixWorld); o.reach = Math.max(o.reach, h.distanceTo(k)); o.near = Math.min(o.near, h.distanceTo(c)); } }); o.most = Math.max(o.most, busy); } return o; });
  check(w.n.every((n) => n >= 3) && Object.keys(w.acts).length >= 7, 'in 45 s each of six guards finds ' + Math.min(...w.n) + ' to ' + Math.max(...w.n) + ' things to do, ' + Object.keys(w.acts).length + ' kinds', w); check(w.reach < 0.17 && w.near > 0.09, 'his hand gets to his strap, face and helmet and not into his head', w);
  const own = await p.evaluate(() => { N.clear(); N.you(0, 0); const f = MO.squad.list[0]; let n = 0, was = null; for (let i = 0; i < 30 * 60; i++) { N.step(1); const a = f.tl && f.tl.act; if (a && a !== was) n++; was = a; } return n; }); check(own >= 2, 'so does one of your own beside you: ' + own + ' in a minute');
  const cut = await p.evaluate(() => { const R = []; for (const n of ['behind', 'face', 'strap']) { N.clear(); N.you(0, 9); const s = N.man('r', 0, -4, 0); s.think = 9; N.step(2); MO.tells.begin(s, n); for (let i = 0; i < 25; i++) { s.think = 9; N.step(1); } const mid = !!s.tl.act; s.alert(MO.player.pos.x, MO.player.pos.z, true); s.think = 0; let t = 0; while (s.tl.act && t++ < 60) N.step(1); R.push({ n, mid, t: +(t / 30).toFixed(2) }); } return R; });
  check(cut.every((q) => q.mid && q.t < 0.3), 'the alarm: whatever he was doing stops at once', cut);
  const dead = await p.evaluate(() => { N.clear(); N.you(0, 9); const s = N.man('r', 0, -4, 0); s.think = 9; N.step(2); MO.tells.begin(s, 'face'); N.step(20); s.hit(500, false, 0, -1); N.step(40); return !s.alive && isFinite(s.b.head.quaternion.w); }); check(dead, 'and he can die in the middle of it');
  const e = await p.evaluate(() => MO.errors.slice(0, 3)); check(!errs.length && !e.length, 'no script errors', errs.concat(e)); await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
