// A boss's raised arm when the blow never comes (he is dazed, or his round ends), and the feet pass at a distance. node tests/arms.js [boss,boss] (PORT=)
// Fails when: the arm stays up, the next warning starts with a jerk, or his the hips jump in the frame the camera crosses the near distance.
const { chromium } = require('playwright');
(async () => {
  let bad = 0; const say = (ok, w) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + w); }, b = await chromium.launch();
  for (const who of (process.argv[2] || 'crake,halogen,giant').split(',')) {
    const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', e => say(false, `${who}: ${e.message}`));
    await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/threeline/?test&q=low&ch=brawl&boss=${who}` + (who === 'giant' ? '&all=1&hero=pip' : '')); await p.waitForFunction('window.TL&&TL.G&&TL.G.running&&TL.G.player', null, { timeout: 90000 });
    const r = await p.evaluate(() => {
      const G = TL.G, P = G.player, V = THREE.Vector3, dt = 1 / 60, o = { cut: 0, rush: 0, up: 0, top: 0, near: 0, turns: 0, falls: 0, soon: 999, guard: 1 }; TL.R.draw = d => TL.emit('drawn', d); P.god = true;
      const tick = () => { TL.In.fake = {}; TL.In.update(dt); TL.Main.tick(dt); }, run = (s, f) => { for (let i = 0; i < s * 60; i++) { tick(); if (f && f(i) === false) return true; } return false; };
      run(3, () => !G.level.boss); const m = G.level.boss, ar = G.level.ar, a = m.a, wp = n => a.bones[n].getWorldPosition(new V()), hands = () => ['hand_l', 'hand_r'].map(n => a.root.worldToLocal(wp(n)));
      const away = far => { const s = (m.pos.x < (ar.x0 + ar.x1) / 2 ? 1 : -1) * far; P.place(m.pos.x + s, m.pos.y, m.pos.z, 0); };
      // eight blows cut off with the arm nearly at the top: by a daze, and once by the end of his round
      const raised = () => a.moves.some(v => /swing|chop|bigSwing/.test(v.name) && !v.old && !(v.fadeOut > 0) && v.t > v.def.hit[0] * .2 && v.t < v.def.hit[0]);
      for (let k = 0; k < 8; k++) {
        m.open = 0; m.wait = .2; m.st = 'round'; if (/boss=crake/.test(location.search)) m.sq = k % 2; /* every other one his run, where the arm is held up until he is near */ away(m.sq === 1 ? 9 : 4); if (!run(8, () => !(m.st === 'wind' && raised()))) continue;
        if (k % 4 === 3 && m.act === 'rush') run(2, () => m.st !== 'rush'); /* half of those on the run itself */
        run(.12); if (!raised()) continue; o.cut++; if (m.act === 'rush') o.rush++;
        if (k === 7 && m.rounds > 1) { m.open = 3; m.hurt(9999, { kind: 'finish', how: 'haymaker', dir: new V(1, .1, 0), at: m.aim.clone(), by: P, strong: true }); } else m.open = 1.2;
        run(.5); if (raised()) o.up++;
        if (k < 7) m.open = Math.min(m.open, .05); let q = null, n = 0; run(k < 7 ? 4 : 9, () => { if (m.st !== 'wind') { if (n) return false; } const h = hands(); if (q && m.st === 'wind' && n++ < 24) h.forEach((v, i) => { o.top = Math.max(o.top, v.distanceTo(q[i])); }); q = h; });
      }
      // knocked over at the end of a round, three times: on his feet with his guard up before the next warning, not in the frame he stands
      for (let k = 0; k < 3 && m.rounds > 1; k++) {
        m.round = 1; m.hp = m.hpMax; m.open = 0; m.st = 'round'; m.wait = 9; away(4); run(.6);
        m.open = 3; m.hurt(9999, { kind: 'finish', how: 'haymaker', dir: new V(1, .1, 0), at: m.aim.clone(), by: P, strong: true });
        let down = false, up = 0; run(12, () => { if (m.rag || m.upT > 0) { down = true; up = 0; } else if (down) { if (m.st === 'wind') return false; up++; } });
        if (down && m.st === 'wind') { o.falls++; o.soon = Math.min(o.soon, up); o.guard = Math.min(o.guard, a._rw || 0); }
      }
      // the near distance moved over him and back while he leans on planted feet: how far hips and feet go in that frame beyond what they were doing
      const lod = TL.R.q.lod, was = lod.slice(); let q = [], on = true;
      run(14, i => { m.open = 0; m.wait = Math.max(m.wait, .5); if (i % 30 === 0) { on = !on; lod[0] = on ? 500 : .01; lod[1] = 501; o.turns++; } q.push(['pelvis'].map(wp)); if (q.length > 3) q.shift(); if (q.length === 3 && i % 30 < 2 && i > 60) q[2].forEach((v, j) => { o.near = Math.max(o.near, v.clone().addScaledVector(q[1][j], -2).add(q[0][j]).length()); }); });
      TL.R.q.lod = was; return o; });
    say(r.cut > 5, `${who}: ${r.cut} of 8 blows cut off with the arm up`);
    say(r.up === 0, `${who}: half a second later the arm is still held up after ${r.up} of them (0)`);
    say(r.top < .2, `${who}: the next warning moves a hand ${(r.top * 100).toFixed(0)} cm a frame at most (under 20)`);
    if (who !== 'giant') say(r.falls === 3 && r.soon >= 12 && r.guard > .9, `${who}: up after ${r.falls} of 3 falls, he stands ${r.soon} frames before the next warning (12 or more), his guard ${(r.guard * 100).toFixed(0)}% up (over 90)`);
    say(r.near < .035, `${who}: near and far ${r.turns} times: the hips jump ${(r.near * 100).toFixed(1)} cm at most (under 3.5)`); await p.close();
  }
  await b.close(); console.log(bad ? `${bad} BAD` : 'all ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(String(e).slice(0, 300)); process.exit(1); });
