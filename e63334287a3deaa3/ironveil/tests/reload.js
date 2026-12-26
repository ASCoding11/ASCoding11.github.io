/* Your reloads, as you see them: node tests/reload.js   (about a minute; BASE and CHROME as in play.js)

   The M1's right hand is two models, the one on the grip and one with a clip in it (gunmodel.js buildClipHand, weapon.js CLIP_K). This checks, frame by
   frame, that one and only one of them is there, that they change over where you can't see it, that the hand never goes through the rifle, that the
   clip is in the hand until it is home and then stays in the rifle, that nothing jumps, that the rifle moves in the hands meanwhile, that the time
   it takes and the rounds it gives are what they were, and that a reload left off half-way ends with the hand on the grip. And the Thompson:
   it moves in the hands all through (it hung still in the air for 1.8 seconds until 26 December 2026), it never jumps, it leaves the middle of the screen
   clear (it was held up across it until then, over the crosshair and the markers), and its times and rounds are as they were. And the
   M1903: every round comes up in a hand made to hold it (buildRoundHand; it used to float in by itself while a closed fist waited), there is only
   ever one right hand, the rifle gives as it is worked, and its times and rounds are as they were, from empty, with three left, and left off. */
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8765';
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 1720, height: 720 } })).newPage(); p.setDefaultTimeout(240000); const errs = []; p.on('pageerror', (e) => errs.push(e.message));      // (a wide window: it shows the most at the sides)
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); });
  await p.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=bridge&guns=1,0'); await p.waitForFunction(() => window.__ready, null, { polling: 300 });
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; __mo.deploy(false); }); await p.waitForFunction(() => /intro|play/.test(MO.mission.state), null, { polling: 100 });
  const r = await p.evaluate(() => {
    for (let i = 0; i < 120 && MO.mission.state !== 'play'; i++) __mo.step(5); const P = MO.player, W = MO.weapon, M = W.model; P.god = true; for (const s of MO.enemies.list) { s.think = 1e9; s.fireT = 1e9; } __mo.step(40);
    const cam = MO.R.camera, v = new THREE.Vector3(), q = new THREE.Vector3(), eye = new THREE.PerspectiveCamera(43, innerWidth / innerHeight, 0.01, 10), m4 = new THREE.Matrix4();
    // every few vertices of a model, from its own origin
    const pts = (g) => { const L = []; g.updateWorldMatrix(true, true); const inv = g.matrixWorld.clone().invert(); g.traverse((o) => { if (!o.isMesh) return; const a = o.geometry.attributes.position, m = inv.clone().multiply(o.matrixWorld); for (let i = 0; i < a.count; i += 5) L.push(v.fromBufferAttribute(a, i).applyMatrix4(m).clone()); }); return L; };
    const PC = pts(M.chand), PG = pts(M.rhand);
    /* how much of it is in the picture, and how much of it inside the rifle (the receiver's block and the sight's base, in the rifle's frame, 2 mm in) */
    const seen = (g, L) => { let n = 0; g.updateWorldMatrix(true, false); m4.copy(cam.matrixWorld).invert().multiply(g.matrixWorld); for (const a of L) { v.copy(a).applyMatrix4(m4); if (v.z > -0.01) continue; v.applyMatrix4(eye.projectionMatrix); if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1) n++; } return n / L.length; };
    const inside = (g, L) => { let n = 0; for (const a of L) { v.copy(a).applyQuaternion(g.quaternion).add(g.position); if (Math.abs(v.x) < 0.017 && v.y > -0.005 && v.y < 0.027 && v.z > -0.105 && v.z < 0.081 || Math.abs(v.x) < 0.018 && v.y > 0.027 && v.y < 0.039 && v.z > 0.048 && v.z < 0.08) n++; } return n / L.length; };
    const run = (left, stop) => { W.leave(); __mo.step(20); W.ammo = left; W.reserve = 60; W.startReload(); const o = { left: left, one: true, sw: [], deep: 0, jump: 0, apart: 0, clipOff: 0, moved: 0, still: 0, given: -1, t: 0, had: false }; let was = null, a = new THREE.Vector3(), rot = null, sat = 0; if (!W.reloading) return null;
      for (let i = 1; i < 120 && (W.reloading || i < stop + 20); i++) { __mo.step(1); if (i === stop) W.leave(); const t = i / 30; const c = M.chand.visible, h = c ? M.chand : M.rhand, L = c ? PC : PG; if (c) o.had = true; if (c === M.rhand.visible) o.one = false; if (W.reloading) o.t = t;
        if (was !== null && was !== c) o.sw.push([+t.toFixed(2), +seen(h, L).toFixed(3), +seen(c ? M.rhand : M.chand, c ? PG : PC).toFixed(3)]);
        else if (was !== null) o.jump = Math.max(o.jump, h.position.distanceTo(a)); a.copy(h.position); was = c;
        if (c && !(stop && i >= stop)) o.deep = Math.max(o.deep, inside(h, L)); if (c && W.reloading && t < 1.24) o.apart = Math.max(o.apart, M.mag.visible ? M.mag.position.distanceTo(h.position) : 9);
        if (W.reloading && t > 1.3) o.clipOff = Math.max(o.clipOff, M.mag.visible ? Math.hypot(M.mag.position.x, M.mag.position.y - 0.0292, M.mag.position.z + 0.04) : 9); if (o.given < 0 && W.ammo === 8) o.given = +t.toFixed(2);
        const e = M.root.rotation; if (rot && W.reloading) { const d = Math.abs(e.x - rot[0]) + Math.abs(e.y - rot[1]) + Math.abs(e.z - rot[2]); if (t > 0.4 && t < 1.7) { if (d < 0.0008) sat++; else sat = 0; o.still = Math.max(o.still, sat / 30); } } rot = [e.x, e.y, e.z]; }
      o.home = +M.rhand.position.distanceTo(M.rhand0 || (M.rhand0 = M.rhand.position.clone())).toFixed(4); o.grip = M.rhand.visible; o.ammo = W.ammo; o.reserve = W.reserve; __mo.step(5); return o; };
    M.rhand0 = M.rhand.position.clone(); const A = run(0, 0), B = run(3, 0), C = run(0, 28); W.leave(); __mo.step(20);
    /* the Thompson: run dry, and with ten left */
    /* how much of the middle of the picture, round the crosshair and the markers, the gun and the hands cover: rays from the gun's own camera */
    const ray = new THREE.Raycaster(), at = new THREE.Vector2(), there = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; }; ray.layers.set(1);
    const middle = (root) => { const w = MO.R.wcam, half = 0.2 * (16 / 9) / w.aspect; let n = 0; w.updateMatrixWorld(true); root.updateMatrixWorld(true); for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { at.set(half * (i - 4.5) / 5, 0.075 + 0.275 * (j - 4.5) / 5); ray.setFromCamera(at, w); if (ray.intersectObject(root, true).some((h) => there(h.object))) n++; } return n / 100; };
    W.swap(1); __mo.step(40); const T = [0, 10].map((left) => { const m = W.model; W.leave(); __mo.step(20); W.ammo = left; W.reserve = 60; if (!W.reloading) W.startReload(); const o = { name: W.name, left: left, still: 0, jump: 0, given: -1, t: 0, mid: 0, back: 0 }; let was = null, sat = 0;
      for (let i = 1; i < 120 && W.reloading; i++) { __mo.step(1); const t = i / 30, e = m.root.rotation, q = m.root.position, now = [e.x, e.y, e.z, q.x, q.y, q.z]; if (W.reloading) o.t = t; if (i % 3 === 0 && W.reloading) { const c = middle(m.root); if (t < (left ? 2.1 : 2.72) - 0.45) o.mid = Math.max(o.mid, c); else o.back = Math.max(o.back, c); } if (o.given < 0 && W.ammo === 30) o.given = +t.toFixed(2);
        if (was) { const d = Math.abs(now[0] - was[0]) + Math.abs(now[1] - was[1]) + Math.abs(now[2] - was[2]); o.jump = Math.max(o.jump, d); if (d < 0.0012) sat++; else sat = 0; o.still = Math.max(o.still, sat / 30); } was = now; }
      o.ammo = W.ammo; o.reserve = W.reserve; __mo.step(10); return o; });
    return { T: T, A: A, B: B, C: C, errs: MO.errors.slice(0, 3) };
  });
  /* the M1903, on a page of its own */
  await p.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=bridge&guns=2,0&two'); await p.waitForFunction(() => window.__ready, null, { polling: 300 });
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; __mo.deploy(false); }); await p.waitForFunction(() => /intro|play/.test(MO.mission.state), null, { polling: 100 });
  const s = await p.evaluate(() => {
    for (let i = 0; i < 120 && MO.mission.state !== 'play'; i++) __mo.step(5); const P = MO.player, W = MO.weapon, M = W.model; P.god = true; for (const e of MO.enemies.list) { e.think = 1e9; e.fireT = 1e9; } __mo.step(40);
    const hands = ['rhand', 'bhand', 'ahand'], grip = M.rhand.position.clone(), last = new THREE.Vector3();
    const run = (left, stop) => { W.leave(); __mo.step(30); W.ammo = left; W.reserve = 60; if (!W.reloading) W.startReload(); const o = { name: W.name, left: left, one: true, bare: 0, with: 0, off: 0, jump: 0, turn: 0, still: 0, t: 0, gave: [], home: 0 }; let was = null, rot = null, sat = 0, n = left;
      for (let i = 1; i < 200 && (W.reloading || i < stop + 20); i++) { __mo.step(1); if (i === stop) W.leave(); const t = i / 30, on = hands.filter((k) => M[k] && M[k].visible), h = on[0]; if (on.length !== 1) { o.one = false; continue; }
        if (W.reloading) { o.t = t; if (M.mag.visible) { if (h !== 'ahand') o.bare++; else { o.with++; o.off = Math.max(o.off, M.mag.position.distanceTo(M.ahand.position)); } } } if (W.ammo > n) { n = W.ammo; o.gave.push(+t.toFixed(2)); }
        if (h === was) o.jump = Math.max(o.jump, M[h].position.distanceTo(last)); last.copy(M[h].position); was = h;
        const e = M.root.rotation, q = M.root.position, now = [e.x, e.y, e.z, q.x, q.y, q.z]; if (rot && W.reloading) { const d = Math.abs(now[0] - rot[0]) + Math.abs(now[1] - rot[1]) + Math.abs(now[2] - rot[2]); o.turn = Math.max(o.turn, d); if (d < 0.0012) sat++; else sat = 0; o.still = Math.max(o.still, sat / 30); } rot = now; }
      o.home = M.rhand.visible && !M.mag.visible ? +M.rhand.position.distanceTo(grip).toFixed(4) : 9; o.ammo = W.ammo; o.reserve = W.reserve; __mo.step(5); return o; };
    return { L: [run(0, 0), run(3, 0)], C: [[0, 18], [0, 33], [2, 9], [2, 20], [2, 23], [2, 26], [2, 38]].map((k) => run(k[0], k[1])), errs: MO.errors.slice(0, 3) };
  });
  for (const o of s.L) { const k = o.name + (o.left ? ', three left' : ', empty'), n = 5 - o.left, want = 1.12 + 0.56 * n;
    ok(/1903/.test(o.name) && o.one && !o.bare && o.with >= n * 7 && o.off < 0.03, k + ': every round is in a hand all the way, and there is only ever one right hand ' + JSON.stringify([o.one, o.bare, o.with, +o.off.toFixed(3)]));
    ok(o.still < 0.17 && o.turn < 0.25 && o.jump < 0.12, k + ': the rifle moves as it is worked and nothing jumps (still for ' + o.still.toFixed(2) + ' s at the longest, ' + o.turn.toFixed(2) + ' rad and ' + Math.round(o.jump * 1000) + ' mm in a thirtieth of a second at the most)');
    ok(Math.abs(o.t - want) < 0.1 && o.gave.length === n && Math.abs(o.gave[0] - 0.93) < 0.06 && o.ammo === 5 && o.reserve === 60 - n && o.home < 0.002, k + ': ' + want.toFixed(2) + ' s, a round every 0.56 s as before, and the hand is back on the grip ' + JSON.stringify([+o.t.toFixed(2), o.gave, o.ammo, o.reserve, o.home])); }
  ok(s.C.every((o) => o.one && o.home < 0.002 && o.jump < 0.12 && o.ammo + o.reserve === 60 + o.left), 'M1903 left off at seven different moments: one hand all the way, back on the grip with no round showing ' + JSON.stringify(s.C.map((o) => [o.one, o.home, Math.round(o.jump * 1000), o.ammo])));
  for (const [k, o] of [['empty', r.A], ['three left', r.B]]) {
    ok(o && o.had && o.one, k + ': the clip comes in a hand made for it, and there is only ever one right hand'); if (!o) continue;
    ok(o.sw.length === 2 && o.sw.every((s) => s[1] < 0.02 && s[2] < 0.02), k + ': the two hands change over out of sight ' + JSON.stringify(o.sw));
    ok(o.deep < 0.004, k + ': no part of the hand goes into the rifle (' + (o.deep * 100).toFixed(2) + '% of it at the worst)');
    ok(o.apart < 0.02, k + ': the clip is in the hand until it is home (' + Math.round(o.apart * 1000) + ' mm from its place in it)');
    ok(o.clipOff < 0.0005, k + ': and then it stays in the rifle'); ok(o.jump < 0.075, k + ': nothing jumps (' + Math.round(o.jump * 1000) + ' mm in a thirtieth of a second at the most)');
    ok(o.still < 0.17, k + ': the rifle moves in the hands meanwhile (still for ' + o.still.toFixed(2) + ' s at the longest)');
    ok(Math.abs(o.t - 2.45) < 0.08 && Math.abs(o.given - 1.27) < 0.06 && o.ammo === 8 && o.reserve === 52 + o.left, k + ': 2.45 s as before, the rounds count at 1.26 s, and only what was missing comes off the reserve ' + JSON.stringify([o.t, o.given, o.ammo, o.reserve]));
  }
  for (const o of r.T) { const k = o.name + (o.left ? ', ten left' : ', run dry'), want = o.left ? 2.1 : 2.72;
    ok(/THOMPSON/.test(o.name) && o.still < 0.17 && o.jump < 0.45, k + ': it moves in the hands and never jumps (still for ' + o.still.toFixed(2) + ' s at the longest, ' + o.jump.toFixed(2) + ' rad in a thirtieth of a second at the most)');
    ok(o.mid > 0 && o.mid < 0.3 && o.back < 0.6, k + ': the middle of the screen stays clear, so you see the street and the markers (the gun and the hands cover ' + Math.round(o.mid * 100) + '% of it at the most while the magazine is changed, ' + Math.round(o.back * 100) + '% as the gun swings back)');
    ok(Math.abs(o.t - want) < 0.08 && Math.abs(o.given - 1.34) < 0.07 && o.ammo === 30 && o.reserve === 30 + o.left, k + ': ' + want + ' s and its rounds as before ' + JSON.stringify([+o.t.toFixed(2), o.given, o.ammo, o.reserve])); }
  ok(r.C && r.C.one && r.C.grip && r.C.home < 0.002, 'left off half-way: the hand is back on the grip ' + JSON.stringify(r.C && [r.C.one, r.C.grip, r.C.home]));
  ok(!errs.length && !r.errs.length && !s.errs.length, 'no errors ' + [...errs, ...r.errs, ...s.errs].join(' | '));
  await b.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('  FAIL ' + e.message); process.exit(1); });
