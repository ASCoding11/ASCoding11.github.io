// What somebody new sees. They hold W and Shift, look at the goal a little late, press Jump on the ground and nothing else. In numbers, for each hero in their
// own city: is there a line when they ask for one, can they see who they are playing, and do they go where they look, or onto a wall?
//   node tests/newplayer.js [heroes] [seconds]     PORT compares with another copy of the site
const { chromium } = require('playwright');
(async () => {
  const [, , who, secs] = process.argv, WHO = (who || 'marlow,dez,pip').split(','), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }), CH = { marlow: 1, dez: 2, pip: 3 };
  const LIM = { nothing: 7, hidden: 3, wall: 16, stops: 3, hoops: 9 }; let bad = 0;
  await Promise.all(WHO.map(async w => {
    const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', e => { bad++; console.log('[e]', (e.stack || e.message).slice(0, 400)); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/threeline/?test&q=low&ch=${CH[w]}&cp=0`, { waitUntil: 'load' }); await p.waitForFunction('window.TL&&TL.G.running&&TL.G.player', null, { timeout: 90000 });
    const r = await p.evaluate(({ secs, w }) => {
      let sd = 7; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; if (window.AutoRes) AutoRes.off(); const G = TL.G, dt = 1 / 60; TL.R.draw = d => TL.emit('drawn', d); const tick = k => { TL.In.fake = k; TL.In.update(dt); TL.Main.tick(dt); };
      for (let i = 0; i < 6000 && (G.cine || i < 60); i++) tick({ jump: i % 50 < 3 }); TL.stopScripts(); G.cine = false; TL.Cam.cine = null; TL.Hud.goal(null); G.player.god = true;
      // round the avenues for as long as it is asked: hoops at each half street, always one ahead
      const P = G.player, B = P.b, C = TL.City, st = { nothing: 0, hidden: 0, wall: 0, stops: 0, hoops: 0, small: 0, first: 0, air: 0, n: 0, sp: 0, far: 0 }, path = 'NENWNESENWWNWSSESWSSENE'.repeat(9), r = TL.Kit.route(Math.round(B.c.x / C.CX), Math.round(B.c.z / C.CZ), path.slice(0, 60), { y: 23, wave: 4 }).filter(h => Math.abs(h.x) < C.CX * 4 && Math.abs(h.z) < C.CZ * 4); let ex = 0, js = -99, last = 0, fallen = 0, cam = TL.R.camera, v = new THREE.Vector3(), why = {}, walls = [], first = true, stuck = 0;
      let passed = 0, ended = 0; TL.run(function* () { while (true) { yield* TL.Kit.course(r, { r: 7, on: () => { passed++; stuck = 0; } }); ended++; } }); tick({});
      for (let i = 0; i < secs * 60; i++) {
        const g = TL.Hud.marks.go ? TL.Hud.marks.go.p : r[0], key = { up: 1, sprint: 1 }; if (B.mode === 'ground' && B.t > .7 && i - js > 40) { key.jump = 1; js = i; }
        const e = TL.M.wrap(Math.atan2(g.x - B.c.x, g.z - B.c.z) - TL.Cam.yaw); ex = ex * .88 + e * .12; if (Math.abs(ex) > .12) key.look = [-Math.max(-.05, Math.min(.05, ex * .1)), 0]; const s0 = B.v.length(), m0 = B.mode; tick(key); st.n++; st.sp += B.v.length();
        if (i % 45 === 0) (window.TR = window.TR || []).push(`${(i / 60).toFixed(0)}s #${passed} ${B.mode} v${B.v.length().toFixed(0)} hoop ${Math.hypot(g.x - B.c.x, g.z - B.c.z).toFixed(0)}m off ${(TL.M.wrap(Math.atan2(g.x - B.c.x, g.z - B.c.z) - Math.atan2(B.v.x, B.v.z)) * 57.3).toFixed(0)}deg dy${(g.y - B.c.y).toFixed(0)} at ${B.c.x.toFixed(0)},${B.c.z.toFixed(0)} h ${g.x.toFixed(0)},${g.z.toFixed(0)}`); stuck++; st.worst = Math.max(st.worst || 0, stuck / 60);
        // the line is asked for, he is falling, and there is none
        if (B.mode === 'air' && B.v.y < -1 && B.wait <= .13) { fallen += dt; if (fallen > .35) st.nothing += dt; if (first) st.first = fallen; } else { if (B.mode === 'swing') first = false; fallen = 0; }
        if (B.mode === 'wall') { st.wall++; if (m0 !== 'wall') walls.push({ at: +(i / 60).toFixed(1), from: m0, sp: +s0.toFixed(0), n: 0 }); walls[walls.length - 1].n++; walls[walls.length - 1].run = B.run; walls[walls.length - 1].stam = +(B.stam || 0).toFixed(1); } if (m0 !== 'ground' && s0 > 14 && B.v.length() < s0 * .55) st.stops++;
        cam.updateMatrixWorld(); v.copy(P.cpos).project(cam); const dist = cam.position.distanceTo(P.cpos), onS = Math.abs(v.x) < .97 && Math.abs(v.y) < .97 && v.z < 1, clear = TL.W.los(cam.position.x, cam.position.y, cam.position.z, P.cpos.x, P.cpos.y + .4, P.cpos.z); if (!onS || !P.actor.root.visible || !clear) { st.hidden++; const w = B.mode + (B.mode === 'wall' ? B.run ? ' run' : ' creep' : '') + (!P.actor.root.visible ? ': not drawn' : !onS ? ': out of the picture' : ': something between'); why[w] = (why[w] || 0) + 1; } st.small += 1.9 / (2 * dist * Math.tan(cam.fov * Math.PI / 360));
      }
      const pc = x => +(x / st.n * 100).toFixed(1); return { tr: window.TR, why, walls, nothing: +(st.nothing / secs * 100).toFixed(1), first: +st.first.toFixed(2), hidden: pc(st.hidden), wall: pc(st.wall), stops: +(st.stops / secs * 60).toFixed(1), hoops: +(passed / secs * 60).toFixed(1), worst: +st.worst.toFixed(0), speed: +(st.sp / st.n).toFixed(1), tall: pc(st.small) };
    }, { secs: +(secs || 120), w });
    const no = Object.keys(LIM).filter(k => k === 'hoops' ? r[k] < LIM[k] : r[k] > LIM[k]); if (no.length) bad++; console.log(`${w}: falling with nothing to hold ${r.nothing}% of the time (first fall ${r.first} s) · not to be seen ${r.hidden}% · on a wall ${r.wall}% · stopped dead ${r.stops} a minute · ${r.hoops} hoops a minute (the longest wait for one ${r.worst} s) · ${r.speed} m/s · ${r.tall}% of the picture tall${no.length ? '   BAD ' + no.join(', ') : '   ok'}`); if (process.env.TRACE) console.log(r.tr.join('\n')); if (process.env.WHY) console.log(JSON.stringify(r.why), r.walls.map(q => `${q.at}s ${q.from} ${q.sp}m/s ${(q.n / 60).toFixed(1)}s${q.run ? '' : ' creep'}`).join(' | '));
  })); await b.close(); process.exit(bad ? 1 : 0);
})();
