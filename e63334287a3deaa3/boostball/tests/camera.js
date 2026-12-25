/* The camera: node e63334287a3deaa3/boostball/tests/camera.js     (GAME=<folder> tests another copy of the site)
   A bot drives your car through two and a half minutes of a match on a phone held sideways and one held upright, in ball cam
   and car cam, with demolitions thrown in, and every frame is measured. Nothing is drawn. About half a minute. */
'use strict';
const { start, check, done } = require('./lib.js');
function watch() {
  const B = __bb, T = B.THREE; let sd = 7; Math.random = () => { sd = sd * 16807 % 2147483647; return sd / 2147483647; };
  B.manual(true); B.noRender = true; B.startLocal('practice', { size: 2, len: 600000, mates: [{ d: 'normal' }], foes: [{ d: 'hard' }, { d: 'hard' }] });
  const me = B.me; me.isBot = true; me.diff = 'hard';
  const n = new T.Vector3(), q = new T.Vector3(), pc = new T.Vector3(), pm = new T.Vector3(), o = { alive: 0, out: 0, wall: 9, wallOut: 9, ballOff: 0, carOff: 0, hidden: 0, jump: 0, lost: 0, both: 0 };
  const off = (v) => Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02 || v.z > 1;
  const blocked = (a, b) => { for (let i = 1; i < 24; i++) { q.lerpVectors(a, b, i / 24); if (B.sdf(q, n) < -.15) return true; } return false; };
  let was = false, since = 0;
  for (let i = 0; i < 60 * 150; i++) {
    B.setPaused(false); if (i % 1500 === 1200) B.demolish(me, B.cars.find((c) => c.team !== me.team));
    B.advance(1 / 60);
    const c = B.camera.position, d = B.sdf(c, n), alive = me.demo <= 0; B.camera.updateMatrixWorld();
    if (!was || !alive || pm.distanceTo(me.pos) > 3) since = 0; else since++;
    if (alive) o.wall = Math.min(o.wall, d); else { o.out++; o.wallOut = Math.min(o.wallOut, d); if (!B.ballHidden && off(q.copy(B.ball.pos).project(B.camera))) o.lost++; }
    if (alive && since > 45) {   // the first moments after a new start are a cut, not a move
      o.alive++; if (!B.ballHidden && off(q.copy(B.ball.pos).add(B.ballVisOff).project(B.camera))) o.ballOff++; if (off(q.copy(me.pos).project(B.camera))) { o.carOff++; if (!B.ballHidden && off(q.copy(B.ball.pos).add(B.ballVisOff).project(B.camera))) o.both++; }
      if (blocked(c, me.pos)) o.hidden++; o.jump = Math.max(o.jump, c.clone().sub(pc).sub(me.pos).add(pm).length());
    }
    was = alive; pc.copy(c); pm.copy(me.pos);
  }
  return o;
}
(async () => {
  const s = await start(), out = {};
  await Promise.all(['side', 'phone'].map(async (size) => { for (const cam of ['ball', 'car']) { const p = await s.open({ size, store: { ballcam: cam === 'ball' ? '1' : '0' } }); out[size + ' ' + cam] = Object.assign(await p.evaluate(watch), { errs: p.errs }); await p.context().close(); } }));
  for (const k of Object.keys(out).sort()) {
    const o = out[k], pc = (v) => (100 * v / o.alive).toFixed(1) + '%';
    console.log(k.replace('side', 'phone sideways,').replace('phone ', 'phone upright, ').replace('phone upright, sideways', 'phone sideways') + ' cam');
    check(o.wall > .2, 'the camera stays inside the walls while you drive', o.wall.toFixed(2) + ' from the nearest');
    check(o.wallOut > .2, 'and while you are out after a demolition', o.wallOut.toFixed(2));
    check(o.lost < o.out * .12, 'where it still shows the ball', o.lost + ' of ' + o.out + ' frames without it');
    check(!o.hidden, 'no wall comes between the camera and your car', o.hidden + ' frames');
    // (a ball right under the roof and the car beneath it do not both fit on a phone held sideways)
    check(o.carOff < o.alive * .022, 'your car stays on the screen', 'off it ' + pc(o.carOff)); check(o.both < o.alive * .006, 'and never leaves it together with the ball', pc(o.both));
    if (/ball/.test(k)) check(o.ballOff < o.alive * .01, 'and so does the ball', 'off it ' + pc(o.ballOff));
    check(o.jump < 1.8, 'the camera never jumps', 'most in a frame ' + o.jump.toFixed(2)); check(!o.errs.length, 'no errors on the page', o.errs.slice(0, 2));
  }
  await s.stop(); done();
})();
