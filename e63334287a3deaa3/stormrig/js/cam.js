/*
 * The camera (SR.Cam). Its angles move with the mouse the moment the mouse moves; its place follows the player on springs, so
 * the body surges ahead when it accelerates and swings in when it brakes. Everything felt goes through here: trauma (shake),
 * kick (a blow the view takes and recovers from), fov, roll with the bank.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, R = SR.R, TUN = SR.TUNING, V3 = T.Vector3;
  var C = SR.Cam = { yaw: 0, pitch: 0, fwd: new V3(0, 0, 1), right: new V3(-1, 0, 0), up: new V3(0, 1, 0), pos: new V3(), piv: new V3(), trauma: 0, cine: null, free: true, dist: 4, look: 1, focus: null };
  // side: over the right shoulder · up · back · fov · h: the height it turns about · lift: how far it climbs when there is no room behind
  var MODE = C.MODE = {
    foot:   { side: .52, up: .30, back: 2.7, fov: 58, h: 1.42, lift: .38 }, sneak: { side: .56, up: .22, back: 2.35, fov: 56, h: 1.08, lift: .46 }, throw: { side: .60, up: .25, back: 1.7, fov: 50, h: 1.45 },
    bench:  { side: .5, up: .35, back: 1.9, fov: 52, h: 1.45 },
    kettle: { side: .85, up: .4, back: 3.75, fov: 62, h: 1.6, lift: .62 }, haul: { side: 2.05, up: .62, back: 3.9, fov: 64, h: 1.5, lift: .62 }, rivet: { side: .95, up: .42, back: 2.9, fov: 52, h: 1.66, lift: .5 }, charge: { side: .35, up: .55, back: 4.4, fov: 78, h: 1.35, lift: .7 },
    ground: { side: .72, up: .42, back: 4.0, fov: 62, h: 1.5 }, hover: { side: .80, up: .55, back: 4.9, fov: 64, h: 1.35 }, aim: { side: .92, up: .38, back: 3.0, fov: 47, h: 1.42 },
    fly:    { side: 0, up: 1.05, back: 4.5, fov: 70, h: .95 }, boost: { side: 0, up: 1.0, back: 4.0, fov: 87, h: .95 },
    beam:   { side: 2.9, up: 1.45, back: 6.3, fov: 72, h: 1.35 }, storm: { side: -.3, up: -.55, back: 6.4, fov: 72, h: 1.7 }, duel: { side: 2.9, up: -.35, back: 6.2, fov: 64, h: 1.5 }, bigbeam: { side: 3.9, up: 1.25, back: 7.8, fov: 76, h: 1.35 }, slam: { side: .45, up: .75, back: 4.7, fov: 74, h: 1.15 },
    push:   { side: -1.7, up: 1.0, back: 6.4, fov: 66, h: 1.25 }, lame: { side: .62, up: .28, back: 2.6, fov: 54, h: 1.4, lift: .4 }
  };
  for (var mk in MODE) MODE[mk].lift = MODE[mk].lift || 0;
  C.mode = 'foot'; var big = 0, rise = 0, high = 0, still = 0, sh = 1, room = { x: 1, v: 0 }, FEEL = [[.13, 0], [-.13, 0], [.34, 0], [-.34, 0], [0, .12], [0, .3], [0, -.12], [0, -.3]], fd = new V3(), under = {}, wall = 0, cur = Object.assign({}, MODE.foot), lag = { x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, z: { x: 0, v: 0 } }, kp = { x: 0, v: 0 }, ky = { x: 0, v: 0 }, kf = { x: 0, v: 0 }, kz = { x: 0, v: 0 }, roll = 0, noiseT = 0, dNow = 4, eul = new T.Euler(0, 0, 0, 'YXZ'), hold = 0;
  C.kick = function (p, y, z) { var k = SR.settings.shake ? 1 : .35; kp.v += p * k * 14; ky.v += (y || 0) * k * 14; kz.v += (z || 0) * k * 10; };
  C.punch = function (deg) { kf.v += deg * (SR.settings.shake ? 11 : 5); };                          // the lens jumps wider (or narrower), and settles
  C.shake = function (k) { C.trauma = Math.min(1, C.trauma + k); };
  C.quake = function (p, r) { var d = C.pos.distanceTo(p); C.shake(M.sat(1.25 - d / (r * 7)) * M.clamp(r / 7, .25, .9)); };
  C.snap = function (yaw, pitch) { if (yaw != null) C.yaw = yaw; if (pitch != null) C.pitch = pitch; lag.x.x = lag.y.x = lag.z.x = lag.x.v = lag.y.v = lag.z.v = 0; hold = 1; roll = 0; lev = null; };
  // nod: with a wall close behind, the eye is near and high up, and whoever it follows would sink out of the picture: then the view tips down after them (and the lens widens). C.dirs(true): the way the player
  // looks, without it, for finding the eye's place; everybody else (the crosshair, the lamp, the hook) goes by what is in the picture
  var nod = 0, pan = 0, wide = 0, nodS = { x: 0, v: 0 }, panS = { x: 0, v: 0 }, nF = new V3(), nU = new V3(), nR = new V3(), TILT = { kettle: 1, haul: 1, charge: .8, slam: .8, foot: 1, sneak: 1, lame: 1 };
  C.dirs = function (plain) { var p = C.pitch - (plain ? 0 : nod), y = C.yaw - (plain ? 0 : pan), cp = Math.cos(p); C.fwd.set(Math.sin(y) * cp, Math.sin(p), Math.cos(y) * cp); C.right.set(-Math.cos(y), 0, Math.sin(y)); C.up.crossVectors(C.right, C.fwd); };
  // after a dive the view comes up by itself, so that the landing is seen and who stands around it. A hand on the view keeps its say: what it turns is added, and more than a little ends this
  var lev = null; C.level = function (to, sec) { lev = C.pitch < to ? { by: to - C.pitch, t: 0, d: sec, hand: 0, done: 0 } : null; };
  // A thumb on glass is late and slides past, and whoever it is after keeps moving. So with aim help on (never with a mouse, and never in full flight, where the view steers) the view turns slower while
  // somebody is near its middle, which lets it stop on them, and while they are shot at it goes along with them for a good half of the way they move across it. A quick swipe goes through as it always did
  var fol = { e: null, y: 0, p: 0, wy: 0, wp: 0, ry: 0, rp: 0, at: 0, t: 0 };
  function help(look, real) {
    var I = SR.In, P = SR.G.player, A = SR.Combat.aim, e = A.foe || A.lock, S = P && P.S, on = real > 0 && I.dev !== 'kbm' && SR.settings.assist && e && e.alive && !e.ghost && P && !P.dead && !P.frozen && P.kind !== 'foot' && P.mode !== 'fly' && P.mode !== 'dive' && !(S && (S.lunge || S.painting));
    if (!on) { fol.e = null; fol.wy = fol.wp = fol.ry = fol.rp = 0; return 1; }
    var w = A.foe && A.part && A.part.weak ? A.part : null; if (e.targets && !w) { fol.e = null; fol.wy = fol.wp = fol.ry = fol.rp = 0; return 1; }   // (of the giant only the place that counts: its middle goes another way than the mast one is after)
    var c = w ? w.c : e.aim || e.c, x = c.x - C.pos.x, y = c.y - C.pos.y, z = c.z - C.pos.z, L = Math.hypot(x, z), ay = Math.atan2(x, z), ap = Math.atan2(y, L), key = w || e;
    fol.t += real; if (fol.e !== key || L < 3) fol.ry = fol.rp = fol.t = 0; else if (SR.G.time !== fol.at) { fol.ry = M.clamp(M.wrap(ay - fol.y) / fol.t, -1.6, 1.6); fol.rp = M.clamp((ap - fol.p) / fol.t, -1, 1); } if (SR.G.time !== fol.at || !fol.t) { fol.e = key; fol.y = ay; fol.p = ap; fol.at = SR.G.time; fol.t = 0; }   // (from step to step: a fast screen draws twice for every step they take)
    fol.wy = M.damp(fol.wy, fol.ry, 14, real); fol.wp = M.damp(fol.wp, fol.rp, 14, real); if (I.down('fire') || I.down('aim')) { C.yaw = M.wrap(C.yaw + fol.wy * .6 * real); C.pitch = M.clamp(C.pitch + fol.wp * .6 * real, -1.45, 1.40); }
    var fast = Math.hypot(look.x, look.y) * C.look / real; return M.lerp(.58, 1, M.smooth((fast - 1.4) / 2.4));
  }
  C.turn = function (look, real) { if (!C.free) return; var k = C.look * help(look, real); if (lev && (lev.hand += Math.abs(look.y * k)) > .12) lev = null; C.yaw = M.wrap(C.yaw - look.x * k); C.pitch = M.clamp(C.pitch - look.y * k, -1.45, 1.40); C.dirs(); };
  // cine: { pos, at (Vector3s or functions), fov, roll, ease } takes the camera over until C.cine = null
  var want = new V3(), at = new V3(), tmp = new V3(), q = new T.Quaternion(), camQ = new T.Quaternion(), m4 = new T.Matrix4(), UP = new V3(0, 1, 0), cinK = 0, cinP = new V3(), low = new V3(), cinQ = new T.Quaternion(), pivS = new V3(), pv = new V3(), velS = new V3(), ls = new V3(), off = new V3(), aside = new V3();
  // the camera never ends up inside a big machine either (f.big: tells which of its parts are in the way)
  // posts and beams are too thin to hide anybody: the camera looks past them, and only steps round one it would stand in
  function thin(b) { var x = Math.min(b.hx, b.hz) < .25, l = Math.max(b.hx, b.hz) < .4, y = b.y1 - b.y0 < .5; return x && (l || y); }
  var THIN = { skip: thin }, _nr = [], BACK = { skip: thin, into: 0 }, spare = [];
  // In a tall hall the eye may back a little way into the rock, which is only seen from inside: so whoever stands against the wall stays in the picture. t: where the way back meets the rock. Only as far
  // as all four corners of the picture still open into the hall, and not at a grazing angle: along a wall, or straight down, one would look past the edge of everything
  function deeper(t, back) {
    var top = SR.W.ceiling(want.x, want.z), hi = Math.min(back - t, 2.2), lo = 0; if (top < 5 || hi <= 0) return t; var b = Math.tan(R.camera.fov * Math.PI / 360) * 1.04, a = b * R.camera.aspect;
    if (opens(t, t + hi, a, b)) lo = hi; else for (var i = 0; i < 5; i++) { var m = (lo + hi) / 2; if (opens(t, t + m, a, b)) lo = m; else hi = m; } return t + lo * M.smooth(M.inv(5, 7, top));
  }
  function opens(t, d, a, b) {
    var W = SR.W, x = want.x + tmp.x * d, y = want.y + tmp.y * d, z = want.z + tmp.z * d, i, s; for (i = 1; i < 4; i++) { s = t + .1 + (d - t) * i / 3; if (W.caveD(want.x + tmp.x * s, want.z + tmp.z * s) > .05) return false; }   // (out into the next tunnel, or round a nose of rock)
    var lim = Math.min(7, (.15 - W.caveD(x, z)) / .3); for (i = 0; i < 4; i++) { var u = i & 1 ? a : -a, v = i & 2 ? b : -b, dx = nF.x + nR.x * u + nU.x * v, dy = nF.y + nU.y * v, dz = nF.z + nR.z * u + nU.z * v, ok = false; for (s = .2; s < lim; s += .2 + s * .15) { var X = x + dx * s, Y = y + dy * s, Z = z + dz * s; if (Y < W.terrainH(X, Z) + .05) break; if (W.caveD(X, Z) > .1 && Y < W.ceiling(X, Z) - .1) { ok = true; break; } } if (!ok) return false; } return true;
  }
  // where the view comes out of the rock when the eye is in it: in the middle and at the corners (mat.js draws what can be seen from there)
  C.out = []; function peep() {
    var W = SR.W, n = 0, p = C.pos; if (W.cave && W.caveD(p.x, p.z) < .1) { var b = Math.tan(R.camera.fov * Math.PI / 360), a = b * R.camera.aspect; for (var i = 0; i < 5; i++) { var u = i ? (i & 1 ? a : -a) : 0, v = i ? (i & 2 ? b : -b) : 0, dx = C.fwd.x + C.right.x * u + C.up.x * v, dz = C.fwd.z + C.right.z * u + C.up.z * v; for (var s = .3; s < 9; s += .3) if (W.caveD(p.x + dx * s, p.z + dz * s) > .4) { var q = spare[n] || (spare[n] = new V3()); C.out[n++] = q.set(p.x + dx * s, 0, p.z + dz * s); break; } } } C.out.length = n;
  }
  function round(p) {
    if (SR.W.cave) { var W = SR.W, d = W.caveD(p.x, p.z) + (BACK.into && BACK.into + .4); if (d < .2) { var gx = W.caveD(p.x + .1, p.z) - W.caveD(p.x - .1, p.z), gz = W.caveD(p.x, p.z + .1) - W.caveD(p.x, p.z - .1), gl = Math.hypot(gx, gz); if (gl > .01) { p.x += gx / gl * (.2 - d); p.z += gz / gl * (.2 - d); } } }
    _nr.length = 0; SR.W.near(p.x, p.z, .6, _nr); for (var i = 0; i < _nr.length; i++) { var b = _nr[i]; if (b.off || !thin(b) || p.y > b.y1 + .12 || p.y < b.y0 - .12) continue; var c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), dx = p.x - b.x, dz = p.z - b.z, lx = dx * c - dz * s, lz = dx * s + dz * c, ex = b.hx + .16 - Math.abs(lx), ez = b.hz + .16 - Math.abs(lz); if (ex <= 0 || ez <= 0) continue; if (ex < ez) lx += ex * (lx < 0 ? -1 : 1); else lz += ez * (lz < 0 ? -1 : 1); p.x = b.x + lx * c + lz * s; p.z = b.z - lx * s + lz * c; } }
  // (whoever stands right against one starts out inside the margin round it: then only what is really in the way counts.) One that turns
  // see-through between the eye and the hero (f.gives) is no reason to come any nearer: fled from, it cost the fight its hero, again and again
  function clear(o, d, t) { for (var i = 0, L = SR.G.foes; i < L.length; i++) { var f = L[i]; if (!f.big || f.gives) continue; var h = f.trace(o, d, t, .35, f.big, 1); if (h && h.t < .02 && (h = f.trace(o, d, t, .1, f.big, 1))) h.t = Math.max(0, h.t - .12); if (h && h.t < t) t = h.t; } return t; }
  // out to the shoulder first (want), then back: neither goes through a wall. Returns how far back it may go, and leaves the way in tmp and in wall how far off the first thing on it is (0: nothing). dt: this is the one that counts, so the shoulder eases
  function boom(side, up, back, dt) {
    want.copy(at).addScaledVector(C.right, side).addScaledVector(UP, up); tmp.subVectors(want, at); var full = tmp.length(); if (full > .01) { tmp.divideScalar(full); var h0 = SR.W.ray(at.x, at.y, at.z, tmp.x, tmp.y, tmp.z, full + .25, THIN), sl = Math.max(0, clear(at, tmp, h0 ? Math.max(0, h0.t - .25) : full)), sk = sl / full; if (dt != null) { sh = hold ? sk : M.damp(sh, sk, sk < sh ? 22 : 4, dt); sl = Math.min(sh * full, h0 ? Math.max(0, h0.t - .1) : full); } want.copy(at).addScaledVector(tmp, sl); }
    tmp.copy(C.fwd).negate(); var nearest = M.lerp(1.3, .4, M.sat(want.distanceTo(at) / .7)); BACK.into = 0; var h1 = SR.W.ray(want.x, want.y, want.z, tmp.x, tmp.y, tmp.z, back + .3, BACK), e; wall = h1 ? h1.t : 0; if (h1 && h1.terrain && SR.W.cave && !h1.ny && (e = deeper(wall, back)) > wall) { wall = e + .36; BACK.into = Math.max(0, -SR.W.caveD(want.x + tmp.x * e, want.z + tmp.z * e)); }
    var d = got = clear(want, tmp, Math.min(wall ? wall - .36 : back, back)); return d >= nearest ? d : wall ? Math.min(nearest, Math.max(d, wall - .2)) : nearest;
  }
  // feelers round the way back, to both sides, above and below: a corner that is about to cut the view off already pulls it in, so it glides round
  // instead of jumping. Only what comes close to the line counts, not a wall that runs alongside
  function feel(d, back) {
    var soft = d; for (var i = 0; i < FEEL.length; i++) { var a = FEEL[i][0], b = FEEL[i][1], c = Math.cos(a), s = Math.sin(a); if (a) fd.set(tmp.x * c + tmp.z * s, tmp.y, tmp.z * c - tmp.x * s); else { s = Math.sin(b); fd.copy(tmp).multiplyScalar(Math.cos(b)).addScaledVector(C.up, s); } a += b; var h = SR.W.ray(want.x, want.y, want.z, fd.x, fd.y, fd.z, back + .3, BACK), t = Math.max(.3, clear(want, fd, h ? Math.min(back, h.t - .36) : back)); if (t < soft) soft = Math.min(soft, t + (back - t) * M.sat(Math.max(Math.abs(a) / .55, t * Math.abs(s) / .9))); }
    return Math.max(soft, Math.min(d, 1.3));
  }
  // With a wall behind the right shoulder it looks over the left one instead, from farther out if need be, until there is room again: else it would hang over the head, and nobody would see whom they play. Never while aiming
  var over = 0, arm = 1, armK = 1, armT = 0, got = 0, ARM = { kettle: 1, haul: 1, charge: 1, foot: 1, sneak: 1, ground: 1, hover: 1 }, KEEP = { aim: 1, rivet: 1, throw: 1 }; 
  function space(side, up, back) { boom(side, up, back); if (got < .1) return got; ls.copy(want).addScaledVector(tmp, got).sub(at); var n = ls.length(), h = SR.W.ray(at.x, at.y, at.z, ls.x / n, ls.y / n, ls.z / n, n - .2, BACK); return h ? got * M.sat(h.t / n) * .5 : got; }   // (straight from there to the hero nothing may stand in between either)
  function shoulder(side, up, back, dt) {
    var w = side < 1.2 ? 1.6 : 1; armT -= dt; if (hold) { arm = 1; armT = 0; } if (!ARM[C.mode]) { if (!KEEP[C.mode]) arm = 1; else if (arm < -1) arm = -1; } else if (armT <= 0) {   // (while aiming it stays at the shoulder it was at)
      var r = space(side, up, back), was = arm; if (arm > 0 ? r < back * .35 : r < back * .5) { var l = space(-side, up, back), l2 = w > 1 && l < back * .42 ? space(-side * w, up, back) : 0, b = l2 > l + .3 ? -1.6 : -1; l = Math.max(l, l2); if (arm > 0) { if (l > r + .35) arm = b; } else if (r > l + .3) arm = 1; else if (l2 && b < arm) arm = b; } else arm = 1;
      if ((arm > 0) !== (was > 0)) armT = .5; }
    armK = hold ? arm : M.damp(armK, arm, 6, dt); return side * Math.max(armK, -w);
  }
  // how far the view has to tip down so that the body's middle stands no lower in the picture than it does with room behind, and turn aside (pan) so that it is not cut off at the edge.
  // Whoever looks up on purpose is left to it
  function tip(P, back, up, dt) {
    var w = TILT[C.mode] || 0, to = 0, tp = 0, wd = 0; if (w && back > 0) {
      wd = w * 10 * M.smooth(M.inv(.12, .5, 1 - C.dist / back)); var p = C.pitch, b0 = Math.atan2(at.y - P.cpos.y + cur.up + Math.sin(p) * -back, back * Math.cos(p)) + p, fx = Math.sin(C.yaw), fz = Math.cos(C.yaw), f = Math.max(.35, (P.cpos.x - C.pos.x) * fx + (P.cpos.z - C.pos.z) * fz);
      to = w * M.clamp(Math.atan2(C.pos.y - P.cpos.y, f) + p - Math.max(b0, Math.atan(.36 * Math.tan((cur.fov + wd) * Math.PI / 360))), 0, .9) * M.smooth(M.inv(.5, .08, p));
      var r = Math.atan2((C.pos.x - P.cpos.x) * fz - (C.pos.z - P.cpos.z) * fx, f), lim = Math.atan(.46 * Math.tan((cur.fov + wd) * Math.PI / 360) * Math.max(1, R.camera.aspect)); tp = w * M.clamp(Math.abs(r) - lim, 0, .5) * Math.sign(r); }
    if (hold) { nodS.x = to; panS.x = tp; nodS.v = panS.v = 0; wide = wd; } else if (dt > 0) { M.spring(nodS, to, to > nodS.x ? 11 : 6, 1, dt); M.spring(panS, tp, 8, 1, dt); wide = M.damp(wide, wd, 5, dt); } nod = nodS.x + over * .085; pan = panS.x;
  }
  // P: { cpos: the body's middle drawn this frame, v: its speed (m/s), bank, fast 0..1, mode }
  C.frame = function (dt, P) {
    var cam = R.camera, mo = MODE[C.mode] || MODE.foot, k = hold ? 1 : 1 - Math.exp(-dt * (C.mode === 'aim' || C.mode === 'throw' ? 9 : 4.6)); for (var n in cur) cur[n] += (mo[n] - cur[n]) * k; if (lev && !C.cine) { lev.t += dt; var lk = M.smooth(lev.t / lev.d); C.pitch = M.clamp(C.pitch + lev.by * (lk - lev.done), -1.45, 1.40); lev.done = lk; if (lk >= 1) lev = null; } if (hold) nod = pan = wide = 0; C.dirs(); nF.copy(C.fwd); nU.copy(C.up); nR.copy(C.right); C.dirs(true);
    // the pivot trails the body by what the body's speed asks: ahead when it surges, close when it stops
    tmp.copy(P.v); if (hold) velS.copy(tmp); pv.subVectors(tmp, velS); velS.lerp(tmp, 1 - Math.exp(-dt * 3.2)); var L = P.lagK == null ? .022 : P.lagK;
    if (dt > 0) { M.spring(lag.x, -pv.x * L * 2.2, 9, .9, dt); M.spring(lag.y, -pv.y * L * 1.7, 9, .9, dt); M.spring(lag.z, -pv.z * L * 2.2, 9, .9, dt); M.spring(kp, 0, 15, .55, dt); M.spring(ky, 0, 15, .55, dt); M.spring(kf, 0, 8, .8, dt); M.spring(kz, 0, 11, .5, dt); }
    if (hold) pivS.copy(P.cpos); var fy = P.floorY; pivS.x = P.cpos.x; pivS.z = P.cpos.z; pivS.y = hold ? P.cpos.y : M.damp(pivS.y, P.cpos.y, fy ? 14 : 40, dt); if (Math.abs(pivS.y - P.cpos.y) > .5) pivS.y = P.cpos.y - Math.sign(P.cpos.y - pivS.y) * .5;
    C.piv.copy(pivS); C.piv.y += cur.h - (P.mid || .95);   // cpos is the body's middle, h is measured from the feet
    tmp.set(M.clamp(lag.x.x, -2.4, 2.4), M.clamp(lag.y.x, -1.8, 1.8), M.clamp(lag.z.x, -2.4, 2.4)); at.copy(C.piv); var ll = tmp.length(); if (ll > .02) { tmp.divideScalar(ll); var hl = SR.W.ray(at.x, at.y, at.z, tmp.x, tmp.y, tmp.z, ll + .3, THIN); if (hl) ll = Math.max(0, hl.t - .3); at.addScaledVector(tmp, ll); }
    // a giant close by: a step further off, so that both are in the picture
    var gd = 99; for (var gi = 0, GL = SR.G.foes; gi < GL.length; gi++) { var gf = GL[gi]; if (gf.big && gf.gives && gf.alive && !gf.hush) gd = Math.min(gd, gf.c.distanceTo(P.cpos)); } big = hold ? (gd < 12 ? 1 : 0) : M.damp(big, 1 - M.smooth(M.inv(9, 14, gd)), 1.6, dt);
    var side = cur.side * (C.sideK == null ? 1 : C.sideK), up = cur.up + .25 * big, back = cur.back * (C.distK || 1) * (1 + .42 * big), asp = cam.aspect, most = 99;
    over = hold ? 0 : M.damp(over, P.over || 0, P.over > over ? 11 : 1.8, dt); up += over;   // (what they jump over is not to stand between them and the eye)
    if (asp < 1) { back *= 1 + .16 * M.smooth(M.inv(1, .5, asp)); most = Math.tan(cur.fov * Math.PI / 360) * Math.min(1.45, 1.05 / asp) * asp * .54 * back; side = M.clamp(side, -most, most); }   // an upright phone is narrow: whoever it follows stays in the picture
    if (side > .1) side = M.clamp(shoulder(side, up, back, dt), -most, most); else arm = armK = 1;
    // no room behind: it climbs and slides in behind the head, and looks over whoever it follows instead of at the rivets on their back
    if (cur.lift > .01 && back > 0) { var fr = feel(boom(side, up, back), back), r = M.smooth(M.sat((back * .75 - fr) / 1.5)) * (arm < 0 ? .3 : 1), h9 = TILT[C.mode] ? M.smooth(M.inv(back * .64, back * .35, fr)) * M.inv(.5, .1, C.pitch) : 0; high = hold ? h9 : M.damp(high, h9, h9 > high ? 7 : 2.5, dt); if (hold || r >= rise) { rise = hold ? r : M.damp(rise, r, 7, dt); still = .5; } else if ((still -= dt) <= 0) rise = M.damp(rise, r, 1.8, dt); side *= 1 - .6 * rise; up += cur.lift * (rise + 1.45 * high); } else rise = high = 0;   // (and hardly any at all: right up, and down upon them from above)
    // it draws in as a corner comes, and goes out again gently; and never through a wall. (Rock and houses are not seen from inside: so it glides out of them, within a tenth of a second, instead of jumping)
    var d = boom(side, up, back, dt), soft = feel(d, back) / (back || 1), quick = hold ? 0 : C.dist - 18 * dt; if (hold) { room.x = soft; room.v = 0; dNow = back; } else { M.spring(room, soft, soft < room.x ? 14 : 4.5, 1, dt); dNow = back < dNow ? M.damp(dNow, back, 28, dt) : M.damp(dNow, back, 5, dt); }
    if (dNow * room.x > d) { room.x = Math.max(M.damp(room.x, d / dNow, 28, dt), Math.min(room.x, quick / dNow)); room.v = Math.min(0, room.v); } if (wall) room.x = Math.min(room.x, Math.max(.1, wall - .22, quick) / dNow); C.dist = dNow * room.x;
    C.pos.copy(want).addScaledVector(tmp, C.dist); ls.copy(C.pos); round(C.pos); off.subVectors(C.pos, ls); if (hold) aside.copy(off); else aside.lerp(off, 1 - Math.exp(-20 * dt)); C.pos.addVectors(ls, aside); tip(P, back, up, dt); C.dirs(); peep();   // (round a post, or out of the rock: quickly, but not in one leap)
    if (!SR.W.cave) { SR.W.ground(C.pos.x, C.pos.z, C.pos.y, .1, under); var g = under.y; if (SR.Water && SR.Water.on) g = Math.max(g, SR.Water.height(C.pos.x, C.pos.z)); if (C.pos.y < g + .35) C.pos.y = g + .35; }   // (not onto the top of a post it happens to pass)
    // shake: noise on the angles, never the place; the square of trauma, so small knocks stay small
    C.trauma = Math.max(0, C.trauma - dt * 1.15); noiseT += dt * 24; var s = C.trauma * C.trauma * (SR.settings.shake ? 1 : .2), fast = (P.fast || 0) * (SR.settings.shake ? 1 : .2), nx = M.noise2(noiseT, 1) - .5, ny = M.noise2(noiseT, 9) - .5, nz = M.noise2(noiseT, 17) - .5;
    roll = hold ? 0 : M.damp(roll, (P.bank || 0) * .2, 5, dt); eul.set(0, C.yaw - pan + Math.PI + ky.x + ny * .11 * s + ny * .006 * fast, roll + kz.x + nz * .12 * s); eul.x = C.pitch - nod + kp.x + nx * .11 * s + nx * .006 * fast; camQ.setFromEuler(eul);
    var fov = cur.fov + kf.x + (C.zoom || 0) + wide;
    if (C.cine) {
      var c = C.cine, cp = typeof c.pos === 'function' ? c.pos(c) : c.pos, ca = typeof c.at === 'function' ? c.at(c) : c.at; if (SR.Water.on && !SR.W.cave) { var wy = SR.Water.height(cp.x, cp.z) + .42 + SR.Water.over(cp.x, cp.z), wd = cp.y - wy; if (wd < 3) cp = low.copy(cp).setY(wy + (wd + Math.sqrt(wd * wd + .12)) / 2); }   // (on a low shot the eye rides up over a wave, and never goes under it)
      m4.lookAt(cp, ca, UP); q.setFromRotationMatrix(m4); if (c.roll) q.multiply(cinQ.setFromAxisAngle(tmp.set(0, 0, 1), c.roll)); if (s > 0) q.multiply(cinQ.setFromEuler(new T.Euler(nx * .06 * s, ny * .06 * s, nz * .06 * s)));
      cinK = c.cut || hold ? 1 : Math.min(1, cinK + dt / (c.ease || .8)); var u = M.smooth(cinK); cam.position.lerpVectors(C.pos, cp, u); cam.quaternion.slerpQuaternions(camQ, q, u); fov = M.lerp(fov, c.fov || 50, u); cinP.copy(cp); C._cq = q.clone(); C._cf = c.fov || 50; C.cut = !!c.cutOut;
    } else {
      if (cinK > 0 && C.cut) cinK = 0; if (cinK > 0) { cinK = Math.max(0, cinK - dt / .7); var u2 = M.smooth(cinK); cam.position.lerpVectors(C.pos, cinP, u2); cam.quaternion.slerpQuaternions(camQ, C._cq, u2); fov = M.lerp(fov, C._cf, u2); } else { cam.position.copy(C.pos); cam.quaternion.copy(camQ); }
    }
    if (asp < 1) fov = Math.min(100, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.min(1.45 + .6 * M.smooth(cinK), 1.05 / asp)) * 180 / Math.PI);   // an upright phone sees taller, not narrower; scenes and jobs, framed for a wide screen, wider still
    if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); hold = 0;
    if (R.post) { var u3 = R.post.fin.uniforms.uSpeed.value; var sx = .5, sy = .5; tmp.copy(P.v); if (tmp.lengthSq() > 100 && !C.cine) { tmp.transformDirection(cam.matrixWorldInverse); if (tmp.z < -.05) { sx = M.clamp(.5 - .5 * tmp.x / tmp.z * cam.projectionMatrix.elements[0], .25, .75); sy = M.clamp(.5 - .5 * tmp.y / tmp.z * cam.projectionMatrix.elements[5], .25, .75); } else { sx = u3.x; sy = u3.y; } } u3.x = M.damp(u3.x, sx, 6, dt); u3.y = M.damp(u3.y, sy, 6, dt); R.speedK = C.cine ? (C.cine.cut ? .2 : M.damp(R.speedK, .2, 5, dt)) : M.damp(R.speedK, 1, 5, dt); }   // where the speed blur opens from; scenes get only a breath of it
  };
  C.dirs();
})();
