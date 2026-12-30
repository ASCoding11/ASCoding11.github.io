/* The camera: node e63334287a3deaa3/boostball/tests/camera.js     (GAME=<folder> tests another copy of the site)
   A bot drives your car through two and a half minutes of a match on a phone held sideways and one held upright, in ball cam
   and car cam, with demolitions thrown in, and every frame is measured. Nothing is drawn. About half a minute. */
'use strict';
const { start, check, done } = require('./lib.js');
function watch() {
  const B = __bb, T = B.THREE; let sd = 7; Math.random = () => { sd = sd * 16807 % 2147483647; return sd / 2147483647; };
  B.manual(true); B.noRender = true; B.startLocal('practice', { size: 2, len: 600000, mates: [{ d: 'normal' }], foes: [{ d: 'hard' }, { d: 'hard' }] });
  const me = B.me; me.isBot = true; me.diff = 'hard';
  const n = new T.Vector3(), q = new T.Vector3(), pc = new T.Vector3(), pm = new T.Vector3(), o = { alive: 0, out: 0, wall: 9, wallOut: 9, ballOff: 0, carOff: 0, hidden: 0, jump: 0, lost: 0, both: 0, rep: 0, repOff: 0, repWall: 9, repJump: 0 };
  const off = (v) => Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02 || v.z > 1;
  const blocked = (a, b) => { for (let i = 1; i < 24; i++) { q.lerpVectors(a, b, i / 24); if (B.sdf(q, n) < -.15) return true; } return false; };
  let was = false, since = 0, last = 0, rs = 0;
  for (let i = 0; i < 60 * 150; i++) {
    B.setPaused(false); if (i % 1500 === 1200) B.demolish(me, B.cars.find((c) => c.team !== me.team));
    B.advance(1 / 60);
    const c = B.camera.position, d = B.sdf(c, n), alive = me.demo <= 0 && !B.RP.on; B.camera.updateMatrixWorld();
    if (B.RP.on) {   // the replay of a goal has a camera of its own: it stays inside, keeps the ball in the picture and moves smoothly
      const R = B.RP, k = Math.floor(R.t) % 360 * (R.buf.length / 360); o.rep++; o.repWall = Math.min(o.repWall, d); if (R.t < R.goal && off(q.set(R.buf[k], R.buf[k + 1], R.buf[k + 2]).project(B.camera))) o.repOff++;
      if (rs++) o.repJump = Math.max(o.repJump, c.distanceTo(pc)); was = false; pc.copy(c); pm.copy(me.pos); continue;
    }
    rs = 0;
    if (!was || !alive || pm.distanceTo(me.pos) > 3) since = 0; else since++;
    if (alive) o.wall = Math.min(o.wall, d); else { o.out++; o.wallOut = Math.min(o.wallOut, d); if (!B.ballHidden && off(q.copy(B.ball.pos).project(B.camera))) o.lost++; }
    if (alive && since > 45) {   // the first moments after a new start are a cut, not a move
      o.alive++; if (!B.ballHidden && off(q.copy(B.ball.pos).add(B.ballVisOff).project(B.camera))) o.ballOff++; if (off(q.copy(me.pos).project(B.camera))) { o.carOff++; if (!B.ballHidden && off(q.copy(B.ball.pos).add(B.ballVisOff).project(B.camera))) o.both++; }
      if (blocked(c, me.pos)) o.hidden++; const j = c.clone().sub(pc).sub(me.pos).add(pm).length(); if (since > 46) o.jump = Math.max(o.jump, j - last); last = j;   // how sudden: the ball passing overhead swings it round as fast, but over several frames
    }
    was = alive; pc.copy(c); pm.copy(me.pos);
  }
  return o;
}
// Round the goals: in past a post, along the back of the net and out past the other one, and along the wall beside the goal,
// at both ends, with the ball in many places. A match gets there too seldom to be sure of it. The car is really driven
// (throttle and steering, through the game's own physics), so it goes only where and as fast as a car can.
function goals() {
  const B = __bb, T = B.THREE; B.manual(true); B.noRender = true; B.startLocal('practice', { size: 1, len: 6e6 }); B.setPaused(false); B.advance(4);
  const me = B.me, n = new T.Vector3(), q = new T.Vector3(), f = new T.Vector3(), pc = new T.Vector3(), pm = new T.Vector3(), o = { frames: 0, deep: 0, hidden: 0, jump: 0, wall: 9, at: '', worst: '', swing: 0, swingHid: 0, swingJump: 0, swingAt: '' };
  const inp = {}; B.testInput = (i) => Object.assign(i, B.newInput(), inp); const head = () => { f.set(0, 0, 1).applyQuaternion(me.q); return Math.atan2(f.x, f.z); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  B.placeCar(me, 0, 0, 0); inp.thr = 1; inp.steer = 1; B.advance(.5); const sign = Math.sign(wrap(head())) || 1;
  const paths = [[[14, 70], [15, 98], [14, 112], [-14, 112], [-15, 98], [-14, 70]], [[50, 97], [22, 97], [14, 106], [0, 113], [0, 80]], [[0, 80], [0, 112], [13, 110], [15, 100], [24, 95], [50, 95]], [[-50, 97], [50, 97]], [[30, 70], [14, 104], [15, 116], [14, 80]], [[13, 92], [16, 101], [21, 99], [16, 104], [16, 97], [16, 106], [22, 98]]];   // the last one crawls round a post
  const balls = [[0, 2, 0], [40, 2, 60], [-40, 2, 60], [30, 2, 98], [-30, 2, 98], [0, 14, 80], [0, 2, 99], [60, 20, 90]];
  for (const end of [1, -1]) for (const flip of [1, -1]) for (const path of paths) for (const bl of balls) for (const top of path.length > 6 ? [3, 8] : [12, 24]) {
    const pt = (k) => [path[k][0] * flip, path[k][1] * end], a = pt(0), b = pt(1); B.placeCar(me, a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])); B.placeCar(B.cars.find((c) => c !== me), 0, -60 * end, 0);
    for (let leg = 1, fr = 0, t = 0; leg < path.length && fr < 900; fr++) {
      const [x, z] = pt(leg), dx = x - me.pos.x, dz = z - me.pos.z; if (Math.hypot(dx, dz) < (top < 9 ? 2.5 : 5) || t > 240) { leg++; t = 0; continue; } t++;
      const turn = wrap(Math.atan2(dx, dz) - head()), v = me.vel.length(); inp.steer = Math.max(-1, Math.min(1, turn * 2.5 * sign)); inp.thr = v > top * (Math.abs(turn) > .6 ? .6 : 1) ? -.4 : 1;
      for (const c of B.cars) if (c !== me) { c.pos.set(0, c.pos.y, -60 * end); c.vel.set(0, 0, 0); } B.ball.pos.set(bl[0] * flip, bl[1], bl[2] * end); B.ball.vel.set(0, 0, 0); B.advance(1 / 60);
      const c = B.camera.position, r = (w) => w.toArray().map((k) => k.toFixed(1)).join(' ');
      if (fr > 60) {
        o.frames++; if (Math.abs(me.pos.z) > 103) o.deep++; let hid = false; for (let i = 1; i < 24; i++) { q.lerpVectors(c, me.pos, i / 24); if (B.sdf(q, n) < -.15) { hid = true; break; } } if (hid) { o.hidden++; o.at = o.at || 'car ' + r(me.pos) + ' camera ' + r(c); }
        const j = c.clone().sub(pc).sub(me.pos).add(pm).length(); o.wall = Math.min(o.wall, B.sdf(c, n)); if (me.pos.distanceTo(pm) > 1.5) fr = 0;   // put back on its spot (a goal): a cut, not a move
        else if (j > o.jump) { o.jump = j; o.worst = 'car ' + r(pm) + ' to ' + r(me.pos) + ', camera ' + r(pc) + ' to ' + r(c); }
      }
      pc.copy(c); pm.copy(me.pos);
    }
  }
  // the car waits by a post while the ball goes round it, so the camera has to swing past the post again and again
  inp.steer = inp.thr = 0; const r = (w) => w.toArray().map((k) => k.toFixed(1)).join(' ');
  for (const end of [1, -1]) for (const flip of [1, -1]) for (const [x, z] of [[16.7, 99.5], [16.7, 101.5], [16.7, 103.5], [15, 106], [19, 98.5], [22, 98.5]]) for (const [far, secs] of [[25, 2], [50, 4]]) {
    B.placeCar(me, x * flip, z * end, 0); for (let k = 0; k < secs * 120; k++) {
      const a = k / secs / 60 * Math.PI * 2; for (const c of B.cars) if (c !== me) { c.pos.set(0, c.pos.y, -60 * end); c.vel.set(0, 0, 0); } me.pos.set(x * flip, me.pos.y, z * end); me.vel.set(0, 0, 0);
      B.ball.pos.set(Math.max(-70, Math.min(70, x * flip + Math.sin(a) * far)), 2, z * end - Math.abs(Math.cos(a)) * far * end); if (Math.abs(B.ball.pos.z) > 98) B.ball.pos.z = 98 * end; B.ball.vel.set(0, 0, 0); B.advance(1 / 60); const c = B.camera.position;
      if (k > 60) { o.swing++; for (let i = 1; i < 24; i++) { q.lerpVectors(c, me.pos, i / 24); if (B.sdf(q, n) < -.15) { o.swingHid++; break; } } const j = c.clone().sub(pc).sub(me.pos).add(pm).length(); if (j > o.swingJump) { o.swingJump = j; o.swingAt = 'car ' + r(me.pos) + ', camera ' + r(pc) + ' to ' + r(c); } }
      pc.copy(c); pm.copy(me.pos);
    }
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
    check(o.rep > 0 && o.repWall > .2 && !o.repOff && o.repJump < 3, 'the camera of the replays stays inside, on the ball and smooth', o.rep + ' frames, ' + o.repWall.toFixed(2) + ' from the nearest wall, ' + o.repOff + ' without the ball, at most ' + o.repJump.toFixed(2) + ' in a frame');
    // (a ball right under the roof and the car beneath it do not both fit on a phone held sideways)
    check(o.carOff < o.alive * .022, 'your car stays on the screen', 'off it ' + pc(o.carOff)); check(o.both < o.alive * .006, 'and never leaves it together with the ball', pc(o.both));
    if (/ball/.test(k)) check(o.ballOff < o.alive * .01, 'and so does the ball', 'off it ' + pc(o.ballOff));
    check(o.jump < 1.5, 'the camera never jumps', 'at most ' + o.jump.toFixed(2) + ' more than in the frame before'); check(!o.errs.length, 'no errors on the page', o.errs.slice(0, 2));
  }
  for (const cam of ['ball', 'car']) {
    const p = await s.open({ size: 'laptop', store: { ballcam: cam === 'ball' ? '1' : '0' } }), o = await p.evaluate(goals); console.log('in and round the goals, ' + cam + ' cam');
    check(o.deep > 3000, 'the car spends time in the goals', o.deep + ' of ' + o.frames + ' frames'); check(!o.hidden, 'no post, bar or wall comes between the camera and your car', o.hidden + ' of ' + o.frames + ' frames ' + o.at); check(o.wall > .2, 'the camera stays inside', o.wall.toFixed(2)); check(o.jump < 1.8, 'and never jumps', 'most in a frame ' + o.jump.toFixed(2) + ' ' + o.worst); check(o.swingHid < o.swing * .002 && o.swingJump < 1.8, 'nor when it swings past a post while you wait by it', o.swingHid + ' of ' + o.swing + ' frames hidden, most in a frame ' + o.swingJump.toFixed(2) + ' ' + o.swingAt); check(!p.errs.length, 'no errors on the page', p.errs.slice(0, 2)); await p.context().close();
  }
  await s.stop(); done();
})();
