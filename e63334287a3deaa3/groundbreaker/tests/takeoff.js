// The hero leaving the ground, from a standstill and from a run at six points of the stride. The jump's pose used to take over in .06 s, so a hand went 47 cm and
// the trailing foot 41 cm in a single frame, measured against the body. It is spread over .13 s now. The jump itself must not get later for it: he is off the
// ground within three frames of the press.
// node tests/takeoff.js   PORT=8003 compares another copy
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(), errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/groundbreaker/?test&ch=yard&q=low`, { waitUntil: 'load' });
  await p.waitForFunction('window.GB&&GB.G&&GB.G.running&&GB.G.player', null, { timeout: 60000 });
  let bad = 0; const ok = (good, w) => { if (!good) bad++; console.log((good ? '  ok   ' : '  BAD  ') + w); };
  for (const steps of [0, 40, 44, 48, 52, 56, 60]) {
    const r = await p.evaluate(steps => {
      const G = GB.G, P = G.player, dt = 1 / 60, V = THREE.Vector3; GB.R.draw = d => GB.emit('drawn', d); GB.stopScripts(); G.cine = false; P.frozen = false; P.god = true;
      const X = window._hx = window._hx || P.pos.x, Z = window._hz = window._hz || P.pos.z, floor = GB.W.floor(X, 50, Z).y, a = P.actor || P.body, tick = () => { GB.In.update(dt); GB.Main.tick(dt); };
      G.foes.slice().forEach(f => { f.alive = false; f.gone = true; }); G.foes.length = 0;
      P.auto = {}; P.can.fly = P.can.leap = true; P.place(X, floor, Z, 0); P.vel.set(0, 0, 0); for (let i = 0; i < 50; i++) tick();
      P.can.fly = P.can.leap = false; const go = steps ? { y: 1 } : {}; P.auto = Object.assign({}, go); for (let i = 0; i < steps; i++) tick();
      const names = ['hand_l', 'hand_r', 'foot_l', 'foot_r'], w = n => a.root.worldToLocal(a.bones[n].getWorldPosition(new V())).multiplyScalar(a.root.scale.x), run = Math.hypot(P.vel.x, P.vel.z), y0 = P.pos.y;
      let was = names.map(w), off = -1, fast = 0, at = '';
      for (let i = 1; i <= 18; i++) {
        P.auto = Object.assign({}, go, i < 3 ? { jump: 1, _jump: i === 1 } : {}); tick(); if (off < 0 && P.pos.y > y0 + .04) off = i;
        const now = names.map(w); now.forEach((v, k) => { const d = v.distanceTo(was[k]) * 100; if (d > fast) { fast = d; at = names[k] + '@' + i; } }); was = now;
      }
      P.can.fly = P.can.leap = true; P.auto = {}; for (let i = 0; i < 90; i++) tick();
      return { run, off, fast, at };
    }, steps);
    const name = steps ? `running for ${steps} frames` : 'standing';
    ok(r.off > 0 && r.off <= 3 && (!steps || r.run > 2.5), `${name}: at ${r.run.toFixed(1)} m/s, off the ground ${r.off} frames after the press, at most 3`);
    ok(r.fast < 30, `${name}: the fastest hand or foot moves ${r.fast.toFixed(1)} cm in one frame against the body (${r.at}), at most 30`);
  }
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(bad ? bad + ' wrong' : 'all ok'); process.exit(bad ? 1 : 0);
})();
