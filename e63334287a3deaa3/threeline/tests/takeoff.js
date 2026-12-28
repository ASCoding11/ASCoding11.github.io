// Leaving the ground: no hand or foot may snap when he jumps, standing or at a run.
//
// The jumping pose took over at a third of the way every frame (`rate = 24` in the off-the-ground part of hero.js), so on the second frame after the
// press his hands went 25-40 cm in one go, and standing still a foot went 31.
//
//   node tests/takeoff.js [heroes]     every hero: from standing, and from full speed at six points of the stride. PORT=8003 compares another copy
const { chromium } = require('playwright'), PORT = process.env.PORT || 8000, MOST = { pip: 23, dez: 29, marlow: 27 }, FAST = { pip: 8, dez: 9, marlow: 7 };   // cm in one frame (their arms are not the same length); m a second
let bad = 0, n = 0;
const ok = (good, w) => { n++; if (!good) bad++; console.log((good ? '  ok   ' : '  BAD  ') + w); };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const one = async hero => {
    const p = await b.newPage({ viewport: { width: 480, height: 300 } }), errs = [];
    p.on('pageerror', e => errs.push(String(e).slice(0, 120)));
    if (process.env.RATE) await p.route(/js\/hero\.js/, async r => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace(/if \(ps > 0\) rate = \d+;/, `if (ps > 0) rate = ${process.env.RATE};`) }); });
    await p.goto(`http://127.0.0.1:${PORT}/e63334287a3deaa3/threeline/?test&ch=brawl&foe=hand&st=brick&q=low&hero=${hero}`);
    await p.waitForFunction('window.TL&&TL.G&&TL.G.running&&TL.G.player', null, { timeout: 90000 });
    const r = await p.evaluate(fast => {
      const G = TL.G, P = G.player, dt = 1 / 60, out = [];
      TL.R.draw = d => TL.emit('drawn', d);
      const t = k => { TL.In.fake = k || {}; TL.In.update(dt); TL.Main.tick(dt); };
      for (let i = 0; i < 40; i++) t();
      TL.stopScripts(); G.cine = false; TL.Cam.cine = null; P.frozen = false; TL.Kit.ring = null; TL.slow = () => {}; TL.hitstop = () => {}; P.god = true;
      const a = P.actor || P.body, home = P.pos.clone(), KEY = ['hand_l', 'hand_r', 'foot_l', 'foot_r'];
      (TL.Foes.list || G.foes || []).forEach(f => { f.wait = 999; if (f.pos) f.pos.x += 60; });
      const at = () => KEY.map(k => a.bones[k].getWorldPosition(new THREE.Vector3()).sub(a.root.position));   // against his body: the run itself is not a snap
      const speed = go => { const q = P.pos.clone(); t(go); return Math.hypot(P.pos.x - q.x, P.pos.z - q.z) * 60; };
      let clear = -1;
      const WAYS = [[0, -1], [0, 1], [1, 0], [-1, 0]];
      const jump = (run, stick) => {
        P.place(home.x, home.y, home.z, 0);
        for (let i = 0; i < 45; i++) t();
        const go = run ? { stick } : {};
        for (let i = 0; i < run; i++) t(go);
        const sp = speed(go), y0 = P.pos.y;
        let prev = at(), off = 0, most = 0, what = '', last = P.pos.clone(), slow = sp;
        for (let i = 1; i <= 8; i++) {
          t(Object.assign({}, go, { jump: 1, _jump: i === 1 }));
          slow = Math.min(slow, Math.hypot(P.pos.x - last.x, P.pos.z - last.z) * 60); last = P.pos.clone();
          if (!off && P.pos.y > y0 + 0.02) off = i;
          const w = at(); w.forEach((v, k) => { const d = v.distanceTo(prev[k]) * 100; if (d > most) { most = d; what = KEY[k] + ' on frame ' + i; } }); prev = w;
        }
        for (let i = 0; i < 90; i++) t();
        return { run, sp, free: slow > fast * 0.9, off, most, what };
      };
      /* a way with nothing in it: still at full speed after a second */
      for (let w = 0; w < 4; w++) { const s = WAYS[w]; P.place(home.x, home.y, home.z, 0); for (let i = 0; i < 20; i++) t(); for (let i = 0; i < 75; i++) t({ stick: s }); if (speed({ stick: s }) > fast) { clear = w; break; } }
      out.push(jump(0));
      /* a run that bumped into something says nothing about the jump: try again, the other ways too */
      if (clear >= 0) for (const run of [40, 44, 48, 52, 56, 60]) for (let k = 0; k < 12; k++) { const j = jump(run, WAYS[(clear + (k >> 1)) % 4]); if (j.free) { out.push(j); break; } }
      return out;
    }, FAST[hero]);
    const runs = r.filter(x => x.run);
    ok(runs.length === 6, `${hero}: ${runs.length} of 6 running jumps had a clear way`);
    for (const x of [r[0], ...runs]) ok(x.off > 0 && x.off <= 3 && x.most <= MOST[hero], `${hero} ${x.run ? 'running (' + x.run + ' frames, ' + x.sp.toFixed(1) + ' m/s)' : 'standing'}: ${x.what} went ${x.most.toFixed(1)} cm in one frame (at most ${MOST[hero]}), off the ground on frame ${x.off}`);
    ok(!errs.length, `${hero}: no errors${errs.length ? ': ' + errs[0] : ''}`);
    await p.close();
  };
  for (const h of (process.argv[2] || 'pip,dez,marlow').split(',')) await one(h);
  await b.close();
  console.log(bad ? `\n${bad} of ${n} BAD` : `\nall ok: ${n}`);
  process.exitCode = bad ? 1 : 0;
})();
