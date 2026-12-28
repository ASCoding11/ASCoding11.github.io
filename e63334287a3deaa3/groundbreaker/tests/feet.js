// Letting go of the stick at a run, at eight points of the stride. The body used to be standing still while the feet were still gliding along the floor under it,
// up to a metre: the hold that plants a foot waited for the running blend to fade, and the braking legs only came in as it did. The braking step starts with
// the braking now, and a foot is planted as soon as the body has stopped. Then one step the other way straight out of a stop: the brake must let go of the legs.
// The planted step must not be a snap either: no foot more than 28 cm in one frame against the body.
// node tests/feet.js   PORT=8003 compares another copy
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(), errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/groundbreaker/?test&ch=yard&q=low`, { waitUntil: 'load' });
  await p.waitForFunction('window.GB&&GB.G&&GB.G.running&&GB.G.player', null, { timeout: 60000 });
  let bad = 0; const ok = (good, w) => { if (!good) bad++; console.log((good ? '  ok   ' : '  BAD  ') + w); };
  const one = (steps, again) => p.evaluate(([steps, again]) => {
    const G = GB.G, P = G.player, dt = 1 / 60, V = THREE.Vector3; GB.R.draw = d => GB.emit('drawn', d); GB.stopScripts(); G.cine = false; P.frozen = false; P.god = true;
    const X = window._hx = window._hx || P.pos.x, Z = window._hz = window._hz || P.pos.z, floor = GB.W.floor(X, 50, Z).y, a = P.actor || P.body, tick = () => { GB.In.update(dt); GB.Main.tick(dt); };
    G.foes.slice().forEach(f => { f.alive = false; f.gone = true; }); G.foes.length = 0;
    P.auto = {}; P.can.fly = P.can.leap = true; P.place(X, floor, Z, 0); P.vel.set(0, 0, 0); for (let i = 0; i < 90; i++) tick();
    const names = ['foot_l', 'foot_r'], w = n => a.bones[n].getWorldPosition(new V()), near = n => a.root.worldToLocal(w(n)).multiplyScalar(a.root.scale.x), rest = names.map(n => w(n).y);
    P.can.fly = P.can.leap = false; P.auto = { y: 1 }; for (let i = 0; i < steps; i++) tick();
    const run = Math.hypot(P.vel.x, P.vel.z), slid = [0, 0]; let was = names.map(w), body = P.pos.clone(), still = -1, held = 0, fast = 0, by = names.map(near);
    for (let i = 1; i <= 70; i++) {
      P.auto = again && i >= again ? { y: 1 } : {}; tick();
      const now = names.map(w), v = Math.hypot(P.pos.x - body.x, P.pos.z - body.z) / dt; if (still < 0 && v < .5) still = i;
      if (again && i > again + 12 && a.moves.some(m => m.name === 'halt')) held++;
      if (v < .5) now.forEach((q, k) => { if (q.y < rest[k] + .03 && was[k].y < rest[k] + .03) slid[k] += Math.hypot(q.x - was[k].x, q.z - was[k].z) * 100; });
      const own = names.map(near); own.forEach((q, k) => { fast = Math.max(fast, q.distanceTo(by[k]) * 100); }); by = own;
      was = now; body = P.pos.clone();
    }
    P.auto = {}; P.can.fly = P.can.leap = true; for (let i = 0; i < 90; i++) tick();
    return { run, still, slid, held, fast };
  }, [steps, again]);
  for (const steps of [36, 40, 44, 48, 52, 56, 60, 64]) {
    const r = await one(steps, 0);
    ok(r.run > 4 && r.still > 0 && r.still < 20, `running for ${steps} frames: from ${r.run.toFixed(1)} m/s the body has stopped after ${r.still} frames, under 20`);
    ok(Math.max(...r.slid) < 15, `running for ${steps} frames: with the body stopped the feet slide ${r.slid.map(x => x.toFixed(1)).join(' and ')} cm on the floor, under 15`);
    ok(r.fast < 28, `running for ${steps} frames: no foot moves more than ${r.fast.toFixed(1)} cm in one frame against the body, at most 28`);
  }
  const r = await one(50, 6);
  ok(!r.held, `running again 6 frames into the stop: the brake still holds the legs in ${r.held} later frames, none allowed`);
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(bad ? bad + ' wrong' : 'all ok'); process.exit(bad ? 1 : 0);
})();
