// The bosses who are people: a blow he feels moves him, a round ends with him on his back and up again inside the ring, and the end of the fight looks like one.
//   node tests/boss.js [crake,halogen,giant,engine]        PORT=... for another copy of the site, to compare before and after
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }); let bad = 0;
  const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + s); };
  for (const who of (process.argv[2] || 'crake,halogen,giant').split(',').filter(w => w !== 'engine')) {
    const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(); p.on('pageerror', e => say(false, who + ': ' + e.message.slice(0, 200))); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/threeline/?test&q=low&ch=brawl&boss=${who}` + (who === 'giant' ? '&all=1&hero=pip' : '')); await p.waitForFunction('window.TL&&TL.G&&TL.G.running&&TL.G.player', null, { timeout: 90000 });
    const r = await p.evaluate(() => {
      const G = TL.G, P = G.player, V = THREE.Vector3, dt = 1 / 60, o = { rounds: [], downs: 0 }; TL.R.draw = d => TL.emit('drawn', d); P.god = true; TL.on('bossDown', () => o.downs++);
      const tick = k => { TL.In.fake = k || {}; TL.In.update(dt); TL.Main.tick(dt); }, run = (s, f) => { for (let i = 0; i < s * 60; i++) { tick(); if (f && f(i) === false) return i / 60; } return s; };
      run(3, () => !G.level.boss); const m = G.level.boss, ar = G.level.ar, head = () => m.a.bones.Head.getWorldPosition(new V()).y - ar.y, up = head(), wait = () => run(12, () => !!(m.rag || m.upT > 0)); run(.5);
      const stand = (dx, dz) => P.place(TL.M.clamp(m.pos.x + dx, ar.x0, ar.x1), m.pos.y, TL.M.clamp(m.pos.z + dz, ar.z0, ar.z1), Math.atan2(-dx, -dz)), hit = (kind, how, dmg, x, z) => m.hurt(dmg, { kind, how, dir: new V(x, .1, z), at: m.aim.clone(), by: P, strong: true });
      // one punch while he is open: it moves him, and it bends him the way that punch does
      stand(0, -1.4); run(.3); m.open = 3; const p0 = m.pos.clone(); hit('strike', 'hook', 5, 0, 1); o.kind = m.a._hb ? Math.abs(m.a._hb.v[2]) : 0; run(.4, () => { m.open = Math.max(m.open, 1); }); o.moved = m.pos.distanceTo(p0);
      // the camera, one against one and close
      if (!m.giant) { stand(0, -1.6); run(1.6, () => { stand(0, -1.6); m.wait = 2; m.st = 'round'; m.dest = null; }); o.cam = TL.R.camera.position.distanceTo(P.cpos); }
      // his own blows at somebody four steps off: how fast the arms go up in the warning, and how long a blow goes on after it lands
      o.up = o.after = o.blows = 0; let q0 = null, mv = null, was = '', n = 0, since = 0; run(24, () => {
        if (m.st === 'round' && !(m.open > 0)) { if (m.wait > .85) m.wait = .85; /* the shortest wait in the game */ stand(0, -4); } m.a.root.updateMatrixWorld(true);
        const q = ['hand_l', 'hand_r'].map(b => m.a.root.worldToLocal(m.a.bones[b].getWorldPosition(new V()))); if (m.st === 'wind' && was !== 'wind') { n = 0; o.blows++; mv = m.a.moves.filter(x => x.def.hit).pop(); since = 0; }
        if (m.st === 'wind' && n++ < 24 && q0) o.up = Math.max(o.up, q[0].distanceTo(q0[0]), q[1].distanceTo(q0[1]));
        if (mv && mv.t > mv.def.hit[0]) { if (m.a.moves.includes(mv) && mv.env > .05) o.after = Math.max(o.after, since += dt); else mv = null; } q0 = q; was = m.st; }); m.wait = 2; run(1);
      // two rounds, each ended at the very edge of the ring, with a blow that would send him over it
      for (let n = 0; n < m.rounds - 1; n++) { m.pos.x = n ? ar.x0 : ar.x1; for (m.pos.z = (ar.z0 + ar.z1) / 2; m.pos.z < ar.z1 && TL.W.blocked(m.pos.x, ar.y + .1, m.pos.z, 1.2, 2); m.pos.z += .5); m.pp.copy(m.pos); stand(n ? 2 : -2, 0); run(.1); m.open = 3; hit('finish', 'haymaker', 9999, n ? -1 : 1, 0); const hp = m.hp, q = { low: 9, r: m.round }; let h = 0; run(1.6, () => { const y = head(); q.low = Math.min(q.low, y); if (y < .7 && !h++) hit('strike', 'jab', 50, 1, 0); }); if (!h) hit('strike', 'jab', 50, 1, 0); q.t = wait(); run(1); q.up = head(); q.hp = hp - m.hp; q.in = m.pos.x >= ar.x0 - .1 && m.pos.x <= ar.x1 + .1 && Math.abs(m.pos.y - TL.W.ground(m.pos.x, m.pos.z, m.pos.y + 1, 1).y) < .3; q.on = run(12, () => m.st !== 'wind'); q.live = m.alive && !m.off; o.rounds.push(q); }
      stand(0, -2); run(.1); m.open = 3; hit('finish', 'haymaker', 9999, 0, 1); o.off = m.off; run(3.2); o.end = m.gone ? 0 : head(); o.stars = m.open > 0; o.gone = !!m.gone; o.up0 = up; o.giant = !!m.giant; return o; });
    if (!r.giant) { say(r.moved > .15, `${who}: a punch moves him ${r.moved.toFixed(2)} m (at least .15)`); say(r.cam < 4.9, `${who}: one against one, the camera is ${r.cam.toFixed(1)} m away (at most 4.9)`); }
    say(r.blows > 3 && r.up < .2, `${who}: ${r.blows} blows, and his arms go up at ${(r.up * 100).toFixed(0)} cm a frame at most (under 20)`);
    say(r.after < 1, `${who}: a blow is over ${r.after.toFixed(2)} s after it lands (under 1)`);
    say(r.kind > 2, `${who}: a hook turns him, rather than any blow at all bending him the same way (${r.kind.toFixed(1)}, at least 2)`);
    r.rounds.forEach((q, i) => { if (!r.giant) { say(q.low < .7, `${who}: the end of round ${i + 1} puts him on the ground: his head comes down to ${q.low.toFixed(2)} m (at most .7)`); say(q.hp < .01, `${who}: and nobody can hurt him there`); say(q.t < 5 && q.up > r.up0 * .75, `${who}: he is up again (${q.up.toFixed(2)} m)`); } say(q.in && q.live, `${who}: still in the ring, though it was a blow over the edge`); say(q.on < 12, `${who}: and the fight goes on, his next blow comes after ${q.on.toFixed(1)} s`); });
    say(r.downs === 1 && r.off, `${who}: beaten once`); say(r.giant ? r.gone : r.end < .8, r.giant ? `${who}: it comes apart, there was nobody inside` : `${who}: three seconds later he is on the ground (his head at ${r.end.toFixed(2)} m, at most .8)`); say(!r.stars, `${who}: and no stars go round his head`); await p.context().close();
  }
  // the two machines: somebody who dodges when the line trembles, as he was taught, and stands at every distance a ring reaches
  if (!process.argv[2] || /engine/.test(process.argv[2])) for (const [ch, cp] of [[3, 5], [5, 5]]) {
    const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(); p.on('pageerror', e => say(false, 'chapter ' + ch + ': ' + e.message.slice(0, 200))); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/threeline/?test&q=low&ch=${ch}&cp=${cp}`); await p.waitForFunction('window.TL&&TL.G&&TL.G.running&&TL.G.player', null, { timeout: 90000 });
    const r = await p.evaluate(() => {
      const G = TL.G, P = G.player, dt = 1 / 60, o = { rings: 0, hurt: 0, cue: 0, cues: 0, jump: 0, jumped: 0, seen: 0, looks: 0, tall: 0 }; TL.R.draw = d => TL.emit('drawn', d); const tick = k => { TL.In.fake = k || {}; TL.In.update(dt); TL.Main.tick(dt); };
      let i = 0; for (; i < 7200 && !(!G.cine && G.foes.some(f => f.alive && f.boss)); i++) tick({ jump: i % 50 < 3 }); const m = G.foes.find(f => f.alive && f.boss); let hurt = 0, near = 0; const hu = P.hurt, nm = P.nearMiss; P.hurt = function () { hurt++; }; P.nearMiss = function () { near++; return nm && nm.apply(P, arguments); };
      // (each ring by itself: the machine is made to choose it, and nothing else is let near)
      const turn = (d, how) => { m.n = 0; m.open = 0; m.st = 'round'; m.wait = 9; TL.Machines.clear(); for (let j = 0; j < 90; j++) tick(); const a = 2.2 + d; P.place(m.pos.x + Math.sin(a) * d, m.pos.y, m.pos.z + Math.cos(a) * d, a + Math.PI); P.hp = P.hpMax; hurt = near = 0; m.n = 0; m.wait = 0; m.round = 1; let dg = 0, first = -1, hit = -1, gone = -1; for (let j = 0; j < 260; j++) { const k = {}; if (m.st !== 'wind' && j > 5) m.wait = 9; if (P.danger > .5 && first < 0) { first = j; } if (first >= 0 && j - first >= 6 && j - first < 9) k[how] = 1; tick(k); if (hit < 0 && (hurt || near)) hit = j; } return { hurt, first, hit }; };
      for (const d of [4, 6, 8, 10, 12, 14]) { const q = turn(d, 'dodge'); o.rings++; if (q.hurt || q.first < 0) o.hurt++; const n = turn(d, 'none'); if (n.hit > 0 && n.first >= 0) { o.cues++; o.cue = Math.max(o.cue, (n.hit - n.first) / 60); o.least = Math.min(o.least || 9, (n.hit - n.first) / 60); } const u = turn(d, 'jump'); o.jump++; if (!u.hurt) o.jumped++; }
      // how tall he is in the picture, in the fight
      P.hurt = hu; P.place(m.pos.x + 9, m.pos.y, m.pos.z, -1.57); TL.Cam.yaw = -1.57; m.wait = 9; m.st = 'round'; for (let j = 0; j < 180; j++) { m.wait = 9; tick(); } const V = THREE.Vector3, cam = TL.R.camera; cam.updateMatrixWorld(); const y = n => P.actor.bones[n].getWorldPosition(new V()).project(cam).y; o.tall = Math.abs(y('Head') - y('foot_l')) / 2 * 100; return o; });
    say(r.hurt === 0, `chapter ${ch}: of ${r.rings} rings dodged when the line trembles, ${r.hurt} hit him anyway (none may)`); say(r.cues === r.rings && r.least > .25 && r.cue < .5, `chapter ${ch}: the line trembles ${(r.least || 0).toFixed(2)} to ${r.cue.toFixed(2)} s before a ring gets there (.25 to .5, as with any blow), for ${r.cues} of ${r.rings}`); say(r.jumped === r.jump, `chapter ${ch}: ${r.jumped} of ${r.jump} jumped over on the same cue`); say(r.tall > 10.5, `chapter ${ch}: he is ${r.tall.toFixed(1)} % of the height of the picture (at least 10.5)`); await p.context().close();
  }
  await b.close(); console.log(bad ? 'BAD: ' + bad : 'all ok'); process.exitCode = bad ? 1 : 0;
})();
