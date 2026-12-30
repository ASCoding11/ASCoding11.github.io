/* WWII: Frontline: how the soldiers move (js/enemy.js, THE FEET), measured and filmed. Every move is played at 60 pictures a second on a flat floor:
   how far a planted foot slides, how far one goes under the floor, and where the head is (rounds are matched to the head as drawn, so it must not wander).
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/moves.js [move ...]      (no names: all of them)
   SHOTS=<folder> also saves a film strip, a row for each move. VIEW=side|front|q (three-quarter), KIND=r|s|f|c (rifleman, sub-machine gun, one of ours,
   courier), FPS=20 for a slow phone. */
const { chromium } = require('playwright'), fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765', only = process.argv.slice(2), O = { only: only, view: process.env.VIEW || 'side', kind: process.env.KIND || 'r', fps: +process.env.FPS || 60, shots: !!process.env.SHOTS };
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 900, height: 500 } })).newPage(), errs = [];
  p.setDefaultTimeout(300000); p.on('pageerror', (e) => errs.push(e.message)); await p.route((u) => u.hostname !== 'localhost', (r) => r.abort());
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('lang:v1', 'en'); });
  await p.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=bridge'); await p.waitForFunction(() => window.__ready);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; __mo.deploy(false); }); await p.waitForFunction(() => /intro|play/.test(MO.mission.state));
  const r = await p.evaluate(({ only, view, kind, fps, shots }) => {
    const EN = MO.enemies, D = 1 / fps, W = 190, H = 250, COLS = 10; __mo.step(5); EN.clear(); MO.phys.floor = () => 0;
    // as Soldier.update, EN.drive and Warzone's puppets do it: his speed and turn eased, then pose(). vx, vz: the way he is sent, in the world
    const go = (s, dt, vx, vz, o) => { o = o || {}; const sp = Math.hypot(vx, vz), run = sp > 2; s.speed = MO.damp(s.speed, sp, 8, dt); if (sp > 0.05) { s.ux = vx / sp; s.uz = vz / sp; }
      s.vx = (s.ux || 0) * s.speed; s.vz = (s.uz || 0) * s.speed; s.x += (s.vx + s.svx) * dt; s.z += (s.vz + s.svz) * dt; s.state = run ? 'combat' : 'idle';
      { const k = Math.exp(-7 * dt); s.svx *= k; s.svz *= k; } s.flinch = Math.max(0, s.flinch - dt * 4);
      if (o.h !== undefined) s.h += MO.angDiff(s.h, o.h) * Math.min(1, dt * (o.aim ? 9 : 5));
      s.aim = MO.damp(s.aim, o.aim || 0, 7, dt); s.crouch = MO.damp(s.crouch, o.crouch || 0, 7, dt); s.duck = MO.damp(s.duck, o.duck || 0, 8, dt);
      const R = s.rx, n = Math.ceil(dt / 0.008); for (let q = 0; q < n; q++) for (let i = 0; i < 11; i++) { R[12 + i] += (-EN.RK[i] * R[i] - EN.RC[i] * R[12 + i]) * dt / n; R[i] += R[12 + i] * dt / n; }
      s.pose(dt, sp, 0); };
    const hurt = (zone, dz, dmg) => [1, 0.8, (s, t, dt) => { if (t >= 0 && !s.done) { s.done = true; s.react(zone, 0, dz, dmg, { kind: 'shot', x: s.x + 0.1, z: s.z }); } go(s, dt, 0, 0, { aim: 1 }); }];
    // each: seconds before the film, seconds filmed, one picture of it, and the head's height it must keep to
    const MOVES = {
      walk: [2, 1.1, (s, t, dt) => go(s, dt, 0, 1.35), 1.55, 1.68], jog: [2, 0.8, (s, t, dt) => go(s, dt, 0, 3.7), 1.5, 1.65], sprint: [2, 0.65, (s, t, dt) => go(s, dt, 0, 5.6), 1.48, 1.65],
      aimed: [2, 1, (s, t, dt) => go(s, dt, 0, 2, { aim: 1 }), 1.48, 1.65], left: [2, 0.8, (s, t, dt) => go(s, dt, 2.8, 0, { aim: 1 }), 1.48, 1.65], right: [2, 0.8, (s, t, dt) => go(s, dt, -2.8, 0, { aim: 1 }), 1.48, 1.65],
      back: [2, 0.8, (s, t, dt) => go(s, dt, 0, -2.8, { aim: 1 }), 1.48, 1.65], diagonal: [2, 0.8, (s, t, dt) => go(s, dt, 2, 2, { aim: 1 }), 1.48, 1.65],
      crouched: [2, 1.1, (s, t, dt) => go(s, dt, 0, 2.1, { crouch: 1 }), 1.16, 1.27], crouchedAim: [2, 1.1, (s, t, dt) => go(s, dt, 0, 1.6, { crouch: 1, aim: 1 }), 1.14, 1.25], crouchedLeft: [2, 1, (s, t, dt) => go(s, dt, 1.8, 0, { crouch: 1, aim: 1 }), 1.14, 1.26], low: [2, 1, (s, t, dt) => go(s, dt, 0, 0.9, { crouch: 1, duck: 1 }), 0.8, 0.92],
      start: [1, 1.1, (s, t, dt) => go(s, dt, 0, t < 0 ? 0 : 3.7)], stop: [1.4, 1.1, (s, t, dt) => go(s, dt, 0, t < 0 ? 3.7 : 0, { aim: t < 0 ? 0 : 1 })], corner: [1.5, 1.2, (s, t, dt) => go(s, dt, t < 0.2 ? 0 : 3.7, t < 0.2 ? 3.7 : 0, { h: t < 0.2 ? 0 : 1.57 })], reverse: [1.5, 1.2, (s, t, dt) => go(s, dt, t < 0.2 ? 2.8 : -2.8, 0, { aim: 1 })],
      turn: [1, 1.1, (s, t, dt) => go(s, dt, 0, 0, { aim: 1, h: t < 0 ? 0 : 1.9 })], raise: [1, 0.8, (s, t, dt) => go(s, dt, 0, 0, { aim: t < 0 ? 0 : 1 })], kneel: [1, 0.9, (s, t, dt) => go(s, dt, 0, 0, { aim: 1, crouch: t < 0 ? 0 : 1 })], rise: [1, 0.9, (s, t, dt) => go(s, dt, 0, 0, { aim: 1, crouch: t < 0 ? 1 : 0 })],
      stand: [1, 4, (s, t, dt) => go(s, dt, 0, 0), 1.6, 1.68], limp: [2, 1.2, (s, t, dt) => { s.limp = 1; go(s, dt, 0, 1.3); }],
      hitChest: hurt('chest', -1, 26), hitRifle: hurt('chest', -1, 85), hitLeg: hurt('legL', -1, 26), hitBehind: hurt('chest', 1, 85) };
    const names = only.length ? only : Object.keys(MOVES), out = {}, v = new THREE.Vector3(), SOLE = [['lFt', 0, -0.082, -0.06], ['lFt', 0, -0.075, 0.13], ['rFt', 0, -0.082, -0.06], ['rFt', 0, -0.075, 0.13]];      // (heel and ball of each foot)
    let cv, g, rd, sc, cam; if (shots) { cv = document.createElement('canvas'); cv.width = W * COLS; cv.height = H * names.length; g = cv.getContext('2d'); rd = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); rd.setSize(W, H); sc = new THREE.Scene(); sc.background = new THREE.Color(0x9aa3ab); sc.add(new THREE.GridHelper(40, 80, 0x333333, 0x6b7278)); cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 60); }
    const plain = (o) => { if (o.isMesh && !o.plain) { o.plain = true; o.material = new THREE.MeshNormalMaterial(); } };
    names.forEach((nm, row) => { const [pre, dur, fn] = MOVES[nm], s = EN.actor(kind, 0, 0), m = { slide: 0, under: 0, lo: 9, hi: 0, nan: 0 }, last = []; s.h = 0; s.group.scale.set(1, 1, 1); s.group.removeFromParent(); if (shots) sc.add(s.group);
      const n0 = Math.round(pre / D), N = n0 + Math.round(dur / D), T0 = MO.time; let f = 0;
      for (let i = 0; i <= N; i++) { const t = (i - n0) * D; MO.time = T0 + i * D; fn(s, t, D); s.group.updateMatrixWorld(true); if (i < n0) continue;
        SOLE.forEach((q, k) => { v.set(q[1], q[2], q[3]).applyMatrix4(s.b[q[0]].matrixWorld); if (!isFinite(v.x + v.y + v.z)) m.nan++; const L = last[k], on = v.y < 0.005 && L && L.y < 0.005, d = on ? L.d + Math.hypot(v.x - L.x, v.z - L.z) : 0; m.under = Math.max(m.under, -v.y); m.slide = Math.max(m.slide, d); last[k] = { x: v.x, y: v.y, z: v.z, d: d }; });
        v.set(0, 0.13, 0.02).applyMatrix4(s.b.head.matrixWorld); m.lo = Math.min(m.lo, v.y); m.hi = Math.max(m.hi, v.y);
        if (shots && f < COLS && i - n0 >= f / (COLS - 1) * (N - n0) - 1e-6) { const a = { side: [6.2, 0], front: [0, 6.2], q: [4.4, 4.4] }[view]; s.group.traverse(plain); cam.position.set(s.x + a[0], 1.3, s.z + a[1]); cam.lookAt(s.x, 0.95, s.z); rd.render(sc, cam); g.drawImage(rd.domElement, f * W, row * H, W, H); f++; } }
      if (shots) { g.fillStyle = '#000'; g.font = 'bold 15px sans-serif'; g.fillText(nm + '   slide ' + (m.slide * 100).toFixed(1) + ' cm', 8, row * H + 17); }
      m.want = MOVES[nm].slice(3); out[nm] = m; s.group.removeFromParent(); });
    // what one costs: the time for a thousand pictures of a man at a run
    const s = EN.actor(kind, 0, 0); let t0 = performance.now(); for (let i = 0; i < 1000; i++) go(s, D, 0, 3.7); const ms = performance.now() - t0; s.remove();
    return { out: out, ms: ms, png: shots ? cv.toDataURL('image/png') : '' };
  }, O);
  const lim = O.fps >= 50 ? 0.03 : 0.08;      // (one picture of a landing foot may count as a slide: it covers more in a longer frame)
  for (const k in r.out) { const m = r.out[k]; check(!m.nan && m.slide < lim && m.under < 0.01, k + ': a foot that is down stays put (' + (m.slide * 100).toFixed(1) + ' cm) and on the floor', m); if (m.want.length) check(m.lo > m.want[0] && m.hi < m.want[1], k + ': his head between ' + m.lo.toFixed(2) + ' and ' + m.hi.toFixed(2) + ' m', m.want); }
  console.log('  a thousand pictures of one man: ' + r.ms.toFixed(0) + ' ms'); check(!errs.length, 'no page errors', errs.slice(0, 3));
  if (r.png) { const f = process.env.SHOTS + '/moves-' + O.kind + '-' + O.view + '.png'; fs.writeFileSync(f, Buffer.from(r.png.split(',')[1], 'base64')); console.log('  ' + f); }
  await b.close(); console.log(failed ? failed + ' failed' : 'all ok'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('ERR', e.message.slice(0, 900)); process.exit(1); });
