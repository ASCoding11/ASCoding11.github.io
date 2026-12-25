/* Driving and the ball, measured: node e63334287a3deaa3/boostball/tests/driving.js    (GAME=<folder> tests another copy)
   The same moves at 20, 30, 60 and 144 frames a second must come out the same; quick taps must never be lost; a landing must
   look like one; the ball must stay in, lose speed at every bounce and never stick. About half a minute. */
'use strict';
const { start, check, done } = require('./lib.js');
const RATES = [20, 30, 60, 144], span = (l) => Math.max(...l) - Math.min(...l), n2 = (v) => +v.toFixed(2);
(async () => {
  const s = await start(), p = await s.open({});
  await p.evaluate(() => { const B = __bb; B.manual(true); B.noRender = true; B.startLocal('free'); B.advance(.2); B.ball.pos.set(60, 1.825, 80); });
  console.log('taps');
  const taps = await p.evaluate((rates) => rates.map((f) => {
    const B = __bb, me = B.me; let flips = 0; const key = (t, c) => dispatchEvent(new KeyboardEvent(t, { code: c, bubbles: true }));
    for (let k = 0; k < 5; k++) {
      B.placeCar(me, 0, -40, 0); B.advance(.3, f); key('keydown', 'KeyW'); B.advance(1 / f, f);
      key('keydown', 'Space'); key('keyup', 'Space'); key('keydown', 'Space'); key('keyup', 'Space');   // both taps between two frames
      let y = 0, up = 0; for (let t = 0; t < .5; t += 1 / f) { B.advance(1 / f, f); y = Math.max(y, me.pos.y); if (me.hasFlipped || me.flipping) up = 1; } flips += up; key('keyup', 'KeyW'); B.advance(1.5, f);
    }
    return flips;
  }), RATES);
  check(taps.every((v) => v === 5), 'two quick taps on jump make a flip, even when both fall between two frames', RATES.map((f, i) => f + ' fps: ' + taps[i] + ' of 5').join(', '));
  const hold = await p.evaluate((rates) => rates.map((f) => { const B = __bb, me = B.me, key = (t) => dispatchEvent(new KeyboardEvent(t, { code: 'Space', bubbles: true })); return [.1, .3].map((h) => { B.placeCar(me, 0, -40, 0); B.advance(.3, f); key('keydown'); B.advance(h, f); key('keyup'); let y = 0; for (let t = 0; t < 1; t += 1 / f) { B.advance(1 / f, f); y = Math.max(y, me.pos.y); } B.advance(1, f); return y; }); }), RATES);
  check(span(hold.map((h) => h[0])) < .25 && hold.every((h) => h[1] > h[0] + .3), 'holding jump longer jumps higher, by the same at every rate', hold.map((h) => h.map(n2).join('/')).join(', '));

  console.log('the same on a slow phone and a fast screen');
  const runs = await p.evaluate((rates) => {
    const B = __bb, me = B.me, out = {}, go = (f, sec, at, from, ball) => { B.placeCar(me, from[0], from[1], from[2]); me.boost = 100; B.ball.pos.set(...(ball || [60, 1.825, 80])); B.ball.vel.set(0, 0, 0); B.ball.ang.set(0, 0, 0); let t = 0; B.testInput = (i) => at(i, t); for (; t < sec - 1e-6; t += 1 / f) B.advance(1 / f, f); B.testInput = null; return [me.pos.x, me.pos.y, me.pos.z, B.ball.pos.x, B.ball.pos.y, B.ball.pos.z]; };
    const step = (t) => Math.round(t * 1000) / 1000, no = { thr: 0, steer: 0, pitch: 0, roll: 0, jump: false, boost: false, slide: false };
    out['a hard turn'] = rates.map((f) => go(f, 3, (i) => Object.assign(i, no, { thr: 1, steer: 1 }), [0, 0, 0]));
    out['boost up a wall and along it'] = rates.map((f) => go(f, 3, (i, t) => Object.assign(i, no, { thr: 1, boost: step(t) < 1.5 }), [40, 0, Math.PI / 2 - .3]));
    out['a drift'] = rates.map((f) => go(f, 2.5, (i, t) => Object.assign(i, no, { thr: 1, steer: step(t) >= 1 ? 1 : 0, slide: step(t) >= 1 && step(t) < 1.8 }), [0, -60, 0]));
    out['jump, flip forward and land'] = rates.map((f) => go(f, 2.5, (i, t) => { t = step(t); Object.assign(i, no, { thr: 1, jump: t >= .5 && t < .6 || t >= .7 && t < .8, pitch: t >= .7 ? 1 : 0 }); }, [0, -60, 0]));
    out['a flight on boost'] = rates.map((f) => go(f, 1.8, (i, t) => { t = step(t); Object.assign(i, no, { jump: t < .2, pitch: t >= .1 && t < .3 ? -1 : 0, boost: t >= .3 }); }, [0, -60, 0]));
    out['a drive into the ball'] = rates.map((f) => go(f, 2.5, (i) => Object.assign(i, no, { thr: 1 }), [0, -20, 0], [.4, 1.825, 10]));
    return out;
  }, RATES);
  for (const k in runs) { const worst = Math.max(...[0, 1, 2, 3, 4, 5].map((j) => span(runs[k].map((r) => r[j])))); check(worst < (k === 'a drive into the ball' ? 1.5 : 1), k + ' ends in the same place', 'apart by ' + n2(worst)); }

  console.log('landing');
  const land = await p.evaluate(() => {
    const B = __bb, T = B.THREE, me = B.me, N = new T.Vector3(0, 1, 0), v = new T.Vector3(); let under = 0, pop = 0, n = 0; B.ball.pos.set(60, 1.825, 80);
    // the lowest corner of the drawn car (its box, and the wheels below it)
    const low = () => { const g = me.mesh.g, q = g.quaternion, u = v.set(0, 1, 0).applyQuaternion(q).dot(N); return g.position.y - (.84 * Math.abs(v.set(1, 0, 0).applyQuaternion(q).y) + 1.2 * Math.abs(v.set(0, 0, 1).applyQuaternion(q).y) + .36 * Math.abs(u) + (u > 0 ? .26 * u : 0)); };
    for (let k = 0; k < 40; k++) {
      B.placeCar(me, 0, -40, k); me.pos.y = 5; me.onGround = false; me.vel.set(Math.sin(k) * 15, -4 - k % 5, Math.cos(k) * 15);
      me.q.setFromEuler(new T.Euler((k % 7 - 3) * .24, k, (k % 5 - 2) * .3)); let was = 9, y0 = 9;
      for (let i = 0; i < 70; i++) { B.advance(1 / 60); const l = low(); if (me.onGround) { n++; under = Math.min(under, l); if (was < 9) pop = Math.max(pop, l - Math.max(was, 0)); } was = l; }
    }
    return { under, pop, n };
  });
  check(land.under > -.12, 'landing tilted, no wheel is drawn under the ground', n2(-land.under) + ' under at worst'); check(land.pop < .2, 'and the car does not pop back up', n2(land.pop));

  console.log('the ball');
  const ball = await p.evaluate(() => {
    const B = __bb, T = B.THREE, b = B.ball, n = new T.Vector3(), o = { out: 0, gain: 0, nan: 0, stuck: 0, moving: 0 }; let sd = 11; const rnd = () => { sd = sd * 16807 % 2147483647; return sd / 2147483647; };
    B.placeCar(B.me, -60, -90, 0);
    for (let k = 0; k < 40; k++) {
      B.ballHidden = false; b.pos.set((rnd() * 2 - 1) * 60, 4 + rnd() * 30, (rnd() * 2 - 1) * 80); b.vel.set((rnd() * 2 - 1) * 90, (rnd() * 2 - 1) * 60, (rnd() * 2 - 1) * 90); b.ang.set(0, 0, 0); let e = 1e9, still = 0;
      for (let i = 0; i < 60 * 6; i++) {
        B.advance(1 / 60); if (B.ballHidden) break; const E = b.vel.lengthSq() / 2 + 13 * b.pos.y;
        if (!isFinite(E)) { o.nan++; break; } if (B.sdf(b.pos, n) < 1.825 - .3) o.out++; if (E > e * 1.02 + 3) o.gain++; e = E;
        if (b.vel.length() < .4 && b.pos.y > 2.2) { if (++still === 30) o.stuck++; } else still = 0;
      }
    }
    return o;
  });
  check(!ball.nan && !ball.out, 'it never goes through a wall', ball); check(!ball.gain, 'it never comes off a wall or a corner faster than it went in'); check(!ball.stuck, 'and never hangs on a wall or a ramp');
  const clash = await p.evaluate(() => {
    const B = __bb, out = [];
    for (const sp of [14, 28, 44]) for (const off of [0, 1]) for (const late of [0, 6]) {   // two cars head on, the ball between them; late: ticks one comes behind the other
      B.startLocal('practice', { size: 1, len: 300000, mates: [], foes: [{ d: 'easy' }] }); const me = B.me, foe = B.cars.find((c) => c !== me); foe.isBot = false;
      while (B.phaseOf(B.nowMs()) !== 'play') B.advance(.1); B.testInput = (i) => { i.thr = 1; };
      B.ball.pos.set(0, 1.825, 0); B.ball.vel.set(0, 0, 0); B.ball.ang.set(0, 0, 0); B.placeCar(me, off, -8, 0); B.placeCar(foe, -off, 8 + late * sp / 120, Math.PI); me.vel.z = sp; foe.vel.z = -sp; me.lastHit = foe.lastHit = 0;
      let top = 0; for (let i = 0; i < 150; i++) { foe.inp.thr = 1; B.advance(1 / 60); top = Math.max(top, B.ball.pos.y); } out.push([sp, +top.toFixed(1)]);
    }
    B.testInput = null; return out;
  });
  const tops = (v) => clash.filter((c) => c[0] === v).map((c) => c[1]);
  check(clash.every((c) => c[1] > 3 && c[1] < 16), 'two cars meeting head on pop it up, not into the roof (39 high)', [14, 28, 44].map((v) => 'at ' + v + ': ' + tops(v).join('/')).join(', '));
  check(Math.max(...tops(14)) < Math.min(...tops(44)), 'and higher the harder they meet');
  check(!p.errs.length, 'no errors on the page', p.errs.slice(0, 2));
  await s.stop(); done();
})();
