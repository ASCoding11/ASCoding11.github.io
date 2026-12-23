/*
 * Agent 00X: a slow machine doesn't make the game harder. `node e63334287a3deaa3/blacktie/tests/rate-check.js [part]`.
 *   kick    one kick of the view climbs, and gives back, as far at every number of frames a second
 *   guns    the same with real guns fired at a guard who stands still, and as many rounds leave them
 */
const { ok, page, run } = require('./lib'), RATES = [60, 144, 90, 45, 30, 20, 15];
const near = (a, b, k) => Math.abs(a - b) <= Math.abs(b) * k;
run({
  async kick(b) {
    const p = await page(b), r = await p.evaluate(rates => rates.map(fps => {
      const t = __RP__, C = RP.Cam; t.start('free'); RP._noDraw = true; RP.AI.step = RP.AI.stepCivs = () => {}; t.step(30); const y = C.yaw, q = C.pitch, o = { fps }; let top = 0, side = 0;
      C.kick(0.1, 0.05); C.recHold = 1; for (let i = 0; i < fps * 0.5; i++) { t.step(1, 1 / fps); top = Math.max(top, C.pitch - q); side = Math.max(side, C.yaw - y); } o.up = top; o.side = side;
      t.step(3 * fps, 1 / fps); o.left = C.pitch - q; return o; }), RATES);
    for (const o of r) { console.log(JSON.stringify(o)); ok(near(o.up, r[0].up, 0.01) && near(o.side, r[0].side, 0.01) && near(o.left, r[0].left, 0.02), 'a kick at ' + o.fps + ' frames a second is the one at 60', [o, r[0]]); }
    ok(near(r[0].up, 0.127, 0.02), 'and at 60 it is what it always was', r[0]);
  },
  async guns(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = __RP__, out = []; t.start('free'); RP._noDraw = true; RP.AI.step = RP.AI.stepCivs = () => {}; RP.settings.targeting = 'free'; const P = RP.G.player, C = RP.Cam, rnd = Math.random; P.hp = 1e9; t.step(30); const y = C.yaw;
      for (const id of ['corsa', 'vespa', 'breaker']) for (const fps of [60, 30, 15]) { Math.random = () => 0.5; const s = n => t.step(Math.round(n * fps), 1 / fps); P.inv[id] = { mag: 30, reserve: 90 }; RP.Player.equip(P, id, true); P.reload = null; C.yaw = y; C.pitch = 0; t.press('aim', true); s(1);
        const auto = RP.Weapons.DEFS[id].auto, q = C.pitch, n0 = P.inv[id].mag; let top = 0; for (let i = 0; i < 2.4 * fps; i++) { t.press('fire', auto ? i / fps < 1 : i % Math.round(fps * 0.4) < Math.round(fps * 0.2)); t.step(1, 1 / fps); top = Math.max(top, C.pitch - q); }
        t.press('fire', false); s(1.5); out.push({ id, fps, shots: n0 - P.inv[id].mag, up: top, left: C.pitch - q }); }
      Math.random = rnd; return out; });
    r.forEach((o, i) => { const f = r[i - i % 3]; console.log(JSON.stringify(o)); ok(o.shots === f.shots && o.shots > 2 && near(o.up, f.up, 0.06) && near(o.left, f.left, 0.06), o.id + ' at ' + o.fps + ' frames a second climbs as at 60', [o, f]); });
  }
});
