// The hero coming down from a hop, a full jump and a drop of four metres. Two things went wrong at the moment of touching the floor: both hands jumped 18 to 25 cm
// in one frame (the landing's own move came in over two frames), and a foot that had been planted while still in the air was held 40 cm over the floor.
// A jump is what one frame moves over and above the frames on either side of it, so a fast move that takes several frames is not one.
// The drop comes in at 28 cm a frame and goes straight into a crouch, so its hands are fast by right: only its feet are looked at.
// node tests/land.js [hop,jump,drop]   PORT=8003 compares another copy
const { chromium } = require('playwright');
(async () => {
  const how = (process.argv[2] || 'hop,jump,drop').split(','), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(), errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/groundbreaker/?test&ch=yard&q=low`, { waitUntil: 'load' });
  await p.waitForFunction('window.GB&&GB.G&&GB.G.running&&GB.G.player', null, { timeout: 60000 });
  let bad = 0; const ok = (good, w) => { if (!good) bad++; console.log((good ? '  ok   ' : '  BAD  ') + w); };
  for (const name of how) {
    const r = await p.evaluate(name => {
      const G = GB.G, P = G.player, dt = 1 / 60, V = THREE.Vector3; GB.R.draw = d => GB.emit('drawn', d); GB.stopScripts(); G.cine = false; P.frozen = false; P.god = true;
      const X = window._hx = window._hx || P.pos.x, Z = window._hz = window._hz || P.pos.z, floor = GB.W.floor(X, 50, Z).y, a = P.actor || P.body, tick = () => { GB.In.update(dt); GB.Main.tick(dt); };
      G.foes.slice().forEach(f => { f.alive = false; f.gone = true; }); G.foes.length = 0;
      P.auto = {}; P.can.fly = P.can.leap = true; P.place(X, floor + (name === 'drop' ? 4 : 0), Z, 0); P.vel.set(0, 0, 0); if (name === 'drop') P.setMode('air'); for (let i = 0; i < 50; i++) tick();
      P.can.fly = false; if (name === 'hop') P.can.leap = false; if (name === 'drop') { P.setMode('leap'); P.vel.y = -8; }
      const w = n => a.root.worldToLocal(a.bones[n].getWorldPosition(new V())).multiplyScalar(a.root.scale.x), names = ['hand_l', 'hand_r'], T = { hand_l: [], hand_r: [] }, y = [], feet = [];
      for (let i = 0; i < 260; i++) {
        P.auto = name !== 'drop' && i >= 1 && i < (name === 'hop' ? 3 : 14) ? { jump: 1, _jump: i === 1 } : {}; tick();
        names.forEach(n => T[n].push(w(n))); y.push(a.root.position.y - floor); feet.push(['foot_l', 'foot_r'].map(n => a.bones[n].getWorldPosition(new V()).y - floor));
      }
      P.can.fly = P.can.leap = true;
      let up = 0, on = -1; y.forEach((v, i) => { if (v > .3) up = i; }); for (let i = up; i < y.length; i++) if (y[i] < .02) { on = i; break; }
      let jump = 0, at = '';                                             // from ten frames before the floor to forty after
      for (const n of names) for (let i = Math.max(2, on - 10); i < Math.min(T[n].length - 1, on + 40); i++) {
        const d = k => T[n][k].distanceTo(T[n][k - 1]), j = d(i) - Math.max(d(i - 1), d(i + 1)); if (j > jump) { jump = j; at = n + '@' + (i - on); }
      }
      return { up: Math.max(...y), on, jump: jump * 100, at, foot: Math.max(...feet.slice(on, on + 9).flat()) * 100 };
    }, name);
    ok(r.on > 0 && r.up > .5, `${name}: went up and came down`);
    if (name !== 'drop') ok(r.jump < 10, `${name}: the hands' biggest jump in one frame of landing is ${r.jump.toFixed(1)} cm (${r.at}), at most 10`);
    ok(r.foot < 26, `${name}: the higher ankle is ${r.foot.toFixed(1)} cm over the floor in the nine frames after touching it, at most 26`);
  }
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(bad ? bad + ' wrong' : 'all ok'); process.exit(bad ? 1 : 0);
})();
