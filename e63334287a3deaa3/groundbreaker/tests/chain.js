// The arms in a mashed chain, frame by frame: a fist may never come back faster than it goes out. The right after the haymaker is the same hand
// twice: it was still behind the hip from the last blow, and was whipped 42 cm in a frame to where the next one starts.
//   node tests/chain.js        PORT=... for another copy of the site, to compare before and after. To look at it: tests/film.js, `combo`
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }), p = await b.newPage({ viewport: { width: 400, height: 260 } });
  await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.addInitScript(() => { let s = 1; window.__seed = n => { s = n; }; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; window.AudioContext = window.webkitAudioContext = undefined; });
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/groundbreaker/?test&ch=yard&q=low`); await p.waitForFunction('window.GB&&GB.G&&GB.G.running&&GB.G.player', null, { timeout: 90000 });
  const r = await p.evaluate(() => {
    const G = GB.G, P = G.player, V = THREE.Vector3, a = P.actor, out = [], v = new V(), hip = new V(), X = P.pos.x, Y = P.pos.y, Z = P.pos.z;
    GB.stopScripts(); G.cine = false; GB.Cam.cine = null; P.frozen = false; P.god = true; GB.R.draw = d => GB.emit('drawn', d);
    const tick = k => { P.auto = k; GB.Main.tick(1 / 60); };
    for (const f of G.foes || []) { f.gone = true; f.alive = false; }
    // how often the punch is pressed, in frames. Somebody is always there to be hit: put back in front of the hero, also when thrown
    for (const every of [9, 14, 18, 22]) {
      window.__seed(1); P.place(X, Y, Z, 0); P.vel.set(0, 0, 0); P.combo = 0; for (let i = 0; i < 40; i++) tick({});
      const f = GB.Foe('collector', { x: X, y: Y, z: Z + 1.5, yaw: Math.PI, hold: 1, hp: 9999 }), last = {}, o = { every, back: 0, out: 0, twice: 0, at: '' }; let was = null, before = null;
      for (let i = 0; i < 260; i++) {
        tick(i % every < 2 ? { fire: 1, _fire: i % every === 0 } : {}); const m = (a.moves || []).filter(m => !m.old).pop() || null; a.bones.pelvis.getWorldPosition(hip);
        if (m && m !== was) { before = was && was.def.hand === m.def.hand && was.t < .6 ? was : null; if (before) o.twice++; was = m; }
        if (f.st === 'flung' || f.st === 'floor') f.st = 'idle'; f.pos.set(P.pos.x, P.pos.y, P.pos.z + 1.5); if (f.vel) f.vel.set(0, 0, 0);
        for (const s of ['l', 'r']) {
          a.bones['hand_' + s].getWorldPosition(v).sub(hip); const cm = last[s] ? v.distanceTo(last[s]) * 100 : 0; last[s] = v.clone(); if (!m || m.def.hand !== s) continue;
          if (m.t >= m.def.hit[0] - .02 && m.t <= m.def.hit[1]) o.out = Math.max(o.out, cm); else if (before && m.t < m.def.hit[0] - .02 && cm > o.back) { o.back = cm; o.at = before.name + ' > ' + m.name + ' @' + m.t.toFixed(2); }
        }
      }
      f.gone = true; f.alive = false; for (let i = 0; i < 60; i++) tick({}); out.push(o);
    }
    return out;
  });
  let bad = 0; const ok = (good, what) => { console.log((good ? 'ok  ' : 'BAD ') + what); if (!good) bad++; };
  for (const o of r) ok(o.twice === 0 && o.every > 18 || o.twice > 0 && o.back < 28, `pressed every ${o.every} frames: the same hand twice ${o.twice} times, and it comes back at ${o.back.toFixed(0)} cm a frame at most (${o.at}); going out ${o.out.toFixed(0)}`);
  console.log(bad ? bad + ' BAD' : 'all ok'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(String(e).slice(0, 300)); process.exit(1); });
