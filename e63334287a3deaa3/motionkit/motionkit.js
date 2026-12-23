/*
 * MotionKit: the animation engine behind the Motion Lab playground, for any game.
 *
 * One skeleton, any motion, any body. A move (a motion capture take, or keyed poses from moves.js) goes through one fixed
 * chain, and every slider changes one named thing in it:
 *
 *   time     where in the move we are: each phase (wind-up, strike, push, air, landing, recovery) has its own speed
 *   pose     the joints, each scaled around a reference pose, part of the body by part, with its own delay
 *   root     the hips: crouch, bounce, and jumps re-thrown from physics (gravity, take-off speed), never sped up
 *   springs  follow-through and looseness
 *   limbs    feet put back on the ground, hands moved to their mark
 *   finish   stepped frame rate, squash and stretch, the face, footstep and hit events
 *
 * No three.js in here: it is plain numbers in and plain numbers out, so it runs in Node for tests and under any version of
 * three.js in a page (figure.js puts the result on a body). Everything is measured from a T-pose whose axes are
 * the world's: x the body's left, y up, z forward. Rotations are quaternions [x, y, z, w].
 *
 *   await MotionKit.load('/motionkit/clips/')
 *   var p = new MotionKit.Player(body)
 *   p.play('jumpHigh', { legPush: 36, armSwing: 25, gravity: 70 })     // sliders run 0 to 100
 *   p.update(dt)                                                    // p.pose now holds the joints
 *   MotionKit.recipe.read('jumpHigh legPush=36 armSwing=25')            // the one-line form the playground copies
 *   MotionKit.recipe.say('high jump, leg push 36 but 25 arm swing')  // or in plain words
 */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.MotionKit = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MK = { VERSION: '1.0.0' };

  // ---------------------------------------------------------------- skeleton
  var BONES = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'shoulderL', 'upperArmL', 'foreArmL', 'handL', 'shoulderR', 'upperArmR', 'foreArmR', 'handR', 'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR'];
  var PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20];
  // the body the clips were made on: each joint from its parent, metres, in the T-pose
  var REST = [[0, 0.8961, 0], [0, 0.1203, -0.0016], [0, 0.153, -0.0069], [0, 0.1528, -0.0111], [0, 0.1996, 0.0075], [0, 0.0662, 0.0203], [0.0728, 0.1382, -0.0039], [0.1376, -0.0313, -0.0018], [0.2858, 0, 0], [0.2709, 0, 0], [-0.0728, 0.1382, -0.0039], [-0.1376, -0.0313, -0.0018], [-0.2858, 0, 0], [-0.2709, 0, 0], [0.0884, 0, 0], [0, -0.399, 0], [0, -0.3967, 0], [0.0342, -0.0992, 0.1338], [-0.0884, 0, 0], [0, -0.399, 0], [0, -0.3967, 0], [-0.0342, -0.0992, 0.1338]];
  var FING = { thumb: [[0.0261, -0.0104, 0.0314], [0.0201, -0.0144, 0.0137], [0.0252, -0.0157, 0.0088]], index: [[0.0941, -0.0025, 0.0237], [0.0304, -0.0073, -0.0001], [0.0217, -0.0097, -0.0006]], middle: [[0.0956, 0, 0], [0.0362, -0.0117, -0.0014], [0.0257, -0.0122, -0.0004]], ring: [[0.0902, -0.0016, -0.022], [0.0311, -0.0129, -0.0004], [0.0216, -0.0115, 0.0002]], pinky: [[0.0806, -0.0092, -0.0398], [0.0245, -0.0157, -0.0003], [0.0126, -0.0088, 0.0001]] };
  ['L', 'R'].forEach(function (S) {
    ['thumb', 'index', 'middle', 'ring', 'pinky'].forEach(function (f) {
      for (var k = 0; k < 3; k++) { BONES.push(f + (k + 1) + S); PAR.push(k ? BONES.length - 2 : BONES.indexOf('hand' + S)); var o = FING[f][k]; REST.push([S === 'L' ? o[0] : -o[0], o[1], o[2]]); }
    });
  });
  var NB = BONES.length, NBODY = 22, B = {}; BONES.forEach(function (n, i) { B[n] = i; });
  MK.BONES = BONES; MK.PARENTS = PAR; MK.REST = REST; MK.B = B; MK.NBODY = NBODY;
  var ANKLE = 0.1004, TOE = 0.0012, HIP0 = 0.8961, LEG0 = 0.7957;      // the reference body: ankle and toe joints above the floor, hip height, leg length

  // ---------------------------------------------------------------- numbers
  var PI = Math.PI, RAD = PI / 180, LN2 = Math.LN2;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function ramp(a, b, x) { return smooth((x - a) / (b - a)); }
  function qm(o, a, b) { var ax = a[0], ay = a[1], az = a[2], aw = a[3], bx = b[0], by = b[1], bz = b[2], bw = b[3]; o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx; o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o; }
  function qc(o, a) { o[0] = -a[0]; o[1] = -a[1]; o[2] = -a[2]; o[3] = a[3]; return o; }
  function qn(q) { var l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1; q[0] /= l; q[1] /= l; q[2] /= l; q[3] /= l; return q; }
  function qset(o, a) { o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; o[3] = a[3]; return o; }
  function qaxis(x, y, z, a) { var l = Math.sqrt(x * x + y * y + z * z) || 1, s = Math.sin(a / 2) / l; return [x * s, y * s, z * s, Math.cos(a / 2)]; }
  function qrot(o, q, v) { var x = q[0], y = q[1], z = q[2], w = q[3], a = v[0], b = v[1], c = v[2], tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); o[0] = a + w * tx + y * tz - z * ty; o[1] = b + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; return o; }
  function slerp(o, a, b, t) {
    var bx = b[0], by = b[1], bz = b[2], bw = b[3], d = a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw, s, r; if (d < 0) { d = -d; bx = -bx; by = -by; bz = -bz; bw = -bw; }
    if (d > 0.9995) { s = 1 - t; r = t; } else { var th = Math.acos(d), sn = Math.sin(th); s = Math.sin((1 - t) * th) / sn; r = Math.sin(t * th) / sn; }
    o[0] = a[0] * s + bx * r; o[1] = a[1] * s + by * r; o[2] = a[2] * s + bz * r; o[3] = a[3] * s + bw * r; return qn(o);
  }
  function qlog(o, q) { var w = q[3], s = w < 0 ? -1 : 1, x = q[0] * s, y = q[1] * s, z = q[2] * s, l = Math.sqrt(x * x + y * y + z * z), k = l < 1e-7 ? 2 : 2 * Math.atan2(l, w * s) / l; o[0] = x * k; o[1] = y * k; o[2] = z * k; return o; }
  function qexp(o, v) { var a = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]), k = a < 1e-7 ? 0.5 : Math.sin(a / 2) / a; o[0] = v[0] * k; o[1] = v[1] * k; o[2] = v[2] * k; o[3] = Math.cos(a / 2); return o; }
  function euler(x, y, z) { return qn(qm([], qm([], qaxis(0, 1, 0, y * RAD), qaxis(1, 0, 0, x * RAD)), qaxis(0, 0, 1, z * RAD))); }   // turn, then nod, then tilt; degrees
  function vlen(v) { return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); }
  function norm(v) { var l = vlen(v) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function basis(x, y, z) {       // the rotation whose axes these are
    var m00 = x[0], m10 = x[1], m20 = x[2], m01 = y[0], m11 = y[1], m21 = y[2], m02 = z[0], m12 = z[1], m22 = z[2], t = m00 + m11 + m22, s;
    if (t > 0) { s = Math.sqrt(t + 1) * 2; return qn([(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4]); }
    if (m00 > m11 && m00 > m22) { s = Math.sqrt(1 + m00 - m11 - m22) * 2; return qn([s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]); }
    if (m11 > m22) { s = Math.sqrt(1 + m11 - m00 - m22) * 2; return qn([(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s]); }
    s = Math.sqrt(1 + m22 - m00 - m11) * 2; return qn([(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s]);
  }
  // a spring worked out exactly for any time step: x and v relative to a still goal at 0. half: seconds to halve; over: overshoot, 0 to 0.6
  function spring(s, half, over, dt) {
    var z = over < 0.005 ? 1 : (function (l) { return -l / Math.sqrt(PI * PI + l * l); })(Math.log(over)), y = 2 * LN2 / (half + 1e-5), w0 = y / z, e = Math.exp(-y * dt), x = s.x, v = s.v;
    if (z >= 0.999) { var j = v + x * y; s.x = e * (x + j * dt); s.v = e * (v - j * y * dt); return s; }
    var w = w0 * Math.sqrt(1 - z * z), c = Math.cos(w * dt), n = Math.sin(w * dt), b = (v + x * y) / w; s.x = e * (x * c + b * n); s.v = e * (v * c - (x * w + b * y) * n); return s;
  }
  function hash(n) { var x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function wave(seed, t) { return (Math.sin(t * 1.0 + seed * 7.3) + Math.sin(t * 1.71 + seed * 3.1) * 0.7 + Math.sin(t * 0.53 + seed * 5.9) * 0.6) / 2.3; }      // smooth, never quite repeating, -1 to 1
  MK.math = { clamp: clamp, lerp: lerp, smooth: smooth, ramp: ramp, qm: qm, qc: qc, qn: qn, qaxis: qaxis, qrot: qrot, slerp: slerp, qlog: qlog, qexp: qexp, euler: euler, spring: spring, basis: basis, cross: cross, dot: dot, norm: norm, vlen: vlen, RAD: RAD };

  // ---------------------------------------------------------------- the sliders
  // Every one runs 0 to 100. def is "as performed" (50) or "off" (0). k(v) turns it into the number the engine uses.
  var pow = function (lo, hi) { return function (v) { return v < 50 ? Math.pow(lo, (50 - v) / 50) : Math.pow(hi, (v - 50) / 50); }; };          // 50 = 1x
  var lin = function (lo, hi) { return function (v) { return v < 50 ? lerp(lo, 0, v / 50) : lerp(0, hi, (v - 50) / 50); }; };                      // 50 = 0
  var one = function (lo, hi) { return function (v) { return v < 50 ? lerp(lo, 1, v / 50) : lerp(1, hi, (v - 50) / 50); }; };                      // 50 = 1, straight lines
  var up = function (hi) { return function (v) { return hi * v / 100; }; };                                                                        // 0 = off
  var ALL = 'all', HIT = 'strike', JMP = 'jump', LOOP = 'loop';
  var S = MK.SLIDERS = [
    // time
    { id: 'speed', name: 'Speed', g: 'time', for: ALL, k: pow(0.3, 2.8), tip: 'How fast the whole move plays.', lo: 'slow', hi: 'fast' },
    { id: 'windup', name: 'Wind-up time', g: 'time', for: HIT, k: pow(0.3, 3.2), tip: 'How long the body loads up before it goes. Short feels responsive, long warns the other player.', lo: 'instant', hi: 'telegraphed' },
    { id: 'snap', name: 'Strike speed', g: 'time', for: HIT, k: pow(0.35, 2.6), tip: 'How fast the punch, kick or throw itself travels.', lo: 'slow', hi: 'whip fast' },
    { id: 'hold', name: 'Hit pause', g: 'time', for: HIT, def: 0, k: up(0.36), tip: 'Freezes the pose on contact. Fighting games use this to make a hit feel heavy.', lo: 'none', hi: 'long' },
    { id: 'recover', name: 'Recovery time', g: 'time', for: 'strike jump', k: pow(0.35, 3), tip: 'How long the body takes to come back. This is where weight lives.', lo: 'quick', hi: 'long' },
    { id: 'pop', name: 'Pose to pose', g: 'time', for: ALL, def: 0, k: up(1), tip: 'Rushes between the strong poses and lingers on them, like hand-drawn animation.', lo: 'even', hi: 'snappy' },
    // force
    { id: 'gravity', name: 'Gravity', g: 'force', for: ALL, k: pow(0.16, 3), tip: '50 is Earth, 0 is the Moon. Changes how long jumps hang and how hard they land.', lo: 'moon', hi: 'crushing' },
    { id: 'legPush', name: 'Leg push', g: 'force', for: 'jump loop', k: pow(0.5, 1.75), tip: 'How hard the legs push off the ground: jump height, or spring in a walk or run.', lo: 'weak', hi: 'explosive' },
    { id: 'crouch', name: 'Crouch before the jump', g: 'force', for: JMP, k: pow(0.35, 1.7), tip: 'How deep the body loads up before leaving the ground.', lo: 'shallow', hi: 'deep' },
    { id: 'impact', name: 'Landing hardness', g: 'force', for: 'jump loop', k: pow(0.3, 2.6), tip: 'How hard the body hits the ground: a shorter, deeper stop, the head and arms thrown down, and dust.', lo: 'feather', hi: 'slam' },
    { id: 'hang', name: 'Hang time', g: 'force', for: JMP, def: 0, k: up(1), tip: 'Floats at the top of the jump and drops faster after, the platform-game trick.', lo: 'real', hi: 'floats' },
    { id: 'power', name: 'Body behind it', g: 'force', for: HIT, k: one(0.1, 2), tip: 'How much the hips and chest turn into the strike. Low is all arm.', lo: 'all arm', hi: 'whole body' },
    { id: 'weight', name: 'Body weight', g: 'force', for: ALL, k: lin(-1, 1), tip: 'Heavy bodies start late, sink lower and stop late. Light ones do the opposite.', lo: 'light', hi: 'heavy' },
    // body
    { id: 'armSwing', name: 'Arm swing', g: 'body', for: ALL, k: one(0, 2.2), tip: 'How far the arms travel.', lo: 'still', hi: 'huge' },
    { id: 'elbows', name: 'Elbow bend', g: 'body', for: ALL, k: lin(-55, 75), tip: 'Straighter or more bent arms.', lo: 'straight', hi: 'bent' },
    { id: 'armsOut', name: 'Arms out', g: 'body', for: ALL, k: lin(-14, 55), tip: 'Holds the arms away from the body, for big chests or balance.', lo: 'tucked', hi: 'wide' },
    { id: 'twist', name: 'Torso twist', g: 'body', for: ALL, k: one(0, 2.4), tip: 'How much the chest turns against the hips.', lo: 'rigid', hi: 'twisty' },
    { id: 'bend', name: 'Spine bend', g: 'body', for: ALL, k: one(0, 2.2), tip: 'How much the back curls and arches through the move.', lo: 'plank', hi: 'rubbery' },
    { id: 'lean', name: 'Lean', g: 'body', for: ALL, k: lin(-28, 38), tip: 'Leans the whole body back or forward.', lo: 'back', hi: 'forward' },
    { id: 'hipSway', name: 'Hip sway', g: 'body', for: ALL, k: one(0, 3), tip: 'Side to side and turning of the hips.', lo: 'locked', hi: 'swagger' },
    { id: 'head', name: 'Head movement', g: 'body', for: ALL, k: one(0, 2.4), tip: 'Low keeps the head steady like an owl, high lets it bob.', lo: 'steady', hi: 'bobbing' },
    { id: 'look', name: 'Chin', g: 'body', for: ALL, k: lin(28, -32), tip: 'Looks down or up.', lo: 'down', hi: 'up' },
    { id: 'bounce', name: 'Bounce', g: 'body', for: LOOP, k: one(0, 3), tip: 'Up and down of the body in each step.', lo: 'glide', hi: 'bouncy' },
    { id: 'stride', name: 'Step length', g: 'body', for: 'loop strike jump', k: one(0.35, 1.65), tip: 'How far each step, or a step-in, reaches.', lo: 'shuffle', hi: 'long' },
    { id: 'lift', name: 'Foot lift', g: 'body', for: ALL, k: one(0.25, 2.8), tip: 'How high the feet come off the ground.', lo: 'dragging', hi: 'high' },
    { id: 'stance', name: 'Feet apart', g: 'body', for: ALL, k: lin(-0.09, 0.24), tip: 'How wide the feet are.', lo: 'on a line', hi: 'cowboy' },
    { id: 'low', name: 'Knee bend', g: 'body', for: ALL, def: 0, k: up(0.36), tip: 'Lowers the whole body on bent knees.', lo: 'as is', hi: 'squat' },
    // strike shape
    { id: 'load', name: 'Wind-up size', g: 'strike', for: HIT, k: one(0, 2.2), tip: 'How far back the body coils before striking.', lo: 'none', hi: 'cartoon' },
    { id: 'wild', name: 'Wild swing', g: 'strike', for: HIT, def: 0, k: up(1), tip: 'Turns a clean strike into a big dumb one: arm way back and wide, body thrown after it.', lo: 'clean', hi: 'dumb' },
    { id: 'follow', name: 'Follow through', g: 'strike', for: HIT, k: one(0.1, 2.2), tip: 'How far the body carries on after the hit.', lo: 'stops dead', hi: 'falls into it' },
    { id: 'reach', name: 'Reach', g: 'strike', for: HIT, k: lin(-0.25, 0.4), tip: 'Lands the strike closer or further away.', lo: 'short', hi: 'long' },
    { id: 'aimUp', name: 'Aim height', g: 'strike', for: HIT, k: lin(-0.55, 0.55), tip: 'Lands the strike lower or higher.', lo: 'low', hi: 'high' },
    { id: 'aimSide', name: 'Aim side', g: 'strike', for: HIT, k: lin(-0.45, 0.45), tip: 'Lands the strike to one side.', lo: 'right', hi: 'left' },
    // style
    { id: 'exaggerate', name: 'Exaggeration', g: 'style', for: ALL, k: one(0.3, 2), tip: 'Pushes every pose further from standing still. Realistic games sit near 50, cartoons near 80.', lo: 'subtle', hi: 'cartoon' },
    { id: 'overlap', name: 'Drag', g: 'style', for: ALL, def: 0, k: up(0.13), tip: 'Hands, head and forearms trail behind the body, joint by joint.', lo: 'together', hi: 'trailing' },
    { id: 'loose', name: 'Looseness', g: 'style', for: ALL, def: 0, k: up(1), tip: 'Puts every joint on a spring. High is a rag doll.', lo: 'tight', hi: 'floppy' },
    { id: 'overshoot', name: 'Overshoot', g: 'style', for: ALL, def: 30, k: up(0.7), tip: 'How far a loose joint swings past before it settles. Needs some looseness.', lo: 'no bounce', hi: 'springy' },
    { id: 'squash', name: 'Squash and stretch', g: 'style', for: ALL, def: 0, k: up(1), tip: 'The body squashes on impact and stretches with speed.', lo: 'solid', hi: 'rubber ball' },
    { id: 'rubber', name: 'Rubber limbs', g: 'style', for: ALL, def: 0, k: up(1), tip: 'The striking arm or leg stretches as it flies.', lo: 'real length', hi: 'stretchy' },
    { id: 'goofy', name: 'Goofy', g: 'style', for: ALL, def: 0, k: up(1), tip: 'Wobbly head, flapping elbows, uneven steps.', lo: 'sensible', hi: 'silly' },
    { id: 'uneven', name: 'Uneven steps', g: 'style', for: ALL, def: 0, k: up(1), tip: 'Favours one side, up to a full limp.', lo: 'even', hi: 'limp' },
    { id: 'tremble', name: 'Tremble', g: 'style', for: ALL, def: 0, k: up(1), tip: 'Shaking from cold, fear or effort.', lo: 'steady', hi: 'shaking' },
    { id: 'fps', name: 'Frame rate', g: 'style', for: ALL, def: 100, k: function (v) { return v >= 100 ? 0 : v >= 80 ? 30 : v >= 60 ? 24 : v >= 40 ? 15 : v >= 20 ? 12 : 8; }, tip: 'How many new poses a second. 12 is "on twos", the look of drawn and stop-motion animation.', lo: '8', hi: 'smooth', step: 20 },
    { id: 'boil', name: 'Clay jitter', g: 'style', for: ALL, def: 0, k: up(1), tip: 'Tiny differences on every new pose, as if a hand had moved the puppet.', lo: 'clean', hi: 'jittery' },
    // hands and face
    { id: 'fist', name: 'Hands', g: 'body', for: ALL, k: lin(-1, 1), tip: 'Open fingers or tight fists.', lo: 'open', hi: 'fists' },
    { id: 'effort', name: 'Effort in the face', g: 'style', for: ALL, k: one(0, 2), tip: 'How much the face shows the work.', lo: 'blank', hi: 'straining' }
  ];
  var SI = MK.SLIDER = {}; S.forEach(function (s) { if (s.def === undefined) s.def = 50; SI[s.id] = s; });
  MK.GROUPS = [{ id: 'time', name: 'Timing' }, { id: 'force', name: 'Force' }, { id: 'strike', name: 'Strike' }, { id: 'body', name: 'Body parts' }, { id: 'style', name: 'Style' }];
  MK.defaults = function () { var o = {}; S.forEach(function (s) { o[s.id] = s.def; }); return o; };
  // does a slider do anything for this move?
  MK.applies = function (s, m) {
    if (s.for === ALL) return true; var f = s.for.split(' '); if (m.kind === 'loop' || m.kind === 'gait') return f.indexOf(LOOP) >= 0 && (m.speed > 0);
    return !!(m.marks && m.marks.hit !== undefined && f.indexOf(HIT) >= 0) || !!(m.marks && m.marks.off !== undefined && f.indexOf(JMP) >= 0);
  };
  function resolve(v) { var r = {}; for (var i = 0; i < S.length; i++) { var x = v && v[S[i].id]; r[S[i].id] = S[i].k(x === undefined || x === null || isNaN(x) ? S[i].def : clamp(+x, 0, 100)); } r.j = (v && v.joints) || null; r.mirror = !!(v && v.mirror); return r; }
  MK.resolve = resolve;
  // one joint's own settings: amp 0-100 (50 as is), lag -100..100 (150 ms either way), loose 0-100, x y z degrees added
  MK.JOINTS = [['hips', 'Hips'], ['spine', 'Lower back'], ['chest', 'Middle back'], ['upperChest', 'Chest'], ['neck', 'Neck'], ['head', 'Head'], ['shoulderL', 'Left shoulder'], ['upperArmL', 'Left upper arm'], ['foreArmL', 'Left elbow'], ['handL', 'Left wrist'], ['shoulderR', 'Right shoulder'], ['upperArmR', 'Right upper arm'], ['foreArmR', 'Right elbow'], ['handR', 'Right wrist'], ['thighL', 'Left hip joint'], ['shinL', 'Left knee'], ['footL', 'Left ankle'], ['toeL', 'Left toes'], ['thighR', 'Right hip joint'], ['shinR', 'Right knee'], ['footR', 'Right ankle'], ['toeR', 'Right toes']];
  MK.JOINT_FIELDS = { amp: 50, lag: 0, loose: 0, x: 0, y: 0, z: 0 };

  // ---------------------------------------------------------------- clips
  var MOVES = MK.moves = {}, ORDER = MK.order = [];
  function Clip(id, meta) { this.id = id; for (var k in meta) this[k] = meta[k]; this.T = meta.dur || meta.T; this.kind = meta.loop ? 'loop' : meta.marks && meta.marks.hit !== undefined ? 'strike' : meta.marks && meta.marks.off !== undefined ? 'jump' : 'shot'; this.speed = meta.speed || 0; this.stride = meta.stride || [0, 0]; this.contacts = { L: (meta.contacts ? meta.contacts.L : [[0, 1]]).slice(), R: (meta.contacts ? meta.contacts.R : [[0, 1]]).slice() }; this.ready = false; }
  // Q: frames x joints x 4, P: frames x 3 (metres on the reference body)
  Clip.prototype.fill = function (Q, P, n) { this.Q = Q; this.P = P; this.n = n; prepare(this); this.ready = true; return this; };
  Clip.prototype.frame = function (t) { var T = this.T, f; if (this.loop) { t = t % T; if (t < 0) t += T; } f = clamp(t / T, 0, 1) * (this.n - 1); return f; };
  Clip.prototype.q = function (o, j, t) { var f = this.frame(t), i = Math.min(this.n - 2, Math.floor(f)), u = f - i, Q = this.Q, a = (i * NB + j) * 4, b = a + NB * 4; Ta[0] = Q[a]; Ta[1] = Q[a + 1]; Ta[2] = Q[a + 2]; Ta[3] = Q[a + 3]; Tb[0] = Q[b]; Tb[1] = Q[b + 1]; Tb[2] = Q[b + 2]; Tb[3] = Q[b + 3]; return slerp(o, Ta, Tb, u); };
  Clip.prototype.v3 = function (o, A, t) { var f = this.frame(t), i = Math.min(this.n - 2, Math.floor(f)), u = f - i, a = i * 3; o[0] = lerp(A[a], A[a + 3], u); o[1] = lerp(A[a + 1], A[a + 4], u); o[2] = lerp(A[a + 2], A[a + 5], u); return o; };
  Clip.prototype.down = function (side, t) { var c = this.contacts[side], u, i; if (this.loop) { u = (t / this.T) % 1; if (u < 0) u += 1; } else u = clamp(t / this.T, 0, 1); for (i = 0; i < c.length; i++) if (u >= c[i][0] - 1e-4 && u <= c[i][1] + 1e-4) return true; return false; };
  var Ta = [0, 0, 0, 1], Tb = [0, 0, 0, 1];

  function fkRef(Q, P, f, G, X) {       // the reference body, frame f: world rotations G and places X
    for (var j = 0; j < NBODY; j++) {
      var a = (f * NB + j) * 4, q = [Q[a], Q[a + 1], Q[a + 2], Q[a + 3]], p = PAR[j];
      if (p < 0) { G[j] = q; X[j] = [P[f * 3], P[f * 3 + 1], P[f * 3 + 2]]; } else { G[j] = qn(qm([], G[p], q)); var v = qrot([], G[p], REST[j]); X[j] = [X[p][0] + v[0], X[p][1] + v[1], X[p][2] + v[2]]; }
    }
  }
  // once per clip: the feet's paths over the ground (with the capture's own small slides taken out), and the reference pose each joint is scaled around
  function prepare(c) {
    var n = c.n, G = [], X = [], f, i, k, s; c.feet = {}; c.hipsLo = 1e9; c.hipsHi = -1e9;
    ['L', 'R'].forEach(function (S) { c.feet[S] = { A: new Float32Array(n * 3), Q: new Float32Array(n * 4), T: new Float32Array(n * 3) }; });
    var hand = { L: new Float32Array(n * 3), R: new Float32Array(n * 3) }; c.hand = hand; c.headY = new Float32Array(n);
    for (f = 0; f < n; f++) {
      fkRef(c.Q, c.P, f, G, X); c.headY[f] = X[B.head][1];
      ['L', 'R'].forEach(function (S) {
        var F = c.feet[S], a = X[B['foot' + S]], t = X[B['toe' + S]], q = G[B['foot' + S]], h = X[B['hand' + S]]; F.A.set(a, f * 3); F.T.set(t, f * 3); hand[S].set(h, f * 3);
        if (f && F.Q[f * 4 - 4] * q[0] + F.Q[f * 4 - 3] * q[1] + F.Q[f * 4 - 2] * q[2] + F.Q[f * 4 - 1] * q[3] < 0) q = [-q[0], -q[1], -q[2], -q[3]]; F.Q.set(q, f * 4);
      });
      c.hipsLo = Math.min(c.hipsLo, c.P[f * 3 + 1]); c.hipsHi = Math.max(c.hipsHi, c.P[f * 3 + 1]);
    }
    // a capture marks a foot as planted a touch early and late: the ends where it is still clearly in the air are cut off, and so is a 'planted' foot that skids
    if (c.kind !== 'shot' || c.speed) ['L', 'R'].forEach(function (S) {
      var F = c.feet[S], m = n - 1, gapY = function (g) { g = clamp(g, 0, m); return Math.min(F.A[g * 3 + 1] - ANKLE, F.T[g * 3 + 1] - TOE); };
      c.contacts[S] = c.contacts[S].map(function (I) { var a = Math.round(I[0] * m), b = Math.round(I[1] * m); while (a < b && gapY(a) > 0.035 && I[0] > 0.001) a++; while (b > a && gapY(b) > 0.035 && I[1] < 0.999) b--; return b - a < 2 ? null : [a === Math.round(I[0] * m) ? I[0] : a / m, b === Math.round(I[1] * m) ? I[1] : b / m]; }).filter(Boolean);
    });
    // planted feet stand still: over each contact the toe is held where it was on average
    ['L', 'R'].forEach(function (S) {
      var F = c.feet[S], C = c.contacts[S], cor = new Float32Array(n * 3), has = new Uint8Array(n), m = n - 1, sx = c.loop ? c.stride[0] : 0, sz = c.loop ? c.stride[1] : 0, seg = C.slice(), wrap = null;
      if (c.loop && seg.length > 1 && seg[0][0] <= 0.001 && seg[seg.length - 1][1] >= 0.999) { wrap = [seg[seg.length - 1][0], seg[0][1] + 1]; seg = [wrap].concat(seg.slice(1, -1)); }
      seg.forEach(function (I) {
        var a = Math.round(I[0] * m), b = Math.round(I[1] * m), cx = 0, cz = 0, cy = 0, w = 0, g; if (b - a < 1) return;
        for (g = a; g <= b; g++) { k = g % m; var ph = g / m; cx += F.T[k * 3] + sx * ph; cz += F.T[k * 3 + 2] + sz * ph; cy += Math.max(0, F.T[k * 3 + 1] - TOE); w++; }
        cx /= w; cz /= w;
        for (g = a; g <= b; g++) { k = c.loop ? g % m : g; ph = g / m; cor[k * 3] = clamp(cx - sx * ph - F.T[k * 3], -0.2, 0.2); cor[k * 3 + 2] = clamp(cz - sz * ph - F.T[k * 3 + 2], -0.2, 0.2); var over = F.T[k * 3 + 1] - TOE; cor[k * 3 + 1] = over < 0.05 && over > -0.05 ? -over : 0; has[k] = 1; }
      });
      if (c.loop && has[0]) { has[m] = 1; for (k = 0; k < 3; k++) cor[m * 3 + k] = cor[k]; }
      // between contacts the correction eases from one to the next
      var prev = -1, first = -1, last = -1; for (i = 0; i < n; i++) if (has[i]) { if (first < 0) first = i; last = i; }
      if (first >= 0) for (i = 0; i < n; i++) {
        if (has[i]) { prev = i; continue; } var nx = i; while (nx < n && !has[nx]) nx++; var pa = prev, nb = nx, u, A, Bq;
        if (c.loop) { if (pa < 0) pa = last - m; if (nb >= n) nb = first + m; } A = ((pa % m) + m) % m; Bq = !c.loop && nx >= n ? null : c.loop ? ((nb % m) + m) % m : nb; if (!c.loop) A = prev < 0 ? null : prev;
        for (k = 0; k < 3; k++) { u = A === null || Bq === null ? 0 : smooth((i - pa) / (nb - pa)); cor[i * 3 + k] = A === null ? (Bq === null ? 0 : cor[Bq * 3 + k] * smooth(1 - (nb - i) / 12)) : Bq === null ? cor[A * 3 + k] * smooth(1 - (i - pa) / 12) : lerp(cor[A * 3 + k], cor[Bq * 3 + k], u); }
      }
      for (i = 0; i < n * 3; i++) { F.A[i] += cor[i]; F.T[i] += cor[i]; }
    });
    // the reference pose: a loop's average, a one-off's first frame
    c.ref = new Float32Array(NB * 4); c.turns = 0; c.mean = [0, 0, 0];
    for (var j = 0; j < NB; j++) {
      var r = [0, 0, 0, 0], q0 = j * 4;
      if (c.loop) { for (f = 0; f < n - 1; f++) { s = (f * NB + j) * 4; var d = c.Q[s] * c.Q[q0] + c.Q[s + 1] * c.Q[q0 + 1] + c.Q[s + 2] * c.Q[q0 + 2] + c.Q[s + 3] * c.Q[q0 + 3] < 0 ? -1 : 1; for (k = 0; k < 4; k++) r[k] += d * c.Q[s + k]; } qn(r); } else for (k = 0; k < 4; k++) r[k] = c.Q[q0 + k];
      c.ref.set(r, j * 4); if (j === 0) for (f = 0; f < n; f++) { s = f * NB * 4; var dd = Math.abs(r[0] * c.Q[s] + r[1] * c.Q[s + 1] + r[2] * c.Q[s + 2] + r[3] * c.Q[s + 3]); c.turns = Math.max(c.turns, 2 * Math.acos(Math.min(1, dd)) / RAD); }
    }
    for (f = 0; f < n; f++) for (k = 0; k < 3; k++) c.mean[k] += c.P[f * 3 + k] / n;
    c.tumbles = c.turns > 80;              // spins, flips and falls: the hips' own turning is left alone
    c.y0 = c.loop ? c.mean[1] : c.P[1];
    c.lies = c.hipsLo < 0.42;
    if (c.marks && c.marks.off !== undefined) { var o = [0, 0, 0], l = [0, 0, 0]; c.v3(o, c.P, c.marks.off); c.v3(l, c.P, c.marks.land); c.yOff = o[1]; c.yLand = l[1]; var ta = c.marks.land - c.marks.off; c.v0 = 9.81 * ta / 2; c.h0 = c.v0 * ta / 4; }
    if (c.marks && c.limb) { var L = c.limb, tr = L.indexOf('hand') === 0 ? hand[L.slice(-1)] : c.feet[L.slice(-1)].A; c.atHit = c.v3([0, 0, 0], tr, c.marks.hit); }
  }
  MK.prepare = prepare;
  MK.addClip = function (id, meta, Q, P, n) { var c = new Clip(id, meta); if (Q) c.fill(Q, P, n); if (!MOVES[id]) ORDER.push(id); MOVES[id] = c; return c; };

  function decode(j, buf, pack) {
    var dv = new DataView(buf), IR2 = Math.SQRT1_2, R = new Float32Array(4), off;
    function rot() { var a = dv.getUint16(off, true), b = dv.getUint16(off + 2, true), c = dv.getUint16(off + 4, true), m = (a >> 15) | ((b >> 15) << 1), k = 0; off += 6; var x = ((a & 32767) / 16383.5 - 1) * IR2, y = ((b & 32767) / 16383.5 - 1) * IR2, z = ((c & 32767) / 16383.5 - 1) * IR2, w = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)); if (k === m) R[k++] = w; R[k++] = x; if (k === m) R[k++] = w; R[k++] = y; if (k === m) R[k++] = w; R[k++] = z; if (k === m) R[k++] = w; }
    Object.keys(j.clips).forEach(function (id) {
      var m = j.clips[id]; if (m.pack !== pack) return; var n = m.n, Q = new Float32Array(n * NB * 4), P = new Float32Array(n * 3), i, f, an = {}; off = m.off; m.a.forEach(function (x) { an[x] = 1; });
      for (i = 0; i < NB; i++) if (!an[i]) { rot(); for (f = 0; f < n; f++) Q.set(R, (f * NB + i) * 4); }
      for (f = 0; f < n; f++) for (i = 0; i < m.a.length; i++) { rot(); var o = (f * NB + m.a[i]) * 4; if (f && Q[o - NB * 4] * R[0] + Q[o - NB * 4 + 1] * R[1] + Q[o - NB * 4 + 2] * R[2] + Q[o - NB * 4 + 3] * R[3] < 0) { R[0] = -R[0]; R[1] = -R[1]; R[2] = -R[2]; R[3] = -R[3]; } Q.set(R, o); }
      for (i = 0; i < n * 3; i++, off += 2) P[i] = dv.getInt16(off, true) * j.posScale;
      var c = MOVES[id]; c.fill(Q, P, n);
    });
  }
  // load(base): the list and the core moves. The rest come when first asked for: MK.need(id) or MK.loadAll()
  var man = null, base = '', packs = {};
  MK.register = function (j) { man = j; Object.keys(j.clips).forEach(function (id) { var m = j.clips[id], c = new Clip(id, m); c.source = m.from || 'mocap'; if (!MOVES[id]) ORDER.push(id); MOVES[id] = c; }); };
  MK.decodePack = function (pack, buf) { decode(man, buf, pack); packs[pack] = Promise.resolve(); };
  function getPack(p) { return packs[p] || (packs[p] = fetch(base + p + '.bin' + MK.query).then(function (r) { if (!r.ok) throw new Error(p + '.bin ' + r.status); return r.arrayBuffer(); }).then(function (b) { decode(man, b, p); })); }
  MK.query = '';
  var loading = null; MK.load = function (dir) { if (loading && base === dir) return loading; base = dir; loading = fetch(base + 'clips.json' + MK.query).then(function (r) { if (!r.ok) throw new Error('clips.json ' + r.status); return r.json(); }).then(function (j) { MK.register(j); return getPack('core'); }).then(function () { return MK; }); loading.catch(function () { loading = null; }); return loading; };
  MK.loadAll = function () { return Promise.all([getPack('core'), getPack('more')]); };
  MK.need = function (id) { var c = MOVES[id]; if (!c) return Promise.reject(new Error('no move called ' + id)); return c.ready ? Promise.resolve(c) : getPack(c.pack).then(function () { return c; }); };

  // ---------------------------------------------------------------- bodies
  // rest: each joint from its parent in the T-pose. opts: ankle (joint above the sole), armsOut and stance (extra room a wide body needs), mass
  MK.body = function (rest, o) {
    o = o || {}; var b = { rest: rest || REST, armsOut: o.armsOut || 0, stance: o.stance || 0, mass: o.mass || 1, headBig: o.headBig || 0 }, r = b.rest;
    b.thigh = vlen(r[B.shinL]); b.shin = vlen(r[B.footL]); b.leg = b.thigh + b.shin; b.upper = vlen(r[B.foreArmL]); b.fore = vlen(r[B.handL]); b.ankle = o.ankle !== undefined ? o.ankle : -r[B.toeL][1] + 0.0012; b.hip = b.leg + b.ankle; b.toe = b.ankle + r[B.toeL][1]; b.L = b.leg / LEG0; b.arm = (b.upper + b.fore) / 0.5567; b.width = Math.abs(r[B.thighL][0]); return b;
  };
  MK.refBody = MK.body(REST);

  // ---------------------------------------------------------------- time: every phase at its own speed
  function pchip(x, y) {                // a smooth curve through points that never doubles back
    var n = x.length, h = [], d = [], m = [], i; for (i = 0; i < n - 1; i++) { h[i] = x[i + 1] - x[i]; d[i] = (y[i + 1] - y[i]) / (h[i] || 1e-6); }
    m[0] = d[0]; m[n - 1] = d[n - 2]; for (i = 1; i < n - 1; i++) { if (d[i - 1] * d[i] <= 0) m[i] = 0; else { var a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i]); } }
    return function (t) { if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1]; var k = 0; while (k < n - 2 && t > x[k + 1]) k++; var u = (t - x[k]) / h[k], u2 = u * u, u3 = u2 * u; return y[k] * (2 * u3 - 3 * u2 + 1) + h[k] * m[k] * (u3 - 2 * u2 + u) + y[k + 1] * (3 * u2 - 2 * u3) + h[k] * m[k + 1] * (u3 - u2); };
  }
  function timeline(c, r) {
    var sp = r.speed, w = r.weight, slow = Math.pow(1.45, w), seg = [], M = c.marks, L = { hold: 0, holdAt: 1e9 }, T = c.T, G = r.gravity, i;
    if (c.loop) {
      var rate = c.speed > 0.05 ? sp * Math.pow(G, 0.22) * Math.pow(r.legPush, -0.12) / Math.pow(1.14, w) : sp / Math.pow(1.2, w);
      L.T = T / rate; L.at = function (t) { return t * rate; }; L.marks = {}; L.to = function (s) { return s / rate; }; return L;
    }
    var air = 0, v, g, h;
    if (M && M.off !== undefined) {                                     // a jump: the air is thrown again, everything else is timed around it
      v = c.v0 * r.legPush * Math.pow(0.92, w); g = 9.81 * G; air = 2 * v / g; h = v * v / (2 * g); L.v = v; L.g = g; L.h = h; L.air = air;
      var hard = Math.pow(r.impact, 0.75) * Math.pow(Math.max(0.5, G), 0.2);
      if (M.hit !== undefined && M.hit > M.off && M.hit < M.land) seg = [[0, M.low, r.windup * slow], [M.low, M.off, 1 / Math.sqrt(r.legPush)], [M.off, M.land, null], [M.land, M.absorb, 1 / hard], [M.absorb, T, r.recover * slow]];
      else seg = [[0, M.low, (r.crouch > 1 ? Math.pow(r.crouch, 0.5) : Math.pow(r.crouch, 0.3)) * slow * (M.hit !== undefined ? r.windup : 1)], [M.low, M.off, 1 / Math.sqrt(r.legPush)], [M.off, M.land, null], [M.land, M.absorb, 1 / hard], [M.absorb, T, r.recover * slow * Math.pow(r.impact, 0.25)]];
    } else if (M && M.hit !== undefined) seg = [[0, M.go, r.windup * slow], [M.go, M.hit, Math.pow(1.12, w) / r.snap], [M.hit, Math.min(T, M.hit + 0.12), Math.pow(1.12, w) / Math.sqrt(r.snap)], [Math.min(T, M.hit + 0.12), T, r.recover * slow]];
    else seg = [[0, T, slow]];
    var out = [0], src = [0], o = 0;
    seg = seg.filter(function (s) { return s[1] - s[0] > 1e-3; });
    seg.forEach(function (s) { var d = s[2] === null ? air / Math.pow(sp, 0) : (s[1] - s[0]) * s[2] / sp; if (s[2] === null) { L.t0 = o; L.t1 = o + d; } o += d; out.push(o); src.push(s[1]); });
    // the air is linear in time, so the body's arc is a true parabola; the phases either side are smoothed on their own
    var parts = [], a = 0; if (L.t0 !== undefined) { var k0 = out.indexOf(L.t0), k1 = out.indexOf(L.t1); parts = [[0, k0], [k0, k1], [k1, out.length - 1]].filter(function (p) { return p[1] > p[0]; }); } else parts = [[0, out.length - 1]];
    var fn = parts.map(function (p) { return { a: out[p[0]], b: out[p[1]], f: pchip(out.slice(p[0], p[1] + 1), src.slice(p[0], p[1] + 1)) }; });
    var at = function (t) { for (i = 0; i < fn.length; i++) if (t <= fn[i].b || i === fn.length - 1) return fn[i].f(t); };
    var inv = function (s) { var lo = 0, hi = o; for (var q = 0; q < 30; q++) { var m = (lo + hi) / 2; if (at(m) < s) lo = m; else hi = m; } return (lo + hi) / 2; };
    var pop = r.pop, marks = [0].concat(src.slice(1));
    var base2 = at; if (pop > 0) at = function (t) { var s = base2(t), k = 0; while (k < src.length - 2 && s > src[k + 1]) k++; var u = (s - src[k]) / (src[k + 1] - src[k]), p = 1 + pop * 2.2, e = u < 0.5 ? Math.pow(2 * u, p) / 2 : 1 - Math.pow(2 - 2 * u, p) / 2; if (L.t0 !== undefined && t > L.t0 && t < L.t1) return lerp(s, lerp(src[k], src[k + 1], e), 0.5); if (M && M.hit !== undefined && Math.abs(src[k + 1] - M.hit) < 1e-6) e = lerp(u, Math.pow(u, p), 0.8); return lerp(src[k], src[k + 1], e); };
    L.hold = M && M.hit !== undefined ? r.hold : 0; L.holdAt = L.hold ? inv(M.hit) : 1e9; L.T = o + L.hold;
    var core = at; L.at = L.hold ? function (t) { return t <= L.holdAt ? core(t) : t < L.holdAt + L.hold ? M.hit : core(t - L.hold); } : core;
    L.to = function (s) { var t = inv(s); return t > L.holdAt + 1e-4 ? t + L.hold : t; };
    L.air01 = function (t) { if (L.t0 === undefined) return -1; if (t > L.holdAt) t = Math.max(L.holdAt, t - L.hold); return t <= L.t0 || t >= L.t1 ? -1 : (t - L.t0) / (L.t1 - L.t0); };
    L.marks = {}; if (M) for (var mk in M) L.marks[mk] = L.to(M[mk]); return L;
  }
  MK.timeline = timeline;

  // which part of the body a joint belongs to, how far down its chain it is (for drag), and how it springs
  var PART = [], DEPTH = [], HALF = [], j0;
  for (j0 = 0; j0 < NB; j0++) {
    var nm = BONES[j0]; PART[j0] = j0 === 0 ? 'hips' : j0 < 4 ? 'spine' : j0 < 6 ? 'head' : /shoulder|upperArm|foreArm|hand/.test(nm) ? 'arm' : /thigh|shin|foot|toe/.test(nm) ? 'leg' : 'finger';
    DEPTH[j0] = { hips: 0, spine: 0.15, chest: 0.3, upperChest: 0.45, neck: 0.8, head: 1.1, shoulder: 0.5, upperArm: 0.8, foreArm: 1.35, hand: 1.9 }[nm.replace(/[LR]$/, '')] || (PART[j0] === 'finger' ? 2.2 : 0);
    HALF[j0] = { spine: 0.05, chest: 0.06, upperChest: 0.07, neck: 0.09, head: 0.11, shoulder: 0.05, upperArm: 0.1, foreArm: 0.12, hand: 0.15 }[nm.replace(/[LR]$/, '')] || 0;
  }
  // scale a turn away from the reference: k all of it, kt only the part about axis (0 x, 1 y, 2 z)
  function scaleTurn(o, ref, q, k, kt, axis, max) {
    var d = qm(T1, qc(T2, ref), q); if (d[3] < 0) { d[0] = -d[0]; d[1] = -d[1]; d[2] = -d[2]; d[3] = -d[3]; }
    if (kt === k) { qlog(V1, d); var a = vlen(V1), lim = max || 2.6, s = k; if (a * s > lim) s = Math.max(1, lim / a); V1[0] *= s; V1[1] *= s; V1[2] *= s; qexp(d, V1); return qn(qm(o, ref, d)); }
    var t = [0, 0, 0, d[3]]; t[axis] = d[axis]; if (Math.abs(t[3]) + Math.abs(t[axis]) < 1e-6) t[3] = 1; qn(t); var sw = qm([], d, qc(T3, t)); qlog(V1, sw); V1[0] *= k; V1[1] *= k; V1[2] *= k; qexp(sw, V1); qlog(V1, t); V1[axis] = clamp(V1[axis] * kt, -1.9, 1.9); qexp(t, V1); return qn(qm(o, ref, qm(T1, sw, t)));
  }
  var T1 = [0, 0, 0, 1], T2 = [0, 0, 0, 1], T3 = [0, 0, 0, 1], V1 = [0, 0, 0], V2 = [0, 0, 0], V3 = [0, 0, 0];
  function addX(q, a) { return qn(qm(q, qset(T1, q), qaxis(1, 0, 0, a))); }
  function addY(q, a) { return qn(qm(q, qset(T1, q), qaxis(0, 1, 0, a))); }
  function preZ(q, a) { return qn(qm(q, qaxis(0, 0, 1, a), qset(T1, q))); }

  // two-bone reach: root at H, end wanted at A, lengths a and b; pole: which way the middle joint points; hx: its hinge (x axis) in the world
  function reach2(H, A, a, b, pole, soft) {
    var u = [A[0] - H[0], A[1] - H[1], A[2] - H[2]], d = vlen(u) || 1e-6, max = (a + b) * 0.9985, s = soft === undefined ? 0.006 : soft; u[0] /= d; u[1] /= d; u[2] /= d;
    var D = d > max - s ? max - s + s * (1 - Math.exp(-(d - max + s) / s)) : Math.max(d, Math.abs(a - b) + 0.02), x = (a * a - b * b + D * D) / (2 * D), h = Math.sqrt(Math.max(0, a * a - x * x)), k = dot(pole, u), p = norm([pole[0] - u[0] * k, pole[1] - u[1] * k, pole[2] - u[2] * k]);
    return { K: [H[0] + u[0] * x + p[0] * h, H[1] + u[1] * x + p[1] * h, H[2] + u[2] * x + p[2] * h], A: [H[0] + u[0] * D, H[1] + u[1] * D, H[2] + u[2] * D], over: d - D };
  }
  // the world turn of a bone that rests along `dir` (-1 for down the y axis, else along x), pointing along v, keeping its own hinge as near as it can to h
  function aimLeg(v, hinge) { var y = norm([-v[0], -v[1], -v[2]]), k = dot(hinge, y), x = norm([hinge[0] - y[0] * k, hinge[1] - y[1] * k, hinge[2] - y[2] * k]); return basis(x, y, cross(x, y)); }
  function aimArm(v, hinge, sg) { var x = norm([v[0] * sg, v[1] * sg, v[2] * sg]), k = dot(hinge, x), y = norm([hinge[0] - x[0] * k, hinge[1] - x[1] * k, hinge[2] - x[2] * k]); return basis(x, y, cross(x, y)); }

  // ---------------------------------------------------------------- the player
  function Player(body) {
    this.body = body || MK.refBody; this.pose = { q: new Float32Array(NB * 4), p: [0, HIP0, 0], stretch: new Float32Array(NB).fill(1), squash: 1, pivot: 0, face: { blink: 0, brow: 0, mouth: 0, squint: 0, smile: 0.2, lookX: 0, lookY: 0 }, X: [], G: [], root: [0, 0, 0], travel: [0, 0, 0] };
    for (var i = 0; i < NB; i++) { this.pose.q[i * 4 + 3] = 1; this.pose.X.push([0, 0, 0]); this.pose.G.push([0, 0, 0, 1]); }
    this.t = 0; this.rate = 1; this.playing = true; this.looping = true; this.on = null; this.events = []; this.clock = 0; this.seed = 1; this.gap = 0.25; this.inplace = true; this.reset();
  }
  MK.Player = Player;
  Player.prototype.reset = function () { this.sp = []; for (var i = 0; i < NB; i++) this.sp.push(null); this.sq = { x: 0, v: 0 }; this.lastSrc = null; this.held = null; this.lastStep = -1; this.whip = { x: 0, v: 0 }; this.root = [0, 0, 0]; };
  // move: an id or a clip; sliders: {id: 0..100}; opts: { blend seconds, at start time }
  Player.prototype.play = function (move, sliders, opts) {
    var c = typeof move === 'string' ? MOVES[move] : move; opts = opts || {}; if (!c || !c.ready) return false; if (sliders && sliders.mirror && !c.mirrored) c = MK.mirror(c);
    var had = this.clip; if (had && opts.blend !== 0) this._from(opts.blend || 0.14);
    this.clip = c; this.sliders = sliders || {}; this.R = resolve(this.sliders); this.TL = timeline(c, this.R); this.t = opts.at || 0; this.done = false; this.lastSrc = null; this.held = null; this.lastStep = -1; this.drop = undefined;
    if (!had || opts.blend === 0) { this.reset(); this.fade = null; } return true;
  };
  // new slider values for the move that is playing, keeping its place in the move
  Player.prototype.tune = function (sliders) { if (!this.clip) return; var s = this.TL.at(this.t % this.TL.T), n = this.clip.loop ? 0 : 0; this.sliders = sliders; this.R = resolve(sliders); this.TL = timeline(this.clip, this.R); this.t = this.clip.loop ? this.TL.to(((s % this.clip.T) + this.clip.T) % this.clip.T) : this.t > this.TL.T ? this.t : this.TL.to(s); this.drop = undefined; this.held = null; this.lastStep = -1; };
  Object.defineProperty(Player.prototype, 'duration', { get: function () { return this.TL ? this.TL.T : 0; } });
  Player.prototype._from = function (sec, stay) { var pp = this.pose.p.slice(); if (!stay && this.roots) { pp[0] -= this.pose.root[0]; pp[2] -= this.pose.root[2]; } this.fade = { q: new Float32Array(this.pose.q), p: pp, t: 0, d: sec, vq: this._vq ? new Float32Array(this._vq) : null, vp: this._vp ? this._vp.slice() : null }; };
  // jump to a moment, with the springs settled as they would have been
  Player.prototype.seek = function (t) { var c = this.clip; if (!c) return; this.reset(); this.fade = null; var a = Math.max(c.loop ? -1 : 0, t - 0.6), h = 1 / 60; if (this.R.loose || this.R.squash || this.R.impact > 1 || this.R.j) for (this.t = a; this.t < t - h; this.t += h) this._eval(h, true); this.t = t; this._eval(h, true); };
  Player.prototype.update = function (dt) {
    var c = this.clip, i; if (!c) return this.pose; this.events.length = 0; dt = Math.min(dt, 0.1); var d = this.playing ? dt * this.rate : 0; this.clock += dt;
    if (this.playing) { this.t += d; if (!c.loop && this.t > this.TL.T) { if (this.looping && this.t > this.TL.T + this.gap) { this.t = 0; this._from(0.18); this.lastSrc = null; this.held = null; this.lastStep = -1; this.events.push({ type: 'again' }); } else if (!this.done && !this.looping) { this.done = true; this.events.push({ type: 'end' }); } } }
    this._eval(d, false); if (this.on) for (i = 0; i < this.events.length; i++) this.on(this.events[i]); return this.pose;
  };

  Player.prototype._eval = function (dt, quiet) {
    var c = this.clip, r = this.R, TL = this.TL, body = this.body, P = this.pose, q = P.q, sp = this.sp, L = body.L, self = this, M = c.marks, i, j, a, k, S;
    // ---- time. Stepped styles hold a pose; a hit, a take-off or a landing always gets its own
    var tt = c.loop ? this.t : Math.min(this.t, TL.T), step = 0;
    if (r.fps) { step = Math.floor(tt * r.fps + 1e-4); var tq = step / r.fps; ['hit', 'off', 'land'].forEach(function (m) { var x = TL.marks[m]; if (x !== undefined && tt >= x && tq < x) { tq = x; step += 0.5; } }); if (this.held && this.lastStep === step) { this._events(tt, quiet); this.stepDt = (this.stepDt || 0) + dt; this._finishFace(dt, tt); return; } var sd = (this.stepDt || 0) + dt; this.stepDt = 0; if (!quiet && dt > 0) dt = sd; tt = tq; this.lastStep = step; this.held = true; }
    var ts = TL.at(tt), air = TL.air01 ? TL.air01(tt) : -1, ph = c.loop ? ts / c.T : 0, strike = M && M.hit !== undefined, E = envelopes(this, c, TL, tt);
    var ex = r.exaggerate, arm = r.armSwing, uneven = r.uneven + r.goofy * 0.25, mode = c.lies ? 0.35 : 1;       // a body on the ground takes less of everything
    var goof = r.goofy, tw = c.loop ? ph * 2 * PI : tt * 5.2;
    // hang: near the top of the jump the pose slows and the fall comes later
    if (air >= 0 && r.hang) { var hs = air; ts = lerp(ts, TL.at(TL.t0 + (TL.t1 - TL.t0) * clamp(0.5 + (hs - 0.5) * (0.35 + 1.3 * Math.abs(hs - 0.5)), 0, 1)), r.hang * 0.6); }
    // ---- pose
    var kLoad = strike ? lerp(1, r.load, E.load) : 1, kPow = strike ? lerp(1, r.power, Math.max(E.load, E.go, E.after * 0.7)) : 1, kFol = strike ? lerp(1, r.follow, E.after) : 1, kCr = M && M.off !== undefined ? E.crouch : 1, jj = r.j;
    for (j = 0; j < NB; j++) {
      var part = PART[j], lag = 0, amp = ex, tj = jj && jj[BONES[j]], qq = Tq[j];
      if (part !== 'leg' && part !== 'hips') lag = r.overlap * DEPTH[j] * (strike ? lerp(1, 0.25, E.near) : 1); if (tj && tj.lag) lag += tj.lag * 0.0015;
      c.q(qq, j, lag ? TL.at(clampLoop(c, TL, tt - lag)) : ts); if (part === 'finger') continue; Tr[0] = c.ref[j * 4]; Tr[1] = c.ref[j * 4 + 1]; Tr[2] = c.ref[j * 4 + 2]; Tr[3] = c.ref[j * 4 + 3];
      if (part === 'leg') { if (tj && tj.amp !== undefined && tj.amp !== 50) scaleTurn(qq, Tr, qset(Tz, qq), SI.armSwing.k(tj.amp), SI.armSwing.k(tj.amp), 1); continue; }
      var kt, ax = 1;
      if (part === 'hips') { if (c.tumbles) continue; amp = lerp(1, r.hipSway, 1) * lerp(1, ex, 0.5); kt = amp * kPow * lerp(1, kLoad * kFol, 0.8); amp *= lerp(1, kPow, 0.4) * kCr; }
      else if (part === 'spine') { amp = ex * r.bend * kCr * lerp(1, kPow, 0.4) * lerp(1, kFol, 0.8) * lerp(1, kLoad, 0.6); kt = ex * r.twist * kPow * kLoad * kFol; }
      else if (part === 'head') { amp = kt = lerp(1, ex, 0.5) * r.head; }
      else { ax = 0; amp = ex * arm * lerp(1, kLoad, limbOf(c, j) ? 0.9 : 0.3) * lerp(1, kFol, limbOf(c, j) ? 0.35 : 0.2); if (strike && limbOf(c, j)) amp = lerp(amp, lerp(1, amp, 0.25), E.near); kt = amp; if (/shoulder/.test(BONES[j])) amp = kt = lerp(1, amp, 0.6); }
      if (tj && tj.amp !== undefined && tj.amp !== 50) { a = SI.armSwing.k(tj.amp); amp *= a; kt *= a; }
      amp = lerp(1, amp, mode); kt = lerp(1, kt, mode); if (Math.abs(amp - 1) > 1e-3 || Math.abs(kt - 1) > 1e-3) scaleTurn(qq, Tr, qset(Tz, qq), amp, kt, ax);
    }
    // ---- posture laid over it
    var lean = r.lean * RAD * mode, heavy = r.weight, wild = strike ? r.wild : 0;
    if (c.speed > 1.8 && r.lean === 0 && ex > 1) lean += (ex - 1) * 0.09;
    if (lean) { preX(Tq[0], lean * 0.4); for (j = 1; j < 4; j++) addX(Tq[j], lean * 0.2); addX(Tq[4], -lean * 0.3); addX(Tq[5], -lean * 0.3); }
    if (r.look) { addX(Tq[4], r.look * RAD * 0.4); addX(Tq[5], r.look * RAD * 0.6); }
    if (heavy > 0 && !c.lies) { addX(Tq[2], heavy * 0.07); addX(Tq[3], heavy * 0.05); addX(Tq[5], -heavy * 0.08); }
    var out = (r.armsOut + body.armsOut + Math.max(0, heavy) * 9) * RAD * mode;
    if (out) { var g1 = strike ? 1 - E.near * 0.8 : 1; armOut(Tq, 'L', out * (limbIs(c, 'handL') ? g1 : 1)); armOut(Tq, 'R', out * (limbIs(c, 'handR') ? g1 : 1)); }
    if (r.elbows) { a = r.elbows * RAD; addY(Tq[B.foreArmL], -a * (limbIs(c, 'handL') ? 1 - E.near : 1)); addY(Tq[B.foreArmR], a * (limbIs(c, 'handR') ? 1 - E.near : 1)); }
    if (goof) {
      preZ(Tq[5], Math.sin(tw + 0.7) * 0.34 * goof); addX(Tq[5], Math.sin(tw * 2 + 1.3) * 0.2 * goof); addY(Tq[4], Math.sin(tw + 2.2) * 0.25 * goof); preZ(Tq[2], Math.sin(tw) * 0.16 * goof); preZ(Tq[1], Math.sin(tw + 0.4) * 0.12 * goof);
      armOut(Tq, 'L', (0.35 + 0.35 * Math.sin(tw * 2)) * goof); armOut(Tq, 'R', (0.35 + 0.35 * Math.sin(tw * 2 + 1.9)) * goof); addY(Tq[B.foreArmL], -(0.6 + 0.6 * Math.sin(tw * 2 + 0.8)) * goof); addY(Tq[B.foreArmR], (0.6 + 0.6 * Math.sin(tw * 2 + 2.6)) * goof); preZ(Tq[B.handL], Math.sin(tw * 2 + 1.7) * 0.7 * goof); preZ(Tq[B.handR], Math.sin(tw * 2 + 3.4) * 0.7 * goof);
    }
    if (r.uneven) { preZ(Tq[0], (0.5 - 0.5 * Math.cos(tw)) * 0.14 * r.uneven); preZ(Tq[2], -(0.5 - 0.5 * Math.cos(tw)) * 0.12 * r.uneven); }
    if (r.tremble) for (j = 1; j < 14; j++) { a = 0.05 * r.tremble; addX(Tq[j], a * wave(j, this.clock * 47)); preZ(Tq[j], a * wave(j + 31, this.clock * 43)); }
    if (wild) wildSwing(Tq, c, E, wild);
    // landing: the head, chest and arms are thrown down by the stop
    var slam = this.whip; if (E.slam && !quiet) { } if (M && M.absorb !== undefined || c.loop && r.impact > 1.02) { a = E.slam; if (a) { addX(Tq[2], a * 0.32); addX(Tq[3], a * 0.24); addX(Tq[4], a * 0.3); addX(Tq[5], a * 0.42); armOut(Tq, 'L', -a * 0.2); armOut(Tq, 'R', -a * 0.2); } }
    if (jj) for (j = 0; j < NBODY; j++) { tj = jj[BONES[j]]; if (tj && (tj.x || tj.y || tj.z)) qn(qm(Tq[j], qset(T1, Tq[j]), euler(tj.x || 0, tj.y || 0, tj.z || 0))); }
    if (r.boil) for (j = 1; j < 14; j++) { a = 0.05 * r.boil; k = step || Math.floor(this.clock * 12); addX(Tq[j], a * (hash(k * 3.1 + j * 17) - 0.5) * 2); preZ(Tq[j], a * (hash(k * 5.7 + j * 29) - 0.5) * 2); }
    hands(Tq, c, r, E); elbowLimits(Tq);
    // ---- the hips
    var H = c.v3(V1, c.P, ts), bx = c.loop ? c.mean[0] : 0, bz = c.loop ? c.mean[2] : 0, stK = (c.loop && c.speed <= 0.05) ? 1 : r.stride * (c.loop ? Math.pow(r.legPush, 0.35) : 1), hx, hy, hz, rise = 0;
    hx = L * (bx + (H[0] - bx) * (c.loop ? r.hipSway : c.kind === 'shot' ? 1 : stK)); hz = L * (bz + (H[2] - bz) * (c.loop ? 1 : stK));
    P.root[0] = c.loop ? 0 : hx - L * c.P[0] * (c.kind === 'shot' ? 1 : stK); P.root[2] = c.loop ? 0 : hz - L * c.P[2] * (c.kind === 'shot' ? 1 : stK);
    var stand = body.hip + L * (c.y0 - HIP0), dy = H[1] - c.y0;
    if (c.loop) { dy *= r.bounce * lerp(1, ex, 0.4) * Math.pow(r.legPush, c.speed > 0 ? 0.8 : 0) * Math.pow(r.gravity, -0.35); hy = stand + L * dy; if (c.speed > 1.8 && (r.gravity < 1 || r.legPush > 1)) hy += L * 0.05 * (Math.pow(r.gravity, -0.6) * r.legPush - 1) * 0.6; }
    else if (M && M.off !== undefined) {
      if (air >= 0) { var u = air, us = clamp((TL.at(tt) - M.off) / (M.land - M.off), 0, 1), res = H[1] - (lerp(c.yOff, c.yLand, us) + c.h0 * 4 * us * (1 - us)); if (r.hang) { var ht = r.hang; u = u < 0.5 ? 0.5 * Math.pow(2 * u, 1 - 0.38 * ht) : 1 - 0.5 * Math.pow(2 - 2 * u, 1 - 0.0 * ht) * 1; u = clamp(u, 0, 1); } rise = L * (TL.h / 1) * 4 * u * (1 - u); hy = body.hip + L * (lerp(c.yOff, c.yLand, us) - HIP0 + res * 0.9) + rise; }
      else hy = body.hip + L * (c.y0 - HIP0 + dy * (dy < 0 ? E.crouch : 1));
    } else hy = stand + L * dy * (dy < 0 && !c.lies ? lerp(1, ex, 0.6) * (heavy > 0 ? 1 + heavy * 0.25 : 1) : 1);
    if (!c.lies && air < 0) hy -= L * (r.low + Math.max(0, heavy) * 0.035);
    if (goof) { hx += L * 0.05 * goof * Math.sin(tw); hy -= L * 0.04 * goof * (0.5 - 0.5 * Math.cos(tw * 2)); }
    if (r.uneven) hy -= L * 0.07 * r.uneven * (0.5 - 0.5 * Math.cos(tw));
    if (wild) { hz += L * wild * (0.16 * E.after - 0.1 * E.load + 0.1 * E.go); }
    if (strike && r.reach > 0 && c.limb.indexOf('hand') === 0) hz += L * r.reach * 0.35 * E.near;
    if (E.slam) hy -= L * 0.07 * E.slam;
    // long steps lower the hips, as they do on a real body
    if (c.loop && c.speed > 0.05) { if (this.drop === undefined) this.drop = reachDrop(c, body, r, stK); hy -= this.drop; }
    P.p[0] = hx; P.p[1] = Math.max(hy, L * 0.06); P.p[2] = hz;
    // ---- springs, then the head steadied
    if (dt > 0 || quiet) {
      for (j = 1; j < 14; j++) {
        tj = jj && jj[BONES[j]]; var lo = clamp(r.loose + (tj && tj.loose ? tj.loose / 100 : 0), 0, 1.4); if (!lo) { sp[j] = null; continue; }
        var s = sp[j]; if (!s) { s = sp[j] = { q: Tq[j].slice(), v: [0, 0, 0] }; continue; }
        qm(T1, qc(T2, Tq[j]), s.q); qlog(V2, T1); var half = HALF[j] * (0.35 + 1.5 * lo) * lo, ov = r.overshoot * lerp(0.6, 1.1, Math.min(1, lo)); for (k = 0; k < 3; k++) { SS.x = V2[k]; SS.v = s.v[k]; spring(SS, half, Math.min(0.7, ov), Math.max(dt, 1e-4)); V2[k] = SS.x; s.v[k] = SS.v; } var al = vlen(V2); if (al > 1.5) { k = 1.5 / al; V2[0] *= k; V2[1] *= k; V2[2] *= k; } qexp(T1, V2); qm(s.q, Tq[j], T1); qn(s.q); qset(Tq[j], s.q);
      }
      elbowLimits(Tq);
    } else for (j = 1; j < 14; j++) if (sp[j] && (r.loose || (jj && jj[BONES[j]] && jj[BONES[j]].loose))) qset(Tq[j], sp[j].q);
    // ---- forward: joints to places
    var G = P.G, X = P.X, st = P.stretch, R0 = body.rest; for (i = 0; i < NB; i++) st[i] = 1;
    if (r.rubber && strike) { a = 1 + r.rubber * 0.95 * E.rub; if (c.limb === 'handL') st[B.foreArmL] = st[B.handL] = a; else if (c.limb === 'handR') st[B.foreArmR] = st[B.handR] = a; }
    if (r.rubber && !strike) { a = 1 + r.rubber * 0.18 * (1 + Math.sin(tw)); k = 1 + r.rubber * 0.18 * (1 - Math.sin(tw)); st[B.foreArmL] = st[B.handL] = a; st[B.foreArmR] = st[B.handR] = k; }
    if (r.squash && air >= 0) { a = 1 + 0.18 * r.squash * Math.abs(1 - 2 * air); st[B.shinL] = st[B.footL] = st[B.shinR] = st[B.footR] = a; }
    if (r.head < 1 && !c.tumbles && !c.lies) steadyHead(Tq, c, 1 - r.head);
    fk(Tq, P.p, R0, st, G, X, 14);
    // ---- the hands: moved to where the strike is aimed
    if (strike && c.limb.indexOf('hand') === 0) { S = c.limb.slice(-1); var o3 = strikeOffset(c, r, E, L, S, 0); if (vlen(o3) > 1e-3) moveHand(Tq, P, body, S, o3); }
    // ---- and kept out of the floor in slides, falls and handstands
    if (!(air >= 0)) { armUp(Tq, P, body, 'L'); armUp(Tq, P, body, 'R'); }
    // ---- the feet: put back on the ground, then the legs bent to meet them
    var rootVX = 0; for (i = 0; i < 2; i++) { S = i ? 'R' : 'L'; leg(this, c, r, E, Tq, P, S, ts, air, stK, tw, TL); }
    // ---- done: write out, fade from the move before
    for (j = 0; j < NB; j++) { a = j * 4; qq = Tq[j]; q[a] = qq[0]; q[a + 1] = qq[1]; q[a + 2] = qq[2]; q[a + 3] = qq[3]; }
    if (this.fade && !quiet) { var F = this.fade; F.t += dt; k = F.t / F.d; if (k >= 1) this.fade = null; else { k = 1 - smooth(k); for (j = 0; j < NB; j++) { a = j * 4; T1[0] = q[a]; T1[1] = q[a + 1]; T1[2] = q[a + 2]; T1[3] = q[a + 3]; T2[0] = F.q[a]; T2[1] = F.q[a + 1]; T2[2] = F.q[a + 2]; T2[3] = F.q[a + 3]; slerp(T3, T1, T2, k); q[a] = T3[0]; q[a + 1] = T3[1]; q[a + 2] = T3[2]; q[a + 3] = T3[3]; } for (j = 0; j < 3; j++) P.p[j] = lerp(P.p[j], F.p[j] + (this.roots && j !== 1 ? P.root[j] : 0), k); } }
    // ground covered by a walk or run, per second of play
    k = c.loop ? L * stK / TL.T : 0; P.travel[0] = k * c.stride[0]; P.travel[2] = k * c.stride[1];
    // squash and stretch: stretched by speed, squashed by the stop, springing back
    if (r.squash) { var goal = air >= 0 ? 0.26 * Math.abs(1 - 2 * air) * Math.min(1.3, TL.v / 2.4) : E.squash; if (dt > 0) { SS.x = this.sq.x - goal; SS.v = this.sq.v; spring(SS, 0.05, 0.45, dt); this.sq.x = SS.x + goal; this.sq.v = SS.v; } P.squash = clamp(1 + r.squash * this.sq.x, 0.5, 1.6); } else { P.squash = 1; this.sq.x = this.sq.v = 0; }
    P.pivot = rise; P.src = ts; P.air = air; this._events(c.loop ? this.t : Math.min(this.t, TL.T), quiet); this._finishFace(dt, tt, E);
  };
  var SS = { x: 0, v: 0 }, Tq = [], Tr = [0, 0, 0, 1], Tz = [0, 0, 0, 1]; for (j0 = 0; j0 < NB; j0++) Tq.push([0, 0, 0, 1]);
  function preX(q, a) { return qn(qm(q, qaxis(1, 0, 0, a), qset(T1, q))); }
  function clampLoop(c, TL, t) { return c.loop ? t : clamp(t, 0, TL.T); }
  function limbIs(c, n) { return c.limb === n; }
  function limbOf(c, j) { return !!c.limb && BONES[j].slice(-1) === c.limb.slice(-1) && c.limb.indexOf('hand') === 0; }
  function armOut(Q, S, a) { preZ(Q[B['upperArm' + S]], S === 'L' ? a : -a); }
  // how much of each phase we are in, 0 to 1
  function envelopes(pl, c, TL, t) {
    var M = TL.marks, r = pl.R, E = { load: 0, go: 0, near: 0, after: 0, rub: 0, crouch: 1, slam: 0, squash: 0 }, u;
    if (M.hit !== undefined) {
      var g = M.go, h = M.hit, h1 = h + TL.hold, w = Math.max(0.08, h - g), rec = Math.max(0.15, TL.T - h1);
      E.load = ramp(0, Math.max(0.03, g), t) * (1 - ramp(g + w * 0.15, h - w * 0.1, t)); E.go = ramp(g, h, t) * (1 - ramp(h1, h1 + rec * 0.5, t));
      E.near = ramp(g + w * 0.35, h, t) * (1 - ramp(h1, h1 + Math.min(0.4, rec * 0.55), t)); E.after = ramp(h - 0.02, h1 + Math.min(0.28, rec * 0.4), t) * (1 - ramp(h1 + rec * 0.35, h1 + rec * 0.95, t)); u = clamp((t - g) / w, 0, 1); E.rub = t < h1 ? u * u * u : 1 - ramp(h1, h1 + Math.min(0.22, rec * 0.35), t);
      E.squash = -0.1 * E.load + 0.08 * E.go;
    }
    if (M.off !== undefined) {
      var hard = r.impact, vk = clamp((TL.v || 2) / 2.2, 0.4, 2.2); E.crouch = t < M.off ? lerp(r.crouch * Math.pow(r.legPush, 0.3), 1, ramp(M.low, M.off, t)) : t >= M.land ? lerp(1, Math.pow(hard, 0.55) * lerp(1, vk, 0.4), ramp(M.land, M.absorb, t)) : 1;
      if (t >= M.land) { u = t - M.land; var d = Math.max(0.05, M.absorb - M.land); E.slam = Math.max(0, hard - 1) * 0.75 * vk * (u < d ? smooth(u / d) : Math.exp(-(u - d) * 4.5 / Math.max(0.6, r.recover))); E.slam = Math.min(1.35, E.slam); E.squash = -0.34 * Math.min(1.5, Math.pow(hard, 0.5) * vk) * (u < d ? smooth(u / d * 1.4) : Math.exp(-(u - d) * 9)); }
      else if (t < M.off) E.squash = -0.16 * ramp(M.low * 0.4, M.low, t) * (1 - ramp(M.low, M.off, t)) * Math.min(1.4, r.crouch);
    }
    if (c.loop && c.speed > 0) { var k = 0, s = 0; ['L', 'R'].forEach(function (S) { c.contacts[S].forEach(function (I) { var x = ((t / TL.T) - I[0]) % 1; if (x < 0) x += 1; if (I[0] > 0.001 || c.contacts[S].length < 2) { s = Math.max(s, x < 0.35 ? (x < 0.07 ? smooth(x / 0.07) : 1 - smooth((x - 0.07) / 0.2)) : 0); } }); }); E.squash = (0.5 - s) * 0.16 * (c.speed > 1.8 ? 1.3 : 0.8); E.slam = Math.max(0, r.impact - 1) * 0.42 * s; }
    return E;
  }
  // the hand's target, away from where the capture put it (metres, body frame)
  function strikeOffset(c, r, E, L, S, foot) {
    var sg = S === 'L' ? 1 : -1, w = r.wild, n = E.near, o = [r.aimSide * n, r.aimUp * n, r.reach * n]; if (foot) return [o[0] * L, o[1] * L, o[2] * L];
    var mid = E.go * (1 - E.near) * 4; mid = Math.min(1, mid);
    o[0] += sg * w * (0.2 * E.load + 0.34 * mid - 0.3 * E.after); o[1] += w * (0.24 * E.load + 0.05 * mid - 0.2 * E.after); o[2] += w * (-0.34 * E.load + 0.12 * E.near); return [o[0] * L, o[1] * L, o[2] * L];
  }
  function wildSwing(Q, c, E, w) {
    var S = c.limb.slice(-1), sg = S === 'L' ? 1 : -1, foot = c.limb.indexOf('foot') === 0, k = w * (foot ? 0.6 : 1);
    [1, 2, 3].forEach(function (j) { addY(Q[j], sg * k * (0.27 * E.load - 0.2 * E.go - 0.2 * E.after)); }); addX(Q[1], k * (-0.12 * E.load + 0.1 * E.go + 0.2 * E.after)); addX(Q[2], k * (-0.1 * E.load + 0.1 * E.after)); preZ(Q[2], sg * k * (-0.12 * E.load + 0.14 * E.go)); addX(Q[5], k * (0.16 * E.go - 0.2 * E.after)); preZ(Q[5], sg * k * 0.25 * E.after);
    var O = S === 'L' ? 'R' : 'L'; armOut(Q, O, k * (0.5 * E.load + 0.7 * E.go + 0.4 * E.after)); addY(Q[0], sg * k * (0.2 * E.load - 0.2 * E.go - 0.1 * E.after));
  }
  // knees and elbows only bend one way
  function elbowLimits(Q) { for (var i = 0; i < 2; i++) { var q = Q[i ? B.foreArmR : B.foreArmL], sg = i ? 1 : -1, y = q[1], w = q[3], l = Math.sqrt(y * y + w * w); if (l < 1e-5) continue; var a = 2 * Math.atan2(y / l, w / l); if (a > PI) a -= 2 * PI; if (a < -PI) a += 2 * PI; var f = a * sg, g = clamp(f, 0.03, 2.55); if (f < -1.6) g = 2.55; if (g === f) continue; qm(T1, q, qaxis(0, 1, 0, -a)); qn(qm(q, qset(T3, T1), qaxis(0, 1, 0, g * sg))); } }
  function hands(Q, c, r, E) {
    var both = r.fist, auto = c.kind === 'strike' && c.cat !== 'throw' && c.cat !== 'swing' ? 0.95 : 0;
    ['L', 'R'].forEach(function (S) { var k = both < 0 ? both : Math.max(both, auto), sg = S === 'L' ? -1 : 1, F = B['index1' + S]; if (!k) return; for (var i = 0; i < 12; i++) { var j = F + i, seg = i % 3, full = [1.25, 1.65, 1.1][seg], a = k > 0 ? full : 0; slerp(Q[j], qset(Tz, Q[j]), k > 0 ? qaxis(0, 0, 1, sg * a) : qaxis(0, 0, 1, -sg * [0.12, 0.2, 0.15][seg]), Math.abs(k)); } if (k > 0) { j = B['thumb1' + S]; for (i = 0; i < 3; i++) slerp(Q[j + i], qset(Tz, Q[j + i]), qm([], qm([], qaxis(0, 1, 0, -sg * [0.66, -0.17, 0.83][i]), qaxis(0, 0, 1, -sg * [0.03, 0, -0.05][i])), qaxis(1, 0, 0, i ? 0 : 0.2)), k);      // the thumb folds across the first two fingers
     } });
  }
  function steadyHead(Q, c, k) { var g = qm([], qm([], qm([], Q[0], Q[1]), Q[2]), Q[3]), r = [0, 0, 0, 1], i, w, m = [0, 0, 0, 1]; for (i = 0; i < 4; i++) { w = [c.ref[i * 4], c.ref[i * 4 + 1], c.ref[i * 4 + 2], c.ref[i * 4 + 3]]; r = qm([], r, w); } var d = qm([], qc([], g), r); slerp(m, [0, 0, 0, 1], d, k * 0.9); qn(qm(Q[4], m, qset(T1, Q[4]))); }
  function fk(Q, p, rest, st, G, X, upto) { for (var j = 0; j < upto; j++) { var a = PAR[j]; if (a < 0) { qset(G[j], Q[j]); X[j][0] = p[0]; X[j][1] = p[1]; X[j][2] = p[2]; } else { qn(qm(G[j], G[a], Q[j])); var o = rest[j], s = st[j]; V3[0] = o[0] * s; V3[1] = o[1] * s; V3[2] = o[2] * s; qrot(V3, G[a], V3.slice()); X[j][0] = X[a][0] + V3[0]; X[j][1] = X[a][1] + V3[1]; X[j][2] = X[a][2] + V3[2]; } } }
  MK.ik = { reach2: reach2, aimLeg: aimLeg };
  MK.fk = function (pose, body) { var Q = []; for (var j = 0; j < NB; j++) Q.push([pose.q[j * 4], pose.q[j * 4 + 1], pose.q[j * 4 + 2], pose.q[j * 4 + 3]]); fk(Q, pose.p, body.rest, pose.stretch, pose.G, pose.X, NB); return pose.X; };
  // move a hand by o, the chest helping, the elbow staying on its side
  function moveHand(Q, P, body, S, o, lift) {
    var u = B['upperArm' + S], f = B['foreArm' + S], h = B['hand' + S], sg = S === 'L' ? 1 : -1, G = P.G, X = P.X, st = P.stretch, a = body.upper * st[f], b = body.fore * st[h], t = [X[h][0] + o[0], X[h][1] + o[1], X[h][2] + o[2]];
    // what the arm cannot reach, the chest leans into
    var d = Math.hypot(t[0] - X[u][0], t[1] - X[u][1], t[2] - X[u][2]), over = d - (a + b) * 0.97; if (over > 0) { over = Math.min(over, 0.22 * body.L); var ln = over / (0.5 * body.L); addX(Q[1], ln * 0.45); addX(Q[2], ln * 0.45); addY(Q[3], -sg * ln * 0.8); fk(Q, P.p, body.rest, st, G, X, 14); }
    var gh = G[h].slice(), pole = [X[f][0] - (X[u][0] + X[h][0]) / 2, X[f][1] - (X[u][1] + X[h][1]) / 2, X[f][2] - (X[u][2] + X[h][2]) / 2]; pole[0] += sg * 0.02; pole[1] += (lift || 0) - 0.03;
    var k = reach2(X[u], t, a, b, pole, 0.01), hy = qrot([], G[u], [0, 1, 0]), fy = qrot([], G[f], [0, 1, 0]), n = cross([k.K[0] - X[u][0], k.K[1] - X[u][1], k.K[2] - X[u][2]], [k.A[0] - k.K[0], k.A[1] - k.K[1], k.A[2] - k.K[2]]); if (vlen(n) > 1e-4) { norm(n); if (dot(n, hy) < 0) n = [-n[0], -n[1], -n[2]]; hy = [lerp(hy[0], n[0], 0.8), lerp(hy[1], n[1], 0.8), lerp(hy[2], n[2], 0.8)]; fy = hy; }
    var gu = aimArm([k.K[0] - X[u][0], k.K[1] - X[u][1], k.K[2] - X[u][2]], hy, sg), gf = aimArm([k.A[0] - k.K[0], k.A[1] - k.K[1], k.A[2] - k.K[2]], fy, sg);
    qn(qm(Q[u], qc(T1, G[PAR[u]]), gu)); qn(qm(Q[f], qc(T1, gu), gf)); qn(qm(Q[h], qc(T1, gf), gh)); fk(Q, P.p, body.rest, st, G, X, 14);
  }
  // an elbow or hand that would go into the floor: the upper arm, then the forearm, is turned up just enough, straight up, so nothing flips
  function armUp(Q, P, body, S) {
    var u = B['upperArm' + S], f = B['foreArm' + S], h = B['hand' + S], G = P.G, X = P.X, L = body.L, lo = 0.034 * L, soft = 0.03 * L; if (X[f][1] > lo + soft && X[h][1] > lo + soft) return;
    var gh = G[h].slice(), any = false;
    [[u, f, PAR[u]], [f, h, u]].forEach(function (z) {
      var p = X[z[0]], e = X[z[1]], over = e[1] - lo; if (over >= soft) return;
      var d = [e[0] - p[0], e[1] - p[1], e[2] - p[2]], ln = vlen(d) || 1e-6, y = lo + (over > -soft ? (over + soft) * (over + soft) / (4 * soft) : 0), flat = Math.hypot(d[0], d[2]); if (flat < 1e-4) return;
      var ang = Math.asin(clamp((y - p[1]) / ln, -1, 1)) - Math.asin(clamp(d[1] / ln, -1, 1)); if (ang <= 0) return; ang *= Math.min(1, flat / (0.04 * L));
      var g = qm([], qaxis(-d[2] / flat, 0, d[0] / flat, ang), G[z[0]]); qn(qm(Q[z[0]], qc(T1, G[z[2]]), g)); fk(Q, P.p, body.rest, P.stretch, G, X, 14); any = true;
    });
    if (any) { qn(qm(Q[h], qc(T1, G[f]), gh)); fk(Q, P.p, body.rest, P.stretch, G, X, 14); }
  }
  // the ankle's path for this body and these sliders: ground feet scale about the body's own ground point
  function footTarget(c, r, body, S, ts, stK, o) {
    var F = c.feet[S], L = body.L, A = c.v3(V2, F.A, ts), sg = S === 'L' ? 1 : -1, y = A[1] - ANKLE, wide = (body.width - 0.0884 * L) + (r.stance + body.stance) * L, bx = c.loop ? c.mean[0] : 0;
    var liftK = r.lift * (c.kind === 'jump' || c.lies ? 1 : lerp(1, r.exaggerate, 0.5)) * (c.loop && c.speed > 1.8 ? 1 : 1), hi = c.limb === 'foot' + S ? 1 : liftK;
    o[0] = L * A[0] * (c.loop && Math.abs(c.stride[0]) > 0.05 ? stK : 1) + sg * wide * (c.lies ? 0.3 : 1); o[1] = body.ankle + L * (y > 0.012 ? 0.012 + (y - 0.012) * hi : y); o[2] = L * (c.loop ? A[2] * stK : c.kind === 'shot' ? A[2] * r.stride : A[2] * stK); return o;
  }
  function reachDrop(c, body, r, stK) { var w = 0, o = [0, 0, 0], h = [0, 0, 0], n = 24; for (var i = 0; i < n; i++) { var t = i / n * c.T; c.v3(h, c.P, t); ['L', 'R'].forEach(function (S) { if (!c.down(S, t)) return; footTarget(c, r, body, S, t, stK, o); var x = o[0] - (S === 'L' ? 1 : -1) * body.width - body.L * h[0], z = o[2] - body.L * h[2], flat = Math.hypot(x, z), hy = body.hip + body.L * (c.y0 - HIP0 + (h[1] - c.y0) * r.bounce), max = body.leg * 0.992, need = flat < max ? hy - (o[1] + Math.sqrt(max * max - flat * flat)) : 0.2 * body.L; w = Math.max(w, need); }); } return clamp(w * 0.8, 0, body.L * 0.2); }
  MK._footTarget = footTarget;
  function leg(pl, c, r, E, Q, P, S, ts, air, stK, tw, TL) {
    var body = pl.body, L = body.L, F = c.feet[S], t = B['thigh' + S], s = B['shin' + S], f = B['foot' + S], e = B['toe' + S], G = P.G, X = P.X, o = [0, 0, 0], sg = S === 'L' ? 1 : -1, st = P.stretch, M = c.marks, jj = r.j;
    // the capture's own leg, for which way the knee points
    var fi = c.frame(ts), i0 = Math.min(c.n - 2, Math.floor(fi)), fu = fi - i0, a = i0 * 4; Ta[0] = F.Q[a]; Ta[1] = F.Q[a + 1]; Ta[2] = F.Q[a + 2]; Ta[3] = F.Q[a + 3]; Tb[0] = F.Q[a + 4]; Tb[1] = F.Q[a + 5]; Tb[2] = F.Q[a + 6]; Tb[3] = F.Q[a + 7]; var gF = slerp([], Ta, Tb, fu);
    footTarget(c, r, body, S, ts, stK, o);
    var down = c.down(S, ts), hs = c.v3([0, 0, 0], c.P, ts);
    if (air >= 0) {                                                       // in the air the feet hang from the hips, not from the ground
      var A = c.v3([0, 0, 0], F.A, ts), v = [L * (A[0] - hs[0]) + sg * (body.width - 0.0884 * L) + sg * r.stance * L * 0.5, L * (A[1] - hs[1]), L * (A[2] - hs[2])], tuck = (r.lift - 1) * 0.22 * L * Math.sin(PI * air); v[1] += tuck; var kk = Math.min(1, Math.min(air, 1 - air) * 7); o[0] = lerp(o[0], P.p[0] + v[0], kk); o[1] = P.p[1] + v[1] - (1 - kk) * 0; o[2] = lerp(o[2], P.p[2] + v[2], kk);
      if (r.squash) { o[1] -= L * 0.08 * r.squash * Math.abs(1 - 2 * air); }
    } else if (M && M.off !== undefined && !down) { var lk = Math.max(ts > M.land ? 1 : 0, 0); }
    if (r.uneven && c.loop && S === 'R') { o[1] = body.ankle + (o[1] - body.ankle) * (1 - 0.65 * r.uneven); }
    if (r.goofy && c.loop && !down) { o[0] += sg * L * 0.12 * r.goofy; o[1] += L * 0.09 * r.goofy; gF = qm([], qaxis(0, 1, 0, sg * 0.5 * r.goofy), gF); }
    if (c.marks && c.limb === 'foot' + S) { var k3 = strikeOffset(c, r, E, L, S, 1); o[0] += k3[0]; o[1] += k3[1]; o[2] += k3[2]; if (r.load !== 1) { var bk = (r.load - 1) * E.load * 0.2 * L; o[2] -= bk; o[1] += bk * 0.5; } if (r.wild) { o[0] += sg * 0.14 * r.wild * L * E.go * (1 - E.near); o[1] += 0.12 * r.wild * L * E.near; } }
    // the foot's own turn
    var tj = jj && jj['foot' + S]; if (tj && (tj.x || tj.y || tj.z)) gF = qm([], gF, euler(tj.x || 0, tj.y || 0, tj.z || 0));
    if (r.stance > 0.02 && !c.lies) gF = qm([], qaxis(0, 1, 0, sg * r.stance * 1.4), gF);
    // hip joint in the world
    var h = B['thigh' + S], rh = body.rest[h], v1 = qrot([], G[0], rh), H = [P.p[0] + v1[0], P.p[1] + v1[1], P.p[2] + v1[2]], la = body.thigh * st[s], lb = body.shin * st[f];
    var thF = qm([], G[0], Q[t]), shF = qm([], thF, Q[s]), hx = qrot([], thF, [1, 0, 0]), hx2 = qrot([], shF, [1, 0, 0]), fw = qrot([], thF, [0, 0, 1]), kd = qrot([], thF, [0, -1, 0]), sd = qrot([], shF, [0, -1, 0]), pole = [kd[0] * 0.5 - sd[0] * 0.5 + fw[0] * 0.12, kd[1] * 0.5 - sd[1] * 0.5 + fw[1] * 0.12, kd[2] * 0.5 - sd[2] * 0.5 + fw[2] * 0.12];
    if (jj) { var tt = jj['thigh' + S], ts2 = jj['shin' + S], ca = tt && (tt.x || tt.y || tt.z || (tt.amp !== undefined && tt.amp !== 50)), cb = ts2 && (ts2.x || (ts2.amp !== undefined && ts2.amp !== 50)); if (ca || cb) { var kn = [H[0] + kd[0] * la, H[1] + kd[1] * la, H[2] + kd[2] * la]; o = [kn[0] + sd[0] * lb, kn[1] + sd[1] * lb, kn[2] + sd[2] * lb]; } }
    // never through the floor
    var toeV = qrot([], gF, body.rest[e]), heel = body.ankle * 0.98; if (!c.lies || o[1] < heel) { var toeY = o[1] + toeV[1], lowT = body.toe; if (toeY < lowT) o[1] += lowT - toeY; if (o[1] < heel && !c.lies) o[1] = heel; if (o[1] < 0.045 * L) o[1] = 0.045 * L; }
    // a planted foot that is out of reach comes up on its toes instead of floating off the ground
    if (down && air < 0 && !c.lies) { var need = Math.hypot(o[0] - H[0], o[1] - H[1], o[2] - H[2]) - (la + lb) * 0.998; if (need > 0) { var toeW = [o[0] + toeV[0], o[1] + toeV[1], o[2] + toeV[2]], ax = qrot([], gF, [1, 0, 0]), best = 0; for (i0 = 1; i0 <= 9; i0++) { var g2 = qm([], qaxis(ax[0], ax[1], ax[2], i0 * 0.1), gF), v4 = qrot([], g2, body.rest[e]), o2 = [toeW[0] - v4[0], toeW[1] - v4[1], toeW[2] - v4[2]]; best = i0; if (Math.hypot(o2[0] - H[0], o2[1] - H[1], o2[2] - H[2]) <= (la + lb) * 0.998) break; } if (H[2] > o[2] || c.stride[1] < 0) { gF = g2; o = o2; } } }
    var k = reach2(H, o, la, lb, pole, 0.004), gT = aimLeg([k.K[0] - H[0], k.K[1] - H[1], k.K[2] - H[2]], hx), gS = aimLeg([k.A[0] - k.K[0], k.A[1] - k.K[1], k.A[2] - k.K[2]], hx2);
    // a knee can only fold so far: when that holds the ankle low, the foot tips up instead of going through the floor
    if (k.A[1] + toeV[1] < body.toe - 0.004 * L) { var ax2 = qrot([], gF, [1, 0, 0]), g3 = gF; for (i0 = 1; i0 <= 14 && k.A[1] + toeV[1] < body.toe - 0.002 * L; i0++) { g3 = qm([], qaxis(ax2[0], ax2[1], ax2[2], -i0 * 0.08), gF); toeV = qrot([], g3, body.rest[e]); } gF = g3; }
    qn(qm(Q[t], qc(T1, G[0]), gT)); qn(qm(Q[s], qc(T1, gT), gS)); qn(qm(Q[f], qc(T1, gS), gF));
    // toes: bend to stay flat when the heel is up, as the capture does, and never point through the floor
    var gE = qn(qm([], gF, Q[e])), tl = 0.07 * L, tip = qrot([], gE, [0, 0, 1]), lowest = clamp((0.002 - (k.A[1] + toeV[1] - body.toe)) / tl, -1, 0.2); if (!c.lies && tip[1] < lowest) { var tx = qrot([], gE, [1, 0, 0]), rise = Math.asin(clamp(lowest, -1, 1)) - Math.asin(clamp(tip[1], -1, 1)); gE = qn(qm([], qaxis(tx[0], tx[1], tx[2], -rise), gE)); qn(qm(Q[e], qc(T1, gF), gE)); }
    G[t] = gT; G[s] = gS; G[f] = gF; G[e] = gE; X[t] = H; X[s] = k.K; X[f] = k.A; X[e] = [k.A[0] + toeV[0], k.A[1] + toeV[1], k.A[2] + toeV[2]]; P['down' + S] = down; P['over' + S] = k.over;
  }
  // footsteps, take-off, landing, the blow, the release
  Player.prototype._events = function (t, quiet) {
    var c = this.clip, TL = this.TL, s, ev = this.events, last = this.lastSrc; this.lastSrc = t; if (quiet || last === null || last === undefined || t <= last) return;
    if (c.loop) { if (!(c.speed > 0.05)) return; ['L', 'R'].forEach(function (S) { c.contacts[S].forEach(function (I) { if (I[0] < 0.001 && c.contacts[S].length > 1) return; var a = Math.floor(last / TL.T - I[0]), b = Math.floor(t / TL.T - I[0]); if (b > a) ev.push({ type: 'step', side: S, force: clamp((c.speed / 3) * Math.pow(TL.T ? 1 : 1, 1), 0.25, 1.2) }); }); }); return; }
    var M = TL.marks, hit = function (n) { return M[n] !== undefined && last < M[n] && t >= M[n]; };
    if (hit('go')) ev.push({ type: 'whoosh', limb: c.limb }); if (hit('hit')) ev.push({ type: c.cat === 'throw' ? 'release' : 'hit', limb: c.limb, speed: (c.peak || 6) * this.R.snap * this.R.speed }); if (hit('off')) ev.push({ type: 'takeoff', force: TL.v }); if (hit('land')) ev.push({ type: 'land', force: TL.v * Math.sqrt(1) * Math.pow(this.R.impact, 0.8), v: TL.v });
    if (M.off === undefined) ['L', 'R'].forEach(function (S) { c.contacts[S].forEach(function (I) { if (I[0] <= 0.001) return; s = TL.to(I[0] * c.T); if (last < s && t >= s) ev.push({ type: 'step', side: S, force: 0.4 }); }); });
  };
  Player.prototype._finishFace = function (dt, t, E) {
    var f = this.pose.face, c = this.clip, r = this.R, e = r.effort, k = this.clock + this.seed * 3.7, b = k % 3.6, want = { brow: 0, mouth: 0, squint: 0, smile: 0.15 }; if (E) this.E = E; E = this.E || { load: 0, go: 0, after: 0, slam: 0, crouch: 1 };
    f.blink = b < 0.16 ? Math.sin(b / 0.16 * PI) : 0; want.brow = clamp((E.load * 0.7 + E.go * 1.1 + (E.slam || 0) * 0.8) * e, -1, 1.4); want.squint = clamp((E.go * 0.7 + (E.slam || 0) * 0.9) * e, 0, 1); want.mouth = clamp((E.go * 0.9 + E.after * 0.4 + (this.pose.air >= 0 ? 0.6 : 0)) * e, 0, 1.2);
    if (c.speed > 2) { want.mouth = 0.35 * e; want.brow = 0.35 * e; } if (c.cat === 'react') { want.mouth = 0.9 * e; want.brow = -0.8 * e; } if (c.cat === 'emote' || c.cat === 'dance') want.smile = 0.9; if (/Sad|Old|Limp|sad/.test(c.id)) { want.smile = -0.6; want.brow = -0.6; } if (/Angry|angry|Zombie/.test(c.id)) { want.smile = -0.5; want.brow = 0.9; } if (/Happy|cheer|laugh/.test(c.id)) { want.mouth = 0.6; want.smile = 1; }
    var a = 1 - Math.exp(-dt * 16); ['brow', 'mouth', 'squint', 'smile'].forEach(function (n) { f[n] += (want[n] - f[n]) * a; }); f.lookX += ((c.loop && !c.speed ? wave(3, k * 0.7) * 0.5 : 0) - f.lookX) * a * 0.4; f.lookY += (0 - f.lookY) * a * 0.4;
  };

  // ---------------------------------------------------------------- recipes: one line that says everything
  MK.recipe = {
    // "jump legPush=36 armSwing=25 foreArmL.amp=70" -> { move, sliders }
    read: function (txt) {
      var out = { move: null, body: null, sliders: {} }; String(txt || '').trim().split(/[\s,;]+/).forEach(function (w) { var m; if (!w) return; if (!(m = /^([A-Za-z0-9]+)(?:\.([a-z]+))?[=:](-?[\w.]+)$/.exec(w))) { if (!out.move && /^[A-Za-z]\w*$/.test(w)) out.move = w; return; } var k = m[1], f = m[2], v = m[3]; if (k === 'body') { out.body = v; return; } if (k === 'mirror') { out.sliders.mirror = v === '1' || v === 'true'; return; } if (f) { if (B[k] === undefined || MK.JOINT_FIELDS[f] === undefined || isNaN(+v)) return; var J = out.sliders.joints = out.sliders.joints || {}; (J[k] = J[k] || {})[f] = clamp(+v, -180, 180); } else { var id = SI[k] ? k : BYNAME[k.toLowerCase()]; if (id && !isNaN(+v)) out.sliders[id] = clamp(+v, 0, 100); } }); return out;
    },
    write: function (move, sliders, body) { var o = [move], c = MK.moves[move], j, f; S.forEach(function (s) { var v = sliders[s.id]; if (v !== undefined && Math.round(v) !== s.def && (!c || MK.applies(s, c))) o.push(s.id + '=' + Math.round(v)); }); if (sliders.mirror) o.push('mirror=1'); if (sliders.joints) for (j in sliders.joints) for (f in sliders.joints[j]) if (sliders.joints[j][f] !== MK.JOINT_FIELDS[f]) o.push(j + '.' + f + '=' + Math.round(sliders.joints[j][f])); if (body) o.push('body=' + body); return o.join(' '); }
  };
  var BYNAME = {}; S.forEach(function (s) { BYNAME[s.name.toLowerCase().replace(/\W/g, '')] = s.id; });

  // left and right swapped
  var MIR = {}; MK.mirror = function (c) {
    if (MIR[c.id]) return MIR[c.id]; var n = c.n, Q = new Float32Array(c.Q.length), P = new Float32Array(c.P.length), f, j, m = {}, swap = function (s) { return s.replace(/L$/, '\u0001').replace(/R$/, 'L').replace('\u0001', 'R'); };
    for (f = 0; f < n; f++) { P[f * 3] = -c.P[f * 3]; P[f * 3 + 1] = c.P[f * 3 + 1]; P[f * 3 + 2] = c.P[f * 3 + 2]; for (j = 0; j < NB; j++) { var o = B[swap(BONES[j])]; if (o === undefined) o = j; var a = (f * NB + j) * 4, b = (f * NB + o) * 4; Q[b] = c.Q[a]; Q[b + 1] = -c.Q[a + 1]; Q[b + 2] = -c.Q[a + 2]; Q[b + 3] = c.Q[a + 3]; } }
    for (var k in c) if (c.hasOwnProperty(k) && ['Q', 'P', 'feet', 'hand', 'ref', 'headY', 'mean', 'atHit'].indexOf(k) < 0) m[k] = c[k]; m.dur = c.T; m.contacts = { L: c.contacts.R, R: c.contacts.L }; if (c.limb) m.limb = swap(c.limb); m.stride = [-c.stride[0], c.stride[1]]; var d = new Clip(c.id, m); d.fill(Q, P, n); d.mirrored = true; return MIR[c.id] = d;
  };
  return MK;
});
