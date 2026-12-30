// Turning back at a run: the feet must not skate.
//
// With the stick pulled straight back at full speed the running legs simply kept going while the body slid to a stop, spun round and set off again,
// so a pressed foot was dragged 60-75 cm over the floor on average, and up to 150. Now the hero brakes with a foot out in front (`about` in chars.js)
// and goes round over it (`AP.pivot`), and the run starts again at the stride that foot is in.
//
//   node tests/feet.js [heroes]     every hero: 24 turns each, from 24 points of the stride. PORT=8005 compares another copy
// Chance is seeded anew for each turn and whatever he was doing is cleared first, so a turn is the same turn every time; SD=21 tries another seed.
const { chromium } = require('playwright'), PORT = process.env.PORT || 8000, SD = +(process.env.SD || 7);
let bad = 0, n = 0;
const ok = (good, w) => { n++; if (!good) bad++; console.log((good ? '  ok   ' : '  BAD  ') + w); };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const one = async hero => {
    const p = await b.newPage({ viewport: { width: 480, height: 300 } }), errs = [];
    p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
    await p.addInitScript(sd => { let s = sd; window.AudioContext = window.webkitAudioContext = undefined; window.__seed = v => { s = v; }; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }, SD);
    await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    await p.goto(`http://127.0.0.1:${PORT}/e63334287a3deaa3/threeline/?test&ch=brawl&st=brick&q=low&hero=${hero}`);
    await p.waitForFunction('window.TL&&TL.G.running&&TL.G.player', null, { timeout: 90000 });
    const R = await p.evaluate(SD => {
      const G = TL.G, P = G.player, B = P.b, a = P.actor, dt = 1 / 60, V = THREE.Vector3, R = []; TL.R.draw = () => {}; P.god = true;
      const tick = f => { TL.In.fake = f || {}; TL.In.update(dt); TL.Cam.yaw = 0; TL.Main.tick(dt); };
      for (let i = 0; i < 40; i++) tick();
      TL.stopScripts(); G.cine = false; TL.Cam.cine = null; P.frozen = false; TL.Kit.ring = null;
      G.foes.slice().forEach(f => { f.alive = false; f.gone = true; if (f.a) f.a.setVisible(false); }); G.foes.length = 0;   // the yard sends one in: nobody may stand in the lane
      const w = () => ['foot_l', 'foot_r'].map(k => a.bones[k].getWorldPosition(new V())), Y = P.pos.y;
      // a clear 20 m of roof: the city puts vents and huts where it likes, and a hero stopped by one isn't turning
      const free = (x, z) => { for (const dx of [-1.2, -.4, .4, 1.2]) { for (const h of [.25, .7, 1.4]) if (TL.W.ray(x + dx, Y + h, z, 0, 0, 1, 20)) return 0; for (let d = 0; d <= 20; d += 2) { const g = TL.W.ray(x + dx, Y + 1, z + d, 0, -1, 0, 1.3); if (!g) return 0; } } return 1; };
      let X = null, Z = 0; for (let r = 0; r < 60 && X === null; r++) for (let q = 0; q < 24 && X === null; q++) { const x = P.pos.x + r * Math.cos(q * .2618), z = P.pos.z - 10 + r * Math.sin(q * .2618); if (free(x, z)) { X = x; Z = z; } }
      if (X === null) throw new Error('no clear stretch of roof');
      for (let steps = 30; steps <= 76; steps += 2) {
        window.__seed(SD + steps); P.reset(); a.stopFull(.01); P.place(X, Y, Z, 0); B.v.set(0, 0, 0); for (let i = 0; i < 70; i++) tick();
        const rest = w().map(q => q.y); for (let i = 0; i < steps; i++) tick({ stick: [0, 1] });
        const dir = Math.sign(B.v.z), r = { steps, brake: 0, drag: 0, air: 0, jump: 0, back: 0, from: Math.abs(B.v.z) }; let was = w();
        for (let i = 1; i <= 40; i++) {
          tick({ stick: [0, -1] }); const now = w(); if (!r.back && B.v.z * dir < -3) r.back = i;
          if (i <= 30) {
            now.forEach((q, k) => {
              if (i > 13) r.jump = Math.max(r.jump, q.distanceTo(was[k]) * 100);
              if (q.y < rest[k] + .03 && was[k].y < rest[k] + .03) r[i > 13 ? 'drag' : 'brake'] += Math.hypot(q.x - was[k].x, q.z - was[k].z) * 100;
            });
            if (i > 13 && now.every((q, k) => q.y > rest[k] + .04)) r.air++;
          }
          was = now;
        }
        for (let i = 0; i < 40; i++) tick(); R.push(r);
      }
      return R;
    }, SD);
    const top = k => R.reduce((m, r) => r[k] > m[k] ? r : m), mean = k => R.reduce((s, r) => s + r[k], 0) / R.length, f = v => v.toFixed(0), at = k => `${f(top(k)[k])} (after ${top(k).steps} frames)`;
    ok(R.every(r => r.from > 4), `${hero}: every turn starts from a run (slowest ${Math.min(...R.map(r => r.from)).toFixed(1)} m/s)`);
    ok(R.every(r => r.back > 0) && top('back').back <= 26, `${hero}: running the other way at 3 m/s after at most ${at('back')} frames, limit 26`);
    ok(mean('drag') < 30, `${hero}: a pressed foot is dragged ${f(mean('drag'))} cm in the turn on average, under 30`);
    ok(top('drag').drag < 80, `${hero}: and at worst ${at('drag')} cm, under 80`);
    ok(mean('brake') < 35, `${hero}: braking, ${f(mean('brake'))} cm on average, under 35 (worst ${at('brake')})`);
    ok(top('air').air <= 13, `${hero}: both feet off the floor for at most ${at('air')} of the 17 frames, limit 13 (average ${f(mean('air'))})`);
    ok(top('jump').jump < 45, `${hero}: no foot moves more than ${at('jump')} cm in one frame, under 45`);
    ok(!errs.length, `${hero}: no errors ${errs[0] || ''}`);
    await p.close();
  };
  await Promise.all((process.argv[2] || 'pip,dez,marlow').split(',').map(one));
  await b.close();
  console.log(bad ? `\n${bad} of ${n} BAD` : `\nall ok: ${n}`);
  process.exitCode = bad ? 1 : 0;
})();
