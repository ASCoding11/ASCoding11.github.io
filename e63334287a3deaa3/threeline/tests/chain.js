// Blow after blow on somebody who doesn't fall: does a hand or a foot jump where one blow runs into the next?
// A jump is one frame in which it goes over 15 cm further than in the frame before and the frame after.
//   node tests/chain.js [dez,marlow,pip] [how many rounds] [first round]      needs a server on 8000 from the repo's root, or PORT=
// Eight rounds are 20,800 frames a hero. The luck is the same every time. December 2026: dez had 8 jumps, up to 23 cm, before the
// kick was given longer to run into the next blow; 2, up to 16 cm, since (a fast jab straight out of a spin). None is the aim.
const { chromium } = require('playwright');
const heroes = (process.argv[2] || 'dez,marlow,pip').split(','), ROUNDS = +(process.argv[3] || 8), FIRST = +(process.argv[4] || 1);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }), errs = []; let bad = 0;
  const ok = (v, min, max, words, unit) => { const f = !(v >= min && v <= max); if (f) bad++; console.log((f ? ' BAD ' : '  ok ') + words + ': ' + v + (unit ? ' ' + unit : '') + (f ? '   wanted ' + min + ' to ' + max : '')); };
  for (const hero of heroes) {
    const p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
    await p.addInitScript(() => { let s = 1; window.__seed = n => { s = n; }; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; });
    await p.route(/\/(stats|gameshop)\.js/, r => r.abort()); // the site's own scripts draw a random number as they load, which would move every number after it; tests/page.js has them in
    await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/threeline/?test&ch=brawl&foe=hand&st=brick&q=low&hero=${hero}`, { waitUntil: 'load' });
    await p.waitForFunction('window.TL&&TL.G&&TL.G.running&&TL.G.player', null, { timeout: 60000 });
    const r = await p.evaluate(([ROUNDS, FIRST]) => {
      const V = THREE.Vector3, G = TL.G, P = G.player, a = P.a || P.actor || P.body, dt = 1 / 60, LIMBS = ['hand_l', 'hand_r', 'foot_l', 'foot_r'], out = []; let n = 0, blows = 0, was = null;
      TL.R.draw = d => TL.emit('drawn', d); const tick = k => { TL.In.fake = k || {}; TL.In.update(dt); TL.Main.tick(dt); };
      for (let i = 0; i < 40; i++) tick(); TL.stopScripts(); G.cine = false; TL.Cam.cine = null; P.frozen = false; P.god = true; TL.Kit.ring = null; TL.slow = () => {}; TL.hitstop = () => {};
      for (const f of G.foes || []) { f.gone = true; f.alive = false; } const X = P.pos.x, Y = P.pos.y, Z = P.pos.z;
      for (let s = FIRST; s < FIRST + ROUNDS; s++) for (const kind of ['hand', 'heavy']) for (const every of [9, 13, 17, 22, 30]) {
        window.__seed(s * 7919 + every); P.place(X, Y, Z, 0); for (let i = 0; i < 40; i++) tick(); P.god = true;
        const f = TL.Foes.man(kind, 'clip', X, Y, Z + 1.6, { yaw: Math.PI, hp: 9999, hush: 1 }), at = [], what = [];
        for (let i = 0; i < 260; i++) {
          tick(i % every < 2 ? { fire: 1 } : {}); n++; a.root.updateMatrixWorld(true);
          const where = b => a.bones[b].getWorldPosition(new V()), hips = where('pelvis'), turn = a.root.quaternion.clone().invert(); at.push(LIMBS.map(b => where(b).sub(hips).applyQuaternion(turn)));
          const now = (a.moves || []).filter(m => !m.old).pop() || null; if (now && now !== was) blows++; was = now; what.push((a.moves || []).map(m => m.name + (m.old ? ' (ending)' : '')).join(' + '));
          TL.R.camera.position.copy(a.root.position).add(f.a.root.position).multiplyScalar(.5).add(new V(3, 1.6, -1));
        }
        LIMBS.forEach((limb, j) => { const d = i => at[i][j].distanceTo(at[i - 1][j]); for (let i = 2; i < at.length - 1; i++) { const x = d(i) - Math.max(d(i - 1), d(i + 1)); if (x > .15) out.push({ x, words: `round ${s}, ${kind}, a blow every ${every}, frame ${i}: ${limb} ${Math.round(x * 100)} cm in ${what[i]}` }); } });
        f.gone = true; f.alive = false; tick();
      }
      return { out, n, blows };
    }, [ROUNDS, FIRST]);
    for (const o of r.out) console.log('       ' + o.words);
    ok(r.blows, ROUNDS * 60, 1e9, `${hero}, blows thrown in ${r.n} frames`);
    ok(r.out.length, 0, Math.ceil(ROUNDS * 3 / 8), `${hero}, times a hand or a foot jumps`);
    ok(Math.round(Math.max(0, ...r.out.map(o => o.x)) * 100), 0, 17, `${hero}, the biggest of them`, 'cm'); await p.close();
  }
  ok(errs.length, 0, 0, 'page errors' + (errs[0] ? ' ' + errs[0] : '')); await b.close(); console.log(bad ? 'BAD: ' + bad : 'all ok'); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.log('BAD ' + String(e).slice(0, 400)); process.exit(1); });
