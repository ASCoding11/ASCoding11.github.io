// The foot he kicks from stays where it is planted. Real chains on an enemy who can't fall: how far each foot slides while its ball is on the ground.
//   node tests/plant.js [hero]      PORT= another server
const { chromium } = require('playwright'), PORT = process.env.PORT || 8000;
// the most a foot may slide in one of these kicks, in cm, as an average (before: dez's kick 29, his whirl 124, pip's hop kick 37)
const MOST = { dez: { kick: 20, whirl: 55 }, pip: { hopKick: 22 } };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  let bad = 0, n = 0; const say = (ok, what) => { n++; if (!ok) bad++; console.log(ok ? '  ok' : ' BAD', what); };
  for (const hero of process.argv[2] ? [process.argv[2]] : Object.keys(MOST)) {
    const p = await b.newPage({ viewport: { width: 320, height: 180 } }), errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 150)));
    await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await p.addInitScript(() => { let s = 1; window.__seed = v => { s = v; }; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; });
    await p.goto(`http://127.0.0.1:${PORT}/e63334287a3deaa3/threeline/?test&ch=brawl&foe=hand&st=brick&q=low&hero=${hero}`);
    await p.waitForFunction('window.TL&&TL.G&&TL.G.running&&TL.G.player', null, { timeout: 60000 });
    const r = await p.evaluate(() => {
      const V = THREE.Vector3, G = TL.G, P = G.player, a = P.actor, dt = 1 / 60, M = {};
      TL.R.draw = () => {}; const tick = k => { TL.In.fake = k || {}; TL.In.update(dt); TL.Main.tick(dt); };
      for (let i = 0; i < 40; i++) tick();
      TL.stopScripts(); G.cine = false; TL.Cam.cine = null; P.frozen = false; P.god = true; TL.Kit.ring = null; TL.slow = () => {}; TL.hitstop = () => {};
      for (const f of G.foes) { f.gone = true; f.alive = false; }
      const X = P.pos.x, Y = P.pos.y, Z = P.pos.z;
      for (let round = 1; round <= 2; round++) for (const every of [13, 22, 30]) {
        window.__seed(round * 7919 + every); P.place(X, Y, Z, 0); for (let i = 0; i < 40; i++) tick(); P.god = true;
        const f = TL.Foes.man('hand', 'clip', X, Y, Z + 1.6, { yaw: Math.PI, hp: 9999, hush: 1 }); let old = null, was = null, cur = null;
        for (let i = 0; i < 300; i++) {
          tick(i % every < 2 ? { fire: 1 } : {}); a.root.updateMatrixWorld(true);
          const y = a.root.position.y, now = (a.moves || []).filter(m => !m.old && !m.def.proc).pop() || null, q = {};
          if (now !== was) { was = now; cur = null; if (now) { cur = M[now.name] = M[now.name] || { n: 0, l: 0, r: 0 }; cur.n++; } }
          for (const s of ['l', 'r']) { q[s] = a.bones['ball_' + s].getWorldPosition(new V()); q[s].h = q[s].y - y; if (old && cur && q[s].h < .05 && old[s].h < .05) cur[s] += Math.hypot(q[s].x - old[s].x, q[s].z - old[s].z); }
          old = q;
        }
        f.gone = true; f.alive = false; if (f.a) f.a.setVisible(false); tick(); G.foes.length = 0;
      }
      return M;
    });
    for (const k in MOST[hero]) {
      const m = r[k] || { n: 0, l: 0, r: 0 }, l = m.l / m.n * 100, d = m.r / m.n * 100;
      say(m.n >= 10, `${hero}, times the ${k} was thrown: ${m.n}   wanted 10 or more`);
      say(Math.max(l, d) <= MOST[hero][k], `${hero}, ${k}: the left foot slides ${l.toFixed(0)} cm on the ground, the right ${d.toFixed(0)} cm   wanted ${MOST[hero][k]} at most`);
    }
    say(!errs.length, `${hero}, page errors: ${errs.length} ${errs[0] || ''}`); await p.close();
  }
  await b.close(); console.log(bad ? `BAD: ${bad}` : `all ok: ${n}`); process.exit(bad ? 1 : 0);
})();
