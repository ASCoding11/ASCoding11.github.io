// Being seen, in Lemon Light. From the repo root: NODE_PATH=$(npm root -g) node e63334287a3deaa3/blacktie/tests/sneak-check.js [part]
const { ok, page, run } = require('./lib');
run({
  // running straight ahead from the start: no alarm before the title has gone and there was time to turn back
  async start(b) {
    const p = await page(b), r = await p.evaluate(() => { const t = __RP__; RP._noDraw = true; const out = []; for (let k = 0; k < 5; k++) { t.start('villa'); const w = RP.In; let saw = -1, al = -1; RP.on('guardSaw', () => { if (saw < 0) saw = RP.G.time; }); t.hold ? t.hold('KeyW', true) : dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); for (let i = 0; i < 900 && al < 0; i++) { t.step(1); if (RP.Alert.level > 0) al = RP.G.time; } dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' })); out.push([+saw.toFixed(1), +al.toFixed(1)]); } return out; });
    console.log('seen, alarm at: ' + JSON.stringify(r)); ok(r.every(o => o[1] < 0 || o[1] > 7), 'no alarm in the first 7 s', r);
  },
  // the moment to stop the guard who saw you; leaves; what he says
  async call(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = __RP__, o = {}, subs = []; RP._noDraw = true; RP.on('sub', s => subs.push(s)); const put = () => { t.start('villa'); const P = RP.G.player, g = RP.G.guards[0]; RP.G.guards.slice(1).forEach(q => { q.alive = false; }); P.graceT = 0; P.pos.set(g.pos.x + Math.sin(g.yaw) * 9, g.pos.y, g.pos.z + Math.cos(g.yaw) * 9); return [P, g]; };
      let [P, g] = put(), saw = 0; for (let i = 0; i < 600 && g.state !== 'combat'; i++) t.step(1); saw = RP.G.time; o.said = subs.some(s => /Who is that|You there|Somebody by/.test(s)); o.lv = RP.Alert.level; g.takeDamage(999, { dir: new THREE.Vector3(0, 0, 1), takedown: true, from: P }); t.step(240); o.quiet = RP.Alert.level; o.unseen = RP.G.mission.unseen;
      [P, g] = put(); for (let i = 0; i < 600 && g.state !== 'combat'; i++) t.step(1); saw = RP.G.time; P.hp = 1e9; for (let i = 0; i < 600 && !RP.Alert.level; i++) t.step(1); o.wait = RP.G.time - saw;
      const L = Object.values(RP.B.crowns).flat().find(e => e[3] > 1 && e[4] > 0.8 && e[5] > 1); o.through = RP.B.leavesBetween(L[0] - 6, L[1], L[2], L[0] + 6, L[1], L[2]); o.over = RP.B.leavesBetween(L[0] - 6, L[1] + 40, L[2], L[0] + 6, L[1] + 40, L[2]); return o;
    });
    ok(r.lv === 0 && r.quiet === 0, 'stopped in time, no alarm', r); ok(!r.unseen, 'but it was not a Ghost run', r); ok(r.wait > 1.4 && r.wait < 2.6, 'about 1.7 s to call it in', r.wait); ok(r.said, 'he says what he saw', r); ok(r.through > 1.5 && r.over === 0, 'leaves on the line', r);
  },
  // the piazza: how many are left, and somebody to rescue
  async contact(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = __RP__, o = {}, G = RP.G; RP._noDraw = true; t.start('piazza'); const m = G.mission, P = G.player; P.hp = 1e9; P.pos.set(0.5, 5, 0); t.step(5); const W1 = m.waveGuards[0]; for (let i = 0; i < 20 && m.late; i++) t.step(60); W1.slice(0, 4).forEach(g => g.takeDamage(9999, { dir: new THREE.Vector3(0, 0, 1) })); t.step(400); o.sub = RP.HUD.obj.sub; o.mark = !!G.objPos;
      for (let w = 0; w < 3; w++) for (let i = 0; i < 3 && m.step === w + 1; i++) { for (let k = 0; k < 130 && !m.waveGuards[w]; k++) t.step(5); m.waveGuards[w].forEach(g => g.alive && g.takeDamage(9999, { dir: new THREE.Vector3(0, 0, 1) })); t.step(5); }   // (a wave in two halves: the second comes when the first is down)
      o.step = m.step; o.contact = !!m.contact && m.contact.pos.distanceTo(new THREE.Vector3(30, 13, -20)) < 3; P.pos.set(29.5, 13, -20); t.step(5); o.early = G.over; t.step(260); o.over = G.over; return o;
    });
    ok(/2/.test(r.sub) && r.mark, 'two left, marked', r); ok(r.contact, 'the contact is there', r); ok(!r.early && r.over, 'a word, then the results', r);
  }
});
