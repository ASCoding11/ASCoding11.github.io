// The bosses who are people: a blow he feels moves him, a round ends with him on his back and up again inside the ring, and the end of the fight looks like one.
//   node tests/boss.js [crake,halogen,giant]        PORT=... for another copy of the site, to compare before and after
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }); let bad = 0;
  const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + s); };
  for (const who of (process.argv[2] || 'crake,halogen,giant').split(',')) {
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
      // two rounds, each ended at the very edge of the ring, with a blow that would send him over it
      for (let n = 0; n < m.rounds - 1; n++) { m.pos.x = n ? ar.x0 : ar.x1; for (m.pos.z = (ar.z0 + ar.z1) / 2; m.pos.z < ar.z1 && TL.W.blocked(m.pos.x, ar.y + .1, m.pos.z, 1.2, 2); m.pos.z += .5); m.pp.copy(m.pos); stand(n ? 2 : -2, 0); run(.1); m.open = 3; hit('finish', 'haymaker', 9999, n ? -1 : 1, 0); const hp = m.hp, q = { low: 9, r: m.round }; let h = 0; run(1.6, () => { const y = head(); q.low = Math.min(q.low, y); if (y < .7 && !h++) hit('strike', 'jab', 50, 1, 0); }); if (!h) hit('strike', 'jab', 50, 1, 0); q.t = wait(); run(1); q.up = head(); q.hp = hp - m.hp; q.in = m.pos.x >= ar.x0 - .1 && m.pos.x <= ar.x1 + .1 && Math.abs(m.pos.y - TL.W.ground(m.pos.x, m.pos.z, m.pos.y + 1, 1).y) < .3; q.on = run(12, () => m.st !== 'wind'); q.live = m.alive && !m.off; o.rounds.push(q); }
      stand(0, -2); run(.1); m.open = 3; hit('finish', 'haymaker', 9999, 0, 1); o.off = m.off; run(3.2); o.end = m.gone ? 0 : head(); o.stars = m.open > 0; o.gone = !!m.gone; o.up0 = up; o.giant = !!m.giant; return o; });
    if (!r.giant) { say(r.moved > .15, `${who}: a punch moves him ${r.moved.toFixed(2)} m (at least .15)`); say(r.cam < 4.9, `${who}: one against one, the camera is ${r.cam.toFixed(1)} m away (at most 4.9)`); }
    say(r.kind > 2, `${who}: a hook turns him, rather than any blow at all bending him the same way (${r.kind.toFixed(1)}, at least 2)`);
    r.rounds.forEach((q, i) => { if (!r.giant) { say(q.low < .7, `${who}: the end of round ${i + 1} puts him on the ground: his head comes down to ${q.low.toFixed(2)} m (at most .7)`); say(q.hp < .01, `${who}: and nobody can hurt him there`); say(q.t < 5 && q.up > r.up0 * .75, `${who}: he is up again (${q.up.toFixed(2)} m)`); } say(q.in && q.live, `${who}: still in the ring, though it was a blow over the edge`); say(q.on < 12, `${who}: and the fight goes on, his next blow comes after ${q.on.toFixed(1)} s`); });
    say(r.downs === 1 && r.off, `${who}: beaten once`); say(r.giant ? r.gone : r.end < .8, r.giant ? `${who}: it comes apart, there was nobody inside` : `${who}: three seconds later he is on the ground (his head at ${r.end.toFixed(2)} m, at most .8)`); say(!r.stars, `${who}: and no stars go round his head`); await p.context().close();
  }
  await b.close(); console.log(bad ? 'BAD: ' + bad : 'all ok'); process.exitCode = bad ? 1 : 0;
})();
