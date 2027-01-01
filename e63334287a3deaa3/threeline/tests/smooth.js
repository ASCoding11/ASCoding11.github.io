// Four flights through the city: does a hand or a foot jump from one frame to the next, or the whole body turn round at once?
// Where a hero goes from the air to a wall, from creeping to running on it, or off a line, two poses are laid over each other. The jump is how much further a hand
// or foot moves from the hips in one frame than in the frame before. No blows are thrown, so nothing is meant to be that sudden.
//   node tests/smooth.js [heroes] [seconds]      needs a server on 8000 from the repo's root, or PORT=     SD=1,2 other flights     ALL=1 every jump over 25 cm
// December 2026, 60 seconds: before, marlow had 26 over 40 cm (up to 71), dez 23 (74) and pip 6 (101: the arm swapped sides). Then 0, 3 and 0 on that one flight.
// Three more flights showed what one had missed: 6 of the 12 failed (up to 88 cm, and the whole body 79 degrees round in one frame). Since: at most 42 cm and 25 degrees, see LIM.
const { chromium } = require('playwright');
const CH = { marlow: 1, dez: 2, pip: 3 }, LIM = { most: 45, over: 3, turn: 30 }, who = (process.argv[2] || 'marlow,dez,pip').split(','), secs = +(process.argv[3] || 60), SD = (process.env.SD || '5555,1,3,4').split(',').map(Number);
(async () => {
  let bad = 0;
  const fly = async ([w, sd]) => {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
    try {
      const p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.on('pageerror', e => { bad++; console.log('[e]', String(e.stack || e).slice(0, 300)); });
      await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
      await p.route(/\/(stats|gameshop)\.js/, r => r.abort()); // the site's own scripts draw a random number as they load, which would move every number after it; tests/page.js has them in
      await p.addInitScript(sd => { let s = sd; window.AudioContext = window.webkitAudioContext = undefined; window.__seed = v => { s = v; }; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }, sd);
      await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/threeline/?test&q=low&ch=${CH[w]}&cp=0`, { waitUntil: 'load' });
      await p.waitForFunction('window.TL&&TL.G.running&&TL.G.player', null, { timeout: 90000 });
      const r = await p.evaluate(({ secs, sd }) => {
        window.__seed(sd); if (window.AutoRes) AutoRes.off(); const G = TL.G, dt = 1 / 60; TL.R.draw = d => TL.emit('drawn', d);
        const tick = k => { TL.In.fake = k; TL.In.update(dt); TL.Main.tick(dt); };
        for (let i = 0; i < 6000 && (G.cine || i < 60); i++) tick({ jump: i % 50 < 3 });
        TL.stopScripts(); G.cine = false; TL.Cam.cine = null; TL.Hud.goal(null); G.player.god = true;
        const P = G.player, B = P.b, C = TL.City, V = THREE.Vector3, bones = ['hand_l', 'hand_r', 'foot_l', 'foot_r'], was = {}, list = [], walls = { on: 0, run: 0 }, h = new V(), q = new V(), Y = new V(0, 1, 0), F = [new THREE.Quaternion(), new THREE.Quaternion()], turn = { d: 0, t: 0, how: '' }; let ex = 0, js = -99;
        const hoops = TL.Kit.route(Math.round(B.c.x / C.CX), Math.round(B.c.z / C.CZ), 'NENWNESENWWNWSSESWSSENE'.repeat(3).slice(0, 60), { y: 23, wave: 4 }).filter(o => Math.abs(o.x) < C.CX * 4 && Math.abs(o.z) < C.CZ * 4);
        TL.run(function* () { while (true) yield* TL.Kit.course(hoops, { r: 7 }); }); tick({});
        for (let i = 0; i < secs * 60; i++) {
          const g = TL.Hud.marks.go ? TL.Hud.marks.go.p : hoops[0], key = { up: 1, sprint: 1 }, m0 = B.mode, run0 = B.run; if (B.mode === 'ground' && B.t > .7 && i - js > 40) { key.jump = 1; js = i; }
          const e = TL.M.wrap(Math.atan2(g.x - B.c.x, g.z - B.c.z) - TL.Cam.yaw); ex = ex * .88 + e * .12; if (Math.abs(ex) > .12) key.look = [-Math.max(-.05, Math.min(.05, ex * .1)), 0];
          tick(key); if (B.mode === 'wall' && m0 !== 'wall') walls.on++; if (B.mode === 'wall' && B.run && !(m0 === 'wall' && run0)) walls.run++;
          P.actor.root.updateMatrixWorld(true); P.actor.bones.pelvis.getWorldPosition(h);
          F[i & 1].setFromAxisAngle(Y, P.actor.root.rotation.y).multiply(P.actor.tilt); const d = Math.round(F[0].angleTo(F[1]) * 57.3); if (i > 30 && d > turn.d) { turn.d = d; turn.t = +(i / 60).toFixed(2); turn.how = `${m0} to ${B.mode}`; }
          for (const k of bones) {
            const now = P.actor.bones[k].getWorldPosition(q).sub(h).clone(), o = was[k] = was[k] || []; o.push(now); if (o.length > 3) o.shift(); if (o.length < 3) continue;
            const cm = Math.round(100 * Math.hypot(o[2].x - 2 * o[1].x + o[0].x, o[2].y - 2 * o[1].y + o[0].y, o[2].z - 2 * o[1].z + o[0].z));
            if (cm > 25) list.push({ cm, k, t: +(i / 60).toFixed(2), how: `${m0} to ${B.mode}${B.mode === 'wall' ? B.run ? ' running' : ' creeping' : ''}` });
          }
        }
        return { list: list.sort((a, b) => b.cm - a.cm), walls, turn };
      }, { secs, sd });
      const most = r.list.length ? r.list[0].cm : 0, over = r.list.filter(j => j.cm > 40).length, no = most > LIM.most || over > LIM.over || r.turn.d > LIM.turn || r.walls.on < 5; if (no) bad++;
      console.log(`${no ? ' BAD ' : '  ok '}${w} ${sd}: ${most} cm at most (${LIM.most}), ${over} over 40 cm (${LIM.over}); body ${r.turn.d}° (${LIM.turn}) at ${r.turn.t} s, ${r.turn.how}; on a wall ${r.walls.on} times, ${r.walls.run} runs started`);
      for (const j of r.list.slice(0, process.env.ALL ? 99 : no ? 6 : 1)) console.log(`       ${j.cm} cm ${j.k} at ${j.t} s, ${j.how}`);
    } catch (e) { bad++; console.log(' BAD ' + w + ': ' + String(e).slice(0, 200)); } finally { await b.close(); }
  };
  // two browsers at a time, no more
  const todo = SD.flatMap(s => who.map(w => [w, s])); await Promise.all([0, 1].map(async () => { while (todo.length) await fly(todo.shift()); }));
  console.log(bad ? bad + ' BAD' : 'all ok'); process.exit(bad ? 1 : 0);
})();
