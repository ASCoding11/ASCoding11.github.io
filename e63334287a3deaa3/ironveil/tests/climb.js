/* WWII: Frontline: your hands on a wall. On a climb both hands take the edge, the gun is out of sight, and they stay on it while you rise. On a vault the
   left hand goes on the wall, the right one keeps the gun up beside you, and the gun gets its own left hand back when the first has come home to it. A death,
   a grenade or a new start in the middle leaves nothing behind, and the gun fires afterwards. Its own box in front of the real player, real keys, 30 and 60 fps.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/climb.js */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); });
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=bridge'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; MO.R.render = () => {}; __mo.deploy(false); });
  await p.waitForFunction(() => /intro|play/.test(MO.mission.state), null, { timeout: 100000, polling: 200 });
  const o = await p.evaluate(() => {
    const out = {}, P = MO.player, W = MO.weapon, I = MO.input, C = MO.climb, Ph = MO.phys, V = new THREE.Vector3();
    const key = (c, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c }));
    out.built = !!C.hands; I.locked = true;
    for (let i = 0; i < 600 && __mo.state() !== 'play'; i++) __mo.step(1);
    MO.enemies.clear(); MO.mission.update = () => {}; P.god = true;
    // a flat, open place near the start
    let at = null; const q = P.pos;
    for (let r = 0; r < 40 && !at; r++) for (let a = 0; a < 6.28 && !at; a += 0.4) { const x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r, y = Ph.floor(x, 50, z, 0.2); let ok = Math.abs(y - q.y) < 0.3;
      for (let dx = -1; dx <= 1; dx += 0.5) for (let dz = -4.5; dz <= 1; dz += 0.5) if (!Ph.walkable(x + dx, z + dz)) ok = false; if (ok) at = [x, z]; }
    const gy = Ph.floor(at[0], 50, at[1], 0.2), root = C.hands && C.hands[0].g.parent;
    // the middle of a hand, without the sleeve: of the third of its points furthest from your face
    const mid = (g) => { const v = []; root.updateWorldMatrix(true, false); g.updateWorldMatrix(true, true); g.traverse((m) => { const a = m.geometry && m.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i += 7)
      v.push(root.worldToLocal(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld))); }); v.sort((a, b) => a.z - b.z); const n = Math.max(1, Math.round(v.length / 3)), c = new THREE.Vector3(); for (let i = 0; i < n; i++) c.add(v[i]); return c.divideScalar(n); };
    /* one go at a box `top` high and `th` thick: every frame's hands (how far each is from its point on the edge, as the eye sees it, in cm; where it is on the
       picture, -1..1), whether the gun shows and holds its own left hand, and `cut(i)` is called each frame to break it off */
    const go = (top, th, x) => { x = x || {}; const Z = at[1] - 0.5 - th / 2, fps = x.fps || 60, n = Math.round(fps * 1.6), L = [];
      const box = [{ minX: at[0] - 1.2, maxX: at[0] + 1.2, minZ: Z - th / 2, maxZ: Z + th / 2, minY: gy - 0.1, maxY: gy + top }]; Ph.add(box);
      I.reset(); I.locked = true; MO.actions.reset(); W.reset([x.gun || 0, x.gun ? 0 : 1]); C.reset(); P.alive = true; __mo.tp(at[0], at[1], 0); __mo.step(12);
      if (x.fwd) key('KeyW', true); key('Space', true);
      for (let i = 0; i < n; i++) { if (i === 3) key('Space', false); if (x.cut && x.cut[0] === i) x.cut[1]();
        I.poll(1 / fps); P.update(1 / fps); C.update(1 / fps); W.update(1 / fps); MO.actions.update(1 / fps);
        const cam = MO.R.camera; cam.updateMatrixWorld(); const k = Math.tan(cam.fov * Math.PI / 360) / Math.tan(MO.R.wcam.fov * Math.PI / 360), t = Math.tan(MO.R.wcam.fov * Math.PI / 360);
        const h = C.hands.map((h) => { if (!root.visible || !h.g.visible) return null; const g = h.g.position, w = V.set(g.x, g.y, g.z / k); const s = [g.x / (-g.z * t * 1.6), g.y / (-g.z * t)];
          cam.localToWorld(w); return { d: Math.round(w.distanceTo(h.at) * 100), x: +s[0].toFixed(2), y: +s[1].toFixed(2), k: h.k, out: h.out, g: g.clone() }; });
        const lh = W.model.lhand; L.push({ t: i / fps, man: !!P.mantling, vault: !!(P.man && P.man.vault), on: C.on, r: h[0], l: h[1], own: lh.visible, kk: P.handsK, y: P.pos.y - gy, at: x.fwd && h[1] && h[1].out > 0.7 ? [mid(C.hands[1].g), mid(lh)] : null, root: W.model.root ? 1 : 0 }); }
      if (x.fwd) key('KeyW', false); let jump = 0;                       // the furthest the left hand goes in one frame, once it is there
      for (let i = 1; i < L.length; i++) if (L[i].l && L[i - 1].l && L[i].l.k >= 1) jump = Math.max(jump, L[i].l.g.distanceTo(L[i - 1].l.g) * fps);
      const sh = P.shots; I.reset(); I.locked = true; key('Enter', true); for (let i = 0; i < 20; i++) { I.poll(1 / 60); P.update(1 / 60); C.update(1 / 60); W.update(1 / 60); } key('Enter', false); I.poll(1 / 60); box.forEach(Ph.remove);
      const held = L.filter((f) => f.man && f.l && f.l.k >= 1 && !f.l.out), rr = L.filter((f) => f.man && f.r && f.r.k >= 1 && !f.r.out), seen = L.filter((f) => f.l && Math.abs(f.l.x) < 1 && f.l.y > -1.05);
      const last = L.filter((f) => f.l).pop();
      return { vault: L.some((f) => f.vault), top: +L[L.length - 1].y.toFixed(2), man: L.filter((f) => f.man).length / fps, lt: +(held.length / fps).toFixed(2), rt: +(rr.length / fps).toFixed(2), ld: Math.max(0, ...held.map((f) => f.l.d)), rd: Math.max(0, ...rr.map((f) => f.r.d)),
        right: L.some((f) => f.r), seen: +(seen.length / fps).toFixed(2), both: L.filter((f) => f.l && f.own && x.fwd).length, none: L.filter((f) => x.fwd && !f.l && !f.own).length, jump: +jump.toFixed(1),
        gap: last && x.fwd ? (out.home = last.at && last.at.map((v) => v.toArray().map((n) => +n.toFixed(3)))) && Math.round(last.at[0].distanceTo(last.at[1]) * 100) : 0, end: [C.on, root.visible, W.model.lhand.visible, C.gun], home: out.home, fired: P.shots > sh }; };
    out.climb = go(1.7, 1.6); out.climb30 = go(1.7, 1.6, { fps: 30 }); out.vault = go(1.0, 0.4, { fwd: 1 }); out.vault30 = go(1.0, 0.4, { fwd: 1, fps: 30 }); out.rifle = go(1.0, 0.4, { fwd: 1, gun: 1 });
    out.again = go(1.0, 0.4, { fwd: 1, cut: [9, () => { C.reset(); }] });
    out.dead = go(1.0, 0.4, { fwd: 1, cut: [9, () => { P.alive = false; }] }); P.alive = true;
    out.errs = MO.errors || []; return out; });
  if (process.env.SHOW) console.log(JSON.stringify(o));
  check(o.built, 'the hands are there before the first wall');
  for (const [n, c] of [['60', o.climb], ['30', o.climb30]]) {
    check(c.top > 1.5 && c.lt > 0.12 && c.rt > 0.12, n + ' fps, 1.7 m: up you go, both hands on the edge', [c.top, c.lt, c.rt]); check(c.ld < 4 && c.rd < 4, 'and they stay on it, cm', [c.ld, c.rd]); }
  for (const [n, c] of [['60 fps', o.vault], ['30 fps', o.vault30], ['M1, 60 fps', o.rifle]]) {
    check(c.man > 0.2 && c.top < 0.5, n + ', 1.0 m: over it', [c.man, c.top]); check(!c.right && c.seen > 0.25, 'left hand only, seen for s', c.seen);
    check(!c.both && !c.none, 'the gun never has two left hands, nor none', [c.both, c.none]); check(c.jump < 6 && c.gap <= 3, 'it comes home without a jump, m/s and cm', [c.jump, c.gap]); }
  for (const [n, c] of [['a climb', o.climb], ['a vault', o.vault], ['a new start half way', o.again], ['a death half way', o.dead]]) check(!c.end[0] && !c.end[1] && c.end[2] && !c.end[3], 'nothing left after ' + n, c.end);
  check(o.climb.fired && o.vault.fired && o.rifle.fired, 'the gun fires afterwards');
  check(!errs.length && !o.errs.length, 'no errors', errs.concat(o.errs)); await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log(e); process.exit(1); });
